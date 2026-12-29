// Der Heißluftballon an der Parklücke von Warstein (#601). Dort war Adam am 09.09.2023 bei der Montgolfiade, trug die falsche Tasche,
// flog mit und wurde danach getauft (youtu.be/vjdKsrctiBo). Was hier passiert, spielt game/erlebnis.js (data-erlebnis-ballon.js).
//
// Wiese, Schild und die Farben des Ballons haben wir uns ausgedacht, eine Marke steht nirgends. Aus dem Video sind der enge Korb (6:17), die
// Holzplatte als Boden (11:18), die Zuckerdose (8:19) und der Schraubendreher (9:52) am Himmel.
//
// Hier steht, was am Boden bleibt, und wie Korb, Hülle und die Ballons am Himmel aussehen. Was fliegt, kommt aus world/xxl/ballon.js.
import * as THREE from 'three';
import { PAL, mix } from './citycore.js';
import { leuchtschrift } from './leuchtschrift.js';
import { haut } from './schlauch.js';
import { frei } from './stil.js';

const TAU = Math.PI * 2;
/** Maße der Wiese (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen. boden: Oberkante. */
export const WIESE = { w: 6.2, d: 4.4, boden: 0.07 };
/** Der Korb auf der Wiese: Mitte, Maße, r – so rund sind seine Ecken, platte – Oberkante der Holzplatte über der Wiese. */
export const KORB = { x: -1.3, z: 0.72, w: 1.86, d: 1.3, h: 0.94, r: 0.2, wand: 0.05, platte: 0.07 };
/** Der Brenner: Höhe des Gestells und der Flamme über der Wiese. */
export const BRENNER = { gestell: 2.2, flamme: 2.56 };
/** Die Hülle: Mund und Scheitel über der Wiese, halbe Breite am Mund. */
export const HUELLE = { mund: 3.05, oben: 10.7, r0: 0.6 };
/** Das Schild hinten auf der Wiese: Mitte, Unterkante, Maße. */
export const SCHILD = { x: 1.42, y: 2.3, z: -1.82, w: 3.1, h: 0.56 };

export const BALLON_FARBEN = frei({
  gras: PAL.grass[0], grasDunkel: PAL.grass[2], erde: PAL.earth, holz: mix(PAL.timber, PAL.trunk, 0.6), dunkel: PAL.timber, hell: PAL.birch, leder: mix(PAL.trunk, PAL.brick, 0.25),
  weide: mix(PAL.wood, PAL.hay, 0.35), weideDunkel: mix(PAL.wood, PAL.trunk, 0.4), seil: PAL.birch, metall: PAL.steel, schwarz: PAL.darkMetal, weiss: PAL.frame, licht: PAL.haze,
  rot: PAL.red, orange: PAL.orange, gelb: PAL.signYellow, gruen: PAL.signGreen, blau: PAL.signBlue, marine: PAL.marine, lila: mix(PAL.signBlue, PAL.red, 0.45), tuerkis: PAL.awning[1],
});
const C = BALLON_FARBEN;
/** Die Bahnen der Hülle: einmal der ganze Regenbogen, zweimal herum. */
const BUNT = [C.rot, C.orange, C.gelb, C.gruen, C.tuerkis, C.lila];

/** n Punkte rund um ein Rechteck mit runden Ecken (halbe Breite, halbe Tiefe, Radius): [x, z, Richtung nach außen x, z], ab hinten über rechts. */
export function umriss(hw, hd, r, n) {
  const [a, b] = [hw - r, hd - r];
  const bogen = (Math.PI / 2) * r;
  const stuecke = [
    [a, (s) => [s, -hd, 0, -1]],
    [bogen, (s) => [a + r * Math.sin(s / r), -b - r * Math.cos(s / r), Math.sin(s / r), -Math.cos(s / r)]],
    [2 * b, (s) => [hw, -b + s, 1, 0]],
    [bogen, (s) => [a + r * Math.cos(s / r), b + r * Math.sin(s / r), Math.cos(s / r), Math.sin(s / r)]],
    [2 * a, (s) => [a - s, hd, 0, 1]],
    [bogen, (s) => [-a - r * Math.sin(s / r), b + r * Math.cos(s / r), -Math.sin(s / r), Math.cos(s / r)]],
    [2 * b, (s) => [-hw, b - s, -1, 0]],
    [bogen, (s) => [-a - r * Math.cos(s / r), -b - r * Math.sin(s / r), -Math.cos(s / r), -Math.sin(s / r)]],
    [a, (s) => [-a + s, -hd, 0, -1]],
  ];
  const ganz = stuecke.reduce((x, [l]) => x + l, 0);
  return Array.from({ length: n }, (_, k) => {
    let s = (k / n) * ganz;
    let i = 0;
    while (i < stuecke.length - 1 && s > stuecke[i][0]) s -= stuecke[i++][0];
    return stuecke[i][1](s);
  });
}

