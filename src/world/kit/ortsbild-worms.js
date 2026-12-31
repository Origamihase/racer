// Worms, der Marktplatz am Siegfriedbrunnen: links die Dreifaltigkeitskirche mit ihrem Turm, daneben der gläserne Verbindungsbau auf Säulen
// und rechts das Haus zur Münze, die Stadtbibliothek. Hinter den Häusern steht der Kaiserdom mit seiner Ostseite.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Front des Kirchturms steht bei z = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { FLACH as EBEN, achteck, rundum } from './ortsbild-kirchen.js';
import { flachbogen } from './ortsbild-lueneburg.js';
import { bruestung } from './ortsbild-graz.js';
import { flach, leiste } from './ortsbild-landsberg.js';
import { figur } from './ortsbild-muenster.js';

const FARBE = {
  stein: mix(mix(mix(STEIN.rotsand, HOLZ.ochsenblut, 0.42), STEIN.bruch, 0.42), HOLZ.eiche, 0.1), pilaster: mix(mix(STEIN.rotsand, HOLZ.ochsenblut, 0.2), STEIN.bruch, 0.34), sims: mix(mix(mix(STEIN.rotsand, HOLZ.ochsenblut, 0.42), STEIN.bruch, 0.42), HOLZ.schwarz, 0.24), hell: mix(STEIN.rotsand, STEIN.tuff, 0.35),
  creme: mix(FASSADE.creme, PUTZ.land[1], 0.45), rosa: mix(STEIN.tufflicht, STEIN.tuff, 0.3), pink: mix(LACK.lachs, STEIN.tuff, 0.35),
  schiefer: mix(DECKE.schiefer, DECKE.anthrazit, 0.4), haube: mix(DECKE.anthrazit, DECKE.schiefer, 0.3), laterne: mix(FASSADE.zink, LACK.himmel, 0.3), blatt: P.ink, gold: P.gold, eisen: mix(P.darkMetal, P.ink, 0.4), patina: mix(DECKE.kupfer, DECKE.blechgruen, 0.25),
  platte: mix(STEIN.rotsand, FASSADE.kiesel, 0.62), bruest: mix(STEIN.rotsand, FASSADE.kiesel, 0.36), beton: mix(FASSADE.kiesel, FASSADE.beton, 0.42), bronze: mix(LACK.ocker, HOLZ.eiche, 0.6), untersicht: mix(HOLZ.eiche, HOLZ.braun, 0.4),
  glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), hellglas: mix(P.glass, FASSADE.frost, 0.42), weiss: FASSADE.weiss, tief: mix(DUNKEL, HOLZ.schwarz, 0.3), blei: mix(mix(P.glassDark, FASSADE.anthrazit, 0.5), P.ink, 0.45), sprosse: mix(FASSADE.anthrazit, P.ink, 0.3), tuer: mix(FASSADE.nussbaum, HOLZ.schwarz, 0.4),
  kupfer: mix(DECKE.kupfer, DECKE.blechgruen, 0.3), pflaster: STEIN.grauwacke, tafel: mix(LACK.tanne, P.ink, 0.45), figur: mix(STEIN.rotsand, HOLZ.ochsenblut, 0.45), saeule: mix(STEIN.rotsand, FASSADE.travertin, 0.4),
};
const TIEF_FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss ----------------------------------------------------------------------------------------------------------------------
const S = 0.72;
const KIRCHE = -16.35; // Mitte der Kirche
const [KB, TB, KT] = [12.3, 4.85, -25.6]; // halbe Breite der Kirche und des Turms, ihre Rückwand
const SEITE = -0.9; // so weit liegt die Wand neben dem Turm zurück
const TERRASSE = -9; // bis hier reichen die Plattformen neben dem Turm, dann beginnt das Dach
const [SOCKEL, KAPITELL, TRAUFE] = [4.1, 14.1, 17]; // Höhen: Sockelzone, Unterkante des Gebälks, Dachkante
const FIRST = 28.5;
const [HAUS0, HAUS1, HZ, HT] = [KIRCHE + KB, 28.9, -11.4, -23.4]; // das Haus zur Münze von der Kirche bis zur Giebelwand, vorn und hinten
const [RASTER, BAHN] = [6.9, 1.74]; // hier beginnt das Raster aus Beton, so breit ist ein Feld
const [HTRAUFE, HFIRST] = [13.9, 17.3];
const [GX1, GZ] = [5.9, -4.2]; // rechte und vordere Wand des Glasbaus

