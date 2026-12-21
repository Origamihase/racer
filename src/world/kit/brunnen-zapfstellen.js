// Kleine Zapfstellen. Wo nur der Ort belegt ist, erzählen die Details im Spiel von seiner Nutzung.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';

const { PI, sin } = Math;
const { wood, gold } = CITY;
const { steel } = PAL;
const seiten = [-1, 1];

// Das Rohr reicht 42 cm über den Ansatz hinaus. Das Wasser beginnt an seiner Mündung.
function hahn(b, x, y, z, wy) {
  figureAt(b, x, y, z, 0, 0.15);
  b.F.cyl(x, y, z + 0.21, 0.038, 0.031, 0.17, steel);
  b.F.rod([x - 0.116, y + 0.17, z + 0.21], [x + 0.116, y + 0.17, z + 0.21], 0.041, gold);
  bogen(b, [x, y, z + 0.42], [0, -0.07, 0.67], wy);
}

function festival(b) {
  const { F } = b;
  trog(b, 0, 0.34, 3.09, 1.33, 0.62, wood);
  for (const k of seiten) {
    F.box(k * 1.12, 0.09, -0.47, 0.14, 2.34, 0.17, wood);
    hahn(b, k * 0.71, 1.39, -0.32, 0.62);
    for (let i = 0; i < 4; i++) F.box(k * 1.38, 0.21 + 0.129 * i, 0.34, 0.078, 0.084, 1.38, IRON);
  }
  F.box(0, 1.28, -0.43, 2.24, 0.23, 0.21, wood);
  F.rbox(0, 1.84, -0.41, 2.82, 0.91, 0.18, 0.068, PAL.patina);
  for (let i = -2; i <= 2; i++) F.box(0, 2.26 + 0.112 * i, -0.312, 2.47, 0.014, 0.018, CITY.copper);
  for (const [x, y] of [[-0.87, 2.05], [-0.46, 2.16], [0.18, 2.28], [0.74, 2.17]]) {
    F.ball(x, y, -0.27, 0.079, PAL.brass, { sx: 1.51, sz: 0.62 });
    F.box(x + 0.091, y, -0.266, 0.036, 0.367, 0.037, PAL.brass);
  }
  F.box(-0.57, 2.41, -0.266, 0.45, 0.076, 0.039, PAL.brass);
  return [0.62, 2.75, true];
}

function ferjekai(b) {
  const { F } = b;
  for (let i = 0; i < 10; i++) F.box(0, 0.12 + 0.264 * i, -0.76, 3.34, 0.257, 0.31, PAL.rust, { k: 0.84 + 0.027 * i });
  for (const k of seiten) {
    F.box(k * 1.58, 0.11, -0.55, 0.16, 2.65, 0.143, PAL.birch);
    F.rod([0, 3.26, -0.74], [k * 1.94, 2.76, -0.74], 0.16, CITY.ink, { seg: 4 });
  }
  F.extrude([[-1.67, 2.74], [0, 3.24], [1.67, 2.74]], -0.925, -0.61, PAL.rust);
  F.rbox(-0.51, 2.06, -0.56, 0.59, 0.46, 0.12, 0.031, PAL.birch);
  for (let j = 0; j < 5; j++) F.box(-0.51, 2.12 + 0.077 * j, -0.49, 0.41, 0.032, 0.042, IRON);
  trog(b, -0.54, 0.27, 1.44, 1.51, 0.42, steel);
  F.rod([-0.54, 1.37, -0.66], [-0.54, 1.37, -0.31], 0.167, steel);
  F.rod([-0.54, 1.37, -0.41], [-0.54, 1.37, -0.29], 0.214, IRON);
  hahn(b, -0.54, 1.37, -0.31, 0.42);
  F.rod([0.71, 1.93, -0.71], [0.71, 1.93, -0.046], 0.078, steel);
  b.xf([0.71, 1.44, -0.37], [PI / 2, 0, 0], 1, () => {
    for (let j = 0; j < 3; j++) F.torus(0, j * 0.091, 0, 0.396, 0.051, PAL.gold);
  });
  F.rod([1.107, 1.46, -0.19], [1.107, 0.53, -0.19], 0.052, PAL.gold);
  F.cyl(1.107, 0.42, -0.19, 0.077, 0.077, 0.174, IRON);
  return [0.42, 3.42, true];
}

