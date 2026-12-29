// Was eine Kamera nicht sehen kann, zeichnet sie nicht (29.12.2026, Wunsch des Eigentümers: „Optimiere die Performance ohne
// die Qualität zu schwächen“, Issue 659).
//
// three.js lässt weg, was außerhalb des Bilds liegt, gemessen an einer Hüllkugel je Netz. Für die langen Netze der Straße
// (Stücke bis 500 m, Knoten, Äcker) taugt sie nicht: Sie biegen sich mit der Welt, und eine Kugel um 500 m Straße reicht
// auch dann ins Bild, wenn das Stück ganz hinter der Kamera liegt. Deshalb standen sie auf frustumCulled = false und liefen
// in jedem Durchgang ganz durch, auch im Rückspiegel, im Seitenfenster und in der weiten Schattenkarte. Ebenso die Netze der
// Bäume und Häuser, von denen dieser Durchgang keine Reihe sieht.
//
// Hier bekommt jedes solche Netz Quader um seine Dreiecke, in Scheiben von höchstens SCHEIBE Metern längs der Straße. Um das,
// was beim Biegen der Welt aus einem Quader wird, liegt eine sichere Hüllkugel (curve.js curveBound, wie bei den Reihen in
// rowcull.js). Gezeichnet wird ein Netz, wenn die Kamera wenigstens eine davon sehen kann. Am Bild ändert sich nichts:
// tools/blickfeld-test.mjs prüft die Hüllen, die Rundfahrt der Welt-Probe (--facecam, Prüfung 11) das Bild Punkt für Punkt.
//
// Zwei Dinge bleiben genau, wie sie waren:
// 1. Die Schattenkarte der Sonne (nah). Ihr Inhalt bestimmt auf dem Laptop des Eigentümers, wie lange der Treiber für sie
//    braucht (rowcull.js FORMEN, „schatten“). Sie zeichnet weiter alles (alles: true am Kegel ihrer Kamera, sky.js).
// 2. Wann ein Netz auf die Grafikkarte geht. Ein neues oder geändertes Netz geht einmal durch, egal wo es steht: Den Zeitpunkt
//    bestimmen die Raten (xxl/fernnetze.js), sonst käme alles in dem Bild, in dem es zum ersten Mal zu sehen ist.
import * as THREE from 'three';
import { curveBound, curveStamp } from '../curve.js';

/** Höchste Länge einer Scheibe in Metern längs der Straße. */
export const SCHEIBE = 40;
const HOECHSTENS = 48;

// Für Prüfbilder und Messungen (?debug: __MA.blickfeld = false): aus zeichnet jeder Durchgang alles
let an = true;
export function setBlickfeld(on) {
  an = !!on;
}
export const blickfeldAn = () => an;
/** Zähler (?debug: __MA.blickZahl): gefragte und weggelassene Netze, gerechnete Hüllkugeln, seit dem letzten Abruf. */
export const blickZahl = { gefragt: 0, weg: 0, kugeln: 0 };

// Die Kamera des laufenden Durchgangs (die Reihen der Bäume rechnen mit ihr, nicht mit dem Kegel)
const jetzt = { renderer: null, kamera: null };

/** Jeder Durchgang des Renderers merkt sich seine Kamera, auch einer im anderen. */
export function installBlickfeld(renderer) {
  const zeichne = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => {
    const { renderer: r, kamera: k } = jetzt;
    jetzt.renderer = renderer;
    jetzt.kamera = camera;
    try {
      return zeichne(scene, camera);
    } finally {
      jetzt.renderer = r;
      jetzt.kamera = k;
    }
  };
}

const _kugel = new THREE.Sphere();

/**
 * Quader um die Dreiecke einer Geometrie, je Scheibe längs z sechs Zahlen (kleinstes x, y, z, größtes x, y, z); leere
 * Scheiben entfallen. Ein Dreieck gehört in die Scheibe seiner Mitte und liegt ganz in ihrem Quader. Was hinter dem
 * Zeichenbereich liegt (drawRange), zählt nicht: Manche Netze haben Vorrat (scenery.js Äcker).
 */
