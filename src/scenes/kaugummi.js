// Die Runde am Kaugummiautomaten (game/kaugummi.js): Mini Adam steht auf dem Karton vor dem Automaten, wirft eine Münze
// ein, dreht den Griff, öffnet die Klappe und nimmt, was kommt – oder schaut verdutzt in die leere Klappe (Scambetrug).
// Was die Szene vom Spiel braucht, holt sie über den Szenen-Kontext m (scenes/context.js); den Automaten baut die Welt
// (world/xxl/signs.js automat), Figur und Karton baut die Szene bei der ersten Runde.
//
// Ablauf (Zeiten aus KG): Abblenden aus der Sicht des Spielers, Schnitt auf den Automaten (die Figur im Auto ist so
// lange weg: Mini Adam ist ja ausgestiegen), Aufblenden; Kameras vom Gehweg – die Totale schräg von vorn, nah am Griff,
// nah an der Klappe –, am Ende Abblenden und zurück in die Sicht des Spielers. Der Wagen steht so lange (world.hold).
import * as THREE from 'three';
import { ziehungJetzt } from '../game/kaugummi.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKarton, KARTON, TEIL } from '../models/kaugummiautomat.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { kgTon, play, KG_TON } from './kaugummi-ton.js';

/** Dauer des Ab- bzw. Aufblendens (s). */
export const KG_FADE = 0.42;
/**
 * Kameras im Rahmen des Automaten (Ursprung: Fuß des Pfostens; +z zur Straße hin vor der Front, +x zum Gehweg): pos,
 * look, fov; x relativ zur Kammer der Wette. Alle vom Gehweg oder Streifen aus, nie von der Fahrbahn: Mini Adam von der
 * Seite, den Automaten schräg von vorn.
 */
export const KG_SHOTS = {
  totale: { pos: [1.6, 1.3, 1.25], look: [0.1, 0.85, 0.05], fov: 48 },
  griff: { pos: [1.0, 1.08, 0.72], look: [-0.02, 0.86, 0.12], fov: 34 },
  klappe: { pos: [0.85, 0.96, 0.66], look: [0, 0.78, 0.12], fov: 32 },
  ende: { pos: [2.0, 1.25, 1.9], look: [-0.1, 0.85, 0.2], fov: 50 },
};
/**
 * Wo Mini Adam steht: so weit vor der Front (Mitte des Kartons), um dx zur Seite, damit die greifende Hand vor der
 * Kammer ist. Die Kameras stehen auf der Seite der Mitte des Automaten, auf der Mini Adam nicht steht (sie schauen über
 * die Front zu ihm hin), und er greift mit der Hand, die zur Kamera zeigt.
 */
export const KG_STAND = { z: 0.27, dx: 0.075 };

// on: Szene läuft, run: game.automat, A: der gebaute Automat (signs.automat), adam/karton: Figur und Karton,
// balls: was in der Klappe liegt (je Kammer), inside: Kamera im Cockpit, shown: Figur im Auto versteckt, ton: was in
// der laufenden Ziehung schon klang, tuer: Tür auf/zu geklungen
export const kgRun = { on: false, run: null, A: null, adam: null, karton: null, ball: null, inside: false, shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {} };
const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const L = new THREE.Vector3();
const reach = { side: 1, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3(0, -0.15, 1).normalize() };

/** Steht die Runde (game.automat) und gibt es ihren Automaten in der Welt? Dann beginnt das Bild der Szene. */
export function kgBegin(run) {
  const A = m.xxl.signs && m.xxl.signs.automat(run.a.key);
  if (!A) return false;
  const r = kgRun;
  Object.assign(r, { on: true, run, A, inside: m.view === 'cockpit', shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {} });
  if (!r.adam) {
    r.adam = buildMiniAdam({ curved: true, seed: 11 });
    r.adam.setPose('stand');
    // (das Mikrofon der Standpose bleibt im Auto: beide Hände sind frei für Münze und Griff)
    r.adam.mic.visible = false;
    r.karton = buildKarton();
  }
  const k = A.kammer(run.col);
  // Karton vor der Kammer der Wette, Mini Adam darauf, mit dem Gesicht zum Automaten
  // die Kameras von der anderen Seite der Mitte (sg: +1 vom Gehweg aus, −1 vom Streifen zur Straße hin)
  r.sg = k.x > 0.01 ? -1 : 1;
  // (er schaut zur Front: Körper-+x zeigt dann zur Straße, also greift auf der Gehwegseite die linke Hand)
  reach.side = -r.sg;
  r.karton.position.set(k.x, 0, k.front + KG_STAND.z);
  r.karton.rotation.y = 0.12;
  r.adam.root.position.set(k.x - r.sg * KG_STAND.dx, KARTON.h, k.front + KG_STAND.z);
  r.adam.root.rotation.y = Math.PI;
  r.adam.root.visible = false;
  r.karton.visible = false;
  A.group.add(r.karton, r.adam.root);
  return true;
}

