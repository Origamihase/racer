// Der Stand mit den Glückskeksen an der Parklücke von Speyer (#601). Dort hat Adam sie am 05.01.2025 verteilt, mit Sprüchen, die er selbst
// drucken ließ (youtu.be/5UPO34y5bkY). Was hier passiert, spielt game/erlebnis.js (data-erlebnis-kekse.js).
//
// Den Stand haben wir uns ausgedacht, auch den großen Keks auf dem Dach und die Tafel: Adam trug die Kekse in einer Kiste über den Markt. Aus
// dem Video sind der Zettel, auf dem steht, was in welchem Keks steckt (0:12), die Kiste (14:03), „ein paar Gewinne und viele, viele
// Verluste“ (4:15) und der breite Mülleimer (13:19).
//
// Hier steht, was fest am Boden steht, und wie Kekse und Zettel aussehen. Was sich bewegt, kommt aus world/xxl/kekse.js.
import * as THREE from 'three';
import { PAL, mix } from './citycore.js';
import { leuchtschrift, zeilenbreite } from './leuchtschrift.js';
import { haut } from './schlauch.js';
import { frei } from './stil.js';

const TAU = Math.PI * 2;
/** Maße des Platzes (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen. */
export const PLATZ = { w: 5.7, d: 3.9 };
/** Die Theke: Mitte, Maße. */
export const THEKE = { x: -1.45, z: -0.28, w: 2.2, d: 0.58, h: 0.94 };
/** Der Tritt dahinter: Darauf steht Mini Adam und ist so groß wie seine Gäste. */
export const TRITT = { x: -1.0, z: -0.86, w: 0.7, d: 0.52, h: 0.66 };
/** Die Rückwand und das Dach darüber, vorn hängt das Schild: Höhen über dem Platz. */
export const WAND = { x: -1.45, z: -1.52, w: 2.5, h: 2.6 };
export const DACH = { hinten: 2.66, vorn: 2.42, tief: 1.75 };
export const SCHILD = { x: -1.45, y: 2.42, z: 0.2, w: 2.5, h: 0.46 };
/** Der breite Mülleimer rechts: Mitte, Maße. */
export const TONNE = { x: 2.16, z: -1.02, w: 1.06, d: 0.66, h: 0.86 };

export const KEKS_FARBEN = frei({
  teig: mix(PAL.hay, PAL.wood, 0.42), rand: mix(PAL.wood, PAL.trunk, 0.28), hohl: mix(PAL.wood, PAL.trunk, 0.55), papier: PAL.frame, schrift: PAL.darkMetal, linie: PAL.red,
  petrol: mix(PAL.awning[1], PAL.marine, 0.35), creme: PAL.birch, wand: mix(PAL.hay, PAL.frame, 0.62), wand2: mix(PAL.hay, PAL.frame, 0.48), holz: mix(PAL.timber, PAL.trunk, 0.5), hell: PAL.wood, gold: PAL.gold, rot: PAL.red, tafel: mix(PAL.fir, PAL.darkMetal, 0.55), kreide: PAL.frame,
  karton: mix(PAL.wood, PAL.hay, 0.25), kartonDunkel: mix(PAL.wood, PAL.trunk, 0.35), band: mix(PAL.wood, PAL.trunk, 0.15), tonne: mix(PAL.fir, PAL.signGreen, 0.35), schwarz: PAL.darkMetal, licht: PAL.haze, metall: PAL.steel,
});
const C = KEKS_FARBEN;

