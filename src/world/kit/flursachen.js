// Was auf den Äckern der Gegenden wächst und steht (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in
// das Spiel, damit es nicht langweilig wird.“): Getreide, Mais, Sonnenblumen, Reben, Hopfen, Kartoffeln und Rüben, Kohl,
// Lavendel, Tulpen, Spargeldämme, Kürbisse, Ballen. Bis dahin war jeder Acker eine flache Farbfläche. Was wo wächst, sagt
// xxl/flur.js.
//
// Jedes Stück ist ein Stück einer Reihe: Es liegt längs z um 0 herum, der Fuß auf y = 0, +x zeigt zur Straße. Dahinter
// steht der Acker selbst als Block (roadkit.js, scenery.js); die Stücke geben ihm den Rand, an dem man die Pflanzen sieht.
// Reben, Hopfen, Kohl, Lavendel und Dämme haben Gassen dazwischen, dort stehen mehrere Reihen hintereinander.
// Was hell und ohne eigene Farbe gebaut ist (halme, kraut, tulpen, ballen, damm), färbt die Instanz.
import * as THREE from 'three';
import { PAL } from './palette.js';
import { rod, bar, tube, face, disc, fuse, formen, tone, blend, paint } from './shapes.js';
import { BLATT, laub } from './baeume.js';
import { kuppel } from './waldsachen.js';
import { mulberry32, ohneWurf } from '../../util.js';
import { RINDE } from '../../curve.js';

const TAU = Math.PI * 2;
/** Plätze längs z: n Stück auf der Länge l, jeder um höchstens w daneben. */
const reihe = (n, l, w, rnd) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * l + (rnd() - 0.5) * 2 * w);

/**
 * Blatt: ein Band von at in Richtung a (0 = +z, π/2 = +x), l weit. Es steigt erst (auf) und hängt zum Ende hin (ab),
 * halb so breit wie b, in n Stücken, von beiden Seiten zu sehen und von beiden gleich hell.
 */
