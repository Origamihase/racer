// Zwei Bauten aus dem Mittelalter, die bis zum 30.12.2026 nur aus einem Tor zwischen Rundtürmen bestanden (#672): das Kreuztor in
// Ingolstadt und die Burg Dankwarderode in Braunschweig mit dem Löwen davor. Vorbilder und was vereinfacht ist: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, archWin } from './haus-bau.js';
import { bruchstein, davorFrei, klinker, teil } from './ortsbild-bau.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { cos, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const nacht = mix(P.ink, P.glassDark, 0.3); // tiefe Öffnungen ohne Glas

// ==== Kreuztor ============================================================================================================================
const ziegel = mix(BACKSTEINE.backstein[1], FASSADE.lehm, 0.35);
const zierband = mix(BACKSTEINE.backstein[2], FASSADE.lehm, 0.18);
const kalk = mix(STEIN.kalk, FASSADE.creme, 0.6);
const moenchskappe = mix(DECKE.moench, DECKE.holzschindel, 0.55); // die Kegel der Ecktürme sind braun, der hohe Helm ist rot
const patina = mix(DECKE.kupfer, FASSADE.kiesel, 0.35);

/** Achteckiger Turm aus Ringen [halbe Breite, Höhe] um (x, z). */
const achteck = (b, x, z, ringe, farbe, o) => loft(b.F, ringe.map(([r, y]) => [ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z), y]), farbe, { smooth: 2, ...o });
/** Spitzbogen aus hellem Stein: der Rahmen um eine Öffnung. */
function spitzrahmen(b, x, y, w, h, dick, vor) {
  const n = b.lod ? 6 : 10;
  b.F.extrude(arch(x, w + 2 * dick, y, h + dick * 1.3, n, true), 0, vor, kalk, { caps: 'f', holes: [arch(x, w, y + 0.01, h - 0.01, n, true)] });
}
/** Kegeldach mit seiner Spitze aus Kupfer. */
function kegel(b, x, y, z, r, h, farbe) {
  const seg = b.lod ? 8 : 16;
  b.dach(() => b.F.lathe(x, y, z, [[r + 0.16, 0], [r * 0.52, h * 0.44], [0.13, h * 0.9]], farbe, { seg, bottom: true }));
  b.F.lathe(x, y + h * 0.88, z, [[0.16, 0], [0.05, h * 0.16], [0.17, h * 0.2], [0.02, h * 0.28]], patina, { seg: b.lod ? 5 : 8 });
}
/** Eckturm vorn: unten achteckig mit Blendbögen, darüber rund mit einem kleinen Fenster. */
function eckturm(b, x, z, s) {
  const { F, lod } = b;
  achteck(b, x, z, [[2.35, 0], [2.1, 6.6], [2.05, 11.2]], ziegel, { top: false });
  const seg = lod ? 10 : 18;
  F.lathe(x, 11.1, z, [[2.24, 0], [2.42, 0.16], [2.42, 0.42], [2.02, 0.56], [2.02, 3.3], [2.22, 3.44], [2.22, 3.72], [1.9, 3.8]], ziegel, { seg, bottom: true });
  kegel(b, x, 14.86, z, 1.98, 5.9, moenchskappe);
  for (const a of [-PI / 4, 0, PI / 4]) b.at(x, 0, z, a, () => b.at(0, 0, 2.11, 0, () => {
    if (lod) { F.rect(0, 7.5, 0.02, 1.5, 1.15, kalk); return; }
    spitzrahmen(b, 0, 7.4, 0.86, 1.1, 0.24, 0.14);
    F.rect(0, 7.4, 0.02, 0.84, 0.95, zierband);
  }));
  b.at(x, 0, z, s * 0.32, () => b.at(0, 0, 1.99, 0, () => {
    F.box(0, 12.35, 0, 1.02, 1.5, 0.12, zierband, { skip: 'k', bottom: true });
    F.box(0, 12.48, 0.01, 0.62, 1.2, 0.14, nacht, { skip: 'k', bottom: true });
  }));
}
/** Kleines Türmchen an einer Ecke des hohen Turms. */
function tuermchen(b, x, y, z) {
  b.F.lathe(x, y, z, [[0.2, -1.5], [0.98, 0], [0.98, 2.5], [1.14, 2.62], [1.14, 2.9], [0.8, 2.96]], ziegel, { seg: b.lod ? 8 : 12, bottom: true });
  kegel(b, x, y + 2.92, z, 0.98, 3.1, moenchskappe);
}

