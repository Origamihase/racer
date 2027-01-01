// Prüfstand Wahl des Ladestopps: Taste L (und OMIs „Nächster Ladestopp“) nimmt wirklich den nächsten Ladeplatz.
//   node tools/ladewahl-test.mjs
// Der Besitzer am 1.1.2027: „Bei einer früheren Testfahrt ist mir aufgefallen, dass das Navi auch bei Ladestopps nicht die
// nächste Tankstelle kurz vor mir nahm, sondern eine weit entfernte eingeplant hat“. Code-Audit 11, R84-A183: An 158 von
// 5.370 zufälligen Stellen lag ein anderer Ladeplatz über einen Kilometer näher als der, den L plante – hinter Katowice der
// Ladepark in 2,2 km, geplant wurde Krakau in 76. Die Suche begann erst an der nächsten Gabelung (aus einem Ort heraus also
// hinter dem nächsten Kreuz) und kannte je Art nur einen Platz, den nächsten bis zur Ausfahrt, ohne den Weg von dort in den
// Ort. Und bei knappem Akku nannte sie an 30 von 1.854 Stellen nur Plätze, die er nicht mehr schaffte, obwohl ein anderer
// noch zu erreichen war (trip.js restsAhead und abseits, parks.js ladeplaetzeVon, akku.js geschafft). Geprüft wird ohne Grafik
// auf zufälligen Fahrten über die ganze Karte, gegen jeden Ladepark und jede Ladesäule, die nach der Luftlinie näher liegen
// könnten, jeweils gerechnet wie nach dem Einplanen (trip.js detour, detourPost):
//  1. Kein Ladeplatz liegt näher als der erste, den L kennt.
//  2. Mit knappem Akku (6 bis 40 %) kennt L einen Platz, den er schafft, wenn es einen gibt – und zwar den nächsten davon.
//  3. Gleich hinter dem Ort, in dem der Wagen eben am Brunnen war: dort lag bei 55 von 299 Orten ein anderer näher.
//  4. Ein Platz am Weg geht vor, wenn er höchstens 5 km weiter weg ist als der nächste abseits davon.
//  5. Die Suche bleibt kurz genug für ein Bild: Jeder Weg zu einem Ladeplatz durchsucht nur das Stück Karte bis dorthin
//     (graph.js routeGoalBis) und ist trotzdem genau der aus der Suche über die ganze Karte. Mit bis zu 24 Abstechern auf
//     einmal, jeder über die ganze Karte, rechnete ein Bild bei knappem Akku bis zu 20 ms.
//  6. L im Zielort, und der nächste Ladepark liegt dahinter: Bis zur Ankunft kennt nextRest ihn nicht, danach steht er
//     genau dort, wo er beim Einplanen stand (zwei Fälle von Codex, gefunden auf 1.000 zufälligen Fahrten).
//  7. Steht der Wagen, nennt OMI nach dem Einplanen dieselben Kilometer wie davor (drei Fälle von Codex und 40 Fahrten).
//  8. Wer mehrmals L drückt, hört einmal, was zuletzt gilt, und nie zweimal hintereinander dasselbe (Codex, Hamburg und Rovaniemi).
//  9. Kurz vor dem Ziel mit L geplant, der Park liegt dahinter, der Akku reicht gerade: Nach der Ankunft bleibt es dabei, denn der
//     Weg ist derselbe (Codex, Basel und Burnhaupt-le-Haut). Nur wenn er länger geworden ist, gilt wieder die volle Reserve.
import assert from 'node:assert/strict';
import { MapDemo } from './mapdemo.mjs';
import { mulberry32 } from '../src/util.js';
import { places, nodes, project, findPlace, stateOfNode, routeTo, routeToBis } from '../src/map/graph.js';
import { PARKS, POST, ladeplaetzeVon, routeToPark, routeToParkBis } from '../src/map/parks.js';
import { kmPerUnit } from '../src/map/mapview.js';
import { RUEBER, Trip } from '../src/game/trip.js';
import { Akku } from '../src/game/akku.js';
import { ausfuehren } from '../src/game/aktion.js';
import { Game } from '../src/game/game.js';
import { Speech } from '../src/speech.js';
import { REISE_AKKU } from '../src/data.js';
import { BRAKE_PLAN } from '../src/world/xxl/plan.js';

