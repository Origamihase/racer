// Testlauf 4 (die Probefahrt des Besitzers vom 21.11.2026 abends), ohne Grafik: node tools/testlauf4-test.mjs
// 9. „Der Spielstart benötigt viel Zeit beim Laden“: Am unteren Rand des Ladebilds wächst eine Ladeanzeige in zehn
//    Stufen, bis der Titel steht (fließend zeichnete sie das ganze Ladebild in jedem Takt neu und kostete das erste
//    Bild Sekunden); die Shader der Welt und der Facecam werden für ihr Render-Ziel übersetzt (sonst übersetzt das erste
//    Bild alles noch einmal), die Fahrzeugnetze entstehen erst nach dem ersten Titelbild, und die Marken ma:… messen
//    jeden Abschnitt (Laden, Übersetzen, Module, Aufbau, Welt, Shader, erstes Bild, Start einer Fahrt). Geprüft an
//    index.html, style.css, build.mjs und main.js.
// 8. „Gegenverkehr außerhalb der Autobahn“: Auf Orts- und Landstraßen kommen in der Gegenspur Autos entgegen
//    (world/xxl/gegenverkehr.js), im Ort 40–50 km/h, draußen 70–95 km/h, ab und zu ein Transporter; nie auf der
//    Autobahn, an einer Brunneninsel links um sie herum (genauer: gegenverkehr-test), höchstens GEGEN.max zugleich. Wer
//    in seiner Spur bleibt, wird nie berührt; wer in der Gegenspur steht, vor dem halten sie an, und wer hineinfährt,
//    rempelt (ein Ereignis 'crash').
// 7. „Parkende Autos sollten kein aktives Rücklicht haben“: Die geparkten Autos am Straßenrand und in den Parks
//    (kit/street.js parkAuto, seit Paket B7 im Bauplan des Verkehrs) haben dunkle Rücklichter und graue Scheinwerfer,
//    nah wie fern; es leuchtet nur der fahrende Verkehr.
// 6. „Finger beim Winken ausstrecken“: Die winkende Hand ist offen – Handteller, vier gespreizte Finger und der Daumen
//    (Figur in Außenansicht und Facecam: adamSculpt.js armOpenL/R; Ich-Perspektive: hands.js openHandGeometry); sie
//    ersetzt den Fäustling nur beim Winken, für die Flasche gibt es einen eigenen Griff (prost-test). Geprüft an den
//    Netzen (Finger mit Lücken dazwischen, wo der Fäustling keine hat) und an der Umschaltung (miniAdam.js, cockpit.js).
// 5. Intro: „Wenn Mini Adam im Intro winkt, soll er ‚Partypeople‘ sagen (nicht ‚Hallo Partypeople‘)“ und (laden2, 21.11.
//    18:45 UTC) „Es sollte zuerst ‚Wir sind live‘ und danach ‚Partypeople‘ kommen“: Das Sprachstudio meldet den Stream,
//    dann sagt er „Partypeople!“ und winkt dabei (draußen in der Startszene, sonst in die Facecam), dann grüßt der Chat
//    zurück – je Stream genau einmal, in jedem Weg (ganze Szene, vom Prüfstand beendet, ohne Ladepark). Geprüft am Code aus
//    main.js (streamStart, Szene, Losfahren), ausgeführt mit einer Warteschlange wie speech.js und langsamen Stimmen.
// 4. „BrunnenTV macht die Zuschauer sehr glücklich“: Beim Ruf jeder Folge springt die Stimmung des Chats deutlich
//    (CHEER.brunnenTV), die Zuschauerzahl steigt sichtbar (oben links leuchtet sie, am Ende der Folge steht am Rand
//    „📈 BrunnenTV: +N Zuschauer“), die Zufriedenheit steigt (ZUFRIEDEN.tv), und der Chat feiert. Gemessen gegen
//    denselben Stream ohne diesen Schub (gleicher Zufall).
// 3. „Die Schäden werden nicht abgezogen“: Jeder Rempler kostet REPARATUR.bump, jeder Kratzer .mark – ganz, auch wenn die Kasse
//    dafür ins Minus geht, und auch über die drei gezeichneten Kratzer je Seite hinaus. Die Zeile der Runde am Rand hat
//    dafür eine eigene rote Zeile „Schäden −… € (N Rempler · M Kratzer)“, das Guthaben sinkt um genau so viel, und am
//    Ende bucht der Stream, was noch offen ist; die Abrechnung im Abspann führt „Schäden (N Rempler · M Kratzer)“ mit
//    dem Betrag, das Ergebnis des Streams steht mit Vorzeichen da (gerendert mit menus.js über einem kleinen DOM).
// 2. „Kein ‚Schöner Brunnen‘ bei BrunnenTV (auch mit Taste B)“: In jeder Folge – am Ziel und unterwegs – ruft Mini Adam
//    „Schöner Brunnen!“ genau zu seiner Zeit (TV.call) mit seiner tiefen Stimme, ganz und hörbar, und der Untertitel
//    »SCHÖÖÖÖÖÖÖNER BRUNNEN!!!!!« steht in dieser Zeit oben; der Chat ruft es nach. Geprüft mit der echten Sprachausgabe
//    (speech.js) über einer nachgebauten Web-Speech-API in Spielzeit: Stimmen 35 % langsamer als geschätzt, ein
//    speak() gleich nach cancel() geht verloren (wie in Chrome), dazu eine laufende Sprachdurchsage und ein langer Satz
//    OMIs vor der Folge und ein anderer Untertitel mitten im Ruf – und mit dem echten Untertitel-Stapel (ui.js).
// 1. „An der Tanke in der Stadt kann nicht geladen werden“: Ein Mensch am Steuer (kein braver Autopilot) fährt den echten
//    Stream von Erlensee nach Hanau und hält an der Ladesäule des Orts – mit Plan (Taste L) neben der Bucht, ohne Plan
//    neben der Bucht und ohne Plan ein Stück dahinter; mit Plan beginnt der Ladestopp von selbst, ohne Plan mit Taste L
//    (laden2: ein manuelles Triggern wie bei BrunnenTV mit B) – dieselbe Szene wie im Park, der Akku ist danach voll.
//    Hanaus Säule steht hinter dem Brunnen (parks.js postAt): erst der Brunnen, dann die Säule. Der Weg der Szene rollt
//    dafür ohne Sprung erst vor bis an den Haltepunkt und setzt dann rückwärts in die Bucht (charge.js stopPlan,
//    creepPath).
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { fmtNum } from '../src/util.js';
import { mainSource, gameSource } from './lib/main-source.mjs';
import { PerspectiveCamera } from 'three';
import { Trip, J } from '../src/game/trip.js';
import { findPlace } from '../src/map/graph.js';
import { Arrival, limitsFor, AUTO, POST_ZONE } from '../src/world/xxl/plan.js';
import { Game } from '../src/game/game.js';
import { POST, postName } from '../src/map/parks.js';
import { stopPlan, dockHalt, CREEP, chargeOf } from '../src/world/xxl/charge.js';
import { mulberry32, makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech, estimateSpeech } from '../src/speech.js';
import { untertitel } from './lib/untertitel.mjs';
import { TV } from '../src/world/xxl/brunnentv.js';
import { FINALE, visT } from '../src/game/finale.js';
import { SCHOENER_BRUNNEN, VOICES } from '../src/data.js';
import { places } from '../src/map/graph.js';
import { readFileSync } from 'node:fs';
import { REPARATUR, CHAT, PARTYPEOPLE } from '../src/data.js';
import { SCENE } from '../src/world/xxl/charge.js';
import { node as domNode } from './lib/fakedom.mjs';
import { buildMiniAdam } from '../src/models/miniAdam.js';
import { buildAdamGeometry } from '../src/models/adamSculpt.js';
import { openHandGeometry, mittenGeometry } from '../src/cockpit/hands.js';
import { LAMPE_AUS, TEIL, paletteLesen, standMaterial } from '../src/models/fernform.js';
import { PAL } from '../src/world/kit/palette.js';
import { Gegenverkehr, GEGEN, twoWay, oncomingX } from '../src/world/xxl/gegenverkehr.js';
import { backFog } from '../src/world/sky.js';
import { APPEAR } from '../src/world/traffic.js';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { autoTarget, squareOf, SQUARE } from '../src/world/xxl/plan.js';
import { Group, Color } from 'three';
import { wagenFlaechen } from './lib/stehwagen.mjs';
import { CHEER } from '../src/game/economy.js';
import { ZUFRIEDEN } from '../src/game/satisfaction.js';
import { Menus } from '../src/ui/menus.js';

let fails = 0;
let checks = 0;
const kinds = new Map();
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  const k = msg.replace(/[-\d.,]+/g, '#');
  const n = (kinds.get(k) || 0) + 1;
  kinds.set(k, n);
  if (n <= 3) console.log('FEHLER: ' + msg);
};
const near = (a, b, e) => Math.abs(a - b) <= e;
const DT = 1 / 30;
const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

// --- 1. Ladesäule im Ort ---------------------------------------------------------------------------------------------
console.log('1. Ladesäule im Ort:');
/**
 * Ein Stream mit dem echten Spiel, der echten Fahrt und dem Halt der Welt (Arrival mit Spielzeit, wie world.js), am
 * Steuer ein Mensch: 130 km/h auf der Autobahn, 50 im Ort; im Ort Hanau bremst er brakeAt Meter nach dem Anfang der
 * Bucht (pa.u, wo der Ort sie hat) voll und bleibt stehen.
 * plan: mit Taste L (game.akku.planStop) den Stopp an der Säule eingeplant; key: so viele Sekunden nach dem Halt drückt er
 * dort L (ohne Plan lädt nur L, laden2: „wie bei BrunnenTV mit B“). Ergebnis: wo er stand, wann und mit welchem
 * Fahrplan der Ladestopp begann, Akku danach, Halt am Brunnen (vor oder nach der Säule).
 */
