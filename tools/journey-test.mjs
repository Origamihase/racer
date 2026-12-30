// Prüft die Reise der XXL-Welt als Ganzes, ohne Grafik: das echte Spiel (Game: Bieterregeln, WorldNavi, BrunnenTV) mit
// der echten Stream-Kasse (economy.js), der echten Fahrt über die Karte (Trip), dem Halt am Brunnen (Arrival), dem Navi
// des Mittelbildschirms (NavModel) und der Fahrphysik (Player) – in simulierten Streams mit drei Fahrertypen:
// node tools/journey-test.mjs [Stunden je Stream, Standard 3] [log: jedes Gebot und jede Ankunft ausgeben, sonst -]
//   [erste Runden je Fahrer, Standard 60]
// - Kein Hänger: Der Wagen kommt voran, nach jeder Ankunft beginnt eine neue Runde, jede BrunnenTV-Folge endet (von
//   selbst oder mit einer neuen Eingabe), und danach rollt der Wagen aus dem Ort.
// - Ziele: Jedes Gebot nennt einen echten Ort, den die Fahrt von hier erreicht – in der ersten Runde nur über Straßen,
//   danach auch über Fähre, Autozug, Eurotunnel und Luftfracht (seit 17.12.2026; deren Regeln prüft
//   tools/ueberfahrten-test.mjs) –, und nie das aktuelle Ziel; die Insider-Ziele aus data.js gibt es in der Karte.
// - Kasse: Jedes Gebot ist genau einmal Einnahme (Summe aller Gebote = Posten „Navi-Gebote“ der Abrechnung), und auf
//   der Reise wird in Zehnern geboten: Jedes Gebot und jeder Schritt ist ein Vielfaches von 10 €.
// - Navi und Welt (COMMON.md §9, wie tools/map-test.mjs) über alle Zielwechsel hinweg, auch bei Geboten in den
//   Sperrzonen vor Gabelung (J.lock) und Knoten (J.lockNode): Jede Ansage meint eine Stelle, die die Fahrt wirklich
//   hat, und wer dem Navi folgt, wird an keiner Gabelung „falsch“ gefahren sein.
// - Ankunft: nur am Brunnenplatz des aktuellen Ziels, und jede ist eine BrunnenTV-Folge; ein Gebot, das vorher das
//   Ziel ändert (auch mitten im Zielort), nimmt sie weg – dann hält der Wagen nicht.
// - Die Zahlen passen zusammen (ein Maß für die Reise, siehe trip.js): in jedem Schritt jedes Streams –
//   Entfernung zum Ziel = Entfernung zur nächsten Handlung + der Rest dahinter; sie fällt um genau das, was der
//   Kilometerzähler steigt, und steigt nie, solange das Ziel steht und die Fahrt nicht neu plant; Meter nennt eine
//   Anzeige nur, wo bis zur Stelle echte Straße (1:1) liegt und höchstens 1000 m davon (weiter weg auch dort
//   Kilometer: „1,2 km“, am Wechsel wird daraus „1000 m“ und nichts steigt) – oder in der Ansage ab dem ersten
//   Vorwegweiser, und dann sagt sie an jeder Tafel und Bake genau deren Meter (und an jedem Vorwegweiser nennt das
//   Navi dessen Ausfahrt als nächste, auch wo die Route geradeaus bleibt); Ansage, Kärtchen und HUD-Zeile nennen im Zielort dieselbe
//   Zahl; eine Entfernungstafel, die das Ziel nennt, zeigt die Kilometer des Navis; jeder Abschnitt zählt, was die
//   Karte für seine Kante sagt (Rampen, Verbindungen und Orte: ihre Meter).
// - Karte und Ansage auf vielen Fahrten (auch an Ausfahrten ab, die das Navi nicht nennt): Die Entfernung bis zur selben
//   Ausfahrt steigt nie, das Auto der Karte läuft je Meter Straße höchstens KARTE.schnell-mal so weit wie im Mittel des
//   Abschnitts und rückt auf jedem Meter vor (wo die Karte vom Abschnitt überhaupt etwas zeigt), und baut das Navi
//   seinen Weg neu, bleibt es, wo es ist.
// - Die erste Runde eines Streams (navi.js OPENING, economy.js OPENING_CALM): Bis zum ersten Halt an einem Brunnen
//   nennen die Gebote nur nahe Orte (höchstens OPENING.secs im Tempo des Navis, nie den Startort, nie mit „Bitte
//   wenden“ als erster Ansage), kein spätes Gebot kurz vor dem Ziel und keins, während der Wagen schon im Zielort
//   fährt – und in vielen Streams von zehn Minuten je Fahrer steht der Wagen oft genug und früh genug am Brunnen des
//   Ziels (Grenzen bei OPEN_BOUNDS).
// - Akku: Ein voller Akku reicht im Stream jedes Fahrers und auf der offenen Autobahn so lange, wie AKKU_BOUNDS sagt
//   (gemessen am Verbrauch je Schritt; geladen wird in diesen Streams nie, der Akku bleibt darum rechnerisch voll).
// Dazu misst es das Tempo der Reise (Fahrzeiten, Ankünfte je Stunde, Gebote und Einnahmen je Minute). Die Zahlen
// stehen am Ende der Ausgabe; wer an den Bieterregeln dreht, liest sie dort ab.
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { PerspectiveCamera } from 'three';
import { places, nodes, edges, nodeTitle, deEdge, deFrom, deTo, deRoad, stateOfNode, routeTo, straight, edgeLen, distKm, OFF_KM, townLen, spotIn } from '../src/map/graph.js';
import { Trip, J, PROFILES } from '../src/game/trip.js';
import { ZWISCHEN } from '../src/game/zwischenstopp.js';
import { MapDemo } from './mapdemo.mjs';
import { Game, TOWN_HOLD, AUKTION, EXIT_CALL, exitLine } from '../src/game/game.js';
import { WorldNavi, OPENING, TAKT, ETAPPEN, taktFenster, bidKm, bidSecs } from '../src/game/navi.js';
import { INSIDER_ORTE, JOB_TEMPLATES, SCHOENER_BRUNNEN, AKKU_TEMPO } from '../src/data.js';
import { NavModel, BOARD_M, NEAR_M, fmtRoad, fmtKm, fmtExit } from '../src/map/navroute.js';
import { kmPerUnit } from '../src/map/mapview.js';
import { limitsFor, Arrival, AUTO } from '../src/world/xxl/plan.js';
import { goalName } from '../src/world/kit/layout.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { signsAlong, BOARD_D } from '../src/world/xxl/signplan.js';
import { parkBoard, PARK_BOARD, PARK_STOP_AFTER, PARKS, postName } from '../src/map/parks.js';

// Der Wochentag steht fest (ein Mittwoch): Das Stichwort „donnerstag“ der Sprachdurchsagen (game/parts/ereignisse.js)
// fragt die echte Uhr, donnerstags zöge der Zufall der Streams also anders – und die Grenzen dieses Prüfstands gelten
// für einen festen Lauf, nicht für den Kalender (am Donnerstag, 26.11.2026 fuhr der Lader einen Akku leer).
Date.prototype.getDay = () => 3;
const HOURS = Number(process.argv[2]) || 3;
const LOG = process.argv[3] === 'log';
// so viele erste Runden je Fahrer (Streams von höchstens zehn Minuten, siehe „Die erste Runde“ unten)
const OPENINGS = process.argv[4] === undefined ? 60 : Number(process.argv[4]);
const DT = 1 / 30;
// der Auftrag „50 km Strecke“ in Reisekilometern: wann ihn jeder Fahrer schafft, steht in der Ausgabe
const DIST_JOB = JOB_TEMPLATES.find((j) => j.id === 'dist50');
let fails = 0;
const seen = new Map();
function ok(cond, msg) {
  if (cond) return;
  fails++;
  const n = (seen.get(msg.slice(0, 40)) || 0) + 1;
  seen.set(msg.slice(0, 40), n);
  if (n <= 3) console.error('FEHLER: ' + msg);
}

// Zufall mit festem Startwert, damit jeder Lauf dieselben Streams fährt
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- Insider-Ziele: jeder Schlüssel ist ein Ort der Karte ---------------------------------------------------------
for (const key of Object.keys(INSIDER_ORTE)) ok(places.some((p) => p.key === key), `Insider-Ziel „${key}“ gibt es in der Karte nicht`);

// Volle Runde diesseits von Übersee: Welche Orte gibt die Karte überhaupt her? Von den Orten
// selbst ausgehen, unabhängig von der Liste und den Gewichten des Navis. Schon besucht oder
// gleich auf dem Weg, zu nah, zu viele Flüge oder außerhalb des Takts: die scheiden aus.
function imTakt(nv, D) {
  const trip = nv.trip;
  const { lo, hi } = taktFenster(TAKT.max);
  const fluege = nv.etappe >= ETAPPEN.flug.ab ? 1 : 0;
  const soll = new Set();
  for (const p of places) {
    if (nv.been.has(p.i) || trip.cur.sections.some((c) => c.kind === 'stadt' && c.place === p.i && !c.spotDone && c.s1 > trip.s)) continue;
    const to = D.toPlace(p.i);
    if (to.flights > fluege || bidKm(to) < ETAPPEN.minKm) continue;
    const secs = bidSecs(to);
    if (secs >= lo && secs <= hi) soll.add(p.i);
  }
  return soll;
}

function vollstaendig(nv, soll, wahl) {
  const ist = new Set(wahl.map((t) => t.place));
  if (ist.size !== wahl.length || wahl.some((t) => !(t.weight > 0) || nv.been.has(t.place))) return false;
  for (const i of soll) if (!ist.has(i)) return false;
  // Nur bei weniger als zwei Alternativen im Takt füllt das Navi bis TAKT.rand auf. Das aktuelle Ziel zählt nicht dazu,
  // auch wenn es selbst außerhalb liegt.
  const ziel = nv.target?.place;
  const andere = soll.size - Number(soll.has(ziel));
  return ist.has(ziel) === soll.has(ziel) && ist.size - Number(ist.has(ziel)) === (andere < 2 ? TAKT.rand : andere);
}

// Rüttel 1, zügig: in Jämsä nach Folgen in Lahti und Turku. Weniger als acht Orte liegen
// noch im Takt. Jeder davon muss da sein, auch wenn ein anderer seinen Platz einnimmt.
{
  const ort = (name) => places.find((p) => p.name === name);
  const start = ort('Jämsä');
  const trip = new Trip({ start: start.node, place: start.i });
  const nv = new WorldNavi({ trip: () => trip });
  nv.opening = false;
  nv.etappe = 3;
  nv.been.add(ort('Lahti').i);
  nv.been.add(ort('Turku').i);
  const wahl = nv.candidates();
  const soll = imTakt(nv, trip.distances());
  ok(soll.size >= 2 && soll.size < 8 && vollstaendig(nv, soll, wahl), 'Jämsä: Die kleine Wahl ist unvollständig');
  ok(!vollstaendig(nv, soll, wahl.slice(1)) && !vollstaendig(nv, soll, [...wahl.slice(1), wahl.at(-1)]), 'Jämsä: Fehlender oder doppelter Ort blieb unbemerkt');
}

// Rüttel 2, Duellist, unterwegs bei Trondheim: Im Takt lagen nur Molde und Hellesylt. Das erste Gebot ging an einen der
// beiden, der schon gebaute Weg blieb derselbe, und das Navi nahm die Liste von vorher: Der Chat bot nur noch zwischen
// den beiden hin und her. Nachgebaut von jedem Ort der Karte, dem höchstens zwei Orte im Takt liegen: vor dem ersten
// Gebot und mit jedem dieser Ziele im Navi, auch mit einem, das selbst außerhalb des Takts liegt.
{
  const n = [0, 0, 0];
  for (const start of places) {
    const trip = new Trip({ start: start.node, place: start.i });
    const nv = new WorldNavi({ trip: () => trip });
    nv.opening = false;
    nv.etappe = 3;
    const erste = nv.candidates();
    const soll = imTakt(nv, trip.distances());
    if (soll.size > 2) continue;
    n[soll.size]++;
    ok(vollstaendig(nv, soll, erste), `${start.name}: ${erste.length} Orte zur Wahl bei ${soll.size} im Takt`);
    for (const t of erste) {
      nv.target = t;
      const wahl = nv.candidates();
      ok(vollstaendig(nv, soll, wahl), `${start.name}, Ziel ${t.name}: ${wahl.filter((x) => x !== t).length} andere Orte zur Wahl bei ${soll.size} im Takt`);
    }
  }
  ok(n[0] >= 1 && n[1] >= 1 && n[2] >= 1, `Kleine Wahl: Orte mit 0, 1 und 2 Orten im Takt: ${n.join(', ')} – eine Lage fehlt`);
  console.log(`Kleine Wahl nach dem ersten Gebot: ${n[0]} Orte ohne Ort im Takt, ${n[1]} mit einem, ${n[2]} mit zweien`);
}

// --- Die Mitspieler des Spiels, die es ohne Grafik nicht gibt: nehmen alles an, liefern nichts -----------------------
const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

/**
 * Drei Fahrer. cruise: Wunschtempo auf freier Strecke (km/h; Limits und Kurven der Strecke hält der Begrenzer ein),
 * miss: Anteil der angesagten Ausfahrten, an denen er vorbeifährt (die BrunnenTV-Folge wartet jeder ganz ab: sie lässt
 * sich nicht überspringen).
 */
const DRIVERS = [
  { name: 'zügig', cruise: 185, miss: 0 },
  { name: 'mittel', cruise: 145, miss: 0.06 },
  { name: 'gemütlich', cruise: 110, miss: 0.15 },
];
/**
 * Härtetest für den Zuschlag (game.js AUKTION, 5 km vor dem Brunnen): Auf den letzten 150 m im Zielort soll jedes Mal
 * ein hastiges Bieterduell ausbrechen – das Ziel steht aber längst fest, kein Gebot ändert es mehr: Der Wagen steht
 * am Brunnen (BrunnenTV) und rollt nie vorbei. Dazu fällt an jeder zehnten Gabelung ein Gebot mitten in ihre
 * Sperrzone (J.lock): Der Zweig dort bleibt, wie er gebaut ist, und Ansage und Zahlen müssen trotzdem stimmen.
 */
const DUELLIST = { name: 'zügig, Duell im Zielort', cruise: 185, miss: 0, duel: true };
/**
 * Ladestopps (REISE.md A5): Dieser Fahrer lädt nur an Ladesäulen (in den Ladeparks und an der Säule eines Orts auf dem
 * Weg). Er folgt dem Navi und plant bei jeder Warnung OMIs den Ladestopp ein, den sie nennt (Akku.planStop, wie Taste
 * L); sein Akku wird nicht aufgefüllt. In LADE_MIN Minuten Stream läuft er nie leer, und jeder Halt lädt den Akku ganz.
 */
