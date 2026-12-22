// Prüfstand der Taktgeber (Spielspaß-Audit G2, der Eigentümer am 19.12.2026): „Funklöcher soll es maximal 3x pro
// Stunde geben. 13 Regenschauer ist viel, ich denke an maximal 5 pro Stunde. 60 Vereinssprüche pro Stunde sind
// verrückt. Mach maximal 2 pro Stunde.“ – „so oft soll keine Ansage wiederholt werden“ – und der Sync-Code statt
// Claudias „Zahl im Chat“ (game/synccode.js): „Mini Adam sagt: "Partypeople, Gebt mir eine 3482." Der Chat schreibt
// nach 7-13 Sekunden: 3482“, am Anfang des Streams und nach Funklöchern, „Manche Chatter trollen und schreiben eine
// andere oder ähnliche Nummer“.
//   node tools/taktgeber-test.mjs
// Geprüft wird (simulierte Streams zu 60 Minuten, tools/stream-sim.mjs, drei Fahrertypen):
// 1. Höchstens 3 Funklöcher, 5 Regenschauer und 2 Vereins-Momente je Stunde; Claudia fragt nie mehr nach einer Zahl.
// 2. Kein Satz von OMI oder dem Sprachstudio öfter als fünfmal je Stunde (ANSAGE.sperre), außer den Sätzen, die zu
//    jeder Folge gehören („Schöner Brunnen!“, „Willkommen bei BrunnenTV!“) und Ansagen mit wechselnden Zahlen.
// 3. Sync-Code: zu Beginn und nach jedem Funkloch; Mini Adam spricht ihn (nach dem Funkloch, zu Beginn mit seinem Gruß),
//    7 bis 13 Sekunden danach schreiben viele verschiedene Zuschauer dieselbe Zahl, dazu 1 bis 3 Trolle.
// 4. Die Zahlen: vierstellig, vorn keine Null, nie viermal dieselbe Ziffer, keine doppelt im Stream, oft mit einer Drei;
//    Trolle schreiben eine ähnliche oder andere Zahl, nie den Code.
// 5. Genug Material (der Eigentümer: „Wenn es so viele Wiederholungen gibt, brauchen wir mehr Material aus dem
//    Wissensarchiv.“): Das Sprachstudio schweigt höchstens einmal je Stunde, weil jeder Satz eines Topfs eben erst dran
//    war; die Töpfe, die am häufigsten gebraucht werden, haben ihre Mindestgröße (auch der Umschwung, STUDIO.turn), und
//    jede ihrer neuen Zeilen trägt im Quelltext ihren Beleg (Video-Kennung, je Zeile eine Fundstelle); denselben Anlass
//    nennt es höchstens alle ANSAGE.grund Sekunden.
// 6. Der Sync-Code nach einem Funkloch kommt nie in eine Szene und nicht, während der Wagen am Brunnen zum Halt bremst
//    (Code-Audit 11 R21-D1): Dort wartet Mini Adam, beginnt die Folge, entfällt er.
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { SYNC_CODE, syncCode, trollCode } from '../src/game/synccode.js';
import { ANSAGE, Studio } from '../src/game/studio.js';
import { GAGS, SCHOENER_BRUNNEN, PARTYPEOPLE, STUDIO } from '../src/data.js';
import { keinWuerfel } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.log('  ✗ ' + msg);
  }
};
const MIN = 60;
// Sätze, die zu jeder Folge gehören (BrunnenTV: „Schöner Brunnen!“ in jeder, der Eigentümer 27.11.2026)
const FOLGE = new Set([SCHOENER_BRUNNEN.say, 'Willkommen bei BrunnenTV!']);

