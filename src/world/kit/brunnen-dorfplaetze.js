// Vom Osterbrunnen bis zum Quellsteg. Die Fotobelege stehen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt } from './brunnen-formen.js';
import { kreis, bogen, duese } from './brunnen-bauteile.js';
import { trog, auslauf } from './brunnen-quellen.js';
import { spruce } from './parts.js';
import { krone } from './blumen.js';

const { PI, sin, cos } = Math;
const { wood, leaf } = CITY;
const seiten = [-1, 1];

// Versetzte Fugen rund um einen Schacht. Die innere Wand bleibt im Schatten.
function mauer(b, r, h, farbe, n = 14) {
  const { F } = b;
  F.lathe(0, 0, 0, [[r, 0.1], [r, h], [r - 0.24, h], [r - 0.24, 0.12]], farbe, { ks: [0.52, 0.72, 0.89, 0.28] });
  const dh = (h - 0.1) / 5;
  for (let j = 0; j < 5; j++) kreis(n, r - 0.06, (x, z, a, i) => b.at(x, 0.1 + j * dh, z, a, () => {
    F.rbox(0, 0, 0, 2 * r * Math.tan(PI / n) - 0.02, dh - 0.009, 0.208, 0.021, farbe, { k: 0.94 + 0.11 * sin(i * 3.8 + j) });
  }), PI * j / n);
}

// krone: zu Ostern die bunte Krone auf dem weißen Ring
function auerswalde(b, { krone: geschmueckt }) {
  const { F } = b;
  mauer(b, 1.16, 1.43, CITY.ivory, 12);
  b.W.pool(0, 0.45, 0, 0.91, SURF);
  if (!geschmueckt) return [0.45, 1.43];
  figureAt(b, 0, 1.51, 0, 0, 1.77);
  kreis(36, 1.12, (x, z, a, i) => {
    F.ball(x, 1.48, z, 0.172, PAL.fir, { sy: 0.83, ws: 7, hs: 4 });
    F.ball(x * 1.13, 1.5, z * 1.13, 0.083, [PAL.gold, 0xe9effd, PAL.red, 0x79bcea][i % 4], { sy: 1.31, ws: 6, hs: 4 });
  });
  kreis(72, 1.27, (x, z, a, i) => {
    for (const y of [1.32, 1.12]) F.ball(x, y - 0.26 * Math.abs(sin(3 * a)), z, 0.072, i % 2 ? 0xf175b0 : 0xb52f74, { ws: 5, hs: 4 });
  });
  return [0.45, 3.36];
}

function dachstuhl(b) {
  const { F } = b;
  mauer(b, 1.27, 1.13, PAL.earth);
  b.W.pool(0, 0.31, 0, 1.01, SURF);
  F.box(0, 1.03, 0, 2.71, 0.14, 0.29, wood);
  F.box(0, 1.03, 0, 0.26, 0.15, 2.73, wood);
  F.box(0, 1.15, 0, 0.33, 1.66, 0.33, wood);
  kreis(4, 0, (x, z, a) => b.at(0, 0, 0, a, () => {
    F.rod([0, 1.91, 0], [0, 2.63, 1.12], 0.095, wood, { seg: 4, caps: 'end' });
    F.rod([0, 1.73, 0], [0, 1.2, 0.84], 0.119, wood, { seg: 4, caps: 'end' });
  }));
  for (let j = 0; j < 8; j++) {
    const r = 2.03 - 0.25 * j;
    F.cyl(0, 2.54 + 0.195 * j, 0, r, Math.max(0, r - 0.302), 0.22, PAL.darkMetal, { seg: 4, facet: true, a0: PI / 4, k: 0.93 + 0.035 * j, bottom: true });
  }
  for (const k of seiten) F.box(0, 2.51, k * 1.27, 2.74, 0.09, 0.116, wood);
  F.rod([0, 2.33, 0], [0.56, 2.33, 0.37], 0.063, IRON);
  figureAt(b, 0.55, 1.04, 0.37, 0, 1.34);
  auslauf(b, -0.3, 0.86, 1.24, { w: 1.36, farbe: PAL.earth });
  return [0.31, 4.12, true];
}

