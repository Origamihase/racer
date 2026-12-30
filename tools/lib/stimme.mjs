// Hörbare Stimmen für Prüfstände ohne Browser: die echte Warteschlange (src/speech.js) mit deutschen Stimmen, deren Sätze
// auf der Spielzeit dauern. In Node ist die Sprachausgabe sonst stumm (Speech.hoerbar ist falsch), und eine Szene, die auf
// ihre Sätze wartet (game/automatenrede.js), läuft in ihrem Takt daneben her.
import { Speech, estimateSpeech } from '../../src/speech.js';

const STIMMEN = ['Anna', 'Petra', 'Markus', 'Yannick', 'Conrad'].map((name) => ({ lang: 'de-DE', name }));

/**
 * f({ spricht, takt }) mit hörbaren Stimmen. tempo: so viel länger als geschätzt dauert jeder Satz · stumm: das Gerät hat
 * keine deutsche Stimme (die Sätze laufen mit geschätzter Dauer still durch).
 * spricht(g): das Spiel g (oder ein kleiner Gastgeber mit t) bekommt eine Sprachausgabe auf seiner Uhr; Ergebnis: was
 * gesprochen wurde, der Reihe nach: [{ text, voice, szene, ds, von, bis, ganz }] (szene: der Satz gehört zu einer Szene;
 * ds: eine Sprachdurchsage der Zuschauer; bis null: spricht noch; ganz: zu Ende gesprochen).
 * takt(): nach jedem Schritt des Spiels – was auf dieser Uhr fällig ist.
 */
export function mitStimme(f, { tempo = 1, stumm = false } = {}) {
  const alt = { now: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  let uhr = { t: 0 };
  let timers = [];
  let nr = 0;
  const jetzt = () => uhr.t * 1000;
  performance.now = jetzt;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++nr, at: jetzt() + Math.max(0, ms), fn }), nr);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => (stumm ? [] : STIMMEN),
      speak: (u) => u.text && globalThis.setTimeout(() => u.onend?.(), estimateSpeech(u.text, u.rate) * tempo * 1000),
      cancel() {},
      pause() {},
      resume() {},
    },
  };
  const takt = () => {
    for (let k = 0; k < 200; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > jetzt()) return;
      timers.shift().fn();
    }
  };
  const spricht = (g) => {
    uhr = g;
    timers = [];
    const sp = new Speech();
    const gesagt = [];
    const beginne = sp.beginne.bind(sp);
    sp.beginne = (item) => {
      const satz = { text: item.text, voice: item.voiceKey, szene: !!item.opts.scene, ds: !!item.opts.ds, von: g.t, bis: null, ganz: false };
      gesagt.push(satz);
      const { onEnd, onDrop } = item.opts;
      let weg = false;
      item.opts = {
        ...item.opts,
        onDrop: () => {
          weg = true;
          onDrop?.();
        },
        onEnd: (ganz = true) => {
          Object.assign(satz, { bis: g.t, ganz: !weg && ganz });
          onEnd?.(ganz);
        },
      };
      beginne(item);
    };
    g.speech = sp;
    return gesagt;
  };
  try {
    return f({ spricht, takt });
  } finally {
    performance.now = alt.now;
    Object.assign(globalThis, { setTimeout: alt.setTimeout, clearTimeout: alt.clearTimeout, window: alt.window, SpeechSynthesisUtterance: alt.utt });
    if (alt.window === undefined) delete globalThis.window;
    if (alt.utt === undefined) delete globalThis.SpeechSynthesisUtterance;
  }
}