/** Ein Wulst rund um den Korb in Höhe y: außen um d vor seinem Rand, r dick. */
function wulst(F, y, hw, hd, ecke, r, col, { seg = 56, rund = 8 } = {}) {
  const U = umriss(hw, hd, ecke, seg);
  // (ein Ring je Winkel des Rohrs: unten herum nach außen, oben zurück)
  const ringe = Array.from({ length: rund + 1 }, (_, j) => {
    const a = -Math.PI / 2 + (j / rund) * TAU;
    return U.map(([x, z, nx, nz]) => new THREE.Vector3(x + nx * r * Math.cos(a), y + r * Math.sin(a), z + nz * r * Math.cos(a)));
  });
  haut(F, ringe, () => col);
}

/**
 * Der Korb: geflochtene Weide, unten Holz, oben ein Wulst aus Leder, darin die Platte und die Kiste, auf der Mini Adam steht. Ursprung: Mitte
 * des Bodens auf der Wiese.
 */
export function korb(b, { kiste = null } = {}) {
  const { F } = b;
  const near = !b.lod;
  const { w, d, h, r, wand, platte } = KORB;
  const [hw, hd] = [w / 2, d / 2];
  if (!near) {
    F.rbox(0, 0, 0, w, h, d, r, C.weide, { seg: 2 });
    return;
  }
  // Kufen und Platte
  for (const x of [-0.55, 0, 0.55]) F.box(x, 0, 0, 0.09, 0.045, d - 0.08, C.dunkel, { bottom: true });
  F.rbox(0, 0.045, 0, w - 0.05, platte - 0.045, d - 0.05, r - 0.03, C.holz, { seg: 4, bottom: true });
  // Das Geflecht: Reihe für Reihe geht die Weide abwechselnd vor und hinter die Stäbe
  const [reihen, stab] = [22, 46];
  const n = stab * 4;
  const y = (j) => 0.05 + ((h - 0.07) * j) / reihen;
  const weite = (j) => -0.05 * (1 - j / reihen);
  const aussen = umriss(hw, hd, r, n);
  haut(F, Array.from({ length: reihen + 1 }, (_, j) => aussen.map(([x, z, nx, nz], k) => {
    const v = weite(j) + 0.011 * Math.cos((k / 4) * Math.PI + (j % 2) * Math.PI);
    return new THREE.Vector3(x + nx * v, y(j), z + nz * v);
  })), (j, k) => (((k + 2) >> 2) + j) % 2 ? C.weide : C.weideDunkel);
  // innen glatter, die Reihen laufen von oben nach unten: So schaut die Wand nach innen
  const innen = umriss(hw - wand, hd - wand, r - 0.03, 56);
  haut(F, Array.from({ length: 9 }, (_, i) => {
    const j = reihen * (1 - i / 8);
    return innen.map(([x, z, nx, nz]) => new THREE.Vector3(x + nx * weite(j), Math.max(platte, y(j)), z + nz * weite(j)));
  }), (i) => (i % 2 ? C.weideDunkel : mix(C.weide, C.weideDunkel, 0.5)));
  wulst(F, h, hw - wand / 2, hd - wand / 2, r - 0.01, 0.052, C.leder, { rund: 10 });
  // (Nähte im Leder)
  for (const [x, z, nx, nz] of umriss(hw - wand / 2, hd - wand / 2, r - 0.01, 34)) F.rod([x + nx * 0.053, h - 0.012, z + nz * 0.053], [x + nx * 0.053, h + 0.012, z + nz * 0.053], 0.004, C.hell, { seg: 4 });
  // Riemen aus Leder: Sie tragen den Korb und halten ihn an den Kufen zusammen
  for (const s of [-1, 1]) for (const x of [-0.56, 0.56]) {
    F.quad([x - s * 0.032, 0.03, s * (hd - 0.03)], [x + s * 0.032, 0.03, s * (hd - 0.03)], [x + s * 0.032, h - 0.03, s * (hd + 0.018)], [x - s * 0.032, h - 0.03, s * (hd + 0.018)], C.leder);
    for (const y1 of [0.12, 0.8]) F.ball(x, y1, s * (hd - 0.03 + (0.048 * y1) / h + 0.002), 0.012, C.metall, { ws: 8, hs: 5 });
  }
  if (kiste) {
    const { x, z, w: kw, h: kh } = kiste;
    F.rbox(x, platte, z, kw, kh, kw * 0.9, 0.015, C.hell, { seg: 1 });
    for (const y1 of [0.33, 0.66]) F.box(x, platte + kh * y1, z, kw + 0.006, 0.012, kw * 0.9 + 0.006, C.weideDunkel, { skip: 'tb' });
  }
}