const FAHRTEN = 60; // zufällige Fahrten, je rund 30 Stellen
const TEMPO = { ab: 34, land: 25, stadt: 13, zub: 20, park: 10 }; // m/s, sonst 22
const fehler = [];
const ok = (x, text) => {
  if (!x) fehler.push(text);
};

/** Alle Ladeplätze mit ihrer Stelle auf der Karte. */
const ALLE = [
  ...PARKS.map((p, park) => ({ park, post: -1, name: p.name, xy: project(nodes[p.node].lat, nodes[p.node].lon) })),
  ...places.map((p) => ({ park: -1, post: p.i, name: 'Ladesäule in ' + p.name, xy: project(p.lat, p.lon) })),
];
/** Wie akku.js voraus: näher hält der Wagen nicht mehr sanft an, und so nah an einer Gabelung kommt er nicht mehr hinüber. */
const nahAn = (v) => Math.min(POST.near, 40 + (v * v) / (2 * BRAKE_PLAN));
/** Schafft ein Akku mit pct Prozent den Weg r (akku.js reachable mit dem geschätzten Verbrauch)? */
const schafft = (pct) => (r) => (r.m - r.realM) * REISE_AKKU.perM.open + r.realM * REISE_AKKU.perM.real <= pct * REISE_AKKU.reserve;

/** Der nächste Ladeplatz der ganzen Karte, den fits zulässt und der näher als bis km liegt: gerechnet wie nach dem Einplanen. */
function wirklich(demo, v, fits, bis) {
  const trip = demo.trip;
  const sec = trip.section;
  const P = demo.model.pose;
  const kpu = kmPerUnit(P.y);
  const f = trip.cur.sections.find((c) => c.fork && !c.fork.taken && c.fork.s > trip.s)?.fork;
  const nah = f && !f.forced && f.s - trip.s < v * RUEBER ? { fork: f, plan: trip.planFor(f) === 'exit' ? 'exit' : 'stay' } : null;
  let best = null;
  for (const q of ALLE) {
    if ((sec.kind === 'stadt' && q.post === sec.place) || Math.hypot(q.xy.x - P.x, q.xy.y - P.y) * kpu > bis) continue;
    const r = q.post >= 0 ? trip.detourPost(q.post, nah) : trip.detour(q.park, nah);
    if (isFinite(r.km) && r.m >= nahAn(v) && fits(r) && r.km < (best?.km ?? bis)) best = { name: q.name, km: r.km };
  }
  return best;
}
// so viele Zustände der Karte haben die Wege der Abstecher seit gesucht.clear() durchsucht (Prüfung 5)
const gesucht = new Map();
const rechne = Trip.prototype.plan;
Trip.prototype.plan = function () {
  const P = rechne.call(this);
  if (this.asIf && !gesucht.has(this)) gesucht.set(this, this.policy.cost.reduce((n, c) => n + (c < Infinity ? 1 : 0), 0));
  return P;
};
const ZUSTAENDE = stateOfNode(nodes.length);
const zuWeit = [];
const wo = (demo) => `${demo.trip.section.kind} ${places[demo.trip.section.place]?.name ?? nodes[demo.trip.section.node]?.name ?? ''}, Ziel ${places[demo.trip.target]?.name ?? '–'}`;

