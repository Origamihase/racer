// Beim Ausparken an den Ladesäulen der Ortsdurchfahrten fuhr die Kamera durch den Gegenverkehr.
// Die echte Kamerafahrt im Rahmen des Orts ab dem Schnitt in die Bucht bis zur Übergabe prüfen.
// Verkehr ist zufällig. Deshalb die ganze Spur besetzen, auch wenn gerade kein Wagen kommt.
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { Cockpit } from '../src/cockpit/cockpit.js';
import * as kamera from '../src/main/kameras.js';
import { places, spotIn, townLen } from '../src/map/graph.js';
import { postAt } from '../src/map/parks.js';
import { TESLA } from '../src/models/tesla.js';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { setSceneContext } from '../src/scenes/context.js';
import { stopPlace, stopRun } from '../src/scenes/stop.js';
import { SCENE, STOP, rollPose, stopPlan } from '../src/world/xxl/charge.js';
import { GEGEN, oncomingX } from '../src/world/xxl/gegenverkehr.js';

globalThis.window ??= { innerWidth: 1920, innerHeight: 1080 };
const dt = 1 / 60;
let zeit;
const m = {
  ...kamera, camera: new PerspectiveCamera(), tesla: { root: new Group() }, fxState: {},
  cockpit: { root: new Group(), placeCamera: Cockpit.prototype.placeCamera, headOffset: new Vector3(), shake: 0 },
  game: { player: {}, akku: { sceneT: () => zeit } },
};
setSceneContext(m);
stopRun.town = { group: new Group() };
// Auch Wohnmobile kommen von der Landstraße. Die Spur läuft an Inseln nur weiter nach links.
// Halbe Breite wie Vehicle.width, dazu 20 cm Luft für die Kamera.
const halb = Math.max(...Object.values(GEGEN.kinds).flat().map(([typ]) => CAR_TYPES[typ].half + 0.06));
const lokal = new Vector3();
const zurueck = new Quaternion();
const abstand = { cockpit: Infinity, drone: Infinity };
let bilder = 0;
let links = 0;
let hinten = 0;
for (const [place, ort] of places.entries()) {
  const len = townLen(ort.pop);
  const post = postAt(place, len, spotIn(len));
  const sec = { kind: 'stadt', profile: 'stadt', place, node: ort.node, s0: 0, s1: len, postAt: post };
  const plan = stopPlan(sec, post.halt, 9);
  stopRun.c = { sec, plan };
  const rand = oncomingX(sec) + halb;
  if (plan.links) links++;
  if (post.after) hinten++;
  for (const view of ['cockpit', 'drone']) {
    m.view = view;
    for (let i = 0; i <= Math.ceil(STOP.end / dt); i++) {
      const t = Math.min(i * dt, STOP.end);
      zeit = plan.d0 + t;
      const q = rollPose(plan.u, Math.max(0, t - STOP.unplug - SCENE.roll), stopRun.q, plan.links);
      m.game.player.speed = q.v;
      const { inside } = stopPlace(dt);
      const auge = m.camera.position;
      const d = auge.x - rand;
      if (!(d > 0.2 && -auge.z > 0 && -auge.z < len)) assert.fail(`${ort.name}, ${view}, ${t} s: Abstand zur Gegenspur ${d} m, im Ort bei ${-auge.z} m`);
      abstand[view] = Math.min(abstand[view], d);
      if (!inside) {
        // Der Schwenk zum Fenster darf auch den eigenen Wagen nicht schneiden.
        lokal.copy(auge).sub(kamera.carPos).applyQuaternion(zurueck.copy(kamera.carQuat).invert());
        const luft = Math.max(Math.abs(lokal.x) - TESLA.width / 2, Math.abs(lokal.z) - TESLA.length / 2, lokal.y - TESLA.height);
        if (!(luft > 0.3)) assert.fail(`${ort.name}, ${view}, ${t} s: nur ${luft} m zum eigenen Wagen`);
      }
      bilder++;
    }
    assert.equal(stopRun.inside, view === 'cockpit');
  }
}
assert.ok(links && hinten && places.length > links + hinten);
console.log(`${places.length} Orte, ${links} im Linksverkehr, ${hinten} hinter dem Brunnen, ${bilder} Bilder. Kleinster Abstand zum Gegenverkehr: Cockpit ${abstand.cockpit.toFixed(3)} m, Drohne ${abstand.drone.toFixed(3)} m`);
