// Baumarten der Gegenden (24.12.2026, der Besitzer: „Ich genieße es richtig, wenn … auch die Waldstücke nicht immer
// gleich aussehen.“): Kiefer, Buche, Birke, Lärche, Weide, Kopfweide, Säule (Pyramidenpappel, Zypresse, Wacholder),
// Pinie, Olivenbaum, Palme, Obstbaum, Kaktus und das tote Holz der Fichten im Harz. Welche wo wächst, sagt
// xxl/gegend.js, gepflanzt wird in xxl/forest.js.
//
// Gebaut wie Laubbaum und Fichte der Landschaft (baeume.js): runde Büschel und Quirle mit geteilten Ecken, Farben je
// Ecke, drei Formen (nah, mittel, fern) in einer Geometrie. Jede Art erkennt man an ihrem Umriss und am Stamm, nicht am
// Laub allein: die Kiefer am roten Stamm unter der hohen Krone, die Buche am glatten grauen, die Birke am weißen.
// Kein eigenes Material, keine Textur: Alle teilen sich Stoff und Wind der übrigen Pflanzen (wind.js).
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, tube, fuse, formen, tone, paint } from './shapes.js';
import { FOOT, BLATT, angleichen, bueschel, ecken, fuseRoh, girth, kugel, laub, quirl } from './baeume.js';
import { mulberry32, ohneWurf } from '../../util.js';
import { NADEL, RINDE } from '../../curve.js';

const TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const _c = new THREE.Color();
const linear = (hex) => _c.setHex(hex).toArray();

// --- Stämme und Äste ----------------------------------------------------------------------------------------------
/**
 * Stamm als Schlauch durch punkte ([[x, y, z], …], der erste FOOT unter dem Boden), Radius r0 am Fuß, r1 oben. farben:
 * [[Höhe, Hex], …] von unten nach oben (dazwischen gemischt); flecken: so viele dunkle Querstriche rundum (Birke).
 */
function schaft(punkte, r0, r1, { seg = 6, steps = 5, farben, flecken = 0, weich = RINDE, seed = 1, anlauf = 1.55 } = {}) {
  const g = tube(punkte, r0, { r1, seg, steps, col: 0xffffff, ao: 0, weich });
  const teile = [faerbe(g, farben)];
  if (anlauf > 1) teile.push(faerbe(rod(r0 * anlauf, r0, 0.55, { at: [punkte[0][0], -0.2, punkte[0][2]], seg, col: 0xffffff, ao: 0, weich }), farben));
  if (flecken) {
    // dunkle Querstriche: schmale, kurze Bänder dicht auf der Rinde, jedes ein Stück um den Stamm herum
    const rnd = mulberry32(seed);
    const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => new THREE.Vector3(...p)));
    for (let i = 0; i < flecken; i++) {
      const t = 0.12 + (0.72 * (i + rnd() * 0.7)) / flecken;
      const p = kurve.getPointAt(t);
      const r = (r0 + (r1 - r0) * t) * 1.03;
      teile.push(strich([p.x, p.y, p.z], r, rnd() * TAU, 1.3 + rnd() * 1.2, 0.08 + rnd() * 0.09));
    }
  }
  return teile;
}
/** Dunkler Querstrich auf einem Stamm: ein Stück Mantel um p (Radius r) ab dem Winkel a, w weit herum, h hoch. */
function strich(p, r, a, w, h) {
  const pos = [];
  const nrm = [];
  const idx = [];
  const n = 2;
  for (let j = 0; j <= n; j++) {
    const b = a + (w * j) / n;
    // an den Enden spitz
    const k = j === 0 || j === n ? 0.15 : 1;
    for (const s of [-1, 1]) {
      pos.push(p[0] + Math.sin(b) * r, p[1] + s * h * k, p[2] + Math.cos(b) * r);
      nrm.push(Math.sin(b), 0, Math.cos(b));
    }
  }
  for (let j = 0; j < n; j++) idx.push(j * 2, j * 2 + 2, j * 2 + 1, j * 2 + 1, j * 2 + 2, j * 2 + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return paint(g, PAL.rindeStrich, { ao: 0, weich: false });
}
/** Farbe je Ecke aus der Höhe: farben [[y, Hex], …]. */
function faerbe(g, farben) {
  const P = g.attributes.position;
  const C = g.attributes.color;
  const L = farben.map(([y, hex]) => [y, linear(hex)]);
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    let k = 0;
    while (k < L.length - 2 && y > L[k + 1][0]) k++;
    const [y0, a] = L[k];
    const [y1, b] = L[Math.min(k + 1, L.length - 1)];
    const t = y1 > y0 ? clamp01((y - y0) / (y1 - y0)) : 0;
    C.setXYZ(i, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }
  return g;
}
/** Ast von from in das Büschel e hinein (er endet darin, siehe baeume.js gabel). */
const ast = (from, e, r, farben, tief = 0.72) => {
  const to = [from[0] + (e.c[0] - from[0]) * tief, e.c[1] - e.u * 0.3, from[2] + (e.c[2] - from[2]) * tief];
  return faerbe(tube([from, to], r, { r1: r * 0.5, seg: 4, steps: 1, col: 0xffffff, ao: 0, weich: RINDE }), farben);
};

/** Büschel als Kurzschrift: Mitte, Radien, Höhe darüber und darunter, Saat. */
const B = (x, y, z, rx, rz, h, u, seed) => ({ c: [x, y, z], r: [rx, rz], h, u, seed });

/**
 * Krone der Fernform: höchstens n Büschel. Immer die zwei, die zusammen am wenigsten größer werden, wachsen zu einem, das
 * beide umhüllt. Aus 300 m Entfernung sieht man keins mehr einzeln, jedes kostet aber acht Dreiecke in jedem Baum bis zum
 * Horizont.
 */
function buendel(liste, n) {
  const L = liste.map((e) => ({ ...e }));
  const inhalt = (e) => e.r[0] * e.r[1] * (e.h + e.u);
  const huelle = (a, b) => {
    const r = [];
    const c = [0, 0, 0];
    for (const [k, i] of [[0, 0], [2, 1]]) {
      const lo = Math.min(a.c[k] - a.r[i], b.c[k] - b.r[i]);
      const hi = Math.max(a.c[k] + a.r[i], b.c[k] + b.r[i]);
      c[k] = (lo + hi) / 2;
      r[i] = (hi - lo) / 2;
    }
    const unten = Math.min(a.c[1] - a.u, b.c[1] - b.u);
    const oben = Math.max(a.c[1] + a.h, b.c[1] + b.h);
    c[1] = (unten + oben) / 2;
    return { c, r, h: (oben - unten) / 2, u: (oben - unten) / 2, seed: a.seed };
  };
  while (L.length > n) {
    let beste = null;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const e = huelle(L[i], L[j]);
      const mehr = inhalt(e) - inhalt(L[i]) - inhalt(L[j]);
      if (!beste || mehr < beste.mehr) beste = { mehr, i, j, e };
    }
    L.splice(beste.j, 1);
    L[beste.i] = beste.e;
  }
  return L;
}
/** Krone aus Büscheln in der gewünschten Stufe (−1 ganz nah, 0 nah, 1 mittel, 2 fern), gefärbt wie das Laub der Landschaft. */
function krone(liste, stufe, { col, y0, y1, c, R, nadel = false, ...o }) {
  const g = laub(fuseRoh(liste.map((e) => bueschel(e, stufe, ecken(stufe)))), { col, y0, y1, c, R, ...BLATT, ...o });
  if (nadel) nadeln(g);
  return g;
}
/** Laub, an dem der Shader Nadeln erkennt (curve.js NADEL). */
function nadeln(g) {
  const P = g.attributes.position;
  const w = paint(new THREE.BufferGeometry().setAttribute('position', P).setAttribute('normal', g.attributes.normal), 0xffffff, { ao: 0, weich: NADEL }).attributes.cwForm;
  g.setAttribute('cwForm', w);
  return g;
}

