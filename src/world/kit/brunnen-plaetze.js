// Marktbrunnen und Figurengruppen. Maße der Plätze in ortsprofil.js, Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, SAND, IRON, SURF, mask, figureAt, spout } from './brunnen-formen.js';
import { PATINA } from './brunnen-familie2.js';
import { kreis, becken, bogen, bogenduese, duese, figur, sockel, schale } from './brunnen-bauteile.js';

// Radius, Ecken (0 = rund), Wasserlinie, Höhe und Fußbreite des Stocks, Ausläufe, Figurenhöhe.
const STOCK = {
  kelchtrog: [2.16, 8, 0.83, 2.14, 0.48, 2, 1.73],
  weinmarkt: [2.28, 8, 0.61, 2.58, 0.46, 4, 1.59],
  spengler: [2.73, 8, 0.84, 2.83, 0.62, 4, 1.49],
  johannis: [1.71, 6, 0.56, 1.52, 0.41, 2, 1.41],
  aehren: [2.24, 10, 0.58, 1.72, 0.42, 3, 1.91],
  medaillon: [2.84, 8, 0.71, 2.71, 0.67, 4, 1.97],
  laugen: [2.01, 0, 0.54, 1.46, 0.69, 3, 1.82],
  schellen: [2.94, 12, 0.48, 1.58, 0.53, 6, 1.91],
  alaaf: [3.23, 0, 0.53, 1.68, 0.64, 5, 1.91],
  halskrause: [2.46, 6, 0.8, 2.31, 0.64, 3, 1.67],
  kunz: [2.12, 8, 0.43, 1.39, 0.71, 2, 2.06],
  dom: [3.12, 0, 0.44, 1.47, 0.67, 0, 2.14],
  bug: [2.75, 0, 0.56, 1.77, 0.51, 2, 1.74],
  schwan: [2.24, 0, 0.41, 0.61, 0.8, 0, 1.91],
  flosse: [2.66, 0, 0.48, 0.92, 0.59, 0, 2.66],
  loeschen: [1.93, 8, 0.63, 1.41, 0.71, 2, 1.64],
  ringelnatz: [1.87, 0, 0.49, 1.28, 0.57, 3, 1.51],
  dichter: [1.91, 4, 0.51, 1.53, 0.51, 1, 1.6],
  urkunde: [2.69, 8, 0.57, 2.01, 0.68, 4, 1.91],
  grossherzog: [2.72, 0, 0.56, 2.71, 0.67, 2, 1.21],
  orberrad: [2.44, 6, 0.77, 1.74, 0.54, 4, 1.21],
  verband: [2.57, 0, 0.46, 1.16, 0.79, 2, 1.62],
  sturz: [2.37, 0, 0.45, 0.48, 0.61, 0, 2.46],
  heirat: [2.26, 0, 0.45, 0.63, 0.82, 0, 1.81],
  heide: [2.5, 0, 0.52, 1.14, 0.63, 4, 1.43],
  banner: [2.41, 8, 0.81, 2.45, 0.53, 4, 1.53],
  schilde: [2.29, 6, 0.66, 2.73, 0.72, 3, 1.81],
  andreaskreuz: [1.71, 8, 0.61, 2.01, 0.38, 4, 1.24],
  gitter: [2.68, 8, 0.64, 2.71, 0.52, 4, 1.65],
  barbara: [2.02, 8, 0.63, 1.72, 0.54, 2, 1.48],
  roland: [2.6, 0, 0.78, 2.27, 0.63, 4, 1.78],
  mond: [2.59, 8, 0.68, 2.43, 0.43, 3, 1.67],
  rotmarmor: [3.06, 0, 0.52, 3.08, 0.56, 4, 1.53],
  lullus: [1.8, 0, 0.62, 1.58, 0.47, 2, 1.19],
  vierroehren: [2.37, 8, 0.72, 2.23, 0.66, 4, 0.96],
  simson: [2.58, 8, 0.72, 2.33, 0.69, 4, 1.67],
  horn: [2.13, 0, 0.62, 1.98, 0.43, 6, 1.37],
  ludwig: [2.92, 0, 0.52, 2.38, 0.61, 4, 1.93],
  merkur: [2.69, 0, 0.51, 1.42, 0.42, 6, 1.87],
  neun: [2.53, 0, 0.91, 2.04, 0.55, 9, 1.36],
  student: [1.77, 0, 0.69, 1.29, 0.41, 1, 1.21],
  syrenka: [3.05, 0, 0.36, 1.24, 0.89, 8, 2.47],
  veljmies: [2.32, 0, 0.45, 0.81, 0.51, 0, 1.99],
  raben: [2.44, 8, 0.59, 1.01, 0.63, 4, 3.1],
};

