// Prüfstand „Neue Autobahn und Dörfer in Raten“ (#549, 29.12.2026): 200 m hinter der Auffahrt in Hamburg stand das Bild auf
// dem Laptop des Eigentümers zweimal 35 ms. In diesem Augenblick erscheint 1.700 m weiter die Autobahn, alle Abschnitte
// neben ihr entstanden im selben Bild, und im ersten Dorf alle Häuser am Stück. Jetzt kommt in jedem
// zweiten Bild ein Abschnitt dazu, und wo ein Dorf steht, wartet er, bis dessen Häuser in Raten fertig sind (scenery.js update, dorfBereit).
//   1. Unterwegs entsteht kein Haus am Stück
//   2. Nach dem Wechsel der Autobahn entstehen die Abschnitte in vielen Bildern, sind aber bald alle da, lange vor dem Wagen
//   3. Der fernste Abschnitt wartet höchstens 100 m
//   4. Ohne Zeitgrenze (Bildproben) und am Start einer Fahrt entsteht wie früher alles im selben Bild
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
let gebautJetzt = 0;
const { baueDorf, buildSlot } = W.scenery;
W.scenery.baueDorf = function (...a) {
  if (wo) doerfer++;
  return baueDorf.apply(this, a);
};
W.scenery.buildSlot = function (...a) {
  gebautJetzt++;
  return buildSlot.apply(this, a);
};
let wechsel = 0;
let viele = 0; // so viele Abschnitte höchstens in einem Bild gleich nach dem Wechsel
let lange = 0; // so viele Meter dauerte es höchstens, bis alle standen
let spaet = 0; // so viele Meter wartete der fernste Abschnitt höchstens
let neu = 0; // so viele Meter blieb ein Abschnitt, den eine neue Planung verändert, höchstens stehen
let altSeit = -1;
const { reset } = W.scenery;
let seit = -1;
W.scenery.reset = function (sofort) {
  if (wo && sofort === false) seit = W.p.s;
  return reset.call(this, sofort);
};
const fern = () => W.xxl.view.role === 'ahead' && W.xxl.view.secs[0].s0 - W.p.s > 900;
const alleDa = () => {
  const k0 = Math.floor(W.p.s / 100);
  for (let k = Math.max(0, k0 - 2); k <= k0 + 17; k++) if (!W.scenery.slots.some((q) => q.k === k && !q.alt)) return k;
  return -1;
};
for (const ort of ['Hamburg', 'München', 'Eisenach', 'Erlensee']) {
  // (was am Start schon zu sehen ist, muss im ersten Bild ganz dastehen)
  wo = '';
  W.start(G.places.find((p) => p.name === ort));
  W.step(1.2, 36);
  // (der allererste Abgleich zählt die Autobahn vor dem Ort noch als fern, wenn sie über einen Kilometer weit weg beginnt)
  ok(!W.xxl.view || fern() || alleDa() < 0, `${ort}: Nach dem ersten Bild fehlt der Abschnitt ${alleDa()}`);
  if (alleDa() >= 0) seit = W.p.s;
  for (let i = 0; i < 2000; i++) {
    wo = `${ort}, ${Math.round(W.p.s)} m`;
    gebautJetzt = 0;
    W.step(1.2, 36);
    const fehlt = alleDa();
    if (W.scenery.slots.some((q) => q.alt)) altSeit = altSeit < 0 ? W.p.s : altSeit;
    else {
      if (altSeit >= 0) neu = Math.max(neu, W.p.s - altSeit);
      altSeit = -1;
    }
    if (seit >= 0) {
      if (W.scenery.track.visible) viele = Math.max(viele, gebautJetzt);
      if (fehlt >= 0) lange = Math.max(lange, W.p.s - seit);
      else {
        seit = -1;
        wechsel++;
      }
    } else if (fehlt >= 0) spaet = Math.max(spaet, fehlt === Math.floor(W.p.s / 100) + 17 ? W.p.s % 100 : 0);
  }
  ok(seit < 0, `${ort}: Nach dem Wechsel der Autobahn fehlen Abschnitte bis zum Ende`);
}
ok(wechsel >= 2, `nur ${wechsel} Wechsel der Autobahn auf dem Weg`);
ok(viele <= 1, `nach einem Wechsel ${viele} Abschnitte in einem Bild`);
ok(lange < 400, `nach einem Wechsel fehlte noch ${lange.toFixed(0)} m weit ein Abschnitt`);
ok(neu < 60, `nach einer neuen Planung stand ${neu.toFixed(0)} m weit noch ein alter Abschnitt`);
ok(spaet < 100, `unterwegs fehlte ein Abschnitt ${spaet.toFixed(0)} m weit`);
ok(doerfer >= 8, `nur ${doerfer} Abschnitte mit Dorf auf dem Weg`);
ok(inRaten.size >= 6, `nur ${inRaten.size} Häuser in Raten gebaut`);
ok(!amStueck.size, `am Stück gebaut: ${[...amStueck].map((x) => x.join(' bei ')).join('; ')}`);
// ohne Zeitgrenze ist nach dem Wechsel gleich alles da
W.xxl.raten.ms = Infinity;
W.scenery.reset(false);
W.scenery.update(W.p.s, 0);
ok(alleDa() < 0, `ohne Zeitgrenze fehlt nach dem Wechsel der Abschnitt ${alleDa()}`);

if (fails) {
  console.error(`dorfvoraus-test: ${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`dorfvoraus-test: alles grün (${wechsel} Wechsel der Autobahn, höchstens ${viele} Abschnitte je Bild, nach ${lange.toFixed(0)} m alle da; ${doerfer} Abschnitte mit Dorf, ${inRaten.size} Häuser in Raten)`);