const LADER = { name: 'Lader (plant Ladestopps)', cruise: 150, miss: 0, stops: true };
const LADE_MIN = 30;
// So viele Gebote müssen in den Sperrzonen vor Gabelungen und Knoten gefallen sein, damit die Prüfungen dort zählen.
const SPERR = { gabel: 10, knoten: 20 };

/** Liegt die Fahrt in einer Sperrzone, in der ein neues Ziel schon Geplantes nicht mehr ändert? */
function lockZone(trip) {
  for (const c of trip.cur.sections) {
    const f = c.fork;
    if (f && !f.taken && f.branch && f.s > trip.s && f.s - trip.s < J.lock) return 'fork';
  }
  for (const c of trip.cur.sections) if (c.leave && c.s1 > trip.s && c.s0 - trip.s < J.lockNode) return 'node';
  return '';
}

/**
 * Navi und Welt: Die Ansage des Mittelbildschirms meint eine Stelle, die die Fahrt wirklich hat (wie map-test).
 * promised: Ausfahrten hinter dem Horizont, die später genau dort liegen müssen (nur solange das Ziel bleibt).
 */
function checkNavi(trip, nav, promised, n, where) {
  for (const sec of trip.cur.sections) {
    const f = sec.fork;
    const pr = f && promised.get(f.node);
    if (!pr) continue;
    promised.delete(f.node);
    ok(Math.abs(f.s - pr.s) <= 1, `${where}: Ausfahrt ${pr.head} versprochen bei ${pr.s.toFixed(0)}, gebaut bei ${f.s.toFixed(0)}`);
    n.farKept++;
  }
  const ins = nav.instruction();
  const g = trip.guidance();
  const near = (a, b) => Math.abs(a - b) <= 0.01;
  if (ins.turn === 'exit') {
    if (ins.fork) {
      n.exit++;
      const f = ins.fork;
      ok(near(ins.dist, f.s - trip.s), `${where}: Entfernung ${ins.dist} statt ${f.s - trip.s} zu ${ins.head}`);
      ok(trip.cur.sections.some((c) => c.fork === f) && !f.taken, `${where}: Ansage meint eine Gabelung, die nicht vor uns liegt: ${ins.head}`);
      ok(f.forced || trip.planFor(f) === 'exit', `${where}: Ansage zu einer Gabelung, an der die Route bleibt: ${ins.head}`);
      ok(ins.head === trip.signs(f).title, `${where}: Name „${ins.head}“ ≠ Schild „${trip.signs(f).title}“`);
      if (g.then && g.then.wende) n.wende++;
    } else {
      n.far++;
      ok(g.far && near(ins.dist, g.dist), `${where}: Ausfahrt hinter dem Horizont ohne Entfernung der Fahrt: ${ins.head}`);
      ok(ins.head === nodeTitle(g.node) || ins.head === 'Autobahnende', `${where}: Name hinter dem Horizont: ${ins.head}`);
      promised.set(g.node, { s: trip.s + g.dist, head: ins.head });
    }
  } else if (ins.turn === 'stop' && trip.post >= 0) {
    // geplanter Ladestopp an der Ladesäule eines Orts: die Entfernung zeigt auf ihren Halt im Ort
    n.stop++;
    const c = trip.cur.sections.find((q) => q.kind === 'stadt' && q.place === trip.post && !q.postDone && q.s1 > trip.s);
    ok(c && near(ins.dist, c.postS - trip.s) && ins.head === postName(c.place), `${where}: Ladestopp ${ins.head} ohne Halt an der Ladesäule`);
  } else if (ins.turn === 'stop') {
    // geplanter Ladestopp: im Zweig zum Park, die Entfernung zeigt auf den Halt an der freien Säule
    n.stop++;
    const c = trip.cur.sections.find((q) => q.kind === 'park' && q.park === trip.stop && !q.spotDone && q.s1 > trip.s);
    ok(c && near(ins.dist, c.spotS - trip.s) && ins.head === PARKS[c.park].name, `${where}: Ladestopp ${ins.head} ohne Halt im Park`);
  } else if (ins.turn === 'arrive') {
    n.arrive++;
    const c = trip.cur.sections.find((q) => q.kind === 'stadt' && q.place === trip.target && !q.spotDone && q.s1 > trip.s);
    ok(c && near(ins.dist, c.spotS - trip.s), `${where}: Ziel-Entfernung ohne Zielpunkt: ${ins.head}`);
    // das Ziel ist der Brunnen des Orts („Marktbrunnen, Würzburg“), kurz der Ort wie auf seiner Tafel
    ok(!c || (ins.head === goalName(places[c.place]) && ins.short === places[c.place].name), `${where}: Zielname ≠ Brunnen und Ortsschild: ${ins.head}`);
  } else if (ins.turn === 'faehre' || ins.turn === 'zug' || ins.turn === 'flug') {
    // eine Überfahrt (Gebote dürfen seit dem 17.12.2026 über Fähre, Autozug, Eurotunnel und Luftfracht führen): die
    // Stelle ist der Halt im Terminal der Abfahrt, der Name der der Karte („Eurotunnel nach Folkestone“)
    n.transit++;
    const c = trip.cur.sections.find((q) => q.kind === 'term' && !q.arrival && (q.spotS === undefined || !q.spotDone) && q.s1 > trip.s);
    const head = c ? (deRoad(c.de).label || '') + ' nach ' + nodes[c.transitTo].name : '';
    ok(c && c.transit === ins.turn && near(ins.dist, (c.spotS ?? c.s0) - trip.s) && ins.head === head, `${where}: Überfahrt „${ins.head}“ ${ins.dist.toFixed(0)} m voraus, die Fahrt hat ${c ? `„${head}“ bei ${((c.spotS ?? c.s0) - trip.s).toFixed(0)} m` : 'kein Terminal'}`);
  } else {
    ok(ins.dist === 0, `${where}: Ansage ${ins.turn} „${ins.head}“ mit Entfernung ${ins.dist}, aber ohne Stelle`);
  }
  n.checks++;
}

// --- Die Zahlen passen zusammen -------------------------------------------------------------------------------------
// was graph.js und navroute.js von den Maßen der Fahrt und der Schilder wissen müssen, stimmt mit ihnen überein
ok(OFF_KM.exit * 1000 === J.ramp && Math.abs(OFF_KM.enterAb * 1000 - (J.conn + J.auf)) < 1e-9, `graph.js OFF_KM ${JSON.stringify(OFF_KM)} passt nicht zu J.ramp ${J.ramp}, J.conn ${J.conn}, J.auf ${J.auf}`);
ok(BOARD_M === BOARD_D[0], `Die Ansage wechselt bei ${BOARD_M} m, der erste Vorwegweiser steht bei ${BOARD_D[0]} m`);
ok(EXIT_CALL.at === BOARD_D[0] && EXIT_CALL.late > BOARD_D[1], `OMI nennt die nächste Ausfahrt ab ${EXIT_CALL.at} m bis ${EXIT_CALL.late} m, die Vorwegweiser stehen bei ${BOARD_D.join(' und ')} m`);

/** Anzeige „… km“ oder „… m“ als Meter (für den Vergleich zweier Anzeigen). */
function shownMetres(text) {
  const n = Number(text.replace(/\./g, '').replace(',', '.').replace(/ (km|m)$/, ''));
  return text.endsWith(' km') ? n * 1000 : n;
}

/**
 * Prüft in jedem Schritt eines Streams, dass Kilometerzähler, Entfernungen und Anzeigen dasselbe Maß meinen.
 * replan(): die Fahrt plant neu (Gebot, Gabelung anders als angesagt) – nur dann darf eine Entfernung steigen.
 * step(evs, sBefore, quick): nach trip.update; quick = nur die billigen Prüfungen dieses Schritts.
 */
