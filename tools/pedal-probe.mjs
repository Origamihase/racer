// Pedal-Probe: Strom und Bremse kommen nur vom Spieler (Wer fährt, plan/COMMON.md). Entstanden aus Code-Audit 7
// (14.12.2026): Nach PR 216 („Am Kaugummi-Automaten soll nicht automatisch gebremst werden. Des Weiteren soll generell
// nicht automatisch Gas gegeben werden“) bremste das Spiel den Wagen trotz vollem Strom am Navi-Ziel, im Ladepark und an
// der eingeplanten Ladesäule bis zum Stand, und der Tempomat bremste vor jedem Tempolimit und 250 m vor dem 120-Schild
// eines Blitzers – auch ohne Radarwarner. Der Prüfstand, der PR 216 bewachen sollte, las nur den Quelltext.
//
//   npm run pedal                        (braucht docs/game.js: npm run build) alle Teile, je in eigenem Prozess
//   npm run pedal -- --parallel 2        höchstens 2 Teile gleichzeitig (sonst Kerne des Rechners, höchstens 4)
//   npm run pedal -- --nur ziel,blitzer  nur Teile: ziel, halt, zurueck, tipp, ort, blitzer, laden, fahrt (mit Komma
//                                        mehrere; hintereinander in einem Prozess)
//
// Im echten Spiel lenkt der Autopilot (Spur und Kurven, __MA.xxl.auto = 'lenken'), die Pedale tritt die Probe wie ein
// Mensch: Ihr Fuß kommt über die Eingabe (Input.poll, wie ein Trigger am Gamepad, der direkt wirkt), und der Wagen ist
// dabei nicht brav (Player.lawful = false), wie beim Spieler. Ein Wächter vor Player.update prüft jedes Bild der
// Fahrersteuerung (die Szenen haben ihre eigene, die bleibt, wie sie ist):
// - Beim Wagen kommt der Fuß an: Strom und Bremse, wie getreten, keine Taste, die sie erst aufbaut, und der Wagen ist
//   nicht brav – sonst „Pedal der Welt“ (main.js, Game.update oder der Autopilot gäben Pedal dazu; Code-Audit 8,
//   Befund T3, 16.12.2026: bis dahin schrieb die Probe ihren Fuß selbst kurz vor Player.update in die Steuerung und
//   übertünchte so, was die Welt davor an Pedal gab).
// - Strom ganz durch: Der Wagen wird nicht langsamer, als Fahrwiderstand und Steigung erklären (keine Bremse der Welt).
// - Kein Pedal, Tempomat aus: Er wird nicht schneller, als Fahrwiderstand, Rekuperation und Steigung erklären (kein
//   Strom von selbst), und aus dem Stand rollt er nicht an.
// - Tempomat an: Er steht auf dem Tempo, das der Fuß zuletzt mit Strom erreicht hat (erst ab 30 km/h, darunter gilt
//   „Tempomat aus“), bremst nie darunter und beschleunigt nie darüber hinaus, auch nicht gleich nach dem Loslassen
//   (Testfahrt 16.12.2026: Ein Gastipp von 0,3 s trug den Wagen bis 30 km/h).
// - Zwischen zwei Bildern der Fahrersteuerung ändert nichts das Tempo, außer einer Szene dazwischen.
// Ausgenommen sind (außer bei „Pedal der Welt“) Bilder mit Rempler, Leitplanke, Gangwechsel, Rückwärtsgang und leerem
// Akku.
//
// Die Teile:
// 1. ziel: Navi-Ziel Hanau, voller Strom ab 260 m vor dem Brunnenplatz – der Wagen fährt durch, keine Folge.
// 2. halt: Navi-Ziel Hanau, der Fahrer bremst selbst und hält neben dem Brunnen – die Folge beginnt.
// 3. zurueck: Er rollt in Hanau 9 m zu weit: keine Folge, der Rand sagt, wie weit; Bremse im Stand halten (R), zurück neben den
//    Brunnen – die Folge beginnt.
// (Jeder Teil fährt in einer frisch geöffneten Seite vom Start in Erlensee los; mit --nur fahren die vier Teile am
// Brunnen je in einer eigenen Seite, die übrigen nacheinander in einer weiteren. Gezeichnet wird unterwegs nicht.)
// 4. ort: Tempomat auf 90 km/h auf der Landstraße, ein Ort mit Tempo 50 voraus – im Ort noch 90 km/h.
// 5. blitzer: Tempomat auf 160 km/h, ein Blitzer auf der Autobahn, kein Radarwarner – an der Kamera noch 160 km/h.
// 6. laden: Ladestopp eingeplant, voller Strom – der Wagen fährt an Säule bzw. Park vorbei, kein Ladestopp.
// 7. fahrt: zwei Minuten freie Fahrt, abwechselnd 40 s Strom und 20 s ohne Pedal, mit allem, was unterwegs kommt.
// 8. tipp: Tempomat an, der Fahrer hält 14 m vor dem Brunnen in Hanau und tastet sich mit Gastipps von 0,3 s heran –
//    nach jedem Tipp rollt der Wagen, nie schneller als beim Loslassen (unter 30 km/h hält der Tempomat nichts); am
//    Haltepunkt bremst der Fahrer, und die Folge beginnt (Testfahrt 16.12.2026: „ein kurzer Tipp auf das Gas, der
//    Wagen sofort auf 50 km/h beschleunigt“).
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { oeffne } from './lib/spielseite.mjs';

