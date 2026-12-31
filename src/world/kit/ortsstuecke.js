// Kleine Auslagen und Figuren am Platz. Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken.js.
import { einkaufswagen } from './marktware.js';
import { ziffern } from './ortsstuecke-2.js';
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { LEUCHTGRUEN, schlaufe, rohr, ohr } from './feinbau.js';

const tinte = 0x182439;
const creme = 0xfff1d0;
const rot = 0xee3949;
const senf = 0xffb821;
const meer = 0x108683;
const blatt = 0x69af45;
const chrom = 0xb5c9d6;
const holz = 0x9b5631;
const kaese = 0xffc33c;
const laubgruen = 0x238345;
const eis = 0xe6f8ff;
const schein = 0x65fff3;
const rund = { ws: 7, hs: 4 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5 };

// Köln. Zwei Mikrofone kreuzen sich an einem Ständer.
function doppelinterview({ F, lod }) {
  F.lathe(0, 0, 0, [[0.38, 0], [0.38, 0.07], [0.26, 0.11], [0.07, 0.16], [0.055, 0.86]], [tinte, chrom, tinte, chrom], { seg: lod ? 6 : 12 });
  for (const s of [-1, 1]) {
    const farbe = s < 0 ? rot : 0x237de3;
    const z = s * 0.092;
    F.rod([-s * 0.25, 0.66, z], [s * 0.46, 1.53, z], 0.079, tinte, { r1: 0.116, seg: 7, caps: true });
    F.rod([s * 0.28, 1.31, z], [s * 0.375, 1.425, z], 0.124, creme, { seg: 7 });
    F.ball(s * 0.51, 1.59, z, 0.25, farbe, lod ? klein : rund);
    if (!lod) {
      // Das eine Kabel hängt bis zum Fuß herab, das andere führt direkt in den Ständer.
      const tief = s < 0 ? 0.14 : 0.42;
      rohr(F, [[-s * 0.24, 0.68, z], [-s * 0.34, 0.5, z * 1.2], [-s * 0.31, tief + 0.04, z], [-s * 0.16, tief - 0.02, z * 0.5], [0, tief + 0.02, 0]], 0.02, tinte, 6);
      // Ring um den Korb und der Schalter am Griff
      const q = [s * 0.58, 0.695, 0];
      const e = Math.hypot(q[0], q[1]);
      const ax = [q[0] / e, q[1] / e];
      const m = [s * 0.51 + ax[0] * 0.02, 1.59 + ax[1] * 0.02];
      F.rod([m[0] - ax[0] * 0.022, m[1] - ax[1] * 0.022, z], [m[0] + ax[0] * 0.022, m[1] + ax[1] * 0.022, z], 0.256, chrom, { seg: 18, caps: true });
      // das Drahtgeflecht: Kreise längs und quer zum Griff
      const kreis = (d, e1, e2, rk) => Array.from({ length: 20 }, (_, i) => {
        const [c, si] = [rk * Math.cos(i * 0.31416), rk * Math.sin(i * 0.31416)];
        return [s * 0.51 + ax[0] * d + e1[0] * c + e2[0] * si, 1.59 + ax[1] * d + e1[1] * c + e2[1] * si, z + e1[2] * c + e2[2] * si];
      });
      const [laengs, quer, tief2] = [[ax[0], ax[1], 0], [-ax[1], ax[0], 0], [0, 0, 1]];
      const geflecht = s < 0 ? PAL.rust : PAL.marine;
      for (const d of [-0.12, 0.12, 0.18]) schlaufe(F, kreis(d, quer, tief2, Math.sqrt(0.25 ** 2 - d * d) + 0.002), 0.0055, geflecht, 4);
      for (let k = 0; k < 4; k++) {
        const w = k * 0.7854;
        schlaufe(F, kreis(0, laengs, quer.map((q2, j) => q2 * Math.cos(w) + tief2[j] * Math.sin(w)), 0.252), 0.0055, geflecht, 4);
      }
      F.rod([s * 0.1, 1.09, z + Math.sign(z) * 0.09], [s * 0.15, 1.16, z + Math.sign(z) * 0.096], 0.022, senf, { seg: 6, caps: true });
    }
  }
  F.ball(0, 0.93, 0, 0.168, senf, rund);
  return { w: 1.54, d: 0.78, h: 1.85, fleck: [0.95, 0.95] };
}

