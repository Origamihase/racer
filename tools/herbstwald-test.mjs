// Zwei Arten bekommen ihre eigenen Herbstkronen. Selber Streckenkeim, selber Standort, andere Kronen.
// Auch wo die Form geteilt wird, bleibt der Eukalyptus im Oktober grün.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { formbild } from './lib/formbild.mjs';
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
const laubholz = 'laub eiche jungeiche esche ahorn zwergahorn linde buche jungbuche platane erle birke moorbirke zwergbirke espe plantagenpappel weide kopfweide obst eberesche pappel laerche'.split(' ');
for (const name of Object.keys(ART)) {
  const [art, , form] = auswahl({ [name]: 1 }, () => 0.5, winter);
  assert.equal(form, art.t + (laubholz.includes(name) || name === 'weidenroeschen' ? 'Winter' : ''), name);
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
  if (name === 'alpenrose') assert.notEqual(farbe, imJuli, name);
  else assert.equal(farbe, imJuli, name);
  const wechsel = ['buche', 'jungbuche', 'birke', 'moorbirke', 'zwergbirke'].includes(name);
  assert.equal(form, wechsel ? art.t + 'Herbst' : name === 'weidenroeschen' ? 'roeschenWinter' : art.t, name);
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
const { pflanzGeo, stueckKosten, JAHRESFORMEN } = await import('../src/world/xxl/pflanzen.js');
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
// #551. Den ganzen Baum aus sechs Richtungen in der Größe am Formwechsel
// vergleichen. Je 4 × 4 Proben pro Bildpunkt zählen auch die dünnen Reiser.
// Oben extra zählen: Dort geht ein Sprung in der Fläche des Stamms sonst unter.
function deckung(g, a, b, d) {
  const box = g.boundingBox;
  const r = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) + 0.2;
  const ss = 4;
  const ppm = ss * 540 / (d * Math.tan(29 * Math.PI / 180));
  let links = 0, rechts = 0, obenL = 0, obenR = 0, anders = 0;
  for (let blick = 15; blick < 360; blick += 60) {
    const opt = { blick, hoch: 2, sonne: 120, box: [-r, 0, r, box.max.y + 0.2], ppm };
    const A = formbild(g, a, opt), B = formbild(g, b, opt);
    const h = Math.floor(A.h / ss), w = Math.floor(A.w / ss);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let l = 0, r = 0;
      for (let v = 0; v < ss; v++) for (let u = 0; u < ss; u++) {
        const i = (ss * y + v) * A.w + ss * x + u;
        if (A.tief[i] < Infinity) l++;
        if (B.tief[i] < Infinity) r++;
      }
      links += l;
      rechts += r;
      anders += Math.abs(l - r);
      if (y * 3 >= 2 * h) { obenL += l; obenR += r; }
    }
  }
  return { ganz: links / rechts, oben: obenL / obenR, anders: anders / links };
}

