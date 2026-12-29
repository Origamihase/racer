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
 * Was Blumen trägt und deshalb an einem kalten Ort anders aussieht (winterblumen.js winterbeet): die Häuser mit Geranien an Laube
 * und Balkon und das Beet. Ihre Winterfassung ist ein eigener Bau mit dem Namen winterform(name), im Grundriss derselbe.
 * tools/gartenjahr-test.mjs prüft, dass hier keiner fehlt.
 */
export const BLUMENBAUTEN = ['chaumiere', 'gorskihaus', 'fachwerkgiebel', 'moselhaus', 'waldlerhaus', 'einfirsthof', 'allgaeuer', 'schwarzwaldhof', 'bernerhaus', 'beet'];
const WINTERFORM = new Map(BLUMENBAUTEN.map((n) => [n, `${n}Winter`]));
const SOMMERFORM = new Map(BLUMENBAUTEN.map((n) => [`${n}Winter`, n]));
export const winterform = (name) => WINTERFORM.get(name) ?? name;
/** Die Namen aller Bauten, auch der Winterfassungen. */
export const BAUNAMEN = [...Object.keys(BAUTEN), ...SOMMERFORM.keys()];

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
  const art = SOMMERFORM.get(name) ?? name;
  const { baue, dach, fein } = BAUTEN[art];
  const geo = yield* hausRaten(baue, dach, fein, art !== name);
  if (!fertig.has(name)) fertig.set(name, GARTEN[art] ? geo : steif(geo));
}
/** Steht der Bau name schon? */
export const gebaut = (name) => fertig.has(name);
/** Geometrie eines Baus für das Material dorfstoff.js mit ihren drei Formen (shapes.js formen); immer dieselbe, nie freigeben. */
export function dorfbaute(name) {
  if (!fertig.has(name)) sofort(bautenRaten(name));
  return fertig.get(name);
}
