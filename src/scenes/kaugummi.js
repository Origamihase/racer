// Die Runde am Kaugummiautomaten (game/kaugummi.js): Mini Adam steht auf dem Karton vor dem Automaten, wirft eine Münze
// ein, dreht den Griff, öffnet die Klappe und nimmt, was kommt – oder schaut verdutzt in die leere Klappe (Scambetrug).
// Was die Szene vom Spiel braucht, holt sie über den Szenen-Kontext m (scenes/context.js); den Automaten baut die Welt
// (world/xxl/signs.js automat), Figur und Karton baut die Szene bei der ersten Runde.
//
// Ablauf (Zeiten aus KG): Abblenden aus der Sicht des Spielers, Schnitt auf den Automaten (die Figur im Auto ist so
// lange weg: Mini Adam ist ja ausgestiegen), Aufblenden; Kameras vom Gehweg – die Totale schräg von vorn, nah am Griff,
// nah an der Klappe –, am Ende Abblenden und zurück in die Sicht des Spielers. Der Wagen steht so lange (world.hold).
// Was dabei gesprochen wird (game/automatenrede.js), sieht man auch: Solange die Wette offen ist, steht Mini Adam mit dem
// Karton neben der Kammer, um die es geht, und schaut zu den Partypeople; liest das Sprachstudio die Wette vor, zeigt er
// auf die Kammer, und die Kamera rückt näher. Zum Ziehen steht er davor, und wie es ausging, hören wieder alle zusammen.
import * as THREE from 'three';
import { ziehungJetzt } from '../game/kaugummi.js';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKarton, KARTON, TEIL } from '../models/kaugummiautomat.js';
import { portrait } from '../ui/sicht.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { aussteigen, playerCam } from './aussteigen.js';
import { kgTon, play } from './kaugummi-ton.js';

/**
 * Kameras im Rahmen des Automaten (Ursprung: Fuß des Pfostens; +z zur Straße hin vor der Front, +x zum Gehweg): pos,
 * look, fov (Grad hoch) und quer (so viele Grad mindestens breit, 86 wie beim Fahren: main/kameras.js setFov); x relativ
 * zur Kammer der Wette. Alle vom Gehweg oder Streifen aus, nie von der Fahrbahn: Mini Adam von der Seite, den Automaten
 * schräg von vorn. rede: Mini Adam von vorn, neben ihm die Kammer der Wette, kammer: dasselbe näher, wenn er auf sie zeigt.
 * hoch: Hochkant schaut die Kamera so viel höher (m), das Bild rückt also nach unten – auf dem Handy liegt die Wette am Rand
 * sonst über seinen Augen.
 */
export const KG_SHOTS = {
  totale: { pos: [1.6, 1.3, 1.25], look: [0.1, 0.85, 0.05], fov: 48, quer: 86 },
  rede: { pos: [0.75, 1.2, 1.45], look: [-0.14, 0.98, 0.2], fov: 42, quer: 40, hoch: 0.16 },
  kammer: { pos: [0.34, 1.22, 1.05], look: [-0.17, 1.08, 0.15], fov: 38, quer: 42, hoch: 0.07 },
  griff: { pos: [1.0, 1.08, 0.72], look: [-0.02, 0.86, 0.12], fov: 34, quer: 86 },
  klappe: { pos: [0.85, 0.96, 0.66], look: [0, 0.78, 0.12], fov: 32, quer: 86 },
  ende: { pos: [2.0, 1.25, 1.9], look: [-0.1, 0.85, 0.2], fov: 50, quer: 86 },
};
/**
 * Wo Mini Adam steht: so weit vor der Front (Mitte des Kartons), beim Ziehen um dx zur Seite, damit die greifende Hand vor
 * der Kammer ist, und solange er zu den Partypeople schaut um neben, damit man die Kammer sieht (der Schnitt zum Ziehen und
 * danach überbrückt die paar Zentimeter). Die Kameras stehen auf der Seite der Mitte des Automaten, auf der Mini Adam nicht
 * steht (sie schauen über die Front zu ihm hin), und er greift und zeigt mit der Hand auf dieser Seite.
 */
