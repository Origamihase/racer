// Wächter der festen Uhr (Audit 4, Befund 3): Jeder Prüfstand, der ein Game baut, gibt ihm die feste Uhr der
// Prüfstände (tools/lib/pruefuhr.mjs) oder eine eigene mit (ctx.uhr). Sonst nimmt Game.start die echte Uhrzeit, sät
// daraus Gags, Memes und Stammgäste, und der Prüfstand läuft jedes Mal anders (geld-test fiel so ab und zu durch).
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = dirname(fileURLToPath(import.meta.url));
const fehler = [];
let n = 0;
const pruefe = (name, text) => {
  const re = /new Game\(\{([\s\S]{0,400})/g;
  let m;
  const out = [];
  while ((m = re.exec(text))) {
    n++;
    if (!/^\s*uhr\s*:/.test(m[1])) out.push(`${name}: new Game({ … }) ohne uhr (Zeile ${text.slice(0, m.index).split('\n').length})`);
  }
  return out;
};
for (const f of readdirSync(HIER).filter((f) => f.endsWith('.mjs') && f !== 'pruefuhr-test.mjs')) fehler.push(...pruefe(f, readFileSync(join(HIER, f), 'utf8')));
// Gegenprobe: ohne uhr schlägt der Wächter an
const gegen = pruefe('gegenprobe', 'const g = new Game({\n  traffic: loose(),\n});');
if (gegen.length !== 1) fehler.push('Gegenprobe: ein Game ohne uhr fiel nicht auf');
if (n < 10) fehler.push(`nur ${n} Stellen mit new Game gefunden – sucht das Muster noch richtig?`);
for (const f of fehler) console.log(`FEHLER: ${f}`);
if (fehler.length) process.exit(1);
console.log(`pruefuhr-test: ${n - 1} Stellen mit new Game, alle mit fester Uhr`);
