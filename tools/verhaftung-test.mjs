// Verhaftet (der Eigentümer, 17.12.2026: „Wenn man ein Polizeiauto rammt, sollte man von der Polizei Gifhorn verhaftet
// werden. Der Stream endet dann sofort. Man darf sich dann mit der Stadtpolizei unterhalten (bezieht sich auf das
// Wissensarchiv)“). Geprüft: Ein Rempler mit dem Streifenwagen (behavior 'polizei') beendet den Stream sofort mit dem
// Grund 'verhaftet', auch mit Karosserie-Punkten übrig; der Streifenwagen hält an (halt), der Rempler steht in der
// Abrechnung, OMI sagt es, und die echte Sprachdurchsage „Sie können sich gerne mit der Stadtpolizei unterhalten.“
// kommt mit Fräulein Kassandras Stimme. Ein Rempler mit einem anderen Auto beendet nichts. Die Texte: Abspann-Grund,
// Gespräch (jede Antwort mit Quelle, nichts doppelt), Mini Adam schreibt nicht in den Chat.
//   node tools/verhaftung-test.mjs
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Group, PerspectiveCamera } from 'three';
import { abspannFahrt, ABSPANN_STOP, gegenRempler } from '../src/game/game.js';
import { Player } from '../src/game/player.js';
import { Gegenverkehr, twoWay, oncomingX } from '../src/world/xxl/gegenverkehr.js';
import { curveTable } from '../src/curve.js';
import { Trip, PROFILES } from '../src/game/trip.js';
import { findPlace } from '../src/map/graph.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { CAR_TYPES } from '../src/models/vehicles.js';
import { mulberry32 } from '../src/util.js';
import { CHAT, VERHAFTET, STADTPOLIZEI, VOICES, DURCHSAGEN, BUSSGELD, REPARATUR } from '../src/data.js';
import { buehne, LANE, KMH } from './lib/verkehrslabor.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const crash = (g, behavior) => {
  g.player.cooldown = 0;
  const car = { s: g.player.s + 4.6, len: 4.6, speed: g.player.speed - 4, behavior };
  g.onCrash({ type: 'crash', car, ds: 4.6, dx: 1, lonOverlap: 0.4, latOverlap: 1.2 });
  return car;
};

