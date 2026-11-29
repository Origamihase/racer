// Bauformen der Anschlussstellen als reine Daten (keine Grafik, läuft unter Node; Test: tools/anschluss-test.mjs).
//
// Besitzer, 28.11.2026: „Die Autobahnabfahrten sehen irgendwie immer gleich aus. Gestalte die Karte bitte
// abwechslungsreich und schön.“ Bis dahin war jede Ausfahrt nur die Rampe ins Grüne. Jetzt bekommt jeder Knoten der
// gezeichneten Autobahn (Ausfahrt zu einem Ort, Anschlussstelle, Autobahnkreuz) eine eigene Anlage, wie man sie von
// echten Autobahnen kennt, gewählt nach dem Knoten der Karte (gleicher Knoten → gleiche Anlage, bei jeder Fahrt):
//
//   raute      Querstraße auf einer Brücke über die Autobahn; auf der Gegenseite die Ausfahrt und die Auffahrt der
//              Gegenrichtung als gerade Rampen, die auf Dämmen zur Querstraße hinaufführen (Raute).
//   kleeblatt  halbes Kleeblatt: die Auffahrt der Gegenrichtung ist eine Schleife (270°), die Ausfahrt eine Rampe.
//   kleeblatt2 halbes Kleeblatt andersherum: Ausfahrt als Schleife, Auffahrt als Rampe.
//   kreuz      Autobahnkreuz: die andere Autobahn kreuzt auf einer breiten Brücke, auf der Gegenseite zwei
//              Schleifen und außen herum die beiden direkten Rampen (Kleeblatt).
//
// Die Brücke steht vor der Gabelung bzw. hinter dem Einfädelpunkt (J.lock und Baken bleiben frei, die Rampe des
// Spielers läuft nie unter ihr hindurch): so verschwindet nichts davon sichtbar, wenn die verlassene Autobahn im
// Waldstück hinter der Ausfahrt geht (trip.curtains). Auf unserer Seite läuft die Querstraße vom Widerlager auf einem
// Damm hinunter ins Land, weg von der eigenen Rampe. Die Bauart der Brücke (Platte, Voute, Stahlbalken, Stabbogen),
// ihre Farben, die Mittellinie der Querstraße (gelb in Nordamerika, Norwegen und Finnland) und Lichtmasten (Belgien,
// Niederlande, Luxemburg) richten sich nach dem Land des Knotens.
//
// Navi = Welt (COMMON.md 9): die Nahansicht zeichnet genau die Stränge aus diesem Plan (map/roadahead.js), die Welt
// baut sie (anschluss.js), die Szenerie hält Abstand (keepOut), die Planke der Gegenfahrbahn öffnet sich dort, wo
// eine Rampe anschließt (gaps, road.js setGaps).
//
// Koordinaten: s wie die Fahrt (Meter auf dem Band, Rahmen der Autobahn), x quer (rechts positiv), y Höhe der
// Fahrbahnoberfläche. Ein Strang: {kind: 'land' | 'rampe' | 'ab', w (Asphaltbreite), pts: [[s, x, y], …] im
// Abstand von höchstens STEP Metern, centre: 'dash' | null, gaps: [[a, b]] (Stücke längs, in Metern ab dem Anfang,
// ohne Randlinie: dort mündet etwas ein), taper: [Meter am Anfang, Meter am Ende], auf denen die Breite auf 0 läuft}.
import { J } from '../../game/trip.js';
import { nodes, deTo, deFrom } from '../../map/graph.js';
import { parkAt } from '../../map/parks.js';
import { hashString, mulberry32 } from '../../util.js';
import { bridgesOf } from './bridgeplan.js';
import { bandsOf } from './bandplan.js';

