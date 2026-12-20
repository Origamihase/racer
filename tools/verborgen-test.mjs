// Prüfstand verborgene Seite: Geht die Seite in den Hintergrund (visibilitychange, document.hidden), schweigt jede Tonquelle –
// in jedem Zustand des Spiels, nicht nur in der Fahrt: die Geräusche (Audio-Kontext), das Autoradio und die
// Sprachausgabe. Im verborgenen Tab läuft keine Bildschleife (requestAnimationFrame) – was dort trotzdem weiterspricht
// oder losspielt, hört der Spieler, ohne dass das Spiel weitergeht. (Audit 11 R10-T1, 19.12.2026: Die Sprachausgabe hielt
// nur pause an, und das gilt nur in der Fahrt; in Startszene, Abspann und Titel sprach sie im Hintergrund weiter, und das
// Ende einer Liedansage im Abspann ließ das Lied im verborgenen Tab losspielen.)
// Geprüft wird der echte Hörer aus main.js (samt pause) mit echter Sprachausgabe (speech.js) und echtem Radio (radio.js)
// an Attrappen von Sprachausgabe, <audio>-Element und Audio-Kontext, mit einer Spieluhr statt setTimeout.
//   node tools/verborgen-test.mjs
import { readFileSync } from 'node:fs';
import { Speech } from '../src/speech.js';
import { Radio, RADIO } from '../src/radio.js';
import { Audio } from '../src/audio.js';
import { mainSource } from './lib/main-source.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const mainSourceText = mainSource();
const hoerer = /document\.addEventListener\('visibilitychange', \(\) => \{\n([\s\S]*?)\n\}\);/.exec(main);
const pauseFn = /\nfunction pause\(\) \{\n([\s\S]*?)\n\}/.exec(main);
ok(hoerer && pauseFn, 'main.js: Hörer visibilitychange oder function pause() nicht gefunden – Muster anpassen');
// (R11-D1: das Ende des Streams, wenn ein anderer Tab einen beginnt – main/tabs.js sync, im verborgenen Tab)
const endHere = /\n    endHere: \(\) => \{\n([\s\S]*?)\n    \},/.exec(main);
const resumeFn = /\nfunction resume\(\) \{\n([\s\S]*?)\n\}/.exec(main);
ok(endHere && resumeFn, 'main.js: Haken endHere oder function resume() nicht gefunden – Muster anpassen');

// (pause() fragt seit PR 270 im ruhigen Moment nach, ob Verena live ist – src/verena.js; hier ohne Netz: nichts)
globalThis.verenaPruefen = () => {};

/** Den Hörer aus main.js mit den Teilen in scope ausführen (pause wie in main.js, paused und state aus scope). */
const lauf = (scope) => {
  // (with: paused und state liest der Hörer wie in main.js aus dem Modul, hier aus scope)
  scope.pause = new Function('scope', `with (scope) { ${pauseFn[1]} }`).bind(null, scope);
  return new Function('scope', `with (scope) { ${hoerer[1]} }`)(scope);
};

const ZUSTAENDE = ['title', 'charge', 'drive', 'ending', 'over'];

