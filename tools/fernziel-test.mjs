// Prüfstand der Fernziele (navi.js FERNZIEL, der Eigentümer am 19.12.2026): „Um weite abgelegene Ziele erreichen zu
// können, darf es Ausnahmen geben. Diese Ausnahmen sind mit hohen Geboten verbunden und werden besonders gefeiert und
// angekündigt. Sehr weit entfernte Ziele soll es erst ab 30 besuchten Brunnen geben können und sehr selten bleiben.“ –
// „30 besuchten Brunnen an verschiedenen Standorten“ (im Album über alle Streams) – „Bereits weit entfernte Brunnen,
// die bereits besucht wurden, soll es noch seltener als Ziel geben“.
//   node tools/fernziel-test.mjs
// Geprüft wird (simulierte Streams, tools/stream-sim.mjs; für 1. bis 3. wird jedes zulässige Gebot zum Fernziel):
// 1. Mit 29 Brunnen-Orten im Album gibt es keins, mit 30 genau eins je Stream – nie in der ersten Runde.
// 2. Es ist teuer (FERNZIEL.gebot), liegt weit (25 bis 60 Minuten), hat sofort den Zuschlag und wird nicht mehr
//    überboten; Rand, James, Chat und OMI kündigen es an (Rand und OMI mit der Ankunft auf der Reiseuhr wie das Navi),
//    und die Ankunft wird gefeiert (doppelte Ortsspenden).
// 3. Ein Fernziel, dessen Brunnen schon im Album steht, wird deutlich seltener gewählt.
// 4. Ohne Zwang ist es selten: höchstens eins je Stream, in vielen Streams keins.
// 5. Der Hinweis zum Ort und „Bitte wenden“ stehen bei jedem neuen Ziel genau einmal am Rand, wie auch immer es ins Navi kam.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { places } from '../src/map/graph.js';
import { FERNZIEL, bidSecs } from '../src/game/navi.js';
import { CHAT } from '../src/data.js';
import { untag } from '../src/game/parts/stream.js';
import { fernAnkunft } from '../src/game/parts/ziel.js';
import { fmtClock } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.log('  ✗ ' + msg);
  }
};
const albumOf = (n, skip = new Set()) => places.filter((p) => !skip.has(p.key)).slice(0, n).map((p) => ({ p: p.key }));
const CHANCE = FERNZIEL.chance;
/** Ein Satz, der nach dem Gedankenstrich mit großem Artikel oder Pronomen weitergeht („genommen – Das Ziel steht fest“). */
const GROSS_NACH_STRICH = /\s–\s(Das|Der|Die|Den|Dem|Ein|Eine|Es|Er|Wir|Ich)\s/;