// Hauptbild der Nahaufnahme und Sonnenschatten vom Stand 5181309c. Im Index
// nachschlagen, damit die Länge der davor liegenden Formen sich ändern darf.
function pruefwert(g, f) {
  const h = createHash('sha256');
  const ii = g.index.array.subarray(f.start, f.start + f.count);
  for (const k of ['position', 'normal', 'color', 'cwForm', 'cwWind']) {
    const a = g.attributes[k];
    const v = new Float32Array(ii.length * a.itemSize);
    for (let j = 0; j < ii.length; j++)
      for (let k = 0; k < a.itemSize; k++)
        v[j * a.itemSize + k] = a.array[ii[j] * a.itemSize + k];
    h.update(v);
  }
  return h.digest('hex').slice(0, 20);
}
const wieBisher = {
  bucheHerbst: ['6d0c7d4ec054ca505a06', '38106a69f66d0b9e8e1f'],
  birkeHerbst: ['0b69a71b424664ec5bb8', '6e220a9b7c8cf02fcc9f'],
  birkeWinter: ['6dd634ebaa19bf23858a', 'cc09f25bd65fcecb017d'],
  bucheWinter: ['aec1920822c8c56cc0d6', 'a67ea16312c556a4f354'],
  decidWinter: ['8fea3dd46aa34afd02f2', 'da58a42e98ee6d1e790b'],
  saeuleWinter: ['4b4cdf99e2adc76719c0', '9362d5de972d43a47fef'],
  obstWinter: ['6d64504de3921883c08b', 'c6bd64322eb598e2c16d'],
  weideWinter: ['9956a489b2f878e19f7c', 'edadad1024725bae9516'],
  kopfweideWinter: ['4d9bf182cbf1f782d1db', '747b25814bda5b14c3c9'],
  laercheWinter: ['75b6c85051a4bd77f2cc', '9ebaa678401eb1477de3'],
};
// Pro Form höchstens der Sommerbaum. Einzelne Stufen liegen schon seit
// 5181309c darüber. Dort ist der bisherige Wert die Obergrenze.
const bestand = {
  bucheWinter: [335, 92, 41], birkeWinter: [437, 105, 51], saeuleWinter: [220, 68, 52],
  kopfweideWinter: [215, 105, 69], laercheWinter: [177, 78, 60], weideWinter: [210, 80, 48],
  bucheHerbst: [316, 76, 26],
};
for (const name of JAHRESFORMEN) {
  const g = pflanzGeo(name);
  const { fein, formen, schatten } = g.userData;
  const { cwZweig: von } = g.attributes;
  const feineEcken = new Set(g.index.array.subarray(fein.start, fein.start + fein.count));
  if (name === 'laercheWinter') {
    // Der Leitast der Lärche trägt seine Seitenzweige auch hinter dem Knick.
    // Seine Spitze darf beim Zusammenlegen nicht bis zum Knick zurückrutschen.
    const { position: p } = g.attributes;
    const zaehler = new Map(), nah = new Set();
    const punkt = (at, i) => [at.getX(i), at.getY(i), at.getZ(i)].join();
    for (let i = formen[0].start; i < formen[0].start + formen[0].count; i++) nah.add(punkt(p, g.index.getX(i)));
    for (let i = fein.start + 2; i < fein.start + fein.count; i += 3) {
      const j = g.index.getX(i);
      zaehler.set(j, (zaehler.get(j) ?? 0) + 1);
    }
    const spitzen = [...zaehler].filter(([i, n]) => n === 3 && nah.has(punkt(p, i)));
    assert.ok(spitzen.length > 10);
    for (const [i] of spitzen) assert.equal(punkt(von, i), punkt(p, i), 'Lärche verliert das Ende ihres Leitasts');
  }
  assert.deepEqual([pruefwert(g, fein), pruefwert(g, schatten ?? formen[0])], wieBisher[name], name + ' ganz nah und in der Sonne');
  const sommer = pflanzGeo(name.replace(/Herbst$|Winter$/, '')).userData.formen;
  const start = g.clone();
  for (let i = 0; i < von.count; i++) {
    assert.equal(von.getW(i) >= 1, feineEcken.has(i), name + ' Startlage nur an der feinsten Form');
    if (!feineEcken.has(i)) continue;
    assert.ok(von.getW(i) <= 2 && Number.isFinite(von.getX(i) + von.getY(i) + von.getZ(i)), name);
    start.attributes.position.setXYZ(i, von.getX(i), von.getY(i), von.getZ(i));
  }
  for (const [i, d] of [40, 120, 300].entries()) {
    const budget = Math.max(sommer[i].count / 3, bestand[name]?.[i] ?? 0);
    assert.ok(formen[i].count / 3 <= budget, name + ' zu viele Dreiecke bei ' + d + ' m');
    const { ganz, oben, anders } = deckung(start, i ? formen[i - 1] : fein, formen[i], d);
    const wo = name + ' bei ' + d + ' m';
    assert.ok(Math.abs(ganz - 1) <= (i ? 0.05 : 0.04), wo + ' Flächenverhältnis ' + ganz);
    assert.ok(Math.abs(oben - 1) <= (i ? 0.15 : 0.10), wo + ' oberes Drittel ' + oben);
    if (!i) assert.ok(anders <= 0.10, wo + ' verschiedene Deckung ' + anders);
  }
  start.dispose();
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
    const aeste = spitzen(schatten);
    assert.equal(aeste.length, schatten.count / 9);
    const mittel = formen[1];
    const sichtbar = new Set();
    for (let i = mittel.start + 2; i < mittel.start + mittel.count; i += 3) {
      const j = geo.index.getX(i);
      sichtbar.add([p.getX(j), p.getY(j), p.getZ(j)].join());
    }
    for (const a of aeste) assert.ok(sichtbar.has(a.join()), name + ' wirft Schatten aller Hauptäste');
  } else assert.notEqual(schatten, formen[1], name + ' hat weiter die feste Schattenform');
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

