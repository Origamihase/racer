// Die Karte von „Navi ferngesteuert XXL“ als Graph: Orte aus dem SkylineTV-LIVE-Wiki, verbunden durch echte
// Autobahnen und Landstraßen, dazu Fähren, Autozüge und Luftfracht. Knoten sind Ausfahrten, Kreuze und Endpunkte.
// Diese Datei kennt nur die Karte (keine Grafik, kein Spielzustand) und läuft auch unter Node.
import { PLACES, NODES, ROADS, EDGES, NUMMERN } from './data.js';

export const KINDS = ['ab', 'land', 'faehre', 'zug', 'flug'];
export const NODE_KINDS = ['ort', 'as', 'kreuz', 'via', 'rast'];

/** Maßstab: 1 Spielmeter entspricht 19 Kartenmetern (wie beim Euro Truck Simulator 2). */
export const K = 19;

export const places = PLACES.map(([key, name, lat, lon, cc, n, pop], i) => ({ i, key, name, lat, lon, cc, n, pop, node: -1, zubKm: 0 }));
export const nodes = NODES.map(([id, name, lat, lon, kind, cc, pop, pl], i) => ({
  i,
  id,
  name,
  lat,
  lon,
  kind: NODE_KINDS[kind],
  cc,
  pop,
  places: pl.map(([place, zubKm]) => ({ place, zubKm })),
  edges: [], // gerichtete Kanten, die hier losfahren
}));
export const roads = ROADS.map(([id, label, kind, cc, ns], i) => ({ i, id, label, kind: KINDS[kind], cc, nodes: ns }));
export const edges = EDGES.map(([a, b, road, km, pts, tA, tB, spielKm], i) => ({
  i,
  a,
  b,
  road,
  kind: roads[road].kind,
  km,
  spielKm, // Stück einer sehr langen, gestauchten Etappe (Rasthof dazwischen): sein Anteil an deren Spiellänge, sonst undefined
  pts, // Zwischenpunkte [Breite, Länge] von a nach b
  towards: [tB, tA], // Fernziel je Fahrtrichtung, [a→b, b→a]: Knoten, oder -1 - Ort (deTowards)
  nummern: null, // [Nummer bei a, Nummer bei b], wo sie anders heißt als ihre Straße (deLabel)
}));
for (const [i, a, b] of NUMMERN) edges[i].nummern = [a, b];
for (const n of nodes) for (const p of n.places) Object.assign(places[p.place], { node: n.i, zubKm: p.zubKm });

// --- Gerichtete Kanten: de = 2·Kante + Richtung (0: a→b, 1: b→a) ---------------------------
export const deEdge = (de) => edges[de >> 1];
export const deFrom = (de) => (de & 1 ? edges[de >> 1].b : edges[de >> 1].a);
export const deTo = (de) => (de & 1 ? edges[de >> 1].a : edges[de >> 1].b);
export const deRev = (de) => de ^ 1;
export const deKind = (de) => edges[de >> 1].kind;
export const deRoad = (de) => roads[edges[de >> 1].road];
/**
 * Nummer der Straße am Anfang der gerichteten Kante de, wie sie dort auf den Schildern steht; am Ende der Kante gilt
 * deLabel(deRev(de)). Eine Straße der Karte (roads) ist ein durchgehender Linienzug mit einem Namen, in Wirklichkeit
 * heißt sie hinter der Grenze anders (A6 → D5) oder läuft ein Stück auf einer anderen (tools/map/nummern.mjs). Für
 * Schilder, Navi und Karte immer diese Nummer, nie deRoad(de).label; die Ausfahrten zählen weiter je Linienzug
 * (exitNumber). Der Eintrag auf einer Etappe wechselt in ihrer Mitte, wo das Spiel auch die Grenze zieht (trip.js roadAt).
 */
