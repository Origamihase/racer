// Raids: Die großen Streamer kommen selten, die kleinen oft (der Eigentümer, 23.12.2026: „Mach die Raids der großen
// Streamer seltener und die Raids der kleinen Streamer öfter“; Takt in data.js CREW, die kleinen in src/game/kleine.js).
// Bis dahin raideten nur König Knolli und Scarbex, alle 18 bis 28 Minuten. Geprüft:
// 1. Die Kanäle: ausgedacht, nie nur ein einzelnes Wort vor „TV“ und nie länger, als ein Name im Chat sein darf.
// 2. Die Texte: Jede Zeile hat Platz, füllt ihre Lücken, und der Streamer spricht von sich nicht mit seinem Namen.
// 3. Takt und Größe über viele Stunden: Der erste Raid und die Abstände liegen im Rahmen, die meisten bringen nur wenige
//    Leute mit, kein Kanal kommt zweimal. Kein Wurf kommt aus Math.random.
// 4. Wann keiner kommt: in einer Folge BrunnenTV und kurz davor, am Automaten und beim Einkauf, beim Hausmeister von La
//    Famila, eine Minute vor und nach einem großen Raid. Danach kommt er bald. (Mit Gegenprobe: ein Streamer, der nie
//    wartet, und einer, der immer denselben Kanal nennt, fallen auf)
// 5. Im Stream, auch nach dem letzten großen Raid: Ansage, Hinweis am Rand, Zuschauer, Gruß, Partypeople, Antwort des Chats und
//    Mini Adams Lächeln passen zusammen. Zwischen zwei großen Raids liegen mindestens CREW.raid.every und viele kleine.
// 6. Im Abspann stehen alle mit ihren Gästen. Den Pokal bekommen die großen und der kleine mit den meisten Gästen, wenn
//    er mindestens CREW.klein.pokal mitbrachte. In den meisten Streams von einer Stunde ist einer dabei, in vielen nicht.
// (Die großen selbst: tools/grosse-test.mjs)
//   node tools/kleine-test.mjs
import { makeStream, DRIVERS } from './stream-sim.mjs';
import { renderAbspann } from './lib/abspann.mjs';
import { KleineStreamer } from '../src/game/kleine.js';
import { RAIDER } from '../src/game/grosse.js';
import { thanksGroups } from '../src/ui/abspann.js';
import { kanalAus } from '../src/data-nicks.js';
import { CREW, CREW_LINES, fillTemplate } from '../src/data.js';
import { zufallKeim } from '../src/zufall.js';
import { fmtNum, mulberry32 } from '../src/util.js';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const K = CREW.klein;
const { kleinHallo, kleinLeute, kleinChat } = CREW_LINES;
const fmt = (x, d = 1) => x.toFixed(d).replace('.', ',');

// --- der Wunsch, in Zahlen --------------------------------------------------------------------------------------------
ok(CREW.raid.every[0] >= 40 && CREW.raid.first[0] >= 10, `Die großen raiden wieder alle ${CREW.raid.every.join(' bis ')} Minuten (bis 23.12.2026: 18 bis 28)`);
ok(K.every[1] * 4 <= CREW.raid.every[0], `Auf einen großen Raid kommen keine vier kleinen (alle ${K.every.join(' bis ')} gegen ${CREW.raid.every.join(' bis ')} Minuten)`);
ok(K.n[1] * 100 <= CREW.raid.n[0], `Ein kleiner Raid bringt bis zu ${K.n[1]} Leute, ein großer ab ${CREW.raid.n[0]}`);

