// Verkehr wie im echten Leben (Testlauf des Besitzers): Rücklichter, Bremslichter und die Ansagen dazu.
// - Rücklicht immer an, bei Regen und trübem Himmel kräftiger; das Bremslicht deutlich heller (LIGHTS).
// - Bremslicht (brakeLight, BRAKE): an bei spürbarem Verzögern, vor Kurven und im Stand; es flackert nicht im
//   Kolonnenverkehr (Haltezeit, Abstand zwischen An- und Aus-Schwelle) und geht aus, wenn der Wagen wieder Gas gibt.
// - Elefantenrennen (elephantPair, game.js ELEFANT): angesagt nur, wenn zwei Lkw wirklich nebeneinander vor dem Wagen
//   fahren – auf benachbarten Spuren unserer Richtung, nah beieinander, fast gleich schnell –, selten und mit Pause;
//   im Spiel nur auf der Autobahn ohne Ausfahrt in der Nähe (eine Stunde Fahrt mit wechselnden Lkw vor dem Wagen).
// - Die Durchsage „Die linke Fahrspur ist wieder gesperrt“ gibt es nicht mehr.
//   node tools/verkehr-test.mjs
import { readFileSync } from 'node:fs';
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { LIGHTS } from '../src/models/vehicles.js';
import { BRAKE, brakeLight, ELEPHANTS, elephantPair, laneOverlap } from '../src/world/traffic.js';
import { PerspectiveCamera } from 'three';
import { Game, ELEFANT } from '../src/game/game.js';
import { BOARD } from '../src/data.js';
import { Trip, J as TRIP } from '../src/game/trip.js';
import { Arrival, limitsFor, AUTO } from '../src/world/xxl/plan.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}

// --- Rücklichter ----------------------------------------------------------------------------------------------
ok(LIGHTS.tail[0] >= 0.25, `Rücklicht am Tag ${LIGHTS.tail[0]}: zu schwach, um es zu sehen`);
ok(LIGHTS.tail[1] > LIGHTS.tail[0], 'Rücklicht bei Regen nicht kräftiger als am Tag');
ok(LIGHTS.brake >= 1.6 * LIGHTS.tail[1], `Bremslicht ${LIGHTS.brake} kaum heller als das Rücklicht bei Regen ${LIGHTS.tail[1]}`);
ok(LIGHTS.brake <= 1, `Bremslicht ${LIGHTS.brake}: kippt im Tonemapping nach Orange (sähe aus wie ein Blinker)`);

// --- Bremslicht -----------------------------------------------------------------------------------------------
const dt = 1 / 60;
/** Bremslicht über eine Folge von Beschleunigungen (je Bild) bei Tempo v: Anzahl der Wechsel, Anteil an, Verlauf. */
function run(accs, v = 30, curve = () => false) {
  const c = { speed: v, brakeT: 0 };
  let on = false;
  let flips = 0;
  let lit = 0;
  const seq = [];
  accs.forEach((a, i) => {
    const b = brakeLight(c, a, dt, curve(i));
    if (b !== on) flips++;
    on = b;
    if (b) lit++;
    seq.push(b);
  });
  return { flips, lit: lit / accs.length, seq };
}
const frames = (sec, f) => Array.from({ length: Math.round(sec * 60) }, (_, i) => f(i * dt));
// Kolonne: der Abstandsregler zupft um −0,9 m/s² herum (±0,5, sechsmal je Sekunde): früher flackerte es mit jedem Zupfen
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jitter = frames(20, (t) => -0.9 + 0.5 * Math.sin(t * 6 * Math.PI * 2) + (rnd() - 0.5) * 0.2);
const J = run(jitter);
ok(J.flips <= 2, `Kolonne: Bremslicht wechselt ${J.flips}× in 20 s (flackert)`);
// gleichmäßiges Rollen und Gasgeben: aus
const cruise = run(frames(10, () => 0.3));
ok(cruise.lit === 0, 'Gas geben: Bremslicht an');
// leichtes Lupfen (Fahrtwind, −0,5 m/s²): kein Bremslicht
ok(run(frames(5, () => -0.5)).lit === 0, 'Lupfen mit −0,5 m/s²: Bremslicht an');
// Bremsen: sofort an, bleibt an, solange er bremst; geht nach dem Bremsen höchstens hold + 1 Bild später aus
const brake = run([...frames(1, () => 0.2), ...frames(2, () => -3), ...frames(3, () => 0.5)]);
const firstOn = brake.seq.indexOf(true);
const lastOn = brake.seq.lastIndexOf(true);
ok(firstOn === 60, `Bremsen ab Bild 60, Bremslicht ab Bild ${firstOn}`);
ok(brake.seq.slice(60, 180).every(Boolean), 'Bremslicht geht beim Bremsen aus');
ok(lastOn >= 180 && (lastOn - 179) * dt <= BRAKE.hold + dt + 1e-9, `Bremslicht leuchtet nach dem Bremsen noch ${((lastOn - 179) * dt).toFixed(2)} s (Haltezeit ${BRAKE.hold} s)`);
// im Stand an; vor einer Kurve (sanftes Abbremsen) an
ok(run(frames(2, () => 0), 1).lit === 1, 'im Stand: kein Bremslicht');
ok(run(frames(2, () => -0.4), 30, () => true).lit === 1, 'vor der Kurve: kein Bremslicht');
ok(BRAKE.off > BRAKE.on, 'Bremslicht: Aus-Schwelle muss über der An-Schwelle liegen');

// --- Elefantenrennen ------------------------------------------------------------------------------------------
const truck = (lane, ds, v = 23.4) => ({ truck: true, lane, s: 1000 + ds, speed: v });
const car = (lane, ds, v = 30) => ({ truck: false, lane, s: 1000 + ds, speed: v });
const pair = (list) => !!elephantPair(list, 1000);
ok(pair([truck(3, 200), truck(2, 205)]), 'zwei Lkw nebeneinander 200 m voraus: kein Elefantenrennen erkannt');
ok(pair([truck(1, 120), truck(2, 112)]), 'zwei Lkw nebeneinander auf Spur 1 und 2: kein Elefantenrennen erkannt');
ok(!pair([truck(3, 200)]), 'ein Lkw allein ist kein Elefantenrennen');
ok(!pair([truck(3, 200), car(2, 202)]), 'Lkw neben Pkw ist kein Elefantenrennen');
ok(!pair([truck(3, 200), truck(2, 200 + ELEPHANTS.side + 15)]), 'zwei Lkw hintereinander versetzt sind kein Elefantenrennen');
ok(!pair([truck(3, 200), truck(1, 200)]), 'Lkw mit einer Spur dazwischen sind kein Elefantenrennen');
ok(!pair([truck(3, -40), truck(2, -38)]), 'ein Elefantenrennen hinter dem Wagen wird nicht angesagt');
ok(!pair([truck(3, ELEPHANTS.far + 80), truck(2, ELEPHANTS.far + 82)]), 'ein Elefantenrennen weit voraus (außer Sicht) wird noch nicht angesagt');
ok(!pair([truck(4, 150), truck(3, 152)]), 'ein Lkw auf dem Verzögerungsstreifen fährt kein Elefantenrennen');
ok(!pair([truck(3, 150, 22), truck(2, 152, 27)]), 'ein Lkw, der zügig überholt, fährt kein Elefantenrennen');
ok(!pair([]), 'leere Straße: Elefantenrennen erkannt');
// selten: bestellt höchstens alle ELEFANT.every Meter, angesagt höchstens alle ELEFANT.cool Sekunden
ok(ELEFANT.every[0] >= 8000 && ELEFANT.first[0] >= 5000, `Elefantenrennen zu häufig bestellt: ${JSON.stringify(ELEFANT)}`);
ok(ELEFANT.cool >= 180, `Elefantenrennen: Pause zwischen zwei Ansagen nur ${ELEFANT.cool} s`);
ok(ELEFANT.room >= 1000, 'Elefantenrennen: bestellt, obwohl gleich eine Ausfahrt kommt');

