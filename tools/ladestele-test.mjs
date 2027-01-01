// Stele am Ladepark (#532). Von beiden Seiten eine lesbare Tafel, auch bei Linksverkehr.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { messleinwand } from './lib/messleinwand.mjs';
import { places, linksIn } from '../src/map/graph.js';
import { schriftSpiegeln, schriftZahl } from '../src/schrift.js';
import { Signs, tafelMass } from '../src/world/xxl/signs.js';

globalThis.document = {
  createElement() {
    const c = messleinwand();
    c.felder = [];
    c.getContext('2d').rect = (...r) => c.felder.push(r);
    return c;
  },
};

const signs = new Signs({ scenery: { mats: { steel: new THREE.MeshBasicMaterial() } } });
const vorher = schriftZahl();
let links = 0;
for (const p of places) {
  const e = { kind: 'ladestele', s: 0, x: 0, place: p.i, texts: ['Ladesäule', 'Einfahrt'] };
  const teil = signs.build(e);
  const schild = teil.group.children[0];
  const { w, y, h } = tafelMass(e);
  assert.equal(schriftZahl(), vorher + 1);
  assert.equal(schild.geometry.groups.length, 2);
  // Auch in der Mitte darf der Pfosten die Schrift nicht verdecken.
  for (const z of [1, -1]) for (const u of [0.2, 0.5, 0.8]) for (const v of [0.1, 0.7]) {
    const blick = new THREE.Raycaster(new THREE.Vector3(z * (u - 0.5) * w, y + v * h, z), new THREE.Vector3(0, 0, -z));
    const [treffer] = blick.intersectObject(schild);
    assert.ok(schild.material[treffer?.face.materialIndex] === teil.mat, p.key + (z > 0 ? ' vorn' : ' hinten'));
    assert.ok(Math.abs(treffer.uv.x - u) < 1e-6 && Math.abs(treffer.uv.y - v) < 1e-6, p.key + ' Spiegelschrift');
  }
  if (linksIn(p.cc)) {
    links++;
    const tex = teil.mat.map;
    const bild = tex.image;
    schriftSpiegeln(true);
    // Die Welt spiegelt sich. Das Gegenstück auf der Leinwand muss beide Schriftzüge erfassen,
    // aber die Pfeilspitze unten rechts muss außerhalb bleiben, sonst geht es wieder nach rechts.
    const erfasst = (x, y) => tex.image.felder.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
    assert.equal(bild.texte.length, 2);
    for (const { kasten: [x0, y0, x1, y1] } of bild.texte) assert.ok(erfasst(x0, y0) && erfasst(x1, y1), p.key + ' Schrift');
    const x = 0.75 * bild.width, y = bild.height - bild.width / 3;
    assert.deepEqual(bild.farbeBei(x, y), [255, 255, 255], p.key + ' weiße Pfeilspitze fehlt');
    assert.ok(!erfasst(x, y), p.key + ' Pfeil zeigt von der Einfahrt weg');
    schriftSpiegeln(false);
    assert.ok(tex.image === bild);
  }
  signs.drop(teil);
  assert.equal(schriftZahl(), vorher);
}
assert.ok(links > 0);
console.log(`Ladestelen in ${places.length} Orten beidseitig geprüft, davon ${links} im Linksverkehr`);
