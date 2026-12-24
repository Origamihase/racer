// Die Kamera gehört nur auf den Brunnen (Danzig 2017, BrunnenTV Polska; der Besitzer am 06.12.2026: „Das müssen wir
// im Spiel berücksichtigen“, src/game/eroeffnung.js KAMERA): Die Kamera am Fenster zeigt Mini Adam nur während der
// Eröffnung und schneidet dann auf den Brunnen (tv.schnitt, brunnentv.js schneide); manchmal bleibt sie zu lange, dann
// sagt er die Regel, und sie schneidet mitten darin; in Polen ist das BrunnenTV Polska. Der Ruf bleibt in jeder Folge.
import { readFileSync } from 'node:fs';
import { PRUEF_UHR } from './lib/pruefuhr.mjs';
import { PerspectiveCamera } from 'three';
import { Trip } from '../src/game/trip.js';
import { Game } from '../src/game/game.js';
import { TV, tvShots, tvPlan, shotAt, schneide, schnittFolgen, SLOTS, SCHNITT, FINALE_PLAN } from '../src/world/xxl/brunnentv.js';
import { EROEFFNUNG, KAMERA, FRAGE, ANTWORT_CHAT } from '../src/game/eroeffnung.js';
import { SPRACHEN, SPEZIALE } from '../src/game/spezialfolgen.js';
import { places } from '../src/map/graph.js';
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
// langsam: So viel länger als geschätzt spricht die Stimme wirklich (1: genau wie estimateSpeech; Audit 11, F1)
function stream(seed, zustand, save = { upgrades: {}, best: {} }, langsam = 1) {
  Math.random = mulberry32(seed);
  const trip = new Trip({ rng: Math.random });
  const log = [];
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 3000);
  let game = null;
  let frei = 0;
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
    // die Sätze der Folge (episode) sprechen der Reihe nach wie in speech.js – niemand fällt dem anderen ins Wort: onStart
    // erst, wenn der vorige zu Ende ist (start: Sekunde der Folge, zu der er beginnt). (Audit 10, Befund S3: Hier rief
    // onStart jeden Satz schon beim Einreihen, die Regel des Kamera-Gags „begann“ bei 2,0 s statt nach der Eröffnung –
    // dass die Kamera dann vom Brunnen zurück auf Mini Adam sprang, fiel nicht auf.)
    speech: loose({
      say: (text, voice, o) => {
        const d = estimateSpeech(text, (VOICES[voice] || VOICES.board).rate);
        const e = { k: 'say', voice, text, t: at(), raw: game.t };
        log.push(e);
        const go = () => ((e.start = at()), o?.onStart?.(d));
        if (!o?.episode) go();
        else {
          const start = Math.max(game.t, frei);
          frei = start + d * langsam;
          if (start <= game.t) go();
          else game.later(start - game.t, go);
        }
        return d;
      },
      queue: NONE,
      current: null,
    }),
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
  // (zwischen zwei Folgen fährt der Wagen: Was die vorige noch sprach, ist dann zu Ende)
  return { game, log, trip, camera, ruhe: () => (frei = 0) };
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
  S.ruhe();
  game.arriveAtFountain();
  const tv = game.tv;
  const vis = [];
  let len = 0;
  for (let i = 0; i < 120 * 30 && game.tv; i++) {
    vis.push([game.brunnenT(), game.tvVisT(), game.finaleCam(), tv.schnitt]);
    game.update(DT, ctl, camera);
    len += DT;
  }
  return { tv, log: log.slice(from), len, vis, game };
}

const zaehl = { folgen: 0, regel: 0, schnitt: [], bilder: 0, finale: 0 };
/**
 * Die Bildfolge einer Folge r (folge), wie scenes/tv.js sie zeigt: die Abschnitte des Plans, der Schnitt tv.schnitt, wie
 * er in jedem Bild stand (schnittFolgen), die sichtbare Zeit. wechsel: wie oft das Bild Abschnitt a verlässt, zurueck:
 * kommt a danach wieder, aBis: bis wann a zu sehen ist, schnittOk: kurz nach dem Schnitt zeigt das Bild nicht mehr a.
 */
