// Montpellier, die Opéra Comédie an der Place de la Comédie, davor in echt wie im Spiel der Brunnen mit den drei Grazien.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md. Maßstab etwa 0,9.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch, clock } from './haus-bau.js';
import { circle, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';

const WAND = mix(mix(STEIN.hellsand, FASSADE.kalk, 0.6), STEIN.bruch, 0.06);
const FARBE = {
  hell: mix(WAND, FASSADE.weiss, 0.4), bossen: mix(WAND, STEIN.bruch, 0.42), relief: mix(WAND, STEIN.bruch, 0.2), sims: mix(WAND, STEIN.bruch, 0.55), dunkel: mix(STEIN.bruch, P.ink, 0.25),
  dach: mix(DECKE.zinn, FASSADE.zink, 0.62), falz: mix(DECKE.zinn, FASSADE.zink, 0.3), tuer: mix(FASSADE.tanne, P.ink, 0.45), gitter: mix(FASSADE.tanne, STEIN.schiefer, 0.4),
  glas: mix(LACK.kornblume, P.ink, 0.5), tief: mix(DUNKEL, STEIN.bruch, 0.12), eisen: mix(P.darkMetal, P.ink, 0.4), licht: mix(FASSADE.weiss, STEIN.kalk, 0.3), stufe: mix(STEIN.kalk, STEIN.granit, 0.5), tafel: mix(WAND, FASSADE.weiss, 0.55),
  grau: mix(LACK.taube, LACK.graphit, 0.3), fluegel: mix(LACK.taube, FASSADE.weiss, 0.12),
};
const FLACH = { caps: 'f', sides: false };

const [B, BM, T] = [14.5, 10.25, 16]; // halbe Breite, halbe Breite des Mittelbaus, Tiefe
const BODEN = 0.45; // Terrasse vor den Türen
const [H1, H2, H3] = [6.65, 14.2, 16.1]; // Balkon, Gebälk, Dachgesims
const ZW = -1; // die Wand des Hauptgeschosses, davor stehen die Säulen
const FENSTER = [-5.05, 0, 5.05];
const SEITLICH = 12.2; // Mitte der beiden Seitenfelder

// ---- Schrift aus Strichen --------------------------------------------------------------------------------------------------------
// Jeder Buchstabe steht in einem Feld von 3 × 5: [x, y, Breite, Höhe], unten links beginnt es.
const [L, R, O, U, M] = [[0, 0, 0.7, 5], [2.3, 0, 0.7, 5], [0, 4.3, 3, 0.7], [0, 0, 3, 0.7], [0, 2.2, 3, 0.7]]; // links, rechts, oben, unten, Mitte
const SCHRIFT = {
  O: [L, R, O, U], P: [L, O, M, [2.3, 2.2, 0.7, 2.8]], E: [L, O, U, [0, 2.2, 2.3, 0.7]], R: [L, O, M, [2.3, 2.2, 0.7, 2.8], [1.9, 0, 0.8, 2.3]], A: [L, R, O, M],
  C: [L, O, U], M: [L, R, O, [1.15, 2, 0.7, 2.6]], D: [L, [2.3, 0.5, 0.7, 4], [0, 4.3, 2.6, 0.7], [0, 0, 2.6, 0.7]], I: [[1.15, 0, 0.7, 5]], T: [O, [1.15, 0, 0.7, 5]], G: [L, O, U, [2.3, 0, 0.7, 2.4], [1.5, 2.1, 1.5, 0.7]], '-': [[0.4, 2.2, 2.2, 0.7]],
};
function schrift(b, x, y, h, text) {
  const s = h / 5;
  const weit = 4 * s;
  for (const [i, z] of [...text].entries()) for (const [px, py, w, hh] of SCHRIFT[z] ?? []) {
    b.F.rect(x + (i - text.length / 2) * weit + (px + w / 2 + 0.5) * s, y + py * s, 0, w * s, hh * s, FARBE.dunkel);
  }
}

/** Tafel im Rahmen mit Schrift. */
function tafel(b, x, y, w, h, text, z) {
  const { F, lod } = b;
  F.box(x, y, z + 0.03, w, h, 0.06, FARBE.sims, { skip: 'k', bottom: true });
  F.rect(x, y + 0.09, z + 0.075, w - 0.18, h - 0.18, FARBE.tafel);
  if (!lod) b.at(0, 0, z + 0.09, 0, () => schrift(b, x, y + h * 0.28, h * 0.44, text));
}

/** Balusterreihe mit Handlauf von x0 bis x1. */
function baluster(b, x0, x1, y, z, h, abstand = 0.42) {
  const { F, lod } = b;
  const l = x1 - x0;
  F.box((x0 + x1) / 2, y + h - 0.16, z, l, 0.16, 0.34, FARBE.hell, { bottom: true });
  F.box((x0 + x1) / 2, y, z, l, 0.12, 0.32, FARBE.hell);
  if (lod) return void F.box((x0 + x1) / 2, y + 0.12, z, l, h - 0.28, 0.12, FARBE.relief, { skip: 'tb' });
  const n = Math.round(l / abstand);
  for (let i = 0; i < n; i++) F.frust(x0 + ((i + 0.5) * l) / n, y + 0.12, z, 0.2, 0.2, 0.12, 0.12, h - 0.28, FARBE.hell, { skip: 'b' });
}

/** Vase oder Zapfen auf Sockel. */
function zapfen(b, x, y, z, h, w) {
  const { F, lod } = b;
  F.box(x, y, z, w, h * 0.25, w, FARBE.hell, { skip: 'b' });
  if (lod) return void F.frust(x, y + h * 0.25, z, w * 0.5, w * 0.5, w * 0.9, w * 0.9, h * 0.75, FARBE.relief, { skip: 'b' });
  F.lathe(x, y + h * 0.25, z, [[w * 0.3, 0], [w * 0.62, h * 0.2], [w * 0.58, h * 0.4], [w * 0.3, h * 0.5], [w * 0.36, h * 0.58], [w * 0.12, h * 0.75]], FARBE.relief, { seg: 8 });
}

/** Liegende Quader in Lagen zwischen x0 und x1, jede zweite steht ein wenig vor und ist rauer. */
function bossen(b, x0, x1, y0, y1, z, lage = 0.42) {
  if (x1 - x0 < 0.2) return;
  const n = Math.floor((y1 - y0) / (2 * lage));
  for (let i = 0; i < n; i++) b.F.box((x0 + x1) / 2, y0 + (2 * i + 0.5) * ((y1 - y0) / (2 * n)), z + 0.035, x1 - x0, lage, 0.07, FARBE.bossen, { skip: 'k', bottom: !b.lod });
}

/** Erdgeschoss: Mittelbau mit drei grünen Türen, daneben zurückgesetzt je ein kleiner Eingang. */
function erdgeschoss(b) {
  const { F, lod } = b;
  const { hell, relief, sims, tuer, gitter, tief, eisen } = FARBE;
  // Mittelbau steht einen Meter vor den Seiten
  F.box(0, 0, ZW / 2, 2 * BM, H1 - 0.35, -ZW, WAND, { skip: 'tbk' });
  F.box(0, 0, 0.06, 2 * BM + 0.16, 1.05, 0.16, hell, { skip: 'kb' });
  const kanten = [-BM, ...FENSTER.flatMap(x => [x - 1.36, x + 1.36]), BM];
  for (let i = 0; i < kanten.length; i += 2) bossen(b, kanten[i], kanten[i + 1], 1.1, 5.85, 0);
  for (const x of FENSTER) {
    F.box(x, BODEN, 0.08, 2.7, 4.75, 0.2, hell, { skip: 'kb' });
    F.rect(x, BODEN, 0.2, 2.1, 4.45, tuer);
    if (!lod) {
      F.rect(x, 3.72, 0.215, 1.9, 0.95, gitter);
      F.box(x, 3.45, 0.22, 2.1, 0.16, 0.08, tuer, { skip: 'k', bottom: true });
      F.rect(x, BODEN, 0.225, 0.05, 3, tief);
      for (const s of [-1, 1]) F.rect(x + s * 0.5, 1.75, 0.215, 0.34, 1.3, gitter);
      // Maske über der Tür
      F.extrude(circle(0.42, 10).map(([px, pz]) => [x + px * 1.2, 5.72 + pz]), 0, 0.14, relief, { caps: 'f' });
      F.box(x, 5.52, 0.18, 0.34, 0.42, 0.16, hell, { skip: 'k', bottom: true });
    }
  }
  if (!lod) for (const x of [-8.6, -7.2, -2.52, 2.52, 7.2, 8.6]) { // Laternen an der Wand
    F.box(x, 3.5, 0.3, 0.24, 0.62, 0.24, eisen, { bottom: true });
    F.box(x, 3.62, 0.3, 0.27, 0.36, 0.18, FARBE.licht, { bottom: true });
    F.box(x, 3.2, 0.16, 0.08, 0.36, 0.3, eisen, { bottom: true });
  }
  // Seitenfelder
  for (const s of [-1, 1]) {
    const m = s * SEITLICH;
    F.box(s * ((B + BM) / 2), 0, ZW + 0.06, B - BM + 0.1, 1.05, 0.16, hell, { skip: 'kb' });
    const [i, a] = [Math.min(s * BM, s * B), Math.max(s * BM, s * B)];
    bossen(b, i, m - 0.98, 1.1, 5.85, ZW);
    bossen(b, m + 0.98, a, 1.1, 5.85, ZW);
    b.at(m, 0, ZW, 0, () => {
      F.box(0, 0.2, 0.07, 1.9, 4.2, 0.16, hell, { skip: 'kb' });
      F.rect(0, 0.2, 0.16, 1.42, 2.7, tief);
      F.rect(0, 3.05, 0.16, 1.42, 1.05, gitter);
      if (!lod) F.box(0, 4.55, 0.1, 0.5, 0.62, 0.24, relief, { skip: 'k', bottom: true });
    });
  }
  // Terrasse mit drei Stufen
  for (let i = 0; i < 3; i++) F.box(0, 0, 0.75 - i * 0.34, 2 * BM - 1.2 - i * 0.7, BODEN - 0.3 + i * 0.15, 1.5 - i * 0.68 + 0.3, FARBE.stufe, { skip: 'b' });
  // Gesims und Balkonplatte
  F.box(0, H1 - 0.42, ZW / 2 + 0.12, 2 * BM + 0.5, 0.42, -ZW + 0.5, sims, { bottom: true });
  for (const s of [-1, 1]) F.box(s * ((B + BM) / 2), H1 - 0.4, ZW + 0.05, B - BM + 0.3, 0.38, 0.5, sims, { skip: 'k', bottom: true });
}

/** Eines der drei großen Bogenfenster mit kleinen Säulen, Bogenlauf und Relief in den Zwickeln. */
function bogenfenster(b, x) {
  const { F, lod } = b;
  const { hell, relief, glas, licht } = FARBE;
  const [w, y0, h, n] = [2.7, 7.3, 5.75, lod ? 6 : 12];
  const yc = y0 + h - w / 2; // Mitte des Bogens
  F.extrude(arch(x, w, y0, h, n), 0.014, 0.034, glas, FLACH);
  const rund = r => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [x + r * Math.cos(a), yc + r * Math.sin(a)]; });
  F.extrude([...rund(w / 2 + 0.62), ...rund(w / 2).reverse()], 0, 0.24, hell, { caps: 'f' });
  for (const s of [-1, 1]) {
    F.box(x + s * 1.76, yc - 0.62, 0.2, 0.82, 0.62, 0.42, hell, { skip: 'k', bottom: true });
    F.cyl(x + s * 1.72, H1 + 0.7, 0.2, 0.2, 0.18, yc - 0.62 - H1 - 0.7, hell, { seg: lod ? 5 : 8, top: false });
    F.box(x + s * 1.72, H1, 0.2, 0.56, 0.7, 0.42, hell, { skip: 'kb' });
  }
  if (lod) return;
  // Sprossen
  for (const d of [-0.45, 0.45]) F.box(x + d, y0, 0.04, 0.09, h - 0.42, 0.05, licht, { skip: 'kb' });
  for (const [y, breit] of [[y0 + 1.05, w], [y0 + 2.1, w], [y0 + 3.15, w], [yc, w], [yc + 0.72, w * 0.82]]) F.box(x, y, 0.045, breit - 0.02, 0.09, 0.05, licht, { skip: 'k', bottom: true });
  // Zwei liegende Figuren über dem Bogen, dazwischen eine Girlande
  for (const s of [-1, 1]) {
    F.extrude(outward([[1.06, 1.98], [1.3, 1.62], [1.72, 1.5], [2.06, 1.16], [2.16, 1.5], [1.86, 1.98], [1.5, 2.3], [1.2, 2.32]].map(([px, py]) => [x + s * px, yc + py - 0.12])), 0, 0.16, relief, { caps: 'f' });
    F.box(x + s * 1.86, yc + 1.98, 0.12, 0.26, 0.28, 0.24, relief, { skip: 'k', bottom: true });
  }
  F.box(x, yc + w / 2 + 0.36, 0.2, 0.42, 0.62, 0.24, relief, { skip: 'k', bottom: true });
}