export const kreuztor = davorFrei(klinker(teil(34, 13, 38, b => {
  const { F, G, lod } = b;
  const [halb, tief, durch] = [5.6, 8.2, 2.35];
  // Das Torhaus: vorn der Spitzbogen, dahinter die Durchfahrt mit ihrem engeren zweiten Bogen
  const n = lod ? 6 : 12;
  b.at(0, 0, -1.4, 0, () => {
    const tor = arch(0, 2 * durch, 0.01, 6.5, n, true);
    F.extrude([[-halb, 0], [halb, 0], [halb, 14.4], [-halb, 14.4]], -0.7, 0, ziegel, { caps: 'fb', holes: [tor] });
    spitzrahmen(b, 0, 0, 2 * durch, 6.5, 0.62, 0.2);
    F.extrude([[-durch - 0.6, 0], [durch + 0.6, 0], [durch + 0.6, 7.2], [-durch - 0.6, 7.2]], -3.4, -3, zierband, { caps: 'fb', holes: [arch(0, 3.4, 0.01, 5, n, true)] });
    F.extrude(arch(0, 3, 0.01, 4.4, n, true), -tief + 0.1, -tief + 0.24, FASSADE.creme, { caps: 'f', sides: false }); // hinten scheint die helle Gasse durch
    if (!lod) { F.box(0.2, 0, -tief + 0.3, 0.9, 2, 0.06, mix(LACK.graphit, HOLZ.eiche, 0.4)); F.box(-0.85, 2.3, -tief + 0.3, 0.6, 1, 0.06, FASSADE.anthrazit, { bottom: true }); }
    beide(s => F.quad(...[[-0.7, 0], [-tief, 0], [-tief, 7.2], [-0.7, 7.2]].map(([z, y]) => [s * (durch + 0.5), y, z]), zierband, { beide: true }));
    F.quad([-durch - 0.5, 7.15, -0.7], [durch + 0.5, 7.15, -0.7], [durch + 0.5, 7.15, -tief], [-durch - 0.5, 7.15, -tief], zierband, { beide: true });
    // Tafel, Fries aus hellem Maßwerk, Gesims, darüber die Fenster des Wehrgangs
    F.box(0, 8.15, 0.05, 2.1, 0.95, 0.12, kalk, { skip: 'k', bottom: true });
    F.box(0, 9.5, 0.04, 2 * halb - 3.4, 1.32, 0.1, kalk, { skip: 'k', bottom: true });
    if (!lod) for (let i = 0; i < 9; i++) F.extrude(arch((i - 4) * 0.84, 0.5, 9.66, 0.92, 6, true), 0.09, 0.1, mix(kalk, STEIN.grauwacke, 0.6), { caps: 'f', sides: false });
    F.box(0, 11.1, 0.08, 2 * halb - 2.6, 0.34, 0.24, zierband, { skip: 'k', bottom: true });
    for (const x of [-1.9, 1.9]) {
      F.extrude(arch(x, 1.3, 11.85, 1.7, lod ? 4 : 8), 0, 0.05, zierband, { caps: 'f' });
      F.box(x, 11.95, 0.03, 0.8, 0.95, 0.08, nacht, { skip: 'k', bottom: true });
    }
    F.box(0, 12.3, 0.05, 1, 1.05, 0.12, kalk, { skip: 'k', bottom: true });
    F.box(0, 14.05, 0.05, 2 * halb - 2.4, 0.4, 0.2, zierband, { skip: 'k', bottom: true });
  });
  beide(s => F.box(s * (halb - 0.2), 0, -1.4 - tief / 2, 0.4, 14.3, tief, ziegel, { skip: 'tf' }));
  F.box(0, 0, -1.4 - tief - 0.14, 2 * halb, 14.3, 0.3, ziegel, { skip: 't' });
  F.box(0, 14.1, -1.55 - tief / 2, 2 * halb - 0.1, 0.24, tief - 0.1, zierband);
  beide(s => eckturm(b, s * (halb - 0.1), -2.1, s));
  // Der hohe Turm: unten viereckig, an den Ecken Türmchen, dann achteckig mit Zinnen und dem steilen roten Helm
  const [tz, tb] = [-6.1, 3.7];
  F.box(0, 14.2, tz, 2 * tb, 2.4, 2 * tb - 0.8, ziegel, { skip: 'tb' });
  F.box(0, 16.6, tz, 2 * tb + 0.24, 0.3, 2 * tb - 0.56, zierband, { bottom: true });
  achteck(b, 0, tz, [[3.35, 16.8], [3.35, 23.6], [3.52, 23.7], [3.52, 24]], ziegel, { top: true, capCol: zierband });
  for (let i = 0; i < 8; i++) b.at(0, 0, tz, i * PI / 4, () => {
    beide(s => F.box(s * 0.78, 23.95, 3.32, 0.86, 0.95, 0.34, ziegel));
  });
  for (const [x, z] of [[-3.1, tz + 2.7], [3.1, tz + 2.7], [3.1, tz - 2.7]]) tuermchen(b, x, 17.4, z);
  for (const [a, y, h] of [[0, 17.9, 1.5], [0, 21, 1.8], [PI / 4, 20.6, 1.5], [-PI / 4, 20.6, 1.5], [PI / 2, 20.6, 1.7]]) b.at(0, 0, tz, a, () => b.at(0, 0, 3.36, 0, () => {
    F.extrude(arch(0, 1.02, y, h, lod ? 4 : 8), 0, 0.07, kalk, { caps: 'f' });
    G.extrude(arch(0, 0.62, y + 0.18, h - 0.4, lod ? 4 : 8), 0.075, 0.085, P.glassDark, { caps: 'f', sides: false, licht: b.brennt(a, y) });
  }));
  b.dach(() => achteck(b, 0, tz, [[2.86, 24], [1.55, 29.4], [0.2, 35.2]], DECKE.rot, { top: false }));
  F.lathe(0, 34.9, tz, [[0.3, 0], [0.08, 1.3], [0.24, 1.6], [0.03, 2.4]], patina, { seg: lod ? 5 : 8 });
  // Links und rechts schließen weiße Häuser mit roten Dächern an die Stadtmauer an
  beide(s => {
    const [w, x] = [9.4, s * 12.1];
    F.box(x, 0, -6.2, w, 8.6, 5.6, FASSADE.weiss, { skip: 'tb' });
    b.gable(x, 8.6, -6.2, w, 5.6, 3.6, s < 0 ? DECKE.braun : DECKE.rot, { giebel: FASSADE.weiss, oe: 0.35, og: 0.02 });
    b.at(x, 0, -3.4, 0, () => {
      for (const u of [-2.7, 0, 2.7]) for (const y of [2.1, 5.6]) if (s < 0 || u < 2 || y > 3) b.win(u, y, 0.95, 1.4, { frame: FASSADE.kiesel, cross: 1 });
    });
    b.at(x + s * w / 2, 0, -6.2, s * PI / 2, () => { for (const u of [-1.4, 1.4]) b.win(u, 5.6, 0.9, 1.4, { frame: FASSADE.kiesel, cross: 1 }); });
  });
}), ziegel, zierband));