function markt(b, pass, rnd) {
  const { F } = b;
  const typ = pass.extra;
  const [r, n, wy, h, fuss, aus, figurH] = STOCK[typ];
  if (typ === 'kelchtrog') {
    F.lathe(0, 0, 0, [[1.61, 0.09], [1.61, 0.25], [2.16, 0.84], [2.16, 0.95], [1.98, 0.95], [1.59, 0.45]], STONE, { seg: 8, facet: true });
    b.W.pool(0, wy, 0, 1.94, SURF, { seg: 8 });
  } else becken(b, r, wy, n);
  const viereck = ['banner', 'rotmarmor', 'vierroehren', 'gitter', 'student'].includes(typ);
  sockel(b, 0, 0, h, fuss, viereck ? 4 : n || 24);
  if (typ === 'gitter' || typ === 'weinmarkt') {
    if (typ === 'weinmarkt') {
      kreis(8, r - 0.06, (x, z) => F.ball(x, wy + 0.86, z, 0.113, SAND), Math.PI / 8);
      kreis(10, 0.31, (x, z) => F.cyl(x, wy, z, 0.053, 0.051, h - wy - 0.12, STONE));
    }
    // Die geraden Abschnitte sitzen auf den acht Seiten des Beckens.
    kreis(8, 0, (x, z, a) => b.at(0, wy + 0.11, 0, a, () => {
      const tief = (r - 0.1) * Math.cos(Math.PI / 8);
      const breit = tief * Math.tan(Math.PI / 8);
      for (const y of [0.07, 0.56]) F.box(0, y, tief, 2 * breit + 0.02, 0.037, 0.041, IRON);
      for (let j = -2; j < 2; j++) {
        const px = breit * j / 2;
        F.cyl(px, 0, tief, 0.023, 0.023, 0.67, IRON);
        F.ball(px, 0.68, tief, 0.045, CITY.gold);
        if (!b.lod) b.xf([px + breit / 4, 0.33, tief], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.21, 0.019, IRON));
      }
    }));
  }
  if (typ === 'ludwig' || typ === 'horn') schale(b, wy + 0.56, typ === 'horn' ? 1.04 : 1.71, wy, typ === 'horn' ? 6 : 12, PATINA);
  if (typ === 'syrenka') {
    F.ball(0, 0.68, 0, 0.87, STONE, { sx: 1.14, sy: 0.65, ws: 9, hs: 5 });
    kreis(12, 2.42, (x, z) => duese(b, x, z, wy, 0.33, rnd));
  } else if (typ === 'veljmies') {
    kreis(10, 1.81, (x, z) => bogenduese(b, x, z, wy, [-0.62 * x, 3.87, -0.62 * z]));
  } else if (typ === 'mond' || typ === 'merkur') {
    F.torus(0, h - 0.13, 0, fuss * 0.88, 0.053, CITY.gold);
    kreis(6, fuss * 0.91, (x, z) => F.ball(x, h - 0.27, z, 0.063, PATINA));
  } else if (typ === 'roland' || typ === 'simson') {
    kreis(8, fuss * 0.83, (x, z) => F.cyl(x, wy, z, 0.081, 0.077, h - wy - 0.08, SAND));
  }
  if (typ === 'dichter') F.box(0.038, h + 0.48, 0.44, 0.051, 0.55, 0.031, PAL.red);
  if (typ === 'schellen') kreis(12, r - 0.11, (x, z) => F.ball(x, wy + 0.19, z, 0.113, CITY.gold), Math.PI / 12);
  if (typ === 'medaillon') {
    F.ball(0, 2.01, 0.49, 0.33, CITY.gold, { sz: 0.25 });
    F.ball(0, 2.06, 0.57, 0.135, STONE);
    F.ball(0, 1.91, 0.57, 0.11, STONE, { sx: 1.66, sy: 0.61 });
  }
  if (typ === 'alaaf') kreis(7, 2.36, (x, z, a) => {
    sockel(b, x, z, 0.65, 0.31);
    figur(b, 'kind', x, 0.65, z, a + Math.PI / 2, 1.02, 'bronze');
  });
  if (typ === 'kunz') for (const k of [-1, 1]) b.at(k * 2.45, 0.09, 0.29, -k * 0.35, () => {
    F.cyl(0, 0, 0, 0.059, 0.059, 1.12, IRON);
    F.box(0, 0.96, 0, 0.89, 0.66, 0.076, IRON);
    for (let i = 0; i < 5; i++) F.box(-0.02, 1.06 + i * 0.11, 0.043, i === 4 ? 0.39 : 0.68, 0.028, 0.012, SAND);
  });
  if (typ === 'verband') kreis(4, 1.77, (x, z) => F.box(x, 0.12, z, 0.41, z > 0 ? 1.63 : 2.45, 0.38, STONE), Math.PI / 4);
  if (typ === 'bug') {
    F.lathe(0, wy, 0, [[0.38, 0], [0.86, 1.01], [0.91, 1.16], [0.83, 1.21]], CITY.wood, { seg: 4, sz: 1.68 });
    F.rod([0, wy, 0.57], [0, h + 0.24, 1.51], 0.11, CITY.woodDark);
  }
  if (typ === 'heide') kreis(16, 2.39, (x, z, a) => figureAt(b, x, wy + 0.1, z, a, 0.34));
  if (typ === 'dom' || typ === 'flosse') kreis(typ === 'dom' ? 12 : 7, r - 0.48, (x, z) => bogenduese(b, x, z, wy, [-0.57 * x, 4.65, -0.57 * z]));
  if (typ === 'sturz' || typ === 'schwan' || typ === 'heirat') kreis(typ === 'sturz' ? 15 : typ === 'schwan' ? 9 : 11, 1.61, (x, z, a, i) => duese(b, x, z, wy, 0.19 + (i % 3) * 0.16, rnd, 0.035));
  kreis(aus, 0, (x, z, a) => {
    const y = Math.min(wy + 0.65, h - 0.21);
    const speier = ['banner', 'vierroehren', 'gitter', 'simson', 'neun', 'barbara'].includes(typ);
    const ra = fuss * (viereck ? 0.49 : 0.68);
    if (speier) b.at(0, y, 0, a, () => mask(b, 0, 0, ra, typ === 'neun' ? 0.64 : 1.09, PATINA));
    const oben = typ === 'horn' || typ === 'ludwig';
    spout(b, a, ra, oben ? h - 0.22 : y, oben ? wy + 0.56 + (typ === 'horn' ? 0.36 : 0.6) : wy, { len: oben ? 0.21 : 0.38, v: oben ? 0.74 : Math.min(r * 0.74, (r * (n ? Math.cos(Math.PI / n) : 1) - ra - 0.72) * 2.36), col: speier ? PATINA : IRON });
  }, typ === 'bug' ? Math.PI / 2 : 0);
  const a = typ === 'horn' ? 0.42 : typ === 'schwan' ? 0.94 : typ === 'flosse' ? -0.31 : 0;
  figureAt(b, 0, h, typ === 'bug' ? 0.81 : 0, a, figurH);
  return [wy, h + figurH * 1.37];
}

