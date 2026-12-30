// Prüft Herrn Schönnbruns Suche ohne Grafik (src/game/zustand.js, src/game/finale.js, Game.startBrunnenTV):
// - Zustände der Brunnen: Augsburg und Nürnberg immer an, sonst über viele Durchfahrten ungefähr die geplanten Anteile
//   (aus, leer, kaputt, Zaun), gefroren nur im Winter, der Ziehbrunnen nie aus oder kaputt; fest je Durchfahrt und
//   Stream, anders im nächsten Stream.
// - Texte zu den Zuständen: jeder Gruß passt vor den Ruf, OMI bleibt kurz, nichts aus der Verbotsliste.
// - Eine Folge an einem Brunnen, der aus ist: Gruß und OMI zum Zustand, der Ruf „Schöner Brunnen!“ trotzdem genau einmal,
//   der Zustand im Album. In jedem Ort eine Folge am trockenen Brunnen (aus, leer, gefroren, kaputt): kein Satz von
//   laufendem Wasser, auch nicht im Chat.
// - Das Staffelfinale am Schönen Brunnen: alle Sätze der Erzählung der Reihe nach (aus dem Video), der Chat sagt ja,
//   danach der Ruf, das Lachen und OMIs Satz; die sichtbare Zeit steht während der Erzählung still und läuft danach
//   weiter; das Album merkt sich den Fund (Staffel 2), die nächste Folge in Nürnberg ist kein Finale mehr.
// - Folgen unterwegs und am Zwischenstopp: Der Chat schreibt nicht „Ziel erreicht“ (am Ziel darf er es).
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { STICKSTOFF } from '../src/game/spezialfolgen.js';
import { EROEFFNUNG, ANTWORT_CHAT } from '../src/game/eroeffnung.js';
import { ZUSTAND } from '../src/game/wertung.js';
import { PerspectiveCamera } from 'three';
import { Trip } from '../src/game/trip.js';
import { dePos, edgeLen, edges, nodes, places } from '../src/map/graph.js';
import { Game, FACTS, untag } from '../src/game/game.js';
import { TV } from '../src/world/xxl/brunnentv.js';
import { albumOf, suche } from '../src/game/album.js';
import { readFileSync } from 'node:fs';
import { zustandFor, TROCKEN, ZUSTAENDE, ZUSTAND_CHANCE, ZUSTAND_TEXTE, isWinter, aussenTemp, tempAm, SOMMER_TEMP, SCHAUER } from '../src/game/zustand.js';
import { MARKT_ORTE } from '../src/data-weihnachtsmarkt.js';
import { Towns } from '../src/world/xxl/towns.js';
import { ERZAEHLUNG, FINALE_GRUSS, FINALE_OMI, FINALE_LACHEN, FINALE_CHAT, visT, isFinale, sucheZeile } from '../src/game/finale.js';
import { SCHOENER_BRUNNEN, VOICES, CHAT, SCHOENNBRUN, BRUNNEN_DEBATTE } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';
import { sucheLines } from '../src/ui/album.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('✗ ' + msg);
  }
}
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const noop = () => {};
const NONE = [];
const loose = (base = {}) => new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });

// --- Zustände ---------------------------------------------------------------------------------------------------
{
  const N = 20000;
  for (const winter of [false, true]) {
    const n = { an: 0, aus: 0, leer: 0, gefroren: 0, kaputt: 0, zaun: 0 };
    for (let i = 0; i < N; i++) n[zustandFor({ key: 'Kassel', seed: i * 7919 + 13, salt: 4711, winter, kind: 'fountainMarket' })]++;
    for (const z of ['aus', 'leer', 'kaputt', 'zaun']) ok(Math.abs(n[z] / N - ZUSTAND_CHANCE[z]) < 0.012, `Zustand ${z}: ${(n[z] / N).toFixed(3)} statt ${ZUSTAND_CHANCE[z]}`);
    if (winter) ok(Math.abs(n.gefroren / N - ZUSTAND_CHANCE.gefroren) < 0.012, `gefroren im Winter: ${(n.gefroren / N).toFixed(3)}`);
    else ok(n.gefroren === 0, `gefroren im Sommer: ${n.gefroren}`);
    ok(n.an / N > 0.6, `zu wenige Brunnen an: ${(n.an / N).toFixed(3)}`);
    console.log(`  Zustände (${winter ? 'Winter' : 'Sommer'}): ${Object.entries(n).map(([k, v]) => `${k} ${((100 * v) / N).toFixed(1)} %`).join(' · ')}`);
  }
  for (let i = 0; i < 2000; i++) {
    ok(zustandFor({ key: 'Augsburg', seed: i, salt: 9, winter: true }) === 'an', 'Augsburg nicht an');
    ok(zustandFor({ key: 'Nürnberg', seed: i, salt: 9, winter: true }) === 'an', 'Nürnberg nicht an');
    const w = zustandFor({ key: 'Fulda', seed: i, salt: 9, winter: true, kind: 'fountainWell' });
    ok(w === 'an' || w === 'zaun', `Ziehbrunnen ${w}: Das sähe man ihm nicht an (Wasser und Eis liegen im Schacht)`);
    for (const force of ['aus', 'leer', 'gefroren', 'kaputt']) ok(zustandFor({ key: 'Fulda', seed: i, salt: 9, force, kind: 'fountainWell' }) === 'an', `Ziehbrunnen erzwungen ${force}`);
  }
  ok(zustandFor({ key: 'Fulda', seed: 5, salt: 1, force: 'zaun' }) === 'zaun' && zustandFor({ key: 'Nürnberg', seed: 5, salt: 1, force: 'zaun' }) === 'an', 'force');
  // fest je Durchfahrt und Stream, verschieden über Streams
  const a = zustandFor({ key: 'Fulda', seed: 77, salt: 1, winter: true });
  ok(a === zustandFor({ key: 'Fulda', seed: 77, salt: 1, winter: true }), 'Zustand nicht fest');
  let diff = 0;
  for (let s = 0; s < 200; s++) if (zustandFor({ key: 'Fulda', seed: 77, salt: s, winter: true }) !== a) diff++;
  ok(diff > 10, 'Zustand ändert sich nie von Stream zu Stream');
  ok(isWinter(Date.UTC(2026, 11, 5)) && isWinter(Date.UTC(2027, 1, 10)) && !isWinter(Date.UTC(2026, 6, 1)), 'isWinter');
  // Eis nur bei Frost (Testfahrt Wüstenrot, 13.12.2026: „Der heutige Brunnen ist aus Eis“ bei 17 °C im Cockpit): Die
  // Außentemperatur des Streams ist im Sommer die alte, im Winter je Stream fest zwischen −4 und +5 °C, etwa die Hälfte
  // der Winterstreams friert; so ruft Game.start setZustand und zeigt das Cockpit die Temperatur
  ok(aussenTemp(Date.UTC(2026, 6, 1), 5) === SOMMER_TEMP && aussenTemp(Date.UTC(2026, 3, 1), 5) === SOMMER_TEMP, 'Außentemperatur im Sommer');
  let frost = 0;
  for (let s = 0; s < 1000; s++) {
    const a = aussenTemp(Date.UTC(2026, 11, 13), s * 7919);
    ok(Number.isInteger(a) && a >= -4 && a <= 5, `Wintertemperatur ${a}`);
    ok(a === aussenTemp(Date.UTC(2026, 11, 20), s * 7919), 'Wintertemperatur nicht fest je Stream');
    if (a <= 0) frost++;
  }
  ok(frost > 350 && frost < 650, `Frosttage im Winter: ${frost} von 1000`);
  {
    const src = readFileSync(new URL('../src/game/game.js', import.meta.url), 'utf8');
    ok(/setZustand\?\.\(\{ salt, aussen: this\.aussen, kalender: this\.kalender \}\)/.test(src), 'Game.start: Die Welt erfährt die Außentemperatur nicht');
    ok(/temp: this\.aussenHier\(\)/.test(src), 'Cockpit: zeigt die Außentemperatur nicht');
    ok(!/isWinter\(this\.streamT\)/.test(src), 'Game.start: Eis wieder nach dem Kalender');
  }
  // … und zwar die des Orts (22.12.2026, Weihnachtsmarkt in Funchal: −1 °C im Cockpit, während der Chat „first time in life
  // Christmas market when hot“ zitierte; in Miami und Kapstadt froren Brunnen zu): bei uns und im Norden genau die des
  // Streams, im Süden milder. Mittel im Januar nach https://snl.no/gjennomsnittstemperatur_i_utvalgte_byer
  const ortVon = (key) => places.find((p) => p.key === key);
  const spielIn = (key, aussen, regen = 0) => ({ __proto__: Game.prototype, aussen, weather: { level: regen }, world: { trip: () => ({ position: () => ortVon(key) }) } });
  const inOrt = (...a) => spielIn(...a).aussenHier();
  for (const key of ['Berlin', 'Helgoland', 'Rovaniemi', 'Wien', 'Davos', 'Innsbruck', 'Krakau', 'Chicago', 'Detroit', 'Vancouver']) {
    for (const t of [-4, 0, 5, SOMMER_TEMP]) ok(inOrt(key, t) === t, `${key}: ${inOrt(key, t)} °C statt ${t}`);
  }
  const JANUAR = { Mailand: 1.3, Rom: 7.2, Nizza: 7.5, Lissabon: 10.8, Funchal: 15.8, Kapstadt: 20.3, 'New York City': -1.1, Chicago: -3.9, 'San Francisco': 10, 'Los Angeles': 13.1, Miami: 19.4, Tokio: 3.7 };
  for (const [key, t] of Object.entries(JANUAR)) ok(Math.abs(inOrt(key, 0) - t) < 5, `${key}: ${inOrt(key, 0)} °C, im Januar sind es im Mittel ${t}`);
  // dort friert es auch am kältesten Tag nicht, und im Sommer bleibt alles, wie es war
  const milde = ['Lissabon', 'Barcelona', 'Rom', 'Nizza', 'Palma', 'Valletta', 'Adeje', 'Funchal', 'Miami', 'Los Angeles', 'Santo Domingo Este', 'Kapstadt'];
  for (const key of milde) ok(inOrt(key, -4) > 5 && inOrt(key, SOMMER_TEMP) === SOMMER_TEMP, `${key}: im Winter ${inOrt(key, -4)} °C, im Sommer ${inOrt(key, SOMMER_TEMP)}`);
  // (wo die Gäste auf dem Weihnachtsmarkt ohne Mütze stehen, ist es mild; im Regen ist es wie immer kühler)
  for (const [key, m] of Object.entries(MARKT_ORTE)) ok(!m.warm || inOrt(key, -4) > 10, `Weihnachtsmarkt ${key}: ohne Mützen bei ${inOrt(key, -4)} °C`);
  ok(inOrt('Berlin', 5, 1) === 3 && inOrt('Funchal', -4, 1) === SOMMER_TEMP - 6 && inOrt('Berlin', SOMMER_TEMP, 1) === SOMMER_TEMP - 6, 'Regen kühlt nicht');
  // Regen ist flüssig (Audit 11 R66-A10, 23.12.2026: In gut der Hälfte der Dezemberstreams regnete es bei Minusgraden, bis
  // −6 °C), und bei Frost fällt Schnee (der Eigentümer, 30.12.2026: „Ja, bei Frost fallen Flocken“. Bis dahin stieg die Anzeige
  // für den Regen auf 0 °C). Der Regen kühlt höchstens bis 0 °C, der Schneefall ändert nichts: Die Anzeige bleibt im Frost
  for (let aussen = -4; aussen <= 5; aussen++) {
    const schnee = spielIn('Berlin', aussen).flockenHier();
    ok(aussen < 0 ? schnee === 1 : aussen > 0 ? schnee === 0 : schnee === 0.5, `${schnee * 100} % Schnee bei ${aussen} °C`);
    for (const level of [SCHAUER, 0.8, 1]) {
      const t = inOrt('Berlin', aussen, level);
      ok(aussen < 0 ? t === aussen : t >= 0, `${aussen < 0 ? 'Schnee' : 'Regen'} bei ${t} °C (trocken ${aussen}, Stärke ${level})`);
    }
    const zieht = Array.from({ length: 101 }, (_, i) => inOrt('Berlin', aussen, i / 100));
    ok(zieht[0] === aussen && zieht.every((t, i) => !i || (t <= zieht[i - 1] && t >= zieht[i - 1] - 1)), `Schauer zieht auf (trocken ${aussen} °C): ${[...new Set(zieht)]}`);
  }
  // unterwegs wird es nach und nach wärmer (gerade Linie, je 15 bis 30 km), nie wieder kälter und nie um mehr als 2 Grad
  for (const [von, nach] of [['Bern', 'Barcelona'], ['Chicago', 'Miami']]) {
    const [a, b] = [ortVon(von), ortVon(nach)];
    const n = 60;
    const weg = Array.from({ length: n + 1 }, (_, i) => tempAm(-4, a.lat + ((b.lat - a.lat) * i) / n, a.lon + ((b.lon - a.lon) * i) / n));
    ok(weg.every((t, i) => !i || (t >= weg[i - 1] && t <= weg[i - 1] + 2)) && weg[0] === -4 && weg[n] === inOrt(nach, -4), `${von} → ${nach}: ${weg}`);
  }
  // … und auf jeder Autobahn und Landstraße der Karte springt die Anzeige nie: auf 25 m (bei 200 km/h eine halbe Sekunde)
  // höchstens um 1 Grad, trocken und im Regen, dazu auf jeder Zufahrt von der Ausfahrt bis in den Ort (22.12.2026, Codex:
  // auf der I-80 von einem Meter zum nächsten von 10 auf −4 °C, hinter Neapel im Regen von 8 auf 5)
  const spruenge = [];
  let gefahren = 0;
  for (const [aussen, level] of [[-4, 0], [-4, 1], [0, 1], [5, 0.5], [5, 1]]) {
    const fahrt = { __proto__: Game.prototype, aussen, weather: { level }, world: { trip: () => ({ position: () => fahrt.hier }) }, hier: null };
    const misst = (wo, len, pos) => {
      let vorher = null;
      for (let s = 0; s <= len; s += 25) {
        fahrt.hier = pos(s / len);
        const t = fahrt.aussenHier();
        if (vorher !== null && Math.abs(t - vorher) > 1) spruenge.push(`${wo} bei ${s} m (${aussen} °C, Regen ${level}): ${vorher} → ${t}`);
        vorher = t;
        gefahren++;
      }
    };
    for (const e of edges) if (e.kind === 'ab' || e.kind === 'land') misst(`${nodes[e.a].name} → ${nodes[e.b].name}`, edgeLen(e), (t) => dePos(2 * e.i, t));
    for (const p of places) if (p.node >= 0) misst(`Zufahrt ${p.key}`, 450, (t) => ({ lat: nodes[p.node].lat + (p.lat - nodes[p.node].lat) * t, lon: nodes[p.node].lon + (p.lon - nodes[p.node].lon) * t }));
  }
  ok(gefahren > 400000 && !spruenge.length, `${spruenge.length} Temperatursprünge auf ${gefahren} Messpunkten: ${spruenge.slice(0, 4).join(' · ')}`);
  // zugefroren ist ein Brunnen nur, wo das Cockpit Frost zeigt: jeder Ort der Karte, viele Durchfahrten
  const eis = (i, cfg) => Array.from({ length: 200 }, (_, k) => Towns.prototype.zustandAt.call({ fountainKind: () => 'fountainMarket' }, 5, i, k * 7919 + 13, cfg)).filter((z) => z === 'gefroren').length;
  const frostOrte = places.filter((p, i) => eis(i, { salt: 4711, aussen: -4 }) > 0);
  ok(frostOrte.length > 300 && frostOrte.every((p) => inOrt(p.key, -4) <= 0), `Eis in ${frostOrte.filter((p) => inOrt(p.key, -4) > 0).map((p) => p.key)} (${frostOrte.length} Orte)`);
  ok(milde.every((key) => !frostOrte.includes(ortVon(key))) && places.every((p, i) => !eis(i, { salt: 4711, aussen: 1 }) && !eis(i, { salt: 4711 })), 'Eis ohne Frost');
}