export const deLabel = (de) => {
  const e = edges[de >> 1];
  return e.nummern ? e.nummern[de & 1] : roads[e.road].label;
};
/**
 * Fernziel in Fahrtrichtung (für blaue Schilder und das Navi): ein Knoten, oder ein Ort aus places, wenn an dieser Straße
 * kein Knoten so heißt (Hamburg, Köln … hängen an einer Anschlussstelle ihres Autobahnrings). Nur ein Ort hat ein `node`.
 */
export const deTowards = (de) => {
  const t = edges[de >> 1].towards[de & 1];
  return t < 0 ? places[-1 - t] : nodes[t];
};
for (const e of edges) {
  nodes[e.a].edges.push(e.i * 2);
  nodes[e.b].edges.push(e.i * 2 + 1);
}

const RAD = Math.PI / 180;
/** Luftlinie in km. */
export function distKm(lat1, lon1, lat2, lon2) {
  const h = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
/** Kurswinkel (Grad, 0 = Norden, im Uhrzeigersinn) von Punkt 1 nach Punkt 2. */
export function bearing(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * RAD) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD) - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lon2 - lon1) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}
/** Alle Punkte einer gerichteten Kante von Anfang bis Ende: [[Breite, Länge], …]. */
export function dePoints(de) {
  const e = edges[de >> 1];
  const a = nodes[e.a];
  const b = nodes[e.b];
  const pts = [[a.lat, a.lon], ...e.pts, [b.lat, b.lon]];
  return de & 1 ? pts.reverse() : pts;
}
/** Position (Breite, Länge) und Kurs nach dem Anteil t (0…1) einer gerichteten Kante. */
export function dePos(de, t) {
  const pts = dePoints(de);
  const seg = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = distKm(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    seg.push(d);
    total += d;
  }
  let rest = Math.min(Math.max(t, 0), 1) * total;
  for (let i = 0; i < seg.length; i++) {
    if (rest <= seg[i] || i === seg.length - 1) {
      const f = seg[i] > 0 ? Math.min(rest / seg[i], 1) : 0;
      const [la1, lo1] = pts[i];
      const [la2, lo2] = pts[i + 1];
      return { lat: la1 + (la2 - la1) * f, lon: lo1 + (lo2 - lo1) * f, heading: bearing(la1, lo1, la2, lo2) };
    }
    rest -= seg[i];
  }
  return { lat: pts[0][0], lon: pts[0][1], heading: 0 };
}
const headOut = (de) => {
  const p = dePoints(de);
  return bearing(p[0][0], p[0][1], p[1][0], p[1][1]);
};
const headIn = (de) => {
  const p = dePoints(de);
  const n = p.length;
  return bearing(p[n - 2][0], p[n - 2][1], p[n - 1][0], p[n - 1][1]);
};
/**
 * Länder mit Linksverkehr (Länderkennung der Karte). Südafrika (Kapstadt) fährt ebenfalls links; dorthin kommt der
 * Wagen erst, seit Gebote per Luftfracht fliegen dürfen (17.12.2026).
 */
export const LINKS = new Set(['GB', 'IE', 'MT', 'JP', 'ZA']);

/** Linksverkehr im Land cc? */
export const linksIn = (cc) => LINKS.has(cc);

/** Abbiegewinkel von einer ankommenden auf eine abgehende Kante: −180…180 Grad, positiv = nach rechts. */
export function turnAngle(deIn, deOut) {
  return ((headOut(deOut) - headIn(deIn) + 540) % 360) - 180;
}

// --- Spiellängen --------------------------------------------------------------------------
const LMIN = { ab: 1400, land: 1000 };
const lenCache = new Map();
/**
 * Gestauchte Kilometer einer Etappe von km Kartenkilometern: bis 150 km dieselben, darüber wächst die Spielstrecke
 * nur noch logarithmisch (Interstates, Lappland), damit zwischen zwei Knoten höchstens rund acht Minuten liegen.
 */
