// Kleine Anlagen mit eigener räumlicher Anordnung und ortsspezifischen Ausläufen.
import { CITY, PAL, mix } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { kreis, becken, bogen, duese, figur, sockel, schale } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';
import { tub } from './parts.js';

const paar = [-1, 1];
const { PI } = Math;

function rechteck(b, { w, d, nx, n, h, vorbau }, rnd) {
  if (d < 0.5) {
    b.F.box(0, 0.1, 0, w, 0.36, d, STONE);
    for (const k of paar) {
      b.F.box(0, 0.46, k * (d - 0.06) / 2, w, 0.15, 0.06, STONE);
      b.F.box(k * (w - 0.06) / 2, 0.46, 0, 0.06, 0.15, d - 0.12, STONE);
    }
    b.W.poolRect(0, 0.53, 0, w - 0.12, d - 0.12, SURF);
  } else trog(b, 0, 0, w, d, 0.53);
  if (vorbau) trog(b, 0, -d / 2 - 0.23, w * 0.38, 0.79, 0.39);
  for (let i = 0; i < nx; i++) for (let j = 0; j < n; j++) {
    const x = (w - 0.54) * ((i + 0.5) / nx - 0.5);
    const z = (d - 0.54) * ((j + 0.5) / n - 0.5);
    figureAt(b, x, 0.53, z, 0, d < 0.5 ? 0.05 : 0.07);
    duese(b, x, z, 0.53, h * (1 - 0.18 * Math.abs(x + z)), rnd);
  }
  return [0.53, h + 0.73];
}
function trink(b, { dach, sockel: fuss, nase, sprudel, pavillon }) {
  const { F } = b;
  const c = nase ? PAL.petrol : PAL.steel;
  const y = 0.48;
  const h = dach ? 1.33 : 1.67;
  // Die Säule steht hinter dem Becken (sein Rand reicht bis z = -0,64) und nicht darin
  const z = fuss ? -1.19 : dach ? -0.91 : -0.98;
  if (fuss) F.box(0, 0.1, -1.18, 1.21, 0.79, 1.07, STONE);
  if (dach) {
    F.rbox(0, 0.13, z, 0.51, h - 0.13, 0.52, 0.021, PAL.steel);
    F.extrude([[-0.26, h], [0.26, h], [-0.26, h + 0.23]], z - 0.27, z + 0.27, PAL.steel);
    F.ball(0, 1.1, z - 0.3, 0.071, 0x289ac9);
  } else {
    F.cyl(0, 0.12, z, 0.35, 0.25, h, sprudel ? STONE : c);
    for (const t of [0.25, 1.46, 1.59]) F.torus(0, t, z, t < 1 ? 0.35 : 0.28, 0.039, c);
  }
  if (pavillon) {
    kreis(8, 2.26, (x, dz) => F.cyl(x, 0.13, dz, 0.081, 0.081, 2.44, CITY.wood), PI / 8);
    F.cyl(0, 2.54, 0, 2.71, 0.07, 0.86, PAL.conifer[0], { seg: 8, a0: PI / 8, bottom: true });
    F.torus(0, 2.52, 0, 2.51, 0.081, CITY.wood, { seg: 8, a0: PI / 8 });
  }
  if (sprudel) for (let i = 0; i < 9; i++) F.ball(0.27 * Math.sin(i), 0.94 + i * 0.14, z + 0.2, 0.1 + (i % 3) * 0.04, 0x48a8d7);
  b.at(0, 0, 0.34, 0, () => becken(b, 0.91, y));
  if (nase) {
    // Die Nase ist ein Rohr aus einem Stück: gerade heraus und vorn im Bogen nach unten
    const p = (i) => [0, 1.16 + 0.2 * Math.cos((i * PI) / 16), z + 0.65 + 0.2 * Math.sin((i * PI) / 16)];
    F.rod([0, 1.36, z + 0.2], p(0), 0.077, c, { seg: 10 });
    for (let i = 0; i < 8; i++) F.rod(p(i), p(i + 1), 0.077, c, { seg: 10 });
    bogen(b, p(8), [0, -0.3, 0.09], y);
  } else b.at(0, 0, z + 0.17, 0, () => spout(b, 0, 0, 1.11, y, { len: -0.32 - z, v: 0.64, col: c }));
  return [y, pavillon ? 3.44 : sprudel ? 2.21 : h + 0.21, true];
}

