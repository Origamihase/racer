// Kleine Skulpturen mit festem Standpunkt wie die übrigen Brunnenfiguren (Blick nach +z).
import { PAL, CITY, mix } from './citycore.js';

const { gold, ink, wood, woodDark } = CITY;
const { steel, darkMetal } = PAL;
const weiss = 0xffffff;

function rabe(b, x, y, z, a, zweig) {
  b.at(x, y, z, a, () => {
    const F = b.F;
    F.ball(0, 0.18, 0, 0.18, ink, { sz: 1.48 });
    F.ball(0, 0.39, 0.09, 0.14, ink);
    F.rod([0, 0.38, 0.16], [0, 0.37, 0.37], 0.075, darkMetal, { r1: 0.005 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.16, 0.2, -0.07, 0.1, darkMetal, { sz: 2 });
      F.ball(k * 0.069, 0.42, 0.21, 0.019, weiss);
    }
    if (zweig) {
      const col = b.recol;
      b.recol = null;
      F.rod([-0.37, 0.32, 0.32], [0.46, 0.52, 0.32], 0.02, gold);
      for (let i = 0; i < 3; i++) F.ball(0.2 + i * 0.117, 0.54 + 0.026 * i, 0.32, 0.052, gold, { sy: 1.77 });
      b.recol = col;
    }
  });
}

function baum(b) {
  b.F.cyl(0, 0, 0, 0.32, 0.09, 3.2, wood, { seg: 12 });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.28;
    const h = 1.12 + (i % 3) * 0.66;
    const r = 1.55 - 0.22 * (i % 3);
    b.at(0, 0, 0, a, () => {
      b.F.rod([0, h - 0.55, 0], [0, h, r * 0.7], 0.14, wood, { r1: 0.082 });
      b.F.rod([0, h, r * 0.7], [0, h + 0.08, r + 0.25], 0.082, wood, { r1: 0.039 });
      b.F.rod([0, h, r * 0.73], [0.41, h + 0.41, r * 0.87], 0.067, wood, { r1: 0.019 });
      rabe(b, 0, h + 0.114, r, 0.52 - a, false);
    });
  }
  rabe(b, 0, 3.16, 0, 0, true);
}

function hase(b) {
  const F = b.F;
  F.ball(0, 0.42, 0, 0.35, wood, { sy: 1.2 });
  F.ball(0, 0.89, 0.076, 0.324, wood);
  F.ball(0, 0.81, 0.32, 0.135, weiss);
  F.ball(0, 0.85, 0.45, 0.043, ink);
  F.ball(0, 0.26, -0.34, 0.132, weiss);
  for (const k of [-1, 1]) {
    F.ball(0.14 * k, 0.98, 0.351, 0.04, ink);
    F.ball(k * 0.2, 0.11, 0.11, 0.143, wood, { sz: 1.67 });
    F.rod([0.25 * k, 0.58, 0], [0.2 * k, 0.43, 0.34], 0.087, wood);
    b.xf([0.18 * k, 1.36, 0.025], [0, 0, -0.29 * k], 1, () => {
      F.ball(0, 0, 0, 0.094, wood, { sy: 3.85 });
      F.ball(0, 0.018, 0.045, 0.06, PAL.red, { sy: 4.65 });
    });
  }
}

function fluke(b) {
  const F = b.F;
  F.lathe(0, 0, 0, [[0.6, 0], [0.44, 0.63], [0.3, 1.5], [0.46, 1.81]], steel, { sz: 0.63 });
  for (const k of [-1, 1]) {
    const pts = [[0, 1.29], [0.46, 1.41], [0.87, 1.7], [1.48, 1.89], [1.96, 2.27], [2.26, 2.81], [1.62, 2.56], [0.92, 2.49], [0.26, 2.28], [0, 2.01]];
    F.extrude(pts.map(([x, y]) => [x * k, y]), -0.12, 0.13, steel);
    if (!b.lod) for (let i = 1; i < 6; i++) {
      const x = 0.3 * i * k;
      F.rod([x, 1.53 + 0.105 * i, 0.14], [x + 0.28 * k, 2.18 + i * 0.063, 0.14], 0.031, weiss);
    }
  }
}

