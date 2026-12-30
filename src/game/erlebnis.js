// Ein Erlebnis an der Parklücke: was dort statt des Mitleidskaufs geschieht, wenn die Stadt eine besondere Erinnerung an
// SkylineTV LIVE hat (data-erlebnisse.js). Angefangen hat es mit dem Besuch bei Ed Debbie’s in Chicago (der Eigentümer,
// 28.12.2026: „Es wird kein Mitleidskauf, sonder ein Besuch der besonderen Art.“). Ansage, freie Lücke und Einparken sind
// dieselben wie an jeder Parklücke (marktkauf.js), dann läuft:
//
// 1. Phase 'aus': Mini Adam ist ausgestiegen.
// 2. Phase 'besuch': die Akte dieses Besuchs, Schritt für Schritt. Jeder Schritt wartet, bis sein Satz gesprochen ist. Beim
//    nächsten Besuch kommt etwas anderes (save.erlebnisse).
// 3. Phase 'wahl': Am Rand steht, was zur Wahl steht (tafel, ui/kauftafel.js). Es ist wie beim Mitleidskauf: Was der Spieler nur
//    markiert, zählt nicht. Nimmt er nichts, geschieht, was unter ohne steht.
// 4. Phase 'zahlt', nur wo mit Karte bezahlt wird (karte): Rechnung und Trinkgeld werden gebucht.
// 5. Phase 'danach': was auf die Entscheidung folgt. Kommen danach noch Akte, geht es mit 'besuch' weiter.
// 6. Phase 'ein': zurück zum Wagen, ab da wieder wie überall.
//
// Eine Entscheidung (wahlen): kopf, wo – die beiden Zeilen im Kopf der Tafel, frage, regel – die Zeile unter der Auswahl, tippe – die
// Anleitung am Touchscreen, nimmt – das Tätigkeitswort zur Taste, ergebnis – was danach dort steht ({t}: der Preis, {w}: der Name),
// sonst – was ohne Wahl geschieht · dinge – [{ was, euro (fehlt: kein Preis), danach (Schritte), chat }], ohne – dasselbe, wenn er
// nichts nimmt, ohneMarkt – statt ohne, solange Weihnachtsmarktzeit ist · karte – { rechnung, bezahlt, ohne }: Danach bezahlt er mit Karte, rechnung und euro zusammen · art – 'rechnung': Die Tafel
// sieht aus wie ein Kassenzettel.
//
// Gäste (gaeste): Wo echte Fans mitspielen (Speyer), kommen bei jedem Besuch andere. Der Spielstand merkt sich, wer in dieser Runde schon da
// war (save.gaesteDran). Wer als Nächstes kommt, steht schon vorher fest: Er wartet am Stand, wenn der Wagen heranfährt.
//
// Bild, Figuren und Bewegungen macht scenes/erlebnis.js. Es liest run: akt, schritt (aus den Daten), seit (wann er begann).
import { ERLEBNISSE } from '../data-erlebnisse.js';
import { marktzeit } from '../data-weihnachtsmarkt.js';
import { FRIST } from './frist.js';
import { fillTemplate } from '../data.js';
import { fmtEuro } from '../util.js';
import { zufall } from '../zufall.js';
import { waehle } from './kaufwahl.js';

const WURF = zufall('gaeste');

/**
 * Takt (Sekunden): aus – aussteigen, bis der erste Satz kommt (das Bild blendet dabei um), pause – zwischen zwei Sätzen,
 * bedenkzeit – so lange wartet die Szene auf den Spieler (von vorn, sooft er etwas anderes markiert), zeigt – so
 * lange steht danach noch da, was es wurde, karte – ab dann piept das Lesegerät, zahlt – so lange dauert das Bezahlen, chat –
 * wann nach dem Satz, auf den er sich bezieht, der Chat die Zeilen eines Akts schreibt, schluss – so lange bleibt das letzte Bild.
 */
export const TAKT = { aus: 1.1, pause: 0.22, bedenkzeit: 16, zeigt: 1.0, karte: 0.8, zahlt: 1.7, chat: [0.5, 1.5, 2.7, 3.8, 4.8], schluss: 0.7 };

const vorbei = (dauer, soll) => dauer + 1e-9 >= soll;
/** Was die Schritte s zusammen kosten. */
const summe = (s) => s.reduce((n, { zahlt }) => n + Math.max(0, zahlt?.euro ?? 0), 0);
/** Alles, was in dieser Entscheidung am Ende herauskommen kann. */
export const enden = (wahl) => [...wahl.dinge, wahl.ohne, ...(wahl.ohneMarkt ? [wahl.ohneMarkt] : [])];
/** Was geschieht, wenn der Spieler nichts aussucht. Zur Weihnachtsmarktzeit gilt ohneMarkt, wo es das gibt. */
export const ohneWahl = (wahl, g) => (wahl.ohneMarkt && marktzeit(g.streamT, g.jahreszeit) ? wahl.ohneMarkt : wahl.ohne);
const wahlKostet = (w) => Math.max(...enden(w).map((d) => (w.karte ? w.karte.rechnung + (d.euro ?? 0) : 0) + summe(d.danach)));

