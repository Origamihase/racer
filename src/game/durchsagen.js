// Sprachdurchsagen der Zuschauer (Besitzer, 25.11.2026: „Es sollte mehr Sprachdurchsagen und mehr Abwechslung dabei
// geben“): je Stream ein gemischter Stapel aus allen Durchsagen (data.js DURCHSAGEN, bei Regen auch DURCHSAGEN_REGEN) –
// keine kommt doppelt, bevor nicht jede, die gerade passt, einmal dran war. Was zum Moment passt (eben geblitzt, ein
// Rempler, eine Folge BrunnenTV vorbei, frisch geladen, eine große Spende, die linke Spur frei), kommt zuerst; andere
// Durchsagen zur Lage (Autobahn, Ort, Landstraße, Regen, später Abend, Akku, Laune, Ziel) gern vor den allgemeinen.
// Dazu hat jeder Ort der Karte eigene (Besitzer, 22.12.2026: „Jede Stadt soll weitere eigene individuelle Nachrichten im
// Chat und Sprachdurchsagen bekommen“; data-orte-durchsagen.js): Sie kommen, wenn der Wagen durch ihn fährt oder er das
// Navi-Ziel ist, jede höchstens einmal je Stream, und keine erzählt, was eine andere dort schon erzählt hat (kern).
// Eigener Zufall je Stream (mulberry32, wie die Gags): Abstände, Stapel, Käufer und Platzhalter ziehen nie aus
// Math.random. Gesprochen wird nur in einer ruhigen Lücke (game/parts/ereignisse.js updateDurchsagen).
import { DURCHSAGEN, DURCHSAGEN_REGEN, CHAT_CITIES, viewerNameAt } from '../data.js';
import { ORT_DURCHSAGEN } from '../data-orte-durchsagen.js';
import { mulberry32 } from '../util.js';
import { places } from '../map/graph.js';

/**
 * Takt der Durchsagen (Sekunden): gap Abstand von Kauf zu Kauf auf der Ereignis-Uhr (die erste würfelt Game.start wie
 * bisher), eager: so viel schneller oder langsamer läuft diese Uhr höchstens mit der Laune des Publikums (economy.js
 * activity; bei 1 etwa alle 36 s, am Ende der Skala 28 und 42 s) · after: nach einem Moment so bald die nächste, aber
 * nicht vor soon Sekunden nach dem letzten Kauf · min: so lange nach dem Beginn der letzten spricht keine neue · big: ab
 * so viel Euro ist eine Spende ein Moment · moment: so lange gilt er (FACTS geblitzt …) · quiet: so viele Sekunden ist
 * vor und nach einer Durchsage keine andere Stimme zu hören · studio: ist das Sprachstudio so bald dran, hat es Vorrang ·
 * goal: so kurz vor dem Brunnen beginnt keine mehr (gleich kommt die Folge) · speak: so lange nach der Spende spricht
 * sie frühestens · lage: Anteil der Züge, in denen eine Durchsage zur Lage vor den allgemeinen kommt · ort: Anteil der
 * Züge, in denen ein Ort zuerst seine eigene bekommt (hier: der Wagen fährt durch ihn oder eben aus ihm hinaus; folge:
 * ebenso, und die Folge BrunnenTV dort ist eben vorbei; ziel: er ist das Navi-Ziel).
 */
export const DS = { gap: [27, 45], eager: [0.85, 1.3], after: [4, 9], soon: 25, min: 18, big: 100, moment: 45, quiet: 2.5, studio: 4, goal: 25, speak: 1.2, lage: 0.6, ort: { hier: 0.9, folge: 0.6, ziel: 0.65 } };
/**
 * Momente, die eine Durchsage auslösen können (Game.dsMoment), und das Stichwort (when), das zu ihnen passt. Dazu das
 * Ortsschild ('schild', ohne Stichwort): Fährt der Wagen in einen Ort, kommt bald dessen eigene (Durchsagen.eigene).
 */
