// Görlitz, der Untermarkt, wie man ihn hinter dem Neptunbrunnen sieht: die bunte Zeile aus dem roten, dem weißen, dem grauen und dem
// gelben Haus, rechts die Alte Waage mit ihren dunklen Säulen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Häuser stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, grow, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { bruestung } from './ortsbild-graz.js';

const S = 0.97;
const FARBE = {
  rot: mix(LACK.lachs, FASSADE.signal, 0.42), hellgrau: mix(FASSADE.kiesel, FASSADE.weiss, 0.3), weiss: PUTZ.weiss[0], creme: mix(FASSADE.weiss, STEIN.kalk, 0.12), taupe: mix(FASSADE.muschel, FASSADE.zink, 0.5), gelb: mix(LACK.sonne, LACK.ocker, 0.35),
  ocker: mix(PUTZ.ocker[1], STEIN.gelbsand, 0.4), sims: mix(FASSADE.beton, FASSADE.kiesel, 0.35), putz: mix(FASSADE.kiesel, STEIN.bruch, 0.22), saeule: mix(FASSADE.stahl, STEIN.bruch, 0.12), gurt: mix(FASSADE.stahl, P.ink, 0.25),
  ziegel: mix(DECKE.dunkelrot, P.ink, 0.12), biber: mix(DECKE.braun, DECKE.dunkelrot, 0.3), graudach: mix(DECKE.braun, P.ink, 0.22), waage: mix(DECKE.braun, FASSADE.schiefer, 0.3), brand: mix(DECKE.dunkelrot, STEIN.bruch, 0.3), schiefer: mix(DECKE.schiefer, P.ink, 0.15), gaube: mix(HOLZ.dunkel, P.ink, 0.2),
  holz: mix(HOLZ.dunkel, P.ink, 0.35), rotholz: mix(LACK.weinrot, HOLZ.dunkel, 0.4), glas: mix(P.glassDark, FASSADE.anthrazit, 0.3), tief: mix(DUNKEL, STEIN.bruch, 0.12), eisen: mix(P.darkMetal, P.ink, 0.4), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss: wo jedes Haus beginnt und endet -----------------------------------------------------------------------------
const [X0, X1, X2, X3, X4] = [-23.4, -16, -8, 2.6, 9.8];
const [TIEF, VOR] = [11.8, 0.4]; // Tiefe der Häuser, Dachüberstand
const FIRST = -TIEF / 2;
// Die Alte Waage von oben, von links nach rechts: schräge Ecke, lange Vorderseite, rundum fünf weitere Seiten, hinten die Wand
const WAAGE = [[X4, 0], [11.4, 1.6], [20.8, 1.6], [23.4, -1.4], [23.4, -6.2], [21.3, -8.6], [18.4, -10.6], [X4, -10.6]];

/**
 * Fenster, unten bei y. o: { rahmen, rand (Breite der Leiste), holz (Farbe der Flügel), quer (Zahl der Querriegel) }.
 */
export function fenster(b, x, y, w, h, o) {
  const { F, G, lod } = b;
  const { rahmen, rand = 0.16, holz = FARBE.holz, quer = 1 } = o;
  if (rahmen) F.box(x, y - rand, 0.02, w + 2 * rand, h + 2 * rand, 0.06, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, 0.065, w, h, holz);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.07, 0.08, w * 0.4, h - 0.14, FARBE.glas, { licht });
  if (!lod) for (let i = 1; i <= quer; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.03, 0.095, w - 0.06, 0.06, holz);
}
/** Ein Haus der Zeile: Vorderwand, Rückwand, Seiten und das Dach mit dem First längs zum Platz. h: { x0, x1, traufe, first, wand, dach, walm, tief } */
export function haus(b, h, vorn) {
  const { F } = b;
  const r = (h.x1 - h.x0) / 2;
  const { traufe: t, first, wand, dach, tief = TIEF } = h;
  const zf = -tief / 2; // dort läuft der First
  const k = (first - t) / (VOR - zf);
  const y = z => t + (VOR - z) * k;
  const li = h.walm ? -r + h.walm : -r;
  const la = h.walm ? -r - VOR : -r;
  b.at((h.x0 + h.x1) / 2, 0, 0, 0, () => {
    F.rect(0, 0, 0, 2 * r, t - 0.2, wand);
    b.at(0, 0, -tief, Math.PI, () => F.rect(0, 0, 0, 2 * r, t, wand));
    b.dach(() => {
      F.quad([la, t, VOR], [r, t, VOR], [r, first, zf], [li, first, zf], dach);
      F.quad([r, t, -tief - VOR], [la, t, -tief - VOR], [li, first, zf], [r, first, zf], dach);
      if (h.walm) F.tri([la, t, -tief - VOR], [la, t, VOR], [li, first, zf], dach);
    });
    // die Seitenwände bis unter das Dach
    for (const s of [-1, 1]) {
      const p = (s < 0 && h.walm ? [[0, 0], [t, 0], [t, -tief], [0, -tief]] : [[0, 0], [y(0) - 0.03, 0], [first - 0.03, zf], [y(0) - 0.03, -tief], [0, -tief]]).map(([yy, z]) => [s * r, yy, z]);
      F.poly(s > 0 ? p.reverse() : p, wand);
    }
    // Traufe: das Gesims unter der Dachkante, davor die Rinne
    F.box((r + la) / 2, t - 0.42, (VOR - 0.04) / 2, r - la - 0.04, 0.4, VOR - 0.04, h.sims, { skip: 'k', bottom: true });
    F.box((r + la) / 2, t - 0.06, VOR + 0.04, r - la - 0.02, 0.13, 0.14, h.rinne, { bottom: true });
    if (h.walm) F.box(-r - VOR / 2 + 0.02, t - 0.42, -tief / 2, VOR - 0.04, 0.4, tief, h.sims, { skip: 'r', bottom: true });
    vorn(r, y);
  });
}
/** Dachgaube: Kasten mit Fenster und einem kleinen Giebel- oder Schleppdach; ihre Vorderwand steht bei z. */
export function gaube(b, x, y0, z, w, h, o) {
  const { F } = b;
  const { wand, dach, giebel } = o;
  const lang = h / 0.92 + 0.6;
  b.at(x, 0, z, 0, () => {
    F.box(0, y0 - 0.3, -lang / 2, w, h + 0.3, lang, wand, { skip: 'kbt' });
    fenster(b, 0, y0 + 0.24, w * 0.6, h - 0.44, { holz: o.holz ?? FARBE.holz });
    if (giebel) b.dach(() => F.extrude([[-w / 2 - 0.22, h - 0.1], [w / 2 + 0.22, h - 0.1], [w / 2 + 0.22, h + 0.06], [0, h + 0.06 + giebel], [-w / 2 - 0.22, h + 0.06]].map(([px, py]) => [px, y0 + py]), -lang - giebel, 0.18, dach));
    else b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.35, y0 + h - 0.12], [-0.35, y0 + h + 0.02], [lang + 0.9, y0 + h + 0.55], [lang + 0.9, y0 + h + 0.41]]), -w / 2 - 0.22, w / 2 + 0.22, dach));
  });
}