function lok(b) {
  const F = b.F;
  F.box(0, 0.49, 0, 2.71, 0.15, 0.83, darkMetal);
  F.rod([-0.68, 1.09, 0], [1.26, 1.09, 0], 0.41, steel, { seg: 24, caps: true });
  F.cyl(0.89, 1.41, 0, 0.14, 0.19, 0.84, darkMetal);
  F.cyl(0.89, 2.18, 0, 0.25, 0.25, 0.12, steel);
  F.ball(0.1, 1.47, 0, 0.207, gold);
  for (const x of [-1.25, -0.53]) for (const z of [-0.38, 0.38]) F.box(x, 0.62, z, 0.088, 1.34, 0.088, steel);
  F.box(-0.88, 1.94, 0, 1.11, 0.13, 1.03, darkMetal);
  for (const k of [-1, 1]) for (const x of [-0.85, 0.37, 1.12]) {
    const r = x > 1 ? 0.21 : 0.4;
    b.xf([x, r + 0.04, k * 0.49], [Math.PI / 2, 0, 0], r, () => {
      F.torus(0, 0, 0, 0.92, 0.1, darkMetal);
      for (let j = 0; j < 5; j++) b.at(0, 0, 0, Math.PI * j / 5, () => F.box(0, -0.05, 0, 0.087, 0.1, 1.76, steel));
      F.cyl(0, -0.13, 0, 0.2, 0.2, 0.26, gold);
    });
  }
}

function dorf(b) {
  const F = b.F;
  for (let i = -2; i <= 2; i++) b.at(0, 0, 0, Math.PI + i * 0.84, () => {
    const y = 0.68 + (i % 2) * 0.11;
    F.box(0, 0, 1.72, 0.82, y, 0.62, i % 2 ? PAL.brass : PAL.chalk);
    F.extrude([[-0.48, y], [0, y + 0.35], [0.48, y]], 1.33, 2.11, i % 2 ? PAL.red : woodDark);
    F.box(0, 0, 1.396, 0.18, 0.4, 0.04, woodDark);
    for (const x of [-0.27, 0.27]) F.box(x, 0.21, 1.39, 0.146, 0.2, 0.043, CITY.slateDark);
  });
}

function palme(b) {
  const F = b.F;
  F.cyl(0, 0, 0, 0.12, 0.064, 1.95, wood);
  for (let j = 0; j < 9; j++) b.at(0, 1.9, 0, j * 2.4, () => {
    const y = j % 3 * 0.18;
    const col = mix(CITY.leafDark, CITY.leaf, j % 3 * 0.41);
    F.rod([0, 0, 0], [0, 0.21 + y, 0.43], 0.04, col, { r1: 0.136, seg: 5, caps: 'end' });
    F.rod([0, 0.21 + y, 0.43], [0, y - 0.23, 0.91], 0.136, col, { r1: 0.009, seg: 5 });
  });
}

function janus(b) {
  const F = b.F;
  F.ball(0, 0.65, 0, 0.71, steel, { sy: 1.08 });
  for (const a of [0, Math.PI]) b.at(0, 0, 0, a, () => {
    for (const k of [-1, 1]) {
      F.ball(k * 0.265, 0.81, 0.64, 0.083, ink, { sx: 1.35, sy: 0.48 });
      F.ball(k * 0.65, 0.69, 0, 0.134, steel, { sy: 1.41 });
    }
    F.ball(0, 0.65, 0.71, 0.095, steel, { sy: 2.07 });
    F.ball(0, 0.37, 0.655, 0.041, darkMetal, { sx: 4.1 });
  });
}

export const PLASTIK = {
  raben: { name: 'Rabenbaum', h: 3.7, draw: baum },
  hase: { name: 'Hase', h: 1.72, draw: hase },
  steinkugel: { name: 'Kugel', h: 2, draw: (b) => b.F.ball(0, 1, 0, 1, steel, { ws: b.lod ? 16 : 32, hs: 18 }) },
  lok: { name: 'Lokomobile', h: 2.3, draw: lok },
  dorf: { name: 'Dörfchen', h: 1, draw: dorf },
  fluke: { name: 'Fluke', h: 2.81, draw: fluke },
  janus: { name: 'Janus', h: 1.42, draw: janus },
  palme: { name: 'Palme', h: 2.47, draw: palme },
  seeauge: { name: 'Leuchtkuppel', h: 1, draw: (b) => {
    b.F.lathe(0, 0, 0, [[1.82, 0], [1.81, 0.21], [1.69, 0.44], [1.29, 0.69], [0.49, 0.88], [0.4, 1]], 0x30a686, { seg: 40 });
    for (const [r, y] of [[1.79, 0.29], [1.52, 0.55], [0.93, 0.79]]) b.F.torus(0, y, 0, r, 0.047, 0x89efd3);
  } },
};
