// Prüfstand der Überfahrten (Code-Audit 9, Befund DA4; Besitzer 17.12.2026, Karte „Sollen Gebote auch über Fähre,
// Eurotunnel oder Luftfracht führen?“, Option „Auch Luftfracht nach Übersee“): Gebote führen über jede Fähre, den
// Autozug nach Sylt, den Eurotunnel und die Luftfracht ab Frankfurt, wie das Navi am günstigsten fährt. Die Regeln dazu
// stehen in graph.js (COST.transit, umsteigen), trip.js (pickLeave, transitLocked, whatIf, reach, setStop) und navi.js
// (candidates). Die unabhängige Durchsicht vom 17.12.2026 (L1–L7, V1) fand, dass kein Prüfstand sie las; hier:
//  1. Flugregel: Geflogen wird nur, wohin keine Straße und keine Fähre führt – für alle Paare von Knoten.
//  2. Inselregel: Eine Insel ohne Straße (Helgoland, Föhr, Sylt, Dublin, Palma …) ist Ziel, nie Umsteigeplatz – auch
//     in der Fahrt, die an jedem Knoten selbst wählt (L2: Cuxhaven → Helgoland → Büsum zu einem Ziel in Dithmarschen).
//  3. Sperre vor dem Terminal: transitLocked meldet genau dann eine Überfahrt, wenn ein Gebot auf einen Ort diesseits
//     über sie führte (L1), und whatIf rechnet um die Grenze der Sperre so wie ein echtes setTarget.
//  4. Im Spiel ruhen die Gebote, solange eine Überfahrt feststeht, und kommen drüben wieder (L1).
//  5. Heimflüge: Wo jeder Ort einen Flug braucht (Kapstadt, Funchal, Jerewan, Santo Domingo Este), bietet niemand
//     weiter nach Übersee (L5); in den USA bleibt der Anteil der Flüge heim.
//  6. Die Fahrzeit des Navis fällt über eine Überfahrt nicht anders als die Uhr (L6: je Überfahrt 25 s, die nie
//     vergingen).
//  7. Ein Ladepark drüben ist erreichbar, wenn der Weg zum Ziel selbst übersetzt (V1: Snodland vor Calais, Nyråd vor
//     dem Fehmarnbelt).
//  8. Jede Art (Fähre, Autozug, Eurotunnel, Luftfracht) sagt das Navi mit dem Namen der Karte an, die Fahrt setzt über,
//     das Bild blendet am Übergang ab (auch ohne Wechsel der Fahrseite), und auf dem Ankunftsterminal gilt das Land
//     drüben.
//  9. Die Route im Navi und auf der großen Karte ist über jeder Überfahrt gestrichelt, auch wenn sie weit voraus liegt.
//   node tools/ueberfahrten-test.mjs
import * as G from '../src/map/graph.js';
import { Trip, J } from '../src/game/trip.js';
import { WorldNavi } from '../src/game/navi.js';
import { PARKS } from '../src/map/parks.js';
import { NavModel } from '../src/map/navroute.js';
import { naviLine, NaviScreen, dashes } from '../src/map/navview.js';
import { Persp } from '../src/map/persp.js';
import { THEMES } from '../src/map/mapview.js';
import { MapScreen } from '../src/ui/mapscreen.js';
import { abblende, FADE } from '../src/world/spiegel.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { RAD } from '../src/game/gluecksrad.js';
import { vielfahrer, omiFertig, radFaellig, radLaeuftAus } from './lib/gluecksrad.mjs';
import { CHAT, BOARD, fillTemplate } from '../src/data.js';
import { fmtEuro } from '../src/util.js';
import { untag } from '../src/game/game.js';
import { GROSSBIETER } from '../src/game/grosse.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails < 40) console.log('  FEHLER: ' + msg);
  }
};
const t0 = Date.now();
const name = (n) => {
  const i = G.places.findIndex((p) => p.name === n);
  if (i < 0) throw new Error('kein Ort ' + n);
  return i;
};
const isTransit = (k) => G.COST.transit[k] !== undefined;
const INSEL = G.nodes.map((n) => n.edges.length > 0 && n.edges.every((de) => isTransit(G.deKind(de))));

/** Fährt dem Navi nach (wie linksverkehr-test), bis stop(trip, events) wahr ist; false, wenn nie. */
function fahre(trip, stop, maxM = 400000) {
  let x = J.L0;
  const ende = trip.s + maxM;
  while (trip.s < ende) {
    const s = trip.s + 5;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      if (f && !f.taken && f.s - s < J.decel - 20) x = f.forced || trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
    } else x = J.L0;
    const p0 = trip.profile(s);
    const evs = trip.update(s, Math.min(Math.max(x, p0.xmin), p0.xmax));
    if (stop(trip, evs)) return true;
  }
  return false;
}
const tripAb = (ort) => new Trip({ start: G.places[name(ort)].node, place: name(ort) });
/** Der Zubringer zum nächsten Terminal einer Abfahrt vor dem Wagen (oder unter ihm). */
const zubringer = (t) => t.cur.sections.find((c) => c.kind === 'zub' && c.transitTo !== undefined && c.s1 > t.s);

// --- 1. Flugregel ---------------------------------------------------------------------------------------------------
{
  const NE = G.stateOfNode(0);
  const N = NE + G.nodes.length;
  const cost = new Float64Array(N);
  const via = new Array(N);
  const done = new Uint8Array(N);
  let paare = 0;
  let geflogen = 0;
  const falsch = [];
  for (const nd of G.nodes) {
    if (!nd.edges.length) continue;
    const st = G.stateOfNode(nd.i);
    const R = G.routeFrom(st);
    // dieselbe Suche ohne Flüge (mit der Inselregel wie routeFrom)
    cost.fill(Infinity);
    via.fill(null);
    done.fill(0);
    cost[st] = 0;
    const heap = [[0, st]];
    while (heap.length) {
      let bi = 0;
      for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[bi][0]) bi = i;
      const [c, s] = heap[bi];
      heap[bi] = heap[heap.length - 1];
      heap.pop();
      if (done[s]) continue;
      done[s] = 1;
      for (const t of G.transitions(s)) {
        if (t.type === 'flug' || G.umsteigen(s, t, via[s])) continue;
        if (c + t.cost < cost[t.to]) {
          cost[t.to] = c + t.cost;
          via[t.to] = t;
          heap.push([cost[t.to], t.to]);
        }
      }
    }
    for (const m of G.nodes) {
      const sm = G.stateOfNode(m.i);
      if (!isFinite(R.cost[sm])) continue;
      paare++;
      if (R.flights[sm] > 0) geflogen++;
      if (isFinite(cost[sm]) && R.flights[sm] > 0) falsch.push(`${nd.name} → ${m.name}`);
    }
  }
  ok(!falsch.length, `Flug, obwohl ein Weg ohne Flug führt: ${falsch.length} Paare, etwa ${falsch.slice(0, 4).join(', ')}`);
  ok(paare > 500000 && geflogen > 50000, `Flugregel: zu wenige Paare (${paare}, geflogen ${geflogen})`);
  // Beispiele ab Erlensee (graph.js COST: mit 400 + km × 0,05 flog das Navi nach Barcelona über Palma)
  const D = tripAb('Erlensee').distances();
  const wie = (ort) => D.toPlace(name(ort));
  ok(wie('Palma').hops >= 1 && wie('Palma').flights === 0, `Palma: ${JSON.stringify(wie('Palma'))} (erwartet: Fähre, kein Flug)`);
  for (const ort of ['Barcelona', 'Béziers']) ok(wie(ort).hops === 0, `${ort}: ${wie(ort).hops} Überfahrten (erwartet: Straße)`);
  for (const ort of ['Funchal', 'New York City', 'Kapstadt']) ok(wie(ort).flights === 1, `${ort}: ${wie(ort).flights} Flüge (erwartet 1)`);
  console.log(`1. Flugregel: ${paare} Paare von Knoten, davon ${geflogen} mit Flug`);
}

