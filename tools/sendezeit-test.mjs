// Prüfstand der Sendezeit (Audit 9, Befunde ZA1, ZA2/ZT5, ZA4, ZT6, 16.12.2026). Das Spiel zählt zwei Zeiten: die
// Spielsekunden (Game.t) und die Uhr der Reise (Game.clock in Minuten ab 0 Uhr des Starttags; die Sendezeit
// Game.airtime zählt ab 10 Uhr). Die Uhr läuft auf der Autobahn rund zehnmal so schnell. Was der Spieler als Zeit liest
// – die Uhr im HUD, „Sendezeit“ in Pause und Abspann, „Ankunft“ im Navi –, ist die Uhr der Reise; jede Zeitangabe, die
// er daneben liest, muss zu ihr passen:
//   1. Quelltext: keine Stunden oder Minuten der Sendezeit aus Spielsekunden (this.t / 3600, g.t > 3600 …),
//   2. die Stichworte lange (nach einer Stunde Sendezeit) und rekord (vor 14 Stunden 36 Minuten) gelten genau dann,
//   3. Hugo meldet sich zu jeder vollen Stunde, von der ersten nach dem Start an, nennt die Stunde der Uhr und zu jeder
//      geraden mit „fehlen nur noch N Stunden“ die Sendezeit bis zum Rekord; jede Zeile über den Rekord kommt nur, solange
//      er vor uns liegt,
//   4. die Wette aufs Navi-Ziel: Ihre Frist liegt nicht vor der Ankunft, die das Navi in der Uhr nennt, und entschieden
//      wird sie nach der Uhr (gewonnen nur, wenn die Uhr nicht mehr Minuten lief, als die Wette erlaubte),
//   5. Abspann: Die Achse der Einschaltquote endet bei der Sendezeit der Abrechnung, jede Folge steht bei ihrer Uhrzeit,
//   6. Album: Datum und Uhrzeit jeder Folge sind die der Uhr der Reise, nach ihrer Mitternacht der nächste Tag.
// Die übrigen Wetten (haarscharf, sauber, tempo) zählen echte Sekunden mit eigener Restzeit in der Jobliste und nennen
// keine Uhrzeit – ob auch sie in der Uhr laufen sollen, ist eine Frage an den Eigentümer (Audit 9, ZA4).
// Dafür ein Stream (zügig, ohne Ende) über gut einen Tag Sendezeit: zwei Abende, eine Mitternacht, der Rekord dazwischen.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { node, all } from './lib/fakedom.mjs';
import { renderAbspann } from './lib/abspann.mjs';
import { FACTS, untag } from '../src/game/game.js';
import { WETTEN } from '../src/game/wetten.js';
import { drawQuote } from '../src/ui/quotechart.js';
import * as DATA from '../src/data.js';
import * as MEMES from '../src/data-memes.js';
import * as ORTE from '../src/data-orte-chat.js';

let fails = 0;
let checks = 0;
// (je Art von Fehler – die ersten Zeichen der Meldung – höchstens vier Meldungen, dann nur noch die Zahl)
const shown = new Map();
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  const k = msg.slice(0, 16);
  shown.set(k, (shown.get(k) || 0) + 1);
  if (shown.get(k) <= 4) console.log('  FEHLER: ' + msg);
};
// der Rekord von damals (06.02.2021, „Tesla-Navi ferngesteuert“): 14 Stunden 36 Minuten Sendezeit
const REKORD = (14 * 60 + 36) * 60;
const START = 10 * 60; // Voreinstellung der langen Fahrt unten
const uhr = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
const std = (s) => (s / 3600).toFixed(2) + ' h';

