// Was Mini Adam in den Läden an der Parklücke kauft (scenes/marktkauf.js): zu jedem Einkauf aus LADEN_SZENE
// (data-platzladen.js, ding) ein kleines Modell für seine Hände. Es zeigt, was Adam damals wirklich in der Hand hatte: genau 15
// Pommes, sieben Gummipilze, die Waffel verkehrt herum im Eisbecher, das Buch ohne ein einziges Wort. Die Quellen stehen in den
// Daten. Rahmen und Maße: mitbringsel.js, Werkzeug: mitbringsel-bau.js.
import * as THREE from 'three';
import { GIFHORN } from './mitbringsel-gifhorn.js';
import { folge } from '../zufall.js';
import { PAL } from '../world/kit/palette.js';
import { Bau, F, TAU, blatt, eck, fragezeichen, karte, papiertuete, ringe, rund, schale, stern, ton, verforme } from './mitbringsel-bau.js';

const LAUB = 0x4f9a3e;
const PAPPE = 0xc9a171;
const BLECH = 0xcfd3d6;

// --- Kleine Formen ---------------------------------------------------------------------------------------------------
/** Lage für Schalen und Teller: zur Kamera gekippt, damit man hineinsieht. */
export const gekippt = (y = 0.05, um = 0.75) => ({ at: [0, y, 0.01], rot: [um, 0, 0] });
/** Zwei Formen aus demselben Umriss: der Rand und, etwas davor, die Fläche. */
const schildchen = (b, umriss, innen, rand, farbe, o) => {
  const g = new Bau();
  g.platte(umriss, 0.01, rand, { fase: 0.002 }).platte(innen, 0.0125, farbe, { fase: 0.0005 });
  return b.dazu(g, o);
};
/** Keks mit Schokostücken, liegt mit der Unterseite bei y = 0. */
function keks(b, r, o, saat = 1) {
  const g = new Bau();
  const rnd = folge(saat);
  g.dreh([[0, 0], [r * 0.9, 0], [r, r * 0.12], [r * 0.93, r * 0.26], [r * 0.5, r * 0.34], [0, r * 0.35]], (x, y, z) => (Math.hypot(x, z) > r * 0.86 ? 0xb8732f : 0xd9964a), { fein: 20 });
  for (let i = 0; i < 9; i++) {
    const [a, q] = [i * 2.4, r * 0.78 * Math.sqrt((i + 0.5) / 9)];
    g.kugel(r * (0.11 + rnd() * 0.04), F.schoko, { at: [Math.cos(a) * q, r * 0.31, Math.sin(a) * q], s: [1, 0.7, 1], fein: 7, art: 'glanz' });
  }
  return b.dazu(g, o);
}
/** Waffeltüte mit Rautenmuster, die Spitze bei y = 0, oben r weit. */
export function waffeltuete(b, r, h, o) {
  const g = new Bau();
  g.dreh([[0.002, 0], [r * 0.97, h * 0.96], [r * 1.05, h * 0.97], [r * 1.05, h], [r * 0.9, h], [0.004, h * 0.1]], F.waffel, { fein: 24 });
  const auf = (t, w) => [Math.sin(w) * (0.0026 + r * t), h * t * 0.99, Math.cos(w) * (0.0026 + r * t)];
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) g.schnur([0.05, 0.3, 0.62, 0.95].map((t) => auf(t, (i / 9) * TAU + q * t * 1.1)), 0.0014, 0xc07e30, { stuecke: 8 });
  return b.dazu(g, o);
}
/** Eiskugel mit Rand, wie sie aus dem Portionierer kommt; ihre Mitte bei y = 0. */
function eiskugel(b, r, farbe, o) {
  const g = verforme(new THREE.SphereGeometry(r, 26, 18), (v) => {
    const a = Math.atan2(v.z, v.x);
    v.multiplyScalar(1 + 0.018 * Math.sin(a * 5 + v.y * 90) * Math.sin(v.y * 140 + 1));
    if (v.y < -r * 0.35) v.set(v.x * 1.16 * (1 + 0.06 * Math.sin(a * 9)), v.y * 0.72 - r * 0.1, v.z * 1.16 * (1 + 0.06 * Math.sin(a * 9)));
  });
  return b.form(g, farbe, { art: 'glanz', ...o });
}
/** Trinkhalm mit Streifen von a nach oben gelehnt. */
const halm = (b, a, c, farbe, r = 0.0045) => {
  for (let i = 0; i < 8; i++) {
    const [p, q] = [i / 8, (i + 1) / 8].map((t) => a.map((v, k) => v + (c[k] - v) * t));
    b.schnur([p, q], r, i % 2 ? farbe : F.weiss, { stuecke: 1 });
  }
  return b;
};
/** Banane, l lang, der Bauch nach unten. */
function banane(b, l, o) {
  const g = new Bau();
  const pts = [[-0.5, 0.2], [-0.36, -0.02], [0, -0.13], [0.34, -0.03], [0.47, 0.16]].map(([x, y]) => [x * l, y * l]);
  g.strang(pts, (t) => l * (0.035 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 0.96 + 0.04)) ** 0.7), (x) => (x > 0.4 * l ? 0xc9c24a : 0xf4c93a), { stuecke: 22, art: 'glanz' });
  g.strang([pts[4], [0.5 * l, 0.27 * l]], () => l * 0.032, 0x8a7a34, { stuecke: 3, fein: 7 }).kugel(l * 0.038, 0x5a4326, { at: [-0.505 * l, 0.215 * l, 0], fein: 8 });
  return b.dazu(g, o);
}
/** Kern einer Blüte und n Blütenblätter in der xy-Ebene, r weit; mit gibt es eine zweite Reihe dahinter. */
function bluete(b, r, n, farbe, mitte, o) {
  const g = new Bau();
  for (let i = 0; i < n; i++) g.kugel(r * 0.36, farbe, { at: [Math.sin((i / n) * TAU) * r * 0.66, Math.cos((i / n) * TAU) * r * 0.66, (i % 2) * r * 0.05], rot: [0, 0, -(i / n) * TAU], s: [0.62, 1.05, 0.22], fein: 12 });
  g.kugel(r * 0.3, mitte, { at: [0, 0, r * 0.04], s: [1, 1, 0.55], fein: 14 });
  return b.dazu(g, o);
}
/** Würstchen in Scheiben mit Soße, Pulver und Holzgabel in der Schale. */
function wurstschale(stufe) {
  const g = schale(new Bau(), 0.21, 0.13);
  const rnd = folge(17);
  for (let i = 0; i < 9; i++) {
    const [x, z] = [-0.072 + (i % 5) * 0.036 + (i > 4 ? 0.018 : 0), i > 4 ? 0.024 : -0.024];
    g.rolle(0.0215, 0.0215, 0.022, (px, y, pz) => (Math.hypot(px, pz) < 0.018 && y > 0.021 ? 0xd98a5c : 0x9c4a22), { at: [x, 0.008 + (i % 2) * 0.004, z], rot: [(rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7], fein: 16, art: 'glanz' });
  }
  // die Soße läuft über die Mitte, darauf das Pulver
  for (let i = 0; i < 13; i++) g.kugel(0.017 + rnd() * 0.008, stufe ? 0xa81f12 : 0xc4321c, { at: [-0.075 + i * 0.0125, 0.032 + rnd() * 0.003, Math.sin(i * 1.7) * 0.02], s: [1.2, 0.42, 1.15], fein: 12, art: 'glanz' });
  for (let i = 0; i < 46; i++) g.kugel(0.0021, i % 3 ? 0xe3a321 : 0x8a4a12, { at: [(rnd() - 0.5) * 0.16, 0.0415, (rnd() - 0.5) * 0.055], fein: 5 });
  // Holzgabel mit drei Zinken, steckt im letzten Stück
  const h = new Bau();
  h.platte([[-0.004, 0], [0.004, 0], [0.0075, 0.075], [0.0085, 0.1], [0.005, 0.1], [0.004, 0.086], [0.0018, 0.086], [0.0016, 0.1], [-0.0016, 0.1], [-0.0018, 0.086], [-0.004, 0.086], [-0.005, 0.1], [-0.0085, 0.1], [-0.0075, 0.075]], 0.003, 0xe0bd85, { fase: 0.0006 });
  return g.dazu(h, { at: [0.115, 0.115, -0.03], rot: [0.35, 0.2, Math.PI - 0.55] });
}
/** Eine Chilischote. */
const chili = (b, o) => b.dazu(new Bau().strang([[0, 0], [0.003, -0.012], [0.001, -0.026], [-0.007, -0.038]], (t) => 0.0068 * (1 - t) ** 0.7 + 0.0008, 0xd3261a, { stuecke: 10, fein: 8, art: 'glanz' }).strang([[0, 0.002], [-0.002, 0.011]], () => 0.0018, LAUB, { stuecke: 2, fein: 6 }), o);
/** Pommes: ein Stäbchen, l lang, unten bei y = 0. */
export const pommes = (b, l, o) => b.kasten(0.0105, l, 0.0105, (x, y) => (Math.abs(y) > l * 0.46 ? 0xd9942c : 0xf6cf5a), { rund: 0.0024, ...o, at: [o.at[0], o.at[1] + l / 2, o.at[2]] });
/** Ein Stück Pizza: Spitze bei (0, 0), der Rand oben, r lang, w sein halber Winkel; liegt in der xy-Ebene. */
function pizzastueck(b, r, w, o, { kaese = 0xf2c14e, rand = 0xc98a45, sosse = 0xc4391f } = {}) {
  const bogen = (q, n = 9) => Array.from({ length: n }, (_, i) => [Math.sin(w - (2 * w * i) / (n - 1)) * q, Math.cos(w - (2 * w * i) / (n - 1)) * q]);
  const g = new Bau();
  g.platte([[0, 0], ...bogen(r)], 0.008, 0xd9a55a, { fase: 0.002 }).platte([[0, 0.004], ...bogen(r * 0.93)], 0.0105, sosse, { fase: 0.001 });
  // der Käse hängt an der Spitze ein Stück über
  g.platte([[0, -0.012], [0.006, 0.004], ...bogen(r * 0.89), [-0.006, 0.004]], 0.0135, kaese, { fase: 0.002, art: 'glanz' });
  g.strang(bogen(r * 0.97, 7).map(([x, y]) => [x, y, 0.003]), () => 0.0125, rand, { stuecke: 18, fein: 10 });
  return b.dazu(g, o);
}
/** Champignon in Scheiben, liegt in der xy-Ebene. */
const pilzscheibe = (b, s, o) => {
  const g = new Bau();
  g.platte([[-0.35, 0], [0.35, 0], [0.62, 0.34], [0.5, 0.72], [0, 0.95], [-0.5, 0.72], [-0.62, 0.34], [-0.35, 0]].slice(0, 7).map(([x, y]) => [x * s, y * s]), 0.0045, 0xb08c68, { fase: 0.001 });
  g.platte([[-0.13, -0.42], [0.13, -0.42], [0.16, 0.1], [0.42, 0.3], [0.32, 0.6], [0, 0.78], [-0.32, 0.6], [-0.42, 0.3], [-0.16, 0.1]].map(([x, y]) => [x * s, y * s]), 0.006, 0xf6ecd8, { fase: 0.001 });
  return b.dazu(g, o);
};
/** Brezel, etwa 1,3 s breit und s hoch: unten der dicke Bauch, die Enden liegen vorn darauf. */
function brezel(b, s, o) {
  const g = new Bau();
  const halb = [[0, -0.42, 0], [0.34, -0.36, 0], [0.57, -0.08, 0], [0.55, 0.25, 0], [0.31, 0.43, 0], [0.1, 0.27, 0.05], [-0.05, 0.12, 0], [0.04, -0.02, -0.05], [0.2, -0.18, 0.05], [0.33, -0.31, 0.11]];
  for (const q of [1, -1]) {
    const pts = halb.map(([x, y, z]) => [q * x * s, y * s, q * z * s * (z > 0.1 ? q : 1)]);
    g.strang(pts, (t) => s * (0.13 - 0.075 * Math.min(1, t * 1.6)), 0xa8622f, { stuecke: 40, art: 'glanz' });
  }
  // der helle Riss im Bauch und grobes Salz
  g.strang([-0.6, -0.3, 0, 0.3, 0.6].map((a) => [Math.sin(a) * 0.5 * s, (0.02 - Math.cos(a) * 0.44) * s, s * (0.108 - 0.034 * Math.abs(a))]), (t) => s * 0.05 * Math.sin(Math.PI * (t * 0.9 + 0.05)), 0xf0d3a0, { stuecke: 16, fein: 8 });
  for (let i = 0; i < 26; i++) {
    const w = -1.5 + (3 * (i + 0.5)) / 26;
    const [x, y] = [Math.sin(w) * 0.55 * s, (-0.02 - Math.cos(w) * 0.42 + (i % 2 ? 0.07 : -0.045)) * s];
    g.kasten(0.03 * s, 0.03 * s, 0.03 * s, 0xffffff, { at: [x, y, (0.112 - 0.036 * Math.abs(w)) * s], rot: [i, 0.4 * i, i * 2], rund: 0.002 });
  }
  return b.dazu(g, o);
}

/** Offenes Buch, w breit und h hoch, der Rücken in der Mitte bei x = 0; die Seiten wölben sich. */
function offenesBuch(b, w, h, einband) {
  for (const s of [-1, 1]) {
    b.platte(eck(w / 2, h + 0.012, (s * w) / 4), 0.005, einband, { rot: [0, -s * 0.14, 0], at: [0, 0, -0.004], fase: 0.001 });
    const seite = [[0, 0.004], [w * 0.05, 0.017], [w * 0.14, 0.0195], [w * 0.3, 0.0165], [w * 0.47, 0.0145], [w * 0.475, 0.0035], [0, -0.001]].map(([x, z]) => [x * s, z]);
    b.form(new THREE.ExtrudeGeometry(new THREE.Shape(seite.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false, steps: 1 }).translate(0, 0, -h / 2).rotateX(-Math.PI / 2), (x, y, z) => (z < 0.0125 && Math.abs(x) > w * 0.46 ? 0xd9cba8 : 0xfaf5e6), { rot: [0, -s * 0.14, 0], at: [0, 0, 0] });
  }
  return b;
}

/** Drehkörper mit weichem Umriss durch die Punkte des Profils (von unten nach oben). */
export const frucht = (b, profil, farbe, o) => b.dreh(new THREE.SplineCurve(profil.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(34).map((q) => [Math.max(0, q.x), q.y]), farbe, { fein: 48, art: 'glanz', ...o });
export const stiel = (b, y, h, x = 0.006) => b.strang([[0, y], [x * 0.3, y + h * 0.5], [x, y + h]], (t) => 0.0028 + t * 0.0012, 0x6b4a2a, { stuecke: 5, fein: 7 });

/** Froschkopf mit Augen und Mund, flach in der xy-Ebene. */
export function froschkopf(b, s, z) {
  const g = new Bau();
  g.platte(rund(0.5, 0, 0, 0.78, 26).map(([x, y]) => [x * s, y * s]), 0.003, 0x63b244, { at: [0, 0, z], fase: 0 });
  for (const q of [-1, 1]) {
    g.platte(rund(0.19, q * 0.28, 0.38).map(([x, y]) => [x * s, y * s]), 0.003, 0x63b244, { at: [0, 0, z], fase: 0 });
    g.platte(rund(0.125, q * 0.28, 0.4).map(([x, y]) => [x * s, y * s]), 0.0035, 0xffffff, { at: [0, 0, z], fase: 0 });
    g.platte(rund(0.065, q * 0.26, 0.39).map(([x, y]) => [x * s, y * s]), 0.004, F.schwarz, { at: [0, 0, z], fase: 0 });
    g.platte(rund(0.07, q * 0.36, -0.1).map(([x, y]) => [x * s, y * s]), 0.0035, 0xf09a8a, { at: [0, 0, z], fase: 0 });
  }
  return b.dazu(g.schnur([[-0.27, -0.06], [-0.12, -0.2], [0.12, -0.2], [0.27, -0.06]].map(([x, y]) => [x * s, y * s, z + 0.002]), s * 0.022, 0x2f5d22, { stuecke: 16 }));
}

// --- Die Einkäufe ----------------------------------------------------------------------------------------------------
export const LADEN_DINGE = {
  ...GIFHORN,
  // --- Bäckerei
  // der ganz linke im Regal: Biskuit mit gewelltem Rand, innen noch leer
  tortenboden: (b) => {
    const g = new Bau();
    g.rolle(0.138, 0.138, 0.004, F.papier, { fein: 40 });
    const boden = new THREE.LatheGeometry([[0, 0.004], [0.108, 0.004], [0.119, 0.02], [0.126, 0.04], [0.119, 0.045], [0.107, 0.04], [0.1, 0.027], [0, 0.027]].map(([x, y]) => new THREE.Vector2(x, y)), 72);
    verforme(boden, (v) => {
      const r = Math.hypot(v.x, v.z);
      if (r > 0.104) v.multiply(new THREE.Vector3(1, 0, 1).multiplyScalar(1 + 0.03 * Math.sin(Math.atan2(v.z, v.x) * 18)).setY(1));
    });
    g.form(boden, (x, y, z) => (Math.hypot(x, z) > 0.1015 ? 0xc98a45 : 0xf3d596));
    const rnd = folge(4);
    for (let i = 0; i < 30; i++) {
      const [a, q] = [i * 2.4, 0.09 * Math.sqrt((i + 0.5) / 30)];
      g.kugel(0.0022 + rnd() * 0.0016, 0xe0b56a, { at: [Math.cos(a) * q, 0.0272, Math.sin(a) * q], s: [1, 0.3, 1], fein: 7 });
    }
    return b.dazu(g, gekippt(0.075, 1.02));
  },
  // „Das ist schon eine große Brezel“
  brezel: (b) => brezel(b, 0.205, { at: [0, 0.085, 0] }),
  // Tüte mit Sichtfenster, oben schauen vier Kekse heraus
  kekse: (b) => {
    papiertuete(b, 0.15, 0.14, 0.07, 0xd9b27c);
    b.platte(rund(0.043, 0, 0.066), 0.004, F.papier, { at: [0, 0, 0.0355], fase: 0.001 });
    keks(b, 0.033, { at: [0, 0.066, 0.0365], rot: [Math.PI / 2, 0, 0] }, 3);
    for (const [i, [x, y, z, w]] of [[-0.045, 0.142, 0.006, 0.35], [0.004, 0.158, -0.008, -0.1], [0.048, 0.144, 0.008, -0.4], [0.022, 0.136, 0.024, 0.2]].entries()) keks(b, 0.035, { at: [x, y, z], rot: [Math.PI / 2 - 0.15, 0, w] }, 5 + i);
    return b;
  },

  // --- Eisdiele
  // eine Kugel Himmelblau in der Waffel
  himmelblau: (b) => {
    waffeltuete(b, 0.044, 0.15, { at: [0, -0.06, 0] });
    eiskugel(b, 0.052, 0x7cc7ee, { at: [0, 0.122, 0] });
    for (const [a, h, l] of [[0.4, 0.088, 0.024], [2.6, 0.09, 0.016], [-1.1, 0.088, 0.02]]) b.kapsel(0.0065, l, 0x7cc7ee, { at: [Math.sin(a) * 0.047, h - l / 2, Math.cos(a) * 0.047], fein: 8, art: 'glanz' });
    return b.dazu(new Bau().kasten(0.03, 0.075, 0.006, 0xd9964a, { rund: 0.002 }).kasten(0.024, 0.069, 0.007, 0xe3a652, { rund: 0.002 }), { at: [0.026, 0.175, -0.014], rot: [-0.2, 0.2, -0.42] });
  },
  zuckerwatte: (b) => {
    b.rolle(0.0042, 0.0042, 0.17, F.weiss, { at: [0, -0.075, 0], fein: 8 });
    // eine Wolke mit Beulen, außen lauter feine Fäden
    const watte = verforme(new THREE.SphereGeometry(1, 72, 52), (v) => {
      const [a, h] = [Math.atan2(v.z, v.x), v.y * 2.6];
      const beulen = Math.sin(a * 3 + 1.7 * Math.sin(h * 1.6)) * Math.cos(h * 1.9 + 0.6) + 0.55 * Math.sin(a * 5 - h * 2.4) * Math.sin(h * 3.1 + 1);
      const faeden = Math.sin(a * 22 + h * 5) * Math.sin(h * 17 - a * 4);
      v.multiplyScalar(1 + 0.1 * beulen * Math.sqrt(Math.max(0, 1 - v.y * v.y)) + 0.014 * faeden).multiply(new THREE.Vector3(0.082, 0.096, 0.082));
    });
    b.form(watte, (x, y, z) => [0xf6b3cf, 0xf9c9de, 0xf3a5c5][Math.floor((Math.sin(x * 210 + y * 90) + Math.sin(z * 190 - y * 130) + 2) * 0.74)], { at: [0, 0.148, 0] });
    return b;
  },
  // Karottenkuchen und Kaffee, die Waffel steckt verkehrt herum im Becher
  zweikugeln: (b) => {
    b.dreh([[0, 0], [0.05, 0], [0.066, 0.075], [0.069, 0.078], [0.064, 0.078], [0.048, 0.006], [0, 0.006]], (x, y, z) => (y < 0.076 && Math.sin(Math.atan2(z, x) * 10) > 0 ? 0xf4a6c0 : F.weiss), { fein: 40 });
    eiskugel(b, 0.043, 0xf0cc98, { at: [-0.029, 0.088, 0.016] });
    eiskugel(b, 0.043, 0x7a4a2c, { at: [0.032, 0.09, 0.008] });
    const rnd = folge(8);
    for (let i = 0; i < 16; i++) {
      const [a, h] = [rnd() * TAU, rnd() * 1.2];
      const auf = (r, x, y, z) => [x + Math.cos(a) * Math.cos(h) * r, y + Math.sin(h) * r, z + Math.sin(a) * Math.cos(h) * r];
      b.kasten(0.007, 0.0035, 0.0035, i % 3 ? 0xe8752a : 0x9a6a3c, { at: auf(0.0435, -0.029, 0.088, 0.016), rot: [rnd() * 3, rnd() * 3, 0], rund: 0.001 });
      if (i < 7) b.kugel(0.0042, 0x35200f, { at: auf(0.0435, 0.032, 0.09, 0.008), s: [1, 0.6, 0.7], fein: 7, art: 'glanz' });
    }
    return waffeltuete(b, 0.033, 0.1, { at: [0.01, 0.208, -0.024], rot: [Math.PI + 0.22, 0, 0.16] });
  },

  // --- Café
  // „Eine Menge“: ein großes Glas mit Halm, am Rand eine halbe Banane
  bananensaft: (b) => {
    b.dreh([[0, 0.006], [0.044, 0.006], [0.047, 0.012], [0.0555, 0.15], [0, 0.152]], (x, y) => (y > 0.1505 ? 0xfdeaa4 : 0xf8d458), { fein: 32, art: 'glanz' });
    halm(b, [-0.022, 0.05, 0.004], [0.026, 0.262, -0.01], F.rot);
    banane(b, 0.105, { at: [0.068, 0.17, 0.02], rot: [0.1, -0.35, 1.15] });
    b.platte(rund(0.026), 0.004, F.papier, { at: [0, 0.075, 0.0545], fase: 0.001 });
    banane(b, 0.036, { at: [0, 0.077, 0.0585], rot: [0, 0, 0.35], s: [1, 1, 0.3] });
    return b.dreh([[0, 0], [0.05, 0], [0.053, 0.008], [0.063, 0.19], [0.0605, 0.19], [0.0505, 0.01]], 0xffffff, { fein: 32, art: 'glas' });
  },
  kakao: (b) => {
    b.dreh([[0, 0], [0.046, 0], [0.056, 0.01], [0.061, 0.045], [0.06, 0.095], [0.057, 0.098], [0.054, 0.094], [0.053, 0.07]], (x, y) => (y > 0.03 && y < 0.062 ? 0x3f7fc4 : F.weiss), { fein: 36, art: 'glanz' });
    b.ring(0.027, 0.0085, F.weiss, { at: [0.072, 0.052, 0], s: [0.85, 1.15, 1], art: 'glanz' }).rolle(0.054, 0.054, 0.002, 0x6b3d22, { at: [0, 0.084, 0], fein: 30, art: 'glanz' });
    // Sahne in drei Runden, Kakaopulver, zwei Stückchen Schokolade
    for (const [r, y] of [[0.038, 0.095], [0.028, 0.112], [0.017, 0.127]]) for (let i = 0; i < 9; i++) b.kugel(r * 0.42, 0xfffaf0, { at: [Math.cos((i / 9) * TAU) * r * 0.72, y, Math.sin((i / 9) * TAU) * r * 0.72], fein: 10 });
    b.kugel(0.0095, 0xfffaf0, { at: [0, 0.141, 0], s: [0.8, 1.4, 0.8], fein: 10 });
    const rnd = folge(14);
    for (let i = 0; i < 30; i++) {
      const [a, t] = [rnd() * TAU, rnd()];
      b.kugel(0.0017, 0x7a4524, { at: [Math.cos(a) * (0.043 - t * 0.032), 0.106 + t * 0.034, Math.sin(a) * (0.043 - t * 0.032)], fein: 5 });
    }
    for (const [x, w] of [[-0.016, 0.4], [0.014, -0.5]]) b.kasten(0.012, 0.026, 0.005, F.schoko, { at: [x, 0.138, 0.014], rot: [-0.3, 0, w], rund: 0.001, art: 'glanz' });
    return b;
  },
  // durch den Schredder gedreht: milchig und süß, darin steckt noch ein Stück Baum
  baumgetraenk: (b) => {
    b.dreh([[0, 0.004], [0.038, 0.004], [0.052, 0.125], [0, 0.127]], (x, y) => (y > 0.1255 ? 0xf1f4d6 : 0xdfe7b4), { fein: 30, art: 'glanz' });
    const ast = new Bau();
    ast.strang([[0, 0], [0.004, 0.06], [-0.002, 0.12], [0.003, 0.185]], () => 0.0125, (x, y) => (Math.floor(y / 0.012) % 3 ? 0x8a6238 : 0x74512d), { stuecke: 18, fein: 9 }).rolle(0.0095, 0.0095, 0.002, 0xe6c48e, { at: [0.003, 0.196, 0], fein: 12 });
    ast.strang([[0.002, 0.13], [0.026, 0.152], [0.036, 0.18]], (t) => 0.006 - t * 0.0028, 0x7d5832, { stuecke: 6, fein: 7 });
    for (const [x, y, w] of [[0.034, 0.176, -0.5], [0.026, 0.158, -1.5], [-0.008, 0.15, 1.1]]) blatt(ast, 0.046, 0.026, LAUB, { at: [x, y, 0.006], rot: [0.25, 0, w] });
    b.dazu(ast, { at: [0.012, 0.035, -0.012], rot: [-0.08, 0, -0.12] });
    halm(b, [-0.016, 0.03, 0.01], [-0.044, 0.215, 0.018], LAUB);
    return b.dreh([[0, 0], [0.042, 0], [0.058, 0.142], [0.0605, 0.146], [0.056, 0.144], [0.0405, 0.004]], 0xffffff, { fein: 30, art: 'glas' });
  },

  // --- Kiosk
  // sieben Stück, genau abgezählt
  gummipilze: (b) => {
    const g = schale(new Bau(), 0.21, 0.125, 0xf3e2c0);
    for (let i = 0; i < 7; i++) {
      const [x, z] = i < 4 ? [-0.069 + i * 0.046, -0.026] : [-0.046 + (i - 4) * 0.046, 0.027];
      const farbe = [0xe0362c, 0xf6c637, 0xf08ab0][i % 3];
      const p = new Bau();
      p.dreh([[0, 0], [0.0105, 0], [0.0088, 0.012], [0.0098, 0.027], [0, 0.027]], 0xfbf3e2, { fein: 14 });
      p.dreh([[0, 0.024], [0.0215, 0.022], [0.0225, 0.028], [0.0175, 0.04], [0.009, 0.0465], [0, 0.048]], farbe, { fein: 20, art: 'glanz' });
      for (let k = 0; k < 5; k++) p.kugel(0.0032, 0xffffff, { at: [Math.cos(k * 1.35) * (k ? 0.0145 : 0), k ? 0.0425 : 0.048, Math.sin(k * 1.35) * (k ? 0.0145 : 0)], s: [1, 0.5, 1], fein: 7 });
      g.dazu(p, { at: [x, 0.004, z], rot: [0.12 * ((i % 3) - 1), 0, 0.1 * ((i % 2) - 0.5)], s: 1.06 });
    }
    return b.dazu(g, gekippt(0.045, 0.62));
  },
  // zwei weiße Mäuse, ein Pfirsich und ein Frosch
  gemischtetuete: (b) => {
    b.dreh([...ringe([0.006, 0], [0.066, 0.135], 6), [0.062, 0.135], [0.006, 0.015]], (x, y, z) => ((Math.floor(y / 0.0225) + Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 12)) % 2 ? 0xf4a6c0 : F.weiss), { at: [0, -0.045, 0], fein: 36 });
    const maus = (o) => {
      const m = new Bau();
      m.kugel(0.026, 0xfffbf4, { s: [0.8, 0.72, 1.25], fein: 14, art: 'glanz' }).kugel(0.004, 0xf08ab0, { at: [0, 0, 0.032], fein: 7 });
      for (const s of [-1, 1]) m.kugel(0.0095, 0xfffbf4, { at: [s * 0.0135, 0.0165, 0.012], s: [1, 1, 0.4], fein: 10 }).kugel(0.0028, F.schwarz, { at: [s * 0.0095, 0.0085, 0.0265], fein: 7, art: 'glanz' });
      return b.dazu(m.schnur([[0, -0.004, -0.03], [0.012, 0.004, -0.045], [0.004, 0.016, -0.055]], 0.0021, 0xf0b7c4, { stuecke: 10 }), o);
    };
    maus({ at: [-0.032, 0.112, 0.022], rot: [-0.35, -0.35, 0.1] });
    maus({ at: [0.004, 0.138, -0.012], rot: [-0.5, 0.25, -0.1] });
    b.kugel(0.0265, (x, y) => (x + y * 0.6 > 0.009 ? 0xf08a5a : 0xf9b65c), { at: [0.042, 0.112, 0.016], fein: 18, art: 'glanz' });
    blatt(b, 0.022, 0.012, LAUB, { at: [0.046, 0.136, 0.016], rot: [0.2, 0, -0.9] });
    const f = new Bau();
    f.kugel(0.024, 0x5fae3f, { s: [1.15, 0.72, 1], fein: 16, art: 'glanz' }).schnur([[-0.0145, -0.002, 0.0215], [0, -0.0065, 0.0245], [0.0145, -0.002, 0.0215]], 0.0013, 0x2f5d22, { stuecke: 8 });
    for (const s of [-1, 1]) f.kugel(0.0078, 0x5fae3f, { at: [s * 0.0125, 0.0175, 0.008], fein: 10, art: 'glanz' }).kugel(0.0046, 0xffffff, { at: [s * 0.0125, 0.0188, 0.0125], fein: 8 }).kugel(0.0024, F.schwarz, { at: [s * 0.0122, 0.019, 0.0162], fein: 6 });
    return b.dazu(f, { at: [0.004, 0.104, 0.04], rot: [-0.2, 0.05, 0] });
  },
  // ein Beutel mit Strohhalm und einem Apfel vorn drauf, so warm, dass es dampft
  trinkpaeckchen: (b) => {
    const beutel = new THREE.BoxGeometry(0.11, 0.17, 0.052, 12, 16, 6);
    verforme(beutel, (v) => {
      const t = v.y / 0.17 + 0.5;
      // unten steht er breit, oben laufen Vorder- und Rückseite in der Naht zusammen
      v.z *= (0.25 + 0.75 * Math.sqrt(Math.max(0, 1 - (v.x / 0.0565) ** 2))) * (1 - 0.93 * THREE.MathUtils.smoothstep(t, 0.12, 0.9));
      v.x *= 1 - 0.08 * Math.sin(Math.PI * t);
    });
    b.form(beutel, (x, y) => (Math.abs(x) > 0.0415 || y > 0.062 || y < -0.0735 ? 0xd3dae0 : y > -0.02 ? 0xa9d65a : 0x5fae3f), { at: [0, 0.086, 0], art: 'glanz' });
    b.kugel(0.026, 0xe0402f, { at: [0, 0.072, 0.0125], s: [1, 0.94, 0.42], fein: 22, art: 'glanz' });
    b.schnur([[0, 0.092, 0.0215], [0.003, 0.104, 0.019]], 0.0018, 0x6b4a2a, { stuecke: 3 });
    blatt(b, 0.02, 0.011, LAUB, { at: [0.005, 0.099, 0.0205], rot: [0.1, 0, -1] });
    b.schnur([[0.02, 0.13, 0.0075], [0.024, 0.176, 0.009], [0.027, 0.2, 0.01], [0.046, 0.219, 0.012]], 0.0044, F.weiss, { stuecke: 14 });
    for (const [x, h] of [[-0.036, 0.046], [-0.014, 0.064]]) b.schnur([0, 0.25, 0.5, 0.75, 1].map((t) => [x + Math.sin(t * 6 + x * 60) * 0.0085, 0.178 + t * h, 0.004]), 0.0034, 0xffffff, { stuecke: 16, art: 'glas' });
    return b;
  },
  // Schachtel in Orange und Grün, davor zwei Stück
  indischekekse: (b) => {
    b.kasten(0.2, 0.115, 0.05, 0xe8821f, { at: [0, 0.062, 0], rund: 0.006 }).kasten(0.202, 0.03, 0.052, 0x2f8a4c, { at: [0, 0.022, 0], rund: 0.004 }).kasten(0.202, 0.008, 0.0525, F.gold, { at: [0, 0.041, 0], rund: 0.002 });
    b.platte(rund(0.034, -0.044, 0.081), 0.003, F.weiss, { at: [0, 0, 0.026], fase: 0 });
    const stueck = (o) => {
      const g = new Bau();
      const rand = [];
      for (const [n, dx, dy, x, y] of [[8, -1, 0, 0.032, 0.021], [5, 0, -1, -0.032, 0.021], [8, 1, 0, -0.032, -0.021], [5, 0, 1, 0.032, -0.021]]) for (let i = 0; i < n; i++) rand.push([x + dx * (0.064 / 8) * (n === 8 ? i : 0) - (dx ? 0 : dy * (i % 2) * -0.0018), y + dy * (0.042 / 5) * (n === 5 ? i : 0) + (dx ? (i % 2) * 0.0018 * Math.sign(y) : 0)]);
      g.platte(rand, 0.009, 0xd9964a, { fase: 0.002 });
      for (let i = 0; i < 8; i++) g.kugel(0.0019, 0x9a5c26, { at: [-0.0225 + (i % 4) * 0.015, i < 4 ? 0.0085 : -0.0085, 0.0046], fein: 6 });
      return b.dazu(g, o);
    };
    stueck({ at: [-0.044, 0.081, 0.031], s: 0.8 });
    stueck({ at: [0.062, 0.034, 0.041], rot: [-0.14, 0, 0.3] });
    // Rauten als Muster
    for (let i = 0; i < 4; i++) b.platte([[0, -0.013], [0.008, 0], [0, 0.013], [-0.008, 0]], 0.002, i % 2 ? F.weiss : F.gold, { at: [0.022 + i * 0.021, 0.09, 0.026], fase: 0 });
    return b;
  },
  // ein einziges Los, dafür ein großes
  los: (b) => {
    const g = new Bau();
    const zahn = Array.from({ length: 11 }, (_, i) => [0.062, -0.093 + i * 0.0186]).flatMap(([x, y], i) => [[x, y], ...(i < 10 ? [[x - 0.005, y + 0.0093]] : [])]);
    g.platte([...zahn, ...zahn.map(([x, y]) => [-x, -y])], 0.004, 0xf7d23e, { fase: 0 }).platte(eck(0.098, 0.166), 0.0052, F.rot, { fase: 0 }).platte(eck(0.09, 0.158), 0.006, 0xfff3c4, { fase: 0 });
    g.platte(stern(0.034, 0.0155), 0.0085, F.rot, { at: [0, 0.03, 0], fase: 0.001 }).platte(stern(0.022, 0.01), 0.0105, F.gold, { at: [0, 0.03, 0], fase: 0.001 });
    for (const [y, w] of [[-0.022, 0.066], [-0.036, 0.05], [-0.058, 0.074]]) g.platte(eck(w, y < -0.05 ? 0.022 : 0.006, 0, y), 0.0072, y < -0.05 ? 0x2f8049 : 0xd8b48a, { fase: 0 });
    return b.dazu(g, { at: [0, 0.085, 0], rot: [0, 0, -0.1] });
  },

  // --- Buchladen
  // außen ein schöner Einband, innen steht: nichts
  leeresbuch: (b) => {
    const g = offenesBuch(new Bau(), 0.25, 0.155, 0x8c2036);
    g.schnur([[0.004, 0.077, 0.012], [0.005, 0.03, 0.022], [0.012, -0.05, 0.0225], [0.016, -0.1, 0.012]], 0.0022, F.gold, { stuecke: 18 });
    return b.dazu(g, { at: [0, 0.088, 0], rot: [-0.18, 0, 0] });
  },
  froschkarte: (b) => {
    const g = new Bau();
    karte(g, 0.23, 0.155, 0, F.papier);
    karte(g, 0.212, 0.137, 0.0016, 0xbfe3ee);
    karte(g, 0.212, 0.04, 0.0024, 0x5aa9c9, 0, -0.0485);
    g.platte(rund(0.074, 0, -0.043, 0.3), 0.0016, 0x3f8f4a, { at: [0, 0, 0.0034], fase: 0 });
    g.platte(rund(0.0135, 0.074, 0.044), 0.0016, F.gelb, { at: [0, 0, 0.0032], fase: 0 });
    bluete(g, 0.017, 8, 0xf6b3cf, F.gelb, { at: [-0.066, -0.026, 0.006] });
    froschkopf(g, 0.105, 0.0055);
    return b.dazu(g, { at: [0, 0.078, 0], rot: [0, 0, 0.05] });
  },
  // „irre lustig“: In der Lupe lacht einer
  krimi: (b) => {
    const g = new Bau();
    g.kasten(0.15, 0.2, 0.034, 0x2c3a5c, { rund: 0.004 }).kasten(0.146, 0.194, 0.028, 0xf3ead2, { at: [0.004, 0, 0], rund: 0.002 }).platte(eck(0.15, 0.2), 0.003, 0x2c3a5c, { at: [0, 0, 0.0165], fase: 0.001 });
    g.kasten(0.004, 0.2, 0.0345, 0xf3b530, { at: [-0.066, 0, 0.0004], rund: 0.001 });
    g.rolle(0.036, 0.036, 0.003, 0xf7f0d8, { at: [0.008, 0.026, 0.018], rot: [Math.PI / 2, 0, 0], fein: 30 }).ring(0.037, 0.0055, F.gold, { at: [0.008, 0.026, 0.0215], fein: 34, art: 'glanz' });
    g.schnur([[0.036, -0.004, 0.0215], [0.06, -0.034, 0.0215]], 0.0068, 0x9a5c30, { stuecke: 3, art: 'glanz' });
    for (const s of [-1, 1]) g.kugel(0.0045, F.schwarz, { at: [0.008 + s * 0.0125, 0.034, 0.0215], s: [1, 1.4, 0.5], fein: 8 });
    g.platte([[-0.019, 0.004], [0.019, 0.004], [0.0165, -0.007], [0.009, -0.014], [0, -0.0165], [-0.009, -0.014], [-0.0165, -0.007]], 0.003, 0xb5342a, { at: [0.008, 0.017, 0.021], fase: 0.0008 });
    // Fußspuren laufen quer über den Einband
    for (let i = 0; i < 5; i++) {
      const [x, y] = [-0.046 + i * 0.02, -0.08 + i * 0.011 + (i % 2) * 0.011];
      g.kugel(0.0058, 0xc9d3e6, { at: [x, y, 0.0185], rot: [0, 0, -1.05], s: [0.62, 1.15, 0.2], fein: 9 }).kugel(0.003, 0xc9d3e6, { at: [x - 0.0074, y - 0.0042, 0.0185], s: [1, 1, 0.3], fein: 7 });
    }
    return b.dazu(g, { at: [0, 0.095, 0], rot: [0, 0.3, 0.04] });
  },

  // --- Blumenladen
  rose: (b) => {
    b.strang([[0, -0.09], [0.004, -0.02], [-0.002, 0.06], [0.002, 0.13]], () => 0.0048, 0x3f7d35, { stuecke: 14, fein: 8 });
    for (const [y, s, l] of [[0.02, 1, 0.062], [0.055, -1, 0.054]]) blatt(b, l, 0.034, LAUB, { at: [s * 0.004, y, 0.002], rot: [0.35, 0, -s * 1.05] });
    for (const [y, s] of [[-0.03, 1], [0.035, 1], [0.09, -1]]) b.form(new THREE.ConeGeometry(0.0028, 0.009, 6), 0x8a4a2a, { at: [s * 0.0065, y, 0.002], rot: [0, 0, -s * 1.9] });
    // Blütenblätter in vier Kränzen, innen eng gerollt, außen legt sich der Rand um
    const kopf = new Bau();
    for (const [n, r, h, auf, farbe, dreh] of [[3, 0.0125, 0.052, 0, 0x8f1420, 0], [4, 0.021, 0.05, 0.12, 0xa91b29, 0.5], [5, 0.031, 0.046, 0.3, 0xc02331, 0.2], [6, 0.04, 0.039, 0.62, 0xd43040, 0.7]]) {
      for (let i = 0; i < n; i++) {
        const breit = (TAU / n) * 0.72;
        for (const seite of [1, -1]) {
          const p = verforme(new THREE.PlaneGeometry(2, 1, 10, 8), (v) => {
            const [u, t] = [v.x, v.y + 0.5];
            const a = dreh + (i / n) * TAU + u * breit;
            const q = r * (0.3 + 0.8 * Math.sin(Math.min(1, t * 1.15) * 1.45) + auf * Math.max(0, t - 0.62) * 1.9) + seite * 0.0006;
            v.set(Math.sin(a) * q, t * h * (1 - 0.24 * u * u) - auf * Math.max(0, t - 0.7) * 0.03, Math.cos(a) * q);
          });
          if (seite < 0) {
            const ix = p.index.array;
            for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
            p.computeVertexNormals();
          }
          kopf.form(p, (x, y) => (y > h * 0.84 ? ton(farbe, 1.16) : farbe));
        }
      }
    }
    b.dazu(kopf.kugel(0.0085, 0x7a0f1a, { at: [0, 0.036, 0], s: [1, 1.5, 1], fein: 10 }), { at: [0.002, 0.128, 0], rot: [0.34, 0, 0.06], s: 1.1 });
    for (let i = 0; i < 5; i++) blatt(b, 0.03, 0.011, 0x3f7d35, { at: [0.002, 0.127, 0], rot: [Math.PI / 2 - 0.7, 0, 0].map((v, k) => (k === 1 ? (i / 5) * TAU : v)) });
    return b;
  },
  // ohne Topf, dafür mit allem, was unten dranhängt
  blume: (b) => {
    b.strang([[0, 0.02], [0.006, 0.07], [-0.002, 0.13]], () => 0.0055, 0x4c8f3a, { stuecke: 10, fein: 8 });
    for (const [y, s, l] of [[0.045, 1, 0.075], [0.06, -1, 0.066]]) blatt(b, l, 0.032, LAUB, { at: [s * 0.004, y, 0], rot: [0.35, 0, -s * 0.95] });
    bluete(b, 0.064, 11, 0xf6c637, 0x8a4a1c, { at: [0, 0.162, 0.008], rot: [-0.12, 0, 0] });
    bluete(b, 0.05, 11, 0xf9d85e, 0x8a4a1c, { at: [0, 0.162, 0.013], rot: [-0.12, 0, 0.29] });
    const rnd = folge(6);
    for (let i = 0; i < 24; i++) {
      const [a, h] = [i * 2.4, Math.acos(1 - (2 * (i + 0.5)) / 24)];
      b.kugel(0.017 + rnd() * 0.006, [0x5a3a22, 0x6b472b, 0x4d3019][i % 3], { at: [Math.cos(a) * Math.sin(h) * 0.036, -0.004 + Math.cos(h) * 0.024, Math.sin(a) * Math.sin(h) * 0.036], fein: 9 });
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const [x, z] = [Math.cos(a) * 0.028, Math.sin(a) * 0.028];
      b.strang([[x, -0.02, z], [x * 1.25 + rnd() * 0.012, -0.045, z * 1.2], [x * 1.05 - rnd() * 0.014, -0.065 - rnd() * 0.022, z * 1.3]], (t) => 0.0026 * (1 - t * 0.7), 0xe3cfa4, { stuecke: 7, fein: 6 });
    }
    return b;
  },
  // Blumentopf oder Aschenbecher? Dafür hat er drei Kerben im Rand
  blumentopf: (b) => {
    const g = new THREE.LatheGeometry([[0, 0], [0.058, 0], [0.066, 0.008], [0.083, 0.055], [0.092, 0.06], [0.094, 0.078], [0.09, 0.082], [0.074, 0.079], [0.066, 0.03], [0, 0.026]].map(([x, y]) => new THREE.Vector2(x, y)), 72);
    verforme(g, (v) => {
      const a = (((Math.atan2(v.z, v.x) + TAU / 4 + TAU * 2) % (TAU / 3)) + TAU / 3) % (TAU / 3);
      const mitte = Math.min(a, TAU / 3 - a);
      if (v.y > 0.056 && Math.hypot(v.x, v.z) > 0.07) v.y -= 0.017 * Math.max(0, 1 - (mitte / 0.17) ** 2);
    });
    b.form(g, (x, y, z) => (Math.hypot(x, z) < 0.068 && y < 0.05 && y > 0.02 ? 0x7a4a2c : y > 0.052 ? 0x2f7f86 : 0xc06a3c), { at: [0, 0.01, 0], rot: [0.3, 0, 0], art: 'glanz' });
    // die Glasur ist gelaufen, dazu eine Reihe Tupfen
    for (let i = 0; i < 16; i++) {
      const [a, l] = [(i / 16) * TAU, [0.012, 0.021, 0.008, 0.016][i % 4]];
      const g2 = new Bau().kapsel(0.0062, l, 0x2f7f86, { at: [Math.sin(a) * 0.0815, 0.052 - l / 2, Math.cos(a) * 0.0815], rot: [0.3 * Math.cos(a), 0, -0.3 * Math.sin(a)], fein: 8, art: 'glanz' });
      if (i % 2) g2.kugel(0.0046, F.papier, { at: [Math.sin(a) * 0.0705, 0.019, Math.cos(a) * 0.0705], fein: 8, art: 'glanz' });
      b.dazu(g2, { at: [0, 0.01, 0], rot: [0.3, 0, 0] });
    }
    return b;
  },

  // --- Spielzeugladen
  // aus Holz, jedes auf seinem eigenen Fuß
  verkehrsschilder: (b) => {
    const viel = (n, r, dreh = 0) => Array.from({ length: n }, (_, i) => [Math.sin(dreh + (i / n) * TAU) * r, Math.cos(dreh + (i / n) * TAU) * r]);
    const fuss = (x, z, h) => b.rolle(0.026, 0.023, 0.011, F.holz, { at: [x, 0, z], fein: 22 }).rolle(0.0052, 0.0052, h, 0xe0bd85, { at: [x, 0.009, z], fein: 10 });
    fuss(-0.076, 0.004, 0.08);
    fuss(0, -0.016, 0.115);
    fuss(0.076, 0.004, 0.08);
    // Haltverbot, Einfahrt verboten, Vorfahrtstraße
    const verbot = new Bau();
    verbot.platte(viel(28, 0.0365), 0.01, F.rot, { fase: 0.002 }).platte(viel(28, 0.0285), 0.0125, 0x2f62b8, { fase: 0.0005 }).platte([[-0.0225, 0.0135], [-0.0145, 0.021], [0.0225, -0.0135], [0.0145, -0.021]], 0.0145, F.rot, { fase: 0 });
    b.dazu(verbot, { at: [-0.076, 0.118, 0.01], rot: [0, 0.12, 0] });
    const zu = new Bau();
    zu.platte(viel(30, 0.0445), 0.01, F.weiss, { fase: 0.002 }).platte(viel(30, 0.0405), 0.0125, F.rot, { fase: 0.0005 }).platte(eck(0.054, 0.0135), 0.0145, F.weiss, { fase: 0 });
    b.dazu(zu, { at: [0, 0.158, -0.01] });
    schildchen(b, viel(4, 0.046), viel(4, 0.0355), F.weiss, F.gelb, { at: [0.076, 0.122, 0.01], rot: [0, -0.12, 0] });
    return b.kasten(0.225, 0.014, 0.075, 0xd2a36c, { at: [0, -0.007, 0], rund: 0.004 });
  },
  // Rot und Gelb, ringsum schweben schon welche
  seifenblasen: (b) => {
    for (const [x, farbe, kappe] of [[-0.036, F.rot, F.gelb], [0.036, F.gelb, F.rot]]) {
      b.dreh([[0, 0], [0.026, 0], [0.0285, 0.006], [0.0285, 0.078], [0.0235, 0.088], [0.0155, 0.092], [0.0155, 0.1]], farbe, { at: [x, 0, 0], fein: 24, art: 'glanz' });
      b.rolle(0.0185, 0.0185, 0.026, kappe, { at: [x, 0.096, 0], fein: 18 });
      b.platte(rund(0.0165, 0, 0), 0.003, F.weiss, { at: [x, 0.044, 0.028], fase: 0 });
      for (const [dx, dy, r] of [[-0.005, 0.003, 0.0052], [0.006, -0.003, 0.004], [0.004, 0.0075, 0.0028]]) b.ring(r, 0.0009, 0x5aa9c9, { at: [x + dx, 0.044 + dy, 0.0298], fein: 14 });
    }
    // der Ring zum Pusten steckt noch in der roten
    b.rolle(0.0026, 0.0026, 0.06, 0x4f8ad0, { at: [-0.036, 0.12, 0], fein: 8 }).ring(0.0175, 0.0028, 0x4f8ad0, { at: [-0.036, 0.196, 0], fein: 24 });
    const blasen = [[-0.09, 0.15, 0.02, 0.024], [0.03, 0.2, -0.01, 0.031], [0.1, 0.13, 0.02, 0.019], [-0.105, 0.06, 0.03, 0.013], [0.082, 0.205, 0.012, 0.014], [-0.002, 0.155, 0.03, 0.012]];
    for (const [x, y, z, r] of blasen) b.kugel(r * 0.16, 0xffffff, { at: [x - r * 0.4, y + r * 0.45, z + r * 0.72], fein: 7 });
    for (const [i, [x, y, z, r]] of blasen.entries()) b.kugel(r, [0xbfe6ff, 0xf6c9ff, 0xd8ffd9][i % 3], { at: [x, y, z], fein: 22, art: 'glas' });
    return b;
  },
  // zwei Stück: ein Stern und die Krone vom „King“
  sammelkarten: (b) => {
    const blattchen = (rahmen, feld, bild) => {
      const g = new Bau();
      g.platte(eck(0.108, 0.152), 0.003, F.weiss, { fase: 0.001 }).platte(eck(0.1, 0.144), 0.0042, rahmen, { fase: 0, art: 'glanz' }).platte(eck(0.086, 0.076, 0, 0.022), 0.0054, feld, { fase: 0 });
      for (const [y, w] of [[-0.034, 0.078], [-0.046, 0.066], [-0.058, 0.074]]) g.platte(eck(w, 0.0062, (w - 0.086) / 2, y), 0.0054, 0xfff6df, { fase: 0 });
      return bild(g);
    };
    const eins = blattchen(0xf3b530, 0x5a3d9a, (g) => {
      for (let i = 0; i < 10; i++) g.platte([[0, 0], [Math.sin(i * 0.628 - 0.12) * 0.036, Math.cos(i * 0.628 - 0.12) * 0.036], [Math.sin(i * 0.628 + 0.12) * 0.036, Math.cos(i * 0.628 + 0.12) * 0.036]], 0.0062, 0x7d5cc4, { at: [0, 0.022, 0], fase: 0 });
      return g.platte(stern(0.026, 0.0115), 0.0085, F.gelb, { at: [0, 0.022, 0], fase: 0.001, art: 'glanz' });
    });
    const zwei = blattchen(0xc3ccd4, 0x2f8a6a, (g) => {
      g.platte([[-0.027, -0.016], [0.027, -0.016], [0.031, 0.017], [0.0145, 0.002], [0, 0.024], [-0.0145, 0.002], [-0.031, 0.017]], 0.0085, F.gold, { at: [0, 0.02, 0], fase: 0.001, art: 'glanz' });
      for (const [x, y, c] of [[-0.031, 0.02, F.rot], [0, 0.027, F.blau], [0.031, 0.02, F.rot]]) g.kugel(0.0042, c, { at: [x, 0.02 + y, 0.004], fein: 9, art: 'glanz' });
      return g;
    });
    b.dazu(zwei, { at: [0.036, 0.086, -0.005], rot: [0, 0, -0.24] });
    return b.dazu(eins, { at: [-0.034, 0.086, 0.005], rot: [0, 0, 0.16] });
  },
  // bunt verdreht und größer als sein Kopf
  flummi: (b) => {
    const [r, um, farben] = [0.106, 2.4, [0xf08a1f, 0xf6c637, 0xd93a7c, F.weiss, 0x7d4fb8, 0x35b0a8]];
    const g = verforme(new THREE.SphereGeometry(r, 48, 32), (v) => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), (um * v.y) / r));
    return b.form(g, (x, y, z) => {
      const a = Math.atan2(x, z) - (um * y) / r - TAU / 4;
      return farben[Math.floor((((a / TAU) % 1) + 2) * 12) % 6];
    }, { at: [0, 0.095, 0], rot: [0.5, 0, 0.35], art: 'glanz' });
  },
  // hundert Seiten, jede mit ihrer Zahl: rund wie ein Golfball
  wuerfel: (b) => {
    const r = 0.084;
    const mitte = new THREE.Vector3(0, 0.085, 0);
    const achse = new THREE.Vector3(1, 0, 0);
    b.kugel(r * 0.985, 0xcdbf9c, { fein: 30, at: mitte.toArray() });
    b.teile.zahlen = [];
    // Zehn Breitenkreise mit Platz für je eine Scheibe pro Zahl. Oben Adams Wurf aus Hannover,
    // leicht zum Betrachter geneigt. Die Schrift folgt der Waagerechten im Bild.
    let i = 0;
    for (const [reihe, anzahl] of [1, 6, 11, 14, 18, 18, 14, 11, 6, 1].entries()) {
      const polar = (reihe * Math.PI) / 9;
      const q = Math.sin(polar);
      for (let k = 0; k < anzahl; k++) {
        const a = ((k + (reihe % 2) / 2) * TAU) / anzahl;
        const n = new THREE.Vector3(q * Math.sin(a), Math.cos(polar), q * Math.cos(a)).applyAxisAngle(achse, 0.15);
        const rechts = achse.clone().projectOnPlane(n).normalize();
        const oben = new THREE.Vector3().crossVectors(n, rechts);
        const lage = new THREE.Matrix4().makeBasis(rechts, oben, n).setPosition(mitte.clone().addScaledVector(n, r + 0.0018));
        const rand = new THREE.CylinderGeometry(0.0136, 0.014, 0.006, 12, 1, true);
        b.form(rand.rotateX(Math.PI / 2).translate(0, 0, -0.003).applyMatrix4(lage), PAL.marking, { art: 'glanz' });
        // Das Zahlenblatt in mitbringsel.js hat zehn Spalten. Einen kleinen Rand für die Filterung lassen.
        const feld = i === 0 ? 11 : i === 11 ? 0 : i;
        i++;
        const scheibe = new THREE.CircleGeometry(0.0136, 12);
        const uv = scheibe.attributes.uv;
        for (let j = 0; j < uv.count; j++) {
          const u = (feld % 10) + 0.5 + 0.94 * (uv.getX(j) - 0.5);
          const v = Math.floor(feld / 10) + 0.5 - 0.94 * (uv.getY(j) - 0.5);
          uv.setXY(j, u / 10, 1 - v / 10);
        }
        b.teile.zahlen.push(scheibe.applyMatrix4(lage));
      }
    }
    return b;
  },

  // --- Gemüseladen
  bananen: (b) => {
    for (let i = 0; i < 3; i++) banane(b, 0.215, { at: [(i - 1) * 0.004, 0.085 - i * 0.021, -0.012 + i * 0.021], rot: [0.12 * (i - 1), 0, 0.06 * (1 - i)] });
    return b.strang([[0.1, 0.125, -0.008], [0.112, 0.144, 0.004]], () => 0.0105, 0x7a6a34, { stuecke: 3, fein: 9 });
  },
  // am Spieß, mit reichlich Pfeffer
  gurke: (b) => {
    const g = new Bau();
    g.kapsel(0.034, 0.125, (x, y) => (Math.abs(y) > 0.088 ? 0x7a9a3c : 0x5c8a34), { krumm: 1.6, schlank: 0.2, fein: 22, art: 'glanz' });
    const rnd = folge(19);
    const auf = (y, a, r) => [Math.cos(a) * r * (1 - 0.2 * (y / 0.0965) ** 2) + 1.6 * y * y, y, Math.sin(a) * r * (1 - 0.2 * (y / 0.0965) ** 2)];
    for (let i = 0; i < 40; i++) g.kugel(0.0042, 0x74a048, { at: auf(-0.062 + rnd() * 0.124, i * 2.4, 0.0325), fein: 7, art: 'glanz' });
    for (let i = 0; i < 70; i++) g.kugel(0.0019, i % 4 ? F.schwarz : 0x8a6a4a, { at: auf(-0.06 + rnd() * 0.122, rnd() * TAU, 0.0348), fein: 5 });
    b.dazu(g, { at: [0, 0.125, 0], rot: [0, 0, -0.1] });
    b.rolle(0.0045, 0.0045, 0.14, F.holz, { at: [0, -0.085, 0], fein: 8 });
    // eine Serviette um den Stiel
    return b.dreh([[0.012, 0], [0.03, 0.022], [0.043, 0.05], [0.04, 0.05], [0.008, 0.004]], (x, y, z) => (Math.sin(Math.atan2(z, x) * 7) > 0.2 ? 0xe9e2d2 : F.papier), { at: [0, 0.002, 0], fein: 28 });
  },
  apfel: (b) => {
    frucht(b, [[0, 0.012], [0.02, 0.003], [0.045, 0.005], [0.074, 0.032], [0.085, 0.078], [0.078, 0.118], [0.052, 0.143], [0.026, 0.143], [0.008, 0.129], [0, 0.126]], (x, y, z) => {
      const a = Math.atan2(z, x);
      const streif = Math.sin(a * 13 + Math.sin(y * 70) * 0.8) * 0.5 + Math.sin(a * 5 + 1) * 0.4;
      return y > 0.128 && Math.hypot(x, z) < 0.03 ? 0xcfc04a : streif + (y - 0.06) * 6 > -0.2 ? 0xc92f28 : 0xe9a838;
    }, { fein: 65 });
    stiel(b, 0.122, 0.045, 0.012);
    blatt(b, 0.056, 0.03, LAUB, { at: [0.008, 0.15, 0], rot: [0.35, 0, -1.05] });
    return b.kugel(0.0085, 0xfff3e6, { at: [-0.044, 0.107, 0.056], rot: [0, 0, 0.5], s: [0.7, 1.6, 0.4], fein: 9 });
  },
  // schön, und keiner hat sie angetatscht
  birne: (b) => {
    const farbe = (x, y, z) => {
      const p = Math.sin(x * 900) * Math.sin(y * 830) * Math.sin(z * 770);
      return x > 0.03 - (y - 0.06) * 0.2 && y < 0.12 && y > 0.02 && z > -0.03 ? 0xd9a43a : p > 0.62 ? 0x9a8f32 : 0xb9c24a;
    };
    frucht(b, [[0, 0.01], [0.02, 0.002], [0.045, 0.005], [0.07, 0.03], [0.075, 0.06], [0.064, 0.092], [0.044, 0.122], [0.033, 0.15], [0.028, 0.172], [0.016, 0.184], [0, 0.182]], farbe);
    stiel(b, 0.18, 0.04, -0.012);
    blatt(b, 0.054, 0.028, LAUB, { at: [-0.006, 0.206, 0], rot: [0.35, 0, -1.15] });
    return b.kugel(0.008, 0xf6f4d2, { at: [-0.036, 0.082, 0.056], rot: [0, 0, 0.35], s: [0.7, 1.7, 0.4], fein: 9 });
  },

  // --- Imbiss
  // zwei Dönerbrote zum Aufklappen, und innen gähnt es
  fladen: (b) => {
    const [bx, bz, hinten] = [0.074, 0.066, -0.046];
    const umriss = rund(1, 0, 0, 1, 40).map(([x, y]) => [x * bx, Math.max(hinten, y * bz)]);
    // eine Hälfte, die Krume oben bei y = 0, darunter die Kruste
    const haelfte = (sesam) => {
      const g = new Bau();
      const kruste = verforme(new THREE.SphereGeometry(1, 40, 12, 0, TAU, Math.PI / 2, Math.PI / 2), (v) => v.set(v.x * bx * 1.09, v.y * 0.032, Math.max(hinten, v.z * bz * 1.09)));
      g.form(kruste, (x, y, z) => (Math.sin(x * 150 + 1) * Math.sin(z * 170 + y * 60) > 0.5 ? 0xb87430 : 0xdba052));
      g.platte(umriss.map(([x, y]) => [x * 1.085, y * 1.085]), 0.002, 0xd3954a, { rot: [Math.PI / 2, 0, 0], fase: 0 }).platte(umriss.map(([x, y]) => [x * 0.97, y * 0.97]), 0.0055, 0xfae6bd, { rot: [Math.PI / 2, 0, 0], fase: 0.001 });
      const rnd = folge(sesam);
      for (let i = 0; i < 16; i++) {
        const [a, q] = [i * 2.4, Math.sqrt((i + 0.5) / 16) * 0.8];
        g.kugel(0.0052 + rnd() * 0.004, 0xeacb92, { at: [Math.cos(a) * q * bx, 0.0024, Math.max(-0.04, Math.sin(a) * q * bz)], s: [1, 0.22, 1], fein: 8 });
        g.kugel(0.0021, i % 3 ? 0xfff3d2 : 0x2c2320, { at: [Math.cos(a) * q * bx, -0.0332 * Math.sqrt(1 - q * q), Math.max(-0.04, Math.sin(a) * q * bz)], s: [1.6, 0.6, 0.8], fein: 6 });
      }
      return g;
    };
    for (const s of [-1, 1]) {
      const g = new Bau();
      // sie hängen hinten zusammen: Die untere liegt, die obere steht dahinter
      g.dazu(haelfte(23), { at: [0, 0, -hinten] }).dazu(haelfte(29), { at: [0, -hinten * 0.98, -0.002], rot: [Math.PI / 2 - 0.16, Math.PI, 0] });
      b.dazu(g, { at: [s * 0.08, 0.052, -0.008], rot: [0.32, -s * 0.2, 0] });
    }
    return b;
  },
  currywurst: (b) => b.dazu(wurstschale(false), gekippt()),
  // mit Fähnchen: zwei Schoten, mehr nicht
  currywurst2: (b) => {
    const g = wurstschale(true);
    b.dazu(g, gekippt());
    b.rolle(0.0019, 0.0019, 0.11, 0xe0bd85, { at: [-0.075, 0.075, 0.0], rot: [0, 0, 0.08], fein: 6 });
    b.platte([[0, 0], [0.078, 0.004], [0.078, 0.052], [0, 0.056]], 0.002, F.papier, { at: [-0.083, 0.128, 0.001], fase: 0 });
    chili(b, { at: [-0.057, 0.172, 0.005], rot: [0, 0, 0.25], s: 0.92 });
    return chili(b, { at: [-0.027, 0.172, 0.005], rot: [0, 0, 0.25], s: 0.92 });
  },
  // nachgezählt: 15
  pommes: (b) => {
    const schachtel = [[-0.045, 0], [0.045, 0], [0.058, 0.085], [0.04, 0.076], [0, 0.071], [-0.04, 0.076], [-0.058, 0.085]];
    for (let i = 0; i < 5; i++) {
      const x = [-0.045 + i * 0.018, -0.045 + (i + 1) * 0.018];
      const oben = (q) => { const k = q / 0.045; return [k * 0.058, 0.071 + 0.014 * k * k]; };
      b.platte([[x[0], 0], [x[1], 0], oben(x[1]), oben(x[0])], 0.004, i % 2 ? F.weiss : F.rot, { at: [0, -0.015, 0.024], rot: [-0.06, 0, 0], fase: 0 });
    }
    b.platte(schachtel.map(([x, y]) => [x, y * 1.25]), 0.004, F.rot, { at: [0, -0.015, -0.022], rot: [0.06, 0, 0], fase: 0.001 });
    for (const s of [-1, 1]) b.kasten(0.004, 0.092, 0.044, ton(F.rot, 0.86), { at: [s * 0.0505, 0.03, 0.001], rot: [0, 0, -s * 0.15], rund: 0.001 });
    b.kasten(0.09, 0.004, 0.044, F.rot, { at: [0, -0.013, 0.001], rund: 0.001 });
    const rnd = folge(15);
    for (let i = 0; i < 15; i++) {
      const [k, z] = [(i % 5) - 2, Math.floor(i / 5)];
      pommes(b, 0.112 + rnd() * 0.026, { at: [k * 0.0175 + (rnd() - 0.5) * 0.004, 0.004 + z * 0.005, 0.013 - z * 0.0125], rot: [-0.05 - z * 0.05, 0, -k * 0.09 + (rnd() - 0.5) * 0.12] });
    }
    return b;
  },

  // --- Pizzeria
  // Funghi: nur Pilze. Keine Salami, er hat extra gefragt
  pizza: (b) => {
    const g = new Bau();
    g.kasten(0.262, 0.262, 0.006, PAPPE, { at: [0, 0, -0.012], rund: 0.002 });
    for (const s of [-1, 1]) g.kasten(0.262, 0.004, 0.024, ton(PAPPE, 0.88), { at: [0, s * 0.131, -0.003], rund: 0.001 }).kasten(0.004, 0.262, 0.024, ton(PAPPE, 0.88), { at: [s * 0.131, 0, -0.003], rund: 0.001 });
    g.rolle(0.119, 0.119, 0.011, 0xd9a55a, { at: [0, 0, -0.008], rot: [Math.PI / 2, 0, 0], fein: 40 });
    g.ring(0.111, 0.0125, (x, y) => (Math.sin(Math.atan2(y, x) * 7) > 0.72 ? 0x8a5426 : 0xc98a45), { fein: 44 });
    g.rolle(0.104, 0.104, 0.003, 0xc4391f, { at: [0, 0, 0.0025], rot: [Math.PI / 2, 0, 0], fein: 40 });
    const rnd = folge(27);
    for (let i = 0; i < 26; i++) {
      const [a, q] = [i * 2.4, 0.088 * Math.sqrt((i + 0.5) / 26)];
      g.kugel(0.016 + rnd() * 0.008, i % 3 ? 0xf6d984 : 0xf9e6ae, { at: [Math.cos(a) * q, Math.sin(a) * q, 0.0045], s: [1, 1, 0.16], fein: 12, art: 'glanz' });
    }
    for (let i = 0; i < 11; i++) {
      const [a, q] = [i * 2.4 + 0.6, 0.083 * Math.sqrt((i + 0.6) / 11)];
      pilzscheibe(g, 0.029, { at: [Math.cos(a) * q, Math.sin(a) * q - 0.006, 0.0105], rot: [0, 0, rnd() * TAU] });
    }
    for (let i = 0; i < 26; i++) {
      const [a, q] = [rnd() * TAU, 0.1 * Math.sqrt(rnd())];
      g.kasten(0.0042, 0.0019, 0.0015, 0x3f7d35, { at: [Math.cos(a) * q, Math.sin(a) * q, 0.0085], rot: [0, 0, rnd() * 3], rund: 0.0004 });
    }
    return b.dazu(g, { at: [0, 0.1, 0], rot: [-0.32, 0, 0] });
  },
  // auf dem Pappteller, für 99 Cent, also 1,50
  pizzastueck: (b) => {
    const g = new Bau();
    g.dreh([[0, 0], [0.09, 0], [0.122, 0.014], [0.125, 0.0135], [0.093, -0.004], [0, -0.004]].reverse(), F.papier, { fein: 40, rot: [Math.PI / 2, 0, 0], at: [0, 0, -0.012] });
    pizzastueck(g, 0.178, 0.4, { at: [0, -0.092, 0.004] });
    const rnd = folge(33);
    for (let i = 0; i < 9; i++) {
      const y = 0.03 + (i / 9) * 0.115;
      g.kugel(0.0065 + rnd() * 0.004, i % 2 ? 0xe89a34 : 0xf9dc8c, { at: [(rnd() - 0.5) * y * 0.62, y - 0.092, 0.0105], s: [1.2, 1, 0.16], fein: 10, art: 'glanz' });
    }
    blatt(g, 0.036, 0.021, LAUB, { at: [-0.012, 0.004, 0.014], rot: [0.1, 0, 0.7] });
    blatt(g, 0.03, 0.018, 0x5fae4a, { at: [0.012, 0.012, 0.014], rot: [0.1, 0, -0.9] });
    return b.dazu(g, { at: [0, 0.1, 0], rot: [-0.35, 0, 0] });
  },
  // sieht aus wie Pizza, ist aber Eis am Stiel
  pizzaeis: (b) => {
    pizzastueck(b, 0.15, 0.42, { at: [0, 0.04, 0] }, { kaese: 0xfff6e2, rand: 0xe3a652, sosse: 0xf27f9c });
    // (der Belag: Himbeeren und ein Klecks Pistazie)
    for (const [x, y] of [[0, 0.085], [-0.022, 0.125], [0.024, 0.13], [0.002, 0.155]]) {
      const g = new Bau();
      for (let i = 0; i < 12; i++) g.kugel(0.0042, 0xd3264e, { at: [Math.cos(i * 2.4) * 0.0082 * Math.sqrt((i + 0.4) / 12), Math.sin(i * 2.4) * 0.0082 * Math.sqrt((i + 0.4) / 12), 0.004 * (1 - i / 14)], fein: 7, art: 'glanz' });
      b.dazu(g, { at: [x, y, 0.0095], s: 1.15 });
    }
    for (const [x, y] of [[-0.036, 0.156], [0.042, 0.158], [-0.006, 0.11]]) b.kugel(0.0088, 0xb9dbb0, { at: [x, y, 0.007], s: [1.2, 0.9, 0.35], fein: 10, art: 'glanz' });
    b.kapsel(0.0095, 0.1, 0xe0bd85, { at: [0, 0.004, 0], s: [1, 1, 0.42], fein: 12 });
    return b.kugel(0.0065, 0xfff6e2, { at: [0.0, 0.026, 0.004], s: [0.8, 1.6, 0.7], fein: 9, art: 'glanz' });
  },

  // --- Elektroladen
  // für bis zu vier Geräte, ohne alles, also auch ohne Batterien
  fernbedienung: (b) => {
    const g = new Bau();
    g.kasten(0.068, 0.212, 0.022, 0x5f6678, { rund: 0.009, art: 'glanz' }).platte(eck(0.058, 0.2), 0.002, 0x767e92, { at: [0, 0, 0.0108], fase: 0 });
    g.rolle(0.0072, 0.0066, 0.005, F.rot, { at: [-0.018, 0.088, 0.011], rot: [Math.PI / 2, 0, 0], fein: 16, art: 'glanz' });
    // vier Knöpfe für vier Geräte
    for (let i = 0; i < 4; i++) g.kasten(0.0095, 0.006, 0.005, [F.rot, 0x4fae5a, F.gelb, F.blau][i], { at: [-0.0195 + i * 0.013, 0.067, 0.0125], rund: 0.0015, art: 'glanz' });
    for (let i = 0; i < 12; i++) g.kasten(0.0125, 0.0095, 0.005, 0xe9e6df, { at: [-0.018 + (i % 3) * 0.018, 0.047 - Math.floor(i / 3) * 0.0145, 0.0125], rund: 0.002, art: 'glanz' });
    g.ring(0.0178, 0.0046, 0xb9bec6, { at: [0, -0.036, 0.0118], fein: 28, art: 'glanz' }).rolle(0.0075, 0.0068, 0.005, 0xe9e6df, { at: [0, -0.036, 0.011], rot: [Math.PI / 2, 0, 0], fein: 18, art: 'glanz' });
    for (const s of [-1, 1]) {
      g.kasten(0.0115, 0.026, 0.005, 0xe9e6df, { at: [s * 0.0185, -0.077, 0.0125], rund: 0.003, art: 'glanz' });
      g.kasten(0.0055, 0.0012, 0.002, 0x2a2c33, { at: [s * 0.0185, -0.0705, 0.015], rund: 0.0004 });
      g.kasten(0.0055, 0.0012, 0.002, 0x2a2c33, { at: [s * 0.0185, -0.0835, 0.015], rund: 0.0004 });
    }
    g.kasten(0.0012, 0.0055, 0.002, 0x2a2c33, { at: [-0.0185, -0.0705, 0.015], rund: 0.0004 }).kasten(0.0012, 0.0055, 0.002, 0x2a2c33, { at: [0.0185, -0.0705, 0.015], rund: 0.0004 });
    g.kugel(0.012, 0x5a1420, { at: [0, 0.106, 0], s: [1.4, 0.35, 0.7], fein: 12, art: 'glanz' });
    return b.dazu(g, { at: [0, 0.1, 0], rot: [-0.12, 0.22, 0.06] });
  },
  // das sechste: Es steht auch dran
  hdmi: (b) => {
    const g = new Bau();
    const pts = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * TAU * 3.25 + 0.9;
      const r = 0.074 - (i / 64) * 0.012;
      pts.push([Math.cos(a) * r, Math.sin(a) * r, (i / 64 - 0.5) * 0.03]);
    }
    g.schnur(pts, 0.0058, 0x2f7fd6, { stuecke: 150, art: 'glanz' });
    const stecker = (o) => {
      const s = new Bau();
      s.kasten(0.03, 0.036, 0.015, 0xe3e6ea, { rund: 0.004, art: 'glanz' }).platte([[-0.0115, -0.005], [0.0115, -0.005], [0.0115, 0.002], [0.008, 0.0055], [-0.008, 0.0055], [-0.0115, 0.002]], 0.019, F.gold, { at: [0, 0.027, 0], rot: [Math.PI / 2, 0, 0], fase: 0.0005, art: 'glanz' });
      s.platte([[-0.009, -0.003], [0.009, -0.003], [0.009, 0.0015], [0.0062, 0.0036], [-0.0062, 0.0036], [-0.009, 0.0015]], 0.0195, F.schwarz, { at: [0, 0.027, 0], rot: [Math.PI / 2, 0, 0], fase: 0 });
      return g.dazu(s.rolle(0.0075, 0.0062, 0.02, 0x2f7fd6, { at: [0, -0.036, 0], fein: 12 }), o);
    };
    stecker({ at: [pts[0][0] - 0.022, pts[0][1] + 0.036, -0.014], rot: [0, 0, 0.42] });
    stecker({ at: [pts[64][0] + 0.047, pts[64][1] + 0.018, 0.02], rot: [0, 0, -0.62] });
    for (const a of [2.6, 5.4]) g.ring(0.0135, 0.0032, F.rot, { at: [Math.cos(a) * 0.069, Math.sin(a) * 0.069, 0], rot: [Math.PI / 2, a, 0], s: [1, 1.35, 1], fein: 18 });
    // Anhänger mit der Sechs
    g.schnur([[0.02, -0.068, 0.012], [0.012, -0.04, 0.026], [0, -0.016, 0.03]], 0.0014, F.papier, { stuecke: 10 });
    g.platte([[-0.026, -0.034], [0.026, -0.034], [0.026, 0.024], [0.012, 0.038], [-0.012, 0.038], [-0.026, 0.024]], 0.003, F.gelb, { at: [0, -0.014, 0.03], fase: 0.0006 });
    g.schnur([[0.0095, 0.0185], [-0.002, 0.0175], [-0.0105, 0.0025], [-0.0095, -0.015], [0, -0.0225], [0.0095, -0.0145], [0.0068, -0.0045], [-0.002, -0.003], [-0.009, -0.0095]].map(([x, y]) => [x, y - 0.014, 0.0325]), 0.0028, F.schwarz, { stuecke: 34 });
    return b.dazu(g, { at: [0, 0.095, 0] });
  },
  // vier dicke fürs Megafon
  batterien: (b) => {
    const g = new Bau();
    for (let i = 0; i < 4; i++) {
      const x = -0.0705 + i * 0.047;
      g.dreh([[0, 0], [0.0205, 0], [0.0215, 0.003], [0.0215, 0.108], [0.0195, 0.112], [0.009, 0.112], [0.0085, 0.1205], [0, 0.1205]], (px, y) => (y > 0.1095 || y < 0.003 ? BLECH : y > 0.074 ? 0xf3b530 : 0x2f8a6a), { at: [x, 0, 0], fein: 24, art: 'glanz' });
      // Plus oben, unten ein Blitz
      for (const [w, h] of [[0.0125, 0.0036], [0.0036, 0.0125]]) g.kasten(w, h, 0.0016, F.schwarz, { at: [x, 0.0915, 0.0214], rund: 0.0005 });
      g.platte([[0.003, 0.018], [-0.0075, -0.002], [-0.001, -0.002], [-0.003, -0.018], [0.0075, 0.003], [0.001, 0.003]], 0.002, F.gelb, { at: [x, 0.038, 0.0212], fase: 0 });
    }
    // die Banderole, sie hält alle vier zusammen
    g.kasten(0.196, 0.018, 0.0475, F.papier, { at: [0, 0.0645, 0], rund: 0.012 });
    return b.dazu(g, { at: [0, 0.03, 0], rot: [-0.08, 0, 0] });
  },

  // --- Andenken
  // ein Brunnen fürs Blech
  magnet: (b) => {
    const g = new Bau();
    const bogen = (w, h) => [[-w, -h], [w, -h], ...Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * Math.PI) * w, h * 0.35 + Math.sin((i / 14) * Math.PI) * w])];
    g.platte(bogen(0.088, 0.075), 0.014, F.gold, { fase: 0.004, art: 'glanz' }).platte(bogen(0.078, 0.066), 0.0165, 0x9fd4ec, { fase: 0.001 });
    g.platte([[-0.078, -0.066], [0.078, -0.066], [0.078, -0.028], [0.03, -0.02], [-0.02, -0.03], [-0.078, -0.018]], 0.0185, 0x6fb04e, { fase: 0.001 });
    g.platte(rund(0.014, 0.044, 0.062), 0.019, F.gelb, { fase: 0.001 });
    // Becken, Säule, Schale und das Wasser
    g.kasten(0.098, 0.022, 0.014, 0xcfc4b0, { at: [0, -0.043, 0.012], rund: 0.005 }).kasten(0.086, 0.006, 0.014, 0x5ab4dc, { at: [0, -0.031, 0.0125], rund: 0.002, art: 'glanz' });
    g.kasten(0.0125, 0.05, 0.01, 0xcfc4b0, { at: [0, -0.012, 0.012], rund: 0.003 }).kasten(0.054, 0.0095, 0.013, 0xcfc4b0, { at: [0, 0.011, 0.012], rund: 0.004 });
    for (const s of [-1, 1]) {
      g.schnur([[0, 0.018, 0.015], [s * 0.012, 0.045, 0.017], [s * 0.026, 0.03, 0.017], [s * 0.03, 0.01, 0.017]], 0.0028, 0xe6f7ff, { stuecke: 14, art: 'glanz' });
      g.schnur([[s * 0.026, 0.008, 0.0175], [s * 0.036, -0.008, 0.018], [s * 0.038, -0.03, 0.018]], 0.0024, 0xe6f7ff, { stuecke: 10, art: 'glanz' });
    }
    g.schnur([[0, 0.016, 0.015], [0, 0.05, 0.017]], 0.003, 0xe6f7ff, { stuecke: 3, art: 'glanz' }).rolle(0.022, 0.022, 0.008, 0x2b2c30, { at: [0, 0, -0.007], rot: [-Math.PI / 2, 0, 0], fein: 20 });
    return b.dazu(g, { at: [0, 0.09, 0], rot: [0, 0.12, 0.03] });
  },
  // aus Wolle, mit Ohrenklappen, Bommel und Kordeln
  madeiramuetze: (b) => {
    const streifen = (x, y) => [0x7a4a2c, 0xf3e6cc, 0x7a4a2c, 0xc98a45, 0xf3e6cc, 0x8c2f28][Math.max(0, Math.min(5, Math.floor((y + 0.004) / 0.0195)))];
    const kuppel = new THREE.LatheGeometry([[0.088, 0], [0.092, 0.012], [0.09, 0.03], [0.082, 0.056], [0.066, 0.082], [0.042, 0.1], [0.018, 0.109], [0, 0.111]].map(([x, y]) => new THREE.Vector2(x, y)), 60);
    verforme(kuppel, (v) => v.multiply(new THREE.Vector3(1, 0, 0.92).multiplyScalar(1 + 0.012 * Math.sin(Math.atan2(v.z, v.x) * 30)).setY(1)));
    b.form(kuppel, streifen, { at: [0, 0.075, 0] }).ring(0.0885, 0.0095, 0x8c2f28, { at: [0, 0.078, 0], rot: [Math.PI / 2, 0, 0], s: [1, 0.92, 1], fein: 40 });
    for (let i = 0; i < 16; i++) b.kugel(0.0135, i % 3 ? 0xf3e6cc : 0xc98a45, { at: [Math.cos(i * 2.4) * 0.016 * Math.sin((i / 15) * 3), 0.196 + Math.cos((i / 15) * 3) * 0.013, Math.sin(i * 2.4) * 0.016 * Math.sin((i / 15) * 3)], fein: 9 });
    for (const s of [-1, 1]) {
      const g = new Bau();
      g.platte([[-0.034, 0], [0.034, 0], [0.032, -0.036], [0.018, -0.062], [0, -0.07], [-0.018, -0.062], [-0.032, -0.036]], 0.011, (x, y) => (y < -0.05 ? 0x7a4a2c : y < -0.028 ? 0xf3e6cc : 0x7a4a2c), { fase: 0.004 });
      b.dazu(g, { at: [s * 0.083, 0.082, 0.012], rot: [0, s * 1.15, 0] });
      const zopf = [[s * 0.083, 0.012, 0.012], [s * 0.079, -0.012, 0.016], [s * 0.084, -0.036, 0.012], [s * 0.079, -0.058, 0.016]];
      b.strang(zopf, (t) => 0.0042 + 0.0009 * Math.sin(t * 40), 0xc98a45, { stuecke: 26, fein: 7 }).kugel(0.0105, 0xf3e6cc, { at: zopf[3], s: [0.8, 1.3, 0.8], fein: 9 });
    }
    return b;
  },
  // der steinerne Ritter vom Bremer Marktplatz, in klein: Schwert vor der Schulter, Schild vor der Brust
  roland: (b) => {
    const [stein, hell, dunkel] = [0xb9b2a4, 0xd2ccbe, 0x918a7d];
    b.kasten(0.092, 0.018, 0.07, dunkel, { at: [0, 0.0, 0], rund: 0.003 }).kasten(0.076, 0.022, 0.056, stein, { at: [0, 0.019, 0], rund: 0.003 });
    b.kasten(0.03, 0.17, 0.018, stein, { at: [0, 0.113, -0.024], rund: 0.003 });
    // der gotische Baldachin über ihm
    b.kasten(0.066, 0.008, 0.052, hell, { at: [0, 0.2, -0.004], rund: 0.002 });
    for (const x of [-0.026, 0, 0.026]) b.form(new THREE.ConeGeometry(0.0085, 0.032, 4), hell, { at: [x, 0.218 + (x ? 0 : 0.008), -0.004], rot: [0, Math.PI / 4, 0] });
    for (const s of [-1, 1]) {
      b.strang([[s * 0.012, 0.03, 0.004], [s * 0.0135, 0.058, 0.0075], [s * 0.012, 0.088, 0.002]], (t) => 0.0078 + t * 0.0028, stein, { stuecke: 9, fein: 10 }).kugel(0.0095, dunkel, { at: [s * 0.0125, 0.031, 0.011], s: [0.85, 0.6, 1.5], fein: 10 });
      b.kugel(0.0062, hell, { at: [s * 0.0135, 0.06, 0.0135], fein: 9 });
    }
    b.dreh([[0, 0.082], [0.021, 0.082], [0.0245, 0.092], [0.019, 0.112], [0.0235, 0.132], [0.0185, 0.15], [0.008, 0.156], [0, 0.156]], stein, { fein: 20 }).ring(0.0205, 0.0036, F.gold, { at: [0, 0.104, 0], rot: [Math.PI / 2, 0, 0], fein: 22 });
    // Kopf mit Locken bis zur Schulter, freundlich
    b.kugel(0.0165, hell, { at: [0, 0.172, 0.003], s: [0.9, 1.08, 0.95], fein: 16 });
    for (let i = 0; i < 13; i++) {
      const a = -2.2 + (i / 12) * 4.4;
      b.kugel(0.0072, stein, { at: [Math.sin(a) * 0.0158, 0.17 + Math.cos(a) * 0.0145, -0.0035], fein: 8 });
      if (i < 3 || i > 9) b.kugel(0.0062, stein, { at: [Math.sin(a) * 0.0175, 0.161 + Math.cos(a) * 0.0105, -0.0005], fein: 8 });
    }
    for (const s of [-1, 1]) b.kugel(0.0019, F.schwarz, { at: [s * 0.0058, 0.175, 0.0178], fein: 7 });
    b.schnur([[-0.0052, 0.1665, 0.0174], [0, 0.1648, 0.0184], [0.0052, 0.1665, 0.0174]], 0.0009, dunkel, { stuecke: 8 });
    // rechter Arm mit dem Schwert, links der Schild
    b.strang([[0.0215, 0.142, 0], [0.0335, 0.122, 0.006], [0.0275, 0.108, 0.019]], () => 0.0066, stein, { stuecke: 9, fein: 9 });
    b.kasten(0.0072, 0.098, 0.0028, BLECH, { at: [0.0285, 0.158, 0.0205], rund: 0.001, art: 'glanz' }).kasten(0.026, 0.0052, 0.0058, F.gold, { at: [0.0285, 0.109, 0.0205], rund: 0.0015, art: 'glanz' }).rolle(0.0026, 0.0026, 0.013, 0x5a3a22, { at: [0.0285, 0.094, 0.0205], fein: 8 }).kugel(0.0042, F.gold, { at: [0.0285, 0.0925, 0.0205], fein: 9, art: 'glanz' });
    b.strang([[-0.0215, 0.142, 0], [-0.032, 0.124, 0.006], [-0.018, 0.113, 0.02]], () => 0.0066, stein, { stuecke: 9, fein: 9 });
    const wappen = (k) => [[-0.0165, 0.0195], [0.0165, 0.0195], [0.0165, 0], [0.0105, -0.015], [0, -0.0235], [-0.0105, -0.015], [-0.0165, 0]].map(([x, y]) => [x * k, y * k]);
    return schildchen(b, wappen(1), wappen(0.82), F.gold, 0xf6e3a0, { at: [-0.012, 0.118, 0.028], rot: [0, -0.15, 0.05] }).dazu(new Bau().platte([[0, 0.012], [0.003, 0.007], [0.0105, 0.009], [0.0088, 0], [0.004, -0.002], [0.0028, -0.011], [0, -0.0135], [-0.0028, -0.011], [-0.004, -0.002], [-0.0088, 0], [-0.0105, 0.009], [-0.003, 0.007]], 0.002, F.schwarz, { fase: 0 }), { at: [-0.0112, 0.118, 0.0358], rot: [0, -0.15, 0.05] });
  },

  // --- Scambetrugstüte: noch weiß keiner, was drin ist
  scamtuete: (b) => {
    papiertuete(b, 0.178, 0.205, 0.098, 0xc99a5e, { zacken: 8 });
    for (const s of [1, -1]) fragezeichen(b, 0.118, s > 0 ? F.rot : 0x2c4a8c, { at: [0, 0.036, s * 0.0515], rot: [0, s > 0 ? 0 : Math.PI, 0] });
    return b;
  },
};

