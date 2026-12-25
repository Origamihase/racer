// Blick auf das Völkerschlachtdenkmal. Beide Entfernungen müssen dieselben
// Blickachsen und dieselben vier zurückliegenden Bogenfenster haben.
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { W, QUADER, GROSS, weichheit, istAngestrahlt } from '../src/curve.js';
import { createLandmarkKit } from '../src/world/kit/landmarks.js';

installDom();
const kit = createLandmarkKit(W);
for (const fern of [false, true]) {
  const geo = kit.geo('voelkerschlachtdenkmal', fern);
  const { w, d, h, tris } = geo.info;
  const form = fern ? 'Fernform' : 'Nahform';
  assert.deepEqual([w, d, h], [99, 109, 65.3]);
  assert.ok(tris <= (fern ? 3000 : 9000), form + ' hat ' + tris + ' Dreiecke');
  const teile = Object.values(geo).filter((g) => g?.isBufferGeometry).map((g) => new Mesh(g));
  assert.equal(teile.length, 3, 'Stein, Glas und Becken genügen');
  assert.ok(geo.water && geo.gloss && geo.fixed);
  const { position: p, cwForm: f } = geo.fixed.attributes;
  const mittelpunkt = new Vector3(0, 0, -99 * 0.8);
  const kranz = new Set();
  let quader = 0;
  let licht = 0;
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = new Vector3().fromBufferAttribute(p, i).sub(mittelpunkt).multiplyScalar(1.25);
    if (weichheit(f.getX(i)) === QUADER + GROSS) {
      quader++;
      if (istAngestrahlt(f.getX(i))) licht++;
    }
    // Über den Schultern müssen die Köpfe aller zwölf Wächter frei stehen.
    if (y > 73 && y < 78 && Math.hypot(x, z) > 16.5) kranz.add(Math.round((Math.atan2(x, z) / Math.PI + 1) * 12));
  }
  assert.ok(quader > 20 && licht > 20, form + ' ohne angestrahltes Quadermauerwerk');
  assert.equal(kranz.size, 12, form + ' ohne zwölf Köpfe');
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const richtung = new Vector3(-Math.sin(a), 0, -Math.cos(a));
    const abstand = (x) => {
      const auge = new Vector3(x, 34, 50).applyAxisAngle(new Vector3(0, 1, 0), a).multiplyScalar(0.8).add(mittelpunkt);
      const treffer = new Raycaster(auge, richtung).intersectObjects(teile)[0];
      assert.ok(treffer, form + ' fehlt auf Seite ' + i);
      return treffer.distance;
    };
    assert.ok(abstand(4) - abstand(16) > 1, form + ' ohne Nische auf Seite ' + i);
  }
  console.log(form + ' mit ' + tris + ' Dreiecken, vier Nischen und zwölf Wächtern');
}
