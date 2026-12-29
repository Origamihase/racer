// Brunnen mit eigener Architektur, Figurengruppen und Wasserbildern. Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, SURF, figureAt } from './brunnen-formen.js';
import { PATINA } from './brunnen-familie2.js';
import { kreis, becken, bogen, duese } from './brunnen-bauteile.js';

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

function jubilee(b, pass, rnd) {
  const wy = 0.32;
  becken(b, 5.98, wy, 0, 0.68);
  for (let j = -10; j <= 10; j++) bogen(b, [0.23 * j, wy + 0.09, 0.67], [0.21 * j, 6.68 - Math.abs(j) * 0.24, 0.31], wy, 0.057);
  for (let j = -3; j <= 3; j++) duese(b, j * 0.92, -0.66, wy, 5.18 - Math.abs(j) * 0.79, rnd, 0.088);
  return [wy, 5.71];
}

function bergen(b, pass, rnd) {
  const wy = 0.32;
  becken(b, 3.57, wy, 8);
  kreis(20, 1.92, (x, z, a, i) => duese(b, x, z, wy, i % 2 ? 1.82 : 1.02, rnd));
  kreis(36, 2.43, (x, z) => b.F.cyl(x, wy - 0.13, z, 0.081, 0.081, 0.18, PAL.frame));
  duese(b, 0, 0, wy, 4.36, rnd, 0.105);
  return [wy, 4.89];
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

export const ANLAGEN = { doerfchen, hofplein, rawa, bergen, jubilee };
