// Ladung des Schwertransports „Brunnen auf Reisen“ (world/traffic.js schwertransport): der Aufbau des Tiefladers und
// darauf ein ganzer Brunnen aus Sandstein der Firma Brunnenbau Schönnbrun, mit Gurten verzurrt. Räder, Achsen, Leuchten
// und das Fahrerhaus bringt das Netz des Sattelzugs mit (models/sattelzug.js, schwer). Farben je Ecke, Maße in Metern.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxAt, colorize } from './loft.js';
import { TRUCK_L } from './sattelzug.js';

/** Breite des Tiefladers: ganz passt er nicht in eine Spur. */
export const SCHWER_W = 3.0;

const z = (u) => u - TRUCK_L / 2;
/** Oberkante der Bohlen und Mitte des Brunnens längs. */
const BODEN = 1.32;
const MITTE = 9.6;
const STEIN = { hell: 0xdcc9a4, mittel: 0xc9b48e, tief: 0xa8916b };
const WASSER = 0x6fb8e8;

/** Rot-weiß schraffierte Tafel in der Ebene z = zz, nach hinten gerichtet: Mitte x, y, halbe Maße b, h. */
function warntafel(x, y, zz, b, h, s) {
  const teile = [colorize(boxAt(2 * b + 0.04, 2 * h + 0.04, 0.03, x, y, zz - 0.02), 0x3b3d42), colorize(boxAt(2 * b, 2 * h, 0.004, x, y, zz), 0xf4f4f1)];
  // schräge Streifen: je ein Parallelogramm, an der Tafel gekappt (nach außen unten fallend)
  const breit = 0.15;
  for (let k = -3; k < 5; k++) {
    const kante = (d, yy) => x + s * (k * 2 * breit + d - (yy - y));
    // (gekappt an den Seiten: Wo ein Streifen über den Rand hinausliefe, folgt er ihm)
    const F = [];
    const m = 6;
    for (let i = 0; i < m; i++) {
      const [y0, y1] = [y - h + (2 * h * i) / m, y - h + (2 * h * (i + 1)) / m];
      const kapp = (v) => Math.min(x + b, Math.max(x - b, v));
      const [a0, a1, c0, c1] = [kapp(kante(0, y0)), kapp(kante(breit, y0)), kapp(kante(0, y1)), kapp(kante(breit, y1))];
      if (Math.abs(a1 - a0) + Math.abs(c1 - c0) < 1e-4) continue;
      const [l0, r0, l1, r1] = [Math.min(a0, a1), Math.max(a0, a1), Math.min(c0, c1), Math.max(c0, c1)];
      F.push(l0, y0, zz + 0.004, r0, y0, zz + 0.004, r1, y1, zz + 0.004, l0, y0, zz + 0.004, r1, y1, zz + 0.004, l1, y1, zz + 0.004);
    }
    if (!F.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(F, 3));
    g.computeVertexNormals();
    teile.push(colorize(g, 0xd0202a));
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
    drehkoerper([[1.4, y + 0.15], [1.33, y + 0.22], [1.33, y + 0.66], [1.4, y + 0.73]], 8, STEIN.hell, true),
    drehkoerper([[1.4, y + 0.73], [1.48, y + 0.77], [1.48, y + 0.86], [1.43, y + 0.9], [1.25, y + 0.9], [1.25, y + 0.72]], 8, STEIN.mittel, true),
    // Säule mit Basis und Kapitell, Schale, Zapfen
    drehkoerper([[0.36, y + 0.7], [0.36, y + 0.98], [0.3, y + 1.02], [0.24, y + 1.08], [0.19, y + 1.16], [0.17, y + 1.5], [0.17, y + 1.74], [0.23, y + 1.82], [0.28, y + 1.86], [0.28, y + 1.92], [0.18, y + 1.96]], 12, STEIN.hell),
    drehkoerper([[0.14, y + 1.94], [0.38, y + 1.98], [0.62, y + 2.1], [0.74, y + 2.22], [0.78, y + 2.3], [0.74, y + 2.33], [0.68, y + 2.3], [0.6, y + 2.2]], 18, STEIN.mittel),
    drehkoerper([[0.11, y + 2.2], [0.11, y + 2.34], [0.06, y + 2.38], [0.13, y + 2.45], [0.155, y + 2.53], [0.11, y + 2.64], [0, y + 2.7]], 10, STEIN.hell),
  ];
  const scheibe = (r, yy, n) => {
    const g = new THREE.CircleGeometry(r, n, Math.PI / n);
    g.rotateX(-Math.PI / 2);
    g.translate(0, yy, z(MITTE));
    return colorize(g, WASSER);
  };
  T.push(scheibe(1.27, y + 0.8, 8), scheibe(0.69, y + 2.28, 18));
  // Felder in den acht Wänden
  for (let k = 0; k < 8; k++) {
    const g = new THREE.PlaneGeometry(0.68, 0.3);
    g.translate(0, y + 0.44, 1.33 * Math.cos(Math.PI / 8) + 0.004);
    g.rotateY((k / 8) * 2 * Math.PI);
    g.translate(0, 0, z(MITTE));
    T.push(colorize(g, STEIN.tief));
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
      T.push(colorize(boxAt(l, 0.012, 0.09, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, zz, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])), 0xe8661c));
    }
    for (const s of [-1, 1]) {
      T.push(colorize(boxAt(0.18, 0.05, 0.2, s * 1.2, rand - 0.02, zz), 0x2f6fb0));
      T.push(colorize(boxAt(0.07, 0.2, 0.12, s * 1.41, BODEN + 0.22, zz, 0, 0, s * 0.22), 0xc3c8ce));
    }
  }
  for (const du of [-1.0, 0, 1.0]) T.push(colorize(boxAt(2.5, 0.1, 0.2, 0, BODEN + 0.05, z(MITTE + du)), 0x8a5a2b));
  for (const s of [-1, 1]) {
    for (const du of [-1.62, 1.62]) {
      const keil = new THREE.CylinderGeometry(0.16, 0.16, 0.3, 3);
      keil.rotateZ(Math.PI / 2);
      keil.rotateX(du > 0 ? -Math.PI / 6 : Math.PI / 6);
      keil.translate(s * 0.6, BODEN + 0.08, z(MITTE + du));
      T.push(colorize(keil, 0xa8713a));
    }
  }
  return T;
}