// --- ein normaler Rempler beendet nichts, der mit der Polizei Gifhorn sofort -------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  const g = sim.game;
  sim.step(60);
  crash(g, 'normal');
  ok(!g.over && g.running, 'ein Rempler mit einem normalen Auto beendet den Stream');
  const hits = g.player.hits;
  ok(g.player.maxHits - hits >= 1, 'Prüfstand: noch Karosserie-Punkte übrig');
  sim.step(5);
  const chat0 = sim.log.chat.length;
  const say0 = sim.log.say.length;
  const t0 = g.t;
  const car = crash(g, 'polizei');
  ok(g.over && g.over.reason === 'verhaftet', `Polizei gerammt: Ende ${g.over && g.over.reason} statt „verhaftet“`);
  ok(!g.running && g.t === t0, 'der Stream endet nicht sofort');
  ok(car.halt === true, 'der Streifenwagen hält nicht an');
  ok(g.over && g.over.stats.crashes === 2, 'der Rempler mit der Polizei zählt nicht als Rempler');
  ok(g.over && g.over.damage && g.over.damage.hits === 2, `Abrechnung: ${g.over && g.over.damage && g.over.damage.hits} Rempler statt 2`);
  // Schaden und Strafe (der Eigentümer, 17.12.2026): der Rempler unter „Schäden“, die Strafe als eigene Zeile
  ok(BUSSGELD.polizei >= 5 * BUSSGELD.blitzer, 'die Strafe ist nicht saftig');
  ok(g.over && g.over.breakdown['Strafe Polizei Gifhorn'] === -BUSSGELD.polizei, `Strafe in der Abrechnung: ${g.over && g.over.breakdown['Strafe Polizei Gifhorn']}`);
  ok(g.over && g.over.breakdown['Schäden'] <= -2 * REPARATUR.bump, `Schäden in der Abrechnung: ${g.over && g.over.breakdown['Schäden']}`);
  const said = sim.log.say.slice(say0);
  ok(said.some((s) => s.text === VERHAFTET.durchsage && s.voice === 'kassandra'), 'die Sprachdurchsage zur Stadtpolizei fehlt');
  ok(said.some((s) => s.text === VERHAFTET.omi), 'OMI sagt nicht, dass die Polizei angehalten hat');
  const chat = sim.log.chat.slice(chat0);
  ok(chat.length >= 2 && chat.every((m) => CHAT.verhaftet.includes(m.text)), `Chat zur Festnahme: ${chat.map((m) => m.text).join(' | ')}`);
  ok(new Set(chat.map((m) => m.text.replace(/ 🚓$/, ''))).size === chat.length, 'der Chat schreibt dieselbe Zeile zweimal');
  ok(!chat.some((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER'), 'Mini Adam schreibt in den Chat');
  console.log(`  Polizei gerammt nach ${Math.round(t0)} s: Ende „${g.over.reason}“, Chat ${chat.map((m) => '„' + m.text + '“').join(', ')}`);
}

// --- auch der letzte Karosserie-Punkt mit der Polizei heißt Verhaftung, nicht Werkstatt ------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 4, endless: true });
  const g = sim.game;
  sim.step(60);
  while (g.player.maxHits - g.player.hits > 1) (crash(g, 'normal'), sim.step(3));
  ok(!g.over, 'Prüfstand: Stream schon vorbei');
  crash(g, 'polizei');
  ok(g.over && g.over.reason === 'verhaftet', `letzter Punkt mit der Polizei: ${g.over && g.over.reason}`);
}

// --- wer wen gerammt hat (Audit 10, V1): Fährt die Polizei Mini Adam ins Heck, ist es ein Rempler, keine Verhaftung --
// Gebaut: Sie steckt von hinten in ihm (ds < 0), seitlich nur 0,5 m überdeckt (darunter greift der Auffahrschutz
// Traffic.schont nicht), und ist die Schnellere. Gegenprobe: dieselbe Lage von vorn (er fährt ihr hinten drauf) verhaftet.
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const g = sim.game;
  sim.step(30);
  g.player.cooldown = 0;
  const car = { s: g.player.s - 4.6, len: 4.6, w: 2, speed: g.player.speed + 15, behavior: 'polizei' };
  g.onCrash({ type: 'crash', car, ds: -4.6, dx: 1.5, lonOverlap: 0.15, latOverlap: 0.5 });
  ok(!g.over && g.running, `Polizei fährt Mini Adam hinten drauf: Ende ${g.over && g.over.reason} – verhaftet, obwohl sie ihn gerammt hat`);
  ok(g.stats.crashes === 1 && !car.halt, 'Polizei von hinten: zählt nicht als Rempler oder hält trotzdem an');
}

