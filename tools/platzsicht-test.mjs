// Sicht aus dem Cockpit vor der Parklücke. Mit --tabelle auch als Liste der Hindernisse.
// node tools/platzsicht-test.mjs --teil=1 prüft nur das erste von vier Vierteln.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
import { treffer, tafeln, koerper, messe } from './lib/platzsicht.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { EYE } = await import('../src/cockpit/cockpit.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { marktOf } = await import('../src/data-weihnachtsmarkt.js');

const kasten = { cx: 0, cz: -5, hw: 1, hd: 0.5, ang: 0 };
const durch = (fp, oben) => treffer([0, 1, 0], [0, 3, -10], fp, 0, oben);
assert.equal(durch(kasten, 1.8), Infinity);
assert.equal(durch(kasten, 2), 0.45);
assert.equal(durch({ ...kasten, ang: Math.PI / 2 }, 3), 0.4);
assert.equal(durch({ ...kasten, cz: -13 }, 4), Infinity);

const kit = createCityKit(W);
const wahl = process.argv.slice(2).filter((arg) => arg.startsWith('--teil'));
assert.ok(!wahl.length || (wahl.length === 1 && /^--teil=[1-4]$/.test(wahl[0])), 'Genau ein Viertel mit --teil=1 bis --teil=4 wählen');
const teil = wahl.length ? Number(wahl[0].at(-1)) : 0;
const maerkte = places.filter((q) => marktOf(q));
assert.equal(maerkte.length, 33);
const orte = maerkte.filter((_, i) => !teil || i % 4 === teil - 1);
const ergebnisse = [];
for (const p of orte) {
  const len = townLen(p.pop);
  for (const start of [false, true]) {
    const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
    if (start) Object.assign(sec, { start, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 });
    const plan = townPlan(kit, sec, 'winter');
    const ziel = tafeln(plan);
    const dinge = koerper(plan, (n) => kit.info(n));
    const zeile = { ort: p.key, lage: start ? 'Start' : 'Durchfahrt' };
    for (const d of [60, 45, 30, 15]) {
      const auge = [STREET.lane + EYE.x, EYE.y, d - plan.markt.bucht.u0 + EYE.z];
      for (const [name, tafel] of Object.entries(ziel)) {
        const { frei, davor } = messe(auge, tafel, dinge);
        zeile[name + d] = frei;
        if (d === 30) zeile[name + 'Davor'] = davor;
      }
    }
    ergebnisse.push(zeile);
  }
}
assert.equal(ergebnisse.length, 2 * orte.length);
assert.equal(new Set(ergebnisse.map((r) => r.ort + '/' + r.lage)).size, ergebnisse.length);
const fehlt = ergebnisse.filter((r) => r.parken30 < 5 || r.dach30 < 5);
if (process.argv.includes('--tabelle')) console.log(JSON.stringify(ergebnisse));
else console.log(ergebnisse.length + ' Pläne, ' + fehlt.length + ' mit weniger als fünf Punkten aus 30 m');
for (const r of fehlt) console.error(r.ort, r.lage, r.parken30, r.parkenDavor, r.dach30, r.dachDavor);
if (fehlt.length) process.exitCode = 1;
