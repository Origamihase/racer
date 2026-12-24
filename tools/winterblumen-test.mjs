// Echte Bausteine im selben Spiel nacheinander warm und kalt. Die Farben vorher abgreifen,
// bevor die Beleuchtung sie je Ecke ändert.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { Bau } = await import('../src/world/kit/citycore.js');
const { blossom, flowerBed, tub } = await import('../src/world/kit/parts.js');

function pflanzen(bau, winter, lod) {
  const b = new Bau({ lod });
  b.winter = winter;
  const blumen = [];
  const beeren = [];
  const { bluete, ball } = b.F;
  b.F.bluete = function (p, n, r, col, ...rest) {
    blumen.push(col);
    return bluete.call(this, p, n, r, col, ...rest);
  };
  b.F.ball = function (x, y, z, r, col, opt) {
    beeren.push(col);
    return ball.call(this, x, y, z, r, col, opt);
  };
  bau(b);
  assert.equal(!!b.bepflanzt, blumen.length + beeren.length > 0);
  return { blumen, beeren };
}

const beet = (b) => flowerBed(b, 0, 0, 0, 1.4);
for (const lod of [0, 1]) {
  for (const bau of [(b) => tub(b, 0, 0, 0), beet, (b) => blossom(b, 0, 0, 0, 0.1, 0xf4a6c0)]) {
    const normal = pflanzen(bau, false, lod);
    const kalt = pflanzen(bau, true, lod);
    // Das ferne Beet hat in beiden Fassungen nur eine grüne Fläche.
    if (bau === beet && lod) {
      assert.deepEqual(normal, { blumen: [], beeren: [] });
      assert.deepEqual(kalt, normal);
      continue;
    }
    assert.ok(normal.blumen.length && !normal.beeren.length);
    assert.ok(kalt.blumen.length && kalt.blumen.every((col) => col === 0xfffcf1));
    if (!lod && normal.blumen.length > 1) assert.ok(kalt.beeren.length && kalt.beeren.every((col) => col === 0xc32232));
    assert.deepEqual(pflanzen(bau, false, lod), normal);
  }
}

// In derselben Fahrt teilen sich kalte und warme Orte einen Baukasten. Die Winterfassung
// entsteht einmal, nur bei Bepflanzung, und verbraucht keinen Wurf der Spiel-Zufallsfolge.
const { createCityKit } = await import('../src/world/kit/city.js');
const { W } = await import('../src/curve.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { places } = await import('../src/map/graph.js');
const kit = createCityKit(W);
for (const name of ['flowerTub', 'stallFlowers', 'treeObst', 'treeObstWiese', 'treeLinde', 'bench']) {
  for (const fern of [false, true]) {
    const k = kit.kitOf(name);
    const normal = k.geo(name, fern);
    const anders = name === 'flowerTub' || (!fern && (name === 'stallFlowers' || name.startsWith('treeObst')));
    const wurf = Math.random;
    let n = 0;
    Math.random = () => (n++, wurf());
    let kalt;
    try {
      kalt = k.geo(name, fern, true);
    } finally {
      Math.random = wurf;
    }
    assert.equal(n, 0, name);
    assert.equal(kalt !== normal, anders, name + (fern ? ' fern' : ' nah'));
    assert.equal(k.geo(name, fern, true), kalt);
    assert.equal(k.geo(name, fern), normal);
    if (anders) assert.ok(kalt.info.tris < normal.info.tris, name);
  }
}

// Nähe und Ferne im gebauten Ort. Auch im Dezember bleibt die Sommerfassung am warmen Ort.
const tubKit = kit.kitOf('flowerTub');
const geo = tubKit.geo;
const beobachtet = new Set();
const plan = kit.planTown(places.find((p) => p.key === 'Schwangau'));
tubKit.geo = function (name, fern = false, winter) {
  if (name === 'flowerTub' && winter !== undefined) beobachtet.add([fern, winter].join('/'));
  return geo.call(this, name, fern, winter);
};
for (const [monat, grad, kalt] of [[11, -2, true], [11, 12, false], [6, 2, false], [0, 5, true]]) {
  stelleTag(+new Date(2027, monat, 10, 12));
  beobachtet.clear();
  kit.release(kit.buildTown(plan, { grad }));
  assert.deepEqual([...beobachtet].sort(), ['false/' + kalt, 'true/' + kalt]);
}
tubKit.geo = geo;
stelleTag(null);

// Der Garten auf der Verkehrsinsel wird getrennt vom Ort gebaut. Vorab und beim
// Aufstellen müssen dieselben Beete entstehen, auch wenn derselbe Ort wiederkommt.
const { Towns } = await import('../src/world/xxl/towns.js');
const { squareOf, brunnenRadius } = await import('../src/world/xxl/plan.js');
const ort = new Towns(null);
const F = ort.kit.fountains;
const alt = F.geo;
let gaerten = [];
F.geo = function (name, fern, winter) {
  const g = alt.call(this, name, fern, winter);
  if (name.startsWith('Garten:') && winter !== undefined) gaerten.push([g, winter]);
  return g;
};
for (const [monat, temperatur, kalt] of [[11, -2, true], [11, 12, false], [6, -2, false], [0, 5, true]]) {
  stelleTag(+new Date(2027, monat, 10, 12));
  ort.aussen = temperatur;
  const place = places.find((p) => p.key === 'Aldenhoven').i;
  const sec = { kind: 'stadt', place, s0: 1000, s1: 1500, spotS: 1300 };
  const it = { sec };
  gaerten = [];
  for (const _ of ort.brunnenVorab(it)) { /* alle Raten */ }
  const r = brunnenRadius(squareOf(sec));
  const obj = ort.fountain({ r, place });
  assert.deepEqual(gaerten.map((a) => a[1]), [kalt, kalt]);
  assert.equal(gaerten[0][0], gaerten[1][0]);
  assert.equal(!!gaerten[0][0].bepflanzt, !kalt);
  obj.userData.dispose();
  if (it.brunnen) F.unref(it.brunnen);
}
F.geo = alt;
stelleTag(null);
