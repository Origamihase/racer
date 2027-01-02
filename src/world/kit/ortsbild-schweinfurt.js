// Schweinfurt, das Rathaus am Markt (1570 bis 1572, Nickel Hoffmann): langer Saalbau mit steilem Schieferdach, davor der Flügel mit
// seinem Giebel, davor der achteckige Turm mit Uhr und dreifacher Haube. Rechts schließt das neue Rathaus an.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S verkleinert oder vergrößert am Ende alles. +z zeigt zum Markt, der Vorbau der Apotheke steht bei z = 0.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, ngon, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { flach } from './ortsbild-landsberg.js';

const { PI, SQRT1_2, cos, floor, sin } = Math;
const S = 1.15;
const FARBE = {
  putz: mix(FASSADE.creme, STEIN.hellsand, 0.55), neu: mix(STEIN.hellsand, FASSADE.sand, 0.35), stein: mix(mix(STEIN.rotsand, FASSADE.schiefer, 0.55), HOLZ.dunkel, 0.28), hell: mix(mix(STEIN.rotsand, FASSADE.schiefer, 0.42), HOLZ.dunkel, 0.1),
  tief: mix(mix(STEIN.rotsand, FASSADE.schiefer, 0.6), HOLZ.dunkel, 0.6), schiefer: mix(DECKE.schiefer, FASSADE.schiefer, 0.35), haube: mix(DECKE.schiefer, FASSADE.anthrazit, 0.5), glas: mix(P.glassDark, FASSADE.anthrazit, 0.45), rahmen: mix(HOLZ.schwarz, HOLZ.dunkel, 0.3),
  figur: mix(P.gold, HOLZ.eiche, 0.42), gold: P.gold, patina: mix(DECKE.kupfer, P.patina, 0.25), uhr: mix(LACK.kornblume, LACK.see, 0.35), dunkel: DUNKEL, blech: mix(HOLZ.schwarz, FASSADE.schiefer, 0.45), weiss: FASSADE.weiss,
  rot: BACKSTEINE.gracht[4], ziffer: mix(P.ink, HOLZ.schwarz, 0.4),
};
const beide = fn => { fn(-1); fn(1); };