// Im Spiel: eine Stunde Autobahn (wer dem Navi folgt, bleibt geradeaus), vor dem Wagen wechseln alle 15 s die Lkw –
// ein echtes Paar nebeneinander, ein Lkw allein, Lkw hintereinander, Lkw neben Pkw. Jede Ansage muss ein echtes Paar
// vor sich haben, auf der Autobahn ohne Ausfahrt in ELEFANT.room Metern, und zwei Ansagen liegen ELEFANT.cool
// Sekunden auseinander; bestellt wird höchstens alle ELEFANT.every[0] Meter Straße.
{
  let a = 0x2f6b;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const noop = () => {};
  const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
  const NONE = [];
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  const orders = [];
  const T = { cars: [], update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0, elefantenrennen: (s) => orders.push({ s, ab: trip.section.kind === 'ab' }) };
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose(T), scenery: loose({ request: () => 1, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose(), fx: loose(), pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.start({ upgrades: {}, best: {} });
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 30;
  const said = [];
  const say = game.say.bind(game);
  game.say = (text, ...rest) => {
    if (text === BOARD.elefant) {
      const nx = trip.nextExit();
      said.push({ t: game.t, pair: !!elephantPair(T.cars, p.s), ab: trip.section.kind === 'ab' && !game.offAutobahn, room: !nx || nx.dist > ELEFANT.room });
    }
    return say(text, ...rest);
  };
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true; // ein braver Fahrer: auch sein Pedal hält die Tempolimits (Player.lawful)
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  const SCENES = [
    [truck(3, 150), truck(2, 154)], // echtes Elefantenrennen
    [truck(3, 150)],
    [truck(3, 150), truck(2, 150 + ELEPHANTS.side + 20)],
    [truck(3, 150), car(2, 152)],
    [],
  ];
  const DTG = 1 / 30;
  let pairT = 0;
  for (let i = 0; i < 3600 / DTG; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    p.battery = 100;
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = TRIP.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < TRIP.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = TRIP.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 130 / 3.6);
    ctl.throttle = p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    // alle 15 s eine andere Lage vor dem Wagen (fährt mit ihm mit)
    const scene = SCENES[Math.floor(game.t / 15) % SCENES.length];
    T.cars = scene.map((c) => ({ ...c, s: p.s + (c.s - 1000), speed: c.truck ? 23.4 : 30 }));
    if (elephantPair(T.cars, p.s) && trip.section.kind === 'ab') pairT += DTG;
    game.offAutobahn = sec.kind !== 'ab';
    game.update(DTG, ctl, camera);
    for (const ev of trip.update(p.s, p.x)) game.onTrip(ev);
    arrival.update(trip, [], p.speed);
    if (game.over) break;
  }
  ok(!game.over, `Fahrt vorzeitig zu Ende (${game.over && game.over.reason})`);
  ok(said.length >= 3, `in einer Stunde nur ${said.length} Ansagen, obwohl ${pairT.toFixed(0)} s lang ein Elefantenrennen vor dem Wagen fuhr`);
  ok(said.every((e) => e.pair && e.ab && e.room), `Elefantenrennen angesagt ohne echtes Paar, abseits der Autobahn oder vor einer Ausfahrt: ${JSON.stringify(said.filter((e) => !(e.pair && e.ab && e.room)))}`);
  const gaps = said.slice(1).map((e, i) => e.t - said[i].t);
  ok(gaps.every((g) => g >= ELEFANT.cool - 1e-6), `Elefantenrennen zu dicht hintereinander angesagt: ${gaps.map((g) => g.toFixed(0)).join(', ')} s`);
  const og = orders.slice(1).map((o, i) => o.s - orders[i].s);
  ok(orders.every((o) => o.ab) && og.every((g) => g >= ELEFANT.every[0]), `Elefantenrennen bestellt abseits der Autobahn oder zu oft: ${JSON.stringify(orders)}`);
  console.log(`Elefantenrennen im Spiel: 1 h, ${pairT.toFixed(0)} s mit einem Paar vor dem Wagen, ${said.length} Ansagen (Abstand ≥ ${gaps.length ? Math.min(...gaps).toFixed(0) : '–'} s), ${orders.length} bestellt`);
}

// --- Durchsagen -----------------------------------------------------------------------------------------------
const lines = JSON.stringify(BOARD);
ok(!('leftLaneEnd' in BOARD) && !/gesperrt/i.test(lines), 'OMI sagt noch an, dass die linke Spur gesperrt wird');

// --- Elefantenrennen und Polizei im echten Verkehr (ohne Grafik, Leinwand als Attrappe) ---------------------------
const real = {};
{
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const { Traffic } = await import('../src/world/traffic.js');
  const tr = new Traffic({ add() {} });
  tr.reset();
  const P = { s: 1000, x: 0, speed: 30, v: 30, len: 4.7, w: 1.9 };
  const env = { difficulty: 0, leftOpen: false, rain: 0 };
  tr.passive = true; // freier Einsatzort, hier geht es um die Dauer des Rennens
  tr.update(1 / 30, 10, P, env);
  tr.passive = false;
  const [a, b] = tr.elefantenrennen(P.s);
  // Beide Lkw kommen zusammen aus der Ferne. Der linke wird nicht später neben den rechten gesetzt.
  const gemeinsam = () => a.v.group.scale.x === b.v.group.scale.x && a.v.group.position.z < -ELEPHANTS.far && b.v.group.position.z < -ELEPHANTS.far;
  ok(gemeinsam() && a.v.group.scale.x === 0, 'Ein Lkw ist schon im ersten Bild des Rennens zu sehen');
  ok(a.elefantUntil === 36 && b.elefantUntil === 36 && b.lane === 2, 'Der Überholer fehlt oder die Dauer des Rennens ist verändert');
  // nach 26 s Spielzeit fahren beide wieder normal, auch der Lkw rechts (die Uhr ist die des Spiels, keine Wanduhr)
  let t = 10;
  const at = (sec) => {
    for (; t < sec; t += 1 / 30) {
      P.s += 30 / 30;
      tr.update(1 / 30, t, P, env);
    }
    return a.behavior + '/' + b.behavior;
  };
  at(10.35);
  ok(gemeinsam() && a.v.group.scale.x > 0 && a.v.group.scale.x < 1, 'Die Lkw erscheinen nicht zusammen');
  at(11);
  ok(gemeinsam() && a.v.group.scale.x === 1, 'Das Rennen ist nach einer Sekunde nicht vollständig da');
  real.mid = at(30);
  real.end = at(37);
  ok(real.mid === 'elefant/elefant' && real.end === 'normal/normal', `Elefantenrennen nach 20 s ${real.mid}, nach 27 s ${real.end}`);
  // Polizei von hinten: nie vor dem Beginn der Autobahn
  tr.begin = P.s - 80;
  ok(tr.police(P.s, 'X') === null, 'Polizei kommt, obwohl hinter dem Wagen nur 80 m Autobahn sind');
  for (const [back, want] of [[150, -110], [400, -170]]) {
    tr.reset(); // freie Strecke, auch kein Streifenwagen vom vorherigen Versuch
    tr.begin = P.s - back;
    const cop = tr.police(P.s, 'X');
    ok(cop && cop.s - P.s === want, `Polizei mit ${back} m Autobahn dahinter bei ${cop && (cop.s - P.s).toFixed(0)} m statt ${want} m`);
  }
}

// Der Drängler braucht den ganzen Anlauf bis zu Mini Adam. Der Kombi 49 m vor dem Start
// verursachte früher nach knapp 1,4 s einen Sprung von 211 auf 120 km/h im Spiegel.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  for (const lage of ['vorn', 'blinkt', 'daneben', 'dahinter']) {
    const P = { s: 8500, x: LANE(1), speed: 215 * KMH, v: 215 * KMH, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P, keim: 3, env: { difficulty: 1, leftOpen: false, rain: 0 } });
    const c = B.auto(lage === 'dahinter' ? 8290 : 8389, lage === 'daneben' || lage === 'blinkt' ? 2 : 1, 120, { kind: 'kombi' });
    if (lage === 'blinkt') B.wechsle(c, 1);
    const frei = lage === 'daneben' || lage === 'dahinter';
    ok(!!B.tr.draengler(P) === frei && B.tr.cars.includes(c) && c.v.inUse, 'Anlauf des Dränglers mit Kombi ' + lage);
    if (!frei) {
      P.s += 300;
      ok(!!B.tr.draengler(P), 'Kein Drängler beim nächsten Versuch auf freier Spur');
    }
  }
}

// --- Platz für die Polizei (#541) -----------------------------------------------------------------------------------
// In der Rückschau sprang ein Wagen unmittelbar bei ihrem Erscheinen mehrere Meter zurück.
// Beide Einsatzspuren, auch wenn ein Nachbar bisher nur blinkt, und die Grenzen der Platzsuche.
{
  const { buehne, LANE, autobahnEnde } = await import('./lib/verkehrslabor.mjs');
  for (const leftOpen of [false, true]) {
    const lane = leftOpen ? 1 : 0;
    const P = { s: 3000, x: LANE(3), v: 30, speed: 30, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P, env: { difficulty: 0, leftOpen, rain: 0 } });
    const { tr } = B;
    const ruf = () => tr.police(P.s, 'X', P.speed);
    for (const wechsel of [false, true]) {
      tr.reset();
      B.spiele(dt);
      const c = B.auto(P.s - 170, wechsel ? lane + 1 : lane, 130, { bleibt: true });
      if (wechsel) B.wechsle(c, lane);
      const pol = ruf();
      ok(pol && pol.lane === lane && pol.s <= P.s - 60 && pol.s - c.s >= 40 + c.len, `Polizei auf Spur ${lane} ohne Abstand zum ${wechsel ? 'blinkenden' : 'anderen'} Wagen`);
      const s = c.s;
      const start = pol?.s;
      B.spiele(dt);
      ok(c.s >= s && pol?.s >= start, `Auf Spur ${lane} springt ein Wagen im ersten Bild zurück`);
    }
    // Zwischen den Abständen bei −160 und −70 m liegt eine schmale Lücke zwischen
    // zwei Zehnermarken. Auf beiden Seiten muss der volle Abstand bleiben.
    tr.reset();
    B.spiele(dt);
    const vorn = B.auto(P.s - 70, lane, 130);
    const hinten = B.auto(P.s - 160, lane, 130);
    const dazwischen = ruf();
    ok(dazwischen && dazwischen.s - hinten.s >= 40 + hinten.len && vorn.s - dazwischen.s >= 40 + vorn.len, `Lücke zwischen zwei Wagen auf Spur ${lane} verpasst`);
    tr.reset();
    B.spiele(dt);
    B.auto(P.s - 105, lane, 130);
    B.auto(P.s - 176, lane, 130);
    // Am ersten freien Platz beginnt schon die Sperre, der ursprüngliche Startpunkt wäre noch offen.
    tr.work = { s0: P.s + 720 };
    ok(!tr.workClosed(lane, P.s - 170, 600) && !ruf(), `Suche auf Spur ${lane} bis in die Baustelle`);
    tr.work = null;
    tr.end = autobahnEnde(P.s + 100);
    ok(!ruf(), `Polizei auf Spur ${lane} in der Sperrfläche`);
    tr.end = autobahnEnde(P.s + 1180);
    ok(!ruf(), `Suche auf Spur ${lane} bis in den Anlauf zur Ausfahrt`);
    tr.end = null;
    B.auto(P.s - 60, lane, 130);
    ok(!ruf() && tr.cars.length === 3, `Polizei drängt sich auf die volle Spur ${lane}`);
    // Die Auffahrt schneidet die ersten 25 m ab. Es bleibt nur der letzte Meter bei 60 m Anlauf.
    tr.reset();
    B.spiele(dt);
    tr.begin = P.s - 185;
    const mitte = B.auto(P.s - 105, lane, 130);
    const pol = ruf();
    ok(pol && pol.s - mitte.s >= 40 + mitte.len && pol.s <= P.s - 60, `Letzte Lücke auf Spur ${lane} nicht genutzt`);
  }
}

