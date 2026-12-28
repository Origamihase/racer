// Kleine Plastiken und die sichtbaren Beschläge der Wasserspiele. Blick in Richtung +z.
import { CITY, PAL } from './citycore.js';

const { gold, wood, ink } = CITY;
const { stone, darkMetal: eisen, steel } = PAL;
const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((w) => w / l);
};
const form = (name, h, draw) => ({ name, h, draw });
const seiten = [-1, 1];
// Naht und schwarze Felder des Fußballs
const NAHT = 0x8d9096;
const LEDER = 0x23262b;

function vogel(F, y, z, r, schnabel) {
  F.ball(0, y, z, r, stone);
  F.rod([0, y, z + r * 0.6], [0, y - 0.04, z + schnabel], r * 0.48, gold, { r1: 0.015 });
  for (const k of seiten) F.ball(k * r * 0.87, y + 0.04, z + r * 0.42, r * 0.14, ink);
}
function vierbeiner(F, h) {
  F.ball(0, h, 0, 0.33, stone, { sx: 0.86, sz: 1.83 });
  for (const k of seiten) for (const l of seiten) {
    F.rod([k * 0.16, h, l * 0.3], [k * 0.18, 0.04, l * 0.36], 0.096, stone, { r1: 0.054 });
    F.ball(k * 0.18, 0.05, l * 0.38, 0.092, eisen, { sy: 0.64 });
  }
}

// Die 32 Felder eines Fußballs als Eckenlisten auf der Einheitskugel: Kappt man die zwölf Ecken eines Ikosaeders auf einem
// Drittel jeder Kante, werden aus ihnen Fünfecke (schwarz) und aus seinen zwanzig Dreiecken Sechsecke (weiß). Das erste
// Fünfeck schaut nach vorn und ein wenig nach oben.
const BALLFELDER = (() => {
  const [vorn, hoch] = [Math.cos(0.35), Math.sin(0.35)];
  const spitze = (h, a) => {
    const q = Math.sqrt(1 - h * h);
    const [x, y] = [q * Math.sin(a), q * Math.cos(a)];
    return [x, y * vorn + h * hoch, h * vorn - y * hoch];
  };
  const kreis = (h, a0) => [0, 1, 2, 3, 4].map((i) => spitze(h, a0 + (i * 2 * Math.PI) / 5));
  const [v, o, u, h] = [[spitze(1, 0)], kreis(Math.sqrt(0.2), 0), kreis(-Math.sqrt(0.2), Math.PI / 5), [spitze(-1, 0)]];
  const auf = (a, b) => norm(a.map((w, i) => 2 * w + b[i]));
  const fuenf = (m, rund) => rund.map((n) => auf(m, n));
  const sechs = (a, b, c) => [auf(a, b), auf(b, a), auf(b, c), auf(c, b), auf(c, a), auf(a, c)];
  const felder = [{ schwarz: true, ecken: fuenf(v[0], o) }, { schwarz: true, ecken: fuenf(h[0], u) }];
  for (let i = 0; i < 5; i++) {
    const [n, z] = [(i + 1) % 5, (i + 4) % 5];
    felder.push(
      { schwarz: true, ecken: fuenf(o[i], [v[0], o[n], u[i], u[z], o[z]]) },
      { schwarz: true, ecken: fuenf(u[i], [h[0], u[z], o[i], o[n], u[n]]) },
      { ecken: sechs(v[0], o[i], o[n]) },
      { ecken: sechs(h[0], u[i], u[n]) },
      { ecken: sechs(o[i], u[i], o[n]) },
      { ecken: sechs(u[i], u[n], o[n]) },
    );
  }
  return felder;
})();

/**
 * Fußball um (0, r, 0): jedes Feld leicht gewölbt, dazwischen eine vertiefte Naht. Die Felder liegen in der Kugel, nichts
 * steht heraus. (Bis zum 28.12.2026 steckten elf schwarze Kugeln in einer weißen; Michael: „Eher nach Eiscreme mit
 * Schokosplittern drauf.“) Aus der Ferne (nah: false) flache Felder ohne Naht.
 */
