// Prüfstand „Der Boden ist Lava“ (Besitzer, 08.12.2026, Idee 5 aus dem Wissensarchiv): Ein Zuschauer kauft die
// Sprachdurchsage „Achtung, der Boden ist Lava in zehn, neun, acht …“, wenn eine Brücke voraus liegt; am Rand läuft der
// Countdown (Zeile der Spontan-Wette), bei null muss Mini Adam auf der Brücke sein. Geschafft: Jubel und ein Bonus des
// Käufers; sonst „Lava!“. Nie in einer Szene, nie neben einer Wette, die Durchsage hält die Regeln der anderen ein.
// Und sie wird zu Ende geführt (der Eigentümer, 24.12.2026: „Es kommt die Ansage "Der Boden ist Lava", es wird nicht ganz
// heruntergezählt, aber eine Auflösung gibt es nicht“): gezählt bis null, am Rand im Takt der Stimme, danach immer eine
// gesprochene Auflösung, bevor jemand anderes spricht.
// node tools/lava-test.mjs
import { readFileSync } from 'node:fs';
import { LAVA, LAVA_TEXTE } from '../src/game/lava.js';
import { DURCHSAGEN, VOICES } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { mitStimme } from './lib/stimme.mjs';
import { J } from '../src/game/trip.js';
import { makeStream, DRIVERS } from './stream-sim.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= 25) console.log('  FEHLER: ' + msg);
  }
};

// --- Texte und Quellen ------------------------------------------------------------------------------------------------
const gezaehlt = LAVA_TEXTE.durchsage.toLowerCase().match(/\p{L}+/gu).join(' ');
ok(gezaehlt === 'achtung der boden ist lava in zehn neun acht sieben sechs fünf vier drei zwei eins null', `Durchsage nicht im echten Wortlaut (Magdeburg 03.05.2018) oder nicht bis null gezählt: ${gezaehlt}`);
ok(LAVA_TEXTE.durchsage.split('!').length - 1 === 11, 'Durchsage: nicht jede Zahl endet mit einem Ausrufezeichen (daran zählt die Zeile am Rand mit)');
ok(!/[0-9€]/.test(LAVA_TEXTE.durchsage) && LAVA_TEXTE.durchsage.length <= 100, 'Durchsage mit Ziffern oder zu lang');
for (const t of [...LAVA_TEXTE.gerettet, ...LAVA_TEXTE.verloren]) ok(!/[0-9€]/.test(t) && t.length <= 60, `Auflösung mit Ziffern oder zu lang: „${t}“`);
ok(!DURCHSAGEN.some((d) => d.text === LAVA_TEXTE.durchsage), 'Lava-Durchsage steht auch im Stapel');
ok(['kassandra', 'weronika', 'karla', 'william', 'kevin'].includes(LAVA.voice), `Lava mit Stimme ${LAVA.voice}`);
ok(LAVA.T === 10, 'Countdown nicht zehn Sekunden wie in der Durchsage');
const src = readFileSync(new URL('../src/game/lava.js', import.meta.url), 'utf8');
for (const u of ['https://youtu.be/u8sHNWmPoNY?t=11786', 'https://youtu.be/iFPh4Q1aXaY?t=6913', 'https://youtu.be/CcC1Kzms8r4?t=4820', 'https://youtu.be/w3pM--t_NQc?t=261']) ok(src.includes(u), `Quelle ${u} fehlt`);