// Die erste Lücke ist frei, aber 49 m davor fährt ein Kombi mit 80 km/h. Nach
// 1,23 s sprang die Polizei von 188 auf 80 km/h in einem Bild.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { sirenAt } = await import('../src/game/game.js');
  for (const ehrenrunde of [false, true]) for (const rain of [0, 1]) for (const fps of [20, 60]) for (const lage of ['vorn', 'blinkt', 'daneben']) {
    const vSpieler = (ehrenrunde ? 60 : 170) * KMH;
    const P = { s: 8500, x: LANE(2), speed: vSpieler, v: vSpieler, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P, keim: 3, env: { difficulty: 1, leftOpen: true, rain } });
    const h = 1 / fps;
    B.tr.update(h, 0, P, B.env);
    const c = B.auto(8379, lage === 'vorn' ? 1 : 2, 80, { kind: 'kombi' });
    if (lage === 'blinkt') B.wechsle(c, 1);
    const pol = B.tr.police(P.s, 'Polizei', P.speed, { ehrenrunde });
    const ort = `${ehrenrunde ? 'Ehrenrunde' : 'Polizei'} mit Kombi ${lage}, Regen ${rain}, ${fps} Hz`;
    ok(pol?.s === 8330 && pol.v0 > P.speed, ort + ' verfehlt Start oder Wunschtempo');
    if (!pol) continue;
    if (lage === 'daneben') ok(pol.speed === pol.v0, ort + ' bremst ohne Hindernis');
    else ok(pol.speed > c.speed && pol.speed < pol.v0, ort + ' passt das Anfangstempo nicht an');
    let sprung = 0, ton = false;
    for (let i = 1; i <= (ehrenrunde ? 30 : 2) * fps; i++) {
      const s = pol.s, v = pol.speed;
      P.s += h * P.speed;
      B.tr.update(h, i * h, P, B.env);
      sprung = Math.max(sprung, Math.abs(pol.s - s - (v + pol.speed) * h / 2));
      if (sirenAt(pol.s - P.s) > 0) ton = true;
      if (pol.s > P.s) break;
    }
    if (ehrenrunde) ok(ton && pol.s > P.s, ort + ' kommt nicht hörbar vorbei');
    ok(sprung < 0.05 && B.tr.cars.includes(pol), ort + ' springt im Spiegel um ' + sprung.toFixed(3) + ' m');
  }
}

// Ein schnelles Auto nähert sich von hinten. Die erste freie Stelle lässt
// ihm keinen Bremsweg, vor dem Kombi reicht er. Ohne Ruf gibt es keinen Sprung.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { FAHRER } = await import('../src/world/fahrer.js');
  for (const ruf of ['ohne', 'normal', 'bezahlt']) {
    const P = { s: 8500, x: LANE(3), v: 60 * KMH, speed: 60 * KMH, len: 4.7, w: 1.9 };
    const B = buehne({ keim: 3, spieler: P, env: { difficulty: 1, rain: 0, leftOpen: false } });
    const dt = 1 / 30;
    B.tr.update(dt, 0, P, B.env);
    const kombi = B.auto(8376, 0, 65, { kind: 'kombi' });
    const h = B.auto(8284, 0, 210, { kind: 'sport' });
    if (ruf !== 'ohne') {
      const pol = B.tr.police(P.s, 'X', P.speed, { ehrenrunde: ruf === 'bezahlt' });
      ok(pol && pol.s > kombi.s && pol.s <= P.s - 60, ruf + ' setzt die Polizei in den Bremsweg');
    }
    let bremse = 0;
    for (let i = 1; i <= 150; i++) {
      const v = h.speed;
      P.s += P.speed * dt;
      B.tr.update(dt, i * dt, P, B.env);
      bremse = Math.max(bremse, (v - h.speed) / dt);
    }
    ok(bremse <= FAHRER.bNot + 0.01, ruf + ' verzögert den Hintermann um ' + bremse.toFixed(2) + ' m/s²');
  }
}

// Nach dem letzten Beitrag gibt er Gas. Ohne nachgeführtes Wunschtempo verschwand die
// Streife bei 130 km/h lautlos, trocken mit beiden Ausbauten und bei Regen sogar ohne.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { Player } = await import('../src/game/player.js');
  const { sirenAt } = await import('../src/game/game.js');
  const h = 1 / 30;
  for (const [rain, stufe] of [[0, 3], [1, 0], [1, 3]]) for (const ehrenrunde of [false, true]) {
    const P = new Player();
    P.reset({ vmax: stufe, boost: stufe, bremse: 2 });
    Object.assign(P, { s: 8500, x: LANE(3), speed: 130 * KMH, cruiseSet: 130 * KMH });
    const B = buehne({ keim: 3, spieler: P, env: { difficulty: 1, leftOpen: false, rain } });
    B.tr.update(h, 0, P, B.env);
    const pol = B.tr.police(P.s, 'X', P.speed, { ehrenrunde });
    let ton = false, vorbei = false;
    for (let i = 1; pol && i <= 45 * 30; i++) {
      P.update(h, { steer: 0, throttle: 1, brake: 0 }, { wet: rain });
      B.tr.update(h, i * h, P, B.env);
      if (!B.tr.cars.includes(pol)) break;
      if (sirenAt(pol.s - P.s) > 0) ton = true;
      if (pol.s > P.s + 5) { vorbei = true; break; }
    }
    const ort = 'Vollgas bei 130, Regen ' + rain + ', Ausbau ' + stufe;
    if (ehrenrunde) ok(pol && ton && vorbei, ort + ': Ehrenrunde bleibt zurück');
    else ok(pol && !ton && !vorbei, ort + ': Eine gewöhnliche Streife verfolgt ihn auch bei Vollgas');
  }
}

// #541: Der Sportwagen hinter der Lücke kann das Mehrtempo abbauen,
// aber nicht mehr anhalten, wenn Adam und die Streife gleichzeitig bremsen.
{
  // Befindet er sich schon vor der Lücke, braucht er Platz zum Ausweichen.
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { FAHRER } = await import('../src/world/fahrer.js');
  const { Player } = await import('../src/game/player.js');
  const { sirenAt } = await import('../src/game/game.js');
  for (const [v, u, d] of [[110, 204, 150], [90, 198, 122]]) for (const ruf of ['ohne', 'normal', 'bezahlt']) {
    const P = new Player();
    P.reset({ vmax: 3, bremse: 2 });
    Object.assign(P, { s: 8500, x: LANE(0), speed: v * KMH, cruiseSet: v * KMH });
    const h = 1 / 30;
    const B = buehne({ spieler: P, keim: 3, env: { difficulty: 1, leftOpen: false, rain: 0 } });
    B.tr.update(h, 0, P, B.env);
    const sport = B.auto(P.s - d, 0, u, { kind: 'sport' });
    if (d === 122) B.wechsle(sport, 1, { blinken: 0.9, dauer: 2.4, fest: true });
    const ehrenrunde = ruf === 'bezahlt';
    const versuch = () => B.tr.police(P.s, 'X', P.speed, { ehrenrunde });
    let pol = ruf === 'ohne' ? null : versuch();
    if (d === 122 && ruf !== 'ohne') ok(!pol, 'Die Polizei stört das Ausweichen des Sportwagens');
    let ton = false, vorbei = false, bremse = 0;
    for (let i = 0; i < 240; i++) {
      // Wie bei sobald() nach einer Sekunde erneut nach einer Lücke suchen.
      if (ehrenrunde && !pol && i && i % 30 === 0) pol = versuch();
      const vorher = sport.speed;
      P.update(h, { steer: 0, brake: P.speed > 0.1 ? 1 : 0 }, { wet: 0 });
      B.tr.update(h, (i + 1) * h, P, B.env);
      if (sport.lane === 1 && sport.s > P.s) vorbei = true;
      bremse = Math.max(bremse, (vorher - sport.speed) / h);
      if (pol && sirenAt(pol.s - P.s) > 0) ton = true;
    }
    if (d === 122) ok(vorbei, 'Der Sportwagen ist nicht ausgewichen');
    ok(bremse <= FAHRER.bNot + 0.01 && B.tr.cars.includes(sport), ruf + ' bremst den Sportwagen aus ' + d + ' m um ' + bremse.toFixed(2) + ' m/s²');
    if (ehrenrunde) ok(ton, 'Die Ehrenrunde kommt nach dem Warten auf den Sportwagen nicht in Hörweite');
  }
}

