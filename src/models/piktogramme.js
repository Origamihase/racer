// Kleine Bilder für die Aufschriften der Fahrzeuge (models/aufschriften.js) und die Schilder und Plakate der Orte
// (world/kit/schilder.js): der Mülleimer mit drei Öffnungen, die Toilette mit Fenster, der Burrito … Jedes zeichnet sich
// in einem Kasten der Kantenlänge 1 um den Ursprung (y nach unten) aus wenigen flachen Formen, passend zur stilisierten
// Welt.
import { wort } from '../aufschriften/sprachen.js';
import { PAL } from '../world/kit/palette.js';

const TAU = Math.PI * 2;

// Zeichenhilfen: Vieleck, Rechteck (r: Rundung der Ecken), Kreis oder Ellipse, Linienzug
function eck(c, farbe, punkte) {
  c.fillStyle = farbe;
  c.beginPath();
  punkte.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}
function weg(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
function kasten(c, farbe, x, y, w, h, r = 0) {
  c.fillStyle = farbe;
  if (r) {
    weg(c, x, y, w, h, r);
    c.fill();
  } else c.fillRect(x, y, w, h);
}
function rund(c, farbe, x, y, rx, ry = rx, dreh = 0) {
  c.fillStyle = farbe;
  c.beginPath();
  c.ellipse(x, y, rx, ry, dreh, 0, TAU);
  c.fill();
}
function strich(c, farbe, breite, punkte) {
  c.strokeStyle = farbe;
  c.lineWidth = breite;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  punkte.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function bogen(c, farbe, breite, x, y, r, a0, a1) {
  c.strokeStyle = farbe;
  c.lineWidth = breite;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
}
function zeichen(c, farbe, text, x, y, hoch, schrift = '900 1px "Arial Black", Arial, sans-serif') {
  // Schrift in voller Größe setzen und verkleinern (ein Maß von 1 px verschluckt der Browser)
  c.save();
  c.translate(x, y);
  c.scale(hoch / 100, hoch / 100);
  const dort = wort(text);
  c.fillStyle = farbe;
  c.font = schrift.replace('1px', '100px');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // (in einer anderen Sprache ist das Wort oft länger: Dann wird es kleiner, bis es in dieselbe Tür passt)
  if (dort !== text) {
    const k = Math.min(1, (1.35 * c.measureText(text).width) / c.measureText(dort).width);
    c.scale(k, k);
  }
  c.fillText(dort, 0, 0);
  c.restore();
}

/** Farbe 0xrrggbb als '#rrggbb' für eine Leinwand. */
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
/** Ist die Farbe '#rrggbb' dunkel? (Schrift und Schmuck darauf dann hell) */
export function dunkel(hex) {
  const n = parseInt(hex.slice(1), 16);
  return 0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255) < 130;
}
/** Farbe '#rrggbb' um k (−1 … 1) nach Schwarz oder Weiß gerückt, als rgb(). */
export function ton(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const z = k < 0 ? 0 : 255;
  const f = (v) => Math.round(v + (z - v) * Math.abs(k));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
// Farben aus der Palette der Welt (world/kit/palette.js), dazu fünf eigene: Pink und Violett hat sie nicht
const F = {
  tinte: css(PAL.ink), weiss: css(PAL.marking), tann: css(PAL.conifer[1]), tannTief: css(PAL.fir),
  gruen: css(PAL.signGreen), laub: css(PAL.crown[0]), laubTief: css(PAL.crown[2]), minze: css(PAL.awning[2]),
  gelb: css(PAL.signYellow), gold: css(PAL.awning[3]), sonne: css(PAL.blossom[2]), feld: css(PAL.field[1]),
  creme: css(PAL.haze), sand: css(PAL.wall[0]), honig: css(PAL.wall[1]), haut: css(PAL.wall[2]),
  blau: css(PAL.awning[1]), himmel: css(PAL.skyTop), eis: css(PAL.skyHorizon), glas: css(PAL.glass),
  schiefer: css(PAL.glassDark), nacht: css(PAL.marine), wasser: css(PAL.water), petrol: css(PAL.patina),
  rot: css(PAL.red), ziegel: css(PAL.roof[1]), dachrot: css(PAL.roof[0]), terrakotta: css(PAL.roof[2]),
  orange: css(PAL.orange), rost: css(PAL.rust), backstein: css(PAL.brick), holz: css(PAL.wood), erde: css(PAL.earth),
  braun: css(PAL.trunk), balken: css(PAL.timber), nuss: css(PAL.walnut), stahl: css(PAL.steel),
  granit: css(PAL.granite), grau: css(PAL.roof[3]), hell: css(PAL.sidewalk), birke: css(PAL.birch),
  rosa: css(PAL.blossom[0]),
  pink: '#f0568c', zucker: '#ff8fb8', beere: '#c2185b', violett: '#8b4cc8', lila: '#6a2fa0',
};

export const PIKTOGRAMME = {
  // Mülleimer A337: drei Öffnungen in drei Farben
  tonne(c) {
    kasten(c, F.tann, -0.4, -0.3, 0.8, 0.74, 0.06);
    kasten(c, F.gruen, -0.4, -0.3, 0.8, 0.2, 0.06);
    kasten(c, F.tannTief, -0.44, -0.44, 0.88, 0.17, 0.05);
    for (const [x, f] of [[-0.25, F.gelb], [0, F.blau], [0.25, F.birke]]) {
      kasten(c, f, x - 0.1, -0.04, 0.2, 0.4, 0.03);
      rund(c, F.tinte, x, 0.06, 0.07, 0.05);
    }
  },
  // vom Laster gefallen: ein Karton neben der offenen Ladefläche
  laster(c) {
    kasten(c, F.ziegel, -0.5, -0.32, 0.56, 0.42, 0.03);
    kasten(c, F.blau, -0.02, -0.1, 0.24, 0.2, 0.03);
    kasten(c, F.eis, 0.06, -0.06, 0.11, 0.09);
    for (const x of [-0.36, -0.2, 0.12]) {
      rund(c, F.tinte, x, 0.13, 0.075);
      rund(c, F.hell, x, 0.13, 0.03);
    }
    c.save();
    c.translate(0.32, 0.24);
    c.rotate(0.35);
    kasten(c, F.holz, -0.13, -0.11, 0.26, 0.22);
    kasten(c, F.braun, -0.02, -0.11, 0.04, 0.22);
    c.restore();
    strich(c, F.tinte, 0.02, [[0.3, -0.14], [0.34, -0.02]]);
    strich(c, F.tinte, 0.02, [[0.42, -0.1], [0.43, 0.02]]);
  },
  // fertige Höhle aus Decken mit Eingang
  hoehle(c) {
    eck(c, F.terrakotta, [[-0.48, 0.4], [-0.2, -0.24], [0.02, -0.4], [0.26, -0.2], [0.48, 0.4]]);
    eck(c, F.gold, [[-0.2, -0.24], [0.02, -0.4], [0.02, 0.4], [-0.3, 0.4]]);
    eck(c, F.nuss, [[-0.14, 0.4], [-0.04, 0.02], [0.06, -0.04], [0.16, 0.04], [0.24, 0.4]]);
    rund(c, F.sonne, 0.0, 0.2, 0.022);
    rund(c, F.sonne, 0.09, 0.2, 0.022);
    for (const [x, y] of [[-0.3, 0.2], [0.34, 0.18], [0.24, -0.06]]) rund(c, F.creme, x, y, 0.035);
  },
  bonbon(c) {
    eck(c, F.beere, [[-0.24, 0], [-0.5, -0.2], [-0.44, 0], [-0.5, 0.2]]);
    eck(c, F.beere, [[0.24, 0], [0.5, -0.2], [0.44, 0], [0.5, 0.2]]);
    rund(c, F.pink, 0, 0, 0.28);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.rotate((i * TAU) / 3 + 0.3);
      c.fillStyle = F.weiss;
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 0.28, 0, 0.62);
      c.closePath();
      c.fill();
      c.restore();
    }
    rund(c, F.rosa, -0.1, -0.12, 0.05, 0.035, -0.6);
  },
  tanne(c) {
    kasten(c, F.balken, -0.05, 0.3, 0.1, 0.16);
    eck(c, F.tann, [[-0.36, 0.32], [0, -0.06], [0.36, 0.32]]);
    eck(c, F.laubTief, [[-0.29, 0.1], [0, -0.24], [0.29, 0.1]]);
    eck(c, F.gruen, [[-0.2, -0.12], [0, -0.42], [0.2, -0.12]]);
    for (const [x, y, f] of [[-0.14, 0.22, F.rot], [0.12, 0.2, F.gelb], [0, 0.02, F.rot], [-0.08, -0.16, F.gelb], [0.2, 0.28, F.himmel]]) rund(c, f, x, y, 0.035);
    stern(c, F.gelb, 0, -0.42, 0.09);
  },
  // Glückskeks mit Zettel
  keks(c) {
    c.fillStyle = F.orange;
    c.beginPath();
    c.moveTo(-0.46, 0.12);
    c.quadraticCurveTo(-0.42, -0.36, 0.0, -0.32);
    c.quadraticCurveTo(0.42, -0.36, 0.46, 0.12);
    c.quadraticCurveTo(0.3, 0.3, 0.06, 0.12);
    c.quadraticCurveTo(0, 0.04, -0.06, 0.12);
    c.quadraticCurveTo(-0.3, 0.3, -0.46, 0.12);
    c.fill();
    c.fillStyle = F.feld;
    c.beginPath();
    c.moveTo(-0.4, 0.02);
    c.quadraticCurveTo(-0.34, -0.3, 0, -0.27);
    c.quadraticCurveTo(-0.14, -0.1, -0.1, 0.08);
    c.quadraticCurveTo(-0.24, 0.18, -0.4, 0.02);
    c.fill();
    c.save();
    c.translate(0.16, 0.26);
    c.rotate(0.22);
    kasten(c, F.ziegel, -0.262, -0.092, 0.524, 0.184);
    kasten(c, F.weiss, -0.24, -0.07, 0.48, 0.14);
    for (const y of [-0.025, 0.025]) kasten(c, F.rot, -0.19, y - 0.01, 0.38, 0.02);
    c.restore();
  },
  // Stapel Visitenkarten
  karte(c) {
    for (let i = 4; i >= 0; i--) kasten(c, i % 2 ? F.glas : F.grau, -0.42 + i * 0.012, -0.16 + i * 0.07, 0.84, 0.4, 0.02);
    kasten(c, F.schiefer, -0.44, -0.24, 0.88, 0.46, 0.03);
    kasten(c, F.weiss, -0.42, -0.22, 0.84, 0.42, 0.02);
    rund(c, F.nacht, -0.25, -0.05, 0.085);
    kasten(c, F.nacht, -0.35, 0.05, 0.2, 0.08, 0.03);
    kasten(c, F.ziegel, -0.05, -0.12, 0.36, 0.06);
    for (const y of [0.0, 0.07]) kasten(c, F.stahl, -0.05, y, 0.28, 0.03);
  },
  // Toilettenhäuschen mit Fenster
  klo(c) {
    kasten(c, F.schiefer, -0.3, -0.42, 0.6, 0.88, 0.04);
    kasten(c, F.schiefer, -0.34, -0.48, 0.68, 0.12, 0.04);
    kasten(c, F.blau, -0.22, -0.32, 0.44, 0.74, 0.02);
    kasten(c, F.weiss, -0.13, -0.25, 0.26, 0.24, 0.02);
    kasten(c, F.eis, -0.11, -0.23, 0.22, 0.2);
    kasten(c, F.weiss, -0.012, -0.23, 0.024, 0.2);
    kasten(c, F.weiss, -0.11, -0.142, 0.22, 0.024);
    herz(c, F.weiss, 0, 0.12, 0.13);
    rund(c, F.gelb, 0.16, 0.26, 0.028);
  },
  // rote Autobahn bis zum Horizont
  autobahn(c) {
    rund(c, F.sonne, 0, -0.18, 0.2);
    kasten(c, F.laub, -0.48, -0.08, 0.96, 0.5);
    eck(c, F.rost, [[-0.4, 0.42], [-0.05, -0.08], [0.05, -0.08], [0.4, 0.42]]);
    for (const [y0, y1, b] of [[-0.02, 0.05, 0.008], [0.1, 0.2, 0.014], [0.27, 0.42, 0.022]]) eck(c, F.weiss, [[-b * 0.7, y0], [b * 0.7, y0], [b, y1], [-b, y1]]);
  },
  // Glas Zehensaft: fünf Zehen gucken heraus
  saft(c) {
    for (const [x, y, r] of [[-0.17, -0.27, 0.085], [-0.04, -0.29, 0.065], [0.06, -0.27, 0.055], [0.14, -0.24, 0.05], [0.21, -0.2, 0.042]]) {
      kasten(c, F.haut, x - r * 0.92, y, r * 1.84, 0.2);
      rund(c, F.haut, x, y, r);
      rund(c, F.creme, x, y - r * 0.35, r * 0.55, r * 0.42);
    }
    eck(c, F.eis, [[-0.3, -0.2], [0.3, -0.2], [0.23, 0.46], [-0.23, 0.46]]);
    eck(c, F.orange, [[-0.265, -0.1], [0.265, -0.1], [0.21, 0.43], [-0.21, 0.43]]);
    eck(c, F.gold, [[-0.265, -0.1], [-0.12, -0.1], [-0.1, 0.43], [-0.21, 0.43]]);
    strich(c, F.rot, 0.035, [[0.16, 0.2], [0.33, -0.36], [0.46, -0.4]]);
  },
  // Handtücher auf der Stange
  handtuch(c) {
    kasten(c, F.braun, -0.5, -0.4, 1, 0.05, 0.02);
    [[F.rot, -0.45], [F.gelb, -0.21], [F.minze, 0.03], [F.blau, 0.27]].forEach(([f, x], i) => {
      const lang = [0.72, 0.6, 0.76, 0.64][i];
      kasten(c, f, x, -0.42, 0.2, lang);
      for (const dy of [0.14, 0.09]) kasten(c, F.weiss, x, -0.42 + lang - dy, 0.2, 0.022);
    });
  },
  // Stuhl aus Wellpappe
  stuhl(c) {
    kasten(c, F.erde, -0.26, -0.46, 0.12, 0.92);
    kasten(c, F.holz, -0.26, -0.46, 0.5, 0.42, 0.02);
    for (let i = 0; i < 6; i++) kasten(c, F.erde, -0.22 + i * 0.075, -0.42, 0.025, 0.34);
    kasten(c, F.feld, -0.3, 0.0, 0.64, 0.12, 0.02);
    kasten(c, F.erde, 0.2, 0.12, 0.1, 0.34);
    for (let i = 0; i < 8; i++) kasten(c, F.erde, -0.27 + i * 0.075, 0.045, 0.035, 0.03);
  },
  rolle(c) {
    kasten(c, F.himmel, 0.0, -0.04, 0.42, 0.53, 0.02);
    kasten(c, F.birke, 0.02, -0.02, 0.38, 0.49);
    for (const y of [0.16, 0.32]) strich(c, F.glas, 0.016, [[0.05, y], [0.37, y]]);
    rund(c, F.himmel, -0.04, -0.04, 0.445, 0.405);
    rund(c, F.weiss, -0.04, -0.04, 0.42, 0.38);
    rund(c, F.eis, -0.04, -0.04, 0.32, 0.29);
    rund(c, F.weiss, -0.04, -0.04, 0.29, 0.26);
    rund(c, F.holz, -0.04, -0.04, 0.13, 0.12);
    rund(c, F.balken, -0.04, -0.04, 0.085, 0.078);
  },
  // Topfpflanze mit Sonnenbrille der Sponsoren: nur Topf und Blätter
  pflanze(c) {
    for (const [dx, dy, d] of [[-0.24, -0.14, -0.8], [0.24, -0.14, 0.8], [-0.13, -0.28, -0.35], [0.13, -0.28, 0.35], [0, -0.32, 0]]) {
      rund(c, F.gruen, dx, dy, 0.1, 0.24, d);
      strich(c, F.tann, 0.018, [[dx - Math.sin(d) * 0.18, dy + Math.cos(d) * 0.18], [dx + Math.sin(d) * 0.14, dy - Math.cos(d) * 0.14]]);
    }
    eck(c, F.dachrot, [[-0.24, 0.12], [0.24, 0.12], [0.17, 0.46], [-0.17, 0.46]]);
    kasten(c, F.terrakotta, -0.28, 0.04, 0.56, 0.12, 0.02);
    zeichen(c, F.weiss, '¼', 0, 0.31, 0.22);
  },
  // Steckdose im Gelb der Werbung, Stecker davor
  stecker(c) {
    kasten(c, F.grau, -0.505, -0.365, 0.51, 0.73, 0.07);
    kasten(c, F.weiss, -0.48, -0.34, 0.46, 0.68, 0.05);
    rund(c, F.hell, -0.25, 0, 0.18);
    rund(c, F.tinte, -0.25, -0.07, 0.035);
    rund(c, F.tinte, -0.25, 0.07, 0.035);
    strich(c, F.tinte, 0.05, [[0.28, 0], [0.4, 0], [0.44, 0.12], [0.44, 0.44]]);
    kasten(c, F.tinte, 0.08, -0.14, 0.22, 0.28, 0.04);
    for (const y of [-0.07, 0.07]) strich(c, F.granit, 0.04, [[0.08, y], [0.0, y]]);
    eck(c, F.rot, [[0.22, -0.46], [0.06, -0.24], [0.17, -0.24], [0.12, -0.17], [0.32, -0.32], [0.2, -0.32]]);
  },
  zahnrad(c) {
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * TAU) / 8);
      kasten(c, F.grau, -0.085, -0.46, 0.17, 0.2, 0.02);
      c.restore();
    }
    rund(c, F.grau, 0, 0, 0.35);
    rund(c, F.granit, 0, 0, 0.27);
    for (const [y, f] of [[-0.12, F.tinte], [-0.03, F.ziegel], [0.06, F.gold]]) kasten(c, f, -0.15, y, 0.3, 0.08);
  },
  // Überraschungstüte
  tuete(c) {
    bogen(c, F.lila, 0.035, -0.02, -0.24, 0.13, Math.PI, TAU);
    kasten(c, F.violett, -0.32, -0.24, 0.62, 0.7, 0.03);
    eck(c, F.lila, [[0.3, -0.24], [0.42, -0.16], [0.42, 0.4], [0.3, 0.46]]);
    zeichen(c, F.gelb, '?', -0.01, 0.12, 0.52);
    for (const [x, y, r] of [[-0.42, -0.34, 0.06], [0.4, -0.38, 0.07], [-0.45, 0.08, 0.045]]) stern(c, F.gold, x, y, r);
  },
  // Palette, hoch beladen
  palette(c) {
    kasten(c, F.erde, -0.48, 0.24, 0.96, 0.07);
    kasten(c, F.erde, -0.48, 0.4, 0.96, 0.06);
    for (const x of [-0.46, -0.07, 0.32]) kasten(c, F.balken, x, 0.31, 0.14, 0.09);
    const kisten = [F.orange, F.terrakotta, F.feld];
    let i = 0;
    for (const [y, xs] of [[0.04, [-0.42, -0.14, 0.14]], [-0.17, [-0.42, -0.14, 0.14]], [-0.38, [-0.3, -0.02]]]) {
      for (const x of xs) {
        kasten(c, kisten[i++ % 3], x, y, 0.27, 0.2, 0.015);
        kasten(c, F.weiss, x + 0.08, y + 0.06, 0.11, 0.07);
      }
    }
  },
  apfel(c) {
    strich(c, F.balken, 0.04, [[0, -0.2], [0.05, -0.42]]);
    rund(c, F.minze, 0.17, -0.35, 0.13, 0.06, -0.4);
    rund(c, F.rot, -0.13, 0.08, 0.26, 0.32);
    rund(c, F.rot, 0.13, 0.08, 0.26, 0.32);
    rund(c, F.rosa, -0.2, -0.06, 0.07, 0.11, 0.4);
  },
  // ---- Transporter ----
  besen(c) {
    c.save();
    c.rotate(0.5);
    kasten(c, F.erde, -0.03, -0.52, 0.06, 0.62, 0.02);
    kasten(c, F.rot, -0.12, 0.08, 0.24, 0.08, 0.02);
    eck(c, F.gelb, [[-0.12, 0.16], [0.12, 0.16], [0.2, 0.46], [-0.2, 0.46]]);
    for (const x of [-0.08, 0, 0.08]) strich(c, F.feld, 0.016, [[x, 0.18], [x * 1.6, 0.44]]);
    c.restore();
    for (const [x, y, a] of [[0.22, 0.3, 0.3], [0.38, 0.12, -0.5], [0.36, 0.42, 1]]) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      kasten(c, F.hell, -0.07, -0.05, 0.14, 0.1);
      c.restore();
    }
  },
  eimer(c) {
    bogen(c, F.granit, 0.03, 0, -0.08, 0.3, Math.PI, TAU);
    eck(c, F.wasser, [[-0.34, -0.08], [0.34, -0.08], [0.25, 0.44], [-0.25, 0.44]]);
    kasten(c, F.petrol, -0.37, -0.12, 0.74, 0.09, 0.03);
    for (const [x, y, r] of [[-0.18, -0.2, 0.12], [0.04, -0.24, 0.15], [0.22, -0.17, 0.1], [0.3, -0.36, 0.06], [-0.28, -0.4, 0.05]]) {
      rund(c, F.glas, x, y, r + 0.02);
      rund(c, F.weiss, x, y, r);
      rund(c, F.eis, x + r * 0.25, y + r * 0.25, r * 0.55);
    }
  },
  regner(c) {
    kasten(c, F.tann, -0.05, 0.02, 0.1, 0.34);
    kasten(c, F.tinte, -0.12, -0.08, 0.24, 0.12, 0.03);
    kasten(c, F.laub, -0.48, 0.34, 0.96, 0.1, 0.02);
    for (const s of [-1, 1]) {
      for (const [r, b] of [[0.22, 0.03], [0.36, 0.03]]) bogen(c, F.himmel, b, s * r, -0.08, r, s > 0 ? Math.PI : TAU - 1.25, s > 0 ? Math.PI + 1.25 : TAU);
    }
    for (const [x, y, f] of [[-0.34, 0.26, F.rot], [0.34, 0.26, F.gelb], [0.2, 0.28, F.pink], [-0.2, 0.28, F.gelb]]) {
      strich(c, F.tann, 0.02, [[x, 0.36], [x, y]]);
      rund(c, f, x, y, 0.05);
    }
  },
  bus(c) {
    kasten(c, F.rot, -0.48, -0.26, 0.96, 0.52, 0.07);
    for (let i = 0; i < 4; i++) kasten(c, F.eis, -0.42 + i * 0.21, -0.18, 0.17, 0.17, 0.02);
    kasten(c, F.weiss, -0.48, 0.07, 0.96, 0.05);
    for (const x of [-0.28, 0.28]) {
      rund(c, F.tinte, x, 0.27, 0.1);
      rund(c, F.hell, x, 0.27, 0.04);
    }
    for (const [x, y, f] of [[-0.3, -0.38, F.minze], [-0.05, -0.42, F.blau], [0.22, -0.37, F.beere], [0.4, -0.44, F.gold]]) rund(c, f, x, y, 0.04);
  },
  burrito(c) {
    c.save();
    c.rotate(-0.5);
    kasten(c, F.sand, -0.42, -0.16, 0.66, 0.34, 0.14);
    rund(c, F.feld, 0.22, 0.01, 0.1, 0.17);
    rund(c, F.balken, 0.23, 0.01, 0.075, 0.135);
    for (const [x, y, f] of [[0.24, -0.06, F.rot], [0.21, 0.04, F.minze], [0.26, 0.07, F.gelb]]) rund(c, f, x, y, 0.035);
    kasten(c, F.birke, -0.44, -0.18, 0.36, 0.38, 0.1);
    for (const x of [-0.34, -0.22]) strich(c, F.stahl, 0.018, [[x, -0.16], [x + 0.04, 0.18]]);
    c.restore();
  },
  klingel(c) {
    kasten(c, F.granit, -0.24, -0.42, 0.48, 0.84, 0.06);
    kasten(c, F.birke, -0.19, -0.37, 0.38, 0.74, 0.04);
    kasten(c, F.weiss, -0.13, -0.29, 0.26, 0.11);
    kasten(c, F.grau, -0.09, -0.25, 0.18, 0.03);
    rund(c, F.grau, 0, 0.08, 0.14);
    rund(c, F.ziegel, 0, 0.08, 0.1);
    for (const s of [-1, 1]) for (const r of [0.1, 0.19]) bogen(c, F.ziegel, 0.03, s * 0.28, 0.08, r, s > 0 ? -0.7 : Math.PI - 0.7, s > 0 ? 0.7 : Math.PI + 0.7);
  },
  karton(c) {
    eck(c, F.honig, [[-0.4, -0.12], [0, -0.28], [0.4, -0.12], [0, 0.04]]);
    eck(c, F.holz, [[-0.4, -0.12], [0, 0.04], [0, 0.46], [-0.4, 0.28]]);
    eck(c, F.erde, [[0.4, -0.12], [0, 0.04], [0, 0.46], [0.4, 0.28]]);
    eck(c, F.braun, [[-0.23, -0.05], [-0.17, -0.03], [0.23, -0.19], [0.17, -0.21]]);
    herz(c, F.ziegel, -0.2, 0.18, 0.14);
  },
  schild(c) {
    kasten(c, F.erde, -0.03, 0.02, 0.06, 0.48);
    kasten(c, F.grau, -0.445, -0.445, 0.89, 0.55, 0.05);
    kasten(c, F.weiss, -0.42, -0.42, 0.84, 0.5, 0.03);
    zeichen(c, F.beere, 'Dagegen!', 0, -0.22, 0.17, '700 1px "Comic Sans MS", "Comic Neue", "Chalkboard SE", cursive');
    for (const [x, w] of [[-0.3, 0.6], [-0.2, 0.4]]) kasten(c, F.hell, x, x < -0.25 ? -0.09 : -0.02, w, 0.025);
  },
  // Abrissbirne vor der Wand
  kugel(c) {
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) kasten(c, (x + y) % 2 ? F.dachrot : F.ziegel, -0.46 + x * 0.17 + (y % 2) * 0.05, -0.04 + y * 0.1, 0.16, 0.09);
    strich(c, F.tinte, 0.03, [[0.4, -0.5], [0.2, 0.06]]);
    rund(c, F.tinte, 0.16, 0.18, 0.2);
    rund(c, F.grau, 0.1, 0.11, 0.06, 0.045, -0.7);
    for (const [x, y] of [[-0.06, -0.12], [0.0, -0.2], [-0.16, -0.2]]) kasten(c, F.dachrot, x, y, 0.07, 0.05);
  },
  schere(c) {
    strich(c, F.granit, 0.06, [[-0.1, 0.14], [0.3, -0.42]]);
    strich(c, F.stahl, 0.06, [[0.1, 0.14], [-0.3, -0.42]]);
    rund(c, F.tinte, 0, 0, 0.035);
    for (const s of [-1, 1]) bogen(c, F.beere, 0.07, s * 0.19, 0.27, 0.13, 0, TAU);
  },
  // Taxischild mit Fragezeichen
  frage(c) {
    kasten(c, F.tinte, -0.36, 0.3, 0.72, 0.1, 0.03);
    eck(c, F.tinte, [[-0.445, 0.3], [-0.365, -0.385], [0.365, -0.385], [0.445, 0.3]]);
    eck(c, F.weiss, [[-0.42, 0.3], [-0.34, -0.36], [0.34, -0.36], [0.42, 0.3]]);
    for (let i = 0; i < 4; i++) kasten(c, F.tinte, -0.3 + i * 0.2, 0.18, 0.1, 0.1);
    zeichen(c, F.ziegel, '?', 0, -0.08, 0.5);
  },
  // Dönerspieß
  doener(c) {
    kasten(c, F.granit, -0.02, -0.5, 0.04, 1);
    kasten(c, F.grau, -0.24, 0.42, 0.48, 0.06, 0.02);
    eck(c, F.braun, [[-0.3, -0.36], [0.3, -0.36], [0.15, 0.36], [-0.15, 0.36]]);
    for (const [y, b] of [[-0.24, 0.27], [-0.1, 0.24], [0.04, 0.21], [0.18, 0.18]]) kasten(c, F.backstein, -b, y, b * 2, 0.045, 0.02);
    eck(c, F.nuss, [[0.12, -0.36], [0.3, -0.36], [0.15, 0.36], [0.05, 0.36]]);
  },
  laufband(c) {
    eck(c, F.tinte, [[-0.48, 0.42], [-0.44, 0.32], [0.36, 0.22], [0.42, 0.32]]);
    strich(c, F.granit, 0.05, [[0.36, 0.24], [0.46, -0.3], [0.3, -0.34]]);
    rund(c, F.sonne, 0.02, -0.36, 0.09);
    strich(c, F.wasser, 0.1, [[0.0, -0.2], [-0.05, 0.02]]);
    strich(c, F.nacht, 0.055, [[-0.05, 0.04], [0.1, 0.12], [0.06, 0.26]]);
    strich(c, F.nacht, 0.055, [[-0.05, 0.04], [-0.14, 0.16], [-0.3, 0.16]]);
    strich(c, F.sonne, 0.045, [[0.0, -0.18], [0.12, -0.08], [0.24, -0.14]]);
    strich(c, F.sonne, 0.045, [[0.0, -0.18], [-0.14, -0.1], [-0.2, 0.0]]);
  },
  rechnung(c) {
    const zettel = (r) => [[-0.28 - r, -0.46 - r], [0.28 + r, -0.46 - r], [0.28 + r, 0.42 + r], [0.21, 0.34 + r], [0.14, 0.42 + r], [0.07, 0.34 + r], [0, 0.42 + r], [-0.07, 0.34 + r], [-0.14, 0.42 + r], [-0.21, 0.34 + r], [-0.28 - r, 0.42 + r]];
    eck(c, F.grau, zettel(0.025));
    eck(c, F.weiss, zettel(0));
    for (const [y, w] of [[-0.34, 0.4], [-0.22, 0.3], [-0.12, 0.34], [-0.02, 0.26]]) kasten(c, F.stahl, -0.2, y, w, 0.035);
    kasten(c, F.minze, -0.2, 0.1, 0.4, 0.12, 0.02);
    zeichen(c, F.weiss, '= ?', 0, 0.162, 0.1);
  },
  watte(c) {
    eck(c, F.creme, [[-0.07, 0.08], [0.07, 0.08], [0.02, 0.5], [-0.02, 0.5]]);
    for (const [x, y, r, f] of [[-0.17, -0.04, 0.17, F.pink], [0.17, -0.04, 0.17, F.pink], [0, 0.02, 0.18, F.zucker], [-0.12, -0.24, 0.18, F.zucker], [0.13, -0.24, 0.18, F.rosa], [0, -0.33, 0.14, F.rosa]]) rund(c, f, x, y, r);
  },
  // --- Plakate und Kinoplakate in den Orten (world/kit/schilder.js) ---
  // „Adam rennt“: roter Schopf, im vollen Lauf
  laeufer(c) {
    for (const [y, x, w] of [[-0.18, -0.5, 0.2], [-0.02, -0.46, 0.14], [0.14, -0.5, 0.18]]) kasten(c, F.creme, x, y, w, 0.035, 0.015);
    strich(c, F.nacht, 0.11, [[0.02, 0.1], [0.2, 0.18], [0.16, 0.4]]);
    strich(c, F.nacht, 0.11, [[-0.02, 0.1], [-0.12, 0.26], [-0.32, 0.26]]);
    strich(c, F.weiss, 0.1, [[0.16, 0.43], [0.27, 0.43]]);
    strich(c, F.weiss, 0.1, [[-0.35, 0.22], [-0.36, 0.33]]);
    strich(c, F.terrakotta, 0.085, [[0.06, -0.12], [-0.1, 0.0], [-0.2, -0.12]]);
    strich(c, F.tinte, 0.2, [[0.08, -0.12], [0.02, 0.08]]);
    strich(c, F.haut, 0.085, [[0.1, -0.12], [0.22, 0.0], [0.36, -0.1]]);
    rund(c, F.haut, 0.16, -0.32, 0.13);
    eck(c, F.ziegel, [[0.27, -0.42], [0.16, -0.5], [0.0, -0.46], [-0.08, -0.34], [0.02, -0.36], [0.04, -0.28], [0.1, -0.38]]);
  },
  // Spenden: Münzen im Stapel, eine springt
  muenzen(c) {
    for (const [x, n] of [[-0.3, 3], [0, 5], [0.3, 2]]) {
      for (let i = 0; i < n; i++) {
        rund(c, F.braun, x, 0.38 - i * 0.1 + 0.025, 0.15, 0.065);
        rund(c, F.gold, x, 0.38 - i * 0.1, 0.15, 0.065);
      }
      rund(c, F.gelb, x, 0.38 - (n - 1) * 0.1, 0.1, 0.04);
    }
    rund(c, F.braun, 0.03, -0.31, 0.17);
    rund(c, F.gold, 0.01, -0.32, 0.17);
    zeichen(c, F.braun, '€', 0.01, -0.31, 0.24);
  },
  // gefalteter Geldschein mit Flügeln wie ein Papierflieger
  schein(c) {
    eck(c, F.laub, [[-0.48, -0.02], [0.46, -0.36], [-0.06, 0.12]]);
    eck(c, F.laubTief, [[-0.06, 0.12], [0.46, -0.36], [0.02, 0.4]]);
    eck(c, F.minze, [[-0.06, 0.12], [0.46, -0.36], [0.14, 0.2]]);
    zeichen(c, F.weiss, '5', -0.1, -0.03, 0.2);
    for (const [x, y] of [[-0.4, 0.2], [-0.3, 0.32], [-0.14, 0.44]]) strich(c, F.creme, 0.03, [[x, y], [x - 0.1, y + 0.05]]);
  },
  // Stoppuhr, die Zeiger auf fünf Sekunden
  uhr(c) {
    kasten(c, F.grau, -0.06, -0.5, 0.12, 0.12, 0.02);
    strich(c, F.grau, 0.07, [[0.28, -0.3], [0.35, -0.37]]);
    rund(c, F.grau, 0, 0.06, 0.4);
    rund(c, F.weiss, 0, 0.06, 0.33);
    c.fillStyle = F.beere;
    c.beginPath();
    c.moveTo(0, 0.06);
    c.arc(0, 0.06, 0.27, -TAU / 4, -TAU / 4 + TAU / 12);
    c.closePath();
    c.fill();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      strich(c, F.tinte, i % 3 ? 0.018 : 0.035, [[Math.sin(a) * 0.29, 0.06 - Math.cos(a) * 0.29], [Math.sin(a) * 0.25, 0.06 - Math.cos(a) * 0.25]]);
    }
    strich(c, F.tinte, 0.035, [[0, 0.06], [Math.sin(TAU / 12) * 0.24, 0.06 - Math.cos(TAU / 12) * 0.24]]);
    rund(c, F.tinte, 0, 0.06, 0.035);
  },
  // Filmklappe mit Fragezeichen: Mehr verrät der Trailer nicht
  klappe(c) {
    kasten(c, F.tinte, -0.42, -0.12, 0.84, 0.56, 0.04);
    zeichen(c, F.weiss, '?', 0, 0.18, 0.44);
    for (const [y, dreh] of [[-0.24, 0], [-0.3, -0.3]]) {
      c.save();
      c.translate(-0.42, y + 0.06);
      c.rotate(dreh);
      kasten(c, F.tinte, 0, -0.06, 0.84, 0.13, 0.02);
      for (let i = 0; i < 4; i++) eck(c, F.weiss, [[0.04 + i * 0.21, 0.05], [0.1 + i * 0.21, -0.04], [0.2 + i * 0.21, -0.04], [0.14 + i * 0.21, 0.05]]);
      c.restore();
    }
  },
  // Handy am sehr langen Stab
  selfiestick(c) {
    strich(c, F.grau, 0.05, [[-0.4, 0.44], [0.16, -0.12]]);
    strich(c, F.tinte, 0.1, [[-0.44, 0.48], [-0.28, 0.32]]);
    c.save();
    c.translate(0.26, -0.22);
    c.rotate(0.35);
    kasten(c, F.tinte, -0.17, -0.27, 0.34, 0.56, 0.05);
    kasten(c, F.eis, -0.13, -0.21, 0.26, 0.42);
    rund(c, F.haut, 0, 0.0, 0.08);
    eck(c, F.ziegel, [[-0.09, -0.02], [-0.07, -0.11], [0.07, -0.11], [0.09, -0.02], [0, -0.06]]);
    eck(c, F.blau, [[-0.12, 0.21], [-0.08, 0.1], [0.08, 0.1], [0.12, 0.21]]);
    c.restore();
  },
  // Navi: Karte mit blauer Route und Zielfahne
  navi(c) {
    kasten(c, F.tinte, -0.48, -0.38, 0.96, 0.72, 0.08);
    kasten(c, F.creme, -0.42, -0.32, 0.84, 0.6, 0.03);
    kasten(c, F.laub, -0.42, -0.32, 0.26, 0.2);
    kasten(c, F.eis, 0.14, 0.06, 0.28, 0.22);
    strich(c, F.weiss, 0.1, [[-0.3, 0.17], [-0.3, 0.02], [0.02, 0.02], [0.02, -0.16], [0.28, -0.16]]);
    strich(c, F.blau, 0.06, [[-0.3, 0.17], [-0.3, 0.02], [0.02, 0.02], [0.02, -0.16], [0.24, -0.16]]);
    rund(c, F.weiss, -0.3, 0.17, 0.075);
    rund(c, F.blau, -0.3, 0.17, 0.05);
    eck(c, F.ziegel, [[0.28, -0.12], [0.18, -0.28], [0.38, -0.28]]);
    rund(c, F.ziegel, 0.28, -0.3, 0.105);
    rund(c, F.weiss, 0.28, -0.3, 0.045);
    kasten(c, F.tinte, -0.1, 0.34, 0.2, 0.1, 0.02);
  },
  // Dumpling mit Falten, traurig: Er ist der letzte
  dumpling(c) {
    rund(c, F.hell, 0, 0.36, 0.46, 0.09);
    rund(c, F.weiss, 0, 0.34, 0.42, 0.07);
    rund(c, F.honig, 0, 0.1, 0.38, 0.25);
    eck(c, F.honig, [[-0.3, -0.02], [-0.1, -0.26], [0, -0.32], [0.1, -0.26], [0.3, -0.02]]);
    for (const x of [-0.18, -0.06, 0.06, 0.18]) strich(c, F.erde, 0.02, [[x * 0.35, -0.27], [x * 1.1, -0.08]]);
    for (const s of [-1, 1]) rund(c, F.tinte, s * 0.13, 0.08, 0.032);
    bogen(c, F.tinte, 0.028, 0, 0.24, 0.07, Math.PI * 1.15, Math.PI * 1.85);
    rund(c, F.himmel, 0.17, 0.18, 0.025, 0.045);
  },
  warnung(c) {
    eck(c, F.tinte, [[0, -0.48], [0.52, 0.42], [-0.52, 0.42]]);
    eck(c, F.weiss, [[0, -0.36], [0.41, 0.36], [-0.41, 0.36]]);
    eck(c, F.ziegel, [[-0.055, -0.14], [0.055, -0.14], [0.035, 0.14], [-0.035, 0.14]]);
    rund(c, F.ziegel, 0, 0.23, 0.05);
  },
  // Überwachungskamera an der Wand
  kamera(c) {
    kasten(c, F.grau, 0.34, -0.1, 0.12, 0.5, 0.03);
    strich(c, F.stahl, 0.08, [[0.36, 0.14], [0.12, 0.14], [0.06, 0]]);
    c.save();
    c.rotate(-0.3);
    kasten(c, F.weiss, -0.42, -0.26, 0.6, 0.26, 0.05);
    kasten(c, F.hell, -0.42, -0.06, 0.6, 0.06, 0.02);
    kasten(c, F.tinte, -0.48, -0.22, 0.12, 0.18, 0.03);
    rund(c, F.himmel, -0.44, -0.13, 0.045);
    rund(c, F.ziegel, 0.1, -0.18, 0.035);
    c.restore();
  },
  zug(c) {
    strich(c, F.grau, 0.05, [[-0.2, 0.36], [-0.34, 0.5]]);
    strich(c, F.grau, 0.05, [[0.2, 0.36], [0.34, 0.5]]);
    for (const [y, w] of [[0.42, 0.28], [0.49, 0.36]]) kasten(c, F.erde, -w, y, w * 2, 0.03);
    kasten(c, F.grau, -0.36, -0.48, 0.72, 0.88, 0.18);
    kasten(c, F.weiss, -0.34, -0.46, 0.68, 0.84, 0.16);
    kasten(c, F.schiefer, -0.26, -0.34, 0.52, 0.3, 0.06);
    kasten(c, F.eis, -0.22, -0.3, 0.2, 0.22, 0.03);
    kasten(c, F.ziegel, -0.34, 0.04, 0.68, 0.12);
    for (const s of [-1, 1]) {
      rund(c, F.tinte, s * 0.21, 0.26, 0.065);
      rund(c, F.gelb, s * 0.21, 0.26, 0.045);
    }
  },
  // Telefon mit Wählscheibe
  telefon(c) {
    eck(c, F.ziegel, [[-0.2, -0.12], [0.2, -0.12], [0.42, 0.42], [-0.42, 0.42]]);
    strich(c, F.dachrot, 0.13, [[-0.38, -0.22], [-0.3, -0.33], [0.3, -0.33], [0.38, -0.22]]);
    for (const s of [-1, 1]) rund(c, F.dachrot, s * 0.38, -0.2, 0.11, 0.085);
    for (const s of [-1, 1]) kasten(c, F.tinte, s * 0.13 - 0.03, -0.24, 0.06, 0.12);
    rund(c, F.weiss, 0, 0.15, 0.2);
    for (let i = 0; i < 9; i++) {
      const a = (i / 11) * TAU - 0.4;
      rund(c, F.tinte, Math.sin(a) * 0.14, 0.15 - Math.cos(a) * 0.14, 0.03);
    }
    rund(c, F.ziegel, 0, 0.15, 0.065);
  },
  // das einzige Bild der Galerie: ein Schweinchen im goldenen Rahmen
  schweinebild(c) {
    kasten(c, F.erde, -0.44, -0.4, 0.88, 0.84, 0.02);
    kasten(c, F.gold, -0.41, -0.37, 0.82, 0.78, 0.02);
    kasten(c, F.eis, -0.31, -0.27, 0.62, 0.58);
    for (const s of [-1, 1]) eck(c, F.pink, [[s * 0.22, -0.2], [s * 0.05, -0.14], [s * 0.2, 0.0]]);
    rund(c, F.zucker, 0, 0.05, 0.23, 0.2);
    rund(c, F.pink, 0, 0.1, 0.1, 0.075);
    for (const s of [-1, 1]) {
      rund(c, F.beere, s * 0.035, 0.1, 0.016, 0.028);
      rund(c, F.tinte, s * 0.1, -0.03, 0.025);
    }
    strich(c, F.erde, 0.02, [[-0.16, -0.4], [0, -0.5], [0.16, -0.4]]);
  },
  bingo(c) {
    kasten(c, F.tinte, -0.44, -0.4, 0.74, 0.8, 0.03);
    kasten(c, F.weiss, -0.42, -0.38, 0.7, 0.76, 0.02);
    kasten(c, F.blau, -0.42, -0.38, 0.7, 0.15);
    for (let i = 0; i < 4; i++) {
      for (let k = 0; k < 4; k++) {
        const [x, y] = [-0.33 + k * 0.175, -0.14 + i * 0.14];
        rund(c, i + k === 3 ? F.ziegel : F.hell, x, y, 0.055);
      }
    }
    rund(c, F.braun, 0.33, 0.27, 0.165);
    rund(c, F.gelb, 0.32, 0.26, 0.16);
    rund(c, F.weiss, 0.32, 0.26, 0.1);
    zeichen(c, F.tinte, '60', 0.32, 0.27, 0.13);
  },
  gitarre(c) {
    c.save();
    c.rotate(0.6);
    kasten(c, F.braun, -0.045, -0.5, 0.09, 0.6);
    kasten(c, F.tinte, -0.07, -0.58, 0.14, 0.14, 0.02);
    rund(c, F.terrakotta, 0, 0.12, 0.18);
    rund(c, F.terrakotta, 0, 0.32, 0.23);
    rund(c, F.tinte, 0, 0.16, 0.07);
    kasten(c, F.tinte, -0.1, 0.36, 0.2, 0.04);
    for (const x of [-0.02, 0, 0.02]) strich(c, F.creme, 0.008, [[x, -0.5], [x, 0.37]]);
    c.restore();
  },
  // Badeente auf dem Wasser
  ente(c) {
    rund(c, F.gelb, -0.04, 0.16, 0.32, 0.2);
    eck(c, F.gelb, [[-0.3, 0.12], [-0.46, -0.06], [-0.2, 0.0]]);
    rund(c, F.gelb, 0.18, -0.14, 0.19);
    eck(c, F.orange, [[0.34, -0.18], [0.5, -0.12], [0.34, -0.05]]);
    rund(c, F.tinte, 0.23, -0.2, 0.032);
    rund(c, F.honig, -0.08, 0.13, 0.16, 0.09, -0.2);
    eck(c, F.wasser, [[-0.5, 0.28], [-0.38, 0.23], [-0.25, 0.29], [-0.12, 0.23], [0, 0.29], [0.12, 0.23], [0.25, 0.29], [0.38, 0.23], [0.5, 0.28], [0.5, 0.42], [-0.5, 0.42]]);
  },
  // Schalenbrunnen mit Fontäne
  brunnen(c) {
    for (const [x, h] of [[-0.24, -0.02], [-0.13, -0.18], [0.13, -0.18], [0.24, -0.02]]) {
      c.strokeStyle = F.himmel;
      c.lineWidth = 0.045;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -0.08);
      c.quadraticCurveTo(x * 0.55, -0.62, x * 1.35, h + 0.2);
      c.stroke();
    }
    strich(c, F.himmel, 0.05, [[0, -0.05], [0, -0.42]]);
    kasten(c, F.granit, -0.06, 0.02, 0.12, 0.3);
    eck(c, F.stahl, [[-0.24, 0.0], [0.24, 0.0], [0.1, 0.12], [-0.1, 0.12]]);
    eck(c, F.granit, [[-0.46, 0.22], [0.46, 0.22], [0.38, 0.46], [-0.38, 0.46]]);
    kasten(c, F.hell, -0.5, 0.17, 1, 0.08, 0.03);
    kasten(c, F.wasser, -0.42, 0.18, 0.84, 0.035, 0.015);
  },
  // Sonnenschirm auf einem sehr kleinen Rest Sand
  schirm(c) {
    kasten(c, F.wasser, -0.5, 0.3, 1, 0.16);
    rund(c, F.sonne, 0.04, 0.31, 0.24, 0.07);
    strich(c, F.weiss, 0.04, [[0.04, 0.3], [-0.04, -0.3]]);
    c.save();
    c.translate(-0.045, -0.2);
    c.rotate(-0.12);
    // (Kuppel mit sechs Bahnen, die an der Spitze zusammenlaufen)
    c.beginPath();
    c.ellipse(0, 0, 0.42, 0.27, 0, Math.PI, TAU);
    c.closePath();
    c.clip();
    for (let i = 0; i < 6; i++) eck(c, i % 2 ? F.weiss : F.ziegel, [[0, -0.29], [-0.42 + i * 0.14, 0.01], [-0.42 + (i + 1) * 0.14, 0.01], ...(i > 2 ? [[0.6, 0.01], [0.6, -0.29]].slice(0, i === 5 ? 2 : 0) : [])]);
    c.restore();
  },
  // Testkanal: ein Fernseher zeigt das Testbild
  testbild(c) {
    for (const x of [-0.2, 0.2]) strich(c, F.tinte, 0.05, [[x * 0.4, -0.36], [x, -0.5]]);
    kasten(c, F.nuss, -0.5, -0.38, 1, 0.8, 0.08);
    kasten(c, F.tinte, -0.43, -0.31, 0.86, 0.66, 0.05);
    [F.weiss, F.gelb, F.eis, F.gruen, F.pink, F.rot, F.blau].forEach((f, i) => kasten(c, f, -0.385 + i * 0.11, -0.265, 0.11, 0.36));
    for (let i = 0; i < 7; i++) kasten(c, i % 2 ? F.hell : F.schiefer, -0.385 + i * 0.11, 0.095, 0.11, 0.2);
    for (const x of [-0.3, 0.3]) kasten(c, F.balken, x - 0.07, 0.42, 0.14, 0.07, 0.02);
  },
  // Qualitätssicherung für Schilder: Unter der Lupe liegt ein Apostroph
  lupe(c) {
    strich(c, F.nuss, 0.13, [[0.2, 0.2], [0.42, 0.42]]);
    rund(c, F.stahl, -0.09, -0.09, 0.38);
    rund(c, F.weiss, -0.09, -0.09, 0.31);
    rund(c, F.rot, -0.07, -0.17, 0.095);
    eck(c, F.rot, [[-0.165, -0.17], [0.025, -0.17], [0.02, -0.08], [-0.05, 0.03], [-0.13, 0.1], [-0.08, -0.06]]);
  },
  // der Hausmeister der Großfamilie: Sendemast und Funkwellen verboten, wie auf dem Schild neben ihm (world/xxl/lafamila.js)
  funk(c) {
    rund(c, F.rot, 0, 0, 0.5);
    rund(c, F.weiss, 0, 0, 0.39);
    for (const s of [-1, 1]) strich(c, F.tinte, 0.05, [[s * 0.09, 0.26], [0, -0.08]]);
    rund(c, F.tinte, 0, -0.1, 0.055);
    for (const r of [0.14, 0.24]) for (const w of [0, Math.PI]) bogen(c, F.tinte, 0.045, 0, -0.1, r, w - 0.72, w + 0.72);
    strich(c, F.rot, 0.085, [[-0.29, -0.29], [0.29, 0.29]]);
  },
  // Gummibärchen: aus einem Guss, alles in einer Farbe, mit Glanzlichtern
  gummibaer(c) {
    for (const s of [-1, 1]) {
      rund(c, F.rot, s * 0.17, -0.39, 0.1);
      rund(c, F.rot, s * 0.2, 0.36, 0.17, 0.12);
    }
    rund(c, F.rot, 0, 0.14, 0.3, 0.3);
    rund(c, F.rot, 0, -0.21, 0.25, 0.22);
    // die Pfoten liegen als Wulst auf dem Bauch, darunter die Beine
    for (const s of [-1, 1]) {
      bogen(c, F.rost, 0.03, s * 0.17, 0.05, 0.09, s > 0 ? 0.9 : -0.6, s > 0 ? 3.7 : 2.2);
      bogen(c, F.rost, 0.03, s * 0.2, 0.36, 0.12, Math.PI + 0.35, TAU - 0.35);
      rund(c, F.rost, s * 0.09, -0.25, 0.03);
    }
    // Schnauze: er lächelt
    rund(c, F.rost, 0, -0.18, 0.045, 0.03);
    bogen(c, F.rost, 0.03, 0, -0.19, 0.115, 0.35, Math.PI - 0.35);
    strich(c, F.weiss, 0.045, [[-0.17, -0.3], [-0.12, -0.355], [-0.05, -0.38]]);
    strich(c, F.weiss, 0.04, [[-0.22, 0.17], [-0.21, 0.23]]);
    for (const [x, y] of [[-0.2, -0.42], [0.14, -0.42], [-0.28, 0.33], [0.13, 0.33]]) rund(c, F.haut, x, y, 0.028);
  },
  // vor dem Whirlpool: ein ganzer Messestand mit Lampen über der Blende, Theke und Teppich
  messestand(c) {
    kasten(c, F.petrol, -0.44, -0.28, 0.88, 0.62);
    kasten(c, F.gold, -0.5, -0.44, 1, 0.18, 0.03);
    for (let i = 0; i < 6; i++) rund(c, F.weiss, -0.4 + i * 0.16, -0.35, 0.035);
    for (const x of [-0.34, -0.22, -0.1]) rund(c, F.eis, x, -0.02 - ((x * 100) % 3) * 0.02, 0.035);
    rund(c, F.eis, -0.22, 0.09, 0.2, 0.06);
    rund(c, F.wasser, -0.22, 0.095, 0.15, 0.035);
    kasten(c, F.weiss, -0.42, 0.1, 0.4, 0.24, 0.04);
    kasten(c, F.orange, 0.12, -0.07, 0.2, 0.12, 0.04);
    rund(c, F.haut, 0.22, -0.14, 0.075);
    kasten(c, F.creme, 0.06, 0.02, 0.34, 0.07, 0.02);
    kasten(c, F.holz, 0.09, 0.09, 0.28, 0.25);
    kasten(c, F.rot, -0.5, 0.34, 1, 0.09, 0.02);
  },
  // „Mit so einem Miniatur-Lkw“: der Juchtenkäfer auf der Ladefläche
  kaefer(c) {
    const kuppel = (x, y, rx, ry) => Array.from({ length: 13 }, (_, i) => [x - Math.cos((i / 12) * Math.PI) * rx, y - Math.sin((i / 12) * Math.PI) * ry]);
    for (const x of [-0.37, -0.23, -0.07]) strich(c, F.tinte, 0.035, [[x + 0.04, 0.02], [x - 0.02, 0.09], [x - 0.01, 0.15]]);
    for (const [x, y] of [[0.17, -0.2], [0.24, -0.12]]) strich(c, F.tinte, 0.025, [[0.08, -0.03], [x - 0.04, y + 0.02], [x, y]]);
    rund(c, F.tinte, 0.07, 0.0, 0.085, 0.075);
    eck(c, F.nuss, kuppel(-0.21, 0.07, 0.27, 0.36));
    eck(c, F.braun, kuppel(-0.25, -0.04, 0.12, 0.17));
    strich(c, F.birke, 0.022, [[-0.33, -0.13], [-0.27, -0.18], [-0.21, -0.19]]);
    kasten(c, F.grau, -0.5, 0.16, 0.72, 0.08, 0.02);
    kasten(c, F.rot, 0.2, -0.04, 0.28, 0.28, 0.05);
    kasten(c, F.eis, 0.31, 0.01, 0.13, 0.11, 0.02);
    for (const x of [-0.36, -0.14, 0.34]) {
      rund(c, F.tinte, x, 0.29, 0.1);
      rund(c, F.hell, x, 0.29, 0.042);
    }
  },
  // Gummistiefel und dazu ausgerechnet Sonne
  stiefel(c) {
    for (let i = 0; i < 8; i++) strich(c, F.gold, 0.035, [0.17, 0.23].map((r) => [0.27 + Math.cos((i / 8) * TAU) * r, -0.27 + Math.sin((i / 8) * TAU) * r]));
    rund(c, F.gold, 0.27, -0.27, 0.12);
    for (const [x, y, f] of [[-0.18, -0.04, F.laubTief], [-0.44, 0.02, F.laub]]) {
      eck(c, f, [[x, y - 0.4], [x + 0.22, y - 0.4], [x + 0.23, y + 0.14], [x + 0.4, y + 0.2], [x + 0.48, y + 0.29], [x + 0.48, y + 0.37], [x, y + 0.37]]);
      kasten(c, F.creme, x - 0.01, y - 0.42, 0.24, 0.07, 0.02);
      kasten(c, F.nuss, x - 0.01, y + 0.36, 0.5, 0.06, 0.02);
    }
  },
  // warmes Fußbad: hochgekrempelte Hosenbeine, Wanne, Dampf
  fussbad(c) {
    for (const x of [-0.14, 0.12]) {
      kasten(c, F.haut, x - 0.06, -0.3, 0.12, 0.42);
      kasten(c, F.nacht, x - 0.09, -0.5, 0.18, 0.22, 0.03);
      kasten(c, F.himmel, x - 0.1, -0.31, 0.2, 0.06, 0.02);
    }
    eck(c, F.blau, [[-0.46, 0.05], [0.46, 0.05], [0.37, 0.46], [-0.37, 0.46]]);
    rund(c, F.eis, 0, 0.06, 0.45, 0.1);
    for (const x of [-0.14, 0.12]) rund(c, F.haut, x, 0.05, 0.06, 0.045);
    kasten(c, F.nacht, -0.3, 0.26, 0.6, 0.04, 0.02);
    for (const x of [-0.36, 0.36]) strich(c, F.stahl, 0.035, Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.75) * 0.035, -0.07 - i * 0.026]));
  },
  // „We never close“: Ladentür mit dem Schild „ZU“
  tuer(c) {
    kasten(c, F.balken, -0.32, -0.46, 0.64, 0.92, 0.02);
    kasten(c, F.schiefer, -0.24, -0.38, 0.48, 0.6, 0.02);
    eck(c, F.glas, [[-0.24, 0.04], [0.08, -0.38], [0.2, -0.38], [-0.24, 0.2]]);
    rund(c, F.gold, 0.25, 0.3, 0.035);
    strich(c, F.tinte, 0.015, [[-0.15, -0.14], [0, -0.28], [0.15, -0.14]]);
    kasten(c, F.weiss, -0.2, -0.15, 0.4, 0.22, 0.02);
    zeichen(c, F.ziegel, 'ZU', 0, -0.03, 0.17);
  },
  // Umzüge „auch ins zweite Erdgeschoss“: zwei Stockwerke, jedes mit eigener Haustür, Fußmatte und Schild „EG“
  erdgeschoss(c) {
    eck(c, F.dachrot, [[-0.5, -0.27], [-0.3, -0.5], [0.3, -0.5], [0.5, -0.27]]);
    kasten(c, F.honig, -0.43, -0.27, 0.86, 0.75);
    kasten(c, F.balken, -0.46, 0.09, 0.92, 0.035);
    for (const y of [-0.27, 0.12]) {
      kasten(c, F.tann, -0.33, y + 0.1, 0.2, 0.26);
      rund(c, F.gold, -0.17, y + 0.24, 0.017);
      kasten(c, F.ziegel, -0.36, y + 0.335, 0.26, 0.035, 0.01);
      kasten(c, F.schiefer, 0.02, y + 0.13, 0.3, 0.16);
      eck(c, F.glas, [[0.04, y + 0.27], [0.18, y + 0.15], [0.26, y + 0.15], [0.12, y + 0.27]]);
      zeichen(c, F.tinte, 'EG', -0.23, y + 0.055, 0.085);
    }
  },
  // „Kleinvieh macht auch Mett“: ein kleines Schwein, obendrauf ein Huhn
  kleinvieh(c) {
    for (const x of [-0.24, -0.12, 0.12, 0.24]) kasten(c, F.beere, x - 0.04, 0.24, 0.08, 0.2, 0.02);
    bogen(c, F.pink, 0.035, -0.42, 0.06, 0.055, 0.4, 5.4);
    rund(c, F.zucker, -0.03, 0.12, 0.36, 0.22);
    rund(c, F.zucker, 0.3, 0.02, 0.17, 0.16);
    for (const x of [0.2, 0.33]) eck(c, F.pink, [[x, -0.09], [x + 0.09, -0.2], [x + 0.12, -0.06]]);
    rund(c, F.pink, 0.44, 0.06, 0.06, 0.075);
    for (const y of [0.035, 0.085]) rund(c, F.beere, 0.455, y, 0.012, 0.016);
    rund(c, F.tinte, 0.33, -0.02, 0.022);
    // das Huhn
    for (const x of [-0.15, -0.08]) strich(c, F.orange, 0.018, [[x, -0.16], [x, -0.09]]);
    eck(c, F.creme, [[-0.3, -0.42], [-0.17, -0.34], [-0.05, -0.32], [-0.03, -0.22], [-0.12, -0.14], [-0.22, -0.18]]);
    rund(c, F.creme, 0.0, -0.4, 0.065);
    eck(c, F.creme, [[-0.09, -0.3], [-0.05, -0.42], [0.06, -0.38], [0.01, -0.2]]);
    eck(c, F.orange, [[0.055, -0.42], [0.12, -0.39], [0.055, -0.36]]);
    for (const x of [-0.03, 0.01]) rund(c, F.rot, x, -0.47, 0.025);
    rund(c, F.tinte, 0.02, -0.41, 0.013);
  },
  // „Schalten Sie Ihr Fernsehgerät ein“: die Universalfernbedienung, sie funkt
  fernbedienung(c) {
    for (const r of [0.13, 0.22, 0.31]) bogen(c, F.rot, 0.04, 0.17, -0.3, r, -Math.PI / 4 - 0.55, -Math.PI / 4 + 0.55);
    c.save();
    c.rotate(0.62);
    kasten(c, F.nacht, -0.13, -0.42, 0.26, 0.86, 0.06);
    kasten(c, F.rost, -0.07, -0.42, 0.14, 0.035);
    rund(c, F.rot, -0.06, -0.31, 0.04);
    for (let i = 0; i < 9; i++) rund(c, F.hell, -0.07 + (i % 3) * 0.07, -0.18 + Math.floor(i / 3) * 0.085, 0.025);
    kasten(c, F.gelb, -0.085, 0.1, 0.055, 0.11, 0.02);
    kasten(c, F.gelb, 0.03, 0.1, 0.055, 0.11, 0.02);
    [F.rot, F.gruen, F.gold, F.blau].forEach((f, i) => kasten(c, f, -0.095 + i * 0.05, 0.27, 0.035, 0.03));
    c.restore();
  },
  // „fährt schon mit anderthalb Wagen“: ein ganzes Taxi und ein halbes, hinter der vorderen Tür abgerissen
  taxi(c) {
    const wagen = () => {
      kasten(c, F.tinte, -0.06, -0.255, 0.13, 0.075, 0.015);
      kasten(c, F.gelb, -0.045, -0.24, 0.1, 0.05);
      eck(c, F.honig, [[-0.24, -0.02], [-0.16, -0.18], [0.14, -0.18], [0.26, -0.02]]);
      eck(c, F.schiefer, [[-0.19, -0.03], [-0.135, -0.145], [-0.02, -0.145], [-0.02, -0.03]]);
      eck(c, F.schiefer, [[0.015, -0.03], [0.015, -0.145], [0.115, -0.145], [0.2, -0.03]]);
      kasten(c, F.honig, -0.46, -0.03, 0.92, 0.17, 0.05);
      kasten(c, F.gelb, 0.41, 0.0, 0.05, 0.045);
      kasten(c, F.rot, -0.46, 0.0, 0.04, 0.045);
      for (const x of [-0.27, 0.27]) {
        rund(c, F.tinte, x, 0.14, 0.085);
        rund(c, F.hell, x, 0.14, 0.038);
      }
    };
    c.save();
    c.translate(0, -0.21);
    wagen();
    c.restore();
    c.save();
    c.translate(-0.22, 0.26);
    c.beginPath();
    [[0.04, -0.3], [-0.01, -0.2], [0.05, -0.1], [-0.01, 0], [0.05, 0.1], [0, 0.3], [0.6, 0.3], [0.6, -0.3]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip();
    wagen();
    c.restore();
  },
};

function stern(c, farbe, x, y, r) {
  c.fillStyle = farbe;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.fill();
}

function herz(c, farbe, x, y, r) {
  c.fillStyle = farbe;
  c.beginPath();
  c.moveTo(x, y + r * 0.8);
  c.bezierCurveTo(x - r * 1.35, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.35, y - r * 0.1, x, y + r * 0.8);
  c.fill();
}

/** Piktogramm name in den Kasten der Kantenlänge s um (x, y) zeichnen. */
export function piktogramm(ctx, name, x, y, s) {
  const zeichne = PIKTOGRAMME[name];
  if (!zeichne) throw new Error('Piktogramm fehlt: ' + name);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  zeichne(ctx);
  ctx.restore();
}
