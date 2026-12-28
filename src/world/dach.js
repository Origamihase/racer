// Dächer über der Fahrbahn: Wo der Wagen unter einem Dach fährt, fällt kein Regen, und auf die Scheiben kommen keine
// neuen Tropfen. Besitzer, 20.12.2026 (zur Frage „Im Autodeck der Fähre, in der Frachthalle, im Tunnelportal und unter
// Autobahnbrücken regnet es weiter, auch auf der Scheibe“): „Das seh ich als Fehler in der Spielwelt und sollte behoben
// werden“.
//
// Kein eigenes Bild der Welt: Die Dächer kommen aus den Plänen, nach denen die Welt sie baut – die Terminals der
// Überfahrten (kit/terminalplan.js terminalDaecher: Abfertigungsdach, Autodeck, Frachthalle, Verladedach, Röhre im
// Portal), die Brücken der Anschlussstellen (xxl/anschlussplan.js plan.bridge), die Überführungen der Szenerie
// (scenery.js overpasses, OVERPASS) und die Ladedächer der Ladeparks (plan.charge der gebauten Orte, rest.js LADEDACH:
// dort steht der Wagen beim Ladestopp) sowie das Vordach der Großfamilie und der Verkaufsstand am Platz.
// Ein Dach ist ein Kasten { s0, s1 (Meter der Fahrt), x0, x1 (seitlich wie der
// Spieler), y (Höhe darüber) }. Das nächste spiegelt sich auch im Lack des Tesla (naechstes, models/teslaStoff.js): Dafür
// steht dabei, wie dick es ist, ob es unten hell ist, wo Leuchten hängen (kit/terminalplan.js LEUCHTEN) und ob an den Seiten
// Wände stehen (zu).
//
// Das Wetter bleibt das Wetter: Regensensor, Wischer, Chat und OMI (spur-wetter.js) gehen weiter nach game.weather –
// unter einem Dach hält nur der Regen an dieser Stelle an. Die Kästen liegen im ungebogenen Rahmen der Fahrt; die
// Regenstriche (fx/rain.js) fallen ungebogen um die Kamera, auf den paar Dutzend Metern vor ihr reicht das.
import { terminalDaecher, terminalArt } from './kit/terminalplan.js';
import { deRoad } from '../map/graph.js';
import { OVERPASS } from './scenery.js';
import { MARKTDACH } from './kit/marktdach.js';
import { LADEDACH } from './kit/rest.js';

/**
 * Trocken unter großen Dächern: Entscheidung des Eigentümers 20.12.2026 (Karte „Soll die Fahrbahn unter großen Dächern
 * (Autodeck, Frachthalle) trocken aussehen?“, Code-Audit 11 R32, Frage 1): „Ja, unter großen Dächern trocken“. Unter
 * den Dächern der Terminals (Abfertigungsdach, Autodeck der Fähre, Frachthalle, Verladedach des Autozugs, Röhre im
 * Portal des Eurotunnels: terminalDaecher) glänzt die Fahrbahn im Regen nicht nass (xxl/roadkit.js trockenPatch), und
 * hinter Autos spritzt dort keine Gischt (fx/rain.js emit). Unter Brücken (Anschlussstellen, Überführungen der Szenerie)
 * bleibt sie nass, mit Gischt: Die Reifen tragen das Wasser hinein. Gesammelt weiter voraus als die Dächer des Regens
 * (die Fahrbahn sieht man von weit her): TROCKEN_SICHT Meter hinter und vor dem Wagen, höchstens TROCKEN_MAX Kästen
 * (Abfertigungsdach und Fahrzeug der Abfahrt, Fahrzeug der Ankunft).
 */
export const TROCKEN_MAX = 4;
export const TROCKEN_SICHT = { hinter: 150, voraus: 900 };

/** So viele Dächer nimmt der Regen auf einmal (fx/rain.js: Uniform-Feld). */
export const DACH_MAX = 6;
/** Rand (m), über den das Dach an seinen Kanten einsetzt: kein Umspringen am Rand. */
export const DACH_RAND = 1.0;
/**
 * So weit weg (m) vom Wagen spiegelt sich ein Dach noch ganz im Lack und ab hier gar nicht mehr (naechstes). Hinter dem Wagen
 * sammelt main.js 30 m weit: Vorher muss es verschwunden sein, sonst springt es weg.
 */