// Die Buchstaben auf der Edelstahlsäule: Striche in einem Feld von 0,6 Breite und 1 Höhe
const BUCHSTABEN = {
  T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]],
  R: [[[0, 0], [0, 1], [0.45, 1], [0.6, 0.88], [0.6, 0.62], [0.45, 0.5], [0, 0.5]], [[0.3, 0.5], [0.6, 0]]],
  I: [[[0.3, 0], [0.3, 1]]],
  N: [[[0, 0], [0, 1], [0.6, 0], [0.6, 1]]],
  K: [[[0, 0], [0, 1]], [[0.6, 1], [0, 0.42]], [[0.2, 0.6], [0.6, 0]]],
  W: [[[0, 1], [0.14, 0], [0.3, 0.7], [0.46, 0], [0.6, 1]]],
  A: [[[0, 0], [0.3, 1], [0.6, 0]], [[0.12, 0.34], [0.48, 0.34]]],
  S: [[[0.6, 0.86], [0.46, 1], [0.14, 1], [0, 0.86], [0, 0.64], [0.14, 0.52], [0.46, 0.48], [0.6, 0.36], [0.6, 0.14], [0.46, 0], [0.14, 0], [0, 0.14]]],
  E: [[[0.6, 1], [0, 1], [0, 0], [0.6, 0]], [[0, 0.52], [0.5, 0.52]]],
};

/**
 * Der Euro-Trinkbrunnen in Seesen nach den Fotos der Stadt: eine schlanke Säule aus gebürstetem Edelstahl, oben schräg
 * abgeschnitten, in der Mitte der Schräge die Düse, an der Flanke von unten nach oben dunkle Schrift. Kein Becken, das
 * Wasser läuft vorn in einen Abfluss. ball: Daneben liegt ein Fußball in echter Größe, den es am Original nicht gibt
 * (der Eigentümer, 28.12.2026: „Mit Fußball daneben“, „Mach den Fußball aber kleiner“). Er erinnert an die EM 2024.
 */
function edelstahl(b, { ball }) {
  const [r, hoch, tief] = [0.17, 1.62, 1.2];
  const seg = b.lod ? 16 : 40;
  const rand = (a, k = 1) => [k * r * Math.sin(a), (hoch + tief) / 2 - (k * (hoch - tief) * Math.cos(a)) / 2, k * r * Math.cos(a)];
  b.at(0, 0, -0.1, -0.75, () => {
    const [P, N, K, mantel] = [[], [], [], []];
    for (let i = 0; i <= seg; i++) {
      const a = (i * 2 * PI) / seg;
      const [x, y, z] = rand(a);
      P.push(x, 0.09, z, x, y, z);
      N.push(x / r, 0, z / r, x / r, 0, z / r);
      // gebürstet: helle und dunkle Bahnen von unten nach oben
      const glanz = 0.93 + 0.17 * Math.sin(3 * a + 0.6) + 0.08 * Math.sin(8 * a);
      K.push(glanz * 0.9, glanz);
      if (i < seg) mantel.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1);
    }
    b.G.mesh(P, N, mantel, PAL.steel, { glas: false }, null, K);
    const steil = Math.atan2(hoch - tief, 2 * r);
    const auf = [0, Math.cos(steil), Math.sin(steil)];
    const schraege = [[0, (hoch + tief) / 2, 0]];
    for (let i = 0; i < seg; i++) schraege.push(rand((i * 2 * PI) / seg));
    b.G.mesh(schraege.flat(), schraege.flatMap(() => auf), schraege.slice(1).flatMap((_, i) => [0, i + 1, ((i + 1) % seg) + 1]), mix(PAL.steel, 0xffffff, 0.25), { glas: false });
    const mitte = [0, (hoch + tief) / 2, 0];
    b.F.rod(mitte, mitte.map((w, i) => w + 0.012 * auf[i]), 0.03, PAL.steel, { seg: 12, caps: true });
    b.F.rod(mitte, mitte.map((w, i) => w + 0.022 * auf[i]), 0.014, PAL.darkMetal, { seg: 8, caps: true });
    bogen(b, mitte.map((w, i) => w + 0.02 * auf[i]), [0, 0.95, 1.02], 0.112, 0.017);
    if (!b.lod) schriftband(b, 'TRINKWASSER', r + 0.003, 1.75, 0.2, 0.092);
    // Abfluss im Pflaster
    b.F.lathe(0, 0, 0.66, [[0.37, 0.09], [0.36, 0.122], [0.31, 0.122], [0.3, 0.1]], PAL.steel, { seg: 24, top: false });
    b.W.pool(0, 0.112, 0.66, 0.31, SURF, { seg: 24, hit: 0.03 });
  });
  if (ball) figureAt(b, 0.42, 0.09, 0.1, 0.2, 0.24);
  return [0.112, hoch, true];
}

