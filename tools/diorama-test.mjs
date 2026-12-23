// Vom Spiel unabhängige Prüfung der Kacheln und der optionalen FPS-Anzeige.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { CLOUD, sunUniforms, cloudField } from '../src/curve.js';
import { farbfeld, mitStruktur } from '../src/world/oberflaeche.js';
import { bildrate } from '../src/ui/bildrate.js';
import { atlasUV } from '../src/world/kit/citycore.js';

const f = farbfeld(1024, 512, 13, 30, 125);
const g = farbfeld(1024, 512, 13, 30, 125);
for (let i = 0; i < 512; i++) {
  assert.equal(f(0, i), f(1024, i));
  assert.equal(f(i, 0), f(i, 512));
  assert.equal(f(i, i), g(i, i));
  assert.ok(Math.abs(f(i, i)) <= 1);
}
const tex = sunUniforms.uCloudTex.value;
assert.equal(tex.format, THREE.RGBAFormat);
assert.equal(tex.minFilter, THREE.LinearMipmapLinearFilter);
assert.equal(tex.generateMipmaps, true);
const rot = cloudField();
const karte = mitStruktur(rot, CLOUD.n); // Wolken, Korn, Blätter, Zweige
assert.deepEqual(karte, tex.image.data);
assert.deepEqual(karte.filter((v, i) => i % 4 === 0), rot);
const gruen = karte.filter((v, i) => i % 4 === 1);
const mittel = gruen.reduce((a, v) => a + v, 0) / gruen.length;
assert.ok(mittel > 118 && mittel < 138 && gruen.some((v) => v > 200) && gruen.some((v) => v < 60));

const felder = ['lamellen', 'sonne', 's:hafen', 'y:phoneRed', 'y:white'].map(atlasUV);
for (const [i, a] of felder.entries()) {
  assert.ok(a[0] >= 0 && a[1] >= 0 && a[2] <= 1 && a[3] <= 1 && a[0] < a[2] && a[1] < a[3]);
  for (const b of felder.slice(i + 1)) assert.ok(a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3]);
}

const events = {};
let feld;
globalThis.document = {
  addEventListener: (name, fn) => { events[name] = fn; },
  createElement: () => ({ remove() { feld = null; } }),
};
globalThis.window = { addEventListener: document.addEventListener };
const ziel = { width: 1920, height: 1080 };
const tick = bildrate({ appendChild: (element) => { feld = element; } }, ziel);
const taste = { code: 'F8', stopImmediatePropagation() {} };
events.keydown({ ...taste, ctrlKey: true });
assert.ok(!feld);
events.keydown(taste);
events.keydown({ ...taste, repeat: true });
for (let i = 0; i <= 60; i++) tick(1000 * i / 60, true);
assert.equal(feld.textContent, '60 FPS · 1920 × 1080');
tick(1100, false);
ziel.width = 1280;
ziel.height = 720;
for (let i = 0; i <= 30; i++) tick(9000 + 1000 * i / 30, true);
assert.equal(feld.textContent, '30 FPS · 1280 × 720');
events.visibilitychange();
assert.ok(feld.textContent.startsWith('– FPS'));
events.keydown(taste);
assert.ok(!feld);
console.log('Diorama: Kachelränder, Kanäle der Wolkenkarte, Atlas und Bildrate geprüft');