// --- Ein Glückskeks --------------------------------------------------------------------------------------------------------------------
const GRAD = Math.PI / 180;
/** So hoch liegt seine Mitte über dem Tisch, im Verhältnis zu seinem Maßstab. */
const UNTEN = 0.42;
/** So weit reicht er um seine Mitte (Winkel, Grad), so rund ist er dort (0 … 1). */
const WEIT = 142;
const dicke = (a) => Math.sqrt(Math.max(0, Math.cos((a / WEIT) * (Math.PI / 2)))) * (1 - 0.16 * Math.exp(-((a / 17) ** 2)));
/** Sein Rand am Winkel a (Grad), rundherum f (Bogenmaß): wie weit von der Mitte des Bogens und wie weit nach vorn, k: So dick ist er dort noch. */
function rand(a, f, k = 1) {
  const p = dicke(a) * k;
  const knick = Math.exp(-((a / 15) ** 2));
  const c = Math.cos(f);
  // außen spitz (der Rand der Scheibe), innen bauchig
  return [0.47 + 0.15 * knick + p * (c > 0 ? 0.5 * c ** 0.8 : 0.42 * c * (1 - 0.55 * knick)), 0.5 * p * Math.sin(f) * (0.6 - 0.4 * c)];
}
/** Eine Schnur um den Knick eines Kekses der Breite g: n Punkte [x, y, z], der erste ist innen im Knick (Ursprung wie bei keks). */
export const schnurUmKeks = (g, n = 16) => Array.from({ length: n }, (_, i) => {
  const [r, z] = rand(0, Math.PI + (i / n) * TAU);
  return [0, (g / 1.69) * (r + UNTEN), (g / 1.69) * z];
});
/**
 * Ein Stück vom Keks: ein Bogen mit der Öffnung nach unten, in der Mitte geknickt, außen der dünne Rand der gefalteten Scheibe. Er ist g breit
 * und steht mit den Spitzen auf y = 0, ab Winkel von bis Winkel bis (Grad, −142 … 142). Wo er abgebrochen ist, sieht man hinein.
 */
export function keks(F, g, { von = -WEIT, bis = WEIT, n = 26, rund = 14 } = {}) {
  const s = g / 1.69;
  const ring = (a, k = 1, zur = 0) => {
    const w = (a - zur) * GRAD;
    const [dx, dy] = [Math.sin(w), Math.cos(w)];
    return Array.from({ length: rund }, (_, j) => {
      const [r, z] = rand(a, -Math.PI / 2 - (j / rund) * TAU, k);
      return new THREE.Vector3(s * r * dx, s * (r * dy + UNTEN), s * z);
    });
  };
  const ringe = Array.from({ length: n + 1 }, (_, i) => ring(von + ((bis - von) * i) / n));
  const spitz = (j) => Math.cos(-Math.PI / 2 - ((j + 0.5) / rund) * TAU) > 0.78;
  haut(F, ringe, (i, j) => (spitz(j) ? C.rand : C.teig), (i) => new THREE.Vector3(0, s * UNTEN, 0));
  // Bruchkante und das Innere
  for (const [ende, zu] of [[von, 1], [bis, -1]]) {
    if (Math.abs(ende) > WEIT - 1) continue;
    const innen = [ring(ende), ring(ende, 0.84), ring(ende, 0.62, -zu * 24), ring(ende, 0.02, -zu * 30)];
    haut(F, zu > 0 ? innen.reverse() : innen, (i) => ((zu > 0 ? i === 2 : i === 0) ? C.rand : C.hohl));
  }
}

/** Ein Zettel aus dem Keks: Mitte im Ursprung, beide Seiten bedruckt (jeder soll es lesen können). */
export const STREIFEN = { w: 0.47, h: 0.125 };
export function streifen(b, zeilen) {
  const { F } = b;
  const { w, h } = STREIFEN;
  F.box(0, -h / 2, 0, w, h, 0.0024, C.papier, { bottom: true });
  const groesse = Math.min(0.033, ...zeilen.map((z) => (w - 0.036) / zeilenbreite(z, 1)));
  for (const seite of [0, Math.PI]) {
    b.xf([0, 0, 0], [0, seite, 0], 1, () => {
      for (const y of [h / 2 - 0.013, -h / 2 + 0.01]) F.box(0, y, 0.0018, w - 0.02, 0.0028, 0.0008, C.linie, { skip: 'k' });
      for (const [i, z] of zeilen.entries()) leuchtschrift(b, z, 0, (zeilen.length > 1 ? 0.0085 - i * 0.046 : -groesse / 2), 0.0014, groesse, C.schrift, { teil: F, dick: 0.085 });
    });
  }
}