// ==== Einzelteile ==========================================================================================================================
/** Fenster mit Steinrahmen: n Flügel nebeneinander, x Mitte, y Unterkante, w und h ohne Rahmen. */
function fenster(b, x, y, w, h, n = 1, z = 0) {
  const { F, G, lod } = b;
  const { stein, glas, rahmen } = FARBE;
  const breit = n * w + (n - 1) * 0.36;
  F.box(x, y - 0.3, z + 0.03, breit + 0.62, h + 0.62, 0.1, stein, { skip: 'k', bottom: true });
  for (let i = 0; i < n; i++) {
    const u = x - breit / 2 + w / 2 + i * (w + 0.36);
    G.rect(u, y, z + 0.095, w, h, glas, { licht: b.brennt(u, y) });
    if (lod) continue;
    F.rect(u, y, z + 0.11, 0.07, h, rahmen);
    F.rect(u, y + h * 0.52, z + 0.112, w, 0.07, rahmen);
  }
}
/** Gurtband aus Sandstein über die ganze Wand. */
const gurt = (b, x, y, w, h = 0.24, z = 0) => b.F.box(x, y, z + 0.05, w, h, 0.2, FARBE.stein, { skip: 'k', bottom: true });
/** Eckquader: abwechselnd lang und kurz. s: rechte Ecke 1, linke −1. */
function quaderecke(b, x, s, y0, y1, z = 0) {
  const { F, lod } = b;
  const n = lod ? 1 : floor((y1 - y0) / 0.52);
  for (let i = 0; i < n; i++) {
    const w = lod ? 0.6 : i % 2 ? 0.42 : 0.74;
    F.box(x - s * (w / 2 - 0.03), y0 + ((y1 - y0) * i) / n, z + 0.02, w, (y1 - y0) / n - (lod ? 0 : 0.02), 0.1, lod || i % 3 ? FARBE.stein : FARBE.hell, { skip: 'k' });
  }
}
/** Steingeländer am Dachfuß: Pfosten, dazwischen Felder mit zwei gegenläufigen Ranken vor dunklem Grund. */
function brueste(b, x0, x1, y, n) {
  const { F, lod } = b;
  const w = (x1 - x0) / n;
  F.box((x0 + x1) / 2, y + 0.03, 0.02, x1 - x0 - 0.16, 1.21, 0.26, FARBE.tief, { bottom: true });
  for (const u of [0, 1.08]) F.box((x0 + x1) / 2, y + u, 0.12, x1 - x0, 0.17, 0.26, FARBE.stein, { bottom: true, skip: 'k' });
  for (let i = 0; i <= n; i++) F.box(x0 + w * i + (i === 0 ? 0.17 : i === n ? -0.17 : 0), y + 0.015, 0.14, 0.4, 1.29, 0.28, FARBE.hell, { bottom: true, skip: 'k' });
  if (lod) return;
  for (let i = 0; i < n; i++) beide(s => F.extrude(circle(0.36, 10).map(([p, q]) => [p + x0 + w * (i + 0.5) + s * w * 0.18, q + y + 0.62]), 0.17, 0.22, FARBE.hell, { caps: 'f', holes: [circle(0.2, 8).map(([p, q]) => [p + x0 + w * (i + 0.5) + s * w * 0.18, q + y + 0.62])] }));
}
/** Goldene Figur auf ihrem Sockel. */
function figur(b, x, y, z, h) {
  const { F, lod } = b;
  F.frust(x, y, z, 0.5, 0.5, 0.4, 0.4, 0.5, FARBE.stein, { skip: 'b' });
  if (lod) return void F.frust(x, y + 0.5, z, 0.36, 0.32, 0.24, 0.22, h - 0.5, FARBE.figur, { skip: 'b' });
  F.lathe(x, y + 0.5, z, [[0.2, 0], [0.15, 0.3], [0.21, 0.72], [0.07, 0.82], [0.085, 0.96], [0.02, 1]].map(([r, q]) => [r * (h - 0.5) * 0.95, q * (h - 0.5)]), FARBE.figur, { seg: 6 });
}
/** Schnecke am Giebel: Rolle aus Stein. */
const rolle = (b, x, y, r, z) => b.F.extrude(circle(r, b.lod ? 6 : 12).map(([p, q]) => [p + x, q + y]), z - 0.34, z + 0.12, FARBE.stein, { caps: 'fb' });
/**
 * Geschweifter Giebel in Stufen. stufen: [halbe Breite, Fuß, Höhe]; zwischen zwei Stufen läuft außen eine Kehle mit Schnecken an beiden
 * Enden. Pfosten und Gesimse aus Sandstein teilen die Putzfelder. figuren: auf jeder Stufe steht außen eine.
 */
