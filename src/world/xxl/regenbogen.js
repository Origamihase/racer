// Der Regenbogen im Sprühnebel eines Brunnens (BrunnenTV, game/wertung.js): „Regenbogen! … Schön, Brunnen und
// Regenbogen!“ (Holstenwall, Hamburg 2017) und an der Alsterfontäne 2022. Zeigt die Wertung einen Regenbogen, steht er
// die ganze Folge über im Bild – sonst sagt sie keinen (Regel des Besitzers: Gesagt wird nur, was zu sehen ist).
// Ein halber Ring über dem Becken, so groß wie der höchste Strahl hoch ist, immer zur Kamera gedreht (nur um die
// Senkrechte, der Bogen bleibt stehen): außen Rot, innen Violett, weich an den Rändern und zu den Enden hin, dahinter
// scheint alles durch. Das Becken verdeckt seinen Fuß, als stiege er aus dem Wasser.
import * as THREE from 'three';

/** So viel Meter näher je Meter neben der Mitte (VERT). */
export const VOR = 1.2;

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  // Zu den Seiten hin gilt er als so viel näher an der Kamera, wie er dort neben dem Becken steht (nur für die Tiefe, im
  // Bild bleibt er, wo er ist). Sonst steckte er, schräg gesehen, seitlich in der Rückwand eines Brunnens und endete dort
  // an einer senkrechten Kante (Höchster Frosch in Gelnhausen, 2.1.2027)
  float weg = length(p.xyz);
  vec4 nah = projectionMatrix * vec4(p.xyz * (1.0 - min(VOR * abs(position.x), 0.5 * weg) / weg), 1.0);
  gl_Position.z = nah.z / nah.w * gl_Position.w;
}`;

// u: quer über das Band (0 innen … 1 außen), v: entlang des Bogens (0 … 1)
const FRAG = /* glsl */ `
uniform float uAlpha;
varying vec2 vUv;
vec3 spectrum(float x) {
  // innen Violett, Blau, Grün, Gelb, Orange, außen Rot
  vec3 c = mix(vec3(0.55, 0.35, 1.0), vec3(0.25, 0.55, 1.0), smoothstep(0.0, 0.2, x));
  c = mix(c, vec3(0.3, 0.9, 0.45), smoothstep(0.2, 0.4, x));
  c = mix(c, vec3(1.0, 0.92, 0.3), smoothstep(0.4, 0.6, x));
  c = mix(c, vec3(1.0, 0.6, 0.2), smoothstep(0.6, 0.8, x));
  return mix(c, vec3(1.0, 0.25, 0.25), smoothstep(0.8, 1.0, x));
}
void main() {
  float edge = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
  float ends = smoothstep(0.0, 0.16, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
  gl_FragColor = vec4(spectrum(vUv.x), uAlpha * edge * ends);
}`;

/** Halber Ring vom Radius r (Mitte des Bands), Breite w, in der Ebene x/y (Bogen nach oben). */
function arcGeometry(r, w, seg = 48) {
  const P = [];
  const UV = [];
  const idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    P.push(c * (r - w / 2), s * (r - w / 2), 0, c * (r + w / 2), s * (r + w / 2), 0);
    UV.push(0, i / seg, 1, i / seg);
    if (i < seg) {
      const q = i * 2;
      idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  g.setIndex(idx);
  return g;
}

/** Wie groß der Bogen über einem Brunnen ist, dessen höchster Strahl top Meter hoch steht (Radius, Bandbreite). */
export function bogenMass(top) {
  const r = Math.min(9, Math.max(1.8, 0.8 * top));
  return { r, w: Math.max(0.4, r * 0.26) };
}

/** Ein Regenbogen (Mesh) für einen Brunnen mit Strahl bis top Meter; set(alpha) blendet ihn ein und aus. */
export function makeRegenbogen(top) {
  const { r, w } = bogenMass(top);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 } },
    vertexShader: VERT.replace('VOR', VOR.toFixed(1)),
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(arcGeometry(r, w), mat);
  mesh.name = 'Regenbogen';
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  mesh.userData.set = (a) => {
    mat.uniforms.uAlpha.value = a;
    mesh.visible = a > 0.001;
  };
  mesh.userData.dispose = () => {
    mesh.geometry.dispose();
    mat.dispose();
  };
  return mesh;
}
