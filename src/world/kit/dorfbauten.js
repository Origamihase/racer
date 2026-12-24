// Alles, was in den Dörfern am Straßenrand steht, unter seinem Namen: Häuser und Scheunen (dorfhaeuser*.js), Kirchen
// (dorfkirchen.js), Zäune, Mauern, Tore und Wahrzeichen (dorfgarten.js), jede Geometrie nur einmal gebaut. Wo was steht, sagt
// xxl/dorf.js.
import { HAEUSER } from './dorfhaeuser.js';
import { KIRCHEN } from './dorfkirchen.js';
import { GARTEN } from './dorfgarten.js';
import { hausRaten, sofort } from './dorfbau.js';

/** Name → { dach, mass: [Breite, Tiefe] in Metern, fein (auch eine Form für ganz nah), baue(b) }. */
export const BAUTEN = { ...HAEUSER, ...KIRCHEN, ...GARTEN };

const fertig = new Map();
/**
 * Einen Bau in Teilen errichten, nach jeder Form darf das Bild weiterlaufen (xxl/raten.js): Am Stück dauert einer rund
 * 15 ms und eine Gegend hat fünf bis sieben. Ist er inzwischen fertig, bleibt es bei dem.
 */
export function* bautenRaten(name) {
  if (fertig.has(name)) return;
  const geo = yield* hausRaten(BAUTEN[name].baue, BAUTEN[name].dach, BAUTEN[name].fein);
  if (!fertig.has(name)) fertig.set(name, geo);
}
/** Geometrie eines Baus für das Material dorfstoff.js mit ihren drei Formen (shapes.js formen); immer dieselbe, nie freigeben. */
export function dorfbaute(name) {
  if (!fertig.has(name)) sofort(bautenRaten(name));
  return fertig.get(name);
}
