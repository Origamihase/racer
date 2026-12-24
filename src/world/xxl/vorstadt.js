// Vorstädte: An der Zufahrt einer Stadt ab 300.000 Einwohnern (kit/vorstadt-bild.js) stehen die Häuser ihrer Vorstadt, die
// letzten 400 m vor dem Ort und die ersten dahinter. Vorher fuhr man bis zur ersten Häuserzeile durch Wald (Eigentümer,
// 24.12.2026: „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“). Was dort steht, plant
// kit/vorstadt-plan.js; hier steht, wo eine Vorstadt liegt und wie weit sie ins Land reicht. Wald und Hecken beginnen erst
// dahinter (forest.js spot), das Straßenband bleibt, wie es ist. Äcker sagt die Karte so nah an einer Großstadt nirgends an
// (tools/vorstadt-test.mjs prüft es), nur neben der Autobahn liegen welche: Über sie geht der Rasen (rasen).
//
// Rein rechnerisch, ohne three.js: Jede Vorstadt hängt nur an ihrem Abschnitt und dessen Nachbarn. Auf diesen 400 m ist
// die Straße gerade und eben (game/course.js CALM).
import { places } from '../../map/graph.js';
import { J } from '../../game/trip.js';
import { vorstadtbild } from '../kit/vorstadt-bild.js';
import { VIS } from './querschnitt.js';
import { bridgesOf } from './bridgeplan.js';
import { bandsOf } from './bandplan.js';

/**
 * Maße (m): lang vom Rand der Stadt, tief ins Land; auf den letzten auslauf Metern läuft sie aus. halt: Platz bis zur Grenze
 * zwischen unserer Straße und der verlassenen Autobahn, die links hinter ihr liegt; vorhang: für den Wald davor, der ihr
 * Verschwinden verdeckt (plan.js forestRanges, 22 m tief). schmal: weniger lohnt nicht. rasen: so weit reicht neben einer
 * Autobahn der Rasen (bis unter den Wald hinter den Häusern).
 */
export const VORSTADT = { lang: 400, tief: 64, auslauf: 70, halt: 6, vorhang: 22, schmal: 30, rasen: 78 };
/**
 * Wahrzeichen, die links über das Ende ihrer Stadt hinausragen, und wie weit (m). Davor hat nur die vordere Häuserzeile Platz
 * (WAHRZEICHEN_AB: so tief beginnt das Wahrzeichen), in ihm wächst auch kein Wald. Was der Ortsplan wirklich hinstellt, rechnet
 * tools/vorstadt-test.mjs nach.
 */
export const RAGT = { 'San Francisco': 186, 'Los Angeles': 67, Jerewan: 26 };
export const WAHRZEICHEN_AB = 29;
/** Äußere Kanten des Straßenbands (Asphalt und Grünstreifen) einer Landstraße, je Seite. */
export const RAND = { 1: VIS.land.aR + VIS.land.verge, [-1]: VIS.land.aL - VIS.land.verge };
// So weit sind Rampe und Autobahn u Meter hinter der Gabelung auseinander, gemessen vom linken Rand unseres Straßenbands
// bis zur Winkelhalbierenden (world.js randVon limit)
const ZWICKEL = (u) => 0.174 * u - 18.44;

/** Ist der Ort mit dem Index i eine Stadt mit Vorstadt? */
export const grossstadt = (i) => i !== undefined && i >= 0 && !!vorstadtbild(places[i]?.key);

const KEINE = [];
const auslauf = (t, lang) => Math.min(1, Math.max(0, (lang - t) / VORSTADT.auslauf));

/**
 * Die Vorstadt am Abschnitt sec: seite 'vor' (die Stadt place folgt auf sec) oder 'nach' (sie liegt davor). links(t): so viel
 * Platz ist links der Straße, t Meter von der Stadt weg. Als Abschnitt im Sinn von towns.js: kind, place, s0, s1, frame.
 */
class Vorstadt {
  constructor(sec, seite, place, lang, links = null) {
    this.kind = 'vorstadt';
    this.sec = sec;
    this.seite = seite;
    this.place = place;
    this.lang = lang;
    this.s0 = seite === 'vor' ? sec.s1 - lang : sec.s0;
    this.s1 = this.s0 + lang;
    this.links = links;
    this.ragt = seite === 'nach' ? (RAGT[places[place].key] ?? 0) : 0;
    // Wo eine Einfahrt oder der Fußweg über den Grünstreifen führt ([{ sg, u0, u1 }], u ab s0): Dort wächst kein Gras (belegt).
    // Steht im Plan (kit/vorstadt-plan.js), Towns trägt es ein.
    this.zufahrten = KEINE;
    // (Flüsse und Brücken bleiben frei, samt ihrer Aue; Meter von der Stadt weg, sg 0: beide Seiten)
    const t = (s) => (seite === 'vor' ? this.s1 - s : s - this.s0);
    const frei = (a, b, sg) => [Math.min(t(a), t(b)), Math.max(t(a), t(b)), sg];
    this.frei = [...bridgesOf(sec).map((b) => frei(b.e0 - 4, b.e1 + 4, 0)), ...bandsOf(sec).map((b) => frei(b.c0, b.c1, b.sg))].filter(([a, b]) => b > 0 && a < lang);
  }

  get frame() {
    return this.sec.frame;
  }

