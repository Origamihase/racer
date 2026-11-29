// Die Vitrine im Shop: je Sammelstück (data-sammlung.js) ein kleines gezeichnetes Bild auf einem Vitrinenboden – mit
// Glanz von oben und Schatten darunter. Gezeichnet wird in 2D (kein neues Shader-Programm, nichts im 3D-Bild), einmal
// beim Öffnen des Shops. Ohne Canvas (Prüfstände ohne DOM) bleibt das Bild leer.

/** Zeichenfläche in Bildpunkten (CSS: halb so groß, scharf auch auf hochauflösenden Schirmen). */
export const BILD = { w: 280, h: 170 };

/** Rechteck mit runden Ecken als Pfad. */
const box = (c, x, y, w, h, r) => {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
};
const ell = (c, x, y, rx, ry, rot = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
};
const fill = (c, col) => {
  c.fillStyle = col;
  c.fill();
};
const line = (c, col, w) => {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
};
const grad = (c, x0, y0, x1, y1, stops) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [k, col] of stops) g.addColorStop(k, col);
  return g;
};

/** Vitrine: dunkler Hintergrund mit Lichtkegel, Glasboden, weicher Schatten unter dem Stück (Breite sw). */
function vitrine(c, sw) {
  const { w, h } = BILD;
  c.fillStyle = grad(c, 0, 0, 0, h, [[0, '#2a2f3a'], [1, '#161920']]);
  c.fillRect(0, 0, w, h);
  const cone = c.createRadialGradient(w / 2, -20, 10, w / 2, 40, 170);
  cone.addColorStop(0, 'rgba(255,244,214,0.28)');
  cone.addColorStop(1, 'rgba(255,244,214,0)');
  c.fillStyle = cone;
  c.fillRect(0, 0, w, h);
  // Boden
  c.fillStyle = grad(c, 0, 128, 0, h, [[0, '#3a404c'], [1, '#262a33']]);
  c.fillRect(0, 132, w, h - 132);
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.fillRect(0, 132, w, 1.5);
  const sh = c.createRadialGradient(w / 2, 136, 4, w / 2, 136, sw);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.save();
  c.translate(w / 2, 136);
  c.scale(1, 0.18);
  c.translate(-w / 2, -136);
  c.fillStyle = sh;
  c.fillRect(0, 100, w, 72);
  c.restore();
}

/** Glanz der Vitrinenscheibe, schräg oben links. */
function glanz(c) {
  const { w, h } = BILD;
  c.save();
  c.globalAlpha = 0.09;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(18, 0);
  c.lineTo(62, 0);
  c.lineTo(22, h);
  c.lineTo(-22, h);
  c.closePath();
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.12)';
  c.lineWidth = 2;
  c.strokeRect(1, 1, w - 2, h - 2);
}

