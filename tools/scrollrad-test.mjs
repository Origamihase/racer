// Die Scrollräder am Lenkrad glitzern nicht (Testfahrt 19.12.2026: „Elemente im Cockpit flimmern leicht“, die beiden
// Scrollräder links und rechts vom LIVE-Logo). Die Rolle war Klavierlack mit 18 Riffeln auf 36 Ecken rundherum: Die
// Flächen standen im Zickzack, jede spiegelte den Himmel als eigenen hellen Punkt, und schon das feine Vibrieren des
// Kopfs ließ diese Punkte Bild für Bild von Riffel zu Riffel springen. Geprüft an der Geometrie (ohne Grafik):
//   – die Rolle liegt in einem matten Material (soft), nicht im Klavierlack (gloss) oder Metall (satin),
//   – jede Riffel ist aus mindestens vier Ecken rundherum gebaut, und benachbarte Ecken auf der Lauffläche knicken
//     höchstens 35° gegeneinander (vorher: Zickzack, jede zweite Ecke außen),
//   – der Satinring um die Rolle ist im Querschnitt rund genug (Normalen benachbarter Ecken höchstens 40° auseinander).
// Gegenprobe im Lauf: dieselbe Rolle mit 36 Ecken knickt über die Grenze.
import * as THREE from 'three';
import { buildWheelParts, SCROLLRAD } from '../src/cockpit/wheel.js';
import { lathe } from '../src/cockpit/parts.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('✗ ' + msg);
  }
}

const L = { leather: [], soft: [], satin: [], gloss: [] };
buildWheelParts(L);

/** Teile nahe der Mitte eines Scrollrads (x = ±0,093, y = −0,0122), nach Material. */
function teileAmRad(s) {
  const out = [];
  for (const [mat, list] of Object.entries(L)) {
    for (const g of list) {
      const p = g.attributes.position;
      let x = 0;
      let y = 0;
      let z = 0;
      for (let i = 0; i < p.count; i++) {
        x += p.getX(i);
        y += p.getY(i);
        z += p.getZ(i);
      }
      x /= p.count;
      y /= p.count;
      z /= p.count;
      if (Math.abs(x - s * 0.093) < 0.003 && Math.abs(y + 0.0122) < 0.003) out.push({ mat, g, c: new THREE.Vector3(x, y, z) });
    }
  }
  return out;
}

/** Größter Knick zwischen benachbarten Ecken rundherum auf der Lauffläche einer Rolle (Achse x durch c). */
function knickLauf(g, c) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  // Lauffläche: die äußersten Ecken in der Mitte der Breite (|x − c.x| klein)
  let rMax = 0;
  for (let i = 0; i < p.count; i++) rMax = Math.max(rMax, Math.hypot(p.getY(i) - c.y, p.getZ(i) - c.z));
  const punkte = new Map();
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getY(i) - c.y, p.getZ(i) - c.z);
    if (Math.abs(p.getX(i) - c.x) > 0.0006 || r < rMax * 0.85) continue;
    const w = Math.round(Math.atan2(p.getZ(i) - c.z, p.getY(i) - c.y) * 1e4);
    if (!punkte.has(w)) punkte.set(w, new THREE.Vector3().fromBufferAttribute(n, i));
  }
  const reihe = [...punkte.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
  let max = 0;
  for (let i = 0; i < reihe.length; i++) max = Math.max(max, reihe[i].angleTo(reihe[(i + 1) % reihe.length]) * (180 / Math.PI));
  return { ecken: reihe.length, max };
}

/** Rolle wie in wheel.js bauen, mit beliebig vielen Ecken (für die Gegenprobe). */
function rolle(ecken) {
  const roll = lathe([[0, -0.0036], [0.0066, -0.0036, 0.0012], [0.0074, 0, 0.002], [0.0066, 0.0036, 0.0012], [0, 0.0036]], ecken, 2);
  const pos = roll.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = 1 + 0.07 * Math.max(0, Math.cos(Math.atan2(x, z) * 18)) * Math.min(1, Math.hypot(x, z) / 0.0066);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  roll.computeVertexNormals();
  roll.rotateZ(Math.PI / 2);
  return roll;
}

const KNICK = 35;
const RING = 40;
const werte = [];
for (const s of [-1, 1]) {
  const teile = teileAmRad(s);
  // die Rolle: das Teil mit den meisten Ecken, dessen Mitte vor der Speiche liegt (Mulde und Ring sind flacher)
  const rollen = teile.filter((t) => t.g.attributes.position.count >= SCROLLRAD.ecken * 10).sort((a, b) => b.g.attributes.position.count - a.g.attributes.position.count);
  ok(rollen.length >= 1, `Scrollrad ${s}: keine Rolle gefunden`);
  if (!rollen.length) continue;
  const r = rollen[0];
  ok(r.mat === 'soft', `Scrollrad ${s}: Die Rolle liegt im Material ${r.mat} statt im matten soft (Glanz glitzert beim Wackeln)`);
  ok(SCROLLRAD.ecken >= 4 * SCROLLRAD.riffeln, `Scrollrad ${s}: ${SCROLLRAD.ecken} Ecken für ${SCROLLRAD.riffeln} Riffeln (mindestens 4 je Riffel)`);
  const k = knickLauf(r.g, r.c);
  werte.push(k.max);
  ok(k.ecken >= 4 * SCROLLRAD.riffeln, `Scrollrad ${s}: nur ${k.ecken} Ecken rundherum auf der Lauffläche`);
  ok(k.max <= KNICK, `Scrollrad ${s}: Lauffläche knickt um ${k.max.toFixed(1)}° zwischen zwei Ecken (Grenze ${KNICK}°)`);
  // Ring: Satin, Querschnitt fein genug
  const ring = teile.find((t) => t.mat === 'satin' && t.g.attributes.position.count > 200);
  ok(!!ring, `Scrollrad ${s}: kein Satinring`);
  if (ring) {
    ok(360 / SCROLLRAD.ringEcken <= RING, `Scrollrad ${s}: Ring mit ${SCROLLRAD.ringEcken} Ecken im Querschnitt (Normalen ${(360 / SCROLLRAD.ringEcken).toFixed(0)}° auseinander, Grenze ${RING}°)`);
    let max = 0;
    const g = ring.g;
    const n = g.attributes.normal;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let t = 0; t < n.count; t += 3) {
      for (const [i, j] of [[0, 1], [1, 2], [0, 2]]) max = Math.max(max, a.fromBufferAttribute(n, t + i).angleTo(b.fromBufferAttribute(n, t + j)) * (180 / Math.PI));
    }
    ok(max <= RING, `Scrollrad ${s}: Normalen im Ring springen um ${max.toFixed(1)}° in einem Dreieck (Grenze ${RING}°)`);
  }
}

// Gegenprobe: die alte Rolle (36 Ecken, Riffeln als Spitzen) knickt über die Grenze
{
  const alt = rolle(36);
  const k = knickLauf(alt, new THREE.Vector3());
  ok(k.max > KNICK, `Gegenprobe: Die alte Rolle mit 36 Ecken knickt nur ${k.max.toFixed(1)}° – die Prüfung sieht das Zickzack nicht`);
}

if (fails) {
  console.error(`scrollrad-test: ${fails} von ${checks} Prüfungen FEHLER`);
  process.exit(1);
}
console.log(`scrollrad-test: ${checks} Prüfungen in Ordnung (Lauffläche knickt höchstens ${Math.max(...werte).toFixed(1)}°)`);