// Hanau bei Saat 12, Rüttel 2 (#487). OMI sagt bei 985 m abfahren. Bei 775 m würde der Countdown
// beginnen. Ein Gebot bei 762 m dreht die Route. Nach null und Auflösung bleibt kein Platz für die Korrektur.
{
  const { game: g } = makeStream({ seed: 12 });
  const tr = g.world.trip();
  const L = g.lava;
  let bereit;
  let bruecke = 20;
  L.nextBridge = () => bruecke;
  L.reachable = () => true;
  L.quiet = () => true;
  g.navi.driveSecs = () => 180;
  g.extraDurchsage = (text, stimme, name, opt) => { bereit = opt.ready; };
  g.t = 1000;
  L.update();
  bruecke = L.T;
  const fork = {};
  const nx = { fork, kind: 'ausfahrt', plan: 'exit', dist: 775 };
  tr.nextExit = () => nx;
  g.exitSaid = fork;
  g.exitSaidPlan = 'exit';
  ok(!bereit(), 'Lava blockiert OMIs mögliche Richtigstellung vor Hanau');
  nx.dist = J.lock;
  ok(!bereit(), 'An der Grenze darf ein Gebot die Route noch ändern');
  nx.dist--;
  ok(bereit(), 'Ist die Ansage verbindlich, darf William zählen');
  nx.plan = 'stay';
  ok(!bereit(), 'Die nötige Richtigstellung hat Vorrang, auch wenn der Plan schon feststeht');
  g.exitSaidPlan = 'stay';
  ok(bereit(), 'Nach der Richtigstellung darf William zählen');
  nx.dist = 775;
  nx.fork = {};
  ok(bereit(), 'Eine vergangene Gabelung blockiert den Countdown');
  // (Code-Audit 11, R84-A203, 1.1.2027) Fiele der Countdown in die Ansage der Ausfahrt, kauft ihn niemand: Er begänne nie,
  // und das Sprachstudio schwiege so lange. Die Brücke kommt in 20 s, bei 40 m/s beginnt er in 400 m.
  bruecke = 20;
  g.player.speed = 40;
  const lagen = [[1460, 'ausfahrt', true], [1400, 'ausfahrt', false], [1000, 'kreuz', false], [890, 'ausfahrt', true], [1000, 'ende', true], [0, '', true]];
  for (const [dist, kind, kauft] of lagen) {
    bereit = null;
    L.waiting = false;
    L.next = 0;
    tr.nextExit = () => (kind ? { fork: {}, kind, plan: 'stay', dist } : null);
    L.update();
    ok(!!bereit === kauft, `Lava ${kauft ? 'nicht gekauft' : 'umsonst gekauft'}: ${kind || 'keine Gabelung'} in ${dist} m, der Countdown begänne ${dist - 400} m davor`);
  }
  // Eine langsame Stimme zählt 17 s, die Brücke kommt schon in 14: Der Countdown begänne sofort. (Codex, 1.1.2027: Gerechnet
  // wurde mit „87 m früher“, und 983 m vor der Ausfahrt war die Durchsage umsonst gekauft.)
  L.T = 17;
  bruecke = 14.1;
  g.player.speed = 30;
  for (const [dist, kauft] of [[1100, true], [983, false], [520, false], [490, true]]) {
    bereit = null;
    L.waiting = false;
    L.next = 0;
    tr.nextExit = () => ({ fork: {}, kind: 'ausfahrt', plan: 'exit', dist });
    L.update();
    ok(!!bereit === kauft, `Lava ${kauft ? 'nicht gekauft' : 'umsonst gekauft'}: lange Stimme, der Countdown begänne sofort, ${dist} m vor der Ausfahrt`);
  }
}