// ==== Burg Dankwarderode ==================================================================================================================
const mauer = mix(STEIN.kalk, STEIN.grauwacke, 0.62);
const gewaende = mix(STEIN.kalk, FASSADE.travertin, 0.5);
const bronze = mix(DECKE.blechgruen, P.ink, 0.42);
const zinkhelm = mix(FASSADE.zink, DECKE.schieferhell, 0.3);

/** Reihe schmaler Rundbogenfenster um x = 0, dazwischen Säulchen; bogen: darüber der große Bogen, der sie zusammenfasst. */
function arkade(b, x, y, n, bogen) {
  const { F } = b;
  const w = 0.72;
  const breit = n * w + (n - 1) * 0.16;
  if (bogen) F.extrude(arch(x, breit + 0.8, y - 0.1, 2.75, b.lod ? 6 : 10), 0, 0.09, gewaende, { caps: 'f' });
  b.at(x, 0, bogen ? 0.09 : 0, 0, () => { for (let i = 0; i < n; i++) archWin(b, (i - (n - 1) / 2) * (w + 0.16), y, w, 1.5, { frame: gewaende, fw: 0.09, cross: 0 }); });
}
/** Giebelhaus quer zum Saal: Mauer bis zur Traufe, Giebel und Dach dahinter. */
function giebelhaus(b, x, w, traufe, first, vorn, tief) {
  const { F } = b;
  F.extrude([[x - w / 2, 0], [x + w / 2, 0], [x + w / 2, traufe], [x, first], [x - w / 2, traufe]], vorn - 0.5, vorn, mauer);
  beide(s => F.box(x + s * (w / 2 - 0.2), 0, vorn - tief / 2 - 0.25, 0.4, traufe - 0.09, tief - 0.5, mauer, { skip: 'tbf' }));
  b.gable(x, traufe - 0.12, vorn - 0.42 - tief / 2, w + 0.1, tief, first - traufe - 0.25, DECKE.hellrot, { axis: 'z', oe: 0.3, og: 0 });
  beide(s => { const [a, c] = [[x + s * (w / 2 + 0.12), traufe - 0.12], [x, first + 0.12]]; F.extrude([a, [a[0], a[1] + 0.32], [c[0], c[1] + 0.32], c], vorn - 0.56, vorn + 0.1, gewaende); });
}
/** Schornstein aus Stein mit seinem Kopf. */
function esse(b, x, y, z, h) {
  b.F.box(x, y, z, 1.05, h, 0.8, mauer, { skip: 'b' });
  b.F.box(x, y + h, z, 1.3, 0.26, 1.04, gewaende, { bottom: true });
  b.F.box(x, y + h + 0.26, z, 0.72, 0.8, 0.6, mauer, { skip: 'b' });
}
/** Der Löwe auf seinem Sockel, aus Bronze, er schaut nach links. */
function loewe(b, x, z) {
  const { F, lod } = b;
  for (const [y, w, h, d] of [[0, 4.6, 0.36, 3.4], [0.36, 3.9, 0.42, 2.8]]) F.box(x, y, z, w, h, d, gewaende, { skip: 'b' });
  F.frust(x, 0.78, z, 2.9, 1.9, 2.55, 1.6, 4, gewaende);
  F.box(x, 4.78, z, 3.1, 0.34, 2, gewaende, { bottom: true });
  b.organisch(() => {
    const y = 5.12;
    for (const [u, v] of [[-0.9, 0.3], [-0.75, -0.3], [0.85, 0.3], [0.95, -0.3]]) F.cyl(x + u, y, z + v, 0.13, 0.17, 1, bronze, { seg: lod ? 5 : 8 });
    F.ball(x, y + 1.24, z, 0.5, bronze, { sx: 2.5, ws: lod ? 7 : 12, hs: lod ? 5 : 8 });
    F.ball(x - 1.02, y + 1.72, z, 0.62, bronze, { sy: 1.1, ws: lod ? 7 : 12, hs: lod ? 5 : 8 }); // Mähne
    F.ball(x - 1.5, y + 1.86, z, 0.34, bronze, { sx: 1.25, ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    F.rod([x + 1.2, y + 1.4, z], [x + 1.75, y + 0.5, z], 0.08, bronze, { seg: 5, caps: true });
  });
}

export const dankwarderode = davorFrei(bruchstein(teil(44, 14, 27, b => {
  const { F, lod } = b;
  // Der lange Saal unter seinem roten Dach, rechts endet es an einem hohen Giebel mit Schornsteinen
  const [saal, traufe, tief] = [-2.4, 9.4, 10];
  F.box(0, 0, saal - tief / 2, 45.6, traufe, tief, mauer, { skip: 'tb' });
  b.gable(-5.6, traufe - 0.02, saal - tief / 2, 34.4, tief, 7.6, DECKE.hellrot, { giebel: mauer, oe: 0.5, og: 0.04 });
  b.at(11.75, 0, saal - tief / 2, PI / 2, () => F.extrude([[-tief / 2 - 0.4, traufe - 0.3], [tief / 2 + 0.4, traufe - 0.3], [tief / 2 + 0.4, traufe + 0.5], [0, traufe + 8.3], [-tief / 2 - 0.4, traufe + 0.5]], -0.3, 0.3, mauer));
  esse(b, 11.75, traufe + 7.4, saal - tief / 2, 1.9);
  b.gable(17.4, traufe - 0.02, saal - tief / 2, 10.6, tief, 4.4, DECKE.hellrot, { giebel: mauer, oe: 0.5, og: 0.04 });
  b.at(0, 0, saal, 0, () => {
    F.box(0, traufe - 0.42, 0.12, 45.4, 0.36, 0.3, gewaende, { skip: 'k', bottom: true });
    for (const x of [-20.4, -17, 3.6, 8.3, 12.2]) arkade(b, x, 6, 3);
    arkade(b, -0.6, 6.4, 2);
    for (const x of [7.6, 11.2]) arkade(b, x, 2.1, 2);
    for (const x of [-19.8, -16.6]) archWin(b, x, 1.9, 0.8, 1.7, { frame: gewaende, fw: 0.1, cross: 0 });
  });
  if (!lod) for (const x of [-3.5, 0.7]) b.at(x, traufe + 3.4, saal - 2.05, 0, () => { // Schleppgauben
    F.box(0, -0.4, 0, 1.6, 1.05, 1.1, nacht, { skip: 'kb' });
    b.dach(() => F.quad([-1.05, 0.62, 0.75], [1.05, 0.62, 0.75], [1.05, 1.5, -1], [-1.05, 1.5, -1], DECKE.hellrot, { beide: true }));
  });
  // Links das Torhaus mit dem runden Tor, dem Balkon und den beiden Dreierfenstern
  giebelhaus(b, -9.6, 9.4, 10.8, 16.6, 0, 8);
  b.at(-9.6, 0, 0, 0, () => {
    F.extrude(arch(0, 3.8, 0.01, 4.6, lod ? 6 : 12), 0, 0.12, gewaende, { caps: 'f' });
    F.extrude(arch(0, 2.7, 0.01, 3.95, lod ? 6 : 12), 0.12, 0.135, nacht, { caps: 'f', sides: false });
    F.box(0, 5.1, 0.55, 6, 0.3, 1.1, gewaende, { skip: 'k', bottom: true });
    F.box(0, 5.4, 1, 6, 0.95, 0.16, gewaende, { skip: 'b' });
    beide(s => { F.box(s * 2.92, 5.4, 0.46, 0.16, 0.95, 0.92, gewaende, { skip: 'b' }); F.box(s * 2.2, 4.3, 0.4, 0.4, 0.8, 0.8, gewaende, { skip: 'k', bottom: true }); });
    if (!lod) for (let i = 0; i < 9; i++) F.box((i - 4) * 0.62, 5.52, 1.085, 0.3, 0.6, 0.02, mauer, { skip: 'k', bottom: true });
    beide(s => arkade(b, s * 1.95, 6.5, 3, true));
    F.extrude(arch(0, 1.5, 11.3, 2.4, lod ? 5 : 8), 0, 0.09, gewaende, { caps: 'f' });
    b.at(0, 0, 0.09, 0, () => archWin(b, 0, 11.5, 0.74, 1.7, { frame: gewaende, fw: 0.09, cross: 0 }));
  });
  b.at(-14.3, 0, -1.2, -PI / 2, () => archWin(b, 0, 6.4, 0.8, 1.7, { frame: gewaende, fw: 0.1, cross: 0 }));
  // Die Treppe an der Wand: unten der dunkle Bogen, darüber steigen die kleinen Bögen schräg an
  const [x0, x1, unten, oben] = [-4.9, 1.2, 4.1, 8.3];
  const schraeg = x => oben + (unten - oben) * (x - x0) / (x1 - x0);
  F.extrude([[x0, 0], [x1, 0], [x1, unten], [x0, oben]], saal, -0.7, mauer, { caps: 'f' });
  b.dach(() => F.extrude([[x0, oben - 0.02], [x1, unten - 0.02], [x1, unten + 0.34], [x0, oben + 0.34]], saal - 0.02, -0.3, DECKE.hellrot, { caps: 'f' }));
  b.at(0, 0, -0.7, 0, () => {
    F.extrude(arch(-2.7, 3.7, 0.01, 3.2, lod ? 6 : 12), 0, 0.1, gewaende, { caps: 'f' });
    F.extrude(arch(-2.7, 3.1, 0.01, 2.85, lod ? 6 : 12), 0.1, 0.115, nacht, { caps: 'f', sides: false });
    for (let i = 0; i < 6; i++) { const x = x0 + 0.75 + i * 0.92; F.extrude(arch(x, 0.56, schraeg(x) - 1.85, 1.2, lod ? 4 : 8), 0, 0.04, nacht, { caps: 'f', sides: false }); }
  });
  // Das kleine Portalhaus davor
  giebelhaus(b, 3.4, 4.6, 4.5, 6.9, 0.2, 2.7);
  b.at(3.4, 0, 0.2, 0, () => {
    F.extrude(arch(0, 2.6, 0.01, 3.9, lod ? 6 : 12), 0, 0.12, gewaende, { caps: 'f' });
    F.extrude(arch(0, 1.7, 0.01, 3.3, lod ? 6 : 12), 0.12, 0.135, mix(HOLZ.dunkel, P.ink, 0.4), { caps: 'f', sides: false });
  });
  // Rechts der zweite Giebel, in seiner Mitte läuft ein Kamin bis über die Spitze
  giebelhaus(b, 18.2, 8.8, 8.8, 13.4, -0.6, 7);
  b.at(18.2, 0, -0.6, 0, () => {
    F.box(0, 3.9, 0.16, 1.5, 7.4, 0.5, mauer, { skip: 'k', bottom: true });
    F.box(0, 11.3, 0.1, 1.1, 2.2, 0.4, mauer, { skip: 'k' });
    beide(s => { arkade(b, s * 2.4, 5.6, 2, true); arkade(b, s * 2.3, 2, 2); });
    beide(s => F.extrude(arch(s * 1.7, 0.56, 9.3, 1.2, lod ? 4 : 8), 0, 0.04, nacht, { caps: 'f', sides: false }));
  });
  esse(b, 18.2, 12.9, -1.15, 1.7);
  b.at(22.8, 0, -4, PI / 2, () => arkade(b, 0, 5.6, 2)); // (an der Wand des Saals, sie steht 20 cm weiter vorn als die des Giebels)
  // Dahinter der achteckige Turm mit seinem hellen Zeltdach
  const [tx, tz] = [15, -9.4];
  achteck(b, tx, tz, [[2.2, 8], [2.1, 20.6], [2.36, 20.8], [2.36, 21.2]], mauer, { top: false });
  b.dach(() => achteck(b, tx, tz, [[2.6, 21.2], [0.06, 25.4]], zinkhelm, { top: false, bottom: true }));
  for (let i = 0; i < 8; i++) b.at(tx, 0, tz, i * PI / 4, () => b.at(0, 0, 2.12, 0, () => beide(s => F.extrude(arch(s * 0.4, 0.5, 17.6, 1.7, lod ? 4 : 8), 0, 0.05, nacht, { caps: 'f', sides: false }))));
  F.rod([tx, 25.3, tz], [tx, 26.4, tz], 0.06, P.steel, { seg: 5, caps: true });
  loewe(b, -17.6, -0.9);
}), mauer));
