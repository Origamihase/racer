// Was zwischen den Bäumen der Gegenden liegt und wächst (24.12.2026, siehe baumarten.js): Findlinge und Felstürme,
// Heidekraut, Schilf, Weidenröschen auf dem Kahlschlag, Baumstümpfe und Holzpolter. Wo was vorkommt, sagt
// xxl/gegend.js, gestellt wird es in xxl/forest.js, als Instanzen im Stoff der Pflanzen (Heide, Schilf und
// Weidenröschen wiegen sich im Wind) oder in dem der Häuser (Stein und Holz).
//
// Steine sind hell und ohne eigene Farbe gebaut: Die Farbe der Instanz macht daraus Granit, Kalk, Basalt oder
// Buntsandstein (STEINFARBEN).
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, tube, face, fuse, formen, tone, blend, paint, disc } from './shapes.js';
import { mulberry32, ohneWurf } from '../../util.js';
import { RINDE } from '../../curve.js';

const TAU = Math.PI * 2;

/** Gestein je Gegend: Töne der Instanz auf den hellen Steinen, kein Brocken gleicht genau dem nächsten. */
export const STEINFARBEN = {
  granit: [0xc2c3c4, 0xb3b6b8, 0xcfcdc8],
  kalk: [0xf4efe0, 0xe8e2d2, 0xfbf8ee],
  basalt: [0x85878d, 0x787b82, 0x929497],
  buntsandstein: [0xd39a7e, 0xc58a70, 0xdcaa8c],
  sandstein: [0xe2cda4, 0xd4bc92, 0xead8b6],
  schiefer: [0x9a9da6, 0x8b8f9a, 0xa9acb2],
  wueste: [0xdba47c, 0xcd946e, 0xe5b48e],
};

// --- Stein ----------------------------------------------------------------------------------------------------------
/**
 * Brocken um at, Halbachsen r: ein verbeulter Zwanzigflächner mit weichen Kanten, oben heller. eckig: 2 ein Ei, mehr
 * zieht ihn zum Quader (Sandstein bricht in Blöcken).
 */
function brocken(at, r, seed, d = 1, eckig = 2.4) {
  const rnd = mulberry32(seed);
  const g = new THREE.IcosahedronGeometry(1, d);
  const P = g.attributes.position;
  const N = g.attributes.normal;
  // Beulen: drei Wellen in festen, je Stein anderen Richtungen (dieselbe Ecke rückt in jedem ihrer Dreiecke gleich)
  const W = Array.from({ length: 4 }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, 1.6 + rnd() * 1.6, rnd() * TAU]);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const q = (Math.abs(v.x) ** eckig + Math.abs(v.y) ** eckig + Math.abs(v.z) ** eckig) ** (-1 / eckig);
    const k = q + W.reduce((s, [x, y, z, f, p]) => s + 0.075 * Math.sin((v.x * x + v.y * y + v.z * z) * f * 2 + p), 0);
    P.setXYZ(i, at[0] + v.x * r[0] * k, at[1] + v.y * r[1] * k, at[2] + v.z * r[2] * k);
    v.set(v.x / r[0], v.y / r[1], v.z / r[2]).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  // halb die runde Normale, halb die der Fläche: Kanten bleiben zu sehen, der Stein wirkt trotzdem weich
  const f = g.clone();
  f.computeVertexNormals();
  const F = f.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    v.set(N.getX(i) + F.getX(i) * 1.2, N.getY(i) + F.getY(i) * 1.2, N.getZ(i) + F.getZ(i) * 1.2).normalize();
    N.setXYZ(i, v.x, v.y, v.z);
  }
  return paint(g, [0xcfccc6, 0xffffff], { ao: 0.28, under: 0.2, y0: 0, y1: at[1] + r[1] });
}
/** Findling, liegt halb im Boden: ein großer und ein kleiner Brocken. */
const felsNah = () => fuse(brocken([0, 0.35, 0], [1.0, 0.75, 0.85], 7), brocken([0.95, 0.12, 0.55], [0.5, 0.36, 0.44], 11));
// (der gröbere Körper hat dieselben Ecken und weniger Fläche dazwischen, deshalb ist er etwas größer)
const felsMitte = () => fuse(brocken([0, 0.35, 0], [1.09, 0.82, 0.93], 7, 0), brocken([0.95, 0.12, 0.55], [0.55, 0.4, 0.48], 11, 0));
/**
 * Felsturm: zwei Pfeiler aus gerundeten Blöcken mit waagrechten Fugen dazwischen, wie sie im Elbsandstein, im
 * Pfälzerwald oder (als „Wollsäcke“) im Fichtelgebirge stehen; 7 m hoch.
 */
