// Prüfstand von „You had 5 Jobs“ als echtem Format (Spielspaß-Audit G7, game/fivejobs.js): fünf Jobs, drei davon zum
// Angehen, alle im selben Stream (der Eigentümer, 19.12.2026), Kanalpunkte-Wette des Chats, schriftliche
// Missbilligung für Rempler. Belege im Kopf von game/fivejobs.js.
//   node tools/fivejobs-test.mjs
// Geprüft wird:
// 1. Die Wahl: immer fünf verschiedene, genau FIVE_JOBS.aktiv aus AKTIV_JOBS, je Keim dieselben; jeder aktive Job
//    liest im echten Spiel eine Zahl.
// 2. Der Ausruf: Mini Adam (seine Stimme, nie im Chat) ruft das Format kurz nach dem Start aus; die Kanalpunkte-Wette
//    steht am Rand (Anteil auf „Ja“), der Chat setzt nach dem Delay des Streams. Keine Uhr, keine Zeitansage.
// 3. Der Stream endet: Offene Jobs sind gescheitert und werden es auch danach nicht mehr (kein Geld für sie, keins für
//    alle fünf), der Abspann hält „Nein“ fest; gesprochen wird dabei nichts.
// 4. Alle fünf im Stream: Victoria, die Spende für alle fünf, „Ja gewinnt“, Mini Adams Dank an die Kanalpunkte; das
//    Stream-Ende ändert daran nichts mehr.
// 5. Missbilligung: je Rempler am Rand, höchstens alle FIVE_JOBS.missbilligung Sekunden, nach der zweiten meckert der
//    Chat einmal, und Mini Adam antwortet; vor dem Ausruf und nach dem Stream keine.
// (6 bis 9: siehe dort)
// 10. Nach dem Ausruf liest das Sprachstudio Job 1 bis Job 5 dieses Streams vor, jeden einmal und ganz, auch wenn eine Szene,
//     eine Folge oder ein Funkloch dazwischenkommt.
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { hupeFrei } from './lib/hupe.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { FIVE_JOBS, FIVE_JOBS_TEXT, AKTIV_JOBS, waehleJobs, jobSatz } from '../src/game/fivejobs.js';
import { LISTE } from '../src/game/studio.js';
import { CHAT, JOB_TEMPLATES } from '../src/data.js';
import { SYNC_CODE } from '../src/game/synccode.js';
import { WETTEN } from '../src/game/wetten.js';
import { readFileSync } from 'node:fs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  ✗ ' + msg);
  }
};
const AKTIV = new Set(AKTIV_JOBS.map((j) => j.id));