// --- Im simulierten Stream ------------------------------------------------------------------------------------------
// Acht Streams: Ob eine gewollte Durchsage ihre Brücke erwischt, hängt an der Strecke (OMI und die Navi-Ansagen sprechen
// in ihre Lücke, ein Funkloch beendet sie); im Mittel gelingen neun von zehn, auf ungünstigen Strecken sieben. Die Probe
// verlangt fünf von zehn: So fällt auf, wenn Lava kaum noch zu hören ist, aber kein Zufall kippt sie. Bis zur CI-Prüfung
// vom 08.12.2026 (Befund 1) verlangten vier Streams sechs von zehn und kippten bei jeder dritten bis vierten unbeteiligten
// Änderung am Zufall. Bis 1.1.2027 verlangte sie drei, und mit neuen Straßen gelangen einmal nur sechs von 23: Die
// Brücken lagen gerade dort, wo OMI die Ausfahrt ansagt (R84-A203, oben).
const STREAMS = [1, 2, 3, 4, 5, 6, 7, 8];
const sum = { bought: 0, started: 0, won: 0, lost: 0 };
for (const seed of STREAMS) {
  const sim = makeStream({ driver: DRIVERS.mittel, seed, endless: true });
  const g = sim.game;
  const rows = [];
  const wette = g.ui.wette.bind(g.ui);
  g.ui.wette = (row) => (rows.push({ t: g.t, row: row && { ...row }, tv: !!g.tv }), wette(row));
  const spenden = [];
  const donate = g.donate.bind(g);
  g.donate = (name, v, what, o) => (spenden.push({ t: g.t, name, v, what, label: o && o.label }), donate(name, v, what, o));
  for (let t = 0; t < 3000; t += 0.5) sim.step(0.5);
  // Saat 8, Verschiebung 9: Bei 2997,53 s begann die letzte Durchsage. Nach 2,47 s
  // steht wegen der Einleitung noch die Zehn. Die laufende Runde ganz prüfen.
  if (g.lava.on) sim.step(LAVA.T + 1);
  const L = g.lava;
  for (const k in sum) sum[k] += L.stats[k];
  const said = sim.log.say.filter((x) => x.text === LAVA_TEXTE.durchsage);
  ok(said.length === L.stats.started, `Saat ${seed}: ${said.length} Durchsagen, ${L.stats.started} Countdowns`);
  ok(L.stats.won + L.stats.lost <= L.stats.started && L.stats.started - L.stats.won - L.stats.lost <= 1, `Saat ${seed}: Countdowns ohne Ergebnis`);
  // (bezahlt wird nur, was zu hören ist: Kommt die Brücke nicht rechtzeitig in Reichweite, entfällt der Kauf)
  const paid = spenden.filter((d) => d.what === 'Sprachdurchsage' && said.some((x) => Math.abs(x.t - d.t) < 0.01));
  ok(paid.length === said.length, `Saat ${seed}: ${paid.length} bezahlte Lava-Durchsagen, ${said.length} gesprochen`);
  // (der Bonus kommt gut eine Sekunde nach dem Erfolg, in den letzten Sekunden der Probe also nicht mehr)
  const wins = sim.log.toast.filter((x) => x.key === 'lava' && x.text.startsWith('🌉 Keine Lava!'));
  const bezahlt = wins.filter((w) => w.t + 3 <= g.t);
  const bonus = spenden.filter((d) => d.label === 'Aktionen' && d.what === '');
  ok(bonus.length >= bezahlt.length && bonus.filter((d) => d.v >= LAVA.bonus[0] && d.v <= LAVA.bonus[1]).length >= bezahlt.length, `Saat ${seed}: Bonus fehlt`);
  for (const x of said) {
    ok(x.voice === LAVA.voice, `Saat ${seed}: Lava mit Stimme ${x.voice}`);
    ok(!x.at.tv && !x.at.charging, `Saat ${seed}: Lava in einer Szene`);
    ok(x.at.kmh >= LAVA.kmh - 5, `Saat ${seed}: Lava bei ${x.at.kmh} km/h`);
    const r = rows.filter((y) => y.t >= x.t - 0.01 && y.t <= x.t + LAVA.T + 1 && y.row && y.row.text === LAVA_TEXTE.zeile);
    ok(r.length >= 5 && r[0].row.left === LAVA.T && r.every((y, i) => i === 0 || y.row.left < r[i - 1].row.left), `Saat ${seed}: Countdown am Rand fehlt oder springt`);
  }
  // der Käufer zahlt die Durchsage, bei Erfolg den Bonus
  ok(wins.length === L.stats.won, `Saat ${seed}: ${wins.length} Erfolgsmeldungen, ${L.stats.won} geschafft`);
  ok(sim.log.toast.filter((x) => x.key === 'lava' && x.text.startsWith('🌋 Lava!')).length === L.stats.lost, `Saat ${seed}: Lava-Meldungen passen nicht`);
  for (const w of bezahlt) ok(sim.log.chat.some((c) => c.t >= w.t && c.t <= w.t + 3 && /auf der Brücke, als die Lava kam/.test(c.text)), `Saat ${seed}: Bonus nach dem Erfolg fehlt im Chat`);
  ok(rows.filter((y) => y.row && y.row.text === LAVA_TEXTE.zeile).every((y) => !y.tv), `Saat ${seed}: Lava-Zeile in BrunnenTV`);
  // zu jedem Ergebnis genau eine gesprochene Auflösung, die dazu passt
  const laut = (liste, voice) => sim.log.say.filter((x) => liste.includes(x.text) && x.voice === voice).length;
  ok(laut(LAVA_TEXTE.gerettet, 'adam') === L.stats.won, `Saat ${seed}: ${laut(LAVA_TEXTE.gerettet, 'adam')} gesprochene Rettungen, ${L.stats.won} geschafft`);
  ok(laut(LAVA_TEXTE.verloren, LAVA.voice) === L.stats.lost, `Saat ${seed}: ${laut(LAVA_TEXTE.verloren, LAVA.voice)} Mal „Ihr habt verloren!“, ${L.stats.lost} verloren`);
}
ok(sum.started >= 5 && sum.started >= sum.bought * 0.5, `nur ${sum.started} Lava-Countdowns (${sum.bought} gewollt) in ${STREAMS.length} Streams zu 50 min`);
ok(sum.won >= 3, `nur ${sum.won} geschafft`);
console.log(`  ${sum.bought} gewollt, ${sum.started} gekauft und gesprochen, ${sum.won} geschafft, ${sum.lost} Lava in ${STREAMS.length} Streams zu 50 min`);

