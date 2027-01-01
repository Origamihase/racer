// Stadt-Baukasten, Teil Vorstadt: die kleinen Häuser vor den Städten ab 300.000 Einwohnern, wie sie auf den Fotos ihrer
// Vorstädte stehen (vorstadt-bild.js): Zechenhäuser im Ruhrgebiet, Backsteinreihen in England, Doppelhäuser in Dublin,
// Bungalows, Villen und bunte Reihen in Amerika, Palazzine in Rom, Würfel aus Kalkstein in Amman. Die großen Wohnhäuser
// stehen in siedlung.js, vorstadt-plan.js stellt beide an die Zufahrten.
//
// Regeln wie dort: Mitte der Vorderkante im Ursprung, schaut nach +z, reicht nach −z. T trägt die Farbe der Wand, R die des
// Dachs (bei flachen Dächern die bunte Farbe der Stadt, info.glatt), F und G alles Übrige.
import { PAL, FENSTER, mix } from './citycore.js';
import { DOORS, WHITE } from './haus-bau.js';
import { FASSADE } from './palette.js';
import { prisma } from './stadthaus.js';
import { fenster, merkeTor, merkeTuer, mitTueren } from './siedlung.js';
import { ANSCHLUSS, BUCHTEN, WEGE } from './vorstadt-bild.js';

const WEISS = FASSADE.weiss;
const BETON = FASSADE.kiesel;
const STEIN = FASSADE.kalk;
const ZIEGEL = FASSADE.klinker;
const GRUEN = 0x4c7a56;
const reihe = (n, von, schritt) => Array.from({ length: n }, (_, i) => von + i * schritt);

/** Wände von y0 bis y1 ohne Deckel, Farbe der Stadt oder (col) eine eigene. */
function wand(b, x, z, w, d, y0, y1, col) {
  if (col === undefined) b.T.box(x, y0, z - d / 2, w, y1 - y0, d, WHITE, { skip: 'bt', g: [0.93, 1.03] });
  else b.F.box(x, y0, z - d / 2, w, y1 - y0, d, col, { skip: 'bt', g: [0.93, 1.03] });
}
const sockel = (b, w, d, h = 0.45, col = STEIN) => b.F.box(0, 0, -d / 2, w + 0.1, h, d + 0.1, col, { skip: 'b' });

/** Haustür mit hellem Rahmen, davor eine Stufe (nicht auf einer Veranda: Dort läge sie unter dem Boden). */
function tuer(b, x, y, z, col, { w = 1.05, h = 2.15, rahmen = WEISS, stufe = true } = {}) {
  merkeTuer(b, x);
  if (!b.lod) b.G.rect(x, y, z + 0.02, w + 0.26, h + 0.14, rahmen);
  b.G.rect(x, y, z + 0.045, w, h, col, { g: [0.9, 1.05] });
  b.G.rect(x, y + h * 0.62, z + 0.06, w * 0.6, h * 0.26, FENSTER.glas, { licht: true }); // (auch fern: Es brennt nachts Licht darin)
  if (stufe && !b.lod) b.F.box(x, 0, z + 0.3, w + 0.5, Math.max(0.12, y - 0.04), 0.6, STEIN, { skip: 'kb' });
}

/** Satteldach mit Giebelwänden: First längs der Straße ('x') oder zur Straße ('z'); beide Giebel in der Farbe der Wand. */
function satteldach(b, x, y, z, w, d, rh, axis, { oe = 0.5, og = 0.3, wandfarbe } = {}) {
  const P = wandfarbe === undefined ? b.T : b.F;
  const col = wandfarbe ?? WHITE;
  b.gable(x, y, z, w, d, rh, WHITE, { axis, part: b.R, oe, og, ridge: false });
  if (axis === 'x') for (const s of [-1, 1]) P.tri([x + (s * w) / 2, y, z + (s * d) / 2], [x + (s * w) / 2, y, z - (s * d) / 2], [x + (s * w) / 2, y + rh, z], col, { k: 0.98 });
  else for (const s of [-1, 1]) P.tri([x - (s * w) / 2, y, z + (s * d) / 2], [x + (s * w) / 2, y, z + (s * d) / 2], [x, y + rh, z + (s * d) / 2], col, { k: 0.98 });
}

function schornstein(b, x, y, z, h = 1.5, col = ZIEGEL, w = 0.7) {
  b.F.box(x, y, z, w, h, w, col, { skip: 'b', g: [0.86, 1.05] });
  if (!b.lod) b.F.box(x, y + h, z, w + 0.16, 0.14, w + 0.16, STEIN);
}

/** Dieselben Fenster links und rechts und, schlichter, hinten: ys Unterkanten, xs Mitten. */
function rundum(b, w, d, xs, ys, ww = 1.1, wh = 1.3, o = {}) {
  b.sides(w, d, () => {
    for (const y of ys) for (const x of xs) fenster(b, x, y, ww, wh, o);
  }, 'rl');
  b.sides(w, d, () => {
    for (const y of ys) for (const x of [-w / 4, w / 4]) fenster(b, x, y, ww, wh, o);
  }, 'k');
}

/** Gaube mit Flachdach oder Giebel auf einem Dach: Mitte x, Fuß y, Vorderkante z, Breite w, Tiefe t. */
export function gaube(b, x, y, z, w, h, t, { giebel = false, wandfarbe } = {}) {
  const P = wandfarbe === undefined ? b.T : b.F;
  P.box(x, y, z - t / 2, w, h, t, wandfarbe ?? WHITE, { skip: 'kb', k: 0.98 });
  if (giebel) satteldach(b, x, y + h, z - t / 2, w, t, w * 0.42, 'z', { oe: 0.18, og: 0.12, wandfarbe });
  else b.R.box(x, y + h, z - t / 2 + 0.08, w + 0.3, 0.16, t + 0.3, WHITE, { skip: 'k', g: [0.8, 1.05] });
  b.at(x, 0, z, 0, () => fenster(b, 0, y + 0.28, w - 0.55, h - 0.55, { sprossen: w > 2.2 ? 1 : 0 }));
}

/** Holzpfosten und Geländer einer Veranda: Mitte x, Breite w, Tiefe t vor z, Dachkante bei y. */
function veranda(b, x, z, w, t, y, { pfosten = 4, boden = 0.55, dick = 0.2, sockelh = 0, col = WEISS, frei = 0, treppe = 1.7 } = {}) {
  const { F, G } = b;
  F.box(x, 0, z + t / 2, w, boden, t, STEIN, { skip: 'kb', g: [0.8, 1.02] });
  for (let i = 0; i < pfosten; i++) {
    const px = x - w / 2 + 0.25 + ((w - 0.5) * i) / (pfosten - 1);
    if (sockelh) F.box(px, boden, z + t - 0.35, 0.62, sockelh, 0.62, ZIEGEL, { skip: 'b' });
    F.frust(px, boden + sockelh, z + t - 0.35, dick * (sockelh ? 1.7 : 1), dick * (sockelh ? 1.7 : 1), dick, dick, y - boden - sockelh, col, { skip: 'bt' });
  }
  // Geländer zwischen den Pfosten, vor der Treppe (Mitte frei) offen
  for (let i = 0; i + 1 < pfosten; i++) {
    const [x0, x1] = [x - w / 2 + 0.25 + ((w - 0.5) * i) / (pfosten - 1), x - w / 2 + 0.25 + ((w - 0.5) * (i + 1)) / (pfosten - 1)];
    if (x0 < frei && x1 > frei) continue;
    F.box((x0 + x1) / 2, boden + 0.82, z + t - 0.35, x1 - x0 - 0.2, 0.08, 0.09, col, { skip: 'lr' });
    if (!b.lod) for (let k = 1; k * 0.3 < x1 - x0 - 0.15; k++) G.rect(x0 + k * 0.3, boden + 0.1, z + t - 0.34, 0.06, 0.74, col);
  }
  F.box(frei, 0, z + t + 0.3, treppe, boden * 0.55, 0.6, STEIN, { skip: 'kb' });
}

// --- Deutschland ----------------------------------------------------------------------------------------------------

/** Siedlungshaus mit steilem Dach: quer mit Gauben oder mit dem Giebel zur Straße. */
function steilhaus(b, { giebel = false, w = 10.4, d = 9.2 }) {
  const near = !b.lod;
  const rh = giebel ? 6 : 5.4;
  const H = giebel ? 5.6 : 3.3;
  sockel(b, w, d);
  wand(b, 0, 0, w, d, 0.3, H);
  const laden = GRUEN;
  const fen = (x, y) => {
    fenster(b, x, y, 1.15, 1.3, { sprossen: 1 });
    if (near) for (const s of [-1, 1]) b.G.rect(x + s * 0.98, y - 0.05, 0.03, 0.52, 1.4, laden, { g: [0.92, 1.04] });
  };
  if (giebel) {
    satteldach(b, 0, H, -d / 2, w, d, rh, 'z', { og: 0.35 });
    tuer(b, 0, 0.45, 0, DOORS[0]);
    for (const s of [-1, 1]) fen(s * 3.2, 1.3);
    for (const x of [-3.2, 0, 3.2]) fen(x, 3.75);
    fenster(b, 0, H + 1.4, 1.3, 1.35, { sprossen: 1 });
    fenster(b, 0, H + 4, 0.7, 0.7);
  } else {
    satteldach(b, 0, H, -d / 2, w, d, rh, 'x');
    tuer(b, 0.6, 0.45, 0, DOORS[1]);
    fen(-3.4, 1.25);
    fen(3.6, 1.25);
    fenster(b, -1.3, 1.4, 0.7, 1);
    for (const x of [-2.6, 2.6]) gaube(b, x, H + 0.75, -0.85, 1.9, 1.7, 2.1);
  }
  rundum(b, w, d, [-2, 2], giebel ? [1.25, 3.75] : [1.25], 1.05, 1.2);
  if (!giebel) b.sides(w, d, () => fenster(b, 0, H + 0.6, 1.2, 1.3, { sprossen: 1 }), 'rl');
  schornstein(b, giebel ? 1.6 : 2.4, H + rh - 2.1, -d / 2 - 0.8, 2.9);
  return { w: w + 0.6, d: d + 0.3, h: H + rh + 0.9, eaves: H, rh, over: 0.8 };
}

