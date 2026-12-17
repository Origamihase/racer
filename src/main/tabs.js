// Zwei Tabs, Neuladen, Absturz: Wer bucht den Stream einer Seite, die mitten im Stream endete – und keiner doppelt?
// (aus main.js gelöst; Audit 3, Befund 7; Audit 9, Befunde ZS1/ZT1, ZS6/ZT3 und ZT8, 16.12.2026)
//
// Jeder Tab hat eine Kennung (tab) und hält, solange seine Seite läuft – auch verborgen, pausiert oder vom Browser
// eingefroren –, die Web-Locks-Sperre TAB_LOCK + tab. Der Browser gibt sie frei, sobald die Seite endet: geschlossen,
// neu geladen, abgestürzt, vom Handy verworfen. Wer im Spielstand den Zwischenstand eines anderen Tabs sieht, stellt sich
// bei dessen Sperre an; bekommt er sie, läuft jene Seite nicht mehr, und er bucht ihren Stream (der Titel sagt es).
// Vorher entschied das Alter des Zwischenstands (45 s Wanduhr): Nach F5 hielt die neue Seite den eben beim Verlassen
// geschriebenen Zwischenstand für den eines anderen, laufenden Tabs und buchte ihn nie – der nächste Stream überschrieb
// ihn (ZS1). Der Stream eines Tabs, der länger als 45 s pausiert oder im Hintergrund lag, galt als verlassen: Ein neuer
// Tab buchte ihn, und sein eigener Tab am Ende noch einmal (ZS6). Eine zurückgestellte Systemuhr hielt einen
// Zwischenstand für laufend, bis sie ihn eingeholt hatte (ZT8).
//
// Drei Regeln halten jeden Euro genau einmal im Guthaben, in jeder Reihenfolge der Ereignisse:
// 1. Wer einen fremden Zwischenstand mit seinem eigenen überschreibt, bucht ihn vorher – sonst ginge er verloren, wenn
//    sein Tab nie mehr dazu kommt (eingefroren und dann verworfen, im bfcache und dann entsorgt).
// 2. Jede Buchung eines fremden Zwischenstands merkt sich, was gebucht ist (save.js settled); bucht derselbe Stream
//    später noch einmal – sein Tab am Ende, oder ein weiterer Tab mit einem späteren Zwischenstand –, kommt nur der Rest
//    dazu, und der Stream zählt einmal.
// 3. Den Zwischenstand einer Seite, die nicht mehr läuft, bucht einer: wer ihre Sperre bekommt (der Browser gibt sie
//    immer nur einem, und der liest vorher den Spielstand neu).
// Ohne Web Locks (Safari vor 15.4, Seiten ohne sicheren Kontext; verweigert der Browser sie, ebenso: refused) gilt beim
// Laden die alte Zeitregel (save.js livePending); einen Zwischenstand, den seine Seite beim Verlassen geschrieben hat
// (pagehide: gone – auch wenn sie danach noch einmal schreibt), bucht jeder Tab gleich, und Regel 1 und 2 gelten auch
// dort.
// Bevor dieser Tab schreibt oder bucht, sieht er nach, ob seither ein anderer Tab geschrieben hat (stale, save.js wid),
// und liest dann neu: Das storage-Ereignis eines anderen Tabs kommt erst einen Augenblick später an, bei einer
// eingefrorenen Seite viel später – und er schriebe sonst mit einem alten Stand über dessen Buchung hinweg.
import { loadSave, storeSave, settleStream, settlePending, livePending } from '../save.js';
import { reportError } from '../ui/errorbox.js';

/** Name der Sperre eines Tabs (Web Locks gelten wie der Spielstand je Herkunft der Seite). */
export const TAB_LOCK = 'mini-adam-tab-';
/**
 * So lange (ms) wartet ein Tab, nachdem er die Sperre einer beendeten Seite bekommen hat, bevor er ihren Stream bucht:
 * Ihren letzten Zwischenstand (pagehide) schrieb sie in einem anderen Prozess, er kann einen Augenblick nach der Sperre
 * ankommen.
 */
export const TAB_WAIT = 300;