function bild(r, name) {
  const plan = r.tv.fin ? { ...FINALE_PLAN } : tvPlan(r.tv.n, name);
  const S = tvShots({ x: -6, z: -4 }, 4.6, { r: 3.4, h: 3 }, plan);
  const a = S.seq[0][2];
  const folge = [];
  let wechsel = 0;
  let zurueck = false;
  let aBis = 0;
  let war = null;
  let schnittOk = true;
  for (const [, vt, , schnitt] of r.vis) {
    schnittFolgen(S, { schnitt });
    const shot = shotAt(vt, S);
    if (shot === a) aBis = vt;
    if (war === a && shot !== a) wechsel++;
    if (war !== null && war !== a && shot === a) zurueck = true;
    if (shot !== war) folge.push(`${vt.toFixed(1)}s ${shot}`);
    war = shot;
  }
  const s = r.tv.schnitt;
  if (s) {
    const cut = Math.min(Math.max(s, SCHNITT[0]), SCHNITT[1]);
    const nach = r.vis.find(([, vt]) => vt >= cut + 0.1);
    if (nach) {
      const S2 = tvShots({ x: -6, z: -4 }, 4.6, { r: 3.4, h: 3 }, plan);
      schnittFolgen(S2, r.tv);
      schnittOk = shotAt(nach[1], S2) !== a;
    }
  }
  return { wechsel, zurueck, aBis, schnittOk, folge: folge.join(' → ') };
}
const orteDerProbe = ['Fulda', 'Hanau', 'Marburg', 'Kassel', 'Erfurt', 'Würzburg', 'Bamberg', 'Coburg', 'Hameln', 'Celle'];
const folgenProStream = 110;
// Schnitt und Ton in zwei vollständigen Streams, einmal reihum und einmal im Wechsel zwischen zwei Orten.
for (const orte of [orteDerProbe, ['Celle', 'Erfurt']]) {
  const S = stream(1, 'an');
  for (let i = 0; i < folgenProStream; i++) {
    const name = orte[i % orte.length];
    const r = folge(S, name);
    const tv = r.tv;
    zaehl.folgen++;
    const adam = r.log.filter((e) => e.k === 'say' && e.voice === 'adam');
    ok(r.log.filter((e) => e.k === 'say' && e.voice === 'brunnen' && e.text === SCHOENER_BRUNNEN.say).length === 1, `${name}: Ruf nicht genau einmal`);
    ok(tv.schnitt > TV.line && tv.schnitt <= TV.cams.brunnen + 0.01, `${name} (Folge ${tv.n}${tv.fin ? ', Staffelfinale' : ''}): Schnitt bei ${tv.schnitt}`);
    // das Bild der Folge wie in scenes/tv.js (brunnentv.js schnittFolgen in jedem Bild): Mini Adam am Fenster (a) nur
    // am Anfang, ein Schnitt auf den Brunnen – nie zurück (PR 241, Audit 10 S3); auch im Staffelfinale (P2)
    {
      const B = bild(r, name);
      zaehl.bilder++;
      ok(B.wechsel === 1 && !B.zurueck, `${name} (Folge ${tv.n}${tv.fin ? ', Staffelfinale' : ''}${tv.kamera ? ', Kamera-Gag' : ''}): Bildfolge ${B.folge}`);
      ok(B.schnittOk, `${name} (Folge ${tv.n}${tv.fin ? ', Staffelfinale' : ''}): Der Schnitt bei ${tv.schnitt} kommt nicht ins Bild (${B.folge})`);
    }
    if (tv.fin) {
      zaehl.finale++;
      continue;
    }
    if (!tv.kamera) zaehl.schnitt.push(Math.min(Math.max(tv.schnitt, SCHNITT[0]), SCHNITT[1]));
    if (tv.kamera) {
      zaehl.regel++;
      ok(KAMERA.mega.includes(tv.gruss[1]) || (tv.sprache && tv.sprache.gruss.includes(tv.gruss[1])), `${name}: Regel nicht gesagt (${tv.gruss.join(' | ')})`);
      const regel = adam.find((e) => e.text === tv.gruss[1]);
      ok(regel && Math.abs(tv.schnitt - Math.min(SCHNITT[1], regel.start + KAMERA.nach)) < 0.05, `${name}: Schnitt nicht mitten in der Regel (Regel ab ${regel?.start}, Schnitt ${tv.schnitt})`);
      // … und bis die Regel beginnt, bleibt die Kamera bei ihm (sonst zeigte sie schon den Brunnen, und der Gag „zu lange
      // bei ihm“ wäre keiner)
      ok(regel && bild(r, name).aBis >= Math.min(regel.start, SCHNITT[1]) - 0.05, `${name}: Kamera-Gag, aber die Kamera ist vor der Regel (${regel?.start} s) schon beim Brunnen (${bild(r, name).folge})`);
      ok(!tv.rubrik && tv.zustand === 'an', `${name}: Regel in einer Rubrik oder an einem Brunnen, der nicht an ist`);
      ok(r.log.some((e) => e.k === 'chat' && KAMERA.chat.includes(e.text)), `${name}: Chat ruft die Regel nicht`);
    } else {
      ok(!tv.gruss.slice(1).some((l) => KAMERA.mega.includes(l)), `${name}: Regel ohne Kamera-Gag`);
      const op = adam.find((e) => e.text === tv.gruss[0]);
      ok(op && tv.schnitt > op.start, `${name}: Schnitt vor der Eröffnung`);
    }
  }
}
// Mini Adam nur kurz im Bild (der Besitzer am 17.12.2026: „Zeige Mini Adam mit dem Megafon nur kurz.“): ohne den
// Kamera-Gag schneidet die Kamera spätestens KAMERA.kurz Sekunden nach dem Beginn der Eröffnung auf den Brunnen
zaehl.schnitt.sort((x, y) => x - y);
const mitte = zaehl.schnitt[Math.floor(zaehl.schnitt.length / 2)] ?? 0;
ok(mitte >= SCHNITT[0] && mitte <= TV.line + KAMERA.kurz + 0.3, `Mini Adam im Mittel ${mitte.toFixed(2)} s im Bild`);
ok(zaehl.folgen >= 200 && zaehl.regel >= 1, `Kamera-Gag in ${zaehl.regel} von ${zaehl.folgen} vollständigen Folgen`);