function giebel(b, x, stufen, { figuren, fenster: loecher = [], dick = 0.5 }) {
  const { F, lod } = b;
  const { putz, stein } = FARBE;
  for (const [i, [halb, y, h]] of stufen.entries()) {
    F.box(x, y, -dick / 2, halb * 2, h, dick, putz, { bottom: true });
    F.box(x, y + h - 0.2, -dick / 2 + 0.06, halb * 2 + 0.3, 0.24, dick + 0.2, stein, { bottom: true });
    beide(s => F.box(x + s * (halb - 0.16), y - 0.01, -dick / 2 + 0.04, 0.36, h - 0.19, dick + 0.12, stein, { skip: 'tb' }));
    if (!lod) for (let k = 1; k < halb; k++) if (halb > 2 && k % 2) beide(s => F.box(x + s * (halb - 0.16) * (k / (halb - 0.3)), y - 0.01, 0.01, 0.24, h - 0.19, 0.09, stein, { skip: 'ktb' }));
    const auf = stufen[i + 1];
    if (!auf) continue;
    const [breit, hoch] = [halb - auf[0], auf[2] * 0.92];
    beide(s => {
      const kehle = [[auf[0] - 0.05, 0], [halb - 0.75, 0], [halb - 0.62, 0.22], [auf[0] + breit * 0.42, hoch * 0.34], [auf[0] + breit * 0.2, hoch * 0.72], [auf[0] + 0.12, hoch]];
      F.extrude(outward([...kehle, [auf[0] - 0.05, hoch]].map(([p, q]) => [x + s * p, y + h + 0.04 + q])), -dick + 0.08, -0.06, putz, { caps: 'fb' });
      if (!lod) for (let k = 2; k + 1 < kehle.length; k++) F.rod([x + s * kehle[k][0], y + h + 0.04 + kehle[k][1], -dick / 2], [x + s * kehle[k + 1][0], y + h + 0.04 + kehle[k + 1][1], -dick / 2], 0.13, stein, { seg: 4 });
      if (breit > 0.9) rolle(b, x + s * (halb - 0.78), y + h + 0.28, 0.27, -0.16);
      if (!lod) rolle(b, x + s * (auf[0] + 0.2), y + h + hoch - 0.12, 0.2, -0.16);
      if (figuren) figur(b, x + s * (halb - 0.12), y + h + 0.04, -dick / 2, 1.7);
    });
  }
  const [, y, h] = stufen.at(-1);
  if (figuren) figur(b, x, y + h + 0.04, -dick / 2, 2);
  for (const [u, v, w, k] of loecher) fenster(b, x + u, v, w, k, 1, -0.02);
}
/** Portal: zwei Pilaster, ein Bogen aus Sandstein, darüber das Gebälk. */
function portal(b, x) {
  const { F, G, lod } = b;
  const { stein, hell, tief, glas } = FARBE;
  const n = lod ? 5 : 12;
  F.box(x, 0, 0.12, 4.6, 4.15, 0.34, stein, { skip: 'kb' });
  F.box(x, 4.15, 0.22, 4.9, 0.72, 0.5, hell, { skip: 'k', bottom: true });
  F.box(x, 4.87, 0.3, 5.3, 0.2, 0.72, tief, { skip: 'k', bottom: true });
  beide(s => F.box(x + s * 2.02, 0, 0.36, 0.5, 4.15, 0.18, hell, { skip: 'kbt' }));
  F.extrude(arch(x, 3.1, 0, 3.62, n), 0.29, 0.345, hell, { caps: 'f', holes: [arch(x, 2.5, 0.1, 3.2, n)] });
  G.extrude(arch(x, 2.5, 0.1, 3.2, n), 0.29, 0.3, glas, { caps: 'f', sides: false, licht: b.brennt(x, 1) });
  if (!lod) for (const [u, v, w, h] of [[0, 2.1, 2.5, 0.12], [0, 0.02, 0.1, 2.1], [-0.72, 0.02, 0.06, 2.1], [0.72, 0.02, 0.06, 2.1]]) F.rect(x + u, v, 0.31, w, h, FARBE.rahmen);
}
/** Kleiner Bogen mit dunkler Tür oder Fenster. */
function bogen(b, x, w, h, y0, rand, farbe, z = 0) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 9;
  F.extrude(arch(x, w + rand * 2, y0, h + rand, n), z, z + 0.09, FARBE.stein, { caps: 'f', holes: [arch(x, w, y0 + 0.08, h - 0.08, n)] });
  const loch = arch(x, w, y0 + 0.08, h - 0.08, n);
  if (farbe) flach(b, loch, 0, 0, z + 0.03, farbe);
  else G.extrude(loch, z + 0.02, z + 0.03, FARBE.glas, { caps: 'f', sides: false, licht: b.brennt(x, y0) });
  if (!farbe && !lod) { F.rect(x, y0, z + 0.045, 0.06, h - 0.05, FARBE.rahmen); F.rect(x, y0 + h * 0.55, z + 0.047, w, 0.08, FARBE.rahmen); }
}

// ==== Das Rathaus ==========================================================================================================================
// Saalbau von x = −13,15 bis 13,15, Vorderwand z = −6,4, Rückwand −16; Flügel 10,4 m breit, Vorderwand z = −2,2
const [HALB, VORN, HINTEN, TRAUFE, FIRST] = [13.15, -6.4, -15.9, 14.75, 24.9];
const [FLUEGEL, FLUEGELVORN] = [5.2, -2.2];

