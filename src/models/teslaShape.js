// Form des Außenmodells (Tesla Model 3, stilisiert): Seitenlinie, Breite, Glaskuppel als Loft-Beschreibung.
// Eigene Datei, damit das Cockpit (Motorhaube vor der Frontscheibe) genau dieselbe Haube zeigt wie der Wagen von außen.
import { loftPoint, sideArches, curve1, withArches } from './loft.js';

export const L = 4.69;
export const ARCH_U = [0.84, 3.715];

// Seitenlinie: Oberkante (Motorhaube → Gürtellinie → Kofferraum)
export const topLine = curve1([
  [0, 0.58], [0.03, 0.635], [0.08, 0.675], [0.18, 0.715], [0.45, 0.765], [0.8, 0.825], [1.2, 0.893], [1.52, 0.93],
  [2.4, 0.965], [3.3, 0.995], [3.95, 1.03], [4.25, 1.05], [4.55, 1.055], [4.64, 1.04], [4.69, 0.95],
]);
export const bottomBase = curve1([[0, 0.36], [0.05, 0.24], [0.14, 0.19], [0.5, 0.17], [4.3, 0.18], [4.6, 0.25], [4.69, 0.42]]);
export const bottomLine = withArches(bottomBase, ARCH_U, 0.405, 0.335);
export const halfWidth = curve1([
  [0, 0.52], [0.06, 0.71], [0.2, 0.84], [0.45, 0.895], [0.8, 0.915], [1.2, 0.925], [3.6, 0.925], [4.3, 0.9], [4.6, 0.845], [4.69, 0.77],
]);
// Glaskuppel (Frontscheibe, Glasdach, Heckscheibe – beim Model 3 fast alles Glas)
export const glassTop = curve1([
  // vorn wie bisher (Frontscheibe und Wischer passen zum Cockpit), hinten ein durchgehender Bogen bis zum Kofferraum
  [1.48, 0.93], [1.7, 1.04], [2.0, 1.2], [2.25, 1.35], [2.5, 1.415], [2.8, 1.443], [3.1, 1.432], [3.4, 1.39],
  [3.7, 1.305], [3.95, 1.2], [4.12, 1.11], [4.24, 1.047],
]);
// zum Heck hin schmaler (wie beim echten Wagen): sonst steht die Glaskuppel über die Schulter hinaus
export const glassHalf = curve1([[1.48, 0.8], [1.8, 0.84], [2.3, 0.8], [2.9, 0.74], [3.5, 0.7], [4.0, 0.63], [4.24, 0.57]]);

export function uToZ(u) {
  return u - L / 2;
}

// Karosserie und Glas als Loft-Beschreibung (für Geometrie und für Punkte auf der Oberfläche)
// Motorhaube zwischen den Kotflügeln: in der Mitte 3,5 cm tiefer als die Kämme links und rechts
export const hoodCrown = (u) => 0.035 * Math.min(1, Math.max(0, (u - 0.06) / 0.22)) * Math.min(1, Math.max(0, (1.56 - u) / 0.3));
export const BODY = {
  w: halfWidth, b: bottomBase, t: topLine, tw: 0.9, bw: 0.94, n: 4.6, L, crown: hoodCrown,
  // Radläufe nur an den Seiten ausschneiden, der Unterboden bleibt geschlossen
  bx: sideArches(bottomLine, 0.48, 0.7),
};
export const GLASS_N = 3.2;
export const GLASS_TW = 0.76;
export const GLASS = { w: glassHalf, b: (u) => topLine(u) - 0.05, t: glassTop, tw: GLASS_TW, bw: 1, n: GLASS_N, L };
export const bodyPoint = (u, phi, target) => loftPoint(BODY, u, phi, target);
export const glassPoint = (u, phi, target) => loftPoint(GLASS, u, phi, target);
