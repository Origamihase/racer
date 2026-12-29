// Sicht aus dem Cockpit vor der Parklücke. Mit --tabelle auch als Liste der Hindernisse.
// --teil=1 prüft nur das erste von vier Vierteln. --streng meldet auch die zwei bekannten
// Ausnahmen rot. Neben den 854 Ladenplänen prüfen wir an den Marktorten auch die Weihnachtsstände.
// --advent beschränkt den Lauf auf die Pläne zur Weihnachtszeit.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
import { treffer, tafeln, koerper, messe, messeLaeden } from './lib/platzsicht.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { EYE } = await import('../src/cockpit/cockpit.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { marktOf } = await import('../src/data-weihnachtsmarkt.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { stelleTag } = await import('../src/game/festzeit.js');
stelleTag(Date.UTC(2026, 11, 24, 12));
await messeLaeden();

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
const orte = places.filter((_, i) => !teil || i % 4 === teil - 1);
const ergebnisse = [];
const advent = process.argv.includes('--advent');
const plaene = orte.flatMap((p) => {
  const winter = { p, zeit: 'winter' };
  const laden = { p, zeit: '' };
  return advent ? [winter] : marktOf(p) ? [laden, winter] : [laden];
});
for (const { p, zeit } of plaene) {
  const len = townLen(p.pop);
  for (const start of [false, true]) {
    const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
    if (start) Object.assign(sec, { start, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 });
    const plan = townPlan(kit, sec, zeit);
    assert.equal(!plan.markt.laden, !!marktOf(p, zeit), p.key + ' hat die falsche Art von Stand');
    const ziel = tafeln(plan);
    const dinge = koerper(plan, (n) => kit.info(n));
    const zeile = { ort: p.key, nr: p.i, zeit, typ: plan.markt.huetten[0].name, lage: start ? 'Start' : 'Durchfahrt' };
    for (const d of [60, 45, 30, 15]) {
      const auge = [STREET.lane + EYE.x, EYE.y, d - plan.markt.bucht.u0 + EYE.z];
      for (const [name, tafel] of Object.entries(ziel)) {
        if (!tafel) {
          zeile[name + d] = 0;
          zeile[name + 'Davor'] = 'Schild fehlt';
          continue;
        }
        const { frei, davor } = messe(auge, tafel, dinge);
        zeile[name + d] = frei;
        if (d === 30) zeile[name + 'Davor'] = davor;
      }
    }
    // Beim Versetzen darf der Mast in Gifhorn das P nicht erst auf den letzten Metern verdecken.
    if (!start && p.key === 'Gifhorn') assert.ok(zeile.parken15 >= 5, 'Gifhorn, P aus 15 m verdeckt');
    ergebnisse.push(zeile);
  }
}
assert.equal(ergebnisse.length, 2 * plaene.length);
assert.equal(new Set(ergebnisse.map((r) => r.ort + '/' + r.lage + '/' + r.zeit)).size, ergebnisse.length);
const fehlt = ergebnisse.filter((r) => r.parken30 < 5 || r.dach30 < 5);
if (process.argv.includes('--tabelle')) console.log(JSON.stringify(ergebnisse));
else console.log(ergebnisse.length + ' Pläne, ' + fehlt.length + ' mit weniger als fünf Punkten aus 30 m');
for (const r of fehlt) console.error(r.ort, r.lage, r.parken30, r.parkenDavor, r.dach30, r.dachDavor);
// Beide Einschränkungen beim Start sind unabhängig von der Laterne. Die Messwerte
// bleiben sichtbar. Ein weiteres Hindernis an einem der beiden Zeichen ist ein Fehler.
function bekannt(r) {
  if (r.lage !== 'Start') return false;
  if (r.ort === 'SkylineTV-LIVE-Stadt') return r.parkenDavor === 'Schild fehlt' && r.dach30 >= 5;
  if (r.ort === 'Rex') return r.parken30 >= 5 && r.dach30 === 3 && r.dachDavor === 'fountainMarket × 6';
  return false;
}
if (fehlt.some((r) => !bekannt(r) || process.argv.includes('--streng'))) process.exitCode = 1;
