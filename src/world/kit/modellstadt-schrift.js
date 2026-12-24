// Die Beschriftung der SkylineTV-LIVE-Stadt: alle Tafeln, Ladenschilder und Straßennamen in einem einzigen Bild, damit die
// ganze Stadt dafür einen Zeichenaufruf braucht (modellstadt-leben.js setzt die Felder zusammen). FELDER nennt je Feld
// Größe (Bildpunkte) und Zeichnung; die Fundstellen im Wissensarchiv stehen dabei, ausführlich in INSIDER.md
// („SkylineTV-LIVE-Stadt“). Hamburg = https://youtu.be/s-PawEX72hw (29.03.2018).
import { FONT, PAL, fitFont, textMaterial } from './citycore.js';
import { schriftFeld } from '../../schrift.js';
import { strassenNamen, STRASSEN_ZIEL } from './modellstadt.js';

const KREIDE = '#f4efe4';
const TINTE = '#2a2a30';
const WEISS = '#f7f5ee';
const BLAU = '#1f5fae';
const GELB = '#ffd23f';
const ROT = '#e5483a';
const GRUEN = '#2f8f4e';
const STAHL = '#4a4f57';
const STEIN = '#cfcabd';

/** So viele Straßennamen liegen im Bild bereit (der Plan nimmt die ersten, modellstadt-plan.js schilderPlaetze). */
export const NAMEN = 56;

const mitte = (ctx, text, x, y, size, maxW, weight) => {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitFont(ctx, text, size, maxW, weight);
  ctx.fillText(text, x, y);
};
/** Tafel: Grund, Rand (im Abstand e, so breit wie r) und Zeilen [[Text, Mitte 0 … 1 der Höhe, Größe als Anteil, Farbe]]. */
const tafel = (grund, rand, zeilen, { e = 0.06, r = 0.04, weight } = {}) => (ctx, w, h) => {
  ctx.fillStyle = grund;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  if (rand) {
    ctx.strokeStyle = rand;
    ctx.lineWidth = Math.max(2, h * r);
    ctx.strokeRect(h * e, h * e, w - 2 * h * e, h - 2 * h * e);
  }
  for (const [text, y, size, farbe] of zeilen) {
    ctx.fillStyle = farbe;
    mitte(ctx, text, w / 2, h * y, h * size, w - h * (rand ? 0.42 : 0.24), weight);
  }
};
/** Pfeil von links (x) nach rechts, l lang; dir −1: nach links. */
const pfeil = (ctx, x, y, l, s, dir) => {
  ctx.beginPath();
  const k = dir;
  const a = k > 0 ? x : x + l;
  ctx.moveTo(a, y - s * 0.16);
  ctx.lineTo(a + k * (l - s * 0.5), y - s * 0.16);
  ctx.lineTo(a + k * (l - s * 0.5), y - s * 0.46);
  ctx.lineTo(a + k * l, y);
  ctx.lineTo(a + k * (l - s * 0.5), y + s * 0.46);
  ctx.lineTo(a + k * (l - s * 0.5), y + s * 0.16);
  ctx.lineTo(a, y + s * 0.16);
  ctx.closePath();
  ctx.fill();
};
/** Schriftzug „SkylineTV-LIVE-Stadt“ mit dem roten LIVE, Mitte (x, y), Größe s, höchstens maxW breit. */
const schriftzug = (ctx, x, y, s, maxW, farbe) => {
  const teile = ['SkylineTV-', 'LIVE', '-Stadt'];
  let g = s;
  const breite = () => {
    ctx.font = `bold ${g}px ${FONT}`;
    return teile.map((t) => ctx.measureText(t).width);
  };
  let b = breite();
  while (b[0] + b[1] + b[2] + g * 0.3 > maxW && g > 10) {
    g -= 1;
    b = breite();
  }
  const pad = g * 0.15;
  let cx = x - (b[0] + b[1] + b[2] + 2 * pad) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = farbe;
  ctx.fillText(teile[0], cx, y);
  cx += b[0];
  ctx.fillStyle = ROT;
  ctx.fillRect(cx, y - g * 0.52, b[1] + 2 * pad, g * 0.98);
  ctx.fillStyle = WEISS;
  ctx.fillText(teile[1], cx + pad, y);
  cx += b[1] + 2 * pad;
  ctx.fillStyle = farbe;
  ctx.fillText(teile[2], cx, y);
};