// --- 1. die Kanäle ------------------------------------------------------------------------------------------------------
{
  const r = mulberry32(2312);
  const alle = new Set();
  const schlecht = new Set();
  for (let i = 0; i < 30_000; i++) {
    const name = kanalAus(r);
    alle.add(name);
    const vorn = name.replace(/(?:TV|_live|_streamt)$/, '');
    // („PopcornTV“ heißt schon jemand, „TantePopcornTV“ nicht. BrunnenTV und SkylineTV sind vergeben)
    if (vorn === name || name.length > 22 || (vorn.match(/[A-ZÄÖÜ]/g) || []).length < 2 || /brunnen|skyline|adam/i.test(name)) schlecht.add(name);
  }
  ok(!schlecht.size, `${schlecht.size} Kanäle, die so nicht heißen dürfen: ${[...schlecht].slice(0, 5).join(', ')}`);
  ok(alle.size > 5000, `nur ${alle.size} verschiedene Kanäle`);
}

// --- 2. die Texte -------------------------------------------------------------------------------------------------------
{
  // (so lang kann eine Zeile im Chat werden: der längste Name und dreistellig viele Leute)
  const lang = { name: 'M'.repeat(22), n: '150' };
  const voll = (l) => fillTemplate(l, lang);
  const toepfe = { kleinHallo, kleinLeute, kleinChat };
  const gesehen = new Set();
  for (const [topf, zeilen] of Object.entries(toepfe)) {
    for (const l of zeilen) {
      ok(!gesehen.has(l), `${topf}: „${l}“ steht zweimal da`);
      gesehen.add(l);
      ok([...voll(l)].length <= 95, `${topf}: „${voll(l)}“ hat ${[...voll(l)].length} Zeichen`);
      ok(!/[{}]/.test(l.replace(/\{(?:n|name)\}/g, '')), `${topf}: fremder Platzhalter in „${l}“`);
      if (topf.includes('allo')) ok(!l.includes('{name}'), `${topf}: Der Streamer nennt sich selbst beim Namen: „${l}“`);
    }
  }
  ok(!/^Raid! /.test(CREW_LINES.kleinRaid) && /\{name\}.*\{n\} Partypeople/.test(CREW_LINES.kleinRaid), `Noras Ansage „${CREW_LINES.kleinRaid}“`);
}

