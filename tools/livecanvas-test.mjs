// OMI und Mittelbildschirm teilen sich den Kopierdurchgang. Ein Abbruch beim zweiten Bild darf
// das erste nicht erneut bestellen, den nächsten Versuch aber auch nicht verhindern.
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { LiveCanvas, flushLiveCanvases, warmLiveCanvases } from '../src/cockpit/livecanvas.js';

const ziel = {};
const fehler = new Error('Grafik abgebrochen');
const gezeichnet = [];
const a = new LiveCanvas({ width: 32, height: 16 });
const b = new LiveCanvas({ width: 16, height: 16 });
const alt = new EventTarget();
let abbruch = '';
let bild;
const renderer = {
  domElement: alt,
  autoClear: false,
  getRenderTarget() { return this.ziel; },
  getActiveCubeFace() { return this.seite; },
  getActiveMipmapLevel() { return this.stufe; },
  setRenderTarget(z, seite = 0, stufe = 0) {
    this.ziel = z;
    this.seite = seite;
    this.stufe = stufe;
    if (abbruch === 'Ziel' && z === b.target) throw fehler;
  },
  compile() {
    if (abbruch === 'Programm') throw fehler;
  },
  render(scene) {
    bild = scene.children[0].material.uniforms.tMap;
    assert.equal(this.autoClear, true);
    assert.equal(bild.value, this.ziel === a.target ? a.source : b.source);
    if (abbruch === 'Zeichnen' && this.ziel === b.target) throw fehler;
    gezeichnet.push(this.ziel);
  },
};

function zurueck() {
  assert.equal(renderer.ziel, ziel, 'vorheriges Render-Ziel');
  assert.equal(renderer.seite, 4);
  assert.equal(renderer.stufe, 2);
  assert.equal(renderer.autoClear, false);
  if (bild) assert.equal(bild.value, null, 'Kopiermaterial hält noch die letzte Leinwand');
}
renderer.setRenderTarget(ziel, 4, 2);
for (abbruch of ['Programm', 'Ziel', 'Zeichnen']) {
  gezeichnet.length = 0;
  a.needsUpdate = true;
  b.needsUpdate = true;
  const warm = abbruch === 'Programm';
  assert.throws(() => warm ? warmLiveCanvases(renderer, {}) : flushLiveCanvases(renderer), (e) => e === fehler);
  zurueck();
  assert.equal(a.needsUpdate, warm);
  assert.equal(b.needsUpdate, true);
  abbruch = '';
  warmLiveCanvases(renderer, {});
  zurueck();
  flushLiveCanvases(renderer);
  flushLiveCanvases(renderer);
  zurueck();
  assert.equal(b.needsUpdate, false);
  assert.deepEqual(gezeichnet, [a.target, b.target]);
}

const wieder = 'webglcontextrestored';
const neu = new EventTarget();
renderer.domElement = neu;
gezeichnet.length = 0;
flushLiveCanvases(renderer);
assert.deepEqual(gezeichnet, [a.target, b.target]);
assert.equal(getEventListeners(alt, wieder).length, 0);
alt.dispatchEvent(new Event(wieder));
assert.equal(a.needsUpdate, false);
b.dispose();
neu.dispatchEvent(new Event(wieder));
flushLiveCanvases(renderer);
assert.deepEqual(gezeichnet, [a.target, b.target, a.target]);
a.dispose();
assert.equal(getEventListeners(neu, wieder).length, 0);
console.log('Kopieren der Leinwände: drei Abbrüche mit Fortsetzung, Wechsel und Rückkehr der Grafikkarte geprüft');