function clausplein(b, o, rnd) {
  // Bodendüsen in den Fugen. Die Sitzstufen laufen im Bogen am Platz entlang.
  const { F } = b;
  F.cyl(0, 0.09, 0, 2.42, 2.42, 0.061, CITY.sand);
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    if (i * i + j * j > 18) continue;
    F.box(i * 0.48, 0.09, j * 0.48, 0.474, 0.081, 0.474, CITY.brickYellow, { k: 0.96 + 0.062 * sin(7 * i + j) });
  }
  for (let i = -3; i <= 3; i++) b.at(0, 0, 0, PI + 0.32 * i, () => {
    for (let j = 0; j < 2; j++) F.box(0, 0.11, 1.94 + 0.34 * j, 0.63 + 0.11 * j, 0.23 + j * 0.24, 0.37, PAL.sidewalk);
  });
  b.W.pool(0, 0.176, 0, 1.74, SURF, { sz: 0.83 });
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const x = 0.96 * i;
    const z = 0.96 * j;
    figureAt(b, x, 0.157, z, 0, 0.067);
    duese(b, x, z, 0.17, 0.98 + 0.65 * cos(i * 2 + j * 3.1), rnd, 0.061);
  }
  return [0.17, 2.1, true];
}

function doernhagen(b) {
  const { F } = b;
  trog(b, 0, 0, 4.16, 3.62, 0.54);
  F.box(0, 0.39, 0, 3.83, 0.033, 3.28, 0x267dce);
  F.rod([-1.89, 0.66, -0.46], [1.89, 0.66, -0.46], 0.21, IRON, { seg: 6, caps: true });
  F.box(0, 0.61, -0.34, 3.38, 0.22, 0.92, IRON);
  figureAt(b, 0, 0.83, -0.44, 0, 2.84);
  for (const k of seiten) {
    F.rod([k * 1.32, 0.78, -0.26], [k * 1.76, 0.52, 0.12], 0.133, IRON);
    F.rod([k * 1.13, 0.72, 0], [k * 1.13, 0.72, 0.25], 0.071, PAL.steel);
    bogen(b, [k * 1.13, 0.72, 0.25], [0, 0.18, 1.47], 0.54);
  }
  return [0.54, 3.67, true];
}

// Felsrand aus einzeln gesetzten Steinen. Im Harz bleibt das Bachbett flach.
function ufer(b, r, tiefe, fels) {
  const { F } = b;
  F.cyl(0, 0.08, 0, r, r, 0.12, fels ? PAL.asphalt : PAL.timber, { sz: tiefe / r });
  b.W.pool(0, 0.26, 0, r, SURF, { sz: tiefe / r });
  kreis(22, 1, (x, z, a, i) => {
    const h = (fels ? 0.77 : 0.42) + 0.15 * sin(7 * a);
    F.ball(r * x, 0.21, z * tiefe, 0.353, !fels && i % 3 ? CITY.leaf : STONE, { ws: 7, hs: 5, sy: h, k: 0.87 + 0.14 * cos(i * 4) });
  });
}
function sinnesweg(b) {
  const { F } = b;
  ufer(b, 1.77, 1.19, true);
  for (const [x, z, h] of [[1.43, -0.41, 1.58], [1.32, 0.21, 1.29], [0.61, -1.02, 0.88], [-1.57, -0.61, 0.97]]) {
    figureAt(b, x, 0.13, z, x, h);
  }
  // Zwei ausgehöhlte Stämme. Nur aus der tieferen Rinne läuft Wasser.
  for (const k of seiten) {
    const x = k > 0 ? 0.01 : -0.19;
    const y = k > 0 ? 1.05 : 1.33;
    const z = k * 0.41 - 0.14;
    for (const s of [0, ...seiten]) {
      const r = s ? 0.058 : 0.091;
      const h = y + (s ? 0.081 : 0);
      const a = z + s * 0.114;
      F.rod([x, h, a], [0.78, h + 0.107, a - 0.11], r, s ? CITY.redStone : wood, { seg: 7, caps: true });
      F.rod([0.75, h + 0.107, a - 0.11], [1.86, h + 0.15, a], r, s ? CITY.redStone : wood, { seg: 7, caps: b.zu || 'end' });
    }
  }
  bogen(b, [0.016, 1.15, 0.27], [-1.21, -0.11, 0], 0.26);
  return [0.26, 1.63, true];
}