/** Abtastung der Stränge in Metern. */
export const STEP = 4;
/** Fahrbahnoberfläche auf den Brücken (5,5 m lichte Höhe plus Überbau). */
export const DECK_Y = 7.0;
/** Asphaltrand der Gegenfahrbahn außen (ONCOMING(ROAD.right)) und Planke dort. */
export const OPP_EDGE = -28.5;
export const OPP_RAIL = -29.05;
/** Widerlager der Brücken (Vorderseite) rechts und links: hinter den Planken mit Platz für die Pfeiler. */
export const ABUT_R = 24;
export const ABUT_L = -42;
/** Pfeiler neben den Fahrbahnen (wie die Brücken der Szenerie). */
export const PIER_X = [14, -32];
/** Breiten: Querstraße, Rampe, Fahrbahn der kreuzenden Autobahn (zwei Spuren und Standstreifen). */
export const WIDTH = { land: 7.0, rampe: 4.5, ab: 10.0 };
/** Abstand der beiden Fahrbahnen der kreuzenden Autobahn (Mitte zu Mitte). */
export const CROSS_AB_GAP = 13.0;
/** Böschung der Dämme: so viele Meter waagrecht je Meter Höhe, dazu ein Bankett oben. */
export const DAM = { slope: 1.6, berm: 1.2 };
/** Gefälle, mit dem eine Straße vom Damm ins Land läuft. */
const GRADE = 0.045;

/** Farben und Bauarten je Land (Gewichte der Bauarten: platte, voute, balken, stabbogen). */
const STYLE = {
  DE: { types: [3, 4, 2, 1], concrete: 0xc9c6bf, rail: 0x557f86, steel: 0x4f7a62 },
  AT: { types: [3, 3, 2, 1], concrete: 0xcfcbc2, rail: 0x5b7f5c, steel: 0x5b7f5c },
  CH: { types: [2, 4, 1, 2], concrete: 0xd3d0c8, rail: 0x3f6a50, steel: 0x3f6a50 },
  FR: { types: [4, 2, 3, 1], concrete: 0xd6d1c6, rail: 0x7fa8c8, steel: 0x5f87ad },
  IT: { types: [2, 4, 3, 1], concrete: 0xd8c9ad, rail: 0x8b5a3f, steel: 0x9a5c3c },
  ES: { types: [4, 3, 1, 1], concrete: 0xdcd3c1, rail: 0xe6e4dc, steel: 0x7d8b97 },
  PT: { types: [4, 3, 1, 1], concrete: 0xdcd3c1, rail: 0xe6e4dc, steel: 0x7d8b97 },
  NL: { types: [4, 1, 3, 2], concrete: 0xcbcbc6, rail: 0x9aa1a7, steel: 0x3f6f9e, lights: true },
  BE: { types: [4, 2, 3, 1], concrete: 0xc6c4be, rail: 0x9aa1a7, steel: 0x4a6f99, lights: true },
  LU: { types: [3, 3, 2, 1], concrete: 0xcac7bf, rail: 0x9aa1a7, steel: 0x4a6f99, lights: true },
  DK: { types: [3, 1, 3, 2], concrete: 0xcfcdc7, rail: 0x8d969d, steel: 0x7a2f2a },
  SE: { types: [3, 1, 3, 2], concrete: 0xcfcdc7, rail: 0x8d969d, steel: 0x546f86 },
  NO: { types: [2, 1, 3, 3], concrete: 0xcbc9c3, rail: 0x8d969d, steel: 0x546f86, yellow: true },
  FI: { types: [3, 1, 3, 2], concrete: 0xcbc9c3, rail: 0x8d969d, steel: 0x546f86, yellow: true },
  GB: { types: [4, 2, 3, 0], concrete: 0xc4c1ba, rail: 0x2f5a8a, steel: 0x2f5a8a },
  IE: { types: [4, 2, 2, 0], concrete: 0xc4c1ba, rail: 0x3c6b4d, steel: 0x3c6b4d },
  PL: { types: [3, 3, 2, 1], concrete: 0xcdc9c0, rail: 0x6f8aa0, steel: 0x4f6f8c },
  CZ: { types: [3, 3, 2, 1], concrete: 0xcdc9c0, rail: 0x6f8aa0, steel: 0x4f6f8c },
  HR: { types: [3, 3, 1, 1], concrete: 0xd6cfc0, rail: 0x6f8aa0, steel: 0x6f8aa0 },
  US: { types: [3, 1, 4, 0], concrete: 0xc8c3b8, rail: 0xa7aaa6, steel: 0x3f7f73, yellow: true },
  CA: { types: [3, 1, 4, 0], concrete: 0xc8c3b8, rail: 0xa7aaa6, steel: 0x3f6f8f, yellow: true },
  MX: { types: [3, 2, 2, 0], concrete: 0xd8cdb7, rail: 0xe0ddd2, steel: 0x6d7c86, yellow: true },
  JP: { types: [4, 1, 3, 0], concrete: 0xcfd0cd, rail: 0xc9ced3, steel: 0x7d93a6 },
};
const TYPES = ['platte', 'voute', 'balken', 'stabbogen'];
const NAMES = { platte: 'Plattenbrücke', voute: 'Voutenbrücke', balken: 'Stahlbalkenbrücke', stabbogen: 'Stabbogenbrücke' };

