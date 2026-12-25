// Kleine Bildzeichen der Karte, mit Leinwand-Befehlen gezeichnet (keine Bilddateien): Auto mit Mini Adam, Zielfahne,
// Autobahnschild, Fähre, Autozug und Flugzeug, Pfeile der Navi-Ansage, Herz für besuchte Orte. Gebraucht von der Navi-
// Ansicht im Mittelbildschirm (navview.js), der großen Karte im Menü (src/ui/mapscreen.js), den Kacheln (mapview.js)
// und der Navi-Zeile im HUD.
import { SPIEGEL } from './linksverkehr.js';
export const FONT = '"Helvetica Neue", Arial, sans-serif';
const ADAM = { skin: '#d9a477', cap: '#141416', live: '#e0301e' };
/** Farben der Überfahrten (Linie und Bildzeichen). */
export const TRANSIT_COLOR = { faehre: '#4d86c6', zug: '#6d7078', flug: '#7b74c9' };

export function rrect(ctx, x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}
/** Text kürzen, bis er passt (mit „…“). */
export function fit(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/**
 * Pfeil-Bildzeichen der Ansage (in einem Kasten der Größe s, Mitte bei cx, cy): 'exit', 'straight', 'merge',
 * 'arrive', 'stop' (Ladestopp), 'faehre', 'zug', 'flug', 'none'.
 */
export function drawTurnIcon(ctx, turn, cx, cy, s, color = '#ffffff') {
  ctx.save();
  ctx.translate(cx, cy);
  // Linksverkehr: Ausfahrt und Einfädeln auf der anderen Seite (map/linksverkehr.js)
  ctx.scale(SPIEGEL.on && (turn === 'exit' || turn === 'merge') ? -s / 100 : s / 100, s / 100);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const head = (x, y, a) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(17, 6);
    ctx.lineTo(-17, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  if (turn === 'exit') {
    // Hauptfahrbahn dünn geradeaus, Ausfahrt kräftig nach rechts
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-12, 42);
    ctx.lineTo(-12, -36);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-12, 42);
    ctx.lineTo(-12, 14);
    ctx.quadraticCurveTo(-12, -6, 14, -20);
    ctx.stroke();
    head(22, -25, Math.atan2(-14, 20) + Math.PI / 2);
  } else if (turn === 'merge') {
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-14, 42);
    ctx.lineTo(-14, -20);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(26, 42);
    ctx.quadraticCurveTo(26, 4, -6, -12);
    ctx.lineTo(-6, -24);
    ctx.stroke();
    head(-6, -30, 0);
  } else if (turn === 'arrive') {
    // Zielfahne
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-22, 44);
    ctx.lineTo(-22, -40);
    ctx.stroke();
    const w = 52;
    const hh = 34;
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        ctx.globalAlpha = (i + j) % 2 ? 0.35 : 1;
        ctx.fillRect(-20 + (i * w) / 4, -40 + (j * hh) / 3, w / 4 + 0.5, hh / 3 + 0.5);
      }
    }
    ctx.globalAlpha = 1;
  } else if (turn === 'stop') {
    // Ladestopp: Stecker mit zwei Stiften, das Kabel geht unten in einem Bogen ab
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-14, -42);
    ctx.lineTo(-14, -22);
    ctx.moveTo(14, -42);
    ctx.lineTo(14, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-30, -24);
    ctx.lineTo(30, -24);
    ctx.lineTo(30, -2);
    ctx.quadraticCurveTo(30, 20, 0, 22);
    ctx.quadraticCurveTo(-30, 20, -30, -2);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.quadraticCurveTo(0, 44, 24, 44);
    ctx.stroke();
  } else if (turn === 'faehre' || turn === 'zug' || turn === 'flug') {
    drawTransitShape(ctx, turn, 0, 0, 1.6, color);
  } else if (turn === 'straight') {
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(0, 42);
    ctx.lineTo(0, -16);
    ctx.stroke();
    head(0, -24, 0);
  } else {
    // keine Ansage: ein ruhiger Punkt
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Kleines Bildzeichen für Fähre, Autozug und Flug (Mitte bei x, y; k = Maßstab, 1 ≈ 30 Bildpunkte breit). */
export function drawTransitShape(ctx, kind, x, y, k, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (kind === 'faehre') {
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(16, 1);
    ctx.lineTo(11, 11);
    ctx.lineTo(-11, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-9, -7, 15, 7);
    ctx.fillRect(-3, -13, 5, 7);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-16, 16);
    ctx.quadraticCurveTo(-12, 13, -8, 16);
    ctx.quadraticCurveTo(-4, 19, 0, 16);
    ctx.quadraticCurveTo(4, 13, 8, 16);
    ctx.quadraticCurveTo(12, 19, 16, 16);
    ctx.stroke();
  } else if (kind === 'zug') {
    rrect(ctx, -12, -15, 24, 25, 6);
    // Fenster und Lampen nur aus der Zugform aussparen. Der Hintergrund gehört der Karte bzw. der Ansage.
    ctx.rect(-8, -10, 16, 8);
    for (const lampX of [-6, 6]) {
      ctx.moveTo(lampX + 2.6, 4);
      ctx.arc(lampX, 4, 2.6, 0, Math.PI * 2);
    }
    ctx.fill('evenodd');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(-13, 18);
    ctx.moveTo(8, 12);
    ctx.lineTo(13, 18);
    ctx.stroke();
  } else {
    // Flugzeug von oben, Nase nach oben
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.quadraticCurveTo(3.5, -14, 3.5, -8);
    ctx.lineTo(3.5, -3);
    ctx.lineTo(17, 4);
    ctx.lineTo(17, 8);
    ctx.lineTo(3.5, 4);
    ctx.lineTo(3, 11);
    ctx.lineTo(8, 15);
    ctx.lineTo(8, 17.5);
    ctx.lineTo(0, 15.5);
    ctx.lineTo(-8, 17.5);
    ctx.lineTo(-8, 15);
    ctx.lineTo(-3, 11);
    ctx.lineTo(-3.5, 4);
    ctx.lineTo(-17, 8);
    ctx.lineTo(-17, 4);
    ctx.lineTo(-3.5, -3);
    ctx.lineTo(-3.5, -8);
    ctx.quadraticCurveTo(-3.5, -14, 0, -17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Das Auto als kleiner schwarzer Pfeil mit einem Hauch Mini Adam (Plüschkopf mit schwarzer Cap und rotem LIVE-Punkt).
 * Mitte bei x, y, Spitze in Richtung a (Bogenmaß, 0 = nach oben auf dem Bild), size ≈ Länge in Bildpunkten.
 */
export function drawCar(ctx, x, y, a, size, glow = 'rgba(47,111,228,0.18)') {
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(a);
  const k = size / 40;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  // schlanker Pfeil mit tiefer Kerbe (liest sich auch klein eindeutig als Richtung), weich gerundete Flügel
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(13, 13.5);
    ctx.quadraticCurveTo(14.2, 17.4, 10.6, 16.2);
    ctx.lineTo(0, 7);
    ctx.lineTo(-10.6, 16.2);
    ctx.quadraticCurveTo(-14.2, 17.4, -13, 13.5);
    ctx.closePath();
  };
  // weicher Schatten, weißer Rand, schwarzer Körper mit hellerer rechter Hälfte (wirkt wie ein kleines Spielzeug)
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.save();
  ctx.translate(1.2, 2.4);
  body();
  ctx.fill();
  ctx.restore();
  body();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  ctx.fillStyle = '#17181b';
  ctx.fill();
  ctx.fillStyle = '#3a3d44';
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(13, 13.5);
  ctx.quadraticCurveTo(14.2, 17.4, 10.6, 16.2);
  ctx.lineTo(0, 7);
  ctx.closePath();
  ctx.fill();
  // Mini Adam von oben: Kopf mit schwarzer Cap (Schirm nach vorn) und rotem LIVE-Punkt
  ctx.fillStyle = ADAM.skin;
  ctx.beginPath();
  ctx.arc(0, 0.2, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ADAM.cap;
  ctx.beginPath();
  ctx.arc(0, -0.4, 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -4.2, 3.6, 2.2, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = ADAM.live;
  ctx.beginPath();
  ctx.arc(0, -0.1, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Autobahnschild (blau, weiße Schrift) bzw. Bundesstraße (gelb, schwarze Schrift), Mitte bei x, y. */
export function drawShield(ctx, text, x, y, h, kind = 'ab') {
  ctx.font = `700 ${Math.round(h * 0.62)}px ${FONT}`;
  const w = Math.max(h * 1.25, ctx.measureText(text).width + h * 0.55);
  ctx.fillStyle = kind === 'ab' ? '#2a5bb8' : '#f2c230';
  rrect(ctx, x - w / 2, y - h / 2, w, h, h * 0.24);
  ctx.fill();
  ctx.strokeStyle = kind === 'ab' ? '#ffffff' : '#1d1f22';
  ctx.lineWidth = Math.max(1.4, h * 0.07);
  rrect(ctx, x - w / 2 + h * 0.09, y - h / 2 + h * 0.09, w - h * 0.18, h - h * 0.18, h * 0.17);
  ctx.stroke();
  ctx.fillStyle = kind === 'ab' ? '#ffffff' : '#1d1f22';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + h * 0.03);
  return w;
}

/** Zielfahne an der Stelle x, y (Spitze des Stabs unten), k = Größe (1 ≈ 34 Bildpunkte hoch). */
export function drawFlag(ctx, x, y, k = 1, pole = '#1d1f22') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = pole;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -34);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1, -34);
  ctx.quadraticCurveTo(10, -38, 22, -32);
  ctx.lineTo(22, -18);
  ctx.quadraticCurveTo(10, -24, 1, -20);
  ctx.closePath();
  ctx.fillStyle = '#e8352b';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Name eines Flusses auf seinem Wasser: Mitte bei x, y, längs der Richtung a (Bogenmaß; die Schrift steht nie kopf),
 * schräg gesetzt wie Gewässernamen auf Karten. size = Schriftgröße, color = Schrift, water = Farbe des Wassers als
 * Saum (ist der Fluss schmaler als die Schrift, steht sie so in einer kleinen Bucht statt auf dem Land).
 */
export function drawRiverName(ctx, name, x, y, a, size, color, water) {
  let r = Math.atan2(Math.sin(a), Math.cos(a));
  if (r > Math.PI / 2) r -= Math.PI;
  else if (r < -Math.PI / 2) r += Math.PI;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r);
  ctx.font = `italic 600 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.3);
  ctx.strokeStyle = water;
  ctx.strokeText(name, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(name, 0, 0);
  ctx.restore();
}

/**
 * Die Baustelle im Navi (Besitzer, 16.12.2026: „Bitte zeichne auch die Baustellen im Navi ein“): das Warnzeichen
 * „Arbeitsstelle“ (Zeichen 123) – rotes Dreieck mit weißem Rand, darin der Arbeiter mit Schaufel am Haufen. Mitte des
 * Umkreises bei x, y; h: Maßstab (das Dreieck ist 0,9 · h hoch). Darunter ein weicher Schatten wie bei den Zeichen am
 * Straßenrand.
 */
export function drawBaustelle(ctx, x, y, h) {
  const tri = (cy, r) => {
    const P = [[0, cy - r], [r * 0.866, cy + r * 0.5], [-r * 0.866, cy + r * 0.5]];
    const rc = r * 0.12;
    ctx.beginPath();
    ctx.moveTo((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2);
    for (let i = 1; i <= 3; i++) {
      const p = P[i % 3];
      const q = P[(i + 1) % 3];
      ctx.arcTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, rc);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(h / 100, h / 100);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  tri(6, 58);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  tri(0, 60);
  ctx.fill();
  ctx.fillStyle = BAU_ROT;
  tri(0, 53);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  tri(3, 38);
  ctx.fill();
  ctx.fillStyle = '#1d1f22';
  ctx.strokeStyle = '#1d1f22';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (w, ...p) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < p.length; i += 4) {
      ctx.moveTo(p[i], p[i + 1]);
      ctx.lineTo(p[i + 2], p[i + 3]);
    }
    ctx.stroke();
  };
  ctx.beginPath();
  ctx.arc(-6, -9, 5.2, 0, Math.PI * 2);
  ctx.fill();
  line(8.5, -8, -2, -12, 10);
  line(6.5, -12, 10, -18, 19, -12, 10, -5, 19);
  line(4.8, -9, 1, 2, 6);
  line(4, -4, -4, 9, 13);
  ctx.beginPath();
  ctx.moveTo(6.5, 12);
  ctx.lineTo(13.5, 8.5);
  ctx.lineTo(16, 16.5);
  ctx.lineTo(10, 19);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(7, 21);
  ctx.quadraticCurveTo(17, 6, 28, 21);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
/** Rot der Baustelle im Navi: Warnzeichen und gesperrte Spuren. */
export const BAU_ROT = '#d4202a';

/** Herz (besuchter Ort), Mitte bei x, y, r ≈ halbe Breite; ring = Randfarbe (oder null). */
export function drawHeart(ctx, x, y, r, color, ring = null) {
  ctx.save();
  ctx.translate(x, y + r * 0.08);
  ctx.scale(r / 10, r / 10);
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-4, 5.5, -10.5, 1.5, -10.5, -3.5);
  ctx.bezierCurveTo(-10.5, -7.5, -7.5, -9.5, -5, -9.5);
  ctx.bezierCurveTo(-2.6, -9.5, -0.9, -8, 0, -6);
  ctx.bezierCurveTo(0.9, -8, 2.6, -9.5, 5, -9.5);
  ctx.bezierCurveTo(7.5, -9.5, 10.5, -7.5, 10.5, -3.5);
  ctx.bezierCurveTo(10.5, 1.5, 4, 5.5, 0, 9);
  ctx.closePath();
  if (ring) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = ring;
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.fill();
  // kleiner Glanzpunkt: wirkt wie ein Aufkleber
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-4.6, -4.6, 2.2, 1.5, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Rundes Abzeichen mit dem Bildzeichen einer Überfahrt (Fähre, Autozug, Flug), Mitte bei x, y, Halbmesser r. */
export function drawTransitBadge(ctx, kind, x, y, r, bg = '#ffffff') {
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.strokeStyle = TRANSIT_COLOR[kind];
  ctx.stroke();
  const k = (r * 1.25) / 30;
  drawTransitShape(ctx, kind, x, y - (kind === 'faehre' ? 3 : kind === 'zug' ? 1.5 : 0) * k, k, TRANSIT_COLOR[kind]);
}

/**
 * Kaugummiautomat (world/xxl/kaugummi.js): roter Kasten mit Sichtfenster voller bunter Kugeln und Ausgabeklappe, Mitte
 * bei x, y, halbe Höhe r. Auf der Karte und im Navi neben Orten mit Automat, in der Nahansicht an seinem Platz.
 */
export function drawKaugummi(ctx, x, y, r, ring = '#ffffff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r / 10, r / 10);
  ctx.lineJoin = 'round';
  if (ring) {
    ctx.fillStyle = ring;
    rrect(ctx, -8.6, -11.2, 17.2, 22.4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#d8262b';
  rrect(ctx, -7, -9.6, 14, 19.2, 3);
  ctx.fill();
  // Sichtfenster mit Kugeln
  ctx.fillStyle = '#f4f7fb';
  rrect(ctx, -4.6, -7.2, 9.2, 8.6, 1.6);
  ctx.fill();
  const balls = [[-2.3, -4.9, '#f6cf2a'], [0.3, -5.1, '#2c6ddb'], [2.5, -4.6, '#3aa84a'], [-2.4, -1.6, '#f39ac2'], [0.2, -1.7, '#f2862a'], [2.5, -1.4, '#ffffff']];
  for (const [bx, by, c] of balls) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(bx, by, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Drehgriff und Ausgabeklappe
  ctx.fillStyle = '#c9ccd1';
  ctx.beginPath();
  ctx.arc(0, 4.1, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a1416';
  rrect(ctx, -2.6, 6.6, 5.2, 1.8, 0.8);
  ctx.fill();
  ctx.restore();
}

/**
 * Farben der Zeichen am Straßenrand in der Nahansicht des Navis: Brunnen (Wasserblau, heller als die Route),
 * Ladesäule (das Grün des Ladestopps und der Tafeln „Ladepark“), Kaugummiautomat (sein Rot).
 */
export const POI_COLOR = { brunnen: '#1597d5', lade: '#2f8f4e', kaugummi: '#d8262b' };

/**
 * Zeichen eines Brunnens, einer Ladesäule oder eines Kaugummiautomaten (type wie POI_COLOR), Mitte bei x, y, Halbmesser
 * r: ein Kreis in seiner Farbe mit weißem Rand und weißem Bildzeichen (der Brunnen: ein Schalenbrunnen,
 * drawFountainIcon; die Ladesäule: derselbe Stecker wie der Ladestopp), der Automat als er selbst, so hoch wie die Kreise.
 * Darunter ein weicher Schatten wie bei den Abzeichen der Überfahrten.
 */
export function drawPoi(ctx, type, x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  if (type === 'kaugummi') rrect(ctx, x - r * 0.77, y - r + r * 0.12, r * 1.54, r * 2, r * 0.36);
  else ctx.arc(x, y + r * 0.12, r, 0, Math.PI * 2);
  ctx.fill();
  if (type === 'kaugummi') {
    drawKaugummi(ctx, x, y, r / 1.12);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = POI_COLOR[type] || '#5f646c';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, r * 0.15);
  ctx.beginPath();
  ctx.arc(0, 0, r - ctx.lineWidth / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (type === 'lade') drawTurnIcon(ctx, 'stop', 0, 0, r * 1.3, '#ffffff');
  else if (type === 'brunnen') drawFountainIcon(ctx, r / 50);
  ctx.restore();
}

/**
 * Bildzeichen des Brunnens in einem Kreis vom Halbmesser 50 (k: Maßstab, um die Mitte): ein Schalenbrunnen wie ⛲ –
 * das Becken auf seinem Fuß, die Säule, die Schale, aus der das Wasser zu beiden Seiten ins Becken fällt, oben der
 * Strahl mit seiner kleinen Krone. Kein Kopf und keine Arme (Besitzer, 17.12.2026, über das alte Zeichen – drei
 * Fontänen mit runden Tropfen über dem Becken: „Die eingezeichneten Personen verwirren mich“).
 */
export function drawFountainIcon(ctx, k) {
  ctx.save();
  ctx.scale(k, k);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Becken und Fuß
  ctx.beginPath();
  ctx.moveTo(-37, 11);
  ctx.lineTo(37, 11);
  ctx.lineTo(30, 25);
  ctx.quadraticCurveTo(0, 29, -30, 25);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-11, 24, 22, 8);
  // Säule und Schale
  ctx.fillRect(-4.5, -8, 9, 21);
  ctx.beginPath();
  ctx.moveTo(-22, -11);
  ctx.lineTo(22, -11);
  ctx.quadraticCurveTo(18, -1, 0, -1);
  ctx.quadraticCurveTo(-18, -1, -22, -11);
  ctx.closePath();
  ctx.fill();
  // das Wasser fällt über den Rand der Schale ins Becken
  ctx.lineWidth = 4.5;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 21, -11);
    ctx.bezierCurveTo(s * 28, -10, s * 30, -3, s * 30, 6);
    ctx.stroke();
  }
  // der Strahl über der Schale und seine Krone
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(0, -29);
  ctx.stroke();
  ctx.lineWidth = 4;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.quadraticCurveTo(s * 8, -33, s * 11, -20);
    ctx.stroke();
  }
  ctx.restore();
}
