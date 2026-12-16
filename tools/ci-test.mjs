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
// node tools/ci-test.mjs
import { readdirSync, readFileSync } from 'node:fs';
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

const ORDNER = join(dirname(fileURLToPath(import.meta.url)), '..', '.github', 'workflows');

/**
 * Die Schritte eines Workflows (nach der Einrückung, wie die Workflows hier geschrieben sind: Jobs mit 2, ihre
 * Schlüssel mit 4, Schritte mit 6 Leerzeichen und „- “): [{ job, name, if, uses, run, timeout }].
 */
function schritte(text) {
  const out = [];
  let job = null;
  let inJobs = false;
  let inSteps = false;
  let cur = null;
  let runBlock = false;
  for (const zeile of text.split('\n')) {
    if (/^\s*#/.test(zeile) || !zeile.trim()) continue;
    const ein = zeile.search(/\S/);
    if (ein === 0) {
      inJobs = /^jobs:\s*$/.test(zeile);
      inSteps = false;
      cur = null;
      continue;
    }
    if (inJobs && ein === 2) {
      job = zeile.trim().replace(/:$/, '');
      inSteps = false;
      cur = null;
      continue;
    }
    if (inJobs && ein === 4) {
      inSteps = /^steps:\s*$/.test(zeile.trim());
      cur = null;
      continue;
    }
    if (!inSteps) continue;
    let rest;
    if (ein === 6 && zeile.trimStart().startsWith('- ')) {
      cur = { job, name: '', if: '', uses: '', run: '', timeout: null };
      out.push(cur);
      rest = zeile.trimStart().slice(2);
      runBlock = false;
    } else if (ein === 8 && cur) {
      rest = zeile.trim();
      runBlock = false;
    } else {
      if (cur && runBlock) cur.run += '\n' + zeile.trim();
      continue;
    }
    const m = /^([\w-]+):\s*(.*)$/.exec(rest);
    if (!m) continue;
    const [, key, wert] = m;
    if (key === 'name') cur.name = wert;
    else if (key === 'if') cur.if = wert;
    else if (key === 'uses') cur.uses = wert;
    else if (key === 'timeout-minutes') cur.timeout = Number(wert);
    else if (key === 'run') {
      cur.run = wert === '|' ? '' : wert;
      runBlock = wert === '|';
    }
  }
  return out;
}

const alle = [];
for (const datei of readdirSync(ORDNER).filter((f) => /\.ya?ml$/.test(f))) {
  for (const s of schritte(readFileSync(join(ORDNER, datei), 'utf8'))) alle.push({ ...s, datei });
}
const wer = (s) => `${s.datei}, Job ${s.job}, Schritt „${s.name || s.uses || s.run.split('\n')[0]}“`;
for (const s of alle) {
  const immer = /\balways\(\)/.test(s.if);
  const auchNachRot = immer || /!\s*cancelled\(\)/.test(s.if) || /\bfailure\(\)/.test(s.if);
  if (immer) {
    ok(/^actions\/upload-artifact@/.test(s.uses), `${wer(s)}: \`if: ${s.if}\` läuft auch nach einem Abbruch (neuer Push, Zeitgrenze des Jobs) weiter – always() nur zum Hochladen von Artefakten, sonst \`if: \${{ !cancelled() }}\``);
  }
  if (auchNachRot && /\bnpm run\b/.test(s.run)) {
    ok(s.timeout > 0, `${wer(s)}: läuft auch nach einem roten Schritt (\`if: ${s.if}\`), hat aber keine eigene Zeitgrenze (timeout-minutes)`);
  }
}
// (gegen einen Leser, der nichts findet: die bekannten Schritte müssen darunter sein)
const name = (t) => alle.find((s) => s.name.startsWith(t));
ok(alle.length > 40, `nur ${alle.length} Schritte in den Workflows gelesen`);
for (const t of ['Pedal-Probe', 'Flimmern in Schritttempo']) {
  const s = name(t);
  ok(!!s && s.if !== '' && /npm run/.test(s.run), `Schritt „${t}“ nicht gefunden oder ohne Bedingung (${JSON.stringify(s)})`);
}
ok(alle.filter((s) => /\balways\(\)/.test(s.if)).length >= 3, 'die Schritte zum Hochladen mit always() fehlen im Gelesenen');

console.log(`ci-test: ${checks - fails}/${checks} Prüfungen bestanden (${alle.length} Schritte)`);
if (fails) process.exit(1);
