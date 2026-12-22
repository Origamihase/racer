// Prüfstand „Der Boden ist Lava“ (Besitzer, 08.12.2026, Idee 5 aus dem Wissensarchiv): Ein Zuschauer kauft die
// Sprachdurchsage „Achtung, der Boden ist Lava in zehn, neun, acht …“, wenn eine Brücke voraus liegt; am Rand läuft der
// Countdown (Zeile der Spontan-Wette), bei null muss Mini Adam auf der Brücke sein. Geschafft: Jubel und ein Bonus des
// Käufers; sonst „Lava!“. Nie in einer Szene, nie neben einer Wette, die Durchsage hält die Regeln der anderen ein.
// node tools/lava-test.mjs
import { readFileSync } from 'node:fs';
import { LAVA, LAVA_TEXTE } from '../src/game/lava.js';
import { DURCHSAGEN } from '../src/data.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  FEHLER: ' + msg);
  }
};

// --- Texte und Quellen ------------------------------------------------------------------------------------------------
ok(LAVA_TEXTE.durchsage.startsWith('Achtung, der Boden ist Lava in zehn, neun, acht'), 'Durchsage nicht im echten Wortlaut (Magdeburg 03.05.2018)');
ok(!/[0-9€]/.test(LAVA_TEXTE.durchsage) && LAVA_TEXTE.durchsage.length <= 78, 'Durchsage mit Ziffern oder zu lang');
ok(!DURCHSAGEN.some((d) => d.text === LAVA_TEXTE.durchsage), 'Lava-Durchsage steht auch im Stapel');
ok(['kassandra', 'weronika', 'karla', 'william', 'kevin'].includes(LAVA.voice), `Lava mit Stimme ${LAVA.voice}`);
ok(LAVA.T === 10, 'Countdown nicht zehn Sekunden wie in der Durchsage');
const src = readFileSync(new URL('../src/game/lava.js', import.meta.url), 'utf8');
for (const u of ['https://youtu.be/u8sHNWmPoNY?t=11786', 'https://youtu.be/iFPh4Q1aXaY?t=6913', 'https://youtu.be/CcC1Kzms8r4?t=4820']) ok(src.includes(u), `Quelle ${u} fehlt`);

// --- Im simulierten Stream ------------------------------------------------------------------------------------------
// Acht Streams: Ob eine gewollte Durchsage ihre Brücke erwischt, hängt an der Strecke (OMI und die Navi-Ansagen sprechen
// in ihre Lücke, ein Funkloch beendet sie); im Mittel gelingen gut sieben von zehn, auf ungünstigen Strecken vier. Die
// Probe verlangt drei von zehn: So fällt auf, wenn Lava kaum noch zu hören ist, aber kein Zufall kippt sie. Bis zur
// CI-Prüfung vom 08.12.2026 (Befund 1) verlangten vier Streams sechs von zehn und kippten bei jeder dritten bis
// vierten unbeteiligten Änderung am Zufall.
const STREAMS = [1, 2, 3, 4, 5, 6, 7, 8];
const sum = { bought: 0, started: 0, won: 0, lost: 0 };
for (const seed of STREAMS) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  const g = sim.game;
  const rows = [];
  const wette = g.ui.wette.bind(g.ui);
  g.ui.wette = (row) => (rows.push({ t: g.t, row: row && { ...row }, tv: !!g.tv }), wette(row));
  const spenden = [];
  const donate = g.donate.bind(g);
  g.donate = (name, v, what, o) => (spenden.push({ t: g.t, name, v, what, label: o && o.label }), donate(name, v, what, o));
  for (let t = 0; t < 3000; t += 0.5) sim.step(0.5);
  const L = g.lava;
  for (const k in sum) sum[k] += L.stats[k];
  const said = sim.log.say.filter((x) => x.text === LAVA_TEXTE.durchsage);
  ok(said.length === L.stats.started, `Saat ${seed}: ${said.length} Durchsagen, ${L.stats.started} Countdowns`);
  ok(L.stats.won + L.stats.lost <= L.stats.started && L.stats.started - L.stats.won - L.stats.lost <= 1, `Saat ${seed}: Countdowns ohne Ergebnis`);
  // (bezahlt wird nur, was zu hören ist: Kommt die Brücke nicht rechtzeitig in Reichweite, entfällt der Kauf)
  const paid = spenden.filter((d) => d.what === 'Sprachdurchsage' && said.some((x) => Math.abs(x.t - d.t) < 0.01));
  ok(paid.length === said.length, `Saat ${seed}: ${paid.length} bezahlte Lava-Durchsagen, ${said.length} gesprochen`);
  // (der Bonus kommt gut eine Sekunde nach dem Erfolg, in den letzten Sekunden der Probe also nicht mehr)
  const wins = sim.log.toast.filter((x) => x.key === 'lava' && x.text.startsWith('🌉 Keine Lava!'));
  const bezahlt = wins.filter((w) => w.t + 3 <= g.t);
  const bonus = spenden.filter((d) => d.label === 'Aktionen' && d.what === '');
  ok(bonus.length >= bezahlt.length && bonus.filter((d) => d.v >= LAVA.bonus[0] && d.v <= LAVA.bonus[1]).length >= bezahlt.length, `Saat ${seed}: Bonus fehlt`);
  for (const x of said) {
    ok(x.voice === LAVA.voice, `Saat ${seed}: Lava mit Stimme ${x.voice}`);
    ok(!x.at.tv && !x.at.charging, `Saat ${seed}: Lava in einer Szene`);
    ok(x.at.kmh >= LAVA.kmh - 5, `Saat ${seed}: Lava bei ${x.at.kmh} km/h`);
    // die Zeile am Rand läuft ab der Durchsage zehn Sekunden herunter (ganz, wenn der Stream so lange noch läuft: Eine
    // Durchsage in den letzten Sekunden der Probe hat ihren Countdown erst angefangen; dann muss er nur bis dahin stimmen)
    const r = rows.filter((y) => y.t >= x.t - 0.01 && y.t <= x.t + LAVA.T + 1 && y.row && y.row.text === LAVA_TEXTE.zeile);
    const n = x.t + LAVA.T + 1 <= g.t ? 5 : Math.min(5, Math.floor(g.t - x.t));
    if (!n && !r.length) continue;
    ok(r.length >= n && r[0].row.left === LAVA.T && r.every((y, i) => i === 0 || y.row.left < r[i - 1].row.left), `Saat ${seed}: Countdown am Rand fehlt oder springt`);
  }
  // der Käufer zahlt die Durchsage, bei Erfolg den Bonus
  ok(wins.length === L.stats.won, `Saat ${seed}: ${wins.length} Erfolgsmeldungen, ${L.stats.won} geschafft`);
  ok(sim.log.toast.filter((x) => x.key === 'lava' && x.text.startsWith('🌋 Lava!')).length === L.stats.lost, `Saat ${seed}: Lava-Meldungen passen nicht`);
  for (const w of bezahlt) ok(sim.log.chat.some((c) => c.t >= w.t && c.t <= w.t + 3 && /auf der Brücke, als die Lava kam/.test(c.text)), `Saat ${seed}: Bonus nach dem Erfolg fehlt im Chat`);
  ok(rows.filter((y) => y.row && y.row.text === LAVA_TEXTE.zeile).every((y) => !y.tv), `Saat ${seed}: Lava-Zeile in BrunnenTV`);
}
ok(sum.started >= 5 && sum.started >= sum.bought * 0.3, `nur ${sum.started} Lava-Countdowns (${sum.bought} gewollt) in ${STREAMS.length} Streams zu 50 min`);
ok(sum.won >= 3, `nur ${sum.won} geschafft`);
console.log(`  ${sum.bought} gewollt, ${sum.started} gekauft und gesprochen, ${sum.won} geschafft, ${sum.lost} Lava in ${STREAMS.length} Streams zu 50 min`);