const TURM = [
  [[-0.1, 0.9, 0], [1.75, 1.5, 1.5], 3], [[0.05, 3.0, -0.05], [1.5, 1.2, 1.32], 5], [[-0.12, 4.75, 0.08], [1.56, 0.92, 1.36], 7],
  [[0.06, 6.1, 0], [1.2, 0.86, 1.08], 11], [[1.75, 0.8, 0.5], [1.15, 1.35, 1.1], 13], [[1.62, 2.75, 0.42], [0.98, 0.98, 0.95], 17],
];
const turmNah = () => fuse(TURM.map(([at, r, s]) => brocken(at, r, s, 1, 4.5)));
const turmMitte = () => fuse(TURM.map(([at, r, s]) => brocken(at, r.map((v) => v * 1.1), s, 0, 4.5)));

// --- Kraut ----------------------------------------------------------------------------------------------------------
/** Halbkugel ohne Boden: Fuß auf y = 0. */
export function kuppel(at, r, h, seg, ringe, col, o = {}) {
  // (mit einem Ring ein flacher Kegel: So klein in der Ferne sieht man die Rundung nicht mehr)
  const g = (ringe > 1 ? new THREE.SphereGeometry(1, seg, ringe, 0, TAU, 0, Math.PI / 2) : new THREE.ConeGeometry(1, 1, seg, 1, true).translate(0, 0.5, 0)).scale(r, h, r).translate(...at);
  return paint(g, col, { ao: 0.5, y0: 0, y1: h, weich: true, ...o });
}
const HEIDE = [[0, 0, 0, 0.62, 0.46], [0.6, 0, 0.28, 0.46, 0.36], [-0.56, 0, 0.3, 0.44, 0.34], [0.2, 0, -0.55, 0.48, 0.38], [-0.45, 0, -0.42, 0.38, 0.3]];
// (der Kegel der Fernform zeigt viel vom Fuß und wenig von der Spitze, sein Fuß trägt deshalb schon etwas Blüte)
const heideAus = (n, seg, ringe, k = 1) =>
  fuse(
    HEIDE.slice(0, n).map(([x, , z, r, h], i) => {
      const bluete = i % 2 ? PAL.heide[1] : PAL.heide[2];
      return kuppel([x, 0, z], r * k, h * k, seg, ringe, [ringe > 1 ? PAL.heide[0] : blend(PAL.heide[0], bluete, 0.3), bluete]);
    }),
  );
const heide = { nah: () => heideAus(5, 7, 3), mitte: () => heideAus(4, 4, 2, 1.085), fern: () => heideAus(3, 4, 1, 1.37) };