// --- 2. Inselregel, auch in der Fahrt ---------------------------------------------------------------------------------
{
  // an jedem Hafen mit Fähre oder Autozug zu einer Insel angekommen (wie nach einer Runde), dann jedes neue Ziel bis
  // 400 km: Die Fahrt plant (whatIf, wie setTarget) so viele Überfahrten wie die Routensuche, ohne Umstieg auf einer Insel
  const ports = G.nodes.filter((n) => !INSEL[n.i] && n.edges.some((de) => isTransit(G.deKind(de)) && INSEL[G.deTo(de)]));
  let faelle = 0;
  let haefen = 0;
  for (const port of ports) {
    const D0 = G.routeFrom(G.stateOfNode(port.i), true);
    const nah = G.places.filter((p) => isFinite(D0.toPlace(p.i).cost)).sort((a, b) => D0.toPlace(a.i).km - D0.toPlace(b.i).km);
    const ziel = port.places.length ? port.places[0].place : nah[0]?.i;
    const start = nah.find((p) => p.i !== ziel && G.nodes[p.node].places.length);
    if (ziel === undefined || !start) continue;
    const trip = new Trip({ start: start.node, place: start.i });
    trip.setTarget(ziel, true);
    if (!fahre(trip, (t, evs) => evs.some((e) => e.type === 'arrive'))) {
      ok(false, `Inselregel: nie in ${G.places[ziel].name} angekommen`);
      continue;
    }
    haefen++;
    const D = trip.distances();
    for (const p of G.places) {
      const to = D.toPlace(p.i);
      if (!isFinite(to.cost) || to.km > 400 || p.i === ziel) continue;
      faelle++;
      const u = trip.whatIf(p.i).ueber;
      const weg = `${G.places[ziel].name} → ${p.name}: ${u.map((s) => G.nodes[s.node].name).join(' → ') || 'Straße'}`;
      for (let k = 0; k + 1 < u.length; k++) ok(!(INSEL[u[k].node] && G.deFrom(u[k + 1].de) === u[k].node), `Umstieg auf einer Insel: ${weg}`);
      ok(u.length === to.hops, `${weg}: ${u.length} Überfahrten, die Routensuche (Gebote) sieht ${to.hops}`);
    }
  }
  ok(haefen >= 6 && faelle >= 400, `Inselregel: zu wenige Häfen oder Fälle (${haefen}, ${faelle})`);
  // die Fälle der Durchsicht: von Cuxhaven nach Dithmarschen um die Elbe, nicht über Helgoland
  const trip = tripAb('Cuxhaven');
  for (const ort of ['Büsum', 'Heide', 'Wacken']) {
    trip.setTarget(name(ort), false);
    ok(!trip.ueberfahrten().some((s) => G.nodes[s.node].name === 'Helgoland'), `Cuxhaven → ${ort} über Helgoland`);
  }
  console.log(`2. Inselregel: ${haefen} Häfen, ${faelle} Ziele`);
}

// --- 3. Sperre vor dem Terminal ---------------------------------------------------------------------------------------
{
  // a) vom Horizont vor dem Zubringer (sobald die Fahrt ihn angelegt hat, gut 2 km davor) bis zum Ende des
  //    Ankunftsterminals, alle 50 m: transitLocked meldet die Überfahrt genau dann, wenn ein Gebot auf einen Ort
  //    diesseits über sie führte
  let stellen = 0;
  for (const [von, nach, hier] of [['Erlensee', 'New York City', 'Mainz'], ['Bremerhaven', 'Helgoland', 'Bremerhaven'], ['Erlensee', 'London', 'Paris']]) {
    const trip = tripAb(von);
    trip.setTarget(name(nach), false);
    let drueben = false;
    let gesperrt = 0;
    let frei = 0;
    let erste = null;
    fahre(trip, (t) => {
      const sec = t.section;
      if (sec.kind === 'term' && sec.arrival) drueben = true;
      else if (drueben) return true;
      const z = zubringer(t);
      if (!(z ? z.s0 - t.s < 4000 : sec.kind === 'term') || Math.round(t.s) % 50 > 5) return false;
      const u = t.ueberfahrten();
      const L = t.transitLocked();
      const hin = t.whatIf(name(hier)).ueber.some((x) => u.length && x.de === u[0].de);
      stellen++;
      if (L) gesperrt++;
      else frei++;
      if (L && !erste) erste = z ? z.s0 - t.s : 0;
      ok(!!L === hin, `${von} → ${nach}, ${z ? (z.s0 - t.s).toFixed(0) + ' m vor dem Zubringer' : 'auf ' + sec.kind}: gesperrt ${!!L}, ein Gebot auf ${hier} führte ${hin ? '' : 'nicht '}über die Überfahrt`);
      return false;
    });
    ok(drueben && gesperrt > 40 && frei >= 5 && erste !== null && erste <= J.lockNode, `${von} → ${nach}: Sperre nicht gesehen (drüben ${drueben}, gesperrt ${gesperrt}, frei ${frei}, ab ${erste} m)`);
  }
  // b) whatIf gegen ein echtes setTarget um die Grenze der Sperre (dieselbe Fahrt je Stelle neu gefahren): Bis zum
  //    17.12.2026 sah whatIf zwischen 1,5 und 2,4 km vor dem Terminal noch die Überfahrt, die ein Gebot dort aufhob
  let neu = 0;
  for (const [von, nach, hier] of [['Erlensee', 'New York City', 'Mainz'], ['Bremerhaven', 'Helgoland', 'Bremerhaven'], ['Erlensee', 'London', 'Paris']]) {
    for (let d = 2400; d >= 0; d -= 120) {
      const bis = () => {
        const t = tripAb(von);
        t.setTarget(name(nach), false);
        return fahre(t, (q) => {
          const z = zubringer(q);
          return z && z.s0 - q.s <= d;
        }) ? t : null;
      };
      const a = bis();
      const b = bis();
      if (!a || !b) {
        ok(false, `${von} → ${nach}: ${d} m vor dem Zubringer nie erreicht`);
        continue;
      }
      neu++;
      const w = a.whatIf(name(hier));
      b.setTarget(name(hier), false);
      const echt = b.ueberfahrten().map((x) => x.de).join();
      ok(w.ueber.map((x) => x.de).join() === echt && Math.abs(w.km - b.reach().km) < 0.01, `${von} → ${nach}, ${d} m vor dem Zubringer, Gebot auf ${hier}: whatIf ${w.km.toFixed(1)} km über ${w.ueber.length} Überfahrten, setTarget ${b.reach().km.toFixed(1)} km über ${echt ? echt.split(',').length : 0}`);
    }
  }
  console.log(`3. Sperre: ${stellen} Stellen vor drei Terminals, ${neu} Gebote gegen whatIf`);
}

