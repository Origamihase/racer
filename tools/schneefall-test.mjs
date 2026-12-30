// Bei Frost schneit es (Issue 673; der Eigentümer, 30.12.2026, auf die Frage „Soll es bei Frost schneien statt regnen?“: „Ja,
// bei Frost fallen Flocken“, und dazu: „Achte drauf, dass es schön und performant umgesetzt wird.“). Bis dahin regnete es bei
// −9 °C, und die Anzeige im Cockpit stieg dafür auf 0 °C.
// 1. Aus der Luft an der Straße wird Regen oder Schnee, unterwegs weich von einem ins andere.
// 2. Im Schneefall sagt niemand, dass es regnet (und umgekehrt): zwei ganze Schauer mit allen Stimmen und dem Chat, dazu Töpfe,
//    Angebote, Wertung und Wunschbrunnen.
// 3. Die Flocken hängen in der Welt: Geradeaus, beim Spurwechsel, am Hang und in der Kurve bleibt jede, wo sie ist, gerechnet
//    mit den Zeilen des Shaders.
// 4. Ein Zug auf der Grafikkarte, nie mehr Ecken als der Regen mit einem Viertel dazu; ohne Schauer nichts.
// 5. Auf der Scheibe liegen Flocken, sie tauen zu Tropfen, und der Schnee bleibt an den stehenden Wischern hängen.
// 6. Schirme bleiben offen, im Becken gibt es keine Regenringe, die Straße ist nur feucht, und der Regen ist nicht zu hören.
//
//   node tools/schneefall-test.mjs
import * as THREE from 'three';
import { DRIVERS, makeStream } from './stream-sim.mjs';
import { mitStimme } from './lib/stimme.mjs';
import { rechner } from './lib/glsl.mjs';
import { CHAT, BOARD, DURCHSAGEN_REGEN, DURCHSAGEN_SCHNEE } from '../src/data.js';
import { FACTS, untag } from '../src/game/game.js';
import { ALL } from '../src/game/durchsagen.js';
import { lichtAus, wertungFor, WERTUNG_CHAT } from '../src/game/wertung.js';
import { wunschTexte } from '../src/game/rubriken.js';
import { flockenBei, SCHAUER } from '../src/game/zustand.js';
import { kalender } from '../src/world/jahreszeit.js';
import { places } from '../src/map/graph.js';
import { J } from '../src/game/trip.js';
import { loadLandscape } from '../src/map/landscape.js';

await loadLandscape();
let checks = 0;
let fails = 0;
const ok = (c, text) => {
  checks++;
  if (!c && ++fails <= 20) console.error('FEHLER: ' + text);
};
/** Es regnet: „Regen“, „regnet“, „Tropfen“ … („Geldregen“ und „Regenbogen“ sind kein Wetter) */
const REGEN = /(?<!geld)\bregen(?!bogen|sburg)|regnet(?! Herzen)|\btropf/i;
const SCHNEE = /schnee|schneit|flocke/i;

/** Ein Stream bei so viel Grad draußen (trocken). */
function strom(grad, seed) {
  const s = makeStream({ seed });
  const g = s.game;
  g.kalender = null;
  g.aussen = grad;
  return { s, g };
}

