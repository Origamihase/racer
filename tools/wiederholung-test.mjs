// Prüfstand: Zwei Zuschauer schreiben nicht kurz nacheinander denselben Satz (Code-Audit 11, Runde 55, R55-Z1 bis Z3).
// Game.chatLine verspricht „eine Zeile aus dem Vorrat, die nicht gerade erst im Chat stand – zweimal derselbe Satz
// untereinander sähe nach einem Fehler aus“. Klasse: Wer mehrere Zeilen für denselben Moment aus einem kleinen Vorrat
// würfelt (Gruß der Stammgäste, Rufe zum Glücksrad, Beitritte zum Fanclub, Reaktion auf die gekaufte Hupe), oder wer
// „nicht gerade erst“ mit ein paar Würfen versucht, muss eine frische Zeile nehmen, solange es eine gibt.
//   1. chatLine: Treffen alle Würfe eine eben gesagte Zeile, kommt die frische (R55-Z1).
//   2. Stammgäste: Kein Gruß zweimal im selben Stream – erster Stream (alle zum ersten Mal da) und später (R55-Z2).
//   3. Glücksrad (zwei Rufe), Fanclub-Beitritte, gekaufte Hupe: verschiedene Sätze (R55-Z3); Kofferraum-Kamera: nicht die
//      Sätze vom letzten Mal.
//   4. Simulierte Streams: Kein Satz eines Zuschauers steht innerhalb des Gedächtnisses des Chats (14 Zeilen) zweimal,
//      außer Chören und Abstimmungen, bei denen sich Rufe wiederholen sollen.
//   node tools/wiederholung-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { Stammgaeste } from '../src/game/stamm.js';
import { STAMM_LINES } from '../src/data.js';
import { FANCLUB } from '../src/game/spezialfolgen.js';
import { FLEETBALL, GLUECKSRAD } from '../src/data-memes.js';
import { mulberry32 } from '../src/util.js';
import { vielfahrer } from './lib/gluecksrad.mjs';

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
  g.chatSeen = [pool[0]];
  g.chatRnd = () => 0;
  const a = g.chatLine(pool);
  ok(a !== pool[0], `chatLine: alle Würfe trafen die eben gesagte Zeile, und sie kam noch einmal („${a}“)`);
  // zufällig: Steht ein Teil des Vorrats im Gedächtnis, kommt nie eine davon, solange eine frische passt
  const R = mulberry32(55);
  g.chatRnd = R;
  let wieder = 0;
  for (let k = 0; k < 3000; k++) {
    const n = 2 + Math.floor(R() * 4);
    const vorrat = Array.from({ length: n }, (_, i) => `Zeile ${i} von ${n}`);
    g.chatSeen = vorrat.filter(() => R() < 0.7).slice(0, n - 1);
    const seen = g.chatSeen.slice();
    if (seen.includes(g.chatLine(vorrat))) wieder++;
  }
  ok(wieder === 0, `chatLine: ${wieder} von 3000 Zeilen standen eben schon im Chat, obwohl eine frische passte`);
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
  // (still bleibt nur, wer keinen freien Satz mehr hätte: höchstens einer je Stream, und nur, wenn mehr kommen als Sätze)
  ok(still > 0 && still < 400, `Stammgäste: ${still} Streams mit einem stillen Stammgast – erwartet nur die mit mehr Erstbesuchern als Sätzen (${STAMM_LINES.hallo.erst.length})`);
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

  // gekaufte Hupe: Die Aktion schreibt „Bimmel hurra! 📯“, die Reaktion auf die Hupe nicht noch einmal dasselbe
  let hup = 0;
  const merk = Math.random;
  try {
    for (let k = 0; k < 200; k++) {
      Math.random = () => 0; // jede Reaktion kommt, und zwar die erste des Vorrats
      const vor = F.log.chat.length;
      h.honk(true);
      Math.random = merk;
      if (F.log.chat.slice(vor).some((l) => l.text === 'Bimmel hurra! 📯')) hup++;
    }
  } finally {
    Math.random = merk;
  }
  ok(hup === 0, `gekaufte Hupe: ${hup}× reagierte der Chat mit „Bimmel hurra! 📯“, das die Aktion selbst schreibt`);
}

// --- 4. simulierte Streams ----------------------------------------------------------------------------------------
{
  // (Chöre und Abstimmungen wiederholen sich mit Absicht: „Schöner Brunnen!“ in der Folge, der Fanclub-Chor, Zahlen zum
  // Sync-Code und zur Abstimmung, kurze Rufe bis drei Zeichen wie im Gedächtnis des Chats)
  const CHOR = /^(Schö+ner Brunnen!|SCHÖNER BRUNNEN!)/;
  const erlaubt = (t) => t.length <= 3 || /^[\d\s!]+$/.test(t) || CHOR.test(t) || FANCLUB.chor.includes(t);
  let zeilen = 0;
  const funde = [];
  for (const seed of [1, 2, 5, 7, 9]) {
    const S = makeStream({ seed, endless: true, live: true, driver: DRIVERS.zuegig });
    // (steht der ganze passende Vorrat schon im Gedächtnis, wiederholt chatLine mit Absicht – zwei Spenden über genau
    // 4 € kurz nacheinander, zwei Sätze dazu: Diese Zeilen zählen nicht)
    const g = S.game;
    const chatLine = g.chatLine.bind(g);
    const erschoepft = new Set();
    g.chatLine = (pool) => {
      const fits = pool.filter((l) => g.fits(l));
      const voll = fits.every((l) => g.chatSeen.includes(l));
      const line = chatLine(pool);
      if (voll) erschoepft.add(line);
      return line;
    };
    for (let k = 0; k < 2400; k++) S.step(1);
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
  console.log(`Simulierte Streams: ${zeilen} Zeilen von Zuschauern, ${funde.length} Wiederholungen`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Keine Wiederholungen im Chat: in Ordnung');
