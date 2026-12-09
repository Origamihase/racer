// Prüfstand der Tonwerte der Welt (src/fx/tonwerte.js): AgX mit dem Look der Nachjustierung nach Stufe 1 (09.12.2026).
// Der Eigentümer fand das Bild nach Stufe 1 „zu flau, entsättigt, wie durch einen Grauschleier“; dunkle Ankerpunkte
// (schwarzer Lack, Fachwerkbalken, Regenschatten) rutschten ins Graue, das blaue Schild der Ladesäule wurde blass.
// Festgehalten wird, was der Look dagegen tut, gerechnet mit derselben Formel wie der Shader (tonwert), gemessen in
// OKLab wie die Stil-Kennzahlen (tools/lib/stilmass.mjs); dazu, dass jeder Shader, der das Weltbild zeigt, ihn auch
// rechnet, und dass das Cockpit bei AgX mit Belichtung 1,2 bleibt (Paket P1, so fand es der Eigentümer gut).
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { tonwert, LOOK, WELT_TONWERT, mitWeltTonwert } from '../src/fx/tonwerte.js';
import { oklab } from './lib/stilmass.mjs';

let failed = 0;
const ok = (cond, msg) => {
  if (!cond) {
    failed++;
    console.error('✗ ' + msg);
  }
};
const quelle = (datei) => readFileSync(new URL('../src/' + datei, import.meta.url), 'utf8');
const anzahl = (text, teil) => text.split(teil).length - 1;

// --- 1. Wo der Look gilt -----------------------------------------------------------------------------------------
// das Weltbild: Komposition und Tropfen (windshield.js), Innen- und Außenspiegel (cockpit.js), Live-Display (rig.js);
// die Facecam bleibt beim Cockpit (ihr Bild ist fast ganz Innenraum)
for (const [datei, n] of [['fx/windshield.js', 2], ['cockpit/cockpit.js', 1], ['cockpit/rig.js', 1]]) {
  const t = quelle(datei);
  ok(anzahl(t, '${WELT_TONWERT}') === n && anzahl(t, '${WELT_TONWERT_SCHRITT}') === n, `${datei}: nicht ${n}× weltTonwert`);
  ok(anzahl(t, '#include <tonemapping_fragment>') === 0, `${datei}: Weltbild noch mit dem Tonemapper des Renderers statt weltTonwert`);
}
// die Rückfahrkamera (cockpit/rearcam.js) zeigt das Bild der Welt mit einem MeshBasicMaterial von three.js:
// mitWeltTonwert stellt dessen Shader um (geprüft am Shader von three.js selbst, falls der sich ändert)
{
  ok(anzahl(quelle('cockpit/rearcam.js'), 'mitWeltTonwert(') === 1, 'cockpit/rearcam.js: Bild der Rückfahrkamera ohne mitWeltTonwert');
  const m = mitWeltTonwert(new THREE.MeshBasicMaterial());
  const shader = { vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader, uniforms: {} };
  m.onBeforeCompile(shader);
  const fs = shader.fragmentShader;
  ok(fs.indexOf('vec3 weltTonwert(') >= 0 && fs.indexOf('vec3 weltTonwert(') < fs.indexOf('void main() {'), 'mitWeltTonwert: weltTonwert steht nicht vor main im Shader von MeshBasicMaterial');
  ok(fs.includes('weltTonwert( gl_FragColor.rgb )') && !fs.includes('#include <tonemapping_fragment>'), 'mitWeltTonwert: Shader von MeshBasicMaterial rechnet noch den Tonemapper des Renderers');
  ok(m.customProgramCacheKey() === 'welt-tonwert', 'mitWeltTonwert: ohne eigenes Programm teilte es sich eins mit gewöhnlichen Materialien');
}
// das Cockpit selbst bleibt bei AgX mit Belichtung 1,2 (Renderer)
{
  const t = quelle('main.js');
  ok(t.includes('renderer.toneMapping = THREE.AgXToneMapping;') && t.includes('renderer.toneMappingExposure = 1.2;'), 'main.js: Renderer (Cockpit) nicht mehr bei AgX mit Belichtung 1,2');
}
// die Werte des Looks stehen im Shader
for (const [name, v] of Object.entries(LOOK)) ok(WELT_TONWERT.includes(v.toFixed(6)), `Wert ${name} ${v} des Looks fehlt in weltTonwert`);