// ---- Die Kirche -------------------------------------------------------------------------------------------------------------------------
/** Pilaster um x: Sockel, Schaft und Kapitell. */
function pilaster(b, x, w, [y0, y1], farbe, kapitell = FARBE.sims) {
  const { F, lod } = b;
  F.box(x, y0, 0.13, w, y1 - y0, 0.3, farbe, { skip: 'kb', unten: !lod });
  F.box(x, y1 - 0.65, 0.2, w + 0.36, 0.65, 0.5, kapitell, { skip: 'kt', bottom: true });
  if (lod) return;
  F.box(x, y0, 0.2, w + 0.24, 0.4, 0.44, kapitell, { skip: 'kb' });
  for (const s of [-1, 1]) F.box(x + s * (w / 2 + 0.02), y1 - 0.95, 0.24, 0.34, 0.36, 0.4, kapitell, { skip: 'k', bottom: true });
}
/** Gebälk von x0 bis x1: Balken, Fries und das weit vorstehende Gesims, unten bei y. */
function gebaelk(b, x0, x1, y, [balken, fries, gesims], o = {}) {
  const { F, lod } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  const { vor = 0.9, farbe = FARBE.stein } = o;
  F.box(m, y, 0.18, l + 0.3, balken, 0.42, FARBE.sims, { skip: 'k', bottom: true });
  F.rect(m, y + balken, 0.03, l, fries, farbe);
  F.box(m, y + balken + fries, vor / 2 - 0.02, l + vor * 1.1, gesims, vor + 0.04, FARBE.sims, { skip: 'k', bottom: true });
  if (!lod) F.box(m, y + balken + fries - 0.28, vor * 0.26, l + vor * 0.5, 0.3, vor * 0.55, FARBE.hell, { skip: 'k', bottom: true });
}
/** Hohes Kirchenfenster mit Bleinetz um x; o.steg: Gewände. */
function kirchenfenster(b, x, w, y, h, rahmen) {
  const { F, lod } = b;
  const n = lod ? 5 : 10;
  F.extrude(arch(x, w + 0.7, y - 0.2, h + 0.55, n), 0, 0.16, rahmen, { caps: 'f' });
  F.extrude(arch(x, w, y, h, n), 0.17, 0.18, FARBE.blei, TIEF_FLACH);
  if (lod) return;
  for (const t of [-0.25, 0, 0.25]) F.rect(x + t * w, y, 0.2, 0.06, h - (t ? 0.24 : 0.05), FARBE.sprosse);
  for (let i = 1; i < 7; i++) F.rect(x, y + (i * (h - w / 2)) / 6.4, 0.2, w, 0.06, FARBE.sprosse);
}
/** Unten in der Front: Portal, das Fenster darüber mit den Voluten und die beiden Seitenfenster. */
function front(b) {
  const { F, lod } = b;
  const { stein, creme, hell, sims, tief, tuer } = FARBE;
  // der Turm steht ein wenig vor
  F.rect(0, 0, 0, 2 * TB, TRAUFE, stein);
  for (const s of [-1, 1]) {
    b.at(s * TB, 0, 0, (s * Math.PI) / 2, () => F.rect(s * 0.45, 0, 0, 0.9, TRAUFE, stein));
    F.rect((s * (KB + TB)) / 2, 0, SEITE, KB - TB, TRAUFE, stein);
  }
  F.rect(0, 5.7, 0.02, 5.1, KAPITELL - 5.7, creme);
  for (const s of [-1, 1]) {
    pilaster(b, s * 3.6, 1.8, [SOCKEL, KAPITELL], FARBE.pilaster);
    F.box(s * 3.6, 0, 0.26, 2.3, SOCKEL, 0.56, stein, { skip: 'kb' });
    b.at(0, 0, SEITE, 0, () => {
      F.rect(s * 8.3, SOCKEL, 0.02, 3.5, KAPITELL - SOCKEL, creme);
      pilaster(b, s * 5.75, 1.5, [SOCKEL, KAPITELL], FARBE.pilaster);
      pilaster(b, s * 11.15, 2, [SOCKEL, KAPITELL], FARBE.pilaster);
      F.box(s * 11, 0, 0.26, 2.5, SOCKEL, 0.56, stein, { skip: 'kb' });
      F.box(s * 5.95, 0, 0.26, 2.1, SOCKEL, 0.56, stein, { skip: 'kb' });
      kirchenfenster(b, s * 8.3, 2.1, 4.4, 7.8, hell);
      // der flache Giebel über dem Seitenfenster
      F.extrude(flachbogen(s * 8.3, 3, 13, 0.95, 0.75, lod ? 4 : 8), 0, 0.42, sims, { caps: 'f' });
      if (!lod) F.extrude(flachbogen(s * 8.3, 2.3, 13.05, 0.62, 0.5, 8), 0.42, 0.44, creme, TIEF_FLACH);
      gebaelk(b, s > 0 ? TB : -KB, s > 0 ? KB : -TB, KAPITELL, [0.7, 1.2, 1]);
    });
  }
  gebaelk(b, -TB, TB, KAPITELL, [0.7, 1.2, 1]);
  // das Portal
  F.extrude([[-2.1, 0], [2.1, 0], [2.1, 5.2], [-2.1, 5.2]], 0, 0.5, stein, { caps: 'f', holes: [arch(0, 2.3, 0.02, 3.95, lod ? 5 : 10)] });
  F.extrude(arch(0, 2.3, 0.02, 3.95, lod ? 5 : 10), 0.03, 0.05, tuer, TIEF_FLACH);
  F.box(0, 5.2, 0.4, 4.9, 0.4, 0.86, sims, { skip: 'k', bottom: true });
  F.box(0, 5.6, 0.22, 4.3, 0.62, 0.5, stein, { skip: 'k', bottom: true });
  // das Fenster darüber, unten von zwei Schnecken gehalten, oben ein geschweifter Bogen
  kirchenfenster(b, 0, 2.2, 6.3, 6.5, hell);
  F.extrude(flachbogen(0, 3.1, 13, 1.02, 0.55, lod ? 4 : 8), 0, 0.44, sims, { caps: 'f' });
  for (const s of [-1, 1]) {
    F.extrude(outward([[1.45, 6.22], [2.15, 6.22], [2.2, 6.75], [1.95, 7.1], [1.68, 7.5], [1.62, 9], [1.45, 9.3]].map(([x, y]) => [s * x, y])), 0, 0.22, stein, { caps: 'f' });
    if (lod) continue;
    F.extrude(circle(0.3, 9).map(([p, q]) => [s * 1.86 + p, 6.62 + q]), 0.22, 0.32, hell, { caps: 'f' });
    F.extrude(outward([[1.45, 9.4], [1.8, 9.5], [1.9, 10.4], [1.7, 11.2], [1.45, 11.5]].map(([x, y]) => [s * x, y])), 0, 0.24, sims, { caps: 'f' });
    for (const x of [-0.75, 0.75]) F.rect(x * s, 0.2, 0.07, 0.5, 2.2, tief);
  }
  // zwei Türflügel und das Gitter im Bogen
  if (!lod) { F.rect(0, 0.02, 0.08, 0.08, 2.75, hell); F.rect(0, 2.75, 0.08, 2.3, 0.14, hell); }
}
/** Rechte und linke Seite der Kirche: Wandfelder in Creme zwischen rosa Pilastern. */
function kirchenseite(b, s) {
  const { F, lod } = b;
  const { creme, pink, stein, sims, tief, hell } = FARBE;
  b.at(s * KB, 0, 0, (s * Math.PI) / 2, () => {
    const x = z => -s * z; // der Weg nach hinten
    const m = (z0, z1) => (x(z0) + x(z1)) / 2;
    F.rect(m(SEITE, KT), 0, 0, SEITE - KT, TRAUFE, creme);
    F.rect(m(SEITE, KT), 0, 0.03, SEITE - KT, SOCKEL, s > 0 ? stein : pink);
    leiste(b, m(SEITE, KT), SOCKEL - 0.3, SEITE - KT, 0.34, 0.24, sims);
    const [y0, y1] = [SOCKEL, KAPITELL];
    pilaster(b, x(-2.02), 2, [y0, y1], FARBE.pilaster);
    for (const z of [-8.3, -13.1, -17.9, -22.7]) pilaster(b, x(z), 1.5, [y0, y1], pink);
    const [a, e] = [Math.min(x(SEITE), x(KT)), Math.max(x(SEITE), x(KT))];
    gebaelk(b, a, e, KAPITELL, [0.7, 1.2, 1], { farbe: creme });
    if (s < 0) for (const z of [-5.4, -10.7, -15.5, -20.3]) kirchenfenster(b, x(z), 2.1, 4.6, 7.6, hell);
    else {
      // die vergitterte Tür zwischen Kirchturm und Glasbau
      F.extrude(arch(x(-3.6 + 0.35), 1.5, 0, 3.4, lod ? 5 : 9), 0.05, 0.3, hell, { caps: 'f', holes: [arch(x(-3.6 + 0.35), 1.1, 0.02, 3.1, lod ? 4 : 8)] });
      F.extrude(arch(x(-3.6 + 0.35), 1.1, 0.02, 3.1, lod ? 4 : 8), 0.05, 0.06, tief, TIEF_FLACH);
    }
  });
}
/** Die vier Seiten des Turms über dem Dach. */
function glockengeschoss(b, i) {
  const { F, lod } = b;
  const { stein, rosa, pilaster: pil, sims, hell, tief } = FARBE;
  const vorn = i === 0;
  F.rect(0, TRAUFE, 0.12, 2 * TB + 0.24, 3.3, stein);
  F.box(0, 20.2, 0.2, 2 * TB + 0.56, 0.4, 0.44, sims, { skip: 'k', bottom: true });
  F.rect(0, 20.5, 0, 2 * TB, 8.8, vorn ? stein : rosa);
  for (const s of [-1, 1]) pilaster(b, s * 3.85, 1.7, [20.6, 28.2], pil);
  gebaelk(b, -TB, TB, 28.2, [0.4, 0.7, 1.2], { vor: 0.95 });
  if (i === 2) return;
  // die Schallöffnung mit ihren Brettern, darüber ein flacher Bogen
  const n = lod ? 5 : 9;
  F.extrude(arch(0, 2.7, 22.5, 5, n), 0, 0.2, hell, { caps: 'f' });
  F.extrude(arch(0, 1.95, 22.8, 4.3, n), 0.21, 0.22, tief, TIEF_FLACH);
  F.extrude(flachbogen(0, 3, 27.35, 0.6, 0.4, lod ? 3 : 6), 0, 0.42, sims, { caps: 'f' });
  if (!lod) for (let k = 0; k < 8; k++) F.rect(0, 22.95 + k * 0.4, 0.24, 1.85, 0.14, FARBE.pilaster);
}
function kirchturm(b) {
  const { F, lod } = b;
  const { stein, hell, sims, haube, laterne, blatt, gold, tief, eisen, patina, weiss, glas } = FARBE;
  b.at(0, 0, -TB, 0, () => {
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, TB, 0, () => glockengeschoss(b, i)));
    F.box(0, 30.44, 0, 2 * TB + 1.4, 0.08, 2 * TB + 1.4, sims, { bottom: true });
    for (let i = 0; i < 4; i++) if (i !== 2) b.at(0, 0, 0, (i * Math.PI) / 2, () => { bruestung(b, -TB + 0.1, TB - 0.1, 30.5, TB - 0.25, 1.7, stein); if (!lod) for (const x of [-TB + 0.3, -1.6, 1.6, TB - 0.3]) F.box(x, 30.5, TB - 0.25, 0.6, 1.76, 0.42, hell, { skip: 'b' }); });
    // das Achteck mit den Uhren
    const r = 3.5;
    const ring = d => achteck(d / EBEN);
    loft(F, [[ring(r), 30.4], [ring(r), 40.1]], stein, { top: false });
    rundum(b, 8, r, i => {
      const n = lod ? 4 : 7;
      const kl = y => { F.extrude(arch(0, 1.4, y - 0.12, 2, n), 0, 0.1, hell, { caps: 'f' }); F.extrude(arch(0, 1.02, y, 1.7, n), 0.11, 0.12, weiss, TIEF_FLACH); for (const s of [-1, 1]) for (const k of [0, 1]) if (!lod || !k) F.rect(s * 0.24, y + 0.08 + k * 0.7, 0.14, 0.38, lod ? 1.3 : 0.6, glas); };
      kl(34.2);
      if (i % 2) { kl(37.3); return; }
      if (i === 4) return;
      flach(b, circle(1.4, lod ? 10 : 18), 0, 38.5, 0.03, blatt);
      if (lod) return;
      for (let k = 0; k < 12; k++) b.xf([0, 38.5, 0.05], [0, 0, (k * Math.PI) / 6], 1, () => F.rect(0, 0.98, 0, 0.11, 0.32, gold));
      for (const [a, l] of [[1.05, 0.95], [-1.05, 0.72]]) b.xf([0, 38.5, 0.07], [0, 0, a], 1, () => F.rect(0, -0.22, 0, 0.13, l + 0.22, gold));
    });
    loft(F, [[ring(3.55), 39.9], [ring(3.8), 40.4], [ring(4.15), 40.9], [ring(4.15), 41.05]], sims, { bottom: true });
    b.dach(() => loft(F, [[ring(4.12), 41.05], [ring(3.3), 41.6], [ring(2.92), 42.2], [ring(2.76), 42.9], [ring(2.45), 43.5], [ring(1.9), 43.95]], haube));
    // die offene Laterne mit dem Glockenspiel
    const [l, breit] = [1.8, 1.8 * 2 * Math.tan(Math.PI / 8)];
    if (lod) { loft(F, [[ring(l), 43.8], [ring(l), 47.1]], laterne, { top: false }); rundum(b, 8, l, () => F.extrude(arch(0, 1, 44.3, 2.5, 3), 0.02, 0.03, tief, TIEF_FLACH)); }
    else {
      rundum(b, 8, l, () => F.extrude([[-breit / 2, 43.8], [breit / 2, 43.8], [breit / 2, 47.1], [-breit / 2, 47.1]], -0.16, 0, laterne, { caps: 'fb', holes: [arch(0, 1, 44.35, 2.45, 7)] }));
      F.box(0, 46.82, 0, 3.4, 0.12, 0.14, eisen, { bottom: true });
      F.frust(0, 45.3, 0, 1, 1, 0.42, 0.42, 0.85, eisen, { bottom: true }); F.box(0, 46.1, 0, 0.12, 0.76, 0.12, eisen, { skip: 'tb' });
      for (const s of [-1, 1]) { F.frust(s, 45.7, 0, 0.5, 0.5, 0.22, 0.22, 0.6, eisen, { bottom: true }); F.box(s, 46.25, 0, 0.08, 0.6, 0.08, eisen, { skip: 'tb' }); }
    }
    loft(F, [[ring(1.85), 46.95], [ring(2.3), 47.35], [ring(2.3), 47.5]], laterne, { bottom: true });
    b.dach(() => loft(F, [[ring(2.27), 47.5], [ring(1.95), 47.85], [ring(1.86), 48.6], [ring(1.5), 49], [ring(1.12), 49.15]], haube));
    loft(F, [[ring(1.1), 49], [ring(1.1), 50.75]], laterne, { top: false });
    if (!lod) rundum(b, 8, 1.1, () => { F.extrude(arch(0, 0.5, 49.4, 1.15, 5), 0.02, 0.03, eisen, TIEF_FLACH); for (let k = 0; k < 4; k++) F.rect(0, 49.5 + k * 0.23, 0.045, 0.44, 0.1, weiss); });
    loft(F, [[ring(1.15), 50.6], [ring(1.5), 50.95], [ring(1.5), 51.1]], laterne, { bottom: true });
    b.dach(() => loft(F, [[ring(1.47), 51.1], [ring(1.2), 51.4], [ring(1.12), 52], [ring(0.8), 52.4], [ring(0.16), 52.55]], haube));
    F.cyl(0, 52.4, 0, 0.2, 0.14, 1.5, patina, { seg: 6 });
    F.ball(0, 54.2, 0, 0.55, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    F.box(0, 54.6, 0, 0.12, 2.6, 0.12, eisen, { bottom: true });
    F.box(0, 55.8, 0, 1.3, 0.12, 0.12, eisen, { bottom: true });
    F.extrude([[-0.45, 57.35], [-0.2, 57.05], [0.2, 57.05], [0.4, 57.4], [0.62, 57.9], [0.3, 57.98], [0.12, 57.55], [-0.12, 57.6], [-0.3, 57.95], [-0.5, 57.75]], -0.05, 0.05, gold);
  });
}
/** Kleine Dachgaube auf der Schräge, die nach s zeigt. */
function gaube(b, s, z, t) {
  const { F } = b;
  const [x, y] = [s * (KB + 0.5 - t * (KB + 0.5)), TRAUFE + 0.05 + t * (FIRST - TRAUFE)];
  b.at(x, y - 0.3, z, (s * Math.PI) / 2, () => {
    F.box(0, 0, 0.15, 0.95, 1.15, 1.3, FARBE.weiss, { skip: 'btk' });
    F.rect(0, 0.4, 0.82, 0.6, 0.6, FARBE.tief);
    b.dach(() => { for (const p of [-1, 1]) F.quad(...(p > 0 ? [[0.72, 1.05, 1], [0.72, 1.05, -1.1], [0, 1.65, -1.5], [0, 1.65, 1]] : [[-0.72, 1.05, -1.1], [-0.72, 1.05, 1], [0, 1.65, 1], [0, 1.65, -1.5]]), FARBE.haube); });
    F.tri([-0.72, 1.05, 0.98], [0.72, 1.05, 0.98], [0, 1.65, 0.98], FARBE.schiefer);
  });
}
function kirche(b) {
  const { F, lod } = b;
  const { schiefer, rosa, stein, hell, sims } = FARBE;
  front(b);
  for (const s of [-1, 1]) kirchenseite(b, s);
  b.at(0, 0, KT, Math.PI, () => { F.rect(0, 0, 0, 2 * KB, TRAUFE, rosa); F.tri([-KB, TRAUFE, 0], [KB, TRAUFE, 0], [0, FIRST - 0.05, 0], rosa); });
  // die Plattformen neben dem Turm mit ihrem Geländer
  const p = KB + 0.7;
  for (const s of [-1, 1]) {
    F.box((s * (p + TB)) / 2, TRAUFE, (TERRASSE + SEITE + 0.6) / 2, p - TB, 0.06, SEITE + 0.6 - TERRASSE, sims, { skip: 'b' });
    bruestung(b, s > 0 ? TB + 0.2 : -KB, s > 0 ? KB : -TB - 0.2, TRAUFE + 0.06, SEITE - 0.1, 1.9, stein);
    b.at(s * (KB - 0.1), 0, 0, (s * Math.PI) / 2, () => { const [q0, q1] = [-s * (SEITE - 0.3), -s * TERRASSE]; bruestung(b, Math.min(q0, q1), Math.max(q0, q1), TRAUFE + 0.06, 0, 1.9, stein); });
    if (!lod) for (const x of [TB + 0.6, 8.6, KB - 0.25]) F.box(s * x, TRAUFE + 0.06, SEITE - 0.1, 0.8, 1.96, 0.5, hell, { skip: 'b' });
  }
  // das Walmdach dahinter
  const [e, y, g] = [KB + 0.5, TRAUFE + 0.05, TERRASSE - 11];
  b.dach(() => {
    F.tri([-e, y, TERRASSE], [e, y, TERRASSE], [0, FIRST, g], schiefer);
    F.quad([e, y, TERRASSE], [e, y, KT], [0, FIRST, KT], [0, FIRST, g], schiefer);
    F.quad([-e, y, KT], [-e, y, TERRASSE], [0, FIRST, g], [0, FIRST, KT], schiefer);
  });
  F.ball(0, FIRST + 0.3, g, 0.35, FARBE.patina, { ws: 6, hs: 4 });
  for (const s of [-1, 1]) for (const [z, t] of [[-17, 0.24], [-21, 0.24], [-19.6, 0.5], [-23.4, 0.5]]) if (!lod || t > 0.4) gaube(b, s, z, t);
  kirchturm(b);
}

