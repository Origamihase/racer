// Prüfstand der Weiterfahrt hinter dem Brunnen (trip.js planAb und setTarget mit danach, navi.js zwischenZiel,
// zwischenstopp.js zwischenUmweg). Die Straße hinter einem Halt legt die Fahrt schon vor ihm
// fest (J.horizon). Bis zum 22.12.2026 galt der Plan zum Brunnen dahinter weiter: Am ersten Knoten fuhr die Fahrt
// geradeaus, am zweiten wieder auf den Ort zu, den sie eben besucht hatte. Gemessen auf main 710f1ce: An 8 von 585 Zielen
// ging es hinaus, zurück durch denselben Ort und dieselbe Straße noch einmal hinaus (Kleve, Bad Salzig, Elend, Gifhorn);
// nach 9 von 600 Zwischenstopps lag derselbe Ort noch einmal auf dem Weg zum Ziel der Runde (St. Goar → Koblenz →
// Wuppertal: 244 s zu viel), und der Umweg, mit dem ein Brunnen zur Wahl stand, war bis zu 231 s zu klein.
//  1. Gewöhnliche Ziele: Ankunft in jedem Ort an einer Landstraße aus verschiedenen Richtungen, dann das nächste Ziel:
//     nie hinaus, zurück und auf derselben Straße noch einmal hinaus.
//  2. Zwischenstopps: die gefundenen Fälle und gewürfelte. Hinter dem Brunnen liegt derselbe Ort nicht noch einmal auf dem
//     Weg – ob der Wagen dort hielt oder vorbeirollte –, und die Fahrt dauert genau so lange, wie zwischenUmweg es zur
//     Wahl sagt. Am Brunnen gilt schon der Weg zum Ziel der Runde, und wer unterwegs noch einmal plant (rePlan, etwa mit
//     Taste L), lässt die Straße voraus liegen.
//     Fährt das Navi zum Ziel der Runde oder über den Brunnen mit einer Fähre, steht kein Brunnen zur Wahl.
//  3. Ein Ladestopp vor oder hinter dem Zwischenstopp ändert daran nichts: erst der Park, dann der Brunnen, dann das Ziel.
//  4. Vorbeigerollt, und das nächste Gebot gilt demselben Ort (navi.js miss): Er liegt jetzt hinter dem Wagen, der Weg
//     dreht so früh um, wie es geht.
//  5. Karte des Navis (navroute.js guessNext, wayAfter) und Kurven (course.js nextHead) sehen weiter als der angelegte Weg
//     (Trip.pickNext): Was sie voraussagen, nimmt die Fahrt.
//  Gegenprobe: Mit dem alten Verhalten (der Plan gilt hinter dem Halt weiter, danach unbekannt) fallen 1 und 2 auf.
//   node tools/weiterfahrt-test.mjs [gewürfelte Zwischenstopps (300)]
import * as G from '../src/map/graph.js';
import { Trip, J } from '../src/game/trip.js';
import { startbar } from '../src/game/starts.js';
import { zubWaterLen } from '../src/map/crossings.js';
import { WorldNavi } from '../src/game/navi.js';
import { ZWISCHEN, zwischenOrte, zwischenUmweg } from '../src/game/zwischenstopp.js';
import { MapPlanner } from '../src/game/course.js';
import { NavModel } from '../src/map/navroute.js';
import { PARKS } from '../src/map/parks.js';
import { mulberry32 } from '../src/util.js';

const N = Number(process.argv[2]) || 300;
const t0 = Date.now();
let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  ✗ ' + msg);
  }
};
const fmt = (x, d = 0) => x.toFixed(d).replace('.', ',');
const ort = (name) => {
  const p = G.places.find((q) => q.name === name);
  if (!p) throw new Error('kein Ort: ' + name);
  return p;
};

/** Fährt, wie das Navi es sagt, bis stop(trip, Ereignisse) true liefert (10 m je Schritt). */
function fahre(trip, stop, schritt = null, max = 40000) {
  let s = trip.s;
  for (let i = 0; i < max; i++) {
    s += 10;
    let x = J.L0;
    const sec = trip.section;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      x = 1.875;
      if (f && !f.taken && f.s - s < J.decel - 20) x = f.forced || trip.planFor(f) === 'exit' ? J.L0 : 5.625;
      else if (s - sec.s0 > J.accel) x = 5.625;
    }
    const p = trip.profile(s);
    const vor = schritt && schritt(trip);
    const evs = trip.update(s, Math.min(Math.max(x, p.xmin), p.xmax));
    if (vor) vor();
    if (stop(trip, evs)) return true;
  }
  return false;
}
const an = (trip, evs) => evs.some((e) => e.type === 'arrive');
/** Straßen (gerichtete Kanten) des geplanten Wegs, der Reihe nach. */
const strassen = (trip) => trip.plan().legs.filter((L) => L.sec.de >= 0 && (L.sec.kind === 'land' || L.sec.kind === 'ab')).map((L) => L.sec.de);
const nochmal = (trip, place) => trip.plan().legs.some((L) => L.sec.kind === 'stadt' && L.sec.place === place && L.s0 > trip.s);

