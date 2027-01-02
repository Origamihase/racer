// Die Autobahn: zwei Richtungsfahrbahnen mit je vier Fahrstreifen und Standstreifen,
// Mittelleitplanke, Schutzplanken, Leitpfosten und die leuchtende „freigeschaltete“ linke Spur.
// Alles liegt im Kamera-Raum (Spieler bei z = 0) und wird per Textur-Offset bzw. Modulo verschoben.
import * as THREE from 'three';
import { W, CURVE_GLSL, curveUniforms, sunUniforms } from '../curve.js';
import { ROAD, roadTexture, grassTexture, guardrailTexture } from '../textures.js';
import { nurImBlick } from './blickfeld.js';

export const MEDIAN_X = -9.0; // Mitte der Mittelleitplanke
export const ONCOMING = (x) => 2 * MEDIAN_X - x; // spiegelt eine x-Position auf die Gegenfahrbahn
export const VIEW_BEHIND = 140;
export const VIEW_AHEAD = 1700;
// Helligkeit allen Grases (Bankett, Dämme an den Brücken): wird bei Regen dunkler, siehe setWet
export const GRASS_TINT = new THREE.Color(1, 1, 1);
// Asphalt trocken und bei Nässe w (0 … 1: dunkler und spiegelnder): für die Autobahn und für die Straßen der XXL-Welt
// (roadkit.js), damit der Belag an Ausfahrt und Auffahrt ohne Kante weiterläuft
export const ASPHALT = { roughness: 0.9, metalness: 0, envMapIntensity: 0.3 };
/** So nass macht ein Schauer der Stärke w die Straße, wenn der Anteil flocken davon Schnee ist: Bei Frost ist sie nur feucht. */
export const nassBei = (w, flocken) => w * (1 - 0.55 * flocken);
export function wetAsphalt(m, w) {
  m.roughness = ASPHALT.roughness - w * 0.64;
  m.color.setScalar(1 - w * 0.42);
  m.envMapIntensity = ASPHALT.envMapIntensity + w * 1.2;
}
/**
 * Korn des Asphalts aus der Nähe: zwei Lagen der Struktur der Oberflächen (curve.js uCloudTex, grüner Kanal), nu × nv
 * mal je Kachel der eigenen Textur (ganze Zahlen, sonst gäbe es an ihrem Rand eine Naht), rund 1,4 m groß, und der
 * Splitt viermal so fein und gedreht. Die Kachel des Asphalts selbst hat nur 27 Punkte je Meter: Vor dem Wagen lagen
 * darin weiche Flecken. In der Ferne mitteln die Mip-Stufen das Korn weg. Auf der Markierung (hell) bleibt ein Drittel.
 */
