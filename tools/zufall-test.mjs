// Eigener Zufall je Bereich (src/zufall.js, Code-Audit 6, Befund 5): Bild, Klang und Verkehr ziehen nicht mehr aus
// dem einen Math.random, aus dem auch Gebote, Chat, Gags und Prüfstände ziehen.
// - zufall(bereich): je Bereich eine feste Folge; gleicher Keim → gleiche Folge, anderer Keim → andere, anderer
//   Bereich → andere; zufallKeim setzt alle Bereiche zurück.
// - mitZufall(q, f): f würfelt mit q; danach (auch nach einem Fehler) ist Math.random wieder das alte.
// - Der echte Verkehr (world/traffic.js) – Füllen, eine Minute Fahrt, Kolonne, Drängler, Schwertransport, Polizei –
//   zieht keine einzige Zahl aus Math.random, wohl aber aus seinem Bereich. Gegenprobe: Leitet man den Bereich
//   „verkehr“ auf Math.random um (so wie es vor Befund 5 war), schlägt dieselbe Prüfung an. Der Bau der Fahrzeuge
//   würfelt für sich (fahrzeugbau): Gleicher Keim gibt gleichen Verkehr, ob die Wagen neu gebaut werden oder nicht.
// - Bild und Klang (Regen, Spritzwasser, Klänge, Konfetti, Pappkartons, Blinzeln von NOMI) enthalten kein
//   Math.random mehr; die beiden Würfe beim Laden der Seite (Kennung des Tabs, Schmutz der Scheibe) bleiben
//   bewusst beim echten Zufall: zwei Tabs sollen verschiedene Kennungen haben.
//   node tools/zufall-test.mjs
import { readFileSync } from 'node:fs';
import { mainSource } from './lib/main-source.mjs';
import { zufall, zufallKeim, mitZufall } from '../src/zufall.js';
import { mulberry32 } from '../src/util.js';

// Leinwand als Attrappe (Kennzeichen und Planen der Fahrzeuge malen im Spiel auf eine Zeichenfläche)
const leinwand = new Proxy({}, {
  get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => leinwand, style: {} }) };