// --- 4. Im Spiel ruhen die Gebote vor dem Terminal ---------------------------------------------------------------------
{
  for (const [von, nach, seed] of [['Erlensee', 'New York City', 3], ['Bremerhaven', 'Helgoland', 5]]) {
    const S = makeStream({ seed, driver: DRIVERS.zuegig, endless: true, start: G.places[name(von)].node, place: name(von) });
    const g = S.game;
    const nv = g.navi;
    // wie nach der ersten Runde: das Gebot darf übersetzen
    nv.opening = false;
    nv.overbid(S.trip.s, 'Prüfstand', 10, nv.targets[name(nach)]);
    const gebote = [];
    const overbid = nv.overbid.bind(nv);
    // (Im Bieterfenster nach der Folge ruht kein Gebot, sonst endete der Stream: ziel.js updateNavi. Auf Helgoland ist der
    // Wagen dann manchmal schon wieder auf dem Weg zum Anleger. changeNavi stellt gleich auf „offen“, darum vorher merken)
    let fenster = false;
    const changeNavi = g.changeNavi.bind(g);
    g.changeNavi = (...a) => {
      fenster = g.auction.phase === 'fenster';
      changeNavi(...a);
      fenster = false;
    };
    nv.overbid = (...a) => {
      gebote.push({ t: g.t, gesperrt: !!nv.crossingLocked && !fenster, wo: S.trip.section.kind, ziel: a[3].name });
      return overbid(...a);
    };
    let gesperrt = 0;
    let drueben = -1;
    for (let k = 0; k < 6000 && S.step(0.5); k++) {
      const sec = S.trip.section;
      if (nv.crossingLocked) {
        gesperrt++;
        // ein Gebot stünde jetzt an (und der Zuschlag ist noch nicht gefallen: Sonst ruhten die Gebote schon seinetwegen,
        // und die Sperre selbst wäre nicht geprüft)
        if (drueben < 0) {
          g.zuschlag = () => {};
          if (g.auction.phase === 'fest') g.auction.phase = 'offen';
        }
        if (g.auction.phase === 'offen') g.T.bid = 0;
      } else {
        delete g.zuschlag;
        if (drueben < 0) g.T.bid = Math.max(g.T.bid, 99); // bis dahin bleibt das Ziel
      }
      if (drueben < 0 && sec.kind === 'term' && sec.arrival) {
        drueben = gebote.length;
        g.T.bid = 0;
      }
      if (drueben >= 0 && gebote.length > drueben) break;
    }
    const falsch = gebote.filter((x) => x.gesperrt);
    ok(!falsch.length, `${von} → ${nach}: ${falsch.length} Gebote, während die Überfahrt feststand, etwa ${JSON.stringify(falsch[0])}`);
    ok(gesperrt >= 60, `${von} → ${nach}: nur ${gesperrt} Schritte vor dem Terminal gesperrt`);
    ok(drueben >= 0 && gebote.length > drueben, `${von} → ${nach}: ${drueben < 0 ? 'nie drüben angekommen' : 'drüben kommt kein Gebot mehr'}`);
  }
  console.log('4. Gebote im Spiel: geprüft');
}