// --- 4. Die Zahlen ---------------------------------------------------------------------------------------------------
console.log('4. Zahlen des Sync-Codes:');
{
  // Zwei gleiche Ziffern vertauscht und auch die Ersatzzahl trifft wieder den Code (3553, CI).
  const zufall = Math.random;
  try {
    const werte = [0, 0.5, (3553.5 - 1000) / 9000];
    // (drei feste Werte, kein Würfel: Die Rüttel-Probe warf sonst die ersten weg, und der Troll bekam NaN)
    Math.random = keinWuerfel(() => werte.shift());
    const antwort = trollCode('3553');
    ok(antwort !== '3553' && /^\d{4}$/.test(antwort) && !werte.length, `Troll wiederholt 3553: ${antwort}${werte.length ? ', nicht mit den drei Werten' : ''}`);
  } finally {
    Math.random = zufall;
  }
  const used = [];
  let drei = 0;
  for (let i = 0; i < 2000; i++) {
    const c = syncCode(used.slice(-20));
    ok(/^[1-9]\d{3}$/.test(c) && !/^(\d)\1{3}$/.test(c), `Code ${c}`);
    ok(!used.slice(-20).includes(c), `Code ${c} doppelt`);
    used.push(c);
    if (c.includes('3')) drei++;
    const tr = trollCode(c, used[used.length - 2] || null);
    ok(tr !== c && /^\d{3,5}$/.test(tr), `Troll ${tr} zu ${c}`);
  }
  ok(drei / 2000 > 0.5 && drei / 2000 < 0.95, `Codes mit einer Drei: ${((100 * drei) / 2000).toFixed(0)} %`);
  console.log(`  2000 Codes, ${((100 * drei) / 2000).toFixed(0)} % mit einer Drei, etwa ${used.slice(0, 6).join(', ')}`);
}

