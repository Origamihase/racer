// Der Stoff der Häuser und Kirchen am Straßenrand (24.12.2026): derselbe matte Putz wie in den Orten (citycore.js matte),
// für Instanzen. Eine Form steht in einem Dorf oft, und kein Haus soll aussehen wie das nächste: Die Farbe der Instanz
// streicht nur die Wände, das Dach ist von Haus zu Haus etwas heller oder dunkler, und nachts brennt in jedem Haus in
// anderen Fenstern Licht, in drei von sieben, so viele und so warm wie in den Orten (citycore.js fensterlicht). Was eine
// Ecke ist, sagt das Attribut fenster (dorfbau.js).
//
// Was ein Haus vom nächsten unterscheidet, hängt an seinem Abstand zur Straße: Der bleibt, auch wenn seine Lage im Netz
// nachrückt (scenery.js REANCHOR, forest.js PropSet) – sonst gingen unterwegs Lichter an und aus.
import * as THREE from 'three';
import { W, weich } from '../../curve.js';
import { ohneWurf } from '../../util.js';
import { patch, soften } from './citycore.js';
import { WAND, DACHTON } from './dorfbau.js';

/** Anteil der Fenster mit Licht (citycore.js LICHT_AN) und so weit schwankt die Helligkeit der Dächer. */
export const LICHT = 3 / 7;
export const DACHSPIEL = 0.1;

const VORN = /* glsl */ `attribute float fenster;
varying float vFenster;
void main() {
  vFenster = fenster < 0.0 ? 1.0 : 0.0;
#ifdef USE_INSTANCING
  float cwHaus = instanceMatrix[3].x * 7.31;
  if (fenster > 0.9) vFenster = step(fract(cwHaus + fenster * 0.618034), ${LICHT.toFixed(4)});
#endif`;
const FARBE = /* glsl */ `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
  if (abs(fenster - ${WAND.toFixed(2)}) > 0.1) vColor.rgb = color * (abs(fenster - ${DACHTON.toFixed(2)}) < 0.1 ? 1.0 + ${DACHSPIEL.toFixed(2)} * (2.0 * fract(cwHaus * 1.7) - 1.0) : 1.0);
#endif`;
const LEUCHTEN = /* glsl */ `#include <emissivemap_fragment>
  if (uLampe > 0.0 && vFenster > 0.5) totalEmissiveRadiance += vec3(1.0, 0.49, 0.155) * (uLampe * (0.50 + diffuseColor.b));`;

let stoff = null;
/** Das Material aller Häuser und Kirchen am Straßenrand (Landstraße, Zubringer, Autobahn): eines, also ein Programm. */
export const dorfStoff = () =>
  (stoff ??= ohneWurf(() =>
    patch(weich(soften(Object.assign(W.lambert({ vertexColors: true }), { shadowSide: THREE.FrontSide })), { aussen: true }), 'dorf', (shader) => {
      shader.vertexShader = shader.vertexShader.replace('void main() {', VORN).replace('#include <color_vertex>', FARBE);
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying float vFenster;\nvoid main() {').replace('#include <emissivemap_fragment>', LEUCHTEN);
    }),
  ));

/** Ein winziges Muster zum Übersetzen beim Start (main/aufwaermen.js): Das erste Dorf kommt oft erst unterwegs. */
export function dorfMuster() {
  const geo = new THREE.BufferGeometry();
  for (const [name, je] of [['position', 3], ['normal', 3], ['color', 3], ['cwForm', 1], ['fenster', 1]]) {
    geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(3 * je).fill(0.01), je));
  }
  const m = new THREE.InstancedMesh(geo, dorfStoff(), 1);
  m.setMatrixAt(0, new THREE.Matrix4());
  m.setColorAt(0, new THREE.Color(1, 1, 1));
  m.receiveShadow = m.castShadow = true;
  return m;
}