/** Banane, s hoch, um a gedreht (die lustige Tapete im Studio, https://youtu.be/tzqvhAvMlH4?t=131, modellstadt-szenen.js tapete). */
const banane = (ctx, x, y, s, a) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = GELB;
  ctx.beginPath();
  ctx.moveTo(-s * 0.46, -s * 0.2);
  ctx.quadraticCurveTo(-s * 0.1, s * 0.5, s * 0.44, s * 0.02);
  ctx.quadraticCurveTo(s * 0.5, -s * 0.06, s * 0.42, -s * 0.1);
  ctx.quadraticCurveTo(-s * 0.02, s * 0.14, -s * 0.36, -s * 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = TINTE;
  ctx.fillRect(-s * 0.47, -s * 0.29, s * 0.1, s * 0.1);
  ctx.fillRect(s * 0.41, -s * 0.1, s * 0.07, s * 0.1);
  ctx.restore();
};
/** Häuschen als Umriss (Bauplan, Titelbild des Hefts): Fuß bei (x, y), Breite w, Wandhöhe h. */
const haeuschen = (ctx, x, y, w, h, dach) => {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.lineTo(x - w / 2, y - h);
  ctx.lineTo(x, y - h - dach);
  ctx.lineTo(x + w / 2, y - h);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
};

/**
 * Titel des Sammelhefts (Hamburg 4:51:32 bis 4:52:18: „Folge zu Folge bauen wir ein Haus“, „jedes Mal eine
 * Zeitschrift, bei der der Bauplan und die Einzelteile dazu“, statt 8,90 € sind es 7,90 €; „Man könnte das Studio
 * bauen“: also ist das Studio das erste Haus).
 */
