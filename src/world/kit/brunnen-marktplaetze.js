// Ortsmodelle nach den Fotos in plan/BRUNNEN.md. Die Spielkamera schaut von +z auf den Platz.
import { CITY, PAL } from './citycore.js';
import { becken, bogen, duese, kreis, schale } from './brunnen-bauteile.js';
import { figureAt, IRON, spout, STONE, SURF } from './brunnen-formen.js';

const { PI, sin, cos } = Math;
const paar = [-1, 1];

// Hanau, Neustädter Markt. Zwei kannelierte Pfeiler, Voluten, Stadtwappen mit drei Sparren.
function hanauerMarkt(b) {
  const { F } = b;
  F.cyl(0, 0.1, 0, 1.65, 1.63, 0.13, PAL.granite);
  F.lathe(0, 0, 0, [[1.14, 0.21], [1.14, 0.36], [1.06, 0.4], [1.06, 1.12], [1.16, 1.16], [1.16, 1.29], [0.87, 1.29], [0.87, 0.26]], STONE);
  b.W.pool(0, 0.54, 0, 0.87, SURF);
  for (const k of paar) {
    const x = k * 0.96;
    F.box(x, 1.26, 0, 0.29, 1.81, 0.36, STONE);
    for (let i = -1; i <= 1; i++) F.cyl(x + i * 0.083, 1.32, 0.177, 0.03, 0.03, 1.58, STONE, { k: 0.73, seg: 6 });
    F.box(x, 2.93, 0, 0.41, 0.21, 0.46, STONE);
    F.box(x, 3.09, 0, 0.48, 0.13, 0.53, STONE);
    F.cyl(x, 3.76, 0, 0.117, 0.074, 0.14, STONE);
    F.cyl(x, 3.9, 0, 0.128, 0.01, 0.52, STONE, { seg: 4, facet: true });
    F.rod([0, 3.94, 0], [k * 0.46, 3.94, 0], 0.067, STONE);
    for (const y of [3.02, 3.85]) b.xf([k * (y < 3.1 ? 0.73 : 0.49), y, 0.12], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.132, 0.047, STONE));
    F.ball(k * 0.51, 4.09, 0.12, 0.081, STONE);
  }
  F.box(0, 3.2, 0, 2.16, 0.44, 0.45, STONE);
  F.box(0, 3.63, 0, 2.32, 0.11, 0.57, STONE);
  F.box(0, 3.22, 0.235, 1.91, 0.067, 0.058, STONE, { k: 0.66 });
  F.cyl(0, 3.72, 0, 0.21, 0.13, 0.63, STONE);
  F.ball(0, 4.36, 0, 0.144, STONE, { sy: 1.5 });
  figureAt(b, 0, 3.63, 0.14, 0, 0.49);
  F.cyl(0, 3.05, 0, 0.067, 0.067, 0.17, IRON);
  return [0.54, 4.58, true];
}

// Berchtesgaden. Der Löwe hält den Schild über vier Röhren aus der Marmorsäule.
function untersberg(b) {
  const { F } = b;
  becken(b, 2.65, 0.81, 8);
  F.lathe(0, 0, 0, [[0.56, 0.16], [0.56, 0.94], [0.45, 1.06], [0.44, 2.87], [0.56, 2.98], [0.58, 3.26], [0.63, 3.31], [0.63, 3.4]], STONE, { seg: 8, facet: true, a0: PI / 8 });
  kreis(8, 0.516, (x, z) => F.cyl(x, 2.97, z, 0.055, 0.051, 0.31, STONE, { k: 0.68, seg: 6 }));
  kreis(4, 0.42, (x, z, a) => {
    F.ball(x, 1.94, z, 0.11, PAL.patina);
    spout(b, a, 0.44, 1.94, 0.81, { col: PAL.patina, len: 0.68, v: 1.04 });
    b.at(0, 0, 0, a, () => {
      for (let j = 0; j < 3; j++) F.box(0, 0.35 + j * 0.087, 2.65 * cos(PI / 8), 0.7 - 0.1 * j, 0.024, 0.023, PAL.granite);
    });
  });
  figureAt(b, 0, 3.4, 0, 0, 1.17);
  return [0.81, 4.6, true];
}

