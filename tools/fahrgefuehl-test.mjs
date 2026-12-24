// Prüfstand Fahrgefühl (06.12.2026, „Kann das Fahrgefühl des Wagens optimiert werden?“): misst ohne Grafik, was man
// beim Fahren spürt, und hält es fest, damit spätere Änderungen das Gefühl nicht unbemerkt verschieben.
// node tools/fahrgefuehl-test.mjs
// - Pedale von Tasten bauen sich auf (PEDAL): ein kurzer Tipp bremst sanft, gehalten voll; Trigger wirken direkt.
// - Rekuperation (REGEN): Gas loslassen bremst spürbar, „Niedrig“ halb so stark, Bremslichter bei kräftiger
//   Rekuperation, der Akku lädt beim Ausrollen ein klein wenig nach (nicht mit leerem Akku).
// - Nicken (chassis.js): Bremsen senkt die Nase, Beschleunigen hebt sie, ohne Überschwingen; das Sportfahrwerk nickt
//   weniger und ist schneller ruhig.
// - ABS bei Vollbremsung, mit Sportbremsen sanfter.
// - Fahrbahn (fahrbahn.js): Fugen fest am Meter, jede zweimal (Vorder-, dann Hinterachse), Brückenenden kräftig,
//   der Standstreifen rumpelt dicht, Orte rauer als die Autobahn; rückwärts und bei Sprüngen nichts; der Hub der
//   Karosserie bleibt klein und klingt ohne Nachwippen ab, mit Sportfahrwerk schneller.
// - Bremslicht: aus, wo der Wagen in P steht.
// - Messwerte: 0 auf 100, Bremsweg 100 auf 0, Verzögerung ohne Pedal bei 130 km/h.
import { Player, KMH, PEDAL, REGEN, regenDecel, pedalRamp, driveAccel } from '../src/game/player.js';
import { speedSteer, calmSteer } from '../src/game/steering.js';
const VMAX = 200 / 3.6;
import { Chassis, CHASSIS } from '../src/game/chassis.js';
import { Fahrbahn, FAHRBAHN, belagOf } from '../src/game/fahrbahn.js';
import { mainSource } from './lib/main-source.mjs';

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
  ok(t100 > 4.3 && t100 < 4.9, `0 auf 100 in ${f2(t100)} s (echtes Model 3 LR: 4,4 s)`);
  // oben heraus wie bisher: 100 auf 200 in gut 15 s
  const q = car();
  q.speed = 100 * KMH;
  let t2 = 0;
  while (q.kmh < 200 && t2 < 40) {
    q.update(1 / 60, ctl({ throttle: 1 }), {});
    t2 += 1 / 60;
  }
  ok(t2 > 14.5 && t2 < 15.7, `100 auf 200 in ${f2(t2)} s (wie bisher gut 15 s)`);
  // der Boost aus dem Shop bleibt ein spürbarer Schritt darüber
  ok(driveAccel(5, VMAX, 1.2) / driveAccel(5, VMAX) > 1.19, 'Boost: +20 % je Stufe, auch unten heraus');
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

