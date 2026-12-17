// Orbit-Kamera der Drohne (src/camera/orbit.js) ohne Browser: Der Tesla steht (Abspann) oder rollt, Autos und Lkw
// überholen auf allen Spuren, einige wechseln die Spur. Geprüft je Saat über 3 Minuten:
// - der Zielpunkt bleibt über der eigenen Fahrbahn (xMin … xMax), nie höher als yMax und nie steiler als 30° auf den Wagen,
// - er steht nie in einem Fahrzeug (nach der Notbremse lift, wie placeDrone sie anwendet),
// - die Kamera dreht nie schneller als beim Ausweichen erlaubt (wEsc) und bleibt nicht ewig stehen,
// - ein Lkw verdeckt den Tesla (Blick von der Kamera auf die Wagenmitte) nur selten: Sie weicht ihnen aus.
// Abseits der Autobahn (Code-Audit 8, Befund CM-3: sie kreiste dort mit den festen Grenzen der Autobahn über
// Parkstreifen und Gehweg, unter Markisen und Marktständen und durch den Brunnen) steht der Wagen auf einer echten Reise
// (Erlensee → Hanau) je 2 Minuten im Ort (rechts und links), am Brunnenplatz neben der Insel, auf dem Zubringer
// (Landstraße, rechts und links), auf der Ausfahrt, im Startort und auf der Autobahn; die Grenzen kommen wie im Spiel aus
// main/kameras.js orbitBounds. Geprüft je Bild: Die Kamera bleibt über dem Asphalt bzw. zwischen den Bordsteinen des
// Abschnitts an ihrer eigenen Stelle der Straße (roadkit.js crossSection; Autobahn wie bisher), nie über einer
// Brunneninsel, nie dichter als 4 m neben dem Wagen (gequetscht), und wo Platz für einen Bogen ist, bleibt sie nicht
// stehen.
// node tools/orbit-test.mjs
import { ROAD } from '../src/textures.js';
import { mulberry32 } from '../src/util.js';
import { ORBIT, createOrbitCam } from '../src/camera/orbit.js';
import { orbitBounds } from '../src/main/kameras.js';
import { findPlace } from '../src/map/graph.js';
import { Trip } from '../src/game/trip.js';
import { autoTarget, squareOf } from '../src/world/xxl/plan.js';
import { crossSection } from '../src/world/xxl/roadkit.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return true;
  fails++;
  if (fails <= 20) console.error('FEHLER: ' + msg);
  return false;
}

/** Geht die Strecke a→b durch den Quader [x0,x1]×[0,y1]×[z0,z1]? */
function through(a, b, x0, x1, y1, z0, z1) {
  let t0 = 0;
  let t1 = 1;
  for (const [o, d, mn, mx] of [[a.x, b.x - a.x, x0, x1], [a.y, b.y - a.y, 0, y1], [a.z, b.z - a.z, z0, z1]]) {
    if (Math.abs(d) < 1e-9) {
      if (o < mn || o > mx) return false;
      continue;
    }
    const ta = (mn - o) / d;
    const tb = (mx - o) / d;
    t0 = Math.max(t0, Math.min(ta, tb));
    t1 = Math.min(t1, Math.max(ta, tb));
  }
  return t0 <= t1;
}

const LANES = [0, 1, 2].map((i) => ROAD.laneCenter(i));
const DT = 1 / 30;

