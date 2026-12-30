// Nizza, die roten Häuser am runden Südende der Place Masséna, wie man sie hinter dem Sonnenbrunnen sieht: links das Eckhaus mit
// der rosa Kuppel, nach einer Gasse das Haus mit den Balkonen und das lange Haus mit den Arkaden, beide in einem Bogen um den Platz.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md. Maßstab etwa 0,8.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { DECKE, FASSADE, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';
import { nischenwand } from './ortsbild-altstaedte.js';
import { DUNKEL } from './ortsbild-grossstadt.js';

const FARBE = {
  rot: mix(LACK.weinrot, LACK.lachs, 0.22), rotKuppel: mix(mix(LACK.weinrot, LACK.geranie, 0.25), LACK.lachs, 0.2), rohr: mix(LACK.weinrot, P.ink, 0.1),
  ocker: mix(STEIN.gelbsand, LACK.ocker, 0.3), rahmen: mix(STEIN.hellsand, LACK.ocker, 0.16), creme: mix(PUTZ.hell[1], STEIN.hellsand, 0.15), schatten: mix(STEIN.hellsand, STEIN.bruch, 0.4),
  laden: mix(LACK.tanne, FASSADE.weiss, 0.48), ladenBlau: mix(LACK.tuerkis, LACK.taube, 0.2), glas: mix(P.glassDark, FASSADE.anthrazit, 0.4), fenster: mix(FASSADE.weiss, FASSADE.zink, 0.35),
  ziegel: mix(DECKE.moench, DECKE.rot, 0.4), kuppel: mix(mix(LACK.rosa, LACK.weinrot, 0.2), LACK.taube, 0.34), platte: mix(FASSADE.beton, FASSADE.weiss, 0.35), platteDunkel: mix(FASSADE.beton, P.ink, 0.22), eisen: mix(P.darkMetal, P.ink, 0.5), tief: mix(DUNKEL, FASSADE.anthrazit, 0.3), blech: FASSADE.zink,
};
const T = 12; // Tiefe der Häuser

// ---- Der Bogen, auf dem das Balkonhaus und das Arkadenhaus stehen --------------------------------------------------------------
const [ACHSE, R] = [2.7, 34]; // Breite einer Achse, Radius
const N = 11; // drei Achsen Balkonhaus, acht Achsen Arkadenhaus
const WINKEL = 2 * Math.asin(ACHSE / 2 / R);
const MITTE = 6.1; // x der Mitte des Bogens
const HALB = (N * WINKEL) / 2;
const ZC = R * Math.cos(HALB);
/** Punkt auf dem Bogen, k Achsen von links, um r nach hinten versetzt. */
const punkt = (k, r = 0) => { const a = k * WINKEL - HALB; return [MITTE + (R + r) * Math.sin(a), ZC - (R + r) * Math.cos(a)]; };
/** Die hinteren Ecken der beiden Häuser: Die Seiten laufen fast gerade nach hinten. */
const HINTEN = [[punkt(0)[0] - 0.5, -T], [punkt(N)[0] + 0.7, -T]];
/** Baut an der Achse i: x = 0 ist ihre Mitte, z = 0 die Wand. */
function anAchse(b, i, bau) {
  const [[x0, z0], [x1, z1]] = [punkt(i), punkt(i + 1)];
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -((i + 0.5) * WINKEL - HALB), () => bau(i));
}

// ---- Teile, die an allen drei Häusern vorkommen --------------------------------------------------------------------------------
/** Fenster mit Rahmen, Sprossen und offenen oder geschlossenen Läden. */
function fenster(b, x, y, w, h, laden, zu, wo) {
  const { F, G, lod } = b;
  const flach = (px, bw) => {
    if (lod) return void F.rect(px, y - 0.04, 0.12, bw, h + 0.08, laden);
    F.box(px, y - 0.04, 0.06, bw, h + 0.08, 0.12, laden, { skip: 'k', bottom: true });
    for (let i = 1; i < 6; i++) F.rect(px, y + (i * h) / 6, 0.128, bw - 0.1, 0.05, mix(laden, P.ink, 0.22));
  };
  if (zu) { for (const s of [-1, 1]) flach(x + (s * w) / 4, w / 2 - 0.02); return; }
  G.rect(x, y, 0.02, w, h, FARBE.glas, { licht: b.brennt(wo, y) });
  for (const s of [-1, 1]) flach(x + s * (w / 2 + 0.24), 0.44);
  if (lod) return;
  for (const s of [-1, 1]) F.box(x + s * (w / 2 - 0.03), y, 0.04, 0.07, h, 0.05, FARBE.fenster, { skip: 'kb' });
  F.box(x, y + h * 0.62, 0.04, w, 0.07, 0.05, FARBE.fenster, { skip: 'k', bottom: true });
  F.box(x, y + h - 0.06, 0.04, w, 0.07, 0.05, FARBE.fenster, { skip: 'k', bottom: true });
}

