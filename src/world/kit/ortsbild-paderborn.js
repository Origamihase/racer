// Paderborn, der Dom hinter dem Neptunbrunnen, vom Markt aus gesehen: links der Westturm mit seinen vier Giebeln, davor das Paradies, in
// der Mitte das Langhaus mit fünf Giebeln, die alle anders geschmückt sind, dann das Querhaus mit dem großen Fenster und rechts der Chor.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. +z zeigt zum Platz, die Wand des Querhauses steht bei z = 0, die Mitte aller Dächer liegt auf ACHSE.
import { DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, bruchstein, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL, strebepfeiler } from './ortsbild-grossstadt.js';
import { flach } from './ortsbild-landsberg.js';
import { figur } from './ortsbild-muenster.js';

const FARBE = {
  wand: mix(STEIN.kalk, STEIN.gelbsand, 0.42), pfeiler: mix(STEIN.gelbsand, STEIN.sandstein, 0.34), hell: mix(STEIN.sandstein, STEIN.tuff, 0.54), blende: mix(FASSADE.muschel, STEIN.sandstein, 0.4),
  grau: mix(STEIN.bruch, STEIN.feldstein, 0.5), rand: mix(STEIN.bruch, HOLZ.eiche, 0.42), figur: mix(STEIN.feldstein, STEIN.gelbsand, 0.3), putz: mix(FASSADE.sand, FASSADE.kiesel, 0.4),
  gelb: mix(STEIN.gelbsand, LACK.ocker, 0.38), rosa: mix(STEIN.tufflicht, STEIN.sandstein, 0.42), glas: mix(mix(P.glassDark, FASSADE.anthrazit, 0.5), P.ink, 0.42), tief: mix(DUNKEL, HOLZ.schwarz, 0.3),
  dach: mix(DECKE.pech, HOLZ.schwarz, 0.52), kante: mix(HOLZ.schwarz, P.ink, 0.35), helm: mix(mix(DECKE.blechgruen, DECKE.pech, 0.55), P.ink, 0.12), patina: mix(DECKE.kupfer, DECKE.blechgruen, 0.42), kupfer: DECKE.kupfer,
  holz: mix(HOLZ.ochsenblut, HOLZ.nussbaum, 0.55), eisen: mix(P.darkMetal, P.ink, 0.4), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen --------------------------------------------------------------------------------------------------------
const S = 46.7 / 108.5;
const ACHSE = -25.7; // unter dem First
const FIRST = 28.6;
const [TURM, TB, TZ] = [-46.5, 7.4, -18.3]; // Mitte und halbe Breite des Turms, seine Vorderwand
const [LANG, A, NZ] = [-33.2, 9.8, -12]; // hier beginnt das Langhaus, so breit ist ein Joch, seine Wand
const JOCHE = [0, 1, 2, 3, 4].map(i => LANG + (i + 0.5) * A);
const [GURT, KEHLE, GIEBEL] = [17.6, 19.5, 26.5]; // Gesims, tiefster und höchster Punkt der Giebel am Langhaus
const [QUER, QB, QH, QF] = [24.2, 8, 18.2, 27.6]; // Mitte, halbe Breite, Wandhöhe und Spitze des Querhauses
const [CHOR, CZ] = [52.6, -17.7]; // Ostwand und Südwand des Chors
const [KAPELLE, KW, KZ] = [32.2, 5.27, -11]; // die vier Kapellen am Chor
const HALLE = [-28.3, 5.2, -1.4]; // das Paradies: Mitte, halbe Breite, Vorderwand

// ---- Fenster ----------------------------------------------------------------------------------------------------------------------------
/** Blüte mit n Blättern um (x, y), außen r. */
const bluete = (x, y, r, n, k = 3) => Array.from({ length: n * k }, (_, i) => { const a = Math.PI / 2 + (i / (n * k)) * 2 * Math.PI; const s = r * (i % k ? 1 : 0.66); return [x + Math.cos(a) * s, y + Math.sin(a) * s]; });
const kreis = (x, y, r, n) => circle(r, n).map(([p, q]) => [x + p, y + q]);
/** Fenster mit Maßwerk: tiefe Scheibe, davor eine Steinplatte mit den Öffnungen loecher, außen der Rahmen. spitz 0: Rundbogen. */
function fenster(b, [x, y, w, h], rand, loecher, spitz = true) {
  const { F, lod } = b;
  const { hell, glas } = FARBE;
  const n = lod ? 6 : 10;
  const innen = arch(x, w, y, h, n, spitz);
  F.extrude(innen, 0.02, 0.04, glas, FLACH);
  F.extrude(innen, 0.04, lod ? 0.07 : 0.16, hell, { caps: 'f', holes: loecher, sides: !lod });
  F.extrude(arch(x, w + 2 * rand, y - rand * 0.6, h + rand * 1.7, n, spitz), 0, 0.3, hell, { caps: 'f', holes: [innen] });
}
/** Bahnen nebeneinander: [Mitte, Breite, Spitze], alle ab y. */
const bahnen = (y, liste, n = 4) => liste.map(([x, w, oben]) => arch(x, w, y, oben - y, n, true));
/** Rose im Giebel: Ring, darin eine Blende mit dunkler Mitte. */
function rose(b, x, y, r, n, auge = r * 0.3) {
  const { F, lod } = b;
  const { blende, rand, tief } = FARBE;
  const m = lod ? 8 : 14;
  F.extrude(kreis(x, y, r, m), 0, 0.03, blende, FLACH);
  if (auge) flach(b, lod ? circle(auge, 5) : bluete(0, 0, auge, 6, 2), x, y, 0.06, tief);
  if (lod) return;
  F.extrude(kreis(x, y, r, m), 0.03, 0.2, rand, { caps: 'f', holes: [kreis(x, y, r * 0.86, m)] });
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * Math.PI; F.extrude(kreis(x + Math.cos(a) * r * 0.57, y + Math.sin(a) * r * 0.57, r * 0.25, 7), 0.03, 0.045, rand, FLACH); }
}

