// Besonderheiten einzelner Dorf- und Marktbrunnen. Die Festdekoration folgt
// jeweils der in plan/BRUNNEN.md verlinkten Aufnahme.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, bogenduese, duese } from './brunnen-bauteile.js';
import { trog, ueberlauf, VOLL } from './brunnen-quellen.js';
import { blossom } from './parts.js';

const { PI, sin, cos } = Math;
const paar = [-1, 1];

function radpumpe(b) {
  const { F } = b;
  const metall = PAL.darkMetal;
  b.at(0, 0, 0.41, 0, () => becken(b, 0.91, 0.36, 8));
  F.box(0, 0.09, -0.57, 0.91, 0.34, 0.83, STONE);
  F.rbox(0, 0.41, -0.57, 0.56, 1.83, 0.52, 0.042, metall);
  for (const y of [0.42, 0.54, 2.19]) F.box(0, y, -0.57, 0.67, 0.072, 0.62, IRON);
  F.cyl(0, 2.26, -0.57, 0.47, 0.03, 0.17, metall, { seg: 4, a0: PI / 4 });
  F.rod([0, 1.64, -0.57], [0.54, 1.64, -0.57], 0.081, metall);
  b.xf([0.51, 1.64, -0.57], [0, 0, PI / 2], 1, () => {
    F.torus(0, 0, 0, 0.51, 0.048, IRON);
    kreis(5, 0.5, (x, z) => F.rod([0, 0, 0], [x, 0, z], 0.028, metall));
  });
  F.rod([0.51, 1.64, -0.06], [0.84, 1.64, -0.06], 0.054, IRON);
  F.rod([0, 1.41, -0.36], [0, 1.41, 0.13], 0.101, metall);
  figureAt(b, 0, 1.28, 0.13, 0, 0.38);
  bogen(b, [0, 1.34, 0.34], [0, -0.36, 0.45], 0.36);
  return [0.36, 2.44, true];
}

