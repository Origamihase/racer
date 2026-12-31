// Prüfstand „Hey OMI“ (Besitzer, 08.12.2026, Idee 3 aus dem Wissensarchiv: der Sitzheizungs-Troll aus dem NIO 2024):
// - die Aktion im Live-Bereich (data.js AKTIONEN heyomi): Preis wie die anderen Aktionen, kein Upgrade nötig
// - die Sätze (HEY_OMI): Wortlaut der drei Twitch-Clips, Quellen in data.js, keine Flüche, jede Bitte beginnt mit
//   „Hey OMI“, Mini Adams Satz nicht immer
// - im echten Spiel: Auf einer Fahrt kauft der Chat „Hey OMI“, James dankt, eine Sprachdurchsage liest die Bitte vor
//   (mit Karte), OMI antwortet erst danach, dann ist es auf dem Mittelbildschirm warm (screenState heizung), der Chat
//   freut sich; nie in einer Folge, und die drei Bitten kommen der Reihe nach
// - OMI wartet, solange die Bitte noch spricht (die Sprachausgabe braucht länger als geschätzt), und antwortet gar
//   nicht, wenn die Bitte verdrängt wurde
// - zwischen Bitte und Antwort spricht niemand (echte Warteschlange, hörbare Stimmen), und warm wird es erst, wenn OMI
//   antwortet
// node tools/heyomi-test.mjs
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera } from 'three';
import { Trip, J } from '../src/game/trip.js';
import { Game } from '../src/game/game.js';
import { limitsFor, Arrival, AUTO } from '../src/world/xxl/plan.js';
import { AKTIONEN, HEY_OMI, BOARD, CHAT, VOICES } from '../src/data.js';
import { HYMNE_VOR_FOLGE } from '../src/game/parts/ereignisse.js';
import { DS } from '../src/game/durchsagen.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// --- Die Aktion und ihre Sätze ---------------------------------------------------------------------------------------
const A = AKTIONEN.find((a) => a.id === 'heyomi');
ok(!!A, '„Hey OMI“ fehlt in AKTIONEN');
if (A) {
  const others = AKTIONEN.filter((a) => a !== A).map((a) => a.price);
  ok(A.name === 'Hey OMI' && !A.needs, `Aktion ${JSON.stringify(A)}`);
  ok(A.price >= Math.min(...others) && A.price <= Math.max(...others), `„Hey OMI“ kostet ${A.price} €, die anderen ${others.join('/')} €`);
}
const data = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
for (const clip of ['AbstruseMotionlessChinchillaLitty-FF6_ZQgE7cxPoiZL', 'ExcitedSlickMonitorOpieOP-GYYAI7h18zZifetp', 'SillyOilyLionKappaRoss-7dT9JErKhp1y11F3']) {
  ok(data.includes('https://clips.twitch.tv/' + clip), `Quelle ${clip} fehlt in data.js`);
}
ok(HEY_OMI.length === 3, `${HEY_OMI.length} Bitten statt der drei aus den Clips`);
const FLUCH = /schei|fuck|leck mich|arsch/i;
for (const v of HEY_OMI) {
  ok(v.bitte.startsWith('Hey OMI, '), `Bitte beginnt nicht mit „Hey OMI“: ${v.bitte}`);
  ok(['temp', 'sitz', 'beifahrer'].includes(v.heiz), `unbekannte Heizung ${v.heiz}`);
  ok(v.omi && v.omi.length <= 60, `OMIs Antwort fehlt oder zu lang: ${v.omi}`);
  ok(![v.bitte, v.omi, v.adam || ''].some((l) => FLUCH.test(l)), `Fluch im Satz: ${v.bitte}`);
}
ok(HEY_OMI.some((v) => !v.adam) && HEY_OMI.some((v) => v.adam), 'Mini Adam soll nicht immer etwas sagen');
// (so steht eine Zeile im Chat: ohne ihr Stichwort)
const JUBEL = (CHAT.heyOmi || []).map((l) => l.replace(/^\[[^\]]+\] /, ''));
ok(JUBEL.length >= 4 && JUBEL.every((l) => l.length <= 40), 'CHAT.heyOmi fehlt oder Zeilen zu lang');
ok(CHAT.heyOmi.includes('Wer trollt, der fliegt! 😂'), 'der Titel des Clips fehlt im Chat');