// --- Fahrbahn -----------------------------------------------------------------------------------------------------
{
  const drive = (q, from, to, v, dt = 1 / 60) => {
    const f = new Fahrbahn();
    const hits = [];
    let t = 0;
    for (let s = from; s <= to; s += v * dt, t += dt) for (const b of f.update({ ...q, s, v })) hits.push({ t, ...b });
    return hits;
  };
  // eine Brücke: Fugen bei 1000 und 1250 m, auf der Autobahn mit 30 m/s
  const v = 30;
  const br = drive({ kind: 'ab', joints: [1000, 1250] }, 900, 1350, v).filter((h) => h.power > 0.5);
  const gap = br.length === 4 ? br[1].t - br[0].t : NaN;
  ok(br.length === 4 && br[0].axle === 'front' && br[1].axle === 'rear', `Brückenfugen: je Fuge Vorder- und Hinterachse (${br.map((h) => h.axle).join(', ')})`);
  ok(Math.abs(gap - (2 * FAHRBAHN.axle) / v) < 0.04, `zwischen den Achsen vergeht Radstand / Tempo: ${f2(gap)} s`);
  // gleich bei jeder Fahrt und bei jeder Bildrate
  const a = drive({ kind: 'ab' }, 0, 5000, v).length;
  const b = drive({ kind: 'ab' }, 0, 5000, v, 1 / 144).length;
  ok(a === b && a > 20, `Fugen fest am Meter: ${a} Stöße bei 60 fps, ${b} bei 144 fps auf 5 km Autobahn`);
  const town = drive({ kind: 'stadt' }, 0, 2000, 14).length / 2;
  const ab = drive({ kind: 'ab' }, 0, 2000, 14).length / 2;
  const sh = drive({ kind: 'ab', shoulder: true }, 0, 200, 25).length / 2;
  console.log(`  Fahrbahn: Fugen je km Autobahn ${f1(ab / 2)}, Ort ${f1(town / 2)}, Standstreifen ${f1(sh * 5)}`);
  ok(town > ab && sh * 10 > town, 'der Ort hat mehr Fugen als die Autobahn, der Standstreifen rumpelt am dichtesten');
  ok(belagOf('stadt') === 'stadt' && belagOf('conn') === 'ab' && belagOf('zub') === 'land', 'Belag je Straßenart');
  // rückwärts und bei Sprüngen: nichts
  const f = new Fahrbahn();
  f.update({ kind: 'ab', s: 1010, v: 1, joints: [1000] });
  const back = f.update({ kind: 'ab', s: 990, v: 1, joints: [1000] }).length;
  f.update({ kind: 'ab', s: 1000.5, v: 30, joints: [5000] });
  const warp = f.update({ kind: 'ab', s: 6000, v: 30, joints: [5000] }).length;
  ok(back === 0 && warp === 0, `rückwärts ${back}, Sprung ${warp} Stöße`);
  // Hub der Karosserie: klein, ohne Nachwippen, mit Sportfahrwerk schneller weg
  const settle = (level) => {
    const c = new Chassis();
    c.update(1 / 60, 0, level, 0);
    c.bump(FAHRBAHN.bridge, 'front');
    let max = 0;
    let neg = 0;
    let t = 0;
    let quiet = null;
    for (let i = 0; i < 120; i++) {
      c.update(1 / 60, 0, level, 0);
      t += 1 / 60;
      max = Math.max(max, c.heave);
      neg = Math.min(neg, c.heave);
      if (quiet === null && i > 3 && c.heave < max * 0.05) quiet = t;
    }
    return { max, neg, quiet };
  };
  const s0 = settle(0);
  const s2 = settle(2);
  ok(s0.max > 0.005 && s0.max <= CHASSIS.heaveMax && s0.neg >= -1e-9, `Brückenfuge: Hub ${f1(s0.max * 1000)} mm, ohne Nachwippen`);
  ok(s2.quiet < s0.quiet, `Sportfahrwerk dämpft schneller: ruhig nach ${f2(s0.quiet)} / ${f2(s2.quiet)} s`);
}

// --- Lenkung je nach Tempo ------------------------------------------------------------------------------------------
{
  const k = (kmh) => speedSteer(kmh / 3.6);
  console.log(`  Lenkung je Tempo (gehalten, relativ): 50 km/h ${f2(k(50))}, 100 km/h ${f2(k(100))}, 160 km/h ${f2(k(160))}, 230 km/h ${f2(k(230))}`);
  ok(k(50) > 1.05 && Math.abs(k(100) - 1) < 1e-9 && k(160) < 1 && k(230) < k(160) && k(230) >= 0.79, 'im Ort wendiger, ab 100 km/h stetig ruhiger, nicht unter 0,8');
  ok(calmSteer(60 / 3.6) === 1, 'unter 100 km/h keine Beruhigung');
}