export const MOMENTS = { blitz: 'geblitzt', rempler: 'rempler', folge: 'folge', laden: 'geladen', spende: 'spende', links: 'links' };
const MOMENT_KEYS = new Set(Object.values(MOMENTS));
/**
 * Platzhalter einer Durchsage und die Stichworte, von denen eins ihren Wert sicherstellt (city: ein Ort aus dem Chat,
 * immer da; ein Ziel steht bei ziel, nah, weit und offen im Navi).
 */
export const SLOTS = { city: [], ort: ['ort'], gleich: ['gleich'], ziel: ['ziel', 'nah', 'weit', 'offen'], brunnen: ['ziel', 'nah', 'weit', 'offen'], spender: ['spende'] };

/** Die allgemeinen Durchsagen: die Regen-Durchsagen tragen ihr Stichwort mit. */
export const ALL = [...DURCHSAGEN, ...DURCHSAGEN_REGEN.map((d) => ({ ...d, when: d.when ? d.when + ' regen' : 'regen' }))];
/** Der ganze Stapel: die allgemeinen, dahinter die eigenen der Orte (sie tragen ihren Ort, places[].key). */
export const STAPEL = [...ALL, ...Object.entries(ORT_DURCHSAGEN).flatMap(([ort, list]) => list.map((d) => ({ ...d, ort })))];
/**
 * Der Klassiker: der Unterhosen-Witz (Platz in STAPEL). Unter über tausend Durchsagen kam er nur noch in etwa jedem
 * zwanzigsten Stream von einer halben Stunde. (Der Eigentümer, 24.12.2026: „Ich vermisse den Unterhosenwitz. Der kommt
 * irgendwie gar nicht mehr.“, „nicht zu oft, aber doch ab und zu mal“) Deshalb hat er seine eigene Uhr, in Sekunden des
 * Streams: erst, irgendwann in dieser Spanne wird er fällig, also in ungefähr jedem zweiten Stream von einer halben
 * Stunde, und wieder, so lange nach einem Mal frühestens das nächste.
 */
export const KLASSIKER = ALL.findIndex((d) => d.adam === 'unterhose');
export const KLASSIKER_UHR = { erst: [300, 3300], wieder: [2700, 4500] };
/** Zu jedem Ort die Plätze seiner Durchsagen in STAPEL. */
const PLAETZE = new Map(Object.keys(ORT_DURCHSAGEN).map((ort) => [ort, []]));
STAPEL.forEach((d, i) => d.ort && PLAETZE.get(d.ort).push(i));
const keysOf = (d) => (d.when ? d.when.split(' ') : []);
/**
 * Stichworte, die nur ausschließen, wann eine Durchsage falsch wäre. Sie gelten fast immer und sagen nichts über die Lage
 * (DS.lage). (Code-Audit 11 R78-A6, 24.12.2026: Seit „meine erste Spende!“ und „Nächstes Ziel ist bitte Siegen.“ so ein
 * Stichwort hatten, kamen beide in 27 von 28 mitgelesenen Streams, eine ohne Stichwort höchstens in zehn. trocken und
 * faehrt ebenso: „Das Wetter: heiter bis Alter“ nicht bei Regen, „Hier fährt der Erfinder von IRL“ nicht im Stand)
 */
const NUR_OHNE = new Set(['nichtsiegen', 'neuling', 'trocken', 'faehrt']);
/** Handelt die Durchsage von der Lage: Autobahn, Ort, Regen, Akku, Laune, Ziel … (ein Stichwort außer NUR_OHNE)? */
export const zurLage = (d) => keysOf(d).some((k) => !NUR_OHNE.has(k));

