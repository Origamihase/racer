// Die Straße voraus, wie die Welt sie baut: Grundlage der Nahansicht des Navis (COMMON.md §9: das Navi zeigt nur,
// was die Welt wirklich hat).
//
// roadAhead(trip, s, dMax) liefert die Linie der eigenen Fahrbahn voraus in Spielmetern relativ zum Auto (x rechts,
// z voraus, alle step Meter) und psi, den Kurs des Autos im Kartenrahmen (0 = Norden, links positiv): dasselbe Format
// wie course.preview() aus Paket K2. Ohne K2 baut die Welt jeden Rahmen gerade, dann ist die Linie gerade und psi
// unbekannt (NaN). Die Karte des Navis dreht sich mit dem Kurs ihres eigenen Wegs, nicht mit psi (src/map/navview.js).
// src/main.js leitet den Adapter auf den Verlauf der Welt um:
//   setRoadAhead((trip, s, dMax) => course.preview(trip, s, dMax));
//
// closeScene(trip, ahead, behind) beschreibt alles, was in der Nahansicht liegt, in Weg-Metern d (vor dem Auto) und
// seitlicher Lage X (rechts, im Rahmen des Autos): jede Fahrbahn so, wie die Welt sie baut (Abschnitt in seinem
// Rahmen, trip.locate; Rahmen gegeneinander geschert, trip.shears; Rampen im Bogen R(u)), dazu die geplante Route,
// die angesagte Ausfahrt, Orte, Terminals und den Zielpunkt. curvePoint() biegt (d, X) längs der Linie des Adapters
// (P(d) + X · N(d)); ohne K2 ist das (X, d). Alles rein und unter Node prüfbar (tools/map-test.mjs).
//
// townLayout(trip, sec): Layout eines Orts aus dem Stadtbaukasten im Rahmen seines Abschnitts (Straßen, Platz mit
// Brunnen), über setTownLayout(fn) angeschlossen. Ohne Baukasten null: dann zeigt das Navi nur, was der Abschnitt der
// Fahrt hat (Durchfahrt, Ortsanfang und -ende, Zielpunkt), kein erfundenes Straßenmuster.
import { J, PROFILES } from '../game/trip.js';
import { places } from './graph.js';
import { riverOfSec, riverAt } from './rivers.js';
import { bridgesOf, waterEnd } from '../world/xxl/bridgeplan.js';
import { BRIDGE } from './crossings.js';
import { BAU, BAU_LEN, bauGasse } from '../world/baustelle-plan.js';
import { bandsOf, centreline } from '../world/xxl/bandplan.js';
import { anschluesseOf } from '../world/xxl/anschlussplan.js';
import { automatOf } from '../world/xxl/kaugummi.js';
import { squareOf } from '../world/xxl/plan.js';
import { chargeOf, CHARGE } from '../world/xxl/charge.js';

/** Abtastung der Linie in Metern. */
export const STEP = 10;
/** Ohne Welt (Prüfstände): das Wasser jeder Brücke so weit, wie die Welt es höchstens zeigt. */
const FULL_REACH = [BRIDGE.reach, BRIDGE.reach];
/**
 * Flüsse in der Nahansicht: Stützstellen längs des Flusses (Meter links und rechts der Straße) bis dorthin, wo die Welt
 * sie zeigt – bis in den Dunst (BRIDGE.reach, rivers.js RIVER.reach: 1500 m, im Bild des Navis immer jenseits des
 * Rands oder unter Ansage und Dunst; bis zum 16.12.2026 endeten sie bei 900 m, weit voraus mitten im Bild), label:
 * Anker des Namens eines Orts-Flusses (auf dem Wasser rechts neben der Brücke; wo der Name steht, sucht das Navi,
 * navview.js drawRiverNames), tip: so viele Stützstellen hat das runde Ende, wo das Wasser vor einer fremden Straße
 * endet (bridgeplan.js waterEnd).
 */
export const RIVER_SCENE = { X: [-1500, -1200, -900, -650, -450, -300, -200, -120, -60, 0, 60, 120, 200, 300, 450, 650, 900, 1200, 1500], label: 62, tip: 10 };

/**
 * Umriss des Wassers unter der Brücke br, so weit, wie die Welt es zeigt (reach: [links, rechts, capX], bridges.js
 * setReach): [X, hs, …] von links nach rechts (X längs des Flusses, hs halbe Breite des Wassers dort). Reicht es bis
 * BRIDGE.reach, läuft es in den Dunst; endet es früher, weil dort eine fremde Straße liegt, läuft es davor rund zu wie
 * in der Welt (bridgeplan.js waterEnd: dieselbe Ellipse) – vorher brach das Navi es gerade ab, ein Stück weiter als
 * die Welt.
 */
export function riverOutline(br, reach) {
  const side = (Xe) => {
    const out = [];
    const e = Xe < BRIDGE.reach ? waterEnd(br, Xe, reach[2] ?? 0) : null;
    const stop = e ? e.Xs : BRIDGE.reach;
    for (const X of RIVER_SCENE.X) if (X > 0 && X < stop) out.push(X, br.half);
    out.push(stop, br.half);
    if (e) {
      // zur Spitze hin dichter, dort biegt die Ellipse am stärksten (wie in der Welt)
      for (let k = 1; k <= RIVER_SCENE.tip; k++) {
        const x = e.a * Math.sin((Math.PI / 2) * (k / RIVER_SCENE.tip));
        out.push(e.Xs + x, br.half * Math.sqrt(Math.max(0, 1 - (x / e.a) * (x / e.a))));
      }
    }
    return out;
  };
  const L = side(reach[0]);
  const R = side(reach[1]);
  const out = [];
  for (let i = L.length - 2; i >= 0; i -= 2) out.push(-L[i], L[i + 1]);
  out.push(0, br.half);
  return out.concat(R);
}

let source = null;
let layoutSource = null;
let reachSource = null;
let bandSource = null;
let worksSource = null;
let doneSource = null;
/** Stützstellen der Baustelle in der Nahansicht (Meter längs, wie die rot-weißen Felder ihrer Streifen). */
export const WORKS_STEP = 6;
const RP = [0, 0];
const straight = { n: 0, x: new Float64Array(0), z: new Float64Array(0), psi: NaN };

/**
 * Leitet roadAhead um, z. B. auf course.preview (Format: {n, x, z, psi}, x/z Spielmeter relativ zum Auto). null =
 * wieder gerade.
 */
export function setRoadAhead(fn) {
  source = fn || null;
}

/** Die Linie der eigenen Fahrbahn voraus (siehe oben). */
export function roadAhead(trip, s, dMax = 2000) {
  if (source) return source(trip, s, dMax);
  const n = Math.floor(dMax / STEP) + 1;
  if (straight.x.length < n) {
    straight.x = new Float64Array(n);
    straight.z = new Float64Array(n);
  }
  for (let i = 0; i < n; i++) {
    straight.x[i] = 0;
    straight.z[i] = i * STEP;
  }
  straight.n = n;
  return straight;
}