// ---- Das Haus zur Münze -----------------------------------------------------------------------------------------------------------------
/** Raster aus Beton mit n Feldern je Stockwerk ab x0: oben das Fenster in seinem goldbraunen Rahmen, darunter die Brüstung aus rotem Stein. */
function raster(b, x0, n) {
  const { F, G, lod } = b;
  const { beton, bruest, bronze, glas } = FARBE;
  const l = n * BAHN;
  F.rect(x0 + l / 2, 3.2, 0.04, l, 9.9, bruest);
  for (let i = 0; i <= n; i++) F.box(x0 + i * BAHN, 3.2, 0.17, i % n ? 0.26 : 0.34, 9.9, 0.34, beton, { skip: 'kbt' });
  for (const [y, h] of [[3, 0.32], [12.95, 0.34]]) F.box(x0 + l / 2, y, 0.2, l + 0.36, h, 0.42, beton, { skip: 'k', bottom: true });
  for (let i = 0; i < n; i++) for (const y of [4.45, 7.75, 11]) {
    const x = x0 + (i + 0.5) * BAHN;
    F.rect(x, y, 0.07, 1.42, 1.95, bronze);
    G.rect(x, y + 0.12, 0.09, 1.18, 1.71, glas, { licht: b.brennt(x, y) });
    if (!lod) F.box(x, y - 0.1, 0.12, 1.44, 0.1, 0.24, beton, { skip: 'k', bottom: true });
  }
}
/** Volker von Alzey, der Spielmann, sitzt unter seinem Steindach an der Giebelwand. */
function spielmann(b, x) {
  const { F, lod } = b;
  const { figur: stein, platte, tief } = FARBE;
  F.box(x, 3.7, 0.3, 0.8, 0.9, 0.62, platte, { skip: 'k', bottom: true });
  F.box(x, 4.6, 0.42, 1.5, 0.5, 0.86, stein, { skip: 'k', bottom: true });
  F.box(x, 5.1, 0.3, 0.9, 0.55, 0.6, stein, { skip: 'k' });
  figur(b, x, 5.45, 0.42, 1.55, stein);
  F.frust(x, 7.3, 0.42, 2.1, 0.9, 1.6, 0.7, 0.5, stein, { bottom: true });
  if (lod) return;
  // Beine, Arm und Laute
  for (const s of [-1, 1]) b.xf([x + s * 0.24, 5.15, 0.72], [0, 0, s * 0.4], 1, () => F.box(0, 0, 0, 0.24, 0.72, 0.26, stein, { bottom: true }));
  b.xf([x + 0.12, 6.15, 0.72], [0, 0, -0.5], 1, () => { F.box(0, 0, 0, 0.34, 0.44, 0.16, stein, { bottom: true }); F.box(0, 0.44, 0, 0.1, 0.55, 0.1, stein, { bottom: true }); F.rect(0, 0.12, 0.09, 0.12, 0.12, tief); });
}
function muenze(b) {
  const { F, G, lod } = b;
  const { platte, schiefer, bronze, glas, tafel, untersicht, kupfer, tief, weiss } = FARBE;
  const [m, l, d] = [(HAUS0 + HAUS1) / 2, HAUS1 - HAUS0, HZ - HT];
  b.at(0, 0, HZ, 0, () => {
    F.rect(m, 0, 0, l, HTRAUFE, platte);
    raster(b, RASTER, 12);
    // unten kleine Fenster, ganz rechts die Tafel aus Bronze
    for (let i = 0; i < 11; i++) { const x = RASTER + (i + 0.5) * BAHN; F.rect(x, 1.2, 0.03, 1.22, 1.62, bronze); G.rect(x, 1.31, 0.05, 1, 1.4, glas, { licht: b.brennt(x, 1) }); }
    F.box(RASTER + 11.7 * BAHN, 1.6, 0.04, 1.6, 0.9, 0.08, tafel, { skip: 'k', bottom: true });
    // kleine Lichter oben in der glatten Wand über dem Glasbau
    if (!lod) for (const [x, y] of [[0.2, 11.9], [1, 11.6], [1.9, 12.1], [2.7, 11.8], [3.5, 12.4], [4.3, 12], [5.2, 12.5]]) F.rect(x, y, 0.03, 0.36, 0.5, weiss);
    // der dunkle Durchgang unter dem Glasbau
    F.rect((HAUS0 + GX1) / 2, 0.12, 0.03, GX1 - HAUS0 - 0.8, 3.2, tief);
  });
  b.at(HAUS1, 0, 0, Math.PI / 2, () => {
    F.rect(-(HZ + HT) / 2, 0, 0, d, HTRAUFE, platte);
    spielmann(b, -HZ + 1.9);
    raster(b, -HZ + 4.6, 4);
  });
  b.at(m, 0, HT, Math.PI, () => F.rect(0, 0, 0, l, HTRAUFE, platte));
  // das Dach steht weit über: Untersicht aus Holz, Rinne aus Kupfer, rechts abgewalmt
  const [v, y, zf, xf] = [0.9, HTRAUFE + 0.3, (HZ + HT) / 2, HAUS1 + 0.9 - 7.5];
  const [x1, z0, z1] = [HAUS1 + v, HZ + v, HT - v];
  F.box((HAUS0 + x1) / 2, HTRAUFE - 0.02, (z0 + z1) / 2, x1 - HAUS0 - 0.1, 0.2, z0 - z1 - 0.1, untersicht, { skip: 't', bottom: true });
  b.dach(() => {
    F.box((HAUS0 + x1) / 2, HTRAUFE + 0.1, (z0 + z1) / 2, x1 - HAUS0, 0.2, z0 - z1, kupfer, { bottom: true });
    F.quad([HAUS0, y, z0], [x1, y, z0], [xf, HFIRST, zf], [HAUS0, HFIRST, zf], schiefer);
    F.tri([x1, y, z0], [x1, y, z1], [xf, HFIRST, zf], schiefer);
    F.quad([x1, y, z1], [HAUS0, y, z1], [HAUS0, HFIRST, zf], [xf, HFIRST, zf], schiefer);
  });
  if (!lod) for (const x of [9.5, 11.6, 12.9]) b.xf([x, y + 1.05, z0 - 2.4], [-Math.PI / 2 + 0.455, 0, 0], 1, () => F.box(0, -0.4, 0.02, 0.8, 0.8, 0.1, weiss, { skip: 'k', bottom: true }));
}