// #541, Lauf 71. Ein Unachtsamer zieht vor Adam. Ab dem ersten Blinken
// hält er die Bremstaste. Ohne Kraftaufbau der Taste schienen selbst 75 m
// trocken und 90 m nass genug. Auf 7 % Gefälle krachte es nach 3,95 und 4,40 s.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { Player } = await import('../src/game/player.js');
  const { curveTable } = await import('../src/curve.js');
  const { KINDS } = await import('../src/game/course.js');
  const dt = 1 / 60;
  // Auf der freien Strecke der Abstand bei der Entscheidung, sonst beim Start
  // des Anlaufs. Vor der Baustelle bremst er nach dem Wechsel weiter, hinter
  // dem Lkw noch während des Blinkens, vor der Kurve erst nach dem Entschluss.
  for (const [lage, rain, gap, soll] of [
    ['frei', 1, 54, false], ['frei', 1, 75, false],
    ['frei', 0, 75, false], ['frei', 0, 76, true],
    ['frei', 1, 90, false], ['frei', 1, 93, true],
    ['Regentempo', 1, 93, false], ['Regentempo', 1, 120, true],
    ['Baustelle', 1, 165, false], ['Baustelle', 1, 235, true],
    ['Lkw', 1, 146, false], ['Lkw', 1, 170, true],
    ['Stau', 0, 178, false], ['Stau', 0, 255, true],
    ['Kurve', 1, 95, false], ['Kurve', 1, 165, true],
  ]) {
    const stau = lage === 'Stau';
    const lkw = lage === 'Lkw' || stau;
    const kurve = lage === 'Kurve';
    const anlauf = stau ? 60 : lkw ? 36 : kurve || lage === 'Baustelle' ? 60 : 0;
    const kmh = stau ? 140 : kurve ? 160 : anlauf ? 120 : 132;
    const spur = lkw ? 2 : 3;
    const P = new Player();
    P.reset({ vmax: 3, bremse: 0 });
    Object.assign(P, { s: 8500, x: LANE(spur), speed: 261 * KMH, cruiseSet: 261 * KMH });
    const B = buehne({ keim: 3, spieler: P, env: { difficulty: 1, leftOpen: false, rain } });
    B.tr.update(dt, 0, P, B.env);
    const wunsch = lage === 'Regentempo' ? kmh : kmh / B.tr.beiNaesse(1, false);
    const c = B.auto(P.s + gap, lkw ? 3 : 2, kmh, { kind: anlauf ? 'kompakt' : 'sport', wunsch, fahrer: { careless: true, hoef: 0, geduld: 1.5 } });
    c.s += (P.len + c.len) / 2;
    c.decideIn = (anlauf + 0.5) * dt;
    if (lkw) {
      const o = B.auto(c.s + (stau ? 41 : 55), 3, 90, { kind: 'lkw', bleibt: true, wunsch: 90 / B.tr.beiNaesse(1, true) });
      o.s += (c.len + o.len) / 2;
      if (stau) {
        // Vor dem Lkw fährt ein noch langsamerer Wagen. Beim Blinken
        // bremst der Lkw schon, bis zum Ausscheren wird die Lücke enger.
        const z = B.auto(o.s + 15, 3, 35, { bleibt: true });
        z.s += (o.len + z.len) / 2;
      }
    }
    if (lage === 'Baustelle') B.tr.work = { s0: c.s + 273 };
    const bogen = c.s + 324;
    const schritt = (i) => {
      if (kurve) for (let j = 0; j < curveTable.n; j++) {
        const d = curveTable.d0 + j * curveTable.ds;
        const k = KINDS.ab.kmax * Math.max(0, Math.min(1, 1 - (bogen - P.s - d) / KINDS.ab.t));
        curveTable.set(j, 0, -d, 0, 0, k, 0, 0);
      }
      return B.tr.update(dt, i * dt, P, B.env).some((e) => e.type === 'crash');
    };
    const env = { wet: rain, grade: stau || kurve || lage === 'Baustelle' ? 0 : -0.07 };
    for (let i = 1; i <= anlauf + 1; i++) {
      if (anlauf) P.update(dt, { steer: 0 }, env);
      schritt(i);
    }
    const zieht = c.change?.to === spur;
    const was = 'Unachtsamer vor Mini Adam, ' + lage + ', ' + gap + ' m, Regen ' + rain;
    ok(zieht === soll, was + ' nimmt die Lücke: ' + zieht);
    if (zieht) {
      // Beim Überholen darf der Unachtsame bis zu einer halben Sekunde
      // blinken. Gerade dann bremst er noch länger hinter dem Lkw.
      if (lage === 'Lkw') c.change.delay = 0.5;
      let unfall = false;
      for (let i = 2; i < 10 * 60 && P.speed > c.speed - 1; i++) {
        P.update(dt, { steer: 0, brake: 1, brakeKey: true }, env);
        if (schritt(i + anlauf)) { unfall = true; break; }
      }
      ok(!unfall && P.speed <= c.speed && c.s - P.s > (P.len + c.len) / 2, was + ' lässt trotz Vollbremsung zu wenig Platz');
    }
    if (kurve) curveTable.flat();
  }
}

// Auch wenn es erst nach dem Entschluss zu regnen anfängt oder stärker
// regnet. Mit derselben Lücke wie im Trockenen kam es im ersten Schauer
// nach 3,55 s zum Unfall. Der Fahrer sieht die Front, fährt aber bis dahin
// sein normales Tempo. Eine alte Vorhersage darf nicht weiter zählen.
{
  const { makeStream } = await import('./stream-sim.mjs');
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { FAHRER } = await import('../src/world/fahrer.js');
  const zufall = Math.random;
  const cam = new PerspectiveCamera();
  for (const [front, level, target, gap, soll] of [
    [0, 0, 0, 76, true], [0.01, 0, 0, 76, false], [0.01, 0, 0, 132, true],
    [0, 0.3, 0.95, 81, false], [0, 0.3, 0.95, 132, true], [0, 0.3, 0, 81, true],
  ]) {
    const { game: g, p } = makeStream({ seed: 3, upgrades: { vmax: 3, bremse: 0 } });
    const B = buehne({ keim: 3, spieler: p });
    g.traffic = B.tr;
    Object.assign(g.weather, { active: target > 0, level, front, next: 0.95, target, dur: 50, announced: true });
    Object.assign(p, { s: 8500, x: LANE(3), speed: 261 * KMH, cruiseSet: 261 * KMH });
    const ctl = { steer: 0, grade: -0.07 };
    const wunsch = 132 / (1 - FAHRER.nass.tempo * level);
    // Im ersten Schritt fährt Adam noch mit Tempomat bis zur Entscheidung.
    const c = B.auto(p.s + gap + p.speed * dt, 2, 132, { kind: 'sport', wunsch, fahrer: { careless: true, hoef: 0, geduld: 1.5 } });
    const len = (c.len + p.len) / 2;
    c.s += len;
    c.decideIn = dt / 2;
    g.update(dt, ctl, cam);
    const zieht = c.change?.to === 3;
    const was = (front ? 'Schauer zieht auf' : 'Regen ' + level + ' → ' + target) + ', ' + gap + ' m';
    ok(zieht === soll, was + ' nimmt die Lücke: ' + zieht);
    ok(Math.abs(c.speed / KMH - 132) < 0.01, was + ' ändert das Tempo schon vor dem Regen');
    if (!zieht) continue;
    for (let i = 0; i < 10 * 60 && p.speed > c.speed - 1 && !g.stats.crashes; i++) {
      g.update(dt, { ...ctl, brake: 1, brakeKey: true }, cam);
    }
    ok(!g.stats.crashes && p.speed <= c.speed && c.s - p.s > len, was + ' trotz Vollbremsung zu wenig Platz');
  }
  Math.random = zufall;
}

// Steht Mini Adam auf derselben Spur auf der Bremse, reicht der Abstand
// zum anderen Wagen allein nicht. Der Auffahrschutz darf nicht eingreifen.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { FAHRER } = await import('../src/world/fahrer.js');
  const { Player } = await import('../src/game/player.js');
  for (const rain of [0, 1]) for (const fps of [20, 60]) for (const v of [60, 200]) for (const u of [v - 5, v, v + 1, v + 5]) {
    const P = new Player();
    P.reset({ vmax: 3, bremse: 2 });
    Object.assign(P, { s: 8500, x: LANE(1), speed: v * KMH, cruiseSet: v * KMH });
    const h = 1 / fps;
    const B = buehne({ spieler: P, keim: 3, env: { difficulty: 1, leftOpen: true, rain } });
    B.tr.update(h, 0, P, B.env);
    const c = B.auto(8376, 1, u, { kind: 'kombi' });
    const pol = B.tr.police(P.s, 'DANKE, CHAT!', P.speed, { ehrenrunde: true });
    const ort = 'Ehrenrunde hinter Spieler ' + v + ', Kombi ' + u + ', Regen ' + rain + ', Hz ' + fps;
    ok(pol && pol.s <= P.s - 60 && pol.v0 > P.speed && (u < v ? pol.s - c.s >= 40 + c.len : pol.s === 8330), ort + ' verfehlt Start oder Wunschtempo');
    if (!pol) continue;
    let sprung = 0, bremse = 0, abstand = Infinity;
    for (let i = 1; i <= 8 * fps; i++) {
      const s = pol.s, w = pol.speed, u0 = c.speed;
      P.update(h, { steer: 0, brake: P.speed > 0.1 ? 1 : 0 }, { wet: rain });
      B.tr.update(h, i * h, P, B.env);
      sprung = Math.max(sprung, Math.abs(pol.s - s - (w + pol.speed) * h / 2));
      bremse = Math.max(bremse, (w - pol.speed) / h, (u0 - c.speed) / h);
      if (Math.abs(P.x - pol.x) < (P.w + pol.w) / 2) abstand = Math.min(abstand, Math.abs(P.s - pol.s) - (P.len + pol.len) / 2);
    }
    ok(sprung < 0.05 && bremse <= FAHRER.bNot + 0.01 && abstand > 0.5 && B.tr.cars.includes(pol), ort + ' springt, Verzögerung ' + bremse.toFixed(2) + ', Abstand ' + abstand.toFixed(2));
  }
}


// #541. Adam bremst voll. Der Wagen zwischen ihm und dem zweiten Kompakten
// wechselt die Spur. Auch der zweite muss rechtzeitig und ohne Versatz halten.
{
  const { buehne, LANE, KMH } = await import('./lib/verkehrslabor.mjs');
  const { FAHRER } = await import('../src/world/fahrer.js');
  const { Player } = await import('../src/game/player.js');
  for (const [v, va, vb] of [[60, 155, 165], [165, 180, 178], [190, 205, 202]]) for (const fps of [20, 30, 60]) {
    const P = new Player();
    P.reset({ vmax: 3, bremse: 2 });
    Object.assign(P, { s: 16500, x: LANE(0), speed: v * KMH, cruiseSet: v * KMH });
    const h = 1 / fps;
    const B = buehne({ spieler: P, keim: 17, env: { difficulty: 1, leftOpen: true, rain: 0 } });
    B.tr.update(h, 0, P, B.env);
    const a = B.auto(P.s - 90, 0, va);
    const c = B.auto(P.s - 135, 0, vb, { bleibt: true });
    B.wechsle(a, 1, { blinken: 1, dauer: 3.5, fest: true });
    let sprung = 0, bremse = 0, crash = false, vorbei = false, abstand = Infinity;
    for (let i = 1; i <= 20 * fps; i++) {
      const s = c.s, w = c.speed, u = a.speed, vz = c.vz;
      P.update(h, { steer: 0, brake: P.speed > 0.1 ? 1 : 0 }, { wet: 0 });
      const ev = B.tr.update(h, i * h, P, B.env);
      if (ev.some((e) => e.type === 'crash')) crash = true;
      if (a.lane === 1) vorbei = true;
      if (!vz && !c.vz) sprung = Math.max(sprung, Math.abs(c.s - s - (w + c.speed) * h / 2));
      bremse = Math.max(bremse, (w - c.speed) / h, (u - a.speed) / h);
      abstand = Math.min(abstand, P.s - c.s - (P.len + c.len) / 2);
    }
    const ort = 'Zweiter Hintermann bei ' + v + ' km/h und ' + fps + ' Hz';
    ok(vorbei && !crash && c.lane === 0 && B.tr.cars.includes(c) && abstand > 0 && c.speed < 0.1, ort + ' kommt nicht wie erwartet hinter Adam zum Stehen');
    ok(sprung < 0.05 && bremse <= FAHRER.bNot + 0.01, ort + ' springt ' + sprung.toFixed(3) + ' m, Verzögerung ' + bremse.toFixed(2));
  }
}