function blatt(at, a, l, auf, ab, b, col, n = 2, o = {}) {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const P = [];
  const N = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const dy = auf - 2 * ab * t;
    const q = Math.hypot(l, dy);
    const w = i === n ? 0 : b * (i ? Math.min(1, 1.35 * (1 - t * t)) : 0.55);
    for (const k of [-1, 1]) {
      P.push([at[0] + s * l * t + c * w * k, at[1] + auf * t - ab * t * t, at[2] + c * l * t - s * w * k]);
      N.push([(-s * dy) / q, l / q, (-c * dy) / q]);
    }
  }
  const pos = [];
  const nrm = [];
  const drei = (...e) => {
    for (const i of e) {
      pos.push(...P[i]);
      nrm.push(...N[i]);
    }
  };
  for (let i = 0; i < n; i++) {
    const e = i * 2;
    drei(e, e + 1, e + 2);
    drei(e, e + 2, e + 1);
    if (i < n - 1) {
      drei(e + 1, e + 3, e + 2);
      drei(e + 1, e + 2, e + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return paint(g, col, { ao: 0.25, y0: 0, weich: true, ...o });
}

// --- Getreide -------------------------------------------------------------------------------------------------------
const HELL = [0xcfc8b4, 0xffffff];
/**
 * Rand eines Getreidefelds, 4 m, bis 1 m hoch (die Instanz streckt ihn auf Weizen, Roggen, Hafer) und in ihrer Farbe: vorn
 * ganze Halme, dahinter, wo der Acker schon auf 0,8 steht, nur die Ähren. Sie neigen sich alle in dieselbe Richtung.
 */
function halmeAus(vorn, oben, seg, k, blaetter) {
  const rnd = mulberry32(31);
  const aehre = (x, y, z, n) => blatt([x, y, z], 0.9 + (rnd() - 0.5) * 1.7, 0.1 + rnd() * 0.06, 0.2, 0.08 + rnd() * 0.08, 0.026 * k, [0xefe8d4, 0xffffff], n, { ao: 0 });
  return fuse([
    reihe(vorn, 4, 0.05, rnd).map((z, i) => {
      const x = 0.05 + (i % 3) * 0.08 + rnd() * 0.07;
      const h = 0.68 + rnd() * 0.16;
      const a = rnd() * TAU;
      return [
        blatt([x, 0, z], a, 0.05, h, 0, 0.014 * k, HELL, 1, { y1: 1, ao: 0.3 }),
        aehre(x + 0.05 * Math.sin(a), h - 0.03, z + 0.05 * Math.cos(a), seg),
        blaetter ? blatt([x, 0.2 + rnd() * 0.3, z], rnd() * TAU, 0.2, 0.16, 0.2, 0.02 * k, HELL, 2, { y1: 1, ao: 0.3 }) : [],
      ];
    }),
    reihe(oben, 4, 0.2, rnd).map((z) => aehre(0.03 - rnd() ** 1.5, 0.74 + rnd() * 0.08, z, seg - 1)),
  ]);
}
/** Aus der Ferne ein gezackter Saum. */
function saum(n, h, unten) {
  const P = [];
  for (let i = 0; i < n; i++) {
    const [z0, z1] = [(i / n - 0.5) * 4, ((i + 1) / n - 0.5) * 4];
    P.push(face([[0.06, unten, z0], [0.06, unten, z1], [0.02, h - 0.03 * (i % 3), (z0 + z1) / 2]], [1, 0.4, 0], { col: HELL, ao: 0.2, y0: 0, y1: 1, weich: true }));
  }
  return fuse(P);
}
const halme = { nah: () => halmeAus(28, 34, 2, 1.5, false), mitte: () => saum(10, 0.95, 0), fern: null, fein: () => halmeAus(46, 64, 3, 1, true) };

/**
 * Rand eines blühenden Felds, 4 m, bis 1 m hoch: vorn grüne Stängel mit lockeren Blütenständen, dahinter, wo der Acker schon
 * auf 0,8 steht, nur die Blüten. Weiß gebaut, die Farbe gibt die Instanz (Raps, Lein, Mohn, Baumwolle).
 */
function blueteAus(vorn, oben, blueten, k) {
  const rnd = mulberry32(37);
  // lockerer Stand: Blüten reihum schräg nach oben, die letzte steht aufrecht in der Mitte
  const stand = (x, y, z, n) => {
    const dreh = rnd() * TAU;
    return Array.from({ length: n }, (_, i) => {
      const mitte = i === n - 1;
      return blatt([x, y - (mitte ? 0 : 0.05 * (i % 2)), z], dreh + i * 2.4, mitte ? 0.01 : 0.085 * k, (mitte ? 0.13 : 0.06 + 0.04 * (i % 2)) * k, 0.02, 0.066 * k, [0xf1ede2, 0xffffff], 1, { ao: 0 });
    });
  };
  const gruen = [0x5f8a5c, 0x86b987];
  return fuse([
    reihe(vorn, 4, 0.06, rnd).map((z, i) => {
      const x = 0.05 + (i % 3) * 0.08 + rnd() * 0.07;
      const h = 0.7 + rnd() * 0.16;
      return [
        blatt([x, 0, z], rnd() * TAU, 0.05, h, 0, 0.02 * k, gruen, 1, { y1: 1, ao: 0.3 }),
        blatt([x, 0.12 + rnd() * 0.4, z], (rnd() - 0.5) * 2 + Math.PI / 2, 0.2, 0.2, 0.16, 0.045 * k, gruen, blueten > 5 ? 2 : 1, { y1: 1, ao: 0.3 }),
        stand(x, h, z, blueten),
      ];
    }),
    reihe(oben, 4, 0.2, rnd).map((z) => stand(0.02 - rnd() ** 1.4, 0.78 + rnd() * 0.06, z, blueten - 2)),
  ]);
}
const bluete = { nah: () => blueteAus(20, 22, 5, 1.35), mitte: () => saum(10, 0.95, 0), fern: null, fein: () => blueteAus(34, 48, 8, 1) };

// --- Mais -------------------------------------------------------------------------------------------------------------
/** Vorderste Reihe eines Maisfelds, 3 m: Stängel, lange gebogene Blätter, oben die Fahnen, dazu Kolben. */
function maisAus(n, blaetter, stuecke, k, kolben) {
  const rnd = mulberry32(47);
  return fuse(
    reihe(n, 3, 0.07, rnd).map((z) => {
      const x = (rnd() - 0.6) * 0.3;
      const h = 2.0 + rnd() * 0.3;
      const ebene = rnd() * TAU;
      const o = { y1: 2.3, ao: 0.42 };
      const teile = [rod(0.03 * k, 0.014 * k, h, { at: [x, 0, z], seg: 3, col: PAL.mais, weich: true, y0: 0, ...o })];
      for (let i = 0; i < blaetter; i++) {
        const t = (i + 0.4) / blaetter;
        // zwei Zeilen, die Blätter stehen abwechselnd links und rechts am Stängel
        const a = ebene + (i % 2) * Math.PI + (rnd() - 0.5) * 0.7;
        teile.push(blatt([x, h * (0.12 + 0.72 * t), z], a, 0.5 + 0.28 * Math.sin(Math.PI * t), 0.62, 0.72 + rnd() * 0.25, 0.085 * k, PAL.mais, stuecke, o));
      }
      for (let i = 0; i < (stuecke > 2 ? 5 : 2); i++) {
        teile.push(blatt([x, h - 0.06, z], ebene + i * 2.4, i ? 0.16 : 0.02, 0.4 - 0.05 * i, i ? 0.08 : 0, 0.02 * k, PAL.maisfahne, 1, { ao: 0 }));
      }
      if (kolben) {
        const a = ebene + 0.4;
        teile.push(paint(new THREE.ConeGeometry(0.045, 0.3, 4, 1, true).rotateX(0.35).rotateY(a).translate(x + 0.07 * Math.sin(a), h * 0.52, z + 0.07 * Math.cos(a)), [tone(PAL.mais[1], 1.1), PAL.maisfahne], { ao: 0, weich: true }));
      }
      return teile;
    }),
  );
}
/** Aus der Ferne: breite Blätter über Kreuz, oben die Fahnen. */
function maisFern() {
  const rnd = mulberry32(48);
  return fuse(
    reihe(5, 3, 0.08, rnd).map((z) => [
      blatt([0, 0.5, z], rnd() * TAU, 0.55, 1.5, 0.4, 0.26, PAL.mais, 1, { y1: 2.3, ao: 0.4 }),
      blatt([-0.05, 0.6, z + 0.1], rnd() * TAU, 0.2, 1.7, 0, 0.13, [tone(PAL.mais[1], 0.95), PAL.maisfahne], 1, { y0: 1.4, y1: 2.3, ao: 0 }),
    ]),
  );
}
const mais = { nah: () => maisAus(8, 5, 2, 1.12, false), mitte: maisFern, fern: null, fein: () => maisAus(9, 8, 3, 1, true) };

// --- Sonnenblumen -------------------------------------------------------------------------------------------------------
/** Blütenkorb bei c, schaut in Richtung (a, hoch): n Blätter im Kranz, zwei Gelb im Wechsel, in der Mitte der Korb. */
function korb(c, a, hoch, r, n) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-hoch, a, 0, 'YXZ'));
  const p = (w, u, vor) => new THREE.Vector3(Math.sin(w) * u, Math.cos(w) * u, vor).applyQuaternion(q).add(new THREE.Vector3(...c)).toArray();
  const out = new THREE.Vector3(0, 0, 1).applyQuaternion(q).toArray();
  const teile = [];
  for (let i = 0; i < n; i++) {
    const w = (i / n) * TAU;
    const b = (TAU / n) * 0.52;
    const col = i % 2 ? PAL.sonne[1] : PAL.sonne[2];
    teile.push(face([p(w - b * 0.7, r * 0.42, 0.01), p(w - b, r * 0.74, 0), p(w, r, -0.02), p(w + b, r * 0.74, 0), p(w + b * 0.7, r * 0.42, 0.01)].slice(n > 8 ? 0 : 1, n > 8 ? 5 : 4).concat(n > 8 ? [] : [p(w, r * 0.3, 0.01)]), out, { col, ao: 0, weich: true, both: true }));
  }
  const mitte = [];
  const m = n > 8 ? 8 : 5;
  for (let i = 0; i < m; i++) mitte.push(p((i / m) * TAU, r * 0.47, 0.025));
  teile.push(face(mitte, out, { col: PAL.sonne[3], ao: 0, weich: true }));
  return teile;
}
/** Rand eines Sonnenblumenfelds, 3 m: Alle Körbe schauen in dieselbe Richtung, zur Straße. */
function sonneAus(n, blaetter, kranz, k) {
  const rnd = mulberry32(53);
  return fuse(
    reihe(n, 3, 0.1, rnd).map((z, i) => {
      const x = (i % 2) * -0.3 + (rnd() - 0.5) * 0.1;
      const h = 1.42 + rnd() * 0.22 - (i % 2 ? 0 : 0.12);
      const o = { y1: 1.7, ao: 0.42 };
      const gruen = [tone(PAL.sonne[0], 0.82), tone(PAL.sonne[0], 1.2)];
      // (er neigt sich zur Straße, bis unter den Korb: Gerade gebaut schwebte der 7 cm davor)
      const neigung = 0.06 / h;
      const teile = [rod(0.026 * k, 0.017 * k, h + 0.02, { at: [x, 0, z], rot: [0, 0, -neigung], seg: 3, col: gruen, weich: true, y0: 0, ...o })];
      const dreh = rnd() * TAU;
      for (let j = 0; j < blaetter; j++) {
        const t = (j + 0.5) / blaetter;
        const y = h * (0.25 + 0.6 * t);
        teile.push(blatt([x + y * neigung, y, z], dreh + j * 2.4, 0.42 - 0.1 * t, 0.2, 0.34, 0.15 * k, gruen, 2, o));
      }
      return [...teile, korb([x + 0.07, h + 0.03, z], Math.PI / 2 + (rnd() - 0.5) * 0.5, 0.06 + rnd() * 0.14, 0.235 * (k > 1 ? 1.05 : 1), kranz)];
    }),
  );
}
/** Aus der Ferne: je Blume eine gelbe Raute über einem grünen Blatt. */
function sonneFern() {
  const rnd = mulberry32(54);
  return fuse(
    reihe(7, 3, 0.1, rnd).map((z, i) => {
      const [x, y] = [(i % 2) * -0.3 + 0.07, 1.42 + rnd() * 0.2];
      const r = 0.21;
      return [
        face([[x, y - r, z], [x, y, z + r], [x - 0.02, y + r, z], [x, y, z - r]], [1, 0.1, 0], { col: PAL.sonne[2], ao: 0, weich: true }),
        i % 2 ? blatt([x - 0.05, 0.3, z], Math.PI / 2 + (rnd() - 0.5) * 2, 0.3, 0.95, 0.2, 0.3, [tone(PAL.sonne[0], 0.82), tone(PAL.sonne[0], 1.2)], 1, { y1: 1.7, ao: 0.4 }) : [],
      ];
    }),
  );
}
const sonnenblume = { nah: () => sonneAus(7, 3, 7, 1.12), mitte: sonneFern, fern: null, fein: () => sonneAus(8, 5, 13, 1) };

