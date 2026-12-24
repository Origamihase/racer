// Stadt-Baukasten, Teil Plüsch: der Stoff, aus dem die Menschen und Hunde der Orte sind (23.12.2026, Michael: „Menschliche und
// tierische NPCs sollen mehr nach Plüsch aussehen“). Vorbild ist Mini Adam (models/plushMaterial.js): Das Licht greift weich um
// die Form, streifend gesehen leuchtet der Flor hell auf, der Stoff ist gekörnt und in den Nähten eingezogen, daneben läuft
// eine Reihe heller Stiche.
//
// Eigenes Material statt des matten der Häuser, denn der Shader der Häuser füllt in einem Ort das halbe Bild: Was hier
// dazukommt, rechnet nur auf den paar Bildpunkten, auf denen jemand steht. Es bleibt eine Lambert-Fläche ohne neue Textur
// (der Flor kommt aus dem grünen Kanal der Wolkenkarte, wie das Laub), ohne Durchsicht und ohne weiteren Durchgang.
//
// Zwei Werte je Ecke sagen, wie der Stoff liegt (figur.js stoffe):
//   cwStoff  Ort im geraden Stand (m, mal 1 / WEITE) – das Muster haftet am Stoff und schwimmt nicht, wenn jemand geht –
//            und wie stark der Flor ist (0 glatt: Augen, Knöpfe … 1 Fell)
//   cwNaht   Lauf rundum, Abstand zur Ringnaht, Abstand zur Längsnaht (m, mal 1 / NAHT.weite; ab NAHT.keine gibt es dort keine).
//            Neben der Längsnaht hat er zu beiden Seiten verschiedene Vorzeichen: So darf sie zwischen zwei Ecken laufen
import * as THREE from 'three';
import { sunUniforms } from '../../curve.js';

export const PLUESCH = {
  wrap: 0.38, // so weit greift das Licht um die Form (Mini Adam: ebenso)
  rand: 1.0, // Stärke des hellen Flors an den Rändern
  korn: 0.36, // so stark färbt der Flor hell und dunkel
  tief: 0.003, // so tief (m) liegt der Flor für das Licht
  dicht: 2.0, // Wiederholungen des Musters je Meter
  fuss: 0.24, // Kontakt-AO am Fuß (curve.js WEICH)
  frei: 0.45, // so weit (m) zur Sonne hin versetzt wird der Schatten abgefragt
};
/** Naht (m): halbe Breite der Rille, Abstand der Stiche von ihr, ihre halbe Dicke, Abstand von Stich zu Stich, Anteil des Fadens. */
export const NAHT = { weite: 2, keine: 1, rille: 0.007, reihe: 0.024, dick: 0.0042, takt: 0.036, faden: 0.62, tief: 0.012 };
/** Größte Länge (m), die cwStoff fasst. */
export const WEITE = 4;