// --- Im Spiel --------------------------------------------------------------------------------------------------------
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const NONE = [];
const noop = () => {};
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

/**
 * Eine Fahrt über minutes Minuten mit dem Autopiloten der Prüfstände. speech: was die Sprachausgabe tut (Standard:
 * jeder Satz spricht sofort 2,5 s lang und endet ohne Meldung, wie im Prüfstand Wololo). kauf: Spielsekunden, zu denen
 * ein Zuschauer „Hey OMI“ kauft (außerhalb einer Szene), zusätzlich zu den Käufen des Chats – für Fälle, die eine Bitte
 * brauchen, statt auf einen Keim zu hoffen, bei dem der Chat sie kauft (CI-Prüfung vom 08.12.2026). hook(game): vor
 * jedem Bild; gibt es true zurück, würfelt das Spiel in diesem Bild mit dem höchsten Wurf (die Aktion des Chats ist dann
 * die letzte, die gerade geht).
 */
function drive(seed, minutes, speechFor = null, kauf = [], hook = null) {
  const offen = [...kauf];
  Math.random = mulberry32(seed);
  const trip = new Trip({ rng: Math.random });
  const arrival = new Arrival();
  arrival.hold = true;
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let ids = 0;
  const chat = [];
  const said = [];
  const cards = [];
  let game = null;
  const speech = speechFor
    ? speechFor(() => game, said)
    : loose({ say: (t, v, o) => (said.push({ t: game.t, text: t, voice: v, tv: !!game.tv }), o && o.onStart && o.onStart(2.5), 2.5), busy: false, queue: NONE, current: null });
  game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => ++ids, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(),
    sky: loose(),
    rain: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    audio: loose(),
    speech,
    ui: loose({
      chat: (m) => chat.push({ t: game.t, ...m }),
      durchsage: (label, text, dur, buyer) => (cards.push({ t: game.t, label, text, buyer, tv: !!game.tv }), { t: dur }),
    }),
    fx: loose(),
    pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => !!arrival.pending, release: () => arrival.reset(), square: () => null, town: () => null },
  });
  game.endless = true;
  game.stammSeed = seed;
  game.start({ upgrades: {}, best: {} });
  const p = game.player;
  p.s = trip.s;
  p.x = trip.x;
  p.speed = 40 / 3.6;
  const lim = { left: 0, right: 0, shoulder: 0, lanes: null, extraLane: null, vmax: Infinity, decel: 0, slack: 0, closing: 0 };
  p.lawful = true;
  const ctl = { steer: 0, throttle: 0, brake: 0, kappa: 0, grade: 0, horn: false, wiper: false, megafon: false };
  const DT = 1 / 30;
  const heat = [];
  for (let i = 0; i < (minutes * 60) / DT; i++) {
    limitsFor(trip, lim, arrival.stop(trip));
    p.setLimits(lim);
    const sec = trip.section;
    let want = J.L0;
    if (sec.kind === 'ab') {
      const f = sec.fork;
      want = 5.625;
      if (f && !f.taken && f.s - trip.s < J.decel - 10 && (f.forced || trip.planFor(f) === 'exit')) want = J.L0;
    }
    const dx = game.bau.steer(want, p.s) - (p.x + p.vx * AUTO.look);
    ctl.steer = Math.abs(dx) > AUTO.tol ? Math.max(-1, Math.min(1, dx * AUTO.gain)) : 0;
    const v = Math.min(lim.vmax, game.bau.zoneLimit(p.s), 140 / 3.6);
    ctl.throttle = p.speed < v - 0.5 ? 1 : 0;
    ctl.brake = p.speed > v + 3 ? 0.4 : 0;
    game.offAutobahn = sec.kind !== 'ab';
    if (offen.length && game.t >= offen[0] && !game.tv && !game.charging && !game.automat) {
      offen.shift();
      game.heyOmi('Prüfstand');
    }
    const before = { ...game.heizung };
    const zufall = Math.random;
    if (hook && hook(game)) Math.random = () => 0.9999;
    game.update(DT, ctl, camera);
    Math.random = zufall;
    for (const k of Object.keys(game.heizung)) if (game.heizung[k] && !before[k]) heat.push({ t: game.t, k });
    p.battery = 100;
    if (game.over) break;
    const evs = trip.update(p.s, p.x);
    for (const e of evs) game.onTrip(e);
    const rest = arrival.update(trip, evs, p.speed);
    if (rest) game.onTrip(rest);
  }
  return { game, chat, said, cards, heat };
}

