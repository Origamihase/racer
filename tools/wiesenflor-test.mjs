// Jahreslauf am Straßenrand. Die Blumen haben eine feste Stelle in ihrer Gegend,
// und wer zu früh oder zu spät kommt, sieht dort Gras.
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/util.js';
import { kalender } from '../src/world/jahreszeit.js';
import { installDom } from './lib/fakedom.mjs';
installDom();
const { FLOR, ARTEN, wiesenflor } = await import('../src/world/xxl/wiesenflor.js');
const { grasRand } = await import('../src/world/gras.js');
const { Saum, BEET } = await import('../src/world/xxl/saum.js');

const tag = (m) => kalender(new Date(2026, m - 1, m === 12 ? 24 : 15, 12).getTime());
const offen = (key, m) => FLOR[key].split(' ').filter((name, i) => name && !wiesenflor(key, tag(m)).arten[i].ruht);
assert.deepEqual(offen('boerde', 12), [], 'Blumen in der Börde am 24.12.');
assert.deepEqual(offen('boerde', 7), FLOR.boerde.split(' '));
assert.deepEqual(offen('altesland', 6).includes('lichtnelke'), true);
assert.deepEqual(offen('altesland', 8).includes('lichtnelke'), false);
assert.deepEqual(offen('kap', 7), [], 'Kapringelblumen im Südwinter');
assert.deepEqual(offen('kap', 9), ['kapringelblume']);
assert(offen('kanaren', 6).includes('taginaste'));
assert(!offen('kanaren', 1).includes('taginaste'));
assert(offen('karibik', 1).includes('wandelroeschen'));

function rand(key, k) {
  const rnd = mulberry32(512);
  const bild = [];
  for (const side of [-1, 1]) grasRand(rnd, 0, 330, side, () => side * 4, () => side * 7, wiesenflor(key, k),
    (form, x, s, b, h, rot, farbe) => bild.push([x, s, rot, form, b, h, farbe]));
  return { bild, danach: rnd() };
}
const alle = new Set();
for (const key of Object.keys(FLOR)) {
  const alt = rand(key, null);
  for (let m = 1; m <= 12; m++) {
    for (const name of offen(key, m)) alle.add(name);
    const jetzt = rand(key, tag(m));
    assert.equal(jetzt.danach, alt.danach, key + ' verschiebt den Zufall im Monat ' + m);
    assert.equal(jetzt.bild.length, alt.bild.length);
    for (const [i, p] of jetzt.bild.entries()) {
      const q = alt.bild[i];
      if (p[3] || !q[3]) assert.deepEqual(p, q);
      else assert.deepEqual(p.slice(0, 3), q.slice(0, 3));
    }
  }
}
assert.deepEqual(alle, new Set(Object.keys(ARTEN)), 'Für eine Art fehlt die Blütezeit');

// Tatsächliche Beete auf Landstraße und Autobahn.
const sec = { s0: 0, s1: BEET * 12 };
const stueck = { a: 0, b: sec.s1, sec, props: [], rand: {
  asphalt: (_, seite) => seite * 4, edge: (_, seite) => seite * 8, limit: (_, seite) => seite * 20,
  blocked: () => false, gepflegt: () => false,
} };
const world = { towns: {}, view: { ...sec, secs: [sec] }, scenery: { grasFrei: () => () => true, pflanzen: () => {} } };
const saum = new Saum(world);
for (const art of [(r) => saum.stueck(stueck, r), (r) => saum.autobahn(r)]) {
  const beete = (m) => {
    world.towns.kalender = tag(m);
    return Array.from({ length: 12 }, (_, r) => art(r).lagen.map((a) => a.length / 16));
  };
  const winter = beete(12), sommer = beete(7);
  const summe = (a) => a.reduce((x, y) => x + y, 0);
  assert(sommer.some((n) => summe(n) > n[0]));
  for (const [i, n] of winter.entries()) assert.equal(n[0], summe(sommer[i]), 'Stellen am Rand verschoben');
  assert.deepEqual(beete(12), winter);
}

// Die Büsche daneben blühen nur, solange die Bäume Laub tragen und kein Herbst ist. Gezählt wird, was gezeichnet würde:
// Ecken der Nahform, deren Farbe kein Grün ist.
const { nodes } = await import('../src/map/graph.js');
const { dreiecke, pflanzGeo } = await import('../src/world/xxl/pflanzen.js');
const buschBei = (name, k) => {
  const node = name ? nodes.findIndex((n) => n.name === name) : -1;
  assert(!name || node >= 0, name + ' fehlt auf der Karte');
  Object.assign(world, { view: null, pieces: new Map(), frames: { byId: new Map() }, trip: { cur: { sections: [{ s0: 0, s1: 1000, len: 1000, node }] } } });
  world.towns.kalender = k;
  world.abgleiche = (world.abgleiche ?? 0) + 1;
  saum.update(500, 0);
  const g = pflanzGeo('bush'), [{ start, count }] = g.userData.formen, C = g.attributes.color;
  let bunt = 0;
  for (let i = start; i < start + count; i++) if (C.getX(g.index.getX(i)) >= C.getY(g.index.getX(i))) bunt++;
  return { bunt, gruen: count - bunt };
};
const voll = dreiecke('bush');
const sommerbusch = buschBei(null, null);
assert(sommerbusch.bunt > 0, 'Im Sommer hat der Busch keine Blüten');
for (const [name, monate] of [[null, [5, 6, 7, 8, 9]], ['Kapstadt', [10, 11, 12, 1, 2, 3]], ['Miami', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]]) {
  for (let m = 1; m <= 12; m++) {
    const { bunt, gruen } = buschBei(name, tag(m));
    assert.equal(bunt, monate.includes(m) ? sommerbusch.bunt : 0, `Blüten am Busch, ${name ?? 'Mitte'}, Monat ${m}`);
    assert.equal(gruen, sommerbusch.gruen, 'Das Laub des Busches bleibt ganz');
    assert.deepEqual(dreiecke('bush'), voll, 'Die Dichte des Waldes hängt am Kalender');
  }
}
console.log('Straßenrand in ' + Object.keys(FLOR).length + ' Gegenden und zwölf Monaten geprüft.');
