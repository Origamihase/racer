// Prüfstand der Kaugummiautomaten-Sidequest (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute
// Sidequest“, zum Vorschlag „Das klingt gut“):
//   1. Plan der Welt: nur deutsche Orte, rund ein Drittel, fest je Ort; die drei echten (Gifhorn, Alsfeld mit der
//      kaputten rechten Säule, Borken (Hessen) mit dem Siebenfachen aus Dillich); Abstand zu Platz, Ladepark & Co.
//   2. Runde: anhalten, K, Ziehungen aus der Kasse (Rechnung „Kaugummiautomat“), Ausgang der Wiki-Wetten
//   3. Wette mit der Hupe: Gewinn als Spende, Verlust ohne eigenes Geld; ohne Hupe Kanalpunkte
//   4. Geschicklichkeitsspiel „30 Kaugummis“: jede Ziehung ein K, Frist
//   5. Im Minus bleibt der Automat zu; Alsfeld: aus der rechten Säule kommt nie etwas
//   6. Kaugummi-Heft im Spielstand (cleanHeft), Zufall je Stream (gleiche Saat, gleiche Runde)
//   7. Im Spiel: Taste, Knopf, Rechnung, Abspann, Szenen ruhen
import { readFileSync } from 'node:fs';
import { Trip, PROFILES } from '../src/game/trip.js';
import { findPlace, places, townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { autoTarget, squareOf } from '../src/world/xxl/plan.js';
import { chargeOf } from '../src/world/xxl/charge.js';
import { camerasOf } from '../src/world/xxl/blitzer.js';
import { AUTOMAT, ECHT, KAMMER, automatOf, automatenOrte, hatAutomat, nebenAutomat, automatFrei } from '../src/world/xxl/kaugummi.js';
import { Kaugummi, KG, KG_WETTEN, KG_TEXT, AUTOMATEN_TV, EINSATZ, TIPP, chanceJa, heftCounts, dingName } from '../src/game/kaugummi.js';
import { REDE } from '../src/game/automatenrede.js';
import { Arrival } from '../src/world/xxl/plan.js';
import { cleanHeft, heftOf } from '../src/game/kaugummiheft.js';
import { FINES, WETTEN_LINES } from '../src/data.js';
import { fmtEuro } from '../src/util.js';
import { CHEER } from '../src/game/economy.js';
import { WETTEN } from '../src/game/wetten.js';
import { ACTIONS, PAD_BUTTONS } from '../src/input.js';
import { keyName, padName, setKeyLayout } from '../src/ui/controls.js';
import { AKTIONEN, TOUCH_BUTTONS } from '../src/ui/touch.js';
import { mulberry32, makeStream } from './stream-sim.mjs';
import { Speech } from '../src/speech.js';
import { installDom, node, all } from './lib/fakedom.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

// --- 1. Plan der Welt -------------------------------------------------------------------------------------------------
const orte = automatenOrte();
const de = places.filter((p) => p.cc === 'DE');
ok(orte.every((p) => p.cc === 'DE'), 'nur deutsche Orte haben einen Automaten');
ok(orte.length / de.length > 0.28 && orte.length / de.length < 0.42, `rund ein Drittel der deutschen Orte: ${orte.length} von ${de.length}`);
for (const k of Object.keys(ECHT)) ok(hatAutomat(places.find((p) => p.key === k)), `der echte Automat in ${k} fehlt`);
ok(ECHT['Borken (Hessen)'].kammern.length === 7, 'Borken (Hessen): der Siebenfach-Automat aus Dillich');
ok(ECHT.Alsfeld.defekt === ECHT.Alsfeld.kammern.length - 1, 'Alsfeld: die rechte Säule ist kaputt');

/** Fährt eine Reise (Saat 5) bis in den Ort target und gibt die Ortsdurchfahrt samt allen unterwegs gesehenen zurück. */
function fahrt(target) {
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace(target);
  trip.setTarget(want);
  let sAt = trip.s;
  let sec = null;
  const seen = new Set();
  for (let i = 0; i < 200000 && !sec; i++) {
    sAt += 5;
    trip.update(sAt, autoTarget(trip));
    for (const c of trip.cur.sections) if (c.kind === 'stadt' && !c.start) seen.add(c);
    sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start) || null;
  }
  return { sec, seen: [...seen] };
}
const echt = {};
const alleSecs = [];
for (const name of ['Gifhorn', 'Alsfeld', 'Borken (Hessen)']) {
  const { sec, seen } = fahrt(name);
  alleSecs.push(...seen);
  const a = automatOf(sec);
  echt[name] = { sec, a };
  ok(a && a.echt === ECHT[name].echt, `${name}: der echte Automat steht im Ort`);
  ok(a === automatOf(sec), `${name}: derselbe Abschnitt bekommt denselben Automaten`);
}
{
  // Gifhorn: nah am Platz des Ziels (Supermarkt-Parkplatz am 06.02.2022)
  const { sec, a } = echt.Gifhorn;
  const q = squareOf(sec);
  const d = Math.min(Math.abs(a.u - (q.s0 - sec.s0)), Math.abs(a.u - (q.s1 - sec.s0)));
  ok(d < 100, `Gifhorn: Automat ${d.toFixed(0)} m vom Brunnenplatz`);
}
{
  // Abstand zu Platz, Ladepark und Blitzer in allen Orten der drei Reisen
  let n = 0;
  for (const sec of alleSecs) {
    const a = automatOf(sec);
    if (!a) continue;
    n++;
    ok(places[sec.place].cc === 'DE', `Automat im Ausland: ${places[sec.place].name}`);
    const q = squareOf(sec);
    if (q) ok(a.u < q.s0 - sec.s0 - AUTOMAT.keep + 0.01 || a.u > q.s1 - sec.s0 + AUTOMAT.keep - 0.01, `${places[sec.place].name}: Automat am Brunnenplatz`);
    const c = chargeOf(sec);
    if (c) ok(Math.abs(a.u - c.u) > AUTOMAT.keep, `${places[sec.place].name}: Automat im Ladepark`);
    for (const cam of camerasOf(sec)) ok(Math.abs(a.u - cam.u) >= AUTOMAT.keep, `${places[sec.place].name}: Automat am Blitzer`);
    ok(a.u >= AUTOMAT.from && a.u <= sec.s1 - sec.s0 - AUTOMAT.end, `${places[sec.place].name}: Automat am Ortsrand (u ${a.u})`);
    ok(automatFrei(a).length > 6, 'der Ortsplan hält Platz um den Automaten frei');
  }
  ok(n >= 3, `unterwegs genug Automaten gesehen: ${n}`);
}
{
  // Jeder Ort, den das Heft als Automaten zählt („x von N Automaten“), hat in seiner Ortsdurchfahrt auch einen Platz
  // dafür (Audit 11 R44-P1: in Dassow und Torfhaus, 300 m lang, fanden 16 Zufallsplätze zwischen Ladepark, Blitzer und
  // Brunnenplatz keine Lücke, das Heft ließ sich nie füllen). Der Abschnitt wie in trip.js addVisits.
  const sec = (p) => {
    const tl = townLen(p.pop);
    const s = { kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + tl, id: 'kg' + p.i, spotS: 1000 + spotIn(tl) };
    s.postAt = postAt(p.i, tl, spotIn(tl));
    s.postS = s.s0 + s.postAt.halt - PARK_STOP_AFTER;
    return s;
  };
  const ohne = orte.filter((p) => !automatOf(sec(p))).map((p) => p.name);
  ok(!ohne.length, `Orte mit Automat im Heft, aber ohne Platz im Ort: ${ohne.join(', ')}`);
  for (const p of orte) {
    const s = sec(p);
    const a = automatOf(s);
    if (!a) continue;
    const q = squareOf(s);
    if (q) ok(a.u < q.s0 - s.s0 - AUTOMAT.keep + 0.01 || a.u > q.s1 - s.s0 + AUTOMAT.keep - 0.01, `${p.name}: Automat am Brunnenplatz`);
    const c = chargeOf(s);
    if (c) ok(Math.abs(a.u - c.u) > AUTOMAT.keep, `${p.name}: Automat im Ladepark`);
    for (const cam of camerasOf(s)) ok(Math.abs(a.u - cam.u) >= AUTOMAT.keep, `${p.name}: Automat am Blitzer`);
    ok(a.u >= AUTOMAT.from && a.u <= s.s1 - s.s0 - AUTOMAT.end, `${p.name}: Automat am Ortsrand (u ${a.u})`);
  }
  // so gebaut wie unterwegs: Gifhorn steht an derselben Stelle wie in der Reise oben
  ok(automatOf(sec(places[findPlace('Gifhorn')])).u === echt.Gifhorn.a.u, 'Gifhorn: Abschnitt wie auf der Reise');
}
{
  const a = echt['Borken (Hessen)'].a;
  ok(nebenAutomat(a, a.s + AUTOMAT.stop.at, 9, 0), 'daneben stehend: Automat erreichbar');
  ok(!nebenAutomat(a, a.s + AUTOMAT.stop.at, 9, 3), 'fahrend: kein Automat');
  ok(!nebenAutomat(a, a.s - 30, 9, 0), '30 m daneben: kein Automat');
  ok(!nebenAutomat(a, a.s + AUTOMAT.stop.at, 5.5, 0), 'auf der Gegenspur: kein Automat');
}