// Leipzig. Kaktus im Terrakottatopf, die Banane trägt schon ein Pflaster.
function kaktusbanane({ F, lod }) {
  F.lathe(0, 0, 0, [[0.41, 0], [0.49, 0.53], [0.54, 0.54], [0.54, 0.66]], [0xcf522a, creme, 0xfc8545], { seg: lod ? 7 : 12, top: false });
  F.disc(0, 0.65, 0, 0.54, 0x542a22, { up: true, seg: lod ? 7 : 12 });
  const gruen = 0x299e5a;
  const rippe = 0x43b873;
  F.cyl(0, 0.64, -0.08, 0.21, 0.21, 0.95, gruen, { seg: 9 });
  // nah nur die obere Hälfte, die untere steckt im Stamm
  F.ball(0, 1.58, -0.08, 0.21, gruen, lod ? rund : { ws: 18, hs: 6, lat: [0, Math.PI / 2], fest: true });
  // Rippen am Stamm, die Dornen sitzen darauf
  if (!lod) for (let i = 0; i < 9; i++) {
    const w = i * 0.698 + 0.35;
    const [cx, cz] = [Math.cos(w), Math.sin(w)];
    if (cz < -0.8) continue; // hinten sieht sie niemand
    rohr(F, [[cx * 0.205, 0.66, -0.08 + cz * 0.205], [cx * 0.205, 1.56, -0.08 + cz * 0.205], [cx * 0.15, 1.71, -0.08 + cz * 0.15], [cx * 0.04, 1.775, -0.08 + cz * 0.04]], (t) => 0.03 - 0.02 * t * t, rippe, 6);
    if (cz > -0.4) for (const h of [1.02, 1.2, 1.38, 1.55]) for (const q of [-1, 1]) F.rod([cx * 0.225, h, -0.08 + cz * 0.225], [cx * 0.29 - cz * q * 0.04, h + 0.045, -0.08 + cz * 0.29 + cx * q * 0.04], 0.008, creme, { r1: 0.001, seg: 3 });
  }
  for (const s of [-1, 1]) {
    const y = s < 0 ? 1.32 : 1.16;
    rohr(F, [[0, y - 0.17, -0.08], [s * 0.26, y - 0.14, -0.08], [s * 0.4, y - 0.02, -0.08], [s * 0.415, y + 0.14, -0.08], [s * 0.41, y + 0.26, -0.08]], 0.112, gruen, 10);
    F.ball(s * 0.41, y + 0.26, -0.08, 0.112, gruen, rund);
    if (!lod) for (let i = 0; i < 4; i++) {
      const w = i * 1.0 + 0.07;
      const [cx, cz] = [Math.cos(w), Math.sin(w)];
      rohr(F, [[s * 0.415 + cx * 0.108, y + 0.06, -0.08 + cz * 0.108], [s * 0.41 + cx * 0.108, y + 0.26, -0.08 + cz * 0.108], [s * 0.41 + cx * 0.05, y + 0.356, -0.08 + cz * 0.05]], 0.016, rippe, 5);
    }
    if (!lod) F.bluete([s * 0.41, y + 0.38, -0.07], [0, 1, 0], 0.075, 0xff7f9a);
  }
  if (lod) F.ball(0, 1.789, 0.03, 0.085, rot, klein);
  else for (let i = 0; i < 4; i++) F.bluete([i ? 0.1 * Math.sin(i * 2.1) : 0, 1.8 - (i ? 0.02 : 0), -0.05 + (i ? 0.1 * Math.cos(i * 2.1) : 0)], i ? [0.6 * Math.sin(i * 2.1), 0.8, 0.6 * Math.cos(i * 2.1)] : [0, 1, 0], 0.11, rot, i);
  const bogen = [[-0.64, 1.18], [-0.51, 0.91], [-0.26, 0.784], [0.1, 0.76], [0.38, 0.855], [0.53, 1.043], [0.55, 1.21]];
  const radien = [0.026, 0.097, 0.129, 0.14, 0.115, 0.067, 0.045];
  const dick = (t) => {
    const i = Math.min(radien.length - 2, Math.floor(t * (radien.length - 1)));
    return radien[i] + (radien[i + 1] - radien[i]) * (t * (radien.length - 1) - i);
  };
  rohr(F, bogen.map((p) => [...p, 0.364]), dick, PAL.signYellow, 10);
  F.ball(...bogen[6], 0.364, 0.046, holz, klein);
  F.ball(-0.64, 1.185, 0.364, 0.03, holz, klein);
  if (!lod) {
    F.rbox(0.02, 0.715, 0.5, 0.3, 0.12, 0.022, 0.01, 0xf6ad88);
    F.box(0.02, 0.72, 0.516, 0.105, 0.11, 0.012, creme);
    for (const s of [-1, 1]) for (const y of [0.754, 0.798]) F.disc(0.02 + s * 0.099, y, 0.515, 0.011, holz, { seg: 4 });
  }
  return { w: 1.4, d: 1.1, h: 1.9, fleck: [1.2, 1.2] };
}

