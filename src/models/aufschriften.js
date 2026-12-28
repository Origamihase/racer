// Aufschriften der Fahrzeuge (Texte mit Quelle: src/data-aufschriften.js) als Bilder. Ihre Flächen am Wagen baut
// models/schriftflaechen.js.
//
// - Planen und Heckportale der Sattelzüge: zeichnePlane, zeichneHeck. models/vehicles.js hält davon zwölf Plätze und
//   beschreibt einen neu, wenn ein Lkw in den Verkehr kommt (so viele Leinwände wie vor dem 22.12.2026, aber beliebig
//   viele Firmen).
// - Alles Kleinere steht einmal auf einem gemeinsamen Blatt (folien): Tafeln der Transporter, Bänder der Wohnmobile,
//   Aufkleber und Kennzeichen. Jede Aufschrift hat ihr Material mit einem Blick auf ihr Feld (schrift.js schriftBlick):
//   eine Textur auf der Grafikkarte statt einer je Kennzeichen.
// - Im Ausland stehen sie in der Landessprache da (Wunsch des Eigentümers, 28.12.2026, #603; Texte: aufschriften/fahrzeuge.js):
//   Planen und Heckportale in der Sprache, in der man sie zeichnet (inSprache), die Folien auf einem zweiten Blatt
//   (fremdeFolien). Die Aufmachung richtet sich nach dem deutschen Text und bleibt überall dieselbe.
import { eintragWort, wort } from '../aufschriften/sprachen.js';
import { W } from '../curve.js';
import { schriftBlick, schriftTextur } from '../schrift.js';
import { SCHRIFTEN, setze } from '../schriftsatz.js';
import { leinwandTextur, zeichneKennzeichen } from '../textures.js';
import { hashString } from '../util.js';
import { AUFKLEBER, KENNZEICHEN, TRANSPORTER, WOHNMOBILE } from '../data-aufschriften.js';
import { PAL } from '../world/kit/palette.js';
import { Schilderblaetter } from '../world/kit/schilder-sprachen.js';
import { nameszug, parkplatzZeile } from './lafamila.js';
import { css, dunkel, piktogramm, ton } from './piktogramme.js';

/** Größe der Leinwände je Platz eines Sattelzugs (die Plane misst 13,6 × 2,75 m, das Heckportal 2,55 × 2,75 m). */
export const PLANE_PX = { w: 1024, h: 256 };
export const HECK_PX = { w: 384, h: 384 };

const TINTE = css(PAL.ink);
const WEISS = css(PAL.marking);
const ROT = css(PAL.red);

function scheibe(ctx, farbe, x, y, r) {
  ctx.fillStyle = farbe;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
function vieleck(ctx, farbe, punkte) {
  ctx.fillStyle = farbe;
  ctx.beginPath();
  punkte.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Planen der Sattelzüge
//
// Die Leinwand (4 : 1) liegt auf einer Seite von 13,6 × 2,75 m: Alles darauf ist um 24 % in die Breite gezogen. Die
// neuen Aufmachungen zeichnen deshalb in einem Feld mit dem wahren Seitenverhältnis (PLANE_B × 256) und stauchen es.
const PLANE_B = Math.round((256 * 13.6) / 2.75);

function falten(ctx, bg) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PLANE_PX.w, PLANE_PX.h);
  ctx.fillStyle = dunkel(bg) ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)';
  for (let x = 0; x < PLANE_PX.w; x += 64) ctx.fillRect(x, 0, 6, PLANE_PX.h);
}
const spruchFarbe = (f) => (dunkel(f.bg) ? f.fg : TINTE);