/**
 * Die Linie im Navi weich (Besitzer, 17.12.2026, am Frankfurter Kreuz: „Auch eingezeichnete Straßen ändern ihre Form.
 * Kurven werden plötzlich zu Geraden – das sieht seltsam aus“): Was die Welt weiter als 1500 m voraus ändert (die
 * Fahrt verlängert ihren Weg, ein Abschnitt wird neu entworfen, course.js BLEND_NEAR), springt in ihrer Tabelle von
 * einem Bild zum nächsten – im Dunst der Welt sieht das keiner, im Navi bis gut 2 km voraus jeder. Hier gleitet die
 * Linie weit vorn in die neue Lage: Jede Stelle des Wegs bleibt, wo sie im letzten Bild lag (in den Rahmen des Autos
 * mitgenommen), und läuft mit der Zeitkonstante tau zur neuen; bis near bleibt die Linie genau die der Welt, ab far
 * gilt tau ganz. Was hinter dem Ende des bekannten Wegs lag (end: dort lief die Linie nur gerade weiter, und der
 * Dunst des Navis verdeckte es), übernimmt sie gleich. Liegt alles näher als snap an der Linie der Welt, ist es genau
 * sie. jump: weiter springt der Wagen in einem Bild nur, wenn die Fahrt neu beginnt (dann gleich die neue Linie).
 */
export const LINE_BLEND = { near: 400, far: 900, tau: 0.6, snap: 1.5, jump: 150 };

/**
 * Auf- und Abtritt im Navi: SHOW_IN Meter blendet ein, was die Welt J.show vor einem Einfädelpunkt auf einmal zeigt
 * (closeScene showFade), GHOST_OUT Meter vor ihrem Verschwinden blendet die verlassene Autobahn aus.
 */
export const SHOW_IN = 200;
export const GHOST_OUT = 150;
/** So weit (m) vor dem Aufräumen hinter dem Wagen blendet aus, was mit seinem Abschnitt geht (closeScene dropFade). */
export const DROP_OUT = 150;
/**
 * Was die Szene an ihrem fernen Rand (ahead) neu aufnimmt, blendet auf den ersten FAR_IN Metern seiner Annäherung ein
 * (closeScene farIn). Der Rand liegt geradeaus im vollen Dunst des Horizonts; wo die Straße aber in einem Bogen läuft
 * oder eine andere Straße neben ihr (die nächste Autobahn vor dem Einfädeln), liegt, was dort in die Szene kommt, oft
 * mitten im Bild – eine Anlage, eine Brücke, ein Ort tauchten dann auf einen Schlag auf.
 */
export const FAR_IN = 300;
/**
 * Enden der Querstraßen an den Anschlussstellen (closeScene ends): so lang blenden sie aus (len, Meter), höchstens
 * part ihres Arms (rechts der Autobahn ist er manchmal kurz).
 */
export const STRAND_FADE = { len: 200, part: 0.6 };

/** Die weiche Linie (LINE_BLEND), eine je Navi: apply(L, trip, s, dt) → Linie im Format von roadAhead. */
export class LineBlend {
  constructor() {
    this.out = { n: 0, x: new Float64Array(0), z: new Float64Array(0), psi: 0, mirror: false, end: Infinity };
    this.px = new Float64Array(0);
    this.pz = new Float64Array(0);
    this.pn = 0;
    this.ps = NaN;
    this.pend = Infinity;
    this.trip = null;
    this.mirror = false;
    /** (für Prüfstände: wie weit die Linie zuletzt höchstens von der der Welt abwich, m) */
    this.dev = 0;
    this.frame = { c: 1, sn: 0, tx: 0, tz: 0 };
  }

  apply(L, trip, s, dt) {
    const n = L.n;
    const o = this.out;
    if (o.x.length < n) {
      o.x = new Float64Array(n);
      o.z = new Float64Array(n);
    }
    o.n = n;
    o.psi = L.psi;
    o.mirror = !!L.mirror;
    o.end = L.end ?? Infinity;
    const ds = s - this.ps;
    const keep = trip === this.trip && Math.abs(ds) <= LINE_BLEND.jump && o.mirror === this.mirror && this.pn >= 2 && dt > 0;
    let dev = 0;
    if (keep) {
      const B = LINE_BLEND;
      const a = 1 - Math.exp(-dt / B.tau);
      // die alte Linie in den Rahmen des Autos jetzt mitnehmen (fit: drehen um c/sn, dann verschieben um tx/tz)
      const F = this.fit(L, ds);
      const pEnd = (this.pn - 1) * STEP;
      for (let i = 0; i < n; i++) {
        const d = i * STEP;
        const rx = L.x[i];
        const rz = L.z[i];
        const dOld = d + ds;
        let w = 1;
        if (d > B.near && dOld >= 0 && dOld <= pEnd && dOld <= this.pend) w = 1 + (a - 1) * smooth((d - B.near) / (B.far - B.near));
        if (w < 1) {
          const Q = this.oldAt(dOld, QA);
          const ox = Q[0] * F.c - Q[1] * F.sn + F.tx;
          const oz = Q[0] * F.sn + Q[1] * F.c + F.tz;
          o.x[i] = ox + (rx - ox) * w;
          o.z[i] = oz + (rz - oz) * w;
          dev = Math.max(dev, Math.hypot(o.x[i] - rx, o.z[i] - rz));
        } else {
          o.x[i] = rx;
          o.z[i] = rz;
        }
      }
    }
    if (!keep || dev < LINE_BLEND.snap) {
      for (let i = 0; i < n; i++) {
        o.x[i] = L.x[i];
        o.z[i] = L.z[i];
      }
      dev = 0;
    }
    this.dev = dev;
    // merken (die Linie, wie sie gezeichnet wird, und wo der bekannte Weg endete)
    if (this.px.length < n) {
      this.px = new Float64Array(n);
      this.pz = new Float64Array(n);
    }
    this.px.set(o.x.subarray(0, n));
    this.pz.set(o.z.subarray(0, n));
    this.pn = n;
    this.ps = s;
    this.pend = o.end;
    this.trip = trip;
    this.mirror = o.mirror;
    return o;
  }

  /**
   * Der Rahmenwechsel vom letzten Bild zu diesem: Drehung (c, sn) und Verschiebung (tx, tz), die den nahen Teil der
   * alten Linie (bis near genau die der Welt, ab ds weitergefahren) am besten auf den der neuen legt (kleinste
   * Quadrate über alle Stützpunkte). Eine Richtung an einem einzelnen Punkt geschätzt läge dort, wo der Bogen
   * beginnt oder endet, um ein Tausendstel daneben – Bild für Bild weitergetragen, drehte das die Linie 2 km voraus
   * um viele Meter.
   */
  fit(L, ds) {
    const F = this.frame;
    const m = Math.max(2, Math.min(L.n, Math.floor((Math.min(LINE_BLEND.near, (this.pn - 1) * STEP - ds)) / STEP) + 1));
    let qx = 0;
    let qz = 0;
    let rx = 0;
    let rz = 0;
    for (let k = 0; k < m; k++) {
      const Q = this.oldAt(k * STEP + ds, QA);
      qx += Q[0];
      qz += Q[1];
      rx += L.x[k];
      rz += L.z[k];
    }
    qx /= m;
    qz /= m;
    rx /= m;
    rz /= m;
    let sc = 0;
    let ss = 0;
    for (let k = 0; k < m; k++) {
      const Q = this.oldAt(k * STEP + ds, QA);
      const ax = Q[0] - qx;
      const az = Q[1] - qz;
      const bx = L.x[k] - rx;
      const bz = L.z[k] - rz;
      sc += ax * bx + az * bz;
      ss += ax * bz - az * bx;
    }
    const l = Math.hypot(sc, ss);
    F.c = l > 0 ? sc / l : 1;
    F.sn = l > 0 ? ss / l : 0;
    F.tx = rx - (qx * F.c - qz * F.sn);
    F.tz = rz - (qx * F.sn + qz * F.c);
    return F;
  }

