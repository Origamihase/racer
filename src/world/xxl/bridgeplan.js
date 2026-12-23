// Bauplan der Brücken der XXL-Welt, rein rechnerisch (auch unter Node): wo map/crossings.js sectionWater eine Brücke
// in einen Abschnitt legt, steht sie in der Welt (xxl/bridges.js baut sie). Hier stehen nur die Maße, die mehrere
// brauchen – der Straßenbau (roadkit.js: kein Bankett auf der Brücke, dort liegen die Kappen), die Autobahn (road.js:
// dasselbe im Shader), der Bewuchs und die Szenerie (nichts im Wasser) und das Navi (map/roadahead.js).
//
// Lage: Der Fluss kreuzt die Straße bei sc (Meter der Fahrt) unter dem Winkel ang gegen die Senkrechte (+ = sein
// rechtes Ende liegt voraus). Flusskoordinaten: X längs des Flusses (bei der Straße 0, + nach rechts), D quer zu ihm
// (+ voraus). Ein Punkt x (seitlich wie die Straße) bei s hat D = (s − sc)·cos − x·sin, X = (x + D·sin) / cos.
//
// Querschnitt quer zum Fluss (D): Wasser bis half, die Böschung steigt bis half + bank auf die Höhe des Bodens. Die
// Brücke liegt auf zwei Widerlagern in der Böschung (D = ±abut), dahinter hält je Seite eine Flügelwand längs der
// Straße die Erde bis wing. Die Kappen (erhöhte Ränder aus Beton mit Geländer) liegen über die ganze Länge [c0, c1],
// senkrecht zur Straße abgeschnitten: so weit, dass sie überall seitlich bis xMax über das Loch im Boden reichen.
//
// Aue: Hinter der Böschung liegt das Land am Fluss tiefer als die Straße (AUE.y) und steigt über AUE.w sanft zum Boden
// an; die Straße läuft auf einem Damm darüber (bridges.js: Dammböschungen längs der Straße bis e0, e1). So sieht man
// über die Kante aufs Wasser (von der Landstraße schon vor der Brücke, an der Autobahn verdeckt es die Planke), und der
// Fluss liegt als freier Streifen ohne Bäume im Land.
import { sectionWater, BRIDGE } from '../../map/crossings.js';

/**
 * Maße (Meter). cap: Breite der Kappe neben dem Asphalt (Landstraße), capAb: an der Autobahn · capH: ihre Höhe über
 * der Fahrbahn · abut: Widerlager bei half + abut · bank · wing: Ende der Flügelwand hinter der Böschung · xMax: so weit
 * reicht der Querschnitt höchstens seitlich (für die Länge der Kappen: Autobahn bis zur Gegenfahrbahn) · deck: Höhe
 * des Überbaus je Klasse · span: Abstand der Pfeiler etwa · pier: Dicke der Pfeiler längs der Straße.
 */
export const DECK = {
  cap: 2.1,
  capAb: 2.7,
  capH: 0.2,
  abut: BRIDGE.bank * 0.42,
  wing: BRIDGE.bank + 1.6,
  xMax: { ab: 34, other: 17 },
  deck: [2.1, 1.65, 1.25],
  span: [52, 40, 30],
  pier: 1.7,
};

/** Aue je Klasse (Strom, Fluss, kleiner Fluss; Seen wie kleine Flüsse): y Tiefe unter der Straße, w Breite (Meter). */
export const AUE = { y: [2.1, 1.8, 1.5], w: [70, 50, 34] };

const cache = new WeakMap();

/**
 * Die Brücken des Abschnitts sec im Bauplan: [{ w (der Eintrag aus sectionWater), sc, cos, sin, tan, half, drop, bank,
 * abut, wing, aueY, aue, edge (Rand der Senke quer zum Fluss), c0, c1 (Kappen, Meter der Fahrt), e0, e1 (Damm), key }],
 * nach Lage geordnet. Ortsdurchfahrten haben keine (die Flussorte bauen ihren Fluss selbst, kit/river.js).
 */
export function bridgesOf(sec) {
  let out = cache.get(sec);
  if (out) return out;
  out = [];
  const base = sec.orig || sec;
  for (const w of sectionWater(base)) {
    const cos = Math.cos(w.ang);
    const sin = Math.sin(w.ang);
    const tan = sin / cos;
    const half = w.half;
    const wing = half + DECK.wing;
    const xMax = sec.kind === 'ab' ? DECK.xMax.ab : DECK.xMax.other;
    const L = wing / cos + xMax * Math.abs(tan);
    const k = Math.min(w.cls, 2);
    const edge = half + BRIDGE.bank + AUE.w[k];
    const E = edge / cos + xMax * Math.abs(tan);
    const sc = base.s0 + w.s;
    out.push({
      w, sc, cos, sin, tan, half, drop: w.drop, bank: BRIDGE.bank, abut: half + DECK.abut, wing,
      aueY: AUE.y[k], aue: AUE.w[k], edge,
      c0: sc - L, c1: sc + L, e0: sc - E, e1: sc + E, cls: w.cls, name: w.name, key: w.key, kind: sec.kind,
    });
  }
  cache.set(sec, out);
  return out;
}

