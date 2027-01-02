// Prüft die Warteschlange der Sprachausgabe im laufenden Stream (Besitzer, 09.12.2026: „Prüfe bitte, ob eine
// Sprachdurchsage eine andere Sprachdurchsage unterbricht, oder ob sie sauber über die Warteschlange verarbeitet wird.
// Bezieht sich die Sprachdurchsage auf ein aktuelles Event, soll sie höher priorisiert werden oder verfallen, wenn die
// Durchsage nicht halbwegs zeitnah abgespielt werden kann.“). Die echte Warteschlange (speech.js) in simulierten Streams
// (sprache-probe.mjs messen: Live-Memes, Akku, Mini Adams Megafon):
// - Niemand fällt einem anderen ins Wort: Mitten im Satz endet nur, was eine Folge BrunnenTV oder ein Ladestopp
//   beendet (Szenen gehören sich allein) – keine gekaufte Durchsage, kein Satz des Sprachstudios wegen OMI. OMI beendet
//   nur ihre eigene Ansage einer Ausfahrt, die nicht mehr stimmt: für ihre Richtigstellung oder, wenn keine mehr geht,
//   ohne (Audit 9, N2; wann, prüft ansagen-test).
// - Jeder Satz beginnt binnen seiner Frist (speech.js STALE, opts.stale) oder verfällt: die Ausfahrt („in 750 Metern“)
//   und der Blitzer binnen weniger Sekunden, Mini Adams Megafon ebenso.
// - Die aktuelle Navi-Durchsage kommt immer, gekaufte Durchsagen verfallen nie und werden nie abgebrochen.
// - Vorrang nach Frist: Wer zu einem Ereignis gehört, steht vor den anderen, wer am wenigsten Zeit hat, zuerst.
import { messen } from './sprache-probe.mjs';
import { Speech, STALE, GONG, SATZ_PAUSE, aussprache } from '../src/speech.js';
import { EXIT_CALL } from '../src/game/parts/ziel.js';
import { RADAR } from '../src/game/parts/ereignisse.js';
import { MEGAFON_STALE } from '../src/game/game.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { startMemory } from '../src/game/gedaechtnis.js';
import { ZUSTAND_TEXTE } from '../src/game/zustand.js';
import { REISE_AKKU, STUDIO, AKTIONEN, MEGAFON_WUENSCHE, STAMM, VOICES, viewerName, viewerNameAt } from '../src/data.js';
import { DISCORD_ANTWORTEN, DISCORD_HERZEN, DISCORD_VIPS } from '../src/data-discord.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 12) console.error('FEHLER: ' + msg);
}

// --- Regeln an der Warteschlange selbst ----------------------------------------------------------------------------
{
  const sp = new Speech();
  const weg = [];
  sp.say('Eine gekaufte Durchsage spricht.', 'karla', { ds: true, onDrop: () => weg.push('Durchsage') });
  sp.say('Studio wartet.', 'sprachstudio', { onDrop: () => weg.push('Studio') });
  sp.say('Neues Ziel: Hanau.', 'board', { priority: true, stale: Infinity });
  sp.say('Akku 20 Prozent.', 'board', { priority: true });
  sp.say('Nächste Ausfahrt in 750 Metern.', 'board', { priority: true, stale: EXIT_CALL.stale });
  const reihe = sp.queue.map((q) => q.text).join(' | ');
  ok(sp.current?.text === 'Eine gekaufte Durchsage spricht.' && !weg.length, `OMI bricht die Durchsage ab (${weg})`);
  ok(reihe === 'Nächste Ausfahrt in 750 Metern. | Akku 20 Prozent. | Neues Ziel: Hanau. | Studio wartet.', `Vorrang nach Frist: ${reihe}`);
  ok(EXIT_CALL.stale <= 5 && RADAR.stale <= 5 && MEGAFON_STALE <= 6 && STALE.wichtig <= 30 && STALE.sonst <= 30, 'Fristen: Was nur im Moment gilt, wartet zu lange');
  sp.stopAll();
}
// wortlaut und ersetzt (Audit 9, N2): Ein Satz mit wortlaut lautet, wie es ist, wenn er beginnt, und entfällt, wenn er
// dann nicht mehr gilt (null); eine Richtigstellung (ersetzt) beendet nur den Satz, den sie berichtigt, keinen anderen
{
  const sp = new Speech();
  const log = [];
  const o = (k, extra = {}) => ({ priority: true, stale: 30, ...extra, onStart: (d, text) => log.push(`${k}: ${text}`), onDrop: () => log.push(`${k} weg`) });
  let plan = 'ab';
  const A = o('A', { wortlaut: () => (plan ? `Ausfahrt ${plan}.` : null) });
  sp.say('Eine gekaufte Durchsage spricht.', 'karla', o('D', { priority: false, stale: undefined }));
  sp.say('Ausfahrt ab.', 'board', A);
  sp.say('Ausfahrt neu.', 'board', o('X', { ersetzt: (cur) => cur.opts === A }));
  ok(sp.current?.text === 'Eine gekaufte Durchsage spricht.' && !log.includes('D weg'), `ersetzt beendet einen anderen Satz: ${log.join(' | ')}`);
  plan = 'bleibt';
  sp.cancelCurrent();
  ok(sp.current?.opts === A && log.includes('A: Ausfahrt bleibt.'), `wortlaut: nicht der Wortlaut beim Beginn: ${log.join(' | ')}`);
  sp.say('Ausfahrt ab.', 'board', o('K', { ersetzt: (cur) => cur.opts === A }));
  ok(log.includes('A weg') && sp.current?.text === 'Ausfahrt neu.', `ersetzt: der berichtigte Satz spricht weiter: ${log.join(' | ')}`);
  sp.stopAll();
  log.length = 0;
  plan = null;
  sp.say('Eine gekaufte Durchsage spricht.', 'karla', o('D', { priority: false, stale: undefined }));
  sp.say('Ausfahrt ab.', 'board', o('B', { wortlaut: () => (plan ? `Ausfahrt ${plan}.` : null) }));
  sp.say('Akku 20 Prozent.', 'board', o('C'));
  sp.cancelCurrent();
  ok(log.join(' | ') === 'D: Eine gekaufte Durchsage spricht. | B weg | C: Akku 20 Prozent.', `wortlaut null: ${log.join(' | ')}`);
  sp.stopAll();
}

// --- OMIs Gong in der Warteschlange (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-s) ----------
// Der Gong (opts.gong) klingt erst, wenn der Satz dran ist und gilt: Wartet er hinter einem anderen, klingt nichts; wird
// er dabei ungültig (wortlaut null), entfällt er ohne Gong. Danach gehört die Sprachausgabe ihm, bis er sec Sekunden
// später beginnt – auf der Uhr des Aufrufers (warte), einmal, auch wenn warte und das Sicherheitsnetz beide rufen, und
// mit dem Netz, wenn warte nie ruft. Die Pause hält ihn an; beginnt eine Folge im Gong, kommt, was immer kommen muss,
// nach ihr mit neuem Gong, das andere entfällt.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = 0;
  let timers = [];
  let tid = 0;
  performance.now = () => now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const bis = (ms) => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > ms) break;
      const x = timers.shift();
      now = Math.max(now, x.at);
      x.fn();
    }
    now = ms;
  };
  try {
    const sp = new Speech();
    const log = [];
    const o = (k, sec, extra = {}) => ({ priority: true, ...extra, gong: { sec, ton: () => log.push(`${k} Gong ${now}`), ...(extra.gong || {}) }, onStart: () => log.push(`${k} an ${now}`), onDrop: () => log.push(`${k} weg ${now}`) });
    const d = sp.say('Eine gekaufte Durchsage spricht.', 'karla', { ds: true });
    let gilt = true;
    sp.say('OMI eins.', 'board', o('A', GONG.omi));
    sp.say('OMI zwei.', 'board', o('B', GONG.navi, { stale: Infinity, wortlaut: () => (gilt ? 'OMI zwei.' : null) }));
    ok(!log.length, `Gong schon beim Einreihen hinter einem anderen Satz: ${log.join(' | ')}`);
    gilt = false;
    bis(d * 1000 + 5000);
    const ende = Math.round(d * 1000);
    const a = log.find((x) => x.startsWith('A Gong'));
    const aAn = log.find((x) => x.startsWith('A an'));
    ok(a && Number(a.split(' ')[2]) >= ende && aAn && Math.abs(Number(aAn.split(' ')[2]) - Number(a.split(' ')[2]) - GONG.omi * 1000) < 1 && !log.some((x) => x.startsWith('B Gong')) && log.includes(log.find((x) => x.startsWith('B weg'))), `Gong vor dem Satz: ${log.join(' | ')} (Durchsage bis ${ende} ms)`);
    sp.stopAll();
    // warte (die Uhr des Aufrufers): einmal, auch wenn warte und das Netz beide rufen; ruft warte nie, beginnt er mit
    // dem Netz
    log.length = 0;
    const fertige = [];
    sp.say('OMI drei.', 'board', o('C', 0.35, { gong: { warte: (sec, f) => fertige.push(f) } }));
    ok(log.length === 1 && sp.busy && sp.current?.text === 'OMI drei.', `Gong mit warte: ${log.join(' | ')}`);
    fertige[0]?.();
    fertige[0]?.();
    bis(now + 3000);
    ok(log.filter((x) => x.startsWith('C an')).length === 1, `warte und Netz: ${log.join(' | ')}`);
    sp.stopAll();
    log.length = 0;
    const t0 = now;
    sp.say('OMI vier.', 'board', o('E', 0.35, { gong: { warte: () => {} } }));
    bis(now + 1000);
    ok(!log.some((x) => x.startsWith('E an')), `vor dem Netz begonnen: ${log.join(' | ')}`);
    bis(now + 1000);
    ok(log.some((x) => x.startsWith('E an')), `ohne warte nie begonnen (Netz): ${log.join(' | ')} seit ${t0}`);
    sp.stopAll();
    // die Pause hält den Gong an
    log.length = 0;
    sp.say('OMI fünf.', 'board', o('P', 1.3));
    bis(now + 500);
    sp.pause(true);
    bis(now + 5000);
    const inPause = log.some((x) => x.startsWith('P an'));
    sp.pause(false);
    bis(now + 900);
    ok(!inPause && log.some((x) => x.startsWith('P an')), `Pause im Gong: ${log.join(' | ')}`);
    sp.stopAll();
    // eine Folge beginnt im Gong: die Navi-Durchsage (stale ∞) kommt nach ihr mit neuem Gong, die Ausfahrt (4 s) entfällt
    for (const [k, stale, kommt] of [['N', Infinity, true], ['X', 4, false]]) {
      log.length = 0;
      sp.say('OMI im Gong.', 'board', o(k, 1.3, { stale }));
      bis(now + 300);
      sp.episode(true);
      sp.say('Willkommen bei BrunnenTV', 'adam', { episode: true });
      bis(now + 8000);
      const drin = log.filter((x) => x.startsWith(`${k} an`)).length;
      sp.episode(false);
      bis(now + 4000);
      const gongs = log.filter((x) => x.startsWith(`${k} Gong`)).length;
      const an = log.filter((x) => x.startsWith(`${k} an`)).length;
      ok(!drin && (kommt ? gongs === 2 && an === 1 : gongs === 1 && !an && log.some((x) => x.startsWith(`${k} weg`))), `Folge im Gong (stale ${stale}): ${log.join(' | ')}`);
      sp.stopAll();
    }
    // Chrome kann eine Netzstimme erst Sekunden nach speak() starten. Bei der Fahrt nach Leuna brach OMI
    // mitten im Navi-Ziel ab. Gleich darauf kam „Willkommen zu Stream Nummer …“ (startMemory nach 40 s).
    const alt = { window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance, rnd: Math.random };
    try {
      const saetze = [];
      let abbruch = 0;
      globalThis.window = { speechSynthesis: {
        getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }],
        speak: (u) => saetze.push(u),
        cancel: () => abbruch++,
      } };
      globalThis.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      const { game: g } = makeStream({ seed: 3 });
      g.speech = new Speech();
      g.studio.reset(90, 90);
      g.later = (s, fn) => setTimeout(fn, 1000 * s);
      g.t = 38.7;
      Object.assign(g.navi, { bidder: 'MöhrenTilo', bid: 70, target: g.navi.targets.find((t) => t.name === 'Leuna') });
      g.announceTarget(g.navi.target);
      bis(now + GONG.navi * 1000);
      const navi = saetze[0];
      const begruessung = startMemory({ stats: { runs: 2 } });
      g.t = 40;
      g.studio.remember(begruessung);
      const weiter = (ms) => {
        bis(now + ms);
        g.t += ms / 1000;
        g.studio.update();
      };
      ok(navi?.text.includes('Leuna'), 'OMIs Navi-Durchsage fehlt');
      weiter(4800);
      navi.onstart?.();
      weiter(6600);
      ok(!abbruch && saetze.length === 1 && g.speech.current?.u === navi, 'Das Studio darf die Navi-Durchsage einer spät gestarteten Stimme nicht unterbrechen');
      navi.onend();
      weiter(SATZ_PAUSE * 1000 - 1);
      ok(saetze.length === 1, 'Das Studio beginnt ohne Satzpause');
      weiter(2);
      ok(saetze.length === 2 && saetze[1]?.text === aussprache(begruessung), 'Streambegrüßung fehlt nach der Ansage');
      saetze[1]?.onend();
      weiter(300);
      // Nach BrunnenTV wartet OMIs Akku-Hinweis auf ihren eigenen letzten Satz der Folge. Auch eine
      // Stimme, die länger liest und zwischendurch Wortgrenzen meldet, darf ausreden.
      g.tv = {};
      g.speech.episode(true);
      g.say(ZUSTAND_TEXTE.gefroren.omi[0], 'love', { priority: false, scene: true });
      weiter(GONG.omi * 1000);
      const eis = saetze[2];
      eis.onstart?.();
      g.say(REISE_AKKU.none.replace('{pct}', '25'));
      g.tv = null;
      g.speech.episode(false);
      g.sayHeld();
      for (const charIndex of [4, 17, 32, 45, 54]) {
        weiter(2700);
        eis.onboundary?.({ charIndex });
      }
      ok(!abbruch && saetze.length === 3 && g.speech.current?.u === eis, 'Akku-Hinweis schneidet OMIs letzten Satz von BrunnenTV ab');
      eis.onend();
      weiter((SATZ_PAUSE + GONG.omi) * 1000 + 1);
      ok(saetze.length === 4 && saetze[3].text.startsWith('Akku 25 Prozent'), 'Nach dem zugefrorenen Brunnen fehlt die Akku-Ansage');
      // Ein Start ohne Fortschritt darf die Schlange nicht dauerhaft blockieren. Späte Meldungen
      // zum vorigen Satz und eine Pause dürfen weder abbrechen noch das Netz immer weiter schieben.
      // (Seit Code-Audit 11 R84-A207 verstummt die Stimme in der Pause, das ist der eine Abbruch, und liest den Satz
      // danach neu: saetze[4]. Was seine erste Fassung noch meldet, hört niemand mehr.)
      saetze[3]?.onstart?.();
      g.speech.pause(true);
      weiter(30000);
      ok(abbruch === 1 && saetze.length === 4 && g.speech.busy, `Das Sicherheitsnetz lief in der Pause (${abbruch} Abbrüche, ${saetze.length} Sätze)`);
      g.speech.pause(false);
      ok(saetze.length === 5 && saetze[4].text === saetze[3].text && g.speech.current?.u === saetze[4], `Nach der Pause liest OMI die Akku-Ansage nicht neu (${saetze.length} Sätze)`);
      saetze[4]?.onstart?.();
      for (let i = 0; i < 10; i++) {
        eis.onboundary?.({ charIndex: 55 + i });
        saetze[3]?.onboundary?.({ charIndex: 20 + i });
        saetze[4]?.onboundary?.({ charIndex: 1 });
        weiter(3000);
      }
      ok(abbruch === 2 && !g.speech.busy, `Eine hängende Stimme hält die Warteschlange auf (${abbruch} Abbrüche)`);
      g.speech.stopAll();
    } finally {
      globalThis.window = alt.window;
      globalThis.SpeechSynthesisUtterance = alt.utt;
      Math.random = alt.rnd;
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
}

