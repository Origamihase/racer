// Große Stadtbrunnen, jeder nach den Fotos seines Originals gebaut (Issue 538, 29.12.2026; Fundstellen in plan/BRUNNEN.md).
// Vorher teilten sich diese Orte wenige Baupläne und sahen sich zum Verwechseln ähnlich (tools/brunnengleich-test.mjs).
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout, mask } from './brunnen-formen.js';
import { PATINA } from './brunnen-familie2.js';
import { kreis, bogen, duese, figur, schale } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';
import { ORIGINALE2 } from './brunnen-originale2.js';
import { ORIGINALE3 } from './brunnen-originale3.js';
import { ORIGINALE4 } from './brunnen-originale4.js';
import { ORIGINALE5 } from './brunnen-originale5.js';
import { ORIGINALE6 } from './brunnen-originale6.js';
import { ORIGINALE7 } from './brunnen-originale7.js';
import { ORIGINALE8 } from './brunnen-originale8.js';
import { ORIGINALE9 } from './brunnen-originale9.js';
import { GRUEN, grau, roh, erz, stufen, wanne, seiten, ecken, passbecken, zaun, zaunLinie, schaft, speier, delfin, blumenkranz, teller, rosette, relief, wappen } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold } = CITY;

// Karlsbrunnen: Die große Bronzeschale heißt in Aachen „Eäzekomp“, die Erbsenschüssel. Sechs Löwenköpfe speien an ihrem Rand.
function aachen(b) {
  const { F } = b;
  const wy = 0.52;
  wanne(b, 3.35, 0.09, wy, { t: 0.32 });
  kreis(8, 3.33, (x, z, a) => b.at(x, 0, z, a, () => {
    F.rbox(0, 0.09, 0, 0.42, 0.62, 0.36, 0.07, STONE);
    b.xf([0, 0.68, 0.02], [0, 0, PI / 2], 1, () => F.cyl(0, -0.22, 0, 0.12, 0.12, 0.44, STONE, { seg: 12, bottom: true }));
  }), PI / 8);
  F.lathe(0, 0, 0, [[1.12, 0.1], [1.12, 0.62], [0.86, 0.78], [0.7, 1.02], [0.72, 1.3], [0.95, 1.5]], STONE, { seg: 24, ks: [0.75, 0.95, 1, 0.92, 0.95, 1.03] });
  roh(b, () => kreis(4, 0.79, (x, z, a) => b.at(x, 0, z, a, () => wappen(b, 0, 1.12, 0, 0.4, gold))));
  const oben = teller(b, 1.46, 1.92, 0.62, PATINA);
  kreis(6, 1.9, (x, z, a) => speier(b, a, 1.86, 1.93, 1.1, wy, 0.95, PATINA), PI / 6);
  // der gestufte Block mit vier Löwenköpfen steht in der Schale
  F.box(0, oben - 0.2, 0, 1.02, 0.66, 1.02, STONE);
  F.box(0, oben + 0.46, 0, 0.8, 0.1, 0.8, STONE, { bottom: true });
  F.box(0, oben + 0.56, 0, 0.64, 0.42, 0.64, STONE);
  kreis(4, 0.55, (x, z, a) => speier(b, a, 0.52, oben + 0.3, 0.8, oben, 0.62, 0x9a7a4a));
  for (const k of [-1, 1]) delfin(b, k * 2.45, wy - 0.3, 0.9, k * -1.1, 0.95);
  figureAt(b, 0, oben + 0.98, 0, 0, 1.78);
  return [wy, oben + 2.85];
}

// Jubiläumsbrunnen: roter Sandstein, ein Vierpass auf der Rundmauer, Tritonen und Rosse um den Schaft, eine Schale, Neptun.
function wuppertal(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[4.12, 0.09], [4.12, 0.36], [4.17, 0.4], [4.17, 0.48], [3.86, 0.48]], STONE, { seg: b.lod ? 20 : 48, ks: [0.76, 0.94, 1, 1.04, 1] });
  const wy = 1.02;
  passbecken(b, 4, 1.72, 1.86, 0.48, wy, { t: 0.26 });
  F.lathe(0, 0, 0, [[1.05, 0.6], [1.05, 1.24], [0.8, 1.36], [0.56, 1.62], [0.44, 2.2], [0.62, 2.42], [0.5, 2.5]], STONE, { seg: 8, facet: true, ks: [0.75, 1, 0.94, 1, 0.98, 1.04, 0.9] });
  kreis(4, 1.32, (x, z, a, i) => {
    F.cyl(x, 0.62, z, 0.52, 0.42, 0.62, STONE, { seg: 10 });
    figur(b, i % 2 ? 'oceanus' : 'pferd', x, 1.24, z, a, i % 2 ? 1.28 : 1.02, 'stein');
    bogen(b, [x * 1.4, 1.5, z * 1.4], [sin(a) * 1.05, 0.5, cos(a) * 1.05], wy, 0.03);
  });
  kreis(4, 0.62, (x, z, a) => b.at(x, 0, z, a, () => mask(b, 0, 1.95, -0.1, 1.2, STONE)), PI / 4);
  const oben = schale(b, 2.46, 1.42, wy, 12);
  F.lathe(0, oben - 0.2, 0, [[0.34, 0], [0.26, 0.5], [0.42, 0.68], [0.42, 0.8]], STONE, { seg: 12, ks: [0.85, 1, 1, 1.05] });
  figureAt(b, 0, oben + 0.6, 0, 0, 1.62);
  return [wy, oben + 2.35];
}

