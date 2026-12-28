// Gifhorn behält seinen Weihnachtsmarkt. Am selben Parkplatz öffnet danach die Großfamilie.
import assert from 'node:assert/strict';
import { abschnitt, city } from './lib/parkluecke.mjs';
import { places } from '../src/map/graph.js';
import { marktzeit } from '../src/data-weihnachtsmarkt.js';
import { LADEN_ORTE, ladenDinge } from '../src/data-platzladen.js';
import { stelleTag } from '../src/game/festzeit.js';
import { ladenOf } from '../src/world/kit/ladenwahl.js';
import { townPlan } from '../src/world/xxl/towns.js';
import { atlasUV } from '../src/world/kit/citycore.js';
import { SCHILD_FELDER } from '../src/world/kit/schilder.js';

// Unter den Plakaten muss auch mit je vier Pixeln Rand das ganze Schild Platz haben.
const [x, y, rechts, oben] = atlasUV('s:laFamila');
const rand = 8 / 2048;
for (const [feld] of SCHILD_FELDER) {
  const [u, v, r, o] = atlasUV(feld);
  assert.ok(rechts + rand <= u || r + rand <= x || oben + rand <= v || o + rand <= y, feld);
}

const gifhorn = places.find((p) => p.key === 'Gifhorn');
for (const start of [false, true]) {
  const sec = abschnitt(gifhorn, start);
  for (const [monat, tag, markt] of [[11, 24, true], [0, 6, true], [0, 7, false], [9, 31, false], [10, 1, true]]) {
    const zeit = new Date(2026, monat, tag, 12).getTime();
    stelleTag(zeit);
    const plan = townPlan(city, sec, marktzeit(zeit));
    const hier = tag + '.' + (monat + 1) + '. in Gifhorn';
    assert.ok(plan.items.some((it) => it.name === 'laFamila'), hier + ' fehlt der große Markt');
    const m = plan.markt;
    assert.equal(m.laden ?? 'weihnachtsmarkt', markt ? 'weihnachtsmarkt' : 'laFamila', hier);
    assert.deepEqual(plan.items.filter((it) => /^platz[A-Z]\w+@/.test(it.name)).map((it) => it.name),
      markt ? [] : ['platzLaFamila@fachwerk'], hier);
    if (markt) assert.ok(m.huetten.length && m.baum, hier);
    else assert.equal(m.huetten.length, 1, hier);
  }
}
const auswahl = ['einen kostenfreien Einkaufswagen', 'eine Guthabenkarte'];
assert.deepEqual(LADEN_ORTE.Gifhorn.t, auswahl);
assert.deepEqual(ladenDinge('laFamila', 'Gifhorn').map((e) => e.t), auswahl);
assert.equal(ladenDinge('laFamila', 'Gifhorn')[0].preis, 1);
for (const p of places) {
  assert.equal(ladenOf(p) === 'laFamila', p === gifhorn, p.key);
  if (p !== gifhorn) assert.deepEqual(ladenDinge('laFamila', p.key), [], p.key);
  if (ladenOf(p) === 'shopIce') assert.ok(ladenDinge('shopIce', p.key).some((e) => e.t === 'zwei Kugeln Eis'), p.key);
}
console.log('Gifhorn: fünf Stichtage als Start und Durchfahrt, zwei Einkäufe, alle Orte auf Exklusivität geprüft');
