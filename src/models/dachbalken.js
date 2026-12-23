// Blau- oder Gelblicht auf dem Dach: ein flacher Balken quer über dem Wagen. Sockel, Füße und das helle Mittelstück
// gehören zum Netz des Wagens (Farben der Palette), die beiden Lichthauben sind eigene Netze, die abwechselnd leuchten.
import { Netz, rundkasten } from './blech.js';

/** Balken: halbe Länge quer, Höhe des Sockels und der Haube, halbe Tiefe längs, so breit ist das Mittelstück (halb). */
const MASS = { b: 0.58, sockel: 0.035, haube: 0.095, tief: 0.12, mitte: 0.13 };

/** Ort auf dem Dach: über den Vordersitzen; Unterkante so hoch, dass der Balken auch über der Wölbung frei steht. */
function ort(K) {
  const u = K.p.ws + (K.p.rear === 'box' ? 0.5 : 0.62);
  return { z: K.z(u), y: K.dach.f(0, u)[1] + 0.018, fuss: (x) => K.dach.f(x, u)[1] };
}

/** Sockel, Füße und Mittelstück ins Netz n des Wagens. */
export function balkenSockel(n, K, stufe) {
  const { b, sockel, haube, tief, mitte } = MASS;
  const { y, z, fuss } = ort(K);
  const rund = stufe === 0 ? 2 : 1;
  rundkasten(n, [0, b - 0.01], [y, y + sockel], [z - tief, z + tief], 0.015, 'rahmen', { rund: 1 });
  rundkasten(n, [0, mitte], [y + sockel, y + sockel + haube - 0.008], [z - tief + 0.012, z + tief - 0.012], 0.03, 'felge', { rund });
  if (stufe > 0) return;
  const x = 0.47;
  rundkasten(n, [x - 0.03, x + 0.03], [fuss(x) - 0.01, y + 0.01], [z - 0.05, z + 0.05], 0.008, 'rahmen');
}

/** Lichthaube auf der Seite s (1 rechts, −1 links): Geometrie für das leuchtende Material. */
export function balkenLicht(K, s) {
  const { b, sockel, haube, tief, mitte } = MASS;
  const { y, z } = ort(K);
  const n = new Netz();
  rundkasten(n, [mitte + 0.004, b], [y + sockel, y + sockel + haube], [z - tief + 0.006, z + tief - 0.006], 0.035, 'blinker', { rund: 2 });
  return n.einzeln(s);
}
