// Prüfstand Musik (src/audio.js MUSIK): Herrn Schönnbruns Hymne und der Walzer zum Wasserspiel stehen in der Pause still,
// gehen danach dort weiter, wo sie standen, und enden mit der Folge und dem Stream. (Audit 9, Befund ZS4, 16.12.2026:
// Der Walzer lag beim Beginn der Folge ganz im Voraus auf der Uhr des Audio-Kontexts – er spielte über dem Pausenmenü zu
// Ende, in den Abspann und in die Startszene des nächsten Streams.)
// 1. Wächter über alle Geräusche der Klasse Audio: Was später als KURZ Sekunden nach dem Aufruf noch klingt, ist Musik –
//    es verstummt in der Pause und mit stopMusik. Gerechnet wird mit einem Audio-Kontext zum Mitschreiben (wie im
//    radar-test): Jede Quelle klingt von start bis stop, so laut wie das Produkt der Pegel auf dem Weg zum Ausgang.
// 2. Der Walzer nach einer Pause: keine Note fehlt, alle danach kommen um die Pause später.
// 3. Im simulierten Stream (stream-sim, Wasserspiel erzwungen): Pause mitten in der Folge, Stream beenden, Neustart –
//    nichts aus der Folge klingt danach weiter; und wo eine Folge endet (this.tv = null), endet auch ihre Musik.
// node tools/musik-test.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { KEINE_GERAEUSCHE, ohneLage } from './lib/hoerprobe.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

/** So lange darf ein Geräusch nach seinem Aufruf klingen, ohne Musik zu sein (s); leiser als LEISE ist still. */
const KURZ = 2;
const LEISE = 1e-3;
/** So lange darf Musik nach der Pause oder stopMusik ausklingen (s). */
const AUSKLANG = 0.25;
const BILD = 1 / 30;

// --- der Audio-Kontext zum Mitschreiben ------------------------------------------------------------------------------
class Param {
  constructor(v = 0) {
    this.value = v;
    this.ev = [];
    this.sortiert = null;
  }
  merk(e) {
    this.ev.push(e);
    this.sortiert = null;
    return this;
  }
  setValueAtTime(v, t) {
    return this.merk(['set', v, t]);
  }
  linearRampToValueAtTime(v, t) {
    return this.merk(['lin', v, t]);
  }
  exponentialRampToValueAtTime(v, t) {
    return this.merk(['exp', v, t]);
  }
  setTargetAtTime(v, t, tc) {
    return this.merk(['target', v, t, tc]);
  }
  /** Wert zur Zeit t: Sprünge, Rampen zum nächsten Punkt, setTarget nähert sich mit seiner Zeitkonstante. */
  at(t) {
    this.sortiert ||= this.ev.map((e, i) => [e, i]).sort((a, b) => a[0][2] - b[0][2] || a[1] - b[1]).map((x) => x[0]);
    let v = this.value;
    let tv = -Infinity;
    let ziel = null;
    const wert = (x) => (ziel ? ziel[0] + (v - ziel[0]) * Math.exp(-(x - tv) / ziel[1]) : v);
    for (const [k, x, te, tc] of this.sortiert) {
      if (te > t) {
        const a = wert(tv);
        if (k === 'lin') return a + ((x - a) * (t - tv)) / (te - tv);
        if (k === 'exp') return a * (x / a) ** ((t - tv) / (te - tv));
        return wert(t);
      }
      if (k === 'target') {
        v = wert(te);
        ziel = [x, tc];
      } else {
        v = x;
        ziel = null;
      }
      tv = te;
    }
    return wert(t);
  }
}
class Ctx {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.state = 'running';
    this.made = [];
    this.destination = this.node('dest');
  }
  node(kind, extra = {}) {
    const n = {
      kind, out: [], t0: null, t1: Infinity, created: this.currentTime,
      connect(o) {
        this.out.push(o);
        return o;
      },
      disconnect(o) {
        this.out = o ? this.out.filter((x) => x !== o) : [];
      },
      start(t = 0) {
        this.t0 = t;
      },
      stop(t = 0) {
        this.t1 = t;
      },
      ...extra,
    };
    this.made.push(n);
    return n;
  }
  createGain() { return this.node('gain', { gain: new Param(1) }); }
  createDynamicsCompressor() { return this.node('comp', { threshold: new Param(), ratio: new Param() }); }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  createBufferSource() { return this.node('noise', { buffer: null, loop: false }); }
  createOscillator() { return this.node('osc', { type: 'sine', frequency: new Param(440), detune: new Param(0), setPeriodicWave() {} }); }
  createBiquadFilter() { return this.node('filter', { type: 'lowpass', frequency: new Param(350), Q: new Param(1) }); }
  createPeriodicWave() { return {}; }
  suspend() { return Promise.resolve(); }
  resume() { return Promise.resolve(); }
}
globalThis.window = { AudioContext: Ctx };
const { Audio } = await import('../src/audio.js');

