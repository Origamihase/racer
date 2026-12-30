// Turku, die Burg von der Hafenseite: der Westturm aus Feldsteinen mit seinem grünen Zeltdach zwischen zwei Giebeln.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern. x = 0 ist die linke Kante der Burg, z = 0 die Vorderwand des Turms, die Giebel stehen 2,3 m zurück.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, davorFrei } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft } from './wahrzeichen-formen.js';
import { findling, zufall } from './ortsbild-fels.js';

const { PI, floor } = Math;
const FARBE = {
  putz: mix(mix(STEIN.tufflicht, STEIN.granit, 0.45), mix(STEIN.kalk, FASSADE.weiss, 0.45), 0.5), nische: mix(mix(STEIN.kalk, STEIN.granit, 0.5), HOLZ.schwarz, 0.3), rahmen: mix(HOLZ.laerche, STEIN.sandstein, 0.25), malerei: mix(STEIN.granit, STEIN.kalk, 0.25),
  kupfer: mix(DECKE.kupfer, DECKE.blechgruen, 0.4), traufe: mix(DECKE.blechgruen, FASSADE.anthrazit, 0.55), dunkel: mix(HOLZ.schwarz, FASSADE.anthrazit, 0.6), glas: mix(P.glassDark, FASSADE.anthrazit, 0.35), laden: HOLZ.dunkel, bogen: mix(BACKSTEINE.backstein[2], STEIN.bruch, 0.45), eisen: mix(P.darkMetal, P.ink, 0.4), felsen: mix(STEIN.granit, STEIN.rotsand, 0.3), trocken: mix(STEIN.bruch, HOLZ.schwarz, 0.4),
};
/** Feldsteine: roter, brauner, grauer und heller Granit. */
const FELD = [mix(STEIN.rotsand, HOLZ.dunkel, 0.6), mix(STEIN.bruch, HOLZ.dunkel, 0.4), mix(STEIN.grauwacke, FASSADE.anthrazit, 0.6), mix(STEIN.rotsand, STEIN.bruch, 0.65), mix(STEIN.schiefer, STEIN.bruch, 0.5), mix(STEIN.granit, STEIN.sandstein, 0.3), mix(STEIN.grauwacke, HOLZ.schwarz, 0.55), mix(STEIN.bruch, HOLZ.schwarz, 0.45)];

