// Vom offenen Quellaustritt bis zum geschlossenen Förderbrunnen.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, duese, bogenduese, schale } from './brunnen-bauteile.js';
import { trog, ueberlauf, VOLL } from './brunnen-quellen.js';

const { PI } = Math;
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
  const blau = PAL.signBlue;
  F.rbox(0, 0.1, 0, 2.23, 0.17, 1.76, 0.046, STONE);
  // Die gekippte Haube bleibt geöffnet, so sind Rohrbogen und Manometer sichtbar.
  b.xf([0, 0.27, -0.88], [-1.17, 0, 0], 1, () => {
    F.box(0, 0, 0.85, 2.23, 0.97, 1.71, PAL.birch);
    for (let j = 0; j < 11; j++) F.box(0, 0.97, 0.082 + j * 0.154, 2.22, 0.053, 0.148, 0x1e658c);
    for (const k of paar) F.box(1.09 * k, -0.01, 0.85, 0.061, 1.05, 1.76, PAL.steel);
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
function handpumpe(b) {
  const { F } = b;
  const farbe = PAL.conifer[1];
  trog(b, 0, 0.52, 2.87, 1.46, 0.57);
  const x = -0.89;
  F.lathe(x, 0, -0.47, [[0.38, 0.09], [0.38, 0.41], [0.24, 0.55], [0.19, 2.09], [0.33, 2.31], [0.33, 2.46], [0.06, 2.61]], farbe);
  for (const y of [0.59, 1.39, 2.21]) F.torus(x, y, -0.47, y > 2 ? 0.28 : 0.23, 0.024, CITY.gold);
  figureAt(b, x, 0.76, -0.47, PI, 1.72);
  b.at(x, 0, -0.47, 0.61, () => spout(b, 0, 0.16, 1.29, 0.57, { len: 0.52, v: 0.79, col: farbe }));
  return [0.57, 2.63, true];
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
// Grindelwald: ein Trinkbrunnen aus Edelstahl vor der Silhouette eines Bergs mit Schnee.
function schluck(b) {
  const { F } = b;
  F.cyl(0, 0.09, 0, 0.63, 0.52, 0.17, PAL.steel);
  F.cyl(0, 0.26, 0, 0.31, 0.23, 0.77, PAL.steel);
  // Aus der kleinen Schale läuft es rundum in ein Becken am Boden
  becken(b, 1.24, 0.42);
  const y = schale(b, 0.92, 0.78, 0.42, 9, PAL.steel);
  F.extrude([[-0.86, 0.1], [0.63, 0.1], [0.09, 2.18]], -0.92, -0.61, PAL.steel);
  F.extrude([[-0.17, 1.65], [-0.02, 1.76], [0.17, 1.58], [0.09, 2.21]], -0.94, -0.57, CITY.ivory);
  figureAt(b, 0, 1.68, -0.61, 0, 0.21);
  bogen(b, [0, 1.68, -0.025], [0, -0.05, 0.66], y, 0.04);
  return [y, 2.21, true];
}

function doppelwerk(b) {
  const { F } = b;
  for (const k of paar) {
    const x = k * 0.94;
    F.cyl(x, 0.1, 0, 0.74, 0.74, 0.46, STONE);
    F.cyl(x, 0.56, 0, 0.81, 0.81, 0.12, PAL.steel);
    kreis(10, 0.63, (dx, dz) => F.cyl(x + dx, 0.67, dz, 0.049, 0.049, 0.08, IRON, { seg: 6 }));
    F.cyl(x, 0.68, 0, 0.16, 0.16, 0.64, PAL.marine);
    F.cyl(x, 1.22, 0, 0.23, 0.23, 0.11, IRON);
    F.rod([x, 1.31, 0], [0.66 * k, 1.66, 0], 0.16, PAL.marine);
    F.ball(0.66 * k, 1.66, 0, 0.16, PAL.marine);
    figureAt(b, x, 1.14, 0.19, 0, 0.49);
  }
  F.rod([-0.67, 1.66, 0], [0.67, 1.66, 0], 0.16, PAL.marine);
  F.rod([-0.14, 1.66, 0], [0.14, 1.66, 0], 0.24, PAL.steel, { caps: true });
  // Aus der Muffe zwischen den beiden Rohren kommt das Wasser nach vorn in einen Trog
  F.rod([0, 1.66, 0.08], [0, 1.58, 0.46], 0.12, PAL.marine, { caps: true });
  trog(b, 0, 1.22, 2.1, 1.02, 0.56, PAL.steel, VOLL);
  ueberlauf(b, 0, 0.59, 1.73, 1.3);
  bogen(b, [0, 1.55, 0.5], [0, -0.1, 1.35], 0.56, 0.088);
  return [0.56, 1.91];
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
// Vom alten Backhaus floss das Wasser über den Viehtrog und den Waschtrog in den Brandweiher.
function backes(b) {
  const { F } = b;
  trog(b, -1.35, 0, 2.67, 1.25, 0.95);
  trog(b, 1.31, 0, 2.61, 1.12, 0.57);
  F.rbox(-2.51, 0.12, 0, 0.44, 1.84, 0.52, 0.035, STONE, { k: 0.79 });
  F.box(-2.51, 1.96, 0, 0.55, 0.11, 0.63, STONE);
  figureAt(b, -2.29, 1.65, 0, PI / 2, 0.2);
  bogen(b, [-1.73, 1.65, 0], [1.01, -0.07, 0], 0.95);
  F.rod([-0.19, 0.93, 0], [0.28, 0.93, 0], 0.094, IRON);
  bogen(b, [0.28, 0.93, 0], [1.02, 0, 0], 0.57);
  // Ein Eimer am Viehtrog und der Rübenkorb am niedrigen Ende.
  F.cyl(-1.41, 1.06, -0.54, 0.16, 0.21, 0.32, CITY.wood);
  F.torus(-1.41, 1.35, -0.54, 0.2, 0.02, IRON);
  F.cyl(2.07, 0.11, 1.02, 0.32, 0.42, 0.44, CITY.wood);
  for (const y of [0.17, 0.46]) F.torus(2.07, y, 1.02, 0.31 + y * 0.21, 0.023, IRON);
  for (let i = -1; i <= 1; i++) {
    const x = 2.07 + 0.21 * i;
    const z = i ? 0.94 : 1.16;
    F.ball(x, 0.58, z, 0.14, 0xe7a342, { sy: 1.48 });
    F.rod([x, 0.72, z], [x + 0.14 * i, 0.93, z], 0.049, CITY.leaf, { r1: 0.087 });
  }
  return [0.95, 2.07, true];
}

function lokka(b) {
  const { F } = b;
  const holz = CITY.woodDark;
  const hell = CITY.wood;
  for (const k of paar) for (let j = 0; j < 4; j++) {
    const y = 0.21 + j * 0.196;
    F.rod([-1.26, y, k * 0.73], [0.68, y, k * 0.73], 0.107, holz, { seg: 8, caps: true });
    F.rod([k * 0.81 - 0.29, y + 0.063, -0.91], [k * 0.81 - 0.29, y + 0.063, 0.91], 0.105, holz, { seg: 8, caps: true });
  }
  b.W.poolRect(-0.29, 0.34, 0, 1.49, 1.33, SURF);
  for (let i = -4; i <= 4; i++) {
    const x = -0.29 + 0.206 * i;
    const offen = Math.abs(i) < 3;
    for (const k of paar) F.box(x, 0.96, k * (offen ? 0.63 : 0.441), 0.203, 0.089, offen ? 0.51 : 0.882, hell, { k: 0.96 + 0.03 * (i % 3) });
  }
  F.rod([-1.36, 0.11, 0], [-1.36, 3.03, 0], 0.123, holz, { r1: 0.094 });
  F.rod([-2.03, 2.26, 0], [-0.038, 3.96, 0], 0.113, hell, { r1: 0.067, caps: true });
  F.rod([-1.36, 2.83, -0.17], [-1.36, 2.83, 0.17], 0.071, IRON);
  F.rod([-0.16, 1.52, 0], [-0.16, 3.86, 0], 0.039, holz);
  figureAt(b, -0.16, 0.75, 0, 0, 0.78);
  b.xf([0.38, 1, 0.85], [0.63, 0, 0], 1, () => {
    for (const k of paar) F.box(k * 0.158, -0.073, 0.69, 0.31, 0.086, 1.38, hell);
    for (let i = 1; i < 5; i++) F.box(0, 0.012, i * 0.27, 0.62, 0.044, 0.068, holz);
  });
  for (const x of [0.47, 1.63]) F.cyl(x, 0.1, -0.42, 0.117, 0.111, 1.25 - x * 0.11, holz);
  b.xf([0.29, 1.31, -0.42], [0, 0, -0.11], 1, () => {
    F.box(0.75, 0, 0, 1.5, 0.088, 0.37, holz);
    for (const k of paar) F.box(0.75, 0.08, k * 0.149, 1.51, 0.17, 0.08, hell);
    b.W.poolRect(0.76, 0.15, 0, 1.5, 0.24, SURF, { rings: 0 });
  });
  // am Ende der Rinne fällt das Wasser in einen Bottich
  bogen(b, [1.79, 1.26, -0.42], [0.3, 0, 0], 0.42, 0.05);
  F.lathe(1.93, 0, -0.42, [[0.31, 0.09], [0.36, 0.5], [0.31, 0.5], [0.3, 0.36]], hell, { seg: 14, top: false, ks: [0.8, 1, 1.05, 0.7] });
  for (const y of [0.18, 0.4]) F.torus(1.93, y, -0.42, 0.315 + y * 0.12, 0.018, IRON);
  b.W.pool(1.93, 0.42, -0.42, 0.31, SURF, { seg: 14, hit: 0.1 });
  return [0.34, 4.03, true];
}

export const WASSERSTELLEN = {
  backes, lokka,
  dalles, foerder, handpumpe, paarfontaenen, schluck, doppelwerk, waldpumpe, flut,
};