// --- Die Arten ----------------------------------------------------------------------------------------------------
// Kiefer (Waldkiefer): hoher, kahler Stamm, unten grau, oben rotbraun, darüber eine lockere Krone aus flachen Schirmen
const KIEFER = {
  punkte: [[0, -FOOT, 0], [0.12, 2.8, 0.05], [-0.05, 5.6, 0.12], [0.14, 8.6, 0.02]],
  farben: [[0.4, PAL.rindeKiefer[0]], [2.6, PAL.rindeKiefer[0]], [4.8, PAL.rindeKiefer[1]]],
  krone: [
    B(0.2, 9.2, 0.05, 1.38, 1.28, 1.15, 1.0, 3), B(1.14, 8.3, 0.48, 1.26, 1.16, 1.02, 0.82, 5), B(-1.06, 8.4, -0.33, 1.3, 1.2, 1.04, 0.84, 7),
    B(0.3, 8.15, -1.14, 1.2, 1.12, 0.98, 0.8, 11), B(-0.48, 7.8, 1.06, 1.18, 1.1, 0.96, 0.76, 13), B(1.14, 7.2, -0.62, 0.92, 0.86, 0.74, 0.56, 17),
    B(-1.08, 6.75, 0.2, 0.8, 0.76, 0.64, 0.48, 19),
  ],
  c: [0.05, 8.3, 0], R: [2.5, 2.3, 2.4],
};
// Buche: glatter, silbergrauer Stamm, bis zur halben Höhe ohne Ast, darüber eine hohe, helle Krone
const BUCHE = {
  punkte: [[0, -FOOT, 0], [-0.07, 2.2, 0.06], [0.07, 4.7, -0.02], [0.02, 7.2, 0.06]],
  farben: [[0, PAL.rindeBuche[0]], [3.5, PAL.rindeBuche[1]]],
  krone: [
    B(-1.62, 6.05, 0.55, 1.62, 1.52, 1.45, 1.05, 3), B(1.6, 6.25, -0.55, 1.7, 1.55, 1.5, 1.1, 5), B(0.5, 6.1, 1.66, 1.58, 1.46, 1.45, 1.05, 7),
    B(-0.6, 6.7, -1.55, 1.68, 1.52, 1.6, 1.25, 11), B(-1.05, 7.95, 0.4, 1.6, 1.56, 1.5, 1.3, 13), B(1.2, 8.0, 0.4, 1.5, 1.52, 1.45, 1.3, 23),
    B(0.15, 9.15, -0.25, 1.48, 1.42, 1.4, 1.4, 17),
  ],
  c: [0, 7.4, 0], R: [3.3, 3.2, 3.2],
};
// Birke: schlanker weißer Stamm mit dunklen Querstrichen, darüber eine schmale, eiförmige Krone in Gelbgrün, deren Zweige
// hängen. Die Büschel greifen ineinander: Einzeln schwebend, jedes ringsum gleich hell, sahen sie aus wie ausgeschnittene
// Scheiben (Testfahrt 24.12.2026: „Ich glaube ich sehe hier flache 2D Bäume am Fahrbandrand.“)
const BIRKE = {
  punkte: [[0, -FOOT, 0], [0.13, 2.2, 0.05], [-0.03, 4.8, 0.15], [0.16, 8.1, 0.02]],
  farben: [[0.05, tone(PAL.rindeStrich, 1.5)], [0.7, tone(PAL.birch, 0.93)], [1.4, PAL.birch], [6, tone(PAL.birch, 0.97)]],
  krone: [
    B(-0.52, 4.5, 0.34, 0.84, 0.8, 0.85, 1.3, 3), B(0.56, 4.75, -0.3, 0.88, 0.84, 0.9, 1.35, 5), B(0.74, 5.75, 0.44, 1.0, 0.94, 1.05, 1.45, 7),
    B(-0.86, 5.95, -0.2, 1.02, 0.96, 1.1, 1.4, 11), B(0.1, 5.85, -0.82, 0.98, 0.94, 1.05, 1.4, 13), B(-0.22, 6.35, 0.72, 0.96, 0.92, 1.05, 1.3, 17),
    B(0.42, 7.2, -0.12, 0.94, 0.9, 1.0, 1.2, 19), B(-0.12, 7.95, 0.12, 0.76, 0.72, 0.95, 1.05, 23),
  ],
  c: [0, 6.1, 0.1], R: [1.8, 2.9, 1.8],
};
// Weide (Silberweide am Fluss): kurzer, schiefer Stamm, breite Krone, deren Zweige bis tief herunterhängen, silbergrün
const WEIDE = {
  punkte: [[0, -FOOT, 0], [0.18, 1.3, 0.02], [0.45, 3.4, -0.05]],
  farben: [[0, tone(PAL.trunk, 0.8)], [2.4, tone(PAL.trunk, 1.05)]],
  krone: [
    B(-1.95, 4.35, 0.7, 1.25, 1.2, 1.05, 2.55, 3), B(2.5, 4.45, -0.55, 1.3, 1.22, 1.05, 2.7, 5), B(1.15, 4.4, 1.95, 1.3, 1.22, 1.05, 2.6, 7),
    B(-0.75, 4.5, -1.9, 1.3, 1.22, 1.1, 2.5, 11), B(-0.8, 4.4, 1.9, 1.2, 1.15, 1.05, 2.35, 29), B(1.5, 4.5, -1.85, 1.24, 1.18, 1.05, 2.4, 31),
    B(-0.75, 5.7, 0.1, 1.55, 1.5, 1.25, 1.35, 13), B(1.35, 5.75, 0.2, 1.5, 1.46, 1.2, 1.35, 17), B(0.35, 6.5, -0.3, 1.3, 1.25, 1.05, 1.2, 19),
  ],
  c: [0.3, 4.6, 0], R: [3.4, 3.2, 3.2],
};
// Kopfweide: dicker, kurzer Stamm mit knorrigem Kopf, daraus ein Schopf aufrechter Ruten
const KOPFWEIDE = {
  punkte: [[0, -FOOT, 0], [0.05, 0.9, -0.03], [-0.03, 2.15, 0.02]],
  farben: [[0, tone(PAL.trunk, 0.78)], [2.1, tone(PAL.trunk, 1.0)]],
  krone: [
    B(0, 3.35, 0, 0.62, 0.6, 1.2, 1.0, 3), B(0.72, 3.05, 0.2, 0.52, 0.5, 1.05, 0.85, 5), B(-0.66, 3.1, 0.3, 0.52, 0.5, 1.05, 0.88, 7),
    B(0.15, 3.0, 0.75, 0.5, 0.5, 1.0, 0.85, 11), B(-0.12, 3.08, -0.74, 0.52, 0.5, 1.05, 0.88, 13), B(0.62, 2.95, -0.55, 0.46, 0.46, 0.95, 0.75, 17),
  ],
  c: [0, 3.0, 0], R: [1.25, 1.6, 1.25],
};
// Säule: schmal und hoch wie eine Flamme. In der Farbe der Instanz Pyramidenpappel, Zypresse oder (klein) Wacholder
const SAEULE = {
  punkte: [[0, -FOOT, 0], [0.02, 1.4, 0], [0, 3.2, 0.02]],
  farben: [[0, tone(PAL.trunk, 0.85)], [2, tone(PAL.trunk, 1.05)]],
  krone: [
    B(0.04, 2.2, 0.03, 0.86, 0.84, 1.7, 1.55, 3), B(-0.12, 3.95, 0.08, 0.96, 0.92, 1.75, 1.6, 5), B(0.12, 5.7, -0.06, 0.9, 0.88, 1.7, 1.6, 7),
    B(-0.05, 7.35, 0.02, 0.74, 0.72, 1.65, 1.5, 11), B(0.03, 8.75, 0, 0.46, 0.44, 1.5, 1.35, 13),
  ],
  c: [0, 5.2, 0], R: [1.15, 5.0, 1.15],
};
// Pinie: schräger Stamm, der sich oben in Äste teilt, darüber ein breiter, flacher Schirm
const PINIE = {
  punkte: [[0, -FOOT, 0], [0.2, 2.2, 0.06], [0.04, 4.4, -0.04], [0.36, 7.15, 0.05]],
  farben: [[0, tone(PAL.rindeKiefer[0], 0.95)], [4.5, tone(PAL.rindeKiefer[1], 0.95)]],
  krone: [
    B(0.35, 7.7, 0.05, 1.8, 1.72, 1.2, 0.8, 3), B(2.25, 7.1, 0.45, 1.5, 1.42, 1.02, 0.6, 5), B(1.2, 7.12, 2.0, 1.46, 1.4, 1.02, 0.6, 7),
    B(-0.95, 7.05, 1.85, 1.48, 1.4, 1.0, 0.6, 11), B(-1.75, 7.15, -0.05, 1.52, 1.44, 1.02, 0.6, 13), B(-0.65, 7.1, -1.85, 1.46, 1.4, 1.02, 0.6, 17),
    B(1.4, 7.08, -1.7, 1.48, 1.42, 1.0, 0.6, 19),
  ],
  c: [0.3, 6.6, 0], R: [3.8, 2.3, 3.7],
};
// Olivenbaum: niedrig, knorriger Doppelstamm, kleine silbergrüne Büschel
const OLIVE = {
  punkte: [[0, -FOOT, 0], [0.22, 0.6, 0.06], [0.1, 1.2, -0.08], [0.55, 2.1, 0.1]],
  farben: [[0, PAL.rindeOlive[0]], [1.8, PAL.rindeOlive[1]]],
  krone: [
    B(1.05, 2.45, 0.25, 0.98, 0.92, 0.8, 0.72, 3), B(-0.95, 2.4, -0.2, 1.0, 0.94, 0.82, 0.72, 5), B(0.15, 2.5, 1.0, 0.94, 0.9, 0.78, 0.68, 7),
    B(0.1, 2.6, -1.0, 0.96, 0.9, 0.8, 0.7, 11), B(0.05, 3.2, 0.05, 1.05, 1.0, 0.8, 0.75, 13),
  ],
  c: [0.05, 2.7, 0], R: [2.0, 1.4, 1.95],
};
// Obstbaum: kurzer, unten gekalkter Stamm, breite offene Krone, Äpfel
const OBST = {
  punkte: [[0, -FOOT, 0], [0.05, 0.8, 0.02], [-0.02, 1.9, 0.03]],
  farben: [[0, PAL.chalk], [0.95, PAL.chalk], [1.06, tone(PAL.trunk, 0.95)], [2, tone(PAL.trunk, 1.1)]],
  krone: [
    B(-0.95, 2.5, 0.35, 0.98, 0.94, 0.85, 0.74, 3), B(1.0, 2.55, -0.25, 1.0, 0.95, 0.88, 0.76, 5), B(0.2, 2.5, 1.0, 0.94, 0.9, 0.84, 0.72, 7),
    B(-0.15, 2.6, -0.98, 0.98, 0.92, 0.86, 0.74, 11), B(0.02, 3.25, 0.05, 1.05, 1.0, 0.85, 0.8, 13),
  ],
  c: [0, 2.75, 0], R: [2.0, 1.45, 1.95],
};

