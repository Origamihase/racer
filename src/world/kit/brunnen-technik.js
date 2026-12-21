// Geschlossene Wasseranlagen. Kein freier Strahl, keine offene Wasserfläche.
// Das Manometer zeigt zum Betrachter, der Flansch sitzt auf dem Standrohr.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, figureAt } from './brunnen-formen.js';
import { kreis } from './brunnen-bauteile.js';

const { steel, red } = PAL;
const blau = PAL.signBlue;
const gruen = PAL.patina;
const seiten = [-1, 1];

function flansch(b, x, y, z, r) {
  const { F } = b;
  F.cyl(x, y, z, r, r, 0.108, IRON);
  kreis(8, r * 0.81, (dx, dz) => F.cyl(x + dx, y + 0.102, z + dz, 0.033, 0.033, 0.047, steel, { seg: 6 }));
}
function ventil(b, x, y, z, farbe) {
  const { F } = b;
  F.cyl(x, y - 0.29, z, 0.061, 0.061, 0.31, steel);
  F.torus(x, y, z, 0.24, 0.033, farbe);
  kreis(4, 0.23, (dx, dz) => F.rod([x, y, z], [x + dx, y, z + dz], 0.027, farbe));
}

function fassung(b) {
  const { F } = b;
  F.cyl(0, 0.11, 0, 1.49, 1.49, 0.34, STONE, { seg: 12, facet: true });
  F.cyl(0, 0.45, 0, 1.29, 1.29, 0.097, CITY.slateDark);
  for (const k of seiten) {
    const x = k * 0.74;
    F.cyl(x, 0.51, 0, 0.181, 0.181, 1.22, gruen);
    flansch(b, x, 0.57, 0, 0.36);
    flansch(b, x, 1.09, 0, 0.311);
    F.ball(x, 1.71, 0, 0.182, gruen);
    F.rod([x, 1.71, 0], [0, 1.71, 0], 0.181, gruen);
  }
  F.rod([0, 1.71, 0], [0, 1.71, 0.31], 0.15, steel);
  figureAt(b, 0, 1.37, 0.31, 0, 0.68);
  ventil(b, 0.69, 2.12, 0, red);
  return [0, 2.16, true];
}

function dublette(b) {
  const { F } = b;
  // Getrennte Bohrköpfe, mit den Leitungen zur Anlage hinter den beiden Schächten.
  F.rbox(0, 0.1, 0, 3.34, 0.17, 1.86, 0.043, PAL.cobble);
  F.rbox(0, 0.29, -0.75, 2.69, 0.97, 0.27, 0.073, 0xd5dfe6);
  for (let j = 0; j < 5; j++) F.box(0, 0.42 + j * 0.17, -0.593, 2.38, 0.091, 0.081, CITY.slateDark);
  for (const k of seiten) {
    const x = k * 0.88;
    const c = k < 0 ? CITY.falu : blau;
    F.cyl(x, 0.27, 0.23, 0.53, 0.53, 0.28, steel);
    flansch(b, x, 0.55, 0.23, 0.52);
    F.cyl(x, 0.65, 0.23, 0.203, 0.203, 1.09, c);
    for (const y of [0.83, 1.41, 1.72]) flansch(b, x, y, 0.23, 0.33);
    F.rod([x, 1.23, -0.8], [x, 1.23, 0.23], 0.147, c);
    F.rod([x, 1.23, 0.23], [x * 0.48, 1.23, 0.23], 0.106, c);
    figureAt(b, x * 0.49, 1.05, 0.32, 0, 0.36);
    ventil(b, x, 2.03, 0.23, c);
  }
  return [0, 2.08, true];
}

function trinity(b) {
  const { F } = b;
  F.rbox(0, 0.09, 0, 2.74, 0.19, 1.67, 0.033, PAL.curb);
  F.lathe(-0.49, 0, -0.15, [[0.38, 0.28], [0.38, 0.49], [0.57, 0.61], [0.63, 0.82], [0.63, 2.01], [0.54, 2.23], [0.33, 2.36], [0.06, 2.39]], blau);
  F.torus(-0.49, 1.44, -0.15, 0.636, 0.031, PAL.marine);
  F.cyl(-0.49, 2.35, -0.15, 0.066, 0.066, 0.14, steel);
  F.cyl(0.82, 0.28, 0.21, 0.17, 0.17, 0.96, steel);
  flansch(b, 0.82, 0.39, 0.21, 0.32);
  flansch(b, 0.82, 1.18, 0.21, 0.28);
  F.rod([-0.51, 0.84, 0.21], [0.82, 0.84, 0.21], 0.084, steel);
  F.cyl(0.82, 1.28, 0.21, 0.051, 0.051, 0.32, IRON);
  figureAt(b, 0.82, 1.48, 0.21, 0, 0.47);
  ventil(b, 0.38, 1.15, 0.21, red);
  return [0, 2.51, true];
}

function warder(b) {
  const { F } = b;
  figureAt(b, 0, 0.08, 0, 0, 1.11);
  F.cyl(0, 1.16, 0, 0.69, 0.69, 0.121, steel);
  flansch(b, 0, 1.28, 0, 0.331);
  F.cyl(0, 1.38, 0, 0.214, 0.214, 0.84, red);
  F.cyl(0, 2.17, 0, 0.29, 0.07, 0.17, red);
  F.cyl(0, 2.32, 0, 0.08, 0.08, 0.095, steel, { seg: 4 });
  F.rod([0, 1.86, 0], [0, 1.86, 0.33], 0.15, red);
  F.rod([0, 1.86, 0.3], [0, 1.86, 0.41], 0.18, steel, { caps: true });
  for (const k of seiten) {
    F.cyl(k * 1.04, 0.1, 0.18, 0.109, 0.109, 1.17, CITY.ivory);
    for (const y of [0.52, 0.96]) F.cyl(k * 1.04, y, 0.18, 0.112, 0.112, 0.21, red);
  }
  return [0, 2.42, true];
}

function prora(b) {
  const { F } = b;
  F.cyl(0, 0.09, 0, 1.67, 1.55, 0.31, PAL.granite);
  figureAt(b, 0, 0.39, 0, 0, 0.23);
  kreis(17, 1.57, (x, z, a, i) => {
    F.ball(x, 0.245, z, 0.288, CITY.leaf, { sy: 0.55, ws: 7, hs: 4, k: 0.82 + 0.13 * (i % 3) });
    if (z > 0.45) return;
    for (let j = -2; j <= 2; j++) {
      const h = 0.68 + 0.17 * Math.cos(i * 5 + j);
      F.rod([x, 0.29, z], [x + 0.14 * j, h, z + 0.129 * j], 0.047, j % 2 ? CITY.wood : 0x799142, { r1: 0.003, seg: 4 });
    }
  });
  return [0, 0.85, true];
}

export const TECHNIK = { fassung, dublette, trinity, warder, prora };
