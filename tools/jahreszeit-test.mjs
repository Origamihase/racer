// Jahreszeiten (25.12.2026) – echter Stream, örtliche Natur und Märkte mit Einkauf, ohne Grafik.
import assert from 'node:assert/strict';
import { city, abschnitt, druck, neben } from './lib/parkluecke.mjs';
import { places, edges, edgeLen } from '../src/map/graph.js';
import { loadLandscape } from '../src/map/landscape.js';
import { stelleTag, heute, istZeitAm, istZeit, passtZumTag, ostersonntag } from '../src/game/festzeit.js';
import { MARKT_ORTE, marktzeit } from '../src/data-weihnachtsmarkt.js';
import { ERLEBNIS_ORTE } from '../src/data-erlebnisse.js';
import { MARKT } from '../src/game/gags.js';
import { townPlan, Towns } from '../src/world/xxl/towns.js';
import { buchtOf } from '../src/world/xxl/plan.js';
import { cleanSettings } from '../src/save.js';
import { MARKT as buchten } from '../src/world/xxl/marktbucht.js';
import { GEGENDEN } from '../src/world/xxl/gegend.js';
import { JAHRESZEITEN, KLIMA, kalender, natur, luft, schneedecke } from '../src/world/jahreszeit.js';
import { gradAmOrt, gradUnterwegs, schneeEntlang } from '../src/world/temperatur.js';
import { Trip } from '../src/game/trip.js';
import { imRegen, zustandFor } from '../src/game/zustand.js';
import { FACTS } from '../src/game/game.js';
import { tageslicht, stelleBreite } from '../src/game/tageszeit.js';
import { makeStream } from './stream-sim.mjs';

await loadLandscape();
const tag = (m, d, y = 2026) => +new Date(y, m - 1, d, 12);
const heiligabend = tag(12, 24);
const wahlen = ['datum', 'fruehling', 'sommer', 'herbst', 'winter'];
assert.deepEqual(JAHRESZEITEN, wahlen);
for (const falsch of [undefined, 'Herbst', 'ostern', null, [], {}, 0, 'toString']) {
  assert.equal(cleanSettings({ jahreszeit: falsch }).jahreszeit, 'datum');
}
const tage = { datum: heiligabend, fruehling: tag(4, 25), sommer: tag(7, 15), herbst: tag(10, 20), winter: tag(1, 20) };
const f = kalender(heiligabend, 'fruehling'), s = kalender(heiligabend, 'sommer');
const h = kalender(heiligabend, 'herbst'), w = kalender(heiligabend, 'winter');
assert.equal(kalender(null), null);
assert.deepEqual(natur(null, 'mitte', 100), { laub: 1, bunt: 0, bluete: 0, frisch: 0 });
assert.deepEqual(Object.keys(KLIMA).sort(), Object.keys(GEGENDEN).sort());
const gruen = ['kiefer', 'fichte', 'pinie', 'zypresse', 'olive', 'palme', 'steineiche', 'eukalyptus', 'wacholder'];
let anzahl = 0, sprung = 0;
for (const jahr of [2026, 2028]) {
  const reihe = Array.from({ length: jahr === 2028 ? 367 : 366 }, (_, i) => kalender(tag(1, 1 + i, jahr)));
  for (const key of Object.keys(GEGENDEN)) {
    for (const a of ['birke', 'buche', 'eiche', 'laerche', 'obst', 'pappel', ...gruen]) {
      const immer = gruen.includes(a);
      for (const hoehe of [100, 800, 1950]) {
        let vor;
        for (const k of reihe) {
          const z = natur(k, key, hoehe, a);
          if (immer) assert.ok(z.laub === 1 && z.bunt === 0);
          assert.ok(z.laub >= z.bunt && z.laub <= 1 && z.bunt >= 0 && z.bluete >= 0 && z.bluete <= 1 && z.frisch >= 0 && z.frisch <= 1 && !(immer && z.frisch));
          if (vor) {
            const delta = Math.max(Math.abs(z.laub - vor.laub), Math.abs(z.bunt - vor.bunt), Math.abs(z.bluete - vor.bluete), Math.abs(z.frisch - vor.frisch));
            if (delta > 0.1) assert.fail([jahr, key, hoehe, a, k.nr, delta].join(' '));
            sprung = Math.max(sprung, delta);
          }
          vor = z;
          anzahl++;
        }
      }
    }
  }
  for (const p of places) {
    let vor;
    for (const k of reihe) {
      const t = gradAmOrt(k, p);
      assert.ok(Number.isFinite(t) && (vor === undefined || Math.abs(vor - t) < 1));
      vor = t;
    }
  }
}
console.log(anzahl, 'Pflanzenproben, größte tägliche Änderung', sprung.toFixed(3));
assert.ok(natur(f, 'mitte', 100, 'obst').bluete > natur(f, 'alpen', 950, 'obst').bluete);
assert.ok(natur(f, 'mitte', 100).laub > natur(f, 'harz', 750).laub);
assert.ok(natur(h, 'mitte', 100).bunt > 0.5);
assert.ok(natur(s, 'mitte', 100).laub === 1 && natur(w, 'mitte', 100).laub === 0);
assert.ok(natur(s, 'kap', 100).laub === 0 && natur(w, 'kap', 100).laub === 1);
// helles junges Laub gibt es nur im Frühling: am 25. April überall in Deutschland, an den anderen festen Tagen nirgends
assert.ok(natur(f, 'mitte', 100).frisch > 0.5 && [s, h, w].every((k) => natur(k, 'mitte', 100).frisch < 0.02 && natur(k, 'harz', 700).frisch < 0.02));
assert.ok(natur(kalender(tag(10, 25)), 'kap', 100).frisch === 0 && natur(f, 'mittelmeer', 100).frisch === 0);
assert.ok(Math.abs(luft(f, 51, 10, 100) - luft(f, 51, 10, 200) - 0.6) < 1e-8);
const ort = (key) => places.find((p) => p.key === key);
const schnee = (key) => Array.from({ length: 10 }, (_, los) => gradAmOrt({ ...w, los }, ort(key))).filter((t) => schneedecke(t) > 0).length;
assert.ok([3, 4].includes(schnee('Erlensee')) && schnee('Torfhaus') > 5 && schnee('Schwangau') > 5);
for (const key of ['Funchal', 'Miami', 'Kapstadt', 'Rom']) assert.equal(schnee(key), 0, key);
assert.ok(gradAmOrt(w, ort('Kapstadt')) > gradAmOrt(s, ort('Kapstadt')));
assert.equal(schneedecke(-2), 1);
assert.equal(schneedecke(0), 0);
assert.ok(schneedecke(-1) > 0 && schneedecke(-1) < 1);