/** Gitter eines Balkons mit Platte von x0 bis x1. */
function balkon(b, x0, x1, y, tief, farbe) {
  const { F, lod } = b;
  const [m, l] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y - 0.16, tief / 2, l, 0.16, tief, farbe, { skip: 'k', bottom: true });
  F.box(m, y + 0.86, tief - 0.06, l, 0.06, 0.06, FARBE.eisen, { bottom: true });
  for (const s of [-1, 1]) F.box(m + s * (l / 2 - 0.03), y + 0.86, tief / 2, 0.06, 0.06, tief, FARBE.eisen, { bottom: true });
  if (lod) return void F.rect(m, y + 0.4, tief - 0.05, l, 0.1, FARBE.eisen);
  const n = Math.round(l / 0.2);
  for (let i = 0; i <= n; i++) F.box(m + (i / n - 0.5) * (l - 0.06), y, tief - 0.06, 0.03, 0.86, 0.03, FARBE.eisen, { skip: 'tb' });
  F.box(m, y + 0.1, tief - 0.06, l, 0.04, 0.04, FARBE.eisen, { bottom: true });
}

/** Gaube mit rundem oder dreieckigem Giebel. */
function gaube(b, x, y, z, rund, laden) {
  const { F, G, lod } = b;
  b.at(x, y, z, 0, () => {
    F.box(0, 0, -1.2, 1.7, 1.75, 2.4, FARBE.rahmen, { skip: 'b' });
    if (laden) fenster(b, 0, 0.4, 0.95, 1.15, laden, true, 0);
    else { G.rect(0, 0.35, 0.02, 0.95, 1.1, FARBE.glas); if (!lod) { F.rect(0, 0.35, 0.04, 0.07, 1.1, FARBE.fenster); F.rect(0, 0.85, 0.04, 0.95, 0.07, FARBE.fenster); } }
    F.box(0, 1.7, -1.1, 2.05, 0.16, 2.6, FARBE.rahmen, { bottom: true });
    const n = lod ? 4 : 8;
    const giebel = rund ? Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * 1.02, 1.86 + Math.sin(a) * 0.42]; }) : [[1.02, 1.86], [0, 2.36], [-1.02, 1.86]];
    F.extrude(giebel, -2.3, 0.2, FARBE.rahmen);
  });
}

/** Schornstein aus Putz mit dunklen Rohren. */
function schornstein(b, x, y, z, h, rohre) {
  const { F, lod } = b;
  F.box(x, y, z, 0.8, h, 0.6, FARBE.creme, { skip: 'b' });
  F.box(x, y + h, z, 0.95, 0.12, 0.75, FARBE.schatten, { bottom: true });
  if (!lod) for (let i = 0; i < rohre; i++) F.cyl(x + (i - (rohre - 1) / 2) * 0.28, y + h + 0.1, z, 0.1, 0.1, 0.5, FARBE.eisen, { seg: 6 });
}

/** Ziegeldach über den Achsen von i0 bis i1, an den beiden Enden des Bogens abgewalmt. */
function bogendach(b, i0, i1, first) {
  const { F } = b;
  const [y0, tief] = [DACH + 0.12, 4.6];
  const grat = k => { const [x, z] = punkt(Math.min(N - 1.3, Math.max(1, k)), tief); return [x, first, z]; };
  const vorn = k => { const [x, z] = punkt(k, -0.45); return [x + (k === N ? 0.35 : k ? 0 : -0.35), y0, z]; };
  const hinten = k => [HINTEN[0][0] - 0.35 + ((HINTEN[1][0] - HINTEN[0][0] + 0.7) * k) / N, y0, -T - 0.2];
  for (let i = i0; i < i1; i++) {
    F.quad(vorn(i), vorn(i + 1), grat(i + 1), grat(i), FARBE.ziegel);
    F.quad(grat(i), grat(i + 1), hinten(i + 1), hinten(i), FARBE.ziegel);
  }
  if (i0 === 0) F.tri(hinten(0), vorn(0), grat(0), FARBE.ziegel);
  if (i1 === N) F.tri(vorn(N), hinten(N), grat(N), FARBE.ziegel);
}
/** Baut an einer der beiden Seitenwände: x = 0 ist ihre Mitte, z = 0 die Wand, l ihre Länge. */
function anSeite(b, rechts, bau) {
  const [[xa, za], [xh, zh]] = [punkt(rechts ? N : 0), HINTEN[rechts ? 1 : 0]];
  const l = Math.hypot(xh - xa, zh - za);
  b.at((xa + xh) / 2, 0, (za + zh) / 2, rechts ? Math.atan2(za - zh, xh - xa) : -Math.atan2(za - zh, xa - xh), () => bau(l));
}