// --- 2. Ein Spiel ohne Grafik für die Runde -----------------------------------------------------------------------------
/** Ein kleiner Gastgeber: nur, was Kaugummi braucht; alles, was am Rand und im Chat ankommt, steht in log. */
function host({ name = 'Borken (Hessen)', wallet = 0, money = 10, seed = 7, device } = {}) {
  const { sec, a } = echt[name];
  const log = { toast: [], chat: [], money: [], donate: [], cheer: [], wette: [], hold: 0, release: 0 };
  const timers = [];
  const g = {
    running: true, over: null, tv: null, charging: null, halt: null, funkloch: 0, navi: { stopping: false }, touchUI: false, device,
    t: 0, money, breakdown: {}, save: { wallet }, player: { x: 9, speed: 0 },
    world: {
      trip: () => ({ section: sec, s: a.s + AUTOMAT.stop.at }), stopping: () => false,
      hold: () => log.hold++, release: () => log.release++,
    },
    ui: {
      toast: (text, kind, key) => (log.toast.push({ text, kind, key }), { t: 3 }),
      dropKey: () => {}, money: (v, label) => log.money.push({ v, label }), wette: (r) => log.wette.push(r), adam: () => {},
    },
    chat: (text, who) => log.chat.push({ text, who }),
    later: (d, fn) => timers.push([g.t + d, fn]),
    laterGeld: (d, euro, fn) => timers.push([g.t + d, fn]),
    donate: (who, v, what, o) => log.donate.push({ who, v, o }),
    eco: { cheer: (k) => log.cheer.push(k) },
    hornKey: () => 'Leertaste',
    audio: {},
    sayHeld: () => {},
    wetten: {},
  };
  const kg = new Kaugummi(g);
  kg.reset(seed);
  const step = (secs, keys = () => false) => {
    for (let i = 0; i < secs * 30; i++) {
      g.t += 1 / 30;
      for (let k = timers.length - 1; k >= 0; k--) if (timers[k][0] <= g.t) timers.splice(k, 1)[0][1]();
      if (keys(g.t)) kg.press();
      kg.update();
    }
  };
  return { g, kg, log, step, a, sec };
}
/** Startet die Runde an einem Automaten mit einer bestimmten Wette. */
function runde(nr, opts = {}) {
  const H = host(opts);
  H.kg.wettenFor = () => KG_WETTEN.filter((w) => w.nr === nr);
  return H;
}

{
  const H = host();
  H.step(0.2);
  ok(H.log.toast.some((x) => x.key === 'kaugummi' && x.text === '🍬 Kaugummiautomat: Taste E'), 'daneben stehend: Hinweis am Rand (Taste K)');
  H.g.player.speed = 5;
  ok(!H.kg.offer(), 'fahrend: kein Angebot');
  H.g.player.speed = 0;
  H.g.tv = {};
  ok(!H.kg.offer(), 'in einer Folge BrunnenTV: kein Angebot');
  H.g.tv = null;
  ok(H.kg.press(), 'K startet die Runde');
  ok(H.kg.on && H.log.hold === 1, 'in der Runde steht der Wagen (world.hold)');
  // (in der Runde bietet der Automat keine zweite an, und K gehört der laufenden: press() nimmt die Taste, pressInRun.
  // Hier stand `!H.kg.press() === false` – dasselbe, nur verdreht; Audit 9, JM1)
  ok(!H.kg.offer() && H.kg.press() === true, 'in der Runde: kein zweites Angebot, K gehört der laufenden Runde');
  H.step(60);
  ok(!H.kg.on && H.log.release === 1, 'nach der Runde darf der Wagen weiter');
  const R = H.kg.stats;
  ok(R.runden === 1 && R.ziehungen > 0, `Runde gezählt: ${JSON.stringify(R)}`);
  ok(H.log.money.length === 1 && H.log.money[0].label === 'Kaugummiautomat' && Math.abs(H.log.money[0].v + R.ausgaben) < 1e-9, `Abrechnung am Rand: ${JSON.stringify(H.log.money)} · ${R.ausgaben}`);
  ok(Math.abs(H.g.money - 10 + R.ausgaben) < 1e-9 && Math.abs(H.g.breakdown.Kaugummiautomat + R.ausgaben) < 1e-9, `jede Ziehung kostet aus der Kasse: ${H.g.money} · ${JSON.stringify(H.g.breakdown)}`);
  ok(H.log.cheer.includes('kaugummi'), 'der Chat freut sich über die Runde');
  // dieselbe Wette nie zweimal hintereinander
  const first = H.kg.lastNr;
  H.kg.done = new WeakSet();
  ok(H.kg.press() && H.kg.run.w.nr !== first, 'nächste Runde: eine andere Wette');
}
{
  // jede Wette: Ausgang steht fest, Kosten passen zur Zahl der Ziehungen
  for (const w of KG_WETTEN) {
    if (w.mash) continue;
    const H = runde(w.nr);
    H.kg.press();
    H.step(90);
    const pulls = H.kg.stats.ziehungen;
    ok(!H.kg.on, `Wette ${w.nr}: Runde endet`);
    ok(pulls >= 1 && pulls <= w.n, `Wette ${w.nr}: ${pulls} Ziehungen (höchstens ${w.n})`);
    ok(Math.abs(H.kg.stats.ausgaben - pulls * KAMMER[w.kammer].preis) < 1e-9, `Wette ${w.nr}: ${pulls} × ${KAMMER[w.kammer].preis} € = ${H.kg.stats.ausgaben}`);
    ok(H.log.donate.length === 0, `Wette ${w.nr}: ohne Hupe keine Spende`);
  }
  // Wette 1 ist nach einer Ziehung entschieden
  const H = runde(1);
  H.kg.press();
  H.step(20);
  ok(H.kg.stats.ziehungen === 1, `Wette 1: genau eine Ziehung (${H.kg.stats.ziehungen})`);
}
{
  // K macht schneller
  const slow = runde(4);
  slow.kg.press();
  slow.step(KG.aus + KG.angebot + 8);
  const fast = runde(4);
  fast.kg.press();
  fast.step(KG.aus + KG.angebot + 8, (t) => Math.round(t * 30) % 9 === 0);
  ok(fast.kg.run === null || fast.kg.run.z.n > (slow.kg.run ? slow.kg.run.z.n : 99), `mit K schneller: ${fast.kg.run?.z.n} gegen ${slow.kg.run?.z.n}`);
}

