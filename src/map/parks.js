// Ladeparks an Autobahn-Ausfahrten („Autohof“): An ausgewählten Anschlussstellen liegt hinter einem kurzen Zubringer
// ein Ladepark mit freien Säulen, einem kleinen Rasthaus und Bäumen – dort lädt Mini Adam den Akku (REISE.md A5).
// Rein rechnerisch aus der Karte (graph.js), läuft auch unter Node: dieselbe Liste für die Fahrt (trip.js), das Navi,
// die Schilder, die Welt und die Tests. Ladeparks sind keine Orte: Sie stehen nicht in places, kein Gebot nennt sie,
// und bei „Orte entdeckt“ zählen sie nicht mit.
//
// Die Regel (tools/trip-test.mjs prüft sie): Kandidaten sind Ausfahrten („Ausfahrt …“, kein Kreuz), an denen jede
// ankommende Autobahn weitergeht (straight): Hinter dem Park geht es auf derselben Autobahn in derselben Richtung
// weiter, nie über ein „Bitte wenden“. Je Autobahn in der Reihenfolge ihrer Knoten, gemessen in Kartenkilometern ihrer
// Kanten: Ein Park, den schon eine andere Autobahn an einem gemeinsamen Knoten bekommen hat, zählt auch hier, wenn er
// höchstens PARK.max hinter dem vorigen liegt; sonst liegt der nächste Park am Kandidaten, dessen Abstand zum vorigen
// (beim ersten: zum Anfang der Autobahn) zwischen PARK.min und PARK.max liegt – lieber an einer Ausfahrt ohne Ort
// (dort führt das Abfahren ohne Navi sonst in den Ort), dann so nah wie möglich an PARK.aim; liegt keiner im Fenster,
// am ersten dahinter (dort sind die Kanten länger als das Fenster). Benannt ist er nach dem nächsten Ort der Karte
// (Luftlinie), ohne die Zusätze in Klammern oder nach Komma (plainName), sonst ganz. (Audit 9, Befund DA2, 16.12.2026:
// Bis dahin mit der Kürzung der Ortsschilder, signName – über 24 Zeichen abgeschnitten, „Ladepark Villefranche-de-
// Lauraga…“ –, und so sprach OMI ihn, so stand er im Navi und auf der Akku-Karte. Die Tafeln der Welt und die
// Akku-Karte passen jeden Namen beim Zeichnen in ihren Platz ein, Navi und Tafeln nennen denselben Namen, §9.4.)
//
// Dazu hat jeder Rasthof einen Ladepark (Knoten der Art 'rast': tools/map/rasthoefe.mjs teilt lange Etappen, auf denen
// sonst kein Akku bis zum nächsten Park reichte). An der Autobahn ist er ein Park wie jeder andere hinter seiner
// Ausfahrt und zählt bei der Regel oben mit; an einer Landstraße liegt er gleich an der Straße (trip.js addLand), und
// der Wagen hält dort nur, wenn der Ladestopp geplant ist (sonst lädt L, wie an der Säule eines Orts).
import { nodes, edges, roads, places, deKind, deRev, straight, distKm, bearing, nodeTitle, stateOfNode, zubLen, routeGoal, routeGoalBis, routeFrom, excursion, COST, PACE } from './graph.js';
import { plainName, hashKey } from '../world/kit/layout.js';
import { LADEPARKS } from './data.js';
import { vorOrt } from '../ortsform.js';

/** Maße in Kartenkilometern (Abstände) und Metern Straße (Abschnitte, wie gefahren). */
export const PARK = {
  min: 40, // Abstand zweier Parks an einer Autobahn: Fenster und Wunschwert
  aim: 55,
  max: 70,
  zub: 470, // Zubringer von der Rampe zum Park, echte Straße (eigener Mindestwert in zubLen): danach endet der Wald der
  // Ausfahrt (J.hide + J.curtainAfter + 60 = 710 m hinter der Gabelung), der Park liegt frei
  len: 250, // Abschnitt 'park': Straße wie im Ort, rechts hinter dem Gehweg der Ladepark
  u: 110, // Mitte des Ladeparks längs des Abschnitts (Meter ab seinem Anfang)
  halt: 121.02, // Wagenmitte beim Halt in der Spur, ehe er rückwärts in die freie Heldenbucht setzt (xxl/charge.js dockHalt)
  back: 930, // Zubringer zurück zur Auffahrt hinter einer Ausfahrt: J.ramp + zub + len + back + J.auf = J.hide + J.show
};
/** Der Halt liegt so weit hinter dem Haltepunkt spotS (wie am Brunnen: das Ereignis kommt, ehe der Wagen steht). */
export const PARK_STOP_AFTER = 2;
/**
 * Ladesäule in jedem Ort auf dem Weg (Ortsdurchfahrten, nicht der Start): derselbe kleine Park wie in Erlensee rechts
 * an der Häuserflucht, vor dem Brunnenplatz am Ortsanfang, Mitte u Meter hinter der Ortstafel (xxl/charge.js
 * CHARGE.pass), Halt in der Spur wie im Park (halt: xxl/charge.js dockHalt(u)); der Brunnen liegt weiter hinten im Ort
 * (graph.js spotIn: 0,6 der Länge). In manchen Orten steht er hinter dem Brunnenplatz (postAt). near: so weit voraus
 * (m) muss die Säule mindestens liegen, damit die Fahrt sie anbietet (trip.js restsAhead) – der Wagen hält dann noch
 * vor ihr, auch mit 100 km/h von der Landstraße. sign: so weit vor der Säule steht ihre Tafel „Ladesäule 100 m“
 * (xxl/signplan.js, noch vor der Ortstafel).
 */
