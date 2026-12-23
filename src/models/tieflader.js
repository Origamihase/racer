// Ladung des Schwertransports „Brunnen auf Reisen“ (world/traffic.js schwertransport): der Aufbau des Tiefladers und
// darauf ein ganzer Brunnen aus Sandstein der Firma Brunnenbau Schönnbrun, mit Gurten verzurrt. Räder, Achsen, Leuchten
// und das Fahrerhaus bringt das Netz des Sattelzugs mit (models/sattelzug.js, schwer). Farben je Ecke, Maße in Metern.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxAt, colorize } from './loft.js';
import { PAL } from '../world/kit/palette.js';
import { TRUCK_L } from './sattelzug.js';

/** Breite des Tiefladers: ganz passt er nicht in eine Spur. */
export const SCHWER_W = 3.0;

const z = (u) => u - TRUCK_L / 2;
/** Oberkante der Bohlen und Mitte des Brunnens längs. */
const BODEN = 1.32;
const MITTE = 9.6;
const STEIN = { hell: 0xdcc9a4, mittel: 0xc9b48e, tief: 0xa8916b };
const DUNKEL = 0x3b3d42;
/** Warnfarben: Rot und Weiß im Wechsel. */
const STREIFEN = [0xd0202a, PAL.marking];

/** Viereck aus vier Ecken (gegen den Uhrzeigersinn von vorn). */
function viereck(a, b, c, d, farbe) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.computeVertexNormals();
  return colorize(g, farbe);
}

/**
 * Rot-weiß schraffierte Tafel in der Ebene z = zz, nach hinten gerichtet: Mitte x, y, halbe Maße b, h; die Streifen
 * fallen nach außen (s). Streifen und Rand liegen nebeneinander, nicht aufeinander (siehe holm).
 */
function warntafel(x, y, zz, b, h, s) {
  const [B, H] = [b + 0.02, h + 0.02];
  const teile = [viereck([x + B, y - H, zz], [x - B, y - H, zz], [x - B, y + H, zz], [x + B, y + H, zz], DUNKEL)];
  const feld = (x0, x1, y0, y1) => teile.push(viereck([x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz], DUNKEL));
  for (const v of [-1, 1]) {
    feld(x - B, x + B, v < 0 ? y - H : y + h, v < 0 ? y - h : y + H);
    feld(v < 0 ? x - B : x + b, v < 0 ? x - b : x + B, y - h, y + h);
  }
  // je Zeile die Grenzen der Streifen (an den Seiten gekappt), dazwischen abwechselnd Rot und Weiß
  const breit = 0.15;
  const m = 6;
  const grenze = (k, yy) => Math.min(x + b, Math.max(x - b, x + s * k * breit - (yy - y) * s));
  for (let i = 0; i < m; i++) {
    const [y0, y1] = [y - h + (2 * h * i) / m, y - h + (2 * h * (i + 1)) / m];
    for (let k = -6; k < 6; k++) {
      const [l, r] = s > 0 ? [k, k + 1] : [k + 1, k];
      const [u0, u1, o0, o1] = [grenze(l, y0), grenze(r, y0), grenze(l, y1), grenze(r, y1)];
      if (u1 - u0 + (o1 - o0) > 1e-4) teile.push(viereck([u0, y0, zz], [u1, y0, zz], [o1, y1, zz], [o0, y1, zz], STREIFEN[Math.abs(k % 2)]));
    }
  }
  return teile;
}

/** Drehkörper aus dem Profil [[Radius, Höhe], …] mit n Seiten; eckig: jede Seite eben (Becken), sonst rund. */
function drehkoerper(profil, n, farbe, eckig = false) {
  let g = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), n, eckig ? Math.PI / n : 0);
  if (eckig) {
    g = g.toNonIndexed();
    g.computeVertexNormals();
  }
  g.translate(0, 0, z(MITTE));
  return colorize(g, farbe);
}

