// Eisenach, das Stadtschloss am Markt hinter dem Georgsbrunnen: unten Sandstein, darüber zwei gelbe Stockwerke, in der Mitte drei breite
// Fenster zwischen weißen Pfeilern, oben Schieferdach mit Gauben, Brüstung und der runde Aussichtsturm mit seinem goldenen Zeichen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Vorderwand steht bei z = 0, rechts um die Ecke geht die Marktgasse ab.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { strebe } from './ortsbild-fritzlar.js';
import { beidseits, flach, leiste, oval } from './ortsbild-landsberg.js';
import { bruestung } from './ortsbild-graz.js';

const FARBE = {
  sand: mix(STEIN.sandstein, STEIN.hellsand, 0.3), fuge: mix(STEIN.sandstein, HOLZ.eiche, 0.55), rand: mix(STEIN.gelbsand, STEIN.sandstein, 0.45), relief: mix(STEIN.hellsand, STEIN.gelbsand, 0.3), nische: mix(STEIN.sandstein, STEIN.bruch, 0.6), alt: mix(STEIN.bruch, STEIN.schiefer, 0.4),
  gelb: mix(mix(PUTZ.ocker[2], PUTZ.ocker[0], 0.35), PUTZ.bunt[1], 0.4), lisene: mix(mix(PUTZ.ocker[2], PUTZ.ocker[0], 0.1), PUTZ.bunt[1], 0.3), weiss: mix(FASSADE.frost, FASSADE.weiss, 0.4), grau: mix(FASSADE.alu, FASSADE.kalk, 0.35), fluegel: FASSADE.weiss,
  sims: mix(FASSADE.zink, FASSADE.muschel, 0.6), stein: mix(FASSADE.kalk, FASSADE.travertin, 0.4), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), tief: mix(DUNKEL, HOLZ.schwarz, 0.25), tuer: mix(LACK.taube, LACK.salbei, 0.45),
  schiefer: mix(mix(DECKE.schiefer, LACK.kornblume, 0.2), P.ink, 0.34), rinne: mix(DECKE.zinn, FASSADE.blech, 0.4), eisen: mix(P.darkMetal, P.ink, 0.5), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen --------------------------------------------------------------------------------------------------------
const [W, D, M, VOR] = [22.85, 18, 5.6, 0.15]; // halbe Breite, Tiefe, halbe Breite der Mitte und wie weit sie vorspringt
const [GURT, KRANZ, ATTIKA, KNICK, FIRST] = [5.72, 12.6, 14.15, 16.5, 19.5]; // über dem Erdgeschoss, unter dem Gesims, Dachkante, Dachknick, oben
const ACHSEN = [20.67, 18.61, 16.55, 14.45, 12.43, 10.37, 8.31]; // die Fenster eines Flügels, von außen nach innen
const PORTAL = ACHSEN[3];
const SEITE = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 1.92); // die acht Fenster um die Ecke
const [TX, TZ] = [0, -7.9]; // hier steht der Turm

/** Der Grundriss, vorn und hinten um z, an den Seiten um x eingerückt. */
const grund = (x, z = x) => [[-W + x, -D + z], [W - x, -D + z], [W - x, -z], [-W + x, -z]];
/** Ein Band rund um das ganze Haus. */
const rundum = (b, y0, y1, vor, farbe) => loft(b.F, [[grund(0.08), y0], [grund(-vor), y0], [grund(-vor), y1], [grund(0.08), y1]], farbe, { top: false });

