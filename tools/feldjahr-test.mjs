// Jahreszeit auf demselben Schlag. Die beiden Straßenarten teilen sich die Fläche und die Pflanzen am Rand.
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/util.js';
import { BESTAENDE, auswahl, pflanze, waldAmTag } from '../src/world/xxl/bestand.js';
import { kalender } from '../src/world/jahreszeit.js';
import { CROPS, FLUR, bestandVon, bestelle, crop, felder } from '../src/world/xxl/flur.js';
import { feldFlaechen } from '../src/world/xxl/feldbau.js';
import { pflanzGeo } from '../src/world/xxl/pflanzen.js';
import { WEIDEN } from '../src/world/xxl/weide.js';
import { Scenery } from '../src/world/scenery.js';

const tag = (monat, t = 15) => kalender(new Date(2026, monat - 1, t, 12).getTime());
const acker = (name, key = 'boerde') => ({ s0: 400, s1: 480, side: 1, d0: 8, d1: 78, hinten: false, key, crop: crop(name), along: true });
const stand = (art, monat, t, key) => bestandVon(acker(art, key), tag(monat, t));
const vorher = JSON.stringify(CROPS);
assert.ok(stand('weizen', 12, 24).h < 0.2, 'Reifer Weizen an Heiligabend');
assert.ok(stand('weizen', 7).h > 0.6, 'Kein hoher Weizen im Juli');
assert.equal(stand('mais', 12).h, 0, 'Mais im Dezember');
assert.equal(stand('mais', 10, 15).muster, 'stoppeln');
assert.equal(stand('raps', 5, 5).art, 'bluete');
assert.notEqual(stand('raps', 7).art, 'bluete');
assert.notEqual(stand('sonnenblume', 1).art, 'sonnenblume');
assert.equal(stand('sonnenblume', 7, 24).art, 'sonnenblume');

// Je ein mittlerer Termin auf dem Feld, Winterruhe und Saisonende.
for (const [frucht, sommer, schluss] of [
  ['tulpe', 4, 6], ['spargel', 4, 7], ['lavendel', 7, 9], ['kuerbis', 10, 11],
  ['mohn', 7, 9], ['kartoffel', 7, 10], ['kohl', 9, 12], ['gemuese', 7, 11],
  ['soja', 8, 11], ['hirse', 8, 10],
  ['lein', 6, 8], ['baumwolle', 9, 12], ['reis', 7, 11], ['klee', 6, 12],
]) {
  const alt = CROPS[crop(frucht)];
  assert.equal(stand(frucht, sommer), alt, frucht + ' fehlt in der Saison');
  assert.notEqual(stand(frucht, schluss), alt, frucht + ' nach Saisonende');
  assert.notEqual(stand(frucht, 12, 24), alt, frucht + ' an Heiligabend');
}
assert.notEqual(stand('lein', 5, 15, 'flandern').art, 'bluete');
assert.equal(stand('lein', 6, 15, 'flandern').art, 'bluete');
assert.notEqual(stand('baumwolle', 7, 15, 'suedstaaten').art, 'bluete');
assert.equal(stand('baumwolle', 9, 15, 'texas').art, 'bluete');
assert.notEqual(stand('reis', 1, 15, 'japan').art, 'halme');
assert.equal(stand('klee', 12, 24, 'lappland').h, 0);
for (const [frucht, key] of [['zuckerrohr', 'florida'], ['zuckerrohr', 'karibik'], ['zitrus', 'sueditalien'], ['olive', 'toskana']]) {
  for (let m = 1; m <= 12; m++) assert.equal(stand(frucht, m, 15, key), CROPS[crop(frucht)]);
}
assert.equal(stand('spargel', 6, 24, 'boerde').art, 'damm');
assert.notEqual(stand('spargel', 6, 25, 'boerde').art, 'damm');
assert.notEqual(stand('kuerbis', 7).art, 'kuerbis');
assert.equal(stand('kuerbis', 10, 31).art, 'kuerbis');
assert.equal(stand('kartoffel', 1, 15, 'karibik'), CROPS[crop('kartoffel')]);