/** Zechenhaus für zwei Familien: großes Dach mit abgeschlepptem Walm, dunkel verschalter Giebel, Holzläden. */
function zechenhaus(b, { w = 14.5, d = 9 }) {
  const { G } = b;
  const near = !b.lod;
  const H = 3.2;
  const rh = 5.2;
  sockel(b, w, d, 0.6, ZIEGEL);
  wand(b, 0, 0, w, d, 0.3, H);
  satteldach(b, 0, H, -d / 2, w, d, rh, 'x', { oe: 0.6, og: 0.35, wandfarbe: FASSADE.nussbaum });
  // Zwerchgiebel in der Mitte, zwei Haustüren daneben
  const gw = 6.4;
  b.T.box(0, H - 0.4, -1.1, gw, 2.2, 2.3, WHITE, { skip: 'kb', g: [0.97, 1.03] });
  satteldach(b, 0, H + 1.8, -1.85, gw, 3.8, 3, 'z', { oe: 0.35, og: 0.3, wandfarbe: FASSADE.nussbaum });
  b.at(0, 0, 0.05, 0, () => {
    for (const s of [-1, 1]) fenster(b, s * 1.45, H + 0.15, 1.15, 1.35, { sprossen: 1 });
    if (near) for (const x of reihe(9, -2.4, 0.6)) G.rect(x, H + 1.85, 0.05, 0.05, Math.max(0.2, 2.7 - Math.abs(x) * 0.95), FASSADE.schiefer);
  });
  for (const s of [-1, 1]) {
    tuer(b, s * 2.1, 0.6, 0, s > 0 ? GRUEN : DOORS[0]); // (trocken unter dem Dach: Eigene Vordächer ragten oben aus ihm heraus)
    for (const x of [4.2, 6.1]) {
      fenster(b, s * x, 1.4, 1.1, 1.25, { sprossen: 1 });
      if (near) for (const q of [-1, 1]) G.rect(s * x + q * 0.83, 1.35, 0.03, 0.4, 1.35, GRUEN);
    }
    gaube(b, s * 5.3, H + 0.7, -0.75, 1.8, 1.6, 2);
    schornstein(b, s * 3.9, H + rh - 1.8, -d / 2 - 0.6, 2.6);
  }
  rundum(b, w, d, [-2, 2], [1.4], 1.05, 1.2);
  b.sides(w, d, () => fenster(b, 0, H + 0.7, 1.2, 1.3, { sprossen: 1 }), 'rl');
  return { w: w + 0.7, d: d + 0.3, h: H + rh + 0.9, eaves: H, rh, over: 1 };
}

// --- Reihenhäuser ---------------------------------------------------------------------------------------------------

/** Britische Reihe: n Häuser zu je s Metern, Backstein, weiße Fenster mit Sturz, Erker im Erdgeschoss, Schlote auf jeder Trennwand. */
function britenreihe(b, { n = 6, s = 5.3, floors = 2, d = 8.6 }) {
  const { F, G, T } = b;
  const near = !b.lod;
  const w = n * s;
  const fh = 2.95;
  const H = 0.5 + floors * fh + 0.2;
  const rh = 2.9;
  sockel(b, w, d);
  wand(b, 0, 0, w, d, 0.3, H);
  satteldach(b, 0, H, -d / 2, w, d, rh, 'x', { oe: 0.04, og: 0.1 }); // (das Dach endet in der weißen Rinne, sie lag sonst obenauf)
  F.box(0, H - 0.22, 0.11, w, 0.24, 0.22, WEISS, { skip: 'k', g: [0.75, 1.04] });
  for (let i = 0; i < n; i++) {
    const m = -w / 2 + (i + 0.5) * s;
    const q = i % 2 ? 1 : -1;
    const col = [DOORS[0], 0x2f5fae, DOORS[1], 0xc8483c, 0xe7bd4c, DOORS[2]][i % 6];
    tuer(b, m + q * 1.65, 0.5, 0, col, { w: 0.95 });
    if (near) F.box(m + q * 1.65, 2.95, 0.12, 1.5, 0.2, 0.26, WEISS, { skip: 'k' });
    // Erker: drei Fenster unter einem flachen Dach
    const x = m - q * 0.95;
    prisma(F, [[x - 1.35, 0], [x - 0.85, 0.75], [x + 0.85, 0.75], [x + 1.35, 0]], 0.3, 1.15, WEISS, { g: [0.86, 1] });
    prisma(F, [[x - 1.42, 0], [x - 0.9, 0.82], [x + 0.9, 0.82], [x + 1.42, 0]], 2.95, 3.2, WEISS, { oben: true, unten: true });
    b.at(x, 0, 0.75, 0, () => fenster(b, 0, 1.2, 1.55, 1.7, { sprossen: 1 }));
    for (const e of [-1, 1]) b.at(x + e * 1.1, 0, 0.375, e * 0.98, () => fenster(b, 0, 1.2, 0.68, 1.7));
    prisma(T, [[x - 1.3, 0], [x - 0.8, 0.7], [x + 0.8, 0.7], [x + 1.3, 0]], 1.1, 3, WHITE, { k: 0.5 });
    for (let f = 1; f < floors; f++) for (const e of [-1, 1]) {
      fenster(b, m + e * 1.3, 0.5 + f * fh + 0.75, 1, 1.55, { sprossen: 0 });
      if (near) F.box(m + e * 1.3, 0.5 + f * fh + 2.42, 0.03, 1.4, 0.24, 0.1, WEISS, { skip: 'kb' });
    }
    if (i) {
      // Schlot über der Trennwand, mit Tontöpfen
      const xk = -w / 2 + i * s;
      F.box(xk, H + rh - 1, -d / 2 - 0.5, 0.75, 2.1, 1.7, ZIEGEL, { skip: 'b', g: [0.86, 1.04] });
      if (near) for (const z of [-0.5, 0, 0.5]) F.cyl(xk, H + rh + 1.1, -d / 2 - 0.5 + z, 0.15, 0.12, 0.45, FASSADE.ziegel, { seg: 5 });
      if (near) G.rect(xk, 0.5, 0.02, 0.09, H - 0.8, FASSADE.schiefer);
    }
  }
  b.sides(w, d, () => { for (let f = 0; f < floors; f++) fenster(b, 1.4, 0.5 + f * fh + 0.85, 1, 1.4); }, 'rl');
  b.at(0, 0, -d, Math.PI, () => { for (let f = 0; f < floors; f++) b.glasband(0, 0.5 + f * fh + 0.85, 0.04, w - 2, 1.25, FENSTER.glas, n, { g: [1.15, 0.78] }); });
  return { w, d: d + 0.2, h: H + rh + 1.6, eaves: H, rh, over: 0.9 };
}

/** Klinkerreihe im Norden (und in Holland mit großen Fenstern): zwei Geschosse, steiles Dach mit Gauben, weiße Rahmen. */
function klinkerreihe(b, { n = 5, s = 6.4, d = 9, holland = false }) {
  const { F } = b;
  const w = n * s;
  const near = !b.lod;
  const H = 5.9;
  const rh = holland ? 4.4 : 4.8;
  sockel(b, w, d, 0.4);
  wand(b, 0, 0, w, d, 0.3, H);
  satteldach(b, 0, H, -d / 2, w, d, rh, 'x', { oe: 0.06, og: 0.12 }); // (das Dach endet in der weißen Kastenrinne)
  F.box(0, H - 0.25, 0.17, w, 0.26, 0.34, WEISS, { skip: 'k', g: [0.74, 1.04] });
  const tueren = [0x2f5f4a, 0x2f5fae, 0xb9483c, 0xe0b040, 0x51565f];
  for (let i = 0; i < n; i++) {
    const m = -w / 2 + (i + 0.5) * s;
    const q = i % 2 ? 1 : -1;
    tuer(b, m + q * (s / 2 - 1), 0.35, 0, tueren[i % 5]);
    if (holland) {
      // breite Fensterfront, darüber ein bunter Streifen und das zweite breite Fenster
      const x = m - q * 0.75;
      fenster(b, x, 0.75, s - 2.7, 1.9, { sprossen: 2 });
      F.rect(x, 2.75, 0.04, s - 2.5, 0.75, [0xf3f0e8, 0x9bc0d8, 0xe7bd4c][i % 3], { g: [0.95, 1.03] });
      fenster(b, x, 3.6, s - 2.7, 1.5, { sprossen: 2 });
      gaube(b, m, H + 0.7, -0.8, 3.4, 1.65, 2.2, { wandfarbe: WEISS });
    } else {
      fenster(b, m - q * 0.9, 1.05, 2, 1.55, { sprossen: 1 });
      for (const e of [-1, 1]) fenster(b, m + e * 1.5, 3.65, 1.2, 1.4, { sprossen: 1 });
      if (near) for (const e of [-1, 1]) F.box(m + e * 1.5, 5.1, 0.03, 1.5, 0.16, 0.1, WEISS, { skip: 'kb' });
      gaube(b, m, H + 0.75, -0.8, 2, 1.6, 2.2, { giebel: i % 2 === 0 });
    }
    if (i) schornstein(b, -w / 2 + i * s, H + rh - 0.9, -d / 2, 1.8, ZIEGEL, 0.8);
  }
  b.sides(w, d, () => { for (const y of [1.1, 3.7]) fenster(b, 1.2, y, 1.1, 1.4); }, 'rl');
  b.at(0, 0, -d, Math.PI, () => { for (const y of [0.9, 3.6]) b.glasband(0, y, 0.04, w - 2, 1.4, FENSTER.glas, n, { g: [1.15, 0.78] }); });
  return { w, d: d + 0.2, h: H + rh + 1, eaves: H, rh, over: 1 };
}

