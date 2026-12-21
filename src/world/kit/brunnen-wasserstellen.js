// Vom offenen Quellaustritt bis zum geschlossenen Förderbrunnen.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, duese, bogenduese, schale } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';

const { PI, cos } = Math;
const paar = [-1, 1];

function dalles(b) {
  const { F } = b;
  becken(b, 2.67, 0.21, 0, 0.78);
  for (const [x, z, h] of [[-1.86, 0, 0.51], [-0.74, -1.11, 0.64], [0.26, -0.96, 0.32], [1.01, 1.15, 0.49]]) {
    figureAt(b, x, 0.17, z, x, h);
  }
  F.rbox(1.71, 0.14, 0, 0.46, 1.94, 0.51, 0.058, STONE);
  F.ball(1.71, 2.08, 0, 0.231, STONE, { sz: 1.09 });
  trog(b, 1.04, 0, 1.08, 0.74, 0.87);
  b.at(1.66, 0, 0, 0, () => spout(b, -PI / 2, 0.12, 1.61, 0.87, { len: 0.34, v: 0.69 }));
  bogen(b, [0.51, 0.91, 0], [-0.83, 0, 0], 0.21);
  return [0.21, 2.32, true];
}
function foerder(b) {
  const { F } = b;
  const blau = 0x1268bc;
  F.rbox(0, 0.1, 0, 2.23, 0.17, 1.76, 0.046, STONE);
  // Die gekippte Haube bleibt geöffnet, so sind Rohrbogen und Manometer sichtbar.
  b.xf([0, 0.27, -0.88], [-1.17, 0, 0], 1, () => {
    F.box(0, 0, 0.85, 2.23, 0.97, 1.71, 0xf2e5cf);
    for (let j = 0; j < 11; j++) F.box(0, 0.97, 0.082 + j * 0.154, 2.22, 0.053, 0.148, 0x1e658c);
    for (const k of paar) F.box(1.09 * k, 0, 0.85, 0.061, 1.04, 1.76, PAL.steel);
  });
  for (const k of paar) {
    const x = k * 0.64;
    F.cyl(x, 0.27, 0.22, 0.33, 0.33, 0.39, PAL.steel);
    F.cyl(x, 0.66, 0.22, 0.14, 0.14, 0.47, blau);
    for (const y of [0.64, 0.99]) F.cyl(x, y, 0.22, 0.22, 0.22, 0.058, IRON);
    F.rod([x, 1.12, 0.22], [x * 0.73, 1.29, 0.22], 0.139, blau);
    F.ball(x, 1.11, 0.22, 0.14, blau);
  }
  F.rod([-0.5, 1.29, 0.22], [0.5, 1.29, 0.22], 0.14, blau);
  F.rod([-0.19, 1.29, 0.22], [0.19, 1.29, 0.22], 0.19, PAL.steel);
  figureAt(b, 0, 1.32, 0.39, 0, 0.41);
  return [0, 2.33, true];
}
function parkquelle(b) {
  const { F } = b;
  becken(b, 2.07, 0.29, 0, 0.69);
  figureAt(b, 0, 0.27, -0.64, 0.63, 1.37);
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.42;
    const z = -0.97 + 0.19 * cos(j);
    F.ball(x, 0.39, z, 0.47, j % 3 ? STONE : CITY.leaf, { ws: 7, hs: 4, sy: 0.73 });
    if (Math.abs(j) > 1) F.rod([x, 0.51, z], [x * 1.09, 1.29 + x * 0.14, z], 0.093, CITY.leaf, { r1: 0.014 });
  }
  bogen(b, [0, 0.67, 0.04], [0, 0.16, 1.21], 0.29, 0.054);
  return [0.29, 1.74, true];
}
function handpumpe(b, { eisen }) {
  const { F } = b;
  const farbe = eisen ? 0x363f46 : 0x436452;
  if (eisen) b.at(0, 0, 0.38, 0, () => becken(b, 0.91, 0.57, 8));
  else trog(b, 0, 0.52, 2.87, 1.46, 0.57);
  const x = eisen ? 0 : -0.89;
  F.lathe(x, 0, -0.47, [[0.38, 0.09], [0.38, 0.41], [0.24, 0.55], [0.19, 2.09], [0.33, 2.31], [0.33, 2.46], [0.06, 2.61]], farbe);
  for (const y of [0.59, 1.39, 2.21]) F.torus(x, y, -0.47, y > 2 ? 0.28 : 0.23, 0.024, CITY.gold);
  figureAt(b, x, 0.76, -0.47, eisen ? 0 : PI, 1.72);
  b.at(x, 0, -0.47, eisen ? 0 : 0.61, () => spout(b, 0, 0.16, 1.29, 0.57, { len: 0.52, v: 0.79, col: farbe }));
  return [0.57, 2.63, true];
}
function hundebad(b) {
  becken(b, 1.98, 0.33, 0, 0.71);
  figureAt(b, -0.53, 0.21, 0, 0.76, 1.21);
  b.F.cyl(1.44, 0.15, 0, 0.21, 0.17, 1.07, IRON);
  b.F.ball(1.44, 1.22, 0, 0.18, IRON);
  b.at(1.44, 0, 0, 0, () => spout(b, -PI / 2, 0.14, 0.97, 0.33, { v: 0.93, len: 0.21 }));
  return [0.33, 1.43, true];
}
function paarfontaenen(b, o, rnd) {
  for (const k of paar) b.at(k * 3.39, 0, 0, 0, () => {
    const r = k < 0 ? 2.85 : 3;
    becken(b, r, 0.38);
    figureAt(b, 0, 0.38, 0, 0, 0.16);
    duese(b, 0, 0, 0.38, r * 1.46, rnd, 0.11);
    kreis(11, r * 0.76, (x, z) => bogenduese(b, x, z, 0.38, [-0.63 * x, 5.86, -0.63 * z]));
  });
  return [0.38, 4.99];
}
function tanzwasser(b, o, rnd) {
  becken(b, 3.47, 0.41, 0, 0.69);
  for (let j = -6; j <= 6; j++) {
    const x = j * 0.41;
    const farbe = [0x2587fc, 0xff61ab, 0x20d3c7][Math.abs(j) % 3];
    b.F.torus(x, 0.46, 0.73, 0.146, 0.044, farbe);
    figureAt(b, x, 0.4, 0.73, 0, 0.059);
    duese(b, x, 0.73, 0.41, 0.81 + 0.46 * cos(x * 3), rnd);
    bogenduese(b, x * 0.73, -0.69, 0.41, [x * 0.22, 8.67 - Math.abs(x), 0.14]);
  }
  return [0.41, 4.49, true];
}
function schluck(b, { typus }) {
  const { F } = b;
  const berg = typus === 'berg';
  const rad = typus === 'rad';
  const farbe = berg ? PAL.steel : STONE;
  F.cyl(0, 0.09, 0, 0.63, 0.52, 0.17, farbe);
  F.cyl(0, 0.26, 0, 0.31, 0.23, 0.77, farbe);
  const y = schale(b, 0.92, 0.78, 0.13, 0, PAL.steel);
  if (berg) {
    F.extrude([[-0.86, 0.1], [0.63, 0.1], [0.09, 2.18]], -0.92, -0.61, PAL.steel);
    F.extrude([[-0.17, 1.65], [-0.02, 1.76], [0.17, 1.58], [0.09, 2.21]], -0.94, -0.57, 0xfffdf7);
  }
  if (rad) {
    F.box(0, 0.12, -0.68, 0.26, 1.76, 0.31, STONE);
    b.xf([0.75, 0.81, -0.68], [PI / 2, 0, 0], 1, () => {
      F.torus(0, 0, 0, 0.71, 0.072, IRON);
      kreis(12, 0.69, (x, z) => F.rod([0, 0, 0], [x, 0, z], 0.021, CITY.gold));
    });
  }
  if (berg || rad) {
    figureAt(b, 0, 1.68, -0.61, 0, 0.21);
    bogen(b, [0, 1.68, -0.025], [0, -0.19, 0.64], y, 0.023);
  } else {
    F.cyl(0, y - 0.11, -0.47, 0.09, 0.081, 0.32, IRON);
    figureAt(b, 0, y + 0.19, -0.47, 0, 0.085);
    bogen(b, [0, y + 0.21, -0.24], [0, 2.19, 1.14], y, 0.022);
  }
  return [y, berg ? 2.21 : 1.89, true];
}
function alp(b) {
  const { F } = b;
  kreis(24, 1.58, (x, z, a, i) => b.at(x, 0, z, a, () => F.rbox(0, 0.12, 0, 0.419, 0.86, 0.16, 0.02, i % 2 ? CITY.wood : 0x93542c)));
  for (const y of [0.32, 0.79]) F.torus(0, y, 0, 1.67, 0.041, 0x393e3d);
  b.W.pool(0, 0.85, 0, 1.52, SURF);
  F.box(0, 0.09, -1.73, 0.41, 2.03, 0.46, CITY.wood);
  F.cyl(0, 2.12, -1.73, 0.41, 0.01, 0.32, CITY.wood, { seg: 4, a0: PI / 4 });
  figureAt(b, 0, 1.72, -1.55, 0, 0.27);
  bogen(b, [0, 1.72, -0.81], [0, -0.22, 1.07], 0.85);
  return [0.85, 2.44, true];
}

