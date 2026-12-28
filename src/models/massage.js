// Was Mini Adam nach der Wassermassage in San Francisco verliert und aus dem Gully fischt (scenes/massage.js): der Kopfhörer und
// ein zerknülltes Papier. Beides etwas größer als echt, sonst sähe man es auf dem Gitter nicht. Der Ursprung liegt in der Mitte.
import { PAL } from '../world/kit/palette.js';
import { netze, stoff } from './mitbringsel.js';
import { Bau } from './mitbringsel-bau.js';

/** Ein kleiner weißer Kopfhörer ohne Kabel: Knopf fürs Ohr, darunter ein kurzer Stiel. */
export function buildKopfhoerer() {
  const b = new Bau();
  const weiss = PAL.frame;
  b.kugel(0.017, weiss, { at: [0, 0.016, 0], art: 'glanz' });
  b.rolle(0.0105, 0.009, 0.013, PAL.birch, { at: [0, 0.018, 0.012], rot: [Math.PI / 2, 0, 0], fein: 14 });
  b.rolle(0.0068, 0.0076, 0.042, weiss, { at: [0, -0.034, 0], fein: 12, art: 'glanz' });
  b.rolle(0.0062, 0.0062, 0.003, PAL.granite, { at: [0, -0.036, 0], fein: 12 });
  return netze('Kopfhörer', b, stoff());
}

/** Zerknülltes Papier: der weiße Punkt, den der Chat im Gully gesehen hat. */
export function buildPapier() {
  const b = new Bau();
  for (const [x, y, z, r, a] of [[0, 0, 0, 0.03, 0.4], [0.014, 0.012, 0.006, 0.024, 1.3], [-0.015, 0.008, -0.005, 0.023, 2.2], [0.004, -0.014, 0.01, 0.022, 0.9], [-0.006, 0.018, 0.011, 0.018, 2.9]]) {
    b.kasten(r * 1.5, r * 1.35, r * 1.4, x > 0 ? PAL.frame : PAL.birch, { at: [x, y, z], rot: [a, a * 1.7, a * 0.6], rund: 0.002 });
  }
  return netze('Zerknülltes Papier', b, stoff());
}