// Wetterwechsel an derselben Stelle, hinter dem Auto und weit voraus im selben Bild.
// Die drei Orte als kurze Abschnitte nebeneinander erzwingen volle, teilweise und fehlende Decke.
{
  const { curveTable: t } = await import('../src/curve.js');
  const stadt = ['Torfhaus', 'Erlensee', 'Kapstadt'].map((key, i) => {
    const p = ort(key);
    return { kind: 'stadt', node: p.node, place: p.i, s0: 600 * i, len: 600 };
  });
  const cur = { at: (x) => stadt[x >= 1200 ? 2 : x >= 600 ? 1 : 0] };
  const trip = { section: stadt[1], cur, s: 740, position: Trip.prototype.position };
  const anteil = (j) => t.data[4 * (t.n + j) + 3];
  const teil = { ...w, los: -1 - gradAmOrt(w, ort('Erlensee')) };
  t.flat();
  t.phase(-402.5);
  const lage = t.data.slice();
  for (const k of [teil, s, w, null, teil]) {
    schneeEntlang(k, trip, trip.s, t);
    assert.equal(t.d0, -402.5);
    for (let j = 1; j < t.n; j++) {
      const meter = trip.s + t.d0 + j * t.ds;
      const sec = cur.at(meter);
      const soll = k ? schneedecke(gradAmOrt(k, places[sec.place])) : 0;
      assert.equal(anteil(j), Math.fround(soll), 'Schnee am Streckenmeter ' + meter);
      lage[4 * (t.n + j) + 3] = Math.fround(soll);
    }
    assert.deepEqual(t.data, lage, 'Die Schneedecke darf die Kurve und die Steigung nicht ändern');
    assert.equal(trip.section, stadt[1]);
  }
  assert.equal(anteil(2), 1);
  assert.ok(anteil(50) > 0 && anteil(50) < 1);
  assert.equal(anteil(160), 0);
  // Wenn der Wagen eine Stützstelle weiter fährt, bleibt die Schneedecke am selben Ort.
  const vorher = Array.from({ length: t.n }, (_, i) => anteil(i));
  schneeEntlang(teil, trip, trip.s + t.ds, t);
  for (let i = 1; i < t.n - 1; i++) assert.equal(anteil(i), vorher[i + 1]);
  schneeEntlang(null, null, 0, t);
  t.flat();
}