// --- 1. Gewöhnliche Ziele ------------------------------------------------------------------------------------------------
/** Ankunft in p aus je Richtung anders, dann das nächste Ziel: die Fälle, in denen der Weg eine Schleife fährt. */
function ziele(orte, je, rnd) {
  const out = { faelle: 0, schleifen: [] };
  for (const p of orte) {
    const von = G.routeFrom(G.stateOfNode(p.node), true);
    const nah = G.places.filter((q) => q.i !== p.i && G.nodes[q.node].edges.length && von.toPlace(q.i).hops === 0 && von.toPlace(q.i).secs > 150 && von.toPlace(q.i).secs < 500);
    for (let a = 0; a < je && nah.length; a++) {
      const A = nah[Math.floor(rnd() * nah.length)];
      const trip = new Trip({ start: A.node, place: A.i, rng: rnd });
      trip.setTarget(p.i, true);
      if (!fahre(trip, an)) {
        ok(false, `${A.name} → ${p.name}: nie angekommen`);
        continue;
      }
      const D = trip.distances(true);
      const Z = G.places.filter((q) => q.i !== p.i && D.toPlace(q.i).hops === 0 && D.toPlace(q.i).secs > 300 && D.toPlace(q.i).secs < 800);
      if (!Z.length) continue;
      const z = Z[Math.floor(rnd() * Z.length)];
      trip.setTarget(z.i, true);
      out.faelle++;
      const L = strassen(trip);
      if (L.length > 1 && L.indexOf(L[0], 1) > 0) out.schleifen.push(`${A.name} → ${p.name} → ${z.name}`);
    }
  }
  return out;
}
console.log('1. Gewöhnliche Ziele:');
const land = G.places.filter((p) => G.nodes[p.node].edges.some((de) => G.deKind(de) === 'land'));
{
  const r = ziele(land, 3, mulberry32(22));
  for (const f of r.schleifen) ok(false, `Schleife hinter dem Ziel: ${f}`);
  ok(r.faelle > 300, `nur ${r.faelle} Ankünfte`);
  checks += r.faelle;
  console.log(`  ${r.faelle} Ankünfte an ${land.length} Orten mit Landstraße, ${r.schleifen.length} Schleifen`);
}

// --- 1b. Erstes Gebot nach dem Start oder einem Brunnen (#541, #680) ----------------------------------------------------------
// Vor dem ersten Gebot stand in Mannheim schon die A6 fest. Nach Heidelberg ging es am Start 47,55 km weit,
// aus Worms kommend 50,26 km. Durch das Festlegen vor dem Halt hing der Umweg von der Anfahrt ab.
{
  const von = [
    'Worms', 'Bingen am Rhein', 'Saarbrücken', 'Straßburg', 'Scharbeutz', 'Wyk auf Föhr', 'Karlsruhe', 'Lübeck',
    'Hamburg', 'Hannover', 'Koblenz', 'Mainz', 'Bonn', 'Berlin', 'Köln', 'Dresden', 'Aachen', 'München',
    'Freiburg im Breisgau', 'Nürnberg', 'Leipzig', 'Basel', 'Kassel', 'Bayreuth',
  ].map(ort);
  const paare = [['Mannheim', 'Heidelberg', 24], ['Kiel', 'Malente', 47], ['Flensburg', 'Sylt', 87]];
  let ankuenfte = 0;
  for (const [a, b, max] of paare) for (const [A, B] of [[ort(a), ort(b)], [ort(b), ort(a)]]) {
    const st = G.stateOfNode(A.node);
    const direkt = G.routeTo(B.i).next[st].de;
    for (const start of [null, ...von]) {
      const wo = `${start?.name ?? 'Start'} → ${A.name} → ${B.name}`;
      const p = start || A;
      const trip = new Trip({ start: p.node, place: p.i, rng: mulberry32(2) });
      const nv = new WorldNavi({ trip: () => trip });
      // Keine Überfahrt als erstes Gebot. Sylt nur nach Ankunft, am Start gesondert die Rechnung prüfen.
      nv.opening = !start;
      const gebot = (q) => nv.overbid(trip.s, 'Test', 10, nv.targets.find((t) => t.place === q.i));
      if (start) {
        gebot(A);
        if (!fahre(trip, an)) {
          ok(false, wo + ': erster Brunnen fehlt');
          continue;
        }
        ankuenfte++;
      } else {
        trip.update(83.47, J.L0, 14);
        if (A.name === 'Sylt' || B.name === 'Sylt') {
          if (A.name === 'Sylt') ok(trip.whatIf(B.i).km < max, wo + ': Umweg mit Autozug');
          if (B.name === 'Sylt') ok(!isFinite(trip.whatIf(B.i, true).km), wo + ': Autozug zum Start angeboten');
          continue;
        }
      }
      const s = trip.s;
      const km = trip.km;
      const nah = trip.cur.sections.filter((c) => c.s1 >= s && c.s0 < s + J.lockNode);
      const frame = trip.autobahnView()?.frame;
      const w = trip.whatIf(B.i, nv.opening);
      ok(trip.anschluss(null, 0).st === st, wo + ': Ladestopps rechnen erst ab dem falschen Anschluss');
      gebot(B);
      const r = trip.reach();
      ok(r.km < max && trip.plan().legs.find((l) => l.sec.de >= 0)?.sec.de === direkt, `${wo}: Umweg, ${fmt(r.km, 2)} km`);
      ok(w.km === r.km && w.m === r.m && w.secs === r.secs, wo + ': Vorschau weicht ab');
      ok(trip.s === s && trip.autobahnView()?.frame === frame && nah.every((c) => trip.cur.sections.includes(c)), wo + ': sichtbare Straße ersetzt');
      ok(fahre(trip, an) && Math.abs(trip.km - km + r.hop - r.km) < 0.011, wo + ': weiter gefahren als angesagt');
    }
  }
  ok(ankuenfte === 144, `nur ${ankuenfte} Ankünfte`);
  console.log(`  Gebot am Start und nach ${ankuenfte} Ankünften in sechs Richtungen`);
}

