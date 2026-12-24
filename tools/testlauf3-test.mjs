// Testlauf 3 (die Probefahrt des Besitzers vom 21.11.2026), ohne Grafik: node tools/testlauf3-test.mjs
// 1. Schneller als erlaubt: „Es sollte auf jeder Straße möglich sein, mehr als gesetzlich erlaubt zu fahren.“ Mit der
//    echten Fahrphysik (Player), dem Kurs der Karte und den Grenzen der Welt (plan.js limitsFor) fährt der Spieler mit
//    Vollgas auf jeder Straßenart (Ort, Rampe, Landstraße, Verbindung, Ladepark) deutlich schneller als das Limit; der
//    brave Fahrer (Autopilot, Player.lawful) hält es und hält am Navi-Ziel und im Ladepark. Seit Code-Audit 7
//    (14.12.2026, plan/COMMON.md §10 „Wer fährt“): Den Spieler bremst die Welt nirgends – unter Vollgas fährt er am
//    Brunnen und am Ladepark vorbei, der Tempomat hält sein Tempo auch im Ort; wer selbst bremst, hält neben dem Brunnen
//    bzw. an der Säule, und dort beginnt die Folge bzw. der Ladestopp.
// 2. Ausfahrten besser ausgeschildert: Jede Anschlussstelle hat eine Nummer (je Autobahn eindeutig), die Vorwegweiser
//    1000 und 500 m tragen sie im Kästchen, und das Navi (nextExit, Ansage, OMI) nennt dieselbe Nummer und denselben
//    Namen wie die Tafel.
// 3. Winken: „Mini Adam winkt zu viel. Soll nur Menschen in der Stadt am Gehsteig, im Intro, wenn der Chat es will und
//    nach einem Unfall winken.“ Die Regel (game/wave.js) kennt genau diese vier Anlässe; Menschen am Gehweg seiner
//    Seite, die zur Straße schauen, winkt er in echten Orten nur im Schritttempo zu, einmal je Durchfahrt und höchstens
//    alle WAVE.cool Sekunden, bei Stadttempo nie (Winken 2, 22.11.: „winkt weiterhin viel zu oft“); im Spiel winkt er
//    nur nach „Wink mal!“ im Chat und nach einem Rempler (verlegen, kleiner), und kein anderer Weg im Code lässt ihn
//    winken.
// 4. BrunnenTV lässt sich nicht überspringen: kein TV.skip, kein Game.skipBrunnenTV, keine Taste, kein Tipp aufs Bild,
//    kein Gamepad-Knopf und kein Text dazu; die Folge (am Ziel und unterwegs) läuft TV.end Sekunden (12–20 s), auch
//    wenn der Spieler alles drückt.
// 5. Zwei Stimmen im Sprachstudio: auf jedem Gerät (Edge, Windows, macOS, Chrome, Android, nur Frauen, eine Stimme) eine
//    Frau und ein Mann, die man auseinanderhört, nie wie OMI oder Mini Adam; im Stream Satz für Satz im Wechsel.
// 6. Tacho und Navi-Karte in der Drohnenansicht: ein Kärtchen in der Spalte des Chats (sicht.js droneHud) auf
//    Desktop, Handy und Tablet, nie in der freien Sicht, nie auf dem eigenen Wagen, dem Chat, den Touch-Knöpfen oder
//    dem Blitzerfoto; es zeigt Ausschnitte des Mittelbildschirms (dieselben Zahlen), der dafür weiterzeichnet, ohne
//    hochzuladen – und es ist nur in der Drohnenansicht während der Fahrt an, im Cockpit nie.
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { mainSource, gameSource } from './lib/main-source.mjs';
import { readFileSync } from 'node:fs';
import * as G from '../src/map/graph.js';
import * as shapes from '../src/map/shapes.js';
import { sectionWater } from '../src/map/crossings.js';
import { Trip, J, PROFILES } from '../src/game/trip.js';
import { Player } from '../src/game/player.js';
import { Course, MapPlanner } from '../src/game/course.js';
import { curveTable, curveAt } from '../src/curve.js';
import { limitsFor, autoTarget, autoDrive, AUTO, Arrival } from '../src/world/xxl/plan.js';
import { parkAt } from '../src/map/parks.js';
import { signsAlong, BOARD_D } from '../src/world/xxl/signplan.js';
import { exitLine } from '../src/game/game.js';
import { NavModel } from '../src/map/navroute.js';
import { WAVE, WaveRule, pedestrianAhead, walkerToWave } from '../src/game/wave.js';
import { STREET, TOWN_LEN } from '../src/world/kit/layout.js';
import { Game } from '../src/game/game.js';
import { CHAT } from '../src/data.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { Speech } from '../src/speech.js';
import { VOICES } from '../src/data.js';
import { PerspectiveCamera } from 'three';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('FEHLER:', msg);
};
const f0 = (v) => v.toFixed(0);
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- 1. Tempo über dem Limit -----------------------------------------------------------------------------------------
const DT = 1 / 30;
/**
 * Eine Fahrt über metres Meter. who: 'frei' (der Spieler: Vollgas, lenkt wie der Autopilot, ohne Rücksicht auf das
 * Limit), 'brav' (dasselbe mit Player.lawful, auf der Autobahn bis 130 km/h), 'tempomat' (Tempomat auf 130 km/h, keine
 * Pedale), 'auto' (der Autopilot aus plan.js, lawful wie in main.js), 'selbst' (der Spieler mit Vollgas, der vor dem
 * Halt der Welt – Brunnen, Ladepark – selbst bremst, wie ein Mensch). park: an jeder Ausfahrt mit Ladepark einen
 * Ladestopp planen. (Wer mit über 200 km/h erst spät auf den Verzögerungsstreifen zieht, kommt auch brav zu schnell
 * auf die Rampe: Die geplante Bremsung braucht von dort mehr als den Streifen – das war schon immer so.)
 * Ergebnis: je Abschnittsart mit Limit das höchste Tempo über dem Limit (km/h), dazu Halte am Ziel und im Park.
 */
function drive(trip, metres, who, { park = false } = {}) {
  const p = new Player();
  p.lawful = who === 'brav' || who === 'auto';
  if (who === 'tempomat') p.configure({ cruise: true });
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  if (who === 'tempomat') p.cruiseSet = AUTO.cruise;
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  const env = { kappa: 0, grade: 0 };
  course.fill(trip, p.s, curveTable, DT);
  const lim = {};
  const arrival = new Arrival();
  const over = new Map(); // Art → { limit, max, m }
  const out = { over, rests: 0, charges: 0, restKmh: [] };
  const end = p.s + metres;
  for (let guard = 0; p.s < end && guard < 200000; guard++) {
    const stop = arrival.stop(trip);
    limitsFor(trip, lim, stop);
    p.setLimits(lim);
    const sec = trip.section;
    if (park && sec.kind === 'ab' && sec.fork && !sec.fork.taken && !sec.fork.forced && trip.stop < 0) {
      const pk = parkAt(sec.fork.node);
      if (pk >= 0 && sec.fork.s - trip.s < 2500 && sec.fork.s - trip.s > J.decel) trip.setStop(pk);
    }
    const ctl = { steer: 0, throttle: who === 'tempomat' || (who === 'brav' && p.speed > AUTO.cruise) ? 0 : 1, brake: 0 };
    if (who === 'selbst' && stop) {
      // bremst so, dass er am Haltepunkt steht (mit 3 m/s²), und gibt bis dahin Strom
      const d = stop.s - p.s;
      const v = Math.sqrt(2 * 3 * Math.max(0, d - 0.3));
      if (d <= 0.3 || p.speed > v + 0.4) Object.assign(ctl, { throttle: 0, brake: 1 });
      else ctl.throttle = p.speed < v - 1 ? 1 : 0;
    }
    const want = autoTarget(trip);
    let k = 0;
    for (let d = 0; d <= AUTO.ahead; d += 20) k = Math.max(k, Math.abs(curveAt(d).k));
    if (who === 'auto') autoDrive(ctl, p, want, lim.vmax, k);
    else {
      const dx = want - (p.x + p.vx * AUTO.look);
      ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    }
    env.kappa = course.state.kappa;
    env.grade = course.state.grade;
    p.update(DT, ctl, env);
    const evs = trip.update(p.s, p.x);
    course.fill(trip, p.s, curveTable, DT);
    const P = trip.profile();
    if (P.limit > 0) {
      const kind = trip.section.kind;
      const o = over.get(kind) || { limit: P.limit, max: -Infinity, m: 0 };
      o.max = Math.max(o.max, p.kmh - P.limit);
      o.m += p.speed * DT;
      over.set(kind, o);
    }
    const rest = arrival.update(trip, evs, p.speed);
    if (rest && rest.type === 'rest') out.rests++;
    if (rest && rest.type === 'charge') out.charges++;
    if (rest) out.restKmh.push(p.kmh);
  }
  return out;
}
const kinds = (o) => [...o.over].map(([k, v]) => `${k} ${v.limit}: +${f0(v.max)} km/h (${f0(v.m)} m)`).join(', ');

