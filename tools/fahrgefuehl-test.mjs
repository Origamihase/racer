// Prüfstand Fahrgefühl (06.12.2026, „Kann das Fahrgefühl des Wagens optimiert werden?“): misst ohne Grafik, was man
// beim Fahren spürt, und hält es fest, damit spätere Änderungen das Gefühl nicht unbemerkt verschieben.
// node tools/fahrgefuehl-test.mjs
// - Pedale von Tasten bauen sich auf (PEDAL): ein kurzer Tipp bremst sanft, gehalten voll; Trigger wirken direkt.
// - Rekuperation (REGEN): Gas loslassen bremst spürbar, „Niedrig“ halb so stark, Bremslichter bei kräftiger
//   Rekuperation, der Akku lädt beim Ausrollen ein klein wenig nach (nicht mit leerem Akku).
// - Nicken (chassis.js): Bremsen senkt die Nase, Beschleunigen hebt sie, ohne Überschwingen; das Sportfahrwerk nickt
//   weniger und ist schneller ruhig.
// - ABS bei Vollbremsung, mit Sportbremsen sanfter.
// - Messwerte: 0 auf 100, Bremsweg 100 auf 0, Verzögerung ohne Pedal bei 130 km/h.
import { Player, KMH, PEDAL, REGEN, regenDecel, pedalRamp } from '../src/game/player.js';
import { Chassis } from '../src/game/chassis.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const f1 = (v) => v.toFixed(1).replace('.', ',');
const f2 = (v) => v.toFixed(2).replace('.', ',');
const WIDE = { left: -20, right: 20, shoulder: Infinity };

function car(upgrades = {}, opts = {}) {
  const p = new Player();
  p.configure({ cruise: false, laneAssist: 'aus', curveAssist: 'aus', ...opts });
  p.reset(upgrades);
  p.setLimits(WIDE);
  return p;
}
const ctl = (o = {}) => ({ steer: 0, steerKey: 0, steerLog: [], analog: 0, throttle: 0, brake: 0, ...o });

// --- Messwerte ----------------------------------------------------------------------------------------------------
{
  const p = car();
  p.speed = 0;
  let t = 0;
  while (p.kmh < 100 && t < 20) {
    p.update(1 / 60, ctl({ throttle: 1 }), {});
    t += 1 / 60;
  }
  const t100 = t;
  const b = car();
  b.speed = 100 * KMH;
  const s0 = b.s;
  t = 0;
  while (b.speed > 0 && t < 20) {
    b.update(1 / 60, ctl({ brake: 1 }), {});
    t += 1 / 60;
  }
  const brakeM = b.s - s0;
  const c = car();
  c.speed = 130 * KMH;
  for (let i = 0; i < 60; i++) c.update(1 / 60, ctl(), {});
  const coast = 130 * KMH - c.speed;
  console.log(`  0 auf 100: ${f2(t100)} s · Bremsweg 100 auf 0: ${f1(brakeM)} m · ohne Pedal bei 130 km/h: ${f2(coast)} m/s²`);
  ok(t100 > 4 && t100 < 6, `0 auf 100 in ${f2(t100)} s`);
  ok(brakeM > 34 && brakeM < 45, `Bremsweg 100 auf 0: ${f1(brakeM)} m`);
  ok(coast > 1 && coast < 1.8, `Rekuperation bei 130 km/h: ${f2(coast)} m/s² (erwartet gut 1 bis 1,8)`);
}

// --- Tasten-Pedale ------------------------------------------------------------------------------------------------
{
  ok(pedalRamp(0, PEDAL.brake0, PEDAL.brakeT) === PEDAL.brake0 && pedalRamp(PEDAL.brakeT, PEDAL.brake0, PEDAL.brakeT) === 1, 'Pedal-Rampe: Anfang und Ende');
  // ein Tipp von 0,1 s auf die Bremstaste bei 100 km/h: sanft; gehalten: voll
  const tap = car();
  tap.speed = 100 * KMH;
  for (let i = 0; i < 6; i++) tap.update(1 / 60, ctl({ brake: 1, brakeKey: true }), {});
  const tapPedal = tap.pedalBrake;
  const trig = car();
  trig.speed = 100 * KMH;
  trig.update(1 / 60, ctl({ brake: 1 }), {});
  ok(tapPedal > 0.3 && tapPedal < 0.6, `kurzer Tipp (0,1 s) tritt die Bremse halb: ${f2(tapPedal)}`);
  ok(trig.pedalBrake === 1, 'Trigger (kein Tasten-Pedal) wirkt sofort voll');
  // bildratenfest: Bremsweg mit gehaltener Taste bei 30, 60, 144 fps
  const dist = (fps) => {
    const p = car();
    p.speed = 100 * KMH;
    const s0 = p.s;
    let t = 0;
    while (p.speed > 0 && t < 20) {
      p.update(1 / fps, ctl({ brake: 1, brakeKey: true }), {});
      t += 1 / fps;
    }
    return p.s - s0;
  };
  const d = [30, 60, 144].map(dist);
  ok(Math.abs(d[0] / d[2] - 1) < 0.02 && Math.abs(d[1] / d[2] - 1) < 0.01, `Bremsweg mit Taste bildratenfest: ${d.map(f1).join(' / ')} m`);
  console.log(`  Bremstaste: Tipp 0,1 s → Pedal ${f2(tapPedal)}, voll nach ${f2(PEDAL.brakeT)} s · Bremsweg 100 auf 0 mit Taste ${f1(d[1])} m`);
  // Sportbremsen sprechen schneller an
  const full = (level) => {
    const p = car(level ? { bremse: level } : {});
    p.speed = 130 * KMH;
    let t = 0;
    while (t < 2 && p.pedalBrake < 0.999) {
      p.update(1 / 240, ctl({ brake: 1, brakeKey: true }), {});
      t += 1 / 240;
    }
    return t;
  };
  const tf = [0, 1, 2].map(full);
  ok(tf[1] < tf[0] && tf[2] < tf[1], `Sportbremsen sprechen schneller an: ${tf.map(f2).join(' / ')} s`);
}