export const DACH_BILD = [18, 29];
/** Dicke einer Brücke (m): Bei ihr ist y die Oberkante, bei allen anderen Dächern die Unterkante. */
const PLATTE = 1.1;

const kasten = () => ({ s0: 0, s1: 0, x0: 0, x1: 0, y: 0, unten: 0, dick: 0, hell: false, licht: null, zu: false, nurRegen: false });
function kopie(b, o) {
  o.s0 = b.s0;
  o.s1 = b.s1;
  o.x0 = b.x0;
  o.x1 = b.x1;
  o.y = b.y;
  o.unten = b.unten ?? b.y;
  o.dick = b.dick ?? PLATTE;
  o.hell = !!b.hell;
  o.licht = b.licht ?? null;
  o.zu = !!b.zu;
  o.nurRegen = !!b.nurRegen;
  return o;
}

const termCache = new WeakMap();
const anschlussCache = new WeakMap();
const ortsCache = new WeakMap();

/** Dächer eines Abschnitts 'term' der Fahrt (Meter der Fahrt), für denselben Abschnitt dieselben Kästen. */
export function terminalBoxes(sec) {
  const base = sec.orig || sec;
  let out = termCache.get(base);
  if (out) return out;
  const art = terminalArt(sec.transit, deRoad(sec.de).label);
  out = terminalDaecher(art, !!sec.arrival, sec.s1 - sec.s0).map((d) => ({ s0: sec.s0 + d.u0, s1: sec.s0 + d.u1, x0: d.x0, x1: d.x1, y: d.y, hell: d.hell, licht: d.licht, zu: d.zu }));
  termCache.set(base, out);
  return out;
}

/** Dach der Brücke einer Anschlussstelle (plan aus anschlussOf): die Querstraße bzw. kreuzende Autobahn darüber. */
export function anschlussBox(plan) {
  let b = anschlussCache.get(plan);
  if (!b) {
    const br = plan.bridge;
    b = { s0: br.sc - br.width / 2, s1: br.sc + br.width / 2, x0: br.x0, x1: br.x1, y: br.y, unten: br.y - PLATTE };
    anschlussCache.set(plan, b);
  }
  return b;
}

// die Lichtbänder der Ladedächer (rest.js LADEDACH.roehren) wie LEUCHTEN: quer zwei, längs unter jedem Dach eines
const ROEHREN = (() => {
  const { cx, z, d, w, roehren: r } = LADEDACH;
  return { x: z + d / 2 - r.z[0], dx: r.z[0] - r.z[1], nx: r.z.length, hx: r.breit, u: w / 2, du: cx[1] - cx[0], hu: r.halb };
})();
/**
 * Die beiden Ladedächer des Ladeparks eines Plans (plan.charge = { u, x }: Mitte längs, Häuserflucht; der Park steht
 * zur Straße gedreht wie in layout.js planPark: Punkt (lx, lz) des Parks liegt bei x − lz, u + lx) im Abschnitt sec.
 */
export function ladeBoxes(sec, charge) {
  const D = LADEDACH;
  return D.cx.map((c) => ({ s0: sec.s0 + charge.u + c - D.w / 2, s1: sec.s0 + charge.u + c + D.w / 2, x0: charge.x - D.z - D.d / 2, x1: charge.x - D.z + D.d / 2, y: D.y, dick: D.dick, hell: true, licht: ROEHREN }));
}

// Auch beim Start in Gifhorn und auf der Durchfahrt steht das Vordach zum Platz gedreht.
// Die Lage kommt aus dem tatsächlich gebauten Plan, unabhängig von Brunnenziel und Ladesäulen.
function ortsDaecher(sec, plan) {
  const list = plan.charge ? ladeBoxes(sec, plan.charge) : [];
  if (plan.landmarks?.some((m) => m.name === 'laFamila' && m.placed)) {
    const it = plan.items.find((m) => m.name === 'laFamila');
    const D = MARKTDACH;
    const s = sec.s0 - it.z;
    list.push({ s0: s - D.w / 2, s1: s + D.w / 2, x0: it.x - D.z0, x1: it.x - D.z1, y: it.y + D.y, dick: D.t, hell: true });
  }
  if (plan.kaufDach) {
    const { halb, hinten, vorn, h } = plan.kaufDach;
    const { x, z, ry } = plan.markt.huetten[0];
    const s = sec.s0 - z;
    // Erste Reihe nach vorne, Seitenreihe zur Straße (−π/2). Die Dächer
    // der kleinen Stände liegen seitlich und sollen sich nicht über den Tesla legen.
    if (ry === 0) list.push({ s0: s - vorn, s1: s - hinten, x0: x - halb, x1: x + halb, y: h, nurRegen: true });
    else list.push({ s0: s - halb, s1: s + halb, x0: x - vorn, x1: x - hinten, y: h, nurRegen: true });
  }
  return list;
}