/** Was ein Besuch von E (ERLEBNISSE) höchstens kostet: So viel muss die Kasse hergeben. */
export const hoechstens = (E) => Math.max(...E.besuche.map((b) => b.reduce((n, a) => n + (a.wahl ? wahlKostet(E.wahlen[a.wahl]) : a.gast === undefined ? summe(E.akte[a].schritte) : 0), 0)));

/**
 * Alles, was in einem Besuch der Reihe nach geschieht: Schritte, jeder mit seinem Akt, und Entscheidungen ({ wahl }). gaeste: wer heute etwas
 * bekommt (Erlebnis.gaeste), in seinen Schritten steht sein Name und der wievielte Gast er ist (gast).
 */
const folge = (E, besuch, gaeste) => besuch.flatMap((a) => {
  if (a.wahl) return [{ wahl: E.wahlen[a.wahl] }];
  if (a.gast === undefined) return E.akte[a].schritte.map((s) => ({ ...s, akt: a }));
  const { name, akt } = gaeste[a.gast];
  return E.akte[akt].schritte.map((s) => ({ ...s, akt, gast: a.gast, ...(s.t && { t: s.t.replace('{gast}', () => name) }) }));
});

/** Die laufende Runde aus denen, die schon da waren: Sind es alle, beginnt eine neue, und niemand war in ihr schon da. */
const laufend = (namen, da) => (namen.every((n) => da.includes(n)) ? [] : da);
/**
 * Wer als Nächstes kommt: je von namen, zuerst die, die in dieser Runde noch nicht da waren. Endet sie mitten im Besuch, kommt der Nächste schon
 * aus der neuen. Wer beim letzten Besuch da war, wartet, solange noch jemand anderes übrig ist.
 * dran: { runde: wer in dieser Runde schon da war, zuletzt: wer beim letzten Besuch da war } (save.gaesteDran)
 */
export function naechsteGaeste(namen, dran, je, random) {
  const raus = [];
  let runde = laufend(namen, dran.runde);
  while (raus.length < Math.min(je, namen.length)) {
    const frei = namen.filter((n) => !runde.includes(n) && !raus.includes(n));
    const andere = frei.filter((n) => !dran.zuletzt.includes(n));
    const aus = andere.length ? andere : frei;
    const name = aus[Math.floor(random() * aus.length)];
    raus.push(name);
    runde = laufend(namen, [...runde, name]);
  }
  return raus;
}
/** … und wer danach schon da war. gaeste: in der Reihenfolge, in der sie dran waren – nur wer nach dem Ende einer Runde kam, zählt für die neue. */
export const nachDemBesuch = (namen, dran, gaeste) => ({ runde: gaeste.reduce((runde, n) => laufend(namen, [...runde, n]), laufend(namen, dran.runde)), zuletzt: gaeste });

/** Eine Entscheidung in derselben Form wie das Menü beim Mitleidskauf (kaufwahl.js menue): So gelten dieselben Tasten. */
const menue = (w, t) => ({
  auswahl: w.dinge, dinge: w.dinge.map((d) => ({ name: d.was, preis: d.euro ?? null, ding: null })),
  favorit: null, stand: [null], stimmen: [], i: 0, fertig: true, zeiger: null, fest: false, ab: t,
});

export class Erlebnis {
  /** markt: die Parklücke (Marktkauf). Er spricht, ruft im Chat und wechselt die Phasen. */
  constructor(markt) {
    this.markt = markt;
    this.reset();
  }

  /** Neuer Stream. hier, dran: wie erlebnisse und gaesteDran im Spielstand, wenn es keinen gibt; kommen: wer als Nächstes wo zu Gast ist. */
  reset() {
    this.hier = {};
    this.dran = { runde: [], zuletzt: [] };
    this.kommen = {};
  }

  /** Ist Mini Adam gerade mittendrin (nicht im Wagen)? */
  get drin() {
    const { run: R } = this.markt;
    return !!R?.besuch && !['einparken', 'ein', 'ausparken'].includes(R.phase);
  }

  /** Reicht das Geld für das Erlebnis laden? Was nichts kostet, geht immer. */
  kannHin(laden) {
    const preis = hoechstens(ERLEBNISSE[laden]);
    return preis === 0 || this.markt.g.gags.kannZahlen(preis);
  }