// --- Polizei und Megafon nur auf der Autobahn, auf der Mini Adam fährt (Audit 11, R9-V2, 19.12.2026) ---------------
// Fährt er woanders (passive: Landstraße, Ort, Ladepark, Ausfahrt), ist der Verkehr der Autobahn nicht seiner: Die
// Sammelaktion „Ehrenrunde der Polizei Gifhorn“ (endet überall) schickte die Polizei auf diesen Verkehr – 14 s
// Martinshorn aus einem Streifenwagen, den niemand sah –, das Megafon schickte dessen Wagen zur Seite und meldete sie.
// Auf der Rampe am Ende der Autobahn (rampe) ist er noch ihr Verkehr. Am Stand davor: 2 Fehler.
{
  const { Traffic } = await import('../src/world/traffic.js');
  const lage = (passive, rampe) => {
    const tr = new Traffic({ add() {} });
    tr.reset();
    const P = { s: 1000, x: -1.875, speed: 30, v: 30, len: 4.7, w: 1.9 };
    tr.update(1 / 30, 10, P, { difficulty: 0, leftOpen: false, rain: 0 });
    // ein Wagen 60 m vor ihm auf seiner Spur (Spur 1), daneben frei: Den schickt das Megafon zur Seite
    for (const c of tr.cars) tr.releaseVehicle(c.v);
    tr.cars = [];
    tr.spawn(P.s + 60, 1, { kind: 'kompakt', speed: 25 });
    tr.passive = passive;
    tr.rampe = rampe;
    const n = tr.megafon(P);
    const cop = tr.police(P.s, 'X', P.speed);
    return { n, cop: !!cop, wechsel: tr.cars.some((c) => c.change && c.behavior !== 'polizei') };
  };
  const auf = lage(false, false);
  const ende = lage(true, true);
  const weg = lage(true, false);
  ok(auf.cop && auf.n === 1 && auf.wechsel, `Prüfstand: Auf seiner Autobahn kommt die Polizei nicht (${auf.cop}) oder das Megafon räumt nicht (${auf.n})`);
  ok(ende.cop, 'Polizei kommt nicht, während Mini Adam auf der Rampe am Ende der Autobahn fährt (dort ist es noch sein Verkehr)');
  ok(!weg.cop, 'Polizei kommt auf eine Autobahn, auf der Mini Adam nicht fährt (Martinshorn ohne Streifenwagen)');
  ok(weg.n === 0 && !weg.wechsel, `Megafon schickt ${weg.n} Wagen einer Autobahn zur Seite, auf der Mini Adam nicht fährt`);
}