// --- 1. bis 3. im Stream (und 5.: wann das Studio mangels Material schweigt) -------------------------------------------
console.log('1.–3. und 5. Streams:');
const rows = [];
let still = 0;
const freshOrig = Studio.prototype.fresh;
Studio.prototype.fresh = function (list, key) {
  const r = freshOrig.call(this, list, key);
  if (r === null) still++;
  return r;
};
for (const [drv, seed] of [['zuegig', 1], ['zuegig', 2], ['mittel', 3], ['mittel', 4], ['gemuetlich', 5], ['troedler', 6]]) {
  const S = makeStream({ driver: DRIVERS[drv], seed, endless: true, charge: true, live: true });
  const g = S.game;
  const name = `${drv} ${seed}`;
  still = 0;
  const fl = [];
  let rain = 0;
  let wasRain = false;
  let wasFl = false;
  for (let t = 0; t < MIN * 60; t++) {
    S.step(1);
    if (g.funkloch > 0 && !wasFl) fl.push({ t: g.t, end: null });
    if (g.funkloch <= 0 && wasFl) fl[fl.length - 1].end = g.t;
    wasFl = g.funkloch > 0;
    if (g.weather.active && !wasRain) rain++;
    wasRain = g.weather.active;
  }
  const L = S.log;
  // 1. Grenzen je Stunde
  ok(fl.length <= 3, `${name}: ${fl.length} Funklöcher`);
  ok(rain <= 5, `${name}: ${rain} Regenschauer`);
  const V = GAGS.verein;
  const verein = L.chat.filter((m) => m.gag && (m.text === V.gruendung || V.beitreten.includes(m.text)));
  ok(verein.length <= 2, `${name}: ${verein.length} Vereins-Momente`);
  ok(!L.chat.some((m) => /Zahl im Chat|Kanalpunkte-Aktion/.test(m.text)), `${name}: Claudia fragt nach einer Zahl`);
  // 2. kein Satz öfter als fünfmal je Stunde (OMI und Sprachstudio; Satz für Satz)
  const n = new Map();
  for (const x of L.say) {
    if (!(x.voice === 'board' || x.voice.startsWith('sprachstudio')) || /\d/.test(x.text)) continue;
    for (const s of x.voice === 'board' ? [x.text] : x.text.split(/(?<=[.!?])\s+/)) if (!FOLGE.has(s)) n.set(s, (n.get(s) || 0) + 1);
  }
  const oft = [...n.entries()].filter(([, k]) => k > Math.floor(3600 / ANSAGE.sperre));
  ok(oft.length === 0, `${name}: zu oft: ${oft.map(([s, k]) => `${k}× „${s}“`).join(', ')}`);
  // 3. Sync-Code: zu Beginn und nach jedem Funkloch, das nicht in eine Szene führte
  const codes = g.sync.codes;
  ok(codes.length >= 1 && codes.length <= 1 + fl.length, `${name}: ${codes.length} Codes zu ${fl.length} Funklöchern`);
  const adam = L.say.filter((x) => x.voice === 'adam' && /^Gebt mir eine \d{4}\.$/.test(x.text));
  ok(adam.length === codes.length - 1, `${name}: Mini Adam ruft ${adam.length} Codes nach Funklöchern aus, ${codes.length - 1} erwartet`);
  // (nie in eine Szene und nicht, während der Wagen am Brunnen zum Halt bremst: 6.)
  for (const a of adam) ok(!a.at.tv && !a.at.charging && !a.at.stopping, `${name}: Code um ${a.t.toFixed(0)} s in einer Szene oder beim Halt am Brunnen (${JSON.stringify({ tv: a.at.tv, charging: a.at.charging, stopping: a.at.stopping })})`);
  for (const a of adam) {
    const f = fl.filter((x) => x.end !== null && x.end <= a.t).pop();
    ok(f && a.t - f.end >= SYNC_CODE.nachFunkloch - 1.1 && a.t - f.end <= SYNC_CODE.nachFunkloch + SYNC_CODE.warten + SYNC_CODE.stale, `${name}: Code um ${a.t.toFixed(0)} s, Funkloch endete ${f ? f.end.toFixed(0) : '–'} s`);
  }
  codes.forEach((code, i) => {
    // (die Antworten auf diesen Ruf: Sie kommen binnen SYNC_CODE.spread nach der ersten – später schreibt ein Troll beim
    // nächsten Ruf mitunter den alten Code, synccode.js trollCode 'alt', gewollt. Bis 20.12.2026 zählte der Prüfstand
    // ihn zu den Antworten auf den alten und meldete einen Zuschauer doppelt: mittel 4, „Code 7913: 15 Zeilen von 14
    // Zuschauern“, Rührei_um_drei um 15,5 s und als Troll um 709,7 s. Code-Audit 11 R34-D6)
    const alle = L.chat.filter((m) => m.text === code);
    const first = alle.length ? alle[0].t : Infinity;
    const mine = alle.filter((m) => m.t <= first + SYNC_CODE.spread + 0.5);
    const names = new Set(mine.map((m) => m.name));
    const ruf = i === 0 ? null : adam[i - 1];
    const t0 = i === 0 ? 0 : ruf ? ruf.t : -1;
    // (ein Ruf in den letzten Sekunden: Die Antworten kämen erst nach dem Ende der Messung)
    if (t0 > MIN * 60 - SYNC_CODE.delay[1] - SYNC_CODE.spread - 4) return;
    ok(mine.length >= SYNC_CODE.chatter[0] && names.size === mine.length && mine.every((m) => !m.bot), `${name}: Code ${code}: ${mine.length} Zeilen von ${names.size} Zuschauern`);
    // (nach seinem Satz: der Satz selbst dauert, im Prüfstand Länge/14 s, dann der Delay des Streams)
    if (i > 0) ok(first - t0 >= SYNC_CODE.delay[0] && first - t0 <= SYNC_CODE.delay[1] + 4, `${name}: Code ${code}: erste Antwort ${(first - t0).toFixed(1)} s nach dem Ruf`);
    const plan = i === codes.length - 1 ? g.sync.plan : null;
    if (plan) ok(plan.antworten.filter((x) => x.troll).length >= SYNC_CODE.trolle[0] && plan.antworten.filter((x) => x.troll).every((x) => x.text !== code), `${name}: Trolle beim Code ${code}`);
  });
  ok(!L.chat.some((m) => m.name === 'Mini Adam'), `${name}: Mini Adam schreibt in den Chat`);
  // 5. Schweigen mangels Material, und derselbe Anlass mit Abstand (am Beispiel Tempo, dem häufigsten)
  ok(still <= 1, `${name}: Das Sprachstudio schwieg ${still}-mal, weil ein Topf erschöpft war`);
  const tempo = L.say.filter((x) => x.voice.startsWith('sprachstudio') && STUDIO.why.up.tempo.some((w) => x.text.endsWith(w)));
  tempo.forEach((x, i) => i && ok(x.t - tempo[i - 1].t >= ANSAGE.grund - 1, `${name}: Tempo als Anlass nach ${(x.t - tempo[i - 1].t).toFixed(0)} s schon wieder`));
  rows.push(`${name}: ${fl.length} Funklöcher, ${rain} Schauer, ${verein.length} Vereins-Momente, Codes ${codes.join('/')}, häufigster Satz ${Math.max(0, ...n.values())}×, Studio schwieg ${still}×, Tempo ${tempo.length}× als Anlass`);
}
Studio.prototype.fresh = freshOrig;
console.log('  ' + rows.join('\n  '));