/** Nach game.update: Ist die Runde vorbei, ist auch die Szene vorbei (Figur zurück ins Auto). */
export function kgTick() {
  if (kgRun.on && (!m.game.automat || m.game.over)) kgStop();
}

export function kgStop() {
  const r = kgRun;
  // (alle Felder der Runde wie nach dem Laden – Audit 9, Befund ZS2, 16.12.2026)
  Object.assign(r, { on: false, run: null, inside: false, shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {} });
  if (r.adam) r.adam.root.removeFromParent();
  if (r.karton) r.karton.removeFromParent();
  if (r.ball) {
    r.ball.removeFromParent();
    r.ball = null;
  }
  if (r.A) for (let i = 0; i < 8 && r.A.kammer(i); i++) {
    r.A.kammer(i).knob.rotation.z = 0;
    r.A.kammer(i).flap.rotation.x = 0;
  }
  r.A = null;
  m.tesla.adam.root.visible = true;
}

/** Punkt p (Rahmen des Automaten) in Körperkoordinaten der Figur. */
function toBody(p, out) {
  const a = kgRun.adam.root;
  out.copy(p).sub(a.position);
  out.applyAxisAngle(m.UP_AXIS, -a.rotation.y);
  return out;
}

/** Stellt die Kamera auf die Einstellung s des Automaten (dx: seitlich zur Kammer der Wette; x gespiegelt nach sg). */
function shot(s, dx = 0) {
  const g = kgRun.A.group;
  const sg = kgRun.sg;
  g.updateWorldMatrix(true, false);
  M.copy(g.matrixWorld);
  m.camera.position.set(s.pos[0] * sg + dx, s.pos[1], s.pos[2]).applyMatrix4(M);
  m.camera.lookAt(L.set(s.look[0] * sg + dx, s.look[1], s.look[2]).applyMatrix4(M));
  m.setFov(s.fov);
}

/** Kamera des Spielers (Cockpit oder Drohne) – vor dem Schnitt und nach der Runde. */
function playerCam(dt) {
  m.updateCarMatrix();
  if (m.view === 'cockpit') {
    m.cockpit.placeCamera(m.camera, m.carMatrix, m.simT, 0, 0, dt);
    m.setFov(58);
    return true;
  }
  m.placeDrone(dt, 'follow');
  return false;
}

/**
 * Nach der Welt: Kamera, Figur, Griff, Klappe und Kaugummi dieses Bilds. Ergebnis: { inside } (Kamera im Cockpit, für
 * die Figur im Auto und die Facecam).
 */