/** Klein, ohne Punkte auf den Umlauten und ohne ß: Fahrräder → fahrrader. */
const glatt = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
/** Wörter, die in Zeilen zu jedem Ort stehen und nichts darüber sagen, worum es geht (wie kern: glatt, auf sechs gekürzt). */
const ALLERWELT = new Set(
  (
    'der die das den dem des ein eine einen einem einer eines ich wir ihr sie wer was wie wo und auf bei beim von vor zum zur mit nur für ach man mal hat ist gab ' +
    'adam adams mini chat navi auto herr euro cent brunnen schönnbrun schöner stream livestream sprachstudio durchsage achtung hinweis grüße hallo bitte danke heute damals dann ' +
    'immer einmal wieder endlich einfach leider sofort trotzdem weiter gleich nicht nichts nach noch auch aber kein keine keiner alle alles ' +
    'andere ganze große gute kleine erst erste zwei drei vier fünf sehr ohne hier euer eure steht stehen stand liegt liegen kommt kommen heißt macht machen fahrt wurde werden waren ' +
    'hatte haben wollte zurück durch minute stunde meter jahre kamera wasser zuschauer deutsch stadt straße sankt leute immerhin selbst schon sogar'
  )
    .split(' ')
    .map((w) => glatt(w).slice(0, 6)),
);
/**
 * Worum es in einem Satz über den Ort (places[].key) geht: seine Hauptwörter ab drei und anderen Wörter ab fünf
 * Buchstaben, auf sechs gekürzt (Fahrrad, Fahrräder), ohne den Namen des Orts (Bremen, Bremer) und ohne ALLERWELT.
 */
export function kern(text, ort) {
  const p = places.find((q) => q.key === ort);
  const namen = (glatt(ort + ' ' + (p ? p.name : '')).match(/[a-z]{3,}/g) || []).map((n) => n.slice(0, 5));
  // (ohne \p{L}: Den Ausdruck schriebe esbuild für die Zielbrowser um, siehe tools/mindestbrowser-test.mjs)
  const worte = (text.match(/[A-Za-zÀ-ɏ]{3,}/g) || []).filter((w) => w.length > 4 || w[0] !== w[0].toLowerCase()).map((w) => glatt(w).slice(0, 6));
  return new Set(worte.filter((w) => !ALLERWELT.has(w) && !namen.some((n) => w.startsWith(n))));
}
/**
 * Erzählen zwei Sätze über denselben Ort (kern) dieselbe Geschichte? Ein gemeinsames Wort genügt: Zu den meisten Orten
 * gibt es nur eine Handvoll belegter Geschichten, und Chat und Durchsagen erzählen sie beide („In Grindelwald steht eine
 * Trinksäule …“ und „Grindelwald hat eine Trinksäule …“).
 */
export const gleicheGeschichte = (a, b) => {
  for (const w of a) if (b.has(w)) return true;
  return false;
};
/** kern der eigenen Durchsage an Platz i in STAPEL (erst berechnet, wenn ihr Ort dran ist). */
const KERNE = new Map();
const kernVon = (i) => {
  if (!KERNE.has(i)) KERNE.set(i, kern(STAPEL[i].text, STAPEL[i].ort));
  return KERNE.get(i);
};
/**
 * Ein Brunnenname, vor den „den“ und „Der“ passen: ein zusammengesetzter „…brunnen“, auch mit einem Zusatz dahinter
 * („Marktbrunnen“, „Brunnen am Havelplatz“). Die übrigen Namen bringen einen Artikel mit („Der Ursprung“), ein Beiwort
 * („Schöner Brunnen am Weinmarkt“) oder sind keine Brunnen, sondern eine „Große Fontäne“ oder „Fontana di Piazza Pio X“.
 */
const DEN_BRUNNEN = /^\S*brunnen(?=\s|$)/i;

export class Durchsagen {
  /** g: das Spiel (Game: t, world, gags, navi). */
  constructor(g) {
    this.g = g;
    this.reset(1);
  }

  /**
   * Neuer Stream: Zufall neu säen, Stapel voll. used: schon gesagte (Index in STAPEL), last: die zuletzt gesagte (kommt
   * auch nach einem neuen Durchgang nicht gleich wieder), moments: wann was zuletzt war, spender: wer zuletzt groß
   * gespendet hat, pending: gekauft, aber noch nicht gesprochen ({ i, name, at, hold, before }), boughtT: wann zuletzt
   * eine gekauft wurde, count: so viele gezogen, extra: so viele Durchsagen außer der Reihe (Game.extraDurchsage) sind
   * gekauft und warten noch auf ihre Lücke.
   */
  reset(seed) {
    this.rnd = mulberry32(seed >>> 0);
    // (eigener Zufall: Die Uhr des Klassikers verschiebt weder Käufer noch Abstände)
    this.klassikerRnd = mulberry32((seed ^ 0x5bd1e995) >>> 0);
    this.stelleKlassiker(0, KLASSIKER_UHR.erst);
    this.used = new Set();
    this.last = -1;
    this.moments = {};
    this.spender = '';
    this.pending = null;
    this.boughtT = -99;
    this.count = 0;
    this.extra = 0;
    // (lief im letzten Bild ein Ladestopp, eine Folge? updateDurchsagen merkt so ihr Ende; in welchem Ort war der Wagen,
    // null: noch kein Bild – so merkt es das Ortsschild)
    this.wasCharging = false;
    this.wasTv = false;
    this.wasOrt = null;
    // (der letzte Ort, places[].key, wann der Wagen zuletzt in ihm war: Game.dsHier, und wie sein Brunnen ist: FACTS laeuft)
    this.ort = '';
    this.ortT = -1e9;
    this.brunnen = 'an';
  }