if (hoerer && pauseFn) {
  const saved = { window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance, perf: performance.now, st: globalThis.setTimeout, ct: globalThis.clearTimeout };
  // Spieluhr: performance.now und setTimeout (Sprachausgabe) laufen nur mit advance
  let uhr = 1000;
  let timers = [];
  let tid = 0;
  performance.now = () => uhr;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: uhr + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((t) => t.id !== id));
  const advance = (ms) => {
    const end = uhr + ms;
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      const t = timers[0];
      if (!t || t.at > end) break;
      timers.shift();
      uhr = Math.max(uhr, t.at);
      t.fn();
    }
    uhr = end;
  };
  try {
    for (const state of ZUSTAENDE) {
      // die Sprachausgabe des Browsers: spricht einen Satz nach dem anderen; angehalten (pause) spricht sie nicht zu Ende
      const log = [];
      const engine = {
        cur: null, q: [], paused: false, hidden: false,
        getVoices: () => [{ name: 'Anna', lang: 'de-DE' }],
        speak(u) {
          if (this.hidden) log.push(`spricht im Hintergrund „${u.text}“`);
          this.q.push(u);
          this.next();
        },
        next() {
          if (this.cur || this.paused || !this.q.length) return;
          this.cur = this.q.shift();
        },
        cancel() {
          const alle = [this.cur, ...this.q].filter(Boolean);
          this.cur = null;
          this.q = [];
          for (const u of alle) u.onerror?.();
        },
        pause() {
          this.paused = true;
        },
        resume() {
          this.paused = false;
          this.next();
        },
        /** sekunden lang sprechen: Was dran ist und nicht angehalten, spricht zu Ende (im Hintergrund wie im Browser). */
        sprich(sekunden) {
          for (let i = 0; i < sekunden * 4; i++) {
            if (this.cur && !this.paused) {
              if (this.hidden) log.push(`spricht im Hintergrund „${this.cur.text}“`);
              const u = this.cur;
              this.cur = null;
              u.onend?.();
              this.next();
            }
            advance(250);
          }
        },
      };
      globalThis.window = { speechSynthesis: engine };
      globalThis.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      const speech = new Speech();
      // das Radio: Bananensaft Boost wartet auf seine Ansage (wie im Stream und im Abspann, main.js radioCycle)
      const el = {
        src: '', paused: true, muted: false, volume: 1, currentTime: 0,
        addEventListener() {},
        removeAttribute(k) {
          if (k === 'src') this.src = '';
        },
        load() {},
        play() {
          if (engine.hidden) log.push(`Radio spielt im Hintergrund (${this.src})`);
          this.paused = false;
          return Promise.resolve();
        },
        pause() {
          this.paused = true;
        },
      };
      const radio = new Radio(() => el);
      radio.tune(RADIO.stations.findIndex((s) => s.id === 'bananensaft'), { cue: true });
      // der Audio-Kontext
      const audio = new Audio(() => null);
      const ctx = { state: 'running', suspend: () => ((ctx.state = 'suspended'), Promise.resolve()), resume: () => ((ctx.state = 'running'), Promise.resolve()) };
      audio.ctx = ctx;
      // die Ansage spricht, ein weiterer Satz wartet; an ihrem Ende beginnt das Lied (radio.release)
      const tuned = radio.tuned;
      speech.say('Bananensaft Boost, von Origamihase.', 'sprachstudio', { priority: true, stale: 8, onEnd: () => radio.release(tuned), onDrop: () => radio.release(tuned) });
      speech.say('Das war ein schöner Stream.', 'board', { priority: true });
      ok(engine.cur?.text === 'Bananensaft Boost, von Origamihase.' && radio.status === 'ansage', `${state}: Ausgangslage (spricht „${engine.cur?.text}“, Radio ${radio.status})`);
      const scope = {
        document: { hidden: true }, state, paused: false, audio, radio, speech,
        input: { releaseAll() {} }, menus: { show() {} }, game: {}, ui: { anhalten() {} },
        leaveShot() {}, storeInterim() {}, verenaPruefen() {},
      };
      engine.hidden = true;
      lauf(scope);
      // zwanzig Sekunden im Hintergrund (ohne Bildschleife: radio.update läuft nicht)
      engine.sprich(20);
      ok(!log.length, `${state}: im Hintergrund – ${log.join('; ')}`);
      ok(ctx.state === 'suspended', `${state}: Audio-Kontext läuft im Hintergrund weiter (${ctx.state})`);
      ok(el.paused, `${state}: Radio läuft im Hintergrund weiter`);
      // wieder da: Außerhalb der Pause spricht die Sprachausgabe weiter, und nach der Ansage beginnt das Lied
      engine.hidden = false;
      scope.document.hidden = false;
      lauf(scope);
      ok(ctx.state === 'running', `${state}: Audio-Kontext nach der Rückkehr nicht fortgesetzt (${ctx.state})`);
      if (scope.paused) {
        ok(engine.paused && speech.paused, `${state}: In der Pause spricht die Sprachausgabe nach der Rückkehr weiter`);
        speech.pause(false);
      } else ok(!engine.paused && !speech.paused, `${state}: Die Sprachausgabe spricht nach der Rückkehr nicht weiter`);
      engine.sprich(5);
      ok(!el.paused && radio.status !== 'ansage', `${state}: Nach der Ansage beginnt das Lied nicht (Radio ${radio.status})`);
      speech.stopAll();
      timers = [];
    }
    // Im verborgenen Tab endet der Stream, weil in einem anderen einer beginnt (main/tabs.js sync → endHere: Game.end gibt
    // mit speech.stopAll und radioFrei das Lied frei, das auf seine Ansage wartete). Es spielt erst nach der Rückkehr.
    // (Audit 11 R11-D1, 19.12.2026: Bananensaft Boost spielte im verborgenen Tab, über dem Stream im anderen.)
    for (const state of ['charge', 'drive']) {
      if (!endHere || !resumeFn) break;
      const log = [];
      const engine = { hidden: false, getVoices: () => [{ name: 'Anna', lang: 'de-DE' }], speak(u) {
        if (this.hidden) log.push(`spricht im Hintergrund „${u.text}“`);
      }, cancel() {}, pause() {}, resume() {} };
      globalThis.window = { speechSynthesis: engine };
      const speech = new Speech();
      const el = { src: '', paused: true, muted: false, volume: 1, currentTime: 0, addEventListener() {}, removeAttribute() {}, load() {},
        play() {
          if (engine.hidden) log.push(`Radio spielt im Hintergrund (${this.src})`);
          this.paused = false;
          return Promise.resolve();
        },
        pause() {
          this.paused = true;
        } };
      const radio = new Radio(() => el);
      radio.tune(RADIO.stations.findIndex((s) => s.id === 'bananensaft'), { cue: true });
      const tuned = radio.tuned;
      let radioDone = () => radio.release(tuned);
      speech.say('Bananensaft Boost, von Origamihase.', 'sprachstudio', { priority: true, onEnd: () => radio.release(tuned), onDrop: () => radio.release(tuned) });
      const audio = new Audio(() => null);
      audio.ctx = { state: 'running', suspend: () => Promise.resolve(), resume: () => Promise.resolve() };
      const game = { over: null, end(reason) {
        this.over = { reason };
        speech.stopAll();
        radioDone?.();
        radioDone = null;
      } };
      const scope = {
        document: { hidden: true }, state, paused: false, audio, radio, speech, game, ctxLost: false,
        input: { releaseAll() {}, endFrame() {} }, menus: { show() {}, hide() {} }, ui: { anhalten() {} },
        leaveShot() {}, storeInterim() {}, bookRun() {}, grafikHinweis() {}, verenaPruefen() {},
      };
      scope.resume = new Function('scope', `with (scope) { ${resumeFn[1]} }`).bind(null, scope);
      engine.hidden = true;
      lauf(scope);
      new Function('scope', `with (scope) { ${endHere[1]} }`)(scope);
      ok(game.over?.reason === 'tab' && !log.length && el.paused, `${state}, Streamende aus einem anderen Tab: im Hintergrund – ${log.join('; ') || (el.paused ? '' : 'Radio läuft')}`);
      engine.hidden = false;
      scope.document.hidden = false;
      lauf(scope);
      ok(!el.paused, `${state}, Streamende aus einem anderen Tab: Nach der Rückkehr spielt das freigegebene Lied nicht`);
      speech.stopAll();
    }
    // Die Pause öffnet nur in der Fahrt eines laufenden Streams: nicht über einem beendeten. Nach „Stream beenden“ steht
    // die Fahrt bis zum nächsten Bild noch in 'drive'; ein pause() dazwischen (dieser Hörer, Vollbild-Ende,
    // Kontextverlust – alle über function pause, die einzige Stelle, die die Pause öffnet) stellte die Pause über den
    // beendeten Stream, und „Neustart“ daraus buchte ihn nie (Code-Audit 11 R19-D1, 19.12.2026: Keim 3, 956,30 € weg).
    {
      ok((mainSourceText.match(/menus\.show\('pause'/g) || []).length === 1 && (mainSourceText.match(/\bpaused = true/g) || []).length === 1, "main.js: Die Pause öffnet nicht mehr nur in function pause – Prüfung anpassen");
      for (const state of ZUSTAENDE) {
        for (const over of [null, { reason: 'quit' }]) {
          for (const paused of [false, true]) {
            let gezeigt = 0;
            const scope = { state, paused, game: { over }, ui: { anhalten() {} }, input: { releaseAll() {} }, speech: { pause() {} }, menus: { show: (n) => n === 'pause' && gezeigt++ } };
            new Function('scope', `with (scope) { ${pauseFn[1]} }`)(scope);
            const soll = state === 'drive' && !over && !paused;
            ok(gezeigt === (soll ? 1 : 0) && scope.paused === (soll || paused), `pause() in ${state}${over ? ', Stream beendet' : ''}${paused ? ', schon in der Pause' : ''}: ${gezeigt}-mal geöffnet, paused ${scope.paused} (soll ${soll ? 'öffnen' : 'nichts tun'})`);
          }
        }
      }
    }
    // Gegenprobe: ein Hörer, der die Sprachausgabe nur über pause anhält (der Stand vor R10-T1), fällt im Abspann auf
    {
      const alt = hoerer[1].replace(/\n\s*speech\.pause\(true\);/, '').replace(/\n\s*if \(!paused\) speech\.pause\(false\);/, '');
      ok(alt !== hoerer[1], 'Gegenprobe: Die Zeile speech.pause im Hörer nicht gefunden');
      let gesprochen = 0;
      const engine = { getVoices: () => [{ name: 'Anna', lang: 'de-DE' }], speak: (u) => (gesprochen++, u), cancel() {}, pause() {}, resume() {} };
      globalThis.window = { speechSynthesis: engine };
      const speech = new Speech();
      const scope = { document: { hidden: true }, state: 'over', paused: false, audio: new Audio(() => null), radio: new Radio(() => null), speech, input: { releaseAll() {} }, menus: { show() {} }, ui: { anhalten() {} }, leaveShot() {}, storeInterim() {} };
      scope.pause = new Function('scope', `with (scope) { ${pauseFn[1]} }`).bind(null, scope);
      new Function('scope', `with (scope) { ${alt} }`)(scope);
      speech.say('Satz im Abspann.', 'board');
      ok(gesprochen === 1 && !speech.paused, 'Gegenprobe: Ohne die Zeile spricht der Abspann im Hintergrund nicht – die Prüfung sieht es nicht');
      speech.stopAll();
    }
  } finally {
    globalThis.window = saved.window;
    globalThis.SpeechSynthesisUtterance = saved.utt;
    performance.now = saved.perf;
    globalThis.setTimeout = saved.st;
    globalThis.clearTimeout = saved.ct;
  }
}

console.log(`Verborgene Seite: ${checks - fails}/${checks} Prüfungen bestanden (${ZUSTAENDE.join(', ')})`);
if (fails) process.exit(1);