export const POST = { u: 70, halt: 81.02, near: 200, sign: 100 };
/**
 * Hinter dem Brunnenplatz: Die Tafel steht sign Meter vor der Säule und wenigstens square Meter hinter dem Haltepunkt
 * am Brunnen (der Platz mit seiner geweiteten Straße reicht höchstens etwa 40 m weiter), die Mitte des Parks end Meter
 * vor dem Ortsende, aber nie näher als endMin.
 */
export const POST_AFTER = { square: 45, sign: 50, end: 70, endMin: 45 };

/**
 * Wo die Ladesäule eines Orts steht (der Besitzer am 24.11.2026: „Gib auch die Ladesäule manchmal vor und manchmal
 * hinter dem Brunnen“): je Ort fest (aus seinem Namen gezogen) vor dem Brunnenplatz oder dahinter – dort nur, wo der
 * Ort lang genug ist, dass Tafel, Stele und Park ganz hinter dem Platz stehen (in Dörfern immer davor). place: Index
 * in places, len: Länge der Ortsdurchfahrt, spot: Haltepunkt am Brunnen (Meter ab Ortsbeginn). Ergebnis: { u (Mitte des
 * Parks), halt (Wagenmitte beim Halt), sign (Abstand der Tafel vor u), after }.
 */
export function postAt(place, len, spot) {
  if (places[place] && spot !== undefined && hashKey('Ladesäule ' + places[place].key) % 2 === 1) {
    const A = POST_AFTER;
    const u = Math.min(len - A.endMin, Math.max(spot + A.square + A.sign, len - A.end));
    if (u - A.sign >= spot + A.square) return { u, halt: u + POST.halt - POST.u, sign: A.sign, after: true };
  }
  return { u: POST.u, halt: POST.halt, sign: POST.sign, after: false };
}
/** So nennen Navi, OMI und Akku-Karte die Ladesäule des Orts place (Index in places). */
export function postName(place) {
  return `Ladesäule ${vorOrt('in', places[place].name)}`;
}

/** Ausfahrt, an der jede ankommende Autobahn weitergeht, oder ein Rasthof? (Kandidat für einen Ladepark) */
export function parkCandidate(nd) {
  if (nd.kind === 'rast') return true;
  if (nd.kind === 'kreuz' || !nodeTitle(nd).startsWith('Ausfahrt ')) return false;
  const ins = nd.edges.map(deRev).filter((de) => deKind(de) === 'ab');
  return ins.length > 0 && ins.every((de) => straight(de) >= 0);
}

/** Kante einer Straße zwischen zwei aufeinanderfolgenden Knoten (oder undefined). */
function edgeOn(road, a, b) {
  for (const de of nodes[a].edges) {
    const e = edges[de >> 1];
    if (e.road === road && (e.a === b || e.b === b)) return e;
  }
  return undefined;
}

function nearestPlace(nd) {
  let best = -1;
  let bd = Infinity;
  for (const p of places) {
    const d = distKm(nd.lat, nd.lon, p.lat, p.lon);
    if (d < bd) {
      bd = d;
      best = p.i;
    }
  }
  return { place: best, km: bd };
}

/**
 * Die Ladeparks nach der Regel oben, rein aus der Karte: [{ i, node, road (Index in roads, deren Lauf ihn gesetzt hat),
 * at (Kartenkilometer ab ihrem Anfang), gap (zum vorigen Park auf ihr; am Rasthof und bei extra NaN), place (nächster
 * Ort), name, rast (true: Park eines Rasthofs), extra (true: gesetzt aus extra) }]. extra: Knoten (Indizes), an denen
 * ohnehin ein Park liegt – die Liste LADEPARKS der Karte (tools/map/ladeparks.mjs setzt sie dorthin, wo das Netz sonst
 * zu große Lücken hätte, src/map/ladenetz.js); sie zählen bei der Regel mit wie die Parks der Rasthöfe.
 */
