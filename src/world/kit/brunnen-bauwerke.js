// Vom Dorfbrunnen zum abstrakten Kunstwerk. Jeder Aufbau liefert Wasserstand und Höhe.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { kreis, becken, bogen, duese, figur, sockel, schale } from './brunnen-bauteile.js';
import { trog, ueberlauf, VOLL } from './brunnen-quellen.js';
import { tub } from './parts.js';

const paar = [-1, 1];
const { PI } = Math;

// alfeld: der Brunnen in der Ortsmitte von Alfeld. eier: zu Ostern mit grüner Girlande, Eiern und zwei Blumenkübeln
function bogenwand(b, { alfeld, eier, vogel }) {
  const { F } = b;
  const r = vogel ? 1.94 : alfeld ? 1.63 : 1.41;
  const h = vogel ? 2.43 : 1.67;
  F.box(0, 0.1, -0.82, 2 * r, h - 0.1, 0.39, STONE);
  F.ball(0, h, -0.82, r, STONE, { sz: 0.14 });
  for (const k of paar) F.box(k * r, 0.11, -0.66, 0.35, h, 0.71, STONE);
  for (let j = -10; j <= 10; j++) {
    const t = PI * j / 21;
    const x = r * Math.sin(t);
    const y = h + r * Math.cos(t);
    b.xf([x, y, -0.63], [0, 0, -t], 1, () => F.box(0, -0.17, 0, r * 0.143, 0.38, 0.71, STONE, { k: 0.91 + 0.044 * (j % 3) }));
    if (eier) {
      F.ball(x, y, -0.26, 0.24, CITY.leaf, { ws: 7, hs: 4 });
      F.ball(x, y - 0.07, -0.052, 0.091, [PAL.red, CITY.gold, PAL.chalk][(j + 12) % 3], { sy: 1.28 });
    }
  }
  if (vogel) {
    becken(b, 1.87, 0.52, 0, 0.71, 0.59);
    b.at(0, 0, 0.47, 0, () => {
      sockel(b, 0, 0, 1.09, 0.44);
      const y = schale(b, 1.01, 0.93, 0.52, 10, IRON);
      bogen(b, [0, 4.31, -0.62], [0, 0, 0.71], y);
    });
    for (const x of [-1.23, -0.54, 0.89, 1.38]) figureAt(b, x, 2.46 + 0.46 * Math.sin(x * 4), -0.47, x, 0.51);
  } else {
    trog(b, 0, 0.19, 2.17, 1.38, 0.77, alfeld ? STONE : PAL.asphalt, VOLL);
    if (alfeld) {
      F.ball(0, 1.83, -0.61, 0.81, IRON, { sz: 0.13 });
      figureAt(b, 0, 1.39, -0.51, 0, 0.91);
      if (eier) for (const k of paar) tub(b, k * 1.36, 0.11, 0.89, 0.29);
    } else F.box(0, 0.51, -0.57, 0.91, 1.48, 0.16, PAL.brick);
    b.at(0, 0, -0.49, 0, () => spout(b, 0, 0, 1.21, 0.77, { v: 0.83 }));
  }
  return [vogel ? 0.52 : 0.77, r + h + 0.23, true];
}
function salinen(b) {
  const { F } = b;
  becken(b, 2.69, 0.83);
  F.box(0, 0.42, -0.19, 1.41, 2.69, 0.63, PAL.walnut);
  for (let i = 0; i < 21; i++) F.rod([-0.78, 0.98 + i * 0.1, 0.14], [0.82, 1.04 + i * 0.1, 0.14], 0.054, i % 2 ? PAL.ink : CITY.wood, { caps: true });
  for (const k of paar) {
    sockel(b, k * 1.36, 0, 1.01, 0.49);
    figur(b, k > 0 ? 'hutmann' : 'bauer', k * 1.36, 1.01, 0, -k * 0.31, 1.64);
    spout(b, k * 0.46, 0.13, 1.33, 0.83);
  }
  F.rod([-1.07, 1.91, 0.26], [0, 1.33, 1.21], 0.051, IRON);
  figureAt(b, 0, 0.66, 1.17, 0, 0.82);
  return [0.83, 3.14, true];
}
function europa(b) {
  const { F } = b;
  becken(b, 2.84, 0.37);
  F.cyl(0, 0.12, 0, 0.21, 0.21, 2.43, PAL.steel);
  b.xf([0, 2.43, 0], [PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, 1.63, 0.081, IRON, { seg: 48 });
    F.cyl(0, -0.11, 0, 1.31, 1.31, 0.17, PAL.steel, { bottom: true });
  });
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4;
    F.rod([0, 2.43, 0], [Math.cos(a) * 0.99, 2.43 + Math.sin(a) * 0.99, 0.37 + i % 4 * 0.17], 0.154, IRON, { r1: 0.061, seg: 4, caps: true });
  }
  for (const k of paar) bogen(b, [k * 0.51, 2.51, 0.78], [k * 0.44, 0, 1.22], 0.37);
  return [0.37, 4.17, true];
}
function waldquelle(b, { ruine, stufen, kasten }) {
  const { F } = b;
  const r = ruine ? 1.66 : 2.21;
  // Die Quelle selbst liegt höher und läuft vorn über: Aus dem Wagen sah man nur Steine und den Baum
  const y = ruine ? 0.43 : 0.54;
  if (ruine) trog(b, 0, 0.51, 2 * r, 1.71, y);
  else {
    trog(b, 0, 0.51, 2 * r, 1.71, y, STONE, VOLL);
    ueberlauf(b, stufen ? 0.5 : kasten ? -0.35 : 0, y + 0.03, 1.365, stufen ? 1.5 : kasten ? 2.4 : 1.1);
  }
  // (in Petra hinter den Quadern, sonst verdeckte er dem ankommenden Wagen den Auslauf)
  if (!stufen) figureAt(b, -r * 0.67, 0.11, ruine ? -1.38 : -0.94, 0.37, ruine ? 2.47 : kasten ? 1.58 : 2.86);
  const n = ruine ? 4 : 1;
  for (let j = 0; j < n; j++) for (let i = -2; i <= 2; i++) {
    if (j === 3 && i < 1) continue;
    F.rbox(i * 0.4 * r, 0.1 + j * 0.37, -0.46 - j * 0.119, r * 0.39, 0.37, 0.44, 0.048, STONE, { k: 0.83 + 0.07 * ((j + i) % 3) });
  }
  if (stufen) {
    for (let j = 0; j < 4; j++) F.box(-1.61 + j * 0.41, 0.1, -0.65, 0.41, 1.03 - j * 0.19, 0.84, STONE);
    figur(b, 'esche', -1.32, 0.11, -1.35, 0, 2.85, 'bunt');
    figureAt(b, 0.48, 0.19, -0.97, 0, 0.84);
  }
  if (kasten) F.box(0, 0.31, -0.71, 0.99, 0.8, 0.89, STONE);
  if (kasten) b.organisch(() => F.box(0, 1.11, -0.71, 1.04, 0.09, 0.93, CITY.leaf), true);
  if (!ruine) for (let i = 0; i < 11; i++) F.ball(1.1 + i * 0.09, 0.34, -0.78, 0.48 - i * 0.022, CITY.leaf, { ws: 7, hs: 5 });
  b.at(0, 0, -0.32, 0, () => {
    if (!ruine) for (const [h, d] of kasten ? [] : [[0.48, 0.37], [0.92, 0.33]]) F.ball(0, h, -0.19, d, STONE, { ws: 8, hs: 4 });
    spout(b, 0, ruine ? -0.12 : 0, ruine ? 1.22 : 0.98, y, { len: ruine ? 0.57 : 0.45, v: 0.86 });
  });
  return [y, ruine ? 2.61 : kasten ? 1.76 : 3.04, true];
}
function eisen(b) {
  const F = b.F;
  const c = 0x5b9c84; // helles Grün mit goldenen Leisten, sonst steht sie schwarz vor der Wand
  F.box(0, 0.11, -0.26, 0.77, 1.91, 0.76, c);
  for (const y of [0.19, 0.29, 1.51, 1.87, 1.97]) F.box(0, y, -0.26, 0.87, 0.064, 0.89, y > 1 ? CITY.gold : IRON);
  F.cyl(0, 2, -0.26, 0.69, 0.141, 0.27, c, { seg: 4, a0: PI / 4 });
  F.ball(0, 2.39, -0.26, 0.136, c);
  trog(b, 0, 0.77, 1.5, 1.2, 0.56, STONE, VOLL);
  for (let i = -3; i <= 3; i++) F.box((i + 0.5) * 0.115, 0.6, 0.2, 0.038, 0.043, 0.2, IRON);
  spout(b, 0, 0.11, 1.42, 0.56, { v: 0.63, col: CITY.gold });
  return [0.56, 2.53, true];
}
function muehle(b, o, rnd) {
  becken(b, 2.99, 0.38);
  kreis(3, 0.98, (x, z, a, i) => {
    const t = 0.69 + i * 0.26;
    sockel(b, x, z, t, 0.51);
    figureAt(b, x, t, z, a, 0.37);
    duese(b, x, z, t + 0.34, 0.34, rnd);
    bogen(b, [x * 1.79, t + 0.36, z * 1.79], [0.54 * x, 0.01, 0.54 * z], 0.38);
    b.at(x * 2.41, 0, z * 2.41, a, () => {
      for (const k of paar) b.F.box(k * 0.21, 0.28, 0, 0.36, 0.29, 1.38, STONE);
    });
  });
  return [0.38, 2.22];
}
function dreisitz(b) {
  becken(b, 2.21, 0.79);
  kreis(3, 1.92, (x, z, a) => {
    b.F.box(x, 0.13, z, 0.58, 2.15, 0.56, STONE);
    figureAt(b, x, 2.09, z, a + PI, 1.11);
    b.at(x, 0, z, a + PI, () => spout(b, 0, 0.25, 1.7, 0.79));
  }, PI);
  return [0.79, 3.16];
}
function pilz(b) {
  becken(b, 2.78, 0.48);
  sockel(b, 0, 0, 1.74, 0.57);
  figureAt(b, 0, 0.58, 0, 0, 1.86);
  kreis(22, 1.8, (x, z) => bogen(b, [x, 2.43, z], [0.23 * x, 0.07, 0.23 * z], 0.48, 0.028));
  return [0.48, 2.51];
}
function roemer(b) {
  const { F } = b;
  trog(b, 0, 0, 2.37, 2.13, 0.61, CITY.wood);
  for (let i = 0; i < 5; i++) for (const k of paar) {
    F.box(0, 0.12 + i * 0.179, k * 1.03, 2.51, 0.165, 0.18, CITY.wood);
    F.box(k * 1.14, 0.12 + i * 0.179, 0, 0.18, 0.165, 2.27, CITY.wood);
  }
  // Eine Rinne führt durch die vordere Wand, unter ihr steht ein halber Baumstamm: So sieht der ankommende Wagen Wasser
  b.at(-0.36, 0, 0.98, 0, () => {
    F.box(0, 0.98, 0.18, 0.34, 0.06, 0.84, CITY.woodDark, { bottom: true });
    for (const k of paar) F.box(k * 0.15, 1.0, 0.18, 0.05, 0.16, 0.84, CITY.woodDark, { bottom: true });
    b.W.poolRect(0, 1.09, 0.18, 0.25, 0.83, SURF, { rings: 0 });
    bogen(b, [0, 1.06, 0.6], [0, 0, 0.45], 0.36, 0.05);
    F.rbox(0, 0.09, 0.78, 1.1, 0.2, 0.62, 0.05, CITY.woodDark);
    for (const k of paar) {
      F.rbox(0, 0.25, 0.78 + k * 0.27, 1.1, 0.2, 0.09, 0.03, CITY.woodDark);
      F.rbox(k * 0.5, 0.25, 0.78, 0.1, 0.2, 0.47, 0.03, CITY.woodDark);
    }
    b.W.poolRect(0, 0.36, 0.78, 0.92, 0.47, SURF);
  });
  // Fragment vom Reiterstandbild, das aus dem Schacht geborgen wurde.
  F.rod([0, 0.27, -0.49], [0, 1.41, 0.02], 0.39, CITY.gold, { r1: 0.28 });
  F.rod([0, 1.46, 0], [0.29, 1.12, 0.62], 0.32, CITY.gold, { r1: 0.169, caps: true });
  for (const k of paar) {
    F.rod([k * 0.14, 1.54, -0.11], [k * 0.19, 1.94, -0.09], 0.11, CITY.gold, { r1: 0.014 });
    F.ball(k * 0.22 + 0.1, 1.46, 0.23, 0.046, IRON);
  }
  return [0.61, 1.97];
}
function ton(b) {
  becken(b, 2.81, 0.49);
  const { F } = b;
  F.lathe(0, 0, 0, [[0.38, 0.21], [0.39, 1.09], [0.27, 1.72], [0.34, 2.03], [0.22, 2.51], [0.53, 2.97], [0.23, 3.27]], CITY.brickDark, { seg: 9, facet: true });
  for (let j = 0; j < 5; j++) b.at(0, 0, 0, j * PI * 0.4, () => {
    b.xf([0, 1.28, 0.36], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.134, 0.039, CITY.gold));
    F.rod([0, 2.31, 0], [0, 2.88 + j * 0.09, 0.56], 0.16, PAL.brick, { r1: 0.043 });
    spout(b, 0, 0.34, 1.28, 0.49, { len: 0.14 });
  });
  return [0.49, 3.28];
}
function tiere(b) {
  becken(b, 2.81, 0.69);
  kreis(5, 2.47, (x, z, a, i) => b.at(x, 0, z, a, () => {
    b.F.box(0, 0.17, 0, 1.06, 0.73, 1.08, STONE);
    b.F.box(0, 0.89, 0, 1.16, 0.1, 1.19, PAL.steel);
    figur(b, ['schnecke', 'fisch', 'echse', 'kroete', 'schlange'][i], 0, 0.99, 0, 2.23, [0.65, 0.74, 0.28, 0.56, 0.61][i], 'bronze');
    spout(b, PI, 0.53, 0.95, 0.69, { len: 0.17, v: 0.85, vy: 2.5 }); // im Bogen über den Rand, sonst sieht ihn nur, wer davorsteht
  }));
  return [0.69, 1.79];
}
function sprudelstein(b, o, rnd) {
  becken(b, 2.61, 0.31);
  b.F.cyl(0, 0.11, 0, 0.87, 1.13, 0.54, STONE);
  b.F.cyl(0, 0.6, 0, 0.4, 0.3, 0.17, STONE);
  kreis(7, 1.23, (x, z, a, i) => {
    const t = 0.67 + 0.081 * Math.sin(a * 2);
    b.F.ball(x, t, z, 0.92, STONE, { sy: 0.36, ws: 9, hs: 5 });
    if (i % 2 === 0) bogen(b, [x * 1.74, t, z * 1.74], [x * 0.31, 0.03, z * 0.31], 0.31, 0.062);
  });
  duese(b, 0, 0, 0.81, 0.29, rnd);
  return [0.31, 1.34];
}
function wilhelmine(b, o, rnd) {
  trog(b, 0, 0, 5.09, 3.42, 0.58);
  sockel(b, 0, 0, 0.89, 0.94);
  figureAt(b, 0, 0.61, 0, 0, 1.94);
  b.F.ball(0.23, 1.39, 0.39, 0.17, CITY.woodDark, { sy: 0.61 });
  for (const x of [-1.61, 1.61]) duese(b, x, 0, 0.58, 0.37, rnd);
  return [0.58, 2.27, true];
}
function palma(b) {
  const F = b.F;
  becken(b, 2.73, 0.56);
  sockel(b, 0, 0, 0.93, 1.48, 8);
  kreis(4, 0.71, (x, z, a) => {
    figureAt(b, x, 0.93, z, a, 0.63);
    bogen(b, [x * 1.94, 1.19, z * 1.94], [x, 0.19, z], 0.56);
  }, PI / 4);
  F.box(0, 1.52, 0, 1.72, 0.25, 1.72, STONE);
  F.cyl(0, 1.77, 0, 0.93, 0.33, 3.52, STONE, { seg: 4, a0: PI / 4 });
  F.cyl(0, 5.29, 0, 0.33, 0, 0.47, STONE, { seg: 4, a0: PI / 4 });
  F.ball(0, 5.81, 0, 0.158, IRON);
  for (const k of paar) F.extrude([[0, 5.84], [k * 0.37, 6.13], [k * 0.83, 6], [k * 0.54, 5.92], [k * 0.39, 5.69], [k * 0.22, 5.76], [0, 5.68]], -0.046, 0.046, IRON);
  return [0.56, 6.14];
}
function tanz(b) {
  becken(b, 2.67, 0.73, 8);
  sockel(b, 0, 0, 2.14, 0.92);
  b.F.cyl(0, 2.01, 0, 1.11, 1.11, 0.18, STONE, { bottom: true });
  figureAt(b, -0.39, 2.19, 0, 1.07, 1.58);
  figur(b, 'liesel', 0.39, 2.19, 0, -1.07, 1.48, 'bronze');
  kreis(4, 0.64, (x, z, a) => spout(b, a, 0.61, 1.67, 0.73, { len: 0.61 }));
  return [0.73, 4.04];
}
function schraube(b) {
  becken(b, 3.03, 0.61);
  b.F.cyl(0, 0.37, 0, 0.49, 0.49, 1.39, PAL.steel);
  figureAt(b, 0, 1.71, 0, 0.36, 1.11);
  kreis(4, 0.46, (x, z, a) => spout(b, a, 0.46, 1.41, 0.61), PI / 4);
  return [0.61, 2.88];
}
export const BAUWERKE = {
  bogenwand, vogelsitz: (b) => bogenwand(b, { vogel: true }), salinen, europa, waldquelle,
  ruine: (b) => waldquelle(b, { ruine: true }), eisen, muehle, dreisitz, pilz, roemer, ton,
  tiere, sprudelstein, wilhelmine, palma, tanz, schraube,
};