/** Halm oder Blatt: schmale, gebogene Fläche, von beiden Seiten zu sehen. */
function halm(x, z, a, l, h, b, col) {
  const pos = [];
  const c = Math.cos(a);
  const s = Math.sin(a);
  const p = (t, q) => [x + s * l * t * t + c * b * q * (1 - t), h * t, z + c * l * t * t - s * b * q * (1 - t)];
  const drei = (u, v, w) => pos.push(...u, ...v, ...w, ...u, ...w, ...v);
  drei(p(0, -1), p(0, 1), p(0.55, 1));
  drei(p(0, -1), p(0.55, 1), p(0.55, -1));
  drei(p(0.55, -1), p(0.55, 1), p(1, 0));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = [];
  for (let i = 0; i < pos.length / 3; i++) nrm.push(s * 0.5, 0.8, c * 0.5);
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return paint(g, col, { ao: 0.4, y0: 0, y1: h, weich: true });
}
function schilfAus(n, kolben, breit) {
  const rnd = mulberry32(9);
  const teile = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU;
    const r = 0.75 * Math.sqrt(rnd());
    teile.push(halm(Math.sin(a) * r, Math.cos(a) * r, rnd() * TAU, 0.25 + rnd() * 0.45, 1.5 + rnd() * 0.8, breit, PAL.schilf));
  }
  for (let i = 0; i < kolben; i++) {
    const a = i * 2.4;
    const [x, z] = [Math.sin(a) * 0.4, Math.cos(a) * 0.4];
    const h = 1.9 + rnd() * 0.35;
    teile.push(rod(0.018, 0.014, h, { at: [x, 0, z], seg: 3, col: PAL.schilf[1], ao: 0, weich: true }), rod(0.055, 0.05, 0.34, { at: [x, h - 0.1, z], seg: 5, col: PAL.kolben, ao: 0, weich: true }));
  }
  return fuse(teile);
}
const schilf = { nah: () => schilfAus(17, 3, 0.09), mitte: () => schilfAus(9, 2, 0.185), fern: () => schilfAus(3, 0, 0.56) };

/**
 * Weidenröschen: rosa Kerzen über schmalem Laub, die ersten Blumen auf jedem Kahlschlag. Von Oktober bis April (duerr) stehen
 * davon noch die braunen Stängel mit den leeren Fruchtständen.
 */
function roeschenAus(n, seg, k = 1, hell = 1, duerr = false) {
  const [laub, kerze] = duerr ? [PAL.duerr[0], PAL.duerr.slice(1)] : [PAL.crown[1], PAL.roeschen];
  const rnd = mulberry32(21);
  const teile = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = 0.16 + 0.42 * Math.sqrt(i / n);
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const h = 1.05 + rnd() * 0.45;
    teile.push(rod(0.1 * k, 0.03 * k, h * 0.55, { at: [x, 0, z], seg: 3, col: tone(laub, hell), ao: 0.3, weich: true }));
    const g = new THREE.ConeGeometry((duerr ? 0.06 : 0.085) * k, h * 0.62, seg, 1, true).translate(x, h * 0.78, z);
    teile.push(paint(g, kerze.map((c) => tone(c, hell)), { ao: 0, weich: true }));
  }
  return fuse(teile);
}
const roeschen = { nah: () => roeschenAus(13, 4), mitte: () => roeschenAus(6, 3, 2.05, 0.965), fern: () => roeschenAus(3, 3, 3.9, 0.91) };
const roeschenWinter = { nah: () => roeschenAus(13, 4, 1, 1, true), mitte: () => roeschenAus(6, 3, 2.05, 0.98, true), fern: () => roeschenAus(3, 3, 3.9, 0.93, true) };

// --- Holz -----------------------------------------------------------------------------------------------------------
const SCHNITT = tone(PAL.wood, 1.32);
/** Baumstumpf: kurzer Stamm mit Wurzelanlauf, oben die helle Schnittfläche. */
const stumpf = () => fuse(
  rod(0.5, 0.36, 0.28, { at: [0, -0.06, 0], seg: 8, col: tone(PAL.trunk, 0.86), weich: RINDE }),
  rod(0.36, 0.34, 0.26, { at: [0, 0.2, 0], seg: 8, col: PAL.trunk, ao: 0, weich: RINDE }),
  disc(0.34, { seg: 8, at: [0, 0.46, 0], col: SCHNITT, ao: 0 }),
  tube([[0.3, 0.12, 0.1], [0.62, 0.02, 0.24], [0.85, -0.1, 0.3]], 0.12, { r1: 0.04, seg: 4, steps: 2, col: tone(PAL.trunk, 0.86), ao: 0, weich: RINDE }),
  tube([[-0.25, 0.12, -0.18], [-0.52, 0.02, -0.42], [-0.7, -0.1, -0.55]], 0.12, { r1: 0.04, seg: 4, steps: 2, col: tone(PAL.trunk, 0.86), ao: 0, weich: RINDE }),
);
/**
 * Holzpolter am Weg: vier Lagen Stämme, 4 m lang quer zur Straße, die hellen Schnittflächen zur Straße (+x), 5 m
 * breit, 1,7 m hoch, vorn zwei Pflöcke.
 */
