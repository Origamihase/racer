// Sechs bekannte Bauten, die bis zum 30.12.2026 aus dem Baukasten kamen (#672): die Elisabethkirche in Marburg, das Kurhaus in
// Baden-Baden, das Rathaus in Kiel, der Mäuseturm bei Bingen, das Schloss in Thun und Goethes Wohnhaus in Weimar.
// Vorbilder und was vereinfacht ist: plan/ORTE.md. Maße und Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, vorn ist +z.
import { BACKSTEINE, DECKE, FASSADE, HOLZ, LACK, PAL as P, PUTZ, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, clock } from './haus-bau.js';
import { davorFrei, klinker, quader, teil } from './ortsbild-bau.js';
import { fachwerk } from './ortsbild-fachwerk.js';
import { berg, busch, fels, hanggrund, krone, teilung, zufall } from './ortsbild-fels.js';
import { ufer } from './ortsbild-hafenstadt.js';
import { loft, ngon } from './wahrzeichen-formen.js';

const { cos, sin, floor, PI } = Math;
const beide = fn => { fn(-1); fn(1); };
const EBEN = { caps: 'f', sides: false };
const nacht = mix(P.ink, P.glassDark, 0.35);
const schiefer = mix(DECKE.schiefer, P.ink, 0.12);
const weiss = FASSADE.weiss;
const acht = (r, x, z) => ngon(8, r / cos(PI / 8), PI / 8, 0, 0, x, z);
const eck = (w, d, x, z) => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
/** An jeder Seite eines Rechtecks w × d um (x, z) außer hinten: fn(Breite der Seite) steht auf der Wandebene und schaut nach außen. */
function ringsum(b, [x, z], [w, d], fn) {
  b.at(x, 0, z + d / 2, 0, () => fn(w));
  b.at(x + w / 2, 0, z, PI / 2, () => fn(d));
  b.at(x - w / 2, 0, z, -PI / 2, () => fn(d));
}
/** Walmdach über w × d um (x, z) von y0 bis y1, der First ist f breit. */
const walm = (b, [x, z], [w, d], [y0, y1], f, farbe) => b.dach(() => loft(b.F, [[eck(w, d, x, z), y0], [eck(f, 0.2, x, z), y1]], farbe, { bottom: true, crease: 1 }));
/** Fenster mit Spitzbogen in seinem Gewände, breite haben Stäbe. */
function spitzfenster(b, x, y, w, h, gewaende) {
  const n = b.lod ? 4 : 8;
  b.F.extrude(arch(x, w + 0.55, y - 0.2, h + 0.5, n, true), 0, 0.1, gewaende, { caps: 'f' });
  b.G.extrude(arch(x, w, y, h, n, true), 0.105, 0.115, nacht, { ...EBEN, licht: b.brennt(x, y) });
  const staebe = b.lod ? 0 : floor(w / 0.85);
  for (let i = 1; i <= staebe; i++) b.F.box(x - w / 2 + i * w / (staebe + 1), y, 0.13, 0.13, h - 0.3 - w * 0.62, 0.05, gewaende, { skip: 'kb' });
}
/** Strebepfeiler an der Wand bei u, breit und nach oben in Stufen schmaler: profil [Abstand von der Wand, Höhe] von unten nach oben. */
const strebe = (b, u, breit, profil, farbe) => b.at(u, 0, 0, PI / 2, () => b.F.extrude([[0, 0], ...profil.flatMap(([v, y]) => [[-v, y]]), [0, profil.at(-1)[1] + 0.9]].reverse(), -breit / 2, breit / 2, farbe, { caps: 'fb' }));

// ==== Elisabethkirche in Marburg =========================================================================================================
// Der Sandstein ist in Jahrhunderten dunkel geworden, graubraun mit einem Stich ins Rote
const lahnstein = mix(mix(STEIN.rotsand, STEIN.bruch, 0.66), mix(STEIN.schiefer, P.ink, 0.45), 0.6);
const lahnhell = mix(lahnstein, STEIN.sandstein, 0.16);
const balken = mix(HOLZ.schwarz, P.ink, 0.35);

function marburgTurm(b, x, z) {
  const { F, lod } = b;
  const [r0, r1, r2] = [3.55, 3.4, 3.25];
  F.box(x, 0, z, 2 * r0, 11.6, 2 * r0, lahnstein, { skip: 'tb' });
  F.box(x, 11.6, z, 2 * r1, 8, 2 * r1, lahnstein, { skip: 'tb' });
  F.box(x, 19.6, z, 2 * r2, 10, 2 * r2, lahnstein, { skip: 'tb' });
  for (const [y, r] of [[11.3, r0], [19.3, r1], [29.4, r2]]) F.box(x, y, z, 2 * r + 0.44, 0.42, 2 * r + 0.44, lahnhell, { bottom: true });
  ringsum(b, [x, z], [2 * r2, 2 * r2], w => {
    beide(s => strebe(b, s * (w / 2 - 0.42), 1, [[1.75, 0], [1.75, 8.6], [1.2, 9.8], [1.2, 16.4], [0.72, 17.5], [0.72, 25.4], [0.3, 26.6]], lahnhell));
    b.at(0, 0, 0.32, 0, () => spitzfenster(b, 0, 3.4, 0.8, 3.6, lahnhell));
    b.at(0, 0, 0.17, 0, () => spitzfenster(b, 0, 13, 1.35, 5, lahnhell));
    spitzfenster(b, 0, 20.7, 1.9, 7.6, lahnhell);
    // Über der Galerie steht auf jeder Seite ein spitzer Giebel vor dem Helm
    F.extrude([[-1.7, 29.8], [1.7, 29.8], [0, 34.4]], -0.75, -0.4, lahnhell, { caps: 'fb' });
    if (!lod) F.box(0, 29.82, -0.02, w + 0.1, 0.75, 0.2, lahnhell, { skip: 'b' });
  });
  // An den Ecken Fialen, in der Mitte der steinerne Helm
  for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const [u, v] = [x + s * (r2 - 0.3), z + t * (r2 - 0.3)];
    F.box(u, 29.8, v, 0.85, 2.6, 0.85, lahnhell, { skip: 'tb' });
    loft(F, [[eck(1, 1, u, v), 32.4], [eck(0.08, 0.08, u, v), 35.4]], lahnhell, { bottom: true });
  }
  loft(F, [[acht(2.1, x, z), 29.8], [acht(1.75, x, z), 33], [acht(0.1, x, z), 43.4]], lahnstein, {});
  if (!lod) for (const y of [35.2, 37.8, 40.2]) for (let i = 0; i < 8; i += 2) { const r = 1.75 * (43.4 - y) / 10.4 + 0.05; F.ball(x + sin(i * PI / 4 + PI / 8) * r, y, z + cos(i * PI / 4 + PI / 8) * r, 0.17, lahnhell, { ws: 4, hs: 3 }); }
  F.cyl(x, 43.1, z, 0.05, 0.05, 1.2, P.gold, { seg: 4 });
  F.ball(x, 43.5, z, 0.2, P.gold, { ws: 6, hs: 4 });
}

