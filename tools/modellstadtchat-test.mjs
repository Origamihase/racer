// Prüft, was der Chat in der SkylineTV-LIVE-Stadt sagt (src/data-modellstadt.js, src/game/modellstadtchat.js), an ihrem
// Lageplan wie im Spiel: node tools/modellstadtchat-test.mjs
// - Vorrat: Zu jeder Szene am Straßenrand gibt es Zeilen, keine steht doppelt, jede Vorlage ist nach dem Füllen fertig, und
//   die Namen der Straßen sind richtig gebeugt („in die Sven-Gasse“, „Im Kante-Weg“).
// - Im Moment: Eine Zeile kommt nur, solange ihre Szene voraus und nah genug ist, dass man sie sieht; eine zu einem Straßen-
//   schild nennt eins, das gerade kommt, mit seiner Nummer. Nichts zu dem, was schon vorbei ist, auch nicht nach einem Sprung.
// - Wer schreibt: Ein Stammgast freut sich nur, wenn er zuschaut, und nur an seinem eigenen Schild; niemand grüßt sich
//   selbst. Die Discord-Fans sind echte Leute: Von ihnen kommt hier nur ihr Herz, an ihrer Straße und nur, wenn sie da sind.
// - Maß: jede Zeile höchstens einmal je Stream, dazwischen Pausen, still in einer Folge und beim Laden, kein Wort in
//   anderen Orten. Über viele Streams kommt jede Zeile vor.
// - Eigener Zufall: Nichts davon zieht aus Math.random, dieselbe Saat gibt denselben Chat.
import { installDom } from './lib/fakedom.mjs';

installDom();
const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { townPlan } = await import('../src/world/xxl/towns.js');
const { places, townLen } = await import('../src/map/graph.js');
const { postAt } = await import('../src/map/parks.js');
const { MODELLSTADT } = await import('../src/world/kit/ortsprofil.js');
const { SZENEN, RIESE } = await import('../src/world/kit/modellstadt-plan.js');
const { FANS, STRASSEN_ZIEL, zuschauerStrassen } = await import('../src/world/kit/modellstadt.js');
const { MODELL_CHAT, MODELL_STRASSEN } = await import('../src/data-modellstadt.js');
const { DISCORD_HERZEN } = await import('../src/data-discord.js');
const { STAMM, viewerNameAt } = await import('../src/data.js');
const { ModellstadtChat, MODELLCHAT, strassenWorte } = await import('../src/game/modellstadtchat.js');
const { StreamGags } = await import('../src/game/gags.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (cond) return;
  fails++;
  if (fails <= 40) console.error('FEHLER: ' + msg);
};

const ort = places.find((p) => p.key === MODELLSTADT);
const LEN = townLen(ort.pop);
const S0 = 60480;
const sec = { kind: 'stadt', place: ort.i, s0: S0, s1: S0 + LEN };
const plan = townPlan(createCityKit(W), { ...sec, spotS: S0 + 720, postAt: postAt(ort.i, LEN, 720) });
const schilder = plan.texts.filter((t) => t.name === 'streetSign').map((t, i) => ({ u: -t.z, nr: i + 1, ...zuschauerStrassen(i + 1)[i] }));

// --- 1. Vorrat ------------------------------------------------------------------------------------------------------
const BESONDERE = ['einfahrt', 'schatten', 'riese', 'wegweiser'];
for (const s of SZENEN) ok(MODELL_CHAT[s.name]?.length >= 2, `${s.name}: keine Zeilen im Chat`);
for (const k of Object.keys(MODELL_CHAT)) ok(BESONDERE.includes(k) || SZENEN.some((s) => s.name === k), `Zeilen zu ${k}: Diese Szene gibt es nicht`);
const alle = [...Object.values(MODELL_CHAT), ...Object.values(MODELL_STRASSEN)].flat();
ok(new Set(alle).size === alle.length, 'eine Zeile steht doppelt im Vorrat');
for (const l of [...Object.values(MODELL_CHAT), MODELL_STRASSEN.eigene].flat()) ok(!/[{}]/.test(l), `Platzhalter ohne Angabe: ${l}`);
for (const l of [...MODELL_STRASSEN.gruss, ...MODELL_STRASSEN.zahl]) ok(/\{(strasse|in|wo|nr)\}/.test(l) && !/\{(?!(strasse|in|wo|nr|rest)\})/.test(l), `Straßenzeile ohne Straße oder mit fremdem Platzhalter: ${l}`);
for (const { strasse } of zuschauerStrassen(60)) {
  const w = strassenWorte(strasse);
  const weiblich = /(Straße|Allee|Gasse)$/.test(strasse);
  ok(w.in === (weiblich ? 'in die ' : 'in den ') + strasse && w.wo === (weiblich ? 'In der ' : 'Im ') + strasse && /(Straße|Allee|Gasse|Weg|Ring|Damm)$/.test(strasse), `Beugung: ${w.in} / ${w.wo}`);
}

