// Der Besuch bei Ed Debbie’s in Chicago: was dort statt des Mitleidskaufs geschieht (der Eigentümer, 28.12.2026: „Es wird
// kein Mitleidskauf, sonder ein Besuch der besonderen Art.“). Ansage, freie Lücke und Einparken sind dieselben wie an jeder
// Parklücke (marktkauf.js), dann sitzt Mini Adam am Tisch, und die Kellnerin ist mit Absicht unfreundlich:
//
// 1. Phase 'aus': Er ist ausgestiegen und sitzt schon am Fenster.
// 2. Phase 'besuch': die Akte dieses Besuchs, Schritt für Schritt (data-eddebevics.js ED_BESUCHE). Jeder Schritt wartet, bis
//    sein Satz gesprochen ist. Beim nächsten Besuch kommt etwas anderes (save.edBesuche).
// 3. Phase 'wahl': Am Rand steht die Rechnung (tafel, ui/kauftafel.js), und der Spieler sucht das Trinkgeld aus. Es ist wie
//    beim Mitleidskauf: Nimmt er nichts, gibt es auch keins.
// 4. Phase 'zahlt': Er bezahlt mit Karte, Rechnung und Trinkgeld werden gebucht. Phase 'danach': wie sie das findet.
// 5. Phase 'ein': zurück zum Wagen, ab da wieder wie überall.
//
// Bild, Figuren und Bewegungen macht scenes/eddebevics.js. Es liest run: akt, schritt (aus den Daten), seit (wann er begann).
import { ED_AKTE, ED_BESUCHE, ED_OHNE, ED_RECHNUNG, ED_TEXT, ED_TRINKGELD } from '../data-eddebevics.js';
import { FRIST } from './frist.js';
import { fillTemplate } from '../data.js';
import { fmtEuro } from '../util.js';
import { waehle } from './kaufwahl.js';

/**
 * Takt (Sekunden): aus – aussteigen, bis der erste Satz kommt (das Bild blendet dabei um), pause – zwischen zwei Sätzen,
 * bedenkzeit – so lange wartet die Kellnerin auf das Trinkgeld (von vorn, sooft der Spieler etwas anderes markiert), zeigt – so
 * lange steht danach noch da, was es wurde, karte – ab dann piept das Lesegerät, zahlt – so lange dauert das Bezahlen, chat –
 * wann nach dem Satz, auf den er sich bezieht, der Chat die Zeilen eines Akts schreibt, schluss – so lange bleibt das letzte Bild.
 */
export const ED_TAKT = { aus: 1.1, pause: 0.22, bedenkzeit: 16, zeigt: 1.0, karte: 0.8, zahlt: 1.7, chat: [0.5, 1.5, 2.7, 3.8, 4.8], schluss: 0.7 };
/** Was ein Besuch höchstens kostet: So viel muss die Kasse hergeben. */
export const ED_HOECHSTENS = ED_RECHNUNG + Math.max(...ED_TRINKGELD.map((t) => t.euro));
/** So heißt der Posten in der Abrechnung (data.js FINES). */
export const ED_POSTEN = 'Ed Debbie’s';

const vorbei = (dauer, soll) => dauer + 1e-9 >= soll;
/** Die Schritte eines Besuchs, jeder mit seinem Akt. */
const schritteVon = (akte) => akte.flatMap((name) => ED_AKTE[name].schritte.map((s) => ({ ...s, akt: name })));

export class EdBesuch {
  /** markt: die Parklücke (Marktkauf). Er spricht, ruft im Chat und wechselt die Phasen. */
  constructor(markt) {
    this.markt = markt;
    this.hier = 0;
  }

  /** Neuer Stream. */
  reset() {
    this.hier = 0;
  }

  /** Sitzt Mini Adam gerade im Lokal? */
  get drin() {
    const { run: R } = this.markt;
    return !!R?.besuch && !['einparken', 'ein', 'ausparken'].includes(R.phase);
  }

  /** Was zu einem Besuch in run steht (Marktkauf.start), oder null, wenn das Geld nicht reicht. */
  plane() {
    const { g } = this.markt;
    if (!g.gags.kannZahlen(ED_HOECHSTENS)) return null;
    const n = (g.save?.edBesuche ?? 0) + (g.save ? 0 : this.hier);
    const akte = ED_BESUCHE[n % ED_BESUCHE.length];
    // (wahl: dieselbe Form wie beim Mitleidskauf, kaufwahl.js menue: So gelten dieselben Tasten)
    const dinge = ED_TRINKGELD.map((t) => ({ name: t.was, preis: t.euro, ding: null }));
    const wahl = { auswahl: ED_TRINKGELD, dinge, favorit: null, stand: [null], stimmen: [], i: 0, fertig: true, zeiger: null, fest: false, ab: 0 };
    return { besuch: true, akte, schritte: schritteVon(akte), i: -1, schritt: null, akt: null, seit: 0, stille: 0, wahl, gibt: null };
  }

  /** Eine Phase beginnt (Marktkauf.phase). */
  beginnt(p) {
    const { run: R, g } = this.markt;
    if (p === 'besuch' || p === 'danach') this.schritt(0);
    else if (p === 'wahl') {
      R.wahl.ab = g.t;
      R.schritt = null;
    }
  }

