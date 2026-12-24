// BrunnenTV Sport: der ganze Weg auf jeder Insel, dann die echte Szene mit beiden Ansichten des Fahrers.
// Nur die Ausgabe an die Grafikkarte wird ersetzt. Dort prüfen wir, was im Bild wäre.
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { installHud } from './lib/fakedom.mjs';

installHud();
const { nassUniforms } = await import('../src/world/road.js');
const { W, sunUniforms } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { allPasses } = await import('../src/world/kit/brunnenpass.js');
const { places } = await import('../src/map/graph.js');
const { squareOf, brunnenRadius } = await import('../src/world/xxl/plan.js');
const { ISLAND_H } = await import('../src/world/xxl/roadkit.js');
const { TV } = await import('../src/world/xxl/brunnentv.js');
const { SPORT } = await import('../src/game/rubriken.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { laufBahn } = await import('../src/scenes/brunnenlauf.js');
const { tvBegin, tvKamera, tvPlace, tvRun, tvStop, tvTick } = await import('../src/scenes/tv.js');
const { carMatrix, setFov, updateCarMatrix, tmpV, tmpV2 } = await import('../src/main/kameras.js');
const { renderFrame } = await import('../src/main/bild.js');

const { fountains } = createCityKit(W);
const inseln = new Map();
const paesse = allPasses();
const v = new Vector3();
let t;
let fotos = 0;
let bilder = 0;
let fenster;
const noop = () => {};
const scene = new Scene();
const kamera = new PerspectiveCamera();
const wagen = new Group();
scene.add(wagen);
const player = { s: 502, x: 9, yaw: 0.06 };
const game = { player, running: true, tvVisT: () => t, finaleCam: () => null };
// Bei Regen bleibt die Spiegelung des Gegenverkehrs. Nur die des geparkten Tesla verschwindet.
const anderer = new Group();
anderer.position.z = -25;
const verkehr = { formen: noop, group: new Group(), cars: [], oncoming: [{ v: { group: anderer, length: 4, width: 2, height: 1.5 } }] };
const m = {
  game, scene, speech: {}, xxl: { mats: {}, licht: { laternen: () => 0 } }, camera: kamera, carMatrix, updateCarMatrix, tmpV, tmpV2, setFov,
  cockpit: { root: new Group() }, drone: {}, fxState: {}, quality: {}, sky: { far: { render: noop } },
  U: { uPost: {}, uDrops: {} }, windshield: { angles: [0, 0] }, traffic: verkehr, gegen: verkehr,
  tesla: { root: wagen, adam: { vest: { visible: false }, holdMegaphone: noop }, seatMegaphone: noop, setWindow: (k) => (fenster = k), setWipers: noop },
  facecam: { adam: { holdMegaphone: noop } }, adamDo: noop, ALBUM_PIC: { t: 6 }, takeAlbumShot: () => fotos++,
  renderer: {
    domElement: { addEventListener: noop }, shadowMap: {}, setRenderTarget: noop,
    render(obj) {
      if (obj !== scene) return;
      bilder++;
      const sport = game.tv?.rubrik === SPORT;
      if (nassUniforms.uNass.value) {
        const { geometry } = scene.getObjectByName('Spiegelungen');
        assert.equal(geometry.instanceCount, sport ? 1 : 2, 'Falsche Anzahl an Spiegelungen');
        assert.equal(geometry.getAttribute('aOrt').getZ(0), -25, 'Gegenverkehr verschwunden');
      }
      assert.equal(wagen.visible, !sport, 'Tesla im Sportbild oder nachher verschwunden');
      assert.equal(sunUniforms.uWagen.value.w, sport ? 0 : -1, 'Abblendlicht');
    },
  },
};
setSceneContext(m);
for (const p of places) {
  const sq = squareOf({ kind: 'stadt', place: p.i, spotS: 500 });
  const q = { r: sq.r, world: { x: sq.x, y: ISLAND_H, z: sq.stop - sq.s, yaw: sq.heading } };
  const model = fountains.forPlace(paesse.get(p.key), p.key, brunnenRadius(sq));
  const { r } = laufBahn({ ...q, object: model }, 0);
  let rand = 0;
  for (const mesh of model.children) {
    if (!mesh.visible || !mesh.geometry) continue;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix);
      if (v.y > 0.015 && v.y < 1.17) rand = Math.max(rand, Math.hypot(v.x, v.z));
    }
  }
  // Bei „Schöner Brunnen!“ zeigt die Kamera wieder das Becken. Der Lauf hält dafür nicht an.
  for (const walte of [false, true]) {
    game.tv = { rubrik: SPORT };
    tvBegin({ place: p.i, fountain: { ...q, object: model }, n: 2, walte });
    t = TV.call;
    for (const [breite, hoehe] of [[1280, 720], [360, 800]]) {
      window.innerWidth = breite;
      window.innerHeight = hoehe;
      tvPlace(1 / 30);
      const shot = tvKamera(t);
      assert.ok(kamera.position.y - q.world.y <= 2.5, p.key + ': Kamera beim Ruf zu hoch');
      assert.ok(walte ? shot === 'brunnen' : ['schwenk', 'gegenschwenk'].includes(shot), p.key + ': ' + shot);
      kamera.updateMatrixWorld();
      v.set(q.world.x, q.world.y + 0.4, q.world.z).project(kamera);
      assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && Math.abs(v.z) < 1, p.key + ': Becken beim Ruf außerhalb des Bilds');
    }
    tvStop();
  }
  model.userData.unref?.();
  assert.ok(r - rand > 0.27 && sq.r - r > 0.18, p.name + ': zu wenig Platz für Arme oder Schuhe');
  if (!inseln.has(sq.r)) inseln.set(sq.r, { place: p.i, fountain: { ...q, object: model } });
}