function pickWeighted(rnd, w) {
  let sum = 0;
  for (const x of w) sum += x;
  let r = rnd() * sum;
  for (let i = 0; i < w.length; i++) {
    r -= w[i];
    if (r < 0) return i;
  }
  return w.length - 1;
}
const smooth = (t) => {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
};

// --- Linien ---------------------------------------------------------------------------------------------------
/** Gerade von a nach b ([s, x, y]) in Stücken von höchstens STEP Metern (ohne a, wenn skipFirst). */
function line(out, a, b, skipFirst = out.length > 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.ceil(L / STEP));
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  return out;
}
/** Bogen um (cs, cx) mit Radius r von Winkel a0 nach a1 (Winkel in der Ebene (s, x): s = cs + r cos, x = cx + r sin). */
function arc(out, cs, cx, r, a0, a1, y0, y1, skipFirst = out.length > 0) {
  const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / STEP));
  for (let i = skipFirst ? 1 : 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + (a1 - a0) * t;
    out.push([cs + r * Math.cos(a), cx + r * Math.sin(a), y0 + (y1 - y0) * t]);
  }
  return out;
}
/** Länge eines Linienzugs bis zu jedem Punkt. */
export function alongOf(pts) {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return d;
}
/** Höhen eines Linienzugs weich zwischen y0 (Anfang) und y1 (Ende), flach auf flat0 bzw. flat1 Metern. */
function ramp(pts, y0, y1, flat0 = 0, flat1 = 0) {
  const d = alongOf(pts);
  const L = d[d.length - 1];
  for (let i = 0; i < pts.length; i++) pts[i][2] = y0 + (y1 - y0) * smooth((d[i] - flat0) / Math.max(1, L - flat0 - flat1));
  return pts;
}

// --- Bausteine --------------------------------------------------------------------------------------------------
/**
 * Querstraße (oder kreuzende Autobahn) bei s = sc von x = xa nach x = xb (Richtung egal): auf DECK_Y zwischen den
 * Widerlagern und bis flatTo, dahinter auf dem Damm hinunter (GRADE) und flach weiter bis xb.
 */
function crossLine(sc, flatFrom, flatTo, xb) {
  const dir = Math.sign(xb - flatFrom);
  const down = DECK_Y / GRADE;
  const pts = [];
  line(pts, [sc, flatFrom, DECK_Y], [sc, flatTo, DECK_Y], false);
  const xg = flatTo + dir * down;
  if (dir * (xb - xg) > 0) {
    const q = line([], [sc, flatTo, DECK_Y], [sc, xg, 0], false);
    ramp(q, DECK_Y, 0);
    pts.push(...q.slice(1));
    line(pts, [sc, xg, 0], [sc, xb, 0]);
  } else {
    const q = line([], [sc, flatTo, DECK_Y], [sc, xb, 0], false);
    ramp(q, DECK_Y, DECK_Y * (1 - Math.abs(xb - flatTo) / down));
    pts.push(...q.slice(1));
  }
  return pts;
}