// --- Texte ------------------------------------------------------------------------------------------------------
{
  const VERBOT = /Zukunftsadam|Maaßen|tot\b|Tod\b|gestorben|Krankenhaus/i;
  // (der Gruß muss vor dem Ruf zu Ende sein, wie brunnenMegafon es misst)
  const room = (TV.gruss - TV.line - 0.3) / 1.35;
  for (const [z, T] of Object.entries(ZUSTAND_TEXTE)) {
    ok(T.mega.length >= 2 && T.chat.length >= 3 && T.omi.length >= 2, `${z}: zu wenige Sätze`);
    for (const l of T.mega) ok(estimateSpeech(l, VOICES.adam.rate) <= room, `${z}: Gruß zu lang „${l}“`);
    for (const l of T.omi) ok(l.length <= 90, `${z}: OMI zu lang „${l}“`);
    for (const l of [...T.mega, ...T.chat, ...T.omi]) ok(!VERBOT.test(l), `${z}: verbotenes Wort in „${l}“`);
  }
  for (const s of ERZAEHLUNG) ok(!VERBOT.test(s.say) && s.say.length <= 90, `Erzählung: „${s.say}“`);
  ok(sucheZeile({ aus: 0 }) === null && /2× aus, 1× mit Zaun/.test(sucheZeile({ aus: 2, zaun: 1 })), 'sucheZeile');
}

