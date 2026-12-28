// Die großen Streamer (src/game/grosse.js): König Knolli raidet, BontanaBack bietet groß, Scarbex kann beides (der
// Eigentümer, 22.12.2026: „Füge bitte Scarbex als großen Streamer hinzu. Er soll wie König Knolli oder BontanaBack
// agieren können.“). Geprüft:
// 1. Wer dran ist: Raids und Großgebote im Wechsel, beides beginnt nie beim Selben, und wer anfängt, wechselt von Stream
//    zu Stream – ohne einen Wurf aus Math.random.
// 2. Die Texte: Jeder hat alle seine Zeilen, niemand schreibt von sich selbst in der dritten Person, und keine Zeile des
//    einen nennt den anderen oder trägt sein Zeichen.
// 3. Im Stream, mit beiden Anfängen: je zwei Raids und vier ganze Großgebote. Ansage, Rand, Gruß und Partypeople gehören
//    zu dem, der dran ist, sein Jubel und der Dank danach auch (nie von ihm selbst), die Stichworte knolli und scarbex
//    gelten nur bei seinem Raid, die Memes dazu kommen nur dann. Ein Auftritt, den der Zuschlag vor dem ersten Gebot
//    beendet, nimmt niemandem den Platz. Der Abspann nennt beide mit ihren Gästen und Geboten.
// 4. Der Wunschbrunnen: Einen Raid bringt der, von dem er gewünscht war; ist inzwischen jemand anderes dran, regnet es
//    Geld.
// 5. Der Hausmeister der Großfamilie (game/lafamila.js): In seinem Auftritt ist der Chat knapp drei Sekunden weg. Raid,
//    Wunsch und Großgebot warten, bis er fertig ist, auch mitten im Auftritt eines Großbieters, und kommen gleich danach.
// (Wie oft sie kommen und dass es im gewöhnlichen Stream so läuft: tools/geld-test.mjs)
//   node tools/grosse-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { renderAbspann } from './lib/abspann.mjs';
import { Grosse, RAIDER, GROSSBIETER } from '../src/game/grosse.js';
import { FACTS, untag } from '../src/game/game.js';
import { AUKTION } from '../src/game/parts/ziel.js';
import { TAKT } from '../src/game/navi.js';
import { BONTANA } from '../src/game/economy.js';
import { WUENSCHE, WUNSCH } from '../src/game/rubriken.js';
import { CHAT, CREW, CREW_LINES, fillTemplate } from '../src/data.js';
import { MEME_CHAT } from '../src/data-memes.js';
import { fmtNum, mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const KNOLLI = CREW.knolli;
const SCARBEX = CREW.scarbex;
const BONTANABACK = BONTANA.name;
const namen = (list) => list.map((w) => w.name).join(', ');

// --- 1. wer dran ist ------------------------------------------------------------------------------------------------
{
  const echt = Math.random;
  let wuerfe = 0;
  Math.random = () => {
    wuerfe++;
    return echt();
  };
  const reihe = (n) => {
    const g = new Grosse();
    g.reset(n);
    const vier = [0, 1, 2, 3];
    return [RAIDER.map(() => g.raidet()), vier.map(() => g.bieter(true))].map(namen).join(' / ');
  };
  const gerade = `${KNOLLI}, ${SCARBEX} / ${SCARBEX}, ${BONTANABACK}, ${SCARBEX}, ${BONTANABACK}`;
  const ungerade = `${SCARBEX}, ${KNOLLI} / ${BONTANABACK}, ${SCARBEX}, ${BONTANABACK}, ${SCARBEX}`;
  for (const [n, soll] of [[0, gerade], [1, ungerade], [2, gerade], [7, ungerade], [1e6 + 1, ungerade], [undefined, gerade], [null, gerade], [NaN, gerade], [Infinity, gerade]]) {
    ok(reihe(n) === soll, `nach ${n} Streams: Raids / Großgebote ${reihe(n)} statt ${soll}`);
  }
  // der Nächste steht fest, bevor er kommt; wer bietet, bleibt es bis zum nächsten Auftritt
  const g = new Grosse();
  const erster = g.raider;
  ok(g.raidVon === null && g.bietet === null && g.raider === erster, 'vor dem ersten Raid und dem ersten Gebot war schon jemand da, oder Nachsehen verschiebt den Nächsten');
  ok(g.raidet() === erster && g.raidVon === erster && g.raider !== erster, 'der angekündigte Raid kommt von jemand anderem, oder danach ist derselbe noch einmal dran');
  const letzter = g.raidet();
  ok(letzter && letzter !== erster && !g.raider && !g.raidet() && g.raidVon === letzter, 'Ein Großer raidet zweimal oder der letzte Absender geht verloren');
  const b = g.bieter(true);
  ok(g.bieter() === b && g.bieter(false) === b && g.bieter(true) !== b, 'der Großbieter wechselt mitten im Auftritt oder bleibt beim nächsten derselbe');
  g.reset(0);
  ok(g.raidVon === null && g.bietet === null && g.raider === erster, 'ein neuer Stream beginnt nicht von vorn');
  Math.random = echt;
  ok(wuerfe === 0, `wer dran ist, zieht ${wuerfe}× aus Math.random`);
}

// --- 2. die Texte ---------------------------------------------------------------------------------------------------
{
  const ZEICHEN = Object.fromEntries(RAIDER.map((w) => [w.name, w.zeichen]));
  // woran man einen Namen in einer Zeile erkennt (BontanaBack heißt im Chat auch Bontana, König Knolli auch Knolli)
  // (das „Knolli-Land“, aus dem er grüßt, ist ein Ort)
  const RUF = { [KNOLLI]: /(?:Knolli|König)(?!-Land)/i, [BONTANABACK]: /Bontana/i, [SCARBEX]: /Scarbex/i };
  const memes = (id) => MEME_CHAT.filter((l) => l.startsWith(`[${id}]`)).map(untag);
  const prueft = (w, toepfe, selbst) => {
    for (const [topf, n] of Object.entries(toepfe)) {
      const zeilen = w[topf];
      ok(Array.isArray(zeilen) && new Set(zeilen).size === zeilen.length && zeilen.length >= n && zeilen.every((l) => l.trim()), `${w.name}, ${topf}: ${zeilen?.length} Zeilen (mindestens ${n} verschiedene)`);
      for (const l of zeilen || []) {
        for (const [name, re] of Object.entries(RUF)) if (name !== w.name) ok(!re.test(l), `${w.name}, ${topf}: „${l}“ nennt ${name}`);
        for (const [name, z] of Object.entries(ZEICHEN)) if (name !== w.name) ok(!l.includes(z), `${w.name}, ${topf}: „${l}“ trägt das Zeichen von ${name}`);
        if (selbst.includes(topf)) ok(!RUF[w.name].test(l), `${w.name} schreibt selbst „${l}“`);
        ok(!/[{}]/.test(l), `${w.name}, ${topf}: Platzhalter in „${l}“`);
      }
    }
  };
  // (raid nimmt vier Zeilen seiner Partypeople; hallo, selbst und schluss schreibt er selbst, jubel auch)
  for (const w of RAIDER) {
    prueft({ ...w, memes: memes(w.id) }, { hallo: 3, leute: 6, jubel: 3, danke: 3, memes: 3 }, ['hallo', 'jubel']);
    ok(w.name.includes(w.kurz) && RUF[w.name].test(w.kurz), `${w.name} heißt im Chat ${w.kurz}`);
    ok(typeof FACTS[w.id] === 'function', `kein Stichwort ${w.id}`);
  }
  for (const w of GROSSBIETER) prueft(w, { rein: 8, selbst: 3, konter: 5, schluss: 2, ende: 6 }, ['selbst', 'schluss']);
  ok(new Set(RAIDER.map((w) => w.zeichen)).size === RAIDER.length, 'zwei raiden mit demselben Zeichen');
}

// --- 3. im Stream ---------------------------------------------------------------------------------------------------
/** Fährt weiter, bis cond gilt (höchstens secs Sekunden). */
const bis = (sim, cond, secs, dt = sim.DT) => {
  for (let t = 0; t < secs && !cond(); t += dt) if (!sim.step(dt)) break;
  return !!cond();
};
const aus = (pool) => {
  const s = new Set(pool.map(untag));
  return (m) => s.has(m.text);
};
/**
 * Woran man jemanden erkennt: seine Zeilen aus toepfe, die in keinem anderen Topf stehen („Mutig!“ ruft der Chat auch
 * nach einem knappen Überholen).
 */
const TOEPFE = [];
const sammle = (o) => {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o) && o.every((l) => typeof l === 'string')) TOEPFE.push(new Set(o));
  else Object.values(o).forEach(sammle);
};
[CHAT, CREW_LINES, MEME_CHAT].forEach(sammle);
const kennzeichen = (...toepfe) => aus(toepfe.flat().filter((l) => TOEPFE.filter((s) => s.has(l)).length === 1));
const zeit = { raid: 0, gebot: 0 };

