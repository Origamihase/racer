// Prüft, dass ein Stream weiterläuft, wenn sein Spielstand mitten im Stream ersetzt wird – so wie main.js es tut:
// „Spielstand zurücksetzen“ (auch aus der Pause) leert ihn, und schreibt ein anderer Tab, liest dieser Tab dessen Stand
// (main/tabs.js reload). Beides ersetzt den Inhalt von save an Ort und Stelle; jeder Teil des Spielstands ist danach ein
// neues Objekt, und was das Spiel beim Start hineingelegt hat, fehlt.
// (Audit 9, Befund ZS3, 16.12.2026: Die Stammgäste des Streams – beim Start gewählt, ihre Einträge in save.stamm – fehlten
// danach im Spielstand. Die nächste Folge BrunnenTV warf in stamm.episode und lief ohne ihre Szene, jede
// Abo-Verlängerung eines Stammgasts warf in resub und brach das Bild ab.)
// Geprüft wird die ganze Art:
//   1. Echte Streams (tools/stream-sim.mjs) mit verschiedener Saat; nach einer Minute wird der Spielstand ersetzt – leer,
//      oder der Stand eines anderen Tabs, der die heutigen Stammgäste nicht kennt. Danach fährt der Stream weiter bis
//      nach zwei Folgen BrunnenTV: kein Fehler, jede Folge beginnt ihre Szene (onBrunnenTV), die Stammgäste grüßen,
//      zählen die Folgen im neuen Spielstand mit, Abo-Verlängerung und Abzeichen gehen.
//   2. Kein Teil des Spiels liest einen Eintrag eines Teils des Spielstands ohne Rückfall (save.x[…].y, oder ein
//      Teil in eine Variable gelegt und dann st[…].y): Er kann seit dem Start fehlen.
// node tools/spielstand-ersetzt-test.mjs
import { readFileSync } from 'node:fs';
import { makeStream } from './stream-sim.mjs';
import { dateien } from './lib/quelltexte.mjs';
import { DEFAULT_SAVE } from '../src/save.js';
import { STAMM } from '../src/data.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

/** Den Inhalt von save ersetzen wie main.js (resetSave-Knopf, main/tabs.js reload). */
function ersetze(save, neu) {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, structuredClone(neu));
}

// --- 1. Streams, deren Spielstand mitten im Stream ersetzt wird ---------------------------------------------------------
const ARTEN = {
  leer: () => structuredClone(DEFAULT_SAVE),
  // ein anderer Tab, der seit dem Start dieses Streams nichts von ihm weiß: andere Stammgäste, anderes Guthaben
  'anderer Tab': (heute) => ({
    ...structuredClone(DEFAULT_SAVE),
    wallet: 999,
    stamm: Object.fromEntries(STAMM.filter((s) => !heute.includes(s.name)).map((s) => [s.name, { n: 4, m: 6, b: 3, towns: ['Hanau'] }])),
  }),
};
let folgenGesamt = 0;
let zeilenGesamt = 0;
for (const seed of [3, 11, 29]) {
  for (const [art, neu] of Object.entries(ARTEN)) {
    const was = `Saat ${seed}, ${art}`;
    const sim = makeStream({ seed, endless: true });
    const g = sim.game;
    const save = g.save;
    const szenen = [];
    g.onBrunnenTV = (e) => szenen.push(e);
    let fehler = null;
    try {
      sim.step(60);
    } catch (e) {
      fehler = e;
    }
    ok(!fehler, `${was}: Fehler vor dem Ersetzen: ${fehler && fehler.message}`);
    const heute = g.stamm.here.map((s) => s.name);
    ok(heute.length >= 3, `${was}: nur ${heute.length} Stammgäste im Stream`);
    ersetze(save, neu(heute));
    // (Game.quote.tv: jede Folge, sobald sie beginnt – vor den Stammgästen und der Szene)
    const tvVorher = g.quote.tv.length;
    const chatVorher = sim.log.chat.length;
    // bis nach zwei Folgen BrunnenTV (höchstens 30 Minuten Fahrt: seit dem Ziel-Takt vom 19.12.2026 dauert die erste
    // Runde bis 9 Minuten und jede weitere bis 20)
    let fertig = false;
    try {
      for (let i = 0; i < 1800 && !fertig; i++) {
        if (!sim.step(1)) break;
        fertig = g.quote.tv.length >= tvVorher + 2 && !g.tv;
      }
    } catch (e) {
      fehler = e;
    }
    ok(!fehler, `${was}: Fehler nach dem Ersetzen: ${fehler && fehler.message}\n    ${fehler && fehler.stack.split('\n').slice(1, 4).join('\n    ')}`);
    const folgen = g.quote.tv.length - tvVorher;
    folgenGesamt += folgen;
    ok(folgen >= 2 && fertig, `${was}: nach dem Ersetzen ${folgen} Folgen BrunnenTV statt 2`);
    ok(szenen.length === g.quote.tv.length, `${was}: ${g.quote.tv.length} Folgen, aber nur ${szenen.length} Szenen begonnen (onBrunnenTV)`);
    // die Stammgäste: im neuen Spielstand, mit den Folgen seit dem Ersetzen
    for (const name of heute) {
      const e = save.stamm && save.stamm[name];
      ok(e && e.b >= 1 && e.n >= 1 && e.m >= 1 && Array.isArray(e.towns), `${was}: ${name} fehlt im neuen Spielstand oder zählt die Folgen nicht: ${JSON.stringify(e)}`);
    }
    // was sie danach im Chat sagen (Grüße, nach einer Folge), trägt ihr Abzeichen
    const zeilen = sim.log.chat.slice(chatVorher).filter((c) => heute.includes(c.name));
    zeilenGesamt += zeilen.length;
    ok(zeilen.every((c) => /^★\d+$/.test(c.badge || '')), `${was}: Stammgast ohne Abzeichen im Chat: ${JSON.stringify(zeilen.find((c) => !/^★\d+$/.test(c.badge || '')))}`);
    // Abo-Verlängerung und Abzeichen eines Stammgasts (er steht wieder da wie nach seinem ersten Stream, und in dem
    // verlängert keiner; ab dem zweiten schon)
    let abo = null;
    let erst = null;
    let zeichen = null;
    try {
      const rnd = g.stamm.rnd;
      g.stamm.rnd = () => 0;
      erst = g.stamm.resub();
      for (const n of heute) g.stamm.entry(n).n++;
      abo = g.stamm.resub();
      g.stamm.rnd = rnd;
      zeichen = heute.map((n) => g.stamm.badge(n).badge);
    } catch (e) {
      fehler = e;
    }
    ok(!fehler && !erst && abo && heute.includes(abo.name) && abo.months >= 1, `${was}: Abo-Verlängerung eines Stammgasts: ${fehler ? fehler.message : JSON.stringify(abo)}`);
    ok(zeichen && zeichen.every((b) => /^★\d+$/.test(b)), `${was}: Abzeichen der Stammgäste: ${JSON.stringify(zeichen)}`);
    // (das Guthaben des neuen Stands bleibt: Gebucht wird der Stream erst am Ende, main.js)
    ok(save.wallet === (art === 'leer' ? 0 : 999), `${was}: Guthaben im ersetzten Spielstand ${save.wallet}`);
  }
}
ok(zeilenGesamt >= 6, `nach dem Ersetzen sagen die Stammgäste kaum etwas (${zeilenGesamt} Zeilen): Die Prüfung sieht ihre Zeilen nicht`);
console.log(`Spielstand mitten im Stream ersetzt: 3 Saaten × ${Object.keys(ARTEN).length} Arten, danach ${folgenGesamt} Folgen und ${zeilenGesamt} Zeilen der Stammgäste`);

