// Brunnen mit Festschmuck (world/kit/brunnenpass.js fest) in den Prüfständen: Jeder Ort kommt dran, wie sein Brunnen außerhalb
// der Feste dasteht, dann jeder geschmückte Brunnen noch einmal in seiner Zeit.
import { passOf, stelleFestzeit } from '../../src/world/kit/brunnenpass.js';

/** Alle Zeiten mit Festschmuck (game/festzeit.js festzeit). */
export const FESTE = ['ostern', 'advent'];

/**
 * Die Orte aus orte, jeder mit jedem Kleid seines Brunnens. Kommt die Schleife zu einem Ort, geben passOf, allPasses und
 * folgeTexte das passende Kleid; danach hängt kein Festschmuck mehr. nur: 'fest' lässt die Brunnen ohne Schmuck weg.
 */
export function* jedesKleid(orte, nur = '') {
  try {
    for (const zeit of nur === 'fest' ? FESTE : ['', ...FESTE]) {
      stelleFestzeit(zeit);
      for (const p of zeit ? orte.filter((o) => passOf(o).fest === zeit) : orte) {
        stelleFestzeit(zeit);
        yield p;
      }
    }
  } finally {
    stelleFestzeit('');
  }
}
