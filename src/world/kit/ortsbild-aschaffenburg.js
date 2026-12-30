// Aschaffenburg, Schloss Johannisburg vom Schlossplatz aus: ein Geviert aus rotem Sandstein mit vier gleichen Ecktürmen, in der Mitte jeder Seite
// ein geschweifter Giebel, vorn das Portal mit dem Balkon. Hinten schaut der alte Bergfried über das Dach.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet ist in Metern, am Schluss kommt der Maßstab dazu. +z zeigt zum Platz, die Wand des vorderen Flügels steht bei z = 0.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { DACH } from '../../curve.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { chamfer, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach } from './ortsbild-landsberg.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const FARBE = {
  stein: mix(mix(STEIN.rotsand, FASSADE.ziegelrot, 0.2), FASSADE.rosenstein, 0.32), hell: mix(mix(STEIN.rotsand, FASSADE.lehm, 0.2), FASSADE.rosenstein, 0.55), sims: mix(mix(HOLZ.schwarz, DECKE.braun, 0.4), FASSADE.schiefer, 0.35), ecke: mix(mix(STEIN.rotsand, HOLZ.schwarz, 0.4), FASSADE.schiefer, 0.2),
  schiefer: mix(DECKE.schiefer, FASSADE.stahl, 0.3), haube: mix(DECKE.schiefer, DECKE.zinn, 0.4), blei: mix(DECKE.zinn, FASSADE.alu, 0.5), rinne: mix(FASSADE.zink, FASSADE.blech, 0.5), knauf: mix(FASSADE.schiefer, P.ink, 0.3),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.45), tief: mix(DUNKEL, HOLZ.schwarz, 0.4), eisen: mix(HOLZ.schwarz, P.ink, 0.5), putz: mix(FASSADE.sandstein, FASSADE.muschel, 0.35),
};
const EBEN = { caps: 'f', sides: false };
const VORN = { skip: 'k', bottom: true };

const A = 6.8; // halbe Breite eines Turms
const [TX, TV, TH] = [36.95, -3.6, -31.9]; // Mitte der Türme: links und rechts, vorn, hinten
const FL = { t: 13.5, x: 40.55, vorn: 0, hinten: -34.5, traufe: 16.4, first: 25.2 }; // Flügel: Tiefe, Außenwände, Traufe, First
const GESCHOSS = [5.9, 11.1, 16.4, 19.8, 23.2]; // die dunklen Gesimse
const [GANG, ACHT, HAUBE] = [26.6, 31.2, 35.6]; // Umgang, Fuß des Achtecks, Fuß der Haube
const NEIGUNG = (FL.first - FL.traufe) / (FL.t / 2 + 0.38);
const achteck = a => chamfer(2 * a, 2 * a, a * (2 - Math.SQRT2));
const [MZ, RZ] = [(TV + TH) / 2, FL.hinten + FL.t / 2]; // Mitte der Seiten, First des hinteren Flügels

/**
 * Fenster mit steinernem Kreuz oder Pfosten in einem glatten Rahmen, Fuß der Scheiben bei y. art: was darüber sitzt, 'd' Dreieck, 's' Segmentbogen,
 * 'f' flacher Aufsatz, 'r' Rollwerk, '' nichts. quer: mit einem Querstab im oberen Drittel.
 */
