// Die Live-Memes (src/game/memes.js mit memes.live, wie im Spiel selbst: main.js setzt es): Glücksrad, Knöllchen am
// Ladepark und Übertragungswagen greifen in Gebote und Geld ein. Bis zum Audit vom 28.11.2026 lief keins davon in einem
// Prüfstand (der Simulator brach beim Einschalten ab). Geprüft: lange simulierte Streams mit live (stream-sim.mjs) – kein
// Absturz, kein „undefined“ oder „NaN“ in Chat, Ansagen und Rand; Glücksrad, Knöllchen und Übertragungswagen kommen vor.
// Der Streamabbruch (Besitzer, 29.11.2026: „extrem teuer“, „soo selten“, „Dagegen zahlen soll nicht ins Spiel“):
// frühestens nach zwei Stunden, höchstens einmal je Stream, mit dem hohen Ziel ABBRUCH_RULE.goal; voll endet der Stream.
//   node tools/memeslive-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { vielfahrer, radFaellig, genugOrte } from './lib/gluecksrad.mjs';
import { ABBRUCH_RULE } from '../src/game/memes.js';
import { RAD } from '../src/game/gluecksrad.js';
import { TAKT } from '../src/game/navi.js';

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
  // („hält dagegen“ sagt der Chat auch über ein Bieterduell)
  ok(!sim.log.chat.some((m) => /(zahlt|sammelt|spendet) dagegen/i.test(m.text)), 'Streamabbruch: jemand zahlt dagegen');
  ok(sim.log.chat.some((m) => /Sammelaktion: (Ein Lurker|Ein Troll|Jemand aus dem Lurk|Ein stiller Mitleser|Ein unzufriedener Zuschauer|Anonym aus dem Lurk) legt/.test(m.text)), 'Streamabbruch: kein Troll und kein Lurker zahlt ein');
  console.log(`  Streamabbruch: ${ABBRUCH_RULE.goal} € in ${(dauer / 60).toFixed(1)} min gesammelt`);
}

// --- Glücksrad: was es verlangt, hier eigens nachgerechnet --------------------------------------------------------------
// (memes.js updateRad, ohne seine Uhr radT und ohne die Regeln zu Rennen, Siegen und langen Pausen, die die nächsten
// Abschnitte prüfen. Seit dem 22.12.2026 dazu: nicht im Auftakt der Runde, nicht im Funkloch, bis zum Zuschlag noch
// RAD.rest Sekunden Luft, keine Ausfahrt in den nächsten Sekunden, und OMI hat das Navi-Ziel angesagt und ausgeredet)
const radLage = (g) => {
  const nv = g.navi;
  if (g.memes.rad || g.auction.phase !== 'offen' || nv.opening || !nv.target || nv.stopping || nv.bid < RAD.minBid || nv.crossingLocked || g.crossWas) return false;
  if (g.memes.scene() || g.funkloch > 0 || g.zwVote) return false;
  if ((g.auction.said && !g.auction.said.gesagt) || g.t < g.voiceUntil) return false;
  if (nv.driveSecs() < RAD.drive || g.taktRest() < TAKT.schluss + RAD.rest) return false;
  const nx = nv.trip.nextExit();
  return !(nx && nx.exit && nx.dist < RAD.ausfahrt * Math.max(g.player.speed, 10));
};
/**
 * Genug Orte für ein Rad? (rechnet Wege nach, deshalb nach einem Nein erst 15 s Stream später wieder. An allen Orten, und
 * fällig macht das Rad danach radFaellig, das notfalls ebenso alle nachrechnet: Bis zum 22.12.2026 zählte der Prüfstand
 * eine eigene Stichprobe von 14 Orten, und das Rad zog danach eine andere. Mit der Verschiebung 8 der Rüttel-Probe fand
 * er sechs passende, das Rad zu wenige.)
 */
const radAuswahl = (g) => {
  const m = g.memes;
  if (g.t - (m.pruefWenig ?? -Infinity) < 15) return false;
  const genug = genugOrte(g);
  if (!genug) m.pruefWenig = g.t;
  return genug;
};