// Die eingemeißelte Jahreszahl wird als schmale Stege im Stein angedeutet.
function monolith(b) {
  const { F } = b;
  F.rbox(0, 0.07, 0, 2.63, 0.16, 1.54, 0.035, PAL.granite);
  trog(b, 0, 0, 2.5, 1.4, 1.06);
  F.cyl(-1.41, 0.13, 0, 0.17, 0.12, 1.71, IRON);
  F.ball(-1.41, 1.89, 0, 0.159, IRON);
  figureAt(b, -1.41, 1.64, 0, PI / 2, 0.23);
  bogen(b, [-0.77, 1.64, 0], [0.68, -0.28, 0], 1.06);
  const zeichen = ['bc', 'abcdefg', 'acdefg', 'abcdefg'];
  const segmente = [[0, 1], [1, 0.5], [1, -0.5], [0, -1], [-1, -0.5], [-1, 0.5], [0, 0]];
  zeichen.forEach((zahl, i) => segmente.forEach(([x, y], j) => {
    if (zahl.includes('abcdefg'[j])) F.box((i - 1.5) * 0.244 + x * 0.079, 0.57 + y * 0.26 - (x ? 0.13 : 0.018), 0.7, x ? 0.036 : 0.189, x ? 0.26 : 0.036, 0.021, PAL.timber);
  }));
  return [1.06, 2.06, true];
}
// krone: zu Ostern der grüne Aufbau mit bunten Eiern über dem langen Trog
function birx(b, { krone }) {
  const { F } = b;
  trog(b, 0, 0, 4.12, 1.22, 0.83);
  F.box(-2.2, 0.1, 0, 0.31, 1.64, 0.33, STONE);
  F.box(-2.2, 1.74, 0, 0.37, 0.11, 0.39, PAL.steel);
  b.at(-2.21, 0, 0, 0, () => spout(b, PI / 2, 0.09, 1.42, 0.83, { len: 0.63, v: 0.73 }));
  if (!krone) return [0.83, 1.85, true];
  b.organisch(() => paar.forEach((k) => F.box(0, 0.93, k * 0.53, 4.16, 0.048, 0.18, CITY.leaf)), true);
  // Sechs Rippen über einem länglichen Trog.
  b.xf([0, 0.99, 0], [0, 0, 0], [1.23, 0.76, 0.31], () => figureAt(b, 0, 0, 0, 0, 2));
  for (let i = 0; i < 13; i++) {
    const farbe = [0x00a5ed, PAL.red, PAL.orange, 0xfcef73][i % 4];
    F.ball(i * 0.31 - 1.86, 1.049, 0.53, 0.058, farbe, { sy: 1.26 });
  }
  return [0.83, 2.69, true];
}
// lichter: im Advent Lichterbögen am Stock und der Weihnachtsbaum daneben
function sosberg(b, { lichter }) {
  const { F } = b;
  trog(b, -0.71, 0.15, 2.91, 1.48, 0.63);
  b.at(-0.71, 0, 0.15, 0, () => {
    F.cyl(0, 0.41, 0, 0.16, 0.14, 1.36, STONE);
    for (const k of paar) spout(b, k * PI / 2, 0.11, 1.34, 0.63, { len: 0.38, v: 0.72 });
    if (lichter) figureAt(b, 0, 0.75, 0, 0, 1.64);
  });
  if (!lichter) return [0.63, 1.77, true];
  F.cyl(1.47, 0.1, -0.41, 0.17, 0.12, 1.06, CITY.wood);
  for (let i = 0; i < 4; i++) {
    const r = 0.95 - i * 0.16;
    F.cyl(1.47, 0.55 + i * 0.58, -0.41, r, 0.01, 1.39, 0x205131 + i * 0x041005, { seg: 11, bottom: true });
    kreis(13 - 2 * i, r * 0.88, (x, z, a, j) => F.ball(1.47 + x, 0.74 + i * 0.58, z - 0.41, j % 3 ? 0.043 : 0.091, j % 3 ? PAL.brass : PAL.red), i);
  }
  F.ball(1.47, 3.71, -0.41, 0.119, CITY.gold, { sy: 1.71 });
  return [0.63, 3.92, true];
}
function strick(b) {
  const { F } = b;
  const wolle = [0x568baf, 0x91cece, CITY.falu, PAL.chalk, PAL.marine, CITY.wood, CITY.slateDark];
  for (const k of paar) {
    trog(b, 1.27 * k, 0, 1.64, 1.27, 0.51);
    const x = 0.24 * k;
    F.cyl(x, 0.12, 0, 0.2, 0.19, 2.39, IRON); // dünner als die Wolle, sonst schaut er unten durch
    for (let j = 0; j < 27; j++) {
      const y = 0.29 + j * 0.079;
      const r = 0.211 + (j % 4 === 1 ? 0.009 : 0);
      F.cyl(x, y, 0, r, r, 0.079, wolle[(j * 3 + 2 + k) % 7], { seg: 16 });
      if (j % 5 === 2) kreis(10, r, (dx, dz) => F.ball(x + dx, y, dz, 0.037, PAL.chalk, { sy: 1.62, ws: 4, hs: 3 }));
    }
    F.torus(x, 2.44, 0, 0.19, 0.051, IRON);
    figureAt(b, x, 1.25, 0, -k * 1.57, 1.53);
    F.rod([x, 2.45, 0], [x, 2.73, 0], 0.07, IRON); // Lager des Schwengels
    for (let j = 0; j < 12; j++) F.rod([x + k * j * 0.07, 1.18, 0], [x + k * (j + 1) * 0.07, 1.18, 0], 0.064, wolle[j % 7]);
    F.rod([k * 1.06, 1.19, 0], [k * 1.06, 1.03, 0], 0.069, IRON);
    bogen(b, [k * 1.06, 1.03, 0], [0.26 * k, -0.24, 0], 0.51);
  }
  return [0.51, 2.83];
}
function stauden(b, o, rnd) {
  becken(b, 1.98, 0.33);
  kreis(33, 2.19, (x, z, a, i) => {
    b.F.ball(x, 0.23, z, 0.32, CITY.leaf, { ws: 7, hs: 5, sy: 0.58 + 0.26 * sin(7 * i) });
    if (i % 3) blossom(b, x, 0.46 + 0.08 * sin(7 * i), z, 0.087, i % 2 ? PAL.chalk : 0x895bbd);
  });
  figureAt(b, 0, 0.33, 0, 0, 0.19);
  // (so hoch, dass die Strahlen über den Blumen stehen)
  duese(b, 0, 0, 0.33, 2.05, rnd, 0.075);
  kreis(6, 0.47, (x, z, a) => bogenduese(b, x, z, 0.33, [0.72 * sin(a), 4.1, 0.72 * cos(a)]));
  return [0.33, 2.58];
}

