// Start vor dem ersten Kilometer, Reiseuhr über Mitternacht und Umschaltung bei Regen.
import assert from 'node:assert/strict';
import { makeStream } from './stream-sim.mjs';
import { START_MINUTEN, istNacht, tageslicht, dunklesDisplay } from '../src/game/tageszeit.js';
import { fmtClock } from '../src/util.js';

const { game: g } = makeStream({ seed: 7 });
const screen = () => g.screenState();
assert.equal(START_MINUTEN, 600);
assert.equal(g.clock, 600);
assert.equal(g.airtime, 0);
assert.equal(screen().clock, '10:00');
assert.equal(screen().dark, false);
g.weather.level = 0.8;
assert.equal(screen().dark, true);
g.weather.level = 0;
for (const [minute, nacht, dunkel] of [[299, true, true], [300, false, true], [359, false, true],
  [360, false, false], [1139, false, false], [1140, false, true], [1199, false, true], [1200, true, true],
  [1439, true, true], [1440, true, true], [1740, false, true], [2040, false, false]]) {
  g.clock = minute + 1440;
  assert.equal(istNacht(g.clock), nacht);
  assert.equal(dunklesDisplay(g.clock), dunkel);
  assert.equal(screen().dark, dunkel);
  assert.equal(screen().clock, fmtClock(minute));
  assert.equal(g.airtime, (g.clock - 600) * 60);
}
assert.deepEqual(tageslicht(600), { gold: 0, nacht: 0, lampen: 0 });
assert.deepEqual(tageslicht(1140).gold, 1);
assert.deepEqual(tageslicht(1200), { gold: 0, nacht: 1, lampen: 1 });
const save = {};
for (let min = 0; min < 1440; min++) {
  const phase = tageslicht(min, save);
  assert.equal(save, phase);
  assert.deepEqual(phase, tageslicht(min + 1440));
  for (const [k,v] of Object.entries(phase)) {
    assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.abs(tageslicht(min + 1)[k] - v) < 0.034);
  }
  if (istNacht(min)) assert.equal(phase.nacht, 1);
}
console.log('10-Uhr-Start, Sendezeit, Anzeige, Nacht, Mitternacht und alle 1440 Minuten geprüft.');