// --- 2. Kein Eintrag eines Teils des Spielstands ohne Rückfall ------------------------------------------------------------
/**
 * Stellen in code, die einen Eintrag eines Teils des Spielstands (save.x[…]) ohne Rückfall benutzen: als Objekt
 * (save.x[k].y), in eine Variable gelesen (= save.x[k];), oder über eine Variable, die den Teil hält (const st =
 * …save.x; … st[k]; / st[k].y). Mit ?., ||, ?? oder als Ziel einer Zuweisung ist es gut. Ergebnis: [Zeile: Text].
 */
function unbewacht(code) {
  const out = [];
  const melde = (i) => out.push(`${code.slice(0, i).split('\n').length}: ${code.slice(code.lastIndexOf('\n', i) + 1, code.indexOf('\n', i) < 0 ? undefined : code.indexOf('\n', i)).trim()}`);
  for (const m of code.matchAll(/\bsave\.[a-zA-Z]+\[[^\]]+\]\.[a-zA-Z_$]/g)) melde(m.index);
  for (const m of code.matchAll(/=\s*(?:[\w$]+\.)*save\.[a-zA-Z]+\[[^\]]+\]\s*;/g)) melde(m.index);
  for (const a of code.matchAll(/\b(?:const|let) (\w+) = (?:[\w$]+\.)*save\.[a-zA-Z]+;/g)) {
    for (const m of code.matchAll(new RegExp(`(?<![\\w$.])${a[1]}\\[[^\\]]+\\]\\s*[;.,)]`, 'g'))) if (m.index > a.index) melde(m.index);
  }
  return out;
}
{
  const quellen = dateien('src').filter((f) => f.endsWith('.js') && f !== 'src/save.js');
  const funde = quellen.flatMap((f) => unbewacht(readFileSync(f, 'utf8')).map((z) => `${f}:${z}`));
  ok(quellen.length > 100, `nur ${quellen.length} Quelldateien gelesen`);
  ok(!funde.length, `Einträge eines Teils des Spielstands ohne Rückfall (sie fehlen, wird der Spielstand mitten im Stream ersetzt):\n    ${funde.join('\n    ')}`);
  // Gegenprobe: die drei Stellen aus stamm.js vor Audit 9 fallen auf, bewachte Zugriffe nicht
  const alt = [
    'return { name: s.name, months: this.g.save.stamm[s.name].m };',
    'const e = this.g.save.stamm[name];',
    'const st = g.save.stamm;\nconst known = [];\nfor (const s of this.here) {\n  const e = st[s.name];\n  e.b++;\n}',
  ];
  for (const c of alt) ok(unbewacht(c).length === 1, `Regel: „${c.split('\n').pop()}“ fällt nicht auf (${unbewacht(c).length})`);
  const gut = [
    'const w = save.stamm[s.name]?.n || 0;',
    'const e = save.stamm[s.name] || (save.stamm[s.name] = { n: 0 });',
    'const lvl = save.upgrades[id] || 0;',
    'save.visits[key] = (save.visits[key] || 0) + 1;\nreturn save.visits[key];',
    'const up = save.upgrades;\ntesla.setVest(!!up.weste);',
  ];
  for (const c of gut) ok(!unbewacht(c).length, `Regel: „${c.split('\n')[0]}“ fällt auf`);
}

console.log(`spielstand-ersetzt-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
if (fails) process.exit(1);