// --- Die kleine Pause zwischen zwei Sätzen (Rüttel-Probe, 22.12.2026) -----------------------------------------------
// Zwischen zwei Sätzen liegt SATZ_PAUSE, auch wenn genau in ihr ein neuer dazukommt: Bis dahin begann mit jedem Einreihen
// sofort der nächste, und zwei Stimmen klebten aneinander („… machen Sie die Straße frei!“ und gleich das Studio; in vier
// Stunden Stream 31 von 522 dichten Übergängen). Auf eigener Uhr, je Fall ein Satz, der endet, und was 0,1 s später
// geschieht: ein neuer Satz (hinter einem wartenden oder in die leere Schlange), eine Szene endet, der Aufrufer schiebt
// ihn mit onEnd nach. Ein Satz einer Folge wartet nicht, und nach stopAll (neuer Stream) keiner.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = 0;
  let timers = [];
  let tid = 0;
  performance.now = () => now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const bis = (ms) => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > ms) break;
      const x = timers.shift();
      now = Math.max(now, x.at);
      x.fn();
    }
    now = ms;
  };
  const faelle = {
    'ein neuer Satz, einer wartet': { wartet: true, tu: (sp, o) => sp.say('Das Naviziel wurde umgestellt.', 'board', { ...o('neu'), stale: Infinity }), erst: 'alt', pause: true },
    'ein neuer Satz in die leere Schlange': { tu: (sp, o) => sp.say('Der Chat hat richtig Spaß.', 'sprachstudio', o('neu')), erst: 'neu', pause: true },
    'eine Szene endet': { wartet: true, vorher: (sp) => sp.szene(true), tu: (sp) => sp.szene(false), erst: 'alt', pause: true },
    'mit onEnd nachgeschoben': { onEnd: (sp, o) => sp.say('Und noch etwas.', 'board', o('neu')), erst: 'neu', pause: true },
    'ein Satz einer Folge': { tu: (sp, o) => sp.say('Willkommen bei BrunnenTV', 'adam', { ...o('neu'), episode: true }), erst: 'neu', pause: false },
    'ein neuer Stream': { tu: (sp, o) => (sp.stopAll(), sp.say('Hallo Partypeople!', 'adam', o('neu'))), erst: 'neu', pause: false },
  };
  try {
    for (const [name, { wartet, vorher, onEnd, tu, erst, pause }] of Object.entries(faelle)) {
      const sp = new Speech();
      const an = [];
      let ende = null;
      const o = (k) => ({ priority: true, onStart: () => an.push({ k, t: now }) });
      const d = sp.say('Achtung, Achtung! Bitte machen Sie die Straße frei!', 'karla', { ds: true, onEnd: () => ((ende = now), onEnd?.(sp, o)) });
      if (wartet) sp.say('Achtung, da vorne steht ein Brunnen.', 'board', { ...o('alt'), stale: 30 });
      vorher?.(sp);
      bis(now + d * 1000);
      const t = now;
      if (tu) {
        bis(t + 100);
        tu(sp, o);
      }
      bis(t + 5000);
      const [a, b] = an;
      const luft = a ? (a.t - ende) / 1000 : NaN;
      ok(ende === t && a?.k === erst && (pause ? Math.abs(luft - SATZ_PAUSE) < 1e-6 : luft <= 0.1 + 1e-6), `Pause nach einem Satz, ${name}: ${an.map((x) => `${x.k} ${((x.t - ende) / 1000).toFixed(3)} s danach`).join(', ') || 'niemand spricht'}`);
      ok(!wartet || !tu || name.includes('Szene') || b?.k === 'neu', `Pause nach einem Satz, ${name}: Der neue Satz kommt nie`);
      sp.stopAll();
      bis(now + 1000);
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
}

// --- Szenen außer BrunnenTV (Code-Audit 11 R28-S1) ------------------------------------------------------------------
// Ladestopp und Kaugummiautomat gehören sich allein wie eine Folge: Was beim Beginn der Szene in der Warteschlange wartet
// (OMI, die Navi-Durchsage, eine gekaufte Durchsage, Mini Adams Megafon, das Studio), beginnt nicht in ihr; nur ihr
// eigener Satz (OMIs „Ladestopp: …“, Herr Schönnbrun am Automaten) spricht. Was immer kommen muss, kommt danach ganz.
// Echtes Spiel (stream-sim) und echte Sprachausgabe auf der Spielzeit; die Szene steht über die Getter des Spiels.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  let lagen = 0;
  const KEINE = STUDIO.keineGebote;
  try {
    for (const art of ['charging', 'automat']) {
      for (const seed of [3, 7]) {
        timers = [];
        const sim = makeStream({ driver: DRIVERS.mittel, seed });
        const g = sim.game;
        uhr = g;
        const sp = new Speech();
        g.speech = sp;
        // (die Szene: über den Getter des Spiels, wie ein Ladestopp oder eine Runde am Automaten)
        let szene = null;
        const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), art).get;
        Object.defineProperty(g, art, { get: () => szene || proto.call(g), configurable: true });
        const imSzene = () => !!(g.tv || g.charging || g.automat);
        const log = [];
        const say = sp.say.bind(sp);
        sp.say = (text, voice, o = {}) => {
          const rec = { text, starts: [], ended: false };
          log.push(rec);
          return say(text, voice, { ...o, onStart: (d, x) => (rec.starts.push({ t: g.t, szene: imSzene() }), o.onStart?.(d, x)), onEnd: () => ((rec.ended = true), o.onEnd?.()) });
        };
        const lauf = (sek) => {
          for (let i = 0; i < Math.round(sek / sim.DT); i++) {
            sim.step(sim.DT);
            drain();
          }
        };
        lauf(30);
        // ein langer Satz spricht, dahinter warten: OMI wichtig, die Navi-Durchsage, eine gekaufte Durchsage, das
        // Megafon, das Studio
        sp.say('Ein langer Satz des Sprachstudios, der noch eine ganze Weile weiterspricht, bis er endlich fertig ist.', 'sprachstudio', {});
        g.say('Ladestopp eingeplant: Ladesäule in Alsfeld, in 0,2 Kilometern.', 'happy');
        g.say('Das Naviziel wurde von Probe umgestellt für 40 €. Das neue Ziel lautet Fulda.', 'happy', { navi: true });
        sp.say('Eine gekaufte Durchsage wartet.', 'karla', { ds: true });
        sp.say('Achtung, Achtung! Bitte machen Sie die Spur frei!', 'adam', { priority: true, stale: MEGAFON_STALE });
        sp.say('Das Studio wartet auch.', 'sprachstudioM', {});
        lauf(1.5);
        // die Szene beginnt, ihr eigener Satz kommt kurz danach
        szene = { probe: true };
        lauf(1);
        const eigen = art === 'charging' ? 'Ladestopp: Ladepark Probe. Ich lade den Akku voll.' : 'Schöner Automat. Automaten-TV?';
        if (art === 'charging') g.say(eigen, 'happy', { scene: true });
        else sp.say(eigen, 'schoennbrun', { scene: true });
        // (läuft das Bieterfenster in der Szene ab, endet der Stream – „Keine Gebote mehr“ spricht dann auch in ihr,
        // sonst wartete sie bis zum Abspann vergeblich: studio.announce)
        g.studio.announce(KEINE);
        lauf(25);
        szene = null;
        lauf(30);
        lagen++;
        const was = `${art}/${seed}`;
        for (const r of log) {
          if (r.text === KEINE) ok(r.starts.length === 1 && r.starts[0].szene && r.ended, `${was}: „Keine Gebote mehr“ spricht nicht in der Szene: ${JSON.stringify(r)}`);
          else if (r.text === eigen) ok(r.starts.length === 1 && r.starts[0].szene, `${was}: der Satz der Szene beginnt nicht in ihr: ${JSON.stringify(r.starts)}`);
          else ok(!r.starts.some((s) => s.szene && s.t > 0), `${was}: „${r.text.slice(0, 50)}“ beginnt in der Szene (${r.starts.map((s) => s.t.toFixed(1)).join(', ')})`);
        }
        const navi = log.find((r) => r.text.startsWith('Das Naviziel'));
        ok(navi && navi.ended && navi.starts.length === 1, `${was}: Die Navi-Durchsage kommt nach der Szene nicht ganz: ${JSON.stringify(navi)}`);
        sp.stopAll();
      }
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(lagen === 4, `Szenen: nur ${lagen} von 4 Lagen gefahren`);
}

