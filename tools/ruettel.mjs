// Rüttel-Probe: alle Prüfstände noch einmal, mit verschobenem Zufall (tools/lib/ruettel.mjs). Ein Prüfstand, der hier
// durchfällt, ist nur mit Glück grün: Die nächste fremde Änderung, die irgendwo einmal mehr würfelt, macht ihn rot,
// obwohl das Spiel in Ordnung ist (CI-Prüfung vom 08.12.2026: 11 von 25 roten Läufen seit 25.11. waren solche
// Fehlalarme). Läuft jede Nacht in GitHub Actions (.github/workflows/ruettel.yml), kein Pflicht-Check, und in jedem Pull
// Request mit den Prüfständen, die er ändert (ci.yml, Job „Rüttel-Probe der geänderten Prüfstände“).
//   npm run ruettel                 – K = 1, 2 und 3 nacheinander, alle Prüfstände
//   npm run ruettel -- 2            – nur K = 2
//   npm run ruettel -- 1 3 geld     – K = 1 und 3, nur Prüfstände mit „geld“ im Namen (wie npm test -- geld)
//   npm run ruettel -- --geaendert origin/main  – nur, was dieser Zweig seit main ändert (tools/lib/geaendert.mjs):
//                                     K = 1, 2 und 3, dazu so viele weitere, wie in eine Viertelstunde passen
// Was tun, wenn einer durchfällt: siehe tools/PRUEFEN.md, „Zufall“.
import { spawn } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { betroffenePruefstaende, geaenderteDateien } from './lib/geaendert.mjs';

const hier = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const nurGeaendert = args.indexOf('--geaendert');
const [, basis] = nurGeaendert < 0 ? [] : args.splice(nurGeaendert, 2);
const ks = args.filter((a) => /^\d+$/.test(a)).map(Number);
const filter = args.filter((a) => !/^\d+$/.test(a));
const K = ks.length ? ks : [1, 2, 3];
if (nurGeaendert >= 0) {
  if (!basis) {
    console.error('--geaendert braucht einen Stand zum Vergleichen, etwa: npm run ruettel -- --geaendert origin/main');
    process.exit(1);
  }
  const namen = betroffenePruefstaende(geaenderteDateien(basis));
  console.log(namen.length ? `Seit ${basis} neu oder geändert: ${namen.join(', ')}` : `Seit ${basis} ist kein Prüfstand neu oder geändert, nichts zu rütteln`);
  if (!namen.length) process.exit(0);
  filter.push(...namen.map((n) => `=${n}`));
}
// Bei wenigen geänderten Prüfständen ist nach 1, 2 und 3 noch Zeit, und die Nacht dreht bei jeder Änderung am Spiel neu:
// Wer in jedem zwanzigsten Lauf Pech hat, fällt mit drei Verschiebungen nur in jedem siebten Pull Request auf, sonst in
// irgendeiner Nacht danach. Mit --geaendert (ohne eigene K) kommen deshalb weitere dazu, solange noch eine ganze in diese
// Minuten passt, gerechnet mit der längsten bisher; höchstens bis K = BIS_K. (Issue 236, 23.12.2026)
const MINUTEN = Number(process.env.RUETTEL_MINUTEN ?? 15);
const BIS_K = 40;
const preload = `--import=${pathToFileURL(join(hier, 'lib', 'ruettel.mjs')).href}`;

function runde(k) {
  return new Promise((fertig) => {
    const env = { ...process.env, RUETTEL: String(k), NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} ${preload}`.trim() };
    const p = spawn(process.execPath, [join(hier, 'pruefstaende.mjs'), ...filter], { env, stdio: ['ignore', 'pipe', 'inherit'] });
    let aus = '';
    p.stdout.on('data', (d) => {
      aus += d;
      process.stdout.write(d);
    });
    p.on('close', (code) => {
      const m = aus.match(/^Durchgefallen: (.*)$/m);
      fertig({ k, ok: code === 0, durch: m ? m[1].split(', ') : code === 0 ? [] : ['(Lauf abgebrochen)'] });
    });
  });
}

const ergebnis = [];
const beginn = performance.now();
let laengste = 0;
async function ruettle(k) {
  console.log(`\n=== Rüttel ${k}: jeder Würfel wirft vorher ${k}× weg ===`);
  const t = performance.now();
  ergebnis.push(await runde(k));
  laengste = Math.max(laengste, performance.now() - t);
}
for (const k of K) await ruettle(k);
if (nurGeaendert >= 0 && !ks.length) {
  for (let k = Math.max(...K) + 1; k <= BIS_K && performance.now() - beginn + laengste <= MINUTEN * 60_000; k++) await ruettle(k);
}

const zeilen = ergebnis.map((r) => `| ${r.k} | ${r.ok ? 'alle grün' : r.durch.join(', ')} |`);
const text = ['## Rüttel-Probe', '', '| Verschoben um | Durchgefallen |', '| --- | --- |', ...zeilen, ''].join('\n');
console.log(`\n${text}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
const glueck = [...new Set(ergebnis.flatMap((r) => r.durch))];
if (glueck.length) {
  const msg = `Nur mit Glück grün: ${glueck.join(', ')} – siehe tools/PRUEFEN.md, „Zufall“`;
  console.log(process.env.GITHUB_ACTIONS ? `::error title=Rüttel-Probe::${msg}` : msg);
  process.exit(1);
}
