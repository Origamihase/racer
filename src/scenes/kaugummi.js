// Die Runde am Kaugummiautomaten (game/kaugummi.js): Mini Adam steht auf dem Karton vor dem Automaten und dreht den Griff,
// die andere Hand hält er unter die Klappe und nimmt, was kommt – oder schaut verdutzt in die leere Klappe (Scambetrug).
// Die Münze löst eine Umdrehung aus. Nach der Landung liegen bis zu zwei Kugeln in der Hand.
// Was die Szene vom Spiel braucht, holt sie über den Szenen-Kontext m (scenes/context.js); den Automaten baut die Welt
// (world/xxl/signs.js automat), Figur und Karton baut die Szene bei der ersten Runde.
//
// Ablauf (Zeiten aus KG): Abblenden aus der Sicht des Spielers, Schnitt auf den Automaten (die Figur im Auto ist so
// lange weg: Mini Adam ist ja ausgestiegen), Aufblenden; Kameras vom Gehweg, am Ende Abblenden und zurück in die Sicht des
// Spielers. Der Wagen steht so lange (world.hold). Solange gezogen wird, bleibt die Kamera, wo sie ist:
// Was dabei gesprochen wird (game/automatenrede.js), sieht man auch: Bis es losgeht, steht Mini Adam mit dem Karton neben
// der Kammer, um die es geht, und schaut zu den Partypeople; erklärt das Sprachstudio die Wette, zeigt er auf die Kammer,
// und die Kamera rückt näher. Zum Ziehen steht er davor, und wie es ausging, hören wieder alle zusammen.
import * as THREE from 'three';
import { buildMiniAdam } from '../models/miniAdam.js';
import { buildKarton, KARTON, TEIL } from '../models/kaugummiautomat.js';
import { portrait } from '../ui/sicht.js';
import { clamp, smoothstep } from '../util.js';
import { m } from './context.js';
import { aussteigen, playerCam } from './aussteigen.js';
import { insFreie } from './freiblick.js';
import { kgTon, tonNeu, play } from './kaugummi-ton.js';

/**
 * Kameras im Rahmen des Automaten (Ursprung: Fuß des Pfostens; +z zur Straße hin vor der Front, +x zum Gehweg): pos,
 * look, fov (Grad hoch) und quer (so viele Grad mindestens breit, 86 wie beim Fahren: main/kameras.js setFov); x relativ
 * zur Kammer der Wette. Alle vom Gehweg oder Streifen aus, nie von der Fahrbahn: Mini Adam von der Seite, den Automaten
 * schräg von vorn. rede: Mini Adam von vorn, neben ihm die Kammer der Wette, kammer: dasselbe näher, wenn er auf sie zeigt,
 * ziehen: er dreht am Griff.
 * look liegt nicht in der Mitte des Fensters, sondern in der Mitte dessen, was Info-Feld, Chat und die Tafel frei lassen
 * (freiblick.js). Hochkant ist das nur ein Streifen: Dort schaut sie ihm immer in die Augen (AUGEN).
 */
export const KG_SHOTS = {
  totale: { pos: [1.6, 1.3, 1.25], look: [0.1, 0.85, 0.05], fov: 48, quer: 86 },
  rede: { pos: [0.75, 1.2, 1.45], look: [-0.14, 0.98, 0.2], fov: 42, quer: 40 },
  kammer: { pos: [0.34, 1.22, 1.05], look: [-0.17, 1.08, 0.15], fov: 38, quer: 42 },
  ziehen: { pos: [1.12, 1.16, 0.86], look: [-0.06, 0.95, 0.14], fov: 40, quer: 40 },
  ende: { pos: [2.0, 1.25, 1.9], look: [-0.1, 0.85, 0.2], fov: 50, quer: 86 },
};
/** So hoch über dem Gehweg sind Mini Adams Augen, wenn er auf dem Karton steht (m). */
const AUGEN = 1.15;
/**
 * Wo Mini Adam steht: so weit vor der Front (Mitte des Kartons), beim Ziehen um dx zur Seite, damit die greifende Hand vor
 * der Kammer ist, und solange er zu den Partypeople schaut um neben, damit man die Kammer sieht (der Schnitt zum Ziehen und
 * danach überbrückt die paar Zentimeter). Die Kameras stehen auf der Seite der Mitte des Automaten, auf der Mini Adam nicht
 * steht (sie schauen über die Front zu ihm hin), und er greift und zeigt mit der Hand auf dieser Seite.
 */