export function asphaltKorn(m, nu, nv = nu) {
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey;
  // eigener Schlüssel: Sonst teilte sich der Asphalt sein Programm mit jeder anderen glatten Fläche mit Bild (W.std)
  m.customProgramCacheKey = () => `${key.call(m)}|korn${nu}x${nv}`;
  m.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
  vec2 kornUv = vMapUv * vec2( ${nu.toFixed(1)}, ${nv.toFixed(1)} );
  float korn = 0.7 * texture2D( uCloudTex, kornUv ).g + 1.5 * texture2D( uCloudTex, kornUv.yx * 4.0 + 0.3 ).g - 1.1;
  diffuseColor.rgb *= 1.0 + korn * mix( 0.42, 0.14, smoothstep( 0.25, 0.5, diffuseColor.g ) );`);
  };
  return m;
}
/**
 * Pfützen (22.12.2026; vorher wurde der Asphalt im Regen nur überall gleich dunkler und glatter): Das Wasser steht in
 * flachen Mulden, längs der Fahrt gestreckt. Dort ist die Fahrbahn dunkel und spiegelt den Himmel, Tropfen ziehen Ringe.
 * Die Mulden liegen fest auf der Straße: quer nach der eigenen Lage der Fahrbahn, längs nach Metern der Fahrt (uNassS,
 * wiederholt sich nach WEG Metern). Zwei Lagen der Wolkenkachel (curve.js uCloudTex) verschieden groß übereinander, der
 * Rand ausgefranst mit der Struktur der Oberflächen. uNass: Nässe 0 … 1, trocken kostet das nichts.
 */
const PFUETZE = { a: [12, 36], b: [17, 50], rand: [6.2, 9], fransen: 0.1, ab: 0.475, bis: 0.62, dunkel: 0.55, rau: 0.05 };
const NASS_WEG = 900;
/** So viele Laternen spiegeln sich höchstens gleichzeitig in der nassen Fahrbahn (die nächsten). */
export const LATERNEN_MAX = 16;
export const nassUniforms = {
  uNass: sunUniforms.uNass, uNassS: { value: 0 }, uNassT: { value: 0 },
  uLaternenN: { value: 0 }, uLaternen: { value: Array.from({ length: LATERNEN_MAX }, () => new THREE.Vector4()) }, uLaternenFarbe: { value: new THREE.Color(1, 1, 1) },
};
const kehrwert = ([x, s]) => `vec2( ${(1 / x).toFixed(9)}, ${(1 / s).toFixed(9)} )`; // (genau: sonst springt der Rand der Pfützen alle WEG Meter)
export const PFUETZEN_GLSL = /* glsl */ `
uniform float uNass;
uniform float uNassT;
// Wie tief das Wasser an der Stelle p (quer, längs in Metern) steht: 0 nur feucht … 1 Pfütze
float cwPfuetze( vec2 p ) {
  float m = 0.5 * ( texture2D( uCloudTex, p * ${kehrwert(PFUETZE.a)}, -1.0 ).r + texture2D( uCloudTex, p * ${kehrwert(PFUETZE.b)} + 0.37, -1.0 ).r )
    + ${PFUETZE.fransen.toFixed(2)} * ( texture2D( uCloudTex, p * ${kehrwert(PFUETZE.rand)} ).g - 0.5 );
  return smoothstep( ${PFUETZE.ab.toFixed(2)}, ${PFUETZE.bis.toFixed(2)}, m - 0.4 * ( 1.0 - uNass ) );
}
// Neigung des Wassers durch die Ringe der Tropfen: je Feld von 60 cm einer nach dem anderen
vec2 cwRinge( vec2 p ) {
  p *= 1.7;
  vec2 g = floor( p );
  float n = fract( sin( dot( mod( g, 61.0 ), vec2( 12.9898, 78.233 ) ) ) * 4375.85453 );
  float a = uNassT * 1.7 + n * 7.0;
  float i = floor( a );
  a -= i;
  vec2 q = p - g - 0.5 - 0.5 * ( fract( n * vec2( 17.31, 31.73 ) + i * vec2( 0.371, 0.617 ) ) - 0.5 );
  float r = length( q );
  float w = r - 0.36 * a;
  return q / max( r, 1e-3 ) * ( sin( w * 60.0 ) * ( 1.0 - smoothstep( 0.0, 0.09, abs( w ) ) ) * ( 1.0 - a ) );
}`;
/**
 * Nachts ziehen die Laternen lange Streifen über die nasse Fahrbahn auf den Betrachter zu, in den Pfützen schmal und hell.
 * Jeder Punkt der Fahrbahn rechnet dafür den Glanz der Laternen in der Nähe selbst (uLaternen: gebogene Lage in der Welt
 * und Kraft, fx/spiegelung.js stellt sie je Bild): keine Lichtquelle, kein Durchgang, und nur nachts im Regen.
 * auge: vom Punkt zum Auge, n: Normale der Fahrbahn, a: wie rau (0,04 Wasser … 0,2 feuchter Asphalt).
 */
export const LATERNEN_GLSL = /* glsl */ `
uniform int uLaternenN;
uniform vec4 uLaternen[${LATERNEN_MAX}];
uniform vec3 uLaternenFarbe;
vec3 cwLaternenGlanz( vec3 auge, vec3 n, float a ) {
  vec3 v = normalize( auge );
  float a2 = a * a;
  float k = 0.0;
  for ( int i = 0; i < uLaternenN; i++ ) {
    vec3 l = uLaternen[ i ].xyz - cameraPosition + auge;
    float r2 = dot( l, l );
    vec3 h = l * inversesqrt( r2 ) + v;
    float nh = max( dot( n, h ), 0.0 );
    float q = 1.0 + ( a2 - 1.0 ) * nh * nh / dot( h, h );
    k += uLaternen[ i ].w * a2 / ( q * q * r2 );
  }
  // je flacher der Blick, desto mehr spiegelt das Wasser
  float nv = clamp( dot( n, v ), 0.03, 1.0 );
  float f = 1.0 - nv;
  float f2 = f * f;
  return uLaternenFarbe * min( 0.15 * k * ( 0.04 + 0.96 * f2 * f2 * f ) / ( nv + 0.5 * a ), 3.0 );
}`;
/** Der Asphalt bekommt Pfützen, sobald es regnet (nach asphaltKorn, vor trockenPatch: Unter großen Dächern ist es trocken). */
export function pfuetzen(m) {
  const base = m.onBeforeCompile;
  const key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${key.call(m)}|nass`;
  m.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    Object.assign(sh.uniforms, nassUniforms);
    sh.vertexShader = 'uniform float uNassS;\nvarying vec2 vNass;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vNass = vec2( position.x, uNassS - ( modelMatrix * vec4( position, 1.0 ) ).z );`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vNass;\n${PFUETZEN_GLSL}${LATERNEN_GLSL}`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
  float pfuetze = 0.0;
  if ( uNass > 0.0 ) {
    pfuetze = uNass * cwPfuetze( vNass );
    #ifdef CW_TROCKEN
      pfuetze *= 1.0 - trockenK;
    #endif
    diffuseColor.rgb *= mix( 1.0, ${PFUETZE.dunkel.toFixed(2)}, pfuetze );
    roughnessFactor = mix( roughnessFactor, ${PFUETZE.rau.toFixed(2)}, pfuetze );
  }`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
  if ( pfuetze > 0.02 ) {
    float nah = 1.0 - smoothstep( 14.0, 34.0, length( vViewPosition ) );
    if ( nah > 0.0 ) {
      vec2 ringe = cwRinge( vNass ) * ( 0.16 * nah * pfuetze );
      normal = normalize( normal + ( viewMatrix * vec4( ringe.x, 0.0, - ringe.y, 0.0 ) ).xyz );
    }
  }`)
      .replace('#include <lights_fragment_end>', /* glsl */ `#include <lights_fragment_end>
  if ( uLaternenN > 0 ) {
    // (vom Bild in die Welt: mit der Kamera zurückgedreht; das Korn bricht den Streifen auf dem rauen Belag)
    vec3 nW = normal * mat3( viewMatrix );
    nW.xz += korn * mix( 0.12, 0.02, pfuetze );
    float nass = uNass;
    #ifdef CW_TROCKEN
      nass *= 1.0 - trockenK;
    #endif
    reflectedLight.directSpecular += nass * cwLaternenGlanz( vViewPosition * mat3( viewMatrix ), normalize( nW ), mix( 0.16, 0.045, pfuetze ) );
  }`);
  };
  return m;
}
// Schutzplanke (Autobahn und XXL-Straßen, roadkit.js): lackiert (Materialklassen, curve.js KLASSE). Mit Metall 0,75
// spiegelte sie die Umgebung und lief je nach Blickwinkel dunkel an. Nässe w macht sie glatter; trocken gilt wieder
// die Rauheit der Klasse (setWet läuft jedes Bild und darf die Grenze der Klasse nicht überschreiben).
export const RAIL = { metalness: 0.3, roughness: 0.45 };
// Oberkante der Schutzplanke: Das Blech biegt sich nach hinten und hinab. Es beginnt genau auf der Kante der Vorderseite
// und fällt so weit, dass der Fahrer nicht darauf sieht (Auge 1,2 m hoch, 2,4 m daneben). Bis zum 2.1.2027 lag es 1 cm
// höher: Durch den Schlitz sah man das Gras, und darüber stand das sonnenhelle Blech, dünner als ein Bildpunkt, als
// Kette weißer Pünktchen (zu sehen auf einem Bildschirmfoto vom Laptop des Eigentümers).
export const RAIL_KANTE = { tief: 0.08, hinab: 0.025 };
export function wetRail(m, w) {
  m.roughness = RAIL.roughness - w * 0.2;
}

