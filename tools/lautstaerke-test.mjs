// Prüfstand Lautstärke (Einstellungen): der Gesamtregler über allem, darunter je ein Regler für Radio, Sprache (OMI,
// Sprachstudio, Durchsagen, Ansagen) und Effekte (alle Geräusche aus src/audio.js). Beide neuen Regler werden geprüft
// gespeichert, wirken nur auf ihren Teil und mal dem Gesamtregler. (Michael, 07.12.2026)
// node tools/lautstaerke-test.mjs
import { readFileSync } from 'node:fs';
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
