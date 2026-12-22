// Prüfstand Standstreifen: Wer brav fährt, zahlt nie Verwarngeld, auch nicht auf den Ein- und Ausfädelstreifen.
// Der Verzögerungsstreifen vor jeder Ausfahrt und der Beschleunigungsstreifen hinter jeder Auffahrt liegen bei J.L0
// (9 m), rechts vom Rand des Standstreifens (7,9 m); dort zählt kein Standstreifen (plan.js limitsFor: shoulder).
// Geprüft auf dem echten Weg: Der brave Fahrer der stream-sim (Trip, limitsFor, Player, Game.update) fährt, bis er
// mindestens zwei Ausfahrten und zwei Auffahrten über den Streifen genommen hat – nie ein Bild auf dem Standstreifen,
// keine Warnung, kein Verwarngeld. Gegenprobe: Wer auf der Autobahn ohne Streifen bei J.L0 fährt, hört die Warnung und
// zahlt danach Verwarngeld.
// (Code-Audit 9, Befund WT11, 16.12.2026: Ohne die Ausnahme in limitsFor zahlte jeder, der eine Ausfahrt nimmt oder
// auffährt, Verwarngeld, und kein Prüfstand merkte es: minus-test bucht das Verwarngeld mit gesetzter shoulderTime, die
// Prüfstände mit echter Fahrt lassen Bußgelder zu. Wischen, Tipp und Spurhalteassistent auf dem Streifen und den
// Standstreifen dort an der Stelle prüft steer-test, Abschnitt „Ein- und Ausfädelstreifen“.)
//   node tools/standstreifen-test.mjs
import { makeStream } from './stream-sim.mjs';
import { J } from '../src/game/trip.js';
import { AKTIONEN, BOARD, BUSSGELD, SAMMELAKTIONEN } from '../src/data.js';

let fails = 0;
function ok(cond, msg) {
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
}
const onStrip = (x) => Math.abs(x - J.L0) < 1;
const warnings = (log) => log.say.filter((e) => e.text === BOARD.shoulder);
// Eine Meldung über einen Zuschauer mit „Standstreifen“ im Namen ist kein Strafzettel.
const tickets = (log) => log.toast.filter((e) => e.kind === 'bad' && /\bStandstreifen\b/.test(e.text));

// --- Die Hupe aus dem Chat ist keine Eingabe des Fahrers --------------------------------------------------------------
{
  const fahrt = makeStream({ seed: 3 });
  const { game: g, log } = fahrt;
  const hupe = AKTIONEN.find((a) => a.id === 'hupe');
  const konzert = SAMMELAKTIONEN.find((a) => a.id === 'hupen');
  let toene = 0;
  g.audio.horn = () => toene++;
  const vorher = g.money;
  const letzte = g.lastHorn;
  g.liveAktion(hupe, 'Standstreifentante');
  fahrt.step(2);
  ok(!toene && !log.toast.some((e) => e.key === 'hupe'), 'Standstreifentante hupt');
  ok(!g.breakdown.Aktionen && g.money === vorher, 'Standstreifentante hat für Hupen bezahlt');

  g.liveAktion(hupe, 'Brunnenfreund');
  fahrt.step(2);
  ok(toene === 1 && log.toast.some((e) => e.key === 'hupe' && e.text.includes('Brunnenfreund')), 'Fernsteuerung eines anderen Zuschauers fehlt');
  ok(g.breakdown.Aktionen === hupe.price, 'Die gekaufte Hupe fehlt in den Einnahmen');
  g.finishSammel(konzert, 20);
  fahrt.step(2);
  ok(toene === 4, 'Das Hupkonzert des Chats muss dreimal zu hören sein');
  ok(g.lastHorn === letzte, 'Die Fernsteuerung zählt als eigene Hupe');
  ok(!g.stats.fines && !g.breakdown.Verwarngeld && !tickets(log).length && !warnings(log).length, 'Fremdes Hupen hat eine Strafe oder Warnung ausgelöst');
  g.honk();
  ok(toene === 5 && g.lastHorn === g.t, 'Mini Adams eigene Hupe fehlt');
}

