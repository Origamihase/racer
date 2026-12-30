// Ladenschilder, Plakate und Fan-Schilder der Orte aus dem Wissensarchiv (Texte mit Quelle: src/data-aufschriften.js).
//
// - Felder: Jede Aufschrift steht einmal im Schilder-Atlas der Stadt (citycore.js), genauso groß wie das alte Schild
//   ihrer Art. Die Bausteine wissen davon nichts (ein Haus trägt weiter das Grundfeld 'bakery'): Erst wenn ein Ort
//   zusammengesetzt wird, rückt das Grundfeld auf eine andere Aufschrift derselben Art (citycore.js composeGeo). Das
//   kostet keinen Zeichenaufruf und kein Dreieck.
// - Auswahl (schildwahl): je Ort fest, ohne Würfel des Spiels. Vorn hängt das Schild, das Adam genau dort entdeckt hat,
//   sonst eines, das in den Nachbarorten nicht vorn hängt; danach kommen alle anderen der Reihe nach, bevor sich eines
//   wiederholt.
// - Die SkylineTV-LIVE-Stadt behält ihre eigenen Schilder (modellstadt.js).
import { eintragWort, schildSprache, spracheVon } from '../../aufschriften/sprachen.js';
import { FANSCHILDER, FILME, LAEDEN, PLAKATE } from '../../data-aufschriften.js';
import { places } from '../../map/graph.js';
import { FARBEN, nameszug } from '../../models/lafamila.js';
import { css, dunkel, piktogramm, ton } from '../../models/piktogramme.js';
import { SCHRIFTEN, setze, umbruch } from '../../schriftsatz.js';
import { hashString, mulberry32, shuffle } from '../../util.js';
import { isModellstadt } from './ortsprofil.js';
import { PAL } from './palette.js';

const TAU = Math.PI * 2;
const WEISS = css(PAL.marking);
const TINTE = css(PAL.ink);
const ROT = css(PAL.red);

// ---------------------------------------------------------------------------
// Zeichnen. Jedes Feld kommt als [x, y, w, h] in Pixeln an; der Aufrufer schneidet am Rand des Felds ab, deshalb dürfen
// Hintergründe ringsum überstehen (gegen Ausbluten in den Mip-Stufen).

