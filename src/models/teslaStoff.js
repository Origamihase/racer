// Materialien der Außenhaut des Tesla. Alles Unlackierte steckt in einem Netz und einem Material: Farbe, Rauheit und
// Metall stehen an den Ecken (ein Zeichenaufruf statt einem je Stoff). Ebenso alle Leuchten: Jede Ecke sagt, zu welchem
// Licht sie gehört, geschaltet wird über vier Stärken.
import * as THREE from 'three';
import { W, LICHTKARTE } from '../curve.js';
import { SPIEGELUNG_NACHT } from '../game/tageszeit.js';

/** Stoffe: Farbe (linear), Rauheit, Metall, Anteil der Spiegelung (in Höhlungen kommt wenig Himmel an). */
export const STOFF = {
  hohl: [0.0022, 0.0023, 0.0026, 0.95, 0, 0.18],
  matt: [0.004, 0.0041, 0.0045, 0.86, 0, 0.45],
  kunststoff: [0.007, 0.0072, 0.0078, 0.58, 0, 0.7],
  glanz: [0.0022, 0.0023, 0.0027, 0.1, 0, 1],
  leiste: [0.0035, 0.0036, 0.004, 0.45, 0, 0.8],
  fuge: [0.0004, 0.0004, 0.0005, 0.95, 0, 0.1],
  rand: [0.0004, 0.0004, 0.0006, 0.95, 0, 0.1],
  griff: [0.016, 0.0165, 0.018, 0.34, 0.7, 1],
  gehaeuse: [0.01, 0.0105, 0.012, 0.28, 0.4, 0.6],
  chrom: [0.42, 0.44, 0.47, 0.16, 1, 1],
  felge: [0.075, 0.078, 0.086, 0.36, 0.8, 1],
  flanke: [0.014, 0.0145, 0.016, 0.7, 0.3, 0.15],
  horn: [0.3, 0.305, 0.32, 0.26, 1, 1],
  scheibe: [0.07, 0.07, 0.073, 0.45, 0.9, 0.5],
  gummi: [0.0065, 0.0065, 0.007, 0.9, 0, 0.6],
};
// Leuchten: Farbe (linear), dann der Anteil an Tagfahrlicht, Abblendlicht, Rück- und Rückfahrlicht; ein negativer Anteil
// am Rückfahrlicht ist ein Blinker (vorn blinkt das Band des Tagfahrlichts selbst, wie beim echten Wagen)
export const LICHT = {
  linse: [0.012, 0.016, 0.022, 0, 1, 0, 0],
  tag: [0.6, 0.66, 0.74, 1, 0, 0, 0],
  rot: [0.09, 0.0025, 0.0025, 0, 0, 1, 0],
  weiss: [0.26, 0.27, 0.285, 0, 0, 0, 1],
  nebel: [0.02, 0.022, 0.027, 0, 0, 0, 0],
  blinker: [0.13, 0.05, 0.012, 0, 0, 0, -1],
};
/** Takt der Blinker (Hz), derselbe wie bei den Wagen im Verkehr (vehicles.js LIGHTS.blinkHz). */
export const BLINK_HZ = 1.45;

/** Shader eines gebogenen Materials ergänzen: vert und frag bekommen den Quelltext und geben ihn geändert zurück. */
function ergaenzt(m, schluessel, uniforms, vert, frag) {
  const gebogen = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    gebogen.call(m, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vert(shader.vertexShader);
    shader.fragmentShader = frag(shader.fragmentShader);
  };
  m.customProgramCacheKey = () => `curved-world|${schluessel}`;
  return m;
}
const nach = (s, zeile, dazu) => {
  if (!s.includes(zeile)) throw new Error(`teslaStoff.js: ${zeile} fehlt im Shader von three.js`);
  return s.replace(zeile, `${zeile}\n${dazu}`);
};