/**
 * Gerade Rampe der Gegenrichtung im Viertel q (+1: s > sc, −1: s < sc): von der Gegenfahrbahn bei s = sc + q·len
 * (Innenkante am Asphaltrand) hinauf zur Querstraße, die sie bei x = xT von der Seite erreicht (Einmündung).
 * early: weg von der Autobahn schon auf den ersten 55 % (außen um eine Schleife im selben Viertel herum).
 * Für q = +1 (Ausfahrt der Gegenrichtung, die −s fährt) beginnt der Strang an der Autobahn, für q = −1 an der
 * Querstraße.
 */
function directRamp(sc, q, len, xT, hwCross, early = false) {
  const w = WIDTH.rampe;
  const x0 = OPP_EDGE - w / 2;
  const sA = sc + q * len;
  const sB = sc + q * (hwCross - 0.6); // reicht 0,6 m in den Asphalt der Querstraße
  const n = Math.ceil(Math.abs(sA - sB) / STEP);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([sA + (sB - sA) * t, x0 + (xT - x0) * smooth(early ? t / 0.55 : t * 1.08), 0]);
  }
  ramp(pts, 0, DECK_Y, 70, 18);
  if (q < 0) pts.reverse();
  return { kind: 'rampe', w, pts, centre: null, gaps: [], taper: q > 0 ? [60, 0] : [0, 60], join: { x0: xT - w / 2 - 2, x1: xT + w / 2 + 2, q } };
}

/**
 * Schleife (270°) im Viertel q: tangential an die Gegenfahrbahn (Mitte der Spur bei OPP_EDGE − w/2) und an die
 * Querstraße (Rand bei sc + q·hwCross). Rechtsverkehr: im Viertel q = +1 ist sie die Auffahrt der Gegenrichtung
 * (von der Querstraße, die dort nach −x fährt, hinunter auf die Gegenfahrbahn, die −s fährt), im Viertel q = −1 ihre
 * Ausfahrt (von der Gegenfahrbahn hinauf auf die Querstraße nach +x). Dazu ein Streifen an der Autobahn (taperLen)
 * und ein kurzes Stück neben der Querstraße (lead), auf denen sie ein- bzw. ausfädelt.
 */
function loopRamp(sc, q, r, hwCross, abutL, taperLen = 90, fade = true) {
  const w = WIDTH.rampe;
  const x1 = OPP_EDGE - w / 2;
  const cs = sc + q * (hwCross + w / 2 + 0.4 + r);
  const cx = x1 - r;
  // Winkel in der Ebene (s, x): an der Autobahn π/2 (x = cx + r), an der Querstraße π (q = +1) bzw. 2π (q = −1);
  // der lange Weg (270°) läuft außen herum, weg von der Ecke der beiden Straßen
  const aAb = Math.PI / 2;
  const aCr = aAb - q * 1.5 * Math.PI;
  const lead = Math.max(8, Math.min(26, abutL - 3 - cx));
  const sCr = cs + r * Math.cos(aCr);
  // gebaut von der Querstraße zur Autobahn (q = +1, Auffahrt); für q = −1 danach umgedreht
  const pts = [];
  line(pts, [sCr, cx + lead, DECK_Y], [sCr, cx, DECK_Y], false);
  arc(pts, cs, cx, r, aCr, aAb, DECK_Y, 0);
  if (taperLen > 0.5) line(pts, [cs, x1, 0], [cs - q * taperLen, x1, 0]);
  const d = alongOf(pts);
  const L = d[d.length - 1];
  const t0 = lead + 12;
  const t1 = L - taperLen - 10;
  for (let i = 0; i < pts.length; i++) pts[i][2] = DECK_Y * (1 - smooth((d[i] - t0) / (t1 - t0)));
  if (q < 0) pts.reverse();
  return {
    kind: 'rampe', w, pts, centre: null, gaps: [], taper: q > 0 ? [lead, fade ? taperLen : 0] : [fade ? taperLen : 0, lead],
    loop: { cs, cx, r }, join: { x0: cx - 3, x1: cx + lead + 1, q },
  };
}

