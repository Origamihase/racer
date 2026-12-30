// Figurengruppen und Sonderformen nach den Bildvorlagen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, duese, figur, sockel, schale } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';

const { PI } = Math;
const paar = [-1, 1];

function zeche(b, o, rnd) {
  const { F } = b;
  becken(b, 3.18, 0.32);
  for (let i = 0; i < 4; i++) F.torus(0, 0.3, 0, 1.16 + i * 0.46, 0.083, STONE, { seg: 48 });
  for (const k of paar) for (const s of paar) {
    F.rod([k * 0.68, 0.18, s * 0.41], [k * 0.37, 3.59, s * 0.26], 0.081, IRON);
    for (let j = 0; j < 3; j++) F.rod([k * (0.66 - j * 0.1), 0.42 + j, s * (0.41 - j * 0.05)], [-k * (0.56 - j * 0.1), 1.42 + j, s * (0.36 - j * 0.05)], 0.041, IRON);
    duese(b, k * 0.91, s * 0.74, 0.32, 1.12, rnd);
  }
  F.box(0, 3.47, 0, 1.06, 0.14, 0.86, IRON);
  b.xf([0, 3.77, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.39, 0.064, IRON));
  for (const k of paar) {
    sockel(b, k * 1.54, 0.31, 0.51, 0.71);
    figureAt(b, k * 1.54, 0.51, 0.31, -k * 0.74, k > 0 ? 1.41 : 1.24);
  }
  sockel(b, 0, 1.74, 0.51, 0.68);
  figur(b, 'schwein', 0, 0.51, 1.74, -1.08, 0.88);
  return [0.32, 4.25, true];
}
function bodel(b, o, rnd) {
  trog(b, 0, 0, 5.3, 3.55, 0.51);
  const F = b.F;
  F.box(0, 0.22, -0.21, 3.11, 0.71, 1.42, STONE);
  F.cyl(0, 0.92, -0.21, 1.08, 0.56, 3.98, CITY.ink, { seg: 4, a0: PI / 4 });
  F.cyl(0, 4.9, -0.21, 0.56, 0.02, 0.49, CITY.ink, { seg: 4, a0: PI / 4 });
  figur(b, 'schild', 0, 3.06, 0.34, 0, 0.85);
  figureAt(b, -1.07, 0.91, -0.09, 0.31, 1.83);
  figur(b, 'sitzend', 1.07, 0.71, 0.14, -0.49, 1.62);
  spout(b, 0, 0.49, 1.24, 0.51, { v: 0.99, r: 0.062, pipe: 0.066 });
  // neben den Figuren steigen zwei Sprudel auf, hell vor dem schwarzen Stein
  for (const k of paar) duese(b, k * 1.45, 1.05, 0.51, 1.05, rnd, 0.08);
  return [0.51, 5.39, true];
}
function pfeifer(b, o, rnd) {
  trog(b, 0, 0, 6.09, 2.04, 0.43);
  for (let j = 0; j < 5; j++) {
    const x = 2.28 - 1.14 * j;
    const h = 0.79 + 0.18 * j;
    b.F.box(x, 0.11, -0.37, 1.14, h - 0.11, 0.91, STONE);
    if (!j) figureAt(b, x, h, -0.36, 0.91, 1.68);
    else figur(b, 'kind', x, h, -0.36, 0.98, j % 2 ? 1.21 : 1.07);
    duese(b, x, 0.45, 0.43, 0.62 + j * 0.16, rnd, 0.07); // (vor jeder Stufe bis an die Füße)
  }
  return [0.43, 2.72, true];
}
function enten(b) {
  trog(b, 0, 0, 3.27, 3.01, 0.69);
  b.F.box(0, 0.41, 0, 1.61, 0.47, 1.11, STONE);
  for (const k of paar) {
    figureAt(b, k * 0.38, 0.88, 0, 0.39 * k, 0.91);
    b.at(0.39 * k, 0, 0, 0, () => spout(b, 0, 0.52, 0.92, 0.69, { v: 0.91, len: 0.11 }));
  }
  return [0.69, 1.81, true];
}
function greif(b) {
  becken(b, 2.78, 0.63);
  b.F.cyl(0, 0.13, 0, 1.19, 1.19, 1.31, STONE);
  for (const k of paar) figureAt(b, k * 0.59, 1.44, 0, k * 1.48, 1.55);
  kreis(4, 1.16, (x, z, a) => {
    figur(b, 'tierkopf', x, 0.79, z, a, 0.51);
    spout(b, a, 1.19, 1.04, 0.63, { len: 0.34 });
  }, PI / 4);
  return [0.63, 3.04];
}
function liesel(b) {
  becken(b, 2.31, 0.39);
  b.F.ball(0, 0.4, 0, 1.48, STONE, { sy: 0.28 });
  figureAt(b, 0, 0.81, -0.25, 0, 1.63);
  for (const k of paar) {
    figur(b, 'gans', k * 0.86, 0.71, 0.19, -k * 0.49, 1.26);
    bogen(b, [k * 0.71, 0.62, 1.18], [k * 0.49, 0.44, 1.53], 0.39);
  }
  return [0.39, 2.51, true];
}
function gaense(b, o, rnd) {
  becken(b, 2.45, 0.43);
  b.F.ball(0, 0.51, 0, 1.29, STONE, { sy: 0.57, ws: 7, hs: 5 });
  kreis(3, 0.56, (x, z, a, i) => figureAt(b, x, 1.08, z, a + 0.47, i === 1 ? 1.75 : 1.43));
  duese(b, -1.64, 0.28, 0.43, 0.94, rnd);
  return [0.43, 2.52];
}
function kugel(b) {
  becken(b, 2.13, 0.41, 8);
  b.F.rbox(0, 0.14, 0, 1.81, 1.04, 1.81, 0.061, CITY.ink);
  figureAt(b, 0, 1.18, 0, 0, 1.62);
  kreis(4, 0.94, (x, z) => bogen(b, [x, 1.19, z], [0.28 * x, 0.09, 0.28 * z], 0.41, 0.062));
  return [0.41, 2.81];
}
function schwan(b) {
  becken(b, 1.74, 0.42);
  b.F.ball(0, 0.47, 0, 0.82, STONE, { sy: 0.58, ws: 8, hs: 5 });
  figureAt(b, 0, 0.91, 0, 0.43, 1.71);
  for (const k of paar) {
    for (let i = 0; i < 5; i++) b.F.rod([k * 0.27, 1.29, 0], [k * (1.11 - i * 0.091), 1.89 + i * 0.18, -i * 0.17], 0.135, PAL.darkMetal, { r1: 0.022 });
    spout(b, k * 0.81, 0.39, 0.77, 0.42, { v: 0.97, len: 0.31 });
  }
  // (hinter dem Schwan: Bis zur Seite herum verdeckte die Hecke dem ankommenden Wagen das Becken)
  for (let i = -7; i <= 7; i++) b.F.ball(2.12 * Math.sin(i * 0.183), 0.42, -2.12 * Math.cos(i * 0.183), 0.31, CITY.leaf, { sy: 1.22, ws: 8, hs: 5 });
  return [0.42, 2.66, true];
}
function reiher(b) {
  becken(b, 3.06, 0.43);
  for (const k of paar) b.at(k * 0.97, 0, 0, 0, () => {
    const h = k === 1 ? 1.51 : 1.14;
    b.F.cyl(0, 0.21, 0, 0.29, 0.14, h, IRON);
    const y = schale(b, h, 0.81, 0.43, 7, PAL.conifer[0]);
    b.F.cyl(0, y - 0.13, 0, 0.13, 0.26, 0.22, IRON);
    figureAt(b, 0, y + 0.09, 0, -k * 1.07, 1.51);
  });
  return [0.43, 3.59];
}
function rubens(b) {
  becken(b, 3.07, 0.59, 6, 0.77);
  b.F.rbox(0, 0.15, -1.23, 2.17, 0.94, 0.97, 0.08, STONE);
  figureAt(b, 0.37, 1.09, -1.28, -0.56, 1.91);
  figur(b, 'grazie', -0.43, 1.09, -1.28, 0.64, 1.93, 'stein');
  b.F.box(0, 0.19, 2.06, 0.97, 0.41, 0.046, IRON);
  for (const x of [-0.62, 0, 0.62]) b.at(x, 0, -0.81, 0, () => spout(b, 0, 0, 0.91, 0.59));
  return [0.59, 3.08, true];
}
function narren(b) {
  becken(b, 2.91, 0.48);
  sockel(b, 0, 0, 2.01, 0.52);
  figureAt(b, 0, 2.01, 0, 0, 1.34);
  kreis(5, 2.14, (x, z, a, j) => {
    sockel(b, x, z, 0.68, 0.38);
    b.xf([x, 0.68, z], [0, a + 0.69, 0.31 * Math.cos(j * 3)], 1, () => figureAt(b, 0, 0, 0, 0, 1.25));
    spout(b, a, 0.31, 1.53, 0.48);
  });
  return [0.48, 3.49];
}
function maegde(b) {
  becken(b, 2.38, 0.84);
  b.F.cyl(0, 0.25, -0.19, 0.31, 0.22, 1.99, IRON);
  for (const k of paar) {
    figureAt(b, k * 2.18, 0.54, 0.12, -k * 1.12, 1.72);
    figur(b, 'eimer', k * 2.03, 0.93, 0.91, -0.27, 0.62);
    b.at(0, 0, -0.19, k * PI / 2, () => spout(b, 0, 0.24, 1.81, 0.84));
  }
  return [0.84, 2.26, true];
}
function mutter(b) {
  becken(b, 3.61, 0.41, 0, 0.59);
  sockel(b, 0, 0, 1.19, 0.61);
  figureAt(b, 0, 1.19, 0, 0, 1.89);
  kreis(6, 2.83, (x, z) => {
    b.F.ball(x, 0.49, z * 0.57, 0.19, IRON);
    bogen(b, [x, 0.62, z * 0.57], [-x * 0.76, 2.64, -z * 0.42], 0.41);
  });
  return [0.41, 3.13];
}
function georg(b, { eckig }) {
  if (eckig) trog(b, 0, 0, 3.29, 2.81, 0.78);
  else becken(b, 2.23, 0.61, 8);
  sockel(b, 0, 0, 1.47, 0.58);
  const y = eckig ? 1.46 : schale(b, 1.32, 1.26, 0.61, 12, IRON);
  if (eckig) for (const k of paar) spout(b, k * PI / 2, 0.34, 1.26, 0.78, { v: 1.05 });
  const col = eckig ? STONE : IRON;
  b.F.torus(0, y + 0.16, 0, 0.53, 0.14, col);
  b.F.ball(0, y + 0.16, 0, 0.37, col, { sy: 0.55 });
  b.F.rod([0.51, y, 0], [0.72, y + 0.52, 0.29], 0.142, col);
  figur(b, 'tierkopf', 0.67, y + 0.39, 0.31, -0.74, 0.52, eckig ? 'stein' : 'dunkel');
  figureAt(b, 0, y + 0.31, 0, 0, 1.65);
  return [eckig ? 0.78 : 0.61, y + 2.62];
}
function originale(b) {
  becken(b, 2.41, 0.52, 0);
  sockel(b, 0, 0, 1.04, 0.68);
  figureAt(b, 0, 1.04, 0, 0, 1.64);
  kreis(5, 1.32, (x, z, a, i) => {
    sockel(b, x, z, 0.71, 0.42);
    figur(b, ['marktfrau', 'hutmann', 'sitzend', 'bauer', 'grazie'][i], x, 0.71, z, a, 1.14);
    spout(b, a + PI / 5, 0.41, 0.92, 0.52);
  }, PI / 5);
  return [0.52, 2.86];
}

export const GRUPPEN = {
  zeche, bodel, pfeifer, enten, greif, liesel, gaense, kugel, schwan, reiher, rubens, narren, maegde, mutter, georg, originale,
};
