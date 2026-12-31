// Ladestopp im Park (REISE.md A5): der Weg in die freie Heldenbucht und wieder hinaus (src/world/xxl/charge.js dockPath,
// rollPose), der Fahrplan des Stopps (STOP, stopPlan) und was das Spiel daraus macht (src/game/akku.js start,
// tickCharge, skip): Der Wagen setzt ohne Sprung und ohne etwas zu streifen rückwärts in die Bucht und steht dort
// parallel zu ihr, die Räder kreuzen den Bordstein nur, wo er abgesenkt ist, ausgeparkt wird bis in die Spur des Parks;
// wer überspringt, früh oder spät, steht im selben Zustand wie nach dem ganzen Stopp, und die Fahrt geht auf dem
// geplanten Weg weiter zur Autobahn, ohne „Bitte wenden“; wer ohne Plan rechts in einen Park fährt, bekommt denselben
// Stopp. Ebenso an der Ladesäule eines Orts auf dem Weg (src/map/parks.js POST): OMI, Akku-Karte und Navi nennen sie
// „Ladesäule in …“, Taste L plant sie ein, der Wagen hält dort und lädt im selben Stopp, dann geht es weiter zum Brunnen.
// Aufruf: node tools/stopp-test.mjs
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three';
import { CHARGE, DOCK, STOP, SCENE, ROLL_T, dockHalt, dockPath, rollPose, stopEnd, stopPlan, chargeOf, kerbAt } from '../src/world/xxl/charge.js';
import { PARK, PARKS, POST, parkAt, parkBoard, parkExcursion, postName } from '../src/map/parks.js';
import { NavModel } from '../src/map/navroute.js';
import { STREET } from '../src/world/kit/layout.js';
import { TESLA } from '../src/models/tesla.js';
import { Trip, J, RUEBER } from '../src/game/trip.js';
import { findPlace, places } from '../src/map/graph.js';
import { startbar } from '../src/game/starts.js';
import { Arrival, limitsFor, autoTarget, AUTO, POST_ZONE } from '../src/world/xxl/plan.js';
import { Game, AKKU_CARD, akkuLevel } from '../src/game/game.js';
import { AKKU_HOST } from '../src/game/akku.js';
import { checkHost } from './lib/host.mjs';
import { DRIVE_DEFAULTS } from '../src/game/player.js';
import { BOARD, REISE_AKKU, fillTemplate } from '../src/data.js';

let fails = 0;
const kinds = new Map();
const ok = (cond, msg) => {
  if (cond) return;
  fails++;
  const k = msg.replace(/[-\d.,]+/g, '#');
  const n = (kinds.get(k) || 0) + 1;
  kinds.set(k, n);
  if (n <= 3) console.log('FEHLER: ' + msg);
};
const near = (a, b, e) => Math.abs(a - b) <= e;
// ein Ladeplatz (nextRest) als Text, ohne seine Gabelung (sie verweist im Kreis)
const ladeplatz = (r) => JSON.stringify(r && { ...r, fork: undefined });

// --- 1. Der Weg -----------------------------------------------------------------------------------------------------
// Ortskoordinaten des Parks (wie charge.js): u = Meter ab Abschnittsbeginn, x seitlich; der Park (kit/rest.js ladepark)
// mit Mitte U an der Häuserflucht, sein lx läuft gegen u, lz in den Park hinein (x = Flucht − lz).
const U = PARK.u;
const F = CHARGE.front;
const at = (lx, lz) => [F - lz, U - lx]; // [x, u]
const bayU = U - CHARGE.bay[0] + CHARGE.off;
const bayX = F - CHARGE.bay[1];
ok(near(PARK.halt, dockHalt(U), 0.005), `Halt ${PARK.halt} statt ${dockHalt(U).toFixed(3)}`);

// Hindernisse im Park (kit/rest.js: Säulen 0,45 × 0,4 m auf einem Sockel 0,61 × 0,54 m bei lx −5,2 / 0 / 5,2, lz −5,3,
// AC-Säulen bei ±10,7; Poller r 0,14 bei lz −4,6; Säulen der Ladedächer r 0,4 bei lx ±1,25 / ±7,05, lz −6,4; geparkte
// Wagen in den Buchten 0, 6, 7, 0,2 m tiefer als die Buchtmitte (layout.js planPark). Die Popcorn-Maschine steht oben
// auf der Heldensäule (rest.js popcorn_post): kein Hindernis am Boden
const boxes = [];
const circles = [];
for (const lx of [-5.2, 0, 5.2]) {
  const [x, u] = at(lx, -5.3);
  boxes.push({ name: 'Säule ' + lx, x0: x - 0.27, x1: x + 0.27, u0: u - 0.305, u1: u + 0.305 });
}
for (const lx of [-10.7, 10.7]) {
  const [x, u] = at(lx, -5.3);
  boxes.push({ name: 'AC-Säule ' + lx, x0: x - 0.27, x1: x + 0.27, u0: u - 0.24, u1: u + 0.24 });
}
for (const lx of [-10.7, -5.2, 0, 5.2, 10.7]) circles.push({ name: 'Poller ' + lx, c: at(lx, -4.6), r: 0.14 });
for (const lx of [-7.05, -1.25, 1.25, 7.05]) circles.push({ name: 'Dachsäule ' + lx, c: at(lx, -6.4), r: 0.4 });
for (const [i, len, w] of [[0, 3.9, 1.72], [6, 3.2, 1.62], [7, 3.9, 1.72]]) {
  const [x, u] = at(-9.1 + i * 2.6, -3.5);
  boxes.push({ name: 'Wagen in Bucht ' + i, x0: x - len / 2 - 0.06, x1: x + len / 2 + 0.06, u0: u - w / 2 - 0.03, u1: u + w / 2 + 0.03 });
}
// Umriss des Wagens (Draufsicht) an der Lage q: Ecken und Kantenpunkte alle 0,25 m
const HL = TESLA.length / 2;
const HW = TESLA.width / 2;
const outline = [];
for (let z = -HL; z <= HL + 1e-9; z += HL / 8) for (const s of [-1, 1]) outline.push([s * HW, z]);
for (let x = -HW; x <= HW + 1e-9; x += HW / 3) for (const s of [-1, 1]) outline.push([x, s * HL]);
// Wagenrahmen → Ort: x rechts, z hinten (vorne = −z); Kurs yaw (0 = in Fahrtrichtung +u, −π/2 = zur Straße)
const toTown = (q, px, pz) => {
  const c = Math.cos(q.yaw);
  const s = Math.sin(q.yaw);
  // vorne im Ort: (sin yaw, cos yaw) in (x, u); rechts: (cos yaw, −sin yaw)
  return [q.x + px * c - pz * s, q.u - px * s - pz * c];
};
const inside = (q, x, u) => {
  // Punkt (x, u) im Rechteck des Wagens?
  const dx = x - q.x;
  const du = u - q.u;
  const c = Math.cos(q.yaw);
  const s = Math.sin(q.yaw);
  const right = dx * c - du * s;
  const fwd = dx * s + du * c;
  return Math.abs(right) <= HW && Math.abs(fwd) <= HL;
};
// kleinster Abstand des Wagens zu einem Hindernis (negativ: Überschneidung), über die Kantenpunkte und die Ecken des
// Hindernisses
function clearance(q) {
  let best = Infinity;
  let who = '';
  const pts = outline.map(([px, pz]) => toTown(q, px, pz));
  for (const b of boxes) {
    for (const [x, u] of pts) {
      const dx = Math.max(b.x0 - x, 0, x - b.x1);
      const du = Math.max(b.u0 - u, 0, u - b.u1);
      const d = dx === 0 && du === 0 ? -1 : Math.hypot(dx, du);
      if (d < best) [best, who] = [d, b.name];
    }
    for (const [x, u] of [[b.x0, b.u0], [b.x0, b.u1], [b.x1, b.u0], [b.x1, b.u1]]) if (inside(q, x, u)) [best, who] = [-1, b.name];
  }
  for (const c of circles) {
    for (const [x, u] of pts) {
      const d = Math.hypot(x - c.c[0], u - c.c[1]) - c.r;
      if (d < best) [best, who] = [d, c.name];
    }
    if (inside(q, c.c[0], c.c[1])) [best, who] = [-1, c.name];
  }
  return [best, who];
}
// Räder (Aufstandspunkte) im Ort
const WHEELS = [];
for (const z of [TESLA.frontAxleZ, TESLA.rearAxleZ]) for (const s of [-1, 1]) WHEELS.push([s * TESLA.trackHalf, z]);
const sec = { kind: 'park', park: 0, s0: 0, s1: PARK.len, spotS: PARK.halt - 2 };
const dw = chargeOf(sec).drive;

function walk(name, T, pose, check) {
  const n = Math.ceil(T * 240);
  const prev = pose(0, {});
  let minC = Infinity;
  let minWho = '';
  let maxStep = 0;
  let kerbBad = 0;
  for (let i = 0; i <= n; i++) {
    const t = (T * i) / n;
    const q = pose(t, {});
    maxStep = Math.max(maxStep, Math.hypot(q.x - prev.x, q.u - prev.u) / (T / n));
    if (check) check(q, prev, t);
    Object.assign(prev, q);
    const [c, who] = clearance(q);
    if (c < minC) [minC, minWho] = [c, who];
    // Bordstein rechts: ein Rad darüber nur, wo er ganz abgesenkt ist
    for (const [px, pz] of WHEELS) {
      const [x, u] = toTown(q, px, pz);
      if (Math.abs(x - STREET.curbR) < 0.2 && kerbAt(dw, u, 0.15) > CHARGE.drop + 1e-6) kerbBad++;
    }
  }
  ok(minC >= 0.15, `${name}: ${minC.toFixed(2)} m an ${minWho}`);
  ok(kerbBad === 0, `${name}: ${kerbBad}× ein Rad über dem hohen Bordstein`);
  return { minC, minWho, maxStep };
}

let dockStat = null;
for (const du of [-0.5, -0.3, 0, 0.4, 1.5]) {
  for (const x0 of [8.9, 9.0, 9.12]) {
    const u0 = PARK.halt + du;
    const d = dockPath(U, u0, x0);
    const a = d.pose(0, {});
    ok(near(a.x, x0, 1e-9) && near(a.u, u0, 1e-9) && a.yaw === 0 && a.v === 0, `Einparken beginnt nicht, wo der Wagen steht (${du}, ${x0}): ${JSON.stringify(a)}`);
    const b = d.pose(d.T, {});
    ok(near(b.x, bayX, 0.01) && near(b.u, bayU, 0.01) && near(b.yaw, -Math.PI / 2, 1e-6) && b.v === 0, `Einparken endet nicht in der Bucht: ${JSON.stringify(b)}`);
    let back = 0;
    let turn = 0;
    const st = walk(`Einparken (${du}, ${x0})`, d.T, d.pose, (q, p) => {
      if (q.v > 1e-9 || q.v < -DOCK.v - 1e-9) back++;
      if (q.yaw > p.yaw + 1e-9) turn++;
    });
    ok(back === 0, `Einparken: ${back}× vorwärts oder schneller als ${DOCK.v} m/s`);
    ok(turn === 0, `Einparken: der Wagen dreht ${turn}× zurück`);
    // (die Wagenmitte läuft im Bogen außen um die Hinterachse: Radius √(R² + rear²) statt R)
    ok(st.maxStep <= DOCK.v * Math.hypot(1, CHARGE.rear / CHARGE.R) * 1.001, `Einparken: Sprung (${st.maxStep.toFixed(2)} m/s)`);
    if (du === 0 && x0 === 9.0) dockStat = { T: d.T, len: d.len, ...st };
  }
}
// rollPose beginnt, wo das Einparken endet, und übergibt in der Spur des Parks, vorwärts hinter dem Halt
const r0 = rollPose(U, 0, {});
const e = stopEnd(U);
ok(near(r0.x, bayX, 1e-9) && near(r0.u, bayU, 1e-9) && near(r0.yaw, -Math.PI / 2, 1e-12), 'Ausparken beginnt nicht in der Bucht');
ok(near(e.x, J.L0, 1e-9) && e.yaw === 0 && near(e.v, CHARGE.vEnd, 1e-9) && e.u > PARK.halt + 5 && e.u < PARK.len - 60, `Übergabe nicht in der Spur des Parks: ${JSON.stringify(e)}`);
const rollStat = walk('Ausparken', ROLL_T, (t, out) => rollPose(U, t, out));
// zwischen den Wagen: Die Wagenmitte kreuzt den Halt beim Ausparken genau einmal, vorwärts (danach folgt ihr der Spieler)
{
  let cross = 0;
  let last = rollPose(U, 0, {}).u;
  for (let i = 1; i <= 600; i++) {
    const u = rollPose(U, (ROLL_T * i) / 600, {}).u;
    if (last < PARK.halt && u >= PARK.halt) cross++;
    ok(u >= last - 1e-9 || last < bayU + 8, 'Ausparken: der Wagen rollt in der Spur zurück');
    last = u;
  }
  ok(cross === 1, `Ausparken kreuzt den Halt ${cross}×`);
}

// --- 2. Der Fahrplan ------------------------------------------------------------------------------------------------
{
  const P = stopPlan({ kind: 'park', park: 3, s0: 5000, s1: 5000 + PARK.len }, 5000 + PARK.halt, J.L0);
  ok(near(P.d0, STOP.shift + P.dock.T, 1e-9) && P.u === U, 'Fahrplan: Einparken');
  ok(STOP.flap[1] <= STOP.plug[1] && STOP.plug[1] <= STOP.fill[0] && STOP.fill[1] <= STOP.unplug && STOP.nomi > STOP.plug[1], 'Fahrplan: Laden, solange der Stecker nicht steckt');
  ok(STOP.pop[0] > STOP.plug[1] && STOP.pop[1] <= STOP.unplug && STOP.juice > STOP.pop[0] && STOP.juice < STOP.unplug, 'Fahrplan: Popcorn und Saft außerhalb der Ladezeit');
  ok(near(P.roll, P.d0 + STOP.unplug + SCENE.roll, 1e-9) && near(P.end, P.d0 + STOP.unplug + SCENE.end, 1e-9), 'Fahrplan: Ausparken wie in Erlensee');
  ok(PARKS.length > 100, 'zu wenig Parks');
}

// --- 3. Im Spiel: einmal ganz, einmal früh und einmal spät übersprungen, einmal ohne Plan rechts hinein -------------
const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DT = 1 / 30;
/**
 * Ein Stream ab Erlensee mit 80 % Akku und gleich eingeplantem Ladestopp; der Fahrer folgt dem Navi. skip: Sekunden nach
 * dem Halt im Park, zu denen übersprungen wird (null: nie); plan false: der Stopp führt nur bis vor die Ausfahrt seines
 * Parks und wird dort abgesagt, der Fahrer hält sich ohne Plan rechts hinein. Gibt den Zustand nach dem Stopp und nach
 * der Weiterfahrt.
 */
function stream(skip, plan = true, bat = 80) {
  Math.random = mulberry32(11);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ nomi: (text) => out.nomi.push({ text, during: !!game.charging }) }), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.start({ upgrades: {}, best: {} });
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.battery = 80;
  let low = bat >= 80;
  let chatter = false;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true; // ein braver Fahrer: auch sein Pedal hält die Tempolimits (Player.lawful)
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const out = { charged: null, after: null, wende: 0, wrong: 0, sugar: false, events: [], nomi: [], warnHalt: [] };
  let planned = false;
  let halt = null;
  let leftPark = false;
  let abBefore = null;
  let onAb = 0;
  for (let i = 0; i < 1500 / DT; i++) {
    // keine Gebote: die Route bleibt, wie sie ist (der Zufall läuft in allen drei Streams gleich)
    game.T.bid = Math.max(game.T.bid, 60);
    if (!planned && game.t > 1) {
      // der erste Ladepark am Weg (Taste L nähme seit dem 11.12.2026 den wirklich nächsten Ladeplatz, hier die Säule im
      // Nachbarort Hanau als Abstecher: geprüft wird aber der Stopp im Park)
      const r = trip.restsAhead(4).find((q) => q.park >= 0);
      if (r) trip.setStop(r.park);
      planned = trip.stop >= 0;
      ok(planned, 'Ladestopp lässt sich nicht einplanen');
    }
    const sec = trip.section;
    // (knapp: im Park, vor seinem Haltepunkt, fällt der Akku unter die Warnschwelle)
    if (!low && sec.kind === 'park' && trip.stop >= 0) {
      low = true;
      p.battery = bat;
    }
    if (!plan && trip.stop >= 0 && sec.kind === 'ab' && sec.fork && parkAt(sec.fork.node) === trip.stop) game.akku.planStop();
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    let want = J.L0;
    if (sec.kind === 'ab') {
      if (!halt) abBefore = sec.fork;
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit' || (!plan && parkAt(f.node) >= 0))) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 130 / 3.6);
    ctl.throttle = game.charging ? 0 : p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    const was = !!game.charging;
    if (game.charging && skip !== null && game.akku.sceneT() >= skip) game.akku.skip();
    const warns = game.akku.warns;
    const bay = !!(arrival.pending && arrival.pending.park >= 0);
    // Geplauder mitten im Stopp (der Fehlalarm des Wischers) und etwas Wichtiges: OMI sagt dort nur ihren Satz
    if (game.charging && !chatter && game.akku.sceneT() >= 0.3) {
      chatter = true;
      game.say(BOARD.wiperPhantom, 'think', { priority: false });
      game.say('Prüfsatz nach dem Stopp.', 'think');
    }
    game.offAutobahn = trip.section.kind !== 'ab';
    game.update(DT, ctl, camera);
    // (R16-A1: keine neue Akku-Warnung samt Angebot, während der Wagen in die Bucht rollt, an der er gleich lädt)
    if (bay && game.akku.warns > warns) out.warnHalt.push(`${Math.round(p.battery)} %`);
    if (was && !game.charging) {
      out.charged = { battery: p.battery, charges: game.stats.parkCharges, bananas: game.stats.bananas, held: !!arrival.held, sugarDue: game.akku.sugarDue, stop: trip.stop, t: +(game.t - halt.t).toFixed(2) };
    }
    const evs = trip.update(p.s, p.x);
    for (const ev of evs) {
      if (ev.type === 'fork' && ev.wrong) out.wrong++;
      game.onTrip(ev);
    }
    const rest = arrival.update(trip, evs, p.speed);
    if (rest && rest.type === 'charge') {
      halt = { t: game.t, s: p.s, x: p.x, sec: rest.sec };
      game.onTrip(rest);
      ok(game.charging && arrival.held && near(p.s, rest.sec.s0 + PARK.halt, 0.6), `Halt im Park ${(p.s - rest.sec.s0).toFixed(2)} m statt ${PARK.halt}`);
      ok(plan || trip.stop < 0, 'ohne Plan: beim Halt ist doch ein Stopp geplant');
    }
    if (out.charged) {
      // nach dem Stopp: das Navi sagt nie „dann wenden“, der Weg führt auf dieselbe Autobahn zurück
      const g = trip.guidance();
      if (g.then && g.then.wende) out.wende++;
      if (trip.section.kind === 'park') leftPark = true;
      // zurück auf der Autobahn (ein paar Bilder später: der Zuckerschub kommt mit dem nächsten Bild des Spiels)
      if (leftPark && trip.section.kind === 'ab' && ++onAb === 3) {
        out.after = { same: trip.section.de === abBefore.stay, sugar: +p.sugar.toFixed(2) };
        break;
      }
    }
  }
  out.halt = halt;
  return out;
}