// ---- Fenster und Wände ------------------------------------------------------------------------------------------------------------------
/** Fenster mit zwei Flügeln, unten bei y. rahmen: seine Farbe, 0: Es hat keinen eigenen. */
function fenster(b, x, y, w, h, rahmen) {
  const { F, G, lod } = b;
  const { fluegel, glas, sims } = FARBE;
  if (rahmen) F.box(x, y - 0.14, 0.02, w + 0.28, h + 0.28, 0.06, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, 0.062, w, h, fluegel);
  const licht = b.brennt(x, y);
  const k = y + h * 0.66; // hier sitzt das Querholz
  for (const s of [-1, 1]) {
    if (lod) { G.rect(x + s * w * 0.235, y + 0.07, 0.076, w * 0.39, h - 0.14, glas, { licht }); continue; }
    G.rect(x + s * w * 0.235, y + 0.07, 0.076, w * 0.39, k - y - 0.12, glas, { licht });
    G.rect(x + s * w * 0.235, k + 0.05, 0.076, w * 0.39, y + h - k - 0.12, glas, { licht });
    F.rect(x + s * w * 0.235, y + h * 0.31, 0.088, w * 0.39, 0.05, fluegel);
  }
  if (rahmen && !lod) F.box(x, y - 0.2, 0.07, w + 0.36, 0.08, 0.14, sims, { skip: 'k', bottom: true });
}
/** Zwei Fenster in einem Rahmen. */
function doppelt(b, x, y, h, rahmen) {
  b.F.box(x, y - 0.14, 0.02, 2.2, h + 0.28, 0.06, rahmen, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) fenster(b, x + s * 0.52, y, 0.86, h, 0);
  if (!b.lod) b.F.box(x, y - 0.2, 0.07, 2.28, 0.08, 0.14, FARBE.sims, { skip: 'k', bottom: true });
}
/** Streifen aus behauenen Blöcken zwischen den Fenstern im Erdgeschoss. */
function bloecke(b, x, w) {
  const { F, lod } = b;
  F.box(x, 0.66, 0.03, w, 4.42, 0.06, FARBE.sand, { skip: 'ktb' });
  if (!lod) for (let i = 1; i < 9; i++) F.rect(x, 0.66 + i * 0.49, 0.071, w, 0.045, FARBE.fuge);
}
/** Senkrechter Streifen über beide Stockwerke, dazu sein Stück über dem Gesims. */
function pfeiler(b, x, w, farbe) {
  b.F.box(x, 6.2, 0.02, w, KRANZ - 6.2, 0.08, farbe, { skip: 'ktb' });
  b.F.box(x, 13.4, 0.02, w, ATTIKA - 13.4, 0.08, farbe, { skip: 'ktb' });
}
/** Die beiden gelben Stockwerke über jedem Fenster. */
function stockwerke(b, x) {
  fenster(b, x, 7, 0.94, 2.12, FARBE.grau);
  fenster(b, x, 10.68, 0.94, 1.66, FARBE.grau);
}
/** Fenster im Erdgeschoss mit seinem Gewände aus Sandstein und dem glatten Feld darunter. */
function unten(b, x) {
  fenster(b, x, 2.3, 0.94, 1.96, FARBE.rand);
  if (!b.lod) b.F.box(x, 0.92, 0.01, 0.98, 0.84, 0.04, FARBE.relief, { skip: 'k', bottom: true });
}
/** Dachgaube mit kleinem Giebel. */
function gaube(b, x) {
  const { F, lod } = b;
  const { sims, schiefer } = FARBE;
  b.at(x, 0, -0.3, 0, () => {
    F.box(0, ATTIKA + 0.1, -0.75, 1.36, 1.72, 1.5, sims, { skip: 'kb' });
    fenster(b, 0, 14.55, 0.8, 1.26, 0);
    F.extrude([[-0.88, 15.95], [0.88, 15.95], [0.88, 16.08], [0, 16.56], [-0.88, 16.08]], -1.2, 0.14, sims, { caps: 'f' });
    b.dach(() => F.extrude([[-0.98, 16.03], [0, 16.57], [0.98, 16.03], [0.98, 16.14], [0, 16.7], [-0.98, 16.14]], -1.9, 0.2, schiefer));
    if (!lod) F.box(0, 15.93, 0.08, 1.8, 0.06, 0.2, sims, { skip: 'kt', bottom: true });
  });
}
/** Laterne an ihrem eisernen Arm. */
function laterne(b, x) {
  const { F, G, lod } = b;
  if (lod) return;
  F.box(x, 4.55, 0.3, 0.05, 0.05, 0.5, FARBE.eisen, { bottom: true });
  F.box(x, 4.38, 0.5, 0.3, 0.07, 0.3, FARBE.eisen, { bottom: true });
  G.box(x, 4.08, 0.5, 0.2, 0.3, 0.2, FASSADE.licht, { skip: 't', bottom: true, licht: true });
}
/** Fallrohr vom Dach bis zum Boden. */
const fallrohr = (b, x) => b.F.cyl(x, 0.1, 0.2, 0.075, 0.075, ATTIKA - 0.1, FARBE.rinne, { seg: b.lod ? 4 : 7 });