function gruppe(b, pass) {
  const typ = pass.extra;
  const graz = typ === 'johann';
  const nimes = typ === 'pradier';
  const passau = typ === 'dreiFluesse';
  const wy = graz ? 0.52 : 0.69;
  const r = graz ? 4.77 : 3.03;
  becken(b, r, wy, graz ? 8 : 0, nimes ? 0.77 : 1);
  const h = graz ? 3.72 : nimes ? 2.91 : passau ? 2.77 : 2.62;
  sockel(b, 0, 0, h, graz ? 1.23 : 0.87, graz ? 4 : 12);
  if (typ === 'saxonia') for (let i = 0; i < 3; i++) b.F.cyl(0, 0.39 + 0.16 * i, 0, 1.77 - i * 0.16, 1.77 - i * 0.16, 0.16, STONE, { seg: 12 });
  const leute = graz ? ['grazie', 'quelle', 'grazie', 'quelle'] : nimes ? ['sitzend', 'sitzend', 'sitzend', 'sitzend'] : passau ? ['engel', 'engel', 'engel'] : ['spinnerin', 'schmied'];
  kreis(leute.length, graz ? 1.99 : 1.16, (x, z, a, i) => {
    const y = wy + (graz ? 0.66 : 0.35);
    sockel(b, x, z, y, graz ? 0.59 : 0.38);
    figur(b, leute[i], x, y, z, a, graz ? 1.67 : 1.11, pass.mat);
    if (passau) delfin(b, x * 1.45, wy, z * 1.45, a, 0.52);
    else if (nimes) b.F.ball(x * 1.5, 1.17, z * 1.5, 0.41, STONE, { sy: 0.4 });
    const m = passau ? 1.83 : nimes ? 1.88 : 1.6;
    const v = nimes ? 0.32 : 0.74;
    bogen(b, [x * m, passau ? 1.08 : 1.19, z * m], [v * x, 0.33, v * z], wy);
    b.F.rod([x, 0.93, z], [x * m, passau ? 1.08 : 1.19, z * m], 0.059, PATINA);
  }, graz ? Math.PI / 4 : nimes ? Math.PI / 4 : passau ? 0 : Math.PI / 2);
  figureAt(b, 0, h, 0, 0, graz ? 2.34 : 1.68);
  return [wy, h + 2.45];
}