// (knapp: mit 20 % Akku im Park – unter der Warnschwelle; an der Bucht warnte OMI bis 19.12.2026 neu, Audit 11 R16-A1)
const runs = [['ganz', null], ['früh übersprungen', 0.5], ['spät übersprungen', 14], ['ohne Plan', null, false], ['knapp', null, true, 20]].map(([name, skip, plan, bat]) => [name, stream(skip, plan, bat)]);
const [, full] = runs[0];
ok(full.halt && full.charged, 'Der Lader kommt nicht in den Park oder wird nicht fertig');
if (full.halt && full.charged) {
  const P = stopPlan(full.halt.sec, full.halt.s, full.halt.x);
  ok(near(full.charged.t, P.end, 0.05), `Der ganze Stopp dauert ${full.charged.t} s statt ${P.end.toFixed(2)} s`);
}
for (const [name, r] of runs) {
  const c = r.charged;
  ok(c && c.battery === 100 && c.charges === 1 && c.bananas === 1 && !c.held && c.sugarDue && c.stop < 0, `${name}: Zustand nach dem Stopp ${JSON.stringify(c)}`);
  ok(r.after && r.after.same && r.after.sugar > 5.8, `${name}: nicht auf derselben Autobahn geradeaus weiter oder ohne Zuckerschub ${JSON.stringify(r.after)}`);
  ok(r.wende === 0 && r.wrong === 0, `${name}: ${r.wende}× „wenden“, ${r.wrong} falsche Abzweige nach dem Stopp`);
  ok(r.warnHalt.length === 0, `${name}: OMI warnt beim Einparken in die Bucht neu und bietet einen anderen Ladestopp an (Akku ${r.warnHalt.join(', ')})`);
  // im Stopp genau ein Satz OMIs (ihrer, wenn er vor dem Überspringen lag), das Wichtige danach, das Geplauder nie
  const during = r.nomi.filter((e) => e.during).map((e) => e.text);
  const own = r.halt ? fillTemplate(REISE_AKKU.start, { park: PARKS[r.halt.sec.park].name }) : '';
  ok(during.length === (name === 'früh übersprungen' ? 0 : 1) && during.every((t) => t === own), `${name}: OMI im Stopp ${during.join(' | ') || '–'}`);
  ok(!r.nomi.some((e) => e.text === BOARD.wiperPhantom) && r.nomi.filter((e) => !e.during && e.text === 'Prüfsatz nach dem Stopp.').length === 1, `${name}: zurückgehalten ${r.nomi.map((e) => e.text).join(' | ')}`);
}

// --- 3b. An der Ladesäule eines Orts ----------------------------------------------------------------------------------
// Ein Stream ab Erlensee mit dem Ziel Hanau und 9,5 % Akku: Der nächste Ladeplatz auf dem Weg ist die Ladesäule in Hanau
// (in Hanau hinter dem Brunnenplatz, map/parks.js postAt); OMI und die Akku-Karte nennen sie mit Entfernung, Taste L
// plant sie ein (und keinen Park). Für die Fahrt dorthin bekommt der Akku 20 % (unter der Warnschwelle: am Halt der Säule
// warnt OMI nicht neu, R16-A1); hinter der Ausfahrt zeigt das Navi den
// Halt mit ihrem Namen. Der Wagen hält erst am Brunnen (Ankunft am Ziel), dann in der Spur beim Halt der Säule und lädt
// im selben Stopp wie im Park (stünde sie vor dem Brunnen, umgekehrt) – ohne „wenden“ und ohne falschen Abzweig.
function postStream() {
  Math.random = mulberry32(11);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const out = { said: [], first: null, card: null, planned: null, guide: null, ins: null, halt: null, scene: null, charged: null, rest: null, wende: 0, wrong: 0, warnHalt: [], knopfHalt: [], imOrt: [] };
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ nomi: (text) => out.said.push({ text, during: !!game.charging }) }), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.start({ upgrades: {}, best: {} });
  const town = findPlace('Hanau');
  trip.setTarget(town);
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.battery = 9.5;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true; // ein braver Fahrer: auch sein Pedal hält die Tempolimits (Player.lawful)
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  for (let i = 0; i < 900 / DT; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    if (!out.planned && game.t > 1.5) {
      out.first = trip.restsAhead(1)[0] ?? null;
      out.card = game.akku.card();
      game.akku.planStop();
      out.planned = { stop: trip.stop, post: trip.post };
      p.battery = 20;
    }
    // die erste Ansage des Halts (hinter der Ausfahrt)
    if (out.planned && !out.guide && trip.post >= 0) {
      const g = trip.guidance();
      if (g.type === 'stop') {
        out.guide = { type: g.type, post: g.post, park: g.park, m: Math.round(g.dist) };
        const ins = new NavModel(trip).instruction();
        out.ins = { turn: ins.turn, head: ins.head };
      }
    }
    // im Zielort, jede halbe Sekunde: wie weit es laut restsAhead noch bis zu seiner Säule ist
    if (i % 15 === 0 && trip.section.kind === 'stadt' && trip.section.place === town) {
      const q = trip.restsAhead(4).find((r) => r.post === town);
      if (q) out.imOrt.push({ m: Math.round(q.m), km: Math.round(q.km * 1000), real: Math.round(q.realM) });
    }
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = J.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 130 / 3.6);
    ctl.throttle = game.charging ? 0 : p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    const was = !!game.charging;
    game.offAutobahn = trip.section.kind !== 'ab';
    const warns = game.akku.warns;
    const halt = !!(arrival.pending && arrival.pending.post >= 0);
    game.update(DT, ctl, camera);
    if (halt && game.akku.warns > warns) out.warnHalt.push(`${Math.round(p.battery)} %`);
    if (halt && game.akku.stopOffer() && !game.akku.hint) out.knopfHalt.push(`${(p.speed * 3.6).toFixed(0)} km/h`);
    if (was && !game.charging) out.charged = { battery: p.battery, charges: game.stats.parkCharges, bananas: game.stats.bananas, post: trip.post, stop: trip.stop, t: +(game.t - out.halt.t).toFixed(2) };
    const evs = trip.update(p.s, p.x);
    for (const ev of evs) {
      if (ev.type === 'fork' && ev.wrong) out.wrong++;
      game.onTrip(ev);
    }
    const rest = arrival.update(trip, evs, p.speed);
    if (rest && rest.type === 'charge') {
      out.halt = { t: game.t, u: p.s - rest.sec.s0, place: rest.sec.place, post: rest.post, park: rest.park, name: rest.name, want: (rest.sec.postAt || POST).halt, after: !!out.rest };
      game.onTrip(rest);
      const c = game.charging;
      out.scene = c ? { post: c.post, park: c.park, name: c.name, end: c.plan.end } : null;
    }
    if (out.charged) {
      const g = trip.guidance();
      if (g.then && g.then.wende) out.wende++;
    }
    if (rest && rest.type === 'rest') {
      out.rest = { place: rest.place, u: p.s - rest.sec.s0, spot: rest.sec.spotS - rest.sec.s0, after: (rest.sec.postAt || POST).u > rest.sec.spotS - rest.sec.s0 };
      if (out.halt) break;
      // die Säule steht hinter dem Brunnen: nach der Ankunft weiter zu ihr
      arrival.release();
    }
    if (out.rest && out.charged) break;
  }
  out.town = town;
  return out;
}
let postRun;
{
  const R = postStream();
  const name = postName(R.town);
  ok(name === 'Ladesäule in Hanau' && R.first && R.first.post === R.town && R.first.park === -1 && R.first.name === name && R.first.km > 3, `Ladesäule: als nächster Ladeplatz ${ladeplatz(R.first)}`);
  const warn = R.said.find((e) => e.text.startsWith('Akku'));
  ok(warn && warn.text.includes(`${name} in `) && R.card && R.card.park === name && R.card.km > 3, `Ladesäule: OMI „${warn ? warn.text : '–'}“, Karte ${JSON.stringify(R.card)}`);
  const set = R.said.find((e) => e.text.startsWith('Ladestopp eingeplant:'));
  ok(R.planned && R.planned.post === R.town && R.planned.stop === -1 && set && set.text.startsWith(`Ladestopp eingeplant: ${name}, in `), `Ladesäule: eingeplant ${JSON.stringify(R.planned)}, OMI „${set ? set.text : '–'}“`);
  ok(R.guide && R.guide.type === 'stop' && R.guide.post === R.town && R.ins && R.ins.turn === 'stop' && R.ins.head === name, `Ladesäule: Navi ${JSON.stringify(R.guide)} ${JSON.stringify(R.ins)}`);
  ok(R.halt && R.halt.place === R.town && R.halt.post === R.town && R.halt.park === -1 && R.halt.name === name && near(R.halt.u, R.halt.want, 0.6) && R.halt.after === !!(R.rest && R.rest.after), `Ladesäule: Halt ${JSON.stringify(R.halt)} statt bei u ${R.halt && R.halt.want}`);
  ok(R.scene && R.scene.post === R.town && R.scene.park === -1 && R.scene.name === name, `Ladesäule: Stopp ${JSON.stringify(R.scene)}`);
  ok(R.charged && R.charged.battery === 100 && R.charged.charges === 1 && R.charged.bananas === 1 && R.charged.post < 0 && R.charged.stop < 0 && R.scene && near(R.charged.t, R.scene.end, 0.05), `Ladesäule: nach dem Stopp ${JSON.stringify(R.charged)}`);
  const during = R.said.filter((e) => e.during).map((e) => e.text);
  ok(during.length === 1 && during[0] === fillTemplate(REISE_AKKU.start, { park: name }), `Ladesäule: OMI im Stopp ${during.join(' | ') || '–'}`);
  ok(R.warnHalt.length === 0, `Ladesäule: OMI warnt beim Halt an der Säule neu und bietet einen anderen Ladestopp an (Akku ${R.warnHalt.join(', ')})`);
  ok(R.knopfHalt.length === 0, `Ladesäule: Touch-Knopf „Ladestopp einplanen“ beim Halt an der Säule (${R.knopfHalt.length} Bilder, ${R.knopfHalt[0]} … ${R.knopfHalt.at(-1)})`);
  ok(R.rest && R.rest.place === R.town && R.rest.u > R.rest.spot && R.wende === 0 && R.wrong === 0, `Ladesäule: danach am Brunnen ${JSON.stringify(R.rest)}, ${R.wende}× „wenden“, ${R.wrong} falsche Abzweige`);
  // Im Ort liegt nur echte Straße: Bis zu seiner Säule sind Reisekilometer und Meter dieselbe Strecke, auch wenn sie hinter dem
  // Brunnen des Zielorts steht. (Code-Audit 11 R80-A17, 30.12.2026: „in 0,2 Kilometern“, im Navi 450 m)
  const kurz = R.imOrt.filter((q) => !near(q.km, q.m, 1) || !near(q.real, q.m, 1));
  ok(R.rest?.after && R.imOrt.length > 20 && !kurz.length, `Ladesäule hinter dem Brunnen des Zielorts: bei ${kurz.length} von ${R.imOrt.length} Messungen andere Reisekilometer als Meter (${JSON.stringify(kurz[0])})`);
  postRun = R;
}

// --- 3c. Abstecher zur Ladesäule eines Orts --------------------------------------------------------------------------
// Ab Erlensee mit dem Ziel München und so wenig Akku, dass kein Ladepark in Reichweite liegt, weder am Weg noch als
// Abstecher (Reichweite vorgegeben: 20 Reisekilometer; Aschaffenburg am Weg 39 km, Offenbach als Abstecher 26 km): OMI
// nennt die Ladesäule des nächsten Orts als Abstecher (trip.js restsAhead, bis 08.12.2026 nur Ladeparks – dann gab es
// nichts in Reichweite, und der Wagen fuhr leer: Rüttel-Probe, zielwahl Keim 522 und 527). Taste L plant ihn ein: Der Weg führt durch den Ort (setPost mit Abstecher), das Navi sagt „dann zur
// Ladesäule …“ und im Ort den Halt. Der Wagen hält an der Säule, lädt, und danach gilt wieder der Weg nach München.
// Ein neues Ziel davor behält den Abstecher; gestrichen gilt der alte Weg wieder.
function abstecherStream() {
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const out = { said: [], first: null, onRoute: null, parks: null, planned: null, sub: '', guide: null, halt: null, charged: null, after: null, wrong: 0, unit: null };
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ nomi: (text) => out.said.push(text) }), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.start({ upgrades: {}, best: {} });
  const muc = findPlace('München');
  trip.setTarget(muc);
  game.akku.reachable = (q) => q.km < 20;
  const fits = (q) => game.akku.reachable(q);
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.battery = 9.5;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true;
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  for (let i = 0; i < 900 / DT; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    if (!out.planned && game.t > 1.5) {
      out.first = trip.restsAhead(1, fits)[0] ?? null;
      out.onRoute = trip.restsAhead(1)[0] ?? null;
      out.parks = trip.restsAhead(4, fits).filter((r) => r.park >= 0);
      // auf einem Schatten: Abstecher, neues Ziel davor, gestrichen (an der Fahrt ändert sich nichts)
      if (out.first && out.first.post >= 0) {
        const t = trip.shadow();
        t.planned = null;
        const before = t.policy;
        t.setPost(out.first.post, true);
        const via = { post: t.post, route: !!t.postRoute, then: t.policy.then === before, km: t.reach().km };
        t.setTarget(findPlace('Würzburg'));
        const neu = { post: t.post, route: !!t.postRoute, then: t.policy.then && t.policy.then.place === findPlace('Würzburg') };
        t.setTarget(muc);
        t.setPost(-1);
        out.unit = { via, neu, back: t.policy && t.policy.place === muc && !t.postRoute && t.post === -1, direct: trip.reach().km };
      }
      game.akku.planStop();
      out.planned = { stop: trip.stop, post: trip.post, route: !!trip.postRoute };
      p.battery = 40;
    }
    if (out.planned && !out.sub && trip.post >= 0) {
      const ins = new NavModel(trip).instruction();
      if (ins.turn === 'exit') out.sub = ins.sub;
    }
    if (out.planned && !out.guide && trip.post >= 0) {
      const g = trip.guidance();
      if (g.type === 'stop') out.guide = { post: g.post, head: new NavModel(trip).instruction().head };
    }
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = J.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look);
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 130 / 3.6);
    ctl.throttle = game.charging ? 0 : p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    const was = !!game.charging;
    game.offAutobahn = trip.section.kind !== 'ab';
    game.update(DT, ctl, camera);
    if (was && !game.charging) {
      const g = trip.guidance();
      out.charged = { battery: p.battery, post: trip.post, route: !!trip.postRoute, target: trip.target, km: trip.reach().km, type: g.type };
    }
    const evs = trip.update(p.s, p.x);
    for (const ev of evs) {
      if (ev.type === 'fork' && ev.wrong) out.wrong++;
      game.onTrip(ev);
    }
    const rest = arrival.update(trip, evs, p.speed);
    if (rest && rest.type === 'charge') {
      out.halt = { place: rest.sec.place, post: rest.post, park: rest.park, name: rest.name };
      game.onTrip(rest);
    }
    // zwei Minuten nach dem Laden: auf dem Weg nach München, aus dem Ort der Säule heraus
    if (out.charged && !out.after && game.t > out.chargedT + 120) out.after = { target: trip.target, kind: trip.section.kind, place: trip.section.place, km: trip.reach().km };
    if (out.charged && out.chargedT === undefined) out.chargedT = game.t;
    if (out.after) break;
  }
  return out;
}
{
  const R = abstecherStream();
  const town = R.first ? R.first.post : -1;
  const name = town >= 0 ? postName(town) : '–';
  ok(R.onRoute && !(R.onRoute.km < 20) && R.parks && R.parks.length && R.parks.every((r) => !(r.km < 20)) && R.first && R.first.post >= 0 && R.first.abstecher && R.first.km < 20, `Abstecher: am Weg ${R.onRoute ? `${R.onRoute.name} ${R.onRoute.km.toFixed(1)} km` : '–'}, Parks ${R.parks ? R.parks.map((r) => `${r.name} ${r.km.toFixed(1)} km`).join(', ') : '–'}, angeboten ${ladeplatz(R.first)}`);
  const warn = R.said.find((t) => t.startsWith('Akku'));
  ok(warn && warn.includes(`${name} in `), `Abstecher: OMI „${warn || '–'}“`);
  ok(R.planned && R.planned.post === town && R.planned.stop === -1 && R.planned.route, `Abstecher: eingeplant ${JSON.stringify(R.planned)}`);
  const U2 = R.unit;
  ok(U2 && U2.via.post === town && U2.via.route && U2.via.then && U2.via.km > U2.direct && U2.neu.post === town && U2.neu.route && U2.neu.then && U2.back, `Abstecher: Plan auf dem Schatten ${JSON.stringify(U2)}`);
  ok(R.sub === `dann zur ${name}`, `Abstecher: Navi an der Ausfahrt „${R.sub}“`);
  ok(R.guide && R.guide.post === town && R.guide.head === name, `Abstecher: Navi im Ort ${JSON.stringify(R.guide)}`);
  ok(R.halt && R.halt.place === town && R.halt.post === town && R.halt.park === -1 && R.halt.name === name, `Abstecher: Halt ${JSON.stringify(R.halt)}`);
  ok(R.charged && R.charged.battery === 100 && R.charged.post === -1 && !R.charged.route && R.charged.target === findPlace('München') && isFinite(R.charged.km) && R.charged.type !== 'none', `Abstecher: nach dem Laden ${JSON.stringify(R.charged)}`);
  ok(R.after && R.after.target === findPlace('München') && !(R.after.kind === 'stadt' && R.after.place === town) && R.charged && R.after.km < R.charged.km - 1 && R.wrong === 0, `Abstecher: weiter ${JSON.stringify(R.after)}, ${R.wrong} falsche Abzweige`);
  console.log(`  Abstecher: ${name} (${R.first ? R.first.km.toFixed(1) : '–'} km, am Weg erst ${R.onRoute ? `${R.onRoute.name} ${R.onRoute.km.toFixed(1)} km` : '–'}), geladen, weiter nach München (${R.after ? R.after.km.toFixed(0) : '–'} km)`);
}

