// Jahreszeit am Dorfplatz. Die zwei belegten mehrjährigen Maibäume bleiben. Ein Ortswechsel darf
// weder den nächsten Ort noch die Liste im Steckbrief ändern.
import assert from 'node:assert/strict';
import { places } from '../src/map/graph.js';
import { profileOf, sizeOf } from '../src/world/kit/ortsprofil.js';
import { platzbaum } from '../src/world/kit/platzzeit.js';

const dauer = places.filter((p) => profileOf(p).maibaum);
assert.deepEqual(dauer.map((p) => p.key).sort(), ['Ismaning', 'Schwangau']);
const doerfer = places.filter((p) => sizeOf(p.pop) === 'dorf');
for (const p of new Set([...doerfer, ...dauer])) {
  const prof = profileOf(p);
  const baum = (mai, advent) => platzbaum(p, prof, mai, advent);
  if (dauer.includes(p)) {
    for (const zeit of [[false, false], [true, false], [false, true]]) assert.equal(baum(...zeit), 'maypole', p.key);
    continue;
  }
  const ersatz = baum(false, false);
  assert.match(ersatz, /^(streetTree|tree)/, p.key);
  const mai = baum(true, false);
  const advent = baum(false, true);
  if (['DE', 'AT', 'CZ'].includes(p.cc) && p.key !== 'Helgoland') {
    assert.equal(mai, 'maypole', p.key);
    assert.equal(advent, 'xmasTree', p.key);
  } else {
    assert.equal(mai, ersatz, p.key);
    assert.equal(advent, ersatz, p.key);
  }
  assert.equal(baum(false, false), ersatz);
}
console.log(doerfer.length + ' Dorfplätze, ganzjährig nur ' + dauer.map((p) => p.name).join(' und '));

// Im wirklichen Ortsplan beansprucht der Maibaum als „village“ auch einen Wurf für
// seine Fassadenfarbe. Bei einem Wechsel auf einen Baum müssen die Häuser gleich bleiben.
const { installDom } = await import('./lib/fakedom.mjs');
installDom();
const { createCityKit } = await import('../src/world/kit/city.js');
const { W } = await import('../src/curve.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const kit = createCityKit(W);
for (const p of new Set([...doerfer, ...dauer])) {
  const prof = profileOf(p);
  let haeuser;
  for (const monat of [7, 5, 12]) {
    stelleTag(+new Date(2027, monat - 1, 12, 12));
    const { items } = kit.planTown(p);
    const soll = platzbaum(p, prof, monat === 5, monat === 12);
    for (const name of ['maypole', 'xmasTree']) {
      assert.equal(items.filter((it) => it.name === name).length, Number(name === soll), p.key + ', Monat ' + monat + ', ' + name);
    }
    const jetzt = items.filter((it) => it.name !== 'maypole' && ['village', 'shop', 'town'].includes(kit.info(it.name).kind));
    assert.deepEqual(jetzt, haeuser ?? jetzt, p.key + ', Häuser im Monat ' + monat);
    haeuser = jetzt;
  }
}
stelleTag(null);
