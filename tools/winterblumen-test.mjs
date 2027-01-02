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
const { winterbeet } = await import('../src/world/kit/winterblumen.js');
const { W } = await import('../src/curve.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { places, project } = await import('../src/map/graph.js');
// Maßgeblich sind der Tag der Welt und der Ort. Bei Kälte im Herbst und im
// Frühjahr bleiben die Sommerblumen zu Hause, auch bei manueller Wahl.
const tag = +new Date(2027, 6, 10, 12);
const kapstadt = places.find((p) => p.name === 'Kapstadt');
for (const wahl of ['herbst', 'winter', 'fruehling']) {
  stelleTag(tag, wahl);
  assert.ok(winterbeet(5, 51), wahl);
  assert.equal(winterbeet(6, 51), wahl === 'winter', wahl); // (im Winter selbst blüht so weit nördlich keine Geranie, auch bei 8 °C)
  assert.ok(!winterbeet(6, 40), wahl);
  assert.equal(winterbeet(5, kapstadt.lat), wahl !== 'winter');
}
stelleTag(tag, 'sommer');
assert.ok(!winterbeet(5, 51));
assert.ok(winterbeet(5, kapstadt.lat));
stelleTag(null);
assert.ok(!winterbeet(-2, 51));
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

// Nähe und Ferne im gebauten Ort. Im Dezember bleibt die Sommerfassung nur im warmen Süden (Valletta), in Schwangau auch bei
// 12 °C nicht.
const tubKit = kit.kitOf('flowerTub');
const geo = tubKit.geo;
const beobachtet = new Set();
const planVon = (name) => kit.planTown(places.find((p) => p.name === name));
const [plan, sueden] = ['Schwangau', 'Valletta'].map(planVon);
tubKit.geo = function (name, fern = false, winter) {
  if (name === 'flowerTub' && winter !== undefined) beobachtet.add([fern, winter].join('/'));
  return geo.call(this, name, fern, winter);
};
for (const [monat, grad, kalt, wo = plan] of [[11, -2, true], [11, 12, true], [11, 12, false, sueden], [6, 2, false], [0, 5, true], [2, -2, true], [3, 5, true], [3, 6, false], [8, 6, false], [10, 0, true]]) {
  stelleTag(+new Date(2027, monat, 10, 12));
  beobachtet.clear();
  kit.release(kit.buildTown(wo, { grad }));
  assert.deepEqual([...beobachtet].sort(), ['false/' + kalt, 'true/' + kalt], `${wo.place.name}, Monat ${monat + 1}, ${grad} °C`);
}
tubKit.geo = geo;
stelleTag(null);

// Die Beete am Rand des Platzes haben ihre Winterform auch von weitem. Bis zum 2.1.2027 (Code-Audit 11) war der Weinberg aus der
// Ferne grün und wurde erst 260 m vor dem Platz kahl.
for (const art of ['beet', 'staude', 'heide', 'lavendel', 'reben']) for (const fern of [false, true]) {
  const name = 'rand:' + art;
  const k = kit.kitOf(name);
  assert.ok(k.geo(name, fern, true) !== k.geo(name, fern), name + (fern ? ' fern' : ' nah') + ': keine Winterform');
}
// Und die Wahrzeichen: Der Ort stellte sie das ganze Jahr in der Sommerform auf, in Rattenberg hingen im Januar Geranien an den
// Fenstern, in Jettingen blühten die Rosen. Vier andere hatten gar keine Winterform.
const { lin } = await import('../src/world/kit/citycore.js');
const { BLUMEN, LACK } = await import('../src/world/kit/palette.js');
const richtung = (v) => v.map((x) => x / Math.hypot(...v));
const blumen = [LACK.geranie, BLUMEN.rosa, BLUMEN.magenta, BLUMEN.lila].map((c) => richtung(lin(c)));
const blueten = (g) => {
  const { count, array, itemSize } = g.attributes.color;
  let n = 0;
  for (let i = 0; i < count; i++) {
    const [r, q, b] = richtung([...array.slice(i * itemSize, i * itemSize + 3)]);
    if (blumen.some((t) => Math.abs(r - t[0]) + Math.abs(q - t[1]) + Math.abs(b - t[2]) < 0.03)) n++;
  }
  return n;
};
const mitBlumen = ['platz-Bischofsheim in der Rhön', 'platz-Gmund am Tegernsee', 'platz-Jettingen', 'platz-Mogendorf', 'platz-Rattenberg'];
for (const name of mitBlumen) for (const fern of [false, true]) {
  const [warm, kalt] = [false, true].map((w) => blueten(kit.landmarks.geo(name, fern, w).fixed));
  assert.ok(fern && name === 'platz-Mogendorf' ? warm === 0 : warm > 100, name + ': im Sommer nur ' + warm + ' Blüten');
  assert.equal(kalt, 0, name + (fern ? ' fern' : ' nah') + ': Blumen im Januar');
}
for (const [monat, grad, blueht] of [[0, -2, false], [6, 21, true]]) {
  stelleTag(+new Date(2027, monat, 10, 12));
  const gebaut = kit.buildTown(planVon('Rattenberg'), { grad });
  const wz = gebaut.getObjectByName('Wahrzeichen platz-Rattenberg');
  const n = [];
  wz.traverse((o) => { if (o.isMesh && o.geometry.attributes.cwForm) n.push(blueten(o.geometry)); });
  assert.ok(n.length >= 2 && n.some((m) => m > 0) === blueht, `Rattenberg, Monat ${monat + 1}: ${n.join(', ')} Blüten am Wahrzeichen`);
  kit.release(gebaut);
}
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
for (const [monat, temperatur, kalt] of [[11, -2, true], [11, 12, true], [6, -2, false], [0, 5, true], [2, -2, true], [3, 5, true], [8, 6, false], [10, 0, true]]) {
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

// Dieselbe Brücke wird an anderer Stelle neu aufgestellt. Das Banner, die vier
// Blumenkästen und der Rest der Brücke bleiben, nur der Bewuchs geht im Kalten.
const { Scenery } = await import('../src/world/scenery.js');
const { Scene } = await import('three');
const { kalender, luft } = await import('../src/world/jahreszeit.js');
const sc = new Scenery(new Scene());
const bruecke = sc.makeBridge();
const platte = bruecke.children[0].geometry;
const anzahl = bruecke.children.length;
const ende = () => Math.min(platte.index.count, platte.drawRange.count);
const sommer = ende();
const winter = kalender(tag, 'winter');
const frankfurt = { lat: 50.11, lon: 8.68, h: 112 };
const kap = { lat: kapstadt.lat, lon: kapstadt.lon, h: 25 };
// Im Gebirge kann auch ein Sommertag frisch sein. Dieselben Kästen im Ort
// und an der Überführung behalten dann die Sommerpflanzung.
const { heightAt, loadLandscape } = await import('../src/map/landscape.js');
await loadLandscape();
const { lat, lon } = places.find((p) => p.name === 'Davos');
const { x: ost, y: nord } = project(lat, lon);
const davos = { lat, lon, h: heightAt(ost, nord) };
const juni = kalender(+new Date(2026, 5, 1, 12), 'datum', 2);
const frisch = Math.round(luft(juni, lat, lon, davos.h));
assert.ok(frisch > 0 && frisch <= 5, 'kühler Sommertag in Davos');
stelleTag(juni.datum);
assert.equal(winterbeet(frisch, lat), false);
stelleTag(null);
sc.bestand = (s) => ({ ort: s === 350 ? davos : s < 200 ? frankfurt : kap });
for (const [k, s, gruen] of [[winter, 150, false], [juni, 350, true], [winter, 250, true], [winter, 150, false], [null, 150, true], [kalender(tag, 'sommer'), 150, true]]) {
  sc.kalender = k;
  sc.labelBridge(bruecke, () => 0.1, s);
  assert.equal(ende() === sommer, gruen, 'Geranien am Brückengeländer bei ' + s);
  assert.equal(bruecke.children.length, anzahl);
  assert.equal(bruecke.children[0].geometry, platte);
  assert.equal(ende() % 3, 0);
  const x = platte.attributes.position;
  const kaesten = [18, 25.5, -37, -44.5];
  const rand = new Set();
  for (let j = 0; j < sommer; j++) {
    const i = platte.index.getX(j);
    const topf = kaesten.find((q) => Math.abs(x.getX(i) - q) < 0.8);
    const amKasten = topf !== undefined && Math.abs(x.getZ(i) - 5.57) < 0.4;
    if (j >= ende()) assert.ok(amKasten && x.getY(i) > 7.3, 'mehr als nur den Bewuchs weggenommen');
    else if (amKasten && Math.abs(x.getY(i) - 7.56) < 0.001) rand.add(topf);
  }
  assert.equal(rand.size, 4);
}

// Vom Fahrbahnrand der Brücke nach außen durch den unteren Holm und den
// Kasten. Seine Rückwand muss bis an die Außenseite des Holms reichen.
const { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } = await import('three');
const schnitt = new Mesh(platte, new MeshBasicMaterial({ side: DoubleSide }));
for (const x of [18, 25.5, -37, -44.5]) {
  const strahl = new Raycaster(new Vector3(x, 7.45, 5.3), new Vector3(0, 0, 1), 0, 0.6);
  const treff = strahl.intersectObject(schnitt, false);
  const holm = treff.find((t) => t.face.normal.z > 0 && t.point.z < 5.45);
  const wand = treff.find((t) => t.face.normal.z < 0 && t.point.z >= 5.4);
  assert.ok(holm && wand, 'Holm und Kasten bei ' + x);
  assert.ok(wand.point.z <= holm.point.z, 'Kasten bei ' + x + ' schwebt um ' + (wand.point.z - holm.point.z) + ' m');
}
schnitt.material.dispose();