for (const erster of [0, 1]) {
  const neuerStream = () => {
    const s = makeStream({ driver: DRIVERS.zuegig, seed: 21 + erster, endless: true });
    s.game.grosse.reset(erster);
    s.game.crewT.raid = 1e6;
    return s;
  };
  const sim = neuerStream();
  const { game: g, log } = sim;
  const nv = g.navi;
  const W = `Stream ${erster + 1}`;
  ok(!FACTS.raid(g) && !RAIDER.some((w) => FACTS[w.id](g)), `${W}: Raid-Stichwort vor dem ersten Raid`);
  // (wer gerade raidet, zu jeder Zeile des Chats)
  const wann = new WeakMap();
  const chat = g.ui.chat;
  g.ui.chat = (m) => {
    chat(m);
    wann.set(log.chat[log.chat.length - 1], { raid: g.t - g.raidT < 90 ? g.grosse.raidVon?.id : null });
  };
  // (wessen Memes ein Raid anstößt)
  const angestossen = [];
  const memesRaid = g.memes.raid.bind(g.memes);
  g.memes.raid = (id) => {
    angestossen.push(id);
    memesRaid(id);
  };
  // (von selbst jubelt hier keiner: Seine Uhr stellt der Prüfstand)
  const still = () => RAIDER.forEach((w) => (g.crewT[w.id] = 1e6));
  const gaeste = Object.fromEntries(RAIDER.map((w) => [w.name, { n: 0, sum: 0 }]));

  // die Raids
  for (let k = 0; k < RAIDER.length; k++) {
    const wer = RAIDER[(erster + k) % 2];
    const andere = RAIDER.filter((w) => w !== wer);
    const V = `${W}, Raid ${k + 1} (${wer.name})`;
    // (ihre Uhren stehen im Funkloch: updateCrew)
    ok(bis(sim, () => !(g.funkloch > 0) && !g.tv && !g.charging, 600), `${V}: kein ruhiger Augenblick`);
    const c0 = log.chat.length;
    const t0 = log.toast.length;
    const vorher = g.raidT;
    still();
    g.crewT.raid = 0;
    ok(bis(sim, () => g.raidT !== vorher, 60), `${V}: kein Raid`);
    const uhr = g.crewT[wer.id];
    ok(uhr > CREW.knolliEvery[0] * 60 - 1 && uhr <= CREW.knolliEvery[1] * 60, `${V}: Sein Jubel kommt in ${Math.round(uhr)} s`);
    ok(FACTS.raid(g) && FACTS[wer.id](g) && !andere.some((w) => FACTS[w.id](g)), `${V}: falsches Stichwort`);
    ok(angestossen.splice(0).join() === wer.id, `${V}: Die Memes gehören nicht zu ihm`);
    sim.step(9);
    const neu = log.chat.slice(c0);
    const rand = log.toast.slice(t0).filter((m) => m.key === 'raid');
    const n = Number((/\+([\d.]+) Zuschauer$/.exec(rand[0]?.text || '') || [])[1]?.replace('.', ''));
    ok(rand.length === 1 && rand[0].text === `${wer.zeichen} Raid von ${wer.name}: +${fmtNum(n)} Zuschauer`, `${V}: am Rand „${rand.map((m) => m.text).join(' | ')}“`);
    const ansage = neu.filter((m) => m.bot === 'nora' && m.text.startsWith('Raid!'));
    ok(ansage.length === 1 && ansage[0].text === fillTemplate(CREW_LINES.raid, { name: wer.name, n: fmtNum(n) }), `${V}: Nora sagt „${ansage.map((m) => m.text).join(' | ')}“`);
    const gruss = neu.filter(aus(wer.hallo));
    ok(gruss.length === 1 && gruss[0].name === wer.name, `${V}: Gruß ${gruss.map((m) => `${m.name}: ${m.text}`).join(' | ')}`);
    ok(neu.filter(aus(wer.leute)).length === 4, `${V}: ${neu.filter(aus(wer.leute)).length} Zeilen seiner Partypeople statt 4`);
    for (const w of andere) {
      const seine = kennzeichen(w.hallo, w.leute, w.jubel, w.danke);
      const fremd = neu.filter((m) => m.name === w.name || seine(m));
      ok(!fremd.length, `${V}: Dabei schreibt der Chat von ${w.name}: ${fremd.map((m) => `${m.name}: ${m.text}`).join(' | ')}`);
    }
    gaeste[wer.name].n++;
    gaeste[wer.name].sum += n;
    // sein Jubel danach: beide Arten zu spenden und beide Arten von Zeilen, bis jede einmal kam
    const kam = { jubelt: 0, spendet: 0, jubel: 0, dank: 0 };
    for (let j = 0; j < 60 && !Object.values(kam).every((x) => x > 0); j++) {
      if (!bis(sim, () => !(g.funkloch > 0), 60)) break;
      const c1 = log.chat.length;
      g.crewT[wer.id] = 0;
      sim.step(1.6);
      const da = log.chat.slice(c1);
      const james = da.filter((m) => m.bot === 'james' && m.text.startsWith(wer.name + ' ') && !m.text.includes(' bietet '));
      const jubelt = james.filter((m) => new RegExp(` jubelt mit \\d+,00\\s€! ${wer.zeichen}$`, 'u').test(m.text)).length;
      const spendet = james.filter((m) => /hat \d+,00\s€ gespendet!$/.test(m.text)).length;
      if (jubelt + spendet !== 1 || james.length !== 1) ok(false, `${V}: James meldet „${james.map((m) => m.text).join(' | ')}“`);
      const zeilen = da.filter(aus([...wer.jubel, ...wer.danke]));
      const dank = zeilen.filter(aus(wer.danke));
      if (zeilen.length !== 1) ok(false, `${V}: nach seiner Spende ${zeilen.length} Zeilen (${zeilen.map((m) => m.text).join(' | ')})`);
      if (dank.some((m) => m.name === wer.name)) ok(false, `${V}: Er dankt sich selbst: „${dank[0].text}“`);
      kam.jubelt += jubelt;
      kam.spendet += spendet;
      kam.dank += dank.length;
      kam.jubel += zeilen.length - dank.length;
    }
    ok(Object.values(kam).every((x) => x > 0), `${V}: Jubel und Dank ${JSON.stringify(kam)}`);
    // die Memes zum Raid: jede Zeile einmal je Stream
    {
      const pool = MEME_CHAT.filter((l) => l.startsWith(`[${wer.id}]`));
      const offen = () => pool.filter((l) => !g.memes.used.has(l));
      for (let j = 0; j < 60 && offen().length; j++) {
        g.raidT = g.t;
        memesRaid(wer.id);
        sim.step(6.2);
      }
      ok(!offen().length, `${V}: ${offen().length} von ${pool.length} Memes kamen nie`);
    }
    g.raidT = g.t - 89;
    ok(FACTS.raid(g) && FACTS[wer.id](g), `${V}: Das Stichwort gilt keine 89 s`);
    g.raidT = g.t - 91;
    ok(!FACTS.raid(g) && !FACTS[wer.id](g), `${V}: Das Stichwort gilt nach anderthalb Minuten noch`);
    zeit.raid++;
  }
  {
    const vorher = g.raidT;
    const letzter = g.grosse.raidVon;
    const zuschauer = g.viewers;
    const t0 = log.toast.length;
    ok(g.crewT.raid === Infinity, `${W}: Der Timer läuft nach dem letzten großen Raid weiter`);
    g.raid();
    ok(g.viewers === zuschauer && g.raidT === vorher && g.grosse.raidVon === letzter, `${W}: Ein weiterer Aufruf ändert Zuschauerzahl oder Absender`);
    g.crewT.raid = 0;
    ok(!g.raidWish(), `${W}: Der Wunschbrunnen bietet einen zweiten Raid desselben Kanals an`);
    ok(bis(sim, () => g.crewT.raid === Infinity, 60), `${W}: Der veraltete Timer bleibt aktiv`);
    ok(!log.toast.slice(t0).some((m) => m.key === 'raid') && g.raidT === vorher && !angestossen.length, `${W}: Ein großer Kanal raidet erneut`);
  }
  // jedes Meme zu einem Raid kam, während der Richtige raidete
  for (const w of RAIDER) {
    const gesagt = log.chat.filter(aus(MEME_CHAT.filter((l) => l.startsWith(`[${w.id}]`))));
    const falsch = gesagt.filter((m) => wann.get(m).raid !== w.id);
    ok(gesagt.length >= 3 && !falsch.length, `${W}: ${falsch.length} von ${gesagt.length} Memes zu ${w.name} ohne seinen Raid (${falsch.map((m) => m.text).join(' | ')})`);
  }

  // die Großgebote: Auftritt für Auftritt, bis jeder zwei ganze hatte (ein Auftritt endet auch am Zuschlag)
  const ganz = Object.fromEntries(GROSSBIETER.map((w) => [w.name, []]));
  // (luft: Der Zuschlag und die nächste Folge sollen noch eineinhalb Minuten auf sich warten lassen)
  const stelle = (luft = false) => {
    const weit = () => !luft || (nv.km > 6 * AUKTION.lock && g.taktRest() > TAKT.schluss + 90 && g.folgeIn() > 90);
    const da = bis(sim, () => g.auction.phase === 'offen' && !g.roundNew && nv.target && !nv.stopping && !g.tv && !g.charging && !(g.funkloch > 0) && !nv.crossingLocked && weit(), 1800, 0.5);
    nv.opening = false;
    const B = g.eco.bids;
    B.chaos = B.duel = 0;
    B.bontana = BONTANA.bids[0] - 1;
    B.bontanaK = 1;
    g.duel = null;
    g.bidPlan = { kind: 'bontana', first: true, delay: 0, increment: BONTANA.first[0] };
    return da;
  };
  // einer, den der Zuschlag beendet, bevor sein erstes Gebot fällt
  const dran = g.grosse.bietN;
  ok(stelle(), `${W}: keine offene Runde`);
  g.T.bid = 99;
  g.zuschlag();
  ok(g.auction.phase === 'fest' && g.grosse.bietN === dran && g.grosse.bietet === null, `${W}: Ein Auftritt ohne erstes Gebot zählt mit`);
  for (let k = 0; k < 16 && !Object.values(ganz).every((x) => x.length >= 2); k++) {
    const wer = GROSSBIETER[(1 - erster + k) % 2];
    const andere = GROSSBIETER.find((w) => w !== wer);
    const V = `${W}, Großgebot ${k + 1} (${wer.name})`;
    if (!stelle()) {
      ok(false, `${V}: keine offene Runde`);
      break;
    }
    const c0 = log.chat.length;
    const t0 = log.toast.length;
    still();
    g.T.bid = 99;
    g.changeNavi();
    const erstes = nv.bidder;
    ok(erstes === wer.name && g.grosse.bietet === wer, `${V}: Es bietet ${erstes}`);
    const rand = () => log.toast.slice(t0).filter((m) => m.key === 'bontana');
    bis(sim, () => rand().length >= 2 || g.auction.phase !== 'offen', 30);
    sim.step(4.5);
    const neu = log.chat.slice(c0);
    ok(new RegExp(`^🔥 ${wer.name} steigt ein: [\\d.]+\\s€!$`, 'u').test(rand()[0]?.text), `${V}: am Rand „${rand()[0]?.text}“`);
    const selbst = neu.filter((m) => m.name === wer.name && aus(wer.selbst)(m)).length;
    ok(selbst === 1, `${V}: ${selbst} Grüße von ihm`);
    ok(neu.filter(aus(wer.rein)).length >= 3, `${V}: Der Chat bleibt ruhig`);
    const seine = kennzeichen(andere.rein, andere.selbst, andere.konter, andere.schluss, andere.ende);
    const fremd = neu.filter((m) => m.name === andere.name || seine(m));
    ok(!fremd.length, `${V}: Dabei schreibt der Chat zu ${andere.name}: ${fremd.map((m) => `${m.name}: ${m.text}`).join(' | ')}`);
    if (rand().length < 2) continue;
    ok(new RegExp(`^🔥 ${wer.name} ESKALIERT: [\\d.]+\\s€ für .+!$`, 'u').test(rand()[1].text), `${V}: am Rand „${rand()[1].text}“`);
    const gebote = neu.filter((m) => m.bot === 'james' && m.text.includes(' bietet ')).slice(0, BONTANA.bids[0]).map((m) => m.text.startsWith(wer.name + ' '));
    ok(gebote.join() === 'true,false,true', `${V}: Er bietet nicht im Wechsel (${gebote.join()})`);
    const schluss = neu.filter((m) => m.name === wer.name && aus(wer.schluss)(m));
    ok(schluss.length === 1, `${V}: ${schluss.length} Schlussworte`);
    ok(neu.filter(aus(wer.ende)).length >= 3, `${V}: Nach dem letzten Gebot bleibt der Chat ruhig`);
    ganz[wer.name].push(schluss[0]?.text);
    zeit.gebot++;
  }
  for (const [name, worte] of Object.entries(ganz)) ok(worte.length >= 2 && worte[0] !== worte[1], `${W}: ${name} mit ${worte.length} ganzen Auftritten, Schlussworte ${worte.join(' | ')}`);

  // --- der Hausmeister der Großfamilie -------------------------------------------------------------------------------
  // (sein Auftritt ist hier gestellt: gags.famila.laeuft gilt bis redet; ob er selbst so lange dauert, prüft lafamila-test)
  // (und in der nächsten Dreiviertelminute kommt keine Folge und kein Funkloch: Darauf wartet im Spiel alles, was hier
  // gleich nach dem Auftritt kommen soll. Rüttel-Probe, 23.12.2026: Mit den Verschiebungen 403 und 415 fuhr der Wagen in
  // diesen 27 Sekunden am Brunnen vor, und der gewünschte Raid kam richtig erst nach der Folge)
  const auftritt = (sim, V, was, los, da) => {
    const g = sim.game;
    ok(bis(sim, () => !g.tv && !g.charging && !g.automat && !(g.funkloch > 0) && g.folgeIn() > 45, 600), `${V}: kein ruhiger Augenblick`);
    g.T.funkloch = Math.max(g.T.funkloch, 45);
    g.gags.famila.redet = g.t + 12;
    los();
    ok(!bis(sim, da, 11.8) && g.gags.famila.laeuft, `${V}: ${was} kommt mitten im Auftritt`);
    ok(bis(sim, da, 15), `${V}: ${was} kommt danach nicht`);
    g.gags.famila.redet = 0;
  };
  {
    const V = `${W}, Großfamilie`;
    // das Großgebot, sein erstes und eins mittendrin (ohne eine Abstimmung über einen Zwischenstopp: Sie hielte es auf;
    // und ohne den Zuschlag an der Ausfahrt zum Ziel: Er beendet das Rennen richtig, und mit der Verschiebung 1712 nahm
    // der Wagen sie genau zwischen den beiden Geboten)
    g.zwischenTick = () => {};
    g.abfahrtGenommen = () => false;
    ok(stelle(true), `${V}: keine offene Runde`);
    still();
    const n = g.grosse.bietN;
    auftritt(sim, V, 'der Großbieter', () => (g.T.bid = 0), () => g.grosse.bietN !== n);
    ok(g.auction.phase === 'offen' && g.bidPlan.kind === 'bontana' && !g.bidPlan.first, `${V}: Sein Auftritt geht nicht weiter`);
    const bid = nv.bid;
    auftritt(sim, V, 'das Gegengebot', () => (g.T.bid = 0), () => nv.bid !== bid);
  }

  // der Abspann: beide mit ihren Raids und Gästen, der Pokal für beide, die Großbieter unter den Geboten
  g.end('quit');
  const { text } = renderAbspann(g.over);
  for (const { name } of RAIDER) {
    const e = g.over.fans.raids.find((x) => x.name === name);
    ok(e && e.n === gaeste[name].n && e.sum === gaeste[name].sum, `${W}, Abspann: ${name} mit ${JSON.stringify(e)} statt ${JSON.stringify(gaeste[name])}`);
    ok(text.includes(`${name}: für erfolgreichen und netten Auftritt`), `${W}, Abspann: kein Pokal für ${name}`);
  }
  ok(text.includes(`${KNOLLI} und ${SCARBEX}`), `${W}, Abspann: Raid-Kommando ohne die beiden`);
  for (const { name } of GROSSBIETER) ok(g.over.fans.bidders.some((x) => x.name === name && x.sum >= BONTANA.floor), `${W}, Abspann: ${name} fehlt unter den Bietenden`);

  // --- der Wunschbrunnen -----------------------------------------------------------------------------------------
  // (gewünscht wird immer, wer als Nächster dran ist, ziel.js wunschStart: Den Ersten holt der Wunsch, der Zweite kommt von
  // selbst, bevor der Wunsch fällig ist, R78-A10. Danach kann sich keinen Raid mehr jemand wünschen)
  {
    const sim = neuerStream();
    const { game: g, log } = sim;
    for (const [k, selbst] of [false, true].entries()) {
      const gast = g.grosse.raider;
      const V = `${W}, Wunsch ${k + 1} (${gast.name}${selbst ? ', er kommt von selbst' : ''})`;
      // (ein Raid auf Wunsch kommt nie vor dem frühesten ersten eines Streams, Game.raidWish)
      ok(bis(sim, () => g.t >= CREW.raid.first[0] * 60 && !g.tv && !g.charging && !g.automat && !(g.funkloch > 0) && !g.wunschOffen, 900), `${V}: kein ruhiger Augenblick`);
      g.raidT = -1e9;
      g.crewT.raid = WUNSCH.raidSoon - 60;
      ok(g.raidWish(), `${V}: Angebot am Wunschbrunnen passt nicht zu den verbleibenden Kanälen`);
      const t0 = log.toast.length;
      const c0 = log.chat.length;
      g.wunschOffen = { kind: 'raid', gast, name: 'Testerin', ok: !selbst, ort: 'Fulda', rng: mulberry32(7 + k), at: g.t + (selbst ? 60 : 0) };
      if (selbst) g.crewT.raid = 0;
      sim.step(8);
      const rand = log.toast.slice(t0).filter((m) => m.key === 'wunsch' || m.key === 'raid').map((m) => m.text);
      const geld = log.chat.slice(c0).filter((m) => m.bot === 'james' && m.text.startsWith('Testerin') && m.text.includes('Wunschbrunnen')).length;
      const [wunsch, raid] = selbst ? [rand[1], rand[0]] : rand;
      ok(rand.length === 2 && wunsch === `⛲ Wunsch erfüllt: ein Raid von ${gast.name}` && raid.startsWith(`${gast.zeichen} Raid von ${gast.name}: `) && !geld, `${V}: ${rand.join(' | ')}, Geldregen ${geld}×`);
      const zeilen = WUENSCHE.raid.erfuellt.map((l) => l.replace('{ruf}', gast.kurz).replace('{zeichen}', gast.zeichen));
      ok(log.chat.slice(c0).filter(aus(zeilen)).length === 1, `${V}: Der Chat jubelt nicht über ihn`);
      const e = g.fans.raids[gast.name];
      const n = Number((/\+([\d.]+)/.exec(raid || '') || [0, '0'])[1].replace('.', ''));
      ok(e?.n === 1 && e.sum === n, `${V}: Raid beim Wunschbrunnen falsch gezählt`);
    }
    g.raidT = -1e9;
    g.crewT.raid = WUNSCH.raidSoon - 60;
    ok(!g.raidWish(), `${W}: Beide haben geraidet, und am Wunschbrunnen darf man sich noch einen Raid wünschen`);
  }

  {
    const sim = neuerStream();
    const { game: g, log } = sim;
    ok(bis(sim, () => g.t >= CREW.raid.first[0] * 60, 900, 1), `${W}: kein Zeitpunkt für einen Raid`);
    const V = `${W}, Großfamilie`;
    // der Raid
    let vorher = g.raidT;
    const zaehlt = () => {
      const e = g.fans.raids[g.grosse.raidVon.name];
      const n = Number((/\+([\d.]+)/.exec(log.toast.filter((m) => m.key === 'raid').pop()?.text || '') || [0, '0'])[1].replace('.', ''));
      ok(e?.n === 1 && e.sum === n, `${V}: Raid nach dem Auftritt falsch gezählt`);
    };
    auftritt(sim, V, 'der Raid', () => (g.crewT.raid = 0), () => g.raidT !== vorher);
    zaehlt();
    // der Raid vom Wunschbrunnen: Der Hinweis am Rand wartet mit
    sim.step(8);
    vorher = g.raidT = -1e9;
    const t0 = log.toast.length;
    auftritt(sim, V, 'der gewünschte Raid', () => {
      g.crewT.raid = WUNSCH.raidSoon - 60;
      g.wunschOffen = { kind: 'raid', gast: g.grosse.raider, name: 'Testerin', ok: true, ort: 'Fulda', rng: mulberry32(3), at: g.t };
    }, () => log.toast.slice(t0).some((m) => m.key === 'wunsch' || m.key === 'raid'));
    ok(bis(sim, () => g.raidT !== vorher, 2), `${V}: Auf den Wunsch folgt kein Raid`);
    zaehlt();
  }
}

