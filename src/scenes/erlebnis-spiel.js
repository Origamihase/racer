// Was die Szenen der Erlebnisse (erlebnis.js) gemeinsam brauchen: Mini Adams Hände, wer gerade redet, und seit wann ein Schritt läuft.
import * as THREE from 'three';
import { smoothstep } from '../util.js';
import { m } from './context.js';

/** Eine Hand von Mini Adam (miniAdam.js animate reach, reach2): side −1 seine rechte, 1 seine linke. */
export const hand = (side) => ({ side, pos: new THREE.Vector3(), k: 1, palm: new THREE.Vector3() });
/** Sie geht nach (x, y, z) seines Körpers, die Handfläche zeigt nach (px, py, pz). */
export const greift = (h, x, y, z, px, py, pz) => {
  h.pos.set(x, y, z);
  h.palm.set(px, py, pz).normalize();
};
/** … aber nur im Anteil k, sonst bleibt sie, wo sie ist. */
export const greiftZu = (h, k, x, y, z, px, py, pz) => {
  h.pos.lerp(ZIEL.set(x, y, z), k);
  h.palm.lerp(ZIEL.set(px, py, pz), k).normalize();
};
const ZIEL = new THREE.Vector3();

/** Seit wie vielen Sekunden läuft der Schritt? */
export const lauf = (R) => m.game.t - R.seit;
/** Was gerade zu tun ist: tut des Schritts, in 'wahl' und 'zahlt' der Name der Phase. */
export const tutJetzt = (R) => (R.phase === 'besuch' || R.phase === 'danach' ? R.schritt?.tut : R.phase);
/** … und seit wann. */
export const seitJetzt = (R) => (R.phase === 'besuch' || R.phase === 'danach' ? lauf(R) : m.game.t - R.phaseT);
/** Redet wer gerade? 0 bis 1, am Anfang und am Ende weich. */
export function redet(R, wer) {
  const S = R.satz;
  const { t } = m.game;
  return S?.wer === wer && S.von !== null && t < S.von + S.dur ? smoothstep(0, 0.3, t - S.von) * smoothstep(0, 0.3, S.von + S.dur - t) : 0;
}
