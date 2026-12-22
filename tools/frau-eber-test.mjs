// Frau Eber (Besitzer, 08.12.2026: „Bau bitte Frau Eber ein. Beschimpfungen dürfen sein (aber lieber clever und nicht zu
// derb)“): Adams ehemalige Lehrerin, im Spiel nur mit Parodienamen (data-memes.js FRAU_EBER, DURCHSAGE_ANTWORT; data.js
// DURCHSAGEN). Geprüft: In einem langen Stream fragt der Chat genau einmal nach ihr, ein Zuschauer antwortet mit Adams Satz
// „Frau Eber war das Schlimmste“ (Mini Adam schreibt nicht in den Chat), danach schimpfen zwei bis drei Leute mit verschiedenen Zeilen; die Durchsage von
// Meister Pünktlich passt in die Grenzen der Durchsagen, und nach ihr antwortet ein Zuschauer mit Adams Worten.
//   node tools/frau-eber-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { FRAU_EBER, DURCHSAGE_ANTWORT } from '../src/data-memes.js';
import { DURCHSAGEN } from '../src/data.js';
import { ALL } from '../src/game/durchsagen.js';
import { MEMES } from '../src/game/memes.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// --- die Texte: jede Zeile nennt sie Frau Eber oder erzählt eine ihrer Geschichten, nichts doppelt --------------------
{
  const alle = [...FRAU_EBER.frage, ...FRAU_EBER.antwort, ...FRAU_EBER.echo, ...DURCHSAGE_ANTWORT.eber];
  ok(new Set(alle).size === alle.length, 'Frau Eber: doppelte Zeilen');
  ok(FRAU_EBER.frage.every((l) => l.includes('Frau Eber')), 'jede Frage nennt Frau Eber');
  ok(FRAU_EBER.antwort.every((l) => l.includes('Frau Eber war das Schlimmste')), 'jede Antwort ist Adams Satz aus Malta');
  ok(DURCHSAGE_ANTWORT.eber.every((l) => l.includes('ersten zehn Minuten')), 'die Antwort auf die Durchsage ist Adams Satz aus Magdeburg');
  ok(FRAU_EBER.echo.length >= MEMES.eberEcho[1] + 3, 'genug Zeilen zum Schimpfen, damit es sich nicht wiederholt');
  // (die anderen Durchsagen mit Adams Antwort von damals: antworten-test)
  const ds = DURCHSAGEN.filter((d) => d.adam === 'eber');
  ok(ds.length === 1 && ds[0].text.includes('Frau Eber'), 'die Durchsage von Meister Pünktlich mit Antwort');
  for (const d of ds) {
    ok(d.text.length <= 98 && d.text.split(/(?<=[.!?])\s/).every((s) => s.length <= 78), `Durchsage zu lang: ${d.text}`);
  }
}

// --- im Stream: einmal die Frage, die Antwort von Mini Adam, dann zwei bis drei Leute ----------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const g = sim.game;
  // (sie kommt nur in etwa jedem zwanzigsten Stream: hier ist es einer davon)
  g.memes.eberStream = true;
  sim.step(MEMES.eber[1] * 2 + 400);
  const chat = sim.log.chat;
  const fragen = chat.filter((m) => FRAU_EBER.frage.includes(m.text));
  ok(fragen.length === 1, `Frau-Eber-Frage ${fragen.length}-mal statt einmal`);
  const i = chat.indexOf(fragen[0]);
  const danach = chat.slice(i + 1).filter((m) => m.t - fragen[0].t < 20);
  const antwort = danach.find((m) => FRAU_EBER.antwort.includes(m.text));
  ok(antwort && antwort.name !== fragen[0].name, 'ein anderer Zuschauer antwortet');
  const echo = danach.filter((m) => FRAU_EBER.echo.includes(m.text));
  ok(echo.length >= MEMES.eberEcho[0] && echo.length <= MEMES.eberEcho[1], `${echo.length} schimpfen statt ${MEMES.eberEcho.join(' bis ')}`);
  ok(new Set(echo.map((m) => m.text)).size === echo.length, 'zweimal dieselbe Zeile');
  ok(echo.every((m) => antwort && m.t > antwort.t), 'geschimpft wird erst nach der Antwort');
  console.log(`  Frage nach ${Math.round(fragen[0].t)} s: „${fragen[0].text}“ → „${antwort && antwort.text}“ → ${echo.map((m) => '„' + m.text + '“').join(', ')}`);

  // --- die Durchsage: danach antwortet ein Zuschauer mit Adams Worten --------------------------------------------------------------
  const k = ALL.findIndex((d) => d.adam === 'eber');
  // Eine ältere, schon bezahlte Durchsage spricht zuerst, und solange kauft niemand die nächste. (Rüttel 2: Sie wartete
  // hinter Brunnen, Folge und Studio, und die neue kam erst nach 90,5 s, eine halbe Sekunde nach der alten Grenze.)
  const LANGE = 600;
  for (let sek = 0; sek < LANGE && (g.ds.pending || g.ds.extra); sek++) sim.step(1);
  ok(!g.ds.pending && !g.ds.extra, `Eine bezahlte Durchsage wartet seit ${LANGE} s`);
  const n0 = chat.length;
  const s0 = sim.log.speak.length;
  g.ds.draw = () => (g.ds.count++, k);
  g.T.durchsage = 0;
  // Erst auf die neue Durchsage warten. Dieselbe Zeile kann im langen Stream schon einmal gelaufen sein.
  // Szenen (eine Folge, ein Ladestopp) verschieben den Beginn: Wie lange sie dauern, prüft dieser Prüfstand nicht, die
  // Grenze ist nur dafür da, dass er endet. Der Chat reagiert erst nach dem Satz.
  let gesagt;
  for (let sek = 0; sek < LANGE && !gesagt; sek++) {
    sim.step(1);
    gesagt = sim.log.speak.slice(s0).find((s) => s.who === 'durchsage' && s.text === ALL[k].text);
  }
  ok(!!gesagt, 'Durchsage von Meister Pünktlich nicht gesprochen');
  const ende = g.said.end;
  if (gesagt) sim.step(Math.max(0, ende - g.t) + 2);
  const ant = chat.slice(n0).find((m) => gesagt && m.t >= gesagt.t && DURCHSAGE_ANTWORT.eber.includes(m.text));
  ok(gesagt && ant && ant.t > ende && ant.t <= ende + 2, 'die Antwort fehlt oder kommt nicht kurz nach Ende der Durchsage');
  // Mini Adam schreibt nicht in den Chat (Besitzer, 08.12.2026)
  const selbst = chat.filter((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER');
  ok(!selbst.length, `Mini Adam schreibt in den Chat: ${selbst.slice(0, 3).map((m) => m.text).join(' | ')}`);
}

// --- etwa jeder zwanzigste Stream (Besitzer, 08.12.2026: „Alle 20 Streams genügt.“) ----------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 1 });
  const m = sim.game.memes;
  let n = 0;
  const N = 4000;
  for (let s = 1; s <= N; s++) {
    m.reset(s);
    if (m.eberStream) n++;
  }
  ok(Math.abs(n / N - 1 / 20) < 0.015, `Frau Eber in ${((n / N) * 100).toFixed(1)} % der Streams statt etwa 5 %`);
  console.log(`  Frau Eber in ${((n / N) * 100).toFixed(1)} % der Streams (etwa jeder ${Math.round(N / n)}.)`);
}

console.log(`Frau Eber: ${checks - fails} von ${checks} Prüfungen grün`);
if (fails) process.exit(1);
