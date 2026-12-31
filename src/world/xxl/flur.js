// Die Flur: was auf den Äckern der Gegenden wächst (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in
// das Spiel, damit es nicht langweilig wird.“). Bis dahin lagen von Sylt bis Sizilien dieselben acht Farbflächen im Gras.
// Jetzt hat jede Gegend (gegend.js) ihre eigenen Früchte, und sie stehen wirklich da: Korn hüfthoch, Mais über Kopf,
// Hopfen am sieben Meter hohen Draht.
//
// In Deutschland gibt die amtliche Statistik die Mischung vor (Anbauflächen 2022 je Land, LAND), dazu kommt, wofür eine
// Gegend bekannt ist (dazu: dieser Anteil aller Felder; er ist größer als in echt, damit man im Vorbeifahren sieht, wo man
// ist). Anderswo stehen Anteile nach den Quellen in plan/GEGENDEN.md. Rein rechnerisch, läuft auch unter Node.
//
// Auf dem Grünland liegen Weiden und Wiesen aus demselben Plan (weide.js).
import { natur } from '../jahreszeit.js';
import { imFeldjahr } from './feldjahr.js';
import { WIESEN, beweide } from './weide.js';

/**
 * Feldfrüchte.
 *  rgb    Farbe des Bestands von oben (sRGB), sorten: mehrere davon, je Feld eine
 *  row    Abstand der Reihen in Metern, muster: ihr Streifen in der Textur (fieldtex.js)
 *  h      so hoch steht der Bestand als Block; wand: Muster seiner Seiten, fuss: ihre Farbe am Boden, kante: oben (sonst rgb)
 *  vorn   so viele Meter am Rand stehen die Reihen einzeln auf dem Boden, erst dahinter der Block; boden: dessen Muster
 *         (es bringt seine Farben mit)
 *  art    das Stück am Rand oder in den Reihen (kit/flursachen.js, oder ein Baum aus kit/baumarten.js: dann baum, sein
 *         Abstand in der Reihe), sy: seine Höhe, y: so hoch sitzt es, farbe: sein Ton (sonst rgb)
 *  quer   Anteil der Felder, deren Reihen quer zur Straße laufen (sonst 0,4)
 */