/** Eine Felge samt Reifen, von vorn: fünf doppelte Speichen, Nabe in der Farbe farbe. */
function felge(ctx, x, y, r, farbe) {
  const [silber, tief] = [css(PAL.sidewalk), css(PAL.darkMetal)];
  scheibe(ctx, TINTE, x, y, r);
  scheibe(ctx, silber, x, y, r * 0.8);
  scheibe(ctx, tief, x, y, r * 0.7);
  const bei = (w, q) => [x + Math.cos(w) * r * q, y + Math.sin(w) * r * q];
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * Math.PI * 2 - Math.PI / 2;
    for (const s of [-1, 1]) vieleck(ctx, s < 0 ? WEISS : silber, [bei(w + s * 0.05, 0.14), bei(w + s * 0.08, 0.74), bei(w + s * 0.3, 0.74), bei(w + s * 0.7, 0.2)]);
  }
  scheibe(ctx, silber, x, y, r * 0.22);
  scheibe(ctx, farbe, x, y, r * 0.13);
}

/**
 * Aufmachungen: Funktion (ctx, f, original) je Name (f.art), f mit den Texten in der Sprache, die gerade gezeichnet wird, original
 * mit den deutschen; das Feld ist PLANE_B × 256, „klassisch“ zeichnet in der Leinwand.
 */
