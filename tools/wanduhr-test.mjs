// Zeitspannen misst das Spiel mit der monotonen Uhr (performance.now, die Zeitgeber, die Spielzeit), nie mit der Wanduhr.
// (Audit 9, Befund ZT8, 16.12.2026: Die Sprachausgabe maß Wartezeit, Frist, den Abstand nach cancel(), ihr Sicherheitsnetz
// und die Pause mit Date.now. Wurde die Systemuhr zurückgestellt – von Hand oder durch eine große Zeitkorrektur –, galt
// jeder Satz als „gerade nach cancel()“: pump verschob ihn alle 60 ms, und OMI, Studio und Navi schwiegen, bis die
// Wanduhr aufgeholt hatte; vorgestellt verfiel alles Wartende auf einen Schlag.)
// 1. Wächter über ganz src/: Jedes Date.now (und new Date() ohne Zeitpunkt) steht in WANDUHR – mit dem Grund, warum dort
//    die Wanduhr gilt (ein Datum, ein Zeitstempel, den ein anderer Tab liest) – oder ist der Notbehelf ohne performance.
// 2. Die echte Sprachausgabe (src/speech.js) mit gestellten Uhren: Die Wanduhr springt eine Stunde zurück oder vor, auch
//    in der Pause – der nächste Satz kommt wie ohne Sprung, und keiner verfällt deswegen.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = dirname(fileURLToPath(import.meta.url));
const SRC = join(HIER, '..', 'src');
let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

// --- 1. Wo die Wanduhr gilt ------------------------------------------------------------------------------------------
/** Datei (relativ zu src/) → erlaubte Zeilen (Muster) mit Grund. Wer hier etwas einträgt, misst damit keine Zeitspanne. */
const WANDUHR = {
  'main.js': [
    [/save\.pending = \{ \.\.\.game\.interim\(\), tab: TAB, at: Date\.now\(\)/, 'Zeitstempel des Zwischenstands: Ein anderer Tab liest ihn (save.js livePending)'],
    [/^\s*runSince = Date\.now\(\);/, 'Beginn des Streams: mit dem eines anderen Tabs verglichen (storage)'],
  ],
  'save.js': [
    [/export function livePending\(save, tab, now = Date\.now\(\)\)/, 'Zwischenstand eines anderen Tabs: nur die Wanduhr teilen beide'],
    [/: Date\.now\(\)\.toString\(36\);/, 'Kennung des Schreibers, wo es kein crypto gibt: kein Zeitmaß'],
  ],
  'main/tabs.js': [[/now = \(\) => Date\.now\(\)/, 'Zeitstempel, die ein anderer Tab liest (Beginn des Streams, Lebenszeichen)']],
  'main/fahrt.js': [
    [/marktzeit\(title \? Date\.now\(\) : game\.streamT\)/, 'Kalender: ob im Titel Weihnachtsmärkte stehen (ein Stream hat noch nicht begonnen)'],
    [/stelleTag\(title \? Date\.now\(\) : game\.streamT\)/, 'Kalender: was im Titel Festliches in den Orten steht (ein Stream hat noch nicht begonnen)'],
    [/title \? aussenTemp\(Date\.now\(\), 0\) : game\.aussen;/, 'Kalender: wie warm die Leute im Titel angezogen sind (ein Stream hat noch nicht begonnen)'],
  ],
  'game/game.js': [[/this\.streamT = this\.uhr \? this\.uhr\(\) : Date\.now\(\);/, 'Datum des Streams: Kalender (Winter, Album, Donnerstag)']],
  'game/parts/ereignisse.js': [
    [/new Date\(g\.streamT \?\? Date\.now\(\)\)\.getDay\(\)/, 'Wochentag (Donnerstag, Samstag)'],
    [/isWinter\(g\.streamT \?\? Date\.now\(\)\)/, 'Kalender: ob im Stream Winter ist (Audit 11, Runde 67)'],
  ],
};
// (der Notbehelf, wo es performance nicht gibt – im Browser und in Node gibt es sie immer)
const NOTBEHELF = /typeof performance !== 'undefined' \? performance\.now\(\) : Date\.now\(\)/;
const WAND = /\bDate\.now\b|new Date\(\s*\)/;

/** Zeilen von datei (Name relativ zu src/, Text), die die Wanduhr lesen, ohne in WANDUHR zu stehen. */
function pruefe(name, text) {
  const erlaubt = WANDUHR[name] || [];
  const out = [];
  text.split('\n').forEach((zeile, i) => {
    const z = zeile.trim();
    // (Kommentare erzählen davon, sie messen nichts)
    if (!WAND.test(zeile) || z.startsWith('//') || z.startsWith('*') || z.startsWith('/*')) return;
    if (NOTBEHELF.test(zeile) || erlaubt.some(([re]) => re.test(zeile))) return;
    out.push(`src/${name}:${i + 1}: ${z.slice(0, 110)}`);
  });
  return out;
}
const dateien = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? dateien(p) : p.endsWith('.js') ? [p] : [];
  });
{
  const alle = dateien(SRC);
  const funde = alle.flatMap((p) => pruefe(relative(SRC, p).split('\\').join('/'), readFileSync(p, 'utf8')));
  ok(
    !funde.length,
    `Wanduhr (Date.now) außerhalb von WANDUHR – Zeitspannen mit performance.now messen; gilt dort wirklich die Wanduhr (Datum, Zeitstempel für einen anderen Tab), in tools/wanduhr-test.mjs WANDUHR mit Grund eintragen:\n    ${funde.join('\n    ')}`,
  );
  // Gegenprobe: eine Zeitspanne mit der Wanduhr, auch in einer erlaubten Datei, fällt auf; Kommentare und der Notbehelf nicht
  const gegen = pruefe('main.js', 'const t0 = Date.now();\n// Date.now im Kommentar\nconst now = () => (typeof performance !== \'undefined\' ? performance.now() : Date.now());\nconst d = new Date();');
  ok(gegen.length === 2, `Gegenprobe: ${gegen.length} statt 2 Funde (${gegen.join(' | ')})`);
  ok(alle.length > 100, `nur ${alle.length} Dateien in src/ gefunden – sucht der Wächter noch richtig?`);
  console.log(`  Wanduhr: ${alle.length} Dateien in src/, Date.now nur an ${Object.values(WANDUHR).flat().length} Stellen mit Grund (Datum, Zeitstempel für andere Tabs)`);
}