// Minervabrunnen auf dem Domplatz: kein Becken, sondern ein hoher Sockel mit Maske, davor ein kleiner Trog, ringsum Poller.
function erfurt(b) {
  const { F } = b;
  stufen(b, 4, [2.1, 1.75], 0.12);
  F.box(0, 0.33, 0, 1.66, 0.42, 1.66, STONE, { k: 0.88 });
  F.box(0, 0.75, 0, 1.4, 1.75, 1.4, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    F.box(0, 0.98, 0.7, 1.02, 1.28, 0.05, STONE, { k: 1.06, bottom: true });
    F.box(0, 1.08, 0.75, 0.84, 1.08, 0.02, STONE, { k: 0.88, bottom: true });
  });
  F.box(0, 2.5, 0, 1.56, 0.1, 1.56, STONE, { k: 0.94, bottom: true });
  F.box(0, 2.6, 0, 1.78, 0.14, 1.78, STONE, { bottom: true });
  F.box(0, 2.74, 0, 1.2, 0.3, 1.2, STONE);
  const wy = 0.62;
  trog(b, 0, 1.36, 1.5, 0.95, wy);
  b.at(0, 0, 0.78, 0, () => mask(b, 0, 1.5, 0, 1.7, STONE));
  bogen(b, [0, 1.45, 1.03], [0, 0.1, 0.62], wy, 0.04);
  figureAt(b, 0, 3.04, 0, 0, 2.15);
  kreis(10, 3.62, (x, z) => {
    F.cyl(x, 0.09, z, 0.15, 0.12, 0.66, STONE, { seg: 10 });
    F.ball(x, 0.79, z, 0.14, STONE, { ws: 9, hs: 5 });
  }, PI / 10);
  return [wy, 5.2, true];
}

// Marktbrunnen Ludwigsburg: großes grünes Gusseisenbecken mit goldenen Zierden, der Herzog mit Löwe auf dem Volutensockel.
function ludwigsburg(b) {
  const { F } = b;
  const wy = 1.02;
  stufen(b, 8, [3.75], 0.13);
  wanne(b, 3.3, 0.2, wy, { n: 8, col: GRUEN, t: 0.16 });
  roh(b, () => {
    seiten(b, 8, 3.32, (i, w) => {
      F.box(0, 0.4, 0.01, w * 0.78, 0.44, 0.03, 0x3d6650, { bottom: true });
      rosette(b, 0, 0.62, 0.05, 0.15, gold);
      if (!b.lod) for (const k of [-1, 1]) F.rod([k * 0.24, 0.62, 0.05], [k * w * 0.35, 0.62, 0.05], 0.025, gold, { seg: 5, caps: true });
    });
    ecken(b, 8, 3.32, () => {
      F.box(0, 0.2, 0, 0.2, 0.84, 0.16, GRUEN);
      F.ball(0, 1.12, 0, 0.1, gold, { ws: 8, hs: 5 });
    });
  });
  F.box(0, 0.3, 0, 1.5, 1.35, 1.5, STONE, { k: 0.92 });
  F.box(0, 1.65, 0, 1.68, 0.14, 1.68, STONE, { bottom: true });
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.75, 1.42, wy, { len: 0.38, v: 1.1, pipe: 0.05 });
  F.frust(0, 1.79, 0, 1.12, 1.12, 0.84, 0.84, 1.02, STONE);
  // Voluten an den vier Kanten, oben und unten eingerollt
  kreis(4, 0.72, (x, z, a) => b.at(x, 0, z, a, () => {
    F.rod([0, 1.95, 0.12], [0, 2.68, -0.1], 0.13, STONE, { seg: 7 });
    for (const [y, dz, r] of [[1.98, 0.12, 0.2], [2.68, -0.08, 0.17]]) b.xf([0, y, dz], [0, 0, PI / 2], 1, () => F.cyl(0, -0.13, 0, r, r, 0.26, STONE, { seg: 12, bottom: true }));
  }), PI / 4);
  F.box(0, 2.81, 0, 1.24, 0.14, 1.24, STONE, { bottom: true });
  figureAt(b, 0.12, 2.95, 0, 0, 2);
  figur(b, 'loewe', -0.44, 2.95, 0.14, -0.4, 0.62, 'stein');
  return [wy, 5.1];
}

// Trafalgar Square: der weite Vierpass, eine einzelne flache Schale auf dickem Trommelfuß, bronzene Meerleute speien zur Mitte.
function london(b, pass, rnd) {
  const { F } = b;
  const wy = 0.5;
  passbecken(b, 4, 1.92, 2.12, 0.09, wy, { t: 0.3, phase: PI / 4 });
  F.lathe(0, 0, 0, [[1.18, 0.12], [1.18, 0.74], [1.24, 0.79], [1.24, 0.9], [0.62, 0.98], [0.52, 1.1], [0.52, 1.24], [0.8, 1.38]], STONE, { seg: 28, ks: [0.72, 0.95, 1, 1.05, 0.96, 0.9, 0.95, 1] });
  const oben = teller(b, 1.32, 1.6, 0.36);
  kreis(14, 1.58, (x, z, a) => bogen(b, [x, 1.64, z], [sin(a) * 0.35, 0.02, cos(a) * 0.35], wy, 0.032));
  duese(b, 0, 0, oben, 2.5, rnd, 0.13);
  kreis(6, 0.17, (x, z, a) => bogen(b, [x, oben + 0.2, z], [sin(a) * 0.62, 5.4, cos(a) * 0.62], oben, 0.045));
  // In zwei Bögen Meerleute, in den beiden anderen Delfine
  kreis(4, 2.62, (x, z, a, i) => {
    if (i % 2) {
      F.cyl(x, 0.2, z, 0.5, 0.42, 0.36, STONE, { seg: 12 });
      figur(b, 'meerfrau', x, 0.52, z, a + PI, 1.12);
    }
    for (const k of i % 2 ? [] : [-1, 1]) delfin(b, x + cos(a) * k * 0.42, 0.42, z - sin(a) * k * 0.42, a + PI, 1.05);
    bogen(b, [x * 0.77, i % 2 ? 1.02 : 0.62, z * 0.77], [-sin(a) * 0.95, i % 2 ? 1.3 : 0.9, -cos(a) * 0.95], wy, 0.032);
  }, PI / 4);
  return [wy, oben + 2.75];
}

