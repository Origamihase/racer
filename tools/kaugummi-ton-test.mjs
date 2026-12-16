// Prüfstand der Geräusche am Kaugummiautomaten (scenes/kaugummi-ton.js, src/audio.js kg…, strasse). Der Besitzer am
// 16.12.2026: „KaugummiautomatenTV braucht noch Sounds. Es ist sehr still.“
// node tools/kaugummi-ton-test.mjs
// - Jede Ziehung klingt in der Reihenfolge, in der die Hand sie zeigt: Münze, Ratsche, Ding in der Ausgabe, Klappe auf,
//   Klappe zu – jedes genau einmal. Beim Scambetrug statt des Dings das hohle Klonk und das traurige „Wah-wah“.
// - Kapsel (Glibber-Spielzeug) klingt anders als ein Kaugummi; zwei auf einmal klackern doppelt.
// - Verkürzt K die Ziehung, holt die Szene nichts übereinander nach, was längst vorbei ist – das Ding kommt aber immer.
// - Die Geräusche hängen unter dem Gesamt- und dem Effekte-Regler (master); keins wirft ohne Audio-Kontext, und keins
//   knackt beim Einsatz (die Verstärkung ist schon vorher leise, nicht auf ihrem Grundwert 1).
// - Die Straße draußen: nur, solange Mini Adam am Automaten steht (aussen), mit Autos und Vögeln; sonst still.
// - Die Szene benutzt das alles (Tür beim Aus- und Einsteigen, Tusch bei „Ja“) und main.js reicht aussen durch.
import { readFileSync } from 'node:fs';
import { kgTon, KG_TON, KG_TON_AUDIO } from '../src/scenes/kaugummi-ton.js';
import { KG } from '../src/game/kaugummi.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

/** Eine Ziehung in Bildern zu dt Sekunden durchspielen; kjump: bei diesem Anteil springt sie (K) nach kto. */
function ziehung({ i = 1, dur = KG.ruhig, scam = false, kammer = 'bunt', doppelt = false, dt = 1 / 60, kjump = null, kto = null }, st) {
  const out = [];
  for (let t = 0; t <= dur + 1e-9; t += dt) {
    let k = Math.min(1, t / dur);
    if (kjump !== null && k >= kjump) k = Math.min(1, k - kjump + kto);
    out.push(...kgTon({ i, k, dur, scam, kammer, doppelt, f: 'rot' }, st));
  }
  return out;
}
const namen = (l) => l.map((e) => e[0]).join(' ');

// --- 1. Reihenfolge je Ziehung --------------------------------------------------------------------------------------
{
  const st = { i: 0, done: {} };
  const a = ziehung({ i: 1 }, st);
  ok(namen(a) === 'muenze griff fall klappe zu', `normale Ziehung: ${namen(a)}`);
  const griff = a.find((e) => e[0] === 'griff');
  ok(griff[1] > 0.3 && griff[1] < 0.5, `Ratsche dauert ${griff[1]} s statt der Drehung des Griffs (~0,46 s)`);
  ok(a.find((e) => e[0] === 'fall')[1] === false, 'Kaugummi klingt wie eine Kapsel');
  const b = ziehung({ i: 2, scam: true }, st);
  ok(namen(b) === 'muenze griff leer klappe scam zu', `Scambetrug: ${namen(b)}`);
  const c = ziehung({ i: 3, kammer: 'glibber', doppelt: true }, st);
  const fall = c.find((e) => e[0] === 'fall');
  ok(fall && fall[1] === true && fall[2] === true, 'Glibber-Spielzeug: nicht als Kapsel bzw. „zwei auf einmal“ nicht doppelt');
  // dieselbe Ziehung noch einmal (gleiches i): nichts doppelt
  ok(ziehung({ i: 3 }, st).length === 0, 'eine Ziehung klingt zweimal');
  // schnell und im Geschicklichkeitsspiel: alles, aber kürzer
  const d = ziehung({ i: 4, dur: KG.mash }, st);
  ok(namen(d) === 'muenze griff fall klappe zu', `Geschicklichkeitsspiel: ${namen(d)}`);
  ok(d.find((e) => e[0] === 'griff')[1] <= KG.mash, 'Ratsche länger als die ganze Ziehung');
  // mit 30-Hz-Bildern (langsamer Rechner) genauso
  const e = ziehung({ i: 5, dur: KG.schnell, dt: 1 / 20 }, st);
  ok(namen(e) === 'muenze griff fall klappe zu', `20 Bilder/s: ${namen(e)}`);
}

// --- 2. K verkürzt die Ziehung: kein Nachholen, das Ding kommt ---------------------------------------------------------
{
  const st = { i: 0, done: {} };
  const a = ziehung({ i: 1, kjump: 0.3, kto: 0.9 }, st);
  ok(a.some((e) => e[0] === 'fall'), 'verkürzt: das Ding fehlt');
  ok(!a.some((e) => e[0] === 'klappe'), 'verkürzt: die längst offene Klappe quietscht nachträglich');
  ok(new Set(a.map((e) => e[0])).size === a.length, 'verkürzt: ein Geräusch doppelt');
  const b = ziehung({ i: 2, scam: true, kjump: 0.3, kto: 0.9 }, st);
  ok(b.some((e) => e[0] === 'leer'), 'verkürzt: das Klonk des Scambetrugs fehlt');
}

