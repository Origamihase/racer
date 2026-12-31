// Prüfstand: Die Simulation der Prüfstände (tools/stream-sim.mjs) gibt dem Spiel Untertitel-Zeilen wie das echte
// ui.js – sonst sehen alle Prüfstände mit ihr etwas anderes als das Spiel.
// (Audit 10, Befund S5, 18.12.2026: Die Simulation gab für nomi, studio, megafon … die Länge ihres Protokolls zurück,
// eine Zahl. Jedes onDrop warf dann beim `line.t = 0` („Cannot create property 't' on number“), und was danach kam –
// in Game.say das onDrop des Aufrufers, etwa „das Angebot Ladestopp geht mit dem Satz“ – lief in keinem Prüfstand.)
// Klasse: Jede Anzeige in ui.js, die eine Zeile liefert (return this.speak), liefert in der Simulation auch eine.
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech } from '../src/speech.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
// was das Spiel im Fehlerkasten meldete (ui/errorbox.js reportError: ohne DOM in der Konsole, „[Sprache] …“)
const fehler = [];
const fehler0 = console.error;
console.error = (...a) => (fehler.push(a.map(String).join(' ').slice(0, 200)), fehler0(...a));

// 1. jede Anzeige, die in ui.js eine Zeile liefert, liefert in der Simulation ein Objekt mit Dauer t
{
  const src = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8');
  const namen = [...src.matchAll(/^ {2}(\w+)\([^)]*\) \{\n(?:.*\n){0,3}? {4}return this\.speak\(/gm)].map((m) => m[1]);
  ok(namen.length >= 8 && namen.includes('studio') && namen.includes('nomi'), `ui.js: nur ${namen.length} Anzeigen mit Zeile gefunden (${namen}) – sucht die Prüfung noch richtig?`);
  const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  for (const k of namen) {
    const args = k === 'durchsage' ? ['Stimme', 'Ein Satz.', 2, 'Käufer'] : ['Ein Satz.', 2, 'Käufer'];
    let line;
    try {
      line = S.game.ui[k](...args);
    } catch (e) {
      line = e;
    }
    ok(line && typeof line === 'object' && typeof line.t === 'number' && line.t > 0, `stream-sim ui.${k} liefert keine Zeile wie ui.js: ${typeof line} ${line}`);
  }
}

// 2. ein Satz OMIs, der zurückgezogen wird: Sein Untertitel geht, das onDrop des Aufrufers läuft, kein Fehler
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  const g = S.game;
  S.step(5);
  const sp = new Speech();
  g.speech = sp;
  const ruhig = () => !(g.tv || g.charging || g.automat || g.funkloch > 0 || sp.busy || sp.queue.length || sp.satzPause);
  for (let i = 0; i < 2000 && !ruhig(); i++) S.step(0.5);
  ok(ruhig(), 'kein ruhiger Augenblick für den Satz');
  const n0 = fehler.length;
  let weg = 0;
  const text = 'Ein Satz, der gleich nicht mehr gilt.';
  g.say(text, 'talk', { onDrop: () => weg++ });
  S.step(1);
  const e = S.log.speak.find((x) => x.text === text);
  ok(e && e.line && e.line.t > 0, `Satz spricht nicht oder hat keine Zeile: ${sp.current?.text}`);
  sp.withdraw(text);
  ok(weg === 1, `onDrop des Aufrufers lief nicht (${weg})`);
  ok(e?.line?.t === 0, 'Untertitel bleibt stehen');
  // das Studio (studio.radio, mit eigenem onDrop): ebenso
  let fertig = 0;
  for (let i = 0; i < 2000 && !ruhig(); i++) S.step(0.5);
  const dur = g.studio.radio('Eine Ansage, die gleich nicht mehr gilt.', () => fertig++);
  ok(dur > 0, 'Studio spricht nicht');
  sp.withdraw('Eine Ansage, die gleich nicht mehr gilt.');
  ok(fertig === 1, `Studio: done nach dem Zurückziehen ${fertig}`);
  ok(fehler.length === n0, `Fehler im Fehlerkasten: ${fehler.slice(n0).join(' | ')}`);
  sp.stopAll();
}