export const KG_STAND = { z: 0.27, dx: 0.075, neben: 0.32 };
/** So weit steht er vom Automaten weggedreht (rad): zu den Partypeople, und wenn er auf die Kammer zeigt. */
export const KG_DREH = { rede: 2.1, zeigt: 1.9 };
/**
 * Licht auf Mini Adam und den Automaten, wenn es dunkel ist (Stärke bei Nacht, woher und wohin wie bei den Kameras): die
 * Innenraumleuchte des Wagens wie beim Einkauf (scenes/marktkauf.js MK_LICHT). Bis zum 2.1.2027 blieb sie im Wagen, und er
 * stand nachts als Umriss da.
 */
export const KG_LICHT = { nacht: 4.5, von: [0.72, 1.9, 1.3], zu: [-0.12, 0.95, 0.16] };
/** Wie hell die Leuchte des Wagens (main.js cabinLight) am Automaten ist, nacht: 0 Tag … 1 Nacht. */
export const kgLicht = (nacht) => KG_LICHT.nacht * nacht;
/** So zügig (1/s) dreht er sich, und gleitet die Kamera: solange die Wette offen ist und am Ende näher an ihn heran. */
const KG_TEMPO = { dreh: 7, wette: 2.6, ende: 1.1 };

const GRIFF_R = TEIL.knob.bar * 0.35;
/**
 * An der Klappe (Sekunden, von der Landung an): auf – so lange braucht sie auf, steht – so lange bleibt sie offen, zu – so
 * lange fällt sie zu; hand – dann liegt das Ding in der Hand. offen: so weit geht sie auf (rad).
 */
const KLAPPE = { auf: 0.1, steht: 0.12, zu: 0.12, hand: 0.19, offen: 1.05 };

// on: Szene läuft, run: game.automat, A: der gebaute Automat (signs.automat), adam/karton: Figur und Karton,
// kugeln: was zuletzt aus der Klappe kam, inside: Kamera im Cockpit, shown: Figur im Auto versteckt, zog: Die Kamera steht
// schon beim Ziehen, c: die Ziehung, die zuletzt gelandet ist, rest: Der Ausgang ist gezeigt, ton: was schon klang
// (kaugummi-ton.js), tuer: Tür auf/zu geklungen, dreh: so weit steht er vom Automaten weggedreht (rad)
const leer = () => ({ inside: false, shown: false, zog: false, c: null, rest: 0, ton: tonNeu(), tuer: {}, dreh: KG_DREH.rede });
export const kgRun = { on: false, run: null, A: null, adam: null, karton: null, kugeln: [], ...leer() };
// die Kamera dieses Bilds im Rahmen des Automaten (shot): pos, look, fov, quer
const kam = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 48, quer: 86 };
const M = new THREE.Matrix4();
const P = new THREE.Vector3();
const L = new THREE.Vector3();
const reach = { side: 1, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3(0, -0.15, 1).normalize() };
// die andere Hand zeigt auf die Kammer: Er steht daneben und schaut an der Front entlang, sie ist die auf der Seite des
// Automaten. Beim Ziehen hält er sie offen unter die Klappe
const zeig = { side: 1, pos: new THREE.Vector3(), k: 0, palm: new THREE.Vector3() };
const HAND = { zeigt: new THREE.Vector3(0, 0.4, 1).normalize(), offen: new THREE.Vector3(0, 1, 0.25).normalize() };