// ---- Der Westturm -----------------------------------------------------------------------------------------------------------------------
const [ECK, SPITZE, HELM] = [47.7, 60.2, 85.5]; // hier stehen die Türmchen, Spitze der Giebel, Spitze des Helms
/** Kleines Fenster mit Rundbogen, um x, unten bei y. */
const luke = (b, x, y) => b.F.extrude(arch(x, 0.95, y, 2.2, b.lod ? 3 : 6), 0.02, 0.04, FARBE.tief, FLACH);
/** Eine Seite des Turms. */
function turmseite(b, uhr) {
  const { F, lod } = b;
  const { wand, rand, kante, gold, grau } = FARBE;
  const h = uhr ? TB : TB - 0.06; // die Seiten enden hinter der Vorderwand, sonst lägen ihre Stirnen in derselben Ebene
  F.extrude([[-h, 0], [h, 0], [h, ECK], [0, SPITZE], [-h, ECK]], -0.8, 0, wand, { caps: 'f' });
  for (const y of [25.4, 29.8, 34.2, 38.6]) for (const x of [-4.35, -1.45, 1.45, 4.35]) luke(b, x, y);
  for (const x of [-2.45, 0, 2.45]) luke(b, x, 43.1);
  for (const x of [-1.2, 1.2]) luke(b, x, 46.4);
  luke(b, 0, 49.2);
  // die Giebelkanten aus Blech
  for (const s of [-1, 1]) F.extrude(outward([[s * TB, ECK], [s * TB, ECK + 0.7], [0, SPITZE + 0.9], [0, SPITZE + 0.1]]), -0.5, 0.3, kante);
  if (lod) { if (uhr) F.extrude(kreis(0, 44.2, 2.25, 10), 0.05, 0.08, grau, { ...FLACH, holes: [kreis(0, 44.2, 1.95, 10)] }); return; }
  // darunter steigen kleine Bögen treppenförmig auf
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const x = s * (0.55 + i * 0.86);
    const y = SPITZE - 2.3 - i * 1.44;
    F.box(x, y, 0.06, 0.62, 0.2, 0.12, rand, { skip: 'k', bottom: true });
    F.box(x + s * 0.24, y - 0.5, 0.06, 0.14, 0.5, 0.12, rand, { skip: 'kt', bottom: true });
  }
  if (!uhr) return;
  for (const [r, i] of [[2.1, 1.94], [1.5, 1.38]]) F.extrude(kreis(0, 44.2, r, 16), 0.1, 0.16, grau, { caps: 'f', holes: [kreis(0, 44.2, i, 16)] });
  for (let i = 0; i < 12; i++) b.xf([0, 44.2, 0.18], [0, 0, (i * Math.PI) / 6], 1, () => F.rect(0, 1.4, 0, 0.2, 0.62, gold));
  for (const [a, l] of [[-1.45, 1.15], [Math.PI, 1.75]]) b.xf([0, 44.2, 0.24], [0, 0, a], 1, () => F.rect(0, -0.35, 0, 0.24, l + 0.35, gold));
}
/** Türmchen an der Ecke mit grüner Spitze, darunter der breitere Eckpfeiler. */
function ecktuermchen(b, x, z) {
  const { F, lod } = b;
  const { pfeiler, rand, grau, kupfer, tief } = FARBE;
  F.box(x, 42.9, z, 2.5, ECK - 42.9, 2.5, FARBE.wand, { skip: 'tb' });
  F.frust(x, 42.2, z, 1.9, 1.9, 2.7, 2.7, 0.8, grau, { bottom: true });
  F.box(x, ECK - 0.1, z, 2.8, 0.5, 2.8, grau, { bottom: true });
  F.box(x, ECK + 0.4, z, 2.05, 7, 2.05, pfeiler, { skip: 'tb' });
  b.dach(() => loft(F, [[[-1.35, 1.35].flatMap(p => (p < 0 ? [[x - 1.35, z + 1.35], [x + 1.35, z + 1.35]] : [[x + 1.35, z - 1.35], [x - 1.35, z - 1.35]])), ECK + 7.3], [[[x, z], [x, z], [x, z], [x, z]], ECK + 12.2]], kupfer, { bottom: true }));
  if (lod) return;
  F.box(x, ECK + 5.1, z, 2.2, 0.2, 2.2, rand, { bottom: true });
  for (const [dx, dz, rot] of [[0, 1.03, 0], [1.03, 0, Math.PI / 2], [-1.03, 0, -Math.PI / 2]]) b.at(x + dx, 0, z + dz, rot, () => { for (const p of [-0.66, -0.22, 0.22, 0.66]) F.rect(p, ECK + 5.4, 0.02, 0.2, 1.6, tief); F.rect(0, ECK + 3.6, 0.02, 0.24, 0.8, tief); });
  F.ball(x, ECK + 12.3, z, 0.26, kupfer, { ws: 5, hs: 4 });
}
function turm(b) {
  const { F, lod } = b;
  const { helm, patina, gold, wand, kupfer, tief } = FARBE;
  const mz = TZ - TB;
  b.at(TURM, 0, mz, 0, () => {
    b.at(0, 0, TB, 0, () => turmseite(b, true));
    b.at(TB, 0, 0, Math.PI / 2, () => turmseite(b, false));
    b.at(-TB, 0, 0, -Math.PI / 2, () => turmseite(b, false));
    F.rect(0, 0, -TB + 0.3, 2 * TB - 1, ECK, wand);
    // der Helm: acht Flächen von den Giebeln und den Ecken zur Spitze, auf jeder zwei Bahnen in hellerem Grün
    const [e, g] = [TB - 0.35, TB - 0.2];
    b.dach(() => {
      for (let i = 0; i < 4; i++) b.xf([0, 0, 0], [0, (i * Math.PI) / 2, 0], 1, () => {
        const spitze = [0, HELM, 0];
        for (const s of [-1, 1]) {
          const [p, c] = [[0, SPITZE + 0.6, g], [s * e, ECK + 0.3, e]];
          if (s > 0) F.tri(p, c, spitze, helm); else F.tri(c, p, spitze, helm);
          if (lod) continue;
          const auf = (t, h) => [0, 1, 2].map(k => (p[k] * (1 - t) + c[k] * t) * (1 - h) + spitze[k] * h + (k === 1 ? 0 : k === 2 ? 0.05 : s * 0.05));
          for (const [t, u] of [[0.14, 0.28], [0.5, 0.62], [0.8, 0.92]]) F.quad(...(s > 0 ? [auf(t, 0.02), auf(u, 0.02), auf(u, 0.86), auf(t, 0.86)] : [auf(u, 0.02), auf(t, 0.02), auf(t, 0.86), auf(u, 0.86)]), patina);
        }
        // kleine Gauben in zwei Reihen
        if (!lod) for (const h of [0.3, 0.66]) { const [y, z] = [SPITZE + (HELM - SPITZE) * h, g * (1 - h)]; F.box(0, y, z, 0.62, 0.9, 0.7, kupfer, { skip: 'tk' }); F.rect(0, y + 0.2, z + 0.37, 0.34, 0.5, tief); F.frust(0, y + 0.9, z + 0.05, 0.9, 0.9, 0.05, 0.6, 0.7, helm, { bottom: true }); }
      });
    });
    F.cyl(0, HELM - 0.3, 0, 0.16, 0.12, 7.8, gold, { seg: 5 });
    F.ball(0, HELM + 1.2, 0, 0.66, gold, { ws: lod ? 6 : 9, hs: lod ? 4 : 6 });
    F.ball(0, HELM + 3, 0, 0.4, gold, { ws: 6, hs: 4 });
    F.box(0, HELM + 5.1, 0, 1.9, 0.18, 0.18, gold, { bottom: true }); F.box(0, HELM + 6, 0, 1.3, 0.18, 0.18, gold, { bottom: true });
    for (const s of [-1, 1]) for (const t of [-1, 1]) ecktuermchen(b, s * (TB - 0.95), t * (TB - 0.95));
  });
  // die runde Treppe davor mit ihrer grünen Haube
  const [tx, tz, n] = [-41.6, TZ + 0.7, lod ? 8 : 12];
  F.cyl(tx, 0, tz, 3.3, 3.3, 22.6, wand, { seg: n });
  b.dach(() => loft(F, [[circle(3.75, n, tx, tz), 22.4], [circle(2.5, n, tx, tz), 25.2], [circle(1.3, n, tx, tz), 28.2], [circle(0.12, n, tx, tz), 30.4]], kupfer, { bottom: true }));
  if (lod) return;
  F.ball(tx, 30.5, tz, 0.34, kupfer, { ws: 6, hs: 4 });
  b.at(tx - 1.2, 0, tz + 3.12, -0.38, () => luke(b, 0, 18.6));
}

