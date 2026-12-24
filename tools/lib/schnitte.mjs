// Steckt ein Baustein eines Orts in einem anderen? Die gebauten Dreiecke zweier Bausteine, wie sie im Ortsplan stehen, gegeneinander
// (weihnachtsmarkt-test: Hütten, Baum, Masten und Schilder; platzladen-orte-test: Laden, Parkschild und Autos).
import { dreieckeVon } from './durchsicht.mjs';

const eigene = new Map();
/** Dreiecke eines Bausteins, wie er im Plan steht, mit Hülle [x0, x1, y0, y1, z0, z1] je Dreieck. */
export function gestellt(city, it) {
  if (!eigene.has(it.name)) eigene.set(it.name, dreieckeVon(city.kitOf(it.name).build(it.name)).map((t) => t.slice(0, 3)));
  const c = Math.cos(it.ry ?? 0);
  const s = Math.sin(it.ry ?? 0);
  const m = it.s ?? 1;
  return eigene.get(it.name).map((t) => {
    const e = t.map(([x, y, z]) => [it.x + m * (x * c + z * s), it.y + m * y, it.z + m * (z * c - x * s)]);
    return { e, b: [0, 1, 2].flatMap((k) => [Math.min(e[0][k], e[1][k], e[2][k]), Math.max(e[0][k], e[1][k], e[2][k])]) };
  });
}
/** Hülle vieler Dreiecke aus gestellt(). */
export const huelleVon = (T) => [0, 1, 2].flatMap((k) => [T.reduce((a, t) => Math.min(a, t.b[2 * k]), Infinity), T.reduce((a, t) => Math.max(a, t.b[2 * k + 1]), -Infinity)]);
const trifft = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3] && a[4] < b[5] && b[4] < a[5];
/** Berühren sich zwei Grundflächen [x0, x1, z0, z1]? */
export const flachTrifft = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Geht die Strecke p–q durch das Dreieck t? (Möller–Trumbore; was nur berührt, zählt nicht) */
function durch(p, q, t) {
  const d = minus(q, p);
  const e1 = minus(t[1], t[0]);
  const e2 = minus(t[2], t[0]);
  const h = kreuz(d, e2);
  const a = mal(e1, h);
  if (Math.abs(a) < 1e-9) return false;
  const s = minus(p, t[0]);
  const u = mal(s, h) / a;
  if (u < 0.001 || u > 0.999) return false;
  const r = kreuz(s, e1);
  const v = mal(d, r) / a;
  if (v < 0.001 || u + v > 0.999) return false;
  const k = mal(e2, r) / a;
  return k > 0.001 && k < 0.999;
}
const kanten = (e) => [[e[0], e[1]], [e[1], e[2]], [e[2], e[0]]];
/** Zahl der Dreiecke von A, die sich mit einem von B schneiden (A und B: gestellt()). */
export function schnitte(A, B) {
  const ha = huelleVon(A);
  const nah = B.filter((t) => trifft(t.b, ha));
  if (!nah.length) return 0;
  const hb = huelleVon(nah);
  return A.filter((a) => trifft(a.b, hb) && nah.some((b) => trifft(a.b, b.b) && (kanten(a.e).some(([p, q]) => durch(p, q, b.e)) || kanten(b.e).some(([p, q]) => durch(p, q, a.e))))).length;
}
