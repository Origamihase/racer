// Die Pause mitten im Satz, und was die Stimmen echter Geräte anders machen (src/speech.js: unterbrich, liesWeiter,
// stueck). Anhalten kann eine Stimme nicht jedes Gerät: Android bricht den Satz ab und meldet nichts, Firefox unter Linux
// spricht ihn in der Pause zu Ende, und Chrome und Edge lassen nach einer Pause ohne Satz den nächsten stumm in der
// Schlange (ihr resume() tut ohne laufenden Satz nichts). Darum ruft das Spiel pause() und resume() des Browsers nie: Der
// Satz bricht ab, und nach „Weiter“ liest die Stimme vom Anfang seines Satzteils weiter. (Code-Audit 11 R84-A207 bis -A210,
// 02.01.2027)
// Auf eigener Uhr, mit Attrappen von sechs Geräten, jede Stimme mal schneller, mal langsamer als geschätzt:
// 1. Pausen zu zufälligen Zeiten, auch zwei kurz nacheinander: In der Pause spricht niemand. Danach geht es gleich weiter, am
//    Anfang eines Satzteils. Am Ende war jedes Wort zu hören, der Satz begann und endete für das Spiel genau einmal, und der
//    nächste wartet auf ihn.
// 2. Eine Pause, während niemand spricht: Der nächste Satz ist zu hören (Chrome merkt sich die Pause im ganzen Browser).
// 3. Eine Netzstimme (localService false) bekommt lange Sätze in Stücken: „Google Deutsch“ bricht nach 14 s ab. Ganz zu
//    hören, auch wenn sie das Ende eines Stücks nicht meldet; eine Stimme auf dem Gerät bekommt jeden Satz an einem Stück.
// 4. Deutsche Stimmen erkennt das Spiel an jedem Kürzel: „de-DE“, „de“, „de_DE“ (Android), „deu-DEU-f00“ (Firefox dort).
// 5. Im ganzen Quelltext ruft niemand speechSynthesis.pause() oder resume().
import { readdirSync, readFileSync } from 'node:fs';
import { Speech, STUECK, SPEECH_SLACK, aussprache, estimateSpeech, stueck } from '../src/speech.js';
import { RADIO_ANSAGE, VOICES } from '../src/data.js';

let fails = 0;
let checks = 0;
const arten = new Map();
function ok(cond, msg, beispiel = '') {
  checks++;
  if (cond) return;
  fails++;
  if (!arten.has(msg)) arten.set(msg, beispiel);
}

// eigene Uhr und Zeitgeber
let now = 0;
let timers = [];
let tid = 0;
performance.now = () => now;
globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms || 0), fn }), tid);
globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
function bis(ms) {
  for (;;) {
    timers.sort((a, b) => a.at - b.at || a.id - b.id);
    if (!timers.length || timers[0].at > ms) break;
    const x = timers.shift();
    now = Math.max(now, x.at);
    x.fn();
  }
  now = Math.max(now, ms);
}
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};
let seed = 207;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;

/**
 * Die Geräte. lokal: die Stimme ist auf dem Gerät · anlauf: höchstens so viele Sekunden, bis sie beginnt · start, worte,
 * ende: meldet sie Beginn, Wörter, Ende · grenze: nach so vielen Sekunden bricht sie still ab · pausiert: wie pause() des
 * Browsers wirkt (chrome: gilt für den ganzen Browser, resume() tut ohne laufenden Satz nichts; android: beendet den Satz
 * still; weiter: gar nicht) · tempo: höchstens so viel langsamer als geschätzt (sonst SPEECH_SLACK). Wer gar nichts meldet,
 * darf nur wenig langsamer sein: Dort gilt ein Satz vier Sekunden nach seinem geschätzten Ende als gesprochen.
 */
const GERAETE = {
  'Chrome, Windows': { lokal: true, anlauf: 0.2, start: true, worte: true, ende: true, pausiert: 'chrome' },
  'Chrome, Google Deutsch': { lokal: false, anlauf: 1.5, start: true, worte: false, ende: true, grenze: 14, pausiert: 'chrome' },
  'Edge, Online-Stimme': { lokal: false, anlauf: 0.8, start: true, worte: true, ende: true, pausiert: 'chrome' },
  'Chrome, Android': { lokal: true, lang: 'de_DE', anlauf: 0.3, start: true, worte: false, ende: true, pausiert: 'android' },
  'Firefox, Linux': { lokal: false, lang: 'de', anlauf: 0.1, start: true, worte: false, ende: true, pausiert: 'weiter' },
  'ohne Meldungen': { lokal: true, anlauf: 0.3, start: false, worte: false, ende: false, pausiert: 'chrome', tempo: 1.1 },
};