/** Büschel der Kronen je Art (für den Prüfstand). */
export const KRONEN = Object.fromEntries(Object.entries({ kiefer: KIEFER, buche: BUCHE, birke: BIRKE, weide: WEIDE, kopfweide: KOPFWEIDE, saeule: SAEULE, pinie: PINIE, olive: OLIVE, obst: OBST }).map(([k, A]) => [k, A.krone]));

/** Laubfarben [unten, oben] je Art (für den Prüfstand). */
export const FARBEN = {
  kiefer: [tone(PAL.conifer[1], 1.3), tone(PAL.conifer[0], 1.75, 0.8)],
  buche: [tone(PAL.crown[1], 0.98), tone(PAL.crown[3], 1.22)],
  birke: [tone(PAL.birkenlaub[0], 0.82), PAL.birkenlaub[1]],
  laerche: [PAL.laerche[0], PAL.laerche[1]],
  weide: [PAL.weide[0], PAL.weide[1]],
  kopfweide: [PAL.weide[0], PAL.weide[1]],
  saeule: [tone(PAL.crown[0], 0.95), tone(PAL.crown[3], 1.0)],
  pinie: [PAL.pinie[0], PAL.pinie[1]],
  olive: [PAL.olive[0], PAL.olive[1]],
  obst: [tone(PAL.crown[2], 1.05), tone(PAL.crown[3], 1.15)],
};