function fenster(b, x, y, w, h, art, quer = true, wo = 0) {
  const { F, G, lod } = b;
  const { hell, glas, sims } = FARBE;
  const licht = b.brennt(wo + x, y);
  if (lod) {
    F.rect(x, y - 0.2, 0.03, w + 0.56, h + 0.46, hell);
    G.rect(x, y, 0.07, w, h, glas, { licht });
    if (art === 'd' || art === 's') flach(b, [[-w / 2 - 0.4, 0], [w / 2 + 0.4, 0], [0, 0.62]], x, y + h + 0.42, 0.05, hell);
    return;
  }
  F.box(x, y - 0.22, 0.045, w + 0.56, h + 0.5, 0.11, hell, VORN);
  const [p, q] = [w / 2 - 0.09, h * 0.66];
  for (const s of [-1, 1]) {
    const m = x + s * (w / 4 + 0.045);
    if (!quer) { G.rect(m, y, 0.108, p, h, glas, { licht }); continue; }
    G.rect(m, y, 0.108, p, q - 0.07, glas, { licht });
    G.rect(m, y + q + 0.07, 0.108, p, h - q - 0.07, glas, { licht });
  }
  const o = y + h + 0.36;
  const r = w / 2 + 0.42;
  if (art === 'd') {
    F.extrude([[x - r, o], [x + r, o], [x, o + 0.68]], 0, 0.2, hell, { bottom: true });
    F.extrude([[x - r + 0.36, o + 0.1], [x + r - 0.36, o + 0.1], [x, o + 0.52]], 0.2, 0.21, FARBE.ecke, EBEN);
  } else if (art === 's') {
    F.extrude(flachbogen(x, 2 * r, o, 0.2, 0.42, 6), 0, 0.2, hell, { bottom: true });
    F.box(x, o + 0.06, 0.2, 0.34, 0.46, 0.14, FARBE.ecke, VORN);
  } else if (art === 'f') flach(b, [[-r * 0.8, 0], [r * 0.8, 0], [r * 0.5, 0.4], [0, 0.6], [-r * 0.5, 0.4]], x, o - 0.02, 0.05, hell);
  else if (art === 'r') {
    flach(b, [[-r * 1.02, 0], [r * 1.02, 0], [r * 0.62, 0.3], [0, 0.44], [-r * 0.62, 0.3]], x, o - 0.03, 0.09, hell);
    for (const s of [-1, 1]) flach(b, [[-0.1, -h * 0.34], [0.12, -h * 0.2], [0.16, 0.02], [-0.1, 0.02]].map(([u, v]) => [s * u, v]), x + s * (w / 2 + 0.36), y + h + 0.24, 0.07, hell);
  }
  if (quer) F.box(x, y - 0.3, 0.08, w + 0.7, 0.12, 0.2, sims, VORN);
}