// Bethesda Fountain: weites flaches Becken, dunkle schwere Unterschale mit breitem Rand, vier Putten, oben der Engel mit weiten Flügeln.
function newyork(b) {
  const { F } = b;
  const wy = 0.38;
  wanne(b, 4.1, 0.09, wy, { t: 0.36 });
  const D = 0x8a7c68;
  F.lathe(0, 0, 0, [[1.5, 0.12], [1.5, 0.34], [0.98, 0.5], [0.88, 1.0], [1.12, 1.22], [1.95, 1.42], [2.06, 1.5], [2.06, 1.66], [1.84, 1.66], [1.78, 1.5], [0.4, 1.46]], D, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + 2 * PI, ks: [0.72, 0.9, 0.84, 0.94, 0.86, 0.94, 1.04, 1.06, 1, 0.8, 0.8] });
  const mitte = 1.6;
  b.W.pool(0, mitte, 0, 1.79, SURF, { seg: 8, a0: PI / 8, hit: 1 });
  seiten(b, 8, 2.06, (i, w) => { for (const k of [-1, 1]) bogen(b, [k * w * 0.27, 1.65, 0.03], [0, 0.03, 0.32], wy, 0.036); });
  F.cyl(0, 1.4, 0, 0.95, 0.82, 0.38, D, { seg: 8, facet: true });
  F.cyl(0, 1.78, 0, 0.3, 0.26, 1.02, D, { seg: 12 });
  kreis(4, 0.56, (x, z, a) => figur(b, 'kind', x, 1.78, z, a, 0.94), PI / 4);
  const oben = teller(b, 2.74, 0.95, 0.34, D);
  kreis(8, 0.94, (x, z, a) => bogen(b, [x, 3.05, z], [sin(a) * 0.24, 0.04, cos(a) * 0.24], mitte, 0.024), PI / 8);
  F.cyl(0, oben - 0.1, 0, 0.36, 0.26, 0.36, D, { seg: 12 });
  figureAt(b, 0, oben + 0.26, 0, 0, 2.15);
  return [wy, oben + 2.5];
}

// Neptunbrunnen Danzig: hinter dem schwarzen Gitter mit Gold das Becken, der Fuß voller Meerestiere, eine dunkle Schale.
function danzig(b) {
  const { F } = b;
  const wy = 0.72;
  wanne(b, 2.72, 0.09, wy, { n: 12, t: 0.26 });
  zaun(b, 12, 3.82, 0.09, 1.02, { gold: true, ranken: true });
  F.lathe(0, 0, 0, [[0.78, 0.2], [0.7, 0.92], [0.4, 1.1], [0.42, 1.6], [0.6, 1.84]], STONE, { seg: 16, ks: [0.75, 1, 0.92, 1, 0.95] });
  kreis(4, 0.92, (x, z, a, i) => {
    if (i % 2) figur(b, 'pferd', x, 0.8, z, a, 0.95, 'stein');
    else delfin(b, x, 0.7, z, a, 1.02, 'stein');
    if (i % 2) F.cyl(x, 0.3, z, 0.4, 0.36, 0.5, STONE, { seg: 9 });
    bogen(b, [sin(a) * 1.48, i % 2 ? 1.2 : 0.86, cos(a) * 1.48], [sin(a) * 0.52, 0.4, cos(a) * 0.52], wy, 0.028);
  }, PI / 4);
  const oben = teller(b, 1.8, 1.36, 0.4, 0x4d5a55);
  kreis(8, 1.35, (x, z, a) => bogen(b, [x, 2.16, z], [sin(a) * 0.3, 0.05, cos(a) * 0.3], wy, 0.024), PI / 8);
  F.lathe(0, oben - 0.1, 0, [[0.5, 0], [0.42, 0.24], [0.36, 0.34]], 0x4d5a55, { seg: 12 });
  figureAt(b, 0, oben + 0.24, 0, 0, 2.3);
  return [wy, oben + 2.95];
}