const { Traffic } = await import('../src/world/traffic.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}
const folge = (q, n = 8) => Array.from({ length: n }, () => q.random());

// --- die Quellen ----------------------------------------------------------------------------------------------
zufallKeim(7);
const a1 = folge(zufall('optik'));
const v1 = folge(zufall('verkehr'));
zufallKeim(7);
ok(JSON.stringify(folge(zufall('optik'))) === JSON.stringify(a1), 'gleicher Keim, andere Folge (optik)');
ok(JSON.stringify(folge(zufall('verkehr'))) === JSON.stringify(v1), 'gleicher Keim, andere Folge (verkehr)');
ok(JSON.stringify(a1) !== JSON.stringify(v1), 'zwei Bereiche würfeln dieselbe Folge');
zufallKeim(8);
ok(JSON.stringify(folge(zufall('optik'))) !== JSON.stringify(a1), 'anderer Keim, dieselbe Folge');
ok(zufall('optik') === zufall('optik'), 'zufall(bereich) gibt nicht immer dieselbe Quelle');
const q = zufall('pruef');
const zahlen = folge(q, 2000);
ok(zahlen.every((x) => x >= 0 && x < 1), 'Zahl außerhalb von [0, 1)');
const mittel = zahlen.reduce((s, x) => s + x, 0) / zahlen.length;
ok(Math.abs(mittel - 0.5) < 0.03, `Mittel ${mittel.toFixed(3)}: Folge nicht gleich verteilt`);
for (let i = 0; i < 200; i++) {
  const r = q.randInt(2, 5);
  ok(Number.isInteger(r) && r >= 2 && r <= 5, `randInt(2, 5) = ${r}`);
  if (!(r >= 2 && r <= 5)) break;
}

// --- mitZufall -------------------------------------------------------------------------------------------------
// (gezählt statt verglichen: Die Rüttel-Probe hüllt jeden Würfel ein, der Math.random zugewiesen wird)
{
  let gz = 0;
  const g = mulberry32(42);
  Math.random = () => (gz++, g());
  const m = zufall('pruef-mit');
  const eigen = m.random;
  let mz = 0;
  m.random = () => (mz++, eigen());
  Math.random();
  const g0 = gz;
  mitZufall(m, () => {
    for (let i = 0; i < 5; i++) Math.random();
  });
  ok(mz >= 5 && gz === g0, `mitZufall: drinnen zog Math.random ${mz}× aus der Quelle und ${gz - g0}× aus dem alten Würfel`);
  const m0 = mz;
  Math.random();
  ok(gz > g0 && mz === m0, 'mitZufall: danach würfelt Math.random nicht wieder mit dem alten Würfel');
  try {
    mitZufall(m, () => {
      throw new Error('x');
    });
  } catch {
    /* erwartet */
  }
  const g1 = gz;
  Math.random();
  ok(gz > g1 && mz === m0, 'mitZufall: nach einem Fehler würfelt Math.random nicht wieder mit dem alten Würfel');
  m.random = eigen;
}

// --- der echte Verkehr ------------------------------------------------------------------------------------------
/** Fährt den Verkehr eine Minute (dazu alle Sonderfälle) und zählt, was er aus Math.random und aus „verkehr“ zieht. */
function verkehrFahrt(keim) {
  let global = 0;
  const g = mulberry32(99);
  Math.random = () => (global++, g());
  zufallKeim(keim);
  const V = zufall('verkehr');
  const eigen = V.random;
  let bereich = 0;
  V.random = () => (bereich++, eigen());
  const tr = new Traffic({ add() {} });
  global = 0; // (die Gruppe des Verkehrs selbst entsteht einmal beim Laden der Seite)
  tr.reset();
  const P = { s: 5000, x: 0, speed: 25, v: 25, len: 4.7, w: 1.9 };
  const env = { difficulty: 0.6, leftOpen: false, rain: 0 };
  tr.populate(P.s, P.speed);
  for (let i = 0; i < 1800; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 100 + i / 30, P, env);
  }
  tr.kolonne(P.s);
  tr.draengler(P);
  tr.schwertransport(P.s);
  tr.police(P.s, 'Bitte folgen', P.speed);
  tr.elefantenrennen(P.s);
  tr.megafon(P);
  for (let i = 0; i < 300; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 160 + i / 30, P, env);
  }
  V.random = eigen;
  const bild = tr.cars.map((c) => `${c.lane}:${Math.round(c.s)}:${c.v.kind}`).join(' ');
  return { global, bereich, bild, n: tr.cars.length };
}
const f1 = verkehrFahrt(11);
ok(f1.n > 10, `nur ${f1.n} Autos im Verkehr: die Fahrt prüft nichts`);
ok(f1.global === 0, `der Verkehr zog ${f1.global} Zahlen aus Math.random (Gebote, Chat und Gags verschieben sich mit jedem Auto)`);
ok(f1.bereich > 100, `der Verkehr zog nur ${f1.bereich} Zahlen aus seinem Bereich: würfelt er überhaupt?`);
const f2 = verkehrFahrt(11);
// (die erste Fahrt baut jedes Fahrzeug neu und zieht dabei mehr Zahlen, vehicles.js bisherEinmal; die zweite holt aus
// dem Vorrat und findet alles im Zwischenspeicher – das würfelt in „fahrzeugbau“ und ändert den Verkehr nicht)
ok(f2.bild === f1.bild, 'gleicher Keim, anderer Verkehr (hängt der Verkehr am Bau der Fahrzeuge?)');
const f3 = verkehrFahrt(12);
ok(f3.bild !== f1.bild, 'anderer Keim, derselbe Verkehr');

// Gegenprobe: wie vor Befund 5 – der Bereich „verkehr“ würfelt mit dem einen Math.random
{
  let global = 0;
  const g = mulberry32(99);
  const zaehler = () => (global++, g());
  Math.random = zaehler;
  const V = zufall('verkehr');
  const eigen = V.random;
  V.random = zaehler;
  const tr = new Traffic({ add() {} });
  global = 0;
  tr.reset();
  const P = { s: 5000, x: 0, speed: 25, v: 25, len: 4.7, w: 1.9 };
  tr.populate(P.s, P.speed);
  for (let i = 0; i < 300; i++) {
    P.s += P.speed / 30;
    tr.update(1 / 30, 100 + i / 30, P, { difficulty: 0.6, leftOpen: false, rain: 0 });
  }
  V.random = eigen;
  ok(global > 0, 'Gegenprobe: auch der alte Weg über Math.random wird nicht gezählt – die Prüfung oben sagt nichts');
}