{
  console.log('1. Schneller als erlaubt (Vollgas, Tempomat, Autopilot; Erlensee → Hanau, Bacharach, Köln mit Ladepark)');
  const runs = [
    ['Hanau', 1, 9000, {}],
    ['Bacharach', 3, 16000, {}],
    ['Köln', 2, 24000, { park: true }],
  ];
  const seen = { frei: new Map(), brav: new Map(), tempomat: new Map(), auto: new Map(), selbst: new Map() };
  for (const who of ['frei', 'brav', 'tempomat', 'auto', 'selbst']) {
    for (const [name, seed, m, opts] of runs) {
      const trip = new Trip({ rng: rng(seed) });
      trip.setTarget(G.findPlace(name));
      const r = drive(trip, m, who, opts);
      for (const [k, v] of r.over) {
        const o = seen[who].get(k) || { limit: v.limit, max: -Infinity, m: 0 };
        o.max = Math.max(o.max, v.max);
        o.m += v.m;
        seen[who].set(k, o);
      }
      // am Ziel und im Ladepark halten, wer selbst bremst (selbst) und die braven Fahrer; Vollgas und Tempomat fahren
      // vorbei – die Welt bremst den Spieler nicht (Wer fährt)
      ok(r.restKmh.every((v) => v < 0.6), `${who} nach ${name}: Halt nicht im Stand (${r.restKmh.map(f0).join(', ')} km/h)`);
      const haelt = who !== 'frei' && who !== 'tempomat';
      if (name === 'Hanau') ok(r.rests === (haelt ? 1 : 0), `${who}: ${r.rests} Halte am Brunnen in Hanau (${haelt ? 'er hält selbst' : 'die Welt bremst ihn'})`);
      if (opts.park) ok(haelt ? r.charges >= 1 : r.charges === 0, `${who}: ${r.charges} Halte im Ladepark (${haelt ? 'er hält selbst' : 'die Welt bremst ihn'})`);
    }
    console.log(`  ${who}: ${kinds({ over: seen[who] })}`);
  }
  // der Spieler: auf jeder Straßenart mit Limit deutlich schneller (mindestens 20 km/h über dem Schild)
  for (const k of ['stadt', 'ramp', 'auf', 'land', 'zub', 'conn', 'park']) {
    const o = seen.frei.get(k);
    if (!o) continue;
    ok(o.max >= 20, `Spieler im Abschnitt ${k} (Limit ${o.limit}) höchstens ${f0(o.max)} km/h über dem Limit`);
  }
  for (const k of ['stadt', 'ramp', 'auf', 'zub', 'conn', 'park']) ok(seen.frei.has(k), `keine Fahrt durch einen Abschnitt ${k}`);
  // brav und Autopilot halten das Limit (Einfahren mit geplanter Bremsung: wenige km/h darüber)
  for (const who of ['brav', 'auto']) {
    for (const [k, o] of seen[who]) ok(o.max < 8, `${who} im Abschnitt ${k}: ${f0(o.max)} km/h über dem Limit ${o.limit}`);
  }
  // der Tempomat hält sein Tempo (130 km/h) auch dort: Er bremst für kein Schild (Code-Audit 7)
  for (const [k, o] of seen.tempomat) ok(o.max > AUTO.cruise * 3.6 - o.limit - 3, `Tempomat im Abschnitt ${k} (Limit ${o.limit}) nur ${f0(o.max)} km/h darüber – er bremst für das Schild`);
  // die Abschnittsarten der Welt haben ihre Limits wie auf den Schildern (Ort 50, Rampe 80, Landstraße 100)
  ok(PROFILES.stadt.limit === 50 && PROFILES.rampe.limit === 80 && PROFILES.land.limit === 100 && PROFILES.ab.limit === 0, 'Limits der Abschnitte');
}

// --- 2. Nummern der Ausfahrten: Tafel, Navi und OMI sagen dasselbe -------------------------------------------------
{
  // je Autobahn eines Landes jede Nummer genau einmal, jede Anschlussstelle einer Autobahn hat eine
  const used = new Map();
  let numbered = 0;
  // Längs jedes Stücks steigen die Nummern um 1 (oder fallen um 1: ein Stück, das am schon gezählten Knoten eines
  // anderen endet, zählt von dort rückwärts, I-80 Ost), ohne Sprung; nur der Ring (A10) schließt bei seiner ersten
  // Nummer. Das erste Stück einer Autobahn in einem Land beginnt bei 1 – gleich benannte Autobahnen anderer Länder
  // zählen nicht mit (Audit 8, Befund K2, 16.12.2026: Der Zähler hing nur am Namen, die deutsche A8 sprang hinter München
  // von 8 auf 17, die österreichische A1 begann bei 50, die I-80 Ost lief 9, 10, 11, 12 und dann 8).
  const erstes = new Set();
  const laeufe = { auf: 0, ab: 0, ring: 0 };
  for (const r of G.roads) {
    if (r.kind !== 'ab') continue;
    const land = r.label + ' (' + r.cc + ')';
    const nos = r.nodes.map((n) => G.exitNumber(r, n));
    for (const [j, n] of r.nodes.entries()) {
      const no = nos[j];
      ok(no >= 1, `${land}: ${G.nodes[n].name} ohne Nummer`);
      const k = r.label + '|' + r.cc + '|' + no;
      ok(!used.has(k) || used.get(k) === n, `${land}: Nummer ${no} doppelt (${G.nodes[n].name}, ${G.nodes[used.get(k)]?.name})`);
      used.set(k, n);
      numbered++;
    }
    const ring = r.nodes.length > 2 && r.nodes[0] === r.nodes[r.nodes.length - 1];
    const lauf = ring ? nos.slice(0, -1) : nos;
    const schritt = lauf.length > 1 ? lauf[1] - lauf[0] : 1;
    ok((schritt === 1 || schritt === -1) && lauf.every((no, j) => !j || no - lauf[j - 1] === schritt), `${land}, Stück ${r.id}: Nummern ${nos.join(', ')} – nicht um 1 nach der Reihe`);
    if (ring) laeufe.ring++;
    else laeufe[schritt > 0 ? 'auf' : 'ab']++;
    if (!erstes.has(land)) {
      erstes.add(land);
      ok(nos[0] === 1, `${land}: das erste Stück (${r.id}) beginnt bei ${nos[0]} statt bei 1`);
    }
  }
  ok(erstes.size > 150 && laeufe.auf > 150 && laeufe.ab >= 1 && laeufe.ring >= 1, `Nummern der Ausfahrten: zu wenig geprüft ${JSON.stringify({ autobahnen: erstes.size, ...laeufe })}`);
  // Fahrten: an jeder Gabelung voraus (bis zur Gabelung) Tafel = nextExit = Ansage = OMI
  let boards = 0;
  let calls = 0;
  for (let r = 0; r < 6; r++) {
    const rnd = rng(900 + r);
    const trip = new Trip({ rng: rnd, start: Math.floor(rnd() * G.nodes.length) });
    const d = trip.distances();
    const cand = G.places.map((pl) => ({ i: pl.i, c: d.toPlace(pl.i).cost })).filter((c) => isFinite(c.c) && c.c > 40).sort((a, b) => a.c - b.c);
    if (!cand.length) continue;
    trip.setTarget(cand[Math.floor(rnd() * Math.min(cand.length, 30))].i);
    const nav = new NavModel(trip);
    const p = new Player();
    p.lawful = true;
    p.s = trip.s;
    p.x = trip.x;
    const lim = {};
    const arrival = new Arrival();
    for (let i = 0; i < 30 * 60 * 4 && p.s < trip.s + 12000; i++) {
      limitsFor(trip, lim, arrival.stop(trip));
      p.setLimits(lim);
      const ctl = { steer: 0, throttle: 0, brake: 0 };
      autoDrive(ctl, p, autoTarget(trip), lim.vmax, 0);
      p.update(DT, ctl, {});
      const evs = trip.update(p.s, p.x);
      arrival.update(trip, evs, p.speed);
      const nx = trip.nextExit();
      if (!nx || nx.kind === 'ende' || (i % 15)) continue;
      const sg = trip.signs(nx.fork);
      ok(nx.no >= 1 && nx.no === sg.no, `nextExit ${nx.title}: Nummer ${nx.no}, Tafel ${sg.no}`);
      // die Vorwegweiser dieser Gabelung tragen dieselbe Nummer und denselben Titel
      for (const e of signsAlong(trip, trip.cur, nx.fork.s - BOARD_D[0] - 1, nx.fork.s)) {
        if (e.kind !== 'vorweg' || e.fork !== nx.fork.id) continue;
        boards++;
        ok(e.no === nx.no && e.board.no === nx.no && e.title === nx.title, `Tafel ${e.texts[0]} [${e.no}] zur Ausfahrt ${nx.title} [${nx.no}]`);
      }
      // OMI nennt Nummer und Namen wie die Tafel
      if (nx.kind === 'ausfahrt') {
        calls++;
        ok(exitLine(nx).includes(nx.no + ' ' + nx.name), `OMI: „${exitLine(nx)}“ ohne „${nx.no} ${nx.name}“`);
      }
      // die Ansage einer Ausfahrt, die die Route nimmt, zeigt dieselbe Nummer wie ihre Tafel
      const ins = nav.instruction();
      if (ins.turn === 'exit' && ins.fork && !ins.fork.forced) ok(ins.no === trip.signs(ins.fork).no && ins.no >= 1, `Ansage ${ins.head}: Nummer ${ins.no}`);
    }
  }
  ok(boards >= 20 && calls >= 20, `zu wenig geprüft: ${boards} Tafeln, ${calls} Sätze`);
  // Bleibt die Route geradeaus, nennt OMI die Autobahn, die dort weitergeht: „Wir bleiben auf der A5“ nur, wenn es die ist,
  // auf der der Wagen schon fährt, sonst „Geradeaus weiter auf die A7“ (Code-Audit 11 R72-A4, 24.12.2026: Am Hattenbacher
  // Dreieck blieb OMI auf der A7, da fuhr der Wagen noch auf der A5). An jeder Gabelung der Karte.
  const geradeaus = { bleibt: 0, wechselt: 0 };
  for (let de = 0; de < G.edges.length * 2; de++) {
    const stay = G.deKind(de) === 'ab' ? G.straight(de) : -1;
    if (stay < 0) continue;
    const fork = { de, node: G.deTo(de), stay, forced: false, s: 1000 };
    const satz = exitLine(Trip.prototype.nextExit.call({ section: { kind: 'ab' }, s: 0, cur: { sections: [{ s1: fork.s, fork }] }, planFor: () => 'stay' }));
    const hier = G.deRoad(de).label;
    const dort = G.deRoad(stay).label;
    geradeaus[hier === dort ? 'bleibt' : 'wechselt']++;
    ok(satz.endsWith(hier === dort ? ` Wir bleiben auf der ${dort}.` : ` Geradeaus weiter auf die ${dort}.`), `OMI auf der ${hier} vor ${G.nodeTitle(fork.node)}, geradeaus geht es auf der ${dort} weiter: „${satz}“`);
  }
  ok(geradeaus.bleibt > 1000 && geradeaus.wechselt > 100, `Gabelungen geradeaus: zu wenig geprüft ${JSON.stringify(geradeaus)}`);
  console.log(`2. Nummern der Ausfahrten: ${numbered} Anschlussstellen nummeriert (${erstes.size} Autobahnen je Land ab 1, ${laeufe.auf} Stücke aufwärts, ${laeufe.ab} rückwärts, ${laeufe.ring} Ring), ${boards} Tafeln und ${calls} OMI-Sätze mit derselben Nummer wie das Navi, ${geradeaus.wechselt} von ${geradeaus.bleibt + geradeaus.wechselt} Gabelungen geradeaus auf eine andere Autobahn`);
}

