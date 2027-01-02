// Kameras (aus main.js gelöst): Lage des Wagens, Blick in die Kurve, Tempo-Gefühl, die Drohne (Verfolger und Orbit)
// und die Kamera der Szenen. Was sie aus main.js brauchen (Spiel, Wagen, Cockpit, Hauptkamera, Zeit der Szene, …),
// steht im Kontext m (scenes/context.js).
import * as THREE from 'three';
import { curveAt, curveOffset } from '../curve.js';
import { Chassis, CHASSIS } from '../game/chassis.js';
import { ORBIT, createOrbitCam } from '../camera/orbit.js';
import { hebeBlick, resetVerfolger } from '../camera/verfolger.js';
import { freierBeginn, gleite } from '../camera/bildbeginn.js';
import { crossSection } from '../world/xxl/roadkit.js';
import { squareOf } from '../world/xxl/plan.js';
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
/** So weit hinter der Mitte des Wagens und so hoch fliegt die Drohne (m). */
export const DROHNE = { hinter: 9.2, y: 3.3 };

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

/**
 * Neuer Stream (main.js startRun): Blick in die Kurve, Tempo-Gefühl und Drohne wie nach dem Laden der Seite.
 * (Audit 11 R11-K3: Sie blieben vom alten Stream – nach „Neustart“ bei 220 km/h begann die Fahrt mit 63° statt 58°
 * Bildwinkel, der erst in vier Sekunden zurückging, und in einer Kurve mit gedrehtem Blick.) Was nicht zum Stream
 * gehört, bleibt: orbitCam/orbit (einmal gebaut, ihr Zustand beginnt mit drone.init neu), fovWant (das Fenster).
 */
export function resetKameras() {
  resetVerfolger();
  fovAdd = 0;
  lookAhead.yaw = 0;
  lookAhead.pitch = 0;
  drone.init = false;
  beginn = NAH.szene;
}

/** So breit ist der Blick beim Fahren mindestens (Grad). */
const QUER = 86;
// der zuletzt verlangte Bildwinkel (setFov): Ein neues Fensterformat passt ihn neu ein (fitFov), auch in der Pause, in
// der niemand setFov ruft
let fovWant = null;
let querWant = QUER;
/**
 * Ab hier zeichnet die Hauptkamera (m). Je weiter vorn sie beginnt, desto gröber trennt die Tiefe in der Ferne: Mit 0,25 m
 * tauschten auf 250 m zwei Flächen im Abstand von 15 mm die Plätze, Plakate und Fenster flackerten (Portland und Warschau,
 * auf der Adreno gemessen, 31.12.2026). In den Szenen kommt manches so nah: ein Kunde an Kasse 2, die Theke bei
 * Ed Debbie’s. Beim Fahren richtet sich der Beginn nach dem freien Platz (fahrtBeginn), fahrt gilt im Abspann.
 */
export const NAH = { szene: 0.25, fahrt: 0.5 };
let nahWant = NAH.szene;
let beginn = NAH.szene; // der des letzten Bilds beim Fahren
/**
 * Bildwinkel der Hauptkamera: vfovCockpit Grad hoch, aber mindestens quer Grad breit (im Hochformat also höher), höchstens
 * 78 Grad hoch. Beim Fahren nie schmaler als QUER und 50 Grad hoch; eine Szene, die nah herangeht, nennt ihr quer selbst
 * (scenes/marktkauf.js). nah: NAH.
 */
export function setFov(vfovCockpit, quer = QUER, nah = NAH.szene) {
  fovWant = vfovCockpit;
  querWant = quer;
  nahWant = nah;
  const aspect = window.innerWidth / window.innerHeight;
  const minH = THREE.MathUtils.degToRad(quer);
  const v = Math.max(THREE.MathUtils.degToRad(vfovCockpit), 2 * Math.atan(Math.tan(minH / 2) / aspect));
  m.camera.fov = clamp(THREE.MathUtils.radToDeg(v), quer < QUER ? 20 : 50, 78);
  m.camera.near = nah;
  m.camera.aspect = aspect;
  m.camera.updateProjectionMatrix();
}