// --- 1. Die Wahl ------------------------------------------------------------------------------------------------------
console.log('1. Die Wahl:');
{
  const haeufig = {};
  for (let seed = 0; seed < 600; seed++) {
    const w = waehleJobs(JOB_TEMPLATES, seed * 7919);
    const ids = w.map((j) => j.id);
    ok(w.length === 5 && new Set(ids).size === 5, `Keim ${seed}: ${ids.join(', ')}`);
    ok(ids.filter((i) => AKTIV.has(i)).length === FIVE_JOBS.aktiv, `Keim ${seed}: ${ids.filter((i) => AKTIV.has(i)).length} aktive Jobs`);
    ok(JSON.stringify(waehleJobs(JOB_TEMPLATES, seed * 7919).map((j) => j.id)) === JSON.stringify(ids), `Keim ${seed}: nicht wiederholbar`);
    for (const i of ids) haeufig[i] = (haeufig[i] || 0) + 1;
  }
  for (const j of [...AKTIV_JOBS, ...JOB_TEMPLATES]) ok(haeufig[j.id] > 0, `${j.id} kommt nie vor`);
  const S = makeStream({ driver: DRIVERS.mittel, seed: 1 });
  for (const j of AKTIV_JOBS) ok(Number.isFinite(j.wert(S.game)), `${j.id}: wert liest keine Zahl (${j.wert(S.game)})`);
  for (const j of [...AKTIV_JOBS, ...JOB_TEMPLATES]) ok(j.text.length <= 48, `${j.id}: Zeile zu lang für die Jobliste (${j.text.length} Zeichen)`);
  console.log(`  600 Keime, je ${FIVE_JOBS.aktiv} aktive Jobs; Häufigkeit ${Object.entries(haeufig).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}

/** Ein Stream mit Mitschrift: Wette am Rand, Spenden, Bots. */
function lauf(seed, driver = DRIVERS.mittel) {
  const S = makeStream({ driver, seed, endless: true, charge: true, live: true });
  const g = S.game;
  const uhr = [];
  g.ui.jobsUhr = (s) => uhr.push({ t: g.t, ...s });
  const spenden = [];
  const donate = g.donate.bind(g);
  g.donate = (name, v, msg, o = {}) => {
    spenden.push({ t: g.t, name, v, label: o.label, line: o.line || '' });
    return donate(name, v, msg, o);
  };
  return { S, g, uhr, spenden };
}
const adam = (S, text) => S.log.say.filter((x) => x.voice === 'adam' && x.text === text);

// --- 2. und 3. Ein ganzer Stream bis zum Ende ------------------------------------------------------------------------
console.log('2.–3. Ausruf, Stream-Ende:');
{
  const { S, g, uhr, spenden } = lauf(3);
  S.step(FIVE_JOBS.ruf - 5);
  ok(!g.five.offen && !uhr.some((u) => u.wette), 'Die Wette läuft schon vor dem Ausruf');
  // (der Stand in dem Moment, in dem die Wette öffnet: Danach rückt jeder fertige Job die Kanalpunkte Richtung „Ja“, und
  // „200 km/h“ kann nach 45 s schon geschafft sein – 49,5 % Ja „am Anfang“, Rüttel-Probe 22.12.2026, Verschiebung 5)
  const fertig = () => g.jobs.filter((j) => j.done).length;
  let anfang = null;
  const toast = g.ui.toast;
  g.ui.toast = (text, ...rest) => {
    if (text === FIVE_JOBS_TEXT.wette) anfang = { ja: g.five.ja, fertig: fertig() };
    return toast(text, ...rest);
  };
  S.step(45);
  const ruf = adam(S, FIVE_JOBS_TEXT.ruf);
  ok(ruf.length === 1 && ruf[0].t <= FIVE_JOBS.ruf + SYNC_CODE.warten + 1, `Ausruf: ${ruf.length}× (${ruf[0] && ruf[0].t.toFixed(0)} s)`);
  ok(/in diesem Stream/.test(FIVE_JOBS_TEXT.ruf) && /in diesem Stream/.test(FIVE_JOBS_TEXT.wette), 'Ausruf oder Wette nennen nicht den Stream als Frist');
  ok(g.five.offen && !g.five.over, `Nach dem Ausruf: offen ${g.five.offen}, over ${g.five.over}`);
  ok(S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.wette), 'Die Kanalpunkte-Wette steht nicht am Rand');
  const setzt = S.log.chat.filter((c) => [...FIVE_JOBS_TEXT.gegen, ...FIVE_JOBS_TEXT.fuer].includes(c.text));
  ok(setzt.length === 3 && new Set(setzt.map((c) => c.name)).size === 3, `Der Chat setzt ${setzt.length}× (${setzt.map((c) => c.name).join(', ')})`);
  ok(ruf[0] && setzt.every((c) => c.t >= ruf[0].t + SYNC_CODE.delay[0]), 'Der Chat setzt vor dem Delay des Streams');
  ok(anfang && anfang.ja >= FIVE_JOBS.ja[0] && anfang.ja <= FIVE_JOBS.ja[1] + 1e-9, `Kanalpunkte am Anfang ${anfang?.ja.toFixed(1)} % Ja`);
  const seither = fertig() - (anfang?.fertig ?? 0);
  const mehr = g.five.ja - (anfang?.ja ?? 0);
  ok(mehr >= seither * FIVE_JOBS.jaJob[0] - 1e-9 && mehr <= seither * FIVE_JOBS.jaJob[1] + 1e-9, `Nach ${seither} Jobs seit dem Ausruf ${mehr.toFixed(1)} Prozentpunkte mehr auf „Ja“`);
  const st = g.fiveStand();
  ok(st.wette && !st.over && st.ja === Math.round(g.five.ja) && !('left' in st), `Stand am Rand: ${JSON.stringify(st)}`);
  // eine Stunde Stream: keine Uhr, keine Zeitansage, kein Ende des Formats
  // (ein Job bleibt dabei sicher offen, sonst gäbe es am Stream-Ende nichts zu prüfen: In drei Läufen waren nach der
  // Stunde noch einer, zwei und drei offen, also sind manchmal auch alle geschafft, 22.12.2026)
  const bleibt = g.jobs.findLast((j) => !j.done);
  const { goal } = bleibt;
  bleibt.goal = Infinity;
  S.step(3600);
  bleibt.goal = goal;
  ok(!g.five.over || g.jobs.every((j) => j.done), 'Das Format endet von selbst, obwohl der Stream läuft');
  ok(!S.log.chat.some((c) => c.bot === 'hugo' && /Five Jobs|Jobs/.test(c.text)), 'Hugo sagt eine Zeit für Five Jobs an');
  ok(!S.log.say.some((x) => x.voice === 'adam' && /Minuten/.test(x.text) && /Five Jobs|Jobs/.test(x.text)), 'Mini Adam nennt eine Frist in Minuten');
  ok(!g.jobs.some((j) => j.failed), 'Ein Job ist gescheitert, obwohl der Stream läuft');
  const offen = g.jobs.filter((j) => !j.done);
  ok(offen.length > 0, 'Der Fahrer ohne Umwege hat alle fünf geschafft (prüft das Stream-Ende nicht)');
  const geschafft = 5 - offen.length;
  // 3. der Stream endet
  const sagt = S.log.say.length;
  g.end('akku');
  ok(g.five.over && offen.every((j) => j.failed) && g.jobs.filter((j) => j.done).length === geschafft, 'Offene Jobs sind nach dem Stream nicht gescheitert');
  const F = g.over && g.over.fiveJobs;
  ok(F && F.wette && !F.alle, `Abspann: ${JSON.stringify(F)}`);
  ok(g.over.jobs.filter((j) => j.failed).length === offen.length, 'Der Abspann zeigt die gescheiterten Jobs nicht');
  ok(!S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.jaGewinnt), '„Ja gewinnt“ ohne alle fünf');
  // („Wer Kanalpunkte gegen Mini Adam gesetzt hat: Pech gehabt“ kam nach jeder zweiten Minute ohne Rempler: R71-A9)
  ok(!S.log.chat.some((c) => c.text === FIVE_JOBS_TEXT.pech), 'Der Chat gratuliert zu einer Kanalpunkte-Wette, die nicht entschieden ist');
  ok(!Object.values(CHAT).flat(3).some((l) => typeof l === 'string' && /Kanalpunkte gegen/.test(l)), 'Der Ausgang der Kanalpunkte-Wette steht in einem allgemeinen Vorrat');
  // nach dem Stream wird nichts mehr geschafft
  g.stats.distance = 1e9;
  g.stats.naviChanges = 1e9;
  g.stats.maxSpeedKmh = 999;
  g.bau.stats.clean = 99;
  g.updateJobs();
  ok(g.jobs.every((j) => j.done !== j.failed) && g.jobs.filter((j) => j.done).length === geschafft, 'Nach dem Stream wurde ein Job noch erledigt');
  ok(!S.log.say.slice(sagt).some((x) => x.voice === 'adam'), 'Mini Adam spricht beim Stream-Ende über Five Jobs');
  const challenges = spenden.filter((x) => x.label === 'Challenges');
  ok(challenges.length === geschafft, `${challenges.length} Spenden für Jobs, ${geschafft} geschafft (keine für alle fünf)`);
  ok(!S.log.chat.some((c) => c.name === 'Mini Adam' || c.badge === 'STREAMER'), 'Mini Adam schreibt in den Chat');
  console.log(`  Ausruf bei ${ruf[0] && ruf[0].t.toFixed(0)} s, ${geschafft} von 5 in einer Stunde (${g.jobs.map((j) => j.id).join(', ')}), Kanalpunkte zuletzt ${Math.round(g.five.ja)} % Ja`);
}

// --- 4. Alle fünf im Stream ------------------------------------------------------------------------------------------
console.log('4. Alle fünf:');
{
  const { S, g, uhr, spenden } = lauf(4);
  S.step(200);
  for (const j of g.jobs) j.wert = () => j.goal;
  S.step(30);
  ok(g.jobs.every((j) => j.done) && g.five.over, 'Nicht alle fünf erledigt');
  ok(S.log.chat.some((c) => c.bot === 'victoria'), 'Victoria jubelt nicht');
  ok(spenden.filter((x) => x.label === 'Challenges').length === 6, `${spenden.filter((x) => x.label === 'Challenges').length} Spenden (5 Jobs + alle fünf)`);
  ok(S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.jaGewinnt), 'Die Wette ging nicht an „Ja“');
  const pech = S.log.chat.filter((c) => c.text === FIVE_JOBS_TEXT.pech);
  ok(pech.length === 1 && pech[0].t > S.log.toast.find((x) => x.text === FIVE_JOBS_TEXT.jaGewinnt).t, `„Pech gehabt“ steht ${pech.length}-mal im Chat statt einmal nach „Ja gewinnt“`);
  ok(g.five.ja > 60, `Kanalpunkte nach fünf Jobs nur ${Math.round(g.five.ja)} % Ja`);
  const u = g.fiveStand();
  ok(u.wette && u.over && u.alle && uhr.length > 0, `Rand nach allen fünf: ${JSON.stringify(u)}`);
  S.step(600);
  // (gezählt erst jetzt: Der Dank wartet, bis die anderen Stimmen fertig sind und Mini Adam „Das zählt!“ gesagt hat. Das
  // dauert 13 bis 32 Sekunden, und nach 30 fehlte er in drei von sechzig Streams. 23.12.2026)
  ok(adam(S, FIVE_JOBS_TEXT.geschafft).length === 1, `Mini Adam dankt ${adam(S, FIVE_JOBS_TEXT.geschafft).length}-mal für die Kanalpunkte statt einmal`);
  g.end('akku');
  ok(g.jobs.every((j) => j.done && !j.failed) && g.over.fiveJobs.alle, `Stream-Ende nach allen fünf: ${JSON.stringify(g.over.fiveJobs)}`);
}

// --- 5. Missbilligung ------------------------------------------------------------------------------------------------
console.log('5. Missbilligung:');
{
  const { S, g } = lauf(5);
  const zaehl0 = () => S.log.toast.filter((x) => x.text === FIVE_JOBS_TEXT.missbilligung).length;
  S.step(5);
  g.fiveMissbilligung();
  ok(zaehl0() === 0, 'Missbilligung vor dem Ausruf');
  S.step(FIVE_JOBS.ruf + 35);
  const zaehl = () => S.log.toast.filter((x) => x.text === FIVE_JOBS_TEXT.missbilligung).length;
  g.fiveMissbilligung();
  g.fiveMissbilligung();
  ok(zaehl() === 1, `${zaehl()} Missbilligungen für zwei Rempler in derselben Sekunde`);
  S.step(FIVE_JOBS.missbilligung + 1);
  g.fiveMissbilligung();
  ok(zaehl() === 2, `${zaehl()} Missbilligungen nach ${FIVE_JOBS.missbilligung} s`);
  S.step(40);
  ok(adam(S, FIVE_JOBS_TEXT.meckern).length === 1, 'Nach der zweiten Missbilligung antwortet Mini Adam nicht dem Chat');
  S.step(FIVE_JOBS.missbilligung + 1);
  g.fiveMissbilligung();
  S.step(40);
  ok(adam(S, FIVE_JOBS_TEXT.meckern).length === 1, 'Mini Adam antwortet dem Chat mehr als einmal');
  g.fiveEnde();
  S.step(FIVE_JOBS.missbilligung + 1);
  const vor = zaehl();
  g.fiveMissbilligung();
  ok(zaehl() === vor, 'Missbilligung nach dem Stream');
  // ein echter Rempler zählt auch (Game.onCrash)
  const { S: S2, g: g2 } = lauf(6);
  S2.step(FIVE_JOBS.ruf + 40);
  const crash = { car: { oncoming: false }, headOn: false, closing: 3 };
  g2.player.collide = () => true;
  g2.onCrash(crash);
  ok(S2.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.missbilligung), 'Ein Rempler bringt keine Missbilligung');
}

// --- 6. Eine Szene beginnt, während Mini Adams Ruf wartet ------------------------------------------------------------
// (Code-Audit 11 R25-M1, 19.12.2026: adamRuf und der Sync-Code nach dem Funkloch (Game.syncRuf) kehrten in onStart nur
// zurück, wenn bis dahin eine Szene begonnen hatte – der Satz lief trotzdem: Mini Adam rief „Five Jobs!“ oder „Gebt mir
// eine …“ in den Kaugummiautomaten oder den Ladestopp, ohne Untertitel, und niemand im Chat antwortete. Dieselbe Klasse
// wie R24-D1 beim Zwischenstopp-Ruf: Der Satz trägt wortlaut, speech.js fragt ihn unmittelbar vor dem Sprechen.)
console.log('6. Szene, während Mini Adams Ruf wartet:');
{
  /** Der Ruf (rufe: löst ihn aus, passt: erkennt seinen Satz) wartet 4 s in der Sprachausgabe; 1 s nach dem Einreihen beginnt die Szene. */
  const szeneImRuf = (szene, seed, rufe, passt) => {
    const { S, g } = lauf(seed);
    S.step(FIVE_JOBS.ruf - 10);
    let an = false;
    const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), szene).get;
    Object.defineProperty(g, szene, { get: () => an || proto.call(g), configurable: true });
    const r = { gebaut: false, fehler: [] };
    const say = g.speech.say;
    g.speech.say = (text, voice, o) => {
      if (r.gebaut || voice !== 'adam' || !passt(text)) return say(text, voice, o);
      r.gebaut = true;
      g.later(1, () => (an = true));
      g.later(31, () => (an = false));
      g.later(4, () => {
        if (o.wortlaut && !o.wortlaut()) return void (o.onDrop && o.onDrop());
        if (an) r.fehler.push(`Mini Adam spricht mitten in der Szene (${szene}): „${text}“`);
        o.onStart && o.onStart(Math.max(1.2, text.length / 14));
      });
      return Math.max(1.2, text.length / 14);
    };
    rufe(g);
    for (let s = 0; s < 60 && !r.gebaut; s++) S.step(1);
    S.step(10);
    return r;
  };
  const rufe = {
    'Five Jobs': [(g) => g.fiveRuf(), (t) => t === FIVE_JOBS_TEXT.ruf],
    'Das zählt': [(g) => g.adamRuf(FIVE_JOBS_TEXT.zaehlt), (t) => t === FIVE_JOBS_TEXT.zaehlt],
    'Sync-Code': [(g) => g.syncRuf(), (t) => /^Gebt mir eine \d{4}\.$/.test(t)],
  };
  for (const [name, [rufen, passt]] of Object.entries(rufe)) {
    for (const szene of ['automat', 'charging']) {
      const r = szeneImRuf(szene, 7, rufen, passt);
      ok(r.gebaut, `${name}, ${szene}: Lage nie gebaut`);
      for (const f of r.fehler) ok(false, `${name}: ${f}`);
    }
  }
  // die Klasse: Jeder Satz der Sprachausgabe, dessen onStart in einer Szene abbricht, fragt vorher den Wortlaut – sonst
  // spricht er in der Szene, nur ohne Untertitel und ohne das, was auf ihn folgt
  let geprueft = 0;
  for (const datei of ['game.js', 'parts/stream.js', 'parts/ziel.js', 'parts/ereignisse.js', 'parts/spur-wetter.js', 'parts/spezial.js']) {
    const src = readFileSync(new URL(`../src/game/${datei}`, import.meta.url), 'utf8');
    for (let i = src.indexOf('speech.say('); i >= 0; i = src.indexOf('speech.say(', i + 1)) {
      let tiefe = 0;
      let k = i + 'speech.say'.length;
      for (; k < src.length; k++) {
        if (src[k] === '(') tiefe++;
        else if (src[k] === ')' && --tiefe === 0) break;
      }
      const ruf = src.slice(i, k);
      const onStart = ruf.indexOf('onStart');
      if (onStart < 0) continue;
      // (nur sein eigener Block: onDrop darf nach der Szene fragen, um eine bezahlte Bitte danach noch einmal aufzunehmen)
      let bis = ruf.indexOf('{', onStart);
      for (let offen = 0; bis >= 0 && bis < ruf.length; bis++) {
        if (ruf[bis] === '{') offen++;
        else if (ruf[bis] === '}' && --offen === 0) break;
      }
      const block = ruf.slice(onStart, bis < 0 ? ruf.length : bis);
      const szene = /(this|g)\.automat|!frei\(\)/.test(block) && /return/.test(block);
      if (!szene) continue;
      geprueft++;
      ok(/wortlaut:/.test(ruf), `${datei}:${src.slice(0, i).split('\n').length}: onStart bricht in einer Szene ab, aber der Satz fragt keinen Wortlaut`);
    }
  }
  ok(geprueft >= 3, `Nur ${geprueft} Sätze mit Szenen-Abbruch gefunden (syncRuf, adamRuf, zwischenRuf)`);
  console.log(`  Five Jobs, Das zählt, Sync-Code je mit Automat und Ladestopp; ${geprueft} Sätze mit Szenen-Abbruch im Quelltext geprüft`);
}

// --- 6b. „Gilt das?“ fragt der Chat nur, wenn Mini Adam antworten kann -------------------------------------------------
// (Code-Audit 11 R78-A28, 24.12.2026: Ein Job war mit der Ankunft fertig, die Folge begann, und auf „Gilt das?“ kam kein „Das
// zählt!“. Die Frage und ihre Antwort kommen zusammen oder gar nicht; entfällt beides, ist der Platz nicht verbraucht.)
console.log('6b. „Gilt das?“:');
{
  const LAGEN = {
    frei: () => {},
    'vor dem Halt am Brunnen': (g) => (g.navi.stopping = g.navi.targets[0]),
    Folge: (g) => (g.tv = { place: 0, t: 0 }),
    Automat: (g) => Object.defineProperty(g, 'automat', { get: () => true, configurable: true }),
    Ladestopp: (g) => Object.defineProperty(g, 'charging', { get: () => true, configurable: true }),
    Funkloch: (g) => (g.funkloch = 20),
  };
  for (const [name, lage] of Object.entries(LAGEN)) {
    // (nur die Zeitschaltung des Spiels, ohne Fahrt: Game.later, was nach dem Job geschieht)
    const { S, g } = lauf(6);
    S.step(5);
    const spaeter = [];
    g.later = (d, fn) => spaeter.push([g.t + d, fn]);
    const adamsagt = [];
    g.adamRuf = (text) => adamsagt.push(text);
    g.five.offen = true;
    g.five.zaehlt = 0;
    g.five.rnd = () => 0;
    const vor = S.log.chat.length;
    g.fiveJobDone();
    lage(g);
    for (let i = 0; i < 6 && spaeter.length; i++) spaeter.shift()[1]();
    const fragt = S.log.chat.slice(vor).filter((x) => FIVE_JOBS_TEXT.gilt.includes(x.text)).length;
    const antwort = adamsagt.filter((x) => x === FIVE_JOBS_TEXT.zaehlt).length;
    const soll = name === 'frei' ? 1 : 0;
    ok(fragt === soll && antwort === soll && g.five.zaehlt === soll, `${name}: „Gilt das?“ ${fragt}-mal, „Das zählt!“ ${antwort}-mal, gezählt ${g.five.zaehlt}`);
  }
}

// --- 7. Der Ausruf entfällt: Die Wette öffnet erst mit dem Satz, der Ausruf kommt nach -------------------------------
// (Entscheidung des Eigentümers 19.12.2026, auf Code-Audit 11 R25, Frage 3 – R27-G-Antwort-d: „Die Kanalpunkte-Wette
// öffnet erst mit Mini Adams Satz (in adamRufs onStart). Entfällt der Satz (Szene, Funkloch), ruft fiveRuf ihn nach,
// sobald es wieder ruhig ist, bis er gesprochen ist. Vorher kein ‚🎲 x %‘ am Rand.“ Bis dahin öffnete fiveRuf die Wette
// vor dem Satz: Entfiel er, stand „🎲 35 %“ am Rand, ohne Ausruf, ohne Hinweis, ohne Einsätze im Chat.)
// Gebaut je Fall: Bei FIVE_JOBS.ruf läuft eine Szene (Automat, Laden, 30 s), ein Funkloch (3 s), oder der Satz wartet in
// der Sprachausgabe (wie speech.js pump, Abschnitt 6) und eine Szene beginnt 1 s nach dem Einreihen, oder er verfällt
// dort (stale, onDrop ohne onStart). Geprüft: Bis Mini Adam „Five Jobs!“ zu sprechen beginnt, ist die Wette zu (kein
// Stand mit wette am Rand, kein Hinweis, kein Einsatz, keine Missbilligung); danach spricht er ihn genau einmal, nicht in
// der Szene, und die Wette öffnet mit ihm (Hinweis, Stand am Rand, drei Einsätze nach dem Delay).
console.log('7. Der Ausruf entfällt:');
{
  const fall = (art, seed) => {
    const { S, g } = lauf(seed);
    const r = { fehler: [] };
    const stand = [];
    const jobs = g.ui.jobs;
    g.ui.jobs = (j, st) => (stand.push({ t: g.t, wette: !!(st && st.wette) }), jobs && jobs(j, st));
    let an = false;
    const szene = art === 'automat' || art === 'charging' || art === 'warten' ? (art === 'warten' ? 'automat' : art) : null;
    if (szene) {
      const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), szene).get;
      Object.defineProperty(g, szene, { get: () => an || proto.call(g), configurable: true });
    }
    // (der Satz „Five Jobs!“: wann er zu sprechen beginnt; warten/stale: der erste wartet 4 s in der Sprachausgabe)
    let beginn = null;
    let erster = true;
    const say = g.speech.say;
    g.speech.say = (text, voice, o) => {
      if (voice !== 'adam' || text !== FIVE_JOBS_TEXT.ruf) return say(text, voice, o);
      const d = Math.max(1.2, text.length / 14);
      const sprich = () => {
        if (o.wortlaut && !o.wortlaut()) return void (o.onDrop && o.onDrop());
        if (an) r.fehler.push(`Mini Adam spricht „Five Jobs!“ in der Szene (${fmtT(g.t)})`);
        S.log.say.push({ t: g.t, text, voice });
        if (beginn === null) beginn = g.t;
        o.onStart && o.onStart(d);
      };
      if (erster && (art === 'warten' || art === 'stale')) {
        erster = false;
        if (art === 'warten') {
          g.later(1, () => (an = true));
          g.later(31, () => (an = false));
          g.later(4, sprich);
        } else g.later(SYNC_CODE.stale, () => o.onDrop && o.onDrop());
        return d;
      }
      sprich();
      return d;
    };
    S.step(FIVE_JOBS.ruf - 3);
    if (art === 'automat' || art === 'charging') {
      an = true;
      g.later(33, () => (an = false));
    } else if (art === 'funkloch') g.later(2.5, () => (g.funkloch = 3));
    // bis Mini Adam spricht: Die Wette ist zu
    const missb = () => S.log.toast.filter((x) => x.text === FIVE_JOBS_TEXT.missbilligung).length;
    for (let s = 0; s < 240 && beginn === null; s++) {
      S.step(0.5);
      if (beginn !== null) break;
      if (g.five.offen) {
        r.fehler.push(`die Wette ist offen, ohne dass Mini Adam ausgerufen hat (${fmtT(g.t)})`);
        break;
      }
      if (s === 20) g.fiveMissbilligung();
    }
    if (stand.some((x) => x.wette && (beginn === null || x.t < beginn))) r.fehler.push('„🎲 x %“ am Rand vor dem Ausruf');
    if (S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.wette && (beginn === null || x.t < beginn))) r.fehler.push('Hinweis auf die Kanalpunkte-Wette vor dem Ausruf');
    if (missb()) r.fehler.push('Missbilligung vor dem Ausruf');
    S.step(30);
    const rufe = adam(S, FIVE_JOBS_TEXT.ruf);
    r.beginn = beginn;
    if (rufe.length !== 1) r.fehler.push(`„Five Jobs!“ ${rufe.length}× gesprochen`);
    if (!g.five.offen) r.fehler.push('die Wette ist nach dem Ausruf nicht offen');
    if (!S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.wette && x.t >= beginn)) r.fehler.push('kein Hinweis auf die Kanalpunkte-Wette mit dem Ausruf');
    if (!stand.some((x) => x.wette && x.t >= beginn)) r.fehler.push('kein Stand der Wette am Rand nach dem Ausruf');
    const setzt = S.log.chat.filter((c) => [...FIVE_JOBS_TEXT.gegen, ...FIVE_JOBS_TEXT.fuer].includes(c.text));
    if (setzt.length !== 3 || !setzt.every((c) => beginn !== null && c.t >= beginn + SYNC_CODE.delay[0])) r.fehler.push(`der Chat setzt ${setzt.length}× (vor dem Ausruf oder Delay: ${setzt.filter((c) => !(beginn !== null && c.t >= beginn + SYNC_CODE.delay[0])).length})`);
    return r;
  };
  const fmtT = (t) => `${t.toFixed(1)} s`;
  for (const art of ['automat', 'charging', 'funkloch', 'warten', 'stale']) {
    const r = fall(art, 8);
    for (const f of r.fehler) ok(false, `${art}: ${f}`);
    console.log(`  ${art}: Ausruf bei ${r.beginn === null ? '–' : fmtT(r.beginn)}${r.fehler.length ? ', ' + r.fehler[0] : ', gut'}`);
  }
}

// --- 8. „Ohne Berührung“ heißt ohne Rempler ---------------------------------------------------------------------------
// (Code-Audit 11 R46-W1, 20.12.2026: Die Baustelle zählte nur die Baken. Wer in der Gasse einem Wagen auffuhr, bekam die
// Missbilligung für den Rempler und gleich danach „🚧 Baustelle ohne Kratzer!“, das Lob des Studios und den Job „Eine
// Baustelle ohne Berührung“.) Die Klasse: Was „ohne Berührung“ oder „ohne Kratzer“ verspricht – die Baustelle (Job und
// Feier) und die Spontan-Wette „sauber“ –, gilt nach einem echten Rempler (Game.onCrash) nicht. Gegenprobe ohne Rempler.
console.log('8. Ohne Berührung:');
{
  const crash = { car: { oncoming: false }, headOn: false, closing: 4 };
  const baustelle = (seed, rempeln) => {
    const S = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
    const g = S.game;
    for (let i = 0; i < 24000 && !(g.bau.zone && g.bau.zone.entered); i++) S.step(0.25);
    const Z = g.bau.zone;
    if (!Z) return null;
    const job = { ...AKTIV_JOBS.find((j) => j.id === 'baustelle'), done: false, failed: false, progress: 0, pledger: 'Prüfer', pledge: 5 };
    g.jobs[0] = job;
    const t0 = g.t;
    if (rempeln) {
      S.step(2);
      const collide = g.player.collide;
      g.player.collide = () => true;
      g.onCrash(crash);
      g.player.collide = collide;
    }
    for (let i = 0; i < 600 && !Z.done; i++) S.step(0.25);
    S.step(2);
    const feier = S.log.toast.some((x) => x.t >= t0 && /Sauber durch die Baustelle/.test(x.text));
    return { done: Z.done, clean: g.bau.stats.clean, job: job.done, feier, t: t0 };
  };
  for (const seed of [11, 12]) {
    const mit = baustelle(seed, true);
    ok(mit && mit.done, `Keim ${seed}: keine Baustelle durchfahren`);
    if (mit) ok(!mit.clean && !mit.job && !mit.feier, `Keim ${seed}: Rempler in der Gasse bei ${mit.t.toFixed(0)} s – trotzdem sauber (clean ${mit.clean}, Job ${mit.job}, „ohne Kratzer“ ${mit.feier})`);
    const ohne = baustelle(seed, false);
    if (ohne) ok(ohne.clean === 1 && ohne.job && ohne.feier, `Keim ${seed}, Gegenprobe ohne Rempler: clean ${ohne.clean}, Job ${ohne.job}, „ohne Kratzer“ ${ohne.feier}`);
  }
  // die Spontan-Wette „Ohne Kratzer“ (wetten.js sauber) verliert mit dem Rempler
  const { S, g } = lauf(9);
  S.step(60);
  const W = g.wetten;
  W.offer = { kind: 'sauber', w: WETTEN.sauber.make(g, () => 0), name: 'Prüfer', text: 'Eine Minute ohne Kratzer', until: g.t + 12 };
  hupeFrei(g);
  ok(W.horn(), 'Die Spontan-Wette „sauber“ ließ sich nicht annehmen');
  const collide = g.player.collide;
  g.player.collide = () => true;
  g.onCrash(crash);
  g.player.collide = collide;
  S.step(1);
  ok(W.stats.lost === 1 && W.stats.won === 0, `Spontan-Wette „sauber“ nach dem Rempler: gewonnen ${W.stats.won}, verloren ${W.stats.lost}`);
  // Eine Wette gilt ab der Hupe. Was zwischen Angebot und Hupe war, zählt nicht. (30.12.2026: Die Zählerstände stammten
  // vom Angebot, bis zu zwölf Sekunden davor: Ein Kratzer dazwischen verlor „ohne Kratzer“ im Bild nach dem Hupen, zwei
  // knappe Manöver gewannen „2× haarscharf“ sofort)
  for (const [kind, davor, danach, soll] of [
    ['sauber', (h) => h.player.damage.scrape('right'), null, 'offen'],
    ['sauber', null, (h) => h.player.damage.scrape('right'), 'verloren'],
    ['haarscharf', (h) => (h.stats.nearMisses += 2), null, 'offen'],
    ['haarscharf', null, (h) => (h.stats.nearMisses += 2), 'gewonnen'],
  ]) {
    const L = lauf(9);
    L.S.step(60);
    const Q = L.g.wetten;
    Q.offer = { kind, w: WETTEN[kind].make(L.g, () => 0), name: 'Prüfer', text: `Wette ${kind}`, until: L.g.t + 12 };
    davor?.(L.g);
    hupeFrei(L.g);
    ok(Q.horn(), `Die Spontan-Wette „${kind}“ ließ sich nicht annehmen`);
    danach?.(L.g);
    L.S.step(0.2);
    const ist = Q.stats.won ? 'gewonnen' : Q.stats.lost ? 'verloren' : 'offen';
    ok(ist === soll, `Spontan-Wette „${kind}“, das Ereignis kam ${davor ? 'vor' : 'nach'} der Hupe: ${ist} statt ${soll}`);
  }
  console.log('  Baustelle mit und ohne Rempler (Keime 11, 12), Spontan-Wetten mit Rempler, Kratzer und Haarscharf vor und nach der Hupe');
}

// --- 9. Der letzte Job in einer Szene: Mini Adams Dank kommt danach ---------------------------------------------------
// (Code-Audit 11 R46-W2, 20.12.2026: Der Dank an die Kanalpunkte kam 4 s nach der Feier über adamRuf, das in einer
// Szene schweigt. Der letzte Job wird oft in einer fertig – mit der Ankunft am Brunnen beginnt die Folge (Feier 3,6 s
// später, Dank nach 7,6 s), die Folge unterwegs, eine Ziehung am Kaugummiautomaten: Der Dank entfiel jedes Mal.) Wie der
// Ausruf (Abschnitt 7) kommt er nach, sobald es ruhig ist – genau einmal, nie in der Szene.
console.log('9. Der letzte Job in einer Szene:');
{
  for (const szene of ['automat', 'charging', 'ankunft']) {
    const { S, g } = lauf(4);
    // (der letzte bleibt offen, bis seine Szene da ist: Hieß er „Tausend Zuschauer“, war er nach einer Minute von selbst
    // geschafft. Der Dank kam dann schon vor der Szene, und Automat und Laden prüften nichts, ohne rot zu werden.
    // Rüttel-Probe, 22.12.2026, Verschiebung 19)
    const [letzter, ...rest] = g.jobs;
    letzter.wert = () => 0;
    S.step(200);
    for (const j of rest) j.wert = () => j.goal;
    S.step(30);
    ok(!letzter.done && rest.every((j) => j.done), `${szene}: Lage nicht gebaut (fertig: ${g.jobs.map((j) => j.done).join(', ')})`);
    let an = false;
    let inSzene = 0;
    const say = g.speech.say;
    g.speech.say = (text, voice, o) => {
      if (voice === 'adam' && text === FIVE_JOBS_TEXT.geschafft) {
        const start = o && o.onStart;
        o = { ...o, onStart: (d) => (g.tv || g.charging || g.automat ? inSzene++ : 0, start && start(d)) };
      }
      return say(text, voice, o);
    };
    let ende = null;
    if (szene === 'ankunft') {
      const base = g.stats.naviReached;
      letzter.stat = 'naviReached';
      letzter.wert = (gg) => gg.stats.naviReached - base;
      // (schon die nächste Ankunft: Von dem Job, der hier vorher stand, blieb sein Ziel stehen, und so viele Ankünfte
      // schaffte der Stream nicht immer in 30 Minuten. Rüttel-Probe, 22.12.2026, Verschiebung 9)
      letzter.goal = 1;
      for (let s = 0; s < 1800 && !letzter.done; s++) S.step(1);
      ok(letzter.done && !!g.tv, `${szene}: der letzte Job kam nicht mit der Folge (done ${letzter.done}, Folge ${!!g.tv})`);
    } else {
      const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), szene).get;
      Object.defineProperty(g, szene, { get: () => an || proto.call(g), configurable: true });
      an = true;
      letzter.wert = () => letzter.goal;
      g.later(30, () => (an = false));
      S.step(1);
    }
    const t0 = g.t;
    for (let s = 0; s < 300 && ende === null; s++) {
      S.step(0.5);
      if (!g.tv && !g.charging && !g.automat) ende = g.t;
    }
    S.step(90);
    const dank = adam(S, FIVE_JOBS_TEXT.geschafft);
    ok(g.jobs.every((j) => j.done) && S.log.toast.some((x) => x.text === FIVE_JOBS_TEXT.jaGewinnt), `${szene}: nicht alle fünf oder kein „Ja gewinnt“`);
    ok(dank.length === 1, `${szene}: Mini Adam dankt ${dank.length}× für die Kanalpunkte (letzter Job bei ${t0.toFixed(0)} s, Szene bis ${ende && ende.toFixed(0)} s)`);
    ok(dank.every((d) => d.t >= t0), `${szene}: Dank bei ${dank.map((d) => d.t.toFixed(0) + ' s').join(', ')}, vor dem letzten Job bei ${t0.toFixed(0)} s`);
    ok(!inSzene, `${szene}: Dank in der Szene`);
    console.log(`  ${szene}: letzter Job bei ${t0.toFixed(0)} s, Szene bis ${ende && ende.toFixed(0)} s, Dank ${dank.map((d) => d.t.toFixed(0) + ' s').join(', ') || '–'}`);
  }
}

// --- 10. Das Sprachstudio liest die fünf Jobs vor -----------------------------------------------------------------------
// (der Eigentümer, 23.12.2026: „"You had 5 jobs" wird leider auch nicht wirklich per Sprache erklärt. Es wäre schön, wenn das
// Sprachstudio die 5 Jobs der aktuellen Fahrt vorliest.“ Bis dahin standen sie nur in der Liste am Rand, die das Handy nicht
// zeigt.) Das echte Spiel mit der echten Warteschlange und hörbaren Stimmen auf der Spielzeit (lib/stimme.mjs).
console.log('10. Vorlesen:');
{
  const T = FIVE_JOBS_TEXT;
  // jeder Job lässt sich vorlesen: ein kurzer Satz ohne Zeichen, über die eine Stimme stolpert (km/h, 3×, 1.000), und er
  // verlangt dasselbe wie die Zeile in der Liste
  const ZAHL = { 3: 'dreimal', 8: 'acht', '1.000': 'tausend' };
  // (gezählt wird nur, solange etwas fällt. „Im Schnee fahren“ klang auch nach einer verschneiten Landschaft unter blauem Himmel. #680)
  const wetter = JOB_TEMPLATES.find((j) => j.stat === 'rainDistance');
  for (const t of [wetter.text, wetter.sag, wetter.wenn]) ok(/Regen/.test(t) && !/Schnee(?!fall)/.test(t), `Job zum Wetter: „${t}“ klingt nach liegendem Schnee`);
  for (const j of [...AKTIV_JOBS, ...JOB_TEMPLATES]) {
    ok(/^[A-ZÄÖÜ][\p{L}\d, -]+\.$/u.test(j.sag || '') && j.sag.length <= 62, `${j.id}: „${j.sag}“ lässt sich nicht gut vorlesen`);
    ok((j.text.match(/[\p{L}-]{5,}|\d{3}/gu) || []).some((w) => (j.sag || '').includes(w)), `${j.id}: vorgelesen „${j.sag}“, in der Liste „${j.text}“`);
    for (const n of j.text.match(/\d[\d.]*/g) || []) ok((j.sag || '').includes(ZAHL[n] || n), `${j.id}: „${j.sag}“ nennt die ${n} aus „${j.text}“ nicht`);
  }

  /**
   * Ein Stream (Keim seed) bis zur Sekunde bis, oder bis fertig(gesagt). vorher(g): vor dem ersten Bild · jeBild(g, gesagt):
   * nach jedem Bild · stimme: Optionen von mitStimme. Ergebnis: { g, gesagt, rand (Untertitel des Studios [{ t, text }]),
   * fertigAb (wann Job i geschafft war) }.
   */
  const stream = (seed, { bis = 130, fertig = null, vorher = null, jeBild = null, stimme = {} } = {}) => mitStimme(({ spricht, takt }) => {
    const { S, g } = lauf(seed);
    const gesagt = spricht(g);
    const rand = [];
    const { studio } = g.ui;
    g.ui.studio = (text, ...rest) => (rand.push({ t: g.t, text }), studio(text, ...rest));
    const fertigAb = g.jobs.map(() => Infinity);
    vorher?.(g);
    while (g.t < bis && !g.over && !fertig?.(gesagt)) {
      S.step(S.DT);
      takt();
      g.jobs.forEach((j, i) => j.done && fertigAb[i] === Infinity && (fertigAb[i] = g.t));
      jeBild?.(g, gesagt);
    }
    // (der Stream ist vorbei: Kommt danach noch etwas?)
    for (let i = 0; g.over && i < 200; i++) {
      S.step(S.DT);
      takt();
    }
    return { g, gesagt, rand, fertigAb };
  }, stimme);
  const studio = (s) => s.voice.startsWith('sprachstudio');
  /** Welcher Satz der Liste ist das: 0 der Kopf, 1 bis 5 die Jobs, 6 die Spende, sonst −1? */
  const welcher = (g, text) => (text === T.kopf ? 0 : text === T.lohn ? 6 : g.jobs.findIndex((j, i) => text.startsWith(`Job ${i + 1}: ${j.sag}`)) + 1 || -1);

  /**
   * Antwortet der Satz auf etwas, das gerade geschieht? OMI, eine Szene, ein „Alter!“ (auch „Alter. 100,00 € von …“), Mini
   * Adam selbst (der Sync-Code nach einem Funkloch, ein gekaufter Ruf durchs Megafon), der Boden, der gleich Lava ist.
   */
  const antwort = (s) => ['board', 'adam', 'schoennbrun'].includes(s.voice) || s.szene || /\bAlter[!.]|Lava/.test(s.text);

  /** Die Liste ist einmal ganz zu hören, der Reihe nach. laenger: so viele Sekunden war dazwischen eine Szene. */
  const pruefe = (E, wo, laenger = 0) => {
    const { g, gesagt, rand, fertigAb } = E;
    const L = gesagt.filter((s) => studio(s) && welcher(g, s.text) >= 0);
    const ganz = L.filter((s) => s.ganz);
    ok(ganz.map((s) => welcher(g, s.text)).join('') === '0123456', `${wo}: ganz vorgelesen wurden ${ganz.map((s) => s.text).join(' | ') || 'keine Jobs'}`);
    if (ganz.length < 7) return null;
    // … und was abgebrochen wurde, gleich als Nächstes noch einmal
    for (const s of L) if (!s.ganz) ok(welcher(g, L[L.indexOf(s) + 1]?.text || '') === welcher(g, s.text), `${wo}: „${s.text}“ wurde abgebrochen und kommt nicht wieder`);
    // „Schon geschafft!“ sagt es genau bei denen, die es dann schon sind
    for (const s of ganz.slice(1, 6)) {
      const i = welcher(g, s.text) - 1;
      ok(s.text === jobSatz({ ...g.jobs[i], done: fertigAb[i] < s.von }, i), `${wo}: „${s.text}“ bei ${s.von.toFixed(1)} s, geschafft ab ${fertigAb[i].toFixed(1)} s`);
    }
    // davor der Ausruf, danach Mini Adams Antwort, je einmal
    const ruf = gesagt.filter((s) => s.voice === 'adam' && s.text === T.ruf && s.ganz);
    const los = gesagt.filter((s) => s.voice === 'adam' && T.los.includes(s.text) && s.ganz);
    ok(ruf.length === 1 && ruf[0].bis <= L[0].von, `${wo}: Ausruf ${ruf.length}×, bis ${ruf[0]?.bis.toFixed(1)} s, die Liste ab ${L[0].von.toFixed(1)} s`);
    ok(los.length === 1 && los[0].von >= ganz[6].bis, `${wo}: Mini Adams Antwort ${los.length}×`);
    if (ruf.length !== 1 || los.length !== 1) return null;
    // dazwischen spricht nur, wer auf etwas antwortet – keine Sprachdurchsage vom Stapel und kein anderer Satz des Studios
    const drin = gesagt.filter((s) => s.von >= ruf[0].von && s.von <= los[0].von);
    const fremd = drin.filter((s) => !L.includes(s) && s.text !== T.weiter && !antwort(s));
    ok(!fremd.length, `${wo}: zwischen den Jobs spricht noch: ${fremd.map((s) => `${s.voice} „${s.text}“`).join(' | ')}`);
    // beide Stimmen des Studios, und jeder Satz steht am Rand, sobald er beginnt
    ok(new Set(ganz.map((s) => s.voice)).size === 2, `${wo}: nur eine Stimme`);
    ok(ganz.every((s) => rand.some((r) => r.text === s.text && Math.abs(r.t - s.von) < 0.06)), `${wo}: ein Job ohne Untertitel`);
    // es geht zügig: kaum Stille, nach einer langen Pause mit „Weiter mit den fünf Jobs.“ (in 2.600 Streams höchstens 3,3 s; die
    // Grenze liegt deutlich darüber: Nach „Eskalation seitens Spenden … Alter!“ waren es 2,6 s statt der erlaubten 2,5)
    const still = drin.slice(1).map((s, i) => ({ d: s.von - (drin[i].bis ?? s.von), davor: drin[i] })).filter((x) => x.d > 4.5);
    ok(still.length <= (laenger ? 1 : 0) && still.every((x) => x.d < laenger + 4.5), `${wo}: ${still.map((x) => `${x.d.toFixed(1)} s Stille nach „${x.davor.text}“`).join(', ')}`);
    for (let i = 1; i < L.length; i++) {
      const weiter = drin.find((s) => s.text === T.weiter && s.von > L[i - 1].von && s.von < L[i].von);
      const pause = (weiter || L[i]).von - L[i - 1].bis;
      ok(weiter ? pause > LISTE.neu - 1 : pause < LISTE.neu + 1, `${wo}: ${pause.toFixed(1)} s nach „${L[i - 1].text}“ ${weiter ? 'schon' : 'nicht'} „${T.weiter}“`);
    }
    const dauer = los[0].bis - ruf[0].von;
    ok(dauer < 75 + laenger, `${wo}: Ausruf bis Antwort ${dauer.toFixed(0)} s`);
    return dauer;
  };

  const dauer = [];
  for (const seed of [1, 2, 3, 4, 5, 6]) dauer.push(pruefe(stream(seed, seed === 1 ? { bis: 600 } : {}), `Keim ${seed}`));
  // zwei sind schon geschafft, bevor die Liste kommt
  pruefe(stream(7, { vorher: (g) => [1, 4].forEach((i) => (g.jobs[i].wert = () => g.jobs[i].goal)) }), 'zwei schon geschafft');

  // etwas kommt dazwischen, mitten im zweiten Job oder in der Pause nach dem dritten: Kaugummiautomat und Laden (sek Sekunden),
  // ein Funkloch, eine Folge BrunnenTV (sie bricht den Satz ab). Und jedes Mal hat gleich nach dem Ausruf jemand eine
  // Sprachdurchsage gekauft: Sie wartet, bis die Liste durch ist, auch wenn es nach einer Szene lange genug für sie still war
  // (Rüttel-Probe mit den Verschiebungen 6 und 7, 23.12.2026), und kommt danach
  const stoerung = {
    automat: [25, (g, sek) => szene(g, 'automat', sek)],
    laden: [25, (g, sek) => szene(g, 'charging', sek)],
    funkloch: [3, (g, sek) => (g.funkloch = sek)],
    folge: [25, (g, sek) => (g.speech.episode(true), g.later(sek, () => g.speech.episode(false)))],
    durchsage: [0, () => {}],
  };
  const szene = (g, name, sek) => {
    const proto = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g), name).get;
    const bis = g.t + sek;
    Object.defineProperty(g, name, { get: () => g.t < bis || proto.call(g), configurable: true });
  };
  let gestoert = 0;
  for (const [name, [sek, tu]] of Object.entries(stoerung)) {
    for (const [wann, dran] of [['mitten in Job 2', (g, s) => s.bis === null && welcher(g, s.text) === 2 && g.t > s.von + 0.8], ['nach Job 3', (g, s) => s.bis !== null && welcher(g, s.text) === 3]]) {
      let an = false;
      let gekauft = 0;
      // (ohne Szene fährt der Stream weiter, bis sie zu hören war: Redet danach erst jemand anders, dauert das auch einmal 50 s)
      const ohne = name === 'durchsage';
      const E = stream(8, {
        bis: ohne ? 600 : 170,
        fertig: ohne ? (gesagt) => [(s) => s.ds && s.von > gekauft, (s) => T.los.includes(s.text)].every((f) => gesagt.some((s) => f(s) && s.bis !== null)) : null,
        jeBild: (g, gesagt) => {
          const s = gesagt.at(-1);
          if (!gekauft && gesagt.some((x) => x.text === T.ruf)) {
            g.T.durchsage = 0;
            if (g.ds.pending) gekauft = g.t;
          }
          if (an || !s || !dran(g, s)) return;
          an = true;
          gestoert++;
          // (weder eine Stimmungsansage noch ein Lob fürs Manöver steht an: Auch ihnen ließe die Durchsage den Vortritt)
          g.studio.due = sek + 90;
          Object.defineProperty(g.studio, 'cheer', { get: () => null, set() {} });
          tu(g, sek);
        },
      });
      const wo = `${name} ${wann}`;
      pruefe(E, wo, sek);
      if (!ohne) continue;
      const los = E.gesagt.find((s) => T.los.includes(s.text));
      // (erkannt daran, dass sie eine Sprachdurchsage ist, nicht am Wortlaut: „Danke an HandkäsHorst! Da sagt sogar das
      // Sprachstudio: Alter!“ galt als Antwort auf etwas Geschehenes, und erst die nächste zählte; Verschiebung 307)
      const D = E.gesagt.find((s) => s.von > gekauft && s.ds);
      ok(gekauft && los && D && D.von > los.bis, `${wo}: gekauft bei ${gekauft.toFixed(0)} s, Mini Adams Antwort bis ${los?.bis.toFixed(0)} s, die Durchsage bei ${D?.von.toFixed(0)} s`);
    }
  }
  ok(gestoert === 10, `nur ${gestoert} von 10 Störungen gebaut`);

  // hinfällig: Alle fünf sind geschafft, oder der Stream endet, während das Studio noch vorliest – dann hört es damit auf, und
  // Mini Adam sagt nicht mehr, dass es losgeht
  for (const [name, tu] of [['alle fünf geschafft', (g) => g.jobs.forEach((j) => (j.wert = () => j.goal))], ['Stream beendet', (g) => g.end('quit')]]) {
    let ab = null;
    const { g, gesagt } = stream(9, { jeBild: (g, gesagt) => ab === null && welcher(g, gesagt.at(-1)?.text || '') === 2 && ((ab = g.t), tu(g)) });
    const danach = gesagt.filter((s) => ab !== null && s.von > ab + 1 && ((studio(s) && welcher(g, s.text) >= 0) || T.los.includes(s.text) || s.text === T.weiter));
    ok(ab !== null && !danach.length, `${name}: danach noch ${danach.map((s) => `„${s.text}“`).join(' | ')}`);
    ok(!g.studio.liste?.gilt(), `${name}: Das Studio will noch vorlesen`);
  }

  // ohne hörbare Stimme stehen dieselben Sätze der Reihe nach am Rand, so lange, wie man sie liest
  for (const [wo, opts] of [['ohne deutsche Stimme', { stimme: { stumm: true } }], ['Sprachausgabe aus', { vorher: (g) => (g.speech.enabled = false) }]]) {
    const { g, rand } = stream(2, opts);
    const L = rand.filter((r) => welcher(g, r.text) >= 0);
    ok(L.map((r) => welcher(g, r.text)).join('') === '0123456', `${wo}: am Rand ${L.map((r) => r.text).join(' | ') || 'keine Jobs'}`);
    for (let i = 1; i < L.length; i++) ok(L[i].t - L[i - 1].t > 1.5, `${wo}: „${L[i - 1].text}“ steht nur ${(L[i].t - L[i - 1].t).toFixed(1)} s`);
  }
  console.log(`  Ausruf, fünf Jobs und Antwort in ${Math.min(...dauer).toFixed(0)} bis ${Math.max(...dauer).toFixed(0)} s; ${gestoert} Störungen, 2 Abbrüche, 2 Geräte ohne Stimme`);
}

console.log(fails ? `fivejobs-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `fivejobs-test: alle ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
