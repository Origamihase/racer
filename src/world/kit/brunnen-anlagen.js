// Brunnen mit eigener Architektur, Figurengruppen und Wasserbildern. Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, SAND, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { PATINA } from './brunnen-familie2.js';
import { kreis, becken, bogen, bogenduese, duese, figur, sockel, schale } from './brunnen-bauteile.js';

function felsen(b) {
  const wy = 0.53;
  becken(b, 3.63, wy, 0, 0.68);
  // Der Tunnel durch den Felskegel bleibt von vorn sichtbar.
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = k * (1.45 - 0.16 * i);
      b.F.ball(x, 0.54 + 0.51 * i, 0, 0.84, SAND, { ws: 7, hs: 4, sx: 1.15 - i * 0.13, sz: 1.35 - i * 0.12 });
    }
    for (let i = 0; i < 2; i++) {
      sockel(b, k * (1.08 + i * 0.61), 1.09, 0.88, 0.34);
      figur(b, i ? 'kind' : k > 0 ? 'grazie' : 'herzog', k * (1.08 + i * 0.61), 0.88, 1.09, -0.34 * k, i ? 0.7 : 1.01, 'stein');
    }
    b.F.ball(0.94 * k, 1.98, 0.64, 0.49, STONE, { sy: 0.45 });
    figur(b, k > 0 ? 'apollo' : 'grazie', 0.94 * k, 2.19, 0.64, 0.27 * k, 1.06, 'stein');
    for (let i = 0; i < 3; i++) bogen(b, [1.71 * k, 1.77, -0.37 + i * 0.36], [1.47 * k, 0.36, 0.23 * i], wy);
  }
  b.F.ball(0, 2.63, 0, 0.86, STONE, { ws: 8, hs: 4 });
  b.F.cyl(0, 3.21, 0, 0.55, 0.45, 0.32, STONE);
  figureAt(b, 0, 3.53, 0, 0, 1.31);
  return [wy, 5];
}

function stollen(b) {
  const wy = 0.49;
  becken(b, 2.92, wy, 0, 0.68, 0.12);
  for (let i = -3; i <= 3; i++) {
    const h = 3.25 - Math.abs(i) * 0.42;
    for (let j = 0; j < 5; j++) b.F.rbox(i * 0.68, 0.09 + j * h / 5, -0.86 + 0.11 * Math.abs(i), 0.77, h / 5 + 0.08, 0.82 + 0.19 * Math.cos(i * 3 + j), 0.12, STONE);
    b.F.ball(i * 0.68, h, -0.62, 0.46, STONE, { ws: 7, hs: 4 });
  }
  sockel(b, 0, 0.24, 0.73, 0.56);
  figureAt(b, 0, 0.73, 0.24, -0.21, 1.85);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.27;
    const y = 2.89 - 0.14 * Math.abs(i);
    b.F.rod([x, y, -0.62], [x, y, -0.02], 0.057, IRON, { caps: 'end' });
    bogen(b, [x, y, 0], [0.09 * i, 0.36, 0.92 + 0.12 * Math.abs(i)], wy, 0.049);
  }
  return [wy, 3.77];
}

function zielkugel(b) {
  const wy = 0.31;
  becken(b, 2.09, wy);
  sockel(b, 0, 0, 0.42, 0.32);
  figureAt(b, 0, 0.42, 0, 0, 1.08);
  // Den Bogen am Auftreffpunkt auf der Kugel enden lassen.
  kreis(4, 1.7, (x, z) => {
    b.F.rod([1.056 * x, wy, 1.056 * z], [x, 0.52, z], 0.07, IRON, { r1: 0.045 });
    bogen(b, [x, 0.53, z], [-1.57 * x, 4.65, -1.57 * z], 1.5, 0.047);
  }, Math.PI / 4);
  return [wy, 1.67];
}

