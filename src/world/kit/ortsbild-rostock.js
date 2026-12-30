// Rostock, das Hauptgebäude der Universität am Brunnen der Lebensfreude: rote Terrakotta, weißer und rosa Putz mit Zierlinien, in der Mitte
// der hohe Giebel mit seinen Türmchen über dem Portal, an der rechten Seite die beiden Herzöge in ihren Nischen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert am Ende alles. +z zeigt zum Platz, die Wand der Flügel steht bei z = 0, die Mitte des Hauses bei x = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, klinker, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { flach } from './ortsbild-landsberg.js';

const S = 0.725;
const TON = mix(FASSADE.ziegel, DECKE.hellrot, 0.45); // Terrakotta
const FARBE = {
  ton: TON, zier: mix(TON, DECKE.braun, 0.42), hellton: mix(TON, FASSADE.rosenstein, 0.22), ziegel: mix(BACKSTEINE.backstein[1], DECKE.orange, 0.35), bosse: mix(BACKSTEINE.backstein[1], FASSADE.ziegelrot, 0.5),
  weiss: mix(FASSADE.weiss, FASSADE.nebel, 0.3), rosa: mix(mix(FASSADE.rosenstein, LACK.rosa, 0.24), FASSADE.zink, 0.26), rosaband: mix(mix(FASSADE.rosenstein, LACK.weinrot, 0.4), FASSADE.zink, 0.25), linie: mix(FASSADE.zink, FASSADE.stahl, 0.38), rosalinie: mix(FASSADE.rosenstein, FASSADE.weiss, 0.4),
  sims: mix(STEIN.schiefer, FASSADE.stahl, 0.45), sockel: mix(STEIN.granit, STEIN.bruch, 0.4), stein: mix(STEIN.hellsand, FASSADE.rosenstein, 0.5), dunkelstein: mix(STEIN.schiefer, STEIN.bruch, 0.35), creme: mix(FASSADE.creme, FASSADE.weiss, 0.4), figur: mix(STEIN.hellsand, FASSADE.nebel, 0.5),
  glas: mix(P.glassDark, P.ink, 0.45), sprosse: mix(P.ink, HOLZ.schwarz, 0.4), nische: mix(LACK.weinrot, HOLZ.schwarz, 0.5), tuer: mix(HOLZ.dunkel, HOLZ.schwarz, 0.3), schiefer: mix(DECKE.schieferhell, DECKE.zinn, 0.4), zink: mix(FASSADE.stahl, FASSADE.blech, 0.35), spitze: mix(FASSADE.anthrazit, P.ink, 0.35),
  gitter: mix(FASSADE.stahl, HOLZ.schwarz, 0.4), blau: mix(LACK.see, LACK.kornblume, 0.5), gold: P.gold, tafel: mix(STEIN.kalk, FASSADE.rosenstein, 0.4), rot: P.red,
};
const NUR = { caps: 'f', sides: false };

// Höhen am Haus, vom Pflaster aus
const H = { sockel: 0.64, bosse: 4.24, rosa: 9, gurt: 9.35, fries: 10.4, weiss: 19.4, sims: 20.35, traufe: 21.05, first: 25.5 };
const HALB = 31.6; // halbe Länge
const TIEF = 14.6;
const MITTE = 6.8; // halbe Breite des Mittelbaus
const VOR = 1; // so weit steht er vor
const ACHSEN = [0, 1, 2, 3, 4, 5].map(i => MITTE + 1.77 + i * 4.1);

/** Kreis um (x, y) in der Wand. */
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);
/** Raute um (x, y). */
const raute = (x, y, w, h) => [[x + w / 2, y], [x, y + h / 2], [x - w / 2, y], [x, y - h / 2]];
/** Dünne Zierlinie als Rahmen. */
function rahmen(b, x0, x1, y0, y1, z, t, farbe) {
  const { F } = b;
  const m = (x0 + x1) / 2;
  F.rect(m, y0, z, x1 - x0, t, farbe);
  F.rect(m, y1 - t, z, x1 - x0, t, farbe);
  for (const x of [x0 + t / 2, x1 - t / 2]) F.rect(x, y0 + t, z, t, y1 - y0 - 2 * t, farbe);
}
/** Flache Pyramide als Schmuckstein. */
function spitzstein(b, x, y, w, h, z, t, farbe) {
  const e = [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]];
  for (let i = 0; i < 4; i++) b.F.tri(e[i], e[(i + 1) % 4], [x, y, z + t], farbe);
}
/** Flacher Bogen über einem Fenster, dick wie ein Stein. */
function bogenstueck(x, w, y, stich, dick, n) {
  const aussen = flachbogen(x, w, y - 1, 1 + stich, stich, n).filter(p => p[1] > y - 0.5);
  const innen = flachbogen(x, w - 2 * dick * 0.55, y - 1, 1 + stich - dick, stich - dick * 0.45, n).filter(p => p[1] > y - 0.99);
  return outward([...aussen, ...innen.reverse()]);
}
/** Figur aus Stein in einem langen Gewand, ein Arm hält etwas vor der Brust. */
function figur(b, x, y, z, h, farbe, s = 1) {
  const { F, lod } = b;
  if (lod) return void F.frust(x, y, z, h * 0.32, h * 0.26, h * 0.2, h * 0.18, h, farbe, { skip: 'b' });
  F.cyl(x, y, z, 0.15 * h, 0.1 * h, 0.5 * h, farbe, { seg: 7 });
  F.cyl(x, y + 0.48 * h, z, 0.1 * h, 0.135 * h, 0.27 * h, farbe, { seg: 7 });
  F.cyl(x, y + 0.75 * h, z, 0.125 * h, 0.045 * h, 0.07 * h, farbe, { seg: 7 });
  F.ball(x, y + 0.89 * h, z + 0.01 * h, 0.075 * h, farbe, { ws: 7, hs: 5 });
  F.rod([x + s * 0.13 * h, y + 0.75 * h, z], [x + s * 0.2 * h, y + 0.55 * h, z + 0.06 * h], 0.04 * h, farbe, { seg: 5, caps: true });
  F.rod([x + s * 0.2 * h, y + 0.55 * h, z + 0.06 * h], [x + s * 0.04 * h, y + 0.62 * h, z + 0.16 * h], 0.035 * h, farbe, { seg: 5, caps: true });
}

