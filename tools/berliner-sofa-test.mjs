// Berlin, 21.01.2017, sczCF5oOubM?t=5018. Hinten links steht genau ein Sofa.
// Es ersetzt die Bank so, dass Ortsplan und Sitzplätze gleich bleiben.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { Towns, townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { amStueck } = await import('../src/util.js');
const { lebenPlanen } = await import('../src/world/kit/stadtleben.js');

const stadt = new Towns(new THREE.Group());
const K = stadt.kit;
const sofas = (plan) => plan.items.filter((it) => it.name === 'benchSofa');
function anfahrt(name, s0, start = false) {
  const p = places.find((z) => z.key === name);
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, start, s0, s1: s0 + len, spotS: start ? 0 : s0 + Math.round(len * 0.6) };
  stadt.need(sec, {});
  const it = [...stadt.items.values()].find((t) => t.sec === sec);
  if (!it.plan) stadt.lay(it, true);
  return it;
}

stelleTag(new Date(2026, 6, 13, 12).getTime());
assert.equal(sofas(anfahrt('Berlin', -300, true).plan).length, 0, 'Kein Sofa im Startort');
assert.equal(sofas(anfahrt('Hamburg', 1000).plan).length, 0);
const { plan, sec } = anfahrt('Berlin', 10000);
assert.equal(sofas(plan).length, 1, 'Das Berliner Sofa fehlt oder steht doppelt');
const sofa = sofas(plan)[0];
assert(sofa.x < plan.fountains[0].x && -sofa.z > plan.fountains[0].u, 'Das Sofa gehört nach hinten links');
const normal = townPlan(K, sec);
const alt = normal.items[plan.items.indexOf(sofa)];
assert.equal(alt.name, 'bench');
assert.deepEqual({ ...sofa, name: 'bench' }, alt);
assert.deepEqual(plan.items.map((it) => it === sofa ? alt : it), normal.items, 'Ein anderer Teil des Orts hat sich verschoben');
for (const uhr of [840, 1350]) {
  const sitze = (p) => amStueck(lebenPlanen(p, K.info, { uhr })).leute.map((l) => [l.art, l.tut, l.x, l.u, l.y, l.yaw]);
  assert.deepEqual(sitze(plan), sitze(normal), 'Andere Passanten oder Sitzplätze um ' + uhr + ' Minuten');
}
// In der Nahaufnahme verschwanden die Unterschenkel im ersten Entwurf. Die Füße stehen vor dem Sockel.
// In beiden Detailstufen die echten Dreiecke prüfen, auch bei einer durchgehenden Kante ohne Punkt in der Mitte.
for (const fern of [false, true]) {
  const netz = K.street.geo('benchSofa', fern);
  const aussen = new THREE.Box3();
  let vorn = -Infinity;
  const sitz = [-0.4, 0.4].map((x) => new THREE.Ray(new THREE.Vector3(x, 1, 0), new THREE.Vector3(0, -1, 0)));
  const hoehe = [-Infinity, -Infinity];
  for (const geo of Object.values(netz)) {
    if (!geo?.isBufferGeometry) continue;
    const pos = geo.attributes.position;
    aussen.union(new THREE.Box3().setFromBufferAttribute(pos));
    for (let i = 0; i < (geo.index?.count ?? pos.count); i += 3) {
      const ecken = [i, i + 1, i + 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, geo.index ? geo.index.getX(j) : j));
      if (ecken.every((p) => p.x > 0.65) || ecken.every((p) => p.x < -0.65)) continue;
      for (const [j, strahl] of sitz.entries()) {
        const punkt = strahl.intersectTriangle(...ecken, false, new THREE.Vector3());
        if (punkt) hoehe[j] = Math.max(hoehe[j], punkt.y);
      }
      for (const p of ecken) if (p.y <= 0.476) vorn = Math.max(vorn, p.z);
    }
  }
  assert(hoehe.every((h) => Math.abs(h - 0.475) < 0.001), 'Beide Polster müssen so hoch wie die Holzbank sein');
  assert(Math.abs(aussen.min.y) < 0.001 && aussen.max.y <= 0.951, 'Das Sofa muss auf dem Pflaster stehen');
  assert(aussen.min.x >= -1 && aussen.max.x <= 1 && aussen.min.z >= -0.351 && aussen.max.z <= 0.351);
  assert(vorn > 0.1 && vorn <= 0.151, 'Kein Platz für die Beine vor dem Sofa bei ' + vorn + ' m');
}
stadt.begin();
stadt.sweep();
assert.equal(sofas(anfahrt('Berlin', 10000).plan).length, 1, 'Bei Rückfahrt in denselben Abschnitt steht noch das Sofa');
assert.equal(sofas(anfahrt('Berlin', 20000).plan).length, 0, 'Kein zweites Sofa im selben Stream');
stadt.reset();
assert.equal(sofas(anfahrt('Berlin', 30000).plan).length, 1, 'Wieder frei für den nächsten Stream');
stadt.reset();
stelleTag(new Date(2026, 6, 14, 12).getTime());
assert.equal(sofas(anfahrt('Berlin', 10000).plan).length, 0, 'Am Folgetag bleibt die Holzbank');
stadt.reset();
stelleTag(null);
console.log('✓ Ein Berliner Sofa hinten links, anderer Tag und neue Fahrt, gleiche Wege und Sitzplätze');