// Würde der kurze Start ein Gebot auf eine andere Straße zwingen? Beide Längen miteinander
// vergleichen, damit ein neues Stück Straße fehlende wie überflüssige Orte beim Namen nennt.
{
  class Gegenprobe extends Trip {
    add(path, kind, len, extra) {
      if (kind === 'zub' && extra?.start) len = len === J.feed ? J.back : J.feed;
      return super.add(path, kind, len, extra);
    }
  }
  const fehlt = [];
  const zuViel = [];
  for (const p of G.places.filter((q) => startbar(q.i))) {
    if (zubWaterLen(p.i, p.node, true) > J.feed) continue; // Brücke braucht die Länge ohnehin
    const start = (Fahrt) => new Fahrt({ start: p.node, place: p.i, rng: mulberry32(2) });
    const echt = start(Trip);
    const lang = echt.cur.sections.find((c) => c.start && c.kind === 'zub').len > J.feed;
    const strassen = G.nodes[p.node].edges.filter((de) => ['land', 'ab'].includes(G.deKind(de)));
    if (!lang && new Set(strassen.map(G.deRoad)).size < 2) continue;
    const probe = start(Gegenprobe);
    const [kurz, frei] = lang ? [probe, echt] : [echt, probe];
    for (const t of [kurz, frei]) t.update(83.47, J.L0, 14);
    const nv = new WorldNavi({ trip: () => kurz });
    // Die ungekürzte Auswahl prüfen, bevor das Navi Ziele mit großen Umwegen ausblendet.
    nv.changes = 1;
    const voraus = kurz.cur.sections.filter((c) => c.kind === 'stadt' && !c.spotDone && c.s1 > kurz.s).map((c) => c.place);
    const ziele = [...nv.nearby(kurz, kurz.distances(true), voraus).keys()];
    // Mannheim kommt von Heidelberg aus erst mit der kürzeren Strecke ins Zeitfenster.
    if (p.key === 'Heidelberg') ziele.push(ort('Mannheim').i);
    const erste = (r) => r.legs.find((l) => l.sec.de >= 0)?.sec.de;
    const lohnt = ziele.some((i) => {
      const a = kurz.whatIf(i, true);
      const b = frei.whatIf(i, true);
      return b.km < a.km && b.secs < a.secs && erste(a) >= 0 && erste(b) >= 0 && G.deRoad(erste(a)) !== G.deRoad(erste(b));
    });
    if (lohnt && !lang) fehlt.push(p.key);
    if (!lohnt && lang) zuViel.push(p.key);
  }
  ok(!fehlt.length, 'Längerer Zubringer fehlt in ' + fehlt.join(', '));
  ok(!zuViel.length, 'Längerer Zubringer überflüssig in ' + zuViel.join(', '));
}