/** Sunset District: vier schmale Putzhäuser Wand an Wand, jedes in seinem Pastell, unten Garage und Haustür, darüber ein Erker. */
function sunsetreihe(b, { farben, zinnen }) {
  const { F, G } = b;
  const near = !b.lod;
  const s = 7.6;
  const n = farben.length;
  const w = n * s;
  const d = 15;
  const y1 = 2.9;
  farben.forEach((col, i) => {
    const m = -w / 2 + (i + 0.5) * s;
    const H = 6.7 + (i % 2) * 0.5;
    b.at(m, 0, 0, 0, () => {
      F.box(0, 0, -d / 2, s - 0.05, H, d, col, { skip: 'b', g: [0.9, 1.03] });
      // Garagentor, daneben Treppe und Haustür in einem Bogen
      merkeTor(b, -1.35);
      merkeTuer(b, 2.3);
      G.rect(-1.35, 0.05, 0.04, 2.9, 2.25, mix(col, FASSADE.weiss, 0.65), { g: [0.92, 1.04] });
      if (near) for (let k = 1; k < 4; k++) G.rect(-1.35, k * 0.56, 0.055, 2.9, 0.05, FASSADE.muschel);
      G.rect(2.3, 0.35, 0.04, 1.5, 2.3, FENSTER.raum, { g: [0.85, 1.4] });
      G.rect(2.3, 0.35, 0.055, 0.95, 2.05, DOORS[(i * 2) % DOORS.length], { g: [0.9, 1.04] });
      if (near) F.box(2.3, 0, 0.35, 1.7, 0.32, 0.7, STEIN, { skip: 'kb' });
      // Erker über der Garage
      const t = 0.7;
      prisma(F, [[-3.3, 0], [-2.7, t], [0.5, t], [1.1, 0]], y1, H - 0.9, col, { unten: true, oben: true, g: [0.97, 1.04] });
      b.at(-1.1, 0, t, 0, () => fenster(b, 0, y1 + 0.75, 2.6, 1.75, { sprossen: 2 }));
      fenster(b, 2.4, y1 + 0.85, 1.35, 1.55, { sprossen: 1 });
      F.box(0, y1 - 0.24, 0.13, s - 0.05, 0.22, 0.26, WEISS, { skip: 'k', g: [0.75, 1.04] });
      // Dachkante: Ziegelband, Stufen oder geschwungener Giebel
      const art = zinnen[i];
      // (das Ziegelband liegt auf der Mauerkrone, es schwebte eine Handbreit darüber)
      if (art === 'ziegel') b.xf([0, H - 0.28, 0.35], [0.62, 0, 0], 1, () => F.box(0, 0, 0, s - 0.1, 0.18, 1.3, FASSADE.ziegel, { g: [0.85, 1.05] }));
      else if (art === 'stufe') {
        const skip = near ? '' : 'b'; // (die Stufen stehen zwei Zentimeter vor der Wand)
        F.box(0, H, -0.18, s - 0.05, 0.35, 0.4, col, { skip });
        F.box(0, H + 0.35, -0.18, s * 0.5, 0.45, 0.4, col, { skip: 'b' });
        F.box(0, H + 0.8, -0.18, s * 0.5 + 0.14, 0.12, 0.5, WEISS, { skip });
      } else {
        const pts = [[-s / 2 + 0.03, H], [s / 2 - 0.03, H], [s / 2 - 0.03, H + 0.35], [s * 0.3, H + 0.45], [s * 0.18, H + 1.05], [0, H + 1.25], [-s * 0.18, H + 1.05], [-s * 0.3, H + 0.45], [-s / 2 + 0.03, H + 0.35]];
        F.extrude(pts, -0.36, 0.02, col, { crease: 0.7 });
      }
      if (near) F.box(1.2, H, -d * 0.6, 0.6, 1, 0.6, STEIN, { skip: 'b' });
    });
  });
  b.T.box(0, 0.4, -d - 0.02, w - 0.2, 5.6, 0.04, WHITE, { skip: 'btlrf' });
  return { w, d, h: 8.6, eaves: 6.7, over: 0.9, glatt: true };
}

// --- Einzelhäuser ---------------------------------------------------------------------------------------------------

/** Doppelhaus in Dublin: unten Backstein, oben heller Rauputz, Walmdach, zwei Erker über beide Geschosse, bunte Haustüren. */
function doppelhaus(b, { w = 13.6, d = 8.8, tueren }) {
  const { F } = b;
  const near = !b.lod;
  const H = 5.7;
  const y1 = 2.95;
  sockel(b, w, d, 0.35);
  wand(b, 0, 0, w, d, 0.3, y1, ZIEGEL);
  wand(b, 0, 0, w, d, y1, H);
  if (near) F.box(0, y1 - 0.08, 0.04, w + 0.06, 0.16, 0.14, WEISS, { skip: 'k' });
  b.hip(0, H, -d / 2, w, d, 3.2, WHITE, { part: b.R, oe: 0.45 });
  for (const s of [-1, 1]) {
    const x = s * 4.2;
    const zug = (q, t) => [[x - 1.6 * q, 0], [x - 1.05 * q, t], [x + 1.05 * q, t], [x + 1.6 * q, 0]];
    prisma(F, zug(1, 0.8), 0.3, y1, ZIEGEL, { g: [0.93, 1.03] });
    if (near) prisma(F, zug(1.04, 0.85), 0, 0.35, STEIN, { oben: true });
    prisma(b.T, zug(1, 0.8), y1, H - 0.1, WHITE, { g: [0.95, 1.03] });
    prisma(b.R, zug(1.12, 0.95), H - 0.1, H + 0.75, WHITE, { pts1: zug(0.6, 0.05), unten: true, g: [0.85, 1.05] });
    b.at(x, 0, 0.8, 0, () => { for (const y of [0.95, 3.55]) fenster(b, 0, y, 1.85, 1.45, { sprossen: 1 }); });
    for (const e of [-1, 1]) b.at(x + e * 1.325, 0, 0.4, e * 0.97, () => { for (const y of [0.95, 3.55]) fenster(b, 0, y, 0.66, 1.45); });
    tuer(b, s * 1.2, 0.35, 0, tueren[s > 0 ? 1 : 0], { w: 1 });
    if (near) F.extrude([[s * 1.2 - 0.75, 2.5], [s * 1.2 + 0.75, 2.5], [s * 1.2 + 0.52, 3], [s * 1.2, 3.18], [s * 1.2 - 0.52, 3]], 0, 0.09, WEISS, { caps: 'f' });
    fenster(b, s * 1.2, 3.65, 0.95, 1.25);
  }
  schornstein(b, 0, H + 2.2, -d / 2, 2.2, ZIEGEL, 1.1);
  rundum(b, w, d, [1.6], [1.1, 3.6], 1, 1.25);
  return { w: w + 0.6, d: d + 0.4, h: H + 4.5, eaves: H, rh: 3.2, over: 1 };
}

/** Craftsman-Bungalow: breites flaches Giebeldach, davor eine Veranda mit eigenem Giebel auf dicken, nach oben schmaleren Pfosten. */
function bungalow(b, { w = 11, d = 13, seite = 1, walm = false }) {
  const near = !b.lod;
  const H = 3.6;
  const rh = walm ? 2.7 : 2.8;
  const t = 2.4;
  b.at(0, 0, -t, 0, () => {
    sockel(b, w, d, 0.56); // (niedriger als der Boden der Veranda)
    wand(b, 0, 0, w, d, 0.4, H);
    if (walm) b.hip(0, H, -d / 2, w, d, rh, WHITE, { part: b.R, oe: 0.9 });
    else satteldach(b, 0, H, -d / 2, w, d, rh, 'z', { oe: 0.8, og: 0.7 });
    // Verandadach: schmaler Giebel vor dem großen, zur Seite gerückt
    const vw = w * 0.62;
    const vx = seite * (w / 2 - vw / 2);
    satteldach(b, vx, 3.1, t / 2 - 0.1, vw, t + 0.2, 1.75, 'z', { oe: 0.55, og: 0.5 });
    veranda(b, vx, 0, vw, t, 3.1, { pfosten: 3, sockelh: 0.75, dick: 0.3, boden: 0.6, frei: vx + vw / 4 });
    tuer(b, vx + vw / 4, 0.6, 0, DOORS[seite > 0 ? 0 : 1], { w: 1.1, stufe: false });
    fenster(b, vx - vw / 4, 1.25, 2.1, 1.4, { sprossen: 2 });
    fenster(b, -seite * (w * 0.33), 1.25, 1.9, 1.4, { sprossen: 1 });
    if (!walm) {
      fenster(b, -seite * w * 0.14, H + 0.55, 1.1, 0.85, { sprossen: 1 });
      // Sparrenköpfe unter dem Ortgang
      if (near) for (const x of [-0.86, -0.45, 0.45, 0.86]) b.F.box((x * w) / 2, H + rh * (1 - Math.abs(x)) - 0.3, 0.32, 0.16, 0.26, 0.7, WEISS, { skip: 'k' });
    } else gaube(b, 0, H + 1.1, -1.7, 2.6, 1.15, 2.6);
    // Schindeln: feine waagerechte Schatten (nur nah)
    // (in der Farbe der Wand: Graue Striche liefen auch über die Bungalows aus Backstein, quer zu ihren Fugen, und flimmerten)
    if (near) for (let y = 1; y < H - 0.2; y += 0.42) b.T.rect(0, y, 0.012, w - 0.04, 0.035, WHITE, { k: 0.84 });
    rundum(b, w, d, [-3.6, 0.4, 3.8], [1.25], 1.4, 1.25, { sprossen: 1 });
    schornstein(b, -seite * (w / 2 + 0.2), 0, -d / 2 + 2.1, H + rh * 0.75, ZIEGEL, 1); // (zwischen den Fenstern der Seite)
  });
  return { w: w + 1.6, d: d + t + 0.6, h: H + rh + 0.8, eaves: H, rh, over: 0.7 };
}

