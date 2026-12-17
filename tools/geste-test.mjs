// iPhone/iPad (WebKit): Ton erst nach einer Nutzer-Geste. WebKit verwirft speechSynthesis.speak(), solange nie einer in
// einer Geste kam (still, ohne Ereignis), und ein <audio>-Element lehnt play() ohne Geste ab (NotAllowedError), bis es
// einmal in einer gestartet wurde. Das Spiel spricht und spielt aber aus der Spielschleife, aus Zeitgebern und aus dem
// Chat. (Audit 9, Befund BR2, 16.12.2026: Auf dem iPhone blieben OMI, Sprachstudio und BrunnenTV stumm, Wololo spielte
// nie, das Radio per Taste R hieß „kein Empfang“.) Darum gibt main.js in jeder Geste alles frei (geste), bis es klappt.
// 1. Wächter über ganz src/: Wer spricht (speechSynthesis.speak) oder ein <audio>-Element baut, hat eine Freigabe, und
//    main.js ruft sie in der Geste – für Tippen, Klick und Taste.
// 2. Die Freigaben selbst (Speech.unlock, Radio.unlock, Audio.unlockClip): still, an der Warteschlange vorbei, nur was
//    gerade nichts spielt, und noch einmal, wenn eine Geste nicht als Geste zählte.
// (Ob speak/play im Browser wirklich in einer echten Geste kommen, prüft die Klick-Probe, Zustand BR2.)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Speech } from '../src/speech.js';
import { Radio } from '../src/radio.js';
import { Audio } from '../src/audio.js';

const HIER = dirname(fileURLToPath(import.meta.url));
const SRC = join(HIER, '..', 'src');
let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const tick = async (n = 4) => {
  for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 0));
};

// --- 1. Wer Ton nur nach einer Geste spielen darf, wird in der Geste freigegeben ---------------------------------------
/** Datei (relativ zu src/) → der Aufruf in main.js geste, der ihre Stimme oder ihre <audio>-Elemente freigibt. */
const FREIGABE = { 'speech.js': 'speech.unlock()', 'radio.js': 'radio.unlock()', 'audio.js': 'audio.unlockClip()' };
const GESTEN = ['pointerdown', 'keydown', 'touchend', 'click'];
const BRAUCHT = /speechSynthesis\.speak\(|new window\.Audio\(|createElement\(\s*['"](audio|video)['"]/;
{
  const dateien = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? dateien(p) : p.endsWith('.js') ? [p] : [];
    });
  const main = readFileSync(join(SRC, 'main.js'), 'utf8');
  const m = /const geste = \(\) => \{([\s\S]*?)\n\};/.exec(main);
  const geste = m ? m[1] : '';
  const wer = [];
  for (const p of dateien(SRC)) {
    const name = relative(SRC, p).split('\\').join('/');
    const text = readFileSync(p, 'utf8');
    const zeilen = text.split('\n').filter((z) => BRAUCHT.test(z) && !/^\s*(\/\/|\*)/.test(z));
    if (!zeilen.length) continue;
    wer.push(name);
    const aufruf = FREIGABE[name];
    ok(aufruf && geste.includes(aufruf), `src/${name} spricht oder baut ein <audio>-Element (${zeilen[0].trim().slice(0, 70)}), aber main.js gibt es in keiner Geste frei${aufruf ? ` (${aufruf} fehlt in geste)` : ' – eine Freigabe (unlock) bauen und in main.js geste rufen, hier in FREIGABE eintragen'}`);
  }
  ok(wer.length >= 3, `nur ${wer.length} Dateien mit Stimme oder <audio>-Element gefunden (${wer}) – sucht der Wächter noch richtig?`);
  ok(/audio\.init\(\)/.test(geste), 'main.js geste weckt den Ton nicht (audio.init)');
  for (const art of GESTEN) ok(new RegExp(`\\[[^\\]]*'${art}'[^\\]]*\\]\\) window\\.addEventListener\\(art, geste, \\{ capture: true`).test(main), `main.js: geste hört nicht auf ${art} (capture)`);
  // Gegenprobe: ein neues <audio>-Element anderswo fiele auf
  ok(BRAUCHT.test("const el = new window.Audio('x.mp3');") && BRAUCHT.test("document.createElement('audio')") && !BRAUCHT.test('const a = new Audio();'), 'Gegenprobe: Das Muster findet <audio>-Elemente nicht (oder hält die Klasse Audio dafür)');
  console.log(`  Wächter: ${wer.join(', ')} – je eine Freigabe in main.js geste (${GESTEN.join(', ')})`);
}

// --- 2a. Die Sprachausgabe ---------------------------------------------------------------------------------------------
{
  const saved = { window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance, perf: performance.now };
  let uhr = 1000;
  performance.now = () => uhr;
  // eine Sprachausgabe wie auf dem iPhone: Ohne Freigabe verwirft sie speak() still (kein Ereignis); melden: ob sie
  // sich zu einem gesprochenen Satz meldet
  const engine = { spoken: [], melden: false, getVoices: () => [{ name: 'Anna', lang: 'de-DE' }], speak(u) {
    this.spoken.push(u);
    if (this.melden) u.onend?.();
  }, cancel() {}, pause() {}, resume() {} };
  globalThis.window = { speechSynthesis: engine };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
      this.volume = 1;
    }
  };
  try {
    const sp = new Speech();
    // ein Satz spricht, einer wartet: Die Freigabe ändert daran nichts
    sp.say('Erster Satz.', 'board');
    sp.say('Zweiter Satz.', 'board', { onStart: () => ok(false, 'Freigabe: Der wartende Satz beginnt durch die Freigabe') });
    const vorher = { cur: sp.current, q: sp.queue.length, n: engine.spoken.length };
    sp.unlock();
    const u = engine.spoken[engine.spoken.length - 1];
    ok(engine.spoken.length === vorher.n + 1 && u.text === '' && u.volume === 0, `Freigabe: kein leerer, stummer Satz (${engine.spoken.length - vorher.n} gesprochen, Text „${u?.text}“, Lautstärke ${u?.volume})`);
    ok(sp.current === vorher.cur && sp.queue.length === vorher.q && !sp.queue.some((q) => q.text === ''), 'Freigabe: Sie geht durch die Warteschlange (Untertitel, Reihenfolge)');
    // meldet sich nicht (die Geste zählte nicht): Erst nach FREIGABE_WARTEN versucht es die nächste Geste wieder
    sp.unlock();
    ok(engine.spoken.length === vorher.n + 1, 'Freigabe: Jede Geste stellt einen weiteren leeren Satz an');
    uhr += 1500;
    engine.melden = true;
    sp.unlock();
    ok(engine.spoken.length === vorher.n + 2 && sp.frei === true, `Freigabe: Eine spätere Geste versucht es nicht wieder (${engine.spoken.length - vorher.n}, frei ${sp.frei})`);
    uhr += 5000;
    sp.unlock();
    ok(engine.spoken.length === vorher.n + 2, 'Freigabe: Nach einer gelungenen Freigabe spricht jede Geste weiter einen leeren Satz');
    sp.stopAll();
    // ohne Sprachausgabe: nichts
    globalThis.window = {};
    const ohne = new Speech();
    ohne.unlock();
    ok(ohne.frei === null, 'Freigabe ohne Sprachausgabe');
  } finally {
    globalThis.window = saved.window;
    globalThis.SpeechSynthesisUtterance = saved.utt;
    performance.now = saved.perf;
  }
}

