// Die Lage einer Zwischenstopp-Abstimmung im Prüfstand (Regeln: src/game/zwischenstopp.js, Ablauf: src/game/parts/ziel.js
// zwischenTick). Im echten Stream passt alles nur etwa zweimal je Stunde: Die Runde läuft schon eine Weile, das Ziel ist
// weit, mindestens zwei Brunnen liegen auf dem Weg, der Akku reicht, und niemand liefert sich gerade ein Duell.
// Bis zum 22.12.2026 fuhr tools/zwischenstopp-test.mjs dafür je Fall bis zu zwanzig Streams von Sekunde 0 an ab und
// nahm, was kam. Verschob die Rüttel-Probe den Zufall, kam es bei einem Fall nie („Lage nie gebaut“, Verschiebung 2 und
// 3), oder die Suche dauerte über 15 Minuten (Verschiebung 1). Hier entsteht die Lage: Der Stream fährt los wie immer,
// und sobald der Wagen auf der Straße ist, fällt ein Gebot auf ein weites Ziel mit genug Brunnen auf dem Weg.
import { ZWISCHEN, zwischenOrte, zwischenUmweg } from '../../src/game/zwischenstopp.js';
import { places } from '../../src/map/graph.js';
import { shuffle } from '../../src/util.js';
import { makeStream, mulberry32, DRIVERS } from '../stream-sim.mjs';

// Startorte quer durchs Land, von denen aus sich die Lage bauen lässt (am 22.12.2026 ging das an 210 von 282 Orten in
// Deutschland, an jedem zweiten sofort). Geht es an einem nicht mehr, nimmt zwischenlage den nächsten.
const STARTS = ['Erlensee', 'Kassel', 'Heidelberg', 'Hannover', 'Bamberg', 'Siegen', 'Hamburg', 'Saarbrücken', 'Erfurt', 'Freiburg im Breisgau', 'Regensburg', 'Dresden'];
// So viele Brunnen an verschiedenen Stellen des Wegs müssen zu haben sein: Von dreien schließt einer höchstens einen
// Nachbarn aus (zwischenOrte: 4 % des Wegs Abstand), es bleiben also immer zwei zur Wahl
const STELLEN = 3;
const ABSTAND = 0.04;

/**
 * Dürfte jetzt eine Abstimmung beginnen (zwischenTick, dieselben Bedingungen), und stehen zwei Brunnen zur Wahl? Dazu
 * verlangt der Prüfstand eine ruhige Auktion: Das nächste Gebot ist ein gewöhnliches, und das Ziel ist schon geboten.
 * nachDuell: In dieser Runde war ein Bieterduell, und es ist entschieden – g.duel bleibt bis zum Zuschlag.
 */
export function bereit(g, nachDuell = false) {
  const nv = g.navi;
  const A = g.auction;
  if (g.zwVote || g.zwischen || nv.opening || !nv.target || nv.stopping || g.halt || g.tv || g.charging || g.automat || g.funkloch > 0) return false;
  if (g.zwEtappe === nv.etappe || A.phase !== 'offen' || !!g.duel !== nachDuell || g.bidPlan.kind !== 'step' || nv.crossingLocked || nv.bid < 20) return false;
  if (g.eco.sinceArrival < ZWISCHEN.runde || nv.driveSecs() < ZWISCHEN.ab || nv.trip.stop >= 0 || nv.trip.post >= 0) return false;
  if (g.player.battery < ZWISCHEN.akku || g.player.speed < 8) return false;
  const umweg = Math.min(ZWISCHEN.umweg, g.zwischenRest());
  return umweg >= 30 && zwischenOrte(nv, nv.trip.distances(true), Math.random, nv.albumOrte, umweg).length >= 2;
}

