// Gifhorn, 10.05.2018, hwIbo9D8WAI?t=1555. Die Hundebucht vor La Famila liegt links vom Kinderauto.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const THREE = await import('three');
const { Towns, townPlan } = await import('../src/world/xxl/towns.js');
const { anfahrt, vorbeifahren } = await import('./lib/ortsbesuch.mjs');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { STREET } = await import('../src/world/kit/layout.js');

const stadt = new Towns(new THREE.Group());
function tag(monat, datum) {
  stadt.reset();
  const ms = +new Date(2026, monat - 1, datum, 12);
  stelleTag(ms);
  stadt.marktzeit = marktzeit(ms);
}

// Am gebauten Ort messen. Pylon und Verbotsschild stehen vor dem Platz, die Hundebucht auf dem Asphalt des Markts.
function besuch(s, erwartet, start = false) {
  const { plan, sec, famila } = anfahrt(stadt, 'Gifhorn', s, start);
  const laden = plan.items.find((i) => i.name === 'laFamila');
  assert(laden);
  assert.deepEqual(plan.items, townPlan(stadt.kit, sec, stadt.marktzeit).items, 'Übriger Ortsplan verändert');
  const box = new THREE.Box3();
  const marken = new Set();
  const netze = famila.group.children.filter((m) => m.material === stadt.kit.core.matte || m.material === stadt.kit.core.glossy);
  assert.equal(netze.length, 2, 'Zusätzliches Netz für den Hundeplatz');
  for (const m of netze) {
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, i);
      p.sub(laden).applyAxisAngle(new THREE.Vector3(0, 1, 0), -laden.ry);
      if (p.z >= 0) continue;
      box.expandByPoint(p);
      // Zwischen Asphalt und Knöchelhöhe liegen nur die Parkmarkierungen und der Napf.
      const h = p.y - STREET.top;
      if (h <= 0.001 || h > 0.08 || Math.hypot(p.x + 10.35, p.z + 1.39) < 0.25) continue;
      const art = Math.abs(p.x + 9.85) > 0.7 ? 'Linie' : 'Pfote';
      assert(h >= 0.03, art + ' liegt zu dicht auf dem Asphalt');
      assert(m.material.polygonOffset && m.material.polygonOffsetUnits < 0, art + ' ohne Tiefenversatz');
      marken.add(art);
    }
  }
  assert.equal(!box.isEmpty(), erwartet, 'Hundeplatz in der falschen Durchfahrt oder am falschen Tag');
  if (erwartet) {
    assert.deepEqual(marken, new Set(['Linie', 'Pfote']));
    assert(box.min.x >= -11.2 && box.max.x <= -8.8, 'Hundebucht steht in der Kohlkiste oder in der Säule');
    assert(box.min.z >= -2.6 && box.max.z <= -0.05, 'Hundebucht ragt in die Fahrgasse oder auf den Platz');
    assert(Math.abs(box.min.y - STREET.top) < 0.001 && box.max.y > 1.4 && box.max.y < 2.4, 'Höhe der Hundebucht');
  }
  return famila.group.userData.tris;
}

tag(7, 12);
const normal = besuch(-300, false, true);
vorbeifahren(stadt, 'Gifhorn', 5000);
const mit = besuch(10000, true);
assert(mit > normal && mit - normal <= 480, 'Zu aufwendige Hundebucht');
stadt.begin();
stadt.sweep();
assert.equal(besuch(10000, true), mit, 'Dieselbe Anfahrt nach dem Zurücksetzen des Abschnitts');
besuch(20000, false);
tag(7, 13);
besuch(10000, false);
tag(7, 14);
besuch(10000, false);
tag(12, 24);
assert(stadt.marktzeit);
besuch(10000, true);
stadt.reset();
stelleTag(null);
console.log('✓ Gifhorn, Hundeplatz. Lage, Durchfahrt, Rückfahrt, Tageswechsel und Advent.', mit - normal, 'Dreiecke');