function lederball(F, r, nah) {
  for (const { schwarz, ecken } of BALLFELDER) {
    const mitte = norm(ecken.reduce((s, e) => s.map((w, i) => w + e[i]), [0, 0, 0]));
    const rand = nah ? ecken.flatMap((e, i) => [e, norm(e.map((w, j) => w + ecken[(i + 1) % ecken.length][j]))]) : ecken;
    const n = rand.length;
    const P = [0, r, 0].map((w, i) => w + mitte[i] * r);
    const N = [...mitte];
    // t: Anteil des Wegs von der Mitte des Felds zum Rand, k: Abstand vom Mittelpunkt des Balls, kipp: Wölbung im Licht
    const ring = (t, k, kipp) => {
      for (const e of rand) {
        const d = norm(e.map((w, i) => mitte[i] + (w - mitte[i]) * t));
        P.push(d[0] * r * k, r + d[1] * r * k, d[2] * r * k);
        N.push(...norm(d.map((w, i) => w + (w - mitte[i]) * kipp)));
      }
    };
    const band = (a, b) => rand.flatMap((_, i) => {
      const j = (i + 1) % n;
      return [a + i, b + i, b + j, a + i, b + j, a + j];
    });
    const faecher = rand.flatMap((_, i) => [0, 1 + i, 1 + ((i + 1) % n)]);
    const farbe = schwarz ? LEDER : CITY.ivory;
    if (!nah) {
      ring(1, 1, 0);
      F.mesh(P, N, faecher, farbe);
      continue;
    }
    const innen = schwarz ? 0.95 : 0.96;
    ring(0.6, 1, 0);
    ring(innen, 0.993, 0.5);
    F.mesh(P, N, [...faecher, ...band(1, 1 + n)], farbe);
    P.length = N.length = 0;
    ring(innen, 0.993, 0);
    ring(1, 0.972, 0);
    F.mesh(P, N, band(0, n), NAHT);
  }
}

