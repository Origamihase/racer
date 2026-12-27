// So begeistert ist der Chat bei den drei großen Szenen: BrunnenTV, Automaten-TV und der Mitleidskauf, auf dem
// Weihnachtsmarkt wie im kleinen Laden. node tools/chatstimmung-test.mjs [--zeig]
//
// Der Eigentümer nach einer Testfahrt am 24.12.2026: „Bei Kaugummi-Automaten-TV oder beim Mitleidskauf muss die Stimmung
// des Chats genauso hoch wie bei Brunnen TV“. Bis dahin hob der Automat die Stimmung ein Viertel so stark wie der Ruf
// „Schöner Brunnen!“ und der Mitleidskauf ein Drittel, Zuschauer kamen kaum welche dazu, und wo der Chat bei BrunnenTV
// achtmal jubelte, schrieb er hier ein, zwei Zeilen.
//
// Gemessen wird am echten Stream (stream-sim.mjs), jede Szene mit drei Saaten. BrunnenTV ist der Maßstab:
//   1. Am Höhepunkt (der Ruf, der Ausgang der Wette, das Geld auf dem Tresen) steigen Stimmung, Zufriedenheit und
//      Zuschauer genauso. Die Zahl oben links leuchtet so lange, und am Ende steht am Rand, wie viele dazukamen.
//   2. Der Chat jubelt danach so viel wie bei BrunnenTV und fiebert vorher mit. Keine Zeile kommt in einer Szene
//      zweimal, und jede passt zu ihrem Moment: Gedrängt wird nur, solange nicht bezahlt ist.
//   3. Beim nächsten Mal klingt es anders: Eine Zeile kommt erst wieder, wenn der Vorrat durch ist.
//   4. Fragt jemand, warum die Stimmung so gut ist, hat das Sprachstudio zu jedem Anlass einen Satz.
//   5. Nimmt der Spieler beim Mitleidskauf etwas anderes, als der Chat gewählt hat, ist der enttäuscht, und die Stimmung
//      sinkt (der Eigentümer, 26.12.2026). Dann jubelt auch niemand.
//   6. Kleine Läden gibt es in fast jedem Ort, auch im echten Lageplan, und Mini Adam erkennt sie.
import { installDom } from './lib/fakedom.mjs';
installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { places, townLen, findPlace } = await import('../src/map/graph.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { buchtOf, autoTarget } = await import('../src/world/xxl/plan.js');
const { MARKT } = await import('../src/world/xxl/marktbucht.js');
const { automatOf } = await import('../src/world/xxl/kaugummi.js');
const { AUTOMATEN_TV, KG_TEXT, KG_WETTEN } = await import('../src/game/kaugummi.js');
const { CHEER } = await import('../src/game/economy.js');
const { untag } = await import('../src/game/parts/stream.js');
const { ZUFRIEDEN } = await import('../src/game/satisfaction.js');
const { Trip } = await import('../src/game/trip.js');
const { CHAT, GAGS, SCHOENER_BRUNNEN, STUDIO } = await import('../src/data.js');
const { EINKAEUFE, MITLEID_FUER, MITLEID_GEGEN } = await import('../src/data-funde.js');
const { MARKT_KAUF } = await import('../src/data-weihnachtsmarkt.js');
const { makeStream, mulberry32, DRIVERS } = await import('./stream-sim.mjs');

const zeig = process.argv.includes('--zeig');
let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('  FEHLER: ' + msg);
  }
};