// --- Folgen im Spiel --------------------------------------------------------------------------------------------
const DT = 1 / 30;
function stream(seed, zustand, save = { upgrades: {}, best: {} }) {
  Math.random = mulberry32(seed);
  const trip = new Trip({ rng: Math.random });
  const log = [];
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let game = null;
  const at = () => +game.brunnenT().toFixed(3);
  game = new Game({
    uhr: PRUEF_UHR,
    traffic: loose({ cars: NONE, update: () => NONE, nearby: () => NONE, police: () => null, megafon: () => 0 }),
    scenery: loose({ request: () => 1, landmarkSpot: (s) => s, placed: () => null }),
    road: loose(),
    sky: loose(),
    rain: loose(),
    windshield: loose({ firmware: 0, manual: () => 'wipe' }),
    cockpit: loose({ nomi: loose() }),
    audio: loose(),
    speech: loose({ say: (text, voice, o) => (log.push({ k: 'say', voice, text, t: at(), raw: game.t }), o && o.onStart && o.onStart(2.5), estimateSpeech(text, (VOICES[voice] || VOICES.board).rate)), queue: NONE, current: null }),
    ui: loose({
      brunnenTV: (n, name, rubrik) => log.push({ k: 'card', n, name, rubrik, t: at() }),
      megafon: (text) => log.push({ k: 'sub', text, t: at() }),
      chat: (m) => log.push({ k: 'chat', text: m.text, t: at() }),
      nomi: (text) => log.push({ k: 'nomi', text, t: at(), tv: !!game.tv }),
    }),
    fx: loose(),
    pickups: loose({ update: () => NONE }),
    world: { trip: () => trip, stopping: () => false, release: noop, square: () => null, town: () => null, zustand: () => zustand, setZustand: noop },
  });
  game.endless = true;
  game.start(save);
  game.player.s = trip.s;
  game.player.speed = 0;
  return { game, log, trip, camera };
}
const ctl = { steer: 0, throttle: 0, brake: 1, reverse: false, horn: false, wiper: false, megafon: false, ladestopp: false, device: null, kappa: 0, grade: 0 };
/** Eine Folge in place (Name) bis zu ihrem Ende; Ergebnis: Einträge des Protokolls ab ihrem Beginn, Länge, sichtbare Zeiten. */
function folge(S, name) {
  const { game, log, camera } = S;
  const nv = game.navi;
  const target = nv.targets.find((t) => t.name === name);
  nv.stop(target.place);
  const sec = { kind: 'stadt', place: target.place, s0: 0, s1: 800, spotS: 480 };
  game.halt = { sec, still: 0 };
  const from = log.length;
  game.arriveAtFountain();
  const tv = game.tv;
  const vis = [];
  let len = 0;
  for (let i = 0; i < 120 * 30 && game.tv; i++) {
    vis.push([game.brunnenT(), game.tvVisT(), game.finaleCam()]);
    game.update(DT, ctl, camera);
    len += DT;
  }
  return { tv, log: log.slice(from), len, vis, game };
}
/** Eine Folge unterwegs in place (Name): wie wayEpisode und zwischenFolge (way), nicht am Navi-Ziel. */
function folgeUnterwegs(S, name) {
  const { game, log, camera } = S;
  const target = game.navi.targets.find((t) => t.name === name);
  const sec = { kind: 'stadt', place: target.place, s0: 0, s1: 800, spotS: 480 };
  const from = log.length;
  game.startBrunnenTV({ place: target.place, name: target.name, goal: target.goal }, sec, { way: true });
  const tv = game.tv;
  for (let i = 0; i < 120 * 30 && game.tv; i++) game.update(DT, ctl, camera);
  return { tv, log: log.slice(from), game };
}

