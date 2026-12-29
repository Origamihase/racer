// Prüfstand: Der Chat weiß auch im nächsten Stream noch, was er schon geschrieben hat (Game.chatLine, save.gelesen).
// Beim Dauertest wie ein echter Spieler gefunden (29.12.2026, tools/spieler-probe.mjs): Nach der Abrechnung begann der
// zweite Stream, und in zwölf Minuten standen rund 60 Sätze aus dem ersten noch einmal da, bei über 4000 im Vorrat.
//   1. Der Spielstand: Das Gedächtnis übersteht Speichern und Laden, ein älterer oder kaputter Stand bringt keins, es wächst
//      nicht über GELESEN_MAX hinaus, und jeder Satz steht darin einmal.
//   2. chatLine: zuerst, was in keinem der letzten Streams stand, danach das älteste. Im selben Stream bleibt es dabei, dass
//      jeder Satz einmal kommt, bevor sich einer wiederholt.
//   3. Drei Streams zu zwölf Minuten mit demselben Spielstand: Kaum ein Satz kommt aus dem Stream davor. Gegenprobe: ohne
//      Spielstand viele.
//   node tools/chatgedaechtnis-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { DEFAULT_SAVE, GELESEN_MAX, SPUR, parseSave } from '../src/save.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.log('  FEHLER: ' + msg);
};
const teile = (s) => s.match(new RegExp(`.{${SPUR}}`, 'g')) || [];
const saetze = (n, was = 'im Vorrat') => Array.from({ length: n }, (_, i) => `Satz ${i} ${was}`);

// --- 1. der Spielstand ------------------------------------------------------------------------------------------------
{
  const lade = (gelesen) => parseSave(JSON.stringify({ ...DEFAULT_SAVE, gelesen })).gelesen;
  ok(DEFAULT_SAVE.gelesen === '' && lade('0abc1def') === '0abc1def', 'die geschriebenen Zeilen überstehen Speichern und Laden nicht');
  ok([undefined, null, 7, ['0abc'], {}, '0abc1', '0ab"', 'ÄÖÜß'].every((x) => lade(x) === ''), 'ein älterer oder kaputter Spielstand bringt ein kaputtes Gedächtnis');
  const viele = Array.from({ length: GELESEN_MAX + 5 }, (_, i) => i.toString(36).padStart(SPUR, '0'));
  ok(lade(viele.join('')) === viele.slice(5).join(''), 'das geladene Gedächtnis ist zu lang oder behält die ältesten');

  const S = makeStream({ seed: 5 });
  const g = S.game;
  for (const l of saetze(GELESEN_MAX + 300)) g.chatLine([l]);
  g.chatLine(['Satz 1000 im Vorrat']);
  const t = teile(g.save.gelesen);
  ok(t.length === GELESEN_MAX && new Set(t).size === t.length, `das Gedächtnis hat ${t.length} Einträge, ${new Set(t).size} verschiedene, erwartet ${GELESEN_MAX}`);
  const davor = g.save.gelesen;
  g.chatLine(['F']);
  ok(g.save.gelesen === davor, 'ein kurzer Ruf steht im Gedächtnis: Er dürfte dann nicht mehr so oft kommen, wie er im Vorrat steht');
  g.chatLine(['Satz 2000 im Vorrat']);
  ok(g.save.gelesen.length === davor.length && g.save.gelesen !== davor && davor.includes(g.save.gelesen.slice(-SPUR)), 'ein Satz, der noch einmal kommt, rückt nicht ans Ende');
}

