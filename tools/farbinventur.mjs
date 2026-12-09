// Farbinventur, Paket P0 des Umbaus zu „Stylized 3D“: Welche Farbwerte stehen im Quelltext von Welt, Modellen und
// Cockpit, wie viele davon sind Werte der Palette (src/world/kit/palette.js), wie viele sind fast schwarz, fast weiß oder
// sehr satt, und in welchen Dateien sammeln sich die Ausreißer. Grundlage war die Analyse der Phase 1 (09.12.2026:
// 3.482 Werte 0xRRGGBB, davon nur ein kleiner Teil aus der Palette); später hält eine Sperrklinke in regeln-test fest,
// dass der Anteil außerhalb der Palette nicht wächst (Paket P10).
//
//   npm run farbinventur                   Übersicht
//   npm run farbinventur -- --json DATEI   dazu alle Zahlen als JSON
//
// Gezählt werden sechsstellige Hex-Werte: 0xRRGGBB (Bausteine, Materialien, Lichter) und '#rrggbb' in Texten
// (Zeichnungen auf Canvas). Nicht gezählt: Farben aus Zahlen (setRGB, Listen wie GRASS_RGB) und rgb()- oder
// hsl()-Texte. Schilder, Markierungen, Leuchten und Anzeigen stehen mit in der Liste; sie sind im Styleguide von der
// Palette ausgenommen, die Inventur zeigt sie trotzdem, damit nichts unbemerkt dazukommt. Nicht gezählt: der Stilfilter
// selbst (src/world/kit/stil.js, seine Tabelle alter Palettenwerte). Seit Paket P2 zählt als „folgt der Palette“ auch
// ein alter Palettenwert, den der Stilfilter auf den neuen umzieht.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { oklab, farbton } from './lib/stilmass.mjs';
import { UMZUG } from '../src/world/kit/stil.js';

const WURZEL = new URL('..', import.meta.url).pathname;
// dieselben Orte wie in der Phase 1: was die Welt, die Fahrzeuge, das Cockpit und ihre Texturen färbt
export const ORTE = ['src/world', 'src/models', 'src/cockpit', 'src/fx', 'src/scenes', 'src/textures.js'];
const PALETTE = 'src/world/kit/palette.js';
const FILTER = 'src/world/kit/stil.js';
const HEX = /0x([0-9a-fA-F]{6})\b/g;
const TEXT = /['"`]#([0-9a-fA-F]{6})\b/g;

const i = process.argv.indexOf('--json');
const JSON_AUS = i > 0 ? process.argv[i + 1] : null;

function dateien(p) {
  const voll = join(WURZEL, p);
  if (statSync(voll).isFile()) return [voll];
  return readdirSync(voll, { recursive: true })
    .filter((f) => f.endsWith('.js'))
    .map((f) => join(voll, f))
    .filter((f) => relative(WURZEL, f) !== FILTER)
    .sort();
}

/** Alle Farbwerte: [{ datei, art ('0x' | '#'), wert (Zahl), L, C, h }]. */
export function inventur() {
  const out = [];
  const lab = new Float64Array(3);
  for (const ort of ORTE) {
    for (const f of dateien(ort)) {
      const text = readFileSync(f, 'utf8');
      const datei = relative(WURZEL, f);
      for (const [re, art] of [[HEX, '0x'], [TEXT, '#']]) {
        for (const m of text.matchAll(re)) {
          const wert = parseInt(m[1], 16);
          oklab((wert >> 16) & 255, (wert >> 8) & 255, wert & 255, lab);
          out.push({ datei, art, wert, L: lab[0], C: Math.hypot(lab[1], lab[2]), h: farbton(lab[1], lab[2]) });
        }
      }
    }
  }
  return out;
}

const alle = inventur();
const palette = new Set([...readFileSync(join(WURZEL, PALETTE), 'utf8').matchAll(HEX)].map((m) => parseInt(m[1], 16)));
const anteil = (liste, f) => {
  const n = liste.filter(f).length;
  return { n, anteil: liste.length ? n / liste.length : 0 };
};
const zeile = (titel, { n, anteil: a }) => `  ${titel.padEnd(44)} ${String(n).padStart(5)}  (${(a * 100).toFixed(1).replace('.', ',')} %)`;
const gruen = (x) => x.h > 110 && x.h < 160 && x.C > 0.05;
const extrem = (x) => x.C > 0.17 || x.L < 0.2;

const bericht = { orte: ORTE, arten: {} };
const md = [];
for (const art of ['0x', '#']) {
  const liste = alle.filter((x) => x.art === art);
  const ausser = liste.filter((x) => !x.datei.endsWith('palette.js'));
  const gruene = liste.filter(gruen);
  const z = {
    werte: liste.length,
    verschieden: new Set(liste.map((x) => x.wert)).size,
    fastSchwarz: anteil(liste, (x) => x.L < 0.2),
    sehrDunkel: anteil(liste, (x) => x.L < 0.3),
    fastWeiss: anteil(liste, (x) => x.L > 0.96),
    sehrSatt: anteil(liste, (x) => x.C > 0.17),
    satt: anteil(liste, (x) => x.C > 0.13),
    gruen: { ...anteil(liste, gruen), C: gruene.length ? gruene.reduce((a, x) => a + x.C, 0) / gruene.length : null },
    // Werte außerhalb von palette.js, die genau einen Wert der Palette treffen oder ein alter Palettenwert sind, den der
    // Stilfilter auf den neuen umzieht
    ausPalette: { ...anteil(ausser, (x) => palette.has(x.wert) || UMZUG.has(x.wert)), von: ausser.length },
  };
  const jeDatei = {};
  for (const x of liste.filter(extrem)) jeDatei[x.datei] = (jeDatei[x.datei] || 0) + 1;
  z.ausreisser = Object.entries(jeDatei)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  bericht.arten[art] = z;
  md.push(
    art === '0x' ? `Farbwerte 0xRRGGBB (Bausteine, Materialien, Lichter): ${z.werte}, davon ${z.verschieden} verschiedene` : `Farbwerte '#rrggbb' in Texten (Zeichnungen auf Canvas): ${z.werte}, davon ${z.verschieden} verschiedene`,
    zeile('fast schwarz (L unter 0,20)', z.fastSchwarz),
    zeile('sehr dunkel (L unter 0,30)', z.sehrDunkel),
    zeile('fast weiß (L über 0,96)', z.fastWeiss),
    zeile('sehr satt (C über 0,17)', z.sehrSatt),
    zeile('satt (C über 0,13)', z.satt),
    zeile('Grüntöne (110 bis 160°, C über 0,05)', z.gruen) + (z.gruen.C === null ? '' : `, mittlere Buntheit ${z.gruen.C.toFixed(3).replace('.', ',')}`),
    zeile(`folgt der Palette (von ${z.ausPalette.von} außerhalb)`, z.ausPalette),
    `  Dateien mit den meisten Ausreißern (C über 0,17 oder L unter 0,20): ${z.ausreisser.map(([f, n]) => `${f.replace(/^src\//, '')} ${n}`).join(', ') || 'keine'}`,
    '',
  );
}
const verweise = ORTE.flatMap(dateien).reduce((a, f) => a + (readFileSync(f, 'utf8').match(/\bPAL\.[A-Za-z]+/g) || []).length, 0);
bericht.verweisePAL = verweise;
md.push(`Verweise auf die Palette (PAL.…): ${verweise}`);
console.log(`Farbinventur (${ORTE.join(', ')})\n\n${md.join('\n')}`);
if (JSON_AUS) writeFileSync(JSON_AUS, JSON.stringify(bericht, null, 1) + '\n');
