// Stadt-Baukasten, Teil Fluss: der Fluss eines Orts (map/rivers.js) als ein Stück – Wasser bis in den Dunst, Kaimauern
// aus Stein mit breiter Uferkante, gepflasterte Uferwege links und rechts der Straße und die Straßenbrücke. Die Straße
// selbst bleibt, wie der Straßenbau sie baut (Fahrbahn, Bordstein, Gehweg laufen eben durch): die Brücke ist alles
// darunter und daneben – Platte, Randbalken mit Geländer, Endpfeiler und Strompfeiler. So gibt es an ihren Enden
// keine Fuge, keinen Sprung und keine zwei Flächen in derselben Ebene.
// Der Boden der Welt bekommt über dem Wasser ein Loch (xxl/ground.js setHoles); seine Kante liegt unter der Uferkante.
// Alles Feste ist ein verschmolzenes Mesh im matten Material des Baukastens, das Wasser ein zweites mit eigenem
// Material (ruhige, wandernde Wellen; die Zeit kommt aus core.uWater, kostet also nichts je Bild).
import * as THREE from 'three';
import { Bau, PAL, compose, mix } from './citycore.js';
import { STREET } from './layout.js';
import { CLOUD } from '../../curve.js';

// Farben: Kaimauer und Uferkante aus hellem Stein, Uferweg aus Platten mit einem Band aus Kopfsteinpflaster
const STONE = 0xc7b9a6;
const COPING = 0xded3c2;
const PAVE = 0xcfc8ba;
const COBBLE = 0xb3aa9c;
const DECK = 0x8f8a84;
const PIER = 0xb6a996;
export const RIVER_WATER = 0x5fa6cc;
/**
 * Maße des Flussbaus (Meter). yTop: Oberkante der Kaimauer (unter Straße und Uferkante) · cope: Uferkante [innen vor
 * der Mauer, außen hinter der Wasserkante, Höhe] · pave: Höhe des Uferwegs über dem Boden · kante: Höhe des Gehwegs an
 * der Uferstraße (ufer-plan.js) · promenade: so weit links und rechts der Straße ist das Ufer gepflastert · hole: so
 * weit hinter der Wasserkante endet das Loch im Boden (unter der Uferkante) · beam: Randbalken der Brücke [Breite,
 * Oberkante, Unterkante] · slab: Unterkante der Brückenplatte · rail: Geländer [Höhe über dem Balken, Pfostenabstand] ·
 * pier: Strompfeiler [Dicke, Abstand etwa].
 */
export const RIVER_KIT = {
  yTop: -0.06, cope: [0.35, 0.75, 0.4], pave: 0.03, kante: 0.11, promenade: 360, hole: 0.2,
  beam: [0.48, 0.2, -1.05], slab: -0.9, over: 1.0, rail: [0.92, 2.4], pier: [2.4, 50],
};

/**
 * Das Ufer eines Wassers für den Shader (vec3 aUfer je Ecke): half = halbe Breite (das Wasser liegt um uv.y = 0), hoch =
 * Höhe des Ufers über dem Wasser, hang = Steigung der Böschung (Meter je Meter; 0: senkrechte Kaimauer). Ohne Ufer
 * (offenes Meer) uferlos.
 */
export const uferlos = [1e5, 0, 0];
export function mitUfer(geo, [half, hoch, hang]) {
  const n = geo.attributes.position.count;
  const a = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) a.set([half, hoch, hang], 3 * i);
  geo.setAttribute('aUfer', new THREE.BufferAttribute(a, 3));
  return geo;
}

