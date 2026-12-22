// Kleine Bilder für die Aufschriften der Fahrzeuge (models/aufschriften.js): der Mülleimer mit drei Öffnungen, die
// Toilette mit Fenster, der Burrito … Jedes zeichnet sich in einem Kasten der Kantenlänge 1 um den Ursprung (y nach
// unten) aus wenigen flachen Formen, passend zur stilisierten Welt.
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
  c.fillStyle = farbe;
  c.font = schrift.replace('1px', '100px');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, 0);
  c.restore();
}

/** Farbe 0xrrggbb als '#rrggbb' für eine Leinwand. */
export const css = (n) => '#' + n.toString(16).padStart(6, '0');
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
    for (let i = 0; i < 6; i++) kasten(c, F.holz, -0.22 + i * 0.075, -0.42, 0.025, 0.34);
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
    rund(c, F.rot, -0.2, -0.06, 0.07, 0.11, 0.4);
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
    eck(c, F.weiss, [[-0.42, 0.3], [-0.34, -0.36], [0.34, -0.36], [0.42, 0.3]]);
    for (let i = 0; i < 8; i++) kasten(c, i % 2 ? F.tinte : F.weiss, -0.4 + i * 0.1, 0.18, 0.1, 0.1);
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
    strich(c, F.weiss, 0.055, [[-0.05, 0.04], [0.1, 0.12], [0.06, 0.26]]);
    strich(c, F.weiss, 0.055, [[-0.05, 0.04], [-0.14, 0.16], [-0.3, 0.16]]);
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
