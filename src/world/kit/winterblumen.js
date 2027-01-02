// Pflanzungen am Straßenrand und an den Häusern. Für den kalten Ort entsteht ein eigener Baustein.
// Blattform, Lage und Größe stammen aus der Sommerfassung, ohne zusätzliche Würfe.

import { heute } from '../../game/festzeit.js';
import { jahreszeit } from '../jahreszeit.js';
import { PAL } from './palette.js';

// Auch im kalten Frühjahr und Herbst. Auf der Südhalbkugel ist im Januar Sommer.
// Die Überführungen bringen ihren eigenen Kalender mit.
export const beetzeit = (lat, datum = heute()) => datum != null && jahreszeit(datum, lat) !== 'sommer';
// In den Wintermonaten selbst blüht nördlich von 45° auch bei 8 °C keine Geranie im Freien, etwa in Dublin.
const winterruhe = (lat, datum = heute()) => Math.abs(lat) >= 45 && jahreszeit(datum, lat) === 'winter';
export const winterbeet = (grad, lat, datum) => beetzeit(lat, datum) && (grad <= 5 || winterruhe(lat, datum));

const CHRISTROSE = 0xfffcf1;
const BEERE = 0xc32232;

/** Im Winter sitzen zwischen den weißen Christrosen kleinere rote Beeren. Aus der Ferne nur die hellen Blüten. */
export function pflanze(teil, p, n, r, col, dreh, i, stufe) {
  const b = teil.bau;
  b.bepflanzt = true;
  if (!b.winter) return teil.bluete(p, n, r, col, dreh, stufe);
  if (i === 0 || i % 2 === 1) return teil.bluete(p, n, r * 0.88, CHRISTROSE, dreh, stufe);
  if (b.lod) return;
  const [x, y, z] = p;
  teil.ball(x, stufe === 1 ? y - 0.06 : y, z, r * 0.43, BEERE, stufe === 1 ? { ws: 4, hs: 2 } : { ws: 5, hs: 3 });
}

/** Blüten, die ein Wahrzeichen selbst als Kugeln setzt. In einem Kasten stecken im Winter Tannenzweige, dazwischen Christrosen (i zählt durch). */
export function kastenton(b, farbe, i) {
  b.bepflanzt = true;
  return !b.winter ? farbe : i % 3 === 1 ? CHRISTROSE : PAL.fir;
}
/** Ein Rosenstock oder ein Zierstrauch blüht im Winter gar nicht. */
export function blueht(b) {
  b.bepflanzt = true;
  return !b.winter;
}