// --- der brave Fahrer -------------------------------------------------------------------------------------------------
// (endless: Ohne Gebot nach einer Folge wäre der Stream mitunter schon nach acht Minuten zu Ende)
const sim = makeStream({ seed: 3, endless: true });
const { p, trip, game, log } = sim;
const used = { decel: new Set(), accel: new Set() };
let onShoulder = 0;
let first = null;
// (mit Keim 3 nach rund 9 Spielminuten; bis 20 Minuten, falls eine Änderung der Karte die Ausfahrten verschiebt)
while (game.t < 20 * 60 && (used.decel.size < 2 || used.accel.size < 2) && sim.step(sim.DT)) {
  const P = trip.profile();
  if (P.decel && onStrip(p.x)) used.decel.add(P.sec);
  if (P.accel && onStrip(p.x)) used.accel.add(P.sec);
  if (p.shoulderTime > 0) {
    onShoulder++;
    first ??= { t: +game.t.toFixed(1), x: +p.x.toFixed(2), kind: P.kind, decel: P.decel, accel: P.accel, shoulder: p.limits.shoulder };
  }
}
ok(used.decel.size >= 2 && used.accel.size >= 2, `genug geprüft? ${used.decel.size} Ausfahrten und ${used.accel.size} Auffahrten über den Streifen in ${game.t.toFixed(0)} s (verlangt je 2)`);
ok(onShoulder === 0, `brav: ${onShoulder} Bilder auf dem Standstreifen, das erste ${JSON.stringify(first)}`);
ok(!warnings(log).length && !tickets(log).length && !game.breakdown.Verwarngeld, `brav: ${warnings(log).length} Warnungen, ${tickets(log).length} Verwarngelder (${game.breakdown.Verwarngeld || 0} €), das erste ${JSON.stringify(tickets(log)[0] || null)}`);
const brav = `${used.decel.size} Ausfahrten und ${used.accel.size} Auffahrten über den Streifen in ${(game.t / 60).toFixed(1)} Spielminuten (${(game.odometer / 1000).toFixed(1)} km)`;

// --- Gegenprobe: auf der Autobahn ohne Streifen bei J.L0 --------------------------------------------------------------
// (ein neuer Stream; sobald er auf der Autobahn ohne Streifen fährt, steht der Wagen jedes Bild bei J.L0)
const G = makeStream({ seed: 3 });
let forced = 0;
let warnAt = null;
let fineAt = null;
while (G.game.t < 180 && fineAt === null && G.step(G.DT)) {
  const P = G.trip.profile();
  if (P.kind === 'ab' && !P.decel && !P.accel && G.p.speed > 15) {
    forced += G.DT;
    G.p.x = J.L0;
  }
  if (warnAt === null && warnings(G.log).length) warnAt = forced;
  if (fineAt === null && tickets(G.log).length) fineAt = forced;
}
ok(warnAt !== null && fineAt !== null && warnAt > 0.5 && warnAt < fineAt, `Gegenprobe: Warnung nach ${warnAt !== null ? warnAt.toFixed(1) : '–'} s, Verwarngeld nach ${fineAt !== null ? fineAt.toFixed(1) : '–'} s bei J.L0 ohne Streifen`);
ok(G.game.breakdown.Verwarngeld === -BUSSGELD.verwarn, `Gegenprobe: Abrechnung ${G.game.breakdown.Verwarngeld} statt ${-BUSSGELD.verwarn}`);

if (fails) {
  console.error(`standstreifen-test: ${fails} Fehler`);
  process.exit(1);
}
console.log(`Standstreifen: der brave Fahrer nimmt ${brav}, nie auf dem Standstreifen, kein Verwarngeld; bei J.L0 ohne Streifen Warnung nach ${warnAt.toFixed(1)} s, Verwarngeld nach ${fineAt.toFixed(1)} s`);
console.log('standstreifen-test: alles grün');