export const PLANEN_ARTEN = {
  // die Aufmachung der ersten zwölf Firmen: großer schräger Name, Spruch, Balken unten
  klassisch(ctx, f) {
    const { w, h } = PLANE_PX;
    ctx.fillStyle = f.fg;
    ctx.fillRect(0, h - 34, w, 20);
    setze(ctx, f.n, [40, h * 0.4 - 60, w - 80, 120], { schrift: SCHRIFTEN.schraeg, farbe: f.fg, max: 92 });
    setze(ctx, f.s, [60, h * 0.72 - 24, w - 120, 48], { schrift: SCHRIFTEN.klar, farbe: spruchFarbe(f), max: 34 });
  },
  // Bild auf einer Seite, Name und Spruch daneben; drei Formen im Wechsel (nach dem Namen, also je Firma immer gleich)
  bild(ctx, f, original) {
    const B = PLANE_B;
    const form = hashString(original.n) % 3;
    const schrift = [SCHRIFTEN.fett, SCHRIFTEN.schmal, SCHRIFTEN.rund][hashString(original.s) % 3];
    let feld;
    let mx;
    if (form === 0) {
      // schräger Block in der Akzentfarbe am rechten Ende, davor ein schmaler Streifen
      vieleck(ctx, f.fg, [[B - 330, 0], [B, 0], [B, 256], [B - 400, 256]]);
      vieleck(ctx, f.fg, [[B - 366, 0], [B - 348, 0], [B - 418, 256], [B - 436, 256]]);
      mx = B - 176;
      scheibe(ctx, WEISS, mx, 128, 112);
      feld = [56, B - 520];
    } else if (form === 1) {
      // große Scheibe links, unten ein Balken
      ctx.fillStyle = f.fg;
      ctx.fillRect(0, 222, B, 22);
      mx = 190;
      scheibe(ctx, f.fg, mx, 128, 126);
      scheibe(ctx, WEISS, mx, 128, 110);
      feld = [350, B - 400];
    } else {
      // zwei Wellen am unteren Rand, das Bild rechts darüber
      for (const [hoehe, farbe, phase] of [[62, ton(f.fg, 0.45), 0], [40, f.fg, 1.4]]) {
        ctx.fillStyle = farbe;
        ctx.beginPath();
        ctx.moveTo(0, 256);
        for (let x = 0; x < B + 30; x += 30) ctx.lineTo(x, 256 - hoehe - Math.sin((x / B) * 9 + phase) * 14);
        ctx.lineTo(B, 256);
        ctx.closePath();
        ctx.fill();
      }
      mx = B - 170;
      scheibe(ctx, WEISS, mx, 122, 108);
      feld = [56, B - 380];
    }
    piktogramm(ctx, f.bild, mx, form === 2 ? 122 : 128, 158);
    const [x, w] = feld;
    setze(ctx, f.n, [x, 26, w, 106], { schrift, farbe: f.fg, max: 104, links: form !== 1 });
    setze(ctx, f.s, [x, form === 2 ? 128 : 146, w, 56], { schrift: SCHRIFTEN.klar, farbe: spruchFarbe(f), max: 46, links: form !== 1 });
  },
  // der Name in der Mitte zwischen zweimal demselben Bild, feine Doppellinie oben und unten
  zwei(ctx, f) {
    const B = PLANE_B;
    ctx.fillStyle = f.fg;
    for (const y of [14, 24, 228, 236]) ctx.fillRect(70, y, B - 140, y === 14 || y === 236 ? 6 : 3);
    piktogramm(ctx, f.bild, 142, 128, 172);
    piktogramm(ctx, f.bild, B - 142, 128, 172);
    setze(ctx, f.n, [248, 42, B - 496, 104], { schrift: SCHRIFTEN.serif, farbe: f.fg, max: 100 });
    setze(ctx, f.s, [248, 152, B - 496, 54], { schrift: SCHRIFTEN.klar, farbe: spruchFarbe(f), max: 42 });
  },
  // leere Werbefläche: gestrichelter Rahmen, durchgestrichenes Feld für ein Bild
  rahmen(ctx, f) {
    const B = PLANE_B;
    ctx.strokeStyle = f.fg;
    ctx.lineWidth = 7;
    ctx.setLineDash([34, 20]);
    ctx.strokeRect(84, 24, B - 168, 208);
    ctx.setLineDash([]);
    ctx.lineWidth = 5;
    ctx.strokeRect(116, 58, 190, 140);
    ctx.beginPath();
    ctx.moveTo(116, 58);
    ctx.lineTo(306, 198);
    ctx.moveTo(306, 58);
    ctx.lineTo(116, 198);
    ctx.stroke();
    setze(ctx, f.n, [340, 44, B - 460, 104], { schrift: SCHRIFTEN.fett, farbe: f.fg, max: 84 });
    setze(ctx, f.s, [340, 150, B - 460, 54], { schrift: SCHRIFTEN.maschine, farbe: spruchFarbe(f), max: 46 });
  },
  // Seecontainer: gewellte Wand, Türen und Ecken aus Stahl, Name wie mit der Schablone gesprüht
  container(ctx, f) {
    const B = PLANE_B;
    for (let x = 0; x < B; x += 38) {
      ctx.fillStyle = ton(f.bg, -0.22);
      ctx.fillRect(x + 22, 20, 8, 216);
      ctx.fillStyle = ton(f.bg, 0.14);
      ctx.fillRect(x + 4, 20, 6, 216);
    }
    ctx.fillStyle = ton(f.bg, -0.35);
    ctx.fillRect(60, 0, B - 60, 16);
    ctx.fillRect(0, 238, B, 18);
    for (const x of [0, B - 26]) ctx.fillRect(x, 20, 26, 236);
    setze(ctx, f.n, [90, 36, B - 180, 118], { schrift: SCHRIFTEN.schmal, farbe: f.fg, max: 116 });
    setze(ctx, f.s, [90, 160, B - 180, 60], { schrift: SCHRIFTEN.maschine, farbe: f.fg, max: 48 });
  },
  // Stand auf der Motorshow: Vom Spruch steht nur der Anfang frei, vor dem Rest hängen Felgen. Zwischen ihnen schauen noch
  // Stücke von Buchstaben hervor
  felgen(ctx, f) {
    setze(ctx, f.n, [50, 24, 640, 112], { schrift: SCHRIFTEN.schraeg, farbe: f.fg, max: 100, links: true });
    setze(ctx, f.s, [54, 146, 600, 90], { schrift: SCHRIFTEN.klar, farbe: spruchFarbe(f), max: 40, zeilen: 2, links: true });
    const strich = (x, y, w, h) => vieleck(ctx, f.fg, [[x + 12 - y / 5, 46 + y], [x + 12 + w - y / 5, 46 + y], [x + 12 + w - (y + h) / 5, 46 + y + h], [x + 12 - (y + h) / 5, 46 + y + h]]);
    for (let i = 0; i < 10; i++) {
      // abwechselnd E, H und T
      const x = 712 + i * 54;
      if (i % 3 < 2) strich(x, 0, 16, 62);
      if (i % 3 === 0) for (const y of [0, 24, 48]) strich(x, y, 42, 14);
      else if (i % 3 === 1) for (const [dx, y, w, h] of [[28, 0, 16, 62], [0, 24, 44, 14]]) strich(x + dx, y, w, h);
      else for (const [dx, w, h] of [[0, 46, 14], [15, 16, 62]]) strich(x + dx, 0, w, h);
    }
    for (const x of [800, 984, 1168]) felge(ctx, x, 136, 92, f.bg);
  },
  // „Achtung, das ist eine Wand“: die Plane als Mauer im Läuferverband, der Text auf einem Rest Putz, der an den Rändern
  // bröckelt
  mauer(ctx, f) {
    const B = PLANE_B;
    const [lage, stein] = [256 / 9, 86];
    ctx.fillStyle = ton(f.bg, 0.45);
    ctx.fillRect(0, 0, B, 256);
    for (let r = 0; r < 9; r++) {
      for (let i = -(r % 2) / 2; i * stein < B; i++) {
        ctx.fillStyle = ton(f.bg, [0, -0.14, 0.1, -0.06, 0.18, -0.2, 0.04][(r * 11 + Math.floor(i) * 5 + 70) % 7]);
        ctx.fillRect(i * stein + 2.5, r * lage + 2, stein - 5, lage - 4);
      }
    }
    // (Kante des Putzes: feste Zacken, damit jede dieser Planen gleich aussieht)
    const zacke = (i) => [0, 11, 3, 15, 6, 1, 12, 8][i % 8];
    const [x0, x1, y0, y1] = [96, B - 96, 26, 230];
    const rand = [];
    for (let i = 0; i <= 26; i++) rand.push([x0 + ((x1 - x0) * i) / 26, y0 + zacke(i * 3)]);
    for (let i = 1; i < 6; i++) rand.push([x1 - zacke(i * 5) * 1.6, y0 + ((y1 - y0) * i) / 6]);
    for (let i = 26; i >= 0; i--) rand.push([x0 + ((x1 - x0) * i) / 26, y1 - zacke(i * 5 + 2)]);
    for (let i = 5; i > 0; i--) rand.push([x0 + zacke(i * 3 + 1) * 1.6, y0 + ((y1 - y0) * i) / 6]);
    vieleck(ctx, 'rgba(0,0,0,0.25)', rand.map(([x, y]) => [x + 4, y + 5]));
    vieleck(ctx, f.fg, rand);
    setze(ctx, f.n, [150, 56, B - 300, 86], { schrift: SCHRIFTEN.schmal, farbe: TINTE, max: 86 });
    setze(ctx, f.s, [150, 150, B - 300, 52], { schrift: SCHRIFTEN.klar, farbe: ton(f.bg, -0.25), max: 38 });
  },
  // Die Großfamilie (lafamila.js): der Schriftzug des Markts in Gifhorn, darunter die Zeile zum Parkplatz wie auf dessen Vordach
  laFamila(ctx, f) {
    const B = PLANE_B;
    ctx.fillStyle = f.fg;
    ctx.fillRect(0, 170, B, 86);
    nameszug(ctx, [80, 6, B - 160, 158]);
    parkplatzZeile(ctx, [50, 177, B - 100, 74], f.s, true);
  },
};

