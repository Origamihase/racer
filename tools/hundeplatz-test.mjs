// Gifhorn, 10.05.2018, hwIbo9D8WAI?t=1555. Die Hundebucht vor der Großfamilie steht neben der Anfahrt.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { Towns, townPlan } = await import('../src/world/xxl/towns.js');
const { anfahrt, vorbeifahren } = await import('./lib/ortsbesuch.mjs');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { STREET, aabb } = await import('../src/world/kit/layout.js');

const stadt = new Towns(new THREE.Group());
function tag(monat, datum) {
  stadt.reset();
  const ms = +new Date(2026, monat - 1, datum, 12);
  stelleTag(ms);
  stadt.marktzeit = marktzeit(ms);
}

// Das Parkschild mit der Pfote steht rechts vor der Großfamilie. Im gebauten Ort den Standort und
// an den Dreiecken aller Detailstufen die Bucht und ihren Abstand vom Pflaster prüfen.
function besuch(s, erwartet, start = false) {
  const { plan, sec, famila } = anfahrt(stadt, 'Gifhorn', s, start);
  const K = stadt.kit;
  const [bucht, zweite] = plan.items.filter((i) => i.name === 'hundeplatz');
  assert(!zweite);
  assert.equal(!!bucht, erwartet, 'Hundeplatz in der falschen Durchfahrt');
  assert(plan.items.some((i) => i.name === 'laFamila'));
  assert.deepEqual(plan.items.filter((i) => i !== bucht), townPlan(K, sec, stadt.marktzeit).items, 'Übriger Ortsplan verändert');
  const netze = famila.group.children.filter((m) => m.material === K.core.matte || m.material === K.core.glossy);
  assert.equal(netze.length, 2, 'Zusätzliches Netz vor der Großfamilie');
  if (!erwartet) return;
  const [links, rechts, hinten] = aabb(bucht.fp);
  assert(links >= STREET.curbR && rechts <= STREET.curbR + 2.3, 'Hundebucht steht neben dem Pflaster');
  assert(-hinten < plan.fountains[0].u - 9, 'Hundebucht gehört vor die Platzmitte');
  assert.equal(bucht.y, STREET.top);
  for (const fern of [false, true]) {
    const geo = K.street.geo('hundeplatz', fern);
    assert(geo.info.tris <= (fern ? 480 : 1000), 'Zu aufwendige Hundebucht');
    const box = new THREE.Box3();
    const marken = new Set();
    for (const g of Object.values(geo)) {
      if (!g?.isBufferGeometry) continue;
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const p = new THREE.Vector3().fromBufferAttribute(pos, i);
        box.expandByPoint(p);
        if (p.y <= 0.001 || p.y > 0.08 || Math.hypot(p.x + 0.5, p.z + 0.38) < 0.25) continue;
        const art = Math.abs(p.x) > 0.7 ? 'Linie' : 'Pfote';
        assert(p.y >= 0.03, art + ' liegt zu dicht auf dem Pflaster');
        assert(g === geo.gloss && K.core.glossy.polygonOffset && K.core.glossy.polygonOffsetUnits < 0, art + ' ohne Tiefenversatz');
        marken.add(art);
      }
    }
    assert.deepEqual(marken, new Set(['Linie', 'Pfote']));
    assert(Math.max(-box.min.x, box.max.x) < 0.881 && Math.max(-box.min.z, box.max.z) < 0.821, 'Grundriss der Hundebucht');
    assert(Math.abs(box.min.y) < 0.001 && box.max.y > 1.4 && box.max.y < 2.4, 'Höhe der Hundebucht');
  }
  return bucht;
}

tag(7, 12);
besuch(-300, false, true);
vorbeifahren(stadt, 'Gifhorn', 5000);
const mit = besuch(10000, true);
stadt.begin();
stadt.sweep();
assert.deepEqual(besuch(10000, true), mit, 'Dieselbe Anfahrt nach dem Zurücksetzen des Abschnitts');
besuch(20000, false);
tag(7, 13);
besuch(10000, true);
tag(7, 14);
besuch(10000, true);
tag(12, 24);
assert(stadt.marktzeit);
besuch(10000, true);
stadt.reset();
stelleTag(null);
console.log('✓ Gifhorn, Hundeplatz. Lage, Durchfahrt, Rückfahrt, Tageswechsel und Advent');