export function gameKm(km) {
  return km <= 150 ? km : 150 + 60 * Math.log(1 + (km - 150) / 60);
}
/**
 * Länge einer Kante auf der Spielstrecke in Metern: ihre gestauchten Kilometer (gameKm; das Stück einer geteilten
 * Etappe trägt seinen Anteil an deren gestauchter Länge, spielKm) im Maßstab 1:19. Fähren, Züge und Flüge haben keine
 * Strecke (Überblendung).
 */
export function edgeLen(e) {
  if (e.kind !== 'ab' && e.kind !== 'land') return 0;
  let L = lenCache.get(e.i);
  if (L === undefined) {
    const km = e.spielKm ?? gameKm(e.km);
    L = Math.max(LMIN[e.kind], Math.round((km * 1000) / K / 10) * 10);
    lenCache.set(e.i, L);
  }
  return L;
}

// --- Geradeaus ----------------------------------------------------------------------------
const straightCache = new Int32Array(edges.length * 2).fill(-2);
/**
 * Wohin führt die Fahrbahn, wenn man an einem Knoten nicht abfährt? Dieselbe Straße geht vor; endet sie hier,
 * gilt die Fortsetzung mit dem kleinsten Knick (gleiche Straßenart). −1 = die Straße endet (alle müssen raus).
 */
export function straight(de) {
  let st = straightCache[de];
  if (st !== -2) return st;
  st = -1;
  const e = edges[de >> 1];
  if (e.kind === 'ab' || e.kind === 'land') {
    let bestAngle = 1e9;
    let same = -1;
    for (const out of nodes[deTo(de)].edges) {
      if (out === (de ^ 1)) continue;
      const o = edges[out >> 1];
      if (o.kind !== e.kind) continue;
      if (o.road === e.road) same = out;
      const ang = Math.abs(turnAngle(de, out));
      if (ang < bestAngle) {
        bestAngle = ang;
        st = out;
      }
    }
    if (same >= 0) st = same;
    else if (bestAngle > 100) st = -1; // fast eine Kehrtwende ist kein „geradeaus“
  }
  straightCache[de] = st;
  return st;
}

// --- Routen -------------------------------------------------------------------------------
// Zustände: 0 … 2E−1 = unterwegs auf einer gerichteten Kante (Ankunft an ihrem Endknoten steht bevor),
//           2E + n   = am Knoten n abseits der Autobahn (Ausfahrt genommen, im Ort, am Terminal): freie Wahl.
const NE = edges.length * 2;
export const stateOfNode = (n) => NE + n;

/**
 * Die Route rechnet wie ein echtes Navi in Kartenkilometern (Landstraße zählt anderthalbfach, Abfahren und
 * Umsteigen kosten ein paar Kilometer extra), nicht in Spielsekunden: so stimmen die Wege mit der Landkarte überein.
 */
export const COST = {
  land: 1.5, // Faktor für Landstraßen-Kilometer
  town: 2, // Ortsdurchfahrt an der Landstraße
  exit: 1, // Ausfahrt nehmen
  enterAb: 4, // Verbindungsrampe, Auffahrt, Einfädeln
  enterLand: 0.5,
  // (ein Flug nur dorthin, wohin keine Straße und keine Fähre führt: Kostete er wie bis zum 17.12.2026 400 + km × 0,05,
  // flog das Navi nach Barcelona, Béziers, Valencia oder Lissabon über Palma und nahm von dort die Fähre zurück aufs
  // Festland. Teurer als jede Route ohne Flug – die teuerste kostet 6.584 (Vancouver – Key West, 6.443 km), zwei Flüge
  // über 8.000 – bleibt er für Übersee, Madeira und Teneriffa; tools/ueberfahrten-test.mjs prüft das für alle Knoten.)
  transit: { faehre: (km) => 60 + km * 0.5, zug: (km) => 40 + km, flug: (km) => 4000 + km * 0.05 },
};
/** Richtgeschwindigkeiten in m/s für die Schätzung der Fahrzeit auf der Spielstrecke. */
export const PACE = { ab: 38, land: 24, stadt: 13, rampe: 21, transit: 25 };
/**
 * Abseits der offenen Strecke ist die Straße echt (1:1, ein Meter Straße ist ein Meter Reise). Reisekilometer der Rampe
 * einer Ausfahrt und des Wegs von dort auf die nächste Autobahn (Verbindungsfahrbahn und Auffahrt): dieselben Längen
 * wie J.ramp bzw. J.conn + J.auf in src/game/trip.js (tools/journey-test.mjs prüft beides gegeneinander).
 */