/** Die Kiste mit den Keksen: ein offener Karton, Ursprung in der Mitte ihres Bodens. voll: So viele liegen darin. */
export const KISTE = { w: 0.52, d: 0.36, h: 0.2 };
export function kiste(b, voll = 16) {
  const { F } = b;
  const { w, d, h } = KISTE;
  const t = 0.012;
  F.box(0, 0, 0, w, 0.012, d, C.kartonDunkel, { bottom: true });
  for (const s of [-1, 1]) {
    F.box(0, 0, s * (d / 2 - t / 2), w, h, t, C.karton);
    F.box(s * (w / 2 - t / 2), 0, 0, t, h, d - 2 * t, C.karton);
    // Laschen, nach außen geklappt
    const [y, weg] = [h - 0.004, 0.13];
    F.quad([-s * (w / 2), y, s * (d / 2)], [s * (w / 2), y, s * (d / 2)], [s * (w / 2 + 0.01), y - 0.07, s * (d / 2 + weg)], [-s * (w / 2 + 0.01), y - 0.07, s * (d / 2 + weg)], C.band);
    F.quad([-s * (w / 2 + 0.01), y - 0.074, s * (d / 2 + weg)], [s * (w / 2 + 0.01), y - 0.074, s * (d / 2 + weg)], [s * (w / 2), y - 0.004, s * (d / 2)], [-s * (w / 2), y - 0.004, s * (d / 2)], C.kartonDunkel);
  }
  for (let i = 0; i < voll; i++) {
    const [u, v] = [Math.sin(i * 12.9898) * 43758.5453, Math.sin(i * 78.233) * 24634.6345].map((q) => q - Math.floor(q));
    const lage = Math.floor(i / 8);
    b.xf([((i % 4) - 1.5) * 0.115 + 0.02 * (u - 0.5), 0.05 + lage * 0.075, (Math.floor((i % 8) / 4) - 0.5) * 0.15 + 0.02 * (v - 0.5)], [0.6 * (v - 0.5) - 0.3, u * TAU, 0.5 * (u - 0.5)], 1, () => keks(F, 0.125, { n: 10, rund: 8 }));
  }
}

/** Der breite Mülleimer: ein offener Trog auf vier Füßen, vorn ein Schild mit einem Papierknäuel. */
function tonne(b) {
  const { F } = b;
  const { x, z, w, d, h } = TONNE;
  const near = !b.lod;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.cyl(x + sx * (w / 2 - 0.1), 0, z + sz * (d / 2 - 0.1), 0.045, 0.045, 0.1, C.schwarz, { seg: near ? 12 : 5 });
  if (!near) {
    F.rbox(x, 0.08, z, w, h - 0.08, d, 0.08, C.tonne, { seg: 1 });
    return;
  }
  const t = 0.05;
  F.rbox(x, 0.08, z, w - 0.02, 0.06, d - 0.02, 0.06, C.tonne, { seg: 4, bottom: true });
  for (const s of [-1, 1]) {
    F.rbox(x, 0.09, z + s * (d / 2 - t / 2), w, h - 0.1, t, 0.022, C.tonne, { seg: 3 });
    F.rbox(x + s * (w / 2 - t / 2), 0.09, z, t, h - 0.1, d, 0.022, C.tonne, { seg: 3 });
    F.box(x + s * (w / 2 - t - 0.002), 0.14, z, 0.002, h - 0.2, d - 2 * t, C.schwarz, { skip: 'tb' });
    F.box(x, 0.14, z + s * (d / 2 - t - 0.002), w - 2 * t, h - 0.2, 0.002, C.schwarz, { skip: 'tb' });
  }
  F.box(x, 0.14, z, w - 2 * t, 0.02, d - 2 * t, C.schwarz, { skip: 'b' });
  // oben ein runder Rand
  const [a, c] = [w / 2 - t / 2, d / 2 - t / 2];
  for (const s of [-1, 1]) {
    F.rod([x - a, h - 0.01, z + s * c], [x + a, h - 0.01, z + s * c], 0.036, C.schwarz, { seg: 10, caps: true });
    F.rod([x + s * a, h - 0.01, z - c], [x + s * a, h - 0.01, z + c], 0.036, C.schwarz, { seg: 10, caps: true });
  }
  // Rippen, und in der Mitte ein helles Schild: Hier hinein
  for (const u of [-0.36, 0.36]) F.box(x + u, 0.16, z + d / 2 + 0.008, 0.04, h - 0.3, 0.016, mix(C.tonne, C.schwarz, 0.25), { skip: 'k' });
  F.rbox(x, 0.26, z + d / 2 + 0.008, 0.42, 0.36, 0.016, 0.008, C.creme, { seg: 2, bottom: true });
  const m = [x, 0.455, z + d / 2 + 0.017];
  F.extrude([[-0.045, -0.13], [0.045, -0.13], [0.065, 0.02], [-0.065, 0.02]].map(([px, py]) => [m[0] + px, m[1] + py]), m[2], m[2] + 0.003, C.tonne, { caps: 'f' });
  F.box(m[0], m[1] + 0.028, m[2] + 0.0015, 0.15, 0.014, 0.003, C.tonne, { skip: 'k' });
  F.disc(m[0] + 0.035, m[1] + 0.085, m[2] + 0.001, 0.026, C.tonne, { seg: 12, up: false });
}