// ---- Das Haus mit den Arkaden --------------------------------------------------------------------------------------------------
const [BOGEN, FRIES, ERSTER, ZWEITER, DACH] = [4.8, 5.3, 6.95, 10.25, 13.5];
/** Eine Achse: unten der Bogen, darüber zwei Fenster mit Läden, Gesimse. */
function arkadenachse(b, w, i, ecke = 0) {
  const { F, G, lod } = b;
  const { ocker, rahmen, rot, laden, tief, glas, schatten } = FARBE;
  const n = lod ? 5 : 12;
  nischenwand(b, w, 0, FRIES, [0], 1.86, BOGEN, 0.7, ocker, false, ecke ? 'fb' : 'f');
  F.rect(0, FRIES, 0, w, DACH - FRIES, rot);
  // im Gang dunkel, dahinter ein Schaufenster
  F.rect(ecke / 2, 0, -0.71, w - Math.abs(ecke), FRIES, tief); // An der Hausecke geht der Gang um die Ecke: links (ecke > 0) oder rechts (ecke < 0) kürzer
  G.rect(ecke * 0.31, 0.5, -0.68, ecke ? 1.1 : 1.5, 2.5, glas, { licht: b.brennt(i, 0) });
  if (!lod) {
    const kreis = r => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * Math.PI; return [r * Math.cos(a), BOGEN - 0.93 + r * Math.sin(a)]; });
    F.extrude([...kreis(1.16), ...kreis(0.95).reverse()], 0, 0.07, rahmen, { caps: 'f' });
    for (const s of [-1, 1]) F.box(s * 1.12, BOGEN - 1.13, 0.05, 0.42, 0.2, 0.12, rahmen, { skip: 'k', bottom: true });
    for (let k = 0; k < 8; k++) F.box(((k + 0.5) / 8 - 0.5) * w, FRIES + 0.02, 0.09, 0.16, 0.2, 0.18, rahmen, { skip: 'k', bottom: true });
  }
  for (const s of [-1, 1]) F.box(s * (w / 2 - 0.21), 0, 0.03, 0.42, 0.8, 0.08, schatten, { skip: 'kb' });
  F.box(0, FRIES + 0.22, 0.13, w + 0.03, 0.3, 0.3, ocker, { skip: 'k', bottom: true });
  F.box(0, ERSTER - 0.52, 0.06, w + 0.02, 0.14, 0.14, ocker, { skip: 'k', bottom: true });
  for (const [y, h, oben] of [[ERSTER, 1.75, 0.2], [ZWEITER, 1.95, 0]]) {
    fenster(b, 0, y, 0.86, h, laden, false, i * 2.7);
    F.box(0, y + h + 0.06, 0.06, 1.42, 0.34, 0.12, rahmen, { skip: 'k', bottom: true });
    F.box(0, y + h + 0.4, 0.12, oben ? 1.75 : 1.5, 0.12, 0.26, rahmen, { skip: 'k', bottom: true });
    F.box(0, y - 0.2, 0.1, 1.3, 0.13, 0.24, rahmen, { skip: 'k', bottom: true });
    if (!lod && !oben) for (const s of [-1, 1]) F.box(s * 0.5, y - 0.5, 0.08, 0.14, 0.3, 0.16, rahmen, { skip: 'k', bottom: true });
  }
  traufe(b, w, ocker);
}