function harzbach(b, { steg }) {
  const { F } = b;
  ufer(b, 1.22, 1.74, false);
  // Kies und Gräser begleiten den flachen Bach bis zum vorderen Ufer.
  for (let j = 0; j < (b.lod ? 11 : 29); j++) {
    const x = 0.94 * sin(j * 3.78);
    const z = 1.14 * cos(j * 2.1);
    F.ball(x, 0.213, z, 0.064 + 0.018 * sin(j), PAL.granite, { ws: 6, hs: 4, k: 0.95 + 0.19 * cos(j) });
  }
  for (let i = -2; i <= 2; i++) {
    const z = 0.56 * i;
    for (const k of seiten) {
      const x = k * (1.34 + 0.17 * cos(i * 3.01));
      for (let j = -2; j <= 2; j++) F.rod([x - 0.36 * k, 0.24, z], [x - 0.36 * k + 0.071 * j, 0.61 + 0.117 * sin(i + j), z - j * 0.06], 0.031, leaf, { seg: 4, r1: 0.005 });
      figureAt(b, x, 0.15, z, i, 0.46 + 0.21 * sin(i * 4.2 + k));
      if (!steg) F.cyl(x + k * 0.23, 0.11, z, 0.284, 0.21, 0.64 - i * 0.109, wood, { seg: 8 });
      else if (i < 1) F.cyl(x, 0.13, z, 0.096, 0.096, 0.64, wood);
    }
    F.ball(0.61 * sin(i * 5), 0.218, z, 0.137, STONE, { sy: 0.64, ws: 6, hs: 4 });
  }
  if (steg) {
    for (let j = -6; j <= 6; j++) F.box(0.26 * j, 0.77, -1.17, 0.25, 0.113, 0.86, PAL.earth, { k: 1 + sin(j) * 0.12 });
    for (const k of seiten) for (let i = 0; i < 4; i++) F.box(k * 1.41, 0.76, -0.61 + i * 0.24, 0.68, 0.115, 0.23, PAL.earth);
  } else {
    for (const x of [-1.51, 1.41]) spruce(b, x, 0.11, -1.29, 0.66, 2.64);
  }
  if (steg) {
    figureAt(b, 0, 0.14, -0.96, 0, 0.48);
    bogen(b, [0, 0.474, -0.73], [0, 0.1, 1.42], 0.26, 0.054);
  } else {
    // Die Quelle tritt zwischen zwei Findlingen aus und fällt in drei Zungen über den Stein, so sieht man sie vom Wagen
    for (const [x, h] of [[-0.42, 0.98], [0.44, 0.86]]) figureAt(b, x, 0.12, -0.98, x, h);
    F.ball(0, 0.62, -0.94, 0.42, STONE, { ws: 9, hs: 6, sy: 0.92, k: 0.8 });
    for (const [x, y, v] of [[0, 1.02, 1.3], [-0.17, 0.94, 1.02], [0.18, 0.9, 1.12]]) bogen(b, [x, y, -0.72], [x * 0.5, 0.15, v], 0.26, x ? 0.055 : 0.085);
  }
  return [0.26, steg ? 0.91 : 2.75, true];
}

