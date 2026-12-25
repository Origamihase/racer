// Welche Prüfstände rüttelt die CI im Pull Request? `npm run ruettel -- --geaendert` (tools/lib/geaendert.mjs) an einem
// kleinen Repo durchgespielt: auf einem Zweig am eigenen Rechner und im flachen Checkout des Merge-Commits (ci.yml, Job
// „Rüttel-Probe der geänderten Prüfstände“). Eine Auswahl, die etwas übersieht, wäre still: Der Job bliebe grün, und der
// Prüfstand fiele erst in der Nacht nach dem Merge auf (Issue 236).
// Das kleine Repo hat die echten Werkzeuge und die Namen aller echten Prüfstände, ihr Inhalt ist eine Zeile.
// Dazu, was nach den ganzen Prüfständen kommt: jeder Abschnitt für sich mit immer neuen Verschiebungen (lib/abschnitte.mjs).
// node tools/geaendert-test.mjs
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as espree from 'espree';
import { GENUG, verteile, wiederholer, zerlege } from './lib/abschnitte.mjs';
import { betroffenePruefstaende, geaenderteDateien, geaenderteZeilen } from './lib/geaendert.mjs';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('✗ ' + msg);
}

const TOOLS = dirname(fileURLToPath(import.meta.url));
const ORT = realpathSync(mkdtempSync(join(tmpdir(), 'geaendert-')));
const REPO = join(ORT, 'repo');
// (ohne die Einstellungen des Rechners: kein Unterschreiben, keine Hooks, kein anderer Name für den ersten Zweig)
const UMGEBUNG = {
  ...process.env, GIT_CONFIG_GLOBAL: join(ORT, 'keine'), GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.org', GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.org',
};
// (unter der Rüttel-Probe selbst gestartet: Die kleinen Prüfstände bekommen ihre Verschiebung vom kleinen ruettel.mjs)
delete UMGEBUNG.RUETTEL;
delete UMGEBUNG.NODE_OPTIONS;
delete UMGEBUNG.GITHUB_STEP_SUMMARY;
delete UMGEBUNG.GITHUB_ACTIONS;
function git(...was) {
  const r = spawnSync('git', was, { cwd: REPO, env: UMGEBUNG, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${was.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
}
const schreibe = (datei, text) => {
  mkdirSync(dirname(join(REPO, datei)), { recursive: true });
  writeFileSync(join(REPO, datei), text);
};
const eincheckt = (text) => {
  git('add', '-A');
  git('commit', '-q', '-m', text);
};
const auswahl = (basis, wo = REPO) => betroffenePruefstaende(geaenderteDateien(basis, wo), wo).join(' ');

try {
  mkdirSync(REPO, { recursive: true });
  for (const f of readdirSync(TOOLS).filter((x) => x.endsWith('-test.mjs'))) schreibe(`tools/${f}`, '// still\n');
  for (const f of ['ruettel.mjs', 'pruefstaende.mjs', 'lib/abschnitte.mjs', 'lib/geaendert.mjs', 'lib/ruettel.mjs']) {
    mkdirSync(join(REPO, 'tools', dirname(f)), { recursive: true });
    copyFileSync(join(TOOLS, f), join(REPO, 'tools', f));
  }
  symlinkSync(join(TOOLS, '..', 'node_modules'), join(REPO, 'node_modules')); // (espree, für lib/abschnitte.mjs)
  schreibe('src/spiel.js', 'export const spiel = 1;\n');
  schreibe('tools/lib/helfer.mjs', 'export const helfer = 1;\n');
  schreibe('tools/lib/oben.mjs', "import './tief.mjs';\n");
  schreibe('tools/lib/tief.mjs', 'export const tief = 1;\n');
  schreibe('tools/geld-test.mjs', "import { helfer } from './lib/helfer.mjs';\n");
  schreibe('tools/lava-test.mjs', "const { helfer } = await import('./lib/helfer.mjs');\n");
  schreibe('tools/chat-test.mjs', "import { spiel } from '../src/spiel.js';\nimport './lib/oben.mjs';\n");
  git('init', '-q', '-b', 'main');
  eincheckt('Anfang');

  // --- ein Zweig am eigenen Rechner ----------------------------------------------------------------------------------
  git('checkout', '-q', '-b', 'zweig');
  ok(auswahl('main') === '', `nichts geändert: [${auswahl('main')}]`);
  schreibe('src/spiel.js', 'export const spiel = 2;\n');
  ok(auswahl('main') === '', `nur das Spiel geändert (das rüttelt die Nacht): [${auswahl('main')}]`);
  schreibe('tools/karte-test.mjs', '// anders\n');
  ok(auswahl('main') === 'karte', `ein Prüfstand geändert, noch nicht eingecheckt: [${auswahl('main')}]`);
  eincheckt('karte');
  ok(auswahl('main') === 'karte', `ein Prüfstand geändert und eingecheckt: [${auswahl('main')}]`);
  // … und welche Zeilen darin: geändert, dazugekommen, weggefallen (dann die davor), auch noch nicht eingecheckt
  const zeilen = (...z) => `${z.join('\n')}\n`;
  schreibe('tools/strecke-test.mjs', zeilen('// 1', '// 2', '// 3', '// 4', '// 5', '// 6', '// 7', '// 8'));
  eincheckt('eine Strecke');
  git('branch', '-f', 'vorher');
  schreibe('tools/strecke-test.mjs', zeilen('// 1', '// zwei', '// 3', '// neu', '// neu', '// 4', '// 5', '// 7', '// 8'));
  const wo = () => ['strecke', 'karte'].map((n) => geaenderteZeilen('vorher', `tools/${n}-test.mjs`, REPO).join(' ')).join(' | ');
  ok(wo() === '2,2 4,5 7,7 | ', `geänderte Zeilen: ${wo()}`);
  git('checkout', '-q', '--', 'tools/strecke-test.mjs');
  git('rm', '-q', 'tools/strecke-test.mjs');
  eincheckt('und wieder weg');
  schreibe('tools/ganzneu-test.mjs', '// neu\n');
  ok(auswahl('main') === 'ganzneu karte', `ein neuer Prüfstand, den git noch nicht kennt: [${auswahl('main')}]`);
  eincheckt('neu');
  schreibe('tools/lib/helfer.mjs', 'export const helfer = 2;\n');
  ok(auswahl('main') === 'ganzneu geld karte lava', `ein Helfer geändert, eingebunden mit import und mit import(): [${auswahl('main')}]`);
  git('checkout', '-q', '--', 'tools/lib/helfer.mjs');
  schreibe('tools/lib/tief.mjs', 'export const tief = 2;\n');
  ok(auswahl('main') === 'chat ganzneu karte', `ein Helfer eines Helfers geändert: [${auswahl('main')}]`);
  git('checkout', '-q', '--', 'tools/lib/tief.mjs');
  rmSync(join(REPO, 'tools/musik-test.mjs'));
  renameSync(join(REPO, 'tools/ganzneu-test.mjs'), join(REPO, 'tools/umbenannt-test.mjs'));
  eincheckt('gelöscht und umbenannt');
  ok(auswahl('main') === 'karte umbenannt', `einer gelöscht, einer umbenannt: [${auswahl('main')}]`);
  // main geht weiter: Was dort dazukommt, ist keine Änderung dieses Zweigs
  git('checkout', '-q', 'main');
  schreibe('tools/geld-test.mjs', '// auf main geändert\n');
  eincheckt('main geht weiter');
  git('checkout', '-q', 'zweig');
  ok(auswahl('main') === 'karte umbenannt', `main ist weiter als der Abzweig: [${auswahl('main')}]`);

  // --- der flache Checkout des Merge-Commits in der CI ---------------------------------------------------------------
  git('checkout', '-q', '-b', 'merge', 'main');
  git('merge', '-q', '--no-ff', '-m', 'Merge zweig in main', 'zweig');
  const flach = (tiefe) => {
    const wo = join(ORT, `flach${tiefe}`);
    const r = spawnSync('git', ['clone', '-q', '--depth', String(tiefe), '--branch', 'merge', pathToFileURL(REPO).href, wo], { env: UMGEBUNG, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git clone --depth ${tiefe}: ${r.stderr}`);
    return wo;
  };
  const tief2 = flach(2);
  ok(auswahl('HEAD^1', tief2) === 'karte umbenannt', `Merge-Commit mit fetch-depth: 2, verglichen mit HEAD^1: [${auswahl('HEAD^1', tief2)}]`);
  // (ohne die Eltern bricht der Vergleich ab, statt „nichts geändert“ zu melden)
  const ohneEltern = spawnSync(process.execPath, ['tools/ruettel.mjs', '--geaendert', 'HEAD^1'], { cwd: flach(1), env: UMGEBUNG, encoding: 'utf8' });
  ok(ohneEltern.status !== 0 && !/nichts zu rütteln/.test(ohneEltern.stdout), `Merge-Commit ohne seine Eltern: Exit ${ohneEltern.status}, ${ohneEltern.stdout.trim()}`);

  // --- ruettel.mjs selbst: genau diese Prüfstände, jeder mit jeder Verschiebung ---------------------------------------
  const mitZeit = (minuten, ...was) => spawnSync(process.execPath, ['tools/ruettel.mjs', ...was], { cwd: tief2, env: { ...UMGEBUNG, RUETTEL_MINUTEN: String(minuten) }, encoding: 'utf8' });
  const ruettel = (...was) => mitZeit(0, ...was);
  const gruen = ruettel('--geaendert', 'HEAD^1');
  const gelaufen = [...gruen.stdout.matchAll(/^✓ ([\w-]+) \(/gm)].map((m) => m[1]);
  ok(gruen.status === 0 && gelaufen.length === 6 && gelaufen.every((n) => ['karte', 'umbenannt'].includes(n)),
    `--geaendert: Exit ${gruen.status}, gelaufen sind [${gelaufen.join(' ')}] – erwartet karte und umbenannt je dreimal, nicht auch flusskarte und reisekarte`);
  writeFileSync(join(tief2, 'tools/karte-test.mjs'), "process.exit(process.env.RUETTEL === '3' ? 1 : 0);\n");
  const rot = ruettel('--geaendert', 'HEAD^1', '1', '3');
  ok(rot.status === 1 && /^\| 1 \| alle grün \|$/m.test(rot.stdout) && /^\| 3 \| karte \|$/m.test(rot.stdout), `ein Prüfstand, der nur mit Verschiebung 3 durchfällt: Exit ${rot.status}, ${rot.stdout.slice(-200)}`);
  // … auch einer, der dabei sehr viel schreibt: Alles kommt an, und am Ende steht sein Name (Codex, 23.12.2026)
  writeFileSync(join(tief2, 'tools/karte-test.mjs'), "for (let i = 0; i < 8000; i++) console.log('FEHLER: Zeile ' + i + ' ' + '-'.repeat(60));\nprocess.exitCode = 1;\n");
  const laut = ruettel('1', '=karte');
  ok(laut.status === 1 && /^\| 1 \| karte \|$/m.test(laut.stdout) && laut.stdout.match(/^FEHLER: Zeile \d+ -{60}$/gm)?.length === 8000, `ein Prüfstand, der 8.000 Zeilen schreibt: Exit ${laut.status}, ${laut.stdout.match(/^FEHLER/gm)?.length} Zeilen, ${laut.stdout.trim().slice(-120)}`);
  writeFileSync(join(tief2, 'tools/karte-test.mjs'), "process.exit(process.env.RUETTEL === '3' ? 1 : 0);\n");
  // eigene K: genau die, auch mit viel Zeit danach
  const runden = (r) => [...r.stdout.matchAll(/^\| (\d+) \| /gm)].map((m) => +m[1]);
  const eigene = mitZeit(60, '--geaendert', 'HEAD^1', '2', '5');
  ok(eigene.status === 0 && runden(eigene).join() === '2,5' && !/Abschnitt für Abschnitt/.test(eigene.stdout), `eigene K mit --geaendert: Exit ${eigene.status}, [${runden(eigene).join(' ')}]`);

  // --- danach jeder Abschnitt für sich --------------------------------------------------------------------------------
  // Der Würfel des kleinen Prüfstands zählt nur: Sein erster Wurf ist die Verschiebung selbst. So hat ein Abschnitt genau
  // dann Pech, wenn er soll
  const WUERFEL = `const wuerfel = () => {
  let i = 0;
  Math.random = () => i++;
};
`;
  const KOPF = `let fails = 0;
const ok = (gut, was) => {
  if (!gut) console.log('FEHLER: ' + was, ++fails);
};
${WUERFEL}`;
  const FUSS = 'console.log(fails);\nprocess.exit(fails ? 1 : 0);\n';
  const klein = (text, kopf = KOPF, fuss = FUSS) => writeFileSync(join(tief2, 'tools/karte-test.mjs'), kopf + text + fuss);
  // (jeder Abschnitt läuft hier höchstens fünfmal statt 300-mal, mit 4 bis 8, danach der ganze Prüfstand mit 9 bis 13)
  UMGEBUNG.RUETTEL_HOECHSTENS = '5';
  const abschnitt = (r) => /^[·!] karte: (.*)$/m.exec(r.stdout)?.[1] ?? '(nichts)';
  // rot nur mit der Verschiebung 7: Die drei ganzen Läufe sehen es nicht, die Wiederholung schon. Nachgeprüft wird mit
  // dem ganzen Prüfstand, und seine Meldung steht im Protokoll
  klein(`{
  wuerfel();
  ok(Math.random() !== 7, 'Pech');
}
`);
  const pech = mitZeit(60, '--geaendert', 'HEAD^1');
  ok(pech.status === 1 && runden(pech).join() === '1,2,3,7' && /^\| 7 \| karte \|$/m.test(pech.stdout) && /^✗ karte /m.test(pech.stdout) && /karte, Zeile 9 bis 12, Verschiebung 7: FEHLER: Pech/.test(pech.stdout),
    `ein Abschnitt, der nur mit 7 durchfällt: Exit ${pech.status}, [${runden(pech).join(' ')}], ${abschnitt(pech)}`);
  // ein Abschnitt, der kein zweites Mal verträgt: im ganzen Prüfstand mit derselben Verschiebung grün, zählt nicht
  klein(`let mal = 0;
{
  mal++;
  ok(mal === 1, 'zum zweiten Mal');
}
`);
  const nochmal = mitZeit(60, '--geaendert', 'HEAD^1');
  ok(nochmal.status === 0 && /karte, Zeile 10 bis 13: nur in der Wiederholung rot, im ganzen Prüfstand mit 5 und 6 grün, zählt nicht/.test(nochmal.stdout) && /Zeile 10 4×/.test(abschnitt(nochmal)),
    `ein Abschnitt, der kein zweites Mal verträgt: Exit ${nochmal.status}, ${abschnitt(nochmal)}`);
  // was ein Abschnitt ist: eine Schleife, eine Klammer und jede Klammer in einer Klammer, die sonst nichts tut (stellt sie
  // etwas ein, gehört alles darin zusammen); auch, wenn eine Funktion prüft, die ok ruft. Nicht: was außerhalb steht, und
  // eine Klammer ohne Prüfung. Ein Kind, das der Prüfstand selbst startet, läuft ganz gewöhnlich
  klein(`const { spawnSync } = await import('node:child_process');
const pruefe = (x) => ok(x >= 0, 'x');
for (const x of [1, 2]) pruefe(x);
{
  const drin = 1;
  {
    ok(drin === 1, 'erste');
  }
  {
    ok(drin === 1, 'zweite');
    console.log('✗ nur eine Zeile, kein Fehler');
  }
}
{
  globalThis.nichts = 1;
}
{
  globalThis.uhr = 0;
  {
    ok(++globalThis.uhr === 1, 'die Uhr');
  }
  {
    ok(++globalThis.uhr === 2, 'die Uhr');
  }
}
ok(true, 'außerhalb');
let kinder = 0;
if (process.argv[2] !== 'kind' && kinder++ < 2) {
  const kind = spawnSync(process.execPath, [process.argv[1], 'kind'], { encoding: 'utf8' });
  ok(kind.stdout.endsWith('0\\n'), 'Kind: ' + kind.stdout + kind.stderr);
}
`);
  const teile = mitZeit(60, '--geaendert', 'HEAD^1');
  ok(teile.status === 0 && [...abschnitt(teile).matchAll(/Zeile (\d+) (\d+)×/g)].map((m) => m[1]).join() === '11,14,17,25,36' && /Zeile 11 5×\*.*, im Ganzen 5×$/.test(abschnitt(teile)), `die Abschnitte: Exit ${teile.status}, ${abschnitt(teile)}`);
  // Rot ist, was der Prüfstand selbst als Fehler zählt, auch wenn er dabei nichts schreibt: in einer Liste, die am Ende
  // process.exit oder assert liest (stadttiefe, fassaden). Oder was außerhalb der Abschnitte durchfällt. Und wer keine
  // Abschnitte hat oder dort kaum etwas tut, läuft ganz (citykit-orte1)
  const LISTE = `const fehler = [];\n${WUERFEL}`;
  const FAELLE = [
    ['still in einer Liste', 7, `for (const x of [1]) {\n  wuerfel();\n  if (Math.random() === 7) fehler.push('still' + x);\n}\n`, LISTE, 'if (fehler.length) process.exit(1);\n', /karte, Zeile 6 bis 9, Verschiebung 7: still1/],
    ['still, assert am Ende', 7, `for (const x of [1]) {\n  wuerfel();\n  if (Math.random() === 7) fehler.push('Riss' + x);\n}\n`, `import assert from 'node:assert/strict';\n${LISTE}`, 'assert.equal(fehler.length, 0);\n', /karte, Zeile 7 bis 10, Verschiebung 7: Riss1/],
    ['Ausnahme', 7, `{\n  wuerfel();\n  assert.ok(Math.random() !== 7, 'geworfen');\n}\n`, `import assert from 'node:assert/strict';\n${WUERFEL}`, '', /karte, Zeile 6 bis 9, Verschiebung 7: .*geworfen/],
    ['außerhalb der Abschnitte', 4, `{\n  for (let bis = performance.now() + 100; performance.now() < bis; );\n  ok(true, 'drin');\n}\nwuerfel();\nok(Math.random() !== 4, 'draußen');\n`, KOPF, FUSS, /karte, im Ganzen, Verschiebung 4: außerhalb der Abschnitte/],
    // (er kommt gar nicht bis zum Ende: eine Ausnahme neben den Abschnitten, ein process.exit mitten in einem)
    ['Ausnahme neben den Abschnitten', 4, `{\n  assert.ok(true, 'drin');\n}\nwuerfel();\nassert.notEqual(Math.random(), 4, 'draußen');\n`, `import assert from 'node:assert/strict';\n${WUERFEL}`, '', /karte, im Ganzen, Verschiebung 4: bricht ab \(Exit 1\)/],
    ['Abbruch mitten im Abschnitt', 7, `{\n  wuerfel();\n  ok(true, 'drin');\n  if (Math.random() === 7) process.exit(3);\n}\n`, KOPF, FUSS, /karte, Zeile 9 bis 13, Verschiebung 7: bricht ab \(Exit 3\)/],
    ['kein Abschnitt', 11, `wuerfel();\nok(Math.random() !== 11, 'draußen');\n`, KOPF, FUSS, /^· karte: im Ganzen 3×, rot im Ganzen mit 11$/m],
    // (er holt nur einen anderen, und der beendet den Lauf: Das ist kein Fund, Verschiebung 4 war grün)
    ['nur ein Teil eines anderen', 10, "await import('./karte-teile.mjs');\n", '', '', /^· karte: im Ganzen 2×, rot im Ganzen mit 10$/m],
    ['kaum etwas in Abschnitten', 11, `{\n  ok(true, 'drin');\n}\nfor (let bis = performance.now() + 100; performance.now() < bis; );\nwuerfel();\nok(Math.random() !== 11, 'draußen');\n`, KOPF, FUSS, /^· karte: Zeile 9 5×\*, im Ganzen 3×, rot im Ganzen mit 11$/m],
  ];
  writeFileSync(join(tief2, 'tools/karte-teile.mjs'), "process.exit(process.env.RUETTEL === '10' ? 1 : 0);\n");
  for (const [name, k, text, kopf, fuss, meldung] of FAELLE) {
    klein(text, kopf, fuss);
    const r = mitZeit(60, '--geaendert', 'HEAD^1');
    ok(r.status === 1 && runden(r).join() === `1,2,3,${k}` && meldung.test(r.stdout), `${name}: Exit ${r.status}, [${runden(r).join(' ')}], ${abschnitt(r)}, ${r.stdout.slice(-400)}`);
  }
  // die Zeit: Ein Viertel davon braucht der Abschnitt, also bekommt er ein Viertel zum Wiederholen (rund 5 Läufe zu 50 ms
  // von einer Sekunde, nicht 20), der Rest bleibt für ganze Läufe. Auch wenn der Prüfstand die Uhr stellt
  klein(`const warte = (ms) => { for (const bis = Date.now() + ms; Date.now() < bis; ); };
performance.now = () => 5;
warte(150);
{
  warte(50);
  ok(true, 'drin');
}
`);
  const einzeln = (sekunden) => ({ ...UMGEBUNG, RUETTEL_HOECHSTENS: '300', RUETTEL: '4', RUETTEL_ABSCHNITTE: String(sekunden), NODE_OPTIONS: `--import=${pathToFileURL(join(tief2, 'tools/lib/abschnitte.mjs')).href}` });
  const viertel = spawnSync(process.execPath, ['tools/karte-test.mjs'], { cwd: tief2, encoding: 'utf8', env: einzeln(1) });
  const oft = +(/^fertig \[\[12,(\d+),0\]\]$/m.exec(viertel.stdout)?.[1] ?? 0);
  ok(oft >= 3 && oft <= 10, `ein Viertel der Zeit für den Abschnitt: ${oft} Läufe, ${viertel.stdout}${viertel.stderr}`);
  // jede Zeile kommt an, auch wenn eine Sekunde lang keiner liest: Zwei Abschnitte mit je 300 schnellen Läufen schreiben
  // mehr, als in das Rohr passt, und ohne zu warten endete der Prüfstand, bevor es wieder leer ist (Codex, 23.12.2026)
  klein("{\n  ok(true, 'erste');\n}\n{\n  ok(true, 'zweite');\n}\n");
  // Hier zählt die Menge der Ausgabe. Bei einer Pause außerhalb der beiden kurzen Abschnitte schrumpfte ihr Anteil
  // an der Laufzeit so weit, dass die Frist mitten im Schreiben ablief. Je 300 Läufe, die Frist nur für das Kind.
  const schnell = spawn(process.execPath, ['tools/karte-test.mjs'], { cwd: tief2, env: einzeln(Infinity), timeout: 30_000, stdio: ['ignore', 'pipe', 'inherit'] });
  let kam = '';
  schnell.stdout.on('data', (d) => (kam += d));
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
  await once(schnell, 'close');
  const orte = kam.match(/^jetzt .+}$/gm)?.length; // (je Lauf zwei: wo er ist und dass er vorbei ist)
  ok(orte === 1200 && kam.endsWith('\nfertig [[9,300,0],[12,300,0]]\n'), `600 schnelle Läufe, eine Sekunde liest keiner: ${orte} Zeilen „jetzt“, zuletzt ${kam.trim().split('\n').at(-1)}`);
  // ein Prüfstand, der festhält, was er bei jedem Lauf baut: Bevor der Speicher voll ist, ist Schluss, und das Ergebnis
  // kommt an (sparsam räumte in der CI nur noch auf und kam nicht zum Ende, 23.12.2026)
  klein("const halde = [];\n{\n  halde.push(Array.from({ length: 5e5 }, (_, i) => i + 0.5));\n  ok(true, 'drin');\n}\n");
  const eng = einzeln(60);
  // (der Platz für junge Objekte zählt zur Grenze mit, bei Node 24 sind das 192 MB: Neben 200 MB läge sie sonst über dem,
  // was hineinpasst; gefunden von Codex)
  const speicher = spawnSync(process.execPath, ['--max-old-space-size=200', '--max-semi-space-size=8', 'tools/karte-test.mjs'], { cwd: tief2, encoding: 'utf8', env: eng });
  const satt = +(/^fertig \[\[10,(\d+),0\]\]$/m.exec(speicher.stdout)?.[1] ?? 0);
  ok(speicher.status === 0 && satt >= 5 && satt < 300, `ein Prüfstand, der den Speicher füllt: Exit ${speicher.status ?? speicher.signal}, ${satt} Läufe, zuletzt ${speicher.stdout.trim().split('\n').at(-1)}`);
  // und ohne Zeit bleibt es bei den ganzen Prüfständen
  ok(runden(gruen).join() === '1,2,3' && !/Abschnitt für Abschnitt/.test(gruen.stdout), `keine Zeit für Abschnitte: [${runden(gruen).join(' ')}]`);

  const ohneBasis = ruettel('--geaendert');
  ok(ohneBasis.status === 1 && /braucht einen Stand zum Vergleichen/.test(ohneBasis.stderr), `--geaendert ohne Stand zum Vergleichen: Exit ${ohneBasis.status}`);

  // --- und das echte Repo: Ein Helfer, mit dem viele Prüfstände laufen, betrifft sie alle ------------------------------
  const mitSim = betroffenePruefstaende(['tools/stream-sim.mjs']);
  ok(mitSim.length >= 40 && ['ansagen', 'taktgeber', 'zielwahl'].every((n) => mitSim.includes(n)), `stream-sim.mjs geändert: nur ${mitSim.length} Prüfstände`);
  ok(betroffenePruefstaende(['src/game/game.js', 'README.md']).length === 0, 'eine Datei außerhalb von tools/ betrifft Prüfstände');
  // Die Zeit, mit einer gestellten Uhr: Ein Abschnitt von 1 s und einer von 10 s haben am Ende gleich viel davon, und was
  // nicht mehr hineinpasst, beginnt nicht mehr. Nach drei roten Läufen ist ein Abschnitt fertig
  {
    let t = 0;
    const rot = [];
    let fails = 0;
    const wo = [];
    const w = wiederholer(4, (r) => rot.push(r), { uhr: () => t, zaehler: () => [() => fails], jetzt: (r) => wo.push(`${r.von}/${r.k}`) });
    const gesehen = [];
    await w.abschnitt(1, 2, () => { t += 1000; });
    await w.abschnitt(3, 4, () => { t += 10_000; gesehen.push(globalThis.__RUETTEL); });
    await w.abschnitt(5, 6, () => { t += 100; fails++; console.log('✗ immer'); });
    ok(wo.join(' ') === '1/4 0/4 3/4 0/4 5/4 0/4', `wo er gerade ist: ${wo.join(' ')}`);
    const vor = t;
    const alle = await w.wiederholen(60);
    ok(t - vor <= 60_000 && t - vor > 50_000 && alle[0].laeufe >= 20 && alle[1].laeufe >= 3, `60 s für 1 s und 10 s: ${alle.map((a) => a.laeufe).join(' und ')} Läufe in ${(t - vor) / 1000} s`);
    ok(gesehen.join() === gesehen.map((_, i) => 4 + i).join(), `jeder Lauf mit seiner eigenen Verschiebung: ${gesehen}`);
    // (nur ein Abschnitt, nach einem Umbau etwa: RUETTEL_ZEILE)
    const liefen = [];
    const allein = wiederholer(4, () => {}, { uhr: () => t, nur: 3 });
    for (const von of [1, 3, 5]) await allein.abschnitt(von, von + 1, () => { t += 1000; liefen.push(von); });
    const [einer, ...andere] = await allein.wiederholen(5);
    ok(liefen.join() === '3,3,3,3,3,3' && einer.von === 3 && !andere.length, `nur der Abschnitt ab Zeile 3: ${liefen}`);
    // … dann zählt nicht, was außerhalb durchfällt: Ihm fehlt, was die übrigen Abschnitte gebaut hätten
    const draussen = (nur) => {
      const gemeldet = [];
      wiederholer(4, (r) => gemeldet.push(r.was), { uhr: () => t, nur, zaehler: () => [() => 1] }).ausserhalb();
      return gemeldet.join();
    };
    ok(draussen(0) === 'außerhalb der Abschnitte' && draussen(3) === '', `außerhalb: alle „${draussen(0)}“, nur einer „${draussen(3)}“`);
    // (was der Zweig ändert, bekommt zehnmal so viel Zeit: In seinen Zeilen 13 bis 15 endet der zweite Abschnitt und beginnt
    // der dritte)
    const mehr = wiederholer(4, () => {}, { uhr: () => t, geaendert: [[2, 2], [13, 15]] });
    for (const von of [4, 9, 14]) await mehr.abschnitt(von, von + 4, () => { t += 1000; });
    const oft = (await mehr.wiederholen(120)).map((a) => a.laeufe);
    ok(oft[0] >= 5 && oft[0] <= 7 && oft[1] >= 55 && oft[2] >= 55, `geänderte Abschnitte zuerst: ${oft.join(', ')} Läufe`);
    ok(alle[2].laeufe === GENUG && rot.map((r) => r.k).join() === '4,5,6' && rot[0].was === '✗ immer', `immer rot: ${JSON.stringify(rot)}`);
  }
  // … auf die Prüfstände verteilt: gleich viel für jeden, nie mehr als übrig ist; wird es knapp, fallen die langen weg
  const zeit = (rest, ...sek) => { const v = verteile(rest, 4, new Map(sek.map((s, i) => ['abcdefgh'[i], s]))); return `${v.namen.join('')} ${v.sekunden}`; };
  ok(zeit(600, 60) === 'a 540' && zeit(600, 10, 20, 30, 40) === 'abcd 560' && zeit(600, 60, 60, 60, 60, 60, 60, 60, 60) === 'abcdefgh 240'
    && zeit(100, 300, 5, 80) === 'bc 20' && zeit(5, 1) === ' 0' && zeit(-3, 1) === ' 0', `verteilt: ${zeit(600, 60)} · ${zeit(600, 10, 20, 30, 40)} · ${zeit(600, 60, 60, 60, 60, 60, 60, 60, 60)} · ${zeit(100, 300, 5, 80)} · ${zeit(5, 1)} · ${zeit(-3, 1)}`);
  // … was die Fehler zählt: was am Ende das Urteil fällt, aber nicht, was dort nur die Fälle zählt
  const urteil = (ende) => zerlege(`let fails = 0;\nlet faelle = 0;\nconst fehler = [];\n${ende}\n`).zaehler.join();
  ok(urteil('process.exit(fails ? 1 : 0);') === 'fails' && urteil('if (fehler.length || faelle < 50) process.exit(1);') === 'fehler' && urteil('process.exitCode = fails || fehler.length ? 1 : 0;') === 'fails,fehler'
    && urteil('assert.equal(fehler.length, 0, fehler.join());') === 'fehler' && urteil('console.log(fails);') === '', `was die Fehler zählt: ${urteil('process.exit(fails ? 1 : 0);')} · ${urteil('if (fehler.length || faelle < 50) process.exit(1);')}`);
  // … und jeder echte Prüfstand lässt sich zerlegen, ohne dass sich eine Zeile verschiebt. Sonst liefe er hier still nie
  // (und jeder zählt seine Fehler so, dass die Suche es sieht; citykit-orte1 bis 4 laden nur citykit und laufen ganz)
  let abschnitte = 0;
  for (const f of readdirSync(TOOLS).filter((x) => x.endsWith('-test.mjs'))) {
    const quelle = readFileSync(join(TOOLS, f), 'utf8');
    try {
      const { text, zahl, zaehler } = zerlege(quelle);
      espree.parse(text, { ecmaVersion: 'latest', sourceType: 'module' });
      abschnitte += zahl;
      ok(zaehler.length || /\bassert[.(]/.test(quelle) || /^await import\('\.\/[\w-]+-test\.mjs'\);$/m.test(quelle),
        `${f}: Womit zählt er seine Fehler? Die Suche nach Glück in seinen Abschnitten sähe sie nicht (process.exit(fails ? 1 : 0), lib/abschnitte.mjs)`);
      const zeilen = quelle.split('\n').length;
      ok(text.split('\n').length === zeilen + 2, `${f}: ${text.split('\n').length} Zeilen statt ${zeilen + 2}`);
    } catch (e) {
      ok(false, `${f} lässt sich nicht zerlegen: ${e.message}`);
    }
  }
  ok(abschnitte > 1000, `nur ${abschnitte} Abschnitte in allen Prüfständen`);
} finally {
  rmSync(ORT, { recursive: true, force: true });
}

console.log(`geaendert-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