  /** Punkt der gemerkten Linie bei d (zwischen den Stützpunkten linear), in P. */
  oldAt(d, P) {
    const n = this.pn;
    const u = Math.min(Math.max(d / STEP, 0), n - 1);
    const i = Math.min(Math.floor(u), n - 2);
    const f = u - i;
    P[0] = this.px[i] + (this.px[i + 1] - this.px[i]) * f;
    P[1] = this.pz[i] + (this.pz[i + 1] - this.pz[i]) * f;
    return P;
  }
}
const QA = [0, 0];

/**
 * Schließt das Layout des Stadtbaukastens an: fn(trip, sec) → {streets: [{pts: [s, x, s, x, …], w}], square: {s, x, r},
 * fountain: {s, x}} in Weg-Metern s und seitlicher Lage x im Rahmen des Ortsabschnitts, oder null.
 */
export function setTownLayout(fn) {
  layoutSource = fn || null;
}
export function townLayout(trip, sec) {
  return layoutSource ? layoutSource(trip, sec) : null;
}

/**
 * Schließt die Brücken der Welt an: fn(key) → [links, rechts, capX], wie weit (Meter längs des Flusses ab der Straße) die
 * Welt das Wasser der Brücke key (bridgeplan.js: b.key + '@' + Math.round(b.sc)) gerade zeigt und wie weit die Kappen
 * der Brücke reichen (für das runde Ende, riverOutline), oder null (nicht gebaut). Ohne Welt zeigt die Nahansicht das
 * Wasser jeder Brücke auf einer gezeichneten Straße bis BRIDGE.reach.
 */
export function setBridgeReach(fn) {
  reachSource = fn || null;
}

/**
 * Schließt die Baustelle des Spiels an (game/baustelle.js): fn() → { s0 } (Beginn der Verengung, Meter der Fahrt auf der
 * Autobahn, auf der der Wagen fährt) oder null. Ohne Anschluss zeigt die Nahansicht keine.
 */
export function setWorks(fn) {
  worksSource = fn || null;
}

/**
 * Schließt die Folgen des Spiels an (Game.wayDone): fn(sec) → true, wenn es in der Ortsdurchfahrt sec schon eine Folge
 * BrunnenTV gab (unterwegs oder am Ziel); dort ist keine zweite möglich, und ihr Brunnen verschwindet aus der
 * Nahansicht. Ohne Anschluss zeigt sie jeden Brunnen, an dem eine Folge möglich ist.
 */
export function setEpisodeDone(fn) {
  doneSource = fn || null;
}

/**
 * Schließt die Flüsse neben der Straße an: fn(key) → [A, B], wie weit (Meter ab der Ecke, bandplan.js) die Welt die
 * beiden Arme des Bands key gerade zeigt, oder null (nicht zu sehen). Ohne Welt zeigt die Nahansicht jedes Band ganz.
 */
export function setBandReach(fn) {
  bandSource = fn || null;
}

/** Mitte der Fahrbahn eines Querschnitts (Mittel der Spuren in unserer Richtung und der Gegenrichtung). */
const MID = {};
for (const [k, P] of Object.entries(PROFILES)) MID[k] = k === 'ab' ? 0 : P.lanes.reduce((a, l) => a + l.x, 0) / P.lanes.length;
/** Die Ladesäulen eines Ladeparks quer zur Straße: ihre Reihe hinter der Vorderkante an der Häuserflucht (charge.js). */
export const LADE_X = CHARGE.front - CHARGE.post[1];

/**
 * Punkt (d, X) der Nahansicht auf der Linie L des Adapters: out = [x, z] in Spielmetern relativ zum Auto. Vor dem Auto
 * entlang der Linie (zwischen den Stützpunkten linear, Richtung aus der Sehne), dahinter gerade zurück.
 */
export function curvePoint(L, d, X, out) {
  const n = L.n;
  // Linksverkehr (course.preview: mirror): X kommt aus der seitenverkehrten Simulation, rechts dort ist in echt links
  if (L.mirror) X = -X;
  if (n < 2 || d <= 0) {
    // hinter dem Auto: gerade zurück in der Richtung am Auto
    if (n >= 2) dir(L, 0);
    const tx = n >= 2 ? DIR[0] : 0;
    const tz = n >= 2 ? DIR[1] : 1;
    out[0] = tx * d + tz * X;
    out[1] = tz * d - tx * X;
    return out;
  }
  const u = d / STEP;
  let i = Math.floor(u);
  if (i >= n - 1) i = n - 2;
  const f = u - i;
  dir(L, Math.min(Math.max(f < 0.5 ? i - 0.5 + f : i + f - 0.5, 0), n - 1.0001));
  const tx = DIR[0];
  const tz = DIR[1];
  const x = L.x[i] + (L.x[i + 1] - L.x[i]) * f;
  const z = L.z[i] + (L.z[i + 1] - L.z[i]) * f;
  // Normale nach rechts: (tz, −tx) bei x rechts, z voraus
  out[0] = x + tz * X;
  out[1] = z - tx * X;
  return out;
}
/**
 * Richtung der Linie an der Stelle u (in Stützpunkten), weich zwischen den Sehnen, in DIR: Das Navi biegt je Bild
 * Tausende Punkte, neue Listen je Punkt waren ein großer Teil des Speichers, den Chrome aufräumen muss (#549).
 */
const DIR = [0, 1];
function dir(L, u) {
  const i = Math.min(Math.max(Math.floor(u), 0), L.n - 2);
  const j = Math.min(i + 1, L.n - 2);
  const f = Math.min(Math.max(u - i, 0), 1);
  // die Sehnen ab i und ab j
  let ax = L.x[i + 1] - L.x[i];
  let az = L.z[i + 1] - L.z[i];
  let l = Math.sqrt(ax * ax + az * az) || 1;
  ax /= l;
  az /= l;
  let bx = L.x[j + 1] - L.x[j];
  let bz = L.z[j + 1] - L.z[j];
  l = Math.sqrt(bx * bx + bz * bz) || 1;
  bx /= l;
  bz /= l;
  const tx = ax + (bx - ax) * f;
  const tz = az + (bz - az) * f;
  l = Math.sqrt(tx * tx + tz * tz) || 1;
  DIR[0] = tx / l;
  DIR[1] = tz / l;
}