// --- 1. und 2. Zufällige Fahrten ---------------------------------------------------------------------------------------------
{
  const weiter = [];
  const knapp = [];
  let [n, m, abseits, schwer] = [0, 0, 0, 0];
  for (let k = 0; k < FAHRTEN; k++) {
    const rng = mulberry32(500 + k);
    const demo = new MapDemo({ start: places[Math.floor(rng() * places.length)].node, rng });
    const ziel = () => {
      const D = demo.trip.distances();
      const pool = places.filter((p) => D.toPlace(p.i).km > 15 && D.toPlace(p.i).km < 250);
      if (pool.length) demo.target(pool[Math.floor(rng() * pool.length)].i);
    };
    ziel();
    let naechste = 0;
    for (let i = 0; i < 500; i++) {
      if (demo.trip.target < 0) ziel();
      demo.advance(60, 1 / 15);
      const { trip } = demo;
      if (trip.s < naechste || demo.model.hop || trip.section.kind === 'term') continue;
      naechste = trip.s + 500 + rng() * 1000;
      const v = TEMPO[trip.section.kind] ?? 22;
      const frage = (fits) => trip.restsAhead(6, fits, nahAn(v), true, v * RUEBER);
      const [L] = frage(() => true);
      n++;
      if (!L) weiter.push(`${wo(demo)}: keiner`);
      else {
        if (L.abseits) abseits++;
        const b = wirklich(demo, v, () => true, L.km - 0.5);
        if (b) weiter.push(`${wo(demo)}: ${L.name} in ${L.km.toFixed(1)} km, näher liegt ${b.name}, ${b.km.toFixed(1)} km`);
      }
      // mit knappem Akku
      const pct = 6 + rng() * 34;
      const fits = schafft(pct);
      gesucht.clear();
      const rs = frage(fits);
      const stueck = [...gesucht.values()].reduce((a, b) => a + b, 0);
      if (stueck > 2 * ZUSTAENDE) zuWeit.push(`${wo(demo)}: ${gesucht.size} Abstecher, ${stueck}`);
      gesucht.clear();
      const da = rs.find(fits);
      if (da && da !== rs[0]) schwer++;
      m++;
      const b = wirklich(demo, v, fits, da ? da.km - 0.5 : 120);
      if (b) knapp.push(`${wo(demo)}, ${Math.round(pct)} %: ${da ? `${da.name} in ${da.km.toFixed(1)} km` : `keiner (${rs[0]?.name}, ${rs[0]?.km.toFixed(0)} km)`}, zu schaffen wäre ${b.name}, ${b.km.toFixed(1)} km`);
    }
  }
  ok(n > 1500 && abseits > n / 4 && !weiter.length, `Taste L: an ${weiter.length} von ${n} Stellen liegt ein anderer Ladeplatz näher (${weiter.slice(0, 4).join('; ')})`);
  // (höchstens einer von tausend: trip.js SUCHE_MAX rechnet je Art zwölf Abstecher)
  ok(m > 1500 && schwer > 20 && knapp.length <= m / 1000, `Knapper Akku: an ${knapp.length} von ${m} Stellen schafft er einen anderen Ladeplatz (${knapp.slice(0, 4).join('; ')})`);
  console.log(`Taste L auf ${FAHRTEN} zufälligen Fahrten: ${n} Stellen, an ${weiter.length} liegt ein anderer Ladeplatz näher; ${abseits}-mal liegt der nächste abseits des Wegs`);
  console.log(`Mit 6 bis 40 % Akku: ${m} Stellen, an ${knapp.length} schafft er einen anderen Ladeplatz; ${schwer}-mal ist es nicht der nächste, sondern einer dahinter`);
}

