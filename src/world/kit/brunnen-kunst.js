import { CITY, PAL } from './citycore.js';
import { STONE, IRON, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, duese, figur, sockel } from './brunnen-bauteile.js';
import { trog, ueberlauf, VOLL } from './brunnen-quellen.js';

function pfau(b) {
  const { F } = b;
  becken(b, 2.92, 0.29);
  // Die Fächer liegen flach unter dem Pfau. Jede Feder ist aus zwei Dreiecken gelegt.
  const punkt = (a, r) => [r * Math.sin(a), 0.34, r * Math.cos(a)];
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const r = 2.15 + 0.45 * Math.cos(a);
    for (let j = 0; j < 3; j++) {
      const t = r * (j + 1) / 4;
      const p = [punkt(a, t), punkt(a + 0.096, t + r / 6), punkt(a, t + r / 4), punkt(a - 0.096, t + r / 6)];
      F.mesh(p.flat(), null, [0, 2, 1, 0, 3, 2], (i + j) % 2 ? 0x0868ca : PAL.gold);
    }
  }
  figureAt(b, 0, 0.31, -1.02, 0.47, 2.76);
  for (const k of [-1, 1]) bogen(b, [0.19 * k, 0.77, -0.44], [1.71 * k, 0.8, 1.77], 0.29);
  return [0.29, 3.13, true];
}
function bluete(b) {
  const { F } = b;
  becken(b, 2.26, 0.33);
  for (let i = 0; i < 3; i++) kreis(21 + i * 6, 1.44 + i * 0.22, (x, z, a) => F.ball(x, 0.31, z, 0.151, STONE, { k: 0.89 + Math.sin(a * 7) * 0.32, ws: 7, hs: 4, sy: 0.71 }));
  kreis(7, 0, (x, z, a, i) => b.at(0, 0, 0, a, () => {
    const y = 1.14 + 0.38 * Math.sin(i * 5);
    const p = [[0, 0.27, 0], [-0.46, 0.62, 0.74], [0, 0.39, 0.93], [0.47, 0.89, 0.63], [-0.48, y, 1.27], [0, y - 0.29, 1.46], [0.52, y + 0.14, 1.09]];
    const idx = [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3];
    F.mesh(p.flat(), null, idx.concat([...idx].reverse()), i % 2 ? PAL.conifer[0] : CITY.woodDark);
    bogen(b, [0, y - 0.29, 1.46], [0, 0.09, 0.84], 0.33, 0.025);
  }));
  return [0.33, 1.68];
}
function theater(b, { lappen }) {
  const { F } = b;
  if (lappen) kreis(3, 1.11, (x, z) => b.at(x, 0, z, 0, () => becken(b, 1.11, 0.49)));
  else becken(b, 1.84, 0.79);
  sockel(b, 0, 0, 1.04, 0.91);
  kreis(lappen ? 4 : 6, 0.49, (x, z, a, i) => b.at(x, 0, z, a, () => {
    const h = 2.37 + i * 0.13;
    F.box(0, 0.91, -0.024, lappen ? 0.87 : 0.52, h - 0.91, 0.15, IRON);
    figur(b, 'relief', 0, 1.26, 0.05, 0, 0.65);
    // weit genug über den Rand des Sockels; das hintere Rohr zielt neben die Naht der beiden Becken
    if (lappen && i === 2) spout(b, 0.8, 0, 1.14, 0.49, { len: 0.26, v: 1.9, vy: 0.5 });
    else spout(b, 0, 0, 1.14, lappen ? 0.49 : 0.79, { len: 0.26, v: 1.5 });
  }));
  if (lappen) {
    F.box(0, 2.29, 0, 0.8, 0.32, 0.8, IRON); // Deckplatte zwischen den vier Tafeln
    figur(b, 'hutmann', 0, 2.61, 0, 0, 1.17, 'bronze');
    figureAt(b, 0.47, 0.53, 1.93, 0.63, 0.51);
  } else {
    F.cyl(0, 0.91, 0, 0.21, 0.091, 2.16, IRON);
    figureAt(b, 0, 3.07, 0, 0, 0.95);
    kreis(6, 1.59, (x, z, a, i) => figur(b, i % 2 ? 'grazie' : 'hutmann', x, 0.82, z, a, 1.01), Math.PI / 6);
  }
  return [lappen ? 0.49 : 0.79, lappen ? 3.79 : 4.06];
}
function pumpe(b, o) {
  const { F } = b;
  const c = o.farbe ?? PAL.fir;
  if (o.r) b.at(0, 0, 0.42, 0, () => becken(b, o.r, 0.42));
  else if (o.nord) b.at(0, 0, 0.37, 0, () => becken(b, 1.01, 0.42, 6));
  else trog(b, 0, 0.31, o.kolben ? 2.37 : 1.47, 1.44, 0.42);
  F.cyl(0, 0.1, -0.62, 0.19, 0.147, 2.47, c);
  for (const t of [0.22, 1.51, 2.21, 2.57]) F.torus(0, t, -0.62, 0.18, 0.039, c);
  F.cyl(0, 2.46, -0.62, 0.14, 0.29, 0.31, c);
  if (o.nord) F.cyl(0, 2.77, -0.62, 0.32, 0.02, 0.17, 0x77221e, { seg: 6 });
  if (o.kolben) {
    F.cyl(0, 2.67, -0.62, 0.059, 0.059, 0.36, IRON);
    F.rod([-0.61, 2.47, -0.62], [0, 3.03, -0.62], 0.057, IRON);
    F.ball(0, 3.03, -0.62, 0.088, IRON);
  }
  const rot = o.hell ? PAL.ink : PAL.rust;
  F.rod([-0.07, 2.61, -0.63], [-0.59, 2.47, -0.63], 0.041, rot);
  F.rod([-0.59, 2.47, -0.63], [-0.65, 0.49, -0.63], 0.041, rot);
  F.ball(-0.65, 0.48, -0.63, 0.083, rot, { sy: 1.29 });
  b.at(0, 0, -0.62, 0, () => spout(b, 0, 0.12, 1.34, 0.42, { col: c, len: 0.52, v: 0.78, pipe: 0.069, tip: false }));
  return [0.42, o.kolben ? 3.13 : o.nord ? 2.96 : 2.79, true];
}
function mosaik(b, o, rnd) {
  const { F } = b;
  const blau = PAL.marine;
  trog(b, 0, 0, 5.61, 2.51, 0.71, blau);
  trog(b, 1.91, 0, 1.72, 2.39, 1.29, blau);
  for (let i = 0; i < 39; i++) {
    for (let j = 0; j < 4; j++) F.box(-2.66 + i * 0.14, 0.16 + j * 0.15, 1.26, 0.132, 0.14, 0.043, j % 2 ? PAL.signBlue : PAL.marine, { k: 1 + 0.21 * Math.sin(i * 59 + j) });
  }
  for (const x of [-1.94, -0.71, 0.74, 1.96]) b.xf([x, 0.49, 1.35], [0, 0, Math.sign(x) * 1.57], 1, () => figureAt(b, 0, 0, 0, 0, 0.71));
  for (let j = 0; j < 5; j++) {
    const t = j * Math.PI * 0.4;
    F.rod([0, 0.49, 1.32], [Math.sin(t) * 0.28, 0.49 + Math.cos(t) * 0.28, 1.32], 0.095, 0xf5654a, { r1: 0.015 });
  }
  F.cyl(-0.67, 0.47, 0, 0.61, 0.52, 0.44, STONE);
  for (const z of [-0.68, -0.23, 0.23, 0.68]) bogen(b, [1.04, 1.39, z], [-0.87, 0.03, 0], 0.71, 0.075);
  // Auf dem runden Stein im Becken steht ein Sprudel, und das obere Becken läuft vorn über das Mosaik: Vom Wagen war er
  // ein blauer Kasten
  duese(b, -0.67, 0, 0.84, 1.15, rnd, 0.085);
  ueberlauf(b, 1.91, 1.4, 1.2, 1.02, 0.82);
  return [0.71, 2.19, true];
}
function orgel(b, o, rnd) {
  becken(b, 3.94, 0.34, 0, 0.62);
  for (let i = -7; i <= 7; i++) for (let j = -1; j <= 1; j++) {
    const x = i * 0.42;
    const z = j * 0.69;
    b.F.torus(x, 0.36, z, 0.13, 0.043, [0xcf48ac, PAL.gold, 0x15d1d1][j + 1]);
    duese(b, x, z, 0.34, 0.43 + (1 + Math.cos(i * 1.13 + j)) * (2.47 - Math.abs(j) - Math.abs(i * 0.14)), rnd, 0.049);
  }
  return [0.34, 5.95];
}
function segel(b, { walldorf }) {
  if (walldorf) {
    becken(b, 2.83, 0.57, 12);
    kreis(8, 0.64, (x, z) => {
      b.F.cyl(x, 0.39, z, 0.039, 0.034, 1.42, IRON);
      bogen(b, [x, 1.79, z], [x, 0.18, z], 0.57);
    });
    for (const k of [-1, 1]) b.at(0, 0, k * 0.41, k * 0.4, () => {
      b.F.extrude([[-k * 1.67, 1.73], [k * 1.42, 1.92], [k * 0.68, 3.08]], -0.17, 0.17, PAL.conifer[0]);
      figur(b, 'relief', 0.39 * k, 1.92, k * 0.21, k < 0 ? Math.PI : 0, 0.67);
    });
    return [0.57, 3.09];
  }
  becken(b, 3.16, 0.46, 0, 0.69);
  b.F.box(0, 0.13, 0, 0.83, 1.11, 0.73, STONE);
  b.F.box(0, 1.24, 0, 4.17, 0.24, 0.91, STONE);
  for (let i = 0; i < 4; i++) {
    const x = i * 0.98 - 1.47;
    figureAt(b, x, 1.48, 0, 0.21 * i, 1.16 + 0.31 * (i % 3));
    bogen(b, [x, 1.71, 0.19], [0, 0.61, 1.96], 0.46);
  }
  return [0.46, 3.31, true];
}

function falten(b) {
  const { F } = b;
  trog(b, 0, 0, 5.29, 5.29, 0.39);
  F.box(0, 0.24, 0, 1.21, 1.64, 1.21, PAL.darkMetal);
  for (const k of [-1, 1]) {
    b.at(0, 0, 0, k > 0 ? 0 : Math.PI, () => {
      figureAt(b, 0, 0.33, 0.87, 0, 2.26);
      F.extrude([[0.89, 0.36], [0.71, 2.37], [1.01, 2.56]], -0.91, 0.97, STONE);
      F.extrude([[0.74, 1.07], [1.82, 1.51], [0.74, 1.85]], -0.39, 0.26, PAL.asphalt);
      F.extrude([[-0.09, 2.39], [1.11, 2.57], [1.11, 2.76], [-0.09, 2.58]], -0.82, 0.82, CITY.slate);
      bogen(b, [1.81, 1.53, 0], [0.61, -0.29, 0], 0.39);
    });
  }
  return [0.39, 2.78];
}
export const KUNST = { falten, pfau, bluete, theater, pumpe, mosaik, orgel, segel };