function brunnen() {
  const y = BODEN + 0.1;
  const T = [
    // achteckiges Becken: Sockel, Kehle, Wand, Rand
    drehkoerper([[1.47, y], [1.47, y + 0.1], [1.4, y + 0.15]], 8, STEIN.mittel, true),
    drehkoerper([[1.4, y + 0.15], [1.33, y + 0.22]], 8, STEIN.hell, true),
    drehkoerper([[1.33, y + 0.66], [1.4, y + 0.73]], 8, STEIN.hell, true),
    drehkoerper([[1.4, y + 0.73], [1.48, y + 0.77], [1.48, y + 0.86], [1.43, y + 0.9], [1.25, y + 0.9], [1.25, y + 0.72]], 8, STEIN.mittel, true),
    // Säule mit Basis und Kapitell, Schale, Zapfen
    drehkoerper([[0.36, y + 0.7], [0.36, y + 0.98], [0.3, y + 1.02], [0.24, y + 1.08], [0.19, y + 1.16], [0.17, y + 1.5], [0.17, y + 1.74], [0.23, y + 1.82], [0.28, y + 1.86], [0.28, y + 1.92], [0.18, y + 1.96]], 12, STEIN.hell),
    drehkoerper([[0.14, y + 1.94], [0.38, y + 1.98], [0.62, y + 2.1], [0.74, y + 2.22], [0.78, y + 2.3], [0.74, y + 2.33], [0.68, y + 2.3], [0.6, y + 2.2]], 18, STEIN.mittel),
    drehkoerper([[0.11, y + 2.2], [0.11, y + 2.34], [0.06, y + 2.38], [0.13, y + 2.45], [0.155, y + 2.53], [0.11, y + 2.64], [0, y + 2.7]], 10, STEIN.hell),
  ];
  const scheibe = (r, yy, n, farbe = PAL.water, unten = false) => {
    const g = new THREE.CircleGeometry(r, n, Math.PI / n);
    g.rotateX(unten ? Math.PI / 2 : -Math.PI / 2);
    g.translate(0, yy, z(MITTE));
    return colorize(g, farbe);
  };
  // (der Sockel steht auf Balken, darum hat er unten eine Sohle)
  T.push(scheibe(1.27, y + 0.8, 8), scheibe(0.69, y + 2.28, 18), scheibe(1.47, y, 8, STEIN.mittel, true));
  // die acht Wände, in jeder ein dunkleres Feld (darin, nicht darauf: siehe holm)
  const [b, t] = [1.33 * Math.sin(Math.PI / 8), 1.33 * Math.cos(Math.PI / 8)];
  const [X, Y] = [[-b, -0.34, 0.34, b], [y + 0.22, y + 0.29, y + 0.59, y + 0.66]];
  for (let k = 0; k < 8; k++) {
    for (const [i0, i1, j0, j1] of [[0, 1, 0, 3], [2, 3, 0, 3], [1, 2, 0, 1], [1, 2, 2, 3], [1, 2, 1, 2]]) {
      const g = viereck([X[i0], Y[j0], t], [X[i1], Y[j0], t], [X[i1], Y[j1], t], [X[i0], Y[j1], t], j0 === 1 ? STEIN.tief : STEIN.hell);
      g.rotateY((k / 8) * 2 * Math.PI);
      g.translate(0, 0, z(MITTE));
      T.push(g);
    }
  }
  return T;
}