function regenklappe(b) {
  const { F } = b;
  F.box(0, 0.09, -0.63, 3.02, 2.84, 0.37, PAL.marine);
  F.box(0, 2.86, -0.54, 3.09, 0.13, 0.61, PAL.birch);
  F.rbox(0.39, 1.02, -0.41, 1.87, 1.65, 0.16, 0.046, CITY.ivory, { k: 0.86 });
  F.box(0.39, 1.11, -0.31, 1.72, 1.47, 0.061, 0x5886a0);
  // Ein kleines Segelschiff im Schaufenster. Die Klappe lenkt den Regen nach vorn.
  F.extrude([[-0.22, 1.41], [0, 1.21], [0.88, 1.21], [1.03, 1.41]], -0.27, -0.22, PAL.rust);
  F.extrude([[0.39, 1.51], [0.39, 2.41], [-0.18, 1.51]], -0.27, -0.22, PAL.chalk);
  F.extrude([[0.46, 1.51], [0.46, 2.19], [1, 1.51]], -0.27, -0.22, PAL.brass);
  F.cyl(-0.98, 0.09, -0.31, 0.126, 0.126, 3.08, steel);
  for (const y of [0.35, 1.29, 1.73, 2.6]) F.cyl(-0.98, y, -0.31, 0.15, 0.15, 0.064, IRON);
  F.rod([-0.98, 1.58, -0.31], [-0.98, 1.48, 0.09], 0.132, steel);
  F.ball(-0.98, 1.51, 0.12, 0.14, IRON, { sy: 0.37 });
  F.cyl(-0.98, 0.09, 0.61, 0.701, 0.701, 0.13, STONE);
  figureAt(b, -0.98, 0.21, 0.61, 0, 0.099);
  b.W.pool(-0.98, 0.318, 0.61, 0.57, SURF);
  bogen(b, [-0.98, 1.524, 0.269], [0, -0.21, 0.78], 0.318, 0.032);
  return [0.318, 3.17, true];
}

function zeltplatz(b) {
  const { F } = b;
  trog(b, -0.61, 0.64, 1.42, 1.21, 0.48, wood);
  F.box(-0.61, 0.1, -0.13, 0.23, 1.53, 0.23, wood);
  hahn(b, -0.61, 1.23, -0.052, 0.48);
  F.extrude([[-0.23, 0.11], [0.73, 1.62], [1.69, 0.11]], -1.32, 0.06, PAL.gold);
  F.extrude([[0.21, 0.11], [0.73, 1.24], [1.25, 0.11]], 0.067, 0.081, PAL.petrol);
  for (const k of seiten) {
    F.rod([0.73, 1.62, 0.09], [0.73 + k * 0.96, 0.12, 0.09], 0.049, PAL.orange);
    const x = 0.73 + k * 1.37;
    F.rod([0.73, 1.62, -0.32], [x, 0.15, -0.74], 0.016, PAL.chalk);
    F.cyl(x, 0.11, -0.74, 0.041, 0.033, 0.204, IRON);
  }
  return [0.48, 1.69, true];
}

function volksloh(b) {
  const { F } = b;
  const blau = PAL.signBlue;
  F.rbox(0, 0.09, -0.28, 0.78, 1.81, 0.54, 0.052, PAL.birch);
  F.rbox(0, 1.84, -0.28, 0.84, 0.19, 0.58, 0.055, blau);
  F.box(0, 0.77, -0.002, 0.54, 0.82, 0.036, blau);
  F.rod([0, 1.01, 0], [0, 1.01, 0.31], 0.064, steel);
  F.cyl(0, 0.88, 0.31, 0.064, 0.064, 0.19, steel);
  F.ball(0, 1.37, 0.037, 0.098, 0xe9f9ff, { sz: 0.43 });
  F.cyl(0, 1.41, 0.037, 0.093, 0.006, 0.12, 0xe9f9ff);
  trog(b, 0, 0.51, 1.02, 0.92, 0.32, steel);
  bogen(b, [0, 0.89, 0.31], [0, -0.32, 0], 0.32);
  for (const k of seiten) {
    F.cyl(k * 1.06, 0.1, -0.14, 0.34, 0.43, 0.36, STONE, { seg: 8 });
    figureAt(b, k * 1.06, 0.43, -0.14, -k * 0.4, 0.65);
  }
  return [0.32, 2.03, true];
}

function koeckern(b) {
  const { F } = b;
  F.rbox(0, 0.1, 0.01, 1.16, 0.32, 3.04, 0.059, PAL.darkMetal);
  for (let j = -3; j <= 3; j++) F.box(0, 0.42, 0.415 * j, 0.051, 0.012, 0.248, PAL.chalk);
  for (const k of seiten) {
    const x = k * 1.11;
    F.box(k * 0.49, 0.42, 0.01, 0.038, 0.012, 2.92, PAL.chalk);
    F.rbox(x, 0.1, -0.72, 0.391, 1.61, 0.42, 0.082, PAL.signBlue);
    F.rbox(x, 1.67, -0.72, 0.43, 0.081, 0.46, 0.022, steel);
    // Zwei weiße Fahrstreifen und die Brücke wie auf einem Autobahnschild.
    for (const l of seiten) F.rod([x + l * 0.09, 1.29, -0.497], [x + l * 0.05, 1.59, -0.497], 0.021, PAL.chalk);
    F.box(x, 1.46, -0.491, 0.32, 0.047, 0.031, PAL.chalk);
    trog(b, x, 0.21, 1.03, 1.36, 0.55, steel);
    hahn(b, x, 1.08, -0.54, 0.55);
  }
  return [0.55, 1.76, true];
}