// --- Rekuperation -------------------------------------------------------------------------------------------------
{
  ok(regenDecel(0.5) === 0 && regenDecel(10) > regenDecel(36), 'Rekuperation: im Stand nichts, bei hohem Tempo schwächer');
  ok(Math.abs(regenDecel(30, 'niedrig') - regenDecel(30) * REGEN.low) < 1e-12, 'Rekuperation „Niedrig“');
  const lift = (opts, sec, kmh = 130, up = {}) => {
    const p = car(up, opts);
    p.speed = kmh * KMH;
    for (let i = 0; i < sec * 60; i++) p.update(1 / 60, ctl(), {});
    return p;
  };
  const std = lift({}, 3);
  const low = lift({ regen: 'niedrig' }, 3);
  ok(std.kmh < low.kmh - 4, `„Niedrig“ rollt freier aus: nach 3 s ${f1(std.kmh)} gegen ${f1(low.kmh)} km/h`);
  const city = lift({}, 1, 60);
  ok(city.braking > 0 && std.braking === 0, `kräftige Rekuperation (Stadttempo) zeigt Bremslicht, sanfte nicht: ${f2(city.regenA)} / ${f2(std.regenA)} m/s²`);
  // Akku: beim Ausrollen aus Autobahntempo steigt er ein klein wenig (nicht zu viel), ohne Pedal-Wechsel
  const a = car();
  a.speed = 130 * KMH;
  a.battery = 50;
  let t = 0;
  while (a.kmh > 80 && t < 60) {
    a.update(1 / 60, ctl(), {});
    t += 1 / 60;
  }
  const gain = a.battery - 50;
  console.log(`  Ausrollen 130 → 80 km/h: ${f1(t)} s, Akku ${gain >= 0 ? '+' : ''}${gain.toFixed(3).replace('.', ',')} %`);
  ok(gain > 0 && gain < 1, `Rekuperation lädt ein klein wenig nach: ${gain.toFixed(3)} %`);
  // leerer Akku: keine Ladung, er bleibt leer
  const e = car();
  e.speed = 100 * KMH;
  e.battery = 0;
  for (let i = 0; i < 120; i++) e.update(1 / 60, ctl(), {});
  ok(e.battery === 0 && e.empty, 'mit leerem Akku lädt die Rekuperation nicht');
}

// --- Nicken -------------------------------------------------------------------------------------------------------
{
  const run = (level, phase) => {
    const p = car();
    const c = new Chassis();
    p.speed = 100 * KMH;
    let min = 0;
    let max = 0;
    let last = 0;
    for (let i = 0; i < 180; i++) {
      p.update(1 / 60, ctl(phase === 'brake' ? { brake: 1 } : { throttle: 1 }), {});
      c.update(1 / 60, p.latAcc, level, p.lonAcc);
      min = Math.min(min, c.pitch);
      max = Math.max(max, c.pitch);
      if (i === 60) last = c.pitch;
    }
    return { min, max, at1: last };
  };
  const br = run(0, 'brake');
  const acc = run(0, 'gas');
  const br2 = run(2, 'brake');
  const deg = (r) => f2((r * 180) / Math.PI);
  console.log(`  Nicken: Vollbremsung ${deg(br.min)}°, Sportfahrwerk 2 ${deg(br2.min)}°, Vollgas ${deg(acc.max)}°`);
  ok(br.min < -0.012 && br.min > -0.025, `Vollbremsung senkt die Nase sichtbar, nicht zu viel: ${deg(br.min)}°`);
  ok(br.max <= 1e-9, `beim Bremsen schwingt sie nicht hoch: ${deg(br.max)}°`);
  ok(acc.max > 0.002 && acc.min >= -1e-9, `Beschleunigen hebt die Nase: ${deg(acc.max)}°`);
  ok(br2.min > br.min, 'Sportfahrwerk nickt weniger');
  // nach dem Stand: die Nase kommt ohne Überschwingen zurück
  const p = car();
  const c = new Chassis();
  p.speed = 60 * KMH;
  let over = 0;
  for (let i = 0; i < 300; i++) {
    p.update(1 / 60, ctl({ brake: 1 }), {});
    c.update(1 / 60, p.latAcc, 0, p.lonAcc);
    if (p.speed === 0) over = Math.max(over, c.pitch);
  }
  ok(over < 1e-9 && Math.abs(c.pitch) < 1e-4, `nach dem Stand ruhig, ohne Nachwippen: ${deg(over)}°, am Ende ${deg(c.pitch)}°`);
}

// --- ABS ----------------------------------------------------------------------------------------------------------
{
  const p = car();
  p.speed = 100 * KMH;
  p.update(1 / 60, ctl({ brake: 1 }), {});
  const q = car({ bremse: 2 });
  q.speed = 100 * KMH;
  q.update(1 / 60, ctl({ brake: 1 }), {});
  const r = car();
  r.speed = 100 * KMH;
  r.update(1 / 60, ctl({ brake: 0.5 }), {});
  ok(p.abs === 1 && q.abs > 0 && q.abs < 1 && r.abs === 0, `ABS: voll ${p.abs}, Sportbremsen 2 ${q.abs}, halbe Bremse ${r.abs}`);
}

console.log(`${checks - fails} von ${checks} Prüfungen bestanden.`);
if (fails) process.exit(1);