// --- 1. + 2. Freischaltung, Ankündigung, Zuschlag, Ankunft -----------------------------------------------------------
console.log('1./2. Freischaltung und Feier:');
FERNZIEL.chance = 1;
{
  // (die Ziele dieses Streams zählen mit: Mit 29 im Album kommt es frühestens nach der ersten Ankunft an einem neuen Ort)
  for (const seed of [1, 2]) {
    const album = albumOf(29);
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true, album });
    const g = S.game;
    const keys = new Set(album.map((e) => e.p));
    let bad = null;
    for (let t = 0; t < 1500 && !bad; t++) {
      S.step(1);
      const neu = [...g.navi.been].filter((i) => i !== g.navi.trip.home && !keys.has(places[i].key)).length;
      if (g.navi.fernN && neu < 1) bad = `${g.t.toFixed(0)} s, ${neu} neue Orte`;
    }
    ok(!bad, `Keim ${seed}: Fernziel schon mit 29 Brunnen-Orten (${bad})`);
    const S2 = makeStream({ driver: DRIVERS.mittel, seed, endless: true, album: albumOf(20) });
    S2.step(1500);
    ok(S2.game.navi.fernN === 0 && !S2.log.toast.some((x) => /Fernziel/.test(x.text)), `Keim ${seed}: Fernziel mit 20 Brunnen-Orten`);
  }
  const lines = [];
  for (const [drv, seed] of [['mittel', 1], ['mittel', 3], ['zuegig', 2], ['zuegig', 4]]) {
    const S = makeStream({ driver: DRIVERS[drv], seed, endless: true, album: albumOf(30) });
    const g = S.game;
    let at = null;
    let erste = null;
    let arr = null;
    let da = null; // die Reiseuhr, wenn „Fernziel erreicht“ am Rand steht
    for (let t = 0; t < 4800; t++) {
      S.step(1);
      if (erste === null && !g.navi.opening) erste = g.t;
      if (!at && g.navi.fernN) at = { t: g.t, karte: fernAnkunft(g.clock, g.navi.clockSecs()), phase: g.auction.phase, target: g.navi.target, bid: g.navi.bid, secs: g.navi.trip.whatIf(g.navi.target.place).secs, to: bidSecs(g.navi.trip.distances(false).toPlace(g.navi.target.place)) };
      if (at && g.navi.reached === at.target) arr ??= g.t;
      if (da === null && S.log.toast.some((x) => /^🌍 Fernziel erreicht/.test(x.text))) da = g.clock;
      if (arr !== null && g.t > arr + 25) break;
    }
    const name = `${drv} ${seed}`;
    ok(g.navi.fernN === 1 && at, `${name}: ${g.navi.fernN} Fernziele`);
    if (!at) continue;
    ok(erste !== null && at.t > erste, `${name}: Fernziel in der ersten Runde (${at.t.toFixed(0)} s)`);
    ok(at.bid >= Math.min(...FERNZIEL.gebot), `${name}: Gebot ${at.bid} €`);
    ok(at.to >= FERNZIEL.secs[0] && at.to <= FERNZIEL.secs[1] && at.secs >= FERNZIEL.secs[0] * 0.9, `${name}: ${at.target.name} ${(at.to / 60).toFixed(0)} min laut Karte, ${(at.secs / 60).toFixed(0)} min laut Fahrt`);
    ok(at.phase === 'fest', `${name}: kein Zuschlag mit dem Fernziel (${at.phase})`);
    const toast = S.log.toast.find((x) => /^🌍 Fernziel!/.test(x.text));
    const james = S.log.chat.find((m) => m.bot === 'james' && /FERNZIEL!/.test(m.text));
    const zu = S.log.chat.find((m) => m.bot === 'james' && /Ein Fernziel bekommt den Zuschlag sofort/.test(m.text));
    const omi = S.log.say.find((x) => x.voice === 'board' && x.text.startsWith('Fernziel: ' + at.target.name));
    ok(toast && james && zu && omi, `${name}: Ankündigung Rand ${!!toast}, James ${!!james}, Zuschlag ${!!zu}, OMI ${!!omi}`);
    // Rand und OMI nennen die Ankunft auf der Reiseuhr, dieselbe Minute wie das Kärtchen des Navis (navview.js
    // drawBottom: Uhr plus Reisezeit des Rests, abgerundet) – nicht Minuten echter Fahrt (Entscheidung des Eigentümers
    // 20.12.2026 zu Code-Audit 11 R35, Frage 1: „Ankunft auf der Reiseuhr“). Gemessen am Ende der Sekunde des Gebots:
    // Die Reiseuhr läuft schneller, die Ankunft steht – eine Minute Spiel für die Rundung.
    const uhr = (m) => m.slice(0, 2) * 60 + +m.slice(3);
    const nah = (m) => Math.min(Math.abs(m - at.karte), 1440 - Math.abs(m - at.karte)) <= 1;
    const rand = toast && /· Ankunft (\d\d:\d\d)$/.exec(toast.text);
    const gesagt = omi && /^Fernziel: .+\. Ankunft gegen (\d{1,2}):(\d\d) Uhr\. /.exec(omi.text);
    ok(rand && nah(uhr(rand[1])), `${name}: Rand „${toast && toast.text}“, das Navi zeigt Ankunft ${fmtClock(at.karte)}`);
    ok(gesagt && nah(gesagt[1] * 60 + +gesagt[2]) && !/Minuten/.test(omi.text), `${name}: OMI „${omi && omi.text}“, das Navi zeigt Ankunft ${fmtClock(at.karte)}`);
    // (nach dem Gedankenstrich klein weiter – Code-Audit 11 R25-M2: „sofort – Das Ziel steht fest“)
    for (const m of S.log.chat) ok(!GROSS_NACH_STRICH.test(m.text), `${name}: Großschreibung nach dem Gedankenstrich: ${m.text}`);
    // (kein Rennen: Das Fernziel kommt aus einem ruhigen Gebot oder ersetzt das erste eines Chaos, das damit nicht
    // beginnt – Code-Audit 11 R25-M3: „Das Rennen ist entschieden. Ein Fernziel bekommt den Zuschlag sofort …“)
    ok(zu && !/Rennen/.test(zu.text), `${name}: Der Fernziel-Zuschlag spricht von einem Rennen: ${zu && zu.text}`);
    const weit = S.log.chat.filter((m) => !m.bot && m.t >= at.t && m.t < at.t + 6).length;
    ok(weit >= 4, `${name}: der Chat feiert nicht (${weit} Zeilen)`);
    const danach = S.log.chat.filter((m) => m.bot === 'james' && / bietet /.test(m.text) && m.t > at.t + 0.5 && g.navi.reached === at.target && m.t < (S.log.toast.find((x) => /Fernziel erreicht/.test(x.text))?.t ?? Infinity));
    ok(danach.length === 0, `${name}: Fernziel überboten: ${danach.map((m) => m.text).join(' | ')}`);
    const angekommen = S.log.toast.find((x) => /^🌍 Fernziel erreicht/.test(x.text));
    const spenden = S.log.chat.filter((m) => angekommen && m.bot === 'james' && /^Ortsspende von/.test(m.text) && m.t >= angekommen.t && m.t < angekommen.t + 20).length;
    ok(angekommen && spenden >= 2, `${name}: Ankunft ${!!angekommen}, ${spenden} Ortsspenden`);
    // … und gefeiert wird die Uhrzeit, die OMI, Rand und Navi angekündigt haben, nicht Minuten echter Fahrt. (Code-Audit 11
    // R78-A20, 24.12.2026: In Sirmione war die Ankunft für 16:20 angekündigt, und um 16:27 hieß es „nach 31 Minuten“)
    const um = angekommen && / um (\d\d:\d\d) · doppelte Ortsspenden$/.exec(angekommen.text);
    const ab = um && Math.abs(uhr(um[1]) - Math.floor(da % 1440));
    ok(um && Math.min(ab, 1440 - ab) <= 2 && !/Minuten/.test(angekommen.text), `${name}: „${angekommen && angekommen.text}“, auf der Reiseuhr ist es ${da === null ? '–' : fmtClock(da)}`);
    lines.push(`${name}: ${at.target.name} für ${at.bid} € nach ${(at.t / 60).toFixed(0)} min, ${(at.secs / 60).toFixed(0)} min Fahrt, Navi Ankunft ${fmtClock(at.karte)}, ${toast ? toast.text.replace(/^.* · /, 'Rand ') : '–'}, OMI ${gesagt ? gesagt[1] + ':' + gesagt[2] : '–'}${angekommen ? `, erreicht nach ${((angekommen.t - at.t) / 60).toFixed(0)} min` : ''}`);
  }
  console.log('  ' + lines.join('\n  '));
}

