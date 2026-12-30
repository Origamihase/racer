// Prüfstand der Untertitel: Steht ein Satz so lange da, wie die Stimme ihn spricht?
//
// (Code-Audit 11 R73-A1, 24.12.2026: Die Dauer eines Untertitels war nur geschätzt, aus der Länge des Satzes. Netzstimmen in
// Chrome beginnen bis zu fünf Sekunden später und lesen mitunter langsamer. Der Untertitel „… Das neue Ziel lautet Leuna.“
// verschwand, bevor OMI den Ort gesagt hatte. Seit speech.js abwartet, bis eine späte Stimme fertig ist (PR 437), fiel das
// erst recht auf.)
//   1. Echte Warteschlange und echtes HUD auf einer Prüfuhr: späte, langsame, schnelle, hängende und fehlende Stimme, Pause,
//      Abbruch
//   2. OMI redet, solange ihre Stimme spricht
//   3. main.js verbindet beides
import { readFileSync } from 'node:fs';
import { VOICES } from '../src/data.js';
import { Speech, estimateSpeech } from '../src/speech.js';
import { installHud } from './lib/fakedom.mjs';

installHud();
const { UI, NACHKLANG } = await import('../src/ui/ui.js');
const { Nomi } = await import('../src/cockpit/nomi.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    console.log('  FEHLER: ' + msg);
  }
};

const SATZ = 'Schneckentempo hat das Navi-Ziel geändert. Das neue Ziel lautet Leuna.';
const DAUER = estimateSpeech(SATZ, VOICES.board.rate);

/**
 * Ein Satz mit seinem Untertitel. stimme(u, S): was die Sprachausgabe mit ihm macht, S.in(sek, fn) ruft später (null: keine
 * Stimme auf dem Gerät). tun(S): was sonst geschieht. Ergebnis: wie lange der Untertitel zu sehen war, wie lange OMI redete
 * und wann der Satz endete, in Sekunden seit seinem Beginn.
 */
function satz({ stimme = null, tun = null, sek = 40, verbunden = true, wer = 'board', text: worte = SATZ }) {
  const saved = { perf: performance.now, set: globalThis.setTimeout, clear: globalThis.clearTimeout, utt: globalThis.SpeechSynthesisUtterance };
  let now = 0;
  let timers = [];
  let id = 0;
  performance.now = () => now;
  globalThis.setTimeout = (fn, ms = 0) => (timers.push({ id: ++id, at: now + Math.max(0, ms), fn }), id);
  globalThis.clearTimeout = (x) => (timers = timers.filter((q) => q.id !== x));
  const S = { in: (s, fn) => setTimeout(fn, s * 1000), weg: null, ende: null, stumm: null };
  window.speechSynthesis = {
    getVoices: () => (stimme ? [{ name: 'Google Deutsch', lang: 'de-DE' }] : []),
    speak: (u) => stimme?.(u, S),
    cancel: () => {},
    pause: () => {},
    resume: () => {},
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  try {
    const hud = new UI(document.createElement('div'));
    const sp = (S.sp = new Speech());
    const nomi = new Nomi();
    if (verbunden) {
      sp.zuSatz = (zeigen, spricht) => hud.zuSatz(zeigen, spricht);
      nomi.spricht = () => sp.current?.voiceKey === 'board' && !sp.current.imGong;
    }
    let line = null;
    sp.say(worte, wer, {
      onStart: (d, text) => {
        S.dauer = d;
        line = hud.naviDurchsage(text, d + 1.5);
        nomi.speak(d);
      },
      onEnd: () => (S.ende = now / 1000),
      onDrop: () => {
        S.ende = now / 1000;
        line.t = 0;
      },
    });
    ok(hud.lines[0]?.text === worte && !hud.subEl.classList.contains('hidden'), 'Der Untertitel erscheint nicht mit dem Satz');
    tun?.(S);
    const dt = 1 / 20;
    for (let t = 0; t < sek; t += dt) {
      for (;;) {
        timers.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!timers.length || timers[0].at > now + dt * 1000) break;
        const x = timers.shift();
        now = Math.max(now, x.at);
        x.fn();
      }
      now = (t + dt) * 1000;
      hud.tickLines(sp.paused ? 0 : dt);
      nomi.update(sp.paused ? 0 : dt, now / 1000, 0, false);
      if (S.weg === null && hud.subEl.classList.contains('hidden')) S.weg = now / 1000;
      if (S.stumm === null && !(nomi.talkTimer > 0)) S.stumm = now / 1000;
    }
    ok(!hud.spricht && !hud.lines.length, 'Nach dem Satz bleibt etwas zurück');
    return S;
  } finally {
    performance.now = saved.perf;
    globalThis.setTimeout = saved.set;
    globalThis.clearTimeout = saved.clear;
    delete window.speechSynthesis;
    globalThis.SpeechSynthesisUtterance = saved.utt;
  }
}
/** Eine Stimme, die spaet Sekunden nach speak() beginnt und dann lang Sekunden liest (Wortgrenzen alle zwei Sekunden). */
const liest = (spaet, lang) => (u, S) => {
  S.in(spaet, () => u.onstart?.());
  for (let t = 2; t < lang; t += 2) S.in(spaet + t, () => u.onboundary?.({ charIndex: Math.round((t / lang) * SATZ.length) }));
  S.in(spaet + lang, () => u.onend?.());
};
const nah = (a, b, tol = 0.11) => a !== null && Math.abs(a - b) <= tol;

