import { Vector3 } from 'three';

/**
 * Auf hohen Handys reicht ein zweizeiliges Gebot bei 390 × 844 bis etwa y = 300.
 * Beide Augen müssen zwischen Hinweis und Untertitel bleiben, auch wenn Mini Adam den Kopf neigt.
 */
export function pruefeAugen(ok, was, kopf, kamera, breite, hoehe) {
  if (hoehe < 700 || breite > 0.58 * hoehe) return;
  const augen = kopf.getObjectByName('eyes');
  const punkte = augen.geometry.attributes.position;
  const bild = kamera.projectionMatrix.clone().multiply(kamera.matrixWorldInverse).multiply(augen.matrixWorld);
  const p = new Vector3();
  let oben = Infinity;
  let unten = -Infinity;
  for (let i = 0; i < punkte.count; i++) {
    p.fromBufferAttribute(punkte, i).applyMatrix4(bild);
    const y = ((1 - p.y) / 2) * hoehe;
    oben = Math.min(oben, y);
    unten = Math.max(unten, y);
  }
  ok(oben >= 0.37 * hoehe && unten < hoehe - 80, `${was}: Augen bei y = ${oben.toFixed(1)}–${unten.toFixed(1)} hinter Hinweis oder Untertitel`);
}
