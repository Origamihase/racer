// Die feine Schattenkarte gehört zum Bild, auch wenn Spiegel und Rückfahrkamera
// vor der Frontscheibe zeichnen. Der Test zählt bei jedem Blick die neuen Karten.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { initBild, redraw, renderFrame } from '../src/main/bild.js';
import { setSceneContext } from '../src/scenes/context.js';
import { sunUniforms } from '../src/curve.js';
import { nassUniforms } from '../src/world/road.js';
import '../src/world/sky.js';

const leer = () => {};
const log = [];
// (wie in three.js: Jeder Durchgang rechnet die Lagen der Szene neu, solange matrixWorldAutoUpdate gilt)
let lagen = 0;
const scene = { matrixWorldAutoUpdate: true, updateMatrixWorld: () => lagen++ };
const renderer = {
  domElement: { addEventListener: leer },
  shadowMap: { needsUpdate: false },
  setRenderTarget: leer, clearDepth: leer,
  render(s, cam) {
    if (s !== scene) return;
    if (scene.matrixWorldAutoUpdate) scene.updateMatrixWorld();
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
const kontext = {
  scene, renderer, U, quality, settings: { quality: 'mittel' }, traffic: verkehr, gegen: verkehr,
  sky: { far: { render: () => log.push(lagen === 1 ? 'Fern' : 'Fern ohne Lagen') } },
  tesla: { root: {}, setWipers: leer }, windshield: { angles: [0, 0] },
  cockpit: { rear, recLed: {} }, ui: {}, camera: kamera('Welt'), cockpitCam: kamera('Cockpit'),
  mirrorEvery: () => 2, rearCam: kamera('Spiegel'),
};
setSceneContext(kontext);
globalThis.document = { createElement: () => ({ getContext: leer }) };
initBild(U);
delete globalThis.document;
function pruefe(aufruf, folge) {
  log.length = lagen = 0;
  aufruf();
  assert.equal(log.join(' '), folge);
  // Wo jedes Teil steht, rechnet ein Bild einmal, vor dem ersten Durchgang; danach rechnet die Szene wieder selbst
  assert.equal(lagen, 1, `Ein Bild rechnet die Lagen der Szene ${lagen}-mal`);
  assert.equal(scene.matrixWorldAutoUpdate, true, 'Nach dem Bild rechnet die Szene ihre Lagen nicht mehr selbst');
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
// auch wenn ein Durchgang scheitert, stehen die Lagen danach nicht still
{
  const { render } = kontext.sky.far;
  kontext.sky.far.render = () => {
    throw new Error('Karte');
  };
  assert.throws(() => renderFrame(false), /Karte/);
  assert.equal(scene.matrixWorldAutoUpdate, true, 'Nach einem Fehler beim Zeichnen stehen die Lagen der Szene still');
  kontext.sky.far.render = render;
}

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

// Nasse Straße (fx/spiegelung.js): Die Spiegelbilder der Autos und der Laternen kommen mit dem Regen ins Bild und gehen mit
// ihm. Trocken fasst das Bild dafür nichts an: Oben gibt es weder Autos noch Laternen, und es läuft trotzdem.
{
  const wagen = new THREE.Group();
  wagen.position.set(3.75, 0, -30);
  const netze = [];
  scene.add = (o) => netze.push(o);
  Object.assign(verkehr, { group: { visible: true }, cars: [{ v: { group: wagen, length: 4.5, width: 1.8, height: 1.4, brake: false } }], oncoming: [] });
  kontext.xxl = { mats: {}, licht: { laternen: (ziel) => (Object.assign(ziel[0], { x: 5, y: 6, d: 30, kraft: 10 }), 1) } };
  sunUniforms.uLampe.value = 1;
  const bild = (nass) => {
    sunUniforms.uNass.value = nass;
    renderFrame(false);
    return [netze.filter((o) => o.visible).length, nassUniforms.uLaternenN.value];
  };
  assert.deepEqual(bild(0), [0, 0], 'trocken spiegelt sich etwas');
  assert.deepEqual(bild(1), [1, 1], 'im Regen spiegelt sich nichts');
  kontext.xxl = null;
  assert.deepEqual(bild(0), [0, 0], 'nach dem Regen bleiben Spiegelbilder stehen');
}
console.log('Schattenbild: sieben Kamerafolgen mit den Lagen der Szene, 1025 Positionen im Texel und die Spiegelbilder bei Regen und danach geprüft.');