// Konstanz. Der rote Mittelpfeiler und das Pferd rahmen den dreiköpfigen Pfau ein.
function konzil(b) {
  const { F } = b;
  const bronze = PAL.patina;
  becken(b, 2.04, 0.66, 0, 0.88);
  F.lathe(0, 0, 0, [[0.88, 0.24], [0.88, 0.96], [0.73, 1.03], [0.66, 2.31], [0.77, 2.42], [0.77, 2.54], [0.48, 2.56], [0.48, 2.72], [0.42, 2.79], [0.12, 4.31]], CITY.brickDark, { seg: 4, facet: true, a0: PI / 4 });
  kreis(4, 0.47, (x, z, a) => b.at(x, 0, z, a, () => {
    F.box(0, 1.29, 0, 0.47, 0.92, 0.08, PAL.rust);
    F.ball(0, 2.16, 0.032, 0.233, PAL.rust, { sz: 0.43 });
    for (const s of paar) F.cyl(s * 0.29, 1.01, 0.08, 0.042, 0.038, 1.34, CITY.redStone);
    F.ball(0, 1.64, 0.12, 0.206, bronze, { sy: 1.4, sz: 0.68 });
    F.ball(0, 1.97, 0.139, 0.144, bronze);
  }));
  F.cyl(0, 4.28, 0, 0.122, 0.064, 0.15, CITY.brickDark, { seg: 4 });
  F.cyl(-1.98, 0.1, 0, 0.596, 0.584, 0.27, STONE);
  figureAt(b, -1.99, 0.37, 0, 0.17, 1.43);
  // Das Gefieder fällt außen über den Beckenrand. Die Köpfe blicken schräg nach innen.
  F.ball(-0.49, 0.87, 1.61, 0.281, bronze, { sz: 1.21 });
  for (let j = -2; j <= 2; j++) {
    F.rod([-0.51, 0.89, 1.69], [-0.74 + j * 0.086, 0.31, 1.94], 0.062, bronze, { r1: 0.031 });
    F.ball(-0.74 + j * 0.086, 0.31, 1.94, 0.042, CITY.gold, { sy: 1.51 });
  }
  for (let i = -1; i <= 1; i++) {
    const x = -0.29 + i * 0.226;
    const h = 1.57 - i * i * 0.17;
    F.rod([-0.47 + i * 0.079, 0.85, 1.62], [x, h, 1.48], 0.085, bronze, { r1: 0.064 });
    F.ball(x, h, 1.48, 0.106, CITY.gold, { sy: 1.35 });
    F.rod([x, h, 1.48], [x + 0.172, h, 1.344], 0.052, CITY.gold, { r1: 0.018 });
    bogen(b, [x + 0.172, h, 1.344], [1.73 + i * 0.14, 0.18, -0.76], 0.66, 0.022);
  }
  for (const x of [1.27, 1.64]) {
    const z = x > 1.5 ? 0.84 : 1.22;
    F.ball(x, 0.83, z, 0.163, bronze, { sy: 1.47 });
    F.ball(x, 1.06, z, 0.134, bronze);
    for (const k of paar) F.rod([x + k * 0.049, 1.11, z], [x + k * 0.097, 1.42, z - 0.109], 0.053, bronze, { r1: 0.026 });
  }
  return [0.66, 4.43, true];
}

// Magdeburg. Aus dem engen Düsenkranz fächern sich die Bögen zum Beckenrand hin auf.
function ulrichplatz(b, pass, rnd) {
  const wy = 0.39;
  becken(b, 3.63, wy);
  kreis(16, 0.29, (x, z, a, i) => {
    const v = i % 2 ? 1.65 : 2.19;
    b.F.cyl(x, wy - 0.09, z, 0.054, 0.039, 0.2, IRON);
    bogen(b, [x, wy + 0.11, z], [sin(a) * v, i % 2 ? 5.57 : 4.05, cos(a) * v], wy, 0.044);
  });
  figureAt(b, 0, wy - 0.047, 0, 0, 0.11);
  duese(b, 0, 0, wy, 1.81, rnd);
  return [wy, 2.5];
}

// Wilhelmshaven. Ein begehbarer Streifen mit einem Bogen von jedem Rand zur Mitte.
function theaterplatz(b, pass, rnd) {
  const { F } = b;
  const wy = 0.14;
  F.rbox(0, 0.09, 0, 6.43, 0.04, 2.89, 0.019, CITY.slateDark);
  b.W.poolRect(0, wy, 0, 6.39, 2.83, SURF);
  for (const k of paar) figureAt(b, k * 1.98, 0.121, 0.42, 0, 0.035);
  for (let j = -4; j <= 4; j++) {
    const x = 0.669 * j;
    for (const k of paar) {
      F.cyl(x, 0.125, 1.24 * k, 0.088, 0.057, 0.069, PAL.steel);
      bogen(b, [x, 0.193, 1.24 * k], [0, 4.22, -1.39 * k], wy);
    }
    if (j % 2 === 0) duese(b, x, 0, wy, 0.43, rnd, 0.027);
  }
  for (const k of paar) for (let j = -15; j <= 15; j++) F.box(j * 0.2, 0.119, 1.48 * k, 0.179, 0.021, 0.09, IRON);
  return [wy, 1.18];
}

