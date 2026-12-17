// Die Kamera gehört nur auf den Brunnen (Danzig 2017, BrunnenTV Polska; der Besitzer am 06.12.2026: „Das müssen wir
// im Spiel berücksichtigen“, src/game/eroeffnung.js KAMERA): Die Kamera am Fenster zeigt Mini Adam nur während der
// Eröffnung und schneidet dann auf den Brunnen (tv.schnitt, brunnentv.js schneide); manchmal bleibt sie zu lange, dann
// sagt er die Regel, und sie schneidet mitten darin; in Polen ist das BrunnenTV Polska. Der Ruf bleibt in jeder Folge.
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { PerspectiveCamera } from 'three';
import { Trip } from '../src/game/trip.js';
import { Game } from '../src/game/game.js';
import { TV, tvShots, tvPlan, shotAt, schneide, SLOTS, SCHNITT } from '../src/world/xxl/brunnentv.js';
import { EROEFFNUNG, KAMERA } from '../src/game/eroeffnung.js';
import { SPRACHEN } from '../src/game/spezialfolgen.js';
import { SCHOENER_BRUNNEN, VOICES } from '../src/data.js';
import { estimateSpeech } from '../src/speech.js';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 25) console.error('✗ ' + msg);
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

// --- der Schnitt ---------------------------------------------------------------------------------------------------
for (let n = 1; n < 40; n++) {
  const pl = tvPlan(n, 'Fulda');
  const S = tvShots({ x: -6, z: -4 }, 4.6, { r: 3.4, h: 3 }, pl);
  ok(shotAt(3, S) === pl.a && shotAt(4, S) === pl.b, `Folge ${n}: ohne Schnitt bleibt das Fenster bis ${SLOTS.a[1]} s`);
  const at = schneide(S, 4.1);
  ok(at === 4.1 && shotAt(4.0, S) === pl.a && shotAt(4.2, S) === pl.b && shotAt(TV.call, S) === pl.c && shotAt(TV.nomi, S) === pl.d, `Folge ${n}: Schnitt ${JSON.stringify(S.seq)}`);
  ok(S[pl.b].t[0] === 4.1 && S[pl.a].t[1] === 4.1, `Folge ${n}: Fahrten nicht neu getaktet`);
  ok(schneide(tvShots({ x: -6, z: -4 }, 4.6, null, pl), 99) === SCHNITT[1] && schneide(tvShots({ x: -6, z: -4 }, 4.6, null, pl), 0.5) === SCHNITT[0], 'Schnitt nicht in SCHNITT');
}
// die Regel passt nach jeder Eröffnung vor den Ruf
const room = (TV.gruss - TV.line - 0.3) / 1.35;
for (const e of EROEFFNUNG) ok(KAMERA.mega.some((l) => estimateSpeech(e, VOICES.adam.rate) + estimateSpeech(l, VOICES.adam.rate) <= room), `Regel passt nicht nach „${e}“`);
const polska = SPRACHEN.find((s) => s.key === 'polska');
ok(polska && polska.kamera && polska.cc.includes('PL'), 'BrunnenTV Polska fehlt');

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