/** Die Kreidetafel an der Rückwand: ein paar Gewinne und viele, viele Verluste. */
function tafel({ F }) {
  const [x, y, z, w, h] = [WAND.x - 0.66, 1.28, WAND.z + 0.055, 0.98, 0.86];
  F.box(x, y, z, w, h, 0.03, C.holz, { bottom: true });
  F.box(x, y + 0.04, z + 0.016, w - 0.08, h - 0.08, 0.003, C.tafel, { skip: 'k' });
  const v = z + 0.019;
  const b = { F, L: F };
  const schreibt = (t, px, py, hoch) => leuchtschrift(b, t, px, py, v, hoch, C.kreide, { teil: F, dick: 0.08 });
  schreibt('GEWINNE', x, y + h - 0.16, 0.075);
  schreibt('VERLUSTE', x, y + 0.42, 0.075);
  const strich = (px, py, k) => F.rod([px, py, v], [px + 0.008 * Math.sin(k * 2.3), py + 0.085, v], 0.0045, C.kreide, { seg: 4 });
  for (let i = 0; i < 2; i++) strich(x - 0.03 + i * 0.045, y + h - 0.29, i);
  for (let zeile = 0; zeile < 3; zeile++) for (let q = 0; q < 4; q++) {
    const px = x - 0.37 + q * 0.205;
    const py = y + 0.3 - zeile * 0.115;
    if (zeile === 2 && q === 3) continue;
    for (let i = 0; i < 4; i++) strich(px + i * 0.035, py, i + q);
    F.rod([px - 0.022, py + 0.012, v], [px + 0.128, py + 0.076, v], 0.0045, C.kreide, { seg: 4 });
  }
}