function grund(c, farbe, [x, y, w, h]) {
  c.fillStyle = farbe;
  c.fillRect(x - 8, y - 8, w + 16, h + 16);
}
function linie(c, farbe, breite, ...punkte) {
  c.strokeStyle = farbe;
  c.lineWidth = breite;
  c.beginPath();
  punkte.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
function scheibe(c, farbe, x, y, r) {
  c.fillStyle = farbe;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

// Das kleine Zeichen vor dem Namen, wenn der Eintrag kein eigenes nennt: wie auf dem alten Schild der Ladenart
const ZEICHEN = { bakery: 'bell', ice: 'cone', kiosk: 'heart', pharmacy: 'cross', bank: 'pig', flowers: 'flower', cafe: 'cup', cinema: 'star', electro: 'plug', books: 'book', travel: 'cloud', toys: 'heart' };

/** Wie die Namen der Läden im Atlas stehen: Name → { x (linker Rand), y (Mitte der Zeile), schrift, px } in Pixeln. */
const GESETZT = new Map();
/**
 * Wo das Zeichen Nummer i im Namen n im Atlas steht: { x, y (Mitte der Zeile), px (Schriftgröße) }, oder null, solange er
 * nicht gezeichnet ist (das Beweisfoto kringelt den Deppenapostroph ein, main/bild.js). c: irgendeine Leinwand zum Messen.
 */
export function zeichenLage(c, n, i) {
  const g = GESETZT.get(n);
  if (!g) return null;
  c.font = g.schrift(g.px);
  return { x: g.x + c.measureText(n.slice(0, i)).width + c.measureText(n[i]).width / 2, y: g.y, px: g.px };
}

/**
 * Name eines Ladens mit seinem Zeichen davor, zusammen mittig im Feld [x, y, w, h]. symbole: die einfarbigen Zeichnungen
 * des Atlas (citycore.js ICONS); schreib(text, feld, px) setzt die Schrift, wenn sie besonders aussieht (Neon).
 */
function name(c, f, [x, y, w, h], symbole, { schrift, farbe = f.fg, max, rand = null, randBreite = 0, schreib = null }) {
  const zeichen = f.bild ?? f.icon ?? ZEICHEN[f.an] ?? '';
  const z = zeichen ? h * 0.94 : 0;
  const luecke = zeichen ? 8 : 0;
  const { px } = umbruch(c, f.n, schrift, w - z - luecke, h, { max });
  c.font = schrift(px);
  const b = c.measureText(f.n).width;
  const x0 = x + (w - b - z - luecke) / 2;
  if (f.bild) piktogramm(c, f.bild, x0 + z / 2, y + h / 2, z);
  else if (zeichen) {
    c.fillStyle = farbe;
    c.strokeStyle = farbe;
    symbole[zeichen](c, x0 + z / 2, y + h / 2, z);
  }
  const feld = [x0 + z + luecke, y, b + 1, h];
  if (schreib) schreib(feld, px);
  else setze(c, f.n, feld, { schrift, farbe, max: px, links: true, rand, randBreite });
  if (schildSprache() === 'de') GESETZT.set(f.n, { x: feld[0], y: y + h / 2, schrift, px });
}

/** Leuchtschrift Buchstabe für Buchstabe; aus: Nummern der kaputten Buchstaben. */
function neon(c, text, [x, y, , h], px, schrift, farbe, bg, aus = []) {
  c.font = schrift(px);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const Y = y + h / 2 + px * 0.04;
  for (const [schein, an] of [[9, true], [4, true], [0, true], [0, false]]) {
    c.shadowColor = farbe;
    c.shadowBlur = schein;
    c.fillStyle = an ? ton(farbe, schein ? 0 : 0.45) : ton(bg, 0.3);
    [...text].forEach((b, i) => {
      if (b !== ' ' && an !== aus.includes(i)) c.fillText(b, x + c.measureText(text.slice(0, i)).width, Y);
    });
  }
  c.shadowBlur = 0;
}

/** Aufmachungen der Ladenschilder: (c, [x, y, w, h], Eintrag aus LAEDEN, symbole). */
export const SCHILD_ARTEN = {
  // lackiertes Schild: oben der Name, unten ein Band in der Schriftfarbe mit dem Spruch
  band(c, [x, y, w, h], f, symbole) {
    grund(c, f.bg, [x, y, w, h]);
    c.fillStyle = f.fg;
    c.fillRect(x - 8, y + h - 21, w + 16, 40);
    name(c, f, [x + 8, y + 1, w - 16, h - 23], symbole, { schrift: SCHRIFTEN[f.schrift ?? 'rund'], max: 30 });
    setze(c, f.s, [x + 6, y + h - 20, w - 12, 20], { schrift: SCHRIFTEN.klar, farbe: f.bg, max: 17 });
  },
  // feiner Rahmen wie bei den alten Schildern
  rahmen(c, [x, y, w, h], f, symbole) {
    grund(c, f.bg, [x, y, w, h]);
    c.strokeStyle = f.fg;
    c.lineWidth = 2;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    name(c, f, [x + 12, y + 4, w - 24, 28], symbole, { schrift: SCHRIFTEN[f.schrift ?? 'rund'], max: 27 });
    setze(c, f.s, [x + 10, y + 32, w - 20, 19], { schrift: SCHRIFTEN.klar, farbe: f.fg, max: 16 });
  },
  // drei Bretter mit Fugen, Maserung und Nägeln
  holz(c, [x, y, w, h], f, symbole) {
    grund(c, f.bg, [x, y, w, h]);
    const b = (h + 8) / 3;
    [0.07, 0, -0.08].forEach((k, i) => {
      const Y = y - 4 + i * b;
      c.fillStyle = ton(f.bg, k);
      c.fillRect(x - 8, Y, w + 16, b);
      for (const [dy, von, bis] of [[0.3, 0.02, 0.55], [0.62, 0.3, 0.98], [0.8, 0.05, 0.4]]) {
        linie(c, ton(f.bg, k - 0.12), 1, [x + w * von, Y + b * dy], [x + w * (von + bis) / 2, Y + b * dy + 1.5], [x + w * bis, Y + b * dy]);
      }
      if (i) linie(c, ton(f.bg, -0.45), 1.5, [x - 8, Y], [x + w + 8, Y]);
      for (const X of [x + 5, x + w - 5]) scheibe(c, ton(f.bg, -0.5), X, Y + b / 2, 2);
    });
    const rand = { rand: ton(f.bg, -0.45), randBreite: 3 };
    name(c, f, [x + 14, y + 2, w - 28, 31], symbole, { schrift: SCHRIFTEN[f.schrift ?? 'serif'], max: 29, ...rand });
    setze(c, f.s, [x + 14, y + 34, w - 28, 19], { schrift: SCHRIFTEN.klar, farbe: f.fg, max: 17, ...rand });
  },
  // Kreidetafel im Holzrahmen
  tafel(c, [x, y, w, h], f, symbole) {
    grund(c, css(PAL.wood), [x, y, w, h]);
    c.fillStyle = f.bg;
    c.fillRect(x + 4, y + 4, w - 8, h - 8);
    c.fillStyle = ton(f.bg, 0.06);
    for (const [u, v, a, b] of [[0.2, 0.4, 0.13, 0.22], [0.72, 0.62, 0.2, 0.2], [0.5, 0.3, 0.1, 0.12]]) {
      c.beginPath();
      c.ellipse(x + w * u, y + h * v, w * a, h * b, -0.1, 0, TAU);
      c.fill();
    }
    name(c, f, [x + 10, y + 5, w - 20, 27], symbole, { schrift: SCHRIFTEN.comic, max: 26 });
    setze(c, f.s, [x + 10, y + 31, w - 20, 19], { schrift: SCHRIFTEN.comic, farbe: WEISS, max: 17 });
  },
  // Leuchtschrift auf dunklem Grund, manche Buchstaben gehen nicht mehr (aus)
  neon(c, [x, y, w, h], f, symbole) {
    grund(c, f.bg, [x, y, w, h]);
    c.strokeStyle = ton(f.bg, 0.22);
    c.lineWidth = 2;
    c.strokeRect(x + 2, y + 2, w - 4, h - 4);
    const schrift = SCHRIFTEN[f.schrift ?? 'rund'];
    name(c, f, [x + 12, y + 3, w - 24, 30], symbole, { schrift, max: 28, schreib: (feld, px) => neon(c, f.n, feld, px, schrift, f.fg, f.bg, f.aus) });
    setze(c, f.s, [x + 10, y + 33, w - 20, 18], { schrift: SCHRIFTEN.klar, farbe: WEISS, max: 16 });
  },
};

// Zeile am Fuß eines Plakats auf einem Band in der Schriftfarbe
function fuss(c, [x, y, w, h], f, hoch) {
  c.fillStyle = f.fg;
  c.fillRect(x - 8, y + h - hoch, w + 16, hoch + 8);
  setze(c, f.s, [x + 4, y + h - hoch + 2, w - 8, hoch - 3], { schrift: SCHRIFTEN.klar, farbe: f.bg, zeilen: 3, max: 15, abstand: 1.12 });
}
// Zwei Muster wie QR-Codes, ohne Inhalt: Augen in drei Ecken, der Rest aus einer festen Saat
function qr(c, farbe, x, y, s, saat) {
  const n = 17;
  const e = s / n;
  const rnd = mulberry32(saat);
  c.fillStyle = WEISS;
  c.fillRect(x - e, y - e, s + 2 * e, s + 2 * e);
  c.fillStyle = farbe;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < n; k++) {
      const auge = (i < 6 && k < 6) || (i < 6 && k > n - 7) || (i > n - 7 && k < 6);
      if (!auge && rnd() < 0.48) c.fillRect(x + k * e, y + i * e, e + 0.3, e + 0.3);
    }
  }
  for (const [i, k] of [[0, 0], [0, n - 5], [n - 5, 0]]) {
    c.fillStyle = farbe;
    c.fillRect(x + k * e, y + i * e, 5 * e, 5 * e);
    c.fillStyle = WEISS;
    c.fillRect(x + (k + 1) * e, y + (i + 1) * e, 3 * e, 3 * e);
    c.fillStyle = farbe;
    c.fillRect(x + (k + 2) * e, y + (i + 2) * e, e, e);
  }
}