// ---- Das rote und das weiße Haus --------------------------------------------------------------------------------------------------
function rotesHaus(b) {
  const { F, G, lod } = b;
  const { rot, hellgrau, ziegel, glas, holz, sims } = FARBE;
  haus(b, { x0: X0, x1: X1, traufe: 14.8, first: 20.2, wand: rot, dach: ziegel, walm: 4.4, sims: hellgrau, rinne: LACK.weinrot }, r => {
    // helle Streifen an den Ecken und unter dem ersten Stock
    for (const s of [-1, 1]) F.box(s * (r - 0.27), 0, 0.02, 0.5, 14.4, 0.05, hellgrau, { skip: 'ktb' });
    F.box(0, 6, 0.025, 2 * r - 1.04, 0.28, 0.05, hellgrau, { skip: 'klr', bottom: true });
    // immer zwei Fenster in einem hellen Feld
    for (const [y, h] of [[12.6, 1.15], [10.1, 1.25], [7.25, 1.35], [4.2, 1.35]]) for (const x of [-1.45, 1.4]) {
      F.box(x, y - 0.24, 0.02, 2.55, h + 0.48, 0.06, hellgrau, { skip: 'k', bottom: true });
      for (const s of [-0.62, 0.62]) {
        fenster(b, x + s, y, 0.84, h, {});
        if (y < 8 && !lod) F.box(x + s, y - 0.02, 0.14, 0.8, 0.2, 0.18, holz, { skip: 'k', bottom: true }); // Blumenkästen
      }
    }
    // unten die Tür und das Schaufenster unter Bögen
    for (const [x, w] of [[-2.05, 1.25], [1.45, 2.4]]) {
      F.extrude(flachbogen(x, w + 0.6, 0, 3.35, w * 0.28, lod ? 4 : 8), 0, 0.07, hellgrau, { caps: 'f' });
      F.extrude(flachbogen(x, w, 0.02, 3, w * 0.26, lod ? 4 : 8), 0.07, 0.08, holz, FLACH);
      G.extrude(flachbogen(x, w - 0.3, x < 0 ? 1.1 : 0.5, x < 0 ? 1.75 : 2.35, w * 0.22, lod ? 4 : 8), 0.08, 0.095, glas, { ...FLACH, licht: true });
      if (!lod) F.rect(x, 0.05, 0.1, 0.09, 2.85, holz);
    }
    F.box(0, 14.32, 0.03, 2 * r, 0.1, 0.12, sims, { skip: 'k', bottom: true });
  });
}
function weissesHaus(b) {
  const { F, G, lod } = b;
  const { weiss, ocker, sims, biber, glas, holz, gaube: braun } = FARBE;
  haus(b, { x0: X1, x1: X2, traufe: 14.8, first: 20.15, wand: weiss, dach: biber, sims, rinne: LACK.weinrot }, (r, y) => {
    const o = { rahmen: ocker, rand: 0.17 };
    const orte = [-2.45, -1.05, 1.3, 2.75];
    for (const [i, x] of orte.entries()) {
      fenster(b, x, i < 2 ? 12.85 : 12.6, 0.8, 1.1, o);
      fenster(b, x, 10.2, 0.8, 1.3, o);
      fenster(b, x, 7.4, 0.84, 1.3, o);
      fenster(b, x, 4.3, 0.84, 1.3, o);
    }
    // Simse: oben kurze unter jedem Paar, darunter durchgehende
    F.box(-1.75, 12.54, 0.05, 2.7, 0.13, 0.14, sims, { skip: 'k', bottom: true });
    F.box(2.02, 12.29, 0.05, 2.75, 0.13, 0.14, sims, { skip: 'k', bottom: true });
    for (const [q, farbe] of [[9.9, sims], [7.1, sims], [4, ocker]]) F.box(0, q, 0.05, 2 * r - 0.1, 0.14, 0.14, farbe, { skip: 'k', bottom: true });
    // unten zwei ockerfarbene Felder: links der Bogen, rechts Fenster und Tür
    for (const [x, w] of [[-1.95, 2.9], [1.95, 3.6]]) F.box(x, 0, 0.02, w, 2.95, 0.06, ocker, { skip: 'kb' });
    F.extrude(flachbogen(-1.95, 2.1, 0, 2.5, 0.4, lod ? 4 : 8), 0.05, 0.065, holz, FLACH);
    G.extrude(flachbogen(-1.95, 1.8, 0.55, 1.8, 0.34, lod ? 4 : 8), 0.065, 0.08, glas, { ...FLACH, licht: true });
    F.rect(1.05, 0.5, 0.055, 1.1, 1.75, holz);
    G.rect(1.05, 0.6, 0.07, 0.9, 1.55, glas, { licht: true });
    F.rect(2.7, 0, 0.055, 1.45, 2.55, holz);
    if (!lod) { F.rect(2.7, 0.05, 0.07, 0.06, 2.4, FARBE.tief); F.rect(-1.95, 0.05, 0.09, 0.08, 2.3, holz); }
    // zwei Gauben aus dunklem Holz
    for (const x of [-1.9, 1.7]) gaube(b, x, y(-1.5) + 0.05, -1.5, 1.35, 1.35, { wand: braun, dach: braun });
  });
}

