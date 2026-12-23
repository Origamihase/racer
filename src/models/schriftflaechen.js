// Flächen am Wagen für alles mit eigener Textur: die Tafeln der Transporter und Wohnmobile, Aufkleber auf der
// Heckscheibe, Folie und Anzeige der Polizei. Jede liegt als Folie (models/blech.js) auf der Fläche, zu der sie gehört,
// und folgt ihr genau. K: die Flächen des Wagens (models/karosserie.js pkwBau), Maße in m, u längs ab dem Bug.
// Was darauf steht, zeichnen models/aufschriften.js und models/vehicles.js.
import { lerp } from '../util.js';
import { Folie } from './blech.js';
import { FELDER } from './aufschriften.js';

/**
 * So weit liegen die Folien vor dem Blech (m; über den Fugen, unter Leisten und Griffen), der Aufkleber vor der
 * Heckscheibe (über den Leuten im Wagen, unter dem Wischer) und die Laufschrift (über allem).
 */
const VOR = 0.007;
const AUF_GLAS = 0.013;
const VOR_GLAS = 0.02;

/** Rechteck a0 … a1, b0 … b1 als Umriss. */
const feld = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
/** Teilfeld [x, y, w, h] eines Felds F des Blatts als Funktion (s, t) → [u, v] (s, t: 0 … 1 nach rechts und nach oben). */
const teilUv = (F, [x, y, w, h]) => (s, t) => [(x + s * w) / F.w, 1 - (y + (1 - t) * h) / F.h];

/**
 * Beide Flanken: Feld u0 … u1, y0 … y1 auf dem Grund g (a = weg(u)). Von außen lesbar: Links am Wagen läuft die Schrift
 * vom Bug zum Heck, rechts vom Heck zum Bug.
 */
function flanken(f, g, [u0, u1, y0, y1], uv, weg = (u) => u) {
  const [a0, a1] = [weg(u0), weg(u1)];
  const t = (y) => (y - y0) / (y1 - y0);
  f.auf(g, feld(a0, a1, y0, y1), (a, y) => uv((a1 - a) / (a1 - a0), t(y)), { ueber: VOR });
  f.auf(g, feld(a0, a1, y0, y1), (a, y) => uv((a - a0) / (a1 - a0), t(y)), { ueber: VOR, links: true });
}

/**
 * Feld über die Wagenmitte, halb so breit wie 2 · hw, von b0 bis b1 auf dem Grund g: hinten (wo = 1) läuft die Schrift
 * von links nach rechts, vorn (−1) andersherum. weg(x): Koordinate a zur Stelle x quer (Mitte: weg(0)).
 */
function mittig(f, g, hw, [b0, b1], uv, { wo = 1, weg = (x) => x, ueber = VOR } = {}) {
  const [m, r] = [weg(0), weg(hw)];
  const halb = (a) => ((a - m) / (r - m)) / 2;
  const t = (b) => (b - b0) / (b1 - b0);
  const e = feld(Math.min(m, r), Math.max(m, r), b0, b1);
  f.auf(g, e, (a, b) => uv(0.5 + wo * halb(a), t(b)), { ueber });
  f.auf(g, e, (a, b) => uv(0.5 - wo * halb(a), t(b)), { ueber, links: true });
}

// Lage der Tafeln am Aufbau: Seite u0 … u1, y0 … y1 (zwischen Zierstreifen und Fenstern); Heck: halbe Breite, y0 … y1
// (unter den Heckscheiben, über dem Kennzeichen, zwischen den Leuchten)
const TAFELN = {
  transporter: { seite: [2.25, 5.25, 1.32, 2.32], heck: [0.58, 0.73, 1.213] },
  wohnmobil: { seite: [2.35, 6.45, 1.81, 2.26], heck: [0.6, 1.1, 1.6] },
};

/** Tafel eines Kastenwagens (typ 'transporter' oder 'wohnmobil'): beide Seitenwände und das Heck als ein Netz. */
export function tafelNetz(K, typ) {
  const F = FELDER[typ];
  const { seite, heck: [hw, h0, h1] } = TAFELN[typ];
  const { auf, G } = K;
  const f = new Folie();
  flanken(f, auf.wand ?? auf.seite, seite, teilUv(F, F.seite));
  if (auf.rueck) mittig(f, auf.rueck, hw, [h0, h1], teilUv(F, F.heck));
  else mittig(f, auf.haut, hw, [h0, h1], teilUv(F, F.heck), { weg: (x) => G.hinten(x) });
  return f.fertig();
}

const ganz = (s, t) => [s, t];
/** Aufkleber auf der Heckscheibe: Breite und Höhe entlang der Scheibe (m). */
export const KLEBER_MASS = { b: 0.84, h: 0.236 };
/** Aufkleber auf der Heckscheibe eines Pkw, etwas über ihrer Mitte: Er folgt ihrer Wölbung. */
export function aufkleberNetz(K) {
  const { b, h } = KLEBER_MASS;
  const [v0, v1] = K.p.heckscheibe ?? [0.03, 0.97];
  const mitte = lerp(v0, v1, 0.56) * K.langH;
  return aufGlas(K, b / 2, mitte, h, AUF_GLAS);
}

function aufGlas(K, hw, mitte, h, ueber) {
  const f = new Folie();
  mittig(f, K.auf.heck, hw, [mitte - h / 2, mitte + h / 2], ganz, { ueber });
  return f.fertig();
}

/** Laufschrift der Polizei: unten in der Heckscheibe, dicht auf dem Glas. */
export const anzeigeNetz = (K) => aufGlas(K, 0.45, 0.42 * K.langH, 0.17, VOR_GLAS);

/**
 * Schriftzug der Polizei: auf beiden Flanken über die Türen (Feld seite des Blatts) und auf der Motorhaube, von vorn zu
 * lesen (Feld haube); Felder in Anteilen [x, y, w, h].
 */
export function polizeiNetz(K, { seite, haube }) {
  const eins = { w: 1, h: 1 };
  const f = new Folie();
  flanken(f, K.auf.haut, [1.5, 3.2, 0.46, 0.79], teilUv(eins, seite), (u) => K.G.seite(u));
  mittig(f, K.auf.haube, 0.56, [0.6, 0.94], teilUv(eins, haube), { wo: -1 });
  return f.fertig();
}
