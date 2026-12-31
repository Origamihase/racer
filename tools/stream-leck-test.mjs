// Prüfstand „Zustand leckt zwischen Streams“ (Code-Audit 8, Befunde S1, S2, S3, S5, 16.12.2026): Ein zweiter Stream in
// derselben Seite muss genau so beginnen wie der erste nach dem Neuladen. Gefunden hatte das Audit drei Felder, die
// Game.start nicht zurücksetzte – Akku.recheck/keep (die Prüfung des geplanten Ladeparks war im nächsten Stream so lange
// gesperrt, wie der vorige gedauert hatte), radioT (der Chat schwieg so lange zu jedem Senderwechsel) und das Gedächtnis
// der Folgen (tvSeen, tvChatSeen, tvLastBesonderes) – und dazu ein Autoradio, das nach dem Ende für immer leise blieb.
// Geprüft wird die ganze Art, nicht nur diese Stellen:
//   1. Nach einem langen ersten Stream, seinem Ende, dem Titel und dem nächsten Start ist jedes Feld des Spiels und
//      seiner Teile (Akku, Studio, Wetten, Navi, Spieler … bis tief hinein) gleich dem eines frischen Spiels nach dem
//      Start – gleicher Keim, gleiche Fahrt, gleicher Spielstand. Ausnahmen nur mit Grund in BLEIBT. Ebenso nach
//      „Neustart“ mitten im Stream (main.js startRun ohne Ende).
//   2. Keine Zeitmarke des alten Streams liegt in der Zukunft der neuen Spielzeit: Der erste Stream springt in der
//      Mitte um SPRUNG Sekunden vor (wie nach Tagen am Stück), danach setzt er Marken über die echten Wege (Radio, Hupe,
//      Rückwärtsgang, Akku-Prüfung, Wette …). Keine Zahl aus diesem Bereich darf den nächsten Start überleben – auch
//      nicht in Feldern, die BLEIBT ausnimmt.
//   3. Der zweite Stream verläuft danach Bild für Bild wie der frische: gleiche Chatzeilen, Sätze und Hinweise.
//   4. Das Autoradio ist nach dem Ende (jeder Grund, auch mitten in einer Folge) und im Titel nicht mehr leiser
//      (Game.radioDuck, main.js), im laufenden Stream beim Sprechen schon.
//   5. Das HUD (ui.js, echt, in einem kleinen DOM): Endet der Stream mitten in einer Folge BrunnenTV – in jedem ihrer
//      Abschnitte –, zeigt es nach dem nächsten Start dasselbe wie ein frisches (Audit 8, Befund C2, 16.12.2026:
//      Herrn Schönnbruns Karte blieb stehen).
//   6. Statisch, für jedes Feld, auch eins, das die Fahrt des ersten Streams nie berührt: Jedes Feld, das eine Methode
//      einer Klasse in src/game schreibt (`this.x = …`), setzt auch ihr Reset (reset() oder start(), samt der eigenen
//      Methoden, die er ruft; Game mit seinen Teilen aus src/game/parts als eine Klasse, Reset = start). Ausnahmen nur
//      mit Grund in RESET_FREI. (Code-Audit 9, Befund WT2, 16.12.2026: 1. bis 3. sehen nur Felder, die der erste Stream
//      verändert; er kommt nie nach München, nie in ein Land mit Linksverkehr – ein Game.start ohne herzMuenchen und
//      ein Linksfahrt.reset ohne done blieben grün.)
// Gegenprobe am Ende: Ein eingebautes Leck und eine eingebaute alte Zeitmarke werden gefunden; in 6. ein aus dem Reset
// gestrichenes Feld (Game und eine zweite Klasse).
//   node tools/stream-leck-test.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import * as espree from 'espree';
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { PerspectiveCamera } from 'three';
import { Trip, J } from '../src/game/trip.js';
import { Game } from '../src/game/game.js';
import { limitsFor, Arrival, AUTO } from '../src/world/xxl/plan.js';
import { mulberry32 } from './stream-sim.mjs';
import { mainSource } from './lib/main-source.mjs';
import { installHud } from './lib/fakedom.mjs';
import { TV } from '../src/world/xxl/brunnentv.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 40) console.error('FEHLER: ' + msg);
  }
};

const KEIM = 1000;
/** So weit springt die Spielzeit des ersten Streams vor: Jede Zeitmarke danach liegt in [SPRUNG, SPRUNG + 1e5). */
const SPRUNG = 1e6;

/**
 * Was nach dem Start mit Absicht anders sein darf als im frischen Spiel (Pfad ab game, # steht für jede Stelle einer
 * Liste; ein Eintrag gilt auch für alles darunter), mit Grund: Alles hier wird neu geschrieben, bevor es jemand liest.
 * Die Zeitmarken-Prüfung (2.) sieht trotzdem hinein.
 */
