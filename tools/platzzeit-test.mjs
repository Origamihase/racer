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
  const baum = (mai) => platzbaum(p, prof, mai);
  if (dauer.includes(p)) {
    for (const mai of [false, true]) assert.equal(baum(mai), 'maypole', p.key);
    continue;
  }
  const ersatz = baum(false);
  assert.match(ersatz, /^(streetTree|tree)/, p.key);
  const mai = baum(true);
  if (['DE', 'AT', 'CZ'].includes(p.cc) && p.key !== 'Helgoland') {
    assert.equal(mai, 'maypole', p.key);
  } else {
    assert.equal(mai, ersatz, p.key);
  }
  assert.equal(baum(false), ersatz);
}
console.log(doerfer.length + ' Dorfplätze, ganzjährig nur ' + dauer.map((p) => p.name).join(' und '));

// Im wirklichen Ortsplan beansprucht der Maibaum als „village“ auch einen Wurf für
// seine Fassadenfarbe. Bei einem Wechsel auf einen Baum müssen die Häuser gleich bleiben.
const { city: kit, abschnitt } = await import('./lib/parkluecke.mjs');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit, marktOf } = await import('../src/data-weihnachtsmarkt.js');
const bauten = (items) => items.filter((it) => it.name !== 'maypole' && ['village', 'shop', 'town'].includes(kit.info(it.name).kind));
for (const p of new Set([...doerfer, ...dauer])) {
  const prof = profileOf(p);
  let haeuser;
  const mitBucht = new Map();
  for (const monat of [7, 5, 12]) {
    const tag = +new Date(2027, monat - 1, 12, 12);
    stelleTag(tag);
    const { items } = kit.planTown(p);
    const soll = platzbaum(p, prof, monat === 5);
    for (const name of ['maypole', 'xmasTree']) {
      assert.equal(items.filter((it) => it.name === name).length, Number(name === soll), p.key + ', Monat ' + monat + ', ' + name);
    }
    const jetzt = bauten(items);
    assert.deepEqual(jetzt, haeuser ?? jetzt, p.key + ', Häuser im Monat ' + monat);
    haeuser = jetzt;

    // Auf der Fahrt hat jeder Ort eine Parkbucht. Auch ein gewöhnlicher Laden kommt als opts.markt
    // in den Ortsplan. Er darf die Wahl des Baums nicht ändern, etwa in Lake Buena Vista im Juli.
    for (const start of [false, true]) {
      const plan = townPlan(kit, abschnitt(p, start), marktzeit(tag));
      const wo = p.key + (start ? ' am Start' : ' auf der Durchfahrt') + ', Monat ' + monat;
      const markt = marktOf(p, marktzeit(tag));
      assert.ok(markt ? plan.markt?.baum : plan.markt?.laden, wo + (markt ? ' ohne Markttanne' : ' ohne Laden'));
      assert.equal(plan.items.filter((it) => it.name === 'maypole').length, Number(soll === 'maypole'), wo + ', Maibaum');
      // Bei der Durchfahrt steht der Dorfbrunnen auf der Verkehrsinsel. In der Platzmitte
      // muss dann der Baum des Orts stehen, im Advent darf ihn die Tanne ersetzen.
      if (!start && monat !== 12 && sizeOf(p.pop) === 'dorf') {
        const { x, u } = plan.gehweg.mitte;
        assert.ok(plan.items.some((it) => it.name === soll && it.x === x && it.z === -u), wo + ', Platzmitte ohne ' + soll);
      }
      // Auch die hintere Reihe behält ihren Abstand zum Platz (Schuppen in Wacken).
      const reihen = bauten(plan.items);
      if (monat === 7) mitBucht.set(start, reihen);
      else assert.deepEqual(reihen, mitBucht.get(start), wo + ', Häuser');
    }
  }
}
stelleTag(null);
