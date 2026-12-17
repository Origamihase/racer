// Wo ein Stream beginnt. Der Besitzer am 24.11.2026: „Jeder Stream sollte an einem anderen Ort starten.“ und am
// 07.12.2026: „Ist es möglich, dass jede Stadt mit ihrer Tankstelle ein Startpunkt sein kann? Dies würde das Spiel
// abwechslungsreicher machen.“ (Tankstelle: beim Tesla die Ladesäule des Orts.)
//
// Gewählt: zufällig, im Titel änderbar; und (07.12.2026) „Der Standort sollte bereits vorher besucht worden sein“.
//
// Der erste Stream beginnt wie seit jeher am Supercharger in Erlensee. Jeder weitere beginnt in einem zufällig
// gezogenen Ort, den ein früherer Stream schon erreicht hat (ein Herz auf der großen Karte, save.visits) – oder wieder
// in Erlensee –, sofern von dort ein Stream laufen kann (startbar); nie zweimal hintereinander im selben und erst wieder
// in einem schon gezogenen, wenn alle anderen dran waren. Mit jedem erreichten Ziel kommt so ein Startort dazu. Der gezogene steht
// schon vor dem Losfahren fest (save.startNext): Der Titel zeigt den Wagen in dessen Ladepark und nennt ihn, und auf
// der großen Karte lässt sich aus dem Titel heraus ein anderer wählen (chooseStart). Welche schon dran waren, steht im
// Spielstand (save.startsUsed), der letzte in save.start.
//
// Kennung eines Startorts ist der Schlüssel seines Orts (places[i].key). Ältere Spielstände nannten den Knoten
// ('AS Bad Vilbel'): startPlace versteht beides. Dort steht der Ladepark der Startszene (world/xxl/charge.js chargeOf),
// von dort misst das Navi das erste Gebot, dort beginnt die Route im Abspann.
// Rein rechnerisch (ohne Grafik, auch für die Node-Tests: tools/startorte-test.mjs fährt aus jedem los).
import { nodes, places, routeFrom, stateOfNode } from '../map/graph.js';

export const FIRST_START = 'Erlensee';

/**
 * Wann ein Ort Startort sein kann: Der Stream lebt von Geboten auf Orte in der Nähe, die das Navi über Straßen
 * erreicht – die erste Runde bietet nur auf solche (navi.js OPENING), und die ersten Etappen sollen kurz sein (ETAPPEN).
 * Auf einer Insel ohne Straße hinüber (Sylt, Helgoland, Malta, Mallorca, Teneriffa), in Großbritannien und Irland, in
 * Japan oder Jordanien müsste nach wenigen Orten jedes Gebot übersetzen oder fliegen (das dürfen Gebote seit dem
 * 17.12.2026, aber nicht schon in den ersten Minuten). Startort ist deshalb ein Ort, von dem aus mindestens near.n
 * andere Orte in near.min Minuten Fahrt (Tempo des Navis) und insgesamt mindestens net andere über Straßen erreichbar
 * sind.
 */
export const STARTBAR = { near: { n: 3, min: 20 }, net: 20 };

const memo = new Map();
/** Kann ein Stream im Ort i (Index in places) beginnen? (Eine Routensuche über die Karte, je Ort einmal gerechnet.) */
export function startbar(i) {
  if (memo.has(i)) return memo.get(i);
  const p = places[i];
  let ok = false;
  if (p && p.node >= 0) {
    const D = routeFrom(stateOfNode(p.node), true);
    let net = 0;
    let near = 0;
    for (const q of places) {
      if (q.i === i) continue;
      const secs = D.toPlace(q.i).secs;
      if (!isFinite(secs)) continue;
      net++;
      if (secs <= STARTBAR.near.min * 60) near++;
    }
    ok = near >= STARTBAR.near.n && net >= STARTBAR.net;
  }
  memo.set(i, ok);
  return ok;
}