/** (Lage eines Punkts, für closeScene: lat) */
const ORT = { frame: 0, x: 0, slope: 0 };
/**
 * Alles in der Nahansicht: {roads: [{kind, role, fade, pts: [d, X, …], sec}], route: [d, X, …], trail: [d, X, …],
 * towns: [{place, sec, pts, streets: [{pts, w}], square: {d, X, r} | null, river: {name, near: [d, X, …], far: [d, X,
 * …]} | null}], marks: [{type, d, X, …}], carX}. river: der Fluss des Orts (rivers.js – dasselbe Band, das die Welt
 * baut) als seine beiden Wasserkanten diesseits und jenseits, von links nach rechts; dazu die Marke 'river' (sein Name).
 * waters: [{name, near, far, key, X, hs, br, reach, road, lin}]: das Wasser unter den Brücken der gezeichneten Straßen
 * (bridgeplan.js, so weit, wie die Welt es zeigt: setBridgeReach, mit ihrem runden Ende: riverOutline), ebenso als Ufer
 * diesseits und jenseits; X und hs: Lage längs des Flusses und halbe Breite je Stützstelle (dieselbe in near und far);
 * br, reach, road (die Fahrbahn darüber in roads), lin = [d0, l0, dd/dX, dl/dX, dd/dD, dl/dD]: die Kreuzung und die
 * Richtungen des Flusses dort, damit das Navi ihn starr wie auf einer Karte legen kann; auf dem eigenen Weg dazu
 * die Marke 'river' (Anker: wo die Straße den Fluss kreuzt; water: ihr Wasser, darauf sucht das Navi den Platz des
 * Namens). Ebenso der Fluss eines Orts (town.river mit X und hs, Anker RIVER_SCENE.label).
 * works: [{s0, u, left, gl, gr, right}]: die Baustelle (setWorks) auf der Autobahn, je Stützstelle u (Meter ab ihrem
 * Beginn s0, d = s0 + u) die linke Kante der Fahrbahn, die Ränder der Gasse und die rechte Kante ([d, X, …]): gesperrt
 * ist, was zwischen Kante und Gasse liegt; dazu die Marke 'bau' am Beginn der Verengung, und die Route führt durch die
 * Gasse.
 * kind: Querschnitt ('ab', 'rampe', 'verbindung', 'land', 'stadt'); role: 'cur' | 'branch' | 'ghost' | 'ahead';
 * fade 0…1 (verlassene Wege verschwinden, wo die Welt sie verschwinden lässt, und was sie J.show vor einem
 * Einfädelpunkt zeigt, blendet ein: GHOST_OUT, SHOW_IN; ebenso fade an Wasser, Baustelle, Orten und Marken);
 * ends: [m, m] an den Querstraßen der Anschlussstellen, so lang blenden ihre Enden aus (STRAND_FADE); src: der Strang
 * der Anlage, den eine Fahrbahn zeigt (von Bild zu Bild derselbe, für Prüfstände); marks: 'exit' (angesagte Ausfahrt;
 * name: ihr Schildtext), 'pin' (Zielpunkt), 'term' (Terminal), 'town' (Ortsanfang). ins: die Ansage des Navis (für
 * die Ausfahrt, die sie meint). Ohne gebogene Linie genügen Stützpunkte an den Knicken (gerade Rahmen, nur geschert).
 */