const quelle = (n) => n.kind === 'osc' || n.kind === 'noise';
/** Pegel am Ausgang von Knoten n zur Zeit t (über den lautesten Weg). */
const pegel = (n, t, tiefe = 0) => {
  if (n.kind === 'dest') return 1;
  if (tiefe > 24) return 0;
  const f = n.kind === 'gain' ? n.gain.at(t) : 1;
  if (!(f > 0)) return 0;
  let best = 0;
  for (const o of n.out) best = Math.max(best, f * pegel(o, t, tiefe + 1));
  return best;
};
const klingt = (q, t) => q.t0 !== null && t >= q.t0 && t < q.t1 && pegel(q, t) > LEISE;
/** Wann Quelle q zwischen von und bis zuletzt zu hören ist (-Infinity: gar nicht). */
const bisWann = (q, von, bis) => {
  if (q.t0 === null) return -Infinity;
  const a = Math.max(von, q.t0);
  const b = Math.min(bis, q.t1);
  for (let t = b - 1e-6; t >= a; t -= 0.005) if (klingt(q, t)) return t;
  return -Infinity;
};
/** Wann Quelle q zum ersten Mal zu hören ist (null: nie). */
const einsatz = (q, bis) => {
  if (q.t0 === null) return null;
  for (let t = q.t0; t < Math.min(q.t1, bis); t += 0.002) if (klingt(q, t)) return t;
  return null;
};

const neu = () => {
  const au = new Audio(() => {
    throw new Error('kein <audio>-Element im Prüfstand');
  });
  au.init();
  return au;
};
/** Bilder wie main.js step: audio.update bis zur Zeit bis (paused: Pause oder Abspann; bild: Sekunden je Bild). */
const lauf = (au, bis, paused, bild = BILD) => {
  const ctx = au.ctx;
  while (ctx.currentTime < bis - 1e-9) {
    ctx.currentTime = Math.min(bis, ctx.currentTime + bild);
    au.update(bild, { speed: 20, throttle: 0.3, rain: 0, sirenLevel: 0, paused });
  }
};

// --- 1. Wächter: alle Geräusche der Klasse Audio ---------------------------------------------------------------------
/** was ein Geräusch zum Aufruf braucht */
const ARGS = { tick: [2000, 0.02], clip: [3], crash: ['front', 10], squeal: [1], rattle: [2, 20, BILD], thump: [1], tone: [440, 0.5], noiseBurst: [0.5, 0.1], beep: [2000, 0.1, 0.05], gear: ['R'], wiperStutter: [4] };
const T = 100;
{
  const namen = Object.getOwnPropertyNames(Audio.prototype).filter((k) => !KEINE_GERAEUSCHE.has(k) && typeof Audio.prototype[k] === 'function');
  // (gemessen wird im Browser, in der Klick-Probe: Dort fiel ein neues Geräusch ohne Lage erst nach 40 Minuten auf)
  const ohne = ohneLage(namen);
  ok(!ohne.length, `Audio.${ohne.join(', Audio.')}: Wo muss man es hören? In GERAEUSCHE eintragen (tools/lib/hoerprobe.mjs)`);
  const lang = [];
  let laengstes = { m: '', s: 0 };
  for (const m of namen) {
    for (const [art, P] of [['Pause', 0.5], ['Pause', 5], ['Ende', 0.5], ['Ende', 5]]) {
      const au = neu();
      const ctx = au.ctx;
      ctx.currentTime = T;
      au.update(BILD, { speed: 20, throttle: 0.3, rain: 0, sirenLevel: 0 });
      const n0 = ctx.made.length;
      try {
        au[m](...(ARGS[m] || []));
      } catch (e) {
        ok(false, `Audio.${m}(${(ARGS[m] || []).join(', ')}): ${e.message} – ein Geräusch? Sonst in KEINE_GERAEUSCHE eintragen (lib/hoerprobe.mjs)`);
        break;
      }
      lauf(au, T + P, false);
      if (art === 'Ende') au.stopMusik?.();
      const bis = T + P + 20;
      lauf(au, bis, art === 'Pause');
      const qs = ctx.made.slice(n0).filter(quelle);
      let spaet = -Infinity;
      for (const q of qs) spaet = Math.max(spaet, bisWann(q, T + Math.max(KURZ, P + AUSKLANG), bis));
      ok(spaet === -Infinity, `Audio.${m}: klingt ${art === 'Pause' ? `in der Pause (ab ${P} s)` : `nach stopMusik (bei ${P} s)`} noch ${(spaet - T).toFixed(1)} s nach dem Aufruf`);
      // (ohne Pause: wie lange klingt es?)
      if (art === 'Pause' && P === 0.5) {
        const frei = neu();
        frei.ctx.currentTime = T;
        frei.update(BILD, { speed: 20, throttle: 0.3, rain: 0, sirenLevel: 0 });
        const k0 = frei.ctx.made.length;
        frei[m](...(ARGS[m] || []));
        lauf(frei, T + 30, false);
        let ende = -Infinity;
        for (const q of frei.ctx.made.slice(k0).filter(quelle)) ende = Math.max(ende, bisWann(q, T, T + 30));
        if (ende - T > KURZ) lang.push(`${m} ${(ende - T).toFixed(1)} s`);
        else if (ende - T > laengstes.s) laengstes = { m, s: ende - T };
      }
    }
  }
  ok(namen.length >= 40, `nur ${namen.length} Geräusche gefunden – sucht der Wächter noch richtig?`);
  ok(lang.some((x) => x.startsWith('wasserspiel')) && lang.some((x) => x.startsWith('schoennbrunHymne')), `Wasserspiel und Hymne gelten nicht als Musik (länger als ${KURZ} s): ${lang}`);
  console.log(`  Wächter: ${namen.length} Geräusche; länger als ${KURZ} s (Musik): ${lang.join(', ')}; das längste übrige: ${laengstes.m} ${laengstes.s.toFixed(2)} s`);
}

