// Die Motorhaube, wie Mini Adam sie von seinem Platz aus sieht (cockpit/cabin.js) und wie sie dort aufspringt
// (cockpit/damage-cabin.js), als Loft. Den Wagen von außen baut seit Dezember 2026 teslaForm.js. Diese Haube ist geblieben,
// weil der Blick aus dem Cockpit genau so bleiben soll, wie er ist.
import { loftPoint, curve1 } from './loft.js';
import { L } from './teslaForm.js';

export { L };

// Seitenlinie: Oberkante (Motorhaube → Gürtellinie)
const topLine = curve1([
  [0, 0.58], [0.03, 0.635], [0.08, 0.675], [0.18, 0.715], [0.45, 0.765], [0.8, 0.825], [1.2, 0.893], [1.52, 0.93],
  [2.4, 0.965], [3.3, 0.995],
]);
const bottomBase = curve1([[0, 0.36], [0.05, 0.24], [0.14, 0.19], [0.5, 0.17], [4.3, 0.18], [4.6, 0.25]]);
const halfWidth = curve1([
  [0, 0.52], [0.06, 0.71], [0.2, 0.84], [0.45, 0.895], [0.8, 0.915], [1.2, 0.925], [3.6, 0.925], [4.3, 0.9],
]);
// zwischen den Kotflügeln: in der Mitte 3,5 cm tiefer als die Kämme links und rechts
const hoodCrown = (u) => 0.035 * Math.min(1, Math.max(0, (u - 0.06) / 0.22)) * Math.min(1, Math.max(0, (1.56 - u) / 0.3));
export const BODY = { w: halfWidth, b: bottomBase, t: topLine, tw: 0.9, bw: 0.94, n: 4.6, L, crown: hoodCrown };
export const bodyPoint = (u, phi, target) => loftPoint(BODY, u, phi, target);