// Die Drähte und Pfosten bleiben über Winter, auch wenn keine Blätter mehr daran sind.
for (const [frucht, gegend, form] of [['rebe', 'weinstrasse', 'rebstock'], ['hopfen', 'hallertau', 'hopfendraht']]) {
  const alt = stand(frucht, 7, 15, gegend);
  assert.equal(alt.art, frucht);
  const neu = stand(frucht, 12, 24, gegend);
  assert.equal(neu.art, form, 'Volle Laubwand an Weihnachten in ' + gegend);
  assert.equal(neu.h, 0);
  const kosten = (a) => {
    const g = pflanzGeo(a.art);
    return [...g.userData.formen, g.userData.fein].map((s) => s.count / 3);
  };
  const max = kosten(alt);
  assert.ok(kosten(neu).every((n, i) => n > 0 && n <= max[i]), 'Leeres oder zu teures Gerüst');
  const f = acker(frucht, gegend);
  const reihen = (C) => {
    const orte = [];
    bestelle(f, C, f.s0, f.s1, (art, d, s, rot) => orte.push([d, s, rot]));
    return orte;
  };
  assert.ok(reihen(neu).length > 0);
  assert.deepEqual(reihen(neu), reihen(alt), 'Pfosten auf dem Feld verschoben');
}
assert.equal(stand('rebe', 12, 24, 'kap').art, 'rebe');
assert.equal(stand('rebe', 7, 15, 'kap').art, 'rebstock');
for (const key of ['kanaren', 'karibik', 'florida']) assert.equal(stand('rebe', 1, 15, key).art, 'rebe');

// Der Fahrbahnrand der Autobahn darf nach dem Ernten unter der Brücke nicht wieder zur Blüte kommen.
const strasse = Object.create(Scenery.prototype);
const f = acker('raps');
strasse.kalender = tag(12, 24);
const rand = strasse.feldStuecke(f, f.s0, f.s1, () => false);
assert.ok(rand.length);
for (const [, , , C] of rand) {
  assert.ok(!C.art && !C.h);
  assert.deepEqual(C.rgb, bestandVon(f, strasse.kalender).rgb, 'Sommerfarbe unter der Brücke');
}

// Kein zusätzlicher Wurf. Jeder Monat in jeder Gegend, auch die vom Spiel nur selten ausgewählte Frucht.
function aufwand(f, C) {
  let n = 0, q = 0;
  feldFlaechen(f, C, f.s0, f.s1, { bezug: f.s0, schritt: 8 }, () => q++);
  bestelle(f, C, f.s0, f.s1, () => n++);
  return { n, q };
}
let felderZahl = 0;
for (const key of Object.keys(FLUR)) for (const art of Object.keys(felder(key))) {
  const feld = Object.freeze(acker(art, key));
  const alt = bestandVon(feld);
  assert.equal(alt, CROPS[feld.crop]);
  const max = aufwand(feld, alt);
  for (let m = 1; m <= 12; m++) {
    const C = bestandVon(feld, tag(m));
    assert.ok(C.h >= 0 && C.h <= alt.h && C.rgb.every(Number.isFinite), key + '/' + art + '/' + m);
    const { n, q } = aufwand(feld, C);
    assert.ok(n <= max.n && q <= max.q, key + '/' + art + '/' + m + ' mehr Reihen oder Flächen');
    felderZahl++;
  }
}
assert.equal(JSON.stringify(CROPS), vorher, 'Der Kalender verändert den Grundbestand');
console.log(felderZahl + ' Feldbilder über zwölf Monate geprüft');

// Auf der Weide entscheidet der Monat nur darüber, ob die Herde draußen ist.
// Auch die Lücken zwischen den Pflanzen und das Gatter müssen gleich bleiben.
function weide(key, wiese, rasse, monat) {
  const feld = { s0: 0, s1: 110, d0: 8, d1: 66, nr: 13, side: 1, holz: 0xdfbb95, zaun: 'latten', wiese, key, rasse };
  const bild = [];
  const C = bestandVon(feld, monat ? tag(monat) : null);
  bestelle(feld, C, 0, 110, (...teile) => bild.push(teile));
  return bild;
}
for (const [key, wiese, rasse, tier, sommer, winter] of [
  ['mitte', 'weide', 'schwarzbunt', 'schwarzbunt', 7, 12],
  ['marsch', 'koog', 'schwarzbunt', 'schwarzbunt', 7, 12],
  ['wetterau', 'obstwiese', 'rotbunt', 'rotbunt', 7, 1],
  ['kap', 'weide', 'rotbunt', 'rotbunt', 12, 7],
]) {
  const alt = weide(key, wiese, rasse);
  assert(alt.some(([art]) => art === tier), key + ' ohne Rinder');
  assert.deepEqual(weide(key, wiese, rasse, sommer), alt, key + ' im Sommer');
  const kalt = weide(key, wiese, rasse, winter);
  assert(!kalt.some(([art]) => art === tier), key + ' im Winter noch mit Milchvieh');
  const fest = (bild) => bild.filter(([art]) => ['gatter', 'latten'].includes(art));
  assert(fest(alt).length > 2);
  assert.deepEqual(fest(kalt), fest(alt), key + ' Zaun oder Gatter verschoben');
}
for (const [key, rasse, tier] of [['mitte', 'schaf', 'schaf'], ['mitte', 'hochland', 'hochland'], ['florida', 'brahman', 'rind']]) {
  const herde = (m) => weide(key, 'weide', rasse, m).filter(([art]) => art === tier);
  assert(herde().length > 0);
  for (let m = 1; m <= 12; m++) assert.deepEqual(herde(m), herde(), rasse + ' im Monat ' + m);
}

