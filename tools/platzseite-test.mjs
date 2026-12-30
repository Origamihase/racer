// Vom linken Rand der Brunneninsel muss der Blick bis ans andere Ufer bzw. zum Schloss frei sein.
// Geprüft am Ortsplan und am gebauten Ort. Sommer und Advent, auch wenn am Platz ein Markt steht.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { cityKit, townPlan, islandOf, Towns } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { aabb, STREET, sightBlockers } = await import('../src/world/kit/layout.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktOf } = await import('../src/data-weihnachtsmarkt.js');

const orte = [
  'Hamburg', 'Rostock', 'Konstanz', 'Kreuzlingen', 'Genf', 'Bergen', 'Stavanger',
  'Göteborg', 'Oslo', 'Helsinki', 'Hirtshals', 'Hellesylt', 'Binz', 'Hannover',
  'Friedrichstadt', 'Friedrichshafen', 'Eckernförde', 'Büsum', 'Amsterdam',
];
// Der neue Strand reicht 370 m nach links. Im noch nicht gewählten Zweig läge er
// quer über der Autobahn, auch wenn dort kein Loch für einen Fluss nötig ist.
{
  const THREE = await import('three');
  const stadt = new Towns(new THREE.Group());
  const p = places.find((q) => q.key === 'Binz');
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, frame: 2, s0: 0, s1: len, spotS: Math.round(len * 0.6) };
  const ausfahrt = {}, autobahn = {};
  const rahmen = new Map([[sec.frame, { a: 65, b: 0 }]]);
  stadt.need(sec, ausfahrt);
  stadt.update(1, rahmen, 1, 0, autobahn);
  const ort = stadt.of(sec).group;
  const seite = ort.getObjectByName('Platzseite Binz');
  assert.ok(ort.visible && seite && !seite.visible, 'Ostsee auf der Autobahn im Nachbarzweig');
  stadt.update(2, rahmen, 2, 0, ausfahrt);
  assert.ok(ort.visible && seite.visible, 'Strand nach Wahl der Ausfahrt unsichtbar');
  stadt.update(3, rahmen, 3, 0, autobahn);
  assert.ok(!seite.visible, 'Strand bleibt nach dem Wechsel auf die Autobahn');
  stadt.reset();
}