export const elisabethkirche = davorFrei(quader(teil(42, 17.6, 44.4, b => {
  const { F, lod } = b;
  const [cx, z] = [6.4, -5.8];
  beide(s => marburgTurm(b, cx + s * 5.7, z));
  // Zwischen den Türmen das Portal, darüber das große Fenster und die Galerie
  F.box(cx, 0, -4.2, 5, 19.4, 3, lahnstein, { skip: 'tb' });
  F.box(cx, 19.4, -4.1, 5, 0.4, 3.2, lahnhell, { bottom: true });
  b.at(cx, 0, -2.7, 0, () => {
    // Drei Bögen hintereinander, jeder etwas enger und tiefer. Bis zum 31.12.2026 waren sie gefüllt und verdeckten das Tor
    const bogen = (w, h) => arch(0, w, 0, h, lod ? 4 : 8, true);
    for (const [w, h, t] of [[4.1, 7.2, 0.72], [3.6, 6.8, 0.56], [3.1, 6.4, 0.4]]) F.extrude(bogen(w, h), 0, t, w === 3.6 ? lahnstein : lahnhell, { caps: 'f', holes: [bogen(w - 0.52, h - 0.42)] });
    F.extrude(bogen(2.6, 6), 0.045, 0.06, mix(HOLZ.ochsenblut, HOLZ.dunkel, 0.6), EBEN);
    if (!lod) F.box(0, 0, 0.09, 0.12, 5.2, 0.06, HOLZ.schwarz, { skip: 'kb' });
    spitzfenster(b, 0, 8.6, 3.3, 9.4, lahnhell);
    if (!lod) for (let i = 0; i < 6; i++) F.box(-2.1 + i * 0.84, 19.8, -0.1, 0.4, 0.9, 0.2, lahnhell, { skip: 'b' });
    F.box(0, lod ? 19.8 : 20.7, -0.1, 4.8, lod ? 1.1 : 0.2, 0.24, lahnhell, { bottom: true });
  });
  // Dahinter das Langhaus, Hallenkirche unter einem steilen Dach aus Schiefer: zwei Reihen Fenster übereinander
  const [nz, nd, nw, nh] = [-13.3, 8, 15.4, 17];
  F.box(cx, 0, nz, nw, nh, nd, lahnstein, { skip: 'tb' });
  b.gable(cx, nh, nz, nw, nd, 9.4, schiefer, { axis: 'z', giebel: lahnstein, oe: 0.4, og: 0.1 });
  beide(s => b.at(cx + s * nw / 2, 0, nz, s * PI / 2, () => {
    for (const u of [-1.9, 1.9]) for (const y of [2.2, 9.4]) spitzfenster(b, u, y, 1.5, 5.4, lahnhell);
    for (const u of [-3.7, 0, 3.7]) strebe(b, u, 0.8, [[1.5, 0], [1.5, 7.4], [1, 8.4], [1, 13], [0.4, 14.2]], lahnhell);
  }));
  F.box(cx, nh + 8.6, nz - 1.4, 1.3, 2.4, 1.3, schiefer, { skip: 'tb' });
  b.dach(() => loft(F, [[acht(0.95, cx, nz - 1.4), nh + 11], [acht(0.05, cx, nz - 1.4), nh + 17]], schiefer, { bottom: true }));
  // Links das weiße Haus mit seinem schwarzen Fachwerk und der roten Markise
  const [hx, hw, hd, hz] = [-14.4, 10.4, 10, -7.2];
  F.box(hx, 0, hz, hw, 10.6, hd, weiss, { skip: 'tb' });
  b.gable(hx, 10.6, hz, hw, hd, 5.6, schiefer, { axis: 'x', giebel: weiss, oe: 0.4, og: 0.2 });
  const fw = fachwerk(balken, weiss);
  ringsum(b, [hx, hz], [hw, hd], w => { for (const y of [3.8, 7.2]) fw.wand(b, w, y, 3.3, w === hw ? [4, 1, 1, 1, 1, 3] : [4, 1, 1, 1, 3]); });
  b.at(hx, 0, hz + hd / 2, 0, () => {
    for (let i = 0; i < 4; i++) b.win(-3.6 + i * 2.4, 0.7, 1.7, 2.3, { frame: balken, cross: 1, sill: false });
    b.at(0, 3.5, 0.05, 0, () => F.quad([-4.8, -0.75, 1.7], [4.8, -0.75, 1.7], [4.8, 0, 0], [-4.8, 0, 0], LACK.weinrot, { beide: true }));
  });
}), lahnstein, lahnhell));

// ==== Kurhaus in Baden-Baden =============================================================================================================
const kurdach = mix(DECKE.pech, DECKE.braun, 0.35);
const kurholz = mix(HOLZ.laerche, HOLZ.dunkel, 0.4);
const fries = mix(mix(LACK.ocker, STEIN.gelbsand, 0.55), weiss, 0.12);