export const OFF_KM = { exit: 0.25, enterAb: 1.9 };
/** Länge einer Ortsdurchfahrt in Spielmetern nach Einwohnerzahl. */
export function townLen(pop) {
  return pop >= 300000 ? 1200 : pop >= 50000 ? 800 : pop >= 5000 ? 500 : 300;
}
/** Länge des Zubringers in Spielmetern. min: kürzester Zubringer (Ladeparks an der Ausfahrt haben ihren eigenen, parks.js). */
export function zubLen(zubKm, min = 450) {
  return Math.min(2500, Math.max(min, Math.round((zubKm * 1000) / K / 10) * 10));
}
/** Stelle des Zielpunkts (Brunnenplatz) in einer Ortsdurchfahrt der Länge len: so viele Meter hinter der Ortstafel. */
export function spotIn(len) {
  return Math.round(len * 0.6);
}
/**
 * Orte, die auf dem Abstecher von einer Ausfahrt zum Ziel durchfahren werden: erst der Ort an der Ausfahrt (wenn er
 * nicht selbst das Ziel ist), dann das Ziel.
 */
export function visitList(node, target) {
  const main = nodes[node].places.find((p) => p.zubKm < 1.5);
  const out = [];
  if (main && main.place !== target) out.push(main.place);
  out.push(target);
  return out;
}

let TRANS = null; // Übergänge vorwärts: je Zustand [{to, cost, km, type, de}]
let BACK = null; // rückwärts
function buildTransitions() {
  const n = NE + nodes.length;
  TRANS = Array.from({ length: n }, () => []);
  BACK = Array.from({ length: n }, () => []);
  const add = (from, to, cost, km, secs, type, de = -1) => {
    const t = { from, to, cost, km, secs, type, de };
    TRANS[from].push(t);
    BACK[to].push(t);
  };
  for (let de = 0; de < NE; de++) {
    const e = edges[de >> 1];
    if (e.kind !== 'ab' && e.kind !== 'land') continue;
    const h = deTo(de);
    if (e.kind === 'ab') {
      const st = straight(de);
      if (st >= 0) add(de, st, edges[st >> 1].km, edges[st >> 1].km, edgeLen(edges[st >> 1]) / PACE.ab, 'stay', st);
      add(de, NE + h, COST.exit, OFF_KM.exit, 250 / PACE.rampe, 'exit');
    } else {
      // Landstraße: der Ort am Ende wird durchfahren (seine Straße ist echt: so viele Kilometer, wie sie lang ist)
      const town = nodes[h].places.find((p) => p.zubKm < 1.5);
      const tl = town ? townLen(places[town.place].pop) : 0;
      add(de, NE + h, town ? COST.town : 0, tl / 1000, tl / PACE.stadt, 'node');
    }
  }
  for (const nd of nodes) {
    for (const de of nd.edges) {
      const e = edges[de >> 1];
      if (e.kind === 'ab') add(NE + nd.i, de, COST.enterAb + e.km, e.km + OFF_KM.enterAb, 850 / PACE.rampe + edgeLen(e) / PACE.ab, 'enter', de);
      else if (e.kind === 'land') add(NE + nd.i, de, COST.enterLand + e.km * COST.land, e.km, edgeLen(e) / PACE.land, 'enter', de);
      else add(NE + nd.i, NE + deTo(de), COST.transit[e.kind](e.km), e.km, PACE.transit, e.kind, de);
    }
  }
}

