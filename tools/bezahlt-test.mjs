// Bezahlt ist bezahlt: Wofür der Chat gesammelt oder gespendet hat, das kommt, und zu sehen und zu hören ist es auch.
// Geht es gerade nicht, kommt es später. (Code-Audit 11 R78-A16, 24.12.2026, beim Mitlesen eines Streams durch Dublin:
// 33,50 € für die „Ehrenrunde der Polizei Gifhorn“, und niemand kam. Die Polizei fährt nur auf der Autobahn vor, auf der
// Mini Adam fährt, verkehr-test, und wurde der Topf woanders voll, fiel die Ehrenrunde aus: 12 von 24 Mal in acht
// simulierten Streams. In den Szenen und aus der Drohne ging die Kofferraum-Kamera an, die nur der Mittelbildschirm zeigt.)
import assert from 'node:assert/strict';
import { buehne, LANE } from './lib/verkehrslabor.mjs';
import { AKTIONEN, CHAT, HEY_OMI, MEGAFON_WUENSCHE, SAMMELAKTIONEN } from '../src/data.js';
import { chargeOf, dockHalt } from '../src/world/xxl/charge.js';
import { messen } from './sprache-probe.mjs';
import { places } from '../src/map/graph.js';
import { DRIVERS, makeStream } from './stream-sim.mjs';

let checks = 0;
let fails = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const sammlung = (id) => SAMMELAKTIONEN.find((a) => a.id === id);
const geschafft = (S, ab) => S.log.chat.some((l) => l.t >= ab && /^Sammelaktion ».*« geschafft/.test(l.text));
/** Ein Stream, der mitschreibt, was kommt: die Hupe, die Kofferraum-Kamera, das grüne Bild, die Polizei. */
function stream(seed, driver = DRIVERS.zuegig) {
  const S = makeStream({ seed, driver, endless: true });
  const g = S.game;
  const kam = [];
  const merke = (was) => kam.push({ was, t: g.t, frei: !g.offAutobahn && !g.bau.active, szene: !!(g.tv || g.charging || g.automat || g.funkloch > 0), drohne: g.drohne });
  g.audio.horn = () => merke('hupen');
  g.fx.trunk = () => merke('kofferraum');
  const gruen = g.fx.green;
  g.fx.green = (dur) => (merke('frosch'), gruen(dur));
  // die Polizei wie in world/traffic.js: nur auf der Autobahn, auf der er fährt. (Ihr Wagen ist im nächsten Bild vorbei)
  g.traffic.police = (s, text) => (g.offAutobahn ? null : (merke(text === 'DANKE, CHAT!' ? 'polizei' : 'streife'), { s }));
  // (von selbst kommt hier nichts davon, auch kein Frosch und kein Funkloch)
  g.T.sammel = g.T.trunk = g.T.police = g.T.frog = g.T.funkloch = Infinity;
  return { ...S, S, g, kam };
}
const hinweis = (S, re, ab) => S.log.toast.filter((x) => x.t >= ab && re.test(x.text));