// #541. Bei Empfang eingereiht, vor dem Gong im Funkloch. OMI spricht ihren Satz zu Ende.
for (const fall of ['zitat', 'jobs', 'radio']) {
  for (const netz of [true, false]) {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 36, endless: true, live: true });
    const g = S.game;
    // (bis zum Tausch der Sprachausgabe spricht jeder Satz sofort: Sonst begänne einer, der noch auf seinen Gong wartet, erst
    // danach, und das Radio bliebe für ihn leise, obwohl die neue Warteschlange ihn nicht kennt)
    const { say } = g.speech;
    g.speech.say = (text, stimme, o) => say(text, stimme, o && { ...o, gong: null });
    S.step(20);
    const sp = new Speech();
    g.speech = sp;
    const st = g.studio;
    Object.defineProperty(sp, 'hoerbar', { value: true });
    st.last = st.until = g.voiceUntil = g.dsHold = 0;
    st.extra = st.cheer = st.liste = null;
    st.due = st.greetIn = 60;
    const titel = 'Der Chat feiert die Fahrt. Einer jubelt sogar: Bimmel hurra!';
    const starts = [];
    let fertig = 0;
    let gong = 0;
    const ui = g.ui.studio;
    g.ui.studio = (t, d) => (starts.push([t, g.funkloch]), ui(t, d));
    g.audio.tone = (f) => { if (f === 659.25) gong++; };
    const zeit = new Map();
    const timer = globalThis.setTimeout;
    const aus = globalThis.clearTimeout;
    let ms = 0;
    let id = 0;
    globalThis.setTimeout = (fn, dauer = 0) => (zeit.set(++id, { fn, bis: ms + dauer }), id);
    globalThis.clearTimeout = (i) => zeit.delete(i);
    const schritt = () => {
      S.step(S.DT);
      ms += S.DT * 1000;
      for (const [k, t] of [...zeit]) {
        if (t.bis > ms || !zeit.delete(k)) continue;
        t.fn();
      }
    };
    try {
      sp.say('Die Straße ist frei.', 'board', { dauer: 3 });
      if (fall === 'radio') {
        g.onRadio('bananensaft', () => fertig++);
        for (let i = 0; i < 21; i++) schritt();
      } else {
        if (fall === 'jobs') g.fiveVorlesen();
        else st.remember(titel, 30, 9);
        st.update();
      }
      sp.current.fertig();
      if (fall !== 'radio') st.update();
      ok(sp.queue.some((q) => /^sprachstudio/.test(q.voiceKey)), fall + ' wartet nicht');
      ok(starts.length === 0, 'Start vor Ende der Satzpause');
      if (!netz) g.bildWeg(3, { stumm: true, danach: () => {} });
      for (let i = 0; i < 10; i++) schritt();
      const jetzt = gong;
      for (let i = 0; i < 12; i++) schritt();
      const zeilen = S.log.chat.filter((m) => m.t > 20 && m.text === 'Bimmel hurra! 🔔');
      const soll = netz ? 1 : 0;
      if (!netz) ok(!g.radioDuck || sp.busy, fall + ' Radio trotz Stille immer noch leise');
      ok(starts.length === soll && jetzt === soll, fall + ' beginnt im Funkloch oder fehlt bei Empfang');
      ok(zeilen.length === (fall === 'zitat' ? soll : 0), fall + ' falsche Chatzeilen');
      if (fall === 'radio') ok(fertig === 1 - soll, 'Radio zu früh oder zu spät freigegeben');
      if (fall === 'jobs' && !netz) {
        // In der Zwischenzeit kann etwa OMI noch ein neues Ziel ansagen.
        // Spielzeit und die Wecker der echten Warteschlange gemeinsam laufen lassen.
        for (let i = 0; i < 1800 && !starts.length; i++) schritt();
        ok(starts.length === 1 && starts[0][1] <= 0 && st.liste?.i === 1, 'Jobliste wartet nicht oder überspringt den Anfang');
      }
      if (fall === 'radio') {
        sp.current?.fertig?.();
        ok(fertig === 1, 'Radio nicht genau einmal freigegeben');
      }
      sp.stopAll();
    } finally {
      globalThis.setTimeout = timer;
      globalThis.clearTimeout = aus;
    }
  }
}

console.error = fehler0;
console.log(`simzeilen-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