// --- der Gegenverkehr (Audit 8, Befund W3, 16.12.2026) ----------------------------------------------------------
// Wie im Spiel ein Gegenverkehr für die ganze Sitzung (main.js, mit seinen Voreinstellungen), je Stream zufallKeim
// (Game.start) und reset (main/fahrt.js xxlStart), dann dieselbe Fahrt über Orts- und Landstraßen. Zwei Streams mit
// demselben Keim haben denselben Gegenverkehr – im ersten werden die Wagen neu gebaut, im zweiten kommen sie aus dem
// Vorrat –, ein anderer Keim gibt anderen. Vorher zog er aus mulberry32(1121), einmal beim Laden der Seite gesät, und
// der Bau eines Wagens aus derselben Folge.
{
  const { Gegenverkehr } = await import('../src/world/xxl/gegenverkehr.js');
  const { Trip } = await import('../src/game/trip.js');
  const { findPlace } = await import('../src/map/graph.js');
  const { autoTarget } = await import('../src/world/xxl/plan.js');
  const G = new Gegenverkehr(null);
  const gegenStream = (keim) => {
    zufallKeim(keim);
    G.reset();
    // (von Erlensee über Orts- und Landstraßen nach Hanau, Offenbach und zurück; angekommen: das nächste Ziel)
    const ziele = ['Hanau', 'Offenbach am Main', 'Hanau', 'Gelnhausen'].map(findPlace);
    let zi = 0;
    const trip = new Trip({ rng: mulberry32(21) });
    trip.setTarget(ziele[zi]);
    const P = { s: trip.s, x: trip.x, speed: 0, len: 4.7, w: 1.92 };
    const neu = [];
    const da = new Set();
    let gebaut = 0;
    for (const l of G.pool.values()) gebaut -= l.length;
    const DT = 1 / 10;
    for (let i = 0, t = 0; i < (15 * 60) / DT && neu.length < 24; i++) {
      if (trip.target < 0) trip.setTarget(ziele[(zi = (zi + 1) % ziele.length)]);
      const prof = trip.profile();
      P.speed = prof.limit > 0 ? prof.limit / 3.6 : 130 / 3.6;
      P.s += P.speed * DT;
      P.x = autoTarget(trip);
      trip.update(P.s, P.x);
      G.update(DT, trip, P, trip.shears(), (t += DT));
      for (const c of G.cars) if (!da.has(c)) da.add(c) && neu.push(`${c.kind}:${c.speed.toFixed(3)}:${c.s.toFixed(1)}`);
    }
    for (const l of G.pool.values()) gebaut += l.length;
    return { bild: neu.join(' '), n: neu.length, gebaut };
  };
  const g1 = gegenStream(31);
  const g2 = gegenStream(31);
  const g3 = gegenStream(32);
  ok(g1.n >= 5 && g1.gebaut > 0, `Gegenverkehr: nur ${g1.n} Entgegenkommende, ${g1.gebaut} neu gebaut – die Fahrt prüft nichts`);
  ok(g2.gebaut < g1.gebaut, `Gegenverkehr: Im zweiten Stream wurden ${g2.gebaut} Wagen neu gebaut (sollten aus dem Vorrat kommen)`);
  ok(g2.bild === g1.bild, `Gegenverkehr: zweiter Stream mit demselben Keim, anderer Gegenverkehr (${g1.bild.slice(0, 80)} … gegen ${g2.bild.slice(0, 80)} …)`);
  ok(g3.bild !== g1.bild, 'Gegenverkehr: anderer Keim, derselbe Gegenverkehr (sät der Stream ihn?)');
  // … und das Spiel baut ihn so: ohne eigenen Zufall (main.js)
  const bau = [...mainSource().matchAll(/new Gegenverkehr\(([^)]*)\)/g)];
  ok(bau.length === 1 && !/rnd/.test(bau[0][1]), `main.js baut den Gegenverkehr nicht mit seinen Voreinstellungen: ${bau.map((m) => m[0]).join(' · ')}`);
  console.log(`Gegenverkehr: zwei Streams mit demselben Keim, je ${g1.n} Entgegenkommende (im ersten Stream ${g1.gebaut} Wagen gebaut, im zweiten ${g2.gebaut})`);
}

