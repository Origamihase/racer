// Luxemburg, der Platz Roude Pëtz an der Grand-Rue, wie man ihn hinter dem Hämmelsmarsch-Brunnen sieht: links das weiße Eckhaus „À la Bourse“ mit
// seinen Fensterbändern, dann zwei schmale Häuser, das Haus Nr. 23 von 1890 mit dem goldenen Pelikan, Nr. 25 und das erste Haus der Rue Génistre.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S macht daraus die Größe im Spiel. +z zeigt zum Platz, die Häuser stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { haus } from './ortsbild-goerlitz.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const SAND = mix(mix(STEIN.gelbsand, STEIN.sandstein, 0.5), LACK.ocker, 0.08);
const PURPUR = mix(mix(LACK.weinrot, FASSADE.anthrazit, 0.56), LACK.taube, 0.2);
const FARBE = {
  sand: SAND, sandhell: mix(SAND, STEIN.hellsand, 0.7), sandtief: mix(SAND, HOLZ.eiche, 0.58), purpur: PURPUR, purpurhell: mix(PURPUR, STEIN.rotsand, 0.28), fuge: mix(PURPUR, HOLZ.schwarz, 0.55),
  gold: mix(P.gold, LACK.ocker, 0.4), eisen: mix(P.darkMetal, P.ink, 0.6), rahmen: mix(LACK.graphit, P.ink, 0.35), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), tief: mix(DUNKEL, P.ink, 0.35),
  schiefer: mix(DECKE.schiefer, P.ink, 0.12), hellschiefer: mix(DECKE.schieferhell, FASSADE.schiefer, 0.35), kante: mix(DECKE.pech, P.ink, 0.4), zink: mix(DECKE.zinn, DECKE.blech, 0.35), blechdach: mix(DECKE.zinn, FASSADE.anthrazit, 0.4),
  apricot: mix(PUTZ.ocker[0], PUTZ.ocker[4], 0.15), pfirsich: mix(PUTZ.bunt[1], PUTZ.land[2], 0.35), ocker: mix(FASSADE.sandstein, FASSADE.sand, 0.35), grauputz: mix(FASSADE.kiesel, FASSADE.kalk, 0.5),
  gewaende: mix(FASSADE.sand, STEIN.hellsand, 0.55), hellstein: mix(FASSADE.sand, FASSADE.weiss, 0.45), weiss: FASSADE.weiss, holz: mix(FASSADE.weiss, FASSADE.frost, 0.4), braunstein: mix(FASSADE.muschel, STEIN.bruch, 0.55), markise: mix(P.awning[2], LACK.tanne, 0.35), laden: mix(FASSADE.anthrazit, P.ink, 0.35),
};
const S = 1.02;
const FLACH = { caps: 'f', sides: false };
// Hausgrenzen von links nach rechts; der Brunnen steht bei x = 0 vor der Grenze von Nr. 21 und Nr. 23
const [X0, X1, X2, X3, X4, X5, X6] = [-22.75, -11.25, -5.65, -0.05, 10.55, 17.15, 22.75];
const TRAUFE = 16.9;