function postRun({ plan, brakeAt, key }) {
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
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.release(), square: () => null, town: () => null, hold: (sec) => (arrival.held = { s: trip.s + 0.3, sec, place: sec.place, park: -1 }), chargeSpot: (v, press) => arrival.chargeSpot(trip, v, press), charge: (v) => arrival.charge(trip, v) },
  });
  game.start({ upgrades: {}, best: {} });
  const town = findPlace('Hanau');
  trip.setTarget(town);
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  p.battery = 30;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const out = { planned: null, stood: null, charge: null, plan: null, battery: null, charges: 0, rest: null, held: false, pa: null };
  let braked = false;
  for (let i = 0; i < 700 / DT; i++) {
    game.T.bid = Math.max(game.T.bid, 60);
    if (plan && !out.planned && game.t > 1.5) {
      game.akku.planStop();
      out.planned = { post: trip.post, stop: trip.stop };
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
    const u = sec.kind === 'stadt' && sec.place === town ? p.s - sec.s0 : -1;
    if (u >= 0) out.pa = sec.postAt;
    const v = sec.kind === 'stadt' ? 50 / 3.6 : sec.kind === 'ab' ? 130 / 3.6 : 90 / 3.6;
    // bremst einmal bis zum Stand und wartet dort (ohne Gas), bis der Ladestopp vorbei ist; dann fährt er weiter
    const braking = !braked && u >= 0 && u >= out.pa.u + brakeAt && u < out.pa.halt + 220;
    if (braking && p.speed < 0.05 && out.stood && game.t - out.stood.t > 3) braked = true;
    // am Brunnen des Ziels hält er selbst an (die Welt bremst den Spieler nie, plan/COMMON.md §10): Tempo, mit dem er
    // mit 3 m/s² am Haltepunkt steht; in der Folge steht er (main.js gibt dem Wagen dann keine Pedale)
    const halt = arrival.stop(trip);
    const brunnen = !!halt && halt.place >= 0 && !out.rest;
    const vh = brunnen ? Math.min(v, Math.sqrt(2 * 3 * Math.max(0, halt.s - p.s - 0.3))) : v;
    ctl.throttle = game.charging || game.tv || braking ? 0 : p.speed < vh - 0.5 ? 1 : 0;
    ctl.brake = game.tv ? 0 : braking && p.speed > 0.02 ? 1 : p.speed > vh + (brunnen ? 0.3 : 3) || (brunnen && halt.s - p.s < 0.3 && p.speed > 0.02) ? (brunnen ? 1 : 0.4) : 0;
    if (braking && p.speed < 0.15 && !out.stood) out.stood = { u: +u.toFixed(2), t: game.t };
    const was = !!game.charging;
    game.offAutobahn = trip.section.kind !== 'ab';
    ctl.ladestopp = key !== undefined && !!out.stood && !out.pressed && game.t - out.stood.t >= key;
    if (ctl.ladestopp) out.pressed = game.t - out.stood.t;
    game.update(DT, ctl, camera);
    if (was && !game.charging) {
      out.battery = p.battery;
      out.charges = game.stats.parkCharges;
      if (out.rest) break;
    }
    const evs = trip.update(p.s, p.x);
    for (const ev of evs) game.onTrip(ev);
    const rest = arrival.update(trip, evs, p.speed, game.t);
    if (rest && rest.type === 'charge') game.onTrip(rest);
    // (begonnen mit L oder von selbst an der geplanten Säule)
    const c = game.charging;
    if (c && !out.charge) {
      out.charge = { u: +(p.s - c.sec.s0).toFixed(2), name: c.name, post: c.post, park: c.park, dt: +(game.t - (out.stood ? out.stood.t : game.t)).toFixed(2) };
      out.plan = c.plan;
      out.held = !!arrival.held;
    }
    if (rest && rest.type === 'rest') {
      out.rest = { place: rest.place, u: +(p.s - rest.sec.s0).toFixed(1), first: !out.charges };
      if (out.charges) break;
      arrival.release();
    }
  }
  out.town = town;
  return out;
}
const KEY_AFTER = 2;
const runs = {
  'mit Plan, neben der Bucht': postRun({ plan: true, brakeAt: -10 }),
  'ohne Plan, neben der Bucht, L': postRun({ plan: false, brakeAt: -10, key: KEY_AFTER }),
  'ohne Plan, an der Säule, L': postRun({ plan: false, brakeAt: -18, key: KEY_AFTER }),
  'ohne Plan, hinter der Bucht, L': postRun({ plan: false, brakeAt: 8, key: KEY_AFTER }),
};
for (const [name, R] of Object.entries(runs)) {
  const s = R.stood;
  const pa = R.pa || POST;
  ok(s && s.u >= pa.u - POST_ZONE.back && s.u <= pa.halt + POST_ZONE.ahead, `${name}: stand bei ${s ? s.u : '–'} m außerhalb der Zone der Säule (${pa.u} m)`);
  // geplant: von selbst nach POST_ZONE.still; ohne Plan erst mit L (vorher nichts), dann sofort
  const when = R.pressed ?? POST_ZONE.still;
  ok(R.charge && R.charge.post === R.town && R.charge.park === -1 && R.charge.name === postName(R.town) && near(R.charge.dt, when, 0.2) && R.held, `${name}: Ladestopp ${JSON.stringify(R.charge)} (gehalten ${R.held})`);
  ok(R.battery === 100 && R.charges === 1, `${name}: nach dem Stopp Akku ${R.battery}, ${R.charges} Ladestopps`);
  ok(R.rest && R.rest.place === R.town && R.rest.first === !!(R.pa && R.pa.after), `${name}: Halt am Brunnen ${JSON.stringify(R.rest)} (Säule ${JSON.stringify(R.pa)})`);
  if (R.plan && R.charge) {
    const P = R.plan;
    const h = dockHalt(P.u);
    // vorrollen nur vor dem Haltepunkt; ohne Sprung vom Stand über das Vorrollen in den Weg rückwärts
    const before = R.charge.u < h - CREEP.min;
    ok(!!P.creep === before && P.c === (P.creep ? P.creep.T : 0), `${name}: Vorrollen ${!!P.creep} bei u ${R.charge.u} (Halt ${h.toFixed(2)})`);
    const q0 = (P.creep || P.dock).pose(0, {});
    ok(near(q0.u, R.charge.u, 0.006) && near(q0.x, 9, 0.4) && q0.v === 0, `${name}: Szene beginnt bei u ${q0.u.toFixed(3)} statt ${R.charge.u}`);
    if (P.creep) {
      const e = P.creep.pose(P.creep.T, {});
      const d = P.dock.pose(0, {});
      ok(near(e.u, h, 1e-6) && near(e.u, d.u, 1e-6) && near(e.x, d.x, 1e-6) && e.v === 0 && d.v === 0, `${name}: Übergang vorrollen → rückwärts ${e.u.toFixed(3)}/${d.u.toFixed(3)}`);
      let back = 0;
      let vmax = 0;
      let last = q0.u;
      for (let t = 0; t <= P.creep.T; t += 0.02) {
        const q = P.creep.pose(t, {});
        if (q.u < last - 1e-9) back++;
        last = q.u;
        vmax = Math.max(vmax, q.v);
      }
      ok(back === 0 && vmax <= CREEP.v + 1e-6, `${name}: Vorrollen ${back}× rückwärts, Spitze ${vmax.toFixed(2)} m/s`);
    }
  }
}
// Fahrplan: dieselben Zeiten wie im Park, nur um das Vorrollen später
{
  const R = runs['ohne Plan, neben der Bucht, L'];
  const sec = { s0: 0, kind: 'stadt', place: R.town };
  const a = stopPlan(sec, dockHalt(chargeOf(sec).u), 9);
  const b = stopPlan(sec, 64, 9);
  ok(!a.creep && a.c === 0 && b.creep && near(b.d0 - b.c, a.d0, 1e-9) && near(b.end - b.c, a.end, 1e-9), `Fahrplan mit Vorrollen: d0 ${b.d0.toFixed(2)} (ohne ${a.d0.toFixed(2)}, Vorrollen ${b.c.toFixed(2)} s)`);
}
console.log(`  Säule in Hanau bei u ${runs['ohne Plan, an der Säule, L'].pa.u} m (${runs['ohne Plan, an der Säule, L'].pa.after ? 'hinter' : 'vor'} dem Brunnen) · ${Object.entries(runs).map(([n, R]) => `${n}: stand bei u ${R.stood && R.stood.u} m, Stopp nach ${R.charge && R.charge.dt} s${R.plan && R.plan.creep ? `, rollt ${(dockHalt(R.plan.u) - R.charge.u).toFixed(1)} m vor (${R.plan.c.toFixed(1)} s)` : ''}`).join(' · ')}`);

