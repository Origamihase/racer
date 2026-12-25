// Die Rippen müssen auf den wirklichen Ringen von Flaschendeckel und Mütze ankommen.
// Bei 40 Rippen auf 40 Ecken traf jede Ecke einen Wellenberg. Die Mütze blieb glatt.
import assert from 'node:assert/strict';
import { CUPS } from '../src/cockpit/cabin.js';
import { buildProps } from '../src/cockpit/props.js';

const s = { shadow: [], gloss: [], label: [], satin: [], perf: [], plush: [] };
// Flacher Sitz mit der Mütze im Ursprung. Die Drehung um y ändert die Radien nicht.
buildProps(s, { x: -0.07, y: 0, z: -0.13, tilt: 0 });

function pruefe(name, g, n, x = 0, z = 0) {
  const { position: p } = g.attributes;
  const ringe = new Map();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (!ringe.has(y)) ringe.set(y, new Map());
    const dx = p.getX(i) - x;
    const dz = p.getZ(i) - z;
    // Nach dem Zusammenlegen gehört jeder Punkt zu mehreren Dreiecken.
    const winkel = Math.round(Math.atan2(dx, dz) * 1e4);
    ringe.get(y).set(winkel, Math.hypot(dx, dz));
  }
  // Auf dem breitesten Ring müssen alle Rippen gleich hoch und voneinander getrennt sein.
  const breite = (ring) => Math.max(...ring.values());
  const ring = Array.from(ringe.values()).sort((a, b) => breite(b) - breite(a))[0];
  const r = Array.from(ring).sort((a, b) => a[0] - b[0]).map((paar) => paar[1]);
  const hoch = Math.max(...r);
  const tief = Math.min(...r);
  assert.ok(hoch - tief > 0.0002, name + ' ist glatt');
  assert.equal(r.length, 4 * n, name + ' braucht vier Punkte je Welle');
  const anfang = r.indexOf(hoch);
  for (let i = 0; i < r.length; i++) {
    const soll = i % 2 ? (hoch + tief) / 2 : i % 4 ? tief : hoch;
    assert.ok(Math.abs(r[(anfang + i) % r.length] - soll) < 1e-6, name + ' hat ungleichmäßige Rippen');
  }
}

pruefe('Kuppel', s.plush[0], 10);
pruefe('Bündchen', s.plush[1], 10);
pruefe('Deckel', s.gloss[1], 9, CUPS[0].x, CUPS[0].z);
console.log('Mitbringsel im Cockpit geprüft, Rippen an Mütze und Deckel');