// ==== Fenster ==============================================================================================================================
/** Drei schmale Bogenfenster in einem Rahmen aus Terrakotta. w: ganze Breite, h: Höhe des Rahmens, stich: oben flach gewölbt. */
function drilling(b, x, y, w, h, stich = 0) {
  const { F, G, lod } = b;
  const { ton, glas, sprosse } = FARBE;
  const n = lod ? 2 : 4;
  F.extrude(stich ? flachbogen(x, w, y, h, stich, lod ? 2 : 6) : outward([[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]]), 0, 0.09, ton, { caps: 'f' });
  const licht = b.brennt(x, y);
  const [l, a] = [w * 0.245, w * 0.31];
  for (const i of [-1, 0, 1]) {
    G.extrude(arch(x + i * a, l, y + 0.1, h - (stich ? 0.52 : 0.28) - (stich && i ? 0.1 : 0), n), 0.09, 0.102, glas, { ...NUR, licht });
    if (!lod) for (const t of [0.34, 0.62]) F.rect(x + i * a, y + h * t, 0.112, l, 0.045, sprosse);
  }
}
/** Eine Fensterachse der Flügel, vom Keller bis unter das Gesims. */
function achse(b, x) {
  const { F, G, lod } = b;
  const { ton, zier, sims, glas, linie, hellton } = FARBE;
  // im Keller zwei schmale Fenster
  F.box(x, 1.5, 0.02, 2.2, 2.35, 0.1, ton, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) {
    G.rect(x + s * 0.56, 1.66, 0.082, 0.7, 1.84, glas, { licht: b.brennt(x, 1) });
    if (!lod) for (const t of [0.6, 1.2]) F.rect(x + s * 0.56, 1.66 + t, 0.092, 0.7, 0.045, FARBE.sprosse);
  }
  F.box(x, 1.38, 0.1, 2.5, 0.14, 0.2, sims, { skip: 'k', bottom: true });
  // im rosa Stockwerk
  drilling(b, x, 5.22, 2.2, 2.68);
  F.box(x, 5.04, 0.13, 2.5, 0.18, 0.26, sims, { skip: 'k', bottom: true });
  if (!lod) for (const s of [-1.05, -0.38, 0.38, 1.05]) F.box(x + s, 4.8, 0.09, 0.16, 0.24, 0.18, sims, { skip: 'kt', bottom: true });
  // oben zwei Stockwerke mit ihren flachen Bögen
  for (const [y, h] of [[H.fries, 3.3], [15.1, 3.05]]) {
    drilling(b, x, y, 2.16, h, 0.42);
    F.extrude(bogenstueck(x, 2.98, y + h - 0.32, 0.86, 0.52, lod ? 3 : 5), 0, 0.2, zier, { caps: 'f', sides: !lod });
    if (!lod) flach(b, bogenstueck(x, 2.86, y + h - 0.28, 0.76, 0.34, 5), 0, 0, 0.214, hellton);
  }
  F.box(x, 14.93, 0.12, 2.5, 0.17, 0.24, sims, { skip: 'k', bottom: true });
  if (lod) return;
  for (const s of [-0.98, 0.98]) F.box(x + s, 14.68, 0.08, 0.16, 0.25, 0.16, ton, { skip: 'kt', bottom: true });
  // unter der Fensterbank ein heller Bogen aus Zierlinien
  F.extrude(bogenstueck(x, 2.7, 14.3, 0.4, 0.1, 6), 0, 0.012, linie, NUR);
  F.rect(x, 14.24, 0.012, 2.7, 0.06, linie);
  F.rect(x, 19.02, 0.012, 2.7, 0.06, linie);
  }
