// Was Mini Adam bei der Großfamilie in Gifhorn in der Hand hat (scenes/gifhorn.js): den Euro und die Guthabenkarte, mit der er
// schon in New York bezahlen wollte. Maße wie in mitbringsel-bau.js, der Ursprung liegt in der Mitte.
import { PAL } from '../world/kit/palette.js';
import { FARBEN } from './lafamila.js';
import { netze, stoff } from './mitbringsel.js';
import { Bau, F, karte } from './mitbringsel-bau.js';

/** Eine Münze zu einem Euro: silberner Kern, goldener Rand. Größer als eine echte, sonst sähe man sie in seiner Hand nicht. */
export function buildMuenze() {
  const b = new Bau();
  const [gold, silber] = [0xe2b04a, 0xd8dbe0];
  b.rolle(0.046, 0.046, 0.008, gold, { at: [0, 0, -0.004], rot: [Math.PI / 2, 0, 0], fein: 30, art: 'glanz' });
  b.rolle(0.0325, 0.0325, 0.0096, silber, { at: [0, 0, -0.0048], rot: [Math.PI / 2, 0, 0], fein: 26, art: 'glanz' });
  // (auf beiden Seiten eine Eins, nur Striche)
  for (const s of [-1, 1]) {
    b.kasten(0.0068, 0.034, 0.002, 0x7a7f88, { at: [0.002 * s, 0, 0.0052 * s], rund: 0 });
    b.kasten(0.0058, 0.0135, 0.002, 0x7a7f88, { at: [-0.0033 * s, 0.0118, 0.0052 * s], rot: [0, 0, -0.75 * s], rund: 0 });
  }
  return netze('Ein Euro', b, stoff());
}

/** Die Guthabenkarte der Großfamilie. */
export function buildGuthabenkarte() {
  const g = new Bau();
  g.kasten(0.174, 0.109, 0.006, FARBEN.creme, { rund: 0.002 });
  karte(g, 0.171, 0.026, 0.003, FARBEN.gruen, 0, 0.034);
  karte(g, 0.171, 0.007, 0.003, FARBEN.ton, 0, 0.013);
  karte(g, 0.029, 0.022, 0.003, F.gold, -0.05, -0.012);
  for (const x of [-0.055, -0.02, 0.015, 0.05]) karte(g, 0.025, 0.004, 0.003, FARBEN.gruen, x, -0.034);
  karte(g, 0.171, 0.024, -0.003, PAL.ink, 0, 0.023);
  return netze('Guthabenkarte', g, stoff());
}