// Eine Funktion je Frage (tools/fluss-test.mjs rechnet sie in Node nach). p = Meter längs (x) und quer (y) zum Fluss, t =
// Zeit, px = Länge eines Bildpunkts auf dem Wasser in Metern: Was kürzer ist als er, fehlt, sonst flimmert es.
const HILFE = /* glsl */ `
// Wellen: xy = Neigung längs und quer, z = Höhe (um 0), w = wie rau das Wasser ist (Neigung all dessen, was kleiner ist als
// ein Bildpunkt). n = weiche Struktur (um 0), die die Wellenzüge verbiegt, boe = 0 (glatt) … 1 (vom Wind gekräuselt)
vec4 ckStrom( vec2 p, float t, float px, float n, float boe ) {
  vec2 q = p + n * vec2( 14.0, 10.0 );
  vec4 ph = vec4( dot( q, vec2( 0.548, 0.160 ) ) + t * 0.9, dot( q, vec2( 0.618, - 0.778 ) ) + t * 1.2,
    dot( q, vec2( 1.824, - 0.872 ) ) + t * 1.9, dot( q, vec2( 0.924, 3.585 ) ) - t * 2.6 );
  vec4 da = 1.0 - smoothstep( vec4( 0.7 ), vec4( 2.2 ), px * vec4( 0.571, 0.994, 2.022, 3.702 ) );
  vec4 stark = vec4( 0.018, 0.022, 0.03, 0.03 ) * mix( 0.35, 1.4, boe );
  vec4 c = cos( ph ) * da * stark;
  return vec4( dot( c, vec4( 0.96, 0.62, 0.90, 0.25 ) ), dot( c, vec4( 0.28, - 0.78, - 0.43, 0.97 ) ),
    dot( sin( ph ) * da, vec4( 0.32, 0.28, 0.22, 0.18 ) ), 0.012 + 0.7 * length( ( 1.0 - da ) * stark ) );
}
// Farbe des Wassers selbst: in der Mitte tief, zum Ufer hin sieht man den Grund. d = Meter bis zum Ufer, hang wie in aUfer
vec3 ckTiefe( vec3 farbe, float d, float n, float hang, float h ) {
  float flach = 1.0 - smoothstep( 0.0, 7.0, d + 12.0 * n );
  vec3 k = farbe * mix( vec3( 0.05, 0.24, 0.215 ), vec3( 0.75, 0.52, 0.22 ), hang > 0.0 ? flach : 0.0 );
  return k * ( 1.0 + 0.25 * h );
}
// Was sich über dem Ufer spiegelt (als Vielfaches der Farbe am Horizont): ganz unten die Hügel am Horizont, darüber der Himmel.
// auf = wie steil der Strahl steigt, klar = 1 bei blauem Himmel, wolke = Wolke dort oben
vec3 ckLuft( float auf, float klar, float wolke ) {
  vec3 h = mix( vec3( 0.40, 0.75, 1.10 ), vec3( 0.10, 0.36, 0.80 ), smoothstep( 0.08, 0.6, auf ) );
  h = mix( vec3( 0.27, 0.54, 0.58 ), h, smoothstep( 0.03, 0.12, auf ) );
  return mix( vec3( 0.8 ), mix( h, vec3( 1.2, 1.2, 1.15 ), 0.42 * smoothstep( 0.1, 0.75, wolke ) ), klar );
}
// Das Ufer im Spiegelbild: steil = Höhe, die der gespiegelte Strahl je Meter quer zum Fluss gewinnt, d = Meter bis zu dem
// Ufer, auf das er zuläuft, hoch und hang wie in aUfer, rau = Unschärfe der Wellen. x = wie viel davon Ufer ist, y = wo er es
// trifft (0 am Wasser … 1 oben)
vec2 ckGegenueber( float steil, float d, float hoch, float hang, float rau ) {
  float oben = hoch / ( d + ( hang > 0.0 ? hoch / hang : 0.0 ) + 0.1 );
  return vec2( step( 0.001, hoch ) * ( 1.0 - smoothstep( oben * 0.85 - rau, oben * 1.15 + rau, steil ) ), clamp( steil / max( oben, 0.001 ), 0.0, 1.0 ) );
}
// Darüber stehen Bäume, hinter der Kaimauer Häuser: wie viel davon einer oder eines ist. n = ihre Höhe an dieser Stelle (0 … 1)
float ckWald( float steil, float d, float hoch, float n, float rau ) {
  float oben = ( hoch + 5.0 + 9.0 * n ) / ( d + 40.0 );
  return step( 0.001, hoch ) * ( 1.0 - smoothstep( oben * 0.75 - rau, oben * 1.1 + rau, steil ) );
}
// Nachts ziehen die hellen Fenster dieser Häuser Streifen übers Wasser: x = Stelle am Ufer (Meter längs, die Straße bei 0; so
// weit stehen dort Häuser, ufer-plan.js), n = Struktur entlang des Ufers
float ckFenster( float x, float steil, float d, float n ) {
  float hin = steil * ( d + 14.0 );
  return smoothstep( 0.5, 0.68, n ) * ( 1.0 - smoothstep( 290.0, 345.0, abs( x ) ) ) * smoothstep( 1.0, 5.0, hin ) * exp( - 0.075 * hin );
}
`;
const FARBE = /* glsl */ `#include <color_fragment>
// (Ableitungen außerhalb der Verzweigungen, sonst stehen sie nicht je Bildpunkt fest)
vec2 ckDx = dFdx( vRiver.xy );
vec2 ckDy = dFdy( vRiver.xy );
float ckPixel = max( length( ckDx ), length( ckDy ) );
// wohin in der Welt uv.y wächst (quer über den Fluss) und, rechts davon, uv.x (längs)
vec3 ckQuer = ( ( dFdx( vViewPosition ) * ckDy.x - dFdy( vViewPosition ) * ckDx.x ) * sign( ckDx.x * ckDy.y - ckDx.y * ckDy.x ) ) * mat3( viewMatrix );
ckQuer.y = 0.0;
ckQuer /= max( length( ckQuer ), 1e-9 );
vec3 ckLaengs = vec3( - ckQuer.z, 0.0, ckQuer.x );
vec3 ckUfer = vUfer;
// (weich nachgeschlagen, in der Ferne noch weicher: Das Korn der Karte zerrisse sonst die Wellen)
float ckStufe = log2( max( ckPixel, 0.001 ) * 512.0 );
float ckN = textureLod( uCloudTex, vRiver.xy * 0.017 + vec2( 0.0021, - 0.0013 ) * uWater.x, max( 4.0, ckStufe - 5.9 ) ).g - 0.507;
// Windstriche: Dort kräuselt sich das Wasser, dazwischen liegt es glatt
float ckBoe = smoothstep( 0.4, 0.62, textureLod( uCloudTex, vRiver.xy * vec2( 0.0031, 0.0083 ) + vec2( 0.0016, 0.0005 ) * uWater.x, max( 4.0, ckStufe - 6.9 ) ).g );
ckBoe = max( ckBoe, 0.8 * uWater.y );
vec4 ckWelle = ckStrom( vRiver.xy, uWater.x, ckPixel, ckN, ckBoe );
float ckRand = ckUfer.x - abs( vRiver.y );
diffuseColor.rgb = ckTiefe( diffuseColor.rgb, ckRand, ckN, ckUfer.z, ckWelle.z );
// am Rand ein schmaler heller Saum, an der Kaimauer ein Schatten
float ckSaum = ( 1.0 - smoothstep( 0.0, 0.16 + ckPixel, ckRand - 0.12 - 0.1 * ckWelle.z ) ) * ( 1.0 - smoothstep( 0.15, 0.6, ckPixel ) );
diffuseColor.rgb = ckUfer.z > 0.0 ? mix( diffuseColor.rgb, vec3( 0.72, 0.80, 0.74 ), 0.55 * ckSaum ) : diffuseColor.rgb * ( 0.6 + 0.4 * smoothstep( 0.0, 1.2, ckRand ) );
`;
const NORMALE = /* glsl */ `#include <normal_fragment_begin>
normal = normalize( normal - ( viewMatrix * vec4( ckLaengs * ckWelle.x + ckQuer * ckWelle.y, 0.0 ) ).xyz );
`;
const SPIEGEL = /* glsl */ `
#if defined( CW_SUN ) && defined( USE_FOG ) && NUM_DIR_LIGHTS > 0
{
  vec3 v = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
  vec3 n = inverseTransformDirection( normal, viewMatrix );
  vec3 r = reflect( - v, n );
  float rau = ckWelle.w;
  // (Was vom Auge wegkippt, spiegelte den Boden; in echt verdeckt es die Welle davor. So bleibt der Strahl über dem Wasser)
  r.y = sqrt( r.y * r.y + 0.8 * rau * rau );
  float c = dot( n, v );
  float f = 1.0 - sqrt( min( c * c + 1.6 * rau * rau, 1.0 ) );
  float f2 = f * f;
  f = 0.03 + 0.92 * f2 * f2 * f;
  vec3 licht = directionalLights[ 0 ].color * cwSunK;
  float wolke = textureLod( uCloudTex, r.xz / ( r.y + 0.22 ) * 0.36 + vCwGerade.xz * 0.003, 4.5 ).r;
  vec3 bild = fogColor * ckLuft( r.y, uCloud.z * KLAR, wolke );
  float quer = dot( r, ckQuer );
  float d = max( ckUfer.x - vRiver.y * sign( quer ), 0.0 );
  float steil = r.y / max( abs( quer ), 0.02 );
  vec2 u = ckGegenueber( steil, d, ckUfer.y, ckUfer.z, rau );
  float wo = vRiver.x + dot( r, ckLaengs ) * ( d + 40.0 ) / max( abs( quer ), 0.02 );
  float baum = textureLod( uCloudTex, vec2( wo * 0.0047, 0.3 + 0.2 * sign( quer ) ), 1.0 ).g;
  float wald = ckWald( steil, d, ckUfer.y, baum, rau );
  vec3 hell = fogColor * 0.5 + licht * 0.14;
  if ( ckUfer.z > 0.0 ) {
    // Böschung: unten Kies, darüber Gras, dahinter Bäume. Liegt Schnee, dann auch auf dem gespiegelten Gras, und die Bäume
    // sind kahl (bis zum 2.1.2027 spiegelte sich im verschneiten Ufer der Elbe eine grüne Wiese)
    vec3 gras = mix( vec3( 0.13, 0.22, 0.045 ), cwWeiss * 0.7, vCwSchnee );
    bild = mix( bild, mix( vec3( 0.055, 0.12, 0.06 ), vec3( 0.13, 0.135, 0.15 ), vCwSchnee ) * hell, 0.8 * wald );
    bild = mix( bild, mix( vec3( 0.30, 0.27, 0.16 ), gras, smoothstep( 0.08, 0.3, u.y ) ) * hell, u.x );
  } else {
    // Kaimauer aus hellem Stein, dahinter Häuser
    bild = mix( bild, vec3( 0.10, 0.28, 0.34 ) * hell, 0.55 * wald );
    bild = mix( bild, vec3( 0.36, 0.42, 0.31 ) * ( 0.4 + 0.6 * u.y ) * hell, u.x );
    if ( uLampe > 0.0 && ckUfer.y > 0.0 ) {
      // (Die Wellen verschieben die Streifen seitlich weniger als den Himmel: Aus schmalen Lichtern würde sonst Gekritzel)
      vec3 g = reflect( - v, vec3( 0.0, 1.0, 0.0 ) );
      float x = mix( vRiver.x + dot( g, ckLaengs ) * ( d + 14.0 ) / max( abs( dot( g, ckQuer ) ), 0.02 ), wo, 0.3 );
      bild += vec3( 1.0, 0.50, 0.17 ) * ( 1.5 * uLampe * ckFenster( x, steil, d, textureLod( uCloudTex, vec2( x * 0.024, 0.7 + 0.2 * sign( quer ) ), 2.0 ).g ) );
    }
  }
  // die Sonne (nachts der Mond) glitzert auf den Wellen
  vec3 hs = normalize( directionalLights[ 0 ].direction * mat3( viewMatrix ) + v );
  float a2 = 0.0008 + rau * rau;
  float q = 1.0 + ( a2 - 1.0 ) * pow( max( dot( n, hs ), 0.0 ), 2.0 );
  vec3 glanz = licht * ( 0.004 * a2 / ( q * q ) );
  outgoingLight = outgoingLight * ( 1.0 - f ) + bild * f + min( glanz, vec3( 1.5 ) );
}
#endif
`;
/** Alle Teile des Shaders, für Prüfstände. */
export const FLUSS_GLSL = { HILFE, FARBE, NORMALE, SPIEGEL: SPIEGEL.replace('KLAR', (1 / CLOUD.strength).toFixed(3)) };