// --- Abschied in einer Szene (R30-Antwort-q) ---------------------------------------------------------------------------
// Endet der Stream in einem Ladestopp, am Kaugummiautomaten oder in einer Folge – das Bieterfenster läuft ab, Mini Adam
// wird verhaftet, der Akku ist leer, die Karosserie hin, der Chat hat den Stream abgebrochen –, verabschiedet OMI sich
// trotzdem: Ihr Satz zum Ende kommt ganz. Die Szene endet nicht mehr (der Ladestopp läuft in den Abspann), also darf
// Game.say ihn nicht bis nach ihr zurückhalten (Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R30-Antwort-q:
// „wie am Kaugummiautomaten“). Der Abbruch sagt seinen Satz vor dem Ende (Game.endNach): Er gehört wie „Keine Gebote
// mehr“ zur Szene, in der er fällt. Echtes Spiel (stream-sim) mit echtem Ladestopp und echter Folge, der Automat als
// laufende Runde des Spiels; echte Sprachausgabe auf einer eigenen Uhr, die nach dem Ende weiterläuft.
{
  const { VERHAFTET } = await import('../src/data.js');
  const { ABBRUCH } = await import('../src/data-memes.js');
  const { automatOf } = await import('../src/world/xxl/kaugummi.js');
  const SATZ = { stream: 'Tschüss, Chat!', akku: 'Akku leer. Die Stream-Technik verabschiedet sich.', werkstatt: 'Bitte einen Werkstatttermin vereinbaren.', verhaftet: VERHAFTET.omi, abbruch: ABBRUCH.omi };
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let jetzt = 0;
  let timers = [];
  let tid = 0;
  const nowMs = () => jetzt * 1000;
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  const gefahren = [];
  try {
    let lage = 0;
    for (const art of ['charging', 'automat', 'tv']) {
      for (const reason of ['stream', 'akku', 'werkstatt', 'verhaftet', 'abbruch']) {
        // (je Lage ein Keim – kommt die Szene mit ihm in 40 min nicht, der nächste: Nach dem gewürfelten Auftakt der
        // Bieterrunden, economy.js AUFTAKT, führte Keim 2 an keinem Ort mit Kaugummiautomaten vorbei, und drei Lagen am
        // Automaten fehlten. Code-Audit 11 R31-D1)
        const keime = [1 + (lage % 3), ...[1, 2, 3, 4, 5, 6].filter((k) => k !== 1 + (lage % 3))];
        lage++;
        let sim, g, sp, lauf, log;
        for (const seed of keime) {
          timers = [];
          jetzt = 0;
          sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, charge: art === 'charging' });
          g = sim.game;
          sp = new Speech();
          g.speech = sp;
          lauf = (sek) => {
            for (let i = 0; i < Math.round(sek / sim.DT) && g.running; i++) {
              sim.step(sim.DT);
              jetzt = g.t;
              drain();
            }
          };
          log = [];
          const say = sp.say.bind(sp);
          const rec0 = log;
          sp.say = (text, voice, o = {}) => {
            const rec = { text, start: null, ended: false };
            rec0.push(rec);
            return say(text, voice, { ...o, onStart: (d, x) => ((rec.start = jetzt), o.onStart?.(d, x)), onEnd: () => ((rec.ended = true), o.onEnd?.()) });
          };
          // die Szene: ein echter Ladestopp (der Akku wird knapp), eine echte Folge am ersten Ziel, eine Runde am Automaten
          if (art === 'charging') for (let i = 0; i < 40 * 60 && !g.charging; i++) lauf(1);
          else if (art === 'tv') for (let i = 0; i < 40 * 60 && !g.tv; i++) lauf(1);
          else {
            // (am ersten Automaten des Weges angehalten, wie kaugummi-test 7)
            for (let i = 0; i < 40 * 60 && !g.automat; i++) {
              lauf(1);
              const sec = g.world.trip().cur.sections.find((c) => c.kind === 'stadt' && automatOf(c));
              if (!sec || i < 30) continue;
              g.world.hold = () => {};
              g.money = Math.max(g.money, 100);
              g.kaugummi.start({ a: automatOf(sec), sec });
            }
          }
          if (g[art]) break;
          sp.stopAll();
        }
        if (!g[art]) continue;
        lauf(3);
        const t0 = g.t;
        // (nur, was ab dem Ende gesagt wird: Fräulein Kassandras Satz ist auch eine gekaufte Durchsage, DURCHSAGEN – kam
        // er schon im Stream, fand die Prüfung ihn statt des Abschieds. Code-Audit 11 R34-D1)
        const ab = log.length;
        if (reason === 'abbruch') {
          // (die Sammelaktion Streamabbruch wird in der Szene voll: OMIs Satz, dann der Abspann – Game.endNach)
          g.finishSammel({ id: 'abbruch', name: ABBRUCH.name }, 400);
          lauf(30);
        } else g.end(reason);
        ok(!g.running && g.over && g.over.reason === reason, `Abschied ${art}/${reason}: Der Stream endet nicht (${g.over && g.over.reason})`);
        // nach dem Ende: Die Spielzeit steht, die Sprachausgabe spricht weiter
        for (let i = 0; i < 30 * 15; i++) {
          jetzt += sim.DT;
          drain();
        }
        const r = log.slice(ab).find((x) => x.text === SATZ[reason]);
        ok(r && r.start !== null && r.ended, `Abschied ${art}/${reason}: OMIs „${SATZ[reason].slice(0, 40)}“ ${!r ? 'nie an die Sprachausgabe' : r.start === null ? 'nie begonnen' : 'nicht zu Ende'} (Szene seit ${(t0 - 3).toFixed(0)} s)`);
        if (reason === 'verhaftet') {
          const k = log.slice(ab).find((x) => x.text === VERHAFTET.durchsage);
          ok(k && k.ended && r && r.start !== null && k.start > r.start, `Abschied ${art}/verhaftet: Fräulein Kassandras Durchsage nicht nach OMIs Satz`);
        }
        gefahren.push(`${art}/${reason}`);
        sp.stopAll();
      }
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(gefahren.length === 15, `Abschied in einer Szene: nur ${gefahren.length} von 15 Lagen gefahren (${gefahren.join(' · ')})`);
  console.log(`  Abschied in einer Szene: ${gefahren.length} Lagen`);
}

// --- Frist in einer Szene (Code-Audit 11 R29-D1) -------------------------------------------------------------------
// Was beim Beginn eines Ladestopps oder einer Runde am Automaten wartet, verfällt in ihr, sobald seine Frist um ist –
// nicht erst, wenn wieder jemand spricht oder die Szene endet: sein onDrop gibt etwa ein Lied im Autoradio frei, das auf
// seine Ansage wartet (Game.onRadio, studio.radio). Echtes Spiel und echte Sprachausgabe auf der Spielzeit; die Szene
// steht über die Getter des Spiels, 40 s lang ohne eigenen Satz (am Automaten ohne Herrn Schönnbrun).
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  let lagen = 0;
  try {
    for (const art of ['charging', 'automat']) {
      for (const seed of [3, 7]) {
        timers = [];
        const sim = makeStream({ driver: DRIVERS.mittel, seed });
        const g = sim.game;
        uhr = g;
        const sp = new Speech();
        g.speech = sp;
        let szene = null;
        const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), art).get;
        Object.defineProperty(g, art, { get: () => szene || proto.call(g), configurable: true });
        const lauf = (sek) => {
          for (let i = 0; i < Math.round(sek / sim.DT); i++) {
            sim.step(sim.DT);
            drain();
          }
        };
        lauf(30);
        while (sp.busy || sp.queue.length || sp.satzPause) lauf(0.5);
        // ein langer Satz spricht; dahinter warten Sätze mit verschiedenen Fristen und die Ansage eines Liedes
        const saetze = [];
        const warte = (text, voice, o) => {
          const s = { text, at: g.t, stale: sp.staleOf({ opts: o }), weg: null };
          saetze.push(s);
          sp.say(text, voice, { ...o, onDrop: () => (s.weg = g.t) });
        };
        sp.say('Ein langer Satz des Sprachstudios, der noch eine ganze Weile weiterspricht, bis er endlich fertig ist.', 'sprachstudio', {});
        warte('Das Studio wartet.', 'sprachstudioM', {});
        warte('OMI wartet mit Vorrang.', 'board', { priority: true });
        warte('Ein Megafon-Wunsch wartet.', 'adam', { stale: 30 });
        let lied = null;
        const an = g.t;
        g.onRadio('bananensaft', () => lied === null && (lied = g.t), { ansage: true });
        lauf(1.5);
        szene = { probe: true };
        lauf(40);
        szene = null;
        lauf(5);
        lagen++;
        const was = `${art}/${seed}`;
        // (höchstens ein Bild zu spät, wie ohne Szene)
        for (const s of saetze) ok(s.weg !== null && s.weg <= s.at + s.stale + 2 * sim.DT, `${was}: „${s.text}“ (Frist ${s.stale} s) verfällt erst nach ${s.weg === null ? '–' : (s.weg - s.at).toFixed(1)} s`);
        ok(lied !== null && lied - an <= 0.6 + 8 + 2 * sim.DT + 0.1, `${was}: Das Lied wartet ${lied === null ? '–' : (lied - an).toFixed(1)} s auf seine Ansage (Frist 8 s)`);
        sp.stopAll();
      }
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(lagen === 4, `Frist in Szenen: nur ${lagen} von 4 Lagen gefahren`);
}