// --- 3. Gleich hinter dem Ort ------------------------------------------------------------------------------------------------
// [woher, Ort mit Brunnen, nächstes Ziel, höchstens so viele km bis zum Ladeplatz (bis 1.1.2027 waren es)]: 200 m auf dem
// Zubringer aus dem Ort hinaus, wo OMI nach einer Folge BrunnenTV vor dem knappen Akku warnt
{
  const text = [];
  for (const [woher, ort, ziel, hoechstens, war] of [
    ['Dortmund', 'Meschede', 'Lügde', 20, 59],
    ['Diemelsee', 'Fulda', 'Lahnau', 8, 24],
    ['Hemmoor', 'Kiel', 'Rendsburg', 20, 43],
    ['Bonn', 'Weeze', 'Monheim', 32, 49],
  ]) {
    const demo = new MapDemo({ start: places[findPlace(woher)].node, rng: () => 0.5 });
    const { trip } = demo;
    const bis = (fertig) => {
      for (let i = 0; i < 9000 && !fertig(); i++) demo.move(trip.s + 20);
    };
    demo.target(findPlace(ort));
    bis(() => trip.target < 0);
    demo.target(findPlace(ziel));
    bis(() => trip.section.kind === 'zub' && trip.section.back);
    demo.move(trip.s + 200);
    const [L] = trip.restsAhead(6, () => true, nahAn(TEMPO.zub), true, TEMPO.zub * RUEBER);
    ok(trip.section.kind === 'zub' && trip.section.place === findPlace(ort) && L && L.km <= hoechstens, `Hinter ${ort} nach ${ziel} (${trip.section.kind}): ${L ? `${L.name} in ${L.km.toFixed(1)} km` : 'keiner'}, höchstens ${hoechstens} km`);
    if (L) text.push(`${ort}: ${L.name} in ${L.km.toFixed(1)} km (vorher ${war})`);
  }
  console.log(`Gleich hinter dem Ort: ${text.join('; ')}`);
}

// --- 4. Am Weg oder abseits ----------------------------------------------------------------------------------------------------
{
  const waehle = (rs) => Akku.prototype.geschafft.call({ reachable: (q) => !q.fern }, rs)?.name ?? null;
  const q = (name, km, was = {}) => ({ name, km, ...was });
  const faelle = [
    ['kaum weiter am Weg', [q('Aachen', 46.7, { abseits: true }), q('Alsdorf', 46.8)], 'Alsdorf'],
    ['5 km weiter am Weg', [q('A', 10, { abseits: true }), q('B', 15)], 'B'],
    ['6 km weiter am Weg', [q('A', 10, { abseits: true }), q('B', 16)], 'A'],
    ['der am Weg ist außer Reichweite', [q('A', 10, { abseits: true }), q('B', 11, { fern: true })], 'A'],
    ['der nächste ist außer Reichweite', [q('A', 4, { abseits: true, fern: true }), q('B', 16, { abseits: true })], 'B'],
    ['der am Weg ist der nächste', [q('A', 4), q('B', 5, { abseits: true })], 'A'],
    ['keiner', [q('A', 4, { fern: true })], null],
  ];
  const falsch = faelle.filter(([, rs, soll]) => waehle(rs) !== soll).map(([was, rs]) => `${was}: ${waehle(rs)}`);
  ok(!falsch.length, `Am Weg oder abseits: ${falsch.join('; ')}`);
  console.log(`Am Weg oder abseits: ${faelle.length} Fälle`);
}

// --- 5. Nur das Stück Karte bis zum Ladeplatz ------------------------------------------------------------------------------------
{
  ok(!zuWeit.length, `Suche: an ${zuWeit.length} Stellen durchsuchen die Abstecher zusammen mehr als zweimal die Karte (${ZUSTAENDE} Zustände; ${zuWeit.slice(0, 3).join('; ')})`);
  const rng = mulberry32(84);
  const anders = [];
  let [wege, stueck] = [0, 0];
  const TEILE = ['cost', 'km', 'secs', 'next', 'goalOf'];
  for (let k = 0; k < 60; k++) {
    const st = stateOfNode(Math.floor(rng() * nodes.length));
    const { parks, orte } = ladeplaetzeVon(st);
    for (const q of [parks[0], parks[11], orte[1], orte[12]]) {
      if (!q) continue;
      const W = q.post >= 0 ? routeToBis(q.post) : routeToParkBis(q.park);
      const ganz = q.post >= 0 ? routeTo(q.post, true) : routeToPark(q.park, true);
      const name = `${nodes[st - stateOfNode(0)].name} nach ${q.post >= 0 ? places[q.post].name : PARKS[q.park].name}`;
      const gleich = (x) => TEILE.every((t) => W[t][x] === ganz[t][x]);
      W.bis(st);
      wege++;
      stueck += W.cost.reduce((n, c) => n + (c < Infinity ? 1 : 0), 0);
      // der Weg Schritt für Schritt, erst nur so weit gesucht, dann über die ganze Karte
      for (let x = st; ; x = ganz.next[x].to) {
        if (!gleich(x)) anders.push(name);
        if (!gleich(x) || !ganz.next[x]) break;
      }
      W.bis();
      if (W.cost.some((_, x) => !gleich(x))) anders.push(name + ' (weitergesucht)');
    }
  }
  ok(wege > 200 && !anders.length, `Suche: ${anders.length} von ${wege} Wegen sind nicht die aus der ganzen Karte (${anders.slice(0, 4).join('; ')})`);
  ok(stueck / wege < ZUSTAENDE / 8, `Suche: ein Weg durchsucht im Mittel ${Math.round(stueck / wege)} von ${ZUSTAENDE} Zuständen`);
  console.log(`Nur das Stück Karte bis zum Ladeplatz: ${wege} Wege wie aus der ganzen Karte, im Mittel ${Math.round(stueck / wege)} von ${ZUSTAENDE} Zuständen durchsucht`);
}