/** Viktorianisches Holzhaus mit zwei Geschossen: Giebel zur Straße, Veranda unten und oben, Schindeln, Erker mit Spitzdach. */
function verandahaus(b, { w = 9.6, d = 12, turm = false }) {
  const { F } = b;
  const near = !b.lod;
  const H = 6.6;
  const t = 2.3;
  b.at(0, 0, -t, 0, () => {
    sockel(b, w, d, 0.66, ZIEGEL); // (niedriger als der Boden der Veranda, sonst lägen beide in einer Ebene)
    wand(b, 0, 0, w, d, 0.5, H);
    satteldach(b, 0, H, -d / 2, w, d, 4, 'z', { oe: 0.5, og: 0.4 });
    // (ohne Eckturm liegt die Tür in der Mitte: vier Pfosten statt fünf, der mittlere stand genau davor)
    veranda(b, 0, 0, w, t, 3.45, { pfosten: turm ? 5 : 4, boden: 0.7, dick: 0.22, frei: turm ? 1.2 : 0, treppe: turm ? 1.7 : 2.4 });
    // Verandadach als flache Schräge
    F.box(0, 3.45, t / 2, w + 0.4, 0.22, t + 0.4, WEISS, { skip: 'k', g: [0.66, 1.02] });
    b.R.quad([-w / 2 - 0.2, 3.67, t + 0.2], [w / 2 + 0.2, 3.67, t + 0.2], [w / 2 + 0.2, 4.25, 0], [-w / 2 - 0.2, 4.25, 0], WHITE, { g: [0.88, 1.04] });
    for (const s of [-1, 1]) b.T.tri([s * (w / 2 + 0.19), 3.66, s > 0 ? t + 0.2 : 0], [s * (w / 2 + 0.19), 3.66, s > 0 ? 0 : t + 0.2], [s * (w / 2 + 0.19), 4.24, 0], WHITE);
    tuer(b, turm ? 1.2 : 0, 0.7, 0, DOORS[turm ? 2 : 1], { w: 1.2, h: 2.25, stufe: false });
    for (const x of turm ? [-2.6, 3.6] : [-2.9, 2.9]) fenster(b, x, 1.35, 1.2, 1.75, { sprossen: 0 });
    for (const x of [-2.9, 0, 2.9]) if (!turm || x > -1) fenster(b, x, 4.45, 1.1, 1.65);
    fenster(b, 0, H + 0.9, 1.2, 1.3, { sprossen: 1 });
    if (near) {
      // Zierrat im Giebel und Klötzchen unter der Traufe
      for (const s of [-1, 1]) F.box(s * 1.75, H + 1.75, 0.26, 0.18, 0.3, 0.5, WEISS, { skip: 'k' });
      F.box(0, H + 2.95, 0.3, 1.7, 0.14, 0.14, WEISS);
      for (let y = 1.1; y < H - 0.2; y += 0.42) b.T.rect(0, y, 0.012, w - 0.04, 0.035, WHITE, { k: 0.84 });
    }
    if (turm) {
      // Eckturm mit Spitzhelm
      const [x, z] = [-w / 2 + 0.9, 0.35];
      b.T.lathe(x, 0.5, z, [[1.75, 0], [1.75, H + 0.9]], WHITE, { seg: 8, a0: Math.PI / 8, facet: true, top: false, g: [0.94, 1.03] });
      if (near) F.lathe(x, 0, z, [[1.83, 0], [1.83, 0.66], [1.74, 0.66]], ZIEGEL, { seg: 8, a0: Math.PI / 8, facet: true, top: false });
      F.lathe(x, H + 1.3, z, [[1.9, 0], [2, 0.18]], WEISS, { seg: 8, a0: Math.PI / 8, facet: true, bottom: true });
      b.R.lathe(x, H + 1.47, z, [[2, 0], [0, 3.58]], WHITE, { seg: 8, a0: Math.PI / 8, facet: true, g: [0.84, 1.05] });
      for (const y of [1.35, 4.45]) for (const k of [-1, 0, 1]) b.at(x, 0, z, (k * Math.PI) / 4, () => fenster(b, 0, y, 0.85, 1.6, { z: 1.62 }));
    }
    rundum(b, w, d, [-3.4, 0.2, 3.6], [1.4, 4.5], 1.1, 1.5);
    schornstein(b, 2.4, H + 2, -d * 0.6, 3, ZIEGEL, 0.8);
  });
  return { w: w + 1, d: d + t + 0.4, h: H + 5, eaves: H, rh: 4, over: 0.4 };
}

/** Villa aus dunklem Backstein (Detroit): Walmdach, Gauben, weißer Säulenvorbau, Schornsteine an beiden Seiten. */
function villa(b, { w = 15, d = 10.5, seite = 0 }) {
  const { F } = b;
  const near = !b.lod;
  const H = 6.5;
  sockel(b, w, d, 0.6);
  wand(b, 0, 0, w, d, 0.4, H);
  F.box(0, H - 0.3, 0.16, w + 0.1, 0.32, 0.36, WEISS, { skip: 'k', g: [0.75, 1.04] });
  b.hip(0, H, -d / 2, w, d, 4.2, WHITE, { part: b.R, oe: 0.6 });
  // (seite: links oder rechts tritt ein Teil mit eigenem Giebel vor, weiter als die Traufe des großen Dachs)
  const [vor, mv] = [0.72, seite * 4.63];
  if (seite) {
    b.T.box(mv, 0.3, vor / 2, 5.2, H - 0.2, vor, WHITE, { skip: 'kbt', g: [0.93, 1.03] });
    F.box(mv, 0, vor / 2, 5.3, 0.6, vor + 0.1, STEIN, { skip: 'kb' });
  }
  for (const y of [1.3, 4.2]) for (const q of [-5.6, -2.9, 2.9, 5.6]) {
    const x = q * seite > 0 ? mv + (Math.abs(q) > 4 ? 1.35 : -1.35) * seite : q;
    const z = q * seite > 0 ? vor : 0;
    fenster(b, x, y, 1.25, 1.6, { sprossen: 1, z });
    if (near) F.box(x, y + 1.72, z + 0.03, 1.7, 0.2, 0.1, STEIN, { skip: 'kb' });
  }
  fenster(b, 0, 4.2, 1.5, 1.6, { sprossen: 2 });
  tuer(b, 0, 0.6, 0, DOORS[2], { w: 1.35, h: 2.3 });
  // Säulenvorbau
  F.box(0, 0, 0.9, 4, 0.5, 1.8, STEIN, { skip: 'kb' });
  for (const s of [-1, 1]) F.cyl(s * 1.55, 0.5, 1.45, 0.2, 0.17, 2.75, WEISS, { seg: near ? 8 : 5, top: false });
  F.box(0, 3.25, 0.9, 4, 0.5, 1.8, WEISS, { skip: 'k', g: [0.68, 1.04] });
  if (seite) satteldach(b, mv, H, vor - 2.4, 5.2, 4.8, 3.4, 'z', { oe: 0.3, og: 0.3 });
  else for (const x of [-3.4, 0, 3.4]) gaube(b, x, H + 0.85, -1, 1.7, 1.35, 1.9, { giebel: true, wandfarbe: WEISS });
  for (const s of [-1, 1]) schornstein(b, s * (w / 2 - 0.7), H + 0.4, -d * 0.5, 4.4, ZIEGEL, 1);
  rundum(b, w, d, [-2.6, 2.6], [1.3, 4.2], 1.2, 1.5, { sprossen: 1 });
  return { w: w + 1, d: d + 0.6, h: H + 5, eaves: H, rh: 4.2, over: 1.9 };
}

/** Vancouver Special: Kasten mit zwei Geschossen, flacher Giebel, oben ein Balkon über die ganze Breite, unten Ziegelverkleidung. */
function vancouver(b, { w = 10.2, d = 16, seite = 1 }) {
  const { F, G } = b;
  const near = !b.lod;
  const H = 5.7;
  const t = 1.5;
  b.at(0, 0, -t, 0, () => {
    wand(b, 0, 0, w, d, 0, 2.85, FASSADE.ziegel);
    wand(b, 0, 0, w, d, 2.85, H);
    satteldach(b, 0, H, -d / 2, w, d, 1.35, 'z', { oe: 0.55, og: t + 0.1 });
    // Balkon mit Eisengeländer
    F.box(0, 2.72, t / 2, w, 0.24, t, BETON, { skip: 'k', g: [0.62, 1.03] });
    F.box(0, 3.85, t - 0.07, w, 0.08, 0.08, PAL.darkMetal, { skip: 'k' });
    if (near) for (let k = 0; k <= 24; k++) G.rect(-w / 2 + 0.05 + (k * (w - 0.1)) / 24, 2.95, t - 0.05, 0.05, 0.92, PAL.darkMetal);
    else G.rect(0, 3.1, t - 0.06, w, 0.5, PAL.darkMetal, { k: 1.4 });
    for (const s of [-1, 1]) F.box(s * (w / 2 - 0.12), 2.96, t - 0.08, 0.16, H - 2.91, 0.16, WEISS, { skip: 'bt' });
    for (const x of [-2.6, 2.6]) fenster(b, x, 3.05, 2.7, 2, { sprossen: 1 });
    tuer(b, seite * 0.4, 0.15, 0, DOORS[seite > 0 ? 0 : 2], { w: 1.2 });
    fenster(b, -seite * 3, 1, 2.1, 1.35, { sprossen: 1 });
    // Garage; unter dem Balkon liegt eine Platte aus Beton, davor parkt der Wagen
    merkeTor(b, seite * 3.3, t + 2.45);
    G.rect(seite * 3.3, 0.05, 0.045, 2.6, 2.2, WEISS, { g: [0.92, 1.03] });
    if (near) for (let k = 1; k < 4; k++) G.rect(seite * 3.3, k * 0.55, 0.06, 2.6, 0.05, FASSADE.muschel);
    F.box(0, 0, t / 2, w, 0.05, t, BETON, { skip: 'kb' });
    rundum(b, w, d, [-5, -1.5, 2.5, 5.5], [0.9, 3.7], 1.2, 1.2, { sprossen: 1 });
  });
  return { w: w + 1.1, d: d + t + 0.6, h: H + 1.8, eaves: H, rh: 1.35, over: 0.2 };
}