// --- 1. Die Ehrenrunde der Polizei Gifhorn wartet auf die Autobahn -----------------------------------------------------
{
  let warten = 0;
  for (const seed of [1, 2, 3]) {
    const { S, g, kam, step } = stream(seed);
    // der Topf wird im Startort voll
    step(2);
    ok(g.offAutobahn, `Keim ${seed}: Der Stream beginnt schon auf der Autobahn, prüft der Abschnitt noch?`);
    const t0 = g.t;
    g.finishSammel(sammlung('polizei'), 33.5);
    for (let i = 0; i < 1200 && !kam.length; i++) step(0.5);
    const [k] = kam;
    ok(k && k.was === 'polizei' && k.frei, `Keim ${seed}: Die Ehrenrunde kam ${k ? `als ${k.was}, ${k.frei ? 'auf der Autobahn' : 'wo sie nicht fahren kann'}` : 'zehn Minuten lang nicht'}`);
    ok(hinweis(S, /Ehrenrunde.*auf der nächsten freien Autobahn/, t0).length === 1, `Keim ${seed}: Am Rand steht nicht einmal, worauf die Ehrenrunde wartet`);
    step(2);
    ok(hinweis(S, /^🚓 Jetzt kommt sie/u, t0 + 5).length === 1, `Keim ${seed}: Kommt sie erst ${k ? (k.t - t0).toFixed(0) : '?'} s später, steht nicht am Rand, wofür`);
    if (k) warten = Math.max(warten, k.t - t0);
    // … und auf der Autobahn gleich, ohne einen Hinweis. (Eine Baustelle ist noch keine)
    for (let i = 0; i < 1200 && (g.offAutobahn || g.bau.active || g.policeCar); i++) step(0.5);
    kam.length = 0;
    const t1 = g.t;
    g.finishSammel(sammlung('polizei'), 33.5);
    ok(kam.length === 1 && kam[0].was === 'polizei' && !hinweis(S, /^🚓/u, t1).length, `Keim ${seed}: Auf der Autobahn kommt sie nicht gleich (${kam.length}-mal)`);
    // … und in der Baustelle erst dahinter
    kam.length = 0;
    g.policeCar = null;
    const echt = Object.getOwnPropertyDescriptor(g.bau, 'active');
    Object.defineProperty(g.bau, 'active', { configurable: true, get: () => true });
    g.finishSammel(sammlung('polizei'), 33.5);
    step(5);
    ok(!kam.length, `Keim ${seed}: Sie fährt in die Baustelle`);
    if (echt) Object.defineProperty(g.bau, 'active', echt);
    else delete g.bau.active;
    for (let i = 0; i < 1200 && !kam.length; i++) step(0.5);
    ok(kam.length === 1 && kam[0].was === 'polizei' && kam[0].frei, `Keim ${seed}: Hinter der Baustelle kommt sie nicht`);
  }
  console.log(`Ehrenrunde der Polizei Gifhorn: kommt immer, spätestens nach ${warten.toFixed(0)} s auf der nächsten Autobahn`);
  // … und keine Streife ohne Anlass drängelt sich vor. (Code-Audit 11 R81-A25, 30.12.2026, beim Mitlesen eines Streams nach
  // Hannover: Der Topf wurde in Soltau voll. Auf der nächsten Autobahn kam sofort eine zufällige Streife, die nach der Zeit im
  // Ort auch fällig war. Die bezahlte Ehrenrunde wartete hinter ihr, dann kam eine Baustelle, und es waren zwei Minuten mehr)
  for (const bezahlt of [true, false]) {
    for (const seed of [1, 2, 3]) {
      const { g, kam, step } = stream(seed);
      for (let i = 0; i < 2400 && !(g.offAutobahn && g.player.s > 3000); i++) step(0.5);
      ok(g.offAutobahn && !kam.length, `Keim ${seed}: Der Wagen kommt nicht in den nächsten Ort, prüft der Abschnitt noch?`);
      g.T.police = 0;
      if (bezahlt) g.finishSammel(sammlung('polizei'), 33.5);
      for (let i = 0; i < 2400 && !kam.length; i++) step(0.5);
      ok(kam[0]?.was === (bezahlt ? 'polizei' : 'streife'), `Keim ${seed}: ${bezahlt ? 'Die Ehrenrunde ist bezahlt' : 'Keine Ehrenrunde steht aus'}, und auf der nächsten Autobahn kommt ${kam[0]?.was ?? 'niemand'}`);
    }
  }
  // … auch nicht in der knappen Sekunde zwischen dem letzten Beitrag („Ziel erreicht! 🎯“) und Claudias „geschafft“.
  // (Code-Audit 11 R82-A40, 31.12.2026, Fund von Codex)
  for (const id of ['polizei', 'hupen']) {
    for (const seed of [1, 2, 3]) {
      const { g, kam, step } = stream(seed);
      for (let i = 0; i < 2400 && (g.offAutobahn || g.bau.active || g.player.s < 3500); i++) step(0.5);
      g.sammel = sammlung(id);
      g.onStream({ type: 'sammel', amount: 3.5, sum: 33.5, goal: 30, half: false, done: true });
      g.T.police = 0.25;
      step(3);
      ok(kam[0]?.was === (id === 'polizei' ? 'polizei' : 'streife'), `Keim ${seed}: Der Topf für ${id} ist eben voll, eine Streife fällig, und es kommt ${kam[0]?.was ?? 'niemand'}`);
    }
  }
  // … und wo keine Autobahn ist, sammelt niemand für sie. (Beim Mitlesen eines Streams in Jordanien: Zwischen Amman und
  // Petra gibt es keine, die bezahlte Ehrenrunde wartete vergeblich)
  const { g, step } = stream(4);
  const gesammelt = () => {
    const ids = new Set();
    for (let i = 0; i < 80; i++) {
      g.T.sammel = 0;
      g.sammel = null;
      step(1 / 30);
      if (g.sammel) ids.add(g.sammel.id);
    }
    g.sammel = null;
    g.T.sammel = Infinity;
    return ids;
  };
  step(2);
  const ab = g.offAutobahn;
  const dort = gesammelt();
  ok(ab && g.offAutobahn && dort.size === 3 && !dort.has('polizei'), `Abseits der Autobahn sammelt der Chat für: ${[...dort]}`);
  for (let i = 0; i < 1200 && g.offAutobahn; i++) step(0.5);
  const hier = gesammelt();
  ok(!g.offAutobahn && hier.size === 4, `Auf der Autobahn sammelt der Chat für: ${[...hier]}`);
}