// --- 3. Schon besuchte Fernziele seltener ----------------------------------------------------------------------------
console.log('3. Besuchte Fernziele seltener:');
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true, album: albumOf(30) });
  S.step(700);
  const nv = S.game.navi;
  // ein fester Zufall und eine Fahrt, die jede Schätzung der Karte bestätigt: Gezählt wird nur die Wahl
  let k = 0;
  const rnd = () => ((k = (k * 1103515245 + 12345) % 2147483648) / 2147483648);
  const trip = nv.trip;
  const whatIf = trip.whatIf;
  trip.whatIf = () => ({ secs: FERNZIEL.secs[0] + 60 });
  const count = () => {
    const n = new Map();
    for (let i = 0; i < 600; i++) {
      const f = nv.fernZiel(rnd);
      if (f) n.set(f.t.place, (n.get(f.t.place) || 0) + 1);
    }
    return n;
  };
  const vorher = count();
  const alle = [...vorher.keys()];
  const halb = alle.filter((_, i) => i % 2 === 0);
  for (const i of halb) nv.albumOrte.add(places[i].key);
  const nachher = count();
  trip.whatIf = whatIf;
  const anteil = (m) => halb.reduce((a, i) => a + (m.get(i) || 0), 0) / Math.max(1, [...m.values()].reduce((a, b) => a + b, 0));
  ok(alle.length >= 6, `nur ${alle.length} Fernziele zur Wahl`);
  ok(anteil(nachher) < anteil(vorher) * 0.3, `besuchte Hälfte: vorher ${(100 * anteil(vorher)).toFixed(0)} %, nachher ${(100 * anteil(nachher)).toFixed(0)} %`);
  console.log(`  ${alle.length} Fernziele zur Wahl; die Hälfte ins Album gelegt: ihr Anteil ${(100 * anteil(vorher)).toFixed(0)} % → ${(100 * anteil(nachher)).toFixed(0)} %`);
}