/** Die Sprachausgabe eines Geräts. s.gehoert: [{ text, von, bis }] – so weit (Zeichen) hat sie jeden speak() gelesen. */
function geraet(G, tempo) {
  const s = { gehoert: [], jetzt: null, schlange: [], angehalten: false };
  const fertig = (x) => {
    for (const t of x.timers) clearTimeout(t);
    s.jetzt = null;
    naechster();
  };
  const naechster = () => {
    if (s.jetzt || s.angehalten || !s.schlange.length) return;
    const u = s.schlange.shift();
    const x = { u, timers: [], eintrag: { text: u.text, von: now, bis: 0 } };
    const z = 14 * (u.rate || 1) / tempo; // (Zeichen in der Sekunde)
    x.beginn = now + rnd() * G.anlauf * 1000;
    x.stand = () => Math.max(0, Math.min(u.text.length, Math.floor(((now - x.beginn) / 1000) * z)));
    s.jetzt = x;
    s.gehoert.push(x.eintrag);
    const um = (sek, fn) => x.timers.push(setTimeout(fn, x.beginn - now + sek * 1000));
    um(0, () => G.start && u.onstart?.());
    if (G.worte) for (const m of u.text.matchAll(/\S+/g)) um(m.index / z, () => u.onboundary?.({ charIndex: m.index }));
    const lang = u.text.length / z;
    if (G.grenze && lang > G.grenze) um(G.grenze, () => (x.eintrag.bis = x.stand())); // (still: kein onend)
    else
      um(lang, () => {
        x.eintrag.bis = u.text.length;
        if (!G.ende) return;
        fertig(x);
        u.onend?.();
      });
  };
  const halt = (meldung) => {
    const x = s.jetzt;
    if (!x) return;
    x.eintrag.bis = Math.max(x.eintrag.bis, x.stand());
    for (const t of x.timers) clearTimeout(t);
    s.jetzt = null;
    if (meldung) x.u.onerror?.({ error: 'interrupted' });
  };
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => ['Anna', 'Markus', 'Petra'].map((name) => ({ name, lang: G.lang || 'de-DE', localService: G.lokal })),
      speak(u) {
        s.schlange.push(u);
        s.ruf?.(u);
        naechster();
      },
      cancel() {
        s.schlange = [];
        s.angehalten = false;
        halt(G.pausiert !== 'android');
      },
      pause() {
        if (G.pausiert === 'chrome') s.angehalten = true;
        if (G.pausiert === 'android') halt(false);
      },
      resume() {
        if (!s.jetzt && !s.schlange.length) return;
        s.angehalten = false;
        naechster();
      },
    },
  };
  return s;
}

const SAETZE = [
  ['Sehr geehrte Damen und Herren, das Navi-Ziel wurde geändert. Neues Ziel: Hanau, in 34 Kilometern. Die Spritkosten trägt wie immer der Chat.', 'board'],
  ['Gebt mir eine zehn fünfzig, und dann schauen wir weiter – versprochen! Was soll schon schiefgehen?', 'kassandra'],
  ['Nächste Ausfahrt in 750 Metern.', 'board'],
  ['Schöner Brunnen!', 'brunnen'],
  [RADIO_ANSAGE.pushdontblush[0], 'sprachstudio'],
  [RADIO_ANSAGE.pushdontblush[1], 'sprachstudioM'],
];