// --- 4b. … auch Glücksrad und Gegengebot (Code-Audit 10, Befund P4, 18.12.2026) --------------------------------------
// Jeder Weg, der das Ziel ändert, gehört in dieselbe Prüfung (PRUEFEN.md „Ein Wächter wirkt nur auf einem von zwei
// Wegen“): Gebot (4.), Glücksrad (Start, Gewinn, wheelTarget) und das Gegengebot nach „Siegen“ (2,2 s später). Vorher
// prüfte 4. nur das gewöhnliche Gebot, und alle vier Wächter ließen sich entfernen, ohne dass etwas rot wurde. In der
// Sperre wird jeder Weg erzwungen; dass sonst nichts ihn aufhält, zeigt jeweils eine Gegenprobe mit
// crossingLocked = false (am Objekt überdeckt).
{
  const frei = (nv, f) => {
    Object.defineProperty(nv, 'crossingLocked', { value: false, configurable: true });
    try {
      return f();
    } finally {
      delete nv.crossingLocked;
    }
  };
  let wege = 0;
  for (const [von, nach, seed] of [['Erlensee', 'New York City', 3], ['Bremerhaven', 'Helgoland', 5]]) {
    const S = makeStream({ seed, driver: DRIVERS.zuegig, endless: true, start: G.places[name(von)].node, place: name(von) });
    const g = S.game;
    const nv = g.navi;
    nv.opening = false;
    nv.overbid(S.trip.s, 'Prüfstand', 10, nv.targets[name(nach)]);
    // (kein Funkloch: Ist das Bild weg, dreht kein Rad, memes.js radFrei – auch nicht in den Gegenproben (2) und (6).
    // Rüttel-Probe, 23.12.2026: Bremerhaven → Helgoland mit der Verschiebung 320 und 335, 2 von 56 Läufen)
    g.T.funkloch = Infinity;
    const W = `${von} → ${nach}`;
    // bis auf den Zubringer zum Terminal (die Sperre steht fest, wohin das Ziel auch wechselte), das Ziel bleibt
    let k = 0;
    // (ohne Zuschlag auf dem Weg dorthin: Seit 19.12.2026 fällt er an der Ausfahrt zum Ziel und am Ende der Runde,
    // ziel.js AUKTION und navi.js TAKT – der Weg zum Terminal beginnt mit einer Ausfahrt, und die Auktion stünde fest)
    for (; k < 6000 && S.step(0.5); k++) {
      g.T.bid = Math.max(g.T.bid, 99);
      g.auction.abFor = null;
      g.eco.sinceArrival = 0;
      // (fiel der Zuschlag doch – an einer Ausfahrt, die ein früheres Gebot ansteuerte –, öffnet der Prüfstand die
      // Auktion wieder: Geprüft wird die Sperre der Überfahrt, nicht die Auktion; CI 19.12.2026, Erlensee, Keim 3)
      if (g.auction.phase === 'fest') g.auction.phase = 'offen';
      if (nv.crossingLocked && S.trip.section.kind === 'zub' && g.auction.phase === 'offen' && !nv.stopping) break;
    }
    if (!(nv.crossingLocked && S.trip.section.kind === 'zub')) {
      ok(false, `${W}: nie auf dem Zubringer zum Terminal`);
      continue;
    }
    const ziel = nv.target;
    const andere = g.bidTargets().find((t) => t !== ziel && !t.special);
    // (1) wheelTarget (ziel.js): Phase offen, kein Halt, ein anderes Ziel – nur die Sperre hält es auf
    g.wheelTarget('Prüfstand', andere);
    ok(nv.target === ziel, `${W}: Das Glücksrad setzt in der Sperre ein neues Ziel (wheelTarget: ${nv.target.name})`);
    // (2) Glücksrad-Start (memes.js updateRad): alle Voraussetzungen erfüllt
    const m = g.memes;
    vielfahrer(g);
    // (von den Orten vor dem Hafen passen nur wenige in die Runde: Hier rechnet das Rad alle nach, statt es später
    // wieder zu versuchen)
    RAD.pruef = Infinity;
    m.live = true;
    nv.bid = Math.max(nv.bid, RAD.minBid);
    g.T.bid = 0;
    g.bidPlan = { ...g.bidPlan, kind: 'step' };
    ok(!radFaellig(g), `${W}: Das Glücksrad beginnt zu drehen, während die Überfahrt feststeht`);
    m.rad = null;
    g.T.bid = 0;
    // (ohne Sperre auch keine, die eben erst fiel: crossWas, siehe (6))
    g.crossWas = false;
    ok(!!frei(nv, () => radFaellig(g)), `${W}: Gegenprobe – das Glücksrad dreht auch ohne Sperre nicht (der Fall prüft nichts)`);
    // (3) Glücksrad-Gewinn: Das Rad ist ausgelaufen, während die Überfahrt feststeht – es ändert nichts, und die bezahlte
    // Drehung kommt später nach
    if (m.rad) {
      const raeder = m.raeder;
      radLaeuftAus(g);
      m.updateRad();
      ok(!m.rad && m.raeder === raeder && nv.target === ziel && !!m.radOffen, `${W}: Das Glücksrad gewinnt in der Sperre (${m.raeder - raeder} gewonnen, Ziel ${nv.target.name})`);
      m.radOffen = null;
    }
    m.live = false;
    // (4) Gegengebot nach „Siegen“ (ziel.js updateNavi): Siegen wird geboten, solange die Sperre (überdeckt) frei ist;
    // 2,2 s später, in der Sperre, darf das Gegengebot nicht kommen
    const siegen = nv.targets.find((t) => t.special === 'siegen');
    const bt = g.bidTargets;
    const rnd = Math.random;
    g.bidTargets = () => [...bt.call(g), siegen];
    Math.random = () => 0;
    g.T.bid = 0;
    g.bidPlan = { ...g.bidPlan, kind: 'step' };
    // (die frische Pause drüben sähe in der überdeckten Sperre einen Übergang: hier nicht, der Wagen ist noch diesseits)
    g.crossWas = false;
    try {
      frei(nv, () => g.updateNavi(0));
    } finally {
      g.bidTargets = bt;
      Math.random = rnd;
    }
    ok(nv.target === siegen, `${W}: Gegenprobe – Siegen wird nicht geboten (Ziel ${nv.target.name}; der Fall prüft nichts)`);
    const t0 = g.t;
    let fest = true;
    while (g.t < t0 + 3 && S.step(0.25)) fest = fest && !!nv.crossingLocked && g.auction.phase === 'offen' && !nv.stopping && !g.roundNew;
    ok(fest, `${W}: Gegenprobe – in den 3 s nach Siegen war die Sperre nicht durchgehend fest oder die Runde neu (der Fall prüft nichts)`);
    ok(nv.target === siegen, `${W}: Das Gegengebot nach Siegen kommt, während die Überfahrt feststeht (Ziel ${nv.target.name})`);
    // (5) Drüben beginnt die Pause bis zum nächsten Gebot frisch (Code-Audit 10, Entscheidung des Eigentümers 18.12.2026):
    // Fällt die Sperre, während ein Gebot aufgestaut ist, kommt es nicht im selben Augenblick – sonst kam es noch auf dem
    // Ankunftsterminal und führte womöglich gleich wieder zurück. Gegenprobe: ohne die Sperre davor käme es sofort.
    if (fest) {
      g.updateNavi(0); // die Sperre steht fest
      g.T.bid = 0; // ein Gebot stünde an
      const n0 = g.stats.naviChanges;
      frei(nv, () => g.updateNavi(0)); // … und die Sperre fällt
      ok(g.stats.naviChanges === n0 && g.T.bid >= Math.min(4, g.bidPlan.delay) - 1e-9, `${W}: Drüben kommt das aufgestaute Gebot sofort (${g.stats.naviChanges - n0} Gebote, Pause ${g.T.bid.toFixed(2)} s, frisch wären ${g.bidPlan.delay.toFixed(2)} s)`);
      g.crossWas = false;
      g.T.bid = 0;
      frei(nv, () => g.updateNavi(0));
      ok(g.stats.naviChanges > n0, `${W}: Gegenprobe – ohne Sperre davor kommt das anstehende Gebot auch nicht (der Fall prüft nichts)`);
      // (6) … und für das Glücksrad, den anderen Weg zu einem neuen Ziel (Audit 11 R13-U1, 19.12.2026): Wurde es in der
      // Sperre fällig, drehte es gleich am Übergang los (im selben Bild, die Memes laufen vor updateNavi) und setzte noch
      // auf dem Ankunftsterminal ein Ziel zurück über die Überfahrt. Gegenprobe: ohne Sperre davor dreht es sofort.
      const rad = () => {
        m.rad = null;
        m.radT = 0; // fällig
        omiFertig(g);
        nv.bid = Math.max(nv.bid, RAD.minBid);
        g.bidPlan = { ...g.bidPlan, kind: 'step' };
        g.T.bid = Math.min(g.T.bid, 30);
      };
      m.live = true;
      rad();
      g.updateNavi(0); // die Sperre steht fest
      rad();
      frei(nv, () => m.updateRad()); // die Sperre ist eben gefallen, die Memes laufen vor updateNavi
      const imBild = !!m.rad;
      frei(nv, () => g.updateNavi(0)); // … dann updateNavi: die frische Pause
      if (!imBild) frei(nv, () => m.updateRad()); // das nächste Bild
      ok(!m.rad, `${W}: Drüben dreht das Glücksrad sofort (${imBild ? 'im Bild, in dem die Sperre fällt' : 'im Bild danach'}), vor der frischen Pause`);
      g.crossWas = false;
      rad();
      frei(nv, () => m.updateRad());
      ok(!!m.rad, `${W}: Gegenprobe – ohne Sperre davor dreht das fällige Glücksrad auch nicht (der Fall prüft nichts)`);
      m.rad = null;
      m.live = false;
    }
    wege++;
  }
  console.log(`4b. Glücksrad und Gegengebot in der Sperre: ${wege} Lagen`);
}