// --- Der Stand -----------------------------------------------------------------------------------------------------------------------------
function stand(b) {
  const { F, L } = b;
  const near = !b.lod;
  const { x, z } = THEKE;
  // Rückwand aus Brettern zwischen zwei Pfosten
  const W = WAND;
  const n = near ? 9 : 1;
  for (let i = 0; i < n; i++) F.box(W.x + (i - (n - 1) / 2) * (W.w / n), 0.05, W.z, W.w / n - (near ? 0.012 : 0), W.h - 0.1, 0.05, i % 2 ? C.wand : C.wand2);
  // (dahinter eine dunkle Platte: Sonst schaut in den Fugen das Haus oder der Himmel durch)
  if (near) F.box(W.x, 0.06, W.z - 0.01, W.w - 0.04, W.h - 0.12, 0.02, mix(C.wand2, C.holz, 0.6), { bottom: true });
  for (const s of [-1, 1]) F.rbox(W.x + s * (W.w / 2 + 0.02), 0, W.z + 0.02, 0.12, W.h + 0.04, 0.12, 0.02, C.holz, { seg: near ? 2 : 1 });
  // Theke: Bretter, vorn ein Keks als Zeichen, oben die Platte
  const T = THEKE;
  const m = near ? 7 : 1;
  for (let i = 0; i < m; i++) F.box(x + (i - (m - 1) / 2) * (T.w / m), 0.04, z + T.d / 2 - 0.04, T.w / m - (near ? 0.014 : 0), T.h - 0.09, 0.05, C.petrol);
  if (near) F.box(x, 0.05, z + T.d / 2 - 0.05, T.w - 0.04, T.h - 0.11, 0.02, mix(C.petrol, C.schwarz, 0.45), { bottom: true });
  for (const s of [-1, 1]) F.box(x + s * (T.w / 2 - 0.03), 0.04, z - 0.02, 0.05, T.h - 0.09, T.d - 0.08, C.petrol);
  F.rbox(x, T.h - 0.055, z, T.w + 0.08, 0.055, T.d + 0.08, 0.018, C.hell, { seg: near ? 3 : 1, bottom: true });
  F.box(x, 0, z + T.d / 2 - 0.05, T.w - 0.02, 0.05, 0.06, C.holz);
  F.rbox(TRITT.x, 0, TRITT.z, TRITT.w, TRITT.h, TRITT.d, 0.02, C.hell, { seg: near ? 2 : 1 });
  // Dach: gestreiftes Tuch von der Rückwand nach vorn
  b.at(W.x, DACH.hinten, W.z - 0.06, 0, () => {
    const w = W.w + 0.3;
    const drop = DACH.hinten - DACH.vorn;
    b.awning(0, 0, w, DACH.tief, drop, C.petrol, C.creme);
    // Die Wangen auch von innen: An einem Haus verdeckt sie die Wand, dieser Stand ist an den Seiten offen
    for (const s of [-1, 1]) {
      const wx = s * (w / 2 - 0.004);
      const [oben, vorn, unten] = [[wx, 0, 0.02], [wx, -drop, DACH.tief], [wx, -drop - 0.26, DACH.tief]];
      if (s > 0) F.tri(oben, unten, vorn, C.petrol, { k: 0.62 });
      else F.tri(oben, vorn, unten, C.petrol, { k: 0.62 });
    }
  });
  for (const s of [-1, 1]) F.rod([W.x + s * (W.w / 2 + 0.02), DACH.hinten - 0.62, W.z + 0.05], [W.x + s * (W.w / 2 + 0.02), DACH.vorn + 0.03, W.z + 1.05], 0.028, C.holz, { seg: near ? 10 : 4 });
  // Schild auf der Vorderkante, darüber der große Keks
  const S = SCHILD;
  F.rbox(S.x, S.y, S.z, S.w, S.h, 0.07, 0.03, C.rot, { seg: near ? 2 : 1, bottom: true });
  if (near) for (const y of [S.y + 0.03, S.y + S.h - 0.046]) F.box(S.x, y, S.z + 0.036, S.w - 0.1, 0.016, 0.004, C.gold, { skip: 'bk' });
  leuchtschrift(b, 'GLÜCKSKEKSE', S.x, S.y + 0.105, S.z + 0.038, 0.225, C.licht, { dick: 0.105 });
  if (near) {
    b.xf([S.x, S.y + S.h - 0.02, S.z - 0.2], [0.08, 0, 0], 1, () => keks(F, 1.12, { n: 34, rund: 20 }));
    // zwei Hölzer hinter dem Schild tragen ihn, sie enden in seinen Schenkeln
    for (const s of [-1, 1]) F.box(S.x + s * 0.34, S.y, S.z - 0.19, 0.07, S.h + 0.1, 0.06, C.holz);
    // sein Zettel schaut heraus und liegt auf den Schenkeln
    b.xf([S.x + 0.01, S.y + S.h + 0.13, S.z - 0.055], [0.41, 0, -0.1], 1, () => {
      F.box(0, 0, 0, 0.62, 0.17, 0.012, C.papier, { bottom: true });
      leuchtschrift(b, 'VIEL GLÜCK', 0, 0.05, 0.007, 0.075, C.schrift, { teil: F, dick: 0.1 });
    });
    for (const s of [-1, 1]) L.ball(S.x + s * (S.w / 2 - 0.1), S.y + S.h + 0.055, S.z, 0.055, C.licht, { ws: 12, hs: 8, flat: true });
    // vorn an der Theke hängt ein Keks aus Holz
    b.xf([x, 0.26, z + T.d / 2 - 0.005], [0, 0, 0], [1, 1, 0.35], () => keks(F, 0.62, { n: 28, rund: 16 }));
    tafel(b);
    // im Regal: Vorrat in Kartons
    const r = [W.x + 0.72, 1.62, W.z + 0.17];
    F.box(r[0], r[1], r[2], 0.84, 0.03, 0.27, C.hell, { bottom: true });
    for (const s of [-1, 1]) F.box(r[0] + s * 0.36, r[1] - 0.13, r[2] - 0.05, 0.03, 0.13, 0.16, C.holz);
    for (const [px, h, w] of [[-0.24, 0.24, 0.32], [0.14, 0.3, 0.34]]) {
      F.box(r[0] + px, r[1] + 0.03, r[2], w, h, 0.22, C.karton);
      F.box(r[0] + px, r[1] + 0.03, r[2] + 0.001, 0.05, h + 0.002, 0.222, C.band, { skip: 'b' });
    }
    // Schale mit Keksen auf der Theke
    F.lathe(x - 0.72, T.h, z + 0.02, [[0.1, 0], [0.2, 0.05], [0.225, 0.085], [0.215, 0.09]], C.creme, { seg: 30, top: false, bottom: true });
    F.lathe(x - 0.72, T.h, z + 0.02, [[0.215, 0.09], [0.19, 0.055], [0.05, 0.03]], mix(C.creme, C.hell, 0.4), { seg: 30, top: false });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const q = i < 6 ? 0.115 : 0.03;
      b.xf([x - 0.72 + q * Math.sin(a), T.h + (i < 6 ? 0.055 : 0.125), z + 0.02 + q * Math.cos(a)], [0.5 * Math.sin(i * 3), a, 0.4 * Math.cos(i * 2)], 1, () => keks(F, 0.125, { n: 12, rund: 9 }));
    }
  }
  tonne(b);
  const { w, d } = PLATZ;
  return { w, d, h: S.y + S.h + 0.75, steht: { breit: w, tief: d, rand: 0.6 }, fleck: [w + 0.4, d + 0.4] };
}

/** Parkschild vor der Lücke, unter dem P: ein Glückskeks (platzladen.js parkschild). */
export function keksZeichen(b, y) {
  const platte = (pts, col, z = 0) => b.F.extrude(pts, 0.045 + z, 0.062 + z, col, { caps: 'f' });
  const m = y + 0.24;
  const bogen = (r, n = 22) => Array.from({ length: n + 1 }, (_, i) => {
    const a = (-136 + (272 * i) / n) * GRAD;
    return [r(a / GRAD) * Math.sin(a), m - 0.05 + r(a / GRAD) * Math.cos(a)];
  });
  const aussen = bogen((a) => 0.08 + 0.085 * dicke(a));
  const innen = bogen((a) => 0.08 - 0.06 * dicke(a) + 0.032 * Math.exp(-((a / 16) ** 2)));
  platte([...aussen, ...innen.reverse()].reverse(), C.teig);
  b.xf([0.03, m - 0.13, 0.066], [0, 0, 0.12], 1, () => b.F.box(0, 0, 0, 0.17, 0.045, 0.004, C.papier, { bottom: true }));
}

/** Meldet den Stand mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const keksstand = (prop) => prop('platzKekse', 'market', stand, { tints: [0xffffff] });