// Volle Überholspur, obwohl die Autobahn selbst frei ist. Hier entscheidet der echte Verkehr über
// den Platz. Eineinhalb Minuten lang ist jede Lücke zu klein. Erst dann fahren die drei Wagen ab.
{
  const P = { s: 6500, x: LANE(3), v: 30, speed: 30, len: 4.7, w: 1.9 };
  const B = buehne({ spieler: P });
  B.spiele(1 / 60);
  for (const d of [176, 115, 60]) B.auto(P.s - d, 1, 128);
  const { S, g, step } = stream(3);
  step(1);
  for (let i = 0; i < 1200 && (g.offAutobahn || g.bau.active); i++) step(0.5);
  const start = g.t;
  let versuche = 0;
  let runden = 0;
  let bezahlt = true;
  g.traffic.police = (s, text, v, options) => {
    if (text !== 'DANKE, CHAT!') return null;
    versuche++;
    bezahlt &&= options?.ehrenrunde === true;
    const wagen = B.tr.police(P.s, text, P.speed, options);
    if (wagen) {
      // Der Wagen aus dem zweiten Verkehrslabor muss auch im Stream ankommen.
      runden++;
      wagen.s = s - 50;
      g.traffic.cars = [wagen];
    }
    return wagen;
  };
  g.finishSammel(sammlung('polizei'), 33.5);
  step(90);
  ok(versuche > 1 && !runden, `Volle Spur, nach 90 s ${versuche} Versuche und ${runden} Einsätze`);
  ok(hinweis(S, /Ehrenrunde.*auf der nächsten freien Autobahn/, start).length === 1, 'Bei voller Spur fehlt der einmalige Hinweis auf die Ehrenrunde');
  const bisher = versuche;
  B.tr.reset();
  B.spiele(1 / 60);
  for (let i = 0; i < 1200 && !runden; i++) step(0.5);
  ok(g.sirenLevel > 0, 'Nach Freigabe nicht in Hörweite');
  g.traffic.cars = [];
  step(30);
  ok(bezahlt, 'Die bezahlte Runde wird wie ein gewöhnlicher Ruf behandelt');
  ok(runden === 1 && versuche === bisher + 1, `Nach der Freigabe ${versuche - bisher} neue Versuche und ${runden} Einsätze, jeweils einmal erwartet`);
  ok(hinweis(S, /^🚓 Jetzt kommt sie/u, start + 90).length === 1, 'Nach 90 s Wartezeit fehlt die einmalige Ankündigung der Ehrenrunde');
}

