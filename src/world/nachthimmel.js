// Der Nachthimmel: Sterne und Mond so, wie sie an Heiligabend 2026 um 18:30 Uhr über Erlensee stehen (sterne-daten.js,
// gebaut von tools/map/sterne.mjs): im Norden der Große Wagen, im Osten geht Orion auf, daneben der fast volle Mond bei den
// Zwillingen. Bis zum 23.12.2026 waren die Sterne gewürfelte Punkte, alle gleich groß und kleiner als ein Bildpunkt, und der
// Mond war ein weißes Oval, durch das ein Stern schien.
//
// Beides rechnet der Shader der Kuppel (sky.js), ohne eigene Geometrie und ohne Durchgang:
// - Die Sterne stehen in einer Karte des Himmels aus FELDER × FELDER Feldern, in jedem höchstens einer (sternKarte). Ein
//   Bildpunkt sieht in den vier Feldern um sich nach. Wie weit ein Stern weg ist, zählt in Bildpunkten: So bleibt er auch
//   am Bildrand rund, ist auf jedem Bildschirm gleich groß und nie so klein, dass er in einer Kurve flimmert.
// - Der Mond ist ein Kreis auf der Bildebene statt auf der Kuppel, sonst zöge ihn der Bildrand in die Länge. Auf seinem
//   Gesicht liegen die Meere als weiche Kreise (MEERE), die ineinanderlaufen.
import * as THREE from 'three';
import { ohneWurf } from '../util.js';
import { MEERE, MOND, STERNE, TYCHO } from './sterne-daten.js';

/** So viele Felder hat die Karte des Himmels in jeder Richtung: am Horizont 0,6° je Feld, im Zenit 1,2°. */
export const FELDER = 192;
/** Halbmesser des Mondes auf der Bildebene (1,25°, viermal so groß wie in echt). */
export const MOND_R = 0.0218;

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** Die Sterne als { x, y, hell, farbe }: Ort in der Karte in Feldern, Wurzel der Helligkeit und Farbe (0 rot … 1 blau). */
export function sterne() {
  const z = (i) => ABC.indexOf(STERNE[i]);
  return Array.from({ length: STERNE.length / 6 }, (_, k) => {
    const i = 6 * k;
    return { x: ((z(i) * 64 + z(i + 1)) / 4095) * FELDER, y: ((z(i + 2) * 64 + z(i + 3)) / 4095) * FELDER, hell: z(i + 4) / 63, farbe: z(i + 5) / 63 };
  });
}

/** Die Karte des Himmels für den Shader: je Feld ein Stern, Rot und Grün sein Ort im Feld, Blau hell, Alpha farbe. */
export function sternKarte() {
  const data = new Uint8Array(FELDER * FELDER * 4);
  for (const { x, y, hell, farbe } of sterne()) {
    const i = (Math.floor(y) * FELDER + Math.floor(x)) * 4;
    if (data[i + 2]) continue; // (der hellere steht schon da)
    data.set([x % 1, y % 1, hell, farbe].map((v) => Math.round(v * 255)), i);
  }
  const t = ohneWurf(() => new THREE.DataTexture(data, FELDER, FELDER));
  t.needsUpdate = true;
  return t;
}

const f = (v) => v.toFixed(4);
const v3 = (v) => `vec3(${v.map(f).join(', ')})`;

/** Richtung zum Mond im Kartenrahmen (x Osten, y oben, z Süden), für alles, worauf er scheint. */
export const MOND_RICHTUNG = MOND.richtung;

/** Gehört in den Vertex-Shader der Kuppel. nachtLage() stellt den Mond auf die Bildebene der Kamera, die gerade zeichnet. */
export const NACHT_VERT = /* glsl */ `
flat varying vec3 vBlick;
flat varying vec3 vMondBild;
flat varying vec3 vMondRechts;
flat varying vec3 vMondOben;
void nachtLage() {
  mat3 welt = mat3(modelMatrix);
  vec3 mond = welt * ${v3(MOND.richtung)};
  vec3 oben = welt * ${v3(MOND.oben)};
  // (rechts aus der Karte statt aus dem Kreuzprodukt: Im Linksverkehr ist die Welt gespiegelt, und das Bild wird es auch)
  vec3 rechts = welt * cross(${v3(MOND.richtung)}, ${v3(MOND.oben)});
  vBlick = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  float vorn = dot(mond, vBlick);
  vMondBild = vorn > 0.1 ? mond / vorn : vec3(100.0);
  vMondOben = normalize(oben - dot(oben, vBlick) * vBlick);
  rechts -= dot(rechts, vBlick) * vBlick;
  vMondRechts = normalize(rechts - dot(rechts, vMondOben) * vMondOben);
}`;