/** Spanischer Stil: weißer Putz, flaches rotes Ziegeldach, Bogenveranda, runder Turm neben der Tür, Rundbogenfenster. */
function spanisch(b, { w = 13, d = 10, seite = 1 }) {
  const { F, G, T, R } = b;
  const near = !b.lod;
  const H = 3.5;
  sockel(b, w, d, 0.4);
  wand(b, 0, 0, w, d, 0.3, H);
  satteldach(b, 0, H, -d / 2, w, d, 2, 'x', { oe: 0.5, og: 0.3 });
  // Flügel mit dem Giebel zur Straße, darin ein großes Bogenfenster
  const fw = 5;
  const fx = seite * (w / 2 - fw / 2 - 0.7); // (bündig mit der Seite kreuzte seine Traufe dort den Ortgang des Haupthauses)
  T.box(fx, 0.3, 0.7, fw, H + 0.2, 1.4, WHITE, { skip: 'kbt', g: [0.94, 1.03] });
  if (near) F.box(fx, 0, 0.7, fw + 0.1, 0.4, 1.5, STEIN, { skip: 'kb' });
  b.at(fx, 0, 1.4, 0, () => {
    satteldach(b, 0, H + 0.5, -2, fw, 4, 1.7, 'z', { oe: 0.4, og: 0.25 });
    const bogen = (q, y0, h, z, col, P, o) => P.extrude([[-q, y0], [q, y0], ...reihe(7, 0, 1).map((k) => [Math.cos((k / 6) * Math.PI) * q, y0 + h + Math.sin((k / 6) * Math.PI) * q])], z - 0.01, z, col, { caps: 'f', sides: false, crease: 0.5, ...o });
    if (near) bogen(1.32, 0.88, 1.25, 0.025, WEISS, G);
    bogen(1.15, 1, 1.15, 0.05, FENSTER.glas, G, { g: [1.1, 0.78], licht: true });
    if (near) for (const x of [-0.4, 0.4]) G.rect(x, 1, 0.065, 0.08, 2.1, WEISS);
  });
  // Rundturm mit Kegeldach, daneben die Haustür
  const x = fx - seite * (fw / 2 + 0.4);
  T.lathe(x, 0, 0.5, [[1.35, 0], [1.35, H + 1.7]], WHITE, { seg: near ? 12 : 7, top: false, g: [0.94, 1.03] });
  R.lathe(x, H + 1.6, 0.5, [[1.7, 0], [0, 1.6]], WHITE, { seg: near ? 12 : 7, bottom: true, g: [0.85, 1.05] });
  merkeTuer(b, x);
  b.at(x, 0, 0.5, -seite * 0.35, () => {
    if (near) F.box(0, 0, 1.5, 1.6, 0.16, 1, BETON, { skip: 'b' }); // Stufe
    G.rect(0, 0.16, 1.38, 1.15, 2.25, FASSADE.nussbaum, { g: [0.9, 1.05] });
    G.rect(0, 1.51, 1.4, 0.5, 0.5, FENSTER.glas, { licht: true });
    fenster(b, 0, 3.35, 0.6, 1, { z: 1.34 });
  });
  for (const q of [0.55, 0.85]) fenster(b, -seite * (w / 2) * q, 1.2, 1.35, 1.45, { sprossen: 1 });
  if (near) for (const q of [0.55, 0.85]) F.box(-seite * (w / 2) * q, 1.02, 0.16, 1.7, 0.14, 0.34, FASSADE.ziegel, { skip: 'k' });
  schornstein(b, -seite * (w / 2 - 1.4), H + 0.6, -d * 0.55, 2.4, FASSADE.weiss, 0.9);
  rundum(b, w, d, [-2.6, 2.6], [1.2], 1.2, 1.35, { sprossen: 1 });
  return { w: w + 0.7, d: d + 0.4, h: H + 3.6, eaves: H, rh: 2, over: 1.9 };
}

/** Flaches Haus in Miami: weit überstehendes Dach, Pastell, runde Ecke mit Glasbausteinen, überdachter Stellplatz, bunte Streifen. */
function flachhaus(b, { w = 14.5, d = 10, seite = 1 }) {
  const { F, G, R, T } = b;
  const near = !b.lod;
  const H = 3.4;
  const cw = 4.2; // Stellplatz
  const hw = w - cw;
  const hx = -seite * (cw / 2);
  sockel(b, w, d, 0.2);
  T.box(hx, 0.2, -d / 2, hw, H - 0.2, d, WHITE, { skip: 'bt', g: [0.93, 1.03] });
  F.box(0, H, -d / 2 + 0.4, w + 0.9, 0.38, d + 1.7, WEISS, { g: [0.66, 1.05] });
  R.box(0, H + 0.38, -d / 2 + 0.4, w + 0.6, 0.1, d + 1.4, WHITE, { skip: 'b' });
  // Haustür, dazu der bunte Streifen bis an ihren Rahmen und dahinter weiter (er lief quer über die Tür)
  const xt = hw / 2 - 1.4;
  tuer(b, hx + seite * xt, 0.25, 0, DOORS[seite > 0 ? 1 : 0], { w: 1.05 });
  for (const [von, bis] of [[-hw / 2 - 0.01, xt - 0.67], [xt + 0.67, hw / 2 + 0.01]]) R.box(hx + (seite * (von + bis)) / 2, 0.95, 0.03, bis - von, 0.22, 0.1, WHITE, { skip: 'kb' });
  // Stellplatz: zwei Pfosten, Rückwand mit Lochsteinen
  const cx = seite * (w / 2 - cw / 2);
  merkeTor(b, cx, -2.4);
  for (const z of [0.6, -4]) F.box(cx + seite * (cw / 2 - 0.2), 0.2, z, 0.18, H - 0.2, 0.18, WEISS, { skip: 'bt' });
  T.box(cx, 0.2, -d + 0.15, cw, H - 0.2, 0.3, WHITE, { skip: 'bt', k: 0.92 });
  fenster(b, hx + seite * 0.2, 1.25, 2.6, 1.3, { sprossen: 2 });
  fenster(b, hx - seite * 3.2, 1.25, 1.9, 1.3, { sprossen: 1 });
  if (near) G.disc(hx + seite * (hw / 2 - 2.8), 1.95, 0.03, 0.52, WEISS, { seg: 12 });
  G.disc(hx + seite * (hw / 2 - 2.8), 1.95, 0.05, 0.4, FENSTER.glas, { seg: near ? 12 : 6, licht: true });
  b.sides(w, d, (l, name) => {
    if (name === (seite > 0 ? 'l' : 'r')) for (const x of [-2.6, 2.4]) fenster(b, x, 1.25, 1.5, 1.2, { sprossen: 1 });
  }, 'rl');
  return { w: w + 0.9, d: d + 0.5, h: H + 0.6, eaves: H, over: 1.3, glatt: true };
}

/** Buntes Haus in Lateinamerika und am Kap: kräftiger Putz, weißes Gesims, Fenster mit Gittern, oben ein Balkon mit Geländer. */
function kolonialhaus(b, { w = 9.6, d = 10, floors = 2, dach = 'flach' }) {
  const { F, G, T } = b;
  const near = !b.lod;
  const fh = 3.1;
  const H = 0.3 + floors * fh + 0.2;
  sockel(b, w, d, 0.55, STEIN);
  wand(b, 0, 0, w, d, 0.3, H + 0.7);
  F.box(0, H + 0.7, -d / 2, w + 0.34, 0.24, d + 0.34, WEISS, { g: [0.78, 1.05] });
  F.box(0, H - 0.05, 0.1, w + 0.1, 0.2, 0.3, WEISS, { skip: 'k', g: [0.75, 1.04] });
  const mitte = floors > 1 ? 0 : -2.6;
  tuer(b, mitte, 0.4, 0, DOORS[(floors * 2) % DOORS.length], { w: 1.2, h: 2.35 });
  for (let f = 0; f < floors; f++) for (const x of [-3.1, 0, 3.1]) {
    if (!f && x === (floors > 1 ? 0 : -3.1)) continue;
    const y = 0.4 + f * fh + (f ? 0.15 : 0.75);
    const h = f ? 2.15 : 1.6;
    fenster(b, x, y, 1.15, h, { sprossen: 1 });
    if (near && !f) for (let k = 0; k < 5; k++) G.rect(x - 0.5 + k * 0.25, y, 0.085, 0.05, h, PAL.darkMetal);
  }
  if (floors > 1) {
    const [y, t] = [0.3 + fh, 1.15];
    F.box(0, y - 0.05, t / 2, w - 0.6, 0.2, t, WEISS, { skip: 'k', g: [0.62, 1.03] });
    F.box(0, y + 1.05, t - 0.06, w - 0.6, 0.08, 0.08, PAL.darkMetal, { skip: 'k' });
    if (near) for (let k = 0; k <= 26; k++) G.rect(-w / 2 + 0.35 + (k * (w - 0.7)) / 26, y + 0.15, t - 0.05, 0.05, 0.92, PAL.darkMetal);
    else G.rect(0, y + 0.35, t - 0.06, w - 0.6, 0.5, PAL.darkMetal, { k: 1.4 });
  }
  if (dach === 'aufbau') {
    T.box(w * 0.18, H + 0.9, -d * 0.55, w * 0.5, 2.5, d * 0.45, WHITE, { skip: 'bt', k: 0.97 });
    F.box(w * 0.18, H + 3.4, -d * 0.55, w * 0.5 + 0.3, 0.2, d * 0.45 + 0.3, WEISS);
  }
  F.cyl(-w * 0.28, H + 0.94, -d * 0.6, 0.7, 0.75, 1.35, PAL.darkMetal, { seg: near ? 9 : 6 });
  rundum(b, w, d, [-2.4, 2.4], reihe(floors, 1.2, fh), 1.05, 1.35);
  return { w: w + 0.4, d: d + 0.4, h: H + (dach === 'aufbau' ? 3.6 : 2.6), eaves: H + 0.7, over: 1.2, glatt: true };
}