/** Alle Startorte (Kennungen), Erlensee zuerst, dann nach Namen (für Tests und Übersichten: rechnet jeden Ort). */
export function startList() {
  const ok = places.filter((p) => startbar(p.i)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  return [FIRST_START, ...ok.map((p) => p.key).filter((k) => k !== FIRST_START)];
}

const byKey = new Map(places.map((p) => [p.key, p.i]));
/** Der Ort (Index in places) eines Startorts (Schlüssel des Orts oder, aus älteren Spielständen, Kennung des Knotens), oder −1. */
export function startPlace(id) {
  if (typeof id !== 'string') return -1;
  if (byKey.has(id)) return byKey.get(id);
  const n = nodes.find((q) => q.id === id);
  return n && n.places.length ? n.places[0].place : -1;
}

/** Kennung (Schlüssel des Orts) eines Startorts, wie sie die Liste führt, oder null, wenn er keiner sein kann. */
export function startKey(id) {
  const i = startPlace(id);
  return i >= 0 && startbar(i) ? places[i].key : null;
}

/** Knoten (Index in nodes) eines Startorts; −1, wenn es ihn nicht gibt. */
export function startNode(id) {
  const i = startPlace(id);
  return i >= 0 ? places[i].node : -1;
}

/** Name des Orts, in dem ein Stream ab diesem Startort beginnt (wie auf der Ortstafel). */
export function startName(id) {
  const i = startPlace(id);
  return i >= 0 ? places[i].name : String(id);
}

/** Schon besucht (visits: Spielstand, Schlüssel des Orts → Besuche) oder Erlensee: Dort darf ein Stream beginnen. */
export function besucht(visits, key) {
  return key === FIRST_START || !!(visits && visits[key] > 0);
}

/**
 * Den Startort des nächsten Streams ziehen (rnd: Zufall 0…1): der erste Stream in Erlensee, danach ein schon besuchter
 * Ort (visits) oder Erlensee, der in dieser Runde noch nicht dran war (used), nie der letzte (last), solange es einen
 * anderen gibt. Sind alle dran gewesen, beginnt eine neue Runde.
 */
export function drawStart(last, used, rnd = Math.random, visits = {}) {
  const lastKey = startKey(last);
  if (!lastKey && !(used && used.length)) return FIRST_START;
  const done = new Set((used || []).map(startKey).filter(Boolean));
  // (gezogen wird aus den besuchten Orten; wer nicht Startort sein kann, fällt beim Ziehen heraus – so braucht der
  // Titel nur wenige Routensuchen)
  for (const round of [done, new Set()]) {
    const pool = places.filter((p) => !round.has(p.key) && p.key !== lastKey && besucht(visits, p.key));
    while (pool.length) {
      const j = Math.min(pool.length - 1, Math.floor(rnd() * pool.length));
      if (startbar(pool[j].i)) return pool[j].key;
      pool.splice(j, 1);
    }
  }
  // nur der letzte kommt in Frage (noch kein anderes Ziel erreicht): dann eben wieder dort
  return lastKey || FIRST_START;
}

/**
 * Der Startort des nächsten Streams laut Spielstand: der schon gezogene bzw. gewählte (save.startNext), sonst wird er
 * jetzt gezogen und gemerkt (der Titel und das Losfahren sehen denselben). Liefert seine Kennung.
 */
export function upcomingStart(save, rnd = Math.random) {
  const k = startKey(save.startNext);
  if (k && besucht(save.visits, k)) return (save.startNext = k);
  const k2 = drawStart(save.start, save.startsUsed, rnd, save.visits);
  // alle waren dran (gezogen wurde einer von ihnen): eine neue Runde beginnt
  if ((save.startsUsed || []).includes(k2)) save.startsUsed = [];
  save.startNext = k2;
  return k2;
}

/**
 * Ein anderer Startort für den nächsten Stream (auf der großen Karte gewählt); false, wenn dort keiner beginnen kann
 * oder der Ort noch nie erreicht wurde.
 */
export function chooseStart(save, id) {
  const k = startKey(id);
  if (!k || !besucht(save.visits, k)) return false;
  save.startNext = k;
  return true;
}

/**
 * Der Stream beginnt jetzt im Startort id: Er ist der letzte (save.start), zählt als dran gewesen, und der nächste
 * wird beim nächsten Titel neu gezogen (sind alle dran gewesen, beginnt drawStart eine neue Runde; die Liste hier
 * wächst darum nie über die Zahl der Orte).
 */
export function useStart(save, id) {
  const k = startKey(id) || FIRST_START;
  save.start = k;
  const used = (save.startsUsed || []).filter((u) => startKey(u) && u !== k);
  used.push(k);
  save.startsUsed = used;
  save.startNext = null;
  return k;
}
