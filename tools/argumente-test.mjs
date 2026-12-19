// Kein Wert zu viel für eine eigene Funktion (Code-Audit 11, Runde 2, Befund T1): node tools/argumente-test.mjs
//
// 1. Die ESLint-Regel tools/eslint/zu-viele-argumente.js schlägt am Muster aus tools/minus-test.mjs an
//    (`near(a, b, 0.05)` an `near = (a, b) => …`: die Toleranz fiel still weg) und lässt die erlaubten Muster durch.
// 2. Die Regel gilt in eslint.config.js für src/ und tools/ (npm run lint in der CI).
import { readFileSync } from 'node:fs';
import { Linter } from 'eslint';
import zuVieleArgumente from './eslint/zu-viele-argumente.js';

let checks = 0;
let fails = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};

// ---------- 1. die Regel selbst ----------
const linter = new Linter({ configType: 'flat' });
const lint = (code) =>
  linter.verify(code, [
    { languageOptions: { ecmaVersion: 2024, sourceType: 'module' }, plugins: { racer: { rules: { 'zu-viele-argumente': zuVieleArgumente } } }, rules: { 'racer/zu-viele-argumente': 'error' } },
  ]);
const minus = `const near = (a, b) => Math.abs(a - b) < 1e-6; export const x = near(1, 1.01, 0.05);`;
ok(lint(minus).length === 1, 'Regel schlägt am Fehler aus minus-test (near mit drei Werten, nimmt zwei) nicht an');
ok(lint(`function f(a) { return a; } export const x = f(1, 2);`).length === 1, 'Regel übersieht eine function-Deklaration');
ok(lint(`const f = function (a) { return a; }; export const x = f(1, 2);`).length === 1, 'Regel übersieht eine function-Funktion in einem const');
ok(lint(`export function g() { const f = (a) => a; return f(1, 2); }`).length === 1, 'Regel übersieht eine innere Funktion');
ok(lint(`const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps; export const x = near(1, 1.01, 0.05);`).length === 0, 'Regel meldet einen Parameter mit Vorgabe');
ok(lint(`const f = (...xs) => xs.length; export const x = f(1, 2, 3);`).length === 0, 'Regel meldet einen Rest-Parameter');
ok(lint(`function f() { return arguments.length; } export const x = f(1, 2);`).length === 0, 'Regel meldet eine Funktion mit arguments');
// (jede Art, arguments zu lesen – Code-Audit 11 R3-W1: Der benannte Funktionsausdruck und die Vorgabe eines Parameters
// wurden gemeldet; eine innere function hat ihr eigenes arguments, ein innerer Pfeil das der äußeren)
ok(lint(`const f = function g(a) { return arguments.length + a; }; export const x = f(1, 2);`).length === 0, 'Regel meldet einen benannten Funktionsausdruck mit arguments');
ok(lint(`function f(a = arguments[1]) { return a; } export const x = f(undefined, 2);`).length === 0, 'Regel meldet eine Funktion, die arguments in der Vorgabe eines Parameters liest');
ok(lint(`function f(a) { const g = () => arguments.length; return g() + a; } export const x = f(1, 2);`).length === 0, 'Regel meldet eine Funktion, deren innerer Pfeil arguments liest');
ok(lint(`function f(a) { function g() { return arguments.length; } return g() + a; } export const x = f(1, 2);`).length === 1, 'Regel übersieht eine Funktion, in der nur eine innere function ihr eigenes arguments liest');
ok(lint(`const f = (a) => a; const xs = [1, 2]; export const x = f(...xs);`).length === 0, 'Regel meldet einen Aufruf mit Spread');
ok(lint(`let f = (a) => a; f = (a, b) => a + b; export const x = f(1, 2);`).length === 0, 'Regel meldet eine Variable, die später eine andere Funktion hält');
ok(lint(`const o = { f: (a) => a }; export const x = o.f(1, 2);`).length === 0, 'Regel meldet eine Methode (die prüft sie nicht)');

// ---------- 2. eingetragen für src/ und tools/ ----------
const conf = readFileSync(new URL('../eslint.config.js', import.meta.url), 'utf8');
ok(/import zuVieleArgumente from '\.\/tools\/eslint\/zu-viele-argumente\.js'/.test(conf) && /'racer\/zu-viele-argumente': 'error'/.test(conf), 'eslint.config.js: Regel racer/zu-viele-argumente nicht eingetragen');

if (fails) {
  console.error(`argumente-test: ${fails} von ${checks} Prüfungen rot`);
  process.exit(1);
}
console.log(`argumente-test: alles grün (${checks} Prüfungen: kein Wert zu viel für eine eigene Funktion)`);