const ZEICHNE = {
  lebkuchenherz(c) {
    vitrine(c, 70);
    c.save();
    c.translate(140, 80);
    c.rotate(-0.06);
    const herz = (s) => {
      c.beginPath();
      c.moveTo(0, 48 * s);
      c.bezierCurveTo(-62 * s, 8 * s, -58 * s, -46 * s, -26 * s, -46 * s);
      c.bezierCurveTo(-10 * s, -46 * s, 0, -34 * s, 0, -24 * s);
      c.bezierCurveTo(0, -34 * s, 10 * s, -46 * s, 26 * s, -46 * s);
      c.bezierCurveTo(58 * s, -46 * s, 62 * s, 8 * s, 0, 48 * s);
      c.closePath();
    };
    // Band zum Umhängen
    c.beginPath();
    c.moveTo(-30, -38);
    c.quadraticCurveTo(0, -78, 30, -38);
    line(c, '#d23a52', 4);
    herz(1);
    fill(c, grad(c, 0, -46, 0, 48, [[0, '#b8733a'], [1, '#7f4a20']]));
    herz(0.86);
    line(c, '#fff6ea', 3);
    // Zuckerguss-Tupfen und Schrift
    for (const [x, y] of [[-34, -22], [34, -22], [-22, 18], [22, 18], [0, 34]]) {
      ell(c, x, y, 3.4, 3.4);
      fill(c, ['#e94b6b', '#3aa0e0', '#f2c230'][(x + y + 99) % 3 | 0]);
    }
    c.fillStyle = '#fff6ea';
    c.font = 'bold 15px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('Gdańsk', 0, -2);
    c.font = 'bold 11px system-ui, sans-serif';
    c.fillText('2017', 0, 12);
    c.restore();
    glanz(c);
  },

  massageauto(c) {
    vitrine(c, 92);
    const holz = grad(c, 0, 72, 0, 112, [[0, '#d9a868'], [1, '#a8743c']]);
    // Karosserie mit Dach
    c.beginPath();
    c.moveTo(62, 112);
    c.lineTo(62, 92);
    c.quadraticCurveTo(64, 82, 80, 80);
    c.lineTo(104, 78);
    c.quadraticCurveTo(116, 58, 138, 56);
    c.lineTo(166, 56);
    c.quadraticCurveTo(186, 58, 196, 78);
    c.lineTo(212, 82);
    c.quadraticCurveTo(222, 86, 222, 100);
    c.lineTo(222, 112);
    c.closePath();
    fill(c, holz);
    line(c, '#7a4e22', 2);
    // Maserung
    c.save();
    c.clip();
    c.globalAlpha = 0.25;
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo(60, 70 + i * 7);
      c.bezierCurveTo(110, 66 + i * 7 + (i % 2 ? 4 : -3), 170, 74 + i * 7, 224, 68 + i * 7);
      line(c, '#7a4e22', 1.2);
    }
    c.restore();
    // Fenster
    box(c, 122, 62, 26, 16, 4);
    fill(c, '#8a5a2c');
    box(c, 154, 62, 26, 16, 4);
    fill(c, '#8a5a2c');
    // Massagerollen statt Räder: Rollen mit Rillen
    for (const x of [92, 192]) {
      c.save();
      c.translate(x, 116);
      ell(c, 0, 0, 17, 17);
      fill(c, grad(c, 0, -17, 0, 17, [[0, '#e8c48e'], [1, '#9c6a34']]));
      line(c, '#6e4620', 2);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        ell(c, Math.cos(a) * 12, Math.sin(a) * 12, 3, 3);
        fill(c, '#b88446');
      }
      ell(c, 0, 0, 4, 4);
      fill(c, '#6e4620');
      c.restore();
    }
    glanz(c);
  },

  vipschild(c) {
    vitrine(c, 96);
    c.save();
    c.translate(140, 80);
    c.rotate(-0.04);
    // Blech mit gerolltem Rand und vier Nieten
    box(c, -98, -40, 196, 80, 8);
    fill(c, grad(c, 0, -40, 0, 40, [[0, '#26315f'], [1, '#141a38']]));
    box(c, -98, -40, 196, 80, 8);
    line(c, '#c9ced8', 4);
    box(c, -88, -30, 176, 60, 5);
    line(c, '#e7c35a', 2);
    for (const [x, y] of [[-88, -30], [88, -30], [-88, 30], [88, 30]]) {
      ell(c, x, y, 3.2, 3.2);
      fill(c, '#d8dde6');
    }
    c.fillStyle = '#f2d06a';
    c.textAlign = 'center';
    c.font = '800 34px system-ui, sans-serif';
    c.fillText('VIP', 0, 2);
    c.font = '700 16px system-ui, sans-serif';
    c.fillText('L O U N G E', 0, 24);
    // ein paar Roststellen: es ist vom Flohmarkt
    c.globalAlpha = 0.5;
    for (const [x, y, r] of [[-76, 26, 5], [70, -24, 4], [80, 22, 3]]) {
      ell(c, x, y, r, r * 0.7);
      fill(c, '#8a4b22');
    }
    c.restore();
    glanz(c);
  },

  buerstenbuerste(c) {
    vitrine(c, 92);
    c.save();
    c.translate(140, 92);
    c.rotate(-0.08);
    // Borsten: dichte, handgebundene Büschel unter dem Holz
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 11; i++) {
        const x = -70 + i * 14 + (r % 2) * 7;
        const y = 6 + r * 7;
        c.beginPath();
        c.moveTo(x - 4, y - 6);
        c.lineTo(x - 5, y + 18);
        c.lineTo(x + 5, y + 18);
        c.lineTo(x + 4, y - 6);
        c.closePath();
        fill(c, r === 2 ? '#5b4636' : '#7a5f49');
        c.beginPath();
        c.moveTo(x - 5, y + 18);
        c.lineTo(x + 5, y + 18);
        line(c, '#3b2c22', 1.2);
      }
    }
    // der Holzrücken mit Griff
    box(c, -84, -22, 168, 30, 9);
    fill(c, grad(c, 0, -22, 0, 8, [[0, '#d9a868'], [1, '#a8713a']]));
    box(c, -84, -22, 168, 30, 9);
    line(c, '#7c5128', 1.5);
    c.globalAlpha = 0.35;
    for (const y of [-14, -7, 0]) {
      c.beginPath();
      c.moveTo(-74, y);
      c.bezierCurveTo(-30, y - 3, 20, y + 3, 74, y - 1);
      line(c, '#8a5a2c', 1);
    }
    c.globalAlpha = 1;
    box(c, 84, -14, 34, 14, 7);
    fill(c, grad(c, 0, -14, 0, 0, [[0, '#d39e5e'], [1, '#9b6533']]));
    ell(c, 110, -7, 2.5, 2.5);
    fill(c, '#5a3a1c');
    c.restore();
    // die Krone darüber: die Königin der Bürsten
    c.save();
    c.translate(132, 44);
    c.beginPath();
    c.moveTo(-22, 10);
    c.lineTo(-24, -8);
    c.lineTo(-12, 2);
    c.lineTo(0, -12);
    c.lineTo(12, 2);
    c.lineTo(24, -8);
    c.lineTo(22, 10);
    c.closePath();
    fill(c, grad(c, 0, -12, 0, 10, [[0, '#ffe28a'], [1, '#d39b22']]));
    for (const [x, y, col] of [[-24, -9, '#e74c3c'], [0, -13, '#3498db'], [24, -9, '#2ecc71']]) {
      ell(c, x, y, 3.2, 3.2);
      fill(c, col);
    }
    c.restore();
    // das Preisschild: 6 €
    c.save();
    c.translate(224, 112);
    c.rotate(-0.25);
    box(c, -18, -10, 36, 20, 4);
    fill(c, '#f6efd9');
    line(c, '#b9a87c', 1);
    c.fillStyle = '#c0392b';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('6 €', 0, 4);
    c.restore();
    glanz(c);
  },

  pandamuetze(c) {
    vitrine(c, 84);
    // Mütze: weiße Wollkuppel mit schwarzen Ohren, Augenflecken und Strickbund
    for (const s of [-1, 1]) {
      ell(c, 140 + s * 40, 64, 17, 16);
      fill(c, '#1b1c20');
      ell(c, 140 + s * 40, 65, 8, 7);
      fill(c, '#3a3b42');
    }
    c.beginPath();
    c.moveTo(80, 116);
    c.bezierCurveTo(78, 46, 202, 46, 200, 116);
    c.closePath();
    fill(c, grad(c, 0, 50, 0, 116, [[0, '#ffffff'], [1, '#d9dbe0']]));
    for (const s of [-1, 1]) {
      ell(c, 140 + s * 21, 86, 13, 10, s * 0.5);
      fill(c, '#1b1c20');
      ell(c, 140 + s * 19, 85, 4, 4);
      fill(c, '#ffffff');
    }
    ell(c, 140, 100, 7, 5);
    fill(c, '#1b1c20');
    box(c, 76, 110, 128, 20, 8);
    fill(c, '#e9eaee');
    c.globalAlpha = 0.35;
    for (let x = 82; x < 202; x += 7) {
      c.beginPath();
      c.moveTo(x, 112);
      c.lineTo(x, 128);
      line(c, '#9ea2ab', 2);
    }
    c.globalAlpha = 1;
    // das Preisschild, das über ein Jahr dranhing
    c.beginPath();
    c.moveTo(196, 112);
    c.quadraticCurveTo(212, 104, 222, 92);
    line(c, '#c9b48a', 1.5);
    c.save();
    c.translate(232, 84);
    c.rotate(0.35);
    c.beginPath();
    c.moveTo(-12, -10);
    c.lineTo(20, -10);
    c.lineTo(20, 12);
    c.lineTo(-12, 12);
    c.lineTo(-20, 1);
    c.closePath();
    fill(c, '#f6efd9');
    line(c, '#b9a87c', 1);
    ell(c, -13, 1, 2, 2);
    fill(c, '#9c8b60');
    c.fillStyle = '#c0392b';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('10 €', 4, 5);
    c.restore();
    glanz(c);
  },

  keks(c) {
    vitrine(c, 64);
    // auf einem kleinen Samtkissen, unter einer Glasglocke: so behandelt man einen Keks für 14,28 €
    box(c, 92, 108, 96, 22, 8);
    fill(c, grad(c, 0, 108, 0, 130, [[0, '#b0243c'], [1, '#6e1324']]));
    c.save();
    c.translate(140, 98);
    ell(c, 0, 0, 34, 14);
    fill(c, grad(c, 0, -14, 0, 14, [[0, '#e2b06a'], [1, '#b47a36']]));
    ell(c, 0, -2, 30, 11);
    fill(c, '#d9a35c');
    for (const [x, y] of [[-14, -4], [6, -6], [16, 0], [-4, 2], [-20, 2], [24, -4]]) {
      ell(c, x, y, 3.2, 2.2);
      fill(c, '#5a3418');
    }
    c.restore();
    // Glasglocke
    c.beginPath();
    c.moveTo(86, 114);
    c.lineTo(86, 64);
    c.bezierCurveTo(86, 18, 194, 18, 194, 64);
    c.lineTo(194, 114);
    c.fillStyle = 'rgba(200,225,255,0.10)';
    c.fill();
    line(c, 'rgba(220,235,255,0.55)', 2);
    ell(c, 140, 22, 7, 5);
    fill(c, 'rgba(220,235,255,0.6)');
    c.beginPath();
    c.moveTo(100, 64);
    c.bezierCurveTo(100, 40, 116, 30, 128, 28);
    line(c, 'rgba(255,255,255,0.45)', 3);
    // Zuschlag-Kärtchen
    box(c, 200, 104, 58, 22, 4);
    fill(c, '#f6efd9');
    c.fillStyle = '#3b2a14';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('14,28 €', 229, 120);
    glanz(c);
  },

  kaktus(c) {
    vitrine(c, 62);
    // Topf
    c.beginPath();
    c.moveTo(112, 98);
    c.lineTo(168, 98);
    c.lineTo(160, 132);
    c.lineTo(120, 132);
    c.closePath();
    fill(c, grad(c, 0, 98, 0, 132, [[0, '#e0753e'], [1, '#a84a22']]));
    box(c, 106, 92, 68, 10, 3);
    fill(c, '#c85d2c');
    // Kaktus mit zwei Armen, leicht im Tanz geneigt
    c.save();
    c.translate(140, 94);
    c.rotate(0.1);
    const gruen = grad(c, -20, 0, 20, 0, [[0, '#2f8f3e'], [0.5, '#4cbb58'], [1, '#2a7d36']]);
    box(c, -17, -78, 34, 82, 16);
    fill(c, gruen);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(s * 14, -30);
      c.lineTo(s * 32, -30);
      c.quadraticCurveTo(s * 40, -30, s * 40, -40);
      c.lineTo(s * 40, s < 0 ? -58 : -50);
      line(c, '#3aa64a', 13);
    }
    // Stacheln
    c.globalAlpha = 0.7;
    for (let y = -70; y < 0; y += 11) {
      for (const x of [-11, 0, 11]) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 3, y - 3);
        line(c, '#f4f0c8', 1.2);
      }
    }
    c.globalAlpha = 1;
    // Gesicht: er sagt gleich alles nach
    for (const s of [-1, 1]) {
      ell(c, s * 7, -48, 3.2, 4);
      fill(c, '#14301a');
    }
    c.beginPath();
    c.ellipse(0, -36, 6, 4.5, 0, 0, Math.PI);
    fill(c, '#14301a');
    // eine Blüte obendrauf
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ell(c, Math.cos(a) * 5, -80 + Math.sin(a) * 5, 4, 4);
      fill(c, '#f06aa0');
    }
    ell(c, 0, -80, 3, 3);
    fill(c, '#ffd24a');
    c.restore();
    // Sprechblase
    box(c, 186, 26, 78, 30, 10);
    fill(c, '#ffffff');
    c.beginPath();
    c.moveTo(194, 52);
    c.lineTo(182, 64);
    c.lineTo(204, 54);
    fill(c, '#ffffff');
    c.fillStyle = '#20232a';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('…acht Euro?', 225, 46);
    glanz(c);
  },

  papagei(c) {
    vitrine(c, 58);
    // Stange
    box(c, 80, 112, 120, 8, 4);
    fill(c, '#8a5a2c');
    box(c, 136, 118, 8, 16, 2);
    fill(c, '#6e4620');
    c.save();
    c.translate(140, 70);
    // Schwanz
    c.beginPath();
    c.moveTo(-6, 34);
    c.lineTo(-22, 64);
    c.lineTo(-8, 62);
    c.lineTo(2, 36);
    fill(c, '#2b6fd6');
    // Körper
    ell(c, 0, 12, 22, 30, 0.18);
    fill(c, grad(c, -20, 0, 20, 0, [[0, '#1e9c48'], [1, '#3fd06a']]));
    // Flügel
    ell(c, -9, 18, 12, 22, 0.3);
    fill(c, '#e2413a');
    ell(c, -11, 28, 8, 12, 0.3);
    fill(c, '#2b6fd6');
    // Kopf
    ell(c, 6, -20, 17, 16);
    fill(c, '#3fd06a');
    ell(c, 10, -22, 6.5, 6.5);
    fill(c, '#ffffff');
    ell(c, 11, -22, 3.2, 3.2);
    fill(c, '#16181c');
    // Schnabel
    c.beginPath();
    c.moveTo(20, -24);
    c.quadraticCurveTo(34, -22, 28, -8);
    c.quadraticCurveTo(24, -14, 20, -12);
    c.closePath();
    fill(c, '#f2c230');
    line(c, '#b88a12', 1);
    // Füße
    for (const x of [-4, 8]) {
      c.beginPath();
      c.moveTo(x, 40);
      c.lineTo(x, 44);
      line(c, '#9a7b5a', 3);
    }
    c.restore();
    box(c, 182, 22, 84, 30, 10);
    fill(c, '#ffffff');
    c.beginPath();
    c.moveTo(188, 48);
    c.lineTo(172, 56);
    c.lineTo(198, 50);
    fill(c, '#ffffff');
    c.fillStyle = '#20232a';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('…neun Euro?', 224, 42);
    glanz(c);
  },

  krawatte(c) {
    vitrine(c, 40);
    // auf einem Bügel, schräg gestreift, mit Zuschlag-Kärtchen
    c.beginPath();
    c.moveTo(140, 20);
    c.quadraticCurveTo(152, 12, 148, 4);
    line(c, '#b8bcc6', 3);
    c.beginPath();
    c.moveTo(96, 40);
    c.lineTo(140, 20);
    c.lineTo(184, 40);
    line(c, '#b8bcc6', 3);
    c.save();
    c.beginPath();
    c.moveTo(128, 36);
    c.lineTo(152, 36);
    c.lineTo(146, 50);
    c.lineTo(160, 112);
    c.lineTo(140, 132);
    c.lineTo(120, 112);
    c.lineTo(134, 50);
    c.closePath();
    fill(c, '#1f3f8a');
    c.clip();
    c.globalAlpha = 0.9;
    for (let k = -8; k < 12; k++) {
      c.beginPath();
      c.moveTo(100, 30 + k * 14);
      c.lineTo(180, 70 + k * 14);
      line(c, k % 2 ? '#e7c35a' : '#c0392b', 4);
    }
    c.restore();
    c.beginPath();
    c.moveTo(128, 36);
    c.lineTo(152, 36);
    c.lineTo(146, 50);
    c.lineTo(134, 50);
    c.closePath();
    fill(c, '#16306e');
    // Kärtchen am Faden
    c.beginPath();
    c.moveTo(150, 90);
    c.quadraticCurveTo(180, 92, 196, 100);
    line(c, '#c9b48a', 1.5);
    box(c, 194, 92, 60, 24, 4);
    fill(c, '#f6efd9');
    c.fillStyle = '#3b2a14';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('Zuschlag', 224, 102);
    c.fillText('42 €', 224, 113);
    glanz(c);
  },
};

/**
 * Zeichnet das Sammelstück id in canvas (BILD groß); verkauft: das Stück steht schon in der Sammlung (die Vitrine ist
 * beleuchtet), sonst ist es ein Blick durchs Schaufenster (etwas gedämpft). Gibt false zurück, wenn es nichts zu
 * zeichnen gibt.
 */
export function drawSammel(canvas, id, owned = false) {
  const z = ZEICHNE[id];
  const c = canvas && canvas.getContext && canvas.getContext('2d');
  if (!z || !c) return false;
  canvas.width = BILD.w;
  canvas.height = BILD.h;
  c.save();
  z(c);
  c.restore();
  if (!owned) {
    c.fillStyle = 'rgba(14,16,22,0.28)';
    c.fillRect(0, 0, BILD.w, BILD.h);
  }
  return true;
}

/** Ids, für die es ein Bild gibt (sammlung-test vergleicht mit SAMMLUNG). */
export const SAMMEL_BILDER = Object.keys(ZEICHNE);
