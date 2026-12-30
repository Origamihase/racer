// Kleine Brunnen, historische Wasserstellen und Trinkhallen. Belege in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, figur } from './brunnen-bauteile.js';

// Der Rand ist auch innen geschlossen. Wasser und Boden enden vor den Wänden.
// hoch: Höhe der Wände (VOLL: Das Wasser steht drei Zentimeter unter dem Rand, so sieht man es vom Wagen).
export const VOLL = 0.24;
export function trog(b, x, z, w, d, y, farbe = STONE, hoch = 0.32) {
  const F = b.F;
  // (genau bis unter die Wände: Überlappten sie sich, flimmerte außen rundum ein Streifen, Audit 11 R58-B5)
  F.rbox(x, 0.09, z, w, y - 0.3, d, 0.043, farbe);
  for (const k of [-1, 1]) {
    F.rbox(x, y - 0.21, z + k * (d - 0.17) / 2, w, hoch, 0.17, 0.046, farbe);
    F.rbox(x + k * (w - 0.17) / 2, y - 0.21, z, 0.17, hoch, d - 0.28, 0.044, farbe);
  }
  b.W.poolRect(x, y, z, w - 0.26, d - 0.26, SURF);
}

/**
 * Überlauf eines vollen Trogs: Vorn läuft das Wasser über den Rand und als dünne Haut an der Wand herab in einen Rost.
 * (x, z) Mitte der Vorderkante, y Höhe des Rands, w Breite. Aus dem Wagen sieht man den Wasserspiegel selbst kaum (19 m
 * weit und nur 1,4 m hoch), diese Haut schon.
 */
export function ueberlauf(b, x, y, z, w, unten = 0.13) {
  const h = y - unten;
  b.xf([x, unten + h / 2, z + 0.025], [Math.PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, w, h, SURF, { c: [0, -h], rings: 0.9, offen: true }));
  if (unten < 0.2) b.F.box(x, 0.09, z + 0.12, w + 0.12, 0.04, 0.24, IRON);
}

/** Auslauf vorn an einem Schacht: ein Rohr in der Höhe y und darunter ein kleiner Trog. (x, z): die Wand des Schachts. */
export function auslauf(b, x, y, z, { w = 1.15, d = 0.78, wy = 0.42, farbe = STONE, len = 0.26 } = {}) {
  trog(b, x, z + d / 2 + 0.03, w, d, wy, farbe, VOLL);
  ueberlauf(b, x, wy + 0.03, z + d + 0.03, w * 0.62);
  b.at(x, 0, z, 0, () => spout(b, 0, 0, y, wy, { len, v: 0.55, r: 0.068, pipe: 0.072 }));
}

function pumpe(b, pass) {
  const F = b.F;
  const linden = pass.extra === 'linden';
  const rhein = pass.extra === 'rhein';
  const wy = rhein ? 0.68 : 0.52;
  if (linden) for (const k of [-1, 1]) figur(b, 'esche', k * 2.41, 0.09, -0.56, 1.1 * k, 2.7, 'bunt');
  if (rhein) b.at(0, 0, 0.37, 0, () => becken(b, 1.15, wy, 10, 0.81));
  else trog(b, 0, 0.32, linden ? 1.99 : 1.35, 1.59, wy, IRON);
  const h = rhein ? 2.48 : linden ? 1.89 : 2.21;
  F.lathe(0, 0, -0.67, [[0.38, 0.09], [0.38, 0.32], [0.21, 0.43], [0.183, h - 0.22], [0.27, h - 0.18], [0.26, h], [0.11, h + 0.12]], IRON, { seg: rhein ? 8 : 16 });
  F.ball(0, h + 0.16, -0.67, 0.12, rhein ? CITY.gold : PAL.steel);
  figureAt(b, 0.12, h - 1.41, -0.67, 0, 1.28);
  b.at(0, 0, -0.67, 0, () => spout(b, 0, 0.17, h - 0.77, wy, { len: 0.53, v: 1.11, pipe: 0.072, tip: false }));
  return [wy, h + 0.33];
}

// Eltville: ein runder Schacht unter einem eisernen Bügel.
function kirchgasse(b) {
  const F = b.F;
  const r = 1.23;
  const h = 0.72;
  F.lathe(0, 0, 0, [[r, 0.09], [r, h], [r + 0.055, h], [r + 0.055, h + 0.14], [r - 0.27, h + 0.14], [r - 0.27, 0.14]], STONE, { seg: 32 });
  b.W.pool(0, 0.19, 0, r - 0.26, SURF, { seg: 32 });
  for (let i = 0; i < 20; i++) {
    const punkt = (a) => [1.11 * Math.cos(a), h + 0.11 + 1.81 * Math.sin(a), 0];
    F.rod(punkt(i * Math.PI / 20), punkt((i + 1) * Math.PI / 20), 0.048, IRON);
  }
  F.cyl(0, h + 0.33, 0, 0.02, 0.02, 2.61 - h - 0.33, CITY.wood);
  figureAt(b, 0, h - 0.23, 0, 0.19, 0.59);
  return [0.19, 2.81];
}

export function hausAmBrunnen(b, x, z, a, s) {
  b.xf([x, 0.09, z], [0, a, 0], s, () => {
    b.F.box(0, 0, 0, 0.91, 1.14, 0.66, PAL.birch);
    b.F.frust(0, 1.11, 0, 1.04, 0.84, 0.033, 0.81, 0.42, PAL.red, { bottom: true });
    b.F.box(0, 0, 0.34, 0.19, 0.48, 0.02, CITY.woodDark);
    for (const k of [-1, 1]) for (const y of [0.26, 0.72]) b.F.box(k * 0.26, y, 0.34, 0.164, 0.23, 0.03, CITY.slate);
  });
}

export const QUELLEN = { rhein: pumpe, linden: pumpe, kirchgasse };