// --- Direkt: bei null auf der Brücke / daneben ----------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  sim.step(30);
  const g = sim.game;
  for (const auf of [true, false]) {
    g.lava.onBridge = () => auf;
    g.lava.start('Testzuschauer');
    const n = sim.log.toast.length;
    sim.step(LAVA.T + 0.6);
    const t = sim.log.toast.slice(n).find((x) => x.key === 'lava');
    ok(t && t.text.startsWith(auf ? '🌉 Keine Lava! Testzuschauer legt' : '🌋 Lava!'), `direkt ${auf ? 'auf' : 'neben'} der Brücke: ${t ? t.text : 'keine Meldung'}`);
    ok(!g.lava.on, 'Countdown läuft nach null weiter');
  }
  // eine Szene bricht den Countdown ab
  g.lava.start('Testzuschauer');
  g.tv = { fake: true };
  g.lava.update();
  ok(!g.lava.on, 'Countdown läuft in BrunnenTV weiter');
  g.tv = null;
  // … auch der Kaugummiautomat – dessen Runde gehört ab da die Zeile am Rand (kaugummi.js start zeichnet sie gleich).
  // Code-Audit 11 R46-W4, 20.12.2026: Der Abbruch leerte die Zeile im nächsten Bild; die Runde zeichnet sie erst mit dem
  // Ziehen wieder – die Kanalpunkte der Automatenwette fehlten, solange ihr Angebot stand.
  g.lava.start('Testzuschauer');
  const zeilen = [];
  const wette = g.ui.wette;
  g.ui.wette = (row) => (zeilen.push(row), wette && wette.call(g.ui, row));
  const run = g.kaugummi.run;
  g.kaugummi.run = { phase: 'aus', fake: true };
  g.ui.wette({ text: '🍬 Automatenwette (Kanalpunkte: 40 % Ja)', progress: 0, left: null });
  g.lava.update();
  ok(!g.lava.on, 'Countdown läuft am Kaugummiautomaten weiter');
  ok(zeilen.length && zeilen[zeilen.length - 1] && /🍬/.test(zeilen[zeilen.length - 1].text), `Lava-Abbruch am Automaten: Zeile am Rand ${JSON.stringify(zeilen[zeilen.length - 1])}`);
  g.kaugummi.run = run;
  g.ui.wette = wette;
}