// Hamburg. Der kleine Roller schaut aus einer Waschwanne voller Schaum.
function waschroller({ F, lod }) {
  F.lathe(0, 0, 0, [[0.49, 0], [0.57, 0.46], [0.61, 0.47], [0.61, 0.54]], [0x1b8bad, creme, 0x63d5da], { seg: lod ? 7 : 12 });
  const reifen = (x) => {
    F.rod([x, 0.69, -0.1], [x, 0.69, 0.01], 0.139, tinte, { seg: lod ? 7 : 12, caps: true });
    F.disc(x, 0.69, 0.018, 0.073, senf, { seg: 8 });
  };
  reifen(-0.385);
  reifen(0.385);
  F.rbox(-0.045, 0.67, -0.048, 0.71, 0.078, 0.146, 0.05, rot);
  F.rod([0.24, 0.704, -0.05], [0.396, 0.95, -0.05], 0.046, rot, stab);
  F.rod([0.39, 0.69, -0.05], [0.285, 1.49, -0.05], 0.048, rot, { seg: 6, caps: true });
  F.rod([0.319, 1.23, -0.05], [0.306, 1.33, -0.05], 0.058, chrom, { seg: 8, caps: true });
  F.rod([0.12, 1.49, -0.23], [0.44, 1.49, 0.13], 0.036, chrom, { seg: 6, caps: true });
  for (const [a, e] of [[-0.02, 0.36], [0.64, 1.02]]) F.rod([0.12 + 0.32 * a, 1.49, -0.23 + 0.36 * a], [0.12 + 0.32 * e, 1.49, -0.23 + 0.36 * e], 0.053, tinte, { seg: 8, caps: true });
  for (const [x, y, z, r] of [[-0.43, 0.51, 0.178, 0.13], [-0.17, 0.556, 0.2, 0.128], [0.16, 0.548, 0.376, 0.175], [0.336, 0.527, -0.23, 0.125], [-0.29, 0.571, -0.32, 0.19]]) {
    F.ball(x, y, z, r, eis, lod ? klein : rund);
  }
  if (!lod) for (let i = 0; i < 22; i++) {
    const w = i * 2.4;
    const q = 0.2 + 0.36 * ((i * 7) % 11) / 11;
    F.ball(q * Math.cos(w), 0.53 + 0.02 * (i % 3), q * Math.sin(w), 0.07 + 0.018 * ((i * 5) % 4), i % 4 ? eis : 0xffffff, rund);
  }
  // Über den Wannenrand quillt ein zusammenhängender Schaumturm.
  if (!lod) for (const [x, y, r] of [[-0.351, 0.709, 0.128], [-0.39, 0.91, 0.116],
    [-0.447, 1.068, 0.083], [-0.302, 1.154, 0.111], [-0.21, 1.344, 0.145], [-0.335, 1.48, 0.068]]) {
    F.ball(x, y, 0.09, r, 0x83dbea, rund);
    F.disc(x - r * 0.3, y + r * 0.34, 0.09 + r * 0.92, r * 0.23, 0xffffff, { seg: 6 });
  }
  return { w: 1.25, d: 1.25, h: 1.65, fleck: [1.4, 1.4] };
}