// ---- Das graue Haus mit dem Erker ---------------------------------------------------------------------------------------------------
function grauesHaus(b) {
  const { F, G, lod } = b;
  const { taupe, creme, hellgrau, schiefer, graudach, glas, holz, sims } = FARBE;
  haus(b, { x0: X2, x1: X3, traufe: 14.9, first: 20.5, wand: taupe, dach: graudach, sims: creme, rinne: sims }, (r, y) => {
    /** Zwei Fenster nebeneinander in weißen Rahmen, darüber ein Gesims, darunter die Bank. */
    const paar = (x, q, h) => {
      F.box(x, q - 0.06, 0.02, 2.2, h + 0.3, 0.06, creme, { skip: 'k', bottom: true });
      F.box(x, q + h + 0.24, 0.07, 2.46, 0.22, 0.2, creme, { skip: 'k', bottom: true });
      F.box(x, q - 0.2, 0.06, 2.36, 0.15, 0.16, creme, { skip: 'k', bottom: true });
      for (const s of [-0.57, 0.57]) fenster(b, x + s, q, 0.78, h, {});
    };
    for (const x of [-3.7, -0.35]) for (const [q, h] of [[12.3, 1.15], [9.95, 1.15], [7.4, 1.3], [4.5, 1.45]]) paar(x, q, h);
    for (const [q, h] of [[12.3, 1.15], [10, 1.1]]) paar(3.4, q, h);
    F.box(0, 13.98, 0.02, 2 * r - 0.1, 0.42, 0.04, hellgrau, { skip: 'k', bottom: true });
    // das Erdgeschoss: dunkle Öffnungen, dazwischen helle Pfeiler
    for (const [x, w, tuer] of [[-4.3, 1.2, 1], [-2.1, 2.2, 0], [0.35, 2, 0], [3.4, 2, 1]]) {
      F.box(x, 0, 0.02, w + 0.4, 3.05, 0.06, creme, { skip: 'kb' });
      F.rect(x, 0.02, 0.055, w, 2.8, holz);
      G.rect(x, tuer ? 1 : 0.5, 0.07, w - 0.25, tuer ? 1.65 : 2.15, glas, { licht: true });
      if (!lod) F.rect(x, 0.05, 0.085, 0.08, 2.7, holz);
    }
    // der Erker auf zwei Pfeilern: zwei Stockwerke mit kleinen Säulen, darauf der Balkon
    b.at(3.4, 0, 0, 0, () => {
      const [q, vor] = [1.66, 0.8];
      for (const s of [-1, 1]) {
        F.box(s * 1.42, 0, 0.36, 0.36, 3.2, 0.66, creme, { skip: 'kb' });
        F.box(s * 1.42, 3.02, 0.4, 0.5, 0.24, 0.76, creme, { skip: 'k', bottom: true });
      }
      F.box(0, 3.24, vor / 2, 2 * q, 6.2, vor, creme, { skip: 'k', bottom: true });
      for (const [y0, h, d] of [[3.2, 0.3, 0.16], [4.24, 0.16, 0.1], [6.14, 0.26, 0.14], [7.02, 0.14, 0.08], [9.06, 0.26, 0.14]]) F.box(0, y0, vor / 2 + d / 2, 2 * q + 2 * d, h, vor + d, creme, { skip: 'k', bottom: true });
      b.at(0, 0, vor, 0, () => {
        for (const [y0, h] of [[4.42, 1.6], [7.18, 1.75]]) {
          for (const s of [-1, 1]) fenster(b, s * 0.74, y0, 0.98, h, { quer: 1 });
          for (const s of [-1, 0, 1]) F.cyl(s * 1.46, y0 - 0.02, 0.05, 0.13, 0.11, h + 0.04, creme, { seg: lod ? 4 : 7 });
        }
        // Felder mit Ranken unter den Fenstern
        for (const s of [-1, 1]) { F.box(s * 0.74, 3.62, 0.02, 1.1, 0.46, 0.06, hellgrau, { skip: 'k', bottom: true }); F.box(s * 0.74, 6.5, 0.02, 1.05, 0.4, 0.06, hellgrau, { skip: 'k', bottom: true }); }
      });
      for (const s of [-1, 1]) b.at(s * q, 0, vor / 2, (s * Math.PI) / 2, () => { for (const [y0, h] of [[4.42, 1.6], [7.18, 1.75]]) fenster(b, 0, y0, 0.42, h, {}); });
      F.box(0, 9.34, 0.55, 3.7, 0.3, 1.1, creme, { skip: 'k', bottom: true });
      bruestung(b, -1.82, 1.82, 9.64, 0.96, 0.8, creme);
      for (const s of [-1, 1]) F.box(s * 1.72, 9.64, 0.42, 0.22, 0.78, 0.8, creme, { skip: 'kb' });
    });
    // drei Gauben mit Giebel
    for (const x of [-3.7, -0.35, 3.1]) gaube(b, x, y(-0.9) + 0.02, -0.9, 1.25, 1.45, { wand: schiefer, dach: schiefer, giebel: 0.5 });
  });
}

