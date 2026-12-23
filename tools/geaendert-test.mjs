// Welche Prüfstände rüttelt die CI im Pull Request? `npm run ruettel -- --geaendert` (tools/lib/geaendert.mjs) an einem
// kleinen Repo durchgespielt: auf einem Zweig am eigenen Rechner und im flachen Checkout des Merge-Commits (ci.yml, Job
// „Rüttel-Probe der geänderten Prüfstände“). Eine Auswahl, die etwas übersieht, wäre still: Der Job bliebe grün, und der
// Prüfstand fiele erst in der Nacht nach dem Merge auf (Issue 236).
// Das kleine Repo hat die echten Werkzeuge und die Namen aller echten Prüfstände, ihr Inhalt ist eine Zeile.
// node tools/geaendert-test.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { betroffenePruefstaende, geaenderteDateien } from './lib/geaendert.mjs';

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
  mkdirSync(REPO);
  for (const f of readdirSync(TOOLS).filter((x) => x.endsWith('-test.mjs'))) schreibe(`tools/${f}`, '// still\n');
  for (const f of ['ruettel.mjs', 'pruefstaende.mjs', 'lib/geaendert.mjs', 'lib/ruettel.mjs']) {
    mkdirSync(join(REPO, 'tools', dirname(f)), { recursive: true });
    copyFileSync(join(TOOLS, f), join(REPO, 'tools', f));
  }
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
  // weitere Verschiebungen, solange Zeit ist: Diese Prüfstände sind sofort fertig, also bis K = 40, und wer nur mit der
  // siebten durchfällt, fällt auf. Mit eigenen K läuft genau, was verlangt ist
  const runden = (r) => [...r.stdout.matchAll(/^\| (\d+) \| /gm)].map((m) => +m[1]);
  writeFileSync(join(tief2, 'tools/karte-test.mjs'), "process.exit(process.env.RUETTEL === '7' ? 1 : 0);\n");
  const lang = mitZeit(60, '--geaendert', 'HEAD^1');
  ok(lang.status === 1 && runden(lang).join() === [...Array(40)].map((_, i) => i + 1).join() && /^\| 7 \| karte \|$/m.test(lang.stdout) && /^\| 40 \| alle grün \|$/m.test(lang.stdout),
    `eine Stunde Zeit: Exit ${lang.status}, Verschiebungen [${runden(lang).join(' ')}]`);
  const eigene = mitZeit(60, '--geaendert', 'HEAD^1', '2', '5');
  ok(eigene.status === 0 && runden(eigene).join() === '2,5', `eigene K mit --geaendert: Exit ${eigene.status}, [${runden(eigene).join(' ')}]`);
  // die Zeit gilt: Jede Verschiebung dauert hier mindestens eine Sekunde. Nach dreien passt in 3,9 s keine vierte mehr
  writeFileSync(join(tief2, 'tools/karte-test.mjs'), 'setTimeout(() => {}, 1000);\n');
  const knapp = mitZeit(0.065, '--geaendert', 'HEAD^1');
  ok(knapp.status === 0 && runden(knapp).join() === '1,2,3', `3,9 s Zeit für Verschiebungen zu mindestens 1 s: [${runden(knapp).join(' ')}]`);
  const ohneBasis = ruettel('--geaendert');
  ok(ohneBasis.status === 1 && /braucht einen Stand zum Vergleichen/.test(ohneBasis.stderr), `--geaendert ohne Stand zum Vergleichen: Exit ${ohneBasis.status}`);

  // --- und das echte Repo: Ein Helfer, mit dem viele Prüfstände laufen, betrifft sie alle ------------------------------
  const mitSim = betroffenePruefstaende(['tools/stream-sim.mjs']);
  ok(mitSim.length >= 40 && ['ansagen', 'taktgeber', 'zielwahl'].every((n) => mitSim.includes(n)), `stream-sim.mjs geändert: nur ${mitSim.length} Prüfstände`);
  ok(betroffenePruefstaende(['src/game/game.js', 'README.md']).length === 0, 'eine Datei außerhalb von tools/ betrifft Prüfstände');
} finally {
  rmSync(ORT, { recursive: true, force: true });
}

console.log(`geaendert-test: ${checks - fails}/${checks} Prüfungen bestanden`);
if (fails) process.exit(1);