// Bern. Der Einkaufswagen ist der von der Großfamilie, einmal quer zum Blick.
function lanwagen(b) {
  const { F } = b;
  b.xf([0, 0, 0], [0, 1.24, 0], 1.27, () => {
    einkaufswagen(b);
    // Im Markt steht die Fernfassung hinter der Theke. Hier braucht sie auch Rahmen und Räder.
    if (b.lod) {
      for (const z of [-0.34, 0.41]) {
        F.box(0, 0, z, 0.437, 0.139, 0.137, tinte);
        F.box(0, 0.135, z, 0.058, 0.291, 0.058, chrom);
      }
    }
    // Räder mit Nabe und Gabel, dazu Etiketten an den Flaschen
    else for (const [x, z] of [[-0.24, -0.34], [0.24, -0.34], [-0.19, 0.42], [0.19, 0.42]]) {
      F.rod([x - 0.022, 0.078, z], [x + 0.022, 0.078, z], 0.078, tinte, { seg: 16, caps: true });
      F.rod([x - 0.027, 0.078, z], [x + 0.027, 0.078, z], 0.036, chrom, { seg: 10, caps: true });
      for (const s of [-1, 1]) F.box(x + s * 0.034, 0.07, z, 0.01, 0.09, 0.03, chrom);
    }
    const farben = [rot, senf, blatt, 0x5050a9];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const z = -0.246 + i * 0.2;
      const x = s * 0.097;
      const h = 0.96 - i * 0.027 + (s === 1 ? 0.061 : 0);
      F.lathe(x, 0, z, [[0.087, 0.506], [0.087, h], [0.038, h + 0.08], [0.038, h + 0.184], [0.046, h + 0.186], [0.046, h + 0.224]],
        [farben[(i + s + 1) % 4], meer, meer, creme, creme], { seg: b.lod ? 4 : 6 });
      if (!b.lod) F.cyl(x, 0.709, z, 0.089, 0.089, 0.124, creme, { seg: 6, top: false });
    }
  });
  return { w: 1.67, d: 1.36, h: 1.6, fleck: [1.6, 1.05] };
}

// Konstanz. Sieben Farben, sieben Schmetterlinge über einem bepflanzten Kasten.
function siebenfalter(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.56, 0.41, 0.62, 0.065, meer);
  F.rbox(0, 0.36, 0, 1.61, 0.078, 0.66, 0.075, creme);
  const fluegel = lod ? klein : { ws: 14, hs: 5, fest: true };
  const farben = [rot, PAL.orange, PAL.signYellow, 0x7bc637, 0x32d4db, 0x3273ea, 0xb24de5];
  for (const [i, x, y] of [[0, -0.5, 0.78], [1, -0.54, 1.44], [2, -0.19, 1.105], [3, -0.08, 1.81], [4, 0.19, 0.76], [5, 0.31, 1.41], [6, 0.608, 1.041]]) {
    const z = i % 2 ? -0.11 : 0.012;
    F.rod([x * 0.8, 0.42, z - 0.08], [x, y, z], 0.012, 0x286852, { seg: 3 });
    // Die beiden linken Falter stehen fast übereinander. Ihre Blätter sitzen
    // versetzt, sonst teilen sich zwei Blattflächen dieselbe Ebene.
    F.ball(x * 0.93, 0.475 + (i % 3) * 0.019, z + 0.083, 0.17, i % 2 ? blatt : 0x239c56, { ...(lod ? klein : { ws: 11, hs: 7, fest: true }), sy: 0.8, laub: true });
    if (!lod) for (let k = 0; k < 3; k++) {
      const w = k * 2.1 + i;
      F.bluete([x * 0.93 + 0.1 * Math.cos(w), 0.585 + (i % 3) * 0.019, z + 0.1 + 0.08 * Math.sin(w)], [0.35 * Math.cos(w), 0.9, 0.3], 0.042, [creme, senf, 0xff8fa8][(i + k) % 3], w);
    }
    b.xf([x, y, z], [0, 0, (i % 3 - 1) * 0.39], 1, () => {
      for (const s of [-1, 1]) {
        F.ball(0.126 * s, 0.058, 0, 0.118, farben[i], { ...fluegel, sy: 1.13, sz: 0.38 });
        F.ball(0.09 * s, -0.078, 0, 0.091, farben[i], { ...fluegel, sz: 0.38 });
        if (!lod) {
          F.disc(s * 0.151, 0.102, 0.049, 0.032, creme, { seg: 5 });
          F.rod([0, 0.085, 0.035], [0.024 * s, 0.158, 0.035], 0.007, tinte, stab);
          F.rod([0.022 * s, 0.155, 0.035], [0.066 * s, 0.205, 0.035], 0.007, tinte, stab);
          F.ball(0.066 * s, 0.205, 0.035, 0.013, tinte, klein);
          F.disc(s * 0.1, -0.09, 0.041, 0.024, creme, { seg: 5 });
        }
      }
      F.ball(0, 0, 0.021, 0.035, tinte, { ...klein, sy: 3.9 });
    });
  }
  return { w: 1.83, d: 0.7, h: 2.12, fleck: [1.71, 0.76] };
}

