// Prüft, was der Chat in der SkylineTV-LIVE-Stadt sagt (src/data-modellstadt.js, src/game/modellstadtchat.js), an ihrem
// Lageplan wie im Spiel: node tools/modellstadtchat-test.mjs
// - Vorrat: Zu jeder Szene am Straßenrand gibt es Zeilen, keine steht doppelt, jede Vorlage ist nach dem Füllen fertig, und
//   die Namen der Straßen sind richtig gebeugt („in die Sven-Gasse“, „Im Kante-Weg“).
// - Im Moment: Eine Zeile kommt nur, solange ihre Szene voraus und nah genug ist, dass man sie sieht; eine zu einem Straßen-
//   schild nennt eins, das gerade kommt, mit seiner Nummer. Das gilt bei jedem Tempo bis zum schnellsten Wagen, beim
//   Beschleunigen und beim Bremsen: Wer schneller fährt, bekommt sie früher und kann sie noch lesen. Nichts zu dem, was
//   schon vorbei ist, auch nicht, wenn der Wagen springt, während jemand schreibt.
// - Wer schreibt: Ein Stammgast freut sich nur, wenn er zuschaut, und nur an seinem eigenen Schild; niemand grüßt sich
//   selbst. Die Discord-Fans sind echte Leute: Von ihnen kommt hier nur, was sie wirklich geschickt haben, ihr Herz oder
//   ihr Daumen, an ihrer Straße und nur, wenn sie da sind. Ein Mod trägt auch dabei sein Abzeichen.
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
const { stelleFest } = await import('./lib/festkleider.mjs');
const { FANS, STRASSEN_ZIEL, zuschauerStrassen } = await import('../src/world/kit/modellstadt.js');
const { MODELL_CHAT, MODELL_STRASSEN } = await import('../src/data-modellstadt.js');
const { DISCORD_HERZEN, DISCORD_VIPS } = await import('../src/data-discord.js');
const { CREW, STAMM, viewerNameAt } = await import('../src/data.js');
const { VMAX_KMH } = await import('../src/game/player.js');
const { ModellstadtChat, MODELLCHAT, strassenWorte } = await import('../src/game/modellstadtchat.js');
const { StreamGags } = await import('../src/game/gags.js');
const { StreamPart } = await import('../src/game/parts/stream.js');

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
// Die Stadt im Sommer und im Advent (dann stehen Weihnachtsbäume zum Verkauf, modellstadt-plan.js zeit); plan: durch welche
// der Wagen gerade fährt
const stadt = createCityKit(W);
const [SOMMER, ADVENT] = ['', 'advent'].map((zeit) => {
  stelleFest(zeit);
  return townPlan(stadt, { ...sec, spotS: S0 + 720, postAt: postAt(ort.i, LEN, 720) });
});
stelleFest('');
let plan = SOMMER;
const schilder = plan.texts.filter((t) => t.name === 'streetSign').map((t, i) => ({ u: -t.z, nr: i + 1, ...zuschauerStrassen(i + 1)[i] }));

// --- 1. Vorrat ------------------------------------------------------------------------------------------------------
const BESONDERE = ['einfahrt', 'schatten', 'riese', 'wegweiser'];
// eine lange Szene hat mehrere Stellen, jede mit eigenen Zeilen: Stelle → [Szene, m ab ihrer Mitte]
const TEILE = Object.fromEntries(SZENEN.filter((s) => s.teile).flatMap((s) => Object.entries(s.teile).map(([art, du]) => [art, [s, du]])));
for (const [art, [s, du]] of Object.entries(TEILE)) ok(MODELL_CHAT[art]?.length >= 2 && Math.abs(du) < s.w / 2, `${s.name}: Stelle ${art} ohne Zeilen oder außerhalb der Szene`);
for (const s of SZENEN) ok(MODELL_CHAT[s.name]?.length >= 2, `${s.name}: keine Zeilen im Chat`);
for (const k of Object.keys(MODELL_CHAT)) ok(BESONDERE.includes(k) || TEILE[k] || SZENEN.some((s) => s.name === k), `Zeilen zu ${k}: Diese Szene gibt es nicht`);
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
// welcher Discord-Fan welche Reaktion geschickt hat (die übrigen haben nur geantwortet)
const REAKTION = new Map([...DISCORD_HERZEN.map((name) => [name, '❤']), ...DISCORD_VIPS.filter((f) => f.reaktion).map((f) => [f.name, f.reaktion])]);
const ZEICHEN = new Set(REAKTION.values());
/** Ein Spiel, gerade so viel davon, wie der Chat braucht; g.said: { t, u, v, name, text }. */
function spiel({ stamm = [], discord = [], town = () => ({ plan }), place = ort.i } = {}) {
  const g = { t: 0, tv: null, charging: null, player: { s: S0 - 400, speed: 0 }, queue: [], said: [], stamm: { here: stamm }, discord: { here: discord.map((name) => ({ name, reaktion: REAKTION.get(name) })) }, crewBadge: StreamPart.prototype.crewBadge };
  g.sec = { ...sec, place };
  g.cur = { sections: [g.sec] };
  g.world = { trip: () => ({ cur: g.cur }), town };
  g.later = (d, fn) => g.queue.push({ at: g.t + d, fn });
  g.ui = { chat: (c) => g.said.push({ t: g.t, u: g.player.s - S0, v: g.player.speed, ...c }) };
  g.chat = new ModellstadtChat(g);
  // ein Bild wie im Spiel (Game.update): fahren, was jetzt fällig ist, dann die Running Gags
  g.tick = (kmh, dt = 1 / 30) => {
    g.t += dt;
    g.player.speed = kmh / 3.6;
    g.player.s += g.player.speed * dt;
    const dran = g.queue.filter((q) => q.at <= g.t);
    g.queue = g.queue.filter((q) => q.at > g.t);
    for (const q of dran.sort((a, b) => a.at - b.at)) q.fn();
    g.chat.update();
  };
  /** Einmal ganz hindurch, kmh: das Tempo oder eine Funktion (g) => Tempo; mitte(g) vor jedem Bild. */
  g.fahrt = (kmh, mitte = () => {}) => {
    g.player.s = S0 - 400;
    while (g.player.s < S0 + LEN + 60) {
      mitte(g);
      g.tick(typeof kmh === 'function' ? kmh(g) : kmh);
    }
  };
  return g;
}