const arg = (name) => {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : null;
};
const NUR = arg('nur') ? new Set(arg('nur').split(',')) : null;
const teil = (n) => !NUR || NUR.has(n);

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
  return c;
};
const sek = (t0) => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
const t00 = Date.now();

// --- in der Seite ---------------------------------------------------------------------------------------------------
/**
 * Der Fuß der Probe und der Wächter (in der Seite, einmal nach oeffne). __PP.fuss(p, trip, g) gibt { throttle, brake }
 * für das nächste Bild (__PP.f: was der Fuß in diesem Bild tritt); __PP.verstoss sammelt, was der Wächter fand.
 */
function einrichten() {
  const g = __MA.game;
  g.endless = true;
  g.player.maxHits = 1e6;
  const p = g.player;
  const input = __MA.input;
  const orig = p.update.bind(p);
  const poll = input.poll.bind(input);
  const G = 9.81;
  // (soll: Tempo des letzten Bilds mit Strom, { lo, hi } – darauf setzt Strom den Tempomaten)
  const P = (window.__PP = { fuss: () => ({ throttle: 0, brake: 0 }), f: { throttle: 0, brake: 0 }, verstoss: [], bilder: 0, szenen: 0, lastV: null, sceneSince: false, stoss: false, leer: false, t: 0, soll: null });
  // der Fuß tritt wie der eines Menschen: über die Eingabe, die main.js zu Beginn jedes Bilds liest – wie ein Trigger
  // am Gamepad, der direkt wirkt (keine Taste, deren Pedal sich beim Halten erst aufbaut: Player PEDAL)
  input.poll = (t) => {
    poll(t);
    const f = (P.f = P.fuss(p, __MA.trip, g));
    input.throttle = f.throttle;
    input.brake = f.brake;
    input.gasKey = false;
    input.brakeKey = false;
  };
  // ein Rempler schiebt den Wagen nach dem Bild (Game.onCrash): Das zählt nicht als Pedal
  const collide = p.collide.bind(p);
  p.collide = (ev) => {
    P.stoss = true;
    return collide(ev);
  };
  p.update = function (dt, ctl, env) {
    const normal = ctl && 'steerLog' in ctl;
    if (!normal) {
      P.szenen++;
      P.sceneSince = true;
      // (eine Szene hält den Wagen an und schaltet den Tempomaten ab: Danach hält er erst wieder, was der Fuß gibt)
      P.soll = null;
      return orig(dt, ctl, env);
    }
    P.t += dt;
    // (leer: kein Verkehr, etwa für den Tempomaten auf 160 km/h – sonst führe der Wagen auf und hinge hinter einem Auto)
    if (P.leer && P.bilder % 30 === 0) {
      __MA.traffic.reset();
      __MA.gegen.reset();
    }
    const f = P.f;
    const v0 = p.speed;
    const gear0 = p.gear;
    const set0 = p.cruiseSet;
    const melde = (art, extra = {}) => {
      if (P.verstoss.length < 200) P.verstoss.push({ art, t: +P.t.toFixed(2), kmh: +(v0 * 3.6).toFixed(1), sec: __MA.trip.section.kind, place: __MA.trip.section.place, ...extra });
    };
    // beim Wagen kommt an, was der Fuß tritt – alles andere gab die Welt dazu (main.js, Game.update, der Autopilot)
    if (ctl.throttle !== f.throttle || ctl.brake !== f.brake || ctl.gasKey || ctl.brakeKey || p.lawful) {
      melde('Pedal der Welt', { fuss: { strom: f.throttle, bremse: f.brake }, wagen: { strom: ctl.throttle, bremse: ctl.brake, tasten: !!(ctl.gasKey || ctl.brakeKey), brav: p.lawful } });
    }
    if (P.lastV !== null && !P.sceneSince && !P.stoss && Math.abs(v0 - P.lastV) > 0.05) melde('Tempo zwischen zwei Bildern geändert', { vorher: +(P.lastV * 3.6).toFixed(1) });
    P.stoss = false;
    const r = orig(dt, ctl, env);
    const v1 = p.speed;
    P.bilder++;
    P.lastV = v1;
    P.sceneSince = false;
    // Strom setzt den Tempomaten auf das Tempo, das er erreicht (Player.longStep), jedes Bremsen schaltet ihn ab
    const strom = f.throttle > 0.02 && f.brake <= 0.02;
    if (f.brake > 0.02) P.soll = null;
    else if (strom) P.soll = { lo: Math.min(v0, v1), hi: Math.max(v0, v1) };
    const stoerung = p.events.some((e) => e.type === 'rail' || e.type === 'collision' || e.type === 'crash' || e.type === 'gear');
    if (stoerung || p.recoil > 0 || gear0 !== 'D' || p.gear !== 'D' || p.empty) return r;
    const grade = env.grade || 0;
    const acc = (v1 - v0) / dt;
    const drag = 0.12 + 0.00011 * v0 * v0;
    const slope = G * grade * 0.55;
    const info = { acc: +acc.toFixed(2), grade: +grade.toFixed(3), bremslicht: +p.braking.toFixed(2) };
    if (f.throttle >= 0.99 && f.brake === 0) {
      if (v0 < p.vmax * 0.95 && acc < -(drag + slope) - 0.4) melde('bremst unter vollem Strom', info);
    } else if (f.throttle === 0 && f.brake === 0) {
      if (set0 === null) {
        // ohne Pedal verzögern ihn Fahrwiderstand und Rekuperation (Code-Audit 8, Befund T3: ohne sie blieb Strom der
        // Welt bis zur Stärke der Rekuperation unbemerkt, bei 90 km/h 1,6 m/s²)
        const rg = __MA.regenDecel(v0, p.opts.regen);
        if (v0 > 0.5 && acc > -(drag + rg) - slope + 0.3) melde('wird ohne Pedal schneller', { ...info, rekuperation: +rg.toFixed(2) });
        if (v0 <= 0.5 && v1 > v0 + Math.max(0, -slope) * dt + 0.02) melde('rollt ohne Pedal an', info);
      } else {
        // der Tempomat hält das Tempo, das der Fuß zuletzt mit Strom erreicht hat: Er bremst nicht darunter und
        // beschleunigt nicht darüber hinaus, auch nicht gleich nach dem Loslassen (bis zur Testfahrt vom 16.12.2026
        // trug ihn der Antrieb des Pedals dann noch weiter: bei 90 km/h 1 s lang bis 98 km/h, aus dem Stand bis 30 km/h)
        const tempomat = { ...info, tempomat: +(set0 * 3.6).toFixed(1), fuss: P.soll && +(P.soll.hi * 3.6).toFixed(1) };
        if (!P.soll || set0 < P.soll.lo - 0.1 || set0 > P.soll.hi + 0.05) melde('Tempomat steht nicht auf dem Tempo des Fußes', tempomat);
        if (v0 < set0 - 0.3 && acc < -(drag + slope) - 0.4) melde('Tempomat bremst unter sein Tempo', tempomat);
        if (v0 > set0 + 0.1 && acc > 0.05) melde('Tempomat beschleunigt über sein Tempo', tempomat);
      }
    }
    return r;
  };
  /**
   * Navi-Ziel setzen (auch einen besuchten Ort; ohne Namen der nächste Ort auf dem Weg, dessen Brunnenplatz noch mehr
   * als davor Meter entfernt ist) und bis davor Meter vor seinen Brunnenplatz springen. Gibt { at, ort } oder null.
   */
  window.__ppZiel = (name, davor) => {
    const T = __MA.trip;
    let i = name ? __MA.orte.findIndex((q) => q.name === name) : -1;
    if (!name) {
      for (const c of T.cur.sections) {
        if (c.kind === 'stadt' && !c.start && c.place >= 0 && c.spotS !== undefined && !c.spotDone && c.spotS - davor > T.s + 1) {
          i = c.place;
          break;
        }
      }
    }
    if (i < 0) return null;
    const v = T.visited;
    if (v.includes(i)) v.splice(v.indexOf(i), 1);
    T.setTarget(i);
    window.__PP_ZIEL = i;
    // bis vor den Brunnenplatz des Ziels (Orte davor werden übersprungen)
    let r = null;
    for (let k = 0; k < 12; k++) {
      r = __MA.xxl.warpTo('spot', davor, 40000);
      const o = r && __MA.welt.arrival.stop(T);
      if (o && o.place === i) break;
      r = null;
      __MA.xxl.warp(davor + 20);
    }
    window.__PP.lastV = null;
    return r ? { at: r.at, ort: __MA.orte[i].name } : null;
  };
  /** Das Ziel der Probe halten: Das Spiel versteigert unterwegs selbst neue (wie tools/szenen-probe.mjs). */
  window.__ppHalteZiel = () => {
    const T = __MA.trip;
    const z = window.__PP_ZIEL;
    if (z >= 0 && T.target >= 0 && T.target !== z && !T.visited.includes(z)) T.setTarget(z);
  };
  /** Ein Fuß, der Strom gibt, bis der Tempomat auf kmh steht, und danach kein Pedal mehr anrührt. */
  window.__ppTempomat = (kmh) => {
    let los = false;
    return (q) => {
      if (!los && q.speed >= kmh / 3.6 && q.cruiseSet !== null) los = true;
      return { throttle: los ? 0 : 1, brake: 0 };
    };
  };
  /**
   * Ein Fuß, der wie ein Mensch an der Stelle ziel (Meter der Straße) hält: Strom, bis der Bremsweg mit 3 m/s² reicht,
   * dann mit der Bremse auf das Tempo, das dort zum Stand führt.
   */
  window.__ppHalteBei = (ziel) => (q) => {
    const d = ziel - q.s;
    const want = Math.sqrt(2 * 3 * Math.max(0, d - 0.3));
    if (d <= 0.3 || q.speed > want + 0.4) return { throttle: 0, brake: 1 };
    return { throttle: q.speed < want - 1 && q.speed < 50 / 3.6 ? 1 : 0, brake: 0 };
  };
  /**
   * Ein Gastipp: sek Sekunden voller Strom, dann kein Pedal; erreicht der Wagen die Stelle halt (Meter der Straße),
   * bremst der Fuß dort bis zum Stand (wie ein Mensch, der neben dem Brunnen stehen bleiben will; im Stand lässt er die
   * Bremse los, sonst legte er R ein). __PP_TIPP: Tempo beim Loslassen und höchstes danach (m/s).
   */
  window.__ppTipp = (sek, halt) => {
    const t0 = window.__PP.t;
    const T = (window.__PP_TIPP = { los: null, max: 0 });
    return (q) => {
      if (window.__PP.t - t0 < sek) return { throttle: 1, brake: 0 };
      if (T.los === null) T.los = q.speed;
      T.max = Math.max(T.max, q.speed);
      return { throttle: 0, brake: halt - q.s <= 0.3 && q.speed > 0.05 ? 1 : 0 };
    };
  };
}