// Das Umgebungsbild kennt nur Himmel und Boden. Auf schwarzem Lack sähe man deshalb überall Himmel, er wirkte grau. Hier
// kommt dazu, was wirklich ringsum steht: eine Reihe aus Bäumen und Häusern auf beiden Seiten der Straße (sie zieht beim
// Fahren an den Türen vorbei, uUmWeg in Metern) und unten der Schatten des Wagens.
// cwReihe: Weg des Strahls r vom Punkt p (vom Wagen uUmOrt aus) bis zu dieser Reihe; links und rechts gehen dort ineinander
// über, wo r genau längs zeigt. cwUmfeld: x Anteil des Umgebungsbilds, der aus Richtung r ankommt, y wie viel davon Bäume
// und Häuser sind (grau statt himmelblau). cwNachts: was dort die Laternen und Fenster beleuchten (curve.js LICHTKARTE),
// unten Straße und Gehsteig, darüber Hauswand und Kronen. p ist dafür der Punkt in der Welt.
// boden: Straße und Pflaster sind heller als der Boden im Umgebungsbild (sky.js ENV_GROUND), schatten: dicht am Wagen.
// flach (0 bis 1, cwFlach): Haube, Dach und Deckel liegen fast waagrecht und zeigen den Himmel. Ragte dort eine einzelne
// Baumkrone hinein, stand sie als brauner Fleck mitten im Lack: Für sie ist die Reihe nur so hoch wie eine Hecke.
const UMFELD = { abstand: 9, hoehe: 4.4, hecke: 0.9, hell: 0.3, boden: 1.5, schatten: 0.5, runde: 120, nachts: 0.8 };
const K = LICHTKARTE;
const z = (v) => v.toFixed(2);
const UMFELD_GLSL = /* glsl */ `
uniform float uUmWeg;
uniform vec3 uUmOrt;
uniform vec3 uUmHimmel;
float cwReihe(vec3 p, vec3 r) {
  return (${z(UMFELD.abstand)} - p.x * r.x / (abs(r.x) + 0.12)) / max(abs(r.x), 0.08);
}
float cwFlach(float hinauf) {
  return smoothstep(0.8, 0.94, hinauf);
}
vec2 cwUmfeld(vec3 p, vec3 r, float t, float flach) {
  float unten = mix(${z(UMFELD.schatten)}, 1.0, smoothstep(0.05, 1.7, p.y / max(-r.y, 0.02) * length(r.xz)));
  float a = (p.z + r.z * t - uUmWeg) * ${((2 * Math.PI) / UMFELD.runde).toFixed(6)};
  float h = ${z(UMFELD.hoehe)} + (1.5 * sin(3.0 * a + 1.0) + 1.1 * sin(7.0 * a) + 0.7 * sin(13.0 * a + 2.0)) / (1.0 + t * t * 0.002);
  h = mix(h, ${z(UMFELD.hecke)}, flach);
  float frei = smoothstep(h - 0.7, h + 0.7, p.y + r.y * t);
  float hoch = smoothstep(-0.07, 0.05, r.y);
  return vec2(mix(unten * ${z(UMFELD.boden)}, mix(${z(UMFELD.hell)}, 1.0, frei), hoch), hoch * (1.0 - frei));
}
vec3 cwNachts(vec3 p, vec3 r, float t) {
  vec3 o = p + r * (r.y < 0.0 ? min(t, p.y / max(-r.y, 0.02)) : t);
  vec2 q = (vec2(${z(-K.x0)}, ${z(K.hinten)}) + vec2(1.0, -1.0) * o.xz) / vec2(${z(K.breit)}, ${z(K.lang)});
  if (uLampe <= 0.0 || q.x <= 0.0 || q.x >= 1.0 || q.y <= 0.0 || q.y >= 1.0) return vec3(0.0);
  vec4 k = textureLod(uLichtTex, vec2(q.x, q.y + uLichtRing), 0.0);
  return k.rgb * k.rgb * (uLampe * ${z(UMFELD.nachts)} * (1.0 - smoothstep(0.25, 1.0, o.y / max(k.a * ${z(K.hoch)}, 0.1))));
}
vec3 cwSpiegelbild(vec3 himmel, vec2 u, vec3 nachts) {
  return u.x * uUmHimmel * mix(himmel, dot(himmel, vec3(0.3, 0.5, 0.2)) * vec3(1.05, 1.0, 0.9), u.y) + nachts;
}
`;
/**
 * Werte dafür, gemeinsam für alle Materialien eines Wagens: ort ist sein Platz in der Welt, uUmWeg setzt fahre(), uUmHimmel
 * nachthimmel().
 */
export const umfeld = (ort) => ({ uUmWeg: { value: 0 }, uUmOrt: { value: ort }, uUmHimmel: { value: new THREE.Vector3(1, 1, 1) } });
/** Gefahrener Weg s (m): Die Bäume und Häuser im Lack ziehen vorbei. */
export function fahre(u, s) {
  u.uUmWeg.value = s % UMFELD.runde;
}
/**
 * Nachthimmel im Lack: nacht 0 am Tag … 1 (game/tageszeit.js). Nachts verliert das Umgebungsbild viel mehr als das Licht auf
 * der Straße (SPIEGELUNG_NACHT). Ohne Laternen war der schwarze Wagen dort nur ein Fleck ohne Form. MOND: Um Mitternacht
 * spiegelt er so viel mehr vom Himmel (rot, grün, blau). Dahin wird es gleichmäßig dunkler, in der Dämmerung nie heller.
 */
const MOND = new THREE.Vector3(2.4, 3.1, 3.9);
export function nachthimmel(u, nacht) {
  const rest = SPIEGELUNG_NACHT * nacht;
  u.uUmHimmel.value.setScalar(1).lerp(MOND, rest / (1 - nacht + rest));
}
const vorMain = (f, dazu) => f.replace('void main() {', `${dazu}void main() {`);
const spiegelt = (f) => vorMain(nach(f, '#include <lights_fragment_maps>', `{
  vec3 umR = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
  float umT = cwReihe(vCwGerade - uUmOrt, umR);
  vec2 um = cwUmfeld(vCwGerade - uUmOrt, umR, umT, cwFlach(dot(normal, viewMatrix[1].xyz)));
  vec3 umN = cwNachts(vCwGerade, umR, umT);
  radiance = cwSpiegelbild(radiance, um, umN);
  #ifdef USE_CLEARCOAT
    clearcoatRadiance = cwSpiegelbild(clearcoatRadiance, um, umN);
  #endif
}`), UMFELD_GLSL);