function run(seed, standing) {
  const rnd = mulberry32(seed);
  const p = { x: LANES[1 + Math.floor(rnd() * 2)], s: 0, speed: standing ? 0 : 18, len: 4.7, w: 1.9 };
  const cars = [];
  // (wie ein Spurwechsel weiterläuft, sagt der Verkehr der Kamera: Traffic.querIn – hier nach der Uhr dieser Attrappe)
  const querIn = (c, tau) => {
    const ch = c.change;
    if (!ch) return c.x;
    const k = Math.min(1, Math.max(0, (ch.t + tau - ch.delay) / ch.dur));
    return LANES[ch.from] + (LANES[ch.to] - LANES[ch.from]) * k * k * (3 - 2 * k);
  };
  const traffic = { cars, querIn };
  const spawn = (s) => {
    const tall = rnd() < 0.3;
    const lane = Math.floor(rnd() * LANES.length);
    cars.push({
      s, x: LANES[lane], lane, w: tall ? 2.5 : 1.85, len: tall ? 12 + rnd() * 4 : 4.3, v: { height: tall ? 3.6 : 1.5 },
      speed: (tall ? 22 : 30) + rnd() * 8, change: null,
    });
  };
  for (let i = 0; i < 6; i++) spawn(p.s - 60 + rnd() * 160);
  const cam = createOrbitCam(traffic);
  let hidden = 0;
  let still = 0;
  let longestStill = 0;
  let prevA = null;
  const what = `Saat ${seed}${standing ? ', stehend' : ''}`;
  for (let i = 0; i < 180 / DT; i++) {
    const t = i * DT;
    const pos = cam.target(p, DT, t, i === 0).clone();
    cam.lift(pos, p);
    const where = `${what}, ${t.toFixed(1)} s`;
    ok(pos.x >= ORBIT.xMin - 1e-6 && pos.x <= ORBIT.xMax + 1e-6, `${where}: neben der Fahrbahn (x ${pos.x.toFixed(2)})`);
    ok(pos.y <= ORBIT.yMax + 1e-6, `${where}: zu hoch (${pos.y.toFixed(2)} m)`);
    ok(pos.y <= 0.9 + Math.hypot(pos.x - p.x, pos.z) * 0.58 + 1e-6, `${where}: steiler als 30° auf den Wagen`);
    const mid = { x: p.x, y: 0.9, z: 0 };
    if (cars.some((c) => c.v.height > 2 && through(pos, mid, c.x - c.w / 2, c.x + c.w / 2, c.v.height, p.s - c.s - c.len / 2, p.s - c.s + c.len / 2))) hidden += DT;
    for (const c of cars) {
      const inside = Math.abs(pos.x - c.x) < c.w / 2 && Math.abs(pos.z - (p.s - c.s)) < c.len / 2 && pos.y < c.v.height;
      ok(!inside, `${where}: Kamera steht in einem Fahrzeug (${c.v.height > 2 ? 'Lkw' : 'Auto'})`);
    }
    if (prevA !== null) {
      let d = cam.state.a - prevA;
      if (Math.abs(d) > Math.PI) d -= Math.sign(d) * 2 * Math.PI;
      ok(Math.abs(d) / DT <= ORBIT.wEsc + 1e-6, `${where}: dreht zu schnell (${(Math.abs(d) / DT).toFixed(2)} rad/s)`);
      still = Math.abs(d) < 1e-6 ? still + DT : 0;
      longestStill = Math.max(longestStill, still);
    }
    prevA = cam.state.a;
    // Verkehr: fahren, gelegentlich die Spur wechseln, hinten neue, vorne weg
    p.s += p.speed * DT;
    for (const c of cars) {
      c.s += c.speed * DT;
      if (c.change) {
        c.change.t += DT;
        const k = Math.min(1, Math.max(0, (c.change.t - c.change.delay) / c.change.dur));
        c.x = LANES[c.change.from] + (LANES[c.change.to] - LANES[c.change.from]) * k * k * (3 - 2 * k);
        if (k >= 1) {
          c.lane = c.change.to;
          c.change = null;
        }
      } else if (rnd() < DT / 20) {
        const to = c.lane + (c.lane === 0 ? 1 : c.lane === LANES.length - 1 ? -1 : rnd() < 0.5 ? -1 : 1);
        c.change = { from: c.lane, to, t: 0, delay: 0, dur: 3 };
      }
    }
    for (let k = cars.length - 1; k >= 0; k--) if (cars[k].s > p.s + 150) cars.splice(k, 1);
    while (cars.length < 6) spawn(p.s - 80 - rnd() * 40);
  }
  hiddenAll.push(hidden / 180);
  ok(longestStill < 60, `${what}: Kamera stand ${longestStill.toFixed(0)} s am Stück still`);
}

// Ohne Ausweichen (nur steigen) wären es im Mittel 7,8 % – mit 5,5 %; die Saaten stehen fest, also auch die Zahl.
const HIDDEN_MAX = 0.065;
const hiddenAll = [];
for (let seed = 1; seed <= 6; seed++) {
  run(seed, true);
  run(seed + 100, false);
}
const hiddenMean = hiddenAll.reduce((a, b) => a + b, 0) / hiddenAll.length;
ok(hiddenMean < HIDDEN_MAX, `Lkw verdecken den Tesla im Mittel ${(hiddenMean * 100).toFixed(1)} % der Zeit (erlaubt ${HIDDEN_MAX * 100} %)`);
console.log(`Orbit-Kamera: ${checks} Prüfungen, verdeckt ${hiddenAll.map((h) => (h * 100).toFixed(1)).join(' / ')} %`);