/**
 * Die Welt sek Sekunden weiterlaufen lassen (Bilder zu je 1/30 s) wie s.schritt, aber ohne zu zeichnen: Die Probe
 * braucht keine Bilder, und in Chromium ohne Grafikkarte kostete das Zeichnen zwei Drittel ihrer Zeit (CI 15.12.2026:
 * 44 Minuten statt 12).
 */
function lauf(s, sek) {
  return s.ev((a) => {
    window.__UHR.vor(a * 1000);
    __MA.step(a, 1 / 30, false);
  }, sek);
}

async function fahre(s, sekunden, bis = null, dt = 0.5) {
  for (let t = 0; t < sekunden; t += dt) {
    if (bis && (await s.ev(bis))) return t;
    await s.ev(() => window.__ppHalteZiel());
    await lauf(s, dt);
  }
  return bis ? null : sekunden;
}

/** Was der Wächter seit dem letzten Aufruf fand (und leert die Liste). */
async function verstoesse(s) {
  return s.ev(() => window.__PP.verstoss.splice(0));
}
function wache(liste, wo) {
  const arten = [...new Set(liste.map((v) => v.art))];
  ok(!liste.length, `${wo}: ${liste.length} Bilder, in denen das Spiel selbst Pedal gibt – ${arten.join(', ')}; erstes: ${JSON.stringify(liste[0])}`);
}