// --- 2. Zwischenstopps -----------------------------------------------------------------------------------------------------
// (gefunden mit 880 gewürfelten Zwischenstopps auf main 710f1ce: Dort lag der Ort danach noch einmal auf dem Weg)
const FAELLE = [
  ['Traben-Trarbach', 'Koblenz', 'St. Wendel'],
  ['Weingarten', 'Friedrichshafen', 'Zernez'],
  ['Binz', 'Gelbensande', 'Timmendorfer Strand'],
  ['St. Goar', 'Koblenz', 'Wuppertal'],
  ['Landsberg am Lech', 'Schwangau', 'Wüstenrot'],
  ['Leuna', 'Wieda', 'Seesen'],
  ['Innsbruck', 'Seefeld in Tirol', 'Romanshorn'],
  ['Cochem', 'Koblenz', 'Hagen'],
  ['Trier', 'Cochem', 'Kehrig'],
  ['Soest', 'Horn-Bad Meinberg', 'Seesen'],
  ['Beverungen', 'Hameln', 'Paderborn'],
  ['Ingolstadt', 'Seefeld in Tirol', 'Vaduz'],
].map((f) => f.map(ort));
/** Fahrt von A zum Ziel Z mit Navi (navi.js), im Navi steht Z. */
function runde(A, Z, rnd) {
  const trip = new Trip({ start: A.node, place: A.i, rng: rnd });
  const nv = new WorldNavi({ trip: () => trip });
  nv.opening = false;
  nv.target = nv.targets.find((t) => t.place === Z.i);
  if (!nv.target) return null;
  trip.setTarget(Z.i);
  return { trip, nv, stopp: (p) => nv.targets.find((t) => t.place === p.i) };
}
/** Das Ziel, zu dem der Weg gilt, hinter einem geplanten Ladepark (Index in places, −1 ohne). */
const gilt = (trip) => {
  const pol = trip.stop >= 0 ? trip.policy.then : trip.policy;
  return pol ? pol.place : -1;
};
/**
 * Ein Zwischenstopp: wählen, hinfahren, am Brunnen rollen Meter weiter, dann wieder das Ziel der Runde. zurueck: Der Ort
 * liegt danach noch einmal auf dem Weg; genannt, gefahren: der Umweg zur Wahl und der, den die Fahrt fährt; dort: das
 * Ziel, zu dem der Weg schon am Brunnen gilt.
 */
function zwischenstopp({ trip, nv }, t, rollen, schritt = null) {
  const haupt = nv.target;
  const direkt = trip.reach().secs;
  const genannt = zwischenUmweg(nv, haupt, t).secs;
  nv.zwischenZiel(t);
  const hin = trip.reach().secs;
  if (!fahre(trip, an, schritt)) return null;
  const dort = gilt(trip);
  const s0 = trip.s;
  if (rollen) fahre(trip, (q) => q.s >= s0 + rollen, schritt);
  const gerollt = trip.s > s0 ? (trip.s - s0) / G.PACE.stadt : 0;
  nv.weiterZumZiel();
  const weiter = trip.reach().secs;
  return { zurueck: nochmal(trip, t.place), genannt, gefahren: hin + gerollt + weiter - direkt, dort };
}
/** Gewürfelte Runden mit einem Brunnen auf dem Weg: [A, Brunnen, Z]. */
function wuerfle(n, rnd) {
  const orte = G.places.filter((p) => G.nodes[p.node].edges.length);
  const out = [];
  for (let v = 0; v < 40 * n && out.length < n; v++) {
    const A = orte[Math.floor(rnd() * orte.length)];
    const D = G.routeFrom(G.stateOfNode(A.node), true);
    const Z = orte.filter((q) => q.i !== A.i && D.toPlace(q.i).hops === 0 && D.toPlace(q.i).secs > 540 && D.toPlace(q.i).secs < 800);
    if (!Z.length) continue;
    const z = Z[Math.floor(rnd() * Z.length)];
    const ganz = D.toPlace(z.i).secs;
    const R = G.routeTo(z.i, true);
    const B = orte.filter((q) => q.i !== A.i && q.i !== z.i && D.toPlace(q.i).hops === 0 && D.toPlace(q.i).secs > 0.3 * ganz && D.toPlace(q.i).secs < 0.65 * ganz && D.toPlace(q.i).secs + R.secs[G.stateOfNode(q.node)] < ganz + 240);
    if (B.length) out.push([A, B[Math.floor(rnd() * B.length)], z]);
  }
  return out;
}
console.log('2. Zwischenstopps:');
const gewuerfelt = wuerfle(N, mulberry32(2212));
const alle = [...FAELLE, ...gewuerfelt];
{
  let n = 0;
  let groesste = 0;
  let geplant = 0;
  alle.forEach(([A, B, Z], k) => {
    const r = runde(A, Z, mulberry32(k));
    const t = r && r.stopp(B);
    if (!t) return;
    const wo = `${A.name} → ${B.name} → ${Z.name}${k % 2 ? ' (vorbeigerollt)' : ''}`;
    // (alle 50 m noch einmal planen, solange der Brunnen voraus schon steht: Es bleibt alles, wie es ist)
    let i = 0;
    let neu = 0;
    const planen = (trip) => {
      if (i++ % 5 || !trip.cur.sections.some((c) => c.kind === 'stadt' && c.place === B.i && !c.spotDone)) return;
      const v = trip.version;
      trip.rePlan();
      geplant++;
      if (trip.version !== v) neu++;
    };
    // (abwechselnd: Halt am Brunnen, 2 m hinter dem Zielpunkt, und vorbeigerollt, bis die Welt den Halt aufgibt –
    // world/xxl/plan.js STOP_AFTER_SPOT und ZIEL_FENSTER.pass)
    const z = zwischenstopp(r, t, k % 2 ? 30 : 0, planen);
    ok(!neu, `${wo}: noch einmal geplant, und die Straße voraus wurde ${neu}-mal neu gebaut`);
    ok(!!z, `${wo}: am Brunnen nie angekommen`);
    if (!z) return;
    n++;
    ok(!z.zurueck, `${wo}: hinter dem Brunnen führt der Weg zurück in denselben Ort`);
    ok(z.dort === Z.i, `${wo}: am Brunnen gilt der Weg ${z.dort >= 0 ? 'nach ' + G.places[z.dort].name : 'nirgendwohin'}`);
    const daneben = Math.abs(Math.max(0, z.gefahren) - z.genannt);
    groesste = Math.max(groesste, daneben);
    ok(daneben < 0.5, `${wo}: Umweg ${fmt(z.genannt)} s genannt, ${fmt(z.gefahren)} s gefahren`);
  });
  ok(n >= FAELLE.length + 0.9 * N, `nur ${n} Zwischenstopps gefahren`);
  ok(geplant > 5 * n, `nur ${geplant}-mal noch einmal geplant`);
  console.log(`  ${n} Zwischenstopps (${FAELLE.length} gefundene Fälle), Umweg genannt gegen gefahren höchstens ${fmt(groesste, 1)} s daneben`);
}

