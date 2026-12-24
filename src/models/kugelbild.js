// Ein Kaugummi und eine Kapsel als Zeichnung (Canvas): im Sichtfenster des Automaten (kaugummiautomat.js) und auf der
// Drehscheibe der Tafel daneben (ui/automatentafel.js) dieselben.
import { Color } from 'three';

/** Die Farbe hex, um f heller (bis 1: weiß) oder dunkler (bis −1: schwarz). */
export function shade(hex, f) {
  const c = new Color(hex);
  if (f > 0) c.lerp(new Color(1, 1, 1), f);
  else c.multiplyScalar(1 + f);
  return '#' + c.getHexString();
}

/** Eine glänzende Kugel (Kaugummi) mit Licht von links oben. */
export function gum(ctx, x, y, r, col) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, shade(col, 0.55));
  g.addColorStop(0.35, col);
  g.addColorStop(1, shade(col, -0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Eine durchsichtige Kapsel mit einem Ding darin (Glibber-Spielzeug, Kleinspielzeug). */
export function capsule(ctx, x, y, r, col, what, rnd) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rnd() - 0.5) * 1.2);
  // das Ding
  ctx.fillStyle = col;
  if (what === 'hand') {
    // Glibberhand: Handfläche mit fünf Fingern, durchscheinend
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.15, r * 0.36, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.45, r * 0.15 + Math.sin(a) * r * 0.45, r * 0.09, r * 0.2, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (what === 'ring') {
    ctx.strokeStyle = col;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8473f';
    ctx.beginPath();
    ctx.arc(0, -r * 0.24, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (what === 'figur') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.3, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.2, -r * 0.12, r * 0.4, r * 0.5);
  } else {
    gum(ctx, 0, 0, r * 0.45, col);
  }
  // die Kapsel: oben klar, unten farbig getönt, mit Naht und Glanz
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.42, -r * 0.45, r * 0.22, r * 0.1, -0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