// --- 1. Navi-Ziel unter vollem Strom --------------------------------------------------------------------------------
async function zielUnterStrom(s) {
  const t0 = Date.now();
  const z = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    const z = window.__ppZiel('Hanau', 260);
    window.__PP.fuss = () => ({ throttle: 1, brake: 0 });
    return z;
  });
  if (!ok(z !== null, 'ziel: Der Brunnenplatz von Hanau liegt nicht auf dem Weg')) return;
  const at = z.at;
  await lauf(s, 6 / 30);
  await verstoesse(s);
  let minKmh = Infinity;
  let spotKmh = null;
  let folge = false;
  for (let t = 0; t < 30; t += 0.5) {
    await s.ev(() => window.__ppHalteZiel());
    await lauf(s, 0.5);
    const q = await s.ev((at) => ({ s: __MA.game.player.s, kmh: __MA.game.player.speed * 3.6, tv: __MA.tv.on || !!__MA.game.tv }), at);
    if (q.s > at - 150) minKmh = Math.min(minKmh, q.kmh);
    if (spotKmh === null && q.s >= at) spotKmh = q.kmh;
    if (q.tv) folge = true;
    if (q.s > at + 120) break;
  }
  wache(await verstoesse(s), 'ziel');
  ok(spotKmh !== null && spotKmh > 40, `ziel: Am Brunnenplatz unter vollem Strom nur ${spotKmh && spotKmh.toFixed(1)} km/h (die Welt bremst)`);
  ok(minKmh > 40, `ziel: Auf den letzten 150 m vor dem Brunnen fiel das Tempo unter vollem Strom auf ${minKmh.toFixed(1)} km/h`);
  ok(!folge, 'ziel: Eine Folge begann, obwohl der Wagen nie anhielt');
  console.log(`  ziel: unter Strom durch Hanau, am Brunnenplatz ${spotKmh && spotKmh.toFixed(0)} km/h, keine Folge (${sek(t0)})`);
}

