// Die echte Abfrage läuft in der Welt-Probe. Hier die Auswertung mit den Einträgen zweier
// Programme, einschließlich eines Feldes von Samplern und eines Feldes von Matrizen.
import assert from 'node:assert/strict';
import { grafikGrenzen } from './lib/grafikgrenzen.mjs';

const grenzen = { sampler: 12, uniforms: 7, varyings: 2, kante: 2048, feld: 2352, karte: 2560, programme: 2 };
const werte = [
  { name: 'bild[0]', size: 12, spalten: 1, sampler: true },
  { name: 'm[0]', size: 2, spalten: 3, sampler: false },
  { name: 'zeit', size: 1, spalten: 1, sampler: false },
];
const neu = [{ name: 'uv', size: 2, spalten: 1, sampler: false }];
const liste = ['Straße', 'Wolke'].map((name) => structuredClone({ name, werte, neu }));
const daten = { liste, kante: 2048, feld: 2352, karte: 2560 };
const ok = grafikGrenzen(daten, grenzen);
assert.deepEqual(ok.fehler, []);
assert.deepEqual(ok.hoch, { sampler: 12, uniforms: 7, varyings: 2 });

function rot(aendere, erwartet) {
  const fall = structuredClone(daten);
  aendere(fall.liste[1], fall);
  const { fehler } = grafikGrenzen(fall, grenzen);
  assert.equal(fehler.length, 1);
  assert.match(fehler[0], erwartet);
}

rot((p) => p.werte[0].size++, /Wolke .*sampler 13 .*bild\[0\]/);
rot((p) => p.werte.push({ name: 'licht', size: 1, spalten: 1, sampler: true }), /Wolke .*sampler 13 .*licht/);
rot((p) => p.werte[1].size++, /Wolke .*uniforms 10/);
rot((p) => p.neu[0].size++, /Wolke .*varyings 3/);
rot((p, d) => d.kante++, /Texturkante 2049/);
rot((p, d) => d.feld++, /Texturfeld 2353/);
rot((p, d) => d.karte++, /Kartenausschnitt 2561/);
rot((p, d) => d.liste.push(p), /3 Programme/);
assert.ok(grafikGrenzen({ liste: [], kante: 0 }, grenzen).fehler.length);
console.log('Grafikgrenzen: zwei volle Programme und neun Gegenproben geprüft');
