// Werkzeug für die Mitbringsel (mitbringsel.js, mitbringsel-laden.js, mitbringsel-scam.js): sammelt die Teile eines Dings,
// jedes mit Eckfarben, und ein paar Formen, die es öfter gibt.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
/** Farben, die öfter vorkommen. */
export const F = {
  rot: 0xc9302c, weiss: 0xf8f2e6, gold: 0xf3b530, gruen: 0x2f8049, blau: 0x3f7fc4, rosa: 0xf09ab4, gelb: 0xf7d23e, schwarz: 0x1d1b1e,
  holz: 0xc8955a, schoko: 0x4b2817, lebkuchen: 0xa9622e, teig: 0xd9964a, waffel: 0xe3a652, crepe: 0xf1cf8e, banane: 0xf7e08a, papier: 0xfbf7ec, haut: 0xf0c4a0,
};

// --- Werkzeug --------------------------------------------------------------------------------------------------------
const C = new THREE.Color();
const E = new THREE.Euler();
const Q = new THREE.Quaternion();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Form an ihren Platz: at Ort, rot Drehung (x, y, z), s Maßstab (Zahl oder je Achse). */
function setz(geo, { at = [0, 0, 0], rot = null, s = 1 } = {}) {
  const k = typeof s === 'number' ? [s, s, s] : s;
  return geo.applyMatrix4(new THREE.Matrix4().compose(V(...at), rot ? Q.setFromEuler(E.set(...rot)) : Q.identity(), V(...k)));
}
/** Eckfarben: eine Farbe oder je Dreieck (x, y, z seiner Mitte) => Farbe, im Rahmen der Form, bevor sie an ihren Platz kommt. */
function farbig(geo, farbe) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const mitte = (i, k) => (p.array[i * 3 + k] + p.array[i * 3 + 3 + k] + p.array[i * 3 + 6 + k]) / 3;
  for (let i = 0; i < p.count; i += 3) {
    C.set(typeof farbe === 'function' ? farbe(mitte(i, 0), mitte(i, 1), mitte(i, 2)) : farbe);
    for (let k = 0; k < 3; k++) C.toArray(c, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
/** Die Form um die Hochachse biegen (x += k · y²) und zu den Enden hin schlanker machen. */
export function biege(geo, k, schlank = 0) {
  const p = geo.attributes.position;
  geo.computeBoundingBox();
  const h = Math.max(Math.abs(geo.boundingBox.min.y), geo.boundingBox.max.y);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const f = 1 - schlank * (y / h) ** 2;
    p.setXYZ(i, p.getX(i) * f + k * y * y, y, p.getZ(i) * f);
  }
  geo.computeVertexNormals();
  return geo;
}
/** Zwischen zwei Punkten [Halbmesser, Höhe] n gerade Stücke: Wo Streifen sind, braucht der Drehkörper Ringe. */
export const ringe = (p, q, n) => Array.from({ length: n + 1 }, (_, i) => [p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n]);
/** Herz in der xy-Ebene, w breit (die Spitze liegt zwischen zwei Punkten, also ist sie leicht rund). */
export const herz = (w, n = 40) => Array.from({ length: n }, (_, i) => {
  const t = ((i + 0.5) / n) * TAU;
  return [(w / 32) * 16 * Math.sin(t) ** 3, (w / 32) * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5)];
});
export const stern = (r, innen, n = 5) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * TAU;
  const q = i % 2 ? innen : r;
  return [Math.sin(a) * q, Math.cos(a) * q];
});

/** Sammelt die Teile eines Dings: matt, glanz (glasiert, Schokolade, Blech), licht (Flamme) und glas. */
export class Bau {
  constructor() {
    this.teile = { matt: [], glanz: [], licht: [], glas: [] };
  }

  form(geo, farbe, o = {}) {
    this.teile[o.art ?? 'matt'].push(setz(farbig(geo, farbe), o));
    return this;
  }

  kugel(r, farbe, o) {
    return this.form(new THREE.SphereGeometry(r, o?.fein ?? 18, Math.round((o?.fein ?? 18) * 0.65)), farbe, o);
  }

  /** Zylinder oder Kegelstumpf, der Boden bei y = 0. */
  rolle(unten, oben, h, farbe, o) {
    return this.form(new THREE.CylinderGeometry(oben, unten, h, o?.fein ?? 20).translate(0, h / 2, 0), farbe, o);
  }