// ---- Die Portale ------------------------------------------------------------------------------------------------------------------------
/** Nische neben dem Portal: zwei Pfeiler, der runde Bogen mit der Muschel und oben eine Urne. */
function nische(b, x) {
  const { F, lod } = b;
  const { sand, nische: dunkel, alt, relief } = FARBE;
  const n = lod ? 4 : 10;
  b.at(x, 0, 0, 0, () => {
    const loch = arch(0, 0.84, 0.5, 3.28, n);
    F.extrude(arch(0, 1.26, 0, 3.98, n), 0, 0.36, sand, { caps: 'f', holes: [loch] });
    F.extrude(loch, 0, 0.085, dunkel, FLACH);
    F.extrude([...arch(0, 1.42, 3.36, 0.71, n).slice(2), ...arch(0, 0.9, 3.36, 0.45, n).slice(2).reverse()], 0.3, 0.5, alt, { caps: 'f' });
    loft(F, [[circle(0.26, lod ? 5 : 9, 0, 0.2), 4], [circle(0.12, lod ? 5 : 9, 0, 0.2), 4.2], [circle(0.24, lod ? 5 : 9, 0, 0.2), 4.42], [circle(0.18, lod ? 5 : 9, 0, 0.2), 4.62], [circle(0.05, lod ? 5 : 9, 0, 0.2), 4.72], [circle(0.02, lod ? 5 : 9, 0, 0.2), 5]], alt, { bottom: true });
    if (lod) return;
    for (const s of [-1, 1]) F.box(s * 0.53, 3.2, 0.38, 0.26, 0.14, 0.12, relief, { skip: 'k', bottom: true });
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) flach(b, [[0, 0], [Math.sin(a - 0.13) * 0.38, Math.cos(a - 0.13) * 0.38], [Math.sin(a + 0.13) * 0.38, Math.cos(a + 0.13) * 0.38]], 0, 3.36, 0.1, sand);
  });
}
/** Streifen auf einem flachen Bogen, so breit wie d. Der Bogen ist w breit, sein Scheitel liegt bei y. */
function bogenband(w, y, stich, d, n) {
  const r = (w * w) / 8 / stich + stich / 2;
  const a = Math.asin(w / 2 / r);
  const kreis = (q, i) => { const t = a - (2 * a * i) / n; return [q * Math.sin(t), y - r + q * Math.cos(t)]; };
  const reihe = Array.from({ length: n + 1 }, (_, i) => i);
  return outward([...reihe.map(i => kreis(r + d, i)), ...reihe.map(i => kreis(r, n - i))]);
}
/** Torbogen: Rahmen aus Stein, w breit und h hoch. */
function torbogen(b, w, h, stich) {
  const { F, lod } = b;
  const n = lod ? 4 : 10;
  F.extrude(flachbogen(0, w + 0.56, 0, h + 0.3, stich + 0.12, n), 0, 0.3, FARBE.rand, { caps: 'f', holes: [flachbogen(0, w, 0.01, h - 0.01, stich, n)] });
  if (!lod) for (const s of [-1, 1]) F.box(s * (w / 2 + 0.14), 0, 0.165, 0.36, 0.62, 0.33, FARBE.relief, { skip: 'kb' });
}
/** Das große Tor eines Flügels: grüne Flügel mit weißen Leisten, darüber das Wappen zwischen Fahnen und Lanzen. */
function tor(b) {
  const { F, G, lod } = b;
  const { tuer, fluegel, glas, relief, nische: dunkel, alt, fuge } = FARBE;
  const n = lod ? 4 : 10;
  torbogen(b, 2.72, 4.05, 0.78);
  F.extrude(flachbogen(0, 2.72, 0.02, 4.02, 0.77, n), 0, 0.1, tuer, FLACH);
  G.extrude(flachbogen(0, 2.4, 3.42, 0.54, 0.5, n), 0.1, 0.115, glas, FLACH);
  F.box(0, 3.22, 0.15, 2.7, 0.14, 0.12, tuer, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) for (const y of [0.42, 1.86]) {
    F.rect(s * 0.68, y, 0.115, 0.94, 1.18, fluegel);
    F.rect(s * 0.68, y + 0.1, 0.13, 0.74, 0.98, tuer);
  }
  if (!lod) {
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) F.rect(x, 3.42, 0.13, 0.05, x ? 0.46 : 0.52, tuer);
    F.rect(0, 0.05, 0.12, 0.05, 3.14, fuge);
  }
  for (const s of [-1, 1]) nische(b, s * 2.29);
  // das Wappen: hinten das Bündel aus Lanzen und Fahnen, davor der Schild mit seiner Krone
  b.at(0, 0, 0.12, 0, () => {
    flach(b, beidseits([[0, 5.52], [0.72, 5.44], [1.24, 5.12], [1.5, 4.66], [1.72, 4.14], [1.2, 4.42], [0.7, 4.58], [0, 4.66]].reverse()), 0, 0, 0.02, dunkel);
    for (const s of [-1, 1]) for (const [x, y] of [[1.8, 4.42], [1.82, 4.78], [1.62, 5.16], [1.24, 5.5], [0.82, 5.68]]) strebe(b, s * 0.3, 4.7 + (y - 4.4) * 0.2, s * x, y, relief, lod ? 0.2 : 0.13);
    F.extrude(oval(0.52, 0.46, lod ? 8 : 14).map(([p, q]) => [p, q + 4.98]), 0, 0.14, relief, { caps: 'f' });
    F.extrude(beidseits([[0, 5.42], [0.3, 5.4], [0.4, 5.66], [0.2, 5.6], [0, 5.8]].reverse()), 0, 0.12, relief, { caps: 'f' });
    if (lod) return;
    for (const y of [4.72, 4.9, 5.08]) F.rect(0, y, 0.15, y > 5 ? 0.76 : 0.84, 0.07, fuge);
    b.at(0, 0, 0.13, 0, () => strebe(b, -0.3, 5.28, 0.3, 4.68, alt, 0.12));
    // die Girlande auf dem Bogen
    F.extrude(bogenband(3.28, 4.35, 0.9, 0.17, 12), 0, 0.24, alt, { caps: 'f' });
    for (const s of [-1, 1]) for (const [x, y] of [[0.26, 4.44], [0.76, 4.34], [1.24, 4.12]]) flach(b, oval(0.13, 0.08, 8), s * x, y - 0.02, 0.26, relief);
  });
}
/** Das Portal in der Mitte unter seinem geschwungenen Giebel. */
function mitteltor(b) {
  const { F, G, lod } = b;
  const { tief, glas, fluegel, relief, rand, sand, alt } = FARBE;
  const n = lod ? 4 : 10;
  torbogen(b, 2.94, 3.98, 0.82);
  F.extrude(flachbogen(0, 2.94, 0.02, 3.95, 0.81, n), 0, 0.1, tief, FLACH);
  G.rect(-0.2, 0.1, 0.115, 1.2, 2.7, glas, { licht: true });
  if (!lod) for (const x of [-0.8, 0.4]) F.rect(x, 0.1, 0.13, 0.08, 2.7, fluegel);
  if (!lod) F.rect(-0.2, 2.74, 0.13, 1.28, 0.08, fluegel);
  // der Giebel: das Feld, darauf die Leiste an seinem Rand und in der Mitte die Kartusche
  const oben = [[2.34, 3.62], [2.34, 3.92], [1.86, 4.3], [1.42, 4.52], [1.12, 5.02], [0.66, 5.44], [0, 5.58]];
  F.extrude(beidseits([[0, 4.1], [1.6, 3.62], ...oben]), 0, 0.2, sand, { caps: 'f', bottom: true });
  b.at(0, 0, 0.2, 0, () => {
    for (const s of [-1, 1]) {
      for (let i = 1; i < oben.length; i++) strebe(b, s * oben[i - 1][0], oben[i - 1][1] - 0.02, s * oben[i][0], oben[i][1] - 0.02, i > 1 ? alt : relief, 0.17);
      F.box(s * 1.98, 2.86, 0, 0.5, 0.76, 0.16, relief, { skip: 'k', bottom: true });
      if (!lod) for (const [x, y, r] of [[1.98, 3.86, 0.24], [1.5, 4.2, 0.17], [0.92, 4.72, 0.18]]) F.extrude(circle(r, 8).map(([p, q]) => [p + s * x, q + y]), 0, 0.12, relief, { caps: 'f' });
    }
    F.extrude(oval(0.64, 0.44, lod ? 8 : 14).map(([p, q]) => [p, q + 4.92]), 0, 0.1, relief, { caps: 'f' });
    if (!lod) flach(b, oval(0.48, 0.3, 12), 0, 4.92, 0.115, rand);
  });
  for (const s of [-1, 1]) F.box(s * 2.0, 0, 0.06, 0.46, 2.86, 0.12, rand, { skip: 'kb' });
}

