// Reicht die Rundung eines Polsters bis zur Mitte, gibt es zwischen den beiden Bögen keine
// ebene Fläche mehr. Auch ein gewölbtes Polster darf dort keine doppelten Reihen haben.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { pillow } from '../src/cockpit/parts.js';

const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const n = new Vector3();
const fehler = [];
for (const [name, ...masse] of [
  ['Lenkradmitte', 0.114, 0.088, 0.03, 0.018, [0.002, 0.002, 0.0035], 10],
  ['Lehnenwange', 0.09, 0.56, 0.12, 0.045, [0.004, 0.004, 0.006], 5],
  ['quer', 0.56, 0.09, 0.12, 0.045, 0.004, 5],
  ['alle Achsen', 0.09, 0.09, 0.09, 0.045, 0.004, 5],
  ['Sitzfläche', 0.4, 0.1, 0.5, 0.045, [0, 0.012, 0.006], 7],
]) {
  const g = pillow(...masse);
  const { position, normal } = g.attributes;
  assert.ok(g.index.count > 0);
  let leer = 0;
  for (let i = 0; i < g.index.count; i += 3) {
    a.fromBufferAttribute(position, g.index.getX(i));
    b.fromBufferAttribute(position, g.index.getX(i + 1));
    c.fromBufferAttribute(position, g.index.getX(i + 2));
    b.sub(a).cross(c.sub(a));
    if (b.lengthSq() < 1e-24) {
      leer++;
      continue;
    }
    for (let j = i; j < i + 3; j++) {
      n.fromBufferAttribute(normal, g.index.getX(j));
      assert.ok(n.dot(b) > 0, name + ' hat eine umgedrehte oder ungültige Fläche');
    }
  }
  if (leer) fehler.push(name + ' mit ' + leer + ' Dreiecken ohne Fläche');
  g.dispose();
}
assert.deepEqual(fehler, []);
console.log('Polster von Lenkrad und Sitz geprüft, auch Rundungen bis zur Mitte auf allen Achsen');