const f = (v) => v.toFixed(4);
const VERT = /* glsl */ `#define CW_PLUESCH
#define CW_WEICH_AUSSEN
const float cwWeich = 1.0;
attribute vec4 cwStoff;
attribute vec4 cwNaht;
varying vec3 vPlOrt;
varying vec2 vPl;
varying vec3 vPlNaht;
`;
// vPlOrt: Ort des Musters, vPl: Flor und Höhe über dem Fuß (Bandbreiten von 9 cm), vPlNaht: Lauf rundum, Abstand zur Ringnaht
// und zur Längsnaht (deren Stiche laufen mit der Höhe)
const VERT_BEGIN = /* glsl */ `
vPlOrt = cwStoff.xyz * ${f(WEITE * PLUESCH.dicht)};
vPl = vec2( cwStoff.w, cwStoff.y * ${f(WEITE / 0.09)} );
vPlNaht = cwNaht.xyz * ${f(NAHT.weite)};
`;
// Der eigene Schatten entfällt: Ein Punkt der Schattenkarte ist so groß wie ein Arm dick, am Ellbogen standen davon kantige
// Flecken. Was mehr als eine Körperdicke entfernt ist (Haus, Baum, Nachbar), wirft wie überall seinen Schatten.
const SCHATTEN = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
worldPosition.xyz -= ${f(PLUESCH.frei)} * normalize( vec3( directionalShadowMatrix[ 0 ][ 0 ].z, directionalShadowMatrix[ 0 ][ 1 ].z, directionalShadowMatrix[ 0 ][ 2 ].z ) );
#endif
`;
const FRAG = /* glsl */ `#define CW_PLUESCH
varying vec3 vPlOrt;
varying vec2 vPl;
varying vec3 vPlNaht;
`;
const FRAG_PARS = /* glsl */ `
float plHoch = 0.0; // Höhe des Stoffs (m) an dieser Stelle: Flor, Rille und Stiche
vec3 plRandFarbe = vec3( 0.0 );
float plRand( vec3 n, vec3 v ) {
  float q = 1.0 - saturate( dot( n, v ) );
  return ${f(PLUESCH.rand)} * q * q * sqrt( q );
}
// Anteil des Bildpunkts (Breite w), den ein Strich der halben Dicke h im Abstand x bedeckt
float plStrich( float x, float h, float w ) {
  return saturate( ( h - x ) / w + 0.5 ) * min( 1.0, 2.0 * h / w );
}
// Stiche längs der Naht; wo sie kleiner werden als ein Bildpunkt, bleibt ihr Mittel
float plStich( float lauf, float w ) {
  float t = abs( fract( lauf * ${f(1 / NAHT.takt)} ) - 0.5 );
  float weich = max( w * ${f(1 / NAHT.takt)}, 0.02 );
  return mix( 1.0 - smoothstep( ${f(NAHT.faden / 2)} - 0.5 * weich, ${f(NAHT.faden / 2)} + 0.5 * weich, t ), ${f(NAHT.faden)}, saturate( weich * 2.0 - 0.6 ) );
}
`;
const FRAG_FARBE = /* glsl */ `
{
  // Flor: dieselbe Struktur wie auf Laub und Putz, viel feiner und am Stoff fest (von drei Seiten, siehe curve.js WEICH_FUSS)
  vec3 plA = abs( cross( dFdx( vPlOrt ), dFdy( vPlOrt ) ) );
  plA /= max( plA.x + plA.y + plA.z, 1e-20 );
  plA *= plA;
  float plS = plA.x + plA.y + plA.z;
  float flor = plS > 0.0 ? ( texture2D( uCloudTex, vPlOrt.zy ).g * plA.x + texture2D( uCloudTex, vPlOrt.xz + 0.37 ).g * plA.y
    + texture2D( uCloudTex, vPlOrt.xy + 0.71 ).g * plA.z ) / plS - 0.5 : 0.0;
  flor *= vPl.x;
  // Nähte: eine eingezogene Rille, daneben die Stiche
  vec3 plW = max( fwidth( vPlNaht ), vec3( 1e-4 ) );
  float plY = vPlOrt.y * ${f(1 / PLUESCH.dicht)};
  float rille = max( plStrich( vPlNaht.y, ${f(NAHT.rille)}, plW.y ), plStrich( abs( vPlNaht.z ), ${f(NAHT.rille)}, plW.z ) );
  float stich = max( plStrich( abs( vPlNaht.y - ${f(NAHT.reihe)} ), ${f(NAHT.dick)}, plW.y ) * plStich( vPlNaht.x, plW.x ),
    plStrich( abs( vPlNaht.z - ${f(NAHT.reihe)} ), ${f(NAHT.dick)}, plW.z ) * plStich( plY, max( fwidth( plY ), 1e-4 ) ) );
  plHoch = flor * ${f(PLUESCH.tief)} - rille * ${f(NAHT.tief)} + stich * 0.004;
  float hell = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  diffuseColor.rgb *= ( 1.0 + flor * ${f(PLUESCH.korn)} ) * ( 1.0 - 0.45 * rille );
  // (heller Faden auf dunklem Stoff, dunkler auf hellem)
  vec3 faden = mix( diffuseColor.rgb * 0.75 + 0.16, diffuseColor.rgb * 0.55, smoothstep( 0.22, 0.42, hell ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, faden, stich * 0.8 );
  if ( vPl.y < 1.0 ) {
    float plF = 1.0 - smoothstep( 0.0, 1.0, vPl.y );
    diffuseColor.rgb *= 1.0 - ${f(PLUESCH.fuss)} * plF * plF;
  }
  plRandFarbe = ( diffuseColor.rgb * 0.55 + dot( diffuseColor.rgb, vec3( 0.2 ) ) + vec3( 0.036, 0.037, 0.042 ) ) * saturate( vPl.x * 2.0 );
}
`;
const FRAG_NORMALE = /* glsl */ `
{
  // Flor und Nähte im Licht (an Umrissen springt die Höhe von Bildpunkt zu Bildpunkt, dort nicht)
  vec3 plX = dFdx( - vViewPosition );
  vec3 plY = dFdy( - vViewPosition );
  vec3 r1 = cross( plY, normal );
  vec3 r2 = cross( normal, plX );
  float det = dot( plX, r1 );
  float k = smoothstep( 0.05, 0.35, saturate( dot( normal, normalize( vViewPosition ) ) ) );
  vec3 grad = sign( det ) * ( dFdx( plHoch ) * r1 + dFdy( plHoch ) * r2 );
  normal = normalize( abs( det ) * normal - k * grad + normal * 1e-12 );
}
`;
const LICHT = FRAG_PARS + /* glsl */ `
void RE_Direct_Pluesch( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float plD = dot( geometryNormal, directLight.direction );
	reflectedLight.directDiffuse += ( saturate( ( plD + ${f(PLUESCH.wrap)} ) / ${f(1 + PLUESCH.wrap)} ) * directLight.color ) * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directDiffuse += directLight.color * plRandFarbe * ( plRand( geometryNormal, geometryViewDir ) * saturate( plD * 0.5 + 0.62 ) * ( 0.55 + 0.75 * saturate( - dot( directLight.direction, geometryViewDir ) ) ) * RECIPROCAL_PI );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Pluesch
`;
const LICHT_ENDE = /* glsl */ `
reflectedLight.indirectDiffuse += irradiance * plRandFarbe * ( plRand( geometryNormal, geometryViewDir ) * RECIPROCAL_PI );
`;

const B_VERT = '#include <begin_vertex>';
const B_SCHATTEN = '#include <shadowmap_vertex>';
const B_PARS = '#include <lights_lambert_pars_fragment>';
const B_FARBE = '#include <color_fragment>';
const B_NORMALE = '#include <normal_fragment_maps>';
const B_ENDE = '#include <lights_fragment_end>';
{
  const L = THREE.ShaderLib.lambert;
  if (!L.vertexShader.includes(B_VERT) || !L.vertexShader.includes(B_SCHATTEN) || [B_PARS, B_FARBE, B_NORMALE, B_ENDE].some((b) => !L.fragmentShader.includes(b))) throw new Error('pluesch.js: three.js hat den Lambert-Shader geändert');
}

/** Macht ein Lambert-Material der Welt (curve.js W.lambert) zu Plüsch. */
export function pluesch(material) {
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.uniforms.uCloudTex = sunUniforms.uCloudTex;
    shader.vertexShader = VERT + shader.vertexShader.replace(B_VERT, B_VERT + VERT_BEGIN).replace(B_SCHATTEN, SCHATTEN + B_SCHATTEN);
    shader.fragmentShader = FRAG + shader.fragmentShader.replace(B_PARS, B_PARS + LICHT).replace(B_FARBE, B_FARBE + FRAG_FARBE)
      .replace(B_NORMALE, B_NORMALE + FRAG_NORMALE).replace(B_ENDE, B_ENDE + LICHT_ENDE);
  };
  material.customProgramCacheKey = () => key.call(material) + '|pluesch';
  return material;
}