// --- 1. Der Untertitel und die Stimme ---------------------------------------------------------------------------------------
const UNTERTITEL = DAUER + 1.5;
{
  // ohne Stimme und mit einer, die so schnell liest wie geschätzt: wie bisher die geschätzte Zeit
  const ohne = satz({});
  ok(nah(ohne.ende, DAUER) && nah(ohne.weg, UNTERTITEL), `Ohne Stimme: Untertitel ${ohne.weg} s statt ${UNTERTITEL} s`);
  const flott = satz({ stimme: liest(0.1, DAUER * 0.7) });
  ok(nah(flott.ende, 0.1 + DAUER * 0.7) && nah(flott.weg, UNTERTITEL), `Schnelle Stimme: Untertitel ${flott.weg} s statt ${UNTERTITEL} s`);
  // eine Netzstimme: spät, langsam oder beides
  for (const [spaet, lang] of [[4.8, DAUER], [0.2, DAUER * 1.6], [4.5, DAUER * 1.5]]) {
    const S = satz({ stimme: liest(spaet, lang) });
    ok(nah(S.ende, spaet + lang), `Stimme ab ${spaet} s, ${lang.toFixed(1)} s lang: Der Satz endet nach ${S.ende} s`);
    ok(nah(S.weg, S.ende + NACHKLANG), `Stimme ab ${spaet} s, ${lang.toFixed(1)} s lang: Der Untertitel verschwindet nach ${S.weg} s, gesprochen ist der Satz nach ${S.ende} s`);
  }
  // Gegenprobe: Ohne die Verbindung (main.js) fällt es auf
  const alt = satz({ stimme: liest(4.8, DAUER), verbunden: false });
  ok(alt.weg < alt.ende - 2, `Gegenprobe: ohne zuSatz steht der Untertitel bis ${alt.weg} s, der Satz endet nach ${alt.ende} s`);
}
{
  // eine Stimme, die sich nie meldet: bis zum Sicherheitsnetz (speech.js hakt)
  const S = satz({ stimme: () => {} });
  ok(nah(S.ende, DAUER + 4) && nah(S.weg, S.ende + NACHKLANG), `Hängende Stimme: Der Satz endet nach ${S.ende} s, der Untertitel nach ${S.weg} s`);
}
{
  // eine langsame Stimme, die nur ihr Ende meldet, und eine Jahreszahl im Namen: Gesprochen ist der Satz viel länger als
  // geschrieben, das Sicherheitsnetz wartet so lange (Rüttel-Probe, 30.12.2026: „… von Erzieherin1965“ brach kurz vor dem Ende ab)
  const text = 'Alter. 100,00 € von Erzieherin1965. Da musste ich zweimal hinschauen.';
  let lang = 0;
  const S = satz({ text, wer: 'sprachstudio', stimme: (u, Q) => {
    lang = 1.35 * estimateSpeech(u.text, VOICES.sprachstudio.rate);
    Q.in(lang, () => u.onend?.());
  } });
  ok(lang > estimateSpeech(text, VOICES.sprachstudio.rate) + 4 && nah(S.ende, lang), `Zahl im Namen: Der Satz endet nach ${S.ende} s, die Stimme braucht ${lang.toFixed(1)} s`);
  // dieselbe Stimme meldet auch ihren Beginn und liest noch langsamer: Die Frist ab dem Beginn rechnet genauso
  const kurz = 'Erzieherin1965 grüßt Erzieher1977.';
  const B = satz({ text: kurz, wer: 'sprachstudio', stimme: (u, Q) => {
    lang = 2.4 * estimateSpeech(u.text, VOICES.sprachstudio.rate);
    Q.in(0.2, () => u.onstart?.());
    Q.in(0.2 + lang, () => u.onend?.());
  } });
  ok(lang > 2 * estimateSpeech(kurz, VOICES.sprachstudio.rate) + 4 && nah(B.ende, 0.2 + lang), `Zahl im Namen, Beginn gemeldet: Der Satz endet nach ${B.ende} s, die Stimme braucht ${lang.toFixed(1)} s`);
}
{
  // eine Folge BrunnenTV beginnt und schneidet ihn ab: Der Untertitel geht mit dem Satz, auch wenn seine Zeit längst um war
  const S = satz({ stimme: liest(3, DAUER * 2), tun: (Q) => Q.in(8, () => Q.sp.episode(true)) });
  ok(nah(S.ende, 8) && nah(S.weg, S.ende), `Beginn einer Folge nach 8 s: Der Satz endet nach ${S.ende} s, der Untertitel nach ${S.weg} s`);
}
{
  // Pause mitten im Satz: Untertitel und Stimme warten
  const lang = DAUER * 1.5;
  const pause = (u, S) => {
    S.in(4, () => u.onstart?.());
    S.in(4 + lang + 10, () => u.onend?.());
  };
  const S = satz({ stimme: pause, tun: (Q) => (Q.in(5, () => Q.sp.pause(true)), Q.in(15, () => Q.sp.pause(false))) });
  ok(nah(S.ende, 14 + lang) && nah(S.weg, S.ende + NACHKLANG), `Pause: Der Satz endet nach ${S.ende} s, der Untertitel nach ${S.weg} s`);
}