const BITTEN = HEY_OMI.map((v) => v.bitte);
{
  let bought = 0;
  let answered = 0;
  let cheered = 0;
  let adam = 0;
  // (vier Streams, und weitere, bis drei Käufe geprüft sind: In 40 Streams kaufte ihn je zweimal keiner, elfmal einer,
  // achtmal zwei und neunzehnmal drei. In einem von 700 Läufen wären es in vieren nur zwei Käufe, 22.12.2026)
  let streams = 0;
  for (const seed of [11, 4242, 90001, 7, 12, 13, 14, 15]) {
    if (streams >= 4 && bought >= 3) break;
    streams++;
    const { game, chat, said, cards, heat } = drive(seed, 30);
    const thanks = chat.filter((m) => m.name === 'James' && /»Hey OMI«/.test(m.text));
    bought += thanks.length;
    const bitten = said.filter((s) => BITTEN.includes(s.text));
    ok(bitten.length <= thanks.length, `Saat ${seed}: ${bitten.length} Bitten bei ${thanks.length} Käufen`);
    ok(cards.filter((c) => BITTEN.includes(c.text)).length === bitten.length, `Saat ${seed}: nicht jede Bitte hat ihre Karte`);
    // (der Reihe nach, jede höchstens einmal; fand eine keine ruhige Lücke, entfällt sie)
    const order = bitten.map((b) => BITTEN.indexOf(b.text));
    ok(order.every((k, i) => !i || k > order[i - 1]), `Saat ${seed}: Bitten nicht der Reihe nach (${order.join(', ')})`);
    bitten.forEach((b, i) => {
      const v = HEY_OMI[order[i]];
      ok(!b.tv, `Saat ${seed}: Bitte mitten in einer Folge`);
      ok(['kassandra', 'weronika', 'karla', 'william'].includes(b.voice) && VOICES[b.voice], `Saat ${seed}: Bitte mit Stimme ${b.voice}`);
      const card = cards.find((c) => c.text === b.text && Math.abs(c.t - b.t) < 0.01);
      ok(card && card.label === VOICES[b.voice].label && card.buyer, `Saat ${seed}: Karte der Bitte ohne Stimme oder Spender`);
      // OMIs Antwort erst, wenn die Bitte verklungen ist (2,5 s), und vor der nächsten Bitte
      const next = bitten[i + 1]?.t ?? Infinity;
      const omi = said.find((s) => s.voice === 'board' && s.text === v.omi && s.t > b.t && s.t < next);
      if (!omi) return; // (eine Szene kam dazwischen: dann entfällt die Antwort)
      answered++;
      ok(omi.t >= b.t + 2.5, `Saat ${seed}: OMI antwortet ${(omi.t - b.t).toFixed(2)} s nach der Bitte, mitten hinein`);
      ok(omi.t < b.t + 6, `Saat ${seed}: OMI antwortet erst ${(omi.t - b.t).toFixed(1)} s nach der Bitte`);
      ok(heat.some((h) => h.k === v.heiz && h.t >= b.t && h.t <= omi.t + 0.1) || heat.every((h) => h.k !== v.heiz || h.t < b.t), `Saat ${seed}: ${v.heiz} nicht geheizt`);
      ok(game.heizung[v.heiz], `Saat ${seed}: Heizung ${v.heiz} am Ende aus`);
      if (chat.some((m) => m.t > omi.t - 0.5 && m.t < omi.t + 4 && JUBEL.includes(m.text))) cheered++;
      if (v.adam && said.some((s) => s.voice === 'adam' && s.text === v.adam && s.t > omi.t && s.t < omi.t + 5)) adam++;
    });
    ok(game.screenState().heizung === game.heizung, `Saat ${seed}: Mittelbildschirm kennt die Heizung nicht`);
    ok((game.breakdown.Aktionen || 0) >= thanks.length * (A?.price || 0) - 1e-6, `Saat ${seed}: Aktionen nicht verbucht`);
    // ein neuer Stream: wieder kalt, und es beginnt mit der ersten Bitte
    game.start({ upgrades: {}, best: {} });
    ok(!game.heizung.temp && !game.heizung.sitz && !game.heizung.beifahrer && game.heyOmiN === 0, `Saat ${seed}: neuer Stream noch geheizt`);
  }
  ok(bought >= 3, `nur ${bought}× „Hey OMI“ in ${streams} Streams zu 30 min`);
  ok(answered >= Math.ceil(bought * 0.6), `OMI antwortet nur ${answered}× auf ${bought} Käufe`);
  ok(cheered >= Math.ceil(answered / 2), `Chat freut sich nur ${cheered}× bei ${answered} Antworten`);
  console.log(`  ${bought}× „Hey OMI“ gekauft, ${answered}× antwortet OMI, ${cheered}× freut sich der Chat, ${adam}× sagt Mini Adam etwas`);
}