/**
 * Direkte Rampe am Kreuz außen um die Schleife des Viertels q: von der Gegenfahrbahn (bei sc + q·len) weg bis
 * x = xOut, dann im Viertelkreis (Radius rr) auf die kreuzende Autobahn (Fahrbahnrand bei sc + q·hwCross) und dort
 * im Einfädelstreifen nach außen. q = +1: Ausfahrt der Gegenrichtung (Rechtsabbieger auf die Fahrbahn nach −x),
 * q = −1: ihre Auffahrt (von der Fahrbahn nach +x), als Strang umgedreht.
 */
function outerRamp(sc, q, len, xOut, rr, hwCross) {
  const w = WIDTH.rampe;
  const x0 = OPP_EDGE - w / 2;
  const sA = sc + q * len;
  const sArc = sc + q * (hwCross + w / 2 + rr);
  const pts = [];
  const sS = sA - q * Math.min(Math.abs(sA - sArc) * 0.6, 220);
  const n = Math.ceil(Math.abs(sA - sS) / STEP);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([sA + (sS - sA) * t, x0 + (xOut - x0) * smooth(t), 0]);
  }
  line(pts, [sS, xOut, 0], [sArc, xOut, 0]);
  arc(pts, sArc, xOut - rr, rr, Math.PI / 2, q > 0 ? Math.PI : 0, 0, 0);
  const e = pts[pts.length - 1];
  const tl = 90;
  line(pts, e, [e[0], e[1] - tl, 0]);
  ramp(pts, 0, DECK_Y, 80, tl + 10);
  if (q < 0) pts.reverse();
  return { kind: 'rampe', w, pts, centre: null, gaps: [], taper: q > 0 ? [60, tl] : [tl, 60], join: { x0: e[1] - tl - 2, x1: e[1] + 3, q } };
}

// --- Plan --------------------------------------------------------------------------------------------------------
let CACHE = new WeakMap();
/** Prüfhilfe (__MA.xxl.anschlussZwang): Bauform und Brücke für alle Anlagen vorgeben (null = nach dem Knoten). */
export const FORCE = { form: null, bridge: null };
/** Alle gemerkten Pläne vergessen (nach einer Änderung von FORCE). */
export function forgetPlans() {
  CACHE = new WeakMap();
}

/**
 * Anlage am Knotenpunkt des Autobahnabschnitts sec: type 'exit' (Gabelung am Ende, sec.fork) oder 'merge'
 * (Einfädelpunkt am Anfang, sec.merge). null: keine (Autobahnende, Anfang, Ladepark, Wasser in der Nähe, zu kurz).
 */
export function anschlussOf(sec, type) {
  if (!sec || sec.kind !== 'ab') return null;
  const base = sec.orig || sec;
  let m = CACHE.get(base);
  if (!m) CACHE.set(base, (m = {}));
  if (!(type in m)) m[type] = make(base, sec, type);
  return m[type];
}