// --- 2. Selbst neben dem Brunnen anhalten, 3. zu weit gerollt und zurück ----------------------------------------------
async function selbstAnhalten(s, zuWeit) {
  const t0 = Date.now();
  const name = zuWeit ? 'zurueck' : 'halt';
  const z = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    return window.__ppZiel('Hanau', 300);
  });
  if (!ok(z !== null, `${name}: Der Brunnenplatz von Hanau liegt nicht auf dem Weg`)) return;
  await lauf(s, 6 / 30);
  // der Haltepunkt am Brunnen (plan.js STOP_AFTER_SPOT hinter dem Zielpunkt); zu weit: 9 m dahinter
  const halt = await s.ev((zuWeit) => {
    const T = __MA.trip;
    const o = __MA.welt.arrival.stop(T);
    if (!o) return null;
    window.__PP.fuss = window.__ppHalteBei(o.s + (zuWeit ? 9 : 0));
    return o.s;
  }, zuWeit);
  if (!ok(halt !== null, `${name}: Die Welt kennt keinen Halt am Brunnen von ${z.ort}`)) return;
  await verstoesse(s);
  const steht = await fahre(s, 60, () => __MA.game.player.speed < 0.05 || __MA.tv.on);
  ok(steht !== null, `${name}: Der Fahrer kommt nicht zum Stehen (60 s)`);
  if (!zuWeit) {
    await fahre(s, 2, () => __MA.tv.on);
    const q = await s.ev(() => ({ tv: __MA.tv.on, s: __MA.game.player.s }));
    wache(await verstoesse(s), 'halt');
    ok(q.tv, `halt: Der Wagen steht ${(q.s - halt).toFixed(1)} m vom Haltepunkt am Brunnen, aber keine Folge beginnt`);
    console.log(`  halt: in ${z.ort} selbst ${(q.s - halt).toFixed(1)} m vom Haltepunkt angehalten, die Folge beginnt (${sek(t0)})`);
  } else {
    await fahre(s, 3, () => __MA.tv.on);
    const q = await s.ev(() => ({ tv: __MA.tv.on, s: __MA.game.player.s, hinweis: !!__MA.game.zielHint }));
    ok(!q.tv, `zurueck: ${(q.s - halt).toFixed(1)} m hinter dem Haltepunkt beginnt schon eine Folge (der Brunnen liegt hinter dem Wagen)`);
    ok(q.hinweis, `zurueck: ${(q.s - halt).toFixed(1)} m zu weit, und der Rand sagt nichts`);
    // Bremse im Stand halten: R; die Bremse fährt rückwärts bis 1 m hinter den Haltepunkt, dann loslassen. (Der
    // Autopilot legt nie R ein – er gibt reverse: false –, also lenkt hier niemand: gerade zurück, wie ein Mensch.)
    await s.ev((halt) => {
      __MA.xxl.auto = false;
      // in R fährt die Bremse rückwärts (höchstens 1,5 m/s) und Strom bremst; im Stand neben dem Brunnen kein Pedal
      window.__PP.fuss = (q) => {
        if (q.gear === 'R') return q.s > halt + 1.5 ? { throttle: 0, brake: q.speed < 1.5 ? 1 : 0 } : { throttle: q.speed > 0.05 ? 1 : 0, brake: 0 };
        return { throttle: 0, brake: q.s > halt + 1.5 ? 1 : 0 };
      };
    }, halt);
    const da = await fahre(s, 30, () => __MA.tv.on, 0.25);
    const r = await s.ev(() => ({ s: __MA.game.player.s, gear: __MA.game.player.gear }));
    wache(await verstoesse(s), 'zurueck');
    ok(da !== null, `zurueck: Zurückgesetzt bis ${(r.s - halt).toFixed(1)} m (Gang ${r.gear}), aber keine Folge (30 s)`);
    console.log(`  zurueck: in ${z.ort} 9 m zu weit, Hinweis am Rand, zurückgesetzt, die Folge beginnt ${(r.s - halt).toFixed(1)} m vom Haltepunkt (${sek(t0)})`);
  }
  // die Folge zu Ende laufen lassen
  await s.ev(() => {
    window.__PP.fuss = () => ({ throttle: 0, brake: 0 });
  });
  const frei = await fahre(s, 60, () => !__MA.tv.on && __MA.tv.released, 1);
  ok(frei !== null, `${name}: Nach der Folge darf der Wagen nicht weiter (60 s)`);
  // nach der Folge: ohne Pedal steht er (kein Strom von selbst), auch mit Tempomat nicht
  await s.ev(() => {
    window.__PP_ZIEL = -1;
  });
  await fahre(s, 3);
  const v = await s.ev(() => __MA.game.player.speed);
  ok(v < 0.05, `${name}: Nach der Folge fährt der Wagen ohne Pedal los (${(v * 3.6).toFixed(1)} km/h)`);
  wache(await verstoesse(s), `${name} (nach der Folge)`);
}

