// Licht der Welt: die Sonne (Stärke, Farbe) und das Licht des Himmels (Stärke, Farbe von oben, Farbe von unten),
// je nach Bewölkung. Reine Rechnung ohne three.js, damit ein Prüfstand sie festhalten kann (tools/licht-test.mjs).
// Farben als lineare Werte (so rechnet der Renderer), nicht als sRGB wie in einer Hex-Farbe.
import { lerp } from '../util.js';

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Hex-Farbe (sRGB) als lineare Werte. */
export const linear = (hex) => [lin(((hex >> 16) & 255) / 255), lin(((hex >> 8) & 255) / 255), lin((hex & 255) / 255)];

// Schönes Wetter: eine kräftige, warme Sonne und weniger, blaueres Himmelslicht. Auf einer besonnten Wiese kommt
// zusammen so viel Licht an wie mit dem früheren Licht (SOFT: Sonne 3,05 und Himmel 2,05, dort war der Schatten
// halb so hell wie die Sonne). Jetzt ist er ein Viertel so hell und bläulich: Schatten und Schattenseiten werden
// deutlich, ohne dass das Bild dunkler wird.
// Licht von unten (Boden der Hemisphäre): Das frühere Licht und der Regen behalten das olivgrüne #c3cf9c (OKLab L 0,83,
// C 0,069, Farbton 119°). Bei schönem Wetter wirft der besonnte Boden aus Wiese und Pflaster warmes Licht zurück
// (Stylized 3D, Paket P5): Farbton 100° bei derselben Helligkeit und Buntheit. So bekommen Schattenseiten, Unterseiten
// und Kronen warmes statt olivgrünes Streulicht, ohne heller oder dunkler zu werden; die Schatten bleiben, wie sie sind.
const GROUND = linear(0xc3cf9c);
const GROUND_FAIR = linear(0xd3cb97);
export const LIGHT = {
  // Die warme, direkte Sonne der Miniaturwelt. Linear darf Rot über 1 liegen, die Leuchtdichte bleibt erhalten.
  fair: { sun: 4.88, sunColor: [1.16, 0.78, 0.43], hemi: 1.435, sky: linear(0xa8c4ff), ground: GROUND_FAIR },
  // das frühere, weiche Schönwetterlicht: Von ihm aus blendet das Wetter wie eh und je zum Regen
  soft: { sun: 3.05, sunColor: linear(0xfff0d9), hemi: 2.05, sky: [0.69, 0.79, 1.0], ground: GROUND },
  rain: { sun: 0.36, sunColor: linear(0xfff0d9), hemi: 1.6, sky: [0.6, 0.66, 0.74], ground: GROUND },
};
// Ab dieser Bewölkung ist vom kräftigen Schönwetterlicht nichts mehr übrig: Ein Schauer (Bewölkung 0,57 bis 0,95)
// sieht damit genau so aus wie vor dem neuen Licht.
export const FAIR_END = 0.5;

const KEYS = ['sunColor', 'sky', 'ground'];
/** Das Licht bei Bewölkung o (0 schön … 1 Regen), in out geschrieben (Form wie LIGHT.fair). */
export function worldLight(o, out = { sun: 0, sunColor: [0, 0, 0], hemi: 0, sky: [0, 0, 0], ground: [0, 0, 0] }) {
  const { fair, soft, rain } = LIGHT;
  const w = Math.max(0, 1 - o / FAIR_END); // Anteil des kräftigen Lichts
  const mix = (a, b, c) => lerp(b, c, o) + (a - b) * w;
  out.sun = mix(fair.sun, soft.sun, rain.sun);
  out.hemi = mix(fair.hemi, soft.hemi, rain.hemi);
  for (const key of KEYS) for (let i = 0; i < 3; i++) out[key][i] = mix(fair[key][i], soft[key][i], rain[key][i]);
  return out;
}