// --- 1. Quelltext: keine Sendezeit aus Spielsekunden ----------------------------------------------------------------
{
  const root = new URL('../src/', import.meta.url).pathname;
  const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.js') ? [join(d, f)] : []));
  // Stunden oder Minuten aus den Spielsekunden (t / 3600, t / 60) oder ein Vergleich mit Stunden (t > 3600, t < 14.6 * 3600)
  const ECHT = /\b(?:this|g|game)\.t\s*\/\s*(?:60|3600)\b|\b(?:this|g|game)\.t\s*[<>]=?\s*(?:[\d.]+\s*\*\s*)?3600\b/;
  const hits = [];
  for (const f of files(root)) {
    readFileSync(f, 'utf8')
      .split('\n')
      .forEach((l, i) => ECHT.test(l) && !/^\s*(\/\/|\*)/.test(l) && hits.push(`${f.slice(root.length)}:${i + 1}: ${l.trim().slice(0, 110)}`));
  }
  ok(!hits.length, `Sendezeit aus Spielsekunden statt aus der Uhr der Reise (Game.airtime, Game.clock):\n    ${hits.join('\n    ')}`);
}

// --- Was ein Satz mit Stichwort verlangt (alle Vorräte: data.js, Memes, Ortsgedächtnis) -------------------------------
const tagOf = new Map();
{
  const seen = new Set();
  const walk = (v) => {
    if (typeof v === 'string') {
      if (v.startsWith('[') && v.indexOf(']') > 0) tagOf.set(untag(v), [...(tagOf.get(untag(v)) || []), v.slice(1, v.indexOf(']')).split(' ')]);
      return;
    }
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    // Durchsagen: { text, when }
    if (typeof v.text === 'string' && typeof v.when === 'string') tagOf.set(v.text, [...(tagOf.get(v.text) || []), v.when.split(' ')]);
    for (const x of Array.isArray(v) ? v : Object.values(v)) walk(x);
  };
  for (const mod of [DATA, MEMES, ORTE]) walk(Object.values(mod));
}
// eine Zeile, die den Rekord noch vor uns sieht („Heute knacken wir den Rekord von 2021: 14 Stunden 36“)
const REKORD_SATZ = /\b14 Stunden 36\b|\bvierzehn Stunden (und )?sechsunddreißig\b/;

// --- Der Stream --------------------------------------------------------------------------------------------------------
// Auch bei Starts kurz vor Mitternacht und in der Nacht zählt die Sendezeit ab null.
{
  const { game } = makeStream({ seed: 7 });
  const meldungen = [];
  game.bot = (wer, text) => { if (wer === 'hugo') meldungen.push(text); };
  for (let h = 0; h < 24; h++) {
    meldungen.length = 0;
    game.start({ settings: { startzeit: h * 60 }, wallet: 0, upgrades: {}, best: {} });
    // Die einmalige Begrüßung gehört zum Start. Sie ist keine Stundenmeldung.
    ok(meldungen.length === 1 && meldungen[0] === 'Der Stream läuft! Viel Spaß beim Zuschauen.', 'Falsche Begrüßung um ' + h);
    meldungen.length = 0;
    game.t = 10;
    game.updateEvents(0);
    ok(game.airtime === 0 && !meldungen.length, 'Hugo ruft die Startstunde aus ' + h);
    game.clock += 60;
    game.updateEvents(0);
    game.updateEvents(0);
    ok(game.airtime === 3600 && meldungen.length === 1 && game.lastHugo === (h + 1) % 24, 'Nach Start um ' + h + ' meldet sich Hugo falsch');
    game.clock = h * 60 + REKORD / 60 - 1;
    ok(FACTS.rekord(game), 'Rekord zu früh bei Start um ' + h);
    game.clock++;
    ok(game.airtime === REKORD && !FACTS.rekord(game), 'Rekord verpasst bei Start um ' + h);
  }
}
// Um 21 Uhr ruft Hugo die Verlängerung nur aus, solange geboten werden darf. (Code-Audit 11 R83-A52, 31.12.2026, beim Mitlesen:
// „Jetzt gilt es, keine Gebote mehr“ hieß es zum Zuschlag, und zehn Minuten später: „21 Uhr: Ortsspenden-Schluss! …
// Verlängerung um 5 Minuten“)
for (const [phase, darf] of Object.entries({ offen: true, fenster: true, fest: false, folge: false, aus: false })) {
  const { game } = makeStream({ seed: 7 });
  const meldungen = [];
  game.start({ settings: { startzeit: 19 * 60 }, wallet: 0, upgrades: {}, best: {} });
  game.bot = (wer, text) => { if (wer === 'hugo') meldungen.push(text); };
  game.t = 10;
  game.clock = 21 * 60;
  game.auction.phase = phase;
  game.updateEvents(0);
  ok(meldungen.length === 1 && (darf ? /Verlängerung/ : /^Es ist 21 Uhr\. Sendezeit läuft\.$/).test(meldungen[0]), `Hugo um 21 Uhr, Gebote »${phase}«: „${meldungen.join('“ „')}“`);
}
const S = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: true });
const g = S.game;
// („Der Boden ist Lava“ wartet, solange eine Wette angeboten wird, und hält den Stream an; hier geht es um die Zeit)
g.lava.update = () => {};
const startTag = new Date(g.streamT);