const heft = (ctx, w, h) => {
  ctx.fillStyle = BLAU;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = KREIDE;
  ctx.fillRect(w * 0.05, h * 0.245, w * 0.9, h * 0.52);
  ctx.fillStyle = WEISS;
  mitte(ctx, 'Bau dir die', w / 2, h * 0.055, h * 0.052, w * 0.8);
  schriftzug(ctx, w / 2, h * 0.14, h * 0.085, w * 0.9, WEISS);
  mitte(ctx, 'Folge zu Folge bauen wir ein Haus', w / 2, h * 0.212, h * 0.036, w * 0.9);
  // Titelbild: das Studio als Bausatz, noch halb Plan (gestrichelt), halb Haus
  const y = h * 0.7;
  ctx.fillStyle = GELB;
  haeuschen(ctx, w * 0.5, y, w * 0.5, h * 0.2, h * 0.1);
  ctx.fill();
  ctx.fillStyle = ROT;
  ctx.beginPath();
  ctx.moveTo(w * 0.2, y - h * 0.195);
  ctx.lineTo(w * 0.5, y - h * 0.335);
  ctx.lineTo(w * 0.8, y - h * 0.195);
  ctx.lineTo(w * 0.8, y - h * 0.165);
  ctx.lineTo(w * 0.5, y - h * 0.3);
  ctx.lineTo(w * 0.2, y - h * 0.165);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = TINTE;
  ctx.fillRect(w * 0.31, y - h * 0.15, w * 0.15, h * 0.09);
  ctx.fillRect(w * 0.54, y - h * 0.13, w * 0.12, h * 0.13);
  ctx.fillStyle = KREIDE;
  ctx.fillRect(w * 0.325, y - h * 0.142, w * 0.12, h * 0.074);
  banane(ctx, w * 0.385, y - h * 0.105, h * 0.06, -0.2);
  ctx.strokeStyle = BLAU;
  ctx.lineWidth = Math.max(2, w * 0.008);
  ctx.setLineDash?.([w * 0.03, w * 0.02]);
  ctx.strokeRect(w * 0.16, y - h * 0.38, w * 0.68, h * 0.42);
  ctx.setLineDash?.([]);
  // die Kante mit dem Heft
  ctx.fillStyle = ROT;
  ctx.fillRect(-4, h * 0.785, w + 8, h * 0.095);
  ctx.fillStyle = WEISS;
  mitte(ctx, 'Heft 1: Das Studio', w / 2, h * 0.834, h * 0.06, w * 0.9);
  mitte(ctx, 'mit Bauplan und Einzelteilen', w * 0.36, h * 0.94, h * 0.034, w * 0.62, 'normal');
  ctx.fillStyle = GELB;
  ctx.beginPath();
  ctx.arc(w * 0.82, h * 0.925, h * 0.062, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TINTE;
  mitte(ctx, '7,90 €', w * 0.82, h * 0.918, h * 0.038, h * 0.11);
  mitte(ctx, 'statt 8,90 €', w * 0.82, h * 0.948, h * 0.017, h * 0.105, 'normal');
};
/** Der Bauplan dazu: weiße Linien auf Blau. */
const bauplan = (ctx, w, h) => {
  ctx.fillStyle = BLAU;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.strokeStyle = WEISS;
  ctx.lineWidth = Math.max(1.5, h * 0.012);
  ctx.strokeRect(w * 0.04, h * 0.05, w * 0.92, h * 0.9);
  haeuschen(ctx, w * 0.3, h * 0.78, w * 0.34, h * 0.3, h * 0.2);
  ctx.stroke();
  ctx.strokeRect(w * 0.18, h * 0.55, w * 0.08, h * 0.1);
  ctx.strokeRect(w * 0.34, h * 0.55, w * 0.08, h * 0.23);
  for (const [x, y, ww, hh] of [[0.58, 0.32, 0.15, 0.2], [0.77, 0.32, 0.15, 0.2], [0.58, 0.58, 0.34, 0.2]]) ctx.strokeRect(w * x, h * y, w * ww, h * hh);
  ctx.fillStyle = WEISS;
  mitte(ctx, 'Bauplan: Das Studio', w / 2, h * 0.16, h * 0.13, w * 0.86);
  mitte(ctx, '1', w * 0.655, h * 0.42, h * 0.1, w * 0.1);
  mitte(ctx, '2', w * 0.845, h * 0.42, h * 0.1, w * 0.1);
  mitte(ctx, '3', w * 0.75, h * 0.68, h * 0.1, w * 0.1);
  mitte(ctx, 'fertig in Folge 1', w / 2, h * 0.87, h * 0.075, w * 0.8, 'normal');
};
/** Das Mischpult im „riesigen Center“ des Sprachstudios: „über 120 Schalthebel“ (https://youtu.be/hwIbo9D8WAI?t=90). */
const hebel = (ctx, w, h) => {
  ctx.fillStyle = TINTE;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  const nx = 25;
  const ny = 5;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.7) / (nx + 0.4)) * w;
      const y = ((j + 0.62) / (ny + 0.24)) * h;
      ctx.fillStyle = STAHL;
      ctx.fillRect(x - w * 0.002, y - h * 0.07, w * 0.004, h * 0.14);
      ctx.fillStyle = [ROT, GELB, WEISS, GRUEN][(i * 3 + j) % 4];
      ctx.fillRect(x - w * 0.012, y - h * 0.055 + (((i * 5 + j * 3) % 7) / 7) * h * 0.09, w * 0.024, h * 0.03);
    }
  }
};
/** Die vier Monitore darüber (dieselbe Stelle), jeder mit einer Tonspur. */
const monitore = (ctx, w, h) => {
  ctx.fillStyle = TINTE;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  for (let i = 0; i < 4; i++) {
    const x = (i + 0.06) * (w / 4);
    const b = (w / 4) * 0.88;
    ctx.fillStyle = [BLAU, GRUEN, BLAU, GRUEN][i];
    ctx.fillRect(x, h * 0.1, b, h * 0.8);
    ctx.fillStyle = i % 2 ? GELB : WEISS;
    for (let k = 0; k < 16; k++) {
      const a = h * (0.08 + 0.5 * Math.abs(Math.sin(k * 1.7 + i * 2.1) * Math.sin(k * 0.4 + i)));
      ctx.fillRect(x + ((k + 0.5) / 16) * b - b * 0.018, h * 0.5 - a / 2, b * 0.036, a);
    }
  }
};
/** „dann muss ich Sie verpixeln“ (https://youtu.be/3Bz2WAeyeXI?t=634): die Schauwand der DSGVO GmbH & Co. KG. */
const pixel = (ctx, w, h) => {
  const farben = ['#c9a877', '#e8cfa0', '#e0ac7e', '#8a5a3c', '#f2c9a0', '#6b4a36', STEIN, '#9fcee0'];
  const n = 12;
  const m = 10;
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      // zwei grobe Gesichter hinter dem Raster: heller Kopf, dunkles Haar, blasser Grund
      const u = ((i % 6) - 2.5) / 2.6;
      const v = (j - 5) / 4.6;
      const r = u * u + v * v;
      const k = (i * 13 + j * 29 + ((i * j) % 5)) % 3;
      const c = r > 1 ? [7, 6, 7][k] : v < -0.45 ? [3, 5, 3][k] : [4, 1, 0][k];
      ctx.fillStyle = farben[c];
      ctx.fillRect((i / n) * w - 0.5, (j / m) * h - 0.5, w / n + 1, h / m + 1);
    }
  }
};
/** „Fliegengitter“ (Hamburg 3:13:28, woraus im Miniatur Wunderland die Berge sind). */
const gitter = (ctx, w, h) => {
  ctx.fillStyle = STEIN;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = STAHL;
  const n = 16;
  for (let i = 0; i <= n; i++) {
    ctx.fillRect((i / n) * w - 1.2, -4, 2.4, h + 8);
    ctx.fillRect(-4, (i / n) * h - 1.2, w + 8, 2.4);
  }
};
const wegweiser = (dir) => (ctx, w, h) => {
  ctx.fillStyle = GELB;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.strokeStyle = TINTE;
  ctx.lineWidth = h * 0.06;
  ctx.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h - h * 0.14);
  ctx.fillStyle = TINTE;
  const l = h * 0.72;
  pfeil(ctx, dir > 0 ? w - h * 0.24 - l : h * 0.24, h / 2, l, h * 0.62, dir);
  mitte(ctx, 'Zum nächsten Wegweiser', w / 2 - dir * h * 0.42, h / 2 + h * 0.03, h * 0.46, w - h * 1.6);
};
/** Seitenwand der Hochbahn: der Name auf dem roten Band. */
const zugseite = (ctx, w, h) => {
  ctx.fillStyle = ROT;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = WEISS;
  mitte(ctx, 'SkylineTV-LIVE-Hochbahn', w / 2, h * 0.53, h * 0.72, w * 0.94);
};
/** Zugziel in einem Fenster jeder Seite, in Leuchtschrift. */
const zugziel = (ctx, w, h) => {
  ctx.fillStyle = TINTE;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = GELB;
  mitte(ctx, 'Schattenbahnhof', w / 2, h * 0.53, h * 0.66, w * 0.92);
};