// #541. Erst ein Martinshorn in Hörweite erfüllt die bezahlte Runde.
// Der erste Wagen verschwindet aus dem Verkehr oder biegt auf die Landstraße ab.
// Auch ein zweiter Versuch kann verloren gehen.
for (const seed of [3, 11]) for (const fall of ['weg', 'abfahrt', 'zweimal', 'gehoert', 'streife', 'neustart']) {
  const { tr } = buehne({ keim: seed });
  tr.passive = false;
  const { game: g, trip, p, step } = makeStream({ driver: { ...DRIVERS.mittel, cruise: 155 }, seed, traffic: tr });
  g.T.sammel = g.T.trunk = g.T.frog = g.T.police = g.T.funkloch = Infinity;
  const frei = () => !g.offAutobahn && !g.bau.active && !g.sammelWartet() && p.s >= 4700 && trip.bisAbfahrt() >= 1300;
  for (let i = 0; i < 700 && !frei(); i++) step(0.5);
  assert.ok(frei());
  tr.reset();
  tr.passive = false;
  let rufe = 0, chat = 0, sammlungen = 0;
  const rufen = tr.police.bind(tr);
  tr.police = (...args) => {
    const wagen = rufen(...args);
    if (wagen) rufe++;
    return wagen;
  };
  const schreiben = g.burst.bind(g);
  g.burst = (zeilen, ...args) => {
    if (zeilen === CHAT.police) chat++;
    if (zeilen === CHAT.sammelDone) sammlungen++;
    return schreiben(zeilen, ...args);
  };
  const ort = `Keim ${seed}, ${fall}`;
  if (fall === 'streife') g.callPolice('TEST');
  else g.finishSammel(sammlung('polizei'), 33.5);
  const wagen = g.policeCar;
  assert.ok(wagen && rufe === 1, ort);
  const hoeren = () => {
    for (let i = 0; i < 600 && g.policeCar && !g.sirenLevel; i++) step(1 / 30);
    ok(g.sirenLevel > 0, ort + ' ohne hörbares Martinshorn');
  };
  if (fall === 'gehoert') hoeren();
  if (fall === 'abfahrt') tr.hinaus(wagen);
  else tr.cars = tr.cars.filter(c => c !== wagen);
  step(1 / 30);
  const neu = ['weg', 'abfahrt', 'zweimal'].includes(fall);
  ok(g.ehrenrunde === (neu || fall === 'neustart'), ort + ' falsch vorgemerkt');
  if (fall === 'abfahrt') tr.cars = [];
  if (fall === 'neustart') g.start({ upgrades: {}, best: {} });
  else g.bildWeg(2.5);
  step(2);
  ok(rufe === 1, ort + ' schon im Funkloch wieder da');
  step(2.2);
  if (fall === 'zweimal' && g.policeCar) {
    tr.cars = [];
    step(1.3);
  }
  if (neu) hoeren();
  ok(rufe === (fall === 'zweimal' ? 3 : neu ? 2 : 1) && !g.ehrenrunde, ort + ' falsche Einsatzzahl');
  ok(chat === 1 && sammlungen === (fall === 'streife' ? 0 : 1), ort + ' falsche Chatmeldungen');
  ok(g.polizeiN === (fall === 'neustart' ? 0 : 1), ort + ' falsch im Abspann');
}

