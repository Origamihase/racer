// Soest: der Turm von St. Patrokli von Westen, davor die breite Vorhalle mit ihren offenen Bögen, und links ein doppelgiebeliges
// Fachwerkhaus vom Markt.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt nach Westen zum Platz, +x nach Süden.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { DUNKEL, loch } from './ortsbild-grossstadt.js';
import { fenster } from './ortsbild-goerlitz.js';
import { brett, pfosten, riegel, strebe } from './ortsbild-fritzlar.js';
import { leiste } from './ortsbild-landsberg.js';

const S = 0.5;
const GRUEN = mix(mix(STEIN.grauwacke, LACK.salbei, 0.72), STEIN.gelbsand, 0.24);
const BRAUN = mix(STEIN.sandstein, STEIN.bruch, 0.55);
const FARBE = {
  gruen: GRUEN, turm: mix(GRUEN, BRAUN, 0.18), oben: mix(GRUEN, BRAUN, 0.42), hell: mix(GRUEN, FASSADE.frost, 0.42), sims: mix(BRAUN, DUNKEL, 0.12), blind: mix(STEIN.hellsand, STEIN.bruch, 0.6), schatten: mix(GRUEN, DUNKEL, 0.42),
  saeule: mix(FASSADE.weiss, STEIN.hellsand, 0.25), stab: mix(STEIN.hellsand, FASSADE.weiss, 0.35), speiche: mix(GRUEN, DUNKEL, 0.38), innen: mix(mix(FASSADE.creme, STEIN.kalk, 0.3), DUNKEL, 0.4), wand: mix(GRUEN, DUNKEL, 0.55), boden: mix(STEIN.grauwacke, STEIN.schiefer, 0.6), tief: mix(DUNKEL, STEIN.bruch, 0.1), glas: mix(P.glassDark, P.ink, 0.6),
  blei: mix(mix(DECKE.blech, P.marine, 0.12), FASSADE.frost, 0.2), naht: mix(DECKE.zinn, DECKE.blech, 0.3), dach: mix(DECKE.schindel, DECKE.schiefer, 0.7), gold: mix(LACK.sonne, P.gold, 0.5), kupfer: DECKE.kupfer, tuer: mix(LACK.weinrot, LACK.geranie, 0.3), feld: mix(LACK.kornblume, LACK.graphit, 0.6),
  weiss: PUTZ.weiss[0], balken: mix(HOLZ.schwarz, P.ink, 0.45), rot: mix(LACK.geranie, LACK.weinrot, 0.4), knagge: mix(LACK.weinrot, FASSADE.rosenstein, 0.35), ziegel: mix(DECKE.hellrot, DECKE.rot, 0.4), rahmen: mix(LACK.tanne, P.ink, 0.45), holz: FASSADE.weiss, laden: mix(P.glassDark, P.ink, 0.35), putz: mix(FASSADE.weiss, FASSADE.kiesel, 0.4),
};
const FLACH = { caps: 'f', sides: false };

/** Fläche aus beliebigen Punkten, die Vorderseite zeigt in die Richtung n. */
function flaeche(F, pts, farbe, n) {
  const [a, b, c] = pts;
  const [u, v] = [b.map((q, i) => q - a[i]), c.map((q, i) => q - a[i])];
  const k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  F.poly(k[0] * n[0] + k[1] * n[1] + k[2] * n[2] > 0 ? pts : [...pts].reverse(), farbe);
}
/** Halber Ring um (x, y) mit den Halbmessern r1 (außen) und r2 (innen). */
function halbring(x, y, r1, r2, n) {
  const lauf = r => Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos((i / n) * Math.PI), y + r * Math.sin((i / n) * Math.PI)]);
  return [...lauf(r1), ...lauf(r2).reverse()];
}
/** Wand von x0 bis x1, h hoch, unten offen, wo ein Rundbogen steht. boegen: [Mitte, Breite, Scheitelhöhe], von links nach rechts. */
function bogenwand(x0, x1, h, boegen, n) {
  const p = [[x0, 0]];
  for (const [x, w, hoch] of boegen) {
    const [links, rechts, ...bogen] = arch(x, w, 0, hoch, n);
    p.push(links, ...bogen.reverse(), rechts);
  }
  return [...p, [x1, 0], [x1, h], [x0, h]];
}
/** Goldkugel auf einer kleinen Stange. */
function kugel(b, x, y, z, h, r) {
  b.F.rod([x, y, z], [x, y + h, z], b.lod ? 0.12 : 0.09, FARBE.kupfer, { seg: 3 });
  b.F.ball(x, y + h + r * 0.7, z, r, FARBE.gold, b.lod ? { ws: 5, hs: 3 } : { ws: 7, hs: 5 });
}

