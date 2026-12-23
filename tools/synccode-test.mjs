// Der Sync-Code bleibt in Untertitel und Chat eine Zahl. Die Web Speech API bekommt jede Ziffer als Wort.
import assert from 'node:assert/strict';
import { makeStream } from './stream-sim.mjs';
import { setSceneContext } from '../src/scenes/context.js';
import { streamStart } from '../src/scenes/start.js';
import { Speech } from '../src/speech.js';
import { PI } from '../src/data-memes.js';

let ansage;
globalThis.window = {
  speechSynthesis: {
    getVoices: () => [{ lang: 'de-DE', name: 'Stefan' }],
    speak: (u) => { ansage = u; },
  },
};
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};

// (eigene Zeitgeber: Nach jedem Satz ist eine kleine Pause, speech.js SATZ_PAUSE. zuEnde lässt ihn enden und sie vergehen)
const zeitgeber = new Map();
let nr = 0;
globalThis.setTimeout = (fn) => (zeitgeber.set(++nr, fn), nr);
globalThis.clearTimeout = (id) => zeitgeber.delete(id);
const zuEnde = () => {
  ansage.onend();
  for (const [id, fn] of [...zeitgeber]) {
    zeitgeber.delete(id);
    fn();
  }
};

const ziffern = 'null eins zwei drei vier fünf sechs sieben acht neun'.split(' ');
for (let seed = 1; seed <= 20; seed++) {
  const { game } = makeStream({ seed });
  const speech = new Speech();
  game.speech = speech;
  let untertitel;
  game.ui.adam = (text) => { untertitel = text; };
  setSceneContext({ game, speech, ui: game.ui, state: 'charge', stateT: 0, worldT: 0 });

  streamStart();
  zuEnde(); // „Wir sind live.“
  const pruefeCode = (gruss) => {
    const { code } = game.sync.plan;
    assert.match(code, /^\d{4}$/);
    assert.equal(untertitel, `${gruss}Gebt mir eine ${code}.`);
    assert.equal(ansage.text, `${gruss}Gebt mir eine ${[...code].map((z) => ziffern[z]).join(' ')}.`);
    zuEnde();
  };
  pruefeCode('Partypeople! ');
  game.syncRuf(); // nach einem Funkloch
  pruefeCode('');

  const satz = 'Noch 1500 Meter.';
  speech.say(satz, 'adam');
  assert.equal(ansage.text, satz);
  zuEnde();
}

// Statt der Zahl schreibt manchmal einer Pi, und der Chat zählt die Dreien darin: Es müssen so viele sein, wie in seiner
// Zeile stehen. (Code-Audit 11 R70-A6, 23.12.2026: „Da sind sogar zwei Dreien drin“ stand unter 3,14159265358979323846)
{
  assert.ok(String(Math.PI).startsWith(PI.zahl.replace(',', '.').slice(0, 15)), PI.zahl);
  const gezaehlt = PI.echo.map((l) => /\b(\S+) Dreien\b/.exec(l)?.[1]).filter(Boolean);
  assert.deepEqual(gezaehlt, [ziffern[PI.zahl.split('3').length - 1]], `Dreien in ${PI.zahl}`);
}