// --- 4. Tempomat am Blitzer -----------------------------------------------------------------------------------------
async function blitzer(s) {
  const t0 = Date.now();
  const r = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    // ein fernes Ziel über die Autobahn (A3 nach Würzburg: lange Stücke ohne Ausfahrt, dort darf ein Blitzer stehen)
    __MA.xxl.target('Würzburg');
    window.__PP_ZIEL = __MA.trip.target;
    const p = __MA.game.player;
    p.configure({ cruise: false });
    p.configure({ cruise: true });
    __MA.game.up.radar = 0;
    window.__PP.lastV = null;
    window.__PP.leer = true;
    if (!__MA.xxl.warpTo('ab', 20, 60000)) return null;
    // ein Stück Autobahn, auf dem 3 km keine Ausfahrt kommt: Bis 160 km/h braucht der Wagen gut 600 m, und hinter dem
    // Blitzer muss noch 1,4 km Autobahn sein (ereignisse.js notBlocked), sonst stellt das Spiel ihn nicht auf
    let r = null;
    for (let k = 0; k < 60 && !r; k++) {
      const nx = __MA.trip.nextExit();
      if (__MA.trip.section.kind === 'ab' && (!nx || nx.dist > 3000)) r = { at: p.s };
      else __MA.xxl.warp(nx ? nx.dist + 200 : 500);
    }
    p.speed = 100 / 3.6;
    return r;
  });
  if (!ok(r !== null, 'blitzer: keine Autobahn ohne Ausfahrt auf 3 km auf dem Weg')) return;
  await lauf(s, 6 / 30);
  // Strom bis 160 km/h, dann nie wieder ein Pedal: Der Tempomat hält, was der Spieler erreicht hat
  await s.ev(() => {
    window.__PP.fuss = window.__ppTempomat(160);
  });
  const schnell = await fahre(s, 40, () => __MA.game.player.speed >= 159.5 / 3.6);
  if (!ok(schnell !== null, 'blitzer: Der Wagen erreicht 160 km/h nicht (40 s)')) return;
  await fahre(s, 2);
  // einen Blitzer bestellen (wie das Spiel ihn unterwegs stellt: game/parts/ereignisse.js), wo bis hinter ihn keine
  // Ausfahrt kommt
  let b = null;
  let warum = null;
  for (let i = 0; i < 120 && !b; i++) {
    b = await s.ev(() => {
      const g = __MA.game;
      if (!g.blitzer) g.S.blitzer = g.player.s;
      return g.blitzer && !g.offAutobahn ? { ...g.blitzer, ids: null } : null;
    });
    if (!b) {
      warum = await s.ev(() => {
        const nx = __MA.trip.nextExit();
        return { ab: !__MA.game.offAutobahn, sec: __MA.trip.section.kind, ausfahrt: nx ? Math.round(nx.dist) : null };
      });
      await fahre(s, 1);
    }
  }
  if (!ok(b !== null, `blitzer: Das Spiel stellt keinen Blitzer auf (zuletzt ${JSON.stringify(warum)})`)) return;
  await verstoesse(s);
  let atCam = null;
  let min = Infinity;
  let set = null;
  for (let t = 0; t < 60 && atCam === null; t += 0.25) {
    await lauf(s, 0.25);
    const q = await s.ev(() => {
      const g = __MA.game;
      return { s: g.player.s, kmh: g.player.speed * 3.6, set: g.player.cruiseSet, b: g.blitzer ? g.blitzer.camS : null };
    });
    if (q.set !== null) set = q.set * 3.6;
    if (q.s > b.limitS - 300) min = Math.min(min, q.kmh);
    if (q.s >= b.camS) atCam = q.kmh;
  }
  const radar = await s.ev(() => __MA.game.up.radar || 0);
  wache(await verstoesse(s), 'blitzer');
  ok(radar === 0, 'blitzer: Der Radarwarner ist gekauft (die Probe soll ohne ihn fahren)');
  ok(atCam !== null && atCam > 158, `blitzer: Tempomat auf ${set && set.toFixed(0)} km/h, an der Kamera ${atCam && atCam.toFixed(1)} km/h – er bremst für den Blitzer`);
  ok(min > 158, `blitzer: In der Zone fiel das Tempo des Tempomaten auf ${min.toFixed(1)} km/h`);
  console.log(`  blitzer: Tempomat auf ${set && set.toFixed(0)} km/h, an der Kamera ${atCam && atCam.toFixed(1)} km/h, ohne Radarwarner (${sek(t0)})`);
  await s.ev(() => {
    __MA.game.player.configure({ cruise: false });
    window.__PP.leer = false;
  });
}

// --- 5. Tempomat vor dem Ortsschild ---------------------------------------------------------------------------------
async function ort(s) {
  const t0 = Date.now();
  const r = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    // (Hanau als Ziel: Der Weg dorthin führt über die Landstraße in den Ort)
    __MA.xxl.target('Hanau');
    window.__PP_ZIEL = __MA.trip.target;
    const p = __MA.game.player;
    p.configure({ cruise: false });
    p.configure({ cruise: true });
    window.__PP.lastV = null;
    window.__PP.leer = true;
    const r = __MA.xxl.warpTo('stadt', 350, 60000);
    // (wie nach einem Halt: mit 60 km/h in die Landstraße, der Tempomat ist aus, bis Strom kommt)
    p.speed = 60 / 3.6;
    return r;
  });
  if (!ok(r !== null, 'ort: kein Ort auf dem Weg')) return;
  await lauf(s, 6 / 30);
  // Strom bis 90 km/h, dann nie wieder ein Pedal: Der Tempomat hält
  await s.ev(() => {
    window.__PP.fuss = window.__ppTempomat(90);
  });
  const da = await fahre(s, 30, () => __MA.game.player.speed >= 89.5 / 3.6);
  if (!ok(da !== null, 'ort: Der Wagen erreicht 90 km/h nicht (30 s)')) return;
  await verstoesse(s);
  await fahre(s, 2);
  let im = null;
  let min = Infinity;
  let posted = 0;
  let set = null;
  for (let t = 0; t < 40 && im === null; t += 0.25) {
    await lauf(s, 0.25);
    const q = await s.ev(() => {
      const p = __MA.game.player;
      const T = __MA.trip;
      return { kmh: p.speed * 3.6, set: p.cruiseSet === null ? null : p.cruiseSet * 3.6, stadt: T.section.kind === 'stadt', u: T.section.kind === 'stadt' ? T.s - T.section.s0 : -1, posted: p.limits.posted };
    });
    min = Math.min(min, q.kmh);
    set = q.set;
    if (q.stadt) posted = q.posted;
    if (q.stadt && q.u > 150) im = q.kmh;
  }
  wache(await verstoesse(s), 'ort');
  ok(im !== null, 'ort: Der Wagen kommt nicht 150 m in den Ort (40 s)');
  ok(set !== null && Math.abs(set - 90) < 2, `ort: Der Tempomat steht nicht auf 90 km/h (${set})`);
  ok(im !== null && im > 88 && min > 88, `ort: Tempomat auf 90 km/h, 150 m im Ort (Schild ${posted} km/h) ${im && im.toFixed(1)} km/h, am langsamsten ${min.toFixed(1)} km/h – er bremst für das Ortsschild`);
  console.log(`  ort: Tempomat auf ${set && set.toFixed(0)} km/h, im Ort (Schild ${posted} km/h) noch ${im && im.toFixed(1)} km/h (${sek(t0)})`);
  await s.ev(() => {
    __MA.game.player.configure({ cruise: false });
    window.__PP.leer = false;
  });
}

