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
const { linksIn, SPIEGEL } = await import('../src/map/linksverkehr.js');
const { WAY } = await import('../src/game/parts/ziel.js');
const { J, PROFILES } = await import('../src/game/trip.js');
const { squareOf, squareXmin, ZIEL_FENSTER, brunnenRadius } = await import('../src/world/xxl/plan.js');
const { ISLAND_H } = await import('../src/world/xxl/roadkit.js');
const { TV, dollyFor, shotPose } = await import('../src/world/xxl/brunnentv.js');
const { SPORT } = await import('../src/game/rubriken.js');
const { setSceneContext } = await import('../src/scenes/context.js');
const { laufBahn, laufKamera } = await import('../src/scenes/brunnenlauf.js');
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
// Im Sportbild sieht man Fahrer und Wagen getrennt. Auch im Regen steht der leere Tesla am Haltepunkt.
const fahrer = new Group();
wagen.add(fahrer);
const anderer = new Group();
anderer.position.z = -25;
const verkehr = { formen: noop, group: new Group(), cars: [], oncoming: [{ v: { group: anderer, length: 4, width: 2, height: 1.5 } }] };
const m = {
  game, scene, speech: {}, xxl: { mats: {}, licht: { laternen: () => 0 } }, camera: kamera, carMatrix, updateCarMatrix, tmpV, tmpV2, setFov,
  cockpit: { root: new Group() }, drone: {}, fxState: {}, quality: {}, sky: { far: { render: noop } },
  U: { uPost: {}, uDrops: {} }, windshield: { angles: [0, 0] }, traffic: verkehr, gegen: verkehr,
  tesla: { root: wagen, adam: { root: fahrer, vest: { visible: false }, holdMegaphone: noop }, seatMegaphone: noop, setWindow: (k) => (fenster = k), setWipers: noop },
  facecam: { adam: { holdMegaphone: noop } }, adamDo: noop, ALBUM_PIC: { t: 6 }, takeAlbumShot: () => fotos++,
  renderer: {
    domElement: { addEventListener: noop }, shadowMap: {}, setRenderTarget: noop,
    render(obj) {
      if (obj !== scene) return;
      bilder++;
      const sport = game.tv?.rubrik === SPORT;
      if (nassUniforms.uNass.value) {
        const { geometry } = scene.getObjectByName('Spiegelungen');
        assert.equal(geometry.instanceCount, 2, 'Falsche Anzahl an Spiegelungen');
        assert.equal(geometry.getAttribute('aOrt').getZ(0), -25, 'Gegenverkehr verschwunden');
      }
      assert.ok(wagen.visible, 'Tesla im Außenbild verschwunden');
      assert.equal(fahrer.visible, !sport, 'Mini Adam sitzt während des Laufs im Tesla oder fehlt danach');
      assert.equal(sunUniforms.uWagen.value.w, -1, 'Abblendlicht');
    },
  },
};
setSceneContext(m);
// Alle Orte mit ihrem eigenen Brunnen und den äußeren zulässigen Haltepunkten. Die Spiegelung
// im Linksverkehr ändert weder die Abstände noch die Bahn in den Koordinaten der Straße.
const messung = { kamera: Infinity, laeufer: Infinity, links: 0, bilder: 0 };
function runde(p, sq, q, model) {
  const links = linksIn(p.cc);
  if (links) messung.links++;
  wagen.scale.x = links ? -1 : 1;
  const alt = q.world.z;
  const punkt = new Vector3();
  const vorher = new Vector3();
  const pos = new Vector3();
  const delta = new Vector3();
  const blick = kamera.quaternion.clone();
  const abstand = (x, z, halb, lang) => Math.hypot(Math.max(0, Math.abs(x) - halb), Math.max(0, Math.abs(z) - lang));
  const quelle = { ...q, object: model };
  for (const dz of [-WAY.before, 0, ZIEL_FENSTER.after]) {
    const spur = dz < -ZIEL_FENSTER.before ? WAY.lane : ZIEL_FENSTER.lane;
    const innen = Math.max(J.L0 - spur, squareXmin(sq, sq.stop + dz, PROFILES.stadt.xmin));
    q.world.z = alt + dz;
    for (const x of [innen, J.L0, Math.min(J.L0 + spur, PROFILES.stadt.xmax)]) {
      player.x = x;
      player.yaw = dz === 0 ? 0 : Math.sign(dz) * 0.06;
      m.updateCarMatrix();
      const invers = carMatrix.clone().invert();
      const wo = p.key + ' bei ' + x + ' m, Halt ' + dz;
      let folge = 0;
      for (let i = 0; i <= 15 * TV.end; i++) {
        const u = i / 15;
        const { r, a } = laufBahn(quelle, u);
        pos.set(sq.x + r * Math.sin(a), ISLAND_H, q.world.z + r * Math.cos(a));
        punkt.copy(pos).applyMatrix4(invers);
        const frei = abstand(punkt.x, punkt.z, 0.95, 2.4);
        messung.laeufer = Math.min(messung.laeufer, frei);
        assert.ok(frei > 0.14, wo + ': Läufer am Wagen bei ' + u);
        // Während des Rufs ist die eigene Brunnenkamera dran (unten gesondert geprüft).
        if (u >= TV.cams.mitte && u < TV.nomi) {
          folge = 0;
          continue;
        }
        laufKamera(q.world, pos, a, u);
        const auge = kamera.position;
        const k = v.copy(auge).applyMatrix4(invers);
        const platz = abstand(k.x, k.z, 1.12, 2.45);
        messung.bilder++;
        messung.kamera = Math.min(messung.kamera, platz);
        assert.ok(platz > 0.1, wo + ': Kamera am Wagen bei ' + u);
        // Liegen beide Endpunkte auf derselben Seite, liegt auch der ganze Blickstrahl außerhalb.
        assert.ok(Math.max(k.x, punkt.x) < -0.95 || Math.min(k.z, punkt.z) > 2.4 || Math.max(k.z, punkt.z) < -2.4, wo + ': Wagen im Blick bei ' + u);
        assert.ok(Math.hypot(auge.x - sq.x, auge.z - q.world.z) > brunnenRadius(sq), wo + ': Kamera im Brunnen bei ' + u);
        if (folge) {
          assert.ok(v.subVectors(auge, vorher).length() < 0.4 && blick.angleTo(kamera.quaternion) < 0.08, wo + ': Kamerasprung bei ' + u);
          if (folge > 1) assert.ok(v.distanceTo(delta) < 0.09, wo + ': Ruck bei ' + u);
          delta.copy(v);
        }
        folge++;
        vorher.copy(auge);
        blick.copy(kamera.quaternion);
      }
    }
  }
  q.world.z = alt;
  Object.assign(player, { x: 9, yaw: 0.06 });
}
for (const p of places) {
  const sq = squareOf({ kind: 'stadt', place: p.i, spotS: 500 });
  const q = { r: sq.r, world: { x: sq.x, y: ISLAND_H, z: sq.stop - sq.s, yaw: sq.heading } };
  const model = fountains.forPlace(paesse.get(p.key), p.key, brunnenRadius(sq));
  const { r } = laufBahn({ ...q, object: model }, 0);
  runde(p, sq, q, model);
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
      // Die Fahrt während des Rufs ist im Wagenrahmen geplant, hochkant mit größerem Abstand.
      for (let i = 0; i < (TV.nomi - TV.cams.mitte) * 30; i++) {
        const u = TV.cams.mitte + i / 30;
        const fahrt = tvRun.shots[tvKamera(u)];
        const { pos: [x, , z] } = shotPose(fahrt, u, tvRun.pose, dollyFor(breite / hoehe, fahrt.dolly));
        assert.ok(Math.abs(x) > 1.12 || Math.abs(z) > 2.45, p.key + ': Rufkamera im Wagen bei ' + u);
      }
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

assert.ok(messung.links > 0 && messung.bilder > 0);
console.log('Sportkamera', messung);
// Im Linksverkehr spiegelt das Bild die Welt (world/spiegel.js). Dort muss die Figur selbst gespiegelt sein, sonst steht „LIVE“
// auf T-Shirt, Kappe und Mikrofon in Spiegelschrift da (Fehlersuche 29.12.2026: Tokio, Osaka, Kapstadt und Malta).
// Bahn, Kamera und Haltung bleiben dieselben: Das Mikrofon ist auf der Seite des Brunnens, die freie Hand bei der Kamera.
let wo;
for (const [radius, ort] of inseln) {
  for (const [view, links] of [['cockpit', false], ['drone', false], ['drone', true], ['cockpit', true], ['cockpit', false]]) {
    SPIEGEL.on = links;
    wagen.scale.x = links ? -1 : 1;
    m.view = view;
    nassUniforms.uNass.value = view === 'drone' ? 1 : 0;
    window.innerWidth = view === 'cockpit' ? 360 : 1280;
    window.innerHeight = view === 'cockpit' ? 800 : 720;
    m.worldT = 100;
    game.tv = { rubrik: SPORT };
    fenster = fotos = 0;
    tvBegin({ ...ort, n: 2 });
    const figur = tvRun.lauf;
    // (die freie Hand zuerst)
    const arme = (links ? ['armR', 'armL'] : ['armL', 'armR']).map((name) => {
      const netz = figur.getObjectByName(name);
      const [arm, ellbogen, hand] = netz.skeleton.bones;
      return { netz, arm, ellbogen, hand, vorher: arm.quaternion.clone() };
    });
    const faust = arme[0].netz.geometry;
    const fuesse = (links ? ['legR', 'legL'] : ['legL', 'legR']).map((name) => figur.getObjectByName(name).parent);
    const [stellen, sonst] = [[], links ? wo : null];
    const mikro = figur.getObjectByName('mic');
    assert.ok(mikro.visible && mikro.parent === arme[1].hand, 'Mikrofon fehlt in der Hand');
    const windschutz = new Vector3();
    const blick = new Vector3();
    const kopf = figur.getObjectByName('headMesh');
    const gesicht = new Vector3();
    const gruss = new Vector3();
    let geschwungen = 0;
    const stand = wagen.position.clone();
    const dreh = wagen.quaternion.clone();
    const start = laufBahn(ort.fountain, 0);
    let winkel = start.a;
    for (let i = 0; i <= 30 * TV.end; i++) {
      t = i / 30;
      m.worldT = 100 + t;
      if (!i) m.fxState.fade = 0;
      const pose = tvPlace(1 / 30);
      if (!i) assert.equal(m.fxState.fade, 1, 'Sport beginnt mit einer eigenen Blende');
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
      mikro.updateWorldMatrix(true, false);
      const mat = mikro.matrixWorld;
      kopf.updateWorldMatrix(true, false);
      for (const teil of [mikro, kopf]) assert.equal(Math.sign(teil.matrixWorld.determinant()), links ? -1 : 1, 'LIVE steht im Bild in Spiegelschrift, Linksverkehr: ' + links);
      windschutz.set(0, 0.122, 0).applyMatrix4(mat);
      assert.ok(v.set(0, 1, 0).transformDirection(mat).y > 0.77, 'Mikrofon kippt beim Laufen');
      assert.ok(kopf.getWorldPosition(v).distanceTo(windschutz) > 0.21, 'Mikrofon vor dem Gesicht');
      // Hände, Beine und Mikrofon sind im Linksverkehr in jedem Bild genau da, wo sie sonst sind
      stellen.push(...[arme[0].hand, arme[1].hand, mikro, ...fuesse].map((o) => (o.updateWorldMatrix(true, false), o.localToWorld(new Vector3(0, -0.1, 0)))), v.set(0, 0, 1).transformDirection(mat).clone());
      if (sonst) for (let k = stellen.length - 6; k < stellen.length; k++) assert.ok(stellen[k].distanceTo(sonst[k]) < 1e-6, 'Im Linksverkehr läuft er anders bei ' + t);
      if (tvKamera(t) === 'lauf') {
        assert.ok(kamera.position.y - y <= 2.5, 'Die Laufkamera schaut von oben herab');
        if (t > TV.nomi + 0.8) {
          assert.ok(arme[0].netz.geometry !== faust && arme[1].netz.geometry !== arme[0].netz.geometry, 'Er winkt mit der Faust');
          kopf.getWorldPosition(gesicht).project(kamera);
          arme[0].hand.getWorldPosition(gruss).project(kamera);
          assert.ok(gruss.x < gesicht.x - 0.08 && gruss.x > -1, 'Winkende Hand hinter dem Kopf oder neben dem Bild');
        }
        blick.subVectors(kamera.position, windschutz).normalize();
        assert.ok(v.set(0, 0, 1).transformDirection(mat).dot(blick) > 0.48, 'LIVE dreht sich aus dem Bild');
      }
      if (t < TV.cams.mitte || t >= TV.nomi) for (const h of [0, 1]) {
        v.copy(pos).setY(pos.y + h).project(kamera);
        assert.ok(Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.94 && Math.abs(v.z) < 1, 'Kopf oder Füße außerhalb des Bilds');
      }
      if (i % 15 === 0 || i === 30 * TV.end) renderFrame(false);
    }
    assert.ok(Math.abs(winkel - start.a - 2 * Math.PI) < 1e-6, 'keine ganze Runde bei ' + radius);
    assert.ok(geschwungen > 200, 'Arme schwingen nicht gegengleich');
    assert.ok(arme[0].hand.getWorldPosition(v).y > figur.position.y + 0.63, 'Zum Gruß bleibt die Hand unten');
    wo = stellen;
    assert.equal(fotos, 1);
    assert.equal(tvKamera(TV.cams.mitte - 0.01), 'lauf');
    assert.equal(tvKamera(TV.nomi), 'lauf');
    assert.equal(m.fxState.fade, 1, 'Das letzte Bild von BrunnenTV Sport ist schwarz');
    game.tv = null;
    tvTick();
    assert.equal(m.fxState.fade, 0, 'Nach dem Lauf bleibt die Blende schwarz');
    assert.ok(!figur.parent && !tvRun.lauf && !tvRun.on && fahrer.visible);
    renderFrame(false);
  }
}
assert.ok(!SPIEGEL.on && wagen.scale.x === 1);
// Ein Abbruch räumt sofort auf, bei der nächsten normalen Folge ist die Kamera wieder am Fenster.
m.view = 'drone';
const ort = inseln.values().next().value;
game.tv = { rubrik: SPORT };
tvBegin({ ...ort, n: 3 });
const alt = tvRun.lauf;
assert.ok(!fahrer.visible);
m.fxState.fade = 1;
tvStop();
assert.equal(m.fxState.fade, 0, 'Auch der Abbruch muss die Blende zurücksetzen');
assert.ok(fahrer.visible);
game.tv = { rubrik: null };
tvBegin({ ...ort, n: 4 });
t = 0;
m.fxState.fade = 1;
tvPlace(1 / 30);
assert.equal(m.fxState.fade, 0, 'Eine normale Folge beginnt hell');
t = 2;
tvPlace(1 / 30);
renderFrame(false);
assert.ok(!alt.parent && !tvRun.lauf && fenster > 0);
tvStop();
console.log('BrunnenTV Sport geprüft an', places.length, 'Orten mit', inseln.size, 'Inselgrößen und', bilder, 'Weltbildern');
