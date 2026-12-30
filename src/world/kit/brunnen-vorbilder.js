// Miniaturen nach den Vorbildern in plan/BRUNNEN.md. Die Art reserviert weiterhin die Grundfläche für
// Straße, Garten und Kameras. Ein eigener Aufbau ersetzt die ganze Art, einschließlich ihrer Wasserstrahlen.
import { CITY, PAL, mix, rng } from './citycore.js';
import { FOUNTAIN_R } from './ortsprofil.js';
import { kreis, becken, bogen, duese, figur, sockel, schale } from './brunnen-bauteile.js';
import { ortsmodell } from './brunnen-ortsmodelle.js';
import { PLAETZE } from './brunnen-plaetze.js';
import { REISEZIELE } from './brunnen-reiseziele.js';
import { MARKTPLAETZE } from './brunnen-marktplaetze.js';
import { ANLAGEN } from './brunnen-anlagen.js';
import { QUELLEN } from './brunnen-quellen.js';
import { WASSERSPIELE } from './brunnen-wasserspiele.js';
import { ORIGINALE } from './brunnen-originale.js';
import { TAU, SAND, STONE, IRON, paving, figureAt } from './brunnen-formen.js';
import { ANFAHRT } from './brunnen-anfahrt.js';

// Der ovale Teich in Halle hat genau einen Strahl.
function hochstrahl(b, pass, rnd) {
  const wy = 0.29;
  becken(b, 3.43, wy, 0, 0.68);
  duese(b, 0, 0, wy, 14, rnd, 0.14);
  return [wy, wy + 14.19];
}

// Jerewan
function musik(b, pass, rnd) {
  const wy = 0.46;
  becken(b, 3.35, wy);
  for (const k of [-1, 1]) for (let i = -5; i <= 5; i++) duese(b, i * 0.47, k * 0.72, wy, 1.8 + 1.21 * Math.sin(i * 0.91 + k), rnd);
  return [wy, 3.68];
}

function sanssouci(b, pass, rnd) {
  const wy = 0.46;
  becken(b, 3.35, wy);
  kreis(8, 3.46, (x, z, a) => {
    sockel(b, x, z, 0.98, 0.27, 8);
    figureAt(b, x, 0.98, z, a + Math.PI, 0.82);
  }, Math.PI / 8);
  duese(b, 0, 0, wy, 7.3, rnd, 0.11);
  return [wy, wy + 7.3 + 0.19];
}

function kuppel(b, pass, rnd) {
  const wy = 0.25;
  becken(b, 3.78, wy);
  b.F.ball(0, wy, 0, 1.32, PAL.steel, { lat: [0, Math.PI / 2], ws: 32, hs: 12 });
  for (const [radius, n, v] of [[0.66, 8, 6.4], [1.18, 16, 3.6]]) kreis(n, radius, (x, z, a) => {
    const y = wy + Math.sqrt(1.32 ** 2 - radius ** 2);
    b.F.ball(x, y, z, 0.07, IRON, { ws: 6, hs: 4 });
    bogen(b, [x, y + 0.05, z], [1.55 * Math.sin(a), v, 1.55 * Math.cos(a)], wy);
  });
  duese(b, 0, 0, wy + 1.25, 3.37, rnd, 0.08);
  return [wy, 5.06];
}

// Eine gefüllte Schale, deren Überlauf in die nächste Etage fällt
function petersplatz(b, pass, rnd) {
  const wy = 0.59;
  becken(b, 2.1, wy, 8);
  sockel(b, 0, 0, 1.27 + 0.08, 0.57);
  const unten = schale(b, 1.27, 1.25, wy, 12);
  b.F.lathe(0, unten - 0.1, 0, [[0.28, 0], [0.16, 0.43], [0.23, 0.77], [0.77, 0.82], [0.71, 0.93], [0.31, 1.07], [0.08, 1.1]], STONE, { seg: 24, bottom: true });
  kreis(16, 0.75, (x, z) => bogen(b, [x, unten + 0.78, z], [x * 0.38, 0.12, z * 0.38], unten, 0.024));
  duese(b, 0, 0, unten + 0.94, 0.88, rnd);
  return [wy, unten + 2.02];
}

// In Rom führt die Fassade den Blick auf Oceanus.
function trevi(b) {
  const { F } = b;
  const wy = 0.55;
  const z = -1.32;
  const r = 1.16;
  const y = 3.42;
  const breite = 5.94;
  becken(b, 2.94, wy, 0, 0.73, 0.34);
  F.rbox(0, 0.08, z - 0.33, breite, y + r + 0.21, 0.64, 0.05, STONE);
  // Dunkle Laibung und umlaufendes, vorspringendes Gesims
  const dunkel = mix(CITY.slate, STONE, 0.22);
  F.box(0, 0.58, z, 2 * r, y - 0.58, 0.07, dunkel);
  F.disc(0, y, z + 0.04, r, dunkel, { seg: 24 });
  b.xf([0, y, z + 0.034], [Math.PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, r, 0.11, SAND, { a0: Math.PI / 2, a1: 1.5 * Math.PI, seg: 24 });
  });
  const haut = y + r + 0.26;
  for (const k of [-1, 1]) {
    for (const px of [k * (r + 0.13), k * 2.66]) {
      F.lathe(px, wy, z + 0.11, [[0.24, 0], [0.24, 0.36], [0.15, 0.43], [0.13, haut - 0.94], [0.23, haut - 0.86], [0.23, haut - 0.74]], SAND, { seg: 14, facet: true });
    }
    F.box(2 * k, 1.47, z + 0.06, 0.73, 1.93, 0.12, dunkel);
    F.box(2 * k, 1.32, z + 0.2, 0.82, 0.16, 0.58, SAND);
    figur(b, 'grazie', 2 * k, 1.48, z + 0.24, 0, 1.51, 'stein');
    figur(b, 'pferd', 1.29 * k, 0.94, 0.26, k < 0 ? Math.PI + 0.5 : -0.5, 1.15, 'stein');
    for (let i = 0; i < 6; i++) F.ball(k * (0.32 + i * 0.4), 0.58, -0.23 + Math.sin(i) * 0.35, 0.49, STONE, { ws: 7, hs: 4, sy: 1.22 - 0.08 * i });
  }
  F.rbox(0, haut - 0.19, z - 0.12, breite + 0.16, 0.24, 1.04, 0.04, SAND, { bottom: true });
  F.rbox(0, haut + 0.05, z - 0.17, breite * 0.58, 0.49, 0.76, 0.07, STONE);
  F.ball(0, haut + 0.43, z + 0.21, 0.33, SAND, { sy: 1.24, sz: 0.51 });
  sockel(b, 0, -0.63, 1.21, 0.76);
  figureAt(b, 0, 1.21, -0.63, 0, 2.67);
  for (let i = -4; i <= 4; i++) bogen(b, [0.15 * i, 1.16, 0.09], [i * 0.1, 0.22, 1.9], wy, 0.083);
  return [wy, haut + 0.86];
}