// --- 2. „Schöner Brunnen!“ in jeder Folge ------------------------------------------------------------------------
console.log('2. Schöner Brunnen in jeder Folge:');
{
  // Uhr der Seite in Spielzeit: setTimeout, clearTimeout und Date.now laufen mit den Schritten des Streams
  const clock = { t: 1000, timers: [], id: 0 };
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  globalThis.setTimeout = (fn, ms = 0) => {
    const id = ++clock.id;
    clock.timers.push({ id, at: clock.t + ms / 1000, fn });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    clock.timers = clock.timers.filter((x) => x.id !== id);
  };
  Date.now = () => Math.round(clock.t * 1000);
  // (und die monotone Uhr: Mit ihr misst die Sprachausgabe ihre Zeitspannen, speech.js)
  performance.now = Date.now;
  const runTimers = () => {
    for (let guard = 0; guard < 1000; guard++) {
      let k = -1;
      for (let i = 0; i < clock.timers.length; i++) if (clock.timers[i].at <= clock.t + 1e-9 && (k < 0 || clock.timers[i].at < clock.timers[k].at)) k = i;
      if (k < 0) return;
      const [x] = clock.timers.splice(k, 1);
      x.fn();
    }
  };
  // die Web-Speech-API des Browsers: eine Stimme spricht 35 % langsamer als geschätzt; speak() im selben Augenblick wie
  // cancel() verschluckt sie (Chrome), cancel() meldet dem laufenden Satz einen Fehler
  const SLOW = 1.35;
  const voices = [{ name: 'Microsoft Katja - German (Germany)', lang: 'de-DE' }, { name: 'Microsoft Stefan - German (Germany)', lang: 'de-DE' }, { name: 'Google Deutsch', lang: 'de-DE' }];
  const engine = {
    speaking: null,
    log: [],
    lastCancel: -1,
    getVoices: () => voices,
    pause() {},
    resume() {},
    speak(u) {
      if (clock.t - this.lastCancel < 0.001) {
        this.log.push({ text: u.text, lost: true, start: clock.t });
        return;
      }
      const e = { u, text: u.text, start: clock.t, end: clock.t + estimateSpeech(u.text, u.rate) * SLOW, pitch: u.pitch, voice: u.voice ? u.voice.name : null };
      this.speaking = e;
      this.log.push(e);
      clock.timers.push({ id: ++clock.id, at: e.end, fn: () => {
        if (this.speaking !== e) return;
        this.speaking = null;
        e.done = true;
        if (u.onend) u.onend();
      } });
    },
    cancel() {
      this.lastCancel = clock.t;
      const e = this.speaking;
      if (!e) return;
      e.cut = clock.t;
      this.speaking = null;
      if (e.u.onerror) e.u.onerror({ error: 'interrupted' });
    },
  };
  globalThis.window = { speechSynthesis: engine };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  const S = makeStream({ driver: DRIVERS.zuegig, seed: 3, endless: true });
  const g = S.game;
  const speech = new Speech();
  ok(speech.supported && speech.voices.length === 3, `Sprachausgabe nicht erkannt (${speech.voices.length} Stimmen)`);
  g.speech = speech;
  const sub = untertitel(speech);
  for (const m of ['megafon', 'nomi', 'studio', 'durchsage', 'adam']) g.ui[m] = (...a) => sub[m](...a);
  const offset = clock.t - g.t;
  const episodes = [];
  let last = null;
  let injected = null;
  let wayDone = false;
  const at = (ep, dt) => ep.marks.find((m) => m.dt === dt);
  // In Nürnberg hält die Uhr der Folge während der Erzählung an. Bei Rüttel 3 hörte die Prüfung mitten
  // darin auf und vermisste den Ruf. Drei Ziele wie bisher, dazu das Finale, wenn es unterwegs nicht schon kam.
  let ziele = 0;
  const vorbei = () => ziele >= 3 && !g.tv && visT(g.t - last.t0, last.fin) > TV.end + 1;
  for (let i = 0; i < 3600 * 30; i++) {
    if (vorbei()) {
      if (episodes.some((e) => e.fin)) break;
      const place = places.findIndex((q) => q.key === FINALE.place);
      g.startBrunnenTV({ place, name: places[place].name }, S.trip.section, { way: true });
    }
    // vor der Ankunft am Brunnen: eine Sprachdurchsage läuft noch, OMI hat einen langen Satz in der Schlange
    if (g.halt && injected !== g.halt) {
      injected = g.halt;
      speech.say('Hallo Mini Adam, hier ist eine sehr lange Sprachdurchsage aus dem Chat, die gar nicht mehr aufhören will!', 'karla');
      g.say('Gleich sind wir da. Ich habe die Wasserqualität des Brunnens schon einmal vorsorglich geprüft und für sehr gut befunden.', 'talk');
    }
    // unterwegs (Taste B): eine Folge ohne Ziel, eine Minute nach der ersten am Ziel, während OMI noch spricht
    if (!wayDone && !g.tv && episodes.length === 1 && g.t > episodes[0].t0 + 60) {
      wayDone = true;
      const sec = S.trip.section;
      const place = places.findIndex((q) => q.name === 'Erlensee');
      g.say('Unterwegs ist es auch schön. Ich mache schon einmal die Kamera warm für die nächste Folge.', 'talk');
      g.startBrunnenTV({ place, name: 'Erlensee', goal: 'Erlensee' }, sec, { way: true });
    }
    S.step(1 / 30);
    clock.t += 1 / 30;
    runTimers();
    sub.tick(1 / 30);
    if (g.tv && g.tv !== last) {
      last = g.tv;
      if (!last.way) ziele++;
      episodes.push({ way: !!g.tv.way, t0: g.tv.t0, fin: g.tv.fin, n: g.tv.n, marks: [], other: false });
    }
    const ep = episodes[episodes.length - 1];
    if (ep && g.tv && g.tv === last) {
      const dt = visT(g.t - ep.t0, ep.fin);
      // mitten im Ruf kommt ein anderer Untertitel dazu (er wartet, bis der Ruf abgelaufen ist)
      if (!ep.other && dt >= TV.call + 0.5) {
        ep.other = true;
        sub.nomi('Ein anderer Satz, der den Ruf nicht verdecken darf.', 4);
      }
      for (const m of [0.1, 1.0, 2.0]) {
        if (dt >= TV.call + m && !at(ep, m)) ep.marks.push({ dt: m, text: sub.subText.textContent, label: sub.subLabel.textContent });
      }
    }
  }
  ok(vorbei() && episodes.some((e) => e.fin?.x > 0), 'Drei Ziele und das ganze Staffelfinale mit Erzählung fehlen');
  ok(episodes.length >= 4 && episodes.some((e) => e.way && !e.fin), `nur ${episodes.length} Folgen (${episodes.filter((e) => e.way).length} unterwegs)`);
  for (const ep of episodes) {
    const name = `Folge ${ep.n}${ep.way ? ' (unterwegs)' : ''}`;
    const t0 = ep.t0 + offset;
    const ruf = TV.call + (ep.fin?.x ?? 0);
    const ende = t0 + TV.end + (ep.fin?.x ?? 0);
    const call = engine.log.filter((e) => e.text === SCHOENER_BRUNNEN.say && e.start >= t0 && e.start < ende);
    const lost = engine.log.filter((e) => e.lost && e.start >= t0 - 8 && e.start < ende);
    const c = call[0];
    // (die Uhr der Seite geht hier einen Schritt nach: Was im Schritt gesprochen wird, beginnt 1/30 s vor der Spielzeit)
    ok(call.length === 1 && c && !c.lost && !c.cut && c.done && c.start - t0 >= ruf - 1 / 30 - 1e-6 && c.start - t0 <= ruf + 0.3, `${name}: Ruf ${c ? `ab ${(c.start - t0).toFixed(2)} s${c.cut ? ', abgebrochen' : ''}${c.done ? '' : ', nicht zu Ende'}` : 'nie gesprochen'} (soll ${ruf.toFixed(2)} s)`);
    ok(c && /Stefan/.test(c.voice) && c.pitch === VOICES.brunnen.pitch, `${name}: Ruf mit ${c && c.voice}, Tonhöhe ${c && c.pitch}`);
    ok(!lost.length, `${name}: ${lost.length} Sätze verschluckt (${lost.map((e) => e.text.slice(0, 30)).join(' | ')})`);
    for (const m of [0.1, 1.0, 2.0]) {
      const k = at(ep, m);
      ok(k && k.text === '»' + SCHOENER_BRUNNEN.text + '«', `${name}: Untertitel ${m} s nach dem Ruf „${k && k.text}“`);
    }
    const echo = S.log.chat.filter((x) => x.text === SCHOENER_BRUNNEN.chat[0] && x.t >= ep.t0 + ruf && x.t < ep.t0 + ruf + 1.5);
    ok(echo.length === 1, `${name}: Chat ruft ${echo.length}× nach`);
  }
  // der Megafon-Wunsch (eine Aktion, 1 s nach dem Kauf gerufen) platzt nicht in eine Folge
  const gameSrc = gameSource();
  // (Testlauf 6: spricht gerade eine Sprachdurchsage, wartet er, bis sie verklungen ist – Math.max(1, …); in einer Szene
  // wartet er auf ihr Ende, bezahlt ist er schon: tools/bezahlt-test.mjs)
  ok(/const warte = \(\) => this\.later\(Math\.max\(1, this\.said\.end \+ DS\.quiet - this\.t\), \(\) => \{\s*(?:\/\/[^\n]*\n\s*)+if \(this\.tv \|\| this\.charging \|\| this\.automat\) return void warte\(\);/.test(gameSrc), 'game.js: Megafon-Wunsch ohne Prüfung auf eine Szene');
  const sp = engine.log.filter((e) => e.text === SCHOENER_BRUNNEN.say);
  console.log(`  ${episodes.length} Folgen (${episodes.filter((e) => e.way).length} unterwegs): Ruf ab ${sp.map((e) => { const ep = episodes.find((q) => e.start >= q.t0 + offset && e.start < q.t0 + offset + TV.end + (q.fin?.x ?? 0)); return ep ? (e.start - offset - ep.t0).toFixed(2) : '?'; }).join(', ')} s, je ganz gesprochen (${sp.map((e) => (e.end - e.start).toFixed(1)).join(', ')} s); Untertitel oben; ${engine.log.filter((e) => e.lost).length} Sätze verschluckt, ${engine.log.filter((e) => e.cut).length} abgebrochen`);
  Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout, window: saved.window, SpeechSynthesisUtterance: saved.utt });
  Date.now = saved.now;
  performance.now = saved.perf;
}

