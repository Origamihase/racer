// Textur der Äcker (fieldplan.js) für die Landstraßen (roadkit.js) und die Autobahn (scenery.js). Eine Kachel ist eine
// Reihe breit (u). Übereinander (v) liegen 32 Streifen, jeder ein anderes Muster: weiche Saatreihen, Halme für die Wand
// eines Kornfelds, Furchen, Kartoffelreihen auf brauner Erde, Folie auf Sand (seit 24.12.2026, vorher gab es eine einzige
// Reihe für alles). Welcher Streifen auf eine Fläche kommt, wählt streifen(name): Alle ihre Ecken bekommen dieses v.
// Graue Muster nehmen die Farbe der Feldfrucht aus der Eckenfarbe an, bunte (mit nackter Erde zwischen den Reihen)
// bringen ihre eigene mit und werden nur ein wenig getönt. Die letzten gehören zu den Weiden und Wiesen (weide.js) und zu den
// Wegen in den Dörfern (vorgarten.js).
import * as THREE from 'three';
import { mulberry32 } from '../../util.js';

const B = 64; // Bildpunkte je Reihe
const H = 32; // Bildpunkte je Streifen
const ZEILEN = 32;
const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const weich = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const grau = (v) => [v, v, v];
/** Abstand von der Mitte der Reihe: 0 auf ihr (u ganzzahlig), 0,5 in der Gasse. */
const ab = (u) => Math.abs(u - Math.round(u));

/** Streifen aus n Halmen je Kachel, jeder anders hell (von … bis 1), dazwischen eine dunkle Fuge. */
function halme(n, von, fuge, seed) {
  const rnd = mulberry32(seed);
  const hell = Array.from({ length: n }, () => von + (1 - von) * rnd());
  return (u) => {
    const x = (((u % 1) + 1) % 1) * n;
    const i = Math.floor(x);
    const d = Math.abs(x - i - 0.5) * 2; // 0 in der Mitte des Halms, 1 an seinem Rand
    return grau(hell[i] * (1 - fuge * weich(0.55, 1, d)));
  };
}
/** Reihe auf Grund: r halbe Breite des Laubs (in Reihen), innen hell, zum Rand dunkler, daneben der Boden mit Schatten. */
const beet = (laub, rand, boden, r) => (u) => {
  const d = ab(u);
  const blatt = misch(laub, rand, weich(0, r, d));
  const erde = boden.map((v) => v * (0.8 + 0.2 * weich(r, 0.5, d)));
  return misch(blatt, erde, weich(r - 0.03, r + 0.03, d));
};
const ERDE = [0.57, 0.46, 0.35];
const SAND = [0.84, 0.74, 0.57];
const GRAS = [0.52, 0.71, 0.35];