const K = (name, rgb, row, muster, o = {}) => ({ name, rgb, row, muster, h: 0, vorn: 0, sy: 1, y: 0, quer: 0.4, ...o });
const WEISS = [1, 1, 1];
const KORN = (name, rgb, h, fuss, o = {}) => K(name, rgb, 0.9, 'saat', { h, wand: 'halme', fuss, art: 'halme', sy: h * 1.25, ...o });
const BUSCH = { wand: 'blaetter', art: 'kraut' };
const BLUETE = (name, rgb, row, h, fuss, kante, o = {}) => K(name, rgb, row, 'saat', { h, wand: 'halme', fuss, kante, art: 'bluete', sy: h * 1.25, ...o });
export const CROPS = [
  KORN('weizen', [0.97, 0.85, 0.42], 0.72, [0.7, 0.55, 0.28]),
  KORN('gerste', [0.95, 0.88, 0.54], 0.6, [0.72, 0.6, 0.31]),
  BLUETE('raps', [0.99, 0.9, 0.24], 0.9, 1.0, [0.36, 0.56, 0.25], [0.94, 0.86, 0.26]),
  K('mais', [0.47, 0.68, 0.28], 1.6, 'kronen', { h: 1.9, wand: 'blaetter', fuss: [0.17, 0.29, 0.12], art: 'mais', farbe: WEISS }),
  K('ruebe', [0.55, 0.77, 0.36], 1.4, 'kronen', { h: 0.38, vorn: 6, boden: 'ruebe', ...BUSCH, fuss: [0.27, 0.43, 0.2], sy: 0.6, farbe: [0.62, 0.84, 0.4] }),
  K('acker', [0.66, 0.51, 0.36], 1.1, 'furche'),
  K('stoppel', [0.94, 0.84, 0.56], 1.2, 'stoppeln', { ballen: true }),
  K('klee', [0.6, 0.78, 0.36], 0.8, 'weich', { h: 0.22, wand: 'halme', fuss: [0.3, 0.46, 0.2], art: 'halme', sy: 0.34 }),
  // seit dem 24.12.2026
  KORN('roggen', [0.87, 0.84, 0.6], 1.15, [0.55, 0.53, 0.32]),
  KORN('hafer', [0.91, 0.9, 0.68], 0.78, [0.55, 0.59, 0.33]),
  K('sonnenblume', [0.88, 0.76, 0.28], 1.5, 'kronen', { h: 1.28, wand: 'blaetter', fuss: [0.2, 0.34, 0.15], kante: [0.46, 0.64, 0.28], art: 'sonnenblume', farbe: WEISS }),
  K('kartoffel', [0.46, 0.66, 0.32], 1.5, 'kronen', { h: 0.42, vorn: 6, boden: 'kartoffel', ...BUSCH, fuss: [0.23, 0.36, 0.17], sy: 0.66, farbe: [0.46, 0.66, 0.31] }),
  K('kohl', [0.54, 0.75, 0.48], 1.2, 'kronen', { h: 0.24, vorn: 6, boden: 'kohl', wand: 'blaetter', fuss: [0.26, 0.4, 0.3], art: 'kohl', farbe: WEISS }),
  K('gemuese', [0.5, 0.74, 0.36], 1.3, 'zeilen', { h: 0.2, vorn: 5, boden: 'stroh', ...BUSCH, fuss: [0.25, 0.4, 0.18], sy: 0.36, farbe: [0.5, 0.74, 0.36] }),
  K('lavendel', [0.6, 0.49, 0.84], 1.7, 'zeilen', { h: 0.42, vorn: 9, boden: 'lavendel', wand: 'blaetter', fuss: [0.4, 0.4, 0.46], art: 'lavendel', farbe: WEISS, quer: 0.75 }),
  K('spargel', [0.94, 0.95, 0.94], 1.8, 'folie', { vorn: 200, boden: 'folie', art: 'damm', tief: 14 }),
  K('tulpe', WEISS, 0.9, 'tulpe', { h: 0.3, wand: 'blaetter', fuss: [0.24, 0.42, 0.24], kante: [0.42, 0.64, 0.34], art: 'tulpe', reihen: 4, sorten: [[0.86, 0.17, 0.2], [0.98, 0.8, 0.22], [0.93, 0.5, 0.66], [0.97, 0.96, 0.92], [0.58, 0.28, 0.6], [0.95, 0.5, 0.2]] }),
  K('rebe', [0.53, 0.7, 0.33], 2.4, 'zeilen', { h: 1.72, vorn: 20, boden: 'rebgasse', wand: 'blaetter', fuss: [0.2, 0.32, 0.15], art: 'rebe', farbe: WEISS, quer: 0.75 }),
  K('hopfen', [0.55, 0.72, 0.35], 3.2, 'zeilen', { h: 6.5, vorn: 18, boden: 'hopfgasse', wand: 'blaetter', fuss: [0.24, 0.38, 0.18], art: 'hopfen', farbe: WEISS, quer: 0.75 }),
  K('obst', [0.47, 0.65, 0.31], 4.6, 'zeilen', { h: 2.3, vorn: 18, boden: 'rebgasse', wand: 'blaetter', fuss: [0.22, 0.34, 0.16], art: 'obst', baum: 3.6, sy: 0.5, farbe: WEISS }),
  K('olive', WEISS, 8, 'stroh', { vorn: 200, boden: 'stroh', art: 'olive', baum: 8, sy: 0.8, farbe: WEISS, tief: 48 }),
  K('zitrus', [0.41, 0.61, 0.28], 5, 'zeilen', { h: 2.4, vorn: 20, boden: 'rebgasse', wand: 'blaetter', fuss: [0.18, 0.31, 0.14], art: 'obst', baum: 4, sy: 0.52, farbe: [0.8, 0.95, 0.72] }),
  K('reis', WEISS, 1, 'reis', { h: 0.36, wand: 'halme', fuss: [0.38, 0.58, 0.26], kante: [0.66, 0.84, 0.42], art: 'halme', sy: 0.5, farbe: [0.66, 0.84, 0.42] }),
  K('kuerbis', WEISS, 2.2, 'kartoffel', { vorn: 200, boden: 'kartoffel', art: 'kuerbis', farbe: WEISS, tief: 11 }),
  K('soja', [0.56, 0.74, 0.34], 1.2, 'kronen', { h: 0.62, ...BUSCH, fuss: [0.26, 0.41, 0.18], sy: 0.6, y: 0.2 }),
  BLUETE('baumwolle', WEISS, 1.4, 0.7, [0.42, 0.42, 0.25], [0.68, 0.7, 0.46], { muster: 'baumwolle', farbe: [0.98, 0.96, 0.9] }),
  K('zuckerrohr', [0.62, 0.76, 0.38], 1.8, 'kronen', { h: 2.6, wand: 'halme', fuss: [0.32, 0.39, 0.19], art: 'mais', sy: 1.32, farbe: [1.0, 1, 0.86] }),
  KORN('hirse', [0.76, 0.5, 0.31], 1.1, [0.42, 0.44, 0.22], { farbe: [0.82, 0.62, 0.38] }),
  BLUETE('lein', [0.62, 0.72, 0.93], 0.8, 0.5, [0.36, 0.54, 0.3], [0.52, 0.7, 0.56]),
  BLUETE('mohn', [0.93, 0.87, 0.93], 0.9, 0.72, [0.38, 0.55, 0.38], [0.66, 0.76, 0.62]),
];
export const crop = (name) => {
  const i = CROPS.findIndex((c) => c.name === name);
  if (i < 0) throw new Error(`flur: keine Feldfrucht „${name}“`);
  return i;
};