const BLEIBT = [
  ['ecoIn', 'Eingaben der Stream-Kasse je Bild: updateViewers und updateZufrieden schreiben jedes Feld, bevor eco.update es liest'],
  ['offAutobahn', 'setzt main.js in jedem Bild vor game.update (abseits der Autobahn ruhen Ereignisse)'],
  ['player.lawful', 'setzt main.js in jedem Bild vor game.update (der Autopilot hält das Tempolimit)'],
  ['player.mayR', 'Player.update schreibt es am Anfang jedes Bilds aus env.reverse, bevor reverseStep es liest'],
  ['player.P', 'wiederverwendetes Objekt der Teilschritte (player.js): steerParams füllt es vor jedem Lenkschritt'],
  ['player.env', 'wiederverwendetes Objekt der Teilschritte: Player.update schreibt v, kappa und assist vor jedem Lenkschritt'],
  ['player.pq', 'wiederverwendetes Objekt der Teilschritte: Player.update schreibt jedes Feld vor steerParams'],
  ['player.copt', 'wiederverwendetes Objekt der Teilschritte: tip, lanes und assist schreibt Player.update am Bildanfang, h und vk vor jedem Lenkschritt'],
  ['navi.list', 'Zwischenspeicher der Gebotsziele: WorldNavi.reset leert listKey, candidates() rechnet die Liste vor dem ersten Lesen neu'],
  ['navi.targets.#.weight', 'Gewicht je Ort, nur über navi.list gelesen: candidates() setzt es jedem Ort neu, bevor er in die Liste kommt'],
];
const BLEIBT_RE = BLEIBT.map(([p]) => new RegExp('^game\\.' + p.replace(/\./g, '\\.').replace(/#/g, '\\d+') + '(\\.|\\[|$)'));
const bleibt = (path) => BLEIBT_RE.some((re) => re.test(path));
/** Teile des Kontexts (Welt, Anzeigen, Töne – im Prüfstand Attrappen) und der Spielstand, der allen Streams gehört. */
const AUSSEN = new Set(['world', 'traffic', 'scenery', 'road', 'sky', 'rain', 'windshield', 'cockpit', 'audio', 'speech', 'ui', 'fx', 'pickups', 'uhr', 'save', 'g']);
/**
 * Verweise des Spiels auf die Fahrt der Welt (trip.js) und ihre Teile: Die Welt legt sie je Stream neu an, ihre Nummern
 * zählen über alle Fahrten der Seite – verglichen wird nur, ob ein Verweis da ist. Game.start setzt jeden davon zurück.
 * travel.trip: travelStep merkt sich die Fahrt des letzten Schritts und rechnet mit einer anderen nicht weiter;
 * route.sec: RouteLog.add vergleicht nur den Abschnitt; exitSaid: die Gabelung der letzten Ausfahrt-Ansage, und so
 * exitAsking.fork und exitLaut.fork: die Gabelung ihrer eingereihten und ihrer zuletzt begonnenen Ansage (Audit 9, N2).
 */
const WELT = new Set(['game.travel.trip', 'game.route.sec', 'game.exitSaid', 'game.exitAsking.fork', 'game.exitLaut.fork']);

const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

/**
 * Ein Spiel mit Fahrt über die echte Karte, ohne Grafik (wie stream-sim.mjs); die Fahrt lässt sich je Stream tauschen.
 * ui: die Anzeigen (sonst eine Attrappe, die Chat und Hinweise mitschreibt).
 */
function makeGame(ui = null) {
  Math.random = mulberry32(KEIM);
  const h = { log: [] };
  let ids = 0;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  const rec = (k) => (...a) => h.log.push(k + ' ' + h.game.t.toFixed(2) + ' ' + a.filter((x) => typeof x === 'string').join(' | '));
  const world = { trip: () => h.trip, stopping: () => !!h.arrival.pending, release: () => h.arrival.reset(), square: () => null, town: () => null };
  h.game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    // (die Nummern der Bestellungen beginnen je Stream neu: Sie sind Sache der Welt, nicht des Spiels)
    scenery: loose({ reset: () => (ids = 0), request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(), sky: loose(), rain: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    audio: loose(),
    speech: loose({ say: (t, v, o) => (rec('say')(t, v), o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: ui || loose({ chat: (m) => rec('chat')(m.name, m.text), toast: rec('toast'), nomi: rec('nomi'), studio: rec('studio'), naviDurchsage: rec('navi') }),
    fx: loose(),
    pickups: loose({ update: () => NONE }),
    world,
  });
  h.game.stammSeed = KEIM;
  h.game.endless = true;
  h.camera = camera;
  return h;
}

/**
 * Die Nummer, ab der eine Fahrt ihre Wege und Abschnitte zählt (trip.js uid zählt über alle Fahrten der Seite), je
 * Spiel: Der Schlüssel eines Blitzers trägt die Nummer seines Abschnitts (blitzer.js camerasOf), verglichen wird sie ab
 * dieser (Rüttel-Probe 17.12.2026: Kam die Fahrt mit dem Zufall um 1 verschoben in 600 s an einem Blitzer vorbei,
 * unterschieden sich frisches Spiel und zweiter Stream nur in dieser Nummer).
 */
const BASIS = new WeakMap();
const ABSCHNITT_KEY = /^(blitzer)\|(\d+)\|(-?\d+)$/;
const ohneNummer = (v, basis) => (typeof v === 'string' && ABSCHNITT_KEY.test(v) ? v.replace(ABSCHNITT_KEY, (_, k, id, u) => `${k}|#${Number(id) - basis}|${u}`) : v);

/** Ein Stream beginnt (wie main.js startRun): neue Fahrt mit demselben Keim, Game.start mit einem frischen Spielstand. */
function beginne(h) {
  Math.random = mulberry32(KEIM);
  h.trip = new Trip({ rng: Math.random });
  BASIS.set(h.game, h.trip.cur.id);
  h.arrival = new Arrival();
  h.arrival.hold = true;
  h.game.start({ upgrades: {}, best: {}, stats: {}, album: { n: 0, list: [] } });
  const p = h.game.player;
  p.s = h.trip.s;
  p.x = h.trip.x;
  p.speed = 40 / 3.6;
  h.log.length = 0;
}

/** secs Sekunden fahren mit einem braven Fahrer (wie stream-sim.mjs), der Akku bleibt voll. */
function fahre(h, secs) {
  const g = h.game;
  const p = g.player;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true;
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  for (let i = 0, n = Math.round(secs * 30); i < n && !g.over; i++) {
    const trip = h.trip;
    limitsFor(trip, lim, h.arrival.stop(trip));
    p.setLimits(lim);
    let want = J.L0;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = g.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look);
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, g.bau.zoneLimit(p.s), 160 / 3.6);
    ctl.throttle = p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    g.offAutobahn = sec.kind !== 'ab';
    g.update(1 / 30, ctl, h.camera);
    p.battery = 100;
    if (g.over) break;
    const evs = trip.update(p.s, p.x);
    for (const e of evs) g.onTrip(e);
    const rest = h.arrival.update(trip, evs, p.speed);
    if (rest) g.onTrip(rest);
  }
}

/**
 * Der Zustand des Spiels als Liste Pfad → Wert: jedes eigene Feld des Spiels und seiner Teile, bis tief hinein (Listen
 * mit Länge und den ersten 60 Einträgen, Maps und Sets mit Größe und Inhalt; ein Objekt, das schon vorkam, als Verweis
 * auf seinen ersten Pfad; die Nummer des Abschnitts im Schlüssel eines Blitzers ab der Fahrt, BASIS). Ohne Funktionen,
 * ohne WeakSet/WeakMap (nicht lesbar), ohne den Kontext und den Spielstand (AUSSEN), die Fahrt der Welt nur als Verweis
 * (WELT). Ohne alles: auch ohne BLEIBT (sonst änderte ein dort ausgenommenes Feld, wo ein geteiltes Objekt zuerst
 * vorkommt). Ein Ziel des Navis bleibt dabei eins, egal wer darauf verweist: Lief beim Vergleich gerade die Abstimmung über
 * einen Zwischenstopp, stand das Gewicht seines Ziels unter game.zwVote.opt.0.t.weight, und BLEIBT kannte den Weg nicht
 * (Rüttel-Probe 22.12.2026, Verschiebung 4).
 */
function zustand(game, alles = false) {
  const out = new Map();
  const seen = new Map();
  const basis = BASIS.get(game) || 0;
  const ziele = new Set(game.navi.targets);
  const walk = (v, path, depth) => {
    if (typeof v === 'function' || (!alles && bleibt(path))) return;
    if (v === null || typeof v !== 'object') return void out.set(path, ohneNummer(v, basis));
    if (WELT.has(path)) return void out.set(path, '(Fahrt der Welt)');
    if (seen.has(v)) return void out.set(path, '→ ' + seen.get(v));
    seen.set(v, path);
    if (v instanceof WeakSet || v instanceof WeakMap || ArrayBuffer.isView(v)) return;
    if (depth > 7) return void out.set(path, '…');
    if (v instanceof Set || v instanceof Map) {
      out.set(path + '.size', v.size);
      let i = 0;
      for (const [k, x] of v instanceof Map ? v : [...v].map((x) => [x, x])) {
        if (i++ >= 60) break;
        walk(x, `${path}[${typeof k === 'object' ? i : ohneNummer(String(k), basis)}]`, depth + 1);
      }
      return;
    }
    if (Array.isArray(v)) {
      out.set(path + '.length', v.length);
      for (let i = 0; i < Math.min(60, v.length); i++) walk(v[i], `${path}.${i}`, depth + 1);
      return;
    }
    for (const k of Object.keys(v)) {
      if (depth === 0 ? AUSSEN.has(k) : k === 'g' || k === 'save') continue;
      if (!alles && ziele.has(v) && bleibt('game.navi.targets.0.' + k)) continue;
      walk(v[k], path + '.' + k, depth + 1);
    }
  };
  walk(game, 'game', 0);
  return out;
}

/** Unterschiede zweier Zustände. */
function unterschiede(frisch, jetzt) {
  const out = [];
  for (const [k, v] of jetzt) {
    if (!frisch.has(k)) out.push(`${k}: frisch –, jetzt ${JSON.stringify(v)}`);
    else if (!Object.is(frisch.get(k), v)) out.push(`${k}: frisch ${JSON.stringify(frisch.get(k))}, jetzt ${JSON.stringify(v)}`);
  }
  for (const [k, v] of frisch) if (!jetzt.has(k)) out.push(`${k}: frisch ${JSON.stringify(v)}, jetzt –`);
  return out;
}

/** Zahlen aus dem Bereich nach dem Sprung: Zeitmarken des alten Streams (Pfad = Wert). */
function alteMarken(z) {
  return [...z].filter(([, v]) => typeof v === 'number' && v >= SPRUNG - 1 && v < SPRUNG + 1e5).map(([k, v]) => `${k} = ${v.toFixed(1)}`);
}

/** Der nächste Ladepark voraus (keine Ladesäule eines Orts): am geplanten Weg oder als Abstecher über Straßen. */
const ladeparkVoraus = (h) => h.trip.restsAhead(30, () => true, 0, true).find((q) => !(q.post >= 0) && q.park >= 0);

/**
 * Der erste Stream: lang (1.500 s mit Folgen, Zielen, Geboten, dann weiter, bis ein Ladepark voraus liegt), dann ein
 * Sprung der Spielzeit um SPRUNG Sekunden (die geplanten Kleinigkeiten springen mit), danach Zeitmarken über die echten
 * Wege und noch zwei Minuten Fahrt.
 */
function ersterStream(h) {
  const g = h.game;
  beginne(h);
  fahre(h, 1500);
  // die Akku-Prüfung unten braucht einen Ladepark voraus. Auf einer Insel und in Übersee gibt es keinen, nur die
  // Ladesäulen der Orte (Gebote über Überfahrten, 17.12.2026: Zusammen mit main nach dem Sammel-PR #255 flog der erste
  // Stream nach Madeira und stand nach 1.500 s vor Funchal). Dann fährt er weiter, bis ein Gebot zurückführt.
  for (let mehr = 0; !ladeparkVoraus(h) && !g.over && mehr < 3600; mehr += 30) fahre(h, 30);
  g.t += SPRUNG;
  for (const q of g.queue) q.at += SPRUNG;
  // das Autoradio (onRadio: radioT), die Hupe (lastHorn; nimmt eine angebotene Wette an), der Rückwärtsgang
  // (reverseSaid, reverseChat), das Megafon
  g.onRadio('bananensaft');
  g.honk();
  g.onGear('R');
  g.useMegafon();
  // OMI prüft den eingeplanten Ladepark auf „zu weit“ (Akku.journeyBattery: recheck, keep) – wie bei 60 % Akku
  const park = ladeparkVoraus(h);
  ok(!!park, 'Prüfstand: kein Ladepark voraus (auch nicht nach einer Stunde mehr Fahrt), die Akku-Prüfung läuft nicht');
  if (park) {
    h.trip.setStop(park.park);
    g.player.battery = 60;
    g.akku.meter.next = 0;
    const vor = g.akku.recheck;
    g.akku.journeyBattery();
    ok(g.akku.recheck !== vor && g.akku.recheck >= SPRUNG, `Prüfstand: Die Akku-Prüfung lief nicht (recheck ${vor} → ${g.akku.recheck})`);
    g.player.battery = 100;
  }
  fahre(h, 120);
  // eine Wette läuft (horn nimmt die angebotene an), falls gerade eine angeboten wird
  if (g.wetten.offer && !g.wetten.bet) g.honk();
}

// --- 1. bis 3.: frisch gegen den zweiten Stream ---------------------------------------------------------------------
const FAHRT = 600; // so lange fahren beide nach dem Start Bild für Bild nebeneinander her (3.)
function vergleicheNeustart(weg, zFrisch, logFrisch, zFrischDanach) {
  const vorher = fails;
  const h = makeGame();
  h.game.startTitle();
  ersterStream(h);
  const g = h.game;
  const alt = alteMarken(zustand(g, true));
  ok(alt.length >= 10, `${weg}: Prüfstand setzt kaum Zeitmarken nach dem Sprung (${alt.length})`);
  // (main.js startRun: Ein Neustart aus der Pause rechnet den Stream ab, ohne ihn zu beenden – game.start direkt)
  if (weg === 'Ende, Titel, Start') {
    g.end('quit');
    g.startTitle();
  }
  beginne(h);
  const z = zustand(g);
  const diff = unterschiede(zFrisch, z);
  ok(!diff.length, `${weg}: ${diff.length} Felder anders als im frischen Spiel nach dem Start:\n    ${diff.slice(0, 25).join('\n    ')}`);
  // Auch eine leere Liste oder ein Wert, der bei diesem Keim zufällig gleich blieb, ist ein
  // echtes Feld. Jedes Muster braucht aber einen eigenen Pfad im ungekürzten Zustand.
  const ganz = zustand(g, true);
  const pfade = [...ganz.keys()];
  BLEIBT_RE.forEach((re, i) => {
    const eigen = pfade.some((p) => re.test(p) && !BLEIBT_RE.some((r, j) => i !== j && r.test(p)));
    ok(eigen, `${weg}: BLEIBT „${BLEIBT[i][0]}“ trifft kein eigenes Feld nach dem Start`);
  });
  const marken = alteMarken(ganz);
  ok(!marken.length, `${weg}: ${marken.length} Zeitmarken des alten Streams liegen in der Zukunft der neuen Spielzeit (t = ${g.t}):\n    ${marken.slice(0, 25).join('\n    ')}`);
  fahre(h, FAHRT);
  const i = h.log.findIndex((l, k) => l !== logFrisch[k]);
  ok(i < 0 && h.log.length === logFrisch.length, `${weg}: Der zweite Stream verläuft anders als der frische, ab Meldung ${i} von ${logFrisch.length}:\n    frisch: ${logFrisch[i]}\n    jetzt:  ${h.log[i]}`);
  const nachher = unterschiede(zFrischDanach, zustand(g));
  ok(!nachher.length, `${weg}: Nach ${FAHRT} s Fahrt ${nachher.length} Felder anders als im frischen Spiel:\n    ${nachher.slice(0, 15).join('\n    ')}`);
  if (fails === vorher) console.log(`  ${weg}: ${z.size} Felder wie im frischen Spiel, keine alte Zeitmarke (${alt.length} vor dem Start), ${logFrisch.length} Meldungen in ${FAHRT} s gleich`);
}

// Bei jeder Rüttel-Wiederholung müssen der frische Stream und beide Neustarts dieselbe
// Verschiebung haben. Ein Vergleich mit der ersten Fahrt meldete schon bei 4 → 5 über 200 Lecks.
{
  const frisch = makeGame();
  frisch.game.startTitle(); // (wie main.js boot: Das Spiel steht im Titel, bevor der erste Stream beginnt)
  beginne(frisch);
  const zFrisch = zustand(frisch.game);
  fahre(frisch, FAHRT);
  const logFrisch = frisch.log.slice();
  const zFrischDanach = zustand(frisch.game);
  for (const weg of ['Ende, Titel, Start', 'Neustart aus der Pause']) vergleicheNeustart(weg, zFrisch, logFrisch, zFrischDanach);
  gegenprobe(frisch, zFrisch);
}
console.log(`  ausgenommen (BLEIBT): ${BLEIBT.map(([p]) => p).join(', ')}`);

// Die Startszene liest den Pegel noch vor dem ersten Fahrbild. Bei einem direkten Neustart
// aus der Pause oder dem Abspann gibt es kein startTitle, das das Martinshorn abstellt.
for (const weg of ['Pause', 'Abspann', 'Titel']) {
  const h = makeGame();
  beginne(h);
  const g = h.game;
  g.policeCar = { s: g.player.s - 40 };
  g.traffic.cars = [g.policeCar];
  fahre(h, 1 / 30);
  ok(g.sirenLevel > 0.5, weg + ': Streifenwagen vor dem Neustart nicht zu hören');
  if (weg !== 'Pause') g.end('quit');
  if (weg === 'Titel') g.startTitle();
  beginne(h);
  ok(!g.policeCar && g.sirenLevel === 0, weg + ': Martinshorn in der Startszene der nächsten Fahrt');
}

// --- 4. Das Autoradio nach dem Ende ----------------------------------------------------------------------------------
{
  const vorher = fails;
  // R41-Z2: radio.update bekommt radioLeise(), das mit game.radioDuck beginnt (im Abspann dazu, solange jemand spricht; in
  // der Pause spricht niemand, R78-A19)
  const ms = mainSource();
  ok(/duck: game\.radioDuck\b/.test(ms)
    || (/duck: radioLeise\(\)/.test(ms) && /function radioLeise\(\) \{\s*if \(paused\) return false;\s*return game\.radioDuck \|\|/.test(ms)),
  'main.js: Das Autoradio duckt sich nicht nach game.radioDuck');
  const lauf = (bisFolge) => {
    const h = makeGame();
    h.game.startTitle();
    beginne(h);
    const g = h.game;
    if (bisFolge) {
      for (let i = 0; i < 3000 && !g.tv; i++) fahre(h, 1);
      ok(!!g.tv, 'Prüfstand: keine Folge BrunnenTV in 3.000 s');
    } else fahre(h, 40);
    return h;
  };
  const h0 = lauf(false);
  h0.game.say('Ich spreche.', 'talk', { priority: true });
  fahre(h0, 0.5);
  ok(h0.game.radioDuck, 'Im Stream: Das Radio wird nicht leiser, wenn OMI spricht');
  for (const grund of ['stream', 'akku', 'werkstatt', 'verhaftet', 'quit', 'tab', 'folge']) {
    const h = lauf(grund === 'folge');
    const g = h.game;
    const imStream = g.radioDuck;
    g.end(grund === 'folge' ? 'quit' : grund);
    const abspann = g.radioDuck;
    g.startTitle();
    ok(!abspann && !g.radioDuck, `Ende „${grund}“: Das Radio bleibt leiser – im Abspann ${abspann}, im Titel ${g.radioDuck} (t ${g.t.toFixed(1)}, voiceUntil ${g.voiceUntil.toFixed(1)}, Folge ${!!g.tv})`);
    if (grund === 'folge') ok(imStream && !g.tv && !g.halt && !g.charging, `Titel nach dem Ende in der Folge: Szene steht noch (Folge ${!!g.tv}, Halt ${!!g.halt}, Laden ${!!g.charging})`);
  }
  // jede Stimme im Stream (Audit 11 R4-Q4: unter dem Sprachstudio blieb das Radio laut – radioDuck kannte nur
  // voiceUntil, das Studio setzt studio.until): jede Anzeige, die in ui.js eine Untertitel-Zeile liefert, in der Mitte
  // ihrer Zeile – das Radio ist leiser
  {
    const { makeStream, DRIVERS } = await import('./stream-sim.mjs');
    const ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8');
    const namen = [...ui.matchAll(/^ {2}(\w+)\([^)]*\) \{\n(?:.*\n){0,3}? {4}return this\.speak\(/gm)].map((m) => m[1]);
    ok(namen.includes('studio') && namen.includes('nomi') && namen.includes('durchsage'), `ui.js: Anzeigen mit Zeile nicht gefunden (${namen})`);
    const S = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
    const g = S.game;
    const je = {};
    for (const k of namen) {
      const f = g.ui[k];
      g.ui[k] = (...a) => {
        const line = f.apply(g.ui, a);
        const dur = a.find((x) => typeof x === 'number') || 1;
        const text = a.find((x) => typeof x === 'string' && x.length > 12) || '';
        g.later(dur / 2, () => {
          const e = (je[k] ??= { n: 0, laut: [] });
          e.n++;
          if (!g.radioDuck) e.laut.push(text.slice(0, 60));
        });
        return line;
      };
    }
    S.step(1800);
    ok((je.studio?.n || 0) >= 10 && (je.nomi?.n || 0) >= 10 && (je.durchsage?.n || 0) >= 10, `Prüfstand: zu wenige Zeilen (${JSON.stringify(Object.fromEntries(Object.entries(je).map(([k, e]) => [k, e.n])))})`);
    for (const [k, e] of Object.entries(je)) ok(!e.laut.length, `Das Radio bleibt laut, während ${k} spricht: ${e.laut.length} von ${e.n} Zeilen, etwa „${e.laut[0]}“`);
  }
  // … auch mit der echten Warteschlange der Sprachausgabe (Audit 11 R5-U1: voiceUntil und studio.until schätzen ab dem
  // Einreihen; wartete ein Satz hinter einem anderen, war sein Rest laut – in 30 min 12 Sätze, bis zu 3,3 s): die Uhr
  // der Sprachausgabe ist die Spielzeit, in jedem Bild, in dem außerhalb einer Folge jemand spricht, ist das Radio leiser
  {
    const { makeStream, DRIVERS } = await import('./stream-sim.mjs');
    const { Speech } = await import('../src/speech.js');
    const saved = { st: globalThis.setTimeout, ct: globalThis.clearTimeout, perf: performance.now };
    const uhren = [];
    let jetzt = 0;
    globalThis.setTimeout = (f, ms = 0) => {
      const u = { at: jetzt + ms, f };
      uhren.push(u);
      return u;
    };
    globalThis.clearTimeout = (u) => {
      const i = uhren.indexOf(u);
      if (i >= 0) uhren.splice(i, 1);
    };
    performance.now = () => jetzt;
    try {
      const S = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
      const g = S.game;
      const sp = new Speech();
      Object.defineProperty(sp, 'hoerbar', { value: true }); // (wie auf einem Gerät mit deutscher Stimme: Game.radioDuck, onRadio)
      g.speech = sp;
      let spricht = 0;
      let gewartet = 0;
      const laut = new Map();
      // (45 statt 30 Minuten seit dem 19.12.2026: Seit sich keine Ansage mehr so oft wiederholt, studio.js ANSAGE, wird
      // weniger gesprochen, und in 30 Minuten warteten nur 3 Sätze)
      for (let i = 0; i < 2700 * 10; i++) {
        S.step(0.1);
        jetzt = g.t * 1000;
        for (;;) {
          uhren.sort((a, b) => a.at - b.at);
          if (!uhren.length || uhren[0].at > jetzt) break;
          uhren.shift().f();
        }
        const c = sp.current;
        if (!c || g.tv) continue;
        spricht++;
        if (c.start - c.at > 1000 && !c.gezaehlt) gewartet += c.gezaehlt = 1;
        if (!g.radioDuck) laut.set(c, (laut.get(c) || 0) + 0.1);
      }
      ok(spricht > 3000 && gewartet >= 5, `Prüfstand: zu wenig gesprochen oder kein Satz hat gewartet (${spricht} Bilder, ${gewartet} gewartet)`);
      const L = [...laut].map(([c, s]) => `${c.voiceKey} „${c.text.slice(0, 40)}“ (wartete ${((c.start - c.at) / 1000).toFixed(1)} s, ${s.toFixed(1)} s laut)`);
      ok(!L.length, `Das Radio ist laut, während ein Satz spricht, der gewartet hat: ${L.length} Sätze, etwa ${L.slice(0, 3).join(' | ')}`);
    } finally {
      globalThis.setTimeout = saved.st;
      globalThis.clearTimeout = saved.ct;
      performance.now = saved.perf;
    }
  }
  if (fails === vorher) console.log('  Autoradio: leiser, wenn OMI, Studio, Durchsagen oder Megafon im Stream sprechen; nach jedem Ende (auch in der Folge) und im Titel wieder laut');
}

// --- 5. Das HUD nach dem Ende mitten in einer Folge -----------------------------------------------------------------
// (Audit 8, Befund C2, 16.12.2026: Herrn Schönnbruns Karte (ui.wertung) ging nur mit dem Ende der Folge – endete der
// Stream mitten in ihr, stand sie im nächsten Stream am Rand, bis dessen erste Folge vorbei war.) Geprüft wird die
// ganze Art am echten HUD, angeschlossen wie in main.js (uiFacade): Der erste Stream endet in jedem Abschnitt seiner
// ersten Folge (Eröffnung, Karte, Fazit, Ruf, OMI), dann Titel und Start, einmal „Neustart“ aus der Pause. Was danach
// vom HUD zu sehen ist – jedes Element außerhalb von .hidden mit Klassen, eigenem Text und der Zahl seiner sichtbaren
// Kinder –, gleicht dem frischen HUD nach dem Start.
{
  const vorher = fails;
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  const fassade = /const uiFacade = \{([\s\S]*?)\n\};/.exec(mainSource());
  const TEILE = fassade ? [...fassade[1].matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]) : [];
  ok(['reset', 'brunnenTV', 'wertung', 'megafon'].every((k) => TEILE.includes(k)), `main.js: uiFacade nicht gefunden (${TEILE.join(', ')})`);
  /** Ein Spiel am echten HUD (das Blitzerfoto malt main.js erst mit der Grafik: hier keins). */
  const amHud = () => {
    const ui = new UI(document.createElement('div'));
    const teile = Object.fromEntries(TEILE.map((k) => [k, k === 'photo' ? noop : (...a) => ui[k](...a)]));
    return { ui, h: makeGame(loose(teile)) };
  };
  /** Was vom HUD zu sehen ist: Pfad → Klassen · eigener Text · Zahl der sichtbaren Kinder (ohne alles in .hidden). */
  const sicht = (ui) => {
    const out = new Map();
    const walk = (n, pfad) => {
      const kinder = n.children.filter((k) => !k.classList.contains('hidden'));
      const text = n.kids.filter((k) => k.tag === '#text').map((k) => k.own).join('');
      out.set(pfad, `${n.className} · ${text} · ${kinder.length}`);
      const zahl = {};
      for (const k of kinder) {
        const name = k.tag + (k.className ? '.' + k.className.split(' ')[0] : '');
        zahl[name] = (zahl[name] || 0) + 1;
        walk(k, `${pfad} > ${name}${zahl[name] > 1 ? '#' + zahl[name] : ''}`);
      }
    };
    walk(ui.hud, 'hud');
    return out;
  };
  const neu = amHud();
  neu.h.game.startTitle();
  beginne(neu.h);
  const sFrisch = sicht(neu.ui);
  const MOMENTE = [['Eröffnung', TV.chat + 0.5], ['Karte', TV.karte + 0.4], ['Fazit', TV.fazit + 0.6], ['Ruf', TV.call + 0.6], ['OMI', TV.nomi + 0.6]];
  const LAEUFE = [...MOMENTE.map(([name, t]) => [name, t, 'Ende, Titel, Start']), ['Karte', TV.karte + 0.4, 'Neustart aus der Pause']];
  for (const [name, t, weg] of LAEUFE) {
    const { ui, h } = amHud();
    const g = h.game;
    g.startTitle();
    beginne(h);
    for (let i = 0; i < 3000 && !g.tv; i++) fahre(h, 1);
    while (g.tv && g.tvVisT() < t) fahre(h, 1 / 30);
    const zuSehen = [...sicht(ui).keys()];
    const karte = zuSehen.some((k) => k.includes('div.wertung'));
    ok(!!g.tv && zuSehen.some((k) => k.includes('div.brunnentv')) && karte === t > TV.karte, `Prüfstand ${name}: Folge ${!!g.tv} (t ${g.tvVisT().toFixed(1)}), Bauchbinde oder Karte nicht wie erwartet zu sehen (Karte ${karte})`);
    if (weg === 'Ende, Titel, Start') {
      g.end('quit');
      g.startTitle();
    }
    beginne(h);
    const diff = unterschiede(sFrisch, sicht(ui));
    ok(!diff.length, `HUD nach dem Ende in der Folge (${name}, ${weg}): ${diff.length} Stellen anders als im frischen HUD nach dem Start:\n    ${diff.slice(0, 12).join('\n    ')}`);
  }
  // Gegenprobe: Eine Bauchbinde, die nach dem Start noch steht, fällt auf; ausgeblendet zählt sie nicht mehr
  neu.ui.brunnenTV(7, 'Hanau');
  const mit = unterschiede(sFrisch, sicht(neu.ui)).length;
  neu.ui.brunnenTV(0);
  ok(mit > 0 && !unterschiede(sFrisch, sicht(neu.ui)).length, `Gegenprobe HUD: stehende Bauchbinde ${mit} Unterschiede, ausgeblendet ${unterschiede(sFrisch, sicht(neu.ui)).length}`);
  if (fails === vorher) console.log(`  HUD: nach dem Ende in der Folge (${MOMENTE.map(([n]) => n).join(', ')}; auch Neustart) zu sehen wie frisch nach dem Start (${sFrisch.size} sichtbare Elemente)`);

  // Der Kilometerzähler des HUD zeigt die gefahrene Strecke in km, der Rekord aus dem Spielstand (Meter) ebenso
  // (Code-Audit 9, Befund WT4, 16.12.2026: Meter/100 statt /1000 – zehnfache Strecke und zehnfacher Rekord – blieb in
  // jedem Prüfstand grün, keiner las die Zahl). Gemessen wird gegen die Reisekilometer der Fahrt (trip.km: die Strecke
  // auf der Karte, wie Navi und Abspann sie zählen; die Straße der Welt ist kürzer), abgerundet auf 100 m, ab 10 km auf
  // ganze km (navroute.js fmtOdo; wie weit die 90 s reichen, hängt an der Route – in der Rüttel-Probe über 12 km).
  {
    const vorher2 = fails;
    const { ui, h } = amHud();
    const g = h.game;
    g.startTitle();
    beginne(h);
    fahre(h, 90);
    g.save.best.reise = 123456;
    ui.update(0.2, g);
    const zahl = (t) => parseFloat(t.replace(/\./g, '').replace(',', '.'));
    const gefahren = h.trip.km;
    const km = zahl(ui.distEl.textContent);
    const stufe = gefahren < 10 ? 0.1 : 1;
    ok(/ km$/.test(ui.distEl.textContent) && gefahren > 1 && km <= gefahren + 1e-9 && km > gefahren - stufe - 1e-9, `HUD: Kilometerzähler „${ui.distEl.textContent}“ nach ${gefahren.toFixed(3)} Reisekilometern`);
    ok(ui.recordEl.textContent === 'Rekord 123 km', `HUD: Rekord 123.456 m als „${ui.recordEl.textContent}“`);
    if (fails === vorher2) console.log(`  HUD: Kilometerzähler „${ui.distEl.textContent}“ nach ${gefahren.toFixed(3)} Reisekilometern, „${ui.recordEl.textContent}“ bei 123.456 m Rekord`);
  }
}

// --- 6. Statisch: ein Feld, das der Reset nie setzt ------------------------------------------------------------------
/**
 * Felder, die eine Methode schreibt und der Reset ihrer Klasse nicht – mit Grund. 'Klasse.feld', oder 'Klasse' für alle
 * Felder einer Klasse, die je Stream neu gebaut wird.
 */
const RESET_FREI = [
  ['Game.device', 'das Eingabegerät des Spielers (Tastatur, Touch, Gamepad) gehört zur Sitzung, nicht zum Stream: genannt wird die Taste des zuletzt bedienten'],
  ['WorldNavi.list', 'Zwischenspeicher der Gebotsziele: WorldNavi.reset leert listKey, candidates() rechnet die Liste vor dem ersten Lesen neu (wie in BLEIBT)'],
  ['Player.mayR', 'Player.update schreibt es am Anfang jedes Bilds aus env.reverse, bevor reverseStep es liest (wie in BLEIBT)'],
  ['SteerControl.cancelT', 'Zeit des letzten Abbruch-Tipps, gelesen nur zusammen mit lc.back und gleich pressT; reset setzt lc = null und pressT = −1e9'],
  ['Lava.T', 'so lange zählt die Stimme dieses Geräts bis null (gemessen): Sie gehört zum Gerät, nicht zum Stream, und ohne Ton bleibt es bei LAVA.T'],
  ['Trip', 'die Fahrt baut die Welt je Stream neu (world/xxl/world.js reset: new Trip)'],
];
const SRC_GAME = new URL('../src/game/', import.meta.url);
/** Alle Quelltexte unter src/game: relativer Pfad → Text */
function spielQuellen() {
  const out = new Map();
  const lauf = (dir, rel) => {
    for (const f of readdirSync(dir)) {
      const pfad = new URL(f, dir);
      if (statSync(pfad).isDirectory()) lauf(new URL(f + '/', dir), rel + f + '/');
      else if (f.endsWith('.js')) out.set(rel + f, readFileSync(pfad, 'utf8'));
    }
  };
  lauf(SRC_GAME, '');
  return out;
}
function besuche(n, f) {
  if (!n || typeof n.type !== 'string') return;
  f(n);
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) v.forEach((c) => besuche(c, f));
    else if (v && typeof v.type === 'string') besuche(v, f);
  }
}
/**
 * Felder, die eine Methode schreibt, aber weder der Reset noch eine Methode, die er ruft: ['Klasse.feld', [Methoden]].
 * quellen: relativer Pfad unter src/game → Text.
 */
const BAEUME = new Map(); // Text → Syntaxbaum (die Gegenproben ändern nur eine Datei)
function resetLuecken(quellen) {
  const klassen = new Map();
  for (const [datei, text] of quellen) {
    if (!BAEUME.has(text)) BAEUME.set(text, espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module' }));
    const ast = BAEUME.get(text);
    besuche(ast, (k) => {
      if ((k.type !== 'ClassDeclaration' && k.type !== 'ClassExpression') || !k.id) return;
      const methoden = new Map();
      for (const m of k.body.body) {
        if (m.type !== 'MethodDefinition' || m.static || m.kind === 'get' || m.key.type !== 'Identifier') continue;
        const r = { schreibt: new Set(), ruft: new Set() };
        besuche(m.value.body, (x) => {
          const ziel = x.type === 'AssignmentExpression' ? x.left : x.type === 'UpdateExpression' ? x.argument : null;
          if (ziel && ziel.type === 'MemberExpression' && ziel.object.type === 'ThisExpression' && !ziel.computed) r.schreibt.add(ziel.property.name);
          if (x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && x.callee.object.type === 'ThisExpression' && !x.callee.computed) r.ruft.add(x.callee.property.name);
        });
        methoden.set(m.kind === 'set' ? 'set ' + m.key.name : m.key.name, r);
      }
      klassen.set(k.id.name, { datei, methoden });
    });
  }
  // Game und seine Teile (attachParts in game.js) sind eine Klasse
  const teile = /attachParts\(Game, \[([^\]]+)\]\)/.exec(quellen.get('game.js') || '');
  const game = klassen.get('Game');
  if (!teile || !game) return [['Game', ['attachParts(Game, […]) oder die Klasse Game nicht gefunden']]];
  for (const t of teile[1].split(',').map((x) => x.trim())) {
    const k = klassen.get(t);
    if (!k) return [[t, ['Teil von Game nicht gefunden']]];
    for (const [n, m] of k.methoden) game.methoden.set(n, m);
    klassen.delete(t);
  }
  const out = [];
  for (const [name, { methoden }] of klassen) {
    const wurzeln = (name === 'Game' ? ['start'] : ['reset', 'start']).filter((w) => methoden.has(w));
    if (!wurzeln.length) continue;
    // this.until = t ruft z. B. Studio.set until auf. Die gespeicherten
    // Felder stehen im Setter, der selbst auch vom Reset erreichbar sein kann.
    for (const r of methoden.values()) for (const f of r.schreibt) {
      if (!methoden.has('set ' + f)) continue;
      r.schreibt.delete(f);
      r.ruft.add('set ' + f);
    }
    const erreicht = new Set();
    const offen = [...wurzeln];
    while (offen.length) {
      const m = offen.pop();
      if (erreicht.has(m) || !methoden.has(m)) continue;
      erreicht.add(m);
      offen.push(...methoden.get(m).ruft);
    }
    const gesetzt = new Set();
    for (const m of erreicht) for (const f of methoden.get(m).schreibt) gesetzt.add(f);
    const je = new Map();
    for (const [m, r] of methoden) {
      if (erreicht.has(m) || m === 'constructor') continue;
      for (const f of r.schreibt) if (!gesetzt.has(f)) je.set(f, [...(je.get(f) || []), m]);
    }
    for (const [f, ms] of je) out.push([`${name}.${f}`, ms]);
  }
  return out;
}
{
  const vorher = fails;
  const quellen = spielQuellen();
  const frei = (id) => RESET_FREI.some(([p]) => p === id || p === id.split('.')[0]);
  const luecken = resetLuecken(quellen);
  const offen = luecken.filter(([id]) => !frei(id));
  ok(!offen.length, `${offen.length} Felder schreibt eine Methode, aber nie der Reset ihrer Klasse (reset/start; ein zweiter Stream in derselben Seite erbt sie):\n    ${offen.map(([id, ms]) => `${id} (geschrieben in ${ms.join(', ')})`).join('\n    ')}`);
  // eine Ausnahme ohne Treffer ist veraltet (Feld umbenannt oder zurückgesetzt): Liste nachführen
  const alt = RESET_FREI.filter(([p]) => !luecken.some(([id]) => id === p || id.split('.')[0] === p)).map(([p]) => p);
  ok(!alt.length, `RESET_FREI: ${alt.join(', ')} ohne Treffer – Ausnahme streichen`);
  // Gegenprobe: ein Feld, das der Reset setzt und eine andere Methode auch, aus dem Reset gestrichen, fällt auf – in Game
  // (Zuweisung in Game.start), in Linksfahrt und bei den beiden Fristen hinter Studio.until
  for (const [datei, feld] of [['game.js', 'herzMuenchen'], ['linksfahrt.js', 'done'], ['studio.js', 'satzBis'], ['studio.js', 'radioBis']]) {
    const text = quellen.get(datei);
    const kaputt = new Map(quellen).set(datei, text.replace(new RegExp(`\\n {4}this\\.${feld} = [^;\\n]*;[^\\n]*`), ''));
    ok(kaputt.get(datei) !== text && resetLuecken(kaputt).some(([id]) => id.endsWith('.' + feld)), `Gegenprobe: ${datei} ohne this.${feld} im Reset fällt nicht auf`);
  }
  // Ein Setter ist ein Aufruf. Sowohl im Reset als auch beim späteren Schreiben zählt sein Speicherfeld.
  const probe = (reset) => {
    const code = `class FristProbe {
      set bis(t) { this.ende = t; }
      reset() { ${reset} }
      spaeter() { this.bis = 5; }
    }`;
    return resetLuecken(new Map(quellen).set('probe.js', code)).map(([id]) => id).filter((id) => id.startsWith('FristProbe.'));
  };
  ok(!probe('this.bis = 0;').length && !probe('this.ende = 0;').length, 'Rücksetzen über den Setter oder direkt zählt nicht');
  ok(probe('').join() === 'FristProbe.ende', 'Ohne Reset muss das im Setter gespeicherte Feld auffallen');
  if (fails === vorher) console.log(`  statisch: ${quellen.size} Dateien in src/game, jedes Feld, das eine Methode schreibt, setzt auch der Reset (ausgenommen: ${RESET_FREI.map(([p]) => p).join(', ')})`);
}

// --- Gegenprobe: Ein eingebautes Leck und eine alte Zeitmarke fallen auf, BLEIBT nimmt genau seine Felder aus ------
function gegenprobe(frisch, zFrisch) {
  const z = new Map(zFrisch);
  z.set('game.akku.recheck', SPRUNG + 5);
  z.set('game.radioT', 0);
  const d = unterschiede(zFrisch, z);
  ok(d.length === 2 && alteMarken(z).length === 1, `Gegenprobe: ${d.length} Unterschiede, ${alteMarken(z).length} alte Marken`);
  const ja = ['game.ecoIn.kmh', 'game.offAutobahn', 'game.player.P.grip', 'game.navi.targets.12.weight', 'game.navi.list.3.name'];
  const nein = ['game.ecoInX', 'game.player.Pq', 'game.player.speed', 'game.navi.targets.12.name', 'game.navi.targets.weight', 'game.navi.listKey', 'game.akku.recheck'];
  const falsch = [...ja.filter((p) => !bleibt(p)), ...nein.filter((p) => bleibt(p))];
  ok(!falsch.length, `Gegenprobe: BLEIBT nimmt nicht genau seine Felder aus: ${falsch.join(', ')}`);
  ok(zFrisch.has('game.navi.targets.12.name') && !zFrisch.has('game.navi.targets.12.weight') && zustand(frisch.game, true).has('game.navi.targets.12.weight'), 'Gegenprobe: zustand() lässt BLEIBT nicht (nur ohne alles) aus');
  // … und das Gewicht eines Ziels auch dort, wo eine laufende Abstimmung auf das Ziel verweist (gebaut: das letzte der
  // Liste, die nur ihre ersten 60 zeigt) – sonst nichts daran
  const { zwVote } = frisch.game;
  frisch.game.zwVote = { opt: [{ t: frisch.game.navi.targets.at(-1) }] };
  const zAbst = zustand(frisch.game);
  const zAlles = zustand(frisch.game, true);
  frisch.game.zwVote = zwVote;
  const wo = 'game.zwVote.opt.0.t.';
  ok(frisch.game.navi.targets.length > 60 && zAbst.has(wo + 'name') && !zAbst.has(wo + 'weight') && zAlles.has(wo + 'weight'), 'Gegenprobe: Das Gewicht eines Ziels zählt als Leck, sobald eine Abstimmung auf das Ziel verweist');
  // die Nummer des Abschnitts im Schlüssel eines Blitzers zählt ab der Fahrt: Derselbe Blitzer zweier Fahrten ist gleich,
  // einer aus der Fahrt davor (ein Leck) nicht
  ok(ohneNummer('blitzer|1305|17', 1300) === ohneNummer('blitzer|105|17', 100) && ohneNummer('blitzer|1295|17', 1300) !== ohneNummer('blitzer|105|17', 100) && ohneNummer('radar|1305|17', 1300) === 'radar|1305|17', 'Gegenprobe: Die Nummern in den Schlüsseln der Blitzer werden nicht richtig verglichen');
}

console.log(fails ? `stream-leck-test: ${fails} Fehler (${checks} Prüfungen)` : `stream-leck-test: alles gut (${checks} Prüfungen)`);
if (fails) process.exit(1);