export function kgPlace(dt) {
  const r = kgRun;
  const R = m.game.automat;
  if (!R) return { inside: m.view === 'cockpit' };
  const g = m.game;
  const tp = g.t - R.phaseT;
  let fade = 0;
  let outside = true;
  if (R.phase === 'aus') {
    // abblenden in der Sicht des Spielers, dann aufblenden am Automaten
    outside = tp >= KG_FADE;
    fade = outside ? 1 - (tp - KG_FADE) / KG_FADE : tp / KG_FADE;
  } else if (R.phase === 'ein') {
    outside = tp < KG_FADE;
    fade = outside ? tp / KG_FADE : 1 - (tp - KG_FADE) / KG_FADE;
  }
  m.fxState.fade = clamp(fade, 0, 1);
  // Tür auf, sobald das Bild am Automaten ist (der Karton plumpst dazu); Tür zu, wenn es wieder beim Wagen ist
  if (R.phase === 'aus' && outside && tp < KG_FADE + KG_TON.tuer && !r.tuer.aus) {
    r.tuer.aus = true;
    play(m.audio, 'aus');
  } else if (R.phase === 'ein' && !outside && tp < KG_FADE + KG_TON.tuer && !r.tuer.ein) {
    r.tuer.ein = true;
    play(m.audio, 'ein');
  }
  const A = r.A;
  const k = A.kammer(R.col);
  r.adam.root.visible = r.karton.visible = outside;
  m.tesla.adam.root.visible = !outside;
  if (!outside) {
    r.inside = playerCam(dt);
    if (r.ball) r.ball.visible = false;
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  // --- die Ziehung: Münze, Griff, Klappe, Ding --------------------------------------------------------------------
  const z = ziehungJetzt(R, g.t);
  // was man sieht, hört man auch: Münze, Ratsche, Ding (oder Scambetrug), Klappe (scenes/kaugummi-ton.js)
  kgTon(z, r.ton, m.audio);
  let rk = 0;
  const target = P;
  const T = TEIL;
  if (z) {
    const kk = z.k;
    const slot = new THREE.Vector3(k.x, k.y + T.slot.y, k.front + 0.03);
    const knob = new THREE.Vector3(k.x + r.sg * T.knob.bar * 0.35, k.y + T.knob.y, k.front + 0.05);
    const flap = new THREE.Vector3(k.x, k.y + T.flap.y + T.flap.h * 0.4, k.front + 0.06);
    if (kk < 0.22) {
      // Münze in den Schlitz
      target.copy(slot);
      rk = smoothstep(0, 0.14, kk);
    } else if (kk < 0.62) {
      // Griff einmal herum (die Hand kreist mit)
      const a = smoothstep(0.26, 0.6, kk) * Math.PI * 2;
      k.knob.rotation.z = -a;
      target.set(k.x + r.sg * Math.cos(a) * T.knob.bar * 0.35, k.y + T.knob.y - Math.sin(a) * T.knob.bar * 0.35, k.front + 0.05);
      if (kk < 0.3) target.lerpVectors(slot, knob, smoothstep(0.22, 0.3, kk));
      rk = 1;
    } else {
      k.knob.rotation.z = 0;
      // Klappe auf, hineingreifen; mit Inhalt kommt die Hand mit ihm heraus
      const open = smoothstep(0.66, 0.8, kk) * (1 - smoothstep(0.94, 1, kk));
      k.flap.rotation.x = -open * 1.05;
      target.copy(flap);
      if (kk > 0.84 && !z.scam) target.z += smoothstep(0.84, 1, kk) * 0.12;
      rk = 1 - smoothstep(0.93, 1, kk) * 0.6;
    }
    // das Ding rollt in die Ausgabe und wird herausgenommen
    if (!z.scam && kk > 0.58) {
      if (!r.ball || r.ball.userData.i !== z.i) {
        if (r.ball) r.ball.removeFromParent();
        r.ball = A.ball(z.f, z.kammer === 'spielzeug' || z.kammer === 'glibber');
        r.ball.userData.i = z.i;
      }
      r.ball.visible = true;
      const inHand = kk > 0.86;
      if (inHand) r.ball.position.set(target.x, target.y - 0.01, target.z + 0.015);
      else r.ball.position.set(k.x, k.y + T.flap.y + 0.022, k.front - 0.02 + smoothstep(0.58, 0.7, kk) * 0.02);
    } else if (r.ball) r.ball.visible = false;
    // Scambetrug: verdutzt in die leere Klappe (einmal je Ziehung)
    if (z.scam && kk > 0.8 && r.scamSeen !== z.i) {
      r.scamSeen = z.i;
      r.adam.setMood('startled', 1.4);
    }
    if (z.i !== r.lastI) {
      r.lastI = z.i;
      r.adam.lookAt(toBody(L.set(k.x, k.y + 0.4, k.front), new THREE.Vector3()).toArray(), z.dur + 0.2);
    }
  } else {
    if (r.ball) r.ball.visible = false;
    k.flap.rotation.x *= 0.8;
  }
  if (rk > 0) {
    toBody(target, reach.pos);
    reach.k = rk;
  } else reach.k = Math.max(0, reach.k - dt * 3);
  // am Ende: freut er sich (Ja), sonst ist er stolz auf die Ausbeute oder geknickt nach einem Scambetrug
  if (R.phase === 'fertig' && !r.rest) {
    r.rest = 1;
    // (ohne Jubeln mit dem Arm: das gibt es nur mit dem Bananensaft am Ladestopp, tools/winken2-test.mjs)
    if (R.ergebnis === 'ja') {
      r.adam.setMood('joy', 2.2);
      play(m.audio, 'ja');
    }
    else r.adam.setMood(R.z.scam ? 'ouch' : 'proud', 2);
  }
  // (Weltuhr wie Mini Adam im Wagen: Nach einer Pause rechnet seine Mimik keinen Schritt über die ganze Pause)
  r.adam.animate(m.worldT, { reach: reach.k > 0 ? reach : null, talk: 0 });
  // --- Kamera ---------------------------------------------------------------------------------------------------
  if (R.phase === 'fertig' || R.phase === 'ein') shot(KG_SHOTS.ende, k.x);
  else if (R.phase === 'ziehen' && z && !R.w.mash) {
    // nah dabei: bei der ersten Ziehung am Griff, dann im Wechsel; zur Klappe, wenn sie aufgeht
    const near = z.i % 3 !== 0;
    shot(near ? (z.k > 0.6 ? KG_SHOTS.klappe : KG_SHOTS.griff) : KG_SHOTS.totale, k.x);
  } else shot(KG_SHOTS.totale, k.x);
  return { inside: false };
}