/** Was auf der Fläche f (fieldplan.js, scenery.js planFields) wächst: ihre Feldfrucht, auf Grünland die Art der Wiese (weide.js). */
export function bestandVon(f, kalender) {
  const C = f.wiese ? WIESEN[f.wiese] : CROPS[f.crop];
  if (!kalender) return C;
  // Im Obstbau stehen die ersten Reihen einzeln, die hinteren bilden eine geschlossene
  // Laubfläche. Beide folgen demselben örtlichen Kalender. Zitrus und Oliven bleiben grün.
  if (C.name === 'obst') {
    const { laub } = natur(kalender, f.key ?? 'mitte', f.hoehe ?? 100, 'obst');
    if (laub < 1) return { ...C, laub, h: C.h * laub };
  }
  return imFeldjahr(C, f.key, kalender);
}

/** Länge eines Stücks in der Reihe (kit/flursachen.js), Meter. */
export const LAENGE = { halme: 4, bluete: 4, mais: 3, sonnenblume: 3, rebe: 5, rebstock: 5, hopfen: 6, hopfendraht: 6, kraut: 4, kohl: 4, lavendel: 4, tulpe: 4, damm: 5, kuerbis: 4 };

/**
 * Anbauflächen 2022 in 1000 ha (Statistisches Bundesamt, Fachserie 3 Reihe 3.1.2, vorläufig): Weizen mit Triticale,
 * Gerste, Roggen, Hafer, Mais (Körner und Silo), Raps, Zuckerrüben, Kartoffeln, Sonnenblumen, Hülsenfrüchte und Klee.
 */
const SPALTEN = ['weizen', 'gerste', 'roggen', 'hafer', 'mais', 'raps', 'ruebe', 'kartoffel', 'sonnenblume', 'klee'];
export const LAND = {
  BW: [241, 143, 9, 17, 182, 47, 19, 5, 3, 21],
  BY: [573, 308, 34, 29, 518, 105, 63, 40, 9, 55],
  BB: [196, 99, 153, 16, 200, 97, 6, 11, 30, 24],
  HE: [170, 81, 13, 10, 51, 46, 18, 4, 1, 17],
  MV: [324, 140, 59, 11, 147, 192, 33, 13, 5, 47],
  NI: [428, 179, 143, 15, 594, 96, 100, 122, 3, 19],
  NW: [304, 144, 35, 8, 287, 51, 55, 39, 0, 20],
  RP: [118, 74, 8, 5, 40, 40, 16, 7, 1, 9],
  SN: [210, 114, 28, 14, 96, 105, 16, 6, 6, 16],
  ST: [341, 105, 63, 8, 142, 127, 49, 13, 23, 27],
  SH: [168, 82, 34, 19, 167, 75, 10, 6, 0, 15],
  TH: [227, 112, 9, 7, 59, 99, 13, 1, 5, 20],
};
// Von den Kornfeldern ist im Hochsommer ein Teil schon geerntet (Stoppeln mit Ballen), ein kleiner gepflügt
const GEERNTET = 0.16;
const GEPFLUEGT = 0.07;

