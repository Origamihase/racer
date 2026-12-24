// Die Listen zum Nachlesen neu schreiben, jeder Text mit Anlass und Fundstelle: node tools/aufschriften-liste.mjs
//   plan/AUFSCHRIFTEN.md (Fahrzeuge, Gebäude, Banner) · plan/SPENDENTEXTE.md (Spendentexte und Berufe) ·
//   plan/FUNDSTUECKE.md (Mysterybox, Paket, Mitleidskäufe, Scambetrugstüte, Megafon)
import { writeFileSync } from 'node:fs';
import { tabelle as aufschriften } from './lib/aufschriften-liste.mjs';
import { tabelle as fundstuecke } from './lib/fundstuecke-liste.mjs';
import { tabelle as spendentexte } from './lib/spendentexte-liste.mjs';

for (const [datei, inhalt] of [['plan/AUFSCHRIFTEN.md', aufschriften()], ['plan/SPENDENTEXTE.md', spendentexte()], ['plan/FUNDSTUECKE.md', fundstuecke()]]) {
  writeFileSync(new URL('../' + datei, import.meta.url), inhalt);
  console.log(datei + ' geschrieben');
}