// --- 1. Regen oder Schnee ---
for (const [grad, soll] of [[-9, 1], [-3, 1], [-0.5, 1], [0, 0.5], [0.5, 0], [3, 0], [14, 0]]) ok(flockenBei(grad) === soll, `${grad} °C: ${flockenBei(grad)} statt ${soll}`);
{
  const { s, g } = strom(-4, 3);
  const W = g.weather;
  const zieheAuf = () => {
    W.cool = 0;
    W.calm = 99;
    for (let i = 0; i < 600 && !W.active; i++) s.step(s.DT);
    for (let i = 0; i < 20 / s.DT && W.level < 0.5; i++) s.step(s.DT);
  };
  zieheAuf();
  ok(W.active && g.schneit && W.flocken === 1, `Schauer bei −4 °C: Anteil Schnee ${W.flocken}`);
  ok(g.aussenHier() === -4, `Im Schneefall zeigt das Cockpit ${g.aussenHier()} °C statt −4`);
  // unterwegs wird es milder: In ein paar Sekunden geht der Schnee in Regen über, ohne Sprung
  W.dur = 60;
  g.aussen = 4;
  let groesster = 0;
  let dauer = 0;
  while (W.flocken > 0 && dauer < 20) {
    const vor = W.flocken;
    s.step(s.DT);
    dauer += s.DT;
    groesster = Math.max(groesster, vor - W.flocken);
  }
  ok(groesster <= s.DT / 5 && dauer > 4 && dauer < 9, `Schnee → Regen: ${dauer.toFixed(1)} s, größter Schritt ${groesster.toFixed(3)}`);
  ok(!g.schneit && g.aussenHier() >= 0, 'Bei 4 °C schneit es weiter');
}
// am echten Startort: Mitten im Winter regnet es in Kapstadt und in Funchal, in Oslo schneit es im selben Schauer. (Die
// Gegenprobe von Codex, Issue 673: Dort schneit es an keinem Tag des Jahres)
for (const [name, soll] of [['Oslo', 1], ['Kapstadt', 0], ['Funchal', 0]]) {
  const p = places.find((x) => x.name === name);
  const { game: g } = makeStream({ seed: 4, start: p.node, place: p.i });
  for (const [tag, winter] of soll ? [[new Date(2028, 0, 15, 12), true]] : [[new Date(2028, 0, 15, 12), true], [new Date(2028, 6, 15, 12), true], [new Date(2028, 6, 15, 12), false]]) {
    g.kalender = kalender(+tag, winter ? 'winter' : undefined);
    ok(g.flockenHier() === soll, `${name}, ${tag.toLocaleDateString('de')}: Anteil Schnee ${g.flockenHier()} bei ${g.gradHier().toFixed(1)} °C`);
  }
}

// … und in den Süden: Der Schauer fliegt mit, der Schnee nicht. Bei der Überfahrt springt der Ort, während das Bild schwarz
// ist, und schon in der Halle drüben fällt, was dort fällt. (Codex, Issue 673: 46 m hinter der Landung in Kapstadt waren noch
// 45 % Flocken aus Frankfurt dabei)
for (const [von, nach] of [['Frankfurt am Main', 'Kapstadt'], ['Kapstadt', 'Frankfurt am Main']]) {
  const [a, b] = [von, nach].map((n) => places.find((x) => x.name === n));
  const { step, trip, game: g, DT } = makeStream({ driver: DRIVERS.zuegig, seed: 1, endless: true, start: a.node, place: a.i });
  g.navi.opening = false;
  g.navi.overbid(trip.s, 'Prüfstand', 10, g.navi.targets[b.i]);
  g.T.funkloch = Infinity;
  g.kalender = kalender(+new Date(2028, 0, 15, 12), 'winter');
  const W = g.weather;
  let term = null;
  let drueben = 0;
  for (let k = 0; k < 60000 && !(term && trip.s > term.s1 + J.termOut); k++) {
    // (das Ziel bleibt: kein Gebot, kein Zuschlag)
    g.T.bid = Math.max(g.T.bid, 99);
    g.auction.abFor = null;
    g.eco.sinceArrival = 0;
    if (g.auction.phase === 'fest') g.auction.phase = 'offen';
    if (trip.section.kind === 'term') {
      term ??= trip.section;
      Object.assign(W, { active: true, level: 1, target: 1, dur: 60, announced: true });
    }
    if (!step(term ? DT : 0.5)) break;
    const wo = term ? trip.s - term.s1 : -Infinity;
    // (ein Schritt: Das Wetter rechnet mit der Stelle von eben)
    if (wo < 2 || trip.section.kind !== 'term') continue;
    drueben++;
    ok(W.flocken === g.flockenHier() && g.schneit === (nach !== 'Kapstadt'), `${von} → ${nach}, ${wo.toFixed(0)} m hinter der Landung: Anteil Schnee ${W.flocken.toFixed(2)} statt ${g.flockenHier().toFixed(2)}`);
  }
  ok(term?.transit === 'flug' && drueben > 30, `${von} → ${nach}: kein Flug (${term?.transit}, ${drueben} Schritte)`);
}