/** Dachgesims mit Zahnschnitt und Rinne. */
function traufe(b, w, farbe, hoeher = 0) {
  const { F, lod } = b;
  const oben = DACH + hoeher;
  F.box(0, oben - 0.62, 0.07, w + 0.02, 0.16, 0.16, farbe, { skip: 'k', bottom: true });
  if (!lod) for (let k = 0; k < 10; k++) F.box(((k + 0.5) / 10 - 0.5) * w, oben - 0.46, 0.1, 0.13, 0.16, 0.2, farbe, { skip: 'k', bottom: true });
  F.box(0, oben - 0.3, 0.2, w + 0.04, 0.3, 0.45, farbe, { skip: 'k', bottom: true });
  F.box(0, oben, 0.12, w + 0.05, 0.14, 0.72, FARBE.blech, { bottom: true });
}

function arkadenhaus(b) {
  const { F, lod } = b;
  const { rohr } = FARBE;
  for (let i = 3; i < N; i++) anAchse(b, i, () => arkadenachse(b, ACHSE + 0.02, i, i === N - 1 ? -1 : 0));
  bogendach(b, 3, N, 16);
  // die Seite zur Straße hin: vier weitere Achsen
  anSeite(b, true, l => { for (let i = 0; i < 4; i++) b.at(((i - 1.5) * l) / 4, 0, 0, 0, () => arkadenachse(b, l / 4, 20 + i, i ? 0 : 1.1)); });
  for (const [i, rund] of [[4, false], [6, true], [8, false]]) anAchse(b, i, () => gaube(b, 0, DACH + 0.12, -0.55, rund));
  if (!lod) for (const i of [3, N - 1]) anAchse(b, i, () => F.cyl(i === 3 ? -1.24 : 1.2, FRIES + 0.6, 0.1, 0.07, 0.07, DACH - FRIES - 1.2, rohr, { seg: 6 }));
}