{
  const S = stream(11, 'aus');
  const r = folge(S, 'Fulda');
  ok(r.tv.zustand === 'aus' && !r.tv.finale && r.tv.rubrik === null, `Folge am Brunnen, der aus ist: ${r.tv.zustand}`);
  const adam = r.log.filter((e) => e.k === 'say' && e.voice === 'adam');
  // (feste Eröffnung, dann meist der Gruß zum Zustand, nach dem Ruf das Fazit der Wertung: wertung.js ZUSTAND)
  ok(adam.length === 3 && EROEFFNUNG.includes(adam[0].text) && ZUSTAND.aus.fazit.includes(adam[2].text), `Gruß: ${adam.map((e) => e.text).join(' | ')}`);
  ok(r.tv.wertung.zustand === 'aus' && r.tv.wertung.gesamt <= ZUSTAND.aus.deckel && r.tv.wertung.spritz === 0, 'Wertung: Brunnen aus, aber er spritzt oder ist nicht gedeckelt');
  const call = r.log.filter((e) => e.k === 'say' && e.voice === 'brunnen');
  ok(call.length === 1 && call[0].text === SCHOENER_BRUNNEN.say, 'Ruf „Schöner Brunnen!“ nicht genau einmal (Brunnen aus)');
  const omi = r.log.filter((e) => e.k === 'nomi' && e.tv);
  // (an einem Brunnen, der nur aus ist, gibt es kein Stickstoff-Spezial: Im Becken steht Wasser, spezialfolgen.js)
  ok(r.tv.spezial !== STICKSTOFF, 'Stickstoff-Spezial „ohne Wasser“ an einem Brunnen, der nur aus ist');
  const omiOk = ZUSTAND_TEXTE.aus.omi;
  ok(omi.length === 1 && omiOk.includes(omi[0].text), `OMI zum Zustand: ${omi.map((e) => e.text).join(' | ')}`);
  ok(Math.abs(r.len - TV.end) < 0.2, `Folge dauert ${r.len.toFixed(1)} s statt ${TV.end}`);
  const e = albumOf(r.game.save).list.at(-1);
  ok(e.z === 'aus' && !e.f, 'Album: Zustand fehlt');
}

// --- „noch genauso schön wie damals“: nur, wenn der Brunnen läuft, heute wie bei der letzten Folge hier ----------------
// (Code-Audit 11 R78-A14, 24.12.2026: In Dublin war er abgestellt, und ein Stammgast schrieb es trotzdem. Welche Sätze
// daran hängen, prüft spielspass-test; hier, was die Folge ihm sagt: stamm.js episode, wieDamals)
{
  const falsch = [];
  let n = 0;
  for (const heute of ZUSTAENDE) {
    for (const damals of ['nie', 'an', ...ZUSTAENDE.filter((z) => z !== 'an')]) {
      const fulda = places.findIndex((p) => p.name === 'Fulda');
      const list = [{ n: 1, p: places[fulda].key, k: 'schale', t: 1, u: 600, ...(damals === 'an' ? {} : { z: damals }) }];
      const { game } = stream(11, heute, { upgrades: {}, best: {}, album: damals === 'nie' ? { n: 0, list: [] } : { n: 1, list } });
      let wieDamals = null;
      game.stamm.episode = (ort, w) => (wieDamals = w);
      game.startBrunnenTV({ place: fulda, name: 'Fulda', goal: 'Fulda' }, { kind: 'stadt', place: fulda, s0: 0, s1: 800, spotS: 480 }, { way: true });
      n++;
      if (wieDamals !== (heute === 'an' && (damals === 'an' || damals === 'nie'))) falsch.push(`heute ${heute}, damals ${damals}: ${wieDamals}`);
    }
  }
  ok(n === 42 && !falsch.length, `Stammgäste am Brunnen, „wie damals“: ${falsch.slice(0, 6).join(' · ')}`);
}