function meerkatze(b, x, y, z, ry, s) {
  const { F } = b;
  b.xf([x, y, z], [0, ry, 0], s, () => {
    F.ball(0, 0.17, -0.02, 0.15, grau(176), { ws: 8, hs: 5, sy: 1.15 });
    F.ball(0, 0.42, 0.03, 0.12, grau(184), { ws: 9, hs: 5 });
    F.ball(0, 0.39, 0.13, 0.065, grau(224), { ws: 7, hs: 4 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.125, 0.44, 0.02, 0.05, grau(200), { ws: 6, hs: 4, sz: 0.5 });
      F.rod([k * 0.12, 0.29, 0.03], [k * 0.13, 0.08, 0.16], 0.042, grau(168), { seg: 5, caps: true });
      F.ball(k * 0.11, 0.05, 0.12, 0.07, grau(168), { ws: 6, hs: 3, sy: 0.7, sz: 1.5 });
    }
    F.rod([0, 0.06, -0.13], [0, 0.16, -0.32], 0.03, grau(160), { seg: 5 });
    F.rod([0, 0.16, -0.32], [0, 0.4, -0.3], 0.03, grau(160), { seg: 5, caps: true });
  });
}
function eule(b, x, y, z, ry, s) {
  const { F } = b;
  b.xf([x, y, z], [0, ry, 0], s, () => {
    F.ball(0, 0.2, 0, 0.17, grau(176), { ws: 9, hs: 6, sy: 1.25 });
    F.ball(0, 0.44, 0.02, 0.14, grau(184), { ws: 9, hs: 5 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.06, 0.46, 0.12, 0.056, grau(240), { ws: 7, hs: 4, sz: 0.5 });
      F.cyl(k * 0.09, 0.54, 0, 0.035, 0.004, 0.1, grau(168), { seg: 5 });
      F.ball(k * 0.16, 0.2, -0.01, 0.1, grau(152), { ws: 6, hs: 4, sx: 0.45, sy: 1.6 });
    }
    F.cyl(0, 0.4, 0.17, 0.028, 0.004, 0.06, grau(216), { seg: 4 });
  });
}
// Eulenspiegelbrunnen: Till sitzt auf dem erhöhten Kopfteil. Zwei Eulen und drei Meerkatzen speien vom Rand des Sechsecks.
function braunschweig(b) {
  const { F } = b;
  stufen(b, 6, [3.5, 3.0], 0.12);
  const wy = 0.86;
  wanne(b, 2.62, 0.33, wy, { n: 6, t: 0.42 });
  // das Kopfteil aus Blöcken hinten im Becken
  F.box(0, 0.33, -1.78, 2.3, 1.05, 1.12, STONE, { k: 0.92 });
  F.box(0, 1.38, -1.86, 1.62, 0.52, 0.92, STONE);
  for (const x of [-0.58, 0.06, 0.62]) F.box(x, 0.98, -1.2, 0.5, 0.32, 0.05, STONE, { k: 1.06, bottom: true });
  figureAt(b, 0, 1.6, -1.72, 0, 1.55);
  [[0, 0], [1.05, 1], [2.02, 0], [-1.05, 1], [-2.02, 0]].forEach(([a, art]) => {
    const r = 2.08;
    const [x, z] = [sin(a) * r, cos(a) * r];
    const zu = Math.atan2(-x, -0.35 - z);
    erz(b, 'bronze', () => (art ? eule : meerkatze)(b, x, wy + 0.03, z, zu, 1.02));
    bogen(b, [x + sin(zu) * 0.22, wy + 0.44, z + cos(zu) * 0.22], [sin(zu) * 1.5, 1.1, cos(zu) * 1.5], wy, 0.028);
  });
  return [wy, 3.4];
}

// Herkulesbrunnen: rotes Achteck auf Stufen, eine hohe schlanke Rundsäule mit schmiedeeisernen Blumenranken, goldenes Kapitell.
function heidelberg(b) {
  const { F } = b;
  stufen(b, 8, [3.7, 3.3], 0.13);
  const wy = 1.12;
  wanne(b, 2.72, 0.35, wy, { n: 8, t: 0.24 });
  seiten(b, 8, 2.72, (i, w) => F.box(0, 0.58, 0.01, w * 0.72, 0.36, 0.04, STONE, { k: 1.07, bottom: true }));
  F.cyl(0, 0.5, 0, 0.62, 0.56, 0.95, STONE, { seg: 8, facet: true });
  schaft(b, 1.4, 0.3, 0.25, 2.95, STONE, { kap: gold, aus: 1.75, kh: 0.42 });
  roh(b, () => kreis(4, 0, (x, z, a) => {
    spout(b, a, 0.3, 1.86, wy, { len: 0.72, v: 0.85 });
    b.at(0, 0, 0, a, () => {
      // Ranke unter und über dem Rohr, vorn eine Blüte
      b.xf([0, 2.12, 0.62], [0, 0, PI / 2], 1, () => F.torus(0, 0, 0, 0.21, 0.024, IRON, { seg: 14, tube: 5 }));
      b.xf([0, 2.5, 0.47], [0, 0, PI / 2], 1, () => F.torus(0, 0, 0, 0.16, 0.022, IRON, { seg: 14, tube: 5 }));
      F.rod([0, 2.66, 0.2], [0, 2.5, 0.33], 0.022, IRON, { seg: 5 });
      F.ball(0, 2.12, 0.62, 0.09, gold, { ws: 8, hs: 5 });
      F.ball(0, 2.36, 0.72, 0.07, PAL.red, { ws: 7, hs: 4 });
      for (const k of [-1, 1]) F.ball(k * 0.11, 2.3, 0.66, 0.08, PAL.crown[1], { ws: 6, hs: 4, sy: 0.4 });
    });
  }, PI / 4));
  figureAt(b, 0, 4.35, 0, 0, 1.6);
  return [wy, 5.95];
}