// Klassenprüfung mit dem echten Verkehr (wie die Probe des Prüfers, polrg.mjs): Rechtsfahrgebot, Mini Adam auf der
// gesperrten linken Spur, die Polizei kommt von hinten und überholt ihn rechts; er folgt der Aufforderung und zieht nach
// rechts. Jeden Rempler mit ihr bekommt das echte Spiel (Player.collide, Game.onCrash): Steckt sie dabei von hinten in
// ihm und war sie die Schnellere, darf das nicht verhaften; jeder andere Rempler mit ihr (er zieht ihr in die Seite, er
// fährt ihr hinten drauf) verhaftet weiter.
{
  let hinten = 0;
  let sonst = 0;
  const falsch = [];
  // (Wie oft sie ihn rammt, hängt am Zufall des Verkehrs: In zehn Verschiebungen waren es je Runde drei bis sechs Rempler
  // von hinten. Fehlen welche, fährt eine weitere Runde zu etwas anderen Zeitpunkten, 22.12.2026)
  for (let runde = 0; runde < 5 && (hinten < 3 || sonst < 1); runde++) {
    for (const kmh of [80, 100, 120]) {
      for (let T0 = 0.5 + 0.05 * runde; T0 <= 9; T0 += 0.25) {
        for (const dur of [2, 3.5]) {
          const P = { s: 5000, x: LANE(0), speed: kmh * KMH, v: kmh * KMH, len: 4.69, w: 2.09 };
          const st = buehne({ spieler: P, env: { difficulty: 0, leftOpen: false, rain: 0 } });
          st.spiele(0.05);
          const pol = st.tr.police(P.s, 'BITTE RECHTS FAHREN', P.speed);
          let hit = null;
          st.spiele(14, (t, ev) => {
            if (t > T0 && P.x < LANE(1)) P.x = Math.min(LANE(1), P.x + (LANE(1) - LANE(0)) / dur / 60);
            for (const e of ev) if (e.type === 'crash' && e.car === pol && !hit) hit = { ...e, car: { s: pol.s, len: pol.len, w: pol.w, speed: pol.speed, behavior: 'polizei' } };
          });
          if (!hit) continue;
          const sim = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true });
          const g = sim.game;
          sim.step(1);
          g.player.cooldown = 0;
          g.player.speed = P.speed;
          hit.car.s = g.player.s + hit.ds;
          // Traf er in diesem Bild zuerst das Heck, zählt das, auch wenn der Zeitschritt ihn schon tiefer hineinträgt als
          // die Grenze zum Streifer (sideHit, xxl/gegenbogen.js, #541). Mehr als ein Bild Vorsprung erklärt das nicht.
          const tief = hit.lonOverlap - hit.latOverlap * 1.6;
          const streift = hit.sideHit ?? tief > 0;
          if (streift !== tief > 0 && tief > (hit.car.speed - P.speed) / 60 + 0.02) falsch.push(`${kmh} km/h, ab ${T0} s in ${dur} s: ${tief.toFixed(2)} m über der Grenze zum Streifer, trotzdem als Auffahren gezählt`);
          const vorn = hit.car.speed > P.speed && hit.ds < 0 && !streift;
          g.onCrash(hit);
          const verhaftet = !!(g.over && g.over.reason === 'verhaftet');
          if (vorn) hinten++;
          else sonst++;
          if (vorn === verhaftet) falsch.push(`${kmh} km/h, ab ${T0} s in ${dur} s: ds ${hit.ds.toFixed(2)}, ${verhaftet ? 'verhaftet' : 'nicht verhaftet'}`);
        }
      }
    }
  }
  console.log(`  Rechtsfahrgebot mit echtem Verkehr: ${hinten} Rempler, bei denen die Polizei hinten auffuhr, ${sonst} andere`);
  ok(hinten >= 3, `Rechtsfahrgebot: nur ${hinten} Lagen, in denen die Polizei von hinten auffährt – die Prüfung prüft nichts`);
  ok(sonst >= 1, 'Rechtsfahrgebot: keine Lage, in der Mini Adam die Polizei rammt – die Gegenprobe fehlt');
  ok(falsch.length === 0, `Rechtsfahrgebot, wer wen gerammt hat, falsch entschieden: ${falsch.join(' | ')}`);
}

