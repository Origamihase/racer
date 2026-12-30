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
// Ein Zwischenstand ohne Zeichen lk stammt von einem Tab des Spiels vor PR 232 (noch offen, als das neue ausgerollt
// wurde): Der hält keine Sperre und kennt settled nicht – für ihn gilt die Zeitregel, auch mit Web Locks, und Regel 1
// bucht ihn nicht, solange er läuft (Audit 10, Befund Z2, 18.12.2026).
// Bevor dieser Tab schreibt oder bucht, sieht er nach, ob seither ein anderer Tab geschrieben hat (stale: steht ein
// anderer Text im Speicher als der, den er zuletzt gelesen oder geschrieben hat), und liest dann neu: Das storage-Ereignis
// eines anderen Tabs kommt erst einen Augenblick später an, bei einer eingefrorenen Seite viel später – und er schriebe
// sonst mit einem alten Stand über dessen Buchung hinweg. (Am Text, nicht an der Schreibkennung wid: Ein Stand des Spiels
// vor Audit 9 schreibt die wid, die er gelesen hat, unverändert zurück.)
//
// Jeder Schreibvorgang der Seite geht hier durch (write, store; Folge zu Audit 9, 17.12.2026): main.js schrieb Besuche,
// Käufe, Einstellungen und den Startort am Neulesen vorbei, und das Neulesen warf weg, was die Seite noch nicht
// geschrieben hatte. Jetzt merkt sich jeder Tab, was er selbst am Spielstand geändert hat (log, save.js saveDelta), und
// jeder Stand trägt, wie viele Änderungen jedes Tabs in ihm stecken (vv). Liest ein Tab einen Stand, dem eine seiner
// Änderungen fehlt – ein anderer Tab schrieb im selben Augenblick und kannte sie noch nicht (localStorage kennt kein
// „nur, wenn unverändert“) –, legt er sie wieder darauf (save.js applyDelta) und schreibt sie zurück: einen Augenblick
// später (payBack), oder gleich, wenn die Seite verborgen, eingefroren oder verlassen wird (interim). Nur der Tab, der
// eine Änderung gemacht hat, trägt sie nach – so zählt keine doppelt, wie viele Tabs auch offen sind (vorher legte jeder
// den Unterschied zu dem Stand, auf dem der gelesene seiner Meinung nach beruhte, darauf, und zählte bei drei Tabs
// doppelt, was er nur über einen dritten kannte). Das gilt, solange er danach noch so lange läuft, bis er sie
// zurückgeschrieben hat: Der Schreibvorgang des anderen kommt nach Millisekunden bei ihm an, zurück schreibt er
// TAB_BACK + bis zu TAB_SPREAD später (100 bis 164 ms; liegt er schon verborgen im Hintergrund, drosselt der Browser
// den Zeitgeber, dann etwa 1 s). Wird er in diesem Fenster verborgen, eingefroren oder verlassen, schreibt er sofort
// (interim). Stürzt er darin ab, verwirft ihn der Browser ohne Einfrieren, oder gehen beide Tabs im selben Augenblick
// zu, ist seine letzte Änderung fort (ohne „nur, wenn unverändert“ geht es nicht besser; zweite Durchsicht, 17.12.2026:
// vorher stand hier „Millisekunden“).
// Nach einem Zurücksetzen (save.js resetSave: eine neue era) trägt keiner mehr nach, was er davor geändert hat; die
// abgelösten Zeiten stehen im Spielstand (gone, höchstens GONE_MAX). Schreibt danach ein Tab, der das Zurücksetzen noch
// nicht kannte, einen Stand aus einer davon, gilt er jedem anderen als überholt: Sein Spielstand bleibt, und er schreibt
// ihn zurück (reload; zweite Durchsicht: Ein dritter Tab übernahm den überholten Stand und verlor, was er seit dem
// Zurücksetzen getan hatte).
// Neu lesen und zusammenführen ändert nur den Spielstand (write, fresh); einen Stream beenden, weil ein anderer Tab einen
// neueren gestartet hat, und fremde Zwischenstände buchen nur sync – auf das storage-Ereignis, beim Zwischenstand und aus
// dem bfcache, nie mitten in einem Rückruf des Spiels (Durchsicht der Folge zu Audit 9, 17.12.2026: Ein Besuch oder eine
// Folge BrunnenTV beendete sonst den Stream mitten in game.update).
import { savedText, readStored, parseSave, storeSave, settleStream, settlePending, livePending, sameSave, samePending, saveDelta, applyDelta, DEFAULT_SAVE, VV_SPAN } from '../save.js';
import { reportError } from '../ui/errorbox.js';
import { speicherHinweis } from '../ui/speicherhinweis.js';