// --- eine Folge in jedem Ort, sein Brunnen ist aus, leer, gefroren oder kaputt: Niemand redet von laufendem Wasser -----
// (Code-Audit 11 R77-A4, 24.12.2026: Der Chat rief an jedem trockenen Brunnen „BRUNNENTV! 💦“, und gleich danach sagte Herr
// Schönnbrun: „Hier ist kein Wasser drin!“ Bis dahin lief hier nur eine Folge in Fulda, und den Ruf nahm die Prüfung aus)
{
  const debatte = Object.values(BRUNNEN_DEBATTE).flat(); // Streitfragen des Wikis: dort geht es um andere Brunnen
  const trocken = [...TROCKEN];
  let n = 0;
  for (const { name, place } of stream(1, 'an').game.navi.targets) {
    const zustand = trocken[n % trocken.length];
    const r = folge(stream(4000 + place, zustand), name);
    if (r.tv.finale) continue;
    n++;
    const nass = r.log.filter((e) => e.text && /plätscher|💦|spritz|sprudel|sprüh/i.test(e.text) && !debatte.includes(e.text));
    ok(!nass.length, `${name}, Brunnen ${zustand}: redet von laufendem Wasser: ${nass.map((e) => `${e.k} „${e.text}“`).join(' | ')}`);
  }
  ok(n > 400, `nur ${n} Folgen an trockenen Brunnen`);
}

{
  const S = stream(12, 'an');
  const r = folge(S, 'Nürnberg');
  ok(r.tv.finale && r.tv.zustand === 'an', 'Erste Folge in Nürnberg ist kein Staffelfinale');
  ok(r.log.some((e) => e.k === 'card' && /Staffelfinale/.test(e.rubrik)), 'Bauchbinde ohne „Staffelfinale“');
  const adam = r.log.filter((e) => e.k === 'say' && e.voice === 'adam').map((e) => e.text);
  const want = [FINALE_GRUSS, ...ERZAEHLUNG.map((s) => s.say), FINALE_LACHEN.say];
  ok(JSON.stringify(adam) === JSON.stringify(want), `Erzählung nicht vollständig oder nicht der Reihe nach:\n    ${adam.join('\n    ')}`);
  const sayAt = (txt) => r.log.find((e) => e.k === 'say' && e.text === txt);
  const call = r.log.filter((e) => e.k === 'say' && e.voice === 'brunnen');
  ok(call.length === 1, 'Staffelfinale: Ruf „Schöner Brunnen!“ nicht genau einmal');
  const last = sayAt(ERZAEHLUNG.at(-1).say);
  ok(call.length && last && call[0].raw > last.raw + 1, 'Staffelfinale: Ruf nicht nach der Erzählung');
  ok(call.length && sayAt(FINALE_LACHEN.say).raw > call[0].raw, 'Staffelfinale: Lachen nicht nach dem Ruf');
  const ja = r.log.filter((e) => e.k === 'chat' && FINALE_CHAT.ja.includes(e.text));
  ok(ja.length >= 4, `Staffelfinale: Der Chat sagt nur ${ja.length}× ja`);
  ok(r.log.some((e) => e.k === 'chat' && e.text === FINALE_CHAT.dabei[0]), 'Staffelfinale: niemand sagt „der schöne Brunnen ist ein schöner Brunnen“');
  ok(r.log.some((e) => e.k === 'nomi' && e.text === FINALE_OMI), 'Staffelfinale: OMIs Satz fehlt');
  // die sichtbare Zeit: steigt nie, steht während der Erzählung, endet bei TV.end
  let mono = true;
  let held = 0;
  for (let i = 1; i < r.vis.length; i++) {
    if (r.vis[i][1] < r.vis[i - 1][1] - 1e-9) mono = false;
    if (Math.abs(r.vis[i][1] - r.vis[i - 1][1]) < 1e-9) held += DT;
  }
  ok(mono, 'sichtbare Zeit läuft rückwärts');
  ok(held > 25 && r.len > TV.end + 25, `Erzählung zu kurz: Zeit stand ${held.toFixed(1)} s, Folge ${r.len.toFixed(1)} s`);
  const cams = new Set(r.vis.map((v) => v[2] && v[2].name).filter(Boolean));
  ok(ERZAEHLUNG.every((s) => cams.has(s.cam)), `Einstellungen der Erzählung fehlen: ${[...cams].join(', ')}`);
  ok(r.vis.every(([t, v, c]) => !c || v === visT(t, { at: TV.cams.brunnen, x: null })), 'Kamera der Erzählung außerhalb der Erzählung');
  console.log(`  Staffelfinale: ${r.len.toFixed(1)} s (Erzählung ${held.toFixed(1)} s), ${ja.length}× ja im Chat, Einstellungen ${[...cams].join(', ')}`);
  const A = albumOf(r.game.save);
  ok(A.fin && A.fin.n === r.tv.n && A.list.at(-1).f === 1, 'Album: Fund nicht gemerkt');
  ok(suche(A).staffel === 2 && !isFinale(A, 'Nürnberg'), 'Nach dem Finale: nicht Staffel 2 oder noch einmal Finale');
  const L = sucheLines(A, { stats: { reiseKm: 123.4 } });
  ok(/123 km gereist/.test(L.weg) && L.gefunden && /Folge 1\b/.test(L.fund), `Suche im Album: ${L.weg} / ${L.fund}`);
  // ein neuer Stream mit diesem Spielstand: Nürnberg ist eine gewöhnliche Folge
  const S2 = stream(13, 'an', r.game.save);
  const r2 = folge(S2, 'Nürnberg');
  ok(!r2.tv.finale && Math.abs(r2.len - TV.end) < 0.2, 'Zweite Folge in Nürnberg wieder ein Finale');
  ok(r2.log.filter((e) => e.k === 'say' && e.voice === 'brunnen').length === 1, 'Zweite Folge in Nürnberg ohne Ruf');
}