function vierpass(b, pass) {
  const wy = 0.59;
  // Vier Halbkreise um ein gemeinsames Quadrat. So führt kein Beckenrand quer durchs Wasser.
  const prien = pass.extra === 'radkranz';
  const r = prien ? 1.1 : 1.29;
  const aussen = r + 0.23;
  // (auch das Quadrat hat nur an seinen Ecken einen Rand)
  const quadrat = [[0, 0, r * Math.SQRT2], [0, r, r], [r, r, 0], [r, 0, r], [r, -r, 0], [0, -r, r], [-r, -r, 0], [-r, 0, r], [-r, r, 0]];
  b.W.poolNetz(0, wy, 0, quadrat, [1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [0, i, (i % 8) + 1]), r, SURF);
  b.F.box(0, 0.09, 0, r * 2, 0.24, r * 2, STONE);
  kreis(4, r, (x, z, a) => {
    const halb = { a0: a - Math.PI / 2, a1: a + Math.PI / 2, seg: b.lod ? 10 : 24 };
    b.F.lathe(x, 0, z, [[aussen, 0.09], [aussen, 0.23], [r + 0.17, 0.28], [r + 0.17, 0.58], [aussen, 0.62], [aussen, 0.71], [r, 0.71], [r, 0.33]], STONE, halb);
    b.W.pool(x, wy, z, r, SURF, { ...halb, c: [-x, -z] });
    b.F.cyl(x + z, 0.09, z - x, 0.24, 0.24, 0.64, STONE, { seg: 8 });
    spout(b, a, 0.49, 1.43, wy, { len: 0.54, v: 1.46 });
  });
  const h = prien ? 1.69 : 2.51;
  sockel(b, 0, 0, h, prien ? 0.68 : 0.86, 8);
  figureAt(b, 0, h, 0, 0, 1.69);
  return [wy, 4.38];
}