// Keim 1, Tempo 130, 125 m hinter Mini Adam fährt ein Kompaktwagen mit 70. Am üblichen Startplatz
// ist gerade Platz, aber vor dem ersten hörbaren Ton wäre die bezahlte Runde schon verschwunden.
{
  const { sirenAt } = await import('../src/game/game.js');
  for (const ehrenrunde of [false, true]) {
    const P = { s: 6500, x: LANE(3), v: 130 / 3.6, speed: 130 / 3.6, len: 4.7, w: 1.9 };
    const B = buehne({ spieler: P, keim: 1 });
    B.spiele(1 / 60);
    const langsam = B.auto(P.s - 125, 1, 70);
    const pol = B.tr.police(P.s, 'X', P.speed, { ehrenrunde });
    if (!ehrenrunde) {
      ok(pol && pol.s === P.s - 170, 'Ein gewöhnlicher Ruf sucht vor dem langsameren Wagen');
      continue;
    }
    ok(pol && pol.s - langsam.s >= 40 + langsam.len && pol.s <= P.s - 60, 'Die Ehrenrunde startet hinter dem langsameren Wagen oder ohne Anlauf');
    let gehoert = false;
    B.spiele(20, () => {
      if (!pol || !B.tr.cars.includes(pol)) return false;
      if (sirenAt(pol.s - P.s) > 0) gehoert = true;
    });
    ok(gehoert, 'Die bezahlte Ehrenrunde kommt nicht in Hörweite');
  }
}

// --- 2. Eine Sammelaktion wartet, bis die Szene oder das Funkloch vorbei ist ---------------------------------------------
{
  const lagen = {
    'eine Folge BrunnenTV': (g) => {
      const i = places.findIndex((p) => p.name === 'Fulda');
      g.startBrunnenTV({ place: i, name: places[i].name, goal: places[i].name }, { kind: 'stadt', place: i, s0: 0, s1: 800, spotS: 480 }, { way: true });
      return () => !!g.tv;
    },
    'ein Funkloch': (g) => (g.bildWeg(6), () => g.funkloch > 0),
  };
  for (const [name, beginnt] of Object.entries(lagen)) {
    for (const { id } of SAMMELAKTIONEN) {
      const { S, g, kam, step } = stream(4);
      step(2);
      for (let i = 0; i < 1200 && (g.offAutobahn || g.bau.active); i++) step(0.5);
      ok(S.trip.section.kind === 'ab' && !g.offAutobahn && !g.bau.active, `${name} soll auf freier Autobahn beginnen`);
      const laeuft = beginnt(g);
      step(1);
      ok(laeuft(), `${name} beginnt nicht, prüft der Abschnitt noch?`);
      const t0 = g.t;
      g.finishSammel(sammlung(id), 20);
      let mitten = false;
      for (let i = 0; i < 240 && !kam.length; i++) {
        step(0.25);
        if (laeuft() && geschafft(S, t0)) mitten = true;
      }
      const [k] = kam;
      ok(!mitten, `»${sammlung(id).name}« feiert Claudia mitten in ${name}`);
      ok(k && k.was === id && !k.szene, `»${sammlung(id).name}« kam ${k ? (k.szene ? `mitten in ${name}` : `als ${k.was}`) : `nach ${name} nicht`}`);
    }
  }
  console.log(`Sammelaktionen: alle ${SAMMELAKTIONEN.length} erst nach der Szene, keine fällt aus`);
  // … auch, wenn das Bild erst ausfällt, während sie schon auf ihren Einsatz wartet: die Party auf das Cockpit, die Polizei
  // auf eine freie Spur. Beide begannen dann mitten im Funkloch. (Code-Audit 11 R83-A63, 31.12.2026, Fund von Codex)
  for (const id of ['kofferraum', 'polizei']) {
    for (const seed of [1, 4, 5]) {
      const { S, g, kam, step } = stream(seed);
      step(2);
      for (let i = 0; i < 1200 && (g.offAutobahn || g.bau.active); i++) step(0.5);
      const vorfahren = g.traffic.police;
      g.traffic.police = () => null;
      g.drohne = true;
      const t0 = g.t;
      g.sammel = sammlung(id);
      g.onStream({ type: 'sammel', amount: 3.5, sum: 33.5, goal: 30, half: false, done: true });
      step(1.2);
      ok(geschafft(S, t0) && !kam.length, `Keim ${seed}: »${sammlung(id).name}« wartet nicht auf ihren Einsatz, prüft der Abschnitt noch?`);
      g.bildWeg(6);
      step(0.5);
      g.traffic.police = vorfahren;
      g.drohne = false;
      for (let i = 0; i < 480 && !kam.length; i++) step(0.25);
      step(5);
      ok(kam.length === 1 && kam[0].was === id && !kam[0].szene, `Keim ${seed}: »${sammlung(id).name}« kam ${kam.length ? `${kam.length}-mal, ${kam[0].szene ? 'mitten im Funkloch' : `als ${kam[0].was}`}` : 'nach dem Funkloch nicht'}`);
    }
  }
}