/** Etikett der Bananensaftflasche, die neben dem Modellbauer steht. */
const etikett = (ctx, w, h) => {
  ctx.fillStyle = KREIDE;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  banane(ctx, w * 0.5, h * 0.3, h * 0.62, 0.1);
  ctx.fillStyle = TINTE;
  mitte(ctx, 'Bananensaft', w / 2, h * 0.76, h * 0.34, w * 0.94);
};

/** Eichhörnchen als Umriss, s hoch, Füße bei (x, y), schaut nach links. */
const hoernchen = (ctx, x, y, s) => {
  const oval = (cx, cy, a, c, w = 0) => {
    ctx.beginPath();
    ctx.ellipse(x + cx * s, y - cy * s, a * s, c * s, w, 0, Math.PI * 2);
    ctx.fill();
  };
  oval(0.3, 0.42, 0.13, 0.4, 0.35);
  oval(0.36, 0.78, 0.15, 0.17, 0);
  oval(0, 0.3, 0.17, 0.28, 0.12);
  oval(-0.12, 0.66, 0.15, 0.13, 0);
  oval(-0.02, 0.06, 0.2, 0.06, 0);
  ctx.beginPath();
  ctx.moveTo(x - 0.1 * s, y - 0.74 * s);
  ctx.lineTo(x - 0.03 * s, y - 0.98 * s);
  ctx.lineTo(x + 0.03 * s, y - 0.7 * s);
  ctx.closePath();
  ctx.fill();
};
/**
 * Graz, 14.09.2017 (https://youtu.be/8L9Rw61VUUk?t=792): „Wie ich das mit dem Internet mache? Oha.“ … „Ah, ganz schwierig.
 * Wie soll ich das zusammenfassen? Oh, guck mal. Ein Eichhörnchen.“ Darum bleibt die Zeichnung unfertig.
 */
const internet = (ctx, w, h) => {
  ctx.fillStyle = WEISS;
  ctx.fillRect(-4, -4, w + 8, h + 8);
  ctx.fillStyle = TINTE;
  mitte(ctx, 'Wie ich das mit dem', w / 2, h * 0.1, h * 0.115, w * 0.92);
  mitte(ctx, 'Internet mache?', w / 2, h * 0.23, h * 0.115, w * 0.92);
  ctx.fillStyle = ROT;
  mitte(ctx, 'Oha.', w * 0.86, h * 0.36, h * 0.13, w * 0.24);
  // vier Modems, ihre Leitungen laufen zusammen – und dann?
  ctx.strokeStyle = BLAU;
  ctx.lineWidth = Math.max(2, h * 0.012);
  const y0 = h * 0.385;
  for (let i = 0; i < 4; i++) {
    const y = y0 + i * h * 0.105;
    ctx.fillStyle = i % 2 ? ROT : GRUEN;
    ctx.fillRect(w * 0.07, y - h * 0.032, w * 0.1, h * 0.064);
    ctx.fillStyle = STAHL;
    ctx.fillRect(w * 0.17, y - h * 0.019, w * 0.028, h * 0.038);
    ctx.beginPath();
    ctx.moveTo(w * 0.205, y);
    ctx.quadraticCurveTo(w * 0.3, y, w * 0.4, y0 + h * 0.157);
    ctx.stroke();
  }
  ctx.strokeStyle = TINTE;
  ctx.strokeRect(w * 0.4, y0 + h * 0.06, w * 0.2, h * 0.2);
  ctx.fillStyle = TINTE;
  mitte(ctx, '?', w * 0.5, y0 + h * 0.165, h * 0.17, w * 0.18);
  ctx.setLineDash?.([w * 0.02, w * 0.02]);
  ctx.beginPath();
  ctx.moveTo(w * 0.61, y0 + h * 0.157);
  ctx.lineTo(w * 0.73, y0 + h * 0.157);
  ctx.stroke();
  ctx.setLineDash?.([]);
  ctx.fillStyle = '#c95a37';
  hoernchen(ctx, w * 0.84, h * 0.73, h * 0.27);
  ctx.fillStyle = TINTE;
  mitte(ctx, 'Oh, guck mal.', w / 2, h * 0.805, h * 0.1, w * 0.92);
  mitte(ctx, 'Ein Eichhörnchen.', w / 2, h * 0.92, h * 0.1, w * 0.92);
};
/** Herz um (x, y), s breit. */
const herz = (ctx, x, y, s) => {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.42);
  ctx.bezierCurveTo(x - s * 0.72, y - s * 0.02, x - s * 0.34, y - s * 0.56, x, y - s * 0.16);
  ctx.bezierCurveTo(x + s * 0.34, y - s * 0.56, x + s * 0.72, y - s * 0.02, x, y + s * 0.42);
  ctx.fill();
};

