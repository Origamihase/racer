// Was in den Vorgärten und an den Häusern der Dörfer zur Jahreszeit blüht (29.12.2026, Aufgabe 537): Bis dahin standen im Januar
// Geranien an der verschneiten Laube und Rosen im Beet. Im Frühling blühen jetzt Tulpen und Narzissen, im Herbst Astern, im
// milden Winter des Südens Alpenveilchen, in Mexiko der Weihnachtsstern. An einem kalten Ort stehen die Winterfassungen aus
// kit/dorfbauten.js, nach derselben Regel wie die Kübel der Städte (kit/winterblumen.js winterbeet). Quellen in
// plan/GEGENDEN.md, „Die Dörfer“.
//
// Der Plan eines Dorfs (dorfplan.js) bleibt das ganze Jahr derselbe. Erst beim Aufstellen kommen Fassung und Farbe dazu, ohne
// einen Wurf: Häuser, Zäune und Bäume stehen an jedem Tag am selben Platz.
import { winterform } from '../kit/dorfbauten.js';
import { GARTENFARBEN } from '../kit/palette.js';
import { stil } from '../kit/stil.js';
import { winterbeet } from '../kit/winterblumen.js';
import { KLIMA, gartenzeit, luft } from '../jahreszeit.js';
import { gegendBei } from './gegend.js';

const farben = (name) => GARTENFARBEN[name].map((hex) => stil(hex));
const BLUETE = { fruehling: farben('tulpen'), herbst: farben('astern'), winter: farben('zyklamen') };
const MEXIKO = farben('weihnachtsstern');
const AZALEEN = new Set(farben('azaleen'));
const HORTENSIEN = farben('hortensien');
const CHRISTROSE = stil(GARTENFARBEN.christrose[0]);

const gleich = (name) => name;
/** Eine Farbe aus der Reihe, fest für die Stelle los (Meter), ohne Wurf. */
const aus = (reihe, los) => reihe[Math.floor(Math.abs(los * 7.31)) % reihe.length];

/**
 * Das Gartenjahr am ort = { key, lat, lon, h } (gegend.js gegendBei) am Tag k (jahreszeit.js kalender, null: Sommer):
 * { kalt, form(name): der Bau, der jetzt dort steht, bluete(farbe, los): Farbe des Beets, das im Plan farbe hat }.
 */
export function gartenjahr(k, ort) {
  const zeit = k ? gartenzeit(k, ort.key) : null;
  if (!zeit) return { kalt: false, form: gleich, bluete: gleich };
  if (winterbeet(Math.round(luft(k, ort.lat, ort.lon, ort.h)), ort.lat, k.datum)) return { kalt: true, form: winterform, bluete: () => CHRISTROSE };
  if (zeit === 'winter' && KLIMA[ort.key] === 'mexiko') return { kalt: false, form: gleich, bluete: (farbe, los) => aus(MEXIKO, los) };
  // (Azaleen blühen im Frühling, im Sommer stehen an ihrer Stelle Hortensien)
  if (zeit === 'fruehling') return { kalt: false, form: gleich, bluete: (farbe, los) => (AZALEEN.has(farbe) ? farbe : aus(BLUETE.fruehling, los)) };
  if (zeit === 'sommer') return { kalt: false, form: gleich, bluete: (farbe, los) => (AZALEEN.has(farbe) ? aus(HORTENSIEN, los) : farbe) };
  return { kalt: false, form: gleich, bluete: (farbe, los) => aus(BLUETE[zeit], los) };
}
/** Dasselbe für die Stelle s (Meter ab dem Anfang) des Abschnitts base. */
export const gartenjahrBei = (k, base, s) => gartenjahr(k, gegendBei(base, s));
