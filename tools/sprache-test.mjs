// Prüft die Warteschlange der Sprachausgabe im laufenden Stream (Besitzer, 09.12.2026: „Prüfe bitte, ob eine
// Sprachdurchsage eine andere Sprachdurchsage unterbricht, oder ob sie sauber über die Warteschlange verarbeitet wird.
// Bezieht sich die Sprachdurchsage auf ein aktuelles Event, soll sie höher priorisiert werden oder verfallen, wenn die
// Durchsage nicht halbwegs zeitnah abgespielt werden kann.“). Die echte Warteschlange (speech.js) in simulierten Streams
// (sprache-probe.mjs messen: Live-Memes, Akku, Mini Adams Megafon):
// - Niemand fällt einem anderen ins Wort: Mitten im Satz endet nur, was eine Folge BrunnenTV oder ein Ladestopp
//   beendet (Szenen gehören sich allein) – keine gekaufte Durchsage, kein Satz des Sprachstudios wegen OMI.
// - Jeder Satz beginnt binnen seiner Frist (speech.js STALE, opts.stale) oder verfällt: die Ausfahrt („in 750 Metern“)
//   und der Blitzer binnen weniger Sekunden, Mini Adams Megafon ebenso.
// - Die Navi-Durchsage kommt immer (Besitzer, 26.11.2026), gekaufte Durchsagen verfallen nie und werden nie abgebrochen.
// - Vorrang nach Frist: Wer zu einem Ereignis gehört, steht vor den anderen, wer am wenigsten Zeit hat, zuerst.
import { messen } from './sprache-probe.mjs';
import { Speech, STALE } from '../src/speech.js';
import { EXIT_CALL } from '../src/game/parts/ziel.js';
import { RADAR } from '../src/game/parts/ereignisse.js';
import { MEGAFON_STALE } from '../src/game/game.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 12) console.error('FEHLER: ' + msg);
}

// --- Regeln an der Warteschlange selbst ----------------------------------------------------------------------------
{
  const sp = new Speech();
  const weg = [];
  sp.say('Eine gekaufte Durchsage spricht.', 'karla', { ds: true, onDrop: () => weg.push('Durchsage') });
  sp.say('Studio wartet.', 'sprachstudio', { onDrop: () => weg.push('Studio') });
  sp.say('Neues Ziel: Hanau.', 'board', { priority: true, stale: Infinity });
  sp.say('Akku 20 Prozent.', 'board', { priority: true });
  sp.say('Nächste Ausfahrt in 750 Metern.', 'board', { priority: true, stale: EXIT_CALL.stale });
  const reihe = sp.queue.map((q) => q.text).join(' | ');
  ok(sp.current?.text === 'Eine gekaufte Durchsage spricht.' && !weg.length, `OMI bricht die Durchsage ab (${weg})`);
  ok(reihe === 'Nächste Ausfahrt in 750 Metern. | Akku 20 Prozent. | Neues Ziel: Hanau. | Studio wartet.', `Vorrang nach Frist: ${reihe}`);
  ok(EXIT_CALL.stale <= 5 && RADAR.stale <= 5 && MEGAFON_STALE <= 6 && STALE.wichtig <= 30 && STALE.sonst <= 30, 'Fristen: Was nur im Moment gilt, wartet zu lange');
  sp.stopAll();
}

// --- im Stream -----------------------------------------------------------------------------------------------------
const { sum, saetze } = messen({ min: 15, laeufe: [['mittel', 11], ['zuegig', 14], ['gemuetlich', 12], ['troedler', 13]] });
const DT = 1 / 30;
const n = saetze.length;
ok(n > 300, `nur ${n} Sätze gemessen`);
// Nach dem Nachlauf der Messung (sprache-probe.mjs) ist jeder Satz entschieden: ganz gesprochen, abgebrochen, verfallen
// oder abgewiesen – keiner hängt noch in der Warteschlange (sonst entginge er den Prüfungen unten).
for (const s of saetze.filter((x) => !x.ended && !x.cutBy && x.dropped === undefined && !x.rejected)) ok(false, `${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 50)}“ (${s.k}) hängt nach dem Nachlauf noch in der Warteschlange`);
for (const s of saetze.filter((x) => x.cutBy)) ok(s.cutBy === 'Beginn BrunnenTV' || s.cutBy === 'Ladestopp beginnt', `${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 50)}“ (${s.k}) nach ${s.cutAfter.toFixed(1)} s abgebrochen von ${s.cutBy}`);
for (const s of saetze.filter((x) => x.started !== null)) ok(s.wait <= s.stale + DT + 0.3, `${s.lauf}: „${s.text.slice(0, 50)}“ (${s.k}) begann erst nach ${s.wait.toFixed(1)} s (Frist ${s.stale} s)`);
for (const s of saetze.filter((x) => x.k === 'Navi-Durchsage')) ok(s.ended, `${s.lauf} ${s.t0.toFixed(0)} s: Navi-Durchsage „${s.text.slice(0, 50)}“ nicht ganz gesprochen`);
for (const s of saetze.filter((x) => x.k === 'Sprachdurchsage (gekauft)')) ok(s.ended || (s.cutBy && s.cutBy !== '?' && !/OMI|Navi|Megafon/.test(s.cutBy)), `${s.lauf} ${s.t0.toFixed(0)} s: gekaufte Durchsage „${s.text.slice(0, 50)}“ ${s.dropped !== undefined ? 'verfallen' : s.rejected ? 'abgewiesen' : 'abgebrochen von ' + s.cutBy}`);
const zahl = (k) => sum.get(k)?.n || 0;
ok(zahl('OMI (Ausfahrt, Blitzer)') >= 10 && zahl('Navi-Durchsage') >= 8 && zahl('Megafon (Taste H)') >= 40 && zahl('Sprachdurchsage (gekauft)') >= 60, `zu wenig Anlässe: ${JSON.stringify([...sum].map(([k, r]) => [k, r.n]))}`);
const cut = saetze.filter((x) => x.cutBy).length;
const drop = saetze.filter((x) => x.dropped !== undefined).length;
console.log(`  ${n} Sätze in 4 Streams zu 15 min: ${cut} abgebrochen (nur durch den Beginn einer Szene), ${drop} verfallen, Navi-Durchsagen ${zahl('Navi-Durchsage')} ganz, gekaufte Durchsagen ${zahl('Sprachdurchsage (gekauft)')} ganz`);
console.log(fails ? `sprache-test: ${fails} Fehler (${checks} Prüfungen)` : `sprache-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