function lok(b) {
  const wy = 0.38;
  becken(b, 2.37, wy, 0, 0.69);
  for (const k of [-1, 1]) b.F.box(0, 0.31, k * 0.49, 3.51, 0.18, 0.11, IRON);
  for (let i = -3; i <= 3; i++) b.F.box(i * 0.49, 0.22, 0, 0.18, 0.18, 1.53, CITY.woodDark);
  figureAt(b, 0, 0.45, 0, 0, 2.3);
  for (const k of [-1, 1]) bogen(b, [0.89, 2.75, 0], [k * 1.17, 1.62, k * 0.57], wy, 0.052);
  return [wy, 2.91];
}

function pferde(b, pass) {
  const typ = pass.extra;
  const reit = typ === 'seemaerchen';
  const ross = typ === 'ross';
  const martin = typ === 'martin';
  const wy = 0.59;
  becken(b, martin ? 2.21 : 3.07, wy, martin || ross ? 8 : 0, reit ? 0.81 : 1);
  const y = reit ? 1.71 : martin ? 1.83 : ross ? 0.87 : 1.58;
  sockel(b, 0, 0, y, martin ? 0.83 : 1.19, 8);
  const farbe = pass.mat;
  const gross = reit || martin ? 1.54 : 2.02;
  const auf = reit || martin ? 0 : 0.54;
  b.xf([0, y + 0.26 * Math.sin(auf) * gross / 1.2, 0], [0, -0.18, auf], gross / 1.2, () => {
    figur(b, 'pferd', 0, 0, 0, 0, 1.2, farbe);
  });
  if (ross) figur(b, 'oceanus', 0.77, y, 0.46, -0.66, 1.78, farbe);
  else {
    const py = y + (auf ? 0.66 : 0.54) * gross;
    figur(b, martin ? 'martin' : reit ? 'reiter' : 'herzog', -0.24 * gross * Math.sin(auf), py - 0.37, 0, martin ? 0.1 : 0.87, martin ? 1.08 : 1.34, farbe);
    if (martin) figur(b, 'sitzend', 0.48, y, 0.43, -0.63, 0.79, farbe);
  }
  if (reit) for (const k of [-1, 1]) figur(b, 'meerfrau', 0.63 * k, wy, 0.97, k * 0.34, 1.21, 'bronze');
  if (typ === 'leopold') kreis(4, 1.78, (x, z, a, i) => {
    sockel(b, x, z, 0.84, 0.38, 6);
    figur(b, i % 2 ? 'grazie' : 'sitzend', x, 0.84, z, a, 1.28);
  }, Math.PI / 4);
  kreis(4, 0, (x, z, a) => spout(b, a, martin ? 0.62 : 0.93, ross ? 0.79 : 1.28, wy, { len: 0.34, v: martin ? 1.31 : 1.83 }), reit ? Math.PI / 4 : 0);
  return [wy, y + gross + (ross ? 0.95 : 1.22)];
}

function doerfchen(b) {
  const F = b.F;
  figureAt(b, 0, 0.09, 0, 0, 1);
  F.lathe(0, 0.08, 0, [[0.73, 0], [0.7, 0.81], [0.76, 0.88], [0.76, 0.99], [0.55, 0.99], [0.55, 0.15]], STONE, { seg: 18 });
  b.W.pool(0, 0.47, 0, 0.55, SURF, { seg: 18 });
  for (const k of [-1, 1]) F.box(k * 0.66, 1.03, 0, 0.14, 1.08, 0.15, CITY.woodDark);
  F.rod([-0.86, 1.72, 0], [0.88, 1.72, 0], 0.091, CITY.wood, { caps: true });
  F.extrude([[-0.93, 2.08], [0, 2.61], [0.93, 2.08]], -0.56, 0.56, PAL.red);
  F.cyl(0, 1.21, 0, 0.015, 0.015, 0.52, CITY.woodDark);
  F.cyl(0, 0.94, 0, 0.13, 0.19, 0.32, CITY.wood);
  return [0.47, 2.61];
}