// --- 2. Niemand redet im Schnee vom Regen ---
for (const [topf, falsch] of [['snow', REGEN], ['snowStart', REGEN], ['snowEnd', REGEN]]) for (const z of CHAT[topf]) ok(!falsch.test(z), `CHAT.${topf}: „${z}“`);
ok(CHAT.snow.length >= 15 && CHAT.snowStart.length >= 8, 'zu wenige Zeilen zum Schnee');
for (const d of DURCHSAGEN_SCHNEE) ok(!REGEN.test(d.text), `Durchsage im Schnee: „${d.text}“`);
ok(!REGEN.test(BOARD.snow) && SCHNEE.test(BOARD.snow), 'OMI meldet den Schnee nicht');
for (const [grad, name, falsch] of [[-4, 'Schnee', REGEN], [6, 'Regen', /\bes schneit|schnee erkannt/i]]) {
  const da = new Set();
  mitStimme(({ spricht, takt }) => {
    for (const seed of [5, 11]) {
      const { s, g } = strom(grad, seed);
      const W = g.weather;
      const gesagt = spricht(g);
      const satz = (t) => (da.add(untag(t)), t);
      W.cool = 0;
      W.calm = 99;
      let ab = 0;
      const vorher = s.log.chat.length;
      for (let t = 0; t < 150; t += s.DT) {
        s.step(s.DT);
        takt();
        if (W.active && W.level > 0.35 && !ab) ab = g.t;
        if (W.active) W.dur = Math.max(W.dur, t < 90 ? 5 : 0);
        if (ab && W.level > 0.3) {
          ok(FACTS.regen(g) === (grad > 0) && FACTS.schneit(g) === grad < 0 && !FACTS.trocken(g), `${name}: Stichworte regen ${FACTS.regen(g)}, schneit ${FACTS.schneit(g)}, trocken ${FACTS.trocken(g)}`);
          const lage = g.offerSituation();
          ok(lage !== (grad > 0 ? 'schnee' : 'regen'), `${name}: Angebote zu „${lage}“`);
        }
      }
      ok(ab > 0, `${name}: kein Schauer`);
      const zeilen = [...s.log.chat.slice(vorher).filter((c) => c.t >= ab - 5).map((c) => c.text), ...gesagt.filter((x) => x.von >= ab - 5).map((x) => x.text)];
      for (const z of zeilen) {
        satz(z);
        // (Zitate erzählen, was damals war: „Es regnet nicht nur …“ darf stehen bleiben, wenn der Topf nicht vom Wetter jetzt handelt)
        const wetter = [...CHAT.rain, ...CHAT.rainStart, ...CHAT.rainEnd, ...DURCHSAGEN_REGEN.map((d) => d.text), BOARD.rain].map(untag).includes(untag(z));
        // Angebot und Job zählen beides, „acht Kilometer im Regen oder im Schnee“ passt immer. Und „regenmachtnix“ oder
        // „Regenschirmoma“ ist nur ein Zuschauer (data-nicks.js)
        const nur = z.replace(/Regen oder (im )?Schnee|\bregenmachtnix\d{0,2}\b|\bRegenschirm(?!e?n?s?\b)[\wäöüß]+/gi, '');
        ok(!(grad < 0 && wetter) && !(falsch.test(nur) && !/„/.test(z)), `${name}: „${z}“`);
      }
    }
  });
  ok(da.has(grad < 0 ? BOARD.snow : BOARD.rain), `${name}: OMI meldet ihn nicht`);
  const [an, ende] = grad < 0 ? [CHAT.snowStart, CHAT.snowEnd] : [CHAT.rainStart, CHAT.rainEnd];
  ok(an.some((z) => da.has(untag(z))) && ende.some((z) => da.has(untag(z))), `${name}: Der Chat sagt nichts zum Anfang oder Ende`);
}
ok(ALL.filter((d) => / ?schneit$/.test(d.when || '')).length === DURCHSAGEN_SCHNEE.length && ALL.filter((d) => /regen$/.test(d.when || '')).length === DURCHSAGEN_REGEN.length, 'Durchsagen ohne ihr Stichwort');
{
  const schnee = { level: 0.8, sky: 1, flocken: 1 };
  ok(lichtAus(schnee).key === 'schnee' && lichtAus({ ...schnee, flocken: 0 }).key === 'regen', 'Wertung: Licht im Schnee');
  const z = wertungFor({ key: 'Gelnhausen' }, { R: () => 0.01, weather: schnee });
  ok(!z.regenbogen && z.zeilen.every((q) => q.icon && !REGEN.test(String(q.wert))), 'Wertung: Regen oder Regenbogen im Schnee');
  ok(WERTUNG_CHAT.schnee.every((q) => !REGEN.test(q)), 'Wertung: Der Chat zeigt im Schnee auf den Regen');
  for (const t of Object.values(wunschTexte('regen', null, true)).flat()) ok(!REGEN.test(t) && (SCHNEE.test(t) || /zuckt/.test(t)), `Wunschbrunnen bei Frost: „${t}“`);
}