// Alle Straßen und Zufahrten in 25-m-Schritten durchfahren, auch an den Grenzen der 100-m-Proben.
// Die Temperatur am Brunnen bleibt auf der ganzen Ortsdurchfahrt exakt die des Cockpits.
for (const k of [f, s, h, w]) {
  const trip = { position: Trip.prototype.position };
  const messe = (sec) => {
    trip.section = { ...sec, s0: 0 };
    let vor;
    for (trip.s = 0; trip.s <= sec.len; trip.s += 25) {
      const t = gradUnterwegs(k, trip);
      if (vor !== undefined) for (const regen of [0, 0.5, 1]) {
        const a = Math.round(imRegen(vor, regen)), b = Math.round(imRegen(t, regen));
        if (!(Math.abs(a - b) <= 1)) assert.fail(JSON.stringify([k.wahl, sec, trip.s, a, b]));
      }
      vor = t;
    }
  };
  for (const e of edges) if (e.kind === 'ab' || e.kind === 'land') messe({ kind: e.kind, de: 2 * e.i, len: edgeLen(e) });
  for (const p of places) if (p.node >= 0) {
    messe({ kind: 'zub', node: p.node, place: p.i, len: 450 });
    trip.section = { kind: 'stadt', node: p.node, place: p.i, s0: 450, len: 600 };
    const t = Math.round(gradAmOrt(k, p));
    for (trip.s = 450; trip.s <= 1050; trip.s += 25) assert.equal(Math.round(gradUnterwegs(k, trip)), t);
    const stadt = { fountainKind: () => 'spring' };
    for (let salt = 0; salt < 30; salt++) {
      const z = Towns.prototype.zustandAt.call(stadt, 4, p.i, 17, { kalender: k, salt });
      assert.equal(z, zustandFor({ key: p.key, seed: 17, salt, winter: t <= 0, kind: 'spring' }));
    }
  }
}
console.log('Vier Fahrten über alle Straßen, Cockpit und Brunnenzustand am Ort.');

// Jede Wiederholung vergleicht die fünf Einstellungen mit ihrem eigenen ersten Wurf.
{
  stelleBreite(51);
  let wurf;
  for (const wahl of wahlen) {
    const echt = wahl === 'datum';
    for (const [fest, t] of [['ostern', +ostersonntag(2026)], ['mai', tag(5, 1)], ['advent', heiligabend], ['halloween', tag(10, 31)], ['ostern', tag(4, 25, 2028)]]) {
      stelleTag(t, wahl);
      assert.equal(istZeit(fest), echt, fest + ' ' + wahl);
      assert.equal(istZeitAm(fest, t, wahl), echt);
      assert.equal(FACTS.advent({ streamT: t, jahreszeit: wahl }), echt && fest === 'advent');
    }
    assert.equal(passtZumTag('Frohe Ostern!', +ostersonntag(2026), wahl), echt);
    assert.equal(passtZumTag('Frohen Advent!', heiligabend, wahl), echt);
    assert.equal(passtZumTag('Brunnen mittwochs aus', tag(12, 23), wahl), false);
    const { game: g, trip } = makeStream({ seed: 17 });
    g.uhr = () => heiligabend;
    const settings = cleanSettings({ jahreszeit: wahl });
    let cfg;
    g.world.setZustand = (q) => { cfg = q; };
    g.start({ settings, upgrades: {}, best: {}, wallet: 0 });
    assert.equal(g.streamT, heiligabend);
    assert.equal(g.save.letzterStream, heiligabend);
    assert.equal(g.weltT, tage[wahl]);
    assert.equal(g.kalender, cfg.kalender);
    assert.equal(FACTS.donnerstag(g), true);
    assert.equal(FACTS.advent(g), echt);
    assert.deepEqual(wahlen.slice(1).filter((a) => FACTS[a](g)), [echt ? 'winter' : wahl]);
    assert.equal(g.aussenHier(), Math.round(gradUnterwegs(cfg.kalender, trip)));
    // Der Chat richtet sich nach demselben Thermometer (Code-Audit 11 R80-A2)
    if (wahl === 'winter') assert.deepEqual([FACTS.warm(g), FACTS.kalt(g)], [false, true]);
    if (wahl === 'sommer') assert.deepEqual([FACTS.plusgrade(g), FACTS.warm(g), FACTS.kalt(g)], [true, true, false]);
    for (const [grad, soll] of [[-1, 'kalt'], [0, 'kalt'], [1, 'plusgrade kalt'], [5, 'plusgrade kalt'], [6, 'plusgrade'], [14, 'plusgrade'], [15, 'plusgrade warm']]) {
      g.aussenHier = () => grad;
      assert.equal(['plusgrade', 'warm', 'kalt'].filter((a) => FACTS[a](g)).join(' '), soll, `${grad} °C`);
    }
    delete g.aussenHier;
    const zahl = g.chatRnd();
    wurf ??= zahl;
    assert.equal(zahl, wurf);
    stelleTag(tage[wahl]);
    const licht = tageslicht(19 * 60);
    stelleTag(g.streamT, g.jahreszeit);
    assert.equal(heute(), g.weltT);
    assert.deepEqual(tageslicht(19 * 60), licht);
    settings.jahreszeit = wahl === 'winter' ? 'herbst' : 'winter';
    assert.equal(g.jahreszeit, wahl);
    assert.equal(g.weltT, tage[wahl]);
    const platz = places.indexOf(ort('Gelnhausen'));
    g.startBrunnenTV({ place: platz, name: 'Gelnhausen' }, abschnitt(places[platz]));
    assert.equal(g.save.album.list[0].t, heiligabend);
    const stadt = { kalender: g.kalender };
    for (const p of places) assert.equal(Towns.prototype.gradAn.call(stadt, p), Math.round(gradAmOrt(g.kalender, p)));
  }
}
assert.equal(istZeitAm('halloween', tag(10, 23)), false);
assert.equal(istZeitAm('halloween', tag(10, 24)), true);
assert.equal(istZeitAm('halloween', tag(11, 1)), false);
console.log('Alle fünf Einstellungen, Festzeiten, Licht, Begrüßung und Album geprüft.');