/** Aufmachungen der Plakate und Kinoplakate: (c, [x, y, w, h], Eintrag aus PLAKATE oder FILME). */
export const PLAKAT_ARTEN = {
  // Überschrift, Bild und Zeile; zwei Formen, je nach Text
  bild(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    const cx = x + w / 2;
    if (hashString(f.deutsch ?? f.n) % 2 || !f.s) {
      // (oben die Überschrift, eine kurze lässt dem Bild mehr Platz; ohne Zeile am Fuß rückt es nach unten)
      const kurz = !/[ -]/.test(f.n);
      setze(c, f.n, [x + 5, y + 5, w - 10, kurz ? 34 : f.s ? 60 : 82], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: f.s ? 3 : 4, max: 25 });
      const r = kurz ? 48 : f.s ? 35 : 42;
      const my = y + (kurz ? 90 : f.s ? 104 : 134);
      scheibe(c, dunkel(f.bg) ? ton(f.bg, 0.72) : ton(f.bg, 0.6), cx, my, r);
      piktogramm(c, f.bild, cx, my, r * 1.5);
      if (f.s) fuss(c, [x, y, w, h], f, 42);
    } else {
      c.fillStyle = dunkel(f.bg) ? ton(f.bg, 0.72) : ton(f.bg, -0.12);
      c.fillRect(x - 8, y - 8, w + 16, 92);
      piktogramm(c, f.bild, cx, y + 42, 70);
      setze(c, f.n, [x + 5, y + 88, w - 10, 50], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: 3, max: 25 });
      fuss(c, [x, y, w, h], f, 40);
    }
  },
  // Aushang ohne Bild
  text(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    c.strokeStyle = f.fg;
    c.lineWidth = 3;
    c.strokeRect(x + 4, y + 4, w - 8, h - 8);
    c.lineWidth = 1;
    c.strokeRect(x + 8, y + 8, w - 16, h - 16);
    setze(c, f.n, [x + 12, y + 14, w - 24, 96], { schrift: SCHRIFTEN.klar, farbe: f.fg, zeilen: 4, max: 26 });
    linie(c, f.fg, 2, [x + 24, y + 115], [x + w - 24, y + 115]);
    setze(c, f.s, [x + 12, y + 119, w - 24, 52], { schrift: SCHRIFTEN.klar, farbe: f.fg, zeilen: 3, max: 16 });
  },
  // jede Zeile kleiner als die davor
  kleiner(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    c.strokeStyle = f.fg;
    c.lineWidth = 4;
    c.strokeRect(x + 3, y + 3, w - 6, h - 6);
    setze(c, f.n, [x + 9, y + 8, w - 18, 32], { schrift: SCHRIFTEN.fett, farbe: f.fg, max: 30 });
    let Y = y + 43;
    let px = 19;
    for (const t of f.s.split('|')) {
      px = setze(c, t, [x + 8, Y, w - 16, px], { schrift: SCHRIFTEN.schmal, farbe: TINTE, max: px }).px;
      Y += px + 3;
      px = Math.max(10, px - 1);
    }
  },
  // zwei QR-Codes auf einem Haufen
  qr(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    setze(c, f.n, [x + 5, y + 5, w - 10, 50], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: 3, max: 22 });
    qr(c, f.fg, x + 12, y + 62, 62, 7);
    c.save();
    c.translate(x + 76, y + 112);
    c.rotate(0.22);
    qr(c, f.fg, -31, -31, 62, 23);
    c.restore();
    setze(c, f.s, [x + 5, y + h - 28, w - 10, 24], { schrift: SCHRIFTEN.klar, farbe: ROT, zeilen: 2, max: 17 });
  },
  // freie Werbefläche: gestrichelter Rand, Diagonalen
  leer(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    const [a, b, d, e] = [x + 8, y + 8, x + w - 8, y + h - 8];
    c.setLineDash([8, 6]);
    linie(c, f.fg, 2, [a, b], [d, b], [d, e], [a, e], [a, b]);
    c.setLineDash([]);
    linie(c, ton(f.fg, 0.55), 1.5, [a, b], [d, e]);
    linie(c, ton(f.fg, 0.55), 1.5, [d, b], [a, e]);
    c.fillStyle = f.bg;
    c.fillRect(x + 4, y + 52, w - 8, 80);
    setze(c, f.n, [x + 6, y + 54, w - 12, 30], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: 2, max: 26 });
    setze(c, f.s, [x + 10, y + 86, w - 20, 44], { schrift: SCHRIFTEN.klar, farbe: f.fg, zeilen: 3, max: 16 });
  },
  // Liste, vor jeder Zeile ein rotes Kreuz
  liste(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    c.fillStyle = f.fg;
    c.fillRect(x - 8, y - 8, w + 16, 62);
    setze(c, f.n, [x + 5, y + 3, w - 10, 48], { schrift: SCHRIFTEN.klar, farbe: f.bg, zeilen: 3, max: 21 });
    const zeilen = f.s.split('|');
    const hoch = (h - 62) / zeilen.length;
    c.lineCap = 'round';
    zeilen.forEach((t, i) => {
      const Y = y + 58 + (i + 0.5) * hoch;
      for (const s of [-1, 1]) linie(c, ROT, 4, [x + 9, Y - s * 6], [x + 21, Y + s * 6]);
      setze(c, t, [x + 29, Y - hoch / 2, w - 34, hoch], { schrift: SCHRIFTEN.klar, farbe: f.fg, max: 17, links: true });
    });
    c.lineCap = 'butt';
  },
  // Kinoplakat: das Bild im Scheinwerfer, der Titel groß darunter
  film(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    const cx = x + w / 2;
    const licht = c.createRadialGradient(cx, y + 54, 6, cx, y + 54, 78);
    licht.addColorStop(0, ton(f.bg, 0.62));
    licht.addColorStop(0.55, ton(f.bg, 0.3));
    licht.addColorStop(1, f.bg);
    c.fillStyle = licht;
    c.fillRect(x - 8, y - 8, w + 16, 116);
    piktogramm(c, f.bild, cx, y + 54, 86);
    setze(c, f.n, [x + 5, y + 102, w - 10, 42], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: 2, max: 28, abstand: 1.02 });
    linie(c, f.fg, 1.5, [x + 30, y + 146], [x + w - 30, y + 146]);
    setze(c, f.s, [x + 5, y + 148, w - 10, 35], { schrift: SCHRIFTEN.klar, farbe: f.fg, zeilen: 3, max: 14, abstand: 1.1 });
  },
  // ein Film, auf dem man nichts sieht
  dunkel(c, [x, y, w, h], f) {
    grund(c, f.bg, [x, y, w, h]);
    c.strokeStyle = ton(f.bg, 0.2);
    c.lineWidth = 1.5;
    c.strokeRect(x + 5, y + 5, w - 10, h - 10);
    setze(c, f.n, [x + 10, y + 92, w - 20, 52], { schrift: SCHRIFTEN.fett, farbe: f.fg, zeilen: 3, max: 22 });
    setze(c, f.s, [x + 10, y + 148, w - 20, 28], { schrift: SCHRIFTEN.klar, farbe: f.fg, zeilen: 2, max: 14 });
  },
};