// Wird die Stimme nach der fünften Sekunde ausgeschaltet oder meldet sie einen
// Fehler, ist der Satz beendet, aber „null“ noch nicht erreicht. Die Brücke liegt bei 10 s.
for (const ende of ['aus', 'fehler']) mitStimme(({ spricht, takt }) => {
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
  sim.step(30);
  const g = sim.game;
  g.lava.next = Infinity;
  const T = g.lava.T;
  g.dsQuiet = () => true;
  g.extraDurchsage(LAVA_TEXTE.durchsage, LAVA.voice, 'Test', {
    goal: false, wait: 60, quiet: 0, dauer: T, done: (d, satz) => g.lava.start('Test', satz),
  });
  const beginn = g.queue.pop();
  sim.step(beginn.at - g.t);
  const gesagt = spricht(g);
  beginn.fn();
  takt();
  const los = g.t;
  let bei = -1;
  g.lava.onBridge = () => {
    bei = g.t - los;
    return bei >= T - 0.5 && bei < T + 1;
  };
  ok(gesagt[0]?.text === LAVA_TEXTE.durchsage && g.lava.on, ende + ' beginnt');
  g.speech.current.u.onstart();
  for (let n = 0; n < 450 && g.lava.on; n++) {
    if (g.t - los >= 6 && gesagt[0].bis === null) {
      if (ende === 'aus') {
        g.speech.pause(true);
        g.speech.enabled = false;
        g.speech.stopAll();
        g.speech.pause(false);
      } else g.speech.current.u.onerror({ error: 'interrupted' });
    }
    sim.step(1 / 30);
    takt();
  }
  ok(!gesagt[0].ganz && Math.abs(gesagt[0].bis - los - 6) < 0.1, ende + ' nach 6 Sekunden');
  ok(Math.abs(bei - T) < 0.1 && g.lava.stats.won === 1, ende + ' Wertung nach ' + bei + ' s');
  ok(g.lava.T === T, ende + ' verändert den nächsten Countdown');
}, { tempo: 1.6 });