// ---- Gemeinsames ------------------------------------------------------------------------------------------------------------------------
/** Bogen über (x, y), w breit und stich hoch, dick breit, als Ring von z0 bis z1. */
function bogenring(b, [x, y, w, stich, dick], [z0, z1], farbe, n) {
  const [aussen, innen] = [flachbogen(x, w + 2 * dick, y, stich + dick, stich + dick, n), flachbogen(x, w, y, stich, stich, n)].map(p => p.filter(q => q[1] > y - 0.001).sort((p1, p2) => p2[0] - p1[0]));
  b.F.extrude(outward([...aussen, ...innen.reverse()]), z0, z1, farbe, { caps: 'f', bottom: true });
}
/** Schnecke: ein flacher Ring mit einem Knopf in der Mitte. */
function schnecke(b, x, y, r, z, farbe) {
  const kreis = (rr, n) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 2 * Math.PI) * rr, y + Math.sin((i / n) * 2 * Math.PI) * rr]);
  b.F.extrude(kreis(r, 10), z, z + 0.05, farbe, { caps: 'f', holes: [kreis(r * 0.62, 8)] });
  b.F.extrude(kreis(r * 0.34, 6), z, z + 0.06, farbe, { caps: 'f' });
}
/** Stein, der vorn zu einer flachen Pyramide zuläuft. */
function spitzstein(b, x, y, z, w, h, t, farbe) {
  const spitze = [x, y + h / 2, z + t];
  const e = [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]];
  for (let i = 0; i < 4; i++) b.F.tri(e[i], e[(i + 1) % 4], spitze, farbe);
}
/** Eisengitter vor einem hohen Fenster: zwei Holme, Stäbe und in der Mitte ein Ring. */
function gitter(b, x, y, w, h, z) {
  const { F, lod } = b;
  const { eisen } = FARBE;
  F.box(x, y + h - 0.05, z, w, 0.05, 0.05, eisen, { bottom: true });
  F.box(x, y + 0.04, z, w, 0.04, 0.04, eisen, { bottom: true });
  if (lod) return;
  for (let i = -4; i <= 4; i++) if (i) F.rect(x + (i * w) / 8.6, y + 0.06, z, 0.025, h - 0.1, eisen);
  for (const q of [-0.3, 0, 0.3]) { const r = q ? h * 0.2 : h * 0.33; const k = (rr, n) => Array.from({ length: n }, (_, i) => [x + q * w + Math.cos((i / n) * 2 * Math.PI) * rr, y + h / 2 + Math.sin((i / n) * 2 * Math.PI) * rr]); F.extrude(k(r, 8), z, z + 0.012, eisen, { ...FLACH, holes: [k(r - 0.035, 8)] }); }
}
/** Weißes Fenster mit zwei Flügeln; davor unten die weiße Brüstung mit Stäben. o: { rahmen, rand, quer, gitter } */
function fluegel(b, x, y, w, h, o) {
  const { F, G, lod } = b;
  const { holz, glas } = FARBE;
  const { rahmen, rand, quer = 2, hoch } = o;
  F.box(x, y - rand, 0.025, w + 2 * rand, h + 2 * rand, 0.07, rahmen, { skip: 'k', bottom: true });
  F.rect(x, y, 0.07, w, h, holz);
  const licht = b.brennt(x, y);
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.07, 0.085, w * 0.4, h - 0.14, glas, { licht });
  for (let i = 1; i <= quer && !lod; i++) F.rect(x, y + (h * i) / (quer + 1) - 0.025, 0.1, w - 0.06, 0.05, holz);
  F.box(x, y + hoch - 0.05, 0.14, w, 0.05, 0.07, holz, { bottom: true });
  if (lod) return;
  F.box(x, y + 0.02, 0.14, w, 0.05, 0.07, holz, { bottom: true });
  for (let i = -3; i <= 3; i++) F.rect(x + (i * w) / 6.6, y + 0.07, 0.15, 0.07, hoch - 0.12, holz);
}
/** Gaube mit weißer Stirn und Giebel, die Wangen verschiefert. o: { w, h, giebel, fenster: Farbe der Öffnung oder null für ein Fenster } */
function gaupe(b, x, y0, z, o) {
  const { F, G, lod } = b;
  const { schiefer, kante, holz, weiss, glas } = FARBE;
  const { w, h, giebel, lamellen } = o;
  const lang = (h + giebel) / 0.62;
  b.at(x, 0, z, 0, () => {
    F.box(0, y0 - 0.3, -lang / 2 - 0.02, w - 0.04, h + 0.3, lang, schiefer, { skip: 'fkbt' });
    F.extrude([[-w / 2, y0 - 0.3], [w / 2, y0 - 0.3], [w / 2, y0 + h - 0.06], [0, y0 + h + giebel - 0.06], [-w / 2, y0 + h - 0.06]], -0.1, 0, weiss, { caps: 'f' });
    if (lamellen) F.rect(0, y0 + 0.12, 0.03, w * 0.62, h - 0.28, kante);
    else { F.rect(0, y0 + 0.12, 0.03, w * 0.66, h - 0.26, holz); for (const s of [-1, 1]) G.rect(s * w * 0.155, y0 + 0.2, 0.045, w * 0.25, h - 0.42, glas); }
    if (!lod) F.box(0, y0 + h - 0.05, 0.06, w + 0.1, 0.09, 0.14, weiss, { skip: 'k', bottom: true });
    const r = w / 2 + 0.14;
    const k = giebel / (w / 2);
    const unten = y0 + h - 0.14 * k;
    b.dach(() => { F.quad([0, y0 + h + giebel, 0.12], [r, unten, 0.12], [r, unten, -lang], [0, y0 + h + giebel, -lang], schiefer); F.quad([-r, unten, 0.12], [0, y0 + h + giebel, 0.12], [0, y0 + h + giebel, -lang], [-r, unten, -lang], schiefer); });
    F.extrude(outward([[-r, unten - 0.02], [0, y0 + h + giebel - 0.02], [r, unten - 0.02], [r, unten - 0.12], [0, y0 + h + giebel - 0.13], [-r, unten - 0.12]]), 0.01, 0.118, kante, { caps: 'f', bottom: true });
  });
}
/** Fallrohr aus Zink an einer Hausgrenze. */
const fallrohr = (b, x, oben) => b.F.box(x, 0, 0.12, 0.11, oben, 0.11, FARBE.zink, { skip: 'kbt' });

// ---- Links: das weiße Eckhaus „À la Bourse“ ----------------------------------------------------------------------------------------------------
// Der Grundriss von oben: vorn gerade, links um die runde Ecke in die Rue du Fossé.
const BOERSE = { r: 4.2, tief: 16, rand: 0.95 };
/** Punkte der Schauseite von rechts vorn bis links hinten, um e nach außen gerückt. */
function linie(e) {
  const { r, tief, rand } = BOERSE;
  const [mx, mz] = [X0 + r, -r];
  const vorn = Array.from({ length: 7 }, (_, i) => [X1 - rand - ((X1 - rand - mx) * i) / 7, e]);
  const rund = Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 + ((i / 5) * Math.PI) / 2; return [mx + Math.cos(a) * (r + e), mz + Math.sin(a) * (r + e)]; });
  const links = Array.from({ length: 11 }, (_, i) => [X0 - e, mz - ((tief - r - 0.9) * (i + 1)) / 11]);
  return [...vorn, ...rund, ...links];
}
const grundriss = (e, hinten = 0) => [[X1 - (e < -1 ? 0.4 : 0), e], ...linie(e), [X0 - e, -BOERSE.tief + hinten], [X1 - (e < -1 ? 0.4 : 0), -BOERSE.tief + hinten]];
/** Ein Band aus Scheiben an der Schauseite, z vor dem Grundriss e. */
function scheiben(b, e, y0, y1, zeile, farbe, laden) {
  const { F, G, lod } = b;
  const pts = linie(e);
  for (let i = 1; i < pts.length; i++) {
    const [[ax, az], [bx, bz]] = [pts[i - 1], pts[i]];
    const l = Math.hypot(ax - bx, az - bz);
    b.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, ax - bx), () => {
      F.rect(0, y0, 0.02, l, y1 - y0, FARBE.rahmen);
      G.rect(0, y0 + 0.08, 0.035, l - (lod ? 0.06 : 0.09), y1 - y0 - 0.16, farbe, { licht: laden || b.brennt(i, zeile) });
    });
  }
}
function boerse(b) {
  const { F, lod } = b;
  const { weiss, braunstein, glas, tief, blechdach, zink, kante, rahmen } = FARBE;
  const ring = (e, y0, y1, farbe, o) => loft(F, [[grundriss(e), y0], [grundriss(e), y1]], farbe, o);
  // unten die Schaufenster zwischen dunklen Rahmen, darüber das Feld aus braunem Stein
  ring(-0.25, 0, 5.5, braunstein, { top: false, bottom: false });
  scheiben(b, -0.25, 0.35, 4, 0, mix(glas, tief, 0.45), true);
  // das weiße Vordach und die drei Fensterbänder in der weißen Wand
  ring(0, 5.6, 21, weiss, { top: false, bottom: false });
  ring(0.7, 5.5, 5.76, weiss, { top: false, bottom: true });
  b.dach(() => loft(F, [[grundriss(0.7), 5.76], [grundriss(0), 5.82]], zink, { top: false, bottom: false }));
  for (const [i, [y0, y1]] of [[7.5, 10.2], [12.25, 14.95], [17, 19.6]].entries()) {
    scheiben(b, 0, y0, y1, i, glas);
    if (!lod) loft(F, [[linieBand(0.09), y0 - 0.14], [linieBand(0.09), y0]], weiss, { top: true, bottom: true });
  }
  // das Gesims und darüber das zurückgesetzte Dachgeschoss mit seinem flachen Dach
  ring(0.45, 21, 21.36, weiss, { top: false, bottom: true });
  b.dach(() => loft(F, [[grundriss(0.45), 21.36], [grundriss(-1.9), 21.42]], blechdach, { top: false, bottom: false }));
  ring(-1.9, 21.3, 23.4, blechdach, { top: false, bottom: false });
  scheiben(b, -1.9, 21.85, 23.2, 3, glas);
  ring(-1.2, 23.4, 23.62, kante, { top: false, bottom: true });
  b.dach(() => F.poly(grundriss(-1.2).map(([x, z]) => [x, 23.62, z]), blechdach));
  F.box(X1 - 0.3, 0, -0.1, 0.56, 5.5, 0.32, braunstein, { skip: 'kbtr' });
  if (!lod) F.box(X1 - 0.95, 0, -0.14, 0.1, 4.05, 0.26, rahmen, { skip: 'kbt' });
}
/** Schmale Leiste entlang der Fensterbänder. */
function linieBand(e) {
  const [a, i] = [linie(e), linie(-0.05)];
  return [...a, ...i.reverse()];
}