// --- 3. Die Kofferraum-Kamera: nur, wo man sie sieht -----------------------------------------------------------------------
// (sie steht auf dem Mittelbildschirm, screen.js drawTrunkCam; das Kärtchen der Drohne zeigt nur Tacho und Karte)
{
  const { S, g, kam, step } = stream(5);
  for (let i = 0; i < 1200 && (g.offAutobahn || g.player.s < 2200 || g.navi.stopping); i++) step(0.5);
  const gekauft = { true: new Set(), false: new Set() };
  const gestartet = { true: new Set(), false: new Set() };
  const kauf = g.liveAktion;
  for (const drohne of [true, false]) {
    g.drohne = drohne;
    g.liveAktion = (a) => gekauft[drohne].add(a.id);
    for (let i = 0; i < 80; i++) {
      g.T.trunk = g.T.sammel = 0;
      g.sammel = null;
      step(1 / 30);
      if (g.sammel) gestartet[drohne].add(g.sammel.id);
    }
  }
  g.liveAktion = kauf;
  g.sammel = null;
  g.T.sammel = g.T.trunk = Infinity;
  ok(gekauft.false.has('trunk') && !gekauft.true.has('trunk') && gekauft.true.size >= 3, `Aktionen im Cockpit: ${[...gekauft.false]} · aus der Drohne: ${[...gekauft.true]}`);
  ok(gestartet.false.has('kofferraum') && !gestartet.true.has('kofferraum') && gestartet.true.size === 3, `Sammelaktionen im Cockpit: ${[...gestartet.false]} · aus der Drohne: ${[...gestartet.true]}`);
  // … und wechselt er zur Drohne, während der Topf voll wird, steigt die Party, sobald das Cockpit wieder im Bild ist
  kam.length = 0;
  g.drohne = true;
  const t0 = g.t;
  g.finishSammel(sammlung('kofferraum'), 20);
  step(8);
  ok(!kam.some((k) => k.was === 'kofferraum') && hinweis(S, /Kofferraum-Party.*sobald das Cockpit im Bild ist/, t0).length === 1, 'Kofferraum-Party aus der Drohne: Die Kamera geht ungesehen an, oder kein Hinweis');
  g.drohne = false;
  step(2);
  ok(kam.filter((k) => k.was === 'kofferraum' && !k.drohne).length === 1, 'Kofferraum-Party: Zurück im Cockpit steigt sie nicht');
  console.log('Kofferraum-Kamera: gekauft nur im Cockpit, die Party wartet darauf');
}

// --- 4. Ein Megafon-Wunsch wartet hinter einer Szene ------------------------------------------------------------------------
{
  const { S, g, step } = stream(6);
  step(30);
  const megafon = AKTIONEN.find((a) => a.id === 'megafon');
  const t0 = g.t;
  g.liveAktion(megafon, 'Brunnenfreund');
  const i = places.findIndex((p) => p.name === 'Fulda');
  g.startBrunnenTV({ place: i, name: places[i].name, goal: places[i].name }, { kind: 'stadt', place: i, s0: 0, s1: 800, spotS: 480 }, { way: true });
  const wunsch = () => S.log.speak.filter((l) => l.t >= t0 && l.who === 'megafon' && l.label.endsWith('Brunnenfreund') && MEGAFON_WUENSCHE.includes(l.text));
  let mitten = 0;
  for (let k = 0; k < 240 && !wunsch().length; k++) {
    step(0.25);
    if (g.tv) mitten = wunsch().length;
  }
  ok(!mitten, 'Megafon-Wunsch: Er platzt in die Folge');
  ok(wunsch().length === 1 && !g.tv, `Megafon-Wunsch: Nach der Folge ruft ihn niemand (${wunsch().length}-mal)`);
  console.log('Megafon-Wunsch: nach der Szene');
}