// --- Reben und Hopfen ---------------------------------------------------------------------------------------------------
/**
 * Laub an Draht und Stock: ein geschlossener Schlauch durch Ringe aus n Ecken mit geteilten Ecken, jede ein wenig neben
 * ihrem Platz. Ein Ring ist [Mitte, halbe Breite, halbe Höhe] und steht quer zu z (Rebzeile) oder liegt quer zu y
 * (stehend, Hopfenranke: dann ist die Höhe die Breite längs der Reihe). Kugeln am Stock sähen aus wie Lutscher.
 */
function laubzug(ringe, n, stehend, wackel, rnd) {
  const pos = [];
  const rolle = [];
  const ton = [];
  const farbe = 0.95 + rnd() * 0.1;
  const punkt = (x, y, z, r) => {
    pos.push(x, y, z);
    rolle.push(r);
    ton.push(farbe * (0.86 + rnd() * 0.28));
  };
  const m = ringe.length;
  const dreh = n === 4 ? Math.PI / 4 : 0;
  // eckig wie eine geschnittene Hecke, mit vier Ecken ein Kasten
  const e = n === 4 ? Math.SQRT2 * 0.94 : 1.06;
  const form = (v) => Math.sign(v) * Math.abs(v) ** (n === 4 ? 1 : 0.72) * e;
  ringe.forEach(([c, rx, ry], j) => {
    for (let i = 0; i < n; i++) {
      const w = dreh + ((i + (n > 4 ? 0.5 * (j % 2) : 0)) / n) * TAU;
      const k = 1 + (rnd() - 0.5) * wackel;
      const [u, v] = [form(Math.cos(w)) * rx * k, form(Math.sin(w)) * ry * k];
      if (stehend) punkt(c[0] + u, c[1] + (rnd() - 0.5) * wackel * 0.5, c[2] + v, j === 0 ? 0.35 : j === m - 1 ? 2 : j % 2 ? 1.7 : 0.8);
      else punkt(c[0] + u, c[1] + v, c[2] + (rnd() - 0.5) * wackel * 0.6, Math.sin(w) < -0.35 ? 0 : 1 + 2 * Math.max(0, Math.sin(w)));
    }
  });
  const [a, z] = [ringe[0][0], ringe[m - 1][0]];
  punkt(...a, stehend ? 0 : 1);
  punkt(...z, stehend ? 2.6 : 1);
  const idx = [];
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) {
    const [p, q, r, s] = [j * n + i, j * n + ((i + 1) % n), (j + 1) * n + i, (j + 1) * n + ((i + 1) % n)];
    if (j % 2 || n === 4) idx.push(p, q, s, p, s, r);
    else idx.push(p, q, r, q, s, r);
  }
  for (let i = 0; i < n; i++) idx.push(m * n, (i + 1) % n, i, m * n + 1, (m - 1) * n + i, (m - 1) * n + ((i + 1) % n));
  // (stehend läuft der Ring andersherum um seine Achse)
  if (stehend) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.setAttribute('rolle', new THREE.Float32BufferAttribute(rolle, 1));
  g.setAttribute('ton', new THREE.Float32BufferAttribute(ton, 1));
  return g;
}

