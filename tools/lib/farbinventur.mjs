// Farbinventur des Quelltexts (Paket P0 des Umbaus zu „Stylized 3D“), gemeinsam für tools/farbinventur.mjs (Übersicht)
// und die Sperrklinke der Palette in tools/regeln-test.mjs (Paket P10): welche Farbwerte im Quelltext von Welt,
// Modellen und Cockpit stehen und ob sie der Palette folgen. Was gezählt wird und was nicht, steht in
// tools/farbinventur.mjs.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { oklab, farbton } from './stilmass.mjs';
import { UMZUG } from '../../src/world/kit/stil.js';

const WURZEL = new URL('../..', import.meta.url).pathname;
// dieselben Orte wie in der Phase 1: was die Welt, die Fahrzeuge, das Cockpit und ihre Texturen färbt
export const ORTE = ['src/world', 'src/models', 'src/cockpit', 'src/fx', 'src/scenes', 'src/textures.js'];
export const PALETTE = 'src/world/kit/palette.js';
// Der Stilfilter und die gemessenen Brunnentöne (brunnenton.js) färben nichts
const AUSSEN_VOR = ['src/world/kit/stil.js', 'src/world/kit/brunnenton.js'];
const HEX = /0x([0-9a-fA-F]{6})\b/g;
const TEXT = /['"`]#([0-9a-fA-F]{6})\b/g;

export function dateien(p) {
  const voll = join(WURZEL, p);
  if (statSync(voll).isFile()) return [voll];
  return readdirSync(voll, { recursive: true })
    .filter((f) => f.endsWith('.js'))
    .map((f) => join(voll, f))
    .filter((f) => !AUSSEN_VOR.includes(relative(WURZEL, f)))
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


/** Werte der Palette (src/world/kit/palette.js) als Menge von Zahlen. */
export function palettenWerte() {
  return new Set([...readFileSync(join(WURZEL, PALETTE), 'utf8').matchAll(HEX)].map((m) => parseInt(m[1], 16)));
}

/**
 * Wie viele Farbwerte außerhalb von palette.js der Palette NICHT folgen, je Art ('0x', '#'): { von, ausserhalb,
 * anteil }. „Folgt der Palette“: trifft genau einen Wert der Palette oder ist ein alter Palettenwert, den der
 * Stilfilter auf den neuen umzieht (UMZUG).
 */
export function palettenAnteil(alle = inventur(), palette = palettenWerte()) {
  const out = {};
  for (const art of ['0x', '#']) {
    const ausser = alle.filter((x) => x.art === art && !x.datei.endsWith('palette.js'));
    const n = ausser.filter((x) => !(palette.has(x.wert) || UMZUG.has(x.wert))).length;
    out[art] = { von: ausser.length, ausserhalb: n, anteil: ausser.length ? n / ausser.length : 0 };
  }
  return out;
}
