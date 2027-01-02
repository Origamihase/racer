// Grasbüschel und Wiesenblumen neben den Straßen (22.12.2026). Vorher lag die Wiese als glatte Fläche bis an den Asphalt,
// aus der Nähe unscharf und an ihrer Kante wie ausgeschnitten; Bäume und Leitpfosten steckten in ihr wie in einem Brett.
//
// Hier stehen die Form des Grases, das Material und die Regel, wo sie wachsen, die Formen der Blumen in kit/wiesenblumen.js.
// Geplant und gelegt werden sie nur rund um den Wagen (xxl/saum.js). Damit sie aus der Wiese wachsen und nicht darauf
// liegen, nimmt jeder Halm die Farbe des Bodens an seinem Fuß (dieselbe Kachel an derselben Stelle, xxl/ground.js) und wird
// zur Spitze heller; beleuchtet ist er wie der Boden (Normale nach oben). Schatten wirft er nicht. In der Ferne schrumpfen
// die Büschel, bis sie zwischen NAH und FERN verschwinden: Dort sind sie nur noch ein paar Bildpunkte hoch und flimmerten sonst.
import * as THREE from 'three';
import { W } from '../curve.js';
import { addWind, windGeo } from './wind.js';
import { grasBoden } from './xxl/ground.js';
import { formen } from './kit/shapes.js';
import { mulberry32 } from '../util.js';

export const NAH = 48;
export const FERN = 82;

/** Halme und Blüten sammeln: Lage, Farbe (Faktor auf den Boden bzw. feste Farbe) und wie sie gemeint ist (aFest). */
export class Halme {
  constructor() {
    this.p = [];
    this.c = [];
    this.f = [];
    this.i = [];
  }
  ecke(p, c, fest) {
    this.p.push(...p);
    this.c.push(...c);
    this.f.push(fest);
    return this.f.length - 1;
  }
  dreieck(a, b, c, ca, cb, cc, fest) {
    this.i.push(this.ecke(a, ca, fest), this.ecke(b, cb, fest), this.ecke(c, cc, fest));
  }
  /** Halm vom Fuß (x, z) in Richtung a: Höhe h, Breite b, Neigung (Meter zur Seite je Meter Höhe). */
  halm(x, z, a, h, b, neig, unten, mitte, oben, fest) {
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    const f = (t, k) => [x + dx * neig * h * t * t + dz * b * 0.5 * k, h * t * (1 - 0.12 * neig * t), z + dz * neig * h * t * t - dx * b * 0.5 * k];
    const A = this.ecke(f(0, -0.8), unten, fest);
    const B = this.ecke(f(0, 0.8), unten, fest);
    const C = this.ecke(f(0.55, 1), mitte, fest);
    const D = this.ecke(f(0.55, -1), mitte, fest);
    const E = this.ecke(f(1, 0), oben, fest);
    this.i.push(A, B, C, A, C, D, D, C, E);
  }
  /** Kurzer Halm: ein Dreieck. */
  spitz(x, z, a, h, b, neig, unten, oben, fest) {
    const dx = Math.sin(a);
    const dz = Math.cos(a);
    this.dreieck([x - dz * b * 0.5, 0, z + dx * b * 0.5], [x + dz * b * 0.5, 0, z - dx * b * 0.5], [x + dx * neig * h, h, z + dz * neig * h], unten, unten, oben, fest);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    const n = this.f.length;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    const up = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) up[i * 3 + 1] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(up, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aFest', new THREE.Float32BufferAttribute(this.f, 1));
    g.setIndex(this.i);
    return g;
  }
}
export const UNTEN = [0.5, 0.56, 0.5];
export const MITTE = [0.98, 1.02, 0.84];
export const OBEN = [1.4, 1.34, 0.96];
// Wie ein Dreieck seine Farbe bekommt (aFest)
const BODEN = 0; // Farbe des Bodens, dazu der Ton der Instanz
export const EIGEN = 1; // Farbe der Instanz (Blütenblätter)
export const FEST = 2; // nur die eigene (Mitte der Blüte)
export const HALM = 3; // Farbe des Bodens ohne den Ton der Instanz (Halme zwischen Blumen)

/**
 * Zwei Formen je Pflanze (rowcull.js): nah alle Halme, weiter weg nur ein paar breitere an derselben Stelle. Schwellen je
 * Durchgang wie dort [zweite Form ab, nichts mehr ab]: im Hauptbild bis FERN (und etwas darüber), der Rückspiegel zeigt nur
 * die zweite, das Seitenfenster der Facecam (125 Zeilen hoch) keine. Einen Schatten werfen sie nicht.
 */