// --- 5. „Hey OMI“ wartet hinter einer Szene ---------------------------------------------------------------------------------
// (30.12.2026: James dankte für »Hey OMI«, die 5 € waren gebucht, und gleich danach begann ein Ladestopp oder eine Folge:
// Die Bitte entfiel still, und die nächste zahlte schon für die nächste. Etwa jede dreißigste war nie zu hören)
for (const [szene, an, aus] of [
  ['Laden', (g) => Object.defineProperty(g, 'charging', { get: () => true, configurable: true }), (g) => delete g.charging],
  ['Kaugummiautomat', (g) => Object.defineProperty(g, 'automat', { get: () => ({}), configurable: true }), (g) => delete g.automat],
]) {
  const { S, g, step } = stream(7);
  step(30);
  for (let i = 0; i < 600 && (g.tv || g.charging || g.automat || g.funkloch > 0 || g.speech.busy); i++) step(0.5);
  const t0 = g.t;
  const bitte = HEY_OMI[(g.heyOmiN || 0) % HEY_OMI.length].bitte;
  g.liveAktion(AKTIONEN.find((a) => a.id === 'heyomi'), 'Brunnenfreund');
  an(g);
  const da = () => S.log.speak.filter((l) => l.t >= t0 && l.who === 'durchsage' && l.text === bitte).length;
  // (die Szene steht hier still, ohne Ladevorgang oder Ziehung: länger als die 40 s, die eine unbezahlte Durchsage wartet)
  for (let i = 0; i < 100; i++) {
    step(0.5);
    an(g);
  }
  const mitten = da();
  aus(g);
  for (let i = 0; i < 480 && !da(); i++) step(0.5);
  ok(!mitten, `Hey OMI, ${szene}: Die Bitte platzt in die Szene`);
  ok(da() === 1, `Hey OMI, ${szene}: bezahlt und danach ${da()}-mal zu hören statt einmal`);
}
// (Hinweis von Codex, 30.12.2026: Begann die Szene erst nach der Bitte, noch vor der Antwort, blieben Heizung und OMI ganz aus)
for (const szene of ['charging', 'automat']) {
  const { S, g, step } = stream(7);
  step(30);
  for (let i = 0; i < 600 && (g.tv || g.charging || g.automat || g.funkloch > 0 || g.speech.busy); i++) step(0.5);
  const v = HEY_OMI[(g.heyOmiN || 0) % HEY_OMI.length];
  const t0 = g.t;
  const gesagt = (wer, text) => S.log.speak.filter((l) => l.t >= t0 && l.who === wer && l.text === text).length;
  g.liveAktion(AKTIONEN.find((a) => a.id === 'heyomi'), 'Brunnenfreund');
  for (let i = 0; i < 2400 && !gesagt('durchsage', v.bitte); i++) step(0.05);
  step(v.bitte.length / 14 + 0.12);
  ok(gesagt('durchsage', v.bitte) === 1 && !gesagt('nomi', v.omi), `Hey OMI, ${szene}: Die Szene soll zwischen Bitte und Antwort beginnen`);
  Object.defineProperty(g, szene, { get: () => ({}), configurable: true });
  step(50);
  const mitten = gesagt('nomi', v.omi);
  delete g[szene];
  step(40);
  ok(!mitten && gesagt('nomi', v.omi) === 1, `Hey OMI, ${szene} nach der Bitte: OMI antwortet ${mitten}-mal in der Szene und ${gesagt('nomi', v.omi)}-mal insgesamt statt einmal danach`);
  ok(g.heizung[v.heiz], `Hey OMI, ${szene} nach der Bitte: Die Heizung bleibt aus`);
}
console.log('Hey OMI: nach der Szene');

