// Prüfstand der Geräusche am Kaugummiautomaten (scenes/kaugummi-ton.js, src/audio.js kg…). Der Besitzer am 16.12.2026:
// „KaugummiautomatenTV braucht noch Sounds. Es ist sehr still.“
// node tools/kaugummi-ton-test.mjs
// - Jede Ziehung klingt in der Reihenfolge, in der man sie sieht: Münze, die Scheibe hält, das Ding in der Ausgabe, Klappe
//   auf, Klappe zu – jedes genau einmal. Beim Scambetrug statt des Dings das hohle Klonk und das traurige „Wah-wah“.
// - Treffer und daneben klingen verschieden, jeder Treffer höher als der letzte; Kapsel (Glibber-Spielzeug) anders als
//   Kaugummi; zwei auf einmal klackern doppelt.
// - Der Griff rastet mit jedem Fach ein, bei einem gesuchten heller, bei einem leeren dumpfer; unter den Deckeln verrät er
//   nichts. Die Deckel klappen, und in den letzten drei Sekunden tickt die Uhr.
// - Nach einem Hänger holt die Szene nichts nach, was längst vorbei ist – das Ding kommt aber immer.
// - Die Geräusche hängen unter dem Gesamt- und dem Effekte-Regler (master); keins wirft ohne Audio-Kontext, und keins
//   knackt beim Einsatz (die Verstärkung ist schon vorher leise, nicht auf ihrem Grundwert 1).
// - Mini Adam am Drehgriff ist zu hören (17.12.2026: „mir wäre lieber, wenn man Mini Adam hört, wie er beim Automaten
//   dreht“): Solange er dreht, ist die Ratsche nie still und kräftiger als alles daneben. Straßengeräusche gibt es keine
//   („benötige ich nicht unbedingt“).
// - Die Szene benutzt das alles (Tür beim Aus- und Einsteigen, Tusch bei „Ja“).
import { readFileSync } from 'node:fs';
import { kgTon, tonNeu, KG_TON, KG_TON_AUDIO } from '../src/scenes/kaugummi-ton.js';
import { KG, KG_WETTEN } from '../src/game/kaugummi.js';
import { KG_KAPUTT } from '../src/game/kaugummiwetten.js';
import { SCHEIBE } from '../src/game/drehscheibe.js';
import { runde, spieler } from './lib/kaugummirunde.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

/**
 * Spielt die Wette w und schreibt mit, was klingt: { R, out: [{ t, name, args, S }] } (S: was die Scheibe in dem Moment tat:
 * { fach: was am Loch liegt, gut, deckel }). art: so gut spielt jemand (ohne: niemand) · taste(t, R): eigene Drücke · hoert(R,
 * t): In diesem Bild steht die Szene (Hänger).
 */
function hoer(w, { art = null, seed = 1, dt = 1 / 60, taste = null, hoert = () => true } = {}) {
  const st = tonNeu();
  const out = [];
  let R = null;
  const H = runde(w.nr, {
    wette: w, name: w.kaputt ? 'Alsfeld' : undefined, seed, money: 100,
    bild: (r, t) => {
      if (!r) return;
      R = r;
      if (!hoert(r, t)) return;
      for (const [name, ...args] of kgTon(r, t, st)) {
        const i = r.S ? Math.round(r.S.lage(t)) + r.S.rutsch : 0;
        out.push({ t, name, args, am: r.S && { f: r.S.fach[((i % SCHEIBE.n) + SCHEIBE.n) % SCHEIBE.n], gut: r.S.gut(i) } });
      }
    },
  });
  H.kg.press();
  const wer = art && spieler(H.kg, art, seed);
  H.step(60, wer || (taste ? (t) => (H.kg.run?.phase === 'ziehen' ? taste(t, H.kg.run) : true) : undefined), dt);
  return { R, out, stats: H.kg.stats };
}
const zeiten = (out, ...namen) => out.filter((e) => namen.includes(e.name)).map((e) => e.t);
const ALLE = [...KG_WETTEN, KG_KAPUTT];
const wo = (w) => `Wette ${w.nr}${w.kaputt ? ' in Alsfeld' : ''}`;