/** Das Wasser der Flüsse: ein Material für alle (am Baukasten hängend), deckend, glatt, mit wandernden Wellen. */
export function riverWater(core) {
  if (!core.riverWater) core.riverWater = waterOf(core);
  return core.riverWater;
}
/**
 * Ein eigenes Material desselben Wassers (gleicher Shader, gleiche Wellen), z. B. für den Fangboden
 * (xxl/fangboden.js), der es noch weiter anpasst. vRiver: Meter längs und quer zum Fluss, vUfer: sein Ufer (mitUfer).
 */
export function waterOf(core) {
  const mat = core.F.lambert({ color: RIVER_WATER });
  const curved = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (shader, renderer) => {
    curved.call(mat, shader, renderer);
    shader.uniforms.uWater = core.uWater;
    shader.vertexShader = 'attribute vec3 aUfer;\nvarying vec2 vRiver;\nvarying vec3 vUfer;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRiver = uv;\nvUfer = aUfer;');
    shader.fragmentShader = 'uniform vec2 uWater;\nvarying vec2 vRiver;\nvarying vec3 vUfer;\n' + shader.fragmentShader.replace('void main() {', FLUSS_GLSL.HILFE + 'void main() {')
      .replace('#include <color_fragment>', FLUSS_GLSL.FARBE).replace('#include <normal_fragment_begin>', FLUSS_GLSL.NORMALE).replace('#include <opaque_fragment>', FLUSS_GLSL.SPIEGEL + '#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => key.call(mat) + '|fluss';
  return mat;
}

/** Stützstellen längs des Flusses von −reach bis reach: nah an der Straße alle 60 m, nach außen je Stück um die Hälfte länger. */
function stations(reach) {
  const xs = [0];
  for (let x = 0, w = 60; x < reach;) {
    x = Math.min(reach, x + w);
    xs.push(x);
    if (x >= 240) w *= 1.5;
  }
  return [...xs.slice(1).reverse().map((x) => -x), ...xs];
}

/**
 * Strompfeiler der Straßenbrücke: Lagen quer zum Fluss (D), gleichmäßig verteilt mit etwa RIVER_KIT.pier[1] Metern
 * Abstand (Main zwei, Rhein und Elbe drei).
 */
export function pierSpots(rv) {
  const n = Math.max(1, Math.round((2 * rv.half) / RIVER_KIT.pier[1]) - 1);
  return Array.from({ length: n }, (_, i) => ((i + 1) / (n + 1) - 0.5) * 2 * rv.half);
}

/**
 * Baut den Fluss rv (map/rivers.js riverOf) als Group in Ortskoordinaten (x seitlich wie die Straße, z = −u).
 * aprons: zusätzlich gepflasterte Flächen hinter dem Uferweg [{ lx, X, D0, D1 }] – vom Gehweg der Straße (lx: seine
 * Außenkante seitlich der Straßenmitte, links −; mit X0 ab dort) bis zur Lage X längs des Flusses, quer von D0 bis D1 (Kai
 * unter den Containerbrücken, Hof vor dem Hafen, Uferstraßen); open: [{ side (+1 jenseits, −1 diesseits), X0, X1 }] – dort bringt ein
 * Wahrzeichen sein eigenes Ufer mit (der Kai des Hafens): Uferkante und Uferweg bleiben weg, die Mauer bekommt einen
 * Absatz bis an seinen Fuß. Die Geometrien tragen userData.merged: release() des Baukastens räumt sie mit dem Ort ab.
 */
export function buildRiver(core, rv, { aprons = [], open = [] } = {}) {
  const K = RIVER_KIT;
  const b = new Bau({ fade: 1, low: 1 });
  const F = b.F;
  const c = rv.cos;
  const s = rv.sin;
  const yW = -rv.drop;
  const half = rv.half;
  // Flusskoordinaten (X längs, D quer, y hoch) → Rahmen des Stücks (Ursprung: Achse × Straßenmitte, Achsen wie der Ort)
  const P = (X, D, y) => [X * c - D * s, y, -(X * s + D * c)];
  // Viereck, dessen Vorderseite nach n zeigt (der Umlauf wird danach gerichtet)
  const quad = (p0, p1, p2, p3, n, col, o) => {
    const ux = p1[0] - p0[0];
    const uy = p1[1] - p0[1];
    const uz = p1[2] - p0[2];
    const vx = p3[0] - p0[0];
    const vy = p3[1] - p0[1];
    const vz = p3[2] - p0[2];
    const dot = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2];
    if (dot < 0) F.quad(p0, p3, p2, p1, col, o);
    else F.quad(p0, p1, p2, p3, col, o);
  };
  const UP = [0, 1, 0];
  // quer zum Fluss, vom Wasser weg (sg = +1 jenseits, −1 diesseits) bzw. längs
  const across = (sg) => [-s * sg, 0, -c * sg];
  const along = (sg) => [c * sg, 0, -s * sg];
  // halbe Breite der Brücke: Gehwegkante der Ortsdurchfahrt, daneben der Randbalken
  const hw = (STREET.curbR + STREET.pave - (STREET.curbL - STREET.pave)) / 2;
  const hb = hw + 0.02 + K.beam[0];
  // X der Linie „seitlich lx neben der Straßenmitte“ an der Lage D quer zum Fluss
  const XofLx = (lx, D) => (lx + D * s) / c;
  const xs = stations(rv.reach);
  const isOpen = (sg, X0, X1) => open.some((q) => q.side === sg && X1 > q.X0 && X0 < q.X1);

  for (const sg of [-1, 1]) {
    // Kaimauer: vom Grund bis unter die Uferkante, zum Wasser hin; unten dunkler (nass)
    const Dw = sg * (half - rv.wall);
    const toWater = across(-sg);
    for (let i = 0; i + 1 < xs.length; i++) {
      quad(P(xs[i], Dw, yW - 0.8), P(xs[i + 1], Dw, yW - 0.8), P(xs[i + 1], Dw, K.yTop), P(xs[i], Dw, K.yTop), toWater, STONE, { g: [0.7, 1], gy: [yW - 0.2, yW + 1.6] });
    }
    // Uferkante und Uferweg: zwei Läufe, links und rechts der Brücke (unter ihr läuft nur die Mauer durch); wo ein
    // Wahrzeichen sein eigenes Ufer mitbringt (open), setzen sie aus
    const Di = sg * (half - K.cope[0]);
    const Do = sg * (half + K.cope[1]);
    const Dc = sg * (half + K.cope[1] + 1.6);
    const Dp = sg * (half + rv.bank);
    for (const dir of [-1, 1]) {
      const runs = [];
      // Stützstellen dieses Laufs von der Brücke nach außen
      // an der Brücke schräg entlang der Straße geschnitten: die Uferkante am Randbalken, der Uferweg am Gehweg
      const cut = (D, lx = hb) => XofLx(dir * lx, D);
      // (die Enden offener Uferstücke sind eigene Stützstellen: Kante und Weg reichen genau bis dorthin)
      const ends = open.filter((q) => q.side === sg).flatMap((q) => [q.X0, q.X1]);
      const outer = [...new Set([...xs, ...ends])].sort((a, y) => a - y).filter((x) => dir * x > dir * cut(Di) + 8 && dir * x > dir * cut(Dp) + 8);
      if (dir < 0) outer.reverse();
      let prev = null;
      for (const X of [null, ...outer]) {
        const at = (D, lx) => (X === null ? cut(D, lx) : X);
        const cur = { i: at(Di), o: at(Do), po: at(Do, hw), c: at(Dc, hw), p: at(Dp, hw), X: X === null ? cut(0) : X };
        if (prev && !isOpen(sg, Math.min(prev.X, cur.X), Math.max(prev.X, cur.X))) runs.push([prev, cur]);
        prev = cur;
      }
      for (const [A, B] of runs) {
        const yc = K.cope[2];
        // Uferkante: Stirn zum Wasser, Oberseite, Rückseite zum Uferweg
        quad(P(A.i, Di, K.yTop - 0.3), P(B.i, Di, K.yTop - 0.3), P(B.i, Di, yc), P(A.i, Di, yc), toWater, COPING, { g: [0.86, 1] });
        quad(P(A.i, Di, yc), P(B.i, Di, yc), P(B.o, Do, yc), P(A.o, Do, yc), UP, COPING);
        quad(P(A.o, Do, yc), P(B.o, Do, yc), P(B.o, Do, -0.1), P(A.o, Do, -0.1), across(sg), COPING, { k: 0.9 });
        // Uferweg nur nahe der Straße: ein Band Kopfsteinpflaster an der Kante, dahinter Platten bis zur Häuserflucht
        if (Math.abs(A.X) < K.promenade) {
          quad(P(A.po, Do, K.pave), P(B.po, Do, K.pave), P(B.c, Dc, K.pave), P(A.c, Dc, K.pave), UP, COBBLE);
          quad(P(A.c, Dc, K.pave), P(B.c, Dc, K.pave), P(B.p, Dp, K.pave), P(A.p, Dp, K.pave), UP, PAVE);
        }
      }
      // Stirn der Uferkante an der Brücke (dort endet sie am Endpfeiler; die schließt sie ab)
      const A = runs.length ? runs[0][0] : null;
      if (A) quad(P(A.i, Di, K.yTop - 0.3), P(A.o, Do, K.yTop - 0.3), P(A.o, Do, K.cope[2]), P(A.i, Di, K.cope[2]), along(-dir), COPING, { k: 0.9 });
    }
    // offenes Uferstück: Absatz von der Mauer bis an den Fuß des Kais, an beiden Enden die Stirn der Uferkante
    for (const q of open) {
      if (q.side !== sg) continue;
      quad(P(q.X0, Dw, K.yTop), P(q.X1, Dw, K.yTop), P(q.X1, sg * (half + 0.1), K.yTop), P(q.X0, sg * (half + 0.1), K.yTop), UP, STONE);
      for (const [X, dir] of [[q.X0, 1], [q.X1, -1]]) quad(P(X, Di, K.yTop - 0.3), P(X, Do, K.yTop - 0.3), P(X, Do, K.cope[2]), P(X, Di, K.cope[2]), along(dir), COPING, { k: 0.9 });
    }
  }
  // Kai und Hof: Platten auf der Höhe des Uferwegs, bündig an ihn und an den Gehweg der Straße gesetzt (oder ab X0). Als
  // Uferstraße (strasse: so breit ist die Fahrbahn) vorn Asphalt, dahinter der Gehweg vor den Häusern (ufer-plan.js); gehweg:
  // ein Stück, das diesen Gehweg fortsetzt, asphalt: Querstraße
  for (const a of aprons) {
    const an = (D) => a.X0 ?? XofLx(a.lx, D);
    const dir = Math.sign(a.X - an(a.D0));
    const innen = xs.filter((x) => dir * x > dir * an(a.D0) + 8 && dir * x > dir * an(a.D1) + 8 && dir * x < dir * a.X - 8);
    if (dir < 0) innen.reverse();
    const streifen = (Da, Db, Y, col) => {
      let [p, q] = [an(Da), an(Db)];
      for (const X of [...innen, a.X]) {
        quad(P(p, Da, Y), P(X, Da, Y), P(X, Db, Y), P(q, Db, Y), UP, col);
        p = q = X;
      }
    };
    if (!a.strasse) {
      streifen(a.D0, a.D1, a.gehweg ? K.kante : K.pave, a.gehweg ? PAVE : a.asphalt ? PAL.asphaltNeben : mix(PAVE, 0x8f9499, 0.35));
      continue;
    }
    const sg = Math.sign(a.D0);
    const Dk = a.D0 + sg * a.strasse;
    streifen(a.D0, Dk, K.pave, PAL.asphaltNeben);
    streifen(Dk, a.D1, K.kante, PAVE);
    quad(P(an(Dk), Dk, K.pave), P(a.X, Dk, K.pave), P(a.X, Dk, K.kante), P(an(Dk), Dk, K.kante), across(-sg), COPING, { k: 0.95 });
  }

  // --- Straßenbrücke: Platte unter Fahrbahn und Gehwegen, je Seite ein Randbalken mit Geländer und Endpfeilern -----
  const Dend = half + K.over; // so weit reicht sie über die Wasserkante auf das Ufer
  // im Rahmen des Stücks läuft die Straße längs z: u-Lage (relativ zur Achse) der Linie lx an der Lage D
  const zOf = (lx, D) => -(XofLx(lx, D) * s + D * c);
  const prismX = (x0, x1, y0, y1, col, o, faces = 'tbio') => {
    // Körper zwischen den Linien lx = x0 und x1 (x0 < x1), schräg mit den Ufern abgeschnitten
    const p = (lx, sg, y) => [lx, y, zOf(lx, sg * Dend)];
    if (faces.includes('t')) quad(p(x0, -1, y1), p(x1, -1, y1), p(x1, 1, y1), p(x0, 1, y1), UP, col, o);
    if (faces.includes('b')) quad(p(x0, -1, y0), p(x1, -1, y0), p(x1, 1, y0), p(x0, 1, y0), [0, -1, 0], col, o);
    if (faces.includes('i')) quad(p(x0, -1, y0), p(x0, 1, y0), p(x0, 1, y1), p(x0, -1, y1), [-1, 0, 0], col, o);
    if (faces.includes('o')) quad(p(x1, -1, y0), p(x1, 1, y0), p(x1, 1, y1), p(x1, -1, y1), [1, 0, 0], col, o);
  };
  // Platte: nur ihre Unterseite ist je zu sehen (oben liegt die Straße, an den Seiten die Balken)
  prismX(-hw - 0.02, hw + 0.02, K.slab, -0.03, DECK, { k: 0.8 }, 'b');
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -hb : hw + 0.02;
    const x1 = side < 0 ? -hw - 0.02 : hb;
    prismX(x0, x1, K.beam[2], K.beam[1], mix(STONE, 0xffffff, 0.12), { g: [0.8, 1] });
    // Stirnseiten der Balken an beiden Ufern
    for (const sg of [-1, 1]) {
      quad([x0, K.beam[2], zOf(x0, sg * Dend)], [x1, K.beam[2], zOf(x1, sg * Dend)], [x1, K.beam[1], zOf(x1, sg * Dend)], [x0, K.beam[1], zOf(x0, sg * Dend)], [0, 0, -sg], STONE, { k: 0.9 });
    }
    // Geländer in der Mitte des Balkens: Pfosten, Handlauf und zwei Stäbe; an den Enden gemauerte Pfeiler mit Kappe
    const xm = (x0 + x1) / 2;
    const zA = zOf(xm, -Dend) - 0.6; // diesseits (größeres z)
    const zB = zOf(xm, Dend) + 0.6;
    const len = zA - zB;
    const y0 = K.beam[1];
    const h = K.rail[0];
    const n = Math.max(2, Math.round(len / K.rail[1]));
    for (let i = 1; i < n; i++) F.box(xm, y0, zA - (len * i) / n, 0.09, h, 0.09, rv.rail);
    F.box(xm, y0 + h, (zA + zB) / 2, 0.13, 0.08, len, mix(rv.rail, 0xffffff, 0.18));
    for (const yy of [0.3, 0.61]) F.box(xm, y0 + yy, (zA + zB) / 2, 0.05, 0.05, len, rv.rail);
    for (const z of [zA + 0.3, zB - 0.3]) {
      // so schmal wie der Balken: zum Gehweg hin steht nichts über
      F.box(xm, K.beam[2], z, K.beam[0] - 0.02, h + 0.22 - K.beam[2] + y0, 0.6, STONE, { g: [0.82, 1] });
      F.box(xm, y0 + h + 0.22, z, K.beam[0] + 0.12, 0.14, 0.76, COPING);
    }
  }
  // Strompfeiler: längs des Flusses unter der ganzen Brückenbreite, oben eine breitere Kappe
  for (const D of pierSpots(rv)) {
    const L = (2 * hb) / c + 2.4;
    b.at(...P((D * s) / c, D, 0), rv.ang, () => {
      F.box(0, yW - 0.8, 0, L, K.beam[2] - 0.45 - (yW - 0.8), K.pier[0], PIER, { g: [0.7, 1], gy: [yW - 0.2, yW + 1.4] });
      F.box(0, K.beam[2] - 0.45, 0, L + 0.5, 0.45 + (K.slab - K.beam[2]), K.pier[0] + 0.5, mix(PIER, 0xffffff, 0.15));
    });
  }

  const group = compose(core, [{ g: b.done({}), x: 0, y: 0, z: 0, ry: 0 }]);
  group.name = 'Fluss ' + rv.name;
  group.position.set(rv.x, 0, -rv.u);
  // das Wasser: ein Band in Stücken, uv = Meter längs und quer (für die Wellen)
  const pos = [];
  const uv = [];
  const idx = [];
  const Dw = half - rv.wall + 0.02;
  for (let i = 0; i < xs.length; i++) {
    for (const D of [-Dw, Dw]) {
      pos.push(...P(xs[i], D, yW));
      uv.push(xs[i], D);
    }
    // gegen den Uhrzeigersinn von oben gesehen: die Vorderseite schaut nach oben
    if (i > 0) idx.push(2 * i - 2, 2 * i + 1, 2 * i - 1, 2 * i - 2, 2 * i, 2 * i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mitUfer(geo, [Dw, K.cope[2] - yW, 0]);
  geo.userData.merged = true;
  const water = new THREE.Mesh(geo, riverWater(core));
  water.name = 'Wasser ' + rv.name;
  water.receiveShadow = true;
  group.add(water);
  for (const m of group.children) m.frustumCulled = false;
  return group;
}