// ---- Das Paradies, die Vorhalle ---------------------------------------------------------------------------------------------------------
function paradies(b) {
  const { F, lod } = b;
  const { wand, hell, rand, kante, dach, putz, holz, tief, blende } = FARBE;
  const [m, halb, z] = HALLE;
  const [TR, SP] = [8.8, 16.6]; // Traufe und Spitze
  const n = lod ? 6 : 12;
  const tiefe = z - NZ + 0.4;
  b.at(m, 0, z, 0, () => {
    const gross = arch(-0.2, 6.9, 0, 7.4, n);
    F.extrude([[-halb, 0], [halb, 0], [halb, TR], [0, SP], [-halb, TR]], -0.7, 0, wand, { caps: 'f', holes: [gross] });
    // im großen Bogen steht eine zweite Wand mit zwei kleineren Bögen auf einer Säule
    const tore = [[2.7, 0], ...arch(1.45, 2.5, 0, 5.3, n).slice(2), ...arch(-1.85, 2.5, 0, 5.3, n).slice(2), [-3.1, 0]].reverse();
    F.extrude([...arch(-0.2, 6.9, 0, 7.4, n).slice(1), [-3.65, 0], ...tore], -1.5, -0.7, wand, { caps: 'f' });
    F.box(-0.2, 0, -1.1, 1.15, 0.5, 1.05, hell, { skip: 'b' });
    F.cyl(-0.2, 0.5, -1.1, 0.36, 0.34, 2.9, hell, { seg: lod ? 6 : 10 });
    F.frust(-0.2, 3.3, -1.1, 0.7, 0.7, 1.3, 1, 0.76, hell, { bottom: true });
    // innen heller Putz und hinten das Portal aus Sandstein mit zwei Türen
    const [li, re, hi] = [-halb + 0.8, halb - 0.8, -tiefe + 1.6];
    F.quad([li, 0, -1.5], [li, 0, hi], [li, 6.6, hi], [li, 6.6, -1.5], putz); F.quad([re, 0, hi], [re, 0, -1.5], [re, 6.6, -1.5], [re, 6.6, hi], putz);
    F.quad([li, 6.6, -1.5], [li, 6.6, hi], [re, 6.6, hi], [re, 6.6, -1.5], putz); F.quad([li, 0.18, -0.1], [re, 0.18, -0.1], [re, 0.18, hi], [li, 0.18, hi], FARBE.grau);
    F.rect((li + re) / 2, 0, hi, re - li, 6.6, putz);
    F.extrude(arch(0, 6, 0, 6.1, n), hi, hi + 0.4, blende, { caps: 'f' });
    F.extrude(arch(0, 3.9, 0, 5, n), hi + 0.4, hi + 0.44, tief, FLACH);
    for (const s of [-1, 1]) F.extrude(arch(s * 0.95, 1.5, 0, 4, lod ? 4 : 6), hi + 0.44, hi + 0.5, holz, FLACH);
    // Wände an den Seiten und das steile Dach
    F.quad([halb, 0, 0], [halb, 0, -tiefe], [halb, TR, -tiefe], [halb, TR, 0], wand); F.quad([-halb, 0, -tiefe], [-halb, 0, 0], [-halb, TR, 0], [-halb, TR, -tiefe], wand);
    b.dach(() => { for (const s of [-1, 1]) { const [p, q] = [[s * (halb + 0.45), TR - 0.35], [0, SP + 0.35]]; F.quad(...(s > 0 ? [[p[0], p[1], 0.3], [p[0], p[1], -tiefe], [0, q[1], -tiefe], [0, q[1], 0.3]] : [[p[0], p[1], -tiefe], [p[0], p[1], 0.3], [0, q[1], 0.3], [0, q[1], -tiefe]]), dach); } });
    for (const s of [-1, 1]) {
      F.extrude(outward([[s * (halb + 0.45), TR - 0.75], [s * (halb + 0.45), TR - 0.25], [0, SP + 0.45], [0, SP - 0.1]]), -0.05, 0.35, kante);
      F.quad(...(s > 0 ? [[halb, TR - 0.4, 0.3], [halb, TR - 0.4, -tiefe], [halb + 0.45, TR - 0.4, -tiefe], [halb + 0.45, TR - 0.4, 0.3]] : [[-halb - 0.45, TR - 0.4, 0.3], [-halb - 0.45, TR - 0.4, -tiefe], [-halb, TR - 0.4, -tiefe], [-halb, TR - 0.4, 0.3]]), kante);
    }
    F.box(0, TR - 0.35, 0.08, 2 * halb + 0.1, 0.35, 0.3, rand, { skip: 'k', bottom: true });
    F.extrude(kreis(0, 12.25, 1.05, n), 0, 0.05, hell, FLACH); flach(b, lod ? circle(0.42, 6) : bluete(0, 0, 0.5, 6, 2), 0, 12.25, 0.08, tief);
    for (const x of [-1.85, -0.62, 0.62, 1.85]) F.extrude(arch(x, 0.46, 9.75, 1.15, lod ? 3 : 6), 0.02, 0.05, tief, FLACH);
    if (lod) return;
    // der große Bogen aus Keilsteinen, Rundbogenfries, Blenden und Ringe
    F.extrude(arch(-0.2, 7.7, 0, 7.74, n), 0, 0.05, hell, { ...FLACH, holes: [gross] });
    F.extrude(kreis(0, 12.25, 1.05, n), 0.05, 0.16, hell, { caps: 'f', holes: [kreis(0, 12.25, 0.82, n)] });
    F.extrude(arch(0, 2.7, 11.3, 2.35, 10), 0, 0.12, rand, { caps: 'f', holes: [arch(0, 2.3, 11.3, 2.15, 10)] });
    for (const x of [-1.85, -0.62, 0.62, 1.85]) F.extrude(arch(x, 0.94, 9.6, 1.5, 6), 0, 0.1, rand, { caps: 'f', holes: [arch(x, 0.66, 9.6, 1.36, 6)] });
    for (let i = 0; i < 12; i++) F.extrude(arch(-4.29 + i * 0.78, 0.6, TR - 1.02, 0.55, 5), 0, 0.05, rand, FLACH);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) F.extrude(arch(s * (0.5 + i * 0.63), 0.4, TR + 6 - i * 0.96, 0.7, 5), 0, 0.05, rand, FLACH);
    b.at(halb, 0, -tiefe / 2, Math.PI / 2, () => { for (let i = 0; i < 11; i++) F.extrude(arch((i - 5) * 0.86, 0.6, TR - 1.25, 0.6, 5), 0, 0.05, rand, FLACH); F.box(tiefe / 2 - 0.5, 0, 0.1, 0.2, TR - 0.5, 0.2, kante, { skip: 'k' }); });
  });
}