// --- 1. Reihenfolge je Ziehung, jedes Geräusch einmal ------------------------------------------------------------------
{
  let kapsel = 0;
  for (const w of ALLE) {
    for (const [art, dt] of [['geuebt', 1 / 60], ['schwach', 1 / 60], ['geuebt', 1 / 20], [null, 1 / 30]]) {
      for (let seed = 1; seed <= 4; seed++) {
        const { R, out } = hoer(w, { art, seed, dt });
        const wer = `${wo(w)}, ${art || 'niemand drückt'}, ${Math.round(1 / dt)} Bilder/s, Saat ${seed}`;
        const n = R.pulls;
        const [scam, gut] = [R.z.scam, out.filter((e) => e.name === 'treffer').length];
        const daneben = zeiten(out, 'daneben').length;
        const fluss = !!w.rad.fluss;
        // (ohne gesuchte Farbe ist jedes volle Fach recht)
        ok(gut + daneben + scam === n && (w.rad.ziel || !daneben), `${wer}: ${n} Ziehungen, davon klingen ${gut} wie ein Treffer, ${daneben} daneben und ${scam} wie ein Scambetrug`);
        const reihe = [zeiten(out, 'muenze'), ...(fluss ? [] : [zeiten(out, 'halt')]), zeiten(out, 'fall', 'leer'), ...(fluss ? [] : [zeiten(out, 'klappe'), zeiten(out, 'zu')])];
        ok(reihe.every((L) => L.length === n) && reihe.slice(1).every((L, k) => L.every((t, i) => t >= reihe[k][i])), `${wer}: ${n} Ziehungen, Münze, Halt, Ding, Klappe, zu: ${reihe.map((L) => L.length)}, nicht der Reihe nach`);
        ok(zeiten(out, 'leer').length === scam && zeiten(out, 'scam').length === scam, `${wer}: ${scam} Scambetrug, ${zeiten(out, 'leer').length}-mal Klonk, ${zeiten(out, 'scam').length}-mal „Wah-wah“`);
        for (const e of out.filter((x) => x.name === 'fall')) {
          ok(e.args[0] === (w.kammer === 'glibber'), `${wer}: Kaugummi und Kapsel klingen gleich`);
          if (e.args[0]) kapsel++;
        }
        ok(out.filter((e) => e.name === 'muenze').every((e) => e.args[0] === fluss), `${wer}: Die Münze klingt nicht nach ${fluss ? 'laufender' : 'stehender'} Scheibe`);
        // jeder Treffer klingt höher als der letzte, der entscheidende am höchsten
        const q = out.filter((e) => e.name === 'treffer').map((e) => e.args[0]);
        ok(q.every((x, i) => x > 0 && x <= 1 && (!i || x > q[i - 1])) && (!R.geschafft || w.kaputt || q.at(-1) === 1), `${wer}: Tonhöhe der Treffer ${q.map((x) => x.toFixed(2))}`);
      }
    }
  }
  ok(kapsel > 20, `nur ${kapsel} Kapseln gehört`);
  // zwei auf einmal
  const { doppelt } = KG;
  KG.doppelt = 1;
  const zwei = hoer(KG_WETTEN[3], { art: 'geuebt' }).out.filter((e) => e.name === 'fall').map((e) => e.args[1]);
  KG.doppelt = doppelt;
  ok(zwei[0] === true && zwei.slice(1).every((x) => x === false), `„zwei auf einmal“ klackert nicht doppelt: ${zwei}`);
}

