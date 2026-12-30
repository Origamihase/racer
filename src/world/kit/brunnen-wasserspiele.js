// Vom Düsenfeld bis zur Kaskade. Die Bauhöhe ist fürs Diorama verkleinert.
import { PAL } from './citycore.js';
import { IRON, SURF, figureAt, fountainJet, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, bogenduese, duese, sockel } from './brunnen-bauteile.js';
import { hausAmBrunnen } from './brunnen-quellen.js';

function bedriegertjes(b, pass, rnd) {
  // Haarlemmerplein, Amsterdam. Die Höhen bilden eine Momentaufnahme der Welle.
  for (const j of [-1, 0, 1]) {
    const z = j * 1.45;
    b.F.box(0, 0.091, z, 7.24, 0.032, 0.42, PAL.steel);
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.51;
      b.F.cyl(x, 0.123, z, 0.11, 0.11, 0.018, IRON);
      b.W.pool(x, 0.145, z, 0.084, SURF, { seg: 10 });
      fountainJet(b, x, 0.15, z, 1.63 + 1.18 * Math.sin(i * 0.6 - j * 0.71), 0.14, rnd, { r: 0.046, drops: b.lod ? 1 : 7, spread: 0.09 });
    }
  }
  return [0.145, 3.08];
}

function kanalrohr(b) {
  const wy = 0.36;
  becken(b, 2.53, wy, 0, 0.73);
  for (const [x, z, h] of [[0, -0.52, 1.46], [-1.31, 0.21, 1.07], [1.23, 0.31, 0.81], [0.11, 0.98, 0.64]]) {
    figureAt(b, x, 0.09, z, 0, h);
    b.W.pool(x, h + 0.024, z, 0.49 * h, SURF);
    bogen(b, [x, h + 0.108, z + 0.58 * h], [0, 0.08, 0.46], wy);
  }
  return [wy, 1.67];
}

// Kapstadt
function adderley(b, pass, rnd) {
  const wy = 0.39;
  becken(b, 2.67, wy);
  kreis(6, 3.05, (x, z, a) => figureAt(b, x, 0.09, z, a, 2.09), Math.PI / 6);
  duese(b, 0, 0, wy, 4.11, rnd, 0.097);
  kreis(14, 0.53, (x, z) => bogenduese(b, x, z, wy, [x * 3.43, 3.69, z * 3.43]));
  return [wy, 4.81];
}

// Uelzen
function wohnhof(b) {
  const wy = 0.39;
  // Ein Halbkreis: Zwei Häuser mehr an den Enden, und der ankommende Wagen sah nur ihre Rückwände
  kreis(14, 3.14, (x, z, a, i) => {
    if (i >= 4 && i <= 10) hausAmBrunnen(b, x, z, a + Math.PI, 1.31);
  });
  becken(b, 1.79, wy, 8);
  sockel(b, 0, 0, 1.18, 0.48);
  figureAt(b, 0, 1.18, 0, 0, 0.79);
  kreis(4, 0, (x, z, a) => spout(b, a, 0.31, 0.97, wy, { len: 0.19, v: 1.32 }));
  return [wy, 2.29];
}

export const WASSERSPIELE = { bedriegertjes, kanalrohr, adderley, wohnhof };