// --- 4c. Ein Rennen endet an der Überfahrt (Entscheidung des Eigentümers 19.12.2026, „Ja, drüben neu anfangen“) ------
// „Ein Duell oder Bieter-Chaos endet an der Überfahrt; drüben beginnt die nächste Runde erst nach der gewohnten frischen
// Pause.“ Vorher ruhte das Rennen nur: Drüben ging es nach 1,3 bis 5,5 s weiter, noch auf dem Ankunftsterminal, und im
// Duell stellte der Herausforderer das Navi zurück über die Überfahrt (Audit 11 R13-U-F1). Je Art des Rennens und der
// Überfahrt: Kurz vor dem Terminal (die Sperre steht fest) fallen zwei echte Gebote des Rennens (changeNavi, die Sperre
// dafür überdeckt) – das Rennen läuft. Im ersten Bild mit Sperre endet es: kein Rest seiner Gebote, kein Duell, das
// nächste Gebot ist keins des Rennens. Dann fährt der Wagen hinüber: kein Gebot in der Sperre, drüben keins vor der
// frischen Pause und keine Zeile des Rennens im Chat. Gegenprobe: ohne Sperre läuft das Rennen weiter.
{
  const frei = (nv, f) => {
    Object.defineProperty(nv, 'crossingLocked', { value: false, configurable: true });
    try {
      return f();
    } finally {
      delete nv.crossingLocked;
    }
  };
  const RENNEN = ['chaos', 'duel', 'bontana'];
  let lagen = 0;
  let zuschlaege = 0;
  for (const [von, nach, seed, art] of [['Erlensee', 'London', 1, 'duel'], ['Bremerhaven', 'Helgoland', 5, 'chaos'], ['Erlensee', 'New York City', 3, 'bontana'], ['Büsum', 'Sylt', 2, 'duel']]) {
    const S = makeStream({ seed, driver: DRIVERS.zuegig, endless: true, start: G.places[name(von)].node, place: name(von) });
    const g = S.game;
    const nv = g.navi;
    const offen = () => {
      // (ohne Zuschlag: geprüft wird die Überfahrt, nicht die Auktion – wie 4b)
      g.auction.abFor = null;
      g.eco.sinceArrival = 0;
      if (g.auction.phase === 'fest') g.auction.phase = 'offen';
    };
    nv.opening = false;
    nv.overbid(S.trip.s, 'Prüfstand', 10, nv.targets[name(nach)]);
    const W = `${art} vor ${von} → ${nach}`;
    for (let k = 0; k < 6000 && S.step(0.5); k++) {
      g.T.bid = Math.max(g.T.bid, 99);
      offen();
      if (nv.crossingLocked && S.trip.section.kind === 'zub' && g.auction.phase === 'offen' && !nv.stopping) break;
    }
    if (!(nv.crossingLocked && S.trip.section.kind === 'zub')) {
      ok(false, `${W}: nie auf dem Zubringer zum Terminal`);
      continue;
    }
    // das Rennen beginnt und läuft (zwei Gebote; die Sperre ist dafür überdeckt, crossWas danach falsch: Das nächste
    // Bild mit Sperre ist das erste)
    const B = g.eco.bids;
    B.chaos = B.duel = B.bontana = 0;
    if (art === 'duel') B.duel = 5;
    else if (art === 'chaos') B.chaos = 6;
    else B.bontana = 4;
    g.bidPlan = { kind: art, first: true, delay: 3, increment: 10 };
    const vorher = g.stats.naviChanges;
    for (let i = 0; i < 2; i++) {
      g.T.bid = 0;
      g.crossWas = false;
      frei(nv, () => g.updateNavi(0));
    }
    const lief = g.stats.naviChanges - vorher === 2 && g.bidPlan.kind === art && !g.bidPlan.first && (art === 'chaos' || !!g.duel);
    ok(lief, `${W}: Gegenprobe – ohne Sperre läuft das Rennen nicht weiter (${g.stats.naviChanges - vorher} Gebote, nächstes ${g.bidPlan.kind}${g.bidPlan.first ? ' (erstes)' : ''}, Duell ${!!g.duel})`);
    if (!lief) continue;
    const ziel = nv.target;
    const vorn = nv.bidder;
    // (die Navi-Durchsagen: Im Rennen kam noch keine – seine Gebote kommen zu schnell –, am Ende genau eine)
    const ansagen = () => S.log.speak.filter((x) => x.who === 'navi' && x.text.startsWith('Das Naviziel wurde vo'));
    const nAnsagen = ansagen().length;
    const jamesN = S.log.chat.length;
    // das erste Bild mit Sperre (die Takt-Leiter steigt nicht um das geplante Gebot, das nun entfällt: eco.cutRace)
    const stufe = B.level;
    const tEnde = g.t;
    g.updateNavi(0);
    ok(B.level === stufe, `${W}: Die Takt-Leiter steigt um ein Gebot des Rennens, das nie fiel (${stufe} → ${B.level})`);
    // (nextBid darf drüben ein neues Rennen ansetzen – dann mit first, es beginnt erst nach der Pause)
    const rest = B.chaos + B.duel + B.bontana;
    ok((rest === 0 || g.bidPlan.first) && !g.duel && !(RENNEN.includes(g.bidPlan.kind) && !g.bidPlan.first), `${W}: Das Rennen endet nicht, als die Überfahrt feststeht (noch ${rest} Gebote, Duell ${!!g.duel}, nächstes ${g.bidPlan.kind}${g.bidPlan.first ? ' (erstes)' : ''})`);
    ok(nv.target === ziel && nv.bidder === vorn, `${W}: Wer vorn lag, verliert das Ziel (${nv.bidder} · ${nv.target && nv.target.name}, vorher ${vorn} · ${ziel.name})`);
    // … und OMI sagt an, wer das Rennen mit welchem Betrag gewonnen hat, wie am Ende eines Duells (Entscheidung des
    // Eigentümers 19.12.2026, „OMI sagt Gewinner und Betrag“; Audit 11 Antwort-12: bis dahin endete es still, angesagt
    // erst beim Zuschlag): dieselbe Navi-Durchsage mit Gewinner und Betrag, genau einmal, noch vor dem Übergang – auch
    // nicht ein zweites Mal beim Zuschlag drüben, und James nennt dort kein Rennen mehr (R20-D1: es ist schon vorbei)
    const soll = fillTemplate(BOARD.neuesZiel, { wer: vorn, betrag: fmtEuro(nv.gebot, nv.gebot % 1 ? 2 : 0), ort: ziel.name });
    // hinüber: bis die Sperre drüben fällt, dann die frische Pause lang, mindestens FRUEH Sekunden (so lange dauerte
    // die Pause eines Rennens höchstens: Duell 5,5 s, Chaos 4,8 s; in R13-U-F1 kam das nächste Gebot nach 2 s), höchstens
    // eine Minute – danach kann der Wagen schon am Ziel sein, und eine neue Runde beginnt
    const FRUEH = 6;
    const n0 = g.stats.naviChanges;
    const c0 = S.log.chat.length;
    let faellt = null;
    let pause = 0;
    let fenster = 0;
    let weiter = '';
    let inSperre = 0;
    for (let k = 0; k < 4000 && S.step(0.25); k++) {
      offen();
      if (faellt === null) {
        inSperre = g.stats.naviChanges - n0;
        if (!nv.crossingLocked) {
          faellt = g.t;
          pause = g.T.bid;
          fenster = Math.max(FRUEH, Math.min(pause - 0.25, 60));
          if ((RENNEN.includes(g.bidPlan.kind) && !g.bidPlan.first) || g.duel) weiter = `${g.bidPlan.kind}, Duell ${!!g.duel}, in ${pause.toFixed(1)} s`;
        }
      } else if (g.t >= faellt + fenster + 0.5) break;
    }
    ok(faellt !== null, `${W}: Die Sperre fällt drüben nie`);
    if (faellt === null) continue;
    const drueben = S.trip.section.kind;
    ok(inSperre === 0, `${W}: ${inSperre} Gebote, während die Überfahrt feststand`);
    ok(!weiter, `${W}: Drüben geht das Rennen weiter (nächstes Gebot ${weiter})`);
    // (in der frischen Pause kein Gebot; danach darf eins kommen – auch ein Rennen, das drüben neu beginnt)
    const neu = S.log.chat.slice(c0).filter((c) => c.t >= faellt && c.t < faellt + fenster);
    const imPause = neu.filter((c) => c.bot === 'james' && / bietet /.test(c.text));
    ok(imPause.length === 0, `${W}: Gebot drüben vor der frischen Pause von ${pause.toFixed(1)} s (${imPause.map((c) => `nach ${(c.t - faellt).toFixed(1)} s: ${c.text}`).join(' · ')})`);
    const zeilen = new Set([...CHAT.bidDuel, ...CHAT.bidDuelEnd, ...CHAT.zehnerChaos, ...GROSSBIETER.flatMap((w) => [...w.rein, ...w.konter, ...w.ende])].map(untag));
    const echo = neu.filter((c) => zeilen.has(untag(c.text)));
    ok(echo.length === 0, `${W}: Drüben schreibt der Chat noch zum Rennen (${echo.map((c) => c.text).join(' · ')})`);
    {
      // (bis zum Ende der frischen Pause drüben: danach darf ein neues Gebot kommen, mit seiner eigenen Durchsage)
      const durch = ansagen().slice(nAnsagen).filter((x) => x.t < faellt + fenster);
      const vorUebergang = durch.filter((x) => x.t >= tEnde && x.t < faellt);
      ok(durch.length === 1 && vorUebergang.length === 1 && durch[0].text === soll, `${W}: Das Rennen endet an der Überfahrt, OMI sagte ${durch.length}-mal an (${durch.map((x) => `nach ${(x.t - tEnde).toFixed(1)} s „${x.text}“`).join(', ') || '–'}; Sperre fällt nach ${(faellt - tEnde).toFixed(1)} s), erwartet einmal davor „${soll}“`);
      // der Zuschlag drüben (ohne Gebot seitdem: dasselbe Ziel, derselbe Gewinner und Betrag)
      if (g.stats.naviChanges === n0) {
        const bisher = ansagen().length;
        const c1 = S.log.chat.length;
        g.zuschlag();
        for (let k = 0; k < 24; k++) S.step(0.25);
        const zu = S.log.chat.slice(c1).filter((c) => c.bot === 'james' && /^Zuschlag für /.test(c.text));
        ok(ansagen().length === bisher, `${W}: Der Zuschlag drüben sagte dasselbe Ziel noch einmal an (${ansagen().slice(bisher).map((x) => x.text).join(' · ')})`);
        ok(zu.length === 1 && !zu[0].text.includes('Das Rennen ist entschieden'), `${W}: Zuschlag drüben: ${zu.map((c) => c.text).join(' · ') || 'kein Zuschlag'} (das Rennen endete schon an der Überfahrt)`);
        zuschlaege++;
      }
      const james = S.log.chat.slice(jamesN).filter((c) => c.bot === 'james' && c.text.includes('Das Rennen ist entschieden'));
      ok(james.length === 0, `${W}: James sagt noch „Das Rennen ist entschieden“ (${james.map((c) => c.text).join(' · ')})`);
    }
    lagen++;
    if (lagen === 1) console.log(`  4c. ${W}: Sperre fällt bei ${faellt.toFixed(1)} s (${drueben}), frische Pause ${pause.toFixed(1)} s`);
  }
  ok(lagen === 4, `4c. nur ${lagen} von 4 Lagen geprüft`);
  ok(zuschlaege >= 3, `4c. nur ${zuschlaege} Zuschläge drüben geprüft`);
  console.log(`4c. Rennen enden an der Überfahrt: ${lagen} Lagen, jedes Ende mit der Durchsage von Gewinner und Betrag, ${zuschlaege} Zuschläge drüben ohne zweite`);
}