/** Gurte über das Becken, mit Ratschen am Rand und Kantenschutz auf dem Stein; Keile und Balken unter dem Sockel. */
function sicherung() {
  const T = [];
  const rand = BODEN + 1.02;
  for (const du of [-0.86, 0.86]) {
    const zz = z(MITTE + du);
    const P = [[-1.45, BODEN + 0.02], [-1.22, rand], [1.22, rand], [1.45, BODEN + 0.02]];
    for (let i = 0; i < 3; i++) {
      const [a, b] = [P[i], P[i + 1]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      T.push(colorize(boxAt(l, 0.012, 0.09, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zz, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])), PAL.orange));
    }
    for (const s of [-1, 1]) {
      T.push(colorize(boxAt(0.18, 0.05, 0.2, s * 1.2, rand - 0.02, zz), PAL.signBlue));
      T.push(colorize(boxAt(0.07, 0.2, 0.12, s * 1.41, BODEN + 0.22, zz, 0, 0, s * 0.22), PAL.steel));
    }
  }
  for (const du of [-1.0, 0, 1.0]) T.push(colorize(boxAt(2.5, 0.1, 0.2, 0, BODEN + 0.05, z(MITTE + du)), PAL.trunk));
  for (const s of [-1, 1]) {
    for (const du of [-1.62, 1.62]) {
      const keil = new THREE.CylinderGeometry(0.16, 0.16, 0.3, 3);
      keil.rotateZ(Math.PI / 2);
      keil.rotateX(du > 0 ? -Math.PI / 6 : Math.PI / 6);
      keil.translate(s * 0.6, BODEN + 0.08, z(MITTE + du));
      T.push(colorize(keil, PAL.wood));
    }
  }
  return T;
}

/**
 * Gelber Holm an einer Seite (s) von u0 bis u1, außen mit Rungentaschen und Reflektoren, an den Enden rot-weiß
 * gestreift. Die Felder liegen nebeneinander und nicht aufeinander: Eine Auflage von ein paar Millimetern trennt die
 * Tiefe des Bilds auf 300 m nicht mehr vom Gelb darunter, und einen Schwertransport sieht man so weit voraus.
 */
function holm(s, u0, u1) {
  const GELB = PAL.gold;
  const [xa, xi] = [(s * SCHWER_W) / 2, s * (SCHWER_W / 2 - 0.09)];
  const [y0, y1] = [BODEN - 0.29, BODEN + 0.03];
  // [von, bis, Farbe, halbe Höhe des Felds: darüber und darunter Gelb]
  const F = [];
  for (const u of [u0 + 0.3, u1 - 0.35]) for (let k = 0; k < 4; k++) F.push([u + (k - 2) * 0.09, u + (k - 1) * 0.09, STREIFEN[k % 2], 0.16]);
  for (let k = 0; k < 9; k++) F.push([u0 + 0.84 + k * 1.45, u0 + 0.96 + k * 1.45, k % 2 ? STREIFEN[0] : PAL.ink, 0.08]);
  F.sort((a, b) => a[0] - b[0]);
  const T = [];
  // (außen von rechts gesehen: links liegt hinten)
  const feld = (a, b, c, d, farbe) => T.push(s > 0 ? viereck([xa, c, z(b)], [xa, c, z(a)], [xa, d, z(a)], [xa, d, z(b)], farbe) : viereck([xa, c, z(a)], [xa, c, z(b)], [xa, d, z(b)], [xa, d, z(a)], farbe));
  let bis = u0;
  for (const [a, b, farbe, h] of F) {
    if (a - bis > 1e-6) feld(bis, a, y0, y1, GELB);
    const m = (y0 + y1) / 2;
    if (h < 0.16) {
      feld(a, b, y0, m - h, GELB);
      feld(a, b, m + h, y1, GELB);
    }
    feld(a, b, m - h, m + h, farbe);
    bis = b;
  }
  feld(bis, u1, y0, y1, GELB);
  const quer = (a, b, c, d) => T.push(s > 0 ? viereck(a, b, c, d, GELB) : viereck(b, a, d, c, GELB));
  quer([xi, y1, z(u1)], [xa, y1, z(u1)], [xa, y1, z(u0)], [xi, y1, z(u0)]);
  quer([xi, y0, z(u0)], [xa, y0, z(u0)], [xa, y0, z(u1)], [xi, y0, z(u1)]);
  quer([xi, y0, z(u1)], [xa, y0, z(u1)], [xa, y1, z(u1)], [xi, y1, z(u1)]);
  quer([xa, y0, z(u0)], [xi, y0, z(u0)], [xi, y1, z(u0)], [xa, y1, z(u0)]);
  quer([xi, y0, z(u0)], [xi, y0, z(u1)], [xi, y1, z(u1)], [xi, y1, z(u0)]);
  return T;
}

