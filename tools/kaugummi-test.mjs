// Prüfstand der Kaugummiautomaten-Sidequest (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute
// Sidequest“, zum Vorschlag „Das klingt gut“):
//   1. Plan der Welt: nur deutsche Orte, rund ein Drittel, fest je Ort; die drei echten (Gifhorn, Alsfeld mit der
//      kaputten rechten Säule, Borken (Hessen) mit dem Siebenfachen aus Dillich); Abstand zu Platz, Ladepark & Co.
//   2. Runde: anhalten, K, Ziehungen aus der Kasse (Rechnung „Kaugummiautomat“), Ausgang der Wiki-Wetten
//   3. Die Wette gilt immer: geschafft als Spende, sonst ohne eigenes Geld; die Hupe ist dieselbe Taste wie K
//   4. Start, Uhr und Fristen; drückt niemand, zieht Mini Adam selbst, und nie steht etwas still
//   5. Im Minus bleibt der Automat zu; Alsfeld: aus der rechten Säule kommt nie etwas
//   6. Kaugummi-Heft im Spielstand (cleanHeft), welche Wette dran ist, Zufall je Stream (gleiche Saat, gleiche Runde)
//   7. Im Spiel: Taste, Knopf, Rechnung, Abspann, Szenen ruhen; Automaten-TV; der Tipp vorweg
//   8. Das Heft im Album   9. Was der Rand sagt, steht dort auch, und was die Tafel zeigt
// Mischung, Zufall, Auszahlungen und Gleichheit der Folgen: tools/farbwette-test.mjs.
import { readFileSync } from 'node:fs';
import { Trip, PROFILES } from '../src/game/trip.js';
import { findPlace, places, townLen, spotIn } from '../src/map/graph.js';
import { postAt, PARK_STOP_AFTER } from '../src/map/parks.js';
import { autoTarget, squareOf } from '../src/world/xxl/plan.js';
import { chargeOf } from '../src/world/xxl/charge.js';
import { camerasOf } from '../src/world/xxl/blitzer.js';
import { AUTOMAT, ECHT, KAMMER, automatOf, automatenOrte, hatAutomat, nebenAutomat, automatFrei } from '../src/world/xxl/kaugummi.js';
import { Kaugummi, KG, KG_WETTEN, KG_TEXT, AUTOMATEN_TV, TIPP, HEFT_KAMMERN, heftCounts, dingName } from '../src/game/kaugummi.js';
import { KG_KAPUTT, FARBWETTEN, DILLICH } from '../src/game/kaugummiwetten.js';
import { REDE } from '../src/game/automatenrede.js';
import { Arrival } from '../src/world/xxl/plan.js';
import { cleanHeft, heftOf } from '../src/game/kaugummiheft.js';
import { FINES, WETTEN_LINES, viewerNameAt, fillTemplate, VOICES } from '../src/data.js';
import { fmtEuro } from '../src/util.js';
import { CHEER } from '../src/game/economy.js';
import { WETTEN } from '../src/game/wetten.js';
import { ACTIONS, PAD_BUTTONS } from '../src/input.js';
import { keyName, padName, setKeyLayout } from '../src/ui/controls.js';
import { AKTIONEN, TOUCH_BUTTONS } from '../src/ui/touch.js';
import { mulberry32, makeStream } from './stream-sim.mjs';
import { Speech, estimateSpeech, SATZ_PAUSE, aussprache } from '../src/speech.js';
import { installDom, node, all } from './lib/fakedom.mjs';
import { automatIn, host, runde } from './lib/kaugummirunde.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { Studio } from '../src/game/studio.js';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

// --- 1. Plan der Welt -------------------------------------------------------------------------------------------------
const orte = automatenOrte();
const de = places.filter((p) => p.cc === 'DE');
ok(orte.every((p) => p.cc === 'DE'), 'nur deutsche Orte haben einen Automaten');
ok(orte.length / de.length > 0.28 && orte.length / de.length < 0.42, `rund ein Drittel der deutschen Orte: ${orte.length} von ${de.length}`);
for (const k of Object.keys(ECHT)) ok(hatAutomat(places.find((p) => p.key === k)), `der echte Automat in ${k} fehlt`);
ok(ECHT['Borken (Hessen)'].kammern.length === 7, 'Borken (Hessen): der Siebenfach-Automat aus Dillich');
ok(ECHT.Alsfeld.defekt === ECHT.Alsfeld.kammern.length - 1, 'Alsfeld: die rechte Säule ist kaputt');

const echt = {};
const alleSecs = [];
for (const name of ['Gifhorn', 'Alsfeld', 'Borken (Hessen)']) {
  const { sec, a, seen } = automatIn(name);
  alleSecs.push(...seen);
  echt[name] = { sec, a };
  ok(a && a.echt === ECHT[name].echt, `${name}: der echte Automat steht im Ort`);
  ok(a === automatOf(sec), `${name}: derselbe Abschnitt bekommt denselben Automaten`);
}
Math.random = mulberry32(5);
{
  // Gifhorn: nah am Platz des Ziels (Supermarkt-Parkplatz am 06.02.2022)
  const { sec, a } = echt.Gifhorn;
  const q = squareOf(sec);
  const d = Math.min(Math.abs(a.u - (q.s0 - sec.s0)), Math.abs(a.u - (q.s1 - sec.s0)));
  ok(d < 100, `Gifhorn: Automat ${d.toFixed(0)} m vom Brunnenplatz`);
}
{
  // Abstand zu Platz, Ladepark und Blitzer in allen Orten der drei Reisen
  let n = 0;
  for (const sec of alleSecs) {
    const a = automatOf(sec);
    if (!a) continue;
    n++;
    ok(places[sec.place].cc === 'DE', `Automat im Ausland: ${places[sec.place].name}`);
    const q = squareOf(sec);
    if (q) ok(a.u < q.s0 - sec.s0 - AUTOMAT.keep + 0.01 || a.u > q.s1 - sec.s0 + AUTOMAT.keep - 0.01, `${places[sec.place].name}: Automat am Brunnenplatz`);
    const c = chargeOf(sec);
    if (c) ok(Math.abs(a.u - c.u) > AUTOMAT.keep, `${places[sec.place].name}: Automat im Ladepark`);
    for (const cam of camerasOf(sec)) ok(Math.abs(a.u - cam.u) >= AUTOMAT.keep, `${places[sec.place].name}: Automat am Blitzer`);
    ok(a.u >= AUTOMAT.from && a.u <= sec.s1 - sec.s0 - AUTOMAT.end, `${places[sec.place].name}: Automat am Ortsrand (u ${a.u})`);
    ok(automatFrei(a).length > 6, 'der Ortsplan hält Platz um den Automaten frei');
  }
  ok(n >= 3, `unterwegs genug Automaten gesehen: ${n}`);
}
{
  // Jeder Ort, den das Heft als Automaten zählt („x von N Automaten“), hat in seiner Ortsdurchfahrt auch einen Platz
  // dafür (Audit 11 R44-P1: in Dassow und Torfhaus, 300 m lang, fanden 16 Zufallsplätze zwischen Ladepark, Blitzer und
  // Brunnenplatz keine Lücke, das Heft ließ sich nie füllen). Der Abschnitt wie in trip.js addVisits.
  const sec = (p) => {
    const tl = townLen(p.pop);
    const s = { kind: 'stadt', place: p.i, node: p.node, s0: 1000, s1: 1000 + tl, id: 'kg' + p.i, spotS: 1000 + spotIn(tl) };
    s.postAt = postAt(p.i, tl, spotIn(tl));
    s.postS = s.s0 + s.postAt.halt - PARK_STOP_AFTER;
    return s;
  };
  const ohne = orte.filter((p) => !automatOf(sec(p))).map((p) => p.name);
  ok(!ohne.length, `Orte mit Automat im Heft, aber ohne Platz im Ort: ${ohne.join(', ')}`);
  for (const p of orte) {
    const s = sec(p);
    const a = automatOf(s);
    if (!a) continue;
    const q = squareOf(s);
    if (q) ok(a.u < q.s0 - s.s0 - AUTOMAT.keep + 0.01 || a.u > q.s1 - s.s0 + AUTOMAT.keep - 0.01, `${p.name}: Automat am Brunnenplatz`);
    const c = chargeOf(s);
    if (c) ok(Math.abs(a.u - c.u) > AUTOMAT.keep, `${p.name}: Automat im Ladepark`);
    for (const cam of camerasOf(s)) ok(Math.abs(a.u - cam.u) >= AUTOMAT.keep, `${p.name}: Automat am Blitzer`);
    ok(a.u >= AUTOMAT.from && a.u <= s.s1 - s.s0 - AUTOMAT.end, `${p.name}: Automat am Ortsrand (u ${a.u})`);
  }
  // so gebaut wie unterwegs: Gifhorn steht an derselben Stelle wie in der Reise oben
  ok(automatOf(sec(places[findPlace('Gifhorn')])).u === echt.Gifhorn.a.u, 'Gifhorn: Abschnitt wie auf der Reise');
}
{
  const a = echt['Borken (Hessen)'].a;
  ok(nebenAutomat(a, a.s + AUTOMAT.stop.at, 9, 0), 'daneben stehend: Automat erreichbar');
  ok(!nebenAutomat(a, a.s + AUTOMAT.stop.at, 9, 3), 'fahrend: kein Automat');
  ok(!nebenAutomat(a, a.s - 30, 9, 0), '30 m daneben: kein Automat');
  ok(!nebenAutomat(a, a.s + AUTOMAT.stop.at, 5.5, 0), 'auf der Gegenspur: kein Automat');
}