/** Kandelaber mit drei Kugeln. */
function kandelaber(b, x, z) {
  const { F, lod } = b;
  F.cyl(x, 0, z, 0.3, 0.22, 0.7, P.ink, { seg: lod ? 5 : 8 });
  F.cyl(x, 0.7, z, 0.09, 0.07, 3.45, P.ink, { seg: 5 });
  F.rod([x - 0.62, 3.7, z], [x + 0.62, 3.7, z], 0.05, P.ink, { seg: 4 });
  for (const [u, y] of [[-0.6, 4], [0, 4.35], [0.6, 4]]) F.ball(x + u, y, z, 0.24, FASSADE.licht, { ws: lod ? 5 : 8, hs: lod ? 3 : 6 });
}

export const kurhausBaden = davorFrei(teil(46, 13.6, 15, b => {
  const { F, G, lod } = b;
  // Sockel und Stufen
  F.box(0, 0, -7.6, 45.4, 0.92, 10.4, STEIN.hellsand, { skip: 'b' });
  for (const [z, y] of [[-0.55, 0.3], [-1, 0.6], [-1.5, 0.92]]) F.box(0, 0, (z - 2.5) / 2, 27.4, y, z + 2.5, STEIN.hellsand, { skip: 'bk' });
  // Die Mitte: weiße, fast geschlossene Wand. Oben sitzt in jedem Feld ein kleines Fenster, unten unter jedem zweiten eine Bogentür,
  // dazwischen stehen Pilaster. Davor acht korinthische Säulen. Bis zum 31.12.2026 waren hier sieben hohe Fenster
  const [w, y0, y1] = [26, 0.92, 9];
  F.box(0, y0, -8.2, w, y1 - y0, 8.2, weiss, { skip: 'tb' });
  b.at(0, 0, -4.1, 0, () => {
    for (let i = 0; i < 8; i++) F.box((i - 3.5) * 3.55, y0, 0.06, 0.95, y1 - y0, 0.16, weiss, { skip: 'ktb' });
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 3.55;
      b.win(x, 7.1, 0.95, 1.25, { frame: kurholz, cross: 1, sill: false });
      if (i % 2 === 0) continue;
      F.extrude(arch(x, 1.95, y0, 3.55, lod ? 5 : 10), 0, 0.08, FASSADE.creme, { caps: 'f' });
      F.extrude(arch(x, 1.5, y0, 3.3, lod ? 5 : 10), 0.095, 0.11, kurholz, EBEN);
      b.G.extrude(arch(x, 1.1, y0 + 1.7, 1.4, lod ? 5 : 10), 0.125, 0.135, nacht, { ...EBEN, licht: b.brennt(x, 2) });
    }
  });
  for (let i = 0; i < 8; i++) {
    const [x, z] = [(i - 3.5) * 3.55, -2.2];
    F.box(x, y0, z, 1.3, 0.34, 1.3, weiss, { skip: 'b' });
    F.cyl(x, y0 + 0.34, z, 0.52, 0.42, 6.4, weiss, { seg: lod ? 8 : 14, top: false });
    F.lathe(x, y0 + 6.7, z, [[0.44, 0], [0.56, 0.12], [0.46, 0.2], [0.52, 0.55], [0.76, 1.02]], weiss, { seg: lod ? 6 : 10 });
    if (!lod) for (let k = 0; k < 8; k++) F.ball(x + sin(k * PI / 4) * 0.56, y0 + 7.25, z + cos(k * PI / 4) * 0.56, 0.16, weiss, { ws: 4, hs: 3 });
    F.box(x, y0 + 7.72, z, 1.34, 0.2, 1.34, weiss, { bottom: true });
  }
  // Gebälk: Balken, der goldgelbe Fries mit seinen Greifen, das Gesims
  const gebaelk = (h, dick, ueber, farbe) => F.box(0, h, -7, w + ueber, dick, 11 + ueber, farbe, { bottom: true });
  gebaelk(y0 + 7.92, 0.72, 0, weiss);
  gebaelk(y0 + 8.64, 1.15, -0.2, fries);
  ringsum(b, [0, -7], [w - 0.2, 10.8], breit => {
    const n = lod ? 0 : floor(breit / 1.85);
    for (let i = 0; i < n; i++) { // zwei Greife schauen sich an, dazwischen ein Gefäß
      const x = (i - (n - 1) / 2) * 1.85;
      F.box(x, y0 + 8.8, 0.03, 0.26, 0.72, 0.07, FASSADE.creme, { skip: 'k', bottom: true });
      beide(s => {
        const greif = [[0.24, 8.8], [0.76, 8.8], [0.66, 9.18], [0.3, 9.5]].map(([u, v]) => [x + s * u, y0 + v]);
        F.extrude(s > 0 ? greif : greif.reverse(), 0, 0.07, FASSADE.creme, { caps: 'f' });
      });
    }
  });
  gebaelk(y0 + 9.79, 0.42, 0.9, weiss);
  walm(b, [0, -7], [w + 1, 12], [y0 + 10.21, 15], 14, kurdach);
  // Die niedrigen Flügel mit ihren braunen Türen
  beide(s => {
    const [fx, fw, fz, fd, h] = [s * 18.1, 9.4, -8, 8.4, 6.9];
    F.box(fx, y0, fz, fw, h - y0, fd, weiss, { skip: 'tb' });
    F.box(fx, h, fz, fw + 0.6, 0.45, fd + 0.6, FASSADE.creme, { bottom: true });
    walm(b, [fx, fz], [fw + 0.5, fd + 0.5], [h + 0.45, h + 2.6], 3.4, kurdach);
    b.at(fx, 0, fz + fd / 2, 0, () => {
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 2.95;
        F.box(x, y0, 0.05, 1.95, 4.4, 0.14, FASSADE.creme, { skip: 'kb' });
        G.box(x, y0 + 0.05, 0.13, 1.5, 3.9, 0.05, kurholz, { skip: 'k' });
        if (!lod) for (const [u, t] of [[-0.36, 0.5], [0.36, 0.5], [-0.36, 2.1], [0.36, 2.1]]) G.rect(x + u, y0 + t, 0.165, 0.5, 1.4, nacht, { licht: b.brennt(x + u, t) });
      }
      for (const u of [-4.35, -1.48, 1.48, 4.35]) F.box(u, y0, 0.06, 0.62, h - y0, 0.16, FASSADE.creme, { skip: 'ktb' });
    });
    b.at(fx + s * fw / 2, 0, fz, s * PI / 2, () => { for (const u of [-2.6, 0, 2.6]) b.win(u, y0 + 1.2, 1.3, 3, { frame: kurholz, cross: 2 }); });
  });
  for (const x of [-19, -7.2, 7.2, 19]) kandelaber(b, x, 0.7);
}));

