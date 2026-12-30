// Was die Szenen der Erlebnisse (erlebnis.js) gemeinsam brauchen: Mini Adams Hände und die der Leute dort, wer gerade redet, und seit wann
// ein Schritt läuft.
import * as THREE from 'three';
import * as HA from '../world/kit/haltung.js';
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
const HAND = new THREE.Vector3();
/** Hier (Rahmen seines Körpers) ist diese Hand nach animate wirklich, auch solange sie erst noch hingeht (hinueber.js): Was er darin hält, geht mit. */
export const handJetzt = (adam, h) => HAND.copy(h.pos).add(adam.root.userData.hinueber.rest[h.side < 0 ? 0 : 1]);
/** Eine Hand (seite 1 links, −1 rechts) von jemandem dort (wer: { fig, K }) geht im Anteil w zu einem Punkt der Szene. */
export function reicht(h, wer, seite, [x, y, z], w) {
  const { K, fig } = wer;
  const [dx, dz] = [x - fig.position.x, z - fig.position.z];
  const [s, c] = [Math.sin(fig.rotation.y), Math.cos(fig.rotation.y)];
  const a = [(seite * (dx * c - dz * s) - K.schulterX) / K.arm, (y - fig.position.y - K.yS) / K.arm, (dx * s + dz * c) / K.arm];
  const l = Math.max(1, Math.hypot(...a) / 0.96);
  HA.hand(h, seite, a[0] / l, a[1] / l, a[2] / l, 0.7, -0.75, -0.2, w);
}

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
