// Leipzig. Die Farben der Quader, die Stufen und die Figuren folgen den Fotos in plan/ORTE.md.
import { arch } from './town.js';
import { TAU } from './wahrzeichen-formen.js';

const VSL = { stein: 0x91867b, sockel: 0x81766b, rand: 0xb5a696, schatten: 0x5c514b, figur: 0xb0a18d, licht: 0xcaba9e, glas: 0x394251 };

/** Einer der zwölf Wächter. Beide Hände ruhen auf dem Schwert, der Kopf neigt sich nach vorn. */
function waechter(b) {
  const { F } = b;
  const { figur, licht, schatten } = VSL;
  F.extrude([[-2.8, 0], [2.8, 0], [2.35, 7.6], [3.15, 11.6], [2, 13.2], [-2, 13.2], [-3.15, 11.6], [-2.35, 7.6]], -1.6, 1, figur, { caps: 'f', g: [0.72, 1.05] });
  F.lathe(0, 12.9, 0.9, [[0.92, 0], [1.65, 1.1], [1.46, 3.28], [0.8, 3.8]], licht, { seg: b.lod ? 5 : 8, g: [0.6, 1] });
  F.box(0, 0.1, 1.27, 0.93, 8, 0.78, licht);
  F.box(0, 7.95, 1.66, 4, 0.65, 0.83, schatten);
  for (const s of [-1, 1]) {
    F.box(s * 1.7, 8.6, 1.28, 2.62, 1.9, 1.62, figur, { g: [0.67, 1.09] });
    if (b.lod) continue;
    F.lathe(s * 2.65, 8.65, 0.41, [[1.14, 0], [1.36, 3], [0.73, 4.12]], figur, { seg: 6 });
    F.box(s * 0.63, 8.73, 2.06, 1.2, 1.6, 0.94, licht);
    F.box(s * 1.75, 0.17, 1, 0.74, 6.9, 0.62, figur, { g: [0.7, 1] });
  }
  if (!b.lod) {
    F.box(0, 14.27, 2.23, 1.9, 0.49, 0.5, schatten);
    F.box(0, 13.85, 2.52, 0.41, 1.16, 0.45, licht);
  }
}

/** Flaches Relief, zwei Reihen versetzter Silhouetten auf jeder Seite des Erzengels. */
function leipzigRelief(b) {
  const { F } = b;
  const { sockel, rand, figur, licht, schatten } = VSL;
  F.rect(0, 4.6, 0.11, 68, 17.4, schatten);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = s * (8.5 + 4.45 * i);
      const h = 7.6 - Math.abs(2 - i) * 0.62;
      for (let j = 0; j < (b.lod ? 1 : 2); j++) {
        const y = j ? 5.2 : 12;
        const z = j ? 1.99 : 0.85;
        const c = j ? figur : sockel;
        const tx = x + s * (j ? -0.8 : 0);
        const hoch = h + (i % 2) * 0.72;
        F.extrude([[tx - 2.1, y], [tx + 2.1, y], [tx + 2, y + hoch - 2.2], [tx, y + hoch - 1.1], [tx - 2, y + hoch - 2.2]], z - 1.31, z, c, { caps: 'f' });
        F.lathe(tx, y + hoch - 1.45, z - 0.21, [[0.92, 0], [1.31, 1.17], [0.69, 2.6]], j ? licht : rand, { seg: b.lod ? 4 : 6 });
      }
    }
    // Die Flügel ragen vor das Relief.
    F.extrude([[0, 10], [s * 6.4, 16], [s * 6.6, 20], [s * 2.6, 18.8]], 1.3, 3.4, rand, { caps: 'f' });
  }
  F.extrude([[-3.4, 4.8], [3.4, 4.8], [2.2, 13], [3.4, 17.7], [1.9, 19.1], [-1.9, 19.1], [-3.4, 17.7], [-2.2, 13]], 0, 4, figur, { caps: 'f', g: [0.69, 1.1] });
  F.lathe(0, 18.95, 3.2, [[1, 0], [1.7, 1.15], [1.56, 2.76], [0.7, 3.55]], licht, { seg: b.lod ? 6 : 9 });
  F.box(0, 6.1, 4.3, 1.36, 9.5, 1.13, licht);
  F.box(0, 14.8, 4.9, 6.1, 0.85, 1.12, schatten);
  for (const s of [-1, 1]) F.box(s * 1.68, 15.6, 4.33, 3.18, 1.52, 1.99, rand);
}

