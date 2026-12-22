// Prüfstand der Takt-Leiter und des geplanten Gebots nach dem Zuschlag (economy.js bids.level, Game.bidPlan): Nach ihr richtet sich die Ruhe bis zum nächsten Gebot. Sie steigt
// um die Stufe jedes Gebots, das fällt (nextBid: „das zuletzt geplante Gebot steht inzwischen“), und um die kleinste
// Stufe beim Siegen-Gebot (extraBid); jede Runde beginnt bei 0 (newRound). Ein geplantes Gebot, das nie fällt, hebt sie
// nicht.
//   node tools/taktleiter-test.mjs
// Code-Audit 11 R22-D1 (19.12.2026): Antwort-10 (0956666) ließ cutRace die Stufe des geplanten Gebots auf 0 setzen, damit
// ein Rennen, das an der Überfahrt endet, die Leiter nicht hebt – auch beim Zuschlag. Rollte der Wagen danach am Brunnen
// vorbei (tickHalt), fiel das geplante Gebot doch, und die Leiter stieg nicht. Und das Glücksrad (wheelTarget) plante neu
// und hob die Leiter um das Gebot, das es ersetzte. Seitdem sagt der Aufrufer, wenn das geplante Gebot entfällt
// (nextBid({ entfaellt: true })).
// Geprüft wird mit einer Buchführung neben dem Spiel: Jeder Plan von nextBid merkt sich seine Stufe; fällt sein Gebot
// (changeNavi), zählt sie. Nach jedem nextBid muss die Leiter der Summe der Runde gleichen – in simulierten Streams
// (tools/stream-sim.mjs, 30 bis 60 Minuten, Live-Memes an: Glücksrad) und je Stream an drei Stellen, an denen ein geplantes Gebot fällt oder
// entfällt: Zuschlag, dann rollt der Wagen am Brunnen vorbei (die Welt gibt den Halt auf); ein Rennen endet
// (rennenEndet, wie an der Überfahrt); das Glücksrad setzt ein Ziel (wheelTarget).
// 2. Ein Rennen, das der Zuschlag beendet, kommt nicht wieder, wenn der Wagen danach am Brunnen vorbeirollt (R22-D2).
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { CHAT } from '../src/data.js';
import { untag } from '../src/game/game.js';
import { GROSSBIETER } from '../src/game/grosse.js';
import { places } from '../src/map/graph.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails < 30) console.log('  FEHLER: ' + msg);
  }
};
const cent = (v) => Math.round(v * 100) / 100;

/** Hängt die Buchführung an Spiel und Kasse; wo: Name der Lage in der Fehlermeldung (wo() liefert sie je Moment). */
function buch(g, wo) {
  const eco = g.eco;
  const stufe = new WeakMap();
  const B = () => eco.bids;
  const b = { soll: B().level, n: 0, gefallen: 0 };
  if (g.bidPlan) stufe.set(g.bidPlan, B().next);
  const nextBid = eco.nextBid.bind(eco);
  eco.nextBid = (o) => {
    const plan = nextBid(o);
    b.n++;
    ok(Math.abs(B().level - b.soll) < 1e-6, `${wo()}: Takt-Leiter ${B().level}, gefallen sind Gebote mit zusammen ${b.soll}`);
    b.soll = B().level;
    stufe.set(plan, B().next);
    return plan;
  };
  const changeNavi = g.changeNavi.bind(g);
  g.changeNavi = (...a) => {
    // (das Gebot des aktuellen Plans fällt; nach einer Ankunft beginnt die Runde neu: newRound unten)
    ok(stufe.has(g.bidPlan), `${wo()}: Gebot nach einem Plan, den nextBid nie lieferte`);
    b.soll = cent(b.soll + (stufe.get(g.bidPlan) ?? 0));
    b.gefallen++;
    return changeNavi(...a);
  };
  const extraBid = eco.extraBid.bind(eco);
  eco.extraBid = () => {
    const l = B().level;
    const r = extraBid();
    b.soll = cent(b.soll + (B().level - l));
    return r;
  };
  const newRound = eco.newRound.bind(eco);
  eco.newRound = (...a) => {
    newRound(...a);
    b.soll = 0;
  };
  return b;
}