/** Schrift um die Säule (Halbmesser r), von unten (y0) nach oben zu lesen, die Zeile in Richtung a; h: Höhe der Buchstaben. */
function schriftband(b, wort, r, a, y0, h) {
  const dick = 0.13;
  // u: entlang der Zeile (nach oben), v: quer dazu um die Säule, oben am Buchstaben ist links
  const ort = (u, v) => {
    const w = a - ((v - 0.5) * h) / r;
    return [[r * Math.sin(w), y0 + u * h, r * Math.cos(w)], [Math.sin(w), 0, Math.cos(w)]];
  };
  let u0 = 0;
  for (const z of wort) {
    for (const zug of BUCHSTABEN[z]) for (let i = 1; i < zug.length; i++) {
      const [[au, av], [bu, bv]] = [zug[i - 1], zug[i]];
      const l = Math.hypot(bu - au, bv - av);
      const [du, dv] = [((bu - au) / l) * dick * 0.5, ((bv - av) / l) * dick * 0.5];
      // in Stücken um die Rundung, sonst schnitte ein langer Strich durch das Blech
      const n = Math.ceil(Math.abs(bv - av) / 0.25) || 1;
      const [P, N, idx] = [[], [], []];
      for (let j = 0; j <= n; j++) {
        const [u, v] = [au - du + ((bu - au + 2 * du) * j) / n, av - dv + ((bv - av + 2 * dv) * j) / n];
        for (const k of paar) {
          const [e, m] = ort(u0 + u - k * dv, v + k * du);
          P.push(...e);
          N.push(...m);
        }
        if (j < n) idx.push(2 * j, 2 * j + 1, 2 * j + 3, 2 * j, 2 * j + 3, 2 * j + 2);
      }
      b.F.mesh(P, N, idx, CITY.ink);
    }
    u0 += 0.86;
  }
}
function labyrinth(b, o, rnd) {
  const { F } = b;
  trog(b, 0, 0, 5.51, 4.12, 0.51);
  for (const k of paar) b.at(0, 0, 0, k > 0 ? 0 : PI, () => {
    F.box(0.67, 0.22, -0.72, 3.93, 0.51, 0.24, STONE);
    F.box(-1.27, 0.22, -0.099, 0.24, 0.51, 1.47, STONE);
    for (let j = 0; j < 5; j++) duese(b, (j - 2) * 0.92, 1.28, 0.51, 0.39 + 0.13 * j, rnd);
  });
  duese(b, 0, 0, 0.51, 1.56, rnd);
  return [0.51, 2.31];
}
function ziegen(b) {
  becken(b, 1.39, 0.53, 8);
  sockel(b, 0, 0, 2.41, 0.44, 4);
  b.F.cyl(0, 2.41, 0, 0.51, 0.09, 0.25, STONE, { seg: 4, bottom: true });
  kreis(4, 0, (x, z, a) => spout(b, a, 0.24, 1.31, 0.53, { len: 0.29, v: 0.83 }));
  for (const k of paar) {
    figureAt(b, k * 1.81, 0.12, 0.24, -k * 1.26, 0.94);
    figureAt(b, k * 1.39, 0.12, 1.22, k * 1.13, 0.51);
  }
  return [0.53, 2.69];
}
function robben(b, o, rnd) {
  becken(b, 2.81, 0.39, 0, 0.84);
  b.F.ball(0, 0.36, -0.42, 1.68, STONE, { sy: 0.2, sz: 0.62, ws: 9, hs: 5 });
  for (const k of paar) figureAt(b, k * 0.67, 0.62, -0.44, -k * 0.93, k === 1 ? 1.46 : 1.16);
  for (let i = -2; i <= 2; i++) duese(b, i * 0.68, 1.22, 0.39, 0.24 + 0.12 * Math.abs(i), rnd);
  return [0.39, 2.11, true];
}
function see(b, o, rnd) {
  becken(b, 3.69, 0.34, 0, 0.73);
  for (const k of paar) for (const s of paar) {
    const x = k * 1.79;
    const z = s * 0.92;
    figureAt(b, x, 0.33, z, 0, 0.17);
    duese(b, x, z, 0.34, 2.44 + s * 0.37, rnd, 0.089);
    kreis(5, 0.27, (dx, dz) => duese(b, x + dx, z + dz, 0.34, 1.75, rnd, 0.041));
  }
  return [0.34, 3.41];
}
function rose(b, o, rnd) {
  trog(b, 0, 0, 4.98, 3.49, 0.44);
  b.F.box(0, 0.21, 0, 2.04, 0.51, 1.58, STONE);
  figureAt(b, 0.37, 0.72, 0, -0.13, 2.16);
  duese(b, -0.68, 0.11, 0.72, 1.37, rnd, 0.079);
  return [0.44, 2.93, true];
}
function zwei(b, o, rnd) {
  becken(b, 3.28, 0.37);
  // Ein zweiter, vollständig im äußeren Trog liegender Ring.
  becken(b, 2.17, 1.04);
  kreis(12, 1.39, (x, z, a, i) => {
    figureAt(b, x, 1.04, z, 0, 0.08);
    duese(b, x, z, 1.04, 1.71 + i % 2 * 0.23, rnd, 0.057);
    bogen(b, [1.59 * x, 1.03, 1.59 * z], [0.41 * x, 0.07, 0.41 * z], 0.37);
  });
  duese(b, 0, 0, 1.04, 2.42, rnd);
  return [0.37, 3.71];
}
function nadeln(b) {
  becken(b, 2.37, 0.49);
  sockel(b, 0, 0, 1.01, 1.18, 12);
  kreis(3, 0.61, (x, z, a, i) => {
    figureAt(b, x, 1, z, a, i === 0 ? 3.12 : 2.74);
    for (const k of paar) spout(b, a + 0.31 * k, 0.99, 0.92, 0.49, { len: 0.24 });
  }, PI);
  return [0.49, 4.14];
}
function krug(b) {
  trog(b, 0, 0.68, 2.61, 1.34, 0.42);
  b.F.box(0, 0.11, -0.41, 1.33, 0.67, 1.12, STONE);
  figureAt(b, 0, 0.78, -0.49, 0, 1.91);
  for (const k of paar) figur(b, 'palme', k * 1.42, 0.13, -0.62, k, 3.14, 'bunt');
  bogen(b, [0.11, 2.61, 0.27], [0, 0.13, 0.57], 0.42);
  return [0.42, 3.28, true];
}
function regenbaum(b, o, rnd) {
  becken(b, 2.87, 0.28);
  figureAt(b, -0.67, 0.17, 0, 0.17, 3.67);
  kreis(21, 1.07, (x, z) => bogen(b, [x - 0.67, 2.58, z], [0.16 * x, -0.19, 0.16 * z], 0.28, 0.026));
  b.F.ball(1.47, 0.28, 0.16, 0.81, STONE, { sy: 0.34 });
  figur(b, 'schwein', 1.44, 0.53, 0.13, -0.69, 0.93);
  alligator(b);
  for (const x of [0.99, 1.42, 1.85]) duese(b, x, -0.97, 0.28, 0.61, rnd);
  return [0.28, 3.97, true];
}
function winkel(b) {
  trog(b, 0, -0.49, 2.41, 1.49, 0.91);
  trog(b, 0.39, 0.86, 1.63, 1.31, 0.56);
  b.F.box(-0.74, 0.11, 0.53, 0.39, 1.61, 0.39, STONE);
  b.at(-0.74, 0, 0.53, PI, () => spout(b, 0, 0.16, 1.46, 0.91, { len: 0.46, v: 0.88 }));
  b.at(0.46, 0, 0.14, 0, () => spout(b, 0, 0, 0.97, 0.56, { len: 0.29, v: 0.73 }));
  return [0.56, 1.77, true];
}
function rinne(b) {
  trog(b, -1.11, 0, 1.67, 1.41, 0.83);
  trog(b, 0.97, 0, 2.56, 0.53, 0.42);
  b.F.box(-1.11, 0.09, -0.89, 1.94, 1.59, 0.47, STONE);
  b.at(-1.11, 0, -0.71, 0, () => spout(b, 0, 0, 1.23, 0.83));
  b.at(-0.29, 0, 0, PI / 2, () => spout(b, 0, 0, 0.89, 0.42, { len: 0.27 }));
  return [0.42, 1.74, true];
}
function drei(b) {
  trog(b, 0, 0.44, 4.23, 1.74, 0.58);
  b.F.rbox(0, 0.11, -0.62, 4.59, 1.91, 0.51, 0.12, STONE);
  for (const x of [-1.25, 0, 1.25]) b.at(x, 0, -0.38, 0, () => {
    b.F.ball(0, 1.47, 0, 0.23, IRON, { sz: 0.43 });
    spout(b, 0, 0, 1.47, 0.58, { col: CITY.gold, v: 0.94 });
  });
  for (const k of paar) tub(b, k * 2.46, 0.11, 0.46, 0.31);
  return [0.58, 2.07, true];
}
function dorfwand(b) {
  const { F } = b;
  F.rbox(0, 0.11, -0.74, 2.11, 2.48, 0.47, 0.08, STONE);
  F.ball(0, 2.51, -0.74, 1.04, STONE, { sy: 0.39, sz: 0.23 });
  figur(b, 'esche', -1.36, 0.11, -0.91, 1.31, 3.74, 'bunt');
  F.cyl(0, 0.11, 0.29, 0.42, 0.24, 1.13, STONE);
  b.at(0, 0, 0.29, 0, () => {
    const y = schale(b, 1.19, 0.83, 0.14, 0);
    b.at(0, 0, -0.81, 0, () => spout(b, 0, 0, 2.11, y, { len: 0.43, v: 0.81 }));
  });
  return [1.46, 3.94, true];
}
export const TRINKSTELLEN = {
  rechteck, trink, edelstahl, labyrinth, ziegen, robben, see, rose, zwei, nadeln, krug, regenbaum, winkel, rinne, drei, dorfwand,
};