// Stavanger. Eine Auswahl der zwanzig Pflanzen posiert vor der Messlatte.
function tomatenfoto({ F, L, lod }) {
  F.box(0, 0, -0.22, 1.43, 0.48, 0.62, holz);
  for (const y of [0.05, 0.34]) F.box(0, y, 0.1, 1.45, 0.082, 0.046, 0xde925d);
  F.box(-0.56, 0, -0.478, 0.18, 1.87, 0.07, senf);
  for (let i = 0; i < (lod ? 6 : 12); i++) F.box(-0.61, 0.68 + i * (lod ? 0.2 : 0.1), -0.435, i % 2 ? 0.078 : 0.138, 0.027, 0.02, tinte);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.45;
    const h = 1.61 - Math.abs(i) * 0.27;
    F.cyl(x, 0.46, -0.2, 0.035, 0.024, h - 0.46, blatt, stab);
    for (let j = 0; j < (lod ? 2 : 3); j++) {
      const y = h - j * 0.29;
      const s = j % 2 ? -1 : 1;
      F.rod([x, y - 0.16, -0.2], [x + s * 0.124, y - 0.055, -0.102], 0.025, blatt, stab);
      F.ball(x + s * 0.127, y - 0.15, -0.054, 0.115, i === 1 && j === 0 ? senf : rot, lod ? klein : rund);
      F.ball(x - s * 0.095, y - 0.023, -0.17, 0.125, j === 1 ? blatt : laubgruen, { ...(lod ? klein : { ws: 9, hs: 6 }), sy: 0.6, laub: true });
      if (!lod) F.bluete([x + s * 0.127, y - 0.042, -0.05], [0, 1, 0.12], 0.075, laubgruen, j, 1);
    }
  }
  // Kleine Kamera seitlich nach hinten auf die Pflanzen gerichtet. Auf der Rückseite die Vorschau.
  for (const [x, z] of [[0.13, 0.314], [0.7, 0.39], [0.29, 0.748]]) {
    F.rod([x, 0.043, z], [0.382, 0.77, 0.49], 0.029, tinte, stab);
    F.cyl(x, 0, z, 0.046, 0.04, 0.059, tinte, stab);
  }
  F.rbox(0.382, 0.74, 0.482, 0.515, 0.326, 0.19, 0.04, tinte);
  F.rod([0.38, 0.914, 0.41], [0.24, 0.977, 0.214], 0.11, chrom, { caps: true, seg: 8 });
  F.rod([0.262, 0.967, 0.244], [0.236, 0.979, 0.208], 0.122, tinte, { caps: true, seg: 8 });
  L.box(0.339, 0.782, 0.584, 0.322, 0.21, 0.016, meer, { flat: true, k: 0.8 });
  if (!lod) for (const x of [0.251, 0.334, 0.43]) F.disc(x, 0.885, 0.595, 0.034, rot, stab), F.box(x, 0.795, 0.5945, 0.012, 0.06, 0.004, blatt);
  L.disc(0.57, 0.99, 0.584, 0.027, rot, { ...stab, flat: true });
  return { w: 1.62, d: 1.62, h: 1.88, fleck: [1.6, 1.53] };
}

