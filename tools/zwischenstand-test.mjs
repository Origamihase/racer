// Prüft den Zwischenstand eines Streams (Game.interim, für save.js settleStream): Er bucht genau, was der Abspann
// (Game.end) in diesem Moment gebucht hätte – Geld samt aller offenen Schäden, Strecke, Zuschauerspitze, Ziele,
// Rempler –, auch mit einer Werkstatt-Rechnung unterwegs (zwischen Ankunft und payBill) und mit Remplern der
// laufenden Runde. Und interim() ändert nichts am Spiel.
// Auch mitten in einer Ziehung am Kaugummiautomaten mit angenommener Wette (Code-Audit 11 R57-A2, 20.12.2026): end()
// zieht sie zu Ende (Kaugummi.cutShort), und entscheidet sie die Wette, zahlt der Wettende – der Zwischenstand (und
// „Neustart“, main.js startRun) zählt das mit.
// node tools/zwischenstand-test.mjs
import { makeStream, DRIVERS, mulberry32 } from './stream-sim.mjs';
import { Trip } from '../src/game/trip.js';
import { findPlace } from '../src/map/graph.js';
import { autoTarget } from '../src/world/xxl/plan.js';
import { automatOf } from '../src/world/xxl/kaugummi.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
}
const cent = (v) => Math.round(v * 100);

/** Zwischenstand und Abspann im selben Moment vergleichen (der Stream ist danach vorbei). */
function compare(sim, what) {
  const g = sim.game;
  const before = { money: g.money, tally: { ...g.tally }, bill: g.billDue && { ...g.billDue } };
  const a = g.interim();
  const b = g.interim();
  ok(JSON.stringify(a) === JSON.stringify(b), `${what}: interim() ist nicht wiederholbar`);
  ok(g.money === before.money && JSON.stringify(g.tally) === JSON.stringify(before.tally) && JSON.stringify(g.billDue && { ...g.billDue }) === JSON.stringify(before.bill), `${what}: interim() verändert das Spiel`);
  g.end('quit');
  const o = g.over;
  ok(cent(a.money) === cent(o.money), `${what}: Zwischenstand ${a.money} €, Abspann ${o.money} €`);
  ok(a.distance === o.distance, `${what}: Strecke ${a.distance} statt ${o.distance}`);
  ok(a.peakViewers === o.peakViewers && a.naviReached === o.stats.naviReached && a.crashes === o.stats.crashes, `${what}: Zuschauer, Ziele oder Rempler weichen ab`);
  return { a, o, before };
}

let withBill = 0;
let withHits = 0;
for (const [i, dk] of ['zuegig', 'mittel', 'gemuetlich'].entries()) {
  for (const seed of [3, 8]) {
    // 1. mitten in der Fahrt, mit zwei Remplern und Kratzern in der laufenden Runde
    {
      const sim = makeStream({ driver: DRIVERS[dk], seed, endless: true });
      sim.step(90 + 40 * i);
      sim.game.tally.hits += 2;
      sim.p.damage.scraped = (sim.p.damage.scraped || 0) + 3;
      const { a, before } = compare(sim, `${dk}/${seed} unterwegs mit Remplern`);
      // (die offenen Schäden stehen im Zwischenstand: weniger Geld als in der Kasse)
      if (a.money < before.money - 1) withHits++;
    }
    // 2. gleich nach einer Ankunft: Die Rechnung der Runde ist unterwegs (payBill kommt 3,2 s später)
    {
      const sim = makeStream({ driver: DRIVERS[dk], seed, endless: true });
      sim.game.tally.hits += 1;
      let found = false;
      for (let k = 0; k < 20 * 60 * 30 && !found; k++) {
        sim.step(1 / 30);
        found = !!sim.game.billDue;
      }
      if (found) {
        withBill++;
        compare(sim, `${dk}/${seed} mit Rechnung unterwegs`);
      }
    }
  }
}
// 3. mitten in einer Ziehung am Kaugummiautomaten, die Wette ist angenommen (R57-A2)
/** Die Ortsdurchfahrt von target auf einer Reise (Saat 5) und ihr Automat (wie kaugummi-test). */
function automat(target) {
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace(target);
  trip.setTarget(want);
  let sAt = trip.s;
  let sec = null;
  for (let i = 0; i < 200000 && !sec; i++) {
    sAt += 5;
    trip.update(sAt, autoTarget(trip));
    sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start) || null;
  }
  return { sec, a: automatOf(sec) };
}
const automaten = ['Alsfeld', 'Gifhorn', 'Borken (Hessen)'].map(automat);
let ziehungen = 0;
let entschieden = 0;
// (Dreißig Ziehungen, und weitere, bis drei davon beim Ende die Wette entscheiden: In 13 Läufen waren es unter dreißig vier
// bis neun, im Schnitt knapp sieben. Ohne die weiteren wäre der Prüfstand rechnerisch in jeder vierzehnten Nacht rot
// geworden, 22.12.2026)
for (let seed = 1; seed <= 30 || (seed <= 90 && entschieden < 3); seed++) {
  const { sec, a } = automaten[seed % 3];
  const sim = makeStream({ seed, wallet: 100 });
  const g = sim.game;
  sim.step(20);
  g.world.hold = () => {};
  g.kaugummi.done = new WeakSet();
  g.kaugummi.start({ a, sec });
  let mitten = false;
  for (let t = 0; t < 120 && g.automat && !mitten; t += 1 / 30) {
    if (g.automat.phase === 'angebot') g.honk();
    sim.step(1 / 30);
    const R = g.kaugummi.run;
    mitten = !!(R && R.cur && R.accepted && g.t - R.cur.t0 > R.cur.dur / 2);
  }
  if (!mitten) continue;
  ziehungen++;
  const vorher = g.breakdown.Wetten || 0;
  compare(sim, `Kaugummi ${seed} mitten in der Ziehung`);
  if ((g.over.breakdown.Wetten || 0) > vorher) entschieden++;
}
ok(ziehungen >= 20 && entschieden >= 3, `Kaugummi: nur ${ziehungen} Ziehungen mit Wette geprüft, ${entschieden} davon entscheiden sie`);
console.log(`Kaugummi: ${ziehungen} Streams mitten in einer Ziehung mit Wette, ${entschieden} entscheiden sie beim Ende – Zwischenstand gleich Abspann`);
ok(withBill >= 4, `nur ${withBill} Streams mit einer Rechnung unterwegs geprüft`);
ok(withHits === 6, `nur ${withHits} Streams mit offenen Schäden geprüft`);
console.log(`Zwischenstand: ${withHits} Streams mit offenen Schäden, ${withBill} mit Rechnung unterwegs – Zwischenstand gleich Abspann`);
console.log(fails ? `zwischenstand-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `zwischenstand-test: alles grün (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