function doppelwerk(b) {
  const { F } = b;
  for (const k of paar) {
    const x = k * 0.94;
    F.cyl(x, 0.1, 0, 0.74, 0.74, 0.46, STONE);
    F.cyl(x, 0.56, 0, 0.81, 0.81, 0.12, PAL.steel);
    kreis(10, 0.63, (dx, dz) => F.cyl(x + dx, 0.67, dz, 0.049, 0.049, 0.08, IRON, { seg: 6 }));
    F.cyl(x, 0.68, 0, 0.16, 0.16, 0.64, 0x235786);
    F.cyl(x, 1.22, 0, 0.23, 0.23, 0.11, IRON);
    F.rod([x, 1.31, 0], [0.66 * k, 1.66, 0], 0.16, 0x235786);
    F.ball(0.66 * k, 1.66, 0, 0.16, 0x235786);
    figureAt(b, x, 1.14, 0.19, 0, 0.49);
  }
  F.rod([-0.67, 1.66, 0], [0.67, 1.66, 0], 0.16, 0x235786);
  F.rod([-0.14, 1.66, 0], [0.14, 1.66, 0], 0.24, PAL.steel);
  return [0, 1.91];
}
function waldpumpe(b) {
  const { F } = b;
  trog(b, 0, 0.34, 3.47, 1.06, 0.68, CITY.wood);
  for (const k of paar) F.rod([k * 1.71, 0.51, 0.34], [k * 1.84, 0.51, 0.34], 0.54, CITY.wood, { seg: 12, caps: true });
  F.cyl(-1.06, 0.12, -0.44, 0.21, 0.13, 2.21, IRON);
  F.ball(-1.06, 2.36, -0.44, 0.186, IRON);
  figureAt(b, -1.06, 0.88, -0.44, PI, 1.51);
  b.at(-1.06, 0, -0.44, 0.38, () => spout(b, 0, 0.13, 1.51, 0.68, { len: 0.41, v: 0.85 }));
  return [0.68, 2.56, true];
}
function flut(b, o, rnd) {
  trog(b, 0, 0.91, 5.13, 1.71, 0.38);
  trog(b, 0, -0.91, 5.13, 1.71, 1.27);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.47;
    bogen(b, [x, 1.37, -0.08], [0, 0.33, 1.23], 0.38, 0.049);
    figureAt(b, x, 1.26, -0.87, 0, 0.071);
    duese(b, x, -0.87, 1.27, 1.03 + 0.57 * Math.sin(x * 2), rnd);
  }
  for (const k of paar) for (let j = 0; j < 3; j++) b.F.box(k * 2.78, 0.11, 0.69 - j * 0.49, 0.43, 0.39 * (j + 1), 0.49, STONE);
  return [0.38, 3.08, true];
}
export const WASSERSTELLEN = {
  dalles, foerder, parkquelle, hundebad, handpumpe, paarfontaenen, tanzwasser, schluck, alp, doppelwerk, waldpumpe, flut,
};