// --- 6. Der Ladepark hinter dem Ziel ------------------------------------------------------------------------------------------
// (Codex beim Gegenprüfen von #688, Keime 14543 und 15411: Das Navi-Ziel ist noch nicht erreicht, und die Suche auf dem Weg
// endet an ihm. Dass der Stopp gilt, sagt dann allein trip.stop, darauf verlässt sich auch OMIs Satz, akku.js planStop)
{
  const text = [];
  for (const [start, ort, davor] of [['Laboe', 'Hamburg', 330], ['Lappland', 'Rovaniemi', 360]]) {
    const demo = new MapDemo({ start: places[findPlace(start)].node, rng: () => 0.5 });
    const { trip } = demo;
    demo.target(findPlace(ort));
    for (let i = 0; i < 900 && trip.reach().m > davor; i++) demo.move(trip.s + Math.min(40, trip.reach().m - davor));
    const v = TEMPO.stadt;
    const L = Akku.prototype.geschafft.call({ reachable: () => true }, trip.restsAhead(6, () => true, nahAn(v), true, v * RUEBER));
    ok(trip.section.kind === 'stadt' && trip.section.place === findPlace(ort) && L?.park >= 0, `${davor} m vor dem Halt in ${ort}: kein Ladepark dahinter (${L?.name})`);
    if (!(L?.park >= 0)) continue;
    const ab = trip.s;
    trip.setStop(L.park);
    const vorher = trip.nextRest();
    let weg = 0;
    for (let i = 0; i < 400 && trip.target >= 0; i++) {
      demo.move(trip.s + 2);
      if (trip.stop !== L.park) weg++;
    }
    const q = trip.nextRest();
    ok(!vorher && trip.target < 0 && !weg, `${ort}: Der Stopp hinter dem Ziel ging unterwegs verloren (${weg}-mal) oder das Ziel ist nicht erreicht (${trip.target})`);
    ok(q?.planned && q.park === L.park && Math.abs(q.m + trip.s - ab - L.m) < 1, `${ort}: Nach der Ankunft steht ${q?.name} in ${q?.m.toFixed(0)} m, geplant war ${L.name} in ${(L.m - trip.s + ab).toFixed(0)} m`);
    text.push(`${ort}: ${L.name}, nach der Ankunft noch ${q?.km.toFixed(1)} km`);
  }
  console.log(`Der Ladepark hinter dem Ziel: ${text.join('; ')}`);
}