// --- Kein Strom von selbst (Besitzer, 14.12.2026): Ohne Pedal rollt der Wagen aus, auch mit Tempomat (Einstellung
// an), bis der Spieler Strom gegeben hat; erst dann hält der Tempomat das erreichte Tempo
{
  const run = (p, secs, o) => {
    for (let i = 0; i < secs * 60; i++) p.update(1 / 60, ctl(o), {});
  };
  const a = car({}, { cruise: false });
  a.speed = 30 * KMH;
  run(a, 3);
  ok(a.kmh < 29, `ohne Pedal, ohne Tempomat: rollt aus (${f1(a.kmh)} km/h nach 3 s)`);
  const b = car({}, { cruise: true });
  b.speed = 30 * KMH;
  run(b, 3);
  ok(b.cruiseSet === null && b.kmh < 29, `Tempomat an, noch kein Strom: rollt aus (${f1(b.kmh)} km/h, gesetzt ${b.cruiseSet})`);
  run(b, 2, { throttle: 1 });
  const v = b.kmh;
  run(b, 5);
  ok(b.cruiseSet !== null && Math.abs(b.kmh - v) < 1, `Tempomat nach Strom: hält ${f1(v)} km/h (nach 5 s ${f1(b.kmh)})`);
  // Bremsen, auch nur kurz, schaltet ihn ab, bis wieder Strom kommt (Besitzer, 14.12.2026)
  run(b, 0.05, { brake: 0.3 });
  const vb = b.kmh;
  // Tempomat aus: Er rollt aus und rekuperiert (Besitzer, 14.12.2026); regenSum gilt je Bild, daher hier aufsummiert
  let rg = 0;
  for (let i = 0; i < 3 * 60; i++) {
    b.update(1 / 60, ctl(), {});
    rg += b.regenSum;
  }
  ok(b.cruiseSet === null && b.kmh < vb - 1, `kurz gebremst: Tempomat aus, rollt aus (${f1(vb)} → ${f1(b.kmh)} km/h)`);
  ok(rg > 1, `Tempomat aus: rekuperiert beim Ausrollen (${f2(rg)} m/s durch Rekuperation)`);
  run(b, 1, { throttle: 1 });
  run(b, 6);
  const v2 = b.cruiseSet === null ? NaN : b.cruiseSet / KMH;
  ok(Math.abs(b.kmh - v2) < 1, `wieder Strom: Tempomat hält ${f1(v2)} km/h (${f1(b.kmh)})`);
}