// (übers Wasser: Von Halsskov nach Malente fährt das Navi in 689 s mit der Fähre, über Straßen wären es 1371 s. Bis zum
// 22.12.2026 zählte der Umweg gegen den Weg über Straßen: Flensburg stand mit 181 s zur Wahl, gefahren waren es 863 s –
// gefunden von Codex)
{
  let n = 0;
  let sonst = 0;
  const wasser = (A, Z, rnd) => {
    const r = runde(A, Z, rnd);
    if (!r || !r.trip.ueberfahrten().length) return;
    const { trip, nv } = r;
    n++;
    const wahl = () => zwischenOrte(nv, trip.distances(true), mulberry32(n), null, ZWISCHEN.umweg);
    const L = wahl();
    ok(!L.length, `${A.name} → ${Z.name} mit einer Überfahrt: zur Wahl stehen ${L.map((o) => o.t.name).join(', ')}`);
    // (Gegenprobe: nur über Straßen gerechnet, stünde etwas zur Wahl)
    nv.opening = true;
    if (wahl().length) sonst++;
  };
  for (const [a, b, z] of [['Halsskov', 'Flensburg', 'Malente'], ['Halsskov', 'Rendsburg', 'SkylineTV-LIVE-Stadt'], ['Laboe', 'Flensburg', 'Malmö']]) {
    const [A, B, Z] = [a, b, z].map(ort);
    const r = runde(A, Z, mulberry32(1));
    const u = zwischenUmweg(r.nv, r.nv.target, r.stopp(B));
    ok(!u.frei, `${a} → ${b} → ${z}: steht trotz der Überfahrt zur Wahl`);
    const f = zwischenstopp(r, r.stopp(B), 0);
    ok(!!f && Math.abs(Math.max(0, f.gefahren) - u.secs) < 0.5, `${a} → ${b} → ${z}: Umweg ${fmt(u.secs)} s genannt, ${f ? fmt(f.gefahren) : '–'} s gefahren`);
    wasser(A, Z, mulberry32(1));
  }
  const orte = G.places.filter((p) => G.nodes[p.node].edges.length);
  for (let k = 0; k < orte.length && n < 60; k += 3) {
    const A = orte[k];
    const frei = G.routeFrom(G.stateOfNode(A.node));
    const land = G.routeFrom(G.stateOfNode(A.node), true);
    const Z = orte.filter((q) => q.i !== A.i && frei.toPlace(q.i).hops > 0 && frei.toPlace(q.i).secs > ZWISCHEN.ab && land.toPlace(q.i).secs < 1500);
    if (Z.length) wasser(A, Z[k % Z.length], mulberry32(k));
  }
  ok(n > 20 && sonst > 10, `nur ${n} Ziele mit einer Überfahrt, ${sonst} davon mit Brunnen an der Straße`);
  // … und ein Brunnen, zu dem nur eine Überfahrt führt, steht auch auf dem Weg zu einem Ziel an Land nicht zur Wahl
  for (const [A, , Z] of FAELLE) {
    const r = runde(A, Z, mulberry32(1));
    const land = r.trip.distances(true);
    const insel = r.nv.targets.find((t) => !Number.isFinite(land.toPlace(t.place).secs));
    ok(!r.trip.ueberfahrten().length && !zwischenUmweg(r.nv, r.nv.target, insel).frei, `${A.name} → ${insel.name} → ${Z.name}: steht trotz der Überfahrt zur Wahl`);
  }
  console.log(`  ${n} Ziele mit einer Überfahrt: kein Brunnen zur Wahl (nur über Straßen gerechnet bei ${sonst})`);
}