/** Name der Sperre eines Tabs (Web Locks gelten wie der Spielstand je Herkunft der Seite). */
export const TAB_LOCK = 'mini-adam-tab-';
/**
 * So lange (ms) wartet ein Tab, nachdem er die Sperre einer beendeten Seite bekommen hat, bevor er ihren Stream bucht:
 * Ihren letzten Zwischenstand (pagehide) schrieb sie in einem anderen Prozess, er kann einen Augenblick nach der Sperre
 * ankommen.
 */
export const TAB_WAIT = 300;
/**
 * So lange (ms) wartet ein Tab, bevor er zurückschreibt, was dem gelesenen Stand fehlt (reload: owe): Was andere Tabs
 * inzwischen geschrieben haben, ist dann angekommen, und er schreibt nicht seinerseits über einen Stand, den er noch
 * nicht kennt. Dazu je Tab bis zu TAB_SPREAD mehr (nach seiner Kennung): Schulden zwei Tabs einander etwas, schreiben
 * sie nicht wieder im selben Augenblick.
 */
export const TAB_BACK = 100;
export const TAB_SPREAD = 64;

/**
 * So viele eigene Änderungen, die schon geschrieben sind, merkt sich ein Tab höchstens (log): Fehlt eine davon einem
 * gelesenen Stand, merkt er es beim nächsten Lesen – nach so vielen eigenen Schreibvorgängen kommt kein solcher Stand
 * mehr. (Ältere als VV_SPAN Schreibvorgänge vergisst er ohnehin; ungeschriebene nie.)
 */
export const LOG_MAX = 32;

/** Der Text, aus dem stale einen Stand gelesen hat (reload merkt ihn sich als zuletzt gelesen). */
const TEXT = new WeakMap();
const kopie = (v) => JSON.parse(JSON.stringify(v));

/**
 * Ein Stand ohne Buchführung (ein Stand des Spiels vor dem 17.12.2026 schrieb ihn, oder dessen Zurücksetzen) beginnt
 * eine eigene Zeit des Spielstands: ihre Kennung aus seinem Text, so kommt jeder Tab, der ihn liest, auf dieselbe – und
 * was ein Tab davor geändert hat, trägt er nicht nach (ob es darin steckt, sagt keiner). Ergebnis: ob er eine bekam.
 */
function annehmen(st, text) {
  if (!st || (st.vv && typeof st.era === 'string')) return false;
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  st.era = 'u' + (h >>> 0).toString(36);
  st.vv = {};
  return true;
}

