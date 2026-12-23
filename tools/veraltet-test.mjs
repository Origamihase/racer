// Veraltete Ansagen verfallen, und vor einer Folge BrunnenTV beginnt kein Satz mehr, der in sie hineinspräche. Der
// Eigentümer nach seiner Testfahrt am 19.12.2026: „Bei meiner Testfahrt kamen oft Meldungen, dass man zu langsam fährt,
// obwohl wir schon wieder mit 200km/h unterwegs waren. Solche Meldungen sollen in der Warteschlange verfallen, wenn sie
// nicht mehr gültig sind. OMI hat auch wieder in den Anfang von Brunnen TV rein gesprochen, anstatt mit der Ansage zu
// warten.“ und „Es ist wichtig, dass die Ansagen zur aktuellen Situation passen“.
// - Game.causeTrue: „langsam“ und „Trödeladam“ gelten nur unter PACE.slowBelow, „Tempo“ nur ab TEMPO_GRUND.tempo.
// - Das Sprachstudio nennt einen Grund nur, solange er stimmt – auch noch, wenn der Satz dran ist (wortlaut).
// - speech.js FOLGE_HALTEN: Beginnt gleich eine Folge (Game.folgeIn), wartet ein Satz, der bis dahin nicht fertig wäre;
//   Sätze der Folge warten nie, und keiner wartet länger als FOLGE_HALTEN.max.
// - Im simulierten Stream (sprache-probe.mjs messen) bricht der Beginn einer Folge keinen Satz mehr ab.
import { messen } from './sprache-probe.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech, FOLGE_HALTEN, STALE } from '../src/speech.js';
import { TEMPO_GRUND, FOLGE_ANHALTEN } from '../src/game/game.js';
import { PACE } from '../src/game/economy.js';
import { STUDIO } from '../src/data.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 12) console.error('FEHLER: ' + msg);
}

// --- die Warteschlange hält vor einer Folge an ----------------------------------------------------------------------
{
  const sp = new Speech();
  let bald = 2;
  sp.folgeIn = () => bald;
  sp.say('Akku 30 Prozent. Der nächste Ladepark kommt in zwölf Kilometern.', 'board', { priority: true });
  ok(!sp.current && sp.queue.length === 1, `OMI beginnt zwei Sekunden vor der Folge einen Satz: ${sp.current?.text}`);
  // die Folge beginnt: ihr Satz kommt sofort, OMI wartet weiter
  sp.episode(true);
  sp.say('Willkommen bei BrunnenTV!', 'adam', { episode: true });
  ok(sp.current?.text === 'Willkommen bei BrunnenTV!', `Der Satz der Folge wartet: ${sp.current?.text}`);
  sp.cancelCurrent();
  bald = Infinity;
  sp.episode(false);
  ok(sp.current?.text.startsWith('Akku 30'), `Nach der Folge spricht OMI nicht: ${sp.current?.text}`);
  sp.stopAll();

  // ein kurzer Satz, der lange vor der Folge fertig ist, wartet nicht
  const sp2 = new Speech();
  sp2.folgeIn = () => 20;
  sp2.say('Regen erkannt.', 'board', { priority: true });
  ok(sp2.current?.text === 'Regen erkannt.', 'Ein kurzer Satz 20 s vor der Folge wartet');
  sp2.stopAll();

  // niemand wartet länger als FOLGE_HALTEN.max (bleibt der Wagen am Ziel doch nicht am Brunnen stehen)
  const sp3 = new Speech();
  sp3.folgeIn = () => 1;
  const now0 = performance.now.bind(performance);
  let vor = 0;
  performance.now = () => now0() + vor;
  sp3.say('Neues Ziel: Hanau.', 'board', { priority: true, stale: Infinity });
  ok(!sp3.current, 'Die Navi-Durchsage beginnt eine Sekunde vor der Folge');
  vor += (FOLGE_HALTEN.max + 1) * 1000;
  sp3.pump();
  ok(sp3.current?.text === 'Neues Ziel: Hanau.', `Die Navi-Durchsage wartet länger als ${FOLGE_HALTEN.max} s`);
  performance.now = now0;
  sp3.stopAll();
  clearTimeout(sp.haltTimer);
  clearTimeout(sp3.haltTimer);
}

