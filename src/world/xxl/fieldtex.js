// Textur der Äcker (fieldplan.js) für die Landstraßen (roadkit.js) und die Autobahn (scenery.js): eine Kachel ist eine
// Reihe breit (u) und FIELD_V Meter lang (v); die Farbe der Feldfrucht kommt aus der Eckenfarbe.
import * as THREE from 'three';

export const FIELD_V = 24;
let shared = null;
/**
 * Ackerboden (fieldplan.js): Reihen quer über die Kachel (u); die Farbe der Feldfrucht kommt aus der Eckenfarbe. Eine
 * Kachel ist eine Reihe breit (u) und FIELD_V Meter lang (v). Ohne Rauschen (Stylized 3D, Paket P4): Die Reihen machen
 * Felder lesbar, das Rauschen darüber flirrte nur.
 */
export function fieldTexture() {
  if (shared) return shared;
  const S = 64;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  // unter Node (Prüfstände ohne Leinwand) bleibt das Bild leer
  const made = ctx.createImageData(S, S);
  const img = made && made.data ? made : { data: new Uint8ClampedArray(S * S * 4) };
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // Reihe: hell in der Mitte, dunkle Furche am Rand
      const row = 0.5 + 0.5 * Math.cos(((x + 0.5) / S) * Math.PI * 2);
      const val = 255 * (0.86 + 0.14 * row);
      const o = (y * S + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = Math.max(0, Math.min(255, val));
      img.data[o + 3] = 255;
    }
  }
  if (img === made) ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  shared = t;
  return t;
}
