// Alles, was in den Dörfern am Straßenrand steht, unter seinem Namen: Häuser und Scheunen (dorfhaeuser*.js), Kirchen
// (dorfkirchen.js), Zäune, Mauern, Tore und Wahrzeichen (dorfgarten.js), jede Geometrie nur einmal gebaut. Wo was steht, sagt
// xxl/dorf.js.
import * as THREE from 'three';
import { CURVE_STEIF } from '../../curve.js';
import { HAEUSER } from './dorfhaeuser.js';
import { KIRCHEN } from './dorfkirchen.js';
import { GARTEN } from './dorfgarten.js';
import { hausRaten, sofort } from './dorfbau.js';

/** Name → { dach, mass: [Breite, Tiefe] in Metern, fein (auch eine Form für ganz nah), baue(b) }. */
export const BAUTEN = { ...HAEUSER, ...KIRCHEN, ...GARTEN };

/**
 * Häuser und Kirchen biegen sich nicht mit der Straße (curve.js CURVE_STEIF), sonst steckten in einer Kurve ihre Fenster in
 * der Wand. Zäune, Hecken und Mauern schon: Dort schließt ein Stück ans nächste an. userData.steif: so weit reicht der Bau
 * waagrecht um seinen Fuß, für die Hüllen der Reihen (rowcull.js).
 */
function steif(geo) {
  const P = geo.attributes.position;
  let weit = 0;
  for (let i = 0; i < P.count; i++) weit = Math.max(weit, Math.hypot(P.getX(i), P.getZ(i)));
  geo.setAttribute('cwSteifA', new THREE.BufferAttribute(new Float32Array(P.count).fill(CURVE_STEIF), 1));
  geo.userData.steif = weit;
  return geo;
}

const fertig = new Map();
/**
 * Einen Bau in Teilen errichten, nach jeder Form darf das Bild weiterlaufen (xxl/raten.js): Am Stück dauert einer rund
 * 15 ms und eine Gegend hat fünf bis sieben. Ist er inzwischen fertig, bleibt es bei dem.
 */
export function* bautenRaten(name) {
  if (fertig.has(name)) return;
  const geo = yield* hausRaten(BAUTEN[name].baue, BAUTEN[name].dach, BAUTEN[name].fein);
  if (!fertig.has(name)) fertig.set(name, GARTEN[name] ? geo : steif(geo));
}
/** Steht der Bau name schon? */
export const gebaut = (name) => fertig.has(name);
/** Geometrie eines Baus für das Material dorfstoff.js mit ihren drei Formen (shapes.js formen); immer dieselbe, nie freigeben. */
export function dorfbaute(name) {
  if (!fertig.has(name)) sofort(bautenRaten(name));
  return fertig.get(name);
}