// ---- Das Haus mit den Balkonen -------------------------------------------------------------------------------------------------
function balkonhaus(b) {
  const { F, lod } = b;
  const { rot, creme, ladenBlau, tief, glas, schatten } = FARBE;
  const w = ACHSE + 0.02;
  for (let i = 0; i < 3; i++) anAchse(b, i, () => {
    F.rect(0, 0, 0, w, 3.6, creme);
    F.box(0, 0, 0.05, w, 0.7, 0.12, schatten, { skip: 'kb' });
    // Laden im Erdgeschoss
    F.rect(0, 0.2, 0.02, 1.9, 2.55, tief);
    b.G.rect(0, 0.75, 0.04, 1.6, 1.75, glas, { licht: b.brennt(i, 1) });
    F.box(0, 2.72, 0.1, 2.2, 0.42, 0.2, creme, { skip: 'k', bottom: true });
    F.box(0, 3.5, 0.12, w + 0.03, 0.26, 0.26, creme, { skip: 'k', bottom: true });
    F.rect(0, 3.6, 0, w, DACH - 3.6, rot);
    fenster(b, 0, 4.3, 1, 1.7, ladenBlau, true, i);
    F.box(0, 4.15, 0.04, 1.3, 0.14, 0.12, creme, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.box(s * 0.58, 4.29, 0.04, 0.16, 1.85, 0.08, creme, { skip: 'kb' });
    F.box(0, 6, 0.05, 1.3, 0.2, 0.1, creme, { skip: 'k', bottom: true });
    F.box(0, 6.45, 0.07, w + 0.02, 0.18, 0.16, creme, { skip: 'k', bottom: true });
    // zwei Stockwerke mit hohen Balkontüren
    for (const y of [6.8, 9.95]) {
      for (const s of [-1, 1]) F.box(s * 0.62, y, 0.05, 0.24, 2.35, 0.1, creme, { skip: 'kb' });
      F.box(0, y + 2.3, 0.07, 1.5, 0.24, 0.14, creme, { skip: 'k', bottom: true });
      if (y < 8) F.box(0, y + 2.54, 0.13, 1.7, 0.12, 0.28, creme, { skip: 'k', bottom: true });
      fenster(b, 0, y, 1, 2.26, ladenBlau, true, i);
    }
    traufe(b, w, creme, 0.03);
  });
  for (const y of [6.78, 9.93]) for (const i of [0, 1, 2]) anAchse(b, i, () => balkon(b, -1.12, 1.12, y, 0.72, creme));
  bogendach(b, 0, 3, 15.6);
  anAchse(b, 1, () => gaube(b, 0, DACH + 0.12, -0.55, true, ladenBlau));
  // Brandmauer mit Schornsteinen zwischen den beiden Häusern
  const [x, z] = punkt(3, 2.6);
  F.box(x, DACH, z, 0.35, 2.2, 4.4, creme, { skip: 'b' });
  schornstein(b, x - 0.4, DACH + 1.4, z - 0.5, 1.5, 3);
  if (!lod) { const [x1, z1] = punkt(1.05, 4.4); schornstein(b, x1, DACH + 1.6, z1, 1.4, 2); }
  // Seite zur Gasse
  anSeite(b, false, l => {
    F.rect(0, 0, 0, l, 3.6, creme);
    F.rect(0, 3.6, 0, l, DACH - 3.6, rot);
    F.box(0, 3.5, 0.12, l, 0.26, 0.26, creme, { skip: 'k', bottom: true });
    for (const x0 of [-3.4, 0, 3.4]) {
      F.rect(x0, 0.4, 0.02, 1.7, 2.3, tief);
      for (const y of [4.3, 6.9, 10.05]) { fenster(b, x0, y, 0.9, 1.8, ladenBlau, x0 === 0, x0 + y); F.box(x0, y - 0.18, 0.08, 1.2, 0.13, 0.2, creme, { skip: 'k', bottom: true }); }
    }
    traufe(b, l, creme, 0.03);
  });
}

// ---- Das Eckhaus mit der rosa Kuppel -------------------------------------------------------------------------------------------
const [KH, KB] = [15.6, 3.5]; // Dachgesims, halbe Breite der schmalen Front
/** Flacher Bogen über der Mitte, links und rechts gerade: Umriss eines Gesimses mit der Dicke d. */
function bogengesims(b, y, w, bw, steigung, d, tief) {
  const n = b.lod ? 4 : 10;
  const unten = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [bw / 2 - t * bw, y + Math.sin(t * Math.PI) * steigung]; });
  const linie = [[w / 2, y], ...unten, [-w / 2, y]];
  b.F.extrude([...linie.map(([x, yy]) => [x, yy + d]), ...linie.reverse()], -0.3, tief, FARBE.creme);
}
function kuppelhaus(b) {
  const { F, G, lod } = b;
  const { rotKuppel, creme, laden, glas, tief, kuppel, schatten, fenster: weiss } = FARBE;
  // Grundriss: vorn die schmale Front, dahinter läuft das Haus auseinander
  const [vorn, hinten, zb] = [KB, 4.6, -T];
  const ring = d => [[-hinten - d, zb], [hinten + d, zb], [vorn + d, d], [-vorn - d, d]];
  loft(F, [[ring(0), 0], [ring(0), KH]], rotKuppel, { top: false });
  loft(F, [[ring(0.12), 0], [ring(0.12), 3.7]], creme, { top: false });
  loft(F, [[ring(0.35), 3.7], [ring(0.35), 4]], creme, { bottom: true });
  loft(F, [[ring(0.12), KH - 0.7], [ring(0.12), KH - 0.45], [ring(0.5), KH - 0.3], [ring(0.5), KH]], creme, { bottom: true });
  // die Front
  const [fw, sx] = [3.5, 2.15]; // breites Fenster, Mitte der Säulen
  F.rect(0, 0.3, 0.14, 2.6, 2.9, tief);
  G.rect(0, 0.6, 0.16, 2.2, 2.3, glas, { licht: b.brennt(1, 1) });
  const breitfenster = (y, h, rund) => {
    const f = arch(0, fw, y, h, lod ? 5 : 12);
    if (rund) {
      const g = arch(0, fw + 0.5, y - 0.1, h + 0.35, lod ? 5 : 12);
      const flach = pts => pts.map(([x, yy]) => [x, yy > y + h - fw / 2 ? y + h - fw / 2 + (yy - (y + h - fw / 2)) * 0.62 : yy]);
      F.extrude(flach(g), 0, 0.12, creme, { caps: 'f' });
      G.extrude(flach(f), 0.12, 0.14, glas, { caps: 'f', sides: false });
    } else G.rect(0, y, 0.02, fw, h, glas, { licht: b.brennt(2, y) });
    const z = rund ? 0.16 : 0.04;
    for (const q of lod ? [0] : [-0.58, 0, 0.58]) F.box(q * 1.5, y, z, 0.12, h - (rund ? 1.05 : 0), 0.06, laden, { skip: 'kb' });
    if (rund) F.box(0, y + h - 1.45, z, fw, 0.12, 0.06, laden, { skip: 'k', bottom: true });
    F.box(0, y - 0.18, 0.12, fw + 0.4, 0.18, 0.26, creme, { skip: 'k', bottom: true });
    balkon(b, -fw / 2 - 0.05, fw / 2 + 0.05, y, 0.4, creme);
  };
  breitfenster(4.5, 2.1, false);
  breitfenster(7.2, 3.6, true);
  breitfenster(11.9, 1.95, false);
  for (const s of [-1, 1]) {
    F.cyl(s * sx, 4, 0.2, 0.2, 0.19, 6.9, creme, { seg: lod ? 5 : 9, top: false });
    F.cyl(s * sx, 11.55, 0.2, 0.19, 0.18, 3.3, creme, { seg: lod ? 5 : 9, top: false });
    F.box(s * sx, 10.6, 0.2, 0.62, 0.5, 0.5, creme, { bottom: true });
    F.box(s * sx, 14.6, 0.2, 0.6, 0.4, 0.5, creme, { bottom: true });
  }
  bogengesims(b, 11, 2 * KB + 0.5, 4.6, 0.62, 0.36, 0.42);
  bogengesims(b, KH - 0.36, 2 * KB + 1, 4.6, 0.62, 0.42, 0.55);
  if (!lod) for (let i = -5; i <= 5; i++) F.box(i * 0.36, 14.62 + Math.cos((i / 5) * 1.3) * 0.5, 0.1, 0.2, 0.2, 0.2, creme, { skip: 'k', bottom: true });
  // die beiden Flanken
  const lang = Math.hypot(hinten - vorn, zb);
  for (const s of [-1, 1]) b.at((s * (vorn + hinten)) / 2, 0, zb / 2, s * (Math.PI / 2 - Math.atan2(hinten - vorn, -zb)), () => {
    const achsen = [-3.9, -1.3, 1.3, 3.9];
    for (const x of achsen) {
      F.rect(x, 0.4, 0.14, 1.7, 2.4, tief);
      for (const [y, h] of [[4.6, 1.8], [7.3, 2.3], [11.95, 2.2]]) {
        for (const q of [-1, 1]) F.box(x + q * 0.6, y, 0.04, 0.2, h, 0.08, creme, { skip: 'kb' });
        F.box(x, y + h + 0.05, 0.07, 1.5, 0.2, 0.14, creme, { skip: 'k', bottom: true });
        fenster(b, x, y, 0.98, h, laden, x < 0 === y > 7, x + y);
      }
    }
    balkon(b, -lang / 2 + 0.3, lang / 2 - 0.4, 11.75, 0.8, creme);
    balkon(b, -2.4, 2.4, 7.15, 0.7, creme);
    // Brüstung am Dach mit Pfeilern
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) F.box(x, KH, -0.3, 0.6, 1.1, 0.6, creme, { skip: 'b' });
  });
  loft(F, [[ring(-1.2), KH], [ring(-1.2), KH + 1]], schatten);
  // der helle Aufsatz mit dem kleinen Fenster, zwei Eckpfeiler mit Vasen, darüber die Kuppel
  const acht = (r, z) => ngon(8, r / Math.cos(Math.PI / 8), Math.PI / 8).map(([px, pz]) => [px, pz + z]);
  const zk = -2.55;
  loft(F, [[acht(2.45, zk), KH], [acht(2.45, zk), KH + 2.35]], creme);
  for (const s of [-1, 1]) {
    F.box(s * 2.9, KH + 0.04, -0.7, 0.95, 1.5, 1, creme, { skip: 'b' });
    F.box(s * 2.9, KH + 1.54, -0.7, 0.62, 0.35, 0.7, creme, { skip: 'b' });
    F.lathe(s * 2.9, KH + 1.89, -0.7, lod ? [[0.12, 0], [0.32, 0.45], [0.1, 0.9]] : [[0.16, 0], [0.12, 0.12], [0.3, 0.32], [0.33, 0.5], [0.16, 0.66], [0.2, 0.74], [0.06, 0.95]], schatten, { seg: lod ? 5 : 8 });
  }
  b.at(0, KH, zk + 2.45, 0, () => {
    F.extrude(arch(0, 1.5, 0.3, 2.65, lod ? 5 : 10), -0.6, 0.14, creme);
    G.extrude(arch(0, 0.98, 0.5, 2.05, lod ? 5 : 10), 0.14, 0.16, glas, { caps: 'f', sides: false });
    if (!lod) { F.box(0, 0.5, 0.17, 0.08, 2, 0.04, weiss, { skip: 'kb' }); F.box(0, 1.6, 0.17, 0.98, 0.08, 0.04, weiss, { skip: 'k', bottom: true }); }
    for (const s of [-1, 1]) F.box(s * 0.84, 0.45, 0.16, 0.46, 1.95, 0.1, laden, { skip: 'k', bottom: true });
  });
  const m = lod ? 5 : 9;
  const schale = Array.from({ length: m + 1 }, (_, i) => { const t = (i / m) * 1.42; return [2.3 * Math.cos(t) ** 0.82, KH + 2.3 + 3.5 * Math.sin(t)]; });
  const ringe = k => ngon(k, 1);
  const seg = lod ? 8 : 16;
  loft(F, schale.map(([r, y]) => [ringe(seg).map(([px, pz]) => [px * r, zk + pz * r]), y]), kuppel, { smooth: 0.7 });
  loft(F, [[acht(2.5, zk), KH + 2.2], [acht(2.5, zk), KH + 2.45]], creme, { bottom: true });
  for (let i = 0; i < 8; i++) { // helle Rippen
    const a = ((i + 0.5) / 8) * 2 * Math.PI;
    for (let k = 0; k < m; k++) { const [[r0, y0], [r1, y1]] = [schale[k], schale[k + 1]]; F.rod([Math.sin(a) * r0, y0, zk + Math.cos(a) * r0], [Math.sin(a) * r1, y1, zk + Math.cos(a) * r1], 0.09, creme, { seg: 4 }); }
  }
  const [, spitze] = schale[m];
  F.lathe(0, spitze - 0.12, zk, [[0.85, 0], [0.62, 0.16], [0.3, 0.3], [0.2, 0.5], [0.3, 0.62], [0.13, 0.8], [0.2, 1.1], [0.1, 1.3], [0.08, 1.7]], lod ? creme : [creme, creme, creme, kuppel, kuppel, kuppel, kuppel, kuppel], { seg: lod ? 5 : 8 });
  F.frust(0, spitze + 1.5, zk, 0.14, 0.14, 0.02, 0.02, 1.2, creme, { bottom: true });
}

