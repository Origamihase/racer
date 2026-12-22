// Autos auf nasser Fahrbahn: Im Regen steht unter jedem Wagen sein verwischtes Spiegelbild, und seine Lichter ziehen
// lange Streifen auf den Betrachter zu. Bis zum 22.12.2026 lag jeder Wagen auf nassem Asphalt wie auf trockenem.
//
// Nichts wird dafür ein zweites Mal gezeichnet. Zwischen Wagen und Auge liegt je Wagen ein flacher Streifen auf der
// Straße, und für jeden seiner Punkte ist bekannt, was sich dort spiegelt: ρ Meter vor dem Wagen, auf dem Weg zum Auge
// (Abstand D, Höhe A), steht im Spiegelbild die Höhe h = A · ρ / (D − ρ). Dort malt der Shader ein einfaches Bild des
// Hecks (oder der Front): Lack, Scheiben, Schatten unter dem Wagen, zwei Lichter. In einer Pfütze (world/road.js) ist
// es scharf, auf dem nur feuchten Asphalt dazwischen verwischt. Alle Wagen zusammen sind ein einziger Zeichenaufruf.
//
// Laternen brauchen keinen Streifen: Ihren Glanz rechnet die nasse Fahrbahn selbst (road.js cwLaternenGlanz). Hier werden
// ihr nur je Bild die nächsten gestellt.
import * as THREE from 'three';
import { CURVE_GLSL, REGENLICHT_GLSL, TAG_GLSL, curvePoint, curveUniforms, sunUniforms, tagUniforms } from '../curve.js';
import { LATERNEN_MAX, nassUniforms, PFUETZEN_GLSL } from '../world/road.js';
import { TROCKEN_MAX } from '../world/dach.js';
import { TROCKEN_GLSL } from '../world/xxl/roadkit.js';
import { LICHT } from '../world/xxl/lichtkarte.js';

const MAX = 40; // so viele Wagen spiegeln sich höchstens, die nächsten
/** Weiter weg liegt das Spiegelbild unter zwei Bildpunkten. */
export const SPIEGEL_WEIT = 170;
const QUER = 2;
const LAENGS = 10;