// trockene Aststummel unter der Krone der Kiefer: [Höhe, Winkel, Länge]
const aststummel = [[4.9, 0.7, 0.5], [5.6, 3.6, 0.62], [6.1, 2.1, 0.45]].map(([y, a, l]) => faerbe(tube([[0, y, 0.09], [Math.sin(a) * l, y + 0.1, Math.cos(a) * l + 0.09]], 0.045, { r1: 0.012, seg: 3, steps: 1, col: 0xffffff, ao: 0, weich: RINDE }), [[0, tone(PAL.rindeKiefer[0], 1.12)], [9, tone(PAL.rindeKiefer[0], 1.12)]]));

/** Baum aus Stamm, Ästen und Büscheln. aeste: [[Büschel, Höhe am Stamm, Radius], …]; o: Zutaten der Nahform und der Farbe. */
function baum(name, A, r0, r1, aeste, o = {}) {
  const top = A.punkte[A.punkte.length - 1];
  const kurve = new THREE.CatmullRomCurve3(A.punkte.map((p) => new THREE.Vector3(...p)));
  const amStamm = (y) => {
    // (Punkt des Stamms auf der Höhe y)
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const m = (lo + hi) / 2;
      if (kurve.getPointAt(m).y < y) lo = m;
      else hi = m;
    }
    const p = kurve.getPointAt((lo + hi) / 2);
    return [p.x, p.y, p.z];
  };
  const y0 = Math.min(...A.krone.map((e) => e.c[1] - e.u));
  const y1 = Math.max(...A.krone.map((e) => e.c[1] + e.h));
  const licht = { col: FARBEN[name], y0, y1, c: A.c, R: A.R, nadel: o.nadel, ...o.laub };
  // (gröber: ein gerader Stab vom Fuß bis in die Krone, seine Mitte dort, wo der Stamm steht)
  const stab = (seg) => {
    const g = rod(r0 * 1.12, r1 * 1.12, top[1] + (o.kopf ?? 0) + FOOT, { at: [0, -FOOT, 0], seg, col: 0xffffff, ao: 0, weich: o.rinde ?? RINDE });
    const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setXYZ(i, P.getX(i) + top[0], P.getY(i), P.getZ(i) + top[2]);
    g.computeVertexNormals();
    return faerbe(g, A.farben);
  };
  const nah = (stufe) => fuse(
    schaft(A.punkte, r0, r1, { farben: A.farben, weich: o.rinde ?? RINDE, seg: o.seg ?? 6, steps: o.steps ?? 5, flecken: o.flecken, seed: 29, anlauf: o.anlauf }),
    aeste.map(([k, y, r]) => ast(amStamm(y), A.krone[k], r, A.farben)),
    o.dazu ? o.dazu(A) : [],
    krone(A.krone, stufe, licht),
  );
  return {
    fein: () => nah(-1),
    nah: () => nah(0),
    mitte: () => fuse(stab(4), krone(A.krone, 1, licht)),
    fern: () => fuse(stab(3), krone(buendel(A.krone, o.fern ?? 5), 2, licht)),
    mitte0: A.c,
  };
}

