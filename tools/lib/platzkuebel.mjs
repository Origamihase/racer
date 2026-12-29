// Die beiden kleinen Andenken rechts vor dem Platz. Beide Städte im gebauten Zustand prüfen.
import assert from 'node:assert/strict';
import { installDom } from './fakedom.mjs';

installDom();
const THREE = await import('three');
const { places } = await import('../../src/map/graph.js');
const { Towns, townPlan } = await import('../../src/world/xxl/towns.js');
const { anfahrt, vorbeifahren } = await import('./ortsbesuch.mjs');
const { stelleTag } = await import('../../src/game/festzeit.js');
const { marktzeit } = await import('../../src/data-weihnachtsmarkt.js');
const { amStueck } = await import('../../src/util.js');
const { lebenPlanen } = await import('../../src/world/kit/stadtleben.js');

export function pruefeKuebel({ ort, andererOrt, name, juli, abstand }) {
  const stadt = new Towns(new THREE.Group());
  const K = stadt.kit;
  const funde = ({ plan }) => plan.items.filter((it) => it.name === name);
  function tag(monat, datum) {
    stadt.reset();
    const ms = +new Date(2026, monat - 1, datum, 12);
    stelleTag(ms);
    stadt.marktzeit = marktzeit(ms);
  }
  tag(7, juli);
  assert.equal(funde(anfahrt(stadt, ort, -300, true)).length, 0, 'Im Startort');
  assert.equal(funde(anfahrt(stadt, andererOrt, 1000)).length, 0, 'Im anderen Ort');
  vorbeifahren(stadt, ort, 5000);
  const ankunft = anfahrt(stadt, ort, 10000);
  assert.equal(funde(ankunft).length, 1, name + ' bei erster Durchfahrt');
  const [fund] = funde(ankunft);
  const { plan, sec } = ankunft;
  const alt = townPlan(K, sec, stadt.marktzeit);
  assert.deepEqual(plan.items.filter((it) => it !== fund), alt.items);
  assert(fund.x > plan.fountains[0].x && -fund.z < plan.fountains[0].u, 'Das Stück steht vor dem Platz rechts');
  for (const uhr of [840, 1350]) {
    const leben = (p) => amStueck(lebenPlanen(p, K.info, { uhr }));
    const vorher = leben(alt);
    assert(vorher.leute.some((l) => l.bahn));
    assert.deepEqual(leben(plan), vorher, 'Passanten oder Laufwege am Platz haben sich geändert');
  }
  for (const fern of [false, true]) {
    const modell = K.street.geo(name, fern);
    const topf = K.street.geo('flowerTub', fern);
    // Es steht nur einmal im Ort und nur vor der Haltebucht nah: Dort darf es fein gebaut sein („Optimiere bitte die Darstellung“,
    // 29.12.2026). Von weitem bleibt es so leicht wie der Kübel.
    assert(modell.info.tris <= (fern ? topf.info.tris : 6000), name + (fern ? ' aufwendiger als der Kübel' : ' aus der Nähe zu aufwendig'));
    const box = new THREE.Box3();
    for (const g of Object.values(modell)) if (g?.isBufferGeometry) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position));
    assert.equal(box.min.y, 0);
    assert(box.max.y >= 0.9 && box.max.y <= fund.fp.h && box.min.x >= -fund.fp.hw && box.max.x <= fund.fp.hw &&
      box.min.z >= -fund.fp.hd && box.max.z <= fund.fp.hd, name + ' passt nicht in den Grundriss');
  }
  stadt.begin();
  stadt.sweep();
  assert.equal(funde(anfahrt(stadt, ort, 10000)).length, 1, 'Bei Rückfahrt bleibt das Andenken da');
  assert.equal(funde(anfahrt(stadt, ort, 20000)).length, 0, 'Nur einmal im Stream');
  for (let i = 0; i <= abstand; i++) {
    tag(7, juli + i);
    // Ein zusätzlicher Fund anderswo bliebe beim Ortsvergleich oben unbemerkt.
    for (const p of places) {
      const sec = { kind: 'stadt', place: p.i, spotS: 300 };
      assert.equal(stadt.andenken({ sec, key: p.key }) === name, p.key === ort, name + ' in ' + p.name + ' am ' + (juli + i) + '. Juli');
    }
    assert.equal(funde(anfahrt(stadt, ort, 30000)).length, 1, 'Neuer Stream am ' + (juli + i) + '. Juli');
  }
  tag(12, 13);
  assert.equal(funde(anfahrt(stadt, ort, 40000)).length, 1, 'Am 13. Dezember');
  stadt.reset();
  stelleTag(null);
  return K.street;
}
