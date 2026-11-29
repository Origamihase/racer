// Die Live-Memes (src/game/memes.js mit memes.live, wie im Spiel selbst: main.js setzt es): Glücksrad, Knöllchen am
// Ladepark und Übertragungswagen greifen in Gebote und Geld ein. Bis zum Audit vom 28.11.2026 lief keins davon in einem
// Prüfstand (der Simulator brach beim Einschalten ab). Geprüft: lange simulierte Streams mit live (stream-sim.mjs) – kein
// Absturz, kein „undefined“ oder „NaN“ in Chat, Ansagen und Rand; Glücksrad, Knöllchen und Übertragungswagen kommen vor.
// Der Streamabbruch (Besitzer, 29.11.2026: „extrem teuer“, „soo selten“, „Dagegen zahlen soll nicht ins Spiel“):
// frühestens nach zwei Stunden, höchstens einmal je Stream, mit dem hohen Ziel ABBRUCH_RULE.goal; voll endet der Stream.
//   node tools/memeslive-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { ABBRUCH_RULE } from '../src/game/memes.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.error('FEHLER: ' + msg);
  }
};

// --- Streamabbruch: Trolle und Unzufriedene zahlen ein – gute Laune bremst sie ------------------------------------
{
  const { Economy } = await import('../src/game/economy.js');
  const e = new Economy({ seed: 1 });
  e.poke(0.95);
  const gut = e.grumpyPace();
  e.poke(0.1);
  const schlecht = e.grumpyPace();
  ok(gut < 0.3 && schlecht > 1.2, `Streamabbruch: Tempo der Einzahler bei guter Laune ${gut.toFixed(2)}, bei schlechter ${schlecht.toFixed(2)}`);
}

// --- Streamabbruch nur bei wirklich schlechter Laune (Besitzer, 29.11.2026: „Mittlere Laune sollte den Stream nicht
// oder nur sehr viel seltener abbrechen.“) -------------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 2, live: true });
  const g = sim.game;
  sim.step(5);
  let n = 0;
  g.startAbbruch = () => (n++, true);
  const rate = (mood, tries = 3000) => {
    n = 0;
    g.t = ABBRUCH_RULE.after + 1;
    for (let i = 0; i < tries; i++) {
      g.eco.poke(mood);
      g.memes.abbruch = false;
      g.memes.abbruchT = 0;
      g.memes.updateAbbruch();
    }
    return n / tries;
  };
  const [schlecht, maessig, mittel, gut] = [0.12, 0.35, 0.5, 0.8].map((m) => rate(m));
  ok(mittel === 0 && gut === 0 && maessig === 0, `Streamabbruch bei mäßiger ${maessig}, mittlerer ${mittel} oder guter Laune ${gut}`);
  ok(Math.abs(schlecht - ABBRUCH_RULE.chance) < 0.015, `Streamabbruch bei schlechter Laune je Prüfung ${schlecht.toFixed(3)} statt ${ABBRUCH_RULE.chance}`);
  console.log(`  Streamabbruch je Prüfung: schlechte Laune ${(schlecht * 100).toFixed(1)} %, mäßige, mittlere und gute 0 %`);
}

// --- Streamabbruch: hohes Ziel, voll endet der Stream ---------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, live: true });
  const g = sim.game;
  sim.step(60);
  ok(g.startAbbruch(), 'Streamabbruch ließ sich nicht starten');
  ok(g.eco.sammel && g.eco.sammel.goal === ABBRUCH_RULE.goal, `Streamabbruch: Ziel ${g.eco.sammel && g.eco.sammel.goal}`);
  const t0 = g.t;
  while (!g.over && g.t < t0 + 3600) sim.step(5);
  ok(g.over && g.over.reason === 'abbruch', `Streamabbruch: Stream endete nicht (${g.over && g.over.reason})`);
  const dauer = g.t - t0;
  ok(dauer > 300, `Streamabbruch schon nach ${dauer.toFixed(0)} s voll – zu billig`);
  ok(!sim.log.chat.some((m) => /dagegen/i.test(m.text)), 'Streamabbruch: jemand zahlt dagegen');
  ok(sim.log.chat.some((m) => /Sammelaktion: (Ein Lurker|Ein Troll|Jemand aus dem Lurk|Ein stiller Mitleser|Ein unzufriedener Zuschauer|Anonym aus dem Lurk) legt/.test(m.text)), 'Streamabbruch: kein Troll und kein Lurker zahlt ein');
  console.log(`  Streamabbruch: ${ABBRUCH_RULE.goal} € in ${(dauer / 60).toFixed(1)} min gesammelt`);
}

// --- Lange Streams mit allen Live-Memes ----------------------------------------------------------------------------
const BAD = /undefined|NaN|\[object|\{[a-z]+\}/;
const sum = { rad: 0, knoellchen: 0, wagen: 0, abbruch: 0 };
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
  const starts = L.chat.filter((m) => m.bot === 'claudia' && /»Streamabbruch« – Ziel/.test(m.text)).map((m) => m.t);
  ok(starts.length <= 1 && starts.every((t) => t >= ABBRUCH_RULE.after), `${drv} ${seed}: Streamabbruch ${starts.map((t) => t.toFixed(0)).join(', ')} s`);
  // zügige und mittlere Fahrer halten den Chat bei Laune: bei ihnen nie
  ok(!starts.length || drv === 'troedler' || drv === 'gemuetlich', `${drv} ${seed}: Streamabbruch trotz guter Fahrt`);
  sum.abbruch += starts.length;
  sum.rad += g.memes.raeder;
  sum.knoellchen += L.toast.filter((x) => x.key === 'knoellchen').length;
  sum.wagen += g.memes.tvAuftritte;
  ok(Number.isFinite(g.money), `${drv} ${seed}: Kasse ${g.money}`);
}
ok(sum.rad >= 4, `Glücksrad nur ${sum.rad}×`);
ok(sum.knoellchen >= 1, 'kein Knöllchen am Ladepark');
ok(sum.wagen >= 1, 'kein Auftritt am Übertragungswagen');
console.log(`  Glücksrad ${sum.rad}×, Knöllchen ${sum.knoellchen}×, Fernsehauftritte ${sum.wagen}×, Streamabbruch ${sum.abbruch}× in ${RUNS.length} Streams zu 4 h`);
console.log(fails ? `memeslive-test: ${fails} Fehler (${checks} Prüfungen)` : `memeslive-test: alles gut (${checks} Prüfungen)`);
if (fails) process.exit(1);