// Es taut (oder friert), während der Schauer aufzieht: Der Wunsch vom Wunschbrunnen erfüllt sich nur mit dem, was wirklich
// fällt, und genau einmal. (Codex, Issue 673: Um 9 s stand „WUNSCH ERFÜLLT! Es schneit!“ im Chat, und es regnete)
for (const grad of [-4, 4]) for (const wechsel of [null, 1, 3]) for (const selbst of [false, true]) {
  const { s, g } = strom(grad, 4);
  const schnee = grad < 0;
  const fall = `Wunsch ${schnee ? 'Schnee' : 'Regen'}, ${selbst ? 'der Schauer kommt von selbst' : 'bestellt'}${wechsel ? `, nach ${wechsel} s schlägt das Wetter um` : ''}`;
  if (selbst) Object.assign(g.weather, { cool: 0, calm: 99 });
  // (kommt er von selbst, ist der Wunsch eine Niete und noch nicht fällig: Der Schauer erfüllt ihn trotzdem)
  g.wunschOffen = { kind: 'regen', schnee, name: 'Testerin', ok: !selbst, ort: 'Fulda', rng: () => 0, at: g.t + (selbst ? 5 : 0) };
  const ab = s.log.chat.length;
  for (let t = 0; t < 22; t += s.DT) {
    if (wechsel && t > wechsel) g.aussen = -grad;
    s.step(s.DT);
  }
  const von = s.log.chat.slice(ab).filter((c) => c.name === 'Testerin' || /WUNSCH ERFÜLLT/.test(c.text)).map((c) => c.text);
  const zahl = g.stats.wuensche || {};
  ok(g.weather.active && g.schneit === (wechsel ? !schnee : schnee), `${fall}: Es fällt das Falsche`);
  ok(g.wunschOffen === null, `${fall}: Der Wunsch bleibt offen`);
  if (wechsel) ok(!zahl.regen && zahl.nicht === 1 && !von.some((z) => /ERFÜLLT/.test(z)), `${fall}: ${JSON.stringify(zahl)} ${von.join(' | ')}`);
  else ok(zahl.regen === 1 && !zahl.nicht && von.filter((z) => /ERFÜLLT/.test(z)).length === 1, `${fall}: ${JSON.stringify(zahl)} ${von.join(' | ')}`);
}
// … und die fünf Zeilen, mit denen der Chat den Schauer begrüßt, verteilen sich auf fünf Sekunden: Jede passt zu dem, was
// gerade fällt
for (const [grad, um] of [[0.2, -1], [-0.2, 1]]) for (let seed = 1; seed <= 8; seed++) {
  const { s, g } = strom(grad, seed);
  const W = g.weather;
  Object.assign(W, { cool: 0, calm: 99 });
  const falsch = [];
  let n = s.log.chat.length;
  for (let t = 0; t < 22; t += s.DT) {
    if (W.announced) g.aussen += um * 0.3 * s.DT;
    const war = g.schneit;
    s.step(s.DT);
    for (; n < s.log.chat.length; n++) {
      const z = untag(s.log.chat[n].text);
      // (schlägt es im selben Schritt um, war die Zeile richtig, als sie kam)
      if (war === g.schneit && (g.schneit ? CHAT.rainStart : CHAT.snowStart).some((x) => untag(x) === z)) falsch.push(z);
    }
  }
  ok(!falsch.length, `Wechsel beim Anfang des Schauers (${grad} °C, Keim ${seed}): „${falsch.join('“, „')}“`);
}