/** z-Reihen: vorne dicht, in der Ferne grober (die Krümmung braucht Stützpunkte). */
function makeRows(behind = VIEW_BEHIND, ahead = VIEW_AHEAD) {
  const rows = [];
  let z = behind;
  while (z > -ahead) {
    rows.push(z);
    z -= 2 + Math.abs(z) * 0.018;
  }
  rows.push(-ahead);
  return rows;
}
export const ROWS = makeRows();

/**
 * Streifen-Geometrie zwischen zwei Querschnittspunkten (a → b) entlang aller z-Reihen.
 * uvFn(x, y, z, side) → [u, v]
 */
export function stripGeometry(segments, rows = ROWS) {
  const pos = [];
  const uv = [];
  const idx = [];
  let base = 0;
  for (const seg of segments) {
    const { a, b, uv: uvFn } = seg;
    for (let i = 0; i < rows.length; i++) {
      const z = rows[i];
      pos.push(a[0], a[1], z, b[0], b[1], z);
      const ua = uvFn(a[0], a[1], z, 0);
      const ub = uvFn(b[0], b[1], z, 1);
      uv.push(ua[0], ua[1], ub[0], ub[1]);
    }
    for (let i = 0; i < rows.length - 1; i++) {
      const p = base + i * 2;
      // Reihen laufen von hinten (z > 0) nach vorne (z < 0)
      if (seg.flip) idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
      else idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
    base += rows.length * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Zonen der flachen Fahrbahn (XXL-Welt): w = Meter hinter der Gabelung bzw. vor dem Einfädelpunkt.
// road: Blockmarkierung statt der rechten Fahrstreifenbegrenzung auf dem Verzögerungs- bzw. Beschleunigungsstreifen
// (w −len…0), kein äußerer Rand in der Sperrfläche (w 0…gore) · verge: rechts nur bis zur Winkelhalbierenden des
// Keils (das Gebiet der Rampe) · rail: rechte Planke, Pfosten und Leitpfosten offen, bis Rampe und Autobahn Platz
// für eigene Planken haben (w 0…railGap). Alles: nur zwischen Anfang und Ende der Fahrbahn.
// Z: { railGap, gore, lane (Länge der Streifen), cap, kappa, wedgeSum (Asphaltränder von Autobahn + Rampe), sperre
// (Sperrfläche vor dem Ende der Autobahn, xxl/junction.js SPERRE) }
/** So viele Brücken der gezeichneten Autobahn spart das Bankett höchstens aus (gerade Zahl; Abstand ≥ 310 m). */
export const BR_SLOTS = 8;
/**
 * So viele Stücke, auf denen links an der Gegenfahrbahn eine Rampe einer Anschlussstelle anschließt (xxl/anschluss.js):
 * dort ist die äußere Planke offen und die Randlinie wird zur Blockmarkierung (gerade Zahl).
 */
export const GAP_SLOTS = 8;
const OPP_EDGE_X = ONCOMING(ROAD.right);
function zoneGlsl(Z) {
  return /* glsl */ `
uniform vec4 uXxlJ;
uniform vec2 uXxlClip;
uniform vec4 uXxlBr[${BR_SLOTS / 2}];
uniform vec4 uXxlG[${GAP_SLOTS / 2}];
varying float vXxlX;
varying float vXxlD;
float xxlW(float dj, float t) { return t > 0.5 ? vXxlD - dj : t < -0.5 ? dj - vXxlD : -1e6; }
float xxlGapU() {
  for (int i = 0; i < ${GAP_SLOTS / 2}; i++) {
    vec4 g = uXxlG[i];
    if (vXxlD > g.x && vXxlD < g.y) return vXxlD - g.x;
    if (vXxlD > g.z && vXxlD < g.w) return vXxlD - g.z;
  }
  return -1.0;
}
float xxlR(float u) { float v = max(u, 0.0); float q = min(v, ${Z.cap.toFixed(3)}); return q * (v - q * 0.5) * ${Z.kappa.toFixed(6)}; }
`;
}
// So viele Meter daneben holt die Fahrbahn ihren Asphalt (sonst 0): in den Lücken der Blockmarkierung, auf dem äußeren
// Rand neben der Sperrfläche einer Ausfahrt oder Einfädelung und auf den Leitlinien unter der Sperrfläche vor dem Ende
// der Autobahn.
// xxlSperre: rechter Rand dieser Sperrfläche, m Meter vor dem Ende der Fahrbahn (xxl/junction.js closeLine).
const nebenGlsl = (Z) => /* glsl */ `
float xxlSperre(float m) {
  return mix(${Z.sperre.x0.toFixed(2)}, ${Z.sperre.x1.toFixed(2)}, clamp((${(Z.sperre.ab + Z.sperre.lang).toFixed(1)} - m) / ${Z.sperre.lang.toFixed(1)}, 0.0, 1.0));
}
float xxlNeben(float w0, float w1) {
  float neben = 0.0;
  if (vXxlX > 7.42 && vXxlX < 7.88) {
    if ((w0 > -${Z.lane.toFixed(1)} && w0 < 0.0 && mod(-w0, 12.0) > 6.0) || (w1 > -${Z.lane.toFixed(1)} && w1 < 0.0 && mod(-w1, 12.0) > 6.0)) neben = 0.6;
  } else if (vXxlX > ${(OPP_EDGE_X + 0.08).toFixed(2)} && vXxlX < ${(OPP_EDGE_X + 0.42).toFixed(2)}) {
    float g = xxlGapU();
    if (g >= 0.0 && mod(g, 12.0) > 6.0) neben = 0.6;
  } else if (vXxlX > ${(ROAD.right - 0.85).toFixed(2)}) {
    float w = w0 >= 0.0 && w0 < ${Z.gore.toFixed(1)} ? w0 : w1;
    if (w >= 0.0 && w < ${Z.gore.toFixed(1)}) {
      // (der Staub am Rand der Textur bleibt nur, wo der Rand der Rampe noch daneben liegt: sonst zieht er als Strich
      // schräg über die Rampe)
      if (vXxlX < ${(ROAD.right - 0.7).toFixed(2)} + xxlR(w)) neben = 1.6;
      else if (vXxlX > 10.08 && vXxlX < 10.42) neben = 0.6;
    }
  } else if (vXxlX > -4.05 && vXxlX < xxlSperre(uXxlClip.y - vXxlD) - 0.15) {
    if (abs(vXxlX - ${ROAD.laneWidth.toFixed(2)} * floor(vXxlX / ${ROAD.laneWidth.toFixed(2)} + 0.5)) < 0.3) neben = 0.6;
  }
  return neben;
}
`;
// Lage für die Zonen: x quer und Meter voraus in der geraden Simulation, vor jeder Biegung der Welt. Hängt sich an
// begin_vertex, das der Biege-Shader aus curve.js (alt wie neu) nicht ersetzt, auch nicht im Schattenpass.
function zoneVertex(src) {
  return 'varying float vXxlX;\nvarying float vXxlD;\n' + src.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vXxlX = (instanceMatrix * vec4(transformed, 1.0)).x;
    vXxlD = -(modelMatrix * instanceMatrix * vec4(transformed, 1.0)).z;
  #else
    vXxlX = transformed.x;
    vXxlD = -(modelMatrix * vec4(transformed, 1.0)).z;
  #endif`,
  );
}
function zonePatch(material, kind, uniforms, Z) {
  const base = material.onBeforeCompile;
  material.onBeforeCompile = (sh) => {
    base(sh);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = zoneVertex(sh.vertexShader);
    let frag = /* glsl */ `
      if (vXxlD < uXxlClip.x || vXxlD > uXxlClip.y) discard;
      float xxlW0 = xxlW(uXxlJ.x, uXxlJ.y);
      float xxlW1 = xxlW(uXxlJ.z, uXxlJ.w);`;
    if (kind === 'verge') {
      // auf Brücken liegen statt der Bankette die Kappen (xxl/bridges.js)
      frag += /* glsl */ `
      for (int i = 0; i < ${BR_SLOTS / 2}; i++) {
        vec4 br = uXxlBr[i];
        if ((vXxlD > br.x && vXxlD < br.y) || (vXxlD > br.z && vXxlD < br.w)) discard;
      }`;
      frag += /* glsl */ `
      if (vXxlX > ${ROAD.right.toFixed(2)}) {
        if (xxlW0 >= 0.0 && vXxlX > (${Z.wedgeSum.toFixed(3)} + xxlR(xxlW0)) * 0.5) discard;
        if (xxlW1 >= 0.0 && vXxlX > (${Z.wedgeSum.toFixed(3)} + xxlR(xxlW1)) * 0.5) discard;
      }`;
      // Anteil des Bodens (xxl/ground.js blendGround): außen, an Anfang und Ende der Fahrbahn und an den Kanten zum
      // Gebiet der Rampe läuft das Bankett in den Boden aus, wie die Bankette der Rampen (xxl/roadkit.js)
      if (Z.verge) {
        const keep = 1.4;
        const fade = 12;
        const R = ROAD.right;
        const L = ONCOMING(ROAD.right);
        frag += /* glsl */ `
      float xxlG = max(clamp((vXxlX - ${(R + keep).toFixed(2)}) / ${(Z.verge - keep).toFixed(2)}, 0.0, 1.0), clamp((${(L - keep).toFixed(2)} - vXxlX) / ${(Z.verge - keep).toFixed(2)}, 0.0, 1.0));
      xxlG = max(xxlG, 1.0 - smoothstep(0.0, ${fade.toFixed(1)}, min(vXxlD - uXxlClip.x, uXxlClip.y - vXxlD)));
      if (vXxlX > ${R.toFixed(2)}) {
        for (int i = 0; i < 2; i++) {
          float w = i == 0 ? xxlW0 : xxlW1;
          if (w < -${fade.toFixed(1)}) continue;
          float across = smoothstep(0.0, 1.5, (${Z.wedgeSum.toFixed(3)} + xxlR(w)) * 0.5 - vXxlX);
          xxlG = max(xxlG, (1.0 - across) * (w >= 0.0 ? 1.0 : 1.0 - smoothstep(0.0, ${fade.toFixed(1)}, -w)));
        }
      }`;
      }
    } else if (kind === 'rail') {
      frag += /* glsl */ `
      if (vXxlX > ${ROAD.right.toFixed(2)} && ((xxlW0 >= 0.0 && xxlW0 < ${Z.railGap.toFixed(2)}) || (xxlW1 >= 0.0 && xxlW1 < ${Z.railGap.toFixed(2)}))) discard;
      if (vXxlX < ${OPP_EDGE_X.toFixed(2)} && xxlGapU() >= 0.0) discard;`;
    }
    sh.fragmentShader = zoneGlsl(Z) + (kind === 'road' ? nebenGlsl(Z) : '') + sh.fragmentShader.replace('#include <clipping_planes_fragment>', frag + '\n#include <clipping_planes_fragment>');
    if (kind === 'road') {
      // Wo ein Strich der Textur hier nicht gilt, zeigt sie den Asphalt daneben (gleiche Ableitungen, keine Naht)
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', /* glsl */ `
      vec2 xxlUv = vMapUv;
      xxlUv.x -= xxlNeben(xxlW0, xxlW1) / ${ROAD.width.toFixed(4)};
      vec4 sampledDiffuseColor = textureGrad( map, xxlUv, dFdx( vMapUv ), dFdy( vMapUv ) );
      diffuseColor *= sampledDiffuseColor;`);
    }
  };
  material.customProgramCacheKey = () => 'curved-world-xxl-' + kind;
}

export class Road {
  /**
   * Bankette flach bei y = 0 (Breite opts.verge, Polygon-Offset opts.vergeLayer), kein ferner Boden (den liefert die
   * Welt, xxl/ground.js), Zonen für Lücken in der rechten Planke, Blockmarkierung und Anfang/Ende der Fahrbahn
   * (opts.zone, siehe setZones), opts.behind: so weit reichen die Reihen nach hinten.
   */
  constructor(scene, opts = {}) {
    this.group = new THREE.Group();
    this.group.name = 'Road';
    scene.add(this.group);
    this.s = 0;
    this.wet = 0;
    const rows = makeRows(opts.behind || VIEW_BEHIND);

    // --- Fahrbahnen ------------------------------------------------------
    this.roadTex = roadTexture();
    this.roadMat = W.std({ map: this.roadTex, ...ASPHALT });
    const L = ROAD.texLength;
    const roadUV = (x, y, z) => [(x - ROAD.left) / ROAD.width, -z / L];
    const oppUV = (x, y, z) => [(ONCOMING(x) - ROAD.left) / ROAD.width, -z / L];
    const roadGeo = stripGeometry([
      { a: [ROAD.left, 0], b: [ROAD.right, 0], uv: roadUV },
      { a: [ONCOMING(ROAD.right), 0], b: [ONCOMING(ROAD.left), 0], uv: oppUV },
    ], rows);
    this.road = new THREE.Mesh(roadGeo, this.roadMat);
    this.road.receiveShadow = true;
    this.group.add(this.road);

    // --- Gras-Bankette und Felder ---------------------------------------
    this.grassTex = grassTexture();
    this.grassTex.repeat.set(1, 1);
    this.grassMat = W.lambert({ map: this.grassTex });
    this.grassMat.color = GRASS_TINT;
    const gUV = (x, y, z) => [x / 6, -z / 6];
    // ein gemähter Streifen je Seite und der Mittelstreifen; dahinter liegt der Boden der Welt
    const verge = stripGeometry([
      { a: [ROAD.right - 0.02, 0], b: [ROAD.right + opts.verge, 0], uv: gUV },
      { a: [ONCOMING(ROAD.left), 0], b: [ROAD.left, 0], uv: gUV },
      { a: [ONCOMING(ROAD.right) - opts.verge, 0], b: [ONCOMING(ROAD.right) + 0.02, 0], uv: gUV },
    ], rows);
    Object.assign(this.grassMat, opts.vergeLayer);
    this.verge = new THREE.Mesh(verge, this.grassMat);
    this.verge.receiveShadow = true;
    this.group.add(this.verge);

    // --- Schutzplanken --------------------------------------------------
    this.railTex = guardrailTexture();
    this.railMat = W.lack({ map: this.railTex, ...RAIL, side: THREE.DoubleSide });
    const rUV = (x, y, z, side) => [-z / 4, side];
    const rails = [];
    const addRail = (x, facing) => {
      // facing: +1 = Front zeigt nach +x
      const y0 = 0.52;
      const y1 = 0.84;
      rails.push({ a: [x, y0], b: [x, y1], uv: rUV, flip: facing > 0 });
      // (oben biegt sich das Blech nach hinten und hinab, RAIL_KANTE)
      rails.push({ a: [x - RAIL_KANTE.tief * facing, y1 - RAIL_KANTE.hinab], b: [x, y1], uv: rUV, flip: facing < 0 });
    };
    addRail(MEDIAN_X + 0.16, 1);
    addRail(MEDIAN_X - 0.16, -1);
    addRail(ROAD.right + 0.55, -1);
    addRail(ONCOMING(ROAD.right) - 0.55, 1);
    this.rails = new THREE.Mesh(stripGeometry(rails, rows), this.railMat);
    this.rails.castShadow = false;
    this.rails.receiveShadow = true;
    this.group.add(this.rails);

    // Pfosten (alle 2 m) – periodische Instanzen, verschoben um s mod 2
    const postGeo = new THREE.BoxGeometry(0.1, 0.8, 0.07);
    postGeo.translate(0, 0.4, 0);
    const postMat = W.lack({ color: 0x8e9398, metalness: 0.3 });
    this.postSpacing = 2;
    const postX = [MEDIAN_X, ROAD.right + 0.72, ONCOMING(ROAD.right) - 0.72];
    const nPosts = Math.floor(700 / this.postSpacing);
    this.posts = new THREE.InstancedMesh(postGeo, postMat, nPosts * postX.length);
    const m4 = new THREE.Matrix4();
    let k = 0;
    for (const x of postX) {
      for (let i = 0; i < nPosts; i++) {
        m4.makeTranslation(x, 0, VIEW_BEHIND * 0.5 - i * this.postSpacing);
        this.posts.setMatrixAt(k++, m4);
      }
    }
    // Kein Schatten, wie bei der Planke: Sonst huschte neben der Straße alle 2 m ein einzelner dunkler Strich vorbei,
    // bei Tempo 100 vierzehn je Sekunde (Testfahrt 23.12.2026: „jede Menge flimmernder Schatten“). Gilt für alle
    // Planken: xxl/roadkit.js, xxl/junction.js, xxl/anschluss.js.
    this.posts.castShadow = false;
    this.group.add(this.posts);

    // Leitpfosten (alle 50 m): weiß mit schwarzem Band und Reflektor
    this.delinSpacing = 50;
    const delin = new THREE.Group();
    // Band 5 mm über den Seiten des Pfostens, Reflektor 1 cm vor dem Band (vorher 2,5 und 1,5 mm), beide mit
    // Polygon-Offset (der Reflektor mit doppeltem), damit sie auch in der Ferne nicht flimmern
    // der Pfosten reicht bis 2 cm ins Bankett (dort ~0,05 m hoch), statt 7 cm darüber zu schweben
    const dGeo = new THREE.BoxGeometry(0.12, 1.09, 0.12);
    dGeo.translate(0, 0.455, 0);
    const bandGeo = new THREE.BoxGeometry(0.13, 0.25, 0.13);
    bandGeo.translate(0, 0.82, 0);
    const reflGeo = new THREE.PlaneGeometry(0.05, 0.12);
    reflGeo.translate(0, 0.82, 0.075);
    const nD = Math.ceil((VIEW_AHEAD * 0.6) / this.delinSpacing);
    const whiteMat = W.std({ color: 0xf2f2ee, roughness: 0.6 });
    const blackMat = W.std({ color: 0x111111, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const reflMat = W.std({ color: 0xffa020, emissive: 0xff7a00, emissiveIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
    const dMesh = new THREE.InstancedMesh(dGeo, whiteMat, nD);
    const bMesh = new THREE.InstancedMesh(bandGeo, blackMat, nD);
    const rMesh = new THREE.InstancedMesh(reflGeo, reflMat, nD);
    for (let i = 0; i < nD; i++) {
      // der Pfosten reicht 2 cm in den Boden (das Bankett liegt bei y = 0)
      m4.makeTranslation(ROAD.right + 1.05, 0.07, VIEW_BEHIND * 0.5 - i * this.delinSpacing);
      dMesh.setMatrixAt(i, m4);
      bMesh.setMatrixAt(i, m4);
      rMesh.setMatrixAt(i, m4);
    }
    for (const mm of [dMesh, bMesh, rMesh]) {
      delin.add(mm);
    }
    this.delin = delin;
    this.group.add(delin);
    this.zoneU = { uXxlJ: { value: new THREE.Vector4(1e6, 0, 1e6, 0) }, uXxlClip: { value: new THREE.Vector2(-1e6, 1e6) }, uXxlBr: { value: Array.from({ length: BR_SLOTS / 2 }, () => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) }, uXxlG: { value: Array.from({ length: GAP_SLOTS / 2 }, () => new THREE.Vector4(1e6, 1e6, 1e6, 1e6)) } };
    zonePatch(pfuetzen(asphaltKorn(this.roadMat, 14, 26)), 'road', this.zoneU, opts.zone);
    zonePatch(this.grassMat, 'verge', this.zoneU, opts.zone && { ...opts.zone, verge: opts.verge });
    for (const m of [this.railMat, postMat, whiteMat, blackMat, reflMat]) zonePatch(m, 'rail', this.zoneU, opts.zone);

    // --- Leuchtende linke Spur ------------------------------------------
    this.laneUniforms = {
      uTime: { value: 0 },
      uS: { value: 0 },
      uOpacity: { value: 0 },
      uWarn: { value: 0 },
    };
    // Anfang und Ende der Fahrbahn in Metern vor dem Spieler (siehe setZones): Das Leuchten hört mit dem Asphalt auf,
    // statt hinter dem Ende einer Autobahn über die Wiese weiterzulaufen
    const laneMat = new THREE.ShaderMaterial({
      uniforms: { ...this.laneUniforms, uCurve: { value: null }, uXxlClip: this.zoneU.uXxlClip },
      vertexShader: CURVE_GLSL + /* glsl */ `
        varying vec2 vUv;
        varying float vDist;
        void main() {
          vUv = uv;
          vec4 w = modelMatrix * vec4(position, 1.0);
          vDist = -w.z;
          w = curveWorld(w);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uS;
        uniform float uOpacity;
        uniform float uWarn;
        uniform vec2 uXxlClip;
        varying vec2 vUv;
        varying float vDist;
        void main() {
          if (vDist < uXxlClip.x || vDist > uXxlClip.y) discard;
          float p = uS + vDist;
          float x = vUv.x * 2.0 - 1.0;
          float chev = fract((p + abs(x) * 2.2) / 7.0 - uTime * 0.35);
          chev = smoothstep(0.0, 0.08, chev) * (1.0 - smoothstep(0.18, 0.3, chev));
          float edge = smoothstep(0.82, 0.97, abs(x));
          float wave = exp(-abs(fract((p - uTime * 55.0) / 160.0) - 0.5) * 18.0);
          float a = 0.16 + chev * 0.42 + edge * 0.55 + wave * 0.35;
          float fade = smoothstep(2.0, 12.0, vDist + 6.0) * (1.0 - smoothstep(250.0, 650.0, vDist));
          vec3 col = mix(vec3(0.24, 0.55, 1.0), vec3(0.35, 1.0, 0.75), 0.35 + 0.35 * sin(uTime * 2.0));
          col = mix(col, vec3(1.0, 0.35, 0.2), uWarn);
          gl_FragColor = vec4(col * 1.6, a * fade * uOpacity);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    laneMat.uniforms.uCurve = curveUniforms.uCurve;
    const laneGeo = stripGeometry([
      { a: [ROAD.laneCenter(0) - 1.8, 0.025], b: [ROAD.laneCenter(0) + 1.8, 0.025], uv: (x) => [(x - (ROAD.laneCenter(0) - 1.8)) / 3.6, 0] },
    ]);
    this.lane = new THREE.Mesh(laneGeo, laneMat);
    this.lane.renderOrder = 1;
    this.lane.visible = false;
    this.group.add(this.lane);

    // Nur, wo eine Kamera das Stück zwischen Anfang und Ende der Fahrbahn sehen kann (den Rest verwirft der Shader)
    for (const mesh of [this.road, this.verge, this.rails, this.posts, dMesh, bMesh, rMesh, this.lane]) nurImBlick(mesh, this.zoneU.uXxlClip.value);
  }

  /**
   * Bis zu zwei Knotenpunkte in Metern vor dem Spieler (dist, type +1 Ausfahrt / −1 Einfädeln,
   * 0 = keiner) und das Stück der Fahrbahn, das existiert (begin, end, ebenfalls in Metern vor dem Spieler).
   */
  setZones(d0, t0, d1, t1, begin, end) {
    this.zoneU.uXxlJ.value.set(d0, t0, d1, t1);
    this.zoneU.uXxlClip.value.set(begin, end);
  }

  /**
   * Bis zu BR_SLOTS Brücken der Autobahn in Metern vor dem Spieler: [[a, b], …] (dort kein Bankett, die Kappen der
   * Brücke liegen darüber).
   */
  setBridges(spans) {
    const v = this.zoneU.uXxlBr.value;
    for (let i = 0; i < BR_SLOTS; i++) {
      const sp = spans[i];
      const a = sp ? sp[0] : 1e6;
      const b = sp ? sp[1] : 1e6;
      if (i & 1) v[i >> 1].z = a, v[i >> 1].w = b;
      else v[i >> 1].x = a, v[i >> 1].y = b;
    }
  }

  /** Bis zu GAP_SLOTS Stücke [[a, b], …] in Metern vor dem Spieler, auf denen links eine Rampe anschließt. */
  setGaps(spans) {
    const v = this.zoneU.uXxlG.value;
    for (let i = 0; i < GAP_SLOTS; i++) {
      const sp = spans[i];
      const a = sp ? sp[0] : 1e6;
      const b = sp ? sp[1] : 1e6;
      if (i & 1) v[i >> 1].z = a, v[i >> 1].w = b;
      else v[i >> 1].x = a, v[i >> 1].y = b;
    }
  }

  /** Nässe 0…1 (Regen): Asphalt dunkler und spiegelnder. */
  setWet(w) {
    this.wet = w;
    nassUniforms.uNass.value = w;
    wetAsphalt(this.roadMat, w);
    wetRail(this.railMat, w);
    this.grassMat.color.setScalar(1 - w * 0.25);
  }

  update(s, dt, t, laneOpacity, laneWarn = 0) {
    this.s = s;
    nassUniforms.uNassS.value = s % NASS_WEG;
    nassUniforms.uNassT.value = t % 1000;
    this.roadTex.offset.y = (s / ROAD.texLength) % 1;
    this.grassTex.offset.y = (s / 6) % 1;
    this.railTex.offset.x = (s / 4) % 1;
    this.posts.position.z = s % this.postSpacing;
    this.delin.position.z = s % this.delinSpacing;
    this.laneUniforms.uTime.value = t;
    // 1120 m = kgV aus Pfeilabstand (7 m) und Lichtwelle (160 m), damit beim Umbruch nichts springt
    this.laneUniforms.uS.value = s % 1120;
    this.laneUniforms.uOpacity.value = laneOpacity;
    this.laneUniforms.uWarn.value = laneWarn;
    this.lane.visible = laneOpacity > 0.001;
  }
}
