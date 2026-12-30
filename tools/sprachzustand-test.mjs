// Zustände der Sprachausgabe (speech.js) unter zufälligen Abläufen: Sätze aller Art (OMI mit Gong auf der Spielzeit
// oder ohne Rückruf, die Navi-Durchsage, Ausfahrt, Studio, Durchsage, Folge, Szene, mit und ohne Wortlaut), dazwischen
// Folge an/aus, Szene an/aus, Pause (die Spielzeit steht mit), „gleich beginnt eine Folge“ (folgeIn), stopAll,
// cancelCurrent, withdraw und verstreichende Zeit – auf eigener Uhr, ohne und mit einer Attrappe der Web Speech API.
// Nach jedem Schritt und am Ende gilt:
// - busy genau dann, wenn ein Satz dran ist (current), und der steht nicht zugleich in der Warteschlange;
// - nie spricht einer, während ein anderer spricht; keiner beginnt in der Pause, in einer Folge (außer ihren Sätzen)
//   oder in einer Szene (außer ihren);
// - jeder eingereihte Satz beginnt (onStart) oder entfällt (onDrop) – keiner verschwindet still, keiner endet (onEnd),
//   ohne begonnen zu haben oder entfallen zu sein; ist alles frei, hängt nichts und wartet nichts mehr.
// Code-Audit 11 R35-D2 (20.12.2026): stopAll brach einen Satz in seinem Gong ab, ohne onDrop – er hatte nie gesprochen,
// sein Aufrufer erfuhr nichts (OMIs Akku-Warnung galt als gegeben, akku.js warned, und kam bis zur nächsten Stufe nicht).
// - In der Pause geschieht von selbst nichts: Während nur die Zeit vergeht, beginnt, endet und entfällt kein Satz.
// Code-Audit 11 R36-D1 (20.12.2026, R35-D3): Begann eine Folge in den letzten EPISODE.polite Sekunden eines Satzes und
// kam gleich die Pause, brach der höfliche Abbruch (politeTimer) den angehaltenen Satz in der Pause ab.
import { Speech } from '../src/speech.js';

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

// Attrappe der Web Speech API: Ein Satz dauert Länge/14 s, die Pause hält ihn an, cancel meldet onerror
function attrappe() {
  const s = { speaking: null, paused: false, left: 0, endAt: 0, tid: null, queue: [] };
  const fin = (u) => {
    if (s.speaking !== u) return;
    s.speaking = null;
    u.onend?.();
    const n = s.queue.shift();
    if (n) start(n);
  };
  const start = (u) => {
    s.speaking = u;
    const ms = Math.max(1200, (u.text.length / 14) * 1000);
    s.endAt = now + ms;
    if (s.paused) s.left = ms;
    else s.tid = setTimeout(() => fin(u), ms);
  };
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [{ name: 'Anna', lang: 'de-DE' }, { name: 'Markus', lang: 'de-DE' }],
      speak: (u) => (s.speaking ? s.queue.push(u) : start(u)),
      cancel() {
        const u = s.speaking;
        s.speaking = null;
        clearTimeout(s.tid);
        s.queue = [];
        if (u) u.onerror?.({ error: 'canceled' });
      },
      pause() {
        s.paused = true;
        if (s.speaking) {
          s.left = s.endAt - now;
          clearTimeout(s.tid);
        }
      },
      resume() {
        if (!s.paused) return;
        s.paused = false;
        if (s.speaking) {
          const u = s.speaking;
          s.endAt = now + s.left;
          s.tid = setTimeout(() => fin(u), s.left);
        }
      },
    },
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(t) {
      this.text = t;
    }
  };
}

let seed = 35;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (a) => a[Math.floor(rnd() * a.length)];