function saalbau(b) {
  const { F, lod } = b;
  const { putz, stein, schiefer, dunkel, patina } = FARBE;
  const [tief, mitte] = [VORN - HINTEN, (VORN + HINTEN) / 2];
  F.box(0, 0, mitte, HALB * 2, TRAUFE, tief, putz, { skip: 'tb' });
  b.at(0, 0, VORN, 0, () => {
    beide(s => {
      quaderecke(b, s * HALB, s, 0.1, TRAUFE - 0.1);
      gurt(b, s * 9.9, 6.6, 6.6); gurt(b, s * 9.9, 11.55, 6.6);
      F.box(s * 9.5, 14.35, 0.12, 7.7, 0.42, 0.44, stein, { skip: 'k', bottom: true });
      fenster(b, s * 10, 7, 1.12, 1.66, 2); fenster(b, s * 10, 11.95, 1.02, 1.7, 2);
      portal(b, s * 10.1);
      if (s < 0) brueste(b, -HALB - 0.16, -FLUEGEL - 0.6, TRAUFE, 3); else brueste(b, FLUEGEL + 0.6, HALB + 0.16, TRAUFE, 3);
    });
  });
  // Das steile Dach mit seinen Reihen kleiner Gauben, jede mit einer grünen Spitze
  const steil = (FIRST - TRAUFE) / (tief / 2);
  b.dach(() => b.at(0, 0, mitte, PI / 2, () => F.extrude([[-tief / 2 - 0.1, TRAUFE - 0.25], [tief / 2 - 0.35, TRAUFE - 0.25], [0, FIRST]], -HALB + 0.42, HALB - 0.42, schiefer)));
  for (const [i, u] of [-10.9, -7.1, 7.1, 10.9].entries()) for (let k = 0; k < (lod ? 2 : 4); k++) {
    const y = TRAUFE + 1.35 + k * (lod ? 4.6 : 2.15);
    const z = mitte + (FIRST - y) / steil;
    F.box(u + (i % 3 ? 0 : 0.1), y, z - 0.5, 0.72, 0.8, 1.2, schiefer, { skip: 'kb' });
    F.rect(u + (i % 3 ? 0 : 0.1), y + 0.12, z + 0.115, 0.5, 0.52, dunkel);
    b.dach(() => F.frust(u + (i % 3 ? 0 : 0.1), y + 0.8, z - 0.4, 1, 1.2, 0.12, 0.2, 0.62, FARBE.haube, { bottom: true }));
    if (!lod) F.cyl(u + (i % 3 ? 0 : 0.1), y + 1.36, z - 0.4, 0.07, 0.015, 0.75, patina, { seg: 5 });
  }
  // Die beiden Stirngiebel, der rechte zeigt zum neuen Rathaus und zur Straße
  const stufen = [[4.78, TRAUFE, 1.5], [3.72, TRAUFE + 1.7, 2.35], [2.6, TRAUFE + 4.25, 2.3], [1.45, TRAUFE + 6.75, 2.1], [0.5, TRAUFE + 9.05, 1.2]];
  const lichter = [[-2.1, TRAUFE + 2.05, 0.7, 1.2], [0, TRAUFE + 2.05, 0.7, 1.2], [2.1, TRAUFE + 2.05, 0.7, 1.2], [-0.95, TRAUFE + 4.6, 0.65, 1.15], [0.95, TRAUFE + 4.6, 0.65, 1.15], [0, TRAUFE + 7.1, 0.6, 1]];
  beide(s => b.at(s * HALB, 0, mitte, (s * PI) / 2, () => {
    giebel(b, 0, stufen, { figuren: true, fenster: s > 0 || !lod ? lichter : [] });
    if (s > 0) for (const y of [6.6, 11.55]) gurt(b, 0, y, tief - 0.2);
    if (s > 0) quaderecke(b, -tief / 2, -1, 12.6, TRAUFE - 0.1);
    if (s < 0) for (const [u, y] of [[-1.4, 7.1], [2.6, 7.1], [-1.4, 12], [2.6, 12]]) fenster(b, u, y, 1, 1.66, 2);
    if (s < 0) for (const y of [6.6, 11.55]) gurt(b, -0.9, y, tief - 2.1);
  }));
}