// --- Glücksrad nach einem entschiedenen Bieterduell in derselben Runde ------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R27-G-Antwort-a: Nur ein laufendes Bieterduell oder
// BontanaBack hält das Glücksrad auf; ist es entschieden, darf das Rad in derselben Runde wieder drehen – dieselbe Regel
// wie für die Zwischenstopp-Abstimmung, ziel.js duellLaeuft. g.duel bleibt nach dem Duell bis zum Zuschlag gesetzt,
// und bis dahin drehte danach kein Rad mehr.)
// Gebaut im echten Stream: Sobald das Rad drehen dürfte, setzt der Prüfstand ein Duell mit zwei Geboten an, wie
// economy.js nextBid es plant (der Herausforderer, dann wer vorn lag). Geprüft: Solange es läuft, beginnt kein Rad (fällig
// gemacht mit radFaellig); danach, mit g.duel noch gesetzt, beginnt es, sobald sonst alles passt.
{
  // alles, was updateRad sonst verlangt (ohne Duell und ohne seine Uhr radT; mit plan auch ohne das geplante Gebot)
  const radBereit = (g, plan = true) => {
    const P = g.bidPlan;
    if (!radLage(g) || g.siegenGegen) return false;
    return !(plan && (g.T.bid > 90 || P.kind === 'chaos' || (P.first && P.kind !== 'step')));
  };
  const nachDuell = (seed) => {
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
    const g = sim.game;
    vielfahrer(g);
    const m = g.memes;
    const r = { gebaut: false, lief: 0, faellig: 0, fehler: [] };
    const rad = m.updateRad.bind(m);
    // (dreht es nicht, gilt die alte Uhr weiter)
    const faellig = () => {
      const radT = m.radT;
      if (!radFaellig(g, rad)) m.radT = radT;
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
        // (entschieden, g.duel steht noch: Sobald sonst alles passt, dreht das Rad. Das nächste Gebot ist hier ein
        // ruhiges, bald fälliges – ein geplantes Rennen und lange Pausen prüft der nächste Abschnitt)
        if (g.t - ende > 120 || !g.duel) phase = 3;
        if (phase === 3 || !radBereit(g, false) || !radAuswahl(g)) return;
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
  // (drei Duelle – und weiter, bis das Rad in einem davon wenigstens einmal fällig war: In einem Drittel der Duelle war
  // es das nie, und mit genau dreien prüfte der Fall in jedem 27. Lauf nichts. Rüttel-Probe, 22.12.2026)
  for (let k = 0; k < 24 && (gebaut < 3 || !faelligImDuell); k++) {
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

// --- Glücksrad in einer langen Pause und vor einem geplanten Rennen ---------------------------------------------------
// (Entscheidung des Eigentümers 19.12.2026, Code-Audit 11 R29-G-Antwort-j: Das Rad darf auch drehen, wenn das nächste
// Gebot mehr als 90 s auf sich warten lässt, und wenn ein Rennen bevorsteht – Bieterduell, BontanaBacks Auftritt,
// Bieter-Chaos, dessen erstes Gebot noch aussteht, bidPlan.first. Das Rennen beginnt nach dem Rad und entfällt nicht:
// wheelTarget lässt den Plan stehen. Bis dahin hielten beide das Rad auf – `T.bid > 90` war für das feste Gegengebot auf
// Siegen gedacht (T.bid = 99) und galt seit dem Ziel-Takt fast immer; in einer halben Stunde drehte oft kein Rad.)
// Räder in echten Streams (Keime 40–47, je 30 min, live; seit dem 22.12.2026 kommt es selten, hier ist es deshalb alle
// fünf Minuten fällig): Bei keinem läuft ein Rennen oder steht das Siegen-Gegengebot aus; welche mit langer Pause und
// welche vor einem geplanten Rennen kommen vor. Vor einem Rennen:
// Plan danach unverändert, und sein erstes Gebot (Pause vorgespult) kommt nach dem Rad mit seinem Auftakt – wer vorn lag,
// verteidigt das Ziel des Rads. Dazu im echten Stream gebaut: das Siegen-Gegengebot steht aus – kein Rad.
{
  const { ZWISCHEN } = await import('../src/game/zwischenstopp.js');
  const FAELLIG = 300;
  const n = { rad: 0, lang: 0, rennen: 0, auftakt: 0, siegen: 0, zwWarten: 0, zwDanach: 0 };
  const zeilen = [];
  // (Kann in dieser Runde noch eine Zwischenstopp-Abstimmung kommen? Die Bedingungen von ziel.js zwischenTick, die nicht
  // vorübergehen – hier eigens nachgerechnet. In einer ruhigen Pause wartet das Rad darauf: Entscheidung des
  // Eigentümers 19.12.2026, Code-Audit 11 R30-G-Antwort-p; mit j allein fielen die Zwischenstopps auf 0,5 je Stunde)
  // (ruhig: mehr als so viele Sekunden bis zum nächsten Gebot, RAD.ruhig)
  const RUHIG = 90;
  ok(RAD.ruhig === RUHIG, `Glücksrad: RAD.ruhig ist ${RAD.ruhig}, nicht ${RUHIG} s`);
  const zwKommt = (g) => {
    const nv = g.navi;
    if (!nv.target || nv.opening || g.zwischen || g.zwEtappe === nv.etappe || nv.driveSecs() < ZWISCHEN.ab) return false;
    return Math.min(ZWISCHEN.umweg, ZWISCHEN.takt - ZWISCHEN.halt - g.eco.sinceArrival - nv.driveSecs()) >= 30;
  };
  // (Acht Streams, und weitere, falls darin eine der drei Lagen unten fehlt: Ein geplantes Rennen begann je Lauf 3- bis
  // 11-mal nach einem Rad)
  let streams = 0;
  for (let seed = 40; seed < 48 || (seed < 56 && !(n.rennen && n.auftakt && n.siegen)); seed++) {
    streams++;
    const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true, live: true });
    const g = sim.game;
    const m = g.memes;
    vielfahrer(g);
    m.radT = FAELLIG;
    const rad = m.updateRad.bind(m);
    let cur = null;
    let siegenGebaut = false;
    let zwGebaut = false;
    m.updateRad = () => {
      const vorher = !!m.rad;
      const P = g.bidPlan;
      const tb = g.T.bid;
      // (einmal je Stream gebaut: Das Rad wäre fällig und dürfte drehen, aber die Pause ist ruhig und in der Runde kann
      // noch eine Zwischenstopp-Abstimmung kommen – kein Rad; ist sie gewürfelt, dreht es)
      if (!vorher && !zwGebaut && !g.siegenGegen && !g.rennenLaeuft() && g.T.bid > RUHIG && zwKommt(g) && radLage(g) && radAuswahl(g)) {
        zwGebaut = true;
        const radT = m.radT;
        const et = g.zwEtappe;
        radFaellig(g, rad);
        n.zwWarten++;
        if (m.rad) {
          ok(false, `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht in einer ruhigen Pause (${g.T.bid.toFixed(0)} s bis zum Gebot), obwohl noch eine Zwischenstopp-Abstimmung kommen kann`);
          m.rad = null;
        }
        g.zwEtappe = g.navi.etappe;
        if (radFaellig(g, rad)) n.zwDanach++;
        else ok(false, `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht in der ruhigen Pause auch nicht, nachdem der Zwischenstopp der Runde gewürfelt ist`);
        m.rad = null;
        g.zwEtappe = et;
        m.radT = radT;
      }
      // (einmal je Stream gebaut: Das Rad wäre fällig und dürfte drehen, aber das Gegengebot auf Siegen steht aus)
      if (!vorher && !siegenGebaut && g.t > 300 && !g.siegenGegen && P.kind === 'step' && radLage(g) && radAuswahl(g)) {
        siegenGebaut = true;
        const radT = m.radT;
        const T = g.T.bid;
        g.siegenGegen = true;
        g.T.bid = 99;
        radFaellig(g, rad);
        n.siegen++;
        if (m.rad) {
          ok(false, `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht, während das Gegengebot auf Siegen aussteht`);
          m.rad = null;
        }
        g.siegenGegen = false;
        g.T.bid = T;
        m.radT = radT;
      }
      rad();
      if (!vorher && m.rad) {
        m.radT = Math.min(m.radT, g.t + FAELLIG);
        n.rad++;
        cur = { t: g.t, plan: P, rennen: !!P.first && P.kind !== 'step' && P.kind !== 'big', bieter: g.navi.bidder };
        ok(!g.siegenGegen && !g.rennenLaeuft(), `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht im laufenden Rennen (${P.kind}) oder vor dem Gegengebot auf Siegen`);
        if (tb > 90) n.lang++;
        ok(!(tb > RUHIG && zwKommt(g)), `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): dreht in einer ruhigen Pause (${tb.toFixed(0)} s bis zum Gebot), obwohl in der Runde noch eine Zwischenstopp-Abstimmung kommen kann`);
        if (cur.rennen) n.rennen++;
      }
      if (vorher && !m.rad && cur) {
        // das Rad steht (nicht abgebrochen: Dann stünde seine Drehung noch aus): Ein geplantes Rennen bleibt geplant
        const c = cur;
        cur = null;
        if (!c.rennen || m.radOffen) return;
        const ziel = g.navi.target;
        ok(g.bidPlan === c.plan, `Glücksrad (Keim ${seed}, ${g.t.toFixed(0)} s): Das geplante Rennen (${c.plan.kind}) wurde neu geplant: ${g.bidPlan.kind}${g.bidPlan.first ? ' (erstes)' : ''}`);
        if (g.bidPlan !== c.plan || g.auction.phase !== 'offen') return;
        // (seine Pause vorgespult, damit es vor der Ankunft fällt; nicht früher als vier Sekunden nach dem Rad)
        g.T.bid = Math.min(g.T.bid, 15);
        const stand = g.t;
        const gebote = g.stats.naviChanges;
        const toasts = sim.log.toast.length;
        for (let i = 0; i < 40 && g.stats.naviChanges === gebote; i++) sim.step(1);
        if (g.stats.naviChanges === gebote || g.navi.target === ziel) return;
        const neu = sim.log.toast.slice(toasts);
        const auftakt = c.plan.kind === 'duel' ? neu.find((x) => x.text.startsWith('🤑 Bieterduell: ')) : c.plan.kind === 'bontana' ? neu.find((x) => / steigt ein: /.test(x.text)) : neu.find((x) => x.text.startsWith('🤑 Bieter-Chaos'));
        ok(auftakt && auftakt.t > stand, `Glücksrad (Keim ${seed}): Nach dem Rad begann das geplante Rennen (${c.plan.kind}) ohne seinen Auftakt: ${neu.map((x) => x.text).join(' | ')}`);
        if (c.plan.kind !== 'chaos') {
          const d = g.duel;
          ok(d && d.n === 1 && d.who[1].target === ziel && d.who[1].name === (c.bieter === 'Mini Adam' ? d.who[1].name : c.bieter),
            `Glücksrad (Keim ${seed}): Im Rennen nach dem Rad verteidigt nicht der letzte Bieter (${c.bieter}) das Ziel des Rads (${ziel.name}): ${d && d.who.map((w) => w.name + '→' + w.target.name).join(', ')}`);
        }
        n.auftakt++;
        zeilen.push(`Keim ${seed}: ${c.plan.kind} ${auftakt ? (auftakt.t - stand).toFixed(0) + " s nach dem Rad" : "ohne Auftakt"}`);
      }
    };
    while (sim.step(1) && g.t < 1800);
  }
  ok(n.lang > 0, 'Glücksrad: Keins drehte in einer Pause von mehr als 90 s bis zum nächsten Gebot');
  ok(n.rennen > 0, 'Glücksrad: Keins drehte vor einem geplanten Rennen');
  ok(n.auftakt > 0, 'Glücksrad: Kein geplantes Rennen begann nach dem Rad (der Fall prüft nichts)');
  ok(n.siegen > 0, 'Glücksrad: Lage „Gegengebot auf Siegen steht aus“ nie gebaut');
  ok(n.zwWarten > 0 && n.zwDanach > 0, `Glücksrad: Lage „ruhige Pause, Zwischenstopp kann noch kommen“ ${n.zwWarten}× gebaut, danach ${n.zwDanach}× gedreht`);
  console.log(`  Glücksrad in langer Pause und vor Rennen: ${n.rad} Räder in ${streams} × 30 min, ${n.lang} in langer Pause, ${n.rennen} vor einem Rennen (${zeilen.join(' · ')}), Siegen-Gegengebot ${n.siegen}× gebaut, ruhige Pause vor dem Zwischenstopp ${n.zwWarten}× gebaut`);
}

// --- Fällt der Zuschlag, während das Glücksrad dreht, bleibt er stehen -------------------------------------------------
// (Code-Audit 11 R51-D1, 20.12.2026: Endete die offene Runde, während das Rad noch drehte – Zuschlag, weil die Ausfahrt
// zum Ziel genommen war oder die Runde ihrem Ende nahe kam –, ersetzte „🔨 Zuschlag: …“ den Hinweis des Rads (Schlüssel
// 'auktion'), und der nächste Schritt des Rads nahm alles mit dem Schlüssel weg: Der Zuschlag stand zwei Bilder. Seit dem
// 22.12.2026 hat das drehende Rad keinen Hinweis im Streifen oben mehr, sondern seine Einblendung.)
// Mit dem echten HUD (ui.js toast, dropKey, tickNotices): Im echten Stream dreht ein Rad, 1 bis 4 Sekunden später fällt
// der Zuschlag (wie zuschlag(true) an der Ausfahrt) – er steht mindestens eine Sekunde; das Rad zieht keinen Ort mehr, und
// die bezahlte Drehung steht noch aus.
{
  const { installHud } = await import('./lib/fakedom.mjs');
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  // Es laufen Keime ab 1, höchstens bis 16, bis der Zuschlag nach jeder dieser Zeiten (Sekunden nach der Spende) einmal
  // fiel. Ob in einer halben Stunde überhaupt ein Rad dreht, ist Zufall: Meist ist die Auktion zu, und in ruhigen Pausen
  // wartet es auf den Zwischenstopp. (Bis 22.12.2026 waren es vier feste Keime, und drei Räder mussten kommen – genau
  // drei kamen. Dann wurde ein Satz von Mini Adam 0,4 s länger, „Partypeople“ statt „Leute“ bei Five Jobs, der Stream lief
  // danach anders, und mit denselben Keimen kam noch eins.)
  const NACH = [1, 2, 4, 3];
  let gebaut = 0;
  for (let seed = 1; seed <= 16 && gebaut < NACH.length; seed++) {
    const nach = NACH[gebaut];
    const sim = makeStream({ driver: DRIVERS.mittel, seed, live: true });
    const g = sim.game;
    vielfahrer(g);
    g.memes.radT = 300;
    while (!g.over && !g.memes.rad && g.t < 1800) sim.step(0.5);
    const r = g.memes.rad;
    if (!r) continue;
    const hud = new UI(document.createElement('div'));
    const posted = [];
    g.ui.toast = (text, kind, key, parts, gilt) => {
      const n = hud.toast(text, kind, key, parts, gilt);
      posted.push({ n, text, key, shown: null, gone: null });
      return n;
    };
    g.ui.dropKey = (key) => hud.dropKey(key);
    const tick = (dt) => {
      hud.tickNotices(dt);
      for (const q of posted) {
        if (q.shown === null && hud.notice === q.n) q.shown = g.t;
        if (q.gone === null && q.n.gone) q.gone = g.t;
      }
    };
    const ziel = g.navi.target;
    let zu = false;
    for (let i = 0; i < 30 * 8; i++) {
      // Darf es vorher nicht mehr drehen (memes.js radFrei: Funkloch, Szene, Überfahrt, Auktion zu), hält es an, und die
      // bezahlte Drehung steht noch aus. Dann kommt der nächste Keim. (Rüttel 2, Keim 1, 23.12.2026: eine Sekunde nach der
      // Spende begann ein Funkloch)
      if (!zu && g.memes.rad !== r) {
        ok(!g.memes.radFrei() && g.memes.radOffen, `Glücksrad (Keim ${seed}): ${(g.t - r.t0).toFixed(1)} s nach der Spende dreht es nicht mehr, obwohl es dürfte, oder die bezahlte Drehung ist vergessen`);
        break;
      }
      const jetzt = !zu && g.t >= r.t0 + nach && g.auction.phase === 'offen';
      if (jetzt) {
        ok(!posted.some((q) => q.text.startsWith('🎡')), `Glücksrad (Keim ${seed}): ${nach} s nach der Spende steht es als Hinweis im Streifen oben`);
        g.zuschlag(true);
        zu = true;
      }
      sim.step(1 / 30);
      tick(1 / 30);
      // Ein Wettangebot hält den Rand zwölf Sekunden (Rüttel 1, Keim 6). Der Zuschlag muss das
      // Ende des Rads auch wartend überleben. Dann nimmt der Fahrer die Wette an.
      if (jetzt && g.wetten.offer && hud.notice?.key === 'wette') {
        const z = posted.find((q) => q.text.startsWith('🔨 Zuschlag'));
        ok(z && !z.n.gone && hud.notices.includes(z.n), `Glücksrad (Keim ${seed}): Zuschlag hinter der Wette verloren`);
        g.honk();
      }
    }
    if (!zu) continue;
    gebaut++;
    const z = posted.find((q) => q.text.startsWith('🔨 Zuschlag'));
    ok(g.navi.target === ziel && !g.memes.rad, `Glücksrad (Keim ${seed}): Nach dem Zuschlag zog das Rad noch einen Ort`);
    ok(g.memes.radOffen && g.memes.radOffen.name === r.name && g.memes.radOffen.amount === r.amount, `Glücksrad (Keim ${seed}): Die bezahlte Drehung von ${r.name} ist nach dem Zuschlag vergessen`);
    // Vor dem Zuschlag können noch andere Hinweise dran sein: weiter, bis er wieder weg ist, höchstens zehn Sekunden.
    // (22.12.2026, Keim 4: Kurz vorher standen „Sammelaktion geschafft“ und das Hupkonzert an, zusammen 4,8 s. Gemessen
    // wurde nur acht Sekunden lang, da stand er erst 0,7 s; im Spiel waren es 2,4 s.)
    for (let i = 0; i < 30 * 10 && z && z.gone === null; i++) {
      sim.step(1 / 30);
      tick(1 / 30);
    }
    const stand = z && z.shown !== null ? (z.gone ?? g.t) - z.shown : 0;
    ok(z && stand >= 1, `Glücksrad (Keim ${seed}): Zuschlag ${nach} s nach der Spende stand ${stand.toFixed(2)} s am Rand`);
  }
  ok(gebaut === NACH.length, `Glücksrad: Zuschlag im drehenden Rad nur ${gebaut}× statt ${NACH.length}× gebaut (Keime bis 16)`);
}

// --- Lange Streams mit allen Live-Memes ----------------------------------------------------------------------------
const BAD = /undefined|NaN|\[object|\{[a-z]+\}/;
const sum = { rad: 0, knoellchen: 0, parkschein: 0, wagen: 0, abbruch: 0 };
// (Das Glücksrad kommt hier ganz von selbst, mit einem neuen Spielstand: Der Eigentümer am 22.12.2026: „Das Glücksrad
// soll selten kommen und nicht vor 10 besuchten Brunnen (an unterschiedlichen Orten)“)
const radAb = [];
const RUNS = [
  ['zuegig', 1, true], ['zuegig', 4, false], ['zuegig', 12, false], ['mittel', 5, true], ['mittel', 9, false],
  ['troedler', 3, true], ['troedler', 7, false], ['gemuetlich', 2, false],
];
for (const [drv, seed, charge] of RUNS) {
  const sim = makeStream({ driver: DRIVERS[drv], seed, endless: true, live: true, charge });
  const g = sim.game;
  const spenden = [];
  const spende = g.memes.radSpende.bind(g.memes);
  g.memes.radSpende = (...a) => {
    const orte = new Set(sim.log.tv.map((e) => e.name)).size;
    ok(orte >= 10, `${drv} ${seed}: Glücksrad nach ${(g.t / 60).toFixed(0)} min und BrunnenTV an erst ${orte} verschiedenen Orten`);
    ok(!spenden.length || g.t - spenden.at(-1) >= 2700, `${drv} ${seed}: zwei Glücksräder in ${((g.t - spenden.at(-1)) / 60).toFixed(0)} min`);
    radAb.push(orte);
    spenden.push(g.t);
    spende(...a);
  };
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
  sum.parkschein += L.say.filter((x) => /Parkschein vergessen!/.test(x.text)).length;
  sum.wagen += g.memes.tvAuftritte;
  ok(Number.isFinite(g.money), `${drv} ${seed}: Kasse ${g.money}`);
}
ok(sum.rad >= 4, `Glücksrad nur ${sum.rad}×`);
ok(sum.rad <= 3 * RUNS.length, `Glücksrad ${sum.rad}× in ${RUNS.length} Streams zu 4 h: nicht mehr selten`);
ok(sum.knoellchen >= 1, 'kein Knöllchen am Ladepark');
// Mini Adam sagt, warum der Zettel da ist (Besitzer, 24.12.2026); nur selten kommt er nicht dazu, solange er klemmt
ok(sum.parkschein >= 1 && sum.parkschein <= sum.knoellchen, `Mini Adam erklärt ${sum.parkschein} von ${sum.knoellchen} Knöllchen`);
ok(sum.wagen >= 1, 'kein Auftritt am Übertragungswagen');
console.log(`  Glücksrad ${sum.rad}× (Spenden nach ${radAb.join(', ')} Orten mit BrunnenTV), Knöllchen ${sum.knoellchen}× (${sum.parkschein}× von Mini Adam erklärt), Fernsehauftritte ${sum.wagen}×, Streamabbruch ${sum.abbruch}× in ${RUNS.length} Streams zu 4 h`);
console.log(fails ? `memeslive-test: ${fails} Fehler (${checks} Prüfungen)` : `memeslive-test: alles gut (${checks} Prüfungen)`);
if (fails) process.exit(1);