function bogenwand(b, pass) {
  const janus = pass.extra === 'janus';
  const F = b.F;
  const wy = janus ? 0.42 : 0.59;
  becken(b, 3.52, wy, 0, janus ? 0.55 : 0.68, janus ? 0 : 0.45);
  const z = janus ? 0 : -0.61;
  const r = janus ? 0.52 : 0.87;
  const h = janus ? 1.25 : 2.57;
  if (!janus) {
    F.rbox(0, 0.08, z - 0.63, 6.24, 3.92, 0.7, 0.069, STONE);
    F.box(0, 3.98, z - 0.44, 6.45, 0.21, 1.21, STONE);
  }
  for (let i = janus ? -2 : -1; i <= (janus ? 2 : 1); i++) {
    const x = i * (2 * r + 0.27);
    if (!janus) {
      F.box(x, wy, z - 0.28, r * 2, h - wy, 0.09, CITY.slate);
      F.disc(x, h, z - 0.24, r, CITY.slate);
    }
    b.xf([x, h, z], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, r + 0.055, 0.14, SAND, { a0: Math.PI / 2, a1: 1.5 * Math.PI, seg: 20 }));
    for (const k of [-1, 1]) {
      const u = x + k * (r + 0.136);
      if (k === 1 || i === (janus ? -2 : -1)) F.cyl(u, 0.09, z, 0.19, 0.17, h - 0.01, STONE, { seg: janus ? 4 : 14 });
      if (k < 0 && !janus) continue;
      const y = janus ? 1.95 : 1.86;
      F.rod([x, y, z - 0.24], [x, y, z + k * 0.34], 0.062, PATINA);
      bogen(b, [x, y, z + k * 0.34], [-0.22 * x, 0.21, k * (janus ? 0.91 : 2.2)], wy);
    }
  }
  if (janus) {
    F.box(0, 1.85, 0, 6.89, 0.34, 0.58, STONE);
    F.cyl(0, 2.17, 0, 0.66, 0.59, 0.27, SAND);
    figureAt(b, 0, 2.44, 0, 0, 1.76);
  }
  return [wy, 4.27];
}

function durance(b) {
  const wy = 0.42;
  becken(b, 3.57, wy, 0, 0.77);
  for (let i = 0; i < 5; i++) {
    const y = 0.54 + 0.19 * i;
    const z = 1.62 - i * 0.36;
    b.F.box(0, 0.29, z, 3.81, y - 0.29, 0.44, STONE);
    b.W.poolRect(0, y + 0.022, z, 3.81, 0.44, SURF);
    for (let j = -4; j <= 4; j++) bogen(b, [j * 0.35, y + 0.024, z + 0.22], [0, 0, 0.77], i ? y - 0.17 : wy, 0.059);
  }
  b.F.rbox(0, 0.16, -0.64, 4.66, 1.16, 1.26, 0.13, SAND);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) figureAt(b, i * 1.05, 1.32, -0.33, 0.16 * i, 1.24);
  for (const x of [-1, 0, 1]) {
    const y = x ? 2.1 : 2.6;
    sockel(b, x, -1.31, y, 0.56, 8);
    figur(b, x ? 'grazie' : 'quelle', x, y, -1.31, x * 0.26, 1.54, 'stein');
  }
  return [wy, 4.42];
}

function arles(b) {
  const wy = 0.63;
  becken(b, 2.84, wy, 8);
  sockel(b, 0, 0, 1.62, 1.26, 4);
  b.F.frust(0, 1.61, 0, 1.34, 1.34, 0.61, 0.61, 4.26, STONE);
  b.F.frust(0, 5.87, 0, 0.61, 0.61, 0.01, 0.01, 0.48, SAND);
  kreis(4, 1.22, (x, z, a) => {
    sockel(b, x, z, 0.89, 0.48, 4);
    figureAt(b, x, 0.89, z, a, 1.12);
    spout(b, a + Math.PI / 4, 0.57, 1.25, wy);
  }, Math.PI / 4);
  return [wy, 6.35];
}

