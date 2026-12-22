// Die Listen zum Nachlesen neu schreiben, jeder Text mit Anlass und Fundstelle: node tools/aufschriften-liste.mjs
//   plan/AUFSCHRIFTEN.md (Fahrzeuge, Gebäude, Banner) · plan/SPENDENTEXTE.md (Spendentexte und Berufe)
import { writeFileSync } from 'node:fs';
import { tabelle as aufschriften } from './lib/aufschriften-liste.mjs';
import { tabelle as spendentexte } from './lib/spendentexte-liste.mjs';

for (const [datei, inhalt] of [['plan/AUFSCHRIFTEN.md', aufschriften()], ['plan/SPENDENTEXTE.md', spendentexte()]]) {
  writeFileSync(new URL('../' + datei, import.meta.url), inhalt);
  console.log(datei + ' geschrieben');
}