/** Dach einer Überführung der Szenerie mit der Mitte bei sc (Meter der Fahrt) nach b. */
export function overpassBox(sc, b = {}) {
  b.s0 = sc - OVERPASS.half;
  b.s1 = sc + OVERPASS.half;
  b.x0 = OVERPASS.x0;
  b.x1 = OVERPASS.x1;
  b.y = OVERPASS.y;
  b.unten = OVERPASS.y - PLATTE;
  b.dick = PLATTE;
  b.hell = false;
  b.licht = null;
  b.zu = false;
  return b;
}

/** Wie weit (0 … 1) liegt (s, x) unter dem Kasten b: innen 1, außen 0, über DACH_RAND an den Kanten weich. */
export function coverBox(b, s, x) {
  const d = Math.min(s - b.s0, b.s1 - s, x - b.x0, b.x1 - x);
  const t = Math.min(1, Math.max(0, (d + DACH_RAND / 2) / DACH_RAND));
  return t * t * (3 - 2 * t);
}

/** So weit (m) ist es vom Punkt (s, x) bis unter den Kasten b. */
const abstand = (b, s, x) => Math.hypot(Math.max(0, b.s0 - s, s - b.s1), Math.max(0, b.x0 - x, x - b.x1));
/** Dächer mit einem schmaleren Spalt (m) dazwischen sind im Lack eines. */
const FUGE = 0.5;

/** Die Dächer um den Wagen, Bild für Bild neu gesammelt (ohne neue Felder: die Kästen werden wiederverwendet). */
export class Daecher {
  constructor() {
    this.n = 0;
    this.box = Array.from({ length: DACH_MAX }, kasten);
    // die großen Dächer, unter denen die Fahrbahn trocken bleibt (trocken; TROCKEN_MAX)
    this.nDry = 0;
    this.dry = Array.from({ length: TROCKEN_MAX }, kasten);
    // das Dach, das sich im Lack spiegelt (naechstes)
    this.bild = { ...kasten(), k: 0, ab: 0 };
    this.ov = [];
    this.bruecke = kasten();
    this.lo = 0;
    this.hi = 0;
    this.path = null;
    // (einmal gebunden: Map.forEach ohne neue Felder je Bild)
    this.townFn = (t) => this.addTown(t);
  }

  /** Dächer eines gebauten Orts (xxl/towns.js: Eintrag mit sec und plan), gemerkt an seinem Plan. */
  addTown(t) {
    const pl = t.plan;
    if (!pl || !t.sec || (this.path && t.path !== this.path)) return;
    let list = ortsCache.get(pl);
    if (!list) ortsCache.set(pl, (list = ortsDaecher(t.sec, pl)));
    for (let k = 0; k < list.length; k++) if (list[k].s1 > this.lo && list[k].s0 < this.hi) this.add(list[k]);
  }

  add(b) {
    if (this.n < DACH_MAX) {
      kopie(b, this.box[this.n++]);
      return;
    }
    // Nur bei Überlauf vergleichen. So kommt auch eine erst zuletzt gefundene Brücke zum Zug.
    let weit = abstand(b, this.s, this.x);
    let slot = -1;
    for (let i = 0; i < this.n; i++) {
      const d = abstand(this.box[i], this.s, this.x);
      if (d > weit) {
        weit = d;
        slot = i;
      }
    }
    if (slot !== -1) kopie(b, this.box[slot]);
  }