// --- 4. Ohne Zwang selten ---------------------------------------------------------------------------------------------
// In wie vielen Streams eins kommt, streut stark: In sieben Läufen waren es null bis vier von sechs, im Schnitt gut ein
// Drittel. Bis zum 22.12.2026 war der Prüfstand ab fünf rot, rechnerisch in jeder dreizehnten Nacht. Gezählt wird deshalb,
// was dahintersteht: bei wie vielen Geboten eins kommen darf (fernFrei) und wie oft der Würfel dort trifft. Dafür gibt
// fernZiel hier keins her: Der Stream läuft weiter wie ohne, und jedes solche Gebot zählt. Dass es höchstens eins je
// Stream gibt, prüft Teil 1.
console.log('4. Selten:');
FERNZIEL.chance = CHANCE;
{
  let frei = 0;
  let treffer = 0;
  let anteil = 0;
  const keime = [11, 12, 13, 14, 15, 16];
  for (const seed of keime) {
    const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true, album: albumOf(40) });
    const nv = S.game.navi;
    const fernFrei = nv.fernFrei.bind(nv);
    let hier = 0;
    nv.fernFrei = () => {
      const darf = fernFrei();
      if (darf) hier++;
      return darf;
    };
    nv.fernZiel = () => {
      treffer++;
      return null;
    };
    S.step(3600);
    frei += hier;
    anteil += (1 - (1 - CHANCE) ** hier) / keime.length;
  }
  // (viereinhalb Standardfehler über dem Erwarteten, dazu eins, weil hier nur wenige erwartet werden)
  const grenze = frei * CHANCE + 4.5 * Math.sqrt(frei * CHANCE * (1 - CHANCE)) + 1;
  ok(frei >= 15, `nur ${frei} Gebote in ${keime.length} Stunden, bei denen ein Fernziel kommen darf (der Fall prüft wenig)`);
  ok(treffer <= grenze, `${treffer} Fernziele auf ${frei} Gebote (erwartet ${(frei * CHANCE).toFixed(1)}, höchstens ${grenze.toFixed(1)})`);
  // (gemessen 25 bis 30 %. Nach unten gilt es auch: Ohne diese Grenze war der Prüfstand mit chance 0 grün, Fund von Codex)
  ok(anteil >= 0.1 && anteil <= 0.5, `ein Fernziel in ${(100 * anteil).toFixed(0)} % der Streams zu 60 Minuten (selten, aber nicht nie)`);
  console.log(`  ${frei} Gebote in ${keime.length} Streams zu 60 Minuten, bei denen eins kommen darf; der Würfel traf ${treffer}×. In ${(100 * anteil).toFixed(0)} % der Streams kommt eins`);
}

