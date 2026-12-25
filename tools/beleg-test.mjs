// plan/INHALTE.md sperrt beide Aufzeichnungen vollständig, unabhängig von der einzelnen Markierung.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const werkzeug = fileURLToPath(new URL('./beleg.mjs', import.meta.url));
const ausgabe = execFileSync(process.execPath, [werkzeug, 'Auschwitz', '--nr', '1000'], { encoding: 'utf8' });
const treffer = ausgabe.trim().split('\n\n');
const ende = treffer.pop();
assert.equal(ende, `${treffer.length} von ${treffer.length} Treffern`);
const sperre = '⛔ nicht ins Spiel · ';
const ersterGesperrter = treffer.findIndex((t) => t.startsWith(sperre));
assert.ok(ersterGesperrter > 0 && treffer.slice(ersterGesperrter).every((t) => t.startsWith(sperre)), 'Freie Belege vor gesperrten anzeigen');
for (const id of ['fssRLdvwYOA', 'qbkuRuKslQg']) {
  const film = treffer.filter((t) => t.includes(`\n  https://youtu.be/${id}`));
  assert.ok(film.some((t) => t.includes('Gag · ')), `Fehlende Gegenprobe bei ${id}`);
  assert.equal(film.filter((t) => t.startsWith(sperre)).length, film.length, `Ganzes Video sperren, auch unmarkierte Einträge in ${id}`);
}
// Das gleiche Suchwort findet auch andere Quellen. Deren eigene Markierungen müssen erhalten bleiben.
const andere = treffer.filter((t) => !/youtu\.be\/(fssRLdvwYOA|qbkuRuKslQg)/.test(t));
assert.ok(andere.some((t) => !t.startsWith(sperre)), 'Das Suchwort allein sperrt keinen Beleg');
assert.ok(andere.some((t) => t.startsWith(sperre)), 'Einzeln gesperrte Belege bleiben gesperrt');
console.log('✓ Belegsuche warnt bei beiden vollständigen Aufzeichnungen und bei einzeln gesperrten Einträgen');