function garten(b, pass) {
  const wurm = pass.extra === 'sieben';
  const wy = 0.61;
  const r = wurm ? 1.63 : 1.87;
  becken(b, r + 0.41, wy, wurm ? 7 : 0);
  kreis(wurm ? 7 : 8, r, (x, z) => {
    b.F.lathe(x, wy, z, [[0.24, 0], [0.24, 0.34], [0.14, 0.45], [0.13, 1.99], [0.21, 2.08], [0.22, 2.26]], STONE, { seg: wurm ? 8 : 16 });
    bogen(b, [x * 0.93, 1.19, z * 0.93], [-0.73 * x, 0.51, -0.73 * z], wy);
  }, Math.PI);
  b.F.lathe(0, 2.84, 0, [[r + 0.29, 0], [r + 0.31, 0.24], [r + 0.19, 0.31], [r + 0.27, 0.42], [r + 0.26, 0.52]], STONE, { seg: wurm ? 7 : 40, bottom: true });
  b.F.kuppel(0, 3.35, 0, [[r + 0.2, 0], [r - 0.07, 0.35], [r * 0.59, 0.69], [0.26, 0.89]], wurm ? STONE : PATINA, { seg: wurm ? 7 : 32 });
  if (wurm) {
    b.F.cyl(0, 4.15, 0, 0.44, 0.39, 0.27, STONE);
    figureAt(b, 0, 4.42, 0, 0, 1.34);
  } else {
    sockel(b, 0, 0, 0.94, 0.48);
    figureAt(b, 0, 0.94, 0, 0, 1.56);
    b.F.ball(0, 4.27, 0, 0.15, CITY.gold);
  }
  return [wy, wurm ? 6.14 : 4.42];
}

function kinder(b, pass) {
  const buch = pass.extra === 'buch';
  const wy = 0.53;
  const r = buch ? 1.92 : 2.16;
  becken(b, r, wy, buch ? 0 : 10, buch ? 0.69 : 1);
  sockel(b, 0, 0, 0.77, 0.49, 12);
  if (buch) {
    figureAt(b, 0, 0.77, 0, 0, 1.71);
    for (const k of [-1, 1]) {
      figur(b, 'kind', 1.58 * k, wy + 0.1, 0.62, -1.84 * k, 0.83);
      spout(b, 0.66 * k, 0.32, 0.87, wy, { len: 0.18, v: 1 });
    }
  } else {
    figureAt(b, 0, 0.77, 0, 0, 1.12);
    kreis(4, 1.25, (x, z, a, i) => {
      sockel(b, x, z, 0.71, 0.29);
      figur(b, i % 2 ? 'kind' : 'schoepfer', x, 0.71, z, a + 2.56, 1.18);
      spout(b, a + Math.PI / 4, 0.29, 0.78, wy, { len: 0.26, v: 1.45 });
    }, Math.PI / 4);
    for (const k of [-1, 1]) figur(b, 'gans', k * 1.48, wy - 0.06, 0.12, k * 1.54, 0.73);
  }
  return [wy, 2.61];
}

function schaf(b, x, z, a) {
  b.at(x, 0.66, z, a, () => {
    const F = b.F;
    F.ball(0, 0.35, 0, 0.23, SAND, { sz: 1.44 });
    F.ball(0, 0.51, 0.31, 0.13, IRON, { sz: 1.44 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.15, 0.56, 0.26, 0.068, IRON);
      for (const j of [-1, 1]) F.cyl(0.096 * k, 0, j * 0.15, 0.036, 0.055, 0.31, IRON);
    }
  });
}

function marsch(b) {
  becken(b, 3.44, 0.47, 6);
  b.F.cyl(0, 0.16, 0, 2.04, 2.04, 0.5, STONE, { seg: 6, a0: Math.PI / 6 });
  kreis(5, 1.54, (x, z, a) => schaf(b, x, z, a + 1.39));
  for (const k of [-1, 1]) figur(b, 'kind', 1.13 * k, 0.66, -0.51, k * 1.34, 0.92, 'bronze');
  figur(b, 'akkordeon', 0, 0.66, 0, -0.31, 1.42, 'bronze');
  kreis(3, 0.82, (x, z, a) => {
    figureAt(b, x, 0.66, z, a, 1.35);
    const point = bogenPunkt(a, 1.71, 0.18);
    bogen(b, [point[0], 1.75, point[1]], [1.61 * Math.sin(a), 0.47, 1.61 * Math.cos(a)], 0.47);
  });
  return [0.47, 2.24];
}