  rand(a, b) {
    return a + (b - a) * this.rnd();
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  /** Der Klassiker ist wieder fällig: ab t in dieser Spanne. */
  stelleKlassiker(t, [a, b]) {
    this.klassikerT = t + a + (b - a) * this.klassikerRnd();
  }

  /** Abstand bis zur nächsten Durchsage (Ereignis-Uhr). */
  gap() {
    return this.rand(DS.gap[0], DS.gap[1]);
  }

  /** Ein Moment (MOMENTS) ist eben passiert; who: wer groß gespendet hat. */
  moment(kind, who) {
    this.moments[kind] = this.g.t;
    if (who) this.spender = who;
  }

  /** War der Moment mit diesem Stichwort (MOMENTS, z. B. „geladen“) eben (DS.moment Sekunden)? */
  just(key) {
    for (const k in MOMENTS) if (MOMENTS[k] === key) return this.g.t - (this.moments[k] ?? -1e9) < DS.moment;
    return false;
  }

  /** Ein Käufer für die Durchsage (frei erfunden, aus der festen Namensfolge). */
  buyer() {
    return viewerNameAt(Math.floor(this.rnd() * 997));
  }

  /**
   * Hat eine eigene Durchsage des Orts in diesem Stream schon davon erzählt, worum es in einem Satz geht (k: sein kern) –
   * oder ist eine gekauft, die es gleich tut? Dann erzählt es dort keine zweite, und auch der Chat nicht noch einmal
   * (EreignissePart.ortChat). bald: ebenso, wenn eine es noch tun könnte.
   */
  erzaehlt(ort, k, bald = false) {
    return (PLAETZE.get(ort) || []).some((i) => (bald || this.used.has(i)) && gleicheGeschichte(kernVon(i), k));
  }

  /**
   * Eigene Durchsagen eines Orts, die jetzt passen und Neues erzählen (erzaehlt) – wenn der Ort diesmal zum Zug kommt
   * (DS.ort), sonst []: der, durch den der Wagen fährt (hier: Game.dsHier), sonst das Navi-Ziel (ziel; beide places[].key
   * oder '') – auf dem Weg dorthin so, dass für die Ankunft noch eine übrig bleibt, die dort sicher passt. moment: Was
   * eben passiert ist, geht vor; nur die Folge BrunnenTV teilt sich den Platz mit dem Ort, in dem sie lief.
   */
  eigene(fits, hier, ziel, moment) {
    if (moment.some((i) => !keysOf(STAPEL[i]).includes(MOMENTS.folge))) return [];
    const O = DS.ort;
    const neu = (ort) => (PLAETZE.get(ort) || []).filter((i) => !this.used.has(i) && !this.erzaehlt(ort, kernVon(i)));
    const frei = (ort) => neu(ort).filter((i) => fits(STAPEL[i]));
    const da = frei(hier);
    if (da.length) return this.rnd() < (moment.length ? O.folge : O.hier) ? da : [];
    if (moment.length || ziel === hier) return [];
    // (für die Ankunft zählt nur, was im Ort immer passt: Donnerstag, spät am Abend, Regen und Autobahn gelten dort
    // vielleicht nicht; gefunden von Codex, 22.12.2026)
    const ankunft = neu(ziel).filter((i) => keysOf(STAPEL[i]).every((k) => k === 'drin'));
    const weg = frei(ziel).filter((i) => ankunft.some((k) => k !== i && !gleicheGeschichte(kernVon(k), kernVon(i))));
    return weg.length && this.rnd() < O.ziel ? weg : [];
  }

  /**
   * Die nächste Durchsage vom Stapel, die jetzt passt (fits(d): stimmt jedes Stichwort). Zuerst eine zum Moment, dann
   * gern eine des Orts, durch den der Wagen fährt, oder des Navi-Ziels (hier, ziel: siehe eigene), sonst mit DS.lage eine
   * zur Lage, sonst irgendeine. Der Klassiker (KLASSIKER) kommt nur, wenn er fällig ist, dann vor denen zur Lage; ist jede passende schon gesagt, beginnt ein neuer Durchgang (ohne die zuletzt gesagte;
   * die der Orte kommen in keinem zweiten). Gibt es die Wahl, spricht eine andere Stimme als zuletzt. Ergebnis: Index in
   * STAPEL oder −1.
   */
  draw(fits, hier = '', ziel = '') {
    const ok = [];
    for (let i = 0; i < ALL.length; i++) if (i !== KLASSIKER && fits(ALL[i])) ok.push(i);
    let free = ok.filter((i) => !this.used.has(i));
    if (!free.length) {
      for (const i of ok) this.used.delete(i);
      free = ok.filter((i) => i !== this.last);
      if (!free.length) free = ok;
    }
    if (!free.length) return -1;
    const now = free.filter((i) => keysOf(ALL[i]).some((k) => MOMENT_KEYS.has(k)));
    const lage = free.filter((i) => zurLage(ALL[i]));
    const ort = this.eigene(fits, hier, ziel, now);
    const witz = this.g.t >= this.klassikerT && fits(ALL[KLASSIKER]) ? [KLASSIKER] : [];
    const list = ort.length ? ort : now.length ? now : witz.length ? witz : lage.length && this.rnd() < DS.lage ? lage : free;
    const zuletzt = this.last >= 0 ? STAPEL[this.last].voice : '';
    const andere = list.filter((i) => STAPEL[i].voice !== zuletzt);
    const i = this.pick(andere.length ? andere : list);
    // (der Klassiker zählt nicht zum Durchgang, für ihn gilt nur seine Uhr)
    if (i === KLASSIKER) this.stelleKlassiker(this.g.t, KLASSIKER_UHR.wieder);
    else this.used.add(i);
    this.last = i;
    this.count++;
    return i;
  }

  /** Eine gezogene Durchsage, die doch nicht gesprochen wurde, kommt zurück in den Stapel. */
  putBack(i) {
    this.used.delete(i);
    this.count--;
  }

  /**
   * Die Platzhalter einer Durchsage für diesen Moment (g: das Spiel): {city} ein Ort aus dem Chat, {ort} der Ort, durch
   * den der Wagen fährt, {gleich} der nächste auf dem Weg, {ziel} der Zielort, {brunnen} sein Brunnen, {spender} wer eben
   * groß gespendet hat. Ergebnis: { city, ort, … } (nur, was gilt).
   */
  vars() {
    const g = this.g;
    const v = { city: this.pick(CHAT_CITIES) };
    const tr = g.world.trip ? g.world.trip() : null;
    const sec = tr && tr.section;
    if (sec && sec.kind === 'stadt' && places[sec.place]) v.ort = places[sec.place].name;
    const next = g.gags.nextTown();
    if (next) v.gleich = next.name;
    const t = g.navi.target;
    if (t) {
      v.ziel = t.name;
      // (die Durchsagen setzen „den“ oder „Der“ davor. Passt das nicht zum Namen, heißt er „Brunnen“ wie in
      // brunnentexte.js fuelle ohne Namen: „auf den Der Ursprung“, Audit 11 R4-Q3, und „Grüße an den Große Fontäne
      // Herrenhausen in Hannover!“, R69-A10)
      const b = String(t.goal || t.name).split(',')[0];
      v.brunnen = DEN_BRUNNEN.test(b) ? b : 'Brunnen';
    }
    if (this.spender) v.spender = this.spender;
    return v;
  }
}