// ---- Die Ecktürme ---------------------------------------------------------------------------------------------------------------------------------
/** Eine Seite eines Turms, die Wand bei z = 0. wo: welche Fenster man sieht, [Spalten unten, Spalten oben]. */
function turmseite(b, unten, oben, wo) {
  const { F, lod } = b;
  const { stein, ecke, hell, tief } = FARBE;
  const nah = !lod && unten.length > 0;
  for (const s of unten) {
    fenster(b, s * 2.75, 1.55, 1.9, 2.7, 'f', true, wo);
    fenster(b, s * 2.75, 6.95, 1.9, 2.55, 's', true, wo);
    fenster(b, s * 2.75, 12.15, 1.9, 2.4, 'd', true, wo);
  }
  for (const s of oben) for (const y of [17.45, 20.85, 24.15]) if (unten.length || y > 18) fenster(b, s * 2.75, y, 1.65, 1.55, 'r', false, wo);
  // Eckquader, an den Türmen dunkler als die Wand
  if (nah) for (const s of [-1, 1]) for (let y = 0.75, i = 0; y < 25; y += 0.86, i++) if (!GESCHOSS.some(g => y + 0.44 > g - 0.05 && y < g + 0.4)) F.rect(s * (A - (i % 2 ? 0.36 : 0.5)), y, 0.014, i % 2 ? 0.72 : 1, 0.44, ecke);
  // unter dem Umgang die Köpfe, darüber die Brüstung
  if (nah) for (let i = 0; i < 9; i++) F.frust(-5.8 + i * 1.45, GANG - 1.15, 0.2, 0.3, 0.3, 0.5, 0.7, 0.62, i % 2 ? hell : ecke, { skip: 'kt', bottom: true });
  const r = A + 0.62;
  b.at(0, GANG + 0.24, 0.52, 0, () => {
    F.box(0, 0, 0, 2 * r, 1.15, 0.24, stein, { skip: 'b' });
    if (lod) return void F.rect(0, 0.24, 0.135, 2 * r - 0.5, 0.6, ecke);
    F.box(0, 0.98, 0, 2 * r + 0.1, 0.24, 0.42, hell, { bottom: true });
    for (let i = 0; i < 7; i++) F.box(-r + 0.25 + (i * (2 * r - 0.5)) / 6, 0, 0.06, 0.42, 1, 0.3, hell, { skip: 'kbt' });
    if (nah) for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) F.rect(-r + 0.25 + ((i + (k + 1) / 6) * (2 * r - 0.5)) / 6, 0.2, 0.134, 0.15, 0.72, tief);
  });
  // das zurückgesetzte Geschoss und das Achteck haben auf jeder Seite ein Fenster
  b.at(0, 0, -0.85, 0, () => { fenster(b, 0, GANG + 1.6, 1.7, 1.75, 'r', false, wo); });
  b.at(0, 0, -1, 0, () => { fenster(b, 0, ACHT + 1.35, 1.6, 1.9, '', false, wo); });
}
function haube(b) {
  const { F, lod } = b;
  const { haube: dach, blei, knauf, tief } = FARBE;
  const o = { top: false };
  // vom Achteck geschweift nach innen bis unter die offene Laterne
  const profil = lod ? [[6.35, 0], [5.6, 1.2], [4.55, 4.2], [2.6, 6.4], [2.15, 7.2]] : [[6.35, 0], [5.8, 0.75], [5.4, 2], [4.75, 3.9], [3.75, 5.4], [2.65, 6.4], [2.15, 6.9], [2.15, 7.3]];
  b.dach(() => loft(F, profil.map(([a, y]) => [achteck(a), HAUBE + y]), dach, o), DACH);
  const L = HAUBE + 7.3; // Fuß der Laterne
  b.dach(() => loft(F, [[achteck(2.15), L - 0.02], [achteck(2.75), L + 0.02], [achteck(2.75), L + 0.22], [achteck(0.2), L + 0.26]], blei, o));
  for (const [x, z] of achteck(2.38)) F.rod([x, L + 0.2, z], [x, L + 2.15, z], 0.17, blei, { seg: lod ? 3 : 5 });
  const K = L + 2.05;
  loft(F, [[achteck(2.2), K], [achteck(2.62), K + 0.02], [achteck(3), K + 0.22]], knauf, { bottom: true, top: false });
  const kappe = lod ? [[3.05, 0.2], [2.4, 1], [1, 3.4], [0.2, 4.4], [0.09, 7]] : [[3.05, 0.2], [2.55, 0.75], [2.1, 1.9], [1.35, 3.1], [0.6, 3.9], [0.26, 4.5], [0.09, 7]];
  b.dach(() => loft(F, kappe.map(([a, y]) => [achteck(a), K + y]), dach, o), DACH);
  b.dach(() => F.ball(0, K + 7.1, 0, 0.44, knauf, { ws: lod ? 5 : 8, hs: lod ? 3 : 5 }));
  F.rod([0, K + 7.3, 0], [0, K + 10.4, 0], 0.07, knauf, { seg: 4 });
  if (lod) return;
  b.dach(() => F.box(0.24, K + 9.3, 0, 0.62, 0.42, 0.05, knauf, { bottom: true }));
  // Grate aus Blei auf den acht Kanten, kleine Gauben in den Flächen
  const grat = (p, y0) => { for (let i = 0; i < 8; i++) for (let k = 0; k + 1 < p.length; k++) { const [q, r] = [achteck(p[k][0])[i], achteck(p[k + 1][0])[i]]; F.rod([q[0], y0 + p[k][1], q[1]], [r[0], y0 + p[k + 1][1], r[1]], 0.09, blei, { seg: 3 }); } };
  b.dach(() => { grat([1, 3, 4, 5].map(i => profil[i]), HAUBE); grat([0, 2, 4].map(i => kappe[i]), K); });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    F.box(0, HAUBE + 1.5, 5.2, 0.8, 0.9, 0.9, dach, { skip: 'kbt' });
    F.rect(0, HAUBE + 1.6, 5.665, 0.52, 0.66, tief);
    b.dach(() => F.extrude([[-0.62, HAUBE + 2.32], [0.62, HAUBE + 2.32], [0, HAUBE + 2.95]], 4.4, 5.82, blei, { bottom: true }));
  });
}
/** Ein Turm um x = z = 0. seiten: vorn, rechts, hinten, links jeweils [Spalten unten, Spalten oben]. */
function turm(b, seiten, nr) {
  const { F } = b;
  const { stein, sims, hell } = FARBE;
  F.box(0, 0, 0, 2 * A, GANG, 2 * A, stein, { skip: 'bt' });
  F.box(0, 0, 0, 2 * A + 0.4, 0.62, 2 * A + 0.4, sims);
  for (const y of GESCHOSS) F.box(0, y, 0, 2 * A + 0.56, 0.3, 2 * A + 0.56, sims, { bottom: true });
  F.frust(0, GANG - 0.5, 0, 2 * A + 0.1, 2 * A + 0.1, 2 * A + 1.4, 2 * A + 1.4, 0.5, stein, { bottom: true, skip: 't' });
  F.box(0, GANG, 0, 2 * A + 1.5, 0.26, 2 * A + 1.5, sims, { bottom: true });
  // zurückgesetztes Geschoss, darauf das Achteck mit den schrägen Steinen in den Ecken
  const [c, a] = [A - 0.85, A - 1];
  F.box(0, GANG + 0.24, 0, 2 * c, ACHT - GANG - 0.4, 2 * c, stein, { skip: 'bt' });
  F.box(0, ACHT - 0.3, 0, 2 * c + 0.7, 0.3, 2 * c + 0.7, sims, { bottom: true });
  loft(F, [[achteck(a), ACHT - 0.05], [achteck(a), HAUBE - 0.2]], stein, { top: false });
  loft(F, [[achteck(a + 0.02), HAUBE - 0.6], [achteck(a + 0.5), HAUBE - 0.12], [achteck(a + 0.5), HAUBE + 0.03]], sims, { bottom: true });
  const e = a * (Math.SQRT2 - 1);
  for (const [u, v] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const [p, q, r, s] = [[u * (c + 0.1), ACHT, v * (c + 0.1)], [u * a, ACHT, v * e], [u * e, ACHT, v * a], [(u * (a + e)) / 2 + u * 0.02, ACHT + 1.9, (v * (a + e)) / 2 + v * 0.02]];
    const dreh = u * v > 0;
    F.tri(...(dreh ? [p, q, s] : [q, p, s]), hell);
    F.tri(...(dreh ? [r, p, s] : [p, r, s]), hell);
  }
  haube(b);
  for (const [i, s] of seiten.entries()) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, A, 0, () => turmseite(b, s[0], s[1], nr * 40 + i * 9)));
}