// Was der Boden gegenüber dem Bundesland verschiebt (Wikipedia): Hafer steht in den Mittelgebirgen, im Alpenvorland und an
// der Küste, Zuckerrüben brauchen tiefen Lehm oder Löss, Roggen ist das Getreide der Sandböden
const BERG = { hafer: 3, ruebe: 0.1 };
const SAND = { roggen: 2 };
const LOESS = { weizen: 1.3, ruebe: 2 };
const D = (land, dazu = {}, mal = {}) => ({ land, dazu, mal });
const A = (anteile) => ({ anteile });
/** Felder je Gegend (gegend.js GEGENDEN); Quellen in plan/GEGENDEN.md. */
export const FLUR = {
  marsch: D('SH', { kohl: 0.3 }),
  nordseeinsel: D('SH'),
  foehr: D('SH'),
  altesland: D('NI', { obst: 0.75 }),
  knicks: D('SH'),
  ostsee: D('MV'),
  seen: D('MV'),
  spreewald: D('BB', { gemuese: 0.3 }),
  oberlausitz: D('SN'),
  brandenburg: D('BB', { spargel: 0.07 }),
  heide: D('NI', { spargel: 0.04 }, { kartoffel: 4, ruebe: 1.5, mais: 0.5, ...SAND }),
  altmark: D('ST', {}, SAND),
  moor: D('NI', { obst: 0.03, gemuese: 0.03, spargel: 0.03 }, SAND),
  niederrhein: D('NW', { gemuese: 0.07, spargel: 0.05 }),
  muensterland: D('NW', { spargel: 0.03 }),
  ruhrgebiet: D('NW'),
  boerde: D('ST', {}, { weizen: 1.4, ruebe: 4, mais: 0.5, roggen: 0.2 }),
  leipzig: D('SN', {}, LOESS),
  harz: D('ST', {}, BERG),
  weserbergland: D('NI', {}, BERG),
  sauerland: D('NW', {}, BERG),
  siegerland: D('HE', {}, BERG),
  bergisch: D('NW', { obst: 0.08 }, BERG),
  wetterau: D('HE', { obst: 0.07 }, { ruebe: 2.4, weizen: 1.2 }),
  westerwald: D('HE', { obst: 0.05 }, BERG),
  mosel: D('RP', { rebe: 0.82 }, BERG),
  weinrhein: D('RP', { rebe: 0.5, obst: 0.06, spargel: 0.03 }, { ruebe: 2, sonnenblume: 3 }),
  weinstrasse: D('RP', { rebe: 0.72, gemuese: 0.06, obst: 0.04 }),
  pfaelzerwald: D('RP', {}, BERG),
  eifel: D('RP', {}, BERG),
  hunsrueck: D('RP', {}, BERG),
  spessart: D('HE', {}, BERG),
  kaiserstuhl: D('BW', { rebe: 0.68, obst: 0.12 }),
  schwarzwald: D('BW', {}, BERG),
  rheinebene: D('BW', { spargel: 0.12, gemuese: 0.05 }, { mais: 1.7 }),
  wuerttemberg: D('BW', { rebe: 0.18, obst: 0.05 }, { ruebe: 2 }),
  alb: D('BW', {}, { gerste: 1.6, ...BERG }),
  bodensee: D('BW', { obst: 0.5, hopfen: 0.14, rebe: 0.1 }),
  oberschwaben: D('BW', { hopfen: 0.06, obst: 0.05 }, BERG),
  mainfranken: D('BY', { rebe: 0.26, obst: 0.04 }, { ruebe: 2.4, mais: 0.4, raps: 1.3 }),
  rhoen: D('HE', {}, BERG),
  vogelsberg: D('HE', {}, BERG),
  nordhessen: D('HE', { obst: 0.08 }),
  thueringen: D('TH', { obst: 0.03 }),
  thueringerwald: D('TH', {}, BERG),
  erzgebirge: D('SN', {}, { kartoffel: 2.5, ...BERG }),
  sachsen: D('SN', { obst: 0.05 }, LOESS),
  reichswald: D('BY', { gemuese: 0.34 }),
  fraenkischealb: D('BY', { obst: 0.12 }, BERG),
  mittelfranken: D('BY', { hopfen: 0.07 }),
  oberpfalz: D('BY', {}, { kartoffel: 2, ...BERG }),
  bayerwald: D('BY', {}, BERG),
  hallertau: D('BY', { hopfen: 0.55 }),
  niederbayern: D('BY', { gemuese: 0.03 }, { ruebe: 2.4, weizen: 1.2 }),
  oberland: D('BY', {}, BERG),
  alpen: D('BY', {}, { raps: 0.2, ...BERG }),
  mitte: D('TH'),
  // --- Nachbarn und der Rest der Welt -----------------------------------------------------------------------------------
  wien: A({ weizen: 4, gerste: 2.4, mais: 2, rebe: 3.4, ruebe: 1.4, sonnenblume: 0.9, gemuese: 1.4, kartoffel: 0.6, kuerbis: 0.5, mohn: 0.4, raps: 0.6 }),
  steiermark: A({ mais: 5, kuerbis: 3.6, obst: 2.8, rebe: 1.4, weizen: 1, gerste: 0.7 }),
  mittelland: A({ weizen: 3, mais: 2, gerste: 1.4, raps: 1.2, ruebe: 1, kartoffel: 0.8, obst: 2, klee: 1.4, hafer: 0.3, roggen: 0.3 }),
  elsass: A({ rebe: 3.6, weizen: 2.2, kohl: 1.8, hopfen: 1.4, mais: 1.4, ruebe: 0.5 }),
  nordfrankreich: A({ weizen: 5, gerste: 2.2, raps: 1.8, ruebe: 1.4, mais: 1.4, rebe: 1.4, lein: 0.8, kartoffel: 0.5, sonnenblume: 0.5, klee: 0.4 }),
  landes: A({ mais: 7, rebe: 2 }),
  provence: A({ rebe: 4, lavendel: 3.6, olive: 2, sonnenblume: 1, weizen: 1, obst: 0.8, reis: 0.5 }),
  mittelmeer: A({ zitrus: 3, olive: 3, rebe: 2, reis: 1.2, gemuese: 1.4, weizen: 0.8 }),
  toskana: A({ rebe: 3.2, olive: 3, weizen: 2.4, sonnenblume: 1.6, mais: 0.4 }),
  sueditalien: A({ olive: 4, weizen: 3, rebe: 2.2, zitrus: 1.6, gemuese: 0.6 }),
  poebene: A({ mais: 4, reis: 2.6, weizen: 2.2, ruebe: 0.9, soja: 1, rebe: 1.2, obst: 0.5 }),
  apennin: A({ weizen: 3, olive: 2, rebe: 1.6, klee: 1.4, sonnenblume: 0.8 }),
  meseta: A({ gerste: 4, weizen: 3, rebe: 3, olive: 1.4, sonnenblume: 1.2 }),
  atlantik: A({ mais: 5, klee: 3, kartoffel: 0.6, rebe: 0.8 }),
  portugal: A({ weizen: 2.4, olive: 3, rebe: 3, sonnenblume: 1, mais: 1 }),
  kanaren: A({ gemuese: 3, rebe: 2.4, kartoffel: 1, acker: 1.6 }),
  polder: A({ tulpe: 3.6, kartoffel: 2.2, weizen: 2, ruebe: 1.4, kohl: 1.4, gemuese: 1, mais: 0.8 }),
  veluwe: A({ klee: 3, mais: 2, kartoffel: 2, gerste: 1.4, weizen: 1 }),
  flandern: A({ weizen: 2.8, mais: 2.4, kartoffel: 1.8, ruebe: 1.6, gerste: 0.9, lein: 1, gemuese: 0.7 }),
  ardennen: A({ mais: 2.6, gerste: 2, weizen: 1.6, klee: 1.8, hafer: 0.8 }),
  daenemark: A({ gerste: 4, weizen: 3.6, roggen: 0.9, hafer: 0.7, raps: 1.2, klee: 1.4, lein: 0.2 }),
  schweden: A({ weizen: 3, gerste: 2.2, hafer: 1.4, raps: 1.4, ruebe: 0.7, kartoffel: 0.6, klee: 1.2 }),
  norwegen: A({ gerste: 4, hafer: 2, weizen: 1, kartoffel: 0.6, klee: 2.4 }),
  finnland: A({ gerste: 4, hafer: 3.4, weizen: 1.6, gemuese: 0.7, klee: 1.4 }),
  lappland: A({ klee: 6, gerste: 1, kartoffel: 0.4 }),
  masowien: A({ roggen: 2.6, weizen: 2.2, obst: 1.7, kartoffel: 1.4, mais: 1.3, raps: 0.8, hafer: 0.8 }),
  schlesien: A({ weizen: 4, raps: 1.8, mais: 1.4, gerste: 1.3, ruebe: 1.2, kartoffel: 0.8 }),
  litauen: A({ weizen: 4, raps: 1.1, gerste: 1, ruebe: 0.7, roggen: 0.4, kartoffel: 0.4, klee: 1.2 }),
  boehmen: A({ weizen: 4, gerste: 2, raps: 2, mais: 1.4, hopfen: 1.1, ruebe: 0.8, mohn: 0.9, kartoffel: 0.3 }),
  slawonien: A({ mais: 4, weizen: 2.8, ruebe: 1.2, kartoffel: 0.8, sonnenblume: 0.8, soja: 0.8, rebe: 0.5, obst: 0.5 }),
  kroatien: A({ mais: 2, kartoffel: 1.4, weizen: 1.4, rebe: 1.4, obst: 1, klee: 2 }),
  england: A({ weizen: 4, gerste: 2.6, raps: 1.5, hopfen: 0.6, obst: 0.9, kartoffel: 0.5, ruebe: 0.6, klee: 1 }),
  schottland: A({ gerste: 5, weizen: 1.8, hafer: 1, kartoffel: 1, raps: 0.5, klee: 2.2 }),
  irland: A({ gerste: 4, weizen: 1.2, hafer: 0.7, kartoffel: 1.2, klee: 2.4 }),
  malta: A({ gemuese: 2.4, kartoffel: 2.4, rebe: 1.6, weizen: 0.8, olive: 0.8 }),
  florida: A({ zitrus: 5, zuckerrohr: 2.6, gemuese: 1.4 }),
  suedstaaten: A({ baumwolle: 4, soja: 2, mais: 2, reis: 0.6, obst: 0.5 }),
  texas: A({ baumwolle: 4, hirse: 2, weizen: 1.8, mais: 1.4 }),
  praerie: A({ mais: 5, soja: 4, weizen: 3, hirse: 0.7 }),
  neuengland: A({ mais: 3, klee: 3, obst: 1.8, kartoffel: 1.2 }),
  grosseseen: A({ mais: 4, soja: 3.4, obst: 1.6, weizen: 0.8, klee: 1, kartoffel: 0.4, ruebe: 0.4 }),
  rockies: A({ klee: 3, weizen: 2.6, mais: 1.6, hafer: 0.5, soja: 0.4 }),
  suedwesten: A({ klee: 2.6, gemuese: 1.8, baumwolle: 1.6, ruebe: 0.7, weizen: 0.6, acker: 0.9 }),
  grossesbecken: A({ kartoffel: 3, klee: 2.6, weizen: 1.6, gerste: 1.4, ruebe: 1.2 }),
  kalifornien: A({ rebe: 3.6, obst: 3, zitrus: 1.8, gemuese: 1.8, reis: 0.7, baumwolle: 0.4 }),
  pazifik: A({ weizen: 3, obst: 2.2, hopfen: 1.6, kartoffel: 1.4, rebe: 1.2 }),
  mexiko: A({ mais: 4, weizen: 1.6, hirse: 1.3, gemuese: 1.1, acker: 0.8 }),
  karibik: A({ zuckerrohr: 6, gemuese: 1, kartoffel: 0.5 }),
  jordanien: A({ olive: 3, weizen: 2, gerste: 1.4, gemuese: 2.4, zitrus: 0.5 }),
  armenien: A({ obst: 3, weizen: 2.4, rebe: 2.4, kartoffel: 1.4, gerste: 1.4 }),
  kap: A({ rebe: 5, weizen: 2.4, obst: 1.4 }),
  japan: A({ reis: 7, gemuese: 1.6, soja: 0.6 }),
};

