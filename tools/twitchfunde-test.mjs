// Funde aus den Twitch-Clips von skylinetvlive (Besitzer, 08.12.2026: „Magst du die schönen Funde ins Spiel einbauen?“;
// Wissensarchiv twitch/befunde/, Abschrift whisper/twc-*.txt):
// - Ein Cent mehr (data-memes.js CENT_MEHR, Clip „Zieländerung v. Bulgarien zu Bulgarien.“ vom 08.11.2025): Derselbe
//   Bieter bietet für sein Ziel noch einmal, einen Cent mehr. Geprüft: In einem Stream, der ihn hat, kommt er genau
//   einmal, James meldet ihn mit Cent, die Navi-Durchsage kommt ein zweites Mal mit demselben Ziel und dem Betrag mit
//   Cent, er ist bezahlt, die Gebote der Auktion bleiben Zehner, der Chat staunt, das Sprachstudio liest Adams Worte vor;
//   Mini Adam schreibt nicht in den Chat. Ohne live (Prüfstände) kommt er nie.
// - Der Pokal im Abspann (POKAL, ProSieben-Liveshow 26.04.2026) mit Adams Aufschrift, für die großen Streamer, die
//   geraidet haben, und für einen kleinen, den mit den meisten Gästen (data.js CREW.klein.pokal).
// - Die Bürstenfrau bleibt die Bürstenfrau (der „Bürstenmann“ der Clip-Auswertung ist dieselbe Händlerin), und nichts
//   aus dem Gerichtssaal kommt ins Spiel.
//   node tools/twitchfunde-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CENT_MEHR, POKAL, MEME_CHAT } from '../src/data-memes.js';
import { CREW, DURCHSAGEN, fmtBetrag } from '../src/data.js';
import { CENT_RULE } from '../src/game/memes.js';
import { alleTexte } from './lib/quelltexte.mjs';
import { installHud } from './lib/fakedom.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// --- die Texte ----------------------------------------------------------------------------------------------------
{
  ok(CENT_MEHR.studio.includes('Ein Cent mehr'), 'das Sprachstudio sagt Adams „Ein Cent mehr“');
  ok(CENT_MEHR.chat.length >= 4 && new Set(CENT_MEHR.chat).size === CENT_MEHR.chat.length, 'Cent mehr: genug verschiedene Chatzeilen');
  ok(POKAL.text.includes('Erfinder von IRL') && POKAL.text.includes('damit das nicht unklar ist') && POKAL.text.includes('{name}'), 'die Aufschrift des Pokals wie bei Joko und Klaas');
  ok(MEME_CHAT.some((l) => l.includes('Erfinder von IRL')), '„Ich bin der Erfinder von IRL!“ im Chat');
  const buersten = DURCHSAGEN.filter((d) => /bürst/i.test(d.text));
  ok(buersten.some((d) => d.text.includes('losgebürstet')) && buersten.some((d) => d.text.includes('Wellensittichbürsten')), 'die neuen Bürsten-Durchsagen');
  for (const d of DURCHSAGEN.filter((x) => /Erfinder von IRL|handmade|losgebürstet|Wellensittich|Weißbierglas/.test(x.text))) {
    ok(d.text.length <= 98 && d.text.split(/(?<=[.!?])\s/).every((s) => s.length <= 78), `Durchsage zu lang: ${d.text}`);
  }
  // keine Marken (Thermomix, Vorwerk aus der Bürstenliste), kein „Bürstenmann“, nichts aus dem Gerichtssaal
  const texte = alleTexte().map((t) => t.text).join('\n');
  ok(!/Thermomix|Vorwerk/i.test(texte), 'eine Marke aus der Bürstenliste');
  ok(!/Bürstenmann/.test(texte), 'Die Händlerin ist die Bürstenfrau, kein Bürstenmann');
  ok(!/Ordnungsgeld|Gerichtssaal|Richter/.test(texte), 'Etwas aus dem Gerichtssaal ist im Spiel');
}