/** Das helle und dunkle Pflaster des Platzes, bis an die Häuser im Bogen heran. */
function pflaster(b) {
  const { F, lod } = b;
  const { platte, platteDunkel } = FARBE;
  const rand = 0.95;
  const bogen = Array.from({ length: N + 1 }, (_, k) => punkt(k, 0.3));
  loft(F, [[[...bogen, [bogen[N][0], rand], [bogen[0][0], rand]], 0], [[...bogen, [bogen[N][0], rand], [bogen[0][0], rand]], 0.05]], platte);
  F.box(-11.2, 0, rand - 6.4, 5.4, 0.05, 12.8, platte, { skip: 'b' }); // die Gasse
  if (lod) return;
  const g = 1.35;
  for (let i = 0; i < 2 * N; i++) for (let j = 0; j < 3; j++) {
    if ((i + j) % 2) continue;
    const x = punkt(0)[0] + 0.05 + i * g;
    const z = rand - (j + 1) * g;
    const frei = [x, x + g].every(px => px < punkt(N)[0] && ZC - Math.sqrt(R * R - (px - MITTE) ** 2) < z - 0.05);
    if (frei) F.quad([x, 0.07, z + g], [x + g, 0.07, z + g], [x + g, 0.07, z], [x, 0.07, z], platteDunkel);
  }
}

export const placeMassena = bauwerk(46, 15.5, 24.4, b => {
  const { F } = b;
  b.at(0, 0, -0.95, 0, () => {
    // der Kern der beiden Häuser im Bogen, damit man nirgends hindurchsieht
    const kern = [...Array.from({ length: N + 1 }, (_, k) => punkt(Math.min(N - 0.55, Math.max(0.3, k)), 0.74)), [HINTEN[1][0] - 0.8, -T], [HINTEN[0][0] + 0.8, -T]];
    loft(F, [[kern, 0], [kern, DACH]], FARBE.schatten);
    pflaster(b);
    balkonhaus(b);
    arkadenhaus(b);
    b.at(-17.1, 0, 0, 0.04, () => kuppelhaus(b));
  });
});