// Ein Punkt des Streifens: ecke.x quer (-1 … 1 über die Breite des Wagens hinaus), ecke.y längs (0 am Wagen … 1 dort, wo sich
// spiegelt, was über seinem Dach und über dem Ausläufer seiner Lichter ist). Ergebnis: x, z auf der Straße, ρ und D. Er
// liegt auf der Geraden vom Wagen zum Auge.
const ORT_GLSL = /* glsl */ `
vec4 cwSpiegelort( vec3 auge, vec4 ort, vec4 mass, vec2 ecke ) {
  float ende = ort.z + ( auge.z > ort.z ? ort.w : - ort.w );   // das Heck, wenn das Auge hinter dem Wagen ist, sonst die Front
  float D = max( length( auge.xz - vec2( ort.x, ende ) ), 0.5 );
  float A = max( auge.y - ort.y, 0.3 );
  float hoch = max( mass.y * 1.12, 3.6 );
  float rho = ecke.y * D * hoch / ( A + hoch );
  vec2 p = mix( vec2( ort.x + ecke.x * mass.x * 1.25, ende ), auge.xz, rho / D );
  return vec4( p, rho, D );
}`;
// Der Blick läuft gerade, auch wenn die Straße sich biegt: Den Punkt p (x, z der geraden Welt) so verschieben, dass er
// gebogen bei ziel liegt. Sonst stünde das Spiegelbild in einer Kurve schräg neben dem Wagen statt unter ihm.
// cwGebogen: gebogene Lage von p und die Richtung quer zur Straße dort.
const GERADE_GLSL = /* glsl */ `
vec4 cwGebogen( vec2 p ) {
  vec2 Q; float th; float Y; float k; float dk; float xr; float g; float fx; float fk; float hx; float hk;
  cwSample( - p.y, Q, th, Y, k, dk, xr, g );
  vec2 quer = vec2( cos( th ), - sin( th ) );
  return vec4( Q + cwOffset( p.x, k, xr, fx, fk, hx, hk ) * quer, quer );
}
vec2 cwGeradeaus( vec2 p, vec2 ziel ) {
  for ( int i = 0; i < 2; i++ ) {
    vec4 q = cwGebogen( p );
    vec2 e = ziel - q.xy;
    p += vec2( dot( e, q.zw ), dot( e, vec2( - q.w, q.z ) ) );
  }
  return p;
}`;
const VERT = /* glsl */ `
attribute vec4 aOrt;    // Mitte quer, Höhe der Fahrbahn, Mitte längs, halbe Länge
attribute vec4 aMass;   // halbe Breite, Höhe, Stärke, Fahrtrichtung (1 wie der eigene Wagen, -1 entgegen)
attribute vec4 aFarbe;  // Lack, bremst
uniform float uNassS;
varying vec4 vBild;     // quer von der Wagenmitte, ρ, D, A
varying vec4 vMass;
varying vec4 vFarbe;
varying vec2 vNass;
varying vec3 vLicht;
#include <fog_pars_vertex>
${ORT_GLSL}
${GERADE_GLSL}
void main() {
  vec3 auge = cameraPosition;
  vec4 p = cwSpiegelort( auge, aOrt, aMass, position.xy );
  float seite = auge.z > aOrt.z ? 1.0 : -1.0;
  p.xy = cwGeradeaus( p.xy, mix( cwGebogen( vec2( aOrt.x + position.x * aMass.x * 1.25, aOrt.z + seite * aOrt.w ) ).xy, auge.xz, p.z / p.w ) );
  vBild = vec4( position.x * aMass.x * 1.25, p.z, p.w, max( auge.y - aOrt.y, 0.3 ) );
  vMass = aMass;
  // von der Seite gesehen passt das Bild des Hecks nicht: dort läuft es aus
  float hin = seite * ( auge.z - aOrt.z ) - aOrt.w;
  vMass.z *= smoothstep( 0.35, 0.8, hin / p.w ) * smoothstep( 0.0, 0.6, hin );
  vMass.w *= seite;                                    // 1: Heck, -1: Front
  vFarbe = aFarbe;
  vNass = vec2( p.x, uNassS - p.y );
  vec4 w = curveWorld( vec4( p.x, aOrt.y + 0.012, p.y, 1.0 ) );
  vLicht = cwTag( w.xyz );
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
// Farbe (schon mit der Deckung malgenommen) und Deckung des Spiegelbilds. pf: Pfütze 0 … 1, uneben: Versatz durch die
// Haut des Wassers −0,5 … 0,5, nass: Nässe, an: so hell sind die Scheinwerfer
const BILD_GLSL = /* glsl */ `
vec4 cwSpiegelbild( vec4 bild, vec4 mass, vec4 lack, vec3 tag, float pf, float uneben, float nass, float an ) {
  float rest = max( bild.z - bild.y, 0.2 );
  float h = bild.w * bild.y / rest;                    // diese Höhe des Wagens spiegelt sich hier
  float X = bild.x + uneben * mix( 0.5, 0.16, pf ) * min( h, 1.5 );
  float x = abs( X ) / mass.x;
  float y = h / mass.y;
  float lkw = step( 2.6, mass.y );
  float weich = mix( 0.22, 0.07, pf ) * ( 0.4 + y );
  // Umriss: Karosserie, darüber schmaler das Dach (Lkw: gerade hoch)
  float breit = mix( mix( 0.97, 0.74, smoothstep( 0.52, 0.72, y ) ), 0.97, lkw );
  float form = ( 1.0 - smoothstep( breit - weich, breit + weich, x ) ) * ( 1.0 - smoothstep( 1.0 - weich, 1.0 + weich, y ) );
  // Lack, Scheibe, unten der Schatten unter dem Wagen
  float scheibe = ( 1.0 - lkw ) * smoothstep( 0.56, 0.56 + weich, y ) * ( 1.0 - smoothstep( 0.9 - weich, 0.95, y ) ) * ( 1.0 - smoothstep( 0.6, 0.72, x ) );
  vec3 farbe = mix( lack.rgb, vec3( 0.03, 0.045, 0.07 ), scheibe ) * ( smoothstep( 0.1, 0.32, h ) * 0.8 + 0.02 ) * 0.42 * tag;
  // Lichter: hinten rot (heller beim Bremsen), vorn weiß, sobald die Scheinwerfer an sind; auf nur feuchtem Asphalt lang
  // gezogen, in der Pfütze klar
  float hl = mix( 0.6 * mass.y, 0.95, lkw );
  vec2 q = vec2( ( abs( X ) - 0.76 * mass.x ) / mix( 0.24, 0.17, pf ), ( h - hl ) / ( h < hl ? mix( 0.42, 0.16, pf ) : mix( 1.15, 0.24, pf ) ) );
  vec3 licht = mass.w > 0.0 ? vec3( 1.0, 0.05, 0.03 ) * mix( 0.75, 2.6, lack.a ) : vec3( 1.0, 0.95, 0.85 ) * ( 2.6 * an );
  // je flacher der Blick, desto mehr spiegelt das Wasser
  float F = 1.0 - bild.w / length( vec2( bild.w, rest ) );
  F = 0.06 + 0.94 * F * F * F * F;
  float k = mass.z * nass * smoothstep( 0.0, 0.12, bild.y ) * mix( 0.62, 1.0, pf );
  return vec4( ( farbe * form * F + licht * exp( - dot( q, q ) ) * max( F, 0.16 ) ) * k, form * F * k );
}`;
const FRAG = /* glsl */ `
uniform sampler2D uCloudTex;
uniform float uLampe;
uniform float uNassS;
varying vec4 vBild;
varying vec4 vMass;
varying vec4 vFarbe;
varying vec2 vNass;
varying vec3 vLicht;
#include <common>
#include <fog_pars_fragment>
${PFUETZEN_GLSL}
${TROCKEN_GLSL}
${BILD_GLSL}
void main() {
  float uneben = texture2D( uCloudTex, vNass * vec2( 0.9, 0.35 ) ).g - 0.5;
  gl_FragColor = cwSpiegelbild( vBild, vMass, vFarbe, vLicht, cwPfuetze( vNass ), uneben, uNass, max( uLampe, ${REGENLICHT_GLSL} ) );
  gl_FragColor *= 1.0 - cwTrocken( vec2( vNass.y - uNassS, vNass.x ) );
  #ifdef USE_FOG
    gl_FragColor *= 1.0 - smoothstep( fogNear, fogFar, vFogDepth );
  #endif
}`;
/** (für den Prüfstand: die Formeln, wie sie auf der Grafikkarte laufen) */
export const SPIEGEL_GLSL = ORT_GLSL + GERADE_GLSL + BILD_GLSL;

const P = new THREE.Vector3();
const LATERNEN = Array.from({ length: LATERNEN_MAX }, () => ({ x: 0, y: 0, d: 0, kraft: 0 }));
nassUniforms.uLaternenFarbe.value.setRGB(...LICHT.laterne.farbe);
/** Einmal je Bild: der nassen Fahrbahn die Laternen in der Nähe stellen (licht: xxl.licht, lichtkarte.js). Am Tag und trocken keine. */
export function laternenSpiegeln(licht) {
  const n = sunUniforms.uNass.value > 0.02 && sunUniforms.uLampe.value > 0 ? licht.laternen(LATERNEN, 40, SPIEGEL_WEIT) : 0;
  for (let i = 0; i < n; i++) {
    const { x, y, d, kraft } = LATERNEN[i];
    curvePoint(P.set(x, y, -d));
    // (ganz fern läuft sie aus, statt in einem Bild zu erscheinen)
    nassUniforms.uLaternen.value[i].set(P.x, P.y, P.z, kraft * sunUniforms.uLampe.value * Math.min(1, (SPIEGEL_WEIT - d) / 30));
  }
  nassUniforms.uLaternenN.value = n;
}

export class Spiegelungen {
  /** trocken: { uTrocken } der Fahrbahn (roadkit.js), unter diesen Dächern spiegelt nichts */
  constructor(trocken = { uTrocken: { value: Array.from({ length: TROCKEN_MAX }, () => new THREE.Vector4(1e5, 1e5, 0, 0)) } }) {
    const pos = [];
    const idx = [];
    for (let j = 0; j <= LAENGS; j++) for (let i = 0; i <= QUER; i++) pos.push((2 * i) / QUER - 1, j / LAENGS, 0);
    for (let j = 0; j < LAENGS; j++) {
      for (let i = 0; i < QUER; i++) {
        const a = j * (QUER + 1) + i;
        idx.push(a, a + 1, a + QUER + 2, a, a + QUER + 2, a + QUER + 1);
      }
    }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.werte = {};
    for (const n of ['aOrt', 'aMass', 'aFarbe']) {
      const at = (this.werte[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4));
      at.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(n, at);
    }
    g.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...nassUniforms, ...tagUniforms(), ...trocken,
        uCurve: curveUniforms.uCurve, uCloudTex: sunUniforms.uCloudTex,
      },
      vertexShader: CURVE_GLSL + TAG_GLSL + VERT,
      fragmentShader: FRAG,
      fog: true,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -6,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.name = 'Spiegelungen';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1;
    this.mesh.visible = false;
    this.n = 0;
    this.c = new THREE.Color();
  }

  leeren() {
    this.n = 0;
  }

  /**
   * Ein Wagen: x quer, y Höhe der Fahrbahn, z längs (Kamera-Raum der Welt), yaw (0: fährt wie der eigene), Maße, Lack
   * 0xrrggbb, brems: bremst er gerade; k: Stärke 0 … 1.
   */
  wagen(x, y, z, yaw, len, breit, hoch, farbe, brems, k = 1) {
    const vor = Math.cos(yaw);
    if (k <= 0.01 || Math.abs(vor) < 0.8 || Math.abs(z) > SPIEGEL_WEIT) return;
    const { aOrt, aMass, aFarbe } = this.werte;
    let i = this.n;
    if (i < MAX) this.n++;
    else {
      // mehr Wagen als Platz: Der fernste macht ihn frei. Der eigene (bei z = 0) kommt so immer hinein, obwohl er zuletzt
      // gemeldet wird: Im dichten Verkehr stand er von außen gesehen ohne Spiegelbild da
      const weit = (j) => Math.abs(aOrt.array[j * 4 + 2]);
      i = 0;
      for (let j = 1; j < MAX; j++) if (weit(j) > weit(i)) i = j;
      if (weit(i) <= Math.abs(z)) return;
    }
    i *= 4;
    aOrt.array.set([x, y, z, len / 2], i);
    aMass.array.set([breit / 2, hoch, k, Math.sign(vor)], i);
    this.c.setHex(farbe);
    aFarbe.array.set([this.c.r, this.c.g, this.c.b, brems ? 1 : 0], i);
  }

  fertig() {
    this.mesh.visible = this.n > 0;
    this.mesh.geometry.instanceCount = this.n;
    if (this.n) for (const at of Object.values(this.werte)) at.needsUpdate = true;
  }
}
