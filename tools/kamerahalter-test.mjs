// Ein zu eng gebogener Schlauch kann auf der Innenseite umklappen. Alle Teile der
// Stream-Technik einschließlich Kupplung und Kabel auf solche Falten prüfen.
import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { EYE, WINDSHIELD } from '../src/cockpit/cockpit.js';
import { pillarPoint } from '../src/cockpit/cabin.js';
import { buildRig } from '../src/cockpit/rig.js';

const teile = { soft: [], gloss: [], label: [], led: [], cloth: [], satin: [], shadow: [] };
const rig = buildRig(teile, {
  W: WINDSHIELD, eye: EYE,
  screenM: new Matrix4().makeRotationX(-0.16).setPosition(0, 1.03, -0.465),
  onPillar: (t) => pillarPoint(WINDSHIELD, 1, t, 1.25, 0.004),
});
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const n = new Vector3();
let flaechen = 0;
const fehler = [];
for (const [material, liste] of Object.entries(teile)) {
  for (const [nr, g] of liste.entries()) {
    const { position: p, normal } = g.attributes;
    let falten = 0;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1);
      c.fromBufferAttribute(p, i + 2);
      b.sub(a).cross(c.sub(a));
      if (b.lengthSq() < 1e-22) continue; // zusammenfallende Punkte an den Polen
      n.fromBufferAttribute(normal, i);
      n.add(a.fromBufferAttribute(normal, i + 1)).add(c.fromBufferAttribute(normal, i + 2));
      if (!(b.dot(n) >= 0)) falten++;
      flaechen++;
    }
    if (falten) fehler.push(material + ' Teil ' + nr + ' mit ' + falten + ' Falten');
    g.dispose();
  }
}
assert.ok(flaechen > 0 && rig.display && rig.led);
assert.deepEqual(fehler, []);
console.log('Stream-Technik mit', flaechen, 'Flächen ohne umgeklappte Dreiecke');