const FELDER = {
  // Hamburg 4:38:55 (die Stadt) und 2:50:52 („Ihr seid jetzt 1 zu 87“)
  anfang: [1480, 160, (ctx, w, h) => {
    tafel(KREIDE, ROT, [])(ctx, w, h);
    schriftzug(ctx, w / 2, h * 0.37, h * 0.5, w * 0.8, TINTE);
    ctx.fillStyle = TINTE;
    mitte(ctx, 'Ihr seid jetzt 1 zu 87', w / 2, h * 0.76, h * 0.24, w * 0.7);
  }],
  // 4:39:10: „und dann muss halt jedes Jahr angebaut werden“
  ende: [1480, 160, tafel(KREIDE, ROT, [['Hier muss jedes Jahr angebaut werden', 0.38, 0.42, TINTE], ['Noch fehlen ein paar Hundert Straßen', 0.76, 0.22, TINTE]])],
  // 2:54:19
  schattenbahnhof: [808, 140, tafel(BLAU, WEISS, [['Schattenbahnhof', 0.36, 0.46, WEISS], ['Hier können sich Züge ein bisschen ausruhen', 0.75, 0.22, WEISS]])],
  // 3:13:28 bis 3:13:38
  berg: [400, 57, tafel(KREIDE, TINTE, [['Berg aus Fliegengitter und Gips', 0.52, 0.5, TINTE]])],
  gitter: [96, 96, gitter],
  // 3:40:00 („deine Frage, die dich immer wieder beschäftigt“) und 3:22:26 („weil die nur umsteigen, wenn keiner guckt“)
  bahnhof: [680, 86, tafel(BLAU, null, [['Warum diese Hochbahn?', 0.53, 0.66, WEISS]])],
  umsteigen: [340, 104, tafel(BLAU, WEISS, [['Umsteigen nur,', 0.33, 0.3, WEISS], ['wenn keiner guckt', 0.67, 0.3, WEISS]])],
  zugseite: [640, 44, zugseite],
  zugziel: [300, 44, zugziel],
  heft: [420, 546, heft],
  bauplan: [320, 224, bauplan],
  etikett: [240, 122, etikett],
  folge: [480, 72, tafel(KREIDE, ROT, [['Folge zu Folge bauen wir ein Haus', 0.53, 0.42, TINTE]])],
  // die Fahnen an den Laternen (modellstadt-leben.js)
  live: [180, 78, tafel(ROT, WEISS, [['LIVE', 0.53, 0.66, WEISS]])],
  // „Bananen-Studio“ (tzqvhAvMlH4 2:11), Sprachstudio (hwIbo9D8WAI 1:30)
  studio: [500, 82, tafel(GELB, TINTE, [['Bananen-Studio', 0.53, 0.62, TINTE]])],
  sprach: [400, 63, tafel(ROT, null, [['Sprachstudio', 0.53, 0.66, WEISS]])],
  hebel: [350, 100, hebel],
  monitore: [320, 72, monitore],
  hebelzahl: [300, 44, tafel(KREIDE, null, [['über 120 Schalthebel', 0.53, 0.62, TINTE]])],
  // https://youtu.be/SrPchdojOIc?t=700
  video: [320, 120, tafel(WEISS, BLAU, [['Dieser Bereich wird videoüberwacht,', 0.36, 0.2, BLAU], ['und zwar von uns.', 0.66, 0.24, BLAU]])],
  // https://youtu.be/04er2kAqm-0?t=13
  falsch: [400, 70, tafel(ROT, WEISS, [['Die falsche Bude', 0.53, 0.56, WEISS]])],
  andere: [400, 70, tafel(BLAU, WEISS, [['Die andere Bude', 0.53, 0.56, WEISS]])],
  // Hamburg 2:20:11 und 2:22:44: das „Wurstauto“
  wurst: [300, 60, tafel(GELB, null, [['Wurstauto', 0.53, 0.7, TINTE]])],
  // 2:10:24 bis 2:10:59: der Angler zieht auf Knopfdruck den Stöpsel aus dem See
  petri: [280, 63, tafel(BLAU, WEISS, [['Petri Heil!', 0.53, 0.6, WEISS]])],
  knopf: [240, 59, tafel(GRUEN, WEISS, [['Bitte drücken', 0.53, 0.56, WEISS]])],
  // 2:48:58: „Da war irgendwo eine Oma auf dem Gabelstapler anscheinend.“
  oma: [306, 109, tafel(GELB, TINTE, [['Vorsicht,', 0.28, 0.26, TINTE], ['Oma auf dem Gabelstapler', 0.64, 0.26, TINTE]])],
  // 2:48:28 bis 2:48:43: der Feuerwehreinsatz am Space Shuttle, „denn da ist ein Alien drin“
  alien: [460, 74, tafel(ROT, WEISS, [['Da ist ein Alien drin!', 0.53, 0.58, WEISS]])],
  feuerwehr: [300, 38, tafel(KREIDE, null, [['FEUERWEHR', 0.54, 0.76, ROT]])],
  // 0:14:17: „Hamburg hat eine sehr hohe Pollerdichte“
  poller: [320, 98, tafel(BLAU, WEISS, [['Sehr hohe', 0.32, 0.34, WEISS], ['Pollerdichte', 0.68, 0.34, WEISS]])],
  // https://youtu.be/5UPO34y5bkY?t=68 („wir wussten ja nicht, dass hier zwei stehen“)
  tanne: [400, 69, tafel(ROT, WEISS, [['Der allerletzte Weihnachtsbaum', 0.53, 0.5, WEISS]])],
  // https://youtu.be/5UPO34y5bkY?t=150, der Zettel aus einem seiner selbst bedruckten Glückskekse
  // (etwas nach links gerückt: Rechts steckt der Zettel im Keks)
  platzhalter: [480, 160, (ctx, w, h) => {
    tafel(WEISS, null, [])(ctx, w, h);
    ctx.fillStyle = TINTE;
    mitte(ctx, 'Dies ist ein Platzhalter,', w * 0.465, h * 0.34, h * 0.25, w * 0.84);
    mitte(ctx, 'bitte nicht vorlesen.', w * 0.465, h * 0.68, h * 0.25, w * 0.84);
  }],
  // https://youtu.be/HsdGNQONajg
  toiletten: [400, 69, tafel(BLAU, WEISS, [['Toiletten mit Fenstern', 0.53, 0.56, WEISS]])],
  // https://youtu.be/8XKioZT76RU?t=1
  buersten: [480, 89, tafel(KREIDE, ROT, [['Bürsten-Wunderland', 0.38, 0.48, ROT], ['Wir haben alle Bürsten da.', 0.76, 0.26, TINTE]])],
  // https://youtu.be/sczCF5oOubM?t=6517
  baeckerei: [460, 74, tafel(GELB, null, [['Die freundliche Bäckerei', 0.53, 0.56, TINTE]])],
  // https://youtu.be/00_TUR7pJ64?t=128 („Klingt so, als hätten sie nur ein Buch“)
  buch: [400, 73, tafel(GRUEN, null, [['Das eine Buch', 0.53, 0.62, WEISS]])],
  // https://youtu.be/i18ttNga9wE?t=14230
  dsgvo: [460, 74, tafel(TINTE, null, [['DSGVO GmbH & Co. KG', 0.53, 0.58, WEISS]])],
  pixel: [240, 200, pixel],
  wegweiserR: [350, 60, wegweiser(1)],
  wegweiserL: [350, 60, wegweiser(-1)],
  // die Server-Farm (modellstadt-serverfarm.js). https://youtu.be/XRwjv__9TuI?t=8001, C5ClUjzA9pI 3:15
  sfRechner: [1000, 120, tafel(KREIDE, ROT, [['So viele Rechner brauchen wir,', 0.31, 0.37, TINTE], ['um den Livestream zu ermöglichen.', 0.7, 0.37, TINTE]], { e: 0.05, r: 0.035 })],
  sfModems: [340, 130, tafel(GRUEN, WEISS, [['28 von diesen Dingern', 0.34, 0.24, WEISS], ['Ups, Hälfte wieder kaputt.', 0.68, 0.2, GELB]])],
  sfInternet: [470, 420, internet],
  // XuR-yL3Ily0 3:17:20 und 3:19:24
  sfLuefter: [220, 165, tafel(WEISS, null, [['Der zieht', 0.17, 0.23, BLAU], ['auch, das', 0.4, 0.23, BLAU], ['ist nicht', 0.63, 0.23, BLAU], ['nur Deko', 0.85, 0.23, BLAU]])],
  sfKabel: [330, 150, tafel(GELB, TINTE, [['Das geht wieder rein,', 0.26, 0.2, TINTE], ['aber es sieht einfach', 0.5, 0.2, TINTE], ['geil aus', 0.76, 0.24, ROT]])],
  // C5ClUjzA9pI 4:39: wofür die Rechner im großen Schrank sind
  sfLive: [240, 40, tafel(ROT, null, [['LIVE-BEREICH', 0.54, 0.72, WEISS]])],
  sfEinblendungen: [240, 40, tafel(BLAU, null, [['EINBLENDUNGEN', 0.54, 0.72, WEISS]])],
  sfStream: [240, 40, tafel(GRUEN, null, [['STREAM SELBST', 0.54, 0.72, WEISS]])],
  // MxbZsz6V8Lo 25:28
  sfTopf: [290, 150, tafel(KREIDE, BLAU, [['Da kommen alle Tools', 0.25, 0.17, TINTE], ['zusammen. Das wird', 0.5, 0.17, TINTE], ['einmal umgerührt.', 0.75, 0.17, TINTE]])],
  // hsQVikM5sw8 10:12
  sfEmpfang: [320, 150, tafel(BLAU, WEISS, [['EMPFANG', 0.28, 0.3, GELB], ['Der Empfang ist', 0.57, 0.18, WEISS], ['auf dem Server.', 0.78, 0.18, WEISS]])],
  // Podcast ptA5QyqOMfQ 1:44:40; die Silos nach den Themen, die er dort nennt, und BrunnenTV
  sfSpeicher: [460, 180, (ctx, w, h) => {
    tafel(BLAU, WEISS, [['Tausende von lustigen Momenten,', 0.24, 0.155, WEISS], ['archiviert und markiert.', 0.45, 0.155, WEISS]])(ctx, w, h);
    ctx.fillStyle = GELB;
    mitte(ctx, 'Der Server kennt sie alle', w * 0.46, h * 0.73, h * 0.19, w * 0.76);
    ctx.fillStyle = ROT;
    herz(ctx, w * 0.9, h * 0.72, h * 0.2);
  }],
  sfSchule: [230, 56, tafel(GELB, TINTE, [['Schule', 0.53, 0.62, TINTE]])],
  sfFeuerwehr: [230, 56, tafel(ROT, WEISS, [['Feuerwehr', 0.53, 0.62, WEISS]])],
  sfBrunnen: [230, 56, tafel(BLAU, WEISS, [['Brunnen', 0.53, 0.62, WEISS]])],
  // die Bots des Live-Bereichs (Wiki „Live-Bereich“), je einer in seinem Schrank
  ...Object.fromEntries([['nora', 'NORA'], ['james', 'JAMES'], ['claudia', 'CLAUDIA'], ['hugo', 'HUGO'], ['victoria', 'VICTORIA'], ['elise', 'ELISE'], ['volker', 'VOLKER'], ['guenther', 'GÜNTHER']].map(([key, name]) => ['sf-' + key, [170, 40, tafel(TINTE, null, [[name, 0.54, 0.74, WEISS]])]])),
};
// Straßenschilder: weiß auf Blau, darunter die Nummer der Straße („ungefähr 600 verschiedene Straßen“, 4:39:06)
const strasse = (name) => tafel(BLAU, WEISS, [[name, 0.53, 0.56, WEISS]], { e: 0.07, r: 0.05 });
const nummer = (n) => tafel(KREIDE, null, [[`Straße ${n} von ungefähr ${STRASSEN_ZIEL}`, 0.54, 0.7, TINTE]]);

