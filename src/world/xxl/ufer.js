// Das Ufer der Flüsse und Seen neben und unter der Straße (bridges.js, riverbands.js): am Wasser ein Streifen Kies mit
// ungleichmäßigem Rand (uferMaterial), daran in Flecken Schilf und dazwischen Steine (Bewuchs). Vorher stieß die Wiese wie
// ausgeschnitten ans Wasser.
//
// Schilf und Steine sind Instanzen im Material des Straßengrases (world/gras.js: matt, im Wind, von beiden Seiten zu sehen,
// zur Ferne hin kleiner, bis nichts mehr steht), also ohne eigenes Programm. Je Fluss ein Netz für beide Arten zusammen
// zu teilen lohnt nicht: Es sind zwei Zeichenaufrufe. Gezeichnet werden nur die Reihen längs des Flusses, die eine Kamera
// sieht, und in der Ferne in einfacherer Form (rowcull.js). Schatten werfen sie nicht.
import * as THREE from 'three';
import { mulberry32, hashString, ohneWurf } from '../../util.js';
import { Halme, EIGEN, FEST, grasMaterial } from '../gras.js';
import { windGeo } from '../wind.js';
import { formen } from '../kit/shapes.js';
import { RowCull, cullByRows } from '../rowcull.js';

/** So weit zu sehen (Meter vom Auge): Ab NAH schrumpft es, ab FERN steht nichts mehr. */
export const NAH = 190;
export const FERN = 240;
/** Schwellen je Durchgang [einfache Form ab, nichts mehr ab], wie im Gras (gras.js FORMEN). */
export const FORMEN = { bild: [55, FERN + 10], schatten: [0, 0], spiegel: [0, 90], seite: [0, 0], weit: [0, 0] };
/** Länge einer Reihe längs des Flusses. */
const REIHE = 20;

// --- Kies am Wasser -----------------------------------------------------------------------------------------------------------
const NAHE = 8;
/**
 * Wie nah am Wasser jede Ecke liegt: abstand = Meter von der Wasserlinie weg (unter Wasser negativ), je Ecke. Ohne Angabe
 * (abstand null) ist die ganze Fläche Wiese.
 */