function make(base, sec, type) {
  const f = type === 'exit' ? sec.fork : null;
  if (type === 'exit' && (!f || f.forced)) return null;
  if (type === 'merge' && (!sec.merge || sec.begins)) return null;
  const node = type === 'exit' ? f.node : deFrom(base.de);
  const nd = nodes[node];
  if (!nd || parkAt(node) >= 0) return null;
  const at = type === 'exit' ? f.s : sec.merge.s;
  const key = (type === 'exit' ? 'x' : 'm') + base.de + '@' + node;
  const rnd = mulberry32(hashString('anschluss:' + nd.id + ':' + type));
  const kreuz = nd.kind === 'kreuz';
  let form = kreuz ? 'kreuz' : ['raute', 'raute', 'kleeblatt', 'kleeblatt2'][Math.floor(rnd() * 4)];
  if (FORCE.form && (FORCE.form === 'kreuz') === kreuz) form = FORCE.form;
  const st = STYLE[nd.cc] || STYLE.DE;
  let bridgeType = TYPES[pickWeighted(rnd, kreuz ? [st.types[0] + 1, st.types[1], st.types[2] + 1, 0] : st.types)];
  if (FORCE.bridge) bridgeType = FORCE.bridge;
  const dist = Math.round(135 + rnd() * 55);
  const sc = type === 'exit' ? at - dist : at + dist;
  // Platz auf dem Abschnitt: die Anlage reicht weit nach vorn und hinten (Rampen der Gegenseite)
  const reach = kreuz ? 430 : 330;
  const lo = sec.s0 + (type === 'merge' ? 0 : 60);
  const hi = sec.s1 - (type === 'exit' ? 0 : 60);
  if (sc - reach < lo - (type === 'merge' ? 400 : 0) || sc + reach > hi + (type === 'exit' ? 400 : 0)) return null;
  // Wasser in der Nähe (Brücken der Autobahn, Flüsse daneben): keine Anlage, die Brücken haben Vorrang
  for (const b of bridgesOf(sec)) if (b.c1 > sc - reach - 60 && b.c0 < sc + reach + 60) return null;
  for (const b of bandsOf(sec)) if (b.c1 > sc - reach - 60 && b.c0 < sc + reach + 60) return null;

  const strands = [];
  const lampsAll = !!st.lights || (kreuz && rnd() < 0.3);
  const crossW = kreuz ? WIDTH.ab : WIDTH.land;
  const hwCross = kreuz ? CROSS_AB_GAP / 2 + WIDTH.ab / 2 : WIDTH.land / 2;
  // rechts (unsere Seite): weg vom eigenen Weg, so weit, dass ein früherer Abzweig nicht erreicht wird
  const prevGap = type === 'exit' ? sc - sec.s0 : Infinity;
  const xRight = Math.max(ABUT_R + 40, Math.min(kreuz ? 700 : 420, 0.3 * prevGap - 60));
  // links: so weit draußen, wie die Rampen sie erreichen
  const r = Math.round(38 + rnd() * 14);
  let xT;
  const left = [];
  // mit Schleifen läuft ihr Streifen unter der Brücke hindurch: Pfeiler und Widerlager links weiter draußen
  const loops = form !== 'raute';
  const abutL = loops ? ABUT_L - 8 : ABUT_L;
  const piers = [PIER_X[0], loops ? PIER_X[1] - 6.5 : PIER_X[1]];
  const len = Math.round(250 + rnd() * 70);
  if (form === 'kreuz') {
    const xOut = OPP_EDGE - WIDTH.rampe - 2 * r - 22;
    const rr = Math.round(55 + rnd() * 20);
    const lenO = hwCross + 2 * r + 190 + Math.round(rnd() * 60);
    // zwischen den beiden Schleifen ein durchgehender Verflechtungsstreifen unter der Brücke hindurch
    const weave = 2 * (hwCross + WIDTH.rampe / 2 + 0.4 + r);
    left.push(loopRamp(sc, 1, r, hwCross, abutL, weave, false), loopRamp(sc, -1, r, hwCross, abutL, 0, false));
    left.push(outerRamp(sc, 1, lenO, xOut, rr, hwCross), outerRamp(sc, -1, lenO, xOut, rr, hwCross));
    xT = xOut - rr - 100;
  } else if (form === 'raute') {
    xT = Math.round(OPP_EDGE - 45 - rnd() * 35);
    left.push(directRamp(sc, 1, len, xT, hwCross), directRamp(sc, -1, len, xT, hwCross));
  } else {
    // halbes Kleeblatt: Schleife und direkte Rampe im selben Viertel, die Rampe außen herum
    const q = form === 'kleeblatt' ? 1 : -1;
    xT = Math.round(OPP_EDGE - WIDTH.rampe - 2 * r - 16 - rnd() * 14);
    left.push(loopRamp(sc, q, r, hwCross, abutL), directRamp(sc, q, len, xT, hwCross, true));
  }
  const xLeft = -(kreuz ? 900 : 650);
  // Querstraße bzw. kreuzende Autobahn: links bis xT auf der Höhe der Brücke, dann hinunter; rechts gleich hinunter
  const mkCross = (off) => {
    const L = crossLine(sc + off, 0, xT - 12, xLeft).reverse();
    const R = crossLine(sc + off, 0, ABUT_R + 6, xRight);
    return [...L.slice(0, -1), ...R];
  };
  const crossStrands = [];
  if (kreuz) {
    for (const off of [-CROSS_AB_GAP / 2, CROSS_AB_GAP / 2]) crossStrands.push({ kind: 'ab', w: WIDTH.ab, pts: mkCross(off), centre: 'dash', gaps: [], taper: [0, 0], q: Math.sign(off) });
  } else {
    crossStrands.push({ kind: 'land', w: WIDTH.land, pts: mkCross(0), centre: 'dash', gaps: [], taper: [0, 0], q: 0 });
  }
  // Einmündungen der Rampen in die Querstraße: dort keine Randlinie auf der Seite der Rampe (gaps: [a, b, Seite])
  for (const c of crossStrands) {
    const d = alongOf(c.pts);
    for (const rp of left) {
      const j = rp.join;
      if (c.q && c.q !== j.q) continue;
      let a = Infinity;
      let b = -Infinity;
      for (let i = 0; i < c.pts.length; i++) {
        const x = c.pts[i][1];
        if (x >= j.x0 && x <= j.x1) {
          a = Math.min(a, d[i]);
          b = Math.max(b, d[i]);
        }
      }
      // Seite: der Strang läuft von links (xLeft) nach rechts (+x); links von ihm (Seite +1) liegt größeres s
      if (b > a) c.gaps.push([a - 2, b + 2, j.q > 0 ? 1 : -1]);
    }
  }
  strands.push(...crossStrands, ...left);
  // Lücken der Planke an der Gegenfahrbahn und Blockmarkierung: wo Rampen anschließen
  const gaps = [];
  for (const rp of left) {
    for (const p of [rp.pts[0], rp.pts[rp.pts.length - 1]]) {
      if (p[2] > 0.3 || p[1] < OPP_EDGE - 10) continue;
      // Stück, auf dem der Strang nah am Rand liegt
      let a = Infinity;
      let b = -Infinity;
      for (const q of rp.pts) {
        if (q[1] > OPP_EDGE - WIDTH.rampe - 2.5 && q[2] < 0.5) {
          a = Math.min(a, q[0]);
          b = Math.max(b, q[0]);
        }
      }
      if (b > a) gaps.push([a - 4, b + 4]);
      break;
    }
  }
  // Lichtmasten: an den Rampen und der Querstraße, alle 36 m, auf der Seite außen
  const lamps = [];
  if (lampsAll) {
    for (const c of strands) {
      const d = alongOf(c.pts);
      const L = d[d.length - 1];
      for (let k = 18; k < L - 10; k += 36) {
        const i = d.findIndex((v) => v >= k);
        if (i < 1) continue;
        const p = c.pts[i];
        if (Math.abs(p[1]) < 40 && c.kind !== 'rampe') continue; // nicht auf der Brücke
        if (c.kind !== 'rampe' && Math.abs(p[1]) > 260) continue;
        const qq = c.pts[i - 1];
        lamps.push({ s: p[0], x: p[1], y: p[2], ds: p[0] - qq[0], dx: p[1] - qq[1], hw: c.w / 2 + 0.9 });
      }
    }
  }
  const bridge = {
    sc, type: bridgeType, name: NAMES[bridgeType], x0: abutL, x1: ABUT_R, y: DECK_Y, piers,
    width: kreuz ? CROSS_AB_GAP + WIDTH.ab + 3.4 : crossW + 3.4,
    concrete: st.concrete, rail: st.rail, steel: st.steel, kreuz,
  };
  // fürs Navi: die Querstraße bzw. die kreuzende Autobahn als eine Linie, dazu die Rampen
  const navi = [
    ...(kreuz ? [{ kind: 'ab', pts: mkCross(0), over: true }] : crossStrands.map((c) => ({ kind: c.kind, pts: c.pts, over: true }))),
    ...left.map((c) => ({ kind: 'rampe', pts: c.pts })),
  ];
  const plan = {
    key, type, at, sc, node, cc: nd.cc, form, bridge, strands, navi, gaps, lamps, yellow: !!st.yellow,
    s0: Infinity, s1: -Infinity, xMin: Infinity, xMax: -Infinity,
  };
  for (const c of strands) {
    for (const p of c.pts) {
      plan.s0 = Math.min(plan.s0, p[0]);
      plan.s1 = Math.max(plan.s1, p[0]);
      plan.xMin = Math.min(plan.xMin, p[1]);
      plan.xMax = Math.max(plan.xMax, p[1]);
    }
  }
  return plan;
}