{
  // An einem Brunnen, der nicht an ist, schreibt der Chat in keiner Folge von Wasser – auch nicht, wenn er auf Mini
  // Adams Frage „Was ist das für ein Brunnen?“ antwortet (Code-Audit 11 R37-B2, 20.12.2026: „Was das für ein Brunnen
  // ist? Ein schöner! 💦“ am zugefrorenen, leeren, ausgeschalteten Brunnen; der Zufall der Folge hängt an ihrer Nummer
  // und ihrem Ort, darum viele von beiden)
  const NASS = /plätscher|💦|Wasser läuft|spritz|geglänzt|fontän|\bstrahl\b|\btrinken\b|\babkühlen\b/i;
  const nass = [];
  let gefragt = 0;
  let folgen = 0;
  for (const z of ['aus', 'leer', 'gefroren', 'kaputt']) {
    for (let i = 0; i < 10; i++) {
      // (Marburg und Hannover, weil Mini Adam dort oft fragt: Ohne sie waren es nur 4 von 160 Folgen)
      for (const name of ['Fulda', 'Kassel', 'Hanau', 'Würzburg', 'Marburg', 'Hannover']) {
        const S = stream(60 + i, z, { upgrades: {}, best: {}, album: { n: 3 + i * 7, list: [], orte: {}, ziele: {}, z: {} } });
        const r = folge(S, name);
        folgen++;
        if (r.tv.fragte) gefragt++;
        for (const e of r.log) if (e.k === 'chat' && NASS.test(e.text)) nass.push(`${z}, ${name}, Folge ${r.tv.n}: ${e.text}`);
      }
    }
  }
  ok(gefragt >= 5, `Brunnen, die nicht an sind: nur ${gefragt} von ${folgen} Folgen mit der Frage – prüft nichts`);
  ok(nass.length === 0, `Chat redet vom Wasser an Brunnen, die nicht an sind (${nass.length} von ${folgen} Folgen):\n    ${nass.slice(0, 6).join('\n    ')}`);
  console.log(`  Brunnen, die nicht an sind: ${folgen} Folgen (${gefragt} mit der Frage), kein Wasser im Chat`);
}

{
  // Vor einem Brunnen vergleicht der Chat ihn nicht mit dem Ort, in dem er steht (Code-Audit 11 R61-I4, 22.12.2026: „Wie
  // in Wilhelmshaven 😂“ und „Wie der Tidenbrunnen in Wilhelmshaven 😂“ kamen auch in Wilhelmshaven, „Wie in Solingen 😂“ in
  // Solingen, „Wie in Uelzen ❄️“ in Uelzen – jede vierte Folge an einem Brunnen in diesem Zustand)
  const wie = (l, ort) => /^Wie\b/.test(l) && l.includes(ort);
  const faelle = [];
  for (const [z, T] of Object.entries(ZUSTAND_TEXTE)) for (const p of places) if (T.chat.some((l) => wie(l, p.name))) faelle.push([z, p.name]);
  ok(faelle.length >= 4, `Vergleiche mit einem Ort der Karte: nur ${faelle.length} – prüft nichts`);
  const falsch = [];
  let anderswo = 0;
  for (const [z, name] of faelle) {
    for (let i = 0; i < 12; i++) {
      for (const ort of [name, 'Fulda']) {
        const S = stream(700 + i, z, { upgrades: {}, best: {}, album: { n: 3 + i * 7, list: [], orte: {}, ziele: {}, z: {} } });
        const r = folge(S, ort);
        const v = r.log.filter((e) => e.k === 'chat' && wie(e.text, name));
        if (ort === name) for (const e of v) falsch.push(`${ort}, ${z}, Folge ${r.tv.n}: ${e.text}`);
        else anderswo += v.length;
      }
    }
  }
  ok(anderswo >= 3, `Vergleiche mit einem anderen Ort: nur ${anderswo} – prüft nichts`);
  ok(falsch.length === 0, `Chat vergleicht den Brunnen mit dem Ort, in dem er steht:\n    ${falsch.slice(0, 6).join('\n    ')}`);
  console.log(`  Vergleiche mit einem Ort: ${faelle.map((f) => f.reverse().join(' ')).join(', ')} – dort nie, anderswo ${anderswo}×`);
}

