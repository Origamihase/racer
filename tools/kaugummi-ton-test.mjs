// Kurbel, Tür, Münzen, Klappe und Kugeln beim Ziehen. Ein fester Takt pro Zug,
// bis zur Ausgabe kann man an der Kurbel keine Farbe erkennen.
import { readFileSync } from 'node:fs';
import { kgTon, tonNeu, KG_TON, KG_TON_AUDIO } from '../src/scenes/kaugummi-ton.js';
import { KG, KG_WETTEN } from '../src/game/kaugummi.js';
import { KG_KAPUTT } from '../src/game/kaugummiwetten.js';
import { runde } from './lib/kaugummirunde.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

for (const w of [...KG_WETTEN, KG_KAPUTT]) {
  for (const [dt, schnell] of [[1 / 60, false], [1 / 30, true], [1 / 12, false]]) {
    for (const seed of [1, 3, 5, 6, 48, 77]) {
      const st = tonNeu();
      const out = [];
      const H = runde(w.nr, { wette: w, name: w.kaputt ? 'Alsfeld' : undefined, seed, bild: (R, t) => {
        if (!R) return;
        for (const [name, ...args] of kgTon(R, t, st)) out.push({ name, args, t });
        ok(!kgTon(R, t, st).length, 'Kein doppeltes Geräusch im selben Bild');
      } });
      const R = H.kg.press();
      H.step(1.5, undefined, dt);
      H.kg.tippe('nein');
      H.step(15, () => schnell, dt);
      const was = (name) => out.filter((x) => x.name === name);
      const wo = [w.nr, seed, dt, schnell].join(' ');
      const n = R.z.n;
      ok(n > 0 && n === H.kg.stats.ziehungen, wo + ' Münzen');
      for (const k of ['muenze', 'halt', 'klappe', 'zu']) ok(was(k).length === n, wo + ' ' + k + ' fehlt');
      ok(was('leer').length === R.z.scam && was('scam').length === R.z.scam, wo + ' Leerzug');
      ok(was('fall').length === n - R.z.scam && was('fall').filter((x) => x.args[1]).length === R.schale.filter((c) => c.doppelt).length, wo + ' Kugeln');
      ok(was('treffer').length === R.schale.filter((c) => c.gut && !c.scam).length, wo + ' Treffer');
      for (const [i, c] of R.schale.entries()) {
        const rastet = was('raste').filter((x) => x.t >= c.t0 && x.t < c.t0 + c.dur);
        ok(rastet.length >= 2 && rastet.every((x) => !x.args.length), wo + ' Kurbel pro Zug');
        const klappe = was('klappe')[i].t;
        ok(was('muenze')[i].t <= was('halt')[i].t && was('halt')[i].t <= klappe && klappe < was('zu')[i].t, wo + ' Reihenfolge');
      }
    }
  }
}
// Bei einem Hänger bleibt die Ausgabe hörbar. Keine nachgeholte Kaskade von Kurbelgeräuschen.
{
  const H = runde(4);
  const R = H.kg.press();
  H.step(1.5);
  H.kg.tippe('ja');
  H.step(1.8);
  const out = kgTon(R, H.g.t, tonNeu());
  ok(out.filter(([k]) => k === 'fall' || k === 'leer').length === R.schale.length + Number(!!R.faellt && H.g.t - R.faellt.t0 >= R.faellt.dur - KG_TON.rollt), 'Ausgabe nach Hänger');
  ok(out.filter(([k]) => k === 'raste').length <= 1, 'keine nachgeholten Ratschen');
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
  const { Audio } = await import('../src/audio.js');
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
  // Mini Adam am Griff: Jeder Zahn der Ratsche ist kräftiger als alles, was zugleich klingt, wenn er Schlag auf Schlag
  // zieht, und hält er die Kurbel an, ist dieses Klack kräftiger als Münze, Ding und Klappe
  const klang = (fn, ...args) => {
    const n0 = made.length;
    au[fn](...args);
    const neu = made.slice(n0);
    const stark = neu.filter((n) => n.kind === 'gain').map((n) => Math.max(...n.gain.ev.map((e) => e[1])));
    return { sum: stark.reduce((x, v) => x + v, 0), max: Math.max(...stark), hz: neu.find((n) => n.kind === 'osc').frequency.ev[0][1] };
  };
  const voll = klang('kgRaste');
  for (const [fn, ...args] of [['kgMuenze', true], ['kgFall', false], ['kgFall', true], ['kgTreffer', 1]]) {
    const x = klang(fn, ...args);
    ok(voll.max > x.max * 1.5, `Ein Zahn der Ratsche (${voll.max}) geht neben ${fn} (${x.max.toFixed(2)}) unter`);
  }
  const halt = klang('kgHalt');
  for (const [fn, ...args] of [['kgMuenze'], ['kgFall', false], ['kgFall', true], ['kgKlappe'], ['kgKlappeZu'], ['kgLeer'], ['kgTreffer', 1]]) {
    const x = klang(fn, ...args);
    ok(halt.sum > x.sum, `Die Kurbel hält (${halt.sum.toFixed(2)}) nicht kräftiger, als ${fn} klingt (${x.sum.toFixed(2)})`);
  }
  ok(klang('kgTreffer', 1).hz > klang('kgTreffer', 0.2).hz * 1.4, 'Der letzte Treffer klingt nicht höher als der erste');
  // keine Straße mehr (der Besitzer, 17.12.2026)
  ok(!('streetGain' in au) && typeof au.strasse !== 'function', 'Straßengeräusche sind noch da');
}

// --- 4. Die Szene benutzt es ----------------------------------------------------------------------------------------
{
  const q = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  const szene = q('scenes/kaugummi.js');
  ok(szene.includes('kgTon(R, g.t, r.ton, m.audio)'), 'scenes/kaugummi.js: Ziehung ohne Geräusche');
  ok(szene.includes("play(m.audio, freut ? 'ja' : 'nein')"), 'scenes/kaugummi.js: der Ausgang klingt nicht');
  // aus- und einsteigen: dieselbe Tür am Automaten und am Weihnachtsmarkt (scenes/aussteigen.js)
  for (const p of ['aus', 'ein']) ok(q('scenes/aussteigen.js').includes(`play(m.audio, '${p}')`), `scenes/aussteigen.js: ${p} klingt nicht`);
  for (const f of ['kaugummi', 'marktkauf']) ok(/= aussteigen\(R\.phase, [^)]+, r\.tuer\);/.test(q(`scenes/${f}.js`)), `scenes/${f}.js: Mini Adam steigt ohne Tür aus und ein`);
  ok(KG_TON.klappe < KG_TON.zu && KG_TON.rollt < KG.fall, 'KG_TON: Marken nicht in der Reihenfolge, in der man es sieht');
}

console.log(`kaugummi-ton: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
