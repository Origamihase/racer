// Auswertung eines vollständigen alt/neu/alt/neu-Laufs aus tools/leistung.mjs.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { HALTE, LETZTER_ORT } from './leistung-orte.mjs';

const mittel = (werte) => werte.reduce((a, b) => a + b, 0) / werte.length;
const fmt = (n) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });
const duo = (a, b) => [fmt(a) + ' → ' + fmt(b), fmt((b / a - 1) * 100) + ' %'].join(' · ');
const pos = (liste, p) => [...liste].sort((a, b) => a - b)[Math.ceil(liste.length * p) - 1];

export function tabelle(datei) {
  return auswerten(readFileSync(datei, 'utf8').trim().split('\n').map((zeile) => JSON.parse(zeile)));
}

const zaehler = (n) => Number.isSafeInteger(n) && n > 0;
const zeit = (n) => Number.isFinite(n) && n > 0;

export function auswerten(daten) {
  const reihe = [[1, 'alt'], [1, 'neu'], [2, 'alt'], [2, 'neu']];
  const laenge = HALTE.length + 1;
  assert.equal(daten.length, reihe.length * laenge, 'Zwei vollständige Paare in der Reihenfolge alt, neu fehlen');
  const starts = [];
  const gruppen = new Map(HALTE.map(({ name }) => [name, [[], []]]));
  const n = daten[1].werte.length;
  assert.ok(zaehler(n), 'Keine Messbilder');
  for (const [i, [runde, stand]] of reihe.entries()) {
    const anfang = i * laenge;
    const start = daten[anfang];
    assert.ok(start.name === 'Start' && start.runde === runde && start.stand === stand, 'Reihenfolge der Läufe stimmt nicht');
    assert.ok(start.probe === false && start.browser && start.browser === daten[0].browser && zeit(start.ms) && start.build, 'Keine gültige Startmessung im selben Browser');
    starts.push(start);
    for (const [k, { name, nurSpeicher = false }] of HALTE.entries()) {
      const d = daten[anfang + k + 1];
      assert.ok(d.name === name && d.stand === stand && d.runde === runde, 'Falsche Reihenfolge bei ' + name);
      assert.equal(d.nurSpeicher, nurSpeicher, 'Falsche Messart in ' + name);
      assert.ok(Array.isArray(d.stelle) && d.stelle.length, 'Standort fehlt in ' + name);
      assert.deepEqual(d.stelle, daten[k + 1].stelle, 'Standort weicht ab bei ' + name);
      assert.equal(d.werte.length, nurSpeicher ? 1 : n, 'Bildzahl weicht ab bei ' + name);
      assert.ok(d.werte.every((w) => Array.isArray(w) && w.length === 4 && zeit(w[0]) && zeit(w[1]) && w[1] <= w[0] && zaehler(w[2]) && zaehler(w[3])), 'Ungültige Bilddaten in ' + name);
      assert.ok(zaehler(d.speicher?.geometries) && zaehler(d.speicher?.textures), 'Speicherangabe fehlt in ' + name);
      gruppen.get(name)[i % 2].push(d);
    }
  }
  assert.ok(starts[0].build !== starts[1].build && starts[0].build === starts[2].build && starts[1].build === starts[3].build, 'Die Builds stimmen nicht überein');
  const a = starts.map((s) => s.ms);
  const zeilen = ['Bis zur ersten Bildmarke in ms, jeweils 17.12. → aktuell', '',
    '- Erstes Paar ' + duo(a[0], a[1]), '- Zweites Paar ' + duo(a[2], a[3]),
    '- Mittel ' + duo(mittel([a[0], a[2]]), mittel([a[1], a[3]])), '',
    'Je Stelle und Stand ' + 2 * n + ' Bilder aus zwei Durchgängen, Angaben in ms einschließlich Warten auf die Grafik.', '',
    '| Ort | Bild ms | P95 ms | Maximum ms | Bis zum letzten Befehl ms | Dreiecke | Zeichenaufrufe |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'];
  for (const { name, nurSpeicher } of HALTE) {
    if (nurSpeicher) continue;
    const g = gruppen.get(name);
    const werte = g.map((paar) => paar.flatMap((f) => f.werte));
    const spalte = (i, stat = mittel) => duo(...werte.map((w) => stat(w.map((v) => v[i]))));
    zeilen.push('| ' + [name, spalte(0), spalte(0, (v) => pos(v, 0.95)), spalte(0, (v) => Math.max(...v)), spalte(1), spalte(2), spalte(3)].join(' | ') + ' |');
  }
  const stand = gruppen.get(LETZTER_ORT);
  zeilen.push('', 'Nach 20 Orten');
  for (const [k, label] of [['geometries', 'Geometrien'], ['textures', 'Texturen']]) {
    const m = stand.map((paar) => mittel(paar.map((d) => d.speicher[k])));
    zeilen.push('- ' + label + ' ' + duo(...m));
  }
  return zeilen.join('\n');
}