// --- 5. Mindestgrößen und Belege ----------------------------------------------------------------------------------------
console.log('5. Töpfe des Sprachstudios:');
{
  const groesse = [
    ['short (je Stufe außer der Mitte)', Math.min(...[0, 1, 3, 4].map((i) => STUDIO.short[i].length)), 6],
    // (die Stimmung kippt zur Mitte: bis zu neunmal je Stunde, der Eigentümer 20.12.2026 – mehr Sätze statt Schweigen)
    ['Umschwung (turn je Richtung)', Math.min(STUDIO.turn.up.length, STUDIO.turn.down.length), 8],
    ['Anlass Tempo', STUDIO.why.up.tempo.length, 8],
    ['Anlass langsam', STUDIO.why.down.langsam.length, 8],
    ['Gruß', STUDIO.greet.length, 8],
    ['Dank', STUDIO.thanks.length, 10],
  ];
  for (const [was, n, min] of groesse) ok(n >= min, `${was}: ${n} Sätze, mindestens ${min}`);
  // jede Zeile unter einem „// belegt:“ steht hinter einem Kommentar mit mindestens einer YouTube-Kennung
  const src = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('export const STUDIO'), src.indexOf('export const DURCHSAGEN'));
  const belege = [...block.matchAll(/\/\/ belegt(?=[: ])[^\n]*(?:\n\s*\/\/[^\n]*)*/g)].map((m) => m[0]);
  ok(belege.length >= 6, `nur ${belege.length} Beleg-Kommentare im Sprachstudio`);
  for (const b of belege) ok(/[\w-]{11} \(/.test(b), `Beleg ohne Video-Kennung: ${b.slice(0, 80)}`);
  // … und jede belegte Zeile hat ihren eigenen Beleg: Hinter dem Kommentar stehen höchstens so viele Sätze, wie er
  // Fundstellen (Minute im Video) nennt – eine Zeile ohne Fundstelle ist eine erfundene (Code-Audit 11 R33-Antwort-a)
  let belegt = 0;
  for (const m of block.matchAll(/\/\/ belegt(?=[: ])[^\n]*(?:\n\s*\/\/[^\n]*)*/g)) {
    const stellen = (m[0].match(/\b\d{1,2}(?::\d{2}){1,2}\b/g) || []).length;
    let rest = block.slice(m.index + m[0].length);
    let saetze = 0;
    for (let z; (z = rest.match(/^\s*'(?:[^'\\]|\\.)*',?/)); rest = rest.slice(z[0].length)) saetze++;
    belegt += saetze;
    ok(saetze >= 1 && saetze <= stellen, `${saetze} Sätze hinter einem Beleg mit ${stellen} Fundstellen: ${m[0].slice(0, 80)}`);
  }
  console.log(`  ${groesse.map(([w, n]) => `${w} ${n}`).join(', ')}; ${belege.length} Beleg-Kommentare für ${belegt} Sätze`);
}

// --- 3. Im Spiel: der Code mit dem Gruß --------------------------------------------------------------------------------
console.log('3. Sync-Code mit „Partypeople!“:');
{
  const S = makeStream({ driver: DRIVERS.mittel, seed: 7 });
  const g = S.game;
  // (wie main.js streamStart: Der Satz kommt von syncStart, sein Beginn meldet greet)
  const text = g.syncStart();
  const code = text.match(/(\d{4})\.$/)?.[1];
  ok(new RegExp(`^${PARTYPEOPLE.say} Gebt mir eine \\d{4}\\.$`).test(text) && code, `Gruß: ${text}`);
  const t0 = g.t;
  g.greet(2);
  S.step(25);
  const mine = S.log.chat.filter((m) => m.text === code);
  ok(mine.length >= SYNC_CODE.chatter[0] && mine[0].t - t0 >= 2 + SYNC_CODE.delay[0] - 0.01 && mine[0].t - t0 <= 2 + SYNC_CODE.delay[1] + 0.3, `nach dem Gruß: ${mine.length} Antworten, erste nach ${mine.length ? (mine[0].t - t0).toFixed(1) : '–'} s`);
  console.log(`  „${text}“ → ${mine.length} Zuschauer schreiben ${code}, der erste nach ${mine.length ? (mine[0].t - t0).toFixed(1) : '–'} s`);
}

// --- 6. Kein Ruf beim Halt am Brunnen (Code-Audit 11 R21-D1, 19.12.2026) ---------------------------------------------
// Bremst der Wagen am Brunnen zum Halt, beginnt gleich die Folge: Wie Studio, Durchsagen und Aktionen wartet Mini Adam
// dann mit dem Sync-Code, und beginnt die Folge, entfällt er. Bis dahin rief er in zwei von vier Streams 3 s vor
// „Willkommen bei BrunnenTV“, und alle Antworten des Chats kamen mitten in der Folge.
console.log('6. Sync-Code nicht beim Halt am Brunnen:');
{
  const rufe = (S, n0) => S.log.say.slice(n0).filter((x) => x.voice === 'adam' && /^Gebt mir eine \d{4}\.$/.test(x.text));
  // (a) im Stream: Funkloch vorbei, während der Wagen zum Halt bremst – kein Ruf, auch nicht in der Folge danach
  let faelle = 0;
  for (const seed of [1, 2, 3, 4]) {
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true, charge: true });
    const g = S.game;
    for (let t = 0; t < 3600 && !g.navi.stopping; t += 0.5) S.step(0.5);
    if (!g.navi.stopping) continue;
    const n0 = S.log.say.length;
    g.syncRuf();
    let folge = false;
    // (beginnt im Fenster ein echtes Funkloch, ruft Mini Adam danach zu Recht seinen eigenen Code: Gezählt wird nur bis
    // dahin – bis 20.12.2026 zählte der Prüfstand diesen Ruf mit und fiel unter RUETTEL=1 bei Keim 2 durch, obwohl der
    // Ruf vom Halt mit der Folge entfallen war; Code-Audit 11 R33-T1)
    let n1 = null;
    for (let i = 0; i < 2 * (SYNC_CODE.warten + 10) && n1 === null; i++) {
      S.step(0.5);
      folge ||= !!g.tv;
      if (g.funkloch > 0) n1 = S.log.say.length;
    }
    if (folge) faelle++;
    const r = rufe(S, n0).filter((x) => n1 === null || S.log.say.indexOf(x) < n1);
    // mit Folge entfällt der Ruf ganz; ohne Folge (am Brunnen vorbeigerollt) darf er danach kommen, nie aber im Halt (b)
    ok(folge ? r.length === 0 : r.every((x) => !x.at.stopping && !x.at.tv), `Keim ${seed}: Mini Adam ruft „${r[0]?.text}“ um ${r[0]?.t.toFixed(1)} s (Halt am Brunnen ${r[0]?.at.stopping}, Folge ${r[0]?.at.tv}, Folge im Fenster ${folge})`);
  }
  ok(faelle >= 3, `nur ${faelle} von 4 Streams mit Halt am Brunnen und Folge danach (der Fall prüft nichts)`);
  // (b) Halt ohne Folge (am Brunnen vorbeigerollt): Er wartet und ruft danach; dauert der Halt länger als
  // SYNC_CODE.warten, entfällt er. Gegenprobe: ohne Halt ruft er.
  const lage = (haltS, nachS) => {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 7 });
    const g = S.game;
    S.step(40);
    g.halt = haltS > 0 ? { sec: null } : null;
    const n0 = S.log.say.length;
    g.syncRuf();
    S.step(haltS);
    const imHalt = rufe(S, n0).length;
    g.halt = null;
    S.step(nachS);
    return { imHalt, danach: rufe(S, n0).length - imHalt };
  };
  const kurz = lage(5, SYNC_CODE.warten + 2);
  ok(kurz.imHalt === 0 && kurz.danach === 1, `Halt 5 s, dann vorbei: ${kurz.imHalt} Rufe im Halt, ${kurz.danach} danach (erwartet 0 und 1)`);
  const lang = lage(SYNC_CODE.warten + 3, 10);
  ok(lang.imHalt === 0 && lang.danach === 0, `Halt länger als ${SYNC_CODE.warten} s: ${lang.imHalt} Rufe im Halt, ${lang.danach} danach (erwartet keinen)`);
  const ohne = lage(0, SYNC_CODE.warten + 2);
  ok(ohne.imHalt + ohne.danach === 1, `Gegenprobe ohne Halt: ${ohne.imHalt + ohne.danach} Rufe (der Fall prüft nichts)`);
  console.log(`  ${faelle} Streams mit Halt am Brunnen und Folge: kein Ruf · Halt 5 s: ${kurz.imHalt}/${kurz.danach} · Halt ${SYNC_CODE.warten + 3} s: ${lang.imHalt}/${lang.danach} · ohne Halt: ${ohne.imHalt + ohne.danach}`);
}

console.log(fails ? `taktgeber-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `taktgeber-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
