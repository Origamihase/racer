// Prüfstand der Spielspaß-Runde vom 27.11.2026 (der Eigentümer wählte aus den Vorschlägen: 1 Haarscharf und Tempo
// spürbar ohne Zischen, 3 Spontan-Wetten, 5 Stammzuschauer mit Gedächtnis samt Gedächtnis des Sprachstudios, 7 neue
// Verkehrsmuster mit der Baustelle als Geschicklichkeitsspiel):
//   1. Haarscharf: Impuls, leiser heller Ton (kein Rauschen), Chat; eine Serie am Rand, HATTRICK, Lob vom Studio
//   2. Stammgäste: wer kommt, was sie zählen und sich merken, Gruß und Wiedersehen, Spielstand
//   3. Gedächtnis des Studios: Gruß mit Nummer des Streams, letzte Folge, Album, Rekorde, Wiedersehen, runde Folgen
//   4. Spontan-Wetten: Angebot am Rand, mit der Hupe annehmen, Einsatz als Spende; ohne Annahme bleibt alles gleich;
//      eine Wette, die Autobahn braucht, kommt nicht kurz vor der Ausfahrt
//   5. Baustelle: Gasse ohne Sprung, Baken, Spuren, Verkehr weicht aus; sauber durch wird gefeiert, Streifen zählt
//   6. Verkehrsmuster: Wohnmobil-Kolonne, Drängler, Schwertransport mit Begleitfahrzeug, Gruß an den reisenden Brunnen
import { readFileSync } from 'node:fs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { mainSource } from './lib/main-source.mjs';
import { hupeFrei } from './lib/hupe.mjs';
import { viewerName, STUDIO, STAMM, STAMM_LINES, INCOME, WETTEN_LINES, BAUSTELLE_LINES, MUSTER_LINES, CHAT } from '../src/data.js';
import { MANOEUVRE } from '../src/game/game.js';
import { Stammgaeste, cleanStamm, STAMM_CFG } from '../src/game/stamm.js';
import { PRAISE } from '../src/game/studio.js';
import { startMemory, episodeMemory, rekordMemory } from '../src/game/gedaechtnis.js';
import { WETTE, WETTEN } from '../src/game/wetten.js';
import { MUSTER } from '../src/game/muster.js';
import { untag } from '../src/game/parts/stream.js';
import { BAU, BAU_LEN, bauGasse, bauShift, bauLaneClosed, bakenBetween, GELB, gelbRand, gelbLeit, gelbPhase, gelbDecke, bauStil, bauStilName, bauGeraet, bauSchildArt } from '../src/world/baustelle-plan.js';
import { tempoArt, tempoZahl } from '../src/world/tempo-land.js';
import { ROAD } from '../src/textures.js';
import { Trip, J } from '../src/game/trip.js';
import { nodes } from '../src/map/graph.js';
import { mulberry32, fmtClock } from '../src/util.js';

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