// --- 5. Was am Rand zu einem neuen Ziel gehört -------------------------------------------------------------------------
// (Code-Audit 11 R78-A26, 24.12.2026: Beim Fernziel und bei einem Ziel, das OMI erst mit dem Zuschlag ansagt, fehlten der
// Hinweis zum Ort und „Bitte wenden“.) Gebaut: ein Ziel mit Hinweis, und die Route führt zurück (wende) oder nicht.
console.log('5. Hinweis zum Ort und „Bitte wenden“:');
{
  // (alt: Der Bieter hat das Ziel schon ins Navi gesetzt)
  const gebot = (g, t) => g.navi.overbid(g.player.s, 'Gerda', 10, t);
  const WEGE = {
    Gebot: (g, t) => {
      g.bidPlan = { kind: 'step', increment: 10, delay: 0 };
      g.pickBidTarget = () => t;
      g.eco.nextBid = () => ({ kind: 'step', increment: 10, delay: 60 });
      g.changeNavi(false);
    },
    Glücksrad: (g, t) => g.wheelTarget('Gerda', t),
    Fernziel: (g, t) => {
      gebot(g, t);
      g.fernziel(t, 'Gerda');
    },
    'Zuschlag, OMI schwieg bisher': (g, t) => {
      gebot(g, t);
      g.zuschlag();
    },
  };
  const zeilen = [];
  const WENDE = new Set(CHAT.ortWende.map(untag));
  for (const [name, weg] of Object.entries(WEGE)) {
    for (const wende of [true, false]) {
      const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
      const g = S.game;
      S.step(20);
      const nv = g.navi;
      nv.opening = false;
      nv.fernFrei = () => false;
      const t = nv.targets.find((x) => x.note && x !== nv.target && x.place !== nv.trip.home);
      const guidance = nv.trip.guidance.bind(nv.trip);
      nv.trip.guidance = () => {
        const r = guidance();
        return { ...r, type: 'exit', then: { ...r.then, wende } };
      };
      const vor = S.log.toast.length;
      const vorChat = S.log.chat.length;
      weg(g, t);
      g.T.bid = 99;
      ok(nv.target === t, `${name}: ${t.name} steht nicht im Navi`);
      S.step(6);
      // … und der Zuschlag auf ein Ziel, das OMI schon angesagt hat, sagt es nicht noch einmal
      if (g.auction.phase === 'offen') g.zuschlag();
      S.step(6);
      const rand = S.log.toast.slice(vor).map((x) => x.text);
      const ort = rand.filter((x) => x.startsWith('📍 '));
      const zurueck = rand.filter((x) => /„Bitte wenden“/.test(x));
      ok(ort.length === 1 && ort[0] === '📍 ' + t.note, `${name}: Hinweis zu ${t.name} am Rand ${ort.length}-mal (${ort.join(' | ')})`);
      ok(zurueck.length === (wende ? 1 : 0), `${name}, ${wende ? 'die Route führt zurück' : 'die Route führt voraus'}: „Bitte wenden“ steht ${zurueck.length}-mal am Rand`);
      // … und der Chat antwortet erst darauf (Audit 11 R82-A35: „Wenn möglich, bitte wenden. OMI hat gesprochen 😂“ stand
      // zwei Sekunden vor dem Navi da)
      const tafel = S.log.toast.slice(vor).find((x) => /„Bitte wenden“/.test(x.text));
      const dazu = S.log.chat.slice(vorChat).filter((m) => !m.bot && WENDE.has(m.text));
      ok(dazu.every((m) => tafel && m.t > tafel.t) && dazu.length === (wende && name === 'Gebot' ? 1 : 0), `${name}, ${wende ? 'die Route führt zurück' : 'die Route führt voraus'}: Das Navi sagt „Bitte wenden“ ${tafel ? `bei ${tafel.t.toFixed(1)} s` : 'nicht'}, der Chat ${dazu.map((m) => `bei ${m.t.toFixed(1)} s „${m.text}“`).join(' · ') || 'nichts dazu'}`);
      if (wende) zeilen.push(`${name}: ${ort[0]}`);
    }
  }
  console.log('  ' + zeilen.join('\n  '));

  // Der Aufruf von toast reicht nicht: Bis die Warnung im Bild ist, können
  // andere Meldungen davorstehen oder die Ausfahrt schon genommen sein.
  const { installHud } = await import('./lib/fakedom.mjs');
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  for (const fall of ['nah', 'wartet', 'vorbei']) {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
    const g = S.game;
    S.step(20);
    const nv = g.navi;
    nv.opening = false;
    nv.fernFrei = () => false;
    const t = nv.targets.find((x) => !x.note && x !== nv.target && x.place !== nv.trip.home);
    const hud = new UI(document.createElement('div'));
    for (const k of ['toast', 'dropKey', 'noticeBusy']) g.ui[k] = hud[k].bind(hud);
    if (fall !== 'nah') for (let i = 0; i < 3; i++) hud.toast('Wartet ' + i, 'bad');
    let wende = true;
    const guidance = nv.trip.guidance.bind(nv.trip);
    nv.trip.guidance = () => ({ ...guidance(), dist: 3 * g.player.speed, type: 'exit', then: { wende } });
    const vor = S.log.chat.length;
    WEGE.Gebot(g, t);
    g.T.bid = 99;
    let sichtbar = null;
    let alt = false;
    for (let i = 0; i < 15 * 30; i++) {
      if (i === 3 * 30 && fall !== 'wartet') wende = false;
      S.step(S.DT);
      hud.tickNotices(S.DT);
      if (hud.notice?.text.includes('„Bitte wenden“')) {
        sichtbar ??= g.t;
        if (!wende) alt = true;
      }
    }
    const dazu = S.log.chat.slice(vor).filter((m) => WENDE.has(m.text));
    ok(!alt && (fall === 'vorbei' ? sichtbar === null && !dazu.length : sichtbar !== null && dazu.length === 1 && dazu[0].t >= sichtbar + 1.4),
      `Bitte wenden (${fall}): sichtbar ab ${sichtbar}, noch auf der Rampe ${alt}, Chat bei ${dazu.map((m) => m.t)}`);
  }
}

console.log(fails ? `fernziel-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `fernziel-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
