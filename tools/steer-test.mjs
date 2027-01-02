// Prüfstand der Lenkung (npm test): Sprungantworten und jede Zeile der Zieltabelle aus dem Auftrag bei 30, 60 und
// 144 Bildern pro Sekunde, trocken und nass, bei 60, 130 und 230 km/h; dazu Kurven (Drift nach Formel, Haftgrenze,
// Kurvenhilfe), Spurwechsel per Tipp, Spurhalteassistent, Tempomat, Steigung, Leitplanken, Tastenlogik, Touch-Kennlinie
// und das Schadensmodell. Alles reines Node, ohne Browser.
//
//   node tools/steer-test.mjs [--verbose]
import { Player, KMH, BRAKES, REVERSE } from '../src/game/player.js';
import { STEER, RANGIEREN, CURVE_ASSIST, LANE_ASSIST, softclip, steerParams, calmSteer, agileSteer, speedSteer } from '../src/game/steering.js';
import { SteerKeys, Input, PAD_DRIVE, stickCurve, stepTimes } from '../src/input.js';
import { readFileSync } from 'node:fs';
import { dragToAnalog, swipeDir, TOUCH_DEAD } from '../src/ui/touch-model.js';
import { STOP_CTL } from '../src/scenes/stop.js';
import { Damage, ZONES, damageLine } from '../src/game/damage.js';
import { Chassis, CHASSIS } from '../src/game/chassis.js';
import { ROAD } from '../src/textures.js';
import { SHOP } from '../src/data.js';
import { Trip, J, PROFILES } from '../src/game/trip.js';
import { limitsFor, autoDrive, autoTarget } from '../src/world/xxl/plan.js';
import { places } from '../src/map/graph.js';
import { mulberry32 } from '../src/util.js';
import { Baustelle } from '../src/game/baustelle.js';
import { BAU, BAU_LEN, bakenBetween, bauGasse, bauShift, bauShiftRate } from '../src/world/baustelle-plan.js';
import { readdirSync } from 'node:fs';