// --- 2. Der Walzer nach einer Pause: keine Note fehlt, alle danach kommen um die Pause später -----------------------
{
  const { TV } = await import('../src/world/xxl/brunnentv.js');
  // (wie parts/spezial.js beim Beginn der Folge)
  const args = [TV.back[0] - TV.card - 2.6, TV.card + 2.4];
  const spiel = (pause, bild = BILD) => {
    const au = neu();
    const ctx = au.ctx;
    ctx.currentTime = T;
    au.update(BILD, { speed: 20, throttle: 0.3, rain: 0, sirenLevel: 0 });
    const n0 = ctx.made.length;
    au.wasserspiel(...args);
    if (pause) {
      lauf(au, T + pause[0], false);
      lauf(au, T + pause[0] + pause[1], true);
    }
    lauf(au, T + 40, false, bild);
    return ctx.made
      .slice(n0)
      .filter(quelle)
      .map((q) => ({ f: q.kind === 'osc' ? Math.round(q.frequency.at(q.t0)) : 'Rauschen', t: einsatz(q, T + 40) }))
      .filter((x) => x.t !== null)
      .sort((a, b) => a.t - b.t);
  };
  const A = spiel(null);
  const [P, D] = [8, 5];
  const B = spiel([P, D]);
  ok(A.length >= 30, `Wasserspiel: nur ${A.length} Noten`);
  let fehlt = 0;
  for (const a of A) {
    const soll = a.t < T + P ? [a.t] : a.t < T + P + 0.1 ? [a.t, a.t + D] : [a.t + D];
    if (!B.some((b) => b.f === a.f && soll.some((s) => Math.abs(b.t - s) < 0.05))) fehlt++;
  }
  ok(fehlt === 0, `Wasserspiel mit ${D} s Pause bei ${P} s: ${fehlt} von ${A.length} Noten fehlen oder kommen nicht um die Pause später`);
  const schub = B[B.length - 1].t - A[A.length - 1].t;
  ok(Math.abs(schub - D) < 0.05, `Wasserspiel: Die letzte Note kommt ${schub.toFixed(2)} s später statt ${D} s (die Folge stand so lange)`);
  const still = B.filter((b) => b.t > T + P + AUSKLANG && b.t < T + P + D);
  ok(!still.length, `Wasserspiel: ${still.length} Noten setzen in der Pause ein`);
  // ein langsames Gerät (nur alle 0,6 s ein Bild): jede Note trotzdem genau zur rechten Zeit
  const C = spiel(null, 0.6);
  const daneben = A.filter((a) => !C.some((c) => c.f === a.f && Math.abs(c.t - a.t) < 0.01)).length;
  ok(C.length === A.length && daneben === 0, `Wasserspiel mit einem Bild alle 0,6 s: ${daneben} von ${A.length} Noten nicht zur rechten Zeit (${C.length} gespielt)`);
  console.log(`  Walzer: ${A.length} Noten in ${(A[A.length - 1].t - A[0].t).toFixed(1)} s; mit ${D} s Pause bei ${P} s: ${A.length - fehlt} davon zur rechten Zeit, die letzte ${schub.toFixed(2)} s später`);
}

