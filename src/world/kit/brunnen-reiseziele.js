// Brunnen von BrunnenTV-Reisezielen. Die Fotos und Hinweise zur Auswahl stehen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { becken, bogen, duese, kreis } from './brunnen-bauteile.js';
import { figureAt, IRON, JET, STONE, SURF } from './brunnen-formen.js';
import { trog } from './brunnen-quellen.js';

const paar = [-1, 1];

// Santa Monica Pier. Die blaue Säule der Station von 2013 biegt sich über die Flaschenablage.
function pier(b) {
  const { F } = b;
  const wy = 1.01;
  for (let i = -4; i <= 4; i++) F.box(0, 0.1, i * 0.29, 2 * Math.sqrt(1.7 ** 2 - (Math.abs(i) * 0.29 + 0.15) ** 2), 0.048, 0.284, CITY.wood);
  const blau = PAL.signBlue;
  F.rbox(0.13, 0.14, 0, 0.52, 0.851, 0.37, 0.14, blau);
  F.rbox(0.13, 0.987, 0, 0.49, 0.021, 0.346, 0.14, PAL.steel);
  F.cyl(0.19, 1, 0, 0.112, 0.112, 0.009, IRON);
  b.W.pool(0.19, wy, 0, 0.11, SURF);
  for (let j = -3; j <= 3; j++) F.box(0.19 + j * 0.029, wy, 0, 0.009, 0.005, 0.21 - 0.011 * j * j, IRON);
  const p = [[0.002, 0.89], [-0.36, 1.37], [-0.386, 1.43], [-0.37, 1.51], [-0.32, 1.57], [-0.25, 1.59], [0.21, 1.59]];
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i];
    const [u, v] = p[i - 1];
    const h = Math.hypot(x - u, y - v);
    b.xf([u, v, 0], [0, 0, Math.atan2(u - x, y - v)], 1, () => F.box(0, -0.02, 0, 0.134, h + 0.04, 0.32, blau));
  }
  F.cyl(0.21, 1.523, 0, 0.16, 0.16, 0.134, blau);
  F.cyl(0.19, 1.466, 0, 0.028, 0.042, 0.063, PAL.steel);
  bogen(b, [0.19, 1.47, 0], [0, -0.36, 0], wy, 0.013);
  return [wy, 1.66, true];
}

// Die Kinder am Ravensburger Rutenbrunnen stehen auf auskragenden Steinblöcken.
function ruten(b) {
  const { F } = b;
  const wy = 0.61;
  F.box(0, 0.1, 0, 0.74, 3.04, 0.74, STONE);
  for (const k of paar) {
    trog(b, k * 1.05, 0, 1.39, 1.13, wy);
    F.rod([k * 0.33, 1.21, 0], [k * 0.59, 1.21, 0], 0.073, IRON);
    bogen(b, [k * 0.59, 1.21, 0], [k * 0.96, 0.03, 0], wy);
  }
  kreis(4, 0.56, (x, z, a) => {
    F.box(x, 1.51, z, 0.49, 0.26, 0.49, STONE);
    figureAt(b, x, 1.77, z, a, 1.01);
  });
  return [wy, 3.42];
}

// Zürich. Die Ausläufe des hohen Bogens treffen die große und die kleine Schale am Münsterhof. Zu Ostern schwimmen in
// beiden Rosen
function muensterhof(b, pass) {
  const { F } = b;
  const rot = [PAL.red, PAL.blossom[0], PAL.chalk, CITY.cloth[5]];
  function schale(x, z, r, h, ringe) {
    F.lathe(x, 0, z, [[r * 0.43, 0.09], [r * 0.48, h * 0.61], [r, h], [r, h + 0.066], [r * 0.85, h + 0.066], [r * 0.76, Math.max(h - 0.16, 0.86 * h)]], PAL.granite, { seg: b.lod ? 20 : 48 });
    b.W.pool(x, h, z, r * 0.83, SURF);
    if (!pass.fest) return;
    const d = 0.81 * r / ringe;
    for (let j = 0; j < ringe; j++) kreis(4 + j * 6, d * (j + 0.49), (u, v, a, i) => {
      const col = rot[(i * 3 + j * j + (i % 3)) % rot.length];
      F.ball(x + u, h + 0.012, z + v, d * 0.54, col, { ws: 7, hs: 4, sy: 0.69 });
      if (!b.lod) kreis(4, d * 0.31, (dx, dz) => F.ball(x + u + dx, h + 0.059, z + v + dz, d * 0.23, col, { ws: 5, hs: 3 }), a);
    }, j * 0.36);
  }
  schale(0.47, 0, 2.45, 0.67, 7);
  schale(-2.44, 1.19, 0.72, 0.92, 3);
  const kupfer = CITY.redStone;
  let p = [-2.49, 0.1, 0];
  for (let i = 1; i <= 19; i++) {
    const t = i / 19;
    const q = [-2.49 + 2.42 * t * t, 0.1 + 6.8 * t - 4.12 * t * t, 0];
    F.rod(p, q, 0.114 - t * 0.072, kupfer, { r1: 0.11 - t * 0.072, seg: 8, caps: true });
    p = q;
  }
  bogen(b, p, [0.024, -0.27, 0], 0.67, 0.022);
  F.rod([-2.431, 1.09, 0], [-2.44, 1.19, 1.17], 0.055, kupfer);
  bogen(b, [-2.44, 1.19, 1.17], [0, -0.15, 0], 0.92, 0.013);
  return [0.67, 3.04, true];
}

