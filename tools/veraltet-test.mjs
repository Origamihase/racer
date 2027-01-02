// Veraltete Ansagen verfallen, und vor einer Folge BrunnenTV beginnt kein Satz mehr, der in sie hineinspräche. Der
// Eigentümer nach seiner Testfahrt am 19.12.2026: „Bei meiner Testfahrt kamen oft Meldungen, dass man zu langsam fährt,
// obwohl wir schon wieder mit 200km/h unterwegs waren. Solche Meldungen sollen in der Warteschlange verfallen, wenn sie
// nicht mehr gültig sind. OMI hat auch wieder in den Anfang von Brunnen TV rein gesprochen, anstatt mit der Ansage zu
// warten.“ und „Es ist wichtig, dass die Ansagen zur aktuellen Situation passen“.
// - Game.causeTrue: „langsam“ und „Trödeladam“ gelten nur unter PACE.slowBelow, „Tempo“ nur ab TEMPO_GRUND.tempo.
// - Das Sprachstudio nennt einen Grund nur, solange er stimmt – auch noch, wenn der Satz dran ist (wortlaut). Dasselbe gilt
//   für die Stichworte seiner Sätze (FACTS).
// - speech.js FOLGE_HALTEN: Beginnt gleich eine Folge (Game.folgeIn), wartet ein Satz, der bis dahin nicht fertig wäre;
//   Sätze der Folge warten nie, und keiner wartet länger als FOLGE_HALTEN.max.
// - Im simulierten Stream (sprache-probe.mjs messen) bricht der Beginn einer Folge keinen Satz mehr ab.
import { messen } from './sprache-probe.mjs';
import { amBrunnen } from './lib/brunnenhalt.mjs';
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Speech, FOLGE_HALTEN, STALE } from '../src/speech.js';
import { TEMPO_GRUND, FOLGE_ANHALTEN, untag } from '../src/game/game.js';
import { PACE } from '../src/game/economy.js';
import { DS } from '../src/game/durchsagen.js';
import { STUDIO } from '../src/data.js';
import { keinWuerfel } from '../src/util.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 12) console.error('FEHLER: ' + msg);
}

// --- die Warteschlange hält vor einer Folge an ----------------------------------------------------------------------
{
  const sp = new Speech();
  let bald = 2;
  sp.folgeIn = () => bald;
  sp.say('Akku 30 Prozent. Der nächste Ladepark kommt in zwölf Kilometern.', 'board', { priority: true });
  ok(!sp.current && sp.queue.length === 1, `OMI beginnt zwei Sekunden vor der Folge einen Satz: ${sp.current?.text}`);
  // die Folge beginnt: ihr Satz kommt sofort, OMI wartet weiter
  sp.episode(true);
  sp.say('Willkommen bei BrunnenTV!', 'adam', { episode: true });
  ok(sp.current?.text === 'Willkommen bei BrunnenTV!', `Der Satz der Folge wartet: ${sp.current?.text}`);
  sp.cancelCurrent();
  bald = Infinity;
  sp.episode(false);
  ok(sp.current?.text.startsWith('Akku 30'), `Nach der Folge spricht OMI nicht: ${sp.current?.text}`);
  sp.stopAll();

  // ein kurzer Satz, der lange vor der Folge fertig ist, wartet nicht
  const sp2 = new Speech();
  sp2.folgeIn = () => 20;
  sp2.say('Regen erkannt.', 'board', { priority: true });
  ok(sp2.current?.text === 'Regen erkannt.', 'Ein kurzer Satz 20 s vor der Folge wartet');
  sp2.stopAll();

  // niemand wartet länger als FOLGE_HALTEN.max (bleibt der Wagen am Ziel doch nicht am Brunnen stehen)
  const sp3 = new Speech();
  sp3.folgeIn = () => 1;
  const now0 = performance.now.bind(performance);
  let vor = 0;
  performance.now = () => now0() + vor;
  sp3.say('Neues Ziel: Hanau.', 'board', { priority: true, stale: Infinity });
  ok(!sp3.current, 'Die Navi-Durchsage beginnt eine Sekunde vor der Folge');
  vor += (FOLGE_HALTEN.max + 1) * 1000;
  sp3.pump();
  ok(sp3.current?.text === 'Neues Ziel: Hanau.', `Die Navi-Durchsage wartet länger als ${FOLGE_HALTEN.max} s`);
  performance.now = now0;
  sp3.stopAll();
  clearTimeout(sp.haltTimer);
  clearTimeout(sp3.haltTimer);
}