const zaehl = { folgen: 0, regel: 0, schnitt: [] };
// (Folge und Ort bestimmen den Zufall der Folge: viele Folgen hintereinander an wechselnden Orten, in zwei Streams
// mit anderer Reihenfolge)
for (const rueck of [false, true]) {
  const S = stream(1, 'an');
  const orte = ['Fulda', 'Hanau', 'Gießen', 'Marburg', 'Kassel', 'Göttingen', 'Erfurt', 'Würzburg', 'Bamberg', 'Coburg', 'Hameln', 'Celle'].filter((n) => S.game.navi.targets.find((t) => t.name === n));
  if (rueck) orte.reverse();
  for (let i = 0; i < 110; i++) {
    const name = orte[(i * (rueck ? 5 : 1)) % orte.length];
    const r = folge(S, name);
    const tv = r.tv;
    zaehl.folgen++;
    const adam = r.log.filter((e) => e.k === 'say' && e.voice === 'adam');
    ok(r.log.filter((e) => e.k === 'say' && e.voice === 'brunnen' && e.text === SCHOENER_BRUNNEN.say).length === 1, `${name}: Ruf nicht genau einmal`);
    if (tv.finale) continue;
    ok(tv.schnitt > TV.line && tv.schnitt <= TV.cams.brunnen + 0.01, `${name} (Folge ${tv.n}): Schnitt bei ${tv.schnitt}`);
    if (!tv.kamera) zaehl.schnitt.push(Math.min(Math.max(tv.schnitt, SCHNITT[0]), SCHNITT[1]));
    if (tv.kamera) {
      zaehl.regel++;
      ok(KAMERA.mega.includes(tv.gruss[1]) || (tv.sprache && tv.sprache.gruss.includes(tv.gruss[1])), `${name}: Regel nicht gesagt (${tv.gruss.join(' | ')})`);
      const regel = adam.find((e) => e.text === tv.gruss[1]);
      ok(regel && Math.abs(tv.schnitt - (regel.t + KAMERA.nach)) < 0.05, `${name}: Schnitt nicht mitten in der Regel`);
      ok(!tv.rubrik && tv.zustand === 'an', `${name}: Regel in einer Rubrik oder an einem Brunnen, der nicht an ist`);
      ok(r.log.some((e) => e.k === 'chat' && KAMERA.chat.includes(e.text)), `${name}: Chat ruft die Regel nicht`);
    } else {
      ok(!tv.gruss.slice(1).some((l) => KAMERA.mega.includes(l)), `${name}: Regel ohne Kamera-Gag`);
      const op = adam.find((e) => e.text === tv.gruss[0]);
      ok(op && tv.schnitt > op.t, `${name}: Schnitt vor der Eröffnung`);
    }
  }
}
const anteil = zaehl.regel / zaehl.folgen;
// Mini Adam nur kurz im Bild (der Besitzer am 17.12.2026: „Zeige Mini Adam mit dem Megafon nur kurz.“): ohne den
// Kamera-Gag schneidet die Kamera spätestens KAMERA.kurz Sekunden nach dem Beginn der Eröffnung auf den Brunnen
zaehl.schnitt.sort((x, y) => x - y);
const mitte = zaehl.schnitt[Math.floor(zaehl.schnitt.length / 2)] ?? 0;
ok(mitte >= SCHNITT[0] && mitte <= TV.line + KAMERA.kurz + 0.3, `Mini Adam im Mittel ${mitte.toFixed(2)} s im Bild`);
ok(zaehl.folgen >= 200 && zaehl.regel >= 1 && anteil < 0.04, `Kamera-Gag in ${zaehl.regel} von ${zaehl.folgen} Folgen`);

// BrunnenTV Polska: in Danzig sagt er die Regel auf Polnisch, und die Kamera schneidet mitten darin
{
  const S = stream(3, 'an');
  const target = S.game.navi.targets.find((t) => t.name === 'Danzig');
  if (target) {
    const r = folge(S, 'Danzig');
    ok(r.tv.sprache && r.tv.sprache.key === 'polska' && r.tv.kamera && polska.gruss.includes(r.tv.gruss[1]), `Danzig: ${r.tv.gruss.join(' | ')}`);
    ok(r.tv.schnitt > TV.line && r.tv.schnitt < TV.cams.brunnen, 'Danzig: kein Schnitt');
  } else console.log('  (Danzig nicht unter den Zielen dieses Streams)');
}

console.log(`kamera: ${checks - fails}/${checks} Prüfungen ok · Kamera-Gag in ${zaehl.regel} von ${zaehl.folgen} Folgen · Mini Adam im Mittel ${mitte.toFixed(2)} s im Bild (längstens ${(zaehl.schnitt.at(-1) ?? 0).toFixed(2)} s)`);
if (fails) process.exit(1);
