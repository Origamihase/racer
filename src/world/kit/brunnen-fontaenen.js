// Vom einzelnen Wasseraustritt bis zum großen Fontänenfeld.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { kreis, becken, bogen, bogenduese, duese } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';

function rosette(b, x, z, y, h, rnd, dicke) {
  figureAt(b, x, y - 0.015, z, 0, 0.088);
  duese(b, x, z, y, h, rnd, dicke);
}
function rund(b, { r, h, n, innen, krone, flach, e, teich, sz = 1 }, rnd) {
  const y = flach ? 0.34 : 0.52;
  becken(b, r, y, e, sz);
  if (teich) {
    for (const k of [-1, 1]) for (let i = 0; i < 17; i++) {
      const a = i * 0.039 - 0.29;
      const x = (r - 0.17) * k * Math.cos(a);
      const z = (r - 0.17) * sz * Math.sin(a);
      b.F.rod([x, y - 0.03, z], [x + 0.17 * k, y + 0.69 + 0.27 * Math.sin(i * 5), z], 0.046, CITY.leaf, { r1: 0.013 });
    }
  }
  if (!flach) rosette(b, 0, 0, y, h, rnd, 0.082);
  kreis(n, r * (innen ? 0.84 : flach ? 0.37 : krone ? 0.32 : 0.16), (x, z, a) => {
    if (innen || krone) {
      // (die Krone landet gut 20 cm vor der flachen Seite des Beckens, nicht auf seinem Rand)
      const v = innen ? -r * 0.55 : Math.min(1.75, ((r - 0.21) * Math.cos(Math.PI / (e || 48)) - 0.22 - 0.32 * r) / 0.795);
      bogenduese(b, x, z * sz, y, [v * Math.sin(a), innen ? 5.85 : 3.65, v * Math.cos(a) * sz]);
    } else rosette(b, x, z * sz, y, flach ? h : h * 0.46, rnd, 0.059);
  }, Math.PI / n);
  return [y, y + h + 0.2];
}
function feld(b, { nx, nz, h, abstand = 0.87, licht }, rnd) {
  const { F } = b;
  const y = 0.155;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = (i - (nx - 1) / 2) * abstand;
    const z = (j - (nz - 1) / 2) * abstand;
    F.box(x, 0.09, z, abstand - 0.024, 0.06, abstand - 0.024, STONE, { k: (i + j) % 2 ? 0.86 : 1 });
    F.cyl(x, 0.136, z, 0.32, 0.31, 0.023, IRON);
    if (licht) F.torus(x, y, z, 0.273, 0.033, CITY.ivory);
    rosette(b, x, z, y, h * (1 - 0.21 * Math.hypot(x, z)), rnd, 0.042);
  }
  return [y, h + 0.35];
}
function schloss(b, o, rnd) {
  trog(b, 0, 0, 6.01, 2.48, 0.42);
  b.organisch(() => [-1, 1].forEach((k) => b.F.rbox(0, 0.1, 1.54 * k, 6.1, 0.46, 0.5, 0.14, CITY.leaf)), true);
  for (let j = -2; j <= 2; j++) rosette(b, 1.12 * j, 0, 0.42, j ? 0.68 : 2.39, rnd, 0.047);
  return [0.42, 3.01];
}
function vilnius(b) {
  becken(b, 3.42, 0.49, 8);
  kreis(4, 0.49, (x, z, a) => {
    b.F.cyl(x, 0.31, z, 0.26, 0.26, 0.85, IRON);
    figureAt(b, x, 1.15, z, 0, 0.11);
    for (let j = -2; j <= 2; j++) {
      const t = a + j * 0.26;
      bogen(b, [x + 0.284 * Math.sin(t), 1.22, z + 0.284 * Math.cos(t)], [2.26 * Math.sin(t), 3.55 - 0.23 * Math.abs(j), 2.26 * Math.cos(t)], 0.49);
    }
  }, Math.PI / 4);
  return [0.49, 1.88];
}
function pusteblume(b, { offen }) {
  const y = 0.38;
  const h = offen ? 1.48 : 2.26;
  becken(b, 3.24, y, 0, offen ? 0.81 : 1);
  b.F.cyl(0, y - 0.14, 0, 0.118, 0.086, h - y + 0.16, IRON);
  figureAt(b, 0, h, 0, 0, 0.58);
  // Kreisringe in Kugelkoordinaten. Kurze Düsen mit breitem Strahl schließen in Romanshorn die Lücken.
  const stufen = offen ? 4 : 9;
  for (let i = 0; i < stufen; i++) {
    const t = (i + 0.36) * (offen ? 1.75 : Math.PI) / stufen;
    const r = Math.sin(t);
    const v = Math.cos(t);
    const l = offen ? 1.34 : 0.92;
    kreis(Math.ceil((b.lod ? 9 : offen ? 17 : 23) * r), r, (x, z) => {
      const p = [x * l, h + v * l, z * l];
      b.F.rod([0, h, 0], p, 0.022, PAL.steel, { seg: 5, caps: 'end' });
      bogen(b, p, [x * 1.25, v * 1.93, z * 1.25], y, offen ? 0.024 : 0.051);
    }, i * 0.47);
  }
  return [y, h + 1.68];
}
function wadakura(b, o, rnd) {
  const y = 0.35;
  becken(b, 6.88, y, 0, 0.71);
  for (const k of [-1, 0, 1]) b.at(k * 3.49, 0, k ? 0.46 : 1.09, 0, () => {
    figureAt(b, 0, y - 0.1, 0, 0, 1.43);
    b.W.pool(0, 1.63, 0, 1.19, SURF);
    kreis(18, 1.349, (x, z) => bogen(b, [x, 1.63, z], [0.4 * x, 0.08, 0.4 * z], y, 0.04));
    duese(b, 0, 0, 1.63, k ? 3.93 : 5.92, rnd, 0.089);
  });
  for (let i = -5; i <= 5; i++) duese(b, i * 0.92, -1.73, y, 1.76 + Math.abs(i % 3), rnd, 0.065);
  return [y, 7.79];
}
function havel(b) {
  becken(b, 3.07, 0.54);
  for (let i = 0; i < 4; i++) {
    const r = 0.87 + (3 - i) ** 2 * 0.084;
    b.F.torus(0, 0.67 + i * 0.87, 0, r, 0.101, PAL.timber);
    if (i === 3) continue;
    kreis(9, 1, (x, z) => {
      const s = 0.87 + (2 - i) ** 2 * 0.084;
      b.F.rod([r * x, 0.67 + i * 0.87, r * z], [s * x, 1.54 + i * 0.87, s * z], 0.127, PAL.timber);
    });
  }
  // Der unterste Ring trägt den Turm auf neun Füßen über dem Wasser
  kreis(9, 1.626, (x, z) => b.F.cyl(x, 0.12, z, 0.09, 0.09, 0.55, PAL.timber));
  kreis(24, 0.98, (x, z) => bogen(b, [x, 3.31, z], [1.32 * x, 0.25, 1.32 * z], 0.54));
  return [0.54, 3.42];
}
function saline(b) {
  becken(b, 2.41, 0.44);
  figureAt(b, 0, 0.34, 0, 0, 1.92);
  for (const k of [-1, 1]) {
    const x = k * 1.16;
    b.F.lathe(x, 0, 0, [[0.38, 0.12], [0.14, 0.72], [0.16, 2.41], [0.32, 2.85], [0.49, 3], [0.37, 3], [0.09, 2.72]], IRON);
    b.at(x, 0, 0, 0, () => spout(b, 0, 0.16, 2.14, 0.44));
    for (let i = 0; i < 3; i++) b.F.rod([0, 0.64 + i * 0.67, 0], [x, 0.64 + i * 0.67, 0], 0.072, IRON);
  }
  return [0.44, 3];
}
function wasserhang(b) {
  const y = 0.39;
  trog(b, 0, 0, 4.12, 2.34, y);
  for (let j = 0; j < 5; j++) {
    const z = 0.11 - j * 0.21;
    const t = y + (j + 1) * 0.31;
    b.F.box(0, 0.24, z, 3.62, t - 0.24, 0.27, STONE);
    b.W.poolRect(0, t + 0.01, z, 3.59, 0.26, SURF);
    for (let i = -7; i <= 7; i++) bogen(b, [i * 0.23, t + 0.012, z + 0.136], [0, 0.06, 0.45], t - 0.31, 0.048);
  }
  for (const k of [-1, 1]) for (let j = 0; j < 5; j++) {
    const z = 0.14 - j * 0.23;
    figureAt(b, k * 1.89, 0.21 + j * 0.29, z, j, 0.71);
    b.F.ball(k * 1.93, 0.94 + j * 0.29, z, 0.25, CITY.leaf);
  }
  return [y, 2.37, true];
}
// Die Felsen tragen die Hütte. Vor der Felskante fallen zwei getrennte Wasservorhänge.
function lagune(b, o, rnd) {
  const { F } = b;
  const y = 0.39;
  becken(b, 2.26, y, 0, 0.84);
  for (const k of [-1, 1]) {
    F.ball(k * 0.56, 0.74, -0.75, 0.78, STONE, { ws: 7, hs: 5, sz: 0.7, sy: 1.15 });
    F.ball(k * 1.36, 0.47, -0.11, 0.57, STONE, { ws: 7, hs: 4, sy: 1.15 });
    F.rbox(k * 0.59, 1.36, -0.55, 1.21, 0.29, 1.46, 0.09, STONE);
    for (let i = -3; i <= 3; i++) bogen(b, [k * 0.56 + i * 0.079, 1.57, 0.17], [0, -0.26, 0.51], y, 0.047);
    figureAt(b, k * 1.39, 0.82, -0.31, k, k > 0 ? 1.53 : 2.12);
    for (const z of [-1.12, -0.19]) F.cyl(k * 0.82, 1.63, z, 0.067, 0.062, 0.88, CITY.wood);
    duese(b, k * 0.91, 0.98, y, 0.53, rnd);
  }
  F.box(0, 1.64, -0.66, 2.02, 0.11, 1.19, CITY.wood);
  F.lathe(0, 0, -0.66, [[1.78, 2.43], [1.71, 2.56], [0.83, 2.87], [0.91, 2.9], [0.12, 3.32]], CITY.wood, {
    seg: 4, a0: Math.PI / 4, facet: true, sz: 0.68, ks: [0.66, 1, 0.84, 1.14, 0.97], bottom: true,
  });
  F.cyl(0, 3.24, -0.66, 0.09, 0.04, 0.23, CITY.wood);
  return [y, 3.47, true];
}
export const FONTÄNEN = { feld, rund, schloss, vilnius, pusteblume, wadakura, havel, saline, wasserhang, lagune };