// Der Kamerawurf hängt an Folgennummer und Ort. Die zwei festen Reihenfolgen oben treffen zufällig 9 von 220.
// Für die Häufigkeit deshalb jede Nummer an jedem Ort prüfen. Die Entscheidung fällt schon beim Megafon.
// Nur ein Teil der Folgen kommt überhaupt infrage. Auch dort soll die Chance höchstens fünf Prozent betragen.
ok(KAMERA.anteil > 0 && KAMERA.anteil <= 0.05, `Kamerawurf in passenden Folgen bei ${100 * KAMERA.anteil} %`);
let regeln = 0;
const paare = new Set();
for (let start = 0; start < orteDerProbe.length; start++) {
  const S = stream(1, 'an');
  const ziele = orteDerProbe.map((name) => S.game.navi.targets.find((t) => t.name === name));
  for (let i = 0; i < folgenProStream; i++) {
    const ziel = ziele[(start + i) % ziele.length];
    S.ruhe();
    S.game.startBrunnenTV(ziel, { kind: 'stadt', place: ziel.place });
    const tv = S.game.tv;
    S.game.brunnenMegafon(tv);
    paare.add(`${tv.n}/${tv.place}`);
    if (tv.kamera) regeln++;
    S.game.endBrunnenTV();
  }
}
ok(paare.size === folgenProStream * orteDerProbe.length, `Nur ${paare.size} verschiedene Paare aus Nummer und Ort`);
ok(regeln > 0 && regeln / paare.size < 0.04, `Kamera-Gag bei ${regeln} von ${paare.size} Eröffnungen`);

