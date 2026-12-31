// Startet alle Prüfstände parallel (je ein eigener Node-Prozess) und meldet am Ende, was durchfiel.
//   npm test                    – alle
//   npm test -- steer xxl       – nur Prüfstände, deren Name einen der Begriffe enthält
//   npm test -- =karte          – genau dieser Prüfstand (nicht auch flusskarte und reisekarte)
//   npm test -- --liste         – nur zeigen, welche es gibt (mit Begriffen: welche davon liefen)
//   npm test -- --betroffen origin/main  – Leser der geänderten Dateien zuerst, dann direkte und indirekte Importe
//   npm test -- --betroffen HEAD --liste – nur zeigen, was vom Arbeitsstand abhängt (auch neue Dateien)
//   PRUEF_JOBS=1 npm test       – nacheinander (Standard: so viele gleichzeitig wie CPU-Kerne)
//   PRUEF_ZEIT=600 npm test     – ein Prüfstand, der länger läuft (Sekunden, Standard 900), gilt als hängen geblieben
// Die Ausgabe eines Prüfstands erscheint nur, wenn er durchfällt; sonst eine Zeile mit der Laufzeit.
//
// Ein Prüfstand ist jede Datei tools/<name>-test.mjs: Sie läuft von selbst mit, in keiner Liste muss sie stehen
// (früher fügte jeder Pull Request seinen Namen an dieselbe Zeile an, und zwei offene stießen dort zusammen).
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Die langsamen zuerst, damit sie nicht am Ende allein laufen. Nur eine Reihenfolge: Wer hier fehlt, läuft danach.
// Geordnet nach der Dauer in der CI am 08.12.2026 (PR #166, 4 Kerne); stand ein langsamer hinten, lief er zuletzt allein
// und der Job dauerte gut zwei Minuten länger (CI-Prüfung, Befund 3). Neu geordnet nach Lauf 50193358303 (18.12.2026,
// 133 Prüfstände in 1120 s; Code-Audit 10, Befund P3): prost, brunnen, flusskarte, bausteine, stadttiefe und laden2
// standen mit 47 bis 79 s weit hinten; citykit (796 s, allein so lang wie der halbe Lauf) ist in fünf Teile geteilt
// (Befund P6: die Ortspläne in citykit-orte1 bis -orte4). Braucht ein Prüfstand, der hier fehlt oder weit
// hinten steht, länger als LANGSAM, sagt der Lauf am Ende, dass er nach vorn gehört.
// Lauf 51004238726 (22.12.2026, 181 Prüfstände in 1788 s): neu geordnet, elf standen zu weit hinten (vorbau 162 s, journey 298 s).
// Lauf 51133897131 (22.12.2026): ortsbau (169 s) und geld (70 s) nach vorn.
// 31.12.2026: Die vier neuen aus Runde 84 des Code-Audits 11 (versteckt, eingemauert, spalten und halt, 55 bis 125 s) stehen gleich hier.
const ZUERST = [
  'zielwahl', 'startorte', 'gehende', 'gehende2', 'gehende3', 'journey', 'verkehrski', 'ortsbau-stuecke', 'ortsbau', 'citykit-orte3', 'citykit-orte4', 'citykit-orte1', 'citykit-orte2', 'platzladen-orte', 'marktkauf', 'memeslive', 'baustellenschilder', 'fassaden',
  'versteckt', 'erdgeschoss', 'grossstadt', 'haeuser', 'eingemauert', 'spalten', 'halt', 'platzrand', 'ladeviertel', 'wahrzeichenblick', 'nachtlicht',
  'zwischenstopp', 'map', 'vorbau', 'ansagen', 'erlebnisse', 'erlebnisfluss', 'gluecksrad', 'auftakt', 'dauerlauf', 'kronen', 'geld', 'stopp', 'mitverkehr', 'xxl', 'citykit',
  'weihnachtsmarkt', 'koplanar', 'wiederholung', 'andenken', 'schilderjagd', 'platzsicht', 'nahansicht', 'brunnen', 'streamgags', 'brunnenhalt', 'raten', 'sprache', 'prost', 'brunnensicht', 'brunnenblick', 'fernziel', 'stadttiefe', 'laden2', 'reihen',
  'leine', 'heyomi', 'spielspass', 'flusskarte', 'lava', 'testlauf5', 'rubriken', 'taktgeber', 'wiper', 'bausteine', 'tafelplatz',
  'abspannzahlen', 'durchsicht', 'schilder', 'ortsbilder', 'ortschat', 'wertung', 'course', 'testlauf3', 'fangboden', 'hymne',
  'trip', 'winken2', 'testlauf4', 'testlauf6', 'album', 'wololo',
];
const LANGSAM = 45_000;
// Minuten, die der Job in der CI hat (timeout-minutes in ci.yml, ci-test vergleicht). Ab drei Vierteln davon sagt es der
// Lauf, solange er noch grün ist: Am 22.12.2026 war einer zwei Sekunden vor der Grenze fertig (damals 30 Minuten), die
// Rüttel-Probe lief am Tag davor hinein, und gemerkt hatte es niemand. Am 23.12.2026 hat er sich bei 35 und
// 37 von 45 gemeldet.
const JOBZEIT = 60;
// Die Rüttel-Probe hat doppelt so viel (timeout-minutes in ruettel.yml, ci-test vergleicht auch sie): Auf sie wartet
// niemand, und GitHubs Rechner sind bis zum Doppelten verschieden schnell. In der Nacht zum 22.12.2026 brauchten dieselben
// Prüfstände auf dem einen 22, auf dem anderen 42 Minuten – noch drei mehr, und die Nacht wäre ohne Ergebnis geblieben.
const NACHTZEIT = 90;
const GRENZE = process.env.RUETTEL ? NACHTZEIT : JOBZEIT;
// (Messwerkzeuge heißen nicht -test.mjs, etwa tools/fine-mess.mjs: So läuft hier nur, was bestehen muss.)

