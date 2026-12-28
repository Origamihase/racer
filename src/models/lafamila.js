// Name und Farben der „Großfamilie“, des Supermarkts von Gifhorn, so wie sie am Markt (world/kit/lafamila.js), auf dem Pylon
// davor (world/xxl/lafamila.js) und auf seinem Lkw (aufschriften.js PLANEN_ARTEN.laFamila) stehen. Eine Parodie, kein
// Nachbau: der Name wie über einem alten Familienbetrieb, grün, creme und terrakotta, kein Logo und keine Farben
// einer echten Kette.
import { SCHRIFTEN, setze, umbruch } from '../schriftsatz.js';
import { PAL } from '../world/kit/palette.js';
import { css } from './piktogramme.js';

/** Farben der Tafeln. */
export const FARBEN = { creme: PAL.chalk, gruen: PAL.fir, ton: PAL.roof[1], blau: PAL.signBlue };
/** Der Schriftzug, schräg und mit Serifen wie über einem alten Familienbetrieb. */
const kursiv = (px) => `italic bold ${px}px Georgia, "Times New Roman", serif`;

/** Der Name, darunter ein Strich und der Spruch. [x, y, w, h]: das Feld auf der Leinwand. */
export function nameszug(ctx, [x, y, w, h], spruch) {
  const oben = spruch ? 0.7 : 1;
  setze(ctx, 'Die Großfamilie', [x, y, w, h * oben], { schrift: kursiv, farbe: css(FARBEN.gruen), max: h * oben });
  if (!spruch) return;
  ctx.fillStyle = css(FARBEN.ton);
  ctx.fillRect(x + w * 0.2, y + h * 0.73, w * 0.6, Math.max(2, h * 0.022));
  setze(ctx, spruch, [x, y + h * 0.78, w, h * 0.2], { schrift: SCHRIFTEN.serif, farbe: css(FARBEN.ton), max: h * 0.2 });
}

/**
 * Weißes P auf Blau unter einem kleinen Dach, daneben Text in Creme auf Grün (die Blende des Vordachs). Beides beginnt
 * links im Feld; mitte: Es steht darin in der Mitte.
 */
export function parkplatzZeile(ctx, [x, y, w, h], text, mitte = false) {
  const s = h * 0.86;
  const py = y + (h - s) / 2;
  if (mitte) {
    ctx.font = SCHRIFTEN.rund(umbruch(ctx, text, SCHRIFTEN.rund, w - s * 1.3, h, { max: h * 0.8 }).px);
    const frei = w - s * 1.3 - ctx.measureText(text).width;
    x += frei / 2;
    w -= frei / 2;
  }
  ctx.fillStyle = css(FARBEN.blau);
  ctx.fillRect(x, py, s, s);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = s * 0.07;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + s * 0.14, py + s * 0.34);
  ctx.lineTo(x + s * 0.5, py + s * 0.12);
  ctx.lineTo(x + s * 0.86, py + s * 0.34);
  ctx.stroke();
  setze(ctx, 'P', [x, py + s * 0.3, s, s * 0.66], { farbe: '#ffffff', max: s * 0.72 });
  setze(ctx, text, [x + s * 1.3, y, w - s * 1.3, h], { schrift: SCHRIFTEN.rund, farbe: css(FARBEN.creme), max: h * 0.8, links: true });
}