// --- gehalten auf echter Uhr: die Folge dauert (R34-D2), die Pause zählt nicht (R34-D3) -------------------------
// Wer vor der Folge wartet, weil er nicht mehr fertig würde, hätte sonst gesprochen und wäre von ihr abgebrochen worden:
// Was danach noch gilt (speech.js nachFolge – OMIs Akku-Warnung, die Navi-Durchsage), kommt nach ihr ganz, auch wenn
// sie länger dauert als seine Frist; was nur jetzt gilt (Studio, Ausfahrt), verfällt. Eine Pause beim Halten zählt
// nicht als Warten (FOLGE_HALTEN.max): Nach ihr wartet der Satz weiter, statt in die Folge hineinzusprechen.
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
    const o = (k, extra = {}) => ({ ...extra, onStart: () => log.push(`${k} an`), onDrop: () => log.push(`${k} weg`) });
    let bald = 2;
    sp.folgeIn = () => bald;
    sp.say('Akku 30 Prozent. Der nächste Ladepark kommt in zwölf Kilometern.', 'board', o('Akku', { priority: true }));
    sp.say('Im Chat wird gelacht und fleißig geschrieben.', 'sprachstudio', o('Studio'));
    ok(!sp.current && sp.queue.length === 2, `Vor der Folge beginnt ein Satz: ${sp.current?.text}`);
    bis(2000);
    bald = 0;
    sp.episode(true);
    sp.say('Willkommen bei BrunnenTV!', 'adam', { episode: true });
    bis(2000 + (STALE.wichtig + 50) * 1000);
    bald = Infinity;
    sp.episode(false);
    bis(now + 1000);
    ok(log.join(' | ') === 'Studio weg | Akku an', `Nach einer Folge von ${STALE.wichtig + 50} s: ${log.join(' | ')} (erwartet: Studio weg | Akku an)`);
    sp.stopAll();
    log.length = 0;
    bald = 2;
    sp.say('Neues Ziel: Hanau.', 'board', o('Navi', { priority: true, stale: Infinity }));
    bis(now + 1000);
    sp.pause(true);
    bis(now + (FOLGE_HALTEN.max + 30) * 1000);
    sp.pause(false);
    bis(now + 500);
    ok(!sp.current && !log.length, `Nach ${FOLGE_HALTEN.max + 30} s Pause am Zielpunkt beginnt der Satz vor der Folge: ${log.join(' | ')}`);
    bis(now + (FOLGE_HALTEN.max + 1) * 1000);
    ok(log.join(' | ') === 'Navi an', `Nach der Pause wartet die Navi-Durchsage länger als ${FOLGE_HALTEN.max} s: ${log.join(' | ')}`);
    sp.stopAll();
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
}