export const SKULPTUREN = {
  putto: form('Putto', 1, ({ F }) => {
    // Flaches Relief mit Locken und einem Gefäß vor der Brust.
    F.ball(0, 0.53, 0, 0.166, stone, { sy: 1.48, sz: 0.53 });
    F.ball(0, 0.82, 0.012, 0.142, stone, { sz: 0.73 });
    for (let j = -3; j <= 3; j++) F.ball(0.13 * Math.sin(j * 0.46), 0.81 + 0.13 * Math.cos(j * 0.46), 0.039, 0.057, stone, { k: 0.81 });
    for (const k of seiten) {
      F.ball(k * 0.051, 0.82, 0.112, 0.014, eisen);
      F.rod([k * 0.079, 0.36, 0], [k * 0.17, 0.052, 0.012], 0.074, stone, { r1: 0.04 });
      F.ball(k * 0.174, 0.047, 0.031, 0.047, stone, { sz: 1.35 });
      F.rod([k * 0.118, 0.67, 0], [k * 0.177, 0.46, 0.081], 0.059, stone);
      F.rod([k * 0.177, 0.46, 0.081], [k * 0.058, 0.48, 0.187], 0.053, stone);
    }
    F.ball(0, 0.49, 0.134, 0.108, eisen);
    F.rod([0, 0.49, 0.16], [0, 0.46, 0.278], 0.053, gold);
  }),
  rost: form('Schachtrost', 0.1, ({ F }) => {
    F.torus(0, 0.05, 0, 0.61, 0.05, eisen);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.15;
      F.box(x, 0.05, 0, 0.044, 0.073, 2 * Math.sqrt(0.61 ** 2 - x ** 2), eisen);
    }
    F.box(0, 0.03, 0, 1.21, 0.06, 0.045, eisen);
  }),
  schwimmer: form('Schwimmring', 0.19, ({ F }) => F.torus(0, 0, 0, 0.43, 0.095, steel)),
  robbe: form('Seehund', 1.09, ({ F }) => {
    F.ball(0, 0.28, 0, 0.29, stone, { sz: 1.93 });
    F.rod([0, 0.28, 0.34], [0, 0.83, 0.42], 0.29, stone, { r1: 0.164 });
    F.ball(0, 0.84, 0.48, 0.249, stone);
    F.ball(0, 0.85, 0.69, 0.137, steel);
    F.ball(0, 0.91, 0.79, 0.064, ink);
    for (const k of seiten) {
      F.ball(k * 0.14, 0.92, 0.67, 0.041, ink);
      F.ball(k * 0.28, 0.11, 0.29, 0.19, steel, { sy: 0.41, sz: 1.21 });
      F.ball(k * 0.12, 0.22, -0.56, 0.14, steel, { sy: 0.41, sz: 1.86 });
    }
  }),
  delphin: form('Delfin', 1.26, ({ F }) => {
    F.rod([0, 0.09, -0.39], [0, 0.77, -0.14], 0.109, steel, { r1: 0.23 });
    F.ball(0, 0.86, 0.12, 0.29, stone, { sz: 1.52 });
    F.rod([0, 0.82, 0.3], [0, 0.81, 0.79], 0.126, stone, { r1: 0.046 });
    F.rod([0, 0.99, -0.06], [0, 1.28, -0.21], 0.14, steel, { r1: 0.013 });
    for (const k of seiten) {
      F.ball(k * 0.198, 0.91, 0.41, 0.039, ink);
      F.rod([0, 0.11, -0.36], [k * 0.39, 0.03, -0.57], 0.122, stone, { r1: 0.017 });
      F.rod([0, 0.81, 0.16], [k * 0.49, 0.58, -0.18], 0.127, stone, { r1: 0.024 });
    }
  }),
  kirschen: form('Kirschen', 0.94, ({ F }) => {
    for (const k of seiten) {
      F.ball(k * 0.23, 0.23, 0, 0.237, 0xd8273b);
      F.rod([k * 0.23, 0.37, 0], [0, 0.91, 0], 0.024, wood);
    }
    F.ball(-0.15, 0.87, 0.01, 0.118, CITY.leaf, { sx: 1.97, sy: 0.57 });
  }),
  fussball: form('Fußball', 0.5, ({ F, lod }) => lederball(F, 0.25, !lod)),
  prisma: form('Prisma', 2, ({ F }) => {
    F.cyl(0, 0, 0, 0.26, 0.13, 1.81, PAL.water, { seg: 4, facet: true });
    F.cyl(0, 1.81, 0, 0.13, 0, 0.19, 0xd3f9ff, { seg: 4, facet: true });
  }),

  taube: form('Taube', 0.79, ({ F }) => {
    F.ball(0, 0.29, 0, 0.271, stone, { sz: 1.53 });
    vogel(F, 0.61, 0.26, 0.193, 0.29);
    for (const k of seiten) F.rod([k * 0.18, 0.24, 0.09], [k * 0.51, 0.77, -0.37], 0.16, steel, { r1: 0.042 });
  }),
  salzkorb: form('Salzkorb', 1, ({ F }) => {
    F.cyl(0, 0, 0, 0.43, 0.51, 0.76, wood);
    for (let j = 0; j < 5; j++) F.torus(0, j * 0.16 + 0.08, 0, 0.44 + j * 0.017, 0.04, steel);
    F.ball(0, 0.74, 0, 0.49, stone, { sy: 0.51 });
  }),
  muehlrad: form('Mühlstein', 0.34, ({ F }) => {
    F.lathe(0, 0, 0, [[0.119, 0], [0.71, 0], [0.71, 0.32], [0.68, 0.34], [0.116, 0.34], [0.116, 0]], stone, { top: false });
  }),
  propeller: form('Propeller', 1.09, (b) => {
    b.F.cyl(0, 0, 0, 0.31, 0.18, 1.09, wood);
    for (let j = 0; j < 4; j++) b.at(0, 0, 0, j * Math.PI / 2, () => {
      b.xf([0, 0.56, 0.84], [0.22, 0, 0.48], 1, () => b.F.ball(0, 0, 0, 0.59, stone, { sy: 0.14, sz: 1.49, ws: 14, hs: 7 }));
    });
  }),
  schildkroete: form('Schildkröte', 0.71, ({ F }) => {
    F.ball(0, 0.28, 0, 0.43, wood, { sy: 0.91, sz: 1.26, ws: 9, hs: 5 });
    F.torus(0, 0.26, 0, 0.426, 0.054, gold);
    F.ball(0, 0.27, 0.57, 0.161, stone);
    for (const k of seiten) {
      F.ball(k * 0.11, 0.34, 0.68, 0.025, ink);
      for (const s of seiten) F.ball(k * 0.32, 0.11, s * 0.24, 0.119, stone, { sx: 1.39 });
    }
  }),
  schnecke: form('Schnecke', 1, (b) => {
    b.F.ball(0, 0.14, 0, 0.2, steel, { sy: 0.71, sz: 3.14 });
    b.F.ball(0, 0.54, -0.17, 0.43, wood, { sx: 0.68 });
    b.F.rod([0, 0.12, 0.39], [0, 0.51, 0.58], 0.141, stone, { r1: 0.12 });
    for (const k of seiten) {
      b.F.rod([0, 0.49, 0.58], [k * 0.141, 0.78, 0.65], 0.021, stone);
      b.F.ball(k * 0.141, 0.78, 0.65, 0.042, stone);
      b.xf([k * 0.263, 0.54, -0.17], [0, 0, Math.PI / 2], 1, () => b.F.torus(0, 0, 0, 0.18, 0.037, gold));
    }
  }),
  schlange: form('Schlange', 0.65, ({ F }) => {
    for (let j = 0; j < 3; j++) F.torus(0, j * 0.106 + 0.075, 0, 0.35 - j * 0.063, 0.079, stone);
    F.rod([0.19, 0.24, 0], [0.11, 0.57, 0.19], 0.071, stone);
    F.ball(0.11, 0.57, 0.19, 0.107, steel, { sz: 1.61 });
  }),
  echse: form('Eidechse', 0.32, ({ F }) => {
    F.ball(0, 0.15, 0, 0.159, stone, { sz: 2.71 });
    F.ball(0, 0.19, 0.412, 0.13, stone, { sz: 1.45 });
    F.rod([0, 0.124, -0.31], [0.273, 0.051, -0.89], 0.081, stone, { r1: 0.012 });
    for (const k of seiten) for (const s of seiten) F.rod([0, 0.14, s * 0.17], [k * 0.34, 0.034, s * 0.32], 0.059, steel, { r1: 0.033 });
  }),

  ziege: form('Ziege', 1.37, ({ F }) => {
    vierbeiner(F, 0.57);
    F.rod([0, 0.53, 0.34], [0, 0.96, 0.51], 0.22, stone, { r1: 0.15 });
    F.ball(0, 0.98, 0.55, 0.2, stone);
    F.rod([0, 0.99, 0.58], [0, 0.91, 0.84], 0.14, stone, { r1: 0.085 });
    F.rod([0, 0.88, 0.77], [0, 0.59, 0.72], 0.068, wood, { r1: 0.007 });
    F.rod([0, 0.62, -0.5], [0, 0.88, -0.68], 0.08, stone, { r1: 0.023 });
    for (const k of seiten) {
      F.ball(k * 0.14, 1.02, 0.67, 0.036, ink);
      F.rod([0.11 * k, 1, 0.54], [0.37 * k, 1.07, 0.45], 0.082, stone, { r1: 0.012 });
      F.rod([k * 0.1, 1.13, 0.51], [k * 0.13, 1.32, 0.42], 0.064, wood, { r1: 0.046 });
      F.rod([k * 0.13, 1.32, 0.42], [k * 0.17, 1.39, 0.24], 0.047, wood, { r1: 0.008 });
    }
  }),
  schwein: form('Schwein', 0.86, ({ F }) => {
    vierbeiner(F, 0.39);
    F.ball(0, 0.47, 0.51, 0.28, stone);
    F.ball(0, 0.41, 0.76, 0.117, wood, { sy: 0.72 });
    for (const s of seiten) {
      F.ball(s * 0.05, 0.42, 0.862, 0.02, ink);
      F.ball(s * 0.14, 0.54, 0.738, 0.033, ink);
      F.rod([s * 0.17, 0.61, 0.5], [s * 0.25, 0.85, 0.54], 0.117, stone, { r1: 0.012 });
    }
  }),
  greif: form('Greif', 1.52, ({ F }) => {
    vierbeiner(F, 0.48);
    F.rod([0, 0.54, 0.35], [0, 1.05, 0.49], 0.27, stone, { r1: 0.17 });
    vogel(F, 1.09, 0.51, 0.21, 0.51);
    for (const k of seiten) {
      F.rod([0.11 * k, 1.18, 0.41], [0.16 * k, 1.4, 0.29], 0.09, gold, { r1: 0.002 });
      for (let i = 0; i < 6; i++) F.rod([k * (0.21 - i * 0.013), 0.57, 0.27 - i * 0.04], [k * 0.36, 1.52 - i * 0.14, -0.41 - i * 0.082], 0.12, i % 2 ? stone : steel, { r1: 0.004 });
    }
  }),
  ente: form('Ente', 0.82, ({ F }) => {
    F.ball(0, 0.27, 0, 0.27, stone, { sz: 1.73 });
    F.rod([0, 0.23, -0.25], [0, 0.48, -0.52], 0.13, steel, { r1: 0.035 });
    F.ball(0, 0.48, 0.23, 0.146, steel, { sy: 1.42 });
    vogel(F, 0.64, 0.3, 0.18, 0.32);
    F.ball(0, 0.59, 0.52, 0.105, gold, { sy: 0.38, sz: 1.21 });
    for (const k of seiten) F.ball(k * 0.21, 0.29, -0.05, 0.139, wood, { sx: 0.51, sz: 2.23 });
  }),
  reiher: form('Reiher', 1.63, ({ F }) => {
    for (const k of seiten) F.rod([k * 0.09, 0, 0], [k * 0.07, 0.84, -0.06], 0.037, eisen);
    F.ball(0, 0.84, 0, 0.213, stone, { sz: 2 });
    F.rod([0, 0.83, 0.29], [0, 1.22, 0.11], 0.123, stone, { r1: 0.065 });
    F.rod([0, 1.19, 0.11], [0, 1.53, 0.29], 0.073, stone, { r1: 0.055 });
    vogel(F, 1.52, 0.29, 0.12, 0.6);
  }),
  pfau: form('Pfau', 1.98, ({ F }) => {
    F.ball(0, 0.33, 0, 0.33, stone, { sz: 1.84 });
    F.rod([0, 0.31, 0.34], [0, 1.38, 0.16], 0.31, stone, { r1: 0.109 });
    F.rod([0, 1.32, 0.16], [0, 1.77, 0.39], 0.109, stone, { r1: 0.16 });
    vogel(F, 1.78, 0.41, 0.18, 0.51);
  }),
  kroete: form('Kröte', 0.63, ({ F }) => {
    F.ball(0, 0.22, 0, 0.29, wood, { sz: 1.26 });
    F.ball(0, 0.31, 0.22, 0.32, stone, { sy: 0.63 });
    for (const k of seiten) {
      F.ball(k * 0.18, 0.5, 0.32, 0.113, stone);
      F.ball(k * 0.18, 0.51, 0.41, 0.054, ink);
      F.ball(k * 0.26, 0.146, -0.13, 0.163, wood, { sz: 1.62 });
      F.rod([k * 0.22, 0.24, 0.22], [k * 0.33, 0.04, 0.39], 0.062, stone);
    }
  }),
  urne: form('Vase', 1.02, ({ F }) => {
    F.lathe(0, 0, 0, [[0.35, 0], [0.35, 0.08], [0.14, 0.16], [0.14, 0.24], [0.38, 0.36], [0.42, 0.5], [0.31, 0.7], [0.26, 0.84], [0.43, 0.94], [0.43, 1], [0.29, 1]], stone);
    for (const k of seiten) F.ball(k * 0.39, 0.68, 0, 0.095, gold, { sy: 2.41 });
  }),
  armillarsphaere: form('Ringkugel', 0.56, (b) => {
    const { F } = b;
    for (let j = 0; j < 4; j++) b.xf([0, 0.214, 0], [Math.PI / 2, j * Math.PI / 4, 0], 1, () => F.torus(0, 0, 0, 0.212, 0.021, stone));
    for (const y of [0.147, 0.28]) F.torus(0, y, 0, 0.211, 0.031, stone);
    F.cyl(0, 0.41, 0, 0.057, 0.041, 0.15, stone);
  }),
  ablaufrost: form('Ablaufrost', 0.035, ({ F }) => {
    F.box(0, 0, 0, 0.43, 0.019, 0.31, eisen);
    for (let j = -4; j <= 4; j++) F.box(j * 0.048, 0.019, 0, 0.027, 0.016, 0.31, steel);
  }),
  duesenkranz: form('Düsenkranz', 0.11, ({ F }) => {
    F.cyl(0, 0, 0, 0.39, 0.36, 0.061, eisen);
    for (const r of [0.18, 0.362]) F.torus(0, 0.067, 0, r, 0.022, steel);
    for (let j = 0; j < 16; j++) F.cyl(0.29 * Math.sin(j * Math.PI / 8), 0.061, 0.29 * Math.cos(j * Math.PI / 8), 0.065, 0.062, 0.049, steel, { seg: 8 });
  }),
  rosette: form('Düsenrosette', 0.11, ({ F }) => {
    F.cyl(0, 0, 0, 0.28, 0.23, 0.075, steel, { seg: 12 });
    F.torus(0, 0.083, 0, 0.16, 0.026, gold);
    for (let j = 0; j < 8; j++) F.ball(0.207 * Math.sin(j * Math.PI / 4), 0.073, 0.207 * Math.cos(j * Math.PI / 4), 0.028, ink, { ws: 5, hs: 3 });
  }),
  kelch: form('Wasserkelch', 1.4, ({ F }) => F.lathe(0, 0, 0, [[0.22, 0], [0.16, 0.5], [0.22, 0.88], [0.54, 1.1], [1.32, 1.31], [1.34, 1.4], [1.26, 1.4], [0.28, 1.13]], steel)),
  spitze: form('Spitze', 0.65, ({ F }) => F.cyl(0, 0, 0, 0.29, 0.013, 0.65, stone, { seg: 4, a0: Math.PI / 4, bottom: true })),
  rohr: form('Auslauf', 0.15, ({ F }) => {
    F.rod([0, 0, 0], [0, 0, 0.41], 0.06, eisen);
    F.rod([0, 0, 0.32], [0, 0, 0.42], 0.075, gold, { caps: true });
    F.rod([0, 0, 0.42], [0, 0, 0.426], 0.047, ink, { caps: true });
  }),
  sparren: form('Hanauer Wappen', 0.62, ({ F }) => {
    F.extrude([[-0.27, 0.62], [-0.27, 0.22], [0, 0], [0.27, 0.22], [0.27, 0.62]], 0, 0.06, gold);
    for (let j = 0; j < 3; j++) for (const k of seiten) {
      const y = 0.29 + 0.13 * j;
      F.rod([0, y, 0.069], [k * 0.206, y - 0.122, 0.069], 0.037, PAL.red);
    }
  }),
  schild: form('Wappenschild', 0.62, ({ F }) => {
    F.extrude([[-0.27, 0.62], [-0.27, 0.22], [0, 0], [0.27, 0.22], [0.27, 0.62]], 0, 0.06, steel);
    F.box(0, 0.13, 0.063, 0.08, 0.44, 0.033, gold);
    F.box(0, 0.34, 0.063, 0.44, 0.08, 0.033, gold);
  }),
  samen: form('Pusteblumenkern', 0.43, ({ F }) => {
    F.ball(0, 0, 0, 0.21, steel);
    F.torus(0, 0, 0, 0.19, 0.048, gold);
  }),
  kette: form('Kette', 1, (b) => {
    for (let i = 0; i < 8; i++) b.xf([0, 0.1 + i * 0.12, 0], [Math.PI / 2, i * Math.PI / 2, 0], 1, () => b.F.torus(0, 0, 0, 0.079, 0.019, eisen));
  }),
  deckel: form('Bohlendeckel', 0.14, ({ F }) => {
    for (let i = -3; i <= 3; i++) F.box(0, 0, i * 0.3, 2.5, 0.132, 0.29, wood, { k: 0.86 + 0.12 * (i % 2) });
  }),
  salzspule: form('Salinenringe', 1.8, ({ F }) => {
    for (let j = 0; j < 12; j++) F.torus(0, 0.08 + j * 0.15, 0, 0.52, 0.081, steel);
  }),
  dreieck: form('Dreiecksplatte', 2.26, ({ F }) => F.extrude([[-0.97, 2.26], [0.98, 1.91], [-0.16, 0]], -0.081, 0.081, stone)),
  manometer: form('Manometer', 0.4, (b) => {
    const { F } = b;
    b.xf([0, 0.2, 0], [Math.PI / 2, 0, 0], 1, () => {
      F.cyl(0, -0.07, 0, 0.21, 0.21, 0.14, ink, { bottom: true });
      F.cyl(0, 0.07, 0, 0.18, 0.18, 0.02, CITY.ivory);
    });
    F.rod([0, 0.2, 0.097], [0.09, 0.31, 0.097], 0.014, PAL.red);
    F.ball(0, 0.2, 0.1, 0.032, ink);
  }),
  hoerner: form('Hörnerpaar', 1, ({ F }) => {
    for (const k of seiten) {
      let a = [0, 0, 0];
      for (let i = 1; i <= 10; i++) {
        const t = i * Math.PI / 20;
        const z = [k * 1.27 * Math.sin(t), 1 - Math.cos(t), 0];
        F.rod(a, z, 0.091 - i * 0.007, PAL.rust, { r1: 0.083 - i * 0.007 });
        a = z;
      }
    }
  }),
  lichter: form('Lichterbögen', 1.64, ({ F }) => {
    for (const k of seiten) for (let i = 0; i <= 2; i++) {
      const r = 0.43 + i * 0.34;
      const h = 1.58 - i * 0.25;
      let a = [0, h, 0];
      for (let j = 1; j <= 17; j++) {
        const t = j * Math.PI / 27;
        const z = [k * r * Math.sin(t), h * (Math.cos(t) + 0.42) / 1.42, 0.09 * i];
        F.rod(a, z, 0.034, gold);
        F.ball(...z, 0.06, 0xfff1a3, { ws: 7, hs: 4 });
        a = z;
      }
    }
  }),
  // Am Ostereier-Wanderweg laufen sechs bunte Bögen über dem weißen Ring zusammen.
  osterbogen: form('Osterbögen', 1.77, ({ F, lod }) => {
    const farben = [PAL.gold, 0x4ca3fa, 0xe84166, PAL.chalk, PAL.orange, 0xce74d9];
    const n = lod ? 6 : 12;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      for (let j = 0; j < n; j++) {
        const t = j * Math.PI / (2 * n);
        const x = Math.sin(a) * Math.cos(t);
        const z = Math.cos(a) * Math.cos(t);
        const y = Math.sin(t);
        F.ball(x * 1.12, y * 1.55, z * 1.12, lod ? 0.21 : 0.14, PAL.fir, { ws: 7, hs: 4 });
        F.ball(x * 1.22, y * 1.68, z * 1.22, 0.083, farben[(i + 5 * j) % 6], { sy: 1.33, ws: 6, hs: 4 });
      }
    }
    F.ball(0, 1.68, 0, 0.109, PAL.gold, { sy: 1.31 });
  }),
  petrusbaum: form('Petrusstele', 2.64, (b) => {
    const { F } = b;
    for (let j = 0; j < 5; j++) b.at(0, 0, 0, j * 2 * Math.PI / 5, () => {
      F.rod([0, 0, 0.239], [0, 0.96, 0.078], 0.086, steel, { seg: 5, r1: 0.057 });
      const y = 1.86 + 0.35 * Math.sin(2.24 * j);
      F.rod([0, 0.88, 0.078], [0, y, 0.27], 0.087, steel, { seg: 5 });
      F.box(0, y - 0.31, 0.27, 0.163, 0.39, 0.168, eisen);
      F.ball(0, y + 0.18, 0.27, 0.133, steel, { ws: 7, hs: 5 });
    });
    F.cyl(0, 0.12, 0, 0.14, 0.097, 2.46, eisen, { seg: 7 });
    F.rod([-0.32, 2.45, 0], [0.32, 2.45, 0], 0.058, steel);
  }),
  gussdeckel: form('Gussdeckel', 0.23, (b) => {
    const { F } = b;
    F.cyl(0, 0, 0, 1.29, 1.27, 0.12, eisen);
    for (const r of [0.61, 0.81, 1.19]) F.torus(0, 0.12, 0, r, 0.024, steel);
    // Auf dem Original liegen drei Schrauben im geriffelten äußeren Ring.
    for (let i = 0; i < 36; i++) b.at(0, 0, 0, i * Math.PI / 18 + 0.16, () => {
      if (i % 12 === 0) {
        F.cyl(0, 0.12, 0.99, 0.136, 0.132, 0.042, steel);
        F.cyl(0, 0.16, 0.99, 0.089, 0.089, 0.07, eisen, { seg: 6 });
      } else {
        for (const k of seiten) F.rod([0, 0.122, 1.15], [k * 0.072, 0.122, 0.86], 0.015, steel, { seg: 4 });
      }
      if (i % 9 !== 0) F.box(0, 0.12, 0.71, 0.052, 0.018, 0.11, steel);
    });
    for (const k of seiten) F.box(0, 0.12, k * 0.33, 0.54, 0.016, 0.058, ink);
  }),
  reigen: form('Reigen', 1.76, ({ F }) => {
    // Die Arme der äußeren Figuren reichen bis zu den Händen der mittleren.
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.88;
      const z = i * i * 0.21;
      const h = i === 1 ? 0.93 : 1;
      F.ball(x, 1.52 * h, z, 0.187, stone, { sy: 1.19 });
      F.ball(x, 1.61 * h, z - 0.06, 0.194, eisen, { sy: 0.87 });
      F.ball(x, 1.5 * h, z + 0.176, 0.039, stone, { sz: 1.19 });
      for (const k of seiten) F.ball(x + k * 0.069, 1.56 * h, z + 0.17, 0.019, ink);
      F.cyl(x, 1.21 * h, z, 0.1, 0.09, 0.21, stone);
      F.ball(x, 1.02 * h, z, 0.241, stone, { sy: 1.42, sz: 0.68 });
      if (i !== -1) F.cyl(x, 0.54 * h, z, 0.349, 0.17, 0.43 * h, stone, { seg: 10, facet: true, bottom: true });
      for (const k of seiten) {
        const knie = [x + k * 0.149, 0.46, z + k * 0.118];
        const fuss = [x + k * 0.23, 0.064, z - k * 0.14];
        F.rod([x + k * 0.09, 0.81 * h, z], knie, 0.107, stone, { r1: 0.077 });
        F.rod(knie, fuss, 0.081, stone, { r1: 0.053 });
        F.ball(fuss[0], 0.067, fuss[2] + 0.037, 0.079, eisen, { sz: 1.71, sy: 0.8 });
        const hand = [x + k * 0.44, i === k ? 0.74 : 1, i === k ? 0.53 : 0.11];
        const ellen = [x + k * 0.317, 0.92 * h, z];
        F.rod([x + k * 0.14, 1.21 * h, z], ellen, 0.079, stone, { caps: true });
        F.rod(ellen, hand, 0.061, stone, { caps: true });
        F.ball(...hand, 0.073, stone);
      }
    }
  }),
  osterkrone: form('Osterkrone', 2, ({ F }) => {
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      for (let j = 0; j < 13; j++) {
        const t = j * Math.PI / 26;
        const x = Math.sin(a) * Math.cos(t);
        const z = Math.cos(a) * Math.cos(t);
        F.ball(x * 1.76, 1.94 * Math.sin(t), z * 1.76, 0.16, CITY.leaf, { ws: 7, hs: 5 });
        F.ball(x * 1.89, 2.06 * Math.sin(t), z * 1.89, 0.087, j % 3 ? PAL.gold : PAL.orange, { sy: 1.28, ws: 7, hs: 5 });
      }
    }
    F.ball(0, 2.04, 0, 0.157, gold, { sy: 1.32 });
  }),
};