// --- abseits der Autobahn (Code-Audit 8, Befund CM-3) --------------------------------------------------------------
/** Asphalt (bzw. Bordsteine) an der Stelle u des Wegs, auf der Autobahn wie bisher; null, wo der Weg nicht hinreicht. */
function asphalt(L, u) {
  let i = L.length - 1;
  while (i > 0 && u < L[i].s0) i--;
  const sec = L[i];
  if (u < sec.s0 || u > sec.s1) return null;
  if (sec.kind === 'ab') return { lo: ROAD.left + 0.25, hi: ROAD.right + 0.4, kind: 'ab' };
  const X = crossSection(sec, L[i - 1], L[i + 1], u, {});
  return { lo: X.aL, hi: X.aR, kind: sec.kind };
}
const NAH = 4;
const ABSEITS = [
  // [Name, Stelle der Reise (m), Wagen x, Art des Abschnitts, Platz für einen Bogen?]
  ['Ort, rechte Spur', 3050, 9, 'stadt', true],
  ['Ort, linke Spur', 3050, 5.75, 'stadt', true],
  ['Brunnenplatz Hanau, am Haltepunkt', null, 9, 'stadt', true],
  ['Zubringer (Landstraße), rechte Spur', 2650, 9, 'zub', true],
  ['Zubringer (Landstraße), linke Spur', 2650, 5.5, 'zub', true],
  ['Ausfahrt', 2330, 9, 'ramp', false],
  ['Startort Erlensee', 0, 9, 'stadt', true],
  ['Autobahn', 1500, ROAD.laneCenter(3), 'ab', true],
];
const abseits = [];
for (const [name, at, x, kind, bogen] of ABSEITS) {
  const trip = new Trip({ rng: mulberry32(1) });
  trip.setTarget(findPlace('Hanau'));
  // bis an die Stelle, in der Spur des Autopiloten (Ausfahrt nach Hanau); am Brunnenplatz bis an den Haltepunkt
  let s = 0;
  const halt = () => trip.cur.sections.map(squareOf).find((q) => q && q.stop > trip.s - 1);
  for (; at === null ? !(halt() && s >= halt().stop) : s < at; s += 1) trip.update(s, autoTarget(trip, null));
  s = at === null ? halt().stop : at;
  trip.update(s, x);
  const L = trip.cur.sections;
  const what = `${name} (x ${x})`;
  if (!ok(trip.section.kind === kind, `${what}: Der Wagen steht auf ${trip.section.kind}, nicht auf ${kind}`)) continue;
  const p = { x, s, speed: 0, len: 4.7, w: 1.9 };
  const cam = createOrbitCam({ cars: [] }, (q, out) => orbitBounds(trip, q.s, out));
  const inseln = L.map(squareOf).filter(Boolean);
  if (at === null) ok(inseln.length === 1, `${what}: keine Brunneninsel auf dem Weg`);
  let still = 0;
  let longestStill = 0;
  let prevA = null;
  let xlo = Infinity;
  let xhi = -Infinity;
  let near = Infinity;
  let fehler = 0;
  for (let i = 0; i < 120 / DT && fehler < 3; i++) {
    const t = i * DT;
    const pos = cam.target(p, DT, t, i === 0);
    const where = `${what}, ${t.toFixed(1)} s`;
    const a = asphalt(L, s - pos.z);
    const vorher = fails;
    if (a) ok(pos.x >= a.lo - 1e-6 && pos.x <= a.hi + 1e-6, `${where}: neben dem Asphalt (${a.kind}: x ${pos.x.toFixed(2)}, erlaubt ${a.lo.toFixed(2)} … ${a.hi.toFixed(2)})`);
    for (const q of inseln) {
      const d = Math.hypot(pos.x - q.x, pos.z - (s - q.s));
      ok(d >= q.r, `${where}: über der Brunneninsel (${d.toFixed(2)} m von ihrer Mitte, Radius ${q.r})`);
    }
    const dist = Math.hypot(pos.x - p.x, pos.z);
    ok(dist >= NAH, `${where}: ${dist.toFixed(2)} m neben dem Wagen (gequetscht)`);
    if (fails > vorher) fehler++;
    xlo = Math.min(xlo, pos.x);
    xhi = Math.max(xhi, pos.x);
    near = Math.min(near, dist);
    if (prevA !== null) {
      still = Math.abs(cam.state.a - prevA) < 1e-6 ? still + DT : 0;
      longestStill = Math.max(longestStill, still);
    }
    prevA = cam.state.a;
  }
  if (bogen) ok(longestStill < 60, `${what}: Kamera stand ${longestStill.toFixed(0)} s am Stück still`);
  if (kind === 'ab') ok(cam.lim && cam.lim.xMin === ORBIT.xMin && cam.lim.xMax === ORBIT.xMax, `${what}: Grenzen ${JSON.stringify(cam.lim)} statt wie bisher ${ORBIT.xMin} … ${ORBIT.xMax}`);
  abseits.push(`${name}: x ${xlo.toFixed(1)} … ${xhi.toFixed(1)}, ≥ ${near.toFixed(1)} m`);
}
console.log(`  abseits der Autobahn (Wagen steht): ${abseits.join('; ')}`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
