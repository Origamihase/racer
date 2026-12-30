// #644. Bäume hinter den Treppen von Bethesda Terrace und Vigelandpark.
// Erst den vollständigen Lageplan, dann die Ortsstücke in beiden Stufen prüfen.
import assert from 'node:assert/strict';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W, weichheit, RINDE } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen } = await import('../src/map/graph.js');
const { townPlan, Towns } = await import('../src/world/xxl/towns.js');
const { stelleTag } = await import('../src/game/festzeit.js');
const { marktzeit } = await import('../src/data-weihnachtsmarkt.js');
const { kalender } = await import('../src/world/jahreszeit.js');
const { loadLandscape } = await import('../src/map/landscape.js');
await loadLandscape();
const kit = createCityKit(W);

// Abstand des Stamms zum gedrehten Grundriss.
function abstand(baum, fp) {
  const x = baum.x - fp.cx, z = baum.z - fp.cz;
  const c = Math.cos(fp.ang), s = Math.sin(fp.ang);
  return Math.hypot(Math.max(0, Math.abs(x * c - z * s) - fp.hw), Math.max(0, Math.abs(x * s + z * c) - fp.hd));
}

for (const [name, zahl] of [['Oslo', 19], ['New York City', 12]]) {
  const p = places.find(q => q.key === name);
  const len = townLen(p.pop);
  for (const monat of [7, 1]) {
    const datum = +new Date(2026, monat - 1, 4, 12);
    const jahr = kalender(datum, 'datum');
    stelleTag(datum, 'datum');
    for (const start of [false, true]) {
      const sec = { kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) };
      if (start) Object.assign(sec, { start, s0: -300, s1: -300 + Math.max(len, 500), spotS: 0 });
      const plan = townPlan(kit, sec, marktzeit(datum, 'datum'), jahr);
      const platz = plan.items.find(it => it.name === 'platz-' + name);
      const gruppe = plan.items.filter(it => it.baumMass);
      assert.equal(gruppe.length, zahl, name);
      const nachbarn = plan.items.filter(it => it.fp.h > 1.7 && kit.info(it.name).kind !== 'tree');
      for (const b of gruppe) {
        assert.ok(b.x > platz.x, name + ' vor der Treppe');
        for (const h of nachbarn) assert.ok(abstand(b, h.fp) > b.fp.hw, name + ' Krone an ' + h.name);
      }
      if (start) continue;

      // Nur die neuen Bäume zeichnen. Ohne die Größe in city.js waren die
      // Platanen im Plan 18 m hoch, im Spiel alle gleich klein.
      const laub = Towns.prototype.laubAmOrt.call({ kalender: jahr }, p);
      const ort = kit.buildTown({ ...plan, items: gruppe, walkers: [] }, { laub, fans: false });
      for (const stufe of [0, 1]) {
        let hoch = 0, gruen = 0, holz = 0;
        for (const teil of ort.children.filter(o => o.name.startsWith('Ortsstück '))) {
          teil.levels[stufe].object.traverse(o => {
            if (!o.geometry) return;
            const { position, cwForm } = o.geometry.attributes;
            for (let i = 0; i < position.count; i++) {
              const y = position.getY(i);
              if (y < 3) continue;
              hoch = Math.max(hoch, y);
              const art = weichheit(cwForm.getX(i));
              if (art === RINDE) holz++;
              if (art === 1) gruen++;
            }
          });
        }
        const wo = name + ' Monat ' + monat + ' Stufe ' + stufe;
        const max = Math.max(...gruppe.map(b => b.fp.h));
        assert.ok(Math.abs(hoch - max) < 1, wo + ' Höhe ' + hoch);
        assert.ok(monat === 7 ? gruen > 0 : holz > 0 && !gruen, wo + ' Laub ' + gruen + ' Holz ' + holz);
      }
      kit.release(ort);
    }
  }
}
console.log('Oslo und New York, Start und Ziel, Sommer und Winter, nah und fern');