// --- gehalten auf echter Uhr: die Folge dauert (R34-D2), die Pause zählt nicht (R34-D3) -------------------------
// Wer vor der Folge wartet, weil er nicht mehr fertig würde, hätte sonst gesprochen und wäre von ihr abgebrochen worden:
// Was danach noch gilt (speech.js nachFolge – OMIs Akku-Warnung, die Navi-Durchsage), kommt nach ihr ganz, auch wenn
// sie länger dauert als seine Frist; was nur jetzt gilt (Studio, Ausfahrt), verfällt. Eine Pause beim Halten zählt
// nicht als Warten (FOLGE_HALTEN.max): Nach ihr wartet der Satz weiter, statt in die Folge hineinzusprechen.
{
  const saved = { perf: performance.now, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
  let now = 0;
  let timers = [];
  let tid = 0;
  performance.now = () => now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++tid, at: now + Math.max(0, ms), fn }), tid);
  globalThis.clearTimeout = (id) => (timers = timers.filter((x) => x.id !== id));
  const bis = (ms) => {
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!timers.length || timers[0].at > ms) break;
      const x = timers.shift();
      now = Math.max(now, x.at);
      x.fn();
    }
    now = ms;
  };
  try {
    const sp = new Speech();
    const log = [];
    const o = (k, extra = {}) => ({ ...extra, onStart: () => log.push(`${k} an`), onDrop: () => log.push(`${k} weg`) });
    let bald = 2;
    sp.folgeIn = () => bald;
    sp.say('Akku 30 Prozent. Der nächste Ladepark kommt in zwölf Kilometern.', 'board', o('Akku', { priority: true }));
    sp.say('Im Chat wird gelacht und fleißig geschrieben.', 'sprachstudio', o('Studio'));
    ok(!sp.current && sp.queue.length === 2, `Vor der Folge beginnt ein Satz: ${sp.current?.text}`);
    bis(2000);
    bald = 0;
    sp.episode(true);
    sp.say('Willkommen bei BrunnenTV!', 'adam', { episode: true });
    bis(2000 + (STALE.wichtig + 50) * 1000);
    bald = Infinity;
    sp.episode(false);
    bis(now + 1000);
    ok(log.join(' | ') === 'Studio weg | Akku an', `Nach einer Folge von ${STALE.wichtig + 50} s: ${log.join(' | ')} (erwartet: Studio weg | Akku an)`);
    sp.stopAll();
    log.length = 0;
    bald = 2;
    sp.say('Neues Ziel: Hanau.', 'board', o('Navi', { priority: true, stale: Infinity }));
    bis(now + 1000);
    sp.pause(true);
    bis(now + (FOLGE_HALTEN.max + 30) * 1000);
    sp.pause(false);
    bis(now + 500);
    ok(!sp.current && !log.length, `Nach ${FOLGE_HALTEN.max + 30} s Pause am Zielpunkt beginnt der Satz vor der Folge: ${log.join(' | ')}`);
    bis(now + (FOLGE_HALTEN.max + 1) * 1000);
    ok(log.join(' | ') === 'Navi an', `Nach der Pause wartet die Navi-Durchsage länger als ${FOLGE_HALTEN.max} s: ${log.join(' | ')}`);
    sp.stopAll();
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.setTimeout;
    globalThis.clearTimeout = saved.clearTimeout;
  }
}