/** Die Plane der Firma f (data-aufschriften.js SPEDITIONEN) auf die Leinwand ctx (PLANE_PX) zeichnen. */
export function zeichnePlane(ctx, f) {
  const art = f.art || 'klassisch';
  falten(ctx, f.bg);
  ctx.save();
  if (art !== 'klassisch') ctx.scale(PLANE_PX.w / PLANE_B, 1);
  PLANEN_ARTEN[art](ctx, eintragWort(f), f);
  ctx.restore();
}

const HECK_B = Math.round((HECK_PX.h * 2.55) / 2.75);
/**
 * Das Heckportal: zwei Türen in der Farbe der Plane mit Scharnieren und Verschlussstangen, die Firma, ein Schild mit der
 * Zeile (HECKZEILEN) und die Warnstreifen unten. Zwischen Schild und Streifen bleibt neben beiden Stangen die Farbe der
 * Plane frei: Von dort nimmt sie die Fernform für Dach und Stirnwand (models/fernform.js HECK_GRUND).
 */
export function zeichneHeck(ctx, f, zeile) {
  const B = HECK_B;
  const H = HECK_PX.h;
  const hell = !dunkel(f.bg);
  ctx.save();
  ctx.scale(HECK_PX.w / B, 1);
  ctx.fillStyle = f.bg;
  ctx.fillRect(0, 0, B, H);
  // Rahmen aus Aluminium, Spalt zwischen den Türen
  ctx.fillStyle = css(PAL.steel);
  ctx.fillRect(0, 0, B, 12);
  ctx.fillRect(0, H - 34, B, 34);
  for (const x of [0, B - 12]) ctx.fillRect(x, 0, 12, H);
  ctx.fillStyle = hell ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.5)';
  ctx.fillRect(B / 2 - 2, 12, 4, H - 46);
  // Scharniere außen, je Tür eine Verschlussstange mit Griff
  for (const s of [-1, 1]) {
    ctx.fillStyle = css(PAL.roof[3]);
    for (const y of [48, 176, 300]) ctx.fillRect(B / 2 + s * (B / 2 - 14) - 9, y, 18, 14);
    const x = B / 2 + s * 34;
    ctx.fillStyle = css(PAL.sidewalk);
    ctx.fillRect(x - 4, 14, 8, H - 50);
    ctx.fillStyle = css(PAL.roof[3]);
    for (const y of [20, 236, H - 58]) ctx.fillRect(x - 8, y, 16, 9);
    ctx.fillRect(s < 0 ? x - 42 : x - 2, 306, 44, 8);
  }
  // Schild mit der Zeile
  const [sx, sy, sw, sh] = [26, 34, B - 52, 192];
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(sx + 3, sy + 4, sw, sh);
  ctx.fillStyle = WEISS;
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = dunkel(f.fg) ? f.fg : ton(f.fg, -0.45);
  ctx.lineWidth = 6;
  ctx.strokeRect(sx + 8, sy + 8, sw - 16, sh - 16);
  const schrift = [SCHRIFTEN.fett, SCHRIFTEN.rund, SCHRIFTEN.schmal, SCHRIFTEN.klar][hashString(zeile) % 4];
  setze(ctx, wort(zeile), [sx + 22, sy + 20, sw - 44, sh - 40], { schrift, farbe: TINTE, zeilen: 4, max: 62 });
  // die Firma darunter, auf einem Streifen in ihrer Farbe
  ctx.fillStyle = f.fg;
  ctx.fillRect(12, 252, B - 24, 42);
  setze(ctx, wort(f.n), [24, 254, B - 48, 38], { schrift: SCHRIFTEN.klar, farbe: dunkel(f.fg) ? WEISS : TINTE, max: 30 });
  // Konturmarkierung rot-weiß unten
  for (let i = 0; i < 11; i++) {
    ctx.fillStyle = i % 2 ? WEISS : ROT;
    ctx.fillRect(12 + (i * (B - 24)) / 11, H - 27, (B - 24) / 11 + 0.5, 18);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Das Blatt der Folien

/** Kantenlänge des Blatts und Rand um jedes Feld (px): In der Ferne mischt die Grafikkarte sonst die Nachbarn hinein. */
const BLATT = 2048;
const RAND = 6;

// Teilfelder innerhalb eines Felds [x, y, w, h]: seite an den Flanken, heck an der Rückwand
export const FELDER = {
  transporter: { w: 576, h: 128, seite: [0, 0, 384, 128], heck: [384, 0, 192, 80] },
  wohnmobil: { w: 704, h: 80, seite: [0, 0, 512, 56], heck: [512, 0, 192, 80] },
  aufkleber: { w: 256, h: 72 },
  kennzeichen: { w: 256, h: 56 },
};

/** Grund eines Felds, um RAND über seine Ränder hinaus. */
function grund(ctx, farbe, x, y, w, h) {
  ctx.fillStyle = farbe;
  ctx.fillRect(x - RAND, y - RAND, w + 2 * RAND, h + 2 * RAND);
}

/** „LIVE“ mit rotem Punkt (Übertragungswagen). */
function live(ctx, x, y, w, h) {
  ctx.fillStyle = ROT;
  ctx.fillRect(x, y, w, h);
  scheibe(ctx, WEISS, x + h * 0.5, y + h * 0.5, h * 0.2);
  setze(ctx, 'LIVE', [x + h * 0.85, y, w - h * 1.1, h], { schrift: SCHRIFTEN.klar, farbe: WEISS, max: h * 0.78 });
}

/** Tafel eines Transporters: links die Seite, rechts oben das Heck. */
function zeichneTransporter(ctx, f, x, y) {
  const F = FELDER.transporter;
  const [, , sw, sh] = F.seite;
  // (lange Wörter in der schmalen Schrift: so bleiben sie von der Nebenspur lesbar)
  const { n, s } = eintragWort(f);
  const lang = Math.max(...n.split(/[ -]/).map((w) => w.length)) > 14;
  const schrift = f.comic ? SCHRIFTEN.comic : lang ? SCHRIFTEN.schmal : SCHRIFTEN.fett;
  const klein = f.comic ? SCHRIFTEN.comic : SCHRIFTEN.klar;
  grund(ctx, f.bg, x, y, sw, sh);
  ctx.fillStyle = f.ak;
  ctx.fillRect(x - RAND, y + sh - 10, sw + RAND, 10 + RAND);
  scheibe(ctx, f.ak, x + 62, y + 60, 57);
  scheibe(ctx, WEISS, x + 62, y + 60, 51);
  piktogramm(ctx, f.bild, x + 62, y + 60, 76);
  const tx = x + 128;
  const tw = sw - 128 - 10;
  const oben = f.tv ? 24 : 6;
  if (f.tv) live(ctx, x + sw - 74, y + 6, 66, 19);
  const hoch = f.tv ? 42 : 56;
  setze(ctx, n, [tx, y + oben, tw, hoch], { schrift, farbe: f.fg, max: 44, zeilen: 2, links: true, abstand: 1 });
  setze(ctx, s, [tx, y + oben + hoch + 2, tw, 114 - oben - hoch - 6], { schrift: klein, farbe: f.fg, max: 21, zeilen: 2, links: true, abstand: 1.1 });
  // Heck
  const [hx, hy, hw, hh] = F.heck;
  grund(ctx, f.bg, x + hx + RAND, y + hy, hw - RAND, hh);
  ctx.fillStyle = f.ak;
  ctx.fillRect(x + hx, y + hy + hh - 8, hw + RAND, 8 + RAND);
  setze(ctx, n, [x + hx + 10, y + hy + 5, hw - 20, hh - 18], { schrift, farbe: f.fg, max: 40, zeilen: 2, abstand: 1 });
}

/** Band eines Wohnmobils: links die Seite, rechts das Heck. */
function zeichneWohnmobil(ctx, f, x, y) {
  const F = FELDER.wohnmobil;
  const [, , sw, sh] = F.seite;
  grund(ctx, f.bg, x, y, sw, sh);
  ctx.fillStyle = f.fg;
  for (const dy of [5, sh - 8]) ctx.fillRect(x - RAND, y + dy, sw + RAND, 3);
  setze(ctx, wort(f.t), [x + 18, y + 9, sw - 36, sh - 18], { schrift: SCHRIFTEN.rund, farbe: f.fg, max: 36 });
  const [hx, hy, hw, hh] = F.heck;
  grund(ctx, f.bg, x + hx + RAND, y + hy, hw - RAND, hh);
  ctx.strokeStyle = f.fg;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + hx + 6, y + hy + 5, hw - 12, hh - 10);
  setze(ctx, wort(f.t), [x + hx + 14, y + hy + 10, hw - 28, hh - 20], { schrift: SCHRIFTEN.rund, farbe: f.fg, max: 30, zeilen: 3, abstand: 1.05 });
}

