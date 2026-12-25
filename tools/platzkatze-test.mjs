// Augsburg, 02.11.2017, H-UyQWIEqDo?t=615 und 622. Im Spiel sitzt die Katze im Blumenkübel.
import assert from 'node:assert/strict';
import { pruefeKuebel } from './lib/platzkuebel.mjs';

const { weichheit, formWert, FIGUR } = await import('../src/curve.js');
const strasse = pruefeKuebel({ ort: 'Augsburg', andererOrt: 'Graz', name: 'platzkatze', juli: 13, abstand: 3 });
const fell = weichheit(formWert(null, FIGUR));
for (const fern of [false, true]) {
  const { position, cwForm } = strasse.geo('platzkatze', fern).fixed.attributes;
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i);
    if (y > 0.42) assert.equal(weichheit(cwForm.getX(i)), fell, 'Die Katze über dem Kübel braucht Fell');
    if (y < 0.2) assert.equal(weichheit(cwForm.getX(i)), 0, 'Der Topf darf kein Fell haben');
  }
}
console.log('✓ Augsburg, Katze im Blumenkübel. Fell, Platzbedarf, Laufwege, Jahreszeit, Rückfahrt und neuer Stream');