// Schalenbrunnen: Die zweite Schale entwässert in die erste, erst dann geht es ins Becken.
function etagen(b, pass, rnd) {
  const typ = pass.extra;
  const kohl = typ === 'kohl';
  const steble = typ === 'steble';
  const oslo = typ === 'riesen';
  const wy = oslo ? 0.41 : 0.59;
  becken(b, 3.56, wy, oslo ? 4 : kohl ? 8 : 0);
  const y = oslo ? 2.06 : 1.94;
  const r = oslo ? 1.84 : steble ? 1.79 : 1.61;
  const farbe = steble || oslo || typ === 'rossio' ? PATINA : STONE;
  sockel(b, 0, 0, oslo ? 0.86 : y + 0.11, oslo ? 1.18 : 0.64);
  kreis(oslo ? 6 : 4, oslo ? 0.8 : 0.73, (x, z, a, i) => {
    if (oslo) figureAt(b, x, 0.86, z, a, 1.34);
    else {
      sockel(b, x, z, 0.82, 0.36);
      const ids = kohl ? ['merkur', 'schmied', 'neptun', 'herkules'] : ['neptun', 'grazie', 'oceanus', 'quelle'];
      figur(b, ids[i], x, 0.82, z, a, 1.17, pass.mat);
    }
  }, Math.PI / 4);
  const unten = schale(b, y, r, wy, steble ? 16 : oslo ? 32 : kohl ? 12 : 18, farbe);
  if (oslo) {
    for (let i = -2; i <= 2; i++) for (let k = 0; k < 4; k++) b.at(0, 0, 0, Math.PI / 2 * k, () => {
      const x = i * 0.93;
      b.F.cyl(x, wy, 2.43, 0.067, 0.043, 0.59, PATINA);
      b.F.ball(x, 1.08, 2.43, 0.26, PATINA, { sy: 1.4, ws: 7, hs: 4 });
    });
    duese(b, 0, 0, unten, 1.55, rnd, 0.1);
    return [wy, 4.62];
  }
  b.F.cyl(0, unten - 0.11, 0, 0.25, 0.23, 1.13, farbe);
  if (kohl) for (const k of [-1, 1]) figur(b, 'oceanus', k * 0.41, unten, 0, k * 1.33, 0.95, 'stein');
  const oben = schale(b, unten + 0.99, steble ? 1.04 : 0.89, unten, steble ? 8 : 6, farbe);
  if (kohl) {
    kreis(3, 0.31, (x, z, a) => figur(b, 'loewe', x, oben, z, a, 0.56, 'stein'));
    b.F.ball(0, oben + 0.68, 0, 0.35, CITY.gold);
    figureAt(b, 0, oben + 0.91, 0, 0, 0.88);
  } else {
    b.F.cyl(0, oben - 0.09, 0, 0.38, 0.29, 0.27, farbe);
    figureAt(b, 0, oben + 0.18, 0, 0, steble ? 1.24 : 0.97);
  }
  return [wy, oben + 1.91];
}

function poseidon(b) {
  const wy = 0.79;
  becken(b, 4.82, wy);
  sockel(b, 0, 0, 1.24, 1.33);
  figureAt(b, 0, 1.24, 0, 0, 3.63);
  // Maul des Fischs in der rechten Hand (FIG.poseidon, Maßstab 2,2).
  bogen(b, [0.7, 2.64, 1.08], [0.11, 0.84, 3.36], wy, 0.068);
  kreis(6, 3.38, (x, z, a, i) => {
    sockel(b, x, z, 0.94, 0.51);
    figur(b, ['meerfrau', 'fisch', 'oceanus'][i % 3], x, 0.94, z, a + Math.PI, 1.14);
    bogen(b, [x * 0.86, 0.92, z * 0.86], [-0.39 * x, 3.41, -0.39 * z], wy);
  }, Math.PI / 6);
  return [wy, 5.13];
}