// --- 6. Ladestopp eingeplant, voller Strom --------------------------------------------------------------------------
async function laden(s) {
  const t0 = Date.now();
  const plan = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    window.__PP_ZIEL = -1;
    const g = __MA.game;
    g.player.battery = 40;
    g.akku.planStop();
    const T = __MA.trip;
    window.__PP.fuss = () => ({ throttle: 1, brake: 0 });
    return T.post >= 0 ? { post: T.post } : T.stop >= 0 ? { park: T.stop } : null;
  });
  if (!ok(plan !== null, 'laden: L plant keinen Ladestopp')) return;
  await verstoesse(s);
  // bis der Plan erledigt oder vorbei ist (Säule bzw. Park passiert); voller Strom, nie eine Ladeszene
  const vorbei = await fahre(s, 240, () => {
    const T = __MA.trip;
    if (__MA.stop.on || __MA.game.charging) return 'szene';
    return T.post < 0 && T.stop < 0 && !__MA.welt.arrival.pending ? 'vorbei' : false;
  }, 1);
  const q = await s.ev(() => ({ szene: __MA.stop.on || !!__MA.game.charging, kmh: __MA.game.player.speed * 3.6 }));
  wache(await verstoesse(s), 'laden');
  ok(vorbei !== null, 'laden: Säule bzw. Park kommt in 240 s nicht');
  ok(!q.szene, `laden: Der Ladestopp beginnt, obwohl der Fahrer nie anhielt (${JSON.stringify(plan)})`);
  console.log(`  laden: Ladestopp eingeplant (${plan.post !== undefined ? 'Säule' : 'Park'}), unter Strom vorbei, kein Ladestopp (${sek(t0)})`);
}

// --- 7. Freie Fahrt -------------------------------------------------------------------------------------------------
async function freieFahrt(s) {
  const t0 = Date.now();
  await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    window.__PP_ZIEL = -1;
    const g = __MA.game;
    g.player.battery = 100;
    g.player.configure({ cruise: false });
    // abwechselnd 40 s Strom und 20 s ohne Pedal
    const t0 = window.__PP.t;
    window.__PP.fuss = () => ({ throttle: (window.__PP.t - t0) % 60 < 40 ? 1 : 0, brake: 0 });
  });
  await verstoesse(s);
  await fahre(s, 120, null, 1);
  const n = await s.ev(() => ({ bilder: window.__PP.bilder, km: (__MA.game.odometer / 1000).toFixed(1) }));
  wache(await verstoesse(s), 'fahrt');
  console.log(`  fahrt: zwei Minuten Strom und Ausrollen, ${n.bilder} Bilder bewacht (${sek(t0)})`);
}

// --- 8. Gastipps am Brunnen mit Tempomat -----------------------------------------------------------------------------
async function gastipp(s) {
  const t0 = Date.now();
  const z = await s.ev(() => {
    __MA.xxl.auto = 'lenken';
    return window.__ppZiel('Hanau', 300);
  });
  if (!ok(z !== null, 'tipp: Der Brunnenplatz von Hanau liegt nicht auf dem Weg')) return;
  await lauf(s, 6 / 30);
  // Tempomat an (wie auf Handy und Tablet voreingestellt); 14 m vor dem Haltepunkt am Brunnen anhalten
  const halt = await s.ev(() => {
    const o = __MA.welt.arrival.stop(__MA.trip);
    if (!o) return null;
    const p = __MA.game.player;
    p.configure({ cruise: false });
    p.configure({ cruise: true });
    window.__PP.fuss = window.__ppHalteBei(o.s - 14);
    return o.s;
  });
  if (!ok(halt !== null, `tipp: Die Welt kennt keinen Halt am Brunnen von ${z.ort}`)) return;
  await verstoesse(s);
  const steht = await fahre(s, 60, () => __MA.game.player.speed < 0.05);
  if (!ok(steht !== null, 'tipp: Der Fahrer kommt vor dem Brunnen nicht zum Stehen (60 s)')) return;
  // herantasten: Gastipp, rollen lassen (am Haltepunkt bremsen), bis die Folge beginnt
  const tipps = [];
  let folge = false;
  for (let n = 0; n < 12 && !folge; n++) {
    await s.ev((halt) => {
      window.__PP.fuss = window.__ppTipp(0.3, halt);
    }, halt);
    await fahre(s, 10, () => (window.__PP_TIPP.los !== null && __MA.game.player.speed < 0.05) || __MA.tv.on, 0.25);
    const q = await s.ev((halt) => ({ ...window.__PP_TIPP, s: __MA.game.player.s - halt, kmh: __MA.game.player.speed * 3.6, set: __MA.game.player.cruiseSet }), halt);
    tipps.push(q);
    if (await fahre(s, 2, () => __MA.tv.on, 0.25)) folge = true;
    folge = folge || (await s.ev(() => __MA.tv.on));
    if (q.s > 30) break;
  }
  wache(await verstoesse(s), 'tipp');
  const zuSchnell = tipps.filter((q) => q.los === null || q.max > q.los + 0.03);
  const kmh = (v) => (v === null ? '–' : (v * 3.6).toFixed(1));
  ok(!zuSchnell.length, `tipp: Nach dem Gastipp wird der Wagen schneller als beim Loslassen: ${zuSchnell.map((q) => `${kmh(q.los)} → ${kmh(q.max)} km/h`).join(', ')}`);
  ok(tipps.every((q) => q.set === null), `tipp: Unter 30 km/h hält der Tempomat ein Tempo (${tipps.map((q) => kmh(q.set)).join(', ')} km/h)`);
  const letzter = tipps[tipps.length - 1];
  ok(folge, `tipp: Nach ${tipps.length} Gastipps steht der Wagen ${letzter ? letzter.s.toFixed(1) : '?'} m vom Haltepunkt, keine Folge`);
  console.log(`  tipp: in ${z.ort} mit Tempomat ${tipps.length} Gastipps zu je 0,3 s (losgelassen bei ${tipps.map((q) => kmh(q.los)).join(', ')} km/h, ${zuSchnell.length ? 'danach schneller' : 'nie schneller'}), ${folge ? 'die Folge beginnt' : 'keine Folge'} ${letzter ? letzter.s.toFixed(1) : '?'} m vom Haltepunkt (${sek(t0)})`);
}