// Nürnberg. Die Ohren stehen noch, die Augen auf dem Display sind schon zu.
function ladekatze(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.47, 0.313, 0.935, 0.21, tinte);
  F.rbox(0, 0.302, 0, 1.365, 0.083, 0.866, 0.2, meer);
  for (let i = 0; i < 4; i++) (i ? F : L).box((i - 1.5) * 0.14, 0.105, 0.47, 0.094, 0.122, 0.025, i ? 0x536879 : 0x6fff93, i ? {} : { flat: true });
  F.ball(0, 0.657, -0.108, 0.341, creme, { ...rund, sx: 1.49 });
  for (const s of [-1, 1]) {
    F.ball(s * 0.31, 0.492, 0.273, 0.13, chrom, { ...klein, sx: 1.32, sy: 0.908, sz: 1.83 });
    b.organisch(() => ohr(b, [s * 0.32, 1.2, 0.05], s, 0.17, 0.37, creme, rot), FIGUR);
    // drei Ballen je Pfote
    if (!lod) for (const k of [-1, 0, 1]) F.ball(s * 0.31 + k * 0.065, 0.515 + (k ? 0 : 0.016), 0.497, 0.028, 0xff9aa8, { ...klein, sz: 0.5 });
  }
  F.ball(0, 1.013, 0.074, 0.492, creme, { ws: lod ? 6 : 10, hs: 6, sy: 0.78, sx: 1.195, sz: 0.84 });
  F.ball(0, 0.995, 0.349, 0.421, tinte, { ws: lod ? 7 : 12, hs: 6, sy: 0.644, sx: 1.108, sz: 0.43 });
  for (const s of [-1, 1]) {
    const mitte = [s * 0.192, 0.987, 0.526];
    if (lod) for (const dx of [-1, 1]) F.rod(mitte, [s * (0.192 + 0.087 * dx), 1.037, 0.527 - dx * 0.024], 0.023, schein, stab);
    // geschlossene Augen: zwei leuchtende Bögen
    else for (let i = 0; i < 6; i++) {
      const p = (k) => {
        const t = k / 3 - 1;
        return [s * (0.192 + 0.092 * t), 0.985 + 0.05 * t * t, 0.531 - 0.026 * t - 0.012 * t * t];
      };
      L.rod(p(i), p(i + 1), 0.02, schein, { seg: 6, caps: true, flat: true });
    }
    if (!lod) {
      F.ball(s * 0.51, 0.98, 0.059, 0.14, meer, { ...rund, sx: 0.922, sy: 1.37 });
      F.disc(s * 0.303, 0.926, 0.5, 0.031, rot, { seg: 7 });
    }
  }
  F.tri([-0.052, 0.956, 0.541], [0.052, 0.956, 0.541], [0, 0.9, 0.538], senf, { beide: true });
  // Ladekabel vom Sockel zum Rücken
  if (!lod) rohr(F, [[0.6, 0.38, -0.3], [0.64, 0.56, -0.34], [0.5, 0.7, -0.34], [0.36, 0.68, -0.28]], 0.026, senf, 6);
  return { w: 1.5, d: 1.16, h: 1.6, fleck: [1.63, 1.01] };
}

// Stuttgart. Ein Stück Pizza im Anflug, auf dem runden Fuß eines Bistro-Aufstellers.
function flugpizza({ F, lod }) {
  F.cyl(0, 0, 0, 0.41, 0.371, 0.107, rot, { seg: 10 });
  F.cyl(0, 0.103, 0, 0.045, 0.045, 1.18, tinte, { seg: 6 });
  for (const s of [-1, 1]) {
    const teile = lod ? 2 : 3;
    for (let i = 0; i < teile; i++) {
      const ende = [s * (0.826 - i * 0.117), 1.688 - i * 0.266, -0.024];
      F.rod([s * 0.18, 1.179, 0], ende, 0.144, creme, { r1: 0.09, seg: 7 });
      F.ball(...ende, 0.09, creme, klein);
    }
    F.ball(s * 0.18, 1.179, 0, 0.144, creme, klein); // hier beginnen die Federn
  }
  F.tri([0, 0.648, 0.14], [0.484, 1.821, 0.14], [-0.484, 1.821, 0.14], kaese, { beide: true });
  for (const s of [-1, 1]) {
    const a = [s * 0.484, 1.821, 0.14];
    F.rod([0, 1.91, 0.14], a, 0.107, PAL.kuerbis[0], { seg: 8 });
    if (!lod) for (const t of [0.25, 0.6]) F.ball(s * 0.484 * t, 1.91 - 0.089 * t + 0.02, 0.2, 0.05, PAL.kuerbis[1], { ...klein, sy: 0.6 });
    F.ball(...a, 0.107, PAL.kuerbis[0], klein);
  }
  F.ball(0, 1.91, 0.14, 0.107, PAL.kuerbis[0], klein);
  F.tri([0, 1.895, 0.14], [-0.484, 1.821, 0.14], [0.484, 1.821, 0.14], kaese, { beide: true });
  for (const [x, y] of [[-0.18, 1.621], [0.18, 1.546], [-0.042, 1.212]]) F.disc(x, y, 0.148, 0.107, rot, { seg: lod ? 6 : 12 });
  if (!lod) {
    for (const [x, y] of [[-0.18, 1.621], [0.18, 1.546], [-0.042, 1.212]]) for (let i = 0; i < 4; i++) F.disc(x + 0.055 * Math.cos(i * 1.7 + x), y + 0.05 * Math.sin(i * 1.7 + x), 0.153, 0.016, 0xc92338, { seg: 6 });
    // Oliven sind Ringe, dazu Basilikum, und unten zieht der Käse Fäden
    for (const [x, y] of [[-0.218, 1.39], [0.113, 1.3], [0.02, 1.72]]) {
      F.disc(x, y, 0.152, 0.046, 0x2f4a2c, { seg: 10 });
      F.disc(x, y, 0.157, 0.02, kaese, { seg: 8 });
    }
    for (const [x, y, w] of [[0.02, 1.45, 0.5], [0.3, 1.72, 2.2], [0.0, 1.03, 1.1]]) F.ball(x, y, 0.153, 0.045, blatt, { ...klein, sx: Math.abs(Math.cos(w)) + 0.6, sy: Math.abs(Math.sin(w)) + 0.4, sz: 0.4 });
    for (const [x, y, l] of [[0.1, 0.9, 0.12], [-0.12, 0.95, 0.09], [0, 0.66, 0.1]]) F.rod([x, y, 0.14], [x, y - l, 0.14], 0.022, kaese, { r1: 0.012, seg: 6, caps: true }), F.ball(x, y - l, 0.14, 0.022, kaese, klein);
  }
  return { w: 1.86, d: 0.86, h: 2.03, fleck: [0.95, 0.95] };
}

