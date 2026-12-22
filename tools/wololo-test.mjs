// Prüfstand Wololo (Michael, 07.12.2026: „Der Chat soll diesen … Sound triggern können – natürlich gegen Geld“):
// - die Aktion im Live-Bereich (data.js AKTIONEN): Preis wie die anderen Aktionen, kein Upgrade nötig, Quelle genannt
// - der Clip (audio.js WOLOLO): liegt in docs/audio/, spielt über das Abspielgerät von vorn, mit Gesamt × Effekte
//   (× WOLOLO.vol), ohne Geräusche oder mit Effekte 0 gar nicht
// - im echten Spiel: Auf einer Fahrt kauft der Chat Wololo, James dankt für »Wololo«, der Clip spielt einmal je Kauf,
//   danach bekehrt sich der Chat (CHAT.wololo), nie mitten in einer Folge
// node tools/wololo-test.mjs
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { readFileSync, statSync } from 'node:fs';
import { PerspectiveCamera } from 'three';
import { Trip, J } from '../src/game/trip.js';
import { Game } from '../src/game/game.js';
import { limitsFor, Arrival, AUTO } from '../src/world/xxl/plan.js';
import { AKTIONEN, CHAT } from '../src/data.js';
import { Audio, WOLOLO } from '../src/audio.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

// --- Die Aktion ------------------------------------------------------------------------------------------------------
const W = AKTIONEN.find((a) => a.id === 'wololo');
ok(!!W, 'Wololo fehlt in AKTIONEN');
if (W) {
  const others = AKTIONEN.filter((a) => a !== W).map((a) => a.price);
  ok(W.name === 'Wololo' && !W.needs, `Aktion ${JSON.stringify(W)}`);
  ok(W.price >= Math.min(...others) && W.price <= Math.max(...others), `Wololo kostet ${W.price} €, die anderen ${others.join('/')} €`);
}
const data = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
ok(data.includes('https://youtu.be/Prc_B7Q2AHw?t=1960'), 'Quelle des Wololo (Gamescom LAN) fehlt in data.js');
ok(Array.isArray(CHAT.wololo) && CHAT.wololo.length >= 4 && CHAT.wololo.every((l) => l.length <= 40), 'CHAT.wololo fehlt oder Zeilen zu lang');
// keine echte Marke im Spieltext (nur „Wololo“)
ok(![W?.name, ...(CHAT.wololo || [])].some((l) => /age of|empires|aoe/i.test(l || '')), 'Spieltext nennt das Spiel beim Namen');

// --- Der Clip --------------------------------------------------------------------------------------------------------
{
  const file = new URL('../docs/' + WOLOLO.url, import.meta.url);
  const st = statSync(file);
  ok(st.size > 1000 && st.size < 50000, `Clip ${st.size} Bytes`);
  const head = readFileSync(file).subarray(0, 3).toString('latin1');
  ok(head === 'ID3' || readFileSync(file)[0] === 0xff, 'Clip ist kein MP3');

  const made = [];
  const make = () => {
    const el = { played: 0, currentTime: 0.7, volume: 1, src: '', play() {
      this.played++;
      return Promise.resolve();
    } };
    made.push(el);
    return el;
  };
  const a = new Audio(make);
  a.volume = 0.8;
  a.effects = 0.5;
  ok(near(a.wololo(), 0.4 * WOLOLO.vol), 'Lautstärke ist nicht Gesamt × Effekte × vol');
  ok(made.length === 1 && made[0].src === WOLOLO.url && made[0].played === 1, 'Clip nicht gespielt');
  ok(near(made[0].volume, 0.4 * WOLOLO.vol) && made[0].currentTime === 0, 'Clip nicht von vorn oder falsch laut');
  made[0].currentTime = 1.2;
  a.effects = 1;
  a.wololo();
  ok(made.length === 1 && made[0].played === 2 && made[0].currentTime === 0 && near(made[0].volume, 0.8 * WOLOLO.vol), 'zweites Wololo nicht von vorn');
  a.effects = 0;
  ok(a.wololo() === 0 && made[0].played === 2, 'Effekte 0: Wololo spielt trotzdem');
  a.effects = 1;
  a.enabled = false;
  ok(a.wololo() === 0 && made[0].played === 2, 'ohne Geräusche: Wololo spielt trotzdem');
  // (kein Abspielgerät, etwa ohne Browser: nichts passiert, kein Fehler)
  const b = new Audio(() => {
    throw new Error('kein Browser');
  });
  ok(b.wololo() === 0, 'ohne Abspielgerät kein stiller Abbruch');
}

// --- Im Spiel --------------------------------------------------------------------------------------------------------
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

function drive(seed, minutes) {
  Math.random = mulberry32(seed);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const chat = [];
  const sounds = [];
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(),
    sky: loose(),
    rain: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    audio: loose({ wololo: () => (sounds.push({ t: game.t, tv: !!game.tv }), 0.8) }),
    speech: loose({ say: (t, v, o) => (o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ chat: (m) => chat.push({ t: game.t, ...m }) }),
    fx: loose(),
    pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.endless = true;
  game.stammSeed = seed;
  game.start({ upgrades: {}, best: {} });
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true;
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const DT = 1 / 30;
  for (let i = 0; i < (minutes * 60) / DT; i++) {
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
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 140 / 3.6);
    ctl.throttle = p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    game.offAutobahn = sec.kind !== 'ab';
    game.update(DT, ctl, camera);
    p.battery = 100;
    if (game.over) break;
    const evs = trip.update(p.s, p.x);
    for (const e of evs) game.onTrip(e);
    const rest = arrival.update(trip, evs, p.speed);
    if (rest) game.onTrip(rest);
  }
  return { game, chat, sounds };
}

{
  let bought = 0;
  let played = 0;
  let followed = 0;
  for (const seed of [11, 4242, 90001]) {
    const { game, chat, sounds } = drive(seed, 30);
    const kaeufe = chat.filter((m) => m.name === 'James' && /»Wololo«/.test(m.text));
    // (der Clip kommt kurz nach dem Kauf: Wer in den letzten zwei Sekunden der 30 Minuten kauft, hört ihn hier nicht mehr)
    const thanks = kaeufe.filter((m) => m.t < game.t - 2);
    bought += thanks.length;
    played += sounds.length;
    ok(sounds.length >= thanks.length && sounds.length <= kaeufe.length, `Saat ${seed}: ${kaeufe.length}× gekauft, ${sounds.length}× gespielt`);
    for (const th of thanks) {
      const s = sounds.find((x) => x.t > th.t && x.t < th.t + 2);
      ok(!!s, `Saat ${seed}: Wololo bei ${th.t.toFixed(1)} s gekauft, Clip kommt nicht`);
      if (s) ok(!s.tv, `Saat ${seed}: Wololo mitten in einer Folge`);
      if (chat.some((m) => m.t > th.t && m.t < th.t + 8 && CHAT.wololo.includes(m.text))) followed++;
    }
    ok((game.breakdown.Aktionen || 0) >= thanks.length * (W?.price || 0) - 1e-6, `Saat ${seed}: Aktionen nicht verbucht`);
  }
  ok(bought >= 2, `nur ${bought}× Wololo in drei Streams zu 30 min`);
  ok(followed >= Math.ceil(bought / 2), `Chat reagiert nur auf ${followed} von ${bought} Wololo`);
  console.log(`  ${bought}× Wololo gekauft, ${played}× gespielt, ${followed}× bekehrt sich der Chat`);
}

console.log(`wololo-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