/**
 * Gehört in den Fragment-Shader der Kuppel. nachthimmel(d, a, t): die Farbe des klaren Nachthimmels in der Richtung d
 * (Welt) und a (Karte), beide mit Länge 1, t: Sinus der Höhe über dem Horizont (0 … 1). Unter Regenwolken (uOvercast)
 * bleibt vom Mond nur sein Schein.
 */
export const NACHT_FRAG = /* glsl */ `
uniform sampler2D uSterne;
flat varying vec3 vBlick;
flat varying vec3 vMondBild;
flat varying vec3 vMondRechts;
flat varying vec3 vMondOben;
float meer(vec3 n, vec3 mitte, float eng) { return exp2((dot(n, mitte) - 1.0) * eng); }
vec3 mondGesicht(vec2 p) {
  vec3 n = vec3(p, sqrt(max(1.0 - dot(p, p), 0.0)));
  float tief = 0.0;
${MEERE.map(([x, y, z, km]) => `  tief += meer(n, ${v3([x, y, z])}, ${f(2 / (1 - Math.cos(km / 1737.4)))});`).join('\n')}
  vec3 farbe = mix(vec3(4.0, 2.9, 1.4), vec3(0.66, 0.57, 0.47), smoothstep(0.16, 0.36, tief));
  farbe += vec3(2.0, 1.6, 1.0) * meer(n, ${v3(TYCHO)}, 60.0);
  return farbe * (0.6 + 0.4 * n.z);
}
vec3 sternFarbe(float k) {
  return mix(mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.95, 0.88), smoothstep(0.1, 0.45, k)), vec3(0.66, 0.8, 1.0), smoothstep(0.4, 0.75, k));
}
vec3 nachthimmel(vec3 d, vec3 a, float t) {
  vec3 himmel = mix(vec3(0.024, 0.063, 0.18), vec3(0.003, 0.008, 0.042), smoothstep(0.0, 0.46, t));
  // Lage auf der Bildebene und in der Karte des Himmels, und wie weit beide von Bildpunkt zu Bildpunkt springen
  vec3 bild = d / max(dot(d, vBlick), 0.05);
  float px = length(dFdx(bild));
  vec2 karte = a.xz * (${f(FELDER / 2)} / (1.0 + abs(a.y)));
  vec2 kx = dFdx(karte);
  vec2 ky = dFdy(karte);
  if (t <= 0.0) return himmel;
  // Der Mond und sein Hof: eng und hell, darum weit und blau
  vec3 w = bild - vMondBild;
  vec2 p = vec2(dot(w, vMondRechts), dot(w, vMondOben)) / ${f(MOND_R)};
  float r = length(p);
  float scheibe = clamp((1.0 - r) * ${f(MOND_R)} / px + 0.5, 0.0, 1.0) * (1.0 - uOvercast);
  float nah = max(dot(a, ${v3(MOND.richtung)}), 0.0);
  float hof = pow(nah, 110.0);
  himmel += vec3(0.036, 0.095, 0.25) * hof + vec3(0.15, 0.16, 0.17) * pow(nah, 1100.0);
  // Die Sterne: Abstand in Bildpunkten, die Umkehrung der Sprünge kx und ky
  float det = kx.x * ky.y - kx.y * ky.x;
  det = abs(det) < 1e-9 ? 1e-9 : det;
  vec2 ecke = floor(karte - 0.5);
  vec3 licht = vec3(0.0);
  // (auf feinen Bildschirmen mehr Bildpunkte, auf groben höchstens ein Sechstel des Felds: Weiter sucht die Schleife nicht)
  float gross = max(1.0, 0.00097 / max(px, 1e-6));
  float eng = max(0.0017 / max(px, 1e-6), 0.6);
  for (int i = 0; i < 4; i++) {
    vec2 feld = ecke + vec2(mod(float(i), 2.0), floor(float(i) * 0.5));
    vec4 s = textureLod(uSterne, (feld + ${f(FELDER / 2 + 0.5)}) / ${f(FELDER)}, 0.0);
    vec2 ab = karte - feld - s.rg;
    vec2 n = vec2(ab.x * ky.y - ab.y * ky.x, ab.y * kx.x - ab.x * kx.y) / det;
    float breit = min(gross * (0.55 + 1.1 * s.b), eng);
    licht += sternFarbe(s.a) * (3.2 * s.b * s.b * exp(-dot(n, n) / (2.0 * breit * breit)));
  }
  himmel += licht * smoothstep(0.03, 0.17, t) * (1.0 - 0.8 * hof) * (1.0 - scheibe) * (1.0 - uOvercast);
  if (scheibe <= 0.0) return himmel;
  // (vier Stellen je Bildpunkt: Auf dem Handy ist der Mond nur 18 Bildpunkte breit, seine kleinen Meere flimmerten sonst)
  vec3 mond = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    mond += 0.25 * mondGesicht(p + (vec2(mod(k, 2.0), floor(k * 0.5)) - 0.5) * (0.5 * px / ${f(MOND_R)}));
  }
  return mix(himmel, mond, scheibe);
}`;