// --- 3d. Abstecher zurück in den Ort, aus dem der Wagen gerade fährt -------------------------------------------------
// Wer aus dem Ort einer Säule kommt, fährt am Knoten zum Ziel weiter (trip.js leave2) und erst von dort zurück. Bis
// 19.12.2026 rechnete der Abstecher (detourPost) ohne den Weg zum Ziel dahinter und nannte am Knoten einen anderen Weg:
// Rüttel-Probe, zielwahl, Verschiebung 3, Keim 501 – nach BrunnenTV in Arona (Teneriffa) bot der Chat auf Worms, der
// Abstecher zur Säule in Arona (18 km) wurde eingeplant, der Weg flog nach Frankfurt, von dort führt keine Straße nach
// Arona: Der Abstecher blieb, OMI nannte keinen Ladeplatz mehr, und der Wagen fuhr auf der A3 nach Osten leer
// (Rüttel-1). Rüttel-1 nahm jeden Ort auf seinem Zubringer hinaus aus – auch, wo der Weg zurück kurz ist: Taste L
// nannte aus Osnabrück heraus den Ladepark Münster in 49 km statt der Säule in Osnabrück in 17,5 km (Code-Audit 11
// R16-D1). Geprüft wird (1) genau die Lage in Arona (dort kein Abstecher zurück) und (2) jeder Startort auf seinem
// Zubringer hinaus (Ziel Worms): Jeder angebotene Abstecher liegt nach dem Einplanen auf dem Weg, so weit wie angeboten;
// der in den eigenen Ort wird gefahren auch erreicht, nach so viel Straße wie angeboten – und angeboten wird er, wo der
// Weg zurück kurz ist (Osnabrück).
{
  /** Fährt die Fahrt (ohne Spiel, wie der Fahrer der Prüfstände: ab, wo der Plan abfährt) bis until() gilt. */
  const fahre = (trip, until) => {
    const ev = [];
    for (let g = 0; g < 200000 && !until(ev); g++) {
      const sec = trip.section;
      let x = J.L0;
      if (sec.kind === 'ab') {
        const f = sec.fork;
        x = 5.625;
        if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) x = J.L0;
      }
      ev.push(...trip.update(trip.s + 10, x));
    }
  };
  /**
   * Was Taste L anbietet (restsAhead mit alle) und ob jeder Abstecher davon eingeplant auf dem Weg liegt; der in den
   * eigenen Ort (weg) wird dazu auf einer gleichen Fahrt (neu()) eingeplant und gefahren.
   */
  const abstecher = (trip, neu) => {
    const sec = trip.section;
    const weg = sec.kind === 'zub' && sec.back ? sec.place : -1;
    const out = { weg, heim: [], fehlt: [] };
    for (const r of trip.restsAhead(4, () => true, POST.near, true)) {
      if (!r.abstecher) continue;
      const t = trip.shadow();
      t.planned = null;
      t.setPost(r.post, true);
      const q = t.restsAhead(8).find((x) => x.planned);
      if (!q || q.post !== r.post || Math.abs(q.km - r.km) > 1) out.fehlt.push(`${r.name}: angeboten ${r.km.toFixed(1)} km, eingeplant ${q ? `${q.name} ${q.km.toFixed(1)} km` : 'nicht auf dem Weg'}`);
      if (r.post !== weg) continue;
      out.heim.push(`${r.name} ${r.km.toFixed(1)} km`);
      const u = neu();
      u.setPost(r.post, true);
      const s0 = u.s;
      let an = null;
      fahre(u, () => {
        const c = u.section;
        if (c.kind === 'stadt' && c.place === weg && c.postS !== undefined && u.s >= c.postS) an = u.s - s0;
        return an !== null || u.s - s0 > 400000;
      });
      if (an === null || Math.abs(an - r.m) > 50) out.fehlt.push(`${r.name}: angeboten ${(r.m / 1000).toFixed(2)} km Straße, gefahren ${an === null ? 'nie erreicht' : `${(an / 1000).toFixed(2)} km`}`);
    }
    return out;
  };
  const worms = findPlace('Worms');
  const arona = () => {
    Math.random = mulberry32(11);
    const t = new Trip({ rng: Math.random });
    t.setTarget(findPlace('Arona'));
    fahre(t, (ev) => ev.some((e) => e.type === 'arrive'));
    t.setTarget(worms);
    fahre(t, () => t.section.kind !== 'stadt');
    return t;
  };
  const trip = arona();
  const A = abstecher(trip, arona);
  ok(A.weg === findPlace('Arona') && !A.heim.length && !A.fehlt.length, `Abstecher aus Arona heraus (Ziel Worms): ${trip.section.kind} ${A.weg >= 0 ? places[A.weg].name : '–'}, Säule des Orts angeboten: ${A.heim.join(', ') || '–'}; ${A.fehlt.join('; ') || 'alle auf dem Weg'}`);
  let n = 0;
  const heim = [];
  const fehlt = [];
  const osnabrueck = findPlace('Osnabrück');
  let osna = '';
  for (const p of places) {
    if (!startbar(p.i)) continue;
    const neu = () => {
      const t = new Trip({ rng: mulberry32(p.i), start: p.node, place: p.i });
      t.setTarget(p.i === worms ? findPlace('Mainz') : worms);
      fahre(t, () => t.section.kind !== 'stadt');
      return t;
    };
    const B = abstecher(neu(), neu);
    n++;
    heim.push(...B.heim.map((x) => `${p.name}: ${x}`));
    fehlt.push(...B.fehlt.map((x) => `${p.name}: ${x}`));
    if (p.i === osnabrueck) osna = B.heim.join(', ');
  }
  ok(n > 300 && !fehlt.length, `Abstecher, die eingeplant oder gefahren nicht so auf dem Weg liegen wie angeboten: ${fehlt.length} von ${n} Startorten (${fehlt.slice(0, 4).join('; ')})`);
  ok(/Osnabrück/.test(osna) && heim.length > n / 5, `Abstecher zurück in den eigenen Ort, wo der Weg zurück kurz ist: Osnabrück ${osna || 'nicht angeboten'}, ${heim.length} von ${n} Startorten`);
  console.log(`  Abstecher aus dem Ort heraus: Arona → Worms ${A.heim.length ? 'mit' : 'ohne'} Abstecher zurück, von ${n} Startorten ${heim.length} mit Abstecher in den eigenen Ort (Osnabrück ${osna}), ${fehlt.length} angebotene eingeplant oder gefahren nicht so auf dem Weg`);
}

// --- 4. Akku leer -----------------------------------------------------------------------------------------------------
// Mit 10,6 % Akku auf der Autobahn, Tempomat auf 130 km/h, kein Ladestopp: Der Mittelbildschirm zeigt bei 10 % „Akku
// fast leer“ mit dem nächsten Ladepark, bei 5 % „Akku kritisch“ (je AKKU_CARD.show Sekunden), leer „Akku leer“ bis
// zum Ende, und das HUD sagt es einmal; leer hält der Tempomat nichts mehr, der Wagen rollt aus, und im Stand endet
// die Fahrt mit „akku“. Mit pedal ('strom': Trigger/Autopilot, 'taste': Taste/Knopf/Touch) tritt der Fahrer ohne
// Tempomat die ganze Zeit voll Strom: Auch das Pedal bewegt den leeren Wagen nicht (Code-Audit 9, Befund WT1,
// 16.12.2026: bis dahin fuhr nur der Tempomat in den leeren Akku, der Wächter des Pedals in Player.update war von
// keinem Prüfstand bewacht).
function emptyRun({ target = null, battery = 10.6, reach = null, secs = 600, pedal = null } = {}) {
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  const out = { cards: [], toasts: [], said: [], emptyAt: null, stopT: null, faster: 0, schild: 0, reason: null, vEmpty: 0, onRoute: null };
  let ids = 0;
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ toast: (text, kind, key) => out.toasts.push({ text, kind, key }), nomi: (text) => out.said.push(text) }), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.start({ upgrades: {}, best: {} });
  if (target) trip.setTarget(findPlace(target));
  // Reichweite vorgegeben (reach: Reisekilometer), statt sie aus dem gemessenen Verbrauch zu schätzen
  if (reach !== null) game.akku.reachable = (q) => q.km < reach;
  const p = game.player;
  p.configure({ ...DRIVE_DEFAULTS, cruise: !pedal });
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 130 / 3.6;
  p.cruiseSet = pedal ? null : p.speed;
  p.battery = battery;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true; // ein braver Fahrer: auch sein Pedal hält die Tempolimits (Player.lawful)
  const ctl = { steer: 0, throttle: pedal ? 1 : 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false, gasKey: pedal === 'taste' };
  let last = null;
  for (let i = 0; i < secs / DT; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = J.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    game.offAutobahn = sec.kind !== 'ab';
    const v0 = p.speed;
    game.update(DT, ctl, camera);
    if (out.emptyAt === null && p.empty) {
      out.emptyAt = game.t;
      out.vEmpty = v0;
    } else if (out.emptyAt !== null && p.speed > v0 + 1e-9) out.faster++;
    // (das Tempomat-Schild neben dem Tempo, ui.js CruiseBadge: sichtbar, solange cruiseSet steht)
    if (out.emptyAt !== null && p.cruiseSet !== null) out.schild += DT;
    if (game.over) break;
    const c = game.screenState().lowBattery;
    if (c && !last) out.onRoute = (trip.restsAhead(1)[0] || { name: '' }).name;
    if (c && (!last || c.lvl !== last.lvl)) out.cards.push({ lvl: c.lvl, t: game.t, pct: p.battery, park: c.park, km: c.km, alpha: c.alpha });
    if (!c && last) out.cards[out.cards.length - 1].gone = game.t;
    if (c) out.cards[out.cards.length - 1].alphaMax = Math.max(out.cards[out.cards.length - 1].alphaMax || 0, c.alpha);
    last = c;
    for (const ev of trip.update(p.s, p.x)) game.onTrip(ev);
    arrival.update(trip, [], p.speed);
  }
  out.stopT = game.over ? game.t : null;
  out.reason = game.over ? game.over.reason : null;
  return out;
}
const E = emptyRun();
const [c1, c2, c3] = E.cards;
ok(akkuLevel(10.01) === 0 && akkuLevel(10) === 1 && akkuLevel(5) === 2 && akkuLevel(0.01) === 2 && akkuLevel(0) === 3, 'Stufen der Akku-Karte');
ok(E.cards.length === 3 && c1.lvl === 1 && c2.lvl === 2 && c3.lvl === 3, `Akku-Karten ${JSON.stringify(E.cards)}`);
if (c1 && c2 && c3) {
  ok(c1.pct <= 10 && c1.pct > 9.8 && c2.pct <= 5 && c2.pct > 4.8 && c3.pct === 0, `Karten bei ${c1.pct.toFixed(2)} / ${c2.pct.toFixed(2)} / ${c3.pct} %`);
  ok(near(c1.gone - c1.t, AKKU_CARD.show, 0.05) && near(c2.gone - c2.t, AKKU_CARD.show, 0.05) && !c3.gone, `Karten stehen ${(c1.gone - c1.t).toFixed(2)} / ${(c2.gone - c2.t).toFixed(2)} s, „Akku leer“ bis zum Ende: ${!c3.gone}`);
  ok(c1.alpha < 0.2 && c1.alphaMax === 1 && c3.alphaMax === 1, `Einblenden: erstes Bild ${c1.alpha.toFixed(2)}, ganz da ${c1.alphaMax} / ${c3.alphaMax}`);
  ok(c1.park !== '' && c1.km > 0 && c2.park !== '' && c3.park === '', `Ladepark auf der Karte: ${c1.park} ${c1.km.toFixed(1)} km / ${c2.park} / „${c3.park}“`);
}
ok(E.toasts.filter((t) => t.key === 'akku').length === 1, `HUD meldet den leeren Akku ${E.toasts.filter((t) => t.key === 'akku').length}×`);
ok(E.emptyAt !== null && E.vEmpty > 30 && E.faster === 0, `leer bei ${E.vEmpty.toFixed(1)} m/s, danach ${E.faster}× schneller geworden (Tempomat)`);
// leer ist der Tempomat aus: Das Schild „Tempomat 130“ verschwindet, solange der Wagen ausrollt (Audit 11 R50-F2: Es
// stand bis zum Ende des Streams, gut 20 s, als hielte er das Tempo)
ok(E.schild === 0, `Tempomat-Schild nach dem leeren Akku noch ${E.schild.toFixed(1)} s sichtbar`);
ok(E.reason === 'akku' && E.stopT - E.emptyAt < 40, `leer: Ende ${E.reason} nach ${E.stopT !== null ? (E.stopT - E.emptyAt).toFixed(1) : '–'} s Ausrollen`);
// dasselbe mit voll getretenem Strompedal statt Tempomat, über jeden Weg des Pedals (Trigger direkt, Taste mit Anstieg):
// ab dem leeren Akku nie schneller, und das Ende „akku“ kommt nach dem Ausrollen wie ohne Pedal (Befund WT1)
const pedalRuns = [];
for (const pedal of ['strom', 'taste']) {
  const P = emptyRun({ pedal, secs: 400 });
  pedalRuns.push(`${pedal} ${(P.vEmpty * 3.6).toFixed(0)} km/h, ${P.stopT !== null ? (P.stopT - P.emptyAt).toFixed(1) : '–'} s`);
  ok(P.emptyAt !== null && P.vEmpty > 30 && P.faster === 0, `Pedal ${pedal}: leer bei ${P.vEmpty.toFixed(1)} m/s, danach ${P.faster}× schneller geworden`);
  ok(P.reason === 'akku' && P.stopT - P.emptyAt < 40, `Pedal ${pedal}: Ende ${P.reason} nach ${P.stopT !== null ? (P.stopT - P.emptyAt).toFixed(1) : '–'} s Ausrollen (leer bei ${P.emptyAt !== null ? P.emptyAt.toFixed(0) : '–'} s)`);
}
// mit Ziel liegt der erste Ladepark auf dem Weg außer Reichweite: Die Karte nennt wie OMI den Abstecher in Reichweite –
// einen Ladepark oder die Ladesäule des nächsten Orts (trip.js restsAhead)
const K = emptyRun({ target: 'München', battery: 10.05, reach: 32, secs: 4 });
const k1 = K.cards[0];
const told = K.said.filter((t) => k1 && k1.park && t.includes(k1.park + ' in ')).pop() || '';
ok(k1 && k1.lvl === 1 && k1.park !== '' && told.includes(k1.park + ' in ') && K.onRoute && k1.park !== K.onRoute,
  `Ladepark der Karte ${k1 ? k1.park : '–'}, OMI: „${told}“, erster auf dem Weg: ${K.onRoute}`);

// --- 4b. Leer an den Ladeplatz ----------------------------------------------------------------------------------------
// (Audit 9, Befund SG1, 16.12.2026) Besitzer: Ein Stream endet am Navi-Ziel ohne neues Gebot oder mit leerem Akku – wer
// leer noch an eine Ladung kommt, wird nicht beendet, wer nicht, schon. Geladen wird erst im Stand (an der geplanten
// Säule und im Park nach POST_ZONE.still von selbst, sonst mit L), das Ende „akku“ kam aber schon unter 1,5 m/s: Wer mit
// dem letzten Prozent an die Säule rollte und in ihrer Zone hielt, war einen Meter vor dem Stand raus. Ein Mensch am
// Steuer (die Welt bremst nicht, plan/COMMON.md §10), der Ladeplatz der Welt wie in main.js (chargeSpot, charge, Arrival
// mit Spielzeit): Ziel Hanau, die Säule steht hinter dem Brunnenplatz. Nach dem Halt am Brunnen fährt er weiter, und der
// Akku ist leer, sobald der Wagen ohne Strom gerade bis ziel(pa) rollt (Meter ab Beginn des Orts; pa: Lage der Säule,
// map/parks.js postAt); er rollt aus, ohne Pedal. park: statt dessen in den ersten Ladepark am Weg (eingeplant wie in
// Abschnitt 3), pa ist dort PARK. plan: die Säule ist eingeplant (L auf der Autobahn); taste: so viele Sekunden nach dem
// Stand drückt er L.
function leerZurSaeule({ park = false, plan = true, ziel, taste = null, secs = 420 }) {
  Math.random = mulberry32(11);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose(), fx: loose(), pickups: loose({ update: () => NONE }),
    world: {
      trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.release(), square: () => null, town: () => null,
      hold: (sec) => (arrival.held = { s: trip.s + 0.3, sec, place: sec.place, park: -1 }),
      chargeSpot: (v, press) => arrival.chargeSpot(trip, v, press), charge: (v) => arrival.charge(trip, v),
    },
  });
  game.start({ upgrades: {}, best: {} });
  const town = park ? -1 : findPlace('Hanau');
  if (!park) trip.setTarget(town);
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.battery = 9.5;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false, ladestopp: false };
  const out = { plan: null, park: -1, leer: null, zone: null, stand: null, ende: null, laden: null, voll: null, hinweis: false, gedrueckt: null };
  // (im Park steht kein Brunnen davor)
  let brunnen = park;
  for (let i = 0; i < secs / DT; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    if (!out.plan && game.t > 1.5) {
      if (park) {
        const r = trip.restsAhead(4).find((q) => q.park >= 0);
        if (r) trip.setStop(r.park);
        out.park = trip.stop;
      } else if (plan) game.akku.planStop();
      out.plan = { post: trip.post, stop: trip.stop };
      p.battery = 40;
    }
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = J.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const hier = park ? sec.kind === 'park' && out.park >= 0 && sec.park === out.park : sec.kind === 'stadt' && sec.place === town;
    const u = hier ? p.s - sec.s0 : -1;
    const pa = park ? PARK : hier && sec.postAt ? sec.postAt : POST;
    // bis dahin wie in laden2-test: 50 km/h im Ort und im Park, am Brunnen hält er selbst (mit 3 m/s² am Haltepunkt)
    let v = sec.kind === 'stadt' || sec.kind === 'park' ? 50 / 3.6 : sec.kind === 'ab' ? 130 / 3.6 : 90 / 3.6;
    const halt = arrival.stop(trip);
    const amBrunnen = !!halt && halt.place >= 0 && !brunnen;
    if (amBrunnen) v = Math.min(v, Math.sqrt(2 * 3 * Math.max(0, halt.s - p.s - 0.3)));
    // (nicht, solange er noch auf die 50 km/h herunterbremst)
    if (hier && brunnen && !out.leer && p.speed <= v + 0.5 && u + (p.speed * p.speed) / (2 * 1.45) >= ziel(pa)) {
      p.battery = 0;
      out.leer = { u: +u.toFixed(1), kmh: +(p.speed * 3.6).toFixed(1) };
      out.zone = [+(pa.u - POST_ZONE.back).toFixed(1), +(pa.halt + POST_ZONE.ahead).toFixed(1)];
    }
    ctl.throttle = out.leer || game.charging ? 0 : p.speed < v - 0.2 ? 0.3 : 0;
    ctl.brake = out.leer ? 0 : p.speed > v + 0.3 || (amBrunnen && halt.s - p.s < 0.3 && p.speed > 0.02) ? 1 : 0;
    ctl.ladestopp = taste !== null && !!out.stand && !out.gedrueckt && !game.charging && game.t - out.stand.t >= taste;
    if (ctl.ladestopp) out.gedrueckt = { t: +(game.t - out.stand.t).toFixed(2), hinweis: game.akku.hint };
    const was = !!game.charging;
    game.offAutobahn = sec.kind !== 'ab';
    game.update(DT, ctl, camera);
    if (out.leer && !out.stand && p.speed < 0.15) out.stand = { u: +u.toFixed(1), t: game.t };
    if (out.stand && !game.charging && game.akku.hint) out.hinweis = true;
    if (game.over) {
      out.ende = { grund: game.over.reason, u: +u.toFixed(1), kmh: +(p.speed * 3.6).toFixed(1), t: +(out.leer ? game.t : -1).toFixed(2) };
      break;
    }
    if (was && !game.charging) out.voll = { akku: p.battery, t: game.t };
    const evs = trip.update(p.s, p.x);
    for (const ev of evs) game.onTrip(ev);
    const rest = arrival.update(trip, evs, p.speed, game.t);
    if (rest && rest.type === 'charge') game.onTrip(rest);
    if (game.charging && !out.laden) out.laden = { u: +(p.s - game.charging.sec.s0).toFixed(1), post: game.charging.post, park: game.charging.park, nachStand: out.stand ? +(game.t - out.stand.t).toFixed(2) : null };
    // am Brunnen angekommen: weiter zur Säule dahinter
    if (rest && rest.type === 'rest') {
      brunnen = true;
      arrival.release();
    }
    if (out.voll && game.t - out.voll.t > 5) break;
  }
  out.town = town;
  out.running = game.running && !game.over;
  return out;
}
{
  const inZone = (R) => !!R.stand && !!R.zone && R.stand.u >= R.zone[0] && R.stand.u <= R.zone[1];
  // a) eingeplant, mit 0 % in die Zone gerollt: Er lädt dort von selbst, der Stream geht weiter
  const mitte = (pa) => (pa.u + pa.halt) / 2;
  const A = leerZurSaeule({ plan: true, ziel: mitte });
  ok(A.plan && A.plan.post === A.town && A.leer && A.leer.kmh > 30, `leer an der geplanten Säule: Plan ${JSON.stringify(A.plan)}, leer ab ${JSON.stringify(A.leer)}`);
  ok(!A.ende && inZone(A), `leer an der geplanten Säule: Ende ${JSON.stringify(A.ende)} statt Laden (Zone ${A.zone}, Stand ${JSON.stringify(A.stand)})`);
  ok(A.laden && A.laden.post === A.town && A.laden.nachStand >= POST_ZONE.still - DT && A.voll && A.voll.akku === 100 && A.running, `leer an der geplanten Säule: Laden ${JSON.stringify(A.laden)}, danach ${JSON.stringify(A.voll)}, Stream läuft: ${A.running}`);
  // b) ohne Plan: Er steht in der Zone, nichts endet, der Rand bietet L an; mit L lädt er
  const B = leerZurSaeule({ plan: false, ziel: mitte, taste: 8 });
  ok(B.plan && B.plan.post < 0 && !B.ende && inZone(B) && B.hinweis && B.gedrueckt && B.gedrueckt.hinweis, `leer an der Säule ohne Plan: Ende ${JSON.stringify(B.ende)}, Stand ${JSON.stringify(B.stand)} (Zone ${B.zone}), Hinweis ${B.hinweis}, L ${JSON.stringify(B.gedrueckt)}`);
  ok(B.laden && B.laden.post === B.town && B.voll && B.voll.akku === 100 && B.running, `leer an der Säule ohne Plan: nach L ${JSON.stringify(B.laden)}, danach ${JSON.stringify(B.voll)}`);
  // c) vor der Zone liegen geblieben (und oben: leer auf der Autobahn): Dort kommt er an keine Ladung mehr – Ende „akku“
  const C = leerZurSaeule({ plan: true, ziel: (pa) => pa.u - POST_ZONE.back - 12 });
  ok(C.leer && C.ende && C.ende.grund === 'akku' && C.zone && C.ende.u < C.zone[0] && !C.laden, `leer vor der Zone der Säule: Ende ${JSON.stringify(C.ende)} (Zone ${C.zone}), Laden ${JSON.stringify(C.laden)}`);
  ok(E.reason === 'akku', 'leer auf der Autobahn: kein Ende „akku“');
  // d) dasselbe im Ladepark: mit 0 % neben die Heldenbucht gerollt, er lädt von selbst
  const D = leerZurSaeule({ park: true, ziel: mitte });
  ok(D.park >= 0 && D.leer && D.leer.kmh > 30 && !D.ende && inZone(D), `leer im Ladepark: Park ${D.park}, leer ab ${JSON.stringify(D.leer)}, Ende ${JSON.stringify(D.ende)} (Zone ${D.zone}, Stand ${JSON.stringify(D.stand)})`);
  ok(D.laden && D.laden.park === D.park && D.voll && D.voll.akku === 100 && D.running, `leer im Ladepark: Laden ${JSON.stringify(D.laden)}, danach ${JSON.stringify(D.voll)}, Stream läuft: ${D.running}`);
  console.log(`  Leer an den Ladeplatz: geplant ab ${A.leer ? A.leer.kmh : '–'} km/h gerollt, Stand bei u ${A.stand ? A.stand.u : '–'} m, lädt nach ${A.laden ? A.laden.nachStand : '–'} s; ohne Plan L nach ${B.gedrueckt ? B.gedrueckt.t : '–'} s; im Ladepark Stand bei u ${D.stand ? D.stand.u : '–'} m, lädt nach ${D.laden ? D.laden.nachStand : '–'} s; vor der Zone (u ${C.ende ? C.ende.u : '–'} m) Ende „${C.ende ? C.ende.grund : '–'}“`);
}