const RENNEN = ['chaos', 'duel', 'bontana'];
let vorbeiN = 0;
let rennenN = 0;
let radN = 0;
for (const seed of [1, 2, 3]) {
  const S = makeStream({ seed, driver: DRIVERS.zuegig, endless: true, live: true });
  const g = S.game;
  const nv = g.navi;
  let lage = 'Stream';
  const b = buch(g, () => `Keim ${seed}, ${g.t.toFixed(0)} s, ${lage}`);
  // (Zuschlag, dann vorbei: tickHalt öffnet die Auktion wieder, das vor dem Zuschlag geplante Gebot fällt)
  const tickHalt = g.tickHalt.bind(g);
  let vorbei = 0;
  g.tickHalt = () => {
    const vor = g.auction.phase;
    tickHalt();
    if (vor === 'fest' && g.auction.phase === 'offen') {
      vorbei++;
      lage = 'Zuschlag, dann am Brunnen vorbei';
    }
  };
  let losgelassen = false;
  let rennen = 0;
  let rad = 0;
  let nach = -1;
  for (let k = 0; k < 2 * 60 * 60 && S.step(0.5); k++) {
    const offen = g.auction.phase === 'offen' && !g.roundNew && nv.target && !nv.stopping && !g.tv && !nv.crossingLocked;
    // ein Rennen endet (rennenEndet – wie an der Überfahrt, die die Sperre setzt)
    if (!rennen && g.t > 300 && offen && g.rennenLaeuft()) {
      lage = `Rennen (${g.bidPlan.kind}) endet`;
      g.rennenEndet();
      rennen++;
      ok(!RENNEN.includes(g.bidPlan.kind) || g.bidPlan.first, `Keim ${seed}: Nach rennenEndet läuft das Rennen weiter (${g.bidPlan.kind})`);
    }
    // das Glücksrad setzt ein Ziel (wie radWin)
    if (!rad && g.t > 120 && offen && !RENNEN.includes(g.bidPlan.kind) && !g.duel && g.T.bid > 5) {
      const andere = g.bidTargets().find((t) => t !== nv.target && !t.special);
      if (andere) {
        lage = 'Glücksrad';
        g.wheelTarget('Prüfstand', andere);
        rad++;
      }
    }
    // am Brunnen: Die Welt gibt den Halt auf (der Wagen rollt vorbei), einmal je Stream
    if (!losgelassen && g.halt && nv.stopping && g.auction.phase === 'fest') {
      losgelassen = true;
      nach = b.gefallen;
      g.world.release();
    }
    if (g.t > 30 * 60 && vorbei && rennen && rad && b.gefallen > nach + 1 && nach >= 0) break;
  }
  ok(vorbei >= 1 && b.gefallen > nach && nach >= 0, `Keim ${seed}: kein Gebot nach Zuschlag und Vorbeirollen geprüft (vorbei ${vorbei}, Gebote danach ${nach < 0 ? '–' : b.gefallen - nach})`);
  ok(rennen === 1, `Keim ${seed}: kein Rennen, das endet`);
  ok(rad === 1, `Keim ${seed}: kein Glücksrad`);
  ok(b.n >= 10, `Keim ${seed}: nur ${b.n} Pläne geprüft`);
  vorbeiN += vorbei;
  rennenN += rennen;
  radN += rad;
  console.log(`  Keim ${seed}: ${b.n} Pläne, ${b.gefallen} Gebote in ${Math.round(g.t / 60)} min; Zuschlag+vorbei ${vorbei}, Rennen endet ${rennen}, Glücksrad ${g.memes.raeder || 0}+${rad}`);
}
console.log(`1. Takt-Leiter: Zuschlag+vorbei ${vorbeiN}, Rennen endet ${rennenN}, Glücksrad ${radN}`);