export function placeParks(extra = LADEPARKS) {
  const out = [];
  const byNode = new Map();
  const names = new Set();
  // Jeder Rasthof (Knoten der Art 'rast', tools/map/rasthoefe.mjs: Teilungspunkt einer langen Etappe) hat seinen
  // Ladepark, benannt nach dem Ort, nach dem er heißt; an einer Landstraße liegt er gleich an der Straße (trip.js addLand)
  for (const nd of nodes) {
    if (nd.kind !== 'rast') continue;
    const name = 'Ladepark ' + plainName(nd.name.replace(/^Rasthof /, ''));
    names.add(name);
    const r = nd.edges.length ? edges[nd.edges[0] >> 1].road : -1;
    out.push({ i: out.length, node: nd.i, road: r, at: NaN, gap: NaN, place: nearestPlace(nd).place, name, rast: true });
    byNode.set(nd.i, out.length - 1);
  }
  for (const n of extra) {
    if (byNode.has(n) || !parkCandidate(nodes[n])) continue;
    out.push({ i: out.length, node: n, road: -1, at: NaN, gap: NaN, place: -1, name: '', extra: true });
    byNode.set(n, out.length - 1);
  }
  const nameOf = (nd) => {
    // Name nach dem nächsten Ort; trägt ihn schon ein anderer Park, nach der Ausfahrt (wie auf ihren Schildern), und
    // ist auch der vergeben, mit der Himmelsrichtung vom Ort aus (wie echte Autohöfe: „Alsfeld-Ost“)
    const np = nearestPlace(nd);
    const pl = places[np.place];
    let name = 'Ladepark ' + plainName(pl.name);
    if (names.has(name)) name = 'Ladepark ' + plainName(nd.name);
    if (names.has(name)) name = 'Ladepark ' + plainName(pl.name) + '-' + ['Nord', 'Ost', 'Süd', 'West'][Math.round(bearing(pl.lat, pl.lon, nd.lat, nd.lon) / 90) % 4];
    names.add(name);
    return { name, place: np.place };
  };
  for (const r of roads) {
    if (r.kind !== 'ab' && r.kind !== 'land') continue;
    const ns = r.nodes;
    let km = 0;
    const cand = [];
    for (let i = 0; i < ns.length; i++) {
      if (i > 0) {
        const e = edgeOn(r.i, ns[i - 1], ns[i]);
        if (!e) break; // die Straße ist hier unterbrochen: weiter nur bis hierher
        km += e.km;
      }
      const nd = nodes[ns[i]];
      // Lage der Parks der Rasthöfe und aus extra auf ihrer (ersten) Straße
      const q = byNode.has(nd.i) ? out[byNode.get(nd.i)] : null;
      if (q && (q.rast || q.extra) && (q.road === r.i || q.road < 0) && Number.isNaN(q.at)) {
        q.road = r.i;
        q.at = km;
      }
      if (parkCandidate(nd)) cand.push({ node: nd.i, at: km, town: nd.places.some((p) => p.zubKm < 1.5) });
    }
    // an Landstraßen gibt es nur die Parks der Rasthöfe
    if (r.kind === 'land') continue;
    let last = 0;
    for (let k = 0; k < cand.length; ) {
      let pick = -1;
      for (let j = k; j < cand.length && cand[j].at - last <= PARK.max; j++) {
        if (byNode.has(cand[j].node)) {
          pick = j;
          break;
        }
      }
      if (pick < 0) {
        let key = Infinity;
        for (let j = k; j < cand.length; j++) {
          const d = cand[j].at - last;
          if (d < PARK.min) continue;
          if (d > PARK.max) {
            if (pick < 0) pick = j;
            break;
          }
          const q = (cand[j].town ? 1000 : 0) + Math.abs(d - PARK.aim);
          if (q < key) {
            key = q;
            pick = j;
          }
        }
      }
      if (pick < 0) break;
      const c = cand[pick];
      if (!byNode.has(c.node)) {
        const { name, place } = nameOf(nodes[c.node]);
        out.push({ i: out.length, node: c.node, road: r.i, at: c.at, gap: c.at - last, place, name });
        byNode.set(c.node, out.length - 1);
      }
      last = c.at;
      k = pick + 1;
    }
  }
  // die Parks aus extra heißen wie die übrigen, nach ihnen (so behält jeder Park der Regel seinen Namen)
  for (const q of out) if (q.extra) Object.assign(q, nameOf(nodes[q.node]));
  return out;
}
/** Alle Ladeparks (placeParks, einmal gerechnet). */
export const PARKS = placeParks();
const BY_NODE = new Map(PARKS.map((p) => [p.node, p.i]));

