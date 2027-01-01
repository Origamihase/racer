// Freie Fassaden an der Strecke (#532). Von der Straße und vom Platz aus auf die
// fertigen Flächen sehen. Was eine Wand oder Säule verdeckt, zählt nicht.
import assert from 'node:assert/strict';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { landmarks } = createCityKit(W);
const material = new MeshBasicMaterial();

function front(name, fern, punkt, richtung) {
  const geo = landmarks.geo(name, fern);
  const teile = [geo.fixed, geo.gloss].map(g => new Mesh(g, material));
  const strahl = new Raycaster();
  return (x, y) => {
    strahl.set(punkt(x, y), richtung);
    const treffer = strahl.intersectObjects(teile)[0];
    assert.ok(treffer, name + ' offen bei ' + [x, y]);
    return { glas: treffer.object.geometry === geo.gloss, ab: treffer.distance };
  };
}

for (const fern of [false, true]) {
  const west = front('stephansdom', fern, (x, y) => new Vector3(-40, 0.62 * y, 0.62 * (x - 40)), new Vector3(1, 0, 0));
  const tor = west(0.7, 3);
  assert.ok(tor.glas && west(3.8, 11).ab - tor.ab > 0.5, 'Wien ohne vortretendes Riesentor');
  assert.ok(west(0.6, 12).glas && west(0.6, 22).glas && !west(3, 22).glas, 'Wien ohne hohes Fenster über dem Tor');
  for (const x of [-7.5, 7.5]) {
    assert.ok(west(x, 11.6).glas && !west(x, 13.7).glas, 'Rundfenster am Heidenturm fehlt');
    for (let i = 0; i < 4; i++) {
      const y = 31 + 3.5 * i;
      assert.ok(west(x, y).glas && !west(x, y + 2.25).glas, 'Heidenturm ohne gestaffelte Öffnungen');
    }
  }

  // Mainz, von Westen auf die beiden Enden und die Mitte der Galerie.
  const chor = front('mainzerDom', fern, (z, y) => new Vector3(-60, 0.8 * y, 0.8 * (z - 25.5)), new Vector3(1, 0, 0));
  for (const z of [-5.63, -0.85, 0.85, 8.49]) {
    assert.ok(chor(z, 22.8).glas && !chor(z, 20).glas, 'Mainz ohne Bogenreihe unter dem Chordach');
  }
  assert.ok(!chor(-8.49, 22.8).glas, 'Mainz mit verdeckten Bögen auf der Rückseite');
  assert.ok(chor(0.7, 32.4).glas && !chor(2.6, 32.4).glas, 'Mainz ohne Rosette im Westgiebel');

  // Die Wandvorlagen zwischen den hohen Fenstern des Langhauses müssen sich
  // auch aus der Ferne um mindestens 6 cm vom Glas abheben (wandflaechen).
  const schiff = front('mainzerDom', fern, (x, y) => new Vector3(x * 0.8, y * 0.8, 0), new Vector3(0, 0, -1));
  for (const x of [-14, -7, 0, 7, 14]) {
    const fenster = schiff(x, 22);
    assert.ok(fenster.glas, 'Mainz ohne Obergadenfenster bei ' + x);
    for (const dx of [-3.5, 3.5]) {
      assert.ok(fenster.ab - schiff(x + dx, 22).ab >= 0.06, 'Mainz ohne erkennbare Wandvorlage bei ' + (x + dx));
    }
  }

  const limmat = front('grossmuenster', fern, (x, y) => new Vector3(x, y, 0), new Vector3(0, 0, -1));
  for (const s of [-1, 1]) {
    const seite = front('grossmuenster', fern, (z, y) => new Vector3(s * 30, y, z - 43), new Vector3(-s, 0, 0));
    const turm = (x, y) => limmat(s * 6.5 + x, y);
    for (const blick of [turm, seite]) {
      for (const y of [26, 30.75, 32.3]) assert.ok(blick(0.9, y).glas && !blick(2.3, y).glas, 'Zürich ohne Bogenfenster');
      assert.ok(blick(0.65, 29.8).ab < blick(0.65, 32.3).ab - 0.15, 'Zürich ohne Gesims');
    }
  }

  const platz = front('helsinkiDom', fern, (x, y) => new Vector3(x, y, 0), new Vector3(0, 0, -1));
  assert.ok(!platz(0.45, 10).glas && platz(0.45, 13.1).glas, 'Helsinki ohne Tür und Oberlicht');
  for (const x of [-13.7, 13.7]) {
    assert.ok(platz(x, 9.5).glas && platz(x, 15).glas, 'Helsinki ohne beide Fensterreihen');
    assert.ok(platz(x, 12.85).ab < platz(x, 15).ab - 0.25, 'Gesims zwischen den Fenstern fehlt');
  }
  // Im Tambour sitzt das Zifferblatt über dem mittleren Fenster. Auf beiden
  // Seiten daneben ist ein kleines Oberfenster anstelle einer zweiten Uhr.
  const uhr = platz(0.45, 35.5);
  assert.ok(!uhr.glas && uhr.ab > 41.4 && uhr.ab < 41.6 && platz(0.45, 30).glas, 'Uhr oder Fenster von einer Säule verdeckt');
  for (const x of [-3.45, 3.45]) assert.ok(platz(x, 35.5).glas, 'Oberfenster neben der Uhr fehlt');
  // Gegenprobe an der geschlossenen Mauer neben dem Fenster.
  assert.ok(!platz(14.9, 15).glas && !west(9.5, 11.6).glas, 'Stein fälschlich als Fenster erkannt');
}
console.log('Domfronten in Wien, Mainz, Zürich und Helsinki nah und fern geprüft');
