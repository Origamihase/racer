// Vom Domplatz müssen in beiden Formen die Gewölbe unter dem Chor,
// die beiden Turmgruppen und ihr Mauerwerk im Licht bleiben.
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';
import { W, QUADER, GROSS, weichheit, istAngestrahlt } from '../src/curve.js';
import { createLandmarkKit } from '../src/world/kit/landmarks.js';

installDom();
const kit = createLandmarkKit(W);
for (const fern of [false, true]) {
  const geo = kit.geo('erfurterDomberg', fern);
  const { w, d, h, tris } = geo.info;
  const form = fern ? 'Fernform' : 'Nahform';
  assert.deepEqual([w, d, h], [105.6, 80, 65.6]);
  assert.ok(tris <= (fern ? 3000 : 9000), form + ' hat ' + tris + ' Dreiecke');
  const teile = Object.values(geo).filter((g) => g?.isBufferGeometry).map((g) => new Mesh(g));
  assert.equal(teile.length, 2, 'Stein und Glas genügen');
  const { position: p, cwForm: f } = geo.fixed.attributes;
  const spitzen = new Set();
  const mauer = new Set();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    if (p.getY(i) > 49 && Math.abs(x) > 5) spitzen.add(Math.round(x));
    if (weichheit(f.getX(i)) === QUADER + GROSS && istAngestrahlt(f.getX(i))) mauer.add(Math.sign(x));
  }
  assert.ok(mauer.has(-1) && mauer.has(1), form + ' ohne angestrahltes Quadermauerwerk an beiden Kirchen');
  // Ein Strahl durch die Spitze jeder der sechs Hauben muss oberhalb der Dächer treffen.
  const abstand = (x, y) => {
    const auge = new Vector3(x, y, 10).multiplyScalar(0.8);
    const treffer = new Raycaster(auge, new Vector3(0, 0, -1)).intersectObjects(teile)[0];
    assert.ok(treffer, form + ' hat eine Lücke bei ' + x + ', ' + y);
    return treffer.distance;
  };
  for (const x of [-36, -26, -16, 20, 30, 40]) {
    assert.ok(spitzen.has(Math.round(x * 0.8)));
    abstand(x, 62);
  }
  // Von außen muss an der Stirn und an beiden Seiten des Chors zuerst
  // Glas kommen. Nach innen gerichtete Scheiben liegen hinter der Wand.
  for (const s of [-1, 0, 1]) {
    const auge = (s ? new Vector3(-26 + s * 18, 30, -17.4) : new Vector3(-25.4, 30, 0)).multiplyScalar(0.8);
    const strahl = new Raycaster(auge, new Vector3(-s, 0, s ? 0 : -1));
    assert.ok(strahl.intersectObjects(teile)[0]?.object.geometry === geo.gloss, form + ' ohne äußeres Chorfenster ' + s);
  }
  for (const x of [-43, -33, -23, -13]) {
    assert.ok(abstand(x, 8) - abstand(x + 5, 8) > 2, form + ' ohne tiefe Arkade bei ' + x);
  }
  console.log(form + ' mit ' + tris + ' Dreiecken, sechs Helmen und vier Gewölben');
}