function fluke(b) {
  const wy = 0.36;
  becken(b, 3.39, wy, 0, 0.65);
  figureAt(b, 0, 0.24, 0, 0, 3.04);
  for (const k of [-1, 1]) for (let j = -2; j <= 2; j++) {
    bogenduese(b, k * 0.57, 0.28 * j, wy, [k * (1.42 + 0.1 * j), 5.23 - 0.52 * Math.abs(j), 0.29 * j]);
  }
  return [wy, 3.41];
}

function hofplein(b, pass, rnd) {
  const wy = 0.61;
  becken(b, 3.39, wy, 8);
  kreis(8, 3.23, (x, z, a) => {
    b.F.cyl(x, wy - 0.06, z, 0.31, 0.28, 0.25, STONE);
    figureAt(b, x, wy + 0.19, z, a + Math.PI, 0.91);
  }, Math.PI / 8);
  kreis(8, 2.14, (x, z, a) => {
    kreis(5, 0.16, (u, v) => b.F.ball(x + u, wy + 0.13, z + v, 0.091, PATINA, { sy: 1.8 }), a);
    bogen(b, [x, wy + 0.25, z], [-0.65 * x, 4.82, -0.65 * z], wy);
  });
  duese(b, 0, 0, wy, 3.36, rnd, 0.094);
  return [wy, 4.17];
}

function lagune(b, pass, rnd) {
  const wy = 0.35;
  becken(b, 6.08, wy, 0, 0.58);
  const farben = [0x24afc4, 0x675bc9, 0xc13e87, PAL.red, PAL.gold];
  for (const k of [-1, 1]) for (let j = -8; j <= 8; j++) {
    const x = 0.61 * j;
    const z = k * (1.34 - 0.01 * j * j);
    const col = farben[Math.floor((j + 8) * farben.length / 17)];
    const h = 2.38 + Math.sin(j * 0.77 + k * 1.34) * 1.51;
    b.F.cyl(x, wy - 0.12, z, 0.27, 0.21, 0.26, col, { flat: true });
    b.L.torus(x, wy + 0.13, z, 0.16, 0.037, col);
    duese(b, x, z, wy, h, rnd, 0.073);
  }
  return [wy, 4.51];
}

function see(b, pass, rnd) {
  const typ = pass.extra;
  const wy = 0.32;
  const bergen = typ === 'bergen';
  const eola = typ === 'eola';
  if (typ === 'jubilee') {
    becken(b, 5.98, wy, 0, 0.68);
    for (let j = -10; j <= 10; j++) bogen(b, [0.23 * j, wy + 0.09, 0.67], [0.21 * j, 6.68 - Math.abs(j) * 0.24, 0.31], wy, 0.057);
    for (let j = -3; j <= 3; j++) duese(b, j * 0.92, -0.66, wy, 5.18 - Math.abs(j) * 0.79, rnd, 0.088);
    return [wy, 5.71];
  }
  becken(b, 3.57, wy, bergen ? 8 : 0, eola || bergen ? 1 : 0.73);
  if (bergen) {
    kreis(20, 1.92, (x, z, a, i) => duese(b, x, z, wy, i % 2 ? 1.82 : 1.02, rnd));
    kreis(36, 2.43, (x, z) => b.F.cyl(x, wy - 0.13, z, 0.081, 0.081, 0.18, PAL.frame));
    duese(b, 0, 0, wy, 4.36, rnd, 0.105);
    return [wy, 4.89];
  }
  if (eola) {
    figureAt(b, 0, wy - 0.09, 0, 0, 1);
    kreis(24, 1.77, (x, z) => bogen(b, [x, 0.57, z], [0.73 * x, 3.87, 0.73 * z], wy));
    kreis(6, 0.24, (x, z) => duese(b, x, z, wy + 0.81, 2.15, rnd));
    return [wy, 3.49];
  }
  duese(b, 0, 0, wy, 5.77, rnd, 0.136);
  kreis(16, 0.53, (x, z) => bogen(b, [x, wy + 0.09, z], [4.3 * x, 4.84, 3.18 * z], wy, 0.045));
  return [wy, 6.3];
}