// Das Zeichen am Rand, wenn Mini Adam wischt: ❄️ von der ersten bis zur letzten Flocke, sonst 🌧️. (Codex, Issue 673: Am Anfang
// und am Ende des Schneeschauers stand dort eine Regenwolke)
for (const [level, flocken] of [[0.05, 1], [0.15, 1], [1, 1], [0.15, 0], [1, 0], [0, 1]]) for (const r of ['wipe', 'twitch']) {
  const { s, g } = strom(flocken ? -4 : 4, 3);
  Object.assign(g.weather, { level, flocken });
  g.windshield.manual = () => r;
  g.manualWiper();
  const t = s.log.toast.at(-1);
  ok(t?.key === 'wischer' && t.text.startsWith(level && flocken ? '❄️' : '🌧️'), `Wischer (${r}) bei Stärke ${level}, Anteil Schnee ${flocken}: „${t?.text}“`);
}

// --- 3. Die Flocken hängen in der Welt ---
// (DOM-Attrappe wie in wiper-test.mjs: Gezeichnet wird nichts)
const anyFn = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4 * 256 * 160) : anyFn()), apply: () => anyFn(), set: () => true });
const canvas = () => ({ width: 0, height: 0, getContext: () => anyFn(), style: {}, toDataURL: () => '' });
globalThis.document = { createElement: canvas, createElementNS: canvas };
globalThis.window = globalThis;
const { Rain } = await import('../src/fx/rain.js');
const { SCHNEEFALL, FLOCKEN } = await import('../src/fx/schneefall.js');
const szene = new THREE.Scene();
const rain = new Rain(szene);
const flocken = rain.schnee;
const text = flocken.netz.material.vertexShader;
const ab = text.indexOf('float nah = step(', text.indexOf('void main()'));
const wo = rechner(`vec3 wo() { float vA; ${text.slice(ab, text.indexOf('// woher sie kommt'))} return p; }`, 'wo');
const stelle = (a) => wo({ aOrt: a, vA: 0, uTime: flocken.uniforms.uTime.value, uStark: 1, uWeg: flocken.uniforms.uWeg.value.toArray(), uMitte: flocken.uniforms.uMitte.value.toArray(), uDreh: flocken.uniforms.uDreh.value.toArray() });
function reise(abschnitte, zeit = 0) {
  const kamera = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 100);
  let X = 0, Z = 0, H = 0, psi = 0.3, s = 1000, t = 50;
  let x = 1.8;
  const orte = Array.from({ length: 40 }, (_, i) => [(i * 0.317) % 1, (i * 0.733) % 1, (i * 0.571) % 1, (i * 0.619) % 1]);
  let vor = null;
  let weit = 0;
  let n = 0;
  const dt = 1 / 60;
  flocken.lage = null;
  for (const { m, kappa = 0, xref = 0, grade = 0, quer = 0 } of abschnitte) {
    for (let d = 0; d < m; ) {
      const ds = 14 * dt;
      const pm = psi + (kappa * ds) / 2;
      X -= Math.sin(pm) * ds * (1 - xref * kappa);
      Z -= Math.cos(pm) * ds * (1 - xref * kappa);
      psi += kappa * ds;
      H += grade * ds;
      s += ds;
      d += ds;
      t += zeit * dt;
      x += (quer * ds) / m;
      kamera.position.set(x, 1.2, 0);
      kamera.lookAt(x + 0.2, 1.1, -10);
      kamera.updateMatrixWorld(true);
      rain.update(dt, t, { speed: 14, s, camX: x, intensity: 1, flocken: 1, camera: kamera, lage: { psi, kappa, xref, y: H } });
      // Bild → Welt: Lage des Spielers und Kurs (wie tools/schattenraster-test.mjs)
      const jetzt = orte.map((a) => {
        const p = stelle(a);
        const c = Math.cos(psi), si = Math.sin(psi);
        return [X + p[0] * c + p[2] * si, H + p[1], Z - p[0] * si + p[2] * c];
      });
      if (vor) jetzt.forEach((p, i) => {
        const r = Math.hypot(p[0] - vor[i][0], p[1] - vor[i][1], p[2] - vor[i][2]);
        // (wer am Rand des Kastens herausfällt, kommt gegenüber wieder herein: mindestens eine halbe Kante weiter)
        if (r < SCHNEEFALL.nah / 4) (weit = Math.max(weit, r)), n++;
      });
      vor = jetzt;
    }
  }
  return { weit, n };
}
for (const [name, weg] of [
  ['geradeaus', [{ m: 40 }]],
  ['Spurwechsel', [{ m: 40, quer: 3.6 }]],
  ['am Hang', [{ m: 40, grade: 0.06 }]],
  ['Kurve', [{ m: 20 }, { m: 60, kappa: 1 / 80 }, { m: 40, kappa: -1 / 110, xref: 7.25 }]],
]) {
  const r = reise(weg);
  // (bis 2 cm: Wo die Krümmung springt, kennt das Bild nur ihr Mittel. In die falsche Richtung gedreht wären es 9 cm)
  ok(r.n > 1500 && r.weit < 0.02, `${name}: Eine Flocke rutscht um ${r.weit.toFixed(3)} m im Bild mit (${r.n} gemessen)`);
}
{
  // … und wenn die Zeit läuft, sinkt und taumelt sie nur: höchstens mit ihrem Sinken und dem Wind
  const r = reise([{ m: 40, kappa: 1 / 120 }], 1);
  ok(r.weit > 0.005 && r.weit < 0.06, `Im Fallen ${(r.weit * 60).toFixed(2)} m/s`);
}