const kit = cityKit();
const formen = new Set();
let max = 0;
for (const name of orte) {
  const p = places.find((q) => q.key === name);
  const len = townLen(p.pop);
  const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
  const insel = islandOf(sec);
  const x = insel.kerb(insel.u) - STREET.pave;
  for (const winter of [false, true]) {
    stelleTag(Date.UTC(2026, winter ? 11 : 6, 12, 12));
    const zeit = winter ? 'winter' : '';
    const wo = name + (winter ? ' im Advent' : ' im Juli');
    const plan = townPlan(kit, sec, zeit);
    const v = plan.platzseite;
    assert.ok(v && v.key === name && Math.abs(v.x - x) < 0.001 && v.u === insel.u && v.halb >= 29, wo);
    for (const it of plan.items) {
      const [x0, x1, z0, z1] = aabb(it.fp);
      if (x0 >= x - 0.3 || x1 < x - 80 || z1 <= -v.u - v.halb || z0 >= -v.u + v.halb) continue;
      assert.fail(wo + ' hinter der Uferkante steht ' + it.name);
    }
    // Beim Anfahren blickt man auf die örtlich linke Stirnwand des ersten Hauses
    // hinter dem Wasser. Prüfen, ob im gebauten Glas an dieser Seite Fenster sind.
    const stirn = plan.items.filter((i) => !i.tiefe && Math.abs(i.x - STREET.curbL + STREET.pave) < 0.01 &&
      i.ry === Math.PI / 2 && -i.z > v.u + v.halb && ['village', 'shop', 'town', 'city'].includes(kit.info(i.name).kind))
      .sort((a, b) => b.z - a.z)[0];
    if (name === 'Genf') assert.ok(stirn, wo + ' keine Häuserzeile');
    if (stirn && -stirn.z - stirn.fp.hw < v.u + v.halb + 14) {
      for (const fern of [false, true]) {
        const g = kit.town.geo(stirn.name, fern);
        const pos = g.gloss?.attributes.position;
        let fenster = 0;
        for (let j = 0; j < (pos?.count ?? 0); j++) if (pos.getX(j) < -g.info.w / 2 - 0.005 && pos.getZ(j) < -0.3) fenster++;
        assert.ok(fenster >= 12, wo + ' kahle Stirnseite ' + stirn.name);
      }
    }
    // Rechts am Kai werden die Seiten der hinteren Häuser sichtbar. In Helsinki steht der
    // rosa Wohnblock rechts der Fähre sogar erst in der zweiten Reihe hinter der Uferkante.
    const haus = { Hirtshals: 'hinterStadt2', Stavanger: 'hinterBlock', Helsinki: 'hinterBlock' }[name];
    if (haus) {
      const haeuser = plan.items.filter((q) => q.name.startsWith(haus) && q.x < x &&
        Math.abs(q.z + v.u) - q.fp.hw < v.halb + (name === 'Helsinki' ? 36 : 13));
      assert.ok(haeuser.length && (name !== 'Helsinki' || haeuser.some((i) => i.x < x - 25)), wo + ' Hinterhaus fehlt');
      for (const i of haeuser) {
        const glas = kit.town.geo(i.name, true).gloss?.attributes.position;
        for (const seite of [-1, 1]) {
          let n = 0;
          if (glas) for (let j = 0; j < glas.count; j++) if (seite * glas.getX(j) > i.fp.hw + 0.01) n++;
          assert.ok(n >= 12, wo + ' kahle Wand am Wasser ' + i.name + ' bei ' + i.x.toFixed(1));
        }
      }
    }
    const f = plan.fountains.find((q) => q.goal);
    assert.ok(f?.island && f.u === insel.u && f.x === insel.x && !sightBlockers(plan, f).length, wo);
    assert.equal(!plan.markt.laden, !!marktOf(p, zeit), wo);
    const ort = kit.buildTown(plan, { grad: winter ? -1 : 21 });
    const bild = ort.getObjectByName('Platzseite ' + name);
    assert.ok(bild && bild.position.x === x && bild.position.z === -v.u && bild.rotation.y === Math.PI / 2, wo);
    const see = bild.getObjectByName('Wasser am Platz');
    if (name === 'Hannover') assert.equal(see, undefined);
    else {
      assert.ok(see && see.receiveShadow && !see.castShadow && see.position.y > 0 && see.position.y < STREET.top, wo);
      const { position, normal, aUfer } = see.geometry.attributes;
      assert.equal(aUfer.count, position.count);
      // Gespeicherte Normalen überleben das Verschieben der Reihen. Fürs Backface-Culling
      // zählen dagegen die Eckpunkte der einzelnen Dreiecke in der Zeichenreihenfolge.
      const indices = see.geometry.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i], b = indices[i + 1], c = indices[i + 2];
        const x = position.getX(a), z = position.getZ(a);
        const ny = (position.getZ(b) - z) * (position.getX(c) - x) - (position.getX(b) - x) * (position.getZ(c) - z);
        assert.ok(ny > 0, wo + ' Wasser von oben unsichtbar, Dreieck ' + i / 3);
        // Der Fluss-Shader bildet aus der Querrichtung die Längsrichtung.
        // Bei gespiegelten UVs laufen nachts die Fenster in Bögen zur Mitte.
        const { uv } = see.geometry.attributes;
        const u = uv.getX(a), v = uv.getY(a);
        const flaeche = (uv.getX(b) - u) * (uv.getY(c) - v) - (uv.getY(b) - v) * (uv.getX(c) - u);
        assert.ok(flaeche > 0, wo + ' gespiegelte Wasserachsen, Dreieck ' + i / 3);
      }
      for (let i = 0; i < position.count; i++) {
        assert.ok(normal.getY(i) > 0.99 && Math.abs(see.geometry.attributes.uv.getY(i)) <= aUfer.getX(i) + 1e-4, wo);
        assert.ok(position.getZ(i) + see.position.z < -2 && (position.getZ(i) < -38 || Math.abs(position.getX(i)) < v.halb), wo);
      }
    }
    // In Binz stehen am Strand nur im Sommer Sonnenschirme, höher als alles andere auf dem Sand. Am 30.12.2026 standen sie im Schnee.
    if (name === 'Binz') {
      const hoch = bild.children.filter((m) => m !== see).reduce((n, m) => {
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) if (p.getY(i) > 2.3 && p.getY(i) < 3.3 && p.getZ(i) + m.position.z < -8 && p.getZ(i) + m.position.z > -12.3 && Math.abs(p.getX(i) + m.position.x) < 20) n++;
        return n;
      }, 0);
      assert.ok(winter ? hoch === 0 : hoch > 60, wo + ': ' + hoch + ' Ecken von Sonnenschirmen');
    }
    let dreiecke = 0;
    let frei = 0;
    for (const m of bild.children) {
      const g = m.geometry;
      assert.ok(g.userData.merged, wo + ' bleibt nach der Ausfahrt im Speicher');
      g.addEventListener('dispose', () => { frei++; });
      for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), wo);
      const pos = g.attributes.position;
      dreiecke += (g.index?.count ?? pos.count) / 3;
      for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 2.2) assert.ok(pos.getZ(i) + m.position.z <= 0.001, wo + ' ragt in den Gehweg');
    }
    assert.ok(bild.children.length <= 3 && dreiecke <= 6000, wo + ' zu aufwendig');
    if (!winter) formen.add(bild.children.map((m) => Buffer.from(m.geometry.attributes.position.array.buffer).toString('base64')).join());
    max = Math.max(max, dreiecke);
    kit.release(ort);
    assert.equal(frei, bild.children.length, wo);
  }
  const start = townPlan(kit, { ...sec, start: true, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 });
  assert.equal(start.platzseite, undefined, name + ' ohne Insel');
}
assert.equal(formen.size, orte.length, 'Zwei identische Platzseiten');
console.log('Platz am Wasser und Herrenhausen, ' + orte.length + ' Orte im Sommer und Advent. Höchstens ' + max + ' Dreiecke.');