// --- Gastipp mit Tempomat (Testfahrt 16.12.2026: „ein kurzer Tipp auf das Gas, der Wagen sofort auf 50 km/h
// beschleunigt“; Besitzer danach: „Erst ab 30 km/h“). Mit Tempomat an trug dessen Beschleunigung den Wagen nach dem
// Loslassen weiter: ein Tipp von 0,3 s aus dem Stand endete bei 30 statt 6 km/h, bei 90 km/h ging es bis 98 km/h. Jetzt
// wird der Wagen nach dem Loslassen nie schneller, und unter 30 km/h hält der Tempomat nichts (wie beim echten Model 3)
{
  const tipp = (secs, cruise, v0 = 0) => {
    const p = car({}, { cruise });
    p.speed = v0 * KMH;
    for (let i = 0; i < Math.round(secs * 60); i++) p.update(1 / 60, ctl({ throttle: 1, gasKey: true }), {});
    const los = p.kmh;
    let max = los;
    for (let i = 0; i < 4 * 60; i++) {
      p.update(1 / 60, ctl(), {});
      max = Math.max(max, p.kmh);
    }
    return { los, max, end: p.kmh, set: p.cruiseSet };
  };
  const zeilen = [];
  for (const secs of [0.15, 0.3, 0.5, 1]) {
    const a = tipp(secs, false);
    const b = tipp(secs, true);
    zeilen.push(`${f2(secs)} s: ${f1(b.los)} → höchstens ${f1(b.max)} km/h`);
    ok(Math.abs(a.los - b.los) < 0.01, `Gastipp ${f2(secs)} s: mit Tempomat losgelassen bei ${f1(b.los)}, ohne bei ${f1(a.los)} km/h`);
    ok(b.max <= b.los + 0.3, `Gastipp ${f2(secs)} s mit Tempomat: losgelassen bei ${f1(b.los)} km/h, danach bis ${f1(b.max)} km/h`);
    ok(b.set === null && b.end < b.los - 0.5, `Gastipp ${f2(secs)} s: unter 30 km/h hält der Tempomat nicht (gesetzt ${b.set}, nach 4 s ${f1(b.end)} km/h)`);
  }
  console.log(`  Gastipp aus dem Stand mit Tempomat: ${zeilen.join(' · ')}`);
  // ab 30 km/h hält er, was der Spieler erreicht hat, ohne darüber hinaus zu tragen
  for (const ziel of [35, 90, 160]) {
    const p = car({}, { cruise: true });
    p.speed = (ziel - 10) * KMH;
    let t = 0;
    while (p.kmh < ziel && t < 20) {
      p.update(1 / 60, ctl({ throttle: 1, gasKey: true }), {});
      t += 1 / 60;
    }
    const los = p.kmh;
    let max = los;
    for (let i = 0; i < 5 * 60; i++) {
      p.update(1 / 60, ctl(), {});
      max = Math.max(max, p.kmh);
    }
    ok(p.cruiseSet !== null && max <= los + 0.3 && Math.abs(p.kmh - los) < 0.5, `Tempomat bei ${ziel} km/h: losgelassen bei ${f1(los)}, danach bis ${f1(max)}, nach 5 s ${f1(p.kmh)} km/h`);
  }
  // unter 30 km/h, auch nach längerem Strom: Der Wagen rollt aus, und das Schild „Tempomat“ bleibt weg
  const c = car({}, { cruise: true });
  c.speed = 10 * KMH;
  while (c.kmh < 25) c.update(1 / 60, ctl({ throttle: 1 }), {});
  const v25 = c.kmh;
  for (let i = 0; i < 3 * 60; i++) c.update(1 / 60, ctl(), {});
  ok(c.cruiseSet === null && c.kmh < v25 - 1, `Tempomat bei 25 km/h: hält nicht (gesetzt ${c.cruiseSet}), rollt aus (${f1(v25)} → ${f1(c.kmh)} km/h)`);
}

// --- Fällt das Tempo ohne Bremse unter 30 km/h, hält der Tempomat nichts mehr (Code-Audit 11 R56-R1, 20.12.2026):
// Mit Tempomat 130 auf ein stehendes Stauende aufgefahren, stand der Wagen (Player.collide: höchstens das Tempo des
// Vordermanns minus 4 m/s), und der Tempomat fuhr ihn ohne Pedal wieder auf 130 – nach 6 s 34 km/h, gleich wieder in
// den Wagen davor. Jede Art Zusammenstoß, auf einen stehenden und einen langsamen Wagen: Danach wird der Wagen ohne
// Pedal nie schneller, und das Schild „Tempomat“ geht weg, sobald er unter 30 km/h ist
{
  const zeilen = [];
  for (const [art, vorn] of [['Auffahren', 0], ['Auffahren', 15], ['seitlich', 0], ['von hinten', 0]]) {
    const p = car({}, { cruise: true });
    p.speed = 120 * KMH;
    for (let i = 0; i < 30; i++) p.update(1 / 60, ctl({ throttle: 1 }), {});
    for (let i = 0; i < 60; i++) p.update(1 / 60, ctl(), {});
    const gesetzt = p.cruiseSet;
    const c = { s: p.s + 4.7, x: 0, len: 4.5, speed: vorn * KMH, oncoming: false };
    const ev = art === 'Auffahren' ? { car: c, lonOverlap: 0.4, latOverlap: 1.6, ds: 4.6, dx: 0, headOn: false } : art === 'seitlich' ? { car: c, lonOverlap: 3, latOverlap: 0.3, ds: 1, dx: 1, headOn: false } : { car: { ...c, s: p.s - 4.7, speed: 140 * KMH }, lonOverlap: 0.4, latOverlap: 1.6, ds: -4.6, dx: 0, headOn: false };
    p.collide(ev, true);
    // (das Tempo des Stoßes selbst zählt nicht: danach nur noch, was der Tempomat tut)
    const v0 = p.kmh;
    let max = v0;
    let schild = false;
    for (let i = 0; i < 6 * 60; i++) {
      p.update(1 / 60, ctl(), {});
      max = Math.max(max, p.kmh);
      if (p.kmh < 30 - 3 && p.cruiseSet !== null) schild = true;
    }
    zeilen.push(`${art} auf ${vorn} km/h: ${f1(v0)} → höchstens ${f1(max)}`);
    ok(gesetzt !== null, `${art}: Tempomat war vor dem Stoß nicht gesetzt`);
    if (v0 < 27) ok(max <= v0 + 0.3 && p.cruiseSet === null && !schild, `${art} auf einen Wagen mit ${vorn} km/h, Tempomat ${f1(gesetzt / KMH)}: danach ${f1(v0)} km/h, ohne Pedal bis ${f1(max)} km/h, Tempomat ${p.cruiseSet === null ? 'aus' : f1(p.cruiseSet / KMH)}`);
    else ok(p.cruiseSet !== null && Math.abs(p.kmh - gesetzt / KMH) < 3, `${art} bei ${f1(v0)} km/h: Tempomat hält weiter (${f1(p.kmh)} km/h)`);
  }
  console.log(`  Tempomat nach einem Zusammenstoß: ${zeilen.join(' · ')}`);
}