// --- das Spiel: Gründe nach Tempo, folgeIn, Studio --------------------------------------------------------------------
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
  const g = sim.game;
  // (auf freier Autobahn: Wo ein Tempolimit gilt, sind 80 nicht langsam, Game.haeltLimit)
  for (let t = 0; t < 900 && (t < 20 || g.limitHier() || g.offAutobahn || g.roadKind() !== 'ab' || g.tv || g.halt || g.stuck); t += 0.5) sim.step(0.5);
  const kmh = (v) => (g.player.speed = v / 3.6);
  kmh(200);
  ok(!g.causeTrue('langsam') && !g.causeTrue('troedel'), 'Mit 200 km/h stimmt „langsam“');
  ok(g.causeTrue('tempo'), 'Mit 200 km/h stimmt „Tempo“ nicht');
  kmh(PACE.slowBelow - 5);
  ok(g.causeTrue('langsam') && g.causeTrue('troedel'), `Mit ${PACE.slowBelow - 5} km/h stimmt „langsam“ nicht`);
  kmh(TEMPO_GRUND.tempo - 20);
  ok(!g.causeTrue('tempo'), `Mit ${TEMPO_GRUND.tempo - 20} km/h stimmt „Tempo“`);
  // … und bei keinem Tempo beides (24.12.2026: Zwischen 100 und 125 km/h lobte das Studio das Tempo und klagte darüber)
  for (let v = 5; v <= 230; v += 5) {
    kmh(v);
    ok(!(g.causeTrue('langsam') && g.causeTrue('tempo')), `Mit ${v} km/h stimmt „langsam“ und zugleich „Tempo“`);
  }

  // das Studio: Der Grund „langsam“ wird nicht genannt, wenn er schon nicht mehr stimmt …
  const langsam = new Set(STUDIO.why.down.langsam.map(untag));
  const grundIn = (text) => [...langsam].some((s) => text.includes(s));
  const studioSatz = (setup, dir = 'down', why = 'langsam', wurf = 0.01, spiel = g) => {
    const sp = new Speech();
    spiel.speech = sp;
    spiel.eco.poke(dir === 'up' ? 0.95 : 0.05);
    spiel.eco.causes = { up: {}, down: {}, [dir]: { [why]: 1 } };
    setup?.(sp);
    const st = spiel.studio;
    st.due = 0;
    st.last = -100;
    st.until = 0;
    st.cheer = null;
    st.greet = null;
    st.extra = null;
    st.liste = null; // (die fünf Jobs, die es unterwegs vorliest)
    st.whyT.clear();
    spiel.voiceUntil = 0;
    spiel.dsHold = 0;
    const r0 = Math.random;
    Math.random = keinWuerfel(() => wurf);
    try {
      st.update();
    } finally {
      Math.random = r0;
    }
    return sp;
  };
  kmh(200);
  let sp = studioSatz();
  const gesagt = sp.current?.text || '';
  ok(!grundIn(gesagt), `Mit 200 km/h sagt das Studio: ${gesagt}`);
  sp.stopAll();
  // … und mit 80 km/h schon (sonst prüfte das hier nichts)
  kmh(80);
  sp = studioSatz();
  ok(grundIn(sp.current?.text || ''), `Mit 80 km/h nennt das Studio den Grund nicht: ${sp.current?.text}`);
  sp.stopAll();
  // der Satz wartet (gleich beginnt eine Folge), inzwischen fährt er 200: Er verfällt, statt veraltet zu kommen
  kmh(80);
  let weg = 0;
  sp = studioSatz((s) => (s.folgeIn = () => 1));
  const wartet = sp.queue[0];
  ok(wartet && grundIn(wartet.text), `Der Satz mit Grund wartet nicht: ${sp.current?.text} | ${wartet?.text}`);
  if (wartet) {
    const drop = wartet.opts.onDrop;
    wartet.opts.onDrop = () => (weg++, drop?.());
  }
  kmh(200);
  sp.folgeIn = null;
  sp.pump();
  ok(!sp.current && weg === 1, `Der veraltete Satz kommt trotzdem: ${sp.current?.text}`);
  clearTimeout(sp.haltTimer);
  sp.stopAll();
  // Von der Ankunft bis in die Folge. Das Studio ist fällig, fängt aber am Zielpunkt keinen Satz mehr an.
  const { game: ort, schritt, sec } = amBrunnen();
  ok(ort.folgeIn() === FOLGE_ANHALTEN, `folgeIn am Zielpunkt: ${ort.folgeIn()}`);
  sp = studioSatz(null, 'down', 'langsam', 0.01, ort);
  ok(!sp.current && !sp.queue.length, `Das Studio beginnt am Zielpunkt: ${sp.current?.text}`);
  for (let i = 0; i < 60 && !ort.tv; i++) schritt(0, 1);
  ok(ort.tv?.place === sec.place && ort.folgeIn() === 0, 'folgeIn in der Folge am Ziel');
  sp.stopAll();

  // Gründe, die vorbeigehen, während das Studio noch schlecht oder gut gelaunt davon spricht (Code-Audit 11 R73-A3,
  // 24.12.2026: „Die wollen die linke Spur sehen.“ kam sechs Sekunden, nachdem sie wieder zu war. „Kein Kratzer, das fällt
  // ihnen auf.“ konnte nach einer sauberen Baustelle auch noch gleich nach einem Rempler kommen)
  const wetter = g.weather.level;
  const offen = g.left.open;
  const LAGEN = [
    ['linke Spur', 'down', 'spur', [STUDIO.why.down.spur[0]], () => (g.left.open = true), () => (g.left.open = false)],
    ['Regen', 'up', 'regen', [STUDIO.why.up.regen[0]], () => (g.weather.level = 0.8), () => (g.weather.level = 0)],
    ['saubere Fahrt', 'up', 'sauber', STUDIO.why.up.sauber, () => {}, () => g.eco.cheer('scrape')],
    // … und Gründe, die nur zu einem der Ereignisse passen, die denselben Anlass tragen (Code-Audit 11 R78-A12 und
    // R78-A13, 24.12.2026: „Der Rempler hat sie erschreckt.“ kam auch, wenn nur die Leitplanke gestreift war, „So knapp
    // überholt, das lieben sie.“ nach dem Vorbeifahren mit zwei Spuren Abstand). Der letzte Wert: der Wurf, der sie zieht
    ['Rempler', 'down', 'blech', STUDIO.why.down.blech.slice(1), () => g.dsMoment('rempler'), () => (g.ds.moments = {}), 0.5],
    ['haarscharf überholt', 'up', 'manoever', [STUDIO.why.up.manoever[1]], () => g.onNearMiss({}), () => (g.manoeuvres = g.manoeuvres.map((t) => t - DS.moment)), 0.5],
  ];
  for (const [name, dir, why, saetze, an, aus, zug] of LAGEN) {
    const zeilen = saetze.map(untag);
    const drin = (q) => zeilen.some((z) => (q.current?.text || '').endsWith(z));
    // (jeder der Sätze ist eben noch nicht gesagt: ANSAGE)
    const neu = () => g.studio.gesagt.clear();
    neu();
    an();
    sp = studioSatz(null, dir, why, zug);
    ok(drin(sp), `${name}: Solange es stimmt, sagt das Studio den Grund nicht: ${sp.current?.text}`);
    sp.stopAll();
    for (const wurf of [0.01, 0.2, 0.4, 0.6, 0.74]) {
      neu();
      an();
      sp = studioSatz(aus, dir, why, wurf);
      ok(sp.current && !drin(sp), `${name} vorbei: Das Studio sagt trotzdem ${sp.current?.text}`);
      sp.stopAll();
    }
    // er wartet hinter einer Folge, und inzwischen ist es vorbei
    neu();
    an();
    sp = studioSatz((q) => (q.folgeIn = () => 1), dir, why, zug);
    ok(zeilen.some((z) => sp.queue[0]?.text.endsWith(z)), `${name}: Der Satz mit Grund wartet nicht: ${sp.queue[0]?.text}`);
    aus();
    sp.folgeIn = null;
    sp.pump();
    ok(!sp.current && !sp.queue.length, `${name}: Der veraltete Satz kommt trotzdem: ${sp.current?.text}`);
    clearTimeout(sp.haltTimer);
    sp.stopAll();
  }
  g.weather.level = wetter;
  g.left.open = offen;

  // … und wer die saubere Fahrt lobt, sieht den Wagen an. (Der Eigentümer, 24.12.2026: „Das Sprachstudio meldet „kein
  // Kratzer“, aber das Auto hat definitiv Kratzer abbekommen.“ Der Anlass sauber zählt nur, was die Laune zuletzt hob:
  // Nach dem dritten Rempler reichten zwei saubere Minuten, und der Satz kam trotz Beule.) Mit Kratzer, Beule oder Pflaster
  // lobt das Studio erst nach drei sauberen Minuten, und dann das Fahren, nicht den Lack
  const wagen = g.player.damage;
  const minuten = g.eco.cleanN;
  const roh = STUDIO.why.up.sauber;
  const lob = (stichwort) => roh.filter((l) => l.startsWith(`[${stichwort}]`)).map(untag);
  ok(lob('unfallfrei').length >= 2 && lob('wiedersauber').length >= 2 && lob('unfallfrei').length + lob('wiedersauber').length === roh.length, `Anlass sauber: Jeder Satz braucht [unfallfrei] oder [wiedersauber]: ${roh.join(' | ')}`);
  const ZUSTAENDE = [
    ['heil', () => {}, [[0, 'unfallfrei'], [5, 'unfallfrei']]],
    ['Kratzer von der Leitplanke', () => wagen.scrape('left'), [[0, null], [2, null], [3, 'wiedersauber'], [9, 'wiedersauber']]],
    ['Beule', () => wagen.hit('front'), [[0, null], [2, null], [3, 'wiedersauber']]],
    ['Pflaster nach der Reparatur', () => (wagen.hit('rear'), wagen.repair(1)), [[1, null], [3, 'wiedersauber']]],
  ];
  for (const [name, tun, faelle] of ZUSTAENDE) {
    wagen.reset();
    tun();
    for (const [n, stichwort] of faelle) {
      g.eco.cleanN = n;
      const gelobt = new Set();
      for (const wurf of [0.01, 0.2, 0.4, 0.6, 0.74]) {
        g.studio.gesagt.clear();
        sp = studioSatz(null, 'up', 'sauber', wurf);
        for (const z of roh.map(untag)) if ((sp.current?.text || '').endsWith(z)) gelobt.add(z);
        sp.stopAll();
      }
      const soll = stichwort ? lob(stichwort) : [];
      ok([...gelobt].every((z) => soll.includes(z)) && gelobt.size === soll.length, `${name}, ${n} saubere Minuten: Das Studio lobt „${[...gelobt].join('“, „') || 'nichts'}“, erwartet ${stichwort ?? 'nichts'}`);
    }
  }
  // (… und bis dahin nennt es den nächsten Grund statt gar keinen: Hier hat auch das Tempo die Laune gehoben)
  wagen.reset();
  wagen.scrape('left');
  g.eco.cleanN = 1;
  kmh(200);
  g.studio.gesagt.clear();
  sp = studioSatz(() => ((g.eco.causes.up.tempo = 0.5), (g.studio.why = null)), 'up', 'sauber');
  ok(STUDIO.why.up.tempo.some((l) => (sp.current?.text || '').endsWith(untag(l))), `Mit frischem Kratzer nennt das Studio nicht das Tempo, sondern „${sp.current?.text}“`);
  sp.stopAll();
  wagen.reset();
  g.eco.cleanN = minuten;

  // Der Kassensturz kommt, weil die Kasse eine runde Summe erreicht hat. Zieht ein Rempler sie wieder darunter, bevor das
  // Studio dazu kommt, entfällt er. (Beim Mitlesen, 24.12.2026: „Zwischenstand: 52 € in der Kasse. Der Chat ist heute
  // großzügig.“)
  const geld = g.money;
  const kasse = (danach) => {
    const st = g.studio;
    sp = g.speech = new Speech();
    st.gesagt.clear();
    Object.assign(st, { due: 40, last: -100, until: 0, cheer: null, greet: null, greetIn: 99, liste: null, extra: null, extraT: -99, mark: 1000 });
    g.dsHold = 0;
    // (die runde Summe ist erreicht, während noch jemand spricht)
    g.voiceUntil = g.t + 5;
    g.money = 1010;
    st.update();
    g.voiceUntil = 0;
    g.money = danach;
    st.update();
  };
  for (const [danach, soll] of [[1010, true], [1240, true], [1000, true], [990, false], [52, false], [-300, false]]) {
    kasse(danach);
    const satz = (sp.current?.text || '').replace(/\u00a0/g, ' ');
    ok(soll ? satz.includes(`${danach.toLocaleString('de-DE')} €`) : !satz, `Kassensturz bei 1.010 €, dann ${danach} €: Das Studio sagt „${satz || 'nichts'}“`);
    sp.stopAll();
  }
  g.money = geld;
}