function polterAus(seg) {
  const rnd = mulberry32(5);
  const teile = [];
  const r = 0.25;
  const kern = new THREE.Color(tone(PAL.wood, 0.95));
  for (let j = 0; j < 4; j++) {
    const n = 10 - j;
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * r * 1.96 + (rnd() - 0.5) * 0.03;
      const y = r + j * r * 1.7;
      const k = 0.88 + rnd() * 0.14;
      const vorn = 2 + (rnd() - 0.5) * 0.3;
      // (vom Mantel sieht man nur die oberste Lage und die Enden der übrigen)
      if (j === 3 || i === 0 || i === n - 1) {
        const g = new THREE.CylinderGeometry(r * k, r * k, 4, seg, 1, true).rotateZ(-Math.PI / 2).translate(vorn - 2, y, z);
        teile.push(paint(g, tone(PAL.trunk, 0.86 + rnd() * 0.3), { ao: 0, weich: RINDE }));
      }
      // Schnittfläche: hell, zur Mitte das dunklere Kernholz
      const kopf = paint(new THREE.CircleGeometry(r * k, seg).rotateY(Math.PI / 2).translate(vorn, y, z), tone(SCHNITT, 0.9 + rnd() * 0.14), { ao: 0 });
      const [P, C] = [kopf.attributes.position, kopf.attributes.color];
      for (let v = 0; v < P.count; v++) if (Math.hypot(P.getY(v) - y, P.getZ(v) - z) < 1e-4) C.setXYZ(v, kern.r, kern.g, kern.b);
      teile.push(kopf);
    }
  }
  // dahinter Schatten statt Himmel zwischen den Stämmen
  teile.push(face([[1.7, 0.1, -2.35], [1.7, 0.1, 2.35], [1.7, 1.55, 1.55], [1.7, 1.55, -1.55]], [1, 0, 0], { col: tone(PAL.trunk, 0.4), ao: 0 }));
  for (const z of [-2.62, 2.62]) teile.push(rod(0.07, 0.06, 1.5, { at: [1.5, -0.2, z], seg: 5, col: tone(PAL.wood, 0.9), ao: 0 }));
  return fuse(teile);
}

const BAU = {
  fels: { nah: felsNah, mitte: felsMitte, fern: null },
  felsturm: { nah: turmNah, mitte: turmMitte, fern: turmMitte },
  heide,
  schilf,
  roeschen,
  roeschenWinter,
  stumpf: { nah: stumpf, mitte: stumpf, fern: null },
  polter: { nah: () => polterAus(7), mitte: () => polterAus(4), fern: null },
};
/** Alles aus diesem Modul, in fester Reihenfolge; WIEGT: was sich im Wind bewegt. */
export const SACHEN = Object.keys(BAU);
export const WIEGT = new Set(['heide', 'schilf', 'roeschen', 'roeschenWinter']);

const CACHE = new Map();
/** Die Sache name als eine Geometrie mit drei Bereichen (userData.formen), noch ohne Wind. */
export function waldsache(name) {
  if (!CACHE.has(name)) {
    const b = BAU[name];
    CACHE.set(name, ohneWurf(() => {
      const nah = b.nah();
      const mitte = b.mitte === b.nah ? nah : b.mitte();
      return formen(nah, mitte, b.fern ? (b.fern === b.mitte ? mitte : b.fern()) : null);
    }));
  }
  return CACHE.get(name);
}