// --- 3. Takt und Größe --------------------------------------------------------------------------------------------------
/** Ein Spiel, das nur die Raids kennt (ohne Fahrt): so weit, wie kleine.js es braucht. raids: was kam. */
function buehne() {
  const raids = [];
  const g = {
    grosse: { raider: RAIDER[0] }, t: 0, viewers: 300, raidT: -1e9, crewT: { raid: Infinity }, automat: null, charging: null, gags: { famila: { laeuft: false } }, folgeIn: () => Infinity,
    eco: { viewers: 300, raidIn(n, fade, freut) {
      raids.push({ t: g.t, n, fade, freut });
      this.viewers += n;
    } },
    thank: (art, name) => (raids[raids.length - 1].name = name),
    bot() {}, onMood() {}, chat() {}, chatLine: (topf) => topf[0], neuerName: (n) => n, later: (s, f) => f(), ui: { toast() {} },
  };
  return { g, raids };
}
/** Was an Takt, Größe und Namen von streams Streams zu je 90 Minuten nicht stimmt, dazu die Zahlen. */
function takt(Klasse, streams) {
  const falsch = [];
  const groessen = [];
  let n = 0;
  let pokale = 0;
  for (let k = 0; k < streams; k++) {
    zufallKeim(7001 + 7919 * k);
    const { g, raids } = buehne();
    const kleine = new Klasse(g);
    kleine.reset();
    for (; g.t < 90 * 60; g.t++) kleine.update(1);
    n += raids.length;
    raids.forEach((x, i) => {
      const [von, bis] = i ? K.every : K.first;
      const nach = x.t - (i ? raids[i - 1].t : 0);
      if (nach < von * 60 - 1 || nach > bis * 60 + 1) falsch.push(`Raid ${i + 1} nach ${fmt(nach / 60)} min`);
      if (x.n < K.n[0] || x.n > K.n[1] || x.fade !== CREW.raid.fade || x.freut !== 'kleinerRaid') falsch.push(`Raid ${i + 1}: ${JSON.stringify(x)}`);
    });
    if (new Set(raids.map((x) => x.name.toLowerCase())).size !== raids.length) falsch.push('Ein Kanal kommt zweimal');
    groessen.push(...raids.map((x) => x.n));
    if (raids.some((x) => x.t < 60 * 60 && x.n >= K.pokal)) pokale++;
  }
  return { falsch, groessen: groessen.sort((a, b) => a - b), jeStunde: n / (streams * 1.5), pokale: pokale / streams };
}
/** Bei welchen Gelegenheiten ein fälliger Raid trotzdem kommt oder danach ausbleibt. */
function wartet(Klasse) {
  const falsch = [];
  const LAGEN = {
    'in einer Folge BrunnenTV': (g, an) => (g.folgeIn = () => (an ? 0 : Infinity)),
    'kurz vor einer Folge': (g, an) => (g.folgeIn = () => (an ? 6 : 60)),
    'am Automaten oder beim Einkauf': (g, an) => (g.automat = an ? {} : null),
    'beim Hausmeister der Großfamilie': (g, an) => (g.gags.famila.laeuft = an),
    'kurz vor einem großen Raid': (g, an) => (g.crewT.raid = an ? 55 : 65),
    '35 Sekunden vor dem gewünschten Raid': (g, an) => (g.wunschOffen = { kind: 'raid', ok: true, gast: g.grosse.raider, at: g.t + (an ? 35 : 65) }),
    'kurz nach einem großen Raid': (g, an) => (g.raidT = g.t - (an ? 55 : 65)),
  };
  for (const [lage, stelle] of Object.entries(LAGEN)) {
    const { g, raids } = buehne();
    const kleine = new Klasse(g);
    kleine.reset();
    kleine.uhr = 0.5;
    const fahre = (an, secs) => {
      for (const bis = g.t + secs; g.t < bis && !raids.length; g.t++) {
        stelle(g, an);
        kleine.update(1);
      }
    };
    fahre(true, 120);
    if (raids.length) falsch.push(`${lage} kommt ein kleiner Raid`);
    else {
      fahre(false, K.warten + 1);
      if (!raids.length) falsch.push(`${lage} gewartet, danach ${K.warten + 1} s lang kein Raid`);
    }
  }
  return falsch;
}
{
  const echt = Math.random;
  let wuerfe = 0;
  Math.random = () => {
    wuerfe++;
    return echt();
  };
  const T = takt(KleineStreamer, 240);
  ok(!T.falsch.length, `Takt: ${T.falsch.length}× daneben, etwa ${T.falsch.slice(0, 3).join(' | ')}`);
  // Der gemeldete Fall mit DoktorFunklochTV (10 + 12 Gäste vor der Korrektur). Ein einzelner Raid reicht.
  // Im nächsten Stream darf derselbe Kanal erneut beginnen. Danach folgen ausschließlich andere.
  {
    const { g, raids } = buehne();
    const kleine = new KleineStreamer(g);
    const start = () => {
      zufallKeim(4525);
      kleine.reset();
      kleine.raid();
    };
    start();
    ok(raids.length === 1, 'Ein einzelner Raid löst weitere aus');
    const vorher = raids.pop().name;
    start();
    ok(raids[0]?.name === vorher, 'Der Kanal ist im nächsten Stream weiter gesperrt');
    for (let i = 1; i < 24; i++) kleine.raid();
    ok(raids.length === 24 && new Set(raids.map((x) => x.name.toLowerCase())).size === 24, 'Nach dem ersten Raid fehlen weitere Kanäle oder einer raidet erneut');
    // Auch nach 50 Fehlversuchen darf kein bekannter Name durchrutschen.
    kleine.namen.has = () => true;
    kleine.raid();
    ok(raids.length === 24, 'Bei lauter belegten Namen löst das Spiel trotzdem einen Raid aus');
  }
  // Mit der eingestellten Verteilung liegt die Mitte bei 31 Leuten.
  const mitte = T.groessen[T.groessen.length >> 1];
  const viele = T.groessen.filter((n) => n > 100).length / T.groessen.length;
  ok(mitte >= 26 && mitte <= 38 && viele > 0.05 && viele < 0.25, `Die Hälfte bringt bis zu ${mitte} Leute mit, ${fmt(100 * viele)} % mehr als 100`);
  ok(T.jeStunde > 7 && T.jeStunde < 9.5, `${fmt(T.jeStunde)} kleine Raids je Stunde`);
  // (Am 23.12.2026 hing der Pokal kurz an genau 150 Gästen: In 100 Streams bekam ihn ein kleiner einmal)
  ok(T.pokale > 0.5 && T.pokale < 0.9, `In ${fmt(100 * T.pokale, 0)} % der Streams von einer Stunde bekommt ein kleiner den Pokal`);
  // --- 4. wann keiner kommt ---
  const W = wartet(KleineStreamer);
  ok(!W.length, W.join(' | '));
  // Ein abgelehnter Wunsch und ein bereits besuchter Kanal halten kleine Raids nicht auf.
  for (const [erfuellt, gast] of [[false, RAIDER[0]], [true, RAIDER[1]]]) {
    const { g } = buehne();
    g.wunschOffen = { kind: 'raid', ok: erfuellt, gast, at: 35 };
    ok(new KleineStreamer(g).passt(), 'Ein nicht mehr möglicher Raidwunsch blockiert einen kleinen Kanal');
  }
  // beim Laden darf einer kommen
  {
    const { g, raids } = buehne();
    const kleine = new KleineStreamer(g);
    kleine.reset();
    g.charging = {};
    kleine.uhr = 0.5;
    kleine.update(1);
    ok(raids.length === 1, 'Beim Laden kommt kein kleiner Raid');
  }
  ok(wuerfe === 0, `Die kleinen Raids ziehen ${wuerfe}× aus Math.random`);
  Math.random = echt;
  // Gegenproben: Wer nie wartet, fällt in jeder Lage auf, und wer immer denselben Kanal nennt, auch
  class Ungeduldig extends KleineStreamer {
    passt() {
      return true;
    }
  }
  class Einfallslos extends KleineStreamer {
    neuerKanal() {
      return 'KrümelKarlTV';
    }
  }
  ok(wartet(Ungeduldig).length === 7, `Gegenprobe: Ein ungeduldiger Streamer fällt nur in ${wartet(Ungeduldig).length} von 7 Lagen auf`);
  ok(takt(Einfallslos, 3).falsch.length >= 3, 'Gegenprobe: Immer derselbe Kanal fällt nicht auf');
  console.log(`  ohne Fahrt, 240 Streams zu 90 min: ${fmt(T.jeStunde)} kleine Raids je Stunde, die Hälfte mit bis zu ${mitte} Leuten, ${fmt(100 * viele, 0)} % mit mehr als 100. Nach einer Stunde hat in ${fmt(100 * T.pokale, 0)} % ein kleiner den Pokal`);
}

