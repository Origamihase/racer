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

// --- Glücksrad nach einem entschiedenen Bieterduell in derselben Runde ------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R27-G-Antwort-a: Nur ein laufendes Bieterduell oder
// BontanaBack hält das Glücksrad auf; ist es entschieden, darf das Rad in derselben Runde wieder drehen – dieselbe Regel
// wie für die Zwischenstopp-Abstimmung, ziel.js duellLaeuft. g.duel bleibt nach dem Duell bis zum Zuschlag gesetzt,
// und bis dahin drehte danach kein Rad mehr.)
// Gebaut im echten Stream: Sobald das Rad drehen dürfte, setzt der Prüfstand ein Duell mit zwei Geboten an, wie
// economy.js nextBid es plant (der Herausforderer, dann wer vorn lag). Geprüft: Solange es läuft, beginnt kein Rad (fällig
// gemacht mit radT = 0); danach, mit g.duel noch gesetzt, beginnt es, sobald sonst alles passt.
{
  const { RAD } = await import('../src/game/memes.js');
  // alles, was updateRad sonst verlangt (ohne Duell und ohne seine Uhr radT; mit plan auch ohne das geplante Gebot)
  const radBereit = (g, plan = true) => {
    const nv = g.navi;
    const P = g.bidPlan;
    if (g.memes.rad || g.auction.phase !== 'offen' || !nv.target || nv.stopping || nv.bid < RAD.minBid || nv.crossingLocked || g.crossWas) return false;
    if (g.memes.scene() || g.zwVote || g.siegenGegen) return false;
    if (plan && (g.T.bid > 90 || P.kind === 'chaos' || (P.first && P.kind !== 'step'))) return false;
    return nv.driveSecs() >= RAD.drive && g.bidTargets().filter((t) => t !== nv.target).length >= 3;
  };
  const nachDuell = (seed) => {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
    const g = sim.game;
    const m = g.memes;
    const r = { gebaut: false, lief: 0, faellig: 0, fehler: [] };
    const rad = m.updateRad.bind(m);
    // (fällig gemacht: radT = 0; dreht es nicht, gilt die alte Uhr weiter)
    const faellig = () => {
      const radT = m.radT;
      m.radT = 0;
      rad();
      if (!m.rad) m.radT = radT;
    };
    let phase = 0;
    let ende = 0;
    m.updateRad = () => {
      if (phase === 0) {
        if (g.t < 300 || g.duel || !radBereit(g, false)) return rad();
        // ein Duell mit zwei Geboten, sein erstes fällt jetzt (changeNavi legt g.duel an)
        g.eco.bids.duel = 1;
        g.bidPlan = { kind: 'duel', first: true, increment: 10, delay: 0 };
        g.T.bid = 0;
        phase = 1;
        return;
      }
      if (phase === 1) {
        if (g.duel && g.duellLaeuft()) {
          r.lief++;
          if (radBereit(g)) {
            r.faellig++;
            faellig();
          }
          if (m.rad) {
            r.fehler.push(`Glücksrad, während das Duell läuft (${g.duel.n} Gebote)`);
            phase = 3;
          }
          return;
        }
        if (!g.duel || !r.lief) return rad();
        phase = 2;
        ende = g.t;
      }
      if (phase === 2) {
        // (entschieden, g.duel steht noch: Sobald sonst alles passt, dreht das Rad. Das nächste Gebot ist ein ruhiges,
        // bald fälliges – plant die Kasse gleich das nächste Rennen oder eine lange Pause, hielte das das Rad auf)
        if (g.t - ende > 120 || !g.duel) phase = 3;
        if (phase === 3 || !radBereit(g, false)) return;
        g.bidPlan = { ...g.bidPlan, kind: 'step', first: false };
        g.T.bid = Math.min(g.T.bid, 60);
        r.gebaut = true;
        phase = 3;
        faellig();
        if (!m.rad) r.fehler.push(`nach dem entschiedenen Duell (${g.duel.n} Gebote, g.duel gesetzt) dreht kein Glücksrad`);
        return;
      }
      return rad();
    };
    for (let s = 0; s < 3600 && phase < 3; s++) if (!sim.step(1)) break;
    if (phase === 3 && r.fehler.length) r.gebaut = true;
    return r;
  };
  let gebaut = 0;
  let faelligImDuell = 0;
  const zeilen = [];
  for (let k = 0; k < 10 && gebaut < 3; k++) {
    const r = nachDuell(40 + k);
    if (!r.gebaut) continue;
    gebaut++;
    for (const f of r.fehler) ok(false, `Glücksrad nach dem Duell, Keim ${40 + k}: ${f}`);
    zeilen.push(`Keim ${40 + k}: ${r.lief} Bilder mit laufendem Duell, ${r.faellig} davon fällig, ${r.fehler.length ? r.fehler[0] : 'gut'}`);
    faelligImDuell += r.faellig;
  }
  ok(gebaut > 0, 'Glücksrad nach dem Duell: Lage nie gebaut');
  ok(faelligImDuell > 0, 'Glücksrad nach dem Duell: im laufenden Duell war das Rad nie fällig (der Fall prüft nichts)');
  console.log(`  Glücksrad nach dem entschiedenen Duell: ${zeilen.join(' · ')}`);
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