// ---- Die Ansichten ----------------------------------------------------------------------------------------------------------------------
/** Ein Flügel vorn, s: links oder rechts. */
function langerFluegel(b, s) {
  const { gelb, lisene, weiss } = FARBE;
  for (const x of [ACHSEN[0], ACHSEN[1], ACHSEN[5], ACHSEN[6]]) unten(b, s * x);
  for (const [x, w] of [[22.22, 1.08], [19.64, 0.62], [17.5, 0.48], [11.38, 0.48], [9.34, 0.62], [6.62, 1.86]]) bloecke(b, s * x, w);
  for (const x of [22.24, 6.5]) laterne(b, s * x);
  b.at(s * PORTAL, 0, 0, 0, () => tor(b));
  b.at(0, 0, -0.05, 0, () => {
    for (const x of ACHSEN) stockwerke(b, s * x);
    for (const x of [19.64, 17.58, 15.5, 13.44, 11.4, 9.34]) pfeiler(b, s * x, 0.62, lisene);
    pfeiler(b, s * 21.56, 0.34, gelb);
    pfeiler(b, s * 22.15, 0.76, weiss);
    pfeiler(b, s * 6.62, 1.02, weiss);
  });
  for (const i of [0, 1, 3, 5, 6]) gaube(b, s * ACHSEN[i]);
}
/** Die Mitte springt ein wenig vor: breite Fenster zwischen weißen Pfeilern, darunter Docken, unten das Portal. */
function mitte(b) {
  const { F, lod } = b;
  const { sand, gelb, weiss, grau, rand, relief, sims, nische: sockel } = FARBE;
  F.box(0, 0, VOR / 2 - 0.02, 2 * M, GURT, VOR + 0.04, sand, { skip: 'kb' });
  F.box(0, GURT, VOR / 2 - 0.05, 2 * M - 0.02, ATTIKA - GURT, VOR, gelb, { skip: 'ktb' });
  // Sockel und Gesimse laufen um den Vorsprung herum
  for (const [y0, y1, vor, farbe] of [[0, 0.68, 0.08, sockel], [5.04, 5.24, 0.08, sand], [5.58, 5.8, 0.16, sand], [5.885, 6.215, 0.01, weiss], [12.585, 12.8, 0.1, sims], [12.785, 13.115, 0.24, sims], [13.085, 13.415, 0.44, sims]]) F.box(0, y0, (VOR + vor) / 2, 2 * (M + (vor > 0.2 ? vor : 0.02)), y1 - y0, VOR + vor, farbe, { skip: 'k', bottom: true });
  b.at(0, 0, VOR, 0, () => {
    mitteltor(b);
    for (const s of [-1, 1]) {
      doppelt(b, s * 3.65, 2.3, 1.96, rand);
      flach(b, beidseits([[0, 5.02], [0.26, 4.98], [0.4, 4.7], [1.02, 4.5], [0.5, 4.52], [0, 4.44]].reverse()), s * 3.65, 0, 0.06, relief);
      if (!lod) flach(b, oval(0.17, 0.2, 10), s * 3.65, 4.74, 0.09, rand);
    }
  });
  b.at(0, 0, VOR - 0.05, 0, () => {
    for (const x of [-3.65, 0, 3.65]) {
      doppelt(b, x, 7, 2.12, grau);
      doppelt(b, x, 10.68, 1.66, grau);
      if (lod) { F.rect(x, 6.26, 0.03, 2.86, 0.5, weiss); continue; }
      leiste(b, x, 6.66, 2.9, 0.11, 0.1, weiss);
      for (let i = 0; i < 12; i++) F.box(x + (i - 5.5) * 0.235, 6.2, 0.02, 0.12, 0.48, 0.08, weiss, { skip: 'ktb' });
    }
    for (const s of [-1, 1]) { pfeiler(b, s * 1.84, 0.62, weiss); pfeiler(b, s * 5.22, 0.44, weiss); }
  });
  for (const s of [-1, 1]) fallrohr(b, s * (M + 0.14));
}
/** Die Seite an der Marktgasse. Links steht ein anderes Haus dicht daneben, dort wiederholt sie sich. s: links oder rechts. */
function flanke(b, s) {
  const { gelb, lisene, weiss } = FARBE;
  b.at(s * W, 0, -D / 2, (s * Math.PI) / 2, () => {
    for (const x of SEITE) unten(b, x);
    for (let i = 0; i < 7; i++) bloecke(b, SEITE[i] + 0.96, 0.5);
    for (const x of [-8.42, 8.42]) bloecke(b, x, 1.08);
    b.at(0, 0, -0.05, 0, () => {
      for (const x of SEITE) stockwerke(b, x);
      for (let i = 0; i < 7; i++) pfeiler(b, SEITE[i] + 0.96, 0.48, lisene);
      for (const x of [-1, 1]) { pfeiler(b, x * 7.62, 0.28, gelb); pfeiler(b, x * 8.3, 0.66, weiss); }
    });
    for (let i = 0; i < 6; i++) gaube(b, SEITE[0] + (i * (SEITE[7] - SEITE[0])) / 5);
    fallrohr(b, -s * 7.86);
  });
}