/**
 * Größe der Felder: 1 ist das bisherige Maß (55 bis 150 m entlang der Straße). Im Osten Deutschlands, in Böhmen und in der
 * Prärie sind die Schläge groß, in den Weinbergen schmal.
 */
const SCHLAG = {
  ostsee: 1.6, seen: 1.6, brandenburg: 1.5, spreewald: 1.2, oberlausitz: 1.3, altmark: 1.5, boerde: 1.7, leipzig: 1.5, sachsen: 1.3, thueringen: 1.5, harz: 1.3,
  boehmen: 1.6, nordfrankreich: 1.4, meseta: 1.3, praerie: 2.4, texas: 2.2, grosseseen: 1.7, suedstaaten: 1.6, rockies: 1.8, grossesbecken: 1.8, suedwesten: 1.6,
  mosel: 0.5, kaiserstuhl: 0.5, weinrhein: 0.75, weinstrasse: 0.75, wuerttemberg: 0.8, mainfranken: 0.9, siegerland: 0.8, schwarzwald: 0.8, malta: 0.5, japan: 0.6, polder: 0.8, reichswald: 0.6,
};
export const schlag = (key) => SCHLAG[key] ?? 1;

const KOERNER = new Set(['weizen', 'gerste', 'roggen', 'hafer', 'mohn', 'hirse', 'lein']);
const fertig = new Map();
/** Anteile der Feldfrüchte in der Gegend key: { Frucht: Anteil }, zusammen 1. */
export function felder(key) {
  let out = fertig.get(key);
  if (out) return out;
  const f = FLUR[key] ?? FLUR.mitte;
  const roh = {};
  if (f.land) SPALTEN.forEach((n, i) => (roh[n] = LAND[f.land][i] * (f.mal[n] ?? 1)));
  else Object.assign(roh, f.anteile);
  const ganz = Object.values(roh).reduce((a, b) => a + b, 0);
  const rest = 1 - Object.values(f.dazu ?? {}).reduce((a, b) => a + b, 0);
  out = {};
  const plus = (n, v) => v > 0 && (out[n] = (out[n] ?? 0) + v);
  for (const n in roh) {
    const v = (roh[n] / ganz) * rest;
    const korn = KOERNER.has(n);
    plus(n, v * (korn ? 1 - GEERNTET - GEPFLUEGT : 1));
    if (korn) {
      plus('stoppel', v * GEERNTET);
      plus('acker', v * GEPFLUEGT);
    }
  }
  for (const n in f.dazu) plus(n, f.dazu[n]);
  fertig.set(key, out);
  return out;
}
/** Frucht (Platz in CROPS) eines Felds in der Gegend key zur Zufallszahl r (0 bis 1). */
export function frucht(key, r) {
  const F = felder(key);
  let w = r;
  let letzte = 0;
  for (const n in F) {
    letzte = crop(n);
    if ((w -= F[n]) <= 0) break;
  }
  return letzte;
}