// --- ein Stream mit dem Cent mehr -----------------------------------------------------------------------------------
// Das führende Gebot steht an drei Stellen zugleich: in der Zeile oben im HUD, im roten Balken des Mittelbildschirms
// (navi.screen) und im Hinweis der Auktion. Nach dem Cent mehr nennen alle drei denselben Betrag mit Cent (Audit 11
// R15-H1: die HUD-Zeile zeigte „Gebot 1.250 €“, Bildschirm und Hinweis „1.250,01 €“). Geprüft am echten HUD.
installHud();
const { UI } = await import('../src/ui/ui.js');
const { renderAbspann } = await import('./lib/abspann.mjs');
const cents = [];
const jetzt = [];
let overStub = null;
const gebotsZeilen = [];
// (Seeds 3, 11, 29 – und, solange in keinem davon der Cent mehr im Augenblick des Cents das höchste Gebot war, weitere
// bis Seed 60: Die Prüfung unten braucht einen solchen Stream. Code-Audit 11 R26-D1, 19.12.2026: Seit dem Merge von main
// 6077d0c laufen die Streams anders, in keinem der drei war er es mehr – „kein Stream, in dem der Cent mehr das höchste
// Gebot war“, der Prüfstand rot; in 30 Seeds ist er es in 11)
const hoechsterCent = () => jetzt.some((j) => j.cent === j.hoechstes);
const seeds = [3, 11, 29];
for (let k = 30; k <= 60; k++) seeds.push(k);
for (const seed of seeds) {
  if (seed > 29 && hoechsterCent()) break;
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
  const g = sim.game;
  const nv = g.navi;
  g.memes.centStream = true;
  // jedes Gebot der Auktion bleibt ein Zehner, auch nach dem Cent mehr
  const overbid = nv.overbid.bind(nv);
  let zehner = true;
  nv.overbid = (s, bidder, inc, target) => {
    const t = overbid(s, bidder, inc, target);
    if (nv.bid % 10 !== 0 || nv.cent !== 0) zehner = false;
    return t;
  };
  let booked = 0;
  const earn = g.earn.bind(g);
  const hud = new UI(document.createElement('div'));
  const auktion = [];
  const toast = g.ui.toast;
  g.ui.toast = (text, kind, key, ...rest) => {
    if (key === 'auktion') auktion.push(text);
    return toast(text, kind, key, ...rest);
  };
  let hoechstes = 0;
  g.earn = (amount, label, o) => {
    if (label === 'Navi-Gebote') hoechstes = Math.max(hoechstes, amount);
    const cent = label === 'Navi-Gebote' && Math.round(amount * 100) % 1000 === 1;
    if (cent) booked += amount;
    const r = earn(amount, label, o);
    if (cent) {
      // (gleich nach dem Buchen, noch im Cent mehr: Ziel und Bieter stehen, das Gebot hat seinen Cent; sein Hinweis
      // der Auktion ist der nächste)
      hud.lastHud = 0;
      hud.update(0, g);
      gebotsZeilen.push({ seed, hud: hud.naviBid.textContent, screen: nv.screen().bid, bidder: nv.bidder, auktion: ((n) => () => auktion[n])(auktion.length) });
    }
    if (cent) {
      // „Navi-Gebote · höchstes“ im Abspann zählt den Cent mit (Eigentümer, 19.12.2026, auf Audit 11 R15, Frage 2: „Ja,
      // mit Cent“): Endete der Stream jetzt, und war der Cent mehr das höchste Gebot, stünde dort „90,01 €“ wie in der
      // Liste der Bieter. Gerendert wird der echte Abspann aus game.over eines Abbilds dieses Augenblicks.
      jetzt.push({ seed, cent: amount, stats: { ...g.stats }, hoechstes });
    }
    return r;
  };
  sim.step(CENT_RULE.after + 1800);
  // … und am Ende des Streams: höchstes = das höchste gebuchte Gebot, geschrieben wie die Summen der Bieter
  g.end('quit');
  overStub = g.over;
  {
    const zeile = renderAbspann(g.over).rows.find((r) => r[0] === 'Navi-Gebote · höchstes');
    const wert = zeile && zeile[1].split(' · ')[1];
    ok(wert === fmtBetrag(hoechstes), `Seed ${seed}: Abspann „Navi-Gebote · höchstes“ ${wert}, höchstes gebuchtes Gebot ${fmtBetrag(hoechstes)}`);
  }
  const chat = sim.log.chat;
  const james = chat.filter((m) => m.bot === 'james' && /bietet \d[\d.]*,01\u00a0€/.test(m.text));
  if (!g.memes.centDone) {
    console.log(`  Seed ${seed}: kein ruhiges Gebot, das passte`);
    continue;
  }
  if (!james.length) {
    // (die Lage änderte sich, ehe er bot: ein anderes Gebot, der Zuschlag, die Ankunft)
    console.log(`  Seed ${seed}: der Cent mehr entfiel, weil sich die Runde vorher änderte`);
    continue;
  }
  ok(james.length === 1, `Seed ${seed}: ${james.length}-mal ein Cent mehr`);
  const j = james[0];
  const ort = j.text.split('neues Ziel: ')[1];
  // (dasselbe Ziel sagte das Navi schon einmal an: beim Gebot selbst oder, nach einem Bieterduell, als es zuerst dran war)
  const navi = sim.log.speak.filter((s) => s.who === 'navi' && s.text.includes('Das neue Ziel lautet ' + ort) && s.t <= j.t + 15);
  const mitCent = navi.filter((s) => s.t >= j.t - 1 && /,01\s€/.test(s.text));
  ok(mitCent.length === 1 && navi.length >= 2, `Seed ${seed}: die Navi-Durchsage kommt nicht ein zweites Mal mit dem Cent (${navi.map((s) => s.text).join(' | ')})`);
  ok(Math.abs(booked - Number(j.text.match(/bietet ([\d.]+,01)/)[1].replace(/\./g, '').replace(',', '.'))) < 1e-6, `Seed ${seed}: der Cent mehr ist nicht bezahlt (${booked})`);
  const danach = chat.filter((m) => m.t > j.t && m.t < j.t + 8 && !m.bot);
  const staunt = danach.filter((m) => CENT_MEHR.chat.some((l) => l.replace(/\{ort\}/g, ort) === m.text));
  ok(staunt.length >= 2 && new Set(staunt.map((m) => m.text)).size === staunt.length, `Seed ${seed}: Der Chat staunt nicht (${staunt.length})`);
  const studio = sim.log.speak.find((s) => s.who === 'studio' && s.text === CENT_MEHR.studio && s.t > j.t);
  ok(!!studio, `Seed ${seed}: Das Sprachstudio liest Adams Worte nicht vor`);
  ok(zehner, `Seed ${seed}: ein Gebot der Auktion ist kein Zehner mehr`);
  const selbst = chat.filter((m) => m.name === 'Mini Adam' || m.badge === 'STREAMER');
  ok(!selbst.length, `Seed ${seed}: Mini Adam schreibt in den Chat`);
  cents.push(`Seed ${seed} nach ${Math.round(j.t)} s: „${j.text}“ → ${staunt.map((m) => '„' + m.text + '“').join(', ')}`);
}
ok(cents.length >= 1, 'in keinem Stream kam der Cent mehr');
ok(gebotsZeilen.length >= 1, 'kein Cent mehr am echten HUD geprüft');
// Im Augenblick des Cents ist er das höchste Gebot, wenn vorher keines darüber lag: Dann steht er so in der Statistik
// (stats.topBid zählte nur navi.bid, die Zehner der Auktion: „höchstes 90 €“ über „90,01 €“ in der Bieterliste)
ok(hoechsterCent(), 'kein Stream, in dem der Cent mehr das höchste Gebot war');
for (const j of jetzt) {
  ok(j.stats.topBid === j.hoechstes, `Seed ${j.seed}: stats.topBid ${j.stats.topBid} nach dem Cent mehr, höchstes gebuchtes Gebot ${j.hoechstes}`);
  const zeile = renderAbspann({ ...overStub, stats: j.stats }).rows.find((r) => r[0] === 'Navi-Gebote · höchstes');
  ok(zeile && zeile[1].endsWith(' · ' + fmtBetrag(j.hoechstes)) && (j.cent !== j.hoechstes || /,01\u00a0€$/.test(zeile[1])), `Seed ${j.seed}: Abspann „${zeile && zeile[1]}“ nach dem Cent mehr zu ${fmtBetrag(j.cent)}`);
}
for (const z of gebotsZeilen) {
  ok(/,01\u00a0€$/.test(z.screen), `Seed ${z.seed}: Der Mittelbildschirm nennt das Gebot ohne Cent (${z.screen})`);
  ok(z.hud.endsWith(`Gebot ${z.screen} von ${z.bidder}`), `Seed ${z.seed}: HUD-Zeile „${z.hud}“, Mittelbildschirm „${z.screen}“`);
  ok((z.auktion() || '').includes(z.screen), `Seed ${z.seed}: Hinweis der Auktion „${z.auktion()}“, Mittelbildschirm „${z.screen}“`);
}
for (const c of cents) console.log('  ' + c);