// --- OMI wartet auf das Ende der Bitte, und eine verdrängte Bitte bekommt keine Antwort ---------------------------------
{
  // eine Sprachausgabe, die länger spricht als geschätzt (current bleibt 6 s stehen) und das Ende meldet (onEnd)
  const slow = (G, said) => {
    const sp = {
      busy: false,
      queue: [],
      current: null,
      say(text, voice, o = {}) {
        const g = G();
        said.push({ t: g.t, text, voice });
        if (!BITTEN.includes(text)) return 1;
        sp.current = { text, opts: o };
        o.onStart && o.onStart(2.5);
        g.later(6, () => {
          sp.current = null;
          o.onEnd && o.onEnd();
        });
        return 2.5;
      },
    };
    return new Proxy(sp, { get: (t, k) => (k in t ? t[k] : noop) });
  };
  const { said } = drive(4242, 30, slow, [90, 420]);
  const bitten = said.filter((s) => BITTEN.includes(s.text));
  ok(bitten.length > 0, 'langsame Sprachausgabe: keine Bitte');
  for (const b of bitten) {
    const v = HEY_OMI.find((x) => x.bitte === b.text);
    const omi = said.find((s) => s.voice === 'board' && s.text === v.omi && s.t > b.t && s.t < b.t + 12);
    if (omi) ok(omi.t >= b.t + 6, `langsame Sprachausgabe: OMI fällt der Bitte nach ${(omi.t - b.t).toFixed(1)} s ins Wort`);
  }
  // verdrängt: Die Sprachausgabe wirft die Bitte gleich wieder hinaus (onDrop, dann onEnd)
  const drop = (G, said) =>
    new Proxy(
      {
        busy: false,
        queue: NONE,
        current: null,
        say(text, voice, o = {}) {
          said.push({ t: G().t, text, voice });
          o.onStart && o.onStart(2.5);
          if (BITTEN.includes(text)) {
            o.onDrop && o.onDrop();
            o.onEnd && o.onEnd();
          }
          return 2.5;
        },
      },
      { get: (t, k) => (k in t ? t[k] : noop) },
    );
  const r = drive(4242, 30, drop, [90, 420]);
  ok(r.said.some((s) => BITTEN.includes(s.text)), 'verdrängt: keine Bitte');
  ok(!r.said.some((s) => s.voice === 'board' && HEY_OMI.some((v) => v.omi === s.text && v.omi !== 'Kein Problem.')), 'OMI antwortet auf eine verdrängte Bitte');
  ok(!r.game.heizung.temp && !r.game.heizung.sitz && !r.game.heizung.beifahrer, 'verdrängte Bitte heizt trotzdem');
}

