// Je Ort der Karte muss ein eigenes, tatsächlich gesetztes Wahrzeichen aus der
// Häuserzeile oder der Skyline zu sehen sein. Den Namen oder die Farbe zu ändern
// reicht nicht. Wir vergleichen die Positionen der Eckpunkte beider Detailstufen.
// node tools/ortsbilder-test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { places, townLen } = await import('../src/map/graph.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const city = createCityKit(W);

function form(name, fern) {
  const geo = city.landmarks.geo(name, fern);
  const hash = createHash('sha256');
  assert.ok(geo.fixed?.attributes.position.count, name + ' ohne Baukörper');
  for (const k of ['fixed', 'gloss', 'water', 'light']) {
    if (geo[k]) hash.update(geo[k].attributes.position.array);
  }
  return hash.digest('hex');
}

const plaene = new Map();
for (const ort of places) {
  const len = townLen(ort.pop);
  const plan = townPlan(city, { kind: 'stadt', place: ort.i, s0: 0, s1: len, spotS: Math.round(len * 0.6) });
  const namen = new Set(plan.layout.landmarks.map(m => m.name));
  const auswahl = city.landmarkFor(ort);
  assert.ok(auswahl.filter(m => m.slot === 'square').length <= 1, ort.key + ' belegt den Platz doppelt');
  for (const m of auswahl) {
    if (m.slot === 'square' || m.slot === 'skyline') assert.ok(namen.has(m.name), ort.key + ' fehlt ' + m.name);
  }
  plaene.set(ort.key, namen);
}

for (const fern of [false, true]) {
  const orteJeForm = new Map();
  const formen = new Map();
  for (const [ort, namen] of plaene) {
    for (const name of namen) {
      if (!formen.has(name)) formen.set(name, form(name, fern));
      const id = formen.get(name);
      if (!orteJeForm.has(id)) orteJeForm.set(id, new Set());
      orteJeForm.get(id).add(ort);
    }
  }
  const ohne = [];
  for (const [ort, namen] of plaene) {
    if (![...namen].some(name => orteJeForm.get(formen.get(name)).size === 1)) ohne.push(ort);
  }
  assert.deepEqual(ohne, [], 'Kein eigenes Wahrzeichen ' + (fern ? 'in der Ferne' : 'aus der Nähe') + ' in ' + ohne.join(', '));
  console.log(plaene.size + ' Ortspläne mit eigener ' + (fern ? 'Fernform' : 'Nahform'));
}
