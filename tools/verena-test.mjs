// Prüfstand Das Live-Herz (Besitzer, 19.12.2026): Ist Verena gerade auf Twitch live (src/verena.js, decapi.me), schreibt
// ein Zuschauer einmal je Stream „🔴 Oh, Verena ist gerade live ❤“ – frühestens CREW.verenaAb Sekunden nach dem Start, nie zweimal, nie wenn
// Verena nicht live ist oder die Antwort zu alt ist. Gefragt wird nie im Prüfstand und nie während der Fahrt.
// node tools/verena-test.mjs
import { readFileSync } from 'node:fs';
import { CREW } from '../src/data.js';
import { VERENA, liveAusAntwort, verenaLive, verenaSetzen } from '../src/verena.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// Antworten von decapi.me (so am 19.12.2026 gesehen: live „1 hour, 6 minutes, 39 seconds“, sonst „verena is offline“)
for (const [text, live] of [
  ['1 hour, 6 minutes, 39 seconds', true], ['45 seconds', true], ['2 days, 1 hour', true], ['12 minutes, 3 seconds\n', true],
  ['verena is offline', false], ['', false], [null, false], ['User not found: verena', false],
  ['An error occurred retrieving uptime for verena', false], ['<html>502 Bad Gateway</html>', false], ['Rate limit exceeded', false],
]) ok(liveAusAntwort(text) === live, `Antwort „${text}“ gelesen als ${!live ? 'live' : 'nicht live'}`);

ok(VERENA.url === 'https://decapi.me/twitch/uptime/verena', `Adresse ${VERENA.url}`);
ok(VERENA.every >= 5 * 60 * 1000, 'zu oft gefragt');
ok(CREW.verenaLive === '🔴 Oh, Verena ist gerade live ❤', `Live-Herz: ${CREW.verenaLive}`);
ok(readFileSync(new URL('../src/data.js', import.meta.url), 'utf8').includes('https://www.twitch.tv/verena'), 'Quelle (Verenas Kanal) fehlt');
// gefragt wird nur in ruhigen Momenten: Titel, Pause, Startszene – nie im Bildtakt
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
ok((main.match(/verenaPruefen\(\)/g) || []).length === 4, 'verenaPruefen an anderen Stellen als Titel (2), Pause, Startszene');
const spiel = readFileSync(new URL('../src/game/parts/stream.js', import.meta.url), 'utf8');
ok(!spiel.includes('verenaPruefen'), 'die Fahrt selbst fragt nach');

const live = (sim) => sim.log.chat.filter((c) => c.text === CREW.verenaLive);
for (const seed of [1, 2]) {
  // nicht live: nie
  verenaSetzen(false);
  let sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  sim.step(240);
  ok(live(sim).length === 0, `Saat ${seed}: Live-Herz, obwohl Verena nicht live ist`);
  // live, aber die Antwort ist zu alt: nie
  verenaSetzen(true, performance.now() - VERENA.gilt - 1000);
  sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  sim.step(240);
  ok(live(sim).length === 0, `Saat ${seed}: Live-Herz aus einer alten Antwort`);
  // live: genau einmal, nach verenaAb, von einem Zuschauer (nicht der Herz-Zuschauerin)
  verenaSetzen(true);
  sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  sim.step(CREW.verenaAb - 5);
  ok(live(sim).length === 0, `Saat ${seed}: Live-Herz vor ${CREW.verenaAb} s`);
  sim.step(600);
  const h = live(sim);
  ok(h.length === 1 && h[0].name !== CREW.heart, `Saat ${seed}: ${h.length}-mal „${CREW.verenaLive}“ (Name ${h[0]?.name})`);
  ok(verenaLive(), 'Stand verloren');
}
verenaSetzen(false);

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