/** „So einen hässlichen Stern wie bei komischen Pizza-Flyern“ um den Ursprung malen, r: bis zu den Spitzen. */
function zacken(c, farbe, r) {
  c.fillStyle = farbe;
  c.beginPath();
  for (let i = 0; i < 28; i++) {
    const [a, q] = [(i / 28) * TAU, i % 2 ? r * 0.8 : r];
    if (i) c.lineTo(Math.cos(a) * q * 1.5, Math.sin(a) * q);
    else c.moveTo(q * 1.5, 0);
  }
  c.closePath();
  c.fill();
}

/** Pappschild eines Fans: von Hand beschrieben, jedes ein wenig schief. stern: Farbe eines Sterns hinter der Schrift. */
function pappe(c, [x, y, w, h], f) {
  grund(c, f.bg, [x, y, w, h]);
  const k = hashString(f.deutsch ?? f.t);
  for (let i = 0; i < 9; i++) linie(c, ton(f.bg, dunkel(f.bg) ? 0.05 : -0.04), 2, [x + (i + 0.5) * (w / 9), y - 8], [x + (i + 0.5) * (w / 9), y + h + 8]);
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate((((k >>> 3) % 5) - 2) * 0.012);
  if (f.stern) zacken(c, f.stern, h / 2 - 3);
  setze(c, f.t, [-w / 2 + 6, -h / 2 + 5, w - 12, h - 10], { schrift: SCHRIFTEN[['comic', 'rund', 'comic'][k % 3]], farbe: f.fg, max: 32, abstand: 1.15 });
  c.restore();
}

