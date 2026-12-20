// Der älteste Browser, für den das Spiel gebaut wird, versteht jede Zeile von game.js (Code-Audit 9, Befund LF5,
// 16.12.2026): node tools/mindestbrowser-test.mjs
//
// Anlass: Safari bis 16.3 (iPhone und iPad mit iOS 16.0–16.3) verwarf game.js schon beim Lesen – three.js 0.187 bringt
// static-Blöcke in Klassen mit, und src/ui/ui.js teilte die Navi-Zeile mit einem Rückblick im regulären Ausdruck;
// beides kennt Safari erst ab 16.4. Kein Modul lief, auch nicht der Fehlerkasten, und das Ladebild stand für immer.
// Die Klasse: eine Schreibweise im Bundle, die ein Browser aus MINDEST nicht kennt. Geprüft am Bundle, das wie mit
// build.mjs aus src/ entsteht (im Speicher, dessen Ziel aus build.mjs gelesen):
//   1. Nach den Kompatibilitätsdaten von esbuild muss für MINDEST nichts darin abgesenkt werden.
//   2. esbuild hat keinen regulären Ausdruck in `new RegExp(…)` verwandelt – das tut es mit einem, den es für das Ziel
//      nicht umschreiben kann (Rückblick, Flag v …), und der wirft dann erst beim Ausführen –, und kein Rückblick steht
//      darin, auch nicht als Zeichenkette.
//   3. splitWait (ui.js) teilt ohne Rückblick genau wie der alte Ausdruck mit ihm.
// Was nur zur Laufzeit fehlt (Funktionen wie CanvasRenderingContext2D.roundRect, erst Safari 16.0), sieht diese
// Prüfung nicht; was dann zu sehen ist, meldet der Fehlerkasten. Und versteht ein Browser game.js gar nicht, sagt das
// Ladebild es jetzt (docs/index.html, s.onload; Schritt „Ladebild, wenn game.js nicht läuft“ der Browser-Probe).
import { readFileSync } from 'node:fs';
import * as esbuild from 'esbuild';
import * as espree from 'espree';
import { splitWait } from '../src/ui/ui.js';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// Die ältesten Browser, die game.js lesen können müssen: Chrome 110 (seit dem Build vom 08.12.2026) und Safari 16.0 –
// so spielen auch iPhone und iPad mit iOS 16.0–16.3. Safari 15 nicht: Dort fehlen Funktionen, die das Spiel ohne Ersatz
// braucht (roundRect ab Safari 16.0, structuredClone ab 15.4; nachgestellt im Bericht fix-laden.md).
const MINDEST = ['chrome110', 'safari16'];