// Auch im wirklichen Bildprogramm muss die Lage vor dem Wind und vor der
// Straßenbiegung ankommen. Die Sonne verwendet nur die feste Schattenform.
const { windMaterials } = await import('../src/world/wind.js');
const { mat, depth } = windMaterials();
function vertex(material, typ) {
  const { vertexShader, fragmentShader } = THREE.ShaderLib[typ];
  const shader = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader);
  return shader.vertexShader;
}
const bild = vertex(mat, 'lambert');
assert.match(bild, /curveWorld\( modelMatrix \* instanceMatrix\[ 3 \] \)/);
assert.match(bild, /projectionMatrix\[ 1 \]\[ 1 \][\s\S]*distance\( fuss.xz, cameraPosition.xz \)[\s\S]*cwZweig.xyz[\s\S]*cwAusschlag \* cwS/);
assert.ok(!vertex(depth, 'depth').includes('cwZweig'));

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
assert.deepEqual(frei, { buche: 0, birke: 0, obst: 0, bluete: 0, bunt: 0, obstBunt: 0 });
assert.deepEqual(voll, { buche: 1, birke: 1, obst: 1, bluete: 0, bunt: 0, obstBunt: 0 });
assert.deepEqual(zustand(tag(12, 24), 'Kapstadt'), voll);
// Ladeparks und die Terminals der Überfahrten haben keinen Ort. Bis zum 2.1.2027 bekam ihr Baukasten deshalb gar keinen
// Kalender, und an jedem Ladepark standen die Bäume im Januar in grünem Laub, ringsum waren sie kahl. Auch die Leute dort
// waren überall so angezogen wie in Erlensee (gefunden von Codex): in Florida bei 23 °C mit Mantel und Schal.
const { deRoad, edges, nodes } = await import('../src/map/graph.js');
const { PARK, PARKS } = await import('../src/map/parks.js');
const { gradAmOrt } = await import('../src/world/temperatur.js');
const grade = { kalt: 0, warm: 0 };
const laubDesStuecks = (k, sec) => {
  const fertig = new Error('bestellt');
  let laub;
  const plan = function* () { yield; return {}; };
  const kit = {
    parkRaten: plan,
    terminalRaten: plan,
    ortsBau(_plan, wahl) {
      laub = wahl.laub;
      assert.equal(wahl.grad, Math.round(gradAmOrt(k, nodes[sec.node])), `${sec.kind} ${nodes[sec.node].name}: die Leute sind für ein anderes Wetter angezogen`);
      if (wahl.grad < 0) grade.kalt++;
      if (wahl.grad > 21) grade.warm++;
      throw fertig;
    },
  };
  const hier = Object.assign(Object.create(Towns.prototype), { kit, kalender: k, *brunnenVorab() { /* kein Brunnen */ } });
  assert.throws(() => [...hier.anlegen({ sec })], fertig);
  return laub;
};
const stuecke = PARKS.map((p) => ({ kind: 'park', park: p.i, node: p.node, s0: 0, s1: PARK.len }));
for (let e = 0; e < edges.length; e++) {
  for (const de of [2 * e, 2 * e + 1]) {
    const transit = deRoad(de).kind;
    const [von, nach] = de % 2 ? [edges[e].b, edges[e].a] : [edges[e].a, edges[e].b];
    if (transit !== 'ab' && transit !== 'land') stuecke.push({ kind: 'term', node: von, de, transit, transitTo: nach, s0: 0, s1: 300 }, { kind: 'term', node: nach, de, transit, arrival: true, s0: 0, s1: 300 });
  }
}
const kahle = { park: 0, term: 0 };
for (const sec of stuecke) {
  const wo = sec.kind + ' ' + nodes[sec.node].name;
  const winter = laubDesStuecks(tag(1, 2), sec);
  assert.deepEqual(winter, Towns.prototype.laubAmOrt.call({ kalender: tag(1, 2) }, nodes[sec.node]), wo);
  assert.ok(winter && laubDesStuecks(tag(7, 15), sec), wo + ': kein Kalender für die Bäume');
  if (winter.buche > 0) continue;
  kahle[sec.kind]++;
  assert.equal(laubDesStuecks(tag(7, 15), sec).buche, 1, wo + ': im Juli voll belaubt');
}
assert.ok(kahle.park > 0.9 * PARKS.length && kahle.term > 20, 'kahle Ladeparks und Terminals im Januar: ' + JSON.stringify(kahle));
assert.ok(grade.kalt > 20 && grade.warm > 20, 'frostige und warme Ladeparks im Januar und im Juli: ' + JSON.stringify(grade));