// ---- Das Langhaus -----------------------------------------------------------------------------------------------------------------------
/** Der Schmuck der fünf Giebel, jeder ist anders. */
function giebelschmuck(b, i) {
  const { F, lod } = b;
  const { hell, blende, rand, tief, kante } = FARBE;
  const nische = (x, w, y, h) => { F.extrude(arch(x, w, y, h, lod ? 4 : 6, true), 0, 0.05, blende, FLACH); if (!lod) F.extrude(arch(x, w + 0.22, y, h + 0.2, 6, true), 0, 0.16, rand, { caps: 'f', holes: [arch(x, w, y, h, 6, true)] }); };
  if (i === 0) rose(b, 0, 21.2, 1.55, 6, 0);
  if (i === 1) for (const [x, y] of [[0, 21.6], [-0.9, 19.95], [0.9, 19.95]]) rose(b, x, y, 0.88, 7);
  if (i === 2) {
    // ein schlankes Gehäuse mit spitzem Dach
    F.frust(0, 18.7, 0.3, 0.3, 0.3, 1.05, 0.7, 0.8, hell, { skip: 't', bottom: true });
    F.box(0, 19.5, 0.3, 1.05, 3.1, 0.7, hell, { skip: 'tk' });
    for (const x of [-0.25, 0.25]) F.extrude(arch(x, 0.24, 19.9, 2.3, 3, true), 0.66, 0.68, tief, FLACH);
    F.frust(0, 22.5, 0.35, 1.2, 0.95, 0.06, 0.06, 1.35, kante, { bottom: true });
  }
  if (i === 3) {
    nische(-1, 0.72, 17.9, 2.7); nische(1, 0.72, 17.9, 2.7); nische(0, 1, 17.9, 5.7);
    F.rect(0.1, 18.3, 0.07, 0.38, 2, tief);
    if (!lod) { b.at(0, 0, 0.05, 0, () => rose(b, 0, 22.9, 0.42, 4, 0.16)); for (const x of [-0.6, 0.6]) F.cyl(x, 17.9, 0.16, 0.11, 0.11, 3, rand, { seg: 5 }); F.box(0, 20.9, 0.12, 1.1, 0.16, 0.2, rand, { skip: 'k', bottom: true }); }
  }
  if (i === 4) {
    F.extrude(bluete(0, 23, 1.3, 4, lod ? 3 : 5), 0, 0.05, blende, FLACH); flach(b, circle(0.24, 6), 0, 23, 0.08, tief);
    if (!lod) F.extrude(bluete(0, 23, 1.42, 4, 5), 0, 0.16, rand, { caps: 'f', holes: [bluete(0, 23, 1.2, 4, 5)] });
    for (const x of [-0.56, 0.56]) { nische(x, 0.86, 18.2, 3.4); F.rect(x, 18.5, 0.07, 0.38, 2, tief); }
    if (!lod) F.cyl(0, 18.2, 0.2, 0.12, 0.12, 2.7, rand, { seg: 5 });
  }
}
/** Die vier hohen Fenster, jedes mit eigenem Maßwerk. In der Fernform bleiben die Bahnen und die großen Kreise. */
function langhausfenster(b, i) {
  const y = 6.4;
  const w = 5.2;
  const n = b.lod ? 6 : 0;
  const rund = (x, q, r, bl) => (n ? kreis(x, q, r, n) : bluete(x, q, r, bl, 3));
  const klein = l => (n ? [] : l.map(([x, q, r]) => bluete(x, q, r, 4, 3)));
  const loecher = [
    [...bahnen(y + 0.12, [[-1.3, 2.3, 12.7], [1.3, 2.3, 12.7]]), rund(0, 14.2, 1.62, 9)],
    [...bahnen(y + 0.12, [-1.92, -0.64, 0.64, 1.92].map(x => [x, 1.1, Math.abs(x) > 1 ? 11.2 : 11.5])), rund(0, 14, 1.42, 6), ...klein([[-1.62, 12.35, 0.62], [1.62, 12.35, 0.62]])],
    [...bahnen(y + 0.12, [[-1.7, 1.48, 11.2], [0, 1.48, 11.5], [1.7, 1.48, 11.2]]), rund(-1.12, 12.75, 1.06, 6), rund(1.12, 12.75, 1.06, 6), rund(0, 14.75, 0.95, 6)],
    [...bahnen(y + 0.12, [[-1.7, 1.48, 11.2], [0, 1.48, 11.5], [1.7, 1.48, 11.2]]), rund(0, 14, 1.46, 7), ...klein([[-1.72, 12.3, 0.62], [1.72, 12.3, 0.62]])],
  ][i - 1];
  fenster(b, [0, y, w, 10.1], 0.45, loecher);
}
function langhaus(b) {
  const { F, lod } = b;
  const { wand, pfeiler, dach, kante, rand, grau, eisen } = FARBE;
  const [x0, x1] = [LANG, QUER - QB];
  // Wand mit Zickzack oben
  const oben = JOCHE.flatMap(x => [[x - A / 2, KEHLE], [x, GIEBEL]]).concat([[x1, KEHLE]]);
  F.extrude([[x0, 0], [x1, 0], ...oben.reverse()], NZ - 0.6, NZ, wand, { caps: 'f' });
  F.quad([x0, 0, NZ - 7], [x0, 0, NZ], [x0, KEHLE, NZ], [x0, KEHLE, NZ - 7], wand);
  const [e, v] = [ACHSE + 0.72, CZ - 1.1]; // hier treffen First und Kehle der Giebel auf das große Dach
  b.dach(() => {
    for (const x of JOCHE) {
      F.quad([x - A / 2, KEHLE + 0.2, NZ + 0.34], [x, GIEBEL + 0.35, NZ + 0.34], [x, GIEBEL + 0.35, e - 0.4], [x - A / 2, KEHLE + 0.2, v], dach);
      F.quad([x, GIEBEL + 0.35, NZ + 0.34], [x + A / 2, KEHLE + 0.2, NZ + 0.34], [x + A / 2, KEHLE + 0.2, v], [x, GIEBEL + 0.35, e - 0.4], dach);
    }
  });
  for (const x of JOCHE) F.extrude([[x - A / 2, KEHLE - 0.35], [x - A / 2, KEHLE + 0.3], [x, GIEBEL + 0.45], [x + A / 2, KEHLE + 0.3], [x + A / 2, KEHLE - 0.35], [x, GIEBEL - 0.25]], NZ - 0.02, NZ + 0.4, kante, { caps: 'f' });
  F.box((x0 + x1) / 2, GURT, NZ + 0.1, x1 - x0, 0.3, 0.3, rand, { skip: 'k', bottom: true });
  for (const [i, x] of JOCHE.entries()) b.at(x, 0, NZ, 0, () => { giebelschmuck(b, i); if (i) langhausfenster(b, i); });
  for (let i = 1; i < 5; i++) b.at(x0 + i * A, 0, NZ, 0, () => {
    strebepfeiler(b, [[2.1, 0], [2.1, 9.4], [1.6, 10.3], [1.6, 12.8], [0.95, 14.2], [0.95, 16.9], [0, 16.9]], 1.55, pfeiler);
    F.box(0, 16.85, 0.55, 1.2, 0.35, 1.3, grau, { skip: 'k', bottom: true });
    if (lod) return void F.box(-1.2, 5.5, 0.2, 0.24, 12.6, 0.24, eisen, { skip: 'kb' });
    // Wasserspeier, daneben das Regenrohr mit seinem Trichter
    F.box(0, 17.2, 0.5, 0.62, 0.72, 1.3, eisen, { bottom: true }); F.box(0, 17.5, 1.4, 0.4, 0.5, 0.7, eisen, { bottom: true });
    F.box(0, 12.72, 1.32, 1.65, 0.16, 0.7, grau, { skip: 'k', bottom: true });
    F.cyl(-1.2, 5.5, 0.24, 0.13, 0.13, 12.2, eisen, { seg: 5 }); F.box(-1.2, 17.6, 0.3, 0.5, 0.7, 0.5, eisen, { bottom: true });
  });
}
/** Kleines Fenster der Anbauten: schmale Bahn mit einem Kreis darüber. */
function schmal(b, x) {
  const { F, lod } = b;
  const { gelb, tief } = FARBE;
  F.box(x, 0.65, 0.03, 1.2, 3.75, 0.1, gelb, { skip: 'k', bottom: true });
  F.extrude(arch(x, 0.8, 0.85, 2.35, lod ? 3 : 6), 0.08, 0.1, tief, FLACH);
  F.extrude(kreis(x, 3.75, 0.42, lod ? 5 : 8), 0.08, 0.1, tief, FLACH);
}
/** Niedriger Anbau mit Pultdach: heller Putz, zwei schmale Fenster und in der Mitte ein dreiteiliges. */
function anbau(b, x0, x1, wappen) {
  const { F, lod } = b;
  const { putz, gelb, dach, kante, tief } = FARBE;
  const [m, w, z] = [(x0 + x1) / 2, x1 - x0, -6.6];
  b.at(m, 0, z, 0, () => {
    F.box(0, 0, -2.6, w, 4.75, 5.2, putz, { skip: 'btk' });
    b.dach(() => F.quad([-w / 2 - 0.2, 4.95, 0.5], [w / 2 + 0.2, 4.95, 0.5], [w / 2 - 0.4, 6.15, -5.4], [-w / 2 + 0.4, 6.15, -5.4], dach));
    F.box(0, 4.6, 0.2, w + 0.4, 0.35, 0.6, kante, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) F.tri(...(s > 0 ? [[w / 2, 4.75, 0], [w / 2, 4.75, -5.3], [w / 2, 6, -5.3]] : [[-w / 2, 4.75, -5.3], [-w / 2, 4.75, 0], [-w / 2, 6, -5.3]]), kante);
    const f = w * 0.34;
    schmal(b, -f); schmal(b, f);
    F.extrude(arch(0, 2.5, 0.65, 3.5, lod ? 5 : 10, true), 0.02, 0.1, gelb, { caps: 'f' });
    for (const p of [-0.75, 0, 0.75]) F.extrude(arch(p, 0.58, 0.85, p ? 2.1 : 2.8, lod ? 3 : 5), 0.12, 0.14, tief, FLACH);
    if (lod) return;
    for (const p of [-0.52, 0.52]) flach(b, circle(0.18, 6), p, 3.35, 0.14, tief);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) F.box(s * (w / 2 - (i % 2 ? 0.3 : 0.42)), i * 0.76, 0.015, i % 2 ? 0.6 : 0.84, 0.72, 0.1, gelb, { skip: 'k' });
    if (wappen) F.box(0, 4.12, 0.1, 0.6, 0.5, 0.2, gelb, { skip: 'k', bottom: true });
  });
}
/** Anbau mit Walmdach: vorn ein Block aus Sandstein, links und rechts davon heller Putz mit dunklen Bogenfenstern. */
function block(b, m, farbe) {
  const { F, lod } = b;
  const { putz, dach, kante, tief, rand } = FARBE;
  const [w, z] = [4.5, -4.6];
  b.at(m, 0, z, 0, () => {
    F.box(0, 0, -2, w, 4.7, 4, farbe, { skip: 'btk' });
    b.dach(() => { const g = [[-w / 2 - 0.3, 0.3], [w / 2 + 0.3, 0.3], [w / 2 + 0.3, -7], [-w / 2 - 0.3, -7]]; loft(F, [[g, 4.85], [[[-0.5, -2.9], [0.5, -2.9], [0.5, -7], [-0.5, -7]], 6.9]], dach, { top: false, bottom: true }); });
    F.box(0, 4.55, -0.05, w + 0.5, 0.3, 0.6, kante, { skip: 'k', bottom: true });
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + 0.95);
      F.box(x, 0, -4.6, 2, 3.4, 3.6, putz, { skip: 'btk' });
      b.dach(() => F.quad(...(s > 0 ? [[w / 2 - 0.2, 4.9, -2.6], [x + 1.15, 3.35, -2.6], [x + 1.15, 3.35, -7], [w / 2 - 0.2, 5.4, -7]] : [[x - 1.15, 3.35, -2.6], [-w / 2 + 0.2, 4.9, -2.6], [-w / 2 + 0.2, 5.4, -7], [x - 1.15, 3.35, -7]]), dach));
      F.quad(...(s > 0 ? [[w / 2 - 0.1, 3.3, -2.7], [x + 1.1, 3.3, -2.7], [x + 1.1, 3.36, -2.7], [w / 2 - 0.1, 4.85, -2.7]] : [[x - 1.1, 3.3, -2.7], [-w / 2 + 0.1, 3.3, -2.7], [-w / 2 + 0.1, 4.85, -2.7], [x - 1.1, 3.36, -2.7]]), putz);
      b.at(x, 0, -2.8, 0, () => F.extrude(arch(0, 0.95, 0.5, 2.6, lod ? 3 : 6), 0.02, 0.05, tief, FLACH));
    }
    if (lod) return;
    F.box(0, 3.6, 0.06, 0.7, 0.8, 0.16, rand, { skip: 'k', bottom: true });
    for (let i = 1; i < 7; i++) F.rect(0, i * 0.66, 0.012, w, 0.035, rand);
  });
}