/** Ladefläche: dunkler Boden, darauf Bohlen, gelbe Seitenholme mit Rungentaschen, vorn eine Stirnwand. */
function ladeflaeche() {
  const T = [];
  const [u0, u1] = [3.05, 16.5];
  const lang = u1 - u0;
  // Der Boden zwischen den Holmen, an den Seiten offen: Dort stehen sie davor (vorn und hinten schließt er bündig mit
  // ihnen ab, seine Enden reichen darum nur bis an sie heran). Er endet ein Stück vor dem Heckträger (dicht dahinter
  // flimmerte er aus der Ferne durch), nur seine Decke reicht über ihm bis ans Ende der Bohlen.
  const w = SCHWER_W / 2 - 0.09;
  const [b, h, y0, y1] = [SCHWER_W / 2 - 0.05, u1 - 0.12, BODEN - 0.27, BODEN - 0.08];
  const hinten = (u, von, bis) => T.push(viereck([-w, von, z(u)], [w, von, z(u)], [w, bis, z(u)], [-w, bis, z(u)], DUNKEL));
  const unten = (y, von, bis) => T.push(viereck([-b, y, z(von)], [b, y, z(von)], [b, y, z(bis)], [-b, y, z(bis)], DUNKEL));
  T.push(viereck([w, y0, z(u0)], [-w, y0, z(u0)], [-w, BODEN, z(u0)], [w, BODEN, z(u0)], DUNKEL));
  unten(y0, u0, h);
  hinten(h, y0, y1);
  unten(y1, h, u1);
  hinten(u1, y1, BODEN);
  // Bohlen, dazwischen dunkle Fugen in derselben Ebene
  const n = 26;
  const oben = (von, bis, farbe) => T.push(viereck([-w, BODEN, z(bis)], [w, BODEN, z(bis)], [w, BODEN, z(von)], [-w, BODEN, z(von)], farbe));
  for (let k = 0; k < n; k++) {
    const [von, bis] = [u0 + (k * lang) / n, u0 + ((k + 1) * lang) / n];
    oben(von, bis - 0.03, [PAL.earth, PAL.trunk, PAL.wood][(k * 7) % 3]);
    oben(bis - 0.03, bis, DUNKEL);
  }
  for (const s of [-1, 1]) {
    T.push(...holm(s, u0, u1));
    // hinten auf den Ecken eine Tafel und darüber ein gelbes Licht auf einem Stab
    const x = s * (SCHWER_W / 2 - 0.25);
    T.push(...warntafel(x, BODEN + 0.34, z(u1) + 0.02, 0.21, 0.28, s));
    T.push(colorize(boxAt(0.03, 0.62, 0.03, x + s * 0.17, BODEN + 0.62, z(u1) - 0.03), PAL.steel));
    const licht = new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10);
    licht.translate(x + s * 0.17, BODEN + 1.0, z(u1) - 0.03);
    T.push(colorize(licht, PAL.orange));
  }
  T.push(colorize(boxAt(SCHWER_W - 0.2, 0.55, 0.06, 0, BODEN + 0.27, z(u0 + 0.06)), PAL.steel));
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) T.push(colorize(boxAt(0.08, 0.55, 0.05, x, BODEN + 0.27, z(u0 + 0.11)), PAL.roof[3]));
  return T;
}

/** Aufbau und Ladung als eine Geometrie mit Farben je Ecke. In ohneWurf aufrufen (models/vehicles.js). */
export function tiefladerGeometry() {
  const teile = [...ladeflaeche(), ...sicherung(), ...brunnen()].map((g) => {
    const f = g.index ? g.toNonIndexed() : g;
    f.deleteAttribute('uv');
    return f;
  });
  return mergeGeometries(teile);
}