// ---- Die Giebel -----------------------------------------------------------------------------------------------------------------------------------
function obelisk(b, x, y, z, h, w = 0.62) {
  const { F, lod } = b;
  F.box(x, y, z, w, h * 0.22, w, FARBE.stein, { skip: 'b' });
  if (!lod) F.box(x, y + h * 0.22, z, w * 1.3, 0.12, w * 1.3, FARBE.ecke, { bottom: true });
  F.frust(x, y + h * 0.22 + (lod ? 0 : 0.12), z, w * 0.72, w * 0.72, 0.04, 0.04, h * 0.76, FARBE.ecke, { skip: 'bt' });
}
/** Seitliche Schwünge eines Giebelgeschosses: innen bei x0, außen bei x1, von y0 bis y1, unten mit einer Schnecke. */
function schwung(b, x0, x1, y0, y1) {
  const { F, lod } = b;
  const [w, h] = [x1 - x0, y1 - y0];
  const r = w * 0.24;
  const form = lod ? [[0, 0], [w, 0], [w, h * 0.24], [w * 0.5, h * 0.42], [w * 0.22, h * 0.86], [0, h]]
    : [[0, 0], [w, 0], [w, h * 0.2], [w * 0.9, h * 0.3], [w * 0.7, h * 0.32], [w * 0.58, h * 0.44], [w * 0.62, h * 0.58], [w * 0.44, h * 0.66], [w * 0.28, h * 0.78], [w * 0.26, h * 0.94], [0, h]];
  for (const s of [-1, 1]) {
    F.extrude(outward(form.map(([u, v]) => [s * (x0 - 0.05 + u), y0 + v])), -0.3, 0.12, FARBE.stein);
    if (!lod) for (const [u, v, k] of [[w - r - 0.05, r + 0.04, 1], [w * 0.4, h * 0.5, 0.62]]) b.at(s * (x0 + u), y0 + v, 0.1, 0, () => { F.disc(0, 0, 0.05, r * k, FARBE.hell, { seg: 10 }); F.disc(0, 0, 0.065, r * k * 0.5, FARBE.ecke, { seg: 8 }); });
  }
}
/** Der Giebel über der Traufe, Mitte x = 0, die Wand bei z = 0: drei Geschosse mit Schwüngen, Gesimsen und Obelisken. */
function giebel(b, wo) {
  const { F, lod } = b;
  const { stein, hell, sims, ecke, schiefer } = FARBE;
  const [y1, y2, y3, y4] = [FL.traufe + 0.2, 19.8, 22.7, 24.3];
  const block = (r, u, o) => F.box(0, u, -0.17, 2 * r, o - u, 0.84, stein, { skip: 'bt' });
  const sims0 = (r, y, h = 0.34, vor = 0.5) => F.box(0, y - h / 2, vor / 2 - 0.35, 2 * r, h, vor + 0.7, sims, { bottom: true });
  sims0(6.75, y1 - 0.12, 0.4, 0.62);
  block(3.7, y1, y2);
  schwung(b, 3.7, 6.1, y1 + 0.08, y2 - 0.2);
  sims0(4.25, y2);
  block(1.95, y2, y3);
  schwung(b, 1.95, 3.6, y2 + 0.17, y3 - 0.2);
  sims0(2.75, y3);
  block(1.35, y3, y4);
  schwung(b, 1.35, 1.95, y3 + 0.17, y4 - 0.2);
  sims0(1.6, y4, 0.26, 0.42);
  F.extrude(arch(0, 1.4, y4 + 0.13, 0.78, lod ? 3 : 8), -0.3, 0.16, hell);
  for (const [x, y, h] of [[6.3, y1 + 0.08, 3.5], [3.75, y2 + 0.17, 2.5], [2.15, y3 + 0.17, 2.2], [1.1, y4 + 0.13, 2.1]]) for (const s of [-1, 1]) obelisk(b, s * x, y, -0.1, h, x > 5 ? 0.72 : 0.54);
  obelisk(b, 0, y4 + 0.86, -0.1, 2.8, 0.6);
  fenster2(b, y1 + 0.75, 1.5, 1.75, wo);
  fenster2(b, y2 + 0.72, 1.4, 1.5, wo + 3);
  if (!lod) {
    for (const [r, u, o] of [[3.42, y1 + 0.08, y2 - 0.17], [1.6, y1 + 0.08, y2 - 0.17], [1.66, y2 + 0.17, y3 - 0.17]]) for (const s of [-1, 1]) {
      F.box(s * r, u, 0.31, 0.42, o - u, 0.14, hell, { skip: 'kbt' });
      F.box(s * r, o - 0.3, 0.33, 0.58, 0.2, 0.2, ecke, VORN);
    }
    for (const s of [-1, 1]) {
      F.extrude(arch(s * 2.5, 0.86, y1 + 0.5, 2.1, 8), 0.25, 0.27, ecke, EBEN);
      F.box(s * 2.5, y1 + 0.4, 0.3, 1.02, 0.12, 0.14, hell, VORN);
    }
    // Konsolen mit Köpfen unter dem Gesims
    for (const x of [-3.42, -1.6, 1.6, 3.42]) F.frust(x, y1 - 1.35, 0.14, 0.34, 0.24, 0.56, 0.6, 1.05, hell, { skip: 'kt', bottom: true });
  }
  // das Dach hinter dem Giebel läuft bis in das große Dach
  const hinter = y => 0.38 - (y - FL.traufe) / NEIGUNG;
  const [u, o] = [FL.traufe + 0.55, y3 - 0.35];
  b.dach(() => { for (const s of [-1, 1]) { const q = [[s * 3.9, u, -0.5], [0, o, -0.5], [0, o, hinter(o) - 0.1], [s * 3.9, u, hinter(u) - 0.1]]; F.quad(...(s > 0 ? [q[0], q[3], q[2], q[1]] : q), schiefer); } }, DACH);
}
/** Das Fenster im Giebel: zwei Scheiben, Rahmen, Aufsatz. */
function fenster2(b, y, w, h, wo) {
  b.at(0, 0, 0.25, 0, () => fenster(b, 0, y, w, h, 'r', false, wo));
}