export function closeScene(trip, ahead = 2200, behind = 500, ins = null, step = STEP, farAt = ahead) {
  const s = trip.s;
  const lo = s - behind;
  const hi = s + ahead;
  const sh = trip.shears();
  const scene = { roads: [], route: [], trail: [], towns: [], waters: [], works: [], marks: [], carX: 0 };
  const lat = (sec, so, x) => {
    const l = trip.locate(sec, so, x, ORT);
    const f = sh.get(l.frame);
    return f ? l.x + f.a + f.b * (so - s) : NaN;
  };
  // Stützpunkte: mit gebogener Linie (K2) alle step Meter; ohne genügen die Knicke, denn jeder Rahmen ist gerade und
  // gegen den eigenen nur geschert: fein nur im Bogen eines Knotenpunkts (R(u)) und im Spurwechsel der Route
  const curved = !!source;
  const sample = (sec, a, b, x, pts) => {
    if (!(b > a)) return pts;
    const fn = typeof x === 'function';
    const l = sec.link;
    const c0 = l ? (l.type === 'exit' ? l.s : l.s - J.cap) : Infinity;
    const c1 = l ? (l.type === 'exit' ? l.s + J.cap : l.s) : -Infinity;
    for (let so = a, guard = 0; guard < 2000; guard++) {
      const X = lat(sec, so, fn ? x(so) : x);
      if (Number.isFinite(X)) pts.push(so - s, X);
      if (so >= b) break;
      let nx;
      if (curved) nx = so + step;
      else if (so >= c0 && so < c1) nx = Math.min(so + 6, c1);
      else if (fn) nx = so + 25;
      else nx = so < c0 ? c0 : b;
      so = Math.min(Math.max(nx, so + 0.5), b);
    }
    return pts;
  };
  // das Wasser unter den Brücken eines Abschnitts, soweit die Straße darüber in [a, b] gezeichnet ist
  const seen = new Set();
  const waters = (sec, a, b, label, road, fa = road ? road.fade : 1) => {
    for (const br of bridgesOf(sec)) {
      if (br.sc < a || br.sc > b) continue;
      const key = br.key + '@' + Math.round(br.sc);
      if (seen.has(key)) continue;
      seen.add(key);
      const reach = reachSource ? reachSource(key) : FULL_REACH;
      if (!reach) continue;
      // Fluss → Straße: x = X·cos − D·sin, s = sc + D·cos + X·sin; beide Ufer je Stützstelle (nur wo beide liegen)
      const XH = riverOutline(br, reach);
      const w = { name: br.name, key, near: [], far: [], X: [], hs: [], fade: fa * farIn(br.sc) };
      for (let i = 0; i < XH.length; i += 2) {
        const X = XH[i];
        const hs = XH[i + 1];
        const sn = br.sc - hs * br.cos + X * br.sin;
        const sf = br.sc + hs * br.cos + X * br.sin;
        const xn = lat(sec, sn, X * br.cos + hs * br.sin);
        const xf = lat(sec, sf, X * br.cos - hs * br.sin);
        if (!Number.isFinite(xn) || !Number.isFinite(xf)) continue;
        w.near.push(sn - s, xn);
        w.far.push(sf - s, xf);
        w.X.push(X);
        w.hs.push(hs);
      }
      if (w.near.length < 4) continue;
      // für das Navi, das den Fluss starr wie auf einer Karte legt (navview.js waterGround): die Brücke, wie weit die
      // Welt das Wasser zeigt, die Straße darüber und die Lage des Flusses an ihr (Kreuzung d0, l0 und je Meter längs
      // X und quer D, in der Lage der Nahansicht)
      const l0 = lat(sec, br.sc, 0);
      const lX = lat(sec, br.sc + br.sin, br.cos);
      const lD = lat(sec, br.sc + br.cos, -br.sin);
      if (Number.isFinite(l0) && Number.isFinite(lX) && Number.isFinite(lD)) {
        w.br = br;
        w.reach = reach;
        w.road = road;
        w.lin = [br.sc - s, l0, br.sin, lX - l0, br.cos, lD - l0];
      }
      scene.waters.push(w);
      if (label > 0 && br.name) {
        const X0 = lat(sec, br.sc, 0);
        if (Number.isFinite(X0)) scene.marks.push({ type: 'river', name: br.name, d: br.sc - s, X: X0, water: w, fade: w.fade * label });
      }
    }
    // Flüsse neben der Straße (bandplan.js): dasselbe Band wie in der Welt, mit den Armen so weit, wie sie reichen
    for (const bd of bandsOf(sec)) {
      if (bd.c1 < a || bd.c0 > b || seen.has(bd.key)) continue;
      seen.add(bd.key);
      const reach = bandSource ? bandSource(bd.key) : [Infinity, Infinity];
      if (!reach) continue;
      const far = RIVER_SCENE.X[RIVER_SCENE.X.length - 1];
      const ext = [Math.min(reach[0], far), Math.min(reach[1], far)];
      const C = centreline(bd, ext[0], ext[1], 25, 6);
      // beide Ufer je Punkt der Mittellinie (nur wo beide liegen), dazu für die Blende des Navis (navview.js
      // waterGround) je Punkt sein Teil (0 Arm vorn, 1 Bögen und Strecke an der Straße, 2 Arm hinten) und wie weit er
      // auf seinem Arm von der Straße weg liegt (Meter ab xC), und wie weit die Arme reichen
      const w = { name: bd.name, key: bd.key, near: [], far: [], part: [], st: [], half: bd.half, ext, fade: fa * farIn(bd.c0) };
      for (const [i, p] of C.pts.entries()) {
        const sn = p.s - p.ns * bd.half;
        const xn = lat(sec, sn, p.x - p.nx * bd.half);
        const sf = p.s + p.ns * bd.half;
        const xf = lat(sec, sf, p.x + p.nx * bd.half);
        if (!Number.isFinite(xn) || !Number.isFinite(xf)) continue;
        const part = i < C.parts[1] ? 0 : i >= C.parts[2] ? 2 : 1;
        w.near.push(sn - s, xn);
        w.far.push(sf - s, xf);
        w.part.push(part);
        w.st.push(part === 1 ? 0 : bd.sg * (p.x - bd.xC));
      }
      if (w.near.length < 4) continue;
      scene.waters.push(w);
      if (label > 0 && bd.name) {
        const so = Math.min(Math.max(s + 140, bd.s0 + 40), bd.s1 - 40);
        if (so > a && so < b) scene.marks.push({ type: 'river', name: bd.name, d: so - s, X: lat(sec, so, bd.xc), fade: w.fade * label });
      }
    }
  };
  scene.carX = lat(trip.section, s, trip.x);
  if (!Number.isFinite(scene.carX)) scene.carX = trip.x;
  // die Baustelle (setWorks): ihre Gasse, durch die auch die Route führt
  const work = worksSource ? worksSource() : null;
  const GB = { left: 0, right: 0 };
  const gasse = work ? (so) => (bauGasse(so - work.s0, GB) ? (GB.left + GB.right) / 2 : MID.ab) : null;

  // Was die Welt erst J.show vor dem nächsten Einfädelpunkt zeigt (die nächste Autobahn und alles hinter ihm,
  // trip.visible), erscheint dort auf einmal – in der Welt hinter einem Waldstück (trip.curtains). Das Navi blickt
  // darüber hinweg (Besitzer, 17.12.2026: „Straßen erscheinen und verschwinden im Navi“): Hier blendet es auf den
  // ersten SHOW_IN Metern ein, so wie die verlassene Autobahn auf ihren letzten GHOST_OUT Metern aus.
  const showFade = (sec, path) => {
    if (path !== trip.cur) return 1;
    const L = path.sections;
    for (let i = L.indexOf(sec); i >= 0; i--) {
      const c = L[i];
      if (c.kind === 'ab' && c.merge) return smooth((s - (c.merge.s - J.show)) / SHOW_IN);
      if (c.s1 <= s) break;
    }
    return 1;
  };
  // Was die Fahrt hinter dem Wagen aufräumt (trip.update: jeden Abschnitt des eigenen Wegs J.behind Meter hinter seinem
  // Ende, samt seinen Anlagen und Brücken), nimmt die Welt hinter dem Auto auf einmal weg – das Navi zeigt dort noch
  // gut 400 m. Hier blendet es auf den letzten DROP_OUT Metern davor aus.
  const dropFade = (sec, path) => (path === trip.cur ? smooth((sec.s1 + J.behind - s) / DROP_OUT) : 1);
  // Geht die verlassene Autobahn (ein Geist mit genommener Ausfahrt), nimmt die Fahrt ihre alten Abzweige mit, auch
  // wenn die noch länger bleiben dürften (trip.update) – also blenden die mit ihr aus.
  const untilOf = (g) => {
    let u = g.until;
    for (const h of trip.ghosts) if (h !== g && h.fork.taken === 'exit' && h.link.a === g.link.a) u = Math.min(u, h.until);
    return u;
  };
  // Namen der Flüsse: auf dem eigenen Weg, und auf dem eben verlassenen, bis er geht (mit ihm ausblendend). Nach einer
  // Ausfahrt blenden die Namen des neuen eigenen Wegs (vorher ein Abzweig ohne Namen) auf SHOW_IN Metern ein, statt
  // mit dem Wechsel auf einmal zu erscheinen, so wie die des verlassenen nicht auf einmal gehen.
  let curSince = -Infinity;
  for (const g of trip.ghosts) if (g.fork.taken === 'exit') curSince = Math.max(curSince, g.fork.s);
  const curLabel = smooth((s - curSince) / SHOW_IN);
  const labelOf = (role, g) => (role === 'cur' ? curLabel : role === 'ghost' && g && g.fork.taken === 'exit' ? 1 : 0);
  // was an der Stelle so (Meter der Fahrt) in die Szene kommt: am fernen Rand (farAt voraus) noch unsichtbar (FAR_IN)
  const farIn = (so) => smooth((s + farAt - so) / FAR_IN);

  // Die Autobahn (die Welt zeigt immer höchstens eine, trip.autobahnView)
  const av = trip.autobahnView();
  if (av) {
    const f = sh.get(av.frame);
    const a = Math.max(av.s0, lo);
    const b = Math.min(av.s1, hi);
    if (f && b > a) {
      const pts = [];
      // gerade im eigenen Rahmen: zwei Punkte genügen ohne Biegung, die Linie des Adapters braucht aber Stützpunkte
      const n = curved ? Math.max(1, Math.ceil((b - a) / step)) : 1;
      for (let i = 0; i <= n; i++) {
        const so = a + ((b - a) * i) / n;
        pts.push(so - s, f.a + f.b * (so - s));
      }
      let fade = 1;
      if (av.role === 'ghost') {
        const g = trip.ghosts.find((q) => q.fork && q.fork.taken === 'exit');
        if (g) fade = smooth((untilOf(g) - s) / GHOST_OUT);
      } else if (av.role === 'ahead') {
        const mg = av.secs.find((c) => c.merge);
        if (mg) fade = showFade(mg, trip.cur);
      }
      fade *= farIn(a);
      const road = { kind: 'ab', role: av.role, fade, pts };
      scene.roads.push(road);
      const avPath = av.role === 'ghost' ? null : trip.cur;
      // (die Autobahn als Geist ist immer die eben verlassene: trip.autobahnView)
      const avLabel = av.role === 'ghost' ? 1 : curLabel;
      for (const c of av.secs) if (c.kind === 'ab') waters(c, a, b, avLabel, road, fade * dropFade(c, avPath));
      // Die Baustelle (Besitzer, 16.12.2026: „Bitte zeichne auch die Baustellen im Navi ein“): die gesperrten Spuren
      // vom Rand der Fahrbahn bis an die Gasse, links und – wo sie nach links schwenkt – rechts, so wie die Baken in
      // der Welt stehen (world/baustelle-plan.js), und ihr Zeichen dort, wo die Verengung beginnt
      if (work && av.role !== 'ghost') {
        const w = { key: 'w' + Math.round(work.s0), s0: work.s0 - s, u: [], left: [], gl: [], gr: [], right: [] };
        for (const c of av.secs) {
          if (c.kind !== 'ab') continue;
          const u0 = Math.max(c.s0, a, work.s0) - work.s0;
          const u1 = Math.min(c.s1, b, work.s0 + BAU_LEN) - work.s0;
          if (!(u1 > u0)) continue;
          for (let u = Math.ceil(u0 / WORKS_STEP) * WORKS_STEP; ; u = Math.min(u + WORKS_STEP, u1)) {
            const so = work.s0 + u;
            if (bauGasse(u, GB)) {
              const q = [lat(c, so, BAU.edge), lat(c, so, GB.left), lat(c, so, GB.right), lat(c, so, BAU.roadRight)];
              if (q.every(Number.isFinite) && !(w.u.length && u <= w.u[w.u.length - 1])) {
                w.u.push(u);
                w.left.push(so - s, q[0]);
                w.gl.push(so - s, q[1]);
                w.gr.push(so - s, q[2]);
                w.right.push(so - s, q[3]);
              }
            }
            if (u >= u1) break;
          }
        }
        w.fade = fade * farIn(work.s0);
        if (w.u.length >= 2) scene.works.push(w);
        const c0 = av.secs.find((c) => c.kind === 'ab' && work.s0 >= c.s0 && work.s0 < c.s1);
        if (c0 && work.s0 >= lo && work.s0 <= hi) {
          const X = lat(c0, work.s0, MID.ab);
          if (Number.isFinite(X)) scene.marks.push({ type: 'bau', key: w.key, d: work.s0 - s, X, fade: fade * farIn(work.s0) });
        }
      }
      // Anlagen der Anschlussstellen (anschlussplan.js): Querstraße bzw. kreuzende Autobahn und die Rampen der
      // Gegenrichtung, genau die Stränge, die die Welt baut, im Rahmen der Autobahn (quer zur Fahrt: ohne Linien)
      for (const c of av.secs) {
        const fc0 = fade * dropFade(c, avPath);
        for (const an of anschluesseOf([c], a, b)) {
          if (an.sc < av.s0 || an.sc > av.s1) continue;
          const fc = fc0 * farIn(an.s0);
          for (const st of an.navi) {
            const q = [];
            for (const p of st.pts) if (p[0] >= lo - 200 && p[0] <= hi + 200) q.push(p[0] - s, p[1] + f.a + f.b * (p[0] - s));
            if (q.length < 4) continue;
            const rs = { kind: st.kind, role: av.role, fade: fc, pts: q, noLines: true, over: st.over, src: st };
            // Die Querstraße (bzw. kreuzende Autobahn) endet links und rechts der Anlage im Feld, so weit, wie die
            // Welt sie baut (anschlussplan.js xLeft, xRight). Im Navi lief sie dort mit runder Kappe aus wie
            // abgeschnitten (Besitzer, 17.12.2026, am Frankfurter Kreuz: „Die Brücke endet im Nichts“); jetzt blendet
            // sie auf ihren letzten Metern weich aus wie das Wasser an den Brücken (Besitzer, 17.12.2026: „An der
            // Brücke, weich auslaufend“). ends: so lang (m längs des Strangs) ist die Blende am Anfang und am Ende.
            if (st.over) {
              const x0 = st.pts[0][1];
              const x1 = st.pts[st.pts.length - 1][1];
              rs.ends = [Math.min(STRAND_FADE.len, STRAND_FADE.part * Math.abs(x0)), Math.min(STRAND_FADE.len, STRAND_FADE.part * Math.abs(x1))];
            }
            scene.roads.push(rs);
          }
        }
      }
    }
  }

  // Alles abseits der Autobahn auf allen sichtbaren Wegen
  const ghostOf = new Map(trip.ghosts.map((g) => [g.path, g]));
  for (const { path, role } of trip.paths()) {
    const own = role === 'cur';
    const end = own ? path.s1 : trip.drawnEnd(path);
    const g = ghostOf.get(path);
    const fadeP = g ? smooth((untilOf(g) - s) / GHOST_OUT) : 1;
    const label = labelOf(role, g);
    for (const sec of path.sections) {
      if (sec.kind === 'ab') continue;
      const a = Math.max(sec.s0, lo);
      const b = Math.min(sec.s1, hi, end);
      if (!(b > a) || !trip.visible(sec, path)) continue;
      const fade = fadeP * showFade(sec, path) * dropFade(sec, path) * farIn(sec.s0);
      const pts = sample(sec, a, b, MID[sec.profile], []);
      const road = pts.length >= 4 ? { kind: sec.profile, role, fade, pts, sec } : null;
      if (road) scene.roads.push(road);
      waters(sec, a, b, label, road, fade);
      if (sec.kind === 'stadt' && sec.place >= 0) {
        const town = { place: sec.place, sec, role, fade, pts: pts.slice(), streets: [], square: null, river: null };
        // der Fluss nur, wo auch die Straße des Orts über ihn gezeichnet ist
        const rv = riverOfSec(sec, places);
        if (rv && sec.s0 + rv.u > a && sec.s0 + rv.u < b) {
          const R = { name: rv.name, near: [], far: [], X: [], hs: [], fade };
          for (const X of RIVER_SCENE.X) {
            riverAt(rv, X, -rv.half, RP);
            const un = RP[1];
            const xn = lat(sec, sec.s0 + un, RP[0]);
            riverAt(rv, X, rv.half, RP);
            const xf = lat(sec, sec.s0 + RP[1], RP[0]);
            if (!Number.isFinite(xn) || !Number.isFinite(xf)) continue;
            R.near.push(sec.s0 + un - s, xn);
            R.far.push(sec.s0 + RP[1] - s, xf);
            R.X.push(X);
            R.hs.push(rv.half);
          }
          town.river = R;
          riverAt(rv, RIVER_SCENE.label, 0, RP);
          if (label > 0) scene.marks.push({ type: 'river', name: rv.name, d: sec.s0 + RP[1] - s, X: lat(sec, sec.s0 + RP[1], RP[0]), water: R, fade: fade * label });
        }
        // Straßen und Platz aus dem Stadtbaukasten (über setTownLayout), in die Lage der Nahansicht umgerechnet
        const L = townLayout(trip, sec);
        if (L) {
          for (const st of L.streets || []) {
            const q = [];
            for (let i = 0; i + 1 < st.pts.length; i += 2) {
              const X = lat(sec, st.pts[i], st.pts[i + 1]);
              if (Number.isFinite(X)) q.push(st.pts[i] - s, X);
            }
            if (q.length >= 4) town.streets.push({ pts: q, w: st.w || 6 });
          }
          // der Platz nur, wo auch die Straße des Orts gezeichnet ist (ein Zweig reicht erst bis trip.drawnEnd)
          if (L.square && L.square.s >= a && L.square.s <= b) town.square = { d: L.square.s - s, X: lat(sec, L.square.s, L.square.x), r: L.square.r || 12 };
        }
        scene.towns.push(town);
      }
    }
  }

  // Route: eigener Weg, an einer geplanten Ausfahrt in ihren Zweig, bis zum Zielpunkt, zum Rand oder so weit, wie die
  // Welt den Weg schon zeigt (trip.visible); dahinter der gefahrene Weg
  const exitFork = (f) => f && !f.taken && (f.forced || trip.planFor(f) === 'exit');
  const cf = trip.cur.fork;
  if (cf && cf.sec && lo < cf.s) {
    // gerade abgefahren: der gefahrene Weg beginnt noch auf der Autobahn (auf dem Verzögerungsstreifen)
    sample(cf.sec, Math.max(cf.sec.s0, lo), cf.s, (so) => J.L0 * smooth((so - (cf.s - J.decel - 150)) / (J.decel + 150)), scene.trail);
  }
  let path = trip.cur;
  let from = lo;
  let open = null; // Autobahn, die über das Ende des bekannten Wegs hinaus geradeaus weitergeht
  for (let guard = 0; guard < 4 && path; guard++) {
    const own = path === trip.cur;
    const end = own ? path.s1 : trip.drawnEnd(path);
    let next = null;
    let stop = false;
    for (const sec of path.sections) {
      if (sec.s1 <= from) continue;
      if (sec.s0 >= end || !trip.visible(sec, path)) {
        stop = true;
        break;
      }
      let a = Math.max(sec.s0, from);
      let b = Math.min(sec.s1, hi, end);
      const f = sec.fork;
      // die Route endet am Zielpunkt – ohne Ziel am Halt des Ladestopps
      const target = (sec.kind === 'stadt' && sec.place === trip.target && trip.target >= 0 && sec.spotS !== undefined && !sec.spotDone) ||
        (sec.kind === 'park' && sec.park === trip.stop && trip.target < 0 && sec.spotS !== undefined && !sec.spotDone);
      if (target) b = Math.min(b, sec.spotS);
      if (b > a) {
        let x = MID[sec.profile];
        // (durch die Gasse einer Baustelle)
        const zoned = gasse && sec.kind === 'ab' && sec.s1 > work.s0 && sec.s0 < work.s0 + BAU_LEN;
        if (sec.kind === 'ab' && exitFork(f)) {
          // vor der geplanten Ausfahrt nach rechts auf den Verzögerungsstreifen (die Spur, die abgeht); liegt davor noch
          // eine Baustelle, erst hinter ihr (an ihrem Ende ist die Gasse wieder die ganze Fahrbahn: kein Sprung)
          const zEnd = work ? work.s0 + BAU_LEN : -Infinity;
          const t0 = Math.max(f.s - J.decel - 150, zoned ? zEnd : -Infinity);
          const xe = (so) => J.L0 * smooth((so - t0) / Math.max(f.s - t0, 1));
          x = zoned ? (so) => (so < zEnd ? gasse(so) : xe(so)) : xe;
        } else if (zoned) x = gasse;
        if (a < s) {
          sample(sec, a, Math.min(b, s), x, scene.trail);
          a = Math.min(b, s);
        }
        if (b > a) sample(sec, a, b, x, scene.route);
      }
      if ((target && sec.spotS <= hi) || sec.s1 >= hi) {
        stop = true;
        break;
      }
      if (exitFork(f)) {
        if (f.branch) {
          next = f.branch;
          from = f.s;
        } else stop = true;
        break;
      }
    }
    if (!next) {
      if (!stop && own && path.frontier && path.frontier.t === 'fork' && !exitFork(path.frontier.fork)) open = path.frontier.fork.sec;
      break;
    }
    path = next;
  }
  if (open && open.s1 < hi) {
    // geradeaus weiter auf derselben Autobahn (gleicher Rahmen), auch wenn die Fahrt sie noch nicht angelegt hat
    const f = sh.get(open.frame);
    if (f) for (let so = open.s1, i = 0; so < hi; i++) {
      so = Math.min(curved ? open.s1 + (i + 1) * step : hi, hi);
      scene.route.push(so - s, f.a + f.b * (so - s));
    }
  }

  // Marken: angesagte Ausfahrt (am Ende der Sperrfläche, wo Rampe und Autobahn auseinandergehen), Zielpunkt,
  // Terminal, Ortsnamen am Ortsanfang
  const fork = ins && ins.fork ? ins.fork : null;
  if (fork && fork.branch && !fork.taken) {
    const ramp = fork.branch.sections[0];
    const so = fork.s + J.gore;
    if (so < hi && so > lo) scene.marks.push({ type: 'exit', d: so - s, X: lat(ramp, so, MID.rampe), name: ins.head, fade: farIn(so) });
  }
  for (const { path: p, role } of trip.paths()) {
    // auf einem verlassenen Weg (Geist) nur noch die Zeichen am Straßenrand und der Ortsname, mit ihm ausblendend: Er
    // war eben noch der eigene Weg oder ein Abzweig mit ihnen
    const g = role === 'ghost' ? ghostOf.get(p) : null;
    const fadeP = g ? smooth((untilOf(g) - s) / GHOST_OUT) : 1;
    if (!(fadeP > 0)) continue;
    const end = role === 'cur' ? p.s1 : trip.drawnEnd(p);
    for (const sec of p.sections) {
      if (sec.s0 > hi || sec.s1 < lo || sec.s0 > end) continue;
      // Zeichen am Straßenrand nur, wo auch die Straße gezeichnet ist (wie der Platz eines Orts)
      let vis = null;
      const drawn = (so) => so >= Math.max(sec.s0, lo) && so <= Math.min(sec.s1, hi, end) && (vis ??= trip.visible(sec, p));
      const town = sec.kind === 'stadt' && sec.place >= 0;
      const L = town ? townLayout(trip, sec) : null;
      const pin = !g && town && sec.place === trip.target && trip.target >= 0 && sec.spotS !== undefined && !sec.spotDone && sec.spotS >= lo && sec.spotS <= hi;
      if (pin) {
        const sp = L && L.fountain ? L.fountain : { s: sec.spotS, x: MID.stadt };
        scene.marks.push({ type: 'pin', key: 'p' + sec.id, d: sp.s - s, X: lat(sec, sp.s, sp.x), place: sec.place, layout: L, fade: farIn(sp.s) });
      }
      const stop = !g && sec.kind === 'park' && sec.park === trip.stop && sec.spotS !== undefined && !sec.spotDone && sec.spotS >= lo && sec.spotS <= hi;
      if (stop) scene.marks.push({ type: 'park', key: 'h' + sec.id, park: sec.park, d: sec.spotS - s, X: lat(sec, sec.spotS, MID.stadt), fade: farIn(sec.spotS) });
      // der Halt an der geplanten Ladesäule eines Orts (trip.post)
      const post = !g && town && trip.post >= 0 && sec.place === trip.post && sec.postS !== undefined && !sec.postDone && sec.postS >= lo && sec.postS <= hi;
      if (post) scene.marks.push({ type: 'park', key: 'h' + sec.id, park: -1, d: sec.postS - s, X: lat(sec, sec.postS, MID.stadt), fade: farIn(sec.postS) });
      // Zeichen am Straßenrand (Besitzer, 16.12.2026: „Ich hätte gerne jeden Brunnen, jede Ladesäule und jeden
      // Kaugummiautomaten im Navi“): jedes dort, wo die Welt es baut; Xr: die Mitte der Straße daneben (auf ihrer
      // anderen Seite steht das Zeichen nie), key: bleibt von Bild zu Bild derselbe
      const side = (type, so, x, key, more) => scene.marks.push({ type, d: so - s, X: lat(sec, so, x), Xr: lat(sec, so, MID[sec.profile]), key, fade: fadeP * showFade(sec, p) * dropFade(sec, p) * farIn(so), ...more });
      // nur der Brunnen, an dem BrunnenTV möglich ist (Besitzer, 17.12.2026: „Es sollten nur Brunnen ins Navi kommen,
      // wo Brunnen TV möglich ist“): der Hauptbrunnen auf der Insel des Straßenbaus (plan.js squareOf), neben dem der
      // Wagen für die Folge hält – am Ziel wie unterwegs (Game.wayOffer). Die Nebenbrunnen der kleinen Plätze und der
      // Brunnen des Startorts (dort gibt es keine Insel und keine Folge) bleiben weg, und nach der Folge einer
      // Durchfahrt auch ihr Brunnen (setEpisodeDone). Am Hauptbrunnen des Ziels steckt stattdessen die Fahne.
      // Auf einem verlassenen Zweig ist dort keine Folge mehr möglich: sein Brunnen blendet gleich ab der Gabelung aus.
      // Am eben erreichten Ziel (trip.arrivedSec) bleibt er weg, solange die Ankunft läuft: Dort rollt der Wagen nach
      // der Fahne noch an den Brunnen und hält, die Folge beginnt (Audit 10, Befund N1: Auf diesen letzten 2 m stand
      // sonst das Brunnenzeichen, bis die Folge es nahm). Fahne und Zeichen kommen und gehen über die Zeit
      // (navview.js settle), auch wenn ein Gebot das Ziel wechselt.
      if (town && !pin && sec !== trip.arrivedSec) {
        const sq = squareOf(sec);
        const gone = g ? smooth((g.from + GHOST_OUT - s) / GHOST_OUT) : 1;
        if (sq && gone > 0 && drawn(sq.s) && !(doneSource && doneSource(sec))) side('brunnen', sq.s, sq.x, 'b' + sec.id, { fade: gone * fadeP * showFade(sec, p) * dropFade(sec, p) * farIn(sq.s) });
      }
      // jede Ladesäule: der Ladepark eines Orts, am Start und hinter den Ausfahrten und an den Rasthöfen der
      // Landstraße (charge.js chargeOf), mit der Mitte des Parks hinter dem Gehweg; am geplanten Halt der grüne Kreis
      const c = town || sec.kind === 'park' ? chargeOf(sec) : null;
      if (c && !stop && !post && drawn(sec.s0 + c.u)) side('lade', sec.s0 + c.u, LADE_X, 'l' + sec.id, { park: sec.kind === 'park' ? sec.park : -1 });
      // der Kaugummiautomat eines Orts (world/xxl/kaugummi.js) an seinem Pfosten rechts der Straße
      if (town) {
        const a = automatOf(sec);
        if (a && drawn(a.s)) side('kaugummi', a.s, a.x, 'k' + sec.id);
      }
      if (!g && sec.kind === 'term' && !sec.arrival && sec.spotS !== undefined && sec.spotS >= lo && sec.spotS <= hi) {
        scene.marks.push({ type: 'term', transit: sec.transit, d: sec.spotS - s, X: lat(sec, sec.spotS, MID.stadt), fade: farIn(sec.spotS) });
      }
      if (sec.kind === 'stadt' && sec.place >= 0 && sec.s0 >= lo && sec.s0 <= hi) {
        scene.marks.push({ type: 'town', place: sec.place, d: sec.s0 - s, X: lat(sec, sec.s0, MID.stadt), d1: sec.s1 - s, fade: fadeP * showFade(sec, p) * dropFade(sec, p) * farIn(sec.s0) });
      }
    }
  }
  scene.route = easeSteps(scene.route);
  scene.trail = easeSteps(scene.trail);
  return scene;
}

