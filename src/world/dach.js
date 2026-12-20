// Dächer über der Fahrbahn: Wo der Wagen unter einem Dach fährt, fällt kein Regen, und auf die Scheiben kommen keine
// neuen Tropfen. Besitzer, 20.12.2026 (zur Frage „Im Autodeck der Fähre, in der Frachthalle, im Tunnelportal und unter
// Autobahnbrücken regnet es weiter, auch auf der Scheibe“): „Das seh ich als Fehler in der Spielwelt und sollte behoben
// werden“.
//
// Kein eigenes Bild der Welt: Die Dächer kommen aus den Plänen, nach denen die Welt sie baut – die Terminals der
// Überfahrten (kit/terminalplan.js terminalDaecher: Abfertigungsdach, Autodeck, Frachthalle, Verladedach, Röhre im
// Portal), die Brücken der Anschlussstellen (xxl/anschlussplan.js plan.bridge), die Überführungen der Szenerie
// (scenery.js overpasses, OVERPASS) und die Ladedächer der Ladeparks (plan.charge der gebauten Orte, rest.js LADEDACH:
// dort steht der Wagen beim Ladestopp). Ein Dach ist ein Kasten { s0, s1 (Meter der Fahrt), x0, x1 (seitlich wie der
// Spieler), y (Höhe darüber) }.
//
// Das Wetter bleibt das Wetter: Regensensor, Wischer, Chat und OMI (spur-wetter.js) gehen weiter nach game.weather –
// unter einem Dach hält nur der Regen an dieser Stelle an. Die Kästen liegen im ungebogenen Rahmen der Fahrt; die
// Regenstriche (fx/rain.js) fallen ungebogen um die Kamera, auf den paar Dutzend Metern vor ihr reicht das.
import { terminalDaecher, terminalArt } from './kit/terminalplan.js';
import { deRoad } from '../map/graph.js';
import { OVERPASS } from './scenery.js';
import { LADEDACH } from './kit/rest.js';

/** So viele Dächer nimmt der Regen auf einmal (fx/rain.js: Uniform-Feld). */
export const DACH_MAX = 6;
/** Rand (m), über den das Dach an seinen Kanten einsetzt: kein Umspringen am Rand. */
export const DACH_RAND = 1.0;

const termCache = new WeakMap();
const anschlussCache = new WeakMap();
const ladeCache = new WeakMap();

/** Dächer eines Abschnitts 'term' der Fahrt (Meter der Fahrt), für denselben Abschnitt dieselben Kästen. */
export function terminalBoxes(sec) {
  const base = sec.orig || sec;
  let out = termCache.get(base);
  if (out) return out;
  const art = terminalArt(sec.transit, deRoad(sec.de).label);
  out = terminalDaecher(art, !!sec.arrival, sec.s1 - sec.s0).map((d) => ({ s0: sec.s0 + d.u0, s1: sec.s0 + d.u1, x0: d.x0, x1: d.x1, y: d.y }));
  termCache.set(base, out);
  return out;
}

/** Dach der Brücke einer Anschlussstelle (plan aus anschlussOf): die Querstraße bzw. kreuzende Autobahn darüber. */
export function anschlussBox(plan) {
  let b = anschlussCache.get(plan);
  if (!b) {
    const br = plan.bridge;
    b = { s0: br.sc - br.width / 2, s1: br.sc + br.width / 2, x0: br.x0, x1: br.x1, y: br.y };
    anschlussCache.set(plan, b);
  }
  return b;
}

/**
 * Die beiden Ladedächer des Ladeparks eines Plans (plan.charge = { u, x }: Mitte längs, Häuserflucht; der Park steht
 * zur Straße gedreht wie in layout.js planPark: Punkt (lx, lz) des Parks liegt bei x − lz, u + lx) im Abschnitt sec.
 */
export function ladeBoxes(sec, charge) {
  const D = LADEDACH;
  return D.cx.map((c) => ({ s0: sec.s0 + charge.u + c - D.w / 2, s1: sec.s0 + charge.u + c + D.w / 2, x0: charge.x - D.z - D.d / 2, x1: charge.x - D.z + D.d / 2, y: D.y }));
}

/** Dach einer Überführung der Szenerie mit der Mitte bei sc (Meter der Fahrt) nach b. */
export function overpassBox(sc, b = {}) {
  b.s0 = sc - OVERPASS.half;
  b.s1 = sc + OVERPASS.half;
  b.x0 = OVERPASS.x0;
  b.x1 = OVERPASS.x1;
  b.y = OVERPASS.y;
  return b;
}

/** Wie weit (0 … 1) liegt (s, x) unter dem Kasten b: innen 1, außen 0, über DACH_RAND an den Kanten weich. */
export function coverBox(b, s, x) {
  const d = Math.min(s - b.s0, b.s1 - s, x - b.x0, b.x1 - x);
  const t = Math.min(1, Math.max(0, (d + DACH_RAND / 2) / DACH_RAND));
  return t * t * (3 - 2 * t);
}

/** Die Dächer um den Wagen, Bild für Bild neu gesammelt (ohne neue Felder: die Kästen werden wiederverwendet). */
export class Daecher {
  constructor() {
    this.n = 0;
    this.box = Array.from({ length: DACH_MAX }, () => ({ s0: 0, s1: 0, x0: 0, x1: 0, y: 0 }));
    this.ov = [];
    this.lo = 0;
    this.hi = 0;
    this.path = null;
    // (einmal gebunden: Map.forEach ohne neue Felder je Bild)
    this.townFn = (t) => this.addTown(t);
  }

  /** Ladedächer eines gebauten Orts (xxl/towns.js: Eintrag mit sec und plan), gemerkt an seinem Plan. */
  addTown(t) {
    const pl = t.plan;
    if (!pl || !pl.charge || !t.sec || (this.path && t.path !== this.path)) return;
    let list = ladeCache.get(pl);
    if (!list) ladeCache.set(pl, (list = ladeBoxes(t.sec, pl.charge)));
    for (let k = 0; k < list.length; k++) if (list[k].s1 > this.lo && list[k].s0 < this.hi) this.add(list[k]);
  }

  add(b) {
    if (this.n >= DACH_MAX) return;
    const o = this.box[this.n++];
    o.s0 = b.s0;
    o.s1 = b.s1;
    o.x0 = b.x0;
    o.x1 = b.x1;
    o.y = b.y;
  }

  /**
   * Dächer, die [lo, hi] (Meter der Fahrt) berühren: aus den Abschnitten der Fahrt (sections: trip.cur.sections), den
   * Anschlussstellen (anschluesse: Pläne der gezeichneten Autobahn), den gebauten Orten (towns: Map wie xxl/towns.js
   * items, deren Ladeparks; nur die auf dem Weg path) und der Szenerie (scenery.overpasses). Auf den
   * gut 80 Metern um den Wagen liegen nie mehr als DACH_MAX (Terminal: Abfertigungsdach und Fahrzeug, je Seite eins).
   */
  collect({ sections = [], anschluesse = [], scenery = null, towns = null, path = null, lo, hi }) {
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
      for (let i = 0; i < ov.length && this.n < DACH_MAX; i++) overpassBox(ov[i], this.box[this.n++]);
    }
    return this;
  }

  /** Wie sehr liegt (s, x) unter einem Dach (0 … 1)? */
  cover(s, x) {
    let c = 0;
    for (let i = 0; i < this.n; i++) c = Math.max(c, coverBox(this.box[i], s, x));
    return c;
  }
}