// ---- Die Flügel -----------------------------------------------------------------------------------------------------------------------------------
/** Gaube auf dem vorderen Dach: Mitte x, Fuß bei der Höhe y. */
function gaube(b, x, y, w, h) {
  const { F, lod } = b;
  const { schiefer, tief, haube: dach } = FARBE;
  const z = 0.38 - (y - FL.traufe) / NEIGUNG;
  const t = (h + 0.5) / NEIGUNG + 0.1;
  F.box(x, y - 0.1, z - t / 2, w, h + 0.1, t, schiefer, { skip: 'kbt' });
  F.rect(x, y + 0.14, z + 0.015, w - 0.3, h - 0.26, tief);
  const [r, v] = [w / 2 + 0.2, z + 0.22];
  const o = y + h;
  const e = 0.42;
  const zurueck = z - (h + e) / NEIGUNG - 0.05;
  b.dach(() => {
    F.quad([x - r, o, v], [x - 0.0, o + e, v - 0.35], [x, o + e, zurueck], [x - r, o, zurueck + 0.2], dach);
    F.quad([x + r, o, v], [x + r, o, zurueck + 0.2], [x, o + e, zurueck], [x, o + e, v - 0.35], dach);
    F.tri([x - r, o, v], [x + r, o, v], [x, o + e, v - 0.35], dach);
    if (!lod) F.quad([x - r, o - 0.01, zurueck + 0.2], [x + r, o - 0.01, zurueck + 0.2], [x + r, o - 0.01, v], [x - r, o - 0.01, v], dach);
  });
}
/** Satteldach mit dem First entlang x, von −r bis r, Mitte z = 0. */
function sattel(b, r) {
  const t = FL.t / 2 + 0.38;
  b.dach(() => { for (const s of [-1, 1]) { const q = [[-r, FL.traufe + 0.04, s * t], [r, FL.traufe + 0.04, s * t], [r, FL.first + 0.04, 0], [-r, FL.first + 0.04, 0]]; b.F.quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), FARBE.schiefer); } }, DACH);
  b.dach(() => b.F.box(0, FL.first - 0.02, 0, 2 * r, 0.14, 0.24, FARBE.blei));
}
/** Außenwand eines Flügels bei z = 0 von −r bis r mit Sockel, Gesimsen und Rinne. mitte: halbe Breite des Giebels, dort läuft keine Rinne. */
function wand(b, r, mitte) {
  const { F } = b;
  const { stein, sims, rinne } = FARBE;
  F.rect(0, 0, 0, 2 * r, FL.traufe + 0.2, stein);
  F.box(0, 0, 0.08, 2 * r, 0.62, 0.18, sims, { skip: 'kblr' });
  for (const y of GESCHOSS.slice(0, 2)) F.box(0, y, 0.1, 2 * r, 0.28, 0.24, sims, { skip: 'klr', bottom: true });
  for (const s of [-1, 1]) {
    const [m, w] = [(s * (r + mitte)) / 2, r - mitte];
    F.box(m, FL.traufe - 0.34, 0.16, w, 0.34, 0.36, stein, { skip: 'k', bottom: true });
    b.dach(() => F.box(m, FL.traufe - 0.08, 0.42, w, 0.2, 0.22, rinne, { bottom: true }));
  }
}
function stockwerke(b, x, wo, tuer = false) {
  if (!tuer) { fenster(b, x, 1.6, 1.45, 2.55, 'f', true, wo); fenster(b, x, 6.85, 1.45, 2.45, 's', true, wo); }
  fenster(b, x, 12.05, 1.45, 2.4, 'd', true, wo);
}
/** Das Portal: ein Rundbogen zwischen zwei Säulenpaaren, darüber der Balkon mit seiner Tür. */
function portal(b) {
  const { F, G, lod } = b;
  const { stein, hell, ecke, sims, tief, eisen, glas } = FARBE;
  F.extrude(arch(0, 3.3, 0.6, 4, lod ? 4 : 10), 0, 0.14, hell, { bottom: true, holes: [arch(0, 2.5, 0.6, 3.55, lod ? 4 : 10)], caps: 'f' });
  F.extrude(arch(0, 2.5, 0, 4.15, lod ? 4 : 10), 0.19, 0.21, tief, EBEN);
  if (!lod) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.box(s * 1.47, 0.9 + i * 0.72, 0.16, 0.5, 0.38, 0.12, stein, VORN);
  for (const s of [-1, 1]) {
    const m = s * 2.62;
    F.box(m, 0, 0.72, 1.9, 1.15, 1.45, ecke, { skip: 'kb' });
    F.box(m, 1.1, 0.72, 2.04, 0.16, 1.58, sims, VORN);
    for (const x of [m - 0.48, m + 0.48]) {
      F.rod([x, 1.2, 0.92], [x, 5, 0.92], 0.34, stein, { seg: lod ? 5 : 10 });
      if (!lod) for (const y of [1.3, 2.1, 2.9, 3.7]) F.rod([x, y, 0.92], [x, y + 0.36, 0.92], 0.4, mix(stein, ecke, 0.4), { seg: 10, caps: true });
    }
    F.box(m, 4.9, 0.78, 1.95, 0.3, 1.45, ecke, VORN);
    F.box(m, 5.2, 0.75, 1.75, 0.75, 1.35, stein, VORN);
  }
  F.box(0, 5.86, 0.98, 7.7, 0.34, 1.96, sims, VORN);
  // das Gitter aus Eisen
  const [r, v] = [3.72, 1.84];
  const rand = y => { F.box(0, y, v, 2 * r, 0.07, 0.07, eisen, { bottom: true }); for (const s of [-1, 1]) F.box(s * r, y, v / 2 + 0.05, 0.07, 0.07, v, eisen, { bottom: true, skip: 'k' }); };
  rand(7.2);
  const n = lod ? 9 : 31;
  if (!lod) rand(6.36);
  for (let i = 0; i < n; i++) F.rod([-r + (i * 2 * r) / (n - 1), 6.2, v], [-r + (i * 2 * r) / (n - 1), 7.24, v], i % 5 && !lod ? 0.025 : 0.045, eisen, { seg: 3 });
  if (!lod) for (const s of [-1, 1]) for (let i = 1; i < 7; i++) F.rod([s * r, 6.2, (i * v) / 7], [s * r, 7.24, (i * v) / 7], 0.025, eisen, { seg: 3 });
  // Tür zum Balkon, daneben zwei Nischen zwischen gestreiften Quadern
  F.box(0, 6.2, 0.05, 2.3, 3.45, 0.12, hell, VORN);
  G.rect(0, 6.24, 0.12, 1.6, 3.1, glas, { licht: b.brennt(0, 6) });
  if (lod) return;
  for (const [x, y, w, h] of [[0, 6.24, 0.14, 3.1], [0, 8.2, 1.6, 0.14]]) F.rect(x, y, 0.135, w, h, sims);
  F.extrude(flachbogen(0, 2.7, 9.75, 0.2, 0.42, 6), 0, 0.2, hell, { bottom: true });
  for (const s of [-1, 1]) {
    F.box(s * 2.35, 6.2, 0.04, 2, 3.1, 0.1, hell, VORN);
    for (let i = 0; i < 7; i++) F.rect(s * 2.35, 6.55 + i * 0.4, 0.096, 1.96, 0.05, ecke);
    F.box(s * 2.35, 6.3, 0.16, 0.6, 2.8, 0.2, ecke, VORN);
    F.box(s * 2.35, 9.24, 0.14, 2.24, 0.22, 0.32, sims, VORN);
    F.ball(s * 2.35, 9.66, 0.16, 0.26, ecke, { ws: 6, hs: 4 });
  }
}
function fluegel(b) {
  const { F, lod } = b;
  const { stein } = FARBE;
  const r = TX - A; // die Flügel stoßen an die Türme
  wand(b, r + 0.02, 6.5);
  for (let i = -5; i <= 5; i++) stockwerke(b, i * 5.4, i, i === 0);
  portal(b);
  giebel(b, 50);
  b.at(0, 0, -FL.t / 2, 0, () => sattel(b, r + 0.06));
  for (let i = 2; i <= 5; i++) for (const s of [-1, 1]) {
    gaube(b, s * (i * 5.4 - 0.5), 17.5, 1.5, 1.3);
    if (!lod || i % 2) gaube(b, s * (i * 5.4 - 0.4), 20.9, 1.1, 0.85);
  }
  // hinterer Flügel, Seiten und Hof; an den Seiten bleibt zwischen den Türmen nur Platz für den Giebel und drei Fenster je Stockwerk
  b.at(0, 0, RZ, 0, () => sattel(b, r + 0.06));
  b.at(0, 0, FL.hinten, Math.PI, () => F.rect(0, 0, 0, 2 * r + 0.04, FL.traufe + 0.2, stein));
  const [vorn, hinten] = [TV - A, TH + A];
  const l = (vorn - hinten) / 2;
  const innen = FL.x - FL.t;
  for (const s of [-1, 1]) {
    b.at(s * FL.x, 0, MZ, (s * Math.PI) / 2, () => { wand(b, l + 0.02, 6.5); for (const i of [-1, 0, 1]) stockwerke(b, i * 4.7, 60 + s * 9 + i); giebel(b, 60 + s * 9); });
    b.at(s * (FL.x - FL.t / 2), 0, MZ, Math.PI / 2, () => sattel(b, l + 0.06));
    b.at(s * innen, 0, (FL.hinten + FL.t - FL.t) / 2, (-s * Math.PI) / 2, () => F.rect(0, 0, 0, -FL.hinten - 2 * FL.t, FL.traufe + 0.2, stein));
  }
  F.rect(0, 0, FL.hinten + FL.t, 2 * innen, FL.traufe + 0.2, stein);
  b.at(0, 0, -FL.t, Math.PI, () => F.rect(0, 0, 0, 2 * innen, FL.traufe + 0.2, stein));
}
/** Der Bergfried der alten Burg im hinteren Flügel: heller Putz, vier Ecktürmchen, steiles Walmdach. */
function bergfried(b) {
  const { F, lod } = b;
  const { putz, haube: dach, ecke, sims, tief, knauf, blei, hell } = FARBE;
  const [r, oben, first] = [5.4, 29.2, 41.6];
  F.box(0, 0, 0, 2 * r, oben + 0.25, 2 * r, putz, { skip: 'bt' });
  F.box(0, oben - 0.35, 0, 2 * r + 0.3, 0.4, 2 * r + 0.3, ecke, { bottom: true });
  const [u, k] = [r + 0.32, 2.7];
  b.dach(() => {
    const [a, c, d, e] = [[-u, oben, u], [u, oben, u], [u, oben, -u], [-u, oben, -u]];
    const [f, g] = [[-k, first, 0], [k, first, 0]];
    F.quad(a, c, g, f, dach); F.quad(d, e, f, g, dach); F.tri(c, d, g, dach); F.tri(e, a, f, dach);
  }, DACH);
  for (const s of [-1, 1]) { F.rod([s * k, first - 0.2, 0], [s * k, first + 4, 0], 0.08, knauf, { seg: 4 }); b.dach(() => F.ball(s * k, first + 1.7, 0, 0.34, knauf, { ws: 6, hs: 4 })); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.at(x * (r - 0.1), 0, z * (r - 0.1), 0, () => {
    F.lathe(0, 0, 0, [[0.9, oben - 2.4], [1.6, oben - 0.8], [1.6, oben + 3.6]], [hell, putz], { seg: 8, top: false });
    F.lathe(0, 0, 0, [[1.6, oben + 3.3], [2.1, oben + 3.62]], sims, { seg: 8, top: false });
    b.dach(() => F.lathe(0, 0, 0, [[2.15, oben + 3.6], [0.08, oben + 9.2]], dach, { seg: 8, top: false }), DACH);
    b.dach(() => F.ball(0, oben + 9.3, 0, 0.2, knauf, { ws: 5, hs: 3 }));
    if (!lod && z > 0) b.at(0, 0, 0, 0, () => F.rect(0, oben + 1.3, 1.5, 0.55, 0.8, tief));
  });
  if (lod) return;
  const z = y => u - ((y - oben) * u) / (first - oben);
  for (const [x, y, w] of [[0, oben + 1.2, 1.7], [-2, oben + 3.3, 0.9], [2, oben + 3.3, 0.9], [-1.4, oben + 6.3, 0.9], [1.4, oben + 6.3, 0.9], [0, oben + 9.4, 0.8]]) {
    const h = w > 1.5 ? 1.8 : 0.9;
    F.box(x, y, z(y) - 0.5, w, h, 1.1, sims, { skip: 'kbt' });
    F.rect(x, y + 0.12, z(y) + 0.065, w - 0.26, h - 0.3, tief);
    b.dach(() => F.extrude([[x - w / 2 - 0.16, y + h], [x + w / 2 + 0.16, y + h], [x, y + h + w * 0.55]], z(y) - 1, z(y) + 0.2, blei, { bottom: true }));
  }
}

const S = 0.52;
export const schlossAschaffenburg = quader(bauwerk(46.4, 18.6, 30, b => {
  platzpflaster(b.F, -23.2, 23.2, 0, -19.8);
  b.xf([0, 0, 0.62], [0, 0, 0], S, () => {
    const [beide, keine, links, rechts] = [[-1, 1], [], [-1], [1]];
    // vorn sieht man die Türme von zwei Seiten bis zum Boden, von den hinteren nur die Außenseite und was über die Dächer ragt
    b.at(TX, 0, TV, 0, () => turm(b, [[beide, beide], [beide, beide], [keine, keine], [keine, rechts]], 1));
    b.at(-TX, 0, TV, 0, () => turm(b, [[beide, beide], [keine, links], [keine, keine], [beide, beide]], 2));
    b.at(TX, 0, TH, 0, () => turm(b, [[keine, rechts], [beide, beide], [keine, keine], [keine, keine]], 3));
    b.at(-TX, 0, TH, 0, () => turm(b, [[keine, links], [keine, keine], [keine, keine], [beide, beide]], 4));
    fluegel(b);
    b.at(0, 0, RZ, 0, () => bergfried(b));
  });
}), FARBE.stein);
