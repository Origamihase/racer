// Start vor dem ersten Kilometer, Reiseuhr über Mitternacht und Umschaltung bei Regen.
import assert from 'node:assert/strict';
import { makeStream } from './stream-sim.mjs';
import { START_MINUTEN, istHell, istNacht, istPrimetime, tageslicht, dunklesDisplay, wirdDunkel } from '../src/game/tageszeit.js';
import { fmtClock } from '../src/util.js';
import { CHAT, SCHOENNBRUN } from '../src/data.js';
import { ABBRUCH } from '../src/data-memes.js';
import { folgeTexte } from '../src/game/brunnentexte.js';
import { places } from '../src/map/graph.js';
import { jedesKleid } from './lib/festkleider.mjs';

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
// Dunkel wird es genau, solange draußen das Licht geht, und nur abends; die beste Sendezeit geht von 20 bis 23 Uhr. Die
// Stichworte dazu folgen der Reiseuhr, auch am zweiten Tag. (Code-Audit 11 R70-A7, 23.12.2026: „Es wird echt schnell
// dunkel, wir müssen uns beeilen“ und „Primetime!“ schrieb der Chat um halb vier Uhr nachts)
{
  const gilt = { dunkelt: 0, primetime: 0, hell: 0 };
  for (let min = 0; min < 2880; min++) {
    const { nacht } = tageslicht(min);
    const abend = min % 1440 >= 720;
    assert.equal(wirdDunkel(min), abend && nacht > 0 && nacht < 1, `wirdDunkel um ${fmtClock(min)}`);
    assert.equal(istPrimetime(min), min % 1440 >= 1200 && min % 1440 < 1380, `istPrimetime um ${fmtClock(min)}`);
    g.clock = min;
    // (hell: Am Himmel steht mehr Tag als Nacht. Dann ist nie Nacht, auch nicht für spaet)
    assert.equal(istHell(min), nacht < 0.5, `istHell um ${fmtClock(min)}`);
    assert.ok(!(istHell(min) && istNacht(min)), `um ${fmtClock(min)} ist es hell und Nacht`);
    for (const k of Object.keys(gilt)) gilt[k] += g.fits(`[${k}] x`) ? 1 : 0;
    assert.equal(g.fits('[dunkelt] x'), wirdDunkel(min), `[dunkelt] um ${fmtClock(min)}`);
    assert.equal(g.fits('[primetime] x'), istPrimetime(min), `[primetime] um ${fmtClock(min)}`);
  }
  assert.deepEqual(gilt, { dunkelt: 2 * 69, primetime: 2 * 180, hell: 2 * 829 });
}
// Seit dem Start um 10 Uhr läuft fast jede Fahrt am Tag. Wer dann „Guten Abend“, „Gute Nacht“ oder „spät“ sagt, redet
// an der Reiseuhr vorbei (Durchsicht vom 21.12.2026). Solche Zeilen tragen [spaet] oder stehen als Zitat in „…“.
{
  const ABENDS = /guten abend|gute nacht|guten morgen|schon spät|ins bett|dunkel und kalt|helllicht/i;
  const ohneZitat = (l) => l.replace(/„[^“]*“/g, '');
  const alle = [];
  const sammle = (v, pfad) => {
    if (typeof v === 'string') alle.push([pfad, v]);
    else if (Array.isArray(v)) v.forEach((x) => sammle(x, pfad));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) sammle(x, `${pfad}.${k}`);
  };
  sammle(CHAT, 'CHAT');
  sammle(SCHOENNBRUN, 'SCHOENNBRUN');
  sammle(ABBRUCH, 'ABBRUCH');
  for (const p of jedesKleid(places)) {
    const { mega, chat, omi } = folgeTexte(p);
    sammle({ mega, chat, omi }, p.name);
  }
  assert.ok(alle.length > 5000, `nur ${alle.length} Zeilen gefunden`);
  // (Claudias Satz zum vollen Streamabbruch hat für den Tag eine eigene Fassung, unten geprüft)
  const falsch = alle.filter(([pfad, l]) => pfad !== 'ABBRUCH.voll' && !/^\[[^\]]*\bspaet\b/.test(l) && ABENDS.test(ohneZitat(l)));
  assert.deepEqual(falsch, [], 'Zeilen vom Abend ohne [spaet]');
  // … und umgekehrt: Einen Regenbogen gibt es nur in der Sonne, und nachts sieht niemand eine schöne Aussicht. (Code-Audit 11
  // R71-A8, 23.12.2026: „Hoffentlich kommt ein Regenbogen“ und „Schöne Aussicht!“ schrieb der Chat auch um halb drei nachts)
  const AM_TAG = /\bRegenbogen\b|\b(schöne|diese|die) Aussicht\b|\bschönen Ausblick\b/i;
  const amTag = alle.filter(([, l]) => AM_TAG.test(l));
  assert.ok(amTag.length >= 5, `nur ${amTag.length} Zeilen vom Tag gefunden`);
  assert.deepEqual(amTag.filter(([, l]) => !/^\[[^\]]*\bhell\b/.test(l)), [], 'Zeilen vom Tag ohne [hell]');
  for (const [clock, gruss, voll] of [[600, 'Tschüss, Chat!', ABBRUCH.vollTag], [1320, 'Gute Nacht, Chat!', ABBRUCH.voll]]) {
    const { game, log } = makeStream({ seed: 7 });
    game.clock = clock;
    game.finishSammel({ id: 'abbruch', name: ABBRUCH.name }, 500);
    assert.ok(log.chat.some((c) => c.text === voll), `Streamabbruch um ${fmtClock(clock)}`);
    game.end('stream');
    assert.ok(log.say.some((s) => s.text === gruss), `Streamende um ${fmtClock(clock)}: ${log.say.at(-1)?.text}`);
  }
  console.log(`${alle.length} Zeilen passen zur Reiseuhr.`);
}
console.log('10-Uhr-Start, Sendezeit, Anzeige, Nacht, Mitternacht und alle 1440 Minuten geprüft.');