function brink(b) {
  const { F } = b;
  b.at(0.12, 0, 0.2, 0, () => {
    mauer(b, 0.98, 1.0, STONE, 10);
    figureAt(b, 0, 1.0, 0, 0, 0.117);
    b.W.pool(0, 0.28, 0, 0.7, SURF);
    auslauf(b, 0, 0.76, 0.96, { w: 1.24 });
  });
  // Die Eiche steht hinter dem Brunnen, nicht zwischen ihm und dem Wagen
  b.at(1.18, 0, -0.62, 0, () => {
  F.cyl(-0.67, 0.08, -0.75, 0.298, 0.18, 2.26, wood);
  const ballen = [[-0.45, 3.04, -0.72, 0.86, 0.81]];
  kreis(7, 0.73, (x, z, a, i) => {
    const h = 2.19 + 0.33 * cos(i * 3);
    F.rod([-0.67, 1.21, -0.75], [x - 0.56, h, z - 0.66], 0.154, wood, { r1: 0.073 });
    ballen.push([x - 0.56, h + 0.24, z - 0.66, 0.659]);
  });
  krone(b, ballen);
  });
  F.box(-1.12, 0.1, 0.48, 0.112, 1.08, 0.109, wood);
  F.rbox(-1.12, 0.89, 0.57, 0.69, 0.51, 0.081, 0.028, wood);
  F.box(-1.12, 0.93, 0.617, 0.59, 0.42, 0.021, PAL.birch);
  for (let j = 0; j < 4; j++) F.box(-1.12, 1.01 + j * 0.085, 0.63, j === 3 ? 0.27 : 0.45, 0.022, 0.009, IRON);
  return [0.28, 3.74, true];
}

// Röttle. Belegt sind Brauwasser aus der Quelle und wilder Hopfen in der Umgebung.
// Der genaue Verlauf der Ranken und die Einfassung der Quelle sind frei ergänzt.
function brauquelle(b) {
  const { F } = b;
  ufer(b, 1.26, 1.02, true);
  // Zwei Findlinge lassen in der Mitte einen Spalt für den Quellaustritt.
  for (const k of seiten) {
    figureAt(b, 0.43 * k, 0.17, -0.61, k * 0.49, 1.08 + k * 0.24);
    figureAt(b, 0.91 * k, 0.13, -0.29, -k * 0.97, 0.73);
  }
  // Sie entspringt so hoch, dass das Wasser über die Steine am Ufer hinweg zu sehen ist
  bogen(b, [0, 0.93, -0.2], [0, 0.18, 0.95], 0.26, 0.052);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.02;
    const z = i === 1 ? -1.37 : -0.98;
    const h = 2.39 - Math.abs(x) * 0.78;
    F.cyl(x, 0.09, z, 0.069, 0.041, h, wood, { seg: 8 });
    for (let j = 0; j < 13; j++) {
      const a = 6 * PI * j / 13;
      const y = 0.22 + h * j / 14;
      const dx = x + sin(a) * 0.224;
      const dz = z + cos(a) * 0.224;
      F.rod([x, y, z], [dx, y + 0.14, dz], 0.027, CITY.leafDark, { seg: 5 });
      F.ball(dx, y + 0.14, dz, 0.142, j % 3 ? leaf : CITY.leafDark, { sy: 0.73, ws: 7, hs: 4 });
      if (j % 2) for (let m = 0; m < 3; m++) F.ball(dx, y + 0.041 - m * 0.067, dz, 0.086 - m * 0.013, PAL.grass[0], { ws: 7, hs: 4 });
    }
  }
  return [0.26, 2.6, true];
}