// --- 1. Haarscharf --------------------------------------------------------------------------------------------------
{
  const S = makeStream({ driver: DRIVERS.zuegig, seed: 4, endless: true });
  const g = S.game;
  S.step(30);
  const feel = [];
  const clips = [];
  g.onFeel = (k, ms) => feel.push([k, ms]);
  g.audio.clip = (n) => clips.push(n);
  const chat0 = S.log.chat.length;
  for (let i = 0; i < 3; i++) {
    g.onNearMiss({ car: {}, clearance: 0.3, rel: 9 });
    S.step(2);
  }
  const serie = S.log.toast.find((x) => x.key === 'serie');
  ok(serie && /3× haarscharf in Folge/.test(serie.text), `Serie am Rand: ${serie && serie.text}`);
  ok(S.log.chat.slice(chat0).some((c) => /HATTRICK/.test(c.text)), 'HATTRICK im Chat fehlt');
  ok(feel.length === 3 && feel[2][0] > feel[0][0] && clips.join() === '1,2,3', `Impuls und Ton je Manöver: ${JSON.stringify(feel)} · ${clips}`);
  S.step(MANOEUVRE.window);
  // Lob vom Studio für die Serie: Es gilt nur PRAISE.wait Sekunden (der Moment ist schnell vorbei). Spricht in der Zeit
  // eine andere Stimme lange (OMI, eine Navi-Durchsage, das Studio selbst), entfällt es mit Absicht. Darum zwölf Streams: In jedem, in dem
  // es fehlt, hat eine andere Stimme gesprochen, und in den meisten kommt es. Bis zur CI-Prüfung vom 08.12.2026
  // (Befund 1) prüfte ein Stream, dass es kommt, und jede unbeteiligte Änderung am Zufall konnte die Probe kippen.
  // Die Serie beginnt nach 90 Sekunden: Um die dreißigste ruft Mini Adam „Five Jobs!“, und solange sie genau dort lag,
  // kam das Lob nur in 43 von 100 Streams (jetzt in 79). Mit der Rüttel-Probe K=12 waren es 2 von 10 (Issue 236).
  // Die Stimmungsansage ist dabei gerade fällig: Sie wartet, bis das Lob gesagt ist (bis 08.12.2026 nahm sie ihm die Lücke).
  const lob = STUDIO.praise.serie.map((l) => new RegExp('^' + l.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('{n}', '\\S+') + '$'));
  let gelobt = 0;
  for (const seed of [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
    const L = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    L.step(90);
    for (let i = 0; i < 3; i++) {
      if (i === 2) L.game.studio.due = 0;
      L.game.onNearMiss({ car: {}, clearance: 0.3, rel: 9 });
      if (i < 2) L.step(2);
    }
    const t3 = L.game.t;
    L.step(PRAISE.wait - 1);
    ok(!(L.game.studio.moodT >= t3), `Saat ${seed}: Die Stimmungsansage nimmt dem Lob für die Serie die Lücke`);
    L.step(MANOEUVRE.window - PRAISE.wait + 1);
    const said = L.log.speak.filter((x) => x.who === 'studio' && x.t >= t3).map((x) => x.text);
    const ja = said.some((t) => lob.some((r) => r.test(t)));
    // (andere Stimmen: OMI, Navi, Durchsagen, auch das Studio selbst, etwa mit dem Lob des zweiten Manövers kurz davor)
    // (auch Mini Adam selbst: Sync-Code, „Five Jobs!“, Zwischenstopp – seine Stimme läuft über speech.say, nicht über
    // die Untertitel der anderen)
    const andere = [...L.log.speak, ...L.log.say.filter((x) => x.voice === 'adam')].filter((x) => x.t >= t3 - 8 && x.t <= t3 + PRAISE.wait && !lob.some((r) => r.test(x.text)));
    ok(ja || andere.length, `Saat ${seed}: Das Studio lobt die Serie nicht, obwohl niemand sonst spricht (${said.join(' | ')})`);
    if (ja) gelobt++;
  }
  ok(gelobt >= 3, `Das Studio lobt die Serie nur in ${gelobt} von 12 Streams`);
  // kein Zischen: der Ton ist ein kurzer heller Klang aus Oszillatoren, kein Rauschen
  const audio = src('audio.js');
  const clip = audio.slice(audio.indexOf('  clip(n = 1) {'), audio.indexOf('  chime() {'));
  ok(/triangle/.test(clip) && !/noise|createBuffer|whoosh|zisch/i.test(clip), 'audio.js clip: kein reiner Ton (Rauschen?)');
  ok(/setFov\(58 \+ speedFov\(p\.kmh, dt\), undefined, NAH\.fahrt\)/.test(mainSource()) && /tempoFeel/.test(src('ui/drive-settings.js')), 'Tempo-Gefühl: Blickwinkel oder Schalter fehlt');
}

// --- 2. Stammgäste ----------------------------------------------------------------------------------------------------
{
  const queue = [];
  const said = [];
  const g = { t: 0, save: { stamm: {} }, later: (at, fn) => queue.push({ at, fn }), chat: (text, name, o) => said.push({ text, name, badge: o && o.badge }) };
  const st = new Stammgaeste(g);
  const run = (seed, towns) => {
    queue.length = 0;
    said.length = 0;
    st.reset(seed);
    for (const town of towns) st.episode(town);
    for (const q of queue.sort((a, b) => a.at - b.at)) q.fn();
    return st.here.map((s) => s.name);
  };
  const first = run(11, ['Erlensee', 'Hanau']);
  ok(first.length >= STAMM_CFG.come[0] && first.length <= STAMM_CFG.come[1] && first.every((n) => STAMM.some((s) => s.name === n)), `Stammgäste im ersten Stream: ${first}`);
  const e0 = g.save.stamm[first[0]];
  ok(e0 && e0.n === 1 && e0.m === 1 && e0.b === 2 && e0.towns.join() === 'Erlensee,Hanau', `gezählt und gemerkt: ${JSON.stringify(e0)}`);
  ok(said.some((s) => s.name === first[0] && s.badge === '★1'), 'Abzeichen ★ und Monate fehlt im Chat');
  // viele Streams später: Die Treuen kommen wieder, wissen ihre Orte und sehen Erlensee wieder. Gezählt, bis der erste
  // vierzigmal wieder da war (Rüttel-Probe, 22.12.2026, Verschiebung 8: Geprüft war nur der letzte von zwölf Streams mit
  // ihm. Feierte dort einer seine fünfte Folge, sprach vom Wiedersehen niemand; in 9 % der Saaten war die Probe so rot)
  const erlensee = (kind) => STAMM_LINES.folge[kind].map((l) => l.replace('{ort}', 'Erlensee'));
  const wiedersehen = [...erlensee('wieder'), ...erlensee('gleich')];
  let wiederDa = 0;
  let gefreut = 0;
  const fremd = [];
  for (let k = 0; k < 1000 && wiederDa < 40; k++) {
    const kannten = Object.keys(g.save.stamm).filter((n) => g.save.stamm[n].towns.includes('Erlensee'));
    if (run(100 + k, ['Erlensee']).includes(first[0])) wiederDa++;
    for (const s of said.filter((x) => wiedersehen.includes(x.text))) {
      gefreut++;
      if (!kannten.includes(s.name)) fremd.push(s.name);
    }
  }
  const e1 = g.save.stamm[first[0]];
  ok(wiederDa === 40 && e1.n === 41 && e1.m === 41 && e1.towns.join() === 'Hanau,Erlensee', `${wiederDa}-mal wieder da: ${JSON.stringify(e1)}`);
  ok(gefreut >= 5, `Wiedersehen in Erlensee: Nur ${gefreut}-mal freut sich ein Stammgast`);
  ok(!fremd.length, `Wiedersehen in Erlensee, obwohl sie nie dort waren: ${fremd}`);
  // … und „noch genauso schön wie damals“ nur an einem Brunnen, der wie damals läuft; ist er aus oder kaputt, freut er sich
  // ohne den Vergleich (Code-Audit 11 R78-A14, 24.12.2026: „Der Brunnen in Dublin sieht noch genauso schön aus wie damals“,
  // und er war abgestellt)
  const gesagt = { true: new Set(), false: new Set() };
  for (const wieDamals of [true, false]) {
    for (let k = 0; k < 400; k++) {
      queue.length = 0;
      said.length = 0;
      st.reset(2000 + k);
      st.episode('Erlensee', wieDamals);
      for (const q of queue) q.fn();
      for (const s of said) if (wiedersehen.includes(s.text)) gesagt[wieDamals].add(s.text);
    }
  }
  ok(wiedersehen.every((l) => gesagt.true.has(l)), `Wiedersehen am laufenden Brunnen: nur ${gesagt.true.size} von ${wiedersehen.length} Sätzen kamen`);
  ok(erlensee('wieder').every((l) => gesagt.false.has(l)) && !erlensee('gleich').some((l) => gesagt.false.has(l)), `Wiedersehen, der Brunnen läuft nicht wie damals: ${[...gesagt.false].join(' · ')}`);
  const clean = cleanStamm({ [first[0]]: { n: 3.7, m: -1, b: 'x', towns: ['A', 4, '', 'B'] }, Fremder: { n: 9 } });
  ok(JSON.stringify(clean) === JSON.stringify({ [first[0]]: { n: 3, m: 0, b: 0, towns: ['A', 'B'], brunnen: ['A', 'B'] } }), `cleanStamm: ${JSON.stringify(clean)}`);
  ok(/stamm: cleanStamm\(data\.stamm\)/.test(src('save.js')), 'save.js lädt die Stammgäste nicht');
}

// --- 3. Gedächtnis des Studios ------------------------------------------------------------------------------------------
{
  ok(STUDIO.memory.erster.includes(startMemory({ stats: { runs: 0 } })), 'erster Stream: kein erster Gruß');
  const save = { stats: { runs: 6 }, album: { n: 25, list: [{ p: 'Hamburg', t: 5 }, { p: 'Hamburg', t: 5 }] }, best: { reise: 42500, earned: 812.6 }, letzterStream: 5 };
  const m = startMemory(save);
  ok(/\b7\b/.test(m) && m.split(/(?<=[.!?])\s/).length >= 2, `Gruß mit Nummer des Streams: ${m}`);
  const facts = [0, 1, 2, 3].map((r) => startMemory({ ...save, stats: { runs: 6 + r } })).join(' ');
  ok(/Hamburg/.test(facts) && /25/.test(facts) && /42,5|42 km/.test(facts) && /812/.test(facts), `Erinnerungen im Wechsel: ${facts}`);
  ok(startMemory(save) === m, 'Gedächtnis würfelt (soll aus den Zahlen folgen)');
  // die Folgen „vom letzten Mal“ sind die des letzten Streams (save.letzterStream; Audit 11 R5-K1, 19.12.2026): Hatte er
  // keine, oder kennt der Spielstand ihn nicht (vor dem 19.12.2026), nennt das Studio keine – auch nicht die eines
  // Streams davor; liegen Folgen eines anderen Streams dahinter (zwei Tabs), zählen nur seine
  const alle = (sv) => Array.from({ length: 12 }, (_, r) => startMemory({ ...sv, stats: { runs: 6 + r } })).join(' ');
  const vier = { ...save, album: { n: 25, list: [{ n: 1, p: 'Hamburg', t: 5 }, { n: 2, p: 'Hamburg', t: 5 }, { n: 3, p: 'Hamburg', t: 5 }, { n: 4, p: 'Fulda', t: 5 }] } };
  ok(!/Fulda|Hamburg/.test(alle({ ...vier, letzterStream: 9 })), `letzter Stream ohne Folge – das Studio nennt die des Streams davor: ${alle({ ...vier, letzterStream: 9 })}`);
  const ohne = { ...vier };
  delete ohne.letzterStream;
  ok(!/Fulda/.test(alle(ohne)) && !/Fulda/.test(alle({ ...vier, letzterStream: null })), `Spielstand ohne letzten Stream – das Studio rät: ${alle(ohne)}`);
  ok(/4 Folgen, zuletzt in Fulda/.test(alle(vier)), `letzter Stream mit 4 Folgen: ${alle(vier)}`);
  const zwei = { ...vier, letzterStream: 7, album: { n: 25, list: [{ n: 1, p: 'Hamburg', t: 7 }, { n: 2, p: 'Fulda', t: 5 }] } };
  ok(/eine Folge, zuletzt in Hamburg/.test(alle(zwei)) && !/Fulda/.test(alle(zwei)), `Folgen eines anderen Streams dahinter: ${alle(zwei)}`);
  // … und Game.start merkt sich seinen Stream erst nach dem Gruß: Der Gruß nennt den Stream davor
  {
    const S = makeStream({ seed: 3, endless: true });
    const g = S.game;
    const sv = { upgrades: {}, best: {}, wallet: 0, stats: { runs: 4 }, album: { n: 2, list: [{ n: 1, p: 'Fulda', t: 11 }, { n: 2, p: 'Fulda', t: 11 }] }, letzterStream: 11 };
    g.start(sv);
    let memo = null;
    g.studio.remember = (text) => (memo = text);
    S.step(45);
    ok(sv.letzterStream === Math.round(g.streamT) && sv.letzterStream !== 11, `Game.start merkt sich seinen Stream nicht: ${sv.letzterStream} (Beginn ${g.streamT})`);
    ok(memo && /\b5\b/.test(memo) && /2 Folgen, zuletzt in Fulda|Fulda/.test(memo), `Gruß des Studios beim Start nennt den Stream davor nicht: ${memo}`);
  }
  const list = [{ p: 'Hamburg' }, { p: 'Hamburg' }, { p: 'Hamburg' }];
  ok(/dreimal|zweimal|3/.test(episodeMemory({ album: { list } }, { n: 7, p: 'Hamburg' }, 'Hamburg') || ''), 'Wiedersehen mit einem Brunnen fehlt');
  ok(/50/.test(episodeMemory({ album: { list: [] } }, { n: 50, p: 'X' }, 'X') || ''), 'runde Folge 50 fehlt');
  ok(episodeMemory({ album: { list: [{ p: 'X' }] } }, { n: 8, p: 'X' }, 'X') === null, 'nach jeder Folge redet das Studio');
  ok(STUDIO.memory.streckenrekord.some((l) => rekordMemory(42500) === l.replace('{km}', '42,5 km') || rekordMemory(42500) === l), `Streckenrekord: ${rekordMemory(42500)}`);
}

// --- 4. Spontan-Wetten --------------------------------------------------------------------------------------------------
{
  ok(INCOME.Wetten === 'Wette', 'Abrechnung: Zeile Wetten fehlt');
  const run = (honk, seed = 2, aus = false) => {
    const S = makeStream({ driver: DRIVERS.zuegig, seed, endless: true });
    const g = S.game;
    // („Der Boden ist Lava“ wartet mit Absicht, solange eine Wette angeboten wird – nie zwei Spiele zugleich, lava.js
    // quiet –, und verschiebt dann den Stream; hier geht es nur um die Wetten)
    g.lava.update = () => {};
    if (aus) {
      g.wetten.next = Infinity;
      g.wetten.update = () => {};
    }
    // Nur im Vergleich ohne Annahme haben beide Streams dieselben neuen Zuschauer (wie in ortschat-test). Sonst
    // ändern schon die Namen der Wettanbieter im Chat den Ersatznamen für einen Neuling (R70-A4). Ein längerer
    // Gruß belegt dann das Studio länger und verschiebt die nächste Stimmungsansage (Keim 5, nach 1125 s).
    // Aus demselben Grund gilt der Chat in beiden Läufen als belebt (R70-A12, alles wie in streamgags-test).
    if (!honk) {
      g.neuerName = (name = viewerName()) => name;
      g.bekannte = () => []; // (auch eine Durchsage, die für eine andere einspringt, fragt danach, gefunden von Codex)
      g.chatStill = () => false;
      g.gefallen = () => {}; // (und er merkt sich keine Geschichte, R83-A51)
    }
    const spenden = [];
    const rows = [];
    g.ui.wette = (r) => rows.push(r && { ...r, t: g.t });
    // was die Jobliste gerade zeigt, gegen die echte Restzeit der laufenden Wette (Audit 8, Befund S6, 16.12.2026:
    // watch() verglich die neue Zeile mit sich selbst, die Liste zeigte Stand und Restzeit vom Annehmen bis zum Ende)
    let lag = 0;
    let watched = 0;
    // (mit Hupe zwanzig Minuten und weiter, bis drei Wetten kamen und eine gewonnen ist: Von vierzig Streams hatten vier
    // genau drei und einer nur eine gewonnene. Rüttel-Probe, 22.12.2026. Und nicht mitten in einem Angebot aufhören: In
    // seinen ersten drei Sekunden hat noch niemand gehupt, dann fehlt in jedem achtzigsten Lauf eine Annahme. 23.12.2026.
    // Gewonnen heißt: bezahlt, gut eine Sekunde danach)
    const st = g.wetten.stats;
    const zuWenig = () => honk && (st.offered < 3 || !g.breakdown.Wetten || !!g.wetten.offer);
    for (let t = 0; (t < 1200 || (t < 2400 && zuWenig())) && !g.over; t += 0.5) {
      S.step(0.5);
      if (!honk && g.stats.donations !== (spenden.at(-1)?.[1] ?? 0)) spenden.push([g.t, g.stats.donations, g.money]);
      if (honk && g.wetten.offer && g.t > g.wetten.offer.until - 9) g.honk();
      const b = g.wetten.bet;
      if (b && Number.isFinite(b.end) && !g.tv && !g.charging && !g.automat && rows.length && rows.at(-1)) {
        // (jede Wette in ihrer eigenen Zeit: die aufs Navi-Ziel in der Uhr des Spiels, Wetten.now; Audit 9, Befund ZA4)
        lag = Math.max(lag, rows.at(-1).left - Math.ceil(b.end - g.wetten.now(b)));
        watched++;
      }
    }
    return { S, g, rows, lag, watched, spenden };
  };
  const yes = run(true);
  const w = yes.g.wetten.stats;
  ok(w.offered >= 3 && w.taken === w.offered && w.won >= 1, `Wetten mit Annahme: ${JSON.stringify(w)}`);
  // (James meldet jeden verlorenen Einsatz mit Name und Betrag. Am Wort „Wette“ war das nicht zu erkennen: „Wettschulden sind
  // Ehrenschulden: …“, Verschiebung 330, 23.12.2026. Das Geld kommt gut eine Sekunde nach dem Gewinn)
  const zahler = yes.S.log.toast.filter((x) => x.t < yes.g.t - 5).map((x) => /Wette gewonnen! (.+) zahlt (.+)$/.exec(x.text)).filter(Boolean);
  const stumm = zahler.filter(([, wer, betrag]) => !yes.S.log.chat.some((c) => c.name === 'James' && c.text.includes(wer) && c.text.includes(betrag) && c.text.includes('»')));
  ok((yes.g.breakdown.Wetten || 0) > 0 && !stumm.length, `Einsatz als Spende: ${yes.g.breakdown.Wetten}, ohne Meldung von James: ${stumm.map((x) => x[0]).join(' | ')}`);
  const offers = yes.S.log.toast.filter((x) => x.key === 'wette' && /wettet/.test(x.text));
  ok(offers.length && offers.every((x) => !x.at.tv && !x.at.charging && /Hupen/.test(x.text)), 'Angebot während einer Folge oder ohne Hupen-Hinweis');
  ok(yes.rows.some((r) => r && r.progress >= 0 && /🎲/.test(r.text)) && yes.rows.at(-1) === null || yes.g.wetten.bet, 'Zeile der laufenden Wette unter den Jobs');
  // die Zeile läuft mit: Je Wette mit Frist zeigt die Jobliste jede Sekunde die neue Restzeit, nie mehr als eine Sekunde
  // hinter der echten
  const wetten = [];
  for (const r of yes.rows) {
    if (!r) wetten.push(null);
    else if (wetten.length && wetten.at(-1)) wetten.at(-1).push(r);
    else wetten.push([r]);
  }
  const mitFrist = wetten.filter((x) => x && x[0].left > 5);
  // (eine Wette, die am Ende der Probe noch läuft, hatte noch nicht alle ihre Sekunden: Für sie gilt nur, dass jede
  // neue Zeile weiterzählt – Audit 8, SZ1, 16.12.2026: Seit die Wette aufs Navi-Ziel erst mit dem Halt am Brunnen
  // gewonnen ist, beginnen die Wetten danach gut eine Sekunde später, und die letzte reichte über das Ende der Probe)
  const offen = yes.g.wetten.bet ? wetten.at(-1) : null;
  const stehen = mitFrist.filter((x) => (x !== offen && x.length < x[0].left / 2) || x.some((r, i) => i && r.left >= x[i - 1].left && r.progress === x[i - 1].progress));
  ok(mitFrist.length >= 2 && !stehen.length, `Zeile der laufenden Wette steht still: ${stehen.map((x) => `${x[0].text}: ${x.map((r) => r.left).join(' ')}`).join('; ') || mitFrist.length + ' Wetten mit Frist'}`);
  const uhrzeit = yes.rows.filter((r) => r && /in unter/.test(r.text) !== /^bis \d\d:\d\d$/.test(r.bis || ''));
  ok(!uhrzeit.length, `Eine Uhrzeit gehört zur Wette aufs Navi-Ziel und nur zu ihr: ${uhrzeit.slice(0, 2).map((r) => `${r.text}: ${r.bis}`).join(' | ')}`);
  ok(yes.watched > 100 && yes.lag <= 1, `Die Jobliste zeigt die Restzeit der Wette bis zu ${yes.lag} s zu hoch (${yes.watched} Stichproben)`);
  // ohne Annahme: Der Stream verläuft genau wie ohne Wetten (eigener Zufall, keine Kasse)
  const no = run(false, 5);
  const off = run(false, 5, true);
  ok(no.spenden.length > 0 && JSON.stringify(no.spenden) === JSON.stringify(off.spenden), 'Wetten ohne Annahme verschieben Spenden oder Kontostände');
  ok(no.g.wetten.stats.offered >= 2 && no.g.wetten.stats.taken === 0 && !no.g.breakdown.Wetten, `Wetten ohne Annahme: ${JSON.stringify(no.g.wetten.stats)}`);
  ok(Math.abs(no.g.money - off.g.money) < 1e-6 && no.g.stats.donations === off.g.stats.donations, `Wetten verändern den Stream (${no.g.money.toFixed(2)} statt ${off.g.money.toFixed(2)})`);
  ok(WETTE.offer >= 10 && Object.keys(WETTEN_LINES.text).length === 4, 'Wetten: Angebotszeit oder Arten');
}

// --- 4b. Die Wette aufs Navi-Ziel: gewonnen erst mit dem Halt am Brunnen --------------------------------------------
// „Hanau in unter 2 Minuten“: Gewonnen ist sie, wenn er neben dem Brunnen steht (das Navi zählt die Ankunft); rollt er
// vorbei, ist sie verloren – und nichts geschieht, was zur Ankunft gehört. Zwischen Zielpunkt und Halt ruht ihre Frist.
// (Audit 8, Befund SZ1, 16.12.2026: Gewonnen war sie schon am Zielpunkt, sobald das Navi zum Halt übergab – auch wenn
// er dann vorbeirollte; seit Code-Audit 7 hält der Spieler selbst. Die Probe rollt einmal vorbei, einmal hält er.)
{
  const amZiel = (seed, vorbei) => {
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const g = S.game;
    g.lava.update = () => {};
    const ends = [];
    const finish = g.wetten.finish.bind(g.wetten);
    g.wetten.finish = (how) => {
      ends.push({ how, kind: g.wetten.bet.kind, reached: g.stats.naviReached, missed: g.navi.missed, t: +g.t.toFixed(1) });
      return finish(how);
    };
    let forced = false;
    let bet = null;
    let decided = -1;
    let zeile = null; // ihre Zeile unter den Jobs, gleich nach dem Annehmen
    const frist = []; // Restzeit der Wette in jedem Schritt zwischen Zielpunkt und Halt (bzw. Vorbeirollen)
    for (let i = 0; i < 9000 && !g.over && (decided < 0 || g.t < decided + 3); i++) {
      S.step(0.1);
      // die Lage bauen: Liegt das Ziel 2 bis 5 Minuten voraus, fällt hier der Zuschlag, und die Wette darauf kommt
      // gleich … (Rüttel-Probe, 17.12.2026: Die Probe wartete auf den Zuschlag des Spiels fünf Kilometer vor dem
      // Brunnen. Mit dem Zufall um 3 verschoben blieben dort nur 56 s Fahrzeit – zu kurz für die Wette aufs Ziel,
      // WETTEN.ziel.ok –, das erzwungene Angebot wurde „sauber“, und eine Wette aufs Ziel kam nie. Wann der Zuschlag
      // fällt, prüft diese Probe nicht; sie prüft, wie die Wette am Brunnen ausgeht.)
      if (!forced && g.auction.phase === 'offen' && g.navi.target && !g.navi.stopping && !g.wetten.offer && !g.wetten.bet) {
        const s = g.navi.driveSecs();
        // (bis 5 Minuten: Seit dem Ziel-Takt vom 19.12.2026 liegt das erste Ziel 4 bis 8 Minuten entfernt, und der
        // mittlere Fahrer braucht dafür ein paar Prozent länger als das Navi – so lange, wie die Luft der Wette reicht)
        if (s > 120 && s < 300) {
          g.zuschlag();
          g.wetten.next = g.t;
          forced = true;
        }
      }
      // … und mit der Hupe annehmen; wer vorbeirollt, bremst nicht für den Brunnen
      if (!bet && g.wetten.offer && g.wetten.offer.kind === 'ziel') {
        g.honk();
        bet = g.wetten.bet;
        if (bet) zeile = { ...g.wetten.row(), soll: 'bis ' + fmtClock(g.clock + bet.w.secs / 60) };
        // (eine Stunde mehr Zeit: Geprüft wird hier, wie die Wette am Brunnen ausgeht, nicht ob die Frist reicht. Eine
        // Baustelle auf dem Weg, in der er 45 Sekunden lang nur 80 fährt, kostet die Uhr dort acht Minuten; so viel Luft
        // hat die Wette nicht, und sie war vor dem Brunnen verloren. Rüttel-Probe, 22.12.2026, Verschiebung 19)
        if (bet) bet.end += 3600;
        if (bet && vorbei) S.arrival.stop = () => null;
      }
      if (bet && g.wetten.bet && g.navi.stopping) frist.push(g.wetten.bet.end - g.wetten.now(g.wetten.bet));
      if (bet && !g.wetten.bet && decided < 0) decided = g.t;
    }
    return { S, g, bet, ends, frist, zeile };
  };
  for (const seed of [2, 4]) {
    const halt = amZiel(seed, false);
    const vorbei = amZiel(seed, true);
    ok(halt.bet && halt.bet.kind === 'ziel' && vorbei.bet && vorbei.bet.kind === 'ziel', `Saat ${seed}: keine Wette aufs Navi-Ziel angenommen`);
    if (!halt.bet || !vorbei.bet) continue;
    // (Code-Audit 11 R78-A27, 24.12.2026: Die Zeile unter den Jobs zählte Sekunden der Reiseuhr, auf weiten Fahrten
    // Zehntausende. Sie nennt die Frist als Uhrzeit, wie das Navi die Ankunft)
    ok(halt.zeile.bis === halt.zeile.soll, `Saat ${seed}: Die Wette „${halt.bet.text}“ zeigt als Frist „${halt.zeile.bis}“ statt „${halt.zeile.soll}“`);
    const h = halt.ends;
    ok(h.length === 1 && h[0].how === 'won' && h[0].reached === 1 && halt.g.breakdown.Wetten === halt.bet.stake, `Saat ${seed}, Halt am Brunnen: ${JSON.stringify(h)}, Wetten ${halt.g.breakdown.Wetten} €`);
    const v = vorbei.ends;
    const g = vorbei.g;
    ok(v.length === 1 && v[0].how === 'lost' && v[0].missed, `Saat ${seed}, am Brunnen vorbeigerollt: ${JSON.stringify(v)}`);
    // vorbeigerollt ist keine Ankunft: kein Wettgewinn, keine Ankunft im Navi, keine Folge, keine Ortsspenden, keine Rechnung der Runde
    const angekommen = { Wetten: g.breakdown.Wetten || 0, Ortsspenden: g.breakdown.Ortsspenden || 0, naviReached: g.stats.naviReached, brunnenTV: g.stats.brunnenTV, erreicht: !!g.navi.reached, amRand: vorbei.S.log.toast.filter((x) => x.key === 'rechnung' || /Wette gewonnen/.test(x.text)).length };
    ok(Object.values(angekommen).every((x) => !x), `Saat ${seed}, vorbeigerollt und doch angekommen: ${JSON.stringify(angekommen)}`);
    // die Frist ruht zwischen Zielpunkt und Halt (die Jobliste zeigt dort dieselbe Restzeit)
    for (const [wie, r] of [['Halt', halt], ['vorbei', vorbei]]) ok(r.frist.length >= 5 && r.frist.every((x) => Math.abs(x - r.frist[0]) < 1e-6), `Saat ${seed} (${wie}): Restzeit zwischen Zielpunkt und Halt ${r.frist.map((x) => x.toFixed(1)).join(' ') || 'keine'}`);
  }
}

// --- 4c. Eine Wette passt zum Weg, der noch kommt --------------------------------------------------------------------
// „2× haarscharf in 60 Sekunden“ und „In 40 Sekunden auf 200 km/h“ gehen nur auf der Autobahn. Sie werden darum nur
// angeboten, solange der Wagen auf dem Weg des Navis lange genug auf ihr bleibt, für das Angebot und die ganze Frist.
// (Code-Audit 11 R66-A13, 23.12.2026: Jedes fünfte dieser Angebote kam in den letzten 30 Sekunden vor der Ausfahrt)
// Und auf ein Ziel wettet nur einer. (R70-A2, 23.12.2026: „Mainz in unter 23 Minuten“, „22“, „22“, „19½“, „9“, „6“, sechs
// Zuschauer in sieben Minuten. In 16 Stunden Stream war das jede dritte Wette)
{
  // so viele Meter braucht die Wette noch auf der Autobahn (aus dem, was sie verspricht, nicht aus wetten.js)
  const braucht = {
    haarscharf: (g) => (g.player.kmh / 3.6) * (WETTE.offer + 60),
    tempo: (g) => (g.player.kmh * WETTE.offer + WETTEN.tempo.mark(g) * 30) / 3.6,
  };
  const falsch = [];
  const nochmal = [];
  let aufsZiel = 0;
  let zuSpaet = 0;
  let passend = 0;
  for (const [seed, driver] of [[1, DRIVERS.zuegig], [2, DRIVERS.mittel], [3, DRIVERS.gemuetlich]]) {
    const S = makeStream({ driver, seed, endless: true });
    const g = S.game;
    let angebot = null;
    const ziele = new Map(); // Ort samt Runde: die Wette darauf
    let bis = {};
    let ziel = null;
    let flott = 0; // zuletzt schneller als 90 auf der Autobahn (s)
    while (g.t < 40 * 60) {
      S.step(0.5);
      const o = g.wetten.offer;
      if (o && o !== angebot && o.kind === 'ziel') {
        const z = `${o.w.ort}, Runde ${g.stats.naviReached + 1}`;
        if (ziele.has(z)) nochmal.push(`Saat ${seed}, ${(g.t / 60).toFixed(1)} min: „${o.text}“ nach „${ziele.get(z)}“`);
        ziele.set(z, o.text);
        aufsZiel++;
      }
      angebot = o;
      // (ein neues Ziel darf den Weg ändern, das Angebot stand dann schon)
      if (g.navi.target !== ziel) [ziel, bis] = [g.navi.target, {}];
      if (S.trip.section.kind === 'ab') {
        if (g.player.kmh > 90) flott = g.t;
        if (g.tv || g.charging || g.bau.active) continue;
        for (const k of Object.keys(braucht)) {
          if (!WETTEN[k].ok(g)) continue;
          passend++;
          bis[k] = Math.max(bis[k] || 0, S.p.s + braucht[k](g));
        }
      } else {
        for (const [k, s] of Object.entries(bis)) if (S.p.s < s - 1) falsch.push(`${k}, Saat ${seed}, ${g.t.toFixed(0)} s: ${(s - S.p.s).toFixed(0)} m zu früh`);
        if (g.t - flott < 1 && ziel) zuSpaet++;
        [bis, flott] = [{}, 0];
      }
    }
  }
  ok(!falsch.length, `Wetten: ${falsch.length}-mal passte eine, und der Wagen fuhr vor ihrem Ende ab: ${falsch.slice(0, 4).join(' · ')}`);
  // (Gegenprobe: Er fährt oft genug mit Tempo ab, und es bleibt genug Autobahn, auf der die Wetten passen)
  ok(zuSpaet >= 4 && passend >= 200, `Wetten und Ausfahrten: ${zuSpaet} Ausfahrten mit Tempo, ${passend} Momente, in denen eine passt – prüft der Abschnitt noch?`);
  ok(aufsZiel >= 4 && !nochmal.length, `Wetten: ${nochmal.length} von ${aufsZiel} aufs Navi-Ziel gelten einem, auf das schon jemand gewettet hat (${nochmal.slice(0, 3).join(' · ')})`);
  console.log(`   Wetten und Weg: ${passend} Momente passen, ${zuSpaet} Ausfahrten mit Tempo, keine mitten in einer Wette, ${aufsZiel} Wetten auf ${aufsZiel} Ziele`);
  // … und ohne Ziel bis zum Ende der Autobahn, auch wenn davor noch Ausfahrten liegen. (R67-C1, gefunden von Codex: Die
  // Wette sah nur bis zur ersten Ausfahrt. Kreuz Hilden, Keim 42: Erkelenz in 240 m, das Ende der Autobahn in 1.640 m, bei
  // Tempo 120 nach 49 s, und beide Wetten passten.) Von jedem Startort geradeaus: Vor dem Ende passt keine, für die es
  // nicht reicht, und jede, für die es auch mit der längsten Frist reicht (200 km/h in 40 Sekunden).
  const reichlich = { ...braucht, tempo: (g) => (g.player.kmh * WETTE.offer + WETTEN.tempo.mark(g) * 40) / 3.6 };
  let enden = 0;
  let momente = 0;
  const daneben = [];
  for (let start = 0; start < nodes.length; start++) {
    const tr = new Trip({ start, rng: mulberry32(42) });
    const g = { player: { kmh: 120, vmax: 60, limits: { vmax: Infinity } }, world: { trip: () => tr }, bau: { active: false } };
    const los = [];
    let ende = 0;
    for (let s = 0; s < 40000 && !ende; s += 10) {
      if (tr.section.kind === 'ab') for (const k of Object.keys(braucht)) los.push({ k, s: tr.s, passt: WETTEN[k].ok(g) });
      else if (los.length) ende = tr.section.s0;
      tr.update(s, J.laneEdge - 1.875); // auf der rechten Spur, nicht auf dem Ausfädelstreifen
    }
    if (!ende) continue; // (ein Ring, oder die Autobahn ist länger)
    enden++;
    momente += los.length;
    for (const x of los) {
      const rest = ende - x.s;
      if (x.passt ? rest < braucht[x.k](g) : rest > reichlich[x.k](g)) daneben.push(`${x.k} ab ${nodes[start].id}, noch ${rest.toFixed(0)} m Autobahn: passt ${x.passt ? 'doch' : 'nicht'}`);
    }
  }
  ok(!daneben.length, `Wetten ohne Ziel: ${daneben.length} von ${momente} Momenten falsch: ${daneben.slice(0, 4).join(' · ')}`);
  ok(enden >= 80, `Wetten ohne Ziel: nur ${enden} Autobahnen bis zum Ende gefahren – prüft der Abschnitt noch?`);
}

// --- 5. Baustelle ----------------------------------------------------------------------------------------------------------
{
  // die Gasse: ohne Sprung, nie schmaler als zwei schmale Spuren, in der Mitte um eine Spur nach links
  let jump = 0;
  let narrow = Infinity;
  let prev = bauGasse(0);
  for (let u = 0.5; u <= BAU_LEN; u += 0.5) {
    const G = bauGasse(u);
    jump = Math.max(jump, Math.abs(G.left - prev.left), Math.abs(G.right - prev.right));
    narrow = Math.min(narrow, G.right - G.left);
    prev = { ...G };
  }
  ok(jump < 0.06 && narrow >= 6.4, `Gasse: Sprung ${jump.toFixed(3)} m, schmalste Stelle ${narrow.toFixed(2)} m`);
  ok(Math.abs(bauShift(BAU_LEN / 2) + BAU.by) < 1e-9 && bauShift(5) === 0 && bauShift(BAU_LEN - 5) === 0, 'Verschwenkung in der Mitte');
  ok(bauLaneClosed(0, 300) && bauLaneClosed(1, 300) && !bauLaneClosed(2, 300) && !bauLaneClosed(3, 300) && !bauLaneClosed(0, -5) && !bauLaneClosed(0, BAU_LEN + 5), 'gesperrte Spuren');
  const baken = bakenBetween(0, BAU_LEN + 1);
  ok(baken.length > 100 && baken.every((b, i) => i === 0 || b.u >= baken[i - 1].u) && baken.every((b) => b.x > ROAD.left && b.x < ROAD.right), `Baken: ${baken.length}`);
  const sc = src('world/scenery.js');
  // gelbe Markierung (28.11.2026): Randlinien in der Gasse, Leitlinie deckt in den geraden Stücken die weißen Striche zu
  {
    const rand = gelbRand(0, BAU_LEN);
    ok(rand.length > 0 && rand.every((p) => { const G = bauGasse(p.ua); return p.xa > G.left && p.xa < G.right; }), 'gelbe Randlinien liegen nicht in der Gasse');
    for (const s0 of [1000, 1007.3, 2011.9]) {
      const ph = gelbPhase(s0);
      const leit = gelbLeit(0, BAU_LEN, ph);
      // jeder weiße Strich (s mod 18 in 11,9 … 17,9) in den geraden Stücken über Spur 2|3 bzw. 1|2 ist gelb zugedeckt
      let open = 0;
      for (let s = s0 + 130; s < s0 + 660; s += 0.1) {
        const u = s - s0;
        const m = ((s % 18) + 18) % 18;
        if (m < 11.9 || m > 17.9 || (u > 225 && u < 345) || (u > 455 && u < 575)) continue;
        if (!leit.some((p) => p.ua <= u && p.ub >= u)) open++;
      }
      ok(open === 0, `weiße Striche nicht gelb zugedeckt (Beginn ${s0}): ${open}`);
      ok(leit.every((p) => p.ub - p.ua <= GELB.piece + 1e-9), 'Stücke der Leitlinie zu lang');
    }
    // je Land (28.11.2026: „Nicht jedes Land soll eine deutsche Autobahn bekommen“)
    ok(bauStilName('DE') === 'gelb' && !gelbDecke(0, BAU_LEN, 0, bauStil('DE')).length, 'Deutschland: Gelb über Weiß');
    ok(bauStil('AT').mid === 'orange' && bauStil('CH').left === 'orange', 'Österreich/Schweiz: orange');
    ok(bauStil('SE').mid === 'gelb' && gelbDecke(0, BAU_LEN, 0, bauStil('SE')).length > 0, 'Schweden: gelb, alte Linien abgedeckt');
    ok(bauStil('GB').mid === 'weiss' && bauStil('GB').cover === 'band', 'Großbritannien: weiß, alte Linien abgeklebt');
    ok(bauStil('US').left === 'gelb' && bauStil('US').right === 'weiss' && bauStil('US').cover === 'fraese', 'USA: links gelb, sonst weiß, alte abgefräst');
    ok(bauStilName('XX') === 'gelb', 'unbekanntes Land: Gelb');
    ok(bauGeraet('DE') === 'bake' && bauGeraet('GB') === 'kegel' && bauGeraet('US') === 'fass' && bauGeraet('XX') === 'bake', 'Leitgeräte je Land');
    ok(bauSchildArt('DE') === 'dreieck' && bauSchildArt('SE') === 'dreieckGelb' && bauSchildArt('US') === 'usText' && bauSchildArt('IE') === 'rauteGelb', 'Warnschilder je Land');
    ok(tempoArt('DE') === 'eu' && tempoArt('SE') === 'gelb' && tempoArt('GB') === 'gb' && tempoArt('US') === 'us' && tempoArt('XX') === 'eu', 'Tempo-Schilder je Land');
    ok(tempoZahl(80, 'us') === 50 && tempoZahl(120, 'gb') === 75 && tempoZahl(80, 'eu') === 80 && tempoZahl('ende', 'us') === 'ende', 'Tempo in mph nur in GB und USA');
    ok(/makeKegel\(k, geraet\)/.test(src('world/scenery.js')) && /bauSchild:' \+ art/.test(src('world/scenery.js')), 'Szenerie: Kegel, Fässer, Schilder je Land');
    ok(gelbLeit(0, BAU_LEN, 0, bauStil('GB')).every((p) => p.col === 'weiss') && gelbRand(0, 100, bauStil('AT')).every((p) => p.col === 'orange'), 'Farben der Stücke');
  }
  ok(/case 'baken':/.test(sc) && /case 'bauSchild':/.test(sc) && /makeBaken\(k[,)]/.test(sc), 'Szenerie: Baken oder Schild fehlen');

  // im Stream: angekündigt, mit Schild, Tempo 80 und Baken; der brave Fahrer kommt sauber durch
  const S = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: true });
  const g = S.game;
  const req = [];
  const reqOrig = g.scenery.request;
  g.scenery.request = (type, s, data) => (req.push({ type, s, data }), reqOrig(type, s, data));
  const lm = [];
  let links = 0;
  // (50 Minuten Stream, und solange noch keine zwei Baustellen kamen, bis zu 50 weitere: Meist kommen in 50 Minuten
  // mehrere, bei einer von gut zwanzig unbeteiligten Änderungen am Zufall nur eine – CI-Prüfung vom 08.12.2026)
  for (let t = 0; (t < 3000 || (t < 6000 && g.bau.stats.built < 2)) && !g.over; t += 0.5) {
    S.step(0.5);
    if (g.landmark && g.bau.zone) lm.push({ s: g.landmark.s, s0: g.bau.zone.s0 });
    // (die linken Spuren sind dort gesperrt: keine Freischaltung „Linke Spur frei“, solange eine Baustelle steht)
    if (g.bau.zone && g.left.open && g.player.s > g.bau.zone.s0 - 300) links++;
  }
  const b = g.bau.stats;
  ok(b.built >= 2 && b.clean >= 1 && b.touched === 0, `Baustellen im Stream: ${JSON.stringify(b)} nach ${(g.player.s / 1000).toFixed(1)} km`);
  ok(S.log.speak.some((x) => x.text.startsWith(BAUSTELLE_LINES.omi.split('{')[0]) && !/[{}]/.test(x.text)), 'OMI kündigt die Baustelle nicht an');
  const s0 = req.find((r) => r.type === 'bauSchild');
  ok(s0 && req.some((r) => r.type === 'speed' && r.data.limit === 80) && req.filter((r) => r.type === 'baken').length === Math.ceil(BAU_LEN / 100) * b.built, `Schild, 80, Baken: ${req.map((r) => r.type).join(',')}`);
  ok(S.log.toast.some((x) => x.key === 'baustelle' && /Sauber durch die Baustelle/.test(x.text)), 'sauber durch: kein Hinweis am Rand');
  ok(links === 0, `„Linke Spur frei“ in der Baustelle (${links}×)`);
  ok(lm.every((x) => x.s < x.s0 - 1000 || x.s > x.s0 + BAU_LEN), 'Brunnen oder Elsa mitten in der Baustelle');

  // wer die Gasse nicht beachtet (bleibt rechts, fährt 130), streift Baken: das zählt und kostet Kratzer
  const R = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: true });
  const h = R.game;
  h.bau.steer = (want) => want;
  // (bis er eine streift, höchstens 100 Minuten wie oben: Wann die erste kommt, hängt an den Zielen, die der Chat wählt)
  for (let t = 0; t < 6000 && !h.over && !h.bau.stats.touched; t += 0.5) R.step(0.5);
  ok(h.bau.stats.touched >= 1 && R.log.toast.some((x) => x.key === 'baustelle' && /gestreift/.test(x.text)), `Baken streifen zählt nicht: ${JSON.stringify(h.bau.stats)}`);
  ok(h.player.damage.scraped > 0, 'Bake gestreift ohne Kratzer');
  // Zahl und Wort (Audit 11 R4-Q2: „1 Baken umarmt 😂“): je eine und drei gestreifte Baken, jede Zeile des Chats dazu
  for (const n of [1, 3]) {
    for (let i = 0; i < BAUSTELLE_LINES.messy.length * 3; i++) {
      h.bau.zone = { s0: 0, touches: n, entered: true, done: false, t0: h.t - 30, work: { s0: 0 } };
      const vorher = R.log.chat.length;
      h.bau.finish();
      for (const x of R.log.chat.slice(vorher)) ok(!/\{|\b1 Baken\b|\b3 Bake\b/.test(x.text), `Baustelle mit ${n} Bake(n): „${x.text}“`);
    }
    const t = R.log.toast.filter((x) => x.key === 'baustelle').at(-1);
    ok(t && t.text.includes(n === 1 ? '1 Bake gestreift' : '3 Baken gestreift'), `Hinweis bei ${n} Bake(n): ${t && t.text}`);
  }
}