// ---- Das Querhaus -----------------------------------------------------------------------------------------------------------------------
/** Die hohe Giebelwand mit dem großen Fenster. */
function querfront(b) {
  const { F, lod } = b;
  const { wand, hell, rand, blende, tief, figur: stein, grau, kante, pfeiler } = FARBE;
  const steil = (QF - QH) / (QB + 0.3);
  const auf = x => QF - Math.abs(x) * steil;
  F.extrude([[-QB, 0], [QB, 0], [QB, QH], [0, QF - 0.4], [-QB, QH]], -0.8, 0, wand, { caps: 'fb' });
  F.box(0, QH - 0.35, 0.15, 2 * QB + 0.6, 0.4, 0.5, rand, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.extrude(outward([[s * (QB + 0.3), QH - 0.1], [s * (QB + 0.3), QH + 0.35], [0, QF + 0.3], [0, QF - 0.55]]), -0.9, 0.35, rand);
  // das große Fenster: vier Bahnen, darüber zwei Vierpässe und die Blüte
  const n = lod ? 6 : 0;
  fenster(b, [0, 3.7, 3.9, 12.4], 0.6, [...bahnen(3.9, [-1.43, -0.48, 0.48, 1.43].map(x => [x, 0.82, Math.abs(x) > 1 ? 11.7 : 12])), ...(n ? [kreis(0, 14.1, 1.05, n)] : [bluete(0, 14.1, 1.15, 6), bluete(-1.13, 12.55, 0.55, 4), bluete(1.13, 12.55, 0.55, 4)])]);
  if (!lod) for (let i = 1; i < 8; i++) F.rect(0, 3.7 + i * 0.95, 0.17, 3.8, 0.06, grau);
  // schräge Bank unter dem Fenster
  F.quad([-QB, 2.5, 1.2], [QB, 2.5, 1.2], [QB, 3.3, 0.02], [-QB, 3.3, 0.02], grau); F.rect(0, 0, 1.2, 2 * QB, 2.5, wand);
  for (const s of [-1, 1]) {
    // Reliefs unter einem kleinen Dach
    b.at(s * 4.75, 0, 0, 0, () => {
      F.box(0, 3.35, 0.05, 2.9, 3.5, 0.14, blende, { skip: 'k' });
      F.frust(0, 6.95, 0.4, 3.3, 1.2, 2.8, 0.5, 0.75, kante, { skip: 'k', bottom: true });
      if (lod) return;
      for (const y of [3.45, 5.2]) { for (let i = 0; i < 6; i++) figur(b, -1.15 + i * 0.46, y, 0.2, 1.12, stein); F.box(0, y + 1.25, 0.2, 2.9, 0.3, 0.3, rand, { skip: 'k', bottom: true }); }
    });
    // Strebepfeiler nach vorn, oben ein Dach aus Steinplatten und davor eine Nische mit Figur
    b.at(s * (QB - 0.95), 0, 0, 0, () => {
      strebepfeiler(b, [[2.9, 0], [2.9, 3.5], [2.5, 3.8], [2.5, 10.4], [2.1, 10.7], [2.1, 14.4], [0, 14.4]], 2.6, pfeiler);
      F.quad([-1.3, 14.2, 2.35], [1.3, 14.2, 2.35], [1.3, 18.6, 0.05], [-1.3, 18.6, 0.05], grau); F.rect(0, 13.9, 2.35, 2.6, 0.32, grau);
      for (const t of [-1, 1]) F.tri(...(t > 0 ? [[1.3, 14.2, 2.35], [1.3, 14.2, 0], [1.3, 18.6, 0]] : [[-1.3, 14.2, 0], [-1.3, 14.2, 2.35], [-1.3, 18.6, 0]]), pfeiler);
      F.quad([-1.3, 13.9, 0], [1.3, 13.9, 0], [1.3, 13.9, 2.35], [-1.3, 13.9, 2.35], grau);
      F.extrude(arch(0, 0.95, 11.1, 2.4, lod ? 4 : 6, true), 2.1, 2.13, tief, FLACH);
      if (lod) return;
      F.extrude(arch(0, 1.35, 11, 2.75, 6, true), 2.1, 2.25, hell, { caps: 'f', holes: [arch(0, 0.95, 11.1, 2.4, 6, true)] });
      figur(b, 0, 11.2, 2.2, 1.5, hell);
      for (const [y, vor] of [[3.45, 2.95], [10.35, 2.55]]) F.box(0, y, vor / 2, 2.8, 0.26, vor, rand, { bottom: true });
    });
  }
  // Schmuck im Giebel
  for (const [x, y] of [[0, 24.4], [-4.1, 19.75], [4.1, 19.75]]) rose(b, x, y, 0.95, 6, 0.32);
  F.extrude(arch(0, 5.1, 18.4, 4.2, lod ? 6 : 12), 0, 0.05, blende, FLACH);
  for (const [x, w, h] of [[0, 1.45, 3.6], [-1.6, 1.15, 2.4], [1.6, 1.15, 2.4]]) { F.extrude(arch(x, w, 18.6, h, lod ? 4 : 7), 0.05, 0.08, tief, FLACH); figur(b, x, x ? 18.6 : 19.5, 0.35, x ? 1.8 : 2, stein); }
  figur(b, 0, QF + 0.75, -0.2, 2.4, stein);
  F.frust(0, QF + 0.1, -0.2, 0.5, 0.5, 0.95, 0.9, 0.7, stein, { bottom: true });
  for (const x of [2.6, 5.25, 7.95]) for (const s of [-1, 1]) { F.frust(s * x, auf(x) - 0.1, -0.2, 0.4, 0.5, 0.8, 0.7, 0.85, stein, { bottom: true }); figur(b, s * x, auf(x) + 0.75, -0.2, 1.9, stein); }
  if (lod) return;
  F.box(0, 19, 0.3, 0.7, 0.55, 0.4, stein, { skip: 'kb' });
  F.extrude(arch(0, 5.7, 18.4, 4.5, 12), 0, 0.2, hell, { caps: 'f', holes: [arch(0, 5.1, 18.4, 4.2, 12)] });
  for (const x of [-2.3, -0.88, 0.88, 2.3]) F.cyl(x, 18.6, 0.25, 0.13, 0.13, 1.9, hell, { seg: 5 });
  F.box(0.05, 23.05, 0.15, 4, 0.22, 0.34, rand, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) for (let i = 1; i < 14; i++) { const x = s * i * 0.58; F.box(x, auf(x) - 0.28, 0.42, 0.24, 0.24, 0.14, blende, { skip: 'k', bottom: true }); }
}
function querhaus(b) {
  const { F, lod } = b;
  const { wand, pfeiler, grau, dach, rand, tief } = FARBE;
  b.at(QUER, 0, 0, 0, () => {
    querfront(b);
    // die Seitenwände mit den Pfeilern an der Ecke
    for (const s of [-1, 1]) b.at(s * QB, 0, 0, (s * Math.PI) / 2, () => {
      const v = z => s * -z; // Abstand von der Vorderwand, von dieser Seite aus gesehen
      F.extrude(outward([[v(-0.7), 0], [v(-30), 0], [v(-30), QH], [v(-0.7), QH]]), -0.5, 0, wand, { caps: 'f' });
      F.box(v(-13), QH - 0.35, 0.12, 25, 0.4, 0.4, rand, { skip: 'k', bottom: true });
      b.at(v(-1.35), 0, 0, 0, () => {
        strebepfeiler(b, [[2.3, 0], [2.3, 3.5], [2, 3.8], [2, 10.4], [1.7, 10.7], [1.7, 14.9], [0.7, 16.6], [0.7, 18.2], [0, 18.2]], 2.6, pfeiler);
        F.box(0, 18.1, 0.5, 2.9, 0.75, 1.5, grau, { skip: 'k', bottom: true });
        if (!lod) F.box(s * 0.7, 18.2, 1.7, 0.34, 0.34, 1.2, grau, { bottom: true });
      });
      // links ein großes Rundfenster, rechts ein hohes schmales
      if (s < 0) rose(b, v(-6.6), 11.9, 1.75, 6, 0.4);
      else b.at(v(-6.6), 0, 0, 0, () => fenster(b, [0, 5.6, 1.7, 10.6], 0.42, [...bahnen(5.8, [[-0.42, 0.62, 13.4], [0.42, 0.62, 13.4]]), kreis(0, 14.4, 0.42, 6)]));
      b.at(v(-10), 0, 0, 0, () => strebepfeiler(b, [[1.3, 0], [1.3, 13.4], [0.8, 14.4], [0.8, 16.2], [0, 17.2]], 1.4, pfeiler));
    });
    // das Dach bis hinter den First des Langhauses
    b.dach(() => {
      F.quad([QB + 0.35, QH + 0.1, -0.6], [QB + 0.35, QH + 0.1, -32], [0, FIRST - 0.6, -32], [0, QF + 0.1, -0.6], dach);
      F.quad([-QB - 0.35, QH + 0.1, -32], [-QB - 0.35, QH + 0.1, -0.6], [0, QF + 0.1, -0.6], [0, FIRST - 0.6, -32], dach);
    });
    // der Dachreiter über der Vierung
    b.at(0, 0, ACHSE, 0, () => {
      const m = lod ? 6 : 8;
      loft(F, [[circle(1.6, m), FIRST - 2.5], [circle(1.45, m), 30.2]], dach, { top: false }); loft(F, [[circle(1.35, m), 30.2], [circle(1.35, m), 33.4]], tief, { top: false });
      if (!lod) for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI; F.cyl(Math.cos(a) * 1.36, 30.2, Math.sin(a) * 1.36, 0.15, 0.15, 3.2, dach, { seg: 4 }); }
      b.dach(() => loft(F, [[circle(1.95, m), 33.3], [circle(1.3, m), 34.9], [circle(0.1, m), 46]], dach, { bottom: true }));
      F.cyl(0, 45.7, 0, 0.09, 0.07, 3.1, FARBE.gold, { seg: 4 }); F.ball(0, 46.5, 0, 0.36, FARBE.gold, { ws: 6, hs: 4 });
      F.extrude([[-0.7, 48.6], [-0.1, 48.4], [0.4, 48.6], [0.75, 49.3], [0.3, 49.1], [-0.2, 49.05], [-0.5, 49.45]], -0.06, 0.06, FARBE.gold);
    });
  });
}