/** Ladefläche: dunkler Boden, darauf Bohlen, gelbe Seitenholme mit Rungentaschen, vorn eine Stirnwand. */
function ladeflaeche() {
  const T = [];
  const [u0, u1] = [3.05, 16.5];
  const lang = u1 - u0;
  T.push(colorize(boxAt(SCHWER_W - 0.1, 0.24, lang, 0, BODEN - 0.15, z((u0 + u1) / 2)), 0x3b3d42));
  const n = 26;
  for (let k = 0; k < n; k++) {
    const g = new THREE.PlaneGeometry(SCHWER_W - 0.18, lang / n - 0.03);
    g.rotateX(-Math.PI / 2);
    g.translate(0, BODEN, z(u0 + ((k + 0.5) * lang) / n));
    T.push(colorize(g, [0x9a6b3c, 0x8a5e34, 0xa3743f][(k * 7) % 3]));
  }
  for (const s of [-1, 1]) {
    T.push(colorize(boxAt(0.09, 0.32, lang, s * (SCHWER_W / 2 - 0.045), BODEN - 0.13, z((u0 + u1) / 2)), 0xf2c230));
    for (let k = 0; k < 9; k++) T.push(colorize(boxAt(0.012, 0.16, 0.12, s * (SCHWER_W / 2), BODEN - 0.13, z(u0 + 0.9 + k * 1.45)), k % 2 ? 0xd0202a : 0x2a2d31));
    // Umriss: rote und weiße Streifen an den Enden der Holme
    for (const u of [u0 + 0.3, u1 - 0.35]) for (let k = 0; k < 4; k++) T.push(colorize(boxAt(0.012, 0.3, 0.09, s * (SCHWER_W / 2 + 0.001), BODEN - 0.13, z(u + (k - 1.5) * 0.09)), k % 2 ? 0xf4f4f1 : 0xd0202a));
    // hinten auf den Ecken eine Tafel und darüber ein gelbes Licht auf einem Stab
    const x = s * (SCHWER_W / 2 - 0.25);
    T.push(...warntafel(x, BODEN + 0.34, z(u1) + 0.02, 0.21, 0.28, s));
    T.push(colorize(boxAt(0.03, 0.62, 0.03, x + s * 0.17, BODEN + 0.62, z(u1) - 0.03), 0x9aa0a6));
    const licht = new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10);
    licht.translate(x + s * 0.17, BODEN + 1.0, z(u1) - 0.03);
    T.push(colorize(licht, 0xf2a31b));
  }
  T.push(colorize(boxAt(SCHWER_W - 0.2, 0.55, 0.06, 0, BODEN + 0.27, z(u0 + 0.06)), 0x9aa0a6));
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) T.push(colorize(boxAt(0.08, 0.55, 0.05, x, BODEN + 0.27, z(u0 + 0.11)), 0x7d848c));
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