// --- 3. Wette mit der Hupe ------------------------------------------------------------------------------------------------
{
  // Alsfeld, Wette 2 an der kaputten rechten Säule: Der Scambetrug kommt sicher – Mini Adam gewinnt
  const H = runde(2, { name: 'Alsfeld' });
  H.kg.press();
  H.step(KG.aus + 0.2);
  ok(H.kg.run.phase === 'angebot', 'nach dem Aussteigen steht das Angebot am Rand');
  ok(H.log.toast.some((x) => x.key === 'kaugummiWette' && /Hupen \(Leertaste\)/.test(x.text) && x.text.includes(KG_WETTEN[1].frage)), 'Angebot nennt die Wiki-Frage und die Hupe');
  ok(H.kg.horn(), 'Hupe nimmt die Wette an');
  ok(H.kg.run.accepted && H.kg.run.phase === 'ziehen', 'Wette gilt, es wird gezogen');
  ok(H.kg.run.col === ECHT.Alsfeld.defekt, 'Alsfeld: gezogen wird an der kaputten Säule');
  H.step(20);
  ok(H.kg.stats.scam >= 1 && H.kg.stats.ziehungen === 1, `Alsfeld: die rechte Säule gibt nichts (${H.kg.stats.scam} Scambetrug)`);
  ok(H.log.donate.length === 1 && H.log.donate[0].v === H.log.donate[0].v && H.log.donate[0].o.label === 'Wetten', `gewonnen: der Wettende zahlt als Spende ${JSON.stringify(H.log.donate)}`);
  ok(H.log.chat.some((c) => KG_TEXT.scamDefekt.includes(c.text)), 'der Chat kennt die kaputte Säule aus Alsfeld');
  ok(H.log.chat.some((c) => KG_TEXT.echt.alsfeld.includes(c.text)), 'der Chat erkennt den echten Automaten');
  ok(H.log.cheer.includes('scambetrug') && H.log.cheer.includes('wetteGewonnen'), 'Scambetrug und Gewinn bewegen den Chat');
}
{
  // auf dem Handy steht die Wette kurz da: Betrag, die Frage wie vorgelesen, die Hupe, ohne den Namen. Der ganze Satz lag
  // in 667 × 325 auf Mini Adams Augen (23.12.2026; am Bild misst es die Klick-Probe, vorDenAugen)
  for (const w of KG_WETTEN) {
    const H = runde(w.nr);
    H.g.touchUI = true;
    H.kg.press();
    H.step(KG.aus + 0.2);
    const text = H.log.toast.find((x) => x.key === 'kaugummiWette')?.text || '';
    ok(text.includes(` ${fmtEuro(H.kg.run.stake)}: ${w.sag} `) && text.includes('Hupen (Leertaste)') && !text.includes(H.kg.run.name), `Wette ${w.nr} auf dem Handy: „${text}“`);
  }
}
{
  // verloren: kein eigenes Geld außer den Ziehungen
  const H = runde(6, { name: 'Alsfeld' }); // gelbe Glibber aus der kaputten Säule: unmöglich
  H.kg.press();
  H.step(KG.aus + 0.2);
  H.kg.horn();
  H.step(60);
  // (der Eigentümer, 24.12.2026: Bei Automaten-TV ist die Stimmung so hoch wie bei BrunnenTV, auch wenn die Wette verloren ist)
  ok(H.log.donate.length === 0 && H.log.cheer.filter((k) => k === 'kaugummi').length === 1 && !H.log.cheer.includes('wetteVerloren'), `verloren: keine Spende, der Chat freut sich trotzdem (${H.log.cheer})`);
  ok(Math.abs(H.g.money - 10 + H.kg.stats.ausgaben) < 1e-9, 'verloren: nur die Ziehungen kosten');
  ok(H.kg.stats.ziehungen === 9, `Wette 6 steht nach 9 Ziehungen ohne Gelb fest (${H.kg.stats.ziehungen})`);
}
{
  // Einsatz nach Chance; „Ja“-Chancen der Wetten wie im echten Stream klein (alle sechs gingen auf „Nein“ aus)
  for (const w of KG_WETTEN) {
    const p = chanceJa(w);
    ok(p >= 0 && p <= 1, `Chance Wette ${w.nr}: ${p}`);
  }
  ok(chanceJa(KG_WETTEN[0]) > 0.15 && chanceJa(KG_WETTEN[0]) < 0.35, `Wette 1 (rot): ${chanceJa(KG_WETTEN[0])}`);
  ok(EINSATZ.every(([q, e], i) => i === 0 || (q > EINSATZ[i - 1][0] && e < EINSATZ[i - 1][1])), 'je unwahrscheinlicher, desto höher der Einsatz');
}

// --- 4. Geschicklichkeitsspiel ----------------------------------------------------------------------------------------------
{
  const w5 = KG_WETTEN.find((w) => w.mash);
  ok(w5.nr === 5 && w5.secs < 180 && w5.n === 30, 'Wette 5: 30 Kaugummis, kürzere Frist als die drei Minuten');
  // ohne K zieht Mini Adam selbst, aber gemächlich: Die Frist läuft ab, ohne dass er es schafft (17.12.2026: vorher
  // wartete die Runde ohne K für immer)
  // (über zwölf Saaten: Ein Scambetrug beendet auch diese Runde vorher, in 58 von 400 Runden schon vor der zehnten
  // Ziehung; mit einer Saat hing es am Zufall des Automaten, 22.12.2026)
  let ohneK = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const O = runde(5, { name: 'Gifhorn', money: 50, seed });
    O.kg.press();
    O.step(KG.aus + 0.2);
    O.kg.horn();
    O.step(w5.secs + 4);
    const { ziehungen, scam } = O.kg.stats;
    if (!scam) ohneK++;
    ok((scam || ziehungen >= 10) && ziehungen < 30 && O.kg.run?.ergebnis !== 'ja', `ohne K, Saat ${seed}: ${ziehungen} Ziehungen, ${scam} Scambetrug, nicht geschafft`);
    ok(O.log.toast.some((x) => /Schnell! Jedes E/.test(x.text)), 'Geschicklichkeitsspiel: der Rand sagt nicht, dass E zu drücken ist');
  }
  ok(ohneK >= 1, 'ohne K: jede Runde endet mit einem Scambetrug (der Fall prüft die Frist nicht)');
  // K in schnellem Takt: Mini Adam schafft alle 30 in der Frist – außer ein Scambetrug beendet die Runde vorher (einer von
  // 25, also trifft es rund zwei von fünf Runden). Bis 22.12.2026 prüfte das eine einzige Runde auf 20 Ziehungen; mit der
  // Verschiebung 5 kam der Scambetrug nach 18 (Rüttel-Probe).
  let ohneScam = 0;
  let mitScam = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const H = runde(5, { name: 'Gifhorn', seed });
    H.kg.press();
    H.step(KG.aus + 0.2);
    H.kg.horn();
    H.step(w5.secs + 4, (t) => Math.round(t * 30) % 5 === 0);
    const { ziehungen, scam, gewonnen } = H.kg.stats;
    if (scam) mitScam++;
    else ohneScam++;
    ok(scam ? ziehungen <= 30 && !gewonnen : ziehungen === 30 && gewonnen === 1, `geschickt gedrückt, Saat ${seed}: ${ziehungen} Ziehungen, ${scam} Scambetrug, ${gewonnen ? 'gewonnen' : 'verloren'}`);
    ok(!H.kg.run || H.kg.run.phase !== 'ziehen', `Saat ${seed}: Die Frist beendet das Ziehen nicht`);
  }
  ok(ohneScam >= 4 && mitScam >= 2, `geschickt gedrückt: ${ohneScam} Runden ohne Scambetrug, ${mitScam} mit (der Fall prüft nichts)`);
  // langsam gedrückt: zu wenige
  for (let seed = 1; seed <= 12; seed++) {
    const L = runde(5, { name: 'Gifhorn', seed });
    L.kg.press();
    L.step(KG.aus + KG.angebot + 0.2);
    L.step(w5.secs + 3, (t) => Math.round(t * 30) % 45 === 0);
    ok(L.kg.stats.ziehungen < 30 && L.log.toast.some((x) => /\d Ziehung/.test(x.text)), `langsam, Saat ${seed}: ${L.kg.stats.ziehungen} Ziehungen, Abrechnung am Rand`);
  }
}