const hier = dirname(fileURLToPath(import.meta.url));
const da = readdirSync(hier).filter((f) => f.endsWith('-test.mjs')).map((f) => f.slice(0, -'-test.mjs'.length));
const ALLE = [...ZUERST.filter((n) => da.includes(n)), ...da.filter((n) => !ZUERST.includes(n)).sort()];
// Ein Name in der Reihenfolge ohne Datei: umbenannt oder gelöscht, und niemand hat es gemerkt.
const fehlt = ZUERST.filter((n) => !da.includes(n));
if (fehlt.length) {
  console.error(`In tools/pruefstaende.mjs (ZUERST) steht, was es nicht mehr gibt: ${fehlt.map((n) => `${n}-test.mjs`).join(', ')}`);
  process.exit(1);
}
const filter = process.argv.slice(2).filter((a) => a !== '--liste');
const index = filter.indexOf('--betroffen');
let auswahl;
if (index !== -1) {
  const [, basis] = filter.splice(index, 2);
  if (!basis || basis.startsWith('-') || filter.includes('--betroffen')) {
    console.error('Bitte eine Basis angeben, z. B. npm test -- --betroffen origin/main');
    process.exit(1);
  }
  const { geaenderteDateien } = await import('./lib/geaendert.mjs');
  const dateien = geaenderteDateien(basis, dirname(hier), { alteNamen: true });
  const { abhaengigkeiten } = await import('./lib/betroffen.mjs');
  auswahl = dateien.length ? abhaengigkeiten(ALLE)(dateien) : { betroffen: new Set(), leser: new Set() };
}
let liste = filter.length ? ALLE.filter((n) => filter.some((f) => (f.startsWith('=') ? n === f.slice(1) : n.includes(f)))) : ALLE;
if (auswahl && liste.length) {
  liste = liste.filter((n) => auswahl.betroffen.has(n));
  if (!liste.length) {
    if (!process.argv.includes('--liste')) console.log('Keine Prüfstände betroffen.');
    process.exit(0);
  }
}
if (process.env.PRUEF_TEIL) {
  const { aufteilen } = await import('./lib/aufteilung.mjs');
  liste = aufteilen(liste, process.env.PRUEF_TEIL);
  // Ein Prüfstand darf selbst Prüfstände starten. Die Auswahl gilt nur hier.
  delete process.env.PRUEF_TEIL;
}
if (!liste.length) {
  console.error(`Kein Prüfstand passt zu: ${filter.join(' ')}`);
  process.exit(1);
}
if (auswahl) liste.sort((a, b) => Number(auswahl.leser.has(b)) - Number(auswahl.leser.has(a)));
if (process.argv.includes('--liste')) {
  console.log(liste.join('\n'));
  process.exit(0);
}
const jobs = Math.max(1, Math.min(liste.length, Number(process.env.PRUEF_JOBS) || availableParallelism()));
const ZEIT = (Number(process.env.PRUEF_ZEIT) || 900) * 1000;
const sek = (ms) => `${(ms / 1000).toFixed(1)} s`;