// die Wette aufs Navi-Ziel: Angebot (mit der Ankunft, die das Navi gerade in der Uhr nennt) und Ende (mit den Minuten,
// die die Uhr währenddessen außerhalb der Pausen lief: Folge, Laden, Automat, zwischen Zielpunkt und Halt)
const offers = [];
const ends = [];
{
  const toast = g.ui.toast;
  g.ui.toast = (text, kind, key, ...rest) => {
    const o = g.wetten.offer;
    if (key === 'wette' && o && o.kind === 'ziel' && /wettet/.test(text)) offers.push({ text: o.text, secs: o.w.secs, ankunft: g.world.trip().reach().clock, clock: g.clock });
    return toast.call(g.ui, text, kind, key, ...rest);
  };
  const update = g.wetten.update.bind(g.wetten);
  let last = g.clock;
  let lauf = 0;
  let bet = null;
  g.wetten.update = (dt) => {
    const b = g.wetten.bet;
    if (b !== bet) {
      bet = b;
      lauf = 0;
    } else if (b && !(g.tv || g.charging || g.automat || g.navi.stopping)) lauf += (g.clock - last) * 60;
    last = g.clock;
    update(dt);
  };
  const finish = g.wetten.finish.bind(g.wetten);
  g.wetten.finish = (how) => {
    const b = g.wetten.bet;
    if (b && b.kind === 'ziel') ends.push({ how, secs: b.secs, lauf, missed: !!g.navi.missed, text: b.text });
    return finish(how);
  };
}