/** Banner der Fans an einer Brücke: ein bemaltes Bettlaken, w × h Pixel; „|“ trennt zwei Zeilen. */
export function zeichneBanner(c, w, h, text) {
  const k = hashString(text);
  c.fillStyle = [WEISS, css(PAL.chalk), ton(css(PAL.haze), 0.4)][k % 3];
  c.fillRect(0, 0, w, h);
  const farben = [ton(css(PAL.red), -0.15), css(PAL.signBlue), TINTE, ton(css(PAL.signGreen), -0.2)];
  setze(c, text, [26, 8, w - 52, h - 16], { schrift: SCHRIFTEN.comic, farbe: farben[(k >>> 4) % farben.length], zeilen: 2, max: 120, abstand: 1.12 });
  // Falten im Stoff, bei jedem Spruch andere
  const rnd = mulberry32(k);
  c.strokeStyle = 'rgba(0,0,0,0.15)';
  c.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(0, rnd() * h);
    c.bezierCurveTo(w * 0.3, rnd() * h, w * 0.7, rnd() * h, w, rnd() * h);
    c.stroke();
  }
}

// ---------------------------------------------------------------------------
// Felder im Schilder-Atlas (citycore.js, 2048 × 2048). Der alte Teil liegt unverändert oben links (1024 × 1024); hier die
// freien Flächen daneben und darunter, je Maß [x, y, Spalten, Zeilen]. Sie sind bis auf den letzten Platz belegt: Wer
// ein Schild ergänzt, muss den Atlas vergrößern oder ein anderes herausnehmen.
const PLAETZE = {
  lang: { w: 512, h: 64, frei: [[1024, 0, 2, 16]] },
  mittel: { w: 384, h: 64, frei: [[0, 1024, 5, 10]] },
  plakat: { w: 128, h: 192, frei: [[1920, 1024, 1, 3], [0, 1664, 12, 2]] },
  // (das letzte neben den kurzen Schriftzügen, citycore.js ATLAS_FIXED)
  fan: { w: 160, h: 96, frei: [[1536, 1664, 3, 4], [768, 640, 1, 1]] },
};
// Der Rest unter den drei Plakaten am rechten Rand reicht für den Schriftzug. Kein zweiter Atlas.
export const MARKT_FELD = ['s:laFamila', 1920, 1600, 128, 32, (ctx, x, y, w, h) => {
  ctx.fillStyle = css(FARBEN.creme);
  ctx.fillRect(x, y, w, h);
  nameszug(ctx, [x + 2, y + 1, w - 4, h - 2]);
}];