// --- 2. Ein Rennen, das der Zuschlag beendet, kommt nach dem Vorbeirollen nicht wieder (Code-Audit 11 R22-D2) ---------
// Der Zuschlag beendet ein laufendes oder angesetztes Rennen (eco.cutRace, James: „Das Rennen ist entschieden.“). Rollte
// der Wagen danach am Brunnen vorbei (tickHalt), fiel das schon geplante nächste Gebot des Rennens doch: ein einzelnes
// Gebot des Duells, und der Chat schrieb „Duell verloren?“ (CHAT.bidDuelEnd), oder BontanaBack stieg zu einem Auftritt
// aus einem Gebot ein. Je Art (Duell und BontanaBack laufend und angesetzt, Chaos laufend; laufend: zwei echte Gebote mit
// changeNavi) der echte Zuschlag, dann der Halt am Brunnen (onTrip 'arrive') und die Welt gibt ihn auf: Das nächste
// Gebot ist keins des beendeten Rennens, und der Chat schreibt kein Ende eines Duells.
{
  const ende = new Set([...CHAT.bidDuelEnd, ...GROSSBIETER.flatMap((w) => [...w.ende, ...w.konter])].map(untag));
  let lagen = 0;
  for (const [art, laeuft, seed] of [['duel', true, 1], ['duel', false, 2], ['bontana', true, 3], ['bontana', false, 4], ['chaos', true, 5]]) {
    const W = `${art} ${laeuft ? 'läuft' : 'angesetzt'}`;
    const S = makeStream({ seed, driver: DRIVERS.zuegig, endless: true });
    const g = S.game;
    const nv = g.navi;
    for (let k = 0; k < 4000 && S.step(0.5); k++) if (g.t > 200 && g.auction.phase === 'offen' && !g.roundNew && nv.target && !nv.stopping && !g.tv && !nv.crossingLocked) break;
    if (!(g.auction.phase === 'offen' && nv.target && !nv.stopping)) {
      ok(false, `${W}: keine offene Runde`);
      continue;
    }
    nv.opening = false;
    const B = g.eco.bids;
    B.chaos = B.duel = B.bontana = 0;
    if (art === 'duel') B.duel = 5;
    else if (art === 'chaos') B.chaos = 6;
    else B.bontana = 4;
    g.bidPlan = { kind: art, first: art !== 'chaos' || B.n === 0, delay: 3, increment: 10 };
    if (laeuft) {
      for (let i = 0; i < 2; i++) {
        g.T.bid = 0;
        g.changeNavi(false);
      }
    }
    // (was der Chat zu den beiden Geboten schreibt, kommt binnen Sekunden; das nächste Gebot ruht so lange)
    for (let k = 0; k < 8; k++) {
      g.T.bid = Math.max(g.T.bid, 99);
      S.step(0.5);
    }
    const geplant = g.bidPlan;
    ok(geplant.kind === art && (laeuft ? !geplant.first : geplant.first), `${W}: Lage nicht gestellt (${geplant.kind}${geplant.first ? ', erstes' : ''})`);
    if (g.auction.phase === 'offen') g.zuschlag();
    // der Halt am Brunnen, und die Welt gibt ihn auf (arrival nicht pending: world.stopping() ist falsch)
    g.onTrip({ type: 'arrive', place: nv.target.place, sec: S.trip.section });
    ok(!!g.halt && !!nv.stopping, `${W}: kein Halt am Brunnen`);
    const c0 = S.log.chat.length;
    const n0 = g.stats.naviChanges;
    const plan = g.bidPlan;
    g.tickHalt();
    ok(g.auction.phase === 'offen' && !g.halt, `${W}: Die Welt gab den Halt auf, aber die Auktion ist nicht wieder offen`);
    const weiter = g.bidPlan === geplant || (['chaos', 'duel', 'bontana'].includes(g.bidPlan.kind) && !g.bidPlan.first);
    ok(!weiter, `${W}: Nach dem Vorbeirollen ist das nächste Gebot eins des Rennens, das der Zuschlag beendet hat (${g.bidPlan.kind}${g.bidPlan.first ? ', erstes' : ''}${plan === geplant ? ', geplant vor dem Zuschlag' : ''})`);
    for (let k = 0; k < 24 && S.step(0.5); k++);
    const neu = S.log.chat.slice(c0);
    const echo = neu.filter((c) => ende.has(untag(c.text)));
    ok(g.stats.naviChanges > n0, `${W}: kein Gebot nach dem Vorbeirollen`);
    ok(echo.length === 0, `${W}: Nach dem Vorbeirollen schreibt der Chat noch zum Ende des Rennens: ${echo.map((c) => c.text).join(' · ')}`);
    lagen++;
  }
  ok(lagen === 5, `2. nur ${lagen} von 5 Lagen`);
  console.log(`2. Rennen, die der Zuschlag beendet, nach dem Vorbeirollen: ${lagen} Lagen`);
}