const facts = { lange: [0, 0], stunden: [0, 0], rekord: [0, 0] };
let probe = -1;
// jede Stunde der Uhr, die im Stream beginnt (ab 0 Uhr des Starttags; eine Fähre überspringt welche)
const stunden = [];
let stunde = Math.floor(g.clock / 60);
// bis die Uhr am zweiten Abend 20 Uhr vorbei ist (Sendezeit 34 h, der Rekord lange geknackt), und weiter, bis es fünf
// Folgen gibt, eine davon nach Mitternacht: Meist sind es bis dahin 24 bis 32. Am 22.12.2026 fuhr ein Stream von New York
// über Chicago nach Seattle, kam auf acht und war zwischen 21:43 Uhr und 17:08 Uhr am nächsten Tag an keinem Brunnen.
const folgen = () => (g.save.album.list || []).filter((e) => e.t === Math.round(g.streamT));
const genug = () => folgen().length >= 5 && folgen().some((e) => e.u >= 1440);
while ((g.clock < 24 * 60 + 20 * 60 + 5 || !genug()) && g.t < 8 * 3600 && !g.over) {
  S.step(0.5);
  // die Lage bauen: Bis drei Wetten aufs Navi-Ziel angeboten sind, fällt der Zuschlag, sobald das Ziel 2 bis 8 Minuten
  // voraus liegt (wie spielspass-test 4b). Der Zuschlag des Spiels fällt fünf Kilometer vor dem Brunnen; ob die Wette
  // dort passt (WETTEN.ziel.ok: mehr als 75 s Fahrzeit), hängt an der Straße davor – über sechs Saaten bei 26 von 88
  // Zuschlägen. (Gebote über Überfahrten, 17.12.2026: Mit Saat 1 passte sie bei keinem der zwölf Zuschläge des Streams,
  // 73 s, 73 s, 72 s …, und die Probe fiel durch, ohne dass an der Wette etwas falsch war.) Wann der Zuschlag fällt,
  // prüft diese Probe nicht; sie prüft die Wette in der Uhr (Abschnitt 4).
  if (offers.length < 3 && g.auction.phase === 'offen' && g.navi.target && !g.navi.stopping && !g.wetten.offer && !g.wetten.bet) {
    const s = g.navi.driveSecs();
    if (s > 120 && s < 480) g.zuschlag();
  }
  // die Wette aufs Navi-Ziel kommt, sobald sie passt, und wird angenommen; andere Angebote verfallen
  if (!g.wetten.offer && !g.wetten.bet && WETTEN.ziel.ok(g)) g.wetten.next = Math.min(g.wetten.next, g.t);
  if (g.wetten.offer && g.wetten.offer.kind === 'ziel' && !g.wetten.bet) g.honk();
  if (Math.floor(g.clock / 60) !== stunde) stunden.push((stunde = Math.floor(g.clock / 60)));
  // --- 2. die Stichworte der Sendezeit, alle 10 s ---
  if (Math.floor(g.t / 10) !== probe) {
    probe = Math.floor(g.t / 10);
    const air = (g.clock - START) * 60;
    for (const [k, soll] of [['lange', air > 3600], ['stunden', air > 3 * 3600], ['rekord', air < REKORD]]) {
      const ist = typeof FACTS[k] === 'function' ? FACTS[k](g) : undefined;
      facts[k][soll ? 1 : 0]++;
      ok(ist === soll, `Stichwort ${k} ist ${ist} bei Sendezeit ${std(air)} (Uhr ${uhr(g.clock)}, ${std(g.t)} Spielzeit) – soll ${soll}`);
    }
  }
}
console.log(`  Stream: ${std(g.t)} Spielzeit, Uhr ${uhr(g.clock)} am ${g.clock >= 1440 ? 'zweiten' : 'ersten'} Tag, Sendezeit ${std(g.airtime)}, ${g.stats.brunnenTV} Folgen`);
ok(g.clock >= 24 * 60 + 20 * 60 && g.airtime > REKORD, `Der Stream kam nicht bis zum zweiten Abend (Uhr ${uhr(g.clock)}, Sendezeit ${std(g.airtime)})`);
ok(Object.values(facts).every(([a, b]) => a > 0 && b > 0), `Stichworte nicht in beiden Lagen gesehen: ${JSON.stringify(facts)}`);