// Der Alligator liegt halb im Wasser vor dem Baum in Kissimmee.
function alligator(b) {
  const { F } = b;
  const haut = PAL.conifer[0];
  b.at(0.91, 0.33, 1.57, 1.21, () => {
    F.ball(0, 0, 0, 0.23, haut, { sy: 0.69, sz: 2.16 });
    F.rod([0, 0, -0.29], [-0.12, -0.05, -0.99], 0.187, haut, { r1: 0.019 });
    F.ball(0, 0.04, 0.57, 0.18, haut, { sy: 0.57, sz: 1.97 });
    F.ball(0, -0.04, 0.61, 0.15, 0xabc179, { sy: 0.45, sz: 2.04 });
    for (const k of paar) {
      F.ball(k * 0.111, 0.15, 0.42, 0.059, CITY.gold);
      F.ball(k * 0.123, 0.16, 0.47, 0.027, CITY.ink);
      for (const j of paar) F.rod([k * 0.12, 0, j * 0.23], [k * 0.34, -0.042, j * 0.31], 0.082, haut, { r1: 0.054 });
      for (let j = 0; j < 5; j++) {
        F.cyl(k * 0.083, 0.119, j * 0.12 - 0.29, 0.052, 0.009, 0.094, PAL.fir, { seg: 4 });
        F.cyl(k * (0.157 - j * 0.012), -0.024, j * 0.052 + 0.59, 0.014, 0.032, 0.059, PAL.chalk, { seg: 5 });
      }
    }
  });
}