// --- 3. Der Chat zum Zuschlag behauptet nur, was stimmt (Code-Audit 11 R46-G1) ---------------------------------------
// „Schon wieder derselbe Ort?“ und „Da war Adam doch schon!“ (CHAT.zuschlag) kamen bei jedem Zuschlag, auch an einem
// Ort, an dem Mini Adam noch nie war (ohne Album: bei etwa jedem zwölften Zuschlag eine der beiden). Seitdem tragen sie
// das Stichwort wieder (FACTS): Am Ziel der Runde steht schon eine Folge im Album. Jede Zeile des Chats, die sagt, dass
// er schon dort war, trägt es; und gezogen wie im Spiel (chatLine) kommen sie ohne Album nie, mit dem Ziel im Album ja.
{
  const zeilen = new Set();
  const sammle = (o) => (Array.isArray(o) ? o.forEach(sammle) : o && typeof o === 'object' ? Object.values(o).forEach(sammle) : typeof o === 'string' && zeilen.add(o));
  sammle(CHAT);
  const SCHON = /derselbe Ort|da war \S+( \S+)? doch schon|waren wir doch schon|schon mal hier gewesen/i;
  const tag = (l) => (l[0] === '[' ? l.slice(1, l.indexOf(']')).split(' ') : []);
  const behaupten = [...zeilen].filter((l) => SCHON.test(l));
  const ohne = behaupten.filter((l) => !tag(l).includes('wieder'));
  ok(behaupten.length >= 2 && !ohne.length, `3. ${ohne.length} von ${behaupten.length} Zeilen sagen „schon dort gewesen“ ohne Stichwort wieder, etwa „${ohne[0]}“`);
  const zieh = (album) => {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, album });
    const g = S.game;
    for (let k = 0; k < 120 && !g.navi.target; k++) S.step(1);
    ok(!!g.navi.target, '3. kein Ziel nach 120 s');
    if (!g.navi.target) return { n: 0, ort: '' };
    if (g.auction.phase === 'offen') g.zuschlag();
    const schon = CHAT.zuschlag.filter((l) => SCHON.test(l)).map(untag);
    let n = 0;
    for (let k = 0; k < 400; k++) if (schon.includes(g.chatLine(CHAT.zuschlag))) n++;
    return { n, ort: g.navi.target.name, key: places[g.navi.target.place].key };
  };
  // (mit einer Folge an jedem Ort der Karte im Album steht auch das Ziel darin)
  const neu = zieh(null);
  const dort = zieh(places.map((p) => ({ p: p.key })));
  ok(neu.n === 0, `3. Zuschlag für ${neu.ort} ohne Album: „schon dort gewesen“ ${neu.n}× von 400`);
  ok(dort.n > 0, `3. Zuschlag für ${dort.ort} mit seiner Folge im Album: „schon dort gewesen“ ${dort.n}× von 400`);
  console.log(`3. Zuschlag-Chat „schon dort gewesen“: ${behaupten.length} Zeilen; ${neu.ort} ohne Album ${neu.n}×, mit Album ${dort.n}× von 400`);
}

console.log(`taktleiter-test: ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