/** Würfel aus Kalkstein (Amman): vier bis fünf Geschosse, Fenster zu zweit, eckige Balkone, auf dem Dach Wassertanks und Schüsseln. */
function wuerfel(b, { w = 14, d = 13, floors = 4, art = 0 }) {
  const { F, T } = b;
  const near = !b.lod;
  const fh = 3.05;
  const H = 0.4 + floors * fh;
  sockel(b, w, d, 0.5, STEIN);
  wand(b, 0, 0, w, d, 0.3, H + 0.9);
  F.box(0, H + 0.9, -d / 2, w + 0.12, 0.16, d + 0.12, STEIN, { g: [0.9, 1.04] });
  tuer(b, art ? -1.2 : 0, 0.35, 0, PAL.darkMetal, { w: 1.5, h: 2.5 });
  for (let f = 0; f < floors; f++) {
    const y = 0.4 + f * fh;
    for (const x of art ? [-5.2, 1.6, 3.2] : [-5.2, -3.6, 3.6, 5.2]) fenster(b, x, y + 0.95, 1.05, 1.5, { rahmen: STEIN });
    if (f) {
      const x = art ? -2 : 0;
      F.box(x, y - 0.12, 0.65, art ? 4.2 : 4.6, 1.15, 1.3, FASSADE.sand, { skip: 'k', g: [0.8, 1.03] });
      fenster(b, x, y + 0.1, 2.1, 2.3, { sprossen: 1, rahmen: STEIN });
    }
    if (near && f) F.box(0, y - 0.02, 0.02, w + 0.04, 0.14, 0.08, STEIN, { skip: 'kb' });
  }
  // Treppenhaus, Tanks (weiß und schwarz), Schüsseln
  T.box(w * 0.22, H + 0.9, -d * 0.6, 4, 2.6, 4.4, WHITE, { skip: 'bt', k: 0.97 });
  F.box(w * 0.22, H + 3.5, -d * 0.6, 4.3, 0.18, 4.7, STEIN);
  for (const [x, z, c] of [[-4.6, -3, FASSADE.weiss], [-2.6, -3.4, FASSADE.weiss], [-4.4, -8, PAL.darkMetal]]) F.cyl(x, H + 1.06, z, 0.75, 0.75, 1.5, c, { seg: near ? 9 : 6 });
  if (near) for (const [x, z] of [[-0.4, -2], [5.4, -2.6]]) {
    F.box(x, H + 1.06, z, 0.09, 0.72, 0.09, PAL.steel, { skip: 'bt' });
    b.xf([x, H + 1.7, z], [-0.9, 0.5, 0], 1, () => F.lathe(0, 0, 0, [[0.1, 0], [0.62, 0.22]], FASSADE.frost, { seg: 8, bottom: true }));
  }
  b.sides(w, d, () => {
    for (let f = 0; f < floors; f++) for (const x of [-4, -2.4, 2.6]) fenster(b, x, 0.4 + f * fh + 0.95, 1.05, 1.5, { rahmen: STEIN });
  }, 'rl');
  b.sides(w, d, () => { for (let f = 0; f < floors; f++) for (const x of [-3.6, 0, 3.6]) fenster(b, x, 0.4 + f * fh + 0.95, 1.05, 1.5, { rahmen: STEIN }); }, 'k');
  return { w: w + 0.2, d: d + 0.2, h: H + 3.8, eaves: H + 0.9, over: 1.4, glatt: true };
}

/** Palazzina (Rom, Palermo, Palma): fünf Geschosse, abgerundete Ecken, lange Balkone rundum, oben zurückgesetzt mit Pflanzen, Markisen. */
function palazzina(b, { w = 21, d = 14, floors = 5, art = 0 }) {
  const { F, R, T } = b;
  const near = !b.lod;
  const fh = 3;
  const y0 = 0.6;
  const H = y0 + floors * fh;
  const t = 1.5;
  const r = near ? 5 : 3;
  // Umriss mit runden Ecken vorn, um q nach außen gerückt
  const umriss = (q, rad) => {
    const [a, e] = [w / 2 + q, d + q];
    const pts = [];
    for (let i = 0; i <= r; i++) { const x = (i / r) * (Math.PI / 2); pts.push([-a + rad - Math.cos(x) * rad, q - rad + Math.sin(x) * rad]); }
    for (let i = 0; i <= r; i++) { const x = (i / r) * (Math.PI / 2); pts.push([a - rad + Math.sin(x) * rad, q - rad + Math.cos(x) * rad]); }
    return [...pts, [a, -e], [-a, -e]];
  };
  b.at(0, 0, -t, 0, () => {
    prisma(T, umriss(0, 1.6), 0.3, H, WHITE, { rund: true, g: [0.93, 1.03] });
    prisma(F, umriss(0.06, 1.6), 0, 0.5, STEIN, { rund: true, oben: true });
    for (let f = 0; f < floors; f++) {
      const y = y0 + f * fh;
      const xs = [-7.6, -4.6, -1.6, 1.6, 4.6, 7.6];
      xs.forEach((x, i) => {
        if (!f && i === 2 + (art % 2)) return tuer(b, x, 0.5, 0, FASSADE.nussbaum, { w: 1.6, h: 2.4 });
        fenster(b, x, y + (f ? 0.1 : 0.9), i % 3 === 1 ? 1.9 : 1.3, f ? 2.15 : 1.4, { sprossen: 1 });
        return undefined;
      });
      if (!f) continue;
      // Balkon: Platte und Brüstung, um die Ecken herum
      prisma(R, umriss(t, 2.6), y - 0.2, y + 0.86, WHITE, { rund: true, unten: true, oben: near && f === 1, g: [0.8, 1.05] });
      if (near) {
        // Markisen über einzelnen Balkonen
        for (const [i, x] of xs.entries()) if ((i * 3 + f * 5 + art) % 7 < 2) {
          const col = [0xd98a3f, 0x4f8a62, 0xc8564a][(i + f) % 3];
          F.quad([x - 1.35, y + 1.75, t], [x + 1.35, y + 1.75, t], [x + 1.35, y + 2.5, 0.05], [x - 1.35, y + 2.5, 0.05], col);
          F.quad([x - 1.35, y + 2.48, 0.05], [x + 1.35, y + 2.48, 0.05], [x + 1.35, y + 1.73, t], [x - 1.35, y + 1.73, t], mix(col, FENSTER.raum, 0.3));
        }
      }
    }
    // Attikageschoss: zurückgesetzt, Terrasse mit Pflanzen, weit überstehende Platte
    prisma(F, umriss(0.2, 1.7), H, H + 0.35, BETON, { rund: true, oben: true, unten: true, g: [0.8, 1.04] });
    T.box(0, H + 0.35, -d / 2 - 0.6, w - 5, 2.7, d - 4, WHITE, { skip: 'bt', k: 0.98 });
    F.box(0, H + 3.05, -d / 2 - 0.3, w - 3.4, 0.24, d - 2.4, BETON, { g: [0.66, 1.04] });
    b.at(0, 0, -2.6, 0, () => b.glasband(0, H + 0.55, 0.04, w - 6.4, 2.1, FENSTER.glas, 5, { g: [1.1, 0.78] }));
    b.organisch(() => { for (const x of [-7.4, -4, 0.4, 3.6, 7.2]) F.ball(x, H + 0.95, -0.8, 0.85, PAL.crown[Math.abs(Math.round(x)) % 3], { ws: near ? 7 : 5, hs: near ? 5 : 3, sy: 0.8 }); }, true);
    b.sides(w, d, () => {
      for (let f = 0; f < floors; f++) for (const x of [-3.4, 0.6, 4]) fenster(b, x, y0 + f * fh + 0.9, 1.2, 1.4, { sprossen: 1 });
    }, 'rl');
    b.at(0, 0, -d, Math.PI, () => { for (let f = 0; f < floors; f++) b.glasband(0, y0 + f * fh + 0.9, 0.04, w - 3, 1.35, FENSTER.glas, 5, { g: [1.15, 0.78] }); });
  });
  return { w: w + 2 * t, d: d + 2 * t, h: H + 3.4, eaves: H, over: 0.3, glatt: true };
}

// --- Beiwerk --------------------------------------------------------------------------------------------------------

