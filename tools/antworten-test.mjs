// Echte Durchsagen und Adams Antwort von damals (Michael, 21.12.2026: „Bitte sorge für mehr Content aus dem
// Wissensarchiv.“): Manche Sprachdurchsage kam so schon im Stream, und Adam hat darauf geantwortet. Im Spiel schreibt dann
// ein Zuschauer seine Worte in den Chat (Feld adam in data.js DURCHSAGEN und data-orte-durchsagen.js, die Antworten in
// data-memes.js DURCHSAGE_ANTWORT, game/memes.js durchsageAntwort). Geprüft:
// - die Texte: Jede dieser Durchsagen hat Antworten und jede Antwort eine Durchsage, je mindestens zwei verschiedene, so
//   kurz wie jede Chatzeile, keine doppelt, auch in keinem Vorrat des Chats;
// - im Stream: Nach jeder schreibt genau ein Zuschauer, nie Mini Adam, eine Antwort aus ihrer Liste, kurz nachdem sie
//   verklungen ist, und nie eine zu einer anderen Durchsage oder ohne eine.
//   node tools/antworten-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT } from '../src/data.js';
import { ORT_CHAT, LAND_CHAT } from '../src/data-orte-chat.js';
import { DURCHSAGE_ANTWORT } from '../src/data-memes.js';
import { STAPEL } from '../src/game/durchsagen.js';
import { untag } from '../src/game/parts/stream.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const MIT = STAPEL.map((d, i) => ({ ...d, i })).filter((d) => d.adam);

// --- die Texte ----------------------------------------------------------------------------------------------------------
{
  ok(MIT.length >= 2, `nur ${MIT.length} Durchsagen mit Adams Antwort – liest der Prüfstand das Feld adam noch?`);
  for (const d of MIT) ok(DURCHSAGE_ANTWORT[d.adam]?.length >= 2, `„${d.text}“: weniger als zwei Antworten unter ${d.adam}`);
  for (const k of Object.keys(DURCHSAGE_ANTWORT)) ok(MIT.some((d) => d.adam === k), `Antworten unter ${k}, aber keine Durchsage dazu`);
  const vorrat = new Set([...Object.values(CHAT), ...Object.values(ORT_CHAT), ...Object.values(LAND_CHAT)].flat(2).filter((l) => typeof l === 'string').map(untag));
  const alle = Object.values(DURCHSAGE_ANTWORT).flat();
  ok(new Set(alle).size === alle.length, `dieselbe Antwort zweimal: ${alle.filter((l, i) => alle.indexOf(l) !== i).join(' | ')}`);
  for (const l of alle) {
    ok(l.length <= 92, `Antwort zu lang für den Chat (${l.length}): ${l}`);
    ok(!vorrat.has(l), `Antwort steht auch in einem Vorrat des Chats: ${l}`);
  }
}

// --- im Stream: jede einmal, und danach Adams Worte ------------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  const g = sim.game;
  const chat = sim.log.chat;
  const antworten = new Map(Object.entries(DURCHSAGE_ANTWORT).flatMap(([k, list]) => list.map((l) => [l, k])));
  // was davon gesprochen wurde und wann es verklungen ist
  const gesagt = [];
  const weiter = (sek) => {
    for (let i = 0; i < sek; i++) {
      const vor = sim.log.speak.length;
      sim.step(1);
      for (const s of sim.log.speak.slice(vor)) {
        const d = s.who === 'durchsage' && MIT.find((x) => x.text === s.text);
        if (d) gesagt.push({ d, ende: g.said.end });
      }
    }
  };
  // (Szenen – eine Folge, ein Ladestopp – verschieben den Beginn. Wie lange sie dauern, prüft dieser Prüfstand nicht, die
  // Grenze ist nur dafür da, dass er endet)
  const LANGE = 600;
  weiter(20);
  for (const d of MIT) {
    for (let sek = 0; sek < LANGE && (g.ds.pending || g.ds.extra); sek++) weiter(1);
    // der nächste Zuschauer kauft genau diese, danach gilt wieder der Stapel
    const n = gesagt.length;
    g.ds.draw = () => (g.ds.count++, d.i);
    g.T.durchsage = 0;
    for (let sek = 0; sek < LANGE && gesagt.length === n; sek++) weiter(1);
    delete g.ds.draw;
    ok(gesagt.length > n && gesagt[n].d === d, `„${d.text}“ nicht gesprochen`);
  }
  weiter(Math.max(0, g.said.end - g.t) + 3);
  for (const { d, ende } of gesagt) {
    const danach = chat.filter((m) => m.t > ende && m.t <= ende + 2 && antworten.has(m.text));
    ok(danach.length === 1 && antworten.get(danach[0].text) === d.adam, `nach „${d.text}“: ${danach.length} Antworten (${danach.map((m) => m.text).join(' | ')})`);
  }
  const alle = chat.filter((m) => antworten.has(m.text));
  ok(alle.length === gesagt.length, `${alle.length} Antworten auf ${gesagt.length} dieser Durchsagen`);
  for (const m of alle) ok(m.name !== 'Mini Adam' && m.badge !== 'STREAMER', `„${m.text}“ schreibt Mini Adam selbst`);
  console.log(`  ${gesagt.length} Durchsagen in ${Math.round(g.t / 60)} Minuten Stream, nach jeder schreibt ein Zuschauer Adams Antwort von damals`);
}

console.log(`Adams Antworten: ${checks - fails} von ${checks} Prüfungen grün`);
if (fails) process.exit(1);