/** Der Flügel zum Markt mit seinem Giebel, die schrägen Treppenwände in den Winkeln und die große Durchfahrt rechts. */
function fluegel(b) {
  const { F, lod } = b;
  const { putz, stein, schiefer, dunkel } = FARBE;
  const tief = FLUEGELVORN - VORN;
  F.box(0, 0, (FLUEGELVORN + VORN) / 2, FLUEGEL * 2, TRAUFE, tief, putz, { skip: 'tbk' });
  b.at(0, 0, FLUEGELVORN, 0, () => {
    beide(s => {
      quaderecke(b, s * FLUEGEL, s, 4.4, TRAUFE - 0.45);
      fenster(b, s * 2.72, 7.05, 0.86, 1.75, 2); fenster(b, s * 2.72, 11.7, 0.86, 1.75, 2);
    });
    gurt(b, 0, 6.55, FLUEGEL * 2 + 0.1); gurt(b, 0, 11.25, FLUEGEL * 2 + 0.1);
    F.box(0, 14.3, 0.14, FLUEGEL * 2 + 0.5, 0.5, 0.5, stein, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 26; i++) F.box(-5.1 + i * 0.408, 14.14, 0.16, 0.2, 0.17, 0.26, stein, { skip: 'kt', bottom: true });
    giebel(b, 0, [[5.35, TRAUFE + 0.05, 1.3], [3.45, TRAUFE + 1.55, 2.55], [1.85, TRAUFE + 4.3, 2.3], [0.7, TRAUFE + 6.8, 1]], { figuren: true });
  });
  // Sein Dach läuft hinten ins Dach des Saalbaus
  const [halb, first] = [FLUEGEL - 0.25, 21.4];
  b.dach(() => F.extrude([[-halb, TRAUFE - 0.2], [halb, TRAUFE - 0.2], [0, first]], VORN - 3.2, FLUEGELVORN - 0.4, schiefer, { caps: 'f' }));
  beide(s => {
    b.at(s * FLUEGEL, 0, (FLUEGELVORN + VORN) / 2, (s * PI) / 2, () => {
      quaderecke(b, s * -tief / 2, -s, 4.4, TRAUFE - 0.45);
      fenster(b, s * -0.7, 7, 0.86, 1.7, 2); fenster(b, s * -0.7, 11.95, 0.86, 1.7, 2);
      gurt(b, 0, 6.6, tief); gurt(b, 0, 11.4, tief);
      F.box(0, 14.35, 0.12, tief, 0.42, 0.44, stein, { skip: 'k', bottom: true });
      brueste(b, -tief / 2, tief / 2, TRAUFE, 2);
      bogen(b, s * -0.7, 2.3, 3.5, 0, 0.36, dunkel);
    });
    // Schräge Wand im Winkel: Hier läuft die Treppe, darum sitzen die Fenster auf halber Höhe
    b.at(s * (FLUEGEL + 0.62), 0, VORN + 0.62, (s * PI) / 4, () => {
      F.box(0, 0, -0.55, 2.5, 14.3, 1.1, putz, { skip: 'tbk' });
      for (const y of [5.1, 8.9, 12.2]) fenster(b, 0, y, 0.78, 1.45);
      bogen(b, 0, 1.15, 2.75, 0, 0.26, mix(HOLZ.dunkel, HOLZ.schwarz, 0.5));
    });
  });
}

/** Niedriger Vorbau vor dem Flügel: vier Bogenfenster, darüber die Brüstung mit zwei Aufsätzen und fünf Wappen. */
function vorbau(b) {
  const { F, lod } = b;
  const { putz, stein, hell, tief, gold, weiss, rot } = FARBE;
  F.box(0, 0, -1.2, FLUEGEL * 2 + 0.1, 3.7, 2.4, putz, { skip: 'tb' });
  F.box(0, 3.7, -1.12, FLUEGEL * 2 + 0.45, 0.72, 2.6, stein, { bottom: true });
  beide(s => {
    quaderecke(b, s * (FLUEGEL + 0.05), s, 0.05, 3.7);
    for (const x of [0.68, 3.75]) bogen(b, s * x, 0.86, 1.55, 0.25, 0.22, null);
    b.at(s * (FLUEGEL + 0.05), 0, -1.2, (s * PI) / 2, () => { quaderecke(b, s * -1.2, -s, 0.05, 3.7); bogen(b, 0, 0.86, 1.55, 0.25, 0.22, null); });
    // Aufsatz mit kleinem Dreiecksgiebel und Schnecken
    F.box(s * 3.75, 4.42, -0.3, 1.1, 1.3, 0.4, hell, { skip: 'b' });
    F.extrude([[s * 3.75 - 0.72, 5.72], [s * 3.75 + 0.72, 5.72], [s * 3.75, 6.15]], -0.55, -0.02, stein, { caps: 'fb' });
    if (!lod) beide(t => { F.extrude(outward([[0.5, 4.42], [1.3, 4.42], [1.05, 4.75], [0.7, 5.05], [0.55, 5.4], [0.5, 5.4]].map(([p, q]) => [s * 3.75 + t * p, q])), -0.44, -0.16, stein, { caps: 'fb' }); rolle(b, s * 3.75 + t * 1.12, 4.66, 0.23, -0.14); });
  });
  // Brüstung am Fuß des Turms, darauf die Wappen
  F.box(0, 4.42, -0.95, 4.9, 1.1, 1.9, hell, { skip: 'b' });
  F.box(0, 5.52, -0.98, 5.3, 1.2, 2.16, tief, { bottom: true });
  for (const [y, h] of [[5.44, 0.14], [6.66, 0.16]]) F.box(0, y, -0.96, 5.5, h, 2.3, stein, { bottom: true });
  const toene = [weiss, rot, weiss, gold, weiss];
  for (let i = 0; i < 5; i++) {
    const x = -2.08 + i * 1.04;
    if (!lod) flach(b, [[-0.27, 0.18], [0, -0.3], [0.27, 0.18], [0.27, 0.36], [-0.27, 0.36]], x, 6.04, 0.115, toene[i]);
    F.box(x + 0.52, 5.58, 0.08, 0.14, 1.08, 0.12, stein, { skip: 'ktb' });
    if (!lod) flach(b, circle(0.12, 7), x, 6.14, 0.13, i % 2 ? weiss : i === 2 ? rot : FARBE.dunkel);
  }
}