// --- 3. Die Geräusche in src/audio.js (mit einem mitschreibenden Audio-Kontext) ---------------------------------------
{
  const made = [];
  class Param {
    constructor(v = 0) {
      this.value = v;
      this.ev = [];
    }
    setValueAtTime(v, t) { this.ev.push(['set', v, t]); return this; }
    linearRampToValueAtTime(v, t) { this.ev.push(['lin', v, t]); return this; }
    exponentialRampToValueAtTime(v, t) {
      if (!(v > 0)) throw new Error('exponentialRamp auf ' + v);
      this.ev.push(['exp', v, t]);
      return this;
    }
    setTargetAtTime(v, t) { this.ev.push(['target', v, t]); return this; }
    last() { return this.ev.length ? this.ev[this.ev.length - 1][1] : this.value; }
  }
  const node = (kind, extra = {}) => {
    const n = { kind, out: [], connect(o) { this.out.push(o); return o; }, start() {}, stop() {}, ...extra };
    made.push(n);
    return n;
  };
  class Ctx {
    constructor() {
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = node('dest');
      this.state = 'running';
    }
    createGain() { return node('gain', { gain: new Param(1) }); }
    createDynamicsCompressor() { return node('comp', { threshold: new Param(), ratio: new Param() }); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return node('noise'); }
    createOscillator() { return node('osc', { type: 'sine', frequency: new Param(440) }); }
    createBiquadFilter() { return node('filter', { type: 'lowpass', frequency: new Param(350), Q: new Param(1) }); }
  }
  const { Audio, AUSSEN } = await import('../src/audio.js');
  // ohne Kontext (Prüfstände, Ton aus): still, ohne Fehler
  {
    const stumm = new Audio(() => ({}));
    let err = null;
    try {
      for (const fn of Object.values(KG_TON_AUDIO)) stumm[fn]();
    } catch (e) {
      err = e;
    }
    ok(!err, 'ohne Audio-Kontext wirft ein Geräusch: ' + (err && err.message));
  }
  globalThis.window = { AudioContext: Ctx };
  const au = new Audio(() => ({}));
  au.init();
  ok(au.ready, 'Audio startet nicht');
  const reaches = (n, ziel, seen = new Set()) => n === ziel || (!seen.has(n) && (seen.add(n), n.out.some((o) => reaches(o, ziel, seen))));
  for (const [name, fn] of Object.entries(KG_TON_AUDIO)) {
    ok(typeof au[fn] === 'function', `Audio.${fn} (${name}) fehlt`);
    const n0 = made.length;
    let err = null;
    try {
      au[fn](true, true);
      au[fn]();
    } catch (e) {
      err = e;
    }
    ok(!err, `Audio.${fn} wirft: ${err && err.message}`);
    const neu = made.slice(n0).filter((n) => n.kind === 'osc' || n.kind === 'noise');
    ok(neu.length > 0, `Audio.${fn}: kein Ton`);
    ok(neu.every((n) => reaches(n, au.master)), `Audio.${fn}: Ton nicht unter dem Gesamt-/Effekte-Regler`);
    // vor seinem Einsatz still: sonst knackt der erste Abtastwert in voller Stärke (Grundwert einer Verstärkung ist 1)
    const laut = made.slice(n0).filter((n) => n.kind === 'gain' && n.gain.value > 0.0001);
    ok(laut.length === 0, `Audio.${fn}: ${laut.length} Verstärkung(en) vor dem Einsatz auf ${laut[0] && laut[0].gain.value} (Knacks)`);
  }
  // die Straße: draußen Rauschen, Autos und Vögel; drinnen nichts davon
  const lauf = (aussen, secs) => {
    const n0 = made.length;
    for (let t = 0; t < secs; t += 1 / 60) {
      au.ctx.currentTime += 1 / 60;
      au.update(1 / 60, { speed: 0, throttle: 0, rain: 0, sirenLevel: 0, inCabin: false, aussen });
    }
    const neu = made.slice(n0);
    return { autos: neu.filter((n) => n.kind === 'noise').length, voegel: neu.filter((n) => n.kind === 'osc').length, rauschen: au.streetGain.gain.last() };
  };
  const drin = lauf(0, 30);
  ok(drin.autos === 0 && drin.voegel === 0 && drin.rauschen === 0, `Straße klingt, obwohl Mini Adam im Wagen ist: ${JSON.stringify(drin)}`);
  const draussen = lauf(1, 30);
  ok(draussen.rauschen > 0.02, 'draußen kein Stadtrauschen');
  ok(draussen.autos >= 30 / AUSSEN.auto[1] - 1, `draußen in 30 s nur ${draussen.autos} Autos`);
  ok(draussen.voegel >= 2 * (30 / AUSSEN.vogel[1] - 1), `draußen in 30 s nur ${draussen.voegel} Vogeltöne`);
  ok(au.streetGain.out.some((o) => o === au.amb) && reaches(au.streetGain, au.master), 'Straße nicht unter den Reglern');
  const pause = lauf(0, 2);
  ok(pause.rauschen === 0, 'Straße hört nicht auf, wenn Mini Adam wieder einsteigt');
}

// --- 4. Die Szene benutzt es ----------------------------------------------------------------------------------------
{
  const q = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const szene = q('scenes/kaugummi.js');
  ok(szene.includes('kgTon(z, r.ton, m.audio)'), 'scenes/kaugummi.js: Ziehung ohne Geräusche');
  for (const p of ['aus', 'ein', 'ja']) ok(szene.includes(`play(m.audio, '${p}')`), `scenes/kaugummi.js: ${p} klingt nicht`);
  ok(/aussen:\s*kgRun\.on && kgRun\.draussen/.test(q('main.js')), 'main.js: reicht die Straße (aussen) nicht an Audio.update');
  ok(KG_TON.fall < KG_TON.klappe && KG_TON.klappe < KG_TON.scam && KG_TON.scam < KG_TON.zu, 'KG_TON: Marken nicht in der Reihenfolge der Hand');
}

console.log(`kaugummi-ton: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