// --- 2. Fahrten durch die Stadt -------------------------------------------------------------------------------------
// Math.random gesperrt: Der Chat würfelt nur mit seiner eigenen Folge
const echt = Math.random;
Math.random = () => {
  throw new Error('Math.random');
};
/** Ein Spiel, gerade so viel davon, wie der Chat braucht; g.said: { t, u, name, text }. */
function spiel({ stamm = [], discord = [], town = () => ({ plan }), place = ort.i } = {}) {
  const g = { t: 0, tv: null, charging: null, player: { s: S0 - 400 }, queue: [], said: [], stamm: { here: stamm }, discord: { here: discord.map((name) => ({ name })) } };
  const hier = { ...sec, place };
  g.world = { trip: () => ({ cur: { sections: [hier] } }), town };
  g.later = (d, fn) => g.queue.push({ at: g.t + d, fn });
  g.ui = { chat: (c) => g.said.push({ t: g.t, u: g.player.s - S0, ...c }) };
  g.chat = new ModellstadtChat(g);
  g.tick = (kmh, dt = 1 / 30) => {
    g.t += dt;
    g.player.s += (kmh / 3.6) * dt;
    g.chat.update();
    const dran = g.queue.filter((q) => q.at <= g.t);
    g.queue = g.queue.filter((q) => q.at > g.t);
    for (const q of dran.sort((a, b) => a.at - b.at)) q.fn();
  };
  /** Einmal ganz hindurch; mitte(g) vor jedem Bild. */
  g.fahrt = (kmh, mitte = () => {}) => {
    g.player.s = S0 - 400;
    while (g.player.s < S0 + LEN + 60) {
      mitte(g);
      g.tick(kmh);
    }
  };
  return g;
}