export function scheiben(geometry) {
  const P = geometry.attributes.position.array;
  const I = geometry.index?.array ?? null;
  const { start, count } = geometry.drawRange;
  const zahl = Math.min(I ? I.length : P.length / 3, start + count);
  let z0 = Infinity;
  let z1 = -Infinity;
  for (let i = 0; i < zahl; i++) {
    const z = P[3 * (I ? I[i] : i) + 2];
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
  }
  if (!(z1 >= z0)) return new Float32Array(0);
  const n = Math.min(HOECHSTENS, Math.max(1, Math.ceil((z1 - z0) / SCHEIBE)));
  const je = n / Math.max(z1 - z0, 1e-6);
  const B = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) B.fill(Infinity, i * 6, i * 6 + 3).fill(-Infinity, i * 6 + 3, i * 6 + 6);
  for (let i = 0; i + 2 < zahl; i += 3) {
    const a = 3 * (I ? I[i] : i);
    const b = 3 * (I ? I[i + 1] : i + 1);
    const c = 3 * (I ? I[i + 2] : i + 2);
    const o = 6 * Math.min(n - 1, Math.max(0, Math.floor(((P[a + 2] + P[b + 2] + P[c + 2]) / 3 - z0) * je)));
    for (let k = 0; k < 3; k++) {
      const u = P[a + k];
      const v = P[b + k];
      const w = P[c + k];
      const lo = u < v ? (u < w ? u : w) : v < w ? v : w;
      const hi = u > v ? (u > w ? u : w) : v > w ? v : w;
      if (lo < B[o + k]) B[o + k] = lo;
      if (hi > B[o + 3 + k]) B[o + 3 + k] = hi;
    }
  }
  let m = 0;
  for (let i = 0; i < n; i++) if (B[i * 6 + 3] >= B[i * 6]) B.copyWithin(6 * m++, i * 6, i * 6 + 6);
  return B.slice(0, m * 6);
}

/** Dasselbe für ein InstancedMesh: Quader um jede Instanz, zusammengefasst in Scheiben längs z. */
export function scheibenInstanzen(mesh) {
  const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const c = [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2];
  const h = [(max.x - min.x) / 2, (max.y - min.y) / 2, (max.z - min.z) / 2];
  const M = mesh.instanceMatrix.array;
  const je = new Map();
  for (let i = 0, o = 0; i < mesh.count; i++, o += 16) {
    // (auf null geschrumpft: ein verstecktes Schild, kit/curvesigns.js)
    if (M[o] === 0 && M[o + 5] === 0 && M[o + 10] === 0) continue;
    const mitte = [0, 1, 2].map((k) => M[o + k] * c[0] + M[o + 4 + k] * c[1] + M[o + 8 + k] * c[2] + M[o + 12 + k]);
    const halb = [0, 1, 2].map((k) => Math.abs(M[o + k]) * h[0] + Math.abs(M[o + 4 + k]) * h[1] + Math.abs(M[o + 8 + k]) * h[2]);
    const nr = Math.floor(mitte[2] / SCHEIBE);
    let b = je.get(nr);
    if (!b) je.set(nr, (b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]));
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k], mitte[k] - halb[k]);
      b[3 + k] = Math.max(b[3 + k], mitte[k] + halb[k]);
    }
  }
  return new Float32Array([...je.values()].flat());
}

const HUELLE = Symbol('huelle'); // am Netz: Huelle
const QUADER = new WeakMap(); // Geometrie → { stand, quader }

/** Zählt mit jeder Änderung an dem, was von diesem Netz auf die Grafikkarte geht. */
function standVon(mesh) {
  const g = mesh.geometry;
  const { count } = g.drawRange;
  let v = g.attributes.position.version + (g.index ? g.index.version : 0) + (count === Infinity ? 0 : count / 1e9);
  if (mesh.isInstancedMesh) v += (mesh.instanceMatrix.data ?? mesh.instanceMatrix).version;
  return v;
}

class Huelle {
  constructor() {
    this.geometry = null;
    this.stand = -1;
    this.zahl = -1;
    this.quader = null; // erst, wenn sie gebraucht werden
    this.immer = false;
    this.kugel = null; // je Scheibe Mitte und Radius in der gebogenen Welt
    this.gilt = null; // … schon gerechnet für diesen Stand der Bahn und der Lage
    this.stempel = -1;
    this.lage = new Float64Array(16);
  }

  /** Neu oder geändert seit dem letzten Mal? Dann geht das Netz einmal durch (siehe oben, 2.). */
  neu(mesh) {
    const stand = standVon(mesh);
    const zahl = mesh.isInstancedMesh ? mesh.count : 0;
    if (this.geometry === mesh.geometry && this.stand === stand && this.zahl === zahl) return false;
    this.geometry = mesh.geometry;
    this.stand = stand;
    this.zahl = zahl;
    this.quader = null;
    return true;
  }