// --- 4. Aufwand ---
{
  const netze = [];
  szene.traverse((o) => o.name === 'Schneefall' && netze.push(o));
  const regenEcken = rain.lines.geometry.attributes.position.count;
  ok(netze.length === 1 && flocken.netz.geometry.instanceCount === FLOCKEN, `${netze.length} Netze für den Schnee`);
  ok(FLOCKEN * 4 <= regenEcken * 1.25, `${FLOCKEN * 4} Ecken Schnee gegen ${regenEcken} Ecken Regen`);
  const kamera = new THREE.PerspectiveCamera();
  const lage = { psi: 0, kappa: 0, xref: 0, y: 0 };
  const bild = (intensity, anteil) => {
    rain.update(1 / 60, 9, { speed: 20, s: 5000, camX: 0, intensity, flocken: anteil, camera: kamera, lage });
    return [rain.lines.visible, flocken.netz.visible];
  };
  ok(bild(1, 1).join() === 'false,true', 'Im Schneefall wird der Regen mitgezeichnet');
  ok(bild(1, 0).join() === 'true,false', 'Im Regen wird der Schnee mitgezeichnet');
  ok(bild(1, 0.5).join() === 'true,true', 'Schneeregen: eins von beiden fehlt');
  ok(bild(0, 1).join() === 'false,false', 'Ohne Schauer wird etwas gezeichnet');
}