/** Ladenarten mit langem Schild (512 px); die anderen haben ein mittleres (384 px). */
const LANG = new Set(['inn', 'hotel', 'toys', 'doner', 'travel', 'books', 'driving']);

const ALTE_PLAKATE = ['p:live', 'p:fest', 'p:floh'];
const ALTE_FANSCHILDER = ['f:hallo', 'f:danke', 'f:ehre', 'f:live'];
/** Grundfelder der Bausteine, die beim Zusammensetzen eine andere Aufschrift bekommen können (schildwahl). */
export const GRUNDFELDER = [...new Set(LAEDEN.map((f) => f.an)), ...ALTE_PLAKATE, ...ALTE_FANSCHILDER];

/** [Schlüssel, x, y, w, h, Zeichenfunktion (c, x, y, w, h, symbole)] je Aufschrift. */
export const SCHILD_FELDER = [];
/**
 * Je Gruppe (Ladenart, 'plakat', 'film', 'fan') die Felder, die sich dort abwechseln: { key, ort, nurDeutsch }. nurDeutsch:
 * Dieses Schild hängt nur, wo es auf Deutsch dasteht.
 */
const GRUPPEN = new Map();
{
  const plaetze = {};
  for (const [mass, { frei }] of Object.entries(PLAETZE)) {
    plaetze[mass] = frei.flatMap(([x, y, spalten, zeilen]) => Array.from({ length: spalten * zeilen }, (_, i) => [x + (i % spalten) * PLAETZE[mass].w, y + Math.floor(i / spalten) * PLAETZE[mass].h]));
  }
  const setzeFeld = (gruppe, mass, key, { ort, nurDeutsch, n, s, t }, zeichne) => {
    const platz = plaetze[mass].shift();
    if (!platz) throw new Error(`Schilder-Atlas: kein Platz mehr für ${key} (${mass})`);
    SCHILD_FELDER.push([key, platz[0], platz[1], PLAETZE[mass].w, PLAETZE[mass].h, zeichne]);
    if (!GRUPPEN.has(gruppe)) GRUPPEN.set(gruppe, []);
    GRUPPEN.get(gruppe).push({ key, ort, nurDeutsch, eszett: `${n}${s}${t}`.includes('ß') });
  };
  // die Schilder von früher wechseln sich mit ab
  for (const an of new Set(LAEDEN.map((f) => f.an))) GRUPPEN.set(an, [{ key: an }]);
  GRUPPEN.set('plakat', ALTE_PLAKATE.map((key) => ({ key })));
  GRUPPEN.set('fan', ALTE_FANSCHILDER.map((key) => ({ key })));
  LAEDEN.forEach((f, i) => setzeFeld(f.an, LANG.has(f.an) ? 'lang' : 'mittel', 'laden:' + i, f, (c, x, y, w, h, symbole) => SCHILD_ARTEN[f.art ?? 'band'](c, [x, y, w, h], eintragWort(f), symbole)));
  FILME.forEach((f, i) => setzeFeld('film', 'plakat', 'film:' + i, f, (c, x, y, w, h) => PLAKAT_ARTEN[f.art ?? 'film'](c, [x, y, w, h], eintragWort(f))));
  PLAKATE.forEach((f, i) => setzeFeld('plakat', 'plakat', 'plakat:' + i, f, (c, x, y, w, h) => PLAKAT_ARTEN[f.art ?? 'bild'](c, [x, y, w, h], eintragWort(f))));
  FANSCHILDER.forEach((f, i) => setzeFeld('fan', 'fan', 'fan:' + i, f, (c, x, y, w, h) => pappe(c, [x, y, w, h], eintragWort(f))));
}