/** Ein Spiel ohne Grafik wie in tools/geld-test.mjs (Reise, Stream ohne Ende); chat sammelt den Chat, ui erweitert die UI. */
function newGame(seed, { ui = {}, world = {} } = {}) {
  const NONE = [];
  const noop = () => {};
  const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
  Math.random = rng(seed);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  const chat = [];
  const said = [];
  let ids = 0;
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (x) => x, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(), fx: loose(), audio: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    speech: loose({ say: (text, voice, o) => (said.push({ t: game.t, text, voice }), o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ chat: (m) => chat.push({ t: game.t, ...m }), ...ui }),
    pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null, ...world },
  });
  game.endless = true;
  game.start({ upgrades: {}, best: {} });
  return { game, trip, arrival, chat, said };
}

let stream12;

// --- 3. Winken nur zu vier Anlässen ---------------------------------------------------------------------------------
{
  // die Regel selbst
  const r = new WaveRule();
  ok(WAVE.why.join() === 'intro,gehsteig,chat,unfall', `Anlässe: ${WAVE.why.join()}`);
  for (const why of ['titel', 'ladestopp', 'abspann', 'spende', 'ziel', 'losfahren', 'start', 'wave', 'brunnen']) ok(r.ask(why, 100) === 0 && !r.may(why, 100), `winkt zu „${why}“`);
  ok(r.ask('intro', 0) === 1 && r.ask('intro', 60) === 0 && r.ask('intro', 600) === 0, 'Intro: genau einmal je Stream');
  ok(r.ask('gehsteig', 10, 'A') === 0, 'Fußgänger 10 s nach dem Intro-Gruß');
  ok(r.ask('gehsteig', WAVE.cool, 'A') === 1 && r.ask('gehsteig', WAVE.cool + 20, 'B') === 0 && r.ask('gehsteig', 2 * WAVE.cool, 'B') === 1, `Fußgänger: höchstens alle ${WAVE.cool} s`);
  ok(r.ask('gehsteig', 4 * WAVE.cool, 'B') === 0 && r.ask('gehsteig', 4 * WAVE.cool, 'C') === 1, 'Fußgänger: einmal je Ortsdurchfahrt');
  const t0 = 4 * WAVE.cool;
  const kc = r.ask('chat', t0 + 1);
  const ku = r.ask('unfall', t0 + 2);
  ok(kc === 1 && ku === WAVE.small && ku > 0.5 && ku < 1, `Chat ${kc}, Unfall ${ku} (klein und verlegen)`);
  ok(r.ask('unfall', t0 + 2 + WAVE.crashCool - 1) === 0 && r.ask('unfall', t0 + 2 + WAVE.crashCool) === WAVE.small, `Unfall: höchstens alle ${WAVE.crashCool} s`);
  ok(r.ask('gehsteig', t0 + 10, 'D') === 0, 'Fußgänger gleich nach dem Gruß an den Chat');
  r.reset();
  ok(r.may('intro', 0) && r.ask('gehsteig', 0, 'A') === 1, 'neuer Stream: Intro wieder offen, Fußgänger frei');
  ok(WAVE.slow <= 30 / 3.6 + 1e-9 && WAVE.cool >= 90 && WAVE.chat[0] >= 360 && WAVE.chat[1] <= 600 && WAVE.crashCool >= 60, `Grenzen: ${(WAVE.slow * 3.6).toFixed(0)} km/h, ${WAVE.cool} s, Chat ${WAVE.chat.join('–')} s, Rempler ${WAVE.crashCool} s`);

  // wer gilt als Mensch am Gehweg
  const u = 100;
  const R = STREET.curbR + STREET.strip + 1;
  const Lx = STREET.curbL - STREET.strip - 1;
  // (Blick zur Straße: links ry = π/2, rechts −π/2 wie layout.js toRoad; entlang des Gehwegs 0 oder π)
  const at = (name, x, d, ry = x < STREET.lane ? Math.PI / 2 : -Math.PI / 2) => ({ name, x, y: 0, z: -(u + d), ry });
  ok(pedestrianAhead([at('frau_wave', Lx, 20)], u)?.side === -1, 'Frau links am Gehweg nah am Bordstein, schaut zur Straße, 20 m voraus');
  ok(pedestrianAhead([at('opa_stand', Lx, 12)], u)?.side === -1, 'Opa links am Gehweg, 12 m voraus');
  ok(!pedestrianAhead([at('frau_wave', R, 20)], u), 'rechts (nicht seine Seite)');
  ok(!pedestrianAhead([at('opa_walk', Lx, 12, 0)], u) && !pedestrianAhead([at('opa_walk', Lx, 12, Math.PI)], u) && !pedestrianAhead([at('frau_wave', Lx, 12, -Math.PI / 2)], u), 'geht den Gehweg entlang oder dreht der Straße den Rücken zu');
  ok(!pedestrianAhead([at('frau_wave', STREET.curbL - STREET.kerb - WAVE.kerb - 0.3, 12)], u), 'hinten an der Hauswand');
  ok(!pedestrianAhead([at('frau_wave', Lx, 45)], u) && !pedestrianAhead([at('frau_wave', Lx, 3)], u) && !pedestrianAhead([at('frau_wave', Lx, -8)], u), 'zu weit, zu nah oder schon vorbei');
  ok(!pedestrianAhead([at('kind_wave', 26, 15)], u) && !pedestrianAhead([at('mann_stand', STREET.lane, 15)], u), 'auf dem Platz oder auf der Fahrbahn');
  ok(!pedestrianAhead([at('bench', Lx, 15), at('dog', Lx, 16), at('streetTree', Lx, 17)], u), 'Bank, Hund, Baum');
  ok(pedestrianAhead([at('mann_wave', Lx, 25), at('oma_stand', Lx, 9)], u)?.name === 'oma_stand', 'der nächste zuerst');

  // echte Orte aus dem Stadtbaukasten: einmal im Schritttempo (25 km/h) hindurch, einmal mit Stadttempo (50 km/h)
  if (!globalThis.document) {
    const ctx = new Proxy({}, {
      get(t, k) {
        if (k === 'measureText') return (x) => ({ width: String(x).length * 10 });
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
        if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
        if (k in t) return t[k];
        return () => {};
      },
      set(t, k, v) {
        t[k] = v;
        return true;
      },
    });
    globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
  }
  const { W } = await import('../src/curve.js');
  const { createCityKit } = await import('../src/world/kit/city.js');
  const city = createCityKit(W);
  const towns = G.places.filter((pl) => pl.pop > 20000).slice(0, 24);
  let slowWaves = 0;
  let slowTowns = 0;
  let fastWaves = 0;
  let people = 0;
  let minGap = Infinity;
  for (const [i, pl] of towns.entries()) {
    const size = ['klein', 'stadt', 'gross'][i % 3];
    const plan = city.planTown(pl, { size, seed: 7 + i });
    people += plan.items.filter((it) => /_(walk|wave|stand)$/.test(it.name)).length;
    for (const kmh of [25, 50]) {
      const rule = new WaveRule();
      rule.ask('intro', -100);
      const v = kmh / 3.6;
      let n = 0;
      let last = -Infinity;
      // zweimal hintereinander durch denselben Ort (zwei Durchfahrten, wie nach einer Wende)
      for (const pass of ['hin', 'nochmal']) {
        for (let t = pass === 'hin' ? 0 : 1000, uu = 0; uu < TOWN_LEN[size]; t += 0.25, uu += v * 0.25) {
          const who = walkerToWave(rule, t, v, plan.items, uu, pass);
          if (!who || !rule.ask('gehsteig', t, pass)) continue;
          const d = -who.z - uu;
          const it = plan.items.find((x) => x.name === who.name && x.x === who.x && x.z === who.z);
          ok(d >= WAVE.near[0] && d <= WAVE.near[1] && who.side === WAVE.side && STREET.curbL - who.x <= WAVE.kerb && Math.sin(it.ry) >= WAVE.face, `${pl.name}: winkt ${who.name} in ${d.toFixed(1)} m (x ${who.x}, ry ${it.ry.toFixed(2)})`);
          if (kmh === 25) {
            slowWaves++;
            n++;
            minGap = Math.min(minGap, t - last);
            last = t;
          } else fastWaves++;
        }
      }
      if (kmh === 25) {
        ok(n <= 2, `${pl.name}: ${n} Grüße in zwei Durchfahrten`);
        if (n) slowTowns++;
      }
    }
  }
  ok(slowTowns >= towns.length / 3 && minGap >= WAVE.cool, `im Schritttempo durch ${towns.length} Orte (je zweimal): ${slowWaves} Grüße in ${slowTowns} Orten, kürzester Abstand ${minGap.toFixed(1)} s`);
  ok(fastWaves === 0, `mit 50 km/h durch den Ort: ${fastWaves} Grüße`);

  // im Spiel: „Wink mal!“ im Chat, dann winkt er; nach einem Rempler ein kleiner Gruß; sonst nie
  const { game, trip, arrival, chat, said } = newGame(31);
  stream12 = said;
  const waves = [];
  game.onMood = (name, k, o) => {
    if (name === 'wave') waves.push({ t: game.t, k, o });
  };
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.lawful = true;
  const lim = {};
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  let crashT = -1;
  for (let i = 0; i < Math.round(720 / DT) && !game.over; i++) {
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const want = autoTarget(trip);
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    ctl.throttle = p.speed < Math.min(lim.vmax, 120 / 3.6) - 0.5 ? 1 : 0;
    game.offAutobahn = trip.section.kind !== 'ab';
    game.update(DT, ctl, camera);
    p.battery = 100;
    // nach fünf Minuten ein Rempler von hinten auf ein langsames Auto
    if (crashT < 0 && game.t > 300 && !game.tv && !game.charging) {
      crashT = game.t;
      game.onCrash({ type: 'crash', car: { s: p.s + 4.6, len: 4.4, speed: p.speed - 4, behavior: 'normal' }, ds: 4.6, lonOverlap: 0.4, latOverlap: 1.5 });
    }
    const evs = trip.update(p.s, p.x);
    for (const e of evs) game.onTrip(e);
    const rest = arrival.update(trip, evs, p.speed);
    if (rest) game.onTrip(rest);
  }
  // (er winkt WAVE.chatDelay Sekunden nach der Bitte: Eine ganz am Ende der zwölf Minuten zählt nicht)
  const asks = chat.filter((m) => CHAT.winkMal.includes(m.text) && m.t < game.t - WAVE.chatDelay - DT);
  const chatWaves = waves.filter((w) => w.k === 1);
  const crashWaves = waves.filter((w) => w.k < 1);
  ok(asks.length >= 1 && chatWaves.length === asks.length && asks.every((m, i) => !i || m.t - asks[i - 1].t >= WAVE.chat[0]), `12 Minuten Stream: ${asks.length}× „Wink mal!“, ${chatWaves.length} Grüße`);
  for (const w of chatWaves) ok(asks.some((m) => Math.abs(w.t - m.t - WAVE.chatDelay) < 0.05), `Gruß bei ${w.t.toFixed(1)} s ohne „Wink mal!“ ${WAVE.chatDelay} s vorher`);
  ok(crashT > 0 && crashWaves.length === 1 && Math.abs(crashWaves[0].t - crashT - WAVE.afterCrash) < 0.05 && crashWaves[0].k === WAVE.small, `Rempler bei ${crashT.toFixed(1)} s: ${crashWaves.map((w) => w.t.toFixed(1) + ' s Stärke ' + w.k).join(', ') || 'kein Gruß'}`);
  ok(waves.length === chatWaves.length + crashWaves.length, `weitere Grüße: ${waves.length - chatWaves.length - crashWaves.length}`);

  // kein anderer Weg im Code: winken nur über die Regel
  const main = mainSource();
  const gameSrc = gameSource();
  const reasons = [...main.matchAll(/waveAt\('(\w+)'/g), ...gameSrc.matchAll(/waveAt\('(\w+)'/g), ...main.matchAll(/waves\.ask\('(\w+)'/g)].map((m) => m[1]);
  ok(reasons.length >= 5 && reasons.every((x) => WAVE.why.includes(x)), `Anlässe im Code: ${reasons.join(', ')}`);
  ok((gameSrc.match(/onMood\('wave'/g) || []).length === 1 && !/adamMood\('wave'/.test(main), 'winken nur über Game.waveAt');
  ok((main.match(/adamWave = /g) || []).length === 2 && main.includes('adamWave = c.wave;'), 'äußeres Winken nur in der Startszene (Intro)');
  ok(!/wave:/.test(main.slice(main.indexOf('function stopPlace'), main.indexOf('function stopPlace') + 3000)), 'Ladestopp: kein Winken');
  console.log(`3. Winken: im Schritttempo ${slowWaves} Grüße an Fußgänger in ${slowTowns} von ${towns.length} Orten (je zweimal durch, ${people} Menschen, kürzester Abstand ${minGap.toFixed(0)} s, mit 50 km/h ${fastWaves}), im Stream ${asks.length}× „Wink mal!“ → ${chatWaves.length} Grüße, Rempler → ${crashWaves.length} kleiner Gruß`);
}

// --- 4. BrunnenTV lässt sich nicht überspringen ------------------------------------------------------------------------
{
  const src = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const main = mainSource();
  ok(TV.skip === undefined && typeof Game.prototype.skipBrunnenTV === 'undefined', 'BrunnenTV: TV.skip oder Game.skipBrunnenTV gibt es noch');
  ok(TV.end >= 12 && TV.end <= 20, `Folge dauert ${TV.end} s (gewünscht etwa 12–20 s)`);
  ok(!/sceneSkip\(tvRun/.test(main) && !/tvRun\.skipT/.test(main), 'main.js: Tasten oder Gamepad überspringen die Folge');
  const at = main.indexOf("domElement.addEventListener('pointerdown'");
  const tap = main.slice(at, at + 160);
  // (seit der Testfahrt vom 11.12.2026 auch den Ladestopp nicht mehr, seit 16.12.2026 auch die Startszene nicht)
  ok((at < 0 || (!tap.includes('stopRun') && !tap.includes('tvRun'))) && !/sceneSkip\(stopRun/.test(main), `main.js: ein Tipp aufs Bild überspringt die Folge oder den Ladestopp (${at < 0 ? 'kein Tipp-Hörer' : tap.split('\n')[1]})`);
  // kein Text, kein Tipp, keine Taste spricht mehr vom Überspringen der Folge (Startszene und Ladestopp schon)
  const texts = ['ui/controls.js', 'ui/first-tips.js', 'ui/drive-hint.js', 'ui/menus.js', 'data.js', 'world/xxl/brunnentv.js'].map((f) => [f, src(f)]);
  for (const [f, t] of texts) ok(!/BrunnenTV[^'`\n]{0,40}(überspring|skip)|(überspring|skip)[^'`\n]{0,40}BrunnenTV/i.test(t.replace(/^\s*(\/\/|\*).*$/gm, '')), `${f}: Text über das Überspringen von BrunnenTV`);
  ok(!/id: 'skip'|überspring/i.test(src('ui/controls.js').replace(/^\s*(\/\/|\*).*$/gm, '')), 'Steuerung: „Szene überspringen“ steht wieder drin (keine Szene lässt sich überspringen, 16.12.2026)');
  ok(!/anyKey|take\('confirm'\)/.test(src('scenes/start.js')), 'start.js: eine Taste überspringt die Startszene');
  // eine Folge am Ziel, während der Spieler alles drückt, was die Steuerung hergibt: Sie läuft bis TV.end
  for (const way of [false, true]) {
    const log = [];
    const { game } = newGame(77, { ui: { brunnenTV: (n) => log.push({ t: game.t, n }) } });
    const nv = game.navi;
    const target = nv.targets.find((t) => t.name === 'Würzburg') || nv.targets[0];
    nv.stop(target.place);
    if (way) game.startBrunnenTV({ place: target.place, name: target.name }, null, { way: true });
    else {
      game.halt = { sec: { kind: 'stadt', place: target.place, s0: 0, s1: 800, spotS: 480 }, still: 0 };
      game.arriveAtFountain();
    }
    ok(!!game.tv, `${way ? 'unterwegs' : 'am Ziel'}: keine Folge`);
    const t0 = game.t;
    const all = { steer: 1, throttle: 1, brake: 0, reverse: true, horn: true, wiper: true, megafon: true, ladestopp: true, brunnen: true, device: 'keyboard', kappa: 0, grade: 0 };
    const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
    let end = -1;
    for (let i = 0; i < 30 * 30 && end < 0; i++) {
      game.player.speed = 0;
      game.update(DT, all, camera);
      if (!game.tv) end = game.t - t0;
    }
    ok(Math.abs(end - TV.end) < 2.5 * DT, `${way ? 'unterwegs' : 'am Ziel'}: Folge endet nach ${end.toFixed(2)} s statt ${TV.end} s`);
    ok(log.length >= 2 && log[0].n > 0 && log[log.length - 1].n === 0, `${way ? 'unterwegs' : 'am Ziel'}: Bauchbinde ${log.map((e) => e.n).join(' → ')}`);
  }
  console.log(`4. BrunnenTV: ${TV.end} s am Stück, am Ziel und unterwegs, auch wenn der Spieler alles drückt; kein Weg zum Überspringen (Tasten, Tipp aufs Bild, Gamepad, Texte)`);
}

// --- 5. Zwei Stimmen im Sprachstudio -------------------------------------------------------------------------------
{
  const de = (names) => names.map((name) => ({ name, lang: 'de-DE' }));
  const SETS = {
    'Edge (Windows, natürliche Stimmen)': ['Microsoft Katja Online (Natural) - German (Germany)', 'Microsoft Conrad Online (Natural) - German (Germany)', 'Microsoft Amala Online (Natural) - German (Germany)', 'Microsoft Killian Online (Natural) - German (Germany)', 'Microsoft Seraphina Online (Natural) - German (Germany)', 'Microsoft Florian Online (Natural) - German (Germany)'],
    'Windows': ['Microsoft Hedda - German (Germany)', 'Microsoft Katja - German (Germany)', 'Microsoft Stefan - German (Germany)'],
    macOS: ['Anna', 'Markus', 'Petra', 'Yannick', 'Helena', 'Viktor'],
    'Chrome (Google)': ['Google Deutsch', 'Anna'],
    'Android': ['Deutsch (Deutschland) female 1', 'Deutsch (Deutschland) male 1', 'Deutsch (Deutschland) female 2', 'Deutsch (Deutschland) male 2'],
    // (Code-Audit 11 R42-T1: Martin ist die Männerstimme von iPhone, iPad und Mac – mit ihm sprach BrunnenTV mit Helena)
    'iPhone (Anna, Helena, Martin)': ['Anna', 'Helena', 'Martin'],
    'macOS (Anna, Helena, Martin, Petra)': ['Anna', 'Helena', 'Martin', 'Petra'],
    'Windows Österreich': ['Microsoft Hedda - German (Germany)', 'Microsoft Katja - German (Germany)', 'Microsoft Michael - German (Austria)'],
    'ChromeOS': ['Chrome OS Deutsch 1', 'Chrome OS Deutsch 2', 'Chrome OS Deutsch 3', 'Chrome OS Deutsch 4'],
    // (Code-Audit 11 R43-D1: zwei Männerstimmen neben Frauen – die Stadtpolizei nimmt die zweite)
    'macOS (Anna, Helena, Markus, Martin)': ['Anna', 'Helena', 'Markus', 'Martin'],
    'Windows Deutschland, Österreich, Schweiz': ['Microsoft Hedda - German (Germany)', 'Microsoft Katja - German (Germany)', 'Microsoft Stefan - German (Germany)', 'Microsoft Michael - German (Austria)', 'Microsoft Karsten - German (Switzerland)'],
    'nur Frauenstimmen': ['Anna', 'Petra', 'Helena'],
    'eine Stimme': ['Anna'],
  };
  // Die deutschen Stimmen mit ihrem Geschlecht, wie sie Browser und Geräte melden (Stimmenliste von Readium Speech,
  // json/de.json, Stand 20.12.2026: Namen und altNames). Jede wird erkannt: eine Männerstimme ist die von BrunnenTV, eine
  // Frauenstimme die Studio-Frau. (Code-Audit 11 R42-T1: Martin, Michael, Karsten, Jan und die Männerstimmen von ChromeOS
  // und Android fehlten – auf dem iPhone mit Anna, Helena und Martin sprach BrunnenTV mit Helena.)
  const STIMMEN = {
    m: ['Microsoft FlorianMultilingual Online (Natural) - German (Germany)', 'Microsoft Conrad Online (Natural) - German (Germany)', 'Microsoft Killian Online (Natural) - German (Germany)', 'Microsoft Jonas Online (Natural) - German (Austria)', 'Microsoft Jan Online (Natural) - German (Switzerland)', 'Markus', 'Viktor', 'Yannick', 'Martin', 'Microsoft Stefan - German (Germany)', 'Microsoft Michael - German (Austria)', 'Microsoft Karsten - German (Switzerland)', 'Chrome OS Deutsch 3', 'Chrome OS Deutsch 4', 'Android Speech Recognition and Synthesis from Google de-de-x-deb-network', 'Android Speech Recognition and Synthesis from Google de-de-x-deb-local', 'Android Speech Recognition and Synthesis from Google de-de-x-deg-network', 'Android Speech Recognition and Synthesis from Google de-de-x-deg-local'],
    f: ['Microsoft SeraphinaMultilingual Online (Natural) - German (Germany)', 'Microsoft Amala Online (Natural) - German (Germany)', 'Microsoft Katja Online (Natural) - German (Germany)', 'Microsoft Ingrid Online (Natural) - German (Austria)', 'Microsoft Leni Online (Natural) - German (Switzerland)', 'Google Deutsch', 'Petra', 'Anna', 'Helena', 'Microsoft Hedda - German (Germany)', 'Microsoft Katja - German (Germany)', 'Chrome OS Deutsch 1', 'Chrome OS Deutsch 2', 'Android Speech Recognition and Synthesis from Google de-de-x-dea-network', 'Android Speech Recognition and Synthesis from Google de-de-x-dea-local', 'Android Speech Recognition and Synthesis from Google de-DE-language', 'Android Speech Recognition and Synthesis from Google de-de-x-nfh-network', 'Android Speech Recognition and Synthesis from Google de-de-x-nfh-local', 'Chrome OS Deutsch 1'],
  };
  {
    const de1 = (name) => ({ name, lang: 'de-DE' });
    const falsch = [];
    for (const name of STIMMEN.m) {
      // neben OMI eine Frauenstimme: BrunnenTV nimmt die Männerstimme
      const sp = new Speech();
      sp.voices = ['Anna', 'Helena', name].map(de1);
      if (sp.pickVoice('adam').name !== name) falsch.push(`${name}: BrunnenTV spricht mit ${sp.pickVoice('adam').name}`);
    }
    for (const name of STIMMEN.f) {
      // OMI, BrunnenTV (Markus) und eine Männerstimme: Die Studio-Frau ist die Frauenstimme, keine Männerstimme
      const sp = new Speech();
      // (OMI nimmt Google Deutsch vor Anna, VOICES board: Die Stimme daneben ist die, die sie vor dieser nimmt)
      const omi = name === 'Google Deutsch' || name === 'Anna' ? 'Hedda' : 'Anna';
      sp.voices = [omi, 'Markus', 'Yannick', name].map(de1);
      if (sp.pickVoice('board').name === name) sp.voices = ['Google Deutsch', 'Markus', 'Yannick', name].map(de1);
      const st = sp.studioVoices();
      if (st.f.name !== name || st.m.name !== 'Yannick') falsch.push(`${name}: Studio-Frau ${st.f.name}, Studio-Mann ${st.m.name}`);
    }
    // die Stadtpolizei spricht mit einer Männerstimme, wo neben BrunnenTV eine frei ist (VOICES.stadtpolizei, speech.js;
    // Code-Audit 11 R43-D1: Ihre Liste kannte nur sechs Namen – mit Martin, Michael, Karsten, Jan, Jonas, Viktor, den
    // Männerstimmen von ChromeOS und Android sprach sie mit einer Frauenstimme). BrunnenTV nimmt Conrad (DEEP_MALE vorn).
    const conrad = STIMMEN.m.find((n) => /Conrad/.test(n));
    for (const name of STIMMEN.m.filter((n) => n !== conrad)) {
      const sp = new Speech();
      sp.voices = ['Anna', 'Helena', conrad, 'Petra', name].map(de1);
      const v = sp.pickVoice('stadtpolizei');
      if (v.name !== name) falsch.push(`${name}: Die Stadtpolizei spricht mit ${v.name}, BrunnenTV mit ${sp.pickVoice('adam').name}`);
    }
    ok(!falsch.length, `Stimmen falsch erkannt (Männer- oder Frauenstimme):\n    ${falsch.join('\n    ')}`);
  }
  const male = (v) => STIMMEN.m.includes(v.name) || /\bmale\b/i.test(v.name);
  const rows = [];
  for (const [dev, names] of Object.entries(SETS)) {
    const sp = new Speech();
    sp.voices = de(names);
    const omi = sp.pickVoice('board');
    const adam = sp.pickVoice('adam');
    const st = sp.studioVoices();
    const f = sp.pickVoice('sprachstudio');
    const m = sp.pickVoice('sprachstudioM');
    const pf = sp.pitchFor('sprachstudio');
    const pm = sp.pitchFor('sprachstudioM');
    ok(f === st.f && m === st.m && f && m, `${dev}: Studio-Stimmen ${f && f.name} / ${m && m.name}`);
    // zwei Rollen, die man auseinanderhört: zwei Stimmen, oder eine Stimme deutlich höher und tiefer
    ok(f !== m || pf - pm >= 0.25, `${dev}: Frau und Mann klingen gleich (${f.name} ${pf} / ${m.name} ${pm})`);
    // OMI und Mini Adam bleiben eigene Stimmen: andere Stimme oder deutlich andere Tonhöhe
    for (const [who, v, p] of [['OMI', omi, VOICES.board.pitch], ['Mini Adam', adam, VOICES.adam.pitch]]) {
      for (const [role, sv, sp2] of [['Frau', f, pf], ['Mann', m, pm]]) ok(sv !== v || Math.abs(sp2 - p) >= 0.15, `${dev}: Studio-${role} klingt wie ${who} (${sv.name} ${sp2} / ${v.name} ${p})`);
    }
    // gibt es genug Stimmen, bekommt jeder seine eigene; die Frau ist keine Männerstimme, der Mann eine, wo es eine gibt
    // BrunnenTV hat seine Stimme für sich (Besitzer, 08.12.2026): niemand sonst spricht mit ihr, solange es eine
    // andere als OMIs und ihre gibt – und sie ist die tiefste Männerstimme (DEEP_MALE), wo es eine gibt
    const others = ['sprachstudio', 'sprachstudioM', 'william', 'kevin', 'kassandra', 'weronika', 'karla', 'board'];
    if (sp.voices.some((v) => v !== omi && v !== adam)) for (const k of others) ok(sp.pickVoice(k) !== adam, `${dev}: ${k} spricht mit der Stimme von BrunnenTV (${adam.name})`);
    ok(sp.pickVoice('brunnen') === adam && sp.pickVoice('schoennbrun') === adam, `${dev}: Ruf oder Herr Schönnbrun mit anderer Stimme als Mini Adam`);
    if (sp.voices.some((v) => male(v) && v !== omi)) ok(male(adam), `${dev}: BrunnenTV ohne Männerstimme (${adam.name})`);
    const males = sp.voices.filter((v) => male(v) && v !== omi && v !== adam);
    if (names.length >= 4) ok(new Set([omi, adam, f, m]).size === 4, `${dev}: OMI ${omi.name}, Mini Adam ${adam.name}, Studio ${f.name} / ${m.name}`);
    ok(!male(f) || sp.voices.every(male), `${dev}: Studio-Frau ist ${f.name}`);
    if (males.length) ok(male(m) && pm === VOICES.sprachstudioM.pitch, `${dev}: Studio-Mann ist ${m.name} (${pm})`);
    if (males.length) ok(male(sp.pickVoice('stadtpolizei')), `${dev}: Die Stadtpolizei spricht mit ${sp.pickVoice('stadtpolizei').name}, frei wäre ${males.map((v) => v.name).join(', ')}`);
    rows.push(`${dev}: OMI ${omi.name.replace(/Microsoft | Online \(Natural\) - German \(Germany\)| - German \(Germany\)/g, '')}, Mini Adam ${adam.name.replace(/Microsoft | Online \(Natural\) - German \(Germany\)| - German \(Germany\)/g, '')}, Studio ${[f, m].map((v, i) => v.name.replace(/Microsoft | Online \(Natural\) - German \(Germany\)| - German \(Germany\)/g, '') + ' ' + [pf, pm][i]).join(' / ')}`);
  }
  // im Stream: die Sätze des Studios wechseln Frau und Mann ab, der Untertitel bleibt „Sprachstudio“
  const studio = stream12.filter((x) => /^sprachstudio/.test(x.voice));
  ok(studio.length >= 6, `12 Minuten Stream: nur ${studio.length} Sätze des Studios`);
  ok(studio.every((x, i) => x.voice === (i % 2 ? 'sprachstudioM' : 'sprachstudio')), `Wechsel Frau/Mann: ${studio.map((x) => (x.voice === 'sprachstudio' ? 'F' : 'M')).join('')}`);
  ok(VOICES.sprachstudio.label === 'Sprachstudio' && VOICES.sprachstudioM.label === 'Sprachstudio', 'Untertitel des Studios heißt anders');
  console.log(`5. Sprachstudio mit zwei Stimmen (im Stream ${studio.length} Sätze, Frau und Mann im Wechsel):\n  ${rows.join('\n  ')}`);
}

// --- 6. Tacho und Navi-Karte in der Drohnenansicht ----------------------------------------------------------------
{
  const S = await import('../src/ui/sicht.js');
  const { DroneHud, TACHO_SRC, MAP_SRC } = await import('../src/ui/drone-hud.js');
  const { CenterScreen, SCREEN_PX } = await import('../src/cockpit/screen.js');
  // Desktop, Laptop, breite niedrige Fenster, Handys quer und hochkant, Tablets hochkant und quer
  const FORMATS = [
    [1920, 1080, false], [1280, 720, false], [1366, 768, false], [1920, 600, false], [1024, 600, false], [844, 390, false],
    [844, 390, true], [667, 375, true], [932, 430, true], [390, 844, true], [360, 780, true], [768, 1024, true],
    [820, 1180, true], [1024, 768, true], [1180, 820, true],
  ];
  const rows = [];
  for (const [w, h, touch] of FORMATS) {
    const name = `${w}×${h}${touch ? ' Touch' : ''}`;
    const r = S.droneHud(w, h, { touch });
    const box = { left: r.left, top: r.top, right: r.left + r.width, bottom: r.top + r.height };
    ok(r.width > 40 && r.height > 40 && Number.isInteger(r.height), `${name}: kein Platz für Tacho und Karte (${r.width} × ${r.height})`);
    ok(!S.overlap(box, S.freeView(w, h, { touch })), `${name}: Tacho und Karte in der freien Sicht`);
    ok(!S.overlap(box, S.droneCar(w, h)), `${name}: Tacho und Karte auf dem eigenen Wagen`);
    ok(box.left >= 0 && box.top >= 0 && box.right <= w && box.bottom <= h, `${name}: außerhalb des Fensters`);
    // am Rand: rechts in der Spalte des Chats, so breit wie er
    ok(Math.abs(box.right - (w - 14)) <= 1 && Math.abs(r.width - S.chatWidth(w, h)) <= 1, `${name}: nicht in der Spalte des Chats`);
    if (r.chatTop != null) {
      // hochkant über dem Chat: Der rückt darunter und endet unten, wo er sonst endet (der Streifen oben bleibt)
      ok(r.top === 14 && r.chatTop >= box.bottom + 4 && Math.abs(r.chatTop + r.chatMax - S.chatBottom(h)) <= 1 && r.chatMax >= 60, `${name}: Chat unter dem Kärtchen (${r.chatTop} + ${r.chatMax})`);
    } else {
      ok(box.top >= S.chatBottom(h) + 8, `${name}: Kärtchen auf dem Chat`);
      ok(box.bottom <= (touch ? h - S.touchTop(w, h) - 4 : S.photoTop(w, h) - 4), `${name}: Kärtchen auf den Touch-Knöpfen oder dem Blitzerfoto`);
    }
    rows.push(`${name}: ${r.width}×${r.height} ${r.side ? 'nebeneinander' : 'untereinander'}${r.chatTop != null ? ', Chat darunter' : ''}`);
  }

  // die Ausschnitte: der Tacho im Feld des Wagens (Zahl, km/h, Tempolimit-Schild), das ganze Navi ohne Statusleiste
  // und Dock (Ansage, nächste Ausfahrt, Route, Ziel mit Entfernung und Ankunft)
  const [CW, CH] = SCREEN_PX;
  ok(TACHO_SRC.x >= 0 && TACHO_SRC.x + TACHO_SRC.w <= 372 && TACHO_SRC.x < 186 - 90 && TACHO_SRC.x + TACHO_SRC.w >= 314 + 38 && TACHO_SRC.y <= 196 - 76 && TACHO_SRC.y + TACHO_SRC.h >= 238, 'Tacho-Ausschnitt verfehlt Zahl, Einheit oder Schild');
  ok(MAP_SRC.x === 372 && MAP_SRC.x + MAP_SRC.w === CW && MAP_SRC.y === 44 && MAP_SRC.y + MAP_SRC.h === CH - 64, 'Navi-Ausschnitt');

  // das Kärtchen selbst, mit einem kleinen DOM-Ersatz
  const elem = (tag) => {
    const cls = new Set();
    const e = {
      tag, children: [], calls: [], width: 300, height: 150,
      style: { setProperty(k, v) { this[k] = v; } },
      classList: { toggle: (c, v) => (v ? cls.add(c) : cls.delete(c), !!v), contains: (c) => cls.has(c) },
      set className(v) { cls.clear(); for (const c of String(v).split(/\s+/)) if (c) cls.add(c); },
      appendChild(c) { this.children.push(c); return c; },
    };
    e.getContext = () => ({ clearRect() {}, drawImage: (...a) => e.calls.push(a) });
    return e;
  };
  const doc0 = globalThis.document;
  globalThis.document = { createElement: elem };
  const parent = elem('div');
  const hud = new DroneHud(parent);
  hud.place(S.droneHud(1280, 720), 2);
  const T = hud.tacho;
  const M = hud.map;
  ok(T.width === Math.round(parseFloat(T.style.width) * 2) && M.height === Math.round(parseFloat(M.style.height) * 2), 'Zeichenflächen in Gerätepixeln (DPR 2)');
  ok(!hud.el.classList.contains('side') && parseFloat(M.style.width) >= 280 && parseFloat(M.style.height) >= 200, `Laptop: Karte ${M.style.width} × ${M.style.height}`);
  const src = { id: 'Mittelbildschirm' };
  hud.copy(src);
  ok(!T.calls.length && !M.calls.length && !hud.el.classList.contains('on'), 'aus: nichts zu sehen, nichts herübergeholt');
  hud.show(true);
  hud.copy(src);
  const [a] = T.calls;
  const [b] = M.calls;
  ok(hud.el.classList.contains('on') && a && b && a[0] === src && b[0] === src, 'an: beide Ausschnitte herübergeholt');
  ok(a && a.slice(1, 5).join() === [TACHO_SRC.x, TACHO_SRC.y, TACHO_SRC.w, TACHO_SRC.h].join() && b && b.slice(1, 5).join() === [MAP_SRC.x, MAP_SRC.y, MAP_SRC.w, MAP_SRC.h].join(), 'die Ausschnitte des Mittelbildschirms');
  const inside = (c, q) => q[5] >= 0 && q[6] >= 0 && q[5] + q[7] <= c.width + 0.5 && q[6] + q[8] <= c.height + 0.5 && Math.abs(q[7] / q[8] - q[3] / q[4]) < 0.02;
  ok(a && b && inside(T, a) && inside(M, b), 'ganz zu sehen, unverzerrt');
  hud.place(S.droneHud(390, 844, { touch: true }), 3);
  ok(hud.el.classList.contains('side') && hud.el.classList.contains('over-chat') && parent.style['--dh-chat-top'] === '103px' && parent.style['--dh-chat-max'] === '91px', `Handy hochkant: nebeneinander, Chat darunter (${parent.style['--dh-chat-top']}, ${parent.style['--dh-chat-max']})`);
  hud.place(S.droneHud(844, 390, { touch: true }), 3);
  ok(hud.el.classList.contains('side') && !hud.el.classList.contains('over-chat'), 'Handy quer: nebeneinander unter dem Chat');
  hud.place(null);
  ok(!hud.on && !hud.el.classList.contains('on'), 'ohne Platz aus');
  globalThis.document = doc0;

  // der Mittelbildschirm: zeichnet in der Drohnenansicht für das Kärtchen weiter (ohne Hochladen), sonst wie bisher
  const fake = { acc: 0, spin: 0, live: false, hudOut: false, onDraw: null, upload: { needsUpdate: false }, drawn: 0, draw() { this.drawn++; } };
  const up = (visible) => CenterScreen.prototype.update.call(fake, 0.1, { nav: { visible } });
  let got = 0;
  up(false);
  ok(fake.drawn === 0 && !fake.upload.needsUpdate, 'ohne Cockpit und ohne Kärtchen ruht der Bildschirm');
  fake.onDraw = () => got++;
  fake.hudOut = true;
  up(false);
  ok(fake.drawn === 1 && got === 1 && !fake.upload.needsUpdate, 'Drohnenansicht: zeichnen und ans Kärtchen geben, nicht hochladen');
  fake.hudOut = false;
  up(true);
  ok(fake.drawn === 2 && got === 1 && fake.upload.needsUpdate, 'Cockpit: zeichnen und hochladen, das Kärtchen bekommt nichts');
  // den Zustand dafür baut main.js nur, wenn der Bildschirm in diesem Bild zeichnet (due): bei 60 Bildern je Sekunde
  // 15-mal im Cockpit, nie ohne Cockpit und Kärtchen; sonst bekommt update null und zählt nur die Zeit
  const scr = new CenterScreen();
  scr.draw = () => {};
  const second = (live, hudOut) => {
    scr.hudOut = hudOut;
    let built = 0;
    for (let i = 0; i < 60; i++) {
      const st = scr.due(1 / 60, live) ? (built++, { nav: { visible: live } }) : null;
      scr.update(1 / 60, st);
    }
    return built;
  };
  const builtCockpit = second(true, false);
  const builtHud = second(false, true);
  const builtNone = second(false, false);
  ok(builtCockpit >= 14 && builtCockpit <= 15 && builtHud >= 14 && builtHud <= 15 && builtNone === 0 && !scr.live, `Zustand des Mittelbildschirms je Sekunde: Cockpit ${builtCockpit}, Kärtchen ${builtHud}, ohne beides ${builtNone}`);
  ok(/const scr = game\.screenState && cockpit\.screen\.due\(dt, cockpitOn\) \? safeScreen\(\) : null;/.test(mainSource()), 'main.js baut den Zustand des Mittelbildschirms in jedem Bild');
  // in den Bildern dazwischen malt das Navi an seiner Karte weiter, aber nur, solange der Bildschirm zu sehen ist
  const dazwischen = (live, hudOut) => {
    let n = 0;
    CenterScreen.prototype.update.call({ acc: 0, spin: 0, live, hudOut, navi: { voraus: () => n++ } }, 1 / 60, null);
    return n;
  };
  ok(dazwischen(true, false) === 1 && dazwischen(false, true) === 1 && dazwischen(false, false) === 0, 'Navi-Karte zwischen zwei Zeichnungen: ruht im Cockpit oder arbeitet, wenn niemand sie sieht');

  // Was das Kärtchen aus dem Mittelbildschirm holt, zeigt nichts, was erst ein Bild aus dem Cockpit füllt (Code-Audit 11
  // R45-A1, 20.12.2026: In R malte der Bildschirm auch für das Kärtchen das ruhige Feld und den schwarzen Rahmen der
  // Rückfahrkamera über die Karte – deren Bild zeichnet aber nur das Cockpit, rearcam.js. In der Drohnenansicht war beim
  // Zurücksetzen am Brunnen 65 % der Navi-Karte ein leerer schwarzer Kasten.) Gezeichnet in einen Kontext, der jede
  // Fläche, jedes Bild und jede Schrift mit ihrem Umriss mitschreibt: Im Ausschnitt der Karte zeichnet der Bildschirm
  // ohne Cockpit in jedem Gang dasselbe wie in D; im Cockpit kommt in R der Rahmen der Kamera dazu.
  {
    const { Damage } = await import('../src/game/damage.js');
    const malt = (gear, live) => {
      const ops = [];
      let box = null;
      let fill = '';
      const pt = (x, y) => {
        box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y];
      };
      const ctx = new Proxy({}, {
        get(o, k) {
          if (k === 'fillStyle') return fill;
          if (k === 'beginPath') return () => void (box = null);
          if (k === 'moveTo' || k === 'lineTo') return (x, y) => pt(x, y);
          if (k === 'arcTo') return (x1, y1, x2, y2) => (pt(x1, y1), pt(x2, y2));
          if (k === 'quadraticCurveTo' || k === 'bezierCurveTo') return (...a) => { for (let i = 0; i + 1 < a.length; i += 2) pt(a[i], a[i + 1]); };
          if (k === 'rect' || k === 'roundRect') return (x, y, w, h) => (pt(x, y), pt(x + w, y + h));
          if (k === 'arc' || k === 'ellipse') return (x, y, r) => (pt(x - r, y - r), pt(x + r, y + r));
          if (k === 'fill') return () => box && ops.push(['fill', fill, ...box]);
          if (k === 'fillRect') return (x, y, w, h) => ops.push(['fillRect', fill, x, y, x + w, y + h]);
          if (k === 'drawImage') return (img, ...a) => ops.push(['drawImage', ...(a.length >= 8 ? a.slice(4, 8) : a.slice(0, 4))]);
          if (k === 'fillText') return (s, x, y) => ops.push(['fillText', String(s), x, y, x, y]);
          if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
          if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
          if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * (w || 1) * (h || 1)), width: w, height: h });
          return k in o ? o[k] : () => {};
        },
        set(o, k, v) {
          if (k === 'fillStyle') fill = typeof v === 'string' ? v : '[verlauf]';
          else o[k] = v;
          return true;
        },
      });
      const scr = Object.create(CenterScreen.prototype);
      Object.assign(scr, { ctx, live, hudOut: !live, spin: 1.2, step: 1 / 15, edges: [], navi: { draw() {} } });
      const dmg = new Damage(3);
      scr.draw({ dark: false, battery: 64, gear, speedKmh: 6, limit: 0, playerX: 9, leftLane: 0, cars: [], s: 0, clock: '12:00', temp: 17, funkloch: 0, wiperOn: false, heizung: false, damage: dmg, lowBattery: null, konfetti: false, trunk: 0, nav: { visible: live } });
      const M = MAP_SRC;
      return ops.filter((q) => q[0] === 'drawImage' ? true : q[q.length - 2] > M.x && q[q.length - 4] < M.x + M.w && q[q.length - 1] > M.y && q[q.length - 3] < M.y + M.h).map((q) => JSON.stringify(q));
    };
    const d = malt('D', false);
    for (const g of ['R', 'P', 'N']) {
      const x = malt(g, false);
      const neu = x.filter((q) => !d.includes(q));
      ok(neu.length === 0 && x.length === d.length, `Kärtchen der Drohne in ${g}: Der Bildschirm zeichnet über die Karte, was in D nicht dort steht: ${neu.slice(0, 3).join(' ')}`);
    }
    const imCockpit = malt('R', true).filter((q) => !malt('D', true).includes(q));
    ok(imCockpit.some((q) => q.includes('#0b0c0e')), 'Cockpit in R: kein Rahmen für das Bild der Rückfahrkamera');
  }

  // nur in der Drohnenansicht während der Fahrt (main.js), im Cockpit nie (style.css); HUD und Kärtchen nennen dieselbe Zahl
  const main = mainSource();
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
  const uiSrc = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8');
  ok(/const droneHudOn = state === 'drive' && view === 'drone' && !cockpitOn && !stopRun\.on && !tvRun\.on && !kgRun\.on && !mkRun\.on;/.test(main) && main.includes('ui.droneHud.show(droneHudOn);') && main.includes('cockpit.screen.hudOut = ui.droneHud.on;') && main.includes('cockpit.screen.onDraw = (c, navi) => ui.droneHud.copy(c, navi);'), 'main.js schaltet das Kärtchen nur in der Drohnenansicht ein');
  // (die Zahl bestimmt ui.js hudTacho; im Ausklang nach dem Stream das Tempo des Wagens: tools/ausklang-test.mjs)
  ok(main.includes('hudTacho(state, cockpit.screen, p.kmh)') && uiSrc.includes('screen.live || screen.hudOut ? screen.kmh : null'), 'HUD-Tempo und Tacho des Kärtchens aus demselben Bild');
  ok(/\.drone-hud \{ position: absolute; display: none;/.test(css) && css.includes('body.drone .drone-hud.on { display: flex; }') && (css.match(/drone-hud[^{]*\{[^}]*display: flex/g) || []).every((r) => r.startsWith('drone-hud.on') || r.includes('body.drone')), 'style.css: nur mit body.drone zu sehen');
  ok(uiSrc.includes('this.droneHud.place(droneHud(W, window.innerHeight, { touch: COARSE.matches, narrow }), window.devicePixelRatio || 1);'), 'ui.js legt das Kärtchen nach sicht.js');
  ok(!!S.HOMES.tacho && !!S.HOMES.karte, 'Plätze in HOMES');
  console.log(`6. Tacho und Navi-Karte in der Drohnenansicht (Ausschnitte des Mittelbildschirms, Spalte des Chats):\n  ${rows.join('\n  ')}`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