// --- 2. OMI redet, solange ihre Stimme spricht ------------------------------------------------------------------------------
{
  const S = satz({ stimme: liest(4.5, DAUER * 1.5) });
  ok(S.stumm >= S.ende && S.stumm - S.ende <= 0.2, `OMI redet bis ${S.stumm} s, ihre Stimme bis ${S.ende} s`);
  const flott = satz({ stimme: liest(0.1, DAUER * 0.7) });
  ok(nah(flott.stumm, flott.dauer), `OMI redet bei einer schnellen Stimme bis ${flott.stumm} s statt ${flott.dauer} s`);
  // (spricht jemand anderes, redet sie nur ihre eigene Zeit)
  const studio = satz({ stimme: liest(4.5, DAUER * 1.5), wer: 'sprachstudio' });
  ok(nah(studio.stumm, studio.dauer) && studio.ende > studio.dauer + 3, `OMI redet bis ${studio.stumm} s zur Stimme des Studios`);
}

// --- 3. main.js verbindet Sprachausgabe, HUD und OMI ------------------------------------------------------------------------
{
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  ok(/speech\.zuSatz = \(zeigen, spricht\) => ui\.zuSatz\(zeigen, spricht\);/.test(main), 'main.js gibt ui.zuSatz nicht an die Sprachausgabe weiter');
  ok(/cockpit\.nomi\.spricht = \(\) => speech\.current\?\.voiceKey === 'board' && !speech\.current\.imGong;/.test(main), 'main.js sagt OMI nicht, ob ihre Stimme noch spricht');
}

console.log(fails ? `untertitel-test: ${fails} Fehler (${checks} Prüfungen)` : `untertitel-test: alles gut (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
