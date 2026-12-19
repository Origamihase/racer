// Prüfstand des Auftakts einer Bieterrunde (economy.js AUFTAKT, 19.12.2026): Ab der zweiten Runde beginnt ein Teil der
// Runden ohne Bieter-Chaos – erst bietet einer den Zehner, gleich danach folgt ein Bieterduell, BontanaBack oder ein
// großes Gebot. Vorher kam nach Runde 1 fast nur noch Chaos (Audit 11 R25: je Stunde 0–0,3 Duelle, kein großes Gebot).
//   node tools/auftakt-test.mjs [Streams je Fahrer] [Minuten]
// Geprüft wird:
// 1. Jede Runde beginnt bei einem Zehner (im Chaos auch mit 20 oder 30 €, ohne Chaos genau 10 €), und kein Siegen-Gebot eröffnet eine Runde (es überging den
//    Neubeginn: 120 € nach 110 € der alten Runde).
// 2. Nach dem Zehner einer Runde ohne Chaos kommt das Besondere binnen AUFTAKT.nah Sekunden (sofern kein Zuschlag oder
//    keine Ankunft dazwischen fällt).
// 3. Ab Runde 2 gibt es wieder Duelle (je Stunde mindestens GRENZEN.duelle) und weiterhin Chaos (Anteil der Runden mit
//    Chaos-Auftakt in GRENZEN.chaos).
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { AUFTAKT } from '../src/game/economy.js';

const N = Number(process.argv[2]) || 8;
const MIN = Number(process.argv[3]) || 60;
// gemessen 19.12.2026: Duelle ab Runde 2 0,4–1,2 je Stunde (vorher 0–0,3), Chaos-Auftakt in 70–82 %
const GRENZEN = { duelle: 0.35, chaos: [0.5, 0.9] };

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  ✗ ' + msg);
  }
};

let runden = 0;
let chaosAuftakt = 0;
let duelle = 0;
let besondere = 0;
let stunden = 0;
for (const name of ['zuegig', 'mittel', 'gemuetlich']) {
  for (let k = 0; k < N; k++) {
    const seed = 4200 + k;
    const S = makeStream({ driver: DRIVERS[name], seed, endless: true, charge: true, live: true });
    const g = S.game;
    const nv = g.navi;
    // jede Runde: ihre Gebote (Betrag vorher/nachher, Art, Zeit)
    let runde = null;
    let alt = 0;
    const overbid = nv.overbid.bind(nv);
    nv.overbid = (s, bidder, inc, target) => {
      const was = nv.bid;
      const t = overbid(s, bidder, inc, target);
      const r = g.eco.round;
      if (r !== alt) {
        alt = r;
        if (runde) auswerten(runde, name, seed);
        runde = { r, gebote: [] };
      }
      runde.gebote.push({ was, bid: nv.bid, kind: g.bidPlan.kind, first: !!g.bidPlan.first, t: g.t, phase: g.auction.phase });
      return t;
    };
    S.step(MIN * 60);
    if (runde) auswerten(runde, name, seed);
    stunden += MIN / 60;
  }
}

function auswerten(x, name, seed) {
  const [a, b] = x.gebote;
  ok(a.was === 0 && (a.kind === 'chaos' ? a.bid <= 30 : a.bid === 10), `${name} Keim ${seed}, Runde ${x.r}: beginnt bei ${a.bid} € nach ${a.was} €`);
  if (x.r < 2) return;
  runden++;
  if (a.kind === 'chaos') chaosAuftakt++;
  else if (b && b.phase === 'offen') {
    besondere++;
    ok(['duel', 'bontana', 'big'].includes(b.kind), `${name} Keim ${seed}, Runde ${x.r}: nach dem Zehner ohne Chaos kommt ${b.kind}`);
    ok(b.t - a.t <= AUFTAKT.nah[1] + 1, `${name} Keim ${seed}, Runde ${x.r}: das Besondere erst ${Math.round(b.t - a.t)} s nach dem Zehner`);
  }
  duelle += x.gebote.filter((y) => y.kind === 'duel' && y.first).length;
}

const anteil = chaosAuftakt / Math.max(1, runden);
ok(duelle / stunden >= GRENZEN.duelle, `${(duelle / stunden).toFixed(1)} Duelle je Stunde ab Runde 2 (mindestens ${GRENZEN.duelle})`);
ok(anteil >= GRENZEN.chaos[0] && anteil <= GRENZEN.chaos[1], `${Math.round(100 * anteil)} % der Runden ab Runde 2 mit Chaos-Auftakt (erlaubt ${GRENZEN.chaos.map((v) => v * 100).join('–')} %)`);
console.log(`  ${runden} Runden ab Runde 2 in ${stunden} Stunden: Chaos-Auftakt ${Math.round(100 * anteil)} %, ${besondere} mit Zehner und Besonderem, ${(duelle / stunden).toFixed(1)} Duelle je Stunde`);
console.log(fails ? `auftakt-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `auftakt-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
