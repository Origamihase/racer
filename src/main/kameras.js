// Kameras (aus main.js gelöst): Lage des Wagens, Blick in die Kurve, Tempo-Gefühl, die Drohne (Verfolger und Orbit)
// und die Kamera der Szenen. Was sie aus main.js brauchen (Spiel, Wagen, Cockpit, Hauptkamera, Zeit der Szene, …),
// steht im Kontext m (scenes/context.js).
import * as THREE from 'three';
import { curveAt, curveOffset } from '../curve.js';
import { Chassis, CHASSIS } from '../game/chassis.js';
import { ORBIT, createOrbitCam } from '../camera/orbit.js';
import { clamp, easeInOut } from '../util.js';
import { m } from '../scenes/context.js';

export const carMatrix = new THREE.Matrix4();
export const carPos = new THREE.Vector3();
export const carQuat = new THREE.Quaternion();
export const carEuler = new THREE.Euler();
export const ONE = new THREE.Vector3(1, 1, 1);
export const tmpV = new THREE.Vector3();
export const tmpV2 = new THREE.Vector3();
export const drone = { pos: new THREE.Vector3(0, 4, 10), look: new THREE.Vector3(0, 1, -10), init: false };

// Fahrwerk (src/game/chassis.js): Wanken, Kopf, Neigung der Cockpitkamera, Verfolgerkamera – straff, ohne Schaukeln
export const chassis = new Chassis();
const droneQuat = new THREE.Quaternion();
// Ziel und Blickpunkt der Drohne in diesem Bild (placeDrone) und die Kamera einer Szene (lerpKeys): ohne neue Vektoren je Bild
const droneAim = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const keyCam = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
const droneMatrix = new THREE.Matrix4();
const dronePos = new THREE.Vector3();

export function updateCarMatrix() {
  const p = m.game.player;
  // (Hub der Karosserie durch Fugen der Fahrbahn: game/fahrbahn.js, chassis.heave)
  carPos.set(p.x, chassis.heave, 0);
  carEuler.set(chassis.pitch, -p.yaw, chassis.roll, 'YXZ');
  carQuat.setFromEuler(carEuler);
  carMatrix.compose(carPos, carQuat, ONE);
  m.tesla.root.position.copy(carPos);
  m.tesla.root.quaternion.copy(carQuat);
  m.cockpit.root.position.copy(carPos);
  m.cockpit.root.quaternion.copy(carQuat);
  // die Räder bleiben auf der Straße, nur die Karosserie nickt und wankt
  m.tesla.setChassis?.(chassis.pitch, chassis.roll, chassis.heave);
}

// Blick in die Kurve: Cockpit und Verfolgerdrohne drehen sich sacht zum Straßenpunkt 25–60 m voraus und neigen
// sich ein wenig mit Kuppen und Senken. Geglättet (gut 0,4 s), damit nichts schwimmt.
export const lookAhead = { yaw: 0, pitch: 0 };
export const UP_AXIS = new THREE.Vector3(0, 1, 0);
export const RIGHT_AXIS = new THREE.Vector3(1, 0, 0);
export function updateLookAhead(dt, p) {
  const d = clamp(25 + p.speed * 0.9, 25, 60);
  const c = curveAt(d);
  const f = curveOffset(p.x, c.k, c.xr);
  const x = c.x + f * Math.cos(c.th) - p.x;
  const z = c.z - f * Math.sin(c.th);
  const yaw = Math.atan2(-x, -z);
  const pitch = Math.atan2(c.y, d);
  const k = 1 - Math.exp(-dt / 0.42);
  lookAhead.yaw += (yaw - lookAhead.yaw) * k;
  lookAhead.pitch += (pitch - lookAhead.pitch) * k;
}

/**
 * Tempo-Gefühl (Einstellung „Tempo-Gefühl“): Ab from km/h weitet sich der Blick im Cockpit langsam um bis zu add Grad
 * (voll ab full km/h) – so wirkt 130 schneller als 80 und 230 schneller als 130 (Fahrgefühl Paket C: ab 80 statt
 * ab 150, sanft anlaufend). Weich nachgeführt (tau s), damit Bremsen nicht ruckt.
 */
export const TEMPO_FOV = { from: 80, full: 240, add: 6.5, tau: 0.6 };
let fovAdd = 0;
export function speedFov(kmh, dt) {
  const T = TEMPO_FOV;
  const want = m.tempoFeel ? clamp((kmh - T.from) / (T.full - T.from), 0, 1) ** 1.5 * T.add : 0;
  fovAdd += (want - fovAdd) * (1 - Math.exp(-dt / T.tau));
  return fovAdd;
}

export function setFov(vfovCockpit) {
  const aspect = window.innerWidth / window.innerHeight;
  const minH = THREE.MathUtils.degToRad(86);
  const v = Math.max(THREE.MathUtils.degToRad(vfovCockpit), 2 * Math.atan(Math.tan(minH / 2) / aspect));
  m.camera.fov = clamp(THREE.MathUtils.radToDeg(v), 50, 78);
  m.camera.aspect = aspect;
  m.camera.updateProjectionMatrix();
}

export function localToWorld(v) {
  return tmpV.copy(v).applyMatrix4(carMatrix);
}

// die Orbit-Kamera braucht den Verkehr: main.js legt sie an, sobald es ihn gibt (createOrbit)
let orbitCam = null;
let orbit = null;
export function createOrbit(traffic) {
  orbitCam = createOrbitCam(traffic);
  orbit = orbitCam.state;
}