function bogenPunkt(a, r, x) {
  return [r * Math.sin(a) + x * Math.cos(a), r * Math.cos(a) - x * Math.sin(a)];
}

function paar(b, pass) {
  const butt = pass.extra === 'butt';
  const wy = 0.56;
  becken(b, butt ? 2.16 : 3.09, wy, 0, 0.72);
  for (const k of [-1, 1]) {
    sockel(b, k * 0.51, -0.3, 0.79, 0.37);
    if (k === -1) figureAt(b, -0.51, 0.79, -0.3, 0.23, 1.61);
    else figur(b, 'grazie', 0.51, 0.79, -0.3, -0.23, 1.53);
  }
  if (butt) {
    figur(b, 'fisch', 0, wy, 0.79, 0.34, 0.61);
    bogen(b, [0.036, wy + 0.54, 0.89], [0.29, 1.99, 0.52], wy);
  } else {
    kreis(8, 1.84, (x, z) => bogenduese(b, x, 0.7 * z, wy, [x * 0.34, 3.35, z * 0.22]), Math.PI / 8);
  }
  return [wy, 2.52];
}

function wettlauf(b) {
  const wy = 0.41;
  becken(b, 2.13, wy, 0, 0.73);
  sockel(b, -0.78, 0, 0.57, 0.47);
  figureAt(b, -0.78, 0.57, 0, 0.64, 1.63);
  sockel(b, 0.86, 0.11, 0.61, 0.51);
  const { F } = b;
  F.ball(0.84, 0.85, 0.11, 0.33, IRON, { sx: 1.29 });
  F.ball(1.19, 0.78, 0.24, 0.21, SAND);
  F.ball(1.36, 0.73, 0.36, 0.058, CITY.ink);
  F.ball(1.22, 0.84, 0.44, 0.031, CITY.ink);
  kreis(12, 0.28, (x, z) => F.rod([0.84 + x, 0.98, z + 0.11], [0.8 + x * 1.34, 1.26, z * 1.4 + 0.11], 0.064, IRON, { r1: 0.004 }));
  for (const x of [-0.78, 0.86]) bogenduese(b, x, 0.69, wy, [0, 2.36, 0.77]);
  return [wy, 2.3];
}

function delfin(b, x, y, z, a, s) {
  b.xf([x, y, z], [0, a, 0], s, () => {
    const { F } = b;
    F.rod([0, 0, -0.76], [0, 0.58, 0], 0.11, PATINA, { r1: 0.32, caps: true });
    F.ball(0, 0.57, 0.27, 0.33, PATINA, { sz: 1.82 });
    F.ball(0, 0.44, 0.88, 0.122, PATINA, { sz: 2 });
    F.extrude([[-0.06, 0.8], [0, 1.13], [0.12, 0.79]], -0.11, 0.13, PATINA);
    for (const k of [-1, 1]) {
      F.ball(k * 0.23, 0.67, 0.65, 0.041, CITY.ink);
      F.rod([k * 0.22, 0.51, 0.29], [k * 0.57, 0.25, 0], 0.12, PATINA, { r1: 0.016 });
    }
  });
}

function arion(b) {
  const wy = 0.47;
  becken(b, 3.27, wy);
  delfin(b, 0, wy, 0, 1.1, 1.27);
  figureAt(b, -0.07, 1.49, 0, 0, 1.71);
  kreis(5, 2.37, (x, z, a) => {
    delfin(b, x, wy - 0.09, z, a + Math.PI, 0.61);
    bogen(b, [x * 0.72, wy + 0.19, z * 0.72], [-0.49 * x, 3.99, -0.49 * z], wy);
  }, Math.PI);
  return [wy, 3.36];
}

export const PLAETZE = {
  ...Object.fromEntries(Object.keys(STOCK).map((typ) => [typ, markt])),
  johann: gruppe, pradier: gruppe, dreiFluesse: gruppe, saxonia: gruppe,
  vierpass, radkranz: vierpass, sieben: garten, tempel: garten, buch: kinder, treiben: kinder,
  marsch, butt: paar, paar, wettlauf, arion,
};