function hoerner(b) {
  const { F } = b;
  for (const k of paar) F.box(k * 0.93, 0.11, 0, 0.72, 0.39, 1.88, STONE);
  F.cyl(0, 0.45, 0, 1.61, 2.11, 0.62, CITY.ink, { seg: 40 });
  F.lathe(0, 0, 0, [[2.11, 1.06], [2.19, 1.36], [2.09, 1.36], [1.93, 1.03]], CITY.ink, { seg: 40 });
  b.W.pool(0, 1.29, 0, 2.06, SURF, { seg: 40 });
  F.box(0, 0.12, -2.02, 0.78, 4.26, 0.66, STONE);
  F.box(0, 0.17, -1.93, 5.19, 0.71, 0.32, CITY.ink);
  F.extrude([[-0.52, 4.61], [0.52, 4.61], [0.36, 3.36], [0, 3.18], [-0.36, 3.36]], -1.78, -1.38, IRON);
  figureAt(b, 0, 4.32, -1.56, 0, 1.01);
  for (const k of paar) figureAt(b, k * 2.32, 0.89, -1.86, -k * 0.84, 0.83);
  b.at(0, 0, -1.81, 0, () => spout(b, 0, 0.17, 2.16, 1.29, { v: 1.47, len: 0.61 }));
  return [1.29, 5.39, true];
}