/** Steht die Runde (game.automat) und gibt es ihren Automaten in der Welt? Dann beginnt das Bild der Szene. */
export function kgBegin(run) {
  const A = m.xxl.signs && m.xxl.signs.automat(run.a.key);
  if (!A) return false;
  const r = kgRun;
  Object.assign(r, leer(), { on: true, run, A, inside: m.view === 'cockpit' });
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
  for (const o of leuchte()) o.userData.woanders = new THREE.Vector3();
  return true;
}

/** Die Leuchte des Wagens und die Stelle, auf die sie zeigt. */
const leuchte = () => [m.tesla.cabinLight, m.tesla.cabinLight.target];

/** Nach game.update: Ist die Runde vorbei, ist auch die Szene vorbei (Figur zurück ins Auto). */
export function kgTick() {
  if (kgRun.on && (!m.game.automat || m.game.over)) kgStop();
}

export function kgStop() {
  const r = kgRun;
  // (alle Felder der Runde wie nach dem Laden – Audit 9, Befund ZS2, 16.12.2026)
  Object.assign(r, leer(), { on: false, run: null });
  if (r.adam) r.adam.root.removeFromParent();
  if (r.karton) r.karton.removeFromParent();
  for (const ball of r.kugeln) ball.removeFromParent();
  r.kugeln.length = 0;
  if (r.A) for (let i = 0; i < 8 && r.A.kammer(i); i++) {
    r.A.kammer(i).knob.rotation.z = 0;
    r.A.kammer(i).flap.rotation.x = 0;
  }
  r.A = null;
  for (const o of leuchte()) o.userData.woanders = null;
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
  kam.pos.lerp(P.set(s.pos[0] * sg + dx, s.pos[1], s.pos[2]), k);
  kam.look.lerp(L.set(s.look[0] * sg + dx, s.look[1], s.look[2]), k);
  kam.fov += (s.fov - kam.fov) * k;
  kam.quer += (s.quer - kam.quer) * k;
}

