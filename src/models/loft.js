// Kleine Bausteine für Formen: eine glatte Kurve, ein Punkt auf einem Loft (die Motorhaube, wie man sie aus dem Cockpit
// sieht, teslaShape.js), die Außenspiegel im Cockpit, eine Farbe je Ecke und ein gedrehter Kasten.
import * as THREE from 'three';
import { lerp } from '../util.js';

/** Glatte 1D-Kurve durch Stützpunkte [[u, v], …] (kubisch hermitesch, Catmull-Rom-Tangenten). */
export function curve1(points) {
  const n = points.length;
  return (u) => {
    if (u <= points[0][0]) return points[0][1];
    if (u >= points[n - 1][0]) return points[n - 1][1];
    let i = 0;
    while (i < n - 2 && u > points[i + 1][0]) i++;
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];
    const h = p2[0] - p1[0];
    const t = (u - p1[0]) / h;
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h;
    const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}

/**
 * Mulde in der Oberseite (optional crown(u) → Tiefe in m): Die Mitte liegt tiefer als die Kanten daneben, so
 * entstehen Kotflügel-Kämme links und rechts einer Motorhaube. Nur oben (Y > 0) und innerhalb |X| < 0,72.
 */
function crownDip(crown, u, X, Y) {
  if (!crown || Y <= 0) return 0;
  const c = crown(u);
  if (c <= 0) return 0;
  const q = Math.max(0, 1 - (X / 0.72) ** 2);
  return c * q * q * Y * Y * Y;
}

/**
 * Punkt auf einem Loft, phi: -π/2 unten, 0 rechts, π/2 oben. Der Querschnitt ist ein „Squircle“ zwischen Unterkante b(u) und
 * Oberkante t(u) mit der halben Breite w(u), oben schmaler (tw). u läuft von vorn (0) nach hinten, z = u - L/2.
 */
export function loftPoint({ w, b, t, tw = 0.9, bw = 0.96, n = 4, L = 4.7, crown = null }, u, phi, target = new THREE.Vector3()) {
  const e = 2 / n;
  const c = Math.cos(phi);
  const s = Math.sin(phi);
  const X = Math.sign(c) * Math.pow(Math.abs(c), e);
  const Y = Math.sign(s) * Math.pow(Math.abs(s), e);
  const bSec = b(u);
  const tt = Math.max(t(u), bSec + 0.002);
  const y = bSec + ((Y + 1) / 2) * (tt - bSec) - crownDip(crown, u, X, Y);
  const wf = Y > 0 ? lerp(1, tw, Y) : lerp(1, bw, -Y);
  return target.set(X * w(u) * wf, y, u - L / 2);
}

/** Fügt einer Geometrie eine einheitliche Vertex-Farbe hinzu (für zusammengeführte Detail-Meshes). */
export function colorize(geo, hex) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/**
 * Umriss eines Außenspiegels im Stil des Model 3: außen groß gerundet, innen niedriger und straffer.
 * Glasseite zeigt nach +z. outer = −1: Außenseite liegt bei −x (linker Spiegel), +1: bei +x (rechter).
 */
export function mirrorShape(k = 1, outer = -1) {
  const X = (x) => (outer < 0 ? x : -x);
  const xo = -0.118 * k;
  const xi = 0.112 * k;
  const yto = 0.062 * k;
  const yti = 0.05 * k;
  const ybo = -0.058 * k;
  const ybi = -0.046 * k;
  const ro = 0.055 * k;
  const ri = 0.022 * k;
  const sh = new THREE.Shape();
  sh.moveTo(X(xo + ro), ybo);
  sh.lineTo(X(xi - ri), ybi);
  sh.quadraticCurveTo(X(xi), ybi, X(xi), ybi + ri);
  sh.lineTo(X(xi), yti - ri);
  sh.quadraticCurveTo(X(xi), yti, X(xi - ri), yti);
  sh.lineTo(X(xo + ro), yto);
  sh.quadraticCurveTo(X(xo), yto, X(xo), yto - ro);
  sh.lineTo(X(xo), ybo + ro);
  sh.quadraticCurveTo(X(xo), ybo, X(xo + ro), ybo);
  return sh;
}

/** Spiegelgehäuse: gerundete Schale nach vorne (−z), Vorderkante der Glasseite bei z = 0. */
export function mirrorHousingGeometry(outer = -1) {
  const g = new THREE.ExtrudeGeometry(mirrorShape(1, outer), {
    depth: 0.07, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.011, bevelSegments: 4, curveSegments: 12,
  });
  g.translate(0, 0, -0.084);
  return g;
}

/** Box mit Position/Rotation als fertige Geometrie (für mergeGeometries). */
export function boxAt(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return g;
}