// --- 2. Eine Runde (der Gastgeber dafür: lib/kaugummirunde.mjs) ----------------------------------------------------------
const nah = (a, b) => Math.abs(a - b) < 1e-9;
/** Spielt die Runde H ohne Taste zu Ende, höchstens secs Sekunden lang. */
const zuEnde = (H, secs = 90) => {
  for (let i = 0; i < secs * 30 && H.kg.on; i++) H.step(1 / 30);
};
{
  const H = host();
  H.step(0.2);
  ok(H.log.toast.some((x) => x.key === 'kaugummi' && x.text === '🍬 Kaugummiautomat: Taste E'), 'daneben stehend: Hinweis am Rand (Taste K)');
  H.g.player.speed = 5;
  ok(!H.kg.offer(), 'fahrend: kein Angebot');
  H.g.player.speed = 0;
  H.g.tv = {};
  ok(!H.kg.offer(), 'in einer Folge BrunnenTV: kein Angebot');
  H.g.tv = null;
  ok(H.kg.press(), 'K startet die Runde');
  ok(H.kg.on && H.log.hold === 1, 'in der Runde steht der Wagen (world.hold)');
  // (in der Runde bietet der Automat keine zweite an, und K gehört der laufenden)
  ok(!H.kg.offer() && H.kg.press() === true, 'in der Runde: kein zweites Angebot, K gehört der laufenden Runde');
  H.step(60);
  ok(!H.kg.on && H.log.release === 1, 'nach der Runde darf der Wagen weiter');
  const R = H.kg.stats;
  ok(R.runden === 1 && R.ziehungen > 0, `Runde gezählt: ${JSON.stringify(R)}`);
  ok(H.log.money.length === 1 && H.log.money[0].label === 'Kaugummiautomat' && Math.abs(H.log.money[0].v + R.ausgaben) < 1e-9, `Abrechnung am Rand: ${JSON.stringify(H.log.money)} · ${R.ausgaben}`);
  ok(Math.abs(H.g.money - 10 + R.ausgaben) < 1e-9 && Math.abs(H.g.breakdown.Kaugummiautomat + R.ausgaben) < 1e-9, `jede Ziehung kostet aus der Kasse: ${H.g.money} · ${JSON.stringify(H.g.breakdown)}`);
  ok(H.log.cheer.includes('kaugummi'), 'der Chat freut sich über die Runde');
  // dieselbe Wette nie zweimal hintereinander
  const erste = H.kg.last;
  H.kg.done = new WeakSet();
  ok(H.kg.press() && H.kg.run.w !== erste, 'nächste Runde: eine andere Wette');
}
{
  // jede Wette, ohne dass jemand drückt: Sie endet, und die Kosten passen zur Zahl der Ziehungen
  for (const w of KG_WETTEN) {
    const H = runde(w.nr);
    H.kg.press();
    zuEnde(H);
    const { ziehungen, ausgaben, gewonnen } = H.kg.stats;
    ok(!H.kg.on, `Wette ${w.nr}: Runde endet`);
    ok(ziehungen >= 1 && ziehungen <= w.n, `Wette ${w.nr}: ${ziehungen} Ziehungen (höchstens ${w.n})`);
    ok(nah(ausgaben, ziehungen * KAMMER[w.kammer].preis), `Wette ${w.nr}: ${ziehungen} × ${KAMMER[w.kammer].preis} € = ${ausgaben}`);
    ok(H.log.donate.length === gewonnen, `Wette ${w.nr}: ${gewonnen ? 'geschafft' : 'nicht geschafft'}, ${H.log.donate.length} Spenden`);
  }
  // Wette 1 ist nach einer Ziehung entschieden
  const H = runde(1);
  H.kg.press();
  zuEnde(H);
  ok(H.kg.stats.ziehungen === 1, `Wette 1: genau eine Ziehung (${H.kg.stats.ziehungen})`);
}


// --- 3. Nur ein richtiger Tipp bringt eine Spende. Auch der Chat hat einen eigenen Tipp.
{
  const H = host({ name: 'Alsfeld' });
  const R = H.kg.press();
  H.step(KG.aus + 0.2);
  ok(R.w === KG_KAPUTT && R.col === ECHT.Alsfeld.defekt, 'Alsfeld: die kaputte rechte Säule');
  H.kg.horn();
  ok(!H.kg.tippe('vielleicht') && H.kg.tippe('nein') && !H.kg.tippe('ja'), 'Nur ein Tipp. Die Hupe entscheidet nicht.');
  zuEnde(H);
  ok(H.kg.stats.scam === 1 && R.z.n === 1 && R.ergebnis === 'nein', 'Alsfeld: rechts kommt nichts heraus');
  ok(H.log.donate.length === 1 && H.log.donate[0].v === KG_KAPUTT.nein && H.log.donate[0].o.label === 'Wetten', 'Alsfeld: Spende');
  ok(H.log.chat.some((c) => KG_TEXT.scamDefekt.includes(c.text)) && H.log.chat.some((c) => KG_TEXT.echt.alsfeld.includes(c.text)), 'Chat kennt den Defekt');
  ok(H.log.cheer.includes('scambetrug') && H.log.cheer.includes('wetteGewonnen'), 'Scambetrug und Gewinn bewegen den Chat');
}
for (const w of KG_WETTEN) {
  for (const tipp of ['ja', 'nein', null]) {
    const H = runde(w.nr);
    const R = H.kg.press();
    ok(!H.kg.tippe('ja'), 'Vor der Frage kann man nicht tippen');
    H.step(1.5);
    ok(H.kg.tafel().tipp === null && !H.kg.tafel().folge, 'Keine Vorentscheidung oder Vorschau');
    if (tipp) H.kg.tippe(tipp);
    zuEnde(H);
    const gewonnen = R.ergebnis === tipp;
    const D = H.log.donate;
    const wo = w.nr + ' ' + tipp;
    ok(gewonnen === R.geschafft && R.chatRichtig === ((R.glaubt > 50) === (R.ergebnis === 'ja')), wo + ' Ergebnis');
    ok(D.length === Number(gewonnen) && (!gewonnen || (D[0].v === w[tipp] && D[0].o.label === 'Wetten' && D[0].who === R.name && !/[{}]/.test(D[0].o.line))), wo + ' Spende');
    ok(nah(H.g.money, 10 - R.kosten) && nah(R.kosten, R.z.n * 0.1), wo + ' nur Münzen');
    ok(H.log.chat.filter((c) => c.text === w.frage && c.who === R.name).length === 1, wo + ' Frage im Chat');
    if (tipp) ok(H.log.chat.some((c) => c.who === R.name && c.text.includes(tipp === 'ja' ? 'Nein' : 'Ja') && c.text.includes(fmtEuro(w[tipp]))), wo + ' Gegenwette');
    ok(H.log.cheer.filter((k) => k === 'kaugummi').length === 1 && !H.log.cheer.includes('wetteVerloren'), wo + ' Jubel auch ohne Gewinn');
  }
}

