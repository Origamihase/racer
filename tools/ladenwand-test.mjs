// Freie Ladenwände aus den Vergleichsbildern (#532). Auch die kleine Wand im Spiegel
// muss beim Wechsel zwischen nah und fern dieselben Fenster zeigen.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
import { FENSTER_U, glasV } from '../src/world/kit/citycore.js';
import { LADENHOEFE } from '../src/world/kit/grossstadt-plan.js';
import { hausArt } from '../src/world/kit/nachbarn.js';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const city = createCityKit(W);

// An der Seitenwand nur die Scheiben selbst, ohne die davor liegenden Rahmen,
// Gardinen und Rollos. Die Eckpunkte der Rundbögen bleiben dabei erhalten.
function glas(g, seite = -1) {
  const { position: p, uv } = g.gloss.attributes;
  const punkte = new Set();
  for (let i = 0; i < p.count; i += 3) {
    const k = [i, i + 1, i + 2];
    if (!k.every((j) => {
      const ab = seite * p.getX(j) - g.info.w / 2;
      const v = uv.getY(j);
      return ab > 0.011 && ab < 0.016 && p.getZ(j) < -0.3 && v >= glasV(0) - 1e-5 && v <= glasV(-1) + 1e-5;
    })) continue;
    for (const j of k) {
      const an = Math.abs(uv.getX(j) - FENSTER_U) < 1e-4;
      punkte.add([(-p.getZ(j)).toFixed(3), p.getY(j).toFixed(3), an, uv.getY(j)].join('/'));
    }
  }
  return [...punkte].sort();
}

const { LADEDACH } = await import('../src/world/kit/rest.js');
const amPark = new Set(Object.values(LADENHOEFE).map(ort => ort.park ?? ort.start));
const haeuser = new Set(Object.values(LADENHOEFE).flatMap(Object.values));
assert.equal(haeuser.size, 13); // Die beiden amerikanischen Eisdielen teilen sich die Form.
for (const name of haeuser) {
  const hof = name + '-hof';
  assert.equal(hausArt(hof), name);
  const nah = city.town.geo(hof);
  const fern = city.town.geo(hof, true);
  const ecken = glas(nah);
  assert.ok(ecken.length >= 32, hof + ' zu wenige Scheiben');
  assert.deepEqual(ecken, glas(fern), hof + ' verändert die Fenster beim Näherkommen');
  assert.deepEqual(glas(nah, 1), glas(city.town.geo(name), 1), hof + ' Fenster zum Nachbarhaus');

  // Der flache Rundbogen an der Seite hat sechs Abschnitte wie der an der fernen Front.
  const front = city.town.geo(name, true).gloss.attributes.position;
  const hoehen = new Set();
  for (let i = 0; i < front.count; i++) if (front.getZ(i) > 0) hoehen.add(+front.getY(i).toFixed(3));
  const dach = city.info('ladepark_start').h;
  for (const punkt of ecken) {
    const [tiefe, y] = punkt.split('/').map(Number);
    assert.ok(tiefe > 0.5 && tiefe < nah.info.d - 0.5, hof + ' Scheibe am Rand');
    assert.ok(y > dach, hof + ' Scheibe hinter dem Ladedach');
    if (amPark.has(name)) {
      // Vergleichskamera 7 m vor der Hausflucht, 20,2 m längs, Augenhöhe 1,32 m.
      // Der Strahl zum äußeren unteren Rahmen muss auf der Straßenseite am Dach
      // vorbeigehen oder schon darüber liegen, wenn er die Dachkante erreicht.
      const bisDach = 3 + 12 - Math.max(...LADEDACH.cx) - LADEDACH.w / 2;
      const vorn = 7 - LADEDACH.z - LADEDACH.d / 2;
      const rand = Math.min(1 - bisDach / 20.2, (LADEDACH.y + LADEDACH.dick - 1.32) / (y - 0.1 - 1.32));
      assert.ok((7 + tiefe + 0.1) * rand < vorn, hof + ' vom Ladedach angeschnitten');
    }
    assert.ok(hoehen.has(y), hof + ' andere Fensterhöhe als vorn bei ' + y);
  }
  if (name === 'shopPizza@levante-gross') {
    // Drei Fenster mit je neun Punkten im Bogen und vier Geschosse, unten ein Fenster weniger.
    assert.equal(ecken.length, 3 * (9 + 4 * 4) - 4, 'Jerewan ohne vollständige Rundbögen');
  }
  if (name === 'shopDoner@nachkrieg-gross') assert.equal(new Set(ecken.map((p) => p.split('/')[0])).size, 4, 'Bochum braucht zwei Fensterachsen');
}