  /** Schritt i der laufenden Folge beginnt: Wer etwas zu sagen hat, sagt es, und der Chat schreibt dazu. */
  schritt(i) {
    const { markt } = this;
    const { run: R, g } = markt;
    const danach = R.phase === 'danach';
    const s = (danach ? R.gibt.danach : R.schritte)[i];
    R.i = i;
    R.schritt = s;
    R.akt = danach ? 'danach' : s.akt;
    R.seit = R.stille = g.t;
    R.satz = null;
    // Wenn die Stimme noch wartet, darf der Chat den Satz nicht vorwegnehmen.
    const reaktion = () => {
      if (!s.chat) return;
      const { chat } = danach ? R.gibt : ED_AKTE[s.akt];
      markt.rufe(ED_TAKT.chat.slice(0, chat.length), (k) => chat[k].t);
    };
    if (s.t) markt.sag(s.w, s.t, s.zu ?? 'sie', reaktion);
    else reaktion();
    if (s.tut === 'kommt') g.audio.diner?.(0);
    if (s.tut === 'party') g.audio.diner?.(1);
    if (s.akt && s.bild === 'adam' && R.schritte[i - 1]?.tut === 'party') g.audio.diner?.(0.4);
  }

  update(R, t) {
    const { markt } = this;
    const { g } = markt;
    if (R.phase === 'aus') {
      if (vorbei(t, ED_TAKT.aus)) markt.phase('besuch');
    } else if (R.phase === 'besuch' || R.phase === 'danach') {
      const s = R.schritt;
      if (s.t && !markt.gesagt()) R.stille = g.t;
      if (!vorbei(g.t - R.seit, s.dauer ?? 0) || (s.t && !vorbei(g.t - R.stille, ED_TAKT.pause))) return;
      const alle = R.phase === 'danach' ? R.gibt.danach : R.schritte;
      if (R.i + 1 < alle.length) this.schritt(R.i + 1);
      else if (R.phase === 'besuch') markt.phase('wahl');
      else if (vorbei(g.t - R.stille, ED_TAKT.schluss)) this.geht();
    } else if (R.phase === 'wahl') {
      if (R.gibt) {
        if (vorbei(g.t - R.seit, ED_TAKT.zeigt)) markt.phase('zahlt');
      } else if (R.wahl.fest || this.rest() === 0) {
        // (was nur markiert ist, zählt nicht: Wer nichts nimmt, gibt nichts)
        if (!R.wahl.fest) R.wahl.zeiger = null;
        R.gibt = R.wahl.auswahl[R.wahl.zeiger] ?? ED_OHNE;
        R.seit = g.t;
      }
    } else if (R.phase === 'zahlt') {
      if (!R.bezahlt && vorbei(t, ED_TAKT.karte)) this.zahlen(R);
      else if (vorbei(t, ED_TAKT.zahlt)) markt.phase('danach');
    }
  }

  /** Mini Adam geht: Die Musik bleibt im Lokal. */
  geht() {
    this.markt.g.audio.stopMusik?.();
    this.markt.phase('ein');
  }

  /** Rechnung und Trinkgeld aus der Kasse des Streams, eine Zeile der Abrechnung. Ein Besuch hier freut den Chat wie eine Folge. */
  zahlen(R) {
    const { g } = this.markt;
    const { euro } = R.gibt;
    const summe = ED_RECHNUNG + euro;
    R.zuschauer = g.viewers;
    R.bezahlt = summe;
    g.money -= summe;
    g.breakdown[ED_POSTEN] = (g.breakdown[ED_POSTEN] || 0) - summe;
    g.ui.money(-summe, ED_POSTEN);
    g.ui.toast(fillTemplate(euro ? ED_TEXT.bezahlt : ED_TEXT.ohne, { t: fmtEuro(euro) }), 'good', 'mitleid', null, FRIST.jetzt);
    g.audio.kasse();
    g.eco.cheer('mitleid');
    g.hoehepunkt?.();
    this.hier++;
    if (g.save) g.save.edBesuche = (g.save.edBesuche ?? 0) + 1;
  }

  /** Der Wagen darf weiter (Marktkauf.finish). */
  fertig(R) {
    this.markt.g.zuwachs?.(ED_POSTEN, R.zuschauer);
  }

  /** So viele Sekunden wartet die Kellnerin noch auf das Trinkgeld, null: Es steht fest. */
  rest() {
    const { run: R, g } = this.markt;
    return R.gibt || R.wahl.fest ? null : Math.max(0, R.wahl.ab + ED_TAKT.bedenkzeit - g.t);
  }

  /** Der Spieler sucht das Trinkgeld aus (wie Marktkauf.waehle). */
  waehle(was) {
    const { run: R, g } = this.markt;
    if (R.phase !== 'wahl' || R.gibt || !was || !waehle(R.wahl, was)) return;
    R.wahl.ab = g.t;
    g.audio.click?.();
  }

  /** Die Rechnung am Rand (ui/kauftafel.js), solange er das Trinkgeld aussucht, sonst null. */
  tafel() {
    const { run: R, g } = this.markt;
    if (R.phase !== 'wahl') return null;
    const { wahl: w } = R;
    return {
      art: 'rechnung', wahl: w, laden: ED_TEXT.name, dinge: w.dinge, stand: null, stimmen: 0, favorit: null, zeiger: w.zeiger, fest: w.fest,
      entschieden: !!R.gibt, gegen: false, rest: this.rest(), dauer: ED_TAKT.bedenkzeit, rechnung: ED_RECHNUNG, device: g.touchUI ? 'touch' : g.device,
    };
  }
}
