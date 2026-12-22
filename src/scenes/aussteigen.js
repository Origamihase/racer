// Mini Adam steigt aus und wieder ein: am Kaugummiautomaten (kaugummi.js) und am Weihnachtsmarkt (marktkauf.js). Das Bild
// blendet in der Sicht des Spielers ab, dann ist die Kamera draußen bei ihm, am Ende umgekehrt. Solange sie draußen ist,
// fehlt er im Wagen.
import { clamp } from '../util.js';
import { m } from './context.js';
import { play, KG_TON } from './kaugummi-ton.js';

/** Dauer des Ab- bzw. Aufblendens (s). */
export const KG_FADE = 0.42;

/**
 * Das Bild tp Sekunden nach Beginn der Phase phase (aus: er steigt aus, ein: er steigt ein, sonst ist er draußen). tuer:
 * Merker der Szene, welche Tür schon klang. Gibt zurück, ob die Kamera draußen ist.
 */
export function aussteigen(phase, tp, tuer) {
  let fade = 0;
  let outside = true;
  if (phase === 'aus') {
    // abblenden in der Sicht des Spielers, dann aufblenden draußen
    outside = tp >= KG_FADE;
    fade = outside ? 1 - (tp - KG_FADE) / KG_FADE : tp / KG_FADE;
  } else if (phase === 'ein') {
    outside = tp < KG_FADE;
    fade = outside ? tp / KG_FADE : 1 - (tp - KG_FADE) / KG_FADE;
  }
  m.fxState.fade = clamp(fade, 0, 1);
  // Tür auf, sobald das Bild draußen ist (der Karton plumpst dazu); Tür zu, wenn es wieder beim Wagen ist
  if (phase === 'aus' && outside && tp < KG_FADE + KG_TON.tuer && !tuer.aus) {
    tuer.aus = true;
    play(m.audio, 'aus');
  } else if (phase === 'ein' && !outside && tp < KG_FADE + KG_TON.tuer && !tuer.ein) {
    tuer.ein = true;
    play(m.audio, 'ein');
  }
  m.tesla.adam.root.visible = !outside;
  return outside;
}

/** Kamera des Spielers (Cockpit oder Drohne) – vor dem Schnitt und nach der Szene. Gibt zurück, ob sie im Cockpit ist. */
export function playerCam(dt) {
  m.updateCarMatrix();
  if (m.view === 'cockpit') {
    m.cockpit.placeCamera(m.camera, m.carMatrix, m.simT, 0, 0, dt);
    m.setFov(58);
    return true;
  }
  m.placeDrone(dt, 'follow');
  return false;
}
