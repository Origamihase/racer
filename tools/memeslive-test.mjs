// Die Live-Memes (src/game/memes.js mit memes.live, wie im Spiel selbst: main.js setzt es): Glücksrad, Streamabbruch,
// Knöllchen am Ladepark und Übertragungswagen greifen in Gebote, Geld und das Ende des Streams ein. Bis zum Audit vom
// 28.11.2026 lief keins davon in einem Prüfstand (der Simulator brach beim Einschalten ab). Geprüft:
// - lange simulierte Streams mit live (stream-sim.mjs): kein Absturz, kein „undefined“ oder „NaN“ in Chat, Ansagen und
//   Rand; Glücksrad, Knöllchen und Übertragungswagen kommen vor
// - Streamabbruch (Audit-Befund 1): frühestens nach zwei Stunden; die Sammlung hat eine Gegenseite (Weiterfahren) und
//   eine Frist. Gute Laune zahlt eher dagegen (economy.js contraShare): Ein zügiger Fahrer hält den Stream öfter am Leben
//   als ein Trödler. Fällt er aus, kommt der nächste frühestens ABBRUCH_RULE.again Sekunden später.
//   node tools/memeslive-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { ABBRUCH_RULE } from '../src/game/memes.js';
import { Economy } from '../src/game/economy.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};

// --- Gegenseite: Anteil nach Laune ---------------------------------------------------------------------------------
{
  const e = new Economy({ seed: 1 });
  e.poke(0.05);
  const low = e.contraShare();
  e.poke(0.5);
  const mid = e.contraShare();
  e.poke(0.95);
  const high = e.contraShare();
  ok(low <= 0.21 && mid > low && high > mid && high <= 0.72, `Gegenseite: ${low} / ${mid} / ${high}`);
}

// --- Frist: Kommt nichts zusammen, geht es nach ABBRUCH_RULE.frist weiter -------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, live: true });
  const g = sim.game;
  sim.step(60);
  ok(g.startAbbruch(), 'Streamabbruch ließ sich nicht starten');
  g.memes.abbruch = true;
  g.eco.clock.sammel = 1e9; // (niemand zahlt)
  const t0 = g.t;
  while (g.sammel && g.sammel.id === 'abbruch' && g.t < t0 + ABBRUCH_RULE.frist + 20) sim.step(1);
  ok(!(g.sammel && g.sammel.id === 'abbruch') && !g.over, 'Frist: Streamabbruch läuft noch oder der Stream endete');
  ok(g.t >= t0 + ABBRUCH_RULE.frist - 1, `Frist zu früh vorbei (${(g.t - t0).toFixed(0)} s)`);
  ok(sim.log.chat.some((m) => m.bot === 'claudia' && /Zeit ist um/.test(m.text)), 'Frist: Claudia sagt nichts');
  ok(!g.memes.abbruch && g.memes.abbruchT >= t0 + ABBRUCH_RULE.frist + ABBRUCH_RULE.again - 2, 'Frist: der nächste Abbruch käme zu früh');
}

// --- Lange Streams mit allen Live-Memes ----------------------------------------------------------------------------
const BAD = /undefined|NaN|\[object|\{[a-z]+\}/;
const sum = { rad: 0, knoellchen: 0, wagen: 0, abbruch: { start: 0, ende: 0, dagegen: 0, frist: 0 } };
const byDriver = {};
const RUNS = [
  ['zuegig', 1, true], ['zuegig', 4, false], ['zuegig', 12, false], ['mittel', 5, true], ['mittel', 9, false],
  ['troedler', 3, true], ['troedler', 7, false], ['gemuetlich', 2, false],
];
for (const [drv, seed, charge] of RUNS) {
  const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true, live: true, charge });
  const g = sim.game;
  try {
    while (sim.step(10) && g.t < 4 * 3600) if (g.wetten.offer || g.memes.wagen?.seen) g.honk();
  } catch (e) {
    ok(false, `${drv} ${seed}: Absturz nach ${g.t.toFixed(0)} s: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
  }
  const L = sim.log;
  for (const k of ['chat', 'say', 'toast', 'speak']) for (const e of L[k]) ok(!BAD.test(`${e.text} ${e.name ?? ''}`), `${drv} ${seed} ${k}: ${e.text}`);
  const claudia = L.chat.filter((m) => m.bot === 'claudia');
  const starts = claudia.filter((m) => /»Streamabbruch« – Ziel/.test(m.text)).map((m) => m.t);
  for (const t of starts) ok(t >= ABBRUCH_RULE.after, `${drv} ${seed}: Streamabbruch schon nach ${t.toFixed(0)} s`);
  for (let i = 1; i < starts.length; i++) ok(starts[i] - starts[i - 1] >= ABBRUCH_RULE.again, `${drv} ${seed}: zwei Abbrüche ${(starts[i] - starts[i - 1]).toFixed(0)} s auseinander`);
  const dagegen = claudia.filter((m) => /dagegen gezahlt/.test(m.text)).length;
  const frist = claudia.filter((m) => /Zeit ist um/.test(m.text)).length;
  const ende = g.over && g.over.reason === 'abbruch' ? 1 : 0;
  ok(starts.length === dagegen + frist + ende + (g.sammel && g.sammel.id === 'abbruch' ? 1 : 0), `${drv} ${seed}: ${starts.length} Abbrüche, aber ${dagegen} + ${frist} + ${ende} Ausgänge`);
  sum.abbruch.start += starts.length;
  sum.abbruch.dagegen += dagegen;
  sum.abbruch.frist += frist;
  sum.abbruch.ende += ende;
  (byDriver[drv] ??= { runs: 0, gerettet: 0, beendet: 0 }).runs++;
  byDriver[drv].gerettet += dagegen + frist;
  byDriver[drv].beendet += ende;
  sum.rad += g.memes.raeder;
  sum.knoellchen += L.toast.filter((x) => x.key === 'knoellchen').length;
  sum.wagen += g.memes.tvAuftritte;
  ok(Number.isFinite(g.money), `${drv} ${seed}: Kasse ${g.money}`);
}
ok(sum.rad >= 4, `Glücksrad nur ${sum.rad}×`);
ok(sum.knoellchen >= 1, 'kein Knöllchen am Ladepark');
ok(sum.wagen >= 1, 'kein Auftritt am Übertragungswagen');
ok(sum.abbruch.start >= 4 && sum.abbruch.ende >= 1 && sum.abbruch.dagegen >= 1, `Streamabbruch: ${JSON.stringify(sum.abbruch)}`);
// gutes Fahren rettet den Stream öfter als Trödeln
const rate = (d) => byDriver[d].gerettet / Math.max(1, byDriver[d].gerettet + byDriver[d].beendet);
ok(rate('zuegig') > rate('troedler'), `zügig gerettet ${rate('zuegig').toFixed(2)}, Trödler ${rate('troedler').toFixed(2)}`);
console.log(`  Glücksrad ${sum.rad}×, Knöllchen ${sum.knoellchen}×, Fernsehauftritte ${sum.wagen}×, Streamabbruch ${JSON.stringify(sum.abbruch)}`);
console.log(`  gerettet je Fahrer: ${Object.entries(byDriver).map(([d, v]) => `${d} ${v.gerettet}/${v.gerettet + v.beendet}`).join(', ')}`);

console.log(fails ? `memeslive-test: ${fails} Fehler (${checks} Prüfungen)` : `memeslive-test: alles gut (${checks} Prüfungen)`);
if (fails) process.exit(1);