/** Gestell und Brenner über dem Korb, dazu die Seile zum Mund der Hülle (Ursprung wie beim Korb). */
export function brenner(b) {
  const { F } = b;
  const near = !b.lod;
  const { w, d, h } = KORB;
  const g = BRENNER.gestell;
  const [hw, hd] = [w / 2 - 0.1, d / 2 - 0.1];
  const [gw, gd] = [0.52, 0.36];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = [0, 0.35, 0.7, 1].map((k) => [sx * (hw + (gw - hw) * k * k), h + (g - h) * k, sz * (hd + (gd - hd) * k * k)]);
      for (let i = 0; i < 3; i++) {
        F.rod(p[i], p[i + 1], 0.03, C.leder, { seg: near ? 10 : 4 });
        // (eine Kugel im Knick, sonst klafft er außen)
        if (near && i) F.ball(...p[i], 0.03, C.leder, { ws: 10, hs: 8 });
      }
      if (near) F.ball(...p[3], 0.045, C.metall, { ws: 12, hs: 8 });
      // Seile: je zwei von jeder Ecke zum Mund
      for (const q of [-0.35, 0.35]) {
        const a = Math.atan2(sx, sz) + q;
        F.rod([sx * gw, g, sz * gd], [Math.sin(a) * HUELLE.r0, HUELLE.mund, Math.cos(a) * HUELLE.r0], near ? 0.007 : 0.012, C.metall, { seg: near ? 5 : 3 });
      }
    }
  }
  for (const s of [-1, 1]) {
    F.rod([-gw, g, s * gd], [gw, g, s * gd], 0.024, C.metall, { seg: near ? 10 : 4 });
    F.rod([s * gw, g, -gd], [s * gw, g, gd], 0.024, C.metall, { seg: near ? 10 : 4 });
  }
  if (!near) return;
  F.rod([-gw, g, 0], [gw, g, 0], 0.024, C.metall, { seg: 10 });
  // zwei Brenner: Topf, Spirale, Griff mit rotem Knauf
  for (const x of [-0.19, 0.19]) {
    F.lathe(x, g - 0.05, 0, [[0.05, 0], [0.1, 0.03], [0.115, 0.1], [0.12, 0.3], [0.105, 0.3], [0.1, 0.12]], C.metall, { seg: 20, top: true, bottom: true });
    for (let i = 0; i < 4; i++) F.torus(x, g + 0.05 + i * 0.055, 0, 0.125, 0.016, mix(C.metall, C.orange, 0.35), { seg: 22, tube: 7 });
    F.rod([x, g - 0.05, 0], [x, g - 0.17, 0.03], 0.014, C.schwarz, { seg: 8 });
    F.rod([x - 0.05, g - 0.18, 0.03], [x + 0.05, g - 0.18, 0.03], 0.019, C.rot, { seg: 10, caps: true });
  }
}