// --- Direkt: bei null auf der Brücke / daneben ----------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  sim.step(30);
  const g = sim.game;
  for (const auf of [true, false]) {
    g.lava.onBridge = () => auf;
    g.lava.start('Testzuschauer');
    const n = sim.log.toast.length;
    sim.step(LAVA.T + 0.6);
    const t = sim.log.toast.slice(n).find((x) => x.key === 'lava');
    ok(t && t.text.startsWith(auf ? '🌉 Keine Lava! Testzuschauer legt' : '🌋 Lava!'), `direkt ${auf ? 'auf' : 'neben'} der Brücke: ${t ? t.text : 'keine Meldung'}`);
    ok(!g.lava.on, 'Countdown läuft nach null weiter');
  }
  // eine Szene bricht den Countdown ab
  g.lava.start('Testzuschauer');
  g.tv = { fake: true };
  g.lava.update();
  ok(!g.lava.on, 'Countdown läuft in BrunnenTV weiter');
  g.tv = null;
  // … auch der Kaugummiautomat – dessen Runde gehört ab da die Zeile am Rand (kaugummi.js start zeichnet sie gleich).
  // Code-Audit 11 R46-W4, 20.12.2026: Der Abbruch leerte die Zeile im nächsten Bild; die Runde zeichnet sie erst mit dem
  // Ziehen wieder – die Kanalpunkte der Automatenwette fehlten, solange ihr Angebot stand.
  g.lava.start('Testzuschauer');
  const zeilen = [];
  const wette = g.ui.wette;
  g.ui.wette = (row) => (zeilen.push(row), wette && wette.call(g.ui, row));
  const run = g.kaugummi.run;
  g.kaugummi.run = { phase: 'aus', fake: true };
  g.ui.wette({ text: '🍬 Automatenwette (Kanalpunkte: 40 % Ja)', progress: 0, left: null });
  g.lava.update();
  ok(!g.lava.on, 'Countdown läuft am Kaugummiautomaten weiter');
  ok(zeilen.length && zeilen[zeilen.length - 1] && /🍬/.test(zeilen[zeilen.length - 1].text), `Lava-Abbruch am Automaten: Zeile am Rand ${JSON.stringify(zeilen[zeilen.length - 1])}`);
  g.kaugummi.run = run;
  g.ui.wette = wette;
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