// Las Américas. Das erhöhte Becken im Safari Centre hat eine beleuchtete Vorderwand.
function musikinsel(b, pass, rnd) {
  const { F } = b;
  const wy = 0.72;
  F.rbox(0, 0.09, 0, 5.84, 0.41, 3.96, 0.49, STONE);
  F.rbox(0, 0.47, 0, 5.95, 0.08, 4.08, 0.51, IRON);
  F.rbox(0, 0.55, 0, 5.34, 0.24, 3.53, 0.27, STONE, {
    prof: [[0, 0], [0, 0.24], [0.21, 0.24], [0.21, 0.01]],
  });
  b.W.poolRect(0, wy, 0, 4.92, 3.13, SURF);
  for (const k of paar) for (let i = -8; i <= 8; i++) F.ball(i * 0.27, 0.62, k * 1.76, 0.057, PAL.signYellow, { sy: 1.4 });
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.41;
    const v = 4.85 + 1.06 * Math.cos(i * 0.95);
    for (const k of paar) {
      F.cyl(x, wy - 0.1, k * 1.28, 0.081, 0.063, 0.25, IRON);
      bogen(b, [x, wy + 0.15, k * 1.28], [0, v, -k * 8.67 / v], wy, 0.033);
    }
    duese(b, x, 0, wy, 2.39 - Math.abs(i) * 0.34, rnd);
  }
  return [wy, 3.36, true];
}

// The Grove. Auf der Rückseite führt eine geschwungene Fußgängerbrücke über den Teich.
function tanz(b, pass, rnd) {
  const { F } = b;
  const wy = 0.29;
  becken(b, 3.48, wy);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.258;
    const y = 0.81 - 0.0038 * i * i;
    F.box(x, y, -2.37, 0.264, 0.13, 0.89, STONE);
    for (const k of paar) {
      const z = -2.37 + k * 0.41;
      F.cyl(x, y + 0.11, z, 0.028, 0.028, 0.59, IRON, { seg: 6 });
      if (i < 10) F.rod([x, y + 0.69, z], [x + 0.258, y + 0.69 - 0.0038 * (2 * i + 1), z], 0.042, PAL.steel);
    }
  }
  for (const k of paar) F.box(k * 2.41, 0.1, -2.37, 0.49, 0.39, 0.84, STONE);
  kreis(10, 1.72, (x, z, a, i) => duese(b, x, z + 0.35, wy, 3.3 + i % 2, rnd, 0.038));
  kreis(8, 0.81, (x, z, a) => bogen(b, [x, wy, z + 0.35], [-1.76 * Math.sin(a), 5.36, -1.76 * Math.cos(a)], wy));
  return [wy, 4.82, true];
}

// Mailand. In der Mitte steht die zweite, erhöhte Stufe der „Hochzeitstorte“.
function castello(b, pass, rnd) {
  const wy = 0.39;
  const oben = 0.96;
  becken(b, 3.41, wy);
  b.F.lathe(0, 0, 0, [[1.38, 0.09], [1.35, 0.42], [1.19, 0.51], [1.17, 0.82], [1.29, 0.93], [1.29, 0.99], [1.16, 0.99], [1.13, 0.69]], STONE, { seg: 32 });
  b.W.pool(0, oben, 0, 1.17, SURF);
  duese(b, 0, 0, oben, 4.06, rnd, 0.106);
  kreis(14, 0.91, (x, z) => duese(b, x, z, oben, 1.51, rnd));
  kreis(20, 2.87, (x, z, a) => {
    b.F.cyl(x, wy - 0.06, z, 0.08, 0.07, 0.16, PAL.steel);
    bogen(b, [x, wy + 0.1, z], [-2.02 * Math.sin(a), 2.53, -2.02 * Math.cos(a)], wy);
  });
  kreis(24, 1.28, (x, z, a) => b.W.jet([x, 0.98, z], [0.54 * Math.sin(a), 0.18, 0.54 * Math.cos(a)], wy, 0.042, JET, { n: 6, seg: 4 }));
  return [wy, 5.25];
}

export const REISEZIELE = { pier, ruten, muensterhof, musikinsel, tanz, castello };
