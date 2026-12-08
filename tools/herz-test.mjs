// Prüfstand Das Münchner Herz (Besitzer, 08.12.2026, Idee 18 aus dem Wissensarchiv): Die namenlose Herz-Zuschauerin
// schickt sonst nur „❤“. Steht München im Navi, schreibt sie einmal je Stream „Hotellobby? ❤“ (Verenas Erzählung vom
// Date in einer Münchner Hotellobby). Bei anderen Zielen nie, im selben Stream nie zweimal, im nächsten Stream wieder.
// node tools/herz-test.mjs
import { readFileSync } from 'node:fs';
import { CREW } from '../src/data.js';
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

ok(CREW.herzMuenchen === 'Hotellobby? ❤', `Münchner Herz: ${CREW.herzMuenchen}`);
ok(readFileSync(new URL('../src/data.js', import.meta.url), 'utf8').includes('https://www.twitch.tv/videos/2906839726'), 'Quelle (Verenas VOD) fehlt');

const herz = (sim) => sim.log.chat.filter((c) => c.name === CREW.heart && c.text === CREW.herzMuenchen);
for (const seed of [1, 2]) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  const g = sim.game;
  sim.step(30);
  g.auction.said = null;
  g.announceTarget({ name: 'Augsburg' });
  sim.step(CREW.herzAfter + 2);
  ok(herz(sim).length === 0, `Saat ${seed}: Herz schreibt bei Augsburg`);
  g.auction.said = null;
  const t0 = g.t;
  g.announceTarget({ name: 'München' });
  sim.step(CREW.herzAfter + 2);
  const h = herz(sim);
  ok(h.length === 1 && h[0].t >= t0 + CREW.herzAfter - 0.5, `Saat ${seed}: ${h.length}-mal „${CREW.herzMuenchen}“ nach München im Navi`);
  g.auction.said = null;
  g.announceTarget({ name: 'München' });
  sim.step(CREW.herzAfter + 2);
  ok(herz(sim).length === 1, `Saat ${seed}: Münchner Herz zweimal im selben Stream`);
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