// --- 3. Mit geplantem Ladestopp ----------------------------------------------------------------------------------------------
console.log('3. Mit geplantem Ladestopp:');
/** Der Ladepark, der B auf der Straße am nächsten liegt. */
function parkBei(B) {
  const D = G.routeFrom(G.stateOfNode(B.node), true);
  return PARKS.reduce((best, p) => (D.km[G.stateOfNode(p.node)] < D.km[G.stateOfNode(PARKS[best].node)] ? p.i : best), 0);
}
{
  let n = 0;
  for (let k = 0; k < alle.length && n < 12; k++) {
    const [A, B, Z] = alle[k];
    const r = runde(A, Z, mulberry32(k));
    const t = r && r.stopp(B);
    if (!t) continue;
    const { trip, nv } = r;
    const haupt = nv.target;
    nv.zwischenZiel(t);
    // (ein Park am Weg zum Brunnen, geplant wie mit Taste L)
    const park = trip.restsAhead(4).find((q) => q.park >= 0);
    if (!park) continue;
    trip.setStop(park.park);
    let geladen = false;
    const da = fahre(trip, (q, evs) => {
      if (evs.some((e) => e.type === 'park' && e.planned)) geladen = true;
      return an(q, evs);
    });
    if (!geladen) continue;
    n++;
    const wo = `${A.name} → ${park.name} → ${B.name} → ${Z.name}`;
    ok(da, `${wo}: am Brunnen nie angekommen`);
    nv.weiterZumZiel();
    ok(nv.target === haupt && trip.target === Z.i, `${wo}: danach steht ${nv.target && nv.target.name} im Navi`);
    ok(!nochmal(trip, B.i), `${wo}: hinter dem Brunnen führt der Weg zurück in denselben Ort`);
  }
  ok(n >= 6, `nur ${n} Fahrten mit Ladestopp vor dem Zwischenstopp`);
  // Taste L kurz vor dem Brunnen: Der Park liegt dahinter, und am Brunnen gilt der Weg erst dorthin, dann zum Ziel der Runde
  let m = 0;
  for (let k = 0; k < alle.length && m < 12; k++) {
    const [A, B, Z] = alle[k];
    const r = runde(A, Z, mulberry32(k));
    const t = r && r.stopp(B);
    if (!t) continue;
    const { trip, nv } = r;
    nv.zwischenZiel(t);
    const vor = (q) => q.section.kind === 'stadt' && q.section.place === B.i && q.section.spotS - q.s < 150;
    if (!fahre(trip, vor)) continue;
    const pk = parkBei(B);
    trip.setStop(pk);
    const wo = `${A.name} → ${B.name} → ${PARKS[pk].name} → ${Z.name}`;
    if (!fahre(trip, an) || trip.stop !== pk) continue;
    m++;
    ok(trip.policy.park === pk && gilt(trip) === Z.i, `${wo}: am Brunnen gilt der Weg ${gilt(trip) >= 0 ? 'nach ' + G.places[gilt(trip)].name : 'nirgendwohin'}`);
    nv.weiterZumZiel();
    let geladen = false;
    const da = fahre(trip, (q, evs) => {
      if (evs.some((e) => e.type === 'park' && e.planned)) geladen = true;
      return an(q, evs);
    }, null, 6000);
    ok(da && geladen, `${wo}: ${da ? 'am Park vorbei' : 'nie angekommen'}`);
  }
  ok(m >= 6, `nur ${m} Fahrten mit Ladestopp hinter dem Zwischenstopp`);
  console.log(`  ${n} Fahrten: Ladepark, Brunnen, Ziel der Runde; ${m} Fahrten: Brunnen, Ladepark, Ziel der Runde`);
}

