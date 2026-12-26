// Zwei Arten bekommen ihre eigenen Herbstkronen. Selber Streckenkeim, selber Standort, andere Kronen.
// Auch wo die Form geteilt wird, bleibt der Eukalyptus im Oktober grün.
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/util.js';
import { kalender, natur } from '../src/world/jahreszeit.js';
import { ART, BESTAENDE, auswahl, pflanze, waldAmTag } from '../src/world/xxl/bestand.js';
import { installDom } from './lib/fakedom.mjs';
import { GEGENDEN } from '../src/world/xxl/gegend.js';

const tag = (monat, d, wahl) => kalender(new Date(2026, monat - 1, d, 12).getTime(), wahl);
const ort = (k, key = 'mitte', h = 100) => waldAmTag(k, key, h);
function reihen(g, wald = 'buchenhalle') {
  const rnd = mulberry32(519);
  const a = [];
  pflanze(BESTAENDE[wald], g, rnd, 0, 400, 22, (...p) => a.push(p));
  return { a, danach: rnd() };
}
const sommer = reihen(ort(tag(7, 15)));
const oktober = reihen(ort(tag(10, 20)));
assert.ok(oktober.a.some(([art]) => art === 'bucheHerbst'), 'Im Oktober fehlt die kupferne Buche');
assert.deepEqual(sommer, reihen(ort(null)));
assert.deepEqual(oktober, reihen(ort(tag(12, 24, 'herbst'))));
assert.deepEqual(sommer, reihen(ort(tag(10, 20, 'sommer'))));
const gruen = ({ a, danach }) => ({ a: a.map(([art, ...p]) => [art.replace(/Herbst$/, ''), ...p]), danach });
assert.deepEqual(gruen(oktober), sommer);
assert.deepEqual(sommer, reihen(ort(tag(10, 20, 'winter'))));
assert.deepEqual(sommer, reihen(ort(tag(12, 24))));
const bunt = ort(tag(10, 20));
const gruenOrt = ort(tag(7, 15));
assert.ok(oktober.a.some(([art]) => art === 'buche'), 'Gleicher Tag, verschiedene Bäume');
assert.ok(reihen(bunt, 'birkenwald').a.some(([art]) => art === 'birkeHerbst'));
assert.deepEqual(reihen(bunt, 'eukalyptus'), reihen(gruenOrt, 'eukalyptus'));
assert.equal(GEGENDEN.mitte.bunt, undefined);
for (const name of Object.keys(ART)) {
  const [art, farbe, form] = auswahl({ [name]: 1 }, () => 0, bunt);
  assert.equal(art, ART[name]);
  const imJuli = auswahl({ [name]: 1 }, () => 0, gruenOrt)[1];
  if (art.t === 'roeschen') assert.notEqual(farbe, imJuli, name);
  else assert.equal(farbe, imJuli, name);
  const wechsel = ['buche', 'jungbuche', 'birke', 'moorbirke', 'zwergbirke'].includes(name);
  assert.equal(form, wechsel ? art.t + 'Herbst' : art.t, name);
}

// Im Gebirge ist die Färbung früher, am Kap im anderen Halbjahr. Zu beliebigen
// Terminen muss das Los der jeweiligen Art gegen ihren eigenen Anteil laufen.
for (const key of Object.keys(GEGENDEN)) for (const h of [100, 1250]) for (const monat of [3, 4, 9, 10, 11]) {
  const k = tag(monat, 15);
  const g = ort(k, key, h);
  for (const name of ['buche', 'birke']) {
    const anteil = natur(k, key, h, name).bunt;
    assert.equal(g.bunt?.[name] ?? 0, anteil, key);
    for (const los of [0.05, 0.21, 0.5, 0.79, 0.93]) {
      const [, , form] = auswahl({ [name]: 1 }, () => los, g);
      assert.equal(form, (los * 13) % 1 < anteil ? name + 'Herbst' : name, name + ' in ' + key);
    }
  }
}
console.log('Laub und Keim stimmen in', Object.keys(GEGENDEN).length, 'Gegenden.');