// Weißstörche sind Zugvögel. Auf jeder Wiese mit einem Nest sitzen sie nur von Ende März bis Ende August, am Oberrhein
// das ganze Jahr. Sonst rückt auf der Wiese nichts.
const MIT_STORCH = Object.keys(WEIDEN).filter((key) => WEIDEN[key].storch);
assert(MIT_STORCH.length >= 12 && ['elsass', 'rheinebene', 'masowien'].every((key) => MIT_STORCH.includes(key)));
for (const key of MIT_STORCH) {
  const rasse = Object.keys(WEIDEN[key].tiere)[0];
  const wiese = (nr, wann) => {
    const feld = { s0: 0, s1: 110, d0: 8, d1: 66, nr, side: 1, holz: 0xdfbb95, zaun: 'latten', wiese: 'weide', key, rasse };
    const bild = [];
    bestelle(feld, bestandVon(feld, wann), 0, 110, (...teile) => bild.push(teile));
    return bild;
  };
  const nistet = (bild) => bild.some(([art]) => art === 'storch');
  let nr = 1;
  while (nr < 400 && !nistet(wiese(nr, null))) nr++;
  assert(nr < 400, key + ' ohne Storchennest');
  for (const [m, t, da] of [[12, 24, false], [1, 15, false], [3, 20, false], [4, 5, true], [7, 15, true], [8, 30, true], [9, 3, false], [10, 31, false]]) {
    const bild = wiese(nr, tag(m, t));
    const immer = key === 'elsass' || key === 'rheinebene';
    assert.equal(nistet(bild), da || immer, `Storch in ${key} am ${t}.${m}.`);
    const rest = (b) => b.filter(([art]) => ['gatter', 'latten', 'busch', 'laubbaum'].includes(art));
    assert.deepEqual(rest(bild).map((p) => p.slice(0, 5)), rest(wiese(nr, null)).map((p) => p.slice(0, 5)), key + ': Ohne Storch rückt etwas auf der Wiese');
  }
}

const arten = (bild, art) => bild.filter(([name]) => name === art);
const blumen = (m) => arten(weide('alpen', 'blumenwiese', null, m), 'blumen');
assert(blumen(7).length > 0);
assert.deepEqual(blumen(7), blumen());
assert.equal(blumen(12).length, 0, 'Blumenwiese an Weihnachten');
const heide = (m) => arten(weide('heide', 'heideland', 'schnucke', m), 'heide');
assert(heide(8).length > 20);
assert.deepEqual(heide(8), heide(), 'Veränderte Heide während der Blüte');
for (const m of [1, 5, 11]) {
  const ort = (bild) => bild.map((teile) => teile.slice(0, 5));
  assert.deepEqual(ort(heide(m)), ort(heide(8)), 'Wacholder oder Heide versetzt');
  assert(heide(m).every((teile) => teile[5][1] > teile[5][2]), 'Heide außerhalb der Blüte noch lila');
}
const mahd = { ...acker('weizen', 'mitte'), wiese: 'mahd', heu: 'ballen', nr: 13 };
const heu = (m) => {
  const bild = [];
  bestelle(mahd, bestandVon(mahd, tag(m)), mahd.s0, mahd.s1, (...teile) => bild.push(teile));
  return arten(bild, 'ballen');
};
assert(heu(7).length > 0);
for (const m of [1, 3, 12]) {
  assert.equal(heu(m).length, 0, 'Frische Mahd im Winter');
  strasse.kalender = tag(m);
  const W = bestandVon(mahd, strasse.kalender);
  assert.equal(W.muster, 'rasen', 'Heuschwaden im Winter');
  const stuecke = strasse.feldStuecke(mahd, mahd.s0, mahd.s1, () => false);
  assert(stuecke.length > 0);
  for (const [, , , C] of stuecke) {
    assert(C.leer);
    assert.equal(C.muster, W.muster, 'Heuschwaden nur unter der Brücke');
    assert.deepEqual(C.rgb, W.rgb);
  }
}

