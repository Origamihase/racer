// Graz, 14.09.2017, 0HELCCdt_1w?t=1000. Ein Ständer ersetzt einen Blumenkübel vor den Geschäften.
import assert from 'node:assert/strict';
import { pruefeKuebel } from './lib/platzkuebel.mjs';

const strasse = pruefeKuebel({ ort: 'Graz', andererOrt: 'Berlin', name: 'schirmstaender', juli: 14, abstand: 2 });
for (const fern of [false, true]) {
  // Über dem Ständer müssen auf beiden Seiten Schirmdächer über den Rand hinausragen.
  const { position } = strasse.geo('schirmstaender', fern).fixed.attributes;
  for (const seite of [-1, 1]) {
    let breite = 0;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) > 0.5) breite = Math.max(breite, seite * position.getZ(i));
    }
    assert(breite > 0.3, `Schirmdach fehlt auf Seite ${seite} (fern=${fern})`);
  }
}
console.log('✓ Graz, zwei kaputte Regenschirme. Platzbedarf, Laufwege, Jahreszeit, Rückfahrt und neuer Stream');