/** Der achteckige Treppenturm: Sandstein mit Fenstern in drei Geschossen, die Uhr, darüber drei Hauben, Laterne und goldene Kugel. */
function turm(b) {
  const { F, G, lod } = b;
  const { stein, hell, tief, glas, haube, patina, gold, uhr, dunkel, rahmen, ziffer } = FARBE;
  const [r, z] = [1.72, -2.05]; // Halbmesser an den Ecken; die vordere Fläche steht bei z = −0,46
  const acht = q => ngon(8, q, PI / 8);
  b.at(0, 0, z, 0, () => {
    loft(F, [[acht(r), 4.42], [acht(r), 20.9]], hell, { top: false });
    for (const [y, h, q] of [[6.7, 0.24, 0.1], [9.05, 0.2, 0.08], [11.2, 0.26, 0.12], [14.3, 0.4, 0.2], [17.6, 0.26, 0.12], [18.9, 0.2, 0.08], [20.6, 0.55, 0.28]]) loft(F, [[acht(r + q), y], [acht(r + q), y + h]], stein, { bottom: true });
    const mitte = r * cos(PI / 8);
    for (let i = 0; i < 8; i++) {
      const vorn = i < 3 || i > 5;
      const a = (i * PI) / 4;
      if (vorn) F.box(sin(a + PI / 8) * r, 6.7, cos(a + PI / 8) * r, 0.24, 13.9, 0.24, stein, { skip: 'tb' });
      if (!vorn) continue;
      b.at(0, 0, 0, a, () => b.at(0, 0, mitte, 0, () => {
        for (const y of [7.05, 11.7, 15.6]) {
          G.rect(0, y, 0.03, i ? 0.72 : 0.78, 1.8, glas, { licht: b.brennt(i, y) });
          if (!lod) { F.rect(0, y, 0.045, 0.07, 1.8, rahmen); F.rect(0, y + 0.95, 0.047, 0.72, 0.07, rahmen); }
          F.box(0, y - 0.32, 0.03, 0.96, 0.2, 0.12, stein, { skip: 'k', bottom: true });
        }
        if (i === 0) {
          // Das Wappen über dem ersten Geschoss, oben die große und die kleine Uhr
          flach(b, [[-0.34, 0.1], [0, -0.42], [0.34, 0.1], [0.34, 0.5], [-0.34, 0.5]], 0, 10.2, 0.05, gold);
          flach(b, [[-0.2, 0.05], [0, -0.2], [0.2, 0.05], [0.2, 0.34], [-0.2, 0.34]], 0, 10.22, 0.062, ziffer);
          for (const [y, q] of [[20.02, 0.52], [19.14, 0.33]]) {
            F.extrude(circle(q, lod ? 10 : 20).map(([p, k]) => [p, k + y]), 0.02, 0.1, ziffer, { caps: 'f' });
            flach(b, circle(q * 0.6, lod ? 8 : 16), 0, y, 0.112, uhr);
            if (!lod) for (let k = 0; k < 12; k++) flach(b, [[-0.03, 0.68], [0.03, 0.68], [0.03, 0.9], [-0.03, 0.9]].map(([p, u]) => [(p * cos(k * PI / 6) + u * sin(k * PI / 6)) * q, (u * cos(k * PI / 6) - p * sin(k * PI / 6)) * q]), 0, y, 0.114, gold);
            flach(b, [[-0.05, 0], [0.05, 0], [0.03, q * 0.72], [-0.03, q * 0.72]], 0, y, 0.126, gold);
            flach(b, [[0, -0.05], [q * 0.5, -0.03], [q * 0.5, 0.03], [0, 0.05]], 0, y, 0.128, gold);
          }
        } else flach(b, circle(0.15, 8), 0, 19.3, 0.03, dunkel);
      }));
    }
    // Drei Hauben übereinander, dazwischen das Geschoss mit den Klangläden und die grüne Laterne
    b.dach(() => loft(F, [[acht(r + 0.34), 21.13], [acht(r + 0.2), 21.75], [acht(r - 0.15), 22.4], [acht(1.12), 23]], haube, { smooth: 0.6, bottom: true }));
    loft(F, [[acht(1.1), 23], [acht(1.1), 24.35]], haube, { top: false });
    for (let i = 0; i < 8; i++) if (!lod || i % 2 === 0) b.at(0, 0, 0, (i * PI) / 4, () => flach(b, arch(0, 0.36, 0, 0.8, 5), 0, 23.3, 1.1 * cos(PI / 8) + 0.012, dunkel));
    b.dach(() => loft(F, [[acht(1.42), 24.3], [acht(1.4), 24.55], [acht(1.22), 25.3], [acht(0.86), 26], [acht(0.5), 26.25]], haube, { smooth: 0.6, bottom: true }));
    if (lod) loft(F, [[acht(0.42), 26.2], [acht(0.42), 27.2]], patina, { top: false });
    else for (let i = 0; i < 8; i++) F.rod([sin((i + 0.5) * PI / 4) * 0.4, 26.2, cos((i + 0.5) * PI / 4) * 0.4], [sin((i + 0.5) * PI / 4) * 0.4, 27.2, cos((i + 0.5) * PI / 4) * 0.4], 0.07, patina, { seg: 4 });
    if (!lod) F.cyl(0, 26.2, 0, 0.18, 0.14, 0.7, tief, { seg: 6 });
    b.dach(() => loft(F, [[acht(0.7), 27.15], [acht(0.66), 27.35], [acht(0.42), 27.85], [acht(0.08), 28.15]], haube, { smooth: 0.6, bottom: true }));
    F.cyl(0, 28.1, 0, 0.09, 0.04, 1, patina, { seg: 5 });
    F.ball(0, 29.2, 0, 0.17, gold, { ws: 8, hs: 6 });
    F.cyl(0, 29.3, 0, 0.035, 0.01, 0.75, gold, { seg: 4 });
    // (die beiden Spitzen stehen auf dem Rand der unteren Haube)
    if (!lod) beide(s => F.cyl(s * r * SQRT1_2, 21.6, r * SQRT1_2, 0.14, 0.01, 1.8, patina, { seg: 5 }));
  });
}