// --- 2. chatLine ------------------------------------------------------------------------------------------------------
{
  for (let seed = 1; seed <= 40; seed++) {
    const erst = makeStream({ seed }).game;
    const pool = saetze(20);
    // im ersten Stream stehen zwölf der zwanzig im Chat, in dieser Reihenfolge
    const gelesen = pool.slice(0, 12);
    for (const l of gelesen) erst.chatLine([l]);
    const g = makeStream({ seed: seed + 100, gelesen: erst.save.gelesen }).game;
    const kam = Array.from({ length: 20 }, () => g.chatLine(pool));
    ok(kam.slice(0, 8).every((l) => !gelesen.includes(l)), `Keim ${seed}: Im nächsten Stream kam ein Satz aus dem letzten, obwohl ${20 - 12} andere noch nicht dran waren`);
    ok(new Set(kam).size === 20, `Keim ${seed}: In den ersten 20 Zeilen aus einem Vorrat von 20 kamen nur ${new Set(kam).size} verschiedene Sätze`);
    // danach kommt das älteste zuerst: der neunte Satz aus den ältesten 40 % der zwölf
    ok(gelesen.indexOf(kam[8]) >= 0 && gelesen.indexOf(kam[8]) < 5, `Keim ${seed}: Nach den frischen Sätzen kam „${kam[8]}“, der jüngste ist Satz 11`);
  }
  // … und der Chat zieht dafür nicht öfter: Sonst schriebe er mit und ohne Gedächtnis an anderer Stelle weiter
  const wuerfe = (gelesen) => {
    const g = makeStream({ seed: 9, gelesen }).game;
    let n = 0;
    g.chatRnd = () => (n++, 0.5);
    for (let i = 0; i < 30; i++) g.chatLine(saetze(12));
    return n;
  };
  const voll = makeStream({ seed: 9 }).game;
  for (const l of saetze(12)) voll.chatLine([l]);
  ok(wuerfe(null) === wuerfe(voll.save.gelesen), 'mit Gedächtnis würfelt der Chat anders oft als ohne');
}

// --- 3. drei Streams --------------------------------------------------------------------------------------------------
{
  /** Drei Streams nacheinander; Ergebnis: je Stream ab dem zweiten der Anteil seiner Sätze, die schon im Stream davor kamen. */
  const lauf = (merken) => {
    let gelesen = null;
    let davor = new Set();
    const anteile = [];
    for (let s = 0; s < 3; s++) {
      const S = makeStream({ seed: s * 7 + 1, live: true, gelesen, driver: [DRIVERS.zuegig, DRIVERS.mittel, DRIVERS.gemuetlich][s] });
      const g = S.game;
      const kam = [];
      const zeile = g.chatLine.bind(g);
      g.chatLine = (pool, ruhe) => {
        const l = zeile(pool, ruhe);
        if (l.length > 3) kam.push(l);
        return l;
      };
      S.step(12 * 60);
      if (merken) gelesen = parseSave(JSON.stringify({ ...DEFAULT_SAVE, gelesen: g.save.gelesen })).gelesen;
      ok(kam.length > 250, `Stream ${s + 1}: nur ${kam.length} Sätze aus den Vorräten, prüft der Abschnitt noch?`);
      if (s) anteile.push(kam.filter((l) => davor.has(l)).length / kam.length);
      davor = new Set(kam);
    }
    return anteile;
  };
  const mit = lauf(true);
  const ohne = lauf(false);
  const pz = (a) => a.map((x) => `${(100 * x).toFixed(1)} %`).join(' und ');
  // (gemessen am 29.12.2026: mit 1,9 und 0,2 %, ohne 26,3 und 15,5 %)
  ok(mit.every((x) => x < 0.06), `Aus dem Stream davor kamen ${pz(mit)} der Sätze`);
  ok(ohne.some((x) => x > 0.1), `Gegenprobe: Ohne Spielstand kamen nur ${pz(ohne)} der Sätze aus dem Stream davor, prüft der Abschnitt noch?`);
  console.log(`Drei Streams zu zwölf Minuten: ${pz(mit)} der Sätze standen schon im Stream davor, ohne Gedächtnis ${pz(ohne)}`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Gedächtnis des Chats über mehrere Streams: in Ordnung');
