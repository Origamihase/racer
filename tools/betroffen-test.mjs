// npm test -- --betroffen: Auswahl und tatsächlicher Start in einem kleinen Repo.
// Die Leser prüfen Regeln direkt im Quelltext. Gerade sie fielen bei Lauf 70 erst in der CI durch.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let fails = 0;
function ok(gut, meldung) {
  if (!gut) {
    fails++;
    console.error('FEHLER: ' + meldung);
  }
}
const tools = dirname(fileURLToPath(import.meta.url));
const root = mkdtempSync(join(tmpdir(), 'betroffen-'));
const env = { ...process.env, PRUEF_JOBS: '1', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(root, 'leer') };
for (const k of ['PRUEF_TEIL', 'RUETTEL', 'NODE_OPTIONS', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete env[k];
const lauf = (befehl, ...args) => spawnSync(befehl, args, { cwd: root, encoding: 'utf8', env });
const git = (...args) => {
  const r = lauf('git', ...args);
  if (r.status !== 0) throw Error(r.stderr);
};
const test = (...args) => lauf(process.execPath, 'tools/pruefstaende.mjs', ...args);
const schreib = (pfad, inhalt) => writeFileSync(join(root, pfad), inhalt);
try {
  mkdirSync(join(root, 'tools/lib'), { recursive: true });
  mkdirSync(join(root, 'src'));
  symlinkSync(join(tools, '../node_modules'), join(root, 'node_modules'), 'junction');
  schreib('.gitignore', 'node_modules\n');
  schreib('package.json', '{"type":"module"}');
  // Für ZUERST müssen auch die Namen der anderen Prüfstände vorhanden sein.
  for (const f of readdirSync(tools)) if (f.endsWith('-test.mjs')) schreib('tools/' + f, 'throw Error("falscher Prüfstand");');
  for (const f of ['pruefstaende.mjs', 'lib/geaendert.mjs', 'lib/betroffen.mjs']) copyFileSync(join(tools, f), join(root, 'tools', f));
  schreib('src/a.js', 'export const a = 1;');
  schreib('src/b.js', 'export * from "./a.js"; import "./c.js";');
  schreib('src/c.js', 'import "./b.js";');
  schreib('src/andere.js', '');
  // Zwei dynamische Importe hintereinander. Das zweite Muster wird erst in tools/ bekannt.
  schreib('tools/folge-test.mjs', 'await import("./lib/schritt-" + process.env.SCHRITT + ".mjs");');
  schreib('tools/lib/schritt-zwei.mjs', 'await import("../../src/teil-" + process.env.TEIL + ".js");');
  schreib('src/teil-drei.js', 'import "./transitiv.js";');
  schreib('src/transitiv.js', '');
  schreib('tools/umlaut-test.mjs', 'import { readFileSync } from "node:fs"; readFileSync("src/grüße.js");');
  // In einem ausdrücklich gewählten Ordner bleiben z. B. die Schleifen aus main-source.mjs.
  schreib('tools/ordner-test.mjs', 'import { readFileSync } from "node:fs"; const root = new URL("../plan/", import.meta.url); readFileSync(new URL(process.env.NAME, root));');
  schreib('tools/akette-test.mjs', 'await import("../src/b.js");');
  schreib('tools/dynamisch-test.mjs', 'await import(new URL("../src/c.js", import.meta.url));');
  schreib('tools/helfer-test.mjs', 'import { readFileSync as lies } from "node:fs"; const src = f => lies(new URL("../src/" + f, import.meta.url)); src("andere.js");');
  schreib('tools/fremd-test.mjs', 'import { readFileSync } from "node:fs"; readFileSync("src/andere.js"); // import "../src/a.js"');
  schreib('tools/lib/lesen.mjs', 'import { readFileSync } from "node:fs"; readFileSync(new URL("../../src/a.js", import.meta.url));');
  schreib('tools/zleser-test.mjs', 'import "./lib/lesen.mjs";');
  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Basis');
  const leer = test('--betroffen', 'HEAD', '--liste');
  ok(leer.status === 0 && !leer.stdout.trim(), 'Keine Änderung ergibt keine Prüfstände: ' + leer.stderr);
  mkdirSync(join(root, 'plan'));
  schreib('plan/Notiz.md', '');
  const ordner = test('--betroffen', 'HEAD', '--liste');
  ok(ordner.status === 0 && ordner.stdout.trim() === 'ordner', 'Leser eines Ordners fehlt: ' + ordner.stdout);
  git('add', 'plan/Notiz.md');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Notiz');
  schreib('src/transitiv.js', 'export const neu = 1;');
  const folge = test('--betroffen', 'HEAD', '--liste');
  ok(folge.status === 0 && folge.stdout.trim() === 'folge', 'Zwei dynamische Importe: ' + folge.stdout + folge.stderr);
  schreib('src/transitiv.js', '');
  // Der Import im Prüfstand steht vorerst noch unter dem alten Namen.
  git('mv', 'src/a.js', 'src/abend.js');
  const umbenannt = test('--betroffen', 'HEAD', '--liste');
  ok(umbenannt.status === 0 && umbenannt.stdout.trim().split(/\s+/).join() === 'zleser,akette,dynamisch', 'Umbenennung: ' + umbenannt.stdout);
  git('mv', 'src/abend.js', 'src/a.js');
  schreib('src/grüße.js', 'export const a = 1;');
  const neu = test('--betroffen', 'HEAD', '--liste');
  ok(neu.status === 0 && neu.stdout.trim() === 'umlaut', 'Neue Datei mit Umlaut: ' + neu.stdout);
  git('add', 'src/grüße.js');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Grüße');
  schreib('src/a.js', 'export const a = 2;');
  schreib('tools/neu-test.mjs', '');
  const liste = test('--liste', '--betroffen', 'HEAD');
  const namen = ['zleser', 'akette', 'dynamisch', 'neu'];
  ok(liste.status === 0 && liste.stdout.trim().split(/\s+/).join() === namen.join(), 'Leser, indirekter Import, neue Datei: ' + liste.stdout + liste.stderr);
  const alle = test('--betroffen', 'HEAD');
  ok(alle.status === 0 && [...alle.stdout.matchAll(/✓ (\w+) /g)].map((m) => m[1]).join() === namen.join(), 'Reihenfolge beim Start: ' + alle.stdout + alle.stderr);
  const eins = test('--betroffen', 'HEAD', '--liste', '=akette');
  ok(eins.status === 0 && eins.stdout.trim() === 'akette', 'Zusätzlicher Filter');
  schreib('tools/neu-test.mjs', 'process.exitCode = 1;');
  ok(test('--betroffen', 'HEAD').status === 1, 'Roter Prüfstand muss rot bleiben');
  ok(test('--betroffen', '--liste').status !== 0 && test('--betroffen', 'kein-stand').status !== 0, 'Fehlende oder ungültige Basis');
} finally {
  rmSync(root, { recursive: true, force: true });
}

// Am echten Bestand, auch die Leser über main-source.mjs und die Schleife in fivejobs.
const { abhaengigkeiten } = await import('./lib/betroffen.mjs');
const namen = readdirSync(tools).filter((f) => f.endsWith('-test.mjs')).map((f) => f.slice(0, -9));
const auswahl = abhaengigkeiten(namen);
for (const [datei, erwartet] of [
  ['src/main/kameras.js', ['blick', 'spielspass', 'fernverkehr']],
  ['src/game/game.js', ['fivejobs', 'testfahrt1112']],
]) {
  const { leser, betroffen } = auswahl([datei]);
  for (const n of erwartet) ok(betroffen.has(n), datei + ' erreicht ' + n + ' nicht');
  ok(leser.has(erwartet[0]), datei + ' wird vom Prüfstand ' + erwartet[0] + ' als Text gelesen');
}
// abspannzahlen ermittelt den relativen Pfad inklusive ../ erst beim Durchlaufen
// von src/game. Ein über den Import gefundener Prüfstand allein genügt nicht.
for (const datei of ['src/game/game.js', 'src/game/parts/ziel.js', 'src/game/neu.js']) {
  ok(auswahl([datei]).leser.has('abspannzahlen'), datei + ' fehlt beim Lesen per new URL(f, import.meta.url)');
}
console.log(fails ? fails + ' FEHLER' : 'Auswahl der betroffenen Prüfstände in Ordnung');
process.exit(fails ? 1 : 0);