function numbers(trip, nav, nv, N, game) {
  let odo = trip.km;
  let clk = null; // Uhr (Sekunden), Stelle und Zähler beim letzten Schritt
  let move = null; // die Bewegung des letzten Schritts: Die Uhr zählt sie im nächsten (Game.travelStep)
  let leg = null; // Ankunftszeit, als das stehende Ziel kam: {target, km, eta} (Sekunden der Uhr)
  let newLeg = false;
  let D = Infinity; // Entfernung zum Ziel beim letzten Schritt
  let fresh = true; // seit dem letzten Schritt wurde neu geplant
  // ein Ladestopp eingeplant oder gestrichen: neuer Plan (der Weg führt durch den Park oder als Abstecher durch den Ort
  // einer Ladesäule, trip.setPost)
  const stopKey = () => trip.stop + ':' + (trip.postRoute ? trip.post : -1);
  let stopSeen = stopKey();
  let shown = Infinity; // die zuletzt angezeigte Entfernung in Metern
  let inMetres = false;
  const calmDone = new WeakSet(); // Gabelungen, an denen die Ansage schon Meter zählt
  let before = null; // der Abschnitt vor dem zuletzt verlassenen
  // Kilometerzähler gegen die Abschnitte: was voll durchfahren ist, plus das Stück im aktuellen
  let full = trip.km - (trip.s - trip.section.s0) * trip.section.kmPerM;
  const legKm = (from, to) => {
    // Reisekilometer zwischen zwei Stellen des geplanten Wegs, unabhängig von reach() aus den Abschnitten gezählt; eine
    // Überfahrt (Fähre, Autozug, Eurotunnel, Luftfracht) zählt ihre Länge auf der Karte, solange ihr Ankunftsterminal
    // (der Abschnitt mit hop) noch vor der Stelle from beginnt – wie das Navi
    let km = 0;
    let real = true;
    for (const L of trip.plan().legs) {
      const a = Math.max(L.s0, from);
      const b = Math.min(L.s1, to);
      if (b <= a) continue;
      km += (b - a) * L.sec.kmPerM;
      if (L.sec.kmPerM !== 0.001) real = false;
      if (L.hop && L.s0 >= from) {
        km += L.hop;
        real = false;
      }
    }
    return { km, real };
  };
  return {
    replan() {
      fresh = true;
      newLeg = true;
    },
    step(evs, sBefore, quick) {
      N.steps++;
      // die Uhr ist Reisezeit: Sekunden der Uhr mal Tempo = Reisemeter des Schritts, im Stand läuft sie wie die echte Zeit
      const c = game.clock * 60;
      if (clk && move) {
        const gain = c - clk.c;
        if (move.ds > 1e-6) {
          const err = Math.abs(gain * (move.ds / DT) - move.dkm * 1000);
          N.clockErr = Math.max(N.clockErr, err);
          ok(err < 1e-6, `Die Uhr gewinnt ${gain.toFixed(4)} s bei ${(move.ds / DT).toFixed(1)} m/s, gefahren ${(move.dkm * 1000).toFixed(3)} Reisemeter`);
          N.clockKm += move.dkm;
          N.clockMove += gain;
        } else {
          ok(Math.abs(gain - DT) < 1e-9, `Die Uhr gewinnt im Stand ${gain} s in ${DT} s`);
          N.clockStand += gain;
        }
      }
      move = clk ? { ds: trip.s - clk.s, dkm: trip.km - clk.km } : null;
      clk = { c, s: trip.s, km: trip.km };
      for (const e of evs) {
        if (e.type === 'arrive' && leg && leg.target === e.place) {
          N.etaLegs.push({ km: leg.km, drift: (c - leg.eta) / 60 });
          leg = null;
        }
        if (e.type === 'enter') {
          // jeder Abschnitt zählt seine Meter mal seinen Maßstab – Autobahn und Landstraße genau die Kilometer der Karte
          const c = e.prev;
          const km = c.len * c.kmPerM;
          if (c.kind === 'ab' || c.kind === 'land') {
            ok(Math.abs(km - deEdge(c.de).km) < 1e-9, `${c.kind} zählt ${km} km, die Karte sagt ${deEdge(c.de).km} km`);
            N.edges++;
            N.edgeKm += km;
          } else if (c.kind === 'zub' && c.kmPerM !== 0.001) {
            // ein langer Zubringer zählt den Weg der Karte zum Ort – ab dem Ort davor, wenn die Fahrt von dort kommt
            const from = before && before.kind === 'stadt' && before.node === c.node && before.s1 === c.s0 ? places[before.place].zubKm : 0;
            const want = places[c.place].zubKm - from;
            ok(km > c.len / 1000 && Math.abs(km - want) < 1e-9, `Zubringer nach ${places[c.place].name} zählt ${km} km, die Karte sagt ${want} km`);
            N.feederKm += km;
          } else {
            ok(c.kmPerM === 0.001, `${c.kind} zählt ${c.kmPerM * 1000} Reisemeter je Meter Straße statt 1`);
            N.realKm += km;
            N.realBy[c.kind] = (N.realBy[c.kind] || 0) + km;
          }
          if (c.s0 >= 0) full += km;
          else full = trip.km - (trip.s - e.sec.s0) * e.sec.kmPerM; // der Startort begann vor dem Start
          before = c;
        } else if ((e.type === 'fork' && e.wrong) || e.type === 'arrive') fresh = true;
      }
      if (stopKey() !== stopSeen) {
        fresh = true;
        stopSeen = stopKey();
      }
      const sec = trip.section;
      ok(Math.abs(trip.km - (full + (trip.s - sec.s0) * sec.kmPerM)) < 1e-6, `Kilometerzähler ${trip.km} ≠ Summe der Abschnitte ${full + (trip.s - sec.s0) * sec.kmPerM}`);
      const gain = trip.km - odo;
      odo = trip.km;
      const d = trip.reach();
      if (trip.target < 0 || !isFinite(d.km)) {
        D = Infinity;
        shown = Infinity;
        inMetres = false;
        fresh = false;
        return;
      }
      // die Entfernung zum Ziel fällt um genau das, was der Zähler steigt, und steigt nie ohne neuen Plan; im
      // Ankunftsterminal einer Überfahrt fällt zudem ihre Länge heraus (gefahren wird sie nicht, reach)
      if (!fresh && isFinite(D)) {
        N.falls++;
        let hop = 0;
        for (const L of trip.plan().legs) if (L.hop && L.s0 >= sBefore && L.s0 < trip.s) hop += L.hop;
        if (hop) N.hops++;
        const err = Math.abs(D - d.km - gain - hop);
        N.maxErr = Math.max(N.maxErr, err);
        ok(err < 1e-6, `Entfernung zum Ziel fällt um ${(D - d.km).toFixed(6)} km, der Zähler steigt um ${gain.toFixed(6)} km (bei s=${trip.s.toFixed(0)}, ${sec.kind})`);
      } else N.plans++;
      D = d.km;
      if (newLeg) {
        // Ankunftszeit, als das Ziel kam: Uhr + Reisezeit des Rests (die Uhr zählt den letzten Schritt erst gleich)
        leg = { target: trip.target, km: d.km, eta: c + d.clock };
        newLeg = false;
      }
      // die angezeigte Zahl: nie höher als eben, und von Kilometern zu Metern wechselt sie höchstens einmal
      const text = nv.distance;
      const now = shownMetres(text);
      const m = text.endsWith(' m');
      if (!fresh) {
        ok(now <= shown, `Die Anzeige steigt von ${shown} m auf „${text}“ (bei s=${trip.s.toFixed(0)}, ${sec.kind})`);
        ok(m || !inMetres, `Die Anzeige wechselt von Metern zurück zu „${text}“`);
        if (m && !inMetres) {
          // am Wechsel der Einheit: dieselbe Strecke, höchstens um die Rundung kleiner (aus „1,1 km“ wird „1000 m“)
          N.units++;
          N.unitDrop = Math.max(N.unitDrop, shown - now);
          ok(shown - now <= 100 + 1e-6, `Am Wechsel zu Metern springt die Anzeige von ${shown} m auf „${text}“ (bei s=${trip.s.toFixed(0)}, ${sec.kind})`);
        }
      }
      shown = now;
      inMetres = m;
      fresh = false;
      // Meter nur, wo bis zum Ziel echte Straße liegt und höchstens BOARD_M davon – und dann auch Meter. Ist es auf
      // echter Straße weiter, stehen dort Kilometer mit einer Nachkommastelle, aufgerundet („1,2 km“, nicht „1150 m“)
      const way = legKm(trip.s, trip.plan().end);
      ok(m === (way.real && d.m <= BOARD_M), `„${text}“ zum Ziel, aber der Weg dorthin ist ${way.real ? d.m.toFixed(0) + ' m echte Straße' : 'gerafft'} (bei s=${trip.s.toFixed(0)}, ${sec.kind})`);
      if (way.real && !m) {
        N.kmReal++;
        const fits = d.m > 9900 ? Math.abs(now - d.m) <= 500 : /^\d,\d km$/.test(text) && now >= d.m - 1e-3 && now < d.m + 100 + 1e-3;
        ok(fits, `Auf echter Straße, ${d.m.toFixed(0)} m vor dem Ziel, steht „${text}“ (bei s=${trip.s.toFixed(0)}, ${sec.kind})`);
      }
      ok(Math.abs(way.km - d.km) < 1e-9 && (!way.real || Math.abs(d.km * 1000 - d.m) < 1e-6), `reach ${d.km} km / ${d.m} m, Abschnitte ${way.km} km`);
      if (m) N.metres++;
      else N.kms++;
      // Tafeln, Baken und Entfernungstafeln, an denen der Wagen in diesem Schritt vorbeigekommen ist
      const signs = signsAlong(trip, trip.cur, sBefore, trip.s, { target: trip.target });
      let ins = null;
      for (const e of signs) {
        if (e.s <= sBefore) continue;
        if (e.kind === 'vorweg' || e.kind === 'bake' || e.kind === 'ladepark') {
          ins = ins || nav.instruction();
          if (e.kind === 'vorweg') {
            // die nächste Ausfahrt im Navi (Schild, HUD-Zeile, OMI) ist die des Vorwegweisers, auch wenn die Route
            // geradeaus bleibt: derselbe Name, dieselben Meter; am ersten nennt OMI sie mit Namen und Metern
            const nx = ins.next;
            ok(!!nx && nx.fork.id === e.fork && nx.title === e.board.title && nx.name === e.board.head && nx.say === e.board.dist, `Vorwegweiser „${e.board.title} ${e.board.dist}“, das Navi nennt als nächste Ausfahrt „${nx ? nx.title + ' ' + nx.say : '–'}“`);
            if (nx && e.dist === EXIT_CALL.at) {
              const line = exitLine(nx);
              ok(line.includes(nx.kind === 'ende' ? '1000 Metern' : nx.name + ' in 1000 Metern') && (nx.plan !== 'stay' || line.includes(nx.road)), `OMI am Vorwegweiser „${e.board.title} ${e.board.dist}“: „${line}“`);
            }
            N.nextBoards++;
          }
          if (ins.turn !== 'exit' || !ins.fork || ins.fork.id !== e.fork) continue;
          const want = e.kind === 'vorweg' ? e.board.dist : e.dist + ' m';
          ok(ins.say === want && !ins.calm, `Tafel „${want}“ vor ${ins.head}, die Ansage sagt „${ins.say}“${ins.calm ? ' (noch als Vorschau)' : ''}`);
          if (e.kind === 'vorweg') N.boards++;
          else if (e.kind === 'ladepark') N.parkBoards++;
          else N.beacons++;
        } else if (e.kind === 'tafel') {
          N.tables++;
          const row = e.rows.find((r) => r.place === trip.target);
          // mit geplantem Ladestopp zählt das Navi den Abstecher durch den Park (oder den Ort einer Ladesäule) mit, die
          // Tafel nicht
          if (!row || trip.stop >= 0 || trip.postRoute) continue;
          N.tableRows++;
          // an der Stelle der Tafel (der Wagen ist in diesem Schritt ein paar Meter weiter): dieselbe Zahl, ganzzahlig
          const there = d.km + legKm(e.s, trip.s).km;
          N.tableDev = Math.max(N.tableDev, Math.abs(row.km - there));
          // (genau auf dem halben Kilometer entscheidet die letzte Stelle der Gleitkommazahl: dort gelten beide Rundungen)
          const half = Math.abs(Math.abs(row.km - there) - 0.5) < 1e-6;
          ok(row.km === Math.round(there) || half, `Entfernungstafel: ${row.name} ${row.km} km, das Navi zählt dort ${there.toFixed(2)} km`);
        }
      }
      if (quick && !ins) return;
      // Ansage: Ziel = nächste Handlung + Rest; ihre Zahl in dem Maß, das ihr Zustand verspricht
      ins = ins || nav.instruction();
      const g = trip.guidance();
      if (g.type === 'exit' || g.type === 'arrive') {
        const to = legKm(trip.s, trip.s + g.dist);
        const rest = legKm(trip.s + g.dist, trip.plan().end);
        ok(Math.abs(g.toKm - to.km) < 1e-9 && Math.abs(g.km - (g.toKm + rest.km)) < 1e-9, `Ziel ${g.km} km ≠ Handlung ${g.toKm} km + Rest ${rest.km} km`);
        N.sums++;
      }
      if (ins.turn === 'arrive') {
        ok(ins.say === text && ins.toTarget === text, `Im Zielort: Ansage „${ins.say}“, Kärtchen „${ins.toTarget}“, HUD-Zeile „${text}“`);
        N.same++;
      } else if (ins.turn === 'exit') {
        ok(ins.toTarget === text, `Kärtchen „${ins.toTarget}“, HUD-Zeile „${text}“`);
        if (ins.calm) {
          // (auf den letzten NEAR_M Metern schon in Metern: dann ist die Tafel zu sehen – und wo die Straße bis dorthin
          // mehr Meter hat als die Reise, sonst stiege die Zahl beim Wechsel)
          const metres = (!g.far && g.dist <= Math.max(parkBoard(g.fork), NEAR_M)) || g.dist > g.toKm * 1000 + 1e-6;
          ok(ins.say === (metres ? fmtRoad(g.dist) : fmtKm(g.toKm)) && (g.far || g.dist > (parkBoard(g.fork) || BOARD_M)), `Vorschau „${ins.say}“ ${g.dist.toFixed(0)} m vor ${ins.head}`);
          ok(!ins.fork || !calmDone.has(ins.fork), `Die Ansage vor ${ins.head} fällt von Metern zurück in die Vorschau`);
          N.calm++;
        } else {
          ok(ins.say === fmtRoad(g.dist) && g.dist <= (parkBoard(ins.fork) || BOARD_M) && !!ins.fork, `Ansage „${ins.say}“ ${g.dist.toFixed(0)} m vor ${ins.head}`);
          calmDone.add(ins.fork);
          N.near++;
        }
      }
    },
  };
}

/**
 * Ein Stream: hours Stunden Spielzeit mit einem Fahrer. Liefert die Messwerte. firstRound: nur die erste Runde – der
 * Stream endet, sobald der Wagen an einem Brunnen steht oder an einem vorbeigerollt ist (m.open sagt, wie es ausging).
 */