// Place d’Armes und Bayside Marketplace haben dunkelgrüne Brunnenschalen.
// Bei Bayside kommt eine dritte Ebene auf dem quadratischen Sockel hinzu.
function etagen(b, pass) {
  const { F } = b;
  const miami = pass.extra === 'bayside';
  const wy = miami ? 0.45 : 0.39;
  const r = miami ? 1.92 : 2.16;
  becken(b, r, wy);
  F.cyl(0, 0.16, 0, 0.56, 0.52, 0.55, PAL.patina, { seg: miami ? 4 : 12, a0: PI / 4, facet: true });
  const col = miami ? CITY.copper : PAL.patina;
  const n = miami ? 3 : 2;
  let unten = wy;
  for (let j = 0; j < n; j++) {
    const y = 0.83 + j * 0.87;
    const rw = (miami ? 1.13 : 1.26) - j * 0.33;
    F.lathe(0, y - 0.64, 0, [[0.241, 0], [0.27, 0.23], [0.12, 0.41], [0.173, 0.59], [0.29, 0.68]], col, { seg: 12, facet: true });
    unten = schale(b, y, rw, unten, 12 - j * 3, col);
    kreis(12, rw * 0.97, (x, z) => F.ball(x, y + rw * 0.32, z, 0.041, col));
  }
  F.cyl(0, unten - 0.21, 0, 0.17, 0.11, 0.34, col);
  figureAt(b, 0, unten + 0.11, 0, 0, miami ? 0.53 : 0.38);
  if (!miami) kreis(27, 2.37, (x, z, a, i) => {
    F.ball(x, 0.17, z, 0.17, CITY.leafDark, { sy: 0.79 });
    F.ball(x, 0.31, z, 0.091, i % 3 ? PAL.red : PAL.chalk);
  });
  return [wy, unten + 0.77];
}

function municipio(b) {
  const { F } = b;
  for (let j = 0; j < 3; j++) F.cyl(0, 0.09 + 0.12 * j, 0, 3.66 - j * 0.33, 3.66 - j * 0.33, 0.12, PAL.granite);
  becken(b, 2.62, 0.82);
  F.lathe(0, 0, 0, [[0.98, 0.24], [0.98, 1.01], [1.09, 1.14], [0.61, 1.28], [0.56, 1.64], [0.72, 1.78], [0.56, 1.92], [0.22, 4.83], [0.31, 4.91], [0.301, 5]], STONE, { seg: 4, a0: PI / 4, facet: true });
  figureAt(b, 0, 5, 0, 0, 0.56);
  kreis(4, 0.29, (x, z, a) => b.at(x, 3.45, z, a, () => {
    F.extrude([[-0.147, 0.19], [0.147, 0.19], [0.147, -0.08], [0, -0.19], [-0.147, -0.08]], -0.071, 0.034, STONE);
    F.box(0, 0.17, 0, 0.36, 0.063, 0.12, STONE);
  }));
  kreis(4, 0.44, (x, z, a) => spout(b, a, 0.48, 1.61, 0.82, { len: 0.52, v: 1.28, col: IRON }));
  for (const k of paar) {
    for (let i = 0; i < 3; i++) F.box(k * (2.76 + 0.16 * i), 0.44, 0, 0.18, 0.37 - i * 0.12, 0.78, STONE);
    for (const j of paar) F.rod([2.27 * k, 0.93, j * 0.45], [2.72 * k, 0.93, j * 0.45], 0.16, STONE, { caps: true });
  }
  return [0.82, 5.6];
}

// Kassel. Die drei Zwischenbecken liegen wie beim Vorbild zwischen zwei Treppenläufen.
function bergpark(b) {
  const { F } = b;
  const fels = CITY.slateDark;
  const z = -2.52;
  F.lathe(0, 0, z, [[1.21, 0.1], [1.17, 2.22], [1.2, 2.29], [1.2, 2.39], [0.76, 2.41], [0.18, 3.61], [0.25, 3.61], [0.25, 3.75]], fels, { seg: 8, facet: true });
  kreis(8, 1.084, (x, dz, a) => b.at(x, 1.42, z + dz, a, () => {
    F.box(0, 0, 0, 0.36, 0.53, 0.084, IRON);
    F.ball(0, 0.53, 0, 0.183, IRON, { sz: 0.31 });
  }), PI / 8);
  figureAt(b, 0, 3.75, z, 0, 1.1);
  for (const k of paar) for (let i = 0; i < 24; i++) {
    const h = 2.14 - i * 0.073;
    F.box(k * 1.38, 0.1, -1.85 + i * 0.21, 0.49, h, 0.214, fels);
    F.box(k * 1.684, 0.1, -1.85 + i * 0.21, 0.117, h + 0.16, 0.214, STONE);
  }
  for (let j = 0; j < 4; j++) {
    const y = 2.15 - 0.565 * j;
    const pos = -1.02 + 1.37 * j;
    const r = j === 3 ? 1.26 : 1.08;
    F.cyl(0, 0.1, pos, r, r, y - 0.11, fels, { sz: 0.46 });
    b.W.pool(0, y, pos, r - 0.04, SURF, { sz: 0.46 });
    if (j === 3) break;
    for (let i = -4; i <= 4; i++) bogen(b, [i * 0.123, y, pos + 0.36], [0, 0, 2.64], y - 0.565, 0.078);
  }
  return [0.455, 4.87, true];
}

export const MARKTPLAETZE = { hanauerMarkt, untersberg, konzil, ulrichplatz, theaterplatz, municipio, bergpark, bayside: etagen, armes: etagen };