// --- 5. Heimflüge ------------------------------------------------------------------------------------------------------
{
  /** Anteil der Gebote nach Zahl der Flüge am Ort ort, der Stream begann in Erlensee. */
  const anteile = (ort, etappe) => {
    const trip = tripAb(ort);
    trip.home = name('Erlensee');
    const nv = new WorldNavi({ trip: () => trip });
    nv.opening = false;
    nv.etappe = etappe;
    const D = trip.distances();
    const w = [0, 0, 0, 0, 0];
    let sum = 0;
    for (const t of nv.candidates()) {
      w[D.toPlace(t.place).flights] += t.weight;
      sum += t.weight;
    }
    return w.map((x) => x / sum);
  };
  for (const ort of ['Kapstadt', 'Funchal', 'Jerewan', 'Santo Domingo Este']) {
    for (const etappe of [1, 3, 6]) {
      const a = anteile(ort, etappe);
      ok(a[2] === 0 && a[3] === 0 && a[1] > 0.99, `${ort}, Etappe ${etappe}: ${(100 * (a[2] + a[3])).toFixed(1)} % der Gebote weiter nach Übersee (zwei Flüge), ${(100 * a[1]).toFixed(1)} % heim`);
    }
  }
  // in den USA: die Orte dort und die Flüge heim (gemessen 17.12.2026: 39,9 % heim)
  for (const ort of ['Chicago', 'New York City']) {
    const a = anteile(ort, 3);
    ok(a[1] > 0.25 && a[1] < 0.55 && a[0] > 0.45, `${ort}, Etappe 3: ${(100 * a[1]).toFixed(1)} % heim, ${(100 * a[0]).toFixed(1)} % dort`);
  }
  // auf dem Weg dorthin, wo ohne Flug fast nur noch das Ziel selbst zu erreichen ist: Auch wenn der Runde nur noch wenig
  // Zeit bleibt, stehen zwei andere Orte zur Wahl, höchstens einen Flug entfernt. (Kurz vor Osaka war es keiner, und der
  // Chat bot auf Aachen, den ersten Ort der Karte: Rüttel-Probe, 23.12.2026)
  let lagen = 0;
  for (const ort of ['Kapstadt', 'Funchal', 'Osaka', 'Petra', 'Adeje']) {
    const trip = tripAb('Erlensee');
    trip.setTarget(name(ort), false);
    const nv = new WorldNavi({ trip: () => trip });
    nv.opening = false;
    nv.etappe = 4;
    nv.target = nv.targets[name(ort)];
    const zuwenig = [];
    const zuweit = new Set();
    let s = -Infinity;
    const da = fahre(trip, (t) => {
      if (t.s - s < 400 || t.transitLocked()) return false;
      s = t.s;
      const D = t.distances();
      for (const rest of [270, 400, 700]) {
        nv.budget = rest;
        const wahl = nv.candidates().filter((x) => x !== nv.target);
        lagen++;
        if (wahl.length < 2) zuwenig.push(`${t.section.kind}, noch ${rest} s: ${wahl.map((x) => x.name).join(', ') || 'keiner'}`);
        for (const x of wahl) if (D.toPlace(x.place).flights > 1) zuweit.add(x.name);
      }
      return t.section.kind === 'stadt' && t.section.place === nv.target.place;
    });
    ok(da && !zuwenig.length, `Auf dem Weg nach ${ort} stehen in ${zuwenig.length} Lagen keine zwei anderen Orte zur Wahl (${zuwenig[0] ?? 'nie angekommen'})`);
    ok(!zuweit.size, `Auf dem Weg nach ${ort} stehen Orte zur Wahl, die zwei Flüge entfernt sind: ${[...zuweit].join(', ')}`);
  }
  console.log(`5. Heimflüge: geprüft, dazu die Wahl in ${lagen} Lagen auf dem Weg nach Übersee`);
}

