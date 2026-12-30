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
// Was auf den Schirm kommt: im Cockpit Innenraum und Weltbild in einem Durchgang, der Vorpass der nassen Scheibe davor
const schirm = [];
const compScene = {};
const compInnen = { parent: null };
const innen = { children: [], add(o) {
  o.parent = this;
  this.children.push(o);
} };
const windshield = { angles: [0, 0], vorab: false, project: () => schirm.push('Scheibe') };
const renderer = {
  domElement: { addEventListener: leer },
  shadowMap: { needsUpdate: false },
  getContext: () => ({ flush: () => log.push('Senden') }),
  setRenderTarget: leer, clearDepth: leer,
  render(s, cam) {
    if (s === compScene) schirm.push('Weltbild allein');
    if (s === innen) schirm.push(`Cockpit${innen.children.includes(compInnen) ? ' mit Weltbild' : ''}${windshield.vorab ? ', Scheibe fertig' : ''}`);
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
  tesla: { root: {}, setWipers: leer }, windshield, compScene, compInnen,
  cockpit: { rear, recLed: {}, scene: innen }, ui: {}, camera: kamera('Welt'), cockpitCam: kamera('Cockpit'),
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
pruefe(() => renderFrame(true), 'Fern Senden Karte Welt');
pruefe(() => renderFrame(true), 'Fern Senden Karte Spiegel Welt');
rear.on = true;
pruefe(() => renderFrame(true), 'Fern Senden Karte R Welt');
pruefe(() => renderFrame(true), 'Fern Senden Karte Spiegel R Welt');
pruefe(() => redraw(true), 'Fern Senden Karte Spiegel R Welt');
schirm.length = 0;
pruefe(() => redraw(true), 'Fern Senden Karte Spiegel R Welt');
assert.equal(schirm.join(' | '), 'Scheibe | Cockpit mit Weltbild, Scheibe fertig');
assert.equal(windshield.vorab, false, 'Nach dem Cockpit gilt die Scheibe weiter als fertig');
schirm.length = 0;
pruefe(() => renderFrame(false), 'Fern Senden Karte Welt');
assert.equal(schirm.join(' | '), 'Weltbild allein', 'Ohne Cockpit');
// Einmal vor dem ersten Durchgang, auch bei mehreren Kameras. Ein erneuter Blick
// ist ein neues Bild. Ohne Raten (oben und im Regen) kann die Kamera weiter zeichnen.
const raten = { ms: 4, netze: { bild(r, s, fest) {
  assert.equal(r, renderer);
  assert.equal(s, 1950);
  log.push(fest ? 'Sofort' : 'Raten');
} } };
kontext.xxl = { s: 1950, raten };
pruefe(() => redraw(true), 'Raten Fern Senden Karte Spiegel R Welt');
raten.ms = Infinity;
pruefe(() => redraw(true), 'Sofort Fern Senden Karte Spiegel R Welt');
kontext.xxl = null;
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

// Die Szene behält ihr Netz der Spiegelbilder. Auch bei einer Wiederholung gehört die Liste deshalb
// zur Szene und bleibt beim Wetterwechsel dieselbe.
const netze = [];
scene.add = (o) => netze.push(o);

// Nasse Straße (fx/spiegelung.js): Die Spiegelbilder der Autos und der Laternen kommen mit dem Regen ins Bild und gehen mit
// ihm. Trocken fasst das Bild dafür nichts an: Oben gibt es weder Autos noch Laternen, und es läuft trotzdem.
{
  const wagen = new THREE.Group();
  wagen.position.set(3.75, 0, -30);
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
  assert.equal(netze.length, 1, 'Im Regen muss genau ein Netz an der Szene hängen');
  kontext.xxl = null;
  assert.deepEqual(bild(0), [0, 0], 'nach dem Regen bleiben Spiegelbilder stehen');
}
console.log('Schattenbild: Versand zwischen den Karten, neun Kamerafolgen mit den Lagen der Szene und die Spiegelbilder bei Regen und danach geprüft.');