// Erfurt. Beide Siebensegmentanzeigen bleiben auf drei stehen.
function dreiMinuten({ F, L, lod }) {
  for (const s of [-1, 1]) {
    const x = s * 0.43;
    F.rbox(x, 0, 0, 0.841, 1.131, 0.791, 0.046, s < 0 ? 0x97ebe7 : creme);
    F.disc(x, 0.47, 0.403, 0.33, chrom, { seg: lod ? 10 : 20 });
    F.disc(x, 0.47, 0.414, 0.273, tinte, { seg: lod ? 10 : 20 });
    F.box(x + 0.189, 0.862, 0.402, 0.308, 0.214, 0.041, tinte);
    F.disc(x - 0.172, 0.963, 0.407, 0.090, meer, { seg: 10 });
    if (lod) continue;
    F.disc(x - 0.166, 0.992, 0.417, 0.02, creme, { seg: 5 });
    ziffern(L, '0:03', x + 0.189, 0.917, 0.427, 0.105, LEUCHTGRUEN);
    F.rbox(x - 0.17, 0.8, 0.4, 0.26, 0.035, 0.02, 0.008, chrom);
    F.rbox(x + 0.3, 0.42, 0.42, 0.06, 0.12, 0.05, 0.02, chrom);
    // Wäsche und Seifenblasen hinter dem Glas
    for (const [dx, y, q, c] of [[0.1, 0.36, 0.1, rot], [-0.03, 0.31, 0.1, 0x2483b4], [-0.14, 0.4, 0.09, senf], [0.02, 0.41, 0.08, creme]]) F.ball(x + dx, y, 0.42, q, c, { ...rund, sz: 0.2 });
    for (const [dx, y, q] of [[-0.1, 0.55, 0.035], [0.05, 0.6, 0.025], [0.13, 0.52, 0.03], [-0.02, 0.52, 0.02]]) F.disc(x + dx, y, 0.419, q, PAL.skyHorizon, { seg: 9 });
  }
  // Locker gestapelt, die Vorderkanten der Handtücher liegen nicht in einer Ebene.
  for (let i = 0; i < (lod ? 1 : 3); i++) F.rbox(-0.334 + 0.033 * i, 1.131 + i * 0.11, 0.022 * i, 0.713, 0.11, 0.52, 0.048, [0x426ab8, senf, rot][i]);
  F.lathe(0.5, 1.13, 0, [[0.132, 0], [0.132, 0.318], [0.061, 0.376], [0.061, 0.468]], [meer, meer, rot], { seg: 7 });
  return { w: 1.75, d: 0.954, h: 1.62, fleck: [1.84, 0.984] };
}

export const ortsstuecke = { doppelinterview, kaktusbanane, waschroller, lanwagen, siebenfalter, tomatenfoto, ladekatze, flugpizza, dreiMinuten };