// --- 6. Fahrzeit über die Überfahrt -------------------------------------------------------------------------------------
{
  for (const [von, nach] of [['Erlensee', 'New York City'], ['Bremerhaven', 'Helgoland']]) {
    const trip = tripAb(von);
    trip.setTarget(name(nach), false);
    let vor = null;
    let nach1 = null;
    fahre(trip, (t) => {
      const sec = t.section;
      const r = { s: t.s, ...t.reach() };
      if (sec.kind === 'term' && !sec.arrival) vor = r;
      // (erst ein Stück auf dem Ankunftsterminal: genau an seinem Anfang zählt reach die Überfahrt noch mit)
      if (sec.kind === 'term' && sec.arrival && t.s > sec.s0 + 1) {
        nach1 = { ...r, hop: G.edges[sec.de >> 1].km };
        return true;
      }
      return false;
    });
    ok(vor && nach1, `${von} → ${nach}: nie über die Überfahrt`);
    if (!vor || !nach1) continue;
    const dSecs = vor.secs - nach1.secs;
    const dUhr = vor.clock - nach1.clock;
    const dKm = vor.km - nach1.km;
    ok(dSecs > 0 && Math.abs(dSecs - dUhr) < 0.05, `${von} → ${nach}: Über die Überfahrt (${(nach1.s - vor.s).toFixed(0)} m Straße) fällt die Fahrzeit um ${dSecs.toFixed(1)} s, die Uhr um ${dUhr.toFixed(1)} s`);
    ok(Math.abs(dKm - nach1.hop) < 0.05, `${von} → ${nach}: Die Entfernung fällt über die Überfahrt um ${dKm.toFixed(2)} km, die Überfahrt ist ${nach1.hop} km lang`);
  }
  console.log('6. Fahrzeit: geprüft');
}

// --- 7. Ladepark drüben ---------------------------------------------------------------------------------------------------
{
  for (const [von, nach] of [['Erlensee', 'London'], ['Erlensee', 'Kopenhagen']]) {
    const trip = tripAb(von);
    trip.setTarget(name(nach), false);
    let park = null;
    fahre(trip, (t) => {
      if (Math.round(t.s) % 500 > 5) return false;
      const u = t.ueberfahrten();
      if (!u.length) return true;
      if (t.transitLocked()) return false;
      park = t.restsAhead(8).find((q) => q.park >= 0 && q.m > u[0].s0 - t.s) || null;
      return !!park;
    });
    ok(park, `${von} → ${nach}: kein Ladepark drüben angeboten (der Prüfstand braucht einen)`);
    if (!park) continue;
    trip.setStop(park.park);
    const r = trip.reach();
    ok(isFinite(r.km) && trip.plan().done && trip.ueberfahrten().length >= 1, `${von} → ${nach}: Ladestopp ${PARKS[park.park].name} drüben geplant, Weg ${r.km} km, ${trip.ueberfahrten().length} Überfahrten`);
  }
  console.log('7. Ladepark drüben: geprüft');
}

// --- 8. Jede Art angesagt, gefahren, und drüben das Land der Ankunft ---------------------------------------------------
{
  // (Durchsicht DA4, L3: Strich die Ansage der Überfahrt oder hieß der Eurotunnel „Autozug nach Folkestone“ oder blieb
  // das Land der Abfahrt hinter dem Ankunftsterminal stehen – Blitzer- und Baustellenschilder, Landfarbe im Navi –,
  // merkte es kein Prüfstand)
  // (dazu das Kärtchen des Navis während der Überfahrt, naviLine: „Durch den Eurotunnel – gleich geht es weiter“, die
  // anderen wie bisher – Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-w; bis dahin stand auf dem
  // Eurotunnel „Mit dem Autozug“, HUD und Tafeln sagten „Eurotunnel“)
  const KARTE = { 'Fähre nach Helgoland': 'Überfahrt mit der Fähre', 'Autozug nach Sylt': 'Mit dem Autozug', 'Eurotunnel nach Folkestone': 'Durch den Eurotunnel', 'Luftfracht nach New York City': 'Im Frachtflieger' };
  for (const [von, nach, kind, head] of [['Bremerhaven', 'Helgoland', 'faehre', 'Fähre nach Helgoland'], ['Büsum', 'Sylt', 'zug', 'Autozug nach Sylt'], ['Erlensee', 'London', 'zug', 'Eurotunnel nach Folkestone'], ['Erlensee', 'New York City', 'flug', 'Luftfracht nach New York City']]) {
    const karten = new Set();
    const trip = tripAb(von);
    trip.setTarget(name(nach), false);
    const nav = new NavModel(trip);
    let angesagt = 0;
    let dann = 0;
    let falsch = '';
    let schwarz = 0;
    let fern = 0;
    let gefahren = null;
    let drueben = null;
    let wechsel = null;
    fahre(trip, (t, evs) => {
      const sec = t.section;
      // die Abblende (spiegel.js, main.js spiegelTick): am Übergang schwarz, ob die Fahrseite wechselt oder nicht;
      // fern davon nichts
      const f = abblende(t);
      schwarz = Math.max(schwarz, f);
      const z = zubringer(t);
      if (z && z.s0 - t.s > 300) fern = Math.max(fern, f);
      for (const e of evs) {
        if (e.type === 'transit' && !gefahren) gefahren = e;
        if (e.type === 'country') wechsel = { ...e, s: t.s }; // (der letzte vor dem Ankunftsterminal)
      }
      // (das Navi im Bild um die Überfahrt: Sein Sprung hinüber, hop, zeigt das Kärtchen)
      if (sec.kind === 'term' || (z && z.s1 - t.s < 200)) {
        nav.update(0.05);
        const hop = nav.hopPose();
        if (hop) {
          const L = naviLine(nav.instruction(), hop);
          karten.add(L.forms[0].map((x) => x.t).join(' '));
        }
      }
      if (sec.kind === 'term' && sec.arrival && t.s > sec.s0 + FADE) {
        drueben = { cc: t.country, soll: G.nodes[sec.node].cc, from: G.nodes[sec.de & 1 ? G.edges[sec.de >> 1].b : G.edges[sec.de >> 1].a].cc, s0: sec.s0 };
        return true;
      }
      if (Math.round(t.s) % 50 > 5) return false;
      const ins = nav.instruction();
      if (ins.turn === kind) {
        angesagt++;
        if (ins.head !== head) falsch = ins.head;
      }
      // (auch „dann …“ vor der Ausfahrt und auf dem Weg zum Terminal nennt sie so: Code-Audit 11 R41-W1, dort stand vor
      // Calais „dann Autozug nach Folkestone“ – trip.afterExitAt gab die Kante nicht mit)
      if (/^dann (Fähre|Autozug|Eurotunnel|Luftfracht) nach /.test(ins.sub)) {
        dann++;
        if (ins.sub !== 'dann ' + head) falsch = ins.sub;
      }
      return false;
    });
    ok(angesagt >= 10 && dann >= 5 && !falsch, `${von} → ${nach}: ${angesagt}× „${head}“ angesagt, ${dann}× „dann …“${falsch ? `, auch „${falsch}“` : ''}`);
    const karte = `${KARTE[head]} – gleich geht es weiter`;
    ok(karten.size === 1 && karten.has(karte), `${von} → ${nach}: das Kärtchen des Navis in der Überfahrt sagt ${[...karten].map((x) => '„' + x + '“').join(', ') || 'nichts'} statt „${karte}“`);
    ok(schwarz > 0.9 && fern === 0, `${von} → ${nach}: Abblende am Übergang höchstens ${schwarz.toFixed(2)}, fern davon ${fern.toFixed(2)}`);
    ok(gefahren && gefahren.kind === kind && G.nodes[gefahren.to].name === head.split(' nach ')[1], `${von} → ${nach}: gefahren ${gefahren ? gefahren.kind + ' nach ' + G.nodes[gefahren.to].name : 'nichts'}`);
    ok(drueben && drueben.cc === drueben.soll, `${von} → ${nach}: auf dem Ankunftsterminal gilt das Land ${drueben && drueben.cc}, es ist ${drueben && drueben.soll}`);
    if (drueben && drueben.from !== drueben.soll) ok(wechsel && wechsel.to === drueben.soll && wechsel.s >= drueben.s0, `${von} → ${nach}: kein Landeswechsel ${drueben.from} → ${drueben.soll} am Ankunftsterminal (${JSON.stringify(wechsel && { to: wechsel.to, s: wechsel.s })})`);
  }
  console.log('8. Ansage, Fahrt und Land drüben: geprüft');
}