// Echte Sprachschlange. Die Bitte wartet in der Satzpause oder spricht bereits,
// wenn die Ladeszene beginnt. Der Wunsch findet die Schlange voll oder wartet länger als 30 s.
// (gekauft wird, sobald einmal niemand spricht, je nach Verschiebung erst nach 108 s: Der Stream läuft fünf Minuten, und ob
// die Heizung an ist, zählt gleich nach OMIs Antwort. Später dreht vielleicht schon die nächste Bitte daran)
for (const lage of ['Satzpause', 'spricht', 'voll', 'lang']) {
  const omi = lage === 'Satzpause' || lage === 'spricht';
  const aktion = AKTIONEN.find((a) => a.id === (omi ? 'heyomi' : 'megafon'));
  let kauf, bitte, antwort, erledigt;
  const toene = [];
  const titel = [];
  const { saetze } = messen({ min: 5, laeufe: [['mittel', 5]], vorbereiten(g) {
    g.T.trunk = g.T.durchsage = Infinity;
    g.world.hold = () => {};
    g.audio.megafon = () => toene.push(g.t);
    const zeige = g.ui.megafon;
    g.ui.megafon = (...args) => (titel.push(g.t), zeige(...args));
    const update = g.update.bind(g);
    g.update = (...args) => {
      const r = update(...args);
      const sp = g.speech;
      if (!kauf && g.t > 16 && g.dsQuiet(g.voiceUntil) && g.heyOmiKaufbar() && !sp.satzPause && !sp.current) {
        kauf = g.t;
        bitte = HEY_OMI[g.heyOmiN || 0];
        g.liveAktion(aktion, 'Brunnenfreund');
        sp.say('Einen Moment.', 'adam', { dauer: omi ? 1.15 : lage === 'lang' ? 35 : 5 });
        if (lage === 'voll') for (let i = 0; i < 3; i++) sp.say('Wartet ' + i, 'adam');
        if (omi) g.later(lage === 'spricht' ? 2 : 1.28, () => {
          const s0 = g.player.s - dockHalt(chargeOf({ kind: 'park', park: 0 }).u);
          g.akku.start({ park: 0, name: 'Prüfplatz', sec: { kind: 'park', park: 0, s0, s1: g.player.s + 200 } });
        });
      }
      if (bitte && sp.current?.text === bitte.omi) antwort ??= g.t;
      if (antwort && g.t > antwort + 1) erledigt ??= g.heizung[bitte.heiz] && !g.ds.extra;
      return r;
    };
  } });
  // (100 s nach dem Kauf ist auch das Megafon längst durch, und der nächste Zuschauer hat es noch nicht gekauft)
  const ganz = saetze.filter((s) => s.started >= kauf && s.started < kauf + 100 && s.ended && !s.cutBy);
  const rufe = titel.filter((t) => t < kauf + 100);
  if (omi) {
    for (const text of [bitte?.bitte, bitte?.omi]) ok(ganz.filter((s) => s.text === text).length === 1, `Laden (${lage}): „${text}“ fehlt oder kommt mehrmals`);
    ok(erledigt, `Laden (${lage}): Heizung aus oder Bitte noch offen`);
  } else {
    ok(rufe.length === 1 && toene.filter((t) => t === rufe[0]).length === 1 && ganz.filter((s) => MEGAFON_WUENSCHE.includes(s.text)).length === 1, `Megafon (${lage}): Ton bei ${toene} und Untertitel bei ${rufe}`);
  }
}

// Beim Direktkauf soll der Chat den Einsatz auch sehen können.
{
  const { g, step } = stream(4);
  step(2);
  for (let i = 0; i < 1200 && (g.player.s < 3000 || g.sammelWartet()); i++) step(0.5);
  const kauf = [];
  g.liveAktion = (a) => kauf.push([a.id, g.funkloch]);
  g.bildWeg(6);
  g.T.trunk = 0;
  step(1);
  ok(g.funkloch > 0 && !kauf.length, 'Einzelaktion während des Funklochs gekauft');
  step(8);
  ok(kauf.length === 1 && !(kauf[0][1] > 0), 'Einzelaktion nach dem Funkloch nicht genau einmal gekauft');
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
if (fails) process.exit(1);
console.log('Bezahlt ist bezahlt: in Ordnung');
