// Prüfstand „Dörfer neben der Autobahn vorab“ (#549, 29.12.2026): 200 m hinter der Auffahrt in Hamburg stand das Bild auf dem
// Laptop des Eigentümers zweimal 35 ms: Im Abschnitt mit dem ersten Dorf entstanden dessen Häuser am Stück. Jetzt baut die
// Szenerie sie in Raten, solange der Wagen den Abschnitt davor fährt (scenery.js dorfVoraus).
// Fährt mit der ganzen Welt (ohne Grafik) und 4 ms Bauzeit je Bild los und merkt sich, wo welches Haus gebaut wird.
// node tools/dorfvoraus-test.mjs
import { readFileSync } from 'node:fs';
import { makeWorld, G } from './lib/xxlwelt.mjs';
import { RATE_MS } from '../src/world/xxl/raten.js';

const { BAUTEN } = await import('../src/world/kit/dorfbauten.js');
Error.stackTraceLimit = 80;
let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('  FEHLER: ' + msg);
};

const W = makeWorld({ traffic: false, gegen: false });
W.xxl.raten.ms = RATE_MS;
W.scenery.raten = W.xxl.raten; // (wie main.js)
ok(/^scenery\.raten = xxl\.raten;$/m.test(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')), 'main.js gibt der Szenerie die Raten der Welt nicht');

const amStueck = new Map(); // was in einem Abschnitt am Stück entstand: Haus → wo
const inRaten = new Set();
let wo = '';
for (const name in BAUTEN) {
  const { baue } = BAUTEN[name];
  BAUTEN[name].baue = (...a) => {
    if (!new Error().stack.includes('baueDorf')) inRaten.add(name);
    else if (wo) amStueck.set(name, wo);
    return baue(...a);
  };
}
let doerfer = 0;
const { baueDorf } = W.scenery;
W.scenery.baueDorf = function (...a) {
  if (wo) doerfer++;
  return baueDorf.apply(this, a);
};
for (const ort of ['Hamburg', 'München', 'Eisenach', 'Erlensee']) {
  // (was am Start schon zu sehen ist, muss im ersten Bild ganz dastehen)
  wo = '';
  W.start(G.places.find((p) => p.name === ort));
  W.step(1.2, 36);
  for (let i = 0; i < 2000; i++) {
    wo = `${ort}, ${Math.round(W.p.s)} m`;
    W.step(1.2, 36);
  }
}
ok(doerfer >= 8, `nur ${doerfer} Abschnitte mit Dorf auf dem Weg`);
ok(inRaten.size >= 6, `nur ${inRaten.size} Häuser in Raten gebaut`);
ok(!amStueck.size, `am Stück gebaut: ${[...amStueck].map((x) => x.join(' bei ')).join('; ')}`);

if (fails) {
  console.error(`dorfvoraus-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`dorfvoraus-test: alles grün (${doerfer} Abschnitte mit Dorf, ${inRaten.size} Häuser, alle in Raten vorab)`);
