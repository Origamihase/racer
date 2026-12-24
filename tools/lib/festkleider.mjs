// Brunnen mit Festschmuck (world/kit/brunnenpass.js fest) in den Prüfständen: Jeder Ort kommt dran, wie sein Brunnen außerhalb
// der Feste dasteht, dann jeder geschmückte Brunnen noch einmal in seiner Zeit.
import { stelleTag } from '../../src/game/festzeit.js';
import { passOf } from '../../src/world/kit/brunnenpass.js';

/** Alle Zeiten mit Festschmuck (game/festzeit.js). */
export const FESTE = ['ostern', 'advent'];
// Ostersonntag und Heiligabend
const TAGE = { ostern: new Date(2027, 2, 28, 11), advent: new Date(2026, 11, 24, 11) };

/** Einen Tag in der Festzeit zeit stellen; '' (keine): Nichts Festliches ist da. */
export const stelleFest = (zeit) => stelleTag(zeit ? TAGE[zeit].getTime() : null);

/**
 * Die Orte aus orte, jeder mit jedem Kleid seines Brunnens. Kommt die Schleife zu einem Ort, geben passOf, allPasses und
 * folgeTexte das passende Kleid; danach hängt kein Festschmuck mehr. nur: 'fest' lässt die Brunnen ohne Schmuck weg.
 */
export function* jedesKleid(orte, nur = '') {
  try {
    for (const zeit of nur === 'fest' ? FESTE : ['', ...FESTE]) {
      stelleFest(zeit);
      for (const p of zeit ? orte.filter((o) => passOf(o).fest === zeit) : orte) {
        stelleFest(zeit);
        yield p;
      }
    }
  } finally {
    stelleFest('');
  }
}