assert.equal(Object.keys(MARKT_ORTE).length, 33);
for (const [t, wahl] of [[heiligabend, 'datum'], [tag(7, 15), 'datum'], [heiligabend, 'sommer'], [heiligabend, 'winter']]) {
  const markt = t === heiligabend && wahl === 'datum';
  stelleTag(t, wahl);
  buchten.zeit = marktzeit(t, wahl);
  for (const key of Object.keys(MARKT_ORTE)) {
    const sec = abschnitt(ort(key));
    const b = buchtOf(sec), plan = townPlan(city, sec, buchten.zeit);
    assert.ok(b && plan.markt?.huetten.length, key + ' ohne Parklücke oder Geschäft');
    const spiel = neben(sec, plan, (b.s0 + b.s1) / 2, 9);
    spiel.step(0.1);
    druck(spiel);
    assert.equal(!plan.markt.laden, markt, key + ' ' + wahl);
    // (wo die Stadt eine besondere Erinnerung hat, geschieht das ganze Jahr diese: data-erlebnisse.js)
    assert.equal(spiel.g.markt.run?.laden, ERLEBNIS_ORTE[key] ?? (markt ? MARKT : plan.markt.laden), key + ' Einkauf');
  }
  console.log(new Date(t).toDateString(), wahl, markt ? '33 Weihnachtsmärkte' : '33 normale Läden', 'mit Einkauf');
}
// Bei demselben Fest gibt es schneefreie und verschneite Hütten, auch im selben Ort.
// Datum, Markt und Zählung gehören zur selben Probe, auch bei einer Wiederholung.
{
  stelleTag(heiligabend);
  buchten.zeit = marktzeit(heiligabend);
  const daecher = new Map();
  for (const los of [0, 9]) {
    const k = { ...kalender(heiligabend), los };
    for (const key of Object.keys(MARKT_ORTE)) {
      const p = ort(key), plan = townPlan(city, abschnitt(p), buchten.zeit, k);
      const kalt = schneedecke(gradAmOrt(k, p)) > 0;
      // (der Stand mit den Glückskeksen in Speyer hat kein eigenes Winterdach)
      for (const huette of plan.markt.huetten.filter((h) => h.name.startsWith('xmas'))) assert.equal(!huette.name.endsWith('Warm'), kalt, key);
      daecher.set(key, (daecher.get(key) ?? 0) + Number(kalt));
    }
  }
  assert.ok([...daecher.values()].includes(1));
}
// Die beiden mehrjährigen Maibäume sind Wahrzeichen, auch bei einer Handwahl. Der saisonale
// Maibaum darf dagegen nur beim passenden echten Termin und in der Vorauswahl erscheinen.
for (const key of ['Schwangau', 'Ismaning', 'Wacken']) {
  for (const start of [false, true]) {
    const sec = abschnitt(ort(key), start);
    for (const t of [tag(5, 1), heiligabend]) {
      let vorher;
      for (const wahl of wahlen) {
        stelleTag(t, wahl);
        const { items } = townPlan(city, sec, marktzeit(t, wahl));
        const dauerhaft = key !== 'Wacken';
        const erwartet = dauerhaft || (t !== heiligabend && wahl === 'datum');
        assert.equal(items.filter((i) => i.name === 'maypole').length, Number(erwartet), key + ' ' + wahl);
        const haeuser = items.filter((i) => i.name !== 'maypole' && ['village', 'shop', 'town'].includes(city.info(i.name).kind));
        assert.deepEqual(haeuser, vorher ?? haeuser, key + ' ' + wahl);
        vorher = haeuser;
      }
    }
  }
}
stelleTag(null);
buchten.zeit = '';