function draht(y, z, x = 0) {
  return face([[x, y, -z], [x, y, z], [x, y + 0.05, z], [x, y + 0.05, -z]], [1, 0, 0], { col: PAL.steel, ao: 0, both: true });
}

/** Rebzeile, 5 m: alle 1,25 m ein Stock, am Ende ein Pfahl. Im Winter sieht man die Spanndrähte. */
function rebeAus(stufe, m, n, kahl = false) {
  const rnd = mulberry32(61);
  const teile = [];
  if (kahl) {
    teile.push(draht(0.86, 2.5), draht(1.64, 2.5));
  } else {
    const ringe = [];
    for (let j = 0; j < m; j++) {
      const k = stufe === 2 ? 0 : 1;
      const y = 1.31 + (rnd() - 0.5) * 0.12 * k;
      ringe.push([[(rnd() - 0.5) * 0.08 * k, y, (j / (m - 1) - 0.5) * 5.1], 0.27 + (rnd() - 0.5) * 0.09 * k, 0.6 + (rnd() - 0.5) * 0.16 * k]);
    }
    const zug = laub(laubzug(ringe, n, false, stufe > 1 ? 0 : 0.3, rnd), { col: PAL.reben, y0: 0.65, y1: 1.95, c: [0, 1.2, 0], R: [0.6, 1.1, 6], ...BLATT, innen: 0.2 });
    teile.push(zug);
  }
  const holz = [tone(PAL.trunk, 0.72), tone(PAL.trunk, 0.95)];
  if (kahl || stufe < 2) teile.push(rod(0.055, 0.045, 1.95, { at: [0.02, -0.1, -2.46], seg: stufe < 0 ? 6 : 3, col: PAL.wood, ao: 0.2, weich: RINDE }));
  if (stufe < 1) {
    for (const [i, z] of [-1.85, -0.62, 0.62, 1.85].entries()) {
      const s = i % 2 ? 1 : -1;
      teile.push(tube([[0.04 * s, -0.1, z], [-0.05 * s, 0.42, z + 0.06], [0.02 * s, 0.9, z - 0.03]], 0.042, { r1: 0.03, seg: stufe < 0 ? 5 : 3, steps: stufe < 0 ? 3 : 1, col: holz, ao: 0, weich: RINDE }));
    }
  }
  if (kahl && stufe < 1) {
    for (const z of [-1.85, -0.62, 0.62, 1.85]) teile.push(tube([[0, 0.86, z], [0.05, 0.97, z + 0.14], [0, 0.91, z + 0.52]], 0.031, { r1: 0.012, seg: 3, steps: 2, col: holz, ao: 0, weich: RINDE }));
  } else if (stufe < 0) {
    for (const s of [-1, 1]) for (const z of reihe(6, 4.6, 0.2, rnd)) teile.push(paint(new THREE.ConeGeometry(0.075, 0.24, 5, 1, true).rotateX(Math.PI).translate(s * (0.19 + rnd() * 0.05), 0.72 + rnd() * 0.12, z), [tone(PAL.trauben, 0.8), tone(PAL.trauben, 1.15)], { ao: 0, weich: true }));
    // junge Triebe über der Laubwand
    for (const z of reihe(14, 4.9, 0.1, rnd)) teile.push(blatt([(rnd() - 0.5) * 0.3, 1.8, z], rnd() * TAU, 0.16, 0.42, 0.12, 0.06, [PAL.reben[1], tone(PAL.reben[1], 1.12)], 1, { y0: 1.8, y1: 2.2, ao: 0 }));
  }
  return fuse(teile);
}
const rebe = { nah: () => rebeAus(0, 8, 6), mitte: () => rebeAus(1, 4, 4), fern: () => rebeAus(2, 2, 4), fein: () => rebeAus(-1, 14, 8) };

