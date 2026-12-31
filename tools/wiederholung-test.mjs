// Prüfstand: Zwei Zuschauer schreiben nicht kurz nacheinander denselben Satz (Code-Audit 11, Runde 55, R55-Z1 bis Z3).
// Game.chatLine verspricht „eine Zeile aus dem Vorrat, die nicht gerade erst im Chat stand – zweimal derselbe Satz
// untereinander sähe nach einem Fehler aus“. Klasse: Wer mehrere Zeilen für denselben Moment aus einem kleinen Vorrat
// würfelt (Gruß der Stammgäste, Rufe zum Glücksrad, Beitritte zum Fanclub, Reaktion auf die gekaufte Hupe), oder wer
// „nicht gerade erst“ mit ein paar Würfen versucht, muss eine frische Zeile nehmen, solange es eine gibt.
//   1. chatLine: Standen fast alle Zeilen eben im Chat, kommt die frische (R55-Z1). Und der Chat mischt: Jeder Satz eines
//      Vorrats kommt einmal dran, bevor sich einer wiederholt, danach liegt zwischen zwei gleichen immer mehr als die
//      Hälfte des Vorrats (22.12.2026).
//   2. Stammgäste: Kein Gruß zweimal im selben Stream – erster Stream (alle zum ersten Mal da) und später (R55-Z2). Und
//      erst der Gruß, dann Spende, Wette und Abo: Vor seinem Gruß kommt ein Stammgast im Stream nirgends vor (R73-A5).
//   3. Glücksrad (zwei Rufe), Fanclub-Beitritte, gekaufte Hupe: verschiedene Sätze (R55-Z3); Kofferraum-Kamera: nicht die
//      Sätze vom letzten Mal.
//   4. Simulierte Streams: Kein Satz eines Zuschauers steht innerhalb von 14 Zeilen zweimal, außer Chören und
//      Abstimmungen, bei denen sich Rufe wiederholen sollen. Und der Chat merkt sich nur Sätze aus den Vorräten, keine
//      fertigen Texte mit Namen und Orten (sein Gedächtnis chatWann wüchse sonst ohne Grenze).
//   5. Abos: Zu einer Verlängerung schreibt niemand „Neues Abo!“ und zu einem neuen Abo niemand „Verlängert!“ (22.12.2026).
//   6. Bieterduell um Siegen oder Trier: Der Chat staunt, wenn der Ort das Duell gewinnt, nicht bei jedem seiner Gebote
//      (Rüttel-Probe, 22.12.2026).
//   7. Geplauder (Game.plauderei, 22.12.2026): Ein Satz kommt erst wieder, wenn der Chat PLAUDER_RUHE andere schrieb,
//      solange einer der Vorräte noch einen frischen hat. Hat der Vorrat zur Stimmung selbst einen, kommt der Satz von
//      dort. Kurze Rufe („zzz“) merkt sich der Chat nicht: Sie kommen so oft, wie sie im Vorrat stehen, und füllen nicht
//      die Lücke. Und der übrige Stream bleibt derselbe, der Chat zieht dafür nichts aus Math.random.
//   8. Megafon (alle 15 Sekunden zu haben): zwölf Rufe, zwölf verschiedene Antworten. Und was im Stream immer wieder
//      vorkommt, schöpft aus einem Vorrat der Datentabellen, nicht aus zwei, drei Sätzen im Code (22.12.2026).
//   9. OMI nach Remplern und in zu schnellen Kurven, und das Pflaster am Ziel (R64-A9): keinen Satz, der jünger als
//      ANSAGE.sperre ist, solange einer der drei älter ist; danach schweigt sie in der Kurve, zum Rempler kommt der älteste.
//  10. Megafon-Wünsche des Chats (R65-A4): Kein Wunsch kommt wieder, bevor alle anderen dran waren, und jeder kommt vor.
//      Und das Gedächtnis dahinter (Game.tvFresh, auch für Grüße und OMI-Sätze der Folgen): Sind alle Sätze eines kleinen
//      Vorrats schon gefallen, kommt immer der, der am längsten her ist, nicht wieder der erste (R65-A5).
//  11. Sammelaktionen (R66-A12): Es gibt vier, und nie ist die nächste dieselbe wie die letzte.
//  12. Radio Nordfriesland (R76-A5): Auf seinen Gruß antworten zwei, und zwar verschieden.
//   node tools/wiederholung-test.mjs
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { PLAUDER_RUHE } from '../src/game/parts/stream.js';
import { STAMM_CFG, Stammgaeste } from '../src/game/stamm.js';
import { TAKT } from '../src/game/navi.js';
import { AKTIONEN, CHAT, MEGAFON_WUENSCHE, SAMMELAKTIONEN, STAMM, STAMM_LINES } from '../src/data.js';
import { FANCLUB } from '../src/game/spezialfolgen.js';
import { FLEETBALL, GLUECKSRAD, INSELRADIO } from '../src/data-memes.js';
import { DAMAGE_LINES, ZONES, damageLine } from '../src/game/damage.js';
import { FACTS, untag } from '../src/game/game.js';
import { ANSAGE } from '../src/game/studio.js';
import { places } from '../src/map/graph.js';
import { mulberry32 } from '../src/util.js';
import { vielfahrer } from './lib/gluecksrad.mjs';
import { alleTexte, dateien } from './lib/quelltexte.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// --- 1. chatLine --------------------------------------------------------------------------------------------------
{
  const S = makeStream({ seed: 3, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const pool = ['Erste Zeile im Vorrat', 'Zweite Zeile im Vorrat', 'Dritte Zeile im Vorrat'];
  // jeder Wurf trifft die erste Zeile, die eben im Chat stand
  g.chatLine([pool[0]]);
  g.chatRnd = () => 0;
  const a = g.chatLine(pool);
  ok(a !== pool[0], `chatLine: alle Würfe trafen die eben gesagte Zeile, und sie kam noch einmal („${a}“)`);
  // zufällig: Stand ein Teil des Vorrats eben im Chat, kommt nie eine davon, solange eine frische passt
  const R = mulberry32(55);
  g.chatRnd = R;
  let wieder = 0;
  for (let k = 0; k < 3000; k++) {
    const n = 2 + Math.floor(R() * 4);
    const vorrat = Array.from({ length: n }, (_, i) => `Zeile ${i} von ${n} im Vorrat ${k}`);
    const eben = vorrat.filter(() => R() < 0.7).slice(0, n - 1);
    for (const l of eben) g.chatLine([l]);
    if (eben.includes(g.chatLine(vorrat))) wieder++;
  }
  ok(wieder === 0, `chatLine: ${wieder} von 3000 Zeilen standen eben schon im Chat, obwohl eine frische passte`);
  // derselbe Satz in zwei Vorräten, in einem mit Stichwort davor: Er gilt als eben gesagt, gleich in welcher Reihenfolge
  // (Rüttel-Probe, 22.12.2026, Verschiebung 16: „Falsche Bude? 😂“ als Randbemerkung und zwei Sekunden später zur Ankunft)
  const stichwort = `[${Object.keys(FACTS).find((k) => g.fits(`[${k}] x`))}] `;
  g.chatRnd = () => 0;
  [[stichwort, ''], ['', stichwort]].forEach(([erst, dann], i) => {
    const satz = `Satz ${i} steht in zwei Vorräten`;
    g.chatLine([erst + satz]);
    ok(g.eben(erst + satz) && g.eben(dann + satz), `chatLine: „${erst}${satz}“ stand eben im Chat, und eben() weiß es nicht (mit Stichwort ${g.eben(stichwort + satz)}, ohne ${g.eben(satz)})`);
    const b = g.chatLine([dann + satz, `Satz ${i} ist frisch`]);
    ok(b !== satz, `chatLine: „${erst}${satz}“ kam als „${dann}${satz}“ gleich noch einmal`);
  });
  g.chatRnd = R;
  // der Chat mischt (22.12.2026): jeder Satz einmal, bevor sich einer wiederholt, und danach nie bald derselbe
  for (const n of [2, 3, 5, 8, 13, 30, 75]) {
    const vorrat = Array.from({ length: n }, (_, i) => `Satz ${i} von ${n}`);
    const gesagt = Array.from({ length: 20 * n }, () => g.chatLine(vorrat));
    const runde = new Set(gesagt.slice(0, n)).size;
    ok(runde === n, `chatLine: In den ersten ${n} Zeilen aus einem Vorrat von ${n} kamen nur ${runde} verschiedene Sätze`);
    let abstand = Infinity;
    const zuletzt = new Map();
    gesagt.forEach((l, i) => {
      if (zuletzt.has(l)) abstand = Math.min(abstand, i - zuletzt.get(l));
      zuletzt.set(l, i);
    });
    ok(abstand > n / 2, `chatLine: Vorrat von ${n} Sätzen, derselbe kam nach ${abstand} Zeilen wieder`);
    ok(zuletzt.size === n && new Set(gesagt.slice(-3 * n)).size > n * 0.8, `chatLine: Vorrat von ${n} Sätzen, zuletzt nur noch ${new Set(gesagt.slice(-3 * n)).size} verschiedene`);
  }
  // … aus einem gemischten Vorrat immer noch auch die kurzen Rufe, und die dürfen sich häufen
  const kurz = Array.from({ length: 300 }, () => g.chatLine(['F', 'F', 'Ein ganzer Satz dazu', 'Und noch ein Satz']));
  const f = kurz.filter((l) => l === 'F').length;
  ok(f > 100 && f < 200, `chatLine: „F“ kam in ${f} von 300 Zeilen, erwartet rund die Hälfte`);
  // … auch wenn nur frische Sätze gelten (ruhe): Den kurzen Ruf merkt sich der Chat nicht, er ist also immer frisch. War
  // der übrige Vorrat eben dran, kommt trotzdem meist nichts von dort, und der Ruf nur so oft, wie er im Vorrat steht
  const muede = ['zzz', ...Array.from({ length: 39 }, (_, i) => `Müder Satz ${i} im Vorrat`)];
  for (const l of muede.slice(1)) g.chatLine([l]);
  const z = Array.from({ length: 4000 }, () => g.chatLine(muede, PLAUDER_RUHE)).filter(Boolean).length;
  ok(z > 50 && z < 160, `chatLine: Jeder Satz eines Vorrats von 40 war eben dran, „zzz“ kam in ${z} von 4000 Würfen, erwartet rund 100`);
}

// --- 2. Stammgäste ------------------------------------------------------------------------------------------------
{
  let doppelt = 0;
  let still = 0;
  let beispiel = null;
  for (const spaeter of [false, true]) {
    let save = { stamm: {} };
    for (let seed = 1; seed <= 400; seed++) {
      if (!spaeter) save = { stamm: {} };
      const said = [];
      const st = new Stammgaeste({ save, t: 0, later: (at, f) => f(), chat: (text, name) => said.push({ text, name }) });
      st.reset((seed * 2654435761) >>> 0);
      if (spaeter) for (const s of st.here) save.stamm[s.name].towns.push('Ort ' + (seed % 7));
      const gruesse = said.filter((s) => s.text);
      if (new Set(gruesse.map((s) => s.text)).size < gruesse.length) {
        doppelt++;
        beispiel ??= gruesse.map((s) => `${s.name}: ${s.text}`).join(' · ');
      }
      if (gruesse.length < st.here.length) still++;
    }
  }
  ok(doppelt === 0, `Stammgäste: in ${doppelt} von 800 Streams grüßen zwei mit demselben Satz (${beispiel})`);
  // (still bliebe, wer keinen freien Satz mehr fände: Für jeden, der kommen kann, gibt es seit R62-R6 einen ersten Gruß)
  ok(still === 0, `Stammgäste: ${still} Streams mit einem stillen Stammgast (höchstens ${STAMM_CFG.come[1]} zum ersten Mal da, ${STAMM_LINES.hallo.erst.length} erste Grüße)`);

  // Erst der Gruß, dann Spende, Wette und Abo (R73-A5, 24.12.2026). Einzeln, über viele Streams mit demselben Spielstand:
  // Wer noch nicht gegrüßt hat, gibt und verlängert nichts, danach schon …
  const stammNamen = new Set(STAMM.map((s) => s.name));
  const vielmals = { stamm: {} };
  const zahl = { vor: { spende: 0, abo: 0 }, nach: { spende: 0, abo: 0 } };
  for (let seed = 1; seed <= 60; seed++) {
    const warten = [];
    const st = new Stammgaeste({ save: vielmals, t: 0, later: (at, f) => warten.push(f), chat: () => {} });
    st.reset((seed * 2654435761) >>> 0);
    const fragen = (z) => {
      for (let k = 0; k < 20; k++) {
        if (stammNamen.has(st.donor('Zuschauer'))) z.spende++;
        if (stammNamen.has(st.resub()?.name)) z.abo++;
      }
    };
    fragen(zahl.vor);
    for (const f of warten) f();
    fragen(zahl.nach);
  }
  ok(zahl.vor.spende + zahl.vor.abo === 0, `Stammgäste: vor dem Gruß ${zahl.vor.spende} Spenden und ${zahl.vor.abo} Verlängerungen`);
  ok(zahl.nach.spende > 100 && zahl.nach.abo > 300, `Stammgäste: nach dem Gruß nur ${zahl.nach.spende} Spenden und ${zahl.nach.abo} Verlängerungen von je 1200 Fragen`);
  // … und in ganzen Streams, wo alle zum ersten Mal da sind: im Chat, in den Meldungen der Bots, am Rand und gesprochen
  let frueh = 0;
  let spaeter = 0;
  let wer = null;
  for (let seed = 1; seed <= 40; seed++) {
    const S = makeStream({ seed, driver: DRIVERS.mittel });
    S.step(150);
    for (const { name } of S.game.stamm.here) {
      const gruss = S.log.chat.find((l) => l.name === name && STAMM_LINES.hallo.erst.includes(l.text));
      ok(gruss, `Saat ${seed}: ${name} schaut vorbei und hat nach 150 s noch nicht gegrüßt`);
      if (!gruss) continue;
      const sonst = [S.log.chat, S.log.toast, S.log.say, S.log.speak].flat().filter((l) => l !== gruss && (l.name === name || `${l.text}`.includes(name)));
      const davor = sonst.filter((l) => l.t < gruss.t);
      if (davor.length) wer ??= `Saat ${seed}: „${davor[0].text}“, ${(gruss.t - davor[0].t).toFixed(0)} s später „${gruss.text}“ (${name})`;
      frueh += davor.length;
      spaeter += sonst.length - davor.length;
    }
  }
  ok(frueh === 0, `Stammgäste: ${frueh}-mal kommt einer vor seinem ersten Gruß vor (${wer})`);
  ok(spaeter >= 10, `Stammgäste: Nach dem Gruß kommen sie in 40 Streams nur ${spaeter}-mal vor – prüft der Abschnitt noch?`);
}

// --- 3. Glücksrad, Fanclub, gekaufte Hupe -------------------------------------------------------------------------
{
  // Glücksrad: im echten Stream, das Rad darf immer wieder drehen (im Spiel kommt es selten und erst nach zehn Brunnen).
  // Mehrere Keime, bis 25 Räder zusammen sind: In manchem Stream steht das Ziel fast immer schon fest, dort dreht keins.
  const rufe = new Set(GLUECKSRAD.chat);
  let raeder = 0;
  let gleich = 0;
  for (let seed = 5; seed < 11 && raeder < 25; seed++) {
    const S = makeStream({ seed, endless: true, live: true, driver: DRIVERS.zuegig });
    const g = S.game;
    vielfahrer(g);
    let lauf = null;
    for (let k = 0; k < 2400 && raeder < 25; k++) {
      if (!g.memes.rad) g.memes.radT = Math.min(g.memes.radT, g.t);
      const vor = S.log.chat.length;
      S.step(1);
      if (g.memes.rad && g.memes.rad !== lauf) {
        lauf = g.memes.rad;
        raeder++;
        for (let j = 0; j < 3; j++) S.step(1);
        const r = S.log.chat.slice(vor).filter((l) => rufe.has(l.text)).map((l) => l.text);
        if (r.length >= 2 && r[0] === r[1]) gleich++;
      }
    }
  }
  ok(raeder >= 10, `Glücksrad: nur ${raeder} Räder gedreht – prüft der Abschnitt noch?`);
  ok(gleich === 0, `Glücksrad: in ${gleich} von ${raeder} Rädern schrieben zwei Zuschauer denselben Ruf`);

  // Fanclub-Beitritte: jede Fanclub-Folge, mit dem echten fanclubBeitritt (seine Zeilen gleich, ohne den Stream weiterlaufen
  // zu lassen – dort könnte gerade eine echte Fanclub-Folge laufen)
  const F = makeStream({ seed: 4, endless: true, driver: DRIVERS.mittel });
  const h = F.game;
  let folgen = 0;
  let doppelt = 0;
  let beitritte = 0;
  const later = h.later;
  try {
    for (let n = 1; n <= 300; n++) {
      h.save.fanclub = undefined;
      const vor = F.log.chat.length;
      const spaeter = [];
      h.later = (at, fn) => spaeter.push(fn);
      h.fanclubBeitritt({ n }, mulberry32(n * 7919));
      h.later = later;
      for (const fn of spaeter) fn();
      const t = F.log.chat.slice(vor).filter((l) => FANCLUB.beitritt.includes(l.text)).map((l) => l.text);
      folgen++;
      beitritte += t.length;
      if (new Set(t).size < Math.min(t.length, FANCLUB.beitritt.length)) doppelt++;
    }
  } finally {
    h.later = later;
  }
  ok(beitritte >= folgen * FANCLUB.neu[0], `Fanclub: nur ${beitritte} Beitritte in ${folgen} Folgen – prüft der Abschnitt noch?`);
  console.log(`Glücksrad: ${raeder} Räder · Fanclub: ${beitritte} Beitritte in ${folgen} Folgen`);
  ok(doppelt === 0, `Fanclub: in ${doppelt} von ${folgen} Folgen traten zwei mit demselben Satz bei`);

  // Kofferraum-Kamera: Zwei Spenden öffnen sie kurz nacheinander, die Zeilen zum Fleetball-Set sind dann andere als eben
  const K = makeStream({ seed: 6, endless: true, driver: DRIVERS.mittel });
  const m = K.game.memes;
  let koffer = 0;
  let wiederholt = 0;
  let zuletzt = [];
  for (let k = 0; k < 400; k++) {
    const vor = K.log.chat.length;
    const spaeter = [];
    const merkLater = K.game.later;
    try {
      K.game.later = (at, fn) => spaeter.push(fn);
      m.trunk();
    } finally {
      K.game.later = merkLater;
    }
    for (const fn of spaeter) fn();
    const t = K.log.chat.slice(vor).map((l) => l.text).filter((x) => FLEETBALL.chat.includes(x) || FLEETBALL.streit.includes(x));
    if (!t.length) continue; // (nicht jede Öffnung bekommt eine Reaktion)
    koffer++;
    if (t.some((x) => zuletzt.includes(x))) wiederholt++;
    zuletzt = t;
  }
  ok(koffer >= 100, `Kofferraum: nur ${koffer} Reaktionen auf 400 Öffnungen – prüft der Abschnitt noch?`);
  ok(wiederholt === 0, `Kofferraum: in ${wiederholt} von ${koffer} Reaktionen stand ein Satz vom letzten Mal noch einmal da`);
  console.log(`Kofferraum: ${koffer} Reaktionen zum Fleetball-Set`);

  // gekaufte Hupe: Die Aktion schreibt „Bimmel hurra! 📯“, die Reaktion auf die Hupe nicht noch einmal dasselbe, und auch
  // sonst nichts, was sich an Mini Adams eigene Hand am Lenkrad richtet (CHAT.hupeSelbst); hupt er selbst, kommt beides
  let hup = 0;
  const gehupt = { chat: new Set(), selbst: new Set() };
  const merk = Math.random;
  try {
    for (let k = 0; k < 200; k++) {
      for (const byChat of [true, false]) {
        Math.random = () => 0; // jede Reaktion kommt
        const vor = F.log.chat.length;
        h.honk(byChat);
        Math.random = merk;
        for (const l of F.log.chat.slice(vor)) gehupt[byChat ? 'chat' : 'selbst'].add(l.text);
        if (byChat && F.log.chat.slice(vor).some((l) => CHAT.hupeSelbst.includes(l.text))) hup++;
      }
    }
  } finally {
    Math.random = merk;
  }
  ok(hup === 0, `gekaufte Hupe: ${hup}× reagierte der Chat mit „Bimmel hurra! 📯“, das die Aktion selbst schreibt, oder mit einem Satz an Mini Adams Hand am Lenkrad`);
  ok(CHAT.hupe.every((l) => gehupt.chat.has(l)), `gekaufte Hupe: nie kam ${CHAT.hupe.filter((l) => !gehupt.chat.has(l)).join(' | ')}`);
  ok([...CHAT.hupe, ...CHAT.hupeSelbst].every((l) => gehupt.selbst.has(l)), `eigene Hupe: nie kam ${[...CHAT.hupe, ...CHAT.hupeSelbst].filter((l) => !gehupt.selbst.has(l)).join(' | ')}`);
}

// --- 4. simulierte Streams ----------------------------------------------------------------------------------------
{
  // (Chöre und Abstimmungen wiederholen sich mit Absicht: „Schöner Brunnen!“ in der Folge, der Fanclub-Chor, Zahlen zum
  // Sync-Code und zur Abstimmung, kurze Rufe bis drei Zeichen wie im Gedächtnis des Chats. Und eine Zeile nur aus Emojis
  // ist kein Satz: Lacht im Finale der ganze Chat, während gerade der Lach-Schwall läuft, schreiben zwei „😂😂😂“. So
  // war es in 2 von 160 Streams, 22.12.2026)
  const CHOR = /^(Schö+ner Brunnen!|SCHÖNER BRUNNEN!)/;
  const erlaubt = (t) => t.length <= 3 || !/\p{L}/u.test(t) || CHOR.test(t) || FANCLUB.chor.includes(t);
  let zeilen = 0;
  const funde = [];
  const imQuelltext = new Set(alleTexte().map((t) => untag(t.text)));
  const fertig = [];
  let gemerkt = 0;
  for (const seed of [1, 2, 5, 7, 9]) {
    const S = makeStream({ seed, endless: true, live: true, driver: DRIVERS.zuegig });
    // (stand der ganze passende Vorrat eben erst im Chat, wiederholt chatLine mit Absicht: Diese Zeilen zählen nicht)
    const g = S.game;
    const chatLine = g.chatLine.bind(g);
    const erschoepft = new Set();
    g.chatLine = (pool, ruhe) => {
      const fits = pool.filter((l) => g.fits(l));
      const voll = fits.every((l) => g.eben(l));
      const line = chatLine(pool, ruhe);
      if (voll) erschoepft.add(line);
      return line;
    };
    for (let k = 0; k < 2400; k++) S.step(1);
    gemerkt += g.chatWann.size;
    fertig.push(...[...g.chatWann.keys()].filter((l) => !imQuelltext.has(l)));
    const zuschauer = S.log.chat.filter((l) => !l.bot && !erschoepft.has(l.text));
    const zuletzt = new Map();
    zuschauer.forEach((l, i) => {
      zeilen++;
      if (erlaubt(l.text)) return;
      const j = zuletzt.get(l.text);
      if (j !== undefined && i - j <= 14) funde.push(`Keim ${seed}, ${Math.round(zuschauer[j].t)} s und ${Math.round(l.t)} s: „${l.text}“`);
      zuletzt.set(l.text, i);
    });
  }
  ok(!funde.length, `simulierte Streams: ${funde.length} Sätze zweimal innerhalb von 14 Zeilen (${funde.slice(0, 4).join(' · ')})`);
  ok(gemerkt > 1000, `simulierte Streams: Der Chat merkte sich nur ${gemerkt} Sätze – prüft der Abschnitt noch?`);
  ok(!fertig.length, `chatLine merkt sich ${fertig.length} fertige Texte statt der Sätze aus dem Vorrat, das Gedächtnis wächst mit jedem Namen (${fertig.slice(0, 3).join(' · ')})`);
  console.log(`Simulierte Streams: ${zeilen} Zeilen von Zuschauern, ${funde.length} Wiederholungen`);
}

// --- 5. Abos ------------------------------------------------------------------------------------------------------
{
  const S = makeStream({ seed: 8, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const later = g.later;
  const nur = { new: new Set(CHAT.subNeu), resub: new Set(CHAT.resub) };
  const je = { new: 0, resub: 0 };
  let falsch = null;
  try {
    g.later = (at, fn) => fn(); // alle Rufe sofort
    for (let k = 0; k < 400; k++) {
      const art = k % 2 ? 'resub' : 'new';
      const vor = S.log.chat.length;
      g.onStream({ type: 'sub', kind: art, months: 7, tier: 1, amount: 2.5 });
      const t = S.log.chat.slice(vor).filter((l) => !l.bot).map((l) => l.text);
      je[art] += t.filter((x) => nur[art].has(x)).length;
      const fremd = t.find((x) => nur[art === 'new' ? 'resub' : 'new'].has(x));
      if (fremd) falsch ??= `${art === 'new' ? 'neues Abo' : 'Verlängerung'}: „${fremd}“`;
    }
  } finally {
    g.later = later;
  }
  ok(!falsch, `Abos: Der Ruf passt nicht zum Abo (${falsch})`);
  ok(je.new >= 20 && je.resub >= 20, `Abos: nur ${je.new} Rufe eigens zu neuen Abos und ${je.resub} zu Verlängerungen – prüft der Abschnitt noch?`);
  // (Zeilen, die schon im Wortlaut nur zu einem von beiden passen, stehen nicht im gemeinsamen Vorrat)
  const gemeinsam = CHAT.sub.filter((l) => /neues abo|willkommen|verläng|stammgast|stammzuschauer/i.test(l));
  ok(!gemeinsam.length, `Abos: Im Vorrat für beide steht „${gemeinsam[0]}“`);
  console.log(`Abos: ${je.new} eigene Rufe zu neuen, ${je.resub} zu verlängerten`);
}

// --- 6. Bieterduell um Siegen oder Trier --------------------------------------------------------------------------
// Im Duell kommt derselbe Ort mit jedem zweiten Gebot wieder. Bis 22.12.2026 schrieb der Chat zu jedem „SIEGEN SETZT SICH
// DURCH?! 😱“, auch wenn Siegen beim Satz schon wieder überboten war; 4. fand es erst unter RUETTEL=4 (Keim 2, dreimal in
// 16 s). Gebaut: ein Duell mit fünf oder sechs Geboten, in dem der Herausforderer auf Siegen (Trier) bietet – einmal
// gewinnt er, einmal der andere. Und setzt ihn gleich darauf noch ein einzelnes Gebot, steht derselbe Satz nicht wieder da.
{
  const STAUNT = { siegen: /^SIEGEN SETZT SICH DURCH/, trier: /^(TRIER\?!|Trier … der dritte|Ich glaub es erst, wenn)/ };
  const bilanz = [];
  for (const [special, satz] of Object.entries(STAUNT)) {
    for (const gewinnt of [true, false]) {
      // (es gibt ein anderes Ziel, das der andere Bieter hält, kein Rennen läuft, und bis zum Zuschlag nach dem Ziel-Takt
      // sind es noch anderthalb Minuten: Das Duell und das Gebot danach dauern bis zu einer. Meist ist es nach einer halben
      // Minute so weit. Bekam aber gleich ein Fernziel den Zuschlag, erst Stunden später: Dann ein anderer Stream)
      let S;
      let g;
      const frei = () => g.auction.phase === 'offen' && !g.roundNew && !g.tv && !g.duel && !g.siegenGegen && g.bidPlan.kind === 'step' && !!g.navi.target && !g.navi.target.special && !g.navi.crossingLocked && g.taktRest() > TAKT.schluss + 90;
      for (let seed = 4; seed < 14 && !(g && frei()); seed++) {
        S = makeStream({ seed, endless: true, driver: DRIVERS.mittel });
        g = S.game;
        for (let i = 0; i < 240 && !frei(); i++) S.step(1);
      }
      const ort = g.navi.targets.find((x) => x.special === special);
      const gebote = [];
      const changeNavi = g.changeNavi.bind(g);
      g.changeNavi = (...a) => {
        changeNavi(...a);
        gebote.push({ t: g.t, ort: g.navi.target === ort });
      };
      const zeilen = (t0) => S.log.chat.filter((m) => !m.bot && m.t >= t0 && satz.test(m.text));
      /** Ein Gebot auf den Ort; im Duell folgen n weitere im Wechsel (auf ihn das erste, dritte, fünfte). Danach 4 s Ruhe. */
      const bieten = (n) => {
        gebote.length = 0;
        const t0 = g.t;
        g.eco.bids.duel = n;
        g.bidPlan = { kind: n ? 'duel' : 'step', first: !!n, increment: 10, delay: 0 };
        g.T.bid = 0;
        g.pickBidTarget = () => ort;
        for (let i = 0; i < 120 && gebote.length <= n; i++) S.step(0.5);
        delete g.pickBidTarget;
        g.T.bid = 300;
        S.step(4);
        return zeilen(t0);
      };
      const wer = `${ort.name} ${gewinnt ? 'gewinnt' : 'verliert'} das Duell`;
      const z = bieten(gewinnt ? 4 : 5);
      const n = gebote.filter((x) => x.ort).length;
      ok(frei() || g.duel, `${wer}: Die Auktion lief nicht weiter (${g.auction.phase}) – prüft der Abschnitt noch?`);
      ok(n === 3 && gebote.length === (gewinnt ? 5 : 6) && gebote.at(-1).ort === gewinnt, `${wer}: ${n} von ${gebote.length} Geboten auf ${ort.name}, zuletzt ${gebote.at(-1)?.ort} (der Fall prüft nichts)`);
      ok(z.length === (gewinnt ? 1 : 0), `${wer}: Der Chat staunt ${z.length}-mal (erwartet ${gewinnt ? 1 : 0}): ${z.map((m) => `${(m.t - gebote[0].t).toFixed(1)} s „${m.text}“`).join(', ')}`);
      if (gewinnt) {
        ok(z[0]?.t >= gebote.at(-1).t, `${wer}: Der Chat staunt vor dem letzten Gebot`);
        g.duel = null;
        g.navi.overbid(g.player.s, 'Dachs', 10, g.navi.targets.find((x) => x !== ort && !x.special));
        const nochmal = bieten(0);
        ok(gebote.length === 1 && gebote[0].ort && gebote[0].t - z[0]?.t < 5, `${wer}, dann ein einzelnes Gebot: ${gebote.length} Gebote (der Fall prüft nichts)`);
        ok(nochmal.length === (special === 'siegen' ? 0 : 1) && nochmal[0]?.text !== z[0]?.text, `${wer}, dann ein einzelnes Gebot: erst „${z[0]?.text}“, ${(gebote[0]?.t - z[0]?.t).toFixed(0)} s später ${nochmal.length ? `„${nochmal[0].text}“` : 'nichts'}`);
        bilanz.push(`${ort.name}: 1× zum Sieg, gleich danach ${nochmal.length ? 'ein anderer Satz' : 'keiner'}`);
      } else bilanz.push(`${ort.name}: 0× bei der Niederlage`);
    }
  }
  console.log(`Bieterduell: ${bilanz.join(' · ')}`);
}

// --- 7. Geplauder -------------------------------------------------------------------------------------------------
// In einer Stunde bester Laune kam bis 22.12.2026 dieselbe Zeile aus CHAT.cheerful bis zu sechsmal, während drei von vier
// Zeilen aus CHAT.meme gar nicht drankamen. Gemessen am echten Stream, je Satz des Geplauders:
{
  const stream = (seed, driver, minuten, plauderei) => {
    const S = makeStream({ seed, endless: true, driver });
    const g = S.game;
    const echt = g.plauderei.bind(g);
    const saetze = [];
    g.plauderei = plauderei ? (pool) => plauderei(g, pool) : (pool) => {
      const wann = new Map(g.chatWann);
      const nr = g.chatNr;
      // (frisch: Er stand lange nicht im Chat, und sein Zitat fiel auch nicht eben erst mit anderen Worten drumherum,
      // erzaehlt.js: Sonst kommt lieber einer aus einem anderen Vorrat, R81-A29. Von denen, die heute schon dran waren, sieht
      // chatLine nur die ältesten durch, game.js CHAT_ALT)
      const frisch = (p) => {
        const da = p.filter((l) => g.fits(l)).map(untag).filter((l) => l.length > 3 && !(nr - wann.get(l) < PLAUDER_RUHE));
        const alt = da.filter((l) => wann.has(l)).sort((a, b) => wann.get(a) - wann.get(b));
        return [...da.filter((l) => !wann.has(l)), ...alt.slice(0, Math.ceil(alt.length * 0.4))].some((l) => !g.erzaehlt.schon(l, nr, wann.get(l)));
      };
      const passt = pool.filter((l) => g.fits(l)).map(untag);
      const eigener = frisch(pool);
      const irgendeiner = eigener || frisch(CHAT.meme) || frisch(CHAT.ambient);
      const satz = echt(pool);
      // (der Satz aus dem Vorrat, vor {city}: der jüngste Eintrag im Gedächtnis des Chats)
      const roh = g.chatNr > nr ? [...g.chatWann].find(([, n]) => n === g.chatNr)[0] : satz;
      saetze.push({ satz, abstand: nr - (wann.get(roh) ?? -Infinity), eigener, irgendeiner, ausPool: pool.some((l) => untag(l) === roh), kurz: satz.length <= 3, kurzSoll: passt.length ? passt.filter((l) => l.length <= 3).length / passt.length : 0 });
      return satz;
    };
    for (let k = 0; k < minuten * 60; k++) S.step(1);
    return { saetze, log: S.log };
  };
  let n = 0;
  let zuFrueh = 0;
  let fremd = 0;
  let erschoepft = 0;
  let beispiel = null;
  let kurz = 0;
  let kurzSoll = 0;
  // (bester Laune, mittel und gelangweilt: Jede Stimmung hat ihren eigenen Vorrat)
  for (const [seed, driver] of [[11, DRIVERS.zuegig], [7, DRIVERS.gemuetlich], [5, DRIVERS.troedler]]) {
    const { saetze } = stream(seed, driver, 60);
    n += saetze.length;
    for (const x of saetze) {
      if (!x.irgendeiner) erschoepft++;
      else if (x.abstand < PLAUDER_RUHE) {
        zuFrueh++;
        beispiel ??= `Keim ${seed}: „${x.satz}“ nach ${x.abstand} anderen`;
      }
      if (x.eigener && !x.ausPool) fremd++;
      if (x.kurz) kurz++;
      kurzSoll += x.kurzSoll;
    }
  }
  ok(n > 1800, `Geplauder: nur ${n} Sätze in drei Stunden – prüft der Abschnitt noch?`);
  ok(!zuFrueh, `Geplauder: ${zuFrueh} von ${n} Sätzen kamen wieder, bevor ${PLAUDER_RUHE} andere im Chat standen, obwohl ein frischer passte (${beispiel})`);
  ok(!fremd, `Geplauder: ${fremd} von ${n} Sätzen kamen aus einem anderen Vorrat, obwohl der zur Stimmung einen frischen hatte`);
  // (sonst wäre die Ruhe zu lang für die Vorräte, und der Chat wiederholte sich doch wieder nach Belieben)
  ok(erschoepft < n * 0.02, `Geplauder: ${erschoepft} von ${n} Sätzen fanden in keinem Vorrat mehr etwas Frisches`);
  // Kurze Rufe („zzz“) kommen so oft, wie sie in den Vorräten stehen, und füllen nicht die Lücke, wenn dort sonst nichts
  // frisch ist (22.12.2026, von Codex gefunden: Wer trödelte, las „zzz“ 243-mal in einer Stunde). Die Zahl schwankt wie bei
  // jedem Würfel um die erwartete, die Grenze liegt fünf Standardabweichungen darüber.
  ok(kurzSoll > 2, `Geplauder: nur ${kurzSoll.toFixed(1)} kurze Rufe zu erwarten – prüft der Abschnitt noch?`);
  ok(kurz <= kurzSoll + 5 * Math.sqrt(kurzSoll), `Geplauder: ${kurz} kurze Rufe („zzz“), nach ihrem Anteil in den Vorräten wären es rund ${kurzSoll.toFixed(0)}`);
  // der übrige Stream, mit und ohne diese Regel: dieselben Zahlungen, Ziele und gesprochenen Sätze
  const rest = (S) => JSON.stringify([S.log.speak.map((x) => [x.t, x.who, x.text]), S.log.chat.filter((l) => l.bot).map((l) => [l.t, l.text])]);
  const mit = stream(5, DRIVERS.zuegig, 25);
  const ohne = stream(5, DRIVERS.zuegig, 25, (g, pool) => g.chatLine(pool) || g.chatLine(CHAT.ambient));
  ok(rest(mit) === rest(ohne), 'Geplauder: Die Ruhe zwischen gleichen Sätzen ändert den übrigen Stream');
  console.log(`Geplauder: ${n} Sätze in drei Stunden, ${zuFrueh} zu früh wieder, ${erschoepft} ohne frischen Satz, ${kurz} kurze Rufe (erwartet ${kurzSoll.toFixed(0)})`);
}

// --- 8. Auf Knopfdruck --------------------------------------------------------------------------------------------
// Bis 22.12.2026 antwortete der Chat auf das Megafon mit einem von drei Sätzen, die fest im Code standen: Beim vierten Ruf
// las man den ersten zum zweiten Mal. Genauso bei Leitplanke, überholter Polizei, links ohne Freigabe, Funkloch mit
// Satellitenschüssel und nach dem Regen.
{
  const S = makeStream({ seed: 4, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const antworten = [];
  for (let i = 0; i < 12; i++) {
    S.step(16);
    const vorher = S.log.chat.length;
    g.useMegafon();
    if (S.log.chat.length > vorher) antworten.push(S.log.chat.at(-1).text);
  }
  ok(antworten.length === 12, `Megafon: ${antworten.length} Antworten auf zwölf Rufe – prüft der Abschnitt noch?`);
  ok(new Set(antworten).size === antworten.length, `Megafon: zwölf Rufe, nur ${new Set(antworten).size} verschiedene Antworten: ${[...new Set(antworten)].join(' · ')}`);
  // Listen im Code: nur für Momente, die ein Stream selten oder nie hat (erster Satz der Liste)
  const SELTEN = [
    'SIEGEN!', 'Siegen wurde überboten. Wie immer 😂', // jemand bietet Siegen, jemand überbietet es
    'Walte Walte Walte Walte', 'SIEGEN!!! Es ist tatsächlich passiert 😱', 'Diesmal die richtige Bude! 🌭', // Ankunft an diesem einen Ort
    'TRIER!!! Wir sind wirklich in Trier 😱🍷', 'HOLGER! HOLGER! 📣',
  ];
  const listen = dateien('src/game').flatMap((d) => [...readFileSync(new URL('../' + d, import.meta.url), 'utf8').matchAll(/\b(?:chatLine|burst)\(\[\s*(['"`])((?:\\.|(?!\1).)*)\1/g)].map((m) => [d, m[2]]));
  for (const [d, satz] of listen) ok(SELTEN.includes(satz), `${d}: Der Chat schöpft aus einer Liste im Code („${satz}“ …) – gehört als Vorrat nach src/data-chat.js`);
  for (const satz of SELTEN) ok(listen.some(([, t]) => t === satz), `Liste „${satz}“ gibt es im Code nicht mehr: Ausnahme streichen`);
  console.log(`Megafon: ${antworten.length} Rufe, ${new Set(antworten).size} verschiedene Antworten; ${listen.length} Listen im Code`);
}

// --- 9. OMI nach Remplern und in Kurven ---------------------------------------------------------------------------
{
  // welcher Satz aus DAMAGE_LINES das ist: fertiger Text → Vorlage mit {wo}, {teil} und {auch}
  const vorlage = new Map();
  for (const [kind, list] of Object.entries(DAMAGE_LINES)) {
    list.forEach((z, i) => ZONES.forEach((zone) => [1, 2].forEach((stufe) => vorlage.set(damageLine(kind, zone, () => (i + 0.5) / list.length, null, stufe), z))));
  }
  /** Ein Stream mit Remplern und zu schnellen Kurven; ersatz: OMIs Satz anders gezogen (Gegenprobe). */
  const stream = (seed, ersatz = null) => {
    const S = makeStream({ seed, endless: true, driver: DRIVERS.zuegig, upgrades: { polster: 2 } });
    const { game: g, p } = S;
    const saetze = [];
    const zieht = ersatz || g.schadenSatz.bind(g);
    g.schadenSatz = (kind, zone, schweigen) => {
      const satz = zieht(kind, zone, schweigen);
      saetze.push({ kind, satz, t: g.t });
      return satz;
    };
    // (die Kurve kommt wie im Spiel aus Player.update)
    const update = p.update.bind(p);
    let kurve = false;
    p.update = (...a) => {
      update(...a);
      if (kurve) p.events.push({ type: 'understeer' });
      kurve = false;
    };
    for (let k = 1; k <= 2400; k++) {
      kurve = k % 26 === 0;
      if (k % 40 === 0 && p.maxHits - p.hits > 1 && !g.tv && !g.charging) g.onCrash({ type: 'crash', car: { s: p.s, speed: p.speed, len: 4.6, w: 1.9, behavior: 'normal' }, lonOverlap: 3, latOverlap: 0.3, dx: k % 80 ? 1 : -1, ds: 0 });
      S.step(1);
    }
    return { S, saetze };
  };
  const zuFrueh = ({ saetze }) => {
    const wann = new Map();
    const funde = [];
    for (const { kind, satz, t } of saetze) {
      const her = (z) => t - (wann.get(z) ?? -Infinity);
      const frisch = DAMAGE_LINES[kind].filter((z) => her(z) >= ANSAGE.sperre);
      if (satz === null) {
        if (kind !== 'understeer' || frisch.length) funde.push(`${Math.round(t)} s: kein Satz zu „${kind}“`);
        continue;
      }
      const z = vorlage.get(satz);
      const alt = Math.max(...DAMAGE_LINES[kind].map(her));
      if (!z || (her(z) < ANSAGE.sperre && (frisch.length || kind === 'understeer' || her(z) < alt))) funde.push(`${Math.round(t)} s: „${satz}“ nach ${Math.round(her(z))} s`);
      wann.set(z, t);
    }
    return funde;
  };
  const zahl = {};
  for (const seed of [1, 2, 3, 4]) {
    const lauf = stream(seed);
    const funde = zuFrueh(lauf);
    ok(!funde.length, `OMI, Keim ${seed}: ${funde.length} Sätze zu früh wieder oder ausgelassen (${funde.slice(0, 3).join(' · ')})`);
    for (const { kind, satz } of lauf.saetze) zahl[kind] = (zahl[kind] || 0) + (satz ? 1 : 0);
    // (niemand geht daran vorbei: Jeder dieser Sätze in Stimme und Einblendungen kam aus Game.schadenSatz)
    const gezogen = new Set(lauf.saetze.map((x) => x.satz));
    const fremd = [...lauf.S.log.say.map((x) => x.text), ...lauf.S.log.toast.map((x) => x.text.replace('🩹 ', ''))].filter((x) => vorlage.has(x) && !gezogen.has(x));
    ok(!fremd.length, `OMI, Keim ${seed}: ${fremd.length} Sätze ohne Gedächtnis (${fremd.slice(0, 2).join(' · ')})`);
  }
  ok(['first', 'more', 'last', 'repair', 'understeer'].every((k) => zahl[k] >= 3), `OMI: zu wenige Sätze, prüft der Abschnitt noch? (${JSON.stringify(zahl)})`);
  // Gegenprobe: blind gezogen wie vorher fällt es auf
  ok(zuFrueh(stream(1, (kind, zone) => damageLine(kind, zone))).length > 5, 'OMI: Die Gegenprobe mit blind gezogenen Sätzen fällt nicht auf');
  // „Der Tesla sammelt Andenken, jetzt auch rechts“ nur, wenn die rechte Seite bis dahin heil war (R75-A2): vier Rempler,
  // rechts, links, links, rechts, und nach jedem dieser Satz zur getroffenen Seite
  {
    const S = makeStream({ seed: 1, endless: true, driver: DRIVERS.zuegig, upgrades: { polster: 2 } });
    const { game: g, p } = S;
    const saetze = [1, -1, -1, 1].map((dx) => {
      g.onCrash({ type: 'crash', car: { s: p.s, speed: p.speed, len: 4.6, w: 1.9, behavior: 'normal' }, lonOverlap: 3, latOverlap: 0.3, dx, ds: 0 });
      // (von drei Sätzen kommt in drei Zügen jeder einmal)
      g.omiGesagt.clear();
      const satz = DAMAGE_LINES.more.map(() => g.schadenSatz('more', dx > 0 ? 'right' : 'left')).find((z) => /Andenken/.test(z));
      S.step(3);
      return satz.replace('Der Tesla sammelt Andenken, ', '');
    });
    ok(saetze.join(' ') === 'jetzt auch rechts. jetzt auch links. schon wieder links. schon wieder rechts.', `OMI: Andenken nach rechts, links, links, rechts: ${saetze.join(' ')}`);
    // … und eine Seite, die nur ein Pflaster oder einen Kratzer trägt, war auch nicht heil (24.12.2026: Nach der Reparatur
    // hieß es „jetzt auch hinten“, das Pflaster saß noch auf der Stelle)
    const D = p.damage;
    const nach = (vorher, zone) => {
      D.reset();
      vorher();
      D.hit(zone);
      g.omiGesagt.clear();
      return DAMAGE_LINES.more.map(() => g.schadenSatz('more', zone)).find((z) => /Andenken/.test(z)).replace('Der Tesla sammelt Andenken, ', '');
    };
    const pflaster = () => (D.hit('rear'), D.repair(1));
    const faelle = [nach(() => {}, 'rear'), nach(pflaster, 'rear'), nach(pflaster, 'front'), nach(() => D.scrape('left'), 'left')];
    ok(D.scratches.left === 1 && faelle.join(' ') === 'jetzt auch hinten. schon wieder hinten. jetzt auch vorn. schon wieder links.', `OMI: Andenken hinten (heil), hinten (Pflaster), vorne (Pflaster hinten), links (Kratzer): ${faelle.join(' ')}`);
  }
  console.log(`OMI nach Remplern und in Kurven: ${JSON.stringify(zahl)}`);
}

// --- 10. Megafon-Wünsche des Chats und das Gedächtnis der Folgen ---------------------------------------------------
{
  /** Wie viele andere Sätze zwischen zwei gleichen mindestens liegen (Infinity: keiner kam zweimal). */
  const abstand = (saetze) => {
    let min = Infinity;
    saetze.forEach((s, i) => {
      const vor = saetze.lastIndexOf(s, i - 1);
      if (i && vor >= 0) min = Math.min(min, i - vor - 1);
    });
    return min;
  };
  const megafon = AKTIONEN.find((a) => a.id === 'megafon');
  const n = MEGAFON_WUENSCHE.length;
  for (const seed of [1, 2, 3]) {
    const S = makeStream({ seed, endless: true, driver: DRIVERS.mittel });
    const g = S.game;
    const wuensche = [];
    const say = g.speech.say.bind(g.speech);
    g.speech.say = (text, voice, o) => {
      if (MEGAFON_WUENSCHE.includes(text)) wuensche.push(text);
      return say(text, voice, o);
    };
    for (let i = 0; i < 4 * n; i++) {
      for (let k = 0; k < 60 && (g.tv || g.charging || g.automat); k++) S.step(1);
      g.liveAktion(megafon, 'Brunnenfreund');
      S.step(12);
    }
    ok(wuensche.length > 2.5 * n, `Megafon-Wünsche, Keim ${seed}: nur ${wuensche.length} von ${4 * n} waren zu hören, prüft der Abschnitt noch?`);
    ok(new Set(wuensche).size === n, `Megafon-Wünsche, Keim ${seed}: ${new Set(wuensche).size} von ${n} Wünschen kamen vor`);
    // (einer, den eine Szene verschluckt, zählt für das Gedächtnis mit: Darum darf einer der anderen fehlen)
    ok(abstand(wuensche) >= n - 3, `Megafon-Wünsche, Keim ${seed}: derselbe Wunsch kam nach ${abstand(wuensche)} anderen wieder, es gibt ${n}`);
  }
  // das Gedächtnis selbst, mit kleinen Vorräten wie in den Folgen (OMI hat zu einem Brunnen, der aus ist, zwei Sätze)
  const g = makeStream({ seed: 1, endless: true, driver: DRIVERS.mittel }).game;
  const rnd = mulberry32(65);
  for (const laenge of [2, 3, 4, 7, 11]) {
    const vorrat = Array.from({ length: laenge }, (_, i) => `Satz ${i + 1}`);
    const seen = [];
    const saetze = Array.from({ length: 60 }, () => g.tvFresh(vorrat, rnd, seen));
    ok(abstand(saetze) === laenge - 1, `Gedächtnis der Folgen: Mit ${laenge} Sätzen kam einer nach ${abstand(saetze)} anderen wieder (${saetze.slice(0, 8).join(', ')})`);
  }
  console.log(`Megafon-Wünsche: ${n} reihum`);
}

// --- 11. Sammelaktionen ---------------------------------------------------------------------------------------------
// (Code-Audit 11 R66-A12, 23.12.2026, beim Mitlesen eines Streams an Heiligabend gefunden: »Ehrenrunde der Polizei Gifhorn«
// um 4:13 und gleich wieder um 4:47, dasselbe noch einmal um 26:39 und 30:02). Die Ehrenrunde gibt es nur auf der Autobahn
// (R78-A16): in der Stadt, wo jeder Stream beginnt, die drei anderen, danach alle vier.
{
  for (const seed of [1, 2, 3]) {
    const S = makeStream({ seed, endless: true, driver: DRIVERS.mittel });
    const g = S.game;
    for (const wo of ['Stadt', 'Autobahn']) {
      for (let k = 0; k < 3000 && !!g.offAutobahn !== (wo === 'Stadt'); k++) S.step(0.2);
      const ids = [];
      for (let i = 0; i < 40; i++) {
        // die nächste gleich, statt nach drei bis vier Minuten und erst, wenn der Chat die letzte voll hat
        g.sammel = null;
        g.T.sammel = 0;
        for (let k = 0; k < 600 && !g.sammel; k++) S.step(0.2);
        if (g.sammel) ids.push(g.sammel.id);
      }
      const name = `Sammelaktionen, ${wo}, Keim ${seed}`;
      ok(ids.length === 40 && !!g.offAutobahn === (wo === 'Stadt'), `${name}: nur ${ids.length} von 40 begannen, prüft der Abschnitt noch?`);
      const zweimal = ids.filter((id, i) => i && id === ids[i - 1]);
      ok(!zweimal.length, `${name}: ${zweimal.length}-mal dieselbe gleich noch einmal (${zweimal.slice(0, 3).join(', ')})`);
      const soll = SAMMELAKTIONEN.map((a) => a.id).filter((id) => wo === 'Autobahn' || id !== 'polizei');
      ok([...new Set(ids)].sort().join() === soll.sort().join(), `${name}: Es kamen ${[...new Set(ids)].sort().join(', ')}, und nicht ${soll.join(', ')}`);
    }
  }
  console.log(`Sammelaktionen: ${SAMMELAKTIONEN.length}, nie dieselbe zweimal hintereinander`);
}

// --- 12. Radio Nordfriesland ----------------------------------------------------------------------------------------
// (Code-Audit 11 R76-A5, 24.12.2026: Beide zogen aus vier Sätzen, jedes vierte Mal schrieben sie binnen zwei Sekunden
// dasselbe. In den simulierten Streams oben fällt das nicht auf, dort kommt kaum je eine Fahrt an der Küste an)
{
  const S = makeStream({ seed: 1, endless: true, driver: DRIVERS.mittel });
  const g = S.game;
  const sylt = places.findIndex((p) => p.name === 'Sylt');
  const antworten = [];
  const chat = g.ui.chat.bind(g.ui);
  g.ui.chat = (m) => {
    if (INSELRADIO.chat.includes(m.text)) antworten.push(m.text);
    return chat(m);
  };
  let gleich = 0;
  for (let i = 0; i < 24; i++) {
    antworten.length = 0;
    g.memes.inselradio = false;
    g.memes.arrive({ place: sylt }, 'Sylt');
    S.step(16);
    ok(antworten.length === 2, `Radio Nordfriesland: ${antworten.length} Antworten auf den Gruß, sonst zwei`);
    if (antworten[0] === antworten[1]) gleich++;
  }
  ok(!gleich, `Radio Nordfriesland: ${gleich}-mal von 24 schrieben beide dasselbe`);
  console.log('Radio Nordfriesland: zwei Antworten, nie dieselbe');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Keine Wiederholungen im Chat: in Ordnung');
