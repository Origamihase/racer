// Mdina, das Haupttor der stillen Stadt (1724): barockes Prunktor aus hellem Kalkstein, davor die Steinbrücke über den Graben mit zwei
// Löwen, links und rechts die Festungsmauer. Hinter der Mauer sieht man links das Haus mit dem Wachtürmchen, rechts den Palastflügel.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, S vergrößert am Ende alles. +z zeigt zum Platz. In Malta fährt man links, das Spiel spiegelt dort die
// Welt: Darum steht hier alles spiegelverkehrt, was auf dem Foto links ist, liegt bei +x.
import { FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { RINDE } from '../../curve.js';
import { bauwerk, davorFrei, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { zufall } from './ortsbild-fels.js';
import { circle, outward } from './wahrzeichen-formen.js';
import { flach } from './ortsbild-landsberg.js';

const { PI, cos, floor, sin } = Math;
const S = 1.25;
const FARBE = {
  stein: mix(mix(STEIN.kalk, STEIN.hellsand, 0.6), FASSADE.creme, 0.35), band: mix(STEIN.hellsand, STEIN.gelbsand, 0.35), rosa: mix(STEIN.tufflicht, STEIN.gelbsand, 0.35), mauer: mix(mix(mix(STEIN.hellsand, STEIN.gelbsand, 0.5), STEIN.tufflicht, 0.12), P.gold, 0.05),
  alt: mix(STEIN.kalk, STEIN.bruch, 0.5), marmor: mix(FASSADE.weiss, STEIN.kalk, 0.35), tief: mix(STEIN.sandstein, STEIN.bruch, 0.45), dunkel: mix(HOLZ.schwarz, STEIN.bruch, 0.3), tor: mix(HOLZ.dunkel, LACK.weinrot, 0.45),
  weg: mix(STEIN.kalk, FASSADE.kiesel, 0.4), gasse: mix(FASSADE.creme, STEIN.hellsand, 0.5), gruen: mix(LACK.tanne, HOLZ.schwarz, 0.25), schrift: mix(STEIN.bruch, HOLZ.dunkel, 0.3), rot: mix(LACK.geranie, LACK.weinrot, 0.4),
};
const TOR = -6; // Vorderwand des Tors
const MAUER = TOR - 0.9; // Vorderwand der Festungsmauer
const beide = fn => { fn(-1); fn(1); };

// ==== Das Tor ==============================================================================================================================
/** Pfeiler mit Bändern: Jedes zweite Quader steht vor. x Mitte, w Breite des Schafts. */
function pfeiler(b, x, w, y0, y1, z, n) {
  const { F, lod } = b;
  F.box(x, y0, z, w, y1 - y0, 0.3, FARBE.stein, { skip: 'kb' });
  const takt = (y1 - y0) / n;
  for (let i = 0; i < (lod ? 0 : n); i++) F.box(x, y0 + takt * (i + 0.32), z + 0.05, w + 0.16, takt * 0.46, 0.36, FARBE.band, { skip: 'k', bottom: true });
}
/** Gebälk über x0 bis x1: Architrav, Fries mit Kränzen, darüber das weit vorstehende Gesims auf Konsolen. */
function gebaelk(b, x, w, z, kraenze) {
  const { F, lod } = b;
  F.box(x, 8.3, z - 2.4, w, 0.36, 5.1, FARBE.stein, { skip: 'k', bottom: true });
  F.box(x, 8.66, z - 2.46, w - 0.1, 0.86, 5, FARBE.stein, { skip: 'k' });
  F.box(x, 9.52, z - 2.2, w + 0.5, 0.2, 5.6, FARBE.band, { skip: 'k', bottom: true });
  F.box(x, 9.72, z - 2, w + 1.3, 0.42, 6.1, FARBE.alt, { skip: 'k', bottom: true });
  if (lod) return;
  for (let i = 0; i < kraenze; i++) {
    const u = x + (w - 0.5) * ((i + 0.5) / kraenze - 0.5);
    F.extrude(circle(0.29, 8).map(([p, q]) => [p + u, q + 9.09]), z + 0.03, z + 0.1, FARBE.band, { caps: 'f', holes: [circle(0.17, 8).map(([p, q]) => [p + u, q + 9.09])] });
  }
  for (let i = 0; i <= kraenze; i++) F.box(x + (w - 0.16) * (i / kraenze - 0.5), 9.5, z + 0.5, 0.26, 0.23, 0.62, FARBE.stein, { skip: 'kt', bottom: true });
}
/** Das Wappen im Bogenfeld: in der Mitte der Schild mit Krone, zu beiden Seiten Fahnen und Waffen. */
function wappen(b, z) {
  const { F, lod } = b;
  if (lod) return void F.extrude(arch(0, 3.1, 3.55, 1.55, 6), z, z + 0.1, FARBE.marmor, { caps: 'f' });
  const oval = (r, q, x, y) => circle(1, 12).map(([p, o]) => [p * r + x, o * q + y]);
  beide(s => {
    for (const [i, w] of [0.32, 0.72, 1.12, 1.5, 1.86].entries()) { // die Fächer aus Fahnen
      const [l, a] = [1.45 - i * 0.05, w];
      const [c, d] = [sin(a) * s, cos(a)];
      const [q, r] = [0.1 + i * 0.012, i > 2 ? 0.05 : 0.17];
      F.extrude(outward([[c * 0.4 - d * q, 4.15 + d * 0.4 + c * q], [c * 0.4 + d * q, 4.15 + d * 0.4 - c * q], [c * l + d * r, 4.15 + d * l * 0.82 - c * r], [c * l - d * r, 4.15 + d * l * 0.82 + c * r]]), z, z + 0.1 + (i % 2) * 0.03, i % 2 ? FARBE.stein : FARBE.marmor, { caps: 'f' });
    }
    F.ball(s * 0.82, 4.0, z + 0.08, 0.24, FARBE.marmor, { ws: 7, hs: 5 });
  });
  F.extrude(oval(0.52, 0.66, 0, 4.42), z, z + 0.2, FARBE.stein, { caps: 'f' });
  F.extrude(oval(0.36, 0.48, 0, 4.4), z + 0.2, z + 0.27, FARBE.marmor, { caps: 'f' });
  F.frust(0, 5, z + 0.12, 0.42, 0.2, 0.62, 0.26, 0.3, FARBE.marmor, { bottom: true, skip: 'k' });
}
/** Rechte Hälfte der geschweiften Bekrönung, vom Fuß außen bis unter das Gesims in der Mitte. */
const SCHWUNG = [[5.75, 13.38], [5.78, 13.85], [5.6, 14.35], [5.2, 14.72], [4.65, 14.86], [4.1, 14.76], [3.55, 14.5], [2.85, 14.42], [2.25, 14.62], [1.8, 15.02], [1.5, 15.55], [1.34, 16.05]];

function prunktor(b) {
  const { F, lod } = b;
  const { stein, band, rosa, alt, marmor } = FARBE;
  const n = lod ? 6 : 12;
  // Unten: zwei vorstehende Seiten mit je zwei Pfeilern, dazwischen die Mitte mit dem Durchgang
  beide(s => {
    F.box(s * 4.33, 0, TOR - 2.6, 3.98, 8.3, 5, stein, { skip: 'kb' });
    F.box(s * 4.33, 0, TOR + 0.2, 4.3, 0.72, 0.7, stein, { skip: 'kb' });
    for (const [x, w] of [[5.62, 1.02], [3.4, 0.98]]) {
      pfeiler(b, s * x, w, 0.72, 7.9, TOR + 0.06, 8);
      F.box(s * x, 7.9, TOR + 0.08, w + 0.34, 0.4, 0.5, band, { skip: 'k', bottom: true });
    }
    if (!lod) for (let i = 0; i < 9; i++) F.box(s * 4.5, 0.86 + i * 0.79, TOR - 0.12, 1.12, 0.6, 0.14, i % 2 ? band : stein, { skip: 'k', bottom: true });
    pfeiler(b, s * 2.56, 0.36, 0, 8.3, TOR - 0.3, 9);
    gebaelk(b, s * 4.4, 4.4, TOR + 0.2, 3);
  });
  F.extrude([[-2.36, 0], [2.36, 0], [2.36, 8.3], [-2.36, 8.3]], TOR - 5.1, TOR - 0.6, stein, { caps: 'fb', holes: [arch(0, 2.95, 0, 3.35, n)] });
  gebaelk(b, 0, 4.38, TOR - 0.26, 4);
  // Bogen über der Durchfahrt mit dem Wappen, darüber die Tafel
  F.extrude(arch(0, 4.5, 0, 5.8, n), TOR - 0.6, TOR - 0.24, stein, { caps: 'f', holes: [arch(0, 3.72, 0, 5.4, n)] });
  if (!lod) F.extrude(arch(0, 4.2, 3.6, 2.04, n), TOR - 0.24, TOR - 0.17, band, { caps: 'f', holes: [arch(0, 3.86, 3.6, 1.87, n)] });
  beide(s => F.box(s * 2.06, 3.34, TOR - 0.34, 0.66, 0.26, 0.46, band, { skip: 'k', bottom: true }));
  wappen(b, TOR - 0.6);
  F.box(0, 6.16, TOR - 0.5, 3.36, 1.24, 0.24, stein, { skip: 'k', bottom: true });
  F.box(0, 7.4, TOR - 0.42, 3.8, 0.2, 0.46, band, { skip: 'k', bottom: true });
  F.rect(0, 6.32, TOR - 0.365, 2.96, 0.92, marmor);
  if (!lod) for (let i = 0; i < 7; i++) F.rect(0, 6.42 + i * 0.112, TOR - 0.35, [1.3, 2.6, 2.75, 2.5, 2.7, 2.1, 2.4][i], 0.04, FARBE.schrift);
  // Durch das Tor sieht man die sonnige Gasse
  F.rect(0, 0, TOR - 5.7, 3.4, 4, FARBE.gasse);
  F.rect(0.65, 0, TOR - 5.66, 0.8, 1.9, FARBE.gruen);
  F.rect(-0.6, 1.5, TOR - 5.66, 0.5, 0.8, FARBE.dunkel);
  // Aufsatz: rosige Wandfelder zwischen vier Pfeilern, in der Mitte die kleine Tür
  F.box(0, 10.14, TOR - 2.3, 11.4, 2.9, 3.6, rosa, { skip: 'b' });
  beide(s => { for (const x of [5.4, 3.18]) { pfeiler(b, s * x, 0.56, 10.14, 13.04, TOR - 0.42, 5); F.box(s * x, 13.02, TOR - 0.4, 0.98, 0.34, 0.76, alt, { skip: 'k', bottom: true }); } });
  F.box(0, 13.04, TOR - 2.3, 11.9, 0.28, 4, alt, { bottom: true });
  F.box(0, 10.14, TOR - 0.5, 1.16, 1.86, 0.14, band, { skip: 'kb' });
  F.rect(0, 10.16, TOR - 0.42, 0.84, 1.62, FARBE.tor);
  if (!lod) F.rect(0, 10.16, TOR - 0.405, 0.04, 1.62, FARBE.dunkel);
  // Die geschweifte Bekrönung mit zwei Kartuschen, ganz oben Fahne und Mast
  F.extrude([...SCHWUNG, ...SCHWUNG.map(([p, q]) => [-p, q]).reverse()], TOR - 1.7, TOR - 0.72, rosa, { caps: 'fb' });
  if (!lod) beide(s => { for (let i = 1; i + 1 < SCHWUNG.length; i++) for (const z of [TOR - 0.72]) F.rod([s * SCHWUNG[i][0], SCHWUNG[i][1], z], [s * SCHWUNG[i + 1][0], SCHWUNG[i + 1][1], z], 0.12, alt, { seg: 4 }); });
  F.frust(0, 16, TOR - 1.2, 2.72, 1.02, 3.5, 1.7, 0.62, band, { bottom: true });
  F.box(0, 16.62, TOR - 1.2, 3.66, 0.2, 1.84, alt, { bottom: true });
  F.box(0, 16.82, TOR - 1.2, 1.2, 0.5, 0.9, stein, { skip: 'b' });
  const oval = (r, q, x, y) => circle(1, lod ? 6 : 12).map(([p, o]) => [p * r + x, o * q + y]);
  beide(s => {
    F.extrude(oval(0.62, 0.78, s * 4.55, 14.18), TOR - 0.72, TOR - 0.52, stein, { caps: 'f' });
    if (lod) return;
    F.extrude(oval(0.36, 0.5, s * 4.55, 14.18), TOR - 0.52, TOR - 0.44, marmor, { caps: 'f' });
    F.extrude(oval(0.3, 0.3, s * 5.32, 13.84), TOR - 0.72, TOR - 0.6, stein, { caps: 'f', holes: [oval(0.15, 0.15, s * 5.32, 13.84)] });
    F.box(s * 4.55, 14.86, TOR - 0.62, 0.42, 0.2, 0.2, stein, { skip: 'k', bottom: true });
  });
  F.rod([0, 17.3, TOR - 1.2], [0, 22.6, TOR - 1.2], 0.07, FASSADE.weiss, { seg: 5 });
  beide(s => F.quad([-0.72 + s * 0.65, 20.7, TOR - 1.2], [-0.72 + s * 0.65 + 1.3, 20.7, TOR - 1.2], [-0.72 + s * 0.65 + 1.3, 22.4, TOR - 1.2], [-0.72 + s * 0.65, 22.4, TOR - 1.2], s > 0 ? FASSADE.weiss : FARBE.rot, { beide: true }));
}

// ==== Brücke, Graben und Mauern ============================================================================================================
/** Löwe auf seinem Sockel: Er sitzt aufrecht und hält einen Schild vor sich. */
function loewe(b, x, z) {
  const { F, lod } = b;
  const { stein, band, mauer, tief } = FARBE;
  F.box(x, 0, z, 1.1, 0.34, 1.1, stein, { skip: 'b' });
  F.box(x, 0.34, z, 0.86, 1.72, 0.86, stein, { skip: 'b' });
  F.box(x, 2.06, z, 1.12, 0.22, 1.12, band, { bottom: true });
  F.frust(x, 2.28, z - 0.04, 0.72, 0.74, 0.5, 0.46, 0.92, mauer, { skip: 'b' });
  if (lod) return void F.box(x, 3.18, z + 0.04, 0.5, 0.46, 0.5, tief, { bottom: true });
  F.ball(x, 3.34, z + 0.02, 0.36, tief, { ws: 8, hs: 6 }); // die Mähne
  F.ball(x, 3.36, z + 0.2, 0.25, mauer, { ws: 7, hs: 5 });
  F.box(x, 3.2, z + 0.42, 0.2, 0.16, 0.14, mauer, { bottom: true });
  beide(s => { F.ball(x + s * 0.24, 3.62, z + 0.06, 0.09, mauer, { ws: 5, hs: 4 }); F.box(x + s * 0.28, 2.28, z + 0.36, 0.2, 0.34, 0.3, mauer, { skip: 'b' }); });
  flach(b, [[-0.3, 0.72], [-0.3, 0.3], [0, 0], [0.3, 0.3], [0.3, 0.72]], x, 2.32, z + 0.53, band);
}
function bruecke(b) {
  const { F, lod } = b;
  const { mauer, alt, weg } = FARBE;
  F.box(0, 0, -3, 5.2, 0.24, 5.8, weg, { skip: 'b' });
  beide(s => {
    // Die Brüstung der Brücke knickt am Platz ab und läuft als Mauer am Graben entlang
    F.box(s * 2.85, 0, -2.45, 0.56, 1.14, 4.3, mauer, { skip: 'b' });
    F.box(s * 2.85, 1.14, -2.45, 0.7, 0.2, 4.44, alt, { bottom: true });
    F.box(s * 10.2, 0, -0.52, 14.2, 0.94, 0.5, mauer, { skip: 'b' });
    F.box(s * 10.24, 0.94, -0.52, 14.1, 0.16, 0.64, alt, { bottom: true });
    loewe(b, s * 2.85, -5.2);
    b.organisch(() => F.quad([s * 10 - 6.95, 0.36, -0.78], [s * 10 + 6.95, 0.36, -0.78], [s * 10 + 6.95, 0.36, MAUER + 1.3], [s * 10 - 6.95, 0.36, MAUER + 1.3], P.grass[1]), RINDE);
    F.box(s * 10, 0, MAUER + 0.72, 13.9, 0.42, 1.2, weg, { skip: 'kb' });
  });
  if (!lod) for (const x of [-15, -9, 9, 15]) F.box(x, 0.36, -3.4, 1.1, 0.42, 0.5, alt, { skip: 'b' });
}
/** Einzelne Steine der Mauer sind heller, dunkler oder vom Regen grau, oben mehr als unten. */
function flicken(b, x0, x1, y0, y1, seed) {
  const [w, h] = [1.02, 0.5];
  const farben = [mix(FARBE.mauer, STEIN.kalk, 0.45), mix(FARBE.mauer, FARBE.tief, 0.32), mix(FARBE.mauer, FARBE.alt, 0.5), mix(FARBE.mauer, FARBE.rosa, 0.6)];
  for (let k = 0; y0 + (k + 1) * h <= y1; k++) {
    const oben = (k + 1) * h / (y1 - y0);
    for (let i = 0; x0 + (i + 1.5) * w <= x1; i++) {
      const [u, v] = [zufall(seed + i, k * 3.7), zufall(seed + k, i * 5.3)];
      if (u > 0.2 + 0.16 * oben) continue;
      b.F.rect(x0 + (i + 0.5 + (k % 2) * 0.5) * w, y0 + k * h, MAUER + 0.014, w - 0.04, h - 0.04, farben[oben > 0.75 && v < 0.6 ? 2 : floor(v * 4)]);
    }
  }
}
/** Die Festungsmauer mit ihrem Abschluss, auf der Seite des Palasts das zugemauerte alte Tor. */
function festung(b) {
  const { F, lod } = b;
  const { mauer, band, alt, rosa, tief, dunkel } = FARBE;
  beide(s => {
    F.box(s * 11.92, 0, MAUER - 0.9, 11.2, 7.3, 1.8, mauer, { skip: 'b' });
    F.box(s * 11.95, 7.3, MAUER - 0.88, 11.3, 0.34, 2, band, { bottom: true });
    F.box(s * 11.84, 0, MAUER + 0.06, 11, 0.9, 0.3, alt, { skip: 'kb' });
  });
  // Am Rand schließt die Mauer den Graben auch zur Seite ab
  beide(s => { F.box(s * 17.2, 0, (MAUER - 0.77) / 2, 0.5, 0.92, -MAUER - 0.79, mauer, { skip: 'bk' }); F.box(s * 17.2, 0.92, (MAUER - 0.77) / 2, 0.62, 0.16, -MAUER - 0.79, alt, { bottom: true }); });
  if (!lod) { flicken(b, 6.6, 17.4, 1, 7.2, 3); flicken(b, -9.9, -6.6, 1, 7.2, 40); flicken(b, -17.4, -9.9, 6.45, 7.2, 71); flicken(b, -17.4, -16, 1, 6.4, 90); }
  // Das alte Tor: Sturz, zwei Rundstäbe, verzahnte Gewände, dazwischen dunkler zugemauert
  const x = -13;
  F.rect(x, 0.92, MAUER + 0.02, 4.5, 5.1, rosa);
  F.box(x, 6.02, MAUER + 0.06, 5.6, 0.3, 0.24, band, { skip: 'k', bottom: true });
  if (!lod) beide(s => {
    F.rod([x + s * 2.6, 0.9, MAUER + 0.05], [x + s * 2.6, 4.1, MAUER + 0.05], 0.12, band, { seg: 6 });
    for (let i = 0; i < 6; i++) F.box(x + s * (2.02 - (i % 2) * 0.1), 0.94 + i * 0.46, MAUER + 0.05, 0.5 + (i % 2) * 0.2, 0.4, 0.14, i % 2 ? tief : band, { skip: 'k', bottom: true });
  });
  // Palastflügel hinter der Mauer: oben ein Gesims und kleine Fenster
  const v = MAUER - 3.4;
  F.box(-12.9, 0, v - 2.1, 9.2, 10.9, 4.2, rosa, { skip: 'b' });
  F.box(-12.9, 8.3, v - 2.1, 9.36, 0.24, 4.36, band, { bottom: true });
  F.box(-12.9, 10.5, v - 2.1, 9.9, 0.3, 4.9, alt, { bottom: true });
  F.box(-12.9, 10.8, v - 2.1, 9.3, 0.9, 4.3, band, { skip: 'b' });
  F.box(-12.9, 11.7, v - 2.1, 9.5, 0.16, 4.5, alt, { bottom: true });
  for (const u of [-8.75, -11.4, -14.2, -17.05]) F.box(u, 8.54, v + 0.02, 0.56, 1.96, 0.18, band, { skip: 'ktb' });
  for (const [u, w] of [[-12.3, 0.5], [-13.25, 0.5], [-9.8, 0.5]]) F.rect(u, 9.2, v + 0.02, w, 0.62, dunkel);
  F.rect(-15.7, 9, v + 0.02, 0.92, 0.9, FARBE.tor);
  b.at(-8.3, 0, v - 2.1, PI / 2, () => { F.box(0, 8.6, 0.02, 1.7, 1.86, 0.14, band, { skip: 'k', bottom: true }); F.rect(0, 8.8, 0.1, 0.8, 1.3, dunkel); });
  F.box(-7.1, 0, v - 2.2, 2.6, 8.7, 3, mauer, { skip: 'b' });
  F.box(-7.1, 8.7, v - 2.2, 2.6, 0.24, 3.2, alt, { bottom: true });
  // Haus mit dem Wachtürmchen auf der anderen Seite
  F.box(9.05, 0, v - 1.9, 5.9, 10.6, 3.8, rosa, { skip: 'b' });
  F.box(9.05, 8.7, v - 1.9, 6.06, 0.24, 3.96, band, { bottom: true });
  F.box(9.05, 10.1, v - 1.9, 6.4, 0.3, 4.4, alt, { bottom: true });
  F.box(9.05, 10.4, v - 1.9, 6, 0.86, 3.9, band, { skip: 'b' });
  F.rect(10.6, 9.25, v + 0.02, 0.4, 0.5, dunkel);
  F.box(7.4, 11.2, v - 2.6, 0.62, 1.3, 0.62, band, { skip: 'b' });
  F.box(7.4, 12.5, v - 2.6, 0.82, 0.18, 0.82, alt, { bottom: true });
  const [tx, tz] = [11.1, v - 1];
  F.cyl(tx, 11.26, tz, 0.78, 0.74, 1.4, band, { seg: 8 });
  F.cyl(tx, 12.66, tz, 0.9, 0.9, 0.16, alt, { seg: 8, bottom: true, caps: true });
  F.lathe(tx, 12.82, tz, [[0.8, 0], [0.72, 0.28], [0.5, 0.56], [0.24, 0.72], [0.02, 0.8]], band, { seg: 8 });
  F.rect(tx, 11.9, tz + 0.76, 0.24, 0.36, dunkel);
}

export const haupttorMdina = davorFrei(quader(bauwerk(44, 18.2, 28.4, b => b.xf([0, 0, 0], [0, 0, 0], S, () => {
  prunktor(b);
  bruecke(b);
  festung(b);
})), [FARBE.mauer, FARBE.rosa]));