/** Die Web Locks des Browsers, oder null (dann gilt die alte Zeitregel). */
export const browserLocks = () => (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function' ? navigator.locks : null);

export class Tabs {
  /**
   * save: der Spielstand dieser Seite (wird bei Änderungen anderer Tabs an Ort und Stelle ersetzt). hooks: open() – läuft
   * hier ein Stream, der noch nicht abgerechnet ist; interim() – sein Zwischenstand (Game.interim); settings() – die
   * Einstellungen dieses Tabs (bleiben beim Neulesen; null: noch keine, dann gelten die gelesenen); endHere() – den Stream hier beenden und abrechnen, weil ein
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
    // der Text im Speicher, den dieser Tab zuletzt gelesen oder geschrieben hat (stale), und der Stand darin
    this.text = savedText();
    const stand = readStored(this.text);
    this.lesefehler = stand === false;
    this.stand = stand || null;
    // Beim allerersten Lesen (loadSave) kann der Spielstand noch da gewesen sein.
    this.bereitsGeladen = !this.stand && !sameSave(save, DEFAULT_SAVE);
    annehmen(this.stand, this.text);
    // main.js las den Spielstand einen Augenblick vorher (save.js loadSave). Schrieb dazwischen ein anderer Tab, oder
    // scheiterte nur jenes erste Lesen, stand hier der neue Text und in save der alte Stand: Der erste Schreibvorgang
    // hielt den neuen für bekannt und überschrieb ihn, samt Guthaben und offenem Zwischenstand. Es gilt der hier gelesene
    // (von Codex gefunden, 29.12.2026, https://github.com/Origamihase/racer/issues/540).
    if (this.stand) {
      for (const k of Object.keys(save)) delete save[k];
      Object.assign(save, kopie(this.stand));
    }
    // die Änderungen dieses Tabs am Spielstand (save.js saveDelta, dazu k: ihre Nummer, n: der Schreibvorgang, mit dem
    // sie in den Speicher kam – undefined: noch nicht), so viele bisher (k), und der Inhalt, auf den die nächste kommt
    this.log = [];
    this.k = 0;
    this.mine = kopie(save);
    // das größte n, das dieser Tab gelesen oder geschrieben hat (Änderungen, die so lange her sind, vergisst er)
    this.maxN = this.stand ? this.stand.n : 0;
    // dem Stand im Speicher fehlt eine Änderung dieses Tabs (owe) oder der Zwischenstand seines offenen Streams (ownOwe):
    // zurückschreiben (payBack). (Getrennt: Schreibt der Tab vorher etwas anderes, steht danach jede seiner Änderungen
    // im Speicher – sein Zwischenstand aber erst, wenn er ihn schreibt; steht dort der eines anderen Tabs, bleibt der
    // stehen, bis interim ihn bucht, Regel 1)
    this.owe = false;
    this.ownOwe = false;
    this.backing = false;
    // der letzte Schreibvorgang dieser Seite scheiterte (store; der Hinweis am Rand steht)
    this.failed = false;
    this.spread = [...this.tab].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % TAB_SPREAD;
    this.hold();
  }

  /**
   * Was diese Seite seit dem letzten Schreiben oder Lesen am Spielstand geändert hat, als ihre nächste Änderung merken
   * (noch nicht geschrieben: n undefined).
   */
  note() {
    const d = saveDelta(this.mine, this.save);
    if (!d) return;
    d.k = ++this.k;
    this.log.push(d);
    this.mine = kopie(this.save);
  }

  /** Bei einem Lesefehler nur dann lokal einkaufen, wenn die Seite noch nie einen gespeicherten
   * Stand hatte. Sonst könnte eine andere Seite inzwischen denselben Kauf bezahlt haben. */
  get kaufUnsicher() {
    return this.lesefehler && (this.bereitsGeladen || !!this.stand);
  }

  /** Änderungen vergessen, die kein gelesener Stand mehr verloren haben kann (VV_SPAN, LOG_MAX; ungeschriebene nie). */
  forget(n) {
    this.maxN = Math.max(this.maxN, n);
    this.log = this.log.filter((d) => d.n === undefined || this.maxN - d.n <= VV_SPAN);
    let over = this.log.filter((d) => d.n !== undefined).length - LOG_MAX;
    if (over > 0) this.log = this.log.filter((d) => d.n === undefined || over-- <= 0);
  }

  /**
   * Steckt die Änderung d dieses Tabs im Stand st? Das sagt dessen Buchführung (vv): wie viele Änderungen dieses Tabs
   * in ihm stecken. Fehlt der Eintrag, war er zu lange still (VV_SPAN) – oder st kennt noch keine seiner Änderungen.
   */
  inside(d, st) {
    if (d.n === undefined) return false;
    const e = st.vv[this.tab];
    if (e) return e[0] >= d.k;
    return st.n - d.n > VV_SPAN;
  }

  /**
   * Den Spielstand dieser Seite schreiben, mit der Buchführung: n eins weiter, wenn sich der Inhalt ändert, und der
   * Eintrag dieses Tabs (wie viele seiner Änderungen darin stecken). Ergebnis: geschrieben?
   */
  store() {
    this.note();
    const save = this.save;
    const st = this.stand;
    const vv = st ? { ...st.vv } : {};
    const n0 = st ? st.n : 0;
    const n = sameSave(st || DEFAULT_SAVE, save) ? n0 : n0 + 1;
    const e = vv[this.tab];
    if (this.k > 0 && (n > n0 || !e || e[0] < this.k)) vv[this.tab] = [this.k, n];
    for (const t of Object.keys(vv)) if (n - vv[t][1] > VV_SPAN) delete vv[t];
    const json = !this.lesefehler && storeSave(save, { vv, n });
    // Speichern scheitert (Speicher voll oder gesperrt; Audit 11, Befund B1, 19.12.2026): Vorher still – jetzt steht es
    // am Rand, bis ein Schreibvorgang wieder durchkommt. Der Spielstand dieser Seite bleibt, wie er ist; ihre Änderungen
    // (log, n noch offen) schreibt der nächste Versuch mit – jeder Schreibvorgang, jeder Zwischenstand, und beim
    // Verbergen und Verlassen der Seite (interim).
    this.failed = !json;
    speicherHinweis(this.failed);
    if (!json) return false;
    for (const d of this.log) if (d.n === undefined) d.n = n;
    this.text = json;
    this.stand = parseSave(json);
    this.mine = kopie(save);
    this.owe = false;
    // (die Haken nur, wenn er seinen Zwischenstand schuldet: Beim Laden schreibt main.js, bevor das Spiel steht)
    if (this.ownOwe && ((save.pending && save.pending.tab === this.tab) || this.elsewhere || !this.h.open())) this.ownOwe = false;
    this.forget(n);
    return true;
  }

  /**
   * Eine Änderung des Spielstands schreiben (main.js: Besuch, Kauf, Einstellung, Startort, Folge im Album …): Hat seither
   * ein anderer Tab geschrieben, erst neu lesen und zusammenführen – change sieht dann dessen Stand –, dann ändern und
   * schreiben. Ergebnis: das von change.
   */
  write(change = null) {
    const st = this.stale();
    if (st) this.reload(st);
    const r = change ? change(this.save) : undefined;
    this.store();
    if (this.ownOwe) this.payBack();
    return r;
  }

  /**
   * Neu lesen und zusammenführen, wenn seither ein anderer Tab geschrieben hat (vor jeder Entscheidung nach dem
   * Spielstand, etwa im Shop); was dem gelesenen fehlt, schreibt er bald zurück.
   */
  fresh() {
    const st = this.stale();
    if (st) this.reload(st);
    if (this.owe || this.ownOwe) this.payBack();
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
    if (this.elsewhere || !this.h.open()) {
      // (kein Stream offen: Fehlt dem Stand im Speicher, was dieser Tab schon geschrieben oder gelesen hatte, schreibt er
      // es jetzt zurück – beim Verbergen, Einfrieren und Verlassen der Seite wartet er nicht auf payBack, dessen
      // Zeitgeber im Hintergrund gedrosselt läuft und in einer eingefrorenen oder verlassenen Seite nie)
      // (auch, was ein Schreibvorgang dieser Seite nicht loswurde – der Speicher war voll oder gesperrt: zweite Durchsicht)
      this.ownOwe = false;
      if (this.owe || this.log.some((d) => d.n === undefined)) this.store();
      return false;
    }
    const save = this.save;
    // Regel 1: einen fremden Zwischenstand nicht einfach überschreiben, sondern vorher buchen (bucht ihn sein Tab
    // später selbst, dann nur den Rest: Regel 2)
    // (nicht den laufenden Stream eines Tabs des Spiels vor PR 232 – ohne Zeichen lk, jünger als die Zeitregel: Er kennt
    // settled nicht und bucht ihn am Ende ganz, sobald er den neueren Stream hier sieht; Audit 10, Befund Z2)
    const p = save.pending;
    if (p && p.tab !== this.tab && (p.lk || !livePending(save, this.tab, this.now()))) settlePending(save, { note: false });
    // (lk: der Zwischenstand des Spiels seit dem 18.12.2026 – sein Tab hält seine Sperre, wer sie bekommt, darf den
    // Stream buchen, und er kennt settled; Audit 10, Befund Z2)
    save.pending = { ...this.h.interim(), tab: this.tab, at: this.now(), since: this.since, lk: 1, ...(this.leaving ? { gone: true } : {}) };
    this.store();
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
    this.store();
    return res;
  }

  /**
   * Der Spielstand im Speicher, wenn seither ein anderer Tab geschrieben hat (dort steht ein anderer Text als der, den
   * dieser Tab zuletzt gelesen oder geschrieben hat); sonst null. Auch null, wenn dort keiner steht (Speicher gelöscht
   * oder beschädigt). Dann gilt der dieser Seite weiter. Bei gesperrtem Zugriff bleibt auch store gesperrt, bis wir
   * wieder lesen können. Sonst überschreiben wir womöglich den neueren Stand eines anderen Tabs (#540).
   */
  stale(auchBekannt = false) {
    let text = savedText(false);
    if (text === false) text = savedText(false);
    this.lesefehler = text === false;
    if (this.lesefehler) return null;
    if (text === null || (!auchBekannt && this.stand && text === this.text)) return null;
    const st = readStored(text);
    if (st === false) this.lesefehler = true;
    if (!st) return null;
    TEXT.set(st, text);
    return st;
  }

  /**
   * Den gelesenen Spielstand st übernehmen: Jede Änderung dieser Seite, die ihm fehlt – auch was sie noch nicht
   * geschrieben hat –, kommt wieder darauf (save.js applyDelta); fehlte ihm eine, die schon im Speicher stand, schreibt
   * sie sie bald zurück (owe). Ihr Zwischenstand und ihre Einstellungen bleiben. Ergebnis: der Zwischenstand eines
   * anderen Tabs, der dort steht, oder null.
   */
  reload(st) {
    const text = TEXT.get(st);
    if (text !== undefined) this.text = text;
    annehmen(st, this.text || '');
    const save = this.save;
    const own = save.pending && save.pending.tab === this.tab ? save.pending : null;
    const theirs = st.pending && st.pending.tab && st.pending.tab !== this.tab ? st.pending : null;
    this.note();
    // ein Stand aus einer Zeit, die ein Zurücksetzen abgelöst hat (gone): Ein Tab schrieb ihn aus seiner Kopie von davor.
    // Der Spielstand hier ist neuer und bleibt; er kommt bald zurück in den Speicher (owe) – übernommen wird nur der
    // Zwischenstand eines anderen Tabs (dessen Stream läuft, und Regel 1 bucht ihn, bevor der eigene ihn überschreibt).
    // (Zweite Durchsicht der Folge zu Audit 9, 17.12.2026: Ein dritter Tab übernahm ihn, legte, was er seit dem
    // Zurücksetzen getan hatte, als Änderung einer anderen Zeit beiseite – und es war fort, bis zu einem ganzen Stream.)
    if (st.era !== save.era && Array.isArray(save.gone) && save.gone.includes(st.era)) {
      this.owe = true;
      if (own && !samePending(st.pending, own)) this.ownOwe = true;
      save.pending = theirs || own;
      return theirs;
    }
    this.stand = st;
    // (eine andere Zeit des Spielstands zählt n von vorn – nach dem Zurücksetzen eines Stands des Spiels von vor dem
    // 17.12.2026 bei 0: Was dieser Tab sich nach dem größten n merkte, das er je sah, vergäße er sonst sofort wieder)
    if (st.era !== save.era) this.maxN = st.n;
    let acc = kopie(st);
    for (const d of this.log) {
      // (eine Änderung aus einer anderen Zeit des Spielstands – vor einem Zurücksetzen – trägt keiner mehr nach)
      if (d.era !== acc.era || this.inside(d, st)) continue;
      acc = applyDelta(d, acc);
      if (d.n !== undefined) this.owe = true;
    }
    this.forget(st.n);
    // (die Einstellungen bleiben die dieses Tabs: Sie gelten hier, und main.js settings zeigt auf sie; beim Laden gelten
    // noch keine, dann die gelesenen)
    const settings = this.h.settings();
    acc.settings = settings || acc.settings;
    this.mine = kopie(acc);
    // (ebenso, wenn dort ein älterer Zwischenstand dieses Tabs steht, keiner mehr oder der eines anderen Tabs: Den
    // letzten dieses Tabs bucht sonst niemand, endet die Seite jetzt)
    if (own && !samePending(st.pending, own)) this.ownOwe = true;
    for (const k of Object.keys(save)) delete save[k];
    Object.assign(save, acc);
    // (beim Laden bleibt ein Zwischenstand ohne Kennung stehen, den schrieb das Spiel von vor den Kennungen: recover() bucht
    // ihn gleich. Von Codex gefunden, 29.12.2026, https://github.com/Origamihase/racer/issues/540)
    // Kommt der alte Stand erst nach dem Laden an (Lesen war gesperrt), ist recover schon vorbei.
    // Ohne Kennung gehört der Zwischenstand keiner laufenden Seite. Vor dem Ersetzen einmal buchen.
    if (settings && save.pending && !save.pending.tab) {
      settlePending(save, { note: !own && !this.h.open() });
      this.owe = true;
    }
    if (settings || st.pending?.tab) save.pending = theirs || own;
    return theirs;
  }

  /**
   * Den Spielstand neu lesen: Ein anderer Tab hat ihn geschrieben (storage), oder die Seite kommt aus dem bfcache. Steht
   * dort der Zwischenstand eines anderen Tabs – neu, oder schon gelesen (write, fresh) –, endet hier ein älterer Stream,
   * und dieser Tab wartet darauf, ihn zu buchen (watch).
   */
  sync(st = this.stale()) {
    const p = this.save.pending;
    const theirs = st ? this.reload(st) : p && p.tab && p.tab !== this.tab ? p : null;
    if (theirs) {
      // ein anderer Tab hat einen Stream gestartet: Hier endet der offene, und er ist gleich gebucht (dieser Tab kommt
      // vielleicht nie wieder nach vorn); der Abspann sagt, warum (menus.js REASONS.tab)
      // (nur, wenn dessen Stream nach diesem begann: Sonst erführe jeder vom anderen, und es endete womöglich der neue)
      // (begannen beide im selben Augenblick – eine zurückgestellte Uhr, ZT8 –, endet der mit der kleineren Kennung)
      const since = theirs.since || 0;
      if (!this.elsewhere && this.h.open() && (since > this.since || (since === this.since && theirs.tab > this.tab))) {
        this.elsewhere = true;
        this.h.endHere();
      }
      this.watch(theirs);
    }
    // dem Stand im Speicher fehlt, was dieser Tab schon geschrieben hatte (reload): gleich zurückschreiben (die
    // Abrechnung beim Ende hier hat es vielleicht schon getan)
    if (this.owe || this.ownOwe) this.payBack();
  }

  /**
   * Zurückschreiben, was dem Stand im Speicher fehlt (reload: owe) – einen Augenblick später (TAB_BACK): Was andere Tabs
   * inzwischen geschrieben haben, liest er vorher noch. Läuft hier ein Stream, mit seinem Zwischenstand (der einen
   * fremden vorher bucht, Regel 1).
   */
  payBack() {
    if (this.backing) return;
    this.backing = true;
    this.wait(TAB_BACK + this.spread)
      .then(() => {
        this.backing = false;
        // (interim liest vorher neu; ohne offenen Stream schreibt es nur, was noch fehlt)
        if (this.owe || this.ownOwe) this.interim();
      })
      .catch((e) => reportError(e, 'Spielstand'));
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
          // Genau den gelesenen Stand verwenden. Scheitert ein zweites Lesen, buchen wir sonst womöglich zu wenig.
          const st = this.stale(true);
          if (st?.pending?.tab !== tab) return;
          this.sync(TEXT.get(st) === this.text ? null : st);
          // Ein Zwischenstand ohne Zeichen lk stammt von einem Tab, der keine Sperre hält (das Spiel vor PR 232, solange
          // nach dem Ausrollen noch einer offen ist): Seine Sperre ist immer frei, auch während er streamt. Für ihn gilt
          // die Zeitregel wie ohne Web Locks (Audit 10, Befund Z2, 18.12.2026: Ein neuer Tab buchte den laufenden
          // Stream des alten gleich, und der alte am Ende noch einmal ganz – er kennt settled nicht).
          const q = this.save.pending;
          if (q && q.tab === tab && !q.lk && livePending(this.save, this.tab, this.now())) return;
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
    this.store();
    // … und sein eigener Zwischenstand steht gleich wieder im Spielstand
    if (mine) this.interim();
    this.h.booked?.();
    return true;
  }
}