/**
 * Beim Fahren, in jedem Bild zuletzt (main.js): Die Kamera und alle Fahrzeuge stehen, jetzt zählt, wie viel Platz neben
 * ihr ist (camera/bildbeginn.js). In den Szenen und im Abspann bleibt es bei dem, was setFov gesetzt hat.
 * faehrt: Es wird gefahren, regen: Es fallen Tropfen oder Flocken, drohne: Blick von hinten statt aus dem Cockpit.
 */
export function fahrtBeginn(dt, { faehrt, platz, wagen, regen, drohne }) {
  if (!faehrt || nahWant !== NAH.fahrt) {
    beginn = NAH.szene;
    return;
  }
  beginn = gleite(beginn, freierBeginn(m.camera, platz, wagen, drohne), dt, { regen, drohne });
  m.camera.near = beginn;
  m.camera.updateProjectionMatrix();
}

/**
 * Neues Fensterformat (main.js onResize): den zuletzt verlangten Bildwinkel neu einpassen. (Audit 11 R11-K2: Nur das
 * Seitenverhältnis kam neu, der Bildwinkel blieb der des alten Formats – in der Pause, auch in Ladestopp, BrunnenTV und
 * am Automaten, zeigte das Handy nach dem Drehen hochkant nur einen schmalen Ausschnitt, ohne Mittelbildschirm.)
 */
export function fitFov() {
  if (fovWant !== null) return setFov(fovWant, querWant, nahWant);
  m.camera.aspect = window.innerWidth / window.innerHeight;
  m.camera.updateProjectionMatrix();
}

/**
 * Ein Bild zwischendurch (aufwaermen.js vorabBild): Lage und Bildwinkel der Hauptkamera merken. Die Funktion, die
 * zurückkommt, stellt sie wieder her, auch den zuletzt verlangten Bildwinkel (sonst passte fitFov dem nächsten
 * Fensterformat den des Zwischenbilds ein) und die Matrizen: Nach matrixWorld sehen die Menschen im Ort, wer wie nah am
 * Auge ist, und matrixWorldInverse projiziert, noch ehe das nächste Bild sie neu rechnet (towns.js augeIn).
 */
export function merkeKamera() {
  const { camera } = m;
  const lage = ['position', 'quaternion', 'matrix', 'matrixWorld', 'matrixWorldInverse'].map((k) => [k, camera[k].clone()]);
  const { fov, aspect, near } = camera;
  const [want, quer, nah] = [fovWant, querWant, nahWant];
  return () => {
    for (const [k, v] of lage) camera[k].copy(v);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.near = near;
    camera.updateProjectionMatrix();
    fovWant = want;
    querWant = quer;
    nahWant = nah;
  };
}

export function localToWorld(v) {
  return tmpV.copy(v).applyMatrix4(carMatrix);
}

// die Orbit-Kamera braucht den Verkehr: main.js legt sie an, sobald es ihn gibt (createOrbit)
let orbitCam = null;
let orbit = null;
export function createOrbit(traffic) {
  const grenzen = (p, out, weg) => (m.xxl && m.xxl.trip && m.xxl.trip.cur ? orbitBounds(m.xxl.trip, p.s, out, weg) : out);
  const entgegen = () => (m.gegen && m.gegen.cars.length ? m.gegen.fuerKamera(m.xxl.trip.cur) : []);
  orbitCam = createOrbitCam(traffic, grenzen, entgegen);
  orbit = orbitCam.state;
}

const sectionX = {};
const ISLANDS = [{ x: 0, z: 0, r: 0 }, { x: 0, z: 0, r: 0 }];
/**
 * Grenzen der Orbit-Kamera quer zur Fahrbahn beim Wagen an der Stelle s der Reise trip, in out (xMin, xMax, holes: siehe
 * camera/orbit.js): auf der Autobahn ihre Fahrbahn wie bisher (ORBIT.xMin … xMax), abseits davon der Asphalt des
 * Abschnitts, im Ort zwischen den Bordsteinen, je ORBIT.edge innen – überall, wohin die Kamera vor und hinter dem Wagen
 * reicht, der schmalste Querschnitt (Übergänge, Brunnenplatz) –, und eine Brunneninsel in ihrer Reichweite samt
 * ORBIT.island Rand als Loch (Code-Audit 8, Befund CM-3, 16.12.2026).
 */