// --- Popcorn ins Auto ------------------------------------------------------------------------------------------------
// Die Maschine steht oben auf der Heldensäule (kit/rest.js popcorn_post, um POST_POP.yaw gedreht), der Wagen rückwärts
// in der Heldenbucht (rollPose zu Beginn des Ausparkens). Jedes Korn springt vorn aus der offenen Tür der Maschine und
// fliegt im Bogen durch das offene Fahrerfenster: Strahlen längs seiner Bahn gegen die Meshes des Wagens (models/
// tesla.js) treffen bis dorthin nichts außer dem Glas in der Öffnung (dort ist das Fenster unten), mit Abstand zu ihrem
// Rahmen.
const fly = { n: 0, ok: 0, margin: Infinity, apex: -Infinity, door: 0 };
{
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const THREE = await import('three');
  const { buildTesla } = await import('../src/models/tesla.js');
  const { MACHINE } = await import('../src/world/kit/rest.js');
  const { flyPath, flyTime, windowAim, FLY, POPPING_AT, POPPING_YAW } = await import('../src/world/xxl/popping.js');
  const tesla = buildTesla();
  tesla.setWindow(1);
  tesla.root.updateMatrixWorld(true);
  const win = tesla.windowOpening();
  const meshes = [];
  tesla.root.traverse((o) => o.isMesh && o.visible && meshes.push(o));
  const Y = new THREE.Vector3(0, 1, 0);
  const q = rollPose(U, 0, {});
  const car = new THREE.Matrix4().compose(new THREE.Vector3(q.x, 0.05, -q.u), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -q.yaw, 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
  // Säule im Park (planPark: zur Straße gedreht, FACE −π/2), Hof 0,05 m über der Straße
  const FACE = -Math.PI / 2;
  const [px, pu] = at(CHARGE.post[0], CHARGE.post[1]);
  const mach = new THREE.Matrix4().compose(new THREE.Vector3(px, 0.05, -pu).add(new THREE.Vector3(...POPPING_AT).applyAxisAngle(Y, FACE)), new THREE.Quaternion().setFromAxisAngle(Y, FACE + POPPING_YAW), new THREE.Vector3(1, 1, 1));
  const carInv = car.clone().invert();
  const machInv = mach.clone().invert();
  const aim = windowAim(win, new THREE.Vector3()).applyMatrix4(car).applyMatrix4(machInv);
  const along = new THREE.Vector3(0, 0, 1).transformDirection(car).transformDirection(machInv);
  const zA = (y) => win.a0.z + (win.a1.z - win.a0.z) * Math.min(1, Math.max(0, (y - win.a0.y) / (win.a1.y - win.a0.y)));
  const edge = (h) => Math.min(h.y - win.bottom, win.top - h.y, h.z - zA(h.y), win.zB - h.z);
  const ray = new THREE.Raycaster();
  const [a, b, v, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let j = 0; j < FLY.n; j++) for (let k = 0; k < 16; k++) {
    fly.n++;
    const tf = flyTime(j, k);
    // aus der Tür: vorn hinaus, unter dem Dach der Kabine und zwischen ihren Pfosten
    flyPath(aim, along, j, k, 0, a, v);
    const tz = (MACHINE.d / 2 - a.z) / v.z;
    if (!(v.z > 0 && Math.abs(a.x + v.x * tz) < MACHINE.w / 2 - 0.03 && a.y + v.y * tz - 4.905 * tz * tz < MACHINE.base + MACHINE.cab - 0.015)) fly.door++;
    let through = null;
    let hit = null;
    for (let i = 0; i < 160 && !hit; i++) {
      flyPath(aim, along, j, k, (tf * i) / 160, a).applyMatrix4(mach).applyMatrix4(carInv);
      flyPath(aim, along, j, k, (tf * (i + 1)) / 160, b).applyMatrix4(mach).applyMatrix4(carInv);
      fly.apex = Math.max(fly.apex, a.y);
      d.subVectors(b, a);
      ray.set(a, d.clone().normalize());
      ray.far = d.length();
      for (const h of ray.intersectObjects(meshes, false)) {
        if (!through && edge(h.point) > 0.035) {
          through = h.point.clone();
          continue;
        }
        if (!through) hit = h.point;
        break;
      }
    }
    if (through && !hit) {
      fly.ok++;
      fly.margin = Math.min(fly.margin, edge(through));
    }
  }
  ok(fly.ok === fly.n && fly.door === 0, `Popcorn: ${fly.ok} von ${fly.n} Körnern durchs offene Fenster, ${fly.door} nicht aus der Tür der Maschine`);
}

console.log(
  `Akku leer: Karten bei ${E.cards.map((c) => c.pct.toFixed(1) + ' %').join(' / ')} (${c1 ? c1.park + ', ' + c1.km.toFixed(1) + ' km' : '–'}), ausgerollt aus ${(E.vEmpty * 3.6).toFixed(0)} km/h in ${E.stopT !== null ? (E.stopT - E.emptyAt).toFixed(1) : '–'} s; ` +
    `mit voll getretenem Pedal (${pedalRuns.join('; ')})`,
);
console.log(
  `Ladestopp: Halt bei u ${PARK.halt} m, Einparken ${dockStat.len.toFixed(2)} m in ${dockStat.T.toFixed(2)} s (Abstand ${dockStat.minC.toFixed(2)} m zu ${dockStat.minWho}), ` +
    `Ausparken ${ROLL_T.toFixed(2)} s bis u ${e.u.toFixed(2)} (Abstand ${rollStat.minC.toFixed(2)} m zu ${rollStat.minWho}), ganzer Stopp ${full.charged ? full.charged.t : '?'} s; ` +
    runs.map(([n, r]) => `${n}: ${r.charged ? r.charged.t : '?'} s`).join(', '),
);
if (postRun) {
  const R = postRun;
  console.log(`Ladesäule: ${R.first ? R.first.name + ' nach ' + R.first.km.toFixed(1) + ' km' : '–'} als nächster Ladeplatz, eingeplant mit L, Halt bei u ${R.halt ? R.halt.u.toFixed(2) : '–'} m (Halt der Säule ${R.halt ? R.halt.want.toFixed(2) : '–'}, ${R.halt && R.halt.after ? 'hinter' : 'vor'} dem Brunnen), Stopp ${R.charged ? R.charged.t : '?'} s, danach am Brunnen bei u ${R.rest ? R.rest.u.toFixed(1) : '–'} m`);
}
console.log(`Popcorn: ${fly.ok} von ${fly.n} Körnern springen aus der Tür der Maschine oben auf der Säule (bis ${fly.apex.toFixed(2)} m hoch) und fliegen durchs offene Fahrerfenster, mindestens ${fly.margin.toFixed(3)} m vom Rahmen`);

// --- Frühe Akku-Warnung ---------------------------------------------------------------------------------------------
// Unter REISE_AKKU.early warnt OMI, sobald der nächste Halt der letzte in Reichweite ist. Die Ladesäulen der nächsten
// Orte (wenige Kilometer dahinter) zählen dabei nicht als „dahinter“: Liegt hinter dem Park nur die Säule des Orts
// 4 km weiter in Reichweite, ist er trotzdem die letzte Gelegenheit, die weiter trägt. Ein Halt ab past km dahinter
// in Reichweite (oder eine volle Liste, die ganz in diesen past km liegt) hält die Warnung zurück. Gerechnet mit dem
// echten Game und einer Fahrt, die genau diese Halte nennt.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const A = REISE_AKKU;
  const rest = (name, km, m, extra = {}) => ({ name, km, m, realM: 300, park: 1, post: -1, planned: false, ...extra });
  const park = rest('Ladepark Testhausen', 30, 2000);
  const cases = [
    ['Säule 4 km hinter dem Park', [park, rest('Ladesäule in Testdorf', 34, 2150, { park: -1, post: 3 }), rest('Ladepark Fernweh', 140, 9e6)], true],
    ['Säule 4 km dahinter und eine weit hinten in Reichweite', [park, rest('Ladesäule in Testdorf', 34, 2150, { park: -1, post: 3 }), rest('Ladesäule in Weiterweg', 30 + A.past + 1, 3200, { park: -1, post: 4 })], false],
    ['volle Liste in den nächsten Kilometern', Array.from({ length: A.look }, (_, i) => rest('Ladesäule ' + i, 30 + i, 2000 + 30 * i, { park: -1, post: i }))],
    // (die häufige Lage: Säulen in jedem Ort, die Liste voll, die weiten Halte außer Reichweite)
    ['volle Liste, die weiten außer Reichweite', [park, ...Array.from({ length: A.look - 2 }, (_, i) => rest('Ladesäule ' + i, 31 + i, 2050 + 30 * i, { park: -1, post: i })), rest('Ladepark Fernweh', 30 + A.past + 5, 9e6)], true],
    ['nichts dahinter', [park], true],
  ];
  const said = [];
  for (const [what, rests, want = false] of cases) {
    const sim = makeStream({ seed: 2 });
    const g = sim.game;
    const trip = { scale: 1, km: 0, restsAhead: (n) => rests.slice(0, n), pastTarget: () => null };
    g.world.trip = () => trip;
    g.player.battery = 60;
    g.akku.meter.next = 0;
    g.akku.warned = 0;
    let line = null;
    g.say = (text) => (line = text);
    g.akku.journeyBattery();
    ok(!!line === want && (!want || line === fillTemplate(A.last, { pct: 60, park: rests[0].name, wo: 'in 30 Kilometern' }) || /liegt noch in Reichweite/.test(line)), `Frühe Akku-Warnung (${what}): ${line || 'keine'}`);
    if (line) said.push(line);
  }
  console.log(`Frühe Akku-Warnung bei 60 %: ${said.length} von ${cases.length} Lagen („${said[0] || '–'}“), Säulen bis ${A.past} km hinter dem Park zählen nicht`);
}
// --- Frühe Akku-Warnung noch einmal bei einem neuen Ziel ------------------------------------------------------------
// Eigentümer, 19.12.2026, auf Audit 11 R16, Frage F1 („Ja, bei neuem letztem Ladeplatz“): Ist mit einem neuen Ziel ein
// anderer Ladeplatz der letzte in Reichweite, warnt OMI noch einmal, auch wenn sie schon gewarnt hat. Bis dahin kam die
// frühe Warnung nur einmal je Ladung (Keim 2020, Start Dassow: früh bei 63 % ohne Ziel, nach dem neuen Ziel Torfhaus
// war der Ladepark Braunschweig bei 36 % der letzte in Reichweite – keine Warnung, Akku leer 300 m vor der Bucht).
// Mit dem echten Game und einer Fahrt, die genau diese Halte nennt: noch einmal nur für ein angesagtes neues Ziel
// (nicht mitten im Bieterrennen), nur für einen Platz in Reichweite, der der letzte ist und noch nicht genannt war (das
// Ziel springt hin und her: kein Satz doppelt), nicht während BrunnenTV und nicht, während die Welt zum Halt bremst; eine
// nie gesprochene Warnung kommt wieder; nach dem Laden (über early + 5 %) gilt jeder Platz wieder als neu.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const A = REISE_AKKU;
  const rest = (name, km, m, extra = {}) => ({ name, km, m, realM: 300, park: -1, post: 1, planned: false, ...extra });
  const weit = rest('Ladepark Fernweh', 300, 9e6, { park: 9, post: -1 });
  const platz = {
    hannover: rest('Ladesäule in Hannover', 0.5, 500, { post: 11 }),
    braunschweig: rest('Ladepark Braunschweig', 40, 2500, { park: 12, post: -1 }),
    seesen: rest('Ladepark Seesen', 60, 3000, { park: 13, post: -1 }),
    goslar: rest('Ladesäule in Goslar', 50, 2800, { post: 14 }),
    zuweit: rest('Ladepark Zuweit', 90, 9e6, { park: 15, post: -1 }),
    halle: rest('Ladepark Halle', 30, 2000, { park: 16, post: -1 }),
    halle2: rest('Ladepark Weiterhin', 30 + A.past + 5, 2600, { park: 17, post: -1 }),
  };
  const sim = makeStream({ seed: 2 });
  const g = sim.game;
  let rests = [];
  const trip = { scale: 1, km: 0, stop: -1, post: -1, version: 0, restsAhead: (n) => rests.slice(0, n), pastTarget: () => null };
  g.world.trip = () => trip;
  g.world.stopping = () => false;
  g.halt = false;
  g.tv = null;
  g.akku.warned = 0;
  g.player.battery = 63;
  const ziele = Object.fromEntries(['Braunschweig', 'Torfhaus', 'Magdeburg', 'Goslar', 'Halle', 'Wernigerode', 'Harz', 'Celle'].map((n) => [n, { name: n }]));
  let lines = [];
  let fallen = false;
  g.say = (text, mood, o) => {
    if (fallen) return o?.onDrop?.();
    // (gesprochen; Angebot und Chat bei onStart sind hier nicht gefragt)
    lines.push(text);
  };
  // ein Schritt: Ziel (angesagt oder nicht; 'bestellt': die Durchsage steht in said, hat aber noch nicht begonnen), die
  // Halte voraus; was OMI sagt
  const schritt = (ziel, liste, angesagt = true) => {
    g.navi.target = ziel;
    g.auction.said = ziel && angesagt ? { t: ziel, wer: 'x', gebot: 10, gesagt: angesagt !== 'bestellt' } : null;
    rests = [...liste, weit];
    lines = [];
    g.t += 1;
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    return lines.join(' | ');
  };
  const nennt = (line, r) => line === fillTemplate(A.last, { pct: Math.round(g.player.battery), park: r.name, wo: `in ${String(r.km).replace('.', ',')} Kilometern` });
  const L = [];
  const fall = (was, line, soll) => {
    L.push(`${was}: ${line || '–'}`);
    ok(soll ? nennt(line, soll) : !line, `Frühe Warnung noch einmal – ${was}: ${line ? `„${line}“` : 'keine'}${soll ? `, erwartet ${soll.name}` : ''}`);
  };
  fall('ohne Ziel, Hannover der letzte', schritt(null, [platz.hannover]), platz.hannover);
  fall('dieselbe Lage eine Sekunde später', schritt(null, [platz.hannover]), null);
  g.player.battery = 36;
  fall('neues Ziel mitten im Bieterrennen (nicht angesagt)', schritt(ziele.Torfhaus, [platz.braunschweig], false), null);
  // (die Durchsage ist bestellt, Gong, aber sie spricht noch nicht: Die Warnung käme vor ihr – Code-Audit 11 R18-D1)
  fall('neues Ziel Torfhaus, Durchsage noch nicht begonnen', schritt(ziele.Torfhaus, [platz.braunschweig], 'bestellt'), null);
  fall('neues Ziel Torfhaus angesagt, Braunschweig der letzte', schritt(ziele.Torfhaus, [platz.braunschweig]), platz.braunschweig);
  fall('Torfhaus, eine Sekunde später', schritt(ziele.Torfhaus, [platz.braunschweig]), null);
  fall('Ziel springt zurück, Hannover wieder der letzte', schritt(ziele.Braunschweig, [platz.hannover]), null);
  fall('und wieder Torfhaus', schritt(ziele.Torfhaus, [platz.braunschweig]), null);
  fall('neues Ziel, derselbe letzte Platz', schritt(ziele.Celle, [platz.braunschweig]), null);
  // BrunnenTV, Kaugummiautomat und der Halt am Brunnen oder an der Säule halten sie zurück; danach kommt sie
  g.tv = { n: 1 };
  fall('neues Ziel Magdeburg während BrunnenTV', schritt(ziele.Magdeburg, [platz.seesen]), null);
  g.tv = null;
  g.world.stopping = () => true;
  fall('… während die Welt zum Halt bremst', schritt(ziele.Magdeburg, [platz.seesen]), null);
  g.world.stopping = () => false;
  fall('… danach', schritt(ziele.Magdeburg, [platz.seesen]), platz.seesen);
  fall('neues Ziel, der nächste Platz außer Reichweite', schritt(ziele.Wernigerode, [platz.zuweit]), null);
  fall('neues Ziel, dahinter noch einer in Reichweite (nicht der letzte)', schritt(ziele.Halle, [platz.halle, platz.halle2]), null);
  // nie gesprochen (die Warnung verfiel in der Warteschlange): Sie kommt wieder
  fallen = true;
  fall('neues Ziel Goslar, die Warnung verfällt', schritt(ziele.Goslar, [platz.goslar]), null);
  fallen = false;
  fall('… und kommt wieder', schritt(ziele.Goslar, [platz.goslar]), platz.goslar);
  // geladen (über early + 5 %), dann wieder darunter: jeder Platz ist wieder neu
  g.player.battery = A.early + 6;
  schritt(ziele.Goslar, [platz.goslar]);
  g.player.battery = 60;
  fall('nach dem Laden, Ziel Harz, Hannover der letzte', schritt(ziele.Harz, [platz.hannover]), platz.hannover);
  console.log(`Frühe Akku-Warnung bei neuem Ziel:\n  ${L.join('\n  ')}`);
}
// … und im simulierten Stream (Keim 2020, Start Dassow wie in Runde 16, Fahrer mittel, der Akku echt): Der Fahrer lehnt
// je Ladung die erste frühe Warnung ab und nimmt jede weitere an (wie der Stream-Simulator: Taste L bei jeder neuen
// Warnung). Ohne die zweite Warnung lief der Akku leer (19 s ohne Strom, der Stream endete); mit ihr nicht.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const { startList, startNode, startPlace } = await import('../src/game/starts.js');
  const starts = startList();
  const k = starts[(2020 * 7919) % starts.length];
  ok(k === 'Dassow', `Keim 2020: Startort ${k} statt Dassow (Reihenfolge der Startorte geändert?)`);
  // ein Stream ab Dassow (Keim seed): wie oft der Akku leer war und welche frühen Warnungen „noch einmal“ für ein neues
  // Ziel kamen – und welche davon vor der Navi-Durchsage ihres Ziels
  const lauf = (seed) => {
    const sim = makeStream({ seed, endless: true, charge: true, start: startNode(k), place: startPlace(k) });
    const g = sim.game;
    const plan = g.akku.planStop.bind(g.akku);
    let abgelehnt = false;
    let ladung = 0;
    g.akku.planStop = () => {
      if (g.stats.parkCharges !== ladung) {
        ladung = g.stats.parkCharges;
        abgelehnt = false;
      }
      if (!abgelehnt && g.akku.warned === 1) abgelehnt = true;
      else plan();
    };
    // jede frühe Warnung „noch einmal“ für ein neues Ziel: Die letzte Navi-Durchsage davor nennt dieses Ziel (die Warnung
    // reiht sich hinter die Durchsage ein; das Protokoll des Simulators steht in der Reihenfolge der Warteschlange).
    // Code-Audit 11 R18-D1: 2 von 3 kamen nach dem Gong vor der Durchsage.
    const jb = g.akku.journeyBattery.bind(g.akku);
    const nochmal = [];
    g.akku.journeyBattery = () => {
      const [w0, e0, war, n0] = [g.akku.warns, g.akku.earlyTarget, g.akku.warned, sim.log.say.length];
      jb();
      if (g.akku.warns > w0 && war === 1 && g.akku.earlyTarget !== e0) nochmal.push({ t: g.t, ziel: g.navi.target, n0 });
    };
    let leer = 0;
    for (let s = 0; s < 75 * 60 && sim.step(1); s++) if (sim.p.battery <= 0.5 && !g.charging) leer++;
    const frueh = sim.log.say.filter((x) => /liegt noch in Reichweite/.test(x.text));
    const durchsage = /Das neue Ziel lautet/;
    const vorDurchsage = nochmal.filter((f) => {
      const w = sim.log.say.findIndex((x, i) => i >= f.n0 && /liegt noch in Reichweite/.test(x.text));
      const d = sim.log.say.slice(0, w).findLast((x) => durchsage.test(x.text));
      return w < 0 || !d || !d.text.endsWith(' ' + f.ziel.name + '.');
    });
    return { seed, leer, nochmal, vorDurchsage, frueh, ladungen: g.stats.parkCharges };
  };
  const L0 = lauf(2020);
  ok(!L0.leer, `Keim 2020 (${k}), erste frühe Warnung je Ladung abgelehnt: ${L0.leer} s ohne Strom`);
  // (wie viele Warnungen „noch einmal“ für ein neues Ziel kommen, hängt am Verlauf des Streams – nach dem gewürfelten
  // Auftakt der Bieterrunden, economy.js AUFTAKT, kam mit Keim 2020 nur eine: Bis es zwei sind, laufen weitere Keime ab
  // Dassow mit, höchstens sechs)
  const laeufe = [L0];
  for (let i = 1; i <= 6 && laeufe.reduce((n, L) => n + L.nochmal.length, 0) < 2; i++) laeufe.push(lauf(2020 + i));
  const alle = laeufe.flatMap((L) => L.vorDurchsage.map((f) => `Keim ${L.seed}: ${f.ziel.name} bei ${f.t.toFixed(0)} s`));
  const zahl = laeufe.reduce((n, L) => n + L.nochmal.length, 0);
  ok(zahl >= 2 && !alle.length, `Keim 2020${laeufe.length > 1 ? ` bis ${2020 + laeufe.length - 1}` : ''}: ${alle.length} von ${zahl} frühen Warnungen für ein neues Ziel vor dessen Navi-Durchsage (${alle.join(', ')})`);
  // (die Zahl der frühen Warnungen je Ladung hängt am Verlauf des Streams – nach PR 270, Ziel-Takt, 5 bei 4 Ladungen;
  // dass es die zweiten gibt, prüft zahl oben)
  console.log(`Keim 2020 (${k}), erste frühe Warnung je Ladung abgelehnt: ${L0.leer} s ohne Strom, ${L0.ladungen} Ladungen, ${L0.frueh.length} frühe Warnungen, davon ${L0.nochmal.length} für ein neues Ziel${laeufe.length > 1 ? ` (mit ${laeufe.length - 1} weiteren Keimen ${zahl})` : ''}, alle nach dessen Navi-Durchsage`);
}
// --- OMIs Frage und Taste L meinen denselben Ladeplatz ---------------------------------------------------------------
// Code-Audit 11 R70-A1 (23.12.2026), beim Mitlesen eines Streams nach Kapstadt gefunden: Auf der A3, 16 km vor dem
// Flughafen Frankfurt, fragte OMI „Akku 63 Prozent. Ladesäule in Kapstadt in 10809 Kilometern liegt noch in Reichweite.
// Ladestopp einplanen?“, und L plante den Ladepark Dreieich. In vier Stunden Stream nahm L bei 19 von 48 Fragen einen
// anderen Platz als den genannten: einen näheren abseits des Wegs („Nächster Ladestopp: Ladepark Riedstadt, in 26
// Kilometern“, L: Flörsheim, 11,6 km) oder die Säule 100 m voraus. Jetzt nennt OMI unter 25 und unter 10 % den nächsten
// Platz, wie ihn L plant; früh nennt sie den letzten in Reichweite am Weg, und L nimmt ihn an, solange die Frage gilt
// (REISE_AKKU.angebot). Ohne Frage plant L weiter den wirklich nächsten (Besitzer, 11.12.2026: „L führt nicht wirklich
// zur nächsten Ladesäule, sondern zu irgendeiner“). Nach einem Platz hinter einer Überfahrt fragt sie früh nicht, und nie
// nach einem, der vorbei ist, ehe ihr Satz endet (REISE_AKKU.satz, trip.restsAhead near und aus).
{
  const { makeStream } = await import('./stream-sim.mjs');
  const A = REISE_AKKU;
  const rest = (name, km, extra = {}) => ({ name, km, m: 500 + km * 30, realM: 300, hop: 0, park: -1, post: -1, planned: false, ...extra });
  const amWeg = rest('Ladepark Testhausen', 45, { park: 7 });
  const abseits = rest('Ladesäule in Abseits', 13, { post: 21, abstecher: true });
  const vorn = rest('Ladesäule in Vorneweg', 0.1, { post: 22, m: 117, realM: 117 });
  const drueben = rest('Ladesäule in Kapstadt', 10809, { m: 4000, hop: 10790, post: 23 });
  // eine Lage: Akku, was am Weg liegt und was L dazu sieht (alle); was OMI sagt, wann der Satz beginnt, was L danach plant
  const lage = ({ akku, weg, dazu = [], tempo = 14, beginnt = true, warte = 5, dann = null, unterwegs = null, danach = akku }) => {
    const sim = makeStream({ seed: 4 });
    const g = sim.game;
    let [am, ab] = [weg, dazu];
    const plan = [];
    const gefragt = [];
    const trip = {
      scale: 1, km: 0, stop: -1, post: -1, version: 0, pastTarget: () => null,
      // (wie trip.js: die Halte am Weg – eine Säule erst ab near Meter voraus –, mit alle auch die abseits, nach Kilometern)
      restsAhead: (n, fits, near = POST.near, alle = false, aus = 0, weit = 0) => {
        gefragt.push([aus, weit]);
        const halte = [...am.filter((q) => q.post < 0 || q.m >= near), ...(alle ? ab : [])];
        return halte.sort((a, b) => a.km - b.km).slice(0, n);
      },
      setStop: (i) => plan.push(i < 0 ? null : 'park ' + i),
      setPost: (i, abst) => plan.push(i < 0 ? null : `post ${i}${abst ? ' Abstecher' : ''}`),
      nextRest: () => null,
    };
    g.world.trip = () => trip;
    g.world.stopping = () => false;
    g.halt = false;
    g.tv = null;
    g.player.speed = tempo;
    g.player.battery = akku;
    g.akku.warned = 0;
    let satz = null;
    let opts = null;
    g.say = (text, mood, o) => {
      if (/^Akku/.test(text)) [satz, opts] = [text, o];
    };
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    if (unterwegs) {
      // (der Satz wartet noch, da ändert sich die Lage: Was sagt er, wenn er dran ist?)
      [am, ab] = unterwegs;
      return { satz, spaeter: opts?.wortlaut() ?? null };
    }
    if (satz && beginnt) opts.onStart(7);
    if (dann) dann(opts);
    g.t += warte;
    g.player.battery = danach;
    const vorL = gefragt.length;
    g.akku.planStop();
    return { satz, plan: plan.filter(Boolean).join(), gefragt: gefragt.slice(0, vorL), taste: gefragt[vorL] };
  };
  const nennt = (L, q) => !!L.satz && L.satz.includes(q.name + (/Nächster/.test(L.satz) ? ',' : ''));
  const L25 = lage({ akku: 22, weg: [amWeg], dazu: [abseits] });
  ok(/Nächster Ladestopp/.test(L25.satz) && nennt(L25, abseits) && L25.plan === 'post 21 Abstecher', `Mit 22 % nennt OMI nicht den nächsten Ladeplatz, den L plant: „${L25.satz}“, L: ${L25.plan}`);
  // (mit dem Weg, den der Wagen bis dahin noch fährt: für OMIs Satz und den Griff zur Taste, für L nur bis in die Ausfahrt)
  const [satzWeg, rueber] = [14 * A.satz, 14 * RUEBER];
  ok(L25.gefragt.length > 0 && L25.gefragt.every(([aus, weit]) => aus === satzWeg + rueber && weit === satzWeg) && L25.taste.join() === `${rueber},0`, `Mit 22 % und 50 km/h sucht OMI bis (Ausfahrt, Weg) ${L25.gefragt.join(' und ')} statt ${satzWeg + rueber},${satzWeg} m, L bis ${L25.taste} statt ${rueber},0 m`);
  const L9 = lage({ akku: 9, weg: [amWeg], dazu: [abseits] });
  ok(/nur noch 9 Prozent/.test(L9.satz) && nennt(L9, abseits) && L9.plan === 'post 21 Abstecher', `Mit 9 %: „${L9.satz}“, L: ${L9.plan}`);
  const frueh = lage({ akku: 57, weg: [amWeg], dazu: [abseits] });
  ok(/liegt noch in Reichweite/.test(frueh.satz) && nennt(frueh, amWeg) && frueh.plan === 'park 7', `Früh (57 %): „${frueh.satz}“, fünf Sekunden später plant L ${frueh.plan}`);
  ok(frueh.gefragt.length > 0 && frueh.gefragt.every(([aus, weit]) => aus === satzWeg + rueber && weit === satzWeg), `Früh und 50 km/h sucht OMI bis (Ausfahrt, Weg) ${frueh.gefragt.join(' und ')} statt ${satzWeg + rueber},${satzWeg} m`);
  // drückt der Fahrer erst, wenn seine Ausfahrt vorbei ist, liegt der genannte Platz nicht mehr voraus: der nächste
  for (const [was, km, soll] of [['noch voraus', 43, 'park 7'], ['3 km weiter über ein Kreuz', 48, 'park 7'], ['an seiner Ausfahrt vorbei, zurück 87 km', 87, 'post 21 Abstecher']]) {
    const weg = [amWeg];
    const L = lage({ akku: 57, weg, dazu: [abseits], warte: 12, dann: () => weg.splice(0, 1, { ...amWeg, km }) });
    ok(L.plan === soll, `Zwölf Sekunden nach der Frage, ${was}: L plant ${L.plan} statt ${soll}`);
  }
  // Bis der Fahrer drückt, ist der Akku etwas leerer: L plant den genannten Platz, solange der ganze Akku reicht, erst dann
  // den nächsten (Code-Audit 11 R81-A33, 31.12.2026: „Ladepark Worms in 28 Kilometern liegt noch in Reichweite. Ladestopp
  // einplanen?“ mit 25,9 %, L sieben Sekunden später mit 25,5 %: Ladepark Lampertheim). Er braucht hier 48,4 %, mit der
  // Reserve von 15 % sind das 57 %.
  const jeM = (k) => (A.perM[k] * 75) / makeStream({ seed: 4 }).game.player.capacity;
  const knappWeg = { ...amWeg, m: 300 + (48.4 - 300 * jeM('real')) / jeM('open') };
  for (const [danach, soll] of [[57, 'park 7'], [56, 'park 7'], [49, 'park 7'], [48, 'post 21 Abstecher']]) {
    const L = lage({ akku: 57, weg: [knappWeg], dazu: [abseits], danach });
    ok(nennt(L, amWeg) && L.plan === soll, `Früh (57 %), gerade noch in Reichweite: „${L.satz}“, mit ${danach} % plant L ${L.plan} statt ${soll}`);
  }
  const nah = lage({ akku: 57, weg: [vorn, amWeg] });
  ok(nennt(nah, amWeg) && nah.plan === 'park 7', `Früh, eine Säule 117 m voraus: „${nah.satz}“, L plant ${nah.plan}`);
  // die Säule 117 m voraus: In Fahrt ist sie vorbei, ehe OMIs Satz endet, im Stand nennt sie sie – bis dahin kam nach der
  // Folge in Kranenburg „Ladepark Arnhem in 45 Kilometern. Bitte dort laden.“, den der Akku nicht mehr schaffte
  const rollt = lage({ akku: 9, weg: [vorn, amWeg] });
  ok(nennt(rollt, amWeg) && rollt.plan === 'park 7', `Mit 9 % und 50 km/h, eine Säule 117 m voraus: „${rollt.satz}“, L plant ${rollt.plan}`);
  const letzte = lage({ akku: 9, weg: [vorn, { ...amWeg, m: 90000 }] });
  ok(nennt(letzte, vorn) && letzte.plan === 'post 22', `… und der nächste danach außer Reichweite: „${letzte.satz}“, L plant ${letzte.plan}`);
  const steht = lage({ akku: 9, weg: [vorn, amWeg], tempo: 0.8 });
  ok(nennt(steht, vorn) && steht.plan === 'post 22', `Mit 9 % im Stand, eine Säule 117 m voraus: „${steht.satz}“, L plant ${steht.plan}`);
  // zählen Tafeln und Navi schon die Meter bis zu seiner Ausfahrt, nennt OMI sie statt der Reisekilometer (R80-A16, unten)
  const fork = { node: PARKS[7].node, sec: { kind: 'ab', len: 4000 } };
  for (const [akku, ausfahrt, q, soll] of [
    [57, 1950, amWeg, 'Akku 57 Prozent. Ladepark Testhausen an der nächsten Ausfahrt liegt noch in Reichweite. Ladestopp einplanen?'],
    [57, 2050, amWeg, 'Akku 57 Prozent. Ladepark Testhausen in 45 Kilometern liegt noch in Reichweite. Ladestopp einplanen?'],
    [22, 950, amWeg, 'Akku 22 Prozent. Nächster Ladestopp: Ladepark Testhausen, an der nächsten Ausfahrt. Einplanen?'],
    [22, 950, { ...amWeg, planned: true }, 'Akku 22 Prozent. Der Ladestopp ist eingeplant: Ladepark Testhausen, an der nächsten Ausfahrt.'],
    [9, 950, amWeg, 'Akku nur noch 9 Prozent! Ladepark Testhausen an der nächsten Ausfahrt. Bitte dort laden.'],
    [9, 950, abseits, 'Akku nur noch 9 Prozent! Ladesäule in Abseits hinter der nächsten Ausfahrt. Bitte dort laden.'],
    // auf dem letzten Kilometer echter Straße die Meter wie im Navi (fmtDistance), davor und auf offener Strecke nicht
    [22, Infinity, { ...vorn, km: 0.42, m: 417, realM: 417 }, 'Akku 22 Prozent. Nächster Ladestopp: Ladesäule in Vorneweg, in 400 Metern. Einplanen?'],
    [22, Infinity, { ...vorn, km: 1.02, m: 1020, realM: 1020 }, 'Akku 22 Prozent. Nächster Ladestopp: Ladesäule in Vorneweg, in 1,1 Kilometern. Einplanen?'],
    [22, Infinity, { ...vorn, km: 3.4, m: 900, realM: 750 }, 'Akku 22 Prozent. Nächster Ladestopp: Ladesäule in Vorneweg, in 3,4 Kilometern. Einplanen?'],
  ]) {
    const { satz } = lage({ akku, weg: [{ ...q, fork, ausfahrt }] });
    ok(satz === soll, `Ausfahrt in ${ausfahrt} m, Akku ${akku} %: „${satz}“ statt „${soll}“`);
  }
  // ohne Frage, vor ihr und lange nach ihr plant L den wirklich nächsten; ebenso, wenn eine Folge den Satz abbrach
  for (const [was, L] of [
    ['bevor OMI fragt', lage({ akku: 57, weg: [amWeg], dazu: [abseits], beginnt: false })],
    [`${A.angebot + 1} s nach der Frage`, lage({ akku: 57, weg: [amWeg], dazu: [abseits], warte: A.angebot + 1 })],
    ['Satz abgebrochen', lage({ akku: 57, weg: [amWeg], dazu: [abseits], dann: (o) => o.onDrop() })],
  ]) ok(L.plan === 'post 21 Abstecher', `Taste L, ${was}: plant ${L.plan} statt den nächsten Ladeplatz (13 km)`);
  // hinter der Überfahrt: früh keine Frage, unter 25 % der nächste diesseits
  const flug = lage({ akku: 63, weg: [drueben], dazu: [abseits], warte: 0 });
  ok(!flug.satz, `Vor dem Flug (63 %) bietet OMI einen Platz hinter ihm an: „${flug.satz}“`);
  const gelandet = lage({ akku: 63, weg: [{ ...drueben, km: 2.1, hop: 0 }], dazu: [] });
  ok(nennt(gelandet, drueben) && gelandet.plan === 'post 23', `Nach der Landung (63 %): „${gelandet.satz}“, L: ${gelandet.plan}`);
  const flug25 = lage({ akku: 24, weg: [drueben], dazu: [abseits] });
  ok(nennt(flug25, abseits), `Vor dem Flug mit 24 %: „${flug25.satz}“`);
  // wartet „Nächster Ladestopp: …“ noch und taucht ein näherer auf, entfällt der Satz (die nächste Warnung nennt ihn)
  const neuer = lage({ akku: 22, weg: [amWeg], unterwegs: [[amWeg], [abseits]] });
  const gleicher = lage({ akku: 22, weg: [amWeg], unterwegs: [[{ ...amWeg, km: 40 }], []] });
  ok(nennt(neuer, amWeg) && neuer.spaeter === null && /in 40 Kilometern/.test(gleicher.spaeter), `Warnung wartet, ein näherer Platz taucht auf: „${neuer.spaeter}“, ohne ihn „${gleicher.spaeter}“`);
  // hop: Auf dem Weg von Erlensee nach Kapstadt liegt vor dem Flug keine Überfahrt, dahinter der ganze Flug
  const trip = new Trip({ rng: mulberry32(1) });
  trip.setTarget(findPlace('Kapstadt'));
  const halte = trip.restsAhead(40);
  const [vor, nach] = [halte.filter((q) => q.km < 1000), halte.filter((q) => q.km >= 1000)];
  ok(vor.length > 0 && nach.length > 0 && vor.every((q) => q.hop === 0) && nach.every((q) => q.hop > 8000 && q.hop < q.km), `Erlensee – Kapstadt: hop ${halte.map((q) => `${q.name} ${q.km.toFixed(0)} km (${q.hop.toFixed(0)})`).join(', ')}`);
  // aus: 100 m vor der Ausfahrt Bad Orb, mit 143 km/h, kam „Akku nur noch 10 Prozent! Ladesäule in Bad Orb in 1,3
  // Kilometern. Bitte dort laden.“ Auf 120 km Straße nach Palermo liegt vor jedem Platz noch so viel offene Strecke, wie
  // aus verlangt – außer der Weg fährt ohnehin dort ab (offene Strecke sind die Meter, die nicht 1:1 zählen).
  const AUS = 200;
  const offen = (q) => q.m - q.realM;
  const zuNah = [];
  let knapp = 0;
  const reise = new Trip({ rng: mulberry32(2) });
  reise.setTarget(findPlace('Palermo'));
  for (let i = 0; i < 12000; i++) {
    const f = reise.section.kind === 'ab' ? reise.section.fork : null;
    const ab = !!f && (f.forced || reise.planFor(f) === 'exit');
    reise.update(reise.s + 10, !f || (ab && f.s - reise.s < J.decel) ? J.L0 : 5.625);
    if (!f || ab || f.taken || f.s <= reise.s || f.s - reise.s > AUS) continue;
    if (reise.restsAhead(4, undefined, POST.near, true).some((q) => offen(q) < AUS)) knapp++;
    for (const q of reise.restsAhead(4, undefined, POST.near, true, AUS)) if (offen(q) < AUS) zuNah.push(`${q.name}, Ausfahrt in ${Math.round(f.s - reise.s)} m`);
  }
  ok(knapp > 20 && !zuNah.length, `Erlensee – Palermo: ${zuNah.length} Mal ein Platz, dessen Ausfahrt keine ${AUS} m mehr weg ist (${zuNah.slice(0, 3).join('; ')}), an ${knapp} Stellen gäbe es einen`);
  // (Name und Kilometer aus einer Frage oder Warnung von OMI)
  const GENANNT = /^Akku .*Prozent[.!] (?:Nächster Ladestopp: )?(Lade(?:park|säule) .*?),? (?:in (?:([\d.,]+|einem) Kilometern?|[\d.]+ Metern)|(?:an|hinter) der nächsten Ausfahrt)\b.*(?:inplanen\?|dort laden\.)$/;
  // … und früh: Was OMI als letzten in Reichweite nennt, plant L bei der Frage und nach ihrem Satz, und nicht weiter weg, als
  // sie sagte. Gefragt 30 bis 390 m vor den Ausfahrten echter Fahrten, mit 112 km/h. (Code-Audit 11 R82-A39, 31.12.2026,
  // Fund von Codex: 300 m vor ihr „Ladepark Basel an der nächsten Ausfahrt liegt noch in Reichweite. Ladestopp einplanen?“,
  // nach dem Satz plante L Basel über einen Umweg von 87 Kilometern)
  {
    const { game: g } = makeStream({ seed: 4 });
    const { player: p, akku } = g;
    const V = 31;
    let frage;
    g.say = (text, mood, o) => {
      if (/ liegt noch in Reichweite/.test(text)) frage = o;
    };
    g.world.stopping = () => false;
    [g.halt, g.tv] = [false, null];
    let [nr, gefragt, dicht] = [0, 0, 0];
    const daneben = [];
    for (const ziel of ['Palermo', 'Hamburg', 'Kapstadt', 'Barcelona', 'Warschau', 'Lissabon']) for (const keim of [1, 2, 4]) {
      const t = new Trip({ rng: mulberry32(keim) });
      t.setTarget(findPlace(ziel));
      g.world.trip = () => t;
      const fahr = (m) => {
        for (const bis = t.s + m; t.s < bis; ) t.update(Math.min(t.s + 10, bis), autoTarget(t), V);
        p.s = t.s;
      };
      let vorige = null;
      for (let i = 0; i < 12000 && t.target >= 0; i++) {
        fahr(10);
        const f = t.section.kind === 'ab' ? t.section.fork : null;
        if (!f || f.taken || f.forced || f.s <= t.s || f === vorige || f.s - t.s > 30 + ((nr * 37) % 13) * 30) continue;
        vorige = f;
        nr++;
        [p.speed, p.battery] = [V, [26, 40, 60][nr % 4 % 3]];
        Object.assign(akku, { warned: 0, angebot: null, earlyTarget: undefined });
        akku.named.clear();
        akku.meter.next = 0;
        frage = null;
        akku.journeyBattery();
        if (!frage) continue;
        gefragt++;
        if (parkAt(f.node) >= 0) dicht++;
        const satz = frage.wortlaut();
        const [, name, km] = GENANNT.exec(satz);
        const bis = t.km + (km ? parseFloat(km.replace(',', '.')) || 1 : 5); // („an der nächsten Ausfahrt“: keine 5 km)
        frage.onStart(7);
        const nach = nr % 3 ? A.satz - 0.5 : 0.5;
        fahr(V * nach);
        g.t += nach;
        akku.planStop();
        const q = t.restsAhead(8).find((r) => r.planned);
        if (q?.name !== name || t.km + q.km > bis + A.past) daneben.push(`${ziel}, ${Math.round(f.s - t.s + V * nach)} m vor der Ausfahrt: „${satz}“, L nach ${nach} s: ${q ? `${q.name}, ${q.km.toFixed(1)} km` : 'keinen'}`);
        t.setStop(-1);
        t.setPost(-1);
      }
    }
    ok(gefragt > 100 && dicht > 20 && !daneben.length, `Frühe Fragen kurz vor Ausfahrten: bei ${daneben.length} von ${gefragt} (${dicht} vor einem Ladepark) plant L etwas anderes (${daneben.slice(0, 3).join('; ')})`);
  }
  // Ein Meter vor der Grenze am Rasthof ohne Ausfahrt reicht es nach dem Satz
  // gerade noch zum Anhalten. Einen Meter weiter darf OMI den Halt nicht mehr versprechen.
  for (const [s, ort] of [[15168, 'Åndalsnes'], [15169, 'Hellesylt']]) {
    const { game: g } = makeStream({ seed: 4 });
    const place = findPlace('Trondheim');
    const t = new Trip({ rng: mulberry32(3), start: places[place].node, place });
    t.setTarget(findPlace('Bergen'));
    g.world.trip = () => t;
    g.world.stopping = () => false;
    const v = 80 / 3.6;
    const bis = (m) => {
      while (t.s < m) t.update(Math.min(m, t.s + 10), autoTarget(t), v);
      g.player.s = t.s;
    };
    bis(s);
    Object.assign(g.player, { speed: v, battery: 26 });
    let frage;
    g.say = (text, mood, o) => { if (o?.wortlaut) frage = o; };
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    const text = frage?.wortlaut();
    ok(text?.includes(ort), `Trondheim bei ${s} m: erwartet ${ort}, gehört „${text}“`);
    if (!text?.includes('noch in Reichweite')) continue;
    frage.onStart(7);
    bis(s + v * A.satz);
    g.t += A.satz;
    g.akku.planStop();
    ok(t.nextRest()?.planned && text.includes(t.nextRest().name), `L nach OMIs Frage bei ${s} m plant ${t.nextRest()?.name} statt „${text}“`);
  }
  // … und im simulierten Stream, der Akku echt: Zu jeder Frage drückt der Fahrer nach 0,5 bis 8 Sekunden L, geplant ist
  // der genannte Platz (danach streicht er ihn, bis zur nächsten Frage). Kam in der Zeit ein neues Ziel, zählt es nicht,
  // und unter 25 % auch nicht, wenn die Fahrt an der Abzweigung zu ihm vorbei ist (genannt: lieber eine Ausfahrt gleich
  // voraus als ein Park außer Reichweite).
  let fragen = 0;
  let geprueft = 0;
  const anders = [];
  for (const seed of [9300, 9301, 9302]) {
    const sim = makeStream({ seed, endless: true, charge: true });
    const g = sim.game;
    const fahrt = g.world.trip();
    const planStop = g.akku.planStop.bind(g.akku);
    g.akku.planStop = () => {};
    let frage = null;
    const say = g.say.bind(g);
    g.say = (text, mood, o) => {
      const m = GENANNT.exec(text);
      if (m) frage = { text, name: m[1], t: g.t, warte: 0.5 + ((fragen++ * 1.7) % (A.satz - 0.5)), ziel: fahrt.target };
      return say(text, mood, o);
    };
    for (let s = 0; s < 40 * 60 * 2; s++) {
      sim.step(0.5);
      if (frage && g.t - frage.t >= frage.warte) {
        // (3 und 11 Sekunden vor einer Ausfahrt: die knappste, die L nimmt, und die knappste, die OMI nennt)
        const da = / liegt noch in Reichweite/.test(frage.text) || [3, 11].some((sek) => fahrt.restsAhead(8, undefined, POST.near, true, sim.p.speed * sek).some((q) => q.name === frage.name));
        if (fahrt.stop < 0 && fahrt.post < 0 && !g.charging && !g.tv && !g.halt && fahrt.target === frage.ziel && da) {
          geprueft++;
          planStop();
          // (der Stopp selbst, nicht nextRest: Liegt er hinter dem Ziel, kennt nextRest ihn erst nach der Ankunft)
          const plan = fahrt.stop >= 0 ? PARKS[fahrt.stop].name : fahrt.post >= 0 ? postName(fahrt.post) : 'keinen';
          if (plan !== frage.name) anders.push(`Keim ${seed}: „${frage.text}“, L nach ${frage.warte.toFixed(1)} s: ${plan}`);
          fahrt.setStop(-1);
          fahrt.setPost(-1);
        }
        frage = null;
      }
      if (sim.p.battery < 5) sim.p.battery = 80;
    }
  }
  ok(geprueft >= 12 && !anders.length, `OMIs Fragen im Stream: bei ${anders.length} von ${geprueft} plant L einen anderen Platz (${anders.slice(0, 3).join('; ')})`);
  console.log(`OMIs Frage und Taste L: unter 25 % „${L25.satz}“, früh „${frueh.satz}“, im Stream ${geprueft} Fragen, bei allen plant L den genannten Platz`);
}
// --- Kilometer oder Ausfahrt -----------------------------------------------------------------------------------------
// Code-Audit 11 R80-A16 (30.12.2026), beim Mitlesen eines Streams aus London gefunden: „Nächste Ausfahrt: 5 Rasthof Shap in
// 450 Metern. Dort fahren wir ab.“ und gleich danach „Ladestopp eingeplant: Ladepark Shap, in 10 Kilometern.“ Das waren
// Reisekilometer (auf der offenen Strecke rund 19 je Kilometer Straße), Tafeln und Navi zählen so kurz vor einer Ausfahrt
// längst die Meter: ab der Tafel des Parks, sonst auf den letzten 1500 m (navroute.js NEAR_M). Ab da nennt OMI die Ausfahrt,
// wenn der Platz gleich hinter ihr liegt. Geprüft in zwei Streams, mit Taste L alle zwei Sekunden: der Satz und, was
// restsAhead zu jedem Platz sagt, gegen Knoten und Meter gerechnet.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const zumPark = J.ramp + parkExcursion().m;
  const dahinter = (q, nx) => q.node === nx.fork.node && (q.park >= 0 ? near(q.m - nx.dist, zumPark, 1) : q.m - nx.dist < 5000);
  let [plaetze, nah, fern] = [0, 0, 0];
  const falsch = [];
  const satz = {};
  for (const seed of [9400, 9402]) {
    const sim = makeStream({ seed, endless: true, charge: true });
    const { game: g } = sim;
    const { say } = g;
    const fahrt = g.world.trip();
    for (let i = 0; i < 10 * 60 * 2; i++) {
      sim.step(0.5);
      if (sim.p.battery < 30) sim.p.battery = 80;
      const nx = fahrt.nextExit();
      if (!nx || nx.dist > 3000) continue;
      for (const q of fahrt.restsAhead(4, undefined, POST.near, true)) {
        const da = dahinter(q, nx);
        plaetze += da;
        if (q.ausfahrt !== (da ? nx.dist : Infinity)) falsch.push(`${q.name}, ${nx.name} in ${nx.dist.toFixed(0)} m: ausfahrt ${q.ausfahrt}`);
      }
      if (i % 4 || fahrt.stop >= 0 || fahrt.post >= 0 || g.charging || g.tv || g.halt) continue;
      let text = '';
      g.say = (t) => (text = t);
      g.akku.planStop();
      g.say = say;
      const q = fahrt.nextRest();
      const ab = fahrt.planFor(nx.fork) === 'exit';
      fahrt.setStop(-1);
      fahrt.setPost(-1);
      if (!text.startsWith('Ladestopp eingeplant')) continue;
      const soll = !!q && ab && dahinter(q, nx) && nx.dist <= Math.max(parkBoard(nx.fork), 1500);
      if (soll) nah++;
      else fern++;
      const wo = soll ? `, ${q.park >= 0 ? 'an' : 'hinter'} der nächsten Ausfahrt.` : q && q.m <= 1000 && q.m - q.realM < 1 ? ' Metern.' : ' Kilometern.';
      if (text.endsWith(wo) || (!soll && text.endsWith('in einem Kilometer.'))) satz[wo] ??= text;
      else falsch.push(`${nx.name} in ${nx.dist.toFixed(0)} m: „${text}“`);
    }
  }
  ok(plaetze > 200 && nah > 20 && fern > 20 && !falsch.length, `Kilometer oder Ausfahrt: ${falsch.length} falsch (${falsch.slice(0, 3).join('; ')}), ${plaetze} Plätze, ${nah} Sätze nah, ${fern} fern`);
  console.log(`Ladeplatz an der nächsten Ausfahrt: ${plaetze} Plätze, eingeplant ${nah}-mal kurz davor („${Object.values(satz).join('“, „')}“), ${fern}-mal weiter weg; im Zielort ${postRun.imOrt.length}-mal die Säule nachgemessen`);
}
// --- Eingeplant kurz vor einer Ausfahrt ------------------------------------------------------------------------------
// Code-Audit 11 R71-A4 (23.12.2026), beim Mitlesen eines Streams aus Leipzig gefunden: Der Fahrer drückte L kurz vor der
// Ausfahrt Magdeburg. Der nächste Ladepark lag an ihr, geplant wurde er über sie, der Wagen fuhr vorbei, und in derselben
// Sekunde hieß es „Ladestopp verpasst. Ich suche die nächste Ladesäule.“, im Chat „Ziel verpasst“. Ebenso, wenn der Weg zu
// einem anderen Platz oder zu einem neuen Ziel an der Ausfahrt gleich voraus abbiegt: „Route wird neu berechnet.“ An einer
// Gabelung, die der Wagen in weniger als RUEBER Sekunden erreicht, bleibt es jetzt beim Plan von vorher, der neue gilt
// dahinter (trip.js setPolicy): Angesagt sind gleich die Kilometer über die nächste Ausfahrt, und der Wagen kommt an.
// Seit R78-A33 auch umgekehrt: Fährt die Route an der Gabelung gleich ab, zählt Taste L die Kilometer zu einem Platz
// geradeaus nicht mehr ohne den Weg über das Kreuz (bis dahin rund zwei Kilometer zu wenig).
{
  const ziele = ['Palermo', 'Barcelona', 'Hamburg', 'Warschau', 'Lissabon', 'Stockholm'];
  /**
   * Reise zu ziel mit V m/s: Anderthalb Sekunden vor jeder Ausfahrt, an der die Route vorbeiführt (ab: an der sie
   * abfährt), kommt ein neuer Plan.
   */
  const reise = (ziel, V, meldet, umplanen, keim, ab) => {
    const t = new Trip({ rng: mulberry32(keim) });
    t.setTarget(findPlace(ziel));
    const R = { gabeln: 0, falsch: [], km: [] };
    // (meldet: Die Welt sagt der Fahrt das Tempo; ohne gilt der neue Plan überall sofort, wie bis zum 23.12.2026)
    const weiter = (x) => t.update(t.s + 4, x, meldet ? V : 0);
    let vorige = null;
    for (let i = 0; i < 40000 && t.target >= 0 && R.gabeln < 8; i++) {
      const f = t.section.fork;
      if (f && !f.taken && !f.forced && f !== vorige && f.s - t.s < V * 1.5 && (t.planFor(f) === 'exit') === ab) {
        vorige = f;
        R.gabeln++;
        const da = umplanen(t, V, R);
        while (!f.taken) for (const e of weiter(ab ? J.L0 : 5.625)) if (e.type === 'fork' && e.fork === f && e.wrong) R.falsch.push(`${ziel}: ${da.was}${e.stop ? ', Stopp verpasst' : ''}`);
        da.danach(weiter);
      }
      weiter(autoTarget(t));
    }
    return R;
  };
  /** Taste L: der nächste Ladeplatz, wie Akku.planStop ihn nimmt; danach bis zu ihm, und die Kilometer stimmen. */
  const taste = (t, V, R) => {
    const r = t.restsAhead(4, undefined, POST.near, true, V * RUEBER)[0];
    const km0 = t.km;
    if (r.post >= 0) t.setPost(r.post, !!r.abstecher);
    else t.setStop(r.park);
    const gleich = t.nextRest();
    return {
      was: `${r.name}, ${r.km.toFixed(1)} km`,
      danach: (weiter) => {
        let da = false;
        for (let n = 0; n < 60000 && !da && (t.stop >= 0 || t.post >= 0); n++) da = weiter(autoTarget(t)).some((e) => (e.type === 'park' && e.planned) || e.type === 'post');
        const km = t.km - km0;
        if (!da || Math.abs(km - r.km) > 0.5 || Math.abs(gleich.km - r.km) > 0.01) R.km.push(`${r.name}: angeboten ${r.km.toFixed(1)}, eingeplant ${gleich.km.toFixed(1)}, ${da ? `gefahren ${km.toFixed(1)} km` : 'nie erreicht'}`);
        t.setStop(-1);
        t.setPost(-1);
      },
    };
  };
  /** Ein neues Ziel (Gebot, Glücksrad), hinter der Gabelung wieder das alte. */
  let n = 0;
  const neuesZiel = (t, V, R) => {
    const alt = t.target;
    const p = (n++ * 37) % places.length;
    // (so weit, wie das Gebot es ausgerechnet hat)
    const soll = t.whatIf(p).km;
    t.setTarget(p);
    const ist = t.reach().km;
    if (Math.abs(ist - soll) > 0.01) R.km.push(`${places[p].name}: geboten ${soll.toFixed(1)}, geplant ${ist.toFixed(1)} km`);
    return { was: `neues Ziel ${places[p].name}`, danach: () => t.setTarget(alt) };
  };
  for (const [was, plan, ab, mind] of [['Taste L', taste, false, 5], ['Neues Ziel', neuesZiel, false, 5], ['Taste L', taste, true, 2], ['Neues Ziel', neuesZiel, true, 1]]) {
    const wo = `${was} 1,5 s vor ${ab ? 'einer Ausfahrt der Route' : 'einer Ausfahrt'}`;
    n = 0;
    const mit = ziele.map((z, i) => reise(z, 25 + 5 * i, true, plan, i + 2, ab));
    n = 0;
    const ohne = ziele.map((z, i) => reise(z, 25 + 5 * i, false, plan, i + 2, ab));
    const [falsch, km, gabeln] = [mit.flatMap((R) => R.falsch), mit.flatMap((R) => R.km), mit.reduce((a, R) => a + R.gabeln, 0)];
    ok(gabeln >= 30 && !falsch.length && !km.length, `${wo} (${gabeln} Mal): ${falsch.length} Mal fuhr der Wagen danach falsch (${falsch.slice(0, 3).join('; ')}), Kilometer falsch: ${km.slice(0, 3).join('; ')}`);
    // (fährt die Route dort ab, fährt der Wagen auch mit dem neuen Plan oft richtig, nur kürzer als angesagt)
    const rot = ohne.flatMap((R) => (ab ? [...R.falsch, ...R.km] : R.falsch));
    ok(rot.length >= mind, `${wo}: Gegenprobe, der neue Plan gilt auch dort sofort: nur ${rot.length} Mal falsch`);
    console.log(`${wo}: ${gabeln} Mal, nie „verpasst“ (ohne die Regel ${rot.length} Mal falsch: ${rot.slice(0, 2).join('; ')})`);
  }
}
// --- OMIs Angebot gilt nach ihrem Satz noch ---------------------------------------------------------------------------
// Code-Audit 11 R78-A33 (24.12.2026), gefunden von der Rüttel-Probe dieses Prüfstands: Auf der Verbindungsfahrbahn an
// einem Kreuz sagte OMI „Akku 25 Prozent. Nächster Ladestopp: Ladepark Ismaning, in 13 Kilometern. Einplanen?“. Sieben
// Sekunden später stand fest, wie es am Kreuz weitergeht (J.lockNode): Ismaning lag jetzt 41 km weit, außer Reichweite,
// und L plante die Ladesäule in Freising. Sie nennt nur noch, was nach ihrem Satz noch so einzuplanen ist, wie sie es
// sagt (trip.js restsAhead weit): an der Weiterfahrt am Knoten, am Zweig der Route und an der Ausfahrt gleich voraus.
{
  /** Fragt alle acht Sekunden (REISE_AKKU.satz) nach den vier Plätzen und plant den ersten danach ein. */
  const reise = (ziel, V, mitWeit, keim) => {
    const t = new Trip({ rng: mulberry32(keim) });
    t.setTarget(findPlace(ziel));
    const weg = V * REISE_AKKU.satz;
    const R = { fragen: 0, anders: [] };
    const weiter = (m) => {
      const bis = t.s + m;
      while (t.s < bis) t.update(Math.min(t.s + 5, bis), autoTarget(t), V);
    };
    weiter(50);
    while (t.target >= 0) {
      const [r] = t.restsAhead(4, undefined, POST.near, true, V * (REISE_AKKU.satz + RUEBER), mitWeit ? weg : 0);
      const km0 = t.km;
      weiter(weg);
      if (t.target < 0 || !r) continue;
      const [q] = t.restsAhead(4, undefined, POST.near, true, V * RUEBER);
      if (r.post >= 0) t.setPost(r.post, !!r.abstecher);
      else t.setStop(r.park);
      // (hinter dem Ziel kennt nextRest den Halt erst nach der Ankunft; führt der Weg erst durch einen anderen Ladepark,
      // hält der Wagen dort)
      const g = t.nextRest();
      t.setStop(-1);
      t.setPost(-1);
      // (eine Überfahrt, die in der Zwischenzeit begann, zählt der Kilometerzähler nicht)
      const soll = r.km - (t.km - km0) - (g && g.hop < r.hop ? r.hop - g.hop : 0);
      if (!g || !g.planned || soll <= 0) continue;
      R.fragen++;
      if (Math.abs(g.km - soll) > 0.5) R.anders.push(`${ziel}: ${r.name} in ${r.km.toFixed(1)} km, nach dem Satz ${g.km.toFixed(1)} statt ${soll.toFixed(1)}`);
      // (und den nächsten Platz, der dann noch da ist, hat sie genannt)
      if (q && !q.hop && q.km < soll - 0.5) R.anders.push(`${ziel}: ${r.name} noch ${soll.toFixed(1)} km, näher liegt ${q.name}, ${q.km.toFixed(1)} km`);
    }
    return R;
  };
  const ziele = ['Palermo', 'Barcelona', 'Hamburg', 'Warschau', 'Lissabon', 'Stockholm', 'Trondheim', 'Dublin'];
  const [mit, ohne] = [true, false].map((w) => ziele.map((z, i) => reise(z, 24 + 4.5 * i, w, i + 2)));
  const anders = (l) => l.flatMap((R) => R.anders);
  const fragen = mit.reduce((a, R) => a + R.fragen, 0);
  ok(fragen > 1500 && !anders(mit).length, `OMIs Angebot nach ihrem Satz: bei ${anders(mit).length} von ${fragen} nicht mehr so einzuplanen (${anders(mit).slice(0, 3).join('; ')})`);
  ok(anders(ohne).length >= 15, `OMIs Angebot nach ihrem Satz: Gegenprobe ohne weit findet nur ${anders(ohne).length}`);
  console.log(`OMIs Angebot nach ihrem Satz: ${fragen} Mal genau so einzuplanen (ohne die Regel ${anders(ohne).length} Mal anders: ${anders(ohne).slice(0, 2).join('; ')})`);
}
// --- Rasthof an der Landstraße ------------------------------------------------------------------------------------------
// Code-Audit 11 R78-A34 (24.12.2026): Am Ladepark eines Rasthofs an der Landstraße (Norwegen, Schweden) rollt der Wagen
// ohne Plan vorbei. War ein Ladestopp dahinter eingeplant, nannte restsAhead trotzdem den Rasthof, ungeplant: OMI fragte
// „Nächster Ladestopp: Ladepark Råholt … Einplanen?“, und L strich dann den geplanten Stopp. Und stand der Rasthof 20 m
// voraus, plante L ihn noch ein, wo keine Säule eines Orts mehr angeboten wird (near).
{
  const t = new Trip({ rng: mulberry32(3), start: places[findPlace('Oslo')].node, place: findPlace('Oslo') });
  t.setTarget(findPlace('Trondheim'));
  const [falsch, zuNah] = [[], []];
  let [geplant, nah] = [0, 0];
  for (let i = 0; i < 20000 && t.target >= 0; i++) {
    t.update(t.s + 5, autoTarget(t), 25);
    const c = t.plan().legs.map((l) => l.sec).find((q) => q.kind === 'park' && q.inline && !q.spotDone && q.spotS > t.s);
    const m = c ? c.spotS - t.s : Infinity;
    if (i % 5 || m > 1200) continue;
    const plaetze = t.restsAhead(4, undefined, POST.near, true);
    if (m < POST.near) {
      nah++;
      if (plaetze.some((q) => q.park === c.park && q.m < POST.near)) zuNah.push(`${PARKS[c.park].name} in ${Math.round(m)} m`);
    }
    // eingeplant ist der nächste Platz dahinter: Dann gibt es nur ihn
    const r = plaetze.find((q) => q.park >= 0 && q.park !== c.park && !q.abstecher && q.km > m / 1000 + 1);
    if (!r) continue;
    t.setStop(r.park);
    geplant++;
    const da = t.restsAhead(4, undefined, POST.near, true);
    if (da.length !== 1 || !da[0].planned) falsch.push(`${r.name} geplant, genannt ${da.map((q) => q.name + (q.planned ? '' : ' (ungeplant)')).join(', ')}`);
    t.setStop(-1);
  }
  ok(geplant > 40 && !falsch.length, `Rasthof an der Landstraße vor dem geplanten Ladestopp: ${falsch.length} von ${geplant} Mal nicht nur der geplante (${falsch.slice(0, 2).join('; ')})`);
  ok(nah > 10 && !zuNah.length, `Rasthof an der Landstraße näher als ${POST.near} m: ${zuNah.length} von ${nah} Mal noch angeboten (${zuNah.slice(0, 2).join('; ')})`);
  console.log(`Rasthof an der Landstraße: mit geplantem Stopp dahinter ${geplant} Mal nur dieser, näher als ${POST.near} m ${nah} Mal nicht mehr angeboten`);
}
// --- Ein angenommener Ladestopp bleibt, solange der Akku reicht ------------------------------------------------------
// Code-Audit 11 R71-A5 (23.12.2026), aus demselben Stream: „Akku 48 Prozent. Ladepark Braunschweig in 89 Kilometern liegt
// noch in Reichweite. Ladestopp einplanen?“ – angenommen, und elf Sekunden später strich OMI ihn als „auf dem neuen Weg
// zu weit“, ohne dass es einen neuen Weg gab: Der Wagen hatte im Verkehr etwas mehr verbraucht, und die Nachprüfung nach
// einem neuen Ziel verlangte dieselbe Reserve wie das Angebot. Jetzt trägt die Reserve solche Schwankungen; wird der Weg
// länger, gilt sie wie vorher, und OMI sagt, was wirklich ist.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const A = REISE_AKKU;
  // eingeplant bei 48 %, der Halt gerade noch in Reichweite; dann akku Prozent, der Weg laenger Meter länger. weiter: Ein
  // dritter Platz, hinter dem nahen, liegt auch in Reichweite
  const lage = ({ akku, laenger = 0, nah = null, weiter = false }) => {
    const sim = makeStream({ seed: 4 });
    const g = sim.game;
    const park = { name: 'Ladepark Testhausen', park: 7, post: -1, km: 89, realM: 0, m: (48 * A.reserve) / g.akku.perM('open') - 1 };
    const naeher = { name: 'Ladepark Nebenan', park: 8, post: -1, km: 15, realM: 0, m: 900, planned: false };
    const andere = weiter ? [naeher, { ...naeher, name: 'Ladepark Dahinter', park: 9, km: 40, m: 1200 }] : [naeher];
    const trip = {
      scale: 1, km: 0, s: 1000, stop: -1, post: -1, version: 0, pastTarget: () => null, nah: () => nah,
      restsAhead: () => (trip.stop === 7 ? [{ ...park, planned: true }] : [...andere, { ...park, planned: false }]),
      nextRest: () => trip.restsAhead()[0],
      setStop: (i) => { trip.stop = i; },
      setPost: () => {},
    };
    g.world.trip = () => trip;
    g.world.stopping = () => false;
    g.tv = null;
    g.player.speed = 25;
    g.player.battery = 48;
    g.akku.angebot = { park: 7, post: -1, bis: 89, t: g.t };
    const saetze = [];
    g.say = (text) => saetze.push(text);
    g.akku.planStop();
    const geplant = trip.stop;
    g.player.battery = akku;
    park.m += laenger;
    g.t += 11;
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    return { geplant, bleibt: trip.stop === 7, satz: saetze.find((t) => /zu weit/.test(t)) ?? '', nennt: saetze.some((t) => /^Akku \d+ Prozent/.test(t)) };
  };
  const knapp = lage({ akku: 45.2 });
  ok(knapp.geplant === 7 && knapp.bleibt && !knapp.satz, `Bei 48 % angenommen, bei 45,2 % noch 4 % mehr im Akku als nötig: „${knapp.satz}“, eingeplant ${knapp.bleibt}`);
  const leer = lage({ akku: 40 });
  const zuWeit = (text) => fillTemplate(text, { park: 'Ladepark Testhausen' });
  ok(!leer.bleibt && leer.nennt && leer.satz === `${zuWeit(A.tooFarNow)} ${A.sucheNah}`, `Bei 40 % reicht der Akku nicht mehr: „${leer.satz}“, eingeplant ${leer.bleibt}, danach ein Platz genannt: ${leer.nennt}`);
  const umweg = lage({ akku: 45.2, laenger: 2000 });
  ok(!umweg.bleibt && umweg.nennt && umweg.satz === `${zuWeit(A.tooFar)} ${A.sucheNah}`, `Der Weg ist jetzt 2 km länger: „${umweg.satz}“, eingeplant ${umweg.bleibt}, danach ein Platz genannt: ${umweg.nennt}`);
  // (reicht der Akku noch für zwei andere Plätze, nennt OMI keinen – dann sagt sie auch nicht, dass sie einen sucht)
  const genug = lage({ akku: 45.2, laenger: 2000, weiter: true });
  ok(!genug.bleibt && !genug.nennt && genug.satz === zuWeit(A.tooFar), `Zu weit, aber zwei andere in Reichweite: „${genug.satz}“, danach ein Platz genannt: ${genug.nennt}`);
  const abfahrt = lage({ akku: 40, nah: { fork: {}, plan: 'exit' } });
  ok(abfahrt.bleibt && !abfahrt.satz, `An der Ausfahrt gleich voraus streicht OMI den Stopp: „${abfahrt.satz}“`);
  console.log(`Angenommener Ladestopp: bei 45,2 % bleibt er, bei 40 % „${leer.satz}“, nach einem Umweg „${umweg.satz}“`);
}
// --- „Ich suche die nächste Ladesäule“: Dann nennt OMI gleich danach auch eine ---------------------------------------
// Code-Audit 11 R78-A3 (24.12.2026): Wer an der Ausfahrt seines geplanten Ladestopps vorbeifuhr, hörte immer „Ladestopp
// verpasst. Ich suche die nächste Ladesäule.“ – auch bei 94 % Akku, und dann kam nichts: Die nächste Warnung kommt erst,
// wenn der Akku sie verlangt (unter 25 %, oder früh, wenn nur noch ein Platz in Reichweite liegt), bei 94 % in sechs
// Fahrten nach fünf bis elf Minuten. Jetzt verspricht sie die Suche nur, wenn die Antwort gleich folgt. Gebaut ist die
// Fahrt vorbei (das Ereignis aus trip.js) bei jedem Akkustand, mit einem, zwei oder keinem Platz am Weg; OMIs Sätze
// zählen so, wie sie sie sagt (wortlaut).
{
  const { makeStream } = await import('./stream-sim.mjs');
  const A = REISE_AKKU;
  const platz = (name, park, km, m) => ({ name, park, post: -1, km, m, realM: 0, planned: false });
  const nebenan = platz('Ladepark Nebenan', 8, 15, 900);
  const dahinter = platz('Ladepark Dahinter', 9, 40, 1200);
  const vorbei = (akku, plaetze) => {
    const sim = makeStream({ seed: 4 });
    const g = sim.game;
    const trip = {
      scale: 1, km: 0, s: 1000, stop: -1, post: -1, version: 0, pastTarget: () => null, nah: () => null,
      restsAhead: () => plaetze, nextRest: () => plaetze[0] ?? null, setStop: () => {}, setPost: () => {},
    };
    g.world.trip = () => trip;
    g.world.stopping = () => false;
    g.tv = null;
    g.halt = null;
    g.player.speed = 25;
    g.player.battery = akku;
    // (vor dem Vorbeifahren war der Stopp geplant, gewarnt hatte OMI längst)
    Object.assign(g.akku, { hadPlan: true, warned: 3 });
    const saetze = [];
    g.say = (text, mood, opts) => saetze.push(opts?.wortlaut ? opts.wortlaut() : text);
    g.onTrip({ type: 'fork', wrong: true, stop: true, planned: 'exit', taken: 'stay' });
    for (let i = 0; i < 3; i++) {
      g.t += 1.1;
      g.akku.meter.next = 0;
      g.akku.journeyBattery();
    }
    return { satz: saetze[0] ?? '', danach: saetze.slice(1) };
  };
  const mit = `${A.missed} ${A.suche}`;
  let gesucht = 0;
  let still = 0;
  for (const [was, plaetze] of [['ein Platz am Weg', [nebenan]], ['zwei Plätze am Weg', [nebenan, dahinter]], ['kein Platz am Weg', []]]) {
    for (let akku = 4; akku <= 100; akku += 3) {
      const { satz, danach } = vorbei(akku, plaetze);
      const sucht = satz === mit;
      ok((sucht || satz === A.missed) && danach.length === (sucht ? 1 : 0) && danach.every((t) => t.startsWith('Akku ')), `Am Ladestopp vorbei bei ${akku} %, ${was}: „${satz}“, danach ${danach.length ? `„${danach.join('“, „')}“` : 'nichts'}`);
      if (sucht) gesucht++;
      else still++;
    }
  }
  const bei = (akku, plaetze) => vorbei(akku, plaetze).satz;
  ok(bei(94, [nebenan]) === A.missed && bei(60, [nebenan, dahinter]) === A.missed && bei(60, [nebenan]) === mit && bei(20, [nebenan, dahinter]) === mit, `Am Ladestopp vorbei: bei 94 % „${bei(94, [nebenan])}“, bei 60 % mit zwei Plätzen „${bei(60, [nebenan, dahinter])}“, mit einem „${bei(60, [nebenan])}“, bei 20 % „${bei(20, [nebenan, dahinter])}“`);
  console.log(`Am geplanten Ladestopp vorbei: ${gesucht} Mal sucht OMI und nennt danach einen Platz (oder dass keiner kommt), ${still} Mal sagt sie nur „${A.missed}“`);
}
// --- Touch-Knopf „Ladestopp einplanen“ im Park -----------------------------------------------------------------------
// Im Ladepark an der Autobahn hält der Wagen ohnehin an der Säule: kein Knopf. Im Ladepark eines Rasthofs an der
// Landstraße (trip.js addLand, inline) hält er nur mit geplantem Stopp – ohne Plan fährt er vorbei, der Knopf bleibt
// (Audit 11, R16-A2: er verschwand dort für die Länge des Parks). Geprüft an jeder Art Abschnitt, in der die Fahrt sein
// kann, mit und ohne inline: Der Knopf fehlt genau dort, wo der Wagen ohne Plan hält.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const sim = makeStream({ seed: 3 });
  const g = sim.game;
  const real = sim.trip;
  const falsch = [];
  for (const kind of ['ab', 'ramp', 'conn', 'auf', 'zub', 'land', 'stadt', 'park', 'term']) {
    for (const inline of [false, true]) {
      const sec = { kind, inline, park: kind === 'park' ? 3 : -1, place: -1 };
      g.world.trip = () => ({ section: sec, stop: -1, post: -1 });
      g.player.battery = 40;
      // hält der Wagen hier ohne Plan? (plan.js Arrival.stop: in jedem Park, außer dem eines Rasthofs ohne Plan)
      const haelt = kind === 'park' && !inline;
      if (g.akku.stopOffer() === haelt) falsch.push(`${kind}${inline ? ' (inline)' : ''}: Knopf ${haelt ? 'da' : 'fehlt'}`);
    }
  }
  // … und in keinem Abschnitt, solange die Welt den Wagen an die Säule oder in die Bucht bremst, an der er gleich lädt
  // (world.stopping ohne Halt am Brunnen): Der geplante Stopp ist dort schon erledigt, ein Tipp plante einen neuen, den das
  // Laden gleich wieder strich (Code-Audit 11 R17-D1). Am Brunnen (halt) bleibt er: Dort nimmt das Spiel L (R8-C2).
  const stopping = g.world.stopping;
  for (const kind of ['ab', 'ramp', 'conn', 'auf', 'zub', 'land', 'stadt', 'park', 'term']) {
    for (const inline of [false, true]) {
      const sec = { kind, inline, park: kind === 'park' ? 3 : -1, place: -1 };
      g.world.trip = () => ({ section: sec, stop: -1, post: -1 });
      g.world.stopping = () => true;
      g.player.battery = 40;
      if (g.akku.stopOffer()) falsch.push(`${kind}${inline ? ' (inline)' : ''}, Halt an Säule oder Bucht: Knopf da`);
    }
  }
  g.world.stopping = stopping;
  g.world.trip = () => real;
  ok(!falsch.length, `Touch-Knopf „Ladestopp einplanen“ mit 40 % ohne Plan: ${falsch.join(', ')}`);
}