// ==== Rathaus in Kiel ====================================================================================================================
const foerdeziegel = mix(BACKSTEINE.backstein[3], BACKSTEINE.klinker[0], 0.4);
const foerdesand = mix(STEIN.sandstein, FASSADE.travertin, 0.6);
const foerdedach = mix(DECKE.schiefer, DECKE.braun, 0.22);

export const rathausKiel = davorFrei(klinker(teil(46, 17.6, 44.6, b => {
  const { F, lod } = b;
  const fenster = (u, y, w, h) => { F.box(u, y - 0.14, 0.03, w + 0.4, h + 0.3, 0.08, foerdesand, { skip: 'k', bottom: true }); b.at(0, 0, 0.07, 0, () => b.win(u, y, w, h, { frame: weiss, cross: 2, sill: false })); };
  // Links und rechts die Flügel aus Backstein mit Bändern aus Sandstein
  for (const [x, w, n] of [[-19.1, 7.8, 4], [13.6, 18.4, 9]]) {
    const [z, d, h] = [-7.2, 9.4, 10.4];
    F.box(x, 0, z, w, h, d, foerdeziegel, { skip: 'tb' });
    F.box(x, 0, z, w + 0.24, 0.9, d + 0.24, foerdesand, { skip: 'b' });
    for (const y of [3.5, 6.9]) F.box(x, y, z, w + 0.2, 0.26, d + 0.2, foerdesand, { bottom: true });
    F.box(x, h, z, w + 0.7, 0.4, d + 0.7, foerdesand, { bottom: true });
    walm(b, [x, z], [w + 0.6, d + 0.6], [h + 0.4, 14.2], w - 5, foerdedach);
    ringsum(b, [x, z], [w, d], breit => {
      const k = breit === w ? n : 4;
      for (let i = 0; i < k; i++) { const u = (i - (k - 1) / 2) * (breit - 0.7) / k; if (breit !== w || x < 0 || Math.abs(u - 0.6) > 3.6) for (const [y, t] of [[1.3, 1.8], [4.2, 2.1], [7.5, 2]]) fenster(u, y, 1, t); }
    });
  }
  // Im rechten Flügel der Vorbau aus Sandstein mit Säulen und Balkon
  F.box(14.2, 0, -1.95, 7.2, 8.2, 1.3, foerdesand, { skip: 'tbk' });
  F.box(14.2, 8.2, -1.8, 7.6, 0.4, 1.8, foerdesand, { bottom: true });
  b.at(14.2, 0, -1.3, 0, () => {
    for (let i = 0; i < 3; i++) for (const [y, t] of [[0.9, 2.3], [4.4, 3]]) b.win((i - 1) * 2.1, y, 1.3, t, { frame: weiss, cross: 2, sill: false });
    for (let i = 0; i < 4; i++) F.cyl((i - 1.5) * 2.1, 3.9, 0.12, 0.22, 0.19, 4.1, foerdesand, { seg: lod ? 5 : 9, top: false });
    F.box(0, 3.55, 0.2, 7.3, 0.3, 0.6, foerdesand, { bottom: true });
  });
  // Der Hauptbau aus Sandstein: neun Achsen, dazwischen Pilaster, darüber das hohe Walmdach
  const [mx, mz, mw, md, mh] = [-5.4, -7.1, 19.6, 11, 13];
  F.box(mx, 0, mz, mw, mh, md, foerdesand, { skip: 'tb' });
  F.box(mx, 0, mz, mw + 0.3, 0.8, md + 0.3, STEIN.granit, { skip: 'b' });
  for (const [y, t, k] of [[3.6, 0.35, 0.36], [11, 0.3, 0.3], [mh, 0.5, 1]]) F.box(mx, y, mz, mw + k, t, md + k, mix(foerdesand, weiss, 0.25), { bottom: true });
  walm(b, [mx, mz], [mw + 0.9, md + 0.9], [mh + 0.5, 19.2], 11.4, foerdedach);
  ringsum(b, [mx, mz], [mw, md], breit => {
    const k = breit === mw ? 9 : 5;
    const s = (breit - 0.6) / k;
    for (let i = 0; i < k; i++) for (const [y, t] of [[1.2, 1.9], [4.5, 3], [8.4, 2.1], [11.5, 1]]) b.win((i - (k - 1) / 2) * s, y, 1.15, t, { frame: weiss, cross: t > 1.5 ? 2 : 1, sill: false });
    for (let i = 0; i <= k; i++) F.box((i - k / 2) * s, 3.95, 0.08, 0.42, 7.05, 0.2, mix(foerdesand, weiss, 0.25), { skip: 'ktb' });
  });
  // Der Turm dahinter: glatter Schaft aus Backstein mit Lisenen, die Uhr, die offene Laube und der steile Helm
  const [tx, tz, r] = [8.4, -13.6, 3.3];
  F.box(tx, 0, tz, 2 * r, 26.6, 2 * r, foerdeziegel, { skip: 'tb' });
  F.box(tx, 26.5, tz, 2 * r + 0.9, 0.7, 2 * r + 0.9, foerdesand, { bottom: true });
  ringsum(b, [tx, tz], [2 * r, 2 * r], w => {
    for (const u of [-1, -0.36, 0.36, 1]) F.box(u * (w / 2 - 0.4), 11, 0.1, 0.8, u * u === 1 ? 15.5 : 9.4, 0.24, foerdeziegel, { skip: 'kb' });
    if (!lod) for (const u of [-0.68, 0, 0.68]) for (let y = 11.6; y < 19; y += 2.8) F.box(u * (w / 2 - 0.4), y, 0.03, 0.42, 1.3, 0.06, nacht, { skip: 'k', bottom: true });
    F.box(0, 21.3, 0.06, 4.1, 4.1, 0.16, foerdesand, { skip: 'k', bottom: true });
    b.at(0, 0, 0.14, 0, () => clock(b, 0, 23.35, 1.75));
  });
  // Die Laube ist hoch und schmaler als der Schaft: starke Ecken, dazwischen je Seite drei schlanke Öffnungen
  const [r1, y1, y2] = [2.75, 27.2, 33.6];
  F.box(tx, y1, tz, 2 * r1 - 1.1, y2 - y1, 2 * r1 - 1.1, nacht, { skip: 'tb' });
  for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) F.box(tx + s * (r1 - 0.45), y1, tz + t * (r1 - 0.45), 0.9, y2 - y1, 0.9, foerdeziegel, { skip: 'tb' });
  ringsum(b, [tx, tz], [2 * r1, 2 * r1], () => { for (const u of [-0.62, 0.62]) F.box(u, y1, -0.32, 0.42, y2 - y1, 0.44, foerdeziegel, { skip: 'tbk' }); });
  F.box(tx, y2, tz, 2 * r1 + 0.7, 0.5, 2 * r1 + 0.7, foerdesand, { bottom: true });
  F.box(tx, y2 + 0.5, tz, 4.3, 1.5, 4.3, foerdeziegel, { skip: 'tb' });
  if (!lod) ringsum(b, [tx, tz], [4.3, 4.3], () => { for (const u of [-1.2, 0, 1.2]) F.box(u, y2 + 0.8, 0.03, 0.55, 0.9, 0.06, nacht, { skip: 'k', bottom: true }); });
  b.dach(() => loft(F, [[eck(4.7, 4.7, tx, tz), y2 + 2], [eck(3.9, 3.9, tx, tz), y2 + 2.9], [eck(0.12, 0.12, tx, tz), 43.6]], foerdedach, { bottom: true, crease: 1 }));
  F.cyl(tx, 43.4, tz, 0.05, 0.04, 1.2, P.gold, { seg: 4 });
}), foerdeziegel));