/** Zierlinien im weißen Putz zwischen zwei Fensterachsen, dazu Rosetten auf dem Fries. */
function zwischenfeld(b, x) {
  const { F, lod } = b;
  const { linie } = FARBE;
  if (lod) return;
  for (const [y0, y1] of [[10.62, 14.3], [15.35, 19.1]]) rahmen(b, x - 0.46, x + 0.46, y0, y1, 0.012, 0.055, linie);
  F.extrude(raute(x, 14.83, 0.5, 0.62), 0, 0.012, linie, { ...NUR, holes: [raute(x, 14.83, 0.32, 0.4)] });
  // oben eine Ranke, die an einem Band herunterhängt
  for (const [y, w, h] of [[18.5, 0.42, 0.5], [18, 0.3, 0.44], [17.45, 0.56, 0.62], [16.85, 0.34, 0.5], [16.4, 0.2, 0.36]]) flach(b, raute(x, y, w, h), 0, 0, 0.012, linie);
  F.rect(x, 16.2, 0.011, 0.05, 2.6, linie);
}
/** Fries aus Terrakotta: Rauten und Ranken, von x0 bis x1. */
function fries(b, x0, x1, y, h, z) {
  const { F, lod } = b;
  const { zier, hellton } = FARBE;
  const n = Math.max(1, Math.round((x1 - x0) / 1.36));
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    if (i % 3 === 1) spitzstein(b, x, y + h / 2, h * 0.94, h * 0.94, z + 0.004, 0.12, hellton);
    else if (!lod) for (const s of [-0.3, 0, 0.3]) flach(b, raute(x + s * w, y + h / 2, 0.36, h * (s ? 0.5 : 0.74)), 0, 0, z + 0.016, zier);
    if (!lod) F.rect(x0 + i * w, y + 0.06, z + 0.011, 0.07, h - 0.12, zier);
  }
}
/** Zahnschnitt unter dem Gesims. */
function zahnschnitt(b, x0, x1, z) {
  if (b.lod) return;
  const n = Math.round((x1 - x0) / 0.62);
  for (let i = 0; i < n; i++) b.F.box(x0 + ((i + 0.5) * (x1 - x0)) / n, 20.38, z + 0.16, 0.3, 0.24, 0.3, FARBE.ton, { skip: 'kt', bottom: true });
}
/** Schmuckpfeiler im weißen Stockwerk: Terrakotta mit einer Kette aus Rauten, in der Mitte ein kleines Wappen. */
function pfeiler(b, x, y0, y1, w, z, t, wappen) {
  const { F, lod } = b;
  const { ton, zier } = FARBE;
  F.box(x, y0, z + t / 2, w, y1 - y0, t, ton, { skip: 'kbt' });
  F.rect(x, y0 + 0.14, z + t + 0.012, w - 0.26, y1 - y0 - 0.28, zier);
  if (lod) return;
  const n = Math.round((y1 - y0) / 0.62);
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 0.5) * (y1 - y0)) / n;
    if (wappen && Math.abs(y - 15.6) < 0.4) continue;
    flach(b, raute(x, y, w - 0.36, 0.5), 0, 0, z + t + 0.026, ton);
  }
  if (!wappen) return;
  F.extrude(kreis(x, 15.6, w * 0.4, 10), z + t + 0.012, z + t + 0.05, ton, { caps: 'f' });
  flach(b, kreis(x, 15.6, w * 0.27, 8), 0, 0, z + t + 0.066, wappen);
}
/** Kräftiger Eckpfeiler aus Buckelsteinen bis zum Gurt, darauf ein Postament mit einer Figur. */
function eckpfeiler(b, x, z, s) {
  const { F } = b;
  const { bosse, creme, stein, figur: farbe, sims, sockel } = FARBE;
  F.box(x, 0, z + 0.27, 1.1, H.sockel, 0.54, sockel, { skip: 'kb' });
  F.box(x, H.sockel, z + 0.24, 0.98, H.bosse - H.sockel, 0.48, bosse, { skip: 'kbt' });
  F.box(x, H.bosse, z + 0.2, 0.84, 8.55 - H.bosse, 0.4, bosse, { skip: 'kb' });
  F.box(x, 8.55, z + 0.21, 0.88, 0.42, 0.42, creme, { skip: 'kbt' });
  F.box(x, 8.97, z + 0.34, 1.12, 0.36, 0.68, sims, { skip: 'k', bottom: true });
  F.box(x, 9.33, z + 0.3, 0.78, 1.05, 0.6, stein, { skip: 'kb' });
  F.box(x, 10.38, z + 0.31, 0.9, 0.12, 0.66, stein, { skip: 'k', bottom: true });
  figur(b, x, 10.5, z + 0.36, 2.2, farbe, s);
}
/** Türmchen auf der Traufe: Sockel, sechseckiger Schaft mit Gittern, Haube und Metallspitze. */
function tuermchen(b, x, y, z) {
  const { F, lod } = b;
  const { stein, ton, gitter, spitze } = FARBE;
  F.box(x, y, z, 0.84, 0.55, 0.84, stein, { skip: 'b' });
  const sechs = r => ngon(6, r, Math.PI / 6);
  b.at(x, y + 0.55, z, 0, () => {
    loft(F, [[sechs(0.42), 0], [sechs(0.4), 1.4], [sechs(0.5), 1.46], [sechs(0.5), 1.6]], ton);
    b.dach(() => loft(F, [[sechs(0.48), 1.6], [sechs(0.3), 1.86], [sechs(0.12), 1.98]], ton));
    for (let i = 0; i < 6; i++) {
      const w = (i * Math.PI) / 3;
      if (lod && i % 2) continue;
      b.at(Math.sin(w) * 0.365, 0, Math.cos(w) * 0.365, w, () => F.extrude(arch(0, 0.24, 0.12, 1.12, lod ? 2 : 4), 0, 0.012, gitter, NUR));
    }
    F.lathe(0, 1.96, 0, [[0.11, 0], [0.13, 0.12], [0.08, 0.2], [0.1, 0.34], [0.015, 0.95]], spitze, { seg: lod ? 4 : 6 });
  });
}
/** Metallspitze mit Kugel auf einem runden Giebel. */
function kugelspitze(b, x, y, z, h) {
  const { F, lod } = b;
  F.lathe(x, y, z, [[0.16, 0], [0.05, 0.12 * h], [0.07, 0.4 * h], [0.22, 0.52 * h], [0.22, 0.6 * h], [0.06, 0.68 * h], [0.08, 0.76 * h], [0.012, h]], FARBE.spitze, { seg: lod ? 4 : 7 });
}
/** Runder Giebel auf dem Dachstock: vorstehender Bogen, dahinter das Feld. */
function rundgiebel(b, x, y, r, z) {
  const { F, lod } = b;
  const { ton, zier, ziegel } = FARBE;
  const n = lod ? 7 : 14;
  F.extrude(arch(x, 2 * r, y, r, n), z - 0.3, z + 0.02, ziegel, { caps: 'fb' });
  F.extrude(arch(x, 2 * r + 0.06, y, r + 0.03, n), z + 0.02, z + 0.24, ton, { caps: 'f', holes: [arch(x, 2 * r - 0.52, y + 0.01, r - 0.27, n)], bottom: true });
  if (!lod) F.extrude(arch(x, 2 * r - 0.18, y, r - 0.09, n), z + 0.24, z + 0.3, zier, { caps: 'f', holes: [arch(x, 2 * r - 0.36, y + 0.01, r - 0.18, n)], bottom: true });
}
/** Rundes Bildnis: Ring, dunkler Grund und ein Kopf. */
function bildnis(b, x, y, r, z) {
  const { F, lod } = b;
  const { ton, zier, hellton } = FARBE;
  F.extrude(kreis(x, y, r, lod ? 8 : 14), z, z + 0.08, ton, { caps: 'f' });
  if (lod) return;
  flach(b, kreis(x, y, r * 0.72, 12), 0, 0, z + 0.096, zier);
  F.ball(x, y + r * 0.1, z + 0.1, r * 0.3, hellton, { ws: 7, hs: 5 });
  F.box(x, y - r * 0.56, z + 0.13, r * 0.72, r * 0.42, 0.08, hellton, { skip: 'k' });
}
/** Nische mit einem Herzog: zwei Säulen, ein Bogen, darunter die Konsole mit der Namenstafel. */
function nische(b, x, z) {
  const { F, lod } = b;
  const { creme, nische: tief, figur: farbe, dunkelstein, sprosse, gold, stein } = FARBE;
  const n = lod ? 4 : 10;
  b.at(x, 0, z, 0, () => {
    F.extrude(arch(0, 1.22, 12.45, 3.4, n), 0, 0.02, tief, NUR);
    F.extrude(arch(0, 1.86, 14.98, 1.32, n), 0, 0.5, creme, { caps: 'f', holes: [arch(0, 1.24, 14.99, 0.86, n)], bottom: true });
    for (const s of [-1, 1]) {
      F.cyl(s * 0.77, 12.45, 0.26, 0.15, 0.13, 2.1, creme, { seg: lod ? 5 : 8 });
      F.box(s * 0.77, 14.52, 0.25, 0.42, 0.46, 0.46, creme, { skip: 'k', bottom: true });
    }
    if (!lod) flach(b, [[-0.24, 0], [0.24, 0], [0.12, 0.42], [-0.12, 0.42]], 0, 16.26, 0.4, dunkelstein);
    F.box(0, 12.42, 0.3, 0.72, 0.6, 0.5, stein, { skip: 'kb' });
    figur(b, 0, 13.02, 0.3, 2.45, farbe, x > 0 ? 1 : -1);
    F.box(0, 12.12, 0.35, 2.2, 0.3, 0.7, dunkelstein, { skip: 'k', bottom: true });
    F.box(0, 11.55, 0.1, 1.5, 0.57, 0.2, sprosse, { skip: 'kt', bottom: true });
    if (!lod) for (const y of [11.92, 11.7]) F.rect(0, y, 0.212, 1.1, 0.07, gold);
    for (const s of [-1, 1]) F.frust(s * 0.88, 11.4, 0.22, 0.24, 0.2, 0.28, 0.44, 0.72, dunkelstein, { skip: 'kt', bottom: true });
  });
}