// --- In P leuchtet kein Bremslicht (Code-Audit 11 R78-A21, 24.12.2026): Am Weihnachtsmarkt zeigte das Display P, am
// Kaugummiautomaten stand Mini Adam draußen auf seiner Kiste, und hinten leuchteten beide Bremslichter. Die echte Zeile
// aus main.js, mit gestellter Lage; das Display zeigt P in denselben Szenen.
{
  const m = mainSource();
  const zeile = /\n( +const inP = [^\n]+\n +tesla\.setBrake\([^\n]+)\n/.exec(m)?.[1] || '';
  ok(zeile, 'main.js: Die Zeilen für Gang P und Bremslicht nicht gefunden');
  const licht = (o) => {
    let an = null;
    const lage = {
      tvRun: { on: false }, kgRun: { on: false }, stopRun: { on: false, brake: false }, game: { markt: { run: null } }, state: 'drive', chargeRun: { parked: false },
      p: { braking: 0, speed: 0 }, tesla: { setBrake: (v) => (an = !!v) }, ...o,
    };
    new Function('scope', `with (scope) { ${zeile} }`)(lage);
    return an;
  };
  for (const [wo, o, soll] of [
    ['im Stau, stehend', {}, true], ['beim Bremsen', { p: { braking: 0.6, speed: 20 } }, true], ['in freier Fahrt', { p: { braking: 0, speed: 30 } }, false],
    ['am Weihnachtsmarkt, noch in der Lücke rollend', { game: { markt: { run: { geparkt: false } } }, p: { braking: 0.5, speed: 1.4 } }, true],
    ['am Weihnachtsmarkt geparkt', { game: { markt: { run: { geparkt: true } } } }, false],
    ['am Kaugummiautomaten', { kgRun: { on: true } }, false], ['in der Folge', { tvRun: { on: true } }, false],
    ['am Supercharger', { state: 'charge' }, false], ['beim Ladestopp vor der Bucht', { stopRun: { on: true, brake: true } }, true],
  ]) ok(licht(o) === soll, `Bremslicht ${wo}: ${licht(o) ? 'an' : 'aus'}`);
  ok(/\n +if \(scr && inP\) scr\.gear = 'P';\n/.test(m), 'main.js: Das Display zeigt P nicht in denselben Szenen, in denen das Bremslicht aus ist');
}

console.log(`${checks - fails} von ${checks} Prüfungen bestanden.`);
if (fails) process.exit(1);