/** Die Kamera (kam) in die Welt stellen, ihr Ziel in die Mitte der freien Fläche neben der Tafel (freiblick.js). */
function stelleKamera() {
  const { camera } = m;
  const g = kgRun.A.group;
  g.updateWorldMatrix(true, false);
  M.copy(g.matrixWorld);
  camera.position.copy(kam.pos).applyMatrix4(M);
  // Auch beim Drehen des Handys mitten in einer Ziehung das Ziel sofort anpassen.
  L.copy(kam.look);
  if (portrait(window.innerWidth, window.innerHeight)) L.y = AUGEN;
  camera.lookAt(L.applyMatrix4(M));
  insFreie(kam.fov, kam.quer);
  // nachts leuchtet die Lampe aus dem Wagen schräg von vorn auf ihn (main.js cabinLight)
  const { x } = kgRun.A.kammer(kgRun.run.col);
  for (const [o, [lx, ly, lz]] of [[leuchte()[0], KG_LICHT.von], [leuchte()[1], KG_LICHT.zu]]) o.userData.woanders.set(x + lx * kgRun.sg, ly, lz).applyMatrix4(M);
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
    for (const ball of r.kugeln) ball.visible = false;
    return { inside: r.inside };
  }
  r.inside = false;
  m.drone.init = false;
  const { rede } = g.kaugummi;
  // (das Sprachstudio erklärt die Wette: Er zeigt auf die Kammer)
  const zeigt = R.phase === 'angebot' && rede.liestWette;
  const zieht = R.phase === 'ziehen';
  // --- Kamera ---------------------------------------------------------------------------------------------------
  if (R.phase === 'fertig' || R.phase === 'ein') {
    if (r.rest) shot(KG_SHOTS.rede, k.x, 1 - Math.exp(-dt * KG_TEMPO.ende));
    else shot(KG_SHOTS.ende, k.x);
  } else if (zieht) {
    if (!r.zog) shot(KG_SHOTS.ziehen, k.x);
    r.zog = true;
  } else shot(zeigt ? KG_SHOTS.kammer : KG_SHOTS.rede, k.x, 1 - Math.exp(-dt * KG_TEMPO.wette));
  stelleKamera();
  // --- wo er steht, wohin er sich dreht und schaut ------------------------------------------------------------------
  stelleAdam(dt, zieht, zeigt);
  // (zur Kammer schaut er knapp vor das Fenster: So sieht man sein Gesicht noch schräg von vorn, mit den Augen darin)
  const blick = zieht || zeigt ? L.set(k.x + (zieht ? r.sg * 0.1 : 0), k.y + 0.36, k.front + (zieht ? 0.1 : 0.22)) : kam.pos;
  r.adam.lookAt(toBody(blick, P).toArray(), 0.2);
  // --- Griff, Klappe, Ding ------------------------------------------------------------------------------------------
  // was man sieht, hört man auch (scenes/kaugummi-ton.js)
  kgTon(R, g.t, r.ton, m.audio);
  if (zieht) {
    const zug = R.faellt;
    const a = zug ? Math.PI * 2 * smoothstep(0, zug.dur, g.t - zug.t0) : 0;
    k.knob.rotation.z = -a;
    P.set(k.x + r.sg * Math.cos(a) * GRIFF_R, k.y + TEIL.knob.y - r.sg * Math.sin(a) * GRIFF_R, k.front + 0.05);
    toBody(P, reach.pos);
  }
  reach.k = clamp(reach.k + (zieht ? dt : -dt) * 4, 0, 1);
  // was gelandet ist, seit die Szene zuletzt nachsah (auch die letzte Ziehung, mit der die Wette entschieden ist)
  const c = R.schale.at(-1);
  const seit = c ? g.t - c.t0 - c.dur : -1;
  if (c && r.c !== c) {
    r.c = c;
    for (const ball of r.kugeln) ball.removeFromParent();
    r.kugeln = c.farben.map((f) => A.ball(f));
    // Scambetrug: verdutzt in die leere Klappe
    if (c.scam) r.adam.setMood('startled', 1.4);
  }
  const { auf, steht, zu, offen, hand } = KLAPPE;
  const klappe = seit < 0 ? 0 : smoothstep(0, auf, seit) * (1 - smoothstep(auf + steht, auf + steht + zu, seit));
  k.flap.rotation.x = -klappe * offen;
  // die andere Hand: offen unter der Klappe, oder sie zeigt auf die Kammer
  P.set(k.x - r.sg * 0.03, k.y + TEIL.flap.y - 0.012, k.front + 0.085);
  for (const [i, ball] of r.kugeln.entries()) {
    const q = zieht ? smoothstep(0, hand, seit) : 0;
    ball.visible = zieht ? seit < auf + steht + zu : klappe > 0;
    const dx = (i - (r.kugeln.length - 1) / 2) * TEIL.ball * 2.1;
    ball.position.set(k.x + dx + (P.x - k.x) * q, k.y + TEIL.flap.y + 0.022 - 0.012 * q, k.front - 0.02 + (P.z - k.front + 0.02) * q);
  }
  zeig.k = clamp(zeig.k + (zeigt || zieht ? dt : -dt) * 3, 0, 1);
  if (zieht) toBody(P, zeig.pos);
  else if (zeigt) toBody(P.set(k.x, k.y + TEIL.win.y0, k.front + 0.05), zeig.pos);
  if (zieht || zeigt) zeig.palm.copy(zieht ? HAND.offen : HAND.zeigt);
  // am Ende freut er sich, oder er ist geknickt (ohne Jubeln mit dem Arm: das gibt es nur mit dem Bananensaft am
  // Ladestopp, tools/winken2-test.mjs)
  if (R.phase === 'fertig' && !r.rest) {
    r.rest = 1;
    const freut = R.tipp ? R.geschafft : R.chatRichtig;
    r.adam.setMood(freut ? 'joy' : 'ouch', 2.2);
    play(m.audio, freut ? 'ja' : 'nein');
  }
  // (Weltuhr wie Mini Adam im Wagen: Nach einer Pause rechnet seine Mimik keinen Schritt über die ganze Pause)
  r.adam.animate(m.worldT, { reach: reach.k > 0 ? reach : null, reach2: zeig.k > 0 ? zeig : null, talk: rede.mund ? 1 : 0 });
  return { inside: false };
}