// --- 5b. und 6. Echter Verkehr (ohne Grafik, Leinwand als Attrappe) ---------------------------------------------------------
{
  const canvas = new Proxy({}, { get: (t, k) => (k === 'measureText' ? (x) => ({ width: String(x).length * 10 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(a[a.length - 2] * a[a.length - 1] * 4) }) : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k in t ? t[k] : () => {}), set: (t, k, v) => ((t[k] = v), true) });
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => canvas, style: {} }) };
  const { Traffic } = await import('../src/world/traffic.js');
  const { BAUSTELLE } = await import('../src/game/baustelle.js');
  const { Vehicle, SCHWER_W } = await import('../src/models/vehicles.js');
  const env = { difficulty: 0.6, leftOpen: false, rain: 0 };
  const drive = (tr, P, secs, t0, each) => {
    let t = t0;
    for (let i = 0; i < secs * 30; i++) {
      P.s += P.speed / 30;
      const ev = tr.update(1 / 30, (t += 1 / 30), P, env);
      if (each) each(ev, t);
    }
    return t;
  };

  // Baustelle: Der Verkehr verlässt die linken Spuren, bleibt in der Gasse und fährt dort 80
  // (Sie beginnt so weit voraus, wie das Spiel sie einrichtet: BAUSTELLE.ahead, 1300 m. Bis zum 17.12.2026 standen
  // hier 900 m – mitten im Verkehr des Anfangs, der 835 m weit reicht. Mit Pech fuhr dann einer mit 161 km/h ganz
  // links 81 m vor der Verengung, als sie auftauchte, und konnte vor ihr nicht mehr halten: „13 links, 13 außerhalb
  // der Gasse, 61 spät eingeschert“ mit der Rüttel-Verschiebung 1. Im Spiel ist der Nächste dann 465 m davor.
  // „Zu schnell“ durften bis dahin 2 % der Proben sein: Das waren die, die der Nachschub mit ihrem Wunschtempo mitten
  // in der Gasse hinter Mini Adam auf die Straße setzte – 223 Bilder bei derselben Verschiebung. Seit der Nachschub
  // das Tempo der Baustelle kennt (wunschBei in traffic.js; gebaute Lage mit Gegenprobe in tools/verkehrski-test.mjs,
  // „Nachschub in der Baustelle“), ist es keiner mehr.)
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const P = { s: 2000, x: ROAD.laneCenter(2), speed: 22, v: 22, len: 4.7, w: 1.9 };
    tr.update(1 / 30, 1, P, env);
    tr.populate(P.s, P.speed);
    tr.work = { s0: P.s + BAUSTELLE.ahead };
    let wrong = 0;
    let out = 0;
    let fast = 0;
    let spaet = 0;
    let n = 0;
    drive(tr, P, 80, 1, () => {
      for (const c of tr.cars) {
        const u = c.s - tr.work.s0;
        if (u < 150 || u > BAU_LEN - 120) continue;
        n++;
        if (c.lane < 2 && !c.change) wrong++;
        const G = bauGasse(u);
        const x = c.x + bauShift(u);
        // (wer vor den Baken auf eine Lücke wartete und spät einschert, ragt noch eine halbe Sekunde über den Rand der
        // Gasse: selten, bei einer von gut dreißig unbeteiligten Änderungen am Zufall; gezählt, aber nicht als Fehler)
        if (x - c.w / 2 < G.left - 0.05 || x + c.w / 2 > G.right + 0.05) {
          if (c.change && c.change.from < 2) spaet++;
          else out++;
        }
        if (c.speed > 85 / 3.6) fast++;
      }
      // (der Spieler fährt in der Gasse mit)
      const u = P.s - tr.work.s0;
      P.x = ROAD.laneCenter(2) + (u > 0 && u < BAU_LEN ? bauShift(u) : 0);
    });
    ok(n > 500 && wrong === 0 && out === 0 && spaet < n * 0.005 && fast === 0, `Verkehr in der Baustelle: ${n} Proben, ${wrong} links, ${out} außerhalb der Gasse, ${spaet} spät eingeschert, ${fast} zu schnell`);
    ok(tr.draengler(P) === null, 'Drängler mitten in der Baustelle');
  }

  // Wohnmobil-Kolonne: vier hintereinander rechts, ohne Spurwechsel, nach einer Weile wieder wie alle
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    // (der Spieler fährt so schnell wie sie: Die Kolonne bleibt vor ihm in Sicht)
    const P = { s: 5000, x: ROAD.laneCenter(1), speed: 25.5, v: 25.5, len: 4.7, w: 1.9 };
    tr.update(1 / 30, 1, P, env);
    const k = tr.kolonne(P.s);
    ok(k.length === 4 && k.every((c) => c.kind === 'wohnmobil' && c.lane === 3 && c.behavior === 'kolonne'), `Kolonne: ${k.map((c) => c.kind + c.lane).join(',')}`);
    let t = drive(tr, P, 40, 1);
    ok(k.every((c) => c.lane === 3 && !c.change && c.behavior === 'kolonne'), 'Kolonne wechselt die Spur');
    drive(tr, P, 35, t);
    ok(k.every((c) => c.behavior === 'normal'), 'Kolonne endet nicht');
  }

  // Drängler: kommt von hinten auf die linke Spur, klebt und blinkt links; macht Mini Adam Platz, zieht er vorbei
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const P = { s: 8000, x: ROAD.laneCenter(0), speed: 36, v: 36, len: 4.7, w: 1.9 };
    // (das erste Bild ohne Nachschub: Der Drängler kommt nur, wenn 160 m hinter Mini Adam Platz ist – und seit dem
    // 17.12.2026 kommt, wer schneller fahren will als er, von hinten, 150 bis 190 m zurück. Ob dort im ersten Bild
    // schon einer steht, hinge am Zufall des Verkehrs; diese Lage prüft den Drängler, nicht den Nachschub.)
    tr.passive = true;
    tr.update(1 / 30, 1, P, env);
    tr.passive = false;
    ok(tr.draengler({ ...P, x: ROAD.laneCenter(3) }) === null, 'Drängler hinter der rechten Spur');
    const d = tr.draengler(P);
    ok(d && d.lane === 0 && d.s < P.s && d.behavior === 'draengler', 'Drängler kommt nicht');
    let close = false;
    let t = drive(tr, P, 12, 1, () => (close = close || (d.close && d.v.blinkDir === -1)));
    ok(close, `Drängler klebt nicht (Abstand ${(P.s - d.s).toFixed(1)} m)`);
    P.x = ROAD.laneCenter(2);
    let passed = false;
    drive(tr, P, 15, t, () => (passed = passed || d.s > P.s + 10));
    ok(d.free && passed, `Drängler zieht nicht vorbei (frei ${d.free}, ${(d.s - P.s).toFixed(0)} m)`);
  }

  // Schwertransport: der Brunnen auf dem Tieflader, rechts mit 60, das Begleitfahrzeug mit Warnlicht dahinter
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const P = { s: 9000, x: ROAD.laneCenter(1), speed: 33, v: 33, len: 4.7, w: 1.9 };
    tr.update(1 / 30, 1, P, env);
    const [a, b] = tr.schwertransport(P.s);
    ok(a.kind === 'schwer' && a.w === SCHWER_W && a.truck && a.lane === 3 && b.kind === 'begleit' && b.v.blinkDir === 2 && b.s < a.s, 'Schwertransport und Begleitfahrzeug');
    let pass = false;
    drive(tr, P, 60, 1, (ev) => (pass = pass || ev.some((e) => e.type === 'passSchwer')));
    ok(Math.abs(a.speed * 3.6 - 60) < 3 && a.lane === 3 && pass, `Schwertransport: ${(a.speed * 3.6).toFixed(0)} km/h, vorbei ${pass}`);
    const v = new Vehicle('schwer');
    const e = new Vehicle('begleit');
    ok(v.cargo && v.cargo.geometry.attributes.position.count > 200 && e.amber && e.amber.length === 2, 'Modelle: Brunnen auf dem Tieflader, Rundumleuchte');
  }

  // im Spiel: Ansage, Chat, und Hupen grüßt den reisenden Brunnen (einmal)
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, traffic: tr });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    // (der Fahrer des Stream-Simulators sieht keinen Verkehr: Er führe auf jeden Langsameren in seiner Spur auf, und
    // drei Rempler beenden den Stream, bevor der Chat schreibt. Darum freie Bahn – der Schwertransport kommt allein,
    // neuer Verkehr entsteht erst 620 m voraus oder überholt von hinten.)
    tr.reset();
    const started = g.muster.start('schwer');
    S.step(8);
    ok(started && S.log.speak.some((x) => x.text === MUSTER_LINES.omiSchwer), 'Schwertransport: keine Ansage');
    // Der Chat ruft nach der Hupe, wenn sie den Brunnen erreicht, nicht vorher (Code-Audit 11 R77-A2, 24.12.2026: „Hupen!
    // Der Brunnen will gegrüßt werden 📯“ kam sechs Sekunden nach der Ansage, da war er noch 500 m voraus)
    const rufe = () => S.log.chat.filter((c) => /\b[Hh]upen\b/.test(c.text) && /Brunnen/.test(c.text) && !c.bot);
    ok(!rufe().length && !g.muster.grussOffen(true), `Der Chat ruft „${rufe()[0]?.text}“, und der Brunnen ist noch ${Math.round(g.muster.schwer.car.s - g.player.s)} m voraus`);
    g.muster.schwer.car.s = g.player.s + 120;
    S.step(1);
    ok(rufe().length === 1 && MUSTER_LINES.schwerNah.includes(rufe()[0].text), `Der reisende Brunnen ist in Hupweite, der Chat ruft ${rufe().length}-mal nach der Hupe`);
    g.muster.schwer.car.s = g.player.s + 60;
    S.step(1);
    ok(rufe().length === 1, 'Der Chat ruft bei jedem Bild nach der Hupe');
    g.honk();
    g.honk();
    ok(g.muster.stats.gruss === 1 && S.log.toast.some((x) => x.key === 'schwer'), `Gruß an den reisenden Brunnen: ${g.muster.stats.gruss}`);
    S.step(3);
    ok(S.log.chat.some((c) => MUSTER_LINES.schwer.includes(c.text)) && S.log.chat.some((c) => MUSTER_LINES.gruss.includes(c.text)), 'Chat sieht den reisenden Brunnen nicht');
  }

  // Der Chat redet erst über das, was voraus fährt, wenn OMI es ansagt oder es zu sehen ist (Code-Audit 11 R81-A31,
  // 31.12.2026, beim Mitlesen: „Ein Brunnen auf Reisen! ⛲🚛“ vier Sekunden vor „Achtung, Schwertransport voraus“, da fuhr
  // er noch 600 m voraus. Und „Urlaubszeit! 🚐🚐🚐“ kam immer vier Sekunden nach dem Einsetzen, auch wenn man sie nie einholt)
  for (const [art, saetze] of [['schwer', MUSTER_LINES.schwer], ['kolonne', MUSTER_LINES.kolonne]]) {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, traffic: tr });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    tr.reset();
    // (OMI kommt noch nicht zu Wort)
    const { say } = g;
    let wartet = null;
    g.say = function (text, mood, o) {
      if (text === MUSTER_LINES.omiSchwer) wartet = o;
      else say.call(this, text, mood, o);
    };
    const imChat = () => S.log.chat.filter((c) => saetze.map(untag).includes(c.text)).length;
    const da = g.muster.start(art);
    const wagen = art === 'schwer' ? g.muster.schwer.car : g.muster.kolonne[0];
    ok(da && !!wagen && wagen.s - g.player.s > MUSTER.sicht + 100, `${art}: setzt nicht weit genug voraus ein`);
    // so lange fährt der Wagen meter voraus
    const voraus = (meter, sek) => {
      for (let i = 0; i < sek * 4; i++) {
        wagen.s = g.player.s + meter;
        S.step(0.25);
      }
    };
    voraus(MUSTER.sicht + 60, 12);
    ok(!imChat(), `${art}: ${MUSTER.sicht + 60} m voraus und nicht angesagt, und der Chat schreibt „${S.log.chat.filter((c) => saetze.map(untag).includes(c.text))[0]?.text}“`);
    // (sie sagt ihn an: Der Chat antwortet darauf. Die Kolonne sagt niemand an)
    if (art === 'schwer') wartet.onStart(4);
    else voraus(MUSTER.sicht - 20, 1);
    voraus(MUSTER.sicht + 60, 9);
    ok(imChat() >= 2, `${art}: angesagt oder zu sehen, und der Chat schreibt nur ${imChat()} Zeilen dazu`);
    const n = imChat();
    voraus(MUSTER.sicht - 20, 9);
    ok(imChat() === n, `${art}: Der Chat freut sich ein zweites Mal über denselben`);
  }
  // (kommt sie gar nicht zu Wort, freut er sich, sobald der Brunnen zu sehen ist)
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, traffic: tr });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    tr.reset();
    g.say = () => {};
    g.muster.start('schwer');
    const { car } = g.muster.schwer;
    for (let i = 0; i < 36; i++) {
      car.s = g.player.s + MUSTER.sicht - 20;
      S.step(0.25);
    }
    ok(S.log.chat.filter((c) => MUSTER_LINES.schwer.includes(c.text)).length === 3, 'OMI kommt nicht zu Wort, und der Chat sieht den Brunnen auf dem Tieflader nicht');
  }

  // Mini Adam wechselt die Spur, der Drängler wechselt sie selbst oder Mini Adam
  // schert zu früh wieder ein. Immer mit der Lenkung und dem Verkehr aus dem Spiel.
  {
    const { Player } = await import('../src/game/player.js');
    const { Verkehrsmuster } = await import('../src/game/muster.js');
    const { buehne, LANE, KMH, autobahnEnde } = await import('./lib/verkehrslabor.mjs');
    // Vier Wohnmobile nur ankündigen, wenn auch beim Schreiben noch alle da sind.
    const zeilen = MUSTER_LINES.kolonne.map(untag);
    for (const [anzahl, nach] of [[4, 0], [1, 0], [3, 0], [1, 0.2], [1, 0.65], [1, 1.9], [1, 2.4], [4, 2.4]]) {
      const { tr } = buehne({ keim: 3 });
      tr.passive = false;
      const S = makeStream({ driver: DRIVERS.mittel, seed: 3, traffic: tr });
      const g = S.game, m = g.muster, p = g.player;
      for (let i = 0; i < 400 && !m.free('kolonne'); i++) S.step(1);
      tr.reset();
      ok(m.free('kolonne') && m.start('kolonne'), 'Kolonne fehlt');
      const gruppe = tr.cars.slice();
      m.next.draengler = m.next.kolonne = m.next.schwer = Infinity;
      const start = g.t;
      const meldungen = () => S.log.chat.filter(c => c.t >= start && zeilen.includes(c.text)).length;
      const ausDemBild = () => {
        for (const [i, c] of gruppe.slice(anzahl).entries()) c.s = p.s + 1280 + i * 30;
        S.step(1 / 30);
        ok(gruppe.length === 4 && gruppe.filter(c => tr.cars.includes(c)).length === anzahl, 'Falsche Zahl der Wohnmobile');
      };
      if (!nach) ausDemBild();
      for (const [i, c] of gruppe.slice(0, nach ? 4 : anzahl).entries()) c.s = p.s + 290 + i * 28;
      if (nach) {
        S.step(nach);
        ausDemBild();
      }
      const vorher = meldungen();
      S.step(5);
      ok(meldungen() === (anzahl === 4 ? 2 : vorher), `Kolonne mit ${anzahl} Wagen nach ${nach} s, ${vorher} Meldungen vorher, ${meldungen()} danach`);
    }

    // #541. Bleibt Adam lange hinter dem Tieflader, fällt die Hupe in
    // dasselbe Bild wie der Termin für den nächsten Schwertransport.
    for (const vorher of [false, true]) {
      const { tr } = buehne({ keim: 3 });
      tr.passive = false;
      const S = makeStream({ driver: DRIVERS.mittel, seed: 3, traffic: tr });
      const g = S.game, m = g.muster;
      for (let i = 0; i < 400 && !m.free('schwer'); i++) S.step(1);
      tr.reset();
      ok(m.free('schwer') && m.start('schwer'), 'Erster Tieflader fehlt');
      const erster = m.schwer.car;
      for (const c of tr.cars) c.s -= 550;
      m.next.draengler = m.next.kolonne = Infinity;
      m.next.schwer = g.player.s;
      hupeFrei(g, 'schwer');
      if (vorher) g.honk();
      m.update();
      ok(m.schwer?.car === erster && tr.cars.includes(erster) && m.grussOffen(true) === !vorher, 'Der erste Gruß geht verloren');
      ok(Math.abs(m.next.schwer - g.player.s - MUSTER.schwer.retry) < 1e-6, 'Neuer Versuch für den nächsten Tieflader fehlt');
      g.honk();
      g.honk();
      ok(m.stats.gruss === 1 && S.log.toast.filter(x => x.key === 'schwer').length === 1, 'Genau ein Gruß je Tieflader');
      tr.reset();
      m.update();
      ok(!m.schwer && m.start('schwer') && m.schwer.car !== erster, 'Nach dem ersten fehlt der nächste Tieflader');
    }

    for (const lage of ['Ende', 'Baustelle', 'Wiedereinscheren', 'Platz']) {
      const p = new Player();
      p.reset({ vmax: 3 });
      Object.assign(p, { s: 8500, x: LANE(1), speed: 123 * KMH, cruiseSet: 123 * KMH });
      const B = buehne({ spieler: p, keim: 3, env: { difficulty: 1, rain: 0, leftOpen: false } });
      if (lage === 'Ende') B.tr.end = autobahnEnde(p.s + 1050);
      const chat = [], alarm = [];
      const g = {
        t: 0, player: p, traffic: B.tr, bau: { active: false },
        world: { trip: () => ({ section: { kind: 'ab' }, s: p.s }) },
        say: q => alarm.push(q), burst: q => alarm.push(q), chatLine: q => q[0], chat: q => chat.push(q), eco: { cheer() {} },
      };
      const m = new Verkehrsmuster(g);
      for (const k in m.next) m.next[k] = Infinity;
      ok(m.free('draengler') && m.start('draengler'), lage + ' – Drängler fehlt');
      const d = m.drg.car;
      let nah = 0, frei = 0;
      for (let i = 1; i <= 30 * 60; i++) {
        g.t = i / 60;
        let lane = 0;
        if (lage === 'Wiedereinscheren' && (i === 60 || i === 210)) lane = i === 60 ? 1 : -1;
        if (lage === 'Platz' && nah && i === nah + 60) lane = 1;
        p.update(1 / 60, { steer: 0, brake: 0, lane }, { wet: 0 });
        if (lage === 'Baustelle' && i === 2) {
          B.tr.work = { s0: p.s + 1200 };
          g.bau.active = true;
        }
        if (!nah && d.close) nah = i;
        if (!frei && d.free) frei = i;
        m.update();
        if (nah && frei) break;
        B.tr.update(1 / 60, g.t, p, B.env);
      }
      ok(nah && frei, lage + ' – Drängler war nicht nah oder kam nicht frei');
      if (lage === 'Wiedereinscheren') ok(frei < nah && alarm.length === 0, 'Nach dem Wiedereinscheren noch Alarm von OMI oder im Chat');
      if (lage === 'Ende' || lage === 'Baustelle') ok(p.x === LANE(1) && d.lane === 2, lage + ' – der Drängler sollte selbst ausweichen');
      const punkte = lage === 'Platz' ? 1 : 0;
      ok(m.stats.platz === punkte && chat.length === punkte, `${lage} beim Platzmachen – Punkte ${m.stats.platz}, Chatzeilen ${chat.length}`);
    }
  }

  // Wer dem Drängler Platz macht, hat den Job geschafft, auch wenn er sich damit Zeit lässt: „Dem Drängler Platz machen“
  // nennt keine Frist. Nur der Ton im Chat ist dann ein anderer. (Code-Audit 11 R78-A22, 24.12.2026: Nach mehr als zehn
  // Sekunden hieß es „Na endlich ist der vorbei“, und der Job blieb offen)
  {
    const { AKTIV_JOBS } = await import('../src/game/fivejobs.js');
    const job = AKTIV_JOBS.find((j) => /Drängler/.test(j.text));
    ok(!MUSTER_LINES.platz.some(x => x.includes('Der ist weg')) && MUSTER_LINES.endlich.some(x => x.includes('Der ist weg')), 'Chat verabschiedet den Drängler vor dem Überholen');
    for (const [sek, zeilen] of [[3, MUSTER_LINES.platz], [MUSTER.draengler.platz + 4, MUSTER_LINES.endlich]]) {
      const tr = new Traffic({ add() {} }, { emit() {} });
      const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, traffic: tr });
      const g = S.game;
      for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
      S.step(5);
      const c = { s: g.player.s - 12, len: 4.6, lane: 1, behavior: 'draengler', close: false, free: false };
      const echt = tr.cars;
      const steht = (f) => ((tr.cars = [c]), f(), (tr.cars = echt));
      g.muster.drg = { car: c, t0: g.t, close: false, free: false };
      steht(() => ((c.close = true), g.muster.watchDraengler()));
      const vorher = job.wert(g);
      const n0 = S.log.chat.length;
      g.t += sek;
      steht(() => ((c.free = true), g.muster.watchDraengler(), g.muster.watchDraengler()));
      if (sek > MUSTER.draengler.platz) {
        ok(job.wert(g) === 1 && S.log.chat.length === n0, 'Beim späten Platzmachen zählt der Job sofort, der Abschied muss warten');
        c.behavior = 'normal'; // Die Rolle endet, während er noch neben uns ist.
        const vorbei = g.player.s + (c.len + g.player.len) / 2;
        c.s = vorbei - 0.01;
        steht(() => g.muster.watchDraengler());
        ok(S.log.chat.length === n0, 'Der Drängler ist noch nicht ganz vorbei');
        c.s = vorbei + 0.01;
        steht(() => (g.muster.watchDraengler(), g.muster.watchDraengler()));
      }
      const text = S.log.chat.slice(n0).map((x) => x.text);
      ok(vorher === 0 && job.wert(g) === 1, `Dem Drängler nach ${sek} s Platz gemacht: Der Job „${job.text}“ zählt ${job.wert(g) - vorher}`);
      ok(text.length === 1 && zeilen.includes(text[0]), `Dem Drängler nach ${sek} s Platz gemacht: im Chat „${text.join('“, „')}“`);
    }
  }

  // Die Hupe hat mehrere Empfänger: Der reisende Brunnen, der noch gegrüßt werden will, geht einem Wettangebot vor wie
  // ein Brunnen am Rand (Code-Audit 11 R46-W3, 20.12.2026: Stand ein Angebot, nahm die Hupe die Wette an, der Brunnen
  // auf dem Tieflader blieb ungegrüßt – auch der Five-Jobs-Job „Den Brunnen auf Reisen anhupen“). Solange er wartet,
  // bietet niemand eine Wette an; stand das Angebot schon, grüßt die erste Hupe ihn, die zweite nimmt die Wette an.
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true, traffic: tr });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    tr.reset();
    ok(g.muster.start('schwer'), 'Schwertransport (Hupe und Wette) kommt nicht');
    S.step(8);
    // (die zweite Hupe gilt nur dann der Wette, wenn sonst niemand auf sie wartet)
    hupeFrei(g, 'schwer');
    ok(!g.wetten.quiet(), 'Ein Wettangebot ist möglich, während der reisende Brunnen auf seinen Gruß wartet');
    g.muster.schwer.car.s = g.player.s + 60;
    g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
    g.honk();
    ok(g.muster.stats.gruss === 1 && !g.wetten.bet, `Erste Hupe mit Angebot neben dem reisenden Brunnen: Gruß ${g.muster.stats.gruss}, Wette ${g.wetten.bet ? 'angenommen' : 'offen'}`);
    g.honk();
    ok(g.muster.stats.gruss === 1 && !!g.wetten.bet, `Zweite Hupe: Gruß ${g.muster.stats.gruss}, Wette ${g.wetten.bet ? 'angenommen' : 'nicht angenommen'}`);
  }

  // … ebenso der Übertragungswagen am Rand („Hupen bringt Adam ins Fernsehen“, memes.js). Code-Audit 11 R47-D1,
  // 20.12.2026: Stand ein Angebot, nahm die Hupe neben ihm die Wette an, Mini Adam kam nicht ins Fernsehen, und beim
  // Vorbeifahren schrieb der Chat „Nicht gehupt? Kein Fernsehen 😅“. Und die Klasse: Jeder Empfänger der Hupe, den
  // Game.honk nach der Wette fragt, hat in Wetten.horn seine Abwägung (sonst nimmt die Wette ihm die Hupe weg).
  {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    g.memes.wagen = { s: g.player.s + 80, id: null, seen: true, honked: false };
    hupeFrei(g, 'wagen');
    ok(!g.wetten.quiet(), 'Ein Wettangebot ist möglich, während der Übertragungswagen auf die Hupe wartet');
    g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
    g.honk();
    ok(g.memes.tvAuftritte === 1 && !g.wetten.bet, `Erste Hupe mit Angebot neben dem Übertragungswagen: Fernsehen ${g.memes.tvAuftritte}, Wette ${g.wetten.bet ? 'angenommen' : 'offen'}`);
    g.honk();
    ok(g.memes.tvAuftritte === 1 && !!g.wetten.bet, `Zweite Hupe am Übertragungswagen: Fernsehen ${g.memes.tvAuftritte}, Wette ${g.wetten.bet ? 'angenommen' : 'nicht angenommen'}`);
    const n0 = S.log.chat.length;
    for (let i = 0; i < 20 && g.memes.wagen; i++) S.step(0.5);
    const { UEWAGEN } = await import('../src/data-memes.js');
    ok(!S.log.chat.slice(n0).some((c) => UEWAGEN.vorbei.includes(c.text)), 'Nach dem Hupen am Übertragungswagen: „nicht gehupt“ im Chat');
    const honk = /\n  honk\(byChat = false\) \{([\s\S]*?)\n  \}/.exec(src('game/game.js'))?.[1] || '';
    const nach = honk.slice(honk.indexOf('this.wetten.horn()'));
    const empf = [...nach.matchAll(/this\.(\w+)\.(?:horn|honk)\(\)/g)].map((m) => m[1]).filter((k) => k !== 'wetten');
    const horn = /\n  horn\(\) \{([\s\S]*?)\n  \}/.exec(src('game/wetten.js'))?.[1] || '';
    ok(honk && empf.length >= 2, `Game.honk: Empfänger der Hupe nach der Wette nicht gefunden (${empf})`);
    for (const k of empf) ok(new RegExp(`g\\.${k}\\??\\.`).test(horn), `Wetten.horn wägt den Empfänger der Hupe „${k}“ nicht ab (Game.honk fragt ihn nach der Wette)`);
    // (… und hupeFrei kennt sie alle, auch die beiden Gags: Fehlt einer, hängt jede gebaute Wette wieder am Zufall)
    const gags = /\n  honk\(\) \{([\s\S]*?)\n  \}/.exec(src('game/gags.js'))?.[1] || '';
    const inGags = [...gags.matchAll(/this\.(\w+)\.honk\(\)/g)].map((m) => `gags.${m[1]}`);
    ok(inGags.length >= 2, `StreamGags.honk: Empfänger der Hupe nicht gefunden (${inGags})`);
    for (const k of [...empf, ...inGags]) ok(String(hupeFrei).includes(`g.${k}.`), `tools/lib/hupe.mjs: hupeFrei kennt den Empfänger der Hupe „${k}“ nicht`);
  }

  // Die Hupe zählt vom ersten Bild an, in dem der Hinweis zum Hupen einlädt, und bis er geht. (Code-Audit 11 R76-A9,
  // 24.12.2026: Beim Brunnen am Rand stand er ab 260 m, gezählt hat die Hupe erst ab 220; beim Übertragungswagen ab 260
  // und erst ab 120. Bei Tempo 130 waren das knapp vier Sekunden, und danach schrieb der Chat „Nicht gehupt? Kein Fernsehen“)
  {
    const { UEWAGEN } = await import('../src/data-memes.js');
    const lagen = [
      ['Brunnen am Rand', 'amRand', (g, s) => (g.landmark = { type: 'brunnen', s, seen: false, greeted: false, id: g.scenery.request('brunnen', s) }), (x) => x.greeted],
      ['Übertragungswagen', 'uewagen', (g, s) => (g.memes.wagen = { s, id: null, seen: false, honked: false }), (x) => x.honked],
    ];
    for (const [was, key, stell, gilt] of lagen) {
      for (const [wann, bilder] of [['im ersten Bild', 0], ['nach 0,5 s', 15], ['nach 3 s', 90]]) {
        const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
        const g = S.game;
        for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
        S.step(5);
        hupeFrei(g);
        g.landmark = null;
        g.S.landmark = g.memes.wagenT = Infinity;
        const n0 = S.log.toast.length;
        const da = () => S.log.toast.slice(n0).some((x) => x.key === key && x.text.includes('Hupen'));
        const ziel = stell(g, g.player.s + 400);
        for (let i = 0; i < 600 && !da(); i++) S.step(S.DT);
        ok(da(), `${was}: Der Hinweis zum Hupen kommt nicht`);
        for (let i = 0; i < bilder; i++) S.step(S.DT);
        const m = Math.round(ziel.s - g.player.s);
        hupeFrei(g, was === 'Übertragungswagen' ? 'wagen' : 'rand');
        g.honk();
        S.step(S.DT);
        ok(gilt(ziel), `${was}, gehupt ${wann} des Hinweises, noch ${m} m: Die Hupe zählt nicht`);
        // (Ein Gruß am Rand ist keine Folge BrunnenTV. Code-Audit 11 R78-A7, 24.12.2026: „Neue Folge BrunnenTV!“ stand da, und
        // weder das Album noch der Abspann noch der Job „Eine Folge BrunnenTV unterwegs“ zählten eine)
        if (key === 'amRand') {
          const rand = S.log.toast.slice(n0).filter((x) => x.key === key);
          ok(rand.length === 2 && g.stats.brunnenTV === 0 && !rand.some((x) => /\bFolge\b|BrunnenTV/.test(x.text)), `${was}, gehupt: Am Rand steht „${rand.map((x) => x.text).join('“, „')}“, Folgen in diesem Stream: ${g.stats.brunnenTV}`);
        }
        // (… und auch der Chat kündigt dort keine an: R82-A48, 31.12.2026, beim Mitlesen)
        ok(!CHAT.brunnen.some((l) => /\b(Folge|Sendung) BrunnenTV\b/i.test(l)), 'Am Brunnen neben der Autobahn schreibt der Chat von einer Folge BrunnenTV');
        const n1 = S.log.chat.length;
        for (let i = 0; i < 40 && (g.memes.wagen || g.landmark); i++) S.step(0.5);
        ok(!S.log.chat.slice(n1).some((c) => UEWAGEN.vorbei.includes(c.text)), `${was}, gehupt ${wann} des Hinweises: „nicht gehupt“ im Chat`);
      }
    }
  }

  // … und ein Ladenschild mit Deppenapostroph, das der Chat eben gerufen hat (schilderjagd.js, 22.12.2026). Eins, das
  // noch keiner gerufen hat, hält eine Wette nicht auf: Am Rand steht ja „Annehmen: Hupen“.
  {
    const { DEPPEN } = await import('../src/game/schilderjagd.js');
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    const sec = { ...g.world.trip().section, place: 0 };
    const schild = (name) => ({ name, u: g.player.s + 20 - sec.s0, rechts: true, vorn: true, wort: name, fund: 'Deppenapostroph', da: true, schild: {} });
    const J = g.gags.jagd;
    const wette = () => (g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 });
    const st = schild(DEPPEN[0]);
    J.fahrt = { sec, alle: [st], gerufen: st };
    hupeFrei(g, 'schild');
    ok(!g.wetten.quiet(), 'Ein Wettangebot ist möglich, während der Chat auf das gerufene Ladenschild wartet');
    wette();
    g.honk();
    ok(J.funde.size === 1 && !g.wetten.bet, `Erste Hupe mit Angebot neben dem gerufenen Ladenschild: gefunden ${J.funde.size}, Wette ${g.wetten.bet ? 'angenommen' : 'offen'}`);
    g.honk();
    ok(J.funde.size === 1 && !!g.wetten.bet, `Zweite Hupe am Ladenschild: gefunden ${J.funde.size}, Wette ${g.wetten.bet ? 'angenommen' : 'nicht angenommen'}`);
    g.wetten.bet = null;
    J.fahrt = { sec, alle: [schild(DEPPEN[1])], gerufen: null };
    wette();
    g.honk();
    ok(J.funde.size === 1 && !!g.wetten.bet, 'Ein Ladenschild, das noch keiner gerufen hat, nimmt der Wette die Hupe weg');
  }

  // „… ohne Kratzer und Rempler“ gewinnt nur, wer fährt: Im Stand ruht die Wette (Code-Audit 11 R69-A7, 23.12.2026: Wer
  // nach dem Hupen anhielt, gewann sie im Stehen). Ein Rempler im Stand zählt, sobald der Wagen weiterfährt.
  for (const rempler of [false, true]) {
    const S = makeStream({ driver: DRIVERS.mittel, seed: 3, endless: true });
    const g = S.game;
    for (let i = 0; i < 400 && g.world.trip().section.kind !== 'ab'; i++) S.step(1);
    S.step(5);
    hupeFrei(g);
    g.wetten.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
    g.honk();
    const wette = g.wetten.bet;
    const vorher = { ...g.wetten.stats };
    S.step(20);
    const steht = (secs) => {
      for (let i = 0; i < secs; i++) {
        g.player.speed = 0;
        g.wetten.update(1);
        g.t += 1;
      }
    };
    steht(180);
    ok(!!wette && g.wetten.bet === wette && g.wetten.stats.won === vorher.won, `Die Wette „ohne Kratzer“ ${g.wetten.bet === wette ? 'läuft noch' : 'ist entschieden'}, nachdem der Wagen drei Minuten stand`);
    if (rempler) g.stats.crashes++;
    g.player.speed = 130 / 3.6;
    let fahrt = 0;
    while (g.wetten.bet === wette && fahrt < 120) {
      g.wetten.update(1);
      g.t += 1;
      fahrt++;
    }
    const gewonnen = g.wetten.stats.won - vorher.won;
    ok(rempler ? !gewonnen && fahrt <= 2 : gewonnen === 1 && fahrt >= 35 && fahrt <= 45, `Die Wette „ohne Kratzer“ nach 20 s Fahrt und drei Minuten Stand${rempler ? ' mit Rempler' : ''}: ${gewonnen ? 'gewonnen' : 'verloren'} nach ${fahrt} s weiterer Fahrt`);
  }

  // Im Schritt über die Gabelung: Der Wagen ist schon dort, Trip entscheidet erst nach Game.update.
  // Rüttel 3: Bei 14 950,02 m kam ein Schwertransport auf die Autobahn, die der Wagen bei 14 950 m verließ.
  {
    const { Verkehrsmuster, MUSTER } = await import('../src/game/muster.js');
    const fork = { s: 100, taken: null };
    const trip = { s: 99.5, section: { kind: 'ab' }, cur: { sections: [{ fork, s1: fork.s }, { s1: 5000 }] }, planFor: () => 'exit' };
    const player = { s: fork.s };
    const m = new Verkehrsmuster({ world: { trip: () => trip }, player, traffic: {}, bau: {} });
    for (const k of Object.keys(MUSTER.clear)) {
      for (const s of [fork.s, fork.s + 0.02]) {
        player.s = s;
        trip.planFor = () => 'exit';
        ok(!m.free(k), `${k}: Ausfahrt im selben Schritt bei ${s} m übersehen`);
        trip.planFor = () => 'stay';
        ok(m.free(k), `${k}: Geradeausfahrt bei ${s} m gesperrt`);
      }
    }
  }

  // von selbst: Muster kommen, und keines kurz vor einer Ausfahrt, die der Plan nimmt (man sähe es nie)
  {
    const tr = new Traffic({ add() {} }, { emit() {} });
    const S = makeStream({ driver: DRIVERS.zuegig, seed: 5, endless: true, traffic: tr });
    const g = S.game;
    // (der Fahrer der Prüfstände sieht echten Verkehr nicht und rempelt: Die Werkstatt soll die Fahrt hier nicht beenden)
    g.end = () => {};
    // Wie in der Dauerfahrt auch keine Festnahme: Sonst bleibt der Streifenwagen stehen, während der
    // Fahrer immer weiter dagegen fährt (Rüttel 2, ab Minute 12 in der Baustelle).
    g.verhaftbar = false;
    const offen = [];
    const start = g.muster.start.bind(g.muster);
    g.muster.start = (k) => {
      const r = start(k);
      // (bietet danach jemand ein neues Ziel, darf dessen Weg früher abfahren: Gezählt wird nur, was der Plan beim Start
      // schon wusste)
      if (r) offen.push({ k, s: g.player.s, ab: true, ch: g.navi.changes });
      return r;
    };
    // (40 Minuten: Muster gibt es nur auf der Autobahn, und die ersten Etappen eines Streams sind kurz – navi.js ETAPPEN.
    // Kamen darin noch keine drei, fährt er weiter)
    const st = g.muster.stats;
    const muster = () => st.kolonne + st.draengler + st.schwer;
    for (let t = 0; (t < 2400 || (t < 4800 && muster() < 3)) && !g.over; t += 0.5) {
      S.step(0.5);
      for (const o of offen) if (o.ab && g.offAutobahn && g.navi.changes === o.ch && g.player.s < o.s + (MUSTER.clear?.[o.k] ?? 1500)) o.ab = false;
    }
    ok(muster() >= 3, `Muster im Stream: ${JSON.stringify(st)}`);
    const weg = offen.filter((o) => !o.ab);
    ok(weg.length === 0, `Muster kurz vor der Ausfahrt: ${JSON.stringify(weg)}`);
  }
}