/** Ist der Wagen unterwegs, und läuft gerade nichts, was eine Abstimmung aufhielte? */
function unterwegs(g) {
  const nv = g.navi;
  if (g.zwischen || g.tv || g.charging || g.automat || g.halt || g.funkloch > 0 || g.siegenGegen || g.memes.rad) return false;
  if (nv.stopping || nv.crossingLocked || nv.trip.stop >= 0 || nv.trip.post >= 0 || g.auction.phase !== 'offen') return false;
  return g.player.speed >= 12 && nv.trip.section.kind !== 'stadt';
}

/**
 * Die Brunnen auf dem Weg zum Ziel t. gut: noch luft Sekunden länger zu haben – die Weiterfahrt dorthin legt die Fahrt bis
 * dahin nicht fest, und der Umweg passt auch dann noch in die Runde, der rest Sekunden bleiben. wackelig: alle anderen,
 * die jetzt zur Wahl stehen könnten.
 */
function brunnen(nv, t, D, rest, luft) {
  const zumZiel = nv.trip.whatIf(t.place, nv.opening);
  const direkt = D.toPlace(t.place).secs;
  const [lo, hi] = ZWISCHEN.anteil;
  const gut = [];
  const wackelig = [];
  const blick = ZWISCHEN.blick;
  ZWISCHEN.blick = blick + luft;
  try {
    for (const x of nv.targets) {
      if (x === t || x.special || x.place === nv.trip.home || nv.been.has(x.place)) continue;
      const hin = D.toPlace(x.place);
      const anteil = hin.secs / direkt;
      if (hin.hops > 0 || !(anteil > lo - 0.05 && anteil < hi + 0.05)) continue;
      const u = zwischenUmweg(nv, t, x, zumZiel);
      if (u.secs > ZWISCHEN.umweg + luft) continue;
      const sicher = u.frei && u.secs <= Math.min(ZWISCHEN.umweg, rest - luft) && anteil > lo + 0.01 && anteil < hi - 0.01;
      (sicher ? gut : wackelig).push({ t: x, anteil, umweg: Math.max(0, u.secs) });
    }
  } finally {
    ZWISCHEN.blick = blick;
  }
  return { gut, wackelig };
}

/** An so vielen verschiedenen Stellen des Wegs liegen sie. */
function stellen(gut) {
  let n = 0;
  let zuletzt = -1;
  for (const a of gut.map((x) => x.anteil).sort((x, y) => x - y)) {
    if (a - zuletzt < ABSTAND) continue;
    n++;
    zuletzt = a;
  }
  return n;
}

/**
 * Alle weiten Ziele, auf deren Weg genug Brunnen liegen, in der Reihenfolge des Würfels rnd: { t, gut, wackelig }. Die
 * Fahrzeit liegt so knapp über ZWISCHEN.ab, dass der Runde (seit ZWISCHEN.runde unterwegs) Zeit für jeden Umweg bleibt.
 */
function* weiteZiele(g, rnd, luft) {
  const nv = g.navi;
  const D = nv.trip.distances(true);
  const lo = ZWISCHEN.ab + luft / 2;
  const hi = lo + 120;
  const karte = (t) => {
    const w = D.toPlace(t.place);
    return w.hops === 0 && w.secs > lo - 60 && w.secs < hi + 60;
  };
  const pool = nv.targets.filter((t) => t !== nv.target && !t.special && t.place !== nv.trip.home && !nv.been.has(t.place) && karte(t));
  for (const t of shuffle(pool, rnd)) {
    // (die Liste der besuchten Orte wächst, während der Aufrufer weiterfragt: baue)
    if (nv.been.has(t.place)) continue;
    const w = nv.trip.whatIf(t.place);
    if (w.ueber.length || w.wende || !(w.secs >= lo && w.secs <= hi)) continue;
    const b = brunnen(nv, t, D, ZWISCHEN.takt - ZWISCHEN.halt - ZWISCHEN.runde - w.secs, luft);
    if (stellen(b.gut) >= STELLEN) yield { t, ...b };
  }
}