  /** So tief reicht sie auf der Seite sg (1 rechts, −1 links), t Meter von der Stadt weg. */
  tiefe(sg, t) {
    if (t < 0 || t > this.lang) return 0;
    let d = VORSTADT.tief;
    if (sg < 0 && this.links) {
      const da = this.links(t);
      if (da < VORSTADT.schmal) return 0;
      // (wo der Platz endet, ein kurzer Übergang)
      d = Math.min(d, da, (this.bis - t) * 1.2);
    }
    if (sg < 0 && t < this.ragt) d = Math.min(d, WAHRZEICHEN_AB);
    for (const [a, b, q] of this.frei) if ((!q || q === sg) && t > a && t < b) return 0;
    return Math.max(0, Math.min(d, VORSTADT.tief * auslauf(t, this.lang)));
  }

  /** t, ab dem links kein Platz mehr ist. */
  get bis() {
    if (this.ende === undefined) {
      this.ende = this.lang;
      for (let t = 0; t <= this.lang; t += 2) if (this.links(t) < VORSTADT.schmal) {
        this.ende = t;
        break;
      }
    }
    return this.ende;
  }

  /** Dasselbe an der Stelle s der Fahrt; 0 außerhalb. */
  tiefeBei(s, sg) {
    return s < this.s0 || s > this.s1 ? 0 : this.tiefe(sg, this.seite === 'vor' ? this.s1 - s : s - this.s0);
  }

  /**
   * So weit (m) geht an der Stelle s der Fahrt auf der Seite sg der Rasen hinter dem Grünstreifen weiter (roadkit.js); 0: Dort
   * liegt nur der Boden der Welt. Nötig ist er neben einer Autobahn: Ihre Äcker (scenery.js) reichen bis 280 m zur Seite. In 14
   * Städten standen die ersten Häuser deshalb im Korn, bis die Autobahn hinter der Ausfahrt verschwand und mit ihr der Acker.
   * Links reicht er bis zur Grenze zwischen beiden Straßen.
   */
  rasen(s, sg) {
    if (!this.links || s < this.s0 || s > this.s1) return 0;
    const t = this.seite === 'vor' ? this.s1 - s : s - this.s0;
    if (this.frei.some(([a, b, q]) => (!q || q === sg) && t > a && t < b)) return 0;
    if (sg > 0) return VORSTADT.rasen;
    return Math.max(0, Math.min(VORSTADT.rasen, this.links(t) + (this.seite === 'vor' ? VORSTADT.vorhang : VORSTADT.halt)));
  }

  /** Steht bei (x, s) etwas von ihr oder ein Wahrzeichen (RAGT), oder führt dort etwas über den Grünstreifen? Im Umkreis r wächst dann nichts. */
  belegt(x, s, r) {
    if (s < this.s0 || s > this.s1) return false;
    const sg = x * 2 > RAND[1] + RAND[-1] ? 1 : -1;
    const v = sg * (x - RAND[sg]);
    const u = s - this.s0;
    if (v > 0.4 - r) return v < this.tiefeBei(s, sg) || (sg < 0 && this.ragt > 0 && u < this.ragt + r);
    return this.zufahrten.some((q) => q.sg === sg && u > q.u0 - r && u < q.u1 + r);
  }
}

const cache = new WeakMap();
/**
 * Die Vorstädte am Abschnitt sec mit seinen Nachbarn prev und next (plan.js neighbours): Zubringer zu einer Stadt und zurück,
 * Landstraßen von Stadt zu Stadt. Meist keine, höchstens zwei.
 */
export function vorstaedteVon(sec, prev, next) {
  if (sec.kind !== 'zub' && sec.kind !== 'land') return KEINE;
  let vor = -1;
  let nach = -1;
  if (sec.kind === 'land') {
    if (next?.kind === 'stadt') vor = next.place;
    if (prev?.kind === 'stadt') nach = prev.place;
  } else if (sec.back) nach = sec.place;
  else {
    vor = sec.place;
    if (prev?.kind === 'stadt') nach = prev.place;
  }
  if (!grossstadt(vor)) vor = -1;
  if (!grossstadt(nach)) nach = -1;
  if (vor < 0 && nach < 0) return KEINE;
  const rampe = prev?.kind === 'ramp';
  const auf = sec.start && next?.kind === 'auf';
  const alt = cache.get(sec);
  if (alt && alt.vor === vor && alt.nach === nach && alt.rampe === rampe && alt.auf === auf) return alt.list;
  const len = sec.s1 - sec.s0;
  // (zwischen zwei Städten an einer kurzen Straße hat jede die Hälfte)
  const lang = Math.min(VORSTADT.lang, vor >= 0 && nach >= 0 ? len / 2 : len);
  const list = [];
  if (nach >= 0) list.push(new Vorstadt(sec, 'nach', nach, lang, auf ? (t) => ZWICKEL(len - t + J.auf) - VORSTADT.halt : null));
  if (vor >= 0) list.push(new Vorstadt(sec, 'vor', vor, lang, rampe ? (t) => ZWICKEL(len - t + J.ramp) - VORSTADT.vorhang : null));
  cache.set(sec, { vor, nach, rampe, auf, list });
  return list;
}

/** Was der Planer (kit/vorstadt-plan.js) von der Vorstadt z wissen muss. */
export function vorstadtWunsch(z) {
  const p = places[z.place];
  return { key: p.key, name: p.name, seite: z.seite, len: z.s1 - z.s0, rand: RAND, tiefe: (sg, t) => z.tiefe(sg, t), frei: z.frei };
}