// Berner Gerechtigkeitsbrunnen: helles Achteck mit zwei Nebentrögen, weißer Würfel mit zwei langen Rohren, bunte Säule,
// am Kapitell die Köpfe von Papst, Kaiser, Sultan und Schultheiß.
function bern(b) {
  const { F } = b;
  const wy = 1.05;
  wanne(b, 2.3, 0.09, wy, { n: 8, t: 0.2 });
  for (const k of [-1, 1]) {
    trog(b, k * 3.05, 0, 1.45, 1.15, 0.6);
    b.at(k * 2.06, 0, 0, 0, () => spout(b, k * PI / 2, 0.1, 0.92, 0.6, { len: 0.3, v: 0.6, pipe: 0.036 }));
  }
  roh(b, () => {
    F.box(0, 0.65, 0, 1.0, 1.05, 1.0, PAL.chalk);
    F.box(0, 1.7, 0, 1.16, 0.12, 1.16, PAL.chalk, { bottom: true });
    const [ROTT, BLAU] = [PAL.rust, PAL.door[2]];
    for (const k of [-1, 1]) {
      spout(b, k * PI / 2 * 0.62, 0.55, 1.46, wy, { len: 1.02, v: 0.22, pipe: 0.045, col: 0xa9793a });
      F.rod([k * 0.42, 1.18, 0.3], [k * 1.02, 1.42, 0.7], 0.024, IRON, { seg: 5 });
    }
    F.lathe(0, 1.82, 0, [[0.42, 0], [0.42, 0.14], [0.34, 0.22], [0.29, 0.3], [0.29, 1.0], [0.34, 1.05], [0.34, 1.14], [0.27, 1.2], [0.25, 2.12]], [gold, BLAU, gold, ROTT, gold, BLAU, gold, BLAU], { seg: 18 });
    kreis(9, 0.262, (x, z) => F.cyl(x, 3.04, z, 0.034, 0.032, 0.86, gold, { seg: 5 }));
    kreis(8, 0.295, (x, z) => F.ball(x, 2.46, z, 0.075, gold, { ws: 6, hs: 4 }), PI / 8);
    F.lathe(0, 3.92, 0, [[0.27, 0], [0.44, 0.24], [0.5, 0.42], [0.5, 0.54]], [gold, ROTT, gold], { seg: 8, facet: true, bottom: true });
    // vier Köpfe: Tiara, Krone, Turban, schwarzes Barett
    kreis(4, 0.5, (x, z, a, i) => b.at(x, 4.1, z, a, () => {
      F.ball(0, 0, 0, 0.14, CITY.skin[i % 2 ? 1 : 0] ?? CITY.skin[0], { ws: 9, hs: 6 });
      F.ball(0, -0.18, 0, 0.17, [ROTT, gold, PAL.signGreen, PAL.ink][i], { ws: 8, hs: 4, sy: 0.6 });
      if (i === 0) F.cyl(0, 0.07, 0, 0.12, 0.03, 0.24, gold, { seg: 9 });
      else if (i === 1) F.cyl(0, 0.07, 0, 0.12, 0.15, 0.1, gold, { seg: 7, facet: true });
      else if (i === 2) F.ball(0, 0.12, 0, 0.15, PAL.chalk, { ws: 9, hs: 5, sy: 0.62 });
      else F.cyl(0, 0.08, 0, 0.18, 0.15, 0.07, PAL.ink, { seg: 10, bottom: true });
      for (const k of [-1, 1]) F.ball(k * 0.05, 0.02, 0.125, 0.018, CITY.ink, { ws: 5, hs: 3 });
    }));
  });
  figureAt(b, 0, 4.46, 0, 0, 1.68);
  return [wy, 6.15];
}

// Gerechtigkeitsbrunnen Frankfurt: rotes Achteck mit Blumen, ringsum das schwarze Gitter, bronzener Sockel mit Nymphen.
function frankfurt(b) {
  const { F } = b;
  const wy = 1.0;
  stufen(b, 8, [3.95], 0.12);
  wanne(b, 2.62, 0.2, wy, { n: 8, t: 0.26 });
  seiten(b, 8, 2.64, (i, w) => rosette(b, 0, 0.6, 0.02, 0.17));
  zaun(b, 8, 3.62, 0.21, 1.0, { ranken: true });
  blumenkranz(b, 16, 2.42, wy + 0.05, { g: 0.15 });
  F.box(0, 0.3, 0, 1.18, 1.32, 1.18, STONE);
  F.box(0, 1.62, 0, 1.34, 0.12, 1.34, STONE, { bottom: true });
  erz(b, 'dunkel', () => {
    F.box(0, 1.74, 0, 0.86, 1.02, 0.86, grau(176));
    F.box(0, 2.76, 0, 1.08, 0.12, 1.08, grau(192), { bottom: true });
    F.frust(0, 2.88, 0, 0.72, 0.72, 0.56, 0.56, 0.3, grau(176));
  });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => erz(b, 'dunkel', () => b.at(0, 1.86, 0.43, 0, () => relief(b, 0, 0.52, 0.78, grau(208), i))));
  // Nymphen an den vier Kanten, aus ihnen kommt das Wasser
  kreis(4, 0.72, (x, z, a) => {
    figur(b, 'grazie', x, 1.74, z, a, 1);
    bogen(b, [sin(a) * 0.92, 2.32, cos(a) * 0.92], [sin(a) * 0.66, 0.2, cos(a) * 0.66], wy, 0.026);
  }, PI / 4);
  figureAt(b, 0, 3.18, 0, 0, 1.95);
  return [wy, 5.3];
}

// Neptunbrunnen Flensburg: graues Achteck mit Eckpfeilern, hoher Vierkantpfeiler, das Wasser fällt hoch oben aus dem Kapitell.
function flensburg(b) {
  const { F } = b;
  const wy = 1.12;
  wanne(b, 2.72, 0.09, wy, { n: 8, t: 0.22 });
  ecken(b, 8, 2.74, () => {
    F.box(0, 0.09, 0, 0.36, 1.1, 0.24, STONE, { k: 0.95 });
    F.box(0, 1.17, 0, 0.46, 0.1, 0.34, STONE, { bottom: true });
  });
  F.box(0, 0.3, 0, 0.98, 1.2, 0.98, STONE, { k: 0.92 });
  F.box(0, 1.5, 0, 0.72, 1.66, 0.72, STONE);
  F.box(0, 3.16, 0, 0.92, 0.12, 0.92, STONE, { k: 0.93, bottom: true });
  F.box(0, 3.28, 0, 1.24, 0.34, 1.24, STONE, { bottom: true });
  F.box(0, 3.62, 0, 1.38, 0.1, 1.38, STONE, { bottom: true });
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      F.box(0, 1.72, 0.36, 0.44, 1.2, 0.03, STONE, { k: 1.07, bottom: true });
      mask(b, 0, 3.45, 0.62, 0.85, STONE);
    });
    spout(b, i * PI / 2, 0.66, 3.4, wy, { len: 0.22, v: 1.05, pipe: 0.036 });
  }
  F.box(0, 3.72, 0, 0.6, 0.16, 0.6, STONE);
  figureAt(b, 0, 3.88, 0, 0, 1.12);
  return [wy, 5.35];
}