// ---- St. Patrokli: Mitte der Westwand im Fußpunkt ------------------------------------------------------------------------------------
const [HB, TRAUFE, TIEF, DICK] = [13.35, 13.8, 23.2, 0.9]; // Vorhalle: halbe Breite, Traufe, Tiefe, Mauer
const [HT, TZ, FUSS, GURT, KRANZ, GIEBEL, SPITZE] = [7.8, -13.4, 18.2, 29.4, 35.4, 47.6, 75.8]; // Turm: halbe Breite, Mitte, Höhen
const BOEGEN = [[-9.55, 4.3, 5.2], [-4, 2.6, 4.7], [0, 2.6, 4.7], [4, 2.6, 4.7], [9.55, 4.3, 5.2]];

/** Die Westwand: fünf offene Bögen, darüber die drei großen Fenster über ihrer Brüstung aus weißen Säulchen. */
function westwand(b) {
  const { F, lod } = b;
  const { gruen, hell, schatten, saeule, sims, glas, tief } = FARBE;
  const n = lod ? 5 : 10;
  const oeffnung = [-4, 0, 4].map(x => arch(x, 2.7, 7.2, 3.6, n));
  F.extrude(bogenwand(-HB, HB, TRAUFE - 0.1, BOEGEN, n), -DICK, 0, gruen, { holes: oeffnung });
  for (const [x, w, h] of BOEGEN) if (!lod || w > 3) F.extrude(halbring(x, h - w / 2, w / 2 + 0.5, w / 2, n), 0.02, 0.06, hell, FLACH);
  // Kämpfer und Sockel an den Pfeilern
  const kante = [-HB, ...BOEGEN.flatMap(([x, w]) => [x - w / 2, x + w / 2]), HB];
  for (let i = 0; i < kante.length; i += 2) {
    const [m, w] = [(kante[i] + kante[i + 1]) / 2, kante[i + 1] - kante[i]];
    leiste(b, m, 0, w + 0.1, 0.5, 0.16, hell);
    if (!lod) leiste(b, m, 3.2, w + 0.04, 0.2, 0.12, hell);
  }
  for (const x of [-4, 0, 4]) {
    // zwei Lichter unter einem großen Bogen, dazwischen die Säule
    F.rect(x, 7.1, -DICK + 0.24, 2.9, 3.8, hell);
    b.at(0, 0, -DICK + 0.24, 0, () => { for (const s of [-1, 1]) loch(b, x + s * 0.66, 7.2, 0.95, 2.65, false, glas); });
    F.box(x, 7.2, -0.35, 0.3, 1.95, 0.3, hell, { skip: 'tb' });
    if (!lod) for (const s of [-1, 0, 1]) F.box(x + s * 1.24, 9.1, -0.35, s ? 0.22 : 0.5, 0.28, 0.46, hell, { bottom: true });
    if (!lod) for (const s of [-1, 1]) F.box(x + s * 1.24, 7.2, -0.3, 0.2, 1.95, 0.26, hell, { skip: 'tb' });
    F.extrude(halbring(x, 9.45, 1.8, 1.35, n), 0.02, 0.06, hell, FLACH);
    if (!lod) for (const s of [-1, 1]) leiste(b, x + s * 1.6, 7.3, 0.22, 2.15, 0.1, hell);
    // die Brüstung: je zwei Gruppen aus drei kleinen Bögen mit weißen Säulchen
    for (const s of [-1, 1]) {
      if (lod) { F.rect(x + s * 0.74, 5.8, 0.03, 1.24, 1.15, schatten); F.rect(x + s * 0.74, 5.8, 0.05, 0.5, 1.05, saeule); continue; }
      for (const t of [-1, 0, 1]) F.extrude(arch(x + s * 0.74 + t * 0.42, 0.36, 5.8, 1.2, 5), 0.02, 0.03, schatten, FLACH);
      for (const t of [-0.5, 0.5]) { F.box(x + s * 0.74 + t * 0.42, 5.8, 0.08, 0.13, 0.85, 0.12, saeule, { skip: 'kb' }); F.box(x + s * 0.74 + t * 0.42, 6.65, 0.08, 0.2, 0.14, 0.15, saeule, { skip: 'k', bottom: true }); }
    }
  }
  leiste(b, 0, 5.56, 11.8, 0.2, 0.2, sims);
  leiste(b, 0, 7, 11.8, 0.18, 0.2, sims);
  // die beiden kleinen Vierpassfenster
  for (const x of [-9.7, 9.7]) for (const [p, q] of lod ? [[0, 0]] : [[0.27, 0], [-0.27, 0], [0, 0.27], [0, -0.27]]) F.extrude(circle(lod ? 0.55 : 0.33, 8).map(([u, v]) => [u + x + p, v + 11.9 + q]), 0.02, 0.04 + 0.01 * Math.abs(q), tief, FLACH);
}
/** Eine Längswand der Vorhalle, s: -1 Norden, 1 Süden. Vorn der offene Bogen, dahinter die Fenster. */
function laengswand(b, s) {
  const { F, lod } = b;
  const { gruen, hell, glas } = FARBE;
  const n = lod ? 5 : 10;
  b.at(s * HB, 0, 0, (s * Math.PI) / 2, () => {
    // in dieser Ansicht läuft x von der Westecke (0) nach hinten: im Süden nach rechts, im Norden nach links
    const u = z => s * z;
    const form = outward(bogenwand(...(s > 0 ? [DICK - 0.05, TIEF] : [-TIEF, -DICK + 0.05]), TRAUFE - 0.1, [[u(3), 3, 4.8]], n));
    F.extrude(form, -DICK, 0, gruen);
    F.extrude(halbring(u(3), 3.3, 1.95, 1.5, n), 0.02, 0.06, hell, FLACH);
    leiste(b, u((4.5 + TIEF) / 2), 0, TIEF - 4.5, 0.5, 0.16, hell);
    const luke = (z, y, w, h) => { F.extrude(arch(u(z), w + 0.5, y - 0.1, h + 0.35, n), 0.01, 0.03, hell, FLACH); F.extrude(arch(u(z), w, y, h, n), 0.03, 0.05, glas, FLACH); };
    if (s < 0) {
      for (const z of [5.2, 10.2, 15.2, 20.2]) luke(z, 9.4, 1.1, 2.6);
      luke(7, 5.4, 1, 2.6);
      for (const z of [11, 15.6, 20.2]) luke(z, 2.2, 0.9, 2.3);
    } else for (const [z, w] of [[7.2, 0.7], [10.6, 1.1], [15.4, 1.1], [20, 1.1]]) luke(z, 1.9, w, 2.7);
  });
}
/** Hinter den Bögen: die Halle mit heller Decke, hinten das Portal mit seiner roten Tür voller blauer Felder. */
function halle(b) {
  const { F, lod } = b;
  const { wand, innen, boden, hell, tuer, feld, schatten } = FARBE;
  const z = -5.4;
  F.rect(0, 0, z, 2 * HB - 1.6, 5.7, wand);
  F.box(0, -0.1, (z - 0.04) / 2, 2 * HB - 0.06, 0.28, -z - 0.04, boden, { skip: 'b' });
  F.quad([-HB + 0.6, 5.6, z], [HB - 0.6, 5.6, z], [HB - 0.6, 5.6, -0.6], [-HB + 0.6, 5.6, -0.6], innen);
  b.at(0, 0, z, 0, () => {
    F.extrude(arch(0, 3.7, 0, 4.9, lod ? 5 : 10), 0.02, 0.05, hell, FLACH);
    F.extrude(arch(0, 2.9, 0, 4.4, lod ? 5 : 10), 0.05, 0.08, schatten, FLACH);
    F.rect(0, 0, 0.1, 2.5, 3.2, tuer);
    if (!lod) for (const x of [-0.93, -0.33, 0.33, 0.93]) for (let i = 0; i < 6; i++) F.rect(x, 0.14 + i * 0.51, 0.12, 0.4, 0.38, feld);
  });
}
/** Das dunkle Dach der Vorhalle, das auf drei Seiten zum Turm ansteigt, dahinter das Kirchenschiff mit seinen Seitenschiffen. */
function daecher(b) {
  const { F, lod } = b;
  const { sims, dach, gruen, glas, hell } = FARBE;
  F.box(0, TRAUFE - 0.35, (0.45 - TIEF) / 2, 2 * HB + 0.9, 0.35, TIEF + 0.45, sims, { bottom: true, skip: 't' });
  const [u, v] = [HB + 0.45, HT - 0.1];
  const [zv, zh, zt] = [0.45, -TIEF, TZ + HT - 0.1];
  b.dach(() => {
    F.quad([-u, TRAUFE, zv], [u, TRAUFE, zv], [v, FUSS, zt], [-v, FUSS, zt], dach);
    F.quad([u, TRAUFE, zv], [u, TRAUFE, zh], [v, FUSS, zh], [v, FUSS, zt], dach);
    F.quad([-u, TRAUFE, zh], [-u, TRAUFE, zv], [-v, FUSS, zt], [-v, FUSS, zh], dach);
  });
  // hinten schließt eine Wand den Bau
  flaeche(F, [[-HB, 0, -TIEF], [HB, 0, -TIEF], [HB, TRAUFE - 0.05, -TIEF], [v, FUSS - 0.05, -TIEF], [-v, FUSS - 0.05, -TIEF], [-HB, TRAUFE - 0.05, -TIEF]], gruen, [0, 0, -1]);
  const [SH, LANG, HOCH, FIRST] = [6.9, 34.8, 16.6, 22.8];
  b.at(0, 0, 0, 0, () => {
    const m = -(TIEF + LANG) / 2;
    F.box(0, 0, m, 2 * SH, HOCH, LANG - TIEF, gruen, { skip: 'tb' });
    F.box(0, 0, m, 2 * HB - 0.8, 8.4, LANG - TIEF - 0.2, gruen, { skip: 'tb' });
    b.dach(() => {
      F.extrude([[-SH - 0.5, HOCH - 0.2], [SH + 0.5, HOCH - 0.2], [0, FIRST]], -LANG - 0.3, -TIEF - 0.02, dach, { bottom: true });
      for (const s of [-1, 1]) {
        flaeche(F, [[s * (HB - 0.1), 8.3, -TIEF - 0.05], [s * (HB - 0.1), 8.3, -LANG - 0.2], [s * SH, 11, -LANG - 0.2], [s * SH, 11, -TIEF - 0.05]], dach, [0, 1, 0]);
      }
    });
    for (const s of [-1, 1]) flaeche(F, [[s * SH, 8.3, -LANG + 0.1], [s * (HB - 0.4), 8.3, -LANG + 0.1], [s * SH, 10.9, -LANG + 0.1]], gruen, [0, 0, -1]);
    for (const s of [-1, 1]) b.at(0, 0, m, (s * Math.PI) / 2, () => {
      for (const x of [-2.8, 2.8]) {
        b.at(0, 0, SH, 0, () => { if (!lod) F.extrude(arch(x, 1.9, 12, 3.7, 8), 0.01, 0.03, hell, FLACH); b.at(0, 0, lod ? 0 : 0.025, 0, () => loch(b, x, 12.1, 1.4, 3.3, false, glas)); });
        b.at(0, 0, HB - 0.4, 0, () => loch(b, x, 3, 1.1, 2.8, false, glas));
      }
    });
  });
}
/** Dreifaches Schallfenster unter einem Rundbogen, unten bei y. */
function schallfenster(b, x, y, w, h, grund) {
  const { F, lod } = b;
  const { hell, tief, stab } = FARBE;
  F.extrude(arch(x, w + 0.9, y - 0.1, h + 0.55, lod ? 4 : 9), 0.01, 0.05, hell, FLACH);
  if (lod) { F.extrude(arch(x, w, y, h * 0.86, 4), 0.05, 0.08, tief, FLACH); return; }
  F.extrude(arch(x, w, y, h, 9), 0.05, 0.07, grund, FLACH);
  for (const s of [-1, 0, 1]) F.extrude(arch(x + s * w * 0.31, w * 0.25, y, h * (s ? 0.7 : 0.78), 5), 0.07, 0.09, tief, FLACH);
  for (const s of [-1, 1]) F.box(x + s * w * 0.155, y, 0.12, 0.13, h * 0.62, 0.12, stab, { skip: 'kb' });
}
/** Blindbogen im Giebel: große Rundung mit hellem Grund und Säulchen verschiedener Höhe. pass: innen ein Kleeblattbogen (Westen). */
function blendbogen(b, pass) {
  const { F, lod } = b;
  const { hell, blind, stab, oben } = FARBE;
  const n = lod ? 6 : 14;
  F.extrude(arch(0, 5.3, 1.5, 6.6, n), 0.01, 0.05, hell, FLACH);
  F.extrude(arch(0, 4.6, 1.6, 6.1, n), 0.05, 0.07, pass ? oben : blind, FLACH);
  if (pass) {
    // der Kleeblattbogen: ein hoher Bogen in der Mitte, zwei niedrige an den Seiten
    for (const s of [-1, 1]) F.extrude(arch(s * 1.5, 1.5, 1.6, 3.7, lod ? 4 : 8), 0.07, 0.09, blind, FLACH);
    F.extrude(arch(0, 2.5, 1.6, 5.1, lod ? 5 : 10), 0.09, 0.11, blind, FLACH);
    if (!lod) { F.extrude(halbring(0, 5.45, 1.45, 1.22, 10), 0.11, 0.16, hell, FLACH); for (const s of [-1, 1]) F.extrude(halbring(s * 1.5, 4.55, 0.94, 0.74, 8), 0.09, 0.105, hell, FLACH); }
  }
  for (const x of lod ? [-1.1, 0, 1.1] : [-1.9, -1.25, -0.62, 0, 0.62, 1.25, 1.9]) {
    const h = pass ? (Math.abs(x) > 1.2 ? 2.5 : 3.9 - Math.abs(x) * 0.5) : 5.2 - Math.abs(x) * 0.95;
    F.box(x, 1.6, 0.17, lod ? 0.32 : 0.25, h, 0.14, stab, { skip: 'kb' });
  }
}
/** Das Radfenster im Nordgiebel mit acht Speichen. */
function radfenster(b) {
  const { F, lod } = b;
  const { hell, blind, schatten, speiche } = FARBE;
  const [y, n] = [4, lod ? 10 : 20];
  const scheibe = (r, z, farbe) => F.extrude(circle(r, n).map(([p, q]) => [p, q + y]), z - 0.02, z, farbe, FLACH);
  scheibe(2.7, 0.04, hell);
  scheibe(2.25, 0.07, schatten);
  scheibe(1.98, 0.1, blind);
  for (let i = 0; i < 4; i++) b.xf([0, y, 0.14], [0, 0, (i * Math.PI) / 4], 1, () => F.box(0, -1.95, 0, 0.3, 3.9, 0.1 + i * 0.012, speiche, { skip: 'ktb' }));
  scheibe(0.42, 0.24, hell);
  for (const s of [-1, 1]) F.extrude(arch(s * 3.75, 0.9, 0.6, 1.9, lod ? 3 : 6), 0.02, 0.05, blind, FLACH);
}
/** Der Ostgiebel über dem Kirchenschiff: drei Fenster und die runde Scheibe. */
function ostgiebel(b) {
  for (const [x, y, h] of [[-2.5, 1.1, 2.8], [0, 1.7, 3.8], [2.5, 1.1, 2.8]]) schallfenster(b, x, y, 1.25, h, FARBE.oben);
  b.F.extrude(circle(0.95, 12).map(([p, q]) => [p, q + 7.4]), 0.02, 0.04, FARBE.blind, FLACH);
}
/** Der Turm: zwei Reihen Fenster, vier Giebel, vier Ecktürmchen und der hohe Helm aus Blei. */
function domturm(b) {
  const { F, lod } = b;
  const { turm: wand, oben, sims, hell, blind, tief, blei, naht, kupfer, gold } = FARBE;
  F.box(0, TRAUFE - 0.4, 0, 2 * HT, GURT - TRAUFE + 0.4, 2 * HT, wand, { skip: 'tb' });
  F.box(0, GURT, 0, 2 * HT, KRANZ - GURT, 2 * HT, oben, { skip: 'tb' });
  for (const y of [GURT - 0.15, KRANZ - 0.15]) F.box(0, y, 0, 2 * HT + 0.46, 0.34, 2 * HT + 0.46, sims, { bottom: true });
  const [fuss, r] = [5.5, KRANZ + 0.19]; // halbe Breite und Fuß der Giebel
  for (const i of [0, 1, 2, 3]) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, HT, 0, () => {
    // unten fünf schmale Bogenfenster, abwechselnd zugemauert und offen
    if (i !== 2) for (const [k, x] of [-4.4, -2.2, 0, 2.2, 4.4].entries()) {
      if (!lod) F.extrude(arch(x, 1.05, 24.1, 2.85, 6), 0.01, 0.03, hell, FLACH);
      F.extrude(arch(x, lod ? 0.85 : 0.68, 24.2, 2.6, lod ? 3 : 6), 0.03, 0.05, k % 2 ? tief : blind, FLACH);
    }
    for (const x of [-4.4, -1.47, 1.47, 4.4]) schallfenster(b, x, 30.2, 1.8, 3.6, oben);
    // der Giebel mit seinem Rand aus Blei und der Goldkugel
    F.extrude([[-fuss, r], [fuss, r], [0, GIEBEL]], -0.6, -0.02, oben, { caps: 'f', sides: false });
    for (const s of [-1, 1]) F.extrude(outward([[s * fuss, r + 0.02], [s * (fuss + 0.32), r + 0.02], [0, GIEBEL + 0.7], [0, GIEBEL]]), -0.4, 0.24, naht, { bottom: true });
    kugel(b, 0, GIEBEL + 0.5, 0, 1.1, 0.34);
    b.at(0, r, 0, 0, () => {
      if (i === 0) blendbogen(b, true);
      if (i === 1) blendbogen(b, false);
      if (i === 2 && !lod) ostgiebel(b);
      if (i === 3) radfenster(b);
      if (i === 2) return;
      // oben im Giebel noch ein kleines Fenster
      F.extrude(arch(0, 1.3, 8.35, 2.1, lod ? 3 : 7), 0.01, 0.04, hell, FLACH);
      F.extrude(arch(0, 0.86, 8.4, 1.75, lod ? 3 : 6), 0.04, 0.06, blind, FLACH);
      if (!lod) F.box(0, 8.4, 0.09, 0.13, 1.5, 0.1, FARBE.stab, { skip: 'kb' });
    });
  }));
  // die Ecktürmchen
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.at(sx * (HT - 1.13), 0, sz * (HT - 1.13), 0, () => {
    F.box(0, r, 0, 2.2, 7.3, 2.2, oben, { skip: 'tb' });
    for (const y of [2.35, 5.2]) F.box(0, r + y, 0, 2.44, 0.2, 2.44, sims, { bottom: true });
    F.box(0, r + 7.2, 0, 2.6, 0.24, 2.6, sims, { bottom: true });
    b.dach(() => F.frust(0, r + 7.44, 0, 2.8, 2.8, 0.1, 0.1, 5, blei, { bottom: true }));
    kugel(b, 0, r + 12.2, 0, 1, 0.32);
    for (const a of [0, 1, 2, 3]) b.at(0, 0, 0, (a * Math.PI) / 2, () => b.at(0, r, 1.1, 0, () => {
      F.extrude(arch(0, 1.3, 2.65, 2.4, lod ? 3 : 7), 0.01, 0.03, lod ? tief : hell, FLACH);
      if (lod) return;
      for (const x of [-0.36, 0, 0.36]) F.extrude(arch(x, 0.24, 2.7, x ? 1.8 : 2.05, 4), 0.03, 0.05, tief, FLACH);
      for (const x of [-0.42, 0.42]) F.extrude([[x - 0.32, 6.5], [x - 0.16, 6.1], [x + 0.16, 6.1], [x + 0.32, 6.5], [x, 6.8]], 0.01, 0.03, tief, FLACH);
    }));
  });
  // Der Helm: acht Flächen. Jede läuft von der Spitze zu einer Giebelkante, die Grate dazwischen enden hinter den Ecktürmchen.
  const steil = (GIEBEL - r) / fuss;
  const p = HT - 0.05;
  const ecke = GIEBEL - steil * p; // hier träfen sich die Giebelkanten unter der Ecke
  const t = (SPITZE - r) / (SPITZE - ecke);
  const spitze = [0, SPITZE, 0];
  b.dach(() => {
    for (const i of [0, 1, 2, 3]) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      const first = [0, GIEBEL, p];
      for (const s of [-1, 1]) {
        const [g, k] = [[s * fuss, r, p], [s * p * t, r, p * t]];
        flaeche(F, [spitze, first, g, k], blei, [s * 0.4, 0.3, 0.9]);
        if (lod) continue;
        // die Nähte der Bleibahnen
        for (const q of [0.25, 0.5, 0.75]) {
          const fern = [s * p * q * 0.999, GIEBEL - (GIEBEL - ecke) * q, p];
          const ab = 0.04;
          F.rod([spitze[0], SPITZE - 1.5, 0.12], [fern[0], Math.max(fern[1], r) + ab, fern[2] - (fern[1] < r ? 0.6 : 0) + 0.03], 0.035, naht, { seg: 3 });
        }
        if (s > 0) F.rod([0, SPITZE - 0.3, 0.03], [k[0], k[1], k[2]], 0.075, naht, { seg: 3 });
      }
      F.rod([0, SPITZE - 0.3, 0.04], [0, GIEBEL + 0.5, p + 0.02], lod ? 0.1 : 0.075, naht, { seg: 3 });
    });
  });
  F.rod([0, SPITZE - 0.8, 0], [0, SPITZE + 1, 0], 0.24, kupfer, { seg: lod ? 4 : 6 });
  F.ball(0, SPITZE + 1.6, 0, 0.8, gold, lod ? { ws: 6, hs: 4 } : { ws: 10, hs: 7 });
  F.ball(0, SPITZE + 2.8, 0, 0.42, gold, { ws: 6, hs: 4 });
  F.ball(0, SPITZE + 3.6, 0, 0.27, gold, { ws: 5, hs: 3 });
}