// Nach einer Vollbremsung auf der eigenen Spur streifte der ausweichende
// Streifenwagen Mini Adam von hinten. Das kostete 1.000 € und den Stream.
{
  const cam = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  for (const [keim, anlauf] of [[335, 89], [61, 79], [267, 80]]) {
    const S = makeStream({ seed: 4, upgrades: { vmax: 3, bremse: 2 } });
    const { game: g, p, trip } = S;
    const dt = 1 / 60;
    S.step(85);
    // Auf einer anderen Route kann er nach 85 s noch auf der Auffahrt sein.
    const frei = () => !g.offAutobahn && !g.bau.active && !g.sammelWartet() && !g.policeCar && p.kmh >= 140;
    for (let i = 0; i < 600 && !frei() && !g.over; i++) S.step(0.5);
    ok(frei(), 'Keine freie Fahrt für die Vollbremsung');
    Object.assign(p, { x: LANE(1), vx: 0, vs: 0, vi: 0, vc: 0, steer: 0, lawful: false, cruiseSet: null });
    Object.assign(g.left, { open: true, timer: 25, next: 200 });
    Object.assign(g.weather, { level: 0, target: 0, active: false, dur: 360 });
    const B = buehne({ keim, spieler: p });
    g.traffic = B.tr;
    B.tr.update(dt, g.t, p, { difficulty: p.s / 16000, leftOpen: true, rain: 0 });
    B.auto(p.s - anlauf - 40 - CAR_TYPES.kombi.L, 1, p.kmh - 15, { kind: 'kombi' });
    g.finishSammel({ id: 'polizei', name: 'Ehrenrunde der Polizei Gifhorn' }, 33.5);
    const pol = B.tr.cars.find((c) => c.behavior === 'polizei');
    ok(pol && Math.abs(p.s - pol.s - anlauf) < 0.01, 'Ehrenrunde fehlt bei ' + anlauf + ' m Anlauf');
    for (let i = 0; i < 360 && !g.over; i++) {
      g.update(dt, { steer: 0, throttle: 0, brake: p.speed > 0.1 ? 1 : 0, kappa: 0, grade: 0 }, cam);
      if (!g.over) for (const e of trip.update(p.s, p.x, p.speed)) g.onTrip(e);
    }
    ok(!g.over && !g.stats.crashes && p.speed < 0.1, 'Ehrenrunde nach Vollbremsung, Keim ' + keim + ': ' + (g.over?.reason || g.stats.crashes + ' Rempler'));
  }
}

