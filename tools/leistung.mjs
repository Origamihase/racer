// Leistung seit dem 17.12.2026 (#474, 2.2), zwei AB-Paare. Beide docs-Verzeichnisse müssen gebaut sein.
//   node tools/leistung.mjs ../dez17/docs docs > messung.jsonl
//   node tools/leistung.mjs ../dez17/docs docs --probe > probe.jsonl   (nur Funktion und Szenen prüfen)
//   node tools/leistung.mjs --tabelle messung.jsonl
//   node tools/leistung.mjs ../dez17/docs docs --flaeche > flaeche.jsonl
// Gegenprobe je Bild in flaeche: 0 voll oder 1 begrenzt, ms, Dreiecke, Aufrufe, begrenzte Kameras.
// Der erste Titel ist der Ladepark. Die übrigen Messungen laufen nach der Übergabe ans Cockpit.
// Werte in der Rohdatei je Bild in ms bis zum fertigen Bild, bis zum letzten Befehl, dazu Dreiecke und Zeichenaufrufe.
import { readFileSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { oeffne } from './lib/spielseite.mjs';
import { HALTE, stelle } from './lib/leistung-orte.mjs';
import { messen } from './lib/leistung-bilder.mjs';
import { flaeche } from './lib/leistung-flaeche.mjs';
import { tabelle } from './lib/leistung-tabelle.mjs';

const { positionals, values } = parseArgs({ options: { tabelle: { type: 'string' }, probe: { type: 'boolean' }, flaeche: { type: 'boolean' }, bilder: { type: 'string', default: '20' } }, allowPositionals: true });
if ([values.tabelle, values.probe, values.flaeche].filter(Boolean).length > 1) throw Error('Nur eine Messart auswählen');
if (values.tabelle) {
  console.log(tabelle(values.tabelle));
  process.exit(0);
}
const bilder = values.probe ? 1 : Number(values.bilder);
if (positionals.length !== 2 || !Number.isInteger(bilder) || bilder < 1) throw Error('Zwei gebaute docs-Verzeichnisse und eine positive ganze Bildzahl angeben');
const paar = positionals.map((d) => realpathSync(d));
if (realpathSync(join(paar[0], 'game.js')) === realpathSync(join(paar[1], 'game.js'))) throw Error('Beide Stände zeigen auf dieselbe Datei');
const referenz = new Map();

async function lauf(docs, runde, stand) {
  const s = await oeffne({ docs, fahrt: false, punkte: false, hud: true, keim: 17, breite: 640, hoehe: 360, datum: Date.UTC(2026, 9, 15, 12) });
  const ausgabe = (name, daten) => console.log(JSON.stringify({ runde, stand, name, ...daten }));
  try {
    const marken = await s.ev(() => {
      __MA.menus.h.setting('quality', 'hoch');
      return Object.fromEntries(['main', 'init', 'world', 'compiled', 'frame'].map((m) => [m, performance.getEntriesByName('ma:' + m)[0]?.startTime]));
    });
    if (!(marken.frame > 0)) throw Error('Die Marke für das erste Bild fehlt');
    const build = createHash('sha256').update(readFileSync(join(docs, 'game.js'))).digest('hex');
    ausgabe('Start', { ms: marken.frame, marken, build, browser: s.browser.version(), docs, probe: !!values.probe });
    for (const { name, ort = 'Erlensee', nurSpeicher = false } of HALTE) {
      if (values.flaeche && nurSpeicher) continue;
      const stelleIst = await s.ev(stelle, [name, ort]);
      const ortsmarke = JSON.stringify(stelleIst);
      if (referenz.has(name) && referenz.get(name) !== ortsmarke) throw Error(name + ' stimmt nicht überein. ' + referenz.get(name) + ' und ' + ortsmarke);
      referenz.set(name, ortsmarke);
      const n = nurSpeicher ? 1 : bilder;
      const warm = nurSpeicher || values.probe ? 0 : 4;
      const daten = values.flaeche ? await s.ev(flaeche) : await s.ev(messen, [n, warm]);
      if (s.fehler.length) throw Error(s.fehler.join('\n'));
      ausgabe(name, { stelle: stelleIst, nurSpeicher, ...daten });
      console.error(runde, stand, name, (daten.flaeche ?? daten.werte)[0].map(Math.round).join(' '));
      if (name === 'Ladepark') await s.losfahren();
    }
  } finally {
    await s.browser.close();
  }
}

for (let r = 1; r <= (values.probe || values.flaeche ? 1 : 2); r++) {
  await lauf(paar[0], r, 'alt');
  await lauf(paar[1], r, 'neu');
}