// --- 7. Derselbe Stopp, dieselben Kilometer -------------------------------------------------------------------------------------
// (Codex beim Gegenprüfen von #688: trip.js restsAhead zählt einen Park hinter einer Ausfahrt bis zum Halt in der Bucht, den
// Abstecher dorthin bis zum Haltepunkt zwei Meter davor. An der Grenze zum nächsten Kilometer hieß derselbe Stopp deshalb
// erst „in 44 Kilometern“ und gleich darauf „in 45“, R84-A190)
{
  /** L drücken, während der Wagen steht: der Platz davor und danach und OMIs Satz, wie er sich anstellt und wie er dann lautet. */
  const plane = (trip, battery, capacity = 79) => {
    let saetze = [];
    const say = (satz, art, o) => (saetze = [satz, o.wortlaut()]);
    const g = { running: true, t: 15, player: { speed: 0, capacity, battery }, world: { trip: () => trip }, ui: { dropKey() {} }, stats: { stopsPlanned: 0 }, say };
    const akku = Object.assign(Object.create(Akku.prototype), { g, meter: { open: { m: 0 }, real: { m: 0 } } });
    const davor = akku.naechste();
    akku.planStop();
    return { davor, danach: trip.nextRest(), saetze };
  };
  const genannt = (q) => q.ansageKm ?? q.km;
  for (const [k, bilder, rest, capacity, battery] of [[17, 132, 31.608619385, 79, 13.6], [26, 95, 50.02, 79, 13.5], [39, 175, 36.45064658, 83, 13]]) {
    const rng = mulberry32(721333 + k);
    const demo = new MapDemo({ start: places[Math.floor(rng() * places.length)].node, rng });
    demo.pickTarget();
    for (let i = 0; i < bilder; i++) demo.advance(52, 0.8);
    demo.advance(rest, 1);
    const { saetze } = plane(demo.trip, battery, capacity);
    ok(saetze[0] && saetze[0] === saetze[1], `OMI im Stand: erst „${saetze[0]}“, dann „${saetze[1]}“`);
  }
  const anders = [];
  let [n, zwei] = [0, 0];
  for (let k = 0; k < 40; k++) {
    const rng = mulberry32(900 + k);
    const demo = new MapDemo({ start: places[Math.floor(rng() * places.length)].node, rng });
    const { trip } = demo;
    demo.pickTarget();
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 20; j++) demo.advance(60, 1 / 15);
      if (trip.target < 0) demo.pickTarget();
      if (demo.model.hop || trip.section.kind === 'term') continue;
      const { davor, danach, saetze } = plane(trip, 5 + rng() * 30);
      if (davor && danach?.planned) {
        n++;
        if (Math.abs(danach.km - davor.km) > 1e-3) zwei++;
        if (Math.abs(genannt(danach) - genannt(davor)) > 1e-6 || saetze[0] !== saetze[1]) anders.push(`${wo(demo)}: ${saetze.join(' / ')} (${genannt(davor).toFixed(3)} und ${genannt(danach).toFixed(3)} km)`);
      }
      trip.setStop(-1);
      trip.setPost(-1);
    }
  }
  ok(n > 300 && zwei > 10 && !anders.length, `Kilometer im Stand: an ${anders.length} von ${n} Stellen nach dem Einplanen andere (${zwei}-mal zählt der Plan bis zum Halt; ${anders.slice(0, 3).join('; ')})`);
  console.log(`Derselbe Stopp, dieselben Kilometer: an ${n} Stellen im Stand eingeplant, ${anders.length}-mal nennt OMI danach andere (${zwei}-mal zählt der Plan zwei Meter weiter)`);
}