// --- 9. Auf der Route gestrichelt, auch weit voraus ----------------------------------------------------------------------
// (Code-Audit 11 R59-D, Frage 1: Im Überblick nach einem neuen Ziel und auf der großen Karte zog die Route durchgehend
// übers Meer, etwa Liverpool → Dublin; gestrichelt wurde sie erst gut 2 km vor dem Terminal, sobald die Fahrt es kannte.)
{
  const knoten = (n) => G.project(G.nodes[n].lat, G.nodes[n].lon);
  const nah = (P, i, q) => Math.hypot(P[i] - q.x, P[i + 1] - q.y) < 0.02;
  let weit = 0;
  let geprueft = 0;
  let nav = null;
  for (const [von, nach] of [['Erlensee', 'Dublin'], ['Erlensee', 'London'], ['Bremerhaven', 'Helgoland'], ['Büsum', 'Sylt'], ['Erlensee', 'New York City']]) {
    const trip = tripAb(von);
    trip.setTarget(name(nach), false);
    nav = new NavModel(trip);
    let falsch = '';
    let naechste = -Infinity;
    fahre(trip, (t, evs) => {
      if (evs.some((e) => e.type === 'transit')) return true;
      if (t.s < naechste) return false;
      naechste = t.s + 2500;
      nav.update(0.05);
      const soll = t.ueberfahrten();
      const L = nav.route.line;
      const ist = L.crossings(Math.max(0, nav.routeA()));
      geprueft++;
      if (!L.map.some((q) => q.kind === 'transit')) weit++;
      const passt = ist.length === soll.length && ist.every(([a, b], i) => {
        const P = L.slice(a, b);
        const e = G.edges[soll[i].de >> 1];
        const [p, q] = soll[i].de & 1 ? [e.b, e.a] : [e.a, e.b];
        return nah(P, 0, knoten(p)) && nah(P, P.length - 2, knoten(q));
      });
      if (!passt) falsch ||= `bei ${Math.round(t.s / 1000)} km Straße ${ist.length} Überfahrten auf der Route statt ${soll.length} (${soll.map((c) => G.nodes[c.node].name + ' → ' + G.nodes[G.deTo(c.de)].name).join(', ')})`;
      return false;
    });
    ok(!falsch, `${von} → ${nach}: ${falsch}`);
  }
  ok(weit >= 5, `Route über eine Überfahrt: nur ${weit}× weit davor geprüft`);
  // gezeichnet: je Überfahrt ein weißes Band und Striche in der Farbe der Route, im Navi und auf der großen Karte
  const trip = tripAb('Erlensee');
  trip.setTarget(name('Dublin'), false);
  nav = new NavModel(trip);
  nav.update(0.05);
  nav.reroute = 9;
  const log = [];
  const S = Object.create(NaviScreen.prototype);
  Object.assign(S, { view: { scale: 1 }, cam: new Persp().set(326, 460, 0.9, 900), tv: { w: 652 }, gz0: -100, gz1: 1e4, ground: (P) => P, band: (c, P, hw, farbe) => log.push(farbe) });
  S.drawRoute({}, nav, THEMES.light, null);
  const weiss = log.filter((f) => f === '#ffffff').length;
  ok(weiss === 2, `Navi: ${weiss} statt 2 gestrichelte Überfahrten auf Erlensee → Dublin gezeichnet`);
  const strich = [];
  globalThis.Path2D ??= class { moveTo() {} lineTo() {} };
  const stift = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'setLineDash' ? (d) => d.length && strich.push(d) : k === 'measureText' ? () => ({ width: 0 }) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  const M = Object.create(MapScreen.prototype);
  Object.assign(M, { nav: { pose: { x: 0, y: 0, dx: 0, dy: -1 }, trail: [], rivers: [], route: nav.route, routeA: () => nav.routeA(), trip: null }, w: 1100, h: 700 });
  M.drawTrip(stift, { scale: 40, toScreen: (x, y, o) => ((o[0] = x), (o[1] = y), o) }, THEMES.light, true);
  ok(strich.length === 2, `Große Karte: ${strich.length} statt 2 gestrichelte Überfahrten auf Erlensee → Dublin gezeichnet`);
  // die Striche im Bild stehen genau dort, wo sie ohne den Kasten stünden, und eine Fähre weit voraus kostet nichts
  let sd = 7;
  const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  const alles = [-1e9, -1e9, 1e9, 1e9];
  const kasten = [-300, -100, 300, 500];
  const laenge = (D) => {
    let l = 0;
    for (let i = 2; i < D.length; i += 2) {
      if (Number.isNaN(D[i]) || Number.isNaN(D[i - 2])) continue;
      const d = Math.hypot(D[i] - D[i - 2], D[i + 1] - D[i - 1]);
      for (let j = 0.05; j < 1; j += 0.1) {
        const x = D[i - 2] + (D[i] - D[i - 2]) * j;
        const z = D[i - 1] + (D[i + 1] - D[i - 1]) * j;
        if (x > kasten[0] && x < kasten[2] && z > kasten[1] && z < kasten[3]) l += d / 10;
      }
    }
    return l;
  };
  let anders = 0;
  let summe = 0;
  for (let k = 0; k < 200; k++) {
    const P = [R() * 1500, R() * 1500];
    for (let i = 0; i < 8; i++) P.push(P[P.length - 2] + R() * 450, P[P.length - 1] + R() * 450);
    const [a, b] = [laenge(dashes(P, 10, 10, alles)), laenge(dashes(P, 10, 10, kasten))];
    summe += a;
    if (Math.abs(a - b) > 3) anders++;
  }
  ok(anders === 0 && summe > 1000, `Striche im Kasten: ${anders} von 200 Linien anders als ohne ihn (${summe.toFixed(0)} px Striche)`);
  ok(dashes([0, 1e5, 3e6, 4e5], 10, 10, kasten).length === 0, 'Striche einer Fähre weit außerhalb des Bilds');
  console.log(`9. Route gestrichelt: ${geprueft} Stellen auf fünf Fahrten, davon ${weit} weit vor dem Terminal`);
}

if (fails) {
  console.error(`ueberfahrten-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`ueberfahrten-test: ${checks} Prüfungen, alles in Ordnung · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