  /** Der wievielte Besuch von laden der nächste ist (der erste: 0). */
  nummer(laden) {
    const { save } = this.markt.g;
    return save ? save.erlebnisse?.[laden] ?? 0 : this.hier[laden] ?? 0;
  }

  /** Wer beim nächsten Besuch von laden zu Gast ist: [{ name, akt }], oder null, wo niemand mitspielt. Bis dahin sind es dieselben. */
  gaeste(laden) {
    const { gaeste: G } = ERLEBNISSE[laden];
    if (!G) return null;
    const n = this.nummer(laden);
    this.kommen[laden] ??= naechsteGaeste(G.namen, this.markt.g.save?.gaesteDran ?? this.dran, G.je, WURF.random);
    return this.kommen[laden].map((name, i) => ({ name, akt: G.akte[(n * G.je + i) % G.akte.length] }));
  }

  /** Was zu einem Besuch in run steht (Marktkauf.start), oder null, wenn das Geld nicht reicht. */
  plane(laden) {
    if (!this.kannHin(laden)) return null;
    const E = ERLEBNISSE[laden];
    const n = this.nummer(laden);
    const gaeste = this.gaeste(laden);
    // (nr: der wievielte es ist, i: wo er in schritte gerade ist, k: wo in dem, was gerade läuft, gibt: was der Spieler ausgesucht hat)
    return { besuch: E, nr: n, gaeste, schritte: folge(E, E.besuche[n % E.besuche.length], gaeste), i: -1, k: -1, schritt: null, akt: null, seit: 0, stille: 0, wahl: null, frage: null, gibt: null };
  }

  /** Eine Phase beginnt (Marktkauf.phase). */
  beginnt(p) {
    const { run: R, g } = this.markt;
    if (p === 'besuch') this.schritt(R.i + 1);
    else if (p === 'wahl') {
      R.frage = R.schritte[++R.i].wahl;
      R.wahl = menue(R.frage, g.t);
      R.schritt = R.gibt = null;
    } else if (p === 'danach') {
      // (wo er mit Karte bezahlt, zählt der Besuch schon ab dann)
      if (!this.weiter && !R.frage.karte) this.zaehlt(R);
      this.schritt(0);
    }
  }

  /** Kommt nach dem, was gerade läuft, noch etwas? */
  get weiter() {
    const { run: R } = this.markt;
    return R.i + 1 < R.schritte.length;
  }

  /** Schritt k der laufenden Folge beginnt: Wer etwas zu sagen hat, sagt es, und der Chat schreibt dazu. */
  schritt(k) {
    const { markt } = this;
    const { run: R, g } = markt;
    const danach = R.phase === 'danach';
    const s = (danach ? R.gibt.danach : R.schritte)[k];
    R.k = k;
    if (!danach) R.i = k;
    R.schritt = s;
    R.akt = danach ? 'danach' : s.akt;
    R.seit = R.stille = g.t;
    R.satz = null;
    // (kommt nach der Entscheidung noch etwas, zählt der Besuch ab dem letzten Akt)
    if (!danach && s.akt === R.schritte.at(-1).akt) this.zaehlt(R);
    // Wenn die Stimme noch wartet, darf der Chat den Satz nicht vorwegnehmen.
    const reaktion = () => {
      if (!s.chat) return;
      const { chat } = danach ? R.gibt : R.besuch.akte[s.akt];
      markt.rufe(TAKT.chat.slice(0, chat.length), (i) => chat[i].t);
    };
    if (s.t) markt.sag(s.w, s.t, s.zu ?? 'dort', reaktion);
    else reaktion();
    if (s.ton) g.audio[s.ton[0]]?.(...s.ton.slice(1));
    if (s.zahlt) this.muenze(s.zahlt);
  }

  update(R, t) {
    const { markt } = this;
    const { g } = markt;
    if (R.phase === 'aus') {
      if (vorbei(t, TAKT.aus)) markt.phase('besuch');
    } else if (R.phase === 'besuch' || R.phase === 'danach') {
      const s = R.schritt;
      if (s.t && !markt.gesagt()) R.stille = g.t;
      if (!vorbei(g.t - R.seit, s.dauer ?? 0) || (s.t && !vorbei(g.t - R.stille, TAKT.pause))) return;
      if (R.phase === 'danach' && R.k + 1 < R.gibt.danach.length) this.schritt(R.k + 1);
      else if (this.weiter) {
        if (R.schritte[R.i + 1].wahl) markt.phase('wahl');
        else if (R.phase === 'danach') markt.phase('besuch');
        else this.schritt(R.i + 1);
      } else if (vorbei(g.t - R.stille, TAKT.schluss)) this.geht();
    } else if (R.phase === 'wahl') {
      if (R.gibt) {
        if (vorbei(g.t - R.seit, TAKT.zeigt)) markt.phase(R.frage.karte ? 'zahlt' : 'danach');
      } else if (R.wahl.fest || this.rest() === 0) {
        // (was nur markiert ist, zählt nicht)
        if (!R.wahl.fest) R.wahl.zeiger = null;
        R.gibt = R.wahl.auswahl[R.wahl.zeiger] ?? ohneWahl(R.frage, g);
        R.seit = g.t;
      }
    } else if (R.phase === 'zahlt') {
      if (!R.bezahlt && vorbei(t, TAKT.karte)) this.zahlen(R);
      else if (vorbei(t, TAKT.zahlt)) markt.phase('danach');
    }
  }

