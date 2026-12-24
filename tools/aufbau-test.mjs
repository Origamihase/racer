// node tools/aufbau-test.mjs [--bericht | --rang | --stand]. Die Ausgabe von --stand ist nur
// zum Vergleichen. Die Prüfung selbst schreibt weder Quelltexte noch Obergrenzen.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { bestand, grenzen, messen, pruefen, schicht } from './lib/aufbau.mjs';
import { ausnahmen } from './lib/aufbau-schichten.mjs';

function gegenproben() {
  const alt = (text) => messen('src/game/beispiel.js', text);
  const neu = (text, vorher) => pruefen([alt(text)], vorher ? grenzen([alt(vorher)]) : {}, new Map());
  const rot = (f, regel) => assert.ok(f.some((m) => m.includes(regel)), 'Nicht erkannt: ' + regel);
  const funktion = (name, n) => 'function ' + name + '() {\n' + 'x++;\n'.repeat(n - 2) + '}\n';
  const lang = funktion('lang', 230);
  rot(neu('x();\n'.repeat(801)), 'Zeilen');
  assert.deepEqual(neu('x();\n'.repeat(800)), []);
  assert.deepEqual(neu('export const x = [\n' + '1,\n'.repeat(900) + '];'), []);
  rot(neu('export const x = [\n' + '1,\n'.repeat(900) + 'f()];'), 'Zeilen');
  rot(neu('a();\nb();', 'a();'), 'Zeilen');
  rot(neu(funktion('f', 10), funktion('f', 9)), 'Längste Funktion');
  rot(neu(funktion('f', 201)), 'f in Zeile');
  assert.deepEqual(neu(funktion('f', 200)), []);
  rot(neu(funktion('neu', 210), lang), 'neu in Zeile');
  rot(neu(funktion('alt', 211) + funktion('lang', 205), lang + funktion('alt', 210)), 'alt in Zeile');
  assert.deepEqual(neu(funktion('lang', 219), lang), []);
  rot(neu('a && b();', 'b();'), 'Verzweigungen');
  rot(neu("import 'b'; import 'c';", "import 'b';"), 'Module');
  assert.equal(alt("import 'a'; export * from 'a';").module.length, 1);
  assert.equal(alt('const o = { f() {\n// if\n\nreturn 1;\n} };').laengste, 3);
  assert.equal(alt('/* import "x" */ const t = "if (x)";').zweige, 0);
  assert.throws(() => alt('import(ziel)'), /dynamischer Import/);
  const a = alt("export * from '../world/test.js';");
  const b = messen('src/world/test.js', "import('../game/beispiel.js');");
  rot(pruefen([a, b], {}, new Map()), 'Kreis');
  rot(pruefen([a, b], {}, new Map()), 'Schicht');
  rot(pruefen([a], {}, new Map()), 'Fehlendes Modul');
  const weg = a.pfad + ' → ' + b.pfad;
  const ende = messen(b.pfad, 'export const x = 1;');
  rot(pruefen([a, ende], {}, new Map([[weg, ' ']])), 'Schicht');
  assert.deepEqual(pruefen([a, ende], {}, new Map([[weg, 'Beispiel']])), []);
  rot(pruefen([messen('src/map/a.js', "import '../ui/b.js';")], {}, new Map()), 'Schicht');
}

function rang(dateien) {
  const log = execFileSync('git', ['log', '--no-merges', '--since=2026-12-01T00:00:00+01:00', '--pretty=format:', '--name-only', '--', 'src'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const aenderungen = new Map();
  for (const p of log.split('\n')) aenderungen.set(p, (aenderungen.get(p) || 0) + 1);
  const liste = dateien.filter((d) => !d.daten).map((d) => {
    const n = aenderungen.get(d.pfad) ?? 0;
    return [d.zeilen * n, d.pfad, d.zeilen, n];
  });
  return liste.sort((a, b) => b[0] - a[0]);
}

gegenproben();
const dateien = bestand();
const liste = grenzen(dateien);
const wege = new Set(dateien.flatMap((d) => d.module.filter((m) => schicht(d.pfad, m)).map((m) => d.pfad + ' → ' + m)));
const stand = JSON.parse(readFileSync(new URL('./lib/aufbau-stand.json', import.meta.url), 'utf8'));
const fehler = pruefen(dateien, stand, ausnahmen);
for (const k of ausnahmen.keys()) if (!wege.has(k)) fehler.push('Überholte Ausnahme entfernen: ' + k);
if (process.argv.includes('--stand')) {
  console.log('{\n' + Object.entries(liste).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}');
} else if (process.argv.includes('--rang')) console.log(JSON.stringify(rang(dateien)));
else if (process.argv.includes('--bericht')) console.log(JSON.stringify(dateien));
else console.log('Aufbau:', dateien.length, 'Dateien,', wege.size, 'bekannte direkte Abhängigkeiten von Karte und Spiel zu Welt und UI.');
if (fehler.length) {
  for (const m of fehler) console.error(m);
  process.exitCode = 1;
}
