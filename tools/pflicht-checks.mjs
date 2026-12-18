// Ist jeder Job, an dem Pages hängt, ein Pflicht-Check im Branch-Schutz von main? (Code-Audit 11, Befund D3, 19.12.2026)
// Die Szenen-Probe hielt Pages auf (ci.yml, Job pages, needs), war aber kein Pflicht-Check: Ein Pull Request mit roter
// Szenen-Probe ließ sich mergen, danach war sie auf main rot, und Pages blieb bei jedem weiteren Merge stehen, bis jemand
// die Szenen reparierte. Den Branch-Schutz ändert nur der Eigentümer (Settings → Branches); dieser Schritt der CI sagt,
// wenn er nicht mehr zu ci.yml passt.
//   PFLICHT_KONTEXTE="$(gh api repos/<repo>/branches/main --jq '.protection.required_status_checks.contexts // [] | .[]')" \
//     node tools/pflicht-checks.mjs
// Im Pull Request (GITHUB_EVENT_NAME=pull_request) endet es mit Exit 1, wenn einer fehlt – vor dem Merge, wo es noch
// nichts aufhält. Auf main nur ein Hinweis: Ein roter Schritt hielte dort selbst Pages auf.
// tools/ci-test.mjs prüft die Rechnung offline (mit der Liste des Branch-Schutzes vom 18.12.2026, ohne Szenen-Probe).
import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Die Jobs eines Workflows (Einrückung wie in ci.yml: Jobs mit 2, ihre Schlüssel mit 4): { key: { name, needs, text } }. */
export function jobsVon(text) {
  const jobs = {};
  let inJobs = false;
  let cur = null;
  for (const z of text.split('\n')) {
    if (/^\S/.test(z)) {
      inJobs = /^jobs:\s*$/.test(z);
      cur = null;
      continue;
    }
    if (!inJobs) continue;
    let m;
    if ((m = /^ {2}([\w-]+):\s*$/.exec(z))) {
      cur = jobs[m[1]] = { name: m[1], needs: [], text: '' };
      continue;
    }
    if (!cur) continue;
    cur.text += z + '\n';
    if ((m = /^ {4}name:\s*(.+?)\s*$/.exec(z))) cur.name = m[1].replace(/^(['"])(.*)\1$/, '$2');
    if ((m = /^ {4}needs:\s*\[(.*)\]\s*$/.exec(z))) cur.needs = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    else if ((m = /^ {4}needs:\s*([\w-]+)\s*$/.exec(z))) cur.needs = [m[1]];
  }
  return jobs;
}

/** Die Namen der Jobs, an denen Pages hängt, die nicht unter den Pflicht-Checks (kontexte) stehen. */
export function fehlendePflicht(ciText, kontexte) {
  const jobs = jobsVon(ciText);
  const pages = Object.values(jobs).filter((j) => /uses:\s*actions\/deploy-pages@/.test(j.text));
  if (pages.length !== 1) throw new Error(`ci.yml: ${pages.length} Jobs veröffentlichen auf Pages (erwartet genau einer)`);
  return pages[0].needs.map((k) => jobs[k]?.name ?? k).filter((n) => !kontexte.includes(n));
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  const kontexte = (process.env.PFLICHT_KONTEXTE || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const fehlt = fehlendePflicht(ci, kontexte);
  if (!fehlt.length) {
    console.log(`Pflicht-Checks im Branch-Schutz: alle ${kontexte.length} da, an denen Pages hängt`);
  } else {
    const text = `Pages wartet auf ${fehlt.map((n) => `„${n}“`).join(', ')}, das ist aber kein Pflicht-Check im Branch-Schutz von main (Pflicht: ${kontexte.join(', ') || 'keine'}). Ein Pull Request mit rotem Check „${fehlt[0]}“ ließe sich mergen und hielte danach Pages auf – bitte unter Settings → Branches → main → „Require status checks“ eintragen.`;
    if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
      console.log(`::error::${text}`);
      process.exit(1);
    }
    console.log(`::warning::${text}`);
  }
}