// --- Kegel: Lärche ------------------------------------------------------------------------------------------------
// [Fuß y, Höhe, Radius, Lappen] wie die Fichte, aber schlanker, lichter (tiefe Kerben) und hellgrün
const LAERCHE = [[1.7, 1.9, 1.95, 6], [2.9, 1.9, 1.75, 6], [4.15, 1.8, 1.48, 6], [5.4, 1.75, 1.18, 5], [6.65, 1.65, 0.86, 5], [7.85, 1.65, 0.54, 5]];
const LAERCHE_M = [0, 4.9, 0];
function kegel(quirle, col, { kerbe, droop, lappen = null, fern = false, spitze = false, seed = 23 }) {
  const rnd = mulberry32(seed);
  return quirle.map((q, i) => {
    const qq = lappen ? [q[0], q[1], (q[2] * girth(q[3])) / girth(lappen), lappen] : q;
    const { g } = quirl(qq, i, { rnd, jitter: 1, kerbe, droop, fern, spitze });
    const k = 0.9 + (0.1 * i) / (quirle.length - 1);
    const p = paint(g, col, { ao: 0.16, under: 0.24, y0: q[0] - 0.3, y1: q[0] + q[1], weich: lappen ? 0.94 : NADEL });
    const c = p.attributes.color;
    for (let v = 0; v < c.count; v++) c.setXYZ(v, c.getX(v) * k, c.getY(v) * k, c.getZ(v) * k);
    return kugel(p, LAERCHE_M, [2.1, 5.0, 2.1], 0.35);
  });
}
const laercheStamm = [[0, tone(PAL.trunk, 0.86)], [4, tone(PAL.trunk, 1.08)]];
const laerche = {
  nah: () => fuse(schaft([[0, -FOOT, 0], [0.05, 3, 0.03], [0, 8.2, 0]], 0.26, 0.05, { farben: laercheStamm, seg: 5, steps: 3 }), kegel(LAERCHE, FARBEN.laerche, { kerbe: 0.46, droop: 0.24 })),
  mitte: () => fuse(faerbe(rod(0.27, 0.1, 6.5, { at: [0, -FOOT, 0], seg: 3, col: 0xffffff, ao: 0, weich: RINDE }), laercheStamm), kegel(LAERCHE, FARBEN.laerche, { kerbe: 0.46, droop: 0.24, lappen: 5, spitze: true })),
  fern: () => fuse(faerbe(rod(0.27, 0.1, 4, { at: [0, -FOOT, 0], seg: 3, col: 0xffffff, ao: 0, weich: RINDE }), laercheStamm), kegel(LAERCHE, FARBEN.laerche, { kerbe: 0.46, droop: 0.24, lappen: 4, fern: true, spitze: true })),
  mitte0: LAERCHE_M,
};