export const KG_STAND = { z: 0.27, dx: 0.075, neben: 0.32 };
/** So weit steht er vom Automaten weggedreht (rad): zu den Partypeople, und wenn er auf die Kammer zeigt. */
export const KG_DREH = { rede: 2.1, zeigt: 1.9 };
/** So zügig (1/s) dreht er sich, und gleitet die Kamera: solange die Wette offen ist und am Ende näher an ihn heran. */
const KG_TEMPO = { dreh: 7, wette: 2.6, ende: 1.1 };

// on: Szene läuft, run: game.automat, A: der gebaute Automat (signs.automat), adam/karton: Figur und Karton,
// balls: was in der Klappe liegt (je Kammer), inside: Kamera im Cockpit, shown: Figur im Auto versteckt, ton: was in
// der laufenden Ziehung schon klang, tuer: Tür auf/zu geklungen, dreh: so weit steht er vom Automaten weggedreht (rad)
export const kgRun = { on: false, run: null, A: null, adam: null, karton: null, ball: null, inside: false, shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {}, dreh: KG_DREH.rede };
// die Kamera dieses Bilds im Rahmen des Automaten (shot): pos, look, fov, quer
const kam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 48, quer: 86 };
const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const L = new THREE.Vector3();
const reach = { side: 1, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3(0, -0.15, 1).normalize() };
// die andere Hand zeigt auf die Kammer: Er steht daneben und schaut an der Front entlang, sie ist die auf der Seite des Automaten
const zeig = { side: 1, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3(0, 0.4, 1).normalize() };

/** Steht die Runde (game.automat) und gibt es ihren Automaten in der Welt? Dann beginnt das Bild der Szene. */
export function kgBegin(run) {
  const A = m.xxl.signs && m.xxl.signs.automat(run.a.key);
  if (!A) return false;
  const r = kgRun;
  Object.assign(r, { on: true, run, A, inside: m.view === 'cockpit', shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {}, dreh: KG_DREH.rede });
  if (!r.adam) {
    r.adam = buildMiniAdam({ curved: true, seed: 11 });
    r.adam.setPose('stand');
    // (das Mikrofon der Standpose bleibt im Auto: beide Hände sind frei für Münze und Griff)
    r.adam.mic.visible = false;
    r.karton = buildKarton();
  }
  const k = A.kammer(run.col);
  // Karton vor der Kammer der Wette, Mini Adam darauf (stelleAdam)
  // die Kameras von der anderen Seite der Mitte (sg: +1 vom Gehweg aus, −1 vom Streifen zur Straße hin)
  r.sg = k.x > 0.01 ? -1 : 1;
  // (er schaut zur Front: Körper-+x zeigt dann zur Straße, also greift auf der Gehwegseite die linke Hand)
  reach.side = -r.sg;
  zeig.side = r.sg;
  reach.k = zeig.k = 0;
  r.karton.position.set(k.x, 0, k.front + KG_STAND.z);
  r.karton.rotation.y = 0.12;
  r.adam.root.position.set(k.x, KARTON.h, k.front + KG_STAND.z);
  r.adam.root.visible = false;
  r.karton.visible = false;
  A.group.add(r.karton, r.adam.root);
  shot(KG_SHOTS.totale, k.x);
  return true;
}

/** Nach game.update: Ist die Runde vorbei, ist auch die Szene vorbei (Figur zurück ins Auto). */
export function kgTick() {
  if (kgRun.on && (!m.game.automat || m.game.over)) kgStop();
}