/**
 * Hopfenreihe, 6 m: ein Mast von 7,4 m, oben ein Draht, daran vier Ranken, unten schlank, oben so breit, dass sie sich
 * berühren. Steht in der Hallertau alle gut drei Meter.
 */
function hopfenAus(stufe, m, n, kahl = false) {
  const rnd = mulberry32(67);
  const teile = [];
  for (const z of kahl ? [] : stufe > 1 ? [-1.5, 1.5] : [-2.25, -0.75, 0.75, 2.25]) {
    const ringe = [];
    const breit = stufe > 1 ? 1.8 : 1;
    for (let j = 0; j < m; j++) {
      const t = j / (m - 1);
      // unten dünn, ab der Mitte breit, ganz oben über dem Draht wieder schmaler; dazwischen Wülste aus Laub
      const r = (0.2 + 0.46 * Math.min(1, t * 1.5) ** 1.2) * (t > 0.93 ? 0.72 : 1) * (m > 4 && j % 2 ? 1.13 : 0.94);
      ringe.push([[(rnd() - 0.5) * 0.14, 0.35 + 6.5 * t, z + (rnd() - 0.5) * 0.12], r * 0.86, r * 1.12 * breit]);
    }
    teile.push(laub(laubzug(ringe, n, true, stufe > 1 ? 0.12 : 0.3, rnd), { col: PAL.hopfen, y0: 0.3, y1: 6.9, c: [0, 3.4, 0], R: [1.2, 4.4, 4], ...BLATT, innen: 0.25 }));
  }
  if (kahl || stufe < 2) {
    teile.push(rod(0.1, 0.075, 7.6, { at: [0, -0.2, -2.95], seg: stufe < 0 ? 6 : 3, col: [tone(PAL.wood, 0.8), PAL.wood], ao: 0.1, weich: RINDE }));
    for (const x of stufe < 0 ? [-0.32, 0.32] : [0]) teile.push(draht(6.92, 3, x));
    // (die beiden Drähte hängen an einem Querdraht über dem Pfahl)
    if (stufe < 0) teile.push(bar([-0.34, 6.95, -2.95], [0.34, 6.95, -2.95], 0.018, { seg: 3, col: PAL.steel, ao: 0 }));
  }
  return fuse(teile);
}
const hopfen = { nah: () => hopfenAus(0, 7, 5), mitte: () => hopfenAus(1, 4, 4), fern: () => hopfenAus(2, 2, 4), fein: () => hopfenAus(-1, 11, 7) };

