// Nur auf dem Vergleichszweig. node tools/baumvergleich.mjs winter bzw. herbst
import assert from 'node:assert/strict';
import { pflanzGeo } from '../src/world/xxl/pflanzen.js';
import { formbild } from './lib/formbild.mjs';

const zeit = process.argv[2] ?? 'winter';
assert(['sommer', 'herbst', 'winter'].includes(zeit));
globalThis.location = { search: '?muster=' + zeit };
const { musterGeo } = await import('../src/world/xxl/muster.js');
const arten = ['buche', 'birke', 'weide', 'kopfweide', 'saeule', 'laerche', 'decid', 'obst'];
const formen = (g) => [g.userData.fein || g.userData.formen[0], ...g.userData.formen];
const lasten = (g) => formen(g).map(s => s.count / 3);
const kosten = ([fein, nah, mittel, fern]) => fein + 7 * nah + 2 * mittel + 11 * fern;
for (const art of arten) {
  const g = pflanzGeo(art);
  const neu = musterGeo(art, g);
  assert.equal(neu, musterGeo(art, g));
  assert.equal(neu === g, zeit === 'sommer');
  const vorher = lasten(g), nachher = lasten(neu);
  const abstand = kosten(nachher) / kosten(vorher);
  console.log(art, vorher.join('/'), nachher.join('/'), Math.round(abstand * 100) + ' %');
  assert(abstand < 1.5, 'Aufwand der Landstraße ' + art);
  const count = neu.attributes.position.count;
  for (const name of ['position', 'normal', 'color', 'cwWind', 'cwForm']) {
    const attr = neu.attributes[name];
    assert(attr.count === count && attr.array.every(Number.isFinite), name + ' ' + art);
  }
  assert(neu.index.array.every(j => j < count));
  const y = g.boundingBox.max.y;
  for (const {start, count: n} of formen(neu)) {
    const alle = neu.index.array.subarray(start, start + n);
    const hoehen = Array.from(alle, j => neu.attributes.position.getY(j));
    assert(Math.min(...hoehen) <= 0 && Math.max(...hoehen) / y > 0.88 && Math.max(...hoehen) / y < 1.1, art + ' Höhe');
  }
  for (let blick = 0; blick < 360; blick += 15) {
    const pixel = formen(neu).map(s => formbild(neu, s, { blick, box: [-5, -0.5, 5, 11], ppm: 20 }).n);
    assert(Math.min(...pixel) > 0.32 * Math.max(...pixel), 'Umriss ' + art + ' ' + blick);
  }
}