function jagdhaus(b) {
  const { F } = b;
  const balken = PAL.ink;
  F.rbox(0, 0.1, -0.41, 1.61, 2.19, 1.73, 0.03, STONE);
  F.extrude([[-0.81, 2.27], [0.81, 2.27], [0, 3.19]], -1.28, 0.46, STONE);
  for (const k of paar) {
    for (const z of [-1.28, -0.41, 0.46]) F.box(0.8 * k, 0.1, z, 0.119, 2.23, 0.124, balken);
    F.box(0, 0.1, -0.41 + 0.87 * k, 0.107, 3.11, 0.12, balken);
    for (const y of [0.22, 0.92, 1.93, 2.23]) {
      F.box(0, y, -0.41 + 0.87 * k, 1.73, 0.084, 0.129, balken);
      F.box(0.81 * k, y, -0.41, 0.12, 0.084, 1.86, balken);
    }
    b.xf([0.49 * k, 2.75, -0.41], [0, 0, -0.83 * k], 1, () => {
      F.box(0, 0, 0, 1.58, 0.14, 2.22, balken);
      for (let j = 0; j < 8; j++) F.box((j - 3.5) * 0.19, 0.14, 0, 0.18, 0.076, 2.11, PAL.rust);
    });
    F.rod([k * 0.78, 2.43, 0.69], [-k * 0.27, 3.54, 0.69], 0.067, balken);
  }
  trog(b, 0, 1.11, 1.74, 1.29, 0.52, STONE, VOLL);
  figureAt(b, 0, 1.36, 0.44, 0, 0.18);
  bogen(b, [0, 1.36, 0.94], [0, -0.11, 0.67], 0.52, 0.045);
  return [0.52, 3.62, true];
}
function hintergasse(b, o, rnd) {
  const { F } = b;
  F.cyl(0, 0.09, 0, 1.97, 1.97, 0.12, PAL.asphalt, { seg: 24 });
  F.cyl(0, 0.21, 0, 1.63, 1.63, 0.13, PAL.granite, { seg: 24 });
  F.cyl(0, 0.34, 0, 0.97, 0.97, 0.44, PAL.walnut);
  // Der Ring ist bis knapp unter den Rand voll, aus dem Rohr sprudelt es, vorn läuft er über
  b.W.pool(0, 0.99, 0, 0.94, SURF, { seg: 30, hit: 0.4 });
  for (let i = 0; i < 4; i++) kreis(15, 1.07, (x, z, a, j) => {
    b.at(x, 0, z, a, () => F.rbox(0, 0.34 + i * 0.17, 0, 0.462, 0.169, 0.26, 0.021, STONE, { k: 0.46 + ((j * 7 + i) % 4) * 0.083 }));
  }, i * PI / 15);
  F.cyl(0, 0.78, 0, 0.091, 0.091, 0.41, IRON);
  figureAt(b, 0, 1.19, 0, PI / 2, 0.068);
  duese(b, 0, 0, 1.06, 0.82, rnd, 0.075);
  kreis(5, 0.07, (x, z, a) => bogen(b, [x, 1.25, z], [0.62 * sin(a), 1.35, 0.62 * cos(a)], 0.99, 0.036));
  b.at(0, 0, 0, -0.3, () => ueberlauf(b, 0, 1.02, 1.2, 0.46, 0.36));
  return [0.99, 1.23];
}
function lueftung(b) {
  const { F } = b;
  F.cyl(0, 0.12, 0, 1.31, 1.31, 0.91, STONE, { seg: 24 });
  F.cyl(0, 1.03, 0, 1.39, 1.39, 0.16, PAL.granite);
  F.torus(0, 1.19, 0, 0.83, 0.037, IRON);
  F.cyl(0, 1.19, 0, 0.84, 0.82, 0.046, IRON);
  for (const k of paar) F.rod([0.29 * k, 1.19, 0], [0.29 * k, 1.41, 0], 0.039, PAL.steel);
  F.rod([-0.29, 1.41, 0], [0.29, 1.41, 0], 0.048, PAL.steel);
  F.cyl(0.99, 1.16, 0, 0.097, 0.097, 0.51, IRON);
  for (let i = 0; i < 11; i++) {
    const p = j => [1.21 - 0.22 * cos(j * PI / 11), 1.67 + 0.22 * sin(j * PI / 11), 0];
    F.rod(p(i), p(i + 1), 0.097, IRON, { caps: true });
  }
  F.cyl(1.43, 1.53, 0, 0.12, 0.097, 0.14, IRON);
  // Aus dem Knie läuft Wasser in einen Trog: Ohne ihn hielt man den Schacht für einen Poller
  trog(b, 1.86, 0, 0.98, 1.42, 0.52, STONE, VOLL);
  bogen(b, [1.43, 1.54, 0], [0.62, -0.2, 0], 0.52, 0.085);
  return [0.52, 2.01, true];
}
function burgplatz(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[1.14, 0.11], [1.14, 0.86], [1.24, 0.94], [1.24, 1.09], [0.89, 1.09], [0.89, 0.21]], STONE, { seg: 10, facet: true });
  b.W.pool(0, 0.37, 0, 0.9, SURF, { seg: 10 });
  for (const k of paar) {
    F.box(k, 0.97, 0, 0.38, 1.67, 0.39, STONE);
    F.box(k, 2.56, 0, 0.52, 0.19, 0.51, STONE);
    F.rod([k, 2.72, 0], [0, 3.74, 0], 0.24, STONE, { seg: 6 });
  }
  F.rod([-1.01, 2.44, 0], [1.01, 2.44, 0], 0.081, CITY.wood);
  F.cyl(0, 1.73, 0, 0.019, 0.019, 0.72, IRON);
  figureAt(b, 0, 1.06, 0, 0, 0.72);
  return [0.37, 3.96];
}
function eichel(b) {
  const { F } = b;
  const eisen = CITY.ink;
  F.rbox(0, 0.09, -0.43, 0.54, 0.56, 0.53, 0.054, eisen);
  F.lathe(0, 0, -0.43, [[0.38, 0.59], [0.24, 0.88], [0.147, 2.49], [0.244, 2.64], [0.29, 2.92], [0.04, 2.98]], eisen);
  kreis(11, 0.22, (x, z) => F.rod([x, 0.84, z - 0.43], [x * 0.68, 2.51, z * 0.68 - 0.43], 0.017, PAL.darkMetal));
  for (const y of [0.63, 0.89, 2.53, 2.91]) F.torus(0, y, -0.43, y < 0.7 ? 0.32 : 0.248, 0.029, eisen);
  F.rod([0.06, 2.85, -0.43], [0.55, 2.79, -0.43], 0.046, IRON);
  F.rod([0.55, 2.79, -0.43], [0.55, 0.79, -0.43], 0.041, IRON);
  F.ball(0.55, 0.74, -0.43, 0.102, IRON, { sy: 1.46 });
  F.cyl(0.55, 0.78, -0.43, 0.119, 0.083, 0.092, PAL.asphalt);
  b.at(-0.49, 0, 0.34, 0, () => becken(b, 0.68, 0.31, 8));
  b.at(0, 0, -0.43, 0, () => spout(b, -0.58, 0.18, 1.18, 0.31, { len: 0.34, v: 0.94, col: eisen }));
  return [0.31, 3.01, true];
}