// --- 3. Im simulierten Stream: Pause, Stream beenden, Neustart mitten im Wasserspiel --------------------------------
{
  const { makeStream, DRIVERS } = await import('./stream-sim.mjs');
  const folge = (seed) => {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const game = sim.game;
    game.forceSpezial = { spezial: 'wasserspiel' };
    const au = neu();
    const ctx = au.ctx;
    game.audio = au;
    const n0 = ctx.made.length;
    // (jedes Bild wie main.js: die Uhr des Audio-Kontexts läuft mit, audio.update vor dem Spiel)
    const upd = game.update.bind(game);
    game.update = (dt, ...rest) => {
      ctx.currentTime += dt;
      au.update(dt, { speed: game.player.speed, throttle: 0.3, rain: 0, sirenLevel: 0 });
      return upd(dt, ...rest);
    };
    for (let t = 0; t < 1500 && !(game.tv && game.t - game.tv.t0 >= 8); t += 0.5) sim.step(0.5);
    return { game, au, ctx, n0 };
  };
  /** Was vor cut einsetzte und danach noch länger klingt als ein kurzes Geräusch: letzte hörbare Zeit (oder -Infinity). */
  const nachklang = (ctx, n0, cut) => {
    let spaet = -Infinity;
    for (const q of ctx.made.slice(n0)) if (quelle(q) && q.created <= cut) spaet = Math.max(spaet, bisWann(q, Math.max(q.created + KURZ, cut + AUSKLANG), ctx.currentTime));
    return spaet;
  };
  const faelle = [
    ['Pause', (g, au) => lauf(au, au.ctx.currentTime + 12, true)],
    ['Stream beenden', (g, au) => {
      g.end('quit');
      // Abspann (main.js: paused, solange state 'over'), dann der Titel
      lauf(au, au.ctx.currentTime + 10, true);
      lauf(au, au.ctx.currentTime + 10, false);
    }],
    ['Neustart', (g, au) => {
      g.start(g.save);
      lauf(au, au.ctx.currentTime + 20, false);
    }],
  ];
  const f0 = fails;
  for (const [i, [name, tu]] of faelle.entries()) {
    const { game, au, ctx, n0 } = folge(3 + 2 * i);
    const tv = game.tv;
    ok(tv && tv.spezial && tv.spezial.key === 'wasserspiel', `Stream (${name}): keine Wasserspiel-Folge (${tv && tv.spezial && tv.spezial.key})`);
    if (!tv) continue;
    const tvT = game.t - tv.t0;
    const cut = ctx.currentTime;
    tu(game, au);
    const spaet = nachklang(ctx, n0, cut);
    ok(spaet === -Infinity, `Stream, ${name} bei ${tvT.toFixed(1)} s der Folge ${tv.n}: Ihre Musik klingt noch ${(spaet - cut).toFixed(1)} s danach`);
  }
  if (fails === f0) console.log('  Stream: Pause, Stream beenden und Neustart mitten im Wasserspiel – danach still');
}

// Wo eine Folge endet (this.tv = null), endet auch ihre Musik; ebenso mit dem Stream (Game.end)
{
  const dateien = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = new URL(f, dir);
      return statSync(p).isDirectory() ? dateien(new URL(f + '/', dir)) : f.endsWith('.js') ? [p] : [];
    });
  const game = new URL('../src/game/', import.meta.url);
  let n = 0;
  for (const p of dateien(game)) {
    const zeilen = readFileSync(p, 'utf8').split('\n');
    zeilen.forEach((z, i) => {
      if (!/^\s*this\.tv = null;/.test(z)) return;
      n++;
      ok(zeilen.slice(i + 1, i + 4).some((x) => /this\.audio\.stopMusik\?\.\(\)/.test(x)), `${p.href.slice(game.href.length)}:${i + 1}: Die Folge endet (this.tv = null), ihre Musik nicht (this.audio.stopMusik?.())`);
    });
  }
  ok(n >= 3, `nur ${n}× this.tv = null in src/game – sucht der Wächter noch richtig?`);
  const src = readFileSync(new URL('../src/game/game.js', import.meta.url), 'utf8');
  const end = src.slice(src.indexOf('\n  end(reason) {'), src.indexOf('\n  }\n', src.indexOf('\n  end(reason) {')));
  ok(end.length > 100 && /this\.audio\.stopMusik\?\.\(\)/.test(end), 'Game.end: Die Musik einer Folge spielt in den Abspann (stopMusik fehlt)');
}

delete globalThis.window;
if (fails) {
  console.log(`musik-test: ${fails} Fehler (${checks} Prüfungen)`);
  process.exit(1);
}
console.log(`musik-test: alles gut (${checks} Prüfungen)`);
