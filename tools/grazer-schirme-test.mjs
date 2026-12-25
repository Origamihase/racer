// Graz, 14.09.2017, 0HELCCdt_1w?t=1000. Ein Ständer ersetzt einen Blumenkübel vor den Geschäften.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { Towns, townPlan } = await import('../src/world/xxl/towns.js');
const { anfahrt, vorbeifahren } = await import('./lib/ortsbesuch.mjs');
const { stelleTag } = await import('../src/game/festzeit.js');
const { amStueck } = await import('../src/util.js');
const { lebenPlanen } = await import('../src/world/kit/stadtleben.js');

const stadt = new Towns(new THREE.Group());
const K = stadt.kit;
const staender = (plan) => plan.items.filter((it) => it.name === 'schirmstaender');
stelleTag(new Date(2026, 6, 14, 12).getTime());
assert.equal(staender(anfahrt(stadt, 'Graz', -300, true).plan).length, 0, 'Kein Ständer im Startort');
assert.equal(staender(anfahrt(stadt, 'Berlin', 1000).plan).length, 0, 'Kein Grazer Schirm in Berlin');
vorbeifahren(stadt, 'Graz', 5000);
const { plan, sec } = anfahrt(stadt, 'Graz', 10000);
assert.equal(staender(plan).length, 1, 'Zwei Schirme in genau einem Ständer in Graz erwartet');
const paar = staender(plan)[0];
const normal = townPlan(K, sec);
const alt = normal.items[plan.items.indexOf(paar)];
assert(paar.x < plan.fountains[0].x && -paar.z > plan.fountains[0].u);
assert.equal(alt.name, 'flowerTub');
assert.deepEqual({ ...paar, name: 'flowerTub' }, alt);
assert.deepEqual(plan.items.map((it) => it === paar ? alt : it), normal.items);
for (const uhr of [840, 1350]) {
  const leben = (p) => amStueck(lebenPlanen(p, K.info, { uhr }));
  const vorher = leben(normal);
  assert(vorher.leute.some((l) => l.bahn));
  assert.deepEqual(leben(plan), vorher, 'Passanten, Laufwege oder aufgespannte Schirme geändert');
}
for (const fern of [false, true]) {
  const modell = K.street.geo(paar.name, fern);
  const topf = K.street.geo(alt.name, fern);
  assert(modell.info.tris <= topf.info.tris, 'Die Schirme sind aufwendiger als der Kübel');
  const box = new THREE.Box3();
  for (const g of Object.values(modell)) if (g?.isBufferGeometry) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position));
  assert.equal(box.min.y, 0);
  assert(box.max.y >= 0.9 && box.max.y <= alt.fp.h && box.min.x >= -alt.fp.hw && box.max.x <= alt.fp.hw &&
    box.min.z >= -alt.fp.hd && box.max.z <= alt.fp.hd, 'Die Schirme ragen auf den Gehweg');
}
stadt.begin();
stadt.sweep();
assert.equal(staender(anfahrt(stadt, 'Graz', 10000).plan).length, 1, 'Bei Rückfahrt muss der Ständer bleiben');
assert.equal(staender(anfahrt(stadt, 'Graz', 20000).plan).length, 0, 'Nur einmal im Stream');
stadt.reset();
assert.equal(staender(anfahrt(stadt, 'Graz', 30000).plan).length, 1, 'Wieder frei für den nächsten Stream');
stadt.reset();
stelleTag(new Date(2026, 6, 15, 12).getTime());
assert.equal(staender(anfahrt(stadt, 'Graz', 10000).plan).length, 0, 'Am Folgetag bleibt der Kübel');
stadt.reset();
stelleTag(null);
console.log('✓ Graz, zwei kaputte Regenschirme. Platzbedarf, Wege, Tageswechsel, Rückfahrt und neuer Stream');