// --- 4. Derselbe Ort noch einmal -----------------------------------------------------------------------------------------------
/** Von A nach B, 30 m am Brunnen vorbei; dann steht B wieder im Navi. */
function vorbei(A, B, rnd) {
  const trip = new Trip({ start: A.node, place: A.i, rng: rnd });
  trip.setTarget(B.i);
  if (!fahre(trip, an)) return null;
  const s0 = trip.s;
  fahre(trip, (q) => q.s >= s0 + 30);
  trip.setTarget(B.i);
  return trip;
}
console.log('4. Vorbeigerollt, derselbe Ort noch einmal:');
{
  let n = 0;
  let groesste = -Infinity;
  [['Bad Hersfeld', 'Bad Salzschlirf'].map(ort), ...alle].forEach(([A, B], k) => {
    const trip = vorbei(A, B, mulberry32(k));
    if (!trip) return;
    // die letzte Straße, die schon feststeht (J.lockNode): Von ihrem Ende an gilt der kürzeste Weg zurück laut Karte
    const L = trip.cur.sections;
    const i = L.findLastIndex((c) => c.leave && c.s0 > trip.s && c.s0 - trip.s < J.lockNode);
    const fest = i >= 0 ? L.slice(i).find((c) => c.de >= 0 && c.kind !== 'auf') : null;
    if (!fest || fest.kind !== 'land') return;
    n++;
    const mehr = trip.reach().secs - trip.reach(fest.s1).secs - G.routeTo(B.i).secs[fest.de];
    groesste = Math.max(groesste, mehr);
    // (Karte und Fahrt messen den Weg durch die Orte verschieden, das macht bis zu 80 s aus)
    ok(mehr < 120, `${A.name} → ${B.name}, vorbeigerollt und noch einmal ${B.name}: ${fmt(mehr)} s länger zurück als nötig`);
  });
  ok(n > 15, `nur ${n} Fälle an einer Landstraße`);
  console.log(`  ${n} Fälle an einer Landstraße, zurück höchstens ${fmt(groesste)} s länger als auf der Karte`);
}