// ---- Das Dach und der Turm --------------------------------------------------------------------------------------------------------------
function dach(b) {
  const { F, lod } = b;
  const { schiefer, sims, rinne, stein } = FARBE;
  b.dach(() => {
    rundum(b, ATTIKA, ATTIKA + 0.16, 0.26, rinne);
    loft(F, [[grund(-0.2), ATTIKA + 0.13], [grund(0.3), ATTIKA + 0.55], [grund(0.75), 15.4], [grund(1), KNICK - 0.2]], schiefer, { top: false });
    loft(F, [[grund(0.36), KNICK], [grund(6.9, 6.35), FIRST]], schiefer, { bottom: true });
  });
  loft(F, [[grund(1.05), KNICK - 0.4], [grund(0.52), KNICK - 0.12], [grund(0.52), KNICK - 0.02]], sims, { bottom: true, top: false });
  // über der Mitte wölbt sich der Schiefer breit vor
  const reihen = [[5.2, 14.28, 0.12], [5.12, 14.7, -0.02], [4.8, 15.4, -0.44], [4.2, 15.95, -0.66], [3.3, 16.24, -0.8]];
  b.dach(() => {
    for (let i = 1; i < reihen.length; i++) {
      const [[w0, y0, z0], [w1, y1, z1]] = [reihen[i - 1], reihen[i]];
      F.quad([-w0, y0, z0], [w0, y0, z0], [w1, y1, z1], [-w1, y1, z1], schiefer);
      F.quad([w0, y0, z0], [w0 + 0.3, y0, z0 - 0.7], [w1 + 0.3, y1, z1 - 0.7], [w1, y1, z1], schiefer);
      F.quad([-w0 - 0.3, y0, z0 - 0.7], [-w0, y0, z0], [-w1, y1, z1], [-w1 - 0.3, y1, z1 - 0.7], schiefer);
    }
    F.quad([-3.3, 16.24, -0.8], [3.3, 16.24, -0.8], [3.6, 16.3, -1.5], [-3.6, 16.3, -1.5], schiefer);
  });
  // die Brüstung auf dem Dach mit ihren Pfeilern
  for (const s of [-1, 1]) {
    for (const [x0, x1] of [[2.5, 5.85], [6.75, 10.15], [11.05, 14.4]]) bruestung(b, ...(s > 0 ? [x0, x1] : [-x1, -x0]), FIRST - 0.02, -6.62, 1.24, stein);
    for (const [x, w] of [[6.3, 0.92], [10.6, 0.92], [15.08, 1.38]]) {
      F.box(s * x, FIRST - 0.04, -6.7, w, 1.5, 0.8, stein, { skip: 'b' });
      if (!lod) F.box(s * x, FIRST + 1.44, -6.7, w + 0.2, 0.14, 1, stein, { bottom: true });
    }
    b.at(s * 15.5, 0, -9, (s * Math.PI) / 2, () => bruestung(b, -1.9, 1.9, FIRST - 0.02, 0, 1.24, stein));
    F.box(s * 15.08, FIRST - 0.04, -11.3, 1.38, 1.5, 0.8, stein, { skip: 'b' });
  }
}
function turm(b) {
  const { F, lod } = b;
  const { schiefer, stein, sims, eisen, gold, relief } = FARBE;
  const rund = r => circle(r, lod ? 10 : 20);
  const acht = r => ngon(8, r / Math.cos(Math.PI / 8), Math.PI / 8); // r: von der Mitte bis zu einer Seite
  b.at(TX, 0, TZ, 0, () => {
    b.dach(() => loft(F, [[rund(2.42), 18.2], [rund(2.44), 19.3], [rund(2.6), 20.1], [rund(2.72), 20.42]], schiefer, { smooth: 0.7 }));
    // das Geländer: ein dunkles Gitter voll goldener Ranken
    loft(F, [[rund(2.6), 20.42], [rund(2.6), 21.5]], eisen, { smooth: 0.7 });
    loft(F, [[rund(2.58), 21.46], [rund(2.66), 21.46], [rund(2.66), 21.56], [rund(2.58), 21.56]], gold, { top: false });
    const n = lod ? 10 : 20;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      b.at(Math.sin(a) * 2.6, 0, Math.cos(a) * 2.6, a, () => {
        if (lod) { flach(b, oval(0.3, 0.3, 6), 0, 20.98, 0.02, gold); return; }
        flach(b, oval(i % 2 ? 0.12 : 0.2, i % 2 ? 0.34 : 0.24, 7), 0, 20.98, 0.02, gold);
        for (const s of [-1, 1]) flach(b, oval(0.07, 0.09, 5), s * 0.29, i % 2 ? 21.24 : 20.72, 0.02, gold);
      });
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const [x, z] = [Math.sin(a) * 2.06, Math.cos(a) * 2.06];
      F.cyl(x, 21.4, z, 0.2, 0.17, 1.86, stein, { seg: lod ? 5 : 8 });
      F.box(x, 23.2, z, 0.5, 0.26, 0.5, stein, { bottom: true });
      if (!lod) b.at(x * 1.06, 0, z * 1.06, a, () => { for (const s of [-1, 1]) flach(b, oval(0.12, 0.12, 7), s * 0.13, 24.02, 0.12, relief); });
    }
    loft(F, [[acht(2.06), 23.42], [acht(2.06), 24.2], [acht(2.4), 24.5], [acht(2.4), 24.76]], stein, { bottom: true });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.at(Math.sin(a) * 2.06, 0, Math.cos(a) * 2.06, a, () => flach(b, beidseits([[0, 24.12], [0.24, 24.1], [0.34, 23.9], [0.62, 23.8], [0.3, 23.66], [0, 23.58]].reverse()), 0, 0, 0.05, relief));
    }
    b.dach(() => {
      loft(F, [[acht(2.16), 24.76], [acht(2.06), 25.2], [acht(1.82), 25.75], [acht(1.4), 26.22], [acht(1.2), 26.36]], schiefer);
      loft(F, [[acht(1.18), 26.3], [acht(1.34), 26.34], [acht(1.34), 26.58]], sims, { bottom: true });
      loft(F, [[acht(1.08), 26.58], [acht(0.7), 26.95], [acht(0.42), 27.5], [acht(0.3), 28]], schiefer);
      loft(F, [[acht(0.3), 27.96], [acht(0.42), 28], [acht(0.42), 28.12]], sims, { bottom: true });
    });
    F.cyl(0, 28.1, 0, 0.06, 0.04, 0.8, eisen, { seg: 5 });
    // sein goldenes Zeichen unter der Krone
    const m = 29.2;
    F.extrude(oval(0.36, 0.38, lod ? 8 : 14).map(([p, q]) => [p, q + m]), -0.05, 0.05, gold, { holes: [oval(0.24, 0.26, lod ? 8 : 14).map(([p, q]) => [p, q + m])] });
    F.box(0, m - 0.3, 0, 0.1, 0.6, 0.08, gold, { bottom: true });
    if (!lod) F.box(0, m - 0.05, 0, 0.5, 0.1, 0.07, gold, { bottom: true });
    F.extrude(outward([[-0.2, m + 0.34], [0.2, m + 0.34], [0.3, m + 0.62], [0.12, m + 0.52], [0, m + 0.72], [-0.12, m + 0.52], [-0.3, m + 0.62]]), -0.05, 0.05, gold);
  });
}

export const stadtschlossEisenach = quader(bauwerk(46.7, D, 29.9, b => {
  const { F } = b;
  const { sand, gelb, weiss, sims, rinne, nische: sockel } = FARBE;
  loft(F, [[grund(0), 0], [grund(0), GURT]], sand, { top: false });
  loft(F, [[grund(0.05), GURT], [grund(0.05), ATTIKA]], gelb, { top: false });
  rundum(b, 0, 0.66, 0.08, sockel);
  rundum(b, 5.06, 5.22, 0.08, sand);
  rundum(b, 5.6, 5.78, 0.16, sand);
  b.dach(() => rundum(b, 5.78, 5.86, 0.2, rinne));
  rundum(b, 5.9, 6.2, 0.01, weiss);
  rundum(b, KRANZ, 12.78, 0.1, sims);
  rundum(b, 12.8, 13.1, 0.24, sims);
  rundum(b, 13.1, 13.4, 0.44, sims);
  for (const s of [-1, 1]) { langerFluegel(b, s); flanke(b, s); }
  mitte(b);
  dach(b);
  turm(b);
}), FARBE.sand);