export function placeDrone(dt, mode) {
  const p = m.game.player;
  const camera = m.camera;
  let pos;
  let look;
  if (mode === 'orbit') {
    pos = orbitCam.target(p, dt, m.stateT, !drone.init);
    look = droneAim.look.set(0, 0.9, 0).applyMatrix4(carMatrix);
  } else {
    // hinter dem Wagen, mit dem halben Gierwinkel geschwenkt und kaum versetzt: Sie bleibt eng am Wagen, statt ihn bei
    // jedem Spurwechsel quer durchs Bild gleiten zu lassen (Fahrwerk)
    droneQuat.setFromAxisAngle(UP_AXIS, -p.yaw * CHASSIS.droneYaw);
    // (ohne den Hub der Karosserie: Die Drohne zuckt bei Fugen nicht mit)
    droneMatrix.compose(dronePos.set(carPos.x, 0, carPos.z), droneQuat, ONE);
    pos = droneAim.pos.set(-p.vx * CHASSIS.lag, 3.3, 9.2).applyMatrix4(droneMatrix);
    look = droneAim.look.set(0, 1.0, -14).applyMatrix4(droneMatrix);
    // in die Kurve schauen (um die Kamera gedreht) und mit der Straße etwas hoch oder runter
    look.sub(pos).applyAxisAngle(UP_AXIS, lookAhead.yaw * 0.6);
    look.y += Math.tan(lookAhead.pitch * 0.6) * 23;
    look.add(pos);
  }
  const k = 1 - Math.exp(-dt * (mode === 'orbit' ? 3 : chassis.follow));
  if (mode === 'orbit') {
    // geglättet um das Auto herum (Winkel, Abstand, Höhe): wechselt es die Spur, fährt die Kamera mit, statt
    // hinterherzuschwenken, und ihr Blick dreht sich nie schneller als ORBIT.wMax. Muss sie an der Seite stehen
    // bleiben, rückt sie auf ihrer Blicklinie näher heran, statt herumzuwirbeln.
    const relX = pos.x - p.x;
    const phi = Math.atan2(relX, pos.z);
    const dist = Math.hypot(relX, pos.z);
    if (!drone.init) {
      orbit.phi = phi;
      orbit.dist = dist;
    }
    let dPhi = phi - orbit.phi;
    dPhi -= Math.round(dPhi / (2 * Math.PI)) * 2 * Math.PI;
    orbit.phi += clamp(dPhi * k, -ORBIT.wMax * dt, ORBIT.wMax * dt);
    orbit.dist += (dist - orbit.dist) * k;
    let x = p.x + Math.sin(orbit.phi) * orbit.dist;
    let z = Math.cos(orbit.phi) * orbit.dist;
    if (x < ORBIT.xMin || x > ORBIT.xMax) {
      const xl = clamp(x, ORBIT.xMin, ORBIT.xMax);
      z *= (xl - p.x) / (x - p.x);
      x = xl;
    }
    // hoch geht es zügig, herunter gemächlich (sonst hüpft die Kamera bei jedem Lkw)
    const y0 = drone.init ? drone.pos.y : pos.y;
    const vy = clamp((pos.y - y0) * (pos.y > y0 ? 4 : 1.5), -ORBIT.vyMax, ORBIT.vyMax);
    drone.pos.set(x, y0 + vy * dt, z);
    orbitCam.lift(drone.pos, p);
    drone.look.copy(look);
    drone.init = true;
  } else {
    if (!drone.init) {
      drone.pos.copy(pos);
      drone.look.copy(look);
      drone.init = true;
    }
    drone.pos.lerp(pos, k);
    drone.look.lerp(look, k);
  }
  camera.position.copy(drone.pos);
  if (m.cockpit.shake > 0) camera.position.y += Math.sin(m.stateT * 60) * m.cockpit.shake * 0.08;
  camera.lookAt(drone.look);
  setFov(50);
}

/** Kamera zwischen Schlüsseln ({t, pos, look} im Rahmen des Wagens) zur Zeit t. */
export function lerpKeys(t, keys) {
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (t >= keys[i].t && t <= keys[i + 1].t) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }
  // (die Vektoren gelten bis zum nächsten Aufruf)
  if (t > b.t) {
    keyCam.pos.fromArray(b.pos);
    keyCam.look.fromArray(b.look);
    return keyCam;
  }
  const k = easeInOut(clamp((t - a.t) / (b.t - a.t), 0, 1));
  keyCam.pos.fromArray(a.pos).lerp(tmpV2.fromArray(b.pos), k);
  keyCam.look.fromArray(a.look).lerp(tmpV2.fromArray(b.look), k);
  return keyCam;
}

/** Kamera einer Szene: Schlüssel im Rahmen des Wagens bis inside, danach im Cockpit (Kopf dreht nach vorne bis end). */
export function placeScene(dt, keys, t, inside, end) {
  const camera = m.camera;
  if (t < inside) {
    const { pos, look } = lerpKeys(t, keys);
    pos.applyMatrix4(carMatrix);
    look.applyMatrix4(carMatrix);
    camera.position.copy(pos);
    camera.lookAt(look);
    setFov(44);
    return 'outside';
  }
  // im Cockpit: Kopf dreht vom Seitenfenster nach vorne
  m.cockpit.placeCamera(camera, carMatrix, t, m.game.player.speed, 0, dt);
  const k = easeInOut(clamp((t - inside) / (end - inside), 0, 1));
  camera.rotateOnWorldAxis(tmpV2.set(0, 1, 0), (1 - k) * 1.05);
  setFov(58);
  return 'inside';
}