// Aufmachung der Aufkleber im Wechsel: Grund, Schrift, Rand, Schriftart
const KLEBER = [
  [PAL.marking, PAL.ink, PAL.ink, 'fett'], [PAL.signYellow, PAL.ink, PAL.ink, 'schmal'], [PAL.roof[1], PAL.marking, PAL.marking, 'rund'],
  [PAL.ink, PAL.marking, PAL.signYellow, 'fett'], [PAL.marking, PAL.signBlue, PAL.signBlue, 'serif'], [PAL.fir, PAL.marking, PAL.marking, 'schmal'],
  [PAL.signBlue, PAL.marking, PAL.marking, 'fett'], [PAL.haze, PAL.timber, PAL.timber, 'comic'], [PAL.door[0], PAL.marking, PAL.brass, 'rund'],
].map(([bg, fg, rand, schrift]) => ({ bg: css(bg), fg: css(fg), rand: css(rand), schrift: SCHRIFTEN[schrift] }));
function zeichneAufkleber(ctx, f, i, x, y) {
  const { w, h } = FELDER.aufkleber;
  const { bg, fg, rand, schrift } = KLEBER[i % KLEBER.length];
  grund(ctx, bg, x, y, w, h);
  ctx.strokeStyle = rand;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  setze(ctx, wort(f.t), [x + 14, y + 10, w - 28, h - 20], { schrift, farbe: fg, max: 40, abstand: 1.02 });
}