/** Ladepark an diesem Knoten (Index in PARKS) oder −1. */
export const parkAt = (node) => (BY_NODE.has(node) ? BY_NODE.get(node) : -1);

/** Länge des Zubringers zum Park (Meter Straße): der Park liegt gleich an der Ausfahrt, eigener Mindestwert. */
export const parkZub = () => zubLen(0, PARK.zub);

/**
 * Reisekilometer, Fahrzeit und Kosten vom Ende der Rampe bis zum Halt im Park – genau die Abschnitte, die die Fahrt
 * dafür anlegt (Trip.addPark): Zubringer und Park sind echte Straße (1:1).
 */
export function parkExcursion() {
  const zl = parkZub();
  return { cost: ((zl + PARK.halt) / 1000) * COST.land, km: (zl + PARK.halt) / 1000, secs: zl / PACE.land + PARK.halt / PACE.stadt, m: zl + PARK.halt };
}

let NEAR = null;
/**
 * Für jeden Zustand der Karte der nächste Ladepark über Straßen (eine Suche von allen Parks zugleich, einmal gerechnet):
 * { park: Int32Array (Index in PARKS oder −1), km: Kartenkilometer bis zum Halt im Park, wie routeToPark sie zählt }.
 */
export function nearestParks() {
  if (!NEAR) {
    const r = routeGoal(PARKS.map((p) => stateOfNode(p.node)), parkExcursion(), true);
    NEAR = { park: r.goalOf, km: r.km };
  }
  return NEAR;
}

/** Die letzten Listen von ladeplaetzeVon: Zustand der Karte → Ladeplätze. */
const VON = new Map();
/**
 * Alle Ladeparks und alle Ladesäulen (jeder Ort hat eine, postAt) mit den Kartenkilometern über Straßen von einem Zustand
 * der Karte aus, die nächsten zuerst: { parks: [{ park (Index in PARKS), post: −1, km }], orte: [{ park: −1, post (Index
 * in places), km }] }. km zählt bis zum Halt im Park und bis zum Brunnen des Orts, also samt Zubringer: Ein Knoten kann
 * nah sein und sein Ort weit dahinter (Fränkisch-Crumbach liegt 14 km hinter seiner Ausfahrt). Gemerkt für die letzten
 * paar Zustände (trip.js restsAhead).
 */
export function ladeplaetzeVon(state) {
  let r = VON.get(state);
  if (!r) {
    if (VON.size >= 8) VON.clear();
    const bis = routeFrom(state, true).km;
    const ex = parkExcursion().km;
    const nah = (liste) => liste.filter((q) => isFinite(q.km)).sort((p, q) => p.km - q.km);
    r = {
      parks: nah(PARKS.map((p, park) => ({ park, post: -1, km: bis[stateOfNode(p.node)] + ex }))),
      orte: nah(places.map((p) => ({ park: -1, post: p.i, km: bis[stateOfNode(p.node)] + excursion(p.i).km }))),
    };
    VON.set(state, r);
  }
  return r;
}

/**
 * Der beste Weg von überall zum Ladepark i (wie routeTo zu einem Ort, Ziel ist sein Knoten). Ergebnis wie routeTo, dazu
 * park = i und place = −1. road: nur über Straßen.
 */
export function routeToPark(i, road = false) {
  return { ...routeGoal(stateOfNode(PARKS[i].node), parkExcursion(), road), place: -1, park: i };
}
/** routeToPark nur über Straßen, Stück für Stück gesucht (graph.js routeGoalBis). */
export function routeToParkBis(i) {
  return { ...routeGoalBis(stateOfNode(PARKS[i].node), parkExcursion(), true), place: -1, park: i };
}

/**
 * Blaue Tafel „Ladepark …“ mit Stecker so viele Meter vor der Ausfahrt eines Parks (dazu nennen Vorwegweiser 1000 m
 * und 500 m den Park in einer eigenen Zeile). Sie steht nur, wo ihr Autobahnabschnitt Platz hat: mindestens so lang wie
 * PARK_BOARD_ROOM, dann liegt sie hinter der Entfernungstafel nach der Anschlussstelle (signplan.js tableS).
 */
export const PARK_BOARD = 2000;
export const PARK_BOARD_ROOM = 2550;
/**
 * Der erste Wegweiser einer Gabelung, ab dem das Navi die Meter herunterzählt: PARK_BOARD vor der Ausfahrt eines Parks,
 * wo die Tafel steht, sonst 0 (dann der erste Vorwegweiser, navroute.js BOARD_M).
 */
export function parkBoard(fork) {
  return fork && !fork.forced && fork.sec && fork.sec.kind === 'ab' && fork.sec.len >= PARK_BOARD_ROOM && parkAt(fork.node) >= 0 ? PARK_BOARD : 0;
}