/** Wie er es hält (mitbringsel.js haltVon). */
export const LADEN_HALT = {
  einkaufswagen: { halb: 0.08, tief: 0.047 }, guthabenkarte: { halb: 0.084, tief: 0.004 },
  tortenboden: { halb: 0.135, tief: 0.02 }, brezel: { halb: 0.12, tief: 0.04 }, kekse: { halb: 0.08, tief: 0.04 },
  himmelblau: { halb: 0.035, tief: 0.02 }, zuckerwatte: { halb: 0.03, tief: 0.02 }, zweikugeln: { halb: 0.066, tief: 0.04 },
  bananensaft: { halb: 0.064, tief: 0.06 }, kakao: { halb: 0.066, tief: 0.045 }, baumgetraenk: { halb: 0.058, tief: 0.05 },
  gummipilze: { halb: 0.11, tief: 0.035 }, gemischtetuete: { halb: 0.05, tief: 0.02 }, trinkpaeckchen: { halb: 0.06, tief: 0.045 },
  indischekekse: { halb: 0.105, tief: 0.04 }, los: { halb: 0.06, tief: 0.03 },
  leeresbuch: { halb: 0.13, tief: 0.05 }, froschkarte: { halb: 0.118, tief: 0.05 }, krimi: { halb: 0.085, tief: 0.05 },
  rose: { halb: 0.028, tief: 0.01 }, blume: { halb: 0.055, tief: 0.0 }, blumentopf: { halb: 0.095, tief: 0.03 },
  verkehrsschilder: { halb: 0.118, tief: 0.0 }, seifenblasen: { halb: 0.07, tief: 0.04 }, sammelkarten: { halb: 0.085, tief: 0.05 },
  flummi: { halb: 0.105, tief: 0.06 }, wuerfel: { halb: 0.09, tief: 0.05 },
  bananen: { halb: 0.105, tief: 0.04 }, gurke: { halb: 0.03, tief: 0.01 }, apfel: { halb: 0.085, tief: 0.05 }, birne: { halb: 0.076, tief: 0.05 },
  fladen: { halb: 0.14, tief: 0.05 }, currywurst: { halb: 0.112, tief: 0.04 }, currywurst2: { halb: 0.112, tief: 0.04 }, pommes: { halb: 0.058, tief: 0.02 },
  pizza: { halb: 0.135, tief: 0.05 }, pizzastueck: { halb: 0.12, tief: 0.05 }, pizzaeis: { halb: 0.022, tief: 0.02 },
  fernbedienung: { halb: 0.042, tief: 0.04 }, hdmi: { halb: 0.09, tief: 0.05 }, batterien: { halb: 0.1, tief: 0.02 },
  magnet: { halb: 0.09, tief: 0.05 }, madeiramuetze: { halb: 0.095, tief: 0.0 }, roland: { halb: 0.052, tief: 0.02 },
  scamtuete: { halb: 0.092, tief: 0.06 },
};