// --- Totes Holz: eine vom Borkenkäfer getötete Fichte -----------------------------------------------------------------
const TOT = [[0, PAL.rindeTot[0]], [6, PAL.rindeTot[1]]];
function stummel(n, seed, r) {
  const rnd = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 2.2 + (6.3 * (i + rnd() * 0.5)) / n;
    const a = i * 2.4 + rnd();
    const l = (1.25 - (y - 2) * 0.12) * (0.7 + rnd() * 0.5);
    out.push(faerbe(tube([[0, y, 0], [Math.sin(a) * l, y - l * 0.28, Math.cos(a) * l]], r, { r1: r * 0.25, seg: 3, steps: 1, col: 0xffffff, ao: 0, weich: RINDE }), TOT));
  }
  return out;
}
const totholz = {
  nah: () => fuse(schaft([[0, -FOOT, 0], [0.08, 3.4, -0.05], [-0.06, 6.4, 0.05], [0.1, 9.1, 0.03]], 0.24, 0.035, { farben: TOT, seg: 6, steps: 5 }), stummel(17, 7, 0.05)),
  mitte: () => fuse(faerbe(rod(0.26, 0.05, 9.4, { at: [0, -FOOT, 0], seg: 4, col: 0xffffff, ao: 0, weich: RINDE }), TOT), stummel(9, 7, 0.07)),
  fern: () => fuse(faerbe(rod(0.3, 0.08, 9.4, { at: [0, -FOOT, 0], seg: 3, col: 0xffffff, ao: 0, weich: RINDE }), TOT), stummel(4, 7, 0.1)),
  mitte0: [0, 5, 0],
};

// --- Palme --------------------------------------------------------------------------------------------------------
const PALME_STAMM = [[0, -FOOT, 0], [0.25, 2.6, 0.05], [0.32, 5.2, 0.02], [0.18, 7.4, 0]];
const PALME_HOLZ = [[0, PAL.rindePalme[0]], [6, PAL.rindePalme[1]]];
/** Ein Wedel: Rippe im Bogen, links und rechts eine gefaltete, zur Spitze schmale Fläche, darunter eine Unterseite. */
function wedel(a, len, steil, n, breit) {
  const pos = [];
  const nrm = [];
  const col = [];
  const idx = [];
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const dunkel = linear(PAL.palme[0]);
  const hell = linear(PAL.palme[1]);
  const ecke = (l, q, y, ny, f, k) => {
    pos.push(0.18 + ca * l - sa * q, 7.4 + y, sa * l + ca * q);
    const s = Math.sign(q) * 0.55;
    const N = new THREE.Vector3(ca * 0.25 - sa * s, ny, sa * 0.25 + ca * s).normalize();
    nrm.push(N.x, N.y, N.z);
    col.push(f[0] * k, f[1] * k, f[2] * k);
    return pos.length / 3 - 1;
  };
  let vor = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const l = len * (t - 0.14 * t * t);
    const y = steil * t - (steil + 1.55) * t * t;
    const w = breit * Math.sin(Math.PI * Math.min(0.94, 0.16 + 0.8 * t));
    const k = 0.72 + 0.28 * t;
    const r = [ecke(l, 0, y + 0.1, 1, hell, k), ecke(l, w, y - 0.18 - 0.1 * t, 0.9, hell, k * 0.92), ecke(l, -w, y - 0.18 - 0.1 * t, 0.9, hell, k * 0.92),
      ecke(l, w, y - 0.19 - 0.1 * t, -1, dunkel, 0.72), ecke(l, -w, y - 0.19 - 0.1 * t, -1, dunkel, 0.72)];
    if (vor) {
      const quad = (p, q, u, v) => idx.push(p, q, u, u, q, v);
      quad(vor[0], vor[1], r[0], r[1]);
      quad(vor[2], vor[0], r[2], r[0]);
      quad(vor[3], vor[4], r[3], r[4]);
    }
    vor = r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('cwForm', paint(new THREE.BufferGeometry().setAttribute('position', g.attributes.position).setAttribute('normal', g.attributes.normal), 0xffffff, { ao: 0, weich: 0.96 }).attributes.cwForm);
  g.setIndex(idx);
  return g;
}
const wedelKranz = (zahl, n, breit) => Array.from({ length: zahl }, (_, i) => wedel((i / zahl) * TAU + (i % 2) * 0.2, i % 2 ? 2.9 : 2.55, i % 2 ? 0.75 : 1.5, n, breit));
const palme = {
  nah: () => fuse(
    schaft(PALME_STAMM, 0.21, 0.15, { farben: PALME_HOLZ, seg: 6, steps: 6, anlauf: 1.5 }),
    [0, 1, 2].map((i) => rod(0.13, 0.13, 0.2, { seg: 5, caps: true, at: [0.18 + Math.sin(i * 2.1) * 0.2, 7.05, Math.cos(i * 2.1) * 0.2], col: PAL.rindePalme[0], ao: 0 })),
    wedelKranz(11, 4, 0.42),
  ),
  mitte: () => fuse(faerbe(rod(0.24, 0.16, 7.6, { at: [0.12, -FOOT, 0], seg: 4, col: 0xffffff, ao: 0, weich: RINDE }), PALME_HOLZ), wedelKranz(8, 2, 0.55)),
  fern: () => fuse(faerbe(rod(0.26, 0.18, 7.6, { at: [0.12, -FOOT, 0], seg: 3, col: 0xffffff, ao: 0, weich: RINDE }), PALME_HOLZ), wedelKranz(6, 2, 0.62)),
  mitte0: [0.18, 6.8, 0],
};

