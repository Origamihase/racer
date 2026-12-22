// Vom Düsenfeld bis zur Kaskade. Die Bauhöhe ist fürs Diorama verkleinert.
import { CITY, PAL } from './citycore.js';
import { TAU, STONE, IRON, SURF, figureAt, fountainJet, mask, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, bogenduese, duese, sockel } from './brunnen-bauteile.js';
import { hausAmBrunnen } from './brunnen-quellen.js';

function bedriegertjes(b, pass, rnd) {
  // Haarlemmerplein, Amsterdam. Die Höhen bilden eine Momentaufnahme der Welle.
  for (const j of [-1, 0, 1]) {
    const z = j * 1.45;
    b.F.box(0, 0.091, z, 7.24, 0.032, 0.42, PAL.steel);
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.51;
      b.F.cyl(x, 0.123, z, 0.11, 0.11, 0.018, IRON);
      b.W.pool(x, 0.145, z, 0.084, SURF, { seg: 10 });
      fountainJet(b, x, 0.15, z, 1.63 + 1.18 * Math.sin(i * 0.6 - j * 0.71), 0.14, rnd, { r: 0.046, drops: b.lod ? 1 : 7, spread: 0.09 });
    }
  }
  return [0.145, 3.08];
}

function libelle(b) {
  const wy = 0.33;
  becken(b, 3.41, wy, 0, 0.64, 0.48);
  for (let i = -4; i <= 4; i++) b.F.box(i * 0.76, 0.09, -1.96, 0.16, 2.26, 0.24, STONE);
  b.F.box(0, 2.28, -1.96, 6.63, 0.26, 1.09, STONE);
  for (const x of [-2.32, 2.32]) b.F.box(x, 0.38, -1.67, 1.43, 0.14, 0.42, CITY.wood);
  figureAt(b, 0, wy - 0.04, 0.47, 0.16, 2.39);
  kreis(12, 2.56, (x, z) => bogenduese(b, x, z * 0.57 + 0.48, wy, [-x * 0.5, 3.86, -z * 0.31]));
  return [wy, 2.93];
}

function fem(b, pass, rnd) {
  const wy = 0.39;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.27;
    b.at(x, 0, -0.51, 0, () => {
      becken(b, 0.59, wy, 8);
      duese(b, 0, 0, wy, 2.26 - 0.4 * Math.abs(i - 2), rnd);
    });
  }
  b.F.cyl(0, 0.1, 1.11, 0.91, 0.76, 0.24, STONE);
  figureAt(b, 0, 0.34, 1.11, 0, 1.21);
  for (let i = -8; i <= 8; i++) b.F.box(i * 0.37, 0.093, 0.21, 0.35, 0.024, 0.3, i % 2 ? CITY.brickDark : CITY.wood);
  return [wy, 2.98];
}

function wagenstern(b) {
  const wy = 0.32;
  becken(b, 3.81, wy, 0, 0.72);
  for (const [x, z, h] of [[-2.72, 0.33, 1.23], [-2.09, -0.69, 1.78], [-1.12, -0.91, 2.26], [-0.08, -0.54, 2.01], [0.24, 1.02, 1.26], [2.07, 1.27, 0.9], [2.57, -0.21, 1.61]]) {
    b.F.box(x, 0.1, z, 0.56, h - 0.1, 0.56, STONE);
    // Die schwarzen Halbkugeln stehen auf hellem Granit. Nur das Wasser fällt über die Kante.
    figureAt(b, x, h, z, 0, 0.24);
    kreis(4, 0.063, (u, v) => bogen(b, [x + u, h + 0.24, z + v], [u * 13.6, 0.41, v * 13.6], wy, 0.036));
  }
  return [wy, 2.66];
}