// --- Namen aus dem Chat, wie man sie sagt (Code-Audit 11 R73-A6) ---------------------------------------------------
// „Das Naviziel wurde von biber Unterstrich bernd umgestellt“: Den Unterstrich nahmen nur das Sprachstudio und der
// Kaugummiautomat heraus, OMI und die Sprachdurchsagen nicht. Und zu einem Fan aus dem Discord, der sich in Zierschrift
// schreibt, liest manche Stimme die Nummer jedes Buchstabens vor. Jetzt gilt für jede Stimme dasselbe (speech.js
// aussprache), im Untertitel steht der Name, wie er ist, und alles andere bleibt, wie es ist.
{
  const saetze = [
    ['Das Naviziel wurde von biber_bernd umgestellt für 80 €.', 'Das Naviziel wurde von biber bernd umgestellt für 80 €.'],
    ['Danke an Earthworm Yoe ॐ 🐛 und 🎄 ⭐zinnia⭐ 🎄!', 'Danke an Earthworm Yoe und zinnia!'],
    ['Danke an Trinity2403 🎀, Sister_Snipterm und Florian78!', 'Danke an Trinity vierundzwanzig null drei, Sister Snipterm und Florian achtundsiebzig!'],
    ['Hallo TwisterDX/ Jens!', 'Hallo Twister De Iks Jens!'],
    ['pn68_depot und xxmanu64xxl', 'pn68 depot und xxmanu64xxl'],
    ['pn68_de, xxmanu64xx und Crystal_Soulvoice', 'Pe Enn achtundsechzig De E, Iks Iks Manu vierundsechzig Iks Iks und Kristel Sohl-Voice'],
    ['Danke an TanteKrümel, OtterImPyjamaTV und xX_Blinker_Xx!', 'Danke an Tante Krümel, Otter Im PyjamaTV und Blinker!'],
    ['Danke an 𝕹𝖔𝖈𝖙𝖍𝖔𝖗𝖎𝖘 für 50,00 €.', 'Danke an Nocthoris für 50,00 €.'],
    ...['Die Wette gilt: Trier in unter 62½ Minuten.', 'Willkommen im Süden! Ach nein, Mińsk Mazowiecki … −5 °C.', '„Schöner Brunnen“ – 1.503 € · 7,5 km/h'].map((s) => [s, s]),
  ];
  const alt = { window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  const stimme = [];
  globalThis.window = { speechSynthesis: { getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }], speak: (u) => stimme.push(u.text), cancel() {} } };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  try {
    for (const voice of Object.keys(VOICES))
      for (const [satz, soll] of saetze) {
        const sp = new Speech();
        let rand = null;
        sp.say(satz, voice, { onStart: (d, text) => (rand = text) });
        sp.stopAll();
        ok(stimme.at(-1) === soll && rand === satz, `Stimme ${voice}: „${stimme.at(-1)}“ statt „${soll}“, Untertitel „${rand}“`);
      }
  } finally {
    Object.assign(globalThis, { window: alt.window, SpeechSynthesisUtterance: alt.utt });
    if (alt.window === undefined) delete globalThis.window;
    if (alt.utt === undefined) delete globalThis.SpeechSynthesisUtterance;
  }
  // jeder Name, der im Stream vorkommt, ist dann für eine Stimme lesbar (fest hundert gewürfelte dazu)
  const namen = [...Array(997).keys()].map(viewerNameAt).concat(Array.from({ length: 100 }, viewerName), STAMM.map((s) => s.name), DISCORD_HERZEN, DISCORD_VIPS.map((v) => v.name));
  for (const a of DISCORD_ANTWORTEN) namen.push(a.name, ...(a.antwort ? [a.antwort.name] : []));
  const stumm = [...new Set(namen)].filter((n) => !/^[\p{Script=Latin}\d .'-]+$/u.test(aussprache(n)));
  ok(namen.length > 1100 && !stumm.length, `Namen, die eine Stimme nicht lesen kann: ${stumm.join(', ')}`);
}

// --- Untertitel mit dem Satz (Code-Audit 11 R28-S2) ----------------------------------------------------------------
// Wer spricht, zeigt seinen Untertitel, wenn der Satz wirklich beginnt (onStart), nicht beim Einreihen: Wartet er hinter
// einem anderen, stünde die Zeile sonst vor ihm und wäre weg, wenn er spricht (Herr Schönnbrun am Automaten: „Schöner
// Automat. Automaten-TV?“ hinter einer Durchsage). Quelltext: Keine Untertitel-Zeile bekommt die Dauer, die say beim
// Einreihen zurückgibt. Die Lage selbst prüft kaugummi-test (7b).
{
  const dir = new URL('../src/', import.meta.url);
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'));
  let saetze = 0;
  for (const f of files) {
    const lines = readFileSync(new URL(f, dir), 'utf8').split('\n');
    lines.forEach((line, i) => {
      const m = line.match(/(?:const|let)\s+(\w+)\s*=\s*[\w.?]*speech\??\.say\??\.?\(/);
      if (!m) return;
      saetze++;
      const v = m[1];
      const danach = lines.slice(i + 1, i + 5).join('\n');
      const re = new RegExp(`ui\\.(adam|megafon|nomi|studio|studioDurchsage|durchsage|naviDurchsage|brunnenAntwort)\\([^;]*\\b${v}\\b`);
      ok(!re.test(danach), `src/${f}:${i + 1}: Untertitel mit der Dauer aus say (beim Einreihen statt in onStart)`);
    });
  }
  ok(saetze >= 15, `Untertitel: nur ${saetze} Sätze mit Dauer gefunden`);
}

// --- Herrn Schönnbruns Sätze haben eine Zeile am Rand (R29-Antwort-n) ------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026 auf Code-Audit 11 R28, Frage 2: „Ein sehr schöner Brunnen.“ beim Hupen an
// einem Brunnen am Straßenrand bekommt eine Zeile wie seine anderen Sätze, mit dem Satz – bis dahin sprach er ohne.)
// Quelltext: Jeder Satz mit seiner Stimme (schoennbrun) zeigt in onStart eine Zeile. Im Stream: echtes Spiel, echte
// Sprachausgabe auf der Spielzeit; ein langer Satz spricht noch, als am Brunnen gehupt wird – die Zeile kommt, wenn er
// spricht, nicht beim Einreihen.
{
  const dir = new URL('../src/', import.meta.url);
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'));
  let seine = 0;
  for (const f of files) {
    const code = readFileSync(new URL(f, dir), 'utf8');
    for (const m of code.matchAll(/speech\??\.say\??\.?\(/g)) {
      // (der Aufruf bis zu seiner schließenden Klammer)
      let tiefe = 0;
      let j = m.index + m[0].length - 1;
      for (; j < code.length; j++) {
        if (code[j] === '(') tiefe++;
        else if (code[j] === ')' && --tiefe === 0) break;
      }
      const aufruf = code.slice(m.index, j + 1);
      if (!/,\s*'schoennbrun'/.test(aufruf)) continue;
      seine++;
      // (die Zeile in onStart selbst oder in der Funktion, die onStart ruft und die gleich davor steht)
      const davor = code.slice(Math.max(0, m.index - 600), m.index);
      ok(/onStart:/.test(aufruf) && (/onStart:[^]*ui\.(adam|megafon)\(/.test(aufruf) || /ui\.(adam|megafon)\(/.test(davor)), `src/${f}:${code.slice(0, m.index).split('\n').length}: Herr Schönnbrun spricht ohne Zeile am Rand (onStart)`);
    }
  }
  // (am Kaugummiautomaten spricht er in der Reihe der Sätze dort: automatenrede-test prüft zu jedem die Zeile)
  ok(seine >= 1, 'Herr Schönnbrun: keinen Satz mit seiner Stimme gefunden');
}
{
  const { SCHOENNBRUN } = await import('../src/data.js');
  const TEXT = 'Ein sehr schöner Brunnen.';
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  let lagen = 0;
  try {
    for (const seed of [2, 5, 9]) {
      timers = [];
      const sim = makeStream({ driver: DRIVERS.mittel, seed });
      const g = sim.game;
      uhr = g;
      const sp = new Speech();
      g.speech = sp;
      const zeilen = [];
      const adam = g.ui.adam?.bind(g.ui);
      g.ui.adam = (text, dur, name) => {
        const z = adam ? adam(text, dur, name) : {};
        const line = z && typeof z === 'object' ? z : {};
        zeilen.push({ text, name, t: g.t, line });
        return line;
      };
      let start = null;
      const say = sp.say.bind(sp);
      sp.say = (text, v, o = {}) => say(text, v, { ...o, onStart: (d, x) => (text === TEXT && start === null && (start = g.t), o.onStart?.(d, x)) });
      const lauf = (sek) => {
        for (let i = 0; i < Math.round(sek / sim.DT); i++) {
          sim.step(sim.DT);
          drain();
        }
      };
      // ein Brunnen am Straßenrand, 150 m voraus, schon gesehen (wie updateEvents ihn bestellt; in der Prüffahrt kommt
      // oft lange keiner, weil eine Ausfahrt davor liegt); es spricht noch ein langer Satz, dann wird gehupt
      lauf(20);
      for (let t = 0; t < 600 && (g.offAutobahn || g.tv || g.charging || g.automat || g.navi.stopping); t++) lauf(1);
      while (sp.busy || sp.queue.length || sp.satzPause) lauf(0.2);
      if (g.offAutobahn) continue;
      const s0 = g.player.s + 150;
      g.landmark = { type: 'brunnen', s: s0, seen: true, seenT: g.t, greeted: false, id: g.scenery.request('brunnen', s0) };
      sp.say('Ein langer Satz des Sprachstudios, der noch eine ganze Weile weiterspricht, bis er endlich fertig ist.', 'sprachstudio', {});
      lauf(0.2);
      g.honk();
      const gehupt = g.t;
      lauf(0.2);
      if (!g.landmark?.greeted) continue;
      lauf(25);
      const z = zeilen.filter((x) => x.text === TEXT);
      if (start === null && !z.length) continue;
      lagen++;
      ok(start !== null && start > gehupt + 3, `Brunnen am Rand, Keim ${seed}: Der Satz wartete nicht hinter dem langen (gehupt ${gehupt.toFixed(1)} s, gesprochen ab ${start?.toFixed(1)} s)`);
      ok(z.length === 1 && z[0].name === SCHOENNBRUN.name && start !== null && Math.abs(z[0].t - start) < 0.05,
        `Brunnen am Rand, Keim ${seed}: Zeile ${z.map((x) => `„${x.text}“ (${x.name}) ab ${x.t.toFixed(1)} s`).join(', ') || 'keine'}, gesprochen ab ${start?.toFixed(1)} s`);
      sp.stopAll();
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(lagen >= 2, `Brunnen am Rand: nur ${lagen} von 3 Lagen`);
}

// --- Ansagen nach einer Unterbrechung passen zur Lage von dann (R29-Antwort-13) ----------------------------------------
// (Regel des Eigentümers 19.12.2026, „Es ist wichtig, dass die Ansagen zur aktuellen Situation passen“, auf Code-Audit 11
// R28, Frage 1: Bricht eine Folge BrunnenTV einen wichtigen Satz OMIs ab und kommt er danach noch einmal
// (speech.js cutForEpisode), oder wartet er eine Szene ab (Game.say heldSay), lautet er wie dann – „Ladestopp
// eingeplant: … in 1,2 Kilometern“ mit der Entfernung von dann –, und passt er gar nicht mehr, entfällt er. Bis dahin
// kam er mit den Zahlen von vorher.) Weg dafür: wortlaut (Game.say → speech.js pump, bei jedem Beginn).
// Quelltext: Jeder Satz OMIs, der nach einer Unterbrechung wiederkommen kann (wichtig, ohne eigene Frist, nicht der
// Szene), und jeder Satz der Sprachausgabe mit Vorrang ohne Frist oder mit Frist ∞ trägt wortlaut – außer Sätzen, die
// immer stimmen (FEST, mit Grund).
{
  const FEST = new Map([
    ["'Akku leer. Die Stream-Technik verabschiedet sich.'", 'Streamende: danach keine Folge'],
    ["'Bitte einen Werkstatttermin vereinbaren.'", 'Streamende'],
    ['istSpaet(this.clock) ? ABSCHIED.nacht : ABSCHIED.tag', 'Streamende'],
    ['VERHAFTET.omi', 'Streamende'],
    ['VERHAFTET.durchsage', 'Streamende'],
    ['ABBRUCH.omi', 'Streamabbruch: Ende'],
    ['v.omi', 'Hey OMI: die Heizung ist an, bleibt wahr'],
    ['CHARGE_LINES.live', 'Startszene'],
    ['CHARGE_LINES.greet', 'Startszene: Gruß vor dem Stream'],
    ['q.antwort', 'Abspann: Antwort der Stadtpolizei'],
    ['text', 'Game.sayFrisch/studio.announce: reichen weiter bzw. „Keine Gebote mehr“, stimmt bis zum Ende'],
  ]);
  // … und jeder beiläufige Satz OMIs (priority: false) trägt wortlaut oder eine eigene Frist, außer er stimmt auch eine
  // Viertelminute später noch (BLEIBT, mit Grund): So lange kann er hinter anderen warten (speech.js STALE). (Code-Audit
  // 11 R69-A12, 23.12.2026: „Verbindung schwach. Alle fünfzehn SIM-Karten werden neu gebündelt.“ kam sechs Sekunden,
  // nachdem das Bild wieder da war)
  const BLEIBT = new Map([
    ['S.omi', 'Bezahlschranke: Der Chat hat bezahlt, die Schranke ist offen'],
    ['this.schadenSatz(kind, e.zone)', 'Rempler: Die Beule bleibt'],
    ['WISCHWASSER.leer', 'bis zum nächsten Ladestopp'],
    ['fillTemplate(pickR(WUNSCH.omi), { ort: w.ort, wunsch: D.kurz })', 'Wunschbrunnen: Der Wunsch ist erfüllt'],
  ]);
  let beilaeufig = 0;
  const dir = new URL('../src/', import.meta.url);
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'));
  let geprueft = 0;
  const aufrufe = (code, re) =>
    [...code.matchAll(re)].map((m) => {
      let tiefe = 0;
      let j = m.index + m[0].length - 1;
      for (; j < code.length; j++) {
        if (code[j] === '(') tiefe++;
        else if (code[j] === ')' && --tiefe === 0) break;
      }
      return { at: m.index, text: code.slice(m.index + m[0].length, j) };
    });
  for (const f of files) {
    const code = readFileSync(new URL(f, dir), 'utf8');
    const zeile = (at) => code.slice(0, at).split('\n').length;
    const omi = f === 'game/game.js' || f.startsWith('game/parts/') ? /\bthis\.(say|sayFrisch)\(/g : /\b(?:this\.g|g|game)\.(say|sayFrisch)\(/g;
    const sprache = /speech\??\.say\??\.?\(/g;
    for (const [art, re] of [['omi', omi], ['sprache', sprache]]) {
      if (art === 'omi' && !/^game\//.test(f)) continue;
      for (const a of aufrufe(code, re)) {
        const erstes = (/^'[^']*'/.exec(a.text.trim())?.[0] ?? a.text.split(/,\s*(?![^(]*\))/)[0]).trim();
        if (art === 'omi') {
          if (/priority:\s*false/.test(a.text) && !/scene:\s*true/.test(a.text)) {
            beilaeufig++;
            ok(/\b(wortlaut|stale)\b/.test(a.text) || BLEIBT.has(erstes), `src/${f}:${zeile(a.at)}: „${erstes}“ wartet bis zu ${STALE.sonst} s hinter anderen Sätzen und kommt dann, auch wenn er nicht mehr stimmt (weder wortlaut noch stale)`);
          }
          if (/priority:\s*false|scene:\s*true/.test(a.text) || (f === 'game/game.js' && /^text, mood, (opts|\{ navi)/.test(a.text))) continue;
        } else {
          const vorrang = /priority:\s*(true|priority)/.test(a.text);
          const frist = /stale:\s*([^,}]+)/.exec(a.text)?.[1]?.trim();
          if (/episode:\s*true/.test(a.text) || !(frist === 'Infinity' || (vorrang && !frist))) continue;
        }
        geprueft++;
        if (/\bwortlaut\b/.test(a.text) || FEST.has(erstes)) continue;
        ok(false, `src/${f}:${zeile(a.at)}: „${erstes}“ kann nach einer Folge oder Szene wiederkommen und lautet dann wie vorher (kein wortlaut)`);
      }
    }
  }
  ok(geprueft >= 15, `Ansagen nach einer Unterbrechung: nur ${geprueft} Sätze geprüft`);
  ok(beilaeufig >= 15, `Beiläufige Sätze OMIs: nur ${beilaeufig} geprüft`);
}
{
  const { REISE_AKKU, BOARD, fillTemplate } = await import('../src/data.js');
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  const gefahren = [];
  // Reisekilometer bis zu dem Ladeplatz, den ein Satz nennt, wie die Fahrt sie in diesem Moment zählt. In einer Warnung
  // unter 25 oder 10 % („… Einplanen?“, „… Bitte dort laden.“) gelten sie erst nach OMIs Satz (akku.js genannt): Kurz vor
  // einem Knoten steht bis dahin fest, wie es weitergeht. (Code-Audit 11 R78-A33; Rüttel-Probe zu PR 468, 24.12.2026,
  // Verschiebung 1: OMI nannte Hanau „in 6,1 Kilometern“, der Prüfstand rechnete noch 4,4)
  const bisPlatz = (g, text) => {
    const warnung = /Einplanen\?$|Bitte dort laden\.$/.test(text) ? [g.akku.genannt(), ...g.akku.plaetze(REISE_AKKU.satz)] : [];
    return [...warnung, ...g.world.trip().restsAhead(8, undefined, 0, true)].find((q) => q && text.includes(q.name))?.km;
  };
  // Ein Stream bis zur freien Fahrt auf der Autobahn, echte Sprachausgabe; jeder Satz mit seinen Beginnen (gesprochener
  // Wortlaut, Akku und Kilometer von dann) und ob er entfiel
  // (auch: was die Lage außerdem braucht)
  const stream = (seed, auch = () => true) => {
    timers = [];
    const sim = makeStream({ driver: { ...DRIVERS.mittel }, seed, endless: true, charge: true });
    const g = sim.game;
    uhr = g;
    const sp = new Speech();
    g.speech = sp;
    const log = [];
    const say = sp.say.bind(sp);
    sp.say = (text, voice, o = {}) => {
      const rec = { text, starts: [], weg: false };
      log.push(rec);
      return say(text, voice, { ...o, onStart: (d, x) => (rec.starts.push({ t: g.t, text: x, pct: Math.round(g.player.battery), km: bisPlatz(g, x) }), o.onStart?.(d, x)), onDrop: () => ((rec.weg = true), (rec.wegT ??= g.t), o.onDrop?.()) });
    };
    const lauf = (sek) => {
      for (let i = 0; i < Math.round(sek / sim.DT); i++) {
        sim.step(sim.DT);
        drain();
      }
    };
    lauf(20);
    for (let t = 0; t < 900 && (g.offAutobahn || g.tv || g.charging || g.automat || g.navi.stopping || g.halt || sp.busy || sp.queue.length || sp.satzPause || !auch(g)); t++) lauf(1);
    return g.offAutobahn || g.tv || g.charging ? null : { sim, g, sp, log, lauf };
  };
  // der Satz beginnt, gleich darauf beginnt eine Folge (sie bricht ihn ab), während ihr ändert sich die Lage (aendern),
  // dann endet sie. Der Wagen hält in ihr an wie im Spiel und rollt dabei aus, danach sind es weniger Kilometer. (Bis
  // 23.12.2026 fuhr er 45 s mit Tempo weiter: Mit verschobenem Zufall lag der Ladeplatz nach der Folge hinter ihm, und
  // der Satz entfiel zu Recht.)
  const folge = (S, rec, aendern, dauer = 45) => {
    for (let i = 0; i < 300 && !rec.starts.length; i++) S.lauf(0.1);
    if (!rec.starts.length) return false;
    S.lauf(0.3);
    S.sp.episode(true);
    aendern();
    const { driver } = S.sim;
    const tempo = driver.cruise;
    driver.cruise = 0;
    S.lauf(dauer);
    driver.cruise = tempo;
    S.sp.episode(false);
    S.lauf(15);
    return true;
  };
  // Der nächste Ladeplatz, auch einer abseits des Wegs, liegt so weit voraus, dass er nach der Folge noch kommt, und seine
  // Ausfahrt so weit, dass OMI auch dann noch Kilometer nennt (kurz davor nennt sie die Ausfahrt: akku.js wo, R80-A16)
  const platzVoraus = (g) => {
    const q = g.world.trip().nextRest(undefined, undefined, true);
    return !!q && q.km > 3 && q.ausfahrt > 3000;
  };
  const neu = (S, n) => S.log.slice(n);
  // (Game.say reiht erst nach dem Gong ein: warten, bis der Satz in der Sprachausgabe steht)
  const warte = (S, n, pred, sek = 6) => {
    let rec = neu(S, n).find(pred);
    for (let i = 0; i < sek * 5 && !rec; i++) {
      S.lauf(0.2);
      rec = neu(S, n).find(pred);
    }
    return rec;
  };
  // („in einem Kilometer“ ist eine Zahl wie jede andere: akku.js kmWords schreibt die Eins aus. Rüttel-Probe, 23.12.2026,
  // Verschiebung 26: aus 5,7 wurde 1, und der Prüfstand las keine Zahl)
  const km = (text) => Number((/in ([\d,]+|einem) Kilometern?/.exec(text)?.[1] ?? 'NaN').replace('einem', '1').replace(',', '.'));
  // Beide Male nennt der Satz die Kilometer von dann (akku.js kmWords rundet auf Zehntel auf, ab 10 km auf ganze), und es
  // sind wirklich andere als vorher: weniger, oder mehr, wenn das Navi inzwischen einen anderen Weg nimmt
  const kmVonDann = ([a, b]) => [a, b].every((x) => Math.abs(km(x.text) - x.km) <= (x.km < 10 ? 0.11 : 0.51)) && Math.abs(a.km - b.km) > 0.3;
  const zeig = (rec) => rec.starts.map((x) => `„${x.text}“ (Akku ${x.pct} %, ${x.km?.toFixed(2)} km)`).join(' → ');
  try {
    for (const seed of [4, 6]) {
      // 1. „Ladestopp eingeplant: … in X Kilometern.“ – nach der Folge mit den Kilometern von dann
      let S = stream(seed, platzVoraus);
      if (S) {
        const n = S.log.length;
        S.g.akku.planStop();
        const rec = warte(S, n, (r) => r.text.startsWith('Ladestopp eingeplant: '));
        if (rec && folge(S, rec, () => {})) {
          const [a, b] = rec.starts;
          ok(rec.starts.length === 2 && kmVonDann(rec.starts), `Keim ${seed}: „Ladestopp eingeplant“ nach der Folge: ${zeig(rec)}`);
          gefahren.push(`Ladestopp km ${seed}: ${a && km(a.text)} → ${b && km(b.text)}`);
        } else ok(false, `Keim ${seed}: Lage „Ladestopp eingeplant“ nicht gebaut`);
      }
      // 2. … und entfällt, wenn der Stopp während der Folge gestrichen wurde
      S = stream(seed);
      if (S) {
        const n = S.log.length;
        S.g.akku.planStop();
        const rec = warte(S, n, (r) => r.text.startsWith('Ladestopp eingeplant: '));
        const trip = S.g.world.trip();
        if (rec && folge(S, rec, () => (trip.setStop(-1), trip.setPost(-1)))) {
          ok(rec.starts.length === 1 && rec.weg, `Keim ${seed}: „Ladestopp eingeplant“ kommt nach der Folge, obwohl der Stopp gestrichen ist: ${rec.starts.map((x) => '„' + x.text + '“').join(' → ')}`);
          gefahren.push(`Ladestopp gestrichen ${seed}`);
        } else ok(false, `Keim ${seed}: Lage „Ladestopp gestrichen“ nicht gebaut`);
      }
      // 3. Die Navi-Durchsage zu einem Ziel, das während der Folge überboten wurde, entfällt; bleibt es, kommt sie ganz
      for (const ueberboten of [true, false]) {
        S = stream(seed);
        if (!S) continue;
        const { g } = S;
        const nv = g.navi;
        if (!nv.target || g.auction.phase !== 'offen') continue;
        g.T.bid = 999;
        const t = nv.target;
        g.auction.said = null;
        const n = S.log.length;
        g.announceTarget(t);
        const rec2 = warte(S, n, (r) => r.text.startsWith('Das Naviziel wurde'));
        const anders = g.bidTargets().find((x) => x !== t);
        if (rec2 && anders && folge(S, rec2, () => ueberboten && nv.overbid(g.player.s, 'Prüfstand', 10, anders))) {
          if (ueberboten) ok(rec2.starts.length === 1 && rec2.weg, `Keim ${seed}: Navi-Durchsage für ${t.name} kommt nach der Folge, obwohl ${anders.name} im Navi steht`);
          else ok(rec2.starts.length === 2 && rec2.starts[1].text === rec2.text, `Keim ${seed}: Navi-Durchsage nach der Folge (Ziel unverändert): ${rec2.starts.map((x) => '„' + x.text + '“').join(' → ')}`);
          gefahren.push(`Navi ${ueberboten ? 'überboten' : 'gleich'} ${seed}`);
        } else ok(false, `Keim ${seed}: Lage Navi-Durchsage (${ueberboten}) nicht gebaut`);
      }
      // 4. Akku-Warnung: nach der Folge mit den Prozent von dann; geladen, entfällt sie
      for (const geladen of [false, true]) {
        S = stream(seed, platzVoraus);
        if (!S) continue;
        const { g } = S;
        const p = g.player;
        const n = S.log.length;
        // (der Prüffahrer plant den Stopp nicht ein: Sonst passte „Einplanen?“ nicht mehr, und die Warnung entfiele)
        g.akku.planStop = () => {};
        p.battery = 22;
        g.akku.warned = 0;
        let rec = null;
        for (let i = 0; i < 100 && !rec; i++) {
          S.lauf(0.2);
          p.battery = Math.min(p.battery, 22);
          rec = neu(S, n).find((r) => r.text.startsWith('Akku '));
        }
        if (rec && folge(S, rec, () => (p.battery = geladen ? 90 : 18), 20)) {
          if (geladen) ok(rec.starts.length === 1 && rec.weg, `Keim ${seed}: Akku-Warnung kommt nach der Folge bei ${Math.round(p.battery)} %: ${rec.starts.map((x) => '„' + x.text + '“').join(' → ')}`);
          else ok(rec.starts.length === 2 && rec.starts[1].text.startsWith(`Akku ${rec.starts[1].pct} Prozent`) && rec.starts[1].pct < rec.starts[0].pct && kmVonDann(rec.starts), `Keim ${seed}: Akku-Warnung nach der Folge: ${zeig(rec)}`);
          gefahren.push(`Akku ${geladen ? 'geladen' : '18 %'} ${seed}`);
        } else ok(false, `Keim ${seed}: Lage Akku-Warnung (${geladen}) nicht gebaut: ${neu(S, n).map((r) => r.text.slice(0, 40)).join(' | ')} warned ${g.akku.warned} Akku ${p.battery.toFixed(1)}`);
      }
      // 5. heldSay: „Regen erkannt“ wartet eine Szene ab – hört der Regen in ihr auf, entfällt der Satz
      for (const vorbei of [true, false]) {
        S = stream(seed);
        if (!S) continue;
        const { g } = S;
        let szene = null;
        const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), 'charging').get;
        Object.defineProperty(g, 'charging', { get: () => szene || proto.call(g), configurable: true });
        szene = { probe: true };
        const W = g.weather;
        Object.assign(W, { active: true, level: 0.2, target: 0.6, announced: false, dur: 60, front: 0 });
        S.lauf(2);
        const gehalten = g.heldSay.some((h) => h[0] === BOARD.rain);
        if (vorbei) Object.assign(W, { active: false, target: 0 });
        szene = null;
        const n = S.log.length;
        g.sayHeld();
        S.lauf(12);
        const rec = neu(S, n).find((r) => r.text === BOARD.rain);
        ok(gehalten, `Keim ${seed}: „Regen erkannt“ wartete nicht auf das Ende der Szene`);
        if (vorbei) ok(!rec || !rec.starts.length, `Keim ${seed}: „Regen erkannt“ nach der Szene, obwohl es nicht mehr regnet`);
        else ok(rec && rec.starts.length === 1, `Keim ${seed}: „Regen erkannt“ nach der Szene fehlt, obwohl es regnet`);
        gefahren.push(`Regen ${vorbei ? 'vorbei' : 'weiter'} ${seed}`);
      }
      // 6. Ein Satz, der schon beim Sagen nicht mehr gilt, entfällt vor Gong und Miene (Code-Audit 11 R30-D1): zwei
      // Navi-Durchsagen warten eine Szene ab, das Ziel der ersten ist in ihr überboten – nach der Szene genau ein
      // Navi-Gong, und nur die zweite spricht. (Bis dahin prüfte erst die Sprachausgabe nach dem Gong: Keim 905 im
      // Prüffahrer, Gebot auf Augsburg, Ladestopp, das Glücksrad stellte auf Karlsruhe – ein Gong ohne Satz.) Dazu jeder
      // Weg durch Game.say: navi oder nicht, wortlaut null – kein Gong, keine Glocke, keine Miene, onDrop genau einmal.
      S = stream(seed);
      if (S && S.g.navi.target && S.g.auction.phase === 'offen') {
        const { g } = S;
        const nv = g.navi;
        g.T.bid = 999;
        let szene = null;
        const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), 'charging').get;
        Object.defineProperty(g, 'charging', { get: () => szene || proto.call(g), configurable: true });
        let gongs = 0;
        let toene = 0;
        let mienen = 0;
        g.audio.naviGong = () => (gongs++, toene++);
        g.audio.nomiChime = () => toene++;
        const setMood = g.cockpit.nomi.setMood?.bind(g.cockpit.nomi);
        g.cockpit.nomi.setMood = (...a) => (mienen++, setMood?.(...a));
        const t = nv.target;
        const anders = g.bidTargets().find((x) => x !== t);
        szene = { probe: true };
        g.auction.said = null;
        g.announceTarget(t);
        nv.overbid(g.player.s, 'Prüfstand', 10, anders);
        g.announceTarget(anders);
        S.lauf(2);
        const gehalten = g.heldSay.filter((h) => h[2]).length;
        szene = null;
        const n = S.log.length;
        gongs = 0;
        g.sayHeld();
        S.lauf(12);
        // (ihr Gong klingt erst, wenn sie dran ist – wartet sie hinter anderen Sätzen, bis dahin, R32-Antwort-s)
        const naviNeu = () => neu(S, n).filter((r) => r.text.startsWith('Das Naviziel wurde'));
        for (let i = 0; i < 40 && naviNeu().some((r) => !r.starts.length && !r.weg); i++) S.lauf(1);
        const navi = naviNeu();
        ok(gehalten === 2, `Keim ${seed}: ${gehalten} statt 2 Navi-Durchsagen warteten die Szene ab`);
        ok(gongs === 1 && navi.length === 1 && navi[0].text.includes(anders.name) && navi[0].starts.length === 1, `Keim ${seed}: nach der Szene ${gongs} Navi-Gong(s) für ${navi.length} Navi-Durchsage(n) (${navi.map((r) => '„' + r.text + '“').join(', ')}), erwartet einer für ${anders.name}`);
        for (const navi2 of [true, false]) {
          toene = 0;
          mienen = 0;
          let weg = 0;
          const m = S.log.length;
          g.say('Prüfstand: gilt nicht mehr.', 'happy', { navi: navi2, wortlaut: () => null, onDrop: () => weg++ });
          const sofort = [toene, mienen];
          S.lauf(3);
          const gesagt = neu(S, m).filter((r) => r.text === 'Prüfstand: gilt nicht mehr.').length;
          ok(sofort[0] === 0 && sofort[1] === 0 && weg === 1 && !gesagt, `Keim ${seed}: Game.say (navi ${navi2}) mit wortlaut null: ${sofort[0]} Gong/Glocke, ${sofort[1]} Miene, onDrop ${weg}×, ${gesagt}× in der Sprachausgabe`);
        }
        gefahren.push(`Gong ohne Satz ${seed}`);
      } else ok(false, `Keim ${seed}: Lage „Gong ohne Satz“ nicht gebaut`);
      // 7. Der Gong kommt erst direkt vor dem Satz (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11
      // R32-Antwort-s): Eine Navi-Durchsage wartet hinter einer gekauften Durchsage – kein Gong, keine Miene, solange sie
      // wartet. Wird ihr Ziel dabei überboten (ein Gebot im Rennen, das nicht angesagt wird), entfällt sie ganz ohne Gong;
      // sonst klingt ihr Gong nach dem Ende der anderen (und der Pause), und GONG.navi später beginnt sie. Dasselbe für
      // einen Satz OMIs mit ihrer Glocke (GONG.omi). (Bis dahin klang der Gong beim Sagen: R30-durchsicht Frage 1.)
      for (const fall of ['überboten', 'navi', 'omi']) {
        S = stream(seed);
        if (!S || !S.g.navi.target || S.g.auction.phase !== 'offen') {
          ok(false, `Keim ${seed}: Lage „Gong vor dem Satz“ (${fall}) nicht gebaut`);
          continue;
        }
        const { g, sp } = S;
        const nv = g.navi;
        g.T.bid = 999;
        const toene = [];
        let mienen = 0;
        g.audio.naviGong = () => toene.push({ t: g.t, navi: true });
        g.audio.nomiChime = () => toene.push({ t: g.t, navi: false });
        const setMood = g.cockpit.nomi.setMood?.bind(g.cockpit.nomi);
        g.cockpit.nomi.setMood = (...a) => (mienen++, setMood?.(...a));
        const n = S.log.length;
        const DS_TEXT = 'Prüfstand: Eine lange gekaufte Durchsage, die gut acht Sekunden dauert, damit OMI hinter ihr wartet.';
        sp.say(DS_TEXT, 'karla', { ds: true });
        const t = nv.target;
        const anders = g.bidTargets().find((x) => x !== t);
        const OMI_TEXT = 'Prüfstand: OMI wartet hinter der Durchsage.';
        if (fall === 'omi') g.say(OMI_TEXT, 'talk');
        else {
          g.auction.said = null;
          g.announceTarget(t);
        }
        const sofort = [toene.length, mienen];
        if (fall === 'überboten') {
          S.lauf(1);
          nv.overbid(g.player.s, 'Prüfstand', 10, anders);
        }
        const ds = neu(S, n).find((r) => r.text === DS_TEXT);
        for (let i = 0; i < 300 && (!ds?.starts.length || sp.current?.text === DS_TEXT); i++) S.lauf(0.1);
        const ende = g.t;
        // (vor ihr können noch andere warten – eine Ausfahrt hat weniger Zeit: bis sie entschieden ist)
        const finde = () => neu(S, n).find((r) => (fall === 'omi' ? r.text === OMI_TEXT : r.text.startsWith('Das Naviziel wurde')));
        for (let i = 0; i < 300 && !(finde()?.starts.length || finde()?.weg); i++) S.lauf(0.2);
        S.lauf(0.5);
        const rec = finde();
        const eigen = toene.filter((x) => x.navi === (fall !== 'omi'));
        ok(eigen.every((x) => x.t >= ende - 1e-6), `Keim ${seed} (${fall}): ${fall === 'omi' ? 'Glocke' : 'Navi-Gong'} bei ${eigen.map((x) => x.t.toFixed(2)).join(', ')}, während die Durchsage bis ${ende.toFixed(2)} sprach`);
        ok(sofort[0] === 0 && sofort[1] === 0, `Keim ${seed} (${fall}): Gong/Miene schon beim Einreihen hinter der Durchsage: ${sofort[0]} Gong(s), ${sofort[1]} Miene(n)`);
        if (fall === 'überboten') ok(!eigen.some((x) => x.t <= rec?.wegT) && rec?.weg && !rec.starts.length, `Keim ${seed}: überbotene Navi-Durchsage hinter der Durchsage: ${eigen.length} Navi-Gong(s), ${rec ? (rec.weg ? 'entfallen' : rec.starts.length + '× begonnen') : 'nie eingereiht'}`);
        else {
          const sec = fall === 'omi' ? GONG.omi : GONG.navi;
          const st = rec?.starts[0];
          const gg = st && eigen.find((x) => Math.abs(st.t - x.t - sec) <= 2 * S.sim.DT + 1e-6);
          ok(rec?.starts.length === 1 && gg && gg.t >= ende - 1e-6, `Keim ${seed} (${fall}): Gong ${eigen.map((x) => x.t.toFixed(2)).join(', ') || 'keiner'}, Durchsage zu Ende ${ende.toFixed(2)}, Satz begann ${st ? st.t.toFixed(2) : 'nie'} (erwartet: Gong nach dem Ende, Satz ${sec} s danach)`);
        }
        gefahren.push(`Gong vor dem Satz ${fall} ${seed}`);
      }
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(gefahren.length >= 22, `Ansagen nach einer Unterbrechung: nur ${gefahren.length} Lagen (${gefahren.join(' · ')})`);
  console.log(`  Ansagen nach einer Unterbrechung: ${gefahren.join(' · ')}`);
  void REISE_AKKU;
  void fillTemplate;
}

// --- Der Zweiklang des Sprachstudios kommt mit seinem Satz (Code-Audit 11 R42-T2) -----------------------------------
// Wie OMIs Gong (R32-Antwort-s): Der Zweiklang klingt erst, wenn der Satz des Studios dran ist und gilt – nicht beim
// Einreihen hinter einer Durchsage, und nie für einen Satz, der dort verfällt (Liedansage, Frist 8 s). Echte
// Sprachausgabe, echtes Studio (studio.radio, announce), falsche Uhr. Dazu im Quelltext: Kein anderer Ort in src/ spielt
// den Zweiklang (659,25 + 523,25 Hz) an der Warteschlange vorbei, auch der Abspann (main.js abspannAnsage) nicht.
{
  const { Studio } = await import('../src/game/studio.js');
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = 0;
  let timers = [];
  let tid = 0;
  performance.now = () => now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const bis = (ms) => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > ms) break;
      const x = timers.shift();
      now = Math.max(now, x.at);
      x.fn();
    }
    now = ms;
  };
  try {
    for (const [was, lang, sag] of [
      ['Liedansage hinter einer langen Durchsage (verfällt)', true, (st, log) => st.radio('Jetzt kommt Bananensaft Boost.', () => log.push(`fertig ${now}`))],
      ['Liedansage hinter einer kurzen Durchsage', false, (st, log) => st.radio('Jetzt kommt Bananensaft Boost.', () => log.push(`fertig ${now}`))],
      ['„Keine Gebote“ hinter einer Durchsage', false, (st) => st.announce('Keine Gebote mehr.')],
    ]) {
      const sp = new Speech();
      const log = [];
      const g = { t: 0, money: 0, voiceUntil: 0, funkloch: 0, tv: null, charging: null, automat: null, speech: sp,
        audio: { tone: (f) => log.push(`ton ${f} ${now} ${sp.current ? sp.current.voiceKey : '-'}`) },
        ui: { studio: () => (log.push(`an ${now}`), {}), studioDurchsage: () => (log.push(`an ${now}`), {}) } };
      const st = new Studio(g);
      const text = lang ? 'Liebe Zuschauer, bitte beachten Sie: Der Fahrer dieses Fahrzeugs wird gebeten, sich umgehend an der Information zu melden. Vielen Dank.' : 'Eine kurze Durchsage.';
      const d = sp.say(text, 'kassandra');
      const s0 = now;
      bis(s0 + 1000);
      sag(st, log);
      bis(s0 + 30000);
      const toene = log.filter((x) => x.startsWith('ton '));
      const an = log.filter((x) => x.startsWith('an '));
      ok(!toene.some((x) => x.endsWith(' kassandra')), `${was}: Zweiklang mitten in der Durchsage (${log.join(' | ')}, Durchsage bis ${Math.round(s0 + d * 1000)} ms)`);
      if (lang) ok(!toene.length && !an.length && log.some((x) => x.startsWith('fertig')), `${was}: ${log.join(' | ')}`);
      else ok(toene.length === 2 && an.length === 1 && toene.every((x) => Number(x.split(' ')[2]) === Number(an[0].split(' ')[1])), `${was}: Zweiklang nicht genau beim Satz (${log.join(' | ')})`);
      sp.stopAll();
    }
    // ohne andere Stimme: Zweiklang und Satz zugleich, wie bisher
    const sp = new Speech();
    const log = [];
    const st = new Studio({ t: 0, money: 0, voiceUntil: 0, funkloch: 0, tv: null, charging: null, automat: null, speech: sp, audio: { tone: (f) => log.push(`ton ${now}`) }, ui: { studio: () => (log.push(`an ${now}`), {}) } });
    st.radio('Jetzt kommt Bananensaft Boost.');
    bis(now + 10000);
    ok(/^ton (\d+) \| ton \1 \| an \1$/.test(log.join(' | ')), `Liedansage ohne andere Stimme: ${log.join(' | ')}`);
    sp.stopAll();
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  // Quelltext: Der Zweiklang steht nur in studio.js zweiklang; wer ihn braucht, gibt ihn dem Satz (gong: zweiklang(…))
  const wo = [];
  const lies = (d) => readdirSync(new URL(`../src/${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lies(`${d}${e.name}/`) : e.name.endsWith('.js') ? [`${d}${e.name}`] : []));
  for (const f of lies('')) {
    const zeilen = readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').split('\n');
    zeilen.forEach((z, i) => /tone\??\.?\(\s*(659\.25|523\.25)\s*,\s*0\.(16|24)\b/.test(z) && wo.push(`${f}:${i + 1}`));
  }
  ok(wo.length === 2 && wo.every((x) => x.startsWith('game/studio.js')), `Zweiklang des Studios außerhalb von studio.js zweiklang: ${wo.join(', ')}`);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/speech\.say\(text, 'sprachstudio', \{[^}]*gong: zweiklang\(/.test(main), 'main.js abspannAnsage: Die Liedansage im Abspann trägt den Zweiklang nicht als gong');
  console.log('  Zweiklang des Studios: erst mit seinem Satz – hinter einer Durchsage nicht, für eine verfallene Liedansage nie');
}

// --- Das Megafon des Megafon-Wunschs klingt mit seinem Satz (Code-Audit 11 R43-D3) ---------------------------------
// Der Wunsch aus dem Live-Bereich (AKTIONEN megafon) ruft Mini Adam durchs Megafon: Das Megafon (audio.megafon) gehört zu
// seinem Satz wie OMIs Gong. Es klang beim Einreihen – mitten in einen Satz des Studios oder OMIs, und kurz vor einer
// Folge gekauft gut 25 s vor dem Wunsch, der hinter der Folge wartete, oder ganz ohne ihn. Echtes Spiel (stream-sim) und
// echte Sprachausgabe auf der Spielzeit; der Chat kauft auf dem echten Weg (updateEvents, Wurf auf den Megafon-Wunsch):
// hinter einem langen Satz des Studios und kurz vor einer Folge. Jedes Megafon außerhalb einer Folge klingt, wenn sein
// Wunsch beginnt, und dann spricht niemand sonst.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  const gezaehlt = { hinter: 0, folge: 0 };
  let versucht = 0;
  try {
    for (const lage of ['hinter', 'folge']) {
      for (const seed of lage === 'hinter' ? [3, 7, 11, 4242] : [3, 7, 11, 4242, 12, 1]) {
        timers = [];
        const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
        const g = sim.game;
        uhr = g;
        const sp = new Speech();
        g.speech = sp;
        const wuensche = [];
        const say = sp.say.bind(sp);
        sp.say = (text, voice, o = {}) => {
          if (!MEGAFON_WUENSCHE.includes(text)) return say(text, voice, o);
          const r = { t0: g.t, starts: [], drops: [] };
          wuensche.push(r);
          return say(text, voice, { ...o, onStart: (d, x) => (r.starts.push(g.t), o.onStart?.(d, x)), onDrop: () => (r.drops.push(g.t), o.onDrop?.()) });
        };
        const toene = [];
        const audio = g.audio;
        g.audio = new Proxy(audio, { get: (t, k) => (k === 'megafon' ? () => toene.push({ t: g.t, tv: !!g.tv, wer: sp.current ? sp.current.text : null }) : t[k]) });
        let kauf = null;
        for (let i = 0; i < (30 * 60) / sim.DT && !g.over; i++) {
          let zufall = null;
          const frei = g.t > 60 && g.player.s > 2500 && !g.tv && !g.charging && !g.automat && !g.halt && !g.navi.stopping;
          const passt = lage === 'hinter' ? !sp.current && !sp.queue.length && g.folgeIn() > 60 : g.navi.target && g.folgeIn() < 7;
          if (!kauf && frei && passt) {
            kauf = g.t;
            if (lage === 'hinter') sp.say('Ein langer Satz des Sprachstudios, der noch eine ganze Weile weiterspricht, bis er endlich fertig ist.', 'sprachstudio', {});
            g.T.trunk = 0;
            const erlaubt = AKTIONEN.filter((x) => (!x.needs || g.up[x.needs]) && (x.id !== 'heyomi' || g.heyOmiKaufbar()));
            const k = erlaubt.findIndex((x) => x.id === 'megafon');
            zufall = Math.random;
            if (k >= 0) Math.random = () => (k + 0.5) / erlaubt.length;
          }
          sim.step(sim.DT);
          if (zufall) Math.random = zufall;
          drain();
          if (kauf !== null && g.t > kauf + 90) break;
        }
        const was = `${lage}/${seed}`;
        const w = wuensche.filter((r) => r.t0 >= (kauf ?? Infinity));
        if (kauf !== null && w.length) gezaehlt[lage]++;
        // (R43-D4: Wer kurz vor der Folge den Wunsch kauft, hört ihn – sonst kauft dort niemand den Megafon-Wunsch;
        // er verfiel hinter der Folge bezahlt und ungehört)
        if (lage === 'folge' && kauf !== null) {
          versucht++;
          const dank = sim.log.chat.some((m) => /»Megafon-Wunsch«/.test(m.text) && m.t >= kauf && m.t < kauf + 0.1);
          if (dank) ok(w.some((r) => r.starts.length), `${was}: Megafon-Wunsch kurz vor der Folge gekauft (${kauf.toFixed(1)} s), nie zu hören (${w.map((r) => (r.drops.length ? 'entfallen ' + r.drops[0].toFixed(1) : '–')).join(', ')})`);
        }
        for (const ton of toene.filter((x) => !x.tv)) {
          const r = wuensche.find((q) => q.starts.some((t) => Math.abs(t - ton.t) < 1e-6));
          ok(r && (ton.wer === null || MEGAFON_WUENSCHE.includes(ton.wer)), `${was}: Megafon bei ${ton.t.toFixed(1)} s ${r ? '' : 'ohne Beginn eines Wunschs '}${ton.wer && !MEGAFON_WUENSCHE.includes(ton.wer) ? '– es spricht gerade „' + ton.wer.slice(0, 40) + '“' : ''} (Wünsche: ${wuensche.map((q) => `${q.t0.toFixed(1)} → ${q.starts.map((t) => t.toFixed(1)).join(',') || (q.drops.length ? 'entfallen' : '–')}`).join('; ')})`);
        }
        for (const r of w) ok(r.starts.length <= toene.filter((x) => !x.tv && r.starts.includes(x.t)).length, `${was}: Wunsch ab ${r.starts.map((t) => t.toFixed(1)).join(',')} ohne sein Megafon`);
        sp.stopAll();
      }
    }
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(gezaehlt.hinter >= 3, `Megafon-Wunsch hinter einem Satz des Studios nur ${gezaehlt.hinter}× gekauft`);
  ok(versucht >= 6, `kurz vor einer Folge nur ${versucht}× gewürfelt`);
  console.log(`  Megafon-Wunsch: das Megafon mit dem Satz (${gezaehlt.hinter}× hinter dem Studio, ${gezaehlt.folge}× kurz vor einer Folge gekauft)`);
}

// --- Ein Satz mit wortlaut gilt, wenn er gesagt wird (Code-Audit 11 R30-D2) ----------------------------------------
// (wortlaut lässt einen Satz entfallen, der nicht mehr passt – nicht einen, der eben erst entstand. Bis R30-D2 fand die
// Prüfung von „Ladestopp eingeplant“ (akku.js planStop) einen Stopp hinter dem Ziel nicht – L im Zielort, der nächste Park
// liegt dahinter –, und der Satz entfiel schon beim Einplanen: L plante, OMI schwieg. Keim 1105 in San Francisco,
// „Ladepark Suisun“.) Prüffahrer: Jeder Satz mit wortlaut, den Game.say außerhalb einer Szene neu bekommt (nicht der
// Rest einer Szene, sayHeld), gilt in diesem Augenblick.
{
  let geprueft = 0;
  let eingeplant = 0;
  // (nach den ersten dreien fahren weitere Keime, bis genug geprüft ist: Meist plant OMI in den dreien vier oder fünf
  // Ladestopps, einmal in 16 Läufen waren es nur die drei, die unten verlangt sind. Rüttel-Probe, 22.12.2026)
  const genug = () => geprueft >= 50 && eingeplant >= 3;
  for (const [i, [seed, sek]] of [[1105, 2480], [1100, 900], [1102, 900], [1101, 900], [1103, 900], [1104, 900]].entries()) {
    if (i >= 3 && genug()) break;
    const drv = Object.values(DRIVERS)[(seed - 1100) % 4];
    const sim = makeStream({ driver: drv, seed, endless: true, charge: true, live: true });
    const g = sim.game;
    // (derselbe wortlaut kommt nach einer Szene noch einmal durch Game.say, sayHeld – auch wenn die Szene erst zwischen
    // Gong und Satz begann: geprüft wird nur sein erstes Mal, und nur außerhalb einer Szene)
    const gesehen = new WeakSet();
    const say = g.say.bind(g);
    g.say = (text, mood, o = {}) => {
      const w = o.wortlaut;
      const neu = w && !gesehen.has(w);
      if (w) gesehen.add(w);
      if (neu && (o.scene || !(g.charging || g.tv || g.automat))) {
        geprueft++;
        if (text.startsWith('Ladestopp eingeplant')) eingeplant++;
        const jetzt = w();
        ok(!!jetzt, `Keim ${seed} ${g.t.toFixed(1)} s: „${text}“ entfällt schon, während er gesagt wird (wortlaut null)`);
      }
      return say(text, mood, o);
    };
    for (let k = 0; k < sek / sim.DT; k++) sim.step(sim.DT);
  }
  ok(genug(), `Sätze mit wortlaut beim Sagen: nur ${geprueft} geprüft, ${eingeplant}× „Ladestopp eingeplant“`);
  console.log(`  Sätze mit wortlaut beim Sagen: ${geprueft} geprüft, davon ${eingeplant}× „Ladestopp eingeplant“`);
}

// --- im Stream -----------------------------------------------------------------------------------------------------
// Ladestopp mitten im Navi-Gong, ein einziger Auftrag. Die Messzeit endet noch im ersten
// Gong, die Fortsetzung nach der Szene gehört auch im Nachlauf zum selben Satz. Ein neuer
// Auftrag mit demselben Text darf den ersten in der Messung dagegen nicht abschließen, er zählt für sich.
// Beginnt der Ladestopp schon vor der Bestellung, merkt Game.say sie sofort vor. An die
// Sprachausgabe geht sie erst nach dem Laden (Rüttel 2, gemütlich/12, Glücksrad auf Idstein).
for (const fall of ['vor dem Gong', 'im Gong', 'anderer Auftrag']) {
  const vor = fall === 'vor dem Gong';
  const text = 'Navi-Probe';
  let neu = 0;
  const { saetze } = messen({ min: (vor ? 3 : 1) / 60, laeufe: [['gemuetlich', 12]], vorbereiten: (g) => {
    const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), 'charging').get;
    Object.defineProperty(g, 'charging', { get: () => ((vor || g.t >= 0.5) && g.t < 2) || proto.call(g), configurable: true });
    g.say(text, 'happy', { navi: true, wortlaut: () => text });
    g.later(2, () => {
      if (fall !== 'anderer Auftrag') g.sayHeld();
      else g.say(text, 'happy', { navi: true, wortlaut: () => text, onStart: () => neu++ });
    });
  } });
  const navi = saetze.filter((s) => s.text === text);
  const s = navi[0];
  if (vor) {
    ok(navi.length === 1 && s.vorgemerkt === 0 && s.t0 >= 2 && s.gongs.length === 1 && s.starts.length === 1 && s.ended, `Beim Laden vorgemerkter Auftrag: ${JSON.stringify(navi)}`);
  } else if (fall === 'anderer Auftrag') {
    ok(neu === 1 && navi.length === 2 && navi[1].ended && s.gongs.length === 1 && s.gongs[0].gehalten < 2 && !s.starts.length && !s.ended, `Zweiter Auftrag als Fortsetzung gezählt: ${JSON.stringify(navi)}`);
  } else ok(navi.length === 1 && s.gongs.length === 2 && s.gongs[0].gehalten < 2 && s.gongs[1].t >= 2 && s.starts.length === 1 && Math.abs(s.starts[0] - s.gongs[1].t - GONG.navi) <= 2 / 30 && s.ended, `Laden im Gong: ${JSON.stringify(navi)}`);
}
// Wird das Ziel in dieser Szene überboten, entfällt die zurückgestellte Durchsage nach ihr ohne zweiten Gong, und die des
// neuen Ziels kommt ganz (Durchsicht PR 299: Die Messung hielt die alte für unerledigt, der Prüfstand wäre rot gewesen).
{
  const { saetze } = messen({ min: 1 / 60, laeufe: [['gemuetlich', 12]], vorbereiten: (g) => {
    const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), 'charging').get;
    Object.defineProperty(g, 'charging', { get: () => (g.t >= 0.5 && g.t < 2) || proto.call(g), configurable: true });
    let neu = false;
    g.say('Navi-Probe alt', 'happy', { navi: true, wortlaut: () => (neu ? null : 'Navi-Probe alt') });
    g.later(1.7, () => {
      neu = true;
      g.say('Navi-Probe neu', 'happy', { navi: true, wortlaut: () => 'Navi-Probe neu' });
    });
    g.later(2, () => g.sayHeld());
  } });
  const [alt, neu, ...rest] = saetze.filter((s) => s.text.startsWith('Navi-Probe'));
  ok(!rest.length && alt.gongs.length === 1 && alt.gongs[0].gehalten < 2 && alt.dropped >= 2 && !alt.starts.length && neu?.text === 'Navi-Probe neu' && neu.gongs.length === 1 && neu.ended, `Überboten im Ladestopp: ${JSON.stringify([alt, neu, ...rest])}`);
}

/**
 * Jede Navi-Durchsage wird ganz gesprochen – außer ein neueres Gebot hat sie ersetzt, bevor OMI dran war (Game.announceTarget
 * wortlaut): Dann entfällt sie, und die des neueren Auftrags steht schon an oder wartet in der Szene (gemuetlich/12: Köln
 * wartete noch hinter dem Studio, als Bad Hersfeld das neue Ziel wurde). Kommen mehrere Gebote, während OMI wartet, ist das
 * die letzte; jede dazwischen prüft ihr eigener Durchgang. In einem Rennen springt das Ziel mit jedem Gebot, und angesagt
 * wird erst der Gewinner: Dann muss danach noch eine kommen. Ihr Gong klingt nur, solange sie gilt; überboten werden kann
 * sie noch in den Sekunden zwischen Gong und Satz. Ergebnis: die Fehler als Text.
 */
function naviFehler(alle) {
  const fehler = [];
  const navi = alle.filter((x) => x.k === 'Navi-Durchsage');
  for (const [i, s] of navi.entries()) {
    const was = `${s.lauf} ${s.t0.toFixed(0)} s: Navi-Durchsage „${s.text.slice(0, 50)}“`;
    if (s.ersetztDurch !== undefined && s.auftrag !== undefined && s.gongs.every((q) => q.gehalten !== undefined || q.galt)) {
      const rennen = s.ersetztDurch === s.auftrag;
      const neu = navi.slice(i + 1).find((x) => x.lauf === s.lauf && (rennen ? x.auftrag > s.auftrag : x.auftrag === s.ersetztDurch));
      if (s.dropped === undefined || s.started !== null || !neu || (!rennen && (neu.vorgemerkt ?? neu.t0) > s.t0 + s.dropped)) fehler.push(`${was} ersetzt, aber doch gesprochen oder ohne Nachfolgerin`);
    } else if (!s.ended) fehler.push(`${was} nicht ganz gesprochen`);
  }
  return fehler;
}
// Mehrere Gebote, während OMI hinter einem anderen Satz wartet – auch zweimal auf dasselbe Ziel („Ein Cent mehr“): Nur die
// letzte Durchsage wird gesprochen, und die Messung weiß, dass sie die anderen ersetzt. Gegenprobe: Ginge die letzte
// verloren, meldet sie es. (Rüttel-Probe, 22.12.2026)
for (const [name, orte, weg] of [['zweimal dasselbe Ziel', [0, 0]], ['zweimal dasselbe, dann ein anderes', [0, 0, 1]], ['ein anderes, dann das erste', [0, 1, 0]], ['die letzte geht verloren', [0, 0], true]]) {
  const texte = [];
  const { saetze } = messen({ min: 1 / 60, laeufe: [['gemuetlich', 12]], vorbereiten: (g) => {
    const ziele = g.navi.targets.filter((t) => ['Köln', 'Würzburg'].includes(t.name));
    g.T.bid = 300; // (kein echtes Gebot dazwischen)
    g.speech.say('Ein Satz, der lange genug dauert, damit OMI mit allen Durchsagen dahinter warten muss.', 'adam');
    const say = g.say.bind(g);
    g.say = (text, mood, o = {}) => {
      if (o.navi) texte.push(text);
      return weg && texte.length === orte.length && o.navi ? null : say(text, mood, o);
    };
    for (const [i, k] of orte.entries()) {
      g.navi.overbid(g.player.s, 'Dachs', i ? 0.01 : 10, ziele[k]);
      g.announceTarget(ziele[k]);
    }
  } });
  const navi = saetze.filter((s) => s.k === 'Navi-Durchsage' && texte.includes(s.text));
  const ganz = navi.filter((s) => s.ended).map((s) => s.text);
  const fehler = naviFehler(saetze);
  ok(new Set(texte).size === orte.length && (weg ? !ganz.length : ganz.length === 1 && ganz[0] === texte.at(-1)), `${name}: gesprochen wurde ${ganz.map((t) => `„${t}“`).join(', ') || 'keine'} (bestellt: ${texte.join(' · ')})`);
  ok(weg ? fehler.length === 1 : !fehler.length, `${name}: Die Messung meldet ${fehler.join(' · ') || 'nichts'}`);
}

// Überboten zwischen Gong und Satz: Als ihr Gong klang, galt sie noch, der Satz entfällt. Ein ruhiges Gebot sagt sein Ziel
// gleich selbst an, ein Rennen erst seinen Gewinner – auch wenn die Messzeit vorher endet. Gegenproben: Geht dessen Durchsage
// verloren, oder klang der Gong, obwohl sie nicht mehr galt, meldet es die Messung. (22.12.2026, mittel/11: Gersfeld, eine
// Sekunde nach dem Gong von Kirchheim überboten; die Messung hielt die Durchsage für verloren.)
for (const [name, nach, weg] of [['ruhiges Gebot im Gong', 0], ['Rennen im Gong', 3], ['Rennen im Gong, der Gewinner geht verloren', 3, true]]) {
  const { saetze } = messen({ min: 1 / 60, laeufe: [['gemuetlich', 12]], vorbereiten: (g) => {
    const [alt, neu] = ['Köln', 'Würzburg'].map((n) => g.navi.targets.find((t) => t.name === n));
    g.T.bid = 300; // (kein echtes Gebot dazwischen)
    g.navi.overbid(g.player.s, 'Dachs', 10, alt);
    g.announceTarget(alt);
    g.later(0.6, () => {
      g.navi.overbid(g.player.s, 'Dachs', 20, neu);
      g.later(nach, () => {
        if (weg) g.say = () => null;
        g.announceTarget(neu);
      });
    });
  } });
  const [s, neu, ...rest] = saetze.filter((x) => x.k === 'Navi-Durchsage');
  const fehler = naviFehler(saetze);
  ok(!rest.length && s.gongs.length === 1 && s.gongs[0].galt && s.dropped !== undefined && !s.starts.length && (weg ? !neu : neu?.ended), `${name}: ${JSON.stringify([s, neu, ...rest])}`);
  ok(weg ? fehler.length === 1 : !fehler.length, `${name}: Die Messung meldet ${fehler.join(' · ') || 'nichts'}`);
  if (!weg) ok(naviFehler([{ ...s, gongs: [{ ...s.gongs[0], galt: false }] }, neu]).length === 1, `${name}: Ein Gong zu einer Durchsage, die schon nicht mehr galt, fällt nicht auf`);
}

const { sum, saetze } = messen({ min: 15, laeufe: [['mittel', 11], ['zuegig', 14], ['gemuetlich', 12], ['troedler', 13]] });
const DT = 1 / 30;
const n = saetze.length;
ok(n > 300, `nur ${n} Sätze gemessen`);
// Nach dem Nachlauf der Messung (sprache-probe.mjs) ist jeder Satz entschieden: ganz gesprochen, abgebrochen, verfallen
// oder abgewiesen – keiner hängt noch in der Warteschlange (sonst entginge er den Prüfungen unten).
for (const s of saetze.filter((x) => !x.ended && !x.cutBy && x.dropped === undefined && !x.rejected)) ok(false, `${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 50)}“ (${s.k}) hängt nach dem Nachlauf noch in der Warteschlange`);
const ANSAGE = /^(Nächste Ausfahrt|Als Nächstes): /;
const selbst = (s) => ANSAGE.test(s.text) && (s.cutBy === 'OMI nimmt die Ausfahrt zurück' || (/^OMI/.test(s.cutBy) && ANSAGE.test(s.cutByText || '')));
for (const s of saetze.filter((x) => x.cutBy)) ok(s.cutBy === 'Beginn BrunnenTV' || s.cutBy === 'Ladestopp beginnt' || selbst(s), `${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 50)}“ (${s.k}) nach ${s.cutAfter.toFixed(1)} s abgebrochen von ${s.cutBy}`);
// (die Frist zählt bis zu OMIs Gong, der Satz beginnt GONG danach: gongSec, R32-Antwort-s – vom Sagen bis zum Satz wie
// vorher, als der Gong beim Sagen klang und der Satz sich erst danach anstellte; wer schon vor einer Folge wartete, dessen
// Frist beginnt nach ihr neu: sprache-probe.mjs frist)
for (const s of saetze.filter((x) => x.started !== null)) ok(s.frist <= s.stale + (s.gongSec ?? 0) + DT + 0.3, `${s.lauf}: „${s.text.slice(0, 50)}“ (${s.k}) begann erst nach ${s.frist.toFixed(1)} s (Frist ${s.stale} s)`);
// OMIs Gong kommt direkt vor ihrem Satz (Entscheidung des Eigentümers 20.12.2026, Code-Audit 11 R32-Antwort-s): Er klingt
// erst, wenn ihr Satz dran ist – dann spricht niemand sonst –, und GONG Sekunden später beginnt genau dieser Satz.
// Ein Gong ohne Satz darf nur bleiben, wo eine Szene in dieser kurzen Zeit begann (dann kommt er nach ihr mit neuem
// Gong) oder der Satz in ihr ungültig wurde. (Bis dahin klang der Gong beim Sagen in Game.say, auch wenn der Satz dann
// hinter einem anderen wartete und dort entfiel: Code-Audit 11 R30-durchsicht Frage 1, 3 Gongs ohne Satz in 8 Stunden.)
let gongs = 0;
let ohneSatz = 0;
for (const s of saetze.filter((x) => x.gongs)) {
  for (const gg of s.gongs) {
    gongs++;
    ok(gg.frei, `${s.lauf} ${gg.t.toFixed(1)} s: OMIs Gong zu „${s.text.slice(0, 50)}“ klingt, während ein anderer Satz spricht`);
    const satz = s.starts.some((t) => Math.abs(t - (gg.t + s.gongSec)) <= 2 * DT + 1e-6);
    const weg = (s.drops || []).some((t) => t >= gg.t - 1e-6 && t <= gg.t + s.gongSec + 2 * DT);
    if (!satz) ohneSatz++;
    // Rüttel 2, gemütlich/12: Ladestopp im Navi-Gong. Die Szene darf ihn nur im Vorlauf
    // zurückstellen und danach muss derselbe Auftrag mit neuem Gong ganz gesprochen werden.
    // Wurde sein Ziel in der Szene überboten, entfällt er danach (die Nachfolgeansage prüft die Schleife unten).
    if (gg.gehalten !== undefined && s.dropped !== undefined && s.ersetztDurch !== s.auftrag) {
      ok(!s.starts.length && s.drops.length === 1 && s.drops[0] > gg.gehalten, `${s.lauf} ${gg.t.toFixed(1)} s: in der Szene überbotene Navi-Durchsage kam trotzdem`);
    } else if (gg.gehalten !== undefined) {
      ok(!satz && !weg && Math.abs(gg.gehalten - (gg.t + s.gongSec)) <= 2 * DT + 1e-6 && s.gongs.some((q) => q.t > gg.gehalten) && s.starts.length === 1 && s.starts[0] > gg.gehalten && s.ended, `${s.lauf} ${gg.t.toFixed(1)} s: zurückgestellte Navi-Durchsage ohne passenden Vorlauf, neuen Gong oder Satzende`);
    } else ok(satz || weg, `${s.lauf} ${gg.t.toFixed(1)} s: OMIs Gong zu „${s.text.slice(0, 50)}“ (${s.k}), aber der Satz beginnt nicht ${s.gongSec} s danach (Beginne ${s.starts.map((t) => t.toFixed(1)).join(', ') || 'keine'})`);
  }
  ok(s.starts.length <= s.gongs.length, `${s.lauf} ${s.t0.toFixed(0)} s: „${s.text.slice(0, 50)}“ (${s.k}) beginnt ${s.starts.length}-mal nach ${s.gongs.length} Gong(s)`);
}
// (Jeder einzelne ist oben geprüft. Die Zahl hält nur fest, dass es Ausnahmen bleiben: gemessen null bis zwei von rund
// 190, im Schnitt ein halber. Bis zum 22.12.2026 waren zwei erlaubt; rechnerisch wäre das jede 23. Nacht zu wenig gewesen)
ok(gongs >= 50 && ohneSatz <= 6, `OMIs Gongs: ${gongs} gezählt, ${ohneSatz} ohne ihren Satz`);
for (const f of naviFehler(saetze)) ok(false, f);
for (const s of saetze.filter((x) => x.k === 'Sprachdurchsage (gekauft)')) ok(s.ended || (s.cutBy && s.cutBy !== '?' && !/OMI|Navi|Megafon/.test(s.cutBy)), `${s.lauf} ${s.t0.toFixed(0)} s: gekaufte Durchsage „${s.text.slice(0, 50)}“ ${s.dropped !== undefined ? 'verfallen' : s.rejected ? 'abgewiesen' : 'abgebrochen von ' + s.cutBy}`);
const zahl = (k) => sum.get(k)?.n || 0;
ok(zahl('OMI (Ausfahrt, Blitzer)') >= 10 && zahl('Navi-Durchsage') >= 8 && zahl('Megafon (Taste H)') >= 40 && zahl('Sprachdurchsage (gekauft)') >= 60, `zu wenig Anlässe: ${JSON.stringify([...sum].map(([k, r]) => [k, r.n]))}`);
const cut = saetze.filter((x) => x.cutBy).length;
const eigen = saetze.filter((x) => x.cutBy && selbst(x)).length;
const drop = saetze.filter((x) => x.dropped !== undefined).length;
console.log(`  OMIs Gongs: ${gongs}, davon ${ohneSatz} ohne ihren Satz (im Gong ungültig geworden oder eine Szene begann)`);
console.log(`  ${n} Sätze in 4 Streams zu 15 min: ${cut} abgebrochen (${cut - eigen} durch den Beginn einer Szene, ${eigen} Ansagen einer Ausfahrt, die OMI berichtigte), ${drop} verfallen, Navi-Durchsagen ${zahl('Navi-Durchsage')} ganz, gekaufte Durchsagen ${zahl('Sprachdurchsage (gekauft)')} ganz`);
console.log(fails ? `sprache-test: ${fails} Fehler (${checks} Prüfungen)` : `sprache-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
