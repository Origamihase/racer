// Startet alle Prüfstände parallel (je ein eigener Node-Prozess) und meldet am Ende, was durchfiel.
//   npm test                    – alle
//   npm test -- steer xxl       – nur Prüfstände, deren Name einen der Begriffe enthält
//   npm test -- --liste         – nur zeigen, welche es gibt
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
const ZUERST = [
  'geld', 'startorte', 'journey', 'testlauf3', 'citykit', 'xxl', 'stopp', 'streamgags', 'course', 'wiper', 'map', 'reihen', 'licht',
  'ansagen', 'laden2', 'trip', 'winken2', 'testlauf4', 'brunnen', 'rueckwaerts', 'verkehr', 'menues',
  'radar', 'zwischenstand', 'orbit', 'steer', 'shape', 'album', 'sicht', 'tipps', 'save', 'testlauf5', 'testlauf6', 'steckbrief', 'minus', 'ladepreis', 'fluesse', 'flusskarte', 'bruecken', 'ufer', 'landschaft', 'laden', 'spielspass', 'radio', 'brunnentexte', 'wertung', 'kamera', 'rubriken', 'spezialfolgen', 'autoqualitaet', 'anschluss', 'memeslive', 'sammlung',
];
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
if (process.argv.includes('--liste')) {
  console.log(ALLE.join('\n'));
  process.exit(0);
}
const filter = process.argv.slice(2);
const liste = filter.length ? ALLE.filter((n) => filter.some((f) => n.includes(f))) : ALLE;
if (!liste.length) {
  console.error(`Kein Prüfstand passt zu: ${filter.join(' ')}`);
  process.exit(1);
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

const durch = ergebnisse.filter((r) => !r.ok);
console.log(`\n${ergebnisse.length - durch.length}/${ergebnisse.length} grün in ${sek(Date.now() - t0)}`);
if (durch.length) {
  console.log(`Durchgefallen: ${durch.map((r) => r.name).join(', ')}`);
  process.exit(1);
}