// ---- Nr. 19 und Nr. 21 ----------------------------------------------------------------------------------------------------------------------
function neunzehn(b) {
  const { F, G, lod } = b;
  const { ocker, gewaende, hellstein, schiefer, kante, zink, holz, glas, tief, eisen } = FARBE;
  haus(b, { x0: X1, x1: X2, traufe: TRAUFE, first: 20.9, wand: ocker, dach: schiefer, sims: gewaende, rinne: kante }, r => {
    // je Stockwerk zwei Fenster unter flachen Bögen, das Gewände mit einem Schlussstein
    for (const [i, [y, h]] of [[5.75, 1.95], [9.3, 2], [12.9, 1.9]].entries()) for (const x of [-0.78, 1.36]) {
      const n = lod ? 3 : 7;
      F.extrude(flachbogen(x, 2.02, y - 0.2, h + 0.44, 0.4, n), 0, 0.08, hellstein, { caps: 'f', bottom: true });
      F.extrude(flachbogen(x, 1.5, y, h, 0.32, n), 0.08, 0.095, holz, FLACH);
      const licht = b.brennt(x, y);
      for (const s of [-1, 1]) G.rect(x + s * 0.35, y + 0.08, 0.11, 0.58, h * 0.62, glas, { licht });
      G.extrude(flachbogen(x, 1.32, y + h * 0.72, h * 0.28 - 0.08, 0.24, n), 0.095, 0.11, glas, { ...FLACH, licht });
      F.box(x, y + h + 0.06, 0.1, 0.36, 0.42, 0.2, hellstein, { skip: 'k', bottom: true });
      if (i < 2) { F.box(x, y + 0.42, 0.17, 1.44, 0.05, 0.05, eisen, { bottom: true }); if (!lod) { F.box(x, y + 0.04, 0.17, 1.44, 0.04, 0.05, eisen, { bottom: true }); for (let q = -5; q <= 5; q++) F.rect(x + q * 0.13, y + 0.07, 0.17, 0.05, 0.36, eisen); } }
    }
    // das Erdgeschoss: ein breites dunkles Schaufenster in hellem Stein, darüber das glatte Feld
    F.box(0, 0, 0.05, 2 * r - 0.02, 4.85, 0.1, gewaende, { skip: 'kblr' });
    F.box(0, 4.85, 0.08, 2 * r - 0.02, 0.12, 0.2, kante, { skip: 'k', bottom: true });
    F.box(0, 3.78, 0.08, 2 * r - 0.3, 0.1, 0.16, kante, { skip: 'k', bottom: true });
    F.rect(0.1, 0, 0.12, 4.5, 3.78, tief);
    for (const [x, w] of [[-1.15, 1.8], [0.55, 1.3], [1.75, 0.9]]) G.rect(x, 0.35, 0.135, w, 3.2, glas, { licht: true });
    fallrohr(b, r - 0.06, TRAUFE - 0.35);
    F.box(-r + 0.12, 0, 0.12, 0.11, TRAUFE - 0.35, 0.11, zink, { skip: 'kbt' });
  });
}
function einundzwanzig(b) {
  const { F, G, lod } = b;
  const { apricot, gewaende, schiefer, kante, glas, tief } = FARBE;
  haus(b, { x0: X2, x1: X3, traufe: TRAUFE, first: 20.9, wand: apricot, dach: schiefer, sims: gewaende, rinne: kante }, (r, dachy) => {
    for (const [y, h] of [[5.65, 2.3], [9.45, 2.35], [13.3, 2.3]]) for (const x of [-1.12, 0.94]) {
      fluegel(b, x, y, 1.5, h, { rahmen: gewaende, rand: 0.24, hoch: 0.46 });
      // Fugen im Gewände
      if (!lod) for (const s of [-1, 1]) for (const q of [0.2, 0.55, 0.9]) F.rect(x + s * 0.87, y + h * q, 0.065, 0.22, 0.03, mix(gewaende, STEIN.bruch, 0.3));
    }
    F.box(0, 0, 0.05, 2 * r - 0.02, 4.85, 0.1, gewaende, { skip: 'kblr' });
    F.box(0, 4.85, 0.07, 2 * r - 0.02, 0.1, 0.16, kante, { skip: 'k', bottom: true });
    F.rect(-0.35, 0, 0.12, 4.2, 3.7, tief);
    for (const [x, w] of [[-1.5, 1.6], [0.45, 2]]) G.rect(x, 0.35, 0.135, w, 3.1, glas, { licht: true });
    F.box(-0.35, 3.7, 0.08, 4.4, 0.1, 0.16, kante, { skip: 'k', bottom: true });
    for (const x of [-1, 1.05]) gaupe(b, x, dachy(-0.5), -0.5, { w: 1.55, h: 1.62, giebel: 0.72 });
    fallrohr(b, r - 0.06, TRAUFE - 0.35);
  });
}