class Heap {
  constructor() {
    this.k = [];
    this.v = [];
  }
  get size() {
    return this.k.length;
  }
  push(key, val) {
    const k = this.k;
    const v = this.v;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop() {
    const k = this.k;
    const v = this.v;
    const top = [k[0], v[0]];
    const key = k.pop();
    const val = v.pop();
    const n = k.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && k[c + 1] < k[c]) c++;
        if (k[c] >= key) break;
        k[i] = k[c];
        v[i] = v[c];
        i = c;
      }
      k[i] = key;
      v[i] = val;
    }
    return top;
  }
}

/**
 * Reisekilometer eines Zubringers, der far Kartenkilometer auf len Metern Straße überbrückt: die Kartenkilometer, aber
 * nie weniger als die Straße selbst (ein Ort gleich an der Ausfahrt hat einen echten Zubringer, 1:1).
 */
export function feederKm(far, len) {
  return far * 1000 > len ? far : len / 1000;
}
/**
 * Kosten, Reisekilometer und Fahrzeit für den Abstecher vom Ende der Rampe einer Ausfahrt bis zum Zielpunkt im Ort –
 * genau die Abschnitte, die die Fahrt dafür anlegt (Trip.addVisits mit visitList): Zubringer in ihrem Maßstab, die
 * Orte echt (1:1). Die Kosten wählen nur den Weg und bleiben, wie sie waren (Ortsmeter dreifach).
 */
export function excursion(placeIdx) {
  const p = places[placeIdx];
  let km = 0;
  let secs = 0;
  let from = 0;
  for (const pi of visitList(p.node, placeIdx)) {
    const q = places[pi];
    const far = Math.max(q.zubKm - from, 0);
    const zl = zubLen(far);
    const tl = pi === placeIdx ? spotIn(townLen(q.pop)) : townLen(q.pop);
    km += feederKm(far, zl) + tl / 1000;
    secs += zl / PACE.land + tl / PACE.stadt;
    from = q.zubKm;
  }
  return { cost: (Math.max(p.zubKm, 0.4) + 0.6 * townLen(p.pop) * 0.003) * COST.land, km, secs };
}

/** Überfahrt (Fähre, Autozug, Luftfracht)? Alle anderen Übergänge sind Straße. */
const isTransit = (t) => COST.transit[t.type] !== undefined;
/**
 * Knoten, an denen keine Straße weiterführt, nur Überfahrten (Helgoland, Föhr, Sylt, Dublin, Palma, Madeira, Kapstadt …):
 * Wer dort mit einer Überfahrt ankommt, fährt nicht mit der nächsten weiter – eine solche Insel ist Ziel, nie Umsteige-
 * platz. (Sonst setzte das Navi von Cuxhaven nach Büsum über Helgoland über – zwei Fähren statt der Straße um die
 * Elbe –, und es sagte „Fähre nach Helgoland“ zu einem Ziel in Dithmarschen.)
 */
const INSEL = new Uint8Array(nodes.length);
for (const nd of nodes) INSEL[nd.i] = nd.edges.length > 0 && nd.edges.every((de) => COST.transit[edges[de >> 1].kind] !== undefined) ? 1 : 0;
/**
 * Stiege der Weg im Zustand st um: kam er mit dem Übergang t an und ginge mit t2 weiter, beides Überfahrten, und st ist
 * eine solche Insel? Gilt in der Routensuche (routeGoal, routeFrom) und ebenso in der Fahrt, wenn sie an einem Knoten
 * die Weiterfahrt wählt (trip.js pickLeave; Durchsicht DA4, L2: Sonst setzte sie doch über Helgoland nach Büsum über).
 */
export const umsteigen = (st, t, t2) => st >= NE && INSEL[st - NE] === 1 && isTransit(t) && !!t2 && isTransit(t2);

