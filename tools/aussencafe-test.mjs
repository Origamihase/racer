import assert from 'node:assert/strict';
import { city, abschnitt } from './lib/parkluecke.mjs';
import { places } from '../src/map/graph.js';
import { loadLandscape } from '../src/map/landscape.js';
import { stelleTag } from '../src/game/festzeit.js';
import { marktzeit } from '../src/data-weihnachtsmarkt.js';
import { townPlan } from '../src/world/xxl/towns.js';
import { kalender } from '../src/world/jahreszeit.js';
import { gradAmOrt } from '../src/world/temperatur.js';
import { fanSpot } from '../src/world/kit/layout.js';
import { darsteller, lebt } from '../src/world/kit/leben.js';
import { lebenPlanen } from '../src/world/kit/stadtleben.js';

await loadLandscape();
const t = +new Date(2026, 11, 24, 12);
const cafe = (it) => it.name === 'cafeSet';
const sitztImCafe = (w) => w.mit?.gruppe?.startsWith('cafe');
function leute(plan, uhr) {
  const e = city.fanExt();
  const spot = fanSpot(plan, e);
  const platz = spot ? [[spot.x + e[0] - 0.3, spot.x + e[1] + 0.3, spot.z + e[2] - 0.3, spot.z + e[3] + 0.3]] : [];
  const leben = lebenPlanen(plan, city.info, { uhr, platz });
  let r;
  do r = leben.next(); while (!r.done);
  const menschen = plan.items.filter((it) => !it.tiefe && lebt(city.info(it.name)));
  const { leute, leereSitze, unter } = r.value;
  return darsteller(menschen, leute, city.info, { ort: plan.place.key, leereSitze, unter }).leute;
}
for (const [name, wahl, draussen] of [
  ['Gelnhausen', 'winter', false], ['Hanau', 'winter', false], ['Erlensee', 'winter', false], ['Erlensee', 'sommer', true],
  ['Kapstadt', 'winter', true], ['Kapstadt', 'sommer', false],
  ['Houston', 'datum', false], ['Los Angeles', 'datum', true],
  ['Berlin', 'datum', false], ['Miami', 'datum', true],
]) {
  const ort = places.find((p) => p.name === name);
  const k = kalender(t, wahl, 0);
  const grad = Math.round(gradAmOrt(k, ort));
  stelleTag(t, wahl);
  const zeit = marktzeit(t, wahl);
  const sec = abschnitt(ort, false);
  const ohne = townPlan(city, sec, zeit);
  const plan = townPlan(city, sec, zeit, k);
  const fall = name + ' bei ' + grad + ' °C (' + wahl + ')';
  if (name === 'Houston') assert.equal(grad, 14, fall);
  if (name === 'Los Angeles') assert.equal(grad, 15, fall);
  assert.equal(grad > 14, draussen, fall);
  assert.equal(plan.items.filter(cafe).length, Number(draussen), fall + ' Schirm und Stühle');
  assert.deepEqual(fanSpot(plan, city.fanExt()), fanSpot(ohne, city.fanExt()), fall + ' anderer Platz für die Fans');
  const mittag = leute(plan, 780);
  if (draussen) assert.deepEqual(plan.items.filter(cafe), ohne.items.filter(cafe), fall + ' anderer Tisch');
  assert.equal(mittag.filter(sitztImCafe).length, draussen ? 2 : 0, fall + ' Mittagsgäste');
  assert.equal(leute(plan, 30).filter(sitztImCafe).length, 0, fall + ' Gäste bei Nacht');
  if (name === 'Berlin') {
    // Der Markt hat seinen eigenen Winterbetrieb, er ersetzt die Terrasse schon vor dem Vergleich.
    assert.ok(plan.markt && !plan.markt.laden, 'Weihnachtsmarkt fehlt');
    assert.ok(!ohne.items.some(cafe) && !plan.terrasse, 'Terrasse im Weihnachtsmarkt');
  } else {
    assert.equal(ohne.items.filter(cafe).length, 1, fall + ' Vergleich ohne Kalender');
    // Das Einräumen darf den anderen Figuren weder den Weg noch die Gruppe ändern.
    const andere = (liste) => liste.filter((w) => !sitztImCafe(w));
    const jetzt = andere(mittag), vorher = andere(leute(ohne, 780));
    assert.equal(jetzt.length, vorher.length, fall + ' Zahl der Passanten');
    for (const [i, w] of jetzt.entries()) {
      assert.equal(w.kleid, vorher[i].kleid, fall + ' andere Kleidung bei Passant ' + i);
      assert.equal(w.seed, vorher[i].seed, fall + ' andere Bewegung bei Passant ' + i);
      assert.deepEqual(w, vorher[i], fall + ' Passant ' + i);
    }
  }
  const haeuser = (a) => a.items.filter((it) => ['village', 'shop', 'town'].includes(city.info(it.name).kind));
  assert.deepEqual(haeuser(plan), haeuser(ohne), fall + ' andere Häuser');
  assert.deepEqual(plan.fountains, ohne.fountains, fall + ' veränderte Brunnen');
}
stelleTag(null);