/** Hauptgeschoss: sechs große Säulen, dahinter die Fenster, außen je ein Giebelfenster unter seiner Tafel. */
function hauptgeschoss(b) {
  const { F, lod } = b;
  const { hell, relief, sims, glas } = FARBE;
  b.at(0, 0, ZW, 0, () => {
    for (const x of FENSTER) bogenfenster(b, x);
    for (const s of [-1, 1]) {
      // Wappenschild mit Bändern zwischen den beiden äußeren Säulen
      const m = s * 8.55;
      F.extrude(outward([[-0.36, 12.9], [0.36, 12.9], [0.4, 12.2], [0, 11.5], [-0.4, 12.2]].map(([px, py]) => [m + px, py])), 0, 0.2, relief, { caps: 'f' });
      if (!lod) for (const [y, w] of [[13.2, 0.7], [11.05, 0.34], [10.55, 0.46], [10.1, 0.26]]) F.box(m, y, 0.08, w, 0.34, 0.16, relief, { skip: 'k', bottom: true });
      // Giebelfenster
      const f = s * SEITLICH;
      F.box(f, H1 + 0.55, 0.08, 1.95, 3.6, 0.16, hell, { skip: 'k', bottom: true });
      F.rect(f, H1 + 0.9, 0.17, 1.25, 2.75, glas);
      if (!lod) {
        F.box(f, H1 + 0.9, 0.18, 0.09, 2.75, 0.04, FARBE.licht, { skip: 'kb' });
        F.box(f, H1 + 2.7, 0.18, 1.25, 0.09, 0.04, FARBE.licht, { skip: 'k', bottom: true });
        F.box(f, H1 + 0.42, 0.14, 2.1, 0.16, 0.3, sims, { skip: 'k', bottom: true });
      }
      F.box(f, 10.8, 0.17, 2.35, 0.2, 0.36, sims, { skip: 'k', bottom: true });
      F.extrude([[f - 1.17, 11], [f + 1.17, 11], [f, 11.62]], 0, 0.3, hell, { caps: 'f' });
      if (!lod) { // zwei kleine Gestalten auf dem Giebel
        for (const q of [-1, 1]) F.frust(f + q * 0.26, 11.22, 0.24, 0.5, 0.3, 0.2, 0.2, 0.6, relief, { skip: 'kb' });
        F.box(f, 11.5, 0.24, 0.24, 0.62, 0.26, relief, { skip: 'k', bottom: true });
      }
      tafel(b, f, 12.45, 2, 0.75, s < 0 ? 'TRAGEDIE' : 'COMEDIE', 0);
      if (!lod) bossen(b, Math.min(s * (BM + 0.02), s * (BM + 0.62)), Math.max(s * (BM + 0.02), s * (BM + 0.62)), 7.2, 14, 0, 0.36);
    }
  });
  for (const x of [-9.35, -7.7, -2.52, 2.52, 7.7, 9.35]) {
    const z = -0.42;
    F.box(x, H1, z, 1.05, 0.42, 1.05, hell, { skip: 'b' });
    F.cyl(x, H1 + 0.42, z, 0.44, 0.38, 6.3, hell, { seg: lod ? 7 : 14, top: false });
    if (!lod) F.cyl(x, H1 + 0.42, z, 0.52, 0.5, 0.22, hell, { seg: 14 });
    F.frust(x, 13.37, z, 0.72, 0.72, 1.06, 1.06, 0.62, relief, { bottom: true });
    F.box(x, 13.99, z, 1.1, 0.22, 1.1, hell, { bottom: true });
  }
  for (const x of FENSTER) {
    F.box(x, H1, 0.05, 3.2, 0.12, 0.6, hell);
    baluster(b, x - 1.55, x + 1.55, H1 + 0.1, 0.14, 0.92, 0.34);
  }
}