export function orbitBounds(trip, s, out, weg = 0) {
  const L = trip.cur.sections;
  const reach = ORBIT.r + 1;
  out.xMin = -Infinity;
  out.xMax = Infinity;
  for (let k = -2; k <= 2; k++) {
    const u = s + (k * reach) / 2;
    let i = L.length - 1;
    while (i > 0 && u < L[i].s0) i--;
    const sec = L[i];
    if (u < sec.s0 || u > sec.s1) continue;
    if (sec.kind === 'ab') {
      out.xMin = Math.max(out.xMin, ORBIT.xMin);
      out.xMax = Math.min(out.xMax, ORBIT.xMax);
    } else {
      crossSection(sec, L[i - 1], L[i + 1], u, sectionX);
      out.xMin = Math.max(out.xMin, sectionX.aL + ORBIT.edge);
      out.xMax = Math.min(out.xMax, sectionX.aR - ORBIT.edge);
    }
  }
  // (kein Querschnitt bekannt oder keiner, in dem sie Platz hätte: wie auf der Autobahn)
  if (!(out.xMax - out.xMin >= 2)) {
    out.xMin = ORBIT.xMin;
    out.xMax = ORBIT.xMax;
  }
  out.holes.length = 0;
  for (const sec of L) {
    const sq = squareOf(sec);
    if (!sq || out.holes.length >= ISLANDS.length) continue;
    // Schon vor der Insel mit dem Ausweichen beginnen. Bei hohem Tempo kommt
    // der Inselrand sonst zu spät in Sicht, um sanft zu schwenken.
    const rand = reach + sq.r + ORBIT.island;
    if (sq.s < s + Math.min(0, weg) - rand || sq.s > s + Math.max(0, weg) + rand) continue;
    const h = ISLANDS[out.holes.length];
    h.x = sq.x;
    h.z = s - sq.s;
    h.r = sq.r + ORBIT.island;
    out.holes.push(h);
  }
  return out;
}

export function placeDrone(dt, mode) {
  const p = m.game.player;
  const camera = m.camera;
  const frisch = !drone.init;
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
    pos = droneAim.pos.set(-p.vx * CHASSIS.lag, DROHNE.y, DROHNE.hinter).applyMatrix4(droneMatrix);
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
    // (in den Grenzen des Abschnitts, wie orbitCam.target sie eben gesetzt hat: Code-Audit 8, Befund CM-3)
    const { xMin, xMax } = orbitCam.lim;
    if (x < xMin || x > xMax) {
      const xl = clamp(x, xMin, xMax);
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
  let fov = 50;
  if (mode === 'follow' && m.verfolger) {
    // Flugbahn und Schwenk bleiben unverändert. Nur das Auge steigt, nach dem lookAt.
    const heck = tmpV.set(0, 0, p.len / 2).applyMatrix4(carMatrix);
    const hub = hebeBlick(dt, frisch, camera.position, heck, m.traffic.cars, NAH.fahrt, window.innerWidth / window.innerHeight);
    fov += 16 * hub;
  } else resetVerfolger();
  setFov(fov, QUER, NAH.fahrt);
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

/**
 * Kamera einer Szene: Schlüssel im Rahmen des Wagens bis inside, danach im Cockpit (Kopf dreht vom Seitenfenster nach
 * vorne bis end). links: Szene des Linksverkehrs (Schlüssel seitenverkehrt, scenes/stop.js STOP_KEYS_LINKS …): Der
 * zurückgespiegelte Wagen hat sein Fahrerfenster in der Simulation rechts, dorthin schaut auch der Kopf. (Code-Audit 11
 * R52-K2, 20.12.2026: Er drehte sich nach links, im gespiegelten Bild zum Beifahrerfenster – die Kamera kam durchs
 * Fahrerfenster herein und schaute nach dem Schnitt quer über den Beifahrersitz hinaus.)
 */
export function placeScene(dt, keys, t, inside, end, links = false) {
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
  camera.rotateOnWorldAxis(tmpV2.set(0, 1, 0), (links ? -1 : 1) * (1 - k) * 1.05);
  setFov(58);
  return 'inside';
}
