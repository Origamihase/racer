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
const { EYE } = await import('../src/cockpit/cockpit.js');
const { aabb, segHitsBox, isModellstadt, sightBlockers, fanSpot, FAN_RAUM, STREET } = await import('../src/world/kit/layout.js');
const { chargeOf } = await import('../src/world/xxl/charge.js');

const kit = createCityKit(W);
const stern = 'adventsStern';
const baum = 'xmasTree';
const bogen = 'xmasBogen';
const mast = 'xmasLichtmast';
const neu = (it) => [stern, baum, bogen, mast].includes(it.name);
const geo = (name, fern) => kit.street.geo(name, fern);
const kosten = [];
for (const fern of [false, true]) {
  const dreiecke = (name) => geo(name, fern).info.tris;
  assert.ok(geo(stern, fern).light);
  kosten.push({ lampe: dreiecke(stern), kette: dreiecke(bogen) + 2 * dreiecke(mast) });
}

function baue(sec, jahr, monat, tag) {
  stelleTag(+new Date(jahr, monat - 1, tag, 12));
  return townPlan(kit, sec, monat === 12 ? 'winter' : '');
}

// Gegen die fertigen Grundrisse prüfen, unabhängig von der Platzsuche.
function durchfahrt(mit, sec, wo, boegen, masten) {
  if (mit.size === 'gross') {
    const meter = boegen.map((b) => -b.z);
    assert.ok(Math.max(...meter) - Math.min(...meter) >= mit.len / 2, wo + ' Ketten nur in einer Ortshälfte');
  }
  const einfahrt = chargeOf(sec).drive;
  for (const b of boegen) {
    const paar = masten.filter((m) => m.z === b.z).sort((a, b) => a.x - b.x);
    assert.equal(paar.length, 2, wo);
    assert.ok(Math.abs(paar[0].x - STREET.curbL + 0.45) < 0.01 && Math.abs(paar[1].x - STREET.curbR - 0.45) < 0.01, wo);
    assert.ok(sec.s0 - b.z < einfahrt.s0 - 0.3 || sec.s0 - b.z > einfahrt.s1 + 0.3, wo + ' Ladepark');
    for (const w of mit.walkers) for (const m of paar) {
      assert.ok(Math.abs(w.x - m.x) > 1.2 || -m.z < w.a - 1.2 || -m.z > w.b + 1.2, wo + ' Gehweg');
    }
    const oben = aabb(b.fp);
    for (const it of mit.items) {
      if (it === b || paar.includes(it) || it.fp.h < 4) continue;
      const [x0, x1, z0, z1] = aabb(it.fp);
      assert.ok(x0 > oben[1] || x1 < oben[0] || z0 > oben[3] || z1 < oben[2], wo + ' Kette in ' + it.name);
    }
  }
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
    if (!marktOf(p)) assert.ok(!dezember.items.some(neu), p.key);
    continue;
  }
  anzahl++;
  for (const start of [false, true]) {
    const wo = p.key + (start ? ' am Start' : ' auf der Durchfahrt');
    const hier = start ? { ...sec, start, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 } : sec;
    const mit = start ? baue(hier, 2026, 12, 24) : dezember;
    const tannen = mit.items.filter((it) => it.name === baum);
    const sterne = mit.items.filter((it) => it.name === stern);
    const boegen = mit.items.filter((it) => it.name === bogen);
    const masten = mit.items.filter((it) => it.name === mast);
    if (mit.size !== 'dorf') assert.ok(boegen.length, wo + ' ohne Lichterkette');
    else assert.ok(boegen.length <= 1, wo + ' zu viele Lichterketten');
    assert.equal(masten.length, boegen.length * 2, wo);
    for (const { lampe, kette } of kosten) {
      assert.ok(sterne.length * lampe + boegen.length * kette <= 5 * kette, wo + ' mehr Dreiecke als am Markt');
    }
    durchfahrt(mit, hier, wo, boegen, masten);
    assert.equal(tannen.length, 1, wo);
    assert.ok(sterne.length >= 4 && sterne.length <= 24, wo + ' Laternen');
    const sq = mit.squares[0];
    const t = tannen[0];
    assert.ok(t.x >= STREET.curbR + sq.d0 + t.fp.hw && t.x <= STREET.curbR + sq.d1 - t.fp.hw &&
      -t.z >= sq.u0 + t.fp.hd && -t.z <= sq.u1 - t.fp.hd, wo + ' Tanne außerhalb des Platzes');
    assert.ok(fanSpot(mit, FAN_RAUM), wo + ' Fans');
    for (const f of mit.fountains) assert.ok(!sightBlockers(mit, f).some((i) => neu(mit.items[i])), wo + ' Sicht zum Brunnen');
    for (const s of sterne) {
      // Das P ist 84 cm breit und hängt auf Höhe der Sterne. 30 m vor der Lücke
      // müssen Mitte und beide Seiten der Tafel frei von Sternen sein.
      const bucht = mit.markt?.bucht;
      if (bucht?.schild) for (const dx of [-0.32, 0, 0.32]) {
        assert.ok(!segHitsBox(STREET.lane + EYE.x, 30 - bucht.u0 + EYE.z, bucht.schild.x + dx, bucht.schild.z + 0.05, s.fp), wo + ' Stern vor dem Parkschild');
      }
      const amMast = mit.items.filter((it) => it.z === s.z && Math.abs(it.x - s.x - 0.6 * Math.sin(s.ry)) < 0.001);
      assert.equal(amMast.length, 1, wo + ' Mast mit Fahne oder ohne Laterne');
      assert.match(amMast[0].name, /^lamp(Old|Gas|Ddr|Modern)$/, wo);
      assert.ok(s.y - amMast[0].y > 2.3, wo + ' Kopffreiheit');
    }
    if (start) continue;
    const rest = mit.items.filter((it) => it === t || !neu(it));
    const i = rest.indexOf(t);
    assert.equal(kit.info(juli.items[i].name).kind, 'tree', wo);
    rest[i] = juli.items[i];
    assert.deepEqual(rest, juli.items, wo + ' übriger Ort');
    assert.deepEqual(mit.walkers, juli.walkers, wo + ' Gehende');
  }
}
stelleTag(null);
console.log(places.length + ' Orte, ' + anzahl + ' mit Schmuck am Start und auf der Durchfahrt');