// Gleicher Bestand und gleicher Zufall auf der Weide und im Wald, auch wenn der Farbton wechselt.
for (const [art, wuchs, key, wald, wiese] of [
  ['schilf', 'schilf', 'marsch', 'auwald', 'koog'],
  ['heidekraut', 'heide', 'heide', 'kiefernheide', 'heideland'],
]) {
  const reihe = (m) => {
    const rnd = mulberry32(519);
    const a = [], b = [];
    const g = waldAmTag(tag(m), key, 10);
    pflanze(BESTAENDE[wald], g, rnd, 0, 400, 22, (...p) => { if (p[0] === wuchs) a.push(p); });
    const f = { s0: 0, s1: 110, d0: 8, d1: 66, nr: 13, side: 1, holz: 0xdfbb95, zaun: 'latten', wiese, key };
    bestelle(f, bestandVon(f, tag(m)), 0, 110, (...p) => { if (p[0] === wuchs) b.push(p); });
    return { a, b, los: auswahl({ [art]: 1 }, rnd, g)[1], danach: rnd() };
  };
  const winter = reihe(12), sommer = reihe(8);
  assert(winter.a.length && winter.b.length);
  assert.equal(winter.danach, sommer.danach);
  for (const [ort, i] of [['a', 6], ['b', 5]]) {
    const ohneTon = (t) => t[ort].map((p) => p.filter((_, n) => n !== i));
    assert.deepEqual(ohneTon(winter), ohneTon(sommer));
    for (const [n, p] of winter[ort].entries()) assert.notDeepEqual(p[i], sommer[ort][n][i], art + (ort === 'a' ? ' im Wald' : ' an der Weide'));
  }
  assert.notEqual(winter.los, sommer.los, art + ' in der Einzelauswahl');
}

// Beide Waldblumen teilen dieselbe Form. Ihre rosa Spitzen sind nur von Juni bis August zu sehen. Vom Weidenröschen stehen von
// Oktober bis April dürre Stängel am selben Platz (bis zum 29.12.2026 leuchtete es im Harz auch im Januar grün).
for (const [art, key, wald] of [['weidenroeschen', 'harz', 'kahlschlag'], ['alpenrose', 'alpen', 'laerchenberg']]) {
  const reihe = (k) => {
    const rnd = mulberry32(519), bild = [];
    const g = waldAmTag(k, key, 1150);
    pflanze(BESTAENDE[wald], g, rnd, 0, 400, 22, (...p) => { if (p[0].startsWith('roeschen')) bild.push(p); });
    return { bild, einzel: auswahl({ [art]: 1 }, rnd, g)[1], danach: rnd() };
  };
  const sommer = reihe(null);
  assert(sommer.bild.length > 100);
  for (const k of [tag(6, 1), tag(7), tag(8, 31)]) assert.deepEqual(reihe(k), sommer);
  for (const k of [tag(5, 1), tag(5, 31), tag(9, 1), tag(9, 30), tag(10, 1), tag(12, 24), tag(1, 15), tag(4, 30)]) {
    const winter = reihe(k);
    const duerr = art === 'weidenroeschen' && (k.nr < 121 || k.nr >= 274);
    assert.ok(winter.bild.every((p) => p[0] === (duerr ? 'roeschenWinter' : 'roeschen')), `${art} am Tag ${k.nr}`);
    if (duerr) {
      assert.deepEqual(winter.bild.map((p) => p.slice(1)), sommer.bild.map((p) => p.slice(1)));
      continue;
    }
    assert.equal(winter.danach, sommer.danach);
    assert.notEqual(winter.einzel, sommer.einzel, art + ' außerhalb der Blüte');
    assert.equal(winter.bild.length, sommer.bild.length);
    for (const [i, p] of winter.bild.entries()) {
      assert.deepEqual(p.slice(0, 6), sommer.bild[i].slice(0, 6));
      assert.equal(p[6], winter.einzel);
    }
  }
}