export const FORMEN = { bild: [22, FERN + 8], schatten: [0, 0], spiegel: [0, 48], seite: [0, 0], weit: [0, 0] };

/** Büschel: fünf hohe Halme in der Mitte, rundum acht kürzere, die sich nach außen legen; weiter weg nur die hohen. */
export function grasGeo() {
  const nah = new Halme();
  const weit = new Halme();
  const rnd = mulberry32(77);
  const hell = (c, k) => c.map((v) => v * k);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + rnd() * 0.5;
    const r = 0.015 + rnd() * 0.04;
    const h = 0.36 + rnd() * 0.15;
    const b = 0.044 + rnd() * 0.012;
    const neig = 0.18 + rnd() * 0.3;
    const k = 0.88 + rnd() * 0.24;
    nah.halm(Math.sin(a) * r, Math.cos(a) * r, a, h, b, neig, UNTEN, hell(MITTE, k), hell(OBEN, k), BODEN);
    weit.spitz(Math.sin(a) * r, Math.cos(a) * r, a, h * 0.94, b * 2.6, neig + 0.12, UNTEN, hell(OBEN, k), BODEN);
  }
  for (let i = 0; i < 8; i++) {
    const a = 0.3 + (i / 8) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
    const r = 0.05 + rnd() * 0.07;
    nah.spitz(Math.sin(a) * r, Math.cos(a) * r, a, 0.18 + rnd() * 0.13, 0.05 + rnd() * 0.016, 0.4 + rnd() * 0.4, UNTEN, hell(OBEN, 0.88 + rnd() * 0.24), BODEN);
  }
  return windGeo(formen(nah.geo(), weit.geo(), null));
}

/**
 * Material für beide: matt wie die Wiese, von beiden Seiten sichtbar, im Wind. weg: von wo bis wo (Meter vom Auge) es auf
 * nichts schrumpft. streu: wie viel der Sonne ein Büschel als Streulicht bekommt. Am Ufer teilen sich Schilf
 * und Steine das Programm mit dem Saum, behalten aber ihre bisherige Beleuchtung.
 */