// ==== Der lange Bau ========================================================================================================================
function rumpf(b) {
  const { F, lod } = b;
  const { sockel, bosse, rosa, rosaband, weiss, ton, sims, schiefer, zink } = FARBE;
  const L = 2 * HALB;
  const lage = (y0, y1, vor, farbe, o = { skip: 'bt' }) => F.box(0, y0, -TIEF / 2, L + 2 * vor, y1 - y0, TIEF + 2 * vor, farbe, o);
  lage(0, H.sockel, 0.1, sockel, { skip: 'b' });
  lage(H.sockel, H.bosse, 0, bosse);
  lage(H.bosse, H.rosa, -0.06, rosa);
  lage(H.bosse - 0.05, H.bosse + 0.12, 0.06, sims, { bottom: true });
  lage(8.42, 8.86, -0.045, rosaband);
  lage(H.rosa - 0.05, H.gurt, 0.24, sims, { bottom: true });
  lage(H.gurt, H.fries, 0.06, ton);
  lage(H.fries - 0.06, H.fries + 0.1, 0.12, ton, { bottom: true });
  lage(H.fries + 0.1, H.weiss, 0, weiss);
  lage(H.weiss, H.sims, 0.08, ton, { bottom: true });
  lage(H.sims, 20.64, 0.02, FARBE.zier);
  lage(20.62, 20.86, 0.42, ton, { bottom: true });
  lage(20.86, H.traufe, 0.5, sims, { bottom: true });
  // das Schieferdach mit vier Walmen
  b.dach(() => {
    const [x, y, zv, zh] = [HALB + 0.3, H.traufe - 0.02, 0.3, -TIEF - 0.3];
    const [m, fx] = [-TIEF / 2, HALB - 7.2];
    F.quad([-x, y, zv], [x, y, zv], [fx, H.first, m], [-fx, H.first, m], schiefer);
    F.quad([x, y, zh], [-x, y, zh], [-fx, H.first, m], [fx, H.first, m], schiefer);
    F.tri([x, y, zv], [x, y, zh], [fx, H.first, m], schiefer);
    F.tri([-x, y, zh], [-x, y, zv], [-fx, H.first, m], schiefer);
    if (!lod) F.box(0, H.first - 0.06, m, 2 * fx + 0.2, 0.16, 0.24, zink);
  });
}
function fluegel(b, s) {
  const { F, lod } = b;
  const { ton, rosalinie } = FARBE;
  for (const a of ACHSEN) achse(b, s * a);
  for (let i = 0; i < 5; i++) zwischenfeld(b, s * (ACHSEN[i] + 2.05));
  const [x0, x1] = s > 0 ? [MITTE + 0.1, HALB - 0.95] : [-HALB + 0.95, -MITTE - 0.1];
  fries(b, x0, x1, H.gurt + 0.1, 0.84, 0.06);
  fries(b, x0, x1, H.weiss + 0.06, 0.82, 0.08);
  zahnschnitt(b, x0 - (s > 0 ? 0 : 0.9), x1 + (s > 0 ? 0.9 : 0), 0.02);
  // Aufsätze auf der Traufe, über jeder Achse einer
  for (const a of ACHSEN) {
    const x = s * a;
    F.box(x, H.traufe - 0.03, 0.24, 0.6, 0.32, 0.34, ton, { skip: 'b' });
    F.extrude([[-0.26, 0.28], [0.26, 0.28], [0.17, 0.62], [0.24, 0.84], [0.1, 1.08], [-0.1, 1.08], [-0.24, 0.84], [-0.17, 0.62]].map(([p, q]) => [x + p, H.traufe + q]), 0.12, 0.34, ton);
  }
  if (!lod) for (let i = 0; i < 6; i++) rahmen(b, s * ACHSEN[i] - 1.72, s * ACHSEN[i] + 1.72, 4.5, 8.28, -0.048, 0.06, rosalinie);
  // Ecke außen: unten Buckelsteine, oben ein Schmuckpfeiler, vorn auf der Traufe ein Türmchen
  eckpfeiler(b, s * (HALB - 0.47), 0, s);
  pfeiler(b, s * (HALB - 0.42), H.fries + 0.1, H.weiss, 0.82, 0, 0.2, FARBE.gold);
  tuermchen(b, s * (HALB - 0.5), H.traufe - 0.02, -0.5);
}