// ==== Mäuseturm bei Bingen ===============================================================================================================
const turmputz = mix(FASSADE.creme, FASSADE.weiss, 0.4);
const turmstein = mix(STEIN.gelbsand, LACK.ocker, 0.35);

export const maeuseturm = davorFrei(teil(36, 17.4, 24.6, b => {
  const { F, lod } = b;
  ufer(b, 35, -16.6, { mauer: STEIN.grauwacke, kante: STEIN.granit, wasser: mix(mix(LACK.see, LACK.oliv, 0.45), FASSADE.stahl, 0.25) });
  // Die Insel: ein flacher Rücken aus Kies, oben Gras und Büsche
  const n = lod ? 10 : 18;
  const oval = k => Array.from({ length: n }, (_, i) => [1 + cos(i * 2 * PI / n) * 13.4 * k, -8.6 + sin(i * 2 * PI / n) * 5.6 * k]);
  loft(F, [[oval(1), 0.1], [oval(0.93), 0.52], [oval(0.8), 0.8]], mix(STEIN.kalk, STEIN.feldstein, 0.55), { smooth: 0.8 });
  b.dach(() => loft(F, [[oval(0.78), 0.76], [oval(0.7), 0.98]], fels.moos, { smooth: 0.8 }));
  for (let i = 0; i < 11; i++) { const g = 0.7 + zufall(i, 4) * 0.8; busch(b, i < 6 ? 5.4 + i * 1.05 : -3 - (i - 6) * 1.2, 0.95 + g * 0.4, -9.6 - zufall(i, 2) * 1.6 + (i % 2) * 1.8, g); }
  // Der Turm: viereckig, oben die Wehrplatte auf Kragsteinen
  const [x, z, r, h] = [0.8, -8.2, 3, 16.4];
  F.box(x, 0.8, z, 2 * r, h - 0.8, 2 * r, turmputz, { skip: 'tb' });
  F.box(x, h, z, 2 * r + 0.9, 1.5, 2 * r + 0.9, turmputz, { bottom: true });
  F.box(x, h + 0.05, z, 2 * r + 1.02, 0.18, 2 * r + 1.02, turmstein, { bottom: true });
  const zinnen = (w, dick, y, hoch, m) => { for (let i = 0; i < m; i++) F.box((i / (m - 1) - 0.5) * (w - 0.8), y, -dick / 2, 0.8, hoch, dick, turmputz, { skip: 'b' }); };
  for (let i = 0; i < 4; i++) b.at(x, 0, z, i * PI / 2, () => b.at(0, 0, r + 0.45, 0, () => {
    zinnen(2 * r + 0.88 - (i % 2) * 0.02, 0.5, h + 1.45, 1.05, 4);
    if (i !== 2) for (let k = 0; k < (lod ? 5 : 9); k++) F.box((k / (lod ? 4 : 8) - 0.5) * 5.7, h - 0.75, -0.24, 0.3, 0.78, 0.44, turmstein, { bottom: true, skip: 't' });
  }));
  const schlitz = (u, y, w, hoch) => { F.box(u, y - 0.18, 0.03, w + 0.44, hoch + 0.4, 0.08, turmstein, { skip: 'k', bottom: true }); F.box(u, y, 0.075, w, hoch, 0.03, nacht, { skip: 'k', bottom: true }); };
  ringsum(b, [x, z], [2 * r, 2 * r], () => { schlitz(0.7, 5.2, 0.8, 1.25); schlitz(-1.3, 13, 0.45, 1); });
  b.at(x, 0, z + r, 0, () => {
    // Der hölzerne Erker unter seinem dunklen Dach
    F.box(0.75, 9.5, 0.6, 1.8, 1, 1.2, turmstein, { bottom: true, skip: 'k' });
    F.box(0.75, 10.5, 0.55, 1.7, 1.5, 1.1, HOLZ.eiche, { skip: 'k' });
    beide(s => F.box(0.75 + s * 0.4, 10.75, 1.11, 0.55, 1, 0.04, nacht, { skip: 'k', bottom: true }));
    b.dach(() => loft(F, [[eck(2.1, 1.5, 0.75, 0.6), 12], [eck(0.5, 0.2, 0.75, 0.15), 13.1]], schiefer, { bottom: true }));
    beide(s => F.box(0.75 + s * 0.6, 8.7, 0.35, 0.28, 0.8, 0.6, turmstein, { bottom: true, skip: 'k' }));
  });
  // Links daran der schlanke Treppenturm, er ist höher und hat eigene Zinnen
  const [tx, tz, tr, th] = [x - r - 0.55, z - 0.6, 1.3, 21.6];
  loft(F, [[acht(tr, tx, tz), 0.7], [acht(tr, tx, tz), th]], turmputz, {});
  loft(F, [[acht(tr, tx, tz), th], [acht(tr + 0.34, tx, tz), th + 0.7], [acht(tr + 0.34, tx, tz), th + 1.7]], turmputz, { bottom: true });
  loft(F, [[acht(tr + 0.38, tx, tz), th + 0.72], [acht(tr + 0.38, tx, tz), th + 0.9]], turmstein, { bottom: true });
  for (let i = 0; i < 8; i++) b.at(tx, 0, tz, i * PI / 4, () => F.box(0, th + 1.65, tr + 0.14, 0.72, 0.95, 0.36, turmputz, { skip: 'b' }));
  // Über der Wehrplatte ist er ringsum mit schlanken Bögen in gelbem Stein geschmückt
  for (const y of [15.1, 18.1]) loft(F, [[acht(tr + 0.12, tx, tz), y], [acht(tr + 0.12, tx, tz), y + 0.24]], turmstein, { bottom: true });
  for (let i = 0; i < 8; i++) b.at(tx, 0, tz, i * PI / 4, () => b.at(0, 0, tr, 0, () => {
    F.extrude(arch(0, 0.78, 18.5, 2.75, lod ? 3 : 7, true), 0, 0.07, turmstein, { caps: 'f' });
    F.extrude(arch(0, 0.42, 18.7, 2.35, lod ? 3 : 7, true), 0.08, 0.09, i % 2 ? turmputz : nacht, EBEN);
  }));
  for (const y of [5, 9, 12.8]) b.at(tx, 0, tz, 0, () => b.at(0, 0, tr, 0, () => schlitz(0, y, 0.26, 0.95)));
  // Am Fuß bricht ein grauer Keil im Winter das Eis
  F.extrude([[tx - 2.6, 0.7], [tx + 1.2, 0.7], [tx + 1.2, 4.2], [tx - 1.1, 4.2]], tz - 1.5, tz + 1.62, STEIN.schiefer, { caps: 'fb' });
  F.cyl(x + 1.4, h + 1.4, z, 0.07, 0.05, 6.2, P.steel, { seg: 5 });
  F.box(x + 2.45, h + 6, z, 2, 1.3, 0.05, weiss, { bottom: true });
}));