// --- Kaktus (Saguaro) ---------------------------------------------------------------------------------------------
function saeulenKaktus(seg, ringe) {
  const arm = (pts, r, oben) => {
    const g = tube(pts, r, { seg, steps: ringe, col: 0xffffff, ao: 0, weich: 0.96 });
    const kuppe = new THREE.SphereGeometry(r, seg, Math.max(2, ringe >> 1), 0, TAU, 0, Math.PI / 2).translate(...oben);
    return [g, paint(kuppe, 0xffffff, { ao: 0, weich: 0.96 })].map((q) => faerbe(q, [[0, PAL.kaktus[0]], [4.5, PAL.kaktus[1]]]));
  };
  return [
    arm([[0, -FOOT, 0], [0, 2, 0], [0, 4.7, 0]], 0.36, [0, 4.7, 0]),
    arm([[0.2, 1.9, 0], [0.95, 1.95, 0], [1.05, 2.5, 0], [1.05, 3.6, 0]], 0.24, [1.05, 3.6, 0]),
    arm([[-0.2, 2.5, 0], [-0.8, 2.55, 0.05], [-0.9, 3.0, 0.05], [-0.9, 3.75, 0.05]], 0.22, [-0.9, 3.75, 0.05]),
  ];
}
const kaktus = { nah: () => fuse(saeulenKaktus(7, 6)), mitte: () => fuse(saeulenKaktus(5, 4)), fern: () => fuse(saeulenKaktus(3, 3)), mitte0: [0, 2.6, 0] };

/** Äpfel dicht auf der Krone des Obstbaums. */
function aepfel(A) {
  const rnd = mulberry32(5);
  return Array.from({ length: 12 }, (_, i) => {
    const e = A.krone[i % 5];
    const a = Math.atan2(e.c[2], e.c[0]) + (rnd() - 0.5) * 2.2;
    const h = -0.45 + rnd() * 0.8;
    const q = Math.sqrt(Math.max(0, 1 - h * h)) * 0.92;
    const g = new THREE.OctahedronGeometry(0.13, 0).translate(e.c[0] + Math.cos(a) * e.r[0] * q, e.c[1] + h * (h > 0 ? e.h : e.u), e.c[2] + Math.sin(a) * e.r[1] * q);
    return paint(g, i % 4 ? PAL.apfel[0] : PAL.apfel[1], { ao: 0, weich: false });
  });
}

const BAU = {
  kiefer: baum('kiefer', KIEFER, 0.26, 0.12, [[1, 7.1, 0.07], [2, 7.0, 0.07], [3, 6.9, 0.06], [4, 6.5, 0.06], [5, 6.2, 0.05], [6, 5.8, 0.045]], { nadel: true, dazu: () => aststummel }),
  buche: baum('buche', BUCHE, 0.34, 0.18, [[0, 4.1, 0.12], [1, 4.4, 0.13], [2, 4.2, 0.12], [3, 4.7, 0.11]], { rinde: false }),
  birke: baum('birke', BIRKE, 0.18, 0.05, [[0, 3.2, 0.045], [1, 3.5, 0.05], [2, 3.8, 0.045], [3, 4.3, 0.04]], { rinde: false, flecken: 9, seg: 5, laub: { innen: 0.62, dunkel: 0.44, hell: 1.14 } }),
  weide: baum('weide', WEIDE, 0.46, 0.3, [[0, 2.2, 0.16], [1, 2.4, 0.17], [2, 2.5, 0.15], [3, 2.3, 0.15]], { anlauf: 1.45, steps: 3, kopf: 0.6 }),
  kopfweide: baum('kopfweide', KOPFWEIDE, 0.46, 0.4, [], { anlauf: 1.3, steps: 3, kopf: 0.45, fern: 4, dazu: () => [faerbe(paint(new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.72, 1).translate(0, 2.2, 0), 0xffffff, { ao: 0, weich: RINDE }), KOPFWEIDE.farben)] }),
  saeule: baum('saeule', SAEULE, 0.2, 0.12, [], { steps: 2, seg: 5 }),
  pinie: baum('pinie', PINIE, 0.33, 0.16, [[1, 5.2, 0.12], [2, 5.4, 0.11], [3, 5.1, 0.11], [4, 5.3, 0.12], [5, 5.0, 0.11], [6, 5.2, 0.11]], { nadel: true, kopf: 0.15 }),
  olive: baum('olive', OLIVE, 0.27, 0.12, [[0, 1.5, 0.12], [1, 0.9, 0.15], [2, 1.4, 0.1], [3, 1.3, 0.1]], { steps: 5, kopf: 0.3, laub: { innen: 0.35 } }),
  obst: baum('obst', OBST, 0.15, 0.1, [[0, 1.3, 0.07], [1, 1.35, 0.07], [2, 1.4, 0.06], [3, 1.3, 0.06]], { steps: 4, kopf: 0.4, fern: 4, dazu: aepfel }),
  laerche,
  totholz,
  palme,
  kaktus,
};
/** Alle Arten dieses Moduls, in fester Reihenfolge. */
export const ARTEN = Object.keys(BAU);