// Die echte Stimme spricht länger als geschätzt (Audit 11, Befund F1, 18.12.2026): Die Regel beginnt dann erst nach
// SCHNITT[1] − KAMERA.nach, und nur das min in ziel.js (die Regel zieht den Schnitt nur vor) hält den Schnitt bei
// SCHNITT[1] – ohne es setzte die Regel ihn hinter 6,4 s, das Bild war schon beim Brunnen und spränge zurück auf Mini
// Adam. Mit 1,6-mal so langsamer Eröffnung und erzwungenem Kamera-Gag; die Lage muss mindestens einmal vorkommen.
{
  const anteil0 = KAMERA.anteil;
  KAMERA.anteil = 1;
  let spaet = 0;
  try {
    const S = stream(5, 'an', undefined, 1.6);
    const orte = ['Fulda', 'Hanau', 'Gießen', 'Marburg', 'Kassel', 'Göttingen'].filter((n) => S.game.navi.targets.find((t) => t.name === n));
    for (let i = 0; i < 12; i++) {
      const name = orte[i % orte.length];
      const r = folge(S, name);
      const tv = r.tv;
      if (!tv.kamera || tv.fin) continue;
      const regel = r.log.find((e) => e.k === 'say' && e.voice === 'adam' && e.text === tv.gruss[1]);
      if (!regel || regel.start + KAMERA.nach <= SCHNITT[1]) continue;
      spaet++;
      const B = bild(r, name);
      ok(tv.schnitt <= SCHNITT[1] + 1e-9, `${name} (langsame Stimme, Regel ab ${regel.start} s): Schnitt bei ${tv.schnitt} hinter SCHNITT[1] ${SCHNITT[1]}`);
      ok(B.wechsel === 1 && !B.zurueck, `${name} (langsame Stimme, Regel ab ${regel.start} s): Bildfolge ${B.folge}`);
    }
  } finally {
    KAMERA.anteil = anteil0;
  }
  ok(spaet >= 1, `langsame Stimme: keine Folge, deren Regel erst nach ${(SCHNITT[1] - KAMERA.nach).toFixed(2)} s beginnt – die Lage fehlt`);
  zaehl.spaet = spaet;
}

// BrunnenTV Polska: in Danzig sagt er die Regel auf Polnisch, und die Kamera schneidet mitten darin
{
  const S = stream(3, 'an');
  const target = S.game.navi.targets.find((t) => t.name === 'Danzig');
  if (target) {
    const r = folge(S, 'Danzig');
    ok(r.tv.sprache && r.tv.sprache.key === 'polska' && r.tv.kamera && polska.gruss.includes(r.tv.gruss[1]), `Danzig: ${r.tv.gruss.join(' | ')}`);
    ok(r.tv.schnitt > TV.line && r.tv.schnitt < TV.cams.brunnen, 'Danzig: kein Schnitt');
    const B = bild(r, 'Danzig');
    ok(B.wechsel === 1 && !B.zurueck && B.schnittOk, `Danzig (BrunnenTV Polska): Bildfolge ${B.folge}`);
  } else console.log('  (Danzig nicht unter den Zielen dieses Streams)');
}