/** Wäscheplatz zwischen den Zeilen: Stangen, Leinen, bunte Tücher. */
function waesche(b) {
  const { F, G } = b;
  for (const x of [-4, 0, 4]) {
    F.box(x, 0, -1.6, 0.1, 2, 0.1, PAL.steel, { skip: 'b' });
    F.box(x, 1.95, -1.6, 0.1, 0.1, 2.4, PAL.steel);
  }
  if (b.lod) return { w: 8.2, d: 3.4, h: 2.1 };
  const bunt = [0xf3f0e8, 0x9bc0d8, 0xe7bd4c, 0xf3f0e8, 0xdf9fa6, 0x9fc6a0];
  for (const [k, z] of [-0.7, -2.5].entries()) {
    F.box(0, 1.98, z, 8, 0.03, 0.03, FASSADE.weiss);
    for (let i = 0; i < 7; i++) {
      if ((i + k) % 4 === 3) continue;
      const [x, w, h] = [-3.4 + i * 1.12, 0.8 + (i % 2) * 0.15, 0.95 + ((i * 7) % 3) * 0.15];
      for (const s of [0, Math.PI]) b.at(x, 0, z, s, () => G.rect(0, 1.98 - h, 0.015, w, h, bunt[(i + k * 2) % 6], { g: [0.92, 1.04] }));
    }
  }
  return { w: 8.2, d: 3.4, h: 2.1 };
}

/** Spielplatz: Klettergerüst mit Dach und Rutsche, Schaukel, Sandkasten. */
function spielplatz(b) {
  const { F } = b;
  F.box(-1, 0.01, -4.5, 7.4, 0.1, 7.4, 0xe3cf9e, { skip: 'b' });
  for (const [x, z] of [[-3, -3], [-1.4, -3], [-3, -4.6], [-1.4, -4.6]]) F.box(x, 0, z, 0.16, 2.74, 0.16, PAL.wood, { skip: 'b' });
  F.box(-2.2, 1.3, -3.8, 1.9, 0.12, 1.9, PAL.wood);
  b.gable(-2.2, 2.75, -3.8, 1.7, 1.7, 0.9, 0xc8483c, { axis: 'z', oe: 0.2, og: 0.2, t: 0.1, ridge: false, glatt: true });
  b.xf([-0.2, 0.72, -3.8], [0, 0, -0.52], 1, () => F.box(0, 0, 0, 2.7, 0.08, 0.6, 0xe7bd4c));
  for (const x of [2.6, 5.6]) for (const s of [-1, 1]) F.rod([x, 0, -5 + s * 0.8], [x, 2.4, -5], 0.06, PAL.steel, { seg: 4 });
  F.rod([2.6, 2.4, -5], [5.6, 2.4, -5], 0.06, PAL.steel, { seg: 4 });
  if (!b.lod) for (const x of [3.5, 4.7]) {
    for (const s of [-1, 1]) F.box(x + s * 0.22, 0.6, -5, 0.03, 1.8, 0.03, PAL.steel, { skip: 'bt' });
    F.box(x, 0.55, -5, 0.55, 0.06, 0.25, 0x4b78b3);
  }
  return { w: 10.4, d: 8.4, h: 3.8 };
}

const platte = (P, x0, x1, z0, z1, y, col) => P.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col);

// Nichts, was von der Straße aus hinter etwas anderem liegt, liegt höher als dieses: Unter einer höheren Kante sähe man einen
// Streifen Rasen.
/** Parkplatz vor den Häusern: vier Buchten quer zur Straße (BUCHTEN: vorstadt-bild.js), gleich hinter dem Fußweg. */
function parkbucht(b) {
  const { w, d, mitten } = BUCHTEN;
  platte(b.F, -w / 2, w / 2, -d, 0, 0.04, PAL.asphaltNeben);
  if (!b.lod) for (const x of [...mitten.map((m) => m - 1.35), w / 2 - 0.1]) platte(b.G, x, x + 0.1, -d + 0.2, 0, 0.065, PAL.marking);
  return { w, d, h: 0.07 };
}

const KANTE = { k: 0.5 }; // die vordere Kante der Platten, dunkler: Im Schatten leuchtete sie sonst heller als sie
/** Fußweg neben der Straße, 10 m lang, 1,8 m breit, aus Platten, vorn eine Kante bis auf den Rasen; Ursprung in der Mitte. */
function fussweg(b) {
  platte(b.F, -5, 5, -0.9, 0.9, 0.045, FASSADE.kiesel);
  if (b.lod) return { w: 10, d: 1.8, h: 0.06, centre: true };
  b.F.quad([-5, 0, 0.9], [5, 0, 0.9], [5, 0.045, 0.9], [-5, 0.045, 0.9], FASSADE.kiesel, KANTE);
  for (let i = 0; i < 5; i++) platte(b.G, -5 + i * 2 - 0.03, -5 + i * 2 + 0.03, -0.9, 0.9, 0.058, FASSADE.beton);
  return { w: 10, d: 1.8, h: 0.06, centre: true };
}

/** Weg vom Fußweg zu einer Haustür (Vorderkante am Fußweg), so lang wie der Vorgarten tief ist (WEGE). */
function zuweg(b, d) {
  platte(b.F, -0.7, 0.7, -d, 0, 0.04, 0xbdb8ae);
  return { w: 1.4, d, h: 0.05 };
}
/**
 * Zufahrt über den Grünstreifen, w breit, vom Asphalt der Straße (dort r weiter und auf seiner Höhe, 2 cm darunter geschoben) bis
 * an den Fußweg.
 */
function zufahrt(b, w, r) {
  const [d, e] = [4.62, 1.1];
  const y = 0.03;
  platte(b.F, -w / 2, w / 2, -d, -e, y, PAL.asphaltNeben);
  b.F.quad([-w / 2 - r, -0.0005, 0.02], [w / 2 + r, -0.0005, 0.02], [w / 2, y, -e], [-w / 2, y, -e], PAL.asphaltNeben);
  return { w: w + 2 * r, d, h: 0.05 };
}
/** Einfahrt vom Fußweg zu einer Garage, d Meter lang wie der Vorgarten (WEGE). */
function einfahrt(b, d) {
  platte(b.F, -1.35, 1.35, -d, 0, 0.042, FASSADE.kiesel);
  return { w: 2.7, d, h: 0.05 };
}
/** Auffahrt neben einem Haus, zwei Reihen Platten mit Rasen dazwischen. */
function auffahrt(b) {
  for (const s of [-1, 1]) platte(b.F, s * 0.8 - 0.42, s * 0.8 + 0.42, -9.4, 0, 0.045, FASSADE.kiesel);
  return { w: 2.6, d: 9.4, h: 0.05 };
}
/**
 * Der Fußweg schwenkt auf den Gehweg der Stadt ein: seite −1 oder 1, wohin von vorn gesehen die Stadt liegt. Ursprung in der
 * Mitte (ANSCHLUSS). Bis zur Grenze der Stadt sinkt er auf den Rasen, dahinter liegt er unter ihrem Gehweg: Man sieht dessen
 * runden Rand und keinen Zipfel, der auf dem Pflaster endet.
 */
function anschluss(b, seite) {
  const { lang, bogen, quer, rein } = ANSCHLUSS;
  const grenze = lang - rein;
  // Stellen längs der Straße, vom äußeren Ende gezählt
  const A = [...(b.lod ? [0, 2.25, 4.5] : [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4, 6.3]), grenze, grenze + 0.1, ...(b.lod ? [] : [8.2, bogen]), lang];
  /** Der Rand s (1 vorn, −1 hinten) an der Stelle a. */
  const p = (a, s) => {
    // (quer zum Weg gemessen ist er überall gleich breit: gesucht ist die Stelle t der Mitte, neben der dieser Rand liegt)
    let [t, l] = [a / bogen, 1];
    for (let k = 0; k < 8; k++) {
      const steil = (6 * t * (1 - t) * quer) / bogen;
      l = Math.hypot(1, steil);
      t = Math.min(1, (a + (s * 0.9 * steil) / l) / bogen);
    }
    const y = a > grenze ? -0.008 : 0.004 + 0.041 * Math.min(1, (grenze - a) / 2.9);
    return [seite * (a - lang / 2), y, (t * t * (3 - 2 * t) - 0.5) * quer + (s * 0.9) / l];
  };
  const boden = ([x, , z]) => [x, 0, z];
  for (let i = 0; i + 1 < A.length; i++) {
    const [v, w] = [p(A[i], 1), p(A[i + 1], 1)];
    const viereck = (q, o) => b.F.quad(...(seite > 0 ? q : q.reverse()), FASSADE.kiesel, o);
    viereck([v, w, p(A[i + 1], -1), p(A[i], -1)]);
    if (!b.lod && A[i + 1] <= grenze) viereck([boden(v), boden(w), w, v], KANTE);
  }
  return { w: lang, d: quer + 1.8, h: 0.06, centre: true };
}

/** Weißer Lattenzaun, 6 m lang. */
function lattenzaun(b) {
  const { F, G } = b;
  for (const y of [0.3, 0.72]) F.box(0, y, 0, 6, 0.09, 0.05, WEISS);
  if (b.lod) G.rect(0, 0.1, 0.03, 6, 0.85, WEISS, { k: 0.97 });
  else for (let i = 0; i < 20; i++) {
    const x = -2.85 + i * 0.3;
    G.box(x, 0.05, 0.05, 0.16, 0.9, 0.04, WEISS, { skip: 'kb' });
    G.tri([x - 0.08, 0.95, 0.07], [x + 0.08, 0.95, 0.07], [x, 1.08, 0.07], WEISS);
  }
  return { w: 6, d: 0.2, h: 1.1 };
}

