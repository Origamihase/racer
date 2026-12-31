// Das Beweisfoto zu einem gefundenen Schild (game/schilderjagd.js): Vom Fahrersitz aus ist ein Ladenschild im
// Vorbeifahren höchstens gut 80 Pixel breit, und dann verdecken es A-Säule, Innenspiegel oder die Tafeln am Rand (im Bild
// ausgezählt, 22.12.2026). Deshalb nimmt es eine Kamera direkt davor auf, so breit, dass es das Bild fast füllt, und der
// Fehler darauf ist rot eingekringelt.
import * as THREE from 'three';
import { curvePoint, sunUniforms } from '../curve.js';
import { feldAnteil } from '../world/kit/citycore.js';
import { zeichenLage } from '../world/kit/schilder.js';

/**
 * vor: So weit (m) steht die Kamera vor dem Schild, zwischen dem Haus und allem am Bordstein · frei: So viel davon bis zum
 * Schild ist zu sehen, was näher an der Kamera steht, nicht (in der Großstadt die Krone eines Alleebaums) · breit: So viel
 * von der Breite des Fotos füllt es · kringel: [Breite, Höhe, wie weit über der Mitte der Zeile] des Kringels um einen Apostroph,
 * in Schriftgrößen; luecke: dasselbe für ein Leerzeichen · strich: so dick (Anteil an der Breite des Fotos) · blitz: so
 * stark leuchtet das Blitzlicht [am hellen Tag, in tiefer Nacht], winkel: so weit (rad) · glanz: so kräftig hellt es die
 * Mitte des Fotos auf, und so dunkel bleibt der Rand.
 */
export const BEWEIS = {
  vor: 3, frei: 0.85, breit: 0.9, kringel: [0.95, 0.8, 0.28], luecke: [1, 0.85, 0.05], strich: 0.011, blitz: [0.5, 3.4], winkel: 0.8, glanz: [0.6, 0.4],
};

const v = new THREE.Vector3();
const mitte = new THREE.Vector3();
const rechts = new THREE.Vector3();
const oben = new THREE.Vector3();

/**
 * Stelle des Schilds (fx, fy: Anteil von links oben, 0 … 1) in der gebogenen Welt. schild: { group (der gebaute Ort), it
 * (sein Baustein), lage (Mitte und Maß im Rahmen des Bausteins) }, gedreht wie composeGeo die Bausteine dreht (citycore.js).
 */
export function schildPunkt({ group, it, lage }, fx, fy, out = v) {
  const x = lage.x + (fx - 0.5) * lage.w;
  const cs = Math.cos(it.ry || 0);
  const sn = Math.sin(it.ry || 0);
  out.set(it.x + x * cs + lage.z * sn, (it.y || 0) + lage.y + (0.5 - fy) * lage.h, it.z - x * sn + lage.z * cs);
  return curvePoint(out.applyMatrix4(group.matrixWorld));
}

/** Die Kamera cam (Seitenverhältnis gesetzt) gerade vor das Schild stellen. */
export function vorsSchild(cam, schild) {
  // (die Gruppe steht je Bild woanders, ihre Weltmatrix rechnet three erst beim Zeichnen)
  schild.group.updateWorldMatrix(true, false);
  schildPunkt(schild, 0.5, 0.5, mitte);
  schildPunkt(schild, 1, 0.5, rechts).sub(schildPunkt(schild, 0, 0.5));
  schildPunkt(schild, 0.5, 0, oben).sub(schildPunkt(schild, 0.5, 1));
  const w = rechts.length();
  cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(w / BEWEIS.breit / 2 / BEWEIS.vor / cam.aspect));
  cam.near = BEWEIS.vor - BEWEIS.frei;
  cam.updateProjectionMatrix();
  cam.position.copy(mitte).addScaledVector(v.crossVectors(rechts, oben).normalize(), BEWEIS.vor);
  cam.up.copy(oben).normalize();
  cam.lookAt(mitte);
  cam.up.set(0, 1, 0);
  cam.updateMatrixWorld();
}