/** Der Erker an der linken Ecke aus dunklem Sandstein mit seiner Haube, darunter der Laden. */
function eckerker(b) {
  const { F, lod } = b;
  const { putz, stein, hell, haube, gold, dunkel } = FARBE;
  const [x, z] = [-HALB - 0.75, VORN - 0.55];
  F.box(x - 0.2, 0, z - 0.3, 3.6, 3.75, 3.4, putz, { skip: 'tb' });
  F.box(x - 0.2, 3.75, z - 0.3, 3.8, 0.6, 3.6, stein, { bottom: true });
  F.box(x, 4.35, z, 2.9, 1.05, 2.7, hell, { skip: 'b' });
  b.at(x - 0.2, 0, z + 1.4, 0, () => { fenster(b, 0.1, 0.7, 1.6, 1.8); F.extrude([[-1.2, 5.4], [1.4, 5.4], [0.1, 5.9]], -0.5, -0.1, stein, { caps: 'fb' }); });
  F.box(x, 5.4, z, 2.6, 9.35, 2.5, hell, { skip: 'tb' });
  for (const y of [6.1, 8.9, 10.7, 13.2, 14.5]) F.box(x, y, z, 2.84, 0.24, 2.74, stein, { bottom: true });
  for (const [dx, dz, a, s] of [[0, 1.25, 0, 1], [-1.3, 0, -PI / 2, 1]]) b.at(x + dx, 0, z + dz, a, () => {
    for (const y of [6.8, 11.4]) fenster(b, 0, y, 1.05, 1.6);
    beide(t => F.box(t * 1.14, 5.4, 0.04, 0.26, 9.1, 0.14, stein, { skip: 'ktb' }));
    if (!lod) for (const u of [-0.55, 0.55]) F.extrude(circle(0.4 * s, 10).map(([p, q]) => [p + u, q + 13.95]), 0.02, 0.07, stein, { caps: 'f', holes: [circle(0.22, 8).map(([p, q]) => [p + u, q + 13.95])] });
    F.rect(0, 14.85, 0.01, 2, 0.55, dunkel);
  });
  F.box(x, 14.74, z, 2.56, 0.76, 2.46, hell, { skip: 'b' });
  const quadrat = q => [[q, q], [-q, q], [-q, -q], [q, -q]].map(([p, u]) => [p * 1.04, u]).reverse();
  b.at(x, 0, z, 0, () => {
    b.dach(() => loft(F, [[quadrat(1.6), 15.5], [quadrat(1.45), 15.7], [quadrat(1.2), 16.6], [quadrat(0.7), 17.35], [quadrat(0.12), 17.65]], haube, { smooth: 0.4, bottom: true }));
    F.cyl(0, 17.6, 0, 0.06, 0.03, 0.9, haube, { seg: 4 });
    F.ball(0, 18.55, 0, 0.17, gold, { ws: 7, hs: 5 });
  });
}