// --- 4b. Es passiert immer etwas (der Besitzer, 17.12.2026: „Automaten TV läuft ziemlich lange, ohne, dass etwas
// passiert“) ------------------------------------------------------------------------------------------------------------
// Ohne jede Taste (kein K, keine Hupe), über viele Saaten und jede Wette: Die Runde endet, das Warten bis zur ersten
// Münze bleibt kurz, zwischen zwei Ziehungen steht nichts still, und auch die längste Wette ist bald durch.
const STILL = { bisMuenze: 5.5, luecke: 0.3, runde: 30 };
{
  for (const w of KG_WETTEN) {
    let langste = 0;
    let erste = 0;
    let gap = 0;
    let offen = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const H = runde(w.nr, { seed, money: 50 });
      H.kg.press();
      let t = 0;
      let last = null;
      let ende = null;
      for (let i = 0; i < 120 * 30 && H.kg.on; i++) {
        H.step(1 / 30);
        t += 1 / 30;
        const R = H.kg.run;
        if (!R) break;
        if (R.cur && last === null) erste = Math.max(erste, t);
        if (R.phase === 'ziehen') {
          if (R.cur) last = t;
          else if (last !== null) gap = Math.max(gap, t - last);
        }
        if (R.phase === 'fertig' && ende === null) ende = t;
      }
      if (H.kg.on) offen++;
      langste = Math.max(langste, ende ?? Infinity);
    }
    ok(offen === 0, `Wette ${w.nr} ohne Taste: ${offen} von 25 Runden enden nie`);
    ok(erste <= STILL.bisMuenze, `Wette ${w.nr}: erst nach ${erste.toFixed(1)} s die erste Münze (höchstens ${STILL.bisMuenze} s)`);
    ok(gap <= STILL.luecke, `Wette ${w.nr}: ${gap.toFixed(2)} s Stillstand zwischen zwei Ziehungen`);
    ok(langste <= STILL.runde, `Wette ${w.nr}: Runde dauert bis ${langste.toFixed(1)} s bis zum Ausgang (höchstens ${STILL.runde} s)`);
  }
}

// --- 5. Im Minus zu ---------------------------------------------------------------------------------------------------------
{
  const H = host({ wallet: -3, money: 0 });
  ok(H.kg.press() === true && !H.kg.on, 'im Minus: K tut nichts außer dem Hinweis');
  ok(H.log.toast.some((x) => x.text === KG_TEXT.zu), 'im Minus: „Kein Kleingeld“ am Rand');
  ok(H.log.hold === 0 && H.g.money === 0, 'im Minus: der Wagen fährt weiter, nichts gebucht');
  const M = host({ wallet: -30, money: 25 });
  ok(M.kg.press() && !M.kg.on, 'Spenden, die das Minus nicht ausgleichen: weiter zu');
  const P = host({ wallet: 0, money: 4 });
  ok(P.kg.press() && P.kg.on, 'mit Spenden in der Kasse geht es');
  // Reicht das Geld für irgendeine Wette hier, geht die Runde los, und zwar mit einer, die es bezahlen kann: Der Tipp
  // vorweg kommt ja schon, wenn es für die billigste reicht. (Bis 22.12.2026 fiel das Los auch auf eine zu teure –
  // „Kein Kleingeld“, der Automat war erledigt. Rüttel-Probe, Verschiebung 5: 4 € und die Wette für 6 €.)
  for (const name of Object.keys(echt)) {
    const preise = host({ name }).kg.wettenFor(echt[name].a).map((w) => Kaugummi.kosten(w)).sort((x, y) => x - y);
    let zuTeuer = 0;
    for (const money of [...new Set([...preise, preise.at(-1) + 5])]) {
      for (let seed = 1; seed <= 20; seed++) {
        const H = host({ name, money, seed });
        H.kg.press();
        ok(H.kg.on && Kaugummi.kosten(H.kg.run.w) <= money, `${name}, ${money} € in der Kasse (Wetten ab ${preise[0]} €), Saat ${seed}: ${H.kg.on ? `Wette für ${Kaugummi.kosten(H.kg.run.w)} €` : JSON.stringify(H.log.toast.at(-1)?.text)}`);
        if (preise.at(-1) > money) zuTeuer++;
      }
    }
    ok(zuTeuer >= 20, `${name}: keine Wette je zu teuer (der Fall prüft nichts)`);
    const L = host({ name, money: Math.round((preise[0] - 0.05) * 100) / 100 });
    ok(L.kg.press() === true && !L.kg.on && L.log.toast.at(-1)?.text === KG_TEXT.kleingeld, `${name}, zu wenig für jede Wette: ${JSON.stringify(L.log.toast.at(-1)?.text)}`);
  }
  // Der Satz am Rand passt zum Konto (Audit 11 R8-C1, M3 aus Runde 7): „Im Minus …“ nur, wenn Guthaben samt Kasse im
  // Minus stehen; im Plus, aber unter den Kosten der gewürfelten Wette, nur „Kein Kleingeld“. Jede Wette, jede Lage.
  for (const w of KG_WETTEN) {
    const cost = Kaugummi.kosten(w);
    // (1 + 2 + 13,37 € sind 16,369999…: das Konto auf den Cent, wie es das HUD zeigt – Audit 11 R10-G1)
    const krumm = 1 + 2 + 13.37;
    for (const [wallet, money] of [[-3, 0], [-0.01, 0], [-30, 25], [0, 0], [0, cost / 2], [cost - 0.1, 0], [2, cost - 2.01], [-16.37, krumm], [-16.37, krumm + 0.1]]) {
      const H = runde(w.nr, { wallet, money });
      const konto = Math.round((wallet + money) * 100) / 100;
      if (konto >= cost) continue;
      ok(H.kg.press() === true && !H.kg.on && H.log.hold === 0 && H.g.money === money, `Wette ${w.nr}, Konto ${konto}: zu, nichts gebucht`);
      const t = H.log.toast.filter((x) => x.key === 'kaugummi').map((x) => x.text);
      const minus = t.some((x) => /Minus/.test(x));
      ok(t.length === 1 && t[0].startsWith('🍬 Kein Kleingeld'), `Wette ${w.nr}, Konto ${konto}: Rand ${JSON.stringify(t)}`);
      ok(minus === konto < 0, `Wette ${w.nr}, Konto ${konto} (Kosten ${cost}): Rand sagt ${JSON.stringify(t)}`);
    }
    // genau die Kosten im HUD, die Summe aber knapp darunter: Die Runde geht los
    const E = runde(w.nr, { wallet: Math.round((cost - 16.37) * 100) / 100, money: krumm });
    ok(E.kg.press() && E.kg.on, `Wette ${w.nr}: Konto genau ${cost} € (ungerundet ${E.g.save.wallet + krumm}), die Runde geht nicht los`);
  }
}