installDom();
const THREE = await import('three');
const { pflanzGeo, stueckKosten } = await import('../src/world/xxl/pflanzen.js');
const { Scenery } = await import('../src/world/scenery.js');
const { PROP, PropSet, fieldCrops, forestSide } = await import('../src/world/xxl/forest.js');
const ctx = { edge: () => 0, limit: () => 100, blocked: () => false };
// Auf einer Weide im Fjell stehen auch Zwergbirken. Eine Flächengrenze darf die Färbung nicht ändern.
const fjell = [{ key: 'lappland', wiese: 'fjell', nr: 7, side: 1, s0: 0, s1: 180, d0: 5, d1: 55 }];
const weide = (k, a, b) => {
  const plan = [];
  fieldCrops(plan, ctx, fjell, a, b, (s, key) => {
    assert.equal(s, 90);
    return ort(k, key);
  });
  const orte = [];
  for (let i = 0; i < plan.length; i += 9) if (plan[i] === PROP.birkeHerbst) orte.push(plan[i + 3]);
  return orte;
};
const september = tag(9, 24);
const alle = weide(september, 0, 180);
assert.ok(alle.length);
assert.deepEqual(weide(september, 0, 90).concat(weide(september, 90, 180)).sort(), alle.sort());
assert.deepEqual(weide(tag(7, 15), 0, 180), []);

const landschaft = new PropSet(new THREE.Group());
const sc = new Scenery(new THREE.Group());
sc.kinds = () => ['wald', 'wald'];
const cam = new THREE.OrthographicCamera(-500, 500, 500, -500, 0.1, 2000);
cam.position.set(0, 40, 100);
cam.updateMatrixWorld();
cam.userData.rowLod = 'schatten';
let frame = 0;
for (const [art, bestand] of [['buche', 'buchenhalle'], ['birke', 'birkenwald']]) {
  const name = art + 'Herbst', wald = BESTAENDE[bestand];
  const geo = pflanzGeo(name);
  const { formen, fein, schatten } = geo.userData;
  assert.ok(fein && formen.length === 3 && formen.every((f) => f.count > 0) && geo.attributes.cwWind);
  if (art === 'buche') {
    // Gleiche Nahkrone bis zum letzten Dreieck, auch nach der Biegung im Wind.
    const krone = (f) => {
      const ende = f.start + f.count;
      const idx = geo.index.array.slice(ende - 240 * 3, ende);
      const { position: p, cwWind: w } = geo.attributes;
      return Array.from(idx, (i) => [p.getX(i), p.getY(i), p.getZ(i), w.getX(i)]);
    };
    assert.deepEqual(krone(schatten), krone(formen[0]));
  }
  for (const wo of ['land', 'autobahn']) {
    const preis = (t) => stueckKosten({ [t]: 100 }, wo);
    assert.ok(preis(name) <= preis(art), name + ' zu viele Dreiecke auf ' + wo);
  }
  // Mit denselben Netzen durch mehrere Saisons: Es dürfen keine alten Kronen oder Schatten übrig bleiben.
  for (const g of [gruenOrt, bunt, gruenOrt]) {
    const plan = [];
    forestSide(plan, mulberry32(123), ctx, 0, 200, 1, 22, wald, g);
    landschaft.fill([plan], 0);
    const m = landschaft.meshes[PROP[name]];
    assert.equal(!!m?.visible, g === bunt, 'Landstraße ' + name);
    if (m?.visible) {
      assert.ok(m.castShadow && m.customDepthMaterial);
      const aufrufe = [];
      const renderer = { info: { render: { frame: ++frame } }, renderBufferDirect: (_c, _s, _g, _m, o, gruppe) => aufrufe.push([o.count, gruppe]) };
      m.onBeforeShadow(renderer, m, null, cam);
      m.onAfterShadow(renderer, m, null, cam, geo, m.customDepthMaterial);
      assert.deepEqual(aufrufe, [[m.count, schatten ?? formen[0]]], 'Ein Schattenaufruf für alle Bäume derselben Art');
    }
    sc.bestand = () => ({ wald, gegend: g, key: 'mitte' });
    sc.buildSlot(5, 5);
    const netz = sc.inst[name];
    let n = 0;
    if (netz) for (let i = 5 * netz.cap; i < 6 * netz.cap; i++) if (netz.mat[i * 16] || netz.mat[i * 16 + 2]) n++;
    assert.equal(n > 0, g === bunt, 'Autobahn ' + name);
    if (netz) assert.ok(n < netz.cap);
  }
}
console.log('Herbstkronen, Sommerwechsel und Schatten auf Landstraße und Autobahn stimmen.');
