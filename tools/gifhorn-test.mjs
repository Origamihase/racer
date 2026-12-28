
// Gifhorn: Vor der Parklücke steht das ganze Jahr etwas zum Anschauen, in der Adventszeit der Weihnachtsmarkt, danach der Stand der
// Großfamilie. Kaufen kann Mini Adam dort nie etwas (der Eigentümer, 28.12.2026: „Einen Mitleidskauf soll es auch in Gifhorn nicht
// geben, da wir hier besondere Erlebnisse und Erinnerungen haben.“), auch nicht beim Anhalten am Straßenrand. An der Lücke wartet
// das Kinderauto (was dort geschieht: erlebnisse-test).
import assert from 'node:assert/strict';
import { abschnitt, city, spiel } from './lib/parkluecke.mjs';
import { places } from '../src/map/graph.js';
import { marktzeit } from '../src/data-weihnachtsmarkt.js';
import { ladenDinge } from '../src/data-platzladen.js';
import { stelleTag } from '../src/game/festzeit.js';
import { MITLEID } from '../src/game/gags.js';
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
    // An der Lücke ist es immer das Erlebnis, nie ein Einkauf
    const { g } = spiel([sec], () => plan);
    assert.equal(g.markt.laden(sec), 'kinderauto', hier);
    assert.deepEqual(g.markt.angebot(sec), [], hier + ' gibt es etwas zu kaufen');
  }
}
for (const p of places) {
  assert.equal(ladenOf(p) === 'laFamila', p === gifhorn, p.key);
  if (ladenOf(p) === 'shopIce') assert.ok(ladenDinge('shopIce', p.key).some((e) => e.t === 'zwei Kugeln Eis'), p.key);
}

// Wer mitten im Ort vor einem Laden oder einer Hütte hält, kauft überall etwas, nur in Gifhorn nicht
for (const [key, kauft] of [['Gifhorn', false], ['Hanau', true]]) {
  const sec = abschnitt(places.find((p) => p.key === key), false);
  const { g } = spiel([sec], () => townPlan(city, sec));
  Object.assign(g, { money: 100 });
  g.gags.shopAt = () => 'shopBakery';
  g.gags.mitleid.next = 0;
  for (let t = 0; t < MITLEID.stand + 1; t += 0.05) g.gags.updateMitleid(0.05);
  assert.equal(g.gags.mitleid.n, kauft ? 1 : 0, key);
  assert.equal(g.money < 100, kauft, key);
}
console.log('Gifhorn: fünf Stichtage als Start und Durchfahrt, kein Einkauf an der Lücke und keiner am Straßenrand, alle Orte auf Exklusivität geprüft');