/** Die Web Locks des Browsers, oder null (dann gilt die alte Zeitregel). */
export const browserLocks = () => (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function' ? navigator.locks : null);

export class Tabs {
  /**
   * save: der Spielstand dieser Seite (wird bei Änderungen anderer Tabs an Ort und Stelle ersetzt). hooks: open() – läuft
   * hier ein Stream, der noch nicht abgerechnet ist; interim() – sein Zwischenstand (Game.interim); settings() – die
   * Einstellungen dieses Tabs (bleiben beim Neulesen); endHere() – den Stream hier beenden und abrechnen, weil ein
   * anderer Tab einen neueren gestartet hat; booked() – ein fremder Stream ist gebucht (Titel neu zeichnen).
   */
  constructor(save, { hooks, locks = browserLocks(), now = () => Date.now(), id = Math.random().toString(36).slice(2, 12), wait = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
    this.save = save;
    this.h = hooks;
    this.locks = locks;
    this.now = now;
    this.wait = wait;
    this.tab = id;
    // Beginn des offenen Streams (ms): Bei zwei Tabs endet der ältere, nie der neuere; mit tab der Schlüssel in settled
    this.since = 0;
    // läuft der Stream gerade in einem anderen Tab, ist er hier beendet und schreibt keinen Zwischenstand (bis zum nächsten)
    this.elsewhere = false;
    // Tabs, bei deren Sperre sich dieser schon angestellt hat
    this.watched = new Set();
    // die Seite endet (pagehide, nicht in den bfcache): Jeder Zwischenstand von jetzt an trägt gone
    this.leaving = false;
    this.hold();
  }

  /** Das Lebenszeichen dieser Seite: ihre Sperre, gehalten, bis die Seite endet. */
  hold() {
    if (this.locks) this.locks.request(TAB_LOCK + this.tab, () => new Promise(() => {})).catch(() => this.refused());
  }

  /**
   * Der Browser verweigert die Sperren (navigator.locks gibt es, aber etwa nicht für jede Herkunft einer Seite): Dann
   * gelten die Regeln ohne Web Locks – auch für den Zwischenstand, der beim Laden dastand (recover).
   */
  refused() {
    if (!this.locks) return;
    this.locks = null;
    this.watched.clear();
    const st = this.stale();
    if (st) this.sync(st);
    const p = this.save.pending;
    if (p && p.tab !== this.tab && !livePending(this.save, this.tab, this.now())) this.book(p.tab);
  }

  /**
   * Beim Laden: Steht der Zwischenstand einer Seite da, die nicht mehr läuft, wird er gebucht. Mit Web Locks über die
   * Sperre ihres Tabs (gleich oder sobald sie endet: watch); ohne nach der Zeitregel. Ergebnis: der jetzt gebuchte
   * Stream oder null.
   */
  recover() {
    const p = this.save.pending;
    if (!p) return null;
    // (ein Zwischenstand ohne Kennung stammt aus der Zeit vor den zwei Tabs: Seine Seite läuft nicht mehr)
    if (!this.locks || !p.tab) return livePending(this.save, this.tab, this.now()) ? null : settlePending(this.save);
    this.watch(p);
    return null;
  }

  /** Ein Stream beginnt in diesem Tab (ein offener ist schon abgerechnet: settle). */
  begin() {
    // (nur neu lesen: Der alte Stream ist abgerechnet, er endet hier nicht noch einmal)
    const st = this.stale();
    if (st) this.reload(st);
    this.elsewhere = false;
    const p = this.save.pending;
    // später als jeder Stream, den dieser Tab kennt: Auch nach einer zurückgestellten Uhr endet der ältere, nie der neue
    // (ZT8)
    const theirs = p && p.tab !== this.tab && Number.isFinite(p.since) ? p.since + 1 : 0;
    this.since = Math.max(this.now(), theirs, this.since + 1);
  }

  /**
   * Zwischenstand des offenen Streams in den Spielstand (alle paar Sekunden, beim Verbergen und beim Verlassen der
   * Seite; gone: Die Seite endet jetzt). Ergebnis: geschrieben?
   */
  interim(gone = false) {
    // (die Seite endet auch, wenn danach noch einmal geschrieben wird: Chromium meldet nach pagehide noch
    // visibilitychange, und main.js schreibt dann den Zwischenstand ohne gone – Audit 9, 16.12.2026)
    if (gone) this.leaving = true;
    const st = this.stale();
    if (st) this.sync(st);
    if (this.elsewhere || !this.h.open()) return false;
    const save = this.save;
    // Regel 1: einen fremden Zwischenstand nicht einfach überschreiben, sondern vorher buchen (bucht ihn sein Tab
    // später selbst, dann nur den Rest: Regel 2)
    if (save.pending && save.pending.tab !== this.tab) settlePending(save, { note: false });
    save.pending = { ...this.h.interim(), tab: this.tab, at: this.now(), since: this.since, ...(this.leaving ? { gone: true } : {}) };
    storeSave(save);
    return true;
  }

  /**
   * Den Stream dieses Tabs abrechnen (Ende, Neustart, Ende wegen eines anderen Tabs) und speichern; r wie save.js
   * settleStream.
   */
  settle(r) {
    // (nur neu lesen: Hat ein anderer Tab schon einen Teil gebucht, steht es jetzt in settled)
    const st = this.stale();
    if (st) this.reload(st);
    const res = settleStream(this.save, { ...r, tab: this.tab, since: this.since });
    storeSave(this.save);
    return res;
  }

  /** Der Spielstand im Speicher, wenn seither ein anderer Tab geschrieben hat (save.js wid); sonst null. */
  stale() {
    const st = loadSave();
    return st.wid === this.save.wid ? null : st;
  }

  /**
   * Den gelesenen Spielstand st übernehmen; der eigene Zwischenstand und die Einstellungen bleiben. Ergebnis: der
   * Zwischenstand eines anderen Tabs, der dort steht, oder null.
   */
  reload(st) {
    const save = this.save;
    const own = save.pending && save.pending.tab === this.tab ? save.pending : null;
    const theirs = st.pending && st.pending.tab && st.pending.tab !== this.tab ? st.pending : null;
    // (die Einstellungen bleiben die dieses Tabs: Sie gelten hier, und main.js settings zeigt auf sie)
    st.settings = this.h.settings();
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, st);
    save.pending = theirs || own;
    return theirs;
  }

  /** Den Spielstand neu lesen: Ein anderer Tab hat ihn geschrieben (storage), oder die Seite kommt aus dem bfcache. */
  sync(st = loadSave()) {
    const theirs = this.reload(st);
    if (!theirs) return;
    // ein anderer Tab hat einen Stream gestartet: Hier endet der offene, und er ist gleich gebucht (dieser Tab kommt
    // vielleicht nie wieder nach vorn); der Abspann sagt, warum (menus.js REASONS.tab)
    // (nur, wenn dessen Stream nach diesem begann: Sonst erführe jeder vom anderen, und es endete womöglich der neue)
    if (!this.elsewhere && this.h.open() && (theirs.since || 0) > this.since) {
      this.elsewhere = true;
      this.h.endHere();
    }
    this.watch(theirs);
  }

  /** Die Seite kommt aus dem bfcache zurück: Was andere Tabs inzwischen geschrieben haben, kam hier nicht an. */
  restore() {
    // (hat der Browser die Sperren der Seite im Cache freigegeben, holt sie sich ihre wieder; sonst wartet die Anfrage)
    this.hold();
    this.watched.clear();
    this.sync();
  }

  /**
   * Der Zwischenstand p eines anderen Tabs steht im Spielstand: buchen, sobald seine Seite nicht mehr läuft (Regel 3).
   * Ohne Web Locks nur, wenn sie sich beim Verlassen abgemeldet hat (gone).
   */
  watch(p) {
    const tab = p.tab;
    if (!tab || tab === this.tab) return;
    if (!this.locks) {
      if (p.gone) this.book(tab);
      return;
    }
    if (this.watched.has(tab)) return;
    this.watched.add(tab);
    this.locks
      .request(TAB_LOCK + tab, async () => {
        try {
          await this.wait(TAB_WAIT);
          // (steht dort inzwischen etwas anderes, hat ihn schon jemand gebucht – oder sein Tab hat ihn selbst abgerechnet)
          const now = loadSave().pending;
          if (!now || now.tab !== tab) return;
          this.sync();
          this.book(tab);
        } catch (e) {
          reportError(e, 'Spielstand');
        } finally {
          // (kommt danach noch ein Zwischenstand jener Seite an – ihr letzter war unterwegs, als die Sperre frei wurde,
          // oder sie kam aus dem bfcache zurück –, stellt sich dieser Tab wieder an)
          this.watched.delete(tab);
        }
      })
      .catch(() => {});
  }

  /** Den Zwischenstand von Tab tab buchen, wenn er noch im Spielstand steht (seine Seite läuft nicht mehr). */
  book(tab) {
    const p = this.save.pending;
    if (!p || p.tab !== tab || tab === this.tab) return false;
    // (läuft hier selbst ein Stream, sagt es der Titel danach nicht: Er spräche vom „letzten Stream ohne Abspann“)
    const mine = !this.elsewhere && this.h.open();
    settlePending(this.save, { note: !mine });
    storeSave(this.save);
    // … und sein eigener Zwischenstand steht gleich wieder im Spielstand
    if (mine) this.interim();
    this.h.booked?.();
    return true;
  }
}