// --- 3. Hugo und die Sätze über Sendezeit und Rekord ------------------------------------------------------------------
const said = { hugo: 0, rekord: 0, lange: 0 };
{
  const stunde = (at) => Math.floor(at.clock / 60) % 24;
  const air = (at) => (at.clock - START) * 60;
  for (const x of [...S.log.chat, ...S.log.speak]) {
    const at = x.at;
    const text = x.text;
    if (x.bot === 'hugo') {
      said.hugo++;
      let m;
      if ((m = /^Es ist (\d+) Uhr/.exec(text)) || (m = /^(\d+) Uhr:/.exec(text))) ok(+m[1] === stunde(at), `Hugo „${text}“ um ${uhr(at.clock)} Uhr`);
      if (/^Mitternacht!/.test(text)) ok(stunde(at) === 0, `Hugo „${text}“ um ${uhr(at.clock)} Uhr`);
      if (/Eigentlich wäre jetzt Sendeschluss/.test(text)) ok(stunde(at) === 22, `Hugo „${text}“ um ${uhr(at.clock)} Uhr`);
      if ((m = /fehlen nur noch (eine Stunde|(\d+) Stunden)/.exec(text))) {
        said.rekord++;
        const rest = m[2] ? +m[2] : 1;
        ok(air(at) > 3600 && air(at) < REKORD && rest === Math.ceil((REKORD - air(at)) / 3600), `Hugo „${text}“ bei Sendezeit ${std(air(at))} (Uhr ${uhr(at.clock)}): bis zum Rekord fehlen ${std(REKORD - air(at))}`);
        // (seit dem XXL-Stream von 2025, 24 Stunden 23 Minuten, ist es der Rekord von damals: Code-Audit 11 R70-A3)
        ok(/Rekord von 2021\b/.test(text), `Hugo „${text}“ nennt den Rekord ohne sein Jahr`);
      }
      // (zu einer geraden Stunde, nach einer Stunde Sendezeit und vor dem Rekord, nennt Hugo ihn; um 22 Uhr ist Sendeschluss)
      const h = stunde(at);
      if (h % 2 === 0 && h !== 22 && h !== 0 && air(at) > 3600 && air(at) < REKORD) ok(!!m, `Hugo um ${uhr(at.clock)} Uhr bei Sendezeit ${std(air(at))} ohne den Rekord: „${text}“`);
    }
    if (REKORD_SATZ.test(text)) ok(air(at) < REKORD, `„${text}“ bei Sendezeit ${std(air(at))} – der Rekord ist längst geknackt`);
    for (const tags of tagOf.get(text) || []) {
      if (tags.includes('lange')) {
        said.lange++;
        ok(air(at) > 3600, `„${text}“ [lange] bei Sendezeit ${std(air(at))}`);
      }
      if (tags.includes('stunden')) ok(air(at) > 3 * 3600, `„${text}“ [stunden] bei Sendezeit ${std(air(at))}`);
      if (tags.includes('rekord')) ok(air(at) < REKORD, `„${text}“ [rekord] bei Sendezeit ${std(air(at))}`);
    }
  }
  // (keine volle Stunde ohne ihn und keine doppelt. Code-Audit 11 R79-A1, 24.12.2026: Von 10 bis 19 Uhr schwieg er)
  const gemeldet = S.log.chat.filter((x) => x.bot === 'hugo' && x.at.t > 5).map((x) => Math.floor(x.at.clock / 60));
  for (const h of stunden) ok(gemeldet.filter((x) => x === h).length === 1, `Hugo um ${h % 24} Uhr am ${h >= 24 ? 'zweiten' : 'ersten'} Tag: ${gemeldet.filter((x) => x === h).length}× statt einmal`);
  ok(stunden.length >= 25 && stunden[0] === START / 60 + 1 && gemeldet[0] === stunden[0], `Hugo: zuerst um ${gemeldet[0]} Uhr, die erste volle Stunde war ${stunden[0]} Uhr, ${stunden.length} volle Stunden`);
  ok(said.hugo >= 25 && said.rekord >= 4 && said.lange >= 1, `Zu wenig gesehen: ${JSON.stringify(said)} (Hugo zur vollen Stunde, seine Rekord-Zeile, Sätze nach einer Stunde Sendezeit)`);
}