// ---- Der Glasbau ------------------------------------------------------------------------------------------------------------------------
/** Eine Glaswand, breit w um x = 0: zwei Stockwerke, je drei große Scheiben zwischen schmalen. */
function glaswand(b, w) {
  const { F, G, lod } = b;
  const { hellglas, bronze, weiss } = FARBE;
  const feld = w / 3;
  for (const y of [3.8, 6.95]) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * feld;
      G.rect(x, y, 0.02, feld, 2.75, hellglas, { licht: b.brennt(i * 3, y) });
      if (!lod) F.rect(x, y + 0.1, 0.03, feld - 0.3, 0.62, weiss);
      for (const s of [-1, 1]) F.box(x + s * feld * 0.29, y, 0.06, 0.09, 2.75, 0.12, bronze, { skip: 'kbt' });
      if (i) F.box(x - feld / 2, y, 0.07, 0.16, 2.75, 0.14, bronze, { skip: 'kbt' });
    }
    if (!lod) F.box(0, y + 0.82, 0.05, w, 0.09, 0.1, bronze, { skip: 'k', bottom: true });
  }
  F.box(0, 6.5, 0.04, w + 0.1, 0.45, 0.16, bronze, { skip: 'k', bottom: true });
  F.box(0, 9.7, 0.06, w + 0.2, 0.34, 0.24, bronze, { skip: 'k', bottom: true });
}
function glasbau(b) {
  const { F, lod } = b;
  const { beton, saeule, kupfer, bronze, hellglas } = FARBE;
  const [x0, m, w, t] = [HAUS0, (HAUS0 + GX1) / 2, GX1 - HAUS0, GZ - HZ];
  F.box(m, 3.42, (GZ + HZ) / 2, w + 0.3, 0.36, t + 0.3, beton, { skip: 'k', bottom: true });
  F.box(m, 3.7, (GZ + HZ) / 2, w - 0.1, 6.2, t - 0.1, hellglas, { skip: 'kbt' });
  b.at(m, 0, GZ, 0, () => glaswand(b, w));
  b.at(GX1, 0, (GZ + HZ) / 2, Math.PI / 2, () => glaswand(b, t));
  for (const [x, z] of [[x0 + 0.5, GZ - 0.5], [x0 + 3.3, GZ - 0.5], [x0 + 6.1, GZ - 0.5], [GX1 - 0.5, GZ - 0.5], [GX1 - 0.5, GZ - 2.7], [GX1 - 0.5, GZ - 4.9]]) F.cyl(x, 0, z, 0.24, 0.22, 3.45, saeule, { seg: lod ? 5 : 9 });
  F.box(GX1 - 0.02, 3.75, GZ + 0.02, 0.2, 6, 0.2, bronze, { skip: 'bt' });
  const [r, z0, y] = [GX1 + 0.3, GZ + 0.3, 10.05];
  b.dach(() => {
    F.quad([x0, y, z0], [r, y, z0], [2.6, 11.2, HZ], [x0, 11.2, HZ], kupfer);
    F.tri([r, y, z0], [r, y, HZ], [2.6, 11.2, HZ], kupfer);
  });
  F.box((x0 + r) / 2, y - 0.06, (z0 + HZ) / 2, r - x0, 0.05, z0 - HZ, bronze, { skip: 't', bottom: true });
}