/** Ein Rundbogen, die Scheibe liegt hinter der Leibung. Alle vier Seiten sind von der Straße aus sichtbar. */
function leipzigBogen(b) {
  const { F, G } = b;
  const { stein, rand, schatten, glas } = VSL;
  const n = b.lod ? 8 : 14;
  const innen = arch(0, 19.6, 28.5, 16.4, n);
  const aussen = arch(0, 22.8, 27.8, 18.7, n);
  F.extrude([[-28, 27], [28, 27], [28, 52], [-28, 52]], -3.2, 0, stein, { caps: 'f', sides: false, holes: [aussen], g: [0.77, 1.03] });
  F.extrude(aussen, -3.25, 0.41, rand, { caps: 'f', holes: [innen] });
  G.extrude(innen, -3.28, -3.2, glas, { caps: 'f', sides: false, g: [0.68, 1.5] });
  for (const x of [-7.3, 0, 7.3]) {
    if (!b.lod) F.box(x, 47.15, 0.18, 4.6, 3.61, 0.76, rand);
    G.rect(x, 47.55, b.lod ? 0.15 : 0.68, 3.7, 2.96, glas);
    if (!b.lod) F.box(x, 47.57, 0.71, 0.3, 2.9, 0.29, schatten);
  }
  for (const x of b.lod ? [-5, 0, 5] : [-6, -3, 0, 3, 6]) F.box(x, 28.54, -2.94, 0.47, 6.52 + Math.sqrt(96 - x * x), 0.61, rand);
  for (const y of b.lod ? [35] : [32, 35, 38, 41]) F.box(0, y, -2.54, 2 * Math.sqrt(96 - Math.max(0, y - 34.7) ** 2), 0.4, 0.38, schatten);
  for (const s of [-1, 1]) {
    F.frust(23 * s, 27, 0, 6.3, 3.1, 4.5, 1.4, 24.7, stein);
    if (!b.lod) {
      F.box(s * 18.5, 27, 0.33, 1.3, 24.2, 0.86, rand);
      F.box(s * 14.7, 27, 0.25, 0.9, 24.2, 0.76, rand);
    }
  }
}

export const leipzigQuader = [VSL.stein, VSL.sockel];

export function leipzig(b) {
  const { F, W } = b;
  const { stein, sockel, rand, schatten } = VSL;
  const z = -99;
  b.xf([0, 0, 0], [0, 0, 0], 0.8, () => {
    F.box(0, 0, -30, 104, 0.6, 60, 0x86ad5e, { skip: 'b' });
    F.box(0, 0.6, -30, 92, 0.3, 46, 0xcdbfa6);
    W.poolRect(0, 0.95, -30, 86, 40, 0x7db1c6, { rings: 0.05 });
    F.box(0, 0, -98, 124, 4, 76, sockel, { g: [0.85, 1] });
    // Die Treppe beginnt am Rand des Beckens, zwischen zwei breiten Wangen.
    const n = b.lod ? 4 : 9;
    for (let i = 0; i < n; i++) F.box(0, 0.86, -51 - (i + 0.5) * 9 / n, 38, (i + 1) * 3.14 / n, 9 / n, rand, { skip: 'b' });
    for (const s of [-1, 1]) {
      F.box(s * 21, 0.84, -55.5, 4, 3.91, 9, stein);
      F.box(s * 21, 4.75, -55.5, 4.4, 0.68, 9.4, rand);
    }
    F.box(0, 4, z, 80, 18.5, 70, sockel, { g: [0.74, 1.03] });
    b.at(0, 0, z + 35, 0, () => leipzigRelief(b));
    F.box(0, 22.5, z, 81, 1.15, 72, rand);
    F.box(0, 23.65, z, 74, 1.9, 65, stein);
    F.box(0, 25.55, z, 68, 1.45, 59, rand);
    F.box(0, 27, z, 49.2, 25, 49.2, schatten);
    b.at(0, 0, z + 28, 0, () => b.sides(56, 56, () => leipzigBogen(b)));
    F.box(0, 51.45, z, 57, 1.4, 57, rand);
    F.box(0, 52.85, z, 50, 2.45, 50, stein);
    F.box(0, 55.3, z, 46, 2.1, 46, sockel);
    F.box(0, 57.4, z, 47, 0.8, 47, rand);
    F.lathe(0, 58.2, z, [[16.1, 0], [16.1, 13], [14, 17], [8, 20]], stein, { seg: b.lod ? 12 : 24, g: [0.76, 1.02] });
    for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) * TAU / 12;
      b.at(Math.sin(a) * 17, 58.2, z + Math.cos(a) * 17, a, () => waechter(b));
    }
    F.box(0, 77.3, z, 16, 2.2, 16, sockel);
    F.box(0, 79.5, z, 17.6, 0.65, 17.6, rand);
    b.at(0, 0, z + 8.45, 0, () => b.sides(16.9, 16.9, (_, seite) => {
      F.box(0, 80.15, 0, seite === 'f' || seite === 'k' ? 17.58 : 16.22, 1.45, 0.68, rand);
    }));
  });
  return { w: 99, d: 109, h: 65.3 };
}