/** Zahl von 0 bis 1 aus einer Lage: dasselbe Feld sieht in jeder Fahrt gleich aus. */
const wurf = (a, b = 0) => {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
};
/** Ton eines Felds aus seiner Lage: [r, g, b] sRGB; jedes ist ein wenig anders hell und warm. */
export function ton(C, s0, d0) {
  const j = wurf(s0, d0);
  const c = C.sorten ? C.sorten[Math.floor(wurf(s0, d0 + 7) * C.sorten.length)] : C.rgb;
  return [c[0] * (0.88 + j * 0.12), c[1] * (0.9 + j * 0.1), c[2] * (0.92 + j * 0.08)];
}

/**
 * Wo auf dem Feld f = { s0, s1, d0, d1, along } der Bestand als Block beginnt: Abstand vom Rand der Straße. Davor stehen
 * die Reihen einzeln (vorn), oder das ganze Feld bleibt flach (dann d1). weit: Anteil von vorn (Autobahn: weniger).
 */
export const blockAb = (f, C, weit = 1) => (C.h ? Math.min(f.d1, f.d0 + (C.vorn > 100 ? C.vorn : C.vorn * weit)) : f.d1);

/**
 * Die einzelnen Pflanzen auf dem Feld f = { side, s0, s1, d0, d1, along, hinten } zwischen den Stellen a und b: ruft
 * put(art, d, s, rot, [sx, sy, sz], rgb, y) auf, mit d, dem Abstand vom Rand der Straße, und rot, der Drehung um die
 * Hochachse: Die Vorderseite eines Stücks (kit/flursachen.js +x) zeigt zur Straße, an den Enden des Felds dem Wagen entgegen
 * oder von ihm weg. o: { weit: siehe blockAb, für Weiden mehr (weide.js beweide) }. Auf einem Feld hinter einem anderen (hinten) genügt die Fläche mit ihren Seiten,
 * nur wo keine steht (Olivenhain), kommen auch dort die Bäume.
 */