export const marktWorms = quader(bauwerk(42.4, 18.4, 41.8, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  const { F } = b;
  b.at(KIRCHE, 0, 0, 0, () => kirche(b));
  muenze(b);
  glasbau(b);
  F.quad([HAUS0, 0.1, 0], [HAUS1, 0.1, 0], [HAUS1, 0.1, HZ], [HAUS0, 0.1, HZ], FARBE.pflaster);
})), FARBE.stein, FARBE.pilaster, FARBE.platte);

// ---- Der Kaiserdom, seine Ostseite mit den beiden runden Türmen, steht hinter den Häusern ------------------------------------------------------
const DOM = {
  wand: mix(STEIN.rotsand, STEIN.bruch, 0.38), band: mix(STEIN.rotsand, HOLZ.ochsenblut, 0.35), hell: mix(STEIN.rotsand, STEIN.gelbsand, 0.35), helm: mix(STEIN.rotsand, HOLZ.eiche, 0.42), dach: mix(DECKE.schiefer, STEIN.schiefer, 0.35),
  scheibe: BACKSTEINE.backstein[2], tief: FARBE.tief, eisen: mix(HOLZ.schwarz, P.ink, 0.4), knauf: mix(HOLZ.schwarz, STEIN.bruch, 0.3),
};
const [DT, DR, DZ] = [11.6, 4.75, -5]; // die Türme: Abstand von der Mitte, Radius, Tiefe
/** Bogenfries unter einem Gesims der Wand, von x0 bis x1: kleine Konsolen, auf denen die Bögen stehen. */
function bogenfries(b, x0, x1, y, schritt = 0.95) {
  const { F, lod } = b;
  F.box((x0 + x1) / 2, y, 0.17, x1 - x0, 0.42, 0.36, DOM.band, { skip: 'k', bottom: true });
  if (lod) return;
  const n = Math.round((x1 - x0) / schritt);
  F.box((x0 + x1) / 2, y - 0.3, 0.08, x1 - x0, 0.3, 0.18, DOM.hell, { skip: 'kt', bottom: true });
  for (let i = 0; i <= n; i++) F.box(x0 + 0.12 + (i / n) * (x1 - x0 - 0.24), y - 0.75, 0.08, 0.24, 0.46, 0.18, DOM.hell, { skip: 'kt', bottom: true });
}
/** Ein runder Turm: fünf Gesimse mit Bogenfries, zwei Reihen Fenster, der steinerne Helm mit vier Gauben. */
function domturm(b) {
  const { F, lod } = b;
  const { wand, band, hell, helm, tief, eisen, knauf } = DOM;
  const seg = lod ? 12 : 24;
  F.lathe(0, 0, 0, [[DR + 0.15, 0], [DR, 11], [DR - 0.05, 38.3], [DR - 0.2, 38.4], [DR - 0.2, 52]], wand, { seg });
  for (const [y, v] of [[10.7, 0.3], [22.7, 0.3], [30.4, 0.3], [38.3, 0.32], [45.9, 0.2], [51.8, 0.3]]) {
    const r = DR + (y > 40 ? -0.2 : 0);
    F.lathe(0, 0, 0, [[r - 0.05, y - 0.45], [r + v, y], [r + v, y + 0.3], [r - 0.05, y + 0.5]], band, { seg });
    if (!lod) for (let i = 0; i < 24; i++) b.at(0, 0, 0, (i * Math.PI) / 12, () => F.box(0, y - 1, r - 0.02, 0.3, 0.56, 0.24, hell, { skip: 'kt', bottom: true }));
  }
  // Lisenen von Gesims zu Gesims und die Fenster dazwischen
  const n = lod ? 4 : 8;
  for (let i = 0; i < 8; i++) {
    if (!lod) b.at(0, 0, 0, (i * Math.PI) / 4, () => { F.box(0, 11, DR - 0.05, 0.42, 26.5, 0.26, hell, { skip: 'kbt' }); F.box(0, 38.8, DR - 0.25, 0.42, 12.4, 0.26, hell, { skip: 'kbt' }); });
    b.at(0, 0, 0, ((i + 0.5) * Math.PI) / 4, () => b.at(0, 0, DR - 0.22, 0, () => {
      for (const [y, w, h] of [[39.4, 1.7, 4.6], [46.9, 1.25, 3.2]]) {
        if (!lod) F.extrude(arch(0, w + 0.7, y - 0.15, h + 0.5, n), -0.2, 0.12, hell, { caps: 'f' });
        F.extrude(arch(0, w, y, h, n), 0.13, 0.14, tief, TIEF_FLACH);
      }
      if (i % 3 === 0) F.extrude(arch(0, 0.8, 33.6, 1.7, n), 0.21, 0.24, tief, TIEF_FLACH);
    }));
  }
  F.lathe(0, 0, 0, [[DR - 0.1, 52.1], [3.1, 55], [1.6, 58], [0.62, 60.4]], helm, { seg: lod ? 8 : 16 });
  F.lathe(0, 0, 0, [[0.7, 60.2], [0.5, 60.7], [0.85, 61.3], [0.8, 62], [0.2, 62.5]], knauf, { seg: 8 });
  F.box(0, 62.3, 0, 0.18, 2.6, 0.18, eisen, { bottom: true }); F.box(0, 63.4, 0, 1.2, 0.2, 0.2, eisen, { bottom: true });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
    F.extrude([[-0.95, 52.1], [0.95, 52.1], [0.95, 54.4], [0, 56.4], [-0.95, 54.4]], 2.2, 4.5, wand, { caps: 'f' });
    F.extrude(arch(0, 0.9, 52.6, 1.9, n), 4.51, 4.52, tief, TIEF_FLACH);
    if (!lod) { F.box(0, 56.2, 4.2, 0.4, 0.9, 0.4, knauf, { bottom: true }); F.box(0, 57.1, 4.2, 0.8, 0.22, 0.24, knauf, { bottom: true }); F.box(0, 56.9, 4.2, 0.2, 0.8, 0.2, knauf, { bottom: true }); }
  });
}
export const domWorms = quader(bauwerk(23.4, 17.6, 39.4, b => b.xf([0, 0, 0], [0, 0, 0], 0.6, () => {
  const { F, lod } = b;
  const { wand, band, hell, dach, scheibe, tief, helm, knauf, eisen } = DOM;
  const [W, TR, GI] = [8.2, 30.4, 38.6]; // halbe Breite der Wand zwischen den Türmen, Traufe, Giebelspitze
  for (const s of [-1, 1]) b.at(s * DT, 0, DZ, 0, () => domturm(b));
  // die Wand dazwischen: drei Fenster, die Zwerggalerie, im Giebel die runde Scheibe
  b.at(0, 0, DZ + 1.4, 0, () => {
    F.poly([[-W, 0, 0], [W, 0, 0], [W, TR, 0], [0, GI, 0], [-W, TR, 0]], wand);
    const n = lod ? 5 : 9;
    for (const x of [-4.4, 0, 4.4]) { F.extrude(arch(x, 3, 10.6, 8.1, n), 0, 0.14, hell, { caps: 'f' }); F.extrude(arch(x, 1.8, 11.2, 7, n), 0.15, 0.16, FARBE.blei, TIEF_FLACH); }
    for (const y of [20.6, 29.2]) bogenfries(b, -7, 7, y);
    F.rect(0, 22.2, 0.02, 12.8, 5.2, band);
    for (let i = 0; i < 9; i++) F.extrude(arch((i - 4) * 1.4, 1.06, 22.3, 4.7, lod ? 4 : 7), 0.03, 0.04, tief, TIEF_FLACH);
    F.box(0, 22, 0.24, 13.2, 0.3, 0.5, band, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 1.4; F.cyl(x, 22.3, 0.24, 0.16, 0.14, 3.5, hell, { seg: 6 }); F.box(x, 25.8, 0.2, 0.46, 0.4, 0.42, hell, { skip: 'k', bottom: true }); }
    for (const x of [-7.1, 7.1]) F.box(x, 8, 0.1, 0.6, 21, 0.22, hell, { skip: 'kbt' });
    flach(b, circle(2.05, lod ? 10 : 18), 0, 32.9, 0.1, hell); flach(b, circle(1.75, lod ? 10 : 18), 0, 32.9, 0.14, scheibe);
    for (const s of [-1, 1]) {
      F.extrude(outward([[s * W, TR - 0.1], [s * W, TR + 0.55], [0, GI + 0.6], [0, GI - 0.05]]), -0.3, 0.42, band);
      // der Bogenfries steigt mit den Giebelkanten auf
      if (!lod) for (let i = 1; i < 8; i++) { const t = i / 8.4; F.box(s * W * (1 - t), TR + (GI - TR) * t - 1.35, 0.09, 0.26, 0.85, 0.2, hell, { skip: 'k', bottom: true }); }
    }
    F.box(0, GI + 0.3, 0, 0.5, 1.2, 0.5, knauf, { bottom: true });
  });
  // das Dach des Chors bis zum Querhaus
  const [z0, zq] = [DZ + 1.2, -17];
  b.dach(() => { for (const s of [-1, 1]) F.quad(...(s > 0 ? [[W, TR, z0], [W, TR, zq - 4], [0, GI, zq - 4], [0, GI, z0]] : [[-W, TR, zq - 4], [-W, TR, z0], [0, GI, z0], [0, GI, zq - 4]]), dach); });
  for (const s of [-1, 1]) b.at(s * W, 0, (z0 + zq) / 2, (s * Math.PI) / 2, () => F.rect(0, 0, 0, z0 - zq, TR, wand));
  // das Querhaus mit seinen Giebeln
  const [q, zv, zh, qt, qf] = [19, zq, -28.6, 26, 33];
  const zm = (zv + zh) / 2;
  b.at(0, 0, zv, 0, () => { F.rect(0, 0, 0, 2 * q, qt, wand); for (const s of [-1, 1]) { bogenfries(b, s > 0 ? 9 : -q, s > 0 ? q : -9, qt - 0.5); F.extrude(arch(s * 14.4, 2.9, 15.4, 6.4, lod ? 5 : 9), 0, 0.14, hell, { caps: 'f' }); F.extrude(arch(s * 14.4, 1.9, 16, 5.3, lod ? 5 : 9), 0.15, 0.16, FARBE.blei, TIEF_FLACH); } });
  b.at(0, 0, zh, Math.PI, () => F.rect(0, 0, 0, 2 * q, qt, wand));
  for (const s of [-1, 1]) b.at(s * q, 0, zm, (s * Math.PI) / 2, () => {
    const h = (zv - zh) / 2;
    F.poly([[-h, 0, 0], [h, 0, 0], [h, qt, 0], [0, qf - 0.05, 0], [-h, qt, 0]], wand);
    bogenfries(b, -h, h, qt - 0.5);
    F.extrude(arch(0, 2.9, 15.4, 6.4, lod ? 5 : 9), 0, 0.14, hell, { caps: 'f' }); F.extrude(arch(0, 1.9, 16, 5.3, lod ? 5 : 9), 0.15, 0.16, FARBE.blei, TIEF_FLACH);
    for (const p of [-1, 1]) F.extrude(outward([[p * h, qt - 0.1], [p * h, qt + 0.5], [0, qf + 0.5], [0, qf - 0.1]]), -0.3, 0.36, band);
  });
  b.dach(() => { F.quad([-q, qt, zv], [q, qt, zv], [q, qf, zm], [-q, qf, zm], dach); F.quad([q, qt, zh], [-q, qt, zh], [-q, qf, zm], [q, qf, zm], dach); });
  // der achteckige Vierungsturm mit seiner Galerie
  b.at(0, 0, zm, 0, () => {
    const ring = r => achteck(r / EBEN);
    loft(F, [[ring(6.3), 26], [ring(6.3), 41.2]], wand, { top: false });
    rundum(b, 8, 6.3, () => {
      F.rect(0, 37, 0.02, 4.9, 3.5, band);
      for (let i = 0; i < 4; i++) F.extrude(arch((i - 1.5) * 1.18, 0.86, 37.1, 3.1, lod ? 3 : 6), 0.03, 0.04, tief, TIEF_FLACH);
      if (!lod) for (let i = 0; i < 5; i++) F.box((i - 2) * 1.18, 37, 0.14, 0.26, 2.4, 0.26, hell, { skip: 'kb' });
    });
    for (const [y, r] of [[36.6, 6.6], [41, 6.75]]) loft(F, [[ring(6.3), y - 0.3], [ring(r), y], [ring(r), y + 0.3]], band, { bottom: true });
    loft(F, [[ring(6.6), 41.3], [ring(4.2), 45], [ring(1.6), 48.8], [ring(0.5), 50.2]], helm);
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => { F.extrude([[-0.8, 42.3], [0.8, 42.3], [0.8, 44.2], [0, 45.6], [-0.8, 44.2]], 3.6, 5.9, wand, { caps: 'f' }); F.extrude(arch(0, 0.8, 42.7, 1.5, lod ? 3 : 6), 5.91, 5.92, tief, TIEF_FLACH); });
    F.lathe(0, 0, 0, [[0.6, 50], [0.95, 50.9], [0.8, 51.6], [0.2, 52.2]], knauf, { seg: 8 });
    F.box(0, 52, 0, 0.18, 1.8, 0.18, eisen, { bottom: true }); F.box(0, 52.9, 0, 1, 0.18, 0.18, eisen, { bottom: true });
  });
})), DOM.wand);