// --- Reihen am Boden ------------------------------------------------------------------------------------------------------
/** Kartoffeln, Rüben, Soja, Erdbeeren, die Blüten des Rapses: Stauden aus breiten Blättern, 4 m, 1 m hoch, die Farbe gibt die Instanz. */
function krautAus(n, seg, blaetter, stuecke, k) {
  const rnd = mulberry32(71);
  return fuse(
    reihe(n, 4, 0.05, rnd).map((z) => {
      const x = (rnd() - 0.5) * 0.12;
      const r = (1.75 / n) * k;
      const h = 0.62 + rnd() * 0.14;
      const teile = [kuppel([x, 0, z], r, h, seg, 2, [0x8c8c7e, 0xe9e9dc], { ao: 0.45, y1: 1 })];
      const dreh = rnd() * TAU;
      for (let i = 0; i < blaetter; i++) {
        const a = dreh + i * 2.4;
        const t = (i + 0.5) / blaetter;
        teile.push(blatt([x + Math.sin(a) * r * 0.45, h * (0.95 - 0.55 * t), z + Math.cos(a) * r * 0.45], a, r * (0.5 + 0.55 * t), 0.42 - 0.12 * t, 0.42, r * 0.36, [0x9a9a8a, 0xffffff], stuecke, { y1: 1, ao: 0.4 }));
      }
      return teile;
    }),
  );
}
/** Aus der Ferne: flache Kegel, vier Ecken. */
const krautFern = () => fuse(reihe(4, 4, 0.05, mulberry32(72)).map((z) => kuppel([0, 0, z], 0.68, 0.98, 4, 1, [0x9a9a8a, 0xffffff], { ao: 0.4, y1: 1 })));
const kraut = { nah: () => krautAus(7, 5, 4, 1, 1.12), mitte: krautFern, fern: null, fein: () => krautAus(8, 7, 9, 2, 1) };

/** Kohl, 4 m: runde Köpfe in einer Schale aus großen blaugrünen Blättern. */
function kohlAus(n, seg, ringe, blaetter, k) {
  const rnd = mulberry32(83);
  return fuse(
    reihe(n, 4, 0.04, rnd).map((z) => {
      const dreh = rnd() * TAU;
      const teile = [kuppel([0, 0.08, z], 0.18 * k, 0.17, seg, ringe, [tone(PAL.kohl[1], 0.74), PAL.kohl[1]], { ao: 0.2, y0: 0.08, y1: 0.25 })];
      for (let i = 0; i < blaetter; i++) {
        // zwei Kränze: die inneren stehen steiler
        const innen = i % 2;
        teile.push(blatt([0, 0.02, z], dreh + (i * TAU) / blaetter, innen ? 0.27 : 0.4, innen ? 0.62 : 0.46, innen ? 0.32 : 0.3, 0.2 * k, [tone(PAL.kohl[0], 0.74), tone(PAL.kohl[0], 1.2)], blaetter > 6 ? 3 : 2, { y1: 0.3, ao: 0.3 }));
      }
      return teile;
    }),
  );
}
const kohl = { nah: () => kohlAus(6, 5, 1, 6, 1.1), mitte: () => kohlAus(6, 4, 1, 0, 1.9), fern: null, fein: () => kohlAus(6, 8, 3, 9, 1) };

/** Lavendel, 4 m: Kissen aus graugrünem Laub, daraus fächern die violetten Ähren. */
function lavendelAus(n, seg, ringe, aehren, k) {
  const rnd = mulberry32(97);
  return fuse(
    reihe(n, 4, 0.05, rnd).map((z) => {
      const x = (rnd() - 0.5) * 0.06;
      const r = (2.15 / n) * k;
      const teile = [kuppel([x, 0, z], r, 0.44, seg, ringe, [tone(PAL.lavendel[0], 0.8), PAL.lavendel[1]], { ao: 0.35, y1: 0.4 })];
      for (let i = 0; i < aehren; i++) {
        const w = i * 2.4;
        const q = Math.sqrt((i + 0.6) / aehren);
        const [dx, dz] = [Math.sin(w) * q, Math.cos(w) * q];
        teile.push(paint(new THREE.ConeGeometry(0.03, 0.3, 3, 1, true).rotateX(dz * 0.75).rotateZ(-dx * 0.75).translate(x + dx * r * 1.05, 0.62 - 0.26 * q * q, z + dz * r * 1.05), [tone(PAL.lavendel[1], 0.86), tone(PAL.lavendel[1], 1.14)], { ao: 0, weich: true }));
      }
      return teile;
    }),
  );
}
const lavendel = { nah: () => lavendelAus(5, 6, 2, 6, 1.06), mitte: () => lavendelAus(3, 4, 1, 0, 1.25), fern: null, fein: () => lavendelAus(5, 8, 3, 20, 1) };

/** Tulpen, 4 m: Kelche über grünem Laub; die Farbe der Sorte gibt die Instanz, das Laub liegt im Acker selbst. */
function tulpeAus(n, seg, k) {
  const rnd = mulberry32(101);
  return fuse(
    reihe(n, 4, 0.05, rnd).map((z) => {
      const x = (rnd() - 0.5) * 0.3;
      const h = 0.33 + rnd() * 0.08;
      // Kelch: unten rund, oben etwas enger
      return [rod(0.045 * k, 0.07 * k, 0.07, { at: [x, h, z], seg, col: 0xe8e4da, ao: 0, weich: true }), rod(0.07 * k, 0.05 * k, 0.1, { at: [x, h + 0.07, z], seg, top: true, col: [0xf2efe6, 0xffffff], ao: 0, weich: true })];
    }),
  );
}
const tulpe = { nah: () => tulpeAus(14, 4, 1.25), mitte: () => tulpeAus(6, 3, 2.3), fern: null, fein: () => tulpeAus(26, 5, 1) };