/** Gebälk mit der Inschrift, Dachgesims, Brüstung und der Uhr zwischen zwei geflügelten Gestalten. */
function gebaelk(b) {
  const { F, lod } = b;
  const { hell, relief, sims } = FARBE;
  F.box(0, H2, ZW / 2 - 0.05, 2 * BM, H3 - H2 - 0.6, -ZW + 0.2, WAND, { bottom: true });
  F.box(0, H2 + 0.42, ZW / 2 - 0.02, 2 * BM + 0.12, 0.1, -ZW + 0.26, sims, { bottom: true });
  tafel(b, 0, H2 + 0.6, 6.4, 0.62, 'OPERA-COMEDIE', 0.05);
  const gesims = (x, w, z, t) => {
    F.box(x, H3 - 0.62, z, w, 0.2, t, sims, { bottom: true });
    F.box(x, H3 - 0.42, z, w + 0.55, 0.42, t + 0.55, hell, { bottom: true });
  };
  gesims(0, 2 * BM + 0.1, ZW / 2, -ZW + 0.3);
  gesims(0, 2 * B + 0.1, ZW - (T + ZW) / 2, T + ZW + 0.1);
  if (!lod) for (let i = 0; i < 40; i++) F.box(-BM + 0.25 + (i * (2 * BM - 0.5)) / 39, H3 - 0.62, 0.3, 0.22, 0.18, 0.2, relief, { skip: 'k', bottom: true });
  // Brüstung: in der Mitte Baluster, außen geschlossen mit Vasen auf den Ecken
  F.box(0, H3, ZW / 2 - 0.1, 2 * BM - 0.1, 0.45, 1, FARBE.sims, { skip: 'b' });
  for (const s of [-1, 1]) {
    baluster(b, Math.min(s * 2.9, s * 8.3), Math.max(s * 2.9, s * 8.3), H3 + 0.45, -0.35, 0.95);
    F.box(s * 9.2, H3 + 0.45, -0.35, 1.8, 0.95, 0.5, hell, { skip: 'b' });
    F.box(s * ((B + BM) / 2), H3, ZW - 0.12, B - BM + 0.06, 0.62, 0.5, FARBE.sims, { skip: 'b' });
    F.box(s * (B - 0.22), H3, -(T - ZW) / 2, 0.44, 0.6, T + ZW - 0.1, FARBE.sims, { skip: 'b' });
    zapfen(b, s * (B - 0.75), H3 + 0.6, ZW - 0.45, 1.75, 0.8);
    // Pfosten mit den Masken des Theaters
    F.box(s * 2.42, H3 + 0.45, -0.3, 0.9, 1.15, 0.66, hell, { skip: 'b' });
    F.ball(s * 2.42, H3 + 2, -0.2, 0.46, relief, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    if (!lod) {
      for (const q of [-0.16, 0.16]) F.box(s * 2.42 + q, H3 + 2.05, 0.2, 0.13, 0.1, 0.1, FARBE.dunkel, { skip: 'k', bottom: true });
      F.box(s * 2.42, H3 + 1.76, 0.18, 0.24, s < 0 ? 0.17 : 0.09, 0.1, FARBE.dunkel, { skip: 'k', bottom: true });
    }
  }
  uhr(b);
  if (!lod) for (const [k, farbe] of [P.signBlue, FASSADE.weiss, LACK.geranie].entries()) F.box(0.12 + k * 0.42, 10.35 - k * 0.1, 0.42, 0.42, 1, 0.03, farbe, { bottom: true }); // die Fahne am mittleren Fenster
  F.cyl(-0.12, H1 + 0.2, 0.42, 0.04, 0.035, 4.75, FARBE.licht, { seg: 5 });
}

/** Die Uhr im Schild mit der Mauerkrone, daneben zwei geflügelte Gestalten, darunter Girlanden (Antonin Injalbert). */
function uhr(b) {
  const { F, lod } = b;
  const { hell, relief, grau, fluegel } = FARBE;
  const y0 = H3 + 0.45;
  const y = y0 + 1.72;
  b.at(0, 0, -0.2, 0, () => {
    F.box(0, y0, -0.15, 3.9, 0.55, 0.6, relief, { skip: 'b' });
    F.extrude(outward([[-0.7, -1.3], [0.7, -1.3], [1, -0.72], [1.12, 0.1], [1, 0.86], [0.55, 1.32], [-0.55, 1.32], [-1, 0.86], [-1.12, 0.1], [-1, -0.72]].map(([px, py]) => [px, y + py])), -0.42, 0.12, hell);
    F.extrude(ngon(lod ? 8 : 16, 0.72).map(([px, pz]) => [px, y - 0.12 + pz]), 0.12, 0.18, FARBE.dunkel, { caps: 'f' });
    b.at(0, 0, 0.18, 0, () => clock(b, 0, y - 0.12, 0.6));
    if (!lod) for (const s of [-1, 1]) F.extrude(ngon(7, 0.2).map(([px, pz]) => [s * 0.82 + px, y + 0.68 + pz]), 0.12, 0.2, relief, { caps: 'f' });
    F.frust(0, y + 1.3, -0.12, 0.6, 0.42, 0.98, 0.6, 0.5, grau, { bottom: true }); // die Mauerkrone
    for (const x of lod ? [0] : [-0.36, 0, 0.36]) F.box(x, y + 1.8, -0.02, 0.22, x ? 0.16 : 0.36, 0.3, grau, { skip: 'b' });
    for (const s of [-1, 1]) {
      figur(b, s * 1.42, y0 + 0.5, 0.06, 2.05, grau);
      // ein Flügel weit nach außen, einer nach oben zur Krone
      const aussen = [[1.4, 1.62], [1.72, 1.42], [2.14, 1.5], [2.24, 1.92], [2.7, 2.36], [2.95, 2.96], [2.1, 3], [1.52, 2.6]];
      const innen = [[1.28, 1.7], [1.46, 2.1], [1.34, 2.68], [1, 3.16], [0.68, 3.2], [0.82, 2.66], [1, 2.1]];
      for (const form of [aussen, innen]) F.extrude(outward(form.map(([px, py]) => [s * px, y0 + py])), -0.26, -0.06, fluegel);
      if (lod) continue;
      for (const [x, yy, d] of [[0.5, 0.42, 0.24], [0.95, 0.3, 0.26], [1.45, 0.34, 0.24]]) F.extrude(ngon(7, d).map(([px, pz]) => [s * x + px, y0 + yy + pz]), 0.15, 0.3, fluegel, { caps: 'f' });
      F.rod([s * 1.55, y0 + 2.02, 0.2], [s * 2.35, y0 + (s < 0 ? 1.72 : 2.1), 0.5], 0.045, grau, { r1: s < 0 ? 0.13 : 0.05, seg: 5, caps: true }); // links die Trompete, rechts die Fackel
    }
  });
}

/** Aufbau über dem Zuschauerraum mit kleinen Giebeln, Zapfen und dem Dach aus Zink. */
function aufbau(b) {
  const { F, lod } = b;
  const { hell, sims, dach, falz, tief, relief } = FARBE;
  const [w, y1, zv, t] = [8.75, 20.35, -3.1, 11.4]; // halbe Breite, Traufe, Vorderkante, Tiefe
  const m = zv - t / 2;
  F.box(0, H3 - 0.1, m, 2 * w, y1 - H3 + 0.1, t, WAND, { skip: 'b' });
  F.box(0, y1 - 0.12, m, 2 * w + 0.5, 0.36, t + 0.5, sims, { bottom: true });
  // vorn und an den Seiten Fenstergruppen, vorn mit einem flachen Giebel darüber
  const gruppe = (x, giebel) => {
    for (const d of [-1.05, 0, 1.05]) F.rect(x + d, 18.15, 0.02, 0.68, 1.55, tief);
    if (!lod) for (const d of [-0.53, 0.53]) F.box(x + d, 18, 0.05, 0.24, 1.85, 0.1, hell, { skip: 'kb' });
    F.box(x, 17.95, 0.06, 3.2, 0.16, 0.14, hell, { skip: 'k', bottom: true });
    if (!giebel) return;
    F.extrude([[x - 2.2, y1 + 0.24], [x + 2.2, y1 + 0.24], [x, y1 + 1.36]], -1.6, 0.2, hell);
    if (!lod) F.extrude([[x - 1.4, y1 + 0.38], [x + 1.4, y1 + 0.38], [x, y1 + 1.08]], 0.2, 0.215, relief, FLACH);
  };
  b.at(0, 0, zv, 0, () => { for (const x of [-4.75, 4.75]) gruppe(x, true); });
  for (const s of [-1, 1]) b.at(s * w, 0, m, (s * Math.PI) / 2, () => { for (const x of [-3.3, 0, 3.3]) gruppe(x, false); });
  // Walmdach, oben flach
  const [y2, ww, tt] = [23.1, 4.7, t / 2 - 4.2];
  const [u, o] = [[[-w, zv], [w, zv], [w, zv - t], [-w, zv - t]], [[-ww, m + tt], [ww, m + tt], [ww, m - tt], [-ww, m - tt]]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    F.quad([u[i][0], y1 + 0.24, u[i][1]], [u[j][0], y1 + 0.24, u[j][1]], [o[j][0], y2, o[j][1]], [o[i][0], y2, o[i][1]], dach);
  }
  F.box(0, y2 - 0.06, m, 2 * ww + 0.2, 0.16, 2 * tt + 0.2, falz, { bottom: true });
  if (!lod) for (let i = 1; i < 14; i++) { // stehende Falze vorn
    const q = -1 + (2 * i) / 14;
    F.rod([q * w, y1 + 0.27, zv + 0.02], [q * ww, y2, m + tt + 0.03], 0.035, falz, { seg: 3 });
  }
  for (const s of [-1, 1]) {
    for (const [x, z] of [[8.6, zv - 0.1], [7.6, zv - 0.1], [6.3, zv - 0.1], [2.3, zv - 0.1]]) zapfen(b, s * x, y1 + 0.24, z, 1.05, 0.4);
    zapfen(b, s * ww, y2 + 0.08, m + tt, 1.15, 0.42);
  }
}

/** Seitenwand: Eckfeld aus Bossen, dahinter fünf Achsen, oben Bogenfenster zwischen Halbsäulen, unten Fenster zwischen Pfeilern. */
function seite(b, s) {
  const { F, lod } = b;
  const { hell, sims, glas, tief } = FARBE;
  const tiefe = T + ZW;
  const an = q => -s * (q - tiefe / 2) * -1; // q: Abstand von der vorderen Ecke
  F.box(0, 0, 0.06, tiefe, 1.05, 0.16, hell, { skip: 'kb' });
  F.box(0, H1 - 0.4, 0.05, tiefe + 0.1, 0.38, 0.4, sims, { skip: 'k', bottom: true });
  const [q0, feld] = [2.4, 2.5];
  const n = lod ? 5 : 9;
  for (let i = 0; i < 5; i++) {
    const x = an(q0 + (i + 0.5) * feld);
    F.box(x, 1.35, 0.05, 1.5, 3.95, 0.12, hell, { skip: 'k', bottom: true });
    F.rect(x, 1.6, 0.13, 1.12, 3.45, tief);
    F.extrude(arch(x, 1.72, H1 + 0.55, 5.5, n), 0, 0.12, hell, { caps: 'f' });
    F.extrude(arch(x, 1.3, H1 + 0.7, 5.14, n), 0.125, 0.142, glas, FLACH);
    if (!lod) for (const y of [H1 + 2.1, H1 + 3.5]) F.box(x, y, 0.14, 1.28, 0.09, 0.05, FARBE.licht, { skip: 'k', bottom: true });
  }
  for (let i = 0; i <= 5; i++) {
    const x = an(q0 + i * feld);
    bossen(b, x - 0.42, x + 0.42, 1.1, 5.85, 0);
    F.box(x, H1, 0.12, 0.62, 0.5, 0.3, hell, { skip: 'kb' });
    F.cyl(x, H1 + 0.5, 0.06, 0.25, 0.22, 6.2, hell, { seg: lod ? 5 : 8, top: false });
    F.box(x, H1 + 6.7, 0.12, 0.62, 0.4, 0.32, hell, { skip: 'k', bottom: true });
  }
  F.box(0, H2 - 0.42, 0.06, tiefe, 0.3, 0.16, hell, { skip: 'k', bottom: true });
  if (!lod) bossen(b, Math.min(an(0.05), an(1.9)), Math.max(an(0.05), an(1.9)), 1.1, 5.85, 0);
}

const VORN = -1.75;
export const operMontpellier = quader(bauwerk(29.6, 18.4, 24.4, b => {
  const { F, lod } = b;
  b.at(0, 0, VORN, 0, () => {
    // Baukörper
    F.box(0, 0, ZW - (T + ZW) / 2, 2 * B, H3 - 0.4, T + ZW, WAND, { skip: 'tb' });
    F.box(0, H3 - 0.05, ZW - (T + ZW) / 2, 2 * B - 0.2, 0.06, T + ZW - 0.2, FARBE.falz, { skip: 'b' });
    erdgeschoss(b);
    hauptgeschoss(b);
    gebaelk(b);
    aufbau(b);
    for (const s of [-1, 1]) {
      // Bossen an den Ecken laufen um die Kante herum
      for (let i = 0; i < (lod ? 8 : 9); i++) F.box(s * (B - 0.72), 7.1 + i * (lod ? 0.86 : 0.76), ZW - 0.72, 1.56, 0.4, 1.56, FARBE.bossen, { bottom: !lod });
      b.at(s * B, 0, ZW - (T + ZW) / 2, (s * Math.PI) / 2, () => seite(b, s));
    }
  });
}), WAND);