// ---- Das Fachwerkhaus mit den zwei spitzen Giebeln: Mitte der Vorderwand im Fußpunkt ---------------------------------------------------
const [HW, HTIEF] = [8.3, 12.4]; // halbe Breite, Tiefe
const STOCK = [2.95, 6.05, 9.05, 11.9]; // Unterkanten der Stockwerke, zuletzt die der Giebel
const VOR = [0.2, 0.4, 0.6, 0.8]; // jedes ragt etwas weiter vor
const GIEBELSPITZE = 18.9;
/** Fenster und Streben der drei Stockwerke: [Mitte, Breite], darunter Pfosten zu beiden Seiten. */
const LICHT = [
  { y: 0.85, h: 1.65, auf: [[-6.25, 1.2], [-3.2, 1.2], [0.1, 1.15], [1.75, 1.15], [4.45, 1.1], [6.15, 1.1]], kreuz: [[-1.55, 1.3], [3.1, 1.1]] },
  { y: 1.05, h: 1.55, auf: [[-5.9, 1.25], [-4.1, 1.25], [0.85, 1.1], [2.45, 1.1], [4.05, 1.1], [5.65, 1.1]], kreuz: [] },
  { y: 1.35, h: 1.15, auf: [[-7.2, 0.6], [-5.75, 1.1], [-4.2, 1.1], [-2.75, 0.65], [1.0, 1.15], [2.6, 1.15], [4.2, 1.15], [5.8, 1.15]], kreuz: [] },
];
/** Ein Stockwerk der Vorderseite. */
function fachstock(b, i) {
  const { F, lod } = b;
  const { weiss, balken, knagge: rot, rahmen, holz } = FARBE;
  const [y0, y1, z, unten] = [STOCK[i], STOCK[i + 1], VOR[i], i ? VOR[i - 1] : 0];
  F.rect(0, y0, z, 2 * HW, y1 - y0, weiss);
  F.box(0, y0 - 0.02, (z + 0.09 + unten - 0.05) / 2, 2 * HW + 0.06, 0.34, z + 0.14 - unten, balken, { skip: 'k', bottom: true });
  const { y, h, auf, kreuz } = LICHT[i];
  b.at(0, 0, z, 0, () => {
    const [u, o] = [y0 + 0.32, y1 - 0.02];
    riegel(b, -HW, HW, o - 0.16, 0.16, balken);
    const pf = new Set([-HW + 0.14, HW - 0.14, -HW + 1.05, HW - 1.15]);
    for (const [x, w] of auf) for (const s of [-1, 1]) pf.add(x + s * (w / 2 + 0.2));
    for (const [x, w] of kreuz) for (const s of [-1, 1]) pf.add(x + s * (w / 2 + 0.1));
    const reihe = [...pf].sort((p, q) => p - q).filter((x, k, a) => !k || x - a[k - 1] > 0.42);
    for (const x of reihe) pfosten(b, x, u, o - 0.16, balken, 0.24);
    if (!lod) {
      // Riegel auf Höhe der Fensterbank, nur zwischen den Pfosten
      for (let k = 1; k < reihe.length; k++) riegel(b, reihe[k - 1] + 0.12, reihe[k] - 0.12, y0 + y - 0.24, 0.15, balken, 0.03);
    }
    for (const [x, w] of auf) fenster(b, x, y0 + y, w, h, { rahmen, rand: 0.08, holz, quer: 2 });
    for (const [x, w] of kreuz) for (const s of [-1, 1]) strebe(b, x - (s * w) / 2, u, x + (s * w) / 2, o - 0.16, balken, 0.2);
    for (const s of [-1, 1]) strebe(b, s * (HW - 0.25), o - 0.3, s * (HW - 1), u + 0.1, balken, 0.2);
    // rot und weiß geschnitzte Knaggen unter dem nächsten Balken
    if (!lod) for (const x of reihe) F.box(x, o - 0.5, 0.12, 0.17, 0.48, 0.14, rot, { skip: 'k', bottom: true });
  });
}
/** Ein Giebel: unten eine Reihe roter Felder mit weißen Sternen, darüber das Rautenmuster aus schrägen Balken. */
function rautengiebel(b, m, felder) {
  const { F, lod } = b;
  const { weiss, balken, rot } = FARBE;
  const [y0, z, halb] = [STOCK[3], VOR[3], HW / 2];
  const steil = (GIEBELSPITZE - y0) / halb;
  b.at(m, 0, 0, 0, () => {
    F.extrude([[-halb, y0], [halb, y0], [0, GIEBELSPITZE]], z - 0.2, z, weiss, { caps: 'f', sides: false });
    b.at(0, 0, z, 0, () => {
      const breit = y => (GIEBELSPITZE - y) / steil;
      for (const y of [0.62, 1.42]) riegel(b, -breit(y0 + y), breit(y0 + y), y0 + y, 0.16, balken);
      for (const x of felder) {
        F.rect(x, y0 + 0.82, 0.03, 0.62, 0.56, rot);
        if (!lod) b.xf([x, y0 + 1.1, 0], [0, 0, Math.PI / 4], 1, () => { F.rect(0, -0.25, 0.045, 0.13, 0.5, weiss); F.rect(0, -0.065, 0.055, 0.5, 0.13, weiss); });
      }
      if (!lod) for (const x of [-3, -1.5, 0, 1.5, 3]) pfosten(b, x, y0 + 0.3, y0 + 0.62, balken, 0.2);
      // die Rauten: Balken in beide Richtungen, jeder endet am Rand des Giebels
      const [u, k] = [y0 + 1.5, 1.45];
      const rand = breit(u);
      for (let x = -rand + 0.5; x < rand; x += lod ? 1.5 : 1) for (const s of [-1, 1]) {
        // Schnitt von y = u + k * s * (px - x) mit der Giebelkante auf der Seite s
        const px = (GIEBELSPITZE - u + k * s * x) / (steil * s + k * s);
        const py = u + k * s * (px - x);
        if (py > u + 0.4) strebe(b, s * x * s, u, px, py, balken, lod ? 0.2 : 0.17);
      }
    });
    // Windbretter vor der Dachkante
    for (const s of [-1, 1]) brett(b, [[s * (halb + 0.12), y0 - 0.1], [0, GIEBELSPITZE + 0.22]], 0.36, z + 0.05, z + 0.34, balken);
  });
}
/** Seitenwand: Pfosten, Riegel und kleine Fenster. s: 1 rechts, -1 links */
function hausseite(b, s) {
  const { F, lod } = b;
  const { weiss, balken, rahmen, holz, putz } = FARBE;
  b.at(s * HW, 0, 0, (s * Math.PI) / 2, () => {
    const u = z => s * z;
    F.rect(u(HTIEF / 2), 0, 0, HTIEF, STOCK[0], putz);
    for (const i of [0, 1, 2]) {
      const l = HTIEF + VOR[i];
      const [m, y0, y1] = [u((HTIEF - VOR[i]) / 2), STOCK[i], STOCK[i + 1]];
      F.rect(m, y0, 0, l, y1 - y0 - (i > 1 ? 0.15 : 0), weiss);
      riegel(b, m - l / 2 + 0.02, m + l / 2 - 0.02, y0, 0.28, balken);
      if (!lod) riegel(b, m - l / 2 + 0.02, m + l / 2 - 0.02, y0 + 1.35, 0.15, balken, 0.03);
      for (let k = 0; k < (lod ? 5 : 9); k++) pfosten(b, m - l / 2 + 0.2 + (k * (l - 0.4)) / (lod ? 4 : 8), y0 + 0.28, y1 - (i > 1 ? 0.15 : 0), balken, 0.22);
      for (const z of [2.3, 5.3, 8.3]) fenster(b, u(z), y0 + 1.15, 0.8, 1.15, { rahmen, rand: 0.07, holz, quer: 1 });
    }
  });
}
function fachwerkhaus(b) {
  const { F, G, lod } = b;
  const { balken, ziegel, weiss, holz, laden, tief, putz } = FARBE;
  // unten dunkles Holz mit Schaufenstern, der Eingang und zwei weiße Fenster
  F.rect(0, 0, 0, 2 * HW, STOCK[0], balken);
  for (const x of [-7, -4.9, -2.8]) { F.rect(x, 0.45, 0.02, 1.8, 2.1, tief); G.rect(x, 0.55, 0.04, 1.62, 1.9, laden, { licht: true }); }
  for (const x of [-0.5, 4.6, 6.7]) fenster(b, x, 0.75, 1.6, 1.75, { rahmen: 0, holz, quer: 1 });
  F.rect(2.1, 0, 0.02, 2.2, 2.6, tief);
  if (!lod) { F.box(2.1, 0, 0.05, 0.12, 2.6, 0.08, balken, { skip: 'kb' }); G.rect(2.1, 1.9, 0.035, 1.9, 0.55, laden, { licht: true }); }
  for (const x of [-8.05, -5.95, -3.85, -1.6, 0.7, 3.4, 5.65, 8.05]) F.box(x, 0, 0.09, 0.26, STOCK[0], 0.18, balken, { skip: 'kb' });
  for (const i of [0, 1, 2]) fachstock(b, i);
  F.box(0, STOCK[3] - 0.02, (VOR[3] + 0.09 + VOR[2] - 0.05) / 2, 2 * HW + 0.06, 0.34, VOR[3] + 0.14 - VOR[2], balken, { skip: 'k', bottom: true });
  rautengiebel(b, -HW / 2, [-1.7, 1.25]);
  rautengiebel(b, HW / 2, [-2.5, -1.25, 0, 1.25, 2.5]);
  for (const s of [-1, 1]) hausseite(b, s);
  b.at(0, 0, -HTIEF, Math.PI, () => {
    F.rect(0, 0, 0, 2 * HW, STOCK[3], weiss);
    for (const s of [-1, 1]) F.poly([[(s * HW) / 2 - HW / 2 + 0.05, STOCK[3], 0], [(s * HW) / 2 + HW / 2 - 0.05, STOCK[3], 0], [(s * HW) / 2, GIEBELSPITZE - 0.1, 0]], putz);
  });
  // zwei rote Ziegeldächer nebeneinander, beide mit dem First zum Platz
  const halb = HW / 2;
  const steil = (GIEBELSPITZE + 0.1 - STOCK[3]) / halb;
  b.dach(() => {
    for (const s of [-1, 1]) {
      // außen steht das Dach etwas über, in der Mitte treffen sich beide in einer Kehle
      const oben = [[halb + 0.3, STOCK[3] - steil * 0.3], [0, GIEBELSPITZE + 0.1], [-halb, STOCK[3]]].map(([x, y]) => [s * (halb + x), y]);
      F.extrude(outward([...oben, ...oben.map(([x, y]) => [x, y - 0.32]).reverse()]), -HTIEF - 0.3, VOR[3] + 0.3, ziegel, { bottom: true });
    }
  });
}

/** Links das Fachwerkhaus vom Markt, rechts St. Patrokli mit seiner Vorhalle zur Straße. Das Haus steht näher und ist darum größer. */
export const domSoest = bruchstein(bauwerk(27, 17.4, 40.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  b.at(13.25, 0, 0, 0, () => {
    westwand(b);
    for (const s of [-1, 1]) laengswand(b, s);
    halle(b);
    daecher(b);
    b.at(0, 0, TZ, 0, () => domturm(b));
  });
  b.xf([-14.95, 0, 0.6], [0, 0, 0], 1.4, () => fachwerkhaus(b));
})), FARBE.gruen, FARBE.turm, FARBE.oben);
