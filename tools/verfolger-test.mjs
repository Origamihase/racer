// #541 – Mini Adam schert vor einen Lkw ein. Echte Lenkung, KI und Verfolgerdrohne.
// Eine Hüllbox als Zeuge, auch für den ersten Blick nach dem Zuschalten der Drohne.
import assert from 'node:assert/strict';
import { Box3, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Ray, Triangle, Vector3 } from 'three';
import { buehne, KMH, LANE, masse } from './lib/verkehrslabor.mjs';
import { Player } from '../src/game/player.js';
import { setSceneContext } from '../src/scenes/context.js';
import { drone, placeDrone, resetKameras, updateCarMatrix } from '../src/main/kameras.js';
import { nachVerfolgerbild, vorVerfolgerbild } from '../src/camera/verfolger.js';

globalThis.window = { innerWidth: 1920, innerHeight: 1080 };
let bilder = 0;
let fahrten = 0;
let ueber = 0;
let weich = 0;
let verdeckt = 0;
let spitze = 0;
const achse = new Vector3(0, 1, 0);
const ecken = [];
for (const x of [-0.93, 0.93]) for (const y of [0, 1.44]) for (const z of [-2.345, 2.345]) ecken.push(new Vector3(x, y, z));

function fahrt(hz, art, richtung, ab, an, lenken) {
  const fall = [hz, art, richtung, ab, an, lenken].join(' / ');
  const p = new Player();
  p.reset({ vmax: 0, boost: 0, bremse: 0 });
  const spur = richtung === 1 ? 3 : 2;
  const dt = 1 / hz;
  Object.assign(p, { s: 8500, x: LANE(spur - richtung), speed: 80 * KMH });
  const b = buehne({ keim: 3, spieler: p, env: { difficulty: 1, leftOpen: false, rain: 0 } });
  const camera = new PerspectiveCamera(50, 16 / 9, 0.5, 3200);
  const tesla = { root: new Group() };
  const ctx = { game: { player: p }, traffic: b.tr, verfolger: true, tesla, camera, cockpit: { root: new Group(), shake: 0 } };
  setSceneContext(ctx);
  resetKameras();
  b.tr.update(dt, 0, p, b.env);
  const c = b.auto(p.s - ab, spur, 80, { kind: art });
  c.born = -10;
  const g = c.v.group = new Group();
  const lack = new MeshBasicMaterial();
  const aufbau = new Mesh(undefined, [lack, lack]);
  const nachbar = new Mesh(undefined, lack);
  g.add(aufbau);
  const kasten = new Box3(new Vector3(-c.w / 2, 0, -c.len / 2), new Vector3(c.w / 2, c.v.height, c.len / 2));
  const lokal = (v) => v.clone().sub(g.position).applyAxisAngle(achse, -g.rotation.y);
  const start = Math.max(1, Math.ceil(hz * an));
  const normal = new PerspectiveCamera();
  let alt = null;
  let max = 0;
  for (let i = 1; i <= 3 * hz; i++) {
    const t = i / hz;
    const lane = !lenken && i === Math.floor(0.4 * hz) + 1 ? richtung : 0;
    const steer = lenken && t > 0.4 && t <= 1.05 ? richtung : 0;
    p.update(dt, { steer, lane, throttle: 0, brake: 0, brakeKey: false }, { wet: 0 });
    b.tr.update(dt, t, p, b.env);
    if (i < start) continue;
    assert.ok(b.tr.cars.includes(c) && g.visible && g.scale.x === 1, fall);
    assert.ok(p.s - c.s > (p.len + c.len) / 2, 'Keine Lücke ' + fall);
    updateCarMatrix();
    placeDrone(dt, 'follow');
    camera.updateMatrixWorld();
    tesla.root.updateMatrixWorld();
    const auge = lokal(camera.position);
    const wo = fall + ', Bild ' + i;
    assert.ok(!kasten.containsPoint(auge), 'Kamera im Fahrzeug ' + wo);
    for (const e of ecken) {
      const q = e.clone().applyMatrix4(tesla.root.matrixWorld).project(camera);
      assert.ok(Math.max(Math.abs(q.x), Math.abs(q.y), Math.abs(q.z)) < 1, 'Tesla angeschnitten ' + wo);
    }
    normal.position.copy(drone.pos);
    normal.lookAt(drone.look);
    assert.ok(camera.quaternion.angleTo(normal.quaternion) < 1e-6, 'Zusätzlicher Schwenk ' + wo);
    if (alt) max = Math.max(max, camera.quaternion.angleTo(alt) * hz);
    alt = camera.quaternion.clone();
    assert.equal(camera.near, 0.5);
    const material = aufbau.material;
    try {
      vorVerfolgerbild();
      const alpha = aufbau.material[0].opacity;
      assert.equal(aufbau.material[1].opacity, alpha);
      assert.equal(nachbar.material.opacity, 1);
      const mitte = lokal(new Vector3(p.x, 0.9, 0));
      const schnitt = new Ray(auge, mitte.clone().sub(auge).normalize()).intersectBox(kasten, new Vector3());
      if (schnitt && schnitt.distanceTo(auge) < mitte.distanceTo(auge)) {
        verdeckt++;
        assert.equal(alpha, 0, 'Aufbau vor dem Tesla ' + wo);
      }
      // Die ganze Nahfläche kann ein sichtbares Fahrerhaus aufschneiden, auch wenn
      // das Auge selbst und der Strahl zur Wagenmitte außerhalb liegen.
      if (alpha > 0) {
        const punkt = (x, y) => lokal(new Vector3(x, y, -1).unproject(camera));
        const a = punkt(-1, -1), b = punkt(1, -1), d = punkt(-1, 1), e = punkt(1, 1);
        assert.ok(!kasten.intersectsTriangle(new Triangle(a, b, d)) && !kasten.intersectsTriangle(new Triangle(b, e, d)),
          'Nahfläche im sichtbaren Fahrzeug ' + wo + ' (Deckkraft ' + alpha + ')');
      }
      if (alpha > 0 && alpha < 1) weich++;
      if (ab >= 21 || (!an && t <= 0.4)) assert.equal(alpha, 1, 'Unbeteiligter Wagen ' + wo);
      if (camera.position.y > 4) ueber++;
    } finally {
      nachVerfolgerbild();
    }
    assert.equal(aufbau.material, material);
    bilder++;
  }
  // Dieselbe Pose bei der Rückkehr aus einer Szene. Auch hier heißt der Modus 'follow',
  // nur die Fahrt darf dabei ins Bild des Verfolgers eingreifen.
  ctx.verfolger = false;
  placeDrone(dt, 'follow');
  assert.ok(camera.position.equals(drone.pos), 'Angehobene Kamera in einer Szene ' + fall);
  const original = aufbau.material;
  try {
    vorVerfolgerbild();
    assert.equal(aufbau.material, original);
  } finally {
    nachVerfolgerbild();
  }
  spitze = Math.max(max, spitze);
  fahrten++;
}

for (const hz of [15, 60, 120]) for (const richtung of [1, -1]) {
  for (const an of [0, 1.3]) for (const art of ['lkw', 'schwer', 'wohnmobil', 'kombi']) {
    fahrt(hz, art, richtung, masse(art).length / 2 + 3.75, an, false);
  }
  fahrt(hz, 'lkw', richtung, 12, 0, true);
  fahrt(hz, 'lkw', richtung, 17.25, 0, false);
  fahrt(hz, 'lkw', richtung, 22, 0, false);
  window.innerWidth = 5120;
  window.innerHeight = 1440;
  fahrt(hz, 'schwer', richtung, 17.25, 0, true);
  window.innerWidth = 360;
  window.innerHeight = 800;
  fahrt(hz, 'lkw', richtung, 12, 0, false);
  window.innerWidth = 1920;
  window.innerHeight = 1080;
}
assert.ok(ueber > 0 && weich > 0 && verdeckt > 0);
resetKameras();
console.log(`Verfolgerkamera: ${fahrten} Fahrten, ${bilder} Bilder, ${ueber} über Dachhöhe, ${verdeckt} freie Blicke, größte Drehrate ${(spitze * 180 / Math.PI).toFixed(2)}°/s`);