// --- 2. Die Sprachausgabe, wenn die Systemuhr springt ----------------------------------------------------------------
{
  const saved = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now, perf: performance.now, window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  // die Zeitgeber und performance.now laufen gleichmäßig (monoton), die Wanduhr Date.now springt um sprung
  const clock = { t: 0, timers: [], id: 0 };
  let sprung = 0;
  globalThis.setTimeout = (fn, ms = 0) => {
    clock.timers.push({ id: ++clock.id, at: clock.t + ms, fn });
    return clock.id;
  };
  globalThis.clearTimeout = (id) => (clock.timers = clock.timers.filter((x) => x.id !== id));
  performance.now = () => clock.t;
  Date.now = () => 1.8e12 + clock.t + sprung;
  const run = (ms) => {
    const end = clock.t + ms;
    for (;;) {
      const due = clock.timers.filter((q) => q.at <= end).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      clock.timers = clock.timers.filter((q) => q !== due);
      clock.t = Math.max(clock.t, due.at);
      due.fn();
    }
    clock.t = end;
  };
  // eine Sprachausgabe, die jeden Satz in dauer ms spricht (null: sie hängt, kein onend)
  const engine = {
    spoken: [],
    dauer: 1500,
    getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }],
    speak(u) {
      this.spoken.push({ t: clock.t, text: u.text });
      this.cur = u;
      if (this.dauer !== null) setTimeout(() => this.cur === u && u.onend?.(), this.dauer);
    },
    cancel() {
      this.cur = null;
    },
    pause() {},
    resume() {},
  };
  globalThis.window = { speechSynthesis: engine };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  try {
    const { Speech, aussprache } = await import('../src/speech.js');
    const fall = (name, ablauf) => {
      clock.t = 0;
      clock.timers = [];
      sprung = 0;
      engine.spoken = [];
      engine.cur = null;
      engine.dauer = 1500;
      const sp = new Speech();
      const log = [];
      const say = (text, opts = {}) => sp.say(text, 'board', { ...opts, onDrop: () => log.push('verfällt: ' + text) });
      const erg = ablauf(sp, say);
      // (gesprochen wird die Lautschrift: „In 750 Metern Ausfahrt vierunddreißig.“)
      const wann = (text) => engine.spoken.find((s) => s.text === aussprache(text))?.t ?? null;
      return { erg, log, wann, sp, name };
    };
    // a) nach einem Abbruch (Neustart, Beginn einer Folge) eine Stunde zurück: Der nächste Satz kommt sofort
    {
      const f = fall('zurück nach cancel', (sp, say) => {
        sp.say('Ein Satz, der abgebrochen wird.', 'board');
        run(500);
        sp.cancelCurrent(true);
        run(1000);
        sprung = -3_600_000;
        say('In 750 Metern Ausfahrt 34.', { priority: true, stale: 4 });
        const t0 = clock.t;
        run(10_000);
        return t0;
      });
      const t = f.wann('In 750 Metern Ausfahrt 34.');
      ok(t !== null && t - f.erg <= 100, `Systemuhr eine Stunde zurück nach einem Abbruch: Die Ausfahrt kommt ${t === null ? 'nie' : `erst nach ${t - f.erg} ms`} (${f.log.join(' / ') || 'nichts verfallen'})`);
    }
    // b) eine Stunde vor, während ein Satz wartet: Er verfällt nicht, er kommt nach dem laufenden
    {
      const f = fall('vor mit Wartendem', (sp, say) => {
        say('Erst dieser Satz.');
        say('Gleich die Ausfahrt.', { priority: true, stale: 4 });
        run(500);
        sprung = 3_600_000;
        run(10_000);
      });
      const t = f.wann('Gleich die Ausfahrt.');
      ok(t !== null && t <= 2000 && !f.log.length, `Systemuhr eine Stunde vor: Der wartende Satz ${t === null ? 'kommt nie' : `kommt nach ${t} ms`} (${f.log.join(' / ') || 'nichts verfallen'})`);
    }
    // c) in der Pause eine Stunde zurück: Nach „Weiter“ kommt, was vorher zeitnah gewesen wäre
    {
      const f = fall('Pause', (sp, say) => {
        say('Vor der Pause.');
        say('Danach die Ausfahrt.', { priority: true, stale: 4 });
        run(400);
        sp.pause(true);
        run(1000);
        sprung = -3_600_000;
        run(5000);
        sp.pause(false);
        const t0 = clock.t;
        run(10_000);
        return t0;
      });
      const t = f.wann('Danach die Ausfahrt.');
      ok(t !== null && t - f.erg <= 1500 && !f.log.length, `Systemuhr in der Pause eine Stunde zurück: Die Ausfahrt ${t === null ? 'kommt nie' : `kommt ${t - f.erg} ms nach „Weiter“`} (${f.log.join(' / ') || 'nichts verfallen'})`);
    }
    // d) Gegenprobe ohne Sprung: Die gestellte Uhr treibt die Fristen wirklich – hängt die Sprachausgabe (kein onend,
    // das Sicherheitsnetz bricht erst nach geschätzter Dauer + 4 s ab), verfällt die Ausfahrt dahinter (Frist 4 s)
    {
      const f = fall('Frist', (sp, say) => {
        engine.dauer = null;
        say('Ein Satz, bei dem die Sprachausgabe hängen bleibt.');
        say('Zu späte Ausfahrt.', { priority: true, stale: 4 });
        run(15_000);
      });
      ok(f.log.includes('verfällt: Zu späte Ausfahrt.') && f.wann('Zu späte Ausfahrt.') === null, `Gegenprobe: Die Frist läuft nicht mit der gestellten Uhr (${f.log.join(' / ') || 'nichts verfallen'})`);
    }
  } finally {
    Object.assign(globalThis, { setTimeout: saved.setTimeout, clearTimeout: saved.clearTimeout, window: saved.window, SpeechSynthesisUtterance: saved.utt });
    Date.now = saved.now;
    performance.now = saved.perf;
  }
  console.log('  Sprachausgabe: Systemuhr eine Stunde zurück (nach einem Abbruch, in der Pause) oder vor – der nächste Satz kommt wie ohne Sprung, keiner verfällt deswegen');
}

console.log(fails ? `wanduhr-test: ${fails} Fehler (${checks} Prüfungen)` : `wanduhr-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