// ---------- das Bundle, wie build.mjs es baut ----------
const build = readFileSync(new URL('../build.mjs', import.meta.url), 'utf8');
const ziel = /\n\s*target: \[([^\]]*)\],/.exec(build);
ok(!!ziel, 'build.mjs: Zeile „target: [ … ],“ nicht gefunden');
const target = ziel ? [...ziel[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
const bauen = async (t) =>
  (
    await esbuild.build({
      entryPoints: [new URL('../src/main.js', import.meta.url).pathname],
      bundle: true,
      format: 'iife',
      target: t,
      minify: true,
      legalComments: 'none',
      write: false,
      define: { __BUILD__: '"test"' },
      logLevel: 'silent',
    })
  ).outputFiles[0].text;
const bundle = await bauen(target);
// (das Bundle ohne jede Absenkung: zum Vergleich der regulären Ausdrücke)
const roh = await bauen(['esnext']);
const regexp = (code) => (code.match(/\bnew RegExp\(/g) || []).length;

// ---------- 1. keine Schreibweise jenseits von MINDEST ----------
{
  const lies = (t) => esbuild.transform(bundle, { target: t, logLevel: 'silent' }).then((r) => r.code);
  const [frei, mindest] = await Promise.all([lies('esnext'), lies(MINDEST)]);
  let i = 0;
  while (i < frei.length && frei[i] === mindest[i]) i++;
  const zeile = frei.slice(0, i).split('\n').length;
  // (die häufigste Ursache beim Namen: static-Blöcke in Klassen, wie three.js sie mitbringt – Safari erst ab 16.4)
  const statisch = (bundle.match(/\bstatic\s*\{/g) || []).length;
  ok(frei === mindest, `game.js braucht für ${MINDEST.join(', ')} eine Absenkung – build.mjs, target: [${target.join(', ')}]${statisch ? `; darin ${statisch} static-Blöcke in Klassen` : ''}. Erste Stelle, Zeile ${zeile}: „${frei.split('\n')[zeile - 1]?.trim().slice(0, 100)}“ wird zu „${mindest.split('\n')[zeile - 1]?.trim().slice(0, 100)}“`);
  console.log(`1. game.js (${(bundle.length / 1e6).toFixed(2)} MB, Ziel ${target.join(', ')}): ${frei === mindest ? 'nichts' : 'etwas'} darin braucht eine Absenkung für ${MINDEST.join(', ')}`);
}

// ---------- 2. reguläre Ausdrücke: keiner erst zur Laufzeit gebaut, kein Rückblick ----------
// Ausdrücke, die esbuild für das Ziel als new RegExp(…) schreibt, obwohl jeder Browser aus MINDEST sie versteht:
// [Muster, Grund]. Ein neuer fällt durch, bis jemand nachsieht, ab wann die Browser seine Schreibweise kennen.
const ERLAUBT = [['^\\p{L}$', 'src/ui/menus.js, Tastennamen: Unicode-Eigenschaft \\p{L} gibt es ab Chrome 64 und Safari 11.1 – esbuild schreibt jeden Ausdruck mit \\p{…} unterhalb von esnext so']];
{
  // (die Muster der Aufrufe new RegExp("…") eines Bundles; esbuild schreibt sie mit doppelten Anführungszeichen und
  // Zeichen jenseits von ASCII als \xE9 – das kennt JSON nicht: Code-Audit 11 R46-D1, „(?<!Art-déco-)Türme“ ließ die
  // Prüfung mit einem SyntaxError abbrechen, statt den Ausdruck zu nennen)
  const json = (s) => JSON.parse(`"${s.replace(/\\(x([0-9a-fA-F]{2})|[\s\S])/g, (e, _, h) => (h ? '\\u00' + h : e))}"`);
  const muster = (code) => [...code.matchAll(/\bnew RegExp\("((?:[^"\\]|\\.)*)"/g)].map((m) => json(m[1]));
  const rest = muster(roh);
  const verwandelt = muster(bundle).filter((m) => {
    const i = rest.indexOf(m);
    if (i >= 0) rest.splice(i, 1);
    return i < 0;
  });
  ok(verwandelt.length === regexp(bundle) - regexp(roh), `new RegExp: ${regexp(bundle) - regexp(roh)} Aufrufe mehr als ohne Absenkung, erkannt nur ${verwandelt.length}: ${JSON.stringify(verwandelt)}`);
  for (const m of verwandelt) ok(ERLAUBT.some(([e]) => e === m), `esbuild hat den Ausdruck /${m}/ in new RegExp(…) verwandelt: Das Ziel (${target.join(', ')}) kennt seine Schreibweise nicht, und in einem solchen Browser wirft er erst beim Ausführen – ohne sie schreiben oder mit Grund in ERLAUBT`);
  for (const [e] of ERLAUBT) ok(verwandelt.includes(e), `ERLAUBT: /${e}/ kommt im Bundle nicht mehr als new RegExp vor – Eintrag streichen`);
  const rueck = /\(\?<[=!]/.exec(bundle);
  ok(!rueck, `Rückblick „(?<=“/„(?<!“ in game.js (Safari erst ab 16.4): „${rueck ? bundle.slice(Math.max(0, rueck.index - 50), rueck.index + 30) : ''}“`);
  // (die Prüfung selbst: Der alte Ausdruck aus ui.js fiele hier zweimal auf)
  const alt = (await esbuild.transform('export const r = /^(.+?)( – |(?<=\\?) )(.+)$/;', { target: MINDEST, logLevel: 'silent' })).code;
  ok(muster(alt).length === 1 && !ERLAUBT.some(([e]) => e === muster(alt)[0]) && /\(\?<[=!]/.test(alt), `Prüfung: der alte Ausdruck aus ui.js fiele nicht auf: ${alt.trim()}`);
  console.log(`2. reguläre Ausdrücke: ${verwandelt.length} von esbuild als new RegExp geschrieben (${verwandelt.map((m) => `/${m}/`).join(', ')}), ${rueck ? 'mit' : 'kein'} Rückblick`);

  // 2b. Was esbuild unverändert durchreicht, obwohl MINDEST es nicht kennt: Modifikatoren (?i:…) und doppelte Namen
  // von Gruppen (beide Chrome 125, Safari erst ab 17/26) – sie stünden wörtlich im Bundle, und Safari 16 verwürfe
  // game.js beim Lesen. Geprüft an jedem Ausdruck im Bundle (espree liest ihn) und an jedem Muster von new RegExp("…").
  // (Code-Audit 11 R47-D2, 20.12.2026: Bis dahin fing die Prüfung nur Rückblicke und, was esbuild in new RegExp
  // verwandelt)
  const fremd = (pat) => {
    const namen = [];
    const out = [];
    let klasse = false;
    for (let i = 0; i < pat.length; i++) {
      const c = pat[i];
      if (c === '\\') {
        i++;
        continue;
      }
      if (klasse) {
        if (c === ']') klasse = false;
        continue;
      }
      if (c === '[') klasse = true;
      else if (c === '(' && pat[i + 1] === '?') {
        const rest = pat.slice(i + 2);
        if (/^<[=!]/.test(rest)) out.push('Rückblick');
        else if (/^[a-z]*-?[a-z]+:/.test(rest) || /^[a-z]+-?[a-z]*:/.test(rest)) out.push('Modifikator ' + /^[a-z-]+:/.exec(rest)[0]);
        const n = /^<([A-Za-z_$][\w$]*)>/.exec(rest);
        if (n) {
          if (namen.includes(n[1])) out.push(`doppelter Gruppenname <${n[1]}>`);
          namen.push(n[1]);
        }
      }
    }
    return out;
  };
  const ausdruecke = espree
    .tokenize(bundle, { ecmaVersion: 'latest', sourceType: 'script' })
    .filter((x) => x.type === 'RegularExpression')
    .map((x) => x.regex);
  const pruefe = (pat, flags) => [...fremd(pat), ...(/v/.test(flags) ? ['Flag v'] : [])];
  const boese = [...ausdruecke.map((r) => [r.pattern, pruefe(r.pattern, r.flags)]), ...muster(bundle).map((m) => [m, pruefe(m, '')])].filter(([, f]) => f.length);
  ok(ausdruecke.length > 100, `Bundle: nur ${ausdruecke.length} reguläre Ausdrücke gelesen`);
  for (const [m, f] of boese) ok(false, `/${m.slice(0, 80)}/ in game.js: ${f.join(', ')} – kennt ${MINDEST.join('/')} nicht, und esbuild reicht es unverändert durch`);
  // (die Prüfung selbst: jede der Schreibweisen fiele auf)
  for (const [pat, flags] of [['(?<a>x)|(?<a>y)', ''], ['(?i:a)b', ''], ['a(?-i:b)', ''], ['(?<=a)b', ''], ['[a--b]', 'v']]) ok(pruefe(pat, flags).length, `Prüfung: /${pat}/${flags} fiele nicht auf`);
  for (const pat of ['(?:a)', '(?<n>a)(?<m>b)', '[(?i:]', '\\(?i:']) ok(!pruefe(pat, '').length, `Prüfung: /${pat}/ fiele fälschlich auf: ${pruefe(pat, '')}`);
  console.log(`2b. ${ausdruecke.length} Ausdrücke im Bundle: ${boese.length ? boese.length + ' mit' : 'keiner mit'} Modifikator, doppeltem Gruppennamen, Rückblick oder Flag v`);
}

// ---------- 3. splitWait teilt wie der alte Ausdruck mit Rückblick ----------
{
  const vorher = (line) => {
    const m = new RegExp('^(.+?)( – |(?<=\\?) )(.+)$').exec(line);
    return m ? [m[1], m[3], m[2] === ' ' ? ' ' : ' – '] : [line, '', ''];
  };
  // alle Zeichenketten bis Länge 6 aus diesen Zeichen (mit Zeilenende und halben Ersatzzeichen), dazu die echten Zeilen
  const Z = ['a', '?', ' ', '–', '\n', ' ', '\ud83d', '\udccd'];
  let n = 0;
  const anders = [];
  const vergleiche = (s) => {
    n++;
    const a = JSON.stringify(vorher(s));
    const b = JSON.stringify(splitWait(s));
    if (a !== b && anders.length < 3) anders.push(`${JSON.stringify(s)}: ${a} statt ${b}`);
  };
  const alle = (s, d) => {
    vergleiche(s);
    if (d) for (const c of Z) alle(s + c, d - 1);
  };
  alle('', 6);
  for (const s of ['📍 Ziel erreicht: Marktbrunnen, Hanau – Gebote noch 12 s …', '📍 Am Brunnen vorbeigerollt – gleich kommt das nächste Gebot …', '📍 Wohin geht die Reise? Gleich kommt das erste Gebot …', 'Wer? – du', 'Wer? – ']) vergleiche(s);
  ok(!anders.length, `splitWait teilt anders als der alte Ausdruck: ${anders.join(' · ')}`);
  ok(JSON.stringify(splitWait('📍 Wohin geht die Reise? Gleich kommt das erste Gebot …')) === JSON.stringify(['📍 Wohin geht die Reise?', 'Gleich kommt das erste Gebot …', ' ']), 'splitWait: die Zeile vor dem ersten Gebot');
  console.log(`3. splitWait teilt ${n} Zeichenketten wie der alte Ausdruck mit Rückblick`);
}

if (fails) {
  console.error(`${fails} von ${checks} Prüfungen fehlgeschlagen`);
  process.exit(1);
}
console.log(`Alle ${checks} Prüfungen bestanden`);