// Anders am Brunnen: Taste L und Touch planen die Säule hinter dem Platz ein. Der Wagen hält trotzdem am Brunnen.
for (const [art, taste] of [['L', { ladestopp: true }], ['Touch', { aktion: 'ladestopp' }]]) {
  const { amBrunnen } = await import('./lib/brunnenhalt.mjs');
  const { game: g, trip, sec, schritt, p } = amBrunnen();
  p.battery = 40;
  ok(g.akku.stopOffer(), 'Am Brunnen fehlt mit 40 % der Knopf „Ladestopp einplanen“');
  schritt(0, 0, taste);
  ok(trip.post === sec.place && g.halt?.sec === sec && !g.akku.stopOffer(), `${art} am Brunnen plant die Säule im Ort nicht ein oder verliert den Halt`);
  for (let i = 0; i < 60 && !g.tv; i++) schritt(0, 1);
  ok(g.tv?.place === sec.place && trip.post === sec.place, `BrunnenTV oder Ladestopp nach ${art} am Brunnen verloren`);
}

// Ohne L: Die Warnung wartet während der Anfahrt und kommt nach dem Vorbeirollen mit Angebot und Chat.
{
  const { amBrunnen } = await import('./lib/brunnenhalt.mjs');
  const { game: g, schritt, log, p, arrival } = amBrunnen();
  p.battery = 22;
  const { pass } = arrival.fenster(arrival.pending);
  const warnungen = () => log.say.filter((x) => x.text.startsWith('Akku '));
  const angebote = () => log.toast.filter((x) => x.key === 'ladestopp');
  g.akku.meter.next = 0;
  g.akku.journeyBattery();
  ok(g.akku.stopOffer(), 'Am Brunnen fehlt bei 22 % der Knopf „Ladestopp einplanen“');
  for (let i = 0; i < 150 && p.s <= pass; i++) schritt(0.25, 0);
  ok(p.s > pass && !arrival.pending && !g.akku.warned && !warnungen().length && !angebote().length, 'Vor dem Vorbeifahren kam die Akkuwarnung oder das Angebot');
  for (let i = 0; i < 90; i++) schritt(0.25, 0);
  const satz = warnungen()[0];
  ok(!g.halt && !g.tv && g.akku.stopOffer() && warnungen().length === 1 && satz.text.startsWith('Akku 22 Prozent') && !satz.at.stopping, `Nach dem Vorbeifahren fehlt OMIs Warnung oder der Knopf: ${satz?.text}`);
  ok(satz && angebote().length === 1 && angebote()[0].t === satz.t && log.chat.some((x) => x.t === satz.t), 'Angebot und Chat kommen nicht mit OMIs Warnung nach dem Vorbeifahren');
}