// --- 6. Heft und Zufall ----------------------------------------------------------------------------------------------------
{
  const H = runde(4);
  H.g.save = { wallet: 0 };
  H.kg.press();
  H.step(90);
  const h = heftOf(H.g.save);
  ok(h.z === H.kg.stats.ziehungen && h.r === 1 && h.s === H.kg.stats.scam, `Heft zählt: ${JSON.stringify(h)}`);
  ok(h.o['Borken (Hessen)'] === h.z, 'Heft: Ziehungen je Ort');
  const back = cleanHeft(JSON.parse(JSON.stringify(h)));
  ok(JSON.stringify(back) === JSON.stringify(h), 'Heft übersteht Speichern und Laden');
  const c = heftCounts(back);
  ok(c.automaten === orte.length && c.benutzt === 1 && c.sorten > 0 && c.sorten <= c.alle, `Heft-Zahlen: ${JSON.stringify(c)}`);
  const bad = cleanHeft({ z: 'x', s: -2, f: { 'bunt:rot': 3, x: 'y' }, o: [1, 2] });
  ok(bad.z === 0 && bad.s === 0 && bad.f['bunt:rot'] === 3 && !('x' in bad.f) && Object.keys(bad.o).length === 0, `Heft: Unsinn fällt weg ${JSON.stringify(bad)}`);
  ok(JSON.stringify(cleanHeft(null)) === JSON.stringify({ z: 0, s: 0, r: 0, w: 0, d: 0, f: {}, o: {} }), 'leeres Heft');
  ok(dingName('bunt', 'rot') === 'roter Kaugummi' && dingName('glibber', 'gelb') === 'gelbes Glibber-Spielzeug' && dingName('spielzeug', 'flummi') === 'Flummi', 'Namen der Dinge');
  // jedes Ding jeder Kammer, wie es im Heft beim Darüberfahren heißt (Code-Audit 11 R50-K1, 20.12.2026: „orangeer
  // Kaugummi“, „rosaer Kaugummi“, „lilaes Glibber-Spielzeug“ – die Endung hing auch an Farben auf -e und an den
  // unveränderlichen auf -a). Die ganze Klasse: alle Kammern, alle Farben, gegen die Grammatik der Farbwörter.
  const DINGE = {
    'bunt:rot': 'roter Kaugummi', 'bunt:weiss': 'weißer Kaugummi', 'bunt:gelb': 'gelber Kaugummi', 'bunt:gruen': 'grüner Kaugummi',
    'bunt:blau': 'blauer Kaugummi', 'bunt:orange': 'oranger Kaugummi', 'bunt:rosa': 'rosa Kaugummi',
    'glibber:gelb': 'gelbes Glibber-Spielzeug', 'glibber:gruen': 'grünes Glibber-Spielzeug', 'glibber:rot': 'rotes Glibber-Spielzeug',
    'glibber:blau': 'blaues Glibber-Spielzeug', 'glibber:lila': 'lila Glibber-Spielzeug',
  };
  for (const [k, K] of Object.entries(KAMMER)) {
    for (const f of Object.keys(K.farben)) {
      const name = dingName(k, f);
      ok(!/(?:e|a)e[rs]? /.test(name) && (!DINGE[k + ':' + f] || DINGE[k + ':' + f] === name), `Name im Heft: ${k}:${f} heißt „${name}“${DINGE[k + ':' + f] ? ` statt „${DINGE[k + ':' + f]}“` : ''}`);
    }
  }
  // gleiche Saat, gleiche Runde
  const A = runde(4, { seed: 11 });
  const B = runde(4, { seed: 11 });
  A.kg.press();
  B.kg.press();
  A.step(60);
  B.step(60);
  ok(JSON.stringify(A.kg.stats) === JSON.stringify(B.kg.stats) && A.log.chat.map((c) => c.text).join() === B.log.chat.map((c) => c.text).join(), 'gleiche Saat: gleiche Runde');
}