/** Halbe Breite der Hülle in der Höhe h (0 Mund … 1 Scheitel): unten schlank, oben rund. */
const KURVE = [[0, 0.6], [0.06, 0.86], [0.16, 1.32], [0.28, 1.86], [0.42, 2.34], [0.55, 2.62], [0.66, 2.7], [0.77, 2.55], [0.86, 2.14], [0.93, 1.5], [0.975, 0.86], [1, 0]];
export function halbeBreite(h) {
  let i = 0;
  while (i < KURVE.length - 2 && KURVE[i + 1][0] < h) i++;
  const [a, b, c, d] = [KURVE[Math.max(0, i - 1)], KURVE[i], KURVE[i + 1], KURVE[Math.min(KURVE.length - 1, i + 2)]];
  const u = (h - b[0]) / (c[0] - b[0]);
  // (Steigungen je Höhe, damit die Kurve durch ungleich weite Punkte glatt läuft; am Scheitel fällt sie steil)
  const [m0, m1] = [((c[1] - a[1]) / (c[0] - a[0])) * (c[0] - b[0]), ((d[1] - b[1]) / (d[0] - b[0])) * (c[0] - b[0])];
  return Math.max(0, (2 * u ** 3 - 3 * u * u + 1) * b[1] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * c[1] + (u ** 3 - u * u) * m1);
}
/** Reihe i von n als Höhe 0 … 1: oben, wo die Kuppel flach wird, stehen sie enger. */
const hoehe = (i, n) => Math.sin(((i / n) * Math.PI) / 2) * 0.55 + (i / n) * 0.45;

/**
 * Die Hülle aus zwölf Bahnen, jede wölbt sich zwischen ihren Nähten nach außen. teil: b.F oder, leuchtend, b.L. farbe(Reihe, Bahn, Höhe).
 * innen: die Innenseite (ein wenig kleiner, sie schaut nach innen).
 */
function bahnen(teil, farbe, { reihen = 34, je = 4, innen = false, k = 1 } = {}) {
  const { mund, oben } = HUELLE;
  const seg = 12 * je;
  const ringe = Array.from({ length: reihen + 1 }, (_r, i) => {
    const h = hoehe(innen ? reihen - i : i, reihen);
    const r = halbeBreite(h) * k * (innen ? 0.985 : 1);
    return Array.from({ length: seg }, (_, j) => {
      const a = Math.PI - (j / seg) * TAU;
      const bauch = 1 + 0.045 * Math.sin(((j % je) / je) * Math.PI) * Math.min(1, h * 6);
      return new THREE.Vector3(Math.sin(a) * r * bauch, mund + (oben - mund) * h, Math.cos(a) * r * bauch);
    });
  });
  haut(teil, ringe, (i, j) => farbe(innen ? reihen - 1 - i : i, Math.floor(j / je), hoehe((innen ? reihen - 1 - i : i) + 0.5, reihen)), (i) => new THREE.Vector3(0, ringe[i][0].y - 1, 0));
}
/** Bunt im Kreis herum und dabei nach oben gewunden; unten eine Schürze, oben eine Kappe. */
const muster = (h, bahn) => (h < 0.045 ? C.marine : h > 0.955 ? C.gelb : BUNT[(bahn + Math.floor(h * 9)) % BUNT.length]);

export function huelle(b) {
  if (b.lod) {
    bahnen(b.F, (i, j, h) => muster(h, j), { reihen: 11, je: 1, k: 0.97 });
    return;
  }
  bahnen(b.F, (i, j, h) => muster(h, j));
  bahnen(b.F, (i, j, h) => mix(muster(h, j), C.licht, 0.25), { reihen: 14, je: 2, innen: true });
  // ein Reif am Mund und die Nähte als Bänder
  b.F.torus(0, HUELLE.mund, 0, HUELLE.r0, 0.016, C.schwarz, { seg: 36, tube: 6 });
}
/** Dieselbe Hülle bei Nacht von innen beleuchtet: unten hell, oben dunkler. */
export function huelleGlut(b) {
  bahnen(b.L, (i, j, h) => mix(mix(muster(h, j), C.gelb, 0.32 * (1 - h)), 0x14121a, 0.12 + 0.6 * h * h), { k: 1.004, reihen: 26 });
}
/** Die Flamme, 1 m hoch, Fuß im Ursprung: außen orange, innen gelb und weiß. */
export function flamme(b) {
  const { L } = b;
  for (const [r, h, col] of [[0.105, 1, C.orange], [0.08, 0.74, C.gelb], [0.05, 0.46, C.weiss]]) {
    L.lathe(0, 0, 0, [[r * 0.55, 0], [r * 0.95, h * 0.14], [r, h * 0.3], [r * 0.8, h * 0.55], [r * 0.4, h * 0.82], [0, h]], col, { seg: 14, flat: true });
  }
}