// --- 2. Der Griff, die Deckel, die Uhr; nach einem Hänger --------------------------------------------------------------
{
  const arten = new Set();
  for (const w of ALLE) {
    // Bei den Wetten ohne Fehlversuch kann die erste Münze schon die Runde beenden.
    // Für die fortlaufende Ratsche alle vollen Fächer treffen, auch unter den Deckeln.
    const ohneFehler = w.rad.fest || w.rad.deckel || w.abDruck;
    // Bei 15 sofortigen Treffern unter Deckeln kann die Runde schon nach genau 15 Zähnen
    // vorbei sein. Vor jedem Griff ein Fach weiterlaufen lassen, um die Ratsche dazwischen zu prüfen.
    const abstand = w.rad.deckel ? w.rad.takt : 0;
    const voll = (t, { S }) => S.bereit(t - abstand) && S.gut(Math.round(S.lage(t - SCHEIBE.vorlauf)));
    const { R, out } = hoer(w, ohneFehler ? { taste: voll, seed: 5 } : { art: 'gelegentlich', seed: 5 });
    if (ohneFehler) ok(R.z.n === w.n && !R.z.scam, `${wo(w)}: Nur ${R.z.n} Ziehungen für die Ratsche, davon ${R.z.scam} leer`);
    const raste = out.filter((e) => e.name === 'raste');
    // jeder Zahn klingt nach dem Fach, das gerade am Loch liegt (bei der klebrigen Scheibe: am Pfeil)
    for (const e of raste) {
      const [art] = e.args;
      const soll = w.rad.deckel ? 'voll' : e.am.f === null ? 'leer' : w.rad.ziel && e.am.gut ? 'ziel' : 'voll';
      ok(art === soll, `${wo(w)}: Ein Zahn der Ratsche klingt „${art}“, am Loch liegt „${soll}“`);
      arten.add(art);
    }
    // … und solange sie sich dreht, ist sie nie still: höchstens so lange, wie das langsamste Fach dieser Wette braucht, oder
    // so lange die Scheibe nach einer Ziehung steht oder die Deckel offen sind
    const still = Math.max(...raste.slice(1).map((e, i) => e.t - raste[i].t));
    const steht = w.rad.deckel ? w.rad.zeig + w.rad.zeigJe * 3 + 1.3 : w.rad.fluss ? 0.1 : SCHEIBE.rutsch + SCHEIBE.halt + (w.rad.klemmt || 0) + 0.3;
    if (w.n > 1) ok(raste.length > 15 && still < [].concat(w.rad.takt)[0] + steht, `${wo(w)}: ${raste.length} Zähne, dazwischen bis zu ${still.toFixed(2)} s Stille`);
    const deckel = out.filter((e) => e.name === 'deckel').map((e) => e.args[0]);
    if (!w.rad.deckel) ok(!deckel.length, `${wo(w)}: Es klappern Deckel, die es nicht gibt`);
    else ok(deckel.length % 2 === 1 && deckel.every((auf, i) => auf === (i % 2 === 1)) && deckel.length === 2 * Math.floor(R.z.n / w.rad.zuege) + (R.z.n % w.rad.zuege || R.z.n < w.n ? 1 : -1), `${wo(w)}: Nach ${R.z.n} Ziehungen klappten die Deckel ${deckel.map((x) => (x ? 'auf' : 'zu')).join(', ')}`);
  }
  ok(arten.size === 3, `Ratsche: nur ${[...arten]}`);
  // die Uhr: die letzten drei Sekunden, die letzte anders, und nur, wo eine läuft
  for (const w of ALLE) {
    const { R, out } = hoer(w, { seed: 2, taste: (t, r) => w.abDruck && !r.pulls && r.S.gut(Math.round(r.S.lage(t - SCHEIBE.vorlauf))) });
    const tick = out.filter((e) => e.name === 'uhr');
    const rest = tick.map((e) => Math.ceil(w.secs - (e.t - R.uhrT) - 1e-6));
    ok(w.secs ? rest.join() === '3,2,1' && tick.map((e) => e.args[0]).join() === 'false,false,true' : !tick.length, `${wo(w)}: Die Uhr tickt ${tick.length}-mal, bei noch ${rest} s`);
  }
  // Ein Hänger gleich nach dem Druck: Die längst offene Klappe quietscht nicht nachträglich, aber was kam, hört man noch
  for (const w of [KG_WETTEN[1], KG_WETTEN[5], KG_KAPUTT]) {
    const { R, out } = hoer(w, { art: 'geuebt', seed: 3, hoert: (r, t) => !(r.letzte && r.letzte.i === 1 && t > r.letzte.t0 && t < r.letzte.t0 + 1.4) });
    const erste = out.filter((e) => e.t < R.t0 + 60 && e.name !== 'raste');
    const ding = erste.findIndex((e) => e.name === 'fall' || e.name === 'leer');
    const n = R.pulls;
    ok(ding >= 0 && zeiten(out, 'fall', 'leer').length >= n - 1, `${wo(w)}, Hänger: das Ding fehlt (${zeiten(out, 'fall', 'leer').length} von ${n})`);
    ok(zeiten(out, 'klappe').length < n && zeiten(out, 'halt').length < n, `${wo(w)}, Hänger: Klappe und Halt kommen verspätet nach`);
  }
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
  // zieht, und hält er die Scheibe an, ist dieses Klack kräftiger als Münze, Ding und Klappe
  const klang = (fn, ...args) => {
    const n0 = made.length;
    au[fn](...args);
    const neu = made.slice(n0);
    const stark = neu.filter((n) => n.kind === 'gain').map((n) => Math.max(...n.gain.ev.map((e) => e[1])));
    return { sum: stark.reduce((x, v) => x + v, 0), max: Math.max(...stark), hz: neu.find((n) => n.kind === 'osc').frequency.ev[0][1] };
  };
  const [voll, ziel, leer] = ['voll', 'ziel', 'leer'].map((was) => klang('kgRaste', was));
  ok(ziel.hz > voll.hz * 1.2 && leer.hz < voll.hz / 1.5, `Ratsche: gesucht ${ziel.hz} Hz, voll ${voll.hz} Hz, leer ${leer.hz} Hz – man hört nicht, was am Loch liegt`);
  for (const [fn, ...args] of [['kgMuenze', true], ['kgFall', false], ['kgFall', true], ['kgTreffer', 1], ['kgUhr', true]]) {
    const x = klang(fn, ...args);
    ok(voll.max > x.max * 1.5, `Ein Zahn der Ratsche (${voll.max}) geht neben ${fn} (${x.max.toFixed(2)}) unter`);
  }
  const halt = klang('kgHalt');
  for (const [fn, ...args] of [['kgMuenze'], ['kgFall', false], ['kgFall', true], ['kgKlappe'], ['kgKlappeZu'], ['kgLeer'], ['kgTreffer', 1]]) {
    const x = klang(fn, ...args);
    ok(halt.sum > x.sum, `Die Scheibe hält (${halt.sum.toFixed(2)}) nicht kräftiger, als ${fn} klingt (${x.sum.toFixed(2)})`);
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
  ok(szene.includes("play(m.audio, R.geschafft ? 'ja' : 'nein')"), 'scenes/kaugummi.js: der Ausgang klingt nicht');
  // aus- und einsteigen: dieselbe Tür am Automaten und am Weihnachtsmarkt (scenes/aussteigen.js)
  for (const p of ['aus', 'ein']) ok(q('scenes/aussteigen.js').includes(`play(m.audio, '${p}')`), `scenes/aussteigen.js: ${p} klingt nicht`);
  for (const f of ['kaugummi', 'marktkauf']) ok(/= aussteigen\(R\.phase, [^)]+, r\.tuer\);/.test(q(`scenes/${f}.js`)), `scenes/${f}.js: Mini Adam steigt ohne Tür aus und ein`);
  ok(KG_TON.klappe < KG_TON.zu && KG_TON.rollt < SCHEIBE.fluss, 'KG_TON: Marken nicht in der Reihenfolge, in der man es sieht');
}

console.log(`kaugummi-ton: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