/**
 * Wo das Zeichen Nummer nr im Namen des Ladens auf dem Foto steht: { x, y (Anteil von links oben), px (Schriftgröße, Anteil
 * an der Breite) } oder null. ctx: eine Leinwand zum Messen · gespiegelt: Linksverkehr (world/spiegel.js) – die Welt steht
 * dann seitenverkehrt im Bild und die Schrift in ihrem Feld auch, zusammen wieder richtig.
 */
export function zeichenImFoto(cam, schild, ctx, nr, gespiegelt = false) {
  const z = zeichenLage(ctx, schild.name, nr);
  if (!z) return null;
  const [fx, fy] = feldAnteil(schild.feld, z.x, z.y);
  const [gx] = feldAnteil(schild.feld, z.x + z.px, z.y);
  const s = gespiegelt ? -1 : 1;
  const im = (q) => schildPunkt(schild, gespiegelt ? 1 - q : q, fy).project(cam).x * s;
  const x = im(fx);
  const y = schildPunkt(schild, gespiegelt ? 1 - fx : fx, fy).project(cam).y;
  return { x: (x + 1) / 2, y: (1 - y) / 2, px: Math.abs(im(gx) - x) / 2 };
}

/**
 * fn() zeichnet mit Blitzlicht: So lange leuchtet licht (die Innenraumleuchte des Wagens; eine eigene Leuchte hieße für jedes
 * Material ein zweites Programm, models/tesla.js) von der Kamera cam aus, nachts kräftig, am Tag nur in die Schatten.
 */
export function mitBlitz(licht, cam, fn) {
  const { intensity, distance, angle, penumbra, decay, target } = licht;
  const folgen = [licht.updateMatrixWorld, target.updateMatrixWorld];
  const [tag, nacht] = BEWEIS.blitz;
  Object.assign(licht, { intensity: nacht + (tag - nacht) * sunUniforms.uTag.value, distance: 0, angle: BEWEIS.winkel, penumbra: 1, decay: 0 });
  licht.updateMatrixWorld = () => licht.matrixWorld.copyPosition(cam.matrixWorld);
  target.updateMatrixWorld = () => target.matrixWorld.setPosition(cam.getWorldDirection(v).add(cam.position));
  try {
    fn();
  } finally {
    Object.assign(licht, { intensity, distance, angle, penumbra, decay });
    [licht.updateMatrixWorld, target.updateMatrixWorld] = folgen;
  }
}

/** Glanz des Blitzlichts auf dem fertigen Foto: hell in der Mitte, dunkler zum Rand, die Farben kräftiger. */
export function glanz(ctx) {
  const { width: W, height: H } = ctx.canvas;
  const g = ctx.createRadialGradient(W / 2, H / 2, W * 0.12, W / 2, H / 2, W * 0.62);
  g.addColorStop(0, `rgba(255,255,255,${BEWEIS.glanz[0]})`);
  g.addColorStop(1, `rgba(0,0,0,${BEWEIS.glanz[1]})`);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Von Hand mit dem Rotstift eingekringelt: gut einmal herum, das Ende liegt neben dem Anfang. z: aus zeichenImFoto. */
export function kringel(ctx, z, luecke = false) {
  const W = ctx.canvas.width;
  const [b, h, auf] = luecke ? BEWEIS.luecke : BEWEIS.kringel;
  const p = z.px * W;
  const x = z.x * W;
  const y = z.y * ctx.canvas.height - auf * p;
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [farbe, dick] of [['rgba(255,255,255,0.7)', 1.7], ['#e3121b', 1]]) {
    ctx.strokeStyle = farbe;
    ctx.lineWidth = BEWEIS.strich * W * dick;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = -2.2 + (i / 40) * 7.1;
      const r = 0.94 + 0.12 * (i / 40);
      const X = x + Math.cos(a) * b * p * r;
      const Y = y + Math.sin(a) * h * p * r;
      if (i) ctx.lineTo(X, Y);
      else ctx.moveTo(X, Y);
    }
    ctx.stroke();
  }
  ctx.restore();
}