/** Die Muster, u in Reihen, sRGB 0 bis 1. Neue hängt man hinten an: Die Nummer ist der Platz in der Textur. */
export const MUSTER = {
  // grau, die Farbe gibt die Ecke
  weich: (u) => grau(0.86 + 0.14 * Math.cos(u * TAU) ** 1 * 0.5 + 0.07),
  saat: (u) => grau(0.9 + 0.055 * Math.cos(u * TAU) + 0.045 * Math.cos(u * TAU * 5)),
  halme: halme(16, 0.76, 0.22, 5),
  blaetter: halme(5, 0.68, 0.4, 9),
  furche: (u) => grau(0.7 + 0.3 * weich(0.5, 0.1, ab(u)) - 0.08 * weich(0.12, 0, ab(u))),
  // die Reihen des Maises und der Sonnenblumen von oben: Kronen, dazwischen dunkel
  kronen: (u) => grau(0.62 + 0.38 * weich(0.48, 0.14, ab(u))),
  // … der Reben, des Hopfens, des Lavendels: Zeilen mit breiten, schattigen Gassen
  zeilen: (u) => grau(0.4 + 0.6 * weich(0.42, 0.2, ab(u))),
  // Stoppeln: feine helle Linien auf der Erde darunter
  stoppeln: (u) => misch([0.76, 0.68, 0.58], [1, 1, 1], weich(0.32, 0.12, ab(u * 3))),
  // bunt: Reihe auf ihrem Boden
  kartoffel: beet([0.5, 0.7, 0.34], [0.33, 0.52, 0.24], ERDE, 0.36),
  ruebe: beet([0.55, 0.76, 0.36], [0.38, 0.6, 0.27], ERDE, 0.42),
  kohl: beet([0.6, 0.8, 0.52], [0.36, 0.58, 0.4], ERDE, 0.36),
  lavendel: beet([0.6, 0.5, 0.82], [0.46, 0.44, 0.6], SAND, 0.32),
  // unter Reben und Hopfen Gras, unter dem Stock offene Erde
  rebgasse: (u) => misch([0.62, 0.5, 0.36], GRAS, weich(0.1, 0.24, ab(u))),
  hopfgasse: (u) => misch([0.62, 0.5, 0.36], GRAS, weich(0.16, 0.34, ab(u))),
  // Folie glänzt oben auf dem Damm; schwarz oder weiß gibt die Ecke
  folie: (u) => misch(misch([1, 1, 1], [0.76, 0.78, 0.8], weich(0, 0.25, ab(u))), SAND, weich(0.24, 0.29, ab(u))),
  tulpe: (u) => misch([1, 1, 1], [0.36, 0.42, 0.3], weich(0.24, 0.42, ab(u))),
  // überflutet: zwischen den Büscheln spiegelt das Wasser den Himmel
  reis: beet([0.66, 0.84, 0.42], [0.5, 0.7, 0.34], [0.66, 0.8, 0.88], 0.3),
  stroh: beet([0.42, 0.63, 0.3], [0.3, 0.48, 0.22], [0.9, 0.8, 0.55], 0.27),
  baumwolle: (u) => misch([1, 0.99, 0.95], [0.5, 0.45, 0.32], weich(0.1, 0.4, ab(u))),
  // --- Weiden und Wiesen (weide.js): Rasen, fast eben, ein Stück ist viele Meter breit und nirgends ganz gleich hell …
  rasen: (u) => grau(0.952 + 0.022 * Math.sin(u * TAU) + 0.015 * Math.sin(u * TAU * 3 + 1.1) + 0.01 * Math.sin(u * TAU * 7 + 2.3)),
  // … gemäht: das Heu liegt in Schwaden, eine Seite im Schatten, dazwischen die hellen Stoppeln …
  schwad: (u) => {
    const x = u - Math.round(u); // −0,5 bis 0,5, auf dem Schwad 0
    const boden = misch([0.62, 0.79, 0.4], [0.68, 0.83, 0.45], weich(0.2, 0.5, Math.abs(x)));
    return misch(misch([0.79, 0.82, 0.51], [0.64, 0.7, 0.38], weich(-0.02, 0.13, x)), boden, weich(0.13, 0.19, Math.abs(x)));
  },
  // … und ein Graben, quer von Ufer zu Ufer: In seiner Mitte spiegelt das Wasser den Himmel
  graben: (u) => {
    const d = Math.abs(u - Math.floor(u) - 0.5); // 0 in der Mitte, 0,5 am Ufer
    const ufer = misch([0.34, 0.5, 0.26], [0.53, 0.72, 0.36], weich(0.3, 0.47, d));
    return misch(misch([0.6, 0.77, 0.86], [0.42, 0.6, 0.7], weich(0.06, 0.25, d)), ufer, weich(0.25, 0.28, d));
  },
  // Wege und Einfahrten im Dorf (vorgarten.js): Betonplatten, je Reihe eine Fuge quer zum Weg, schmal und blass (breit und dunkel
  // sieht sie aus wie der Schatten eines Pfostens)
  platten: (u) => grau(1 - 0.17 * weich(0.455, 0.49, ab(u))),
};
const NAMEN = Object.keys(MUSTER);
if (NAMEN.length > ZEILEN) throw new Error('fieldtex: mehr Muster als Streifen');
/** v für das Muster name: die Mitte seines Streifens. */
export const streifen = (name) => {
  const i = NAMEN.indexOf(name);
  if (i < 0) throw new Error(`fieldtex: kein Muster „${name}“`);
  return (i + 0.5) / ZEILEN;
};
export const muster = (name, u) => MUSTER[name](u);

let shared = null;
/**
 * Ohne Rauschen (Stylized 3D, Paket P4): Die Reihen machen Felder lesbar, das Rauschen darüber flirrte nur.
 * Die kleineren Stufen sind von Hand gemittelt und enden bei zwei Punkten je Reihe: Dort ist ein Streifen noch einen
 * Punkt hoch, danach liefen benachbarte Muster ineinander, und in der Ferne färbte die Folie den Kohl.
 */
export function fieldTexture() {
  if (shared) return shared;
  const c = new THREE.Color();
  let w = B;
  let h = H * ZEILEN;
  // linear gemittelt, sonst würden Streifen in der Ferne dunkler; jede Zeile eines Streifens ist gleich
  let zeilen = Array.from({ length: ZEILEN }, (_, z) => {
    const out = new Float32Array(B * 3);
    if (NAMEN[z]) for (let x = 0; x < B; x++) c.setRGB(...MUSTER[NAMEN[z]]((x + 0.5) / B).map(clamp01), THREE.SRGBColorSpace).toArray(out, x * 3);
    return out;
  });
  const mipmaps = [];
  for (;;) {
    const data = new Uint8Array(w * h * 4);
    const hoch = h / ZEILEN;
    zeilen.forEach((zeile, z) => {
      for (let x = 0; x < w; x++) {
        c.fromArray(zeile, x * 3).convertLinearToSRGB();
        const p = [c.r, c.g, c.b].map((v) => Math.round(clamp01(v) * 255));
        for (let y = z * hoch; y < (z + 1) * hoch; y++) data.set([...p, 255], (y * w + x) * 4);
      }
    });
    mipmaps.push({ data, width: w, height: h });
    if (hoch === 1) break;
    w /= 2;
    h /= 2;
    zeilen = zeilen.map((zeile) => {
      const out = new Float32Array(w * 3);
      for (let i = 0; i < w * 3; i++) {
        const k = i % 3;
        const x = (i - k) / 3;
        out[i] = (zeile[x * 6 + k] + zeile[x * 6 + 3 + k]) / 2;
      }
      return out;
    });
  }
  const t = new THREE.DataTexture(mipmaps[0].data, B, H * ZEILEN);
  t.mipmaps = mipmaps;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = false;
  t.anisotropy = 8;
  t.needsUpdate = true;
  shared = t;
  return t;
}