/** Breite und Höhe des Bilds (Bildpunkte). */
export const SCHRIFTBILD = [2048, 2304];
const [BILD, HOCH] = SCHRIFTBILD;
const BREIT = 900;
const RAND = 8; // Luft zwischen zwei Feldern (die Verkleinerungen des Bilds mischen Nachbarn)
let plan = null;
/**
 * Aufteilung des Bilds, einmal gerechnet: erst die breitesten Felder (unter ihnen bliebe sonst viel leer), dann von hoch
 * nach niedrig, jedes an die tiefste Stelle der Oberkante, an der es Platz hat (kante: Stücke { x, w, y } von links nach
 * rechts).
 */
function feldplan() {
  if (plan) return plan;
  const namen = strassenNamen(NAMEN);
  const alle = [
    ...Object.entries(FELDER).map(([key, [w, h, mal]]) => ({ key, w, h, mal })),
    ...namen.map((name, i) => ({ key: 'strasse' + i, w: 270, h: 54, mal: strasse(name) })),
    ...namen.map((_, i) => ({ key: 'nummer' + i, w: 190, h: 22, mal: nummer(i + 1) })),
  ].sort((a, b) => (b.w > BREIT) - (a.w > BREIT) || b.h - a.h || b.w - a.w);
  const felder = new Map();
  let kante = [{ x: RAND, w: BILD - RAND, y: RAND }];
  let unten = 0;
  for (const f of alle) {
    const w = f.w + RAND;
    let best = null;
    for (let i = 0; i < kante.length; i++) {
      let y = 0;
      let breit = 0;
      for (let j = i; j < kante.length && breit < w; j++) {
        y = Math.max(y, kante[j].y);
        breit += kante[j].w;
      }
      if (breit >= w && (!best || y < best.y)) best = { x: kante[i].x, y };
    }
    felder.set(f.key, { ...f, x: best.x, y: best.y });
    const y1 = best.y + f.h + RAND;
    unten = Math.max(unten, y1);
    const neu = [];
    for (const k of kante) {
      const l = Math.max(0, Math.min(k.w, best.x - k.x));
      const r = Math.max(0, Math.min(k.w, k.x + k.w - (best.x + w)));
      if (l > 0) neu.push({ x: k.x, w: l, y: k.y });
      if (r > 0) neu.push({ x: k.x + k.w - r, w: r, y: k.y });
    }
    neu.push({ x: best.x, w, y: y1 });
    kante = neu.sort((p, q) => p.x - q.x);
  }
  if (unten > HOCH) throw new Error(`Beschriftung der Modellstadt: ${unten} statt höchstens ${HOCH} Bildpunkte hoch`);
  plan = { felder, hoehe: unten };
  return plan;
}
/** Bis zu welcher Höhe das Bild belegt ist (Prüfstand). */
export const schriftHoehe = () => feldplan().hoehe;
/** Alle Felder { key, x, y, w, h } (Prüfstand: nichts überlappt, nichts ragt hinaus). */
export const schriftFelder = () => [...feldplan().felder.values()].map(({ key, x, y, w, h }) => ({ key, x, y, w, h }));
const feld = (key) => {
  const f = feldplan().felder.get(key);
  if (!f) throw new Error('Beschriftung fehlt: ' + key);
  return f;
};
/** Breite zu Höhe eines Felds. */
export const schriftAspekt = (key) => feld(key).w / feld(key).h;
/** Feld im Bild als [u0, v0, u1, v1] (v nach oben). */
export function schriftUV(key) {
  const f = feld(key);
  return [f.x / BILD, 1 - (f.y + f.h) / HOCH, (f.x + f.w) / BILD, 1 - f.y / HOCH];
}