// --- 2b. Das Radio und Wololo ------------------------------------------------------------------------------------------
/** <audio>-Attrappe: play() gelingt, oder wird wie auf dem iPhone ohne Geste abgelehnt (sperre.an: NotAllowedError). */
const geraet = (log, sperre = { an: false }) => ({
  src: '', paused: true, muted: false, volume: 1, on: {},
  addEventListener(k, f) {
    (this.on[k] ||= []).push(f);
  },
  play() {
    log.push(['play', this.src]);
    if (sperre.an) return Promise.reject(Object.assign(new Error('nicht erlaubt'), { name: 'NotAllowedError' }));
    this.paused = false;
    return Promise.resolve();
  },
  pause() {
    log.push(['pause']);
    this.paused = true;
  },
  removeAttribute(k) {
    if (k === 'src') this.src = '';
  },
  load() {},
  currentTime: 0,
});
for (const [was, bau, frei, spielt] of [
  ['Radio', (make) => new Radio(make), (r) => r.unlock(), (r) => r.cycle()],
  ['Wololo', (make) => Object.assign(new Audio(make), { volume: 1, effects: 1 }), (a) => a.unlockClip(), (a) => a.wololo()],
]) {
  const log = [];
  let el = null;
  const x = bau(() => (el = geraet(log)));
  frei(x);
  ok(el && log.length === 2 && log[0][0] === 'play' && !log[0][1] && log[1][0] === 'pause' && el.paused, `${was}: Freigabe startet das Gerät nicht still (ohne Adresse) und hält es nicht gleich an: ${JSON.stringify(log)}`);
  // die Geste zählte nicht (abgelehnt): Die nächste versucht es wieder; danach nichts mehr
  const sperre = { an: true };
  const y = bau(() => geraet(log, sperre));
  log.length = 0;
  frei(y);
  frei(y);
  ok(log.filter((l) => l[0] === 'play').length === 1, `${was}: Während eine Freigabe läuft, startet die nächste Geste eine zweite (${JSON.stringify(log)})`);
  await tick();
  frei(y);
  ok(log.filter((l) => l[0] === 'play').length === 2, `${was}: Nach einer abgelehnten Freigabe versucht es die nächste Geste nicht wieder (${JSON.stringify(log)})`);
  sperre.an = false;
  await tick();
  frei(y);
  await tick();
  log.length = 0;
  frei(y);
  ok(!log.length, `${was}: Nach einer gelungenen Freigabe startet jede Geste das Gerät wieder (${JSON.stringify(log)})`);
  // was gerade spielt, hält die Freigabe nicht an
  const z = bau(() => (el = geraet(log)));
  spielt(z);
  await tick();
  log.length = 0;
  frei(z);
  ok(!log.some((l) => l[0] === 'pause') && !el.paused, `${was}: Die Freigabe hält an, was gerade spielt (${JSON.stringify(log)})`);
}

console.log(fails ? `geste-test: ${fails} Fehler (${checks} Prüfungen)` : `geste-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