/**
 * Stufen einer Linie [d, X, …] glätten: Wo zwei Abschnitte aneinanderstoßen, beginnt der nächste an derselben Stelle d
 * oft seitlich versetzt (Mitte eines anderen Querschnitts, das Ende der Auffahrt neben dem Beschleunigungsstreifen).
 * Die Route sprang dort quer und bekam Zacken; jetzt läuft sie von der alten Lage weich in die neue – um bis zu 3 m
 * auf wenigen Metern, nach einer Auffahrt über den ganzen Beschleunigungsstreifen wie das Auto selbst. Doppelte Punkte
 * fallen weg. Liefert eine neue Linie (oder dieselbe, wenn sie keine Stufe hat).
 */
export function easeSteps(pts) {
  const n = pts.length / 2;
  const steps = [];
  let dups = 0;
  for (let k = 1; k < n; k++) {
    if (pts[k * 2] - pts[k * 2 - 2] > 0.05) continue;
    const dx = pts[k * 2 + 1] - pts[k * 2 - 1];
    if (Math.abs(dx) > 0.02) steps.push({ k, d: pts[k * 2], dx, span: Math.abs(dx) > 3 ? J.accel : Math.min(Math.max(Math.abs(dx) * 20, 8), 60) });
    else dups++;
  }
  if (!steps.length && !dups) return pts;
  // ohne den Punkt vor jeder Stufe und ohne Doppelte: die Linie liegt dann ganz in der neuen Lage
  const base = [];
  for (let k = 0; k < n; k++) {
    if (k + 1 < n && pts[k * 2 + 2] - pts[k * 2] <= 0.05) continue;
    base.push(pts[k * 2], pts[k * 2 + 1]);
  }
  if (!steps.length) return base;
  const xOn = (d) => {
    for (let i = 2; i < base.length; i += 2) {
      if (base[i] >= d) {
        const t = (d - base[i - 2]) / (base[i] - base[i - 2] || 1);
        return base[i - 1] + (base[i + 1] - base[i - 1]) * t;
      }
    }
    return NaN;
  };
  // Stützpunkte im Übergang, damit er auch auf langen geraden Stücken weich bleibt
  const extra = [];
  for (const st of steps) {
    for (let i = 1; i <= 8; i++) {
      const d = st.d + (st.span * i) / 8;
      const X = xOn(d);
      if (Number.isFinite(X)) extra.push([d, X]);
    }
  }
  extra.sort((a, b) => a[0] - b[0]);
  const out = [];
  const add = (d, X) => {
    if (out.length && d - out[out.length - 2] <= 0.05) return;
    let c = 0;
    for (const st of steps) if (d >= st.d && d < st.d + st.span) c -= st.dx * (1 - smooth((d - st.d) / st.span));
    out.push(d, X + c);
  };
  // beide der Reihe nach, an derselben Stelle zuerst der Punkt der Linie
  let e = 0;
  for (let i = 0; i < base.length; i += 2) {
    while (e < extra.length && extra[e][0] < base[i]) add(extra[e][0], extra[e++][1]);
    add(base[i], base[i + 1]);
  }
  for (; e < extra.length; e++) add(extra[e][0], extra[e][1]);
  return out;
}

const smooth = (t) => {
  const u = Math.min(Math.max(t, 0), 1);
  return u * u * (3 - 2 * u);
};
