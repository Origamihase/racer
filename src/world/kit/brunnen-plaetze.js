// Brunnenstöcke mit Figur in einem Becken. Maße der Plätze in ortsprofil.js, Quellen in plan/BRUNNEN.md.
import { CITY } from './citycore.js';
import { SAND, IRON, mask, figureAt, spout } from './brunnen-formen.js';
import { PATINA } from './brunnen-familie2.js';
import { kreis, becken, sockel } from './brunnen-bauteile.js';

// Callenberg: Zwei Tafeln stehen schräg vor dem Becken.
function kunz(b) {
  const { F } = b;
  const [r, wy, h, fuss] = [2.12, 0.43, 1.39, 0.71];
  becken(b, r, wy, 8);
  sockel(b, 0, 0, h, fuss, 8);
  for (const k of [-1, 1]) b.at(k * 2.45, 0.09, 0.29, -k * 0.35, () => {
    F.cyl(0, 0, 0, 0.059, 0.059, 1.12, IRON);
    F.box(0, 0.96, 0, 0.89, 0.66, 0.076, IRON);
    for (let i = 0; i < 5; i++) F.box(-0.02, 1.06 + i * 0.11, 0.043, i === 4 ? 0.39 : 0.68, 0.028, 0.012, SAND);
  });
  kreis(2, 0, (x, z, a) => spout(b, a, fuss * 0.68, Math.min(wy + 0.65, h - 0.21), wy, { len: 0.38, v: r * 0.74, col: IRON }));
  figureAt(b, 0, h, 0, 0, 2.06);
  return [wy, h + 2.06 * 1.37];
}

// Regensburg: ein Gitter mit vergoldeten Kugeln rings um das Becken, vier Masken speien.
function gitter(b) {
  const { F } = b;
  const [r, wy, h, fuss] = [2.68, 0.64, 2.71, 0.52];
  becken(b, r, wy, 8);
  sockel(b, 0, 0, h, fuss, 4);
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
  kreis(4, 0, (x, z, a) => {
    const y = Math.min(wy + 0.65, h - 0.21);
    b.at(0, y, 0, a, () => mask(b, 0, 0, fuss * 0.49, 1.09, PATINA));
    spout(b, a, fuss * 0.49, y, wy, { len: 0.38, v: r * 0.74, col: PATINA });
  });
  figureAt(b, 0, h, 0, 0, 1.65);
  return [wy, h + 1.65 * 1.37];
}

export const PLAETZE = { kunz, gitter };
