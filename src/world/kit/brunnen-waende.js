// Quellen am Hang, Wand- und Laufbrunnen. Das Rohr sitzt jeweils vor der Wand.
import { CITY, PAL, mix } from './citycore.js';
import { STONE, IRON, spout, figureAt } from './brunnen-formen.js';
import { becken, kreis, figur, sockel, bogen } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';
import { tub, moss } from './parts.js';
import { krone, wiese } from './blumen.js';
import { RINDE } from '../../curve.js';

const { PI } = Math;
const { leaf, wood, gold } = CITY;

function mauer(b, z, breite, h, m, n) {
  const d = breite / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < n + (j % 2); i++) {
    const halb = j % 2 && (i === 0 || i === n);
    const x = d * (i - (n - 1 + j % 2) / 2 + (halb ? (i ? -0.25 : 0.25) : 0));
    b.F.rbox(x, 0.1 + j * h / m, z, (halb ? 0.5 : 1) * d - 0.014, h / m - 0.013, 0.38, 0.031, STONE, { bottom: true, k: 0.82 + ((i + j * 2) % 4) * 0.061 });
  }
}
function wand(b, { motiv: m }) {
  const { F } = b;
  const y = 0.74;
  const r = m === 'pingler' ? 1.53 : 1.13;
  let h = 2.19;
  let z;
  let lauf = 1.31;
  if (m === 'zernez') {
    trog(b, 0, 0, 3.72, 1.47, 0.83);
    F.rbox(1.59, 0.1, 0, 0.42, 1.88, 0.51, 0.025, STONE);
    tub(b, 1.59, 1.98, 0, 0.36);
    b.at(1.59, 0, 0, -PI / 2, () => spout(b, 0, 0.21, 1.61, 0.83, { len: 0.51 }));
    return [0.83, 2.61];
  }
  if (m === 'wald' || m === 'frosch') {
    const frog = m === 'frosch';
    trog(b, 0, 0.54, frog ? 2.42 : 3.79, 1.32, y);
    mauer(b, -0.49, 2.21, 1.77, 5, 3);
    for (const k of [-1, 1]) {
      b.at(k * 1.37, 0, -0.062, k * 0.85, () => mauer(b, 0, 1.38, 1.21, 4, 2));
      krone(b, [[k * 1.54, 1.14, -0.71, 0.63]]);
    }
    if (frog) {
      b.xf([0, 1.07, -0.28], [-PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.61, 0.138, STONE, { a0: -PI / 2, a1: PI / 2 }));
      figureAt(b, 0, 0.96, -0.16, 0, 0.49);
    }
    z = -0.23;
    lauf = 1.13;
  } else if (m === 'pingler' || m === 'wemb') {
    becken(b, r, y, 0, 0.74, 0.33);
    if (m === 'pingler') {
      F.rbox(0, 0.17, -0.97, 1.91, 2.88, 0.49, 0.13, STONE);
      for (const k of [-1, 1]) b.at(k * 1.35, 0, -0.61, -k * 0.63, () => {
        F.rbox(0, 0.12, 0, 1.24, 2.34, 0.43, 0.11, STONE);
        F.box(0, 2.41, 0, 1.37, 0.11, 0.54, STONE);
      });
      F.ball(0, 2.31, -0.71, 0.59, IRON, { sz: 0.18 });
      figureAt(b, 0, 1.92, -0.65, 0, 0.82);
      h = 3.05;
    } else {
      mauer(b, -0.71, 3.59, 2.88, 10, 5);
      F.rbox(0, 1.38, -0.47, 1.36, 1.29, 0.16, 0.079, PAL.sidewalk);
      figureAt(b, 0, 1.57, -0.38, 0, 0.99);
      h = 3.04;
    }
    kreis(11, 0.39, (x, dz) => F.ball(x, 1.26, dz - 0.27, 0.131, CITY.sand, { sy: 0.68 }));
    F.ball(0, 1.18, -0.27, 0.46, CITY.sand, { sy: 0.31 });
    z = 0.15;
  } else if (m === 'borni' || m === 'fels') {
    const fels = m === 'fels';
    if (fels) trog(b, 0, 0.54, 2.76, 1.53, y);
    else becken(b, 1.51, y, 9, 0.76, 0.52);
    for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) {
      const x = i * (0.79 - j * 0.03) + 0.12 * Math.sin(i - j);
      const t = 0.24 + j * (fels ? 0.395 : 0.31) + 0.08 * Math.cos(i * 5 + j);
      const dz = -0.49 - 0.13 * j + Math.abs(i) * 0.15;
      F.ball(x, t, dz, 0.57, STONE, { sy: fels ? 0.64 : 0.41, ws: 7, hs: 5, k: 0.83 + i * 0.058 });
      if ((i + j) % 3 === 0 || j === 4) F.ball(x, t + 0.176, dz + 0.28, 0.34, leaf, { sy: 0.68, ws: 7, hs: 5 });
    }
    z = -0.29;
  } else if (m === 'vaca') {
    h = 4;
    trog(b, 0, 0.36, 1.86, 1.09, y);
    F.rbox(0, 0.1, -0.68, 3.75, 2.71, 0.73, 0.047, STONE);
    F.box(0, 2.74, -0.68, 3.96, 0.19, 0.96, STONE);
    F.box(0, 0.5, -0.24, 1.52, 1.42, 0.17, PAL.earth);
    F.ball(0, 1.9, -0.27, 0.76, PAL.earth, { sz: 0.14 });
    F.cyl(0, 2.91, -0.68, 0.99, 0.96, 0.27, STONE, { bottom: true });
    F.ball(0, 3.18, -0.68, 0.86, CITY.brickDark, { sy: 0.79 });
    F.ball(0, 3.9, -0.68, 0.11, gold);
    for (const x of [-1.62, -0.86, 0.86, 1.62]) {
      F.cyl(x, 0.14, -0.21, 0.133, 0.126, 2.48, STONE);
      F.box(x, 2.48, -0.21, 0.37, 0.21, 0.41, STONE);
    }
    z = -0.19;
  } else if (m === 'forum' || m === 'major') {
    const gross = m === 'forum';
    trog(b, 0, 0.66, gross ? 2.29 : 1.84, 1.83, y);
    h = gross ? 4.12 : 2.78;
    F.box(0, 0.09, -0.62, 1.09, h - 1.08, 1.04, STONE);
    F.box(0, h - 1.17, -0.62, 1.31, 0.17, 1.24, STONE);
    F.cyl(0, h - 1, -0.62, 0.76, 0.066, 0.94, STONE, { seg: 4, a0: PI / 4 });
    if (gross) figureAt(b, 0, h - 0.13, -0.62, 0, 0.46);
    else figureAt(b, 0, 1.33, -0.09, 0, 0.49);
    z = -0.13;
    lauf = 1.17;
  } else {
    const bank = m === 'bank';
    const w = m === 'quader' ? 3.22 : bank ? 1.71 : 2.42;
    const x = bank ? -0.86 : 0;
    trog(b, x, 0.39, w, m === 'quader' ? 1.09 : 1.61, y);
    mauer(b, -0.64, bank || m === 'quader' ? 3.88 : 2.86, m === 'sprotte' ? 2.34 : 1.96, 5, 3);
    if (bank) {
      for (const i of [0.47, 1.59]) F.box(i, 0.09, 0.04, 0.17, 0.44, 0.5, STONE);
      for (let j = 0; j < 3; j++) F.box(1.03, 0.53, j * 0.19 - 0.16, 1.63, 0.08, 0.16, wood);
      F.box(1.03, 0.73, -0.29, 1.63, 0.37, 0.09, wood);
      for (const i of [0.47, 1.59]) F.box(i, 0.09, -0.25, 0.09, 0.95, 0.1, wood);
    }
    if (m === 'sprotte') {
      b.xf([0, 1.57, -0.44], [1.32, 0.47, 0], 1, () => figureAt(b, 0, 0, 0, 0, 1.21));
      for (let j = -5; j <= 5; j++) F.ball(j * 0.212, 0.84 + Math.cos(j) * 0.072, 1.1, 0.137, STONE);
      h = 2.49;
    }
    if (m === 'kroete') {
      figureAt(b, 0.58, 0.81, 1.03, -0.97, 0.46);
      figur(b, 'tierkopf', 0, 1.13, -0.4, 0, 0.71, 'stein');
    }
    b.at(x, 0, -0.46, 0, () => spout(b, 0, 0.1, lauf, y, { len: 0.48, v: 1.11 }));
    return [y, h, true];
  }
  b.at(0, 0, z, 0, () => spout(b, 0, 0, lauf, y, { len: 0.46, v: m === 'wemb' ? 0.7 : 1.07 }));
  return [y, h, true];
}
// Perth: der Weavers Well, eine Quelle in der Wiese mit einer niedrigen Mauer rundum, hinten offen. Auf der hellen Platte
// über dem Rohr kreuzen sich gebogene Linien wie Weberschiffchen. (Die waagrechte unten auf dem Foto fehlt: Mit ihr sah das
// Zeichen von weitem aus wie ein Stern.) Die Mauer ist niedriger als dort, damit man vom Wagen hineinsieht. Auf dem Foto
// verdeckt sie den Fuß der Quelle, der Trog ist deshalb ergänzt.
function weber(b) {
  const { F } = b;
  const y = 0.45;
  const [w, t] = [2.76, 2.22]; // halbe Breite und Tiefe, Mitte der Mauer
  const gras = mix(PAL.grass[1], PAL.grass[2], 0.6);
  const flechte = 0xdde3d2;
  b.organisch(() => F.lathe(0, 0, 0, [[3.85, 0.08], [3.83, 0.1], [0, 0.1]], gras, { seg: 40, top: false, ks: [0.8, 0.92, 0.92] }), RINDE);
  // Eine Flechte liegt flach auf: Ihre Kugeln stecken bis auf einen Zentimeter im Stein. dx, dz: die Richtung der Mauer
  const fleck = (x, z, dx, dz, nr) => b.beiwerk(() => b.organisch(() => {
    for (const [d, a, lang] of [[0, 0.9 * Math.sin(nr * 2.4), 2.2], [0.13, 0.9 * Math.sin(nr * 2.4) + 0.5, 1.5]]) {
      const [quer, hoch] = [0.05 * Math.sin(a), 0.05 * Math.cos(a)];
      F.ball(x + dx * d + dz * quer, 0.28 + hoch, z + dz * d + dx * quer, 0.13, flechte, { sx: dx ? lang : 1, sz: dz ? lang : 1, ws: 12, hs: 6 });
    }
  }, RINDE));
  // Mauer und runde Decksteine, von der Lücke hinten einmal herum, darauf Flechten und ein Polster Moos
  const ecken = [[-0.42, -t], [-w, -t], [-w, t], [w, t], [w, -t], [0.42, -t]];
  let nr = 0;
  for (let i = 1; i < 6; i++) {
    const [[x0, z0], [x1, z1]] = [ecken[i - 1], ecken[i]];
    const lang = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / lang, (z1 - z0) / lang];
    const n = Math.round(lang / 1.05);
    // An den Ecken gehen vorn und hinten die Steine durch. Neben der Lücke steht die Mauer eine Spur weiter vor als ihr Deckstein
    const [von, bis] = dz ? [0.16, lang - 0.16] : [i === 1 ? -0.02 : -0.16, i === 5 ? lang + 0.02 : lang + 0.16];
    const wo = (d, h = 0) => [x0 + dx * d, h, z0 + dz * d];
    for (let k = 0; k < n; k++, nr++) {
      const [c, d] = [k ? (lang * k) / n : von, k < n - 1 ? (lang * (k + 1)) / n : bis];
      b.at(...wo((c + d) / 2), dz ? PI / 2 : 0, () => F.rbox(0, 0.08, 0, d - c - 0.012, 0.21, 0.32, 0.03, STONE, { k: 0.7 + ((nr * 5) % 4) * 0.045 }));
      F.rod(wo((lang * k) / n, 0.28), wo((lang * (k + 1)) / n, 0.28), 0.17, STONE, { seg: 12, k: 0.95 + ((nr * 7) % 4) * 0.07 });
      const [mx, , mz] = wo((lang * (k + 0.3 + ((nr * 3) % 5) * 0.1)) / n);
      if (nr === 13) moss(b, mx, 0.42, mz, 0.15);
      else if (nr % 3) fleck(mx, mz, Math.abs(dx), Math.abs(dz), nr);
    }
  }
  // Bank an der Rückwand
  F.rbox(-1.7, 0.36, -1.72, 1.24, 0.1, 0.42, 0.02, STONE, { k: 1.05 });
  for (const k of [-1, 1]) F.rbox(-1.7 + k * 0.42, 0.09, -1.72, 0.24, 0.27, 0.36, 0.03, STONE, { k: 0.8 });
  // Quelle: Sockel, zwei Schichten, die nach oben zurücktreten, obenauf der abgeschrägte Deckstein
  F.rbox(0, 0.09, -0.3, 3.9, 0.22, 0.9, 0.02, STONE, { k: 0.88 });
  for (const k of [-1, 1]) {
    F.rbox(k * 1.08, 0.31, -0.3, 1.34, 0.42, 0.68, 0.02, STONE, { k: 0.8 });
    F.rbox(k * 1.0, 0.73, -0.3, 1.18, 0.42, 0.62, 0.1, STONE, { k: 0.9 });
  }
  F.box(0, 0.31, -0.35, 0.9, 0.85, 0.5, STONE, { k: 0.76 });
  F.extrude([[-1.4, 1.15], [0.82, 1.15], [0.82, 1.57], [-1.11, 1.57], [-1.4, 1.28]], -0.6, 0.02, STONE, { k: 1.1 });
  F.extrude([[0.835, 1.15], [1.4, 1.15], [1.4, 1.28], [1.11, 1.57], [0.835, 1.57]], -0.6, 0.02, STONE, { k: 0.98 });
  b.beiwerk(() => b.organisch(() => {
    for (const [x, z, r] of [[-0.72, -0.2, 0.2], [-0.5, -0.31, 0.13], [0.42, -0.4, 0.17], [0.97, -0.24, 0.12]]) F.ball(x, 1.565, z, r, flechte, { sy: 0.09, ws: 10, hs: 4 });
  }, RINDE));
  F.box(0.03, 0.31, -0.09, 0.76, 0.84, 0.05, mix(PAL.stone, 0xffffff, 0.75));
  const linie = (p, q, r) => {
    const an = (u) => [0, 1].map((i) => (1 - u) ** 2 * p[i] + 2 * u * (1 - u) * q[i] + u * u * r[i]);
    for (let i = 0; i < 6; i++) F.rod([...an(i / 6), -0.063], [...an((i + 1) / 6), -0.063], 0.011, STONE, { k: 0.68 });
  };
  for (const k of [-1, 1]) {
    linie([0.03 + k * 0.15, 1.16], [0.03 + k * 0.11, 0.98], [0.03 + k * 0.01, 0.8]);
    linie([0.03 + k * 0.02, 1.13], [0.03 + k * 0.13, 0.97], [0.03 + k * 0.3, 0.86]);
  }
  trog(b, 0, 0.68, 1.95, 0.92, y);
  spout(b, 0, 0, 0.74, y, { len: 0.3, v: 0.85, pipe: 0.05 });
  // Zwischen den Mauern ist das Gras länger, wo kein Stein steht
  const steine = [[0, -0.3, 1.95, 0.45], [0, 0.68, 0.98, 0.46], [-1.7, -1.72, 0.62, 0.21]];
  wiese(b, 0.1, 3.4, 0.1, gras, (x, z, r) => Math.abs(x) < w - 0.16 - r && Math.abs(z) < t - 0.16 - r && steine.every(([mx, mz, hx, hz]) => Math.abs(x - mx) > hx + r || Math.abs(z - mz) > hz + r), 354);
  return [y, 1.57, true];
}
function dreieck(b) {
  const { F } = b;
  trog(b, 0, 0.07, 4.14, 2.97, 0.51);
  for (let i = 0; i < 6; i++) F.box(0, 0.24, -0.71, 3.71 - i * 0.63, 0.62 + i * 0.31, 1.21, STONE);
  for (const x of [-1.21, 0, 1.21]) b.at(x, 0, 0, 0, () => spout(b, 0, -0.13, 1.04, 0.51, { len: 0.33 }));
  return [0.51, 2.41, true];
}
function guss(b) {
  const { F } = b;
  const grün = PAL.fir;
  trog(b, 0, 0.38, 2.31, 1.69, 0.87, grün);
  for (const y of [0.25, 0.82]) F.box(0, y, 1.237, 2.17, 0.038, 0.028, gold);
  for (const k of [-1, 1]) for (const l of [-1, 1]) F.rod([k * 0.59, 0.55, 1.24], [0, 0.55 + l * 0.22, 1.24], 0.026, gold);
  F.cyl(0, 0.12, -0.81, 0.39, 0.24, 2.51, grün);
  kreis(14, 0.24, (x, z) => F.rod([x * 1.55, 0.23, z * 1.55 - 0.81], [x, 2.61, z - 0.81], 0.038, grün));
  for (const y of [1.01, 2.42, 2.57]) F.torus(0, y, -0.81, y < 2 ? 0.36 : 0.28, 0.048, gold);
  figureAt(b, 0, 2.61, -0.81, 0, 0.51);
  b.at(0, 0, -0.81, 0, () => spout(b, 0, 0.31, 1.67, 0.87, { col: gold, len: 0.59 }));
  return [0.87, 3.12, true];
}
function moench(b) {
  const { F } = b;
  becken(b, 2.16, 0.72, 8);
  sockel(b, 0, 0, 1.86, 0.97, 8);
  F.box(0, 1.78, -0.48, 1.39, 1.87, 0.34, STONE);
  for (const k of [-1, 1]) {
    F.box(k * 0.65, 1.76, 0, 0.27, 1.78, 1.24, STONE);
    F.rod([k * 0.64, 3.48, 0.42], [0, 4.08, 0.42], 0.14, STONE, { seg: 6 });
  }
  F.cyl(0, 3.53, 0, 1.17, 0.046, 1.81, STONE, { seg: 4, a0: PI / 4, bottom: true });
  F.ball(0, 5.37, 0, 0.115, STONE);
  figureAt(b, 0, 1.86, 0.17, 0, 1.49);
  spout(b, 0, 0.61, 1.32, 0.72);
  return [0.72, 5.49, true];
}
function salz(b) {
  const { F } = b;
  trog(b, 0, 0.49, 5.47, 1.6, 0.82);
  F.box(0, 0.1, -0.87, 0.34, 2.43, 0.38, wood);
  F.box(0, 1.81, -0.66, 3.73, 1.44, 0.17, wood);
  F.box(0, 1.9, -0.56, 3.54, 1.26, 0.044, 0xf8ce83);
  F.extrude([[-1.88, 3.19], [0, 3.91], [1.88, 3.19]], -0.77, -0.56, wood);
  for (const k of [-1, 1]) b.xf([k * 0.99, 3.51, -0.64], [0, 0, -0.363 * k], 1, () => F.box(0, 0, 0, 2.24, 0.109, 0.93, PAL.timber));
  figureAt(b, -0.76, 2, -0.38, PI, 1.09);
  F.box(0.69, 2.19, -0.32, 1.38, 0.24, 0.37, PAL.rust);
  for (const x of [0.24, 0.69, 1.14]) F.ball(x, 2.56, -0.31, 0.21, PAL.chalk, { sy: 1.25 });
  for (const x of [0.28, 1.11]) b.xf([x, 2.19, -0.083], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.206, 0.051, IRON));
  b.at(0, 0, -0.81, 0, () => spout(b, 0, 0.12, 1.41, 0.82, { len: 0.73 }));
  return [0.82, 4.05, true];
}
// Netzschkau. Die Aufnahme der Fotothek ist schwarzweiß. Die kühlen Glasurfarben sind frei gewählt.
function badehalle(b) {
  const { F } = b;
  const band = PAL.petrol;
  const fliese = CITY.copper;
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 5; j++) {
    F.box(i * 0.39, 0.105, j * 0.39 - 0.65, 0.39, 0.044, 0.39, (i + j) % 2 ? STONE : band);
  }
  F.box(0, 0.13, -0.81, 3.51, 3.87, 0.32, STONE);
  for (let j = 0; j < 10; j++) for (let i = -4; i <= 4; i++) {
    const rahmen = Math.abs(i) === 3 && j < 9 || j === 8 && Math.abs(i) < 3;
    const feld = Math.abs(i) < 3 && j < 8;
    const glasur = rahmen ? band : feld ? fliese : STONE;
    F.box(i * 0.39, 0.14 + j * 0.386, -0.631, 0.382, 0.378, 0.055, glasur, { k: 0.951 + 0.04 * ((i + j + 4) % 3) });
  }
  for (const k of [-1, 1]) F.box(k * 1.55, 2.46, -0.594, 0.39, 0.096, 0.05, band);
  F.box(0, 1.63, -0.55, 0.61, 1.21, 0.151, band);
  figureAt(b, 0, 1.69, -0.46, 0, 1.06);
  trog(b, 0, 0.016, 2.35, 1.21, 1.06);
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) {
    F.box(i * 0.334, 0.22 + 0.277 * j, 0.633, 0.326, 0.269, 0.062, Math.abs(i) === 3 && j === 1 ? band : fliese);
  }
  bogen(b, [0, 2.18, -0.166], [0, -0.16, 0.96], 1.06);
  return [1.06, 4, true];
}
export const WÄNDE = { wand, weber, guss, dreieck, moench, salz, badehalle };