export function bestelle(f, C, a, b, put, o = {}) {
  if (C.wiese) return void beweide(f, C, a, b, put, o);
  const { art } = C;
  const { weit = 1 } = o;
  if (!art) {
    if (C.ballen) ballen(f, a, b, put);
    return;
  }
  if (f.hinten && (C.h || !C.baum || C.name === 'obst')) return;
  const ZUR_STRASSE = f.side < 0 ? 0 : Math.PI;
  const ENTGEGEN = -Math.PI / 2;
  const L = LAENGE[art];
  const saat = f.saat ?? f.s0;
  const j = 0.94 + 0.12 * wurf(saat + 3, f.d0);
  const farbe = (C.farbe ?? ton(C, saat, f.d0)).map((v) => Math.min(1, v * j));
  const mass = [1, C.sy, 1];
  const tief = Math.min(f.d1 - f.d0, (C.tief ?? C.vorn) * weit);
  // die Stücke einer Reihe längs der Straße: so viele, wie zwischen die Enden des Felds passen
  const n = Math.max(1, Math.floor((f.s1 - f.s0) / L));
  const reihe = (d) => {
    for (let i = 0; i < n; i++) {
      const s = f.s0 + ((i + 0.5) / n) * (f.s1 - f.s0);
      if (s >= a && s < b) put(art, d, s, ZUR_STRASSE, mass, farbe, C.y);
    }
  };
  // die erste Reihe ab d: auf einem ganzen Vielfachen von row, dort ist sie auch in der Textur hell
  const erste = (d) => Math.ceil(d / C.row) * C.row;
  if (C.baum) {
    // Obstwiese, Olivenhain: Bäume im Raster, jeder ein wenig anders
    for (let d = erste(f.d0 + 1.4); d < f.d0 + tief - 1; d += C.row) {
      for (let k = Math.ceil((f.s0 + 1.5) / C.baum); k * C.baum < f.s1 - 1.5; k++) {
        const s = k * C.baum;
        if (s < a || s >= b) continue;
        const w = wurf(s, d);
        const g = C.sy * (0.88 + 0.24 * w);
        const form = w >= (C.laub ?? 1) ? 'obstWinter' : art;
        put(form, d + (w - 0.5) * 0.5, s, w * 6.3, [g, g * (0.94 + 0.12 * wurf(d, s)), g], farbe, 0);
      }
    }
  } else if (!C.vorn) {
    // dichter Bestand: Pflanzen am Rand zur Straße (Tulpen: ein paar Reihen) und an beiden Enden
    for (let r = 0; r < (C.reihen ?? 1); r++) reihe(C.reihen ? erste(f.d0 + 0.2) + r * C.row : f.d0);
    for (let d = f.d0 + L / 2; d < Math.min(f.d1 - L / 2, f.d0 + 13 * weit); d += L) {
      if (f.s0 >= a && f.s0 < b) put(art, d, f.s0, ENTGEGEN, mass, farbe, C.y);
      if (f.s1 > a && f.s1 <= b) put(art, d, f.s1, -ENTGEGEN, mass, farbe, C.y);
    }
  } else if (f.along) {
    // Reihen mit Gassen dazwischen, längs …
    for (let d = erste(f.d0 + 0.3); d < f.d0 + tief; d += C.row) reihe(d);
  } else {
    // … oder quer zur Straße
    for (let k = Math.ceil((f.s0 + 0.3) / C.row); k * C.row < f.s1 - 0.3; k++) {
      const s = k * C.row;
      if (s < a || s >= b) continue;
      for (let d = f.d0 + L / 2; d <= f.d0 + tief + 0.01; d += L) put(art, d, s, ENTGEGEN, mass, farbe, C.y);
    }
  }
}
/** Rundballen auf dem Stoppelfeld, alle gut 20 m, wie die Presse sie fallen ließ. */
function ballen(f, a, b, put) {
  for (let d = f.d0 + 4; d < Math.min(f.d1 - 2, f.d0 + 58); d += 13) {
    for (let k = Math.ceil((f.s0 + 3) / 21); k * 21 < f.s1 - 3; k++) {
      const w = wurf(k, Math.round(d) + 0.5);
      const s = k * 21 + (w - 0.5) * 12;
      if (w < 0.25 || s < Math.max(a, f.s0 + 2) || s >= Math.min(b, f.s1 - 2)) continue;
      put('ballen', d + (wurf(d, k) - 0.5) * 6, s, wurf(k, d) * 6.3, [1, 1, 1], [0.96, 0.85, 0.55], 0);
    }
  }
}
