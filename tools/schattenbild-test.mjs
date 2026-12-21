// Die feine Schattenkarte gehört zum Bild, auch wenn Spiegel und Rückfahrkamera
// vor der Frontscheibe zeichnen. Der Test zählt bei jedem Blick die neuen Karten.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { initBild, redraw, renderFrame } from '../src/main/bild.js';
import { setSceneContext } from '../src/scenes/context.js';
import '../src/world/sky.js';

const leer = () => {};
const log = [];
const scene = {};
const renderer = {
  domElement: { addEventListener: leer },
  shadowMap: { needsUpdate: false },
  setRenderTarget: leer, clearDepth: leer,
  render(s, cam) {
    if (s !== scene) return;
    if (this.shadowMap.needsUpdate) {
      this.shadowMap.needsUpdate = false;
      log.push('Karte');
    }
    log.push(cam.name);
  },
};
function kamera(name) {
  const c = new THREE.PerspectiveCamera();
  c.name = name;
  return c;
}
const rear = { on: false, render() { renderer.render(scene, kamera('R')); } };
const U = Object.fromEntries(['uDrops', 'uPost', 'uGreen', 'uGlitch'].map((name) => [name, { value: 0 }]));
const quality = { shadows: true };
const verkehr = { formen: leer };
setSceneContext({
  scene, renderer, U, quality, settings: { quality: 'mittel' }, traffic: verkehr, gegen: verkehr,
  sky: { far: { render: () => log.push('Fern') } },
  tesla: { root: {}, setWipers: leer }, windshield: { angles: [0, 0] },
  cockpit: { rear, recLed: {} }, ui: {}, camera: kamera('Welt'), cockpitCam: kamera('Cockpit'),
  mirrorEvery: () => 2, rearCam: kamera('Spiegel'),
});
globalThis.document = { createElement: () => ({ getContext: leer }) };
initBild(U);
delete globalThis.document;
function pruefe(aufruf, folge) {
  log.length = 0;
  aufruf();
  assert.equal(log.join(' '), folge);
}
pruefe(() => renderFrame(true), 'Fern Karte Welt');
pruefe(() => renderFrame(true), 'Fern Karte Spiegel Welt');
rear.on = true;
pruefe(() => renderFrame(true), 'Fern Karte R Welt');
pruefe(() => renderFrame(true), 'Fern Karte Spiegel R Welt');
pruefe(() => redraw(true), 'Fern Karte Spiegel R Welt');
pruefe(() => renderFrame(false), 'Fern Karte Welt');
quality.shadows = false;
pruefe(() => redraw(true), 'Fern Spiegel R Welt');

// Beim Überqueren einer Texelgrenze bleiben Schwerpunkt und Breite des Filters
// gleich. Eine Einzelprobe hat höchstens ein Viertel des Gewichts in der Fläche.
const code = THREE.ShaderChunk.shadowmap_pars_fragment;
assert.ok(code.includes('shadow = cwShadow( shadowMap, shadowCoord.xyz, shadowMapSize )'));
assert.equal(code.match(/texture\( depthMap,/g)?.length, 4);
for (let i = 0; i <= 1024; i++) {
  const f = i / 1024;
  const g = 0.25 + 0.5 * f;
  const a = (1 - f) ** 2 / (3 - 2 * f);
  const b = f ** 2 / (1 + 2 * f);
  const w = [(1 - g) * a, (1 - g) * (1 - a), g * (1 - b), g * b];
  const moment = (n) => w.reduce((s, v, j) => s + v * (j - 1 - f) ** n, 0);
  assert.ok(w.every((v) => v >= 0 && v <= 0.50000001));
  assert.ok(Math.abs(moment(0) - 1) < 1e-10);
  assert.ok(Math.abs(moment(1)) < 1e-10);
  assert.ok(Math.abs(moment(2) - 0.5) < 1e-10);
}
console.log('Schattenbild: sieben Kamerafolgen und 1025 Positionen im Texel geprüft.');
