// Die Farbe wird an den Stützstellen berechnet. Liegen alle außerhalb der Saumlinie,
// sieht man zwar die hellen Stiche, aber keinen dunklen Stoffstreifen darunter.
import assert from 'node:assert/strict';
import { sleeveGeometry } from '../src/cockpit/hands.js';

for (const len of [0.49, 0.32]) {
  const g = sleeveGeometry(len);
  const { position: p, color: c } = g.attributes;
  const saum = len - 0.024;
  const stoff = [new Set(), new Set(), new Set()];
  let stiche = 0;
  for (let i = 0; i < p.count; i++) {
    const dy = p.getY(i) - saum;
    const r = Math.hypot(p.getX(i), p.getZ(i));
    if (r < 0.05) continue; // Innenseite
    const hell = c.getX(i);
    if (hell > 1) {
      assert.ok(Math.abs(dy) < 0.0007, 'Stich neben der Saumlinie');
      assert.ok(r > 0.0558, 'Stich im Stoff verschwunden');
      stiche++;
      continue;
    }
    const ring = Math.round(dy / 0.0018);
    if (Math.abs(ring) > 1 || Math.abs(dy - ring * 0.0018) > 1e-6) continue;
    if (ring === 0) assert.ok(hell < 0.7, 'Saum nicht abgedunkelt');
    else assert.ok(hell > 0.8, 'Dunkle Linie zu breit');
    stoff[ring + 1].add(Math.round(1000 * Math.atan2(p.getX(i), p.getZ(i))));
  }
  assert.ok(stiche > 0, 'Steppnaht fehlt');
  assert.ok(stoff[1].size >= 24, 'Die dunkle Linie fehlt am Ärmel');
  assert.deepEqual(stoff[0], stoff[1], 'Oberer Rand unterbrochen');
  assert.deepEqual(stoff[2], stoff[1], 'Unterer Rand unterbrochen');
  g.dispose();
}
console.log('Ärmelsaum mit beiden Rändern und aufliegenden Stichen geprüft');