// --- das Spiel: Gründe nach Tempo, folgeIn, Studio --------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
  const g = sim.game;
  // (auf freier Autobahn: Wo ein Tempolimit gilt, sind 80 nicht langsam, Game.haeltLimit)
  for (let t = 0; t < 900 && (t < 20 || g.limitHier() || g.offAutobahn || g.roadKind() !== 'ab' || g.tv || g.halt || g.stuck); t += 0.5) sim.step(0.5);
  const kmh = (v) => (g.player.speed = v / 3.6);
  kmh(200);
  ok(!g.causeTrue('langsam') && !g.causeTrue('troedel'), 'Mit 200 km/h stimmt „langsam“');
  ok(g.causeTrue('tempo'), 'Mit 200 km/h stimmt „Tempo“ nicht');
  kmh(PACE.slowBelow - 5);
  ok(g.causeTrue('langsam') && g.causeTrue('troedel'), `Mit ${PACE.slowBelow - 5} km/h stimmt „langsam“ nicht`);
  kmh(TEMPO_GRUND.tempo - 20);
  ok(!g.causeTrue('tempo'), `Mit ${TEMPO_GRUND.tempo - 20} km/h stimmt „Tempo“`);

  // folgeIn: in der Folge 0, am Zielpunkt gleich, sonst nach dem Navi
  const halt0 = g.halt;
  g.halt = { sec: null };
  ok(g.folgeIn() === FOLGE_ANHALTEN, `folgeIn am Zielpunkt: ${g.folgeIn()}`);
  g.halt = halt0;
  const tv0 = g.tv;
  g.tv = { n: 1 };
  ok(g.folgeIn() === 0, 'folgeIn in der Folge');
  g.tv = tv0;

  // das Studio: Der Grund „langsam“ wird nicht genannt, wenn er schon nicht mehr stimmt …
  const langsam = new Set(STUDIO.why.down.langsam);
  const grundIn = (text) => [...langsam].some((s) => text.includes(s));
  const studioSatz = (setup) => {
    const sp = new Speech();
    g.speech = sp;
    setup?.(sp);
    const st = g.studio;
    g.eco.poke(0.05);
    g.eco.causes.down = { langsam: 1 };
    g.eco.causes.up = {};
    st.due = 0;
    st.last = -100;
    st.until = 0;
    st.cheer = null;
    st.greet = null;
    st.extra = null;
    st.liste = null; // (die fünf Jobs, die es unterwegs vorliest)
    st.whyT.clear();
    g.voiceUntil = 0;
    g.dsHold = 0;
    const r0 = Math.random;
    Math.random = () => 0.01;
    try {
      st.update();
    } finally {
      Math.random = r0;
    }
    return sp;
  };
  kmh(200);
  let sp = studioSatz();
  const gesagt = sp.current?.text || '';
  ok(!grundIn(gesagt), `Mit 200 km/h sagt das Studio: ${gesagt}`);
  sp.stopAll();
  // … und mit 80 km/h schon (sonst prüfte das hier nichts)
  kmh(80);
  sp = studioSatz();
  ok(grundIn(sp.current?.text || ''), `Mit 80 km/h nennt das Studio den Grund nicht: ${sp.current?.text}`);
  sp.stopAll();
  // der Satz wartet (gleich beginnt eine Folge), inzwischen fährt er 200: Er verfällt, statt veraltet zu kommen
  kmh(80);
  let weg = 0;
  sp = studioSatz((s) => (s.folgeIn = () => 1));
  const wartet = sp.queue[0];
  ok(wartet && grundIn(wartet.text), `Der Satz mit Grund wartet nicht: ${sp.current?.text} | ${wartet?.text}`);
  if (wartet) {
    const drop = wartet.opts.onDrop;
    wartet.opts.onDrop = () => (weg++, drop?.());
  }
  kmh(200);
  sp.folgeIn = null;
  sp.pump();
  ok(!sp.current && weg === 1, `Der veraltete Satz kommt trotzdem: ${sp.current?.text}`);
  clearTimeout(sp.haltTimer);
  sp.stopAll();
  // das Studio fängt kurz vor einer Folge gar nicht erst an
  kmh(80);
  const halt1 = g.halt;
  g.halt = { sec: null };
  sp = studioSatz();
  ok(!sp.current && !sp.queue.length, `Das Studio beginnt am Zielpunkt: ${sp.current?.text}`);
  g.halt = halt1;
  sp.stopAll();
}

// --- im simulierten Stream ---------------------------------------------------------------------------------------------
{
  const { cuts, saetze } = messen({ min: 15, laeufe: [['mittel', 11], ['gemuetlich', 12], ['troedler', 13], ['mittel', 21]] });
  const folge = [...cuts].filter(([k]) => /Beginn BrunnenTV/.test(k));
  ok(!folge.length, `Der Beginn einer Folge bricht Sätze ab: ${folge.map(([k, n]) => `${k} ${n}×`).join(', ')}`);
  const folgen = saetze.filter((s) => s.k === 'BrunnenTV-Folge').length;
  ok(folgen >= 12, `Zu wenige Folgen gemessen (${folgen} Sätze)`);
  console.log(`  ${saetze.length} Sätze in 4 Streams zu 15 min, ${folgen} Sätze in Folgen BrunnenTV: ${folge.length ? 'Abbrüche beim Beginn einer Folge!' : 'keiner beim Beginn einer Folge abgebrochen'}`);
}

if (fails) {
  console.error(`veraltet-test: ${fails} von ${checks} Prüfungen falsch`);
  process.exit(1);
}
console.log(`veraltet-test: alles gut (${checks} Prüfungen)`);
