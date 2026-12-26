// Äcker neben der Straße: wo die Karte Ackerland zeigt (landcover.js, Art 'feld'), liegen in der Welt Felder, getrennt
// durch Grasraine und Feldwege. Was darauf wächst, richtet sich nach der Gegend (flur.js, seit 24.12.2026; vorher überall
// dieselben acht). Wo die Karte Grünland zeigt (Art 'wiese'), liegen Weiden, Heuwiesen und Obstwiesen (weide.js, seit
// demselben Tag; vorher war es überall eine leere Wiese). Rein rechnerisch (auch unter Node): roadkit.js baut die Flächen
// (feldbau.js), der Bewuchs (world.js) stellt darauf, was dort wächst und steht, hält sonst Abstand und setzt Hecken an die
// Raine – alle aus demselben Plan.
//
// Der Plan eines Laufs hängt nur am Abschnitt und an der Lage des Laufs (fester Zufall), nie am Stück, das gerade
// gebaut wird: so stoßen die Felder zweier Stücke ohne Naht aneinander.
import { hashString, mulberry32 } from '../../util.js';
import { deFrom, deTo, nodes, places } from '../../map/graph.js';
import { sectionCover } from './landcover.js';
import { bridgesOf } from './bridgeplan.js';
import { bandsOf } from './bandplan.js';
import { alleeVon, gegendBei } from './gegend.js';
import { CROPS, frucht, schlag } from './flur.js';
import { WIESEN, wiesenplan } from './weide.js';

export { CROPS };

/** Maße: near (Abstand vom Rand des Straßenbands bis zum Feld), depth (Tiefe quer), len (Länge längs), rain (Rain). */
export const FIELD = { near: [5, 9], depth: [45, 110], len: [55, 150], rain: [2.2, 4.5], minRun: 50, ends: 220, bridge: 25, band: 30 };
/**
 * Maße der Weiden und Wiesen; wie lang und tief eine ist, sagt ihre Art (weide.js WIESEN). near: Abstand vom Rand des
 * Straßenbands ohne und mit Allee, deren Bäume vor dem Zaun stehen (forest.js openSide).
 */
export const WIESE = { near: [[3.6, 7.6], [6, 8.6]], rain: [3, 10], start: [3, 12], rest: 34 };
/** An einer Großstadt (ab pop Einwohnern) gehören so viele Meter vor dem Ort ihrer Vorstadt: Dort liegt weder Acker noch Weide. */
export const VORSTADT = { pop: 300000, lang: 410 };
/** Nur an Landstraßen und Zubringern (an Autobahn, Rampen und in Orten liegt anderes am Rand). */
const KINDS = new Set(['land', 'zub']);

const gross = (p) => (places[p]?.pop ?? 0) >= VORSTADT.pop;
/** Welche Enden des Abschnitts [Anfang, Ende] liegen an einer Großstadt? */
function anGrossstadt(base) {
  if (base.kind === 'zub') return base.back ? [gross(base.place), false] : [gross(base.from), gross(base.place)]; // (from: der Ort davor)
  if (base.de === undefined) return [false, false];
  return [deFrom(base.de), deTo(base.de)].map((n) => nodes[n].places.some(({ place, zubKm }) => zubKm < 1.5 && gross(place)));
}

const cache = new WeakMap();
/**
 * Felder und Weiden eines Abschnitts: [{side, s0, s1 (Meter der Fahrt), d0, d1 (Abstand vom Rand des Straßenbands), along
 * (Reihen längs der Straße), hinten (liegt hinter einem anderen)}], beim Acker dazu crop (Index in CROPS), beim Grünland
 * alles aus weide.js wiesenplan; welcher Bestand das ist, sagt flur.js bestandVon. Leer ohne Äcker und Wiesen.
 */