const schiefer = 'shopDriving@schiefer-kai';
const sommer = city.town.geo(schiefer);
const winter = city.town.geo(schiefer, false, true);
assert.ok(sommer !== winter && glas(winter).length >= 24, 'Siegen ohne Jahreswechsel oder ohne Fenster');
assert.deepEqual(glas(sommer), glas(winter), 'Siegen verliert mit dem Wein auch Fenster');
assert.deepEqual(glas(winter), glas(city.town.geo(schiefer, true)), 'Siegen in der Ferne');
console.log(`${haeuser.size} Großstadthäuser mit Fenstern über dem Ladedach, Siegen mit und ohne Wein`);

// Auf der Durchfahrt und am Start sind Laden und Park oft woanders.
// Gerade in Chicago gibt es mehrere gleiche Apotheken und Eisdielen.
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, spotIn, townLen } = await import('../src/map/graph.js');
const { PARK_STOP_AFTER, postAt } = await import('../src/map/parks.js');
const { STREET } = await import('../src/world/kit/layout.js');
let gefunden = 0;
for (const p of places) {
  const soll = LADENHOEFE[p.key] || {};
  if (!LADENHOEFE[p.key] && p.key !== 'Siegen') continue;
  const len = townLen(p.pop), spot = spotIn(len), post = postAt(p.i, len, spot);
  const durch = { kind: 'stadt', place: p.i, node: p.node, s0: 0, s1: len, spotS: spot, postAt: post, postS: post.halt - PARK_STOP_AFTER };
  const start = { kind: 'stadt', place: p.i, start: true, s0: -300, s1: len - 300, spotS: 0 };
  for (const sec of [durch, start]) {
    const plan = townPlan(city, sec);
    const offen = plan.items.filter(it => it.name.endsWith('-hof'));
    function pruefe(name, u) {
      const stelle = offen.findIndex(it => it.name === name + '-hof' && Math.abs(it.x - STREET.curbR - STREET.pave) < 0.1
        && it.ry === -Math.PI / 2 && Math.abs(-it.z + it.fp.hw - u) < 0.1);
      assert.ok(stelle >= 0, p.key + ' ohne offene Seite bei ' + u + ' am ' + name);
      offen.splice(stelle, 1);
      gefunden++;
    }
    const park = sec.start ? soll.start : soll.park;
    if (park) pruefe(park, -plan.charge.park[3] - 3);
    if (!sec.start && soll.platz) {
      const q = plan.squares.find(q => q.kind === 'main');
      const sicht = plan.tiefe.sicht.find(s => s.side === 1 && s.u1 === q.u0);
      pruefe(soll.platz, sicht?.u0 ?? q.u0 - 16);
    }
    assert.equal(offen.length, 0, p.key + ' mit Fenstern in der geschlossenen Ladenzeile');
    if (!sec.start && p.key === 'Siegen') {
      assert.ok(plan.squares.some(q => q.kind === 'extra' && q.side === -1
        && plan.items.some(it => it.name === schiefer && it.x < 0 && Math.abs(-it.z - it.fp.hw - q.u1) < 0.1)), 'Siegen ohne Fahrschule neben dem Platz');
      gefunden++;
    }
  }
}
assert.equal(gefunden, 15, 'Es fehlen offene Ladenwände');
console.log(gefunden + ' Ladenwände gegenüber Platz oder Ladepark geprüft');