// --- 4. Die Wette aufs Navi-Ziel in der Uhr ----------------------------------------------------------------------------
{
  const minuten = (text) => {
    const h = /in unter (\d+) h (\d\d) min$/.exec(text);
    if (h) return +h[1] * 60 + +h[2];
    const m = /in unter (\d*)(½?) Minuten?$/.exec(text);
    return m ? (+m[1] || 0) + (m[2] ? 0.5 : 0) : NaN;
  };
  // Jede Frist steht so da, wie sie zählt, auch die langen: ab zwei Stunden in Stunden und Minuten, nie mehr als 119½
  // Minuten am Stück. (Code-Audit 11 R70-A10, 23.12.2026: „Fort Worth in unter 515½ Minuten“)
  for (let s = 5; s < 60000; s = Math.ceil(s * 1.07)) {
    const w = WETTEN.ziel.make({ navi: { target: { name: 'X' }, clockSecs: () => s, driveSecs: () => 100 }, stats: { naviReached: 0 }, zwischen: null }, () => 0.5);
    const text = DATA.fillTemplate(DATA.WETTEN_LINES.text.ziel, w);
    const m = minuten(text);
    ok(m * 60 === w.secs && w.secs >= s, `Wette aufs Navi-Ziel, ${s} s nach der Uhr: „${text}“ meint ${m} min, gezählt werden ${w.secs} s`);
    ok(!(m >= 120) || / h \d\d min$/.test(text), `Wette aufs Navi-Ziel: „${text}“ – so rechnet niemand`);
  }
  for (const o of offers) {
    const frist = minuten(o.text) * 60;
    ok(frist === o.secs && frist >= o.ankunft && frist <= o.ankunft * 1.2 + 30, `Wette „${o.text}“ um ${uhr(o.clock)} Uhr, das Navi nennt die Ankunft um ${uhr(o.clock + o.ankunft / 60)} (in ${(o.ankunft / 60).toFixed(1)} min der Uhr), Frist ${(o.secs / 60).toFixed(1)} min`);
  }
  for (const e of ends) {
    if (e.how === 'won') ok(e.lauf <= e.secs + 1, `Wette „${e.text}“ gewonnen, aber die Uhr lief ${(e.lauf / 60).toFixed(1)} min`);
    if (e.how === 'lost' && !e.missed) ok(e.lauf >= e.secs - 1, `Wette „${e.text}“ verloren, als die Uhr erst ${(e.lauf / 60).toFixed(1)} min gelaufen war`);
  }
  const won = ends.filter((e) => e.how === 'won').length;
  ok(offers.length >= 2 && won >= 1, `Zu wenige Wetten aufs Navi-Ziel: ${offers.length} Angebote, ${won} gewonnen`);
  console.log(`  Wetten aufs Navi-Ziel: ${offers.length} Angebote, ${ends.map((e) => e.how).join(' ')} · Hugo ${said.hugo}×, davon ${said.rekord}× der Rekord · ${said.lange} Sätze [lange]`);
}

// --- 5. Abspann: Einschaltquote und Abrechnung in derselben Sendezeit --------------------------------------------------
const eps = folgen();
{
  g.end('quit');
  const over = g.over;
  const rows = renderAbspann(over).rows;
  const row = rows.find((r) => r[0] === 'Sendezeit');
  const m = row && /^(?:(\d+) h )?(\d+) min \(bis (\d\d:\d\d) Uhr\)/.exec(row[1]);
  ok(!!m, `Abspann ohne Sendezeit: ${JSON.stringify(row)}`);
  const sende = m ? ((+m[1] || 0) * 60 + +m[2]) * 60 : NaN;
  ok(Math.abs(sende - over.air) < 60 && m && m[3] === uhr(START + over.air / 60), `Abspann: „Sendezeit ${row && row[1]}“, Sendezeit ${std(over.air)}`);
  // die Kurve, gezeichnet wie im Abspann (eine Leinwand, die ihre Aufrufe mitschreibt)
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 60 }) : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a) => calls.push([k, ...a])), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.Path2D = class {
    moveTo() {}
    lineTo() {}
    closePath() {}
  };
  const W = 640;
  const H = 170;
  drawQuote({ getContext: () => ctx }, over.quote, W, H, 1);
  const achse = calls.filter((c) => c[0] === 'fillText' && c[3] === H - 8);
  const sek = (s) => {
    let k;
    if ((k = /^(\d+):(\d\d) h$/.exec(s))) return (+k[1] * 60 + +k[2]) * 60;
    if ((k = /^(\d+) min$/.exec(s))) return +k[1] * 60;
    if ((k = /^(\d+):(\d\d)$/.exec(s))) return +k[1] * 60 + +k[2];
    return NaN;
  };
  const ende = achse.at(-1);
  ok(achse.length === 3 && achse[0][1] === '0:00' && Math.abs(sek(ende[1]) - over.air) <= 60 && Math.abs(sek(achse[1][1]) - over.air / 2) <= 60, `Einschaltquote: Achse ${achse.map((c) => c[1]).join(' … ')}, die Abrechnung nennt Sendezeit ${row && row[1]}`);
  // jede Folge bei ihrer Uhrzeit (wie das Album sie nennt): x zwischen dem Anfang (0:00) und dem Ende der Achse
  const x0 = achse[0][2];
  const x1 = ende[2];
  const marken = calls.filter((c) => c[0] === 'arc' && c[3] >= 8);
  ok(marken.length === over.quote.tv.length && over.quote.tv.length === eps.length && eps.length >= 5, `Einschaltquote: ${marken.length} Marken, ${over.quote.tv.length} Folgen, ${eps.length} im Album`);
  over.quote.tv.forEach((f, i) => {
    const e = eps.find((x) => x.n === f.n);
    const soll = e ? x0 + ((x1 - x0) * (e.u - START) * 60) / over.air : NaN;
    const ist = marken[i] ? marken[i][1] : NaN;
    ok(Math.abs(ist - soll) <= ((x1 - x0) * 90) / over.air + 1, `Einschaltquote: Folge ${f.n} (Album ${e ? uhr(e.u) : '?'} Uhr, Sendezeit ${e ? std((e.u - START) * 60) : '?'}) steht bei ${(((ist - x0) / (x1 - x0)) * (over.air / 3600)).toFixed(2)} h der Achse`);
  });
  console.log(`  Abspann: Sendezeit ${row && row[1]}, Achse der Einschaltquote ${achse.map((c) => c[1]).join(' … ')}, ${marken.length} Folgen`);
}