// ---- Das gelbe Haus -----------------------------------------------------------------------------------------------------------------
function gelbesHaus(b) {
  const { F, G, lod } = b;
  const { gelb, creme, weiss, graudach, sims, hellgrau, glas, rotholz, brand, gold, eisen } = FARBE;
  haus(b, { x0: X3, x1: X4, traufe: 15.7, first: 21, wand: gelb, dach: graudach, sims, rinne: sims }, (r, y) => {
    const orte = [-2.6, -0.95, 0.75, 2.4];
    const o = { rahmen: hellgrau, rand: 0.17, holz: rotholz };
    // die weißen Bänder zwischen den Fenstern: oben mit Kapitellen, am Rand in Quadern
    F.box(0, 14.75, 0.05, 2 * r - 0.06, 0.55, 0.2, sims, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.box(s * (r - 0.24), 4.15, 0.03, 0.46, 10.6, 0.08, creme, { skip: 'kb' });
    for (const x of [-1.78, -0.1, 1.58]) {
      F.box(x, 10.1, 0.03, 0.42, 4.2, 0.08, creme, { skip: 'k' });
      F.box(x, 7.3, 0.03, 0.3, 2.2, 0.08, creme, { skip: 'k' });
      F.box(x, 14, 0.05, 0.6, 0.62, 0.14, creme, { skip: 'k', bottom: true });
    }
    for (const [i, x] of orte.entries()) {
      const mitte = i % 3 > 0;
      fenster(b, x, 13.2, 0.95, 1.05, o);
      fenster(b, x, 10.7, 0.95, 1.4, { ...o, quer: 2 });
      fenster(b, x, 7.45, 0.98, 1.5, { ...o, holz: FARBE.holz });
      fenster(b, x, 4.45, 0.98, 1.5, { ...o, holz: FARBE.holz });
      // über den mittleren Fenstern kleine Giebel, über den äußeren weiße Felder; darunter halbe Bögen
      if (mitte) F.extrude([[x - 0.62, 12.4], [x + 0.62, 12.4], [x, 12.92]], 0, 0.12, sims, {});
      else F.box(x, 12.38, 0.02, 1, 0.5, 0.05, weiss, { skip: 'k', bottom: true });
      F.extrude(arch(x, 1.26, 9.14, 0.63, lod ? 4 : 8), 0, 0.05, gelb, { caps: 'f' });
      if (!mitte) {
        F.box(x, 6.72, 0.02, 1, 0.38, 0.05, weiss, { skip: 'k', bottom: true });
        F.extrude(arch(x, 1.1, 6.14, 0.5, lod ? 4 : 8), 0, 0.06, sims, { caps: 'f' });
        F.extrude(circle(0.2, lod ? 5 : 9).map(([px, py]) => [x + px, 6.33 + py]), 0.06, 0.075, weiss, FLACH);
      }
    }
    // das große Stuckwappen: zwei Figuren lehnen sich an ein goldenes Schild
    const oval = (a, c, n) => circle(1, n).map(([px, py]) => [-0.1 + px * a, 6.42 + py * c]);
    F.extrude(oval(0.92, 0.72, lod ? 7 : 12), 0, 0.14, creme, { caps: 'f' });
    F.extrude(oval(0.58, 0.42, lod ? 7 : 12), 0.14, 0.17, gold, { caps: 'f' });
    for (const s of [-1, 1]) {
      F.extrude(outward([[0.5, 6.3], [1.5, 5.95], [1.45, 6.3], [1.05, 6.62], [0.7, 7.1]].map(([px, py]) => [-0.1 + s * px, py])), 0, 0.12, creme, { caps: 'f' });
      if (lod) continue;
      F.ball(-0.1 + s * 0.98, 6.86, 0.16, 0.27, creme, { ws: 7, hs: 5, sy: 1.35 });
      F.ball(-0.1 + s * 0.84, 7.32, 0.2, 0.17, creme, { ws: 6, hs: 4 });
      F.rod([-0.1 + s * 1.05, 6.62, 0.2], [-0.1 + s * 1.62, 6.2, 0.16], 0.13, creme, { seg: 5, caps: true });
      F.rod([-0.1 + s * 0.86, 7.02, 0.24], [-0.1 + s * 0.5, 6.95, 0.2], 0.08, creme, { seg: 4, caps: true });
    }
    // der geschwungene Balkon mit dem eisernen Geländer
    const teile = lod ? 4 : 8;
    const bogen = Array.from({ length: teile + 1 }, (_, i) => { const t = (i / teile) * 2 - 1; return [t * 3.35, 0.62 + 0.5 * Math.cos((t * Math.PI) / 2)]; });
    const platte = [[-3.35, 0], ...bogen, [3.35, 0]];
    loft(F, [[platte, 9.8], [platte, 10.08]], hellgrau, { bottom: true });
    for (const x of [-3, -1.72, -0.1, 1.52, 3]) F.frust(x, 9.3, 0.24, 0.24, 0.2, 0.34, 0.5, 0.52, hellgrau, { skip: 'k', bottom: true });
    const rand = [[-3.3, 0.05], ...bogen.map(([x, z]) => [x * 0.985, z - 0.06]), [3.3, 0.05]];
    for (const [i, [x, z]] of rand.slice(0, -1).entries()) {
      const [xe, ze] = rand[i + 1];
      for (const h of lod ? [10.95] : [10.2, 10.98]) F.rod([x, h, z], [xe, h, ze], lod ? 0.05 : 0.035, eisen, { seg: 4 });
      if (lod) continue;
      const m = Math.max(2, Math.round(Math.hypot(xe - x, ze - z) / 0.27));
      for (let j = 0; j < m; j++) F.box(x + ((xe - x) * j) / m, 10.08, z + ((ze - z) * j) / m, 0.035, 0.9, 0.035, eisen, { skip: 'tb' });
    }
    // unten zwei Tore unter Bögen, dazwischen das ovale Schild; Rillen im Putz
    F.box(0, 4.02, 0.05, 2 * r - 0.04, 0.16, 0.16, sims, { skip: 'k', bottom: true });
    for (const x of [-1.8, 1.8]) {
      F.extrude(flachbogen(x, 2.65, 0, 3.3, 0.55, lod ? 4 : 8), 0, 0.08, hellgrau, { caps: 'f' });
      F.extrude(flachbogen(x, 2.15, 0.02, 3, 0.45, lod ? 4 : 8), 0.08, 0.09, rotholz, FLACH);
      for (const s of [-1, 1]) G.rect(x + s * 0.5, 0.75, 0.105, 0.72, 1.75, glas, { licht: true });
    }
    F.extrude(circle(1, lod ? 7 : 12).map(([px, py]) => [px * 0.72, 3.5 + py * 0.42]), 0, 0.06, creme, { caps: 'f' });
    F.extrude(circle(1, lod ? 6 : 10).map(([px, py]) => [px * 0.46, 3.5 + py * 0.2]), 0.06, 0.075, gold, FLACH);
    if (!lod) for (const q of [1.6, 2.2, 2.8]) for (const [x, w] of [[-3.36, 0.42], [0, 0.88], [3.36, 0.42]]) F.rect(x, q, 0.012, w, 0.05, FARBE.ocker);
    // der Giebel über dem Gesims mit zwei Fenstern, darauf die Vase
    b.at(-0.35, 0, 0.1, 0, () => {
      const [g, y0, y1] = [2, 15.6, 18];
      F.box(0, y0, -2.2, 2 * g, y1 - y0, 4.4, gelb, { skip: 'tbk' });
      for (const s of [-1, 1]) fenster(b, s * 0.85, 16.1, 0.8, 1.15, { rahmen: hellgrau, rand: 0.18, holz: rotholz });
      F.extrude([[-g - 0.1, y1], [g + 0.1, y1], [0, y1 + 1.35]], -0.3, 0, gelb, { caps: 'f' });
      const kante = [[g + 0.42, y1 - 0.12], [g + 0.42, y1 + 0.06], [g * 0.5, y1 + 0.78], [0, y1 + 1.62]];
      const innen = [[g + 0.1, y1 - 0.12], [g * 0.46, y1 + 0.5], [0, y1 + 1.3]];
      const li = l => l.map(([px, py]) => [-px, py]);
      F.extrude(outward([...kante, ...li(kante).reverse().slice(1), ...li(innen), ...innen.slice(0, -1).reverse()]), -0.1, 0.28, sims);
      F.box(0, y1 - 0.14, 0.1, 2 * g + 0.5, 0.16, 0.3, sims, { skip: 'k', bottom: true });
      b.dach(() => F.extrude([[-g - 0.3, y1], [g + 0.3, y1], [0, y1 + 1.5]], -5.6, -0.12, graudach, { caps: '' }));
      F.extrude(circle(0.24, lod ? 6 : 10).map(([px, py]) => [px, y1 + 0.55 + py]), 0, 0.05, weiss, { caps: 'f' });
      F.cyl(0, y1 + 1.5, 0.08, 0.16, 0.12, 0.3, hellgrau, { seg: 6 });
      F.ball(0, y1 + 2.05, 0.08, 0.3, FARBE.schiefer, { ws: lod ? 5 : 8, hs: lod ? 4 : 6 });
    });
    // die Brandmauern aus Ziegeln ragen links und rechts über das Dach
    for (const s of [-1, 1]) b.at(s * (r - 0.02), 0, 0, Math.PI / 2, () => {
      const p = z => [[-z, y(z) - 0.3], [-z, y(z) + 0.42]];
      F.extrude(outward([p(0.1)[0], p(0.1)[1], [-FIRST, y(FIRST) + 0.5], [TIEF, y(0) + 0.42], [TIEF, y(0) - 0.3], [-FIRST, y(FIRST) - 0.3]]), -0.2, 0.2, brand);
    });
  });
}

// ---- Die Alte Waage -----------------------------------------------------------------------------------------------------------------
/** Säule vor der Wand: hoher Sockel, dunkler Schaft, Kapitell, darauf der Kämpfer unter dem Bogen. */
function saeule(b, x, z) {
  const { F, lod } = b;
  const { saeule: farbe } = FARBE;
  const seg = lod ? 5 : 9;
  F.box(x, 0, z, 0.52, 0.75, 0.46, farbe, { skip: 'kb' });
  F.cyl(x, 0.75, z, 0.2, 0.17, 3.35, farbe, { seg });
  if (!lod) F.cyl(x, 4.02, z, 0.26, 0.26, 0.1, farbe, { seg, bottom: true });
  F.frust(x, 4.1, z, 0.36, 0.34, 0.6, 0.5, 0.42, farbe, { skip: 'k', bottom: true });
  F.box(x, 4.5, z, 0.56, 0.24, 0.5, farbe, { skip: 'k', bottom: true });
}
const spitzbogen = (b, x, w, h) => {
  const { F, lod } = b;
  const n = lod ? 4 : 10;
  F.extrude(arch(x, w, 0, h, n, true), -0.4, -0.18, FARBE.gurt, { caps: 'f', holes: [arch(x, w - 0.5, 0.001, h - 0.28, n, true)] });
};
/** Fenster der Waage: dunkles, breites Gewände bis unter den Gurt, rotbraune Flügel mit hellen Scheiben. */
const waagfenster = (b, x, y, h, w = 0.95) => fenster(b, x, y, w, h, { rahmen: FARBE.saeule, rand: 0.24, holz: FARBE.rotholz, quer: 2 });

function waage(b) {
  const { F, G, lod } = b;
  const { putz, gurt, creme, waage: dach, glas, rotholz, weiss, tief, saeule: dunkel } = FARBE;
  const [BOGEN, TR, FI] = [5.45, 16.5, 21.9];
  const unten = grow(WAAGE, -0.4);
  loft(F, [[unten, 0], [unten, BOGEN]], putz, { top: false });
  loft(F, [[WAAGE, BOGEN], [WAAGE, TR - 0.7]], putz, { bottom: true, top: false });
  // die dunklen Gurte laufen um das ganze Haus, oben das helle Gesims
  const ring = (y, h, d, farbe) => { const p = grow(WAAGE, d); loft(F, [[p, y], [p, y + h]], farbe, { bottom: true }); };
  for (const [y, h, d] of [[BOGEN - 0.04, 0.3, 0.16], [6.55, 0.15, 0.1], [8.72, 0.18, 0.12], [10.36, 0.15, 0.1], [12.36, 0.17, 0.12], [13.36, 0.17, 0.1]]) ring(y, h, d, gurt);
  ring(TR - 0.72, 0.34, 0.14, creme);
  ring(TR - 0.4, 0.36, 0.34, creme);
  /** Eine Seite: i von WAAGE[i] nach WAAGE[i + 1], x von links nach rechts um ihre Mitte. */
  const seite = (i, fn) => {
    const [[xa, za], [xe, ze]] = [WAAGE[i], WAAGE[i + 1]];
    const w = Math.hypot(xe - xa, ze - za);
    b.at((xa + xe) / 2, 0, (za + ze) / 2, Math.atan2(-(ze - za), xe - xa), () => fn(w));
  };
  const reihen = [[14.1, 1.15], [10.72, 1.45], [6.9, 1.6]];
  /** Bögen von Säule zu Säule: orte = ihre Mitten, dazwischen flache Bögen; ohne: dort trägt nur ein Kragstein. */
  const lauben = (w, orte, ohne = []) => {
    const n = lod ? 2 : 5;
    const rand = [-w / 2, ...orte.filter(x => Math.abs(x) < w / 2 - 0.3), w / 2];
    const p = [];
    for (let k = rand.length - 1; k > 0; k--) {
      const [re, li] = [rand[k] - 0.2, rand[k - 1] + 0.2];
      p.push([rand[k], 4.72], [re, 4.72]);
      for (let j = 1; j < n; j++) { const t = j / n; p.push([re + (li - re) * t, 4.72 + 0.46 * Math.sin(Math.PI * t) ** 0.6]); }
      p.push([li, 4.72], [rand[k - 1], 4.72]);
    }
    F.extrude(outward([[-w / 2, BOGEN], [w / 2, BOGEN], ...p]), -0.42, 0, putz, { caps: 'f', bottom: true });
    for (const x of orte) saeule(b, x, -0.16);
    for (const x of ohne) F.frust(x, 4.2, -0.16, 0.24, 0.2, 0.56, 0.46, 0.52, dunkel, { skip: 'k', bottom: true });
  };

  seite(0, w => { for (const [y, h] of reihen) waagfenster(b, 0.1, y, h); lauben(w, [-0.55, w / 2 - 0.1]); });
  // die lange Seite zum Platz: drei einzelne Fenster und ein Paar
  seite(1, w => {
    for (const [y, h] of reihen) for (const x of [-3.9, -2.05, -0.4, 1.85, 3.2]) waagfenster(b, x, y, h);
    lauben(w, [-w / 2 + 0.15, -2.75, -1.15, 1.95, 3.1, w / 2 - 0.3], [0.45]);
    b.at(0, 0, -0.4, 0, () => {
      F.box(-3.6, 0, 0.04, 1.3, 2.5, 0.1, gurt, { skip: 'kb' });
      F.extrude(arch(-3.6, 1.3, 2.5, 0.65, lod ? 4 : 8), 0, 0.09, gurt, { caps: 'f' });
      F.extrude(arch(-3.6, 0.88, 0.12, 2.75, lod ? 4 : 8), 0.09, 0.11, rotholz, FLACH);
      F.extrude(arch(-1.95, 1.24, 1.15, 1.65, lod ? 4 : 8), 0, 0.08, gurt, { caps: 'f' });
      F.extrude(arch(-1.95, 0.98, 1.27, 1.4, lod ? 4 : 8), 0.08, 0.1, tief, FLACH);
      for (const x of [-3.6, -1.95]) fenster(b, x, 3.5, 0.58, 0.78, { rahmen: gurt, rand: 0.17, holz: rotholz });
      F.rect(0.4, 1.05, 0.03, 1.4, 2.25, rotholz);
      for (const s of [-1, 1]) G.rect(0.4 + s * 0.34, 1.15, 0.045, 0.56, 2.05, glas, { licht: b.brennt(0, 1) });
      if (!lod) for (const q of [1.8, 2.5]) F.rect(0.4, q, 0.06, 1.34, 0.06, rotholz);
    });
    spitzbogen(b, 0.4, 2.75, 3.85);
  });
  // rechts die schräge Seite mit dem breiten Fenster hinter der Säule
  seite(2, w => {
    for (const [y, h] of reihen) for (const x of [-0.95, 0.95]) waagfenster(b, x, y, h);
    lauben(w, [-w / 2 + 0.12, 0, w / 2 - 0.12]);
    for (const s of [-1, 1]) b.at(s * 0.5, 0, -0.4, 0, () => fenster(b, 0, 1.35, 0.64, 2.2, { rahmen: gurt, rand: 0.17, holz: rotholz, quer: 2 }));
  });
  seite(3, w => {
    for (const [y, h] of reihen) for (const x of [-1.55, 0, 1.55]) waagfenster(b, x, y, h);
    lauben(w, [-1.25, w / 2 - 0.12], [0.35]);
    b.at(0, 0, -0.4, 0, () => { F.rect(0.45, 0.9, 0.03, 1, 1.9, rotholz); G.rect(0.45, 1, 0.045, 0.8, 1.7, glas, { licht: true }); });
    spitzbogen(b, 0.45, 1.75, 3.5);
  });
  seite(4, w => { for (const [y, h] of reihen) waagfenster(b, 0, y, h); lauben(w, [0, w / 2 - 0.12]); });
  seite(5, w => { for (const [y, h] of reihen) waagfenster(b, 0.1, y, h); lauben(w, [0, w / 2 - 0.3]); });

  // das Dach: über der Traufe flacher, dann steil zum kurzen First mit den beiden weißen Schornsteinen
  const first = WAAGE.map(([x]) => [Math.min(18.2, Math.max(13.4, x)), -4.6]);
  const kante = grow(WAAGE, 0.5);
  const zwischen = kante.map(([x, z], i) => [x + (first[i][0] - x) * 0.16, z + (first[i][1] - z) * 0.16]);
  b.dach(() => loft(F, [[kante, TR], [zwischen, TR + 0.62], [first, FI]], dach, { bottom: true }));
  for (const x of [13.7, 17.9]) { F.box(x, FI - 0.7, -4.6, 0.75, 1.5, 0.65, weiss, { skip: 'b' }); F.box(x, FI + 0.8, -4.6, 0.95, 0.16, 0.85, weiss, { bottom: true }); }
  // die Fledermausgauben: das Dach wölbt sich über einem weißen Auge mit einem kleinen Fenster
  for (const [i, x, y0, breit] of [[1, -2.4, TR + 0.85, 3.4], [1, 1.9, TR + 0.85, 3.4], [1, -0.3, TR + 2.25, 2.9], [3, 0, TR + 0.95, 3]]) seite(i, () => {
    const k = (FI - TR - 0.62) / (i === 1 ? 5.63 : 4.4); // Steigung des Dachs über dieser Seite
    const zd = (i === 1 ? -0.5 : -0.25) - (y0 - TR - 0.62) / k;
    const n = lod ? 6 : 12;
    const welle = (q, h, unter) => Array.from({ length: n + 1 }, (_, j) => { const t = (j / n) * 2 - 1; return [x - t * q, y0 - unter + h * (0.5 + 0.5 * Math.cos(Math.PI * t))]; });
    const auge = (q, h) => outward([...welle(q, h, 0).slice(1, -1), [x - q, y0], [x + q, y0]]);
    b.dach(() => F.extrude([...welle(breit / 2 + 0.12, 1.02, 0.02), ...welle(breit / 2 + 0.12, 1.02, 0.16).reverse()], zd - 1.1 / k - 0.2, zd + 0.22, dach));
    F.extrude(auge(breit / 2 - 0.1, 0.86), zd, zd + 0.05, creme, FLACH);
    b.at(0, 0, zd + 0.05, 0, () => fenster(b, x, y0 + 0.08, 0.72, 0.6, { holz: rotholz, quer: 0 }));
  });
}

export const untermarktGoerlitz = bauwerk(46.6, 14.8, 22.8, b => b.xf([0, 0, -1.2], [0, 0, 0], S, () => {
  rotesHaus(b);
  weissesHaus(b);
  grauesHaus(b);
  gelbesHaus(b);
  waage(b);
}));