ok(CHAT.nearMissSerie && CHAT.nearMissSerie.length >= 4, 'Chat zur Serie');

// Der Wischer von Hand (Audit 11 R13-C3, 19.12.2026): Er zuckt auch auf trockener Scheibe (windshield.js manual) – der
// Chat sagt dann nichts vom Regen („Die winken dem Regen nur zu 👋“ kam bei Sonne); im Regen darf er es.
{
  const sim = makeStream({ seed: 7 });
  const g = sim.game;
  sim.step(5);
  g.windshield.manual = () => 'twitch';
  const zeilen = (level) => {
    g.weather.level = level;
    const vor = sim.log.chat.length;
    for (let i = 0; i < 400; i++) g.manualWiper();
    return sim.log.chat.slice(vor).map((c) => c.text);
  };
  const trocken = zeilen(0);
  const nass = zeilen(0.8);
  ok(trocken.length > 50 && !trocken.some((t) => /regen/i.test(t)), `Wischer von Hand, trocken: ${trocken.length} Zeilen, Regen in „${trocken.find((t) => /regen/i.test(t))}“`);
  ok(nass.some((t) => /regen/i.test(t)) && !nass.some((t) => t.startsWith('[')), `Wischer von Hand im Regen (Gegenprobe): keine Zeile vom Regen, oder eine zeigt ihr Stichwort`);
}