/** Das neue Rathaus rechts daneben: heller Putz, tiefe Fenster mit Steinrahmen, oben ein Band kleiner Fenster und das flache Metalldach. */
function neuesRathaus(b) {
  const { F, G, lod } = b;
  const { neu, blech, glas, rahmen, tief } = FARBE;
  const [x0, x1, z] = [HALB + 0.05, 22.6, VORN - 0.2];
  const [w, m] = [x1 - x0, (x0 + x1) / 2];
  F.box(m, 0, z - 4.6, w, 11.9, 9.2, neu, { skip: 'tb' });
  b.dach(() => F.frust(m + 0.1, 11.9, z - 4.6, w + 0.3, 9.5, w - 1.6, 7.6, 1.3, blech, { bottom: true }));
  const loch = (u, y, bw, h) => {
    F.box(u, y - 0.16, 0.02, bw + 0.34, h + 0.32, 0.1, rahmen, { skip: 'k', bottom: true });
    G.rect(u, y, 0.085, bw, h, glas, { licht: b.brennt(u, y) });
    if (!lod && h > 1.3) F.rect(u, y + h * 0.3, 0.1, bw, 0.07, rahmen);
  };
  b.at(m, 0, z, 0, () => {
    for (const u of [-2.95, 0, 2.95]) { loch(u, 4.4, 1.5, 1.9); loch(u, 7.3, 1.5, 1.9); loch(u, 10.35, 0.8, 0.8); }
    for (const u of [-2.6, 1.6]) { F.box(u, 0, 0.03, 3.2, 3.2, 0.1, tief, { skip: 'kb' }); G.rect(u, 0.15, 0.09, 2.8, 2.8, glas, { licht: true }); }
  });
  b.at(x1, 0, z - 4.6, PI / 2, () => { for (const u of [-3, 0, 3]) { loch(u, 4.4, 1.5, 1.9); loch(u, 7.3, 1.5, 1.9); loch(u, 1, 1.5, 1.9); loch(u, 10.35, 0.8, 0.8); } });
}

export const rathausSchweinfurt = bauwerk(44, 18.4, 34.8, b => b.xf([-3.3 * S, 0, 0], [0, 0, 0], S, () => {
  saalbau(b);
  fluegel(b);
  vorbau(b);
  turm(b);
  eckerker(b);
  neuesRathaus(b);
}));