  kasten(w, h, d, farbe, o) {
    // Eine Kante unter einem Millimeter sieht niemand: Sie bleibt scharf und spart 98 von 100 Dreiecken
    const kante = o?.rund ?? Math.min(w, h, d) * 0.3;
    return this.form(kante > 0.001 ? new RoundedBoxGeometry(w, h, d, kante < 0.0025 ? 2 : 3, kante) : new THREE.BoxGeometry(w, h, d), farbe, o);
  }

  kapsel(r, l, farbe, o) {
    const n = o?.fein ?? 16;
    return this.form(biege(new THREE.CapsuleGeometry(r, l, n >> 1, n, o?.krumm ? 12 : 1), o?.krumm ?? 0, o?.schlank ?? 0), farbe, o);
  }

  /** Drehkörper: Punkte [Halbmesser, Höhe] von unten nach oben (außen hoch, innen wieder hinunter). */
  dreh(punkte, farbe, o) {
    return this.form(new THREE.LatheGeometry(punkte.map(([x, y]) => new THREE.Vector2(x, y)), o?.fein ?? 28), farbe, o);
  }

  /** Platte aus einem Umriss in der xy-Ebene, dick Meter stark und mit runder Kante, ihre Mitte bei z = 0. */
  platte(umriss, dick, farbe, o) {
    const fase = o?.fase ?? dick * 0.25;
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(umriss.map(([x, y]) => new THREE.Vector2(x, y))), { depth: Math.max(1e-4, dick - 2 * fase), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelOffset: -fase, bevelSegments: 2, curveSegments: 8 });
    return this.form(g.translate(0, 0, fase - dick / 2), farbe, o);
  }

  /** Band, Schnur oder Zuckerguss durch die Punkte; zu: ein geschlossener Ring. */
  schnur(punkte, r, farbe, o) {
    return this.form(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte.map((p) => V(p[0], p[1], p[2] ?? 0)), !!o?.zu), o?.stuecke ?? punkte.length * 4, r, 6, !!o?.zu), farbe, o);
  }

  ring(R, r, farbe, o) {
    return this.form(new THREE.TorusGeometry(R, r, 8, o?.fein ?? 26), farbe, o);
  }

  /** Strang durch die Punkte, der überall dick(t) dick ist (t: 0 am ersten, 1 am letzten Punkt), die Enden rund. */
  strang(punkte, dick, farbe, o) {
    const kurve = new THREE.CatmullRomCurve3(punkte.map((p) => V(p[0], p[1], p[2] ?? 0)));
    const [n, ecken] = [o?.stuecke ?? punkte.length * 5, o?.fein ?? 12];
    const g = new THREE.TubeGeometry(kurve, n, 1, ecken);
    const p = g.attributes.position;
    const q = V(0, 0, 0);
    const teile = new Bau();
    for (let i = 0; i <= n; i++) {
      const m = kurve.getPointAt(i / n);
      for (let j = 0; j <= ecken; j++) {
        const k = i * (ecken + 1) + j;
        q.fromBufferAttribute(p, k).sub(m).multiplyScalar(dick(i / n)).add(m);
        p.setXYZ(k, q.x, q.y, q.z);
      }
      if (i === 0 || i === n) teile.kugel(dick(i / n) * 0.999, farbe, { at: m.toArray(), fein: ecken, art: o?.art });
    }
    return this.dazu(teile.form(g, farbe, { art: o?.art }), o);
  }

  /** Ein anderes Ding hier hinein (at, rot, s). */
  dazu(bau, o) {
    for (const [art, liste] of Object.entries(bau.teile)) for (const g of liste) this.teile[art].push(setz(g, o));
    return this;
  }
}

/** Ein Gesicht auf einer Kugel vom Halbmesser r: zwei Augen, ein Mund (froh oder nicht), bei schlechter Laune Brauen. */
export function gesicht(b, r, froh, o) {
  const g = new Bau();
  const auf = (a, h) => [Math.sin(a) * Math.cos(h) * r, Math.sin(h) * r, Math.cos(a) * Math.cos(h) * r];
  for (const s of [-1, 1]) {
    g.kugel(r * 0.13, F.schwarz, { at: auf(s * 0.36, 0.16), fein: 12, art: 'glanz' });
    g.kugel(r * 0.045, F.weiss, { at: auf(s * 0.36 + 0.05, 0.24).map((v) => v * 1.11), fein: 8 });
    if (!froh) g.schnur([auf(s * 0.58, 0.44), auf(s * 0.2, 0.3)].map((p) => p.map((v) => v * 1.02)), r * 0.05, F.schwarz);
  }
  g.schnur([-0.34, -0.17, 0, 0.17, 0.34].map((a) => auf(a, (froh ? -0.34 : -0.2) + (froh ? 1 : -1) * 1.3 * a * a)), r * 0.05, F.schwarz, { stuecke: 18 });
  return b.dazu(g, o);
}