/** Strommast in Japan: Betonmast mit Querträgern und Trafo. Die Drähte dazwischen sind ein eigenes Stück (stromleitung). */
function strommast(b) {
  const { F } = b;
  F.cyl(0, 0, 0, 0.2, 0.13, 9.6, FASSADE.kalk, { seg: b.lod ? 5 : 8 });
  for (const y of [8.2, 9]) F.box(0, y, 0, 0.12, 0.12, 2, PAL.darkMetal);
  if (!b.lod) {
    F.cyl(0.42, 6.6, 0, 0.28, 0.28, 0.9, FASSADE.zink, { seg: 8, bottom: true });
    for (const [y, z] of DRAEHTE) F.cyl(0, y, z, 0.06, 0.05, 0.16, FASSADE.weiss, { seg: 5 });
  }
  return { w: 1, d: 0.5, h: 9.6, centre: true }; // (die Querträger hängen hoch über allem anderen)
}
// Wo die Drähte am Mast hängen: Höhe und Lage quer
const DRAEHTE = [[8.36, -0.9], [8.36, 0.9], [9.16, -0.9], [9.16, 0], [9.16, 0.9]];
/** Die Drähte zwischen zwei Masten, lang Meter, mit Durchhang; Ursprung in der Mitte. In der Ferne sieht man sie nicht mehr. */
function stromleitung(b, { lang = 32 } = {}) {
  for (const [y, z] of b.lod ? DRAEHTE.slice(3, 4) : DRAEHTE) {
    const p = (i) => [(i / 4 - 0.5) * lang, y + 0.14 - 0.55 * 4 * (i / 4) * (1 - i / 4), z];
    for (let i = 0; i < 4; i++) b.F.rod(p(i), p(i + 1), 0.018, PAL.darkMetal, { seg: 3 });
  }
  return { w: lang, d: 0.5, h: 9.4, centre: true };
}

/** Wandbild für einen fensterlosen Giebel: 9 m breit, h hoch, große Formen in wenigen Farben. */
function wandbild(b, { h = 20, art = 0 }) {
  const { G } = b;
  const w = 9;
  const P = [[0xf0c65a, 0xdd8342, 0x4b78b3, 0x2f4f7a], [0x5f9668, 0xf3f0e8, 0xc14a3e, 0x3f5f78], [0xdf9fa6, 0x4f9f9b, 0xf0c65a, 0x6b4a6e]][art];
  G.box(0, 0, -0.06, w, h, 0.16, P[3], { skip: 'b' }); // (Vorderseite bei z = 0,02)
  const kreis = (x, y, r, z, col, a0 = 0, a1 = Math.PI * 2) => {
    const n = b.lod ? 8 : 18;
    const pts = [[x, y]];
    for (let i = 0; i <= n; i++) pts.push([x + Math.cos(a0 + ((a1 - a0) * i) / n) * r, y + Math.sin(a0 + ((a1 - a0) * i) / n) * r]);
    G.extrude(pts, z - 0.01, z, col, { caps: 'f', sides: false });
  };
  if (art === 0) {
    // Sonnenaufgang über Hügeln
    kreis(0, h * 0.42, 3.4, 0.035, P[0], 0, Math.PI);
    kreis(0, h * 0.42, 2.4, 0.05, P[1], 0, Math.PI);
    for (let i = 1; i < 6; i++) { const a = (i / 6) * Math.PI; const [c, s] = [Math.cos(a), Math.sin(a)]; G.quad([c * 3.8 - s * 0.16, h * 0.42 + s * 3.8 + c * 0.16, 0.035], [c * 3.8 + s * 0.16, h * 0.42 + s * 3.8 - c * 0.16, 0.035], [c * 5.6 * 0.78 + s * 0.16, h * 0.42 + s * 5.6 - c * 0.16, 0.035], [c * 5.6 * 0.78 - s * 0.16, h * 0.42 + s * 5.6 + c * 0.16, 0.035], P[0]); }
    G.rect(0, 0, 0.045, w, h * 0.42, P[2]);
    // zwei Hügel vor der Sonne, nur was über den Horizont ragt
    for (const [x, y, r] of [[-w * 0.2, h * 0.345, 2.4], [w * 0.24, h * 0.33, 2.9]]) {
      const [a, n] = [Math.asin((h * 0.42 - y) / r), b.lod ? 4 : 10];
      const kuppe = Array.from({ length: n + 1 }, (_, i) => a + ((Math.PI - 2 * a) * i) / n).map((v) => [x + Math.cos(v) * r, y + Math.sin(v) * r]);
      G.extrude(kuppe, 0.055, 0.065, P[2], { caps: 'f', sides: false });
    }
  } else if (art === 1) {
    // Blätter: Kreisviertel übereinander
    for (let i = 0; i < 4; i++) {
      const y = h * (0.06 + i * 0.225);
      kreis(-w / 2 + 0.3, y, w * 0.46, 0.05, P[i % 3], 0, Math.PI / 2);
      kreis(w / 2 - 0.3, y + h * 0.06, w * 0.44, 0.07, P[(i + 1) % 3], Math.PI / 2, Math.PI);
    }
  } else {
    // Ringe und Bänder
    for (let i = 0; i < 5; i++) G.quad([-w / 2, h * (0.04 + i * 0.19), 0.05], [w / 2, h * (0.12 + i * 0.19), 0.05], [w / 2, h * (0.2 + i * 0.19), 0.05], [-w / 2, h * (0.12 + i * 0.19), 0.05], P[i % 3]);
    kreis(0, h * 0.6, 3.1, 0.07, P[1]);
    kreis(0, h * 0.6, 2.1, 0.09, P[2]);
    kreis(0, h * 0.6, 1.1, 0.11, P[3]);
  }
  return { w, d: 0.12, h };
}

// --- Liste ----------------------------------------------------------------------------------------------------------

const PASTELL = [0xf0c9b8, 0xcfe0dc, 0xf3e3b0, 0xd9d3e8, 0xe6ecc9, 0xf6e9d6, 0xc4d8e6, 0xf2c4c4];
const HAEUSER = {
  hausSteil1: (b) => steilhaus(b, {}),
  hausSteil2: (b) => steilhaus(b, { giebel: true }),
  hausZeche1: (b) => zechenhaus(b, {}),
  reiheBritisch2: (b) => britenreihe(b, {}),
  reiheBritisch3: (b) => britenreihe(b, { floors: 3 }),
  reiheKlinker1: (b) => klinkerreihe(b, {}),
  reiheHolland1: (b) => klinkerreihe(b, { holland: true, n: 6, s: 5.8 }),
  reiheSunset1: (b) => sunsetreihe(b, { farben: [PASTELL[0], PASTELL[1], PASTELL[2], PASTELL[6]], zinnen: ['ziegel', 'stufe', 'bogen', 'ziegel'] }),
  reiheSunset2: (b) => sunsetreihe(b, { farben: [PASTELL[4], PASTELL[7], PASTELL[5], PASTELL[3]], zinnen: ['bogen', 'ziegel', 'stufe', 'bogen'] }),
  hausDoppel1: (b) => doppelhaus(b, { tueren: [0xc8483c, 0x2f5fae] }),
  hausDoppel2: (b) => doppelhaus(b, { tueren: [0xe7bd4c, 0x2f7a5a] }),
  hausBungalow1: (b) => bungalow(b, {}),
  hausBungalow2: (b) => bungalow(b, { seite: -1, w: 11.6 }),
  hausBungalow3: (b) => bungalow(b, { walm: true, w: 10.4, d: 14 }),
  hausVeranda1: (b) => verandahaus(b, {}),
  hausVeranda2: (b) => verandahaus(b, { turm: true, w: 10.2 }),
  hausVilla1: (b) => villa(b, {}),
  hausVilla2: (b) => villa(b, { seite: 1, w: 16 }),
  hausVancouver1: (b) => vancouver(b, {}),
  hausVancouver2: (b) => vancouver(b, { seite: -1 }),
  hausSpanisch1: (b) => spanisch(b, {}),
  hausSpanisch2: (b) => spanisch(b, { seite: -1, w: 14 }),
  hausFlach1: (b) => flachhaus(b, {}),
  hausFlach2: (b) => flachhaus(b, { seite: -1 }),
  hausKolonial1: (b) => kolonialhaus(b, { floors: 1, w: 10.4 }),
  hausKolonial2: (b) => kolonialhaus(b, {}),
  hausKolonial3: (b) => kolonialhaus(b, { dach: 'aufbau', w: 10 }),
  hausWuerfel4: (b) => wuerfel(b, {}),
  hausWuerfel5: (b) => wuerfel(b, { floors: 5, art: 1, w: 13 }),
  hausPalazzina5: (b) => palazzina(b, {}),
  hausPalazzina4: (b) => palazzina(b, { floors: 4, w: 19, art: 1 }),
};
const BEIWERK = {
  waescheplatz: (b) => waesche(b),
  spielplatz: (b) => spielplatz(b),
  lattenzaun: (b) => lattenzaun(b),
  strommast: (b) => strommast(b),
  stromleitung: (b) => stromleitung(b),
  wandbild1: (b) => wandbild(b, { art: 0 }),
  wandbild2: (b) => wandbild(b, { art: 1 }),
  wandbild3: (b) => wandbild(b, { art: 2 }),
};

// (Boden: flach, ohne Schatten am Fuß)
const BODEN = {
  parkbucht, fussweg, auffahrt, anschlussLinks: (b) => anschluss(b, -1), anschlussRechts: (b) => anschluss(b, 1),
  zufahrt: (b) => zufahrt(b, 3.4, 0.9), zufahrtTor: (b) => zufahrt(b, 2.7, 0.55),
  einfahrt_reihe: (b) => einfahrt(b, WEGE.reihe), einfahrt_haus: (b) => einfahrt(b, WEGE.haus),
  ...Object.fromEntries(Object.entries(WEGE).map(([name, d]) => ['weg_' + name, (b) => zuweg(b, d)])),
};

export const SIEDLUNGSHAEUSER = {};
for (const [name, make] of Object.entries(HAEUSER)) SIEDLUNGSHAEUSER[name] = { kind: 'town', far: true, tints: [FASSADE.weiss, FASSADE.creme, FASSADE.sand], make: mitTueren(make) };
for (const [name, make] of Object.entries(BEIWERK)) SIEDLUNGSHAEUSER[name] = { kind: /platz/.test(name) ? 'town' : name === 'stromleitung' ? 'part' : 'prop', far: true, make };
for (const [name, make] of Object.entries(BODEN)) SIEDLUNGSHAEUSER[name] = { kind: 'ground', far: true, fade: 0.2, low: 1, make };