  /** Mini Adam geht: Die Musik bleibt dort. */
  geht() {
    this.markt.g.audio.stopMusik?.();
    this.markt.phase('ein');
  }

  /** So viel geht aus der Kasse des Streams, immer in dieselbe Zeile der Abrechnung (weniger als null: Es kommt zurück). */
  bucht(R, euro) {
    const { g } = this.markt;
    const { posten } = R.besuch;
    R.bezahlt += euro;
    g.money -= euro;
    g.breakdown[posten] = (g.breakdown[posten] || 0) - euro;
    g.ui.money(-euro, posten);
  }

  /** Eine Münze geht hinein oder kommt zurück: zahlt – { euro, t: was am Rand steht }. */
  muenze({ euro, t }) {
    const { run: R, g } = this.markt;
    this.bucht(R, euro);
    g.ui.toast(t, euro > 0 ? 'info' : 'good', 'mitleid', null, FRIST.jetzt);
    g.audio.coin?.();
  }

  /** Rechnung und Trinkgeld mit Karte. */
  zahlen(R) {
    const { g } = this.markt;
    const { rechnung, bezahlt, ohne } = R.frage.karte;
    const { euro } = R.gibt;
    this.bucht(R, rechnung + euro);
    g.ui.toast(fillTemplate(euro ? bezahlt : ohne, { t: fmtEuro(euro) }), 'good', 'mitleid', null, FRIST.jetzt);
    g.audio.kasse();
    if (!this.weiter) this.zaehlt(R);
  }

  /** Der Besuch zählt: Er freut den Chat wie eine Folge, und beim nächsten Mal kommt etwas anderes. */
  zaehlt(R) {
    if (R.gezaehlt) return;
    R.gezaehlt = true;
    const { g } = this.markt;
    R.zuschauer = g.viewers;
    g.eco.cheer('mitleid');
    g.hoehepunkt?.();
    this.hier[R.laden] = (this.hier[R.laden] ?? 0) + 1;
    if (g.save) g.save.erlebnisse = { ...g.save.erlebnisse, [R.laden]: (g.save.erlebnisse?.[R.laden] ?? 0) + 1 };
    if (!R.gaeste) return;
    this.dran = nachDemBesuch(R.besuch.gaeste.namen, g.save?.gaesteDran ?? this.dran, R.gaeste.map((x) => x.name));
    if (g.save) g.save.gaesteDran = this.dran;
    this.kommen = {};
  }

  /** Der Wagen darf weiter (Marktkauf.finish). */
  fertig(R) {
    this.markt.g.zuwachs?.(R.besuch.name, R.zuschauer);
  }

  /** So viele Sekunden wartet die Szene noch auf den Spieler, null: Es steht fest. */
  rest() {
    const { run: R, g } = this.markt;
    return R.gibt || R.wahl.fest ? null : Math.max(0, R.wahl.ab + TAKT.bedenkzeit - g.t);
  }

  /** Der Spieler sucht etwas aus (wie Marktkauf.waehle). */
  waehle(was) {
    const { run: R, g } = this.markt;
    if (R.phase !== 'wahl' || R.gibt || !was || !waehle(R.wahl, was)) return;
    R.wahl.ab = g.t;
    g.audio.click?.();
  }

  /** Die Tafel am Rand (ui/kauftafel.js), solange er etwas aussucht, sonst null. */
  tafel() {
    const { run: R, g } = this.markt;
    if (R.phase !== 'wahl') return null;
    const { wahl: w, frage: F } = R;
    return {
      art: F.art ?? 'erlebnis', texte: F, wahl: w, dinge: w.dinge, stand: null, stimmen: 0, favorit: null, zeiger: w.zeiger, fest: w.fest,
      entschieden: !!R.gibt, gegen: false, rest: this.rest(), dauer: TAKT.bedenkzeit, rechnung: F.karte?.rechnung ?? null, device: g.touchUI ? 'touch' : g.device,
    };
  }
}