// Vom alten öffentlichen Brunnen ist die Haube als Pavillon erhalten.
// Im Spiel liegt unter dem offenen Dach wieder ein Schacht.
function pavillondach(b) {
  const { F } = b;
  const weiss = CITY.ivory;
  const brett = PAL.darkMetal;
  const rand = { seg: 8, facet: true, a0: PI / 8 };
  F.cyl(0, 0.1, 0, 1.89, 1.89, 0.17, weiss, rand);
  F.box(0, 0.1, 1.86, 1.29, 0.084, 0.41, CITY.wood);
  F.lathe(0, 0, 0, [[0.74, 0.27], [0.74, 0.98], [0.82, 1.04], [0.82, 1.18], [0.62, 1.18], [0.62, 0.31]], CITY.wood, rand);
  b.W.pool(0, 1.02, 0, 0.62, SURF, rand);
  // Der Eimer hängt am Seil über dem Schacht: Ohne ihn hielt man das Ganze für einen Musikpavillon
  F.rod([0, 1.86, 0], [0, 2.66, 0], 0.022, CITY.sandDark);
  F.lathe(0, 1.36, 0, [[0.17, 0], [0.24, 0.36], [0.2, 0.36], [0.17, 0.06]], PAL.steel, { seg: 14, bottom: true, ks: [0.8, 1.05, 0.9, 0.6] });
  b.xf([0, 1.72, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.22, 0.016, IRON, { a0: PI / 2, a1: 1.5 * PI }));
  kreis(8, 1.77, (x, z) => F.box(x, 0.23, z, 0.14, 2.43, 0.14, weiss), PI / 8);
  kreis(8, 1.64, (x, z, a, i) => b.at(x, 0, z, a, () => {
    F.box(0, 2.34, 0, 1.36, 0.29, 0.16, brett);
    if (!i) return;
    for (let j = -4; j <= 4; j++) F.box(j * 0.14, 0.27, 0, 0.138, 0.64, 0.088, brett, { k: 1 + 0.05 * j });
    F.box(0, 0.91, 0, 1.39, 0.083, 0.19, weiss);
    F.box(0, 0.65, -0.22, 1.21, 0.079, 0.41, brett);
  }));
  F.cyl(0, 2.63, 0, 2.16, 2.16, 0.11, weiss, { ...rand, bottom: true });
  F.lathe(0, 0, 0, [[2.16, 2.74], [1.83, 2.92], [1.37, 3.42], [0.34, 3.67], [0.12, 3.81]], PAL.walnut, rand);
  F.ball(0, 3.86, 0, 0.144, weiss);
  figureAt(b, 0, 3.98, 0, 0, 0.52);
  return [1.02, 4.52, true];
}
export const DORFBRUNNEN = { radpumpe, monolith, birx, sosberg, strick, stauden, hoerner, jagdhaus, hintergasse, lueftung, burgplatz, eichel, pavillondach };
