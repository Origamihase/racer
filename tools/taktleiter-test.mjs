// Prüfstand der Takt-Leiter (economy.js bids.level): Nach ihr richtet sich die Ruhe bis zum nächsten Gebot. Sie steigt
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
import { makeStream, DRIVERS } from './stream-sim.mjs';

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
console.log(`taktleiter-test: ${checks} Prüfungen, ${fails} Fehler (Zuschlag+vorbei ${vorbeiN}, Rennen endet ${rennenN}, Glücksrad ${radN})`);
process.exit(fails ? 1 : 0);