function schnecke(b) {
  const F = b.F;
  const wy = 0.29;
  becken(b, 3.46, wy);
  const a = 0.53;
  // Die innerste Stufe ist die höchste. Die hintere Ecke jeder Stufe steht unter dem nächsten Überlauf.
  for (let i = 0; i < 14; i++) {
    const h = 2.17 - 0.128 * i;
    const r = 0.82 + i * 0.143;
    const t = Math.PI + a * i;
    const w = 2 * r * Math.tan(a / 2);
    b.at(r * Math.sin(t), 0, r * Math.cos(t), t, () => {
      F.box(0, 0.12, 0, w + 0.012, h - 0.12, 0.72, STONE);
      b.W.poolRect(0, h + 0.033, 0, w, 0.65, SURF);
      if (!b.lod) for (let j = 0; j < 5; j++) F.box((j - 2) * w / 5, h - 0.16, 0.36, w * 0.19, 0.136, 0.052, (i + j) % 2 ? 0x259592 : PAL.marine);
      for (const z of [0.08, 0.21]) bogen(b, [w / 2, h + 0.035, z], [1.32, 0.04, -0.19], i === 13 ? wy : h - 0.095, 0.044);
    });
  }
  sockel(b, 0, 0, 2.29, 0.41);
  figureAt(b, 0, 2.29, 0, 0, 1.16);
  return [wy, 3.58];
}

function kanalrohr(b) {
  const wy = 0.36;
  becken(b, 2.53, wy, 0, 0.73);
  for (const [x, z, h] of [[0, -0.52, 1.46], [-1.31, 0.21, 1.07], [1.23, 0.31, 0.81], [0.11, 0.98, 0.64]]) {
    figureAt(b, x, 0.09, z, 0, h);
    b.W.pool(x, h + 0.024, z, 0.49 * h, SURF);
    bogen(b, [x, h + 0.108, z + 0.58 * h], [0, 0.08, 0.46], wy);
  }
  return [wy, 1.67];
}

function paradies(b) {
  const F = b.F;
  const wy = 0.31;
  // Der vordere Abschluss an der Bernhardstraße ist ein Halbkreis.
  const halb = { seg: 24, a0: -Math.PI / 2, a1: Math.PI / 2 };
  F.lathe(0, 0, 0.85, [[2.61, 0.09], [2.61, 0.44], [2.39, 0.44], [2.39, 0.14]], STONE, halb);
  b.W.pool(0, wy, 0.85, 2.41, SURF, halb);
  F.box(0, 0.09, 0.78, 5.22, 0.35, 0.16, STONE);
  for (let i = 0; i < 6; i++) {
    const y = 0.61 + 0.29 * i;
    const z = 0.61 - 0.51 * i;
    F.box(0, 0.09, z, 2.51, y - 0.09, 0.51, STONE);
    b.W.poolRect(0, y + 0.03, z, 2.47, 0.51, SURF);
    for (const k of [-1, 1]) {
      F.box(k * 1.67, 0.09, z, 0.87, y + 0.03, 0.51, STONE);
      F.ball(k * 1.92, y + 0.21, z, 0.23, CITY.leaf);
    }
    for (let j = -3; j <= 3; j++) bogen(b, [0.31 * j, y + 0.033, z + 0.25], [0, 0.09, 1.13], i ? y - 0.26 : wy, 0.082);
  }
  F.box(0, 0.09, -2.52, 4.12, 2.14, 0.87, STONE);
  figureAt(b, 0, 2.17, -2.67, 0, 1.63);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) F.cyl(x, 2.18, -2.13, 0.103, 0.088, 1.26, STONE);
  for (const x of [-1, 0, 1]) {
    const p = (i) => [x + 0.5 * Math.cos(i * Math.PI / 10), 3.41 + 0.52 * Math.sin(i * Math.PI / 10), -2.13];
    for (let i = 0; i < 10; i++) F.rod(p(i), p(i + 1), 0.096, STONE);
  }
  return [wy, 4.1];
}