  bauen(mesh) {
    // (ein steifer Körper folgt der Bahn nicht: Seine Hülle rechnet hier niemand, er wird immer gezeichnet)
    const { cwFussA, cwSteifA } = mesh.geometry.attributes;
    this.immer = !!(cwFussA || cwSteifA);
    if (mesh.isInstancedMesh) this.quader = scheibenInstanzen(mesh);
    else {
      let q = QUADER.get(mesh.geometry);
      if (!q || q.stand !== this.stand) QUADER.set(mesh.geometry, (q = { stand: this.stand, quader: scheiben(mesh.geometry) }));
      this.quader = q.quader;
    }
    const n = this.quader.length / 6;
    this.kugel = new Float64Array(n * 4);
    this.gilt = new Uint8Array(n);
    this.stempel = -1;
  }

  /** Kann der Kegel etwas davon sehen? clip: nur zwischen clip.x und clip.y Metern voraus gibt es überhaupt etwas. */
  sieht(mesh, frustum, clip) {
    if (!this.quader) this.bauen(mesh);
    if (this.immer) return true;
    const e = mesh.matrixWorld.elements;
    const L = this.lage;
    let gleich = this.stempel === curveStamp();
    for (let k = 0; gleich && k < 16; k++) gleich = L[k] === e[k];
    if (!gleich) {
      this.stempel = curveStamp();
      for (let k = 0; k < 16; k++) L[k] = e[k];
      this.gilt.fill(0);
    }
    const Q = this.quader;
    const K = this.kugel;
    const c = _kugel.center;
    for (let i = 0, o = 0, a = 0; i < this.gilt.length; i++, o += 6, a += 4) {
      if (!this.gilt[i]) {
        const mx = (Q[o] + Q[o + 3]) / 2;
        const my = (Q[o + 1] + Q[o + 4]) / 2;
        const mz = (Q[o + 2] + Q[o + 5]) / 2;
        const hx = (Q[o + 3] - Q[o]) / 2;
        const hy = (Q[o + 4] - Q[o + 1]) / 2;
        const hz = (Q[o + 5] - Q[o + 2]) / 2;
        // (die Matrix ist affin: Der Quader längs der Achsen um das Bild dieses Quaders hat die halben Kanten |M| · h)
        const ex = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz;
        const ey = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
        const ez = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
        c.set(e[0] * mx + e[4] * my + e[8] * mz + e[12], e[1] * mx + e[5] * my + e[9] * mz + e[13], e[2] * mx + e[6] * my + e[10] * mz + e[14]);
        if (clip && (-c.z + ez < clip.x || -c.z - ez > clip.y)) {
          this.gilt[i] = 2;
        } else {
          blickZahl.kugeln++;
          curveBound(_kugel, ex, ey, ez);
          K[a] = c.x;
          K[a + 1] = c.y;
          K[a + 2] = c.z;
          K[a + 3] = _kugel.radius;
          this.gilt[i] = 1;
        }
      }
      if (this.gilt[i] === 2) continue;
      c.set(K[a], K[a + 1], K[a + 2]);
      _kugel.radius = K[a + 3];
      if (frustum.intersectsSphere(_kugel)) return true;
    }
    return false;
  }
}

function sichtbar(frustum) {
  if (!an || frustum.alles) return true;
  const h = (this[HUELLE] ??= new Huelle());
  blickZahl.gefragt++;
  if (h.neu(this) || h.sieht(this, frustum, this.userData.blickClip)) return true;
  blickZahl.weg++;
  return false;
}

/**
 * Das Netz nur dort zeichnen, wo die Kamera etwas davon sehen kann. Nur für Netze, die sich mit der Welt biegen und keinen
 * steifen Körper tragen (curve.js CURVE_STEIF), und deren Shader die Ecken nicht noch anders verschiebt.
 * clip (THREE.Vector2, lebt mit): Nur zwischen x und y Metern voraus gibt es etwas, der Shader verwirft den Rest.
 */
export function nurImBlick(mesh, clip = null) {
  mesh.frustumCulled = true;
  mesh.intersectsFrustum = sichtbar;
  if (clip) mesh.userData.blickClip = clip;
  return mesh;
}

/**
 * Dasselbe für ein Netz in Reihen (rowcull.js cullByRows): gezeichnet nur, wenn die Kamera des Durchgangs wenigstens eine
 * Reihe mit Instanzen sehen kann. sieht(renderer, kamera) fragt die Buchführung der Reihen.
 */
export function nurMitReihen(mesh, sieht) {
  let stand = -1;
  mesh.frustumCulled = true;
  mesh.intersectsFrustum = (frustum) => {
    if (!an || frustum.alles || !jetzt.kamera) return true;
    blickZahl.gefragt++;
    const v = standVon(mesh);
    if (v !== stand) {
      stand = v;
      return true;
    }
    if (sieht(jetzt.renderer, jetzt.kamera)) return true;
    blickZahl.weg++;
    return false;
  };
  return mesh;
}