/** Gruppe, aus der ein Grundfeld seine Aufschrift bekommt; film: Die Plakate am Kino kündigen Filme an. */
export function schildGruppe(grundfeld, film = false) {
  if (grundfeld.startsWith('p:')) return film ? 'film' : 'plakat';
  return grundfeld.startsWith('f:') ? 'fan' : grundfeld;
}

// ---------------------------------------------------------------------------
// Auswahl je Ort

const NACHBARN = 6;
let naehe = null;
/**
 * Wer wessen Schild nicht wiederholen soll: { nachbarn: je Ort (Nummer in places) Map Nachbar → Gewicht, folge: alle
 * Orte in der Reihenfolge, in der sie wählen – jeder nach seinem nächsten Nachbarn }. Es zählen die NACHBARN nächsten
 * in beiden Richtungen, der allernächste weit mehr als alle anderen zusammen. Die SkylineTV-LIVE-Stadt zählt nicht mit,
 * sie hat ihre eigenen Schilder. Ebenso wählen die Orte ihren Laden an der Parklücke (ladenwahl.js). Einmal gerechnet.
 */
export function nachbarschaft() {
  if (naehe) return naehe;
  const nachbarn = places.map(() => new Map());
  const naechster = places.map((_, i) => i);
  const zaehlt = places.map((p) => !isModellstadt(p));
  places.forEach((a, i) => {
    if (!zaehlt[i]) return;
    const kx = Math.cos((a.lat * Math.PI) / 180);
    const best = []; // die nächsten, aufsteigend: [Abstand (Grad im Quadrat), Nummer]
    places.forEach((b, j) => {
      if (i === j || !zaehlt[j]) return;
      const d = (b.lat - a.lat) ** 2 + ((b.lon - a.lon) * kx) ** 2;
      if (best.length === NACHBARN && d >= best[NACHBARN - 1][0]) return;
      let k = best.length;
      while (k > 0 && best[k - 1][0] > d) k--;
      best.splice(k, 0, [d, j]);
      if (best.length > NACHBARN) best.pop();
    });
    naechster[i] = best[0][1];
    best.forEach(([, j], rang) => {
      // (Zweierpotenzen: Ihre Summen sind genau, gleiche Lasten also wirklich gleich)
      const gewicht = rang ? 2 ** -rang : 1024;
      for (const [x, y] of [[i, j], [j, i]]) nachbarn[x].set(y, Math.max(gewicht, nachbarn[x].get(y) ?? 0));
    });
  });
  const folge = new Set();
  const offen = new Set();
  const reiheEin = (i) => {
    if (offen.has(i)) return; // (zwei Orte, die einander die nächsten sind)
    offen.add(i);
    reiheEin(naechster[i]);
    folge.add(i);
  };
  places.forEach((_, i) => reiheEin(i));
  naehe = { nachbarn, folge };
  return naehe;
}