/** Das Material mit dem Bild (einmal je Baukasten; der letzte Ort, der es freigibt, nimmt es mit, citycore.js release). */
export function schriftMaterial(core) {
  return textMaterial(core, 'modellstadt', BILD, HOCH, (ctx) => {
    ctx.fillStyle = KREIDE;
    ctx.fillRect(0, 0, BILD, HOCH);
    for (const f of feldplan().felder.values()) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(f.x - RAND / 2, f.y - RAND / 2, f.w + RAND, f.h + RAND);
      ctx.clip();
      ctx.translate(f.x, f.y);
      f.mal(ctx, f.w, f.h);
      ctx.restore();
      schriftFeld(ctx, f.x, f.y, f.w, f.h);
    }
  });
}

/**
 * Tafel mit dem Feld key, Mitte (x, y, z), um ry gedreht (0: schaut nach +z), w breit: baut ihren Körper mit Rand in den
 * Eimer F und gibt ihren Eintrag für info.schrift zurück: { key, x, y, z (Mitte), ry, w (Breite; die Höhe folgt aus dem
 * Feld, wenn h fehlt) }. Die Schrift aller Stücke setzt modellstadt-leben.js zu einem Netz zusammen.
 */
export function brett(b, key, x, y, z, w, { rand = PAL.darkMetal, tief = 0.12, luft = 0.07, ry = 0 } = {}) {
  const h = w / schriftAspekt(key);
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  b.at(x, y, z, ry, () => {
    b.F.box(0, -h / 2 - luft, -tief / 2, w + 2 * luft, h + 2 * luft, tief, rand);
  });
  const e = 0.03;
  return { key, x: x + s * e, y, z: z + c * e, ry, w };
}