/** Spargeldamm unter Folie, 5 m; weiß oder schwarz gibt die Instanz, am Fuß liegt Sand auf der Folie. */
function damm() {
  const quer = [[-0.46, 0], [-0.3, 0.3], [0, 0.4], [0.3, 0.3], [0.46, 0]];
  const teile = [];
  for (let i = 0; i < 4; i++) {
    const [[x0, y0], [x1, y1]] = [quer[i + 1], quer[i]];
    teile.push(face([[x1, y1, -2.5], [x1, y1, 2.5], [x0, y0, 2.5], [x0, y0, -2.5]], [x0 + x1, 0.5, 0], { col: [0xd8d2c4, 0xffffff], ao: 0.1, y0: 0, y1: 0.4 }));
  }
  return fuse(teile);
}

/** Kürbisse, 4 m: Ranken am Boden, dazwischen orange, gerippte Früchte. */
function kuerbisAus(n, seg, blaetter, k) {
  const rnd = mulberry32(113);
  return fuse(
    reihe(n, 4, 0.12, rnd).map((z) => {
      const x = (rnd() - 0.5) * 0.7;
      const r = (0.2 + rnd() * 0.1) * k;
      const teile = [kuppel([x, 0, z], r, r * 1.35, seg, 2, PAL.kuerbis, { ao: 0.3 }), rod(0.025, 0.02, 0.1, { at: [x, r * 1.3, z], seg: 3, col: tone(PAL.sonne[0], 0.7), ao: 0, weich: true })];
      for (let i = 0; i < blaetter; i++) {
        const a = rnd() * TAU;
        teile.push(blatt([x + Math.sin(a) * 0.3, 0.02, z + Math.cos(a) * 0.3], a, 0.36, 0.42, 0.3, 0.2, [tone(PAL.sonne[0], 0.75), tone(PAL.sonne[0], 1.1)], 2, { y1: 0.4 }));
      }
      return teile;
    }),
  );
}
const kuerbis = { nah: () => kuerbisAus(5, 5, 3, 1.05), mitte: () => kuerbisAus(4, 4, 1, 1.2), fern: null, fein: () => kuerbisAus(5, 9, 5, 1) };

/**
 * Ein Stück Blumenwiese, 4 m breit (x) und 5 m lang (z): Margeriten, Hahnenfuß, Wiesensalbei und Rotklee, jede Sorte in
 * lockeren Trupps, dazwischen Büschel aus hohem Gras. Die Margeriten sind weiß und in der Mehrheit: Sie nehmen die Farbe
 * der Instanz an, damit die Wiese hier gelb und dort rosa leuchtet (xxl/weide.js WIESENTON).
 */