// --- 4. Niemand tippt. Die Uhr zählt herunter, kein langer Leerlauf, auch nicht bei zwanzig Zügen.
for (const w of [...KG_WETTEN, KG_KAPUTT]) {
  for (let seed = 1; seed <= 25; seed++) {
    const H = runde(w.nr, { wette: w, name: w.kaputt ? 'Alsfeld' : undefined, seed });
    const R = H.kg.press();
    let tafel = null, zeit = Infinity, start = null, ende = null;
    const wo = w.nr + ' / ' + seed;
    for (let i = 0; i < 30 * 30 && H.kg.on; i++) {
      H.step(1 / 30);
      const T = H.kg.tafel();
      if (!T) continue;
      tafel ??= T.t;
      if (T.phase === 'angebot' && T.rest !== null) {
        ok(T.rest < zeit, wo + ' Zeit läuft');
        zeit = T.rest;
      }
      if (T.phase === 'ziehen') start ??= T.t;
      if (T.phase === 'fertig') ende ??= T.t;
    }
    ok(tafel !== null && tafel < 1.5 && zeit < 0.05 && start - tafel >= 8 && start < 9.5, wo + ' Bedenkzeit');
    ok(!H.kg.on && ende && ende - start <= 10.1 && H.g.t < 25, wo + ' Dauer ' + H.g.t);
    ok(R.schale.length > 0 && R.schale.every((c, i, a) => c.t0 - (i ? a[i - 1].t0 : start) < 1.2 && c.i === i + 1), wo + ' gleichmäßig ohne Stillstand');
  }
}

// --- 5. Im Minus zu ---------------------------------------------------------------------------------------------------------
{
  const H = host({ wallet: -3, money: 0 });
  ok(H.kg.press() === true && !H.kg.on, 'im Minus: K tut nichts außer dem Hinweis');
  ok(H.log.toast.some((x) => x.text === KG_TEXT.zu), 'im Minus: „Kein Kleingeld“ am Rand');
  ok(H.log.hold === 0 && H.g.money === 0, 'im Minus: der Wagen fährt weiter, nichts gebucht');
  const M = host({ wallet: -30, money: 25 });
  ok(M.kg.press() && !M.kg.on, 'Spenden, die das Minus nicht ausgleichen: weiter zu');
  const P = host({ wallet: 0, money: 4 });
  ok(P.kg.press() && P.kg.on, 'mit Spenden in der Kasse geht es');
  // Reicht das Geld für irgendeine Wette hier, geht die Runde los, und zwar mit einer, die es bezahlen kann: Der Tipp
  // vorweg kommt ja schon, wenn es für die billigste reicht. (Bis 22.12.2026 fiel das Los auch auf eine zu teure –
  // „Kein Kleingeld“, der Automat war erledigt. Rüttel-Probe, Verschiebung 5: 4 € und die Wette für 6 €.)
  // (in Alsfeld geht es zuerst um die kaputte Säule, eine einzige Wette für 20 Cent; hier zählen die danach)
  const danach = (name, o = {}) => {
    const H = host({ name, ...o });
    if (name === 'Alsfeld') H.kg.last = KG_KAPUTT;
    return H;
  };
  ok(host({ name: 'Alsfeld' }).kg.wettenFor(echt.Alsfeld.a).join() === [KG_KAPUTT].join(), 'in Alsfeld geht es zuerst um die kaputte Säule');
  for (const name of Object.keys(echt)) {
    const preise = danach(name).kg.wettenFor(echt[name].a).map((w) => Kaugummi.kosten(w)).sort((x, y) => x - y);
    let zuTeuer = 0;
    for (const money of [...new Set([...preise, preise.at(-1) + 5])]) {
      for (let seed = 1; seed <= 20; seed++) {
        const H = danach(name, { money, seed });
        H.kg.press();
        ok(H.kg.on && Kaugummi.kosten(H.kg.run.w) <= money, `${name}, ${money} € in der Kasse (Wetten ab ${preise[0]} €), Saat ${seed}: ${H.kg.on ? `Wette für ${Kaugummi.kosten(H.kg.run.w)} €` : JSON.stringify(H.log.toast.at(-1)?.text)}`);
        if (preise.at(-1) > money) zuTeuer++;
      }
    }
    ok(preise.length === 1 || zuTeuer >= 20, `${name}: keine Wette je zu teuer (der Fall prüft nichts)`);
    const L = danach(name, { money: Math.round((preise[0] - 0.05) * 100) / 100 });
    ok(L.kg.press() === true && !L.kg.on && L.log.toast.at(-1)?.text === KG_TEXT.kleingeld, `${name}, zu wenig für jede Wette: ${JSON.stringify(L.log.toast.at(-1)?.text)}`);
  }
  // Der Satz am Rand passt zum Konto (Audit 11 R8-C1, M3 aus Runde 7): „Im Minus …“ nur, wenn Guthaben samt Kasse im
  // Minus stehen; im Plus, aber unter den Kosten der gewürfelten Wette, nur „Kein Kleingeld“. Jede Wette, jede Lage.
  for (const w of KG_WETTEN) {
    const cost = Kaugummi.kosten(w);
    // (1 + 2 + 13,37 € sind 16,369999…: das Konto auf den Cent, wie es das HUD zeigt – Audit 11 R10-G1)
    const krumm = 1 + 2 + 13.37;
    for (const [wallet, money] of [[-3, 0], [-0.01, 0], [-30, 25], [0, 0], [0, cost / 2], [cost - 0.1, 0], [2, cost - 2.01], [-16.37, krumm], [-16.37, krumm + 0.1]]) {
      const H = runde(w.nr, { wallet, money });
      const konto = Math.round((wallet + money) * 100) / 100;
      if (konto >= cost) continue;
      ok(H.kg.press() === true && !H.kg.on && H.log.hold === 0 && H.g.money === money, `Wette ${w.nr}, Konto ${konto}: zu, nichts gebucht`);
      const t = H.log.toast.filter((x) => x.key === 'kaugummi').map((x) => x.text);
      const minus = t.some((x) => /Minus/.test(x));
      ok(t.length === 1 && t[0].startsWith('🍬 Kein Kleingeld'), `Wette ${w.nr}, Konto ${konto}: Rand ${JSON.stringify(t)}`);
      ok(minus === konto < 0, `Wette ${w.nr}, Konto ${konto} (Kosten ${cost}): Rand sagt ${JSON.stringify(t)}`);
    }
    // genau die Kosten im HUD, die Summe aber knapp darunter: Die Runde geht los
    const E = runde(w.nr, { wallet: Math.round((cost - 16.37) * 100) / 100, money: krumm });
    ok(E.kg.press() && E.kg.on, `Wette ${w.nr}: Konto genau ${cost} € (ungerundet ${E.g.save.wallet + krumm}), die Runde geht nicht los`);
  }
}

