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
const gruen = ({ a, danach }) => ({ a: a.map(([art, ...p]) => [art.replace(/(Herbst|Winter)$/, ''), ...p]), danach });
assert.deepEqual(gruen(oktober), sommer);
const winter = ort(tag(12, 24));
assert.deepEqual(reihen(winter), reihen(ort(tag(10, 20, 'winter'))));
assert.deepEqual(gruen(reihen(winter)), sommer);
assert.ok(reihen(winter).a.some(([art]) => art === 'bucheWinter'), 'Im Dezember fehlt die kahle Buche');
const laubholz = 'laub eiche jungeiche esche ahorn linde buche jungbuche platane erle birke moorbirke zwergbirke espe plantagenpappel weide kopfweide obst eberesche pappel laerche'.split(' ');
for (const name of Object.keys(ART)) {
  const [art, , form] = auswahl({ [name]: 1 }, () => 0.5, winter);
  assert.equal(form, art.t + (laubholz.includes(name) ? 'Winter' : ''), name);
}
const bunt = ort(tag(10, 20));
const gruenOrt = ort(tag(7, 15));
assert.ok(oktober.a.some(([art]) => art === 'buche'), 'Gleicher Tag, verschiedene Bäume');
assert.ok(reihen(bunt, 'birkenwald').a.some(([art]) => art === 'birkeHerbst'));
assert.deepEqual(reihen(bunt, 'eukalyptus'), reihen(gruenOrt, 'eukalyptus'));
assert.equal(GEGENDEN.mitte.laub, undefined);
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
  for (const name of laubholz) {
    const tagbaum = natur(k, key, h, name);
    for (const los of [0.05, 0.21, 0.5, 0.79, 0.93]) {
      const [, , form] = auswahl({ [name]: 1 }, () => los, g);
      const wert = (los * 13) % 1;
      const herbst = /^(jungbuche|buche|birke|moorbirke|zwergbirke)$/.test(name) && wert < tagbaum.bunt;
      assert.equal(form, ART[name].t + (wert >= tagbaum.laub ? 'Winter' : herbst ? 'Herbst' : ''), name + ' in ' + key);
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
const weide = (k, a, b, baum = PROP.birkeHerbst) => {
  const plan = [];
  fieldCrops(plan, ctx, fjell, a, b, (s, key) => {
    assert.equal(s, 90);
    return ort(k, key);
  });
  const orte = [];
  for (let i = 0; i < plan.length; i += 9) if (plan[i] === baum) orte.push(plan[i + 3]);
  return orte;
};
const september = tag(9, 24);
const alle = weide(september, 0, 180);
assert.ok(alle.length);
assert.deepEqual(weide(september, 0, 90).concat(weide(september, 90, 180)).sort(), alle.sort());
assert.deepEqual(weide(tag(7, 15), 0, 180), []);

assert.ok(weide(tag(12, 24), 0, 180, PROP.birkeWinter).length >= alle.length);

// Obstplantagen sind Felder mit festen Reihen. Die grüne Fläche hinter den Bäumen
// und die Kronen vorne verlieren zusammen ihr Laub. Oliven und Orangen bleiben grün.
const { crop, bestandVon } = await import('../src/world/xxl/flur.js');
const { FUSS } = await import('../src/world/xxl/saum.js');
const garten = (monat, frucht, key, hinten = false) => {
  const feld = { s0: 0, s1: 108, d0: 7, d1: 68, crop: crop(frucht), key, side: 1, hinten };
  const kalender = tag(monat, 15);
  const a = [];
  fieldCrops(a, { ...ctx, kalender }, [feld], 0, 108, () => ort(kalender, key));
  return { a, h: bestandVon(feld, kalender).h };
};
const januar = garten(1, 'obst', 'altesland'), juli = garten(7, 'obst', 'altesland');
assert.ok(juli.h > 0 && juli.a.length);
assert.equal(januar.h, 0, 'Grüne Wand hinter kahlen Obstbäumen');
assert.equal(garten(1, 'obst', 'altesland', true).a.length, 0);
for (let i = 0; i < januar.a.length; i += 9) assert.equal(januar.a[i], PROP.obstWinter);
// Nur für den Vergleich umbenennen. Bei der nächsten Wiederholung muss der Januar noch kahl sein.
assert.deepEqual(januar.a.map((v, i) => (i % 9 === 0 ? PROP.obst : v)), juli.a);
for (const [frucht, key] of [['olive', 'toskana'], ['zitrus', 'sueditalien']]) {
  assert.deepEqual(garten(1, frucht, key), garten(7, frucht, key));
}
// Auf der höher gelegenen Streuobstwiese fällt das Laub früher als im Tal.
for (const hoehe of [20, 750, 1200]) {
  const feld = { crop: crop('obst'), key: 'oberland', hoehe };
  const datum = tag(11, 5);
  const baum = natur(datum, feld.key, hoehe, 'obst');
  const C = bestandVon(feld, datum);
  assert.equal(C.laub, baum.laub, 'Laub der Obstreihen in ' + hoehe + ' m Höhe');
  assert.equal(C.h, bestandVon(feld, null).h * baum.laub);
}
for (const name of new Set(laubholz.map((n) => ART[n].t))) {
  assert.ok(Number.isInteger(PROP[name + 'Winter']));
  assert.equal(FUSS[name + 'Winter'], FUSS[name], 'Grasrand am Stamm von ' + name);
  const geo = pflanzGeo(name + 'Winter');
  assert.ok(geo.userData.fein && geo.userData.formen.every((f) => f.count && f.count % 3 === 0));
  const { formen, schatten } = geo.userData;
  if (name === 'decid' || name === 'obst') {
    // Stamm und Leitäste sind geschlossene Kegel mit je drei Dreiecken an derselben Spitze.
    // Die dünnen, beidseitigen Reiser dazwischen dürfen keine Schattenstriche werfen.
    const { position: p } = geo.attributes;
    const spitzen = (form) => {
      const anzahl = new Map();
      for (let i = form.start + 2; i < form.start + form.count; i += 3) {
        const j = geo.index.getX(i);
        anzahl.set(j, (anzahl.get(j) ?? 0) + 1);
      }
      return [...anzahl].filter(([, n]) => n === 3).map(([j]) => [p.getX(j), p.getY(j), p.getZ(j)]);
    };
    assert.equal(schatten.count / 3, name === 'decid' ? 36 : 27, name);
    assert.deepEqual(spitzen(schatten), spitzen(formen[1]), name + ' wirft Schatten aller Hauptäste');
  } else assert.equal(schatten, formen[1], name);
  for (const wo of ['land', 'autobahn']) {
    const preis = (t) => stueckKosten({ [t]: 100 }, wo);
    assert.ok(preis(name + 'Winter') <= preis(name), name + ' im Winter zu viele Dreiecke auf ' + wo);
  }
}

// Ast und Reis enden in einer Spitze. Im Dreiecksnetz stehen nur diese Ecken immer an dritter Stelle.
function astspitzen(g) {
  const idx = g.index.array, p = g.attributes.position;
  const spitzen = new Set(idx);
  for (let i = 0; i < idx.length; i += 3) {
    spitzen.delete(idx[i]);
    spitzen.delete(idx[i + 1]);
  }
  return [...spitzen].map(i => [p.getX(i), p.getY(i), p.getZ(i)]);
}
const { WINTER } = await import('../src/world/xxl/herbstlaub.js');
for (const [art, fuss, hoehe] of [['decidWinter', 2.4, 8], ['obstWinter', 1.26, 4.15]]) {
  let nah;
  for (let stufe = 0; stufe <= 3; stufe++) {
    const g = WINTER[art](stufe);
    const spitzen = astspitzen(g), ort = art + ' Stufe ' + stufe;
    const unten = spitzen.filter(([, y]) => y < (fuss + hoehe) / 2);
    assert.ok(unten.length && unten.length * 5 >= spitzen.length, ort + ': nur ' + unten.length + ' von ' + spitzen.length + ' Spitzen in der unteren Hälfte');
    const weit = (oben) => Math.max(0, ...spitzen.map(([x, y, z]) => (y >= fuss + (hoehe - fuss) * 2 / 3) === oben ? Math.hypot(x, z) : 0));
    assert.ok(weit(false) > weit(true), ort + ': oben am breitesten');
    if (nah) assert.ok(spitzen.every(p => nah.has(p.join())), ort + ': Astspitzen springen beim Wechsel der Entfernung');
    nah = new Set(spitzen.map(p => p.join()));
    g.dispose();
  }
}

const landschaft = new PropSet(new THREE.Group());
const sc = new Scenery(new THREE.Group());
sc.kinds = () => ['wald', 'wald'];
const cam = new THREE.OrthographicCamera(-500, 500, 500, -500, 0.1, 2000);
cam.position.set(0, 40, 100);
cam.updateMatrixWorld();
cam.userData.rowLod = 'schatten';
let frame = 0;
for (const [saison, aktiv] of [['Herbst', bunt], ['Winter', winter]]) for (const [art, bestand] of [['buche', 'buchenhalle'], ['birke', 'birkenwald']]) {
  const name = art + saison, wald = BESTAENDE[bestand];
  const geo = pflanzGeo(name);
  const { formen, fein, schatten } = geo.userData;
  assert.ok(fein && formen.length === 3 && formen.every((f) => f.count > 0) && geo.attributes.cwWind);
  if (name === 'bucheHerbst') {
    // Gleiche Nahkrone bis zum letzten Dreieck, auch nach der Biegung im Wind.
    const krone = (f) => {
      const ende = f.start + f.count;
      const idx = geo.index.array.slice(ende - 240 * 3, ende);
      const { position: p, cwWind: w } = geo.attributes;
      return Array.from(idx, (i) => [p.getX(i), p.getY(i), p.getZ(i), w.getX(i)]);
    };
    assert.deepEqual(krone(schatten), krone(formen[0]));
  }
  if (saison === 'Herbst') for (const wo of ['land', 'autobahn']) {
    const preis = (t) => stueckKosten({ [t]: 100 }, wo);
    assert.ok(preis(name) <= preis(art), name + ' zu viele Dreiecke auf ' + wo);
  }
  // Mit denselben Netzen durch mehrere Saisons: Es dürfen keine alten Kronen oder Schatten übrig bleiben.
  for (const g of [gruenOrt, bunt, winter, gruenOrt]) {
    const plan = [];
    forestSide(plan, mulberry32(123), ctx, 0, 200, 1, 22, wald, g);
    landschaft.fill([plan], 0);
    const m = landschaft.meshes[PROP[name]];
    assert.equal(!!m?.visible, g === aktiv, 'Landstraße ' + name);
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
    assert.equal(n > 0, g === aktiv, 'Autobahn ' + name);
    if (netz) assert.ok(n < netz.cap);
  }
}
// Der Standort, die Baumscheibe und die Grenze zum Gehweg bleiben gleich.
// Die Nahform und die ferne Häuserzeile müssen dieselben Zweige zeigen.
const { W } = await import('../src/curve.js');
const { createStreetKit, ortsbaum } = await import('../src/world/kit/street.js');
const { Towns } = await import('../src/world/xxl/towns.js');
const { places } = await import('../src/map/graph.js');
// Erlensee, vor dem Auffahren bei 800 m. Die Autobahn ist auch vor und hinter
// der geplanten Fahrt zu sehen. Ihr Mischwald braucht den Kalender am Anschluss.
const { XxlWorld } = await import('../src/world/xxl/world.js');
const ortsrand = (name, s0) => ({ kind: 'ab', de: -1, node: places.find((p) => p.name === name).node, s0, s1: s0 + 1400 });
const abschnitte = [ortsrand('Erlensee', 800), ortsrand('Kapstadt', 2200)];
const rand = { view: { secs: abschnitte }, towns: {} };
sc.bestand = (s, side) => XxlWorld.prototype.sceneryBestand.call(rand, s, side);
for (const monat of [12, 7, 12]) {
  rand.towns.kalender = tag(monat, 24);
  for (const [s, kahl] of [[180, monat === 12], [3710, monat === 7]]) {
    const { wald, gegend } = sc.umgebung(s, -1);
    assert.equal(wald, BESTAENDE.mischwald);
    assert.equal(gegend.frei, GEGENDEN.mitte.frei, 'Bei der Anfahrt dieselbe Artenwahl');
    const form = auswahl({ laub: 1 }, () => 0.5, gegend)[2];
    assert.equal(form, kahl ? 'decidWinter' : 'decid', 'Abseits der Auffahrt bei ' + s + ' m im Monat ' + monat);
  }
}
const strasse = createStreetKit(W);
const zustand = (k, name) => Towns.prototype.laubAmOrt.call({ kalender: k }, places.find((p) => p.name === name));
const frei = zustand(tag(7, 15, 'winter'), 'Eisenach');
const voll = zustand(tag(12, 24, 'sommer'), 'Eisenach');
assert.deepEqual(frei, { buche: 0, birke: 0, obst: 0 });
assert.deepEqual(voll, { buche: 1, birke: 1, obst: 1 });
assert.deepEqual(zustand(tag(12, 24), 'Kapstadt'), voll);
let arten = 0;
for (const name of strasse.list('tree')) {
  const immergruen = /^(spruce|treePalme|treeKiefer)/.test(name);
  for (const far of [false, true]) {
    const g = strasse.geo(name, far);
    const it = { name, x: -7.5, z: -13 };
    assert.equal(ortsbaum(g, it, far, null), g);
    const kahl = ortsbaum(g, it, far, frei);
    assert.equal(kahl === g, immergruen, name);
    assert.equal(ortsbaum(g, it, far, voll), g);
    assert.equal(ortsbaum(g, it, far, frei), kahl);
    if (immergruen) continue;
    arten++;
    assert.deepEqual(kahl.info.fleck, g.info.fleck);
    const pos = kahl.fixed.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getZ(i));
      assert.ok(r <= g.info.r + 0.001 || pos.getY(i) < 0.1, name);
      assert.ok(pos.getY(i) < g.info.h + 0.001, name);
    }
    const halb = { buche: 0.5, birke: 0.5, obst: 0.5 };
    const flag = (weit) => {
      const geo = strasse.geo(name, weit);
      return ortsbaum(geo, it, weit, halb) === geo;
    };
    assert.equal(flag(true), flag(false));
  }
}
assert.equal(arten, 40);
console.log('Herbstkronen, kahle Bäume, Sommerwechsel und Schatten entlang der Strecke und in Orten stimmen.');
