// Die Kamera einer Szene mit Tafel am Rand: am Kaugummiautomaten (kaugummi.js) und beim Mitleidskauf (marktkauf.js).
import * as THREE from 'three';
import { portrait, tafelFrei } from '../ui/sicht.js';
import { m } from './context.js';

const { RAD2DEG } = THREE.MathUtils;

/** Lässt die Tafel nur ein schmales Feld frei, wie auf dem Handy hochkant (sie steht unten) und quer (sie nimmt das halbe Bild)? */
export function engesFeld() {
  const [W, H] = [window.innerWidth, window.innerHeight];
  const F = tafelFrei(W, H);
  return portrait(W, H) || F.right - F.left < F.bottom - F.top;
}

/**
 * Nach camera.lookAt: den Bildwinkel fov (Grad hoch) und quer (so viele Grad mindestens breit) stellen und die Kamera so drehen,
 * dass ihr Ziel in der Mitte der freien Fläche neben der Tafel liegt (sicht.js tafelFrei). quer gilt darum für diese Fläche: Sie
 * ist schmaler als das Fenster.
 */
export function insFreie(fov, quer) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const F = tafelFrei(W, H);
  const { camera } = m;
  m.setFov(fov, 2 * RAD2DEG * Math.atan((Math.tan(quer / 2 / RAD2DEG) * W) / (F.right - F.left)));
  // Bildpunkte je Tangens-Einheit
  const S = H / 2 / Math.tan(camera.fov / 2 / RAD2DEG);
  camera.rotateY(Math.atan(((F.left + F.right - W) / 2) / S));
  camera.rotateX(Math.atan(((F.top + F.bottom - H) / 2) / S));
}