// --- OMIs beiläufige Sätze zur Lage (Code-Audit 11 R69-A12, 23.12.2026) -------------------------------------------------
// Sie warten bis zu STALE.sonst Sekunden hinter anderen Sätzen. Beim Mitlesen eines Streams kam „Verbindung schwach. Alle
// fünfzehn SIM-Karten werden neu gebündelt.“ sechs Sekunden, nachdem das Bild wieder da war. Jeder dieser Sätze stellt sich
// an, wartet, und ist seine Lage dann vorbei, entfällt er; gilt sie noch, kommt er. (Dass keiner ohne Prüfung bleibt, sagt
// sprache-test am Quelltext.)
{
  const sim = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
  const g = sim.game;
  for (let t = 0; t < 900 && (t < 20 || g.offAutobahn || g.roadKind() !== 'ab' || g.tv || g.halt || g.stuck || g.bau.active || g.player.s < 2500); t += 0.5) sim.step(0.5);
  const p = g.player;
  const cam = g.camera ?? null;
  const jetzt0 = performance.now.bind(performance);
  let vor = 0;
  performance.now = () => jetzt0() + vor;
  const spaeter = g.later;
  const zufall = Math.random;
  // Was es für später plant, geschieht hier gleich, auch was daraus folgt. Nur ein paar Stufen tief: Eine bezahlte
  // Sammelaktion, für die gerade kein Platz ist, versucht es jede Sekunde wieder (Game.sobald, etwa die Ehrenrunde der
  // Polizei), und das liefe ohne Ende (Rüttel-Probe mit Verschiebung 18, 24.12.2026)
  let stufe = 0;
  const gleich = (d, f) => {
    if (stufe >= 5) return spaeter.call(g, d, f);
    stufe++;
    try {
      f();
    } finally {
      stufe--;
    }
  };
  // Ein Bild des Spiels, in dem alles, was es für später plant, gleich geschieht, mit festem Zufall (keinWuerfel: Diese
  // Werte sind keine Würfe, die Rüttel-Probe darf sie nicht verschieben)
  const mitZufall = (werte, fn) => {
    let i = 0;
    Math.random = keinWuerfel(() => werte[Math.min(i++, werte.length - 1)]);
    g.later = gleich;
    try {
      fn();
    } finally {
      Math.random = zufall;
      g.later = spaeter;
    }
  };
  // Eine Sprachausgabe, die jeden Satz anhält, als redete davor ein langer (das Spiel setzt folgeIn in jedem Bild neu)
  const angehalten = () => {
    const sp = new Speech();
    sp.weiter = false;
    Object.defineProperty(sp, 'folgeIn', { get: () => (sp.weiter ? null : () => 1), set() {} });
    return (g.speech = sp);
  };
  /** Was OMI sagt, wenn lage() einen Satz anstellt, der re trifft, und vor seinem Beginn noch danach() geschieht. */
  const spricht = (re, lage, danach) => {
    const sp = angehalten();
    lage();
    const satz = sp.queue.find((q) => re.test(q.text));
    if (!satz) return { satz: null, sagt: null, weg: 0 };
    sp.queue = [satz];
    let weg = 0;
    const drop = satz.opts.onDrop;
    satz.opts = { ...satz.opts, onDrop: () => (weg++, drop?.()) };
    danach?.();
    sp.weiter = true;
    g.later = gleich;
    sp.pump();
    g.later = spaeter;
    const sagt = sp.current?.text ?? null;
    clearTimeout(sp.haltTimer);
    sp.stopAll();
    return { satz: satz.text, sagt, weg };
  };
  const { BOARD, MUSTER_LINES, REISE_AKKU, BAUSTELLE_LINES } = await import('../src/data.js');
  const { FUNKLOCH } = await import('../src/game/parts/ereignisse.js');
  const trip = g.world.trip();
  const cars0 = g.traffic.cars;
  const truck = (s, lane) => ({ s, lane, x: 0, speed: 24, truck: true, len: 14 });
  const drg = () => {
    const c = { s: p.s - 12, x: p.x, speed: p.speed, len: 4.6, behavior: 'draengler', close: false, free: false };
    g.traffic.cars = [c];
    g.muster.drg = { car: c, t0: g.t, close: false, free: false };
    c.close = true;
    g.muster.watchDraengler();
    return c;
  };
  let auto = null;
  const faelle = [
    ['Funkloch', /^(Verbindung schwach|Funkloch)/, () => {
      g.T.funkloch = Infinity;
      g.funkloch = 0;
      mitZufall([0.4], () => {
        g.T.funkloch = 0;
        g.updateEvents(0.01, cam);
      });
    }, () => {
      g.t += g.funkloch + FUNKLOCH.nach + 0.5;
      g.funkloch = 0;
    }],
    ['Rückwärtsgang', new RegExp(`^${BOARD.reverse}$`), () => mitZufall([0.4], () => ((p.gear = 'R'), (g.reverseSaid = -99), g.onGear('R'))), () => (p.gear = 'D')],
    ['Schwertransport', new RegExp(`^${MUSTER_LINES.omiSchwer.slice(0, 20)}`), () => {
      // Zwei getrennte Versuche. Solange der erste Tieflader aktiv ist, lässt das Spiel keinen zweiten starten.
      g.muster.schwer = null;
      auto = { s: p.s + 650, x: 0, speed: 17, len: 12 };
      const T = g.traffic.schwertransport;
      g.traffic.schwertransport = () => [auto, { s: p.s + 620 }];
      mitZufall([0.4], () => ok(g.muster.start('schwer'), 'Schwertransport für OMIs Ansage startet nicht'));
      g.traffic.schwertransport = T;
    }, () => (auto.s = p.s - 20)],
    ['Drängler', new RegExp(`^${MUSTER_LINES.omiDraengler.slice(0, 20)}`), () => mitZufall([0.4], () => (auto = drg())), () => {
      auto.free = true;
      g.muster.watchDraengler();
    }],
    ['Drängler fällt zurück', new RegExp(`^${MUSTER_LINES.omiDraengler.slice(0, 20)}`), () => mitZufall([0.4], () => (auto = drg())), () => {
      Object.assign(auto, { s: p.s - 65, close: false, draengt: false });
      g.muster.watchDraengler();
    }],
    ['Elefantenrennen', new RegExp(`^${BOARD.elefant}$`), () => {
      g.traffic.cars = [truck(p.s + 200, 2), truck(p.s + 203, 3)];
      g.elefantT = 0;
      g.S.elefant = Infinity;
      const ausfahrt = trip.nextExit;
      trip.nextExit = () => null; // (nahe einer Ausfahrt sagt sie es nicht an)
      mitZufall([0.4], () => g.updateEvents(0.01, cam));
      trip.nextExit = ausfahrt;
    }, () => (g.traffic.cars = [])],
    ['Phantomregen', new RegExp(`^${BOARD.wiperPhantom}$`), () => {
      Object.assign(g.weather, { active: false, level: 0 });
      g.omiGesagt.clear();
      mitZufall([0.9, 0.1, 0.4], () => g.onWiper('phantom'));
    }, () => Object.assign(g.weather, { active: true, level: 0.3 })],
    ['Wischer im Regen', new RegExp(BOARD.wiperSorry.map((x) => x.slice(0, 12)).join('|')), () => {
      Object.assign(g.weather, { active: true, level: 0.6 });
      g.T.wiperSorry = 0;
      mitZufall([0.4], () => g.onWiper('stand'));
    }, () => Object.assign(g.weather, { active: false, level: 0 })],
    ['Ladestopp gestrichen', new RegExp(`^${REISE_AKKU.cancel}$`), () => {
      trip.stop = trip.post = -1;
      g.akku.ohnePlan(REISE_AKKU.cancel);
    }, () => (trip.stop = 3)],
    ['Falsch abgebogen', /^Route wird neu berechnet/, () => mitZufall([0.4], () => g.onTrip({ type: 'fork', wrong: true, planned: 'stay', taken: 'stay' })), () => (vor += 9000)],
    ['Zu schnelle Kurve', /Kurve|schieben nach außen/, () => {
      g.omiGesagt.clear();
      g.understeerSaid = -99;
      const weiter = p.update;
      p.update = () => (p.events = [{ type: 'understeer' }]);
      mitZufall([0.4], () => g.update(1 / 60, { steer: 0, throttle: 0, brake: 0 }, cam));
      p.update = weiter;
      p.events = [];
    }, () => (vor += 6000)],
  ];
  const kommt = [];
  for (const [name, re, lage, danach] of faelle) {
    const da = spricht(re, lage);
    ok(!!da.satz && da.sagt === da.satz && !da.weg, `${name}: Die Lage gilt noch, OMI sagt „${da.sagt}“ statt „${da.satz}“`);
    const spaet = spricht(re, lage, danach);
    ok(!!spaet.satz && spaet.sagt === null && spaet.weg === 1, `${name}: Die Lage ist vorbei, OMI sagt trotzdem „${spaet.sagt}“ (${spaet.satz ? 'stand an' : 'stand nicht an'})`);
    kommt.push(name);
    g.traffic.cars = cars0;
    p.gear = 'D';
    trip.stop = trip.post = -1;
    Object.assign(g.weather, { active: false, level: 0 });
  }
  // „Regen erkannt. Ach nein. Doch nicht.“ höchstens alle zwölf Minuten (R69-A14: fünfmal in einem Stream von 45 Minuten)
  {
    g.omiGesagt.clear();
    const mal = (t) => spricht(new RegExp(`^${BOARD.wiperPhantom}$`), () => ((g.t = t), mitZufall([0.9, 0.1, 0.4], () => g.onWiper('phantom')))).sagt !== null;
    const t0 = g.t + 1000;
    const wann = [0, 60, 300, 700, 730, 800, 1500].filter((dt) => mal(t0 + dt));
    ok(wann.join() === '0,730,1500', `„${BOARD.wiperPhantom}“ bei Fehlalarmen nach 0, 60, 300, 700, 730, 800 und 1500 s: gesagt nach ${wann.join(', ')} s`);
  }
  // „… ist auf dem neuen Weg zu weit. Ich suche eine nähere Ladesäule.“ kommt vor der Warnung mit dem neuen Platz, auch
  // wenn beide hinter einem langen Satz warten
  {
    const sp = angehalten();
    trip.stop = trip.post = -1;
    g.say('Akku 40 Prozent. Nächster Ladestopp: Ladesäule in Celle.', 'worried', { wortlaut: () => 'Akku 40 Prozent.' });
    g.akku.ohnePlan('Ladepark Bispingen ist auf dem neuen Weg zu weit.', 15);
    ok(sp.queue.length === 2 && /zu weit/.test(sp.queue[0].text), `Zu weit und neuer Ladeplatz warten in dieser Reihenfolge: ${sp.queue.map((q) => q.text).join(' | ')}`);
    clearTimeout(sp.haltTimer);
    sp.stopAll();
  }
  // Die Baustelle mit der Strecke von dem Augenblick, in dem OMI spricht; dicht davor gar nicht mehr, dann warnt der Rand
  {
    const { strecke } = await import('../src/game/baustelle.js');
    ok([1300, 1040, 960, 830, 260, 20].map(strecke).join() === '1300 Metern,einem Kilometer,einem Kilometer,800 Metern,300 Metern,100 Metern', `Strecke in Worten: ${[1300, 1040, 960, 830, 260, 20].map(strecke).join(', ')}`);
    const re = new RegExp(`^${BAUSTELLE_LINES.omi.split('{')[0]}`);
    const rand = [];
    const toast = g.ui.toast;
    g.ui.toast = (text, ...r) => (/Baustelle in/.test(text) && rand.push(text), toast?.call(g.ui, text, ...r));
    // (die nächste Baustelle dieses Streams, sobald eine Platz hat; OMIs Satz wartet. Führt die Route lange über Land und
    // kurze Stücke Autobahn, dauert das: mit Verschiebung 99 gut zwanzig Minuten. Rüttel-Probe, 31.12.2026)
    const sp = angehalten();
    g.omiGesagt.clear();
    let satz = null;
    for (let t = 0; t < 4000 && !satz; t += 0.25) {
      if (!g.bau.zone) g.bau.next = p.s;
      sim.step(0.25);
      satz = sp.queue.find((q) => re.test(q.text));
      if (!satz) sp.queue.length = 0;
    }
    // (und der Chat redet erst darüber, wenn sie es sagt oder es am Rand steht: Code-Audit 11 R80-A15, 30.12.2026)
    ok(satz, 'Baustelle: In 4000 Sekunden fand keine Platz');
    const imChat = () => sim.log.chat.filter((m) => BAUSTELLE_LINES.chatSign.includes(m.text)).length;
    const vorher = imChat();
    sim.step(9);
    ok(imChat() === vorher, `Baustelle: Der Chat schreibt darüber, während OMI noch auf ihr Wort wartet: ${sim.log.chat.slice(-6).map((m) => m.text).join(' | ')}`);
    const hier = p.s;
    const s0 = g.bau.zone?.s0 ?? NaN;
    const sagt = (d) => ((p.s = s0 - d), satz?.opts.wortlaut());
    const [weit, km, nah] = [1290, 980, 600].map(sagt);
    const wo = (text) => /in (.*?)\. Die linken/.exec(text ?? '')?.[1] ?? null;
    ok(wo(weit) === '1300 Metern' && wo(km) === 'einem Kilometer' && wo(nah) === '600 Metern' && !rand.length, `Baustelle, gesprochen 1290, 980 und 600 m davor: ${[weit, km, nah].join(' | ')} (am Rand: ${rand.join(' | ') || 'nichts'})`);
    ok(sagt(150) === null, `Baustelle, 150 m davor: OMI sagt „${sagt(150)}“`);
    sp.queue = [];
    sp.stopAll();
    sp.queue = satz ? [satz] : [];
    sp.weiter = true;
    sp.pump();
    ok(!sp.current && rand.length === 1 && /Baustelle in 150 m/.test(rand[0]), `Baustelle, 150 m davor: OMI sagt „${sp.current?.text}“, am Rand „${rand.join(' | ')}“`);
    clearTimeout(sp.haltTimer);
    sp.stopAll();
    g.ui.toast = toast;
    p.s = hier;
    sim.step(9);
    ok(imChat() > vorher, 'Baustelle: Sie steht am Rand, und der Chat schreibt nichts dazu');
  }
  performance.now = jetzt0;
  console.log(`  ${kommt.length + 1} beiläufige Sätze OMIs entfallen, wenn ihre Lage vorbei ist: ${kommt.join(', ')}, Baustelle`);
}

