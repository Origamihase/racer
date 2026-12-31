// Welche Prüfstände ein Zweig ändert: Sie sind selbst neu oder geändert, oder sie laufen mit einem geänderten Helfer unter
// tools/ (stream-sim.mjs, lib/…), auch über einen anderen Helfer. Genau diese rüttelt die CI schon im Pull Request
// (tools/ruettel.mjs --geaendert, Job „Rüttel-Probe der geänderten Prüfstände“ in ci.yml).
// Bis 22.12.2026 rüttelte sie nur nachts, also nach dem Merge. In den sechs Nächten vom 17. bis 22.12.2026 war sie jedes Mal
// rot (Issue 236), und 14 von 15 Ausfällen kamen von Prüfständen, die seit der Nacht davor neu oder geändert waren.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const gitIn = (wurzel) => (...was) => execFileSync('git', was, { cwd: wurzel, encoding: 'utf8', maxBuffer: 1 << 26 }).split(was.includes('-z') ? '\0' : '\n').filter(Boolean);

/**
 * Dateien, die der Stand im Arbeitsordner gegenüber `basis` ändert, auch solche, die git noch nicht kennt.
 * Verglichen wird mit dem Abzweig von `basis`: Was dort inzwischen dazukam, ist keine Änderung dieses Zweigs.
 * Auch den alten Namen einer verschobenen Datei melden, wenn noch jemand daraus liest oder importiert.
 * -z liefert die Pfade wörtlich, auch bei Umlauten.
 */
export function geaenderteDateien(basis, wurzel = WURZEL, { alteNamen = false } = {}) {
  const git = gitIn(wurzel);
  const [abzweig] = git('merge-base', basis, 'HEAD');
  const namen = alteNamen ? ['--no-renames'] : [];
  return [...git('diff', '--name-only', '-z', ...namen, abzweig), ...git('ls-files', '-z', '--others', '--exclude-standard')];
}

/** Welche Zeilen der Datei er ändert, als Bereiche [von, bis]. Wo nur etwas wegfällt, ist es die Zeile davor. */
export function geaenderteZeilen(basis, datei, wurzel = WURZEL) {
  const git = gitIn(wurzel);
  const [abzweig] = git('merge-base', basis, 'HEAD');
  return git('diff', '-U0', abzweig, '--', datei).flatMap((zeile) => {
    const [, von, zahl = 1] = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(zeile) ?? [];
    return von ? [[+von, +von + Math.max(+zahl, 1) - 1]] : [];
  });
}

/** Namen der Prüfstände (ohne -test.mjs), die von einer der Dateien abhängen (Pfade ab der Wurzel des Repos). */
export function betroffenePruefstaende(dateien, wurzel = WURZEL) {
  const geaendert = new Set(dateien);
  /** Alle Dateien unter tools/, mit denen `datei` läuft, sie selbst eingeschlossen. */
  const mit = (datei, schon = new Set()) => {
    // (in Kommentaren steht auch, wie man einen Helfer einbindet, mit einem Pfad, den es von dort aus nicht gibt)
    if (schon.has(datei) || !existsSync(join(wurzel, datei))) return schon;
    schon.add(datei);
    const text = readFileSync(join(wurzel, datei), 'utf8');
    for (const [, ziel] of text.matchAll(/\b(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+\.mjs)['"]/g)) {
      const pfad = posix.join(posix.dirname(datei), ziel);
      if (pfad.startsWith('tools/')) mit(pfad, schon);
    }
    return schon;
  };
  return readdirSync(join(wurzel, 'tools'))
    .filter((f) => f.endsWith('-test.mjs') && [...mit(`tools/${f}`)].some((d) => geaendert.has(d)))
    .map((f) => f.slice(0, -'-test.mjs'.length))
    .sort();
}