// wo die Mitte einer Szene ist (m ab Ortsbeginn); einfahrt und schatten gehören zur Brücke am Ortsanfang
const mitteVon = (art) => {
  if (art === 'einfahrt' || art === 'schatten') return 14;
  if (art === 'riese') return RIESE.u;
  if (art === 'wegweiser') return -plan.items.find((it) => it.name.startsWith('msWegweiser')).z;
  const [szene, du] = TEILE[art] ?? [{ name: art }, 0];
  return -plan.items.find((it) => it.name === szene.name).z + du;
};
const artVon = new Map(Object.entries(MODELL_CHAT).flatMap(([k, ls]) => ls.map((l) => [l, k])));
const SEITE = Object.fromEntries([...SZENEN.map((s) => [s.name, s.side]), ...Object.entries(TEILE).map(([art, [s]]) => [art, s.side])]);
// So weit voraus darf eine Szene beim Erscheinen der Zeile bei 50 km/h höchstens noch sein (der große Mini Adam überragt
// die Stadt). Wer schneller fährt, ist auch schneller da: Er erreicht sie nach höchstens 2,2 Sekunden.
const WEIT = { riese: 155, einfahrt: 65, schatten: 65 };
const SCHILD_WEIT = 31;
const weitBei = (m, v) => Math.max(m + Math.max(0, v - 50 / 3.6) * 0.6, v * 2.2);
const vorlagen = [...MODELL_STRASSEN.gruss, ...MODELL_STRASSEN.zahl].map((l) => [l, new RegExp('^' + l.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(?<$1>.+?)') + '$', 'u')]);
const reagiert = new Set(); // wer an seinem Schild sein Herz oder seinen Daumen geschickt hat
/**
 * Steht die Zeile c im richtigen Moment und beim Richtigen im Chat? v: das höchste Tempo (m/s), seit jemand an ihr schrieb.
 * Gibt ihre Vorlage und den Weg (m) bis dorthin zurück.
 */
function pruefeZeile(c, wo, stamm, discord, v = c.v) {
  ok(c.gag === true && typeof c.text === 'string' && !/[{}]|undefined|NaN/.test(c.text), `${wo}: unfertige Zeile „${c.text}“`);
  const schild = (s, was) => {
    const weg = s ? s.u - c.u : NaN;
    ok(weg >= 8 && weg <= weitBei(SCHILD_WEIT, v), `${wo}: ${was} ${Math.round(weg)} m vor dem Straßenschild (${Math.round(c.v * 3.6)} km/h)`);
    return weg;
  };
  ok((c.badge === 'MOD') === CREW.mods.includes(c.name), `${wo}: ${c.name} mit dem Abzeichen ${c.badge ?? 'keins'}`);
  if (ZEICHEN.has(c.text)) {
    ok(REAKTION.get(c.name) === c.text && discord.includes(c.name), `${wo}: ${c.text} von ${c.name}, der nicht da ist oder das nicht geschickt hat`);
    reagiert.add(c.name);
    return { l: null, weg: schild(schilder.find((q) => q.name === c.name), `${c.text} von ${c.name}`) };
  }
  ok(!FANS.includes(c.name), `${wo}: Dem Discord-Fan ${c.name} wird eine Zeile in den Mund gelegt („${c.text}“)`);
  const art = artVon.get(c.text);
  if (art) {
    const weg = mitteVon(art) - c.u;
    // links steht eine Szene weiter weg und verschwindet früher am Rand der Scheibe
    const min = art === 'riese' ? 90 : SEITE[art] < 0 ? 18 : 8;
    ok(weg >= min && weg <= weitBei(WEIT[art] ?? 46, v), `${wo}: „${c.text}“ kommt ${Math.round(weg)} m vor ${art} (${Math.round(c.v * 3.6)} km/h)`);
    return { l: c.text, weg };
  }
  if (MODELL_STRASSEN.eigene.includes(c.text)) {
    ok(stamm.some((x) => x.name === c.name), `${wo}: ${c.name} jubelt über die eigene Straße, ist aber nicht da`);
    return { l: c.text, weg: schild(schilder.find((q) => q.name === c.name), `${c.name} jubelt`) };
  }
  const treffer = vorlagen.map(([l, re]) => [l, re.exec(c.text)]).find(([, m]) => m);
  ok(!!treffer, `${wo}: „${c.text}“ steht in keinem Vorrat`);
  if (!treffer) return { l: null, weg: NaN };
  const [l, { groups: q }] = treffer;
  // welches Schild gemeint ist
  const s = schilder.find((x) => (q.nr ? +q.nr === x.nr : (q.strasse ?? q.in ?? q.wo).endsWith(x.strasse)));
  const weg = schild(s, `„${c.text}“`);
  if (s && q.rest) ok(+q.rest === STRASSEN_ZIEL - s.nr, `${wo}: „${c.text}“, es fehlen ${STRASSEN_ZIEL - s.nr}`);
  ok(s?.name !== c.name, `${wo}: ${c.name} grüßt die eigene Straße`);
  ok(!STAMM.some((x) => x.name === s?.name), `${wo}: „${c.text}“ über die Straße eines Stammgasts`);
  return { l, weg };
}

const kommt = new Map(); // Zeile (Vorlage) → wie oft
let zeilen = 0;
let fahrten = 0;
// jede Saat andere Gäste
const gaeste = (saat) => ({ stamm: STAMM.filter((_, i) => (saat * 7 + i * 5) % 4 === 0), discord: FANS.filter((_, i) => (saat + i * 5) % 3 === 0) });
// bis zum schnellsten Wagen: voll ausgebaut und mit Bananensaft (player.js vmax)
const TOP = VMAX_KMH.at(-1) * 1.08;
const TEMPI = [30, 50, 50, 70, 100, 50, 140, 180, TOP];
// (danach so lange weiter, bis jede Zeile einmal dran war: Die seltensten kommen in 270 Saaten im Mittel fünfmal, und mit
// etwas Pech fehlt eine)
const SAATEN = 270;
for (let saat = 1; saat <= SAATEN || (saat <= 5 * SAATEN && alle.some((l) => !kommt.has(l))); saat++) {
  const kmh = TEMPI[saat % TEMPI.length];
  const { stamm, discord } = gaeste(saat);
  plan = saat % 2 ? SOMMER : ADVENT;
  const g = spiel({ stamm, discord });
  g.chat.reset(saat);
  // zwei Durchfahrten in einem Stream
  g.fahrt(kmh);
  const erste = g.said.length;
  ok(g.said.filter((c) => ZEICHEN.has(c.text)).length <= 6, 'Zu viele Reaktionen auf Straßenschilder in einer Durchfahrt');
  g.fahrt(kmh);
  fahrten += 2;
  zeilen += g.said.length;
  const wo = `Saat ${saat}, ${Math.round(kmh)} km/h`;
  // (mit Vollgas ist man nach 15 Sekunden durch, zwischen zwei Zeilen liegen 4)
  ok(erste >= (kmh <= 100 ? 6 : 1) && erste <= 26, `${wo}: ${erste} Zeilen in einer Durchfahrt`);
  const gesagt = new Set();
  let vorige = null;
  for (const c of g.said) {
    const { l, weg } = pruefeZeile(c, wo, stamm, discord);
    // bei gleichbleibendem Tempo ist noch Zeit, sie zu lesen
    ok(weg >= c.v * 1.4, `${wo}: „${c.text}“ steht nur ${(weg / c.v).toFixed(1)} s vorher im Chat`);
    if (!l) continue;
    // Pause vor jeder Zeile (sie steht 0,2 bis 0,8 s später im Chat); nur ein Stammgast an seinem Schild platzt dazwischen,
    // seine Straße kommt nur einmal
    if (!MODELL_STRASSEN.eigene.includes(l)) {
      if (vorige) ok(c.t - vorige.t >= MODELLCHAT.pause - 0.65, `${wo}: „${c.text}“ ${(c.t - vorige.t).toFixed(1)} s nach der Zeile davor`);
      vorige = c;
    }
    ok(!gesagt.has(l), `${wo}: „${l}“ zweimal in einem Stream`);
    gesagt.add(l);
    kommt.set(l, (kommt.get(l) ?? 0) + 1);
  }
}
for (const l of alle) ok(kommt.has(l), `„${l}“ kam in ${fahrten} Durchfahrten nie`);
for (const [name, was] of REAKTION) ok(reagiert.has(name), `${name} schickt in ${fahrten} Durchfahrten nie ${was} an seine Straße`);

// Vollgas und Vollbremsung im Wechsel, und Sprünge (Prüfansicht) genau dann, wenn gerade jemand schreibt
let gesprungen = 0;
for (let saat = 1; saat <= 60; saat++) {
  const { stamm, discord } = gaeste(saat);
  const wechsel = spiel({ stamm, discord });
  wechsel.chat.reset(saat);
  let kmh = 50;
  let gas = true;
  wechsel.fahrt(() => {
    if (kmh >= 120 + (saat % 5) * 38) gas = false;
    else if (kmh <= 20) gas = true;
    return (kmh += (gas ? 9 : -11) * 3.6 / 30);
  });
  ok(wechsel.said.length >= 2, `Saat ${saat}, Vollgas und Bremse: nur ${wechsel.said.length} Zeilen`);
  for (const c of wechsel.said) pruefeZeile(c, `Saat ${saat}, Vollgas und Bremse`, stamm, discord, c.v + 11 * 0.8);

  const sprung = spiel({ stamm, discord });
  sprung.chat.reset(saat);
  const weite = 40 + (saat * 97) % 500;
  sprung.fahrt([50, 100, 180][saat % 3], (g) => {
    if (!g.queue.length || g.t - (g.zuletzt ?? -9) < 3) return;
    g.zuletzt = g.t;
    gesprungen++;
    // vorwärts, jedes vierte Mal zurück
    g.player.s += gesprungen % 4 ? weite : -weite;
  });
  for (const c of sprung.said) pruefeZeile(c, `Saat ${saat}, Sprung um ${weite} m`, stamm, discord);
}
ok(gesprungen >= 100, `nur ${gesprungen} Sprünge, während jemand schreibt`);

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
  g.player.s = S0 + 700;
  g.tick(0);
  g.chat.rnd = () => 0.4;
  const selbst = viewerNameAt(Math.floor(0.4 * 997));
  g.chat.schreibt({ art: 'schild', u: 719, weg: [19, 8] }, MODELL_STRASSEN.gruss, strassenWorte('Prüf-Weg'), null, selbst);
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
  // Eine Folge oder das Laden beginnt, der Wagen fährt woanders weiter oder ein neuer Stream fängt an, während jemand
  // schreibt: Es kommt nichts mehr.
  for (const [was, dann] of [
    ['Eine Folge beginnt', (g) => (g.tv = {})],
    ['Das Laden beginnt', (g) => (g.charging = {})],
    ['Der Wagen fährt woanders weiter', (g) => (g.cur = { sections: [{ kind: 'land', s0: S0 - 2000, s1: S0 + 9000 }] })],
    ['Ein neuer Stream fängt an', (g) => g.chat.reset(3)],
  ]) {
    for (let saat = 1; saat <= 12; saat++) {
      const g = spiel({ stamm: STAMM, discord: FANS });
      g.chat.reset(saat);
      g.player.s = S0 - 200;
      while (!g.queue.length) g.tick(50);
      const vorher = g.said.length;
      dann(g);
      for (const q of g.queue) q.fn();
      ok(g.said.length === vorher, `${was}, der Chat schreibt trotzdem noch „${g.said.at(-1)?.text}“`);
    }
  }
  // Sprung nach vorn (Prüfansicht, Fähre): keine Zeilen zu allem dazwischen, nur eine zu dem, was jetzt kommt, und das
  // Herz eines Fans, der eben sein Schild sieht
  const j = spiel({ stamm: STAMM, discord: FANS });
  j.chat.reset(9);
  j.player.s = S0 - 100;
  j.tick(50);
  j.player.s = S0 + 900;
  j.tick(50);
  for (let i = 0; i < 60; i++) j.tick(0);
  for (const c of j.said) pruefeZeile(c, 'nach einem Sprung', STAMM, FANS);
  ok(j.said.filter((c) => !ZEICHEN.has(c.text)).length <= 1 && j.said.length <= 2, `nach einem Sprung kommen ${j.said.length} Zeilen auf einmal`);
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