export function mitUferrand(geo, abstand = null) {
  const n = geo.attributes.position.count;
  if (abstand && abstand.length !== n) throw new Error(`ufer.js: ${abstand.length} Abstände für ${n} Ecken`);
  geo.setAttribute('aRand', new THREE.Float32BufferAttribute(abstand ? abstand.map((d) => NAHE - d) : new Float32Array(n), 1));
  return geo;
}
/** Der Kies im Shader (tools/fluss-test.mjs rechnet ihn nach): d = Meter bis zum Wasser, grob und korn = Struktur (um 0), w = Größe eines Bildpunkts. */
export const KIES_GLSL = /* glsl */ `
// So breit ist der Streifen hier (stellenweise fehlt er, dort reicht das Gras bis ans Wasser)
float ufBreite( float grob, float korn ) {
  return 1.7 + 9.0 * grob + 0.7 * korn;
}
vec3 ufKies( vec3 gras, float d, float grob, float korn, float w ) {
  float b = ufBreite( grob, korn );
  // das Gras hängt über: Darunter liegt ein schmaler Schatten
  gras *= 1.0 - 0.4 * smoothstep( b - 0.1 - w, b + 0.1 + w, d ) * ( 1.0 - smoothstep( b + 0.2, b + 1.3 + w, d ) );
  // am Wasser ist er nass, also dunkler
  vec3 kies = vec3( 0.56, 0.45, 0.285 ) * ( ( 1.0 + 1.15 * korn ) * mix( 0.5, 1.0, smoothstep( 0.05 - w, 0.6 + w, d - 2.0 * grob ) ) );
  return mix( kies, gras, smoothstep( b - 0.15 - w, b + 0.15 + w, d ) );
}
`;
export function uferMaterial(mat) {
  const vorher = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, renderer) => {
    vorher.call(mat, sh, renderer);
    sh.vertexShader = 'attribute float aRand;\nvarying float vRand;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRand = aRand;');
    sh.fragmentShader = 'varying float vRand;\n' + sh.fragmentShader.replace('void main() {', KIES_GLSL + 'void main() {')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
{
  float ufD = ${NAHE.toFixed(1)} - vRand;
  float ufKorn = texture2D( uCloudTex, vMapUv * 0.9 ).g - 0.507;
  float ufGrob = texture2D( uCloudTex, vMapUv * 0.16, 3.0 ).g - 0.507;
  diffuseColor.rgb = ufKies( diffuseColor.rgb, ufD, ufGrob, ufKorn, 0.5 * fwidth( ufD ) );
}`);
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|ufer';
  return mat;
}

// --- Schilf und Steine --------------------------------------------------------------------------------------------------------
const UNTEN = [0.34, 0.4, 0.34];
const MITTE = [0.92, 0.98, 0.82];
const OBEN = [1.3, 1.24, 0.92];
const KOLBEN = [[0.1, 0.045, 0.018], [0.24, 0.115, 0.05]];

/** Büschel Schilf: elf Halme, die sich nach außen legen, und drei Rohrkolben; weiter weg sechs breitere und zwei Kolben. */
export function schilfGeo() {
  const nah = new Halme();
  const weit = new Halme();
  const rnd = mulberry32(161);
  const hell = (c, k) => c.map((v) => v * k);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + rnd() * 0.5;
    const r = 0.07 + 0.42 * Math.sqrt(i / 10);
    const h = 1.9 + rnd() * 0.9 - 0.4 * r;
    const b = 0.08 + rnd() * 0.03;
    const neig = 0.08 + rnd() * 0.22 + 0.16 * r;
    const k = 0.84 + rnd() * 0.3;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    nah.halm(x, z, a, h, b, neig, UNTEN, hell(MITTE, k), hell(OBEN, k), EIGEN);
    if (i % 2 === 0) weit.spitz(x, z, a, h, b * 3.1, neig + 0.1, UNTEN, hell(OBEN, k), EIGEN);
  }
  const kolben = (H, x, z, h, dick, lang) => {
    // Stängel und Kolben (ein schlankes Achtflach)
    H.spitz(x, z, 0.7, h, dick * 0.45, 0.02, UNTEN, MITTE, EIGEN);
    const oben = H.ecke([x, h, z], KOLBEN[1], FEST);
    const unten = H.ecke([x, h - lang, z], KOLBEN[0], FEST);
    const ring = [0, 1, 2, 3].map((q) => H.ecke([x + Math.sin(q * Math.PI / 2) * dick, h - lang * 0.5, z + Math.cos(q * Math.PI / 2) * dick], KOLBEN[q & 1], FEST));
    for (let q = 0; q < 4; q++) H.i.push(oben, ring[q], ring[(q + 1) % 4], unten, ring[(q + 1) % 4], ring[q]);
  };
  for (const [x, z, h] of [[0.13, 0.1, 2.6], [-0.22, -0.08, 2.25], [0.05, -0.28, 2.8]]) kolben(nah, x, z, h, 0.06, 0.36);
  for (const [x, z, h] of [[0.13, 0.1, 2.6], [-0.22, -0.08, 2.3]]) {
    const o = weit.ecke([x, h, z], KOLBEN[1], FEST);
    const l = weit.ecke([x - 0.08, h - 0.3, z], KOLBEN[0], FEST);
    const r = weit.ecke([x + 0.08, h - 0.3, z], KOLBEN[0], FEST);
    const v = weit.ecke([x, h - 0.3, z - 0.08], KOLBEN[0], FEST);
    const w = weit.ecke([x, h - 0.3, z + 0.08], KOLBEN[0], FEST);
    weit.i.push(o, l, r, o, v, w);
  }
  return windGeo(formen(nah.geo(), weit.geo(), null));
}

/** Ein rund gewaschener Stein, unten dunkler; weiter weg mit weniger Ecken. */
export function steinGeo() {
  const bau = (detail) => {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const v = new THREE.Vector3();
    const [a, b, d] = [1.12, 0.64, 0.9];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      // leicht verbeult, die Normalen weich wie bei einem glatten Ellipsoid
      const f = 1 + 0.07 * Math.sin(3.1 * v.x + 1.7) * Math.cos(2.3 * v.z) + 0.06 * Math.sin(4.3 * v.y + 2.1 * v.z);
      p.setXYZ(i, v.x * f * a, v.y * f * b, v.z * f * d);
      v.set(v.x / a, v.y / b, v.z / d).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    // (beide Formen gleich hoch: Der grobe Körper hat oben keine Ecke)
    g.computeBoundingBox();
    g.scale(1, b / g.boundingBox.max.y, 1);
    g.deleteAttribute('uv');
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(0.72 + 0.32 * Math.min(Math.max(p.getY(i) + 0.4, 0), 1), i * 3, i * 3 + 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('aFest', new THREE.BufferAttribute(new Float32Array(p.count).fill(EIGEN), 1));
    g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    return g;
  };
  const geo = windGeo(formen(bau(1), bau(0), null));
  geo.attributes.cwWind.array.fill(0);
  return geo;
}

// Form, Material und Hülle beider Arten, geteilt von allen Flüssen
let teile = null;
export function uferTeile() {
  if (!teile) {
    teile = ohneWurf(() => {
      const mat = grasMaterial([NAH, FERN], 0);
      return [schilfGeo(), steinGeo()].map((geo) => ({ geo, mat, ball: geo.boundingSphere }));
    });
  }
  return teile;
}

const SCHILF = [0x7e9a36, 0x8fa643, 0x6d8c33, 0x9aa84a, 0xb3a457];
const STEIN = [0xb9ad98, 0xa79c8a, 0xc6b9a0, 0x9c958a];
const _c = new THREE.Color();
const linear = new Map([...SCHILF, ...STEIN].map((h) => [h, _c.setHex(h).toArray()]));

/** Wie dicht das Schilf an der Stelle u (Meter längs) eines Ufers steht (w: dessen eigene Phase): über 0 wächst es, darunter liegen Steine. */
const dicht = (u, w) => Math.sin(u * 0.052 + w) + 0.8 * Math.sin(u * 0.0191 + 2.3 * w) - 0.1;

/**
 * Was an einem Ufer wächst und liegt, von u0 bis u1 (Meter längs des Flusses): setze(stein, u, e, Größe, Höhe, Drehung,
 * Farbe), e = Meter von der Wasserlinie aufs Land (im Wasser negativ).
 */
export function uferPlan(key, u0, u1, setze) {
  const rnd = mulberry32(hashString('ufer' + key));
  const w = rnd() * 6.3;
  for (let u = u0 + rnd(); u < u1;) {
    const d = dicht(u, w);
    if (d > 0) {
      // ein Horst: vorn im flachen Wasser, dahinter am Rand
      const n = d > 0.6 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const k = (0.75 + rnd() * 0.45) * (0.72 + 0.28 * Math.min(d * 2, 1));
        setze(false, u + rnd() * 0.6, -0.75 + i * 0.7 + rnd() * 0.6, k, k * (0.85 + rnd() * 0.35), rnd() * 6.3, SCHILF[Math.floor(rnd() * SCHILF.length)]);
      }
      u += 0.75 + rnd() * 0.8;
    } else {
      const k = 0.18 + rnd() * rnd() * 0.75;
      setze(true, u, -0.5 + rnd() * 2.4, k, k * (0.75 + rnd() * 0.4), rnd() * 6.3, STEIN[Math.floor(rnd() * STEIN.length)]);
      u += 0.6 + rnd() * rnd() * 9;
    }
  }
}

/** Schilf und Steine eines Flusses, geordnet nach ihrer Lage längs des Flusses. */
export class Bewuchs {
  constructor() {
    this.liste = [[], []]; // je Art: { u, m (16 Zahlen Lage), c (Farbe), x, y, z, r (Hülle) }
    this.netze = [null, null];
    this.cull = null;
    this.von = this.bis = NaN;
  }

  /** Eine Pflanze (stein false) oder ein Stein, der Fuß bei x, y, z im Raum des Flusses; u: Meter längs des Flusses. */
  setze(stein, u, x, y, z, k, hoch, rot, farbe) {
    const t = stein ? 1 : 0;
    const c = Math.cos(rot) * k;
    const d = Math.sin(rot) * k;
    const { ball } = uferTeile()[t];
    const q = ball.center;
    this.liste[t].push({
      u, m: [c, 0, -d, 0, 0, hoch, 0, 0, d, 0, c, 0, x, y, z, 1], c: linear.get(farbe),
      x: x + q.x * c + q.z * d, y: y + q.y * hoch, z: z - q.x * d + q.z * c, r: ball.radius * Math.max(k, hoch) + 0.2,
    });
  }

  /** Netze anlegen und in die Gruppe des Flusses hängen. */
  baue(group) {
    for (const l of this.liste) l.sort((a, b) => a.u - b.u);
    this.cull = new RowCull(FORMEN);
    this.netze = this.liste.map((l, t) => {
      if (!l.length) return null;
      const { geo, mat } = uferTeile()[t];
      const m = ohneWurf(() => cullByRows(new THREE.InstancedMesh(geo, mat, l.length), this.cull));
      m.name = t ? 'Ufersteine' : 'Schilf';
      m.frustumCulled = false;
      m.receiveShadow = true;
      group.add(m);
      return m;
    });
  }

  /** Nur zeigen, was von bis bis (Meter längs des Flusses) am Wasser steht: Dahinter endet es vor einer fremden Straße. */
  lege(von, bis) {
    if (this.von === von && this.bis === bis) return;
    this.von = von;
    this.bis = bis;
    const alle = this.liste.map((l) => l.filter((p) => p.u >= von && p.u <= bis));
    const u0 = Math.min(...alle.map((l) => (l.length ? l[0].u : Infinity)));
    const u1 = Math.max(...alle.map((l) => (l.length ? l[l.length - 1].u : -Infinity)));
    const n = u1 >= u0 ? Math.floor((u1 - u0) / REIHE) + 1 : 0;
    this.cull.reset(n);
    alle.forEach((l, t) => {
      const m = this.netze[t];
      if (!m) return;
      const start = new Uint32Array(n + 1);
      let reihe = -1;
      l.forEach((p, i) => {
        const r = Math.floor((p.u - u0) / REIHE);
        while (reihe < r) start[++reihe] = i;
        m.instanceMatrix.array.set(p.m, i * 16);
        m.instanceColor.array.set(p.c, i * 3);
        this.cull.add(r, p.x, p.y, p.z, p.r);
      });
      while (reihe < n) start[++reihe] = l.length;
      m.userData.rowStart = start;
      m.count = m.userData.rowTotal = l.length;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
    });
  }
}