for (const [radius, ort] of inseln) {
  for (const view of ['cockpit', 'drone']) {
    m.view = view;
    nassUniforms.uNass.value = view === 'drone' ? 1 : 0;
    window.innerWidth = view === 'cockpit' ? 360 : 1280;
    window.innerHeight = view === 'cockpit' ? 800 : 720;
    m.worldT = 100;
    game.tv = { rubrik: SPORT };
    fenster = fotos = 0;
    tvBegin({ ...ort, n: 2 });
    const figur = tvRun.lauf;
    const arme = ['armL', 'armR'].map((name) => {
      const [arm, ellbogen, hand] = figur.getObjectByName(name).skeleton.bones;
      return { arm, ellbogen, hand, vorher: arm.quaternion.clone() };
    });
    let geschwungen = 0;
    const stand = wagen.position.clone();
    const dreh = wagen.quaternion.clone();
    const start = laufBahn(ort.fountain, 0);
    let winkel = start.a;
    for (let i = 0; i <= 30 * TV.end; i++) {
      t = i / 30;
      m.worldT = 100 + t;
      const pose = tvPlace(1 / 30);
      const { x, y, z } = ort.fountain.world;
      // Der Arm darf beim Durchschwingen und Anheben nicht um die eigene Achse springen.
      // Bei der ersten Fassung drehte er sich in einem Bild um über 80 Grad.
      for (const { arm, ellbogen, vorher } of arme) {
        if (i) assert.ok(arm.quaternion.angleTo(vorher) < 0.39, 'Sprung des Oberarms bei ' + t);
        vorher.copy(arm.quaternion);
        if (t > 1 && t < 14) {
          const winkel = 2 * Math.acos(Math.abs(ellbogen.quaternion.w));
          assert.ok(winkel > 1.15 && winkel < 1.85, 'Ellbogen beim Laufen gestreckt oder zu stark geknickt');
        }
      }
      if (t > 1 && t < 14 && arme[0].arm.rotation.x * arme[1].arm.rotation.x < 0) geschwungen++;
      const pos = figur.position;
      assert.ok(!pose.inside && !pose.megafon && !fenster && figur.parent === scene, 'Falsche Figur oder Kamera');
      assert.ok(wagen.position.equals(stand) && wagen.quaternion.equals(dreh) && player.s === 502 && player.x === 9, 'Wagen versetzt');
      assert.ok(Math.abs(Math.hypot(pos.x - x, pos.z - z) - start.r) < 1e-6 && pos.y >= y, 'Bahn verlassen');
      const a = Math.atan2(pos.x - x, pos.z - z);
      const da = Math.atan2(Math.sin(a - winkel), Math.cos(a - winkel));
      assert.ok(da >= -1e-8 && da < 0.016, 'Sprung auf der Laufbahn');
      winkel += da;
      kamera.updateMatrixWorld();
      if (tvKamera(t) === 'lauf') assert.ok(kamera.position.y - y <= 2.5, 'Die Laufkamera schaut von oben herab');
      if (t < TV.cams.mitte || t >= TV.nomi) for (const h of [0, 1]) {
        v.copy(pos).setY(pos.y + h).project(kamera);
        assert.ok(Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.94 && Math.abs(v.z) < 1, 'Kopf oder Füße außerhalb des Bilds');
      }
      if (i % 15 === 0 || i === 30 * TV.end) renderFrame(false);
    }
    assert.ok(Math.abs(winkel - start.a - 2 * Math.PI) < 1e-6, 'keine ganze Runde bei ' + radius);
    assert.ok(geschwungen > 200, 'Arme schwingen nicht gegengleich');
    assert.ok(arme[0].hand.getWorldPosition(v).y > figur.position.y + 0.63, 'Zum Gruß bleibt die Hand unten');
    assert.equal(fotos, 1);
    assert.equal(tvKamera(TV.cams.mitte - 0.01), 'lauf');
    assert.equal(tvKamera(TV.nomi), 'lauf');
    game.tv = null;
    tvTick();
    assert.ok(!figur.parent && !tvRun.lauf && !tvRun.on);
    renderFrame(false);
  }
}
// Ein Abbruch räumt sofort auf, bei der nächsten normalen Folge ist die Kamera wieder am Fenster.
m.view = 'drone';
const ort = inseln.values().next().value;
game.tv = { rubrik: SPORT };
tvBegin({ ...ort, n: 3 });
const alt = tvRun.lauf;
tvStop();
game.tv = { rubrik: null };
tvBegin({ ...ort, n: 4 });
t = 2;
tvPlace(1 / 30);
renderFrame(false);
assert.ok(!alt.parent && !tvRun.lauf && fenster > 0);
tvStop();
console.log('BrunnenTV Sport geprüft an', places.length, 'Orten mit', inseln.size, 'Inselgrößen und', bilder, 'Weltbildern');
