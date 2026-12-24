// Vom ersten Advent bis zum 6. Januar. Ein Platzbaum und ein paar Sterne dürfen
// weder den Ort neu würfeln noch den Blick zum Brunnen oder einen Gehweg verstellen.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { places, townLen } = await import('../src/map/graph.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktOf } = await import('../src/data-weihnachtsmarkt.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { isModellstadt, sightBlockers, fanSpot, FAN_RAUM, STREET } = await import('../src/world/kit/layout.js');

const kit = createCityKit(W);
const stern = 'adventsStern';
const baum = 'xmasTree';
const neu = (it) => it.name === stern || it.name === baum;
const geo = (name, fern) => kit.street.geo(name, fern);
for (const fern of [false, true]) {
  const dreiecke = (name) => geo(name, fern).info.tris;
  assert.ok(geo(stern, fern).light);
  assert.ok(24 * dreiecke(stern) <= 5 * (dreiecke('xmasBogen') + 2 * dreiecke('xmasLichtmast')));
}

function baue(sec, jahr, monat, tag) {
  stelleTag(+new Date(jahr, monat - 1, tag, 12));
  return townPlan(kit, sec, monat === 12 ? 'winter' : '');
}

let anzahl = 0;
for (const p of places) {
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const januar = baue(sec, 2027, 1, 7);
  const juli = baue(sec, 2027, 7, 15);
  for (const plan of [januar, juli]) assert.ok(!plan.items.some(neu), p.key + ' nach den Feiertagen');
  const dezember = baue(sec, 2026, 12, 24);
  if (marktOf(p) || isModellstadt(p) || ['Sosberg', 'Amman', 'Petra'].includes(p.key)) {
    assert.ok(!dezember.items.some((it) => it.name === stern), p.key);
    if (!marktOf(p)) assert.ok(!dezember.items.some((it) => it.name === baum), p.key);
    continue;
  }
  anzahl++;
  for (const start of [false, true]) {
    const wo = p.key + (start ? ' am Start' : ' auf der Durchfahrt');
    const mit = start ? baue({ ...sec, start, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 }, 2026, 12, 24) : dezember;
    const tannen = mit.items.filter((it) => it.name === baum);
    const sterne = mit.items.filter((it) => it.name === stern);
    assert.equal(tannen.length, 1, wo);
    assert.ok(sterne.length >= 4 && sterne.length <= 24, wo + ' Laternen');
    const sq = mit.squares[0];
    const t = tannen[0];
    assert.ok(t.x >= STREET.curbR + sq.d0 + t.fp.hw && t.x <= STREET.curbR + sq.d1 - t.fp.hw &&
      -t.z >= sq.u0 + t.fp.hd && -t.z <= sq.u1 - t.fp.hd, wo + ' Tanne außerhalb des Platzes');
    assert.ok(fanSpot(mit, FAN_RAUM), wo + ' Fans');
    for (const f of mit.fountains) assert.ok(!sightBlockers(mit, f).some((i) => neu(mit.items[i])), wo + ' Sicht zum Brunnen');
    for (const s of sterne) {
      const amMast = mit.items.filter((it) => it.z === s.z && Math.abs(it.x - s.x - 0.6 * Math.sin(s.ry)) < 0.001);
      assert.equal(amMast.length, 1, wo + ' Mast mit Fahne oder ohne Laterne');
      assert.match(amMast[0].name, /^lamp(Old|Gas|Ddr|Modern)$/, wo);
      assert.ok(s.y - amMast[0].y > 2.3, wo + ' Kopffreiheit');
    }
    if (start) continue;
    const rest = mit.items.filter((it) => it.name !== stern);
    const i = rest.indexOf(t);
    assert.equal(kit.info(juli.items[i].name).kind, 'tree', wo);
    rest[i] = juli.items[i];
    assert.deepEqual(rest, juli.items, wo + ' übriger Ort');
    assert.deepEqual(mit.walkers, juli.walkers, wo + ' Gehende');
  }
}
stelleTag(null);
console.log(places.length + ' Orte, ' + anzahl + ' mit Schmuck am Start und auf der Durchfahrt');