/**
 * Der beste Weg von überall zu einem Ort. Ergebnis je Zustand: Kosten (cost), Kartenkilometer (km),
 * geschätzte Fahrzeit auf der Spielstrecke in Sekunden (secs) und der nächste Schritt (next: Übergang, am Ziel null).
 * road: nur über Straßen, ohne Überfahrten (das Ergebnis trägt road: true; unerreichbar bleibt dann Infinity).
 */
export function routeTo(placeIdx, road = false) {
  return { place: placeIdx, ...routeGoal(NE + places[placeIdx].node, excursion(placeIdx), road) };
}
/** routeTo nur über Straßen, Stück für Stück gesucht (routeGoalBis). */
export function routeToBis(placeIdx) {
  return { place: placeIdx, ...routeGoalBis(NE + places[placeIdx].node, excursion(placeIdx), true) };
}
/**
 * Dieselbe Suche zu einem Ziel am Knotenzustand goal mit dem Abstecher ex ({cost, km, secs} ab dem Ende der Rampe):
 * für Orte (routeTo) und Ladeparks (parks.js routeToPark). goal darf auch eine Liste von Zuständen sein: dann gilt je
 * Zustand das nächste von ihnen, goalOf nennt seinen Index in der Liste (parks.js nearestParks).
 */
export function routeGoal(goal, ex, road = false) {
  const { bis, ...r } = routeGoalBis(goal, ex, road);
  bis();
  return r;
}
/**
 * routeGoal Stück für Stück: Das Ergebnis trägt dazu bis(st). Das sucht weiter, bis der beste Weg ab dem Zustand st
 * feststeht, und lässt den Rest der Karte liegen (ohne st: bis alles feststeht). Gesucht wird vom Ziel aus, das Nächste
 * zuerst: Steht st fest, steht auch alles fest, was näher liegt, also jeder Zustand auf seinem Weg und an jeder
 * Gabelung darauf die bessere Seite. Was weiter weg liegt, hat noch keine oder zu hohe Kosten, darum fragt trip.js vor
 * jeder Entscheidung bis(st). Für die Ladeplätze in der Nähe (detour, detourPost): Mit knappem Akku rechnet die Fahrt
 * bis zu 24 Abstecher in einem Bild, und jeder suchte bis zum 1.1.2027 die ganze Karte ab.
 */
export function routeGoalBis(goal, ex, road = false) {
  if (!TRANS) buildTransitions();
  const n = TRANS.length;
  const cost = new Float64Array(n).fill(Infinity);
  const km = new Float64Array(n).fill(Infinity);
  const secs = new Float64Array(n).fill(Infinity);
  const next = new Array(n).fill(null);
  const goalOf = new Int32Array(n).fill(-1);
  const heap = new Heap();
  (Array.isArray(goal) ? goal : [goal]).forEach((g, i) => {
    cost[g] = ex.cost;
    km[g] = ex.km;
    secs[g] = ex.secs;
    goalOf[g] = i;
    heap.push(ex.cost, g);
  });
  let fest = -1; // bis zu diesen Kosten steht alles fest
  const bis = (ab = -1) => {
    while (heap.size && !(ab >= 0 && cost[ab] <= fest)) {
      const [c, st] = heap.pop();
      fest = c;
      if (c > cost[st]) continue;
      for (const t of BACK[st]) {
        if (road && isTransit(t)) continue;
        if (umsteigen(st, t, next[st])) continue;
        const nc = c + t.cost;
        if (nc < cost[t.from]) {
          cost[t.from] = nc;
          km[t.from] = km[st] + t.km;
          secs[t.from] = secs[st] + t.secs;
          next[t.from] = t;
          goalOf[t.from] = goalOf[st];
          heap.push(nc, t.from);
        }
      }
    }
  };
  return { goal, cost, km, secs, next, road, goalOf, bis };
}