/** Die Stücke [c0, c1] (Meter der Fahrt), auf denen der Abschnitt sec über Brücken führt (dort kein Bankett). */
export function bridgeCuts(sec) {
  return bridgesOf(sec).map((b) => [b.c0, b.c1]);
}

/** D (quer zum Fluss) des Punkts x, s an der Brücke b. */
export const acrossOf = (b, x, s) => (s - b.sc) * b.cos - x * b.sin;

/** Liegt der Punkt x, s (Rahmen des Abschnitts) mit Radius r im Wasser, in Böschung oder Aue einer Brücke aus list? */
export function inWater(list, x, s, r = 0) {
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (s < b.c0 - 2500 || s > b.c1 + 2500) continue;
    if (Math.abs(acrossOf(b, x, s)) < b.edge + r) return true;
  }
  return false;
}

/**
 * Höhe des Geländes im Querschnitt an der Stelle D: Wasserspiegel, Böschung, Aue (b.aue, wenn es eine gibt), Boden
 * (ohne Brücke).
 */
export function terrainAt(b, D, ground = -0.02) {
  const a = Math.abs(D);
  if (a <= b.half) return -b.drop;
  const aue = b.aue || 0;
  const top = aue ? -b.aueY : ground;
  if (a < b.half + b.bank) {
    const t = (a - b.half) / b.bank;
    // leicht gewölbt: unten flacher (Steinschüttung), oben steiler in die Aue bzw. den Boden
    return -b.drop + (top + b.drop) * (t * 0.55 + t * t * 0.45);
  }
  if (a >= b.half + b.bank + aue) return ground;
  // Aue: unten eben, zum Rand sanft hinauf
  const u = (a - b.half - b.bank) / aue;
  return top + (ground - top) * u * u * (3 - 2 * u);
}

/** Das Ufer des Flusses b, wie es sich im Wasser spiegelt (kit/river.js mitUfer): halbe Breite, Höhe der Böschung, Steigung. */
export const uferVon = (b) => [b.half, b.drop - (b.aue ? b.aueY : 0), (b.drop - (b.aue ? b.aueY : 0)) / b.bank];

/**
 * Stützstellen des Querschnitts als Anteile von half … edge (0 = Ufer, 1 = Rand der Senke): die Böschung dicht, die
 * Aue weiter (die Netze der Ufer und Enden, bridges.js).
 */
export function profileOf(b) {
  const span = b.edge - b.half;
  const f = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((t) => (t * b.bank) / span);
  if (b.aue) for (const u of [0.2, 0.4, 0.6, 0.8, 1]) f.push((b.bank + u * b.aue) / span);
  return f;
}

/**
 * Ende des Wassers einer Seite, das an der Stützstelle Xe (Meter längs des Flusses ab der Straße) endet, weil dort eine
 * fremde Straße liegt (bridges.js setReach): Das Bett läuft davor rund zu wie das Ende eines Altarms. capX: so weit
 * reichen die Kappen der Brücke (dahinter erst darf es zulaufen). { Xs, len, Bx, a }: ab Xs wird das Wasser schmaler,
 * bei X = Xs + x hat es noch die halbe Breite half·√(1 − (x / a)²) und ist bei Xs + a zu (a = len − Bx); die
 * Oberkante der Böschung läuft auf einer Ellipse bis Xe = Xs + len. Dieselbe Rechnung für die Welt (bridges.js) und
 * das Navi (map/roadahead.js): Was die Nahansicht als Ende des Flusses zeigt, ist das Ende in der Welt.
 */
export function waterEnd(b, Xe, capX) {
  const hb = b.edge;
  const Xs = Math.min(Math.max(capX, Xe - 1.2 * hb), Xe - 20);
  const len = Xe - Xs;
  const Bx = Math.min(hb - b.half, len / 2);
  return { Xs, len, Bx, a: len - Bx };
}

/** Stützstellen des Wassers einer Brücke längs des Flusses je Seite (Meter von der Straße): an ihnen endet es, wenn es muss. */
export const STATIONS = [0, 34, 70, 110, 160, 230, 320, 440, 600, 800, 1050, 1300, BRIDGE.reach];

/**
 * Bis zu welcher Stützstelle (Index in STATIONS) das Wasser einer Seite reicht, wenn es höchstens m Meter weit darf: die
 * letzte davor, mindestens aber die erste unter den Kappen der Brücke hervor (capX). So enden Welt (bridges.js update)
 * und Navi (navview.js waterGround) es vor einer fremden Straße.
 */
export function stationOf(m, capX) {
  const nMin = Math.max(1, STATIONS.findIndex((v) => v >= capX));
  let n = 1;
  for (let i = 1; i < STATIONS.length; i++) if (STATIONS[i] <= m) n = i;
  return Math.max(n, nMin);
}