// --- 5. Karte und Kurven -----------------------------------------------------------------------------------------------------
console.log('5. Karte und Kurven:');
{
  let n = 0;
  let hinter = 0;
  let selbe = 0;
  let karte = 0;
  let kurven = 0;
  const kurs = new MapPlanner({ graph: G });
  // Die Vorhersage am Ende des angelegten Wegs gegen die Straße (oder den Ort), die die Fahrt dort im selben Schritt anlegt
  const voraus = (wo) => (trip) => {
    const L = trip.cur.sections;
    const f = trip.cur.frontier;
    if (!f || f.t !== 'node') return null;
    const vorher = L[L.length - 1];
    const ziel = trip.target;
    const vorbei = !L.some((c) => c.kind === 'stadt' && c.place === ziel && !c.spotDone);
    const pick = trip.pickNext(trip.cur);
    const navi = new NavModel(trip);
    const next = navi.guessNext(trip.cur, vorher);
    const way = navi.wayAfter(trip.cur, L.length - 1);
    const head = kurs.nextHead(vorher, trip, trip.cur);
    return () => {
      const i = trip.cur.sections.indexOf(vorher);
      const neu = i >= 0 ? trip.cur.sections.slice(i + 1) : [];
      if (!neu.length) return;
      n++;
      if (!vorbei) hinter++;
      if (vorbei && vorher.place === ziel) selbe++;
      const da = `${wo}, an ${G.nodes[f.n].name}:`;
      // (der Halt, der hier kommt: der Ort des Ziels oder der geplante Ladepark)
      const halt = neu[0].kind === 'stadt' || (neu[0].kind === 'zub' && !neu[0].back) ? neu[0] : null;
      const strasse = neu.find((c) => c.de >= 0);
      const de = strasse ? strasse.de : -1;
      const name = (c) => (c.place >= 0 ? G.places[c.place].name : c.park >= 0 ? PARKS[c.park].name : 'Straße ' + c.de);
      const nimmt = `die Fahrt nimmt ${halt ? name(halt) : 'Straße ' + de}`;
      ok(!!pick && (pick.goal ? !!halt : !halt && de === pick.t.de), `${da} vorausgesagt ${pick && (pick.goal ? 'der Halt' : 'Straße ' + pick.t.de)}, ${nimmt}`);
      if (next) {
        karte++;
        ok(next.kind === 'zub' ? !!halt && next.place === halt.place && next.park === (halt.park ?? -1) : next.de === de, `${da} die Karte zeichnet ${name(next)}, ${nimmt}`);
      }
      if (way >= 0) ok(!halt && way === de, `${da} die Karte dreht den Ort auf Straße ${way}, ${nimmt}`);
      if (head !== null) {
        kurven++;
        ok(!halt && head === kurs.headStart(de), `${da} die Kurve läuft auf eine andere Straße zu, ${nimmt}`);
      }
    };
  };
  alle.slice(0, FAELLE.length + 24).forEach(([A, B, Z], k) => {
    const r = runde(A, Z, mulberry32(k));
    const t = r && r.stopp(B);
    if (t) zwischenstopp(r, t, 0, voraus(`${A.name} → ${B.name} → ${Z.name}`));
  });
  // … und zurück in den Ort, an dessen Brunnen der Wagen eben vorbeirollte: erst weiter, dann zurück
  alle.slice(0, FAELLE.length + 60).forEach(([A, B], k) => {
    const trip = vorbei(A, B, mulberry32(k));
    if (trip) fahre(trip, an, voraus(`${A.name} → ${B.name} → ${B.name}`));
  });
  // … und mit einem Ladepark an der Ausfahrt des Ziels: erst der Park, dann der Ort am selben Knoten
  let amZiel = 0;
  for (const p of PARKS) {
    const o = G.nodes[p.node].places[0];
    if (!o || amZiel >= 12) continue;
    const B = G.places[o.place];
    const D = G.routeFrom(G.stateOfNode(p.node), true);
    const A = G.places.find((q) => q.i !== B.i && G.nodes[q.node].edges.length && D.toPlace(q.i).hops === 0 && D.toPlace(q.i).secs > 200 && D.toPlace(q.i).secs < 500);
    if (!A) continue;
    const trip = new Trip({ start: A.node, place: A.i, rng: mulberry32(p.i) });
    trip.setTarget(B.i);
    trip.setStop(p.i);
    ok(fahre(trip, an, voraus(`${A.name} → ${p.name} → ${B.name}`)), `${A.name} → ${p.name} → ${B.name}: nie angekommen`);
    amZiel++;
  }
  ok(n > 100, `nur ${n} Weiterfahrten verglichen`);
  ok(hinter > 5, `nur ${hinter} davon hinter einem Brunnen, der noch vor dem Wagen liegt`);
  ok(selbe > 5, `nur ${selbe} davon aus dem Ort heraus, der wieder im Navi steht`);
  ok(karte > 20 && kurven > 50, `nur ${karte} Vorhersagen der Karte und ${kurven} der Kurven verglichen`);
  console.log(`  ${n} Weiterfahrten wie vorausgesagt (Karte ${karte}, Kurven ${kurven}), ${hinter} davon hinter einem Brunnen voraus, ${selbe} aus dem Ort heraus, der wieder im Navi steht`);
}

// --- Gegenprobe --------------------------------------------------------------------------------------------------------------
console.log('Gegenprobe:');
{
  const { planAb, setTarget } = Trip.prototype;
  // wie bis zum 22.12.2026: Der Plan zum Halt gilt auch dahinter, und die Fahrt kennt nur ihn
  Trip.prototype.planAb = function () {
    return this.policy;
  };
  Trip.prototype.setTarget = function (place, road) {
    return setTarget.call(this, place, road);
  };
  const r = ziele(['Kleve', 'Bad Salzig', 'Elend', 'Gifhorn', 'Burghaun', 'Lörrach'].map(ort), 6, mulberry32(5));
  let zurueck = 0;
  FAELLE.forEach(([A, B, Z], k) => {
    const q = runde(A, Z, mulberry32(k));
    const z = zwischenstopp(q, q.stopp(B), 0);
    if (z && z.zurueck) zurueck++;
  });
  Trip.prototype.planAb = planAb;
  Trip.prototype.setTarget = setTarget;
  ok(r.schleifen.length > 0, `alte Fassung: keine Schleife in ${r.faelle} Ankünften – Abschnitt 1 sieht den Fehler nicht`);
  ok(zurueck > FAELLE.length / 2, `alte Fassung: nur ${zurueck} von ${FAELLE.length} gefundenen Fällen führen zurück – Abschnitt 2 sieht den Fehler nicht`);
  console.log(`  alte Fassung: ${r.schleifen.length} Schleifen in ${r.faelle} Ankünften, ${zurueck} von ${FAELLE.length} Zwischenstopps zurück in denselben Ort`);
}

console.log(`  (${fmt((Date.now() - t0) / 1000)} s)`);
console.log(fails ? `weiterfahrt-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `weiterfahrt-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