/** Alle Folien mit ihrem Schlüssel: { key, w, h, zellen: [[x, y, w, h] …] im Feld, zeichne(ctx, x, y) }. */
function alleFolien() {
  const teile = (F) => (F.seite ? [F.seite, F.heck] : [[0, 0, F.w, F.h]]);
  const eins = (art, key, zeichne) => ({ key, w: FELDER[art].w, h: FELDER[art].h, zellen: teile(FELDER[art]), zeichne });
  return [
    ...TRANSPORTER.map((f) => eins('transporter', 't:' + f.n, (ctx, x, y) => zeichneTransporter(ctx, f, x, y))),
    ...WOHNMOBILE.map((f) => eins('wohnmobil', 'w:' + f.t, (ctx, x, y) => zeichneWohnmobil(ctx, f, x, y))),
    ...AUFKLEBER.map((f, i) => eins('aufkleber', 'a:' + f.t, (ctx, x, y) => zeichneAufkleber(ctx, f, i, x, y))),
    ...KENNZEICHEN.map((f) => eins('kennzeichen', 'k:' + f.t, (ctx, x, y) => {
      grund(ctx, WEISS, x, y, FELDER.kennzeichen.w, FELDER.kennzeichen.h);
      ctx.save();
      ctx.translate(x, y);
      zeichneKennzeichen(ctx, f.t);
      ctx.restore();
    })),
  ];
}