/**
 * Ein Stream (makeStream), in dem im nächsten Bild eine Zwischenstopp-Abstimmung beginnen darf: die erste Runde vorbei, die
 * jetzige seit ZWISCHEN.runde Sekunden unterwegs, ein weites Ziel im Navi, von zwanzig Euro an geboten, der Akku voll, die
 * nächsten fünf Minuten bietet niemand mehr, und mindestens zwei Brunnen stehen zur Wahl, auch noch luft Sekunden später.
 * nr zählt die Lagen: Jede hat ihren Keim und ihren Startort und mit ihnen ein anderes Ziel. ab: frühestens so viele
 * Sekunden nach Streambeginn. zwei: Es gibt auch ein zweites Ziel, zu dem jetzt abgestimmt werden dürfte (S.lage.zweites).
 * Liefert den Stream (S.lage: { ziel, zweites, umwege }, umwege: die Umwege der Brunnen, die zur Wahl stehen können, in
 * Sekunden, der kürzeste zuerst) – oder null, wenn die Lage an vier Startorten nicht entstand.
 */
export function zwischenlage(nr, { driver = DRIVERS.mittel, ab = 90, luft = 60, zwei = false } = {}) {
  for (let versuch = 0; versuch < 4; versuch++) {
    const ort = places.find((p) => p.name === STARTS[(nr + versuch) % STARTS.length]);
    const S = makeStream({ driver, seed: nr, endless: true, charge: true, live: true, start: ort.node, place: ort.i });
    if (baue(S, nr, ab, luft, zwei)) return S;
  }
  return null;
}

function baue(S, nr, ab, luft, zwei) {
  const g = S.game;
  const nv = g.navi;
  // (ein eigener Würfel: Welche Lage nr ist, hängt nicht am Zufall des Spiels)
  const rnd = mulberry32(nr ^ 0x5709);
  // bis dahin stimmt der Chat nicht ab (je Runde gibt es nur eine Abstimmung), und der Wagen muss nicht laden
  g.zwischenTick = () => {};
  const fahre = (secs) => {
    for (let s = 0; s < secs; s++) {
      if (!S.step(1)) return false;
      g.player.battery = 100;
    }
    return true;
  };
  for (let k = 0; k < 25; k++) {
    if (!fahre(k ? 5 : ab)) return false;
    if (!unterwegs(g)) continue;
    const ziele = [];
    let umwege = [];
    for (const z of weiteZiele(g, rnd, luft)) {
      ziele.push(z.t);
      if (ziele.length === 1) {
        umwege = z.gut.map((x) => x.umweg).sort((a, b) => a - b);
        // (was bis zur Wahl noch wegfallen könnte, steht gar nicht erst zur Wahl: Dort war der Wagen in diesem Stream schon)
        for (const x of z.wackelig) nv.been.add(x.t.place);
      }
      if (ziele.length > (zwei ? 1 : 0)) break;
    }
    const [ziel, zweites] = ziele;
    if (!ziel || (zwei && !zweites)) continue;
    // die erste Runde ist vorbei (wie nach dem Vorbeirollen, navi.js miss), die jetzige läuft lange genug …
    nv.opening = false;
    g.eco.sinceArrival = ZWISCHEN.runde;
    g.zwEtappe = -1;
    // … ein Gebot stellt das Ziel ein, auf dem Weg jedes Gebots (changeNavi) …
    g.duel = null;
    g.bidPlan = { kind: 'step', increment: 20, delay: 0 };
    g.pickBidTarget = () => ziel;
    g.changeNavi(false);
    delete g.pickBidTarget;
    // … und danach ist Ruhe: kein Rennen, kein Gebot, kein Glücksrad, kein Funkloch
    g.eco.cutRace();
    g.duel = null;
    g.bidPlan = { kind: 'step', increment: 10, delay: 300 };
    g.T.bid = 300;
    g.memes.radT = Infinity;
    g.T.funkloch = Infinity;
    delete g.zwischenTick;
    S.lage = { ziel, zweites: zweites || null, umwege };
    return true;
  }
  return false;
}