// wo die Mitte einer Szene ist (m ab Ortsbeginn); einfahrt und schatten gehören zur Brücke am Ortsanfang
const mitteVon = (art) => {
  if (art === 'einfahrt' || art === 'schatten') return 14;
  if (art === 'riese') return RIESE.u;
  if (art === 'wegweiser') return -plan.items.find((it) => it.name.startsWith('msWegweiser')).z;
  return -plan.items.find((it) => it.name === art).z;
};
const artVon = new Map(Object.entries(MODELL_CHAT).flatMap(([k, ls]) => ls.map((l) => [l, k])));
const SEITE = Object.fromEntries(SZENEN.map((s) => [s.name, s.side]));
// so weit voraus darf eine Szene beim Erscheinen der Zeile höchstens noch sein (der große Mini Adam überragt die Stadt)
const WEIT = { riese: 155, einfahrt: 65, schatten: 65 };
const kommt = new Map(); // Zeile (Vorlage) → wie oft
const vorlagen = [...MODELL_STRASSEN.gruss, ...MODELL_STRASSEN.zahl].map((l) => [l, new RegExp('^' + l.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(?<$1>.+?)') + '$', 'u')]);
let zeilen = 0;
let fahrten = 0;
const SAATEN = 160;
for (let saat = 1; saat <= SAATEN; saat++) {
  const kmh = [30, 50, 50, 70, 100][saat % 5];
  // jede Saat andere Gäste
  const stamm = STAMM.filter((_, i) => (saat * 7 + i * 5) % 4 === 0);
  const discord = FANS.filter((_, i) => (saat * 3 + i * 5) % 3 === 0);
  const g = spiel({ stamm, discord });
  g.chat.reset(saat);
  // zwei Durchfahrten in einem Stream
  g.fahrt(kmh);
  const erste = g.said.length;
  g.fahrt(kmh);
  fahrten += 2;
  zeilen += g.said.length;
  const wo = `Saat ${saat}, ${kmh} km/h`;
  ok(erste >= 6 && erste <= 26, `${wo}: ${erste} Zeilen in einer Durchfahrt`);
  const gesagt = new Set();
  let vorige = null;
  for (const c of g.said) {
    ok(c.gag === true && typeof c.text === 'string' && !/[{}]|undefined|NaN/.test(c.text), `${wo}: unfertige Zeile „${c.text}“`);
    if (c.text === '❤') {
      const s = schilder.find((q) => q.name === c.name);
      ok(s && DISCORD_HERZEN.includes(c.name) && discord.includes(c.name), `${wo}: Herz von ${c.name}, der nicht da ist oder keins geschickt hat`);
      ok(s && s.u - c.u > 0 && s.u - c.u <= MODELLCHAT.schild + 1, `${wo}: Herz von ${c.name} ${Math.round(s ? s.u - c.u : NaN)} m vor seiner Straße`);
      continue;
    }
    ok(!FANS.includes(c.name), `${wo}: Dem Discord-Fan ${c.name} wird eine Zeile in den Mund gelegt („${c.text}“)`);
    // Pause vor jeder Zeile (sie steht 0,2 bis 0,8 s später im Chat); nur ein Stammgast an seinem Schild platzt dazwischen,
    // seine Straße kommt nur einmal
    if (!MODELL_STRASSEN.eigene.includes(c.text)) {
      if (vorige) ok(c.t - vorige.t >= MODELLCHAT.pause - 0.65, `${wo}: „${c.text}“ ${(c.t - vorige.t).toFixed(1)} s nach der Zeile davor`);
      vorige = c;
    }
    const art = artVon.get(c.text);
    if (art) {
      const weg = mitteVon(art) - c.u;
      // links steht eine Szene weiter weg und verschwindet früher am Rand der Scheibe
      const min = art === 'riese' ? 90 : SEITE[art] < 0 ? 18 : 8;
      ok(weg >= min && weg <= (WEIT[art] ?? 46), `${wo}: „${c.text}“ kommt ${Math.round(weg)} m vor ${art}`);
      ok(!gesagt.has(c.text), `${wo}: „${c.text}“ zweimal in einem Stream`);
      gesagt.add(c.text);
      kommt.set(c.text, (kommt.get(c.text) ?? 0) + 1);
      continue;
    }
    if (MODELL_STRASSEN.eigene.includes(c.text)) {
      const s = schilder.find((q) => q.name === c.name);
      ok(s && stamm.some((x) => x.name === c.name), `${wo}: ${c.name} jubelt über die eigene Straße, ist aber nicht da`);
      ok(s && s.u - c.u > 5 && s.u - c.u <= MODELLCHAT.schild + 1, `${wo}: ${c.name} jubelt ${Math.round(s ? s.u - c.u : NaN)} m vor der eigenen Straße`);
      ok(!gesagt.has(c.text), `${wo}: „${c.text}“ zweimal in einem Stream`);
      gesagt.add(c.text);
      kommt.set(c.text, (kommt.get(c.text) ?? 0) + 1);
      continue;
    }
    const treffer = vorlagen.map(([l, re]) => [l, re.exec(c.text)]).find(([, m]) => m);
    ok(!!treffer, `${wo}: „${c.text}“ steht in keinem Vorrat`);
    if (!treffer) continue;
    const [l, { groups: q }] = treffer;
    // welches Schild gemeint ist: das nächste voraus
    const s = schilder.find((x) => x.u - c.u > 2 && x.u - c.u <= MODELLCHAT.schild + 1 && ((q.nr && +q.nr === x.nr) || (q.strasse ?? q.in ?? q.wo ?? '').endsWith(x.strasse)));
    ok(!!s, `${wo}: „${c.text}“ bei ${Math.round(c.u)} m, dort kommt dieses Schild nicht`);
    if (!s) continue;
    if (q.rest) ok(+q.rest === STRASSEN_ZIEL - s.nr, `${wo}: „${c.text}“, es fehlen ${STRASSEN_ZIEL - s.nr}`);
    ok(s.name !== c.name, `${wo}: ${c.name} grüßt die eigene Straße`);
    ok(!STAMM.some((x) => x.name === s.name), `${wo}: „${c.text}“ über die Straße eines Stammgasts`);
    ok(!gesagt.has(l), `${wo}: „${l}“ zweimal in einem Stream`);
    gesagt.add(l);
    kommt.set(l, (kommt.get(l) ?? 0) + 1);
  }
}
for (const l of alle) ok(kommt.has(l), `„${l}“ kam in ${fahrten} Durchfahrten nie`);

// --- 3. Dieselbe Saat, derselbe Chat; eine andere, ein anderer ------------------------------------------------------
{
  const lauf = (saat) => {
    const g = spiel({ stamm: STAMM.slice(0, 5), discord: FANS.slice(0, 6) });
    g.chat.reset(saat);
    g.fahrt(50);
    return JSON.stringify(g.said);
  };
  ok(lauf(5) === lauf(5), 'dieselbe Saat gibt einen anderen Chat');
  ok(new Set([1, 2, 3, 4, 5].map(lauf)).size === 5, 'verschiedene Saaten geben denselben Chat');
}

// Niemand grüßt in seine eigene Straße, auch wenn der Zufall gerade ihn trifft
{
  const g = spiel();
  g.chat.rnd = () => 0.4;
  const selbst = viewerNameAt(Math.floor(0.4 * 997));
  g.chat.schreibt(MODELL_STRASSEN.gruss, strassenWorte('Prüf-Weg'), null, selbst);
  for (let i = 0; i < 60; i++) g.tick(0);
  ok(g.said.length === 1 && g.said[0].name !== selbst, `${selbst} grüßt die eigene Straße`);
}

// --- 4. Still, wo er still sein soll --------------------------------------------------------------------------------
{
  for (const [was, setze] of [['in einer Folge', (g, an) => (g.tv = an ? {} : null)], ['beim Laden', (g, an) => (g.charging = an ? {} : null)]]) {
    const g = spiel({ stamm: STAMM, discord: FANS });
    g.chat.reset(9);
    g.fahrt(50, () => setze(g, true));
    ok(!g.said.length, `${was} schreibt der Chat zur Stadt: ${g.said.map((c) => c.text).slice(0, 3)}`);
  }
  // ein anderer Ort
  const g = spiel({ stamm: STAMM, discord: FANS, place: places.find((p) => p.name === 'Hamburg').i });
  g.chat.reset(9);
  g.fahrt(50);
  ok(!g.said.length, `in Hamburg schreibt der Chat zur SkylineTV-LIVE-Stadt: ${g.said.map((c) => c.text).slice(0, 3)}`);
  // die Stadt steht erst, wenn der Wagen schon mitten darin ist (Sprung): Nichts wird nachgeholt
  let da = false;
  const h = spiel({ stamm: STAMM, discord: FANS, town: () => (da ? { plan } : null) });
  h.chat.reset(9);
  h.fahrt(50, () => (da ||= h.player.s > S0 + 600));
  ok(h.said.length > 0 && h.said.every((c) => c.u >= 600), `Die Stadt steht ab 600 m, der Chat schreibt bei ${h.said.map((c) => Math.round(c.u)).slice(0, 5)} m`);
  // Sprung nach vorn (Prüfansicht, Fähre): keine Zeilen zu allem dazwischen
  const j = spiel({ stamm: STAMM, discord: FANS });
  j.chat.reset(9);
  j.player.s = S0 - 100;
  j.tick(50);
  j.player.s = S0 + 900;
  j.tick(50);
  for (let i = 0; i < 60; i++) j.tick(0);
  ok(j.said.length <= 1, `nach einem Sprung kommen ${j.said.length} Zeilen auf einmal`);
}

// --- 5. Im Spiel: Die Running Gags fahren ihn mit -------------------------------------------------------------------
{
  const g = spiel({ stamm: STAMM.slice(0, 6), discord: FANS });
  const gags = new StreamGags(g);
  ok(gags.modell instanceof ModellstadtChat && gags.modell.g === g, 'StreamGags hat keinen Chat für die SkylineTV-LIVE-Stadt');
  const r = gags.modell.rnd;
  gags.reset(77);
  ok(gags.modell.rnd !== r, 'Ein neuer Stream sät den Chat der SkylineTV-LIVE-Stadt nicht neu');
  const update = StreamGags.prototype.update.toString();
  ok(/this\.modell\.update\(\)/.test(update), 'StreamGags.update ruft den Chat der SkylineTV-LIVE-Stadt nicht auf');
}
Math.random = echt;

const haeufig = [...kommt.values()];
console.log(`modellstadtchat-test: ${alle.length} Zeilen, ${fahrten} Durchfahrten mit im Mittel ${(zeilen / fahrten).toFixed(1)} Zeilen, jede Zeile kam ${Math.min(...haeufig)}- bis ${Math.max(...haeufig)}-mal; ${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