// Auch die drei Bäumchen auf dem Rasen hinter den Ladesäulen gehören dazu. Sie waren ein Teil der Säulen und blieben grün, als die
// Bäume ringsum schon kahl waren. Gezählt wird das Laub über 1,7 m am ganzen Park, nah und fern.
{
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { weichheit, BUNTLAUB } = await import('../src/curve.js');
  const city = createCityKit(W);
  const plan = city.planPark({ title: 'Ladepark Prüfung', len: 250, u: 110 });
  const saeulen = plan.items.find((it) => it.name.startsWith('ladepark'));
  const ort = nodes[PARKS[0].node];
  const laub = (monat, d) => Towns.prototype.laubAmOrt.call({ kalender: tag(monat, d) }, ort);
  const blatt = new THREE.Vector3();
  const kronen = (l) => {
    const park = city.buildTown(plan, { laub: l });
    park.updateMatrixWorld(true);
    const n = { gruen: 0, bunt: 0, hinten: 0 };
    park.traverse((o) => {
      const { position: p, cwForm: f } = o.geometry?.attributes ?? {};
      if (!o.isMesh || o.isInstancedMesh || !f) return;
      for (let i = 0; i < p.count; i++) {
        const w = weichheit(f.getX(i));
        if (w !== 1 && w !== BUNTLAUB || blatt.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y < 1.7) continue;
        n[w === 1 ? 'gruen' : 'bunt']++;
        if (Math.abs(blatt.x - saeulen.x) < 11.5 && Math.abs(blatt.z - saeulen.z) < 11.5) n.hinten++;
      }
    });
    city.release(park);
    return n;
  };
  const [januar, oktober, juli] = [laub(1, 2), laub(10, 22), laub(7, 15)].map(kronen);
  assert.ok(juli.hinten > 150 && !juli.bunt, 'Im Juli stehen hinter den Säulen belaubte Bäumchen: ' + JSON.stringify(juli));
  assert.ok(oktober.hinten === juli.hinten && oktober.bunt >= juli.hinten, 'Im Oktober sind sie bunt: ' + JSON.stringify(oktober));
  assert.deepEqual(januar, { gruen: 0, bunt: 0, hinten: 0 }, 'Am Ladepark hängt im Januar noch Laub');
}
let arten = 0;
for (const name of strasse.list('tree')) {
  const bilder = [0, 0];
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
    // Am fertig gebauten Ortsbaum prüfen, einschließlich der Rückseiten der
    // Reiser. Der Stadtbaukasten richtete beide Seiten nach derselben Normalen aus.
    const baum = kahl.fixed.clone();
    if (!baum.index) baum.setIndex(Array.from({ length: pos.count }, (_, i) => i));
    for (let blick = 15; blick < 360; blick += 60) {
      const opt = { blick, hoch: 2, sonne: 120, box: [-3, 0.35, 3, g.info.h + 0.2], ppm: 8 * 540 / (Math.tan(29 * Math.PI / 180) * 260) };
      bilder[+far] += formbild(baum, { start: 0, count: baum.index.count }, opt).n;
    }
    baum.dispose();
    const halb = { buche: 0.5, birke: 0.5, obst: 0.5 };
    const flag = (weit) => {
      const geo = strasse.geo(name, weit);
      return ortsbaum(geo, it, weit, halb) === geo;
    };
    assert.equal(flag(true), flag(false));
  }
  if (!immergruen) assert.ok(Math.abs(bilder[0] / bilder[1] - 1) <= 0.05, name + ' bei 260 m: ' + bilder.join('/'));
}
assert.equal(arten, 40);
console.log('Herbstkronen, kahle Bäume, Sommerwechsel und Schatten entlang der Strecke und in Orten stimmen.');
