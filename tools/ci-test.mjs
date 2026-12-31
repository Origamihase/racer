// Wächter der Schritte in den Workflows (.github/workflows/*.yml), entstanden aus Code-Audit 8 (16.12.2026, Befund T2):
// Zwei Prüfschritte (Pedal-Probe im Job Dauerfahrt, Flimmern in der Szenen-Probe) liefen mit `if: always()`, damit sie
// auch nach einem roten Schritt davor laufen. always() ist aber auch nach einem Abbruch wahr: Nach einem neuen Push auf
// den Pull Request (cancel-in-progress) und nach dem Überschreiten der Zeitgrenze des Jobs liefen sie zu Ende, und der
// nächste Lauf derselben Gruppe wartete (Lauf 49385287939: 3 min 40 s; Lauf 49428242191: 3 min 47 s über die Grenze).
// Geprüft für jeden Schritt jedes Workflows:
// - `always()` nur zum Hochladen von Artefakten (Sekunden, und nach einem Fehler nützlich); jeder andere Schritt, der auch
//   nach einem roten Schritt laufen soll, nimmt `!cancelled()`;
// - ein Prüfschritt (`npm run …`), der auch nach einem roten Schritt läuft, hat eine eigene Zeitgrenze (timeout-minutes),
//   damit er nicht die ganze Zeit des Jobs aufbraucht.
// Dazu, was eine rote Prüfung grün meldet oder Pages trotz roter Prüfung veröffentlicht (Code-Audit 9, Befund WT3,
// 16.12.2026: der Wächter las nur die Bedingungen der Schritte, sechs solche Änderungen an ci.yml ließ er durch):
// - `continue-on-error` an keinem Schritt und keinem Job, außer den Ausnahmen mit Grund (WEITER);
// - eine Zeile, die prüft (npm test, npm run, npm ci, node tools/…, node build.mjs, npx), endet nicht mit `|| true` oder
//   etwas anderem, das den Fehler schluckt, und kein `set +e` im selben Block;
// - geht eine Zeile, die prüft, in eine Pipe (`| tee …`), steht im selben Block vorher `set -o pipefail` (ohne `shell:`
//   läuft ein Schritt mit `bash -e`, ohne pipefail: Der Exit-Code ist der von tee);
// - Pages hängt an jedem Job von ci.yml außer den freiwilligen (FREIWILLIG), und kein Job hat `always()`, `failure()`
//   oder `cancelled()` in seiner Bedingung, außer den Ausnahmen mit Grund (NACH_ROT);
// - ein Vergleichsstand (git fetch) ist ein fester Commit, kein Zweig: Der Bilderbogen holte main mit github.base_ref,
//   bei „Re-run“ Stunden später also ein anderes main als die Basis des geprüften Merge-Commits (Befund WT6).
// - (Code-Audit 11, Befund D6) Schreibrechte des Tokens nur auf Ebene eines Jobs, nie für den ganzen Workflow, und ein
//   Job mit Schreibrecht führt keinen fremden Code aus (npm ci, npm run, node tools/…): Die Rüttel-Probe gab allen Jobs
//   `issues: write`, auch dem, der `npm ci` und alle Prüfstände laufen lässt.
// - (Befund D4) Pages vergleicht vor der Veröffentlichung GITHUB_SHA mit dem Kopf von main.
// - (Befund D7) Die Versionsmarke läuft in jedem Lauf, auch im Pull Request, und ihr Schritt setzt auf einer Kopie von
//   docs/index.html beide Marken (game.js?v=, style.css?v=): Ein Pull Request, der die Ladezeile anders schrieb, war grün,
//   und erst main wurde rot.
// - (22.12.2026) Jeder Job, der alle Prüfstände laufen lässt, hat so viele Minuten wie JOBZEIT in tools/pruefstaende.mjs, die
//   Rüttel-Probe so viele wie NACHTZEIT dort: Danach rechnet der Lauf, ob er sich der Zeitgrenze nähert (ein Lauf war
//   nach 29:58 von 30 Minuten fertig).
// - (22.12.2026, Issue 236) Ein Job rüttelt in jedem Pull Request die Prüfstände, die er ändert, und vergleicht dafür mit dem
//   ersten Elternteil des Merge-Commits; den kennt nur ein Checkout mit fetch-depth: 2. Welche Prüfstände das sind, prüft
//   tools/geaendert-test.mjs.
// - (Befund D3) Ein Schritt in einem Job, an dem Pages hängt, vergleicht in jedem Pull Request den Branch-Schutz von main
//   mit `needs` von Pages (tools/pflicht-checks.mjs); seine Rechnung wird hier offline geprüft.
// - (31.12.2026) Vor dem Laden der Browser samt Systempaketen ist die Paketquelle von Microsoft weggenommen.
// Jede Regel hat am Ende eine Gegenprobe: dieselbe Änderung am echten ci.yml im Speicher muss anschlagen.
// node tools/ci-test.mjs
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fehlendePflicht, jobsVon } from './pflicht-checks.mjs';
import { uebernehmen, TEILE } from './vorgeprueft.mjs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (cond) return;
  fails++;
  console.error('✗ ' + msg);
}

const TOOLS_DIR = dirname(fileURLToPath(import.meta.url));
const ORDNER = join(TOOLS_DIR, '..', '.github', 'workflows');

// continue-on-error mit Grund: [Datei, Job, id oder Name des Schritts (null: der Job selbst), Grund]
const WEITER = [
  ['ci.yml', 'vorab', 'eltern', 'ohne beide Eltern kein Vergleich, dann laufen alle Prüfungen mit ihrem eigenen Checkout'],
  ['ci.yml', 'pages', 'deploy', 'erster Versuch der Veröffentlichung; schlägt er fehl, folgt nach einer Minute ein zweiter ohne continue-on-error, der den Job rot macht (Code-Audit 6, Befund 8)'],
];
// Jobs mit always()/failure()/cancelled() in der Bedingung: [Datei, Job, Grund]
const PROBEN = ['browser', 'dauerfahrt', 'klick', 'welt', 'szenen'];
const VOLL = "needs.vorab.result != 'success' || needs.vorab.outputs.geprueft != 'ja'";
const GRUPPEN = ['eins', 'zwei', 'drei'];
const BAU = [...GRUPPEN, 'facecam'];
const RUNDEN = ['aktuell', 'basis'];
const SZENEN = ['buehnen', 'besuche1', 'besuche2'];
const BEREIT = 'github.event.pull_request.draft != true';
const GEMEINSAM = "github.event_name == 'pull_request' && " + BEREIT + " && (startsWith(github.head_ref, 'codex/lauf-') || startsWith(github.head_ref, 'claude/lauf-') || startsWith(github.event.pull_request.title, 'Lauf '))";
const NACH_VORAB = {
  pruefen: '${{ !cancelled() && ' + BEREIT + ' }}',
  ...Object.fromEntries([...PROBEN, 'safari', ...BAU, ...SZENEN, 'aktuell'].map((name) => [name, '${{ !cancelled() && (' + VOLL + ') && ' + BEREIT + ' }}'])),
  pages: "github.event_name != 'pull_request' && github.ref == 'refs/heads/main' && !cancelled() && needs.pruefen.result == 'success'"
    + PROBEN.map((n) => ' && needs.' + n + '.result == needs.pruefen.outputs.proben').join(''),
};
const NACH_ROT = [
  ['ruettel.yml', 'melden', 'meldet das Ergebnis der Nacht im Issue, gerade wenn die Prüfstände rot waren; prüft selbst nichts'],
  ['dauertest.yml', 'melden', 'meldet das Ergebnis der Nacht im Issue, gerade wenn ein Spieler etwas fand; prüft selbst nichts'],
];
// Jobs von ci.yml, an denen Pages nicht hängt: [Job, Grund]
const FREIWILLIG = [
  ['vorab', 'entscheidet nur über eine Wiederholung der Proben, der Build hängt davon ab'],
  ['safari', 'Safari-Probe, kein Pflicht-Check, bis sie eine Weile verlässlich grün war (Kopf von ci.yml)'],
  ['ruetteln', 'Rüttel-Probe der geänderten Prüfstände: läuft nur in Pull Requests, also nie, wenn Pages veröffentlicht'],
];
// Minuten, mit denen `npm test` und `npm run ruettel` rechnen (aus dem Quelltext: Die Datei startet beim Import alle
// Prüfstände)
const LAUF = readFileSync(join(TOOLS_DIR, 'pruefstaende.mjs'), 'utf8');
const minutenIn = (name) => Number(new RegExp(`^const ${name} = (\\d+);`, 'm').exec(LAUF)?.[1]);
const ZEITEN = [[/^npm test\b/m, 'JOBZEIT', minutenIn('JOBZEIT')], [/^npm run ruettel\b/m, 'NACHTZEIT', minutenIn('NACHTZEIT')]];
// eine Zeile, die prüft oder baut, was geprüft wird
const PRUEFT = /\b(npm\s+(test|run|ci)\b|npx\s|node\s+(tools\/|build\.mjs))/;