// --- Lauf -----------------------------------------------------------------------------------------------------------
/** Eine frische Seite (Start in Erlensee), darin die Teile der Reihe nach. */
async function seite(teile) {
  if (!teile.some(([n]) => teil(n))) return;
  // (klein: Gezeichnet wird nur beim Laden und bis zur Fahrt)
  const s = await oeffne({ keim: 3, breite: 320, hoehe: 180 });
  try {
    await s.ev(einrichten);
    for (const [n, fn] of teile) {
      if (!teil(n)) continue;
      const vorher = fails;
      await fn(s);
      console.log(fails > vorher ? `✗ ${n}: ${fails - vorher} Fehler` : `✓ ${n}`);
    }
    const n = await s.ev(() => window.__PP.bilder);
    ok(n > 0, 'Die Probe hat kein einziges Bild der Fahrersteuerung gesehen');
    ok(!s.fehler.length, `Die Seite wirft Fehler:\n  ${s.fehler.slice(0, 5).join('\n  ')}`);
  } catch (e) {
    ok(false, `Die Probe bricht ab: ${e && e.stack ? e.stack : e}`);
  } finally {
    await s.zu();
  }
}
/**
 * Ohne --nur: jeder Teil in einem eigenen Prozess mit eigener Seite, bis zu --parallel (sonst so viele, wie der
 * Rechner Kerne hat, höchstens 4) gleichzeitig. Hintereinander in einer Seite dauerte die Probe auf CI 44 Minuten.
 * Was ein Teil schreibt, steht zusammen, sobald er fertig ist.
 */
async function alleTeile() {
  const neben = Math.max(1, Number(arg('parallel')) || Math.min(4, availableParallelism()));
  const datei = fileURLToPath(import.meta.url);
  const offen = [...TEILE];
  let summe = 0;
  let gut = 0;
  let rot = 0;
  const einer = async () => {
    while (offen.length) {
      const n = offen.shift();
      const r = await new Promise((fertig) => {
        const k = spawn(process.execPath, [datei, '--nur', n], { stdio: ['ignore', 'pipe', 'pipe'] });
        let text = '';
        k.stdout.on('data', (d) => (text += d));
        k.stderr.on('data', (d) => (text += d));
        k.on('close', (code) => fertig({ code, text }));
      });
      const m = /(\d+)\/(\d+) Prüfungen bestanden/.exec(r.text);
      if (m) {
        gut += Number(m[1]);
        summe += Number(m[2]);
      }
      if (r.code !== 0 || !m) rot++;
      const zeilen = r.text.split('\n').filter((z) => z && !/Prüfungen bestanden/.test(z));
      console.log(zeilen.join('\n') + (r.code !== 0 && !zeilen.some((z) => z.startsWith('✗')) ? `\n✗ ${n}: Prozess endet mit ${r.code}` : ''));
    }
  };
  await Promise.all(Array.from({ length: Math.min(neben, offen.length) }, einer));
  console.log(`${gut}/${summe} Prüfungen bestanden (${sek(t00)}, ${neben} Teile gleichzeitig)`);
  if (rot || gut < summe) process.exit(1);
}

// die längsten zuerst, damit die Probe mit ihrem längsten Teil endet statt danach. Auf CI am 16.12.2026 gemessen: laden
// 403 s, fahrt 274, tipp 194, zurueck 182, ziel 138, blitzer 138, halt 107, ort 104. In der alten Reihenfolge (ziel,
// halt, zurueck, tipp, ort, blitzer, laden, fahrt) begannen laden und fahrt erst in der zweiten Runde, und der Schritt
// brauchte auf CI 819 s, auf einem langsamen Läufer 17,3 Minuten von 20.
const TEILE = ['laden', 'fahrt', 'tipp', 'zurueck', 'ziel', 'blitzer', 'halt', 'ort'];
if (!NUR) {
  await alleTeile();
} else {
  await seite([['ziel', zielUnterStrom]]);
  await seite([['halt', (s) => selbstAnhalten(s, false)]]);
  await seite([['zurueck', (s) => selbstAnhalten(s, true)]]);
  await seite([['tipp', gastipp]]);
  await seite([['ort', ort], ['blitzer', blitzer], ['laden', laden], ['fahrt', freieFahrt]]);
  console.log(`${checks - fails}/${checks} Prüfungen bestanden (${sek(t00)})`);
  if (fails) process.exit(1);
}