/** Halbe Breite des Fußabdrucks eines Strangs am Punkt p (Asphalt, Bankett, Damm). */
export function footHalf(c, y) {
  return c.w / 2 + DAM.berm + Math.max(y, 0) * DAM.slope + 1.5;
}

/**
 * Liegt (x, s) mit Radius rad auf einer Anlage aus list (Straße samt Damm) oder zwischen Brücke und Damm? Für die
 * Szenerie (keepOut). Schnell: erst die Hülle der Anlage, dann die Stränge.
 */
export function onAnschluss(list, x, s, rad = 0) {
  for (let k = 0; k < list.length; k++) {
    const a = list[k];
    if (s < a.s0 - 30 - rad || s > a.s1 + 30 + rad || x < a.xMin - 30 - rad || x > a.xMax + 30 + rad) continue;
    // unter und neben der Brücke (Widerlager, Flügel)
    if (Math.abs(s - a.sc) < a.bridge.width / 2 + 10 + rad && x > a.bridge.x0 - 30 && x < a.bridge.x1 + 30) return true;
    for (const c of a.strands) {
      const P = c.pts;
      for (let i = 1; i < P.length; i++) {
        const p = P[i - 1];
        const q = P[i];
        const ds = q[0] - p[0];
        const dx = q[1] - p[1];
        const L2 = ds * ds + dx * dx || 1;
        let t = ((s - p[0]) * ds + (x - p[1]) * dx) / L2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const es = p[0] + ds * t - s;
        const ex = p[1] + dx * t - x;
        const h = footHalf(c, p[2] + (q[2] - p[2]) * t) + rad;
        if (es * es + ex * ex < h * h) return true;
      }
    }
  }
  return false;
}

/** Alle Anlagen der Abschnitte secs (Autobahn), die [lo, hi] berühren. */
export function anschluesseOf(secs, lo = -Infinity, hi = Infinity) {
  const out = [];
  for (const c of secs) {
    if (c.kind !== 'ab') continue;
    for (const t of ['merge', 'exit']) {
      const a = anschlussOf(c, t);
      if (a && a.s1 > lo && a.s0 < hi) out.push(a);
    }
  }
  return out;
}

export { deTo };