/**
 * Jobs und Schritte eines Workflows (nach der Einrückung, wie die Workflows hier geschrieben sind: Jobs mit 2, ihre
 * Schlüssel mit 4, Schritte mit 6 Leerzeichen und „- “, deren Schlüssel mit 8): [{ name, if, needs, weiter, grenze, steps:
 * [{ job, name, id, if, uses, mit, run, shell, timeout, weiter }] }].
 */
function lesen(text) {
  const jobs = [];
  let job = null;
  let inJobs = false;
  let inSteps = false;
  let inNeeds = false;
  let inRechte = false;
  let cur = null;
  let runBlock = false;
  let mitBlock = false;
  // Mehrzeilige Bedingung von Pages, bis zur nächsten Eigenschaft des Jobs.
  const einzeilig = text.replace(/^    if: >-((?:\n      .+)+)/gm, (_, wert) => '    if: ' + wert.trim().replace(/\n +/g, ' '));
  for (const zeile of einzeilig.split('\n')) {
    if (/^\s*#/.test(zeile) || !zeile.trim()) continue;
    const ein = zeile.search(/\S/);
    if (ein === 0) {
      inJobs = /^jobs:\s*$/.test(zeile);
      inSteps = inNeeds = inRechte = false;
      cur = null;
      continue;
    }
    if (inJobs && ein === 2) {
      job = { name: zeile.trim().replace(/:$/, ''), if: '', needs: [], weiter: '', rechte: '', grenze: 0, steps: [] };
      jobs.push(job);
      inSteps = inNeeds = inRechte = false;
      cur = null;
      continue;
    }
    if (inJobs && ein === 4) {
      inSteps = /^steps:\s*$/.test(zeile.trim());
      inNeeds = inRechte = false;
      cur = null;
      const m = /^([\w-]+):\s*(.*)$/.exec(zeile.trim());
      if (m && job) {
        const [, key, wert] = m;
        if (key === 'if') job.if = wert;
        else if (key === 'permissions') {
          job.rechte = wert;
          inRechte = wert === '';
        }
        else if (key === 'continue-on-error') job.weiter = wert;
        else if (key === 'timeout-minutes') job.grenze = Number(wert);
        else if (key === 'needs') {
          job.needs = wert.replace(/[[\]]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
          inNeeds = wert === '';
        }
      }
      continue;
    }
    if (inRechte && ein === 6) {
      job.rechte += ' ' + zeile.trim();
      continue;
    }
    if (inNeeds && ein === 6 && zeile.trimStart().startsWith('- ')) {
      job.needs.push(zeile.trimStart().slice(2).trim());
      continue;
    }
    if (!inSteps) continue;
    let rest;
    if (ein === 6 && zeile.trimStart().startsWith('- ')) {
      cur = { job: job.name, name: '', id: '', if: '', uses: '', mit: [], run: '', shell: '', timeout: null, weiter: '' };
      job.steps.push(cur);
      rest = zeile.trimStart().slice(2);
      runBlock = mitBlock = false;
    } else if (ein === 8 && cur) {
      rest = zeile.trim();
      runBlock = mitBlock = false;
    } else {
      if (cur && runBlock) cur.run += '\n' + zeile.trim();
      if (cur && mitBlock) cur.mit.push(zeile.trim());
      continue;
    }
    const m = /^([\w-]+):\s*(.*)$/.exec(rest);
    if (!m) continue;
    const [, key, wert] = m;
    if (key === 'name') cur.name = wert;
    else if (key === 'id') cur.id = wert;
    else if (key === 'if') cur.if = wert;
    else if (key === 'uses') cur.uses = wert;
    else if (key === 'with') mitBlock = true;
    else if (key === 'shell') cur.shell = wert;
    else if (key === 'continue-on-error') cur.weiter = wert;
    else if (key === 'timeout-minutes') cur.timeout = Number(wert);
    else if (key === 'run') {
      cur.run = wert === '|' ? '' : wert;
      runBlock = wert === '|';
    }
  }
  return jobs;
}

/** Alle Regeln über die Workflows { datei: text }; gibt die Verstöße zurück (und die gelesenen Jobs). */
function pruefe(dateien) {
  const fehler = [];
  const jobsJe = {};
  const alle = [];
  for (const [datei, text] of Object.entries(dateien)) {
    jobsJe[datei] = lesen(text);
    for (const j of jobsJe[datei]) for (const s of j.steps) alle.push({ ...s, datei });
  }
  const wer = (s) => `${s.datei}, Job ${s.job}, Schritt „${s.name || s.id || s.uses || s.run.split('\n')[0]}“`;
  for (const s of alle) {
    const immer = /\balways\(\)/.test(s.if);
    const auchNachRot = immer || /!\s*cancelled\(\)/.test(s.if) || /\bfailure\(\)/.test(s.if);
    if (immer && !/^actions\/upload-artifact@/.test(s.uses)) {
      fehler.push(`${wer(s)}: \`if: ${s.if}\` läuft auch nach einem Abbruch (neuer Push, Zeitgrenze des Jobs) weiter – always() nur zum Hochladen von Artefakten, sonst \`if: \${{ !cancelled() }}\``);
    }
    if (auchNachRot && /\bnpm run\b/.test(s.run) && !(s.timeout > 0)) {
      fehler.push(`${wer(s)}: läuft auch nach einem roten Schritt (\`if: ${s.if}\`), hat aber keine eigene Zeitgrenze (timeout-minutes)`);
    }
    // continue-on-error: der Schritt ist grün, was immer er meldet
    if (s.weiter && s.weiter !== 'false' && !WEITER.some(([d, j, w]) => d === s.datei && j === s.job && (w === s.id || w === s.name))) {
      fehler.push(`${wer(s)}: \`continue-on-error: ${s.weiter}\` – ein roter Schritt meldet so grün (Ausnahmen mit Grund in WEITER, tools/ci-test.mjs)`);
    }
    // was den Fehler einer Prüfung schluckt: `|| true` und Verwandte, set +e; Pipes ohne pipefail
    const zeilen = s.run.split('\n');
    let pipefail = /\bpipefail\b/.test(s.shell) || s.shell === 'bash';
    for (const z of zeilen) {
      if (/^set\s+(-\w*o\s+pipefail|-o\s+pipefail)/.test(z) || /\bset\s+-\w*e\w*o\s+pipefail\b/.test(z)) pipefail = true;
      if (/^set\s+\+\w*e/.test(z) && zeilen.some((y) => PRUEFT.test(y))) fehler.push(`${wer(s)}: \`${z}\` – danach bricht eine rote Prüfung den Schritt nicht mehr ab`);
      if (/\bgit\s+fetch\b/.test(z) && /github\.(base_ref|head_ref|ref_name)\b|\borigin\s+["']?(main|master)\b|refs\/heads\//.test(z)) {
        fehler.push(`${wer(s)}: \`${z}\` – holt einen Zweig, der weiterwandert; ein Vergleichsstand ist ein fester Commit (die Basis des geprüften Merge-Commits)`);
      }
      if (!PRUEFT.test(z)) continue;
      // (Zeichen in Anführungszeichen zählen nicht: sed "s|a|b|" ist keine Pipe)
      const nackt = z.replace(/'[^']*'|"(?:[^"\\]|\\.)*"/g, '""');
      if (/\|\|(?!\s*(exit\s+[1-9]|false\b|\{[^}]*\bexit\s+[1-9][^}]*\}))/.test(nackt)) {
        fehler.push(`${wer(s)}: \`${z}\` – das \`||\` schluckt den Fehler der Prüfung, der Schritt bleibt grün`);
      }
      if (/(^|[^|])\|(?!\|)/.test(nackt) && !pipefail) {
        fehler.push(`${wer(s)}: \`${z}\` – eine Prüfung in einer Pipe ohne \`set -o pipefail\` davor: Der Schritt meldet den Exit-Code des letzten Befehls (tee), nicht den der Prüfung`);
      }
    }
  }
  for (const [datei, jobs] of Object.entries(jobsJe)) {
    // Schreibrechte: nicht für den ganzen Workflow, und kein Job mit Schreibrecht führt fremden Code aus (Befund D6)
    const oben = /^permissions:[ \t]*(.*)\n((?:[ \t]+.*\n|[ \t]*#.*\n)*)/m.exec(dateien[datei]);
    if (oben && /write/.test(oben[1] + oben[2].replace(/#.*$/gm, ''))) fehler.push(`${datei}: \`permissions\` des ganzen Workflows mit Schreibrecht (${(oben[1] + oben[2]).replace(/\s+/g, ' ').trim()}) – jedes Recht zum Schreiben nur im Job, der es braucht`);
    for (const j of jobs) {
      if (/write/.test(j.rechte)) {
        const fremd = j.steps.filter((x) => PRUEFT.test(x.run));
        if (fremd.length) fehler.push(`${datei}, Job ${j.name}: Token mit Schreibrecht (${j.rechte.trim()}) und Schritte, die fremden Code ausführen (${fremd.map((x) => x.name || x.run.split('\n')[0]).join(', ')}) – Schreibrecht in einen eigenen Job`);
      }
      if (j.weiter && j.weiter !== 'false' && !WEITER.some(([d, n, w]) => d === datei && n === j.name && w === null)) {
        fehler.push(`${datei}, Job ${j.name}: \`continue-on-error: ${j.weiter}\` am Job – ein roter Job zählt so als grün (für Pages und die Pflicht-Checks)`);
      }
      // alle Prüfstände in einem Job: Seine Zeitgrenze ist die, vor der der Lauf selbst warnt
      for (const [aufruf, name, soll] of ZEITEN) {
        if (!j.steps.some((s) => aufruf.test(s.run)) || j.grenze === soll) continue;
        fehler.push(`${datei}, Job ${j.name}: \`timeout-minutes: ${j.grenze}\`, in tools/pruefstaende.mjs steht ${name} = ${soll} – beide gleich halten, sonst warnt der Lauf zu spät vor der Zeitgrenze`);
      }
      if (/\b(always|failure|cancelled)\(\)/.test(j.if) && !(datei === 'ci.yml' && j.if === NACH_VORAB[j.name]) && !NACH_ROT.some(([d, n]) => d === datei && n === j.name)) {
        fehler.push(`${datei}, Job ${j.name}: \`if: ${j.if}\` – der Job läuft auch nach roten Jobs, von denen er abhängt (Ausnahmen mit Grund in NACH_ROT)`);
      }
    }
  }
  // Pages: veröffentlicht nur, wenn jeder Pflicht-Job von ci.yml grün ist
  const ci = jobsJe['ci.yml'] || [];
  // Ohne Statusfunktion ergänzt GitHub still success(). Ein übersprungener Vorgänger
  // (z. B. vorab im PR) würde dann auch einen ausdrücklich verlangten Job auslassen.
  for (const j of ci) {
    const bedingt = j.needs.filter((n) => ci.find((x) => x.name === n)?.if);
    if (bedingt.length && !j.if.includes('!cancelled()')) fehler.push(`ci.yml: Job ${j.name} braucht !cancelled() wegen bedingter Vorgänger ${bedingt.join(', ')}`);
  }
  const pages = ci.filter((j) => j.steps.some((s) => /^actions\/deploy-pages@/.test(s.uses)));
  if (pages.length !== 1) fehler.push(`ci.yml: ${pages.length} Jobs veröffentlichen auf Pages (erwartet genau einer)`);
  for (const p of pages) {
    if (p.if !== NACH_VORAB.pages) fehler.push('ci.yml: Pages muss rote, abgebrochene und unbestätigt ausgelassene Prüfungen ausschließen');
    const geprueft = new Set(p.needs);
    for (const j of ci) if (p.needs.includes(j.name)) for (const k of j.needs) geprueft.add(k);
    const fehlt = ci.filter((j) => j !== p && !FREIWILLIG.some(([n]) => n === j.name) && !geprueft.has(j.name)).map((j) => j.name);
    if (fehlt.length) fehler.push(`ci.yml, Job ${p.name}: veröffentlicht, ohne auf ${fehlt.join(', ')} zu warten (needs: [${p.needs.join(', ')}]) – Pages ginge auch mit roter Prüfung live`);
  }
  const vorab = ci.find((j) => j.name === 'vorab');
  const vergleich = vorab?.steps.find((s) => s.id === 'vergleich');
  const nurPush = "github.event_name == 'push' && github.ref == 'refs/heads/main'";
  if (!vergleich || vorab.if !== nurPush || vergleich.if !== "steps.eltern.outcome == 'success'" || !vergleich.run.includes('node tools/vorgeprueft.mjs')
    || !vorab.steps.some((s) => s.id === 'eltern' && !s.if && s.mit.includes('fetch-depth: 2') && /^actions\/checkout@/.test(s.uses))) {
    fehler.push('ci.yml: vorab braucht den Vergleich beider Eltern nur beim Push auf main');
  }
  const ausgang = "proben: ${{ needs.vorab.result == 'success' && needs.vorab.outputs.geprueft == 'ja' && 'skipped' || 'success' }}";
  if (!dateien['ci.yml'].includes(ausgang)) fehler.push('ci.yml: Nur ein erfolgreicher Vergleich erlaubt ausgelassene Proben');
  for (const name of ['pruefen', ...PROBEN, 'safari', ...BAU, ...SZENEN, 'aktuell']) {
    const j = ci.find((x) => x.name === name);
    if (!j) {
      fehler.push('ci.yml: fehlender Job ' + name);
      continue;
    }
    if (!j.needs.includes('vorab') || j.if !== NACH_VORAB[j.name]) fehler.push(`ci.yml: Wiederholung von ${j.name} falsch bedingt`);
    if (j.name !== 'pruefen') continue;
    for (const s of j.steps) {
      if (/^npm (test|run (map|lint))\b/m.test(s.run) && s.if !== VOLL) fehler.push(`ci.yml: Wiederholung von ${s.name} falsch bedingt`);
      if (s.run === 'npm run build' && s.if) fehler.push('ci.yml: Spiel immer bauen');
    }
  }
  // Bedingungen und Einzelprüfungen müssen zusammenpassen. Ein ausgelassener Job kann in
  // GitHub als bestanden gelten. Deshalb den Erfolg jedes Teils im Pflichtjob ausdrücklich fordern.
  const cli = dateien['ci.yml'];
  const jobs = jobsVon(cli);
  const bau = ci.find((j) => j.name === 'pruefen');
  const welt = ci.find((j) => j.name === 'welt');
  const abfrage = (teil) => 'test "${{ needs.' + teil + '.result }}" = success';
  const sammeln = (j, teile, bedingung, soll) => {
    if (!j || teile.some((teil) => !j.needs.includes(teil)) || !j.steps.some((s) => s.if === bedingung && s.run.trim() === soll)) {
      fehler.push('ci.yml: Teilprüfung fehlt oder kann übersprungen werden: ' + teile.join(', '));
    }
  };
  sammeln(bau, BAU, VOLL, BAU.map(abfrage).join('\n'));
  sammeln(bau, ['gesamt'], GEMEINSAM, abfrage('gesamt'));
  sammeln(welt, RUNDEN, '', abfrage('aktuell') + `\ntest "\${{ needs.basis.result }}" = "\${{ github.event_name == 'pull_request' && 'success' || 'skipped' }}"`);
  sammeln(ci.find((j) => j.name === 'szenen'), SZENEN, '', SZENEN.map(abfrage).join('\n'));
  for (const [pflicht, teile] of [['pruefen', BAU], ['welt', RUNDEN], ['szenen', SZENEN]]) {
    if (teile.map((n) => jobs[n]?.name).join() !== TEILE[jobs[pflicht]?.name]?.join()) fehler.push('ci.yml: Namen der Teilprüfungen stimmen nicht mit vorgeprueft überein');
  }
  if (!cli.includes('types: [opened, synchronize, reopened, ready_for_review, converted_to_draft]')) fehler.push('ci.yml: Auslöser beim Freigeben eines Entwurfs fehlt');
  for (const [i, id] of GRUPPEN.entries()) {
    if (!jobs[id]?.text.includes('PRUEF_TEIL: ' + (i + 1) + '/3\n        run: npm test\n')
      || !ci.find((j) => j.name === id)?.steps.some((s) => !s.if && s.run === 'npm test')) fehler.push('ci.yml: Aufteilung fehlerhaft ' + id);
  }
  const runde = (id, aufruf) => ci.find((j) => j.name === id)?.steps.filter((s) => !s.if && s.run === aufruf).length === 1;
  if (!runde('aktuell', 'npm run welt -- --bilder bilder/neu') || !runde('basis', 'node tools/welt-probe.mjs --nur-bilder --docs ../basis/docs --bilder bilder/main')
    || ci.find((j) => j.name === 'basis')?.if !== "github.event_name == 'pull_request' && " + BEREIT) fehler.push('ci.yml: beide Rundfahrten müssen alle Halte mitnehmen');
  if (!runde('buehnen', 'npm run szenen -- --nur szenen --bilder szenen-probe') || [1, 2].some((n) => !runde('besuche' + n, `npm run szenen -- --nur erlebnisse${n} --bilder szenen-probe`))) fehler.push('ci.yml: Die Szenen-Probe lässt einen Teil aus');
  // Ein gleichnamiges Issue kann jeder eröffnen. Die Nacht darf nur ihre eigenen Meldungen ergänzen und schließen (#540).
  for (const [datei, job] of NACH_ROT) {
    const melden = jobsJe[datei]?.find((j) => j.name === job)?.steps ?? [];
    const nr = melden.flatMap((s) => s.run.split('\n')).filter((z) => z.trimStart().startsWith('NR=$(gh api '));
    const filter = String.raw`map(select(.user.login == \"github-actions[bot]\" and .title == \"$TITEL\" and (.pull_request | not)))[0].number // empty`;
    const aufruf = 'NR=$(gh api "repos/$GITHUB_REPOSITORY/issues?state=open&per_page=100" --paginate --jq "' + filter + '")';
    if (nr.length !== 1 || nr[0].trim() !== aufruf) {
      fehler.push(`${datei}: Nachtmeldung muss vom eigenen Bot stammen und ein offenes Issue mit passendem Titel sein`);
    }
  }
  // Ein Abbruch eines Spielers kann die ganze Matrix auf cancelled setzen, auch bei einem Fehler daneben (#540).
  const dauer = jobsJe['dauertest.yml'];
  const bericht = dauer?.find((j) => j.name === 'melden');
  if (dauer?.find((j) => j.name === 'spielen')?.grenze !== 150) fehler.push('Dauertest braucht 150 Minuten je Spieler');
  if (bericht?.if !== "always() && github.event_name == 'schedule'" || !bericht.needs.includes('spielen')
    || !dateien['dauertest.yml'].includes('ERGEBNIS: ${{ needs.spielen.result }}')
    || !bericht.steps.some((s) => s.run.includes('[ "$ERGEBNIS" = "failure" ] || [ "$ERGEBNIS" = "cancelled" ]'))) {
    fehler.push('Dauertest meldet Fehler oder Abbruch der Nacht nicht');
  }
  const rue = dateien['ruettel.yml'];
  // Firefox läuft einmal in der Nacht, auch wenn ein Teil der Rüttel-Probe vorher scheitert.
  const ff = jobsJe['ruettel.yml'].find((j) => j.name === 'firefox');
  const melden = jobsJe['ruettel.yml'].find((j) => j.name === 'melden');
  const meldung = melden?.steps.map((s) => s.run).join('\n') ?? '';
  if (ff?.if !== "github.event_name == 'schedule'" || ff.needs.length
    || !ff.steps.some((s) => !s.if && s.run === 'xvfb-run -a node tools/firefox-probe.mjs')
    || alle.filter((s) => s.run.includes('firefox-probe.mjs')).length !== 1
    || melden?.if !== "always() && github.event_name == 'schedule'"
    || !meldung.includes('[ "$ERGEBNIS" = "failure" ] || [ "$FIREFOX" = "failure" ] || [ "$ERGEBNIS" = "cancelled" ] || [ "$FIREFOX" = "cancelled" ]')
    || !meldung.includes('[ "$ERGEBNIS" = "success" ] && [ "$FIREFOX" = "success" ]')
    || !melden?.needs.includes('firefox') || !melden.needs.includes('ruetteln')
    || !rue.includes('needs.firefox.result') || !rue.includes('needs.ruetteln.result')) {
    fehler.push('Firefox-Probe fehlt in der Nacht, läuft im PR oder fehlt beim Melden');
  }
  const schritte = (job) => job?.text.split('    steps:')[1]?.replace(/^ *#.*$/gm, '').trim();
  if (ci.find((j) => j.name === 'gesamt')?.if !== GEMEINSAM || !jobs.gesamt?.text.includes('k: [1, 2, 3]\n        teil: [1/2, 2/2]')
    || schritte(jobs.gesamt) !== schritte(jobsVon(rue).ruetteln) || !runde('gesamt', 'npm run ruettel -- "$K"')
    || !jobs.ruetteln?.text.includes('NUR_ABSCHNITTE: ${{ ' + GEMEINSAM + ' }}')
    || !rue.includes('teil: [1/2, 2/2]') || !rue.includes('PRUEF_TEIL: ${{ matrix.teil }}') || !rue.includes("k: ${{ fromJSON(inputs.k || '[1, 2, 3]') }}")) {
    fehler.push('Gemeinsamer Lauf: Rüttel-Probe unvollständig');
  }
  // (Code-Audit 11, Befund D4) nur der Kopf von main geht live: Vor der ersten Veröffentlichung vergleicht ein Schritt
  // GITHUB_SHA mit dem Kopf von main, und jede Veröffentlichung hängt an seinem Ergebnis – sonst ersetzte ein neu
  // gestarteter alter Lauf den neueren Stand auf Pages
  for (const p of pages) {
    const erste = p.steps.findIndex((s) => /^actions\/deploy-pages@/.test(s.uses));
    const kopf = p.steps.slice(0, erste).find((s) => s.id && /\bGITHUB_SHA\b/.test(s.run) && /commits\/main\b|ls-remote[^\n]*refs\/heads\/main/.test(s.run));
    if (!kopf) fehler.push(`ci.yml, Job ${p.name}: kein Schritt (mit id) vor der Veröffentlichung, der GITHUB_SHA mit dem Kopf von main vergleicht – ein neu gestarteter alter Lauf ersetzte den neueren Stand auf Pages`);
    else {
      for (const s of p.steps.filter((x) => /^actions\/deploy-pages@/.test(x.uses))) {
        if (!s.if.includes(`steps.${kopf.id}.outputs.`)) fehler.push(`ci.yml, Job ${p.name}, Schritt „${s.name || s.id}“: veröffentlicht, ohne auf das Ergebnis von „${kopf.name || kopf.id}“ (Kopf von main) zu schauen (\`if: ${s.if}\`)`);
      }
    }
  }
  // (Issue 236) geänderte Prüfstände schon im Pull Request gerüttelt, gegen den ersten Elternteil des Merge-Commits
  const ruettler = ci.filter((j) => j.steps.some((s) => /^npm run ruettel -- --geaendert HEAD\^1$/m.test(s.run)));
  if (ruettler.length !== 1) fehler.push(`ci.yml: ${ruettler.length} Jobs rütteln die Prüfstände, die der Pull Request ändert (npm run ruettel -- --geaendert HEAD^1; erwartet genau einer) – wer nur mit Glück grün ist, fällt sonst erst in der Nacht nach dem Merge auf`);
  for (const j of ruettler) {
    if (j.if !== "github.event_name == 'pull_request'") fehler.push(`ci.yml, Job ${j.name}: \`if: ${j.if}\` – er gehört in jeden Pull Request, und nur dort ist der geprüfte Stand ein Merge-Commit mit main als erstem Elternteil`);
    if (!j.steps.some((s) => /^actions\/checkout@/.test(s.uses) && s.mit.includes('fetch-depth: 2'))) fehler.push(`ci.yml, Job ${j.name}: checkout ohne \`fetch-depth: 2\` – HEAD^1 (main) fehlt dann, und der Vergleich bricht ab`);
  }
  for (const [n] of FREIWILLIG) if (!ci.some((j) => j.name === n)) fehler.push(`ci.yml: der freiwillige Job ${n} (FREIWILLIG) existiert nicht mehr – Liste nachführen`);
  // die Ausnahme selbst: auf den ersten Versuch folgt ein zweiter, der rot werden darf
  for (const [d, j, w] of WEITER) {
    const job = (jobsJe[d] || []).find((x) => x.name === j);
    const i = job ? job.steps.findIndex((s) => s.id === w || s.name === w) : -1;
    // Nach dem optionalen Checkout holt der Build das Spiel selbst noch einmal, auch beim kurzen Lauf.
    const danach = j === 'vorab' ? ci.find((x) => x.name === 'pruefen')?.steps : job?.steps.slice(i + 1);
    const zweiter = i >= 0 ? danach?.find((s) => s.uses && s.uses === job.steps[i].uses) : null;
    if (!zweiter || zweiter.weiter) fehler.push(`${d}, Job ${j}: die Ausnahme „${w}“ in WEITER braucht danach einen zweiten Versuch ohne continue-on-error`);
  }
  return { fehler, alle, jobsJe };
}

const echt = {};
for (const datei of readdirSync(ORDNER).filter((f) => /\.ya?ml$/.test(f))) echt[datei] = readFileSync(join(ORDNER, datei), 'utf8');
const { fehler, alle, jobsJe } = pruefe(echt);
for (const f of fehler) ok(false, f);

// (gegen einen Leser, der nichts findet: die bekannten Schritte und Jobs müssen darunter sein)
const name = (t) => alle.find((s) => s.name.startsWith(t));
ok(alle.length > 40, `nur ${alle.length} Schritte in den Workflows gelesen`);
for (const t of ['Pedal-Probe', 'Flimmern in Schritttempo']) {
  const s = name(t);
  ok(!!s && s.if !== '' && /npm run/.test(s.run), `Schritt „${t}“ nicht gefunden oder ohne Bedingung (${JSON.stringify(s)})`);
}
ok(alle.filter((s) => /\balways\(\)/.test(s.if)).length >= 3, 'die Schritte zum Hochladen mit always() fehlen im Gelesenen');
const ciJobs = (jobsJe['ci.yml'] || []).map((j) => j.name);
ok(['pruefen', 'browser', 'dauerfahrt', 'szenen', 'klick', 'ruetteln', 'safari', 'welt', 'pages'].every((j) => ciJobs.includes(j)), `Jobs in ci.yml: ${ciJobs.join(', ')}`);
ok(alle.some((s) => s.run === 'npm test') && alle.some((s) => /set -o pipefail/.test(s.run) && /\| tee/.test(s.run)), 'Schritt „Prüfstände“ (npm test) oder die Pipe mit pipefail nicht gelesen');

// --- Gegenproben: dieselbe Änderung am echten ci.yml (im Speicher) muss anschlagen --------------------------------------
const GEGEN = [
  ['fehlender dritter Rechner', (t) => t.replace('zwei, drei, facecam', 'zwei, facecam'), /Teilprüfung fehlt/],
  ['übersprungener Teil akzeptiert', (t) => t.replace('needs.eins.result }}" = success', 'needs.eins.result }}" = skipped'), /Teilprüfung fehlt/],
  ['Basis nach übersprungenem vorab', (t) => t.replace('  basis:\n', '  basis:\n    needs: vorab\n'), /Job basis braucht !cancelled/],
  ['zweimal dieselbe Gruppe', (t) => t.replace('PRUEF_TEIL: 2/3', 'PRUEF_TEIL: 1/3'), /Aufteilung fehlerhaft/],
  ['Ready läuft nicht', (t) => t.replace('ready_for_review, ', ''), /Freigeben eines Entwurfs/],
  ['abgekürzte Rundfahrt', (t) => t.replace('welt -- --bilder', 'welt -- --halte 8 --bilder'), /alle Halte/],
  ['Erlebnisse nicht mehr angesehen', (t) => t.replace('--nur erlebnisse2', '--nur erlebnisse1'), /lässt einen Teil aus/],
  ['roter Teil der Szenen-Probe', (t) => t.replace('test "${{ needs.besuche2.result }}" = success', ''), /Teilprüfung fehlt/],
  ['keine Rüttel-Probe mehr', (t) => t.replace('k: [1, 2, 3]', 'k: [1, 2]'), /Rüttel-Probe unvollständig/],
  ['Pages trotz roter Probe', (t) => t.replace('&& needs.welt.result == needs.pruefen.outputs.proben', ''), /Pages muss rote/],
  ['Pages ohne das Ja zum PR', (t) => t.replace("needs.vorab.outputs.geprueft == 'ja'", 'true'), /Nur ein erfolgreicher/],
  ['Pflicht-Job ohne Abfrage auf Abbruch', (t) => t.replace('    if: ' + NACH_VORAB.pruefen, ''), /Wiederholung von pruefen/],
  ['Browser-Probe ohne Abfrage auf Abbruch', (t) => t.replace('!cancelled() && (needs.vorab', '(needs.vorab'), /Wiederholung von browser/],
  ['Fehler in vorab trotz Ausgabe ja', (t) => t.replace("needs.vorab.result != 'success' || ", ''), /Wiederholung von Kartendaten/],
  ['Vorprüfung ohne Eltern', (t) => t.replace('fetch-depth: 2', 'fetch-depth: 1'), /vorab braucht/],
  ['Vergleich nach gescheitertem Checkout', (t) => t.replace("steps.eltern.outcome == 'success'", ''), /vorab braucht/],
  ['kein Build auf main', (t) => t.replace('        run: npm run build', "        if: needs.vorab.outputs.geprueft != 'ja'\n        run: npm run build"), /immer bauen/],
  ['ausgelassene Klick-Probe im PR', (t) => t.replace(/(  klick:\n    needs: vorab\n    if: ).*/, '$1false'), /Wiederholung von klick/],
  ['`npm test || true`', (t) => t.replace(/^(\s*run: npm test)\s*$/m, '$1 || true'), /schluckt den Fehler/],
  ['`continue-on-error: true` am Schritt mit npm test', (t) => t.replace(/^(\s*)(run: npm test)\s*$/m, '$1continue-on-error: true\n$1$2'), /continue-on-error: true` – ein roter Schritt/],
  ['Pages ohne den letzten Job in needs', (t) => t.replace(/^(\s*needs: \[pruefen,[^\]]*?),\s*[\w-]+\]/m, '$1]'), /ohne auf [\w, -]+ zu warten/],
  ['Pipe ohne `set -o pipefail`', (t) => t.replace(/^\s*set -o pipefail\s*\n/gm, ''), /ohne `set -o pipefail`/],
  ['`always()` in der Bedingung von Pages', (t) => t.replace(/^(\s*needs: \[pruefen,[^\]]*\]\s*\n\s*if: )/m, '$1always() && '), /Job pages: `if: always\(\)/],
  ['`continue-on-error: true` am Job der Klick-Probe', (t) => t.replace(/^(  klick:\n(?:    .*\n)*?    timeout-minutes: \d+\n)/m, '$1    continue-on-error: true\n'), /Job klick: `continue-on-error: true` am Job/],
  ['`|| true` hinter einer Prüfung mit Pipe', (t) => t.replace(/(npm run welt -- --facecam \| tee facecam\.log)/, '$1 || true'), /schluckt den Fehler/],
  ['`set +e` vor den Prüfständen', (t) => t.replace(/^(\s*)run: npm test\s*$/m, '$1run: |\n$1  set +e\n$1  npm test'), /set \+e/],
  ['Pages ohne den Blick auf den Kopf von main', (t) => t.replace(/^\s*kopf=\$\(gh api "repos\/\$GITHUB_REPOSITORY\/commits\/main" --jq \.sha\)\s*\n/m, ''), /GITHUB_SHA mit dem Kopf von main/],
  ['zweiter Versuch der Veröffentlichung ohne Bedingung auf den Kopf von main', (t) => t.replace("if: steps.kopf.outputs.neu == 'true' && steps.deploy.outcome == 'failure'", "if: steps.deploy.outcome == 'failure'"), /ohne auf das Ergebnis von/],
  ['Zeitgrenze der Prüfstände wieder auf 30 Minuten', (t) => t.replace(/^(  eins:\n(?:    .*\n)*?    timeout-minutes: )\d+\n/m, (_, a) => `${a}30\n`), /Job eins: `timeout-minutes: 30`/],
  ['geänderte Prüfstände nicht mehr gerüttelt', (t) => t.replace(/^\s*run: npm run ruettel -- --geaendert HEAD\^1\n/m, '\n'), /0 Jobs rütteln die Prüfstände/],
  ['geänderte Prüfstände nur auf main gerüttelt', (t) => t.replace(/^(  ruetteln:\n    name: .*\n    if: github\.event_name )==( 'pull_request'\n)/m, '$1!=$2'), /er gehört in jeden Pull Request/],
  ['Checkout zum Rütteln ohne die Eltern des Merge-Commits', (t) => t.replace(/^(  ruetteln:\n[\s\S]*?)^ +fetch-depth: 2\n/m, '$1'), /checkout ohne `fetch-depth: 2`/],
  ['Bilderbogen gegen main von jetzt', (t) => t.replace(/^(\s*)git fetch --depth=1 origin "\$basis"\s*$/m, '$1git fetch --depth=1 origin "${{ github.base_ref }}"'), /holt einen Zweig/],
];
for (const [was, aendern, erwartet] of GEGEN) {
  const t = aendern(echt['ci.yml']);
  if (t === echt['ci.yml']) {
    ok(false, `Gegenprobe „${was}“: Stelle in ci.yml nicht gefunden – Gegenprobe an ci.yml anpassen`);
    continue;
  }
  const r = pruefe({ ...echt, 'ci.yml': t });
  ok(r.fehler.some((f) => erwartet.test(f)), `Gegenprobe „${was}“ schlägt nicht an (${r.fehler.length} Meldungen: ${r.fehler.join(' | ').slice(0, 300)})`);
}

// Jede Datei muss genau einmal in jeder Aufteilung landen, auch ohne gemessene Zeit.
{
  const alleNamen = readdirSync(TOOLS_DIR).filter((f) => f.endsWith('-test.mjs')).map((f) => f.slice(0, -9)).sort();
  for (const n of [2, 3]) {
    const gesehen = [];
    for (let i = 1; i <= n; i++) {
      const r = spawnSync(process.execPath, [join(TOOLS_DIR, 'pruefstaende.mjs'), '--liste'], {
        encoding: 'utf8', env: { ...process.env, PRUEF_TEIL: i + '/' + n },
      });
      ok(r.status === 0 && !!r.stdout.trim(), 'Liste für ' + i + '/' + n + ' fehlt');
      gesehen.push(...r.stdout.trim().split('\n'));
    }
    ok(alleNamen.join() === gesehen.sort().join(), 'Lücke oder Doppelung bei ' + n + ' Teilen');
  }
}

// Den echten Aufruf mit einem Ersatz für npm prüfen, ohne eine Fahrt oder ein Protokoll anzulegen.
{
  const aufruf = alle.find((s) => s.datei === 'dauertest.yml' && s.job === 'spielen' && s.run.includes('npm run spieler'))?.run;
  ok(!!aufruf, 'Der Aufruf des Dauertests fehlt');
  if (aufruf) {
    const befehl = 'mkdir() { :; }\nnpm() { echo "$@"; }\n' + aufruf;
    for (const SPIELER of ['zuegig', 'kind', 'troedler', 'gemuetlich']) for (const BROWSER of ['chromium', 'webkit']) {
      const knapp = SPIELER === 'zuegig' && BROWSER === 'chromium';
      for (const MINUTEN of ['120', '60', '45', '2.5', 'ungueltig', '100000']) {
        const env = { PATH: process.env.PATH, SPIELER, BROWSER, MINUTEN, NACHT: '26364', GITHUB_STEP_SUMMARY: '/dev/null' };
        const r = spawnSync('bash', ['-e', '-c', befehl], { env, encoding: 'utf8' });
        const soll = knapp && MINUTEN === '120' ? '60' : MINUTEN;
        ok(r.status === 0 && r.stdout.includes('--minuten ' + soll + ' --nacht 26364 '), `Dauertest ${SPIELER}/${BROWSER}, ${MINUTEN} Minuten: ${r.stdout} ${r.stderr}`);
      }
    }
  }
}

// gh api gibt je Ergebnisseite höchstens eine Nummer aus. Auch bei zwei Treffern gehört genau eine in die URL.
for (const [datei, job] of NACH_ROT) {
  const zeilen = alle.filter((s) => s.datei === datei && s.job === job).flatMap((s) => s.run.split('\n'));
  const suche = zeilen.filter((z) => z.startsWith('NR=')).join('\n');
  const befehl = 'PATH=\ngh() { printf "%s" "$TREFFER"; return "$STATUS"; }\n' + suche + '\nprintf "%s" "$NR"';
  for (const [treffer, status, soll] of [['', 0, ''], ['27', 0, '27'], ['27\n13', 0, '27'], ['27', 1, '']]) {
    const env = { PATH: process.env.PATH, TREFFER: treffer, STATUS: String(status) };
    const r = spawnSync('bash', ['-e', '-c', befehl], { env, encoding: 'utf8' });
    ok(r.status === status && r.stdout === soll, `${datei}: falsche Nachtmeldung bei ${JSON.stringify(treffer)}, Status ${status}`);
  }
}

// Beide Nachtläufe können ihr Zeitlimit erreichen. Die echte Shell aller Ergebnisse bleibt lokal.
for (const [datei, job] of NACH_ROT) {
  const schritt = alle.find((s) => s.datei === datei && s.job === job && s.run.includes('TITEL='));
  ok(!!schritt, `Die Nachtmeldung in ${datei} fehlt`);
  if (schritt) {
    // gh schreibt sein Protokoll auf Kanal 3, auch wenn der Workflow die Antwort nach /dev/null umleitet.
    const ersatz = `PATH=
exec 3>&1
date() { echo 30.12.2026; }
gh() {
  case "$2" in
    *"?state=open"*) echo "$OFFEN" ;;
    */comments) echo kommentar >&3 ;;
    */issues) echo neu >&3 ;;
    -X) [ "$3" = PATCH ] && [ "$5" = -f ] && [ "$6" = state=closed ] && echo zu >&3 ;;
    *) return 1 ;;
  esac
}
`;
    const werte = ['success', 'failure', 'cancelled', 'skipped'];
    const firefox = datei === 'ruettel.yml';
    for (const ERGEBNIS of werte) for (const FIREFOX of firefox ? werte : [undefined]) for (const OFFEN of ['', '77']) {
      const env = { PATH: process.env.PATH, GITHUB_REPOSITORY: 'lokal/probe', LAUF: 'Probe', ERGEBNIS, FIREFOX, OFFEN };
      const r = spawnSync('bash', ['-eu', '-c', ersatz + schritt.run], { env, encoding: 'utf8' });
      const ergebnisse = firefox ? [ERGEBNIS, FIREFOX] : [ERGEBNIS];
      const rot = ergebnisse.some((wert) => wert === 'failure' || wert === 'cancelled');
      const gruen = ergebnisse.every((wert) => wert === 'success');
      const soll = rot ? (OFFEN ? 'kommentar' : 'neu') : gruen && OFFEN ? 'kommentar zu' : '';
      ok(r.status === 0 && r.stdout.trim().split('\n').join(' ') === soll, `Nachtmeldung ${datei} ${ergebnisse.join('/')}, Issue ${OFFEN || 'fehlt'}: ${r.stdout} ${r.stderr}`);
    }
  }
}

// Die tatsächlichen Prüfzeilen der Sammeljobs unter derselben Shell wie im Workflow ausführen.
for (const schritt of alle.filter((s) => s.datei === 'ci.yml' && s.run.trim().startsWith('test "${{ needs.'))) {
  const lauf = (wer, status) => {
    const befehl = schritt.run.replace(/\$\{\{ needs\.(\w+)\.result }}/g, (_, name) => name === wer ? status : 'success')
      .replace(/\$\{\{ github.event_name .*? }}/g, 'success');
    return spawnSync('bash', ['-e', '-c', befehl]).status;
  };
  ok(lauf() === 0, 'Sammeljob lehnt grüne Teile ab');
  for (const [, teil] of schritt.run.matchAll(/needs\.(\w+)\.result/g)) {
    for (const status of ['failure', 'cancelled', 'skipped', '']) ok(lauf(teil, status) === 1, teil + ' mit „' + status + '“ angenommen');
  }
}

// --- Versionsmarke: in jedem Lauf, und sie findet ihre Zeilen in docs/index.html (Code-Audit 11, Befund D7) ------------
const marke = alle.find((s) => s.datei === 'ci.yml' && /game\.js\?v=/.test(s.run));
ok(!!marke, 'ci.yml: kein Schritt, der die Versionsmarke (game.js?v=) setzt');
/** Führt den Schritt der Versionsmarke auf einer Kopie von index.html aus: { code, html, aus }. */
function markeSetzen(run, html) {
  const dir = mkdtempSync(join(tmpdir(), 'versionsmarke-'));
  try {
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'docs', 'index.html'), html);
    // (ohne `shell:` läuft ein Schritt mit `bash -e`)
    const r = spawnSync('bash', ['-e', '-c', run], { cwd: dir, env: { ...process.env, GITHUB_SHA: '2323412abcdef0123456789' }, encoding: 'utf8' });
    return { code: r.status, html: readFileSync(join(dir, 'docs', 'index.html'), 'utf8'), aus: (r.stdout + r.stderr).trim() };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (marke) {
  ok(!/pull_request|refs\/heads\/main/.test(marke.if), `ci.yml, Schritt „${marke.name}“: läuft nur auf main (\`if: ${marke.if}\`) – ein Pull Request, dessen Ladezeile der sed nicht findet, bliebe grün, und erst main würde rot`);
  const index = readFileSync(join(ORDNER, '..', '..', 'docs', 'index.html'), 'utf8');
  const r = markeSetzen(marke.run, index);
  ok(/<html data-stand="2323412 \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z"/.test(r.html), 'Die Versionsmarke braucht den zugehörigen Zeitpunkt für den Vergleich im Titel');
  ok(r.code === 0 && r.html.includes('game.js?v=2323412') && r.html.includes('style.css?v=2323412'), `Versionsmarke auf docs/index.html: Exit ${r.code}, game.js?v= ${r.html.includes('game.js?v=2323412') ? 'gesetzt' : 'FEHLT'}, style.css?v= ${r.html.includes('style.css?v=2323412') ? 'gesetzt' : 'FEHLT'} – findet der sed die Ladezeilen in index.html noch? ${r.aus}`);
  // Gegenproben: eine anders geschriebene Ladezeile, und der Schritt wieder nur auf main
  const anders = index.replace("s.src = 'game.js';", 's.src = "game.js";');
  ok(anders !== index && markeSetzen(marke.run, anders).code !== 0, 'Gegenprobe: Ladezeile s.src = "game.js"; in index.html – der Schritt der Versionsmarke bricht nicht ab');
  const nurMain = pruefe({ ...echt, 'ci.yml': echt['ci.yml'].replace(/(- name: Versionsmarke[^\n]*\n)/, "$1        if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'\n") });
  const m2 = nurMain.alle.find((s) => s.datei === 'ci.yml' && /game\.js\?v=/.test(s.run));
  ok(!!m2 && /pull_request/.test(m2.if), 'Gegenprobe: die Bedingung „nur auf main“ am Schritt der Versionsmarke wird nicht gelesen');
}

// --- Pflicht-Checks: Pages hängt nur an Jobs, die auch der Branch-Schutz verlangt (Code-Audit 11, Befund D3) ----------
{
  const ci = jobsJe['ci.yml'] || [];
  const pagesJob = ci.find((j) => j.steps.some((s) => /^actions\/deploy-pages@/.test(s.uses)));
  const schritt = alle.find((s) => s.datei === 'ci.yml' && /node tools\/pflicht-checks\.mjs/.test(s.run));
  ok(!!schritt, 'ci.yml: kein Schritt vergleicht den Branch-Schutz mit needs von Pages (node tools/pflicht-checks.mjs)');
  if (schritt) {
    ok(!!pagesJob && pagesJob.needs.includes(schritt.job), `ci.yml: der Schritt „${schritt.name}“ steht im Job ${schritt.job}, an dem Pages nicht hängt`);
    ok(!/pull_request/.test(schritt.if), `ci.yml, Schritt „${schritt.name}“: läuft nicht im Pull Request (\`if: ${schritt.if}\`) – dort soll er rot werden`);
    ok(/protection\.required_status_checks\.contexts/.test(schritt.run), `ci.yml, Schritt „${schritt.name}“: liest die Pflicht-Checks nicht aus dem Branch-Schutz`);
  }
  // die Rechnung: der Branch-Schutz vom 18.12.2026 (ohne Szenen-Probe) und derselbe mit ihr
  const SCHUTZ_1812 = ['Build und Prüfstände', 'Browser-Probe', 'Dauerfahrt', 'Klick-Probe', 'Welt-Probe'];
  const fehlt = fehlendePflicht(echt['ci.yml'], SCHUTZ_1812);
  ok(JSON.stringify(fehlt) === JSON.stringify(['Szenen-Probe']), `pflicht-checks: mit dem Branch-Schutz vom 18.12.2026 fehlt [${fehlt.join(', ')}], erwartet [Szenen-Probe]`);
  ok(fehlendePflicht(echt['ci.yml'], [...SCHUTZ_1812, 'Szenen-Probe']).length === 0, 'pflicht-checks: mit der Szenen-Probe fehlt trotzdem etwas');
  // und als Programm: im Pull Request Exit 1, auf main Exit 0 mit Hinweis
  const lauf = (ereignis, kontexte) => spawnSync(process.execPath, [join(TOOLS_DIR, 'pflicht-checks.mjs')], { env: { ...process.env, GITHUB_EVENT_NAME: ereignis, PFLICHT_KONTEXTE: kontexte.join('\n') }, encoding: 'utf8' });
  const pr = lauf('pull_request', SCHUTZ_1812);
  ok(pr.status === 1 && /::error::.*Szenen-Probe/.test(pr.stdout), `pflicht-checks im Pull Request ohne Szenen-Probe: Exit ${pr.status}, ${pr.stdout.trim().slice(0, 120)}`);
  const push = lauf('push', SCHUTZ_1812);
  ok(push.status === 0 && /::warning::/.test(push.stdout), `pflicht-checks auf main ohne Szenen-Probe: Exit ${push.status} (erwartet 0 mit Hinweis), ${push.stdout.trim().slice(0, 120)}`);
  ok(lauf('pull_request', [...SCHUTZ_1812, 'Szenen-Probe']).status === 0, 'pflicht-checks im Pull Request mit allen Pflicht-Checks: nicht Exit 0');
}

// --- Nach dem Merge auf main: nur den vollständig geprüften Inhalt übernehmen --------------------------------------------
{
  const repo = 'Beispiel/Spiel';
  const vorher = '1'.repeat(40);
  const pr = '2'.repeat(40);
  const kopf = '3'.repeat(40);
  const namen = ['Build und Prüfstände', 'Browser-Probe', 'Dauerfahrt', 'Klick-Probe', 'Welt-Probe', 'Szenen-Probe'];
  const gut = { status: 'completed', conclusion: 'success', head_sha: pr };
  const git = { 'log -1 --format=%P': vorher + ' ' + pr, 'rev-parse HEAD': kopf, 'rev-parse HEAD^{tree}': '4'.repeat(40), 'rev-parse HEAD^2^{tree}': '4'.repeat(40) };
  const bindung = { merged_at: '2026-12-24T00:00:00Z', merge_commit_sha: kopf, base: { ref: 'main', sha: vorher, repo: { full_name: repo } }, head: { ref: 'zweig', sha: pr, repo: { full_name: repo } } };
  const schutz = { contexts: namen, checks: namen.map((context) => ({ context, app_id: 7 })) };
  const lauf = { ...gut, event: 'pull_request', path: '.github/workflows/ci.yml', repository: { full_name: repo }, head_repository: { full_name: repo }, head_branch: 'zweig', check_suite_id: 123 };
  const liste = [...namen, ...Object.values(TEILE).flat()].map((name) => ({ ...gut, name, app: { slug: 'github-actions', id: 7 }, check_suite: { id: 123 } }));
  function test(daten) {
    const { eltern = git, pflicht = schutz, prDaten = [bindung], laeufe = [lauf], checks = liste, anzahl = checks.length, fehler } = daten;
    const api = (pfad) => {
      if (fehler) throw new Error('Zugriff fehlt');
      return {
        ['commits/' + kopf + '/pulls']: prDaten,
        'branches/main': { protection: { required_status_checks: pflicht } },
        ['actions/workflows/ci.yml/runs?event=pull_request&head_sha=' + pr + '&per_page=2']: { total_count: laeufe.length, workflow_runs: laeufe },
        ['commits/' + pr + '/check-runs?per_page=100']: { total_count: anzahl, check_runs: checks },
      }[pfad];
    };
    return uebernehmen({
      repo, kopf, vorher, ereignis: 'push', ref: 'refs/heads/main', ci: echt['ci.yml'],
      git: (...args) => eltern[args.join(' ')], api, ...daten,
    });
  }
  ok(test({}), 'vorab: der grüne, unveränderte PR wird nicht wiedererkannt');
  for (const [was, abweichung] of [
    ['Start von Hand', { ereignis: 'workflow_dispatch' }],
    ['Pull Request', { ereignis: 'pull_request' }],
    ['anderer Branch', { ref: 'refs/heads/anderer' }],
    ['kein Merge', { eltern: { ...git, 'log -1 --format=%P': vorher } }],
    ['drei Eltern', { eltern: { ...git, 'log -1 --format=%P': vorher + ' ' + pr + ' ' + kopf } }],
    ['andere Basis', { vorher: kopf }],
    ['anderer Inhalt', { eltern: { ...git, 'rev-parse HEAD^{tree}': vorher } }],
    ['kein Baum lesbar', { eltern: { ...git, 'rev-parse HEAD^{tree}': '', 'rev-parse HEAD^2^{tree}': '' } }],
    ['kein passender PR', { prDaten: [] }],
    ['PR nicht gemergt', { prDaten: [{ ...bindung, merged_at: null }] }],
    ['PR mit anderer Basis', { prDaten: [{ ...bindung, base: { ...bindung.base, sha: kopf } }] }],
    ['PR mit anderem Kopf', { prDaten: [{ ...bindung, head: { ...bindung.head, sha: vorher } }] }],
    ['anderer Kopf', { prDaten: [{ ...bindung, merge_commit_sha: vorher }] }],
    ['API unlesbar', { fehler: true }],
    ['kein Schutz', { pflicht: null }],
    ['Szenen-Probe fehlt im Schutz', { pflicht: { contexts: namen.slice(0, -1), checks: schutz.checks.slice(0, -1) } }],
    ['anderer Workflow', { laeufe: [{ ...lauf, path: 'sonst.yml' }] }],
    ['anderer Quellzweig', { laeufe: [{ ...lauf, head_branch: 'zweit' }] }],
    ['anderes Repo', { laeufe: [{ ...lauf, head_repository: { full_name: 'Beispiel/Fork' } }] }],
    ['kein grüner Lauf', { laeufe: [{ ...lauf, conclusion: 'failure' }] }],
    ['mehrere Läufe', { laeufe: [lauf, lauf] }],
    ['Prüfung fehlt', { checks: liste.slice(1) }],
    ['unvollständige Antwort', { anzahl: 80 }],
    ['doppelte Prüfung', { checks: [...liste, liste[0]] }],
  ]) ok(!test(abweichung), `vorab: ${was} – es muss der volle Lauf sein`);
  for (const c of liste) {
    for (const anders of [{ conclusion: 'failure' }, { conclusion: 'skipped' }, { status: 'queued' }, { head_sha: vorher }, { check_suite: { id: 456 } }, { app: { ...c.app, id: 9 } }]) {
      ok(!test({ checks: liste.map((a) => a === c ? { ...a, ...anders } : a) }), `vorab: ${c.name} mit ${JSON.stringify(anders)} akzeptiert`);
    }
  }
}

// (Gegenproben an anderen Workflows: [Datei, was, Änderung, erwartete Meldung])
const GEGEN_ANDERE = [
  ...NACH_ROT.map(([datei]) => [datei, 'geschlossene Nachtmeldung', (t) => t.replace('issues?state=open', 'issues?state=closed'), /Nachtmeldung muss vom eigenen Bot/]),
  ...NACH_ROT.map(([datei]) => [datei, 'Nachtmeldung nur auf der ersten Seite gesucht', (t) => t.replace(' --paginate --jq', ' --jq'), /Nachtmeldung muss vom eigenen Bot/]),
  ...NACH_ROT.map(([datei]) => [datei, 'fremdes Issue mit gleichem Titel', (t) => t.replace(String.raw`.user.login == \"github-actions[bot]\" and `, ''), /Nachtmeldung muss vom eigenen Bot/]),
  ['dauertest.yml', 'Abbruch eines Spielers bleibt still', (t) => t.replace(' || [ "$ERGEBNIS" = "cancelled" ]', ''), /Dauertest meldet/],
  ['dauertest.yml', 'Dauertest wieder nach zwei Stunden abgebrochen', (t) => t.replace('timeout-minutes: 150', 'timeout-minutes: 120'), /Dauertest braucht/],
  ['ruettel.yml', 'Firefox abgeschaltet', (t) => t.replace('xvfb-run -a node tools/firefox-probe.mjs', 'true'), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'Firefox nicht gemeldet', (t) => t.replace('needs: [ruetteln, firefox]', 'needs: ruetteln'), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'nur der Rüttelstand gezählt', (t) => t.replaceAll('needs.firefox.result', 'needs.ruetteln.result'), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'Firefox läuft auch bei Handstart', (t) => t.replace("if: github.event_name == 'schedule'", "if: true"), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'nur bei zwei Fehlern rot', (t) => t.replace('|| [ "$FIREFOX"', '&& [ "$FIREFOX"'), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'Firefox genügt für Grün', (t) => t.replace('&& [ "$FIREFOX"', '|| [ "$FIREFOX"'), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'Abbruch in Firefox bleibt still', (t) => t.replace(' || [ "$FIREFOX" = "cancelled" ]', ''), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'Abbruch in der Zufallsprobe bleibt still', (t) => t.replace(' || [ "$ERGEBNIS" = "cancelled" ]', ''), /Firefox-Probe fehlt/],
  ['ruettel.yml', 'nur halbe Prüfung', (t) => t.replace('teil: [1/2, 2/2]', 'teil: [1/2]'), /Rüttel-Probe unvollständig/],
  ['ruettel.yml', '`issues: write` wieder für den ganzen Workflow', (t) => t.replace(/^(permissions:\n  contents: read\n)/m, '$1  issues: write\n'), /permissions` des ganzen Workflows mit Schreibrecht/],
  ['ruettel.yml', 'Zeitgrenze der Rüttel-Probe wieder auf 30 Minuten', (t) => t.replace(/^(    timeout-minutes: )\d+\n/m, (_, a) => `${a}30\n`), /Job ruetteln: `timeout-minutes: 30`/],
  ['ruettel.yml', '`issues: write` am Job, der `npm ci` laufen lässt', (t) => t.replace(/^(    timeout-minutes: \d+\n)/m, '$1    permissions:\n      issues: write\n'), /Job ruetteln: Token mit Schreibrecht/],
];
for (const [datei, was, aendern, erwartet] of GEGEN_ANDERE) {
  const t = aendern(echt[datei] || '');
  if (t === echt[datei]) {
    ok(false, `Gegenprobe „${was}“: Stelle in ${datei} nicht gefunden – Gegenprobe anpassen`);
    continue;
  }
  const r = pruefe({ ...echt, [datei]: t });
  ok(r.fehler.some((f) => erwartet.test(f)), `Gegenprobe „${was}“ schlägt nicht an (${r.fehler.length} Meldungen: ${r.fehler.join(' | ').slice(0, 300)})`);
}

// --- Browser-Proben: Laden ohne die 30 s von Playwright ---------------------------------------------------------------
// (Code-Audit 10, Befund P3, 18.12.2026) page.goto und page.reload warten ohne Angaben auf „load“, höchstens 30 s. Auf der
// Software-Grafik der CI baut das Spiel oft länger: „Neu laden mitten im Stream“ brach dreimal mit „page.reload: Timeout
// 30000ms exceeded“ ab, einmal wurde main dadurch rot. Jedes goto/reload in den Proben sagt darum selbst, worauf es wartet
// (waitUntil, bei browser-smoke über NAV), und wartet danach im Takt auf den Titel.
const TOOLS = join(dirname(fileURLToPath(import.meta.url)));
/** Die Aufrufe von goto/reload in einem Quelltext ohne eigene Angaben (waitUntil oder NAV): [Zeile, Text]. */
function ladenOhneFrist(text) {
  const out = [];
  const re = /\.(goto|reload)\(/g;
  for (let m; (m = re.exec(text)); ) {
    let tiefe = 1;
    let i = m.index + m[0].length;
    for (; i < text.length && tiefe > 0; i++) {
      if (text[i] === '(') tiefe++;
      else if (text[i] === ')') tiefe--;
    }
    const args = text.slice(m.index + m[0].length, i - 1);
    if (!/waitUntil|\bNAV\b/.test(args)) out.push([text.slice(0, m.index).split('\n').length, text.slice(m.index, i)]);
  }
  return out;
}
const proben = [
  ...readdirSync(TOOLS).filter((f) => /(-probe|-smoke)\.mjs$/.test(f)).map((f) => join(TOOLS, f)),
  ...readdirSync(join(TOOLS, 'lib')).filter((f) => f.endsWith('.mjs')).map((f) => join(TOOLS, 'lib', f)),
];
let laden = 0;
for (const f of proben) {
  const text = readFileSync(f, 'utf8');
  laden += (text.match(/\.(goto|reload)\(/g) || []).length;
  for (const [z, a] of ladenOhneFrist(text)) ok(false, `${f.slice(TOOLS.length + 1)}:${z}: ${a} wartet auf „load“, höchstens 30 s – { waitUntil: 'commit', timeout: 90_000 } und danach im Takt auf den Titel`);
}
ok(laden >= 6, `Browser-Proben: nur ${laden} Aufrufe von goto/reload gefunden – sucht der Wächter an der richtigen Stelle?`);
const smoke = readFileSync(join(TOOLS, 'browser-smoke.mjs'), 'utf8');
ok(/const NAV = \{ waitUntil: 'commit'/.test(smoke), 'browser-smoke: NAV wartet nicht nur bis „commit“');
// Gegenprobe: das reload von vorher
ok(ladenOhneFrist(smoke.replace('await page.reload(NAV);', 'await page.reload();')).length === 1, 'Gegenprobe: page.reload() ohne Angaben fällt nicht auf');
ok(ladenOhneFrist("await p.goto(pathToFileURL(join(x, 'i.html')).href);").length === 1, 'Gegenprobe: goto mit Klammern im Argument fällt nicht auf');

// --- Fremde Paketquelle (31.12.2026): Das Runner-Abbild bringt die Paketquelle von Microsoft mit. War sie kurz nicht
// erreichbar, brach apt mit Code 100 ab, und die Safari-Probe war rot, bevor das Spiel überhaupt anlief. Wer Browser samt
// Systempaketen lädt, nimmt sie vorher weg.
const FREMD = 'sudo find /etc/apt/sources.list.d -type f -exec grep -q packages.microsoft.com {} \\; -delete';
function mitFremderQuelle(text) {
  return text.split(/\n\s*- /).filter((s) => {
    const zeilen = s.split('\n').map((z) => z.trim()).filter((z) => !z.startsWith('#'));
    const laden = zeilen.findIndex((z) => z.includes('playwright install --with-deps'));
    const weg = zeilen.indexOf(FREMD);
    return laden >= 0 && (weg < 0 || weg > laden);
  });
}
const GITHUB = join(TOOLS, '..', '.github');
const browserDateien = [join(GITHUB, 'actions', 'browser', 'action.yml'),
  ...readdirSync(join(GITHUB, 'workflows')).map((f) => join(GITHUB, 'workflows', f))];
let mitBrowser = 0;
for (const f of browserDateien) {
  const text = readFileSync(f, 'utf8');
  if (text.includes('playwright install --with-deps')) mitBrowser++;
  ok(!mitFremderQuelle(text).length, `${f.slice(GITHUB.length + 1)}: Browser laden, ohne vorher die Paketquelle von Microsoft wegzunehmen – ist sie nicht erreichbar, ist die Probe ohne Grund rot`);
}
ok(mitBrowser >= 2, `Paketquellen: nur ${mitBrowser} Dateien laden Browser – sucht der Wächter an der richtigen Stelle?`);
// Gegenprobe: beide Dateien ohne die Zeile
for (const f of browserDateien) {
  const text = readFileSync(f, 'utf8');
  if (text.includes(FREMD)) ok(mitFremderQuelle(text.replace(FREMD, 'true')).length === 1, `Gegenprobe: ${f.slice(GITHUB.length + 1)} ohne das Wegnehmen fällt nicht auf`);
}

console.log(`ci-test: ${checks - fails}/${checks} Prüfungen bestanden (${alle.length} Schritte, ${GEGEN.length + GEGEN_ANDERE.length} Gegenproben)`);
if (fails) process.exit(1);