// --- Die Ballons am Himmel -------------------------------------------------------------------------------------------------------------
/** Ein kleiner Korb mit Seilen unter einem Ballon: y – seine Oberkante, zum – Höhe des Munds, r – dessen halbe Breite. */
function kleinerKorb(F, y, zum, r) {
  F.rbox(0, y - 1.05, 0, 1.4, 1.05, 1.1, 0.16, C.weide, { seg: 2, bottom: true });
  F.box(0, y - 0.03, 0, 1.46, 0.1, 1.16, C.leder);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.rod([sx * 0.62, y, sz * 0.46], [sx * r * 0.72, zum, sz * r * 0.72], 0.03, C.metall, { seg: 5 });
}
/** Farben je Art, T: die Fläche (b.F am Tag, b.L in der Nacht). Der Ursprung ist die Mitte des Ballons. */
const HIMMEL = {
  /** Die Zuckerdose: rund und weiß, mit zwei Henkeln, Deckel und Löffel (8:19). */
  dose(F, T, f, b) {
    const prof = [[0.9, -3.6], [1.9, -3.2], [3.3, -2.0], [3.9, -0.5], [3.75, 0.8], [3.2, 1.7], [3.05, 1.95]];
    T.lathe(0, 0, 0, prof, [C.weiss, C.weiss, C.weiss, C.weiss, C.weiss, C.tuerkis].map(f), { seg: 40, top: false });
    T.lathe(0, 1.95, 0, [[3.3, 0], [3.3, 0.22], [2.7, 0.95], [1.5, 1.5], [0.4, 1.68]], [C.tuerkis, C.weiss, C.weiss, C.weiss].map(f), { seg: 40, bottom: true });
    T.ball(0, 4.05, 0, 0.62, f(C.tuerkis), { ws: 20, hs: 12 });
    // ZUCKER, Buchstabe für Buchstabe rund um den Bauch und vor seiner dicksten Stelle (3,9 m); darunter ein blauer Streifen
    for (const [i, c] of [...'ZUCKER'].entries()) b.at(0, -0.72, 0, (i - 2.5) * 0.3, () => leuchtschrift(b, c, 0, 0, 3.93, 1.05, f(C.blau), { teil: T, dick: 0.1 }));
    T.lathe(0, 0, 0, [[2.72, -2.56], [3.0, -2.3]], f(C.tuerkis), { seg: 40, top: false });
    // Henkel: offene Bögen an den Seiten, beide Enden stecken in der Wand; im Deckel steckt der Löffel
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
      const p = (k) => { const a = -2.25 + (4.5 * k) / 12; return [s * (4 + 1.3 * Math.cos(a)), 0.1 + 1.45 * Math.sin(a), 0]; };
      T.rod(p(i), p(i + 1), 0.2, f(C.tuerkis), { seg: 10, caps: true });
      if (i) T.ball(...p(i), 0.2, f(C.tuerkis), { ws: 10, hs: 8 });
    }
    T.rod([1.9, 2.6, 0.6], [3.3, 5.2, 1.0], 0.13, f(C.metall), { seg: 8, caps: true });
    T.ball(3.42, 5.42, 1.03, 0.34, f(C.metall), { ws: 14, hs: 8, sx: 0.8, sz: 0.5 });
    kleinerKorb(F, -5.1, -3.6, 0.9);
  },
  /** Der Schraubendreher: oben der dicke Griff, unten die Klinge (9:52). */
  schrauber(F, T, f) {
    T.lathe(0, 0, 0, [[1.25, 0.4], [1.9, 0.75], [2.05, 1.6], [1.75, 2.2], [2.15, 3.2], [2.3, 5.0], [2.05, 6.6], [1.2, 7.5], [0.2, 7.75]], [C.rot, C.rot, C.gelb, C.gelb, C.rot, C.rot, C.rot, C.gelb].map(f), { seg: 30 });
    // Rippen am Griff: Sie folgen seiner Wölbung, sind an den Enden rund und liegen halb in ihm
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6 + 0.26;
      const p = [[2.02, 3.5], [2.15, 5], [1.98, 6.1]].map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]);
      for (const [k, q] of p.entries()) {
        T.ball(...q, 0.27, f(C.marine), { ws: 12, hs: 8 });
        if (k) T.rod(p[k - 1], q, 0.27, f(C.marine), { seg: 12 });
      }
    }
    T.lathe(0, -5.2, 0, [[0.62, 0], [0.62, 5.7]], f(C.metall), { seg: 22 });
    const n = [[-0.62, -5.2], [-1.0, -6.0], [-1.0, -7.2], [1.0, -7.2], [1.0, -6.0], [0.62, -5.2]];
    T.extrude(n, -0.26, 0.26, f(C.metall));
    kleinerKorb(F, -8.7, -7.2, 0.6);
  },
  rund: (farben) => (F, T, f) => {
    const seg = 48;
    const reihen = 22;
    const ringe = Array.from({ length: reihen + 1 }, (_r, i) => Array.from({ length: seg }, (_, j) => {
      const h = hoehe(i, reihen);
      const a = Math.PI - (j / seg) * TAU;
      const r = halbeBreite(h) * 1.4 * (1 + 0.04 * Math.sin(((j % 4) / 4) * Math.PI));
      return new THREE.Vector3(Math.sin(a) * r, -5.4 + 10.7 * h, Math.cos(a) * r);
    }));
    haut(T, ringe, (i, j) => f(farben(hoehe(i + 0.5, reihen), Math.floor(j / 4))), (i) => new THREE.Vector3(0, ringe[i][0].y - 1, 0));
    kleinerKorb(F, -7.1, -5.4, 0.84);
  },
};
/** Was am Himmel fährt: Form, Ort um den Korb in der Höhe (x, y über der Wiese, z), Takt, dreh – wohin er schaut (rad). */
export const AM_HIMMEL = {
  dose: { bau: HIMMEL.dose, ort: [15, 26, -52], takt: 0, dreh: -0.26 },
  schrauber: { bau: HIMMEL.schrauber, ort: [-44, 29, -40], takt: 2 },
  streifen: { bau: HIMMEL.rund((h, j) => (j % 2 ? C.weiss : C.blau)), ort: [-34, 21, -92], takt: 4 },
  ringe: { bau: HIMMEL.rund((h) => [C.gruen, C.gelb][Math.floor(h * 6) % 2]), ort: [33, 34, -98], takt: 1 },
  raute: { bau: HIMMEL.rund((h, j) => (Math.floor(h * 8 + j) % 3 ? C.lila : C.orange)), ort: [3, 30, -120], takt: 3 },
};
const NACHT = (c) => mix(c, 0x14121a, 0.42);
/** Baut einen davon: { tag, nacht } – bei Nacht leuchtet die Hülle. */
export const himmelsBallon = (name, nacht) => (b) => AM_HIMMEL[name].bau(b.F, nacht ? b.L : b.F, nacht ? NACHT : (c) => c, b);