// ==== Der Mittelbau ========================================================================================================================
/** Seitenfeld: unten das Bogenfenster im hellen Rahmen, oben der Herzog in seiner Nische und ein Bildnis. */
function seitenfeld(b, s) {
  const { F, G, lod } = b;
  const { creme, glas, sprosse, linie, ton, blau, weiss, hellton, sims } = FARBE;
  const x = s * 4.36;
  const n = lod ? 5 : 12;
  spitzstein(b, x, 2.75, 1.7, 1.16, 0.004, 0.16, hellton);
  F.extrude(arch(x, 2.5, 4.42, 3.64, n), -0.06, 0.12, creme, { caps: 'f', holes: [arch(x, 1.66, 4.6, 3.08, n)] });
  G.extrude(arch(x, 1.68, 4.58, 3.11, n), -0.05, -0.02, glas, { ...NUR, licht: b.brennt(x, 5) });
  F.rect(x, 4.6, 0.02, 0.14, 2.96, creme);
  if (!lod) {
    for (const y of [5.4, 6.2, 6.86]) F.rect(x, y, 0.002, 1.62, 0.05, sprosse);
    flach(b, [[-0.42, 0], [0.42, 0], [0.12, 0.2], [0, 0.52], [-0.12, 0.2]], x, 8.03, 0.1, creme);
  }
  F.box(x, 4.26, 0.1, 2.7, 0.16, 0.3, sims, { skip: 'k', bottom: true });
  nische(b, x, 0);
  bildnis(b, x, 17.85, 0.5, 0);
  if (lod) return;
  rahmen(b, x - 1.45, x + 1.45, 10.66, 19.14, 0.012, 0.06, linie);
  rahmen(b, x - 0.82, x + 0.82, 17.05, 18.66, 0.012, 0.05, linie);
  F.extrude(raute(x, 11, 0.62, 0.62), 0, 0.012, linie, { ...NUR, holes: [raute(x, 11, 0.4, 0.4)] });
  for (const q of [-1.14, 1.14]) F.rect(x + q, 10.8, 0.011, 0.34, 1.3, linie);
  // die Jahreszahl im Gesims: 1419 gegründet, 1867 der Neubau
  F.rect(x, 19.98, 0.094, 0.94, 0.36, blau);
  for (const q of [-0.92, 0.92]) F.rect(x + q, 20, 0.094, 0.52, 0.32, weiss);
  for (const [i, z] of [...(s < 0 ? '1419' : '1867')].entries()) ziffer(b, x - 0.3 + i * 0.2, 20.04, 0.106, z);
  F.rect(x, 19.9, 0.086, 2.7, 0.05, ton);
}
// Ziffern aus schmalen Strichen: waagrecht oben, Mitte, unten, senkrecht links oben, links unten, rechts oben, rechts unten
const STRICHE = { 1: [5, 6], 4: [1, 3, 5, 6], 6: [0, 1, 2, 3, 4, 6], 7: [0, 5, 6], 8: [0, 1, 2, 3, 4, 5, 6], 9: [0, 1, 2, 3, 5, 6] };
function ziffer(b, x, y, z, zahl) {
  const [w, h, t] = [0.12, 0.24, 0.035];
  for (const i of STRICHE[zahl]) {
    if (i < 3) b.F.rect(x, y + (h - t) * [1, 0.5, 0][i], z, w, t, FARBE.creme);
    else b.F.rect(x + (i > 4 ? 1 : -1) * (w / 2 - t / 2), y + (i % 2 ? h / 2 : 0), z + 0.004, t, h / 2, FARBE.creme);
  }
}
/** Das große Bogenfenster der Aula. */
function aulafenster(b) {
  const { F, G, lod } = b;
  const { ton, creme, glas, linie, sims } = FARBE;
  const n = lod ? 6 : 14;
  const rot = mix(ton, LACK.weinrot, 0.45);
  F.extrude(arch(0, 3.4, 12.4, 6.1, n), 0, 0.03, creme, NUR);
  F.extrude(arch(0, 2.36, 12.4, 5.5, n), -0.02, 0.14, rot, { caps: 'f', holes: [arch(0, 1.96, 12.42, 5.28, n)] });
  G.extrude(arch(0, 1.98, 12.41, 5.3, n), 0.03, 0.05, glas, { ...NUR, licht: b.brennt(0, 14) });
  for (const s of [-1, 1]) F.box(s * 0.36, 13.25, 0.08, 0.12, 3.36, 0.08, creme, { skip: 'kb' });
  for (const y of lod ? [14.9] : [14.9, 15.65, 16.6]) F.rect(0, y, 0.125, 1.94, 0.1, creme);
  if (!lod) {
    F.extrude(kreis(0, 17.08, 0.3, 10), 0.05, 0.1, creme, { caps: 'f', holes: [kreis(0, 17.08, 0.2, 10)] });
    for (const w of [0.5, 1.57, 2.64]) F.rod([Math.cos(w) * 0.3, 17.08 + Math.sin(w) * 0.3, 0.08], [Math.cos(w) * 0.92, 16.7 + Math.sin(w) * 0.92, 0.08], 0.045, creme, { seg: 4 });
    F.extrude(arch(0, 3.56, 12.7, 5.98, n), 0.0, 0.036, linie, { ...NUR, holes: [arch(0, 3.42, 12.71, 5.9, n)] });
    for (const s of [-1, 1]) rahmen(b, s * 1.7 - 0.28, s * 1.7 + 0.28, 12.75, 16.2, 0.042, 0.05, linie);
  }
  // die Brüstung mit ihren drei Kreisen
  F.box(0, 12.42, 0.1, 1.94, 0.82, 0.12, creme, { skip: 'kb' });
  for (const x of [-0.64, 0, 0.64]) flach(b, kreis(x, 12.82, 0.25, lod ? 6 : 10), 0, 0, 0.174, sims);
  F.box(0, 12.14, 0.22, 2.9, 0.26, 0.44, sims, { skip: 'k', bottom: true });
}
/** Das Portal: zwei Säulen, darüber die Galerie mit fünf Fenstern und der runde Giebel aus Stein. */
function portal(b) {
  const { F, G, lod } = b;
  const { bosse, ton, stein, dunkelstein, creme, tuer, glas, gold, sockel, sims, hellton } = FARBE;
  const n = lod ? 6 : 14;
  const V = 0.95; // so weit steht es vor der Wand
  // vier Stufen
  for (let i = 0; i < 4; i++) F.box(0, 0, 0.6 + (4 - i) * 0.22, 5.5 + (3 - i) * 0.3, 0.16 * (i + 1), 1.2 + (4 - i) * 0.44 - 0.6, sockel, { skip: 'kb' });
  // roter Torbau mit der tiefen Bogentür
  F.extrude(outward([[-2.7, H.sockel], [2.7, H.sockel], [2.7, 6.72], [-2.7, 6.72]]), 0, V, bosse, { caps: 'f', holes: [arch(0, 3.2, H.sockel + 0.001, 5.46, n)] });
  F.extrude(arch(0, 4.1, H.sockel, 5.9, n), V, V + 0.07, ton, { caps: 'f', holes: [arch(0, 3.2, H.sockel + 0.002, 5.46, n)] });
  G.extrude(arch(0, 3.22, 4.52, 1.6, n), 0.2, 0.24, glas, { ...NUR, licht: b.brennt(0, 5) });
  F.rect(0, H.sockel, 0.24, 3.2, 3.62, tuer);
  F.box(0, 4.2, 0.3, 3.2, 0.34, 0.2, tuer, { skip: 'k', bottom: true });
  for (const x of [-1.04, 0, 1.04]) {
    G.rect(x, 1.9, 0.262, 0.66, 2.1, glas, { licht: b.brennt(0, 2) });
    if (!lod) { rahmen(b, x - 0.46, x + 0.46, H.sockel + 0.1, 4.12, 0.256, 0.06, FARBE.sprosse); for (const y of [0.95, 1.15, 1.35]) F.rect(x, y, 0.258, 0.66, 0.06, FARBE.sprosse); }
  }
  if (!lod) {
    for (let i = 1; i < 8; i++) { const w = (i * Math.PI) / 8; F.rod([Math.cos(w) * 0.32, 4.54 + Math.sin(w) * 0.32, 0.28], [Math.cos(w) * 1.52, 4.54 + Math.sin(w) * 1.52, 0.28], 0.035, tuer, { seg: 4 }); }
    F.extrude(arch(0, 0.66, 4.53, 0.33, 8), 0.24, 0.32, tuer, { caps: 'f' });
    for (const s of [-1, 1]) F.box(s * 1.9, 4.15, V + 0.1, 0.52, 0.34, 0.2, creme, { skip: 'k', bottom: true });
    // die beiden Laternen
    for (const s of [-1, 1]) { F.box(s * 1.92, 3.02, V + 0.22, 0.24, 0.5, 0.24, FARBE.sprosse, { bottom: true }); F.box(s * 1.92, 3.1, V + 0.22, 0.27, 0.32, 0.27, creme, { skip: 'tb' }); F.box(s * 1.92, 2.75, V + 0.1, 0.06, 0.3, 0.2, FARBE.sprosse, { skip: 'k', bottom: true }); }
  }
  // die Säulen auf ihren Postamenten
  for (const s of [-1, 1]) {
    const x = s * 2.46;
    F.box(x, 0.6, 1.24, 0.74, 0.76, 0.74, dunkelstein, { skip: 'b' });
    F.cyl(x, 1.36, 1.24, 0.3, 0.26, 4.66, stein, { seg: lod ? 6 : 12 });
    if (!lod) for (const y of [1.36, 2.96]) F.cyl(x, y, 1.24, 0.35, 0.35, 0.14, stein, { seg: 10 });
    F.frust(x, 6.02, 1.24, 0.5, 0.5, 0.76, 0.76, 0.7, creme, { bottom: true });
    // oben ein Pfeiler
    F.box(x, 7.36, 0.8, 0.66, 1.95, 0.9, stein, { skip: 'kb' });
  }
  // Gebälk mit der goldenen Inschrift
  F.box(0, 6.72, V / 2 + 0.02, 5.4, 0.44, V + 0.04, creme, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.box(s * 2.46, 6.72, 0.82, 0.8, 0.44, 1.6, creme, { skip: 'k', bottom: true });
  F.box(0, 7.16, 0.82, 5.9, 0.22, 1.64, sims, { skip: 'k', bottom: true });
  if (!lod) for (const [x, w] of [[-1.42, 1.1], [-0.24, 1], [0.86, 0.94], [1.68, 0.5]]) F.rect(x, 6.86, V + 0.052, w, 0.17, gold);
  // die Galerie
  F.box(0, 7.36, 0.42, 4.3, 1.96, 0.84, ton, { skip: 'kbt' });
  F.box(0, 7.5, 0.43, 4.24, 1.36, 0.86, stein, { skip: 'k', bottom: true });
  for (let i = -2; i < 3; i++) G.rect(i * 0.82, 7.62, 0.872, 0.6, 1.12, glas, { licht: b.brennt(i, 8) });
  if (!lod) for (const x of [-1.23, -0.41, 0.41, 1.23]) F.box(x, 7.56, 0.92, 0.18, 1.26, 0.12, stein, { skip: 'kb' });
  F.box(0, 9.28, 0.8, 5.94, 0.3, 1.6, sims, { skip: 'k', bottom: true });
  // der runde Giebel, in der Mitte der Bischof
  const oval = (r, y) => arch(0, 2 * r, y, r, n).map(([p, q]) => [p, 9.56 + (q - 9.56) * 0.9]);
  F.extrude(oval(2.72, 9.56), 0, 0.9, stein, { caps: 'f' });
  F.extrude(oval(2.76, 9.56), 0.02, 1.36, dunkelstein, { caps: 'f', holes: [oval(2.22, 9.57)], bottom: true });
  F.extrude(kreis(0, 10.52, 0.76, lod ? 8 : 16), 0.9, 1, creme, { caps: 'f' });
  if (lod) return;
  flach(b, kreis(0, 10.52, 0.62, 14), 0, 0, 1.016, stein);
  F.ball(0, 10.68, 1.04, 0.17, creme, { ws: 7, hs: 5 });
  F.tri([-0.15, 10.8, 1.08], [0.15, 10.8, 1.08], [0, 11.08, 1.05], creme);
  F.box(0, 10.06, 1.06, 0.62, 0.46, 0.14, creme, { skip: 'k' });
  for (const s of [-1, 1]) for (const [p, q, g] of [[1.12, 9.94, 0.44], [1.5, 9.84, 0.36], [1.12, 10.5, 0.36]]) flach(b, raute(s * p, q, g, g * 1.2), 0, 0, 0.916, hellton);
  F.extrude(arch(0, 0.98, 11.98, 0.68, 8), 1, 1.26, dunkelstein, { caps: 'fb' });
  for (const s of [-1, 1]) F.extrude(kreis(s * 2.76, 9.86, 0.27, 8), 0.7, 1.42, dunkelstein, { caps: 'f' });
}
/** Zwei oder drei Bogenfenster nebeneinander im Dachstock. xs: ihre Mitten. */
function reihe(b, xs, y, w, h) {
  const { F, G, lod } = b;
  const { ton, glas, sprosse } = FARBE;
  const n = lod ? 3 : 8;
  for (const x of xs) {
    F.extrude(arch(x, w + 0.34, y, h + 0.17, n), 0.004, lod ? 0.05 : 0.16, ton, { caps: 'f', sides: !lod, holes: lod ? [] : [arch(x, w, y + 0.01, h - 0.01, n)] });
    G.extrude(arch(x, w + 0.01, y + 0.005, h, n), 0.05, 0.066, glas, { ...NUR, licht: b.brennt(x, y) });
    if (!lod) { for (const t of [0.24, 0.48, 0.72]) F.rect(x, y + h * t, 0.076, w, 0.035, sprosse); F.rect(x, y + 0.02, 0.08, 0.035, h - 0.2, sprosse); }
  }
}
function dachstock(b) {
  const { F, lod } = b;
  const { ziegel, ton, weiss, linie, zink, sims, tafel, zier, hellton, blau, gold, rot, stein } = FARBE;
  const [T, y0] = [6, H.traufe - 0.02];
  // drei Türme aus Backstein, die Mitte höher, hinten bis ins Dach, oben runde Blechdächer
  for (const s of [-1, 1]) {
    F.box(s * 4.7, y0, -T / 2, 4.16, 24.58 - y0, T, ziegel, { skip: 'b' });
    b.dach(() => F.extrude(arch(s * 4.36, 3.2, 24.56, 1.56, lod ? 6 : 12), -T + 0.02, -0.29, zink, { caps: 'b' }));
  }
  F.box(0, y0, -T / 2 + 0.02, 5.36, 26.36 - y0, T, ziegel, { skip: 'b' });
  b.dach(() => F.extrude(arch(0, 3.84, 26.34, 1.88, lod ? 6 : 12), -T + 0.04, -0.27, zink, { caps: 'b' }));
  for (const s of [-1, 1]) {
    const x = s * 4.36;
    F.rect(x, y0, 0.012, 2.64, 24.28 - y0, weiss);
    if (!lod) {
      rahmen(b, x - 1.3, x + 1.3, y0 + 0.02, 24.26, 0.024, 0.06, linie);
      // Netz aus feinen Linien über den Fenstern
      for (const q of [-0.9, -0.45, 0, 0.45, 0.9]) flach(b, raute(x + q, 23.92, 0.36, 0.42), 0, 0, 0.026, linie);
    }
    reihe(b, [x - 0.51, x + 0.51], y0 + 0.03, 0.72, 2.32);
    pfeiler(b, s * 6.38, y0, 23.86, 0.74, 0, 0.16);
    F.frust(s * 6.38, 23.86, 0.1, 0.74, 0.24, 0.9, 0.36, 0.56, hellton, { skip: 'kb' });
    F.box(s * 4.75, 24.42, 0.06, 4.24, 0.18, 0.36, sims, { bottom: true });
    rundgiebel(b, x, 24.6, 1.6, 0.02);
    // die Muschel mit dem Bildnis eines Gelehrten
    if (!lod) for (let i = 1; i < 9; i++) { const w = (i * Math.PI) / 9; F.rod([x + Math.cos(w) * 0.5, 24.66 + Math.sin(w) * 0.5, 0.06], [x + Math.cos(w) * 1.28, 24.66 + Math.sin(w) * 1.24, 0.06], 0.07, zier, { seg: 4 }); }
    bildnis(b, x, 24.62, 0.53, 0.26);
    kugelspitze(b, x, 26.2, -0.05, 1.72);
    tuermchen(b, s * 6.38, 24.58, -0.36);
    pfeiler(b, s * 2.36, y0, 25.62, 0.74, 0.02, 0.18);
    F.frust(s * 2.36, 25.62, 0.13, 0.74, 0.26, 0.92, 0.4, 0.6, hellton, { skip: 'kb' });
    tuermchen(b, s * 2.36, 26.36, -0.36);
  }
  b.at(0, 0, 0.02, 0, () => {
    F.rect(0, 22, 0.012, 3.26, 3.44, weiss);
    if (!lod) {
      rahmen(b, -1.6, 1.6, 22.02, 25.4, 0.024, 0.06, linie);
      for (const q of [-1.3, -0.85, 0, 0.85, 1.3]) flach(b, raute(q, 24.98, 0.36, 0.5), 0, 0, 0.026, linie);
    }
    for (const q of [-0.5, 0.5]) F.extrude(kreis(q, 24.98, 0.17, 8), 0.012, 0.07, ton, { caps: 'f' });
    reihe(b, [-0.99, 0, 0.99], 22.02, 0.7, 2.44);
    F.box(0, 21.84, 0.1, 3.7, 0.18, 0.3, sims, { skip: 'k', bottom: true });
    F.rect(0, 25.5, 0.03, 3.3, 0.62, ton);
    if (!lod) for (let i = -4; i < 5; i++) flach(b, raute(i * 0.36, 25.8, 0.3, i % 2 ? 0.3 : 0.46), 0, 0, 0.044, zier);
    F.box(0, 26.2, 0.06, 5.7, 0.2, 0.44, sims, { bottom: true });
    rundgiebel(b, 0, 26.4, 1.92, 0.02);
    // das Wappen von Mecklenburg, links und rechts gehalten von Stier und Greif
    F.box(0, 26.62, 0.14, 0.74, 0.86, 0.12, hellton, { skip: 'k' });
    F.box(0, 27.48, 0.14, 0.5, 0.26, 0.14, ton, { skip: 'k' });
    if (!lod) {
      for (const [p, q, c] of [[-0.24, 27.1, gold], [0, 27.1, rot], [0.24, 27.1, blau], [-0.24, 26.7, blau], [0, 26.7, gold], [0.24, 26.7, rot]]) F.rect(p, q, 0.212, 0.2, 0.32, c);
      for (const s of [-1, 1]) { F.box(s * 0.62, 26.6, 0.13, 0.3, 0.62, 0.2, ton, { skip: 'k' }); F.ball(s * 0.6, 27.36, 0.16, 0.17, ton, { ws: 6, hs: 4 }); F.rod([s * 0.62, 27.05, 0.2], [s * 0.38, 27.14, 0.24], 0.06, ton, { seg: 4 }); }
    }
    kugelspitze(b, 0, 28.3, -0.05, 1.72);
    // die Inschrift der Stiftung
    F.box(0, 20.04, 0.14, 2.86, 1.52, 0.2, tafel, { skip: 'k', bottom: true });
    if (!lod) for (const [y, w] of [[21.16, 1.5], [20.86, 2.3], [20.56, 2.3], [20.26, 2.3]]) F.rect(0, y, 0.252, w, 0.1, gold);
    if (!lod) F.box(0, 21.5, 0.16, 3.06, 0.12, 0.3, stein, { skip: 'k', bottom: true });
  });
}
function mittelbau(b) {
  const { F, lod } = b;
  const { sockel, bosse, rosa, rosaband, weiss, ton, zier, hellton, sims, linie } = FARBE;
  const lage = (y0, y1, vor, farbe, o = {}) => F.box(0, y0, -VOR / 2 + vor / 2, 2 * MITTE + 2 * vor, y1 - y0, VOR + vor, farbe, { skip: 'kbt', ...o });
  lage(0, H.sockel, 0.1, sockel, { skip: 'kb' });
  lage(H.sockel, H.bosse, 0, bosse);
  lage(H.bosse, H.rosa, -0.06, rosa);
  lage(8.42, 8.86, -0.045, rosaband);
  lage(H.rosa - 0.05, H.gurt, 0.24, sims, { skip: 'k', bottom: true });
  lage(H.gurt, H.fries, 0.06, ton);
  lage(H.fries - 0.06, H.fries + 0.1, 0.12, ton, { skip: 'k', bottom: true });
  lage(H.fries + 0.1, H.weiss, 0, weiss);
  lage(H.weiss, H.sims, 0.08, ton, { skip: 'k', bottom: true });
  lage(H.sims, 20.64, 0.04, zier);
  for (const s of [-1, 1]) {
    // das Gesims läuft nur links und rechts, in der Mitte steht die Inschrift
    F.box(s * 4.68, 20.62, -0.2, 4.98, 0.24, 1.44, ton, { bottom: true });
    F.box(s * 4.7, 20.86, -0.18, 5.12, H.traufe - 20.86, 1.6, sims, { bottom: true });
    eckpfeiler(b, s * 6.33, 0, s);
    pfeiler(b, s * 6.38, H.fries + 0.1, H.weiss, 0.82, 0, 0.22, s < 0 ? FARBE.rot : FARBE.gold);
    pfeiler(b, s * 2.36, H.fries + 0.1, H.weiss, 0.76, 0, 0.18, s < 0 ? FARBE.nische : FARBE.blau);
    for (const x of [6.38, 2.36]) spitzstein(b, s * x, 19.92, 0.7, 0.7, 0.084, 0.16, hellton);
    fries(b, s * 4.36 - 1.5, s * 4.36 + 1.5, H.gurt + 0.1, 0.84, 0.06);
    bildnis(b, s * 4.36, 9.9, 0.46, 0.18);
    seitenfeld(b, s);
  }
  if (!lod) for (const s of [-1, 1]) F.rect(s * 1.85, 10.6, 0.012, 0.06, 8.6, linie);
  aulafenster(b);
  portal(b);
  dachstock(b);
}

// ==== Die rechte Seite =====================================================================================================================
/** Schmalseite zur Kröpeliner Straße: in der Mitte eine Fensterachse, links und rechts je ein Herzog in seiner Nische. */
function schmalseite(b) {
  const { F, lod } = b;
  const { linie, rosalinie, hellton, ziegel, zink, sims } = FARBE;
  const halb = TIEF / 2;
  achse(b, 0);
  for (const s of [-1, 1]) {
    pfeiler(b, s * 1.78, H.fries + 0.1, H.weiss, 0.66, 0, 0.16, FARBE.gold);
    F.box(s * 1.78, H.sockel, 0.12, 0.8, 8.55 - H.sockel, 0.24, FARBE.bosse, { skip: 'kb' });
    F.box(s * 1.78, 8.55, 0.14, 0.76, 0.42, 0.28, FARBE.creme, { skip: 'kbt' });
    const x = s * 4.38;
    nische(b, x, 0);
    bildnis(b, x, 17.7, 0.46, 0);
    spitzstein(b, s * 1.78, 19.9, 0.64, 0.64, 0.084, 0.14, hellton);
    eckpfeiler(b, s * (halb - 0.47), 0, s);
    pfeiler(b, s * (halb - 0.42), H.fries + 0.1, H.weiss, 0.82, 0, 0.2, FARBE.gold);
    if (lod) continue;
    rahmen(b, x - 1.9, x + 1.9, 10.66, 19.12, 0.012, 0.06, linie);
    F.rect(x, 16.86, 0.011, 3.6, 0.05, linie);
    for (const q of [-1.36, 1.36]) {
      F.rect(x + q * 0.88, 10.8, 0.011, 0.05, 8.2, linie);
      F.extrude(raute(x + q * 1.12, 14.6, 0.44, 0.56), 0, 0.012, linie, { ...NUR, holes: [raute(x + q * 1.12, 14.6, 0.28, 0.36)] });
      for (const [y, w, h] of [[11.5, 0.42, 0.6], [12.2, 0.56, 0.7], [12.95, 0.3, 0.6], [17.7, 0.44, 0.6], [18.3, 0.52, 0.5]]) flach(b, raute(x + q * 1.12, y, w, h), 0, 0, 0.013, linie);
    }
    // unten leere Felder im rosa Putz
    for (const q of [-1.24, 0, 1.24]) rahmen(b, x + q - 0.56, x + q + 0.56, 4.6, 8.24, -0.048, 0.05, rosalinie);
  }
  for (const [x0, x1] of [[-halb + 0.95, -1.45], [-1.4, 1.4], [1.45, halb - 0.95]]) { fries(b, x0, x1, H.gurt + 0.1, 0.84, 0.06); fries(b, x0, x1, H.weiss + 0.06, 0.82, 0.08); }
  zahnschnitt(b, -halb, halb, 0.02);
  // auf der Traufe der kleine Giebel zwischen zwei Türmchen, hinten an der Ecke noch eines
  F.box(0, H.traufe - 0.02, -0.5, 4.5, 0.6, 1, ziegel, { skip: 'b' });
  F.box(0, 21.6, -0.5, 2.9, 0.16, 1.1, sims, { bottom: true });
  rundgiebel(b, 0, 21.74, 1.24, -0.02);
  b.dach(() => F.extrude(arch(0, 2.44, 21.72, 1.2, lod ? 6 : 12), -2, -0.31, zink, { caps: 'b' }));
  kugelspitze(b, 0, 22.98, -0.1, 1.3);
  for (const s of [-1, 1]) tuermchen(b, s * 1.82, 21.61, -0.5);
  tuermchen(b, halb - 0.5, H.traufe - 0.02, -0.5);
}

export const universitaetRostock = klinker(quader(bauwerk(46.8, 13.2, 22.1, b => b.xf([0, 0, -1.2], [0, 0, 0], S, () => {
  rumpf(b);
  for (const s of [-1, 1]) fluegel(b, s);
  b.at(0, 0, VOR, 0, () => mittelbau(b));
  b.at(HALB, 0, -TIEF / 2, Math.PI / 2, () => schmalseite(b));
})), FARBE.bosse), FARBE.ziegel);
