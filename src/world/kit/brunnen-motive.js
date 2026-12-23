// Kleine Motive der in plan/BRUNNEN.md dokumentierten Ortsbrunnen. Blickrichtung +z.
import { CITY, PAL } from './citycore.js';
import { krone } from './blumen.js';

const { gold, ink, wood, leaf } = CITY;
const { steel, darkMetal, stone } = PAL;
const weiss = CITY.ivory;
const motiv = (name, h, draw) => ({ name, h, draw });

// Geschwungene Hälse, Schwänze und Griffe. Jeder Knoten gibt auch die Dicke an.
function zug(F, punkte, farbe) {
  for (let i = 1; i < punkte.length; i++) {
    const p = punkte[i - 1];
    const q = punkte[i];
    F.rod(p.slice(0, 3), q.slice(0, 3), p[3], farbe, { r1: q[3], seg: 8 });
    F.ball(q[0], q[1], q[2], q[3], farbe, { ws: 8, hs: 5 });
  }
}
function reif(b, x, y, z, r, dicke, col, a = 0) {
  b.at(x, y, z, a, () => b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => b.F.torus(0, 0, 0, r, dicke, col)));
}

export const MOTIVE = {
  schwan: motiv('Schwan', 1.65, ({ F }) => {
    F.ball(0, 0.39, 0, 0.41, weiss, { sz: 1.7 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.33, 0.51, -0.07, 0.28, weiss, { sx: 0.49, sz: 2.4 });
      for (let i = 0; i < 5; i++) F.rod([k * 0.4, 0.42 + i * 0.047, 0.28], [0.25 * k, 0.54 + i * 0.089, -0.88], 0.097, weiss, { r1: 0.013 });
    }
    zug(F, [[0, 0.45, 0.4, 0.21], [0, 0.78, 0.57, 0.14], [0, 1.17, 0.41, 0.094], [0, 1.39, 0.47, 0.091], [0, 1.53, 0.65, 0.14]], weiss);
    F.rod([0, 1.5, 0.72], [0, 1.41, 1.01], 0.081, PAL.red, { r1: 0.027 });
    for (const s of [-1, 1]) F.ball(s * 0.12, 1.54, 0.71, 0.032, ink);
  }),
  seepferd: motiv('Seepferdchen', 2, ({ F }) => {
    const p = [];
    for (let i = 0; i <= 21; i++) {
      const a = i * 0.32;
      const r = 0.04 + i * 0.014;
      p.push([r * Math.cos(a) - 0.22, 0.35 + r * Math.sin(a), 0, 0.027 + i * 0.003]);
    }
    zug(F, [...p, [0.1, 0.8, 0, 0.142], [0, 1.07, 0, 0.24], [-0.16, 1.4, 0, 0.154], [-0.12, 1.65, 0, 0.18], [0.11, 1.72, 0, 0.21], [0.43, 1.52, 0, 0.082], [0.55, 1.49, 0, 0.105]], gold);
    for (let i = 0; i < 7; i++) F.rod([-0.15, 1.01 + i * 0.13, 0], [-0.53, 1.17 + i * 0.123, 0], 0.09, steel, { r1: 0.005 });
    for (const k of [-1, 1]) F.ball(0.16, 1.77, k * 0.19, 0.048, ink);
  }),
  libelle: motiv('Libelle', 1.83, ({ F }) => {
    F.rod([0, 0, 0], [0, 1.56, 0], 0.12, darkMetal, { r1: 0.046 });
    F.rod([0, 0.98, -1.26], [0, 1.53, 0.38], 0.035, steel, { r1: 0.13 });
    F.ball(0, 1.59, 0.42, 0.19, gold);
    for (const k of [-1, 1]) for (const j of [-1, 1]) {
      const v = [[0, 1.49, 0.14], [k * 1.4, 1.87, 0.67 * j], [k * 1.73, 1.92, 0.55 * j], [k * 1.46, 1.8, 0.26 * j], [0, 1.49, 0.14]];
      for (let i = 0; i < 4; i++) F.rod(v[i], v[i + 1], 0.052, steel);
      F.rod(v[0], v[2], 0.019, gold);
    }
  }),
  ringe: motiv('Eheringe', 1.87, (b) => {
    for (const k of [-1, 1]) reif(b, k * 0.57, 0.89, 0, 0.93, 0.127, gold, 0.55);
  }),
  bueste: motiv('Büste', 1.38, ({ F }) => {
    F.lathe(0, 0, 0, [[0.38, 0], [0.61, 0.33], [0.55, 0.47], [0.24, 0.64], [0.21, 0.86]], steel, { sz: 0.61, bottom: true });
    F.ball(0, 1.01, 0, 0.35, weiss, { sy: 1.11 });
    F.ball(0, 0.77, 0.21, 0.231, wood, { sy: 1.26 });
    F.ball(0, 0.99, 0.32, 0.093, weiss);
    for (const k of [-1, 1]) {
      F.ball(k * 0.14, 1.08, 0.32, 0.038, ink);
      F.ball(k * 0.14, 0.89, 0.34, 0.076, ink, { sx: 1.75 });
    }
  }),
  mainzerrad: motiv('Mainzer Rad', 1.82, (b) => {
    reif(b, 0, 0.91, 0, 0.8, 0.115, weiss);
    for (let i = 0; i < 3; i++) b.xf([0, 0.91, 0], [0, 0, i * Math.PI / 3], 1, () => b.F.box(0, -0.81, 0, 0.094, 1.62, 0.119, weiss));
    b.F.ball(0, 0.91, 0, 0.21, steel);
  }),
  becher: motiv('Henkelbecher', 0.29, (b) => {
    b.F.lathe(0, 0, 0, [[0.086, 0], [0.13, 0.29], [0.11, 0.29], [0.08, 0.02]], steel, { seg: 12 });
    reif(b, 0.12, 0.15, 0, 0.084, 0.019, steel);
  }),
  schwengel: motiv('Pumpenschwengel', 1.24, ({ F }) => {
    zug(F, [[0, 1.2, 0, 0.065], [0.24, 1.19, 0, 0.057], [0.46, 1.03, 0, 0.058], [0.65, 0.22, 0, 0.042], [0.81, 0.04, 0, 0.054]], darkMetal);
    F.ball(0.81, 0.04, 0, 0.091, wood);
  }),
  eimer: motiv('Eimer mit Henkel', 0.55, (b) => {
    b.F.lathe(0, 0, 0, [[0.149, 0], [0.2, 0.35], [0.18, 0.35], [0.13, 0.03]], wood, { seg: 10, facet: true, bottom: true });
    for (const y of [0.06, 0.28]) b.F.torus(0, y, 0, 0.15 + y / 7, 0.021, darkMetal);
    reif(b, 0, 0.33, 0, 0.206, 0.016, steel);
  }),
  tierkopf: motiv('Tierkopf', 0.64, ({ F }) => {
    F.ball(0, 0.27, 0, 0.26, steel);
    for (const k of [-1, 1]) {
      F.rod([k * 0.14, 0.4, 0], [k * 0.29, 0.64, 0], 0.11, steel, { r1: 0.01 });
      F.ball(k * 0.1, 0.34, 0.23, 0.04, ink);
    }
    F.ball(0, 0.19, 0.23, 0.16, darkMetal, { sz: 1.4 });
  }),
  taufe: motiv('Taufstein', 0.95, ({ F }) => F.lathe(0, 0, 0, [[0.61, 0], [0.59, 0.13], [0.31, 0.22], [0.31, 0.39], [0.84, 0.6], [0.91, 0.95], [0.73, 0.95], [0.66, 0.67]], stone, { seg: 8, facet: true })),
  feldstein: motiv('Findling', 0.81, ({ F }) => F.ball(0, 0.32, 0, 0.49, stone, { ws: 7, hs: 5, sx: 0.83, sz: 0.76 })),
  zierstock: motiv('Brunnenstock', 1.49, ({ F }) => {
    F.lathe(0, 0, 0, [[0.27, 0], [0.27, 0.15], [0.17, 0.18], [0.15, 0.91], [0.24, 1.01], [0.24, 1.12], [0.12, 1.16]], stone, { seg: 8, facet: true });
    F.ball(0, 1.3, 0, 0.19, stone);
  }),
  jakob: motiv('Pilgerstab', 1.89, (b) => {
    b.F.cyl(0, 0, 0, 0.052, 0.052, 1.81, wood);
    b.F.ball(0, 1.81, 0, 0.088, wood);
    for (let i = -4; i <= 4; i++) b.xf([0, 1, 0.08], [0, 0, i * 0.257], 1, () => b.F.ball(0, 0.19, 0, 0.072, weiss, { sy: 2.7 }));
  }),
  stern: motiv('Stern des Großen Wagens', 0.24, ({ F }) => F.ball(0, 0, 0, 0.24, ink, { lat: [0, Math.PI / 2], ws: 12, hs: 6 })),
  spirale: motiv('Spirale', 1.24, ({ F }) => {
    const p = Array.from({ length: 41 }, (_, i) => [0.26 * Math.sin(i * 0.39), 0.03 * i, 0.26 * Math.cos(i * 0.39), 0.043]);
    zug(F, p, steel);
  }),
  betonring: motiv('Rohrsegment', 1, ({ F }) => F.lathe(0, 0, 0, [[0.58, 0], [0.58, 1], [0.47, 1], [0.47, 0]], stone, { seg: 24 })),
  grotte: motiv('Grotte', 1.8, ({ F }) => {
    for (let i = -4; i <= 4; i++) F.rod([i * 0.44, 0, 0], [i * 0.44, 1.74 - Math.abs(i) * 0.2, 0], 0.34, stone, { seg: 6, caps: true });
  }),
  pergola: motiv('Pergola', 2.26, ({ F }) => {
    for (const x of [-1.76, 0, 1.76]) for (const z of [-0.42, 0.42]) F.cyl(x, 0, z, 0.128, 0.105, 2, weiss);
    for (const k of [-1, 1]) F.box(0, 1.96, k * 0.42, 4.12, 0.17, 0.16, wood);
    for (let i = -7; i <= 7; i++) F.box(i * 0.282, 2.12, 0, 0.121, 0.14, 1.48, wood);
  }),
  iris: motiv('Iris', 0.29, ({ F }) => {
    F.ball(0, 0, 0, 0.66, ink, { sy: 0.44 });
    F.torus(0, 0.04, 0, 0.68, 0.09, 0x00b8b2);
    F.torus(0, 0.04, 0, 0.87, 0.09, PAL.signBlue);
  }),
  uhr: motiv('Normaluhr', 2.62, (b) => {
    const F = b.F;
    F.cyl(0, 0, 0, 0.093, 0.069, 2.12, darkMetal);
    F.ball(0, 2.1, 0, 0.49, weiss, { sz: 0.21, ws: 18, hs: 10 });
    reif(b, 0, 2.1, 0, 0.48, 0.039, darkMetal);
    for (let i = 0; i < 12; i++) b.xf([0, 2.1, 0.098], [0, 0, i * Math.PI / 6], 1, () => F.box(0, 0.34, 0, 0.024, 0.081, 0.023, ink));
    for (const x of [-0.21, 0.28]) F.rod([0, 2.1, 0.12], [x, 2.27, 0.12], 0.028, ink);
  }),
  esche: motiv('Esche', 2.77, (b) => {
    b.F.cyl(0, 0, 0, 0.18, 0.09, 2.01, wood);
    const ballen = [];
    for (let i = 0; i < 7; i++) {
      const x = 0.65 * Math.cos(i * 2.4);
      const z = 0.53 * Math.sin(i * 2.4);
      const y = 1.42 + i * 0.144;
      b.F.rod([0, y - 0.61, 0], [x, y, z], 0.08, wood);
      ballen.push([x, y, z, 0.52]);
    }
    krone(b, ballen);
  }),
  blatt: motiv('Blattschale', 0.23, ({ F }) => F.lathe(0, 0, 0, [[0, 0], [0.43, 0.06], [0.57, 0.23], [0.51, 0.23], [0.38, 0.12]], leaf, { sz: 1.45 })),
  heide: motiv('Heidekraut', 1.27, ({ F }) => {
    for (let i = -3; i <= 3; i++) {
      const h = 1.26 - Math.abs(i) * 0.15;
      F.rod([0, 0, 0], [i * 0.19, h, 0], 0.029, leaf);
      for (let j = 0; j < 5; j++) F.ball(i * 0.19 * (1 - 0.085 * j), h * (1 - 0.085 * j), 0, 0.072, (j + i) % 2 ? 0xb454af : 0x9338ae, { ws: 6, hs: 4 });
    }
  }),
};
