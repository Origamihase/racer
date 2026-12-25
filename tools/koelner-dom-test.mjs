// Vom Bahnhof und vom Rhein ist auch die Rückseite im Blick. Beide
// Darstellungen brauchen einen Chor hinter dem Langhaus und drei Portale.
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { flaechen, flimmern } from './lib/ebenen.mjs';
import { W, QUADER, GROSS, weichheit, istAngestrahlt } from '../src/curve.js';
import { createLandmarkKit } from '../src/world/kit/landmarks.js';

installDom();
const kit = createLandmarkKit(W);
for (const fern of [false, true]) {
  const geo = kit.geo('koelnerDom', fern);
  const { w, d, h, tris } = geo.info;
  const form = fern ? 'Fernform' : 'Nahform';
  assert.deepEqual([w, d, h], [86, 128, 134]);
  assert.ok(tris <= (fern ? 3000 : 9000), form + ' hat ' + tris + ' Dreiecke');
  // Von schräg hinten flimmerte die Decke des ersten Geschosses im Gesims.
  const konflikt = flimmern(flaechen(geo), [[-90, 70, -200], [50, 34, 73]]);
  assert.equal(konflikt.px, 0, form + ' mit überlagerten Flächen bei ' + konflikt.wo);
  const teile = Object.values(geo).filter((g) => g?.isBufferGeometry).map((g) => new Mesh(g));
  assert.equal(teile.length, 2, 'Stein und Glas genügen');
  const { position: p, cwForm: f } = geo.fixed.attributes;
  const stein = new Set();
  for (let i = 0; i < p.count; i++) {
    assert.ok(p.getZ(i) >= -d && p.getZ(i) <= 0.001 && Math.abs(p.getX(i)) <= w / 2 && p.getY(i) <= h);
    if (weichheit(f.getX(i)) === QUADER + GROSS && istAngestrahlt(f.getX(i)) && p.getY(i) > 40) {
      stein.add(Math.sign(p.getX(i)));
    }
  }
  assert.ok(stein.has(-1) && stein.has(1), form + ' ohne angestrahltes Quadermauerwerk an beiden Türmen');
  const tiefe = (x, y, hinten = false) => {
    const auge = new Vector3(x, y, hinten ? -175 : 10).multiplyScalar(0.85);
    const treffer = new Raycaster(auge, new Vector3(0, 0, hinten ? 1 : -1)).intersectObjects(teile)[0];
    assert.ok(treffer, form + ' hat eine Lücke bei ' + x + ', ' + y);
    return treffer.distance;
  };
  assert.ok(tiefe(10, 28, true) - tiefe(0, 28, true) > 2, form + ' ohne vorspringenden Chor');
  for (const x of [-17.5, 0, 17.5]) {
    assert.ok(tiefe(x + 1, 5) - tiefe(x + 3.9, 5) > 0.8, form + ' ohne Portal bei ' + x);
  }
  console.log(form + ' mit ' + tris + ' Dreiecken, drei Portalen und Chor');
}
