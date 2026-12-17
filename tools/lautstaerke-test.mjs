// Prüfstand Lautstärke (Einstellungen): der Gesamtregler über allem, darunter je ein Regler für Radio, Sprache (OMI,
// Sprachstudio, Durchsagen, Ansagen) und Effekte (alle Geräusche aus src/audio.js). Beide neuen Regler werden geprüft
// gespeichert, wirken nur auf ihren Teil und mal dem Gesamtregler. (Michael, 07.12.2026)
// node tools/lautstaerke-test.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { DEFAULT_SAVE, cleanSettings } from '../src/save.js';
import { Audio } from '../src/audio.js';
import { mainSource } from './lib/main-source.mjs';

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

// Spielstand: Standard voll (so klingt es wie bisher), falsche Werte fallen auf den Standard zurück
{
  const d = DEFAULT_SAVE.settings;
  ok(d.speechVolume === 1 && d.effectsVolume === 1, 'Standard von Sprache und Effekte ist nicht 1');
  for (const k of ['speechVolume', 'effectsVolume']) {
    ok(cleanSettings({ [k]: 0.3 })[k] === 0.3, `${k} 0,3 wird nicht übernommen`);
    ok(cleanSettings({ [k]: 0 })[k] === 0, `${k} 0 (stumm) wird nicht übernommen`);
    for (const bad of [2, -1, 'laut', null, NaN]) ok(cleanSettings({ [k]: bad })[k] === d[k], `${k} ${bad} nicht abgewiesen`);
  }
  ok(cleanSettings({}).speechVolume === 1, 'alter Spielstand ohne Sprach-Regler');
}