// --- Zwischen Bitte und Antwort spricht niemand (Code-Audit 11 R81-A24) --------------------------------------------------
// Beim Mitlesen eines Streams (30.12.2026): „Hey OMI, mir ist richtig kalt. …“, und OMI sagte „Entschuldigung. Der
// automatische Scheibenwischer ist noch in der Beta.“ Der Satz wartete hinter der Bitte, und die Antwort stellte sich erst
// 0,4 s nach ihrem Ende an. Warm war es da schon, und der Chat jubelte. Hier wartet er bei jeder Bitte.
{
  const { DRIVERS, makeStream } = await import('./stream-sim.mjs');
  const { mitStimme } = await import('./lib/stimme.mjs');
  const wischer = BOARD.wiperSorry[0];
  const abstand = [];
  HEY_OMI.forEach((v, nr) => {
    // (tempo: Die Stimme spricht schneller oder langsamer als geschätzt)
    for (const stimme of [{ tempo: 0.8 }, { tempo: 1.3 }, { stumm: true }]) {
      const wo = `„${v.bitte.slice(0, 32)}…“, ${JSON.stringify(stimme)}`;
      mitStimme(({ spricht, takt }) => {
        const S = makeStream({ seed: 7, driver: DRIVERS.zuegig, endless: true });
        const g = S.game;
        const gesagt = spricht(g);
        const jubel = [];
        const { chat } = g;
        g.chat = function (text, ...rest) {
          if (JUBEL.includes(text)) jubel.push(g.t);
          return chat.call(this, text, ...rest);
        };
        // (sonst kauft hier niemand etwas, die Ausfahrten sind weit, und es bleibt trocken: „Regen erkannt“ ist wichtig und
        // darf vor Mini Adams Staunen, wenn es schon länger wartet)
        const bild = () => {
          g.T.trunk = 60;
          g.weather.cool = 600;
          S.step(S.DT);
          takt();
        };
        while (g.t < 40 || g.navi.driveSecs() < 90 || !g.heyOmiKaufbar()) {
          bild();
          if (g.t > 900) break;
        }
        g.heyOmiN = nr;
        g.heyOmi('Prüfstand');
        const hoert = (text) => gesagt.find((s) => s.text === text);
        const bis = (fertig, sek) => {
          for (const ende = g.t + sek; g.t < ende && !fertig(); ) bild();
        };
        bis(() => hoert(v.bitte), 300);
        const bitte = hoert(v.bitte);
        ok(!!bitte, `${wo}: Die Bitte spricht fünf Minuten lang nicht`);
        if (!bitte) return;
        g.say(wischer, 'worried', { priority: false });
        let warm = Infinity;
        bis(() => (warm === Infinity && g.heizung[v.heiz] && (warm = g.t), hoert(v.omi)?.bis && (!v.adam || hoert(v.adam))), 40);
        const danach = gesagt.slice(gesagt.indexOf(bitte) + 1).map((s) => s.text);
        ok(danach[0] === v.omi, `${wo}: Nach der Bitte kommt „${danach[0]}“ statt OMIs Antwort`);
        ok(!v.adam || danach[1] === v.adam, `${wo}: Nach OMIs Antwort kommt „${danach[1]}“ statt Mini Adams Staunen`);
        const omi = hoert(v.omi);
        if (!omi) return;
        abstand.push(omi.von - bitte.bis);
        ok(omi.von - bitte.bis < 1.6, `${wo}: OMI antwortet erst ${(omi.von - bitte.bis).toFixed(1)} s nach der Bitte`);
        ok(warm >= omi.von && warm < omi.von + 0.1, `${wo}: Warm wird es ${(warm - omi.von).toFixed(1)} s nach OMIs Antwort`);
        bis(() => false, 3);
        ok(jubel.length === 3 && jubel.every((t) => t >= omi.von), `${wo}: Der Chat jubelt ${jubel.map((t) => (t - omi.von).toFixed(1)).join(', ')} s nach dem Beginn der Antwort`);
        // (und er jubelt über das, was jetzt heizt: Nach der ersten Bitte schrieb er „Sitzheizung Stufe 3 🥵“. R84-A128)
        const zeilen = Array.from({ length: 300 }, () => g.chatLine(CHAT.heyOmi)).filter((l) => /sitz/i.test(l));
        ok(v.heiz === 'temp' ? !zeilen.length : zeilen.length > 0, `${wo}: Es heizt ${v.heiz}, und ${zeilen.length} von 300 Zeilen nennen den Sitz („${zeilen[0]}“)`);
      }, stimme);
    }
  });
  console.log(`  mit hörbarer Stimme: OMI antwortet ${Math.min(...abstand).toFixed(1)} bis ${Math.max(...abstand).toFixed(1)} s nach dem Ende der Bitte, vor allem, was wartet`);
}