// --- 4. Vom Zuschauerrekord spricht das Sprachstudio nach einem Raid nur, wenn es einer ist --------------------------
// (Code-Audit 11 R78-A11, 24.12.2026: „Der Zuschauerrekord beflügelt sie.“ sagte es 22 Sekunden nach König Knollis Raid.
// Jeder große Raid trug den Anlass, auch der zweite des Streams, und auch wenn die Bestmarke viel höher lag)
{
  const zahl = { rekord: 0, keiner: 0 };
  for (const best of [undefined, 25000, 120000])
    for (const erster of [0, 1]) {
      const sim = makeStream({ driver: DRIVERS.zuegig, seed: 31 + erster, endless: true });
      const { game: g } = sim;
      g.grosse.reset(erster);
      g.crewT.raid = 1e6;
      if (best) g.save.best.viewers = best;
      for (let k = 0; k < RAIDER.length; k++) {
        const V = `Bestmarke ${best ?? 'keine'}, Raid ${k + 1} (${g.grosse.raider.name})`;
        const ab = 60 * (k + 1);
        ok(bis(sim, () => g.t >= ab && !(g.funkloch > 0) && !g.tv && !g.charging, 600), `${V}: kein ruhiger Augenblick`);
        const marke = Math.max(500, best ?? 0, g.peakViewers);
        const laune = g.eco.peek().mood;
        const vorher = g.raidT;
        g.eco.causes.up = {};
        g.crewT.raid = 0;
        ok(bis(sim, () => g.raidT !== vorher, 10), `${V}: kein Raid`);
        const wahr = g.viewers > marke;
        const nennt = g.eco.why('up', null, (x) => x === 'rekord') === 'rekord';
        zahl[wahr ? 'rekord' : 'keiner']++;
        ok(nennt === wahr, `${V}: ${Math.round(g.viewers)} Zuschauer, bisher höchstens ${Math.round(marke)}, und das Studio nennt ${nennt ? 'einen' : 'keinen'} Zuschauerrekord`);
        ok(g.eco.peek().mood > laune, `${V}: Der Chat freut sich nicht`);
      }
    }
  ok(zahl.rekord >= 2 && zahl.keiner >= 4, `Raids: ${zahl.rekord} mit Rekord, ${zahl.keiner} ohne – prüft der Abschnitt noch?`);
  console.log(`  Zuschauerrekord: ${zahl.rekord} Raids mit, ${zahl.keiner} ohne`);
}

console.log(`  ${zeit.raid} Raids und ${zeit.gebot} ganze Großgebote in zwei Streams, jeder mit eigenem Gruß, Chat und Schlusswort; Wunschbrunnen und Abspann nennen den Richtigen`);

console.log(fails ? `grosse-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `grosse-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