// Effekte: alle Geräusche laufen über den Hauptknoten; dessen Pegel ist Gesamtregler mal Effekte, ohne Geräusche 0
{
  const a = new Audio();
  a.volume = 0.8;
  ok(near(a.level(), 0.8), 'Effekte-Standard ändert den Pegel');
  a.effects = 0.5;
  ok(near(a.level(), 0.4), `Pegel ${a.level()} statt 0,4`);
  a.effects = 0;
  ok(a.level() === 0, 'Effekte 0 ist nicht stumm');
  a.effects = 1;
  a.enabled = false;
  ok(a.level() === 0, 'Geräusche aus ist nicht stumm');
  const src = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  ok(/this\.master\.gain\.value = this\.level\(\)/.test(src) && /setTargetAtTime\(this\.level\(\)/.test(src), 'Hauptknoten nutzt level() nicht');
  ok((src.match(/connect\(ctx\.destination\)/g) || []).length === 1, 'ein Geräusch umgeht den Hauptknoten');
}

// Fortsetzen: Der Audio-Kontext wird in jedem Zustand außer 'running' und 'closed' fortgesetzt – auch im
// 'interrupted' von WebKit (iPhone: Anruf, Siri, App-Wechsel), beim Zurückkehren in den Tab (resume) und bei jeder
// Geste (init). (Audit 8, Befund UT-8, 16.12.2026: nur 'suspended')
{
  for (const state of ['suspended', 'interrupted', 'running', 'closed']) {
    for (const weg of ['resume', 'init']) {
      const a = new Audio();
      let calls = 0;
      a.ctx = { state, resume: () => (calls++, Promise.resolve()), suspend: () => Promise.resolve() };
      a[weg]();
      const soll = state === 'running' || state === 'closed' ? 0 : 1;
      ok(calls === soll, `Audio.${weg}() im Zustand „${state}“: ${calls}× fortgesetzt statt ${soll}×`);
    }
  }
}

// Sprache: jede Äußerung trägt Stimme × Regler; ohne Ton im Browser nur Untertitel
{
  const spoken = [];
  class Utt {
    constructor(text) {
      this.text = text;
    }
  }
  globalThis.window = {
    speechSynthesis: {
      getVoices: () => [{ lang: 'de-DE', name: 'Anna' }],
      speak: (u) => spoken.push(u),
      cancel() {},
      pause() {},
      resume() {},
    },
  };
  globalThis.SpeechSynthesisUtterance = Utt;
  const { Speech } = await import('../src/speech.js');
  const s = new Speech();
  s.volume = 0.4;
  s.say('Hallo Partypeople');
  ok(spoken.length === 1, 'Sprachausgabe hat nicht gesprochen');
  ok(spoken[0] && spoken[0].volume > 0 && spoken[0].volume <= 0.4 + 1e-9, `Äußerung mit Lautstärke ${spoken[0]?.volume} statt ≤ 0,4`);
}

// iPhone/iPad: WebKit lässt el.volume nicht schreiben – „Ton aus“ und ein Regler auf 0 machen trotzdem jedes
// <audio>-Element still (Radio: Live-Sender und Lied über muted; Wololo spielt dann gar nicht). (Audit 9, Befund BR3,
// 16.12.2026: Das Radio regelte alles nur über el.volume und spielte dort nach „Ton aus“ mit voller Lautstärke weiter.)
{
  const { Radio, RADIO } = await import('../src/radio.js');
  const { WOLOLO } = await import('../src/audio.js');
  /** <audio> wie auf dem iPhone: volume bleibt 1, was man auch schreibt; hörbar, solange es spielt und nicht muted ist. */
  const iphone = () => {
    const el = { src: '', paused: true, muted: false, on: {}, currentTime: 0, preload: '', loop: false };
    Object.defineProperty(el, 'volume', { get: () => 1, set: () => {} });
    el.addEventListener = (k, f) => (el.on[k] ||= []).push(f);
    el.emit = (k) => (el.on[k] || []).forEach((f) => f());
    el.play = () => ((el.paused = false), Promise.resolve());
    el.pause = () => (el.paused = true);
    el.removeAttribute = (k) => k === 'src' && (el.src = '');
    el.load = () => {};
    return el;
  };
  const hoerbar = (el) => !!el && !el.paused && !el.muted && el.volume > 0;
  const song = RADIO.stations.findIndex((x) => x.song);
  for (const [name, index] of [['Live-Sender', 0], ['Lied', song]]) {
    let el = null;
    const r = new Radio(() => (el = iphone()));
    r.tune(index);
    el.emit('playing');
    const lauf = (o, n = 30) => {
      for (let i = 0; i < n; i++) r.update(1 / 30, o);
    };
    lauf({ sound: true, gain: 0.4 });
    ok(hoerbar(el), `iPhone, ${name}: Das Radio ist mit Ton nicht zu hören`);
    lauf({ sound: false, gain: 0.4 });
    ok(!hoerbar(el), `iPhone, ${name}: „Ton aus“ – das Radio spielt weiter (el.volume wirkt dort nicht)`);
    lauf({ sound: true, gain: 0 });
    ok(!hoerbar(el), `iPhone, ${name}: Regler auf 0 – das Radio spielt weiter`);
    lauf({ sound: true, gain: 0.4, duck: true });
    ok(hoerbar(el), `iPhone, ${name}: Beim Sprechen verstummt das Radio ganz`);
  }
  // ein Lied, das im Stream auf seine Ansage wartet, während der Ton aus ist: Auch danach bleibt es stumm
  {
    let el = null;
    const r = new Radio(() => (el = iphone()));
    r.tune(0);
    r.update(1 / 30, { sound: false });
    r.tune(song, { cue: true });
    r.update(1 / 30, { sound: false });
    r.release();
    ok(!hoerbar(el), 'iPhone: Ein Lied nach seiner Ansage spielt bei „Ton aus“ hörbar los');
  }
  // Wololo: ohne Ton oder mit einem Regler auf 0 spielt der Clip gar nicht
  for (const [name, stell] of [['Ton aus', (a) => (a.enabled = false)], ['Effekte 0', (a) => (a.effects = 0)], ['Gesamt 0', (a) => (a.volume = 0)]]) {
    let el = null;
    const a = new Audio(() => (el = iphone()));
    stell(a);
    a.wololo();
    ok(!hoerbar(el), `iPhone, Wololo bei ${name}: Der Clip ist zu hören`);
  }
  ok(WOLOLO.vol > 0, 'Wololo ohne Lautstärke');
  // Wächter über ganz src/: Wer ein <audio>-Element baut, ist hier oben auf dem iPhone geprüft
  const GEPRUEFT = ['radio.js', 'audio.js'];
  const MEDIEN = /new window\.Audio\(|createElement\(\s*['"](audio|video)['"]/;
  const dateien = (dir) =>
    readdirSync(dir).flatMap((f) => {
      const p = new URL(f, dir);
      return statSync(p).isDirectory() ? dateien(new URL(f + '/', dir)) : f.endsWith('.js') ? [p] : [];
    });
  const src = new URL('../src/', import.meta.url);
  const wer = [];
  for (const p of dateien(src)) {
    const name = p.href.slice(src.href.length);
    const zeile = readFileSync(p, 'utf8').split('\n').find((z) => MEDIEN.test(z) && !/^\s*(\/\/|\*)/.test(z));
    if (!zeile) continue;
    wer.push(name);
    ok(GEPRUEFT.includes(name), `src/${name} baut ein <audio>-Element (${zeile.trim().slice(0, 60)}): Auf dem iPhone wirkt el.volume nicht – bei „Ton aus“ und Regler 0 stumm schalten (muted oder gar nicht spielen) und hier oben prüfen`);
  }
  ok(wer.length >= 2 && MEDIEN.test("document.createElement('audio')") && !MEDIEN.test('new Audio()'), `Wächter findet nur ${wer} – sucht er noch richtig?`);
}

// Einstellungen und Verdrahtung
{
  const menus = readFileSync(new URL('../src/ui/menus.js', import.meta.url), 'utf8');
  const i = (re) => menus.search(re);
  const order = [/slider\('volume'/, /slider\('radioVolume'/, /slider\('speechVolume', '🗣️ Sprache'/, /slider\('effectsVolume', '🔊 Effekte'/].map(i);
  ok(order.every((p) => p >= 0), 'Regler fehlt in den Einstellungen');
  ok(order.every((p, k) => !k || p > order[k - 1]), 'Reihenfolge: gesamt, Radio, Sprache, Effekte');
  const m = mainSource();
  ok((m.match(/audio\.effects = settings\.effectsVolume/g) || []).length === 2, 'Effekte-Regler wirkt nicht (Start und Einstellungen)');
  ok((m.match(/speech\.volume = settings\.speechVolume \* settings\.volume/g) || []).length === 2, 'Sprach-Regler wirkt nicht (Start und Einstellungen)');
}

console.log(`lautstaerke-test: ${fails ? fails + ' Fehler' : 'alles gut'} (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