// Die Zeile der Wette im echten Feld unter den Jobs (UI.wette): die Frist als Uhrzeit oder in Sekunden, und kurz vor Schluss
// leuchtet sie – auf der Reiseuhr in der letzten Minute, sonst in den letzten zehn Sekunden. (Code-Audit 11 R78-A27)
{
  const { installHud, all } = await import('./lib/fakedom.mjs');
  installHud();
  const { UI } = await import('../src/ui/ui.js');
  const hud = new UI(document.createElement('div'));
  const feld = (left, bis = null) => {
    hud.wette({ text: '🎲 Mainz in unter 3 h 10 min', progress: 0.5, left, bis });
    const e = all(hud.wetteEl).find((n) => n.classList?.contains('wette-left'));
    return e ? e.textContent + (e.classList.contains('eng') ? ' (leuchtet)' : '') : 'nichts';
  };
  const zeigt = [feld(11400, 'bis 17:32'), feld(61, 'bis 17:32'), feld(60, 'bis 17:32'), feld(90), feld(10), feld(null)];
  ok(zeigt.join(' | ') === 'bis 17:32 | bis 17:32 | bis 17:32 (leuchtet) | 90 s | 10 s (leuchtet) | nichts', `Frist der Wette im Feld: ${zeigt.join(' | ')}`);
}
console.log(`spielspass-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