function stream(driver, hours, seed, firstRound = false, mehr = null) {
  Math.random = mulberry32(seed);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const nav = new NavModel(trip);
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const tvCards = [];
  // Mini Adams Ruf „Schöner Brunnen!“ (Game.brunnenCall): wann ihn die Sprachausgabe sprach
  const calls = [];
  // (ohne Zwischenstopp, game/zwischenstopp.js: Dieser Stand misst die Runden, deren Ziel allein die Gebote setzen –
  // jede Ankunft eine Runde; den Zwischenstopp samt Navi-Anzeige prüft tools/zwischenstopp-test.mjs)
  ZWISCHEN.chance = 0;
  const game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(),
    sky: loose(),
    rain: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    audio: loose(),
    speech: loose({ say: (text, voice, o) => (voice === 'brunnen' && calls.push({ t: game.t, text }), o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null }),
    ui: loose({ brunnenTV: (n, name) => tvCards.push({ n, name }) }),
    fx: loose(),
    pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  // (Streams über Stunden: Auch wenn nach einer Folge niemand bietet, geht es weiter – das Ende prüft ansagen-test)
  game.endless = true;
  // Zufall der Stammgäste, Wetten, Gags und Memes aus der Saat, nicht aus der Uhrzeit: sonst fiele jeder Lauf anders aus
  game.stammSeed = seed;
  game.start({ upgrades: {}, best: {} });
  game.gags.reset(seed);
  game.memes.reset(seed ^ 0x6d3e);
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  const nv = game.navi;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true; // ein braver Fahrer: auch sein Pedal hält die Tempolimits (Player.lawful)
  const m = {
    bids: 0, bidSum: 0, earnN: 0, earnSum: 0, chaos: 0, calm: 0, late: 0, snatched: 0, spots: 0, rolled: 0, arrivals: 0, rests: 0, late2: 0, tvEnds: 0, calls: 0, duels: 0,
    lockFork: 0, lockNode: 0, wrong: 0, wende: 0, first1: 0, firstN: 0, firstWait: [], maxGap: 0, maxTv: 0, minTv: Infinity, passed: 0,
    bands: [0, 0, 0, 0], legs: [], navi: { checks: 0, exit: 0, far: 0, farKept: 0, arrive: 0, stop: 0, wende: 0, transit: 0 }, reroutes: 0, standing: 0, ratio: 0, stand: [], flipped: 0, minChoice: Infinity, minLate: Infinity, minFern: Infinity, fernBids: 0, transits: {},
    // Ladeparks: Halte und Ladestopps; beim Lader dazu Warnungen, eingeplante Stopps, kleinster Akku und Ladestand danach
    charges: 0, posts: 0, warns: 0, planned: 0, minBattery: 100, full: 0, parkKm: [],
    // Akku: Sekunden und verbrauchte Prozent im ganzen Stream, auf der offenen Autobahn und im Stand (siehe AKKU_BOUNDS)
    akku: { t: 0, used: 0, abT: 0, abUsed: 0, standT: 0, standUsed: 0 },
    // die erste Runde: bids = ihre Gebote ({place, secs, kind}), standT/standPlace = wann welches Ziel zum ersten Mal
    // stehen blieb, calm/drive = Ruhe und Fahrzeit des Navis dabei, changed = Gebote danach, end = 'folge' (der Wagen
    // steht am Brunnen) | 'vorbei' (vorbeigerollt) | '' (noch offen), endT = wann, kept = am ersten stehenden Ziel
    // angekommen, bevor ein Gebot es änderte, dev = größte Abweichung der vorhergesagten Fahrzeit (trip.whatIf)
    // townIn/townLeft = wann der Wagen zum ersten Mal im Zielort fuhr und wie lange das Gebot da noch brauchte,
    // townBids = nach wie vielen Sekunden im Zielort dort ein Gebot kam (Game.updateNavi hält es höchstens TOWN_HOLD)
    open: { bids: [], standT: -1, standPlace: -1, calm: 0, drive: 0, changed: 0, end: '', endT: -1, kept: false, dev: 0, minChoice: Infinity, late: 0, townIn: -1, townLeft: 0, townBids: [] },
    num: {
      steps: 0, falls: 0, hops: 0, plans: 0, maxErr: 0, metres: 0, kms: 0, kmReal: 0, units: 0, unitDrop: 0, boards: 0, nextBoards: 0, parkBoards: 0, beacons: 0, tables: 0, tableRows: 0, tableDev: 0, sums: 0, same: 0, calm: 0, near: 0,
      edges: 0, edgeKm: 0, feederKm: 0, realKm: 0, realBy: {},
      clockErr: 0, clockKm: 0, clockMove: 0, clockStand: 0, etaLegs: [],
    },
  };
  const num = numbers(trip, nav, nv, m.num, game);
  const promised = new Map();
  const sloppy = new WeakMap(); // Gabelung → fährt dieser Fahrer hier am Navi vorbei?
  const planSince = new WeakMap(); // Gabelung → {plan, s}: was das Navi dort will und seit welchem Meter
  let lastBidT = 0;
  let lastPlan = null; // das jüngste Gebot: {t, km, secs} – Zeit, Kartenkilometer und Fahrzeit laut Navi
  let roundOpen = false; // seit der letzten Ankunft kam schon ein Gebot
  let arrivedT = -1;
  let spotT = -1;
  let halting = false; // zwischen Zielpunkt und Halt am Brunnen
  let duelSec = null; // Härtetest: die Ortsdurchfahrt, in der gerade das Duell tobt
  let duelPace = 0; // … und wie viele Sekunden dort höchstens zwischen zwei Geboten liegen
  let lockFork = null; // … und die Gabelung, in deren Sperrzone der Wagen zuletzt kam
  let lockForks = 0;
  let tvT0 = -1;
  let tvEndT = -1;
  let progressS = p.s;
  let progressT = 0;
  let pendingCheck = false;
  let warned = 0; // Lader: so viele Warnungen OMIs hat er schon gehört (auf jede neue plant er einen Stopp ein)
  let charging = false;
  const job = { travel: -1 }; // wann der Auftrag „50 km Strecke“ geschafft ist

  // jedes Gebot läuft über WorldNavi.overbid, jede Einnahme über Game.earn
  const overbid = nv.overbid.bind(nv);
  nv.overbid = (s, bidder, inc, target) => {
    const before = nv.target;
    const inTown = nv.inTown;
    const plan = game.bidPlan;
    const zone = lockZone(trip);
    const opening = nv.opening;
    // erste Runde: was die Wahl der nahen Orte vor dem Gebot über dieses Ziel wusste
    const guess = opening ? trip.whatIf(target.place, true) : null;
    const was = nv.bid;
    const t = overbid(s, bidder, inc, target);
    m.bids++;
    m.bidSum += nv.bid;
    ok(nv.bid % 10 === 0 && inc % 10 === 0 && nv.bid > was, `Gebot ${nv.bid} € (Schritt ${inc} €) ist kein Zehner`);
    ok(t && places[t.place] && places[t.place].name === t.name, `Gebot auf etwas, das kein Ort der Karte ist: ${t && t.name}`);
    ok(t !== before, `Gebot auf das aktuelle Ziel ${t.name}`);
    // der Weg zum Ziel (mit geplantem Ladestopp: hinter dem Park): in der ersten Runde nur über Straßen, danach auch
    // über Fähre, Autozug, Eurotunnel oder Luftfracht, wo sie billiger sind (graph.js COST.transit)
    const T = trip.policy && 'then' in trip.policy ? trip.policy.then : trip.policy;
    ok(trip.target === t.place && T && T.place === t.place && T.road === opening, `Nach dem Gebot auf ${t.name} plant die Fahrt ${T && T.road ? 'nur über Straßen' : 'auch über Überfahrten'} (${opening ? 'erste Runde' : 'spätere Runde'})`);
    const km = nv.km;
    const secs = nv.driveSecs();
    ok(km > 0 && isFinite(km) && secs > 0 && isFinite(secs), `Ziel ${t.name} ist von hier nicht erreichbar (${km} km, ${secs} s)`);
    // HUD-Zeile, Pause-Karte und roter Balken nennen sofort das neue Ziel, seine Entfernung und den Bieter
    ok(nv.shown === t && nv.label === t.goal && t.goal === goalName(places[t.place]) && /^[\d.,]+ (km|m)$/.test(nv.distance) && nv.screen().bidder === nv.bidder && nv.bidder, `Nach dem Gebot auf ${t.name} zeigt das Navi „${nv.label} · ${nv.distance}“ von „${nv.screen().bidder}“`);
    if (opening) {
      // erste Runde: ein naher Ort, nie der Startort, die Ansage zeigt nach vorn, und die Vorhersage stimmte
      const O = m.open;
      O.bids.push({ place: t.place, secs, kind: plan.kind, again: O.standT >= 0 });
      if (O.standT >= 0) O.changed++;
      if (plan.late) O.late++;
      O.dev = Math.max(O.dev, Math.abs(guess.secs - secs));
      O.minChoice = Math.min(O.minChoice, game.bidTargets().length);
      ok(t.place !== trip.home, `Erste Runde: Gebot auf den Startort ${t.name}`);
      ok(!nv.wende && !guess.wende, `Erste Runde: Zum Gebot auf ${t.name} sagt das Navi „Bitte wenden“ (bei s=${trip.s.toFixed(0)})`);
      ok(Math.abs(guess.secs - secs) < 1, `Erste Runde: ${t.name} vorhergesagt ${guess.secs.toFixed(1)} s, nach dem Gebot ${secs.toFixed(1)} s (bei s=${trip.s.toFixed(0)})`);
      ok(secs <= OPENING.secs + 1 || game.bidTargets().length <= OPENING.min, `Erste Runde: ${t.name} liegt ${secs.toFixed(0)} s entfernt (erlaubt ${OPENING.secs} s), obwohl ${game.bidTargets().length} Orte zur Wahl standen`);
      ok(!plan.late, 'Erste Runde: ein spätes Gebot kurz vor dem Ziel');
      if (inTown) O.townBids.push(game.townT);
      ok(!inTown || game.townT >= TOWN_HOLD, `Erste Runde: Ein Gebot nimmt ${before ? before.name : 'das Ziel'} weg, während der Wagen erst ${inTown ? fmt(game.townT, 0) : 0} s im Zielort fährt`);
    } else {
      // die nächste Runde findet immer ein Ziel: Von überall stehen genug Orte zur Wahl – in Übersee (heim führt nur ein
      // Flug) die Orte dort und die Flüge heim, sonst fast alle Orte der Karte
      const D = trip.distances();
      const fern = trip.home >= 0 && D.flights[stateOfNode(places[trip.home].node)] > 0;
      if (fern) {
        m.fernBids++;
        m.minFern = Math.min(m.minFern, game.bidTargets().length);
      } else {
        const wahl = game.bidTargets();
        if (nv.budget >= TAKT.max) {
          const soll = imTakt(nv, D);
          // Bisherige Untergrenze (neun Orte in Marseille, PR 277), wo die Karte sie hergibt.
          if (soll.size >= 8) ok(wahl.length >= 8, `Nur ${wahl.length} Orte standen bei einem Gebot zur Wahl`);
          ok(vollstaendig(nv, soll, wahl), `Gebot auf ${t.name}: ${wahl.length} Orte zur Wahl bei ${soll.size} im Takt, die Orte stimmen nicht`);
          m.minChoice = Math.min(m.minChoice, wahl.length);
        } else m.minLate = Math.min(m.minLate, wahl.length);
      }
      m.bands[km < 30 ? 0 : km <= 250 ? 1 : km <= 500 ? 2 : 3]++;
    }
    if (zone === 'fork') m.lockFork++;
    else if (zone === 'node') m.lockNode++;
    if (inTown) m.snatched++;
    if (plan.late) m.late++;
    if (!roundOpen) {
      roundOpen = true;
      m.firstN++;
      if (nv.bid === 10) m.first1++;
      ok(nv.bid <= 30, `Die Runde beginnt bei ${nv.bid} € statt bei einem Zehner`);
      // (die neue Runde beginnt im Bieterfenster nach der Folge; der Dauerstream bekommt sein Gebot spätestens an dessen Ende)
      if (arrivedT >= 0) {
        const wait = game.t - Math.max(arrivedT, tvEndT);
        m.firstWait.push(wait);
        ok(wait < AUKTION.window + 1, `Erstes Gebot der Runde erst ${wait.toFixed(1)} s nach der Folge (Bieterfenster ${AUKTION.window} s)`);
      }
    }
    m.maxGap = Math.max(m.maxGap, game.t - lastBidT);
    lastBidT = game.t;
    if (plan.kind === 'chaos') m.chaos++;
    else m.calm++;
    if (LOG) console.log(`  ${game.t.toFixed(0)} s: ${plan.kind}${plan.late ? ' (spät)' : ''} ${nv.bid.toFixed(2)} € → ${t.name}, ${km.toFixed(0)} km, Navi ${secs.toFixed(0)} s${zone ? ', Sperrzone ' + zone : ''}${inTown ? ', im Zielort weggeboten' : ''}`);
    promised.clear();
    pendingCheck = true;
    num.replan();
    lastPlan = { t: game.t, km, secs };
    return t;
  };
  // nach changeNavi steht fest, wann das nächste Gebot kommt: Bleibt das Ziel eine Weile stehen (wie im Spiel: > 6 s)?
  const changeNavi = game.changeNavi.bind(game);
  game.changeNavi = (siegenOverbid) => {
    changeNavi(siegenOverbid);
    const next = game.bidPlan;
    if (next.delay > 6 && nv.opening && m.open.standT < 0) Object.assign(m.open, { standT: game.t, standPlace: nv.target.place, calm: next.delay, drive: lastPlan.secs });
    if (next.delay > 6) {
      m.standing++;
      m.ratio += next.delay / lastPlan.secs;
      lastPlan.stand = { ratio: next.delay / lastPlan.secs, reached: false };
      m.stand.push(lastPlan.stand);
      if (LOG) console.log(`      … bleibt stehen: nächstes Gebot in ${next.delay.toFixed(0)} s (${(next.delay / lastPlan.secs).toFixed(2)} × Fahrzeit)`);
    }
  };
  const earn = game.earn.bind(game);
  game.earn = (amount, label, opts) => {
    if (label === 'Navi-Gebote') {
      m.earnN++;
      m.earnSum += amount;
    }
    return earn(amount, label, opts);
  };

  const onEvent = (e) => {
    if (e.type === 'arrive') {
      ok(nv.target && nv.target.place === e.place, `Zielpunkt in ${places[e.place].name}, aber das Navi-Ziel ist ${nv.target ? nv.target.name : 'offen'}`);
      m.spots++;
      spotT = game.t;
      promised.clear();
    } else if (e.type === 'pass') m.passed++;
    else if (e.type === 'transit') {
      // Überfahrten nur nach der ersten Runde (deren Gebote planen nur über Straßen, WorldNavi.overbid)
      ok(!nv.opening, `Die Fahrt nimmt in der ersten Runde eine Überfahrt: ${e.kind} nach ${nodes[e.to].name}`);
      m.transits[e.kind] = (m.transits[e.kind] || 0) + 1;
    }
    else if (e.type === 'fork' && e.wrong) {
      m.wrong++;
      promised.clear();
      // Wer dem Navi folgt, fährt nur dann „falsch“, wenn ein Gebot den Plan erst kurz vor der Gabelung gekippt hat
      const since = planSince.get(e.fork);
      const flipped = !!since && e.fork.s - since.s < J.lock;
      if (flipped) m.flipped++;
      ok(driver.miss > 0 || flipped, `Wer dem Navi folgt, fährt falsch: Gabelung bei s=${e.fork.s.toFixed(0)}, geplant ${e.planned}, gefahren ${e.taken}`);
    }
    if (LOG && (e.type === 'arrive' || e.type === 'pass' || (e.type === 'fork' && e.wrong))) console.log(`  ${game.t.toFixed(0)} s: ${e.type === 'arrive' ? 'Zielpunkt' : e.type}${e.place >= 0 ? ' ' + places[e.place].name : ''}${e.wrong ? ' (anders als angesagt)' : ''}${e.type === 'arrive' ? ' mit ' + p.kmh.toFixed(0) + ' km/h' : ''}`);
    game.onTrip(e);
  };

  const steps = Math.round((hours * 3600) / DT);
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  // (mehr(m): nach hours weiterfahren, höchstens noch einmal so lange, solange es true sagt – für Härtetests, die eine
  // Mindestzahl an Fällen brauchen, statt eines Keims, der sie zufällig liefert)
  for (let i = 0; (i < steps || (mehr && i < 2 * steps && mehr(m))) && !(firstRound && m.open.end); i++) {
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    // der Fahrer: folgt dem Navi (Ausfahrt nehmen, sonst mittlere Spur) – oder fährt an einer Ausfahrt vorbei
    let want = J.L0;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken) {
        // seit wann gilt der Plan für diese Gabelung? (Ein Gebot kann ihn noch auf dem Verzögerungsstreifen kippen.)
        const plan = f.forced ? 'exit' : trip.planFor(f);
        const known = planSince.get(f);
        if (!known || known.plan !== plan) planSince.set(f, { plan, s: trip.s });
        if (f.s - trip.s < J.decel - 10) {
          if (!sloppy.has(f)) sloppy.set(f, Math.random() < driver.miss);
          if (plan === 'exit' && !(sloppy.get(f) && !f.forced)) want = J.L0;
        }
      }
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look); // (Baustelle: in der Gasse, game/baustelle.js)
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), driver.cruise / 3.6);
    ctl.throttle = p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    // am Brunnen: Der Ungeduldige überspringt die Folge, sobald ihre Bauchbinde da ist (in main.js mit einer Taste)
    // der Parker hält in der ersten Runde gleich am Ortseingang des Ziels und wartet
    const parked = driver.park && nv.opening && nv.inTown;
    if (parked) Object.assign(ctl, { throttle: 0, brake: 1 });
    // der Durchroller hält am Ziel nicht an: Zwischen Zielpunkt und Halt gibt er weiter Strom, ohne den Begrenzer des
    // braven Fahrers (der bremst vor dem Halt), und rollt am Brunnen vorbei
    const rolling = driver.roll && !!nv.stopping;
    p.lawful = !rolling;
    if (rolling) Object.assign(ctl, { throttle: p.speed < 30 / 3.6 ? 1 : 0, brake: 0 });
    if (nv.opening && nv.inTown && m.open.townIn < 0) Object.assign(m.open, { townIn: game.t, townLeft: game.T.bid, townKm: nv.km });
    if (driver.duel) {
      if (nv.inTown && sec !== duelSec && trip.guidance().dist < 150) {
        // mal ein kurzer Schlagabtausch, mal ein langer; mal hastig, mal mit Sekunden zwischen den Geboten
        duelSec = sec;
        const hasty = Math.random() < 0.5;
        duelPace = hasty ? 0.25 + 0.25 * Math.random() : 0.6 + 2 * Math.random();
        m.duels++;
        game.eco.bids.chaos = 0;
        game.eco.bids.duel = hasty ? 10 + Math.floor(30 * Math.random()) : 1 + Math.floor(8 * Math.random());
        game.bidPlan = { increment: 10, delay: 0, kind: 'duel', first: true };
        game.T.bid = 0;
      } else if (sec === duelSec && !sec.spotDone && game.bidPlan.kind === 'duel' && game.T.bid > duelPace) game.T.bid = duelPace * (0.5 + 0.5 * Math.random());
      const f = sec.fork;
      if (sec.kind === 'ab' && f && f !== lockFork && !f.taken && f.branch && f.s - trip.s < 350 && nv.target) {
        lockFork = f;
        if (++lockForks % 10 === 0) game.T.bid = 0;
      }
    }
    game.offAutobahn = sec.kind !== 'ab';
    // der Lader plant bei jeder neuen Warnung den Ladestopp ein, den OMI nennt
    if (driver.stops) {
      if (game.akku.warns > warned) {
        m.warns++;
        if (trip.stop < 0 && trip.post < 0 && !game.charging) {
          game.akku.planStop();
          // (der Weg führt jetzt über den Park: Was das Navi hinter dem Horizont versprach, galt dem alten Weg)
          promised.clear();
          // (Taste L kommt hier, ehe OMIs Satz beginnt, und nimmt den wirklich nächsten Ladeplatz, auch abseits des Wegs –
          // nach ihrer Frage nähme sie den, den OMI nennt: Akku.angebot, stopp-test. Gezählt wird, was eingeplant ist, mit
          // nextRest, das dann nur ihn kennt)
          const r = trip.stop >= 0 || trip.post >= 0 ? trip.nextRest() : null;
          if (r && r.planned) {
            m.planned++;
            m.parkKm.push(r.km);
          }
        }
      }
      warned = game.akku.warns;
    }
    const tvBefore = game.tv;
    game.update(DT, ctl, camera);
    if (charging && !game.charging) {
      promised.clear();
      m.full += p.battery > 99.9 ? 1 : 0;
      ok(p.battery > 99.9 && !arrival.held, `Ladestopp vorbei mit ${p.battery.toFixed(1)} % Akku${arrival.held ? ', der Wagen wird noch gehalten' : ''}`);
    }
    charging = !!game.charging;
    m.minBattery = Math.min(m.minBattery, p.battery);
    // der Stream lädt sonst nie: verbraucht ist, was dem vollen Akku in diesem Schritt fehlt (der Lader zählt nicht)
    const used = driver.stops ? 0 : 100 - p.battery;
    m.akku.t += DT;
    m.akku.used += used;
    if (sec.kind === 'ab') {
      m.akku.abT += DT;
      m.akku.abUsed += used;
    }
    if (p.speed < 0.5) {
      m.akku.standT += DT;
      m.akku.standUsed += used;
    }
    if (!driver.stops) p.battery = 100;
    if (job.travel < 0 && game.stats.distance >= DIST_JOB.goal) job.travel = game.t;
    if (game.over) {
      ok(false, `Der Stream endet von selbst (${game.over.reason || 'ohne Grund'}) bei t=${game.t.toFixed(0)}`);
      break;
    }
    if (tvBefore && !game.tv) {
      const dur = game.t - tvT0;
      m.tvEnds++;
      m.maxTv = Math.max(m.maxTv, dur);
      m.minTv = Math.min(m.minTv, dur);
      tvEndT = game.t;
      ok(!arrival.held, 'Die Folge ist vorbei, aber der Wagen wird noch gehalten');
      // jede Folge läuft ganz (überspringen lässt sie sich nicht) und hat ihren Ruf genau einmal, zu seiner Zeit
      const said = calls.filter((c) => c.t >= tvT0 && c.t <= game.t);
      ok(said.length === 1 && said.every((c) => c.text === SCHOENER_BRUNNEN.say), `Folge von ${dur.toFixed(1)} s: ${said.length}× „Schöner Brunnen!“`);
      // (im Staffelfinale am Schönen Brunnen steht die Zeit der Folge still, solange Herr Schönnbrun erzählt: fin.x)
      const soll = TV.end + (tvBefore.fin && tvBefore.fin.x ? tvBefore.fin.x : 0);
      ok(Math.abs(dur - soll) < 2.5 * DT, `Folge von ${dur.toFixed(2)} s statt ${soll.toFixed(2)} s`);
      if (said.length) m.calls++;
    }
    const sBefore = trip.s;
    const evs = trip.update(p.s, p.x);
    num.step(evs, sBefore, !(pendingCheck || i % 10 === 0));
    for (let k = 0; k < evs.length; k++) onEvent(evs[k]);
    const rest = arrival.update(trip, evs, p.speed);
    if (rest && rest.type === 'charge') {
      // im Ladepark oder an der Ladesäule eines Orts: Halt neben der freien Säule, der Platzhalter lädt, dann geht es weiter
      m.charges++;
      if (rest.post >= 0) m.posts++;
      game.onTrip(rest);
      const at = rest.post >= 0 ? rest.sec.postS : rest.sec.spotS;
      ok(game.charging && arrival.held && Math.abs(at + PARK_STOP_AFTER - p.s) < 2, `Halt ${rest.post >= 0 ? 'an der' : 'im'} ${rest.name} ohne Laden (${(p.s - at).toFixed(1)} m hinter dem Haltepunkt)`);
    } else if (rest) {
      m.rests++;
      game.onTrip(rest);
      ok(game.tv && game.tv.place === rest.place && arrival.held, 'Halt am Brunnen ohne BrunnenTV-Folge');
    }
    if (!tvBefore && game.tv) {
      // Ankunft: Der Wagen steht am Brunnen des Ziels (die Welt meldet den Halt, oder das Spiel stellt ihn selbst fest)
      halting = false;
      m.arrivals++;
      if (!rest) m.late2++;
      ok(p.speed < 0.2 && game.t - spotT < 15, `BrunnenTV bei ${p.kmh.toFixed(0)} km/h, ${(game.t - spotT).toFixed(1)} s nach dem Zielpunkt`);
      if (!m.open.end) Object.assign(m.open, { end: 'folge', endT: game.t, kept: m.open.changed === 0 && game.tv.place === m.open.standPlace });
      arrivedT = game.t;
      tvEndT = -1;
      roundOpen = false;
      if (lastPlan) m.legs.push({ km: lastPlan.km, navi: lastPlan.secs, secs: game.t - lastPlan.t });
      if (lastPlan && lastPlan.stand) lastPlan.stand.reached = true;
      tvT0 = game.t;
      // ab jetzt gilt „Ziel erreicht“, und der rote Balken nennt keinen Bieter mehr: Die neue Runde ist offen
      // (das Ziel ist der Brunnen des Orts: „Ziel erreicht: Marktbrunnen, Würzburg“)
      ok(!nv.shown && nv.waitLine.includes('Ziel erreicht: ' + goalName(places[game.tv.place])) && nv.screen().wait === '⛲ Ziel erreicht: ' + goalName(places[game.tv.place]) && nv.screen().bidder === '', 'Am Brunnen angekommen, aber die Anzeigen nennen noch ein Ziel oder einen Bieter');
      if (LOG) console.log(`  ${game.t.toFixed(0)} s: steht am Brunnen von ${places[game.tv.place].name}${rest ? '' : ' (knapp hinter dem Haltepunkt)'}`);
    } else if (nv.stopping) {
      halting = true;
      // bis der Wagen steht, nennen HUD-Zeile und roter Balken noch Ziel, Gebot und Bieter der Runde
      ok(nv.shown === nv.stopping && nv.label === nv.stopping.goal && nv.distance === '0 m' && nv.screen().bidder === nv.bidder, 'Zwischen Zielpunkt und Halt zeigen die Anzeigen nicht mehr das Ziel der Runde');
    } else if (halting) {
      // am Brunnen vorbeigerollt: keine Ankunft, die Runde läuft weiter
      halting = false;
      m.rolled++;
      if (!m.open.end) Object.assign(m.open, { end: 'vorbei', endT: game.t });
      ok(nv.missed && !game.roundNew && game.T.bid <= 3.1, 'Vorbeigerollt, aber das Spiel wartet nicht auf das nächste Gebot der Runde');
      ok(!nv.shown && nv.waitLine.includes('vorbeigerollt') && nv.screen().bidder === '', 'Vorbeigerollt, aber die Anzeigen sagen es nicht');
    }
    // kein Hänger: außerhalb der Folge kommt der Wagen voran
    if (game.tv || parked || game.charging) {
      progressS = p.s;
      progressT = game.t;
    } else if (game.t - progressT > 60) {
      ok(p.s - progressS > 300, `Der Wagen steht: ${(p.s - progressS).toFixed(0)} m in 60 s bei s=${p.s.toFixed(0)} (${trip.section.kind}, Limit ${(lim.vmax * 3.6).toFixed(0)} km/h, Halt ${arrival.pending ? 'geplant' : arrival.held ? 'gehalten' : 'frei'}, Ziel ${nv.target ? nv.target.name : nv.stopping ? 'bremst für ' + nv.stopping.name : 'offen'})`);
      progressS = p.s;
      progressT = game.t;
    }
    // Navi und Welt: gleich nach jedem Gebot und sonst dreimal je Sekunde
    if (pendingCheck || i % 10 === 0) {
      nav.update(pendingCheck ? DT : 10 * DT);
      for (const e of nav.events) if (e.type === 'reroute') m.reroutes++;
      checkNavi(trip, nav, promised, m.navi, pendingCheck ? 'nach einem Gebot' : 'unterwegs');
      pendingCheck = false;
    }
  }
  // jeder Leser nimmt dieselbe Strecke: Kilometerzähler, Statistik der Aufträge, Abspann
  ok(Math.abs(game.odometer - trip.km * 1000) < 1e-6 && game.odometer - game.stats.distance >= 0 && game.odometer - game.stats.distance < 100, `Kilometerzähler ${game.odometer} m, Statistik ${game.stats.distance} m, Fahrt ${trip.km} km`);
  m.job = job;
  // Kasse: jedes Gebot genau einmal
  ok(m.earnN === m.bids && m.bids === game.stats.naviChanges && m.bids === nv.changes, `Gebote ${m.bids}, davon verbucht ${m.earnN} (Statistik ${game.stats.naviChanges})`);
  ok(Math.abs(m.earnSum - m.bidSum) < 0.005 && Math.abs((game.breakdown['Navi-Gebote'] || 0) - m.bidSum) < 0.005, `Summe der Gebote ${m.bidSum.toFixed(2)} €, verbucht ${m.earnSum.toFixed(2)} €`);
  // (die Bauchbinde kommt TV.card nach dem Halt: endet der Stream gleich nach einer Ankunft, fehlt die letzte)
  const cardDue = m.arrivals - (game.tv && game.brunnenT() < TV.card ? 1 : 0);
  ok(game.stats.naviReached === m.arrivals && game.stats.brunnenTV === m.arrivals && tvCards.filter((c) => c.n > 0).length === cardDue, `Ankünfte ${m.arrivals}, gezählt ${game.stats.naviReached}; Folgen gezählt ${game.stats.brunnenTV}, Bauchbinden ${tvCards.filter((c) => c.n > 0).length}`);
  ok(m.arrivals === m.rests + m.late2, `${m.arrivals} Ankünfte, aber ${m.rests} Halte der Welt und ${m.late2} knapp dahinter`);
  ok(m.spots - m.arrivals - m.rolled >= 0 && m.spots - m.arrivals - m.rolled <= 1, `${m.spots} Zielpunkte, aber ${m.arrivals} Ankünfte und ${m.rolled}× vorbeigerollt`);
  ok(m.tvEnds >= m.arrivals - 1, `${m.arrivals} Folgen begonnen, ${m.tvEnds} beendet`);
  ok(firstRound || m.minLate >= 2, `Nur ${m.minLate} Orte standen bei einem späten Gebot der Runde zur Wahl`);
  ok(!m.fernBids || m.minFern >= OPENING.min, `In Übersee standen bei einem Gebot nur ${m.minFern} Orte zur Wahl`);
  ok(m.open.minChoice >= OPENING.min, `Erste Runde: nur ${m.open.minChoice} Orte standen zur Wahl`);
  ok(nv.opening === !m.open.end, `Erste Runde ${m.open.end ? 'vorbei (' + m.open.end + ')' : 'offen'}, das Navi sagt ${nv.opening ? 'offen' : 'vorbei'}`);
  // (endet der Stream mitten im letzten Duell, bevor der Wagen den Brunnen erreicht, ist dort nichts zu prüfen)
  m.duelCut = duelSec && !duelSec.spotDone && nv.target && nv.target.place === duelSec.place ? 1 : 0;
  // Route des Abspanns (routelog.js): Die genommenen Abschnitte zählen zusammen den Kilometerzähler, jede Folge und
  // jeder Ladestopp hat seine Marke in der Reihenfolge der Fahrt; das BrunnenTV-Album (album.js) hat jede Folge
  const odo = game.odometer;
  if (!game.over) game.end('quit');
  const R = game.over.route;
  const sumKm = R.secs.reduce((a, c) => a + c.km, 0);
  ok(Math.abs(sumKm * 1000 - odo) < 1e-3 && Math.abs(R.km * 1000 - odo) < 1e-3 && R.secs.every((c) => c.km >= 0), `Route ${sumKm.toFixed(3)} km in ${R.secs.length} Abschnitten, Zähler ${(odo / 1000).toFixed(3)} km`);
  const tvMarks = R.marks.filter((k) => k.type === 'brunnen');
  ok(tvMarks.length === game.stats.brunnenTV && tvMarks.every((k, i) => k.n === i + 1 && R.secs.some((c) => c.kind === 'stadt' && c.place === k.place)), `Route: ${tvMarks.length} Folgen-Marken für ${game.stats.brunnenTV} Folgen`);
  ok(R.marks.filter((k) => k.type === 'laden').length === m.charges && R.marks.every((k, i) => k.km <= R.km + 1e-9 && (!i || k.km >= R.marks[i - 1].km)), `Route: ${R.marks.filter((k) => k.type === 'laden').length} Lade-Marken für ${m.charges} Ladestopps, Zählerstände ${R.marks.map((k) => k.km.toFixed(1))}`);
  const A = game.save.album || { n: 0, list: [] };
  ok(A.n === game.stats.brunnenTV && A.list.length === A.n && A.list.every((e, i) => e.n === i + 1 && e.p === places[tvMarks[i].place].key && e.t === game.streamT && e.u >= 10 * 60), `Album: ${A.n} Folgen, ${A.list.length} Einträge für ${game.stats.brunnenTV} Folgen`);
  m.routeSecs = R.secs.length;
  m.hours = game.t / 3600;
  m.km = (p.s - trip.cur.s0) / 1000;
  m.roadKm = p.s / 1000;
  m.tripKm = trip.km;
  m.money = game.money;
  return m;
}

