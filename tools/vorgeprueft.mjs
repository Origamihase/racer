// Nur für den Push des Merge-Commits auf main. Der Checkout braucht beide Eltern (fetch-depth: 2).
// Alle Abfragen sind lesend. Bei jedem Zweifel prüfen wir den neuen Stand vollständig.
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fehlendePflicht } from './pflicht-checks.mjs';

// Dieselben sechs Pflichtnamen im Branch-Schutz. Auch die Teilprüfungen müssen von der
// GitHub-App ihres Sammeljobs stammen, im selben Lauf erfolgreich und vollständig sein.
export const TEILE = {
  'Build und Prüfstände': ['Prüfstände 1/3', 'Prüfstände 2/3', 'Prüfstände 3/3', 'Facecam-Meldung'],
  'Welt-Probe': ['Rundfahrt neuer Stand', 'Rundfahrt Basis'],
  'Szenen-Probe': ['Szenen und Brunnen', 'Erlebnisse 1/2', 'Erlebnisse 2/2'],
};

const workflow = '.github/workflows/ci.yml';
const sha = (s) => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
const gruen = (c) => c.status === 'completed' && c.conclusion === 'success';

/** Hat genau dieser PR mit genau diesem Inhalt alle von main verlangten Prüfungen bestanden? */
export function vorgeprueft({ ereignis, ref, repo, kopf, vorher, git, api, ci }) {
  if (ereignis !== 'push' || ref !== 'refs/heads/main' || !repo || !sha(kopf) || !sha(vorher)) return false;
  const [basis, pr, weitere] = git('log', '-1', '--format=%P').split(' ');
  if (weitere || basis !== vorher || !sha(pr) || git('rev-parse', 'HEAD') !== kopf) return false;
  const inhalt = git('rev-parse', 'HEAD^{tree}');
  if (!sha(inhalt) || inhalt !== git('rev-parse', 'HEAD^2^{tree}')) return false;

  // Die CI eines PR läuft auf einem Probe-Merge. Darum muss auch die Basis der tatsächlich gemergten
  // Änderung stimmen. Ein Push mit demselben Inhalt aus einem anderen Zweig genügt nicht.
  const pulls = api('commits/' + kopf + '/pulls');
  if (pulls.length !== 1) return false;
  const [p] = pulls;
  if (!p.merged_at || p.merge_commit_sha !== kopf || p.base.ref !== 'main' || p.base.sha !== basis
    || p.head.sha !== pr || !p.head.ref || p.base.repo.full_name !== repo || p.head.repo.full_name !== repo) return false;

  const schutz = api('branches/main').protection.required_status_checks;
  const { contexts, checks } = schutz;
  if (!contexts.length || fehlendePflicht(ci, contexts).length || checks.length !== contexts.length
    || new Set(contexts).size !== contexts.length) return false;

  // Alle Ergebnisse müssen aus demselben erfolgreichen Lauf der CI dieses Repos kommen. Keine
  // Mischung aus verschiedenen Läufen und keine gleichnamige Meldung eines anderen Dienstes.
  const lauf = api('actions/workflows/ci.yml/runs?event=pull_request&head_sha=' + pr + '&per_page=2');
  if (lauf.total_count !== 1 || lauf.workflow_runs.length !== 1) return false;
  const [r] = lauf.workflow_runs;
  if (!gruen(r) || r.path !== workflow || r.event !== 'pull_request' || r.head_sha !== pr
    || r.head_branch !== p.head.ref || r.head_repository.full_name !== repo || r.repository.full_name !== repo
    || !Number.isSafeInteger(r.check_suite_id)) return false;
  const liste = api('commits/' + pr + '/check-runs?per_page=100');
  if (liste.total_count !== liste.check_runs.length) return false;
  function bestanden(name, quelle) {
    const treffer = liste.check_runs.filter((c) => c.name === name);
    if (!Number.isSafeInteger(quelle?.app_id) || treffer.length !== 1) return false;
    const [c] = treffer;
    return gruen(c) && c.head_sha === pr && c.check_suite.id === r.check_suite_id
      && c.app.slug === 'github-actions' && c.app.id === quelle.app_id;
  }
  return contexts.every((name) => {
    const quelle = checks.find((c) => c.context === name);
    return bestanden(name, quelle) && (Object.hasOwn(TEILE, name) ? TEILE[name].every((t) => bestanden(t, quelle)) : true);
  });
}

/** Fehlende Berechtigung, abgelaufene Anfrage oder geänderte Antwortform: voller Lauf. */
export function uebernehmen(daten) {
  try {
    return vorgeprueft(daten);
  } catch {
    return false;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const { GITHUB_EVENT_NAME: ereignis, GITHUB_REF: ref, GITHUB_REPOSITORY: repo, GITHUB_SHA: kopf, VORHER: vorher } = process.env;
  const ausgabe = (befehl, ...args) => execFileSync(befehl, args, { encoding: 'utf8', timeout: 15000 }).trim();
  const ja = uebernehmen({
    ereignis, ref, repo, kopf, vorher,
    git: (...args) => ausgabe('git', ...args),
    api: (pfad) => JSON.parse(ausgabe('gh', 'api', 'repos/' + repo + '/' + pfad)),
    ci: readFileSync(workflow, 'utf8'),
  });
  console.log(ja ? 'ja' : 'nein');
}