// Neptunbrunnen Görlitz: langgestrecktes Vieleckbecken auf Stufen, riesige Fratzen am bauchigen Sockel, großer Neptun mit Delfin.
function goerlitz(b) {
  const { F } = b;
  stufen(b, 12, [4.1, 3.8], 0.13, { sz: 0.74 });
  const wy = 0.98;
  wanne(b, 3.35, 0.35, wy, { n: 12, sz: 0.7, t: 0.24 });
  F.lathe(0, 0, 0, [[0.98, 0.45], [0.94, 1.0], [1.12, 1.24], [1.14, 1.55], [0.92, 1.92], [0.66, 2.1], [0.82, 2.2], [0.82, 2.32]], STONE, { seg: 16, ks: [0.76, 0.98, 0.95, 1, 1, 0.92, 1, 1.05] });
  for (const [a, v] of [[0, 0.42], [PI / 2, 1.3], [PI, 0.42], [-PI / 2, 1.3]]) speier(b, a, 1.02, 1.48, 2.9, wy, v);
  delfin(b, 0.5, 2.28, 0.32, 0.6, 0.78, 'stein');
  figureAt(b, -0.12, 2.32, -0.06, 0, 2.3);
  for (const k of [-1, 1]) for (const x of [-2.9, 2.9]) {
    F.cyl(x, 0.09, k * 2.72, 0.17, 0.13, 0.72, STONE, { seg: 8, facet: true });
    F.ball(x, 0.84, k * 2.72, 0.13, STONE, { ws: 8, hs: 5 });
  }
  return [wy, 4.75];
}

// Galateabrunnen am Eugensplatz: hinten der hohe Sockel mit Galatea, davor die Muschel mit Löwenkopf und Delfinen, das
// Halbrund mit Balustrade und unten die Wassertreppe.
function stuttgart(b) {
  const { F } = b;
  const wy = 1.28;
  const z0 = -1.35;
  const r = 2.55;
  const halb = { seg: b.lod ? 12 : 28, a0: -PI / 2, a1: PI / 2 };
  F.lathe(0, 0, z0, [[r + 0.08, 0.09], [r + 0.08, 0.3], [r, 0.38], [r, wy - 0.1], [r + 0.08, wy - 0.05], [r + 0.08, wy + 0.05], [r - 0.26, wy + 0.05], [r - 0.26, wy - 0.4]], STONE, { ...halb, top: false, ks: [0.75, 0.9, 1, 1, 1, 1.05, 0.95, 0.85] });
  // Wasser und Boden im Halbrund: von der Mitte der größten Kugel aus, die hineinpasst, zu den Rändern
  const n = b.lod ? 12 : 28;
  const ri = r - 0.27;
  const ecke = [[0, z0 + ri / 2, ri / 2]];
  for (let i = 0; i <= n; i++) ecke.push([sin(PI * (i / n - 0.5)) * ri, z0 + 0.012 + cos(PI * (i / n - 0.5)) * (ri - 0.012), 0]);
  const idx = [];
  for (let i = 1; i <= n; i++) idx.push(0, i, i + 1);
  idx.push(0, n + 1, 1);
  F.mesh(ecke.flatMap(([x, z]) => [x, wy - 0.4, z]), null, idx, 0x5f8296, {});
  b.W.poolNetz(0, wy, 0, ecke, idx, ri / 2, SURF, { hit: 0.8, rings: 0.8, c: [0, z0 + ri / 2] });
  // Rückwand und Sockel
  F.box(0, 0.09, z0 - 0.35, 2 * r + 0.3, wy + 0.1, 0.7, STONE);
  F.box(0, wy + 0.19, z0 - 0.35, 2 * r + 0.42, 0.1, 0.82, STONE, { bottom: true });
  F.box(0, 1.5, z0 - 0.3, 1.5, 1.62, 0.92, STONE);
  F.box(0, 3.12, z0 - 0.3, 1.74, 0.16, 1.14, STONE, { bottom: true });
  F.box(0, 3.28, z0 - 0.3, 1.1, 0.42, 0.86, STONE);
  for (const k of [-1, 1]) {
    F.box(k * (r - 0.1), 1.57, z0 - 0.35, 0.5, 0.62, 0.6, STONE);
    F.ball(k * (r - 0.1), 2.4, z0 - 0.35, 0.24, STONE, { ws: 12, hs: 7 });
  }
  erz(b, 'dunkel', () => {
    // die Muschel, darüber der Löwenkopf
    b.xf([0, 1.74, z0 + 0.46], [0, 0, 0], [1, 1, 0.8], () => {
      F.lathe(0, 0, 0, [[0.16, 0], [0.52, 0.12], [0.78, 0.34], [0.72, 0.34], [0.46, 0.2], [0.02, 0.18]], grau(192), { seg: 14, facet: true, bottom: true });
    });
    b.at(0, 0, z0 + 0.18, 0, () => mask(b, 0, 2.62, 0, 1.5, grau(192)));
  });
  bogen(b, [0, 2.56, z0 + 0.42], [0, 0.05, 0.42], 1.98, 0.034);
  for (const x of [-0.45, 0, 0.45]) bogen(b, [x, 2.06, z0 + 1.08], [x * 0.4, 0.04, 0.36], wy, 0.034);
  for (const k of [-1, 1]) {
    delfin(b, k * 1.05, wy + 0.0, z0 + 0.5, k * 0.5, 1.0);
    bogen(b, [k * 1.33, wy + 0.2, z0 + 1.0], [k * 0.3, 0.9, 0.5], wy, 0.028);
  }
  figureAt(b, 0.08, 3.7, z0 - 0.3, 0, 1.95);
  figur(b, 'kind', -0.42, 3.7, z0 - 0.12, -0.3, 0.86, 'dunkel');
  // Balustrade auf dem Rand, in der Mitte offen für die Kaskade
  const m = b.lod ? 6 : 13;
  for (const k of [-1, 1]) {
    for (let i = 0; i < m; i++) {
      const a = k * (0.4 + (1.08 * i) / (m - 1));
      F.lathe(sin(a) * (r - 0.09), wy + 0.05, z0 + cos(a) * (r - 0.09), [[0.05, 0], [0.085, 0.16], [0.045, 0.32], [0.06, 0.4]], STONE, { seg: 7 });
    }
    F.torus(0, wy + 0.49, z0, r - 0.09, 0.085, STONE, { a0: k > 0 ? 0.36 : -1.52, a1: k > 0 ? 1.52 : -0.36, seg: 14, tube: 6 });
  }
  // die Wassertreppe: vier Stufen hinab in das untere Becken
  const zf = z0 + r;
  for (let i = 0; i < 4; i++) {
    const h = wy - 0.08 - i * 0.24;
    F.box(0, 0.09, zf + 0.2 + i * 0.36, 1.9, h - 0.09, 0.37, STONE, { k: 1 - i * 0.03 });
    for (let j = -3; j <= 3; j++) bogen(b, [j * 0.22, h + (i ? 0.03 : 0.13), zf + 0.32 + i * 0.36 + (i ? 0.04 : -0.1)], [0, 0.03, 0.55], i < 3 ? h - 0.24 : 0.36, 0.05);
  }
  trog(b, 0, zf + 2.02, 2.3, 0.94, 0.42);
  for (const k of [-1, 1]) F.box(k * 1.08, 0.09, zf + 0.72, 0.26, 1.08, 1.44, STONE);
  return [wy, 5.7, true];
}