export function kgStop() {
  const r = kgRun;
  // (alle Felder der Runde wie nach dem Laden – Audit 9, Befund ZS2, 16.12.2026)
  Object.assign(r, { on: false, run: null, inside: false, shown: false, lastI: 0, scamSeen: 0, rest: 0, ton: { i: 0, done: {} }, tuer: {}, dreh: KG_DREH.rede });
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

/**
 * Stellt die Kamera auf die Einstellung s des Automaten (dx: seitlich zur Kammer der Wette; x gespiegelt nach sg) – oder
 * lässt sie ein Stück (k 0 … 1) dorthin gleiten.
 */
function shot(s, dx = 0, k = 1) {
  const sg = kgRun.sg;
  const hoch = portrait(window.innerWidth, window.innerHeight) ? (s.hoch ?? 0) : 0;
  kam.pos.lerp(P.set(s.pos[0] * sg + dx, s.pos[1], s.pos[2]), k);
  kam.look.lerp(L.set(s.look[0] * sg + dx, s.look[1] + hoch, s.look[2]), k);
  kam.fov += (s.fov - kam.fov) * k;
  kam.quer += (s.quer - kam.quer) * k;
}

/** Die Kamera (kam) in die Welt stellen. */
function stelleKamera() {
  const g = kgRun.A.group;
  g.updateWorldMatrix(true, false);
  M.copy(g.matrixWorld);
  m.camera.position.copy(kam.pos).applyMatrix4(M);
  m.camera.lookAt(L.copy(kam.look).applyMatrix4(M));
  m.setFov(kam.fov, kam.quer);
}

/** Mini Adam und sein Karton: vor der Kammer (er zieht) oder daneben, zu den Partypeople gedreht. */
function stelleAdam(dt, zieht, zeigt) {
  const r = kgRun;
  const { x } = r.A.kammer(r.run.col);
  const weg = zieht ? KG_STAND.dx : KG_STAND.neben;
  r.adam.root.position.x = x - r.sg * weg;
  r.karton.position.x = x - r.sg * (weg - KG_STAND.dx);
  // (vor der Kammer steht er nach dem Schnitt gleich richtig, zu den Partypeople dreht er sich um)
  if (zieht) r.dreh = 0;
  else r.dreh += ((zeigt ? KG_DREH.zeigt : KG_DREH.rede) - r.dreh) * (1 - Math.exp(-dt * KG_TEMPO.dreh));
  r.adam.root.rotation.y = Math.PI - r.sg * r.dreh;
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
  const outside = aussteigen(R.phase, g.t - R.phaseT, r.tuer);
  const A = r.A;
  const k = A.kammer(R.col);
  r.adam.root.visible = r.karton.visible = outside;
  if (!outside) {
    r.inside = playerCam(dt);
    if (r.ball) r.ball.visible = false;
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  const { rede } = g.kaugummi;
  const z = ziehungJetzt(R, g.t);
  // (das Sprachstudio liest die Wette vor: Er zeigt auf die Kammer)
  const zeigt = R.phase === 'angebot' && rede.liestWette;
  // --- Kamera ---------------------------------------------------------------------------------------------------
  if (R.phase === 'fertig' || R.phase === 'ein') {
    if (r.rest) shot(KG_SHOTS.rede, k.x, 1 - Math.exp(-dt * KG_TEMPO.ende));
    else shot(KG_SHOTS.ende, k.x);
  } else if (z && !R.w.mash) {
    // nah dabei: bei der ersten Ziehung am Griff, dann im Wechsel; zur Klappe, wenn sie aufgeht
    const near = z.i % 3 !== 0;
    shot(near ? (z.k > 0.6 ? KG_SHOTS.klappe : KG_SHOTS.griff) : KG_SHOTS.totale, k.x);
  } else if (R.phase === 'ziehen' && z) shot(KG_SHOTS.totale, k.x);
  // (solange die Wette offen ist, gleitet sie: näher heran, wenn er auf die Kammer zeigt, und zurück)
  else shot(zeigt ? KG_SHOTS.kammer : KG_SHOTS.rede, k.x, 1 - Math.exp(-dt * KG_TEMPO.wette));
  stelleKamera();
  // --- wo er steht, wohin er sich dreht und schaut ------------------------------------------------------------------
  const zieht = R.phase === 'ziehen';
  stelleAdam(dt, zieht, zeigt);
  // (zur Kammer schaut er knapp vor das Fenster: So sieht man sein Gesicht noch schräg von vorn, mit den Augen darin)
  if (!zieht) r.adam.lookAt(toBody(zeigt ? L.set(k.x, k.y + 0.36, k.front + 0.22) : kam.pos, P).toArray(), 0.2);
  // --- die Ziehung: Münze, Griff, Klappe, Ding --------------------------------------------------------------------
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
  zeig.k = zieht ? 0 : clamp(zeig.k + (zeigt ? dt : -dt) * 3, 0, 1);
  if (zeigt) toBody(P.set(k.x, k.y + TEIL.win.y0, k.front + 0.05), zeig.pos);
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
  r.adam.animate(m.worldT, { reach: reach.k > 0 ? reach : null, reach2: zeig.k > 0 ? zeig : null, talk: rede.mund ? 1 : 0 });
  return { inside: false };
}