// --- Abspann nach der Verhaftung (Audit 10, V3): Der Tesla rollt nicht in den angehaltenen Streifenwagen ------------
// Echter Verkehr (buehne) und echter Wagen: Mini Adam fährt der Polizei hinten drauf, sie hält an (halt, wie arrest),
// dann 20 s Abspann mit abspannFahrt (main.js 'ending'/'over'). Bis dahin fuhr der Tesla mit halber Bremse (bei Nässe
// 3,9 m/s²) ab rund 140 km/h im Regen in den Streifenwagen, der mit 6 m/s² hält. Gegenprobe: der Abspann wie bisher
// (Bremse und Verkehr ohne Trennen) – dort muss er drinstecken.
{
  const ohneTrennen = (dt, t, p, tr, wet) => {
    p.update(dt, ABSPANN_STOP, { wet });
    tr.update(dt, t, p, { difficulty: 0.2, leftOpen: false, rain: wet });
  };
  const abspann = (schritt, vPol, wet) => {
    const p = new Player();
    p.configure({ cruise: false, laneAssist: 'aus', curveAssist: 'aus' });
    p.reset({});
    p.setLimits({ left: -20, right: 20, shoulder: Infinity });
    p.s = 5000;
    p.x = LANE(1);
    p.speed = (vPol + 25) * KMH;
    const st = buehne({ spieler: p, env: { difficulty: 0, leftOpen: true, rain: wet } });
    const pol = st.tr.spawn(p.s + 30, 1, { kind: 'polizei', speed: vPol * KMH, behavior: 'polizei' });
    pol.decideIn = 1e9;
    const dt = 1 / 60;
    let hit = null;
    let t = 0;
    for (let i = 0; i < 600 && !hit; i++) {
      t += dt;
      p.update(dt, { steer: 0, throttle: 1, brake: 0 }, { wet });
      for (const e of st.tr.update(dt, t, p, st.env)) if (e.type === 'crash' && e.car === pol && p.collide(e)) hit = e;
    }
    if (!hit) return null;
    pol.halt = true;
    let drin = 0;
    // (Audit 11, Befund F2: Im Abspann zählt keine Berührung als Rempler – p.collide(e, false). Zählte sie, bekäme der
    // Tesla nach dem Stream Dellen; die Lage maß nur, wie tief er steckt. Gezählt: Berührungen und Karosserie-Punkte)
    const punkte = p.damage.hits;
    let beruehrt = 0;
    const collide = p.collide.bind(p);
    p.collide = (e, zaehlt) => (beruehrt++, collide(e, zaehlt));
    for (let i = 0; i < 60 * 20; i++) {
      t += dt;
      schritt(dt, t, p, st.tr, wet);
      const lon = (pol.len + p.len) / 2 - Math.abs(pol.s - p.s);
      const lat = (pol.w + p.w) / 2 - Math.abs(pol.x - p.x);
      if (lat > 0.08) drin = Math.max(drin, lon);
    }
    return { drin, vorn: pol.s > p.s, beruehrt, delle: p.damage.hits - punkte };
  };
  const lagen = [[100, 0], [140, 0], [180, 0], [100, 0.5], [140, 0.5], [180, 0.5], [100, 1], [140, 1], [160, 1], [180, 1]];
  const mit = lagen.map(([v, w]) => abspann(abspannFahrt, v, w));
  const ohne = lagen.map(([v, w]) => abspann(ohneTrennen, v, w));
  const schlimmst = (L) => Math.max(...L.filter(Boolean).map((r) => r.drin));
  console.log(`  Abspann nach der Verhaftung: der Tesla steckt höchstens ${schlimmst(mit).toFixed(2)} m im Streifenwagen (Abspann wie bisher: ${schlimmst(ohne).toFixed(2)} m), ${mit.reduce((a, r) => a + (r ? r.beruehrt : 0), 0)} Berührungen ohne Karosserie-Punkt`);
  ok(mit.every(Boolean), 'Abspann: In einer Lage kam der Rempler mit der Polizei gar nicht zustande');
  ok(mit.every((r) => r && r.drin <= 0.05 && r.vorn), `Abspann nach der Verhaftung: Der Tesla rollt bis zu ${schlimmst(mit).toFixed(2)} m in den Streifenwagen (${mit.map((r, i) => r && r.drin > 0.05 ? lagen[i].join(' km/h, Nässe ') : '').filter(Boolean).join('; ')})`);
  ok(mit.every((r) => !r || r.delle === 0), `Abspann nach der Verhaftung: Berührungen kosten Karosserie-Punkte (${mit.map((r, i) => r && r.delle ? `${lagen[i].join(' km/h, Nässe ')}: ${r.delle}` : '').filter(Boolean).join('; ')})`);
  const beruehrt = mit.reduce((a, r) => a + (r ? r.beruehrt : 0), 0);
  ok(beruehrt >= 3, `Abspann nach der Verhaftung: nur ${beruehrt} Berührungen in allen Lagen – ob sie zählen, prüft die Lage dann nicht`);
  ok(schlimmst(ohne) > 1, `Gegenprobe Abspann: Ohne das Trennen rollt der Tesla nicht in den Streifenwagen (${schlimmst(ohne).toFixed(2)} m) – die Lage prüft nichts`);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const ende = main.slice(main.indexOf("case 'ending':"), main.indexOf('default:', main.indexOf("case 'ending':")));
  ok(/abspannFahrt\(dt, simT, p, traffic, /.test(ende) && !/traffic\.update\(/.test(ende) && !/p\.update\(/.test(ende), 'main.js: Der Abspann fährt nicht mit abspannFahrt (sonst prüft die Lage oben nicht das Spiel)');
}

// --- Abspann auf der Landstraße (Audit 11, R9-V1): Der Tesla rollt nicht durch den Gegenverkehr -------------------
// Die Rempler des Gegenverkehrs abseits der Autobahn verwarf main/fahrt.js außerhalb der Fahrt. Endete der Stream,
// während der Tesla in der Gegenspur rollte (Streamabbruch beim Überholen, der letzte Rempler seitlich an einem
// Entgegenkommenden), fuhr er mit der halben Bremse des Abspanns in den nächsten hinein und blieb darin stecken. Echter
// Gegenverkehr auf einer echten Landstraße, echter Wagen mit ABSPANN_STOP, die Rempler wie im Spiel über gegenRempler
// (zaehlt false); Gegenprobe: die Rempler verworfen wie bis dahin – dort muss er drinstecken.
{
  const make = (kind) => ({ group: new Group(), length: CAR_TYPES[kind].L, width: CAR_TYPES[kind].half * 2 + 0.12 });
  const alt = Math.random;
  Math.random = mulberry32(21);
  const trip = new Trip({ rng: Math.random });
  trip.setTarget(findPlace('Fulda'));
  const G0 = new Gegenverkehr(null, { rnd: mulberry32(5), make });
  const P = { s: trip.s, x: trip.x, speed: 0 };
  let da = false;
  for (let i = 0; i < 30 * 60 * 30 && !da; i++) {
    const prof = trip.profile();
    P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
    P.s += P.speed / 30;
    P.x = autoTarget(trip);
    trip.update(P.s, P.x);
    da = twoWay(trip.section) === 'land' && G0.clearPath(trip.cur, P.s, P.s + 420);
  }
  Math.random = alt;
  ok(da, 'Abspann auf der Landstraße: keine Landstraße mit 420 m Gegenspur gefunden');
  if (da) {
    curveTable.flat();
    const sec = trip.section;
    const Q = PROFILES[sec.profile];
    const dt = 1 / 60;
    const verworfen = () => {};
    // eine Lage: Tesla mit vP km/h in der Gegenspur (Abspann), ein Entgegenkommender mit vO km/h weit voraus
    const lage = (vP, vO, rempler) => {
      const D = new Gegenverkehr(null, { rnd: mulberry32(9), make });
      const p = new Player();
      p.reset({});
      p.configure({ cruise: false, laneAssist: 'aus', curveAssist: 'aus' });
      p.lawful = false;
      p.setLimits({ left: Q.xmin, right: Q.xmax, shoulder: 99, lanes: Q.lanes.map((q) => q.x), vmax: Infinity, back: -1e9 });
      p.s = p.sFar = P.s + 20;
      p.x = oncomingX(sec);
      p.speed = vP * KMH;
      const c = D.spawn(trip.cur, p.s + 120, sec);
      c.speed = vO * KMH;
      c.sPrev = c.s;
      const punkte = p.damage.hits;
      let drin = 0;
      let beruehrt = 0;
      let t = 0;
      for (let i = 0; i < 10 / dt; i++) {
        t += dt;
        p.update(dt, ABSPANN_STOP, { wet: 0 });
        const ev = D.update(dt, trip, p, trip.shears(), t);
        beruehrt += ev.filter((e) => e.type === 'crash').length;
        // (verworfen: wie main/fahrt.js bis R9-V1 außerhalb der Fahrt)
        if (rempler !== verworfen) gegenRempler({ onCrash: () => ok(false, 'Abspann auf der Landstraße: ein Rempler zählt (Game.onCrash)') }, p, ev, false);
        const lat = (c.w + p.w) / 2 - Math.abs(c.x - p.x);
        if (D.cars.includes(c) && lat > 0.08) drin = Math.max(drin, (c.len + p.len) / 2 - Math.abs(c.s - p.s));
      }
      return { drin, beruehrt, delle: p.damage.hits - punkte };
    };
    const lagen = [[80, 80], [100, 90], [70, 95], [120, 70]];
    const mit = lagen.map(([a, b]) => lage(a, b, gegenRempler));
    const ohne = lagen.map(([a, b]) => lage(a, b, verworfen));
    const schlimmst = (L) => Math.max(...L.map((r) => r.drin));
    console.log(`  Abspann auf der Landstraße: der Tesla steckt höchstens ${schlimmst(mit).toFixed(2)} m im Entgegenkommenden (Rempler verworfen wie bis R9-V1: ${schlimmst(ohne).toFixed(2)} m)`);
    ok(mit.every((r) => r.drin <= 0.05), `Abspann auf der Landstraße: Der Tesla rollt bis zu ${schlimmst(mit).toFixed(2)} m in den Gegenverkehr (${mit.map((r, i) => (r.drin > 0.05 ? lagen[i].join('/') + ' km/h' : '')).filter(Boolean).join('; ')})`);
    ok(mit.every((r) => r.delle === 0), 'Abspann auf der Landstraße: Berührungen kosten Karosserie-Punkte');
    ok(mit.filter((r) => r.beruehrt > 0).length >= 2, 'Abspann auf der Landstraße: in weniger als zwei Lagen eine Berührung – die Lage prüft nichts');
    ok(schlimmst(ohne) > 1, `Gegenprobe Abspann auf der Landstraße: Mit verworfenen Remplern steckt der Tesla nur ${schlimmst(ohne).toFixed(2)} m im Entgegenkommenden – die Lage prüft nichts`);
    // im Spiel: xxlStep gibt jeden Rempler des Gegenverkehrs an gegenRempler, gezählt nur in der Fahrt
    const fahrt = readFileSync(new URL('../src/main/fahrt.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    ok(/const gev = m\.gegen\.update\([^;]*\);\s*gegenRempler\(game, p, gev, m\.state === 'drive' && game\.running\);/.test(fahrt) && (fahrt.match(/m\.gegen\.update\(/g) || []).length === 1 && (fahrt.match(/\bgev\b/g) || []).length === 2, 'main/fahrt.js: Die Rempler des Gegenverkehrs gehen nicht in jedem Zustand über gegenRempler (sonst fährt der Tesla im Abspann durch ihn hindurch)');
  }
}

// --- die Texte ------------------------------------------------------------------------------------------------------
{
  // die Durchsage ist die echte aus dem Live-Bereich (Wiki „Sprachdurchsagen“), auch im Stapel der Durchsagen
  ok(DURCHSAGEN.some((d) => d.text === VERHAFTET.durchsage && d.voice === 'kassandra'), 'die Durchsage steht nicht (mehr) in DURCHSAGEN');
  ok(VOICES.stadtpolizei && VOICES.stadtpolizei.label === 'Stadtpolizei', 'Stimme der Stadtpolizei fehlt');
  ok(STADTPOLIZEI.length >= 4, 'zu wenig Fragen an die Stadtpolizei');
  const all = STADTPOLIZEI.flatMap((q) => [q.frage, q.antwort, q.quelle]);
  ok(new Set(all).size === all.length, 'Gespräch: doppelte Zeilen');
  ok(STADTPOLIZEI.every((q) => q.frage.endsWith("?") && q.antwort.length > 20 && /\d{4}/.test(q.quelle)), 'jede Frage mit „?“, jede Antwort mit einer Quelle samt Jahr');
  // keine Gags über Verletzungen, Tod, Krankheit; keine Gewalt; keine echten Namen aus dem Gifhorn-Supermarkt
  const BANNED = /Zukunftsadam|tot\b|Tod|gestorben|krank|Krankenhaus|verletz|Unfall|Winkler|Drachenlord|Handschell|gefesselt|Schlag|Waffe/i;
  for (const t of [...all, VERHAFTET.omi, VERHAFTET.sub, ...CHAT.verhaftet]) ok(!BANNED.test(t), `verbotenes Wort: ${t}`);
  // Abspann: Grund und Block im Menü, die Antwort spricht main.js mit der Stimme der Stadtpolizei
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  ok(/verhaftet: \{ title: VERHAFTET\.titel, sub: VERHAFTET\.sub \}/.test(menus), 'Abspann kennt den Grund „verhaftet“ nicht');
  ok(/if \(o\.reason === 'verhaftet'\) this\.stadtpolizeiBlock\(card, o\);/.test(menus), 'Abspann ohne Gespräch mit der Stadtpolizei');
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/speech\.say\(q\.antwort, 'stadtpolizei'/.test(main), 'die Antwort der Stadtpolizei wird nicht gesprochen');
}

console.log(fails ? `verhaftung-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `verhaftung-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