// Frankoniabrunnen: weites flaches Becken, hoher Sockel, daran sitzen Walther von der Vogelweide, Riemenschneider und Grünewald.
function wuerzburg(b) {
  const { F } = b;
  stufen(b, 0, [4.12], 0.12);
  const wy = 0.62;
  wanne(b, 3.78, 0.2, wy, { t: 0.3 });
  F.lathe(0, 0, 0, [[1.62, 0.25], [1.62, 0.95], [1.7, 1.0], [1.7, 1.1], [0.95, 1.1], [0.82, 1.2], [0.72, 2.9], [0.98, 3.08], [0.98, 3.22]], STONE, { seg: 12, facet: true, ks: [0.75, 1, 1, 1.05, 1.02, 0.95, 1, 1, 1.05] });
  kreis(3, 1.14, (x, z, a, i) => {
    b.at(x, 0, z, a, () => F.box(0, 1.1, -0.12, 0.72, 0.42, 0.52, STONE, { k: 0.96 }));
    figur(b, i === 1 ? 'reiter' : 'sitzend', x, 1.1, z, a, 1.62, 'dunkel');
  });
  // zwischen den Sitzenden je eine kleine Schale mit Überlauf
  kreis(3, 1.72, (x, z, a) => {
    F.cyl(x, 0.3, z, 0.2, 0.16, 0.72, STONE, { seg: 10 });
    const o = teller(b, 1.0, 0.62, 0.24, STONE, { x, z });
    b.at(sin(a) * 0.82, 0, cos(a) * 0.82, a, () => mask(b, 0, 1.86, 0, 0.9, STONE));
    bogen(b, [sin(a) * 0.98, 1.82, cos(a) * 0.98], [sin(a) * 0.9, 0.15, cos(a) * 0.9], o, 0.028);
    for (const k of [-0.7, 0, 0.7]) bogen(b, [x + sin(a + k) * 0.61, 1.22, z + cos(a + k) * 0.61], [sin(a + k) * 0.4, 0.05, cos(a + k) * 0.4], wy, 0.026);
  }, PI / 3);
  figureAt(b, 0, 3.22, 0, 0, 2.1);
  return [wy, 5.65];
}

// Gabelmann: gelapptes Becken, auf dessen Rand ein hohes Ziergitter steht, kurzer Sockel mit Delfinen und Wappen.
function bamberg(b) {
  const { F } = b;
  const wy = 0.92;
  const rand = passbecken(b, 6, 2.15, 1.5, 0.09, wy, { t: 0.3 });
  zaunLinie(b, rand, wy + 0.03, 0.92, { ranken: true, dicht: 0.2, gold: true, jeder: 5 });
  F.lathe(0, 0, 0, [[0.92, 0.2], [0.92, 1.1], [0.7, 1.24], [0.6, 2.0], [0.84, 2.16], [0.84, 2.28]], STONE, { seg: 4, facet: true, a0: PI / 4, a1: PI / 4 + 2 * PI, ks: [0.75, 1, 0.94, 1, 1, 1.05] });
  kreis(4, 0.98, (x, z, a) => {
    delfin(b, x, 1.02, z, a, 0.92, 'stein');
    bogen(b, [sin(a) * 1.52, 1.17, cos(a) * 1.52], [sin(a) * 0.42, 0.7, cos(a) * 0.42], wy, 0.028);
  }, PI / 4);
  b.at(0, 0, 0.5, 0, () => wappen(b, 0, 1.68, 0, 0.55));
  figureAt(b, 0, 2.28, 0, 0, 2.2);
  return [wy, 4.7];
}