// ==== Schloss in Thun ====================================================================================================================
const thunrot = mix(DECKE.rot, DECKE.braun, 0.3);
const thunweiss = mix(FASSADE.creme, weiss, 0.45);
const taubenblau = mix(LACK.taube, STEIN.granit, 0.3);

/** Klappläden links und rechts vom Fenster. */
function ladenfenster(b, x, y, w, h, laden) {
  b.win(x, y, w, h, { frame: weiss, cross: 2, sill: false });
  beide(s => b.F.box(x + s * (w / 2 + 0.3), y - 0.04, 0.05, 0.5, h + 0.08, 0.07, laden, { skip: 'k', bottom: true }));
}

export const schlossThun = Object.assign(davorFrei(teil(44, 17.6, 37.6, b => {
  const { F, lod } = b;
  const h = 12;
  const hoehe = berg(b, {
    w: 43, tief: 16.4, vorn: -1.4, h, rauh: lod ? 0.4 : 0.8,
    kamm: [[-1, 0], [-0.8, 0.34], [-0.52, 0.8], [-0.36, 1], [0.62, 1], [0.8, 0.7], [1, 0]],
    hang: [[0, 0], [0.12, 0.14], [0.36, 0.72], [0.46, 0.97], [0.52, 1], [0.9, 1], [1, 0]],
    us: teilung(lod ? 9 : 17, -1), vs: lod ? [0, 0.2, 0.46, 0.9, 1] : [0, 0.1, 0.22, 0.34, 0.46, 0.66, 0.9, 1],
    farbe: (steil, y, i, j) => hanggrund(b, [P.grass[1], P.grass[2], fels.moos][floor(zufall(i, j) * 2.99)]),
  });
  // Der große Wohnturm: weiß, unter der Traufe kleine Fenster, an jeder Ecke ein runder Turm mit spitzem Dach
  const [x, z, w, d, y0, y1] = [-1.6, -12, 11.6, 7.4, h - 1.4, 25.4];
  F.box(x, y0, z, w, y1 - y0, d, thunweiss, { skip: 'tb' });
  walm(b, [x, z], [w + 0.7, d + 0.7], [y1, 36.2], 4.4, thunrot);
  beide(s => F.cyl(x + s * 2.2, 36, z, 0.05, 0.03, 1.4, P.gold, { seg: 4 }));
  for (const [s, t] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
    const [u, v] = [x + s * w / 2, z + t * d / 2];
    F.cyl(u, y0, v, 1.65, 1.6, 27.6 - y0, thunweiss, { seg: lod ? 10 : 16, top: false });
    b.dach(() => F.cyl(u, 27.6, v, 2, 0.05, 6.4, thunrot, { seg: lod ? 10 : 16, bottom: true }));
    F.cyl(u, 33.9, v, 0.05, 0.03, 1.4, P.gold, { seg: 4 });
    for (const y of [24.8, 19.6]) b.at(u, 0, v, t < 0 ? s * PI / 2 : s * 0.5, () => F.box(0, y, 1.6, 0.4, 0.9, 0.12, nacht, { bottom: true }));
  }
  ringsum(b, [x, z], [w, d], breit => {
    const n = breit === w ? 6 : 3;
    for (let i = 0; i < n; i++) F.box((i - (n - 1) / 2) * 1.3, y1 - 1.9, 0.02, 0.6, 0.95, 0.08, nacht, { skip: 'k', bottom: true });
    for (const u of [-1.7, 1.7]) F.box(u, y1 - 5.6, 0.02, 0.75, 1.6, 0.08, nacht, { skip: 'k', bottom: true });
  });
  // Rechts unterhalb der lange Bau der Schlossherren
  F.box(11.6, h - 2, -12.2, 13, 6.4, 5.6, thunweiss, { skip: 'tb' });
  walm(b, [11.6, -12.2], [13.8, 6.4], [h + 4.4, h + 8.2], 8.6, thunrot);
  b.at(11.6, 0, -9.4, 0, () => { for (let i = 0; i < 7; i++) b.win(-5.1 + i * 1.7, h + 1.9, 0.8, 1.3, { frame: weiss, cross: 1, sill: false }); });
  b.at(18.1, 0, -12.2, PI / 2, () => { for (const u of [-1.4, 1.4]) b.win(u, h + 1.9, 0.8, 1.3, { frame: weiss, cross: 1, sill: false }); });
  // Bäume am Hang
  const n = lod ? 26 : 70;
  for (let i = 0; i < n; i++) {
    const u = (((floor(i / 5) + 0.5 * (i % 2) + 0.4 * zufall(i, 1)) / (n / 5)) - 0.5) * 39;
    const v = -3 - 6 * (i % 5 + 0.6 * zufall(i, 9)) / 4.6;
    if (v > -8 && (u < -5 || u > 8.4)) continue;
    const g = 1.1 + 0.9 * zufall(i, 6);
    krone(b, u, hoehe(u, v) + g * 0.35, v, g);
  }
  // Unten am Rathausplatz: links das Zunfthaus zu Metzgern unter seinem runden Berner Giebel, rechts ein Haus mit grauen Läden
  const [gx, gw, gh, gz] = [-12.6, 13, 9.4, -4.2];
  F.box(gx, 0, gz, gw, gh, 6.8, weiss, { skip: 'tb' });
  b.gable(gx, gh, gz, gw, 6.8, 5.2, thunrot, { axis: 'z', giebel: weiss, oe: 0.9, og: 1.3 });
  b.at(gx, 0, gz + 3.4, 0, () => {
    for (let i = 0; i < 6; i++) for (const y of [3.7, 6.6]) ladenfenster(b, -5 + i * 2, y, 0.8, 1.6, LACK.weinrot);
    for (const u of [-1.9, 0, 1.9]) ladenfenster(b, u, gh + 0.5, 0.75, 1.3, LACK.weinrot);
    for (let i = 0; i < 4; i++) { F.extrude(arch(-4.6 + i * 3.06, 2, 0, 2.9, lod ? 4 : 8), 0, 0.06, STEIN.sandstein, { caps: 'f' }); F.extrude(arch(-4.6 + i * 3.06, 1.5, 0, 2.6, lod ? 4 : 8), 0.065, 0.075, nacht, EBEN); }
  });
  b.at(gx + gw / 2, 0, gz, PI / 2, () => { for (const u of [-1.7, 1.7]) for (const y of [3.7, 6.6]) ladenfenster(b, u, y, 0.8, 1.6, LACK.weinrot); });
  const [rx, rw, rh] = [15.6, 11.4, 8.8];
  F.box(rx, 0, gz - 0.2, rw, rh, 6.4, mix(PUTZ.frankreich[4], weiss, 0.4), { skip: 'tb' });
  walm(b, [rx, gz - 0.2], [rw + 1.4, 7.8], [rh, rh + 4], 5.6, thunrot);
  b.at(rx, 0, gz + 3, 0, () => {
    for (let i = 0; i < 5; i++) for (const y of [3.6, 6.4]) ladenfenster(b, -4.2 + i * 2.1, y, 0.85, 1.6, taubenblau);
    for (let i = 0; i < 3; i++) { F.extrude(arch(-3.2 + i * 3.2, 2, 0, 2.8, lod ? 4 : 8), 0, 0.06, STEIN.granit, { caps: 'f' }); F.extrude(arch(-3.2 + i * 3.2, 1.5, 0, 2.5, lod ? 4 : 8), 0.065, 0.075, nacht, EBEN); }
  });
  b.at(rx + rw / 2, 0, gz - 0.2, PI / 2, () => { for (const u of [-1.6, 1.6]) for (const y of [0.9, 3.6, 6.4]) ladenfenster(b, u, y, 0.85, 1.6, taubenblau); });
})), { laub: true });