// Abgleich der gröberen Formen mit der Nahform (baeume.js angleichen): dieselbe Fläche, gleich hell bei jedem Stand der
// Sonne, gleich farbig. Gesucht mit denselben Bildern, die der Prüfstand vergleicht (tools/baumarten-test.mjs)
export const ANGLEICH = {
  kiefer: {
    mitte: { s: 1.06, sy: 1.003, t: 0.42, zyl: 0.3, k: [1.118, 1.152, 1.152] },
    fern: { s: 1.241, t: 0.42, zyl: 0.1, w: 0, k: [1.168, 1.23, 1.17] },
  },
  buche: {
    mitte: { s: 1.077, sy: 1.007, t: 0.38, zyl: 0.3, k: [1.19, 1.168, 1.2] },
    fern: { s: 1.253, sy: 1.007, zyl: 0.22, w: 0.01, k: [1.261, 1.24, 1.138] },
  },
  birke: {
    mitte: { s: 1.077, t: 0.02, zyl: 0.46, w: 0.94, k: [1.299, 1.261, 1.348] },
    fern: { s: 1.224, sy: 1.017, zyl: 0.18, w: 0.01, k: [1.267, 1.212, 1.226] },
  },
  weide: {
    mitte: { s: 1.066, sy: 1.003, t: 0.2, zyl: 0.44, k: [1.169, 1.151, 1.142] },
    fern: { s: 1.236, sy: 1.037, zyl: 0.02, w: 0, k: [1.244, 1.218, 1.162] },
  },
  kopfweide: {
    mitte: { s: 1.037, sy: 1.007, t: 0.1, zyl: 0.44, k: [1.116, 1.142, 1.144] },
    fern: { s: 1.184, sy: 1.05, zyl: 0.32, w: 0, k: [1.162, 1.217, 1.166] },
  },
  saeule: {
    mitte: { s: 1.111, sy: 1.007, zyl: 0.6, w: 0.97, k: [1.155, 1.153, 1.144] },
    fern: { s: 1.326, sy: 1.007, zyl: 0.06, w: 0.01, k: [1.13, 1.132, 1.079] },
  },
  pinie: {
    mitte: { s: 1.111, t: 0.3, k: [1.124, 1.054, 1.036] },
    fern: { s: 1.184, sy: 1.03, k: [1.089, 1.053, 1] },
  },
  olive: {
    mitte: { s: 1.105, sy: 1.003, t: 0.54, w: 0.76, k: [1.217, 1.18, 1.178] },
    fern: { s: 1.286, sy: 1.003, t: 0.18, zyl: 0.26, w: 0.94, k: [1.089, 1.08, 1.078] },
  },
  obst: {
    mitte: { s: 1.105, t: 0.02, zyl: -0.1, w: 0.4, k: [1.204, 1.149, 1.111] },
    fern: { s: 1.297, sy: 1.023, t: 0.54, zyl: 0.12, w: 0.07, k: [1.517, 1.337, 1.413] },
  },
  laerche: {
    mitte: { s: 1.009, t: 0.22, zyl: 0.6, w: 0.4, k: [1.068, 1.049, 1.017] },
    fern: { s: 0.878, sy: 1.01, t: 0.28, zyl: 0.26, w: 0.4, k: [1.174, 1.087, 1.054] },
  },
  totholz: {
    mitte: { s: 0.952, sy: 1.01, zyl: 0.32, k: [1.064, 1.07, 1.08] },
    fern: { s: 0.918, zyl: 0.28, k: [0.984, 1.017, 1.056] },
  },
  palme: {
    mitte: { s: 1.026, sy: 1.023, w: 0.85, k: [1.043, 1.056, 1.029] },
    fern: { s: 1.122, sy: 1.023, w: 0.31, k: [1.129, 1.167, 1.057] },
  },
  kaktus: {
    mitte: { s: 1.026, sy: 1.026, zyl: 0.28, w: 0.97, k: [0.995, 0.999, 1.003] },
    fern: { s: 1.173, zyl: 0.12, w: 0, k: [1.093, 1.084, 1.062] },
  },
};

const CACHE = new Map();
/**
 * Die Baumart name als eine Geometrie mit drei Bereichen (userData.formen), bei Bäumen aus Büscheln dazu die feinste Form
 * für ganz nah (userData.fein); noch ohne Wind. a: anderer Abgleich (Suche).
 */
export function baumart(name, a = null) {
  if (!a && CACHE.has(name)) return CACHE.get(name);
  const b = BAU[name];
  const w = a ?? ANGLEICH[name] ?? {};
  const g = ohneWurf(() => formen(b.nah(), angleichen(b.mitte(), w.mitte, b.mitte0), angleichen(b.fern(), w.fern, b.mitte0), b.fein ? b.fein() : null));
  if (!a) CACHE.set(name, g);
  return g;
}
/** Dreiecke je Bereich [nah, mittel, fern]. */
export const artZahlen = (name) => baumart(name).userData.formen.map((f) => f.count / 3);