// --- 7. Im Spiel ------------------------------------------------------------------------------------------------------------
{
  ok(FINES.includes('Kaugummiautomat'), 'Rechnung: Posten „Kaugummiautomat“ bei den Ausgaben');
  ok(CHEER.kaugummi && CHEER.scambetrug, 'Stimmung: Kaugummi und Scambetrug');
  ok(ACTIONS.KeyK === 'kaugummi', 'Taste K');
  ok(TOUCH_BUTTONS.some((b) => b.action === 'aktion') && AKTIONEN.kaugummi.label === 'Kaugummi ziehen', 'Touch-Knopf „Kaugummi ziehen“');
  const S = makeStream({ seed: 3 });
  const g = S.game;
  ok(g.kaugummi instanceof Kaugummi && g.automat === null, 'das Spiel hat die Automaten');
  S.step(20);
  // eine Runde mitten im Stream (Wagen in Borken (Hessen) angehalten)
  const { sec, a } = echt['Borken (Hessen)'];
  g.world.hold = () => {};
  // (stand noch ein Wettangebot, verfällt es still, sobald die Runde beginnt: „Annehmen: Hupen“ gälte jetzt dem Automaten.
  // Code-Audit 11 R78-A23, 24.12.2026: Es blieb stehen, und die Hupe tat nichts)
  g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
  const weg = [];
  const drop = g.ui.dropKey;
  g.ui.dropKey = (k) => (weg.push(k), drop?.call(g.ui, k));
  const nZeilen = S.log.chat.length;
  g.wetten.update(0);
  const steht = !!g.wetten.offer;
  g.kaugummi.start({ a, sec });
  // (der Würfel, ob der Chat über ein verfallenes Angebot spottet, fällt hier immer auf Ja)
  const { rnd } = g.wetten;
  g.wetten.rnd = () => 0;
  g.wetten.update(0);
  g.wetten.rnd = rnd;
  ok(steht && !g.wetten.offer && weg.includes('wette') && !S.log.chat.slice(nZeilen).some((x) => WETTEN_LINES.feige.includes(x.text)), `Wettangebot beim Beginn der Runde am Automaten: vorher ${steht ? 'da' : 'weg'}, jetzt ${g.wetten.offer ? 'da' : 'weg'}, vom Rand genommen: ${weg.join(', ') || 'nichts'}`);
  g.ui.dropKey = drop;
  ok(g.automat && g.automat.a === a, 'Game.automat: die laufende Runde');
  ok(!g.wetten.quiet() && !g.akku.chargeOffer(), 'in der Runde: keine Spontan-Wette, kein Ladeangebot');
  g.honk();
  ok(g.automat.accepted || g.automat.phase === 'aus', 'die Hupe gehört in der Runde dem Automaten');
  g.end('quit');
  ok(g.over.kaugummi && g.over.kaugummi.runden === 1, `Abspann: ${JSON.stringify(g.over.kaugummi)}`);
  ok(/kaugummi: input\.take\('kaugummi'\)/.test(src('main.js')), 'main.js reicht Taste K ans Spiel');
}
// --- 7c. Die Hinweise am Rand nennen die Taste des Geräts (Code-Audit 11 R40-E1, 20.12.2026: „🍬 Kaugummiautomat:
// Taste K“, „daneben anhalten, dann K“ und „Jedes K eine Ziehung“ standen fest da – auch am Gamepad, das kein K hat
// (dort zieht RB, der Knopf für BrunnenTV, game.js update), und auf Dvorak, wo die Taste K „T“ heißt).
// Jeder Hinweis, der eine Taste nennt, nennt eine, die am Gerät des Spielers die Runde startet bzw. zieht.
{
  const DVORAK = { KeyE: '.', KeyK: 't', KeyB: 'x', KeyL: 'n' };
  const kappen = (device) =>
    device === 'gamepad'
      ? Object.keys(PAD_BUTTONS).filter((i) => PAD_BUTTONS[i] === 'aktion').map((i) => padName(+i))
      : Object.keys(ACTIONS).filter((c) => ACTIONS[c] === 'aktion').map(keyName);
  for (const [lay, L] of [['US', null], ['Dvorak', DVORAK]]) {
    setKeyLayout(L && new Map(Object.entries(L)));
    for (const device of [undefined, 'keyboard', 'gamepad']) {
      const wo = `${lay}, ${device || 'ohne Gerät'}`;
      const namen = kappen(device);
      const wort = device === 'gamepad' ? 'Knopf' : 'Taste';
      // daneben stehend
      const H = host({ device });
      H.step(0.2);
      const hier = H.log.toast.find((x) => x.key === 'kaugummi');
      ok(hier && namen.some((k) => hier.text === `🍬 Kaugummiautomat: ${wort} ${k}`), `${wo}: Hinweis daneben „${hier && hier.text}“ (erwartet ${wort} ${namen.join('/')})`);
      // der Tipp vorweg
      const A = anfahrt({ device });
      A.fahr(8.5);
      const vorn = A.log.toast.find((x) => x.key === 'kaugummi' && /daneben anhalten/.test(x.text));
      ok(vorn && namen.some((k) => vorn.text.endsWith(`daneben anhalten, dann ${k}`)), `${wo}: Tipp vorweg „${vorn && vorn.text}“ (erwartet … dann ${namen.join('/')})`);
      // das Geschicklichkeitsspiel
      const O = runde(5, { name: 'Gifhorn', money: 50, device });
      O.kg.press();
      O.step(KG.aus + 0.2);
      O.kg.horn();
      O.step(1);
      const mash = O.log.toast.find((x) => /Schnell! Jedes /.test(x.text));
      ok(mash && namen.some((k) => mash.text.includes(`Jedes ${k} eine Ziehung`)), `${wo}: Geschicklichkeitsspiel „${mash && mash.text}“ (erwartet Jedes ${namen.join('/')})`);
    }
  }
  setKeyLayout(null);
}
// --- 7a. Automaten-TV (Graz 14.09.2017): bei der ersten Runde manchmal, in Herrn Schönnbruns Stimme, nie zweimal --------
{
  ok(AUTOMATEN_TV.text === 'Schöner Automat. Automaten-TV?', 'Automaten-TV nicht im Wortlaut aus Graz');
  ok(src('game/kaugummi.js').includes('https://youtu.be/8L9Rw61VUUk?t=5108'), 'Quelle für Automaten-TV fehlt');
  // wie oft: am nachgebauten Automaten gezählt (acht Streams reichten für die Quote nicht – mit einer von 40
  // Verschiebungen lägen sie außerhalb von 2 bis 7)
  let quote = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const H = host({ seed });
    H.kg.press();
    H.step(REDE.auf + 0.2);
    quote += (H.kg.stats.automatenTV || 0) / 400;
  }
  ok(Math.abs(quote - AUTOMATEN_TV.chance) < 0.12, `Automaten-TV in ${(100 * quote).toFixed(0)} % der ersten Runden (gewollt ${100 * AUTOMATEN_TV.chance} %)`);
  // im Stream: zwei Runden, einmal sicher (hier beide Male gewürfelt, was in der ersten kommt), einmal nie
  const { chance } = AUTOMATEN_TV;
  let mit = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    AUTOMATEN_TV.chance = seed <= 4 ? 1 : 0;
    const S = makeStream({ seed });
    const g = S.game;
    const rand = [];
    const adam = g.ui.adam.bind(g.ui);
    g.ui.adam = (text, dur, name) => (rand.push({ text, name }), adam(text, dur, name));
    S.step(20);
    g.world.hold = () => {};
    for (let k = 0; k < 2; k++) {
      const { sec, a } = echt[k ? 'Gifhorn' : 'Borken (Hessen)'];
      g.kaugummi.done = new WeakSet();
      g.kaugummi.start({ a, sec });
      for (let t = 0; t < 120 && g.automat; t += 0.5) {
        if (g.automat.phase === 'angebot') g.honk();
        S.step(0.5);
      }
    }
    const said = S.log.say.filter((x) => x.text === AUTOMATEN_TV.text);
    ok(said.length === (seed <= 4 ? 1 : 0), `Saat ${seed}: Automaten-TV ${said.length}-mal in zwei Runden (Chance ${AUTOMATEN_TV.chance})`);
    ok(said.every((x) => x.voice === 'schoennbrun' && x.at), `Saat ${seed}: Automaten-TV nicht in Herrn Schönnbruns Stimme`);
    if (said.length) {
      mit++;
      ok(rand.some((r) => r.text === AUTOMATEN_TV.text && r.name === 'Herr Schönnbrun'), `Saat ${seed}: Automaten-TV nicht am Rand mit seinem Namen`);
      ok(S.log.chat.some((c) => c.t > said[0].t && AUTOMATEN_TV.chat.includes(c.text)), `Saat ${seed}: der Chat antwortet nicht auf Automaten-TV`);
    }
  }
  AUTOMATEN_TV.chance = chance;
  console.log(`  Automaten-TV in ${(100 * quote).toFixed(0)} % der ersten Runden; im Stream ${mit} von 4, je einmal`);
}
// --- 7a2. Automaten-TV hinter einem Satz (Code-Audit 11 R28-S2): Spricht beim Beginn der Runde noch eine Durchsage,
// sagt Herr Schönnbrun seinen Satz danach – Untertitel und Antwort des Chats kommen mit ihm, nicht beim Einreihen.
// Echte Sprachausgabe auf der Spielzeit.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((x, y) => x.at - y.at || x.id - y.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  let mit = 0;
  // (gebaut: In jeder dieser Runden kommt Automaten-TV – mit der Verschiebung 5 würfelten es nur eine von vieren)
  const { chance } = AUTOMATEN_TV;
  AUTOMATEN_TV.chance = 1;
  try {
    for (const seed of [1, 2, 3, 12]) {
      timers = [];
      const S = makeStream({ seed });
      const g = S.game;
      uhr = g;
      const sp = new Speech();
      g.speech = sp;
      let zeile = null;
      const adam = g.ui.adam.bind(g.ui);
      g.ui.adam = (text, dur, name) => (text === AUTOMATEN_TV.text && !zeile && (zeile = { t: g.t, dur }), adam(text, dur, name));
      let antwort = null;
      const chat = g.ui.chat.bind(g.ui);
      g.ui.chat = (m) => (AUTOMATEN_TV.chat.includes(m.text) && antwort === null && (antwort = g.t), chat(m));
      let start = null;
      const say = sp.say.bind(sp);
      sp.say = (text, v, o = {}) => say(text, v, { ...o, onStart: (d, x) => (text === AUTOMATEN_TV.text && start === null && (start = g.t), o.onStart?.(d, x)) });
      const lauf = (sek) => {
        for (let i = 0; i < Math.round(sek / S.DT); i++) {
          S.step(S.DT);
          drain();
        }
      };
      lauf(20);
      while (sp.busy || sp.queue.length || sp.satzPause) lauf(0.5);
      g.world.hold = () => {};
      sp.say('Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.', 'kassandra', { ds: true });
      lauf(0.5);
      const { sec, a } = echt.Gifhorn;
      g.kaugummi.done = new WeakSet();
      g.kaugummi.start({ a, sec });
      for (let t = 0; t < 40 && g.automat; t += 0.5) {
        if (g.automat.phase === 'angebot') g.honk();
        lauf(0.5);
      }
      lauf(5);
      if (!zeile && start === null) continue;
      mit++;
      ok(start !== null && zeile && Math.abs(zeile.t - start) < 0.05, `Saat ${seed}: Automaten-TV – Untertitel ab ${zeile?.t.toFixed(1)} s, gesprochen ab ${start?.toFixed(1)} s`);
      ok(antwort !== null && start !== null && antwort > start, `Saat ${seed}: Automaten-TV – der Chat antwortet (${antwort?.toFixed(1)} s) vor dem Satz (${start?.toFixed(1)} s)`);
      sp.stopAll();
    }
  } finally {
    AUTOMATEN_TV.chance = chance;
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(mit === 4, `Automaten-TV hinter einem Satz: nur ${mit} von 4 Lagen`);
}
// --- 7b. Finden: Tipp vorweg (Chat, Sprachstudio, Rand), Zeichen im Navi und auf der Karte; anhalten muss der Spieler
// selbst (Besitzer, 14.12.2026: „Am Kaugummi-Automaten soll nicht automatisch gebremst werden.“)
/** Ein Wagen fährt mit v m/s auf den Automaten zu (Start d0 Meter vor seinem Halt); bremst nur, wenn bremse(t, trip). */
function anfahrt({ name = 'Borken (Hessen)', d0 = 260, v = 13.9, wallet = 0, device } = {}) {
  const H = host({ name, wallet, device });
  const { g, a, sec } = H;
  const stopS = a.s + AUTOMAT.stop.at;
  const trip = { section: sec, s: stopS - d0, cur: { sections: [sec] } };
  g.player.speed = v;
  const L = { studio: [], welt: [] };
  g.world.trip = () => trip;
  // fragt das Spiel die Welt nach einem Halt, ist das ein Fehler: Es darf nie von selbst bremsen
  g.world.kgBrake = () => (L.welt.push('kgBrake'), true);
  g.studio = { tipp: (text) => L.studio.push(text) };
  const fahr = (secs, keys = () => false, bremse = () => false) => {
    for (let i = 0; i < secs * 30; i++) {
      const dt = 1 / 30;
      g.t += dt;
      const p = g.player;
      // der Spieler bremst selbst (2,4 m/s²) bis zum Halt am Automaten
      if (bremse(g.t, trip)) {
        const rest = Math.max(0, stopS - trip.s);
        p.speed = Math.min(p.speed, Math.sqrt(2 * 2.4 * rest));
        if (p.speed < 0.05) p.speed = 0;
      }
      trip.s += p.speed * dt;
      if (keys(g.t, trip)) H.kg.press();
      H.kg.update();
    }
  };
  return { ...H, trip, log: { ...H.log, ...L, get chat() { return H.log.chat; }, get toast() { return H.log.toast; } }, fahr, stopS };
}
{
  const A = anfahrt();
  A.fahr(8.5);
  ok(A.stopS - A.trip.s < TIPP.at + 1 && A.log.studio.length === 1, `Tipp ${TIPP.at} m vorher: Sprachstudio liest vor (${A.log.studio[0]})`);
  ok(A.log.chat.some((c) => /Siebenfach/.test(c.text)), 'Tipp im Chat (in Dillich: der Siebenfach-Automat)');
  ok(A.log.studio[0].includes(A.log.chat.find((c) => /Siebenfach/.test(c.text)).who), 'das Studio nennt, wer den Tipp schrieb');
  ok(A.log.toast.some((x) => x.key === 'kaugummi' && /in \d+ m rechts · daneben anhalten/.test(x.text)), 'am Rand: Entfernung und selbst anhalten');
  // K vorweg tut nichts: Der Wagen fährt mit seinem Tempo weiter, die Welt wird nie nach einem Halt gefragt
  let pressed = 0;
  const v0 = A.g.player.speed;
  A.fahr(20, (t, trip) => A.stopS - trip.s < 120 && pressed++ < 3);
  ok(pressed > 0 && A.log.welt.length === 0 && A.g.player.speed === v0, 'K vor dem Automaten: kein automatisches Bremsen');
  ok(!A.kg.on && A.kg.stats.runden === 0 && A.trip.s > A.stopS + 10, 'ohne eigenes Anhalten fährt der Wagen vorbei');
  ok(!A.kg.press(), 'hinter dem Automaten: K tut nichts');
  ok(A.log.studio.length === 1, 'nur ein Tipp je Automat');
}
{
  // selbst gebremst, daneben stehen geblieben: K beginnt die Runde
  const A = anfahrt();
  A.fahr(30, (t, trip) => A.g.player.speed === 0 && A.stopS - trip.s < AUTOMAT.stop.back, (t, trip) => A.stopS - trip.s < 60);
  ok(A.log.welt.length === 0, 'selbst angehalten: die Welt bremst nicht mit');
  ok(A.kg.on || A.kg.stats.runden === 1, `selbst angehalten, K: die Runde beginnt (${(A.trip.s - A.stopS).toFixed(1)} m)`);
}
{
  // im Minus kein Tipp (dort bleibt der Automat zu)
  const A = anfahrt({ wallet: -50 });
  A.g.money = 0;
  A.fahr(6);
  ok(A.log.studio.length === 0, 'im Minus: kein Tipp');
}
{
  // der Halt am Automaten ist aus der Welt verschwunden (plan.js Arrival)
  ok(!('kgBrake' in Arrival.prototype) && !/kgBrake/.test(src('main.js')) && !/kgBrake/.test(src('game/kaugummi.js')), 'kein automatischer Halt am Automaten mehr (Arrival, main.js, Spiel)');
}
{
  // Zeichen in Navi (Nahansicht) und Karte: Auf der Fahrt nach Borken (Hessen) steht der Automat als Zeichen genau
  // dort, wo die Welt ihn baut (rechts neben der Straße); wie das Navi die Zeichen malt, prüft map-test (Zeichen am
  // Straßenrand), hier nur, dass es Zeichen dieser Art malt
  const { closeScene } = await import('../src/map/roadahead.js');
  const { POI_COLOR } = await import('../src/map/symbols.js');
  // (eigener Zufall, danach wieder der alte: die Abschnitte dahinter sehen dieselbe Folge wie vorher)
  const zufall = Math.random;
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace('Borken (Hessen)');
  trip.setTarget(want);
  let sAt = trip.s;
  let hit = null;
  for (let i = 0; i < 200000 && !hit; i++) {
    sAt += 5;
    trip.update(sAt, autoTarget(trip));
    const sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start);
    const a = sec && automatOf(sec);
    if (!a || a.s - trip.s > 900) continue;
    const mk = closeScene(trip).marks.find((m) => m.type === 'kaugummi' && m.key === 'k' + sec.id);
    // quer: so weit rechts der Straßenmitte wie der Pfosten in der Welt (Mitte der Fahrstreifen wie roadahead.js MID)
    const lanes = PROFILES[sec.profile].lanes;
    hit = { mk, ahead: a.s - trip.s, rechts: a.x - lanes.reduce((m, l) => m + l.x, 0) / lanes.length };
  }
  Math.random = zufall;
  const mk = hit && hit.mk;
  const quer = mk ? mk.X - mk.Xr : NaN;
  ok(mk && Math.abs(mk.d - hit.ahead) < 0.01 && hit.rechts > 0 && Math.abs(quer - hit.rechts) < 0.01, `Navi: Automat an seinem Platz in der Nahansicht (${hit ? Math.round(hit.ahead) + ' m voraus' : 'nie in Reichweite'}${mk ? `, ${quer.toFixed(2)} m rechts der Straßenmitte, Welt ${hit.rechts.toFixed(2)} m` : ', ohne Zeichen'})`);
  ok(!!POI_COLOR.kaugummi && /POI_COLOR\[mk\.type\]/.test(src('map/navview.js')), 'Navi malt Zeichen der Art kaugummi');
  ok(/hatAutomat\(places\[i\]\)/.test(src('map/navview.js')) && /hatAutomat\(places\[i\]\)/.test(src('ui/mapscreen.js')), 'Navi und große Karte: 🍬 neben Orten mit Automat');
}
// --- 8. Kaugummi-Heft im Album -----------------------------------------------------------------------------------------------
{
  installDom();
  const { renderAlbum } = await import('../src/ui/album.js');
  const save = { album: null, kaugummi: { z: 12, s: 2, r: 2, w: 1, d: 0, f: { 'bunt:rot': 4, 'cola:braun': 6 }, o: { Alsfeld: 5, 'Borken (Hessen)': 7 } } };
  const page = node('section');
  renderAlbum(page, { save, tab: 'kaugummi' });
  const text = page.textContent;
  ok(all(page).some((n) => n.dataset.value === 'kaugummi' && n.attrs['aria-pressed'] === 'true'), 'Album: Reiter „Kaugummi-Heft“ gewählt');
  ok(text.includes('12 Ziehungen') && text.includes('2 Scambetrüge') && text.includes('1 Wette gewonnen'), 'Heft: Zähler');
  ok(text.includes('rot ×4') && text.includes('Cola-Kugel ×6'), 'Heft: gezogene Sorten');
  ok(text.includes('Borken (Hessen) (7)') && /Alsfeld, 12\.02\.2022/.test(text), 'Heft: Orte und echte Automaten');
  ok(text.includes('Scambetrug liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen werden kann'), 'Heft: die Definition aus dem Wiki');
  const leer = node('section');
  renderAlbum(leer, { save: {}, tab: 'kaugummi' });
  ok(leer.textContent.includes('Noch leer'), 'leeres Heft: Hinweis, wo es Automaten gibt');
}
// --- 9. Was die Runde am Rand oben sagt, steht dort auch (Code-Audit 11 R50-K2, 20.12.2026: Nahm die Hupe die Wette an,
// stellte `horn` „🤝 Wette gilt: …“ an den Rand, und gleich danach nahm `phase('ziehen')` alles mit dem Schlüssel
// 'kaugummiWette' weg – auch diese Bestätigung; sie stand kein einziges Bild). Mit dem echten HUD (ui.js toast, dropKey,
// tickNotices), jede Wette, mit und ohne Hupe, ohne K: Jeder Hinweis der Runde steht mindestens eine Sekunde, außer ein
// neuerer der Runde mit demselben Schlüssel löst ihn ab (im Geschicklichkeitsspiel „Schnell! …“) oder er wartete aufs
// Angebot (das Angebot selbst endet mit dem Ziehen). Ebenso, wenn der Automat zu bleibt (im Minus, im Plus unter den
// Kosten): R50-K3 – stand der Wagen schon mit „🍬 Kaugummiautomat: Taste E“ daneben, nahm offerHint im nächsten Bild
// alles mit dem Schlüssel 'kaugummi' weg, auch „🍬 Kein Kleingeld“, das start eben hingestellt hatte. Der Wagen steht
// darum in jedem Fall erst 1,5 s mit dem Hinweis daneben, dann kommt K.
{
  const { installHud } = await import('./lib/fakedom.mjs');
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  for (const w of KG_WETTEN) {
    for (const [hupe, wallet, money] of [[false, 0, 50], [true, 0, 50], [false, 0, 0.05], [false, -5, 0]]) {
      const H = runde(w.nr, { wallet, money });
      const hud = new UI(document.createElement('div'));
      const posted = [];
      H.g.ui.toast = (text, kind, key, parts, gilt) => {
        const n = hud.toast(text, kind, key, parts, gilt);
        posted.push({ n, text, key, at: H.g.t, shown: null, gone: null, nach: null });
        return n;
      };
      H.g.ui.dropKey = (key) => hud.dropKey(key);
      const tick = () => {
        hud.tickNotices(1 / 30);
        for (const p of posted) {
          if (p.shown === null && hud.notice === p.n) p.shown = H.g.t;
          if (p.gone === null && p.n.gone) p.gone = H.g.t;
        }
      };
      for (let i = 0; i < 45; i++) {
        H.step(1 / 30);
        tick();
      }
      H.kg.press();
      for (let i = 0; i < 90 * 30 && (H.kg.on || posted.some((p) => p.gone === null)); i++) {
        if (hupe && H.kg.run && H.kg.run.phase === 'angebot' && H.g.t - H.kg.run.phaseT > 1) H.kg.horn();
        H.step(1 / 30);
        tick();
      }
      for (const p of posted) {
        const abgeloest = posted.some((q, j) => j > posted.indexOf(p) && q.key === p.key && q.at <= (p.gone ?? Infinity));
        const angebot = p.text.startsWith('🎲 ') && p.text.includes('Annehmen');
        const stand = p.shown === null ? 0 : (p.gone ?? H.g.t) - p.shown;
        ok(stand >= 1 - 1e-6 || abgeloest || angebot, `Wette ${w.nr}${hupe ? ' mit Hupe' : ''}, Konto ${wallet + money}: „${p.text.slice(0, 60)}“ stand ${stand.toFixed(2)} s am Rand`);
      }
      if (wallet + money < Kaugummi.kosten(w)) ok(posted.some((p) => p.text.startsWith('🍬 Kein Kleingeld')), `Wette ${w.nr}, Konto ${wallet + money}: „Kein Kleingeld“ gesagt`);
    }
  }
}
// Bietet der Chat gerade, wenn das Angebot beginnt, steht die Wette trotzdem am Rand, bis gezogen wird. (Code-Audit 11
// R72-A1, 23.12.2026, gefunden vom Grafik-Thread an einer roten Klick-Probe und von Codex genauso nachgestellt: Kamen ein
// Gebot und ein Bieter-Chaos kurz davor, war sie bei allen sechs Wetten in keinem Bild des Angebots zu sehen.) Ohne Stimmen
// dauert es am kürzesten: KG.angebot Sekunden.
{
  const { UI } = await import('../src/ui/ui.js');
  for (const w of KG_WETTEN) {
    for (const touchUI of [false, true]) {
      const H = runde(w.nr, { money: 50 });
      H.g.touchUI = touchUI;
      const hud = new UI(document.createElement('div'));
      H.g.ui.toast = (...a) => hud.toast(...a);
      H.g.ui.dropKey = (key) => hud.dropKey(key);
      H.kg.press();
      let [angebot, zuSehen, danach] = [0, 0, 0];
      for (let i = 1; H.kg.run && H.kg.run.phase !== 'ziehen' && i < 30 * 30; i++) {
        if (i === 34) {
          hud.toast('🔨 kröte_mampft bietet 10 € → Fulda', 'info', 'auktion');
          hud.toast('🤑 Bieter-Chaos im Chat: Jeder legt einen Zehner drauf!', 'info');
        }
        H.step(1 / 30);
        hud.tickNotices(1 / 30);
        if (H.kg.run?.phase !== 'angebot') continue;
        angebot++;
        if (hud.notice?.text.startsWith('🎲 ')) zuSehen++;
        else if (zuSehen) danach++;
      }
      ok(angebot >= KG.angebot * 30 - 2 && zuSehen >= (KG.angebot - 1.4) * 30 && !danach, `Wette ${w.nr}${touchUI ? ', Handy' : ''}: Der Chat bietet, sie steht in ${zuSehen} von ${angebot} Bildern des Angebots am Rand (danach ${danach} Bilder weg)`);
    }
  }
}
// alle Texte haben Bezug: Datum oder Ort der echten Streams stehen dabei
ok(KG_TEXT.echt.gifhorn.some((t) => t.includes('06.02.2022')) && KG_TEXT.echt.dillich.some((t) => /Sieben/.test(t)), 'Chat kennt die echten Automaten');
ok(KG_WETTEN.length === 6 && KG_WETTEN.every((w, i) => w.nr === i + 1), 'die sechs Wetten vom 24.03.2022');

console.log(`kaugummi-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