// Friedensbrunnen: Achteck mit drei Rosetten auf jeder Seite, breite Stufen, gedrungene Säule mit Maske, die große Bellona.
function dresden(b) {
  const { F } = b;
  stufen(b, 8, [4.05, 3.55, 3.05], 0.12);
  const wy = 1.24;
  wanne(b, 2.5, 0.45, wy, { n: 8, t: 0.22 });
  seiten(b, 8, 2.5, (i, w) => {
    F.box(0, 0.62, 0.005, w * 0.86, 0.42, 0.03, STONE, { k: 0.9, bottom: true });
    for (const k of [-1, 0, 1]) rosette(b, k * w * 0.27, 0.83, 0.05, 0.13);
  });
  F.lathe(0, 0, 0, [[0.72, 0.5], [0.72, 1.36], [0.58, 1.46], [0.72, 1.76], [0.7, 2.05], [0.5, 2.3], [0.62, 2.4]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + 2 * PI, ks: [0.75, 1, 0.92, 1, 1, 0.94, 1] });
  F.box(0, 2.4, 0, 1.12, 0.2, 1.12, STONE, { bottom: true });
  speier(b, 0, 0.68, 1.84, 1.5, wy, 0.75);
  figureAt(b, 0, 2.6, 0, 0, 2.3);
  return [wy, 5.15];
}

// Schängelbrunnen: dunkles Basalt-Achteck, jede Seite trägt ein Relief mit Streichen, darüber eine schlanke Säule mit dem Buben.
function koblenz(b) {
  const { F } = b;
  stufen(b, 8, [3.4], 0.16);
  const wy = 1.14;
  wanne(b, 2.62, 0.25, wy, { n: 8, t: 0.26 });
  seiten(b, 8, 2.62, (i, w) => b.at(0, 0, 0.01, 0, () => relief(b, 0.44, w * 0.8, 0.52, STONE, i)));
  F.cyl(0, 0.35, 0, 0.66, 0.6, 0.98, STONE, { seg: 8, facet: true });
  F.lathe(0, 0, 0, [[0.4, 1.33], [0.36, 1.5], [0.19, 3.2], [0.3, 3.32], [0.34, 3.42], [0.34, 3.5]], 0x6b5a48, { seg: 12, ks: [0.85, 1, 1, 0.95, 1, 1.05] });
  figureAt(b, 0, 3.5, 0, 0, 1.2);
  return [wy, 4.75];
}

// Lunabrunnen: Achteck auf breiten Stufen, darin der grüne Bronzebrunnen mit zwei Schalen und einem Kelch voller Köpfe.
function* lueneburg(b) {
  const { F } = b;
  stufen(b, 8, [4.08, 3.62, 3.16], 0.15);
  const wy = 1.3;
  wanne(b, 2.36, 0.54, wy, { n: 8, t: 0.22 });
  yield;
  roh(b, () => {
    F.lathe(0, 0, 0, [[0.52, 0.7], [0.48, 1.36], [0.24, 1.52], [0.22, 1.9], [0.4, 2.08]], PATINA, { seg: 14, ks: [0.8, 1, 0.92, 1, 0.95] });
    const eins = teller(b, 2.02, 1.12, 0.32, PATINA);
    // Spitzenkante und acht Löwenköpfe
    if (!b.lod) kreis(32, 1.12, (x, z) => F.ball(x, 2.36, z, 0.055, PATINA, { ws: 6, hs: 4 }));
    kreis(8, 1.06, (x, z, a) => speier(b, a, 1.02, 2.2, 0.62, wy, 0.42, 0x6b9c81));
    F.lathe(0, 0, 0, [[0.2, eins - 0.14], [0.15, 2.62], [0.28, 2.86]], PATINA, { seg: 12 });
    const zwei = teller(b, 2.82, 0.68, 0.24, PATINA);
    kreis(8, 0.67, (x, z, a) => bogen(b, [x, 3.04, z], [sin(a) * 0.14, 0.05, cos(a) * 0.14], eins, 0.018), PI / 8);
    F.lathe(0, 0, 0, [[0.14, zwei - 0.1], [0.12, 3.3], [0.24, 3.46], [0.34, 3.62], [0.3, 3.8], [0.16, 3.92], [0.2, 4.0]], PATINA, { seg: 14, bottom: true });
    kreis(6, 0.33, (x, z, a) => b.at(x, 0, z, a, () => {
      F.ball(0, 3.66, 0, 0.09, 0x6b9c81, { ws: 7, hs: 5 });
      bogen(b, [0, 3.64, 0.1], [0, 0.05, 0.16], zwei, 0.014);
    }));
  });
  yield;
  figureAt(b, 0, 4.0, 0, 0, 1.3);
  return [wy, 5.6];
}

export const ORIGINALE = {
  Aachen: aachen, Wuppertal: wuppertal, Erfurt: erfurt, Ludwigsburg: ludwigsburg, London: london, 'New York City': newyork,
  Danzig: danzig, Braunschweig: braunschweig, Heidelberg: heidelberg, Bern: bern, 'Frankfurt am Main': frankfurt,
  Flensburg: flensburg, Görlitz: goerlitz, Stuttgart: stuttgart, Würzburg: wuerzburg, Bamberg: bamberg, Dresden: dresden,
  Koblenz: koblenz, Lüneburg: lueneburg, ...ORIGINALE2, ...ORIGINALE3, ...ORIGINALE4, ...ORIGINALE5, ...ORIGINALE6, ...ORIGINALE7, ...ORIGINALE8, ...ORIGINALE9,
};
