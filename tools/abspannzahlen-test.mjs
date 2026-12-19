// Die Zahlen des Abspanns gegen das, was der Stream gebucht und gezählt hat (Code-Audit 11, Runde 26, Linse „Zahlen“):
// Nennt der Abspann eine Zahl zweimal – in der Statistik und unter „Danke an“, in der Statistik und an der Kurve der
// Einschaltquote –, ist es an beiden Stellen dieselbe, und sie stimmt mit dem, was im Stream geschah (James' Zeilen).
// Gefahren wird das echte Spiel mit den Live-Memes (Glücksrad, Knöllchen …) in simulierten Streams (tools/stream-sim.mjs).
// node tools/abspannzahlen-test.mjs
import { renderAbspann } from './lib/abspann.mjs';
import { node, all } from './lib/fakedom.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { thanksGroups } from '../src/ui/abspann.js';
import { fmtNum } from '../src/util.js';
import { drawQuote } from '../src/ui/quotechart.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};
const { Menus } = await import('../src/ui/menus.js');

// Streams mit Live-Memes, lang genug für ein Glücksrad (frühestens nach 420 s, memes.js RAD)
const STREAMS = [
  { seed: 175, driver: DRIVERS.gemuetlich, secs: 2400 },
  { seed: 249, driver: DRIVERS.zuegig, secs: 2400 },
  { seed: 323, driver: DRIVERS.mittel, secs: 2400 },
];
const runs = [];
for (const S of STREAMS) {
  const sim = makeStream({ driver: S.driver, seed: S.seed, live: true, endless: true });
  sim.step(S.secs);
  // die Pause kurz vor dem Ende: was sie zählt
  const pause = node('div');
  Object.create(Menus.prototype).render_pause(pause, sim.game);
  if (!sim.game.over) sim.game.end('quit');
  runs.push({ ...S, sim, g: sim.game, o: sim.game.over, pause: all(pause) });
}

// --- 1. Navi-Gebote: Statistik, Pause und „Danke an“ zählen dieselben Gebote ------------------------------------------
// (Code-Audit 11 R26-Z1, 19.12.2026: Das Glücksrad setzt ein Ziel ohne Gebot, zählte aber in stats.naviChanges mit – nach
// jedem Rad nannte der Abspann ein Gebot mehr als „Danke an · Navi-Gebote“ darunter)
{
  let raeder = 0;
  for (const R of runs) {
    const W = `Keim ${R.seed}`;
    const { o, sim, g } = R;
    raeder += g.memes.raeder;
    const rows = renderAbspann(o).rows;
    const row = rows.find(([k]) => k === 'Navi-Gebote · höchstes');
    const gebote = thanksGroups(o.fans).find((x) => x.id === 'gebote');
    const n = o.fans.bidders.reduce((s, x) => s + x.n, 0);
    // jedes Gebot meldet James („… bietet 30 € – neues Ziel: …“)
    const james = sim.log.chat.filter((m) => m.bot === 'james' && / bietet [\d.,]+\s€ – neues Ziel: /.test(m.text)).length;
    ok(row && row[1].startsWith(fmtNum(n) + ' · '), `${W}: Statistik „Navi-Gebote · höchstes ${row && row[1]}“, unter „Danke an“ ${n} Gebote (${gebote && gebote.sub}), Glücksräder ${g.memes.raeder}`);
    ok(o.stats.naviChanges === james, `${W}: Statistik zählt ${o.stats.naviChanges} Navi-Gebote, James meldete ${james}`);
    const p = R.pause.findIndex((x) => x.textContent === 'Navi-Gebote');
    const pv = p >= 0 ? R.pause[p + 1].textContent : null;
    ok(pv === fmtNum(james), `${W}: Pause „Navi-Gebote ${pv}“, James meldete bis dahin ${james}`);
  }
  // (ohne Glücksrad prüfte der Abschnitt nichts, was die Liste nicht ohnehin zählt)
  ok(raeder >= 2, `Glücksräder in den Streams: ${raeder} (zu wenige für die Prüfung)`);
  console.log(`1. Navi-Gebote: ${runs.map((R) => `Keim ${R.seed} ${R.o.stats.naviChanges} Gebote, ${R.g.memes.raeder} Glücksrad`).join(' · ')}`);
}

// --- 2. Zuschauer-Spitze: Statistik und Kurve der Einschaltquote nennen dieselbe ---------------------------------------
// (Code-Audit 11 R26-Z2, 19.12.2026: Die Kurve nahm alle 5 s die Zahl dieses Augenblicks und verfehlte die Spitze, die
// dazwischen lag – „Spitze 29.439“ an der Kurve, „Zuschauer-Spitze 29.617“ in der Statistik daneben)
{
  // die Kurve, gezeichnet wie im Abspann: eine Leinwand, die ihre Aufrufe mitschreibt
  globalThis.Path2D ??= class {
    moveTo() {}
    lineTo() {}
    closePath() {}
  };
  const spitze = (q) => {
    const calls = [];
    const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => calls.push([k, ...a])), set: (t, k, v) => ((t[k] = v), true) });
    drawQuote({ getContext: () => ctx }, q, 640, 170, 1);
    const c = calls.find((x) => x[0] === 'fillText' && /^Spitze /.test(x[1]));
    return c ? c[1].slice('Spitze '.length) : null;
  };
  // dazu Streams, die kurz nach einem Raid (der Sprung der Zuschauer) oder mitten im Anstieg nach einer Folge enden
  const kurz = [];
  for (const seed of [37, 63, 76]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, live: true, endless: true });
    sim.step(900 + seed);
    sim.game.end('quit');
    kurz.push({ seed, o: sim.game.over });
  }
  for (const R of [...runs, ...kurz]) {
    const row = renderAbspann(R.o).rows.find(([k]) => k === 'Zuschauer-Spitze');
    const kurve = spitze(R.o.quote);
    ok(row && kurve === row[1], `Keim ${R.seed}: Statistik „Zuschauer-Spitze ${row && row[1]}“, an der Kurve „Spitze ${kurve}“`);
  }
  console.log(`2. Zuschauer-Spitze: ${[...runs, ...kurz].map((R) => `Keim ${R.seed} ${fmtNum(R.o.peakViewers)}`).join(' · ')}`);
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