function lauf(run, mitStimme) {
  timers = [];
  const sp = new Speech();
  if (mitStimme) ok(sp.supported && sp.voices.length, 'Attrappe der Sprachausgabe nicht erkannt');
  // die Spielzeit (Game.later für den Gong, opts.gong.warte): steht in der Pause
  let spiel = [];
  let pausiert = false;
  let folge = null;
  sp.folgeIn = () => folge;
  const ops = [];
  const wo = () => `${mitStimme ? 'mit' : 'ohne'} Stimme, Lauf ${run}: … ${ops.slice(-10).join(' ; ')}`;
  const sprechen = new Set();
  const lage = new Map(); // id → wartet | spricht | fertig | weg
  let n = 0;
  const sag = () => {
    const id = ++n;
    const art = pick(['omi', 'navi', 'studio', 'vorn', 'folge', 'szene', 'ds']);
    const text = `${art} ${id} ${'·'.repeat(Math.floor(rnd() * 80) + 5)}`;
    const o = {};
    if (['omi', 'navi', 'vorn', 'szene'].includes(art)) {
      o.priority = true;
      o.gong = { sec: art === 'navi' ? 1.3 : 0.35, ton: () => {}, ...(rnd() < 0.8 ? { warte: (s, f) => spiel.push({ left: s * 1000, f }) } : {}) };
    }
    if (art === 'navi') o.stale = Infinity;
    if (art === 'vorn') o.stale = 4;
    if (art === 'folge') o.episode = true;
    if (art === 'szene') o.scene = true;
    if (art === 'ds') o.ds = true;
    if (rnd() < 0.15) o.wortlaut = () => (rnd() < 0.7 ? text : null);
    const still = (was) => ok(!inPause, `In der Pause ${was} ein Satz von selbst`, wo());
    o.onStart = () => {
      ok(!sp.paused, 'Ein Satz beginnt in der Pause', wo());
      ok(!sp.inEpisode || o.episode, 'Ein Satz beginnt in einer Folge', wo());
      ok(!sp.inSzene || sp.inEpisode || o.scene, 'Ein Satz beginnt in einer Szene', wo());
      ok(!sprechen.size, 'Ein Satz beginnt, während ein anderer spricht', wo());
      sprechen.add(id);
      lage.set(id, 'spricht');
    };
    o.onEnd = () => {
      ok(sprechen.has(id) || lage.get(id) === 'weg', `Ein Satz endet (onEnd), ohne begonnen zu haben oder entfallen zu sein (${lage.get(id)})`, wo());
      still('endet');
      sprechen.delete(id);
      if (lage.get(id) === 'spricht') lage.set(id, 'fertig');
    };
    o.onDrop = () => {
      still('entfällt');
      sprechen.delete(id);
      lage.set(id, 'weg');
    };
    lage.set(id, 'wartet');
    if (!sp.say(text, art === 'folge' ? 'adam' : art === 'studio' ? 'sprachstudio' : 'board', o)) lage.delete(id);
    ops.push(`say ${art}${o.wortlaut ? '+wortlaut' : ''}${o.gong && !o.gong.warte ? '+gong ohne warte' : ''}`);
  };
  // (während in der Pause nur die Zeit vergeht: still)
  let inPause = false;
  const zeit = (ms) => {
    const ende = now + ms;
    inPause = pausiert;
    while (now < ende) {
      const st = Math.min(16, ende - now);
      if (!pausiert) {
        for (const x of [...spiel]) {
          x.left -= st;
          if (x.left <= 0) {
            spiel = spiel.filter((y) => y !== x);
            x.f();
          }
        }
      }
      bis(now + st);
    }
    inPause = false;
  };
  const schritte = 60 + Math.floor(rnd() * 60);
  for (let s = 0; s < schritte; s++) {
    const r = rnd();
    if (r < 0.3) sag();
    else if (r < 0.55) {
      const ms = pick([10, 50, 100, 250, 400, 800, 1500, 3000, 8000, 25000]);
      ops.push(`+${ms} ms`);
      zeit(ms);
    } else if (r < 0.62) {
      const on = !sp.inEpisode;
      ops.push(`episode(${on})`);
      if (on) folge = 0;
      sp.episode(on);
      if (!on) folge = null;
    } else if (r < 0.67) {
      ops.push(`szene(${!sp.inSzene})`);
      sp.szene(!sp.inSzene);
    } else if (r < 0.75) {
      pausiert = !sp.paused;
      ops.push(`pause(${pausiert})`);
      sp.pause(pausiert);
    } else if (r < 0.79) {
      folge = pick([null, 2, 5, 10, 30, Infinity]);
      ops.push(`folgeIn ${folge}`);
    } else if (r < 0.81) {
      ops.push('stopAll');
      pausiert = false;
      sp.stopAll();
    } else if (r < 0.84 && sp.current) {
      ops.push('cancelCurrent(true)');
      sp.cancelCurrent(true);
    } else if (r < 0.86 && sp.queue.length) {
      ops.push('withdraw (wartet)');
      sp.withdraw(pick(sp.queue).text);
    } else if (r < 0.88 && sp.current) {
      ops.push('withdraw (dran)');
      sp.withdraw(sp.current.text);
    } else sag();
    ok(sp.busy === !!sp.current, `busy ${sp.busy}, aber current ${sp.current ? 'gesetzt' : 'leer'}`, wo());
    ok(!sp.current || !sp.queue.some((q) => q === sp.current || q.text === sp.current.text), 'Ein Satz ist dran und wartet zugleich', wo());
  }
  // alles frei: Was noch wartet, beginnt oder verfällt
  ops.push('Ende: alles frei');
  pausiert = false;
  sp.pause(false);
  folge = null;
  sp.episode(false);
  sp.szene(false);
  zeit(200_000);
  ok(!sp.busy && !sp.queue.length, `Die Sprachausgabe hängt (busy ${sp.busy}, ${sp.queue.length} wartend)`, wo());
  for (const [, l] of lage) ok(l === 'fertig' || l === 'weg', `Ein Satz bleibt „${l}“: weder gesprochen noch entfallen (onDrop)`, wo());
}