// --- 2. Was der Look tut (gegen AgX allein mit der Belichtung 1,2 von Paket P1) ------------------------------------
const zuSrgb = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
/** OKLab-Helligkeit und Buntheit eines linearen Bildschirmwerts, über 8 Bit wie das Bild. */
function lc(rgb) {
  const [L, a, b] = oklab(...rgb.map((v) => Math.round(zuSrgb(v) * 255)));
  return [L, Math.hypot(a, b)];
}
const lin = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const grau = (g) => [g, g, g];
const mitLook = (rgb) => lc(tonwert(rgb));
const ohne = (rgb) => lc(tonwert(rgb, null));

// Tiefen: was im Bild linear 0,02 hell ist (schwarzer Lack, Balken, Schatten im Regen), steht deutlich dunkler als
// unter AgX allein (dort L 0,29) und nah an den 0,21 von ACES vor dem Umbau; ganz schwarz wird es nicht
{
  const [L] = mitLook(grau(0.02));
  ok(L >= 0.18 && L <= 0.23, `Tiefen: linear 0,02 bei L ${L.toFixed(3)} statt 0,18 bis 0,23`);
  ok(L <= ohne(grau(0.02))[0] - 0.06, `Tiefen nicht dunkler als AgX allein (${L.toFixed(3)} gegen ${ohne(grau(0.02))[0].toFixed(3)})`);
}
// Mittelgrau bleibt fast, wo es war (höchstens 0,05 dunkler), die Lichter werden nicht dunkler und brennen nicht aus
{
  const m = mitLook(grau(0.18))[0];
  const m0 = ohne(grau(0.18))[0];
  ok(m <= m0 && m >= m0 - 0.05, `Mittelgrau bei L ${m.toFixed(3)} statt bis 0,05 unter AgX allein (${m0.toFixed(3)})`);
  const h = mitLook(grau(2))[0];
  ok(h >= ohne(grau(2))[0] && h <= 0.95, `Lichter (linear 2) bei L ${h.toFixed(3)}: dunkler als AgX allein oder über 0,95`);
}
// Farbtiefe: das blaue Schild der Ladesäule (signs.js BLUE #1452a8, beleuchtet) und der Himmel (sky.js SKY.mid) sind
// mindestens ein Achtel bunter als unter AgX allein; das Wiesengrün (PAL.grass[1]) bleibt ruhig (C höchstens 0,11)
{
  const schild = lin(0x1452a8).map((v) => v * 1.5);
  ok(mitLook(schild)[1] >= ohne(schild)[1] * 1.125, `Schild: Buntheit ${mitLook(schild)[1].toFixed(3)} statt mindestens ein Achtel über ${ohne(schild)[1].toFixed(3)}`);
  const himmel = [0.042, 0.358, 1.403];
  ok(mitLook(himmel)[1] >= ohne(himmel)[1] * 1.125, `Himmel: Buntheit ${mitLook(himmel)[1].toFixed(3)} statt mindestens ein Achtel über ${ohne(himmel)[1].toFixed(3)}`);
  const wiese = lin(0x7eb44f).map((v) => v * 1.2);
  ok(mitLook(wiese)[1] <= 0.11, `Wiesengrün: Buntheit ${mitLook(wiese)[1].toFixed(3)} über 0,11`);
}

if (failed) {
  console.error(`tonwerte-test: ${failed} Fehler`);
  process.exit(1);
}
console.log('tonwerte-test: Look im Weltbild (Komposition, Tropfen, Spiegel, Live-Display, Rückfahrkamera), Cockpit bei AgX 1,2; Tiefen, Mittelgrau, Lichter, Farbtiefe wie festgelegt');