/** Lack und Glas des Wagens: Umgebungsbild mit Bäumen und Häusern am Straßenrand (cwUmfeld). */
export const lackMaterial = (werte, u) => ergaenzt(W.phys(werte), 'lack', u, (v) => v, (f) => spiegelt(nach(f, '#include <lights_physical_fragment>', 'material.clearcoatF90 = 0.6;')));
export const glasMaterial = (werte, u) => ergaenzt(W.phys(werte), 'glas', u, (v) => v, spiegelt);
/**
 * Dasselbe Glas mit einem Seitenfenster, das herunterfährt: fenster.value = (Oberkante der Scheibe, Seite: −1 links = Fahrer,
 * 1 rechts = Beifahrer). Welche Ecken zur Scheibe der Vordertür gehören, steht im Attribut tuer.
 */
export function fensterMaterial(werte, u, fenster) {
  const m = ergaenzt(W.phys(werte), 'fenster', { ...u, uWin: fenster },
    (v) => 'attribute float tuer;\nvarying vec3 vWinP;\n' + nach(v, '#include <begin_vertex>', 'vWinP = vec3(position.xy, tuer);'),
    (f) => 'uniform vec2 uWin;\nvarying vec3 vWinP;\n' + spiegelt(nach(f, '#include <clipping_planes_fragment>', 'if (vWinP.z > 0.5 && vWinP.x * uWin.y > 0.0 && vWinP.y > uWin.x) discard;')));
  m.userData.win = fenster;
  return m;
}

/** Alles Unlackierte: Eckfarben und das Attribut stoff (Rauheit, Metall, Spiegelung). */
export function stoffMaterial(u) {
  return ergaenzt(
    W.phys({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 }), 'stoff', u,
    (v) => 'attribute vec3 stoff;\nvarying vec3 vStoff;\n' + nach(v, '#include <begin_vertex>', 'vStoff = stoff;'),
    (f) => 'varying vec3 vStoff;\n' + spiegelt([
      ['#include <roughnessmap_fragment>', 'roughnessFactor = vStoff.x;'],
      ['#include <metalnessmap_fragment>', 'metalnessFactor = vStoff.y;'],
      ['#include <lights_physical_fragment>', 'material.specularColor *= vStoff.z;\nmaterial.specularColorBlended *= vStoff.z;\nmaterial.specularF90 *= vStoff.z;'],
    ].reduce((t, [zeile, dazu]) => nach(t, zeile, dazu), f)),
  );
}

/**
 * Alle Leuchten. userData.licht: Stärken (x Tagfahrlicht, y Abblendlicht, z Rücklicht, w Rückfahrlicht), userData.blink:
 * Blinker (x links, y rechts: 0 aus, 1 hell, −1 dunkel im Takt; solange er läuft, tritt das Tagfahrlicht dort zurück).
 */
export function lichtMaterial(u) {
  const licht = { value: new THREE.Vector4(1.1, 0, 0.2, 0) };
  const blink = { value: new THREE.Vector2() };
  const m = ergaenzt(
    W.std({ color: 0xffffff, vertexColors: true, roughness: 0.18, metalness: 0.2 }), 'licht', { ...u, uLicht: licht, uBlink: blink },
    (v) => 'uniform vec2 uBlink;\nattribute vec4 licht;\nvarying vec4 vLicht;\nvarying float vBlink;\n' + nach(v, '#include <begin_vertex>', 'vLicht = licht;\nvBlink = position.x < 0.0 ? uBlink.x : uBlink.y;'),
    (f) => 'uniform vec4 uLicht;\nvarying vec4 vLicht;\nvarying float vBlink;\n' + nach(spiegelt(f), '#include <emissivemap_fragment>',
      `vec4 an = max(vLicht, 0.0) * uLicht;
an.x *= 1.0 - 0.9 * abs(vBlink);
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.45, 0.16, 0.01), abs(vBlink) * vLicht.x);
totalEmissiveRadiance += an.x * vec3(0.82, 0.9, 1.0) + an.y * vec3(1.6, 1.72, 1.9) + an.z * vec3(1.0, 0.0, 0.0) + an.w * vec3(0.89, 0.92, 1.0)
  + max(vBlink, 0.0) * (vLicht.x + max(-vLicht.w, 0.0)) * vec3(1.5, 0.36, 0.0);`),
  );
  m.userData.licht = licht.value;
  m.userData.blink = blink.value;
  return m;
}
