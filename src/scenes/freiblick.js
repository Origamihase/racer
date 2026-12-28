// Die Kamera einer Szene mit Tafel am Rand: am Kaugummiautomaten (kaugummi.js) und beim Mitleidskauf (marktkauf.js).
import * as THREE from 'three';
import { portrait, tafelFrei, zwischenFeldern } from '../ui/sicht.js';
import { m } from './context.js';

const { RAD2DEG } = THREE.MathUtils;

/** Lässt die Tafel nur ein schmales Feld frei, wie auf dem Handy hochkant (sie steht unten) und quer (sie nimmt das halbe Bild)? */
export function engesFeld() {
  const [W, H] = [window.innerWidth, window.innerHeight];
  const F = tafelFrei(W, H);
  return portrait(W, H) || F.right - F.left < F.bottom - F.top;
}

/**
 * Dasselbe ohne Tafel: Das Ziel der Kamera kommt in die Mitte zwischen Info-Feld und Chat, und quer gilt für diesen Streifen. So
 * stehen zwei Menschen nebeneinander, ohne dass eines der Felder einen von ihnen verdeckt.
 */
export function insMittelfeld(fov, quer) {
  const [W, H] = [window.innerWidth, window.innerHeight];
  const { left, right } = zwischenFeldern(W, H);
  m.setFov(fov, 2 * RAD2DEG * Math.atan((Math.tan(quer / 2 / RAD2DEG) * W) / (right - left)));
  m.camera.rotateY(Math.atan(((left + right - W) / H) * Math.tan(m.camera.fov / 2 / RAD2DEG)));
}

/** Ist das freie Feld neben der Tafel niedriger als das (Bildpunkte), passt auch von weitem kein Kopf hinein: Die Kamera bleibt nah. */
export const ZU_NIEDRIG = 30;
// Im geteilten Fenster kann die Rechnung direkt bis ans Info-Feld reichen. Für Abstand und Bildwinkel
// trotzdem mit mindestens 48 Pixeln rechnen, sonst steht die Kamera bis zu unendlich weit weg.
const NIEDRIGSTES = 48;
/**
 * Vor insFreie und setFov: Auf einem Handy mit 390 × 844 Punkten sind beim größten Bildwinkel (78°, main/kameras.js) 41° quer zu sehen.
 * Ist das Feld F noch schmaler oder so niedrig, dass halb Meter über und unter dem Ziel nicht hineinpassen, geht die Kamera so weit zurück,
 * bis dort genauso viel zu sehen ist, am weitesten bei NIEDRIGSTES Bildpunkten Höhe; bis ZU_NIEDRIG (geteiltes Browserfenster) lässt das
 * nach. d: so weit ist das Ziel weg. Ergebnis: der Bildwinkel fov, wenn nötig größer.
 */
export function gehZurueck(F, fov, quer, d, halb = 0) {
  const H = window.innerHeight;
  const breit = (Math.tan(Math.min(quer, 41) / 2 / RAD2DEG) * H) / Math.max(NIEDRIGSTES, F.right - F.left);
  const hoehe = F.bottom - F.top;
  const hoch = (((halb * THREE.MathUtils.smoothstep(hoehe, ZU_NIEDRIG, NIEDRIGSTES)) / d) * H) / Math.max(NIEDRIGSTES, hoehe);
  const weit = Math.max(breit, hoch) / Math.tan(39 / RAD2DEG);
  if (weit > 1) m.camera.translateZ(d * (weit - 1));
  return Math.min(78, Math.max(fov, 2 * RAD2DEG * Math.atan(hoch)));
}

/**
 * Nach camera.lookAt: den Bildwinkel fov (Grad hoch) und quer (so viele Grad mindestens breit) stellen und die Kamera so drehen,
 * dass ihr Ziel in der Mitte der freien Fläche neben der Tafel liegt (sicht.js tafelFrei). quer gilt darum für diese Fläche: Sie
 * ist schmaler als das Fenster. Am Tresen gibt tiefe (0 bis 1) den Platzbedarf der längsten Ware an, breit (0 bis 1) den der Reihe.
 * Beim Kaugummiautomaten (null) bleibt der Ausschnitt unverändert.
 */
export function insFreie(fov, quer, tiefe = null, breit = 0) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const F = tafelFrei(W, H);
  const { camera } = m;
  if (tiefe !== null && portrait(W, H)) {
    const anteil = (F.bottom - F.top) / H;
    // Auf kurzen Handys ist das Navi ausgeblendet. Der Blick rückt bis zu dreizehn Pixel höher.
    const kurz = 1 - THREE.MathUtils.smoothstep(H, 570, 700);
    // Bei fast quadratischen Fenstern bleibt über der Tafel sehr wenig Höhe. Auf sehr langen Handys beschränkt die Breite den Platz.
    let zurueck = Math.max(0, (545 - H) / 180, H / W - 2.165);
    F.top -= 26 * kurz;
    if (W <= 480) {
      fov = Math.max(fov, Math.min(78, 76 + (2 + 5 * tiefe) * kurz));
      // Auf 320 px Breite braucht die erste Ware Platz neben Pause. Für tiefe Schalen gilt das bis knapp 390 px.
      const eng = 1 - THREE.MathUtils.smoothstep(W, 320, 375);
      F.left += 16 * eng + 14 * tiefe * (1 - THREE.MathUtils.smoothstep(W, 375, 390));
      // Bei drei breiten Waren reicht die erste auch auf 390 px bis an Pause.
      F.left += Math.max(0, 12 - 16 * eng) * breit;
      // Zwischen seinen Augen und einer flachen Ware am rechten Ende (Teekerzenhalter, Würste) ist auf kurzen Handys kaum Höhe.
      zurueck = Math.max(zurueck, 0.2 * kurz + eng * (0.28 - 0.36 * kurz));
    } else {
      // Auf Tablets reicht die Tafel weit ins Bild, selbst wenn Mini Adam viel Platz über dem Kopf hat.
      zurueck += 0.15 * kurz;
      fov = Math.max(fov + 3 * tiefe, 2 * RAD2DEG * Math.atan((0.23 + 0.025 * tiefe) / Math.max(0.23, anteil)));
    }
    // Geht sie noch weiter zurück, ragt in Innsbruck ein Teil der Hütte vor die Lose.
    camera.translateZ(Math.min(0.28, zurueck));
  }
  m.setFov(fov, 2 * RAD2DEG * Math.atan((Math.tan(quer / 2 / RAD2DEG) * W) / Math.max(NIEDRIGSTES, F.right - F.left)));
  // Bildpunkte je Tangens-Einheit
  const S = H / 2 / Math.tan(camera.fov / 2 / RAD2DEG);
  camera.rotateY(Math.atan(((F.left + F.right - W) / 2) / S));
  camera.rotateX(Math.atan(((F.top + F.bottom - H) / 2) / S));
}