// --- der Pokal im Abspann: für die großen, die geraidet haben, und für den kleinen mit den meisten Gästen ------------
{
  const { renderAbspann, overAus } = await import('./lib/abspann.mjs');
  const { pokal } = CREW.klein;
  const grosse = [['König Knolli', 41_200], ['Scarbex', 28_000]];
  for (const [was, raids, soll] of [
    ['zwei große, drei kleine', [...grosse, ['SockenSusiTV', pokal + 31], ['OnkelPommesTV', pokal + 4], ['TanteKrokoTV', 12]], ['König Knolli', 'Scarbex', 'SockenSusiTV']],
    ['zwei kleine, beide mit genau genug Gästen', [['SockenSusiTV', pokal], ['OnkelPommesTV', pokal]], ['SockenSusiTV']],
    ['dem kleinen fehlt ein Gast', [...grosse, ['SockenSusiTV', pokal - 1]], ['König Knolli', 'Scarbex']],
    ['kein Raid', [], []],
  ]) {
    const over = await overAus({ secs: 60 });
    over.fans.raids = raids.map(([name, sum]) => ({ name, n: 1, sum }));
    const { text } = renderAbspann(over);
    const hat = raids.map(([name]) => name).filter((name) => text.includes(`${name}: für erfolgreichen und netten Auftritt beim Erfinder von IRL (Mini Adam, damit das nicht unklar ist)`));
    ok(hat.join() === soll.join() && text.split('Erfinder von IRL').length - 1 === soll.length, `Pokal im Abspann, ${was}: ${hat.join(', ') || 'keiner'} statt ${soll.join(', ') || 'keiner'}`);
  }
}

// --- ohne live (Prüfstände) nie --------------------------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
  sim.game.memes.centStream = true;
  sim.step(CENT_RULE.after + 900);
  ok(!sim.game.memes.centDone && !sim.log.chat.some((m) => m.bot === 'james' && /bietet .*,01\u00a0€/.test(m.text)), 'Der Cent mehr kam in einem Prüfstand (ohne live)');
}

// --- etwa jeder dritte Stream ----------------------------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 1 });
  const m = sim.game.memes;
  let n = 0;
  const N = 3000;
  for (let s = 1; s <= N; s++) {
    m.reset(s);
    if (m.centStream) n++;
  }
  ok(Math.abs(n / N - CENT_RULE.chance) < 0.04, `Cent mehr in ${n} von ${N} Streams`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
