// Jeder Ort als Startort, ohne Grafik: node tools/startorte-test.mjs
// Der Besitzer am 07.12.2026: „Ist es möglich, dass jede Stadt mit ihrer Tankstelle ein Startpunkt sein kann? Dies
// würde das Spiel abwechslungsreicher machen.“ – gewählt: zufällig, im Titel auf der großen Karte änderbar
// (game/starts.js). Hier aus JEDEM Startort:
// 1. Die Fahrt beginnt im Ladepark des Orts (das Ausparken endet am Startpunkt in der Spur), der Ortsplan stellt Park
//    und Brunnenplatz, und der Wagen findet aus dem Ort hinaus auf Autobahn oder Landstraße.
// 2. Navi = Welt (COMMON.md §9): Auf dem Weg aus dem Startort zum ersten Ziel führt der Weg der Karte nur dort über
//    Wasser, wo die Welt eine Brücke baut, und jede Brücke der Welt liegt auf dem Weg der Karte (bruecken-check.mjs).
//    Das gilt auch in Frankfurt, Köln und Hamburg: Wo der Stream beginnt, liegt der Fluss nicht auf dem Weg.
// 3. Ein Stream läuft: Das erste Gebot gilt einem anderen Ort, den das Navi über Straßen erreicht, und die erste
//    BrunnenTV-Folge kommt – im Mittel aller Startorte nach wenigen Minuten. Wie lange es aus einem Startort am Rand
//    der Karte dauert, hängt am Chat: Nimmt ein Gebot vor dem Zuschlag das nahe Ziel weg, bleibt dort oft nur ein
//    ferner Ort (Florida, Detroit, Barcelona: bis gut 36 Minuten). Darum fährt jeder Startort mit seiner eigenen Saat,
//    und geprüft werden der Mittelwert, der Anteil später Folgen und eine harte Grenze je Ort (CI-Prüfung vom
//    08.12.2026: Mit einer Saat für alle hingen fast alle Orte an denselben ersten Würfen, und die Grenze von
//    25 Minuten hielt nur mit Glück).
// Dazu: Orte ohne Straßen zu genug anderen (Inseln, Großbritannien, Japan …) sind keine Startorte, alle anderen schon.
const ctx = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (q) => ({ width: String(q).length * 10 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };
Date.prototype.getDay = () => 4; // ein Donnerstag wie in testlauf5-test (Sprachdurchsagen fragen den Wochentag)

const G = await import('../src/map/graph.js');
const { Trip, J } = await import('../src/game/trip.js');
const { NavModel } = await import('../src/map/navroute.js');
const { checkSection } = await import('./bruecken-check.mjs');
const { sectionWater } = await import('../src/map/crossings.js');
const { startList, startPlace, startKey, startbar, FIRST_START } = await import('../src/game/starts.js');
const { chargeOf, ROLL_T, rollPose } = await import('../src/world/xxl/charge.js');
const { STREET } = await import('../src/world/kit/layout.js');
const { autoTarget } = await import('../src/world/xxl/plan.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { makeStream, mulberry32 } = await import('./stream-sim.mjs');

let fails = 0;
let checks = 0;
const kinds = new Map();
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  const k = msg.replace(/^[^:]*: /, '').replace(/[-\d.,]+/g, '#');
  const n = (kinds.get(k) || 0) + 1;
  kinds.set(k, n);
  if (n <= 4) console.log('FEHLER: ' + msg);
};
const { places } = G;
const list = startList();

console.log('0. Welche Orte Startorte sind:');
{
  ok(list[0] === FIRST_START && new Set(list).size === list.length, 'Liste: Erlensee zuerst, jeder Ort einmal');
  ok(list.length >= 380 && list.length <= places.length, `nur ${list.length} von ${places.length} Orten sind Startorte`);
  // keine Straße hinüber zu genug Orten: Inseln, Großbritannien und Irland, Japan, Jordanien, Kap Verde …
  for (const name of ['Sylt', 'Helgoland', 'Wyk auf Föhr', 'Valletta', 'Palma', 'Adeje', 'Funchal', 'London', 'Dublin', 'Tokio', 'Petra']) {
    const i = places.findIndex((p) => p.name === name);
    ok(i >= 0 && !startbar(i) && startKey(places[i].key) === null, `${name} dürfte kein Startort sein`);
  }
  // die großen und die Flussorte, die Orte am selben Knoten wie ein anderer, Ausland in Europa und Amerika
  for (const name of ['Hamburg', 'Köln', 'Frankfurt am Main', 'Dreieich', 'Walldorf (Hessen)', 'Petersberg', 'Vatikanstadt', 'Wien', 'Amsterdam', 'Bergen', 'Anaheim']) {
    const i = places.findIndex((p) => p.name === name);
    ok(i >= 0 && list.includes(places[i].key), `${name} sollte Startort sein`);
  }
  const out = places.filter((p) => !list.includes(p.key)).map((p) => p.name);
  console.log(`  ${list.length} Startorte, keine: ${out.join(', ')}`);
}

console.log('1./2. Aus jedem Startort losfahren:');
const K = createCityKit(W);
const stat = { bridges: 0, sections: 0, land: 0 };
for (const id of list) {
  const pi = startPlace(id);
  const p = places[pi];
  const name = p.name;
  const ni = p.node;
  // 1. Ladepark, Ausparken, Ortsplan
  const trip0 = new Trip({ start: ni, place: pi, rng: mulberry32(3) });
  const sec = trip0.section;
  ok(sec.kind === 'stadt' && sec.start && sec.place === pi && trip0.home === pi, `${name}: Fahrt beginnt nicht im Ort`);
  const c = chargeOf(sec);
  ok(c && c.start && c.u > 40 && c.u < sec.s1 - sec.s0 - 40, `${name}: kein Ladepark am Start`);
  if (c) {
    const pose = rollPose(c.u, ROLL_T);
    ok(Math.abs(pose.u + sec.s0) < 0.05 && Math.abs(pose.x - STREET.lane) < 0.05, `${name}: Ausparken endet bei u ${pose.u.toFixed(2)}, x ${pose.x.toFixed(2)}`);
  }
  const plan = townPlan(K, sec);
  ok(plan.charge && c && Math.abs(plan.charge.u - c.u) < 1e-6 && plan.goal, `${name}: Ortsplan ohne Park oder Brunnenplatz`);
  let s = trip0.s;
  for (let i = 0; i < 4000 && (trip0.section.kind === 'stadt' || trip0.section.kind === 'zub'); i++) {
    s += 5;
    trip0.update(s, autoTarget(trip0));
  }
  const k0 = trip0.section.kind;
  ok(k0 === 'auf' || k0 === 'ab' || k0 === 'land', `${name}: nach ${(s / 1000).toFixed(1)} km noch nicht aus dem Ort hinaus (${k0})`);
  if (k0 === 'land') stat.land++;

  // 2. zum nächsten Ort, der mehr als 5 Minuten entfernt ist: Navi und Welt zeigen dasselbe Wasser
  const D = G.routeFrom(G.stateOfNode(ni), true);
  let tgt = -1;
  let best = Infinity;
  for (const q of places) {
    if (q.i === pi) continue;
    const r = D.toPlace(q.i);
    if (r.secs > 300 && r.secs < best) [best, tgt] = [r.secs, q.i];
  }
  ok(tgt >= 0, `${name}: kein Ziel über Straßen`);
  let sd = 5;
  const trip = new Trip({ start: ni, place: pi, rng: () => (sd = (sd * 16807) % 2147483647) / 2147483647 });
  const nav = new NavModel(trip);
  trip.setTarget(tgt, true);
  const seen = new WeakSet();
  let x = J.L0;
  let arrived = false;
  for (let k = 0; k < 6000 && !arrived; k++) {
    const cs = trip.section;
    const s2 = trip.s + (cs.kind === 'stadt' ? 4 : cs.kind === 'ab' || cs.kind === 'land' ? 14 : 6);
    if (cs.kind === 'ab') {
      const f = cs.fork;
      if (f && !f.taken && f.s - s2 < J.decel - 20) x = trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s2 - cs.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const q = trip.profile(s2);
    x = Math.min(Math.max(x, q.xmin), q.xmax);
    for (const e of trip.update(s2, x)) if (e.type === 'arrive' && e.place === tgt) arrived = true;
    nav.update(0.2);
    for (const [sid, cc] of nav.cache) {
      if (seen.has(cc)) continue;
      seen.add(cc);
      const sc = nav.secById(sid);
      if (!sc) continue;
      // (nur was zum Start gehört: der Startort und sein Zubringer – unterwegs prüft bruecken-test die Fahrten)
      if (!(sc.place === pi || sc.node === ni)) continue;
      stat.sections++;
      stat.bridges += sectionWater(sc.orig || sc).length;
      for (const m of checkSection(sc, cc.pieces)) ok(false, `${name}: ${m}`);
    }
  }
  ok(arrived, `${name}: erstes Ziel ${places[tgt] ? places[tgt].name : '–'} nicht erreicht`);
}
console.log(`  ${list.length} Startorte: Ladepark, Ausparken, Ortsplan; ${list.length - stat.land} hinaus zur Autobahn, ${stat.land} auf die Landstraße; ${stat.sections} Abschnitte am Start mit ${stat.bridges} Brücken geprüft`);
ok(stat.bridges >= 20, `zu wenig Brücken am Start geprüft (${stat.bridges})`);

console.log('3. Ein Stream aus jedem Startort:');
{
  // (gemessen über acht Gegenproben, Rüttel 0 bis 7: Mittel 5,9 bis 6,1 min, über 20 min 3 bis 7 Orte, über
  // 25 min 0 bis 2, spätestens 36,1 min. Seit dem Ziel-Takt vom 19.12.2026 soll das erste Ziel „durchschnittlich in
  // 7min“ erreicht sein, sagt der Eigentümer: Mittel höchstens 8 min)
  const GRENZE = { mittel: 8, spaet: [20, 0.04], sehrSpaet: [25, 0.02], hart: 50 };
  let sum = 0;
  let worst = { t: 0, name: '' };
  const times = [];
  for (const [i, id] of list.entries()) {
    const pi = startPlace(id);
    const name = places[pi].name;
    const S = makeStream({ seed: 1000 + i, start: places[pi].node, place: pi, endless: true });
    const g = S.game;
    let first = null;
    for (let k = 0; k < GRENZE.hart * 60 && !g.over && !S.log.tv.length; k++) {
      S.step(1);
      if (first === null && g.navi.target) first = g.navi.target.place;
    }
    ok(S.trip.home === pi, `${name}: Stream beginnt woanders`);
    ok(first !== null && first !== pi, `${name}: erstes Gebot ${first === null ? 'fehlt' : 'auf den Startort'}`);
    if (first !== null) ok(isFinite(G.routeFrom(G.stateOfNode(places[pi].node), true).toPlace(first).secs), `${name}: erstes Ziel ${places[first].name} nicht über Straßen erreichbar`);
    ok(S.log.tv.length >= 1, `${name}: in ${GRENZE.hart} Minuten keine BrunnenTV-Folge (erstes Ziel ${first !== null ? places[first].name : '–'})`);
    const t = S.log.tv.length ? S.log.tv[0].t / 60 : GRENZE.hart;
    times.push(t);
    sum += t;
    if (t > worst.t) worst = { t, name };
  }
  const mean = sum / list.length;
  const after = (m) => times.filter((t) => t > m).length;
  ok(mean <= GRENZE.mittel, `erste Folge im Mittel erst nach ${mean.toFixed(1)} min`);
  for (const [m, part] of [GRENZE.spaet, GRENZE.sehrSpaet]) ok(after(m) <= part * list.length, `${after(m)} von ${list.length} Startorten erst nach über ${m} min bei BrunnenTV`);
  console.log(`  erste Folge im Mittel nach ${mean.toFixed(1)} min, ${after(GRENZE.spaet[0])} Orte nach über ${GRENZE.spaet[0]} min, spätestens nach ${worst.t.toFixed(1)} min (${worst.name})`);
}

for (const [k, n] of kinds) if (n > 4) console.log(`  (… ${n}× ${k})`);
console.log(fails ? `startorte-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `startorte-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