/**
 * Felder auf ein Blatt der Breite BLATT legen: Reihe für Reihe, in den Rest neben den großen kommen kleine übereinander.
 * Setzt x und y je Feld und liefert die Höhe des Blatts.
 */
export function legeAus(liste, breite = BLATT) {
  const offen = [...liste].sort((a, b) => b.h - a.h || b.w - a.w);
  let y = 0;
  while (offen.length) {
    const reihe = offen[0].h + 2 * RAND;
    let x = 0;
    while (offen.length) {
      // eine Spalte: das breiteste Feld, das hier noch passt, darunter weitere, solange Platz ist
      let i = offen.findIndex((f) => x + f.w + 2 * RAND <= breite && f.h + 2 * RAND <= reihe);
      if (i < 0) break;
      const spalte = offen[i].w + 2 * RAND;
      let yy = 0;
      while (i >= 0) {
        const [f] = offen.splice(i, 1);
        f.x = x + RAND;
        f.y = y + yy + RAND;
        yy += f.h + 2 * RAND;
        i = offen.findIndex((o) => o.w + 2 * RAND <= spalte && yy + o.h + 2 * RAND <= reihe);
      }
      x += spalte;
    }
    y += reihe;
  }
  return y;
}

// aufgesetzte Teile rücken ein paar Stufen der Tiefe nach vorn (wie AUF in models/vehicles.js)
const AUF = { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -4 };