// --- über den Wischer redet nur, wer ihn sieht ------------------------------------------------------------------------
// In einer Folge BrunnenTV, am Kaugummiautomaten und am Weihnachtsmarkt zeigt das Bild keine Windschutzscheibe: Keine
// Chatzeile, kein Satz OMIs und keine Spende zum Wischer. (Code-Audit 11 R70-A16, 23.12.2026: „Der Wischer träumt“ stand
// mitten in der Folge aus Stade im Chat, in jeder achten Folge so eine Zeile.) Am Ladestopp steht der Wagen im Bild.
{
  const { game: g } = makeStream({ driver: DRIVERS.mittel, seed: 7, endless: true });
  const gesagt = [];
  Object.assign(g, { later: (t, fn) => fn(), chat: (text) => gesagt.push(text), sayFrisch: (text) => gesagt.push(text), thrill: (k, was) => gesagt.push(was) });
  const W = g.weather;
  const zufall = Math.random;
  const mit = (werte, fn) => {
    let k = 0;
    Math.random = keinWuerfel(() => werte[k++ % werte.length]);
    try {
      fn();
    } finally {
      Math.random = zufall;
    }
  };
  const alles = () => {
    gesagt.length = 0;
    // trocken: der Fehlalarm, einmal der Chat, einmal OMI
    Object.assign(W, { active: false, level: 0, front: 0, cool: 100 });
    mit([0.1], () => g.onWiper('phantom'));
    mit([0.9, 0.1], () => g.onWiper('phantom'));
    // im Schauer: Zucken, ein ganzer Wisch, die Spende fürs Zucken
    Object.assign(W, { active: true, level: 0.6, target: 0.6, dur: 30, announced: true, laughT: -99 });
    g.T.wiperChat = 0;
    mit([0.1], () => g.onWiper('twitch'));
    mit([0.1], () => g.onWiper('wipe'));
    W.twitches = -1;
    g.updateWeather(0, 0);
    return gesagt.length;
  };
  const faelle = [['Fahrt', null, null, 5], ['BrunnenTV', g, 'tv', 0], ['Kaugummiautomat', g.kaugummi, 'run', 0], ['Weihnachtsmarkt', g.markt, 'run', 0], ['Ladestopp', g.akku, 'charging', 5]];
  for (const [name, wo, feld, soll] of faelle) {
    if (wo) wo[feld] = {};
    const n = alles();
    if (wo) wo[feld] = null;
    ok(n === soll, `${name}: ${n} Zeilen über den Wischer, erwartet ${soll}: ${gesagt.join(' | ')}`);
  }
}

// --- im simulierten Stream ---------------------------------------------------------------------------------------------
{
  const { cuts, saetze } = messen({ min: 15, laeufe: [['mittel', 11], ['gemuetlich', 12], ['troedler', 13], ['mittel', 21]] });
  const folge = [...cuts].filter(([k]) => /Beginn BrunnenTV/.test(k));
  ok(!folge.length, `Der Beginn einer Folge bricht Sätze ab: ${folge.map(([k, n]) => `${k} ${n}×`).join(', ')}`);
  const folgen = saetze.filter((s) => s.k === 'BrunnenTV-Folge').length;
  ok(folgen >= 12, `Zu wenige Folgen gemessen (${folgen} Sätze)`);
  console.log(`  ${saetze.length} Sätze in 4 Streams zu 15 min, ${folgen} Sätze in Folgen BrunnenTV: ${folge.length ? 'Abbrüche beim Beginn einer Folge!' : 'keiner beim Beginn einer Folge abgebrochen'}`);
}

if (fails) {
  console.error(`veraltet-test: ${fails} von ${checks} Prüfungen falsch`);
  process.exit(1);
}
console.log(`veraltet-test: alles gut (${checks} Prüfungen)`);
