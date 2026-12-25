// Ein stehender Wagen lässt der Kamera viel Zeit. Endet der Stream in Fahrt, rollt der
// Tesla während des ersten Schwenks am Brunnen vorbei. Die geglättete Kamera prüfen.
import assert from 'node:assert/strict';
import { PerspectiveCamera } from 'three';
import { ORBIT } from '../src/camera/orbit.js';
import { Player } from '../src/game/player.js';
import { abspannFahrt } from '../src/game/game.js';
import { Trip } from '../src/game/trip.js';
import { carMatrix, createOrbit, drone, placeDrone } from '../src/main/kameras.js';
import { findPlace } from '../src/map/graph.js';
import { setSceneContext } from '../src/scenes/context.js';
import { autoTarget, limitsFor, squareOf } from '../src/world/xxl/plan.js';

globalThis.window ??= { innerWidth: 1920, innerHeight: 1080 };
const szene = { game: {}, camera: new PerspectiveCamera(), cockpit: { shake: 0 }, xxl: {} };
const leer = { cars: [], update: () => [] };
setSceneContext(szene);
createOrbit(leer);
const fehler = [];
let bilder = 0;
function ausrollen(name, davor, kmh, links, hz) {
  const ort = findPlace(name);
  assert.ok(ort >= 0, name);
  const trip = new Trip();
  trip.setTarget(ort);
  let s = trip.s;
  let sec;
  for (; s < 1e6; s += 20) {
    trip.update(s, autoTarget(trip, null));
    sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === ort && !c.start);
    if (sec && sec.s0 - s < 600) break;
  }
  assert.ok(sec && s < sec.s0, name);
  const q = squareOf(sec);
  const start = q.stop - davor;
  for (; s < start; s += Math.min(5, start - s)) trip.update(s, autoTarget(trip, null));
  trip.update(s, autoTarget(trip, null));
  const p = new Player();
  szene.game.player = p;
  szene.xxl.trip = trip;
  drone.init = false;
  p.setLimits(limitsFor(trip, {}));
  p.s = p.sFar = s;
  p.speed = kmh / 3.6;
  p.x = links ? p.limits.left : autoTarget(trip, null);
  let rand = Infinity;
  let winkel;
  let tempo = 0;
  let bogen = 0;
  const dt = 1 / hz;
  for (let i = 0; i < 10 * hz; i++) {
    szene.stateT = i * dt;
    abspannFahrt(dt, szene.stateT, p, leer, 0);
    carMatrix.makeTranslation(p.x, 0, 0);
    placeDrone(dt, 'orbit');
    const { x, z } = szene.camera.position;
    rand = Math.min(rand, Math.hypot(x - q.x, z - (p.s - q.s)) - q.r);
    const a = Math.atan2(x - p.x, z);
    if (i) {
      const d = Math.abs(Math.atan2(Math.sin(a - winkel), Math.cos(a - winkel)));
      tempo = Math.max(tempo, d / dt);
      bogen += d;
    }
    winkel = a;
    trip.update(p.s, p.x);
    p.setLimits(limitsFor(trip, {}));
    bilder++;
  }
  if (!(rand >= ORBIT.island - 1e-6 && tempo <= ORBIT.wMax + 1e-6 && bogen > 0.1)) {
    fehler.push(name + ' ' + kmh + ' km/h bei ' + hz + ' Hz, Rand ' + rand.toFixed(3) + ' m, Drehung bis ' + tempo.toFixed(3) + ' rad/s, Weg ' + bogen.toFixed(3));
  }
}
for (const hz of [20, 30, 60, 120]) {
  ausrollen('Bensheim', 8, 50, true, hz);
  ausrollen('Bad Godesberg', 32, 80, false, hz);
  ausrollen('Bad Godesberg', 12, 50, false, hz);
  ausrollen('Enschede', 115, 160, false, hz);
}
assert.deepEqual(fehler, []);
console.log('Kamera beim Ausrollen in', bilder, 'Bildern mit Abstand zur Brunneninsel und ruhigem Schwenk');