// --- Die Wiese --------------------------------------------------------------------------------------------------------------------------
function wiese(b) {
  const { F, L } = b;
  const near = !b.lod;
  const { w, d, boden } = WIESE;
  const X = w / 2;
  F.rbox(0, 0, 0, w, boden, d, 0.3, C.gras, { seg: near ? 5 : 1, rasen: true });
  if (near) {
    // Büschel, wo keiner steht: am Rand und hinten
    for (let i = 0; i < 74; i++) {
      const [u, v] = [Math.sin(i * 12.9898) * 43758.5453, Math.sin(i * 78.233) * 24634.6345].map((q) => q - Math.floor(q));
      const x = (u - 0.5) * (w - 0.3);
      const z = (v - 0.5) * (d - 0.3);
      if (Math.abs(x) < X - 0.45 && z > -1.25 && (Math.abs(x - KORB.x) < 1.1 ? Math.abs(z - KORB.z) < 0.85 : z < 2.0)) continue;
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26 + i;
        F.rod([x + 0.02 * Math.sin(a), boden - 0.01, z + 0.02 * Math.cos(a)], [x + 0.05 * Math.sin(a), boden + 0.07 + 0.03 * Math.sin(i + k), z + 0.05 * Math.cos(a)], 0.009, k % 2 ? C.gras : C.grasDunkel, { seg: 4, r1: 0.001 });
      }
      if (i % 4 === 0) F.ball(x, boden + 0.075, z, 0.018, i % 8 ? C.weiss : C.gelb, { ws: 7, hs: 5 });
    }
  } else {
    // (von Weitem steht hier auch der Ballon)
    b.at(KORB.x, boden, KORB.z, 0, () => {
      korb(b);
      brenner(b);
      huelle(b);
    });
  }
  // das Schild auf zwei Pfosten, daran eine Kette aus Wimpeln
  const S = SCHILD;
  for (const s of [-1, 1]) F.cyl(S.x + s * (S.w / 2 - 0.12), 0, S.z, 0.06, 0.05, S.y + S.h + 0.12, C.dunkel, { seg: near ? 12 : 5 });
  F.rbox(S.x, S.y, S.z + 0.07, S.w, S.h, 0.07, 0.03, C.marine, { seg: near ? 2 : 1, bottom: true });
  if (near) {
    for (const y of [S.y + 0.035, S.y + S.h - 0.053]) F.box(S.x, y, S.z + 0.106, S.w - 0.1, 0.018, 0.004, C.hell, { skip: 'bk' });
    const n = 9;
    const p = (i) => [S.x - S.w / 2 + 0.12 + ((S.w - 0.24) * i) / n, S.y - 0.05 - 0.22 * Math.sin((i / n) * Math.PI), S.z + 0.05];
    for (let i = 0; i < n; i++) {
      const [a, c] = [p(i), p(i + 1)];
      F.rod(a, c, 0.006, C.seil, { seg: 4 });
      F.extrude([[c[0] - 0.02, c[1] - 0.004], [a[0] + 0.02, a[1] - 0.004], [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.26]].reverse(), S.z + 0.047, S.z + 0.053, BUNT[i % BUNT.length], { caps: 'fb' });
    }
    // der Lüfter, mit dem man die Hülle aufbläst
    b.at(2.55, boden, -1.05, -0.5, () => {
      for (const sx of [-1, 1]) for (const z of [-0.16, 0.16]) F.rod([sx * 0.3, 0, z], [sx * 0.27, 0.42, 0], 0.02, C.metall, { seg: 8 });
      b.xf([0, 0.44, 0], [Math.PI / 2, 0, 0], 1, () => {
        F.lathe(0, -0.09, 0, [[0.3, 0], [0.33, 0.02], [0.33, 0.16], [0.3, 0.18]], C.rot, { seg: 30, top: false });
        F.lathe(0, 0.09, 0, [[0.3, 0], [0.31, -0.18]], C.schwarz, { seg: 30, top: false });
        for (let i = 0; i < 4; i++) F.rod([0, 0, 0], [Math.sin((i * TAU) / 4 + 0.4) * 0.27, 0.02, Math.cos((i * TAU) / 4 + 0.4) * 0.27], 0.03, C.hell, { seg: 6 });
        F.cyl(0, -0.03, 0, 0.06, 0.06, 0.08, C.schwarz, { seg: 14, bottom: true });
        for (let i = 1; i < 5; i++) F.torus(0, 0.09, 0, i * 0.065, 0.005, C.metall, { seg: 26, tube: 5 });
      });
    });
  }
  leuchtschrift(b, 'BALLONFAHRT', S.x, S.y + 0.135, S.z + 0.108, 0.29, C.licht, { dick: 0.1 });
  if (near) for (const s of [-1, 1]) L.ball(S.x + s * (S.w / 2 - 0.12), S.y + S.h + 0.17, S.z, 0.065, C.licht, { ws: 12, hs: 8, flat: true });
  // (so hoch wie der Ballon, der darauf steht: von Weitem gehört er dazu, aus der Nähe baut ihn world/xxl/ballon.js)
  return { w, d, h: boden + HUELLE.oben, steht: { breit: w, tief: d, rand: 0.6 }, fleck: [w + 0.4, d + 0.4] };
}

/** Parkschild vor der Lücke, unter dem P: ein Ballon (platzladen.js parkschild). */
export function ballonZeichen(b, y) {
  const platte = (pts, col, z = 0) => b.F.extrude(pts, 0.045 + z, 0.062 + z, col, { caps: 'f' });
  const m = y + 0.24;
  const n = 26;
  const form = (k) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const s = Math.sin(a);
    return [k * 0.135 * Math.cos(a) * (s < 0 ? 1 - 0.32 * s * s : 1), m + (s < 0 ? 0.165 : 0.125) * s];
  });
  platte(form(1), C.rot);
  platte(form(0.42), C.gelb, 0.004);
  platte([[-0.04, m - 0.26], [0.04, m - 0.26], [0.045, m - 0.2], [-0.045, m - 0.2]], C.dunkel);
  for (const s of [-1, 1]) platte([[s * 0.037 - 0.005, m - 0.2], [s * 0.037 + 0.005, m - 0.2], [s * 0.05 + 0.005, m - 0.15], [s * 0.05 - 0.005, m - 0.15]], C.dunkel);
}

/** Meldet die Wiese mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const ballonwiese = (prop) => prop('platzBallon', 'market', wiese, { tints: [0xffffff] });