const WIESENBLUMEN = [
  // [Farbe innen und außen, Mitte, Halbmesser, Höhe, Trupps, Blüten je Trupp]
  [[0xdfd9cc, 0xffffff], [0xe39a18, 0xffc83a], 0.115, 0.4, 7, 6], [[0xe9b21c, 0xffd94a], [0xc98a14, 0xe8ac24], 0.1, 0.34, 3, 6],
  [[0x7553b8, 0xa384dc], [0x5b3f96, 0x7553b8], 0.095, 0.48, 2, 5], [[0xcc5f86, 0xf09ab6], [0xb04a70, 0xd86c90], 0.1, 0.3, 2, 5],
];
/** Halm der Wiese, ein Dreieck von beiden Seiten: Er bekommt so viel Licht wie der Boden, auf dem er steht. */
function wiesenhalm(x, z, a, l, h, b, col) {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const E = [[x - c * b, 0, z + s * b], [x + c * b, 0, z - s * b], [x + s * l, h, z + c * l]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...E.flat(), ...E[0], ...E[2], ...E[1]], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [s * 0.2, 0.96, c * 0.2]).flat(), 3));
  return paint(g, col, { ao: 0.2, y0: 0, y1: 0.45, weich: true });
}
/** Blüte bei [x, y, z], Halbmesser r: fünf runde Blätter, die außen ein wenig hängen, um eine gewölbte Mitte. */
function wiesenbluete([x, y, z], r, dreh, farbe, mitte) {
  const pos = [];
  const nrm = [];
  const ecke = (w, q, h) => [x + Math.sin(w) * r * q, y + r * h, z + Math.cos(w) * r * q];
  for (let k = 0; k < 5; k++) {
    const w = dreh + (k / 5) * TAU;
    const [m, l, s, o] = [ecke(w, 0, 0.36), ecke(w - 0.46, 0.9, 0.08), ecke(w, 1.12, 0), ecke(w + 0.46, 0.9, 0.08)];
    pos.push(...m, ...l, ...s, ...m, ...s, ...o);
    for (let i = 0; i < 6; i++) nrm.push(Math.sin(w) * 0.34, 0.94, Math.cos(w) * 0.34);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  return [paint(g, [farbe[1], farbe[0]], { ao: 0, y0: y, y1: y + r * 0.36, weich: true }), kuppel([x, y + r * 0.3, z], r * 0.34, r * 0.3, 4, 1, mitte, { ao: 0, y0: y + r * 0.3, y1: y + r * 0.6 })];
}
/** anteil der Blüten, k-mal so groß, dazu gras Büschel; aus der Nähe (nah) mit Blättern und Stiel, sonst flache Kuppen. */
function blumenAus(anteil, k, gras, nah) {
  const rnd = mulberry32(151);
  const teile = [];
  const halb = [PAL.grass[1], blend(PAL.grass[0], PAL.hay, 0.1)];
  const innen = (v, m) => Math.max(-m, Math.min(m, v));
  for (const [farbe, mitte, r, h, trupps, n] of WIESENBLUMEN) {
    for (let t = 0; t < trupps; t++) {
      const [x0, z0] = [(rnd() - 0.5) * 3.6, (rnd() - 0.5) * 4.6];
      for (let i = 0; i < n; i++) {
        const [a, q] = [rnd() * TAU, Math.sqrt(rnd()) * 1.25];
        const [x, z, y] = [innen(x0 + Math.sin(a) * q, 1.95), innen(z0 + Math.cos(a) * q, 2.45), h * (0.72 + rnd() * 0.5)];
        const dreh = rnd() * TAU;
        if (i >= n * anteil) continue;
        if (nah) teile.push(...wiesenbluete([x, y, z], r, dreh, farbe, mitte), wiesenhalm(x - Math.sin(dreh) * 0.05, z - Math.cos(dreh) * 0.05, dreh, 0.05, y + 0.03, 0.016, halb));
        else teile.push(kuppel([x, y, z], r * k, r * 0.5 * k, 4, 1, farbe, { ao: 0, y0: y - r, y1: y + r * 0.5 * k }));
      }
    }
  }
  for (let i = 0; i < gras; i++) {
    const [x, z, dreh] = [(rnd() - 0.5) * 3.8, ((i + rnd()) / gras - 0.5) * 4.9, rnd() * TAU];
    for (let j = 0; j < 3; j++) teile.push(wiesenhalm(x, z, dreh + j * 2.1, 0.1 + rnd() * 0.1, 0.3 + rnd() * 0.2, 0.03 * k, halb));
  }
  return fuse(teile);
}
// (flach über die Wiese geblickt, deckt schon eine Blüte je halbem Quadratmeter das Gras zu: von weitem sind es weniger)
const blumen = { nah: () => blumenAus(0.5, 1.05, 14, false), mitte: () => blumenAus(0.17, 1.4, 0, false), fern: null, fein: () => blumenAus(1, 1, 30, true) };

// --- Ballen ---------------------------------------------------------------------------------------------------------------
/** Rundballen, 1,3 m dick, liegt längs x: an den Stirnseiten die gewickelte Schnecke. Stroh oder Folie gibt die Instanz. */
function ballenAus(seg, ringe) {
  const r = 0.72;
  const g = new THREE.CylinderGeometry(r, r, 1.24, seg, 1, true).rotateZ(Math.PI / 2).translate(0, r - 0.04, 0);
  const teile = [paint(g, [0xcfc8b4, 0xffffff], { ao: 0.25 })];
  for (const s of [-1, 1]) {
    // von außen nach innen heller und dunkler im Wechsel
    for (let i = 0; i < ringe; i++) {
      const k = 1 - i / ringe;
      teile.push(disc(r * k, { seg, at: [s * (0.62 + i * 0.004), r - 0.04, 0], rot: [0, 0, (-s * Math.PI) / 2], col: i % 2 ? 0xd9d0ba : 0xf4eddb, ao: 0 }));
    }
  }
  return fuse(teile);
}
const ballen = { nah: () => ballenAus(10, 2), mitte: () => ballenAus(7, 1), fern: () => ballenAus(5, 1), fein: () => ballenAus(16, 5) };

const ohneLaub = (baue) => ({
  nah: () => baue(0, 0, 0, true), mitte: () => baue(1, 0, 0, true),
  fern: () => baue(2, 0, 0, true), fein: () => baue(-1, 0, 0, true),
});
const BAU = { halme, mais, sonnenblume, rebe, hopfen, kraut, kohl, lavendel, tulpe, damm: { nah: damm, mitte: damm, fern: null }, kuerbis, ballen, bluete, blumen, rebstock: ohneLaub(rebeAus), hopfendraht: ohneLaub(hopfenAus) };
/** Alles aus diesem Modul, in fester Reihenfolge; STARR: was sich nicht im Wind bewegt. */
export const FLURSACHEN = Object.keys(BAU);
export const STARR = new Set(['damm', 'ballen', 'rebstock', 'hopfendraht']);

const CACHE = new Map();
/** Die Sache name als eine Geometrie mit drei Bereichen (userData.formen) und der feinsten (userData.fein), noch ohne Wind. */
export function flursache(name) {
  if (!CACHE.has(name)) {
    const b = BAU[name];
    CACHE.set(name, ohneWurf(() => {
      const nah = b.nah();
      return formen(nah, b.mitte === b.nah ? nah : b.mitte(), b.fern ? b.fern() : null, b.fein ? b.fein() : undefined);
    }));
  }
  return CACHE.get(name);
}