export function grasMaterial(weg = [NAH, FERN], streu = 0.25) {
  const m = addWind(W.lambert({ vertexColors: true, side: THREE.DoubleSide }), 'curved-world-wind|gras');
  grasBoden(m);
  const vor = m.onBeforeCompile;
  m.onBeforeCompile = (sh, renderer) => {
    vor(sh, renderer);
    sh.uniforms.uGrasStreu = { value: streu };
    sh.uniforms.uGrasWeg = { value: new THREE.Vector2(...weg) };
    sh.vertexShader = 'uniform vec2 uGrasWeg;\nattribute float aFest;\nvarying float vFest;\n' + sh.vertexShader
      // zur Ferne hin kleiner, bis nichts mehr steht
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
  float grasWeg = distance( ( modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xz, cameraPosition.xz );
  transformed *= 1.0 - smoothstep( uGrasWeg.x, uGrasWeg.y, grasWeg );`)
      // Halme: Faktor auf die Farbe des Bodens (vGras, ground.js), Blüten: Farbe der Instanz, ihre Mitte: eigene
      .replace('#include <color_vertex>', /* glsl */ `vColor = vec4( aFest < 1.5 ? color * instanceColor.rgb : color, 1.0 );
vFest = aFest;`);
    sh.fragmentShader = 'uniform float uGrasStreu;\nvarying float vFest;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n  if ( vFest < 0.5 || vFest > 2.5 ) diffuseColor.rgb *= vGras;\n#ifdef CW_SUN\n  diffuseColor.rgb = mix(diffuseColor.rgb, cwWeiss * (.86 + .28 * vGras.g), cwSchneeflecken());\n#endif\n')
      // Am Schattenrand wechseln sich dünne Halme und der Boden dahinter im selben Bildpunkt ab. Sobald die
      // Halme schmal werden, streut ein Viertel des Sonnenlichts am Büschel. Dafür zählt die Mitte zwischen
      // Sonne und Schatten. Das Licht unter Wolken (cwSunK), Laternen und Scheinwerfer bleiben erhalten.
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0 && defined( CW_SUN )
  float grasStreu = uGrasStreu * smoothstep( 3.0, 12.0, vViewPosition.z );
  vec3 grasLicht = diffuseColor.rgb * directionalLights[0].color * cwSunK
    * max( 0.0, dot( normal, directionalLights[0].direction ) ) * RECIPROCAL_PI * 0.5;
  reflectedLight.directDiffuse = mix( reflectedLight.directDiffuse, grasLicht, grasStreu );
#endif`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize( vNormal ); // (auch von hinten: beleuchtet wie der Boden)');
  };
  return m;
}

const GRUEN = [0xffffff, 0xf2ffe6, 0xe4f2d8, 0xfff6da, 0xd6ecd0];

/** Eine Pflanze an setze weiterreichen: Größe k, Höhe und Drehung etwas verschieden, art null: Gras. */
function eine(rnd, setze, x, s, k, art = null) {
  const breit = art ? k * art.gross : k;
  const hoch = breit * (0.85 + rnd() * 0.35);
  const rot = rnd() * 6.3;
  const farben = art ? art.farben : GRUEN;
  setze(art && art.form, x, s, breit, hoch, rot, farben[Math.floor(rnd() * farben.length)]);
}

/**
 * Wo Büschel und Blumen stehen, auf einer Seite (−1 links, +1 rechts) von s0 bis s1: kleine dicht an der Kante des
 * Asphalts, Horste am äußeren Rand des gemähten Streifens und lockerer in der Wiese dahinter. In Flecken, nicht als
 * Teppich: Wo die langsame Welle hoch steht, wächst mehr, und in manchen blüht es, je Fleck eine Art.
 * asphalt(s, side), rand(s, side): Kante der Fahrbahn und äußerer Rand des gemähten Streifens. flor: was in der Gegend
 * blüht (xxl/wiesenflor.js). setze(form, x, s, Breite, Höhe, Drehung, Farbe) prüft, ob der Platz frei ist, und stellt die
 * Pflanze hin, form: die der Blume oder null.
 */
export function grasRand(rnd, s0, s1, side, asphalt, rand, flor, setze) {
  const w0 = side * 1.7;
  // an der Kante des Asphalts
  for (let s = s0 + rnd() * 0.4; s < s1; s += 0.22 + rnd() * 0.5) eine(rnd, setze, asphalt(s, side) + side * (0.08 + rnd() * rnd() * 0.9), s, 0.3 + rnd() * 0.3);
  // Horste
  for (let s = s0 + rnd() * 0.3; s < s1; s += 0.22 + rnd() * 0.36) {
    const fleck = 0.5 + 0.5 * Math.sin(s * 0.19 + w0) * Math.sin(s * 0.071 + 2.1 * w0);
    if (rnd() > 0.4 + 0.75 * fleck) continue;
    const q = rnd();
    const x = rand(s, side) + side * (q < 0.42 ? -1.9 + rnd() * 2.4 : q < 0.76 ? 0.5 + rnd() * 3.5 : 4 + rnd() * 12);
    const k = 0.75 + rnd() * 0.6;
    const { arten, ab } = flor;
    const art = Math.sin(s * 0.043 + 5 * w0) * Math.sin(s * 0.13 + w0) > ab ? arten[(Math.floor(s / 37) + (side > 0 ? arten.length >> 1 : 0)) % arten.length] : null;
    const n = 1 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const w = rnd() * 6.3;
      const r = i === 0 ? 0 : (0.2 + rnd() * 0.3) * k;
      const s2 = Math.min(s1, Math.max(s0, s + Math.cos(w) * r));
      eine(rnd, setze, x + Math.sin(w) * r, s2, i === 0 ? k : k * (0.5 + rnd() * 0.35), art && rnd() < 0.5 && !art.ruht ? art : null);
    }
  }
}

/** Kleine Büschel am Fuß der Mittelplanke (Mitte x, bis zum Asphalt breit Meter), wo kein Mäher hinkommt. */
export function grasMitte(rnd, s0, s1, x, breit, setze) {
  for (const side of [-1, 1]) {
    for (let s = s0 + rnd(); s < s1; s += 0.5 + rnd() * 1.1) eine(rnd, setze, x + side * breit * (0.35 + rnd() * 0.45), s, 0.34 + rnd() * 0.26);
  }
}

/** Gras um den Fuß eines Baums oder Buschs bei (x, s), r Meter von seiner Mitte: So steht er in der Wiese statt auf ihr. */
export function grasFuss(rnd, x, s, r, setze) {
  const n = 4 + Math.floor(rnd() * 4);
  const w0 = rnd() * 6.3;
  for (let i = 0; i < n; i++) {
    const w = w0 + ((i + rnd() * 0.6) / n) * Math.PI * 2;
    const q = r + rnd() * 0.3;
    eine(rnd, setze, x + Math.sin(w) * q, s + Math.cos(w) * q, 0.55 + rnd() * 0.5);
  }
}