{
  // Folgen unterwegs (Taste B, wayEpisode) und am Brunnen des Zwischenstopps (zwischenFolge) – beide way: Die Runde läuft
  // weiter, das Ziel steht noch im Navi. Dort schreibt der Chat nicht, das Ziel sei erreicht; am Ziel darf er es. (Code-
  // Audit 11 R38-D1, 20.12.2026: „Brunnen gesichtet, Ziel erreicht, alles richtig gemacht“ aus CHAT.brunnenTV kam in rund
  // jeder fünften Folge unterwegs.)
  // a) Klasse in den Töpfen der Folge: Wer vom Ziel spricht, trägt das Stichwort amziel (game.js FACTS) – und wer von einem
  // Brunnen obendrauf spricht, das Gegenteil, amweg (R70-A5, 23.12.2026: „Bonusbrunnen!“ kam auch am Brunnen des Ziels)
  const toepfe = { 'CHAT.brunnenTV': CHAT.brunnenTV, 'SCHOENER_BRUNNEN.chat': SCHOENER_BRUNNEN.chat, 'CHAT.brunnenJubel': CHAT.brunnenJubel, ANTWORT_CHAT, 'SCHOENNBRUN.gruss': SCHOENNBRUN.gruss };
  let ziel = 0;
  const bonus = new Set();
  for (const [name, pool] of Object.entries(toepfe)) {
    for (const l of pool) {
      if (/\bBonus/.test(l)) {
        bonus.add(untag(l));
        ok(/^\[[^\]]*\bamweg\b[^\]]*\]/.test(l), `${name}: „${l}“ spricht von einem Brunnen obendrauf ohne Stichwort amweg – kommt auch am Ziel`);
      }
      if (!/\bZiel/.test(l)) continue;
      ziel++;
      ok(/^\[[^\]]*\bamziel\b[^\]]*\]/.test(l), `${name}: „${l}“ spricht vom Ziel ohne Stichwort amziel – kommt auch unterwegs und am Zwischenstopp`);
    }
  }
  ok(ziel >= 1 && 'amziel' in FACTS, `Töpfe der Folge: ${ziel} Zeilen vom Ziel (prüft nichts) oder kein Stichwort amziel`);
  ok(bonus.size >= 1 && 'amweg' in FACTS, `Töpfe der Folge: ${bonus.size} Zeilen vom Bonusbrunnen (prüft nichts) oder kein Stichwort amweg`);
  // b) im Spiel: viele Folgen am Ziel und unterwegs, derselbe Ablauf, nur way anders
  // (nur die Zeilen der Folge: „Ziel erreicht“ einer Sammelaktion oder der Ankunft gehört nicht hierher)
  const zielZeilen = new Set(Object.values(toepfe).flat().filter((l) => /\bZiel/.test(l)).map(untag));
  let amZiel = 0;
  let amWeg = 0;
  const falsch = [];
  const obendrauf = [];
  let folgen = 0;
  for (let i = 0; i < 40; i++) {
    for (const name of ['Fulda', 'Kassel', 'Hanau', 'Würzburg']) {
      for (const way of [false, true]) {
        const S = stream(400 + i, 'an', { upgrades: {}, best: {}, album: { n: 3 + i * 3, list: [], orte: {}, ziele: {}, z: {} } });
        // (der Zufall des Chats hängt an der Startzeit des Streams, die hier fest ist: je Lauf ein anderer)
        S.game.chatRnd = mulberry32(900 + i);
        const r = way ? folgeUnterwegs(S, name) : folge(S, name);
        folgen++;
        const z = r.log.filter((e) => e.k === 'chat' && zielZeilen.has(e.text));
        if (way) for (const e of z) falsch.push(`${name}, Folge ${r.tv.n}: ${e.text}`);
        else if (z.length) amZiel++;
        const b = r.log.filter((e) => e.k === 'chat' && bonus.has(e.text));
        if (way) amWeg += b.length;
        else for (const e of b) obendrauf.push(`${name}, Folge ${r.tv.n}: ${e.text}`);
      }
    }
  }
  // (in 13 Läufen 4 bis 17 von 160, im Schnitt 11: Drei als Grenze wären rechnerisch in jeder siebzigsten Nacht zu viel
  // verlangt gewesen, und für „der Chat sagt den Satz am Ziel“ genügt einer, 22.12.2026)
  ok(amZiel >= 1, 'Folgen am Ziel: keine mit „Ziel erreicht“ im Chat – prüft nichts');
  ok(falsch.length === 0, `Chat schreibt in einer Folge unterwegs „Ziel erreicht“ (${falsch.length} von ${folgen / 2} Folgen):\n    ${falsch.slice(0, 6).join('\n    ')}`);
  ok(amWeg >= 1, 'Folgen unterwegs: keine mit „Bonusbrunnen“ im Chat – prüft nichts');
  ok(!obendrauf.length, `Chat ruft am Brunnen des Ziels „Bonusbrunnen“ (${obendrauf.length} von ${folgen / 2} Folgen):\n    ${obendrauf.slice(0, 6).join('\n    ')}`);
  console.log(`  Folgen unterwegs: ${folgen / 2} ohne „Ziel erreicht“ im Chat (am Ziel in ${amZiel} von ${folgen / 2}), „Bonusbrunnen“ nur dort (${amWeg}×)`);
}

{
  // die Suche zählt, was er gesehen hat, und das Finale erzählt es nach
  const save = { upgrades: {}, best: {} };
  for (const [i, z] of ['aus', 'kaputt', 'zaun', 'aus'].entries()) {
    const S = stream(30 + i, z, save);
    folge(S, ['Fulda', 'Kassel', 'Hanau', 'Würzburg'][i]);
  }
  const z = suche(albumOf(save)).z;
  ok(z.aus === 2 && z.kaputt === 1 && z.zaun === 1, `Suche zählt falsch: ${JSON.stringify(z)}`);
  const S = stream(40, 'an', save);
  const r = folge(S, 'Nürnberg');
  ok(r.log.some((e) => e.k === 'chat' && e.text === sucheZeile(z)), 'Finale: der Chat erinnert nicht an die Suche');
}

console.log(`${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