// ---- Der Chor ---------------------------------------------------------------------------------------------------------------------------
/** Schlanke Fiale mit Krabben, Fuß bei y. */
function fiale(b, x, y, z, h) {
  const { F, lod } = b;
  const { pfeiler, hell, grau } = FARBE;
  F.box(x, y, z, 1.15, h * 0.4, 1.15, pfeiler, { skip: 'tb' });
  F.frust(x, y + h * 0.4, z, 1.5, 1.5, 0.12, 0.12, h * 0.6, hell, { bottom: true });
  if (lod) return;
  for (const t of [0.52, 0.64, 0.76, 0.88]) { const r = 0.75 * (1 - (t - 0.4) / 0.6) + 0.14; F.box(x, y + h * t, z, 2 * r, 0.14, 2 * r, hell, { bottom: true }); }
  F.box(x, y + h, z, 0.5, 0.18, 0.18, grau, { bottom: true }); F.box(x, y + h - 0.2, z, 0.14, 0.75, 0.14, grau, { bottom: true });
}
/** Die Ostwand: drei Fenster unter einem großen Bogen, darüber der Giebel mit seinen Lanzetten. */
function ostwand(b) {
  const { F, lod } = b;
  const { wand, hell, rand, tief, blende, pfeiler, grau } = FARBE;
  const h = ACHSE - CZ; // halbe Breite, von hier aus gesehen
  const w = Math.abs(h);
  F.extrude([[-w + 0.06, 0], [w, 0], [w, 18.6], [0, FIRST + 0.5], [-w + 0.06, 18.6]], -0.8, 0, wand, { caps: 'fb' });
  F.box(0, 18.3, 0.12, 2 * w - 0.4, 0.34, 0.4, rand, { skip: 'k', bottom: true });
  for (const s of [-1, 1]) F.extrude(outward([[s * w, 18.5], [s * w, 19.1], [0, FIRST + 1.1], [0, FIRST]]), -0.85, 0.3, hell, { caps: 'fb' });
  const n = lod ? 6 : 0;
  fenster(b, [0, 6.4, 3.7, 10.7], 0.4, [...bahnen(6.6, [-1.38, -0.46, 0.46, 1.38].map(x => [x, 0.8, 13])), n ? kreis(0, 14.75, 0.95, n) : bluete(0, 14.75, 1.05, 6)]);
  for (const s of [-1, 1]) {
    fenster(b, [s * 4.2, 6.4, 1.7, 8.2], 0.36, [...bahnen(6.6, [[s * 4.2 - 0.42, 0.64, 12.4], [s * 4.2 + 0.42, 0.64, 12.4]]), kreis(s * 4.2, 13.3, 0.38, 6)]);
    // Gruppe aus drei Lanzetten, daneben eine kleine Rose
    F.extrude(arch(s * 1.7, 2.7, 19.4, 5.2, lod ? 4 : 8, true), 0, 0.04, blende, FLACH);
    for (const [x, o] of [[-0.82, 3.1], [0, 4.5], [0.82, 3.1]]) F.extrude(arch(s * 1.7 + x, 0.62, 19.9, o - 0.5, lod ? 3 : 5, true), 0.04, 0.07, tief, FLACH);
    rose(b, s * 5, 20.2, 0.75, 4, 0.22);
    // die Pfeiler an den Ecken, oben mit ihrer Fiale
    b.at(s * (w - 1), 0, 0, 0, () => { strebepfeiler(b, [[1.6, 0], [1.6, 9.6], [1.3, 10], [1.3, 15.6], [0.7, 16.8], [0.7, 18.6], [0, 18.6]], 1.7, pfeiler); if (!lod) F.box(0, 9.5, 0.85, 1.9, 0.26, 1.7, grau, { skip: 'k', bottom: true }); });
    fiale(b, s * (w - 0.9), 18.6, 0.1, 6.4);
  }
  rose(b, 0, 26, 1.2, 8, 0.3);
  F.box(0, FIRST + 0.8, -0.25, 0.3, 2.7, 0.3, hell); F.box(0, FIRST + 2.3, -0.25, 1.3, 0.3, 0.3, hell, { bottom: true });
  if (lod) return;
  F.extrude(arch(0, 12.4, 6, 12, 14, true), 0, 0.16, hell, { caps: 'f', holes: [arch(0, 11.7, 6, 11.6, 14, true)] });
  for (const s of [-1, 1]) for (let i = 1; i < 15; i++) F.box((s * i * w) / 15, FIRST + 1 - (i * (FIRST - 18)) / 15, -0.2, 0.34, 0.5, 0.3, hell, { skip: 'b' });
}
/** Eine der vier Kapellen: Giebel mit Vierpass und Fenster. */
function kapelle(b, i) {
  const { F, lod } = b;
  const { blende, rand, tief, grau, hell, holz } = FARBE;
  flach(b, bluete(0, 0, 0.98, 4, lod ? 3 : 5), 0, 10.4, 0.05, blende); flach(b, circle(0.36, lod ? 5 : 8), 0, 10.4, 0.08, tief);
  const y = i ? 4.7 : 6.6;
  fenster(b, [0, y, 1.75, 8.9 - y], 0.28, [...bahnen(y + 0.12, [[-0.43, 0.68, 7.7], [0.43, 0.68, 7.7]]), kreis(0, 8.1, 0.34, lod ? 5 : 8)]);
  if (!i) { F.rect(0, 3.7, 0.06, 1.75, 2.75, holz); F.box(0, 6.4, 0.12, 2.1, 0.2, 0.24, hell, { skip: 'k', bottom: true }); }
  if (lod) return;
  F.extrude(bluete(0, 10.4, 1.1, 4, 5), 0, 0.18, rand, { caps: 'f', holes: [bluete(0, 10.4, 0.92, 4, 5)] });
  if (i) { F.cyl(-KW / 2, 3.7, 0.14, 0.17, 0.17, 4.2, hell, { seg: 5 }); F.box(-KW / 2, 7.9, 0.3, 0.5, 0.7, 0.9, grau, { bottom: true }); }
  if (i === 2) { F.extrude(arch(0, 1, 0.3, 1.8, 6), 0, 0.03, tief, FLACH); F.extrude(arch(0, 1.5, 0.3, 2.05, 6), 0, 0.08, hell, { caps: 'f', holes: [arch(0, 1, 0.3, 1.8, 6)] }); }
}
function chor(b) {
  const { F, lod } = b;
  const { wand, pfeiler, dach, kante, rand, grau, eisen, hell } = FARBE;
  const [x0, x1] = [QUER + QB, CHOR];
  F.quad([x0, 0, CZ], [x1, 0, CZ], [x1, QH, CZ], [x0, QH, CZ], wand);
  F.box((x0 + x1) / 2, QH - 0.7, CZ + 0.12, x1 - x0, 0.6, 0.4, rand, { skip: 'k', bottom: true });
  for (const x of [37.3, 47.5]) b.at(x, 0, CZ, 0, () => fenster(b, [0, 7.8, 3.1, 8.6], 0.42, [...bahnen(8, [[-0.77, 1.36, 13], [0.77, 1.36, 13]]), lod ? kreis(0, 14.4, 0.95, 6) : bluete(0, 14.2, 1.24, 3, 5)]));
  b.at(42.4, 0, CZ, 0, () => {
    strebepfeiler(b, [[1.8, 0], [1.8, 12], [1.3, 12.6], [1.3, 16.2], [0, 16.2]], 1.6, pfeiler);
    F.frust(0, 16.2, 0.7, 1.7, 1.6, 0.1, 0.1, 2.6, hell, { bottom: true });
    if (!lod) F.box(0, 12.4, 0.75, 2, 0.24, 1.7, grau, { skip: 'k', bottom: true });
  });
  b.at(51.1, 0, CZ, 0, () => { strebepfeiler(b, [[1.9, 0], [1.9, 12], [1.4, 12.6], [1.4, 16.4], [0, 18.3]], 1.6, pfeiler); if (!lod) { F.box(0, 12.4, 0.8, 2, 0.24, 1.8, grau, { skip: 'k', bottom: true }); F.cyl(-1.4, 9, 0.2, 0.14, 0.14, 9, eisen, { seg: 5 }); } });
  b.at(CHOR, 0, ACHSE, Math.PI / 2, () => ostwand(b));
  // die Kapellen davor: vier Giebel in einer Reihe
  const [u, k, g] = [KAPELLE + 4 * KW, 8.4, 11.9];
  const mitten = [0, 1, 2, 3].map(i => KAPELLE + (i + 0.5) * KW);
  F.extrude([[KAPELLE, 0], [u, 0], [u, k], ...mitten.toReversed().flatMap(x => [[x, g], [x - KW / 2, k]])], KZ - 0.5, KZ, wand, { caps: 'f' });
  F.quad([u, 0, KZ], [u, 0, CZ], [u, k, CZ], [u, k, KZ], wand);
  F.box((KAPELLE + u) / 2, 3.35, KZ + 0.12, u - KAPELLE + 0.3, 0.3, 0.4, rand, { skip: 'k', bottom: true });
  for (const [i, x] of mitten.entries()) {
    b.dach(() => { F.quad([x - KW / 2, k + 0.12, KZ + 0.3], [x, g + 0.25, KZ + 0.3], [x, g + 0.25, CZ], [x - KW / 2, k + 0.12, CZ], dach); F.quad([x, g + 0.25, KZ + 0.3], [x + KW / 2, k + 0.12, KZ + 0.3], [x + KW / 2, k + 0.12, CZ], [x, g + 0.25, CZ], dach); });
    F.extrude([[x - KW / 2, k - 0.25], [x - KW / 2, k + 0.2], [x, g + 0.33], [x + KW / 2, k + 0.2], [x + KW / 2, k - 0.25], [x, g - 0.2]], KZ - 0.02, KZ + 0.35, kante, { caps: 'f' });
    b.at(x, 0, KZ, 0, () => kapelle(b, i));
  }
  b.at(u, 0, (KZ + CZ) / 2, Math.PI / 2, () => { for (const x of [-1.6, 1.6]) rose(b, x, 5.6, 0.95, 6, 0.4); F.box(0, 3.35, 0.12, 6.6, 0.3, 0.3, rand, { skip: 'k', bottom: true }); });
}