/**
 * Kosten, Kartenkilometer und Fahrzeit von einem Zustand zu allen Knoten (für die Auswahl neuer Navi-Ziele), dazu je
 * Zustand die Kilometer auf Straßen (drive: ohne die Überfahrten selbst – was der Wagen wirklich fährt), die
 * Kilometer am Boden (boden: Straßen, Fähren und Autozüge, ohne Flüge), die Zahl der Überfahrten (hops) und darunter
 * der Flüge (flights) auf dem Weg. road: nur über Straßen, ohne Überfahrten.
 */
export function routeFrom(state, road = false) {
  if (!TRANS) buildTransitions();
  const n = TRANS.length;
  const cost = new Float64Array(n).fill(Infinity);
  const km = new Float64Array(n).fill(Infinity);
  const secs = new Float64Array(n).fill(Infinity);
  const drive = new Float64Array(n).fill(Infinity);
  const boden = new Float64Array(n).fill(Infinity);
  const hops = new Uint8Array(n);
  const flights = new Uint8Array(n);
  const via = new Array(n).fill(null); // der Übergang, über den der beste Weg in den Zustand kam
  cost[state] = 0;
  km[state] = 0;
  secs[state] = 0;
  drive[state] = 0;
  boden[state] = 0;
  const heap = new Heap();
  heap.push(0, state);
  while (heap.size) {
    const [c, st] = heap.pop();
    if (c > cost[st]) continue;
    for (const t of TRANS[st]) {
      const hop = isTransit(t);
      if (road && hop) continue;
      if (umsteigen(st, t, via[st])) continue;
      const nc = c + t.cost;
      if (nc < cost[t.to]) {
        cost[t.to] = nc;
        via[t.to] = t;
        km[t.to] = km[st] + t.km;
        secs[t.to] = secs[st] + t.secs;
        drive[t.to] = drive[st] + (hop ? 0 : t.km);
        boden[t.to] = boden[st] + (t.type === 'flug' ? 0 : t.km);
        hops[t.to] = hops[st] + (hop ? 1 : 0);
        flights[t.to] = flights[st] + (t.type === 'flug' ? 1 : 0);
        heap.push(nc, t.to);
      }
    }
  }
  const toPlace = (pi) => {
    const st = NE + places[pi].node;
    const ex = excursion(pi);
    return { cost: cost[st] + ex.cost, km: km[st] + ex.km, secs: secs[st] + ex.secs, drive: drive[st] + ex.km, boden: boden[st] + ex.km, hops: hops[st], flights: flights[st] };
  };
  return { cost, km, secs, drive, boden, hops, flights, toPlace };
}

/** Übergänge eines Zustands (für die Streckenlogik). */
export function transitions(state) {
  if (!TRANS) buildTransitions();
  return TRANS[state];
}

/** Sucht einen Ort nach Wiki- oder Anzeigenamen. */
const byName = new Map();
for (const p of places) {
  byName.set(p.key.toLowerCase(), p.i);
  byName.set(p.name.toLowerCase(), p.i);
}
export const findPlace = (name) => (byName.has(String(name).toLowerCase()) ? byName.get(String(name).toLowerCase()) : -1);
const nodeById = new Map(nodes.map((n) => [n.id.toLowerCase(), n.i]));
export const findNode = (id) => (nodeById.has(String(id).toLowerCase()) ? nodeById.get(String(id).toLowerCase()) : -1);

// Drei Arme hat auch manches echte Kreuz (Mönchengladbach, Bernburg, Wismar). Diese sechs Knoten sind in Wirklichkeit
// Dreiecke und heißen auf den Tafeln so (Fund vom Laptop, #680, 02.01.2027; Belege im Issue).
const DREIECKE = new Map([
  ['Kaiserslautern', 'Dreieck Kaiserslautern'], // A6, A63
  ['Hockenheim', 'Dreieck Hockenheim'], // A6, A61
  ['Leer', 'Dreieck Leer'], // A28, A31
  ['Suhl', 'Dreieck Suhl'], // A71, A73
  ['Hof', 'Dreieck Bayerisches Vogtland'], // A9, A72
  ['Sangerhausen', 'Dreieck Südharz'], // A38, A71
]);