// ---- Nr. 23: das Haus mit dem Pelikan, 1890 ---------------------------------------------------------------------------------------------------
const B = 10.6;
const ACHSEN = [-3.42, -1.14, 1.14, 3.42];
/** Der goldene Pelikan auf seinem Nest: Er beugt den Schnabel zur Brust und hält die Flügel offen. */
function pelikan(b) {
  const { F, lod } = b;
  const { gold } = FARBE;
  const tiefgold = mix(gold, HOLZ.braun, 0.35);
  F.lathe(0, 0, 0, [[0.2, 0], [0.31, 0.07], [0.29, 0.17], [0.16, 0.19]], tiefgold, { seg: lod ? 6 : 9 });
  F.ball(0, 0.5, 0, 0.19, gold, { sy: 1.65, sz: 0.85, ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
  F.rod([0, 0.72, 0.03], [0, 0.98, 0.12], 0.085, gold, { r1: 0.06, seg: 6 });
  F.ball(0, 1.02, 0.14, 0.095, gold, { ws: 7, hs: 4 });
  F.rod([0, 1.01, 0.2], [0, 0.76, 0.24], 0.04, tiefgold, { r1: 0.012, seg: 5, caps: 'end' });
  for (const s of [-1, 1]) {
    F.extrude(outward([[0.1, 0.42], [0.2, 0.22], [0.34, 0.3], [0.42, 0.55], [0.4, 0.82], [0.27, 0.95], [0.13, 0.8]].map(([x, y]) => [s * x, y])), -0.1, 0.02, gold, { caps: 'fb', bottom: true });
    if (!lod) for (const q of [0.2, 0.28, 0.35]) F.rect(s * q, 0.36, 0.03, 0.02, 0.36, tiefgold);
  }
}
/** Hohes Fenster mit dunklem Rahmen, Kämpfer und zwei Flügeln. */
function hochfenster(b, x, y, w, h) {
  const { F, G, lod } = b;
  const { rahmen, glas } = FARBE;
  F.rect(x, y, 0.02, w, h, rahmen);
  const licht = b.brennt(x, y);
  const k = h * 0.68;
  for (const s of [-1, 1]) G.rect(x + s * w * 0.235, y + 0.08, 0.035, w * 0.41, k - 0.14, glas, { licht });
  G.rect(x, y + k + 0.06, 0.035, w - 0.16, h - k - 0.14, glas, { licht });
  if (!lod) F.box(x, y + k - 0.06, 0.05, w - 0.02, 0.11, 0.08, rahmen, { skip: 'k', bottom: true });
}
/** Der Bogen über einem Fenster des ersten Stocks: Ring, darin der Kopf zwischen Ranken, darunter das Tuch bis zum Fenster. */
function bogenfeld(b, x) {
  const { F, lod } = b;
  const { sand, sandhell, sandtief } = FARBE;
  const n = lod ? 5 : 10;
  bogenring(b, [x, 9.02, 1.74, 0.76, 0.17], [0.24, 0.52], sand, n);
  F.extrude(flachbogen(x, 1.74, 9.02, 0.76, 0.76, n), 0.24, 0.255, sandtief, FLACH);
  F.box(x, 8.78, 0.3, 1.86, 0.2, 0.18, sandhell, { skip: 'k', bottom: true });
  F.frust(x, 8.56, 0.36, 0.26, 0.16, 0.4, 0.2, 0.62, sandhell, { skip: 'k', bottom: true });
  F.ball(x, 9.38, 0.36, 0.15, sandhell, { sy: 1.35, ws: lod ? 6 : 8, hs: lod ? 3 : 5 });
  if (lod) return;
  F.box(x, 9.54, 0.35, 0.3, 0.13, 0.14, sand, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) { schnecke(b, x + s * 0.33, 9.25, 0.13, 0.255, sandhell); schnecke(b, x + s * 0.6, 9.17, 0.1, 0.255, sandhell); F.rod([x + s * 0.2, 9.5, 0.28], [x + s * 0.5, 9.35, 0.28], 0.035, sandhell, { seg: 4 }); }
}
function erdgeschoss23(b) {
  const { F, G, lod } = b;
  const { purpur, purpurhell, fuge, rahmen, glas, tief } = FARBE;
  F.rect(0, 0, 0, B, 5, rahmen);
  for (const s of [-1, 1]) G.rect(s * 3.73, 0.42, 0.02, 1.56, 3.24, mix(glas, FASSADE.beton, 0.25), { licht: true });
  for (const x of [-1.32, -0.45, 0.45, 1.32]) G.rect(x, 0.12, 0.02, 0.76, 3.5, mix(glas, tief, 0.55), { licht: true });
  // vier Pfeiler aus rotem Stein mit fünf rauen Bändern
  for (const [x, w] of [[-4.94, 0.72], [-2.33, 1.1], [2.33, 1.1], [4.94, 0.72]]) {
    F.box(x, 0, 0.17, w, 3.8, 0.34, purpur, { skip: 'kbt' });
    F.box(x, 0, 0.21, w + 0.04, 0.42, 0.42, purpurhell, { skip: 'kb' });
    for (let i = 0; i < 5; i++) {
      F.box(x, 0.72 + i * 0.64, 0.23, w + 0.06, 0.38, 0.46, purpurhell, { skip: 'k', bottom: true });
      if (!lod) for (const q of w > 1 ? [-0.27, 0.27] : [0]) F.rect(x + q, 0.73 + i * 0.64, 0.465, 0.03, 0.36, fuge);
    }
  }
  for (const s of [-1, 1]) F.box(s * 3.73, 0, 0.14, 1.72, 0.4, 0.28, purpur, { skip: 'kblr' });
  // der Balken mit seinen Schlusssteinen, das glatte Feld und das Gesims
  F.box(0, 3.78, 0.19, B, 0.46, 0.38, purpur, { skip: 'kt', bottom: true });
  for (const x of [-3.73, 0, 3.73]) F.extrude([[x - 0.34, 3.8], [x + 0.34, 3.8], [x + 0.42, 4.22], [x - 0.42, 4.22]], 0.38, 0.44, purpurhell, { caps: 'f', bottom: true });
  F.box(0, 4.22, 0.26, B + 0.03, 0.12, 0.52, purpurhell, { skip: 'k', bottom: true });
  F.box(0, 4.34, 0.2, B, 0.46, 0.4, purpur, { skip: 'kbt' });
  F.box(0, 4.78, 0.3, B + 0.06, 0.22, 0.6, purpurhell, { skip: 'k', bottom: true });
}
function stockwerke23(b) {
  const { F, lod } = b;
  const { sand, sandhell, sandtief } = FARBE;
  const pfeiler = [[-4.725, 1.15], [-2.28, 0.82], [0, 0.82], [2.28, 0.82], [4.725, 1.15]];
  F.rect(0, 5, 0, B, 9.6, sandtief);
  for (const x of ACHSEN) {
    hochfenster(b, x, 5.12, 1.46, 3.4);
    hochfenster(b, x, 10.24, 1.46, 2.86);
    gitter(b, x, 5.12, 1.44, 1.02, 0.2);
    gitter(b, x, 10.26, 1.44, 0.8, 0.2);
    bogenfeld(b, x);
    // Schlussstein über dem Fenster des zweiten Stocks
    F.box(x, 13.14, 0.28, 0.46, 0.44, 0.1, sandhell, { skip: 'k', bottom: true });
    if (!lod) spitzstein(b, x, 13.19, 0.33, 0.36, 0.34, 0.12, sand);
  }
  for (const [x, w] of pfeiler) for (const [y0, y1] of [[5, 8.52], [10.1, 13.1]]) F.box(x, y0, 0.12, w, y1 - y0, 0.24, sand, { skip: 'kbt' });
  F.box(0, 8.52, 0.12, B, 1.62, 0.24, sand, { skip: 'kt', bottom: true });
  F.box(0, 10.06, 0.22, B + 0.04, 0.18, 0.44, sandhell, { skip: 'k', bottom: true });
  F.box(0, 13.1, 0.12, B, 1.02, 0.24, sand, { skip: 'kt', bottom: true });
  // Kragsteine unter den Bögen, immer zwei nebeneinander
  for (const x of [-4.4, -2.48, -2.08, -0.2, 0.2, 2.08, 2.48, 4.4]) { F.box(x, 8.5, 0.34, 0.22, 0.42, 0.2, sandhell, { skip: 'k', bottom: true }); F.box(x, 8.92, 0.38, 0.34, 0.12, 0.3, sand, { skip: 'k', bottom: true }); }
  // erster Stock: an jedem Pfeiler zwei Streifen mit Spitzsteinen; zweiter Stock: Pilaster mit Fuß und Kapitell
  for (const x of [-4.4, -2.28, 0, 2.28, 4.4]) {
    const rand = Math.abs(x) > 4;
    if (!lod) for (const s of rand ? [0] : [-0.21, 0.21]) { F.rect(x + s + (s ? Math.sign(s) * 0.12 : 0.14), 5.6, 0.25, 0.03, 2.7, sandtief); for (const y of [5.12, 6.72, 8.08]) if (x || y > 6.4) spitzstein(b, x + s, y, 0.242, 0.27, 0.3, 0.12, sandhell); }
    const w = rand ? 0.4 : 0.46;
    F.box(x, 10.24, 0.32, w, 2.86, 0.16, sandhell, { skip: 'kbt' });
    F.box(x, 10.24, 0.34, w + 0.16, 0.42, 0.24, sand, { skip: 'k' });
    F.frust(x, 12.78, 0.34, w, 0.2, w + 0.2, 0.3, 0.34, sandhell, { skip: 'k', bottom: true });
    F.box(x, 13.12, 0.3, w + 0.1, 0.96, 0.14, sand, { skip: 'kt', bottom: true });
    if (!lod) for (const s of [-1, 1]) { F.box(x + s * (w / 2 + 0.03), 12.86, 0.45, 0.13, 0.14, 0.12, sand, { skip: 'k', bottom: true }); if (!rand) spitzstein(b, x + s * 0.32, 12.3, 0.242, 0.16, 0.26, 0.09, sandhell); }
  }
  // die Kanten: übereinander Steine mit einer flachen Pyramide
  for (const s of [-1, 1]) for (let i = 0; i < (lod ? 7 : 14); i++) {
    const y = 5.2 + i * (lod ? 1.24 : 0.62);
    if (y > 9.9 && y < 10.3) continue;
    F.box(s * 4.94, y, 0.27, 0.66, lod ? 0.8 : 0.42, 0.08, sandhell, { skip: 'k', bottom: true });
    if (!lod) spitzstein(b, s * 4.94, y + 0.07, 0.31, 0.4, 0.28, 0.12, sand);
  }
  // das Hauptgesims: glatter Streifen, Reihe von Kragsteinen, weit vortretende Platte
  F.box(0, 13.74, 0.2, B + 0.04, 0.12, 0.4, sandhell, { skip: 'k', bottom: true });
  F.box(0, 14.08, 0.2, B + 0.06, 0.34, 0.4, sandtief, { skip: 'kt', bottom: true });
  const n = lod ? 13 : 27;
  for (let i = 0; i < n; i++) F.box(-B / 2 + 0.12 + (i * (B - 0.24)) / (n - 1), 14.1, 0.5, lod ? 0.26 : 0.17, 0.3, 0.3, sandhell, { skip: 'kt', bottom: true });
  F.box(0, 14.4, 0.38, B + 0.1, 0.22, 0.76, sand, { skip: 'k', bottom: true });
}
/** Spitzpfeiler auf einem kleinen Fuß. */
function obelisk(b, x, y, z, h) {
  const { F } = b;
  const { sandhell, sand } = FARBE;
  F.frust(x, y, z, 0.5, 0.5, 0.3, 0.3, 0.2, sand, { skip: 'b' });
  F.frust(x, y + 0.2, z, 0.34, 0.34, 0.07, 0.07, h - 0.2, sandhell, { skip: 'b', bottom: true });
}
const ZIFFERN = { 1: [[0, 0.5, 0.05, 1]], 8: [[-0.2, 0.5, 0.05, 1], [0.2, 0.5, 0.05, 1], [0, 0.03, 0.4, 0.06], [0, 0.5, 0.4, 0.06], [0, 0.97, 0.4, 0.06]], 9: [[-0.2, 0.74, 0.05, 0.5], [0.2, 0.5, 0.05, 1], [0, 0.03, 0.4, 0.06], [0, 0.5, 0.4, 0.06], [0, 0.97, 0.4, 0.06]], 0: [[-0.2, 0.5, 0.05, 1], [0.2, 0.5, 0.05, 1], [0, 0.03, 0.4, 0.06], [0, 0.97, 0.4, 0.06]] };
function giebel23(b) {
  const { F, G, lod } = b;
  const { sand, sandhell, sandtief, rahmen, glas } = FARBE;
  const [U, O] = [14.6, 17.25];
  F.extrude([[-2.72, U], [2.72, U], [2.72, 17], [-2.72, 17]], -1.6, 0.1, sand, { caps: 'f' });
  // vier Bogenfenster zwischen Pilastern
  for (const x of [-1.8, -0.55, 0.55, 1.8]) {
    const n = lod ? 5 : 8;
    F.extrude(arch(x, 0.92, U + 0.06, 1.72, n), 0.1, 0.16, sandhell, { caps: 'f', bottom: true });
    F.extrude(arch(x, 0.64, U + 0.12, 1.5, n), 0.16, 0.172, rahmen, FLACH);
    G.extrude(arch(x, 0.5, U + 0.2, 1.34, n), 0.172, 0.185, glas, { ...FLACH, licht: b.brennt(x, U) });
    if (!lod) { F.rect(x, U + 1.1, 0.2, 0.52, 0.06, rahmen); F.frust(x, U + 1.56, 0.17, 0.16, 0.16, 0.26, 0.2, 0.3, sand, { skip: 'k', bottom: true }); }
  }
  for (const x of [-2.42, -1.18, 1.18, 2.42]) {
    F.box(x, U, 0.2, 0.32, 1.95, 0.22, sandhell, { skip: 'kbt' });
    F.box(x, U, 0.22, 0.46, 0.26, 0.28, sand, { skip: 'kb' });
    F.frust(x, U + 1.62, 0.22, 0.32, 0.24, 0.5, 0.34, 0.34, sandhell, { skip: 'k', bottom: true });
  }
  F.box(0, U, 0.16, 0.2, 1.16, 0.16, sandhell, { skip: 'kbt' });
  F.box(0, U + 1.16, 0.17, 0.3, 0.14, 0.2, sand, { skip: 'k', bottom: true });
  // das Gebälk mit der Jahreszahl
  F.box(0, U + 1.95, 0.18, 5.5, 0.18, 0.4, sandhell, { skip: 'kt', bottom: true });
  F.box(0, U + 2.1, 0.14, 5.46, 0.34, 0.32, sand, { skip: 'kbt' });
  F.box(0, U + 2.42, -0.45, 6, 0.24, 1.84, sandhell, { skip: 'k', bottom: true });
  if (!lod) for (const [i, z] of [1, 8, 9, 0].entries()) for (const [x, y, w, h] of ZIFFERN[z]) F.rect(-0.48 + i * 0.32 + x * 0.5, U + 2.15 + (y - h / 2) * 0.24, 0.31, w * 0.5 + 0.015, h * 0.24, sandtief);
  // die Schnecken links und rechts
  for (const s of [-1, 1]) {
    F.extrude(outward([[2.7, U], [3.8, U], [3.8, 15.15], [3.62, 15.5], [3.22, 15.58], [3.12, 15.8], [3.34, 16.05], [3.2, 16.3], [2.94, 16.34], [2.7, 16.1]].map(([x, y]) => [s * x, y])), -0.5, 0.12, sand, { caps: 'f' });
    F.box(s * 3.24, U, 0.15, 1.16, 0.16, 0.14, sandhell, { skip: 'k' });
    if (!lod) { schnecke(b, s * 3.32, 15.12, 0.31, 0.12, sandhell); schnecke(b, s * 3.03, 16.08, 0.2, 0.12, sandhell); }
    obelisk(b, s * 2.5, O - 0.02, -0.1, 1.42);
  }
  // der Aufsatz: Feld mit Fruchtgehänge zwischen zwei Pfeilern, kleine Schnecken daneben
  const A = O;
  F.extrude([[-1.36, A], [1.36, A], [1.36, 18.8], [-1.36, 18.8]], -0.9, 0.02, sand, { caps: 'f' });
  F.rect(0, A + 0.2, 0.03, 1.94, 1.1, sandtief);
  for (const s of [-1, 1]) {
    F.box(s * 1.17, A, 0.08, 0.34, 1.32, 0.14, sandhell, { skip: 'kb' });
    F.extrude(outward([[1.34, A], [2.02, A], [2.06, A + 0.3], [1.84, A + 0.5], [1.62, A + 0.55], [1.7, A + 0.82], [1.56, A + 1.06], [1.34, A + 1.1]].map(([x, y]) => [s * x, y])), -0.5, 0, sand, { caps: 'f' });
    if (!lod) schnecke(b, s * 1.74, A + 0.27, 0.2, 0, sandhell);
    if (!lod) F.box(s * 0.84, A + 0.24, 0.07, 0.15, 0.92, 0.1, sandhell, { skip: 'k', bottom: true });
  }
  const nn = lod ? 4 : 8;
  const hang = (y, t) => Array.from({ length: nn + 1 }, (_, i) => { const q = -1 + (2 * i) / nn; return [q * 0.74, y - t * (1 - q * q)]; });
  F.extrude(outward([...hang(A + 1.12, 0.5), ...hang(A + 1.12, 0.78).reverse()]), 0.03, 0.12, sandhell, { caps: 'f', bottom: true });
  if (!lod) {
    for (const q of [-0.7, -0.36, 0, 0.36, 0.7]) F.ball(q * 0.74, A + 1.12 - 0.64 * (1 - q * q), 0.12, 0.15, q ? sandhell : sand, { ws: 7, hs: 4 });
    for (const s of [-1, 1]) { F.ball(s * 0.76, A + 1.14, 0.08, 0.13, sandhell, { ws: 6, hs: 4 }); F.rod([s * 0.7, A + 1.16, 0.07], [0, A + 1.02, 0.07], 0.035, sandhell, { seg: 4 }); }
  }
  F.box(0, 18.5, 0.02, 2.96, 0.14, 0.34, sandhell, { skip: 'k', bottom: true });
  F.box(0, 18.72, -0.33, 3.5, 0.22, 1.24, sandhell, { skip: 'k', bottom: true });
  // das Giebeldreieck, darauf der Obelisk, an den Enden zwei Kugeln
  const [GU, GO] = [18.92, 20.5];
  F.extrude([[-1.6, GU], [1.6, GU], [0, GO - 0.1]], -0.9, 0.06, sandtief, { caps: 'f' });
  F.extrude(outward([[-1.75, GU], [0, GO], [1.75, GU], [1.5, GU], [0, GO - 0.24], [-1.5, GU]]), -0.92, 0.26, sandhell, { caps: 'f', bottom: true });
  if (!lod) { F.ball(0, GU + 0.5, 0.08, 0.17, sandhell, { sy: 1.4, ws: 7, hs: 4 }); for (const s of [-1, 1]) schnecke(b, s * 0.38, GU + 0.3, 0.19, 0.06, sandhell); F.box(0, GU + 0.05, 0.1, 1.5, 0.1, 0.1, sandhell, { skip: 'k', bottom: true }); }
  for (const s of [-1, 1]) { F.box(s * 1.58, GU, 0.02, 0.24, 0.3, 0.24, sand, { skip: 'b' }); F.ball(s * 1.58, GU + 0.46, 0.02, 0.2, sandtief, { ws: lod ? 6 : 8, hs: lod ? 4 : 5 }); }
  F.box(0, GO - 0.16, -0.1, 0.36, 0.34, 0.36, sand, { skip: 'b' });
  obelisk(b, 0, GO + 0.18, -0.1, 1.35);
}
function dreiundzwanzig(b) {
  const { F, G, lod } = b;
  const { sandtief, schiefer, hellschiefer, kante, zink, glas } = FARBE;
  const T = 11.8;
  b.at((X3 + X4) / 2, 0, 0, 0, () => {
    erdgeschoss23(b);
    stockwerke23(b);
    giebel23(b);
    b.at(0, 5, 0.42, 0, () => b.xf([0, 0, 0], [0, 0, 0], 1.02, () => pelikan(b)));
    // Rückwand, Seiten und das Mansarddach: unten steil und dunkel, oben flacher und heller
    const profil = [[14.6, 0.3], [17.2, -0.75], [19.9, -T / 2], [17.2, 0.75 - T], [14.6, -T]];
    b.at(0, 0, -T, Math.PI, () => F.rect(0, 0, 0, B, 14.6, sandtief));
    for (const s of [-1, 1]) {
      const w = [[0, 0], [0, -T], [14.6, -T], [14.6, 0]].map(([y, z]) => [s * (B / 2), y, z]);
      F.poly(s > 0 ? w : w.reverse(), sandtief);
      const p = profil.map(([y, z]) => [s * (B / 2), y - 0.03, z]);
      F.poly(s > 0 ? p : p.reverse(), schiefer);
    }
    b.dach(() => { for (let i = 1; i < 5; i++) { const [[y0, z0], [y1, z1]] = [profil[i - 1], profil[i]]; F.quad([-B / 2, y0, z0], [B / 2, y0, z0], [B / 2, y1, z1], [-B / 2, y1, z1], i === 2 || i === 3 ? hellschiefer : schiefer); } });
    b.dach(() => F.box(0, 17.12, -0.7, B - 0.02, 0.12, 0.16, zink, { bottom: true }));
    // links der verschieferte Schornstein, rechts zwei Dachfenster
    F.box(-2.9, 18.9, -5.6, 1, 2.3, 0.75, schiefer, { skip: 'bt' });
    b.dach(() => F.box(-2.9, 21.2, -5.6, 1.16, 0.14, 0.9, kante, { bottom: true }));
    const dachy = z => 17.2 + ((-0.75 - z) * 2.7) / (T / 2 - 0.75);
    if (!lod) for (const x of [3.05, 4.25]) G.quad([x - 0.42, dachy(-1.7) + 0.08, -1.7], [x + 0.42, dachy(-1.7) + 0.08, -1.7], [x + 0.42, dachy(-2.9) + 0.08, -2.9], [x - 0.42, dachy(-2.9) + 0.08, -2.9], glas);
  });
}

// ---- Nr. 25 und das erste Haus der Rue Génistre ---------------------------------------------------------------------------------------------------
function fuenfundzwanzig(b) {
  const { F, G, lod } = b;
  const { pfirsich, hellstein, schiefer, kante, glas, tief, laden } = FARBE;
  haus(b, { x0: X4, x1: X5, traufe: TRAUFE, first: 20.9, wand: pfirsich, dach: schiefer, sims: hellstein, rinne: kante }, (r, dachy) => {
    for (const y of [5.35, 9.05, 12.7]) for (const x of [-2.05, 0, 2.05]) fluegel(b, x, y, 1.1, 2.15, { rahmen: hellstein, rand: 0.3, hoch: 0.72 });
    F.box(0, 15.75, 0.06, 2 * r - 0.02, 0.14, 0.14, hellstein, { skip: 'k', bottom: true });
    // unten das dunkle Schaufenster unter seinem schrägen Vordach
    F.rect(0.1, 0, 0.02, 5.3, 4.35, tief);
    G.rect(-1.15, 0.35, 0.035, 2.5, 3.2, glas, { licht: true });
    G.rect(1.5, 0.1, 0.035, 1.9, 3.45, mix(glas, tief, 0.6), { licht: true });
    b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[-0.02, 4.4], [-0.5, 4.3], [-0.62, 3.9], [-0.5, 3.75], [-0.02, 4]]), -2.6, 2.8, laden, { bottom: true }));
    for (const x of [-1.2, 0.95]) gaupe(b, x, dachy(-0.5), -0.5, { w: 1.4, h: 1.55, giebel: 0.8, lamellen: true });
    fallrohr(b, r - 0.06, TRAUFE - 0.35);
    if (!lod) F.box(2.95, 1.75, 0.03, 0.2, 0.2, 0.04, kante, { skip: 'k', bottom: true });
  });
}
function genistre(b) {
  const { F, G, lod } = b;
  const { grauputz, gewaende, hellstein, schiefer, kante, glas, tief, holz, weiss, markise, ocker } = FARBE;
  haus(b, { x0: X5, x1: X6, traufe: 13.4, first: 17.6, wand: grauputz, dach: schiefer, sims: gewaende, rinne: kante }, (r, dachy) => {
    F.box(0, 12.2, 0.05, 2 * r - 0.02, 0.16, 0.12, gewaende, { skip: 'k', bottom: true });
    for (const x of [-1.3, 1.3]) {
      F.extrude(flachbogen(x, 1.5, 5.75, 2.4, 0.26, lod ? 3 : 7), 0, 0.07, gewaende, { caps: 'f', bottom: true });
      F.extrude(flachbogen(x, 1.12, 5.95, 2, 0.2, lod ? 3 : 7), 0.07, 0.085, holz, FLACH);
      for (const s of [-1, 1]) G.rect(x + s * 0.26, 6.05, 0.1, 0.42, 1.66, glas, { licht: b.brennt(x, 6) });
      F.box(x, 9.3, 0.025, 1.5, 2.2, 0.07, gewaende, { skip: 'k', bottom: true });
      F.rect(x, 9.5, 0.07, 1.12, 1.8, holz);
      for (const s of [-1, 1]) G.rect(x + s * 0.26, 9.58, 0.085, 0.42, 1.64, glas, { licht: b.brennt(x, 9) });
    }
    // das Erdgeschoss: Schaufenster unter der grün-weiß gestreiften Markise, weiße Tür mit schmalen Scheiben, noch ein Schaufenster
    F.box(0, 4.7, 0.06, 2 * r - 0.02, 0.18, 0.14, gewaende, { skip: 'k', bottom: true });
    F.box(0, 0, 0.04, 2 * r - 0.02, 4.7, 0.08, ocker, { skip: 'kblr' });
    for (const [x, w] of [[-1.4, 2.4], [2.05, 1.2]]) { F.rect(x, 0.35, 0.09, w, 3.35, weiss); for (const s of [-1, 1]) G.rect(x + s * w * 0.24, 0.45, 0.105, w * 0.42, 3.15, mix(glas, tief, 0.4), { licht: true }); }
    F.rect(0.65, 0, 0.09, 1.2, 3.7, weiss);
    G.rect(0.65, 2.75, 0.105, 0.95, 0.75, glas);
    G.rect(0.65, 0.95, 0.105, 0.3, 1.55, glas);
    if (!lod) for (const s of [-1, 1]) for (const y of [0.95, 1.5, 2.05]) G.rect(0.65 + s * 0.36, y, 0.105, 0.2, 0.45, glas);
    const n = lod ? 1 : 12;
    for (let i = 0; i < n; i++) {
      const [a, e] = [-2.7 + (i * 2.6) / n, -2.7 + ((i + 1) * 2.6) / n];
      const farbe = lod ? mix(markise, hellstein, 0.5) : i % 2 ? hellstein : markise;
      b.dach(() => F.quad([a, 3.4, 1.15], [e, 3.4, 1.15], [e, 4.1, 0.1], [a, 4.1, 0.1], farbe));
      F.quad([e, 3.38, 1.13], [a, 3.38, 1.13], [a, 4.06, 0.1], [e, 4.06, 0.1], mix(farbe, HOLZ.schwarz, 0.2));
      F.rect((a + e) / 2, 3.12, 1.15, e - a, 0.28, farbe, { beide: true });
    }
    for (const s of [-1, 1]) F.poly([[-1.4 + s * 1.3, 3.4, 1.15], [-1.4 + s * 1.3, 4.1, 0.1], [-1.4 + s * 1.3, 3.4, 0.1]], markise, { beide: true });
    // breite Gaube mit hellem Laden
    const y0 = dachy(-0.55);
    F.box(-0.9, y0 - 0.3, -2.1, 2.3, 1.75, 3.1, kante, { skip: 'kbt' });
    F.rect(-0.9, y0 + 0.1, -0.53, 1.9, 1.1, gewaende);
    b.dach(() => b.at(0, 0, 0, Math.PI / 2, () => F.extrude(outward([[0.3, y0 + 1.4], [0.3, y0 + 1.52], [3.7, y0 + 1.95], [3.7, y0 + 1.83]]), -2.2, 0.4, schiefer, { bottom: true })));
    fallrohr(b, -r + 0.12, 13);
  });
}

export const roudePetzLuxemburg = bauwerk(46.6, 16.6, 24.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  boerse(b);
  neunzehn(b);
  einundzwanzig(b);
  dreiundzwanzig(b);
  fuenfundzwanzig(b);
  genistre(b);
}));