export function fieldsOf(sec) {
  const base = sec.orig || sec;
  let out = cache.get(base);
  const c = sectionCover(base);
  if (out && out.c === c) return out.list;
  const list = [];
  if (c && KINDS.has(base.kind)) {
    // frei bleiben: die Enden des Abschnitts (Knoten, Stummel, Ortstafeln, Vorstädte), Brücken und Flüsse neben der Straße
    const [amAnfang, amEnde] = anGrossstadt(base).map((q) => (q ? VORSTADT.lang : FIELD.ends));
    const free = [[-Infinity, base.s0 + amAnfang, 0], [base.s1 - amEnde, Infinity, 0]];
    for (const b of bridgesOf(base)) free.push([b.e0 - FIELD.bridge, b.e1 + FIELD.bridge, 0]);
    for (const b of bandsOf(base)) free.push([b.c0 - FIELD.band, b.c1 + FIELD.band, b.sg]);
    const clear = (side, a, b) => free.every(([f0, f1, sg]) => (sg && sg !== side) || b <= f0 || a >= f1);
    for (const [side, runs] of [[-1, c.left], [1, c.right]]) {
      for (const [r0, r1, kind] of runs) {
        if (r1 - r0 < FIELD.minRun) continue;
        if (kind === 'wiese') wiesen(base, side, r0, r1, clear, list);
        if (kind !== 'feld') continue;
        const rnd = mulberry32(hashString(`F${base.kind}${base.de ?? ''}${base.place ?? ''}${Math.round(r0)}${side}`));
        let s = base.s0 + r0 + 4 + rnd() * 6;
        const end = base.s0 + r1 - 3;
        while (s < end - 20) {
          const { key, h } = gegendBei(base, s + 30 - base.s0);
          const weite = schlag(key);
          const len = Math.min(end - s, (FIELD.len[0] + rnd() * (FIELD.len[1] - FIELD.len[0])) * weite);
          if (len < 20) break;
          if (!clear(side, s, s + len)) {
            s += 25;
            continue;
          }
          const d0 = FIELD.near[0] + rnd() * (FIELD.near[1] - FIELD.near[0]);
          // manchmal zwei Felder hintereinander (quer zur Straße), getrennt durch einen Rain
          const deep = FIELD.depth[0] + rnd() * (FIELD.depth[1] - FIELD.depth[0]);
          const acker = (von, bis, hinten) => {
            const crop = frucht(key, rnd());
            list.push({ side, s0: s, s1: s + len, d0: von, d1: bis, key, hoehe: h, crop, along: rnd() >= CROPS[crop].quer, hinten });
          };
          if (rnd() < 0.35) {
            const cut = d0 + deep * (0.35 + rnd() * 0.3);
            acker(d0, cut, false);
            acker(cut + 2.5, d0 + deep, true);
          } else acker(d0, d0 + deep, false);
          s += len + FIELD.rain[0] + rnd() * (FIELD.rain[1] - FIELD.rain[0]);
        }
      }
    }
  }
  cache.set(base, { c, list });
  return list;
}

/** Weiden und Wiesen auf dem Grünland von r0 bis r1 (Meter ab dem Anfang des Abschnitts) auf der Seite side, nach list. */
function wiesen(base, side, r0, r1, clear, list) {
  const strasse = `${base.kind}${base.de ?? ''}${base.place ?? ''}`;
  const rnd = mulberry32(hashString(`W${strasse}${Math.round(r0)}${side}`));
  const wahl = ([von, bis]) => von + rnd() * (bis - von);
  const near = WIESE.near[base.kind === 'land' && alleeVon(base) ? 1 : 0];
  let s = base.s0 + r0 + wahl(WIESE.start);
  const end = base.s0 + r1 - 3;
  while (s < end - 24) {
    const ort = s - base.s0;
    const { key } = gegendBei(base, ort + 30);
    const plan = wiesenplan(key, rnd, strasse, ort);
    const C = WIESEN[plan ? plan.wiese : 'weide'];
    const weite = Math.min(1.5, Math.max(0.7, schlag(key)));
    let len = wahl(C.lang) * weite;
    const [d0, tief, quer, rain] = [wahl(near), wahl(C.tief), rnd(), wahl(WIESE.rain)];
    // (kein schmaler Rest am Ende: Er gehört noch dazu)
    if (end - s - len - rain < WIESE.rest) len = end - s;
    // (vor einer Brücke oder einem Fluss wird die Wiese kürzer, wenn sie dann noch lohnt)
    const teil = [1, 0.7, 0.45].find((k) => len * k >= 24 && clear(side, s, s + len * k));
    if (!teil) {
      s += 25;
      continue;
    }
    len *= teil;
    if (plan) list.push({ side, s0: s, s1: s + len, d0, d1: d0 + tief, along: quer >= C.quer, hinten: false, ...plan });
    s += len + rain;
  }
}

/** Liegt (Abstand o vom Rand des Straßenbands auf Seite side, Stelle s) mit Radius r in einem Feld? */
export function inField(list, side, o, s, r = 0) {
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (f.side !== side || s < f.s0 - r || s > f.s1 + r) continue;
    if (o > f.d0 - r && o < f.d1 + r) return true;
  }
  return false;
}