function hafen(b) {
  const { F } = b;
  becken(b, 2.18, 0.48, 8);
  F.cyl(0, 0.1, -0.62, 0.66, 0.57, 0.74, STONE, { seg: 8 });
  figureAt(b, 0, 0.79, -0.62, 0, 2.73);
  for (const k of seiten) {
    const x = k * 1.21;
    F.lathe(x, 0, 0, [[0.38, 0.31], [0.35, 0.68], [0.24, 0.71], [0.24, 1.36], [0.35, 1.41], [0.34, 1.51]], IRON);
    for (let j = 0; j < 3; j++) F.torus(x, 0.79 + j * 0.091, 0, 0.287, 0.046, 0xd9b473);
    b.at(x, 0, 0, 0, () => spout(b, -k * 0.41, 0.18, 1.19, 0.48, { len: 0.31, v: 1.41 }));
  }
  return [0.48, 3.14, true];
}

function latitude(b) {
  const { F } = b;
  becken(b, 1.93, 0.47, 0, 0.77);
  F.lathe(0, 0, -0.48, [[0.68, 0.19], [0.63, 0.59], [0.39, 0.71], [0.39, 1.55], [0.54, 1.62], [0.54, 1.74]], STONE);
  figureAt(b, 0, 1.74, -0.48, 0, 2.71);
  // Der 45. Breitengrad liegt auf der Kugel bei y = r sin(45°).
  const r = 2.71 * 0.8;
  F.torus(0, 1.74 + (0.56 + 0.36 * Math.SQRT1_2) * r, -0.48, 0.36 * Math.SQRT1_2 * r, 0.037, gold);
  kreis(8, 0.39, (x, z) => F.cyl(x, 0.67, z - 0.48, 0.046, 0.046, 0.93, gold), PI / 8);
  b.at(0, 0, -0.48, 0, () => spout(b, 0, 0.35, 1.27, 0.47, { len: 0.48, v: 1.16 }));
  return [0.47, 3.82, true];
}

function sauerbrunnen(b) {
  const { F } = b;
  trog(b, -0.41, 0.41, 2.04, 1.32, 0.67);
  F.rbox(-0.41, 0.09, -0.49, 0.72, 1.83, 0.56, 0.071, STONE);
  F.cyl(-0.41, 1.92, -0.49, 0.51, 0.29, 0.18, STONE, { seg: 4, a0: PI / 4 });
  F.ball(-0.41, 2.21, -0.49, 0.17, gold);
  hahn(b, -0.41, 1.46, -0.24, 0.67);
  b.at(1.23, 0.12, 0.06, -0.29, () => {
    F.box(0, 0, 0, 0.97, 0.096, 0.703, wood);
    for (const k of seiten) {
      for (let i = 0; i < 2; i++) {
        F.box(0, 0.08 + i * 0.19, k * 0.337, 0.97, 0.17, 0.064, wood);
        F.box(k * 0.445, 0.08 + i * 0.19, 0, 0.063, 0.17, 0.617, wood);
      }
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.268;
        const z = k * 0.143;
        F.lathe(x, 0, z, [[0.107, 0.09], [0.107, 0.53], [0.042, 0.62], [0.042, 0.78]], PAL.conifer[1], { seg: 10 });
        F.cyl(x, 0.77, z, 0.057, 0.057, 0.041, CITY.sand);
      }
    }
  });
  return [0.67, 2.38, true];
}

function feldpumpe(b) {
  const { F } = b;
  const gruen = PAL.fir;
  trog(b, 0, 0.57, 1.78, 1.39, 0.54, wood);
  F.lathe(0, 0, -0.46, [[0.37, 0.09], [0.37, 0.38], [0.19, 0.47], [0.16, 1.96], [0.23, 2.13], [0.19, 2.29], [0.06, 2.42]], gruen);
  figureAt(b, 0.13, 0.93, -0.46, 0, 1.29);
  b.at(0, 0, -0.46, 0, () => spout(b, 0, 0.08, 1.41, 0.54, { len: 0.54, v: 0.72 }));
  for (const k of seiten) {
    const x = k * 1.72;
    F.rbox(x, 0.1, -0.11, 0.72, 0.21, 2.41, 0.06, wood);
    F.box(x, 0.31, -0.11, 0.61, 0.038, 2.28, PAL.walnut);
    for (let j = -2; j <= 2; j++) {
      const z = j * 0.45 - 0.11;
      F.ball(x, 0.35, z, 0.13, k < 0 ? CITY.falu : PAL.orange, { sy: 0.77 });
      kreis(5, 0.13, (dx, dz, a) => F.rod([x, 0.41, z], [x + dx, 0.61 + 0.092 * sin(a + j), z + dz], 0.039, CITY.leaf, { r1: 0.067 }));
    }
  }
  F.cyl(-1.06, 0.11, 1.31, 0.21, 0.22, 0.45, steel);
  F.rod([-1.01, 0.21, 1.31], [-0.49, 0.65, 1.31], 0.089, steel, { r1: 0.043 });
  b.xf([-1.06, 0.52, 1.31], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.18, 0.028, steel));
  return [0.54, 2.42, true];
}

export const ZAPFSTELLEN = { festival, ferjekai, regenklappe, zeltplatz, volksloh, koeckern, hafen, latitude, sauerbrunnen, feldpumpe };