const zellenVon = (f) => f.zellen.map(([x, y, w, h]) => [f.x + x, f.y + y, w, h]);
/** Das Material einer Aufschrift auf dem Blatt tex: ihr Feld [x, y, w, h], ohne Feld das ganze Blatt. */
const folienStoff = (tex, feld) => W.std({ map: feld ? schriftBlick(tex, feld) : tex, roughness: 0.6, ...AUF });
/** Material je Folie der Liste: Map Schlüssel → Material. */
const stoffe = (tex, liste) => new Map(liste.map((f) => [f.key, folienStoff(tex, [f.x, f.y, f.w, f.h])]));

let blatt = null;
/**
 * Alle Folien: { tex, liste (Felder), felder: Map Schlüssel → Feld, stoff: Map Schlüssel → Material, ganz: Material mit dem
 * ganzen Blatt (stehende Wagen, world/kit/standwagen.js) }. Beim ersten Aufruf gezeichnet, samt aller Blicke (schrift.js
 * schriftBlick: sie müssen vor dem ersten Bild da sein). In ohneWurf aufrufen.
 */
export function folien() {
  if (blatt) return blatt;
  const liste = alleFolien();
  legeAus(liste);
  const c = document.createElement('canvas');
  c.width = c.height = BLATT;
  const ctx = c.getContext('2d');
  ctx.fillStyle = css(PAL.granite);
  ctx.fillRect(0, 0, BLATT, BLATT);
  for (const f of liste) {
    ctx.save();
    // (nichts malt über den Rand seines Felds hinaus)
    ctx.beginPath();
    ctx.rect(f.x - RAND, f.y - RAND, f.w + 2 * RAND, f.h + 2 * RAND);
    ctx.clip();
    f.zeichne(ctx, f.x, f.y);
    ctx.restore();
  }
  const tex = schriftTextur(leinwandTextur(c), liste.flatMap(zellenVon));
  blatt = { tex, liste, felder: new Map(liste.map((f) => [f.key, f])), stoff: stoffe(tex, liste), ganz: folienStoff(tex) };
  return blatt;
}

/** Wagen des Verkehrs mit einer Folie von einem fremden Blatt (models/vehicles.js): Solange einer damit fährt, bleibt es, wie es ist. */
export const FREMDE_WAGEN = new Set();
let fremde = null;
/**
 * Die Blätter für das Ausland (world/kit/schilder-sprachen.js): dieselben Felder an denselben Stellen, die Texte in der
 * Landessprache. blatt.stoff: { stoff, ganz } wie bei folien; Kennzeichen des Verkehrs kommen immer vom deutschen Blatt.
 */
export function fremdeFolien() {
  if (fremde) return fremde;
  const { liste } = folien();
  const texte = liste.filter((f) => !f.key.startsWith('k:'));
  fremde = new Schilderblaetter({
    groesse: BLATT,
    grund: css(PAL.granite),
    felder: liste.map((f) => [f.x - RAND, f.y - RAND, f.w + 2 * RAND, f.h + 2 * RAND]),
    zellen: (i) => zellenVon(liste[i]),
    zeichne: (ctx, i) => liste[i].zeichne(ctx, liste[i].x, liste[i].y),
    stoff: (tex) => ({ stoff: stoffe(tex, texte), ganz: folienStoff(tex) }),
    belegt: (b) => [...FREMDE_WAGEN].some((v) => v.inUse && v.blatt === b),
  });
  return fremde;
}

/**
 * Material einer Folie: art 't' Transporter, 'w' Wohnmobil, 'a' Aufkleber, 'k' Kennzeichen, text ihr deutscher Text, auf
 * dem Blatt fremd (fremdeFolien) oder dem deutschen; undefined: gibt es nicht.
 */
export const folie = (art, text, fremd = null) => (fremd?.stoff ?? folien()).stoff.get(art + ':' + text);