// Jede Sprachversion mit allem, was eine Folge dazu besonders machen kann (Fanclub-Folge, jede Spezialfolge, auch das
// Jubiläum): Bleibt die Kamera bei Mini Adam (tv.kamera), ist sein zweiter Satz die Regel; sonst schneidet sie nach der
// Eröffnung. (Audit 11, Befund R7-N1, 19.12.2026: In Polen blieb sie in einer Fanclub- oder Jubiläumsfolge bis 6 s
// bei ihm, und er sagte keine Regel, sondern den Satz der Fanclub- bzw. Spezialfolge.)
{
  const kombis = [null, { fanclub: true }, ...SPEZIALE.map((s) => ({ spezial: s.key }))];
  let n = 0;
  // (dazu ein Ort ohne Sprachversion: Fulda)
  for (const sp of [...SPRACHEN, { name: 'ohne Sprachversion', cc: [], orte: ['Fulda'] }]) {
    const pl = places.findIndex((p) => (sp.orte ?? []).includes(p.key) || sp.cc.includes(p.cc));
    if (pl < 0) continue;
    for (const force of kombis) {
      const S = stream(7, 'an');
      S.game.forceSpezial = force;
      const from = S.log.length;
      S.ruhe();
      S.game.startBrunnenTV({ place: pl, name: places[pl].name, goal: places[pl].name }, { kind: 'stadt', place: pl, s0: 0, s1: 800, spotS: 480 });
      const tv = S.game.tv;
      const vis = [];
      for (let i = 0; i < 120 * 30 && S.game.tv; i++) {
        vis.push([S.game.brunnenT(), S.game.tvVisT(), S.game.finaleCam(), tv.schnitt]);
        S.game.update(DT, ctl, S.camera);
      }
      const was = `${places[pl].name} (${sp.name}${force ? ', ' + JSON.stringify(force) : ''})`;
      n++;
      if (tv.kamera) ok(KAMERA.mega.includes(tv.gruss[1]) || (tv.sprache && tv.sprache.gruss.includes(tv.gruss[1])), `${was}: Kamera bleibt bei Mini Adam, aber er sagt keine Regel (${tv.gruss.join(' | ')})`);
      else {
        const op = S.log.slice(from).find((e) => e.k === 'say' && e.voice === 'adam' && e.text === tv.gruss[0]);
        ok(op && tv.schnitt <= op.start + KAMERA.kurz + 1e-6, `${was}: ohne Regel bleibt die Kamera bis ${tv.schnitt} s bei Mini Adam (Eröffnung ab ${op?.start} s)`);
      }
      const B = bild({ tv, vis }, places[pl].key);
      ok(B.wechsel === 1 && !B.zurueck, `${was}: Bildfolge ${B.folge}`);
      // der Chat antwortet auf „Was ist das für ein Brunnen?“ nur, wenn Mini Adam das gefragt hat (Audit 11, R7-N3: Der
      // Satz einer Spezial-, Fanclub- oder Sprachversion ersetzte die Frage, tv.fragte blieb stehen)
      const antwort = S.log.slice(from).some((e) => e.k === 'chat' && ANTWORT_CHAT.includes(e.text));
      ok(Boolean(tv.fragte) === FRAGE.includes(tv.gruss[1]) && (!antwort || FRAGE.includes(tv.gruss[1])), `${was}: Chat antwortet auf eine Frage, die nicht gestellt ist (${tv.gruss.join(' | ')})`);
    }
  }
  ok(n >= (SPRACHEN.length + 1) * kombis.length, `Sprachversionen: nur ${n} Folgen geprüft`);
}

// Staffelfinale (PR 241: „Mini Adam nur kurz, danach nur der Brunnen – auch im Staffelfinale“, Audit 10 P2): Der Schnitt
// gilt auch dort (schnittFolgen, scenes/tv.js ruft es für jede Folge), und nach Abschnitt a zeigt der Plan nur den
// Brunnen (brunnen-test prüft FINALE_PLAN gegen NUR_BRUNNEN)
{
  const S = tvShots({ x: -6, z: -4 }, 4.6, { r: 3.4, h: 3 }, { ...FINALE_PLAN });
  const fin = { fin: { at: 9, x: null }, finale: true, schnitt: 2.9 };
  schnittFolgen(S, fin);
  ok(shotAt(2.8, S) === FINALE_PLAN.a && shotAt(3.0, S) === FINALE_PLAN.b, `Staffelfinale: Der Schnitt auf den Brunnen gilt nicht (${S.seq.map((q) => q.join(' ')).join(' | ')})`);
  const tvSrc = readFileSync(new URL('../src/scenes/tv.js', import.meta.url), 'utf8');
  ok(/\n {2}schnittFolgen\(S, m\.game\.tv\);/.test(tvSrc) && !/function schnittFolgen|schneide\(/.test(tvSrc), 'scenes/tv.js: Der Schnitt der Folge geht nicht (oder nicht nur) über schnittFolgen');
  ok(/if \(fin\) r\.plan = \{ \.\.\.FINALE_PLAN \}/.test(tvSrc), 'scenes/tv.js: Staffelfinale nicht mit FINALE_PLAN');
}

console.log(`kamera: ${checks - fails}/${checks} Prüfungen ok · Kamera-Gag bei ${regeln} von ${paare.size} Eröffnungen, in ${zaehl.regel} von ${zaehl.folgen} vollständigen Folgen (dazu ${zaehl.spaet} mit langsamer Stimme) · Mini Adam im Mittel ${mitte.toFixed(2)} s im Bild (längstens ${(zaehl.schnitt.at(-1) ?? 0).toFixed(2)} s)`);
if (fails) process.exit(1);
