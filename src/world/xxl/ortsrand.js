// Was über das Ende eines Orts hinausragt: Die Burg auf ihrem Berg, die Zeche und das Riesenrad stehen links hinter der
// Häuserzeile, 140 m hinter dem Brunnenplatz oder mehr (kit/layout.js planTown). Der Ort endet 200 m hinter dem Platz, ein Burgberg
// ist 200 m breit: Hinter Rüdesheim ragt er 145 m weit in die Landstraße, und im Dorf dahinter standen Häuser mitten im Berg
// (Prüfstand vom 24.12.2026). Rein rechnerisch, ohne den Ort zu planen; tools/dorf-test.mjs vergleicht es mit den Plänen.
import { places } from '../../map/graph.js';
import { LANDMARK_DIMS } from '../kit/landmark-dims.js';
import { landmarkFor } from '../kit/landmarks.js';
import { squareOf, startPlatz } from './plan.js';

/** So weit neben der Straße (d) beginnen Wahrzeichen frühestens: Davor ist Platz für die Häuser der ersten Reihe. */
export const WAHRZEICHEN_AB = 29;
/** Türme und Skylines, die höher sind, stehen noch 60 m weiter hinten: Dort stehen keine Dörfer mehr. */
const HOCH = 150;

/** So weit (m) ragt links ein Wahrzeichen über das Ende der Ortsdurchfahrt ort (Abschnitt, plan.js) hinaus; sonst 0. */
export function ueberhang(ort) {
  if (ort?.kind !== 'stadt' || !(ort.place >= 0)) return 0;
  const len = ort.s1 - ort.s0;
  const platz = squareOf(ort);
  const mitte = Math.round(platz ? platz.s - ort.s0 : ort.start ? startPlatz(ort.place) - ort.s0 : len * 0.6);
  // (die erste Reihe, wie sie der Ortsplan stellt: eins hinter dem anderen, bis der Ort zu Ende ist; der Rest steht dahinter)
  let [s, weit] = [mitte + 140, 0];
  for (const { name, slot } of landmarkFor(places[ort.place])) {
    if (slot !== 'skyline') continue;
    if (s > mitte + 140 && s > len - 40) break;
    const { w, h } = LANDMARK_DIMS[name];
    if (h <= HOCH) weit = Math.max(weit, Math.round(s + w / 2) + w / 2 - len);
    s += w + 70;
  }
  return weit;
}