// --- der Keim je Stream (Code-Audit 9, Befund WT8, 16.12.2026) -------------------------------------------------
// Game.start sät jeden eigenen Zufall aus dem Keim des Streams, im Spiel aus der Uhr seines Beginns (stammSeed setzen
// nur Prüfstände): die Bereiche (zufallKeim), den Chat, die Saaten von Gags, Memes, Stammgästen, Wetten, Lava,
// Kaugummi, Baustelle und Mustern und den Zustand der Brunnen. Zwei Streams mit verschiedener Uhr würfeln in jedem
// davon anders, zwei mit derselben gleich. Bis dahin gab jeder Prüfstand dieselbe feste Uhr mit (tools/lib/pruefuhr.mjs),
// und ob Game.start den Keim aus dem Stream nahm oder eine Konstante, sah keiner – alle Streams hätten denselben
// Verkehr, Gegenverkehr, dieselben Farben und Kennzeichen gehabt (die Art von Audit 8, Befund W3, nur breiter).
{
  const { Game } = await import('../src/game/game.js');
  const { Trip } = await import('../src/game/trip.js');
  const { Arrival } = await import('../src/world/xxl/plan.js');
  const { PRUEF_ZEIT } = await import('./lib/pruefuhr.mjs');
  const NONE = [];
  const noop = () => {};
  const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
  const SAATEN = ['gags', 'memes', 'stamm', 'wetten', 'lava', 'kaugummi', 'markt', 'bau', 'muster', 'discord', 'five', 'modell', 'oha', 'freund'];
  // (der Chat der SkylineTV-LIVE-Stadt gehört zu den Running Gags, game/gags.js)
  const teilVon = (g, k) => (k === 'modell' ? g.gags.modell : g[k]);
  const stream = (t, saat, erste, verkehr) => {
    const merk = Math.random;
    Math.random = mulberry32(5);
    try {
      const h = {};
      let ids = 0;
      const g = new Game({
        uhr: () => t,
        traffic: verkehr ?? loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
        scenery: loose({ reset: () => (ids = 0), request: () => ++ids, landmarkSpot: (x) => x, placed: () => null }),
        road: loose(), sky: loose(), rain: loose(), windshield: loose({ firmware: 0, manual: () => 'wipe' }),
        cockpit: loose({ nomi: loose() }), audio: loose(), speech: loose({ say: () => 2.5, busy: false, queue: NONE, current: null }),
        ui: loose(), fx: loose(), pickups: loose({ update: () => NONE }),
        world: { trip: () => h.trip, stopping: () => false, release: noop, square: () => null, town: () => null, setZustand: (z) => (h.zustand = z) },
      });
      h.trip = new Trip({ rng: Math.random });
      h.arrival = new Arrival();
      // (saat: so säen die Prüfstände, stream-sim.mjs und andere – ein fester Keim statt der Uhr)
      if (saat !== undefined) g.stammSeed = saat;
      // erste: die ersten drei Würfe jeder Folge, die Game.start neu sät, wie sie gesät ist – bevor der Teil selbst
      // davon würfelt (danach bekommt er dieselben Zahlen und würfelt weiter wie sonst)
      if (erste) {
        for (const [obj, feld, name] of [...SAATEN.map((k) => [teilVon(g, k), 'rnd', k]), [g, 'chatRnd', 'chat']]) {
          let f = obj[feld];
          Object.defineProperty(obj, feld, {
            configurable: true,
            get: () => f,
            set: (v) => {
              const vorab = typeof v === 'function' ? [v(), v(), v()] : null;
              if (vorab) erste[name] = vorab.map((x) => x.toFixed(9)).join(',');
              f = vorab ? () => (vorab.length ? vorab.shift() : v()) : v;
            },
          });
        }
      }
      g.start({ upgrades: {}, best: {}, stats: {}, album: { n: 0, list: [] } });
      if (verkehr) return; // der erste Wurf gehört dem Verkehr unten
      const drei = (f) => [0, 1, 2].map(() => f().toFixed(9)).join(',');
      const out = {};
      for (const b of ['verkehr', 'gegenverkehr', 'fahrzeugbau', 'optik']) out[b] = drei(() => zufall(b).random());
      out.chat = drei(g.chatRnd);
      for (const k of SAATEN) out[k] = drei(teilVon(g, k).rnd);
      out.brunnen = String(h.zustand && h.zustand.salt);
      // jeder Teil des Spiels mit eigener Folge (rnd), auch einer, der in SAATEN fehlt: sein nächster Wurf
      const teil = {};
      for (const [k, v] of Object.entries(g)) {
        if (!v || typeof v !== 'object' || typeof v.rnd !== 'function') continue;
        const x = v.rnd();
        if (typeof x === 'number') teil[k] = x.toFixed(9);
      }
      return { out, teil };
    } finally {
      Math.random = merk;
    }
  };
  // Neustart mit demselben Verkehr wie im vorigen Stream. Game.start kennt noch die alte
  // Autobahngrenze. Erst mit der neuen Grenze dürfen Wagen entstehen (main/fahrt.js).
  const verkehr = new Traffic({ add() {} });
  const nachNeustart = (saat, vorher) => {
    verkehr.begin = vorher;
    stream(PRUEF_ZEIT, saat, null, verkehr);
    ok(!verkehr.cars.length && !verkehr.oncoming.length, 'Neustart erzeugt Wagen für die alte Autobahn');
    verkehr.begin = 410;
    verkehr.populate(1, 12);
    return JSON.stringify([...verkehr.cars, ...verkehr.oncoming].map((o) => [o.kind, o.lane, o.s, o.speed]));
  };
  const bild = nachNeustart(42, null);
  ok(bild === nachNeustart(42, 25000), 'Die vorige Autobahn verändert den Verkehr im nächsten Stream');
  ok(bild !== nachNeustart(43, null), 'Ein anderer Keim ändert den Verkehr auf der ersten Autobahn nicht');

  // Auf nasser Straße gebremst. Auf der nächsten Autobahn derselben Fahrt ist beides
  // noch aktuell, im ersten Bild des nächsten Streams weder Nässe noch Bremsung.
  const wagen = { s: 14, x: 2, v: 30, w: 1.9, len: 4.8 };
  verkehr.spieler(wagen, 0.1, 12);
  wagen.v = 29.2;
  verkehr.spieler(wagen, 0.1, 12.1);
  const bremsung = verkehr.P.acc;
  verkehr.nass = 1;
  verkehr.Tn = 1.5;
  verkehr.wechsel();
  ok(verkehr.nass === 1 && verkehr.Tn === 1.5 && bremsung < 0 && verkehr.P.acc === bremsung && verkehr.pV === wagen.v && verkehr.pT === 12.1, 'Autobahnwechsel verliert Regen oder Bremsung');
  const trocken = nachNeustart(42, null);
  ok(verkehr.nass === 0 && verkehr.Tn === 1 && trocken === bild, 'Der Regen der letzten Fahrt bremst den neuen Verkehr');
  ok(verkehr.pV === 0 && verkehr.pT === -Infinity, 'Der Verkehr kennt noch das Tempo der vorigen Fahrt');
  verkehr.spieler(wagen, 1 / 60, 1 / 60);
  ok(verkehr.P.acc === 0, 'Der Verkehr hält Mini Adam nach dem Neustart noch für einen Bremser');

  // Eine Auffahrt bei halber Schwierigkeit und die bei Fulda nach gut 20 km.
  // Auch der zweite Wechsel in populate muss den Wert schon für den ersten Wurf behalten.
  const wuerfeln = verkehr.wuerfeln;
  for (const stufe of [0.5, 1]) {
    const stufen = [];
    verkehr.wuerfeln = function () {
      stufen.push(this.difficulty);
      return wuerfeln.call(this);
    };
    verkehr.difficulty = stufe;
    verkehr.wechsel();
    ok(verkehr.difficulty === stufe, 'Autobahnwechsel verliert Schwierigkeit ' + stufe);
    verkehr.populate(stufe === 1 ? 20200 : 8000, 22);
    delete verkehr.wuerfeln;
    ok(stufen.length > 0 && stufen.every((s) => s === stufe) && verkehr.difficulty === stufe, 'Erste Fahrer der nächsten Autobahn haben die falsche Schwierigkeit bei Stufe ' + stufe);
    verkehr.reset();
    ok(verkehr.difficulty === 0, 'Der neue Stream übernimmt die Schwierigkeit der letzten Fahrt');
  }

  const A = stream(PRUEF_ZEIT);
  const b = stream(PRUEF_ZEIT).out;
  const C = stream(PRUEF_ZEIT + 24 * 3600e3 + 1234);
  const [a, c] = [A.out, C.out];
  const teile = Object.keys(a);
  // ein Teil, dessen Folge mit der Uhr wechselt, sät aus dem Keim des Streams: Er gehört in SAATEN (Wirtschaft und
  // Sprachdurchsagen säen aus Math.random, das verschiebt die Rüttel-Probe ohnehin)
  const neu = Object.keys(A.teil).filter((k) => A.teil[k] !== C.teil[k] && !SAATEN.includes(k));
  ok(!neu.length, `Keim je Stream: ${neu.join(', ')} ${neu.length === 1 ? 'würfelt' : 'würfeln'} aus dem Keim des Streams, ${neu.length === 1 ? 'fehlt' : 'fehlen'} aber in SAATEN (hier und in der Rüttel-Probe ungeprüft)`);
  // Rüttel-Probe (Code-Audit 9, Befund WT9): Mit globalThis.__RUETTEL (tools/lib/ruettel.mjs) wirft jede dieser Folgen
  // vorher Würfe weg (zufall.js folge) – keine darf gleich bleiben, sonst prüft die Probe sie nachts nicht
  // (zwei Würfe mehr als sonst: Läuft dieser Prüfstand selbst in der Rüttel-Probe, steht dort schon ihr K)
  const vor = globalThis.__RUETTEL;
  globalThis.__RUETTEL = (vor | 0) + 2;
  let r;
  try {
    r = stream(PRUEF_ZEIT).out;
  } finally {
    if (vor === undefined) delete globalThis.__RUETTEL;
    else globalThis.__RUETTEL = vor;
  }
  const still = teile.filter((k) => k !== 'brunnen' && r[k] === a[k]);
  ok(!still.length, `Rüttel-Probe: ${still.join(', ')} ${still.length === 1 ? 'bleibt' : 'bleiben'} gleich, wenn die Probe den Zufall verschiebt (src/zufall.js folge)`);
  ok(JSON.stringify(stream(PRUEF_ZEIT).out) === JSON.stringify(a), 'Rüttel-Probe: Ohne die zwei Würfe mehr würfelt der Stream danach nicht wieder wie vorher');
  ok(teile.length === 20 && teile.every((k) => a[k] && !/NaN|undefined/.test(a[k])), `Keim je Stream: nicht alles gelesen ${JSON.stringify(a)}`);
  const gleich = teile.filter((k) => a[k] !== b[k]);
  ok(!gleich.length, `Keim je Stream: dieselbe Uhr, anderer Zufall in ${gleich.join(', ')}`);
  const fest = teile.filter((k) => a[k] === c[k]);
  ok(!fest.length, `Keim je Stream: ein Tag später gestartet, dieselbe Folge in ${fest.join(', ')} – sät Game.start sie nicht aus dem Stream?`);
  console.log(`Keim je Stream: ${teile.length} Folgen (${teile.join(', ')}), mit derselben Uhr gleich, einen Tag später alle anders; die Rüttel-Probe verschiebt alle außer dem Keim der Brunnen`);
  // Kein Bereich würfelt wie ein anderer – im Spiel (Keim aus der Uhr) und mit dem festen Keim der Prüfstände
  // (stammSeed). (Audit 9, Befund N3, 16.12.2026: stamm.reset(this.stammSeed ?? this.streamT ^ 0x5a17) – der Vorrang
  // gab den Stammgästen mit stammSeed dieselbe Folge wie den Gags; in jedem Prüfstand mit festem Keim würfelten beide
  // gleich, was im Spiel nie zusammenfällt.)
  for (const [wie, saat] of [['im Spiel', undefined], ['mit stammSeed', 4242]]) {
    const x = {};
    stream(PRUEF_ZEIT, saat, x);
    const k = Object.keys(x);
    const paare = k.flatMap((y, i) => k.slice(i + 1).filter((z) => x[z] === x[y]).map((z) => `${y} = ${z}`));
    ok(k.length === SAATEN.length + 1, `Keim je Stream ${wie}: nicht jede Folge gelesen (${k.join(', ')})`);
    ok(!paare.length, `Keim je Stream ${wie}: ${paare.join(', ')} ${paare.length === 1 ? 'würfelt' : 'würfeln'} von Anfang an gleich`);
  }
}

// --- Bild und Klang ---------------------------------------------------------------------------------------------
const ohne = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
for (const f of ['src/fx/rain.js', 'src/audio.js', 'src/cockpit/cockpit.js', 'src/ui/ui.js', 'src/cockpit/nomi.js', 'src/world/traffic.js']) {
  const src = ohne(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
  const n = (src.match(/Math\.random\b/g) || []).length;
  ok(n === 0, `${f}: ${n}× Math.random – Bild, Klang und Verkehr würfeln mit zufall('optik') bzw. zufall('verkehr')`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Eigener Zufall je Bereich: in Ordnung');