// --- Baustelle: kein Fahrzeug entsteht auf einer gesperrten Spur (Audit 8, Befund W2, 16.12.2026) --------------------
// Jeder Weg, auf dem der Verkehr Fahrzeuge einsetzt (Füllen, Nachschub voraus und von hinten, Elefantenrennen, Kolonne,
// Drängler, Schwertransport, Polizei), läuft über spawn: Dort eingehängt, zählt jeder Einsatz an einer Stelle, die die
// Baustelle sperrt (workClosed), mit dem Wagen vor, in und hinter ihr, auf jeder Spur, mit und ohne freigeschaltete
// linke Spur. Jede Methode von Traffic, die spawn aufruft, muss hier vorkommen (ein neuer Weg wird mitgeprüft), und
// jeder Weg setzt ohne Baustelle wirklich Fahrzeuge ein (sonst prüfte er nichts). Vorher setzte police() – gerufen von
// Sammelaktion, Rechtsfahrgebot und Standstreifen – den Streifenwagen mitten in der Baustelle auf die linke Spur.
const bauWege = {};
{
  const { Traffic, KMH } = await import('../src/world/traffic.js');
  const { ROAD } = await import('../src/textures.js');
  const { BAU_LEN } = await import('../src/world/baustelle-plan.js');
  const gesperrt = [];
  const gesetzt = {};
  let wer = '';
  const spawn = Traffic.prototype.spawn;
  Traffic.prototype.spawn = function (s, lane, o) {
    gesetzt[wer] = (gesetzt[wer] || 0) + 1;
    if (this.workClosed(lane, s)) gesperrt.push(`${wer}: ${o?.kind || 'Auto'} auf Spur ${lane} bei u = ${Math.round(s - this.work.s0)} m`);
    return spawn.call(this, s, lane, o);
  };
  let t = 50;
  const wege = {
    // (das Füllen beginnt den Verkehr einer Autobahn neu, ohne Baustelle: reset; dabei, damit der Weg nicht fehlt)
    populate: (tr, P) => tr.populate(P.s, P.speed),
    update: (tr, P, env) => {
      for (let i = 0; i < 30 * 30; i++) {
        P.s += P.speed / 30;
        tr.update(1 / 30, (t += 1 / 30), P, env);
      }
    },
    elefantenrennen: (tr, P) => tr.elefantenrennen(P.s),
    kolonne: (tr, P) => tr.kolonne(P.s),
    draengler: (tr, P) => tr.draengler(P),
    schwertransport: (tr, P) => tr.schwertransport(P.s),
    police: (tr, P) => tr.police(P.s, 'X', P.speed),
  };
  const W0 = 20000;
  // kmh: Tempo des Wagens. leer: Im ersten Bild kommt kein Nachschub (der Weg beginnt auf leerer Autobahn).
  const lauf = (name, u, lane, leftOpen, work, kmh = 80, leer = false) => {
    const tr = new Traffic({ add() {} });
    tr.reset();
    tr.work = work ? { s0: W0 } : null;
    tr.leftOpen = leftOpen;
    const P = { s: W0 + u, x: ROAD.laneCenter(lane), speed: kmh * KMH, v: kmh * KMH, len: 4.7, w: 1.9 };
    const env = { difficulty: 0.6, leftOpen, rain: 0 };
    tr.passive = leer;
    tr.update(1 / 30, (t += 1 / 30), P, env);
    tr.passive = false;
    wer = name;
    wege[name](tr, P, env);
    wer = '';
  };
  // Der Nachschub hat seit dem 17.12.2026 zwei Wege: Wer schneller fahren will als der Wagen, kommt von hinten, alle
  // anderen warten voraus. Bei 80 km/h warten voraus nur Lkw (rechts, wo die Baustelle nichts sperrt); erst bei
  // 160 km/h auch Pkw für die linken Spuren – dann wacht die Prüfung auch über diesen Weg (Zweiter Blick, 17.12.2026;
  // ohne den Blick auf die Sperrung dort fallen bei 160 km/h Fahrzeuge auf gesperrte Spuren, bei 80 km/h keines).
  const TEMPO = { update: [80, 160] };
  for (const [name] of Object.entries(wege)) {
    for (const u of [-1500, -700, -300, 0, 230, 500, BAU_LEN - 40]) {
      // (im Füllen und im Nachschub würfelt der Verkehr: mehr Lagen, dafür kürzer)
      for (const lane of name === 'update' ? [3] : [0, 1, 2, 3]) for (const leftOpen of [false, true]) for (const kmh of TEMPO[name] || [80]) lauf(name, u, lane, leftOpen, true, kmh);
    }
  }
  ok(!gesperrt.length, `${gesperrt.length} Fahrzeuge auf einer Spur eingesetzt, die die Baustelle sperrt: ${[...new Set(gesperrt)].slice(0, 6).join(' · ')}`);
  // Ohne Baustelle setzt jeder Weg Fahrzeuge ein. Für Polizei und Elefantenrennen muss Platz sein.
  // (Der Drängler kommt nur hinter dem Wagen auf der linken Spur und nur, wo
  // hinter ihm Platz ist: Seine Gegenprobe beginnt deshalb auf leerer Autobahn. Seit dem 17.12.2026 kommt der
  // Nachschub für Schnellere von hinten und setzte im ersten Bild in 60 von 400 Anläufen einen Wagen gerade dorthin,
  // wo der Drängler beginnen müsste; das Spiel versucht es dann 300 m später wieder, MUSTER.draengler.retry)
  const ohne = {};
  for (const name of Object.keys(wege)) {
    const vor = gesetzt[name] || 0;
    for (const kmh of TEMPO[name] || [80]) {
      const davor = gesetzt[name] || 0;
      lauf(name, 0, name === 'draengler' ? 0 : 3, false, false, kmh, ['draengler', 'police', 'elefantenrennen'].includes(name));
      ok((gesetzt[name] || 0) > davor, `Gegenprobe: ${name} setzt bei ${kmh} km/h auch ohne Baustelle kein Fahrzeug ein – die Prüfung oben sagt über diesen Weg nichts`);
    }
    ohne[name] = (gesetzt[name] || 0) - vor;
  }
  // jeder Weg zu spawn in traffic.js ist oben dabei. Ein Helfer, den nur andere Methoden rufen (der Nachschub aus
  // update), zählt bei seinen Rufern: Jeder Weg, auf dem man von außen zu ihm kommt, muss oben stehen.
  let methode = '';
  const rufen = new Set();
  const rufer = {};
  for (const z of readFileSync(new URL('../src/world/traffic.js', import.meta.url), 'utf8').split('\n')) {
    const m = /^ {2}([a-zA-Z_]\w*)\(.*\) \{$/.exec(z);
    if (m) methode = m[1];
    if (/this\.spawn\(/.test(z) && methode !== 'spawn') rufen.add(methode);
    for (const r of z.matchAll(/this\.([a-zA-Z_]\w*)\(/g)) if (r[1] !== methode) (rufer[r[1]] ||= new Set()).add(methode);
  }
  const geprueft = (m, weg = []) => m in wege || (!weg.includes(m) && !!rufer[m]?.size && [...rufer[m]].every((r) => geprueft(r, [...weg, m])));
  for (const m of rufen) ok(geprueft(m), `Traffic.${m} setzt Fahrzeuge ein (spawn), kommt aber in der Prüfung „gesperrte Spur“ nicht vor${rufer[m] ? ` (gerufen von ${[...rufer[m]].join(', ')})` : ''}`);
  ok(rufen.size >= 6, `nur ${rufen.size} Wege zu spawn in traffic.js gefunden: ${[...rufen].join(', ')}`);
  Traffic.prototype.spawn = spawn;
  Object.assign(bauWege, { wege: Object.keys(wege).length, ohne });
}

// --- Ein Nachbar blinkt herüber oder hat die Spur noch nicht ganz verlassen (#541) ----------------------------------
// Der Wechsel ist erst halb fertig, wenn die Spur im Wagen umspringt. Auch den ersten,
// gewöhnlichen Wagen erst entfernen, wenn für das ganze Muster Platz ist.
{
  const { buehne, LANE } = await import('./lib/verkehrslabor.mjs');
  for (const [name, ab, innen, aussen] of [['kolonne', 480, 3, 2], ['elefantenrennen', 426, 2, 1], ['schwertransport', 650, 3, 4]]) {
    for (const lage of ['blinkt', 'hinein', 'heraus', 'daneben']) {
      const P = { s: 3000, x: LANE(3), v: 25, speed: 25, len: 4.7, w: 1.9 };
      const B = buehne({ spieler: P });
      const { tr } = B;
      B.spiele(dt);
      const wagen = B.auto(P.s + ab + 45, innen, 90, { bleibt: true });
      const nachbar = B.auto(P.s + ab, lage === 'heraus' ? innen : aussen, 90, { bleibt: true, kind: name === 'kolonne' ? 'lkw' : 'kompakt' });
      if (lage === 'blinkt') B.wechsle(nachbar, innen);
      if (lage === 'hinein') B.wechsle(nachbar, innen, { blinken: 0, k: 0.49 });
      if (lage === 'heraus') B.wechsle(nachbar, aussen, { blinken: 0, k: 0.51 });
      B.spiele(dt);
      const wo = name + ', Nachbar ' + lage;
      ok(nachbar.lane === aussen && laneOverlap(nachbar, innen) === (lage === 'hinein' || lage === 'heraus'), wo + ' – falsche Ausgangslage');
      if (lage !== 'daneben') {
        ok(tr[name](P.s) === null, wo + ' – Muster vor Ende des Spurwechsels eingesetzt');
        ok(tr.cars.length === 2 && tr.cars.includes(wagen) && wagen.v.inUse && tr.cars.includes(nachbar) && nachbar.v.inUse, wo + ' – vor der Zusage schon einen Wagen entfernt');
        nachbar.s += 280; // der Wechsel liegt jetzt außerhalb des Platzes für das Muster
      }
      const bleibt = name === 'elefantenrennen';
      ok(Array.isArray(tr[name](P.s)) && tr.cars.includes(nachbar) && tr.cars.includes(wagen) === bleibt, wo + ' – auf freier Spur fehlt das Muster oder der Nachbar ist weg');
    }
  }
}

// Beim Start des Rennens verschwand ein gewöhnlicher Wagen im Sichtfeld, etwa 365 bis 430 m voraus.
// Nur auf freier Strecke einsetzen, auch beim zweiten Versuch. Kein Wagen wird dafür weggenommen.
{
  const { buehne, LANE } = await import('./lib/verkehrslabor.mjs');
  for (const besetzt of [[], [365], [389], [430], [365, 430, 530, 615]]) {
    const P = { s: 6500, x: LANE(3), v: 25, speed: 25, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P });
    B.spiele(dt);
    const vorher = besetzt.map((d, i) => B.auto(P.s + d, 2 + i % 2, 90));
    const ruf = (s) => B.tr.elefantenrennen(s);
    let s = P.s;
    let paar = ruf(s);
    if (besetzt.length === 4) {
      ok(!paar && B.tr.cars.length === vorher.length, 'Elefantenrennen auf voller Strecke');
      s += ELEFANT.retry;
      paar = ruf(s);
    }
    const ort = 'Elefantenrennen, ' + (besetzt.length ? 'Wagen bei ' + besetzt.join('/') + ' m' : 'freie Strecke');
    ok(paar?.length === 2 && B.tr.cars.length === vorher.length + 2, ort + ' – trotz Platz fehlen Wagen');
    ok(vorher.every((c) => B.tr.cars.includes(c) && c.v.inUse), ort + ' – ein Wagen verschwindet');
    if (!paar) continue;
    const ab = paar[0].s - s;
    ok(ab >= 450 && ab <= 650 && vorher.every((c) => paar.every((lkw) => Math.abs(c.s - lkw.s) >= 60)), ort + ' – zu eng oder außerhalb des Bereichs');
    if (!besetzt.length) ok(ab === 450, 'Auf freier Strecke beginnt das Elefantenrennen nicht an der ersten freien Stelle');
    ok(paar.every((c) => c.s - c.len / 2 - s > 430) && !elephantPair(paar, s), ort + ' – schon beim Start im Blick');
    ok(paar[1].s === paar[0].s - 3 && paar[1].speed > paar[0].speed, ort + ' – der Überholer soll von hinten aufschließen');
  }
}

// Bei +412,01 m entfernte die Kolonne den ersten Lkw noch im Bild. Entscheidend ist sein Heck.
// Den Ausweichplatz ebenfalls vorab prüfen, sonst verschwinden Wagen, obwohl kein Wohnmobil kommt.
{
  const { buehne, LANE } = await import('./lib/verkehrslabor.mjs');
  for (const [ab, sperre, start] of [[412, false, 480], [412.01, false, 510], [438.25, false, 510], [438.26, false, 480], [420, true, null]]) {
    const P = { s: 6500, x: LANE(2), v: 25, speed: 25, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P });
    B.spiele(dt);
    const lkw = B.auto(P.s + ab, 3, 83, { kind: 'lkw' });
    if (sperre) B.auto(P.s + 682, 3, 60, { kind: 'schwer', behavior: 'schwer' });
    const vorher = B.tr.cars.slice();
    const gruppe = B.tr.kolonne(P.s);
    const ort = `Kolonne mit Lkw bei +${ab} m${sperre ? ' und Tieflader' : ''}`;
    if (lkw.s - lkw.len / 2 <= P.s + 430) ok(vorher.every(c => B.tr.cars.includes(c) && c.v.inUse), ort + ' entfernt einen sichtbaren Wagen');
    if (sperre) ok(!gruppe && B.tr.cars.length === vorher.length, ort + ' beginnt trotz belegter Ausweichstelle');
    else ok(gruppe?.length === 4 && gruppe[0].s === P.s + start, ort + ' beginnt nicht bei +' + start + ' m');
  }
}

// --- Ein Muster räumt kein anderes ab (Audit 11, R36-V1, 20.12.2026) ------------------------------------------------
// Elefantenrennen, Kolonne und Schwertransport brauchen Platz voraus (musterPlatz). Früher räumten sie
// alles ab, was dort fuhr: das Elefantenrennen den Schwertransport samt Begleitfahrzeug (im Labor 460 m vor Mini Adam),
// Wohnmobile einer Kolonne, die Kolonne einen der beiden Elefanten. Hier steht in der Mitte jedes Platzes, den eines
// räumt, auf jeder seiner Spuren ein Wagen jeder Rolle – er bleibt, und das Muster kommt nicht (null); ein gewöhnlicher
// Wagen bleibt beim Rennen ebenfalls, das Muster findet Platz (Gegenprobe). Abgeräumt wird nur in reset, update
// und clearAt – ein neuer Weg, Wagen wegzunehmen, fällt auf. (Und in hinterFrei: nur auf unserer Straße hinter Mini
// Adam, wo eine Szene läuft und ihre Kamera nicht hinsieht, tools/mitverkehr-test.mjs.) Am Stand davor: 31 Fehler.
const raeumt = { lagen: 0 };
{
  const { Traffic, KMH } = await import('../src/world/traffic.js');
  const PLATZ = { elefantenrennen: [420, [2, 3]], kolonne: [536, [3]], schwertransport: [650, [2, 3]] };
  const ROLLEN = [['schwer', 'schwer'], ['begleit', 'begleit'], ['wohnmobil', 'kolonne'], ['lkw', 'elefant'], ['polizei', 'polizei'], ['sport', 'draengler']];
  const lage = (name, lane, kind, behavior) => {
    const tr = new Traffic({ add() {} });
    tr.reset();
    const P = { s: 5000, x: -1.875, speed: 30, v: 30, len: 4.7, w: 1.9 };
    tr.passive = true; // (kein Nachschub im ersten Bild: auf der Straße steht nur, was die Lage stellt)
    tr.update(1 / 30, 10, P, { difficulty: 0, leftOpen: false, rain: 0 });
    tr.passive = false;
    const c = tr.spawn(P.s + PLATZ[name][0], lane, { kind, speed: 80 * KMH, behavior });
    const neu = tr[name](P.s);
    return { bleibt: tr.cars.includes(c), neu: Array.isArray(neu) };
  };
  for (const name of Object.keys(PLATZ)) {
    for (const lane of PLATZ[name][1]) {
      for (const [kind, behavior] of ROLLEN) {
        raeumt.lagen++;
        const r = lage(name, lane, kind, behavior);
        ok(r.bleibt && !r.neu, `${name} räumt ${behavior} auf Spur ${lane} ${PLATZ[name][0]} m voraus ab (bleibt: ${r.bleibt}, Muster kommt: ${r.neu})`);
      }
      const g = lage(name, lane, 'kompakt', 'normal');
      ok(g.bleibt === (name === 'elefantenrennen') && g.neu, `Gegenprobe: ${name}, gewöhnlicher Wagen auf Spur ${lane} (bleibt: ${g.bleibt}, Muster kommt: ${g.neu})`);
    }
  }
  let methode = '';
  const nehmen = new Set();
  for (const z of readFileSync(new URL('../src/world/traffic.js', import.meta.url), 'utf8').split('\n')) {
    const m = /^ {2}([a-zA-Z_]\w*)\(.*\) \{$/.exec(z);
    if (m) methode = m[1];
    if (/this\.releaseVehicle\(/.test(z)) nehmen.add(methode);
  }
  const fremd = [...nehmen].filter((m) => !['reset', 'update', 'clearAt', 'hinterFrei'].includes(m));
  ok(!fremd.length && nehmen.has('clearAt'), `Traffic nimmt Wagen weg, ohne über clearAt zu gehen: ${fremd.join(', ') || '(clearAt fehlt)'}`);
}

// --- Auftauchen und Ausfahrt (zweites Audit M4, M5) -----------------------------------------------------------------
// Neue Autos wachsen in APPEAR Sekunden aus der Straße, statt aus dem Nichts aufzutauchen; der erste Verkehr einer
// Autobahn (populate) steht gleich ganz da. Ist der Spieler schon auf der Ausfahrt (passive), bremst niemand mehr vor
// ihm auf der rechten Spur.
{
  const { Traffic, APPEAR, appearScale } = await import('../src/world/traffic.js');
  const { ROAD } = await import('../src/textures.js');
  ok(appearScale(0) === 0 && appearScale(APPEAR) === 1 && appearScale(APPEAR / 2) > 0.4 && appearScale(APPEAR / 2) < 0.6, 'Auftauchen: Kurve stimmt nicht');
  const tr = new Traffic({ add() {} });
  const P = { s: 5000, x: ROAD.laneCenter(1), speed: 30, v: 30, len: 4.7, w: 1.9 };
  const env = { difficulty: 0, leftOpen: false, rain: 0 };
  let t = 100;
  tr.update(1 / 30, t, P, env);
  tr.populate(P.s, P.speed);
  ok([...tr.cars, ...tr.oncoming].every((c) => c.v.group.scale.x === 1), 'Auftauchen: Der erste Verkehr der Autobahn wächst erst');
  const old = new Set(tr.cars);
  let fresh = null;
  env.difficulty = 1; // dichter Verkehr: es kommt Nachschub voraus
  for (let i = 0; i < 30 * 60 && !fresh; i++) {
    P.s += 1;
    tr.update(1 / 30, (t += 1 / 30), P, env);
    fresh = tr.cars.find((c) => !old.has(c) && c.s > P.s + 300);
    for (const c of tr.cars) old.add(c);
  }
  ok(fresh && fresh.v.group.scale.x < 0.1, `Auftauchen: Neues Auto voraus steht gleich ganz da (${fresh && fresh.v.group.scale.x})`);
  for (let i = 0; i < 30; i++) {
    P.s += 1;
    tr.update(1 / 30, (t += 1 / 30), P, env);
  }
  ok(fresh && fresh.v.group.scale.x === 1, `Auftauchen: nach 1 s erst ${fresh && fresh.v.group.scale.x.toFixed(2)}`);
  env.difficulty = 0;
  // Ausfahrt: der Spieler steht (für diese Autobahn) auf der rechten Spur, 40 m vor einem Auto
  const brakeFor = (passive) => {
    tr.reset();
    tr.passive = passive;
    const Q = { s: 9000, x: ROAD.laneCenter(3), speed: 0, v: 0, len: 4.7, w: 1.9 };
    const c = tr.spawn(Q.s - 40, 3, { kind: 'kompakt', speed: 25 });
    c.v0 = 25;
    for (let i = 0; i < 60; i++) tr.update(1 / 30, (t += 1 / 30), Q, env);
    return c;
  };
  const real = brakeFor(false);
  const ghost = brakeFor(true);
  ok(real.speed < 20 || real.lane !== 3 || real.change, `Ausfahrt: Ohne passive bremst niemand vor dem Spieler (${real.speed.toFixed(1)} m/s)`);
  ok(ghost.speed > 24 && !ghost.change && ghost.lane === 3, `Ausfahrt: Autos bremsen oder weichen vor dem Spieler, der schon abgefahren ist (${ghost.speed.toFixed(1)} m/s, Spur ${ghost.lane}${ghost.change ? ', wechselt' : ''})`);
}

// --- Ende der Autobahn: Spieler und Verkehr teilen sich die Rampe (Audit 9, Befund FP3, 16.12.2026) ------------------
// Am Ende einer Autobahn (erzwungene Ausfahrt) ordnet sich ihr ganzer Verkehr auf Spur 4 ein und fährt über dieselbe
// einspurige Rampe hinaus wie der Spieler. Hinter der Gabelung ist die Autobahn passiv (kein Nachschub), den Spieler
// sieht ihr Verkehr dort aber weiter (Traffic.rampe, gesetzt von main/fahrt.js über Trip.onEndRamp; seit dem 24.12.2026
// sieht ihn, wer selbst hinter der Gabelung ist, auf unserer Straße überall: spielerFuer, tools/mitverkehr-test.mjs):
// Wer hinter ihm fährt, bremst, und wer selbst auf einen Langsameren auffährt, rempelt. x des Spielers liegt hinter der
// Gabelung wie im Spiel im Straßenprofil der Rampe (9,0) wie das des Verkehrs, gemessen wird dort. Vorher war er für
// den Verkehr weg: Wagen von hinten fuhren ungebremst durch ihn hindurch (4 von 16 Keimen bei 60 km/h auf der Rampe),
// er durch langsamere vor ihm. An jeder anderen Stelle, an der die Autobahn ihn ausblendet (gewöhnliche Ausfahrt, M5
// oben; die nächste Autobahn, bevor er auffährt), fährt kein Fahrzeug von ihr auf seiner Fahrbahn.
const ende = {};
{
  const { Traffic } = await import('../src/world/traffic.js');
  const { dR } = await import('../src/game/trip.js');
  const { closeLine } = await import('../src/world/xxl/junction.js');
  const { zufallKeim } = await import('../src/zufall.js');
  const { mulberry32 } = await import('../src/util.js');
  // wann sieht die Autobahn den Spieler auf ihrer Rampe? Eine echte Fahrt (immer geradeaus) bis an ihr Ende bei gut
  // 121 km, eine zweite über die erste gewöhnliche Ausfahrt
  const fahrt = (abfahren) => {
    const trip = new Trip({ rng: mulberry32(1) });
    let s = trip.s;
    const out = { vorher: false, ende: null, hinten: 0, geist: 0, danach: false };
    let g = null; // die erste Ausfahrt, über die der Wagen die Autobahn verlässt
    for (let i = 0; i < 40000; i++) {
      const sec = trip.section;
      const f = sec.kind === 'ab' ? sec.fork : null;
      const raus = f && !f.taken && f.s - s < TRIP.decel && (f.forced || abfahren);
      s += 10;
      trip.update(s, raus || sec.kind !== 'ab' ? TRIP.L0 : 5.625);
      const on = trip.onEndRamp(trip.autobahnView());
      g = g || trip.ghosts.find((x) => x.fork.taken === 'exit');
      if (!g) out.vorher = out.vorher || on;
      else if (s < g.fork.s + TRIP.hide - 20) {
        out.ende = g.fork.forced;
        out.geist++;
        if (on) out.hinten++;
      } else if (s > g.fork.s + TRIP.hide + 20) {
        out.danach = on;
        break;
      }
    }
    return out;
  };
  const e = fahrt(false);
  ok(e.ende === true && !e.vorher && e.geist > 30 && e.hinten === e.geist && !e.danach, `Trip.onEndRamp am Ende der Autobahn: nur hinter der Gabelung, solange die Autobahn zu sehen ist (${JSON.stringify(e)})`);
  const a = fahrt(true);
  ok(a.ende === false && a.geist > 30 && a.hinten === 0 && !a.vorher, `Trip.onEndRamp an einer gewöhnlichen Ausfahrt: nie (${JSON.stringify(a)})`);
  // der Verkehr am Ende: Spieler mit 80 auf der rechten Spur, wechselt in einer Lücke auf den Ausfädelstreifen, hinter
  // der Gabelung mit vRampe mitten auf der Rampe; brav bleibt er hinter Langsameren (sonst fährt er auf).
  // hinten, vorn: eine gebaute Lage statt eines gesuchten Keims (tools/PRUEFEN.md, „Zufall“) – die Autobahn bleibt
  // leer, und an der Gabelung kommt ein Wagen mit 80 km/h 60 m hinter ihn bzw. ein Lkw mit 40 km/h 70 m vor ihn auf
  // die Rampe. Der Keim würfelt dann nur noch den Fahrer dieses Wagens. Bis zur Überarbeitung der KI vom 17.12.2026
  // kamen beide aus dem Zufallsverkehr: Ein Wagen, der ihn bei Tempo 60 von hinten einholt, fand sich in 4 von 16
  // Keimen, der Langsame voraus war der Lkw mit 58 km/h aus Keim 4. Mit dem neuen Verkehr holt ihn in keinem der 16
  // Keime einer ein, und der Lkw ist fort – beide Prüfungen hingen an einem Verkehr, den es so nur dort gab.
  // blind: der alte Stand für die Gegenproben – hinter der Gabelung ist der Spieler für alle weg.
  class Blind extends Traffic {
    spielerFuer(R) {
      return R.P;
    }
  }
  const rampe = (seed, vRampe, { blind = false, brav = true, hinten = false, vorn = false } = {}) => {
    zufallKeim(seed);
    const tr = new (blind ? Blind : Traffic)({ add() {} }, null);
    const fs = 4000;
    tr.end = { fs, s1: fs + TRIP.endCap, openLeft: (s) => closeLine(fs, s) };
    tr.begin = null;
    const gebaut = hinten || vorn;
    // (gebaute Lage: 100 m vor der Gabelung schon auf dem Ausfädelstreifen, und niemand sonst auf der Autobahn)
    const p = { s: gebaut ? fs - 100 : 2200, x: gebaut ? TRIP.L0 : 5.625, speed: 80 / 3.6, v: 80 / 3.6, len: 4.69, w: 1.85 };
    if (!gebaut) tr.populate(p.s, p.speed);
    const DT = 1 / 60;
    let t = 0;
    const r = { ueber: 0, crash: 0, ki: 0, wagen: 0 };
    // (hinter der Gabelung liegen beide im Straßenprofil der Rampe)
    const quer = (c) => c.x - p.x;
    while (p.s < fs + TRIP.hide) {
      t += DT;
      const u0 = p.s - fs;
      let want = u0 > 20 ? vRampe / 3.6 : 80 / 3.6;
      if (brav) for (const c of tr.cars) {
        const ds = c.s - p.s;
        if (Math.abs(quer(c)) < 1.9 && ds > 0 && ds < 45) want = Math.min(want, ds < 25 ? c.speed - 2 : c.speed);
      }
      p.speed += Math.max(-2.5 * DT, Math.min(2 * DT, want - p.speed));
      p.v = p.speed;
      p.s += p.speed * DT;
      const u = p.s - fs;
      if (u > 0) p.x = TRIP.L0;
      else {
        const frei = !tr.cars.some((c) => c.x > p.x + 0.5 && Math.abs(c.x - p.x) < 4.5 && Math.abs(c.s - p.s) < 14);
        const ziel = u < -240 || (!frei && p.x < 7.3) ? 5.625 : TRIP.L0;
        p.x += Math.max(-1.5 * DT, Math.min(1.5 * DT, ziel - p.x));
      }
      // wie main/fahrt.js: hinter der Gabelung ist die Autobahn ein Geist (passive), ihre Rampe die des Spielers
      // (die gebaute Lage ist es schon vorher: Passiv kommt kein Nachschub, die Autobahn bleibt leer)
      tr.passive = gebaut || u > 0;
      tr.rampe = u > 0 && !blind;
      if (u > 0 && u0 <= 0) {
        if (hinten) tr.spawn(p.s - 60, 4, { kind: 'kombi', speed: 80 / 3.6, careless: false });
        if (vorn) tr.spawn(p.s + 70, 4, { kind: 'lkw', speed: 40 / 3.6, careless: false });
      }
      const ev = tr.update(DT, t, p, { difficulty: 0.3, leftOpen: false, rain: 0 });
      if (u <= 0) continue;
      r.wagen = Math.max(r.wagen, tr.cars.length);
      r.crash += ev.filter((x) => x.type === 'crash').length;
      let any = false;
      for (const c of tr.cars) {
        if (c.lane !== 4 || c.s <= fs) continue;
        r.ki++;
        const along = (c.s - p.s) * Math.sqrt(1 + dR((c.s + p.s) / 2 - fs) ** 2);
        if ((c.w + p.w) / 2 - Math.abs(quer(c)) > 0.08 && (c.len + p.len) / 2 - Math.abs(along) > 0.05) any = true;
      }
      if (any) r.ueber += DT;
    }
    return r;
  };
  // echter Verkehr an 16 Keimen: die breite Probe – wie auch immer sich der Verkehr vor dem Ende sortiert, hinter der
  // Gabelung überlappt kein Wagen den Spieler. Den Beweis für rampe trägt sie seit dem neuen Verkehr nicht mehr allein:
  // Am alten Stand blieben in 8 von 16 Keimen Wagen im Stau vor der Gabelung hängen, der Spieler fuhr auf dem
  // Ausfädelstreifen an ihnen vorbei und hatte sie dann im Rücken (ohne rampe 4 von 16 Keimen rot, bei 60 wie bei
  // 50 km/h). Der neue Verkehr ordnet sich früher ein; nur in Keim 5 hat der Spieler an der Gabelung noch zwei Lkw
  // hinter sich (ohne rampe rot bei 50 km/h mit 4,7 s; bei 60 km/h holen sie ihn nicht ein, alle 16 Keime grün).
  // Dass sie ihn sehen, zeigen darum die zwei gebauten Lagen darunter, jede mit ihrer Gegenprobe.
  const KEIME = Array.from({ length: 16 }, (_, i) => i + 1);
  for (const v of [60, 50]) {
    const mit = KEIME.map((k) => rampe(k, v));
    ok(mit.every((r) => r.ueber === 0), `Ende der Autobahn, ${v} km/h auf der Rampe: Verkehr fährt durch den Spieler (${mit.map((r, i) => r.ueber ? `Keim ${i + 1}: ${r.ueber.toFixed(2)} s` : '').filter(Boolean).join(', ')})`);
    ok(mit.reduce((n, r) => n + r.ki, 0) > 1000, `Ende der Autobahn, ${v} km/h: kaum Verkehr auf der Rampe – die Prüfung sagt nichts`);
    ende[v] = mit.filter((r) => r.ki).length;
  }
  // ein Wagen dicht hinter ihm, er selbst nur mit 30 km/h auf der Rampe: Der Hintermann bleibt hinter ihm. Gegenprobe:
  // Ist der Spieler weg wie an einer gewöhnlichen Ausfahrt (Blind), fährt derselbe Wagen durch ihn hindurch
  const KEIME4 = KEIME.slice(0, 4);
  const hinter = KEIME4.map((k) => rampe(k, 30, { hinten: true }));
  ok(hinter.every((r) => r.ueber === 0), `Ende der Autobahn, ein Wagen 60 m hinter dem Spieler, der 30 km/h fährt: Er fährt durch ihn (${hinter.map((r) => r.ueber.toFixed(2)).join(' / ')} s)`);
  const ohne = KEIME4.map((k) => rampe(k, 30, { hinten: true, blind: true }));
  ok(ohne.every((r) => r.ueber > 0.5), `Gegenprobe: Auch wer den Spieler nicht sieht, fährt hinter ihm nicht durch ihn (${ohne.map((r) => r.ueber.toFixed(2)).join(' / ')} s) – die Lage oben prüft nichts`);
  ende.ohne = ohne.filter((r) => r.ueber > 0).length;
  // wer auf der Rampe auf einen Langsameren auffährt (der Lkw mit 40 km/h voraus), rempelt ihn
  const auf = KEIME4.map((k) => rampe(k, 60, { brav: false, vorn: true }));
  const aufOhne = KEIME4.map((k) => rampe(k, 60, { brav: false, vorn: true, blind: true }));
  ok(auf.every((r) => r.crash > 0) && aufOhne.every((r) => r.crash === 0), `Auffahren auf der Rampe: ${auf.map((r) => r.crash).join(' / ')} Rempler (ist er für den Verkehr weg: ${aufOhne.map((r) => r.crash).join(' / ')})`);
  ende.crash = auf.filter((r) => r.crash).length;
  // (die gebaute Lage ist, was sie sagt: genau der eine Wagen, den sie hinstellt)
  ok([...hinter, ...ohne, ...auf, ...aufOhne].every((r) => r.wagen === 1), `Ende der Autobahn, gebaute Lagen: nicht genau ein Wagen auf der Autobahn (${[...hinter, ...ohne, ...auf, ...aufOhne].map((r) => r.wagen).join(' ')})`);
  // gewöhnliche Ausfahrt (kein Ende): Ist der Spieler abgefahren, fährt kein Wagen der Autobahn auf seiner Fahrbahn
  {
    zufallKeim(3);
    const tr = new Traffic({ add() {} }, null);
    const p = { s: 6000, x: TRIP.L0, speed: 22, v: 22, len: 4.69, w: 1.85 };
    tr.populate(p.s, 30);
    tr.passive = true;
    let rechts = 0;
    for (let i = 0; i < 60 * 30; i++) {
      p.s += p.speed / 60;
      tr.update(1 / 60, i / 60, p, { difficulty: 0.6, leftOpen: false, rain: 0 });
      for (const c of tr.cars) if (c.lane > 3 || c.x + c.w / 2 > TRIP.laneEdge) rechts++;
    }
    ok(rechts === 0 && tr.cars.length > 5, `gewöhnliche Ausfahrt: ${rechts}× ein Wagen der Autobahn rechts neben ihr (${tr.cars.length} Wagen)`);
  }
}

console.log(`Verkehr: Rücklicht ${LIGHTS.tail.join(' … ')}, Bremslicht ${LIGHTS.brake}; Bremslicht in der Kolonne ${J.flips} Wechsel in 20 s (${(J.lit * 100).toFixed(0)} % an); Elefantenrennen nur echt (${ELEPHANTS.near}–${ELEPHANTS.far} m voraus, höchstens ${ELEPHANTS.side} m versetzt), alle ${ELEFANT.every.map((m) => m / 1000).join('–')} km bestellt, Ansage höchstens alle ${ELEFANT.cool} s, Ende nach Spielzeit (${real.mid} → ${real.end}), Polizei nie vor dem Beginn der Autobahn; kein Muster räumt ein anderes ab (${raeumt.lagen} Lagen); ${bauWege.wege} Wege, Fahrzeuge einzusetzen, keiner auf einer Spur, die eine Baustelle sperrt; Ende der Autobahn: in 16 Keimen mit Verkehr auf der Rampe (60 km/h: ${ende[60]}, 50 km/h: ${ende[50]}) fährt niemand durch den Spieler; ein Wagen dicht hinter ihm bleibt hinter ihm (sieht er ihn nicht, fährt er in ${ende.ohne} von 4 Keimen durch ihn), Auffahren auf einen Lkw rempelt in ${ende.crash} von 4`);
console.log(fails ? `${fails} FEHLER (${checks} Prüfungen)` : `verkehr-test: alles grün (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
