// Wie ein Mitbringsel (src/models/mitbringsel.js) aussieht, in sieben Zahlen: Dreiecke, Breite, Höhe und Tiefe (mm) und seine
// mittlere Farbe (0 … 255). Danach richtet sich, ob das Bild im Menü beim Mitleidskauf noch dazu passt:
// tools/mitbringsel-bilder.mjs zeichnet es, tools/kauftafel-test.mjs vergleicht. Läuft im Browser und unter Node.
import { Box3, Vector3 } from 'three';
import { EINKAEUFE } from '../../src/data-funde.js';
import { LADEN_SZENE } from '../../src/data-platzladen.js';
import { MARKT_SZENE } from '../../src/data-weihnachtsmarkt.js';
import { MARKT } from '../../src/game/gags.js';

/** Jedes Ding, das im Menü stehen kann, in der Reihenfolge der Einkäufe. */
export const menueDinge = () => [...new Set(EINKAEUFE.map((e) => (e.laden === MARKT ? MARKT_SZENE : LADEN_SZENE)[e.t]?.ding).filter(Boolean))];

/** Die sieben Zahlen zu g (buildMitbringsel). */
export function mass(g) {
  const box = new Box3();
  const farbe = [0, 0, 0];
  let ecken = 0;
  g.traverse((o) => {
    if (!o.geometry) return;
    const { position, color } = o.geometry.attributes;
    o.geometry.computeBoundingBox();
    box.union(o.geometry.boundingBox);
    ecken += position.count;
    for (let i = 0; i < position.count; i++) for (let k = 0; k < 3; k++) farbe[k] += color ? color.array[i * 3 + k] : 1;
  });
  const groesse = box.getSize(new Vector3());
  return [ecken / 3, ...groesse.toArray().map((x) => x * 1000), ...farbe.map((x) => (255 * x) / ecken)].map(Math.round);
}

/** Passen zwei Maße zusammen? Eins daneben ist Rundung. */
export const gleich = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= 1);
