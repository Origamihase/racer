// Die Zahlen des Abspanns gegen das, was der Stream gebucht und gezählt hat (Code-Audit 11, Runde 26, Linse „Zahlen“):
// Nennt der Abspann eine Zahl zweimal – in der Statistik und unter „Danke an“, in der Statistik und an der Kurve der
// Einschaltquote –, ist es an beiden Stellen dieselbe, und sie stimmt mit dem, was im Stream geschah (James' Zeilen).
// Gefahren wird das echte Spiel mit den Live-Memes (Glücksrad, Knöllchen …) in simulierten Streams (tools/stream-sim.mjs).
// node tools/abspannzahlen-test.mjs
import { renderAbspann } from './lib/abspann.mjs';
import { node, all } from './lib/fakedom.mjs';
import { vielfahrer } from './lib/gluecksrad.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { thanksGroups } from '../src/ui/abspann.js';
import { fmtNum } from '../src/util.js';
import { drawQuote } from '../src/ui/quotechart.js';
import { readFileSync, readdirSync } from 'node:fs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  console.error('FEHLER: ' + msg);
};
const { Menus } = await import('../src/ui/menus.js');

// Streams mit Live-Memes, lang genug für ein Glücksrad: Es kommt selten und erst nach zehn Brunnen, daher bekommen die
// Streams den Spielstand eines Vielfahrers, und das erste Rad ist nach zehn Minuten fällig (tools/lib/gluecksrad.mjs)
const STREAMS = [
  { seed: 175, driver: DRIVERS.gemuetlich, secs: 2400 },
  { seed: 249, driver: DRIVERS.zuegig, secs: 2400 },
  { seed: 323, driver: DRIVERS.mittel, secs: 2400 },
];
// (mit drei festen Keimen hing die Zahl der Räder am Verlauf: Nach dem gewürfelten Auftakt der Bieterrunden, economy.js
// AUFTAKT, kam nur eins. Bis es zwei sind, laufen weitere Streams mit, höchstens sechs)
for (let i = 0; i < 6; i++) STREAMS.push({ seed: 401 + 74 * i, driver: [DRIVERS.mittel, DRIVERS.zuegig, DRIVERS.gemuetlich][i % 3], secs: 2400, extra: true });
const runs = [];
for (const S of STREAMS) {
  if (S.extra && runs.reduce((n, R) => n + R.g.memes.raeder, 0) >= 2) break;
  const sim = makeStream({ driver: S.driver, seed: S.seed, live: true, endless: true });
  vielfahrer(sim.game);
  sim.game.memes.radT = 600;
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

// --- 2b. Die Legende hat die Farben der Kurve ---------------------------------------------------------------------------
// (Auf dem Laptop gesehen, 2.1.2027: Unter dem Diagramm stand die Linie als blau und die Folge als grün, gezeichnet war es
// umgekehrt. Die Farben der Route hatten gewechselt, die Legende und die Marken der Folgen nicht mit.)
{
  const css = readFileSync(new URL('../docs/style.css', import.meta.url), 'utf8');
  const grund = (klasse) => new RegExp(`^\\.${klasse} \\{[^}]*?background: (#[0-9a-f]{6})`, 'm').exec(css)?.[1];
  const ctx = { linien: [], kreise: [], arc() { this.kreis = true; }, beginPath() { this.kreis = false; } };
  const P = new Proxy(ctx, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'stroke' ? () => t.linien.push([t.strokeStyle, t.lineWidth]) : k === 'fill' ? () => t.kreis && t.kreise.push(t.fillStyle) : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  drawQuote({ getContext: () => P }, { dt: 60, v: [100, 100, 100, 100, 400], t: 240, tv: [{ t: 60, n: 1 }] }, 420, 170, 1);
  const linie = ctx.linien.find(([, b]) => b === 3.2)?.[0];
  const [folge] = ctx.kreise;
  ok(linie && grund('lg-quote') === linie, `Die Legende nennt die Kurve ${grund('lg-quote')}, gezeichnet ist sie ${linie}`);
  ok(folge && grund('lg-tv') === folge && grund('eps-n') === folge, `Die Legende nennt die Folge ${grund('lg-tv')} und die Bilderleiste ${grund('eps-n')}, gezeichnet ist sie ${folge}`);
}

// --- 3. Geld, das schon feststeht, bucht auch ein Stream, der gleich danach endet ---------------------------------------
// (Code-Audit 11 R26-Z3, 19.12.2026: Nach end() läuft die Warteschlange des Spiels nicht mehr. Die Rundenzeile am Ziel
// nannte „Einnahmen +3.034 €“ samt der Ortsspenden, die in den Sekunden danach kommen – „Stream beenden“ in der Folge,
// und der Abspann buchte rund 130 € davon nie; ebenso „🎲 Wette gewonnen! … zahlt 10 €“, „Keine Lava! … legt 25 € drauf“,
// ein erledigter Job mit dem Betrag daneben. Jetzt steht solches Geld als laterGeld in der Warteschlange: end() bucht
// es, der Zwischenstand (interim, für Neustart und Neuladen) zählt es mit.)
{
  // a) Klasse im Quelltext: Jede Spende, die später kommt (later … donate), ist laterGeld – außer, ihr Betrag steht
  //    erst mit der Zahlung fest oder sie hängt an etwas, das erst noch geschehen muss (dann steht der Grund dabei)
  const AUSNAHMEN = [/laneDonation\(\)/, /gt\.openAt = g\.t/];
  const ABZUG_AUSNAHMEN = [/KNOELLCHEN\.toast/];
  let abzuege = 0;
  const dateien = [];
  const walk = (dir) => {
    for (const e of readdirSync(new URL(dir, import.meta.url), { withFileTypes: true })) {
      if (e.isDirectory()) walk(dir + e.name + '/');
      else if (e.name.endsWith('.js')) dateien.push(dir + e.name);
    }
  };
  walk('../src/game/');
  let spaeter = 0;
  for (const f of dateien) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8');
    for (const m of text.matchAll(/\.later\(/g)) {
      // das Argument bis zur schließenden Klammer
      let tiefe = 1;
      let i = m.index + m[0].length;
      for (; i < text.length && tiefe > 0; i++) tiefe += text[i] === '(' ? 1 : text[i] === ')' ? -1 : 0;
      const arg = text.slice(m.index, i);
      const zeile = text.slice(0, m.index).split('\n').length;
      // (ebenso ein Abzug, den das Bild schon gezeigt hat – Code-Audit 11 R37-G1: das Bußgeld nach dem Blitz; die eine
      // Ausnahme: das Knöllchen, dessen Hinweis am Rand erst mit dem Abzug kommt)
      if (/\bfine\(/.test(arg)) {
        abzuege++;
        ok(ABZUG_AUSNAHMEN.some((r) => r.test(arg)), `${f.slice(3)}:${zeile}: Abzug über later statt laterGeld – endet der Stream vorher, bucht ihn niemand`);
      }
      if (!/\bdonate\(/.test(arg)) continue;
      spaeter++;
      ok(AUSNAHMEN.some((r) => r.test(arg)), `${f.slice(3)}:${zeile}: Spende über later statt laterGeld – endet der Stream vorher, bucht sie niemand`);
    }
  }
  ok(spaeter === AUSNAHMEN.length, `${spaeter} Spenden über later, erwartet die ${AUSNAHMEN.length} Ausnahmen`);
  ok(abzuege === ABZUG_AUSNAHMEN.length, `${abzuege} Abzüge über later, erwartet die ${ABZUG_AUSNAHMEN.length} Ausnahme`);

  // b) Ankunft am Ziel: die Rundenzeile, eine Sekunde später „Stream beenden“ (und vorher der Zwischenstand)
  let geprueft = 0;
  for (const seed of [1, 2, 4]) {
    const sim = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const g = sim.game;
    const gifts = [];
    const arrive = g.eco.arrive.bind(g.eco);
    g.eco.arrive = (o) => {
      const out = arrive(o);
      gifts.push(...out);
      return out;
    };
    const rechnung = () => sim.log.toast.find((x) => x.key === 'rechnung');
    while (!rechnung() && g.t < 1800 && sim.step(0.1));
    if (!rechnung()) continue;
    sim.step(1);
    // (was von den Ortsspenden beim Ende noch aussteht)
    const offen = gifts.reduce((a, v) => a + v, 0) - (g.breakdown.Ortsspenden || 0);
    const zw = g.interim();
    g.end('quit');
    const o = g.over;
    const soll = Math.round(gifts.reduce((a, v) => a + v, 0) * 100);
    const gebucht = Math.round((o.breakdown.Ortsspenden || 0) * 100);
    if (offen > 0.005) geprueft++;
    ok(gebucht === soll, `Keim ${seed}: Ortsspenden der Ankunft ${soll / 100} €, im Abspann ${gebucht / 100} € („${rechnung().text}“, beim Ende standen ${offen.toFixed(2)} € aus)`);
    ok(Math.round(zw.money * 100) === Math.round(o.money * 100), `Keim ${seed}: Zwischenstand ${zw.money} €, Abspann ${o.money} €`);
    ok(!g.queue.some((q) => q.geld), `Keim ${seed}: Nach dem Ende steht noch Geld in der Warteschlange`);
  }
  ok(geprueft >= 2, `Nur ${geprueft} Streams endeten, während Ortsspenden ausstanden (der Fall prüft nichts)`);

  // c) eine gewonnene Spontan-Wette, gleich danach „Stream beenden“
  {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
    const g = sim.game;
    sim.step(60);
    g.wetten.bet = { kind: 'haarscharf', name: 'Prüfstand', stake: 10, text: '2× haarscharf überholen' };
    g.wetten.finish('won');
    const zw = g.interim();
    g.end('quit');
    const toast = sim.log.toast.find((x) => /Wette gewonnen! Prüfstand zahlt/.test(x.text));
    ok(toast && g.over.breakdown.Wetten === 10, `Wette: „${toast && toast.text}“, im Abspann unter Wetten ${g.over.breakdown.Wetten ?? 0} €`);
    ok(Math.round(zw.money * 100) === Math.round(g.over.money * 100), `Wette: Zwischenstand ${zw.money} €, Abspann ${g.over.money} €`);
  }
  // d) Das Ende kommt aus der Warteschlange (endNach: der Abschied, dann end), und im selben Bild ist dort Geld fällig,
  //    das nach ihm an der Reihe ist (Code-Audit 11 R27-D1, 19.12.2026: Die fälligen standen schon außerhalb der Liste,
  //    end() buchte sie nicht, und sie kamen erst nach dem Abspann in die Kasse – in jedem dieser Streams 10 € zu wenig)
  for (const reason of ['stream', 'abbruch']) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 6, endless: true });
    const g = sim.game;
    sim.step(60);
    let gezahlt = 0;
    let danach = false;
    let zw;
    let ort;
    // In den 1,5 s bis zum Abschied können weitere Spenden kommen (Rüttel 3: 55,55 €). Den Zwischenstand
    // im selben Schritt wie das Ende nehmen, unmittelbar davor. Das Versprechen zählt schon jetzt.
    const vorher = g.interim();
    g.later(1.5, () => {
      zw = g.interim();
      ort = g.player.s;
      g.player.events.push({ type: 'rail' }); // noch vom Bild davor
    });
    g.endNach(reason, 'Prüfstand', 1.5);
    g.laterGeld(1.5, 10, () => {
      gezahlt++;
      g.donate('Prüfstand', 10, '', { label: 'Wetten' });
    });
    g.later(1.5, () => { danach = true; });
    ok(Math.round(g.interim().money * 100) === Math.round(vorher.money * 100) + 1000, `Ende im selben Bild (${reason}): die zugesagten 10 € fehlen`);
    sim.step(3);
    const o = g.over;
    ok(o && o.reason === reason, `Ende im selben Bild (${reason}): Der Stream endete nicht`);
    if (!o) continue;
    ok(!danach, `Ende im selben Bild (${reason}): Nach der Abrechnung lief noch ein Auftrag der Fahrt`);
    ok(!g.player.events.length, `Ende im selben Bild (${reason}): Ereignisse des vorherigen Bilds geblieben`);
    ok(g.player.s === ort, `Ende im selben Bild (${reason}): Nach der Abrechnung fuhr der Wagen noch ${g.player.s - ort} m`);
    ok(gezahlt === 1 && o.breakdown.Wetten === 10, `Ende im selben Bild (${reason}): ${gezahlt}× gezahlt, im Abspann unter Wetten ${o.breakdown.Wetten ?? 0} €`);
    ok(Math.round(o.money * 100) === Math.round(g.money * 100), `Ende im selben Bild (${reason}): Abspann ${o.money} €, Kasse danach ${Math.round(g.money * 100) / 100} €`);
    ok(Math.round(zw.money * 100) === Math.round(o.money * 100), `Ende im selben Bild (${reason}): Zwischenstand ${zw.money} €, Abspann ${o.money} €`);
  }
  // e) geblitzt, gleich danach endet der Stream – aus der Pause („Stream beenden“) oder mit dem letzten Rempler (Code-Audit
  //    11 R37-G1, 20.12.2026: Das Bußgeld kam 0,6 s nach dem Blitz über later, und der Abspann buchte es nie)
  const ohneBussgeld = (buch) => Object.entries(buch).reduce((sum, [k, v]) => k === 'Bußgeld' ? sum : sum + Math.round(v * 100), 0);
  for (const [reason, nach] of [['quit', 0], ['quit', 0.3], ['werkstatt', 0.5]]) {
    const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
    const g = sim.game;
    sim.step(60);
    const kasse = Math.round(g.money * 100);
    const gebucht = ohneBussgeld(g.breakdown);
    const vorher = Math.round(g.interim().money * 100);
    g.passCamera(true, () => {}, 120);
    // Die 100 € stehen mit dem Blitz fest. Bis zum Ende kommt auch hier mitunter Geld dazu.
    const sofort = Math.round(g.interim().money * 100);
    if (nach) sim.step(nach);
    const zw = g.interim();
    g.end(reason);
    const o = g.over;
    const k = `Blitz, ${nach} s danach Ende (${reason})`;
    ok(o.stats.photos === 1 && o.breakdown['Bußgeld'] === -100, `${k}: ${o.stats.photos} Blitz, im Abspann unter Bußgeld ${o.breakdown['Bußgeld'] ?? 0} €`);
    ok(sofort === vorher - 10000, `${k}: Zwischenstand beim Blitz ${sofort / 100} €, vor dem Blitz ${vorher / 100} €`);
    const dazu = ohneBussgeld(o.breakdown) - gebucht;
    ok(Math.round(o.money * 100) === kasse + dazu - 10000, `${k}: Abspann ${o.money} €, vor dem Blitz ${kasse / 100} €, sonstige Buchungen ${dazu / 100} €`);
    ok(Math.round(zw.money * 100) === Math.round(o.money * 100), `${k}: Zwischenstand ${zw.money} €, Abspann ${o.money} €`);
    ok(!g.queue.some((q) => q.geld), `${k}: Nach dem Ende steht noch Geld in der Warteschlange`);
  }
  console.log(`3. Geld nach dem Ende: ${dateien.length} Dateien, ${spaeter} Spenden und ${abzuege} Abzug über later (Ausnahmen mit Grund); ${geprueft} Streams endeten mit ausstehenden Ortsspenden; Ende und Zahlung im selben Bild`);
}

// --- 4. Neu VIP und ein eigenes Abo (neu oder verlängert): jeder Name höchstens einmal je Stream, Statistik und „Danke an“ gleich
// (Code-Audit 11 R47-E2, 20.12.2026: Seit R20-D2 gaben die Discord-Fans beides nur einmal, ein gewürfelter Zuschauername
// konnte es zweimal – Keim 1037, 40 min: „Neuer VIP im Live-Bereich: Erdbeerkuchen“ nach 495 und 1637 s, und der Abspann
// nannte in der Statistik „neue VIPs 40“, unter „Danke an“ „Neue VIPs · 39 VIPs“; „frikadellenfreund hat ein Abo
// abgeschlossen“ zweimal, Keim 1000. Gezählt wird, was James schreibt.)
{
  const extra = [
    { seed: 1037, driver: DRIVERS.zuegig, endless: false },
    { seed: 1000, driver: DRIVERS.mittel, endless: true, charge: true },
  ];
  const ext = [];
  for (const S of extra) {
    const sim = makeStream({ driver: S.driver, seed: S.seed, live: true, endless: S.endless, charge: !!S.charge });
    sim.step(2400);
    if (!sim.game.over) sim.game.end('quit');
    ext.push({ seed: S.seed, sim, o: sim.game.over });
  }
  let vips = 0;
  let abos = 0;
  for (const R of [...runs, ...ext]) {
    const W = `Keim ${R.seed}`;
    const namen = (re) => R.sim.log.chat.filter((m) => m.bot === 'james').map((m) => re.exec(m.text)?.[1]).filter(Boolean);
    const vip = namen(/^Neuer VIP im Live-Bereich: (.+?)(?: – | \()/);
    const abo = namen(/^(.+) hat ein Abo abgeschlossen/);
    // (… und wer ein Abo abschließt oder verlängert, tut das nur einmal – nicht beides, nicht zweimal verlängern.
    // Code-Audit 11 R48-D1, 20.12.2026: Stammgäste verlängerten bis zu achtmal in 40 Minuten, „ElsaEdith verlängert das
    // Abo – schon 5 Monate dabei!“, in allen zehn Streams der Probe; Keim 845 „zugfaelltaus“ verlängerte und schloss
    // danach ab)
    const verl = namen(/^(.+) verlängert das Abo/);
    vips += vip.length;
    abos += abo.length + verl.length;
    for (const [art, l] of [['neu VIP', vip], ['Abo abgeschlossen oder verlängert', [...abo, ...verl]]]) {
      const doppelt = [...new Set(l.filter((n, i) => l.indexOf(n) !== i))];
      ok(!doppelt.length, `${W}: ${art} mehrfach: ${doppelt.map((n) => `${n} ${l.filter((x) => x === n).length}×`).join(', ')}`);
    }
    const row = renderAbspann(R.o).rows.find(([k]) => k === 'Unterstützt · Abos · neue VIPs');
    const danke = thanksGroups(R.o.fans).find((x) => x.id === 'vips');
    const n = danke ? danke.names.length : 0;
    ok(row && row[1].endsWith(' · ' + fmtNum(n)) && R.o.stats.vips === vip.length, `${W}: Statistik „${row && row[1]}“, unter „Danke an“ ${n} neue VIPs, James meldete ${vip.length}`);
  }
  console.log(`4. Neu VIP und Abo einmal je Name: ${vips} neue VIPs und ${abos} Abos (neu und verlängert) in ${runs.length + ext.length} Streams, Statistik wie „Danke an“`);
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