// --- 5. Auf der Scheibe ---
{
  const { Windshield } = await import('../src/fx/windshield.js');
  const kamera = new THREE.PerspectiveCamera(58, 16 / 9, 0.25, 3000);
  const wagen = new THREE.Matrix4();
  const ws = new Windshield();
  ws.debugSeed(77);
  ws.setAuto(true);
  let wische = 0;
  let zuckt = 0;
  ws.onEvent = (e) => (e === 'wipe' ? wische++ : e === 'twitch' || e === 'stand' ? zuckt++ : 0);
  const lauf = (sek, level, anteil) => {
    for (let i = 0; i < sek * 60; i++) {
      ws.setRain(level, anteil);
      ws.update(1 / 60, { speed: 25, camera: kamera, carMatrix: wagen });
    }
  };
  lauf(40, 1, 1);
  const eis = ws.drops.filter((d) => d.eis > 0);
  ok(eis.length > 40, `nur ${eis.length} Flocken liegen auf der Scheibe`);
  ok(ws.drops.length < 700, `${ws.drops.length} Flocken und Tropfen auf der Scheibe`);
  ok(ws.st.mode === 'stand' && zuckt > 0 && wische === 0, `Wischer im Schnee: ${ws.st.mode}, ${zuckt}× gezuckt, ${wische}× gewischt`);
  // (am Blatt: höchstens 4 cm von der Linie des Gummis)
  const amBlatt = eis.filter((d) => [0, 1].some((i) => {
    const k = ws.kin[i];
    const dx = d.x - k.px, du = d.u - k.pu, r = Math.hypot(dx, du);
    return r > k.rIn && r < k.rOut && Math.abs(Math.atan2(du, dx) - ws.wiperAngles[i] - Math.asin(k.off / r)) * r < 0.04;
  }));
  ok(amBlatt.length > 12, `nur ${amBlatt.length} Flocken hängen an den stehenden Wischern`);
  const zuvor = ws.drops.length;
  ws.stepWulst(2);
  ok(ws.drops.length - zuvor > 20, `In zwei Sekunden bleiben nur ${ws.drops.length - zuvor} neue Flocken an den Wischern hängen`);
  lauf(25, 0, 1);
  ok(!ws.drops.some((d) => d.eis > 0), 'Nach dem Schauer tauen die Flocken nicht');
  lauf(20, 1, 0);
  ok(ws.drops.length > 30 && !ws.drops.some((d) => d.eis > 0), 'Im Regen liegen Flocken auf der Scheibe');
}

// --- 6. Schirme, Becken, Straße, Ton ---
{
  const { createCityKit } = await import('../src/world/kit/city.js');
  const { W } = await import('../src/curve.js');
  const city = createCityKit(W, {});
  city.setWater(3, 0.8, 1);
  ok(city.core.uWater.value.y === 0 && city.core.schauer === 0.8, `Im Schnee: Regenringe im Becken ${city.core.uWater.value.y}, Schirme ${city.core.schauer}`);
  city.setWater(3, 0.8, 0);
  ok(city.core.uWater.value.y === 0.8 && city.core.schauer === 0.8, 'Im Regen fehlen die Ringe im Becken');
  const { nassBei } = await import('../src/world/road.js');
  ok(nassBei(1, 0) === 1 && nassBei(1, 1) > 0.2 && nassBei(1, 1) < 0.6, `Straße im Schnee: ${nassBei(1, 1)} so nass wie im Regen`);
}
ok(SCHAUER > 0.3, 'Der schwächste Schauer ist schwächer als die Stichworte');

console.log(`schneefall-test: ${checks - fails} von ${checks} Prüfungen bestanden`);
process.exit(fails ? 1 : 0);
