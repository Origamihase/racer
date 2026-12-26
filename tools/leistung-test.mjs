// Die Messung selbst läuft mit zwei gebauten Spielen. Diese Probe braucht dafür keine Grafik und keine Uhr.
import assert from 'node:assert/strict';
import { HALTE, LETZTER_ORT, stelle } from './lib/leistung-orte.mjs';
import { auswerten } from './lib/leistung-tabelle.mjs';

// Ein neuer Ort setzt die Fahrt neu auf. Bevor die Welt zum Start springt, muss
// der Kurs auf genau dieser Fahrt liegen, sonst gehört die Kurve noch zum vorigen Ort.
{
  const orte = HALTE.filter(h => h.ort).map(({ ort }, node) => ({ name: ort, node }));
  let fahrt = {};
  const inst = {};
  const welt = {
    towns: {}, arrival: {},
    reset(node, i) {
      assert.equal(node, orte[i].node);
      this.trip = { section: { kind: 'stadt', place: i } };
    },
  };
  const course = {
    inst,
    drive(c, t, tick) {
      assert.equal(c, inst);
      assert.equal(tick, null);
      fahrt = t;
    },
  };
  class Navi {
    constructor(trip) {
      this.trip = trip;
      this.cache = new Map();
    }
  }
  const nav = new Navi(fahrt);
  const menus = { h: { dataFor: (k) => (k === 'karte' ? { nav } : {}) } };
  const game = { player: {}, bau: { reset() {} }, traffic: {}, T: {} };
  const xxl = {
    warp() {
      assert.equal(fahrt, welt.trip, 'Die Kurve gehört noch zur vorigen Fahrt');
      assert.equal(nav.trip, welt.trip, 'Das Navi zeigt noch den vorigen Ort');
      assert.equal(nav.cache.size, 0, 'Das Navi hat noch Abschnitte des vorigen Ortes gespeichert');
      nav.cache.set(0, welt.trip);
    },
  };
  const ma = { game, welt, xxl, orte, course, menus, rain() {}, step() {}, state: 'drive', tv: {}, save: { settings: {} } };
  // Wie im Prüfbrowser hat die Funktion nur __MA und die Uhr als Umgebung.
  const halte = new Function('__MA', 'window', 'return (' + stelle.toString() + ')')(ma, { __UHR: { vor() {} } });
  for (const { name } of orte) halte([name, name]);
}

const daten = [];
for (const runde of [1, 2]) for (const stand of ['alt', 'neu']) {
  const alt = stand === 'alt';
  daten.push({ runde, stand, name: 'Start', probe: false, browser: 'Chromium', build: stand, ms: runde * (alt ? 100 : 150) });
  for (const { name, nurSpeicher = false } of HALTE) {
    // Von 20 Bildern brauchen 18 je 10 ms, eines 20 ms und eines 40 ms. Mittel 12, 95. Perzentil 20, Spitze 40.
    const ms = nurSpeicher ? [10] : [...Array(18).fill(10), 20, 40];
    const werte = ms.map((t) => [t * (alt ? 1 : 2), 5, 800, 10]);
    const speicher = { geometries: name === LETZTER_ORT ? 300 : 250, textures: name === LETZTER_ORT ? 100 : 90 };
    daten.push({ runde, stand, name, nurSpeicher, werte, stelle: [name, 0], speicher });
  }
}
const t = auswerten(daten);
assert.ok(t.includes('Erstes Paar 100 → 150') && t.includes('Zweites Paar 200 → 300') && t.includes('Mittel 150 → 225'));
assert.equal(t.split('\n').filter((zeile) => zeile.startsWith('| ') && zeile.includes('→')).length, 12);
assert.ok(t.includes('| Erlensee | 12 → 24 · 100 % | 20 → 40 · 100 % | 40 → 80 · 100 % |'));
assert.ok(t.includes('Geometrien 300 → 300') && t.includes('Texturen 100 → 100'));

// Gegenproben. Gleiche Anzahl Zeilen und gleiche Ortsnamen reichen nicht, wenn sich die Reihenfolge geändert hat.
function verwirft(aendere, hinweis) {
  const fehler = structuredClone(daten);
  aendere(fehler);
  assert.throws(() => auswerten(fehler), hinweis);
}
verwirft((d) => d.pop(), /vollständige Paare/);
verwirft((d) => { [d[2], d[3]] = [d[3], d[2]]; }, /Reihenfolge/);
verwirft((d) => { d[0].probe = true; }, /Startmessung/);
verwirft((d) => { d[0].build = 'andere'; }, /Builds/);
verwirft((d) => { d[1].nurSpeicher = true; }, /Messart/);
verwirft((d) => { d[1].stelle[1]++; }, /Standort/);
verwirft((d) => { d[1].werte = []; }, /Messbilder/);
verwirft((d) => d[2].werte.pop(), /Bildzahl/);
verwirft((d) => d[2].werte[0].pop(), /Bilddaten/);
verwirft((d) => { delete d.find((z) => z.name === LETZTER_ORT).speicher.textures; }, /Speicherangabe/);
console.log('Leistung: Bildzeiten, 20 Orte, zwölf Messstellen und zehn Gegenproben geprüft');