const M = GAGS.mitleid;
const JUBEL = {
  brunnen: [...SCHOENER_BRUNNEN.chat, ...CHAT.brunnenJubel],
  automat: [...KG_TEXT.schoen, ...KG_TEXT.jubel],
  einkauf: [...EINKAEUFE.map((e) => e.c).filter(Boolean), ...M.ruf, ...M.chat, ...M.laden, ...MARKT_KAUF],
};
// was der Chat vor dem Höhepunkt dazu schreibt (im kleinen Laden kauft Mini Adam im Vorbeigehen, da gibt es kein Davor)
const DAVOR = {
  automat: [...KG_TEXT.ruf, ...KG_TEXT.los, ...AUTOMATEN_TV.chat, ...KG_TEXT.zieht, ...KG_TEXT.weiter],
  markt: M.vor,
};
/** Ist text eine Zeile aus liste ({t}, {n} und {d} sind Waren)? */
const ausListe = (liste) => {
  const muster = liste.map((e) => new RegExp('^' + e.t.split(/\{[tnd]\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+') + '$', 'u'));
  return (text) => muster.some((m) => m.test(text));
};
const [fuer, gegen] = [ausListe(MITLEID_FUER), ausListe(MITLEID_GEGEN)];
for (const l of [JUBEL, DAVOR]) for (const k in l) l[k] = new Set(l[k].map(untag));

/** Der erste Automat auf dem Weg in einen kleinen Ort: { sec, a }. */
function automatIn(name) {
  const alt = Math.random;
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  Math.random = alt;
  const ziel = findPlace(name);
  trip.setTarget(ziel);
  for (let s = trip.s, i = 0; i < 200_000; i++) {
    trip.update((s += 5), autoTarget(trip));
    const sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === ziel && !c.start);
    if (sec) return { sec, a: automatOf(sec) };
  }
  throw new Error(`kein Weg nach ${name}`);
}
const automat = automatIn('Borken (Hessen)');
MARKT.zeit = 'winter';
const city = createCityKit(W);
const durchfahrt = (p, l = townLen(p.pop)) => ({ kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + l, spotS: 1000 + Math.round(l * 0.6) });
const ortsplan = (sec) => townPlan(city, sec, 'winter');

const wette = (nr) => KG_WETTEN.find((w) => w.nr === nr);
// (drueckt: startet und zieht jede halbe Sekunde einmal; eilig: … vom ersten Bild an fünfmal in der Sekunde)
const kaugummi = (w, { drueckt = false, eilig = false, gewinnt = null, lang = false } = {}) => ({
  start: (g) => {
    g.money = 100;
    g.kaugummi.wettenFor = () => [w];
    if (lang) {
      // Wie in einer späteren Runde: noch fünf Karten vom ersten Stapel. Schnellster Chat,
      // keine Endmeldung der Stimme, niemand tippt. Der Chat muss die ganze Frist überbrücken.
      g.kaugummi.chatRnd = () => 0;
      for (let i = 0; i < KG_TEXT.los.length - 5; i++) g.kaugummi.pick(KG_TEXT.los);
      g.kaugummi.rede.angebotDurch = () => false;
    }
    const R = g.kaugummi.start(automat);
    if (gewinnt !== null) R.folge = Array.from({ length: 20 }, (_, i) => [gewinnt && i % 2 === 0 ? 'weiss' : 'blau']);
    return R;
  },
  tick: (g, i) => {
    if ((drueckt || eilig) && g.kaugummi.run?.phase === 'angebot') g.kaugummi.tippe('ja');
    if (drueckt && i % 15 === 0 && ['angebot', 'ziehen'].includes(g.kaugummi.run?.phase)) g.kaugummi.press();
    if (eilig && i % 6 === 0 && g.kaugummi.run) g.kaugummi.press();
  },
  laeuft: (g) => g.kaugummi.run,
  anlass: 'kaugummi', rand: 'Automaten-TV', jubel: JUBEL.automat, davor: DAVOR.automat,
});
/** Der Spieler nimmt den Wunsch des Chats, sek Sekunden nachdem der feststeht. */
const wunsch = (sek) => {
  let ab = null;
  return (g) => {
    const R = g.markt.run;
    if (R?.phase !== 'wahl' || !R.wahl.fertig) ab = null;
    else if (!R.wahl.fest && g.t - (ab ??= g.t) >= sek) g.markt.waehle({ ding: R.wahl.favorit });
  };
};
const markt = (tick) => ({
  start: (g) => {
    const sec = durchfahrt(places[findPlace('Berlin')]);
    const plan = ortsplan(sec);
    const b = buchtOf(sec);
    g.world.town = (s) => (s === sec ? { plan } : null);
    g.money = 60;
    Object.assign(g.player, { x: 9, s: (b.s0 + b.s1) / 2 });
    return g.markt.start({ sec, b });
  },
  tick,
  laeuft: (g) => g.markt.run,
  anlass: 'mitleid', rand: 'Mitleidskauf', jubel: JUBEL.einkauf, davor: DAVOR.markt,
});
// Jede Szene: so beginnt sie, so lange läuft sie, daran erkennt man den Höhepunkt (CHEER) und die Zeile am Rand, das
// schreibt der Chat danach und davor
const SZENEN = {
  BrunnenTV: {
    start: (g) => g.startBrunnenTV({ place: 165, name: places[165].name, goal: false }, { kind: 'stadt', place: 165, s0: 0, s1: 800, way: true }, { way: true }) !== false,
    laeuft: (g) => g.tv,
    anlass: 'brunnenTV', rand: 'BrunnenTV', jubel: JUBEL.brunnen,
  },
  // (neun Ziehungen, ohne die Uhr der vierten Wette, damit der Ausgang feststeht)
  'Automaten-TV, Wette gewonnen': kaugummi(wette(4), { drueckt: true, gewinnt: true }),
  'Automaten-TV, Wette verloren': kaugummi(wette(4), { drueckt: true, gewinnt: false }),
  'Automaten-TV, niemand drückt': kaugummi(wette(4)),
  'Automaten-TV, volle Frist mit angebrochenem Stapel': kaugummi(wette(4), { lang: true, gewinnt: false }),
  'Automaten-TV, eine einzige Ziehung': kaugummi(wette(1)),
  // (Codex, 24.12.2026: Nach gut zwei Sekunden war alles entschieden, und danach kam noch „Ganz schnell Automatenrunde!“)
  'Automaten-TV, eine Ziehung, so schnell es geht': kaugummi(wette(1), { eilig: true }),
  'Automaten-TV, zwanzig Ziehungen, so schnell es geht': kaugummi(wette(4), { eilig: true }),
  // (der Spieler nimmt, was der Chat will, sobald der abgestimmt hat, oder überlegt noch acht Sekunden)
  'Mitleidskauf auf dem Weihnachtsmarkt': markt(wunsch(0)),
  'Mitleidskauf auf dem Weihnachtsmarkt, er überlegt noch': markt(wunsch(8)),
  'Mitleidskauf im kleinen Laden': {
    // (erst einmal mitten in den nächsten Ort, bis vor einen Laden seines Lageplans)
    hin: (g) => {
      const sec = g.world.trip().section;
      if (sec.kind !== 'stadt' || g.tv || g.halt || g.navi.stopping) return false;
      if (!sec.probe) {
        sec.probe = { plan: ortsplan(sec) };
        g.world.town = (s) => s?.probe ?? null;
        g.gags.mitleid.next = Infinity; // (im Vorbeifahren kauft er noch nichts)
      }
      return !!g.gags.shopAt(sec, g.player.s - sec.s0);
    },
    start: (g) => {
      g.gags.mitleid.next = 0;
      g.money = 60;
      return true;
    },
    laeuft: (g) => !g.gags.mitleid.n,
    anlass: 'mitleid', rand: 'Mitleidskauf', jubel: JUBEL.einkauf,
  },
};

/** Eine Szene am stehenden Wagen, bis NACH Sekunden nach ihrem Ende: was der Höhepunkt bewegt und was der Chat schreibt. */
const NACH = 9;
function spiele(name, seed, X = SZENEN[name]) {
  const S = makeStream({ seed, driver: { ...DRIVERS.mittel } });
  const g = S.game;
  g.crewT.raid = Infinity; // (ein Raid brächte eigene Zuschauer mit)
  S.step(20);
  for (let i = 0; X.hin && !X.hin(g); i++) {
    if (i > 6000) throw new Error(`${name}: in zehn Minuten Fahrt kein einziger Laden am Weg`);
    S.step(0.1);
  }
  S.driver.cruise = 0;
  g.player.speed = 0;
  g.world.hold = g.world.release = () => {};
  const E = { name, seed, hoch: null, anlaesse: [], kurve: [] };
  const cheer = g.eco.cheer.bind(g.eco);
  g.eco.cheer = (k, ...a) => {
    E.anlaesse.push(k);
    if (k !== X.anlass) return cheer(k, ...a);
    const vorher = { t: g.t, zeilen: S.log.chat.length, ...g.eco.peek(), zufrieden: g.zufrieden.value, zuschauer: g.viewers };
    cheer(k, ...a);
    E.hoch = { ...vorher, nach: g.eco.peek() };
  };
  const t0 = g.t;
  if (!X.start(g)) throw new Error(`${name} beginnt nicht`);
  // Beim Einparken ersetzen die Stimmen die ersten Kauf-Rufe. Nur die
  // angekündigten Stimmen dieser Szene zählen, keine beliebigen Chat-Zahlen.
  const stimmen = (g.markt.run?.wahl?.stimmen ?? []).map((x) => x.t);
  let ende = null;
  let gewaehlt = null;
  for (let i = 0; ende === null || g.t < Math.max(ende, E.hoch.t) + NACH; i++) {
    X.tick?.(g, i);
    S.step(S.DT);
    if (gewaehlt === null && g.markt.run?.what) gewaehlt = g.t;
    if (ende === null && !X.laeuft(g)) ende = g.t;
    if (E.hoch) E.kurve.push({ t: g.t - E.hoch.t, zuschauer: g.viewers, zufrieden: g.zufrieden.value, leuchtet: g.viewersUpT > g.t });
    if (g.t - t0 > 120) throw new Error(`${name} endet nicht`);
  }
  const bei = (t) => E.kurve.find((k) => k.t >= t);
  // (danach: gezählt nach Zeilen, denn in dem Bild, in dem alles feststeht, schreibt auch jemand)
  const chat = S.log.chat.map((c, i) => ({ t: c.t - E.hoch.t, text: c.text, danach: i >= E.hoch.zeilen })).filter((c) => c.t >= t0 - E.hoch.t);
  const zu = (liste) => chat.filter((c) => liste?.has(c.text));
  const H = E.hoch;
  return Object.assign(E, {
    dauer: ende - t0,
    vorher: { mood: H.mood, hype: H.hype }, nach: H.nach,
    stimmung: (H.nach.mood - H.mood) / (1 - H.mood),
    hype: H.nach.hype - H.hype,
    zufrieden: bei(0).zufrieden - H.zufrieden,
    plus: bei(7).zuschauer - H.zuschauer,
    leuchtet: E.kurve.filter((k) => k.leuchtet).length * S.DT,
    rand: S.log.toast.filter((x) => x.t >= t0 && x.text.startsWith('📈')).map((x) => ({ t: x.t - ende, text: x.text })),
    jubel: zu(X.jubel),
    davor: chat.filter((c) => X.davor?.has(c.text) || stimmen.includes(c.text) || fuer(c.text)),
    beginn: t0 - H.t,
    chat, gewaehlt: gewaehlt - H.t, warum: { gut: g.eco.causes.up.einkauf || 0, schlecht: g.eco.causes.down.einkauf || 0 }, toasts: S.log.toast.filter((x) => x.t >= t0).map((x) => x.text),
  });
}
const zeile = (c) => `${c.t.toFixed(1)} s: ${c.text}`;

const laeufe = Object.fromEntries(Object.keys(SZENEN).map((name) => [name, [1, 2, 3].map((seed) => spiele(name, seed))]));
const mittel = (l, k) => l.reduce((x, e) => x + e[k], 0) / l.length;
const mass = laeufe.BrunnenTV;
for (const [name, laeufeDazu] of Object.entries(laeufe)) {
  console.log(`  ${name}: ${mittel(laeufeDazu, 'dauer').toFixed(1)} s, Stimmung +${Math.round(100 * mittel(laeufeDazu, 'stimmung'))} % des Rests, Zufriedenheit +${mittel(laeufeDazu, 'zufrieden').toFixed(1)}, Zuschauer ${laeufeDazu.map((e) => `+${Math.round(e.plus)}`).join('/')} nach 7 s, Jubel ${laeufeDazu.map((e) => e.jubel.length).join('/')}, davor ${laeufeDazu.map((e) => e.davor.length).join('/')} Zeilen`);
  for (const e of laeufeDazu) {
    const wo = `${name} (Saat ${e.seed})`;
    if (zeig) console.log([...e.davor, ...e.jubel].map((c) => `    ${zeile(c)}`).join('\n') + `\n    ${e.rand.map((x) => x.text)}`);
    // --- 1. Der Höhepunkt
    ok(Math.abs(e.stimmung - mass[0].stimmung) < 1e-6 && e.stimmung > 0.2, `${wo}: Die Stimmung steigt um ${(100 * e.stimmung).toFixed(1)} % des Rests, bei BrunnenTV um ${(100 * mass[0].stimmung).toFixed(1)} %`);
    ok(Math.abs(e.hype - mass[0].hype) < 1e-6, `${wo}: Hype +${e.hype}, bei BrunnenTV +${mass[0].hype}`);
    ok(Math.abs(e.zufrieden - ZUFRIEDEN.tv) < 0.3, `${wo}: Zufriedenheit +${e.zufrieden.toFixed(2)} statt +${ZUFRIEDEN.tv}`);
    ok(e.plus > 0.5 * mittel(mass, 'plus'), `${wo}: nach 7 s ${Math.round(e.plus)} Zuschauer mehr, bei BrunnenTV im Mittel ${Math.round(mittel(mass, 'plus'))}`);
    ok(Math.abs(e.leuchtet - mass[0].leuchtet) < 0.1 && e.leuchtet > 7, `${wo}: Die Zuschauerzahl leuchtet ${e.leuchtet.toFixed(1)} s`);
    const [rand] = e.rand;
    const n = Number(new RegExp(`^📈 ${SZENEN[name].rand}: \\+([\\d.]+) Zuschauer$`).exec(rand?.text)?.[1].replaceAll('.', ''));
    ok(e.rand.length === 1 && n > 0.4 * mittel(mass, 'plus') && rand.t < 5, `${wo}: Am Rand steht ${e.rand.map((x) => `„${x.text}“ (${x.t.toFixed(1)} s nach dem Ende)`).join(', ') || 'nichts'}`);
    // … und sonst drückt dabei nichts die Laune (bis dahin zählte eine verlorene Wette am Automaten als Dämpfer)
    ok(e.anlaesse.every((k) => CHEER[k][0] >= 0), `${wo}: ${e.anlaesse.filter((k) => CHEER[k][0] < 0)} drückt die Stimmung`);
    // --- 2. Der Chat: acht Zeilen in den sieben Sekunden nach dem Ruf, wie bei BrunnenTV
    const rein = e.jubel.filter((c) => c.t < 7);
    ok(rein.length >= mass[0].jubel.length - 1 && rein.length >= 7, `${wo}: ${rein.length} Zeilen Jubel, bei BrunnenTV ${mass[0].jubel.length}`);
    ok(e.jubel.every((c) => c.danach) && rein[0].t < 1.6, `${wo}: Der Jubel beginnt bei ${rein[0]?.t.toFixed(1)} s`);
    ok(name === 'BrunnenTV' || rein.every((c, i) => !i || c.t - rein[i - 1].t < 2.2), `${wo}: Der Jubel stockt: ${rein.map(zeile).join(' | ')}`);
    // (nur die Antwort auf „Schöner Automat. Automaten-TV?“ darf später kommen: Mini Adam fragt, wenn er zu Wort kommt)
    const zuSpaet = e.davor.filter((c) => c.danach && !AUTOMATEN_TV.chat.includes(c.text));
    ok(!zuSpaet.length, `${wo}: nach dem Höhepunkt noch „${zuSpaet[0]?.text}“`);
    if (SZENEN[name].davor) {
      // (ab der ersten Zeile, das ist beim Mitleidskauf meist die erste Stimme)
      const los = e.davor[0]?.t;
      ok(e.davor.filter((c) => c.t < los + 4.5).length >= (los < -4.5 ? 4 : 1), `${wo}: vorher nur ${e.davor.map(zeile).join(' | ')}`);
      const luecken = [...e.davor.map((c) => c.t), 0].map((t, i, l) => (i ? t - l[i - 1] : 0));
      ok(Math.max(...luecken) < 6, `${wo}: ${Math.max(...luecken).toFixed(1)} s lang schreibt vor dem Höhepunkt niemand etwas dazu`);
    }
    const alle = [...e.davor, ...e.jubel].map((c) => c.text);
    ok(name === 'BrunnenTV' || new Set(alle).size === alle.length, `${wo}: zweimal „${alle.find((t, i) => alle.indexOf(t) !== i)}“`);
  }
}
// Wo nur einmal gezogen wird, dreht niemand weiter
ok(laeufe['Automaten-TV, eine einzige Ziehung'].every((e) => !e.davor.some((c) => KG_TEXT.weiter.includes(c.text))), 'Automaten-TV mit einer Ziehung: Der Chat ruft „weiter“');

// --- 2b. Gegen den Chat: Noch während der Chat abstimmt oder erst danach nimmt der Spieler etwas anderes
for (const [wann, danach] of [['noch in der Abstimmung', false], ['danach', true]]) {
  for (const seed of [1, 2, 3]) {
    const wo = `Mitleidskauf gegen den Chat, ${wann} (Saat ${seed})`;
    const nimmt = (g) => g.markt.run?.phase === 'wahl' && g.markt.run.wahl.fertig === danach && !g.markt.run.wahl.fest && g.markt.waehle({ ding: (g.markt.run.wahl.favorit + 1) % g.markt.run.wahl.auswahl.length });
    const e = spiele(wo, seed, { ...markt(nimmt), anlass: 'mitleidGegen' });
    const boese = e.chat.filter((c) => gegen(c.text));
    if (zeig) console.log(`  ${wo}: gewählt bei ${e.gewaehlt.toFixed(1)} s, Zufriedenheit ${e.zufrieden.toFixed(1)}\n` + boese.map((c) => `    ${zeile(c)}`).join('\n'));
    ok(e.nach.mood < e.vorher.mood - 0.05 && e.nach.hype <= e.vorher.hype, `${wo}: Die Stimmung geht von ${e.vorher.mood.toFixed(2)} auf ${e.nach.mood.toFixed(2)}`);
    ok(Math.abs(e.zufrieden - ZUFRIEDEN.gegen) < 0.3, `${wo}: Zufriedenheit ${e.zufrieden.toFixed(2)} statt ${ZUFRIEDEN.gegen}`);
    ok(e.warum.schlecht > 0 && !e.warum.gut, `${wo}: Das Sprachstudio weiß nicht, woran es liegt (${JSON.stringify(e.warum)})`);
    ok(!e.anlaesse.includes('mitleid'), `${wo}: Der Kauf zählt trotzdem als Höhepunkt`);
    ok(boese.length >= 6 && boese[0].t - e.gewaehlt < 1.5 && boese.every((c) => c.t >= e.gewaehlt), `${wo}: enttäuscht ist der Chat ${boese.map(zeile).join(' | ')}`);
    ok(new Set(boese.map((c) => c.text)).size === boese.length, `${wo}: eine Zeile kommt zweimal`);
    const froh = e.chat.filter((c) => c.t >= e.gewaehlt && (JUBEL.einkauf.has(c.text) || DAVOR.markt.has(c.text) || fuer(c.text)) && !EINKAEUFE.some((x) => x.c && untag(x.c) === c.text));
    // (zum Ding selbst sagt einer etwas, was er nimmt, sieht man ja)
    ok(!froh.length, `${wo}: danach jubelt oder drängelt noch jemand: ${froh.map(zeile).join(' | ')}`);
    ok(!e.rand.length && e.toasts.some((t) => /^💔 Der Chat wollte /.test(t)), `${wo}: Am Rand steht ${e.toasts}`);
    ok(!e.chat.some((c) => /Produkt|\b[ABC]\b|\{/.test(c.text) && (gegen(c.text) || fuer(c.text))), `${wo}: Eine Ware hat keinen Namen`);
  }
}

// --- 3. Vier Runden Automaten-TV und drei Mitleidskäufe hintereinander: Jede Zeile kommt nur einmal
{
  const S = makeStream({ seed: 5, driver: { ...DRIVERS.mittel } });
  const g = S.game;
  const [jubel, einkauf] = [[], []];
  for (let i = 0; i < 4; i++) g.kaugummi.jubel(KG_TEXT.jubel, 4, 0, 1);
  const n0 = S.log.chat.length;
  S.step(2);
  jubel.push(...S.log.chat.slice(n0).map((c) => c.text).filter((t) => KG_TEXT.jubel.includes(t)));
  ok(jubel.length === 16 && new Set(jubel).size === 16, `vier Runden Automaten-TV: ${new Set(jubel).size} verschiedene von ${jubel.length} Jubelzeilen`);
  const n1 = S.log.chat.length;
  for (let i = 0; i < 3; i++) g.gags.jubel({ t: 'etwas' }, (l) => !MARKT_KAUF.includes(l));
  S.step(8);
  einkauf.push(...S.log.chat.slice(n1).map((c) => c.text).filter((t) => M.chat.includes(t) || M.laden.includes(t)));
  ok(einkauf.length === 15 && new Set(einkauf).size === 15, `drei Mitleidskäufe: ${new Set(einkauf).size} verschiedene von ${einkauf.length} Jubelzeilen`);
}

// --- 4. „Die Stimmung ist gut.“ Und warum? Das Sprachstudio kennt zu jedem Anlass (economy.js why) einen Satz
for (const [k, [stimmung, , anlass]] of Object.entries(CHEER)) {
  if (!anlass) continue;
  const saetze = STUDIO.why[stimmung > 0 ? 'up' : 'down'][anlass];
  ok(saetze?.length >= 2, `${k}: zum Anlass „${anlass}“ hat das Sprachstudio keinen Satz`);
}
ok(['brunnenTV', 'kaugummi', 'mitleid'].map((k) => CHEER[k][2]).join() === 'brunnen,automat,einkauf', 'Das Sprachstudio nennt BrunnenTV, Automaten-TV und den Mitleidskauf nicht beim Namen');

// --- 6. Der Mitleidskauf im echten Lageplan jedes fünften Orts: Steht der Wagen irgendwo in einem Ort, ist oft ein Laden
// daneben. (24.12.2026: Seit die Häuser nach Bauweise heißen, „shopBakery@barock“, erkannte er in 303 von 427 Orten keinen)
{
  const { gags } = makeStream({ seed: 1, driver: { ...DRIVERS.mittel } }).game;
  const orte = places.filter((p, i) => i % 5 === 0);
  const ohne = [];
  for (const p of orte) {
    const sec = durchfahrt(p);
    const plan = ortsplan(sec);
    gags.g = { world: { town: () => ({ plan }) } };
    let mit = 0;
    for (let u = 5; u < sec.s1 - sec.s0; u += 5) if (gags.shopAt(sec, u)) mit++;
    if (!mit) ohne.push(p.key);
  }
  console.log(`  Kleine Läden: in ${orte.length - ohne.length} von ${orte.length} Orten`);
  ok(ohne.length < 0.25 * orte.length, `kein kleiner Laden für einen Mitleidskauf in ${ohne.length} von ${orte.length} Orten: ${ohne.slice(0, 12).join(', ')} …`);
}

console.log(fails ? `\n${fails} von ${checks} Prüfungen fehlgeschlagen` : `Chat-Stimmung: ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