/** Schildtext eines Knotens: „Ausfahrt Hanau“, „Kamener Kreuz“, „Kreuz Oberhausen“, „Dreieck Leer“. */
export function nodeTitle(n) {
  const nd = typeof n === 'number' ? nodes[n] : n;
  if (nd.kind === 'kreuz') return nd.name;
  const roadsHere = new Set(nd.edges.filter((de) => deKind(de) === 'ab').map((de) => edges[de >> 1].road));
  const abEdges = nd.edges.filter((de) => deKind(de) === 'ab').length;
  if (nd.kind === 'via' && !nd.places.length && roadsHere.size > 1 && abEdges >= 3) return (nd.cc === 'DE' && DREIECKE.get(nd.name)) || 'Kreuz ' + nd.name;
  return 'Ausfahrt ' + nd.name;
}

/**
 * Nummer der Anschlussstelle, wie sie auf den blauen Tafeln steht: je Autobahn eines Landes (Straßennummer label und
 * Land cc) werden ihre Knoten in der Reihenfolge der Straße ab 1 durchgezählt, über alle Stücke derselben Nummer im
 * Land hinweg (A4W und A4, A44W, A44 und A44O, A8 und A8S …); Kreuze und Dreiecke zählen mit (wie in Deutschland).
 * Ein Knoten, den schon ein Stück derselben Autobahn gezählt hat, behält seine Nummer (München zwischen A8 und A8S;
 * der Ring A10 schließt bei seiner 1), und ein Stück, das an einem solchen Knoten endet statt beginnt, zählt von dort
 * rückwärts weiter (I-80 Ost: New York → Chicago). In beiden Richtungen dieselbe Nummer; 0: kein Knoten dieser
 * Autobahn. Ein Grenzknoten zweier Länder mit derselben Nummer (Krakau an A4 und A4PL, Villach an A2AT und A2SI) hat
 * auf jeder der beiden ihre eigene. exitNumber(road, node) mit der Straße (roads[i], deRoad(de)), nicht nur ihrem Namen.
 * (Audit 8, Befund K2, 16.12.2026: Der Zähler hing nur an label. Viele Länder haben gleich benannte Autobahnen (A1 in
 * sieben Ländern …), und die zählten mit: Die deutsche A8 sprang hinter München von 8 auf 17, die österreichische A1
 * begann bei 50, die polnische bei 66, die I-80 Ost lief 9, 10, 11, 12 und dann 8 in Chicago.)
 */
const exitKey = (r) => r.label + '|' + r.cc;
const exitNos = new Map();
{
  const last = new Map();
  for (const r of roads) {
    if (r.kind !== 'ab') continue;
    const g = exitKey(r);
    const rueck = !exitNos.has(g + '|' + r.nodes[0]) && exitNos.has(g + '|' + r.nodes[r.nodes.length - 1]);
    for (const n of rueck ? [...r.nodes].reverse() : r.nodes) {
      const k = g + '|' + n;
      if (exitNos.has(k)) continue;
      const no = (last.get(g) || 0) + 1;
      last.set(g, no);
      exitNos.set(k, no);
    }
  }
}
export const exitNumber = (road, node) => exitNos.get(exitKey(road) + '|' + node) || 0;

// --- Kartenprojektion (für Kartenansicht und Navi-Bildschirm) ------------------------------
/** Mercator: Breite/Länge → ebene Koordinaten (x nach Osten, y nach Süden), Einheit: Grad Länge am Äquator. */
export function project(lat, lon) {
  const y = Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, lat)) * RAD) / 2)) / RAD;
  return { x: lon, y: -y };
}