// --- 6. Heft und Zufall ----------------------------------------------------------------------------------------------------
// #543. Die Münze fällt vor den Kugeln. Beim Neuladen muss schon die ganze bezahlte
// Ziehung im Heft stehen, während Schale und Reaktionen bis zur Landung warten.
for (const tipp of ['ja', 'nein', null]) {
  const H = runde(1);
  const R = H.kg.press();
  R.folge = [['rot', 'blau']];
  H.step(1.5);
  H.kg.los(tipp);
  const h = heftOf(H.g.save);
  ok(!h.z && !h.r, 'Das Heft zählt vor der ersten Münze');
  H.g.t = R.naechste;
  H.kg.update();
  H.kg.press(); // während des Falls keine zweite Münze
  const stand = JSON.stringify(h);
  const sieg = Number(tipp === 'ja');
  ok(h.z === 1 && h.d === 1 && h.o['Borken (Hessen)'] === 1 && h.f['bunt:rot'] === 1 && h.f['bunt:blau'] === 1, 'Bezahlte Doppelziehung fehlt im Heft');
  ok(h.r === 1 && h.v[1] === 1 && h.w === sieg && (h.g[1] || 0) === sieg, 'Heft zählt die entschiedene Runde beim Einwurf falsch');
  ok(R.faellt && !R.schale.length && !R.z.n && !R.ergebnis && !H.log.donate.length && !H.log.cheer.includes('kaugummi'), 'Die Tafel oder der Chat verrät das Los vor der Landung');
  H.g.t = R.faellt.t0 + R.faellt.dur;
  H.kg.update();
  ok(R.schale.length === 1 && R.z.n === 1 && R.ergebnis === 'ja' && JSON.stringify(heftOf(H.g.save)) === stand, 'Bei der Landung ändert sich das Heft ein zweites Mal');
}
{
  const H = runde(4);
  H.g.save = { wallet: 0 };
  H.kg.press();
  H.step(90);
  const h = heftOf(H.g.save);
  ok(h.z === H.kg.stats.ziehungen && h.r === 1 && h.s === H.kg.stats.scam, `Heft zählt: ${JSON.stringify(h)}`);
  ok(h.v[4] === 1 && (h.g[4] || 0) === H.kg.stats.gewonnen && h.w === H.kg.stats.gewonnen, `Heft zählt die Wette 4: gespielt ${h.v[4]}, geschafft ${h.g[4] || 0}`);
  ok(h.o['Borken (Hessen)'] === h.z, 'Heft: Ziehungen je Ort');
  const back = cleanHeft(JSON.parse(JSON.stringify(h)));
  ok(JSON.stringify(back) === JSON.stringify(h), 'Heft übersteht Speichern und Laden');
  const c = heftCounts(back);
  ok(c.automaten === orte.length && c.benutzt === 1 && c.sorten > 0 && c.sorten <= c.alle, `Heft-Zahlen: ${JSON.stringify(c)}`);
  // das Heft lässt sich füllen: Zu jeder Sorte, die es zählt, gibt es eine Wette, in der sie kommt
  for (const [k, K] of HEFT_KAMMERN) for (const f of Object.keys(K.farben)) ok(KG_WETTEN.some((w) => w.kammer === k && w.farbe === f), `Heft: ${dingName(k, f)} kommt in keiner Wette vor`);
  ok(c.alle === HEFT_KAMMERN.reduce((n, [, K]) => n + Object.keys(K.farben).length, 0) && HEFT_KAMMERN.length === 1 && c.alle === 7, `Heft: ${c.alle} Sorten aus ${HEFT_KAMMERN.length} Kammern`);
  const bad = cleanHeft({ z: 'x', s: -2, f: { 'bunt:rot': 3, x: 'y' }, o: [1, 2], v: { 1: 2, 2: -1 }, g: 'x' });
  ok(bad.z === 0 && bad.s === 0 && bad.f['bunt:rot'] === 3 && !('x' in bad.f) && Object.keys(bad.o).length === 0 && JSON.stringify([bad.v, bad.g]) === '[{"1":2},{}]', `Heft: Unsinn fällt weg ${JSON.stringify(bad)}`);
  ok(JSON.stringify(cleanHeft(null)) === JSON.stringify({ z: 0, s: 0, r: 0, w: 0, d: 0, f: {}, o: {}, v: {}, g: {} }), 'leeres Heft');
  // ein Heft von vor dem 24.12.2026 kennt die Zähler je Wette noch nicht: Alles andere bleibt, und die Runde läuft
  const alt = { wallet: 0, kaugummi: { z: 12, s: 2, r: 2, w: 1, d: 0, f: { 'bunt:rot': 4 }, o: { Alsfeld: 12 } } };
  const A0 = runde(1);
  A0.g.save = alt;
  A0.kg.press();
  zuEnde(A0);
  ok(alt.kaugummi.z === 13 && alt.kaugummi.r === 3 && alt.kaugummi.v[1] === 1 && alt.kaugummi.o.Alsfeld === 12, `altes Heft: ${JSON.stringify(alt.kaugummi)}`);
  ok(dingName('bunt', 'rot') === 'roter Kaugummi' && dingName('glibber', 'gelb') === 'gelbes Glibber-Spielzeug' && dingName('spielzeug', 'flummi') === 'Flummi', 'Namen der Dinge');
  // jedes Ding jeder Kammer, wie es im Heft beim Darüberfahren heißt (Code-Audit 11 R50-K1, 20.12.2026: „orangeer
  // Kaugummi“, „rosaer Kaugummi“, „lilaes Glibber-Spielzeug“ – die Endung hing auch an Farben auf -e und an den
  // unveränderlichen auf -a). Die ganze Klasse: alle Kammern, alle Farben, gegen die Grammatik der Farbwörter.
  const DINGE = {
    'bunt:rot': 'roter Kaugummi', 'bunt:weiss': 'weißer Kaugummi', 'bunt:gelb': 'gelber Kaugummi', 'bunt:gruen': 'grüner Kaugummi',
    'bunt:blau': 'blauer Kaugummi', 'bunt:orange': 'oranger Kaugummi', 'bunt:rosa': 'rosa Kaugummi',
    'glibber:gelb': 'gelbes Glibber-Spielzeug', 'glibber:gruen': 'grünes Glibber-Spielzeug', 'glibber:rot': 'rotes Glibber-Spielzeug',
    'glibber:blau': 'blaues Glibber-Spielzeug', 'glibber:lila': 'lila Glibber-Spielzeug',
  };
  for (const [k, K] of Object.entries(KAMMER)) {
    for (const f of Object.keys(K.farben)) {
      const name = dingName(k, f);
      ok(!/(?:e|a)e[rs]? /.test(name) && (!DINGE[k + ':' + f] || DINGE[k + ':' + f] === name), `Name im Heft: ${k}:${f} heißt „${name}“${DINGE[k + ':' + f] ? ` statt „${DINGE[k + ':' + f]}“` : ''}`);
    }
  }
  // gleiche Saat, gleiche Runde (wenn auch zur gleichen Zeit gedrückt wird)
  const H2 = host({ seed: 33 });
  ok(H2.kg.press().w === FARBWETTEN[0], 'Die erste Wette gilt Rot unter fünf Zügen');
  for (let i = 0; i < 500; i++) {
    const w = H2.kg.naechsteWette(KG_WETTEN);
    ok(w !== H2.kg.last, 'nie dieselbe Wette zweimal hintereinander');
    H2.kg.last = w;
  }
}
// --- 7. Im Spiel ------------------------------------------------------------------------------------------------------------
{
  ok(FINES.includes('Kaugummiautomat'), 'Rechnung: Posten „Kaugummiautomat“ bei den Ausgaben');
  ok(CHEER.kaugummi && CHEER.scambetrug, 'Stimmung: Kaugummi und Scambetrug');
  ok(ACTIONS.KeyK === 'kaugummi', 'Taste K');
  ok(TOUCH_BUTTONS.some((b) => b.action === 'aktion') && AKTIONEN.kaugummi.label === 'Kaugummi ziehen', 'Touch-Knopf „Kaugummi ziehen“');
  const S = makeStream({ seed: 3 });
  const g = S.game;
  ok(g.kaugummi instanceof Kaugummi && g.automat === null, 'das Spiel hat die Automaten');
  S.step(20);
  // eine Runde mitten im Stream (Wagen in Borken (Hessen) angehalten)
  const { sec, a } = echt['Borken (Hessen)'];
  g.world.hold = () => {};
  // (stand noch ein Wettangebot, verfällt es still, sobald die Runde beginnt: „Annehmen: Hupen“ gälte jetzt dem Automaten.
  // Code-Audit 11 R78-A23, 24.12.2026: Es blieb stehen, und die Hupe tat nichts)
  g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
  const weg = [];
  const drop = g.ui.dropKey;
  g.ui.dropKey = (k) => (weg.push(k), drop?.call(g.ui, k));
  const nZeilen = S.log.chat.length;
  g.wetten.update(0);
  const steht = !!g.wetten.offer;
  g.kaugummi.start({ a, sec });
  // (der Würfel, ob der Chat über ein verfallenes Angebot spottet, fällt hier immer auf Ja)
  const { rnd } = g.wetten;
  g.wetten.rnd = () => 0;
  g.wetten.update(0);
  g.wetten.rnd = rnd;
  ok(steht && !g.wetten.offer && weg.includes('wette') && !S.log.chat.slice(nZeilen).some((x) => WETTEN_LINES.feige.includes(x.text)), `Wettangebot beim Beginn der Runde am Automaten: vorher ${steht ? 'da' : 'weg'}, jetzt ${g.wetten.offer ? 'da' : 'weg'}, vom Rand genommen: ${weg.join(', ') || 'nichts'}`);
  g.ui.dropKey = drop;
  ok(g.automat && g.automat.a === a, 'Game.automat: die laufende Runde');
  ok(!g.wetten.quiet() && !g.akku.chargeOffer(), 'in der Runde: keine Spontan-Wette, kein Ladeangebot');
  S.step(KG.aus + 0.3);
  g.kaugummi.tippe('ja');
  g.honk();
  ok(g.automat.phase === 'ziehen' && g.automat.faellt?.i === 1, `die Hupe gehört in der Runde dem Automaten (nach dem Hupen ${g.automat.phase})`);
  g.end('quit');
  ok(g.over.kaugummi && g.over.kaugummi.runden === 1, `Abspann: ${JSON.stringify(g.over.kaugummi)}`);
  ok(/kaugummi: input\.take\('kaugummi'\)/.test(src('main.js')), 'main.js reicht Taste K ans Spiel');
}
// --- 7c. Die Hinweise am Rand nennen die Taste des Geräts (Code-Audit 11 R40-E1, 20.12.2026: „🍬 Kaugummiautomat:
// Taste K“, „daneben anhalten, dann K“ und im Minispiel „Jedes K eine Ziehung“ standen fest da – auch am Gamepad, das kein K hat
// (dort zieht RB, der Knopf für BrunnenTV, game.js update), und auf Dvorak, wo die Taste K „T“ heißt).
// Jeder Hinweis, der eine Taste nennt, nennt eine, die am Gerät des Spielers die Runde startet bzw. zieht.
{
  const DVORAK = { KeyE: '.', KeyK: 't', KeyB: 'x', KeyL: 'n' };
  const kappen = (device) =>
    device === 'gamepad'
      ? Object.keys(PAD_BUTTONS).filter((i) => PAD_BUTTONS[i] === 'aktion').map((i) => padName(+i))
      : Object.keys(ACTIONS).filter((c) => ACTIONS[c] === 'aktion').map(keyName);
  for (const [lay, L] of [['US', null], ['Dvorak', DVORAK]]) {
    setKeyLayout(L && new Map(Object.entries(L)));
    for (const device of [undefined, 'keyboard', 'gamepad']) {
      const wo = `${lay}, ${device || 'ohne Gerät'}`;
      const namen = kappen(device);
      const wort = device === 'gamepad' ? 'Knopf' : 'Taste';
      // daneben stehend
      const H = host({ device });
      H.step(0.2);
      const hier = H.log.toast.find((x) => x.key === 'kaugummi');
      ok(hier && namen.some((k) => hier.text === `🍬 Kaugummiautomat: ${wort} ${k}`), `${wo}: Hinweis daneben „${hier && hier.text}“ (erwartet ${wort} ${namen.join('/')})`);
      // der Tipp vorweg
      const A = anfahrt({ device });
      A.fahr(8.5);
      const vorn = A.log.toast.find((x) => x.key === 'kaugummi' && /daneben anhalten/.test(x.text));
      ok(vorn && namen.some((k) => vorn.text.endsWith(`daneben anhalten, dann ${k}`)), `${wo}: Tipp vorweg „${vorn && vorn.text}“ (erwartet … dann ${namen.join('/')})`);
      // die Tafel: Regel und Start
      for (const w of [...KG_WETTEN, KG_KAPUTT]) {
        const O = runde(w.nr, { wette: w, money: 50, device });
        O.kg.press();
        O.step(KG.aus + 0.2);
        const T = O.kg.tafel();
        ok(namen.includes(T.taste) && T.w.frage === w.frage, `${wo}, Wette ${w.nr}: Tafel „${T.w.frage}“ mit der Taste ${T.taste} (erwartet ${namen.join('/')})`);
      }
    }
  }
  setKeyLayout(null);
}
// --- 7a. Automaten-TV (Graz 14.09.2017): bei der ersten Runde manchmal, in Herrn Schönnbruns Stimme, nie zweimal --------
{
  ok(AUTOMATEN_TV.text === 'Schöner Automat. Automaten-TV?', 'Automaten-TV nicht im Wortlaut aus Graz');
  ok(src('game/kaugummi.js').includes('https://youtu.be/8L9Rw61VUUk?t=5108'), 'Quelle für Automaten-TV fehlt');
  // wie oft: am nachgebauten Automaten gezählt (acht Streams reichten für die Quote nicht – mit einer von 40
  // Verschiebungen lägen sie außerhalb von 2 bis 7)
  let quote = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const H = host({ seed });
    H.kg.press();
    H.step(REDE.auf + 0.2);
    quote += (H.kg.stats.automatenTV || 0) / 400;
  }
  ok(Math.abs(quote - AUTOMATEN_TV.chance) < 0.12, `Automaten-TV in ${(100 * quote).toFixed(0)} % der ersten Runden (gewollt ${100 * AUTOMATEN_TV.chance} %)`);
  // im Stream: zwei Runden, einmal sicher (hier beide Male gewürfelt, was in der ersten kommt), einmal nie
  const { chance } = AUTOMATEN_TV;
  let mit = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    AUTOMATEN_TV.chance = seed <= 4 ? 1 : 0;
    const S = makeStream({ seed });
    const g = S.game;
    const rand = [];
    const adam = g.ui.adam.bind(g.ui);
    g.ui.adam = (text, dur, name) => (rand.push({ text, name }), adam(text, dur, name));
    S.step(20);
    g.world.hold = () => {};
    for (let k = 0; k < 2; k++) {
      const { sec, a } = echt[k ? 'Gifhorn' : 'Borken (Hessen)'];
      g.kaugummi.done = new WeakSet();
      g.kaugummi.start({ a, sec });
      for (let t = 0; t < 120 && g.automat; t += 0.5) {
        if (g.automat.phase === 'angebot') g.honk();
        S.step(0.5);
      }
    }
    const said = S.log.say.filter((x) => x.text === AUTOMATEN_TV.text);
    ok(said.length === (seed <= 4 ? 1 : 0), `Saat ${seed}: Automaten-TV ${said.length}-mal in zwei Runden (Chance ${AUTOMATEN_TV.chance})`);
    ok(said.every((x) => x.voice === 'schoennbrun' && x.at), `Saat ${seed}: Automaten-TV nicht in Herrn Schönnbruns Stimme`);
    if (said.length) {
      mit++;
      ok(rand.some((r) => r.text === AUTOMATEN_TV.text && r.name === 'Herr Schönnbrun'), `Saat ${seed}: Automaten-TV nicht am Rand mit seinem Namen`);
      ok(S.log.chat.some((c) => c.t > said[0].t && AUTOMATEN_TV.chat.includes(c.text)), `Saat ${seed}: der Chat antwortet nicht auf Automaten-TV`);
    }
  }
  AUTOMATEN_TV.chance = chance;
  console.log(`  Automaten-TV in ${(100 * quote).toFixed(0)} % der ersten Runden; im Stream ${mit} von 4, je einmal`);
}
// --- 7a2. Automaten-TV hinter einem Satz (Code-Audit 11 R28-S2): Spricht beim Beginn der Runde noch eine Durchsage,
// sagt Herr Schönnbrun seinen Satz danach – Untertitel und Antwort des Chats kommen mit ihm, nicht beim Einreihen.
// Echte Sprachausgabe auf der Spielzeit.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let uhr = null;
  let timers = [];
  let tid = 0;
  const nowMs = () => (uhr ? uhr.t * 1000 : 0);
  performance.now = nowMs;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: nowMs() + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const drain = () => {
    for (let k = 0; k < 100; k++) {
      timers.sort((x, y) => x.at - y.at || x.id - y.id);
      if (!timers.length || timers[0].at > nowMs()) return;
      timers.shift().fn();
    }
  };
  let mit = 0;
  // (gebaut: In jeder dieser Runden kommt Automaten-TV – mit der Verschiebung 5 würfelten es nur eine von vieren)
  const { chance } = AUTOMATEN_TV;
  AUTOMATEN_TV.chance = 1;
  try {
    for (const seed of [1, 2, 3, 12]) {
      timers = [];
      const S = makeStream({ seed });
      const g = S.game;
      uhr = g;
      const sp = new Speech();
      g.speech = sp;
      let zeile = null;
      const adam = g.ui.adam.bind(g.ui);
      g.ui.adam = (text, dur, name) => (text === AUTOMATEN_TV.text && !zeile && (zeile = { t: g.t, dur }), adam(text, dur, name));
      let antwort = null;
      const chat = g.ui.chat.bind(g.ui);
      g.ui.chat = (m) => (AUTOMATEN_TV.chat.includes(m.text) && antwort === null && (antwort = g.t), chat(m));
      let start = null;
      const say = sp.say.bind(sp);
      sp.say = (text, v, o = {}) => say(text, v, { ...o, onStart: (d, x) => (text === AUTOMATEN_TV.text && start === null && (start = g.t), o.onStart?.(d, x)) });
      const lauf = (sek) => {
        for (let i = 0; i < Math.round(sek / S.DT); i++) {
          S.step(S.DT);
          drain();
        }
      };
      lauf(20);
      while (sp.busy || sp.queue.length || sp.satzPause) lauf(0.5);
      g.world.hold = () => {};
      sp.say('Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun.', 'kassandra', { ds: true });
      lauf(0.5);
      const { sec, a } = echt.Gifhorn;
      g.kaugummi.done = new WeakSet();
      g.kaugummi.start({ a, sec });
      for (let t = 0; t < 40 && g.automat; t += 0.5) {
        if (g.automat.phase === 'angebot') g.honk();
        lauf(0.5);
      }
      lauf(5);
      if (!zeile && start === null) continue;
      mit++;
      ok(start !== null && zeile && Math.abs(zeile.t - start) < 0.05, `Saat ${seed}: Automaten-TV – Untertitel ab ${zeile?.t.toFixed(1)} s, gesprochen ab ${start?.toFixed(1)} s`);
      ok(antwort !== null && start !== null && antwort > start, `Saat ${seed}: Automaten-TV – der Chat antwortet (${antwort?.toFixed(1)} s) vor dem Satz (${start?.toFixed(1)} s)`);
      sp.stopAll();
    }
  } finally {
    AUTOMATEN_TV.chance = chance;
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
  ok(mit === 4, `Automaten-TV hinter einem Satz: nur ${mit} von 4 Lagen`);
}
// --- 7b. Finden: Tipp vorweg (Chat, Sprachstudio, Rand), Zeichen im Navi und auf der Karte; anhalten muss der Spieler
// selbst (Besitzer, 14.12.2026: „Am Kaugummi-Automaten soll nicht automatisch gebremst werden.“)
/** Ein Wagen fährt mit v m/s auf den Automaten zu (Start d0 Meter vor seinem Halt); bremst nur, wenn bremse(t, trip). */
function anfahrt({ name = 'Borken (Hessen)', d0 = 260, v = 13.9, wallet = 0, device } = {}) {
  const H = host({ name, wallet, device });
  const { g, a, sec } = H;
  const stopS = a.s + AUTOMAT.stop.at;
  const trip = { section: sec, s: stopS - d0, cur: { sections: [sec] } };
  g.player.speed = v;
  const L = { studio: [], welt: [] };
  g.world.trip = () => trip;
  // fragt das Spiel die Welt nach einem Halt, ist das ein Fehler: Es darf nie von selbst bremsen
  g.world.kgBrake = () => (L.welt.push('kgBrake'), true);
  g.studio = { tipp: (text) => L.studio.push(text) };
  const fahr = (secs, keys = () => false, bremse = () => false) => {
    for (let i = 0; i < secs * 30; i++) {
      const dt = 1 / 30;
      g.t += dt;
      const p = g.player;
      // der Spieler bremst selbst (2,4 m/s²) bis zum Halt am Automaten
      if (bremse(g.t, trip)) {
        const rest = Math.max(0, stopS - trip.s);
        p.speed = Math.min(p.speed, Math.sqrt(2 * 2.4 * rest));
        if (p.speed < 0.05) p.speed = 0;
      }
      trip.s += p.speed * dt;
      if (keys(g.t, trip)) H.kg.press();
      H.kg.update();
    }
  };
  return { ...H, trip, log: { ...H.log, ...L, get chat() { return H.log.chat; }, get toast() { return H.log.toast; } }, fahr, stopS };
}
{
  const A = anfahrt();
  A.fahr(8.5);
  ok(A.stopS - A.trip.s < TIPP.at + 1 && A.log.studio.length === 1, `Tipp ${TIPP.at} m vorher: Sprachstudio liest vor (${A.log.studio[0]})`);
  ok(A.log.chat.some((c) => /Siebenfach/.test(c.text)), 'Tipp im Chat (in Dillich: der Siebenfach-Automat)');
  ok(A.log.studio[0].includes(A.log.chat.find((c) => /Siebenfach/.test(c.text)).who), 'das Studio nennt, wer den Tipp schrieb');
  ok(A.log.toast.some((x) => x.key === 'kaugummi' && /in \d+ m rechts · daneben anhalten/.test(x.text)), 'am Rand: Entfernung und selbst anhalten');
  // K vorweg tut nichts: Der Wagen fährt mit seinem Tempo weiter, die Welt wird nie nach einem Halt gefragt
  let pressed = 0;
  const v0 = A.g.player.speed;
  A.fahr(20, (t, trip) => A.stopS - trip.s < 120 && pressed++ < 3);
  ok(pressed > 0 && A.log.welt.length === 0 && A.g.player.speed === v0, 'K vor dem Automaten: kein automatisches Bremsen');
  ok(!A.kg.on && A.kg.stats.runden === 0 && A.trip.s > A.stopS + 10, 'ohne eigenes Anhalten fährt der Wagen vorbei');
  ok(!A.kg.press(), 'hinter dem Automaten: K tut nichts');
  ok(A.log.studio.length === 1, 'nur ein Tipp je Automat');
}
{
  // Gifhorn: Nach dem Funkloch kam der lange Tipp so spät, dass der Wagen schon vorbei war.
  // Dieselbe Zeile ziehen, auch wenn am Ende nur Chat und Rand zu sehen sind.
  const A = anfahrt({ name: 'Gifhorn', d0: TIPP.at, v: 50 / 3.6 });
  const name = viewerNameAt(A.kg.n);
  const [lang, kurz] = KG_TEXT.studio.map((text) => fillTemplate(text, { name }));
  const zeit = (text) => 1.35 * estimateSpeech(text, VOICES.sprachstudio.rate) + 3 + SATZ_PAUSE;
  const tempo = 40 / 3.6;
  for (const [v, rest, gesagt] of [
    [tempo, 149, lang],
    [tempo, (zeit(lang) + zeit(kurz)) * tempo / 2, kurz],
    [50 / 3.6, 109.72, zeit(kurz) * 50 / 3.6 < 109.72 ? kurz : null],
    [90 / 3.6, 149, null],
    [tempo, 29, null],
  ]) {
    const H = anfahrt({ name: 'Gifhorn', d0: TIPP.at, v });
    H.kg.n = A.kg.n;
    let gezogen = 0;
    const pick = H.kg.pick.bind(H.kg);
    H.kg.pick = (list) => {
      if (list !== KG_TEXT.studio) return pick(list);
      gezogen++;
      return list[0];
    };
    H.g.funkloch = 3;
    H.kg.tickTipp();
    H.trip.s = H.stopS - rest;
    H.g.funkloch = 0;
    H.kg.tickTipp();
    H.kg.tickTipp();
    const wo = 'Gifhorn bei ' + (v * 3.6).toFixed(0) + ' km/h und ' + rest.toFixed(1) + ' m';
    ok(gezogen === 1 && H.log.chat.length === 1 && H.log.chat[0].who === name, wo + ': ein Tipp mit demselben Namen');
    ok(H.log.studio.length === Number(!!gesagt) && (H.log.studio[0] ?? null) === gesagt, wo + ': falscher oder zu später Studio-Tipp');
    ok(H.log.toast.length === 1 && H.log.toast[0].text.includes('in ' + Math.round(rest / 10) * 10 + ' m'), wo + ': gerundeter Abstand am Rand');
  }
}
{
  // „Pommes“ in einem Namen spricht die Stimme als „Pomm-es“. Auch dieser kleine
  // Unterschied zählt, wenn nach der Satzpause gerade noch drei Sekunden bleiben sollen.
  const A = anfahrt({ name: 'Gifhorn', v: 50 / 3.6 });
  A.kg.n = 730; // xX_Pommes_Xx
  const kurz = fillTemplate(KG_TEXT.studio[1], { name: viewerNameAt(A.kg.n) });
  const sek = 1.35 * estimateSpeech(aussprache(kurz), VOICES.sprachstudio.rate) + 3 + SATZ_PAUSE;
  A.trip.s = A.stopS - (sek - 0.05) * A.g.player.speed;
  A.kg.tickTipp();
  ok(A.log.chat.length === 1 && !A.log.studio.length, 'Tipp am Automaten: den Namen so lang rechnen, wie er gesprochen wird');
}
// In die kurze Pause vor dem Tipp passt noch eine Ansage mit Vorrang. Das Studio entscheidet erst
// nach ihr, ob es noch für den ganzen Satz, die Kurzfassung oder nur den Chat reicht.
for (const lage of ['Pause', 'kurz', 'Megafon', 'Funkloch', 'vorbei', 'kein Geld', 'knapp', 'reicht']) {
  mitStimme(({ spricht, takt }) => {
    // Bei 50 km/h und 131,4 m reicht die Schätzung gerade so. Im Takt von 60 Bildern
    // bleiben nach dem letzten Wort aber nur 2,994 s. Mit 136 m geht der kurze Satz noch.
    const grenze = lage === 'knapp' || lage === 'reicht';
    const d0 = lage === 'knapp' ? 131.4 : lage === 'reicht' ? 136 : 149;
    const { g, kg, trip, log } = anfahrt({ name: 'Gifhorn', d0, wallet: 200 });
    if (grenze) kg.n = 734; // Frieda1983
    const saetze = spricht(g);
    const zeilen = [];
    let toene = 0;
    g.audio.tone = () => toene++;
    g.ui.studio = (text) => zeilen.push(text);
    g.voiceUntil = 0;
    g.studio = new Studio(g);
    g.studio.reset(20, 40);
    g.t = 100;
    const name = viewerNameAt(kg.n);
    const [lang, kurz] = KG_TEXT.studio.map((text) => fillTemplate(text, { name }));
    const pick = kg.pick.bind(kg);
    kg.pick = (list) => list === KG_TEXT.studio ? list[0] : pick(list);
    // Bei drei Sekunden Reaktion passen noch 1,4 s Wartezeit vor den langen Satz.
    const v = grenze ? 50 / 3.6 : d0 / (1.35 * estimateSpeech(lang, VOICES.sprachstudio.rate) + 3 + 1.4);
    g.player.speed = v;
    g.speech.say('Wir sind live.', 'adam');
    g.t += 2;
    takt();
    const amAutomaten = g.t + d0 / v;
    kg.tickTipp();
    ok(g.speech.satzPause && g.speech.queue.length === 1, lage + ': Tipp wartet in der Satzpause');
    if (lage === 'kurz') g.speech.say('Akku voll.', 'board', { priority: true });
    if (lage === 'Megafon') g.speech.say('Achtung, Achtung! Bitte machen Sie die Spur frei!', 'adam', { priority: true });
    if (lage === 'Funkloch') g.funkloch = 2;
    if (lage === 'vorbei') trip.s += 160;
    if (lage === 'kein Geld') g.money = -500;
    for (let i = 0; i < 20 * 60; i++) {
      g.t += 1 / 60;
      trip.s += v / 60;
      takt();
    }
    const will = lage === 'Pause' ? lang : lage === 'kurz' || lage === 'reicht' ? kurz : null;
    const tipps = saetze.filter((s) => s.voice.startsWith('sprachstudio'));
    ok(tipps.every((t) => t.bis !== null && t.bis + 3 < amAutomaten), lage + ': keine drei Sekunden mehr zum Reagieren');
    ok(log.chat.length === 1 && log.chat[0].who === name && log.toast.length === 1, lage + ': Chat und Rand genau einmal');
    ok(tipps.length === Number(!!will) && (tipps[0]?.text ?? null) === will && (!will || tipps[0].ganz), lage + ': falscher oder verspäteter Tipp');
    ok(zeilen.length === tipps.length && (zeilen[0] ?? null) === will && toene === 2 * tipps.length, lage + ': Untertitel und Gong passen nicht zur Stimme');
    ok(saetze.every((s) => s.ganz) && !g.speech.queue.length && !g.speech.busy, lage + ': ein Satz unterbrochen oder noch nicht fertig');
  }, { tempo: 1.35 });
}
{
  // selbst gebremst, daneben stehen geblieben: K beginnt die Runde
  const A = anfahrt();
  A.fahr(30, (t, trip) => A.g.player.speed === 0 && A.stopS - trip.s < AUTOMAT.stop.back, (t, trip) => A.stopS - trip.s < 60);
  ok(A.log.welt.length === 0, 'selbst angehalten: die Welt bremst nicht mit');
  ok(A.kg.on || A.kg.stats.runden === 1, `selbst angehalten, K: die Runde beginnt (${(A.trip.s - A.stopS).toFixed(1)} m)`);
}
{
  // im Minus kein Tipp (dort bleibt der Automat zu)
  const A = anfahrt({ wallet: -50 });
  A.g.money = 0;
  A.fahr(6);
  ok(A.log.studio.length === 0, 'im Minus: kein Tipp');
}
{
  // der Halt am Automaten ist aus der Welt verschwunden (plan.js Arrival)
  ok(!('kgBrake' in Arrival.prototype) && !/kgBrake/.test(src('main.js')) && !/kgBrake/.test(src('game/kaugummi.js')), 'kein automatischer Halt am Automaten mehr (Arrival, main.js, Spiel)');
}
{
  // Zeichen in Navi (Nahansicht) und Karte: Auf der Fahrt nach Borken (Hessen) steht der Automat als Zeichen genau
  // dort, wo die Welt ihn baut (rechts neben der Straße); wie das Navi die Zeichen malt, prüft map-test (Zeichen am
  // Straßenrand), hier nur, dass es Zeichen dieser Art malt
  const { closeScene } = await import('../src/map/roadahead.js');
  const { POI_COLOR } = await import('../src/map/symbols.js');
  // (eigener Zufall, danach wieder der alte: die Abschnitte dahinter sehen dieselbe Folge wie vorher)
  const zufall = Math.random;
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace('Borken (Hessen)');
  trip.setTarget(want);
  let sAt = trip.s;
  let hit = null;
  for (let i = 0; i < 200000 && !hit; i++) {
    sAt += 5;
    trip.update(sAt, autoTarget(trip));
    const sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start);
    const a = sec && automatOf(sec);
    if (!a || a.s - trip.s > 900) continue;
    const mk = closeScene(trip).marks.find((m) => m.type === 'kaugummi' && m.key === 'k' + sec.id);
    // quer: so weit rechts der Straßenmitte wie der Pfosten in der Welt (Mitte der Fahrstreifen wie roadahead.js MID)
    const lanes = PROFILES[sec.profile].lanes;
    hit = { mk, ahead: a.s - trip.s, rechts: a.x - lanes.reduce((m, l) => m + l.x, 0) / lanes.length };
  }
  Math.random = zufall;
  const mk = hit && hit.mk;
  const quer = mk ? mk.X - mk.Xr : NaN;
  ok(mk && Math.abs(mk.d - hit.ahead) < 0.01 && hit.rechts > 0 && Math.abs(quer - hit.rechts) < 0.01, `Navi: Automat an seinem Platz in der Nahansicht (${hit ? Math.round(hit.ahead) + ' m voraus' : 'nie in Reichweite'}${mk ? `, ${quer.toFixed(2)} m rechts der Straßenmitte, Welt ${hit.rechts.toFixed(2)} m` : ', ohne Zeichen'})`);
  ok(!!POI_COLOR.kaugummi && /POI_COLOR\[mk\.type\]/.test(src('map/navview.js')), 'Navi malt Zeichen der Art kaugummi');
  ok(/hatAutomat\(places\[i\]\)/.test(src('map/navview.js')) && /hatAutomat\(places\[i\]\)/.test(src('ui/mapscreen.js')), 'Navi und große Karte: 🍬 neben Orten mit Automat');
}
// --- 8. Kaugummi-Heft im Album -----------------------------------------------------------------------------------------------
{
  installDom();
  const { renderAlbum } = await import('../src/ui/album.js');
  const save = { album: null, kaugummi: { z: 12, s: 2, r: 2, w: 1, d: 0, f: { 'bunt:rot': 4, 'cola:braun': 6 }, o: { Alsfeld: 5, 'Borken (Hessen)': 7 } } };
  const page = node('section');
  renderAlbum(page, { save, tab: 'kaugummi' });
  const text = page.textContent;
  ok(all(page).some((n) => n.dataset.value === 'kaugummi' && n.attrs['aria-pressed'] === 'true'), 'Album: Reiter „Kaugummi-Heft“ gewählt');
  // (dieses Heft kennt die Zähler je Wette noch nicht)
  ok(text.includes('0 von 7 Farben richtig getippt') && text.includes('frühere Runden'), 'Heft: sieben Farben und bisherige Funde');
  ok(text.includes('12 Ziehungen') && text.includes('2 Scambetrüge') && text.includes('1 Wette gewonnen'), 'Heft: Zähler');
  ok(text.includes('rot ×4') && text.includes('Cola-Kugel ×6'), 'Heft: gezogene Sorten');
  ok(text.includes('Borken (Hessen) (7)') && /Alsfeld, 12\.02\.2022/.test(text), 'Heft: Orte und echte Automaten');
  ok(text.includes('Scambetrug liegt vor, wenn trotz eingeworfener Münze kein Automateninhalt gezogen werden kann'), 'Heft: die Definition aus dem Wiki');
  const zwei = node('section');
  renderAlbum(zwei, { save: { kaugummi: cleanHeft({ ...save.kaugummi, v: { 1: 3, 4: 1 }, g: { 1: 2 } }) }, tab: 'kaugummi' });
  ok(zwei.textContent.includes('1 von 7 Farben richtig getippt') && zwei.textContent.includes('2 von 3 gewonnen') && zwei.textContent.includes('0 von 1 gewonnen'), 'Heft: geschaffte Runden je Wette');
  const leer = node('section');
  renderAlbum(leer, { save: {}, tab: 'kaugummi' });
  ok(leer.textContent.includes('Noch leer'), 'leeres Heft: Hinweis, wo es Automaten gibt');
}
// --- 9. Was die Runde am Rand oben sagt, steht dort auch (Code-Audit 11 R50-K2, 20.12.2026: Eine Bestätigung wurde im
// selben Bild wieder weggenommen und stand kein einziges Bild). Mit dem echten HUD (ui.js toast, dropKey, tickNotices),
// jede Wette, mit und ohne Druck: Jeder Hinweis der Runde steht mindestens eine Sekunde, außer ein neuerer der Runde mit
// demselben Schlüssel löst ihn ab. Ebenso, wenn der Automat zu bleibt (im Minus, im Plus unter den Kosten): R50-K3 –
// stand der Wagen schon mit „🍬 Kaugummiautomat: Taste E“ daneben, nahm offerHint im nächsten Bild alles mit dem
// Schlüssel 'kaugummi' weg, auch „🍬 Kein Kleingeld“, das start eben hingestellt hatte. Der Wagen steht darum in jedem
// Fall erst 1,5 s mit dem Hinweis daneben, dann kommt K.
{
  const { installHud } = await import('./lib/fakedom.mjs');
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  // Der Abstand zählt erst, wenn der Tipp zu lesen ist. Fällt er aus, kommt der
  // nächste Hinweis im selben Bild. Genau 25 m reichen noch, danach kein Zähler.
  for (const rest of [109, 25, 24.9]) {
    const A = anfahrt({ name: 'Gifhorn', d0: TIPP.at, v: 50 / 3.6 });
    const hud = A.g.ui = new UI(document.createElement('div'));
    const strafe = hud.toast('🚓 Verwarngeld', 'bad');
    A.kg.update();
    const tipp = hud.notices[0];
    const neu = hud.toast('Raid');
    A.trip.s = A.stopS - rest;
    strafe.drop();
    if (rest < 25) {
      ok(tipp.gone && hud.notice === neu, `Gifhorn: Tipp bei ${rest} m statt des nächsten Hinweises`);
    } else {
      const meter = Number(/in (\d+) m/.exec(hud.notice?.text)?.[1]);
      ok(hud.notice === tipp && Math.abs(meter - rest) <= 5, `Gifhorn: ${meter} m bei ${rest} m Rest`);
      A.fahr(1);
      hud.tickNotices(1);
      ok(hud.notice === tipp && tipp.text.includes(`in ${meter} m`), 'Gifhorn: Die sichtbare Zahl zählt mit');
    }
  }
  // Nach dem Funkloch bleiben bei 100 km/h noch 61 m. Hinter einer Verwarnung kam der
  // Hinweis erst, als der Automat schon hinter dem Wagen lag. Ohne sie blieb er dort stehen.
  for (const warnung of [false, true]) {
    const A = anfahrt({ name: 'Gifhorn', d0: 61, v: 100 / 3.6 });
    const hud = new UI(document.createElement('div'));
    A.g.ui = hud;
    if (warnung) hud.toast('🚓 Verwarngeld', 'bad');
    A.kg.update();
    ok((warnung ? hud.notices[0] : hud.notice)?.key === 'kaugummi', 'Gifhorn: Tipp vor dem Automaten fehlt');
    let vorbei = 0;
    for (let i = 0; i < 180; i++) {
      A.fahr(1 / 30);
      hud.tickNotices(1 / 30);
      if (A.trip.s >= A.stopS && hud.notice?.key === 'kaugummi') vorbei++;
    }
    ok(vorbei === 0, 'Gifhorn: Entfernung ' + (warnung ? 'nach Verwarnung ' : '') + 'noch ' + vorbei + ' Bilder hinter dem Automaten');
  }
  for (const w of KG_WETTEN) {
    for (const [druck, wallet, money] of [[false, 0, 50], [true, 0, 50], [false, 0, 0.05], [false, -5, 0]]) {
      const H = runde(w.nr, { wallet, money });
      const hud = new UI(document.createElement('div'));
      const posted = [];
      H.g.ui.toast = (text, kind, key, parts, gilt) => {
        const n = hud.toast(text, kind, key, parts, gilt);
        posted.push({ n, text, key, at: H.g.t, shown: null, gone: null, nach: null });
        return n;
      };
      H.g.ui.dropKey = (key) => hud.dropKey(key);
      const tick = () => {
        hud.tickNotices(1 / 30);
        for (const p of posted) {
          if (p.shown === null && hud.notice === p.n) p.shown = H.g.t;
          if (p.gone === null && p.n.gone) p.gone = H.g.t;
        }
      };
      for (let i = 0; i < 45; i++) {
        H.step(1 / 30);
        tick();
      }
      H.kg.press();
      for (let i = 0; i < 90 * 30 && (H.kg.on || posted.some((p) => p.gone === null)); i++) {
        if (druck && H.kg.run && H.kg.run.phase === 'angebot' && H.g.t - H.kg.run.phaseT > 1) H.kg.tippe('ja');
        H.step(1 / 30);
        tick();
      }
      for (const p of posted) {
        const abgeloest = posted.some((q, j) => j > posted.indexOf(p) && q.key === p.key && q.at <= (p.gone ?? Infinity));
        const stand = p.shown === null ? 0 : (p.gone ?? H.g.t) - p.shown;
        ok(stand >= 1 - 1e-6 || abgeloest, `Wette ${w.nr}${druck ? ' mit Druck' : ''}, Konto ${wallet + money}: „${p.text.slice(0, 60)}“ stand ${stand.toFixed(2)} s am Rand`);
      }
      if (wallet + money < Kaugummi.kosten(w)) ok(posted.some((p) => p.text.startsWith('🍬 Kein Kleingeld')), `Wette ${w.nr}, Konto ${wallet + money}: „Kein Kleingeld“ gesagt`);
    }
  }
}
// Was zu tun ist, steht auf der Tafel (ui/automatentafel.js), solange Mini Adam draußen ist: in jedem Bild, und nichts am
// Rand nimmt ihr den Platz. (Bis 24.12.2026 stand die Wette unter den Hinweisen oben. Code-Audit 11 R72-A1, 23.12.2026:
// Kamen ein Gebot und ein Bieter-Chaos kurz davor, war sie bei allen sechs Wetten in keinem Bild zu sehen.) Mit dem echten
// HUD: Die Texte stehen da, die Taste darin als Kappe, die sechs Wetten mit der, die dran ist.
{
  const { UI } = await import('../src/ui/ui.js');
  for (const w of [...KG_WETTEN, KG_KAPUTT]) {
    for (const touchUI of [false, true]) {
      const wo = `Wette ${w.nr}${w.kaputt ? ' in Alsfeld' : ''}${touchUI ? ', Handy' : ''}`;
      const H = runde(w.nr, { wette: w, name: w.kaputt ? 'Alsfeld' : undefined, money: 50, touchUI });
      const hud = new UI(document.createElement('div'));
      const tafel = hud.automatentafel;
      const an = () => !tafel.el.classList.contains('hidden');
      H.g.ui.toast = (...a) => hud.toast(...a);
      H.g.ui.dropKey = (key) => hud.dropKey(key);
      hud.toast('🔨 kröte_mampft bietet 10 € → Fulda', 'info', 'auktion');
      hud.toast('🤑 Bieter-Chaos im Chat: Ein Gebot jagt das nächste!', 'info');
      ok(!an(), `${wo}: Tafel ohne Runde`);
      H.kg.press();
      const falsch = { angebot: 0, ziehen: 0, fertig: 0, sonst: 0 };
      const gesehen = new Set();
      for (let i = 0; i < 90 * 30 && H.kg.on; i++) {
        H.step(1 / 30);
        hud.tickNotices(1 / 30);
        const T = H.kg.tafel();
        tafel.update(T);
        const R = H.kg.run;
        if (!T || !R) {
          if (an()) falsch.sonst++;
          continue;
        }
        const text = tafel.el.textContent;
        const da = {
          angebot: () => text.includes(w.frage) && text.includes('Ja') && text.includes('Nein') &&
            text.includes(fmtEuro(w.ja)) && text.includes(fmtEuro(w.nein)) && text.includes(T.glaubt + ' %') && text.includes(100 - T.glaubt + ' %'),
          ziehen: () => text.includes(w.frage) && text.includes('von ' + w.n) && text.includes(touchUI ? 'Antippen' : 'E ·'),
          fertig: () => text.includes(R.bilanz) && text.includes('Ohne Tipp') && text.includes(R.ergebnis === 'ja' ? 'Ja gewinnt' : 'Nein gewinnt'),
        }[T.phase]();
        if (!an() || !da || /[{}]|undefined|null|NaN/.test(text)) falsch[T.phase]++;
        gesehen.add(T.phase);
      }
      ok(gesehen.size === 3 && Object.values(falsch).every((n) => n === 0), wo + ' Fehler in Tafel ' + JSON.stringify(falsch));
      ok(!an(), wo + ' Tafel nach der Runde');
    }
  }
}
// alle Texte haben Bezug: Datum oder Ort der echten Streams stehen dabei
ok(KG_TEXT.echt.gifhorn.some((t) => t.includes('06.02.2022')) && KG_TEXT.echt.dillich.some((t) => /Sieben/.test(t)), 'Chat kennt die echten Automaten');
ok(DILLICH.map((w) => w.nr).join() === '1,3,4', 'die drei Originale an der bunten Kammer');

console.log(`kaugummi-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