// --- 3. Die Werkstatt-Rechnung wird abgezogen ---------------------------------------------------------------------
console.log('3. Schäden werden abgezogen:');
{
  const R = REPARATUR;
  const S = makeStream({ driver: DRIVERS.zuegig, seed: 5, endless: true });
  const g = S.game;
  const bump = () => {
    g.player.cooldown = 0;
    g.onCrash({ car: { s: g.player.s, speed: 20, len: 4.6, behavior: 'normal' }, lonOverlap: 3, latOverlap: 0.3, dx: 1, ds: 0 });
  };
  const bills = [];
  const pay = g.payBill.bind(g);
  g.payBill = (b) => {
    const before = g.money;
    const shown = [];
    const money = g.ui.money;
    g.ui.money = (v, label) => shown.push({ v, label });
    pay(b);
    g.ui.money = money;
    bills.push({ ...b, before, after: g.money, shown, toast: S.log.toast[S.log.toast.length - 1], tp: g.t });
  };
  // Runde 1: zwei Rempler (der dritte Punkt bleibt, sonst endet der Stream in der Werkstatt) und fünf Kratzer an der
  // linken Seite; die Kasse ist bei der Rechnung fast leer. Runde 2: ein Rempler, dann endet der Stream
  let done = 0;
  let open2 = false;
  for (let i = 0; i < 30 * 900 && !(open2 && g.t > bills[0].tp + 35); i++) {
    if (g.eco.round === 1 && g.t > 30 && done < 2 && g.t > 30 + done * 4) (bump(), done++);
    if (g.eco.round === 1 && g.t > 40 && g.player.damage.scraped < 5) g.player.damage.scrape('left');
    if (g.billDue && g.billDue.n === 1 && !bills.length) g.money = 120;
    if (bills.length === 1 && !open2 && !g.tv && g.t > bills[0].tp + 30) (bump(), (open2 = true));
    S.step(1 / 30);
  }
  const [b1] = bills;
  ok(b1 && b1.hits === 2 && b1.marks === 5 && b1.amount === 2 * R.bump + 5 * R.mark, `Runde 1: ${b1 && JSON.stringify({ hits: b1.hits, marks: b1.marks, amount: b1.amount })}`);
  if (b1) {
    ok(near(b1.before - b1.after, b1.amount, 1e-9) && b1.after < 0, `Runde 1: Kasse ${b1.before} → ${b1.after} € (soll −${b1.amount} €, ins Minus)`);
    ok(b1.shown.length === 1 && b1.shown[0].v === -b1.amount && b1.shown[0].label === 'Schäden', `Runde 1 am Guthaben: ${JSON.stringify(b1.shown)}`);
    ok(b1.toast && new RegExp(`Schäden −${fmtNum(2 * R.bump + 5 * R.mark).replace('.', '\\.')}\\s€ \\(2 Rempler · 5 Kratzer\\)$`).test(b1.toast.text), `Runde 1 am Rand: ${b1.toast && b1.toast.text}`);
    ok(g.player.damage.scratches.left === 3, `gezeichnet ${g.player.damage.scratches.left} Kratzer links (höchstens drei)`);
  }
  // Ende des Streams: Der Rempler der offenen Runde wird noch gebucht, und dazu kommt das Geld, das schon feststeht und nur
  // noch auf seine Zeile wartet (Game.laterGeld. Rüttel-Probe, 23.12.2026, Verschiebung 28: 30 € waren gerade unterwegs)
  const mid = g.money + g.geldOffen;
  const bd = g.breakdown.Schäden;
  const open = g.tally.hits;
  g.end('quit');
  const o = g.over;
  ok(open >= 1 && near(mid - g.money, open * R.bump, 1e-9) && near(o.breakdown.Schäden, bd - open * R.bump, 1e-9), `Ende: offene Runde (${open} Rempler) nicht gebucht: ${mid} → ${g.money} €`);
  ok(o.damage.hits === 2 + open && o.damage.marks === 5 && near(o.damage.amount, -o.breakdown.Schäden, 1e-9), `Abspann: ${JSON.stringify(o.damage)} / ${o.breakdown.Schäden}`);
  ok(o.money === Math.round(g.money * 100) / 100, `Abspann: Ergebnis ${o.money} statt ${g.money}`);
  // der Abspann (menus.js render_over über einem kleinen DOM): „Schäden (3 Rempler · 5 Kratzer)“ −575,00 € und das
  // Ergebnis mit Vorzeichen
  const node = (tag) => ({ tag, className: '', textContent: '', children: [], dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild(c) { this.children.push(c); return c; }, append(...c) { this.children.push(...c); }, setAttribute() {}, addEventListener() {}, querySelector: () => null });
  const keep = globalThis.document;
  globalThis.document = { createElement: node };
  const screen = node('div');
  Menus.prototype.render_over.call({}, screen, { ...o, route: null, quote: null, wallet: 0, best: 0, newRecord: false, photos: [] });
  globalThis.document = keep;
  const all = [];
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    all.push(n);
    for (const c of n.children || []) walk(c);
  };
  walk(screen);
  const row = all.find((n) => n.className === 'bd minus' && n.children[0] && /^Schäden/.test(n.children[0].textContent));
  const want = `Schäden (${2 + open} Rempler · 5 Kratzer)`;
  ok(row && row.children[0].textContent === want && /^−[\d.]+,00\s€$/.test(row.children[1].textContent) && row.children[1].textContent.includes(String(o.damage.amount).replace(/\B(?=(\d{3})+$)/g, '.')), `Abrechnung: „${row && row.children[0].textContent}“ ${row && row.children[1].textContent} (soll „${want}“ −${o.damage.amount} €)`);
  const mon = all.find((n) => /^over-money/.test(n.className));
  ok(mon && mon.children[0].textContent.startsWith(o.money < 0 ? '−' : '+') && mon.className === (o.money < 0 ? 'over-money minus' : 'over-money'), `Ergebnis im Abspann: ${mon && mon.children[0].textContent} (${o.money})`);
  // das Guthaben fällt mit einem Stream im Minus, auch unter null (save.js settleStream, gebucht von main.js finishRun;
  // Besitzer, 25.11.2026: Schäden und Bußgelder dürfen es ins Minus ziehen)
  {
    const { settleStream } = await import('../src/save.js');
    const acc = (wallet) => ({ wallet, best: {}, stats: {} });
    const a = acc(50);
    settleStream(a, { money: -305, distance: 1000 });
    const b = acc(500);
    settleStream(b, { money: -305, distance: 1000 });
    const c = acc(10);
    settleStream(c, { money: o.money, distance: o.distance });
    ok(a.wallet === -255 && b.wallet === 195 && c.wallet === Math.round((10 + o.money) * 100) / 100, `Guthaben nach dem Stream: ${a.wallet}, ${b.wallet}, ${c.wallet}`);
    // (main.js bucht über main/tabs.js settle, und das über settleStream: Audit 9, Befund ZS1, 16.12.2026)
    const main = mainSource();
    ok(/tabs\.settle\(\{ money: o\.money/.test(main) && /settle\(r\) \{[\s\S]{0,300}settleStream\(this\.save, \{ \.\.\.r,/.test(main), 'main.js bucht den Stream nicht über settleStream');
  }
  console.log(`  Runde 1: ${b1 ? `${b1.hits} Rempler + ${b1.marks} Kratzer = ${b1.amount} €, Kasse ${b1.before} → ${b1.after} €, „${b1.toast.text}“` : '–'} · Ende: ${open} Rempler offen gebucht · Abspann „${row && row.children[0].textContent} ${row && row.children[1].textContent}“, Ergebnis ${mon && mon.children[0].textContent}`);
}

// --- 4. BrunnenTV macht die Zuschauer glücklich -------------------------------------------------------------------
console.log('4. BrunnenTV macht die Zuschauer glücklich:');
{
  // derselbe Stream zweimal (gleicher Zufall bis zum ersten Ruf): mit dem Schub der Folge und ohne
  const run = (boost, seed, folgen) => {
    const keep = CHEER.brunnenTV;
    const tv = ZUFRIEDEN.tv;
    if (!boost) {
      CHEER.brunnenTV = [0, 0];
      ZUFRIEDEN.tv = 0;
    }
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const g = S.game;
    // (kein Raid: Er bringt auf einen Schlag mehr Zuschauer als jede Folge)
    g.crewT.raid = Infinity;
    const r = { eps: [] };
    let ep = null;
    for (let i = 0; i < 30 * 2400 && r.eps.length < folgen; i++) {
      S.step(1 / 30);
      if (g.tv && !ep) ep = { t0: g.tv.t0, fin: g.tv.fin };
      if (!ep) continue;
      const dt = visT(g.t - ep.t0, ep.fin);
      if (ep.pre === undefined && dt >= TV.call - 0.05) Object.assign(ep, { pre: g.eco.peek().mood, v0: g.viewers, z0: g.zufrieden.value });
      if (ep.pre !== undefined && ep.post === undefined && dt >= TV.call + 0.2) Object.assign(ep, { post: g.eco.peek().mood, z1: g.zufrieden.value, glow: g.viewersUpT > g.t });
      if (ep.v10 === undefined && dt >= TV.call + 10) ep.v10 = g.viewers;
      if (ep.v30 === undefined && dt >= TV.call + 30) {
        ep.v30 = g.viewers;
        const ab = ep.t0 + (ep.fin?.x ?? 0);
        ep.chat = S.log.chat.filter((c) => c.t >= ab + TV.call && c.t < ab + TV.call + 9);
        ep.toast = S.log.toast.find((x) => x.key === 'zuschauer' && x.t >= ep.t0 && x.t < ab + TV.end + 1);
        r.eps.push(ep);
        ep = null;
      }
    }
    CHEER.brunnenTV = keep;
    ZUFRIEDEN.tv = tv;
    return r;
  };
  const a = run(true, 1, 3);
  const b = run(false, 1, 1);
  // Nach dem Ruf läuft der Zufall der beiden Streams auseinander, und ein einzelner Stream sagt über die Zuschauer wenig:
  // Über 16 Keime waren es nach 10 s 383 bis 552 und nach 30 s 144 bis 434 mehr als ohne Schub. Deshalb zählt der Schnitt
  // aus fünf Keimen (bis zum 22.12.2026 einer, der nur zufällig passte; mit einem Schub von 100 statt 450 Zuschauern sind
  // es nach 10 s nur 164)
  const paare = [[a, b], ...[2, 3, 4, 5].map((seed) => [run(true, seed, 1), run(false, seed, 1)])];
  const plus = (k) => paare.reduce((s, [mit, ohne]) => s + (mit.eps[0]?.[k] ?? NaN) - (ohne.eps[0]?.[k] ?? NaN), 0) / paare.length;
  const e = a.eps[0];
  const f = b.eps[0];
  ok(e && f && near(e.pre, f.pre, 1e-9) && near(e.v0, f.v0, 1e-9), 'die beiden Streams laufen bis zum Ruf nicht gleich');
  if (e && f) {
    // (nahe der besten Laune wird die Stimmung zäh: economy.js sway – der Sprung ist 2 · 0,12 · (1 − Stimmung))
    ok(e.post - e.pre >= 0.2 * (1 - e.pre) && f.post - f.pre < 0.01, `Stimmung beim Ruf ${e.pre.toFixed(2)} → ${e.post.toFixed(2)} (ohne Schub ${f.pre.toFixed(2)} → ${f.post.toFixed(2)})`);
    ok(plus('v10') >= 300 && plus('v30') >= 100, `im Schnitt nur ${Math.round(plus('v10'))} Zuschauer mehr nach 10 s und ${Math.round(plus('v30'))} nach 30 s`);
    ok(near(e.z1 - e.z0, ZUFRIEDEN.tv, 0.05), `Zufriedenheit beim Ruf ${e.z0.toFixed(1)} → ${e.z1.toFixed(1)}`);
    ok(e.glow, 'Zuschauerzahl leuchtet nach dem Ruf nicht');
    const jubel = e.chat.filter((c) => CHAT.brunnenJubel.includes(c.text) || SCHOENER_BRUNNEN.chat.includes(c.text));
    ok(jubel.length >= 6, `Chat feiert nur ${jubel.length}× in 9 s nach dem Ruf`);
    ok(e.toast && /^📈 BrunnenTV: \+[\d.]+ Zuschauer$/.test(e.toast.text), `Rand am Ende der Folge: ${e.toast && e.toast.text}`);
  }
  ok(a.eps.length >= 2 && a.eps.every((x) => x.post - x.pre >= 0.2 * (1 - x.pre)), `Stimmung je Folge: ${a.eps.map((x) => `${x.pre.toFixed(2)}→${x.post.toFixed(2)}`).join(' ')}`);
  console.log(`  ${a.eps.length} Folgen: Stimmung beim Ruf ${a.eps.map((x) => `${x.pre.toFixed(2)} → ${x.post.toFixed(2)}`).join(', ')} · Zuschauer gegenüber ohne Schub +${Math.round(plus('v10'))} nach 10 s, +${Math.round(plus('v30'))} nach 30 s (Schnitt aus ${paare.length} Keimen, Keim 1: ${Math.round(e.v0)} → ${Math.round(e.v10)}) · Zufriedenheit +${ZUFRIEDEN.tv} · Chat feiert ${e.chat.length} Zeilen in 9 s · „${e.toast && e.toast.text}“`);
}

// --- 5. Intro: „Wir sind live.“, dann „Partypeople!“ beim Winken -------------------------------------------------------
console.log('5. Intro: erst Wir sind live, dann Partypeople beim Winken:');
{
  const main = mainSource();
  ok(PARTYPEOPLE.say === 'Partypeople!' && !('wave' in PARTYPEOPLE), `Gruß: ${PARTYPEOPLE.say}`);
  // die Stellen aus main.js: der Beginn des Streams, sein Aufruf in der Szene und beim Losfahren, das Winken danach
  const fn = main.match(/function streamStart\(\) \{[\s\S]*?\n\}/);
  // (nach dem Ende des Streams – ein anderer Tab beginnt einen, endHere – geht er in der Szene nicht mehr live: R46-D3)
  const scene = main.match(/^\s*if \(t >= S\.live && !run\.hello && !game\.over\) streamStart\(\);$/m);
  const drive = main.match(/^\s*if \(!chargeRun\.hello\) streamStart\(\);$/m);
  const late = main.match(/^\s*if \(chargeRun\.said && chargeRun\.waveT < 0\) game\.waveAt\('intro'\);$/m);
  const lines = main.match(/const CHARGE_LINES = \{[^\n]*\};/);
  ok(fn && scene && drive && late && lines, `main.js: Beginn ${!!fn}, in der Szene ${!!scene}, beim Losfahren ${!!drive}, Winken danach ${!!late}`);
  // (zurückgesetzt nur beim Start eines Streams)
  ok((main.match(/Object\.assign\(chargeRun, \{ hello: false/g) || []).length === 1 && /function streamStart\(\) \{\s*const run = chargeRun;\s*run\.hello = true;/.test(main), 'main.js: der Beginn wird nicht genau einmal je Stream gemerkt');
  if (fn && scene && drive && late && lines) {
    const CHARGE_LINES = new Function(`${lines[0]}; return CHARGE_LINES;`)();
    /**
     * Ausführen: Szene in Schritten von 1/30 s bis zum Ende (oder vom Prüfstand beendet bei skipAt, dann Losfahren), dazu eine
     * Warteschlange wie speech.js für Sätze mit Vorrang (der Reihe nach, 0,25 s Pause), Stimmen slow-mal so langsam wie
     * geschätzt. Ergebnis: was wann geschah (queue, studio, adam, greet, wave-scene, wave-drive).
     */
    const flow = (skipAt, slow) => {
      const log = [];
      const q = [];
      let cur = null;
      let gap = 0;
      const env = {
        state: 'charge', stateT: 0, simT: 0, worldT: 0, SCENE, PARTYPEOPLE, CHARGE_LINES,
        chargeRun: { hello: false, said: false, waveT: -1, id: 1, greetT: Infinity },
        speech: { say: (text, voice, opts) => (q.push({ text, voice, opts, dur: estimateSpeech(text, VOICES[voice].rate) * slow }), log.push({ t: env.stateT, what: 'queue', text, prio: !!opts.priority }), 1) },
        ui: { studio: (text) => log.push({ t: env.stateT, what: 'studio', text }), adam: (text) => log.push({ t: env.stateT, what: 'adam', text }) },
        game: { t: 0, studio: { voice: () => 'sprachstudio' }, syncStart: () => 'Partypeople! Gebt mir eine 3482.', greet: (d, still = 0) => log.push({ t: env.stateT, what: 'greet', d, still, inScene: env.state === 'charge' }), waves: { ask: () => log.push({ t: env.stateT, what: 'wave-scene' }) }, waveAt: () => log.push({ t: env.stateT, what: 'wave-drive' }) },
      };
      const streamStart = new Function('env', `with (env) { ${fn[0]}; return streamStart; }`)(env);
      const tick = new Function('t', 'S', 'run', 'streamStart', 'game', scene[0]);
      const toDrive = new Function('chargeRun', 'streamStart', 'game', drive[0] + '\n' + late[0]);
      const pump = (t) => {
        if (cur && t >= cur.t0 + cur.dur) {
          cur.opts.onEnd?.();
          cur = null;
          gap = t + 0.25;
        }
        if (!cur && q.length && t >= gap) {
          cur = q.shift();
          cur.t0 = t;
          cur.opts.onStart?.(cur.dur);
        }
      };
      let t = 0;
      for (; t < Math.min(skipAt, SCENE.end); t += 1 / 30) {
        env.stateT = env.simT = env.worldT = t;
        tick(t, SCENE, env.chargeRun, streamStart, env.game);
        pump(t);
      }
      env.state = 'drive';
      // (ab hier läuft die Spielzeit: In der Szene steht sie still)
      const driveT = t;
      toDrive(env.chargeRun, streamStart, env.game);
      for (const t1 = t + 6; t < t1; t += 1 / 30) {
        env.stateT = env.simT = env.worldT = t;
        pump(t);
      }
      return { log, run: env.chargeRun, driveT, at: (what) => log.filter((x) => x.what === what) };
    };
    const cases = { 'ganze Szene': flow(Infinity, 1.35), 'ganze Szene, Stimmen wie geschätzt': flow(Infinity, 1), 'Prüfstand beendet vor „Wir sind live.“': flow(0.35, 1.35), 'Prüfstand beendet mitten in „Wir sind live.“': flow(SCENE.live + 0.4, 1.35) };
    for (const [name, r] of Object.entries(cases)) {
      const [st] = r.at('studio');
      const [ad] = r.at('adam');
      const [gr] = r.at('greet');
      const queued = r.at('queue');
      ok(queued.length === 2 && queued[0].text === CHARGE_LINES.live && queued[1].text === 'Partypeople! Gebt mir eine 3482.' && queued.every((x) => x.prio), `${name}: Warteschlange ${JSON.stringify(queued)}`);
      ok(r.at('studio').length === 1 && r.at('adam').length === 1 && r.at('greet').length === 1, `${name}: ${r.log.map((x) => x.what).join(', ')}`);
      ok(st && ad && gr && st.t < ad.t && near(gr.t, ad.t, 1e-9), `${name}: live ${st && st.t.toFixed(2)} s, Gruß ${ad && ad.t.toFixed(2)} s, Chat grüßt ${gr && gr.t.toFixed(2)} s`);
      // der Sync-Code: Der Chat schreibt ihn nach dem Delay des Streams ab dem Ende seines Satzes zurück (Game.greet → syncChat
      // mit after = d − still, auf der Spielzeit) – auch wenn sie in der Szene noch stillsteht (Code-Audit 11 R21-D2: bis
      // dahin zählte der Delay erst ab dem Losfahren)
      if (gr) {
        const uhr = gr.inScene ? r.driveT : gr.t;
        ok(near(uhr + gr.d - gr.still, gr.t + gr.d, 1 / 30 + 1e-6), `${name}: Sync-Code, Antworten ab ${(uhr + gr.d - gr.still).toFixed(2)} s + Delay statt ${(gr.t + gr.d).toFixed(2)} s + Delay (Satz ab ${gr.t.toFixed(2)} s, ${gr.d.toFixed(2)} s lang; Spielzeit läuft ab ${uhr.toFixed(2)} s)`);
      }
      // nichts vom Gruß vor der Meldung: kein Untertitel, kein Winken, kein Gruß des Chats
      ok(r.log.filter((x) => x.what !== 'queue' && x.t < st.t).length === 0, `${name}: vor „Wir sind live.“ ${JSON.stringify(r.log.filter((x) => x.what !== 'queue' && x.t < st.t))}`);
      // er winkt genau, wenn er grüßt: in der Szene draußen (und fertig vor dem Schnitt ins Cockpit), sonst in der Facecam
      const waves = [...r.at('wave-scene'), ...r.at('wave-drive')];
      ok(waves.length === 1 && near(waves[0].t, ad.t, 1e-9), `${name}: gewinkt ${JSON.stringify(waves)} zum Gruß bei ${ad && ad.t.toFixed(2)} s`);
      if (r.at('wave-scene').length) ok(near(r.run.waveT, ad.t, 1e-9) && r.run.waveT + SCENE.wave <= SCENE.inside, `${name}: Winken ${r.run.waveT.toFixed(2)}–${(r.run.waveT + SCENE.wave).toFixed(2)} s, Schnitt ins Cockpit ${SCENE.inside.toFixed(2)} s`);
    }
    const a = cases['ganze Szene'];
    ok(a.at('wave-scene').length === 1, 'ganze Szene: er winkt nicht draußen');
    ok(cases['Prüfstand beendet vor „Wir sind live.“'].at('wave-drive').length === 1, 'Prüfstand beendet: er winkt nicht in die Facecam');
    console.log(`  ${Object.entries(cases).map(([n, r]) => `${n}: live ${r.at('studio')[0]?.t.toFixed(2)} s → „Partypeople!“ ${r.at('adam')[0]?.t.toFixed(2)} s (${r.at('wave-scene').length ? 'winkt draußen' : 'winkt in die Facecam'})`).join(' · ')}`);
  }
  // der Chat grüßt erst nach seinem Gruß zurück (Game.greet); wer vorher dran wäre, wartet
  const g = Object.create(Game.prototype);
  const said = [];
  Object.assign(g, { helloSaid: false, helloHeld: [], chat: (l) => said.push(l), later: (dt, f) => f() });
  g.helloChat('a');
  const before = said.length;
  g.greet();
  g.helloChat('b');
  ok(before === 0 && said.join() === 'a,b', `Chat grüßt vor dem Gruß (${before}) oder nicht danach (${said.join()})`);
}

// --- 6. Finger beim Winken ----------------------------------------------------------------------------------------
console.log('6. Finger beim Winken:');
{
  // Finger zählen: der Schnitt des Netzes mit der Ebene y = y0 (je Dreieck eine Strecke), ihre x-Bereiche vereinigt –
  // jeder Finger ist ein eigener Bereich, dazwischen ist Luft
  const fingers = (geo, axis, y0) => {
    const p = geo.getAttribute('position');
    const ix = geo.index ? geo.index.array : null;
    const nT = (ix ? ix.length : p.count) / 3;
    const seg = [];
    const v = (k) => (ix ? ix[k] : k);
    for (let t = 0; t < nT; t++) {
      const xs = [];
      for (let e = 0; e < 3; e++) {
        const a = v(t * 3 + e);
        const b = v(t * 3 + ((e + 1) % 3));
        const ya = p.getY(a) - y0;
        const yb = p.getY(b) - y0;
        if ((ya < 0) !== (yb < 0)) xs.push(p.getX(a) + ((p.getX(b) - p.getX(a)) * ya) / (ya - yb));
      }
      if (xs.length === 2) seg.push([Math.min(xs[0], xs[1]), Math.max(xs[0], xs[1])]);
    }
    seg.sort((a, b) => a[0] - b[0]);
    let n = 0;
    let end = -Infinity;
    for (const [a, b] of seg) {
      if (a > end + 1e-4) n++;
      end = Math.max(end, b);
    }
    return { n, w: seg.length ? end - seg[0][0] : 0 };
  };
  const G = buildAdamGeometry();
  const res = [];
  for (const [k, o] of [['armL', 'armOpenL'], ['armR', 'armOpenR']]) {
    G[k].computeBoundingBox();
    G[o].computeBoundingBox();
    const bottom = G[k].boundingBox.min.y; // Unterkante des Fäustlings
    // (die offene Hand ist größer als der Fäustling, ihr Handteller reicht etwas tiefer: 2 cm unter seiner Unterkante
    // schneidet die Ebene nur noch die vier Finger; den Daumen zählt winken2-test mit)
    const f = fingers(G[o], 'y', bottom - 0.02);
    const m = fingers(G[k], 'y', bottom + 0.01);
    res.push(`${o}: ${f.n} Finger auf ${(f.w * 100).toFixed(1)} cm (Fäustling ${m.n})`);
    ok(f.n === 4 && f.w > 0.07 && m.n === 1, `${o}: ${f.n} Finger auf ${f.w.toFixed(3)} m, Fäustling ${m.n} Stück`);
    ok(G[o].getAttribute('skinIndex') && G[o].getAttribute('position').count > G[k].getAttribute('position').count, `${o}: kein gehäutetes Netz`);
  }
  for (const s of [-1, 1]) {
    const g = openHandGeometry(s);
    const f = fingers(g, 'y', 0.08);
    const m = fingers(mittenGeometry(s, 0.018, 0.17), 'y', 0.035);
    res.push(`Ich-Perspektive ${s < 0 ? 'links' : 'rechts'}: ${f.n} Finger (Fäustling ${m.n})`);
    ok(f.n === 4 && f.w > 0.06, `Ich-Perspektive ${s}: ${f.n} Finger auf ${f.w.toFixed(3)} m`);
  }
  // Welche Hand zeigt die Figur wirklich? Im Stehen winkt sie mit der anderen Hand als am Steuer.
  const doc = globalThis.document;
  globalThis.document = { createElement: domNode };
  const adam = buildMiniAdam();
  globalThis.document = doc;
  for (const [t, pose, hand, faust, offen] of [[1, 'drive', adam.armR, G.armR, G.armOpenR], [6, 'stand', adam.armL, G.armL, G.armOpenL]]) {
    adam.setPose(pose);
    adam.animate(t, {});
    adam.gesture('wave');
    adam.animate(t + 1, {});
    ok(hand.userData.skin.geometry === offen, `${pose}: die Hand wird beim Winken nicht offen`);
    adam.animate(t + 3, {});
    ok(hand.userData.skin.geometry === faust, `${pose}: nach dem Winken bleibt die Hand offen`);
  }
  const cock = readFileSync(new URL('../src/cockpit/cockpit.js', import.meta.url), 'utf8');
  ok(/const open = up > 0\.3 && kc < 0\.2 && !g\.bottle && !\(g\.megafon > 0\);/.test(cock) && /if \(G\.mitten && hand\.geometry !== G\.mitten\) hand\.geometry = G\.mitten;/.test(cock), 'cockpit.js: die Hand der Ich-Perspektive wird beim Winken nicht offen');
  console.log('  ' + res.join(' · '));
}

// --- 7. Geparkte Autos leuchten nicht -------------------------------------------------------------------------------
console.log('7. Geparkte Autos leuchten nicht:');
{
  // Helligkeit (sRGB-Werte, Rec. 709) und Sättigung der Lampenfarben
  const lum = (c) => (0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255)) / 255;
  const { licht: rueck, linse: vorn } = LAMPE_AUS;
  ok(lum(rueck) < 0.6 * lum(PAL.red) && ((rueck >> 16) & 255) > ((rueck >> 8) & 255), `Rücklicht aus ${rueck.toString(16)} (Helligkeit ${lum(rueck).toFixed(2)}, an ${lum(PAL.red).toFixed(2)})`);
  ok(lum(vorn) < 0.65 && lum(LAMPE_AUS.tagfahr) < 0.65, `Scheinwerfer aus ${vorn.toString(16)} (Helligkeit ${lum(vorn).toFixed(2)})`);
  // die Zeile stehender Wagen in der Palette: Kein Teil leuchtet, die Leuchten tragen die Farben von LAMPE_AUS, und keine
  // ist so hell und rot wie ein Rücklicht im Betrieb. Jeder Wagen hat vorn und hinten welche, nah wie fern
  const an = new Color(PAL.red);
  for (const [name, spalte] of Object.entries(TEIL)) {
    const { f, licht, vorn: weiss, nachts } = paletteLesen(0x3f8fd0, spalte, 'steht');
    ok(licht === 0 && weiss === 0 && nachts === 0, `stehender Wagen: ${name} leuchtet (${licht}, ${weiss}, ${nachts})`);
    if (LAMPE_AUS[name] !== undefined) ok(new Color(LAMPE_AUS[name]).toArray().every((v, i) => Math.abs(v - f[i]) < 0.01), `stehender Wagen: ${name} hat die Farbe ${f.map((v) => v.toFixed(2))} statt der von LAMPE_AUS`);
    if (['licht', 'lichtGlas', 'bremse'].includes(name)) ok(f[0] < 0.5 * an.r, `stehender Wagen: ${name} ist so rot wie ein Rücklicht im Betrieb (${f.map((v) => v.toFixed(2))})`);
  }
  for (const m of [standMaterial(), standMaterial(0x3f8fd0)]) ok(m.emissiveIntensity === 0, `Das Material stehender Wagen leuchtet (${m.emissiveIntensity})`);
  let formen = 0;
  for (const typ of [...Object.keys(CAR_TYPES), 'lkw']) for (const form of ['nah', 'mitte', 'fern']) {
    const da = new Set(wagenFlaechen(typ, form).map((t) => t.teil));
    ok(da.has('licht') && da.has('linse'), `stehender Wagen ${typ} (${form}): Rücklichter oder Scheinwerfer fehlen`);
    formen++;
  }
  console.log(`  stehende Wagen (${formen} Formen): Rücklicht ${rueck.toString(16)} (Helligkeit ${lum(rueck).toFixed(2)} statt ${lum(PAL.red).toFixed(2)}), Scheinwerfer ${vorn.toString(16)} (${lum(vorn).toFixed(2)} statt ${lum(0xfff4cc).toFixed(2)})`);
}

// --- 8. Gegenverkehr auf Orts- und Landstraßen --------------------------------------------------------------------
console.log('8. Gegenverkehr:');
{
  // Fahrzeuge ohne Bild, mit den Maßen der echten (models/vehicles.js)
  const make = (kind) => ({ group: new Group(), length: CAR_TYPES[kind].L, width: CAR_TYPES[kind].half * 2 + 0.12 });
  Math.random = mulberry32(21);
  const trip = new Trip({ rng: Math.random });
  const goals = ['Hanau', 'Gelnhausen', 'Fulda', 'Frankfurt am Main', 'Offenbach am Main', 'Aschaffenburg'].map(findPlace).filter((i) => i >= 0);
  let gi = 0;
  trip.setTarget(goals[gi]);
  const G = new Gegenverkehr(null, { rnd: mulberry32(5), make });
  const P = { s: trip.s, x: trip.x, speed: 0, len: 4.7, w: 1.92 };
  const st = { steps: 0, wrong: 0, fast: 0, lane: 0, crash: 0, max: 0, km: { stadt: 0, land: 0 }, seen: { stadt: new Set(), land: new Set() }, kinds: {}, ab: 0, insel: 0, platz: new Set(), born: [], grown: [], weg: [] };
  const vorbei = new Map(); // wer schon vorbei ist → so weit ist er hinter dem Wagen (m)
  let t = 0;
  // (45 min: so viele Entgegenkommende, dass auch Transporter und Wohnmobile dabei sind)
  for (let i = 0; i < (45 * 60) / DT; i++) {
    const prof = trip.profile();
    P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
    P.s += P.speed * DT;
    P.x = autoTarget(trip);
    trip.update(P.s, P.x);
    // angekommen: das nächste Ziel
    if (trip.target < 0) trip.setTarget(goals[(gi = (gi + 1) % goals.length)]);
    t += DT;
    const ev = G.update(DT, trip, P, trip.shears(), t);
    st.crash += ev.length;
    const k = twoWay(trip.section);
    if (k) st.km[k] += (P.speed * DT) / 1000;
    st.max = Math.max(st.max, G.cars.length);
    for (const c of G.cars) {
      st.steps++;
      const ahead = c.s > P.s + 2;
      const at = G.allowed(trip.cur, c.s);
      if (ahead && !at) st.wrong++;
      const csec = c.sec;
      if (!twoWay(csec)) st.ab++;
      // am Brunnenplatz links um die Insel herum, sonst in der Mitte seiner Spur
      const q = squareOf(csec);
      const amPlatz = q && Math.abs(c.s - q.s) < q.r + SQUARE.run;
      if (amPlatz) st.platz.add(c);
      if (amPlatz && Math.hypot(c.x - q.x, c.s - q.s) < q.r + c.w / 2) st.insel++;
      const lim = twoWay(csec) === 'stadt' ? 50 : 95;
      if (c.speed > lim / 3.6 + 0.01) st.fast++;
      if (!amPlatz && Math.abs(c.x - oncomingX(csec)) > 0.45) st.lane++;
      st.seen[twoWay(csec) || 'stadt'].add(c);
      st.kinds[c.kind] = (st.kinds[c.kind] || 0) + 1;
      // er wächst aus der Straße (traffic.js APPEAR), statt im Ort vor dem Nebel aus dem Nichts aufzutauchen
      if (c.v.group.visible && c.age <= DT + 1e-9) st.born.push(c.v.group.scale.x);
      if (c.v.group.visible && c.age >= APPEAR) st.grown.push(c.v.group.scale.x);
    }
    // wer vorbei ist, fährt im Innenspiegel davon, bis ihn der Dunst verschluckt (Audit 11, R73-A10)
    for (const [c, d] of vorbei) {
      if (G.cars.includes(c)) continue;
      st.weg.push(d);
      vorbei.delete(c);
    }
    for (const c of G.cars) if (c.s < P.s) vorbei.set(c, P.s - c.s);
  }
  ok(st.born.length >= 5 && st.born.every((k) => k < 0.05), `Gegenverkehr erscheint gleich in voller Größe (${st.born.length} Fälle, größter ${Math.max(...st.born).toFixed(2)})`);
  ok(st.grown.length && st.grown.every((k) => k === 1), 'Gegenverkehr wird nicht voll groß');
  const sichtbar = st.weg.filter((d) => backFog(d) < 0.9);
  ok(st.weg.length >= 20 && !sichtbar.length, `Gegenverkehr verschwindet im Innenspiegel vor aller Augen: ${sichtbar.length} von ${st.weg.length}, der nächste schon ${Math.min(...st.weg).toFixed(0)} m hinter dem Wagen`);
  const nS = st.seen.stadt.size;
  const nL = st.seen.land.size;
  ok(nS >= 5 && nL >= 5, `zu wenig Gegenverkehr: ${nS} im Ort, ${nL} draußen`);
  ok(st.wrong === 0 && st.ab === 0 && st.insel === 0, `Gegenverkehr am falschen Ort: ${st.wrong}× außerhalb, ${st.ab}× ohne Gegenspur, ${st.insel}× auf der Brunneninsel`);
  ok(st.platz.size >= 3, `Am Brunnenplatz kommen ihm nur ${st.platz.size} entgegen`);
  ok(st.fast === 0 && st.lane === 0, `Gegenverkehr zu schnell ${st.fast}×, neben der Spur ${st.lane}×`);
  ok(st.crash === 0, `${st.crash} Rempler, obwohl der Wagen in seiner Spur blieb`);
  ok(st.max <= GEGEN.max, `${st.max} Fahrzeuge zugleich (höchstens ${GEGEN.max})`);
  ok(Object.keys(st.kinds).some((k) => k === 'transporter' || k === 'wohnmobil'), `nur Autos: ${Object.keys(st.kinds).join(', ')}`);
  // in die Gegenspur geraten: Stehend wartet der Entgegenkommende davor, hineinfahren gibt genau einen Rempler
  // (eine neue Fahrt bis zur ersten Landstraße mit 160 m Gegenspur voraus)
  let drift = null;
  Math.random = mulberry32(21);
  const trip2 = new Trip({ rng: Math.random });
  trip2.setTarget(goals[2]);
  P.s = trip2.s;
  for (let i = 0; i < (20 * 60) / DT && !drift; i++) {
    const prof = trip2.profile();
    P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
    P.s += P.speed * DT;
    P.x = autoTarget(trip2);
    trip2.update(P.s, P.x);
    if (twoWay(trip2.section) === 'land' && G.clearPath(trip2.cur, P.s, P.s + 160)) drift = true;
  }
  ok(drift, 'keine Landstraße mit 160 m Gegenspur gefunden');
  if (drift) {
    const D2 = new Gegenverkehr(null, { rnd: mulberry32(9), make });
    const sec = trip2.section;
    P.x = oncomingX(sec) + 0.1;
    P.speed = 0;
    const c = D2.spawn(trip2.cur, P.s + 95, sec);
    c.speed = 25;
    let ev = 0;
    for (let i = 0; i < 8 / DT; i++) ev += D2.update(DT, trip2, P, trip2.shears(), i * DT).length;
    const gap = c.s - P.s - (c.len + P.len) / 2;
    ok(ev === 0 && c.speed < 0.05 && gap > 0.5 && gap < 12, `stehend in der Gegenspur: ${ev} Rempler, der andere steht ${gap.toFixed(1)} m davor mit ${(c.speed * 3.6).toFixed(1)} km/h`);
    // jetzt fährt der Spieler mit 18 km/h hinein
    const hits = [];
    for (let i = 0; i < 4 / DT; i++) {
      P.speed = 5;
      P.s += P.speed * DT;
      for (const e of D2.update(DT, trip2, P, trip2.shears(), 8 + i * DT)) hits.push(e);
      if (hits.length) P.s = Math.min(P.s, c.s - (c.len + P.len) / 2 - 0.35);
    }
    ok(hits.length >= 1 && hits[0].type === 'crash' && hits[0].car.oncoming && hits[0].ds > 0 && D2.stats.crashes === 1, `hineingefahren: ${hits.length} Ereignisse, ${D2.stats.crashes} Rempler`);
    console.log(`  ${(st.km.stadt + st.km.land).toFixed(1)} km mit Gegenspur (Ort ${st.km.stadt.toFixed(1)} km, draußen ${st.km.land.toFixed(1)} km): ${nS} Entgegenkommende im Ort (${(nS / Math.max(0.01, st.km.stadt)).toFixed(1)} je km), ${nL} draußen (${(nL / Math.max(0.01, st.km.land)).toFixed(1)} je km), höchstens ${st.max} zugleich · Typen ${Object.entries(st.kinds).map(([k, n]) => `${k} ${Math.round((100 * n) / st.steps)} %`).join(', ')} · 0 Rempler in der eigenen Spur · in der Gegenspur: steht ${gap.toFixed(1)} m davor, hineingefahren ${D2.stats.crashes} Rempler`);
  }
}

// --- 9. Ladezeit: Ladeanzeige, Shader für ihr Ziel, Fahrzeugnetze später, Marken ---------------------------------
console.log('9. Ladezeit:');
{
  const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const html = read('docs/index.html');
  const css = read('docs/style.css');
  const build = read('build.mjs');
  const main = mainSource();
  ok(/<div class="load-bar" aria-hidden="true"><i><\/i><\/div>/.test(html) && html.indexOf('load-bar') > html.indexOf('id="loading"') && html.indexOf('load-bar') < html.indexOf('<noscript>'), 'index.html: keine Ladeanzeige im Ladebild');
  ok(/performance\.mark\('ma:inject'\)/.test(html) && /performance\.mark\(\\'ma:run\\'\)/.test(build), 'Marken ma:inject (index.html) und ma:run (build.mjs) fehlen');
  ok(/\.load-bar \{ position: absolute; left: 0; right: 0; bottom: env\(safe-area-inset-bottom, 0px\); height: 3px;/.test(css) && /\.load-bar i \{[^}]*transform-origin: 0 50%;[^}]*animation: loadcreep 16s step-end forwards;/.test(css), 'style.css: Ladeanzeige am Rand fehlt');
  // in Stufen (step-end): wenige neue Bilder des Ladebilds statt eines je Bildschirmtakt, stetig wachsend bis 0,9
  const kf = (css.match(/@keyframes loadcreep \{([\s\S]*?\} )\}/) || ['', ''])[1];
  const steps = [...kf.matchAll(/(\d+)% \{ transform: scaleX\(([\d.]+)\); \}/g)].map((m) => [+m[1], +m[2]]);
  ok(steps.length >= 6 && steps.length <= 12 && steps[0][0] === 0 && steps[steps.length - 1][0] === 100 && steps[steps.length - 1][1] === 0.9 && steps.every((q, i) => !i || (q[0] > steps[i - 1][0] && q[1] > steps[i - 1][1])), `style.css: Stufen der Ladeanzeige ${JSON.stringify(steps)}`);
  // (das Vorab-Übersetzen steht in main/aufwaermen.js, in drei Teilen: Bis zum ersten yield – an seiner Stelle in boot
  // eingesetzt – legt es nur die Muster an, dann kommt, während das Menü schon da ist, was der Titel zeigt, danach der Rest)
  const warm = main.slice(main.indexOf('function* warmPrograms()'));
  const stueck = warm.slice(0, warm.indexOf('\n}\n'));
  const teil = stueck.indexOf('yield;');
  const boot = main.slice(main.indexOf('function titelSteht()'), main.indexOf('// Debug-Schnittstelle')).replace('warmBeginnen();', stueck.slice(0, teil));
  const order = ["mark('ma:frame')", "classList.add('done')", 'setTimeout(prewarmVehicles, 300)', "mark('ma:init')", 'xxlStart(true)', "mark('ma:world')", 'warmZuEnde();', "state = 'title'", "menus.show('title', save)", "classList.add('menue')", "mark('ma:menue')", 'requestAnimationFrame(frame);'];
  const danach = ['probebild();', 'yield;', 'const gebraucht = probebild();', 'yield* welt.fern(sky.far, tesla.root, gebraucht.fern);', 'yield* welt.schatten(worldRT, gebraucht.schatten);', 'welt.auftrag(worldRT, camera, gebraucht.welt);', 'renderer.compile(compScene, compCam)', 'yield;', 'yield* welt.zeichnen(worldRT, gebraucht.welt);', 'renderer.render(compScene, compCam)', 'titel = true;', 'yield WARTE;', 'welt.auftrag(worldRT, camera);', 'yield;', 'studio.auftrag(facecam.rt, facecam.camera);', 'innen.auftrag(null, camera);', 'yield;', 'yield* welt.fern(sky.far, tesla.root);', 'yield* welt.schatten(worldRT);', 'yield* welt.zeichnen(worldRT);', 'yield* innen.zeichnen(', 'yield* studio.zeichnen(', 'vorabBild();', 'cockpit.screen.vorwaermen();'];
  const fehlt = (liste, text) => {
    let at = 0;
    return liste.filter((k) => {
      const i = text.indexOf(k, at);
      if (i < 0) return true;
      at = i + k.length;
      return false;
    });
  };
  const miss = fehlt(order, boot);
  ok(boot.length > 0 && miss.length === 0, `main.js boot: Schritte fehlen oder stehen anders: ${miss.join(' | ')}`);
  const spaeter = fehlt(danach, stueck.slice(teil));
  ok(teil > 0 && spaeter.length === 0, `main/aufwaermen.js: Schritte nach dem Menü fehlen oder stehen anders: ${spaeter.join(' | ')}`);
  // vor dem Menü zeichnet das Aufwärmen nichts: Jedes erste Zeichnen eines Programms kostet dort etwa 50 ms, und der Titel
  // braucht nur jedes dritte (29.12.2026, auf dem Laptop des Eigentümers 3,5 s)
  ok(!/\.render\(|\.compile\(|\.warm\(|zeichnen\(|schatten\(|vorabBild\(|probebild\(|auftrag\(/.test(stueck.slice(0, teil)), 'main/aufwaermen.js: Vor dem Menü wird schon gezeichnet, es kommt damit Sekunden später');
  ok(!/async function boot|await /.test(boot), 'main.js: der Start wartet zwischendurch (er läuft in einem Zug wie bisher)');
  ok(/^performance\.mark\('ma:main'\);$/m.test(main) && /function startRun\(\) \{\n  performance\.mark\('ma:start'\);\n  warmZuEnde\(\);/.test(main) && /performance\.mark\('ma:started'\);\n\}/.test(main), 'main.js: Marken ma:main, ma:start, ma:started fehlen, oder die Fahrt beginnt, bevor alle Programme da sind (warmZuEnde)');
  // solange am Titel noch Programme entstehen, dauert ein Bild so lange, wie das eben dauert: „Auto“ stellte die Schärfe herunter
  ok(/function adaptResolution\(dt\) \{[^}]*?!warmFertig\(\)[^}]*?return false;/.test(main), 'main.js adaptResolution: Die Qualität „Auto“ misst schon, während am Titel noch Programme entstehen');
  ok(!/^prewarmVehicles\(\);$/m.test(main), 'main.js: die Fahrzeugnetze werden noch vor dem Titel gebaut');
  console.log(`  Ladeanzeige am unteren Rand in ${steps.length} Stufen, Shader der Welt und der Facecam für ihr Render-Ziel, Fahrzeugnetze erst nach dem ersten Titelbild, das Menü vor den Programmen, zuerst die des Titels, Marken ma:inject, run, main, init, world, menue, frame, compiled, start, started`);
}

if (fails) {
  console.log(`testlauf4-test: ${fails} FEHLER (${checks} Prüfungen)`);
  process.exit(1);
}
console.log(`testlauf4-test: alles gut (${checks} Prüfungen)`);
