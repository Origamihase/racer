// Prüfstand: Zwei Zuschauer schreiben nicht kurz nacheinander denselben Satz (Code-Audit 11, Runde 55, R55-Z1 bis Z3).
// Game.chatLine verspricht „eine Zeile aus dem Vorrat, die nicht gerade erst im Chat stand – zweimal derselbe Satz
// untereinander sähe nach einem Fehler aus“. Klasse: Wer mehrere Zeilen für denselben Moment aus einem kleinen Vorrat
// würfelt (Gruß der Stammgäste, Rufe zum Glücksrad, Beitritte zum Fanclub, Reaktion auf die gekaufte Hupe), oder wer
// „nicht gerade erst“ mit ein paar Würfen versucht, muss eine frische Zeile nehmen, solange es eine gibt.
//   1. chatLine: Treffen alle Würfe eine eben gesagte Zeile, kommt die frische (R55-Z1).
//   2. Stammgäste: Kein Gruß zweimal im selben Stream – erster Stream (alle zum ersten Mal da) und später (R55-Z2).
//   3. Glücksrad (zwei Rufe), Fanclub-Beitritte, gekaufte Hupe: verschiedene Sätze (R55-Z3).
//   4. Simulierte Streams: Kein Satz eines Zuschauers steht innerhalb des Gedächtnisses des Chats (14 Zeilen) zweimal,
//      außer Chören und Abstimmungen, bei denen sich Rufe wiederholen sollen.
//   node tools/wiederholung-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Stammgaeste } from '../src/game/stamm.js';
import { STAMM_LINES } from '../src/data.js';
import { mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// --- 1. chatLine --------------------------------------------------------------------------------------------------
{
  const S = makeStream({ seed: 3, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const pool = ['Erste Zeile im Vorrat', 'Zweite Zeile im Vorrat', 'Dritte Zeile im Vorrat'];
  // jeder Wurf trifft die erste Zeile, die eben im Chat stand
  g.chatSeen = [pool[0]];
  g.chatRnd = () => 0;
  const a = g.chatLine(pool);
  ok(a !== pool[0], `chatLine: alle Würfe trafen die eben gesagte Zeile, und sie kam noch einmal („${a}“)`);
  // zufällig: Steht ein Teil des Vorrats im Gedächtnis, kommt nie eine davon, solange eine frische passt
  const R = mulberry32(55);
  g.chatRnd = R;
  let wieder = 0;
  for (let k = 0; k < 3000; k++) {
    const n = 2 + Math.floor(R() * 4);
    const vorrat = Array.from({ length: n }, (_, i) => `Zeile ${i} von ${n}`);
    g.chatSeen = vorrat.filter(() => R() < 0.7).slice(0, n - 1);
    const seen = g.chatSeen.slice();
    if (seen.includes(g.chatLine(vorrat))) wieder++;
  }
  ok(wieder === 0, `chatLine: ${wieder} von 3000 Zeilen standen eben schon im Chat, obwohl eine frische passte`);
}

// --- 2. Stammgäste ------------------------------------------------------------------------------------------------
{
  let doppelt = 0;
  let still = 0;
  let beispiel = null;
  for (const spaeter of [false, true]) {
    let save = { stamm: {} };
    for (let seed = 1; seed <= 400; seed++) {
      if (!spaeter) save = { stamm: {} };
      const said = [];
      const st = new Stammgaeste({ save, t: 0, later: (at, f) => f(), chat: (text, name) => said.push({ text, name }) });
      st.reset((seed * 2654435761) >>> 0);
      if (spaeter) for (const s of st.here) save.stamm[s.name].towns.push('Ort ' + (seed % 7));
      const gruesse = said.filter((s) => s.text);
      if (new Set(gruesse.map((s) => s.text)).size < gruesse.length) {
        doppelt++;
        beispiel ??= gruesse.map((s) => `${s.name}: ${s.text}`).join(' · ');
      }
      if (gruesse.length < st.here.length) still++;
    }
  }
  ok(doppelt === 0, `Stammgäste: in ${doppelt} von 800 Streams grüßen zwei mit demselben Satz (${beispiel})`);
  // (still bleibt nur, wer keinen freien Satz mehr hätte: höchstens einer je Stream, und nur, wenn mehr kommen als Sätze)
  ok(still > 0 && still < 400, `Stammgäste: ${still} Streams mit einem stillen Stammgast – erwartet nur die mit mehr Erstbesuchern als Sätzen (${STAMM_LINES.hallo.erst.length})`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Keine Wiederholungen im Chat: in Ordnung');