/** Der ganze Dom. */
function dom(b) {
  const { F, lod } = b;
  const { wand, dach, grau, eisen, putz, kante } = FARBE;
  // das große Dach vom Turm bis zur Ostwand und die Wände darunter, die man nur über den Giebeln sieht
  const [x0, x1] = [TURM + TB - 0.4, CHOR - 0.6];
  b.dach(() => { F.quad([x0, 18.1, CZ + 0.4], [x1, 18.1, CZ + 0.4], [x1, FIRST, ACHSE], [x0, FIRST, ACHSE], dach); F.quad([x1, 18.1, 2 * ACHSE - CZ], [x0, 18.1, 2 * ACHSE - CZ], [x0, FIRST, ACHSE], [x1, FIRST, ACHSE], dach); });
  F.quad([x1, 0, 2 * ACHSE - CZ], [x0, 0, 2 * ACHSE - CZ], [x0, 18.1, 2 * ACHSE - CZ], [x1, 18.1, 2 * ACHSE - CZ], wand);
  // das schmale Stück zwischen Turm und Langhaus
  F.box((TURM + TB + LANG) / 2, 0, NZ - 4.6, LANG - TURM - TB + 0.2, 18.1, 4, wand, { skip: 'btk' });
  b.dach(() => F.quad([TURM + TB, 18, NZ - 2.3], [LANG, 18, NZ - 2.3], [LANG, 21.8, NZ - 9], [TURM + TB, 21.8, NZ - 9], dach));
  F.box((TURM + TB + LANG) / 2, 17.75, NZ - 2.4, LANG - TURM - TB, 0.3, 0.4, kante, { skip: 'k', bottom: true });
  b.at((TURM + TB + LANG) / 2, 0, NZ - 2.6, 0, () => fenster(b, [0, 12.6, 1.8, 4], 0.3, [arch(0, 1.4, 12.8, 3.6, lod ? 4 : 8)], false));
  turm(b);
  paradies(b);
  langhaus(b);
  anbau(b, HALLE[0] + HALLE[1], LANG + 2 * A - 0.9, false); block(b, JOCHE[2], FARBE.gelb); block(b, JOCHE[3], FARBE.rosa); anbau(b, LANG + 4 * A + 0.9, QUER - QB - 1.7, true);
  querhaus(b);
  chor(b);
  // die niedrige Mauer mit Geländer vor den Anbauten
  if (lod) return;
  F.box(-3.4, 0, -1.9, 34, 0.75, 0.5, putz, { skip: 'b' });
  F.box(-3.4, 1.2, -1.9, 34, 0.08, 0.08, eisen, { bottom: true });
  for (let i = 0; i < 18; i++) F.box(-20.2 + i * 1.98, 0.75, -1.9, 0.07, 0.46, 0.07, eisen, { skip: 'tb' });
  for (const x of [38, 43, 48, 52.8]) F.box(x, 0, -8.4, 0.8, 1.3, 0.7, grau, { skip: 'b' });
  for (const y of [0.35, 1.05]) F.box(45.4, y, -8.4, 14.8, 0.08, 0.08, eisen, { bottom: true });
}

export const domPaderborn = quader(bruchstein(bauwerk(46.7, 14.8, 40.2, b => b.xf([0, 0, 0], [0, 0, 0], S, () => dom(b))), FARBE.wand, FARBE.pfeiler), FARBE.gelb, FARBE.rosa);