// --- BrunnenTV hat Vorrang vor dem Angebot „Ladestopp einplanen“ ----------------------------------------------------
// Besitzer, 16.12.2026: „Das Angebot einen Ladestopp einzuplanen ist gerade mit BrunnenTV kollidiert. Es wurde beides
// gleichzeitig angesagt. BrunnenTV sollte Vorrang haben und das Angebot zum Ladestopp sollte sich hinten einreihen“.
// Hält der Wagen auf den Brunnen zu (halt) oder läuft die Folge (tv), sagt OMI nichts, der Rand zeigt kein Angebot und
// der Chat ruft nicht; danach kommt alles. Das Angebot am Rand erscheint erst mit OMIs Satz, geht mit ihm, wenn eine
// Folge ihn abbricht, und kommt mit ihm nach der Folge wieder (echte Warteschlange, speech.js).
{
  const { makeStream } = await import('./stream-sim.mjs');
  const { Speech } = await import('../src/speech.js');
  const park = { name: 'Ladepark Testhausen', km: 12, m: 2000, realM: 300, park: 1, post: -1, planned: false };
  const sim = makeStream({ seed: 3 });
  const g = sim.game;
  const trip = { scale: 1, km: 0, stop: -1, post: -1, version: 0, restsAhead: (n) => [park].slice(0, n), pastTarget: () => null };
  g.world.trip = () => trip;
  g.player.battery = 22;
  g.akku.warned = 0;
  const dropped = [];
  g.ui.dropKey = (k) => dropped.push(k);
  const offers = () => sim.log.toast.filter((x) => x.key === 'ladestopp').length;
  const seen = () => [sim.log.say.length, offers(), sim.log.chat.length];
  for (const [what, set, unset] of [
    ['Folge BrunnenTV', () => (g.tv = { n: 1 }), () => (g.tv = null)],
    ['Kaugummiautomat', () => (g.kaugummi.run = { n: 1 }), () => (g.kaugummi.run = null)],
  ]) {
    g.akku.warned = 0;
    set();
    // (nur, was die Warnung anstößt, steht danach in game.later)
    g.queue.length = 0;
    const before = seen();
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    // (was in der Lage verzögert kommt, läuft bis zum Ende, bevor „nichts“ gilt: OMI spricht nach Gong und Augenblick über
    // game.later, Audit 10, Befund P1)
    g.t += 1;
    for (const q of g.queue.splice(0)) q.fn();
    const during = seen();
    ok(during.every((v, i) => v === before[i]) && !g.heldSay.length && !g.queue.length, `${what}: OMIs Akku-Warnung samt Angebot kam mitten hinein (Sätze, Angebote, Chat ${before} → ${during})`);
    // der Touch-Knopf „Ladestopp einplanen“ (stopOffer) nur, wo das Spiel die Taste L annimmt: im Halt am Brunnen ja
    // (planStop), in der Folge und am Automaten nicht (Audit 11 R8-C2: der Knopf stand die ganze Folge da, ein Tipp tat nichts)
    ok(!g.akku.stopOffer(), `${what}: Knopf „Ladestopp einplanen“ ${g.akku.stopOffer() ? 'zu sehen' : 'fehlt'} (Akku 22 %, kein Stopp geplant)`);
    unset();
    ok(g.akku.stopOffer(), `${what}: danach fehlt der Knopf „Ladestopp einplanen“ (Akku 22 %)`);
    g.akku.meter.next = 0;
    const said0 = sim.log.say.length;
    const off0 = offers();
    g.akku.journeyBattery();
    // (OMI spricht nach Gong und Augenblick: game.later)
    g.t += 1;
    for (const q of g.queue.splice(0)) q.fn();
    ok(sim.log.say.length > said0 && /Akku 22 Prozent/.test(sim.log.say.at(-1)?.text || '') && offers() === off0 + 1, `${what}: danach kommt die Warnung nicht samt Angebot (${sim.log.say.at(-1)?.text})`);
  }
  // die Folge beginnt mitten in OMIs Satz: Das Angebot geht mit ihm und kommt mit ihm wieder
  const sp = new Speech();
  const log = [];
  sp.say('Akku 22 Prozent. Nächster Ladestopp: Ladepark Testhausen, in 12 Kilometern. Einplanen?', 'board', { priority: true, onStart: () => log.push('an'), onDrop: () => log.push('weg') });
  sp.episode(true);
  sp.say('Willkommen bei BrunnenTV', 'adam', { episode: true });
  const mitten = log.join(' ');
  sp.cancelCurrent();
  sp.episode(false);
  ok(mitten === 'an weg' && log.join(' ') === 'an weg an' && sp.current?.text.startsWith('Akku 22'), `Folge mitten in der Akku-Warnung: ${log.join(' ')}`);
  sp.stopAll();
  // die Warnung wartet noch (hinter einem langen Satz des Studios), da beginnt unterwegs eine Folge BrunnenTV und dauert
  // länger, als sie warten darf: Sie verfällt – nach der Folge warnt OMI neu, samt Angebot (Audit 10, Befund S2: warned
  // stand schon, bis zur nächsten Stufe kam nichts mehr). Echte Warteschlange, die Uhr der Sprachausgabe vorgestellt.
  {
    const sp2 = new Speech();
    const sp0 = g.speech;
    g.speech = sp2;
    const now0 = performance.now.bind(performance);
    let vor = 0;
    performance.now = () => now0() + vor;
    g.akku.warned = 0;
    g.akku.meter.next = 0;
    g.queue.length = 0;
    sp2.say('Das Sprachstudio erzählt gerade einen längeren Satz über den Rekord von gestern Abend.', 'sprachstudio', {});
    const off0 = offers();
    g.akku.journeyBattery();
    g.t += 1;
    for (const q of g.queue.splice(0)) q.fn();
    const akkuSatz = sp2.queue.find((q) => /^Akku 22 Prozent/.test(q.text))?.text;
    ok(akkuSatz && offers() === off0, `Warnung wartet nicht hinter dem Studio: ${sp2.current?.text} | ${sp2.queue.map((q) => q.text)}`);
    g.tv = { n: 3 };
    sp2.episode(true);
    sp2.say('Willkommen bei BrunnenTV', 'adam', { episode: true });
    vor += 35000;
    sp2.cancelCurrent();
    g.tv = null;
    sp2.episode(false);
    ok(!sp2.pending(akkuSatz), 'Die Warnung wartete 35 s und verfiel nicht – der Fall prüft nichts');
    g.akku.meter.next = 0;
    g.akku.journeyBattery();
    g.t += 1;
    for (const q of g.queue.splice(0)) q.fn();
    ok(/^Akku 22 Prozent/.test(sp2.current?.text || '') && offers() === off0 + 1, `nach der Folge keine Akku-Warnung samt Angebot mehr (spricht: ${sp2.current?.text}, Angebote ${offers() - off0})`);
    performance.now = now0;
    sp2.stopAll();
    g.speech = sp0;
  }
  // … und so hängt das Spiel Angebot und Chat an den Satz (game.say reicht onStart, onDrop durch, auch nach einer Szene)
  g.akku.warned = 0;
  g.akku.meter.next = 0;
  let opts = null;
  const realSay = g.speech.say;
  g.speech.say = (text, voice, o) => ((opts = o), 2);
  // (der Untertitel, den ui.nomi im Spiel zurückgibt: onDrop nimmt ihn weg)
  g.ui.nomi = () => ({ t: 3 });
  g.akku.journeyBattery();
  g.t += 1;
  for (const q of g.queue.splice(0)) q.fn();
  const off1 = offers();
  const chat1 = sim.log.chat.length;
  ok(opts && offers() === off1 && sim.log.chat.length === chat1, 'Angebot oder Chat kamen schon, bevor OMI spricht');
  opts?.onStart(2);
  ok(offers() === off1 + 1 && sim.log.chat.length === chat1 + 1, 'Angebot und Chat kommen nicht mit OMIs Satz');
  dropped.length = 0;
  opts?.onDrop();
  ok(dropped.includes('ladestopp'), 'Angebot bleibt am Rand, obwohl OMIs Satz abgebrochen wurde');
  opts?.onStart(2);
  ok(offers() === off1 + 2 && sim.log.chat.length === chat1 + 1, 'Satz noch einmal nach der Folge: Angebot fehlt oder der Chat ruft doppelt');
  g.speech.say = realSay;
  let held = 0;
  g.tv = { n: 2 };
  g.say('Testsatz in der Folge', 'talk', { onStart: () => held++ });
  g.tv = null;
  g.sayHeld();
  g.t += 5;
  for (const q of g.queue.splice(0)) q.fn();
  g.t += 1;
  for (const q of g.queue.splice(0)) q.fn();
  ok(held === 1, `Satz aus der Folge: onStart nach der Folge ${held}×`);
  // … und statisch: Folge, Ladestopp und Automat geben dem Spiel in main.js STOP_CTL bzw. KG_CTL, und darin drückt
  // niemand L – stopOffer darf dort also keinen Knopf zeigen (wer eine Szene mit eigener Steuerung dazubaut, sieht es hier)
  {
    const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
    const stopSrc = readFileSync(new URL('../src/scenes/stop.js', import.meta.url), 'utf8');
    ok(/export const STOP_CTL = \{[^}]*ladestopp: false/.test(stopSrc), 'STOP_CTL: ladestopp ist nicht false');
    ok(/const KG_CTL = \{ \.\.\.STOP_CTL, (?![^}]*ladestopp)[^}]*\}/.test(main), 'KG_CTL: nicht mehr STOP_CTL ohne L');
    ok(!/(STOP|KG)_CTL\.ladestopp\s*=/.test(main), 'main.js setzt L in STOP_CTL oder KG_CTL');
    const szenen = [...main.matchAll(/game\.update\(dt, (\w+), camera\)/g)].map((x) => x[1]);
    ok(szenen.join() === 'STOP_CTL,STOP_CTL,KG_CTL,ctl', `game.update in main.js mit ${szenen.join()} (neue Szene? stopOffer prüfen)`);
    // … und der Knopf folgt stopOffer in jedem Zweig, in dem eine Szene beginnen kann, ohne dass die Fahrt ihn noch
    // stellt (die Folge am Ziel beginnt mit dem Halt der Welt, nach dem Bild der Fahrt): Folge, Automat, Fahrt; den
    // Ladestopp nimmt stopBegin selbst vom Schirm
    const zweig = (a, b) => main.slice(main.indexOf(a), main.indexOf(b, main.indexOf(a)));
    const knopf = "zeigeAktion(aktionBtn, '')";
    ok(zweig('if (tvRun.on) {\n        // BrunnenTV:', 'tvTick();').includes(knopf), 'Folge BrunnenTV: main.js stellt den Knopf „Ladestopp einplanen“ nicht');
    ok(zweig('if (game.automat || kgRun.on || mkRun.on) {', 'if (game.automat) break;').includes(knopf), 'Kaugummiautomat und Weihnachtsmarkt: main.js stellt den Knopf „Ladestopp einplanen“ nicht');
    ok(stopSrc.includes("zeigeAktion(m.aktionBtn, '')"), 'Ladestopp: stopBegin nimmt den Knopf nicht vom Schirm');
  }
  console.log('BrunnenTV vor dem Ladestopp-Angebot: keine Warnung im Halt am Brunnen und in der Folge, danach ganz; das Angebot kommt und geht mit OMIs Satz');
}
// --- Schnittstelle des Akkus ------------------------------------------------------------------------------------------
// Die Klasse Akku (src/game/akku.js) liest vom Spiel nur, was AKKU_HOST nennt – und die Liste nennt nichts, was sie nicht braucht.
{
  const used = checkHost('game/akku.js', AKKU_HOST, ok);
  console.log(`Akku-Schnittstelle: ${used.size} Namen des Spiels (${[...used].sort().join(', ')})`);
}
// Verbrauch je Meter für OMIs Reichweite (akku.js journeyBattery, perM): nur gezählt, solange der Wagen fährt. Im Stand
// (BrunnenTV, Bieterfenster) sinkt der Akku auch, aber ohne Meter – das machte die Prognose ein Viertel zu hoch.
{
  const { Akku } = await import('../src/game/akku.js');
  const player = { s: 0, battery: 90, capacity: 75 };
  const trip = { scale: 3, km: 0, restsAhead: () => [], pastTarget: () => null };
  const g = { t: 0, player, world: { trip: () => trip }, say() {}, chat() {}, ui: { toast() {} }, touchUI: false, navi: { target: null }, auction: { said: null } };
  const ak = new Akku(g);
  const DRIVE = 0.01 / 30; // Prozent je Meter beim Fahren (30 m/s, 0,01 %/s)
  for (let i = 0; i < 3 * 600; i++) {
    // je zehn Minuten fahren, dann fünf Minuten stehen (Folge), im Stand 0,004 %/s für Kamera und Stream
    const moving = i % 900 < 600;
    g.t = i;
    if (moving) {
      player.s += 30;
      player.battery -= 0.01;
    } else player.battery -= 0.004;
    ak.journeyBattery();
  }
  const got = ak.perM('open');
  ok(Math.abs(got / DRIVE - 1) < 0.02, `Akku je Meter: ${(got / DRIVE).toFixed(2)} × der Fahrt (der Stand zählt mit)`);
}

if (fails) {
  console.log(`stopp-test: ${fails} Fehler`);
  process.exit(1);
}
console.log('stopp-test: alles grün');