// --- 8. Mehrmals L ---------------------------------------------------------------------------------------------------------------
// (Codex beim Gegenprüfen, R84-A192: Nach dreimal L kam „Ladestopp eingeplant …“ zweimal hintereinander, mit zwei Gongs, nach
// viermal zweimal „Ladestopp gestrichen.“ – jeder wartende Satz fragte nur, ob der Plan stimmt, und der stimmte wieder)
{
  const text = [];
  for (const [start, ort, davor] of [['Laboe', 'Hamburg', 330], ['Lappland', 'Rovaniemi', 360]]) {
    const demo = new MapDemo({ start: places[findPlace(start)].node, rng: () => 0.5 });
    const { trip } = demo;
    demo.target(findPlace(ort));
    for (let i = 0; i < 900 && trip.reach().m > davor + 0.01; i++) demo.move(trip.s + Math.min(40, trip.reach().m - davor));
    // Gedrückt wird, während ein anderer spricht, in OMIs Gong oder mitten in ihrem ersten Satz
    for (const wann of ['ein anderer spricht', 'Gong', 'OMI spricht']) for (let mal = 1; mal <= 6; mal++) {
      const gesagt = [];
      const spaeter = [];
      let gongs = 0;
      const speech = new Speech();
      const g = {
        running: true, t: 15, voiceUntil: 0, player: { speed: 0, capacity: 79, battery: 80 }, world: { trip: () => trip }, stats: { stopsPlanned: 0 }, markt: {}, kaugummi: {},
        cockpit: { nomi: { setMood() {}, speak() {} } }, audio: { nomiChime: () => gongs++ }, studio: { hush() {} }, ui: { dropKey() {}, nomi: (satz) => gesagt.push(satz) },
        speech, say: Game.prototype.say, later: (s, fn) => spaeter.push(fn),
      };
      g.akku = Object.assign(Object.create(Akku.prototype), { g, meter: { open: { m: 0 }, real: { m: 0 } } });
      if (wann === 'ein anderer spricht') speech.say('Bis nach Wuppertal hat Mini Adam noch eine Stunde, dann gibt es Popcorn.', 'studio');
      for (let i = 0; i < mal; i++) {
        ausfuehren(g, { ladestopp: true });
        if (i === 0 && wann === 'OMI spricht') spaeter.shift()();
      }
      for (let i = 0; i < 20 && (speech.current || spaeter.length); i++) {
        if (spaeter.length) spaeter.shift()();
        else speech.cancelCurrent();
      }
      const plant = mal % 2 === 1;
      // (vor „gestrichen“ hat sie im dritten Fall schon gesagt, was geplant war; im zweiten verklingt nur der Gong davor)
      const saetze = wann === 'OMI spricht' && !plant ? 2 : 1;
      ok(plant === trip.stop >= 0, `${ort}, ${mal}-mal L: geplant ist ${trip.stop}`);
      ok(gesagt.length === saetze && gongs === saetze + (wann === 'Gong' && !plant) && gesagt.at(-1).startsWith(plant ? 'Ladestopp eingeplant' : REISE_AKKU.cancel), `${ort}, ${mal}-mal L (${wann}): ${gongs} Gongs und „${gesagt.join('“, „')}“`);
      if (mal === 3 && wann === 'OMI spricht') text.push(`${ort} „${gesagt.join('“, „')}“`);
      speech.stopAll();
      trip.setStop(-1);
      trip.setPost(-1);
    }
  }
  console.log(`Dreimal L: ${text.join('; ')}`);
}