const VERBOSE = process.argv.includes('--verbose');
let checks = 0;
let fails = 0;
function check(name, ok, detail = '') {
  checks++;
  if (!ok) fails++;
  if (!ok || VERBOSE) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' – ' + detail : ''}`);
}
const section = (t) => console.log('\n' + t);
const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : String(v));
const LANE = (i) => ROAD.laneCenter(i);
const WIDE = { left: -60, right: 60, lanes: [-3.75, 0, 3.75, 7.5, 11.25].map((x) => x) };

/**
 * Eine Fahrt mit einem Tastenskript. edges: [[Zeit (s), Richtung −1/0/1]] in absoluten Zeiten. Das Tempo hält der
 * Tempomat exakt (ohne Gas und Bremse bleibt aAuto 0), damit nur die Querdynamik zählt.
 */
function drive(o = {}) {
  const { fps = 60, kmh = 130, wet = 0, kappa = 0, edges = [], dur = 2, opts = {}, x0 = 0, grade = 0, limits = WIDE, analog = null, lane = null } = o;
  const p = new Player();
  p.configure({ cruise: true, laneAssist: 'aus', curveAssist: 'aus', tip: false, sens: 1, ...opts });
  p.reset(kmh > 195 ? { vmax: 3 } : {});
  p.setLimits(limits);
  p.x = x0;
  p.speed = kmh * KMH;
  p.cruiseSet = p.speed;
  const dt = 1 / fps;
  const out = [];
  let t = 0;
  let ei = 0;
  let key = 0;
  const n = Math.round(dur * fps);
  for (let f = 0; f < n; f++) {
    const log = [];
    while (ei < edges.length && edges[ei][0] <= t + dt + 1e-12) {
      log.push([Math.min(1, Math.max(0, (edges[ei][0] - t) / dt)), edges[ei][1]]);
      key = edges[ei][1];
      ei++;
    }
    const k = typeof kappa === 'function' ? kappa(p.s, t) : kappa;
    const an = analog ? analog(t) : 0;
    const ctl = { steer: key || an, steerKey: key, steerLog: log, analog: an, throttle: 0, brake: 0, lane: lane ? lane(t, dt) : 0 };
    p.update(dt, ctl, { wet, kappa: k, grade });
    t += dt;
    out.push({ t, x: p.x, vx: p.vx, vs: p.vs, vc: p.vc, u: p.u, a: p.latAcc, wheel: p.wheel, psi: p.psi, under: p.understeer, v: p.speed, lc: p.laneChanging, ev: p.events.map((e) => e.type) });
  }
  return { r: out, p };
}

/** Bahn zu einer Zeit (lineare Interpolation zwischen Bildern; Bildzeiten verschiedener Raten treffen sich bei k/6 s). */
function xAt(r, t) {
  if (t <= r[0].t) return r[0].x;
  for (let i = 1; i < r.length; i++) {
    if (r[i].t >= t - 1e-9) {
      const a = r[i - 1];
      const b = r[i];
      return a.x + ((b.x - a.x) * (t - a.t)) / (b.t - a.t);
    }
  }
  return r[r.length - 1].x;
}

// --- Kennzahlen eines Tipps, Haltens, Loslassens -----------------------------------------------------------------
const T0 = 0.1037; // bewusst nicht auf einem Bildrand
const TAPS = [40, 50, 60, 90]; // Tipp-Dauern (ms) der Zieltabelle
function tapStats(ms, o = {}) {
  const { r } = drive({ ...o, edges: [[T0, 1], [T0 + ms / 1000, 0]], dur: 1.6 });
  const xf = r[r.length - 1].x;
  const settled = r.find((q) => q.t > T0 && Math.abs(q.x - xf) < 0.01 && Math.abs(q.vx) < 0.05 && r.every((z) => z.t < q.t || Math.abs(z.x - xf) < 0.01));
  let mono = true;
  for (let i = 1; i < r.length; i++) if (r[i].x < r[i - 1].x - 1e-6) mono = false;
  const max = Math.max(...r.map((q) => q.x));
  return { shift: xf, settle: settled ? settled.t - T0 : Infinity, over: max - xf, mono };
}
function holdStats(o = {}) {
  const { r } = drive({ ...o, edges: [[T0, 1]], dur: 1.4 });
  const vmax = r[r.length - 1].vx;
  const q95 = r.find((q) => q.vx >= 0.95 * vmax);
  const q25 = r.find((q) => q.vx >= 0.25 * vmax);
  // sanft: Beschleunigung beginnt bei null (kein Sprung im ersten Bild)
  const peak = Math.max(...r.map((q) => q.a));
  const first = r.find((q) => q.t > T0);
  // fortschreitend: Anteil der vollen Querfahrt 0,1 und 0,2 s nach dem Drücken; die Querfahrt wächst stetig (nie zurück)
  const at = (dt) => xAt(r.map((q) => ({ t: q.t, x: q.vx })), T0 + dt) / vmax;
  let mono = true;
  for (let i = 1; i < r.length; i++) if (r[i].vx < r[i - 1].vx - 1e-9) mono = false;
  // ein einziger Buckel in der Querbeschleunigung: nach dem Gipfel steigt sie bis 95 % nicht wieder an (keine Kerbe,
  // also kein „Ruck, Pause, Ruck“)
  const ip = r.findIndex((q) => q.a === peak);
  let low = Infinity;
  let notch = 0;
  for (let i = ip; i < r.length && r[i].vx < 0.95 * vmax; i++) {
    low = Math.min(low, r[i].a);
    notch = Math.max(notch, r[i].a - low);
  }
  return { vmax, t95: q95.t - T0, t25: q25.t - T0, at1: at(0.1), at2: at(0.2), mono, peak, firstA: first.a, notch };
}
/** Kurz loslassen und wieder drücken mitten im Halten (Taste prellt, oder der Spieler setzt nach): Einbruch der Querfahrt. */
function repressStats(gap, o = {}) {
  const tr = T0 + 0.7;
  const { r } = drive({ ...o, edges: [[T0, 1], [tr, 0], [tr + gap, 1]], dur: 2 });
  const v0 = r.find((q) => q.t >= tr - 1e-9).vx;
  const after = r.filter((q) => q.t > tr);
  const vmin = Math.min(...after.map((q) => q.vx));
  const iMin = after.findIndex((q) => q.vx === vmin);
  const back = after.find((q, i) => i > iMin && q.vx >= 0.95 * v0);
  return { dip: vmin / v0, back: back ? back.t - tr : Infinity };
}
function laneStats(o = {}) {
  // Haltezeit, nach der der Wagen genau eine Spur (3,75 m) weiter steht
  let lo = 0.3;
  let hi = 2.5;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    const { r } = drive({ ...o, edges: [[T0, 1], [T0 + m, 0]], dur: 3.5 });
    if (r[r.length - 1].x < 3.75) lo = m;
    else hi = m;
  }
  const { r } = drive({ ...o, edges: [[T0, 1], [T0 + lo, 0]], dur: 3.5 });
  const q95 = r.find((q) => q.x >= 0.95 * 3.75);
  const max = Math.max(...r.map((q) => q.x));
  return { hold: lo, t95: q95.t - T0, over: max - r[r.length - 1].x };
}
function releaseStats(o = {}) {
  const tr = T0 + 1.0;
  const { r } = drive({ ...o, edges: [[T0, 1], [tr, 0]], dur: 2.6 });
  const v0 = r.find((q) => q.t >= tr - 1e-9).vx;
  const stop = r.find((q) => q.t > tr && Math.abs(q.vx) < 0.05 * v0);
  const xr = xAt(r, tr);
  const xf = r[r.length - 1].x;
  const max = Math.max(...r.map((q) => q.x));
  return { stop: stop.t - tr, slide: xf - xr, over: (max - xf) / Math.max(1e-9, xf - xr) };
}
function reversalStats(o = {}) {
  const tr = T0 + 0.9;
  // links halten, dann rechts drücken, während links noch gehalten wird (zuletzt gedrückte gewinnt: Richtung +1)
  const { r } = drive({ ...o, edges: [[T0, -1], [tr, 1]], dur: 1.6 });
  const q = r.find((z) => z.t > tr && z.vx > 0);
  return { t: q ? q.t - tr : Infinity };
}

// --- 1. Zieltabelle bei allen Bildraten, trocken und nass, drei Tempi --------------------------------------------
section('Zieltabelle (3.1) bei 30/60/144 Bildern pro Sekunde, trocken/nass, 60/130/230 km/h');
const table = {};
for (const fps of [30, 60, 144]) {
  for (const wet of [0, 1]) {
    for (const kmh of [60, 130, 230]) {
      const o = { fps, wet, kmh };
      const tag = `${fps} fps, ${wet ? 'nass' : 'trocken'}, ${kmh} km/h`;
      // Taste geht runter: Bewegung im selben Bild (der Druck liegt mitten im Bild)
      {
        const tp = T0 + 0.43 / fps;
        const { r } = drive({ ...o, edges: [[tp, 1]], dur: 0.3 });
        const fr = r.find((q) => q.t > tp);
        check(`${tag}: Taste wirkt im selben Bild`, fr.x > 0 && fr.u > 0 && fr.vx > 0, `x ${(fr.x * 1e6).toFixed(1)} µm, Lenkbefehl ${f3(fr.u)} am Ende des Bildes`);
      }
      const taps = TAPS.map((ms) => tapStats(ms, o));
      const hold = holdStats(o);
      const lane = laneStats(o);
      const rel = releaseStats(o);
      const rev = reversalStats(o);
      table[tag] = { taps, hold, lane, rel, rev };
      const wetK = wet ? 1.35 : 1;
      // schnell ruhiger (Fahrgefühl Paket C, STEER.calm): Gehaltenes wächst dort nur auf calm der vollen Querfahrt
      const calm = calmSteer(kmh / 3.6);
      // Nachtrag 11:23: der kürzeste natürliche Tipp (40–60 ms) versetzt nur 0,15–0,3 m, ein etwas längerer etwas mehr
      for (const [i, ms] of TAPS.entries()) {
        const T = taps[i];
        if (ms <= 60) {
          const lo = wet ? 0.12 : 0.15;
          check(`${tag}: Tipp ${ms} ms versetzt ${lo.toFixed(2).replace('.', ',')}–0,3 m`, T.shift >= lo && T.shift <= 0.3, `${f3(T.shift)} m`);
        }
        check(`${tag}: Tipp ${ms} ms steht nach ≤ ${f3(0.35 * wetK)} s, ohne Überschwingen`, T.settle <= 0.35 * wetK && T.over < 0.001 && T.mono, `${f3(T.settle)} s, über ${(T.over * 1000).toFixed(2)} mm`);
      }
      check(`${tag}: Tipp 90 ms versetzt etwas mehr als 60 ms (≥ 3 cm)`, taps[3].shift >= taps[2].shift + 0.03, `${f3(taps[2].shift)} → ${f3(taps[3].shift)} m`);
      // Halten fortschreitend (Nachtrag 11:23): sofort spürbar, aber sanft (kurzes Halten = kleine Korrektur), dann stetig
      // auf die volle Querfahrt – ohne Ruck beim Drücken und mit einem einzigen Buckel in der Querbeschleunigung
      check(`${tag}: Halten – nach 0,1 s ${(30 / wetK).toFixed(0)}–45 %, nach 0,2 s ≤ 80 % der vollen Querfahrt`, hold.at1 >= 0.3 / wetK && hold.at1 <= 0.45 / calm && hold.at2 <= 0.8 / calm, `${(hold.at1 * 100).toFixed(0)} % / ${(hold.at2 * 100).toFixed(0)} %`);
      check(`${tag}: Halten – 95 % nach 0,28–${f3(0.45 * wetK)} s, stetig, ohne Ruck beim Drücken, ohne Kerbe`, hold.t95 >= 0.28 && hold.t95 <= 0.45 * wetK && hold.mono && hold.firstA < 0.35 * hold.peak && hold.notch < 0.02 * hold.peak, `${f3(hold.t95)} s, ${f3(hold.vmax)} m/s, erstes Bild ${f3(hold.firstA)} von ${f3(hold.peak)} m/s², Kerbe ${f3(hold.notch)} m/s²`);
      // kurz losgelassen und wieder gedrückt: weiter, wo das Lenkrad steht (der sanfte Anfang beginnt nicht von vorn)
      const rp = repressStats(0.02, o);
      check(`${tag}: 20 ms loslassen und wieder drücken – Querfahrt bricht höchstens auf 70 % ein, nach ≤ ${f3(0.3 * wetK)} s wieder 95 %`, rp.dip >= 0.7 && rp.back <= 0.3 * wetK, `tiefster Wert ${(rp.dip * 100).toFixed(0)} %, wieder 95 % nach ${f3(rp.back)} s`);
      check(`${tag}: eine Spur (3,75 m) in 0,75–${f3(0.95 / calm)} s`, lane.hold >= 0.75 && lane.hold <= (0.95 * wetK) / calm && lane.t95 <= (1.0 * wetK) / calm, `Halten ${f3(lane.hold)} s, 95 % nach ${f3(lane.t95)} s`);
      check(`${tag}: Loslassen – steht nach ≤ ${f3(0.2 * wetK)} s, Überschwingen < 3 %`, rel.stop <= 0.2 * wetK && rel.over < 0.03, `${f3(rel.stop)} s, Nachlauf ${f3(rel.slide)} m, über ${(rel.over * 100).toFixed(2)} %`);
      check(`${tag}: Gegenlenken – nach ≤ ${f3(0.18 * wetK)} s in der Gegenrichtung`, rev.t <= 0.18 * wetK, `${f3(rev.t)} s`);
    }
  }
}
// Vergleiche zwischen den Zeilen
for (const fps of [30, 60, 144]) {
  const d = table[`${fps} fps, trocken, 130 km/h`];
  const hi = table[`${fps} fps, trocken, 230 km/h`];
  const w = table[`${fps} fps, nass, 130 km/h`];
  // (Fahrgefühl Paket C: schnell ruhiger – bei 230 dauert der gehaltene Spurwechsel gut 10 bis 25 % länger)
  check(`${fps} fps: 230 km/h – Spurwechsel ruhiger als bei 130 km/h (+10 bis +25 %)`, hi.lane.hold / d.lane.hold >= 1.1 && hi.lane.hold / d.lane.hold <= 1.25, `${f3(hi.lane.hold)} gegen ${f3(d.lane.hold)} s`);
  check(`${fps} fps: 230 km/h – nie zappeliger (Spitzen-Querbeschleunigung nicht höher)`, hi.hold.peak <= d.hold.peak * 1.001, `${f3(hi.hold.peak)} gegen ${f3(d.hold.peak)} m/s²`);
  const resp = w.hold.t95 / d.hold.t95;
  check(`${fps} fps: nass höchstens 35 % langsamer, aber spürbar weicher`, resp <= 1.35 && resp >= 1.1 && w.lane.hold / d.lane.hold <= 1.35, `Aufbau ×${resp.toFixed(2)}, Spurwechsel ×${(w.lane.hold / d.lane.hold).toFixed(2)}`);
}
{
  const slow = holdStats({ kmh: 30 });
  const d = holdStats({ kmh: 130 });
  // (relativ zur Lenkung je nach Tempo: im Ort wendiger, bei 130 schon etwas ruhiger)
  const want = (0.75 * agileSteer(30 / 3.6)) / speedSteer(130 / 3.6);
  check(`unter 40 km/h proportional sanfter (30 km/h: 75 % der Querfahrt, mal Lenkung je Tempo = ${(want * 100).toFixed(0)} %)`, Math.abs(slow.vmax / d.vmax - want) < 0.01, `${f3(slow.vmax)} gegen ${f3(d.vmax)} m/s`);
  const t = table['60 fps, trocken, 130 km/h'];
  console.log(`  130 km/h trocken, 60 fps: Tipp ${TAPS.join('/')} ms → ${t.taps.map((q) => f3(q.shift)).join(' / ')} m, steht nach ${t.taps.map((q) => f3(q.settle)).join(' / ')} s; Halten ${(t.hold.at1 * 100).toFixed(0)} % nach 0,1 s, ${(t.hold.at2 * 100).toFixed(0)} % nach 0,2 s, 95 % nach ${f3(t.hold.t95)} s (${f3(t.hold.vmax)} m/s); Spur: ${f3(t.lane.hold)} s halten, 95 % nach ${f3(t.lane.t95)} s; Loslassen ${f3(t.rel.stop)} s (Nachlauf ${f3(t.rel.slide)} m); Gegenlenken ${f3(t.rev.t)} s`);
}

// --- 2. Bildraten-Unabhängigkeit -------------------------------------------------------------------------------
section('Gleiches Tastenskript, gleiche Bahn (30/60/144 fps, höchstens 2 cm)');
const SCRIPT = [[0.21, 1], [0.283, 0], [0.9, -1], [1.62, 0], [1.7, 1], [1.76, 0], [2.3, -1], [2.36, 1], [2.9, 0], [3.1, -1], [3.17, 0], [3.4, 1], [4.3, 0]];
function fpsDiff(o) {
  const rs = [30, 60, 144].map((fps) => drive({ ...o, fps, edges: SCRIPT, dur: 5.5 }).r);
  let md = 0;
  for (let k = 1; k <= 32; k++) {
    const xs = rs.map((r) => xAt(r, k / 6));
    md = Math.max(md, Math.max(...xs) - Math.min(...xs));
  }
  return md;
}
for (const wet of [0, 1]) {
  for (const kmh of [60, 130, 230]) {
    const md = fpsDiff({ wet, kmh });
    check(`${wet ? 'nass' : 'trocken'}, ${kmh} km/h: Bahnabweichung ≤ 2 cm`, md <= 0.02, `${(md * 1000).toFixed(2)} mm`);
  }
}
{
  // mit Spurhalteassistent und Spurwechsel per Tipp
  const md1 = fpsDiff({ opts: { laneAssist: 'sanft' }, limits: {}, x0: LANE(2) });
  check('mit Spurhalteassistent: Bahnabweichung ≤ 2 cm', md1 <= 0.02, `${(md1 * 1000).toFixed(2)} mm`);
  const md2 = fpsDiff({ opts: { tip: true, laneAssist: 'sanft' }, limits: {}, x0: LANE(1) });
  check('mit Spurwechsel per Tipp: Bahnabweichung ≤ 2 cm', md2 <= 0.02, `${(md2 * 1000).toFixed(2)} mm`);
}
{
  // Unter 20 Bildern je Sekunde rechnet main.js frame() ein Bild in mehreren Schritten zu höchstens 1/20 s, jeder fragt
  // die Eingabe zu seiner Zeit ab (input.js stepTimes, SteerKeys.take). Die echte Eingabe in dieser Schleife: Der Browser
  // stellt alle Tasten eines Bilds vor dem Bild zu, dann kommen die Schritte. Dasselbe Tastenskript fährt bei 10, 6 und
  // 4 Bildern je Sekunde dieselbe Bahn wie bei 60, und jeder Tipp versetzt den Wagen gleich weit. (Audit 9, Befund ZT2,
  // 16.12.2026: Alle Schritte fragten mit derselben Zeit ab, der erste nahm alle Kanten des Bilds – ein Tipp von 90 ms
  // versetzte bei 10 fps 0,150 m, bei 6 fps 0,414 m statt 0,224 m)
  const viaInput = (fps, edges, dur) => {
    let clock = 5000;
    Object.defineProperty(performance, 'now', { value: () => clock, configurable: true });
    const input = new Input();
    const p = new Player();
    p.configure({ cruise: true, laneAssist: 'aus', curveAssist: 'aus', tip: false, sens: 1 });
    p.reset({});
    p.setLimits(WIDE);
    p.x = 0;
    p.speed = 130 * KMH;
    p.cruiseSet = p.speed;
    // die Kanten als Tasten: Richtung 1 = → gedrückt, −1 = ← gedrückt, 0 = beide los (in ms ab dem Start)
    const keys = [];
    let held = null;
    for (const [t, d] of edges) {
      if (held) keys.push({ t: 5000 + t * 1000, code: held, down: false });
      held = d > 0 ? 'ArrowRight' : d < 0 ? 'ArrowLeft' : null;
      if (held) keys.push({ t: 5000 + t * 1000, code: held, down: true });
    }
    const frameMs = 1000 / fps;
    const out = [];
    const times = [];
    let ki = 0;
    for (let f = 1; f <= Math.round(dur * fps); f++) {
      const end = 5000 + f * frameMs;
      for (; ki < keys.length && keys[ki].t <= end; ki++) {
        clock = keys[ki].t;
        input.onKey({ code: keys[ki].code, timeStamp: keys[ki].t, target: null, preventDefault() {} }, keys[ki].down);
      }
      clock = end;
      const real = Math.min(frameMs / 1000, 1 / 4);
      const steps = Math.max(1, Math.ceil(real * 20 - 1e-6));
      stepTimes(input.lastPoll, clock, steps, times);
      for (let i = 0; i < steps; i++) {
        input.poll(times[i]);
        p.update(real / steps, { steer: input.steer, steerKey: input.steerKey, steerLog: input.steerLog, analog: input.analog, throttle: 0, brake: 0, lane: 0 }, { wet: 0, kappa: 0 });
      }
      out.push({ t: f / fps, x: p.x });
    }
    delete performance.now;
    return out;
  };
  // die Bahn bei 60 fps zu den Bildzeiten des langsamen Laufs (1/10, 1/6, 1/4 s liegen alle auf 60-fps-Bildern)
  const slowDiff = (fps, edges, dur) => {
    const ref = viaInput(60, edges, dur);
    const slow = viaInput(fps, edges, dur);
    return Math.max(...slow.map((q) => Math.abs(q.x - ref[Math.round(q.t * 60) - 1].x)));
  };
  for (const fps of [10, 6, 4]) {
    const md = slowDiff(fps, SCRIPT, 5.5);
    check(`${fps} fps (${Math.ceil(Math.min(1 / fps, 1 / 4) * 20 - 1e-6)} Schritte je Bild, echte Eingabe): Bahn wie bei 60 fps (≤ 2 cm)`, md <= 0.02, `${(md * 1000).toFixed(2)} mm`);
    const taps = [40, 90, 150].map((ms) => {
      const e = [[T0, 1], [T0 + ms / 1000, 0]];
      return [ms, viaInput(fps, e, 1.6).at(-1).x, viaInput(60, e, 1.6).at(-1).x];
    });
    check(`${fps} fps: ein Tipp versetzt den Wagen so weit wie bei 60 fps (± 5 mm)`, taps.every(([, a, b]) => Math.abs(a - b) <= 0.005), taps.map(([ms, a, b]) => `${ms} ms ${f3(a)} statt ${f3(b)} m`).join(', '));
  }
  // Die echte Bildschleife und den Anfang von step bis zur Eingabe ausführen. Die Taktprobe
  // darf das Zeichnen auslassen, aber keinen der fünf Zeitpunkte, auch beim Abblenden.
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const frame = /\nfunction frame\(now\) \{[\s\S]*?\n\}/.exec(main)[0];
  const step = /\nfunction step\(dt, [^\n]*\n[\s\S]*?\n  input\.poll\([^\n]*?\);/.exec(main)[0];
  // Die Zeit der Eingabe weicht von der Zeit des Bilds ab. Auch der letzte Abruf liegt später.
  const bild = new Function('stepTimes', 'input', 'still', 'stopRun', `
    const DEBUG = false, window = {}, menus = {}, pollAt = [], dprNow = 1;
    const auto = { stop() {} }, adaptResolution = () => still, performance = { now: () => 1272 };
    const game = { akku: { sceneT: () => 0.02 } }, STOP = { shift: 0.4 };
    const requestAnimationFrame = () => {}, messeBild = () => {}, reportError = e => { throw e; };
    const warmFertig = () => true, warmTitel = () => true, losWartet = false, titelDa = true; // (alle Programme sind da, main/aufwaermen.js)
    const dauerAus = (dt) => dt, dichte = () => 1; // (gerundete Zeitmarken: input.js bildDauer, karg-test)
    let simT = 0, stateT = 0, last = 1000, drawn = true;
    ${frame}
    ${step}
    }
    frame(1250);
  `);
  for (const [still, eng] of [[false, false], [true, false], [true, true]]) {
    const zeiten = [];
    const halt = { c: { plan: { c: 0 } }, hindernisse: null };
    bild(stepTimes, { lastPoll: 1017, poll(t) {
      this.lastPoll = t;
      zeiten.push(t);
      if (eng) halt.hindernisse = [{}];
    } }, still, halt);
    check(`main.js frame(): fünf Eingabezeiten bei Taktprobe ${still} und Hindernis ${eng}`, zeiten.length === 5 && zeiten.every((t, i) => t === 1068 + 51 * i), zeiten.join(', '));
  }
}
{
  // Wiederholbarkeit: kein Zufall in der Antwort
  const a = drive({ edges: SCRIPT, dur: 5, wet: 1 }).r;
  const b = drive({ edges: SCRIPT, dur: 5, wet: 1 }).r;
  check('nass: dasselbe Skript zweimal, dieselbe Bahn (kein Zufall)', a.every((q, i) => q.x === b[i].x));
}

// --- 3. Spurhalteassistent -------------------------------------------------------------------------------------
section('Spurhalteassistent');
for (const lvl of ['sanft', 'an']) {
  const A = LANE_ASSIST[lvl];
  const x0 = LANE(2);
  // ein kurzes Lenken neben die Spur (gemächlich zurück) und ein halber Spurwechsel (zügig in die nächste Spur)
  for (const [what, hold] of [['neben der Spur', 0.28], ['zwischen zwei Spuren', 0.42]]) {
    const ed = [[T0, 1], [T0 + hold, 0]];
    const off = drive({ x0, edges: ed, dur: 4.5, limits: {}, opts: { laneAssist: 'aus' } }).r;
    const on = drive({ x0, edges: ed, dur: 4.5, limits: {}, opts: { laneAssist: lvl } }).r;
    const rel = T0 + hold;
    const stop = off[off.length - 1].x;
    const lane = Math.abs(stop - LANE(2)) < Math.abs(stop - LANE(3)) ? LANE(2) : LANE(3);
    const farMode = Math.abs(stop - lane) > A.far;
    const pause = farMode ? A.farPause : A.pause;
    const same = on.filter((q) => q.t <= rel + pause + 1e-9).every((q, i) => Math.abs(q.x - off[i].x) < 1e-9);
    check(`${lvl}, ${what} (${f3(stop - lane)} m): ${f3(pause)} s nach dem Loslassen noch genau wie ohne Assistent`, same);
    const end = on[on.length - 1].x;
    check(`${lvl}, ${what}: führt danach in die Mitte der Spur, in der er zum Stehen käme (± 3 cm)`, Math.abs(end - lane) < 0.03, `${f3(stop - lane)} m → ${f3(end - lane)} m`);
    // was der Assistent zur Querbeschleunigung beiträgt (das Ausrollen nach dem Loslassen gehört nicht dazu)
    const amax = Math.max(...on.map((q, i) => (q.t > rel + pause ? Math.abs(q.a - off[i].a) : 0)));
    const lim = farMode ? A.farAcc : A.acc;
    check(`${lvl}, ${what}: fährt weich an (zusätzlich höchstens ${lim} m/s² quer)`, amax <= lim * 1.02, `${f3(amax)} m/s²`);
    const done = on.find((q) => q.t > rel && Math.abs(q.x - lane) < 0.05);
    if (VERBOSE) console.log(`  ${lvl}, ${what}: in der Spurmitte (± 5 cm) ${f3(done ? done.t - rel : Infinity)} s nach dem Loslassen`);
  }
  // nie gegen den Spieler: hält er die Taste, gilt nur die Taste
  const hold = drive({ x0: x0 + 0.8, edges: [[T0, 1], [T0 + 1.2, 0]], dur: 1.5, limits: {}, opts: { laneAssist: lvl } }).r;
  const hold0 = drive({ x0: x0 + 0.8, edges: [[T0, 1], [T0 + 1.2, 0]], dur: 1.5, limits: {}, opts: { laneAssist: 'aus' } }).r;
  check(`${lvl}: zieht nie gegen die gehaltene Taste`, hold.filter((q) => q.t <= T0 + 1.2).every((q, i) => q.x === hold0[i].x));
  // innerhalb der Totzone bleibt der Wagen, wo der Spieler ihn hingestellt hat
  const small = drive({ x0, edges: [[T0, 1], [T0 + 0.07, 0]], dur: 4, limits: {}, opts: { laneAssist: lvl } }).r;
  const kept = small[small.length - 1].x - x0;
  if (lvl === 'sanft') check('sanft: ein einzelner Tipp neben die Mitte bleibt stehen (Feinpositionierung)', kept > 0.15, `${f3(kept)} m`);
  if (lvl === 'sanft') {
    // an einem Lkw vorbei: 0,6 m neben der Mitte bleibt der Wagen stehen (die Totzone reicht bis kurz vor die Linie)
    const lkw = drive({ x0, edges: [[T0, 1], [T0 + 0.2, 0]], dur: 4, limits: {}, opts: { laneAssist: lvl } }).r;
    const off = lkw[lkw.length - 1].x - x0;
    check('sanft: 0,6 m neben der Spurmitte (an einem Lkw vorbei) bleibt der Wagen stehen', off > 0.55 && off < A.dead, `${f3(off)} m`);
  }
}
{
  // Stick oder Touch: der Assistent schweigt, solange gelenkt wird
  const x0 = LANE(2) + 0.9;
  const a = drive({ x0, analog: (t) => (t < 1 ? 0.3 : 0), dur: 1, limits: {}, opts: { laneAssist: 'an' } }).r;
  const b = drive({ x0, analog: (t) => (t < 1 ? 0.3 : 0), dur: 1, limits: {}, opts: { laneAssist: 'aus' } }).r;
  check('Stick/Touch: kein Assistent während des Lenkens', a.every((q, i) => q.x === b[i].x));
}

// --- 4. Spurwechsel per Tipp -----------------------------------------------------------------------------------
section('Spurwechsel per Tipp');
{
  const x0 = LANE(1);
  const { r, p } = drive({ x0, edges: [[T0, 1], [T0 + 0.075, 0]], dur: 2.5, limits: {}, opts: { tip: true, laneAssist: 'sanft' } });
  const end = r[r.length - 1].x;
  check('ein Tipp: genau eine Spur weiter (± 2 cm)', Math.abs(end - LANE(2)) < 0.02, `${f3(end - x0)} m`);
  const q95 = r.find((q) => q.x >= x0 + 0.95 * 3.75);
  const max = Math.max(...r.map((q) => q.x));
  check('… als weiche S-Kurve in etwa 0,7–0,9 s, ohne Überschwingen', q95 && q95.t - T0 >= 0.6 && q95.t - T0 <= 0.95 && max - end < 0.03 * 3.75, `95 % nach ${f3(q95 && q95.t - T0)} s, über ${(max - end).toFixed(3)} m`);
  check('… und meldet sich fertig', !p.laneChanging && p.ctrl.lcDone === 1);
  // Abbruch: Tipp in die Gegenrichtung
  const c = drive({ x0, edges: [[T0, 1], [T0 + 0.07, 0], [T0 + 0.35, -1], [T0 + 0.42, 0]], dur: 3, limits: {}, opts: { tip: true } }).r;
  check('Tipp zurück bricht ab: wieder auf der alten Spur (± 2 cm)', Math.abs(c[c.length - 1].x - x0) < 0.02, `${f3(c[c.length - 1].x - x0)} m`);
  // zwei Tipps: zwei Spuren
  const two = drive({ x0, edges: [[T0, 1], [T0 + 0.07, 0], [T0 + 0.3, 1], [T0 + 0.37, 0]], dur: 3.5, limits: {}, opts: { tip: true } }).r;
  check('zwei Tipps nacheinander: zwei Spuren', Math.abs(two[two.length - 1].x - LANE(3)) < 0.02, `${f3(two[two.length - 1].x - x0)} m`);
  // Halten lenkt frei (wie ohne Tipp-Modus)
  const h1 = drive({ x0, edges: [[T0, 1], [T0 + 0.5, 0]], dur: 2, limits: {}, opts: { tip: true } }).r;
  const h2 = drive({ x0, edges: [[T0, 1], [T0 + 0.5, 0]], dur: 2, limits: {}, opts: { tip: false } }).r;
  check('Halten lenkt frei wie ohne Tipp-Modus', h1.every((q, i) => Math.abs(q.x - h2[i].x) < 1e-9));
  // Grenzen der Welt: rechts außen gibt es keine Spur mehr (Standstreifen zählt nicht)
  const edge = drive({ x0: LANE(3), edges: [[T0, 1], [T0 + 0.07, 0]], dur: 2, limits: {}, opts: { tip: true } }).r;
  check('rechts außen: kein Wechsel auf den Standstreifen', edge[edge.length - 1].x < LANE(3) + 0.6, `${f3(edge[edge.length - 1].x - LANE(3))} m`);
  // Landstraße (Profil mit Gegenspur): kein Wechsel in den Gegenverkehr
  const land = { left: 4.65, right: 10.1, lanes: [{ x: 9.0, dir: 1 }, { x: 5.5, dir: -1 }] };
  const lr = drive({ x0: 9.0, edges: [[T0, -1], [T0 + 0.07, 0]], dur: 2, limits: land, opts: { tip: true } }).r;
  check('Landstraße: kein Tipp-Wechsel auf die Gegenspur', lr[lr.length - 1].x > 8.4, `${f3(lr[lr.length - 1].x)} m`);
  // Wischen (Touch): eine Spur
  const sw = drive({ x0, lane: (t, dt) => (t <= T0 && t + dt > T0 ? 1 : 0), dur: 2.5, limits: {} }).r;
  check('Wischen: eine Spur weiter', Math.abs(sw[sw.length - 1].x - LANE(2)) < 0.02, `${f3(sw[sw.length - 1].x - x0)} m`);
}
for (const lvl of ['aus', 'sanft', 'stark']) {
  // Spurwechsel per Tipp in der Kurve (R 800, 130 km/h) endet mittig in der neuen Spur
  const x0 = LANE(1);
  const { r, p } = drive({ x0, kappa: 1 / 800, edges: [[1.2, 1], [1.27, 0]], dur: 3.2, limits: {}, opts: { tip: true, curveAssist: lvl } });
  let doneAt = null;
  for (let i = 1; i < r.length; i++) if (r[i - 1].lc && !r[i].lc) doneAt = r[i];
  check(`Kurve R 800, Kurvenhilfe ${lvl}: Tipp-Spurwechsel endet mittig in der neuen Spur (± 5 cm)`, doneAt && Math.abs(doneAt.x - LANE(2)) < 0.05, doneAt ? `${f3(doneAt.x - LANE(2))} m bei ${f3(doneAt.t)} s` : 'nicht fertig');
  void p;
}

// --- 4a. Ein- und Ausfädelstreifen ----------------------------------------------------------------------------------
// Auf dem Verzögerungs- und dem Beschleunigungsstreifen ist die Zusatzspur bei J.L0 eine Spur wie jede andere (plan.js
// limitsFor: extraLane; Player.setLimits nimmt sie in die befahrbaren Spuren): Wischen (Voreinstellung auf Handy und
// Tablet) und Tipp führen von der rechten Spur darauf, der Spurhalteassistent hält einen Wagen dort, statt ihn zurück
// auf die Autobahn zu ziehen, und der Standstreifen beginnt dort nicht. Ohne Streifen bleibt die rechte Spur die
// letzte, und bei x = J.L0 ist Standstreifen. Die Grenzen kommen aus der echten Fahrt (Trip.profile, limitsFor) an der
// ersten Ausfahrt und der ersten Auffahrt (Code-Audit 9, Befund WT10, 16.12.2026: Wischen, Tipp und Assistent prüfte
// kein Prüfstand auf dem Streifen; ohne die Zusatzspur kam man per Wischen nicht mehr auf den Ausfädelstreifen, und der
// Assistent zog jeden Wagen dort zurück auf die Autobahn).
section('Ein- und Ausfädelstreifen (Zusatzspur bei J.L0)');
{
  const trip = new Trip({ rng: mulberry32(5) });
  const secs = trip.cur.sections;
  const exit = secs.find((c) => c.kind === 'ab' && c.fork && !c.fork.forced);
  const entry = secs.find((c) => c.kind === 'ab' && c.merge);
  // die Grenzen an der Stelle s der echten Fahrt, wie die XXL-Welt sie dem Spieler gibt (der Wagen steht bei x)
  const at = (s, x) => {
    const P = trip.profile(s);
    return { P, lim: limitsFor({ s, x, cur: trip.cur, profile: () => P }, {}) };
  };
  check('Fahrt mit Ausfahrt und Auffahrt', !!exit && !!entry);
  const lagen = exit && entry ? [['Ausfädelstreifen', at(exit.fork.s - J.decel + 40, J.L0)], ['Einfädelstreifen', at(entry.s0 + 20, J.L0)]] : [];
  for (const [name, { P, lim }] of lagen) {
    check(`${name}: die Fahrt meldet ihn, die Grenzen haben die Zusatzspur bei J.L0`, (P.decel || P.accel) && lim.extraLane === J.L0, JSON.stringify({ decel: P.decel, accel: P.accel, extraLane: lim.extraLane }));
    const X = LANE(3);
    const sw = drive({ x0: X, lane: (t, dt) => (t <= T0 && t + dt > T0 ? 1 : 0), dur: 3, limits: lim, opts: { laneAssist: 'sanft' } });
    check(`${name}: Wischen nach rechts von der rechten Spur endet auf dem Streifen (± 5 cm)`, Math.abs(sw.r[sw.r.length - 1].x - J.L0) < 0.05, `${f3(sw.r[sw.r.length - 1].x)} m, Spuren ${sw.p.lanes.map(f3).join(' ')}`);
    const tp = drive({ x0: X, edges: [[T0, 1], [T0 + 0.075, 0]], dur: 3, limits: lim, opts: { tip: true, laneAssist: 'sanft' } });
    check(`${name}: Tipp nach rechts von der rechten Spur endet auf dem Streifen (± 5 cm)`, Math.abs(tp.r[tp.r.length - 1].x - J.L0) < 0.05, `${f3(tp.r[tp.r.length - 1].x)} m`);
    for (const lvl of ['sanft', 'an']) {
      // 1 m links der Mitte des Streifens (näher an ihm als an der rechten Spur), nichts gelenkt: der Assistent führt
      // auf den Streifen, nicht zurück auf die Autobahn
      const hold = drive({ x0: J.L0 - 1, dur: 8, limits: lim, opts: { laneAssist: lvl } });
      const end = hold.r[hold.r.length - 1].x;
      check(`${name}: Spurhalteassistent ${lvl} hält den Wagen auf dem Streifen`, Math.abs(end - J.L0) < 0.3 && Math.min(...hold.r.map((q) => q.x)) > J.L0 - 1.05, `nach 8 s bei ${f3(end)} m`);
    }
    // auf der Mitte des Streifens ist kein Standstreifen (sonst zahlte jeder, der abfährt oder auffährt, Verwarngeld)
    const on = drive({ x0: J.L0, dur: 3, limits: lim, opts: { laneAssist: 'sanft' } });
    check(`${name}: kein Standstreifen auf dem Streifen`, !on.p.onShoulder && on.p.shoulderTime === 0, `Standstreifen ab ${lim.shoulder} m, ${f3(on.p.shoulderTime)} s darauf`);
  }
  // Gegenprobe: dieselbe Autobahn ohne Streifen (zwischen Auffahrt und Ausfahrt) – rechts außen ist die letzte Spur, und
  // wer bei J.L0 fährt, fährt auf dem Standstreifen
  const plain = entry ? at(entry.s0 + J.accel + 100, LANE(3)) : null;
  if (plain) {
    const { P, lim } = plain;
    check('ohne Streifen: keine Zusatzspur, Standstreifen innerhalb der Grenzen', !P.decel && !P.accel && lim.extraLane === null && lim.shoulder < J.L0, JSON.stringify({ decel: P.decel, accel: P.accel, extraLane: lim.extraLane, shoulder: lim.shoulder }));
    const sw = drive({ x0: LANE(3), lane: (t, dt) => (t <= T0 && t + dt > T0 ? 1 : 0), dur: 3, limits: lim, opts: { laneAssist: 'sanft' } });
    check('ohne Streifen: Wischen nach rechts bleibt auf der rechten Spur', Math.abs(sw.r[sw.r.length - 1].x - LANE(3)) < 0.05, `${f3(sw.r[sw.r.length - 1].x)} m`);
    const on = drive({ x0: J.L0, dur: 2, limits: lim, opts: { laneAssist: 'aus' } });
    check('ohne Streifen: bei J.L0 ist Standstreifen', on.p.onShoulder && on.p.shoulderTime > 1.5, `${f3(on.p.shoulderTime)} s darauf`);
  }
}

// --- 4b. Baustelle: die Spuren der Gasse ------------------------------------------------------------------------------
// In der Baustelle sind die Baken die Grenzen des Wagens (game/baustelle.js), und die Gasse schwenkt in der Mitte um
// eine Spur nach links und zurück. Spurhalteassistent, Tipp und Wischen müssen dann die Spuren der Gasse kennen, mit
// ihrer Verschwenkung: Wer freihändig fährt, bleibt in seiner Gassenspur und streift keine Bake, und ein Spurwechsel
// endet mitten in der verschobenen Nachbarspur. Gefahren wird mit dem echten Baustelle.update je Bild, davor die
// Grenzen und Spuren der Autobahn wie xxlStep (Audit 9, Befund FP1, 16.12.2026: Die Gasse gab dem Wagen nur ihre
// Grenzen, die Spuren blieben die der Autobahn ohne Verschwenkung – der Assistent hielt den Wagen auf x = 1,875, während
// die Gasse unter ihm wegschwenkte: über die gelbe Leitlinie, gut 10 s auf der anderen Gassenspur. Die Prüfstände sahen
// es nicht, weil ihre Fahrer der Gasse selbst folgen).
section('Baustelle: Spuren der Gasse');
{
  const nop = () => {};
  // das Spiel nur, soweit die Baustelle es braucht (Sprüche, Chat, Kratzer gehen ins Leere)
  const leer = new Proxy(nop, { get: () => leer, apply: () => '' });
  const S0 = 300;
  const U2 = BAU.taper + BAU.a;
  const U4 = U2 + BAU.shift + BAU.mid;
  const MITTE = { links: LANE(2), rechts: LANE(3) };
  const NAME = { links: 'linken', rechts: 'rechten' };
  /**
   * Freihändig (oder mit einem Tipp/Wischer bei uTip) durch eine ganze Baustelle mit kmh. Gemessen in der Gasse: Zeit
   * auf der anderen Seite der gelben Leitlinie, größte Abweichung von der Mitte der eigenen (verschobenen) Gassenspur,
   * gezählte Bakenberührungen; beim Spurwechsel, wo er fertig war.
   */
  const gasse = ({ lane, kmh = 80, opts = {}, uTip = null, how = 'tipp', sens = 1 }) => {
    const p = new Player();
    p.reset({});
    p.configure({ laneAssist: 'sanft', curveAssist: 'sanft', tip: how === 'tipp', sens, ...opts });
    const g = new Proxy({ player: p, offAutobahn: false, traffic: { work: null }, t: 0 }, { get: (t, k) => (k in t ? t[k] : leer) });
    const bau = new Baustelle(g);
    bau.zone = { s0: S0, touches: 0, entered: false, done: false, t0: 0, work: { s0: S0 } };
    g.traffic.work = bau.zone.work;
    p.x = MITTE[lane];
    p.speed = kmh * KMH;
    p.cruiseSet = p.speed;
    const dt = 1 / 60;
    const dir = lane === 'links' ? 1 : -1;
    let own = lane;
    let wrong = 0;
    let maxOff = 0;
    let tTip = null;
    let key = 0;
    let done = null;
    while (p.s < S0 + BAU_LEN + 40) {
      g.t += dt;
      p.setLimits({ left: PROFILES.ab.xmin, right: PROFILES.ab.xmax, lanes: PROFILES.ab.lanes, shoulder: 7.9, extraLane: null, laneDrift: 0 });
      bau.update();
      const log = [];
      let swipe = 0;
      if (uTip !== null && tTip === null && p.s - S0 >= uTip) {
        tTip = g.t;
        own = lane === 'links' ? 'rechts' : 'links';
        if (how === 'tipp') log.push([0, (key = dir)]);
        else swipe = dir;
      }
      if (key && g.t - tTip >= 0.075) log.push([0, (key = 0)]);
      p.update(dt, { steer: key, steerKey: key, steerLog: log, analog: 0, throttle: 0, brake: 0, lane: swipe }, {});
      const u = p.s - S0;
      const sh = u > 0 && u < BAU_LEN ? bauShift(u) : 0;
      if (tTip !== null && !done && p.ctrl.lcDone) done = { u, off: p.x - MITTE[own] - sh };
      // (der Spurwechsel selbst zählt nicht: gemessen ab seinem Ende bzw. ohne ihn)
      if (u > 0 && u < BAU_LEN && (tTip === null || done)) {
        if (own === 'links' ? p.x > LANE(2) + 1.875 + sh : p.x < LANE(2) + 1.875 + sh) wrong += dt;
        maxOff = Math.max(maxOff, Math.abs(p.x - MITTE[own] - sh));
      }
    }
    return { wrong, maxOff, touches: bau.zone ? bau.zone.touches : -1, done, lanes: p.lanes.slice() };
  };
  const fmt = (r) => `${f3(r.wrong)} s drüben, ${f3(r.maxOff)} m neben der Mitte, ${r.touches} Baken`;
  // bei jeder Lenkempfindlichkeit (Code-Audit 10, W4: geprüft wurde nur die Voreinstellung 1; ganz links lag der Wagen
  // freihändig bis 0,36 m neben der Mitte der Gassenspur)
  for (const sens of [0, 0.25, 0.5, 1]) {
    const S = sens === 1 ? '' : `, Empfindlichkeit ${sens}`;
    for (const kmh of [60, 80, 130]) {
      for (const lvl of ['sanft', 'an']) {
        for (const lane of ['links', 'rechts']) {
          const r = gasse({ lane, kmh, sens, opts: { laneAssist: lvl } });
          check(`freihändig ${kmh} km/h, Assistent ${lvl}${S}, in der ${NAME[lane]} Gassenspur: bleibt darin, mittig, ohne Bake`, r.wrong === 0 && r.maxOff < 0.3 && r.touches === 0, fmt(r));
        }
      }
    }
    // Tipp und Wischen mitten im Schwenk (hin von links, zurück von rechts): Der Spurwechsel endet in der Mitte der
    // verschobenen Nachbarspur, danach hält der Assistent sie ohne Bake; ohne Assistent endet er dort genauso
    for (const how of ['tipp', 'wischen']) {
      for (const [lane, uTip] of [['links', U2 + 30], ['rechts', U4 + 40]]) {
        const r = gasse({ lane, uTip, how, sens });
        check(`${how} mitten im Schwenk (u ${uTip} m) von der ${NAME[lane]} Gassenspur${S}: endet in der Mitte der verschobenen Nachbarspur (± 5 cm), bleibt dort ohne Bake`, r.done && Math.abs(r.done.off) < 0.05 && r.wrong === 0 && r.maxOff < 0.3 && r.touches === 0, r.done ? `fertig bei u ${f3(r.done.u)} m, ${f3(r.done.off)} m daneben; ${fmt(r)}` : 'kein Spurwechsel');
        const a = gasse({ lane, uTip, how, sens, opts: { laneAssist: 'aus' } });
        check(`${how} ohne Assistent mitten im Schwenk von der ${NAME[lane]} Gassenspur${S}: endet in der Mitte der verschobenen Nachbarspur (± 5 cm)`, a.done && Math.abs(a.done.off) < 0.05, a.done ? `${f3(a.done.off)} m daneben` : 'kein Spurwechsel');
      }
    }
  }
  // Wer vom Standstreifen oder ganz links in die Baustelle fährt, wird auf den ersten Metern hineingeführt, nicht in einem
  // Bild versetzt, und steht vor der ersten rechten Bake in der Gasse. (30.12.2026: Er sprang im ersten Bild 3,5 m nach
  // links, oft in einen anderen Wagen)
  {
    const erste = Math.min(...bakenBetween(0, BAU_LEN).filter((b) => b.side > 0).map((b) => b.u));
    for (const [wo, x0] of [['Standstreifen', PROFILES.ab.xmax], ['linker Rand', PROFILES.ab.xmin]]) {
      for (const kmh of [60, 130, 200]) {
        const p = new Player();
        p.reset({});
        p.configure({ laneAssist: 'aus', curveAssist: 'sanft' });
        const g = new Proxy({ player: p, offAutobahn: false, traffic: { work: null }, t: 0 }, { get: (t, k) => (k in t ? t[k] : leer) });
        const bau = new Baustelle(g);
        bau.zone = { s0: S0, touches: 0, entered: false, done: false, t0: 0, work: { s0: S0 } };
        g.traffic.work = bau.zone.work;
        p.s = S0 - 20;
        p.x = x0;
        p.speed = kmh * KMH;
        p.cruiseSet = p.speed;
        const dt = 1 / 60;
        let sprung = 0;
        let quer = 0;
        let drin = null;
        while (p.s < S0 + BAU.taper) {
          g.t += dt;
          p.setLimits({ left: PROFILES.ab.xmin, right: PROFILES.ab.xmax, lanes: PROFILES.ab.lanes, shoulder: 7.9, extraLane: null, laneDrift: 0 });
          bau.update();
          const x = p.x;
          p.update(dt, { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 0, lane: 0 }, {});
          sprung = Math.max(sprung, Math.abs(p.x - x));
          quer = Math.max(quer, Math.abs(p.x - x) / Math.max(1e-6, p.speed * dt));
          const u = p.s - S0;
          if (u >= erste - 1 && drin === null) drin = p.x + p.w / 2 <= bauGasse(u).right + 0.1 && p.x - p.w / 2 >= bauGasse(u).left - 0.1;
        }
        check(`${wo}, ${kmh} km/h: in die Baustelle geführt statt versetzt`, quer < 0.25 && drin, `${f3(sprung)} m in einem Bild, ${f3(quer)} m quer je Meter, vor der ersten rechten Bake ${drin ? 'in' : 'neben'} der Gasse`);
      }
    }
  }
  // die Spuren wandern so schnell wie die Gasse (Ableitung der Verschwenkung)
  let dmax = 0;
  for (let u = -5; u <= BAU_LEN + 5; u += 0.25) dmax = Math.max(dmax, Math.abs(bauShiftRate(u) - (bauShift(u + 0.001) - bauShift(u - 0.001)) / 0.002));
  check('bauShiftRate ist die Ableitung von bauShift', dmax < 1e-4, `größte Abweichung ${dmax.toExponential(2)}`);
  // Klasse „Grenzen und Spuren aus verschiedenen Quellen“: Wer im Spiel die Grenzen des Wagens verschiebt, gibt ihm die
  // Spuren dazu mit (sonst sucht der Assistent Spuren, die es dort nicht gibt)
  const ohne = [];
  const scan = (dir) => {
    for (const f of readdirSync(new URL(`../src/${dir}`, import.meta.url), { withFileTypes: true })) {
      if (f.isDirectory()) scan(`${dir}${f.name}/`);
      else if (f.name.endsWith('.js')) {
        const text = readFileSync(new URL(`../src/${dir}${f.name}`, import.meta.url), 'utf8');
        for (const m of text.matchAll(/\.setLimits\(\{([^}]*)\}\)/g)) if (/\b(left|right)\b/.test(m[1]) && !/\blanes\b/.test(m[1])) ohne.push(`${dir}${f.name}: ${m[0]}`);
      }
    }
  };
  scan('');
  check('jedes setLimits mit verschobenen Grenzen gibt die Spuren mit', ohne.length === 0, ohne.join(' · '));
}

// --- 4c. Spurwechsel in eine Spur, die es nicht mehr gibt ---------------------------------------------------------------
// Ein Spurwechsel per Wischen oder Tipp läuft, bis der Wagen in der Zielspur steht. Verschwindet sie unterwegs – die
// Ausfahrt ist genommen, die Baustelle sperrt sie –, ist er vorbei, und der Spurhalteassistent führt in eine Spur, die
// es gibt (Audit 11 R50-F1, 20.12.2026: Wer kurz vor der Gabelung doch nach links wischte, fuhr auf der Rampe 12 s
// freihändig an der Leitplanke entlang, 22 Schrammen; schmolz die Zielspur in einer Verengung weg, lehnte der Wagen an
// der Grenze, bis es sie wieder gab).
section('Spurwechsel in eine Spur, die es nicht mehr gibt');
{
  // echte Fahrt: Der Autopilot fährt auf den Ausfädelstreifen der geplanten Ausfahrt, d Meter vor der Gabelung wischt
  // der Fahrer nach links bzw. tippt die Lenktaste nach links (Tipp-Spurwechsel an, 0,075 s) und lässt dann los (Strom
  // hält das Tempo, wie der Spieler ohne Tempomat). (Code-Audit 11 R52-D1: geprüft war nur das Wischen – der Tipp setzt
  // seinen Spurwechsel auf einem eigenen Weg, beim Loslassen der Taste, SteerControl.setKey)
  const reue = (d, how = 'wischen') => {
    const trip = new Trip({ rng: mulberry32(7) });
    trip.setTarget(places.findIndex((q) => q.name === 'Fulda'));
    const p = new Player();
    p.reset({});
    if (how === 'tipp') p.configure({ tip: true });
    p.speed = 60 * KMH;
    p.x = trip.x;
    const lim = {};
    let frei = false;
    let gabel = null;
    let rails = 0;
    let seit = 0;
    let lcAus = null;
    let key = 0;
    let lcAn = false;
    for (let i = 0; i < 60 * 400 && seit < 15; i++) {
      p.setLimits(limitsFor(trip, lim));
      const ctl = { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 0, lane: 0 };
      const f = trip.section.fork;
      if (!frei && f && !f.taken && trip.planFor(f) === 'exit' && p.x > 8 && trip.s >= f.s - d) {
        frei = true;
        if (how === 'tipp') ctl.steerLog.push([0, (key = -1)]);
        else ctl.lane = -1;
      } else if (key && seit >= 0.075) ctl.steerLog.push([0, (key = 0)]);
      ctl.steer = ctl.steerKey = key;
      if (!frei) autoDrive(ctl, p, autoTarget(trip), Math.min(lim.vmax, 100 * KMH), 0);
      else {
        ctl.throttle = p.speed < 70 * KMH ? 0.5 : 0;
        seit += 1 / 60;
      }
      p.update(1 / 60, ctl, {});
      if (frei) rails += p.events.filter((e) => e.type === 'rail').length;
      trip.update(p.s, p.x);
      for (const e of trip.events) if (e.type === 'fork' && frei && !gabel) gabel = e.taken;
      if (p.laneChanging) lcAn = true;
      if (gabel === 'exit' && lcAus === null && !p.laneChanging) lcAus = seit;
    }
    return { gabel, rails, lcAus, lcAn, x: p.x, kind: trip.section.kind };
  };
  for (const how of ['wischen', 'tipp']) {
    const wie = how === 'tipp' ? 'die Lenktaste nach links getippt' : 'nach links gewischt';
    for (const d of [2, 4]) {
      const r = reue(d, how);
      check(`${d} m vor der Gabelung ${wie}: ein Spurwechsel beginnt, Ausfahrt genommen (der Wagen war noch auf dem Streifen)`, r.lcAn && r.gabel === 'exit', `Spurwechsel ${r.lcAn ? 'begann' : 'begann nie'}, Gabelung ${r.gabel}`);
      check(`… danach keine Schramme an der Leitplanke der Rampe, der Spurwechsel endet gleich`, r.rails <= 1 && r.lcAus !== null && r.lcAus < 1, `${r.rails} Schrammen, Spurwechsel vorbei nach ${r.lcAus === null ? '–' : f3(r.lcAus)} s`);
      // (nach dem Tipp hat die gehaltene Taste den Wagen schon ein Stück gelenkt: Er steht in der Spur, so mittig, wie der
      // sanfte Assistent ihn lässt – seine Totzone)
      const tol = how === 'tipp' ? LANE_ASSIST.sanft.dead : 0.3;
      check(`… und der Assistent führt in die Spur der Rampe bzw. Straße (x = ${J.L0} ± ${String(tol).replace('.', ',')} m)`, Math.abs(r.x - J.L0) < tol, `${r.kind} x = ${f3(r.x)}`);
    }
  }
  // Verengung: Mitten im Wischen bzw. Tipp nach links schließen die beiden linken Spuren (Grenze 1,7 m links der dritten)
  for (const how of ['wischen', 'tipp']) {
    const p = new Player();
    p.reset({});
    p.configure({ laneAssist: 'sanft', tip: how === 'tipp' });
    p.speed = 100 * KMH;
    p.x = LANE(2);
    const tipp = how === 'tipp';
    p.update(1 / 60, { steer: tipp ? -1 : 0, steerKey: tipp ? -1 : 0, steerLog: tipp ? [[0, -1]] : [], analog: 0, throttle: 0, brake: 0, lane: tipp ? 0 : -1 }, {});
    const ctl = { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 0, lane: 0 };
    // (der Tipp: nach 5 Bildern, 0,083 s, losgelassen – erst dann beginnt sein Spurwechsel)
    for (let i = 0; i < 12; i++) {
      const los = tipp && i === 4;
      p.update(1 / 60, los ? { ...ctl, steerLog: [[0, 0]] } : tipp && i < 4 ? { ...ctl, steer: -1, steerKey: -1 } : ctl, {});
    }
    const lief = p.laneChanging;
    p.setLimits({ left: LANE(2) - 1.7, lanes: [LANE(2), LANE(3)] });
    let rails = 0;
    for (let i = 0; i < 60 * 6; i++) {
      p.update(1 / 60, ctl, {});
      rails += p.events.filter((e) => e.type === 'rail').length;
    }
    check(`Verengung mitten im Spurwechsel (${how === 'tipp' ? 'Tipp' : 'Wischen'}): höchstens eine Schramme, nach 6 s mitten in der dritten Spur`, lief && rails <= 1 && Math.abs(p.x - LANE(2)) < 0.05 && !p.laneChanging, `Spurwechsel ${lief ? 'lief' : 'lief nicht'}, ${rails} Schrammen, x = ${f3(p.x)}, Spurwechsel ${p.laneChanging ? 'läuft noch' : 'vorbei'}`);
  }
}

// --- 5. Kurven ----------------------------------------------------------------------------------------------------
section('Kurven (8.3)');
for (const [R, kmh] of [[800, 130], [300, 100], [150, 80]]) {
  for (const lvl of ['aus', 'sanft', 'stark']) {
    const v = kmh * KMH;
    const vk = (v * v) / R;
    const h = CURVE_ASSIST[lvl];
    const mu = STEER.mu;
    const { r } = drive({ kmh, kappa: 1 / R, dur: 4, opts: { curveAssist: lvl } });
    let md = 0;
    for (const q of r) {
      const want = ((1 - h) * vk) / mu * (q.t - (1 - Math.exp(-mu * q.t)) / mu);
      md = Math.max(md, Math.abs(q.x - want));
    }
    check(`freihändig R ${R} @ ${kmh} km/h, Kurvenhilfe ${lvl}: Drift nach Formel (± 1 cm)`, md < 0.01, `Abweichung ${(md * 1000).toFixed(2)} mm, Drift nach 4 s ${f3(r[r.length - 1].x)} m`);
  }
}
{
  // Bildraten-Unabhängigkeit in wechselnden Kurven, mit Tasten
  const kap = (s) => (Math.sin(s / 140) * 1) / 600;
  for (const lvl of ['aus', 'sanft']) {
    const rs = [30, 60, 144].map((fps) => drive({ fps, kappa: kap, edges: SCRIPT, dur: 5.5, opts: { curveAssist: lvl } }).r);
    let md = 0;
    for (let k = 1; k <= 32; k++) {
      const xs = rs.map((r) => xAt(r, k / 6));
      md = Math.max(md, Math.max(...xs) - Math.min(...xs));
    }
    check(`S-Kurven, Kurvenhilfe ${lvl}: gleiche Bahn bei 30/60/144 fps (≤ 2 cm)`, md <= 0.02, `${(md * 1000).toFixed(2)} mm`);
  }
}
{
  // Haftgrenze: unterhalb kein Untersteuern, darüber schiebt der Wagen – bei jeder Kurvenhilfe gleich
  const R = 250;
  for (const wet of [0, 1]) {
    const grip = wet ? STEER.gripWet + (STEER.grip - STEER.gripWet) * 0 : STEER.grip;
    for (const lvl of ['aus', 'sanft', 'stark']) {
      const res = [0.9, 0.97, 1.05, 1.15].map((fr) => {
        const v = Math.sqrt(fr * grip * R);
        const { r } = drive({ kmh: v / KMH, kappa: 1 / R, wet, dur: 6, opts: { curveAssist: lvl } });
        return { fr, under: r.some((q) => q.under >= 1), drift: r[r.length - 1].x };
      });
      const ok = !res[0].under && !res[1].under && res[2].under && res[3].under;
      check(`${wet ? 'nass' : 'trocken'}, Kurvenhilfe ${lvl}: Untersteuern genau ab der Haftgrenze (${grip} m/s²)`, ok, res.map((q) => `${Math.round(q.fr * 100)} %: ${q.under ? 'schiebt' : 'hält'}`).join(', '));
    }
  }
  // stetig: keine Sprünge in der Reifenkraft beim langsamen Hineinfahren in die Grenze
  let jump = 0;
  let prev = null;
  for (let a = 0; a <= 12; a += 0.01) {
    const c = softclip(a, 8);
    if (prev !== null) jump = Math.max(jump, Math.abs(c - prev));
    prev = c;
  }
  check('Reifenkraft stetig an der Haftgrenze (kein Abriss)', jump <= 0.0101, `größter Schritt ${f3(jump)} bei 0,01 m/s² Schrittweite`);
  // an der Haftgrenze lässt sich nicht weiter einlenken
  const v = Math.sqrt(1.1 * STEER.grip * R);
  const inner = drive({ kmh: v / KMH, kappa: 1 / R, edges: [[1.5, -1]], dur: 4, opts: { curveAssist: 'sanft' } }).r;
  const free = drive({ kmh: 100, kappa: 1 / R, edges: [[1.5, -1]], dur: 4, opts: { curveAssist: 'sanft' } }).r;
  const gainIn = xAt(inner, 1.5) - xAt(inner, 2.5);
  const gainFree = xAt(free, 1.5) - xAt(free, 2.5);
  check('über der Haftgrenze bringt Einlenken kaum etwas (Untersteuern bleibt sichtbar)', gainIn < 0.5 * gainFree, `nach innen in 1 s: ${f3(gainIn)} m gegen ${f3(gainFree)} m bei 100 km/h`);
}
for (const lvl of ['aus', 'sanft', 'stark']) {
  // Kurvenhilfe nie gegen die Eingabe: gehaltene Taste → der Wagen fährt in Tastenrichtung, und der Spieleranteil der
  // Querfahrt ist genau derselbe wie auf der Geraden
  for (const dir of [-1, 1]) {
    const c = drive({ kappa: 1 / 800, edges: [[0.5, dir]], dur: 2, opts: { curveAssist: lvl } }).r;
    const g = drive({ kappa: 0, edges: [[0.5, dir]], dur: 2, opts: { curveAssist: lvl } }).r;
    const last = c[c.length - 1];
    const same = c.every((q, i) => Math.abs(q.vs - g[i].vs) < 1e-9);
    check(`Kurvenhilfe ${lvl}, Taste ${dir < 0 ? 'nach innen' : 'nach außen'}: fährt in Tastenrichtung, Spieleranteil wie auf der Geraden`, Math.sign(last.vx) === dir && same, `vx ${f3(last.vx)} m/s`);
  }
}
{
  // Lenkrad zeigt den Kurvenanteil (ruhiger Einschlag im langen Bogen)
  const { r } = drive({ kappa: 1 / 800, dur: 6, opts: { curveAssist: 'sanft' } });
  const w = r[r.length - 1].wheel;
  check('langer Bogen: Lenkrad steht ruhig eingeschlagen zur Kurveninnenseite', w < -0.1 && Math.abs(w - r[r.length - 30].wheel) < 0.01, `Einschlag ${f3(w)}`);
}

// --- 6. Tempomat, Steigung, Obergrenzen ----------------------------------------------------------------------------
section('Tempomat und Steigung');
function longRun({ kmh = 130, cruise = true, grade = 0, dur = 8, cap = 0, throttle = () => 0, brake = () => 0 }) {
  const p = new Player();
  p.configure({ cruise });
  p.reset({});
  p.speed = kmh * KMH;
  if (cruise) p.cruiseSet = p.speed;
  const dt = 1 / 60;
  const out = [];
  for (let t = 0; t < dur; t += dt) {
    if (cap) p.setLimits({ vmax: (typeof cap === 'function' ? cap(t) : cap) * KMH });
    p.update(dt, { steer: 0, steerLog: [], throttle: throttle(t), brake: brake(t) }, { grade });
    out.push({ t, v: p.kmh });
  }
  return { out, p };
}
for (const g of [0.06, -0.06]) {
  const { p } = longRun({ grade: g, dur: 10 });
  check(`Tempomat hält 130 km/h bei ${g > 0 ? '+' : ''}${g * 100} % Steigung (± 0,5 km/h)`, Math.abs(p.kmh - 130) < 0.5, `${p.kmh.toFixed(2)} km/h`);
}
{
  const { out } = longRun({ kmh: 160, cap: (t) => (t > 1 ? 100 : 0), dur: 20 });
  let jerk = 0;
  let minV = Infinity;
  for (let i = 2; i < out.length; i++) {
    const a1 = (out[i].v - out[i - 1].v) / 3.6 * 60;
    const a0 = (out[i - 1].v - out[i - 2].v) / 3.6 * 60;
    jerk = Math.max(jerk, Math.abs(a1 - a0) * 60);
    if (out[i].t > 5) minV = Math.min(minV, out[i].v);
  }
  check('Tempomat übernimmt eine Obergrenze der Welt ruckfrei (≤ 6 m/s³) und ohne Durchsacken', jerk <= 6 && minV > 99, `Ruck ${jerk.toFixed(2)} m/s³, tiefster Wert ${minV.toFixed(1)} km/h`);
  const up = longRun({ throttle: (t) => (t < 2 ? 1 : 0), dur: 6 }).p;
  check('Tempomat: Strom hebt das gehaltene Tempo', up.cruiseSet > 135 * KMH && Math.abs(up.kmh - up.cruiseSet / KMH) < 0.5, `${(up.cruiseSet / KMH).toFixed(1)} km/h`);
  const br = longRun({ throttle: () => 1, brake: (t) => (t < 1.5 ? 1 : 0), dur: 1.5 }).p;
  check('Bremse gewinnt immer (auch mit Strom)', br.kmh < 100, `${br.kmh.toFixed(1)} km/h nach 1,5 s`);
}
{
  const flat = longRun({ cruise: false, grade: 0, dur: 6, kmh: 100 }).p.kmh;
  const upH = longRun({ cruise: false, grade: 0.06, dur: 6, kmh: 100 }).p.kmh;
  const down = longRun({ cruise: false, grade: -0.06, dur: 6, kmh: 100 }).p.kmh;
  // (bergab hält die Rekuperation das Tempo fast: Er wird nur langsamer langsamer, wie beim echten Tesla)
  check('Steigung: bergauf rollt er langsamer aus, bergab rollt er schneller', upH < flat - 3 && down > flat + 3, `flach ${flat.toFixed(1)}, +6 % ${upH.toFixed(1)}, −6 % ${down.toFixed(1)} km/h`);
  const p = new Player();
  p.reset({});
  const top = (g) => {
    p.speed = 199 * KMH;
    p.cruiseSet = null;
    for (let i = 0; i < 60 * 40; i++) p.update(1 / 60, { steer: 0, steerLog: [], throttle: 1, brake: 0 }, { grade: g });
    return p.kmh;
  };
  const t0 = top(0);
  const t3 = top(0.03);
  const t8 = top(0.08);
  check('Steigung: Höchsttempo erst ab etwa 6 % etwas niedriger', t3 > t0 - 2 && t8 < t0 * 0.97 && t8 > t0 * 0.88, `0 % ${t0.toFixed(1)}, 3 % ${t3.toFixed(1)}, 8 % ${t8.toFixed(1)} km/h`);
}

// --- 7. Leitplanken und Zusammenstöße -------------------------------------------------------------------------------
section('Leitplanken und Zusammenstöße');
{
  const { r, p } = drive({ x0: 8.5, edges: [[0.1, 1]], dur: 3, limits: {} });
  const rails = r.flatMap((q) => q.ev).filter((e) => e === 'rail').length;
  check('Leitplanke: Wagen bleibt an der Planke, schrammt mit Pausen (nicht in jedem Bild)', p.x <= 10.0 + 1e-9 && rails >= 2 && rails <= 6, `${rails} Schrammen in 3 s, x ${f3(p.x)}`);
  const hits = [];
  const mk = (o) => ({ car: { s: 0, len: 4.5, speed: 30, x: 0 }, lonOverlap: 0.5, latOverlap: 1.5, ds: 3, dx: 0, ...o });
  const pl = new Player();
  pl.reset({});
  pl.speed = 36;
  const e1 = mk({ ds: 3 });
  pl.collide(e1);
  hits.push(e1.zone);
  pl.cooldown = 0;
  const e2 = mk({ ds: -3 });
  pl.collide(e2);
  hits.push(e2.zone);
  pl.cooldown = 0;
  const e3 = mk({ lonOverlap: 3, latOverlap: 0.3, ds: 0.5, dx: 1.2 });
  pl.collide(e3);
  hits.push(e3.zone);
  pl.cooldown = 0;
  const e4 = mk({ lonOverlap: 3, latOverlap: 0.3, ds: 0.5, dx: -1.2 });
  pl.collide(e4);
  hits.push(e4.zone);
  check('Zonen: Auffahren vorn, von hinten hinten, seitlich die getroffene Seite', hits.join() === 'front,rear,right,left', hits.join(', '));
  check('Zusammenstöße zählen in den Schaden', pl.damage.hits === 4 && pl.hits === 4 && pl.damage.zones.front === 1 && pl.damage.zones.right === 1);
}

// --- 8. Tastenlogik, Stick und Touch ----------------------------------------------------------------------------------
section('Tasten, Stick, Touch');
{
  const k = new SteerKeys();
  k.press('ArrowLeft', -1, 10);
  k.press('ArrowRight', 1, 20);
  const a = k.dir;
  k.release('ArrowRight', 30);
  const b = k.dir;
  k.press('ArrowLeft', -1, 35); // Wiederholung
  k.press('KeyA', -1, 40);
  k.release('ArrowLeft', 50);
  const c = k.dir;
  k.releaseAll(60);
  check('beide Richtungen: die zuletzt gedrückte gewinnt, Loslassen gibt die andere zurück', a === 1 && b === -1 && c === -1 && k.dir === 0);
  const log = k.take(0, 100);
  check('Kanten mit Zeitanteil, Wiederholungen ohne Wirkung', JSON.stringify(log) === JSON.stringify([[0.1, -1], [0.2, 1], [0.3, -1], [0.6, 0]]), JSON.stringify(log));
  const late = new SteerKeys();
  late.press('KeyD', 1, 5);
  check('verspätet zugestellte Kante liegt am Bildanfang', late.take(10, 20)[0][0] === 0);
  check('Stick: Totzone und sanfte Kennlinie', stickCurve(0.1) === 0 && stickCurve(1) === 1 && stickCurve(-1) === -1 && stickCurve(0.5) < 0.5 && stickCurve(0.5) > 0.2);
  let mono = true;
  for (let x = -1; x < 1; x += 0.01) if (stickCurve(x + 0.01) < stickCurve(x)) mono = false;
  check('Stick: monoton', mono);
  check('Touch: Totzone, voller Einschlag am Rand', dragToAnalog(2, 70) === 0 && dragToAnalog(70, 70) === 1 && dragToAnalog(-140, 70) === -1 && dragToAnalog(35, 70) > 0.3 && TOUCH_DEAD < 0.1);
  check('Touch: Wischen erkannt, Ziehen nicht', swipeDir(60, 8, 150) === 1 && swipeDir(-50, 5, 200) === -1 && swipeDir(60, 8, 600) === 0 && swipeDir(20, 0, 100) === 0 && swipeDir(40, 50, 120) === 0);
}

// Ein Abbruch darf weder eine neue Spur bestellen noch eine bereits bestellte verlieren.
for (const geraet of ['Tastatur', 'Gamepad']) {
  const input = new Input();
  const p = new Player();
  p.configure({ tip: true });
  p.x = p.lanes[1];
  p.speed = 25;
  const pad = { index: 0, connected: true, axes: [], buttons: [] };
  pad.buttons[PAD_DRIVE.left] = { pressed: true };
  if (geraet === 'Tastatur') input.onKey({ code: 'KeyA', preventDefault() {} }, true);
  else Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
  const schritt = () => {
    input.poll();
    p.update(1 / 60, input);
    input.endFrame();
  };
  schritt();
  check(geraet + ': Lenktaste vor dem Abbruch gedrückt', p.ctrl.key === -1);
  if (geraet === 'Tastatur') input.releaseAll();
  else delete navigator.getGamepads;
  schritt();
  check(geraet + ': Abbruch ist kein Tipp', !p.laneChanging && !p.ctrl.held);
  input.onKey({ code: 'KeyA', preventDefault() {} }, true);
  input.onKey({ code: 'KeyA' }, false);
  schritt();
  check(geraet + ': neuer Tipp wechselt die Spur', p.laneChanging);
  input.releaseAll();
  schritt();
  check(geraet + ': angefangener Spurwechsel läuft weiter', p.laneChanging);
}

// Zwei Quellen lenken in dieselbe Richtung (Taste A und der linke Touch-Knopf), eine bricht ab: Der Druck läuft
// durchgehend weiter, seine Dauer beginnt nicht neu. Sonst zählte das baldige Loslassen als Tipp. Wechselt die Richtung
// dabei oder war es die einzige Quelle, ist der Druck verworfen. (Codex, PR 304)
{
  const fahrt = (zweite) => {
    const input = new Input();
    const p = new Player();
    p.configure({ tip: true });
    p.x = p.lanes[1];
    const uhr = performance.now;
    let ms = uhr.call(performance);
    performance.now = () => ms;
    const lauf = (dauer) => {
      for (let t = 0; t < dauer; t += 10) {
        ms += 10;
        input.poll();
        p.update(0.01, input);
        input.endFrame();
      }
    };
    try {
      input.poll();
      input.onKey({ code: 'KeyA', preventDefault() {}, timeStamp: ms }, true);
      lauf(1000);
      const vorher = p.ctrl.presses;
      if (zweite) {
        input.touchSteer('touch', zweite, true, ms);
        lauf(100);
        input.cancelSteer('touch', ms);
      }
      lauf(50);
      const neu = p.ctrl.presses - vorher;
      input.onKey({ code: 'KeyA', timeStamp: ms }, false);
      lauf(50);
      return { neu, wechsel: p.laneChanging };
    } finally {
      performance.now = uhr;
    }
  };
  const allein = fahrt(0);
  const gleich = fahrt(-1);
  check('Zweite Quelle: langer Druck allein ist kein Tipp', !allein.wechsel && allein.neu === 0);
  check('Zweite Quelle: Ihr Abbruch lässt den gehaltenen Druck weiterlaufen', !gleich.wechsel && gleich.neu === 0, JSON.stringify(gleich));
  check('Zweite Quelle: Gegenrichtung bleibt ein eigener Druck', fahrt(1).neu === 2);
}

// Beginnt kurz nach dem Druck eine Szene (Ladestopp, Folge, Automat), fährt der Wagen mit STOP_CTL weiter. Die
// Lenktaste ist damit nicht losgelassen: kein Spurwechsel, weder in der Szene noch danach. (Durchsicht PR 285)
{
  const input = new Input();
  const p = new Player();
  p.configure({ tip: true });
  p.x = p.lanes[1];
  p.speed = 25;
  input.onKey({ code: 'KeyA', preventDefault() {} }, true);
  input.poll();
  p.update(1 / 60, input);
  input.endFrame();
  check('Szene: Lenktaste vor ihrem Beginn gedrückt', p.ctrl.key === -1);
  p.update(1 / 60, STOP_CTL);
  check('Szene: Ihr Beginn ist kein Tipp', !p.laneChanging && !p.ctrl.held && !p.ctrl.key);
}

// --- 9. Schadensmodell ----------------------------------------------------------------------------------------------------
section('Schadensmodell');
{
  const d = new Damage(3);
  d.hit('front');
  d.hit('front');
  d.hit('left');
  d.scrape('right');
  check('Zonen steigen je Treffer, Schrammen kosten nichts', d.zones.front === 2 && d.zones.left === 1 && d.scratches.right === 1 && d.hits === 3 && d.left === 0);
  check('Wort für den Mittelbildschirm', d.word('front') === 'Stoßfänger vorn: verbeult', d.word('front'));
  const json = JSON.stringify(d);
  const e = Damage.from(JSON.parse(json));
  check('serialisierbar', JSON.stringify(e) === json);
  const n = e.repair(2);
  check('Reparatur: älteste zuerst, mit Pflaster', n === 2 && e.zones.front === 0 && e.zones.left === 1 && e.patches.length === 2 && e.patches[0].zone === 'front' && e.left === 2);
  check('Reparatur ohne Schaden tut nichts', new Damage(3).repair(1) === 0);
  for (let i = 0; i < 6; i++) d.hit('rear');
  check('Stufen bleiben bei 3', d.zones.rear === 3);
  check('Sprüche ohne Platzhalter', ZONES.every((z) => !/[{}]/.test(damageLine('more', z, () => 0.5)) && !/[{}]/.test(damageLine('first', z, () => 0.4))));
  check('alter Spielstand ohne Schaden lädt', Damage.from(undefined).hits === 0 && Damage.from({ zones: { front: 9 } }).zones.front === 3);
  {
    // Anzeigen bauen nur bei neuer Versionsnummer neu: nach dem Zurücksetzen darf keine alte Nummer wiederkommen
    const v = new Damage(3);
    v.hit('left');
    const seen = new Set([v.version]);
    v.reset(3);
    seen.add(v.version);
    v.hit('left');
    check('Versionsnummer wiederholt sich nach dem Zurücksetzen nicht', !seen.has(v.version) && v.version > Math.max(...seen), [...seen].join(', ') + ' → ' + v.version);
    const w = new Damage(3);
    const heil = w.pristine;
    w.scrape('right');
    const kratzer = w.pristine;
    w.reset(3);
    check('pristine: nur ganz heil (auch ohne Kratzer und Pflaster)', heil && !kratzer && w.pristine);
  }
}

// --- 9a. Einstellungen aus alten Spielständen ------------------------------------------------------------------------
section('Fahr-Einstellungen (alte Spielstände)');
{
  const { driveSettings, driveDefaults, playerOptions } = await import('../src/ui/drive-settings.js');
  // ein Spielstand von vor Paket H kennt nur die alten Schlüssel: alles Neue kommt aus der Voreinstellung des Geräts
  const old = { sound: true, speech: false, chat: true, volume: 0.8, quality: 'hoch' };
  check('alter Spielstand → Voreinstellungen (Tastatur)', JSON.stringify(driveSettings(old, false)) === JSON.stringify(driveDefaults(false)));
  check('alter Spielstand → Voreinstellungen (Handy: Tempomat an)', driveSettings(old, true).cruise === true && driveSettings(old, false).cruise === false);
  const broken = { laneAssist: 'kaputt', curveAssist: 3, steerSens: 7, tipLane: 'ja', cruise: null, touchMode: 'x', vibration: 1 };
  check('kaputte Werte → Voreinstellung', JSON.stringify(driveSettings(broken, false)) === JSON.stringify(driveDefaults(false)));
  // Neue und alte Spielstände starten in der Mitte. Auch die beiden Anschläge sind gültige eigene Werte.
  for (const touch of [false, true]) {
    for (const eintrag of [{}, old, broken, { steerSens: null }, { steerSens: 0 }, { steerSens: 1 }]) {
      const ds = driveSettings(eintrag, touch);
      const p = new Player();
      p.configure(playerOptions(ds));
      p.reset({});
      const soll = [0, 1].includes(eintrag.steerSens) ? eintrag.steerSens : 0.5;
      check(`Lenkempfindlichkeit (${touch ? 'Touch' : 'Tastatur'}), gespeichert ${eintrag.steerSens} → ${soll}`, ds.steerSens === soll && p.opts.sens === soll);
    }
  }
  const mine = { laneAssist: 'an', curveAssist: 'stark', steerSens: 0.4, tipLane: true, cruise: true, touchMode: 'tasten', vibration: false };
  const ds = driveSettings({ ...old, ...mine }, false);
  check('eigene Werte bleiben erhalten', Object.keys(mine).every((k) => ds[k] === mine[k]));
  const po = playerOptions(ds);
  check('… und erreichen die Fahrphysik', po.laneAssist === 'an' && po.curveAssist === 'stark' && po.sens === 0.4 && po.tip === true && po.cruise === true);
}

// --- 9c. Lenkempfindlichkeit und ruhiger Blick (Besitzer, 16.12.2026) -----------------------------------------------
section('Lenkempfindlichkeit und ruhiger Blick (16.12.2026)');
{
  // „Die Lenkempfindlichkeit kann auf der Tastatur gerne noch etwas runter. Es ruckelt auch auf der niedrigsten Stufe.“
  const hold = (kmh, sens) => drive({ kmh, dur: 1.6, edges: [[0.1, 1], [0.7, 0]], opts: { sens } }).r;
  const yawOf = (kmh, sens) => {
    const p = new Player();
    p.configure({ cruise: true, laneAssist: 'aus', curveAssist: 'aus', tip: false, sens });
    p.reset({});
    p.setLimits(WIDE);
    p.speed = p.cruiseSet = kmh * KMH;
    const ys = [];
    let key = 0;
    for (let f = 0; f < 96; f++) {
      const t = f / 60;
      const want = t >= 0.1 && t < 0.7 ? 1 : 0;
      const log = want !== key ? [[0, want]] : [];
      key = want;
      p.update(1 / 60, { steer: key, steerKey: key, steerLog: log, analog: 0, throttle: 0, brake: 0, lane: 0 }, { wet: 0, kappa: 0, grade: 0 });
      ys.push(p.yaw);
    }
    let rate = 0;
    let acc = 0;
    for (let i = 2; i < ys.length; i++) {
      const r = (ys[i] - ys[i - 1]) * 60;
      rate = Math.max(rate, Math.abs(r));
      acc = Math.max(acc, Math.abs(r - (ys[i - 1] - ys[i - 2]) * 60) * 60);
    }
    return { rate: (rate * 180) / Math.PI, acc: (acc * 180) / Math.PI };
  };
  for (const kmh of [50, 100, 130]) {
    const a = hold(kmh, 1);
    const b = hold(kmh, 0);
    const dxA = a.at(-1).x - a[0].x;
    const dxB = b.at(-1).x - b[0].x;
    check(`${kmh} km/h: ganz links lenkt 0,6 s Halten höchstens 60 % so weit wie ganz rechts`, dxB > 0.2 && dxB <= 0.6 * dxA, `${f3(dxB)} m statt ${f3(dxA)} m`);
    const ya = yawOf(kmh, 1);
    const yb = yawOf(kmh, 0);
    // bei 50 km/h stößt ganz rechts die Gier an ihre weiche Grenze (0,22 rad), daher dort nur 70 %
    const q = kmh < 80 ? 0.7 : 0.5;
    check(`${kmh} km/h: Blick schwenkt ganz links höchstens ${q * 100} % so schnell`, yb.rate <= q * ya.rate, `${yb.rate.toFixed(0)} statt ${ya.rate.toFixed(0)} °/s`);
    // vorher (harte Kappe, ungefilterte Gier): 4657 / 1880 / 1398 °/s² ganz rechts, 5045 / 1517 / 1124 ganz links
    check(`${kmh} km/h: kein Ruck im Blick (Gier-Beschleunigung ganz links < 700 °/s², ganz rechts < 1800)`, yb.acc < 700 && ya.acc < 1800, `${yb.acc.toFixed(0)} / ${ya.acc.toFixed(0)} °/s²`);
  }
  // „Auch auf der Landstraße ruckelt die Lenkung mit der Tastatur bei niedriger Geschwindigkeit sehr“: langsam dreht
  // die Nase ganz links höchstens um SENS.ang (vorher bei 30–70 km/h bis 12,6°, Schwenk bis 181 °/s)
  for (const kmh of [30, 50, 70]) {
    const y = yawOf(kmh, 0);
    const r = hold(kmh, 0);
    const ang = (Math.max(...r.map((o) => Math.abs(o.psi))) * 180) / Math.PI;
    check(`${kmh} km/h ganz links: Nase höchstens 6,5°, Schwenk < 40 °/s, Ruck < 500 °/s²`, ang <= 6.5 && y.rate < 40 && y.acc < 500, `${ang.toFixed(1)}°, ${y.rate.toFixed(0)} °/s, ${y.acc.toFixed(0)} °/s²`);
  }
  // Beim Rangieren schlägt der Wagen bei jeder Stellung mindestens so weit ein wie in der Mitte (RANGIEREN, Testfahrt
  // 24.12.2026: Ganz links brauchte er 34 m, um rückwärts eine Spur weiter zu kommen), und der Blick bleibt dabei ruhig
  const zurueck = (sens) => {
    const p = new Player();
    p.configure({ laneAssist: 'aus', curveAssist: 'aus', tip: false, sens });
    p.reset({});
    p.setLimits(WIDE);
    p.speed = 0;
    p.x = 0;
    p.s = p.sFar = 1000;
    for (let f = 0; f < 60 * 30 && p.x < 3.5; f++) p.update(1 / 60, { steer: 1, steerKey: 1, steerLog: [], analog: 0, throttle: 0, brake: 1, brakeKey: true }, { reverse: true });
    return 1000 - p.s;
  };
  const wege = [0, 0.25, 0.5, 1].map(zurueck);
  check('rückwärts eine Spur weiter (3,5 m) nach höchstens 11,5 m, bei jeder Lenkempfindlichkeit', wege.every((w) => w > 3 && w < 11.5), wege.map((w) => w.toFixed(1) + ' m').join(', '));
  check('… der ganze Rückwärtsgang zählt als Rangieren', RANGIEREN.bis >= REVERSE.vmax, `${(RANGIEREN.bis * 3.6).toFixed(0)} km/h`);
  for (const kmh of [6, 10, 15, 20, 25]) {
    const y = yawOf(kmh, 0);
    check(`${kmh} km/h ganz links: Schwenk < 55 °/s, Ruck < 600 °/s²`, y.rate < 55 && y.acc < 600, `${y.rate.toFixed(0)} °/s, ${y.acc.toFixed(0)} °/s²`);
  }
  const vq = (kmh, sens) => steerParams({}, { v: kmh * KMH, wet: 0, latMul: 1, sens, wetGrip: 0.66 }).vq;
  let sprung = 0;
  for (let k = 0; k < 60; k += 0.5) for (const sens of [0, 0.2, 0.4]) sprung = Math.max(sprung, Math.abs(vq(k + 0.5, sens) - vq(k, sens)));
  check('der Übergang vom Rangieren zur Fahrt ist stetig (je 0,5 km/h höchstens 0,08 m/s)', sprung < 0.08, `${sprung.toFixed(3)} m/s`);
  const s1 = { vq: 0 };
  check('ganz rechts bleibt die Querfahrt unverändert (auch langsam, mit Sportreifen)', [5, 8, 11, 14, 30].every((v) => {
    steerParams(s1, { v, wet: 0, latMul: 1.36, sens: 1, wetGrip: 0.66 });
    return Math.abs(s1.vq - STEER.vLat * 1.36 * Math.min(1, v / STEER.vFull) * agileSteer(v)) < 1e-9;
  }));
  const mid = hold(100, 0.5);
  const lo = hold(100, 0);
  const hi = hold(100, 1);
  check('Regler wirkt stetig (0 < 0,5 < 1)', lo.at(-1).x < mid.at(-1).x && mid.at(-1).x < hi.at(-1).x);
}

// --- 9b. Feinmotorik (Nachtrag 11:23): nur Tipps, ±0,2 m um eine Ziellinie, alt gegen neu ------------------------
section('Feinmotorik (tools/fine-mess.mjs, 10 Fahrer)');
{
  const { fineStats, TASKS, VARIANTS } = await import('./fine-mess.mjs');
  const [old, , neu] = VARIANTS;
  for (const key of Object.keys(TASKS)) {
    const a = fineStats(old, TASKS[key], 10);
    const b = fineStats(neu, TASKS[key], 10);
    check(`${TASKS[key].name}: neu ≥ 95 % der Zeit im Band, jeder Fahrer ≥ 90 %`, b.inBand >= 0.95 && b.worstBand >= 0.9, `${(b.inBand * 100).toFixed(0)} % (schlechtester ${(b.worstBand * 100).toFixed(0)} %), ${b.taps.toFixed(1)} Tipps`);
    check(`${TASKS[key].name}: neu genauer als alt, mit höchstens so vielen Tipps`, b.rms < a.rms && b.taps <= a.taps, `Fehler ${f3(b.rms)} gegen ${f3(a.rms)} m, Tipps ${b.taps.toFixed(1)} gegen ${a.taps.toFixed(1)}`);
  }
}

// --- Fahrwerk (Testlauf 20.11.: „Der Wagen schwimmt!“) ------------------------------------------------------------------
section('Fahrwerk: straff, ohne Schaukeln (src/game/chassis.js)');
{
  // Spurwechsel bei 100 km/h mit den Standard-Fahrhilfen: Taste halten, bis der Wagen 3 m weiter ist, loslassen; das
  // Fahrwerk sieht die rohe Querbeschleunigung (Spitzen über 40 m/s²) wie im Spiel
  const lane = (level, fps = 60) => {
    const p = new Player();
    p.configure({ cruise: true, laneAssist: 'sanft', curveAssist: 'sanft', tip: false, sens: 1 });
    p.reset(level ? { fahrwerk: level } : {});
    p.setLimits({ left: -7.8, right: 10, lanes: [LANE(0), LANE(1), LANE(2), LANE(3)] });
    p.x = LANE(1);
    p.speed = 100 * KMH;
    p.cruiseSet = p.speed;
    const ch = new Chassis();
    const dt = 1 / fps;
    let key = 1;
    let first = true;
    let tRel = null;
    const out = [];
    for (let t = 0; t < 3; t += dt) {
      const log = first ? [[0, 1]] : [];
      first = false;
      if (key && p.x - LANE(1) >= 3) {
        log.push([0, 0]);
        key = 0;
        tRel = t;
      }
      p.update(dt, { steer: key, steerKey: key, steerLog: log, analog: 0, throttle: 0, brake: 0 }, {});
      ch.update(dt, p.latAcc, p.firm);
      out.push({ t: t + dt, a: ch.a, roll: ch.roll, head: ch.head, tilt: ch.tilt });
    }
    let quiet = 0;
    for (let i = out.length - 1; i >= 0; i--) {
      if (Math.abs(out[i].roll) > 0.0017 || Math.abs(out[i].head) > 0.002) {
        quiet = out[i].t - tRel;
        break;
      }
    }
    const peak = (k) => Math.max(...out.map((q) => Math.abs(q[k])));
    return { quiet, roll: peak('roll'), head: peak('head'), tilt: peak('tilt'), a: peak('a'), out, tRel };
  };
  const L0 = lane(0);
  const L1 = lane(1);
  const L2 = lane(2);
  check('Serie: gefühlte Querbeschleunigung bleibt unter der Haftgrenze (≤ 7 m/s²), obwohl die Lenkung 40 m/s² meldet', L0.a <= CHASSIS.feel + 1e-9, `${f3(L0.a)} m/s²`);
  check('Serie: Wanken ≤ 1°, Kopf ≤ 2,5 cm, Kameraneigung ≤ 0,5°', L0.roll <= 0.0175 && L0.head <= 0.025 && L0.tilt <= 0.0088, `${f3((L0.roll * 180) / Math.PI)}°, ${f3(L0.head * 100)} cm, ${f3((L0.tilt * 180) / Math.PI)}°`);
  check('Serie: 0,55 s nach dem Loslassen ist das Bild ruhig (Wanken < 0,1°, Kopf < 2 mm; vorher 1,27 s)', L0.quiet <= 0.55, `${f3(L0.quiet)} s`);
  check('Sportfahrwerk: jede Stufe ruhiger und schneller ruhig', L1.quiet < L0.quiet && L2.quiet < L1.quiet && L1.roll < L0.roll && L2.roll < L1.roll, `${f3(L0.quiet)} / ${f3(L1.quiet)} / ${f3(L2.quiet)} s, Wanken ${f3(L0.roll)} / ${f3(L1.roll)} / ${f3(L2.roll)} rad`);
  // kritisch gedämpft: Auf einen Sprung der Querbeschleunigung antwortet die Feder ohne Überschwingen
  const ch = new Chassis();
  let over = 0;
  for (let i = 0; i < 120; i++) over = Math.max(over, ch.update(1 / 60, 5, 0).a - 5);
  let back = 0;
  for (let i = 0; i < 120; i++) back = Math.min(back, ch.update(1 / 60, 0, 0).a);
  check('Feder ohne Überschwingen (Sprung hin und zurück)', over <= 1e-9 && back >= -1e-9, `${f3(over)} / ${f3(back)} m/s²`);
  // dieselbe Antwort bei 30, 60 und 144 Bildern pro Sekunde (genau gelöst für ein im Bild festes Ziel)
  const at = (fps) => {
    const c = new Chassis();
    for (let i = 0; i < Math.round(0.5 * fps); i++) c.update(1 / fps, 6, 0);
    return c.a;
  };
  check('Fahrwerk bildratenfest (30/60/144 fps nach 0,5 s gleich)', Math.abs(at(30) - at(144)) < 1e-6 && Math.abs(at(60) - at(144)) < 1e-6, `${f3(at(30))} / ${f3(at(60))} / ${f3(at(144))}`);
  // Sportreifen: Haftgrenze +12 % je Stufe; Sportfahrwerk: weniger Kurvendrift
  const P = {};
  const grip = (lvl) => {
    const p = new Player();
    p.reset({ reifen: lvl });
    return steerParams(P, { v: 36, wet: 0, latMul: p.latMul, sens: 1, wetGrip: p.wetGrip, grip: p.gripMul, firm: p.firm }).grip;
  };
  check('Sportreifen: Haftgrenze 8 → 8,96 → 9,92 m/s²', Math.abs(grip(0) - 8) < 1e-9 && Math.abs(grip(1) - 8.96) < 1e-9 && Math.abs(grip(2) - 9.92) < 1e-9, `${f3(grip(0))} / ${f3(grip(1))} / ${f3(grip(2))}`);
  // Kurve R 800 m bei 130 km/h freihändig (Kurvenhilfe sanft): Drift nach außen nach 6 s, Serie gegen Sportfahrwerk 2
  const drift = (lvl) => {
    const p = new Player();
    p.configure({ cruise: true, laneAssist: 'aus', curveAssist: 'sanft' });
    p.reset({ fahrwerk: lvl });
    p.setLimits(WIDE);
    p.speed = 130 * KMH;
    p.cruiseSet = p.speed;
    for (let i = 0; i < 360; i++) p.update(1 / 60, { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 0 }, { kappa: 1 / 800 });
    return p.vx;
  };
  const d0 = drift(0);
  const vk = (130 * KMH) ** 2 / 800;
  check('Kurvendrift freihändig = (1 − Hilfe)·v²κ/μ (Serie μ 2,6/s: 0,31 m/s statt 0,43 m/s)', Math.abs(d0 - (0.5 * vk) / STEER.mu) < 0.01, `${f3(d0)} m/s`);
  check('Sportfahrwerk 2: Kurvendrift −29 %', Math.abs(drift(2) / d0 - 1 / 1.4) < 0.01, `${f3(drift(2))} gegen ${f3(d0)} m/s`);
}

// --- Bremsen (Testlauf 20.11.: Sportbremsen im Shop) ------------------------------------------------------------------
section('Bremsen: Bremsweg aus 130 km/h, Serie und Sportbremsen (src/game/player.js BRAKES)');
{
  // Vollbremsung aus 130 km/h bis zum Stand (Tempomat an, wie meist im Spiel), gemessen ab dem Tritt aufs Pedal
  const stop = (level, wet, fps = 60) => {
    const p = new Player();
    p.configure({ cruise: true, laneAssist: 'aus', curveAssist: 'aus' });
    p.reset(level ? { bremse: level } : {});
    p.setLimits(WIDE);
    p.speed = 130 * KMH;
    p.cruiseSet = p.speed;
    const s0 = p.s;
    let t = 0;
    while (p.speed > 0 && t < 20) {
      p.update(1 / fps, { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 1 }, { wet });
      t += 1 / fps;
    }
    return { d: p.s - s0, t };
  };
  const v = 130 * KMH;
  const dry = [0, 1, 2].map((l) => stop(l, 0));
  const wet = [0, 1, 2].map((l) => stop(l, 1));
  const m = (r) => r.map((q) => q.d.toFixed(1).replace('.', ',')).join(' / ');
  check('Serie trocken: Bremsweg = v²/2a mit a 9,5 m/s² (68,6 m)', Math.abs(dry[0].d / ((v * v) / (2 * BRAKES.a)) - 1) < 0.01, `${f3(dry[0].d)} m in ${f3(dry[0].t)} s`);
  check('Sportbremsen: jede Stufe kürzer, trocken und nass', dry[1].d < dry[0].d && dry[2].d < dry[1].d && wet[1].d < wet[0].d && wet[2].d < wet[1].d, `trocken ${m(dry)} m, nass ${m(wet)} m`);
  check('Nässe kostet mit Sportbremsen weniger (Mehrweg nass 22 → 16 → 10 %)', wet[0].d / dry[0].d > wet[1].d / dry[1].d && wet[1].d / dry[1].d > wet[2].d / dry[2].d, [0, 1, 2].map((l) => `${((wet[l].d / dry[l].d - 1) * 100).toFixed(0)} %`).join(' / '));
  // der Shop verspricht, was die Physik hält: Prozente im Text = gemessene Verkürzung
  const art = SHOP.find((a) => a.id === 'bremse');
  // Tasten-Pedal (PEDAL): so lange, bis die Bremse beim Halten voll tritt
  const full = (level) => {
    const p = new Player();
    p.reset(level ? { bremse: level } : {});
    p.setLimits(WIDE);
    p.speed = 130 * KMH;
    let t = 0;
    while (t < 2) {
      p.update(1 / 240, { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 1, brakeKey: true }, {});
      t += 1 / 240;
      if (p.pedalBrake >= 0.999) break;
    }
    return t;
  };
  const tFull = [0, 1, 2].map(full);
  for (const l of [1, 2]) {
    const want = `Bremse spricht ${Math.round((1 - tFull[l] / tFull[0]) * 100)}\u00a0% schneller an, ABS sanfter, Bremsweg −${Math.round((1 - dry[l].d / dry[0].d) * 100)}\u00a0%, bei Nässe −${Math.round((1 - wet[l].d / wet[0].d) * 100)}\u00a0%`;
    check(`Shop „Sportbremsen“ Stufe ${l}: Text = Messung`, art.effect(l) === want, `${art.effect(l)} | gemessen: ${want}`);
  }
  const at = (fps) => stop(0, 0, fps).d;
  check('Bremsweg bildratenfest (30/60/144 fps auf 1 % gleich)', Math.abs(at(30) / at(144) - 1) < 0.01 && Math.abs(at(60) / at(144) - 1) < 0.01, `${f3(at(30))} / ${f3(at(60))} / ${f3(at(144))} m`);
}

// --- 10. Rechenzeit -----------------------------------------------------------------------------------------------------
section('Rechenzeit');
{
  const p = new Player();
  p.reset({});
  p.speed = 130 * KMH;
  const N = 4000;
  const ctl = { steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0.5, brake: 0 };
  // fünf Blöcke, der schnellste zählt, gemessen an der Rechenzeit dieses Prozesses (process.cpuUsage wie in
  // shape-test), nicht an der Wanduhr: Auf einem geteilten Rechner misst die Wanduhr vor allem die anderen
  // (CI-Prüfung vom 08.12.2026, Befund 6)
  let us = Infinity;
  for (let b = 0; b < 5; b++) {
    const c0 = process.cpuUsage();
    for (let i = 0; i < N; i++) {
      ctl.steerLog = i % 40 === 0 ? [[0.3, 1]] : i % 40 === 10 ? [[0.5, 0]] : [];
      ctl.steer = ctl.steerKey = i % 40 < 10 ? 1 : 0;
      p.update(1 / 60, ctl, { wet: 0.3, kappa: 1 / 900, grade: 0.01 });
      if (p.x > 9) p.x = 0;
    }
    const c = process.cpuUsage(c0);
    us = Math.min(us, (c.user + c.system) / N);
  }
  check('Fahrphysik kostet nichts Messbares (< 40 µs pro Bild)', us < 40, `${us.toFixed(1)} µs pro Bild bei 60 fps`);
}

console.log(`\n${checks - fails} von ${checks} Prüfungen bestanden.`);
if (fails) process.exit(1);