// ==== Einzelteile ==========================================================================================================================
/** Bei Tag sind die Scheiben auf den Fotos dunkel. Nur wo abends Licht brennt, sitzt Glas. */
const scheibe = (b, x, y, fn) => (b.brennt(x, y) ? fn(b.G, FARBE.glas, { licht: true }) : fn(b.F, FARBE.dunkel));
/** Fenster mit Holzrahmen und Sprossen: x Mitte, y Unterkante. rund: flacher Bogen oben, teilung: [Spalten, Reihen]. */
function fenster(b, x, y, w, h, z, { rund = false, teilung = [3, 3], rahmen = FARBE.rahmen } = {}) {
  const { F, lod } = b;
  if (rund) {
    F.extrude(arch(x, w + 0.24, y - 0.12, h + 0.24, lod ? 4 : 8), z, z + 0.05, rahmen, { caps: 'f', sides: !lod });
    scheibe(b, x, y, (G, farbe, o) => G.extrude(arch(x, w, y, h, lod ? 4 : 8), z + 0.06, z + 0.065, farbe, { caps: 'f', sides: false, ...o }));
  } else {
    F.box(x, y - 0.1, z + 0.01, w + 0.2, h + 0.2, 0.08, rahmen, { skip: 'k', bottom: true });
    scheibe(b, x, y, (G, farbe, o) => G.rect(x, y, z + 0.065, w, h, farbe, o));
  }
  if (lod || w < 0.5) return;
  const [n, m] = teilung;
  for (let i = 1; i < n; i++) F.rect(x - w / 2 + w * i / n, y, z + 0.082, 0.07, rund ? h * 0.93 : h, rahmen);
  for (let i = 1; i < m; i++) F.rect(x, y + h * i / m, z + 0.084, w, 0.07, rahmen);
}
/** Feldsteine im hellen Mörtel auf einer Wand: Sie fehlen über bis(x) und um jedes Fenster in frei ([x0, x1, y0, y1]). */
function feldsteine(b, [x0, x1, y0, y1], z, bis, frei, saat) {
  const { F, lod } = b;
  for (let y = y0, j = saat; y < y1; j++) {
    const h = 0.48 + zufall(j, 1) * 0.4;
    for (let x = x0 + 0.1 + zufall(j, 2) * 0.25, i = 0; x < x1 - 0.35; i++) {
      const w = Math.min(0.52 + zufall(i, j) * 0.85, x1 - 0.08 - x);
      const [xm, ym, d] = [x + w / 2, y + h / 2, zufall(i, j + 9) * 0.08];
      if (ym < bis(xm) && !frei.some(([a, e, u, o]) => x + w > a && x < e && y + h > u && y < o)) stein(F, lod, [x, x + w - 0.1, y + d, y + h - 0.09 + d], z, FELD[floor(zufall(i + 7, j + 3) * FELD.length)], i * 5 + j);
      x += w;
    }
    y += h;
  }
}
/** Ein Stein: aus der Nähe ein unregelmäßiges Sechseck, von fern ein Viereck. */
function stein(F, lod, [x0, x1, y0, y1], z, farbe, i) {
  const [w, h] = [x1 - x0, y1 - y0];
  const p = k => zufall(i, k) * 0.17;
  const ecken = lod
    ? [[p(1), 0.05], [1 - p(2), 0.05], [1 - p(3), 0.95], [p(4), 0.95]]
    : [[0.05 + p(1), 0], [0.96 - p(2), p(5) * 0.5], [1, 0.35 + p(6) * 2], [0.95 - p(3), 1], [0.06 + p(4), 1 - p(7) * 0.5], [0, 0.3 + p(8) * 2]];
  F.poly(ecken.map(([u, v]) => [x0 + u * w, y0 + v * h, z]), farbe);
}
/** Der Streifen um eine Öffnung, auf dem kein Feldstein liegt. */
const um = (x, y, w, h, r = 0.3) => [x - w / 2 - r, x + w / 2 + r, y - r, y + h + r];