// --- 9. Der Park hinter dem Ziel nach der Ankunft -------------------------------------------------------------------------------
// (Codex beim Gegenprüfen von #688, R84-A195: Bis zur Ankunft kennt nextRest den Park nicht, also merkte sich planStop keinen
// Weg. Danach galt jeder als neu, und OMI strich bei 10 von 150 Zielen den Park, für den der Akku noch reichte)
{
  const R = Math.PI / 180;
  const luft = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * R));
  const nichts = new Proxy({}, { get: () => () => {} });
  /**
   * Aus dem nächsten Nachbarort zum Ort ziel, 60 m davor L, dann bis zum Halt und 20 s stehen. laenger: Um so viele Meter ist der
   * Weg zum Park nach der Ankunft länger als beim Einplanen. null: kein Park hinter dem Ziel; sonst { name, weg: gestrichen? }.
   */
  const anfahrt = (ziel, laenger = 0) => {
    const Z = places[ziel];
    let demo = null;
    for (const S of places.filter((p) => p !== Z).sort((a, b) => luft(a, Z) - luft(b, Z)).slice(0, 6)) {
      const d = new MapDemo({ start: S.node, rng: () => 0.5 });
      d.target(ziel);
      if (d.trip.target === ziel && d.trip.reach().km < 400) { demo = d; break; }
    }
    if (!demo) return null;
    const { trip } = demo;
    for (let i = 0; i < 4000 && trip.target === ziel && trip.reach().m > 60.001; i++) demo.move(trip.s + Math.min(40, trip.reach().m - 60));
    const p = { speed: 5, capacity: 75, battery: 100, s: trip.s, x: 0 };
    const saetze = [];
    const host = {
      running: true, t: 15, player: p, world: { trip: () => trip }, stats: { stopsPlanned: 0 }, ui: nichts, navi: { target: Z }, auction: {}, say: (satz) => saetze.push(satz),
      halt: {}, // (danach bietet OMI nichts Neues an: geprüft wird nur, ob sie den Plan streicht)
    };
    const akku = new Akku(host);
    const L = akku.geschafft(akku.plaetze());
    if (trip.target !== ziel || trip.reach().m > 61 || !(L?.park >= 0)) return null;
    // der Akku schafft ihn gerade mit seiner Reserve (reachable), nach dem Bremsen und Anfahren am Ziel nicht mehr
    p.battery = ((L.m - L.realM) * REISE_AKKU.perM.open + L.realM * REISE_AKKU.perM.real) / REISE_AKKU.reserve + 0.05;
    if (p.battery >= REISE_AKKU.early) return null;
    akku.planStop();
    if (trip.stop !== L.park || trip.nextRest()) return null; // (nicht hinter dem Ziel)
    akku.stoppS -= laenger;
    for (let i = 0; i < 700 && trip.stop === L.park; i++) {
      host.t += 0.05;
      p.speed = trip.target >= 0 && trip.reach().m > 3 ? 5 : Math.max(0, p.speed - 0.15);
      demo.move(trip.s + p.speed * 0.05);
      p.s = trip.s;
      p.battery -= p.speed * 0.05 * REISE_AKKU.perM.real * 3;
      if (host.t >= akku.meter.next) akku.journeyBattery();
    }
    return { name: L.name, km: L.km, da: trip.target < 0, weg: trip.stop !== L.park, satz: saetze.at(-1) };
  };
  const alle = places.map((Z, i) => [Z.name, anfahrt(i), i]).filter(([, r]) => r);
  const weg = alle.filter(([, r]) => r.weg);
  ok(alle.length > 120 && alle.every(([, r]) => r.da), `Park hinter dem Ziel: nur ${alle.length} Ziele mit Ankunft geprüft`);
  ok(!weg.length, `Park hinter dem Ziel: an ${weg.length} von ${alle.length} Zielen nach der Ankunft gestrichen (${weg.slice(0, 2).map(([ort, r]) => `${ort}: „${r.satz}“`).join('; ')})`);
  // Gegenprobe: Ist der Weg über 100 m länger als beim Einplanen, gilt die Reserve, und wo ein näherer Platz liegt, streicht sie ihn
  const knapp = ['Burnhaupt-le-Haut', 'Soltau', 'Wüstenrot'].map((ort) => [ort, anfahrt(findPlace(ort), 98), anfahrt(findPlace(ort), 2000)]);
  for (const [ort, kurz, lang] of knapp) ok(kurz && !kurz.weg && lang.weg && lang.satz.startsWith(`${lang.name} ist auf dem neuen Weg zu weit.`), `${ort}: bei 98 m Mehrweg ${kurz?.weg ? 'gestrichen' : 'geblieben'}, bei 2 km ${lang?.weg ? 'gestrichen' : 'geblieben'} („${lang?.satz}“)`);
  console.log(`Der Park hinter dem Ziel nach der Ankunft: an ${alle.length} Zielen bleibt er eingeplant, 2 km Umweg streichen ihn (${knapp.map(([ort, , r]) => `${ort}: ${r.name} in ${r.km.toFixed(0)} km`).join(', ')})`);
}

for (const f of fehler) console.log('FEHLER: ' + f);
assert.equal(fehler.length, 0, `${fehler.length} Fehler`);
console.log('ladewahl-test: alles in Ordnung');