/** Was an einem Ort nicht hängt: im Ausland, was nur auf Deutsch ein Witz ist, in der Schweiz und in Liechtenstein alles mit ß. */
const OHNE_ESZETT = new Set(['CH', 'LI']);
const fehlt = (place, f) => (f.nurDeutsch && spracheVon(place) !== 'de') || (f.eszett && OHNE_ESZETT.has(place.cc));

let vorne = null; // Gruppe → je Ort (Nummer in places) der Platz in GRUPPEN, der dort zuerst hängt
/**
 * Was wo zuerst hängt: am Fundort das Fundstück, sonst das Schild, das die Nachbarn am wenigsten zeigen. Einmal für alle
 * Orte gerechnet (wenige Millisekunden).
 */
function vorneJeOrt() {
  if (vorne) return vorne;
  const { nachbarn, folge } = nachbarschaft();
  vorne = new Map();
  for (const [gruppe, felder] of GRUPPEN) {
    const v = places.map((p) => felder.findIndex((f) => f.ort === p.key));
    for (const i of folge) {
      if (v[i] >= 0) continue;
      const last = felder.map(() => 0);
      for (const [j, gewicht] of nachbarn[i]) if (v[j] >= 0) last[v[j]] += gewicht;
      felder.forEach((f, k) => fehlt(places[i], f) && (last[k] = Infinity));
      const wenig = Math.min(...last);
      const frei = last.flatMap((n, k) => (n === wenig ? [k] : []));
      v[i] = frei[hashString(gruppe + ' ' + places[i].key) % frei.length];
    }
    vorne.set(gruppe, v);
  }
  return vorne;
}

/**
 * Reihenfolge der Schilder einer Gruppe an einem Ort: die Fundstücke des Orts, das vordere, dann alle anderen. Welche
 * Sprache darauf steht, entscheidet das Blatt des Orts (schilder-sprachen.js).
 */
export function schildReihe(place, gruppe) {
  const alle = GRUPPEN.get(gruppe);
  const felder = alle.filter((f) => !fehlt(place, f));
  const key = place.key ?? place.name ?? 'Ort';
  const i = places.findIndex((p) => p.key === key);
  const rest = shuffle([...felder], mulberry32(hashString(`Schilder ${gruppe} ${key}`)));
  const zuerst = felder.filter((f) => f.ort && f.ort === key);
  if (!zuerst.length && i >= 0) zuerst.push(alle[vorneJeOrt().get(gruppe)[i]]);
  return [...zuerst, ...rest.filter((f) => !zuerst.includes(f))].map((f) => f.key);
}

/**
 * Schilder eines Orts verteilen. Ergebnis: Funktion (it, grundfeld, { film, hinten }) → Schlüssel des Felds, das der
 * Baustein it dort zeigt; für die SkylineTV-LIVE-Stadt null (dort bleibt alles, wie es ist). Derselbe Baustein bekommt
 * immer dasselbe Schild (nah wie fern). film: Plakate am Kino; hinten: Die Häuser der Stadttiefe und die Fans am Ziel
 * zählen vom Ende der Reihe her, denn sie entstehen vor der Häuserzeile, und deren erstes Haus soll das vordere Schild
 * bekommen. haengt: was bisher wo hängt, [{ it, feld, lage: Mitte und Maß im Rahmen des Bausteins (citycore.js
 * schildLagen) }] – game/schilderjagd.js sucht darin nach dem Deppenapostroph.
 */
export function schildwahl(place) {
  if (isModellstadt(place)) return null;
  const reihen = new Map();
  const zahl = new Map();
  const gemerkt = new Map();
  const wahl = (it, grundfeld, { film = false, hinten = false, lage = null } = {}) => {
    const gruppe = schildGruppe(grundfeld, film);
    if (!gemerkt.has(it)) gemerkt.set(it, new Map());
    const meine = gemerkt.get(it);
    if (!meine.has(grundfeld)) {
      if (!reihen.has(gruppe)) reihen.set(gruppe, schildReihe(place, gruppe));
      const reihe = reihen.get(gruppe);
      const z = gruppe + (hinten ? ' hinten' : '');
      const n = zahl.get(z) ?? 0;
      zahl.set(z, n + 1);
      const feld = reihe[hinten ? reihe.length - 1 - (n % reihe.length) : n % reihe.length];
      meine.set(grundfeld, feld);
      wahl.haengt.push({ it, feld, lage });
    }
    return meine.get(grundfeld);
  };
  wahl.haengt = [];
  return wahl;
}
