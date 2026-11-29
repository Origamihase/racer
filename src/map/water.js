// Flüsse und Seen der ganzen Spielkarte (Flüsse in Europa aus OpenStreetMap, © OpenStreetMap-Mitwirkende, ODbL;
// Seen und Flüsse außerhalb Europas aus Natural Earth, gemeinfrei; erzeugt von tools/map/wasser.mjs nach
// water-data.js). Rein rechnerisch, ohne Grafik, läuft auch unter Node: die große Karte und das Navi zeichnen das
// Wasser daraus (mapview.js), und dieselben Linien sagen der Fahrt, wo eine Straße über einen Fluss führt (COMMON.md
// §9: was die Karte als Brücke zeigt, ist in der Welt eine).
//
// Kartenkoordinaten wie project() in graph.js (Mercator, x = Länge, y nach Süden, Einheit = Grad Länge am Äquator).
import { WQ, WNAMES, WRIVERS, WLAKES } from './water-data.js';

/**
 * Klassen der Flüsse: 0 = Strom (Rhein, Donau, Elbe, Oder …), 1 = Fluss (Main, Mosel, Weser, Inn …), 2 = kleiner
 * Fluss (Neckar, Saale, Spree, Fulda …). km: echte Breite (so breit wird er ganz nah gezeichnet, wie das Wasser unter
 * den Brücken der Welt, crossings.js BRIDGE).
 */
export const WATER_CLASS = [{ km: 0.3 }, { km: 0.12 }, { km: 0.06 }];

/**
 * Rang auf der Karte (tools/map/wasser.mjs, wie ein Straßenatlas nach Klasse und Länge): 0 = Strom, 1 = Fluss oder
 * ab 200 km (Neckar, Saale, Havel, Isar), 2 = ab 100 km (Nahe, Tauber), 3 = die übrigen. px: Breite auf der Karte in
 * CSS-Bildpunkten [weit, nah], from: ab welchem Maßstab (Bildpunkte je km) er erscheint (bis zum Doppelten blendet er
 * ein). Ströme und Flüsse stehen schon in der Übersicht Europas bzw. Deutschlands, die kleinen kommen beim Näherkommen.
 */
export const WATER_RANK = [
  { px: [2.2, 3.4], from: 0 },
  { px: [1.3, 2.6], from: 0.2 },
  { px: [1.0, 2.0], from: 0.8 },
  { px: [0.9, 1.7], from: 2 },
];
/** Zeichengruppe eines Flusses (Rang und Klasse; mapview.js zeichnet je Gruppe einen Pfad): rank · 3 + cls. */
export const drawKey = (r) => r.rank * 3 + r.cls;
export const DRAW_KEYS = WATER_RANK.length * WATER_CLASS.length;

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const DIGIT = new Int8Array(128).fill(-1);
for (let i = 0; i < ALPHA.length; i++) DIGIT[ALPHA.charCodeAt(i)] = i;

/** Linienzug aus water-data.js → Float64Array [x, y, …] in Karteneinheiten. */
export function decodeLine(s) {
  const nums = [];
  let v = 0;
  let m = 1;
  for (let i = 0; i < s.length; i++) {
    const d = DIGIT[s.charCodeAt(i)];
    if (d < 0) throw new RangeError('water-data: ungültiges Zeichen');
    v += (d & 31) * m;
    m *= 32;
    if (!(d & 32)) {
      nums.push(v & 1 ? -(v + 1) / 2 : v / 2);
      v = 0;
      m = 1;
    }
  }
  const out = new Float64Array(nums.length);
  let x = 0;
  let y = 0;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    x += nums[i];
    y += nums[i + 1];
    out[i] = x / WQ;
    out[i + 1] = y / WQ;
  }
  return out;
}

function boxOf(P) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < P.length; i += 2) {
    if (P[i] < x0) x0 = P[i];
    if (P[i] > x1) x1 = P[i];
    if (P[i + 1] < y0) y0 = P[i + 1];
    if (P[i + 1] > y1) y1 = P[i + 1];
  }
  return [x0, y0, x1, y1];
}

let DATA = null;
/** Alle Flüsse und Seen (einmal dekodiert): { rivers: [{i, name, cls, rank, pts, box}], lakes: [{i, name, pts, box}] }. */
export function waterData() {
  if (DATA) return DATA;
  const rivers = WRIVERS.map(([n, cls, rank, s], i) => {
    const pts = decodeLine(s);
    return { i, name: WNAMES[n], cls, rank, pts, box: boxOf(pts) };
  });
  const lakes = WLAKES.map(([n, s], i) => {
    const pts = decodeLine(s);
    return { i, name: WNAMES[n], pts, box: boxOf(pts) };
  });
  DATA = { rivers, lakes };
  return DATA;
}
