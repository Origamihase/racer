// plan/AUFSCHRIFTEN.md neu schreiben (jede Aufschrift im Spiel mit Anlass und Fundstelle): node tools/aufschriften-liste.mjs
import { writeFileSync } from 'node:fs';
import { tabelle } from './lib/aufschriften-liste.mjs';

writeFileSync(new URL('../plan/AUFSCHRIFTEN.md', import.meta.url), tabelle());
console.log('plan/AUFSCHRIFTEN.md geschrieben');