function rawa(b) {
  const F = b.F;
  for (let i = 0; i < 3; i++) {
    const wy = 0.42 + i * 0.23;
    const x = 2.15 * (i - 1);
    const z = i === 1 ? 0.55 : 0;
    F.rbox(x, 0.09, z, 2.24, wy - 0.13, 1.41, 0.06, STONE);
    b.W.poolRect(x, wy, z, 2.24, 1.23, SURF);
    for (const k of [-1, 1]) {
      F.box(x, 0.09, z + k * 0.65, 2.22, wy, 0.14, STONE);
      if (i !== 1 || k < 0) {
        F.cyl(x, 0.09, z + k * 1.34, 0.39, 0.47, 0.49, CITY.wood, { seg: 8 });
        figureAt(b, x, 0.58, z + k * 1.34, i * 0.42, 2.29);
      }
    }
    if (i) for (let j = 0; j < 4; j++) bogen(b, [x - 1.12, wy, 0.05 + j * 0.15], [-1.44, 0.12, 0], wy - 0.23, 0.043);
  }
  return [0.42, 3.08];
}

function wagen(b) {
  const wy = 0.51;
  becken(b, 3.42, wy);
  b.F.rbox(0, wy, -0.61, 1.61, 0.48, 1.39, 0.12, PATINA);
  figureAt(b, 0, wy + 0.48, -0.61, 0, 2.33);
  for (const k of [-1, 1]) {
    b.xf([0.81 * k, 0.74, -0.61], [0, 0, Math.PI / 2], 1, () => b.F.torus(0, 0, 0, 0.53, 0.094, PATINA));
    figur(b, 'pferd', 0.71 * k, 0.39, 0.88, -Math.PI / 2 - k * 0.25, 1.48, 'bronze');
    b.F.rod([0.61 * k, 1.06, -0.61], [0.89 * k, 1.19, 1.11], 0.047, PATINA);
    bogen(b, [0.98 * k, 1.49, 1.69], [0.23 * k, 0.14, 1.84], wy);
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.98;
    const x = Math.sin(a) * 2.51;
    const z = -Math.cos(a) * 2.51;
    sockel(b, x, z, 0.66, 0.36);
    figur(b, i % 2 ? 'quelle' : 'grazie', x, 0.66, z, -a, 1.02, 'bronze');
    bogen(b, [x * 0.83, wy + 0.04, z * 0.83], [-0.28 * x, 3.31, -0.28 * z], wy);
  }
  return [wy, 3.85];
}

function stagioni(b) {
  const wy = 0.59;
  becken(b, 3.61, wy, 0, 0.61, 0.16);
  b.F.rbox(0, 0.12, -0.58, 5.88, 0.95, 1.39, 0.07, STONE);
  for (const k of [-1, 1]) {
    b.F.cyl(k * 2.31, 1, -0.58, 0.56, 0.52, 0.56, SAND);
    figur(b, k < 0 ? 'grazie' : 'quelle', k * 2.31, 1.56, -0.58, -k * 0.38, 1.62, 'stein');
    if (k === 1) figureAt(b, 0.89, 1.08, -0.47, Math.PI, 1.34);
    else figur(b, 'livia', -0.89, 1.08, -0.47, 0, 1.34, 'stein');
    bogen(b, [k * 0.64, 1.09, 0.08], [0, 0.26, 2.96], wy, 0.064);
  }
  return [wy, 3.42];
}

export const ANLAGEN = {
  felsen, stollen, zielkugel, lok, doerfchen, durance, arles, poseidon, fluke, hofplein, lagune, rawa, wagen, stagioni,
  seemaerchen: pferde, ross: pferde, leopold: pferde, martin: pferde,
  janus: bogenwand, nymphaeum: bogenwand,
  kohl: etagen, riesen: etagen, rossio: etagen, steble: etagen,
  bergen: see, jubilee: see, breiavatnet: see, eola: see,
};