// R36-D1 als fester Fall: Die Folge beginnt 0,3 s vor dem (geschätzten) Ende einer Navi-Durchsage (sie darf ausreden),
// gleich danach kommt die Pause – oder die Folge beginnt erst in ihr. In der Pause endet die Durchsage nicht, und danach
// geht es genau so weiter wie ganz ohne Pause.
function hoeflich(mitStimme, wie) {
  timers = [];
  const sp = new Speech();
  const log = [];
  const t0 = now;
  const o = { priority: true, stale: Infinity };
  o.onStart = () => log.push('an');
  o.onEnd = () => log.push('ende');
  o.onDrop = () => log.push('weg');
  sp.say(`Neues Ziel ${'·'.repeat(40)}`, 'board', o);
  bis(now + sp.current.dur * 1000 - 300);
  if (wie !== 'Folge in der Pause') sp.episode(true);
  if (wie !== 'ohne Pause') {
    sp.pause(true);
    if (wie === 'Folge in der Pause') sp.episode(true);
    const vor = log.length;
    bis(now + 5000);
    ok(log.length === vor, 'Höflicher Abbruch: Die Durchsage endet in der Pause', `${mitStimme ? 'mit' : 'ohne'} Stimme, ${wie}: ${log.join(' ')}`);
    sp.pause(false);
  }
  bis(now + 20000);
  sp.episode(false);
  bis(now + 20000);
  ok(!sp.busy && !sp.queue.length, 'Höflicher Abbruch: Die Sprachausgabe hängt danach', `${mitStimme ? 'mit' : 'ohne'} Stimme, ${wie}`);
  now = Math.max(now, t0 + 100_000);
  return log.join(' ');
}

// Wer in der Pause „Sprache“ oder „Gesamt“ auf null stellt, hört den angehaltenen Satz danach nicht weiter; sein Untertitel
// läuft bis zu seinem Ende, dann kommt der nächste. Mit unveränderter Lautstärke spricht er weiter. (30.12.2026: Eine
// Äußerung behält die Lautstärke, mit der sie begann – die Durchsage lief laut zu Ende, bis zu 20 s)
function reglerAufNull(null_) {
  timers = [];
  const s = window.speechSynthesis;
  const sp = new Speech();
  const log = [];
  const t0 = now;
  let klingt = 0;
  const speak = s.speak;
  const cancel = s.cancel;
  s.speak = (u) => (klingt++, speak(u));
  s.cancel = () => ((klingt = 0), cancel());
  sp.say(`Das Navi-Ziel ist neu ${'·'.repeat(60)}`, 'board', { priority: true, stale: Infinity, onEnd: () => log.push('ende'), onDrop: () => log.push('weg') });
  const dauer = sp.current.dur * 1000;
  bis(now + 1500);
  ok(klingt === 1, 'Regler auf null: Die Durchsage spricht nicht', `${klingt}`);
  sp.pause(true);
  bis(now + 4000);
  if (null_) sp.volume = 0;
  sp.pause(false);
  ok(null_ ? klingt === 0 && !!sp.current : klingt === 1, null_ ? 'Regler in der Pause auf null: Der angehaltene Satz spricht laut weiter, oder sein Untertitel ist weg' : 'Pause ohne Regler: Der Satz spricht nicht weiter', `klingt ${klingt}, dran ${!!sp.current}`);
  bis(t0 + 4000 + dauer - 1500);
  ok(!log.length || !null_, 'Regler in der Pause auf null: Der Untertitel endet zu früh', log.join());
  bis(t0 + 4000 + dauer * 2 + 5000);
  ok(log.join() === 'ende' && !sp.busy && !sp.queue.length, 'Regler in der Pause: Der Satz endet nicht genau einmal', `${log.join()}, busy ${sp.busy}`);
  s.speak = speak;
  s.cancel = cancel;
}

for (const mitStimme of [false, true]) {
  if (mitStimme) attrappe();
  if (mitStimme) for (const aus of [true, false]) reglerAufNull(aus);
  for (let run = 0; run < 400; run++) lauf(run, mitStimme);
  const ohne = hoeflich(mitStimme, 'ohne Pause');
  for (const wie of ['Folge vor der Pause', 'Folge in der Pause']) {
    const mit = hoeflich(mitStimme, wie);
    ok(mit === ohne, 'Höflicher Abbruch: Mit Pause anders als ohne', `${mitStimme ? 'mit' : 'ohne'} Stimme, ${wie}: ${mit} – ohne Pause: ${ohne}`);
  }
}
for (const [msg, b] of arten) console.error(`FEHLER: ${msg}\n   ${b}`);
console.log(fails ? `sprachzustand-test: ${fails} von ${checks} Prüfungen durchgefallen` : `sprachzustand-test: alles gut (${checks} Prüfungen, 800 zufällige Abläufe)`);
process.exit(fails ? 1 : 0);