// Fort Worth
function stufen(b) {
  const { F } = b;
  const wy = 0.39;
  becken(b, 3.46, wy);
  for (let i = 0; i < 6; i++) {
    const r = 0.91 + 0.34 * i;
    const h = wy + (i + 1) * 0.31;
    // Nach vorne offen, damit die tiefer liegende Mitte vom Wagen aus zu sehen ist.
    const a0 = Math.PI / 3;
    const da = (TAU - 2 * a0) / 8;
    const profil = [[r + 0.34, wy], [r + 0.34, h], [r, h], [r, wy]];
    F.lathe(0, 0, 0, profil, STONE, { seg: 8, a0, a1: TAU - a0, facet: true, top: false });
    for (const a of [-a0, a0]) F.poly(profil.map(([u, y]) => [u * Math.sin(a), y, u * Math.cos(a)]), SAND, { beide: true });
    for (let j = 0; j < 8; j++) {
      const a = a0 + da * (j + 0.5);
      const x = Math.sin(a);
      const z = Math.cos(a);
      const radius = r * Math.cos(da / 2);
      bogen(b, [x * radius, h + 0.03, z * radius], [-x * 0.79, 0.1, -z * 0.79], h - 0.31, 0.068);
    }
  }
  return [wy, 2.31];
}

function pretoria(b) {
  const wy = 0.59;
  becken(b, 5.56, wy);
  sockel(b, 0, 0, 1.42, 2.26);
  kreis(4, 0, (x, z, a) => b.at(0, 0, 0, a, () => {
    for (let i = 0; i < 8; i++) b.F.box(0, 0.11, 4.81 - i * 0.37, 1.15, 0.55 + i * 0.108, 0.39, STONE);
    for (const k of [-1, 1]) {
      b.F.rod([k * 0.59, 0.94, 4.89], [k * 0.59, 1.78, 2.13], 0.064, STONE);
      for (let j = 0; j <= 4; j++) b.F.cyl(k * 0.59, 0.54 + 0.209 * j, 4.89 - j * 0.69, 0.051, 0.051, 0.4, STONE);
      sockel(b, k * 1.51, 3.67, 1.03, 0.46);
      figur(b, k < 0 ? 'grazie' : 'herzog', k * 1.51, 1.03, 3.67, k * 0.35, 1.24, 'stein');
    }
  }));
  const y = schale(b, 1.39, 2.33, wy, 20, STONE, (i) => i % 5); // nicht auf die vier Treppen
  b.F.cyl(0, y - 0.18, 0, 0.42, 0.26, 1.23, STONE);
  const oben = schale(b, y + 0.94, 1.27, y, 12);
  b.F.cyl(0, oben - 0.12, 0, 0.28, 0.22, 0.41, STONE);
  figureAt(b, 0, oben + 0.29, 0, 0, 1.29);
  return [wy, oben + 1.8];
}

const BAU = {
  original: (b, pass, rnd) => ORIGINALE[pass.ort](b, pass, rnd),
  ortsmodell,
  ...PLAETZE, ...ANLAGEN, ...QUELLEN, ...WASSERSPIELE,
  ...MARKTPLAETZE, ...REISEZIELE,
  pretoria, hochstrahl, kuppel, musik, sanssouci, petersplatz, trevi, stufen,
};

export function vorbild(b, pass) {
  const r = FOUNTAIN_R[pass.kind];
  paving(b, r - 0.05);
  const anfahrt = ANFAHRT[pass.ort];
  const { dreh = 0, strahl = 1 } = anfahrt ?? {};
  let bau;
  b.strahl = strahl;
  b.at(0, 0, 0, dreh, () => (bau = BAU[pass.extra](b, pass, rng(137))));
  const [water, h, frontal] = bau;
  return {
    w: 2 * r, d: 2 * r, h, r, water, size: r > 5 ? 'gross' : r < 3 ? 'klein' : 'stadt',
    oneSided: frontal ?? ['bedriegertjes', 'wohnhof', 'kunz', 'rawa', 'trevi', 'stufen'].includes(pass.extra),
    cam: { pos: [0.24 * r, 1.25, 1.3 * r], look: [0, Math.min(2.6, h * 0.45), 0] },
    ...(anfahrt && { ankunft: { dreh } }), // (Garten davor frei: fountains.js, Maß ohne die Drehung: tools/brunnen-messen.mjs)
  };
}
