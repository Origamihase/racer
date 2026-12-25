// plan/INHALTE.md sperrt beide Aufzeichnungen vollständig, unabhängig von der einzelnen Markierung.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { quellenAmOrt } from './lib/beleg-orte.mjs';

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

// In der Ortsliste steht bei beiden Torfhaus-Videos nur die Hauptgemeinde.
const torf = execFileSync(process.execPath, [werkzeug, '--ort', 'Torfhaus', 'Transrapid'], { encoding: 'utf8' });
assert.match(torf, /youtu\.be\/qZpPanLJ5TY\?t=9065\b/, 'Die Limoflasche gehört nach Torfhaus');
const { orte, v } = JSON.parse(readFileSync(new URL('../backrooms/wissensarchiv/youtube/seite/archiv.json', import.meta.url), 'utf8'));
for (const [ort, id] of [
  ['TORFHAUS', 'qZpPanLJ5TY'], ['Torfhaus', 'w:07.12.2017 Torfhaus'],
  ['Prora', 'GxoBgkmQ68M'], ['Bad Godesberg', 'vi9jLkqra8A'], ['godesberg', 'DzLLyDbcqIA'],
  ['Bonn', 'vi9jLkqra8A'], ['Frankfurt (Oder)', 'w:Frankfurt (Oder)'],
]) assert.ok(quellenAmOrt(ort, orte, v).has(id), ort + ' fehlt bei ' + id);

const quelle = (name) => ({ 0: 'Torfhaus, Prora und Bad Godesberg', 7: name });
const probe = {
  gemeinde: quelle('Clausthal-Zellerfeld'), reise: quelle('Binz'), stadt: quelle('Bonn'),
  teil: quelle('Binz (Prora)'), land: quelle('Konstanz, Kreuzlingen (Deutschland, Schweiz)'),
  reihen: quelle('Sinsheim (Reihen)'), ohne: [],
};
const suche = (ort) => [...quellenAmOrt(ort, { Binz: ['reise', 'teil'] }, probe)];
assert.deepEqual(suche('Prora'), ['teil']);
assert.deepEqual(suche('Binz'), ['reise', 'teil']);
assert.deepEqual(suche('Sinsheim-Reihen'), ['reihen']);
for (const ort of ['Torfhaus', 'Bad Godesberg', 'Schweiz']) assert.deepEqual(suche(ort), []);
console.log('✓ Ortsteile aus dem Ortsfeld gefunden, ohne Treffer allein aus Hauptort oder Titel');
// Nur den Ortsnamen erweitern. „Essen“ ist kein Treffer in „Hessen“, „Fulda“ kein Ortsteil von Rex.
const zusatz = { b: quelle('Borken (Hessen)'), w: quelle('Walldorf'), r: quelle('Rex') };
for (const ort of ['Essen', 'Fulda', 'Hessen']) assert.equal(quellenAmOrt(ort, {}, zusatz).size, 0, 'Unzutreffende Erweiterung für ' + ort);
assert.deepEqual([...quellenAmOrt('Borken (Hessen)', {}, zusatz)], ['b']);