/** Schale aus Pappe, ihr Boden in der Mitte bei y = 0. */
export const schale = (b, w, d, farbe = F.papier) => {
  b.kasten(w, 0.006, d, farbe, { rund: 0.002 });
  for (const s of [-1, 1]) {
    b.kasten(w + 0.012, 0.026, 0.005, farbe, { at: [0, 0.011, s * (d / 2 + 0.003)], rot: [s * 0.3, 0, 0], rund: 0.002 });
    b.kasten(0.005, 0.026, d + 0.008, farbe, { at: [s * (w / 2 + 0.003), 0.011, 0], rot: [0, 0, -s * 0.3], rund: 0.002 });
  }
  return b;
};

/** Die Ecken einer Form einzeln verschieben: fn(v) ändert den Punkt v. */
export function verforme(geo, fn) {
  const p = geo.attributes.position;
  const q = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    fn(q.fromBufferAttribute(p, i));
    p.setXYZ(i, q.x, q.y, q.z);
  }
  geo.computeVertexNormals();
  return geo;
}
/** Etwas dunkler (oder heller) als farbe. */
export const ton = (farbe, k) => new THREE.Color(farbe).multiplyScalar(k).getHex();
/** Rechteck in der xy-Ebene um (x, y), für platte. */
export const eck = (w, h, x = 0, y = 0) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
/** Postkarte in der xy-Ebene, w × h, ihre Mitte bei y = 0. */
export const karte = (b, w, h, z, farbe, x = 0, y = 0) => b.platte(eck(w, h, x, y), 0.0016, farbe, { at: [0, 0, z], fase: 0 });
/** Kreis oder Ellipse in der xy-Ebene um (x, y), für platte. */
export const rund = (r, x = 0, y = 0, sy = 1, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r * sy]);

/** Blatt von (0, 0) nach oben, l lang und w breit, leicht gewölbt. */
export function blatt(b, l, w, farbe, o) {
  const g = new THREE.SphereGeometry(1, 10, 8);
  return b.form(verforme(g, (v) => v.set(v.x * w * 0.5 * (1 - 0.35 * v.y), (v.y + 1) * l * 0.5, v.z * w * 0.09 - (v.y + 1) ** 2 * l * 0.06 + Math.abs(v.x) * w * 0.12)), farbe, o);
}

/** Papiertüte: Fuß bei y = 0, w breit, h hoch, d tief, oben offen und gezackt, innen dunkler. */
export function papiertuete(b, w, h, d, farbe, { zacken = 7 } = {}) {
  const wand = (breit, n) => {
    const p = [[-breit / 2, 0], [breit / 2, 0]];
    for (let i = 0; i <= n * 2; i++) p.push([breit / 2 - (breit * i) / (n * 2), h + (i % 2 ? h * 0.05 : 0)]);
    return p;
  };
  const innen = (vorn) => (x, y, z) => (z * vorn > 0.0002 ? farbe : ton(farbe, 0.62));
  for (const s of [-1, 1]) {
    b.platte(wand(w, zacken), 0.003, innen(s), { at: [0, 0, s * (d / 2 - 0.0015)], fase: 0 });
    b.platte(wand(d, Math.max(3, Math.round((zacken * d) / w))), 0.003, innen(1), { at: [s * (w / 2 - 0.0015), 0, 0], rot: [0, (s * Math.PI) / 2, 0], fase: 0 });
    // der Knick in der Seite
    b.kasten(0.0016, h * 0.96, 0.002, ton(farbe, 0.8), { at: [s * w / 2, h * 0.49, 0], rund: 0.0005 });
  }
  return b.kasten(w, 0.004, d, ton(farbe, 0.8), { at: [0, 0.002, 0], rund: 0.001 });
}

/** Ein Fragezeichen, h hoch, sein Punkt steht bei y = 0. */
export function fragezeichen(b, h, farbe, o) {
  const g = new Bau();
  const r = h * 0.075;
  g.schnur([[-0.24, 0.74], [-0.16, 0.92], [0.04, 0.985], [0.23, 0.87], [0.23, 0.68], [0.08, 0.53], [0, 0.42], [0, 0.29]].map(([x, y]) => [x * h, y * h]), r, farbe, { stuecke: 26 });
  for (const [x, y] of [[-0.24, 0.74], [0, 0.29]]) g.kugel(r, farbe, { at: [x * h, y * h, 0], fein: 8 });
  return b.dazu(g.kugel(r * 1.35, farbe, { at: [0, r * 1.35, 0], fein: 10 }), o);
}