// Endet der Stream nach dem ersten Raid, gibt es genau diesen einen Eintrag im Abspann.
for (const gross of [false, true]) {
  const { game: g } = makeStream({ driver: DRIVERS.zuegig, seed: 4525, endless: true });
  if (gross) g.raid();
  else g.kleine.raid();
  g.end('quit');
  const danke = thanksGroups(g.over.fans).find((x) => x.id === 'raids');
  ok(danke?.names.length === 1 && danke.names[0].what.startsWith('1\u00a0Raid,'), 'Ein einzelner Raid im Abspann fehlt oder wird mehrfach gezählt');
}

// --- 5. im Stream -------------------------------------------------------------------------------------------------------
const summe = { klein: 0, gross: 0, min: 0, antwort: 0 };
for (const [fahrer, seed, opts] of [['zuegig', 41, {}], ['mittel', 52, { charge: true }], ['troedler', 63, {}]]) {
  const sim = makeStream({ driver: DRIVERS[fahrer], seed, live: true, endless: true, ...opts });
  const { game: g, log } = sim;
  const V = `Stream mit ${DRIVERS[fahrer].name}`;
  // von außen mitgeschrieben: wann wer raidet, wie die Zuschauerzahl springt, in welcher Lage und Mini Adams Miene
  const gross = [];
  const klein = [];
  let live = 0;
  const gross0 = g.raid.bind(g);
  g.raid = () => {
    gross0();
    gross.push({ t: g.t, live });
  };
  const klein0 = g.kleine.raid.bind(g.kleine);
  g.kleine.raid = () => {
    const vorher = g.viewers;
    const x = { t: g.t, lage: [g.tv && 'BrunnenTV', g.automat && 'Automat', g.gags.famila.laeuft && 'Großfamilie', g.funkloch > 0 && 'Funkloch'].filter(Boolean), miene: [], leute: 0 };
    const mood = g.onMood;
    g.onMood = (...a) => x.miene.push(a[0]);
    klein0();
    g.onMood = mood;
    x.sprung = g.viewers - vorher;
    klein.push(x);
  };
  const update = g.update.bind(g);
  g.update = (dt, ...rest) => {
    if (g.funkloch <= 0) live += dt;
    return update(dt, ...rest);
  };
  // Weiterfahren, bis auch nach dem letzten großen Raid noch ein kleiner gekommen ist.
  for (let i = 0; i < 150 * 6 && (gross.length < RAIDER.length || !(klein.at(-1)?.t > gross.at(-1)?.t)); i++) sim.step(10);
  ok(klein.at(-1)?.t > gross.at(-1)?.t, `${V}: Nach den großen kommt kein kleiner Raid mehr`);
  sim.step(8);
  summe.klein += klein.length;
  summe.gross += gross.length;
  summe.min += g.t / 60;

  // die großen: im Takt, dazwischen viele kleine. (Ein Wunsch aus dem Wunschbrunnen holt einen nach vorn, der Hausmeister
  // der Großfamilie hält ihn eine halbe Minute auf)
  ok(gross.length === RAIDER.length && g.crewT.raid === Infinity, `${V}: ${gross.length} große Raids in ${fmt(g.t / 60)} min`);
  gross.forEach((x, i) => {
    const wunsch = log.toast.some((m) => m.text.startsWith('⛲ Wunsch erfüllt: ein Raid von ') && m.t <= x.t && m.t > x.t - 10);
    const [von, bis] = i ? CREW.raid.every : CREW.raid.first;
    const nach = (x.live - (i ? gross[i - 1].live : 0)) / 60;
    ok((nach >= von - 0.02 || wunsch) && nach <= bis + 0.6, `${V}: Der ${i + 1}. große Raid kommt nach ${fmt(nach)} min`);
    if (!i) return;
    const dazwischen = klein.filter((y) => y.t > gross[i - 1].t && y.t < x.t).length;
    ok(dazwischen >= (wunsch ? 3 : 4), `${V}: nur ${dazwischen} kleine Raids zwischen zwei großen (${fmt(nach)} min)`);
  });

  // die kleinen
  const raider = new Map();
  for (const [i, x] of klein.entries()) {
    const W = `${V}, kleiner Raid ${i + 1} (${fmt(x.t / 60)} min)`;
    const da = (von, bis) => log.chat.filter((m) => m.t > x.t + von && m.t <= x.t + bis);
    const rand = log.toast.filter((m) => m.key === 'kleinraid' && Math.abs(m.t - x.t) < 0.01);
    const [, name, zahl] = /^🎥 Raid von (\S+): \+(\d+) Zuschauer$/u.exec(rand[0]?.text || '') || [];
    const n = Number(zahl);
    ok(rand.length === 1 && n >= K.n[0] && n <= K.n[1], `${W}: am Rand „${rand.map((m) => m.text).join(' | ')}“`);
    ok(Math.abs(x.sprung - n) < 1e-6, `${W}: ${n} Leute, die Zuschauerzahl springt um ${fmt(x.sprung)}`);
    ok(!x.lage.length, `${W}: mitten in ${x.lage.join(', ')}`);
    ok(x.miene.join() === 'happy', `${W}: Mini Adams Miene: ${x.miene.join(', ') || 'unbewegt'}`);
    ok(gross.every((y) => Math.abs(y.t - x.t) > K.abstand - 1), `${W}: dicht an einem großen Raid`);
    const texte = { name, n: fmtNum(n) };
    const aus = (topf) => topf.map((l) => fillTemplate(l, texte));
    const nora = da(-0.02, 0.02).filter((m) => m.bot === 'nora' && m.text === fillTemplate(CREW_LINES.kleinRaid, texte));
    ok(nora.length === 1, `${W}: Nora sagt ihn ${nora.length}× an`);
    ok(!raider.has(name), `${W}: ${name} war schon da`);
    raider.set(name, n);
    const gruss = da(0, 3).filter((m) => m.name === name);
    ok(gruss.length === 1 && aus(kleinHallo).includes(gruss[0].text), `${W}: Gruß ${gruss.map((m) => `„${m.text}“`).join(' | ') || 'fehlt'}`);
    const leute = da(2, 6).filter((m) => aus(kleinLeute).includes(m.text));
    ok(leute.length === (n < 20 ? 1 : n < 60 ? 2 : 3) && leute.every((m) => m.name !== name), `${W}: ${leute.length} Zeilen seiner ${n} Partypeople`);
    const antwort = da(5, 6).filter((m) => aus(kleinChat).includes(m.text) && m.name !== name);
    ok(antwort.length <= 1, `${W}: ${antwort.length} Antworten des Chats`);
    summe.antwort += antwort.length;
  }
  const leer = log.chat.find((m) => /\{(?:n|name)\}|undefined|NaN/.test(m.text));
  ok(!leer, `${V}: „${leer?.text}“`);

  // --- 6. der Abspann ---
  g.end('quit');
  const { text } = renderAbspann(g.over);
  const danke = thanksGroups(g.over.fans).find((x) => x.id === 'raids');
  ok(g.over.fans.raids.every((x) => x.n === 1), `${V}, Abspann: Ein Kanal hat mehrfach geraidet`);
  const [bester] = [...raider].filter(([, n]) => n >= K.pokal).sort((a, b) => b[1] - a[1])[0] ?? [];
  for (const [name, n] of raider) {
    const zeile = danke?.names.find((x) => x.name === name)?.what;
    ok(zeile === `1\u00a0Raid, ${n}\u00a0Gäste`, `${V}, Abspann: ${name} mit „${zeile}“ statt einem Raid mit ${n} Gästen`);
    ok(text.includes(`${name}: für erfolgreichen und netten Auftritt`) === (name === bester), `${V}, Abspann: falsche Pokalvergabe für ${name} mit ${n} Gästen`);
  }
  for (const { name } of RAIDER) ok(text.includes(`${name}: für erfolgreichen und netten Auftritt`), `${V}, Abspann: kein Pokal für ${name}`);
  ok(danke?.names.length === raider.size + RAIDER.length, `${V}, Abspann: ${danke?.names.length} Namen unter Raids statt ${raider.size + RAIDER.length}`);
}
ok(summe.antwort > summe.klein * 0.4, `Auf ${summe.klein} kleine Raids antwortet der Chat nur ${summe.antwort}×`);
console.log(`  im Stream, ${fmt(summe.min / 60)} h: ${summe.klein} kleine und ${summe.gross} große Raids, jeder mit Ansage, Gruß und Partypeople, dazu ${summe.antwort} Antworten des Chats`);

console.log(fails ? `kleine-test: ${fails} von ${checks} Prüfungen FEHLGESCHLAGEN` : `kleine-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