function titan(b) {
  const wy = 0.52;
  becken(b, 3.36, wy, 0, 0.74);
  for (let i = 0; i < 4; i++) {
    b.F.ball(0, 0.68 + i * 0.66, 0, 1.76 - i * 0.32, STONE, { ws: 7, hs: 5, sy: 0.76 });
  }
  b.F.cyl(0, 3.12, 0, 0.69, 0.61, 0.19, STONE, { bottom: true });
  figureAt(b, 0, 3.31, 0, 0, 3.03);
  mask(b, 0, 1.59, 1.39, 3.19, CITY.woodDark);
  for (const k of [-1, 1]) b.F.rod([k * 0.46, 1.96, 1.39], [k * 0.62, 2.38, 1.34], 0.123, IRON, { r1: 0.014 });
  bogen(b, [0, 1.42, 1.83], [0, 0.11, 0.67], wy, 0.077);
  return [wy, 6.47];
}

function park(b, pass, rnd) {
  const typ = pass.extra;
  const wy = 0.39;
  if (typ === 'adderley') {
    becken(b, 2.67, wy);
    kreis(6, 3.05, (x, z, a) => figureAt(b, x, 0.09, z, a, 2.09), Math.PI / 6);
    duese(b, 0, 0, wy, 4.11, rnd, 0.097);
    kreis(14, 0.53, (x, z) => bogenduese(b, x, z, wy, [x * 3.43, 3.69, z * 3.43]));
    return [wy, 4.81];
  }
  if (typ === 'casilda') {
    becken(b, 3.11, wy, 0, 0.74, 0.61);
    figureAt(b, 0, 0.09, -2.4, 0, 2.46);
    kreis(14, 2.38, (x, z, a, i) => bogenduese(b, x, z * 0.68 + 0.61, wy, [-0.75 * x, i % 2 ? 3.11 : 5.4, -0.5 * z]));
    kreis(8, 0.53, (x, z, a, i) => duese(b, x, z + 0.61, wy, 1.44 + i % 3, rnd));
    return [wy, 4.17];
  }
  if (typ === 'iris') {
    becken(b, 3.29, wy);
    figureAt(b, 0, wy, 0, 0, 0.42);
    kreis(32, 2.61, (x, z, a, i) => bogenduese(b, x, z, wy, [-0.54 * x, 2.96 + 1.04 * Math.sin(i * TAU / 8), -0.54 * z]));
    return [wy, 1.69];
  }
  if (typ === 'stranduhr') {
    becken(b, 2.11, wy, 0, 0.8, 0.56);
    figureAt(b, 0, 0.09, -1.76, 0, 3.01);
    kreis(12, 1.29, (x, z, a, i) => duese(b, x, z * 0.79 + 0.56, wy, i % 3 ? 0.41 : 0.96, rnd));
    return [wy, 3.21];
  }
  if (typ === 'wohnhof') {
    kreis(14, 3.14, (x, z, a, i) => {
      if (i >= 3 && i <= 11) hausAmBrunnen(b, x, z, a + Math.PI, 1.31);
    });
    becken(b, 1.79, wy, 8);
    sockel(b, 0, 0, 1.18, 0.48);
    figureAt(b, 0, 1.18, 0, 0, 0.79);
    kreis(4, 0, (x, z, a) => spout(b, a, 0.31, 0.97, wy, { len: 0.19, v: 1.32 }));
    return [wy, 2.29];
  }
  // Blattkelche an der Großen Allee.
  becken(b, 2.76, wy);
  kreis(3, 0.99, (x, z, a, i) => {
    const y = 1.05 + i * 0.45;
    b.F.rod([0, 0.18, 0], [x, y + 0.08, z], 0.084, IRON);
    figureAt(b, x, y, z, a, 0.27);
    b.at(x, y, z, a, () => b.W.pool(0, 0.23, 0, 0.55, SURF, { sz: 1.45, seg: 18, hit: 0.17 }));
    bogen(b, [x * 1.94, y + 0.27, z * 1.94], [0.64 * x, 0.085, 0.64 * z], wy);
  });
  return [wy, 2.29];
}

export const WASSERSPIELE = {
  bedriegertjes, libelle, fem, wagenstern, schnecke, kanalrohr, paradies, titan,
  adderley: park, casilda: park, iris: park, stranduhr: park, wohnhof: park, allee: park,
};