// --- 6. Album: Datum und Uhrzeit der Uhr der Reise ---------------------------------------------------------------------
{
  const { episodeList, sucheLines } = await import('../src/ui/album.js');
  const card = node('div');
  episodeList(card, { list: eps }, new Map());
  const whens = all(card).filter((n) => n.className === 'ep-when').map((n) => n.textContent);
  const tag0 = Date.UTC(startTag.getFullYear(), startTag.getMonth(), startTag.getDate());
  // gezeigt in Minuten ab 0 Uhr des Starttags (die Liste steht neueste zuerst)
  const gezeigt = (s) => {
    const m = /^(\d\d)\.(\d\d)\.(\d{4}) · (\d\d):(\d\d)[\s\u202f]Uhr$/.exec(s);
    return m ? Math.round((Date.UTC(+m[3], +m[2] - 1, +m[1]) - tag0) / 864e5) * 1440 + +m[4] * 60 + +m[5] : NaN;
  };
  const neu = [...eps].reverse();
  ok(whens.length === eps.length, `Album: ${whens.length} Zeitangaben für ${eps.length} Folgen`);
  whens.forEach((s, i) => ok(gezeigt(s) === neu[i].u, `Album: Folge ${neu[i].n} bei der Uhr der Reise ${uhr(neu[i].u)} am ${neu[i].u >= 1440 ? 'zweiten' : 'ersten'} Tag steht als „${s}“`));
  ok(eps.some((e) => e.u >= 1440) && eps.some((e) => e.u < 1440), `Album: keine Folge vor und nach Mitternacht der Uhr (${eps.map((e) => uhr(e.u)).join(', ')})`);
  // die Fundstelle des Schönen Brunnens (Staffelfinale) nach Mitternacht der Uhr
  const fund = sucheLines({ n: 1, list: [{ n: 1, p: 'Nürnberg', k: 'fountainGrand', t: g.streamT, u: 1555, f: 1 }], fin: { n: 1, t: g.streamT, u: 1555 } }, { stats: {} }).fund;
  const morgen = new Date(startTag.getFullYear(), startTag.getMonth(), startTag.getDate() + 1);
  const datum = `${String(morgen.getDate()).padStart(2, '0')}.${String(morgen.getMonth() + 1).padStart(2, '0')}.${morgen.getFullYear()}`;
  ok(fund.includes(`am ${datum} in Nürnberg`), `Album: der Schöne Brunnen um 01:55 Uhr der Uhr, am Tag nach dem Start (${datum}) gefunden: „${fund}“`);
  console.log(`  Album: ${whens.length} Folgen, ${whens.at(-1)} bis ${whens[0]}`);
}

console.log(`sendezeit-test: ${checks} Prüfungen`);
for (const [k, n] of shown) if (n > 4) console.log(`  … „${k}…“ insgesamt ${n}×`);
if (fails) {
  console.log(`${fails} Fehler`);
  process.exit(1);
}
console.log('alles in Ordnung');