function lauf(name) {
  return new Promise((fertig) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [join(hier, `${name}-test.mjs`)], { stdio: ['ignore', 'pipe', 'pipe'] });
    const aus = [];
    let haengt = false;
    // ein Prüfstand in einer Endlosschleife hielte sonst den ganzen Lauf bis zur Zeitgrenze der CI auf, ohne Namen
    const uhr = setTimeout(() => {
      haengt = true;
      p.kill('SIGKILL');
    }, ZEIT);
    p.stdout.on('data', (d) => aus.push(d));
    p.stderr.on('data', (d) => aus.push(d));
    p.on('close', (code, signal) => {
      clearTimeout(uhr);
      const text = Buffer.concat(aus).toString();
      fertig({ name, ok: code === 0 && !haengt, code: haengt ? `abgebrochen nach ${sek(ZEIT)}` : (code ?? signal), ms: Date.now() - t0, aus: text });
    });
  });
}

const t0 = Date.now();
if (auswahl) {
  const gruppe = (wert) => liste.filter((n) => auswahl.leser.has(n) === wert).join(', ') || '–';
  console.log('Lesen geänderte Dateien als Text: ' + gruppe(true));
  console.log('Geändert oder über Importe betroffen: ' + gruppe(false));
}
const offen = [...liste];
const ergebnisse = [];
console.log(`${liste.length} Prüfstände, ${jobs} gleichzeitig`);
await Promise.all(Array.from({ length: jobs }, async () => {
  while (offen.length) {
    const r = await lauf(offen.shift());
    ergebnisse.push(r);
    if (r.ok) console.log(`✓ ${r.name} (${sek(r.ms)})`);
    else console.log(`✗ ${r.name} (${sek(r.ms)}, Exit ${r.code})\n${r.aus.trimEnd()}\n`);
  }
}));

// (ein langsamer Prüfstand hinter schnellen: Er beginnt spät und läuft am Ende allein, die anderen Kerne warten)
const zuSpaet = ergebnisse.filter((r) => r.ms > LANGSAM && liste.indexOf(r.name) > ergebnisse.filter((x) => x.ms > r.ms).length + jobs);
for (const r of zuSpaet) {
  const text = `${r.name} brauchte ${sek(r.ms)}, steht aber weit hinten: in ZUERST (tools/pruefstaende.mjs) nach vorn stellen`;
  console.log(process.env.GITHUB_ACTIONS ? `::notice title=Reihenfolge der Prüfstände::${text}` : `Hinweis: ${text}`);
}

const minuten = (Date.now() - t0) / 60_000;
if (process.env.GITHUB_ACTIONS && minuten > 0.75 * GRENZE) {
  console.log(`::warning title=Zeitgrenze der Prüfstände::Der Lauf brauchte ${Math.round(minuten)} von ${GRENZE} Minuten des Jobs. Prüfstände teilen oder kürzen, sonst bricht ihn GitHub bald ab`);
}

const durch = ergebnisse.filter((r) => !r.ok);
console.log(`\n${ergebnisse.length - durch.length}/${ergebnisse.length} grün in ${sek(Date.now() - t0)}`);
if (durch.length) {
  console.log(`Durchgefallen: ${durch.map((r) => r.name).join(', ')}`);
  // (nicht process.exit: Das verwirft, was noch nicht im Rohr ist. Schrieb der letzte Prüfstand sehr viel, fehlte hier sein Name)
  process.exitCode = 1;
}