// --- Kurz vor einer Folge kauft niemand „Hey OMI“ (Code-Audit 11 R42-S1) -------------------------------------------------
// Die Bitte spricht nicht kurz vor dem Brunnen und nie in die Folge – beginnt die, entfällt sie. Zwölf Sekunden vor der
// Folge gekauft, war sie bezahlt, die Bitte des Streams verbraucht und nie zu hören. Hier kauft der Chat auf dem echten
// Weg (Aktion des Live-Bereichs, updateEvents) einmal kurz vor der Folge und einmal weit davor: Wer für »Hey OMI« dankt,
// muss die Bitte danach hören.
{
  const MINUTEN = 12;
  let weit = 0;
  const geprueft = { nah: 0, ziel: 0, weit: 0 };
  // (ziel: knapp vor der Sperre am Ziel, aber noch mehr als HYMNE_VOR_FOLGE vor der Folge – selten, die Navi-Zeit bis zur
  // Folge kennt das Spiel meist erst auf dem letzten Stück; gezählt, nicht verlangt)
  // (sechs Streams, und weitere, bis genug Käufe geprüft sind: Mit 40 Verschiebungen waren es in sechsen immer sechs kurz
  // vor einer Folge und drei bis sechs weit davor, 22.12.2026)
  let streams = 0;
  for (const seed of [11, 4242, 90001, 7, 5, 99, 12, 13, 14, 15]) {
    if (streams >= 6 && geprueft.nah >= 4 && weit >= 3) break;
    streams++;
    for (const lage of ['nah', 'ziel', 'weit']) {
      const K = { t: null, n0: 0, fi: 0, ds: 0 };
      const passt = (g) =>
        lage === 'nah'
          ? g.folgeIn() < 12
          : lage === 'ziel'
            ? g.folgeIn() >= HYMNE_VOR_FOLGE && g.navi.driveSecs() < DS.goal + 8
            : g.folgeIn() === Infinity && g.navi.driveSecs() > 120 && !g.ds.pending && !g.ds.extra && g.t - g.said.t > 30;
      // (in der letzten Minute kauft niemand: Die Bitte wartet bis zu 40 s auf eine ruhige Lücke, extraDurchsage wait, und die
      // Fahrt wäre vorher zu Ende. Probe-Merge von #376, #378, #379 und #380, 23.12.2026, Saat 5: gekauft nach 714 von 720 s)
      const hook = (g) => {
        if (K.t !== null || g.t < 60 || g.t > MINUTEN * 60 - 60 || g.player.s < 2500 || g.tv || g.charging || g.automat || g.halt || g.navi.stopping || !g.navi.target) return false;
        if (!passt(g)) return false;
        K.t = g.t;
        // (ein Stream hat drei Bitten, und der Chat kauft sie auch von selbst: Waren alle drei schon weg, gab es hier
        // nichts mehr zu kaufen. Eine bleibt frei. Rüttel-Probe, 22.12.2026, Verschiebung 5)
        K.n0 = g.heyOmiN = Math.min(g.heyOmiN, HEY_OMI.length - 1);
        K.fi = g.folgeIn();
        K.ds = g.navi.driveSecs();
        g.T.trunk = 0;
        return true;
      };
      const { chat, said, game } = drive(seed, MINUTEN, null, [], hook);
      if (K.t === null) continue;
      geprueft[lage]++;
      const dank = chat.some((m) => m.name === 'James' && /»Hey OMI«/.test(m.text) && m.t >= K.t && m.t < K.t + 0.1);
      const bitte = said.some((s) => s.text === HEY_OMI[K.n0].bitte && s.t >= K.t);
      if (lage !== 'weit') {
        ok(!dank || bitte, `Saat ${seed}: »Hey OMI« gekauft (Folge in ${K.fi.toFixed(1)} s, Fahrzeit zum Ziel ${K.ds.toFixed(1)} s), die Bitte nie zu hören (Bitte des Streams verbraucht: ${game.heyOmiN > K.n0})`);
      } else if (dank) {
        weit++;
        ok(bitte, `Saat ${seed}: »Hey OMI« weit vor der Folge gekauft, die Bitte nie zu hören`);
      }
    }
  }
  console.log(`  geprüft: ${geprueft.nah}× kurz vor der Folge, ${geprueft.ziel}× knapp vor der Sperre am Ziel, ${geprueft.weit}× weit davor (${weit}× gekauft)`);
  ok(geprueft.nah >= 4, `nur ${geprueft.nah} Käufe kurz vor einer Folge geprüft`);
  ok(weit >= 3, `nur ${weit}× »Hey OMI« weit vor einer Folge gekauft (der Prüfstand kauft sie nicht mehr)`);
}

console.log(`heyomi-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