// ==== Der Westturm =========================================================================================================================
const [TX, TB, TT, TH] = [21.5, 13.7, 10, 31.4];
/** Fenster des Turms: Mitte links von der Turmkante gemessen, Unterkante, Breite, Höhe. */
const TURM = [[5.36, 12.1, 1.95, 2.1], [5.2, 16.3, 1.5, 1.9], [5.3, 21.1, 1.35, 1.6], [10.05, 22.5, 0.65, 1.1], [10, 18.8, 0.65, 1.1]];
function turm(b) {
  const { F, lod } = b;
  const { putz, nische, dunkel, bogen, kupfer, traufe, eisen } = FARBE;
  const links = TX - TB / 2;
  F.box(TX, 0, -TT / 2, TB, TH, TT, putz, { skip: 'b' });
  b.at(links, 0, 0, 0, () => {
    // Unten Feldsteine, oben Putz, dazwischen die Putzfelder um Tor und Fenster
    const frei = [...TURM.map(([x, y, w, h]) => um(x, y, w, h)), [5, 9.2, -1, 5.7], um(6.78, 5.95, 2.75, 3.9, 0.25), [9.9, 11.5, 13.9, 16], um(7.4, 15.8, 0.2, 1.4, 0.15)];
    feldsteine(b, [0.15, TB, 0.15, 26.2], 0.02, x => 25.9 + zufall(floor(x * 1.3), 4) * 0.5, frei, 0);
    for (const [x, y, w, h] of TURM) fenster(b, x, y, w, h, 0, { teilung: w > 1 ? [3, 3] : [2, 4] });
    F.rect(7.4, 15.8, 0.022, 0.2, 1.4, dunkel);
    // Das Tor, darüber die zugemauerte Bogennische
    F.extrude(arch(6.85, 2.6, 0, 3.02, lod ? 6 : 12), 0, 0.03, bogen, { caps: 'f', sides: false });
    F.extrude(arch(6.85, 2.2, 0, 2.8, lod ? 6 : 12), 0.045, 0.05, dunkel, { caps: 'f', sides: false });
    F.extrude(arch(6.78, 3.15, 5.95, 4.1, lod ? 6 : 12), 0, 0.03, bogen, { caps: 'f', sides: false });
    F.extrude(arch(6.78, 2.7, 6, 3.8, lod ? 6 : 12), 0.045, 0.05, putz, { caps: 'f', sides: false });
    feldsteine(b, [5.5, 8.05, 6.1, 9.4], 0.07, x => 9.35 - Math.abs(x - 6.78) * 0.75, [], 90);
    // Die drei Nischen unter dem Dach, die äußeren breit mit dem Fenster zur Mitte hin
    for (const [x, w, u] of [[3.02, 2.35, 0.62], [6.38, 1.4, 0], [9.9, 2.4, -0.68]]) {
      F.extrude(arch(x, w, 28, u ? 1.6 : 1.85, lod ? 6 : 12), 0, 0.02, nische, { caps: 'f', sides: false });
      F.extrude(arch(x + u, u ? 0.95 : 1.05, 28.05, u ? 0.95 : 1.35, lod ? 5 : 8), 0.035, 0.04, dunkel, { caps: 'f', sides: false });
    }
    F.extrude(arch(6.3, 0.6, 30.1, 0.72, lod ? 4 : 8), 0.015, 0.02, dunkel, { caps: 'f', sides: false });
    if (!lod) for (const [x, y] of [[2.3, 30.15], [11.2, 30.15], [2.5, 26.9], [11.1, 26.9]]) F.box(x, y, 0.05, 0.08, 0.62, 0.08, eisen, { bottom: true });
  });
  // Die Seiten: über den Dächern der Flügel und auf dem Stück, das vor die Giebel tritt
  for (const [x, a, saat] of [[TX + TB / 2, PI / 2, 200], [links, -PI / 2, 260]]) b.at(x, 0, 0, a, () => {
    const [u0, u1] = a > 0 ? [0, TT] : [-TT, 0];
    const vorn = a > 0 ? [0.1, 2.3] : [-2.3, -0.1];
    feldsteine(b, [...vorn, 0.15, 17.2], 0.02, () => 40, [], saat);
    feldsteine(b, [u0 + 0.1, u1 - 0.1, 18.1, 26.2], 0.02, v => 25.9 + zufall(floor(v * 1.3), saat) * 0.5, [], saat + 30);
    for (const v of [-2.3, 2.3]) {
      F.extrude(arch((u0 + u1) / 2 + v, 1.7, 28, 1.6, lod ? 6 : 12), 0, 0.02, nische, { caps: 'f', sides: false });
      F.extrude(arch((u0 + u1) / 2 + v, 0.95, 28.05, 0.95, lod ? 5 : 8), 0.035, 0.04, dunkel, { caps: 'f', sides: false });
    }
  });
  // Traufe und das flache Zeltdach aus Kupfer
  F.box(TX, TH - 0.35, -TT / 2, TB + 0.36, 0.3, TT + 0.36, putz, { skip: 't', bottom: true });
  const eck = (e, y) => [[[TX - TB / 2 - e, -TT - e], [TX + TB / 2 + e, -TT - e], [TX + TB / 2 + e, e], [TX - TB / 2 - e, e]], y];
  F.box(TX, TH - 0.06, -TT / 2, TB + 0.8, 0.12, TT + 0.8, traufe, { skip: 't', bottom: true });
  b.dach(() => loft(F, [eck(0.42, TH + 0.05), [[[TX - 1.9, -TT / 2 - 0.05], [TX + 1.9, -TT / 2 - 0.05], [TX + 1.9, -TT / 2 + 0.05], [TX - 1.9, -TT / 2 + 0.05]].map(([x, z]) => [TX + (x - TX) * 0.06, z]), 35.1]], kupfer, {}));
  F.rod([TX, 35, -TT / 2], [TX, 36, -TT / 2], 0.05, eisen, { seg: 4 });
}