// ==== Goethes Wohnhaus in Weimar =========================================================================================================
const goethegelb = mix(PUTZ.land[1], STEIN.hellsand, 0.45);
const goethestein = mix(STEIN.rotsand, FASSADE.rosenstein, 0.55);

export const goethehaus = davorFrei(teil(46, 13, 15.4, b => {
  const { F, lod } = b;
  // Vierzehn Fenster breit, vier Lisenen aus Quadern teilen die Front: links ein Tor, in der Mitte die Haustür, rechts noch ein Tor
  const [x, w, z, d, h, s] = [-6.4, 32.8, -6, 9.6, 8.4, 2.3];
  F.box(x, 0, z, w, h, d, goethegelb, { skip: 'tb' });
  F.box(x, 0, z, w + 0.2, 0.55, d + 0.2, goethestein, { skip: 'b' });
  F.box(x, 4.15, z, w + 0.16, 0.2, d + 0.16, goethegelb, { bottom: true });
  F.box(x, h, z, w + 0.8, 0.36, d + 0.8, mix(goethegelb, weiss, 0.5), { bottom: true });
  const achse = i => (i - 6.5) * s;
  const fenster = (u, y, hoch) => { F.box(u, y - 0.2, 0.04, 1.5, hoch + 0.4, 0.12, goethestein, { skip: 'k', bottom: true }); b.at(0, 0, 0.1, 0, () => b.win(u, y, 1.02, hoch, { frame: weiss, cross: 2, sill: false })); };
  b.at(x, 0, z + d / 2, 0, () => {
    for (let i = 0; i < 14; i++) {
      fenster(achse(i), 5.2, 2.1);
      if (i !== 0 && i !== 6 && i !== 12) fenster(achse(i), 1.5, 1.95);
    }
    // Das Tor links und das Tor rechts, beide mit flachem Bogen
    for (const i of [0, 12]) { F.extrude(arch(achse(i), 2.05, 0, 3.6, lod ? 4 : 8), 0, 0.11, goethestein, { caps: 'f' }); F.extrude(arch(achse(i), 1.55, 0, 3.3, lod ? 4 : 8), 0.115, 0.125, HOLZ.dunkel, EBEN); }
    // Die Haustür: zwei Stufen, Pfosten und ein flacher Giebel darüber
    const u = achse(6);
    F.box(u, 0, 0.45, 2.7, 0.3, 0.8, STEIN.granit, { skip: 'bk' });
    F.box(u, 0.3, 0.1, 2.1, 3.1, 0.24, goethestein, { skip: 'kb' });
    F.box(u, 0.3, 0.23, 1.25, 2.5, 0.04, HOLZ.dunkel, { skip: 'kb' });
    F.box(u, 3.4, 0.16, 2.6, 0.24, 0.5, goethestein, { bottom: true });
    F.extrude([[u - 1.35, 3.64], [u + 1.35, 3.64], [u, 4.35]], 0, 0.42, goethestein, { caps: 'f' });
    // Lisenen aus Quadern
    for (const v of [-w / 2 + 0.38, achse(2) - s / 2, achse(11) - s / 2, w / 2 - 0.38]) for (let k = 0; k < (lod ? 1 : 12); k++) F.box(v, 0.55 + k * 0.65, 0.05, 0.72, lod ? 7.8 : 0.59, 0.14, mix(goethestein, goethegelb, 0.55), { skip: 'k', bottom: !lod });
  });
  b.at(x + w / 2, 0, z, PI / 2, () => { for (const u of [-2.7, 0, 2.7]) for (const [y, t] of [[1.5, 1.95], [5.2, 2.1]]) fenster(u, y, t); });
  // Das gebrochene Dach aus Schiefer: unten steil mit einer Reihe Gauben, oben flach
  const [k0, k1, k2] = [h + 0.36, 11.6, 14.2];
  b.dach(() => loft(F, [[eck(w + 0.7, d + 0.7, x, z), k0], [eck(w - 1.7, d - 1.9, x, z), k1], [eck(w - 8, 0.2, x, z), k2]], schiefer, { bottom: true, crease: 1 }));
  for (let i = 0; i < 13; i++) {
    const [u, v] = [x + (i - 6) * s, z + d / 2 + 0.2]; // vor der Dachfläche: Weiter hinten steckte das Fenster zu drei Vierteln im Dach
    F.box(u, k0 + 0.25, v - 0.75, 1.2, 1.85, 1.5, weiss, { skip: 'tb' });
    b.at(u, 0, v, 0, () => b.win(0, k0 + 0.55, 0.86, 1.35, { frame: weiss, cross: 1, sill: false }));
    b.dach(() => b.at(u, 0, v, 0, () => F.extrude([[-0.8, k0 + 2.05], [0.8, k0 + 2.05], [0, k0 + 2.6]], -1.9, 0.14, schiefer, { caps: 'f' })));
  }
  for (const u of [-9, 4]) { F.box(x + u, 12.6, z - 0.9, 1.3, 2.5, 0.8, FASSADE.ziegel, { skip: 'b' }); }
  // Rechts daneben das rosa Haus mit rotem Dach und den kleinen Läden
  const [nx, nw, nd, nh] = [16.6, 12.2, 9, 9];
  const rosa = mix(PUTZ.land[5], FASSADE.rosenstein, 0.4);
  F.box(nx, 0, -6.4, nw, nh, nd, rosa, { skip: 'tb' });
  b.gable(nx, nh, -6.4, nw, nd, 5, DECKE.rot, { axis: 'x', giebel: rosa, oe: 0.4, og: 0.25 });
  b.at(nx, 0, -1.9, 0, () => {
    for (let i = 0; i < 5; i++) for (const y of [3.9, 6.6]) b.win(-4.6 + i * 2.3, y, 1, 1.6, { frame: weiss, cross: 2 });
    for (const u of [-4, 0, 4]) b.win(u, 0.7, 2.4, 2.1, { frame: HOLZ.dunkel, cross: 1, sill: false });
    F.box(0, 3.15, 0.05, nw - 0.3, 0.34, 0.12, weiss, { skip: 'k', bottom: true });
    for (const u of [-3.4, 0, 3.4]) { F.box(u, nh + 1, -1.5, 1.5, 1.6, 1.8, rosa, { skip: 'tb' }); b.at(0, 0, -0.6, 0, () => b.win(u, nh + 1.2, 0.95, 1.2, { frame: weiss, cross: 1, sill: false })); b.dach(() => F.box(u, nh + 2.6, -1.5, 1.8, 0.16, 2.1, DECKE.rot, { bottom: true })); }
  });
  b.at(nx + nw / 2, 0, -6.4, PI / 2, () => { for (const u of [-2.4, 0, 2.4]) for (const y of [0.9, 3.9, 6.6]) b.win(u, y, 1, 1.6, { frame: weiss, cross: 2 }); });
}));