// --- Mit hörbaren Stimmen (die echte Warteschlange): bis null gezählt, am Rand dieselbe Zahl, dann die Auflösung ------
// tempo: So viel länger als nach der Länge geschätzt braucht die Stimme; wort: Sie meldet ihre Wörter (die meisten) oder nicht (Netzstimmen).
const DAUER = estimateSpeech(LAVA_TEXTE.durchsage, VOICES[LAVA.voice].rate);
const dt = 0.05;
for (const [tempo, wort, auf, was] of [[1.6, true, true], [1.6, true, false], [1.6, false, true], [0.9, true, false], [2.4, false, false], [1.6, true, true, 'stumm'], [1.6, true, false, 'abbruch']])
  mitStimme(
    ({ spricht, takt }) => {
      const wo = `Stimme × ${tempo}${wort ? '' : ' ohne Wörter'}, ${auf ? 'auf' : 'neben'} der Brücke${was ? ', ' + was : ''}`;
      const sim = makeStream({ driver: DRIVERS.mittel, seed: 5, endless: true });
      sim.step(30);
      const g = sim.game;
      const [an, still] = [[], []];
      g.ui.wette = (row) => an.push({ t: g.t, left: row && row.text === LAVA_TEXTE.zeile ? row.left : null, bis: row?.bis });
      g.lava.onBridge = () => auf;
      g.lava.next = Infinity;
      const T0 = g.lava.T;
      // Hier prüfen wir die Reihenfolge ab dem ersten Wort. Erst zum Sprechbeginn
      // die Teststimme einsetzen. Sonst konnte schon im Vorlauf ein Navi-Gebot
      // die Probe verdrängen (Rüttel 126). Konkurrenz während der Fahrt siehe oben.
      g.dsQuiet = () => true;
      g.extraDurchsage(LAVA_TEXTE.durchsage, LAVA.voice, 'Testzuschauer', { goal: false, wait: 60, quiet: 0, dauer: T0, done: (d, satz) => g.lava.start('Testzuschauer', satz) });
      const beginn = g.queue.pop();
      sim.step(beginn.at - g.t);
      const gesagt = spricht(g);
      beginn.fn();
      takt();
      const satz = gesagt.find((x) => x.text === LAVA_TEXTE.durchsage);
      ok(satz && g.lava.on, `${wo}: Die Durchsage spricht nicht`);
      if (!satz || !g.lava.on) return;
      const u = g.speech.current.u;
      const worte = [...(u?.text ?? '').matchAll(/\S+/g)];
      const lang = was === 'stumm' ? T0 : DAUER * tempo;
      u?.onstart?.();
      let omi = false;
      for (let t = 0; t < 40; t += dt) {
        const seit = g.t - satz.von;
        // (das Wort, bei dem die Stimme ist: gleichmäßig über den Satz)
        const k = Math.floor((seit / lang) * worte.length);
        if (wort && satz.bis === null && worte[k]) u.onboundary?.({ charIndex: worte[k].index });
        if (!omi && seit > 1) {
          omi = true;
          g.speech.say('In siebenhundertfünfzig Metern die Ausfahrt nehmen.', 'omi', { priority: true, onStart: () => still.push(g.t) });
        }
        if (was === 'abbruch' && seit > 3 && satz.bis === null) g.speech.withdraw(LAVA_TEXTE.durchsage);
        // (am Rand dieselbe Zahl, die sie gerade sagt)
        if (wort && !was && satz.bis === null && worte[k]) {
          const zahl = Math.min(10, 10 - (u.text.slice(0, worte[k].index).split('!').length - 1));
          sim.step(dt);
          if (g.lava.on) ok(an.at(-1)?.left === zahl, `${wo}: Am Rand steht ${an.at(-1)?.left}, die Stimme sagt ${zahl}`);
        } else sim.step(dt);
        takt();
      }
      const zeilen = an.filter((x) => x.t >= satz.von - 1 && x.left !== null).map((x) => x.left);
      ok(zeilen[0] === 10 && zeilen.every((x, i) => !i || x < zeilen[i - 1]), `${wo}: Zeile am Rand ${zeilen.join(' ')}`);
      const liste = auf ? LAVA_TEXTE.gerettet : LAVA_TEXTE.verloren;
      const nach = gesagt.filter((x) => x.von > satz.von);
      const los = nach.filter((x) => [...LAVA_TEXTE.gerettet, ...LAVA_TEXTE.verloren].includes(x.text));
      ok(los.length === 1 && liste.includes(los[0].text) && los[0].ganz, `${wo}: Auflösung ${JSON.stringify(los.map((x) => x.text))}`);
      if (was === 'abbruch') {
        // (nach der Uhr; wer dann gerade spricht, redet noch aus)
        ok(los[0] && los[0].von - satz.von >= T0 - 0.1 && los[0].von - satz.von <= T0 + LAVA.frist, `${wo}: Auflösung nach ${los[0]?.von - satz.von} s`);
        return;
      }
      ok(satz.ganz && Math.abs(satz.bis - satz.von - lang) < 0.2, `${wo}: Der Countdown wird nicht ausgesprochen`);
      ok(nach[0] === los[0], `${wo}: Vor der Auflösung spricht noch „${nach[0]?.text}“`);
      ok(los[0] && los[0].von >= satz.bis && los[0].von - satz.bis < 1, `${wo}: Auflösung ${los[0]?.von - satz.bis} s nach null`);
      ok(still.length === 1 || los[0]?.bis - satz.von > 20, `${wo}: OMIs Satz entfiel`);
      // … und mit dem Tempo dieser Stimme rechnet der nächste Countdown
      ok(Math.abs(g.lava.T - (lang < LAVA.min ? T0 : lang)) < 0.2, `${wo}: Der nächste Countdown rechnet mit ${g.lava.T} s`);
    },
    { tempo, stumm: was === 'stumm' },
  );

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