function petrusplatz(b) {
  const { F } = b;
  F.cyl(0, 0.091, 0, 3.01, 3.01, 0.067, PAL.wood);
  for (const r of [2.01, 2.45, 2.94]) F.torus(0, 0.149, 0, r, 0.035, PAL.timber);
  F.lathe(0, 0, 0, [[1.82, 0.14], [1.82, 0.34], [0.61, 0.34], [0.61, 0.51], [0.68, 0.56], [0.68, 0.66]], STONE);
  b.W.pool(0, 0.351, 0, 1.59, SURF);
  figureAt(b, 0, 0.66, 0, 0, 2.64);
  kreis(4, 0.39, (x, z, a) => {
    F.rod([x * 0.43, 1.37, z * 0.43], [x, 1.37, z], 0.072, IRON);
    bogen(b, [x, 1.37, z], [sin(a) * 1.27, -0.07, cos(a) * 1.27], 0.351);
  });
  for (const k of seiten) b.at(k * 1.68, 0, -2.29, -k * 0.61, () => {
    for (const s of seiten) F.box(s * 0.72, 0.11, 0, 0.13, 0.38, 0.43, IRON);
    for (let j = -1; j <= 1; j++) F.box(0, 0.46, 0.171 * j, 1.88, 0.077, 0.154, wood);
  });
  return [0.351, 3.3, true];
}

// Der überdachte Sitzplatz liegt im Kernort Petersberg und dient als regionales Vorbild für Rex.
function blumenmauer(b) {
  const { F } = b;
  const dach = CITY.slateDark;
  F.cyl(0, 0.091, 0, 3.51, 3.51, 0.065, PAL.asphalt);
  for (const r of [1.23, 1.64, 2.04]) F.torus(-0.49, 0.151, 0.82, r, 0.047, PAL.birch);
  F.cyl(-0.49, 0.15, 0.82, 1.02, 0.942, 0.07, STONE);
  b.W.pool(-0.49, 0.232, 0.82, 0.88, SURF);
  kreis(7, 0.41, (x, z, a, i) => {
    if (i === 0) return;
    const h = 0.36 + 0.091 * ((3 * i) % 7);
    F.cyl(x - 0.49, 0.21, z + 0.82, 0.216, 0.178, h, PAL.stone, { seg: 6, facet: true, a0: a, k: 0.68 + i * 0.064 });
  });
  F.cyl(-0.49, 0.2, 0.82, 0.25, 0.19, 1.09, PAL.stone, { seg: 6, facet: true });
  figureAt(b, -0.94, 0.23, 1.31, 0, 0.38);
  F.rod([-0.49, 1.28, 0.82], [-0.49, 1.28, 1.06], 0.042, IRON);
  bogen(b, [-0.49, 1.28, 1.06], [0, 0.08, 0.83], 0.232);
  for (const k of seiten) {
    for (const z of [-2.08, 0.09]) F.cyl(k * 2.24, 0.15, z, 0.096, 0.096, 2.71, CITY.sand);
    F.box(0.54 * k, 0.15, -1.32, 0.21, 0.48, 0.51, PAL.stone);
    F.box(0.9 * k, 0.15, -1.32, 0.21, 0.48, 0.51, PAL.stone);
  }
  F.box(0, 0.16, -2.08, 4.41, 2.32, 0.23, STONE);
  for (let j = -12; j <= 12; j++) F.box(j * 0.16, 0.61, -1.36, 0.146, 0.084, 0.64, PAL.cobble);
  for (let j = -1; j <= 1; j++) {
    F.box(1.16 * j, 1.06, -1.93, j ? 0.66 : 1.18, 1.03, 0.073, IRON);
    F.box(1.16 * j, 1.12, -1.88, j ? 0.56 : 1.08, 0.91, 0.046, PAL.chalk);
    for (let i = 0; i < 4; i++) F.box(j * 1.16, 1.28 + i * 0.161, -1.85, j ? 0.38 : 0.88, 0.033, 0.031, PAL.earth);
  }
  F.box(0, 2.77, -1.01, 5.14, 0.16, 3.11, dach);
  F.cyl(0, 2.91, -1.01, 3.63, 0.061, 0.71, dach, { seg: 4, a0: PI / 4, sz: 0.61, facet: true });
  for (let j = -4; j <= 4; j++) F.rod([0, 3.62, -1.01], [j * 0.61, 2.93, 0.54], 0.021, IRON, { seg: 4 });
  return [0.232, 3.64, true];
}

export const DORFPLÄTZE = { auerswalde, dachstuhl, clausplein, doernhagen, sinnesweg, harzbach, brink, brauquelle, petrusplatz, blumenmauer };