// ==== Die beiden Flügel mit ihren Giebeln ==================================================================================================
const [VORN, HINTEN, TRAUFE, B] = [-2.3, -17, 18.2, 12.2];
/** Ein Flügel mit Satteldach: x Mitte. */
function fluegel(b, x) {
  const { F } = b;
  const [zm, t] = [(VORN + HINTEN) / 2, VORN - HINTEN];
  F.box(x, 0, zm, B, TRAUFE, t, FARBE.putz, { skip: 'bt' });
  b.dach(() => b.gable(x, TRAUFE, zm, B, t, 5.7, FARBE.kupfer, { axis: 'z', giebel: FARBE.putz, oe: 0.3, og: 0.1 }));
}
function nordgiebel(b) {
  const { F, lod } = b;
  const { malerei, eisen, dunkel, kupfer, putz } = FARBE;
  fluegel(b, B / 2);
  // Das Stück Westflügel zwischen Giebel und Turm, das Dach läuft quer
  F.box((B + TX - TB / 2 + 0.4) / 2, 0, VORN - 4, TX - TB / 2 + 0.4 - B, TRAUFE, 8, putz, { skip: 'btlr' });
  b.dach(() => b.gable((7.9 + 15.4) / 2, TRAUFE, VORN - 5, 7.5, 10, 4.1, kupfer, { axis: 'x', giebel: putz, oe: 0.3, og: 0.08 }));
  b.at(0, 0, VORN, 0, () => {
    const gross = [[4.08, 13.8, 1.5, 2.3], [8.65, 14, 1.5, 2.3]];
    const rund = [[13.35, 14.7, 1, 1.25], [13.4, 10.9, 1.15, 1.35], [7.1, 10.05, 1.25, 1.25], [6.8, 3.9, 0.55, 1.05]];
    const eckig = [[6.5, 7.3, 0.95, 1.55], [11.15, 7.55, 0.6, 0.85], [13.2, 7.6, 0.45, 0.95], [3.25, 17.85, 0.85, 1.05], [6.06, 18, 0.85, 1.05], [8.95, 18.1, 0.85, 1.05]];
    // Um die beiden großen Fenster ist ein Rahmen auf den Putz gemalt
    for (const [x, y, w, h] of gross) { F.extrude(arch(x, w + 0.85, y - 0.4, h + 0.85, lod ? 5 : 10), 0, 0.02, malerei, { caps: 'f', sides: false }); fenster(b, x, y, w, h, 0.02, { rund: true, teilung: [3, 4] }); }
    for (const [x, y, w, h] of rund) fenster(b, x, y, w, h, 0, { rund: true });
    for (const [x, y, w, h] of eckig) fenster(b, x, y, w, h, 0, { teilung: [2, 3] });
    F.rect(6, 20.3, 0.02, 0.26, 0.6, dunkel);
    if (!lod) F.box(6, 21.1, 0.05, 0.08, 0.7, 0.08, eisen, { bottom: true });
    const frei = [...rund, ...eckig].map(([x, y, w, h]) => um(x, y, w, h, 0.35));
    // Unten nacktes Mauerwerk, darüber ein Rest, an dem der Putz abgefallen ist
    feldsteine(b, [0.1, 14.6, 0.15, 7.4], 0.02, x => (x < 2.6 ? 4.4 + x * 0.6 : 6.4 + zufall(floor(x), 12) * 0.9), frei, 40);
    feldsteine(b, [2.4, 12.1, 9.7, 12], 0.02, x => 11.2 + zufall(floor(x), 15) * 0.7, [...frei, [2.4, 3, 9.7, 10.2]], 60);
    feldsteine(b, [2.9, 4.1, 7.6, 8.9], 0.02, () => 40, [], 70);
  });
  // Die Nordseite sieht man nur im Vorbeifahren
  b.at(0, 0, 0, -PI / 2, () => {
    feldsteine(b, [HINTEN + 0.1, VORN - 0.1, 0.15, 6], 0.02, x => 5.4 + zufall(floor(x), 21) * 0.6, [], 120);
    for (const u of [-15, -10.8, -6.6]) for (const y of [9.4, 14.2]) fenster(b, u, y, 0.9, 1.5, 0, { rund: true });
  });
}
function suedgiebel(b) {
  const { F, lod } = b;
  const { laden, kupfer, traufe, eisen } = FARBE;
  const rechts = 36.4;
  fluegel(b, rechts - B / 2);
  b.at(0, 0, VORN, 0, () => {
    const eckig = [[30.9, 18.3, 0.65, 0.75], [32.8, 18.3, 0.65, 0.75]];
    const schmal = [[29.7, 11.9, 0.3, 1.4], [32.7, 11.9, 0.3, 1.4], [33.9, 16, 0.45, 1.2]];
    // Die Ladeluke im Giebel
    F.box(30.35, 20.5, 0.03, 1.5, 1.6, 0.1, laden, { skip: 'k', bottom: true });
    if (!lod) for (const y of [20.8, 21.7]) F.box(30.35, y, 0.09, 1.4, 0.12, 0.05, eisen, { skip: 'k', bottom: true });
    fenster(b, 29, 15.75, 0.68, 1.25, 0, { rund: true });
    for (const [x, y, w, h] of eckig) fenster(b, x, y, w, h, 0, { teilung: [2, 2] });
    for (const [x, y, w, h] of schmal) fenster(b, x, y, w, h, 0);
    feldsteine(b, [28.4, rechts - 0.05, 0.15, 15.6], 0.02, x => 15 + zufall(floor(x), 31) * 0.6, [...schmal.map(([x, y, w, h]) => um(x, y, w, h, 0.4)), um(29, 15.75, 0.68, 1.25)], 140);
  });
  // Die Südseite, an der man vorbeifährt: oben kleine Fenster, darunter eine Reihe Bogenfenster
  b.at(rechts, 0, 0, PI / 2, () => {
    const [u0, u1] = [-VORN, -HINTEN];
    const oben = [4.1, 6.9, 9.7, 12.5, 15.3].map(u => [u, 15.7, 0.85, 1.1]);
    const unten = [3.6, 5.9, 8.9, 11.6, 14.4].map(u => [u, 11.6, 1, 1.8]);
    for (const [x, y, w, h] of oben) fenster(b, x, y, w, h, 0, { teilung: [2, 3] });
    for (const [x, y, w, h] of unten) fenster(b, x, y, w, h, 0, { rund: true });
    feldsteine(b, [u0 + 0.1, u1 - 0.1, 0.15, 13], 0.02, x => 11.6 + zufall(floor(x), 41) * 1.2, unten.map(([x, y, w, h]) => um(x, y, w, h, 0.35)), 170);
  });
  // Der Schornstein aus Kupferblech hinten auf dem Dach
  b.dach(() => { F.box(rechts - 3, 19, -15.4, 1.3, 5, 1.3, kupfer, { skip: 'b' }); F.box(rechts - 3, 24, -15.4, 1.6, 0.3, 1.6, traufe, { bottom: true }); });
}
/** Niedrige Mauer aus Feldsteinen vor dem Turm und der gewachsene Fels an seiner Ecke. */
function vorplatz(b) {
  const { F } = b;
  F.box(12.4, 0, 2.05, 16, 0.86, 0.7, FARBE.trocken, { skip: 'b' });
  b.at(0, 0, 2.4, 0, () => feldsteine(b, [4.4, 20.4, 0.05, 0.84], 0.02, () => 40, [], 300));
  findling(b, [16.2, 0.05, 0.5], 1.25, FARBE.felsen, 2);
  findling(b, [14.3, 0, 0.1], 0.95, FARBE.felsen, 5);
}

export const burgTurku = davorFrei(bauwerk(37, 17, 36, b => b.at(-18.2, 0, 0, 0, () => {
  nordgiebel(b);
  suedgiebel(b);
  turm(b);
  vorplatz(b);
})));