  /**
   * Dächer, die [lo, hi] (Meter der Fahrt) berühren: aus den Abschnitten der Fahrt (sections: trip.cur.sections), den
   * Anschlussstellen (anschluesse: Pläne der gezeichneten Autobahn), den gebauten Orten (towns: Map wie xxl/towns.js
   * items, nur die auf dem Weg path) und der Szenerie (scenery.overpasses). Die nächsten DACH_MAX
   * am Wagen (s, x) haben Vorrang.
   */
  collect({ sections = [], anschluesse = [], scenery = null, towns = null, path = null, lo, hi, s = (lo + hi) / 2, x = 0 }) {
    this.s = s;
    this.x = x;
    this.n = 0;
    this.path = path;
    this.lo = lo;
    this.hi = hi;
    for (let i = 0; i < sections.length; i++) {
      const c = sections[i];
      if (c.kind !== 'term' || c.s1 < lo || c.s0 > hi) continue;
      const list = terminalBoxes(c);
      for (let k = 0; k < list.length; k++) if (list[k].s1 > lo && list[k].s0 < hi) this.add(list[k]);
    }
    for (let i = 0; i < anschluesse.length; i++) {
      const b = anschlussBox(anschluesse[i]);
      if (b.s1 > lo && b.s0 < hi) this.add(b);
    }
    if (towns) towns.forEach(this.townFn);
    if (scenery) {
      const ov = scenery.overpasses(lo - OVERPASS.half, hi + OVERPASS.half, this.ov);
      for (let i = 0; i < ov.length; i++) this.add(overpassBox(ov[i], this.bruecke));
    }
    return this;
  }

  /**
   * Die großen Dächer, unter denen die Fahrbahn trocken bleibt (Terminals der Überfahrten, nicht Brücken und Ladedächer;
   * Entscheidung des Eigentümers 20.12.2026, TROCKEN_MAX), die [lo, hi] berühren, aus den Abschnitten der Fahrt.
   */
  trocken(sections = [], lo, hi) {
    this.nDry = 0;
    for (let i = 0; i < sections.length; i++) {
      const c = sections[i];
      if (c.kind !== 'term' || c.s1 < lo || c.s0 > hi) continue;
      const list = terminalBoxes(c);
      for (let k = 0; k < list.length && this.nDry < TROCKEN_MAX; k++) {
        const b = list[k];
        if (b.s1 <= lo || b.s0 >= hi) continue;
        kopie(b, this.dry[this.nDry++]);
      }
    }
    return this;
  }

  /** Wie trocken ist die Fahrbahn bei (s, x) unter einem großen Dach (0 … 1, Rand wie cover)? */
  trockenCover(s, x) {
    let c = 0;
    for (let i = 0; i < this.nDry; i++) c = Math.max(c, coverBox(this.dry[i], s, x));
    return c;
  }

  /** Wie sehr liegt (s, x) unter einem Dach (0 … 1)? */
  cover(s, x) {
    let c = 0;
    for (let i = 0; i < this.n; i++) c = Math.max(c, coverBox(this.box[i], s, x));
    return c;
  }
  /**
   * Das Dach, das sich am Wagen bei (s, x) spiegelt: das nächste. Die beiden Ladedächer eines Parks stoßen aneinander und zählen
   * als eines (ab: Anfang dessen, zu dem licht gehört). k (0 … 1) sagt, wie deutlich: Es blendet mit dem Abstand aus (DACH_BILD),
   * und kurz bevor ein anderes näher ist, damit das Bild im Lack nie umspringt.
   */
  naechstes(s, x) {
    let b = null;
    let nah = Infinity;
    for (let i = 0; i < this.n; i++) {
      if (this.box[i].nurRegen) continue;
      const d = abstand(this.box[i], s, x);
      if (d < nah) {
        b = this.box[i];
        nah = d;
      }
    }
    const o = this.bild;
    o.k = Math.min(1, Math.max(0, (DACH_BILD[1] - nah) / (DACH_BILD[1] - DACH_BILD[0])));
    if (o.k === 0) return o;
    kopie(b, o);
    o.ab = b.s0;
    let zweites = Infinity;
    for (let i = 0; i < this.n; i++) {
      const c = this.box[i];
      if (c === b || c.nurRegen) continue;
      if (c.unten === o.unten && c.x0 === o.x0 && c.x1 === o.x1 && c.s0 < o.s1 + FUGE && c.s1 > o.s0 - FUGE) {
        o.s0 = Math.min(o.s0, c.s0);
        o.s1 = Math.max(o.s1, c.s1);
      } else zweites = Math.min(zweites, abstand(c, s, x));
    }
    o.k *= Math.min(1, Math.max(0, 1 - nah, (zweites - nah) / 4));
    return o;
  }
}