// --- Die Streams ---------------------------------------------------------------------------------------------------
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ',');
/** Die Zahlen passen zusammen: was in einem Stream geprüft wurde und was die echten Straßen zu den Kilometern beitragen. */
function numbersLine(m) {
  const N = m.num;
  const all = N.edgeKm + N.feederKm + N.realKm;
  const by = Object.entries(N.realBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${fmt(v, 0)}`).join(', ');
  return (
    `Die Zahlen passen zusammen: ${N.steps} Schritte, ${fmt(m.tripKm, 0)} Reisekilometer auf ${fmt(m.roadKm, 0)} km Straße · ${N.falls}× fiel die Entfernung zum Ziel genau wie der Zähler stieg (${N.hops}× dazu um eine Überfahrt; größter Fehler ${N.maxErr.toExponential(1)} km), ${N.plans} neue Pläne` +
    ` · Anzeige in km ${N.kms}× (davon ${N.kmReal}× auf echter Straße über ${BOARD_M} m: „1,2 km“ statt „1150 m“), in Metern ${N.metres}× (nur auf echter Straße bis ${BOARD_M} m), ${N.units} Wechsel km → m (größter Sprung der Zahl ${fmt(N.unitDrop, 0)} m, erlaubt 100 m)` +
    ` · ${N.sums}× Ziel = Handlung + Rest, ${N.same}× im Zielort dieselbe Zahl auf Ansage, Kärtchen und HUD-Zeile, Ausfahrt ${N.calm}× als Vorschau in km und ${N.near}× in Metern, ${N.boards} Vorwegweiser, ${N.parkBoards} Ladepark-Tafeln und ${N.beacons} Baken mit der Zahl der Ansage, ${N.nextBoards} Vorwegweiser = nächste Ausfahrt im Navi` +
    ` · ${N.tables} Entfernungstafeln, ${N.tableRows} nannten das Ziel (größte Abweichung ${fmt(N.tableDev, 2)} km)` +
    ` · ${N.edges} Kanten = ${fmt(N.edgeKm, 0)} km laut Karte, Zubringer ${fmt(N.feederKm, 0)} km, echte Straße ${fmt(N.realKm, 0)} km (${fmt((100 * N.realKm) / Math.max(all, 1e-9), 1)} %: ${by})` +
    `\n    Uhr = Reisezeit: ${fmt(N.clockMove / 3600, 2)} h der Uhr in Fahrt für ${fmt(N.clockKm, 0)} Reisekilometer (Uhr × Tempo = Reisemeter, größter Fehler ${N.clockErr.toExponential(1)} m), ${fmt(N.clockStand / 60, 1)} min im Stand wie die echte Zeit` +
    ` · Ankunftszeit beim Gebot gegen die Uhr am Zielpunkt: ~30 km ${drift(N, 18, 45)} · ~100 km ${drift(N, 75, 130)} · ~250 km ${drift(N, 190, 320)}`
  );
}
/** Wie weit die Ankunftszeit vom Gebot bis zum Zielpunkt lief (Minuten der Uhr; − = früher da als angesagt). */
function drift(N, a, b) {
  const L = N.etaLegs.filter((l) => l.km >= a && l.km < b);
  if (!L.length) return '–';
  const d = L.map((l) => l.drift);
  const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '±') + fmt(Math.abs(x), 1);
  return `${sgn(d.reduce((s, x) => s + x, 0) / d.length)} min (${sgn(Math.min(...d))} bis ${sgn(Math.max(...d))}, ${L.length}×)`;
}
// Akku (REISE.md A5, Entscheidung der Projektleitung vom 19.11.): Ein voller Akku reicht für etwa 8 bis 12 Minuten
// zügiger Fahrt, auch im Stand verbraucht der Stream etwas. Das Modell des Wagens (Player.update) trifft das (3 h je
// Fahrer: im ganzen Stream 9,8 / 11,0 / 12,0 min, auf der offenen Autobahn 7,3 / 9,4 / 11,5 min, im Stand 16,7 min).
// Seit dem 27.11.2026 sinkt der Akku halb so schnell (Besitzer: „etwa 50 % langsamer“, data.js AKKU_TEMPO): doppelt so
// lange (gemessen 19,8 / 22,2 / 24,2 min im Stream, 15,8 / 19,6 / 23,2 min auf der Autobahn). Grenzen in Minuten je
// 100 %, die ursprünglichen geteilt durch AKKU_TEMPO:
const AKKU_BOUNDS = { stream: [8 / AKKU_TEMPO, 13 / AKKU_TEMPO], ab: [6.5 / AKKU_TEMPO, 13 / AKKU_TEMPO] };
// Einnahmen je Minute (das Geld am Ende des Streams, nach allen Kosten, durch seine Minuten), gemessen am 16.12.2026
// mit den Startwerten unten: 592 / 404 / 228 €/min. Die Grenzen lassen dem Tuning Raum (die Hälfte bis das Doppelte);
// ein Einheiten- oder Faktorfehler im Geld (Cent statt Euro, eine Uhr der Kasse um eine Zehnerpotenz daneben) fällt
// auf. Bis dahin maß der Prüfstand die Zahl nur (Code-Audit 9, Befund WT5, 16.12.2026). Den Maßstab der Aktivität
// (economy.js activity) prüft geld-test: Hier stünde er nach wenigen Minuten ohnehin am Deckel.
const GELD_JE_MIN = { zügig: 592, mittel: 404, gemütlich: 228 };
// Minuten, die 100 % Akku reichen (aus dem Verbrauch je Sekunde)
const akkuMin = (used, t) => (used > 0 ? (100 / (used / t)) / 60 : Infinity);
function akkuLine(a) {
  return `Akku: 100 % reichen im ganzen Stream ${fmt(akkuMin(a.used, a.t), 1)} min, auf der offenen Autobahn ${fmt(akkuMin(a.abUsed, a.abT), 1)} min` +
    ` (${fmt((100 * a.abT) / a.t, 0)} % der Zeit), im Stand ${fmt(akkuMin(a.standUsed, a.standT), 1)} min (${fmt((100 * a.standT) / a.t, 0)} % der Zeit)`;
}
const rows = [];
const t0 = Date.now();
DRIVERS.forEach((driver, k) => {
  if (LOG) console.log(driver.name + ':');
  const m = stream(driver, HOURS, 4711 + k);
  rows.push({ driver, m });
});
for (const { driver, m } of rows) {
  const h = m.hours;
  const a = m.akku;
  if (a.t >= 600 && a.abT >= 300) {
    const [st, ab] = [akkuMin(a.used, a.t), akkuMin(a.abUsed, a.abT)];
    ok(st >= AKKU_BOUNDS.stream[0] && st <= AKKU_BOUNDS.stream[1], `Akku, ${driver.name}: 100 % reichen im Stream ${fmt(st, 1)} min (erlaubt ${AKKU_BOUNDS.stream.join(' bis ')})`);
    ok(ab >= AKKU_BOUNDS.ab[0] && ab <= AKKU_BOUNDS.ab[1], `Akku, ${driver.name}: 100 % reichen auf der Autobahn ${fmt(ab, 1)} min (erlaubt ${AKKU_BOUNDS.ab.join(' bis ')})`);
  }
  // fuhr dieser Stream über eine Überfahrt, hat das Navi sie auch angesagt (Durchsicht DA4, L3: Die Prüfung der Ansage
  // stand in einem Zweig, der ohne Ansage nie lief)
  const ueber = Object.values(m.transits).reduce((a, b) => a + b, 0);
  ok(!ueber || m.navi.transit >= ueber, `Navi, ${driver.name}: ${ueber} Überfahrten gefahren, ${m.navi.transit}× „Überfahrt voraus“ angesagt`);
  const geld = GELD_JE_MIN[driver.name];
  if (HOURS >= 3) ok(m.money / h / 60 >= geld / 2 && m.money / h / 60 <= geld * 2, `Einnahmen, ${driver.name}: ${fmt(m.money / h / 60, 2)} €/min (erlaubt ${geld / 2} bis ${geld * 2}, gemessen ${geld})`);
  const legs = (a, b) => {
    const L = m.legs.filter((l) => l.km >= a && l.km < b);
    if (!L.length) return '–';
    const avg = (f) => L.reduce((s, l) => s + f(l), 0) / L.length;
    return `${fmt(avg((l) => l.secs), 0)} s (Navi ${fmt(avg((l) => l.navi), 0)} s, ${L.length}×)`;
  };
  // stehende Ziele nach Ruhe/Fahrzeit: wie viele davon erreicht wurden
  const band = (a, b) => {
    const L = m.stand.filter((x) => x.ratio >= a && x.ratio < b);
    return `Ruhe ${a ? '≥ ' + fmt(a, 2) : '< ' + fmt(b, 2)}${a && b < 9 ? ' bis ' + fmt(b, 2) : ''} × Fahrzeit: ${L.filter((x) => x.reached).length} von ${L.length}`;
  };
  const tot = m.bands.reduce((a, b) => a + b, 0) || 1;
  console.log(
    `${driver.name} (${driver.cruise} km/h): ${fmt(h)} h, ${fmt(m.roadKm, 0)} km Straße · Ankünfte ${m.arrivals} (${fmt(m.arrivals / h)}/h), alle mit BrunnenTV` +
      ` · Gebote ${m.bids} (${fmt(m.bids / h / 60, 2)}/min, ${fmt(m.bidSum / h / 60, 2)} €/min), je Ankunft ${fmt(m.bids / Math.max(1, m.arrivals))}` +
      ` · ${m.standing} Ziele blieben stehen (Ruhe im Mittel ${fmt(m.ratio / Math.max(1, m.standing), 2)} × Fahrzeit), erreicht ${fmt((100 * m.arrivals) / Math.max(1, m.standing), 0)} %` +
      ` (${band(0, 0.9)} · ${band(0.9, 1.15)} · ${band(1.15, 9)})` +
      ` · ruhige Gebote ${m.calm}, im Chaos ${m.chaos}, spät ${m.late}, im Zielort weggeboten ${m.snatched}, am Brunnen vorbeigerollt ${m.rolled}, knapp hinter dem Haltepunkt gestanden ${m.late2}` +
      ` · längste Pause ${fmt(m.maxGap, 0)} s · Folge ${fmt(m.minTv)}–${fmt(m.maxTv)} s` +
      ` · erstes Gebot nach der Folge ${fmt([...m.firstWait].sort((a, b) => a - b)[m.firstWait.length >> 1] ?? NaN)} s (Median), höchstens ${fmt(Math.max(0, ...m.firstWait))} s` +
      `\n    Fahrzeit zum Ziel: ~30 km ${legs(18, 45)} · ~100 km ${legs(75, 130)} · ~250 km ${legs(190, 320)}` +
      `\n    Ziele nach Entfernung: <30 km ${fmt((100 * m.bands[0]) / tot, 0)} % · bis 250 km ${fmt((100 * m.bands[1]) / tot, 0)} % · bis 500 km ${fmt((100 * m.bands[2]) / tot, 0)} % · weiter ${fmt((100 * m.bands[3]) / tot, 0)} %` +
      ` · zur Wahl standen stets ≥ ${m.minChoice} Orte (spät in der Runde ≥ ${m.minLate})${m.fernBids ? ` (in Übersee ${m.fernBids} Gebote, ≥ ${m.minFern} Orte)` : ''}${Object.keys(m.transits).length ? ' · Überfahrten ' + Object.entries(m.transits).map(([k, v]) => `${v}× ${k}`).join(', ') : ''} · in Sperrzonen geboten: ${m.lockFork} vor Gabelungen, ${m.lockNode} vor Knoten · an der Gabelung anders als angesagt ${m.wrong}× (${m.flipped}× kippte ein Gebot den Plan kurz davor) · Einnahmen ${fmt(m.money / h / 60, 2)} €/min` +
      ` · Auftrag „${DIST_JOB.text}“ nach ${fmt(m.job.travel, 0)} s` +
      `\n    ${akkuLine(m.akku)}` +
      `\n    Navi und Welt: ${m.navi.checks} Ansagen geprüft (${m.navi.exit} Ausfahrten, ${m.navi.far} hinter dem Horizont, ${m.navi.farKept} davon eingelöst, ${m.navi.arrive} Ziel voraus, ${m.navi.transit} Überfahrt voraus, ${m.navi.wende}× „dann wenden“), ${m.reroutes} Neuberechnungen` +
      `\n    ${numbersLine(m)}`,
  );
}
// Härtetest: Bieterduell auf den letzten Metern
{
  if (LOG) console.log(DUELLIST.name + ':');
  // (genug Duelle, Ankünfte und – mit den Streams davor – Gebote in Sperrzonen, um etwas zu prüfen: Fehlen nach HOURS
  // Stunden welche, fährt der Stream weiter, statt dass ein Startwert gesucht wird, der sie zufällig liefert – mit Keim
  // 843 und 844 fiel der Härtetest je nach fremder Änderung durch, CI-Prüfung vom 08.12.2026)
  const mit = (x, zone) => rows.reduce((s, r) => s + r.m[zone], x[zone]);
  const m = stream(DUELLIST, HOURS, 844, false, (x) => x.duels < 10 || x.arrivals < 3 || mit(x, 'lockFork') < SPERR.gabel || mit(x, 'lockNode') < SPERR.knoten);
  console.log(
    `${DUELLIST.name}: ${fmt(m.hours)} h, ${m.duels} Duelle auf den letzten 150 m, ${m.bids} Gebote · danach ${m.arrivals}× am Brunnen gestanden (BrunnenTV;` +
      ` ${m.late2}× knapp hinter dem Haltepunkt), ${m.rolled}× vorbeigerollt, ${m.duels - m.duelCut - m.spots}× war das Ziel am Brunnen gerade ein anderes` +
      `${m.duelCut ? ' (das letzte Duell lief noch, als der Stream endete)' : ''}` +
      ` · in Sperrzonen geboten: ${m.lockFork} vor Gabelungen, ${m.lockNode} vor Knoten · an der Gabelung anders als angesagt ${m.wrong}× (${m.flipped}× kippte ein Gebot den Plan kurz davor)` +
      `\n    ${numbersLine(m)}`,
  );
  ok(m.rolled === 0 && m.duels - m.duelCut <= m.spots, `Duell im Zielort nach dem Zuschlag: ${m.rolled}× vorbeigerollt, ${m.duels - m.duelCut - m.spots}× war das Ziel am Brunnen ein anderes`);
  if (HOURS >= 3) ok(m.duels >= 10 && m.arrivals >= 3, `Duell im Zielort: zu wenig geprüft (${m.duels} Duelle, ${m.arrivals} Ankünfte, ${m.late2} knapp dahinter)`);
  rows.push({ driver: DUELLIST, m });
}
// Ladestopps: Wer bei OMIs Warnung den genannten Ladeplatz einplant, läuft nie leer (OMI rechnet je Meter Straße und
// schaut über das Ziel hinaus, Game.reachable; gemessen mit den Startwerten 5101–5145: kleinster Akku 7,6 %, mit den
// Ladesäulen der Orte bei 5101–5103 13,1 %). Unter 3 % hieße: Was OMI nannte, lag weiter weg, als sie dachte (so
// ein Park an einer Ausfahrt, deren Zweig in der Sperrzone schon in einen Ort führte).
// Seit den Autobahnringen (26.11.2026) läuft 5103 leer, aus einem anderen Grund: OMI nennt bei 65 % die Ladesäule im
// Zielort Bad Vilbel als letzte in Reichweite, 2 km davor setzt ein Gebot ein neues Ziel, die Säule liegt nicht mehr
// am Weg und entfällt (trip.setTarget). OMI warnt jetzt sofort neu (akku.js), doch bei 35 % liegt nichts mehr in
// Reichweite. Eine Ladesäule als Zwischenziel wie einen Park zu behalten, ist offen; gefahren werden 5101, 5102, 5104.
{
  const runs = [0, 1, 3].map((k) => stream(LADER, LADE_MIN / 60, 5101 + k));
  const all = (f) => runs.reduce((a, m) => a + f(m), 0);
  const minB = Math.min(...runs.map((m) => m.minBattery));
  const km = runs.flatMap((m) => m.parkKm).sort((a, b) => a - b);
  for (const m of runs) ok(m.minBattery > 3 && m.charges >= 1 && m.full >= m.charges - 1, `Lader: kleinster Akku ${fmt(m.minBattery, 1)} %, ${m.charges} Ladestopps, ${m.full} davon voll geladen`);
  ok(all((m) => m.planned) >= 3 && all((m) => m.charges) >= 3, `Lader: zu wenig geprüft (${all((m) => m.planned)} eingeplant, ${all((m) => m.charges)} geladen)`);
  console.log(
    `${LADER.name}: ${runs.length} × ${LADE_MIN} min, ${all((m) => m.warns)} Warnungen OMIs, ${all((m) => m.planned)} Ladestopps eingeplant (Weg dorthin ${km.length ? fmt(km[0], 0) + '–' + fmt(km[km.length - 1], 0) : '–'} km), ` +
      `${all((m) => m.charges)}× an einer Säule gehalten und voll geladen (${all((m) => m.posts)}× an der Ladesäule eines Orts), kleinster Akku ${fmt(minB, 1)} % · ${fmt(all((m) => m.roadKm), 0)} km Straße, ${fmt(all((m) => m.tripKm), 0)} Reisekilometer`,
  );
}
// --- Im Tempo des Navis steht die Ankunftszeit still ------------------------------------------------------------------
// Ein gedachtes Auto (MapDemo) fährt je Abschnitt genau das Tempo, das die Fahrt dort annimmt, die Uhr läuft wie im
// Spiel (Game.travelStep): Uhr + Reisezeit des Rests bleibt vom Gebot bis zum Zielpunkt stehen – bis auf die
// Schritte über eine Abschnittsgrenze, in denen das Auto noch im Tempo des alten Abschnitts fährt.
const ETA_TOL = 3; // Sekunden der Uhr auf einer ganzen Fahrt
function atNaviPace(seed, lo, hi) {
  const R = mulberry32(seed);
  const demo = new MapDemo({ rng: R }); // Start in Erlensee wie im Spiel
  const trip = demo.trip;
  const G = { world: { trip: () => trip }, travel: null };
  const D = trip.distances();
  const pool = places.filter((p) => D.toPlace(p.i).km > lo && D.toPlace(p.i).km < hi);
  let goal = -1;
  while (pool.length && !isFinite(trip.reach().km)) {
    goal = pool.splice(Math.floor(R() * pool.length), 1)[0].i;
    trip.setTarget(goal, true);
  }
  const km = trip.reach().km;
  let clock = 0;
  let eta0 = NaN;
  let dev = 0;
  for (let k = 0; k < 400000 && trip.target === goal; k++) {
    clock += Game.prototype.travelStep.call(G, DT).secs;
    const eta = clock + trip.reach().clock;
    if (k === 0) eta0 = eta;
    dev = Math.max(dev, Math.abs(eta - eta0));
    demo.advance(PROFILES[trip.section.profile].pace * DT, DT);
  }
  clock += Game.prototype.travelStep.call(G, DT).secs; // der letzte Schritt bis zum Zielpunkt
  ok(trip.target !== goal, `Im Tempo des Navis nicht nach ${places[goal].name} gekommen`);
  ok(dev < ETA_TOL && Math.abs(clock - eta0) < ETA_TOL, `Im Tempo des Navis nach ${places[goal].name} (${fmt(km, 0)} km): Ankunftszeit läuft um ${fmt(dev, 1)} s, angekommen ${fmt(clock - eta0, 1)} s nach der Ansage`);
  return { name: places[goal].name, km, dev, end: clock - eta0, h: clock / 3600 };
}
{
  const runs = [];
  for (let r = 0; r < 3; r++) for (const [lo, hi] of [[20, 40], [80, 120], [200, 300]]) runs.push(atNaviPace(900 + r, lo, hi));
  console.log(
    `Im Tempo des Navis (${runs.length} Fahrten, ${runs.map((x) => fmt(x.km, 0)).join(' / ')} km): die Ankunftszeit lief höchstens ${fmt(Math.max(...runs.map((x) => x.dev)), 2)} s weg,` +
      ` am Zielpunkt zeigte die Uhr die angesagte Zeit auf ${fmt(Math.max(...runs.map((x) => Math.abs(x.end))), 2)} s genau (erlaubt ${ETA_TOL} s)`,
  );
}

// --- Die erste Runde führt zu einem Brunnen ---------------------------------------------------------------------------
// Viele Streams von höchstens zehn Minuten je Fahrer, jeder mit eigenem Startwert, jeder bis zum ersten Halt an einem
// Brunnen. Gemessen wird, wie oft der Wagen am Brunnen des Ziels steht, das nach dem Bieter-Chaos stehen blieb, bevor
// ein Gebot es änderte („gehalten“), wie oft die erste Runde überhaupt mit einer Folge endet, und nach wie vielen
// echten Sekunden ab dem Start der Wagen steht. Gewollt sind etwa neun von zehn gehaltenen Zielen beim zügigen Fahrer,
// drei von vier beim mittleren und mindestens die Hälfte beim gemütlichen (gemessen mit je 300: 93, 80 und 63 %; die
// 60 Streams von npm test messen 97, 75 und 63 %). Die Gebote nach dem Chaos nennen auch, wie weit ihre Ziele lagen:
// Seit OPENING.min 2 statt 4 liegen 24 bis 32 % (vorher 33 bis 47 %) weiter als OPENING.secs, dort war nichts
// anderes so nah; an den Halten ändert das nichts (gemütlich weiter 5 % ohne Halt in zehn Minuten: Er verliert das
// erste Ziel vor der Ankunft, und für das zweite reicht die Zeit nicht). Die Grenzen (Anteile in Prozent, Sekunden;
// p90: höchstens ein Zehntel der Streams braucht länger) lassen dem Zufall von 60 Streams Luft und gelten ab
// OPENINGS = 60; wer an OPENING, OPENING_CALM oder den Pausen des Chaos dreht, sieht hier, was es mit den ersten
// Minuten macht.
// Seit dem Ziel-Takt (19.12.2026, der Eigentümer: das erste Ziel „durchschnittlich in 7min“) liegt das erste Ziel 4 bis
// 8 Minuten entfernt statt höchstens 4,5, und die Runde hat höchstens TAKT.erste Sekunden: Die Zeiten bis zum Halt sind
// darum länger, die Streams hier zwölf statt zehn Minuten.
// Die gehaltenen Ziele, gemessen am 22.12.2026 mit fünf Verschiebungen des Zufalls (tools/ruettel.mjs, je 300 Streams):
// 94, 87 und 79 %. Bei 60 Streams streut das um 3, 4½ und 5½ Punkte (Standardfehler), und jede Grenze hier liegt
// dreieinhalb davon unter ihrem Wert. Bis dahin stand die des mittleren bei 85, keinen halben Standardfehler darunter:
// Sie fiel ungefähr jedes dritte Mal durch, ohne dass sich im Spiel etwas geändert hatte. Was alle drei Fahrer
// zusammen verlieren, fängt OPEN_KEPT: Über 180 Streams sind es 87 %, und die streuen nur um 2½ Punkte.
const OPEN_BOUNDS = {
  'zügig': { kept: 82, episode: 95, median: 480, p90: 600 },
  mittel: { kept: 71, episode: 90, median: 510, p90: 660 },
  'gemütlich': { kept: 60, episode: 82, median: 560, p90: Infinity },
};
const OPEN_KEPT = 78;
const OPEN_MIN = 12 / 60; // Stunden: zwölf Minuten je Stream
if (OPENINGS > 0) {
  const tOpen = Date.now();
  const drawn = new Map(); // Ort → {bids, stand, reached} über alle Fahrer
  const row = (place) => drawn.get(place) || drawn.set(place, { bids: 0, stand: 0, reached: 0 }).get(place);
  let dev = 0;
  DRIVERS.forEach((driver, k) => {
    const runs = [];
    for (let r = 0; r < OPENINGS; r++) runs.push(stream(driver, OPEN_MIN, 20000 + 1000 * k + r, true).open);
    const share = (f) => (100 * runs.filter(f).length) / runs.length;
    const times = runs.filter((o) => o.end === 'folge').map((o) => o.endT).sort((a, b) => a - b);
    // Median und neuntes Dezil über alle Streams: einer ohne Halt in OPEN_MIN zählt als „später“
    const q = (p) => {
      const i = Math.ceil(p * runs.length) - 1;
      return i < times.length ? times[i] : Infinity;
    };
    for (const o of runs) {
      for (const b of o.bids) row(b.place).bids++;
      if (o.standPlace >= 0) row(o.standPlace).stand++;
      if (o.kept) row(o.standPlace).reached++;
      dev = Math.max(dev, o.dev);
    }
    const chaos = runs.reduce((n, o) => n + o.bids.filter((b) => b.kind === 'chaos').length, 0) / runs.length;
    const standT = runs.reduce((n, o) => n + o.standT, 0) / runs.length;
    const calm = runs.reduce((n, o) => n + o.calm / o.drive, 0) / runs.length;
    const kept = share((o) => o.kept);
    const episode = share((o) => o.end === 'folge');
    const sec = (x) => (isFinite(x) ? fmt(x, 0) + ' s' : 'über ' + fmt(OPEN_MIN * 3600, 0) + ' s');
    // die Gebote nach dem Chaos: wie weit (Sekunden im Tempo des Navis vom Wagen aus) liegen ihre Ziele?
    const again = runs.flatMap((o) => o.bids.filter((b) => b.again).map((b) => b.secs)).sort((a, b) => a - b);
    const againLine = again.length
      ? `, ihre Ziele ${fmt(again[Math.floor(again.length / 2)], 0)} s (Median) bis ${fmt(again[again.length - 1], 0)} s entfernt, ${fmt((100 * again.filter((s) => s > OPENING.secs + 1).length) / again.length, 0)} % weiter als ${OPENING.secs} s`
      : '';
    console.log(
      `Erste Runde, ${driver.name} (${driver.cruise} km/h), ${runs.length} Streams zu ${fmt(OPEN_MIN * 60, 0)} min: am Brunnen des stehenden Ziels, bevor ein Gebot es änderte, ${fmt(kept, 0)} %` +
        ` · erste Runde endet mit einer Folge ${fmt(episode, 0)} % (vorbeigerollt ${fmt(share((o) => o.end === 'vorbei'), 0)} %, kein Halt in ${fmt(OPEN_MIN * 60, 0)} min ${fmt(share((o) => !o.end), 0)} %)` +
        ` · der Wagen steht nach ${sec(q(0.5))} (Median), ${sec(q(0.9))} (9. Dezil), frühestens ${sec(times[0])}` +
        ` · Bieter-Chaos ${fmt(chaos)} Gebote, das Ziel steht nach ${fmt(standT, 0)} s, Ruhe im Mittel ${fmt(calm, 2)} × Fahrzeit · Gebote nach dem Chaos ${fmt(runs.reduce((n, o) => n + o.changed, 0) / runs.length, 2)} je Stream${againLine}`,
    );
    const B = OPEN_BOUNDS[driver.name];
    if (OPENINGS >= 60) {
      ok(kept >= B.kept, `Erste Runde, ${driver.name}: nur ${fmt(kept, 0)} % stehen am Brunnen des stehenden Ziels (mindestens ${B.kept} %)`);
      ok(episode >= B.episode, `Erste Runde, ${driver.name}: nur ${fmt(episode, 0)} % enden mit einer Folge (mindestens ${B.episode} %)`);
      ok(q(0.5) <= B.median && q(0.9) <= B.p90, `Erste Runde, ${driver.name}: der Wagen steht nach ${sec(q(0.5))} (Median, erlaubt ${B.median} s) und ${sec(q(0.9))} (9. Dezil, erlaubt ${sec(B.p90)})`);
    }
    ok(runs.every((o) => o.bids.filter((b) => b.kind === 'chaos').length >= 7 && new Set(o.bids.map((b) => b.place)).size >= 2), `Erste Runde, ${driver.name}: ein Stream ohne Bieter-Chaos oder ohne Zielwechsel`);
    ok(runs.every((o) => o.late === 0), `Erste Runde, ${driver.name}: späte Gebote kurz vor dem Ziel`);
  });
  const list = [...drawn].sort((a, b) => b[1].bids - a[1].bids);
  const all = list.reduce((n, [, d]) => n + d.bids, 0);
  // genannt wird, wer mindestens ein Hundertstel der Gebote bekam oder einmal stehen blieb; der Rest in einer Summe
  const named = list.filter(([, d]) => d.bids >= all / 100 || d.stand > 0);
  const rest = list.length - named.length;
  console.log(
    `Erste Runde, die Orte (${3 * OPENINGS} Streams, ${all} Gebote; Vorhersage der Fahrzeit vor dem Gebot höchstens ${fmt(dev, 2)} s daneben): ` +
      named.map(([place, d]) => `${places[place].name} ${fmt((100 * d.bids) / all, 1)} % der Gebote, ${d.stand}× stehend, ${d.reached}× so erreicht`).join(' · ') +
      (rest ? ` · ${rest} weitere Orte mit zusammen ${fmt((100 * list.slice(named.length).reduce((n, [, d]) => n + d.bids, 0)) / all, 1)} % der Gebote, nie stehend` : '') +
      ` · in ${((Date.now() - tOpen) / 1000).toFixed(0)} s`,
  );
  const gehalten = (100 * list.reduce((n, [, d]) => n + d.reached, 0)) / (DRIVERS.length * OPENINGS);
  console.log(`Erste Runde, alle Fahrer zusammen: am Brunnen des stehenden Ziels, bevor ein Gebot es änderte, ${fmt(gehalten, 0)} % (mindestens ${OPEN_KEPT} %)`);
  if (OPENINGS >= 60) ok(gehalten >= OPEN_KEPT, `Erste Runde, alle Fahrer zusammen: nur ${fmt(gehalten, 0)} % stehen am Brunnen des stehenden Ziels (mindestens ${OPEN_KEPT} %)`);
  ok(list.length >= OPENING.min, `Erste Runde: nur ${list.length} verschiedene Orte wurden geboten`);
  // Wer im Zielort parkt, statt zum Brunnen zu fahren: Liegt der Brunnen keine AUKTION.lock km mehr entfernt, ist der
  // Zuschlag gefallen – kein Gebot nimmt ihm das Ziel weg. Nur weiter draußen hält er die Bieter höchstens TOWN_HOLD
  // Sekunden auf.
  const parker = { name: 'Parker', cruise: 145, miss: 0, park: true };
  const waits = [];
  let fixed = 0;
  for (let r = 0; r < 10; r++) {
    const o = stream(parker, OPEN_MIN, 30000 + r, true).open;
    if (o.townIn < 0) continue;
    if (o.townKm <= AUKTION.lock) {
      fixed++;
      ok(o.townBids.length === 0, `Erste Runde, Parker: Im Zielort kam nach dem Zuschlag ein Gebot (nach ${fmt(o.townBids[0] ?? NaN, 0)} s)`);
      continue;
    }
    // höchstens TOWN_HOLD gehalten; war die Ruhe nach dem letzten Gebot länger, kommt es erst mit ihrem Ende
    const allowed = Math.max(TOWN_HOLD + 1, o.townLeft) + 0.5;
    if (o.townIn + allowed > OPEN_MIN * 3600 - 1) continue;
    waits.push(o.townBids[0]);
    ok(o.townBids.length > 0 && o.townBids[0] <= allowed, `Erste Runde, Parker: Im Zielort kam ${o.townBids.length ? 'erst nach ' + fmt(o.townBids[0], 0) + ' s' : 'kein'} Gebot (erlaubt ${fmt(allowed, 0)} s)`);
  }
  ok(fixed + waits.length >= 5, `Erste Runde, Parker: nur ${fixed + waits.length} von 10 Streams standen rechtzeitig im Zielort`);
  console.log(`Erste Runde, Parker (hält am Ortseingang des Ziels): ${fixed + waits.length} von 10 Streams · ${fixed}× lag der Brunnen keine ${AUKTION.lock} km mehr entfernt, das Ziel blieb stehen` + (waits.length ? ` · sonst kam das nächste Gebot dort nach ${waits.map((w) => fmt(w ?? NaN, 0)).join(', ')} s (höchstens ${TOWN_HOLD} s gehalten)` : ''));
  // Den zweiten Fall (Brunnen weiter als AUKTION.lock km hinter dem Ortseingang: höchstens TOWN_HOLD s gehalten) gibt es
  // in keinem Ort: Der längste Ort hat townLen Meter, sein Brunnen liegt spotIn davon hinter der Tafel, und im Ort zählt
  // jeder Meter einen Meter Reise. Im Zielort ist der Zuschlag also immer gefallen, und die Prüfung oben im Zweig
  // „waits“ kann nicht laufen (Code-Audit 9, Befund WT12, 16.12.2026: sie lief in keinem Stream). Wird ein Ort so lang
  // (oder der Zuschlag so spät), dass sie laufen könnte, fällt es hier auf: dann einen Parker mit einem solchen Zielort
  // fahren lassen, mit Untergrenze für waits.
  const weitester = Math.max(...places.map((q) => spotIn(townLen(q.pop))));
  ok(weitester / 1000 < AUKTION.lock && waits.length === 0, `Erste Runde, Parker: Ein Ort hat seinen Brunnen ${fmt(weitester / 1000, 2)} km hinter der Tafel (Zuschlag ${AUKTION.lock} km): TOWN_HOLD wird erreichbar – Parker mit diesem Zielort prüfen`);
  // Wer am Brunnen nicht anhält: Rollt der Wagen vorbei, war es keine Ankunft – das nächste Gebot der Runde kommt nach
  // 1,5 bis 3 s, HUD und Navi sagen „vorbeigerollt“ (geprüft in stream() beim Vorbeirollen). Die anderen Fahrer halten
  // alle am Brunnen; ohne den Durchroller lief dieser Zweig nie (Code-Audit 9, Befund WT12, 16.12.2026).
  const roller = { name: 'Durchroller', cruise: 145, miss: 0, roll: true };
  let rolled = 0;
  for (let r = 0; r < 3; r++) rolled += stream(roller, OPEN_MIN, 31000 + r, true).rolled;
  ok(rolled >= 2, `Erste Runde, Durchroller: nur ${rolled}× am Brunnen vorbeigerollt in 3 Streams (die Prüfungen dazu liefen kaum)`);
  console.log(`Erste Runde, Durchroller (hält am Brunnen nicht an): ${rolled}× in 3 Streams vorbeigerollt (geprüft je Mal: das nächste Gebot nach höchstens 3 s, „vorbeigerollt“ in HUD und Navi)`);
}

// --- Karte und Ansage auf vielen Fahrten --------------------------------------------------------------------------------
// Fehlersuche 30.12.2026, drei Funde: Vor dem Frankfurter Flughafen stieg die Ansage von „1,1 km“ auf „1500 m“ (das Stück
// davor ist im Spiel 1400 m lang, in Wirklichkeit 500 m); wo die Welt zwei Flüsse unter eine Brücke legt, lief das Auto
// der Karte bis zu 13,5-mal so schnell wie im Mittel (A1 vor dem Westhofener Kreuz: 5,7 km je Sekunde), auf 38 von 119
// Fahrten; und an jeder Ausfahrt, die das Navi nicht nannte, sprang es 280 m nach Süden und drehte nach Norden.
// (gemessen: 3,5-mal vor Leuna, wo zwei Brücken je eines Flusses dicht hintereinander stehen, sonst höchstens 3-mal;
// am langsamsten 0,12 m je Meter Straße. So langsam ist es, wo ein Fluss auf der Karte gleich am Knoten liegt: Die Brücke
// der Welt braucht Abstand von ihm, und das Auto der Karte muss über den Fluss, wenn der Wagen auf ihr ist, bruecken-test)
const KARTE = { schnell: 3.6, steht: 0.1, sprung: 20 };
{
  const rng = mulberry32(3012);
  // Alle Autobahnstücke vor einer Ausfahrt, mit allen Wegen dorthin (geradeaus von der Autobahn davor und über eine
  // Auffahrt, dort ist die Straße echt): Ausfahrt mit und ohne Tafel eines Ladeparks, vom Anfang des Wegs bis zur Gabelung
  let wege = 0;
  const kurz = [];
  for (let de = 0; de < edges.length * 2; de++) {
    const e = deEdge(de);
    if (e.kind !== 'ab') continue;
    if (e.km * 1000 < edgeLen(e)) kurz.push(de);
    const pruefe = (kette, len) => {
      wege++;
      for (const near of [NEAR_M, PARK_BOARD]) {
        let q = Infinity;
        let meter = false;
        for (let m = len + J.auf + J.conn; m >= 0; m -= 5) {
          let rest = m;
          let km = 0;
          for (let i = kette.length - 1; i >= 0 && rest > 0; i--) {
            const k = deEdge(kette[i]);
            km += (Math.min(rest, edgeLen(k)) * k.km) / edgeLen(k);
            rest -= edgeLen(k);
          }
          const say = fmtExit(m, km + Math.max(rest, 0) / 1000, near);
          const w = shownMetres(say);
          ok(w <= q, `Ansage steigt vor ${nodeTitle(deTo(de))} (${deRoad(de).label}), ${m} m davor, von ${q} m auf „${say}“`);
          ok(!meter || say.endsWith(' m'), `Ansage vor ${nodeTitle(deTo(de))} (${deRoad(de).label}) wechselt ${m} m davor von Metern zurück zu „${say}“`);
          q = w;
          meter = say.endsWith(' m');
        }
      }
      if (len > 2 * PARK_BOARD) return;
      for (const o of nodes[deFrom(kette[0])].edges) if (deEdge(o).kind === 'ab' && straight(o ^ 1) === kette[0]) pruefe([o ^ 1, ...kette], len + edgeLen(deEdge(o)));
    };
    pruefe([de], edgeLen(e));
  }
  const K = { fahrten: 0, schritte: 0, neu: 0, falsch: 0, schnell: 0, langsam: Infinity, kurz: new Set(), sprung: 0 };
  /** Vom Ort p0 zum Ort p1; abwege: an manchen Gabelungen anders als das Navi (falsch ab oder vorbei). */
  const fahre = (p0, p1, abwege) => {
    const trip = new Trip({ start: p0.node, place: p0.i, rng });
    trip.setTarget(p1.i);
    const nav = new NavModel(trip);
    nav.update(0);
    K.fahrten++;
    const wo = () => `${p0.name} → ${p1.name}, ${trip.section.kind} bei s=${trip.s.toFixed(0)}`;
    const eigen = new Map(); // Gabelung → fährt hier anders als das Navi
    let vor = null; // die Entfernungen des letzten Schritts, je Ausfahrt
    for (let i = 0; i < 20000 && trip.target >= 0; i++) {
      const sec = trip.section;
      let x = J.L0;
      if (sec.kind === 'ab') {
        const f = sec.fork;
        if (!eigen.has(f)) eigen.set(f, abwege && !f.forced && rng() < 0.12);
        const ab = f.forced || (trip.planFor(f) === 'exit') !== eigen.get(f);
        x = ab && f.s - trip.s < J.decel ? 9 : 5.6;
      }
      const alt = nav.cur;
      const s0 = trip.s;
      const a0 = nav.pose.a;
      const ds = 2;
      const evs = trip.update(s0 + ds, x, 36);
      nav.update(ds / 36);
      K.schritte++;
      if (evs.some((e) => (e.type === 'fork' && e.wrong) || e.type === 'arrive')) vor = null;
      K.falsch += evs.filter((e) => e.type === 'fork' && e.wrong && e.taken === 'exit').length;
      const jeKm = kmPerUnit(nav.pose.y) * 1000; // Meter je Karteneinheit
      if (nav.cur !== alt) {
        // der Weg ist neu: dieselbe Stelle auf dem alten und dem neuen (der neue beginnt vielleicht erst hier)
        const s = Math.max(s0, nav.cur.map[0].s0);
        const a = alt.aOf(s);
        const b = nav.cur.aOf(s);
        if (a >= 0 && b >= 0 && !nav.hop) {
          const P = [0, 0];
          const Q = [0, 0];
          alt.at(a, P);
          nav.cur.at(b, Q);
          const d = Math.hypot(P[0] - Q[0], P[1] - Q[1]) * jeKm;
          K.neu++;
          K.sprung = Math.max(K.sprung, d);
          ok(d <= KARTE.sprung, `Das Auto der Karte springt beim Neubau des Wegs um ${d.toFixed(0)} m (${wo()})`);
        }
      } else if (trip.section === sec && !nav.hop && (sec.kind === 'ab' || sec.kind === 'land')) {
        const v = ((nav.pose.a - a0) * jeKm) / ds;
        const mittel = ((nav.cur.aOf(sec.s1 - 1e-6) - nav.cur.aOf(sec.s0)) * jeKm) / sec.len;
        ok(v <= KARTE.schnell * mittel + 1e-6, `Das Auto der Karte rast: ${(v / mittel).toFixed(1)}-mal so schnell wie im Mittel (${wo()}, vor ${nodeTitle(sec.node)})`);
        // (hat der Abschnitt auf der Karte selbst weniger Meter als auf der Straße, läuft es dort gleichmäßig langsam: Die
        // Auffahrt kam erst kurz vor dem Ende der Kante auf sie, A40 Bochum-Zentrum – Kreuz Bochum)
        if (mittel < 1) K.kurz.add(sec);
        else {
          K.langsam = Math.min(K.langsam, v);
          K.schnell = Math.max(K.schnell, v / mittel);
        }
        ok(v >= Math.min(KARTE.steht, mittel * 0.5), `Das Auto der Karte steht: ${v.toFixed(3)} m je Meter Straße (${wo()}, vor ${nodeTitle(sec.node)})`);
      }
      const ins = nav.instruction();
      const jetzt = {};
      if (ins.turn === 'exit') jetzt['Ansage ' + ins.node] = ins.say;
      if (ins.next) jetzt['Nächste Ausfahrt ' + ins.next.fork.id] = ins.next.say;
      if (vor) for (const k in jetzt) if (vor[k]) ok(shownMetres(jetzt[k]) <= shownMetres(vor[k]), `${k.replace(/ \d+$/, '')} steigt von „${vor[k]}“ auf „${jetzt[k]}“ (${wo()})`);
      vor = jetzt;
    }
  };
  const orte = places.filter((p) => p.node >= 0);
  const um = (p, km) => orte.filter((q) => q.node !== p.node && distKm(p.lat, p.lon, q.lat, q.lon) < km);
  for (let i = 0; i < 100; i++) {
    const p = orte[Math.floor(rng() * orte.length)];
    const nah = um(p, 250);
    if (nah.length) fahre(p, nah[Math.floor(rng() * nah.length)], i % 2 === 1);
  }
  // über jedes Stück, das im Spiel länger ist als in Wirklichkeit, und an seinem Ende ab
  let kurzGefahren = 0;
  for (const de of kurz) {
    const nah = um({ ...nodes[deFrom(de)], node: -1 }, 60);
    const ab = (von, zu) => {
      const pol = routeTo(zu.i);
      for (let st = stateOfNode(von.node), n = 0; st >= 0 && st !== pol.goal && n < 40; n++) {
        const t = pol.next[st];
        if (!t) return false;
        if (st === de) return t.type === 'exit';
        st = t.to;
      }
      return false;
    };
    const paar = nah.flatMap((von) => nah.map((zu) => [von, zu])).find(([von, zu]) => von.node !== zu.node && ab(von, zu));
    if (!paar) continue;
    kurzGefahren++;
    fahre(...paar, false);
  }
  ok(wege > 1500 && kurz.length >= 12, `Ansage vor den Ausfahrten: nur ${wege} Wege, ${kurz.length} kurze Stücke geprüft`);
  ok(kurzGefahren >= 8 && K.neu > 3000 && K.falsch >= 15, `Karte und Ansage: zu wenig geprüft (${kurzGefahren} von ${kurz.length} kurzen Stücken gefahren, ${K.neu}× neu gebaut, ${K.falsch}× falsch ab)`);
  console.log(
    `Karte und Ansage: ${K.fahrten} Fahrten, ${K.falsch}× ab, wo das Navi geradeaus wollte · Auto der Karte höchstens ${fmt(K.schnell, 1)}-mal so schnell wie im Mittel, mindestens ${fmt(K.langsam, 2)} m je Meter Straße (ohne ${K.kurz.size} Abschnitte, von denen die Karte weniger Meter zeigt als die Straße hat), ` +
      `${K.neu}× neu gebaut mit höchstens ${fmt(K.sprung, 1)} m Sprung · Ansage auf ${wege} Wegen vor Ausfahrten und über ${kurzGefahren} von ${kurz.length} Stücken, die im Spiel länger sind als in Wirklichkeit, nie gestiegen`,
  );
}

// genug geprüft?
const sum = (f) => rows.reduce((s, r) => s + f(r.m), 0);
if (HOURS >= 3) {
  ok(sum((m) => m.arrivals) >= 30, `zu wenige Ankünfte: ${sum((m) => m.arrivals)}`);
  ok(sum((m) => m.lockFork) >= SPERR.gabel && sum((m) => m.lockNode) >= SPERR.knoten, `zu wenige Gebote in Sperrzonen: ${sum((m) => m.lockFork)} / ${sum((m) => m.lockNode)}`);
  ok(sum((m) => m.navi.exit) > 2000 && sum((m) => m.navi.arrive) > 300, 'Navi und Welt: zu wenig geprüft');
  ok(sum((m) => m.calls) >= 15, `„Schöner Brunnen!“ nur in ${sum((m) => m.calls)} Folgen geprüft`);
  ok(sum((m) => m.num.nextBoards) >= 200, `Vorwegweiser und nächste Ausfahrt im Navi: zu wenig geprüft (${sum((m) => m.num.nextBoards)})`);
  ok(sum((m) => m.num.kmReal) >= 500 && sum((m) => m.num.units) >= 20, `Anzeige auf echter Straße über ${BOARD_M} m und ihr Wechsel zu Metern: zu wenig geprüft (${sum((m) => m.num.kmReal)} Schritte, ${sum((m) => m.num.units)} Wechsel)`);
}
console.log(`Reise: ${rows.length} Streams zu je ${HOURS} h in ${((Date.now() - t0) / 1000).toFixed(0)} s · „Schöner Brunnen!“ in jeder der ${sum((m) => m.calls)} Folgen, jede ganz (${TV.end} s)`);
if (fails) {
  console.error(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