// --- 1. Pausen mitten im Satz ------------------------------------------------------------------------------------------------
let pausen = 0;
for (const [name, G] of Object.entries(GERAETE)) {
  for (const [text, wer] of SAETZE) {
    for (let k = 0; k < 24; k++) {
      timers = [];
      const tempo = 0.8 + rnd() * ((G.tempo ?? SPEECH_SLACK) - 0.8);
      const s = geraet(G, tempo);
      const sp = new Speech();
      const voll = aussprache(text);
      const log = [];
      const wo = () => `${name}, Tempo ${tempo.toFixed(2)}, „${text.slice(0, 30)}…“: ${log.slice(-6).join(' | ')}`;
      const wann = { an: [], ende: [], weg: 0, naechster: null };
      let still = false;
      const anfaenge = [];
      s.ruf = (u) => {
        ok(!still, 'In der Pause beginnt jemand zu sprechen', wo());
        if (!voll.includes(u.text)) return;
        anfaenge.push(voll.indexOf(u.text));
        log.push(`${(now / 1000).toFixed(1)} liest ab „${u.text.slice(0, 18)}“`);
      };
      sp.say(text, wer, { priority: true, stale: Infinity, onStart: () => wann.an.push(now), onEnd: (ganz) => wann.ende.push([now, ganz]), onDrop: () => wann.weg++ });
      sp.say('Und jetzt der nächste Satz.', 'karla', { stale: 1000, onStart: () => (wann.naechster = now) });
      const dauer = (voll.length / 14 / VOICES[wer].rate) * tempo * 1000;
      for (let p = 0; p < (k % 3) + 1; p++) {
        // (jede dritte Pause gleich nach „Weiter“, auch in dem Augenblick, den die Stimme nach dem Abbruch braucht)
        bis(now + (p && k % 2 ? rnd() * 90 : rnd() * dauer * 0.9));
        if (wann.ende.length) break;
        still = true;
        sp.pause(true);
        pausen++;
        log.push(`${(now / 1000).toFixed(1)} Pause`);
        ok(!s.jetzt && !s.schlange.length, 'In der Pause spricht die Stimme weiter', wo());
        const vor = s.gehoert.length;
        bis(now + (k % 4 ? 200 + rnd() * 20000 : 20));
        ok(s.gehoert.length === vor && !wann.ende.length, 'In der Pause geschieht etwas von selbst', wo());
        still = false;
        sp.pause(false);
        log.push(`${(now / 1000).toFixed(1)} Weiter`);
        const n = anfaenge.length;
        bis(now + 61);
        ok(anfaenge.length > n || (anfaenge.length === n && s.jetzt), 'Nach „Weiter“ spricht die Stimme nicht gleich weiter', wo());
        // (am Anfang eines Satzteils, nie mitten darin)
        const ab = anfaenge.at(-1);
        ok(ab === 0 || /[.!?…,;:–][“”"]?\s+$/.test(voll.slice(0, ab)), 'Nach „Weiter“ beginnt die Stimme mitten im Satzteil', wo());
      }
      bis(now + 200_000);
      ok(wann.an.length === 1 && wann.ende.length === 1 && !wann.weg, 'Ein Satz beginnt oder endet mit Pausen nicht genau einmal', `${wo()} – ${wann.an.length}-mal an, ${wann.ende.length}-mal zu Ende, ${wann.weg}-mal weg`);
      if (G.ende) ok(wann.ende[0]?.[1] !== false, 'Ein zu Ende gesprochener Satz gilt als abgebrochen', wo());
      // jedes Zeichen war zu hören
      const da = new Uint8Array(voll.length);
      for (const e of s.gehoert) {
        const ab = voll.indexOf(e.text);
        if (ab >= 0) da.fill(1, ab, ab + e.bis);
      }
      const fehlt = da.indexOf(0);
      ok(fehlt < 0, 'Nach einer Pause fehlt ein Stück des Satzes', `${wo()} – ab „${voll.slice(Math.max(0, fehlt), fehlt + 24)}“`);
      ok(wann.naechster !== null && wann.naechster >= wann.ende[0]?.[0], 'Der nächste Satz wartet nicht auf das Ende', wo());
      ok(!sp.busy && !sp.queue.length, 'Nach allen Sätzen hängt die Sprachausgabe', wo());
    }
  }
}
ok(pausen > 1200, `Nur ${pausen} Pausen mitten im Satz geprüft`);

// --- 2. Pause, während niemand spricht ---------------------------------------------------------------------------------------
for (const [name, G] of Object.entries(GERAETE)) {
  timers = [];
  const s = geraet(G, 1);
  const sp = new Speech();
  for (const text of ['Der erste Satz nach der Pause.', 'Und noch einer.']) {
    sp.pause(true);
    bis(now + 3000);
    sp.pause(false);
    bis(now + 1000);
    const t0 = now;
    sp.say(text, 'board', { priority: true, stale: 4 });
    bis(now + 1600);
    ok(s.gehoert.some((e) => e.text === text && e.von >= t0), 'Nach einer Pause, in der niemand sprach, bleibt der nächste Satz stumm', `${name}: „${text}“`);
    bis(now + 30_000);
  }
}

// --- 3. Lange Sätze in Stücken -----------------------------------------------------------------------------------------------
for (const [name, G] of Object.entries(GERAETE)) {
  for (const ende of G.ende ? [true, false] : [false]) {
    for (const [text, wer] of SAETZE) {
      timers = [];
      const s = geraet({ ...G, ende }, G.tempo ?? SPEECH_SLACK);
      const sp = new Speech();
      const voll = aussprache(text);
      let fertig = null;
      sp.say(text, wer, { priority: true, onEnd: () => (fertig = now) });
      bis(now + 200_000);
      const teile = s.gehoert.map((e) => e.text);
      const wo = `${name}${ende ? '' : ', ohne onend'}, „${text.slice(0, 30)}…“: ${teile.length} Stücke`;
      ok(teile.join('') === voll, 'Die Stücke ergeben nicht den ganzen Satz', wo);
      ok(s.gehoert.every((e) => e.bis === e.text.length), 'Ein Stück bricht ab, bevor es zu Ende ist', wo);
      ok(G.lokal ? teile.length === 1 : teile.every((t) => estimateSpeech(t, VOICES[wer].rate) <= STUECK), G.lokal ? 'Eine Stimme auf dem Gerät bekommt einen Satz in Stücken' : 'Ein Stück ist zu lang für eine Netzstimme', wo);
      ok(fertig !== null && !sp.busy, 'Ein Satz in Stücken endet nicht', wo);
    }
  }
}
ok(STUECK * SPEECH_SLACK < 14, `Ein Stück von ${STUECK} s dauert mit einer langsamen Stimme länger als 14 s`);
// (die Trennstelle: am Satzende, sonst am Komma, sonst zwischen zwei Wörtern, nie in einer Zahl)
for (const [text, soll] of [
  [`${'Ein Satz. '.repeat(12)}${'Danach kommt noch viel mehr Text, '.repeat(3)}`, /Ein Satz\. $/],
  [`${'nur ein Komma hier, '.repeat(12)}Ende.`, /hier, $/],
  ['ohne alles '.repeat(30), /\s$/],
  [`${'Das sind genau 1.234.567,89 Euro und '.repeat(8)}`, /\s$/],
]) {
  const a = stueck(text, 1);
  ok(a.length <= STUECK * 14 && a.length > STUECK * 14 / 4 && text.startsWith(a) && soll.test(a), 'Ein langer Satz wird an der falschen Stelle geteilt', `„…${a.slice(-30)}“`);
}
ok(stueck('Ganz kurz.') === 'Ganz kurz.', 'Ein kurzer Satz wird geteilt');

// --- 4. Deutsche Stimmen an ihrem Kürzel -------------------------------------------------------------------------------------
for (const [lang, soll] of [['de-DE', 1], ['de', 1], ['de_DE', 1], ['de-AT', 1], ['deu-DEU-f00', 1], ['deu', 1], ['ger', 1], ['DE-de', 1], ['den', 0], ['en-US', 0], ['eng-USA-f00', 0], ['da-DK', 0], ['nl', 0]]) {
  globalThis.window = { speechSynthesis: { getVoices: () => [{ name: 'Stimme', lang }], speak() {}, cancel() {} } };
  ok(new Speech().hoerbar === !!soll, soll ? 'Eine deutsche Stimme wird nicht erkannt' : 'Eine fremde Stimme gilt als deutsch', lang);
}

// --- 5. Quelltext: keine Pause des Browsers ----------------------------------------------------------------------------------
{
  const src = new URL('../src/', import.meta.url);
  for (const f of readdirSync(src, { recursive: true })) {
    if (!String(f).endsWith('.js')) continue;
    const text = readFileSync(new URL(String(f).replaceAll('\\', '/'), src), 'utf8');
    ok(!/speechSynthesis\s*\??\.\s*(pause|resume)\s*\(/.test(text), 'pause() oder resume() der Sprachausgabe des Browsers', String(f));
  }
}

for (const [msg, b] of arten) console.error(`FEHLER: ${msg}\n   ${b}`);
console.log(fails ? `stimmpause-test: ${fails} von ${checks} Prüfungen durchgefallen` : `stimmpause-test: alles gut (${checks} Prüfungen, ${pausen} Pausen mitten im Satz auf ${Object.keys(GERAETE).length} Geräten)`);
process.exit(fails ? 1 : 0);
