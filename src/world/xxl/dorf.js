// Die Dörfer am Straßenrand (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel, damit es nicht
// langweilig wird.“, „Wenn du Städte oder Dörfer optimierst, sieh dir bitte vorher das Original an“): Bis dahin standen
// überall, wo die Karte Siedlung zeigt (landcover.js), dieselben vier Häuser in zufälligen Farben und dieselbe Kirche. Hier
// steht, welche Häuser, Scheunen und welche Kirche eine Gegend hat und wie ihre Dörfer liegen: Haufendorf, Straßendorf,
// Hufendorf, Einzelhöfe, Siedlung oder ein enges Dorf des Südens. Die Modelle bauen kit/dorfhaeuser*.js und
// kit/dorfkirchen.js, die Quellen stehen in plan/GEGENDEN.md, Abschnitt „Die Dörfer“.
//
// Rein rechnerisch, für Landstraßen und Zubringer (forest.js) und für die Autobahn (scenery.js): Dieselbe Stelle sieht in
// jeder Fahrt gleich aus. Gerechnet wird in (d, s): d Meter nach außen (ab der Kante der Landstraße, ab der Mitte der
// Autobahn), s Meter die Strecke entlang.
import { hashString, mulberry32 } from '../../util.js';
import { BAUTEN } from '../kit/dorfbauten.js';
import { PUTZ as PUTZFARBEN } from '../kit/palette.js';
import { stil } from '../kit/stil.js';
import { gegendBei, waehle } from './gegend.js';
import { sectionCover } from './landcover.js';
import { VORN, gartenArten, vorgaerten } from './vorgarten.js';

// --- Farben der Wände ------------------------------------------------------------------------------------------------------
/** Womit in der Gegend verputzt, gekalkt oder gestrichen wird. Backstein, Bruchstein, Holz und Fachwerk färben sich selbst. */
export const PUTZ = Object.fromEntries(Object.entries(PUTZFARBEN).map(([k, v]) => [k, v.map((hex) => stil(hex, true))]));

// --- Dorfformen ------------------------------------------------------------------------------------------------------------
/**
 * Eine Zeile Häuser entlang der Straße. ab: hier beginnt sie (d), streu: bis so viel weiter hinten steht ein Haus · luecke:
 * [von, bis] zwischen zwei Nachbarn · dreh: Vierteldrehungen zur Auswahl, 0 schaut zur Straße · schief: höchstens so viel
 * dazu (rad) · anteil: so viele Plätze sind bebaut · hinten: bei so vielen steht eine Scheune im Hof · pause: [nach so vielen
 * Häusern, so viele Meter Obstwiese] · gasse: Die Front zeigt von der Straße weg zur Dorfgasse, die bei ab liegt.
 */
const Z = (ab, streu, luecke, o = {}) => ({ ab, streu, luecke, dreh: [0], schief: 0.05, anteil: 1, hinten: 0, ...o });
export const FORMEN = {
  // Haufendorf: Höfe und Häuser, wie es sich ergab
  haufen: {
    land: [Z(3, 7, [3.5, 10], { dreh: [0, 0, 0, 1, 3], schief: 0.14, hinten: 0.35, pause: [4, 20] }), Z(38, 12, [14, 34], { dreh: [0, 1, 2, 3], schief: 0.3, anteil: 0.6 })],
    ab: [Z(44, 9, [5, 12], { dreh: [0, 0, 1, 2, 3], schief: 0.2, hinten: 0.2 }), Z(76, 10, [6, 16], { dreh: [0, 0, 1, 2, 3], schief: 0.24, hinten: 0.2 }), Z(112, 12, [12, 30], { dreh: [0, 1, 2, 3], schief: 0.3, anteil: 0.7 })],
  },
  // Straßendorf, Angerdorf, Reihendorf: Haus an Haus an der Dorfstraße, dahinter die Scheunen
  strasse: {
    land: [Z(2.5, 1.5, [3, 6.5], { schief: 0.03, hinten: 0.6 })],
    ab: [Z(74, 2, [4, 8], { schief: 0.03, gasse: true }), Z(83, 2, [4, 8], { schief: 0.03, hinten: 0.6 })],
  },
  // Marsch-, Moor- und Waldhufendorf: ein Hof neben dem anderen, dahinter jedem sein Land
  hufen: {
    land: [Z(6, 8, [14, 30], { schief: 0.05, hinten: 0.7 })],
    ab: [Z(50, 8, [15, 30], { schief: 0.06, hinten: 0.8 }), Z(108, 14, [30, 60], { schief: 0.1, anteil: 0.6 })],
  },
  // Einzelhöfe: hier einer, dort einer, jeder mit seiner Scheune
  einzel: {
    land: [Z(7, 14, [18, 46], { dreh: [0, 0, 1, 3], schief: 0.4, hinten: 0.9 })],
    ab: [Z(46, 22, [26, 60], { dreh: [0, 0, 1, 3], schief: 0.4, hinten: 0.9 }), Z(100, 26, [34, 80], { dreh: [0, 1, 2, 3], schief: 0.5, hinten: 0.8 })],
  },
  // Siedlung: gleiche Häuser in geraden Zeilen, Garten an Garten
  siedlung: {
    land: [Z(5, 0.6, [3.5, 5.5], { schief: 0 }), Z(48, 0.6, [4, 6.5], { schief: 0, gasse: true, anteil: 0.9 })],
    ab: [Z(60, 0.6, [3.6, 5.6], { schief: 0, gasse: true }), Z(69, 0.6, [3.6, 5.6], { schief: 0 }), Z(110, 0.6, [4, 6.5], { schief: 0, gasse: true }), Z(119, 0.6, [4, 6.5], { schief: 0, anteil: 0.8 })],
  },
  // das enge Dorf des Südens: Wand an Wand, die Gassen schmal
  eng: {
    land: [Z(1.6, 1.2, [1.2, 4], { schief: 0.05 }), Z(19, 4, [2, 8], { dreh: [0, 1, 2, 3], schief: 0.12, anteil: 0.8 }), Z(38, 8, [5, 16], { dreh: [0, 1, 2, 3], schief: 0.2, anteil: 0.6 })],
    ab: [Z(46, 6, [2, 6], { dreh: [0, 0, 1, 2, 3], schief: 0.12 }), Z(64, 5, [2, 5], { dreh: [0, 0, 1, 2, 3], schief: 0.12 }), Z(82, 5, [2, 6], { dreh: [0, 1, 2, 3], schief: 0.12 }), Z(100, 8, [4, 12], { dreh: [0, 1, 2, 3], schief: 0.2, anteil: 0.7 })],
  },
};

// --- Die Gegenden ------------------------------------------------------------------------------------------------------------
/** haus, neben (Scheunen und was sonst im Hof steht) und kirche: { Name: Gewicht } · form: { Dorfform: Gewicht } · putz: PUTZ. */
const D = (haus, neben, kirche, form, putz) => ({ haus, neben, kirche: typeof kirche === 'string' ? { [kirche]: 1 } : kirche, form: typeof form === 'string' ? { [form]: 1 } : form, putz });
export const DOERFER = {
  // --- Deutschland, von Norden nach Süden --------------------------------------------------------------------------
  marsch: D({ klinkerhaus: 4, gulfhof: 2, friesenhaus: 2, haubarg: 0.6 }, {}, 'friesenkirche', 'hufen', 'hell'),
  nordseeinsel: D({ friesenhaus: 4, klinkerhaus: 1 }, {}, 'friesenkirche', 'haufen', 'hell'),
  foehr: D({ friesenhaus: 3, klinkerhaus: 2 }, {}, 'friesenkirche', 'strasse', 'hell'),
  altesland: D({ altlaender: 4, klinkerhaus: 2 }, { backsteinscheune: 1 }, 'backsteinkirche', 'hufen', 'hell'),
  knicks: D({ klinkerhaus: 4, siedlungshaus: 1, backsteinhof: 0.7, hallenhaus: 0.7 }, { backsteinscheune: 1 }, 'backsteinkirche', 'haufen', 'hell'),
  ostsee: D({ kossaetenhaus: 3, klinkerhaus: 2, siedlungshaus: 1 }, { feldsteinscheune: 1 }, 'backsteinkirche', { haufen: 2, strasse: 1 }, 'land'),
  seen: D({ kossaetenhaus: 3, klinkerhaus: 1, siedlungshaus: 1 }, { feldsteinscheune: 1 }, 'feldsteinkirche', 'haufen', 'land'),
  spreewald: D({ spreewaldhaus: 4, kossaetenhaus: 1 }, { stadel: 1 }, 'feldsteinkirche', 'hufen', 'land'),
  oberlausitz: D({ umgebinde: 4, sachsenhof: 0.7, siedlungshaus: 1 }, { stadel: 1 }, 'haubenkirche', 'hufen', 'land'),
  brandenburg: D({ kossaetenhaus: 4, siedlungshaus: 1.4, klinkerhaus: 0.8 }, { feldsteinscheune: 2, backsteinscheune: 1 }, 'feldsteinkirche', 'strasse', 'land'),
  heide: D({ klinkerhaus: 3, heidehaus: 1.5, hallenhaus: 1 }, { backsteinscheune: 1 }, 'backsteinkirche', 'haufen', 'hell'),
  altmark: D({ kossaetenhaus: 2.4, hallenhaus: 1.4, klinkerhaus: 1 }, { feldsteinscheune: 1 }, 'feldsteinkirche', 'strasse', 'land'),
  moor: D({ klinkerhaus: 5, hallenhaus: 1.2, gulfhof: 0.7 }, { backsteinscheune: 1 }, 'backsteinkirche', { hufen: 2, haufen: 1 }, 'hell'),
  niederrhein: D({ klinkerhaus: 4, siedlungshaus: 1.4, backsteinhof: 0.7 }, { backsteinscheune: 1 }, 'backsteinkirche', { haufen: 2, siedlung: 1 }, 'land'),
  muensterland: D({ klinkerhaus: 3, hallenhaus: 1.2, backsteinhof: 0.8 }, { backsteinscheune: 1 }, 'backsteinkirche', 'einzel', 'hell'),
  ruhrgebiet: D({ zechenhaus: 3, mietshaus: 1.6, siedlungshaus: 1.4, klinkerhaus: 0.8 }, {}, 'backsteinkirche', 'siedlung', 'revier'),
  boerde: D({ siedlungshaus: 2, klinkerhaus: 1.6, kossaetenhaus: 1.2, backsteinhof: 0.7 }, { backsteinscheune: 1 }, 'schieferspitze', 'haufen', 'land'),
  leipzig: D({ siedlungshaus: 2, kossaetenhaus: 1.4, sachsenhof: 0.8, mietshaus: 0.4 }, { backsteinscheune: 1 }, 'haubenkirche', { strasse: 2, haufen: 1 }, 'land'),
  harz: D({ erzhaus: 2, fachwerkgiebel: 2, siedlungshaus: 1 }, { stadel: 1 }, 'schieferspitze', 'haufen', 'land'),
  weserbergland: D({ siedlungshaus: 2, fachwerkhof: 1.4, klinkerhaus: 1, hallenhaus: 0.7 }, { fachwerkscheune: 1 }, 'schieferspitze', 'haufen', 'land'),
  sauerland: D({ bergischhaus: 3, siedlungshaus: 2, fachwerkhof: 0.5 }, { fachwerkscheune: 1 }, 'schieferkirche', 'haufen', 'hell'),
  siegerland: D({ bergischhaus: 4, siedlungshaus: 1.4 }, { fachwerkscheune: 1 }, 'schieferkirche', 'haufen', 'hell'),
  bergisch: D({ bergischhaus: 3, siedlungshaus: 2, neubau: 1, mietshaus: 0.4 }, {}, 'schieferkirche', { haufen: 2, siedlung: 1 }, 'hell'),
  wetterau: D({ hessenhof: 2, fachwerkgiebel: 1.6, siedlungshaus: 1.6 }, { fachwerkscheune: 1 }, 'schieferspitze', 'haufen', 'land'),
  westerwald: D({ siedlungshaus: 3, fachwerkhof: 1.2, neubau: 1, bergischhaus: 0.7 }, { fachwerkscheune: 1 }, 'schieferkirche', 'haufen', 'land'),
  mosel: D({ moselhaus: 5, einhaus: 0.7, siedlungshaus: 1 }, {}, 'schieferkirche', 'eng', 'hell'),
  weinrhein: D({ siedlungshaus: 2, pfalzhof: 1.4, moselhaus: 1.4 }, {}, 'schieferspitze', { eng: 1, haufen: 1 }, 'land'),
  weinstrasse: D({ pfalzhof: 2, fachwerkgiebel: 1.4, siedlungshaus: 1 }, {}, 'schieferspitze', 'strasse', 'land'),
  pfaelzerwald: D({ siedlungshaus: 2, einhaus: 1.4, pfalzhof: 0.5 }, {}, 'schieferspitze', 'haufen', 'land'),
  eifel: D({ einhaus: 3, siedlungshaus: 1.4, fachwerkhof: 0.8 }, { fachwerkscheune: 1 }, 'schieferkirche', 'haufen', 'hell'),
  hunsrueck: D({ einhaus: 2.4, siedlungshaus: 2, neubau: 0.6 }, {}, 'schieferkirche', 'strasse', 'land'),
  spessart: D({ siedlungshaus: 3, fachwerkgiebel: 1.4, neubau: 1, frankenhof: 0.5 }, { fachwerkscheune: 1 }, 'schieferspitze', { hufen: 1, haufen: 1 }, 'land'),
  kaiserstuhl: D({ siedlungshaus: 2, fachwerkgiebel: 1.2, pfalzhof: 0.9 }, {}, 'kaesbissen', { eng: 1, haufen: 1 }, 'land'),
  schwarzwald: D({ schwarzwaldhof: 2.4, siedlungshaus: 1.6 }, { stadel: 1 }, 'kaesbissen', 'einzel', 'hell'),
  rheinebene: D({ siedlungshaus: 4, neubau: 1.4, fachwerkgiebel: 1, mietshaus: 0.6 }, { fachwerkscheune: 1 }, { kaesbissen: 1, schieferspitze: 1 }, { haufen: 3, siedlung: 2, strasse: 1 }, 'land'),
  wuerttemberg: D({ siedlungshaus: 3, fachwerkgiebel: 2, neubau: 1 }, { fachwerkscheune: 1 }, 'kaesbissen', { haufen: 2, eng: 1 }, 'land'),
  alb: D({ siedlungshaus: 2, oberschwabe: 1.4, fachwerkgiebel: 1 }, { fachwerkscheune: 1 }, 'kaesbissen', 'haufen', 'land'),
  bodensee: D({ siedlungshaus: 2, oberschwabe: 1.4, neubau: 0.8, allgaeuer: 0.5 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'land'),
  oberschwaben: D({ allgaeuer: 1.6, siedlungshaus: 1.6, oberschwabe: 1 }, { stadel: 1 }, 'zwiebelturm', { haufen: 1, einzel: 1 }, 'hell'),
  mainfranken: D({ frankenhof: 1.6, siedlungshaus: 1.4, fachwerkgiebel: 1.4 }, { fachwerkscheune: 1 }, 'schieferspitze', { eng: 1, strasse: 1 }, 'land'),
  rhoen: D({ siedlungshaus: 2, fachwerkhof: 1.4, erzhaus: 0.6 }, { fachwerkscheune: 1 }, 'haubenkirche', 'haufen', 'land'),
  vogelsberg: D({ fachwerkhof: 2.4, hessenhof: 0.8, siedlungshaus: 1 }, { fachwerkscheune: 1 }, 'fachwerkkirche', 'haufen', 'land'),
  nordhessen: D({ siedlungshaus: 2, fachwerkhof: 1.6, hessenhof: 0.8 }, { fachwerkscheune: 1 }, { schieferspitze: 1, fachwerkkirche: 1 }, 'haufen', 'land'),
  thueringen: D({ siedlungshaus: 2, thueringerhof: 1, fachwerkgiebel: 1 }, { fachwerkscheune: 1 }, 'haubenkirche', { strasse: 1, haufen: 1 }, 'land'),
  thueringerwald: D({ schieferhaus: 4, siedlungshaus: 1.2 }, { stadel: 1 }, 'haubenkirche', 'hufen', 'land'),
  erzgebirge: D({ erzhaus: 3, siedlungshaus: 1.4, sachsenhof: 0.5 }, { stadel: 1 }, 'haubenkirche', 'hufen', 'land'),
  sachsen: D({ siedlungshaus: 2, sachsenhof: 1, erzhaus: 0.8, mietshaus: 0.4 }, { fachwerkscheune: 1 }, 'haubenkirche', { hufen: 1, haufen: 1 }, 'land'),
  reichswald: D({ siedlungshaus: 3, neubau: 1, fachwerkgiebel: 1, frankenhof: 0.5 }, { fachwerkscheune: 1 }, 'spitzturm', { haufen: 1, siedlung: 1 }, 'land'),
  fraenkischealb: D({ jurahaus: 3, siedlungshaus: 1.4, fachwerkgiebel: 0.8 }, { fachwerkscheune: 1 }, 'spitzturm', 'haufen', 'hell'),
  mittelfranken: D({ siedlungshaus: 2, frankenhof: 1.2, fachwerkgiebel: 1.2 }, { fachwerkscheune: 1 }, 'spitzturm', 'haufen', 'land'),
  oberpfalz: D({ siedlungshaus: 2.4, sachsenhof: 0.7, waldlerhaus: 0.7 }, { stadel: 1 }, 'spitzturm', 'haufen', 'land'),
  bayerwald: D({ waldlerhaus: 3, siedlungshaus: 1.4 }, { stadel: 1 }, 'zwiebelturm', { haufen: 1, einzel: 1 }, 'hell'),
  hallertau: D({ siedlungshaus: 2.4, neubau: 1, einfirsthof: 0.6 }, { stadel: 1 }, 'spitzturm', 'haufen', 'land'),
  niederbayern: D({ siedlungshaus: 3, neubau: 1, einfirsthof: 0.7 }, { stadel: 1 }, { spitzturm: 1, zwiebelturm: 1 }, 'haufen', 'land'),
  oberland: D({ einfirsthof: 1.6, siedlungshaus: 2, neubau: 0.6, vierkanter: 0.35 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'hell'),
  alpen: D({ einfirsthof: 2.4, siedlungshaus: 1.4, allgaeuer: 0.4 }, { stadel: 1 }, { spitzturm: 1, zwiebelturm: 1 }, { haufen: 1, einzel: 1 }, 'hell'),
  mitte: D({ siedlungshaus: 3, fachwerkhof: 1, neubau: 1 }, { fachwerkscheune: 1 }, 'schieferspitze', 'haufen', 'land'),
  // --- Österreich, Schweiz, Frankreich -----------------------------------------------------------------------------
  wien: D({ streckhof: 2.4, siedlungshaus: 1.4, neubau: 0.8, presshaus: 0.7 }, {}, 'zwiebelturm', 'strasse', 'bunt'),
  steiermark: D({ siedlungshaus: 2, streckhof: 1, neubau: 1 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'bunt'),
  mittelland: D({ siedlungshaus: 2, bernerhaus: 1.2, neubau: 1, mietshaus: 0.6 }, { stadel: 1 }, 'kaesbissen', { haufen: 2, siedlung: 1 }, 'hell'),
  elsass: D({ fachwerkgiebel: 3, siedlungshaus: 1.4, fachwerkhof: 0.6 }, { fachwerkscheune: 1 }, 'kaesbissen', 'strasse', 'bunt'),
  nordfrankreich: D({ pavillon: 2.4, bourghaus: 1.8, ferme: 0.5, longere: 0.8 }, {}, 'nadelturm', { haufen: 2, strasse: 1 }, 'frankreich'),
  landes: D({ pavillon: 2, longere: 1, villa: 1 }, {}, 'nadelturm', 'einzel', 'frankreich'),
  provence: D({ villa: 1.8, mas: 1.4, bastide: 1.4 }, {}, 'provencekirche', { eng: 2, haufen: 1 }, 'ocker'),
  // --- Süden --------------------------------------------------------------------------------------------------------
  mittelmeer: D({ villa: 2, masia: 1, bastide: 1, palazzina: 0.7 }, {}, 'provencekirche', { eng: 1, haufen: 1 }, 'ocker'),
  toskana: D({ colonica: 1.6, villa: 1.2, palazzina: 1 }, {}, 'pieve', { haufen: 2, eng: 1 }, 'ocker'),
  sueditalien: D({ palazzina: 2, villa: 1.2, masseria: 0.5 }, {}, 'kuppelkirche', 'eng', 'ocker'),
  poebene: D({ palazzina: 2.6, villa: 1, cascina: 0.6 }, {}, 'campanile', { haufen: 2, siedlung: 1 }, 'ocker'),
  apennin: D({ colonica: 1.4, palazzina: 1.4, villa: 0.6 }, {}, 'pieve', 'eng', 'ocker'),
  meseta: D({ mesetahaus: 3, cortijo: 0.4 }, {}, 'mesetakirche', 'eng', 'sand'),
  atlantik: D({ galerihaus: 3, longere: 0.7 }, {}, 'mesetakirche', 'haufen', 'hell'),
  portugal: D({ monte: 2, mesetahaus: 1.4 }, {}, 'weisskirche', 'eng', 'weiss'),
  kanaren: D({ mexcubo: 2, monte: 1 }, {}, 'weisskirche', 'eng', 'weiss'),
  // --- Benelux ------------------------------------------------------------------------------------------------------
  polder: D({ rijtjes: 3, nlhaus: 2, stolp: 0.7 }, {}, 'friesenkirche', 'siedlung', 'hell'),
  veluwe: D({ rijtjes: 2, nlhaus: 2, heidehaus: 0.5 }, { backsteinscheune: 1 }, 'backsteinkirche', { siedlung: 1, haufen: 1 }, 'hell'),
  flandern: D({ flandernreihe: 3, klinkerhaus: 1.4, langgevel: 0.6, hoeve: 0.35 }, {}, 'backsteinkirche', { strasse: 2, siedlung: 1 }, 'hell'),
  ardennen: D({ einhaus: 1.4, bourghaus: 1.4, siedlungshaus: 1.2 }, {}, 'schieferkirche', 'haufen', 'frankreich'),
  // --- Norden und Osten --------------------------------------------------------------------------------------------
  daenemark: D({ daenenhaus: 3, klinkerhaus: 1.4, daenenhof: 0.5 }, {}, 'treppengiebel', { haufen: 2, siedlung: 1 }, 'daenisch'),
  schweden: D({ falu: 4, norsk: 1 }, { rotescheune: 1 }, 'schwedenkirche', 'einzel', 'nord'),
  norwegen: D({ norsk: 4, falu: 0.6 }, { rotescheune: 2, stabbur: 1 }, 'norwegenkirche', 'einzel', 'nord'),
  finnland: D({ rintama: 3, falu: 1 }, { rotescheune: 1 }, 'finnenkirche', 'einzel', 'finnisch'),
  lappland: D({ rintama: 2, falu: 1 }, { rotescheune: 1 }, 'finnenkirche', 'einzel', 'finnisch'),
  masowien: D({ kostka: 2, polenneu: 2, podlasie: 0.7 }, { stadel: 1 }, 'backsteinkirche', { strasse: 2, haufen: 1 }, 'polnisch'),
  schlesien: D({ kostka: 2, polenneu: 1.6, zechenhaus: 0.7 }, { stadel: 1 }, { backsteinkirche: 1, haubenkirche: 1 }, { strasse: 2, haufen: 1 }, 'polnisch'),
  litauen: D({ litauen: 3, podlasie: 1, kostka: 0.6 }, { stadel: 1 }, 'holzkirche', { strasse: 1, einzel: 1 }, 'baltisch'),
  boehmen: D({ boehmenhof: 1.4, siedlungshaus: 2, neubau: 0.6 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'bunt'),
  slawonien: D({ slawonienhof: 4, neubau: 0.8 }, {}, 'zwiebelturm', 'strasse', 'bunt'),
  kroatien: D({ karsthaus: 1.4, gorskihaus: 1.4, neubau: 0.8, villa: 0.6 }, {}, 'pieve', 'haufen', 'hell'),
  // --- Britische Inseln, Malta ------------------------------------------------------------------------------------
  england: D({ semi: 3, terrace: 1, cottage: 0.8, cotswold: 0.6 }, {}, 'zinnenturm', { siedlung: 2, haufen: 1 }, 'britisch'),
  schottland: D({ croft: 1.6, steinvilla: 1.8, semi: 1 }, {}, 'bruchsteinkirche', { strasse: 1, einzel: 1 }, 'britisch'),
  irland: D({ irlandhaus: 2, steinvilla: 0.8, semi: 1 }, {}, 'bruchsteinkirche', { strasse: 1, einzel: 1 }, 'irisch'),
  malta: D({ maltahaus: 1 }, {}, 'kuppelkirche', 'eng', 'hell'),
  // --- Übersee -----------------------------------------------------------------------------------------------------
  florida: D({ bungalow: 4, stuccohaus: 1 }, {}, 'landkirche', 'siedlung', 'pastell'),
  suedstaaten: D({ ranchhaus: 3, suedstaatenhaus: 0.7, shotgun: 0.8 }, {}, 'landkirche', { siedlung: 1, haufen: 1 }, 'bretter'),
  texas: D({ ranchhaus: 4, farmhouse: 0.6 }, { getreidesilos: 1 }, 'landkirche', { siedlung: 2, haufen: 1 }, 'bretter'),
  praerie: D({ farmhouse: 2, ranchhaus: 1.4 }, { redbarn: 2, getreidesilos: 1 }, 'landkirche', 'einzel', 'bretter'),
  neuengland: D({ colonial: 3, farmhouse: 1.2 }, { redbarn: 1 }, 'meetinghouse', 'haufen', 'bretter'),
  grosseseen: D({ craftsman: 1.4, ranchhaus: 1.4, farmhouse: 1.2 }, { redbarn: 1 }, 'landkirche', { siedlung: 1, haufen: 1 }, 'bretter'),
  rockies: D({ logcabin: 2, ranchhaus: 1.4, craftsman: 0.6 }, {}, 'landkirche', 'einzel', 'bretter'),
  suedwesten: D({ adobe: 2, stuccohaus: 1.4, ranchhaus: 0.7 }, {}, 'mission', { siedlung: 1, haufen: 1 }, 'stuck'),
  grossesbecken: D({ ranchhaus: 2, adobe: 0.5 }, {}, 'mission', 'einzel', 'stuck'),
  kalifornien: D({ stuccohaus: 4, ranchhaus: 1, craftsman: 0.8 }, {}, 'mission', 'siedlung', 'stuck'),
  pazifik: D({ craftsman: 3, ranchhaus: 1, logcabin: 0.5 }, {}, 'landkirche', { siedlung: 2, haufen: 1 }, 'bretter'),
  mexiko: D({ mexcubo: 4, adobe: 0.7 }, {}, 'mission', 'eng', 'kraeftig'),
  karibik: D({ karibik: 4, mexcubo: 1 }, {}, 'landkirche', 'eng', 'kraeftig'),
  jordanien: D({ jordanhaus: 1 }, {}, 'moschee', 'eng', 'sand'),
  armenien: D({ tuffhaus: 1 }, {}, 'kreuzkuppel', 'strasse', 'hell'),
  kap: D({ villa: 2, kapholland: 1 }, {}, 'kapkirche', 'haufen', 'weiss'),
  japan: D({ japanneu: 3, japanhaus: 2, minka: 0.35 }, {}, 'schrein', { siedlung: 1, eng: 1 }, 'japanisch'),
  // --- Innerhalb einer Gegend (UNTER) --------------------------------------------------------------------------------
  graubuenden: D({ engadinerhaus: 2, siedlungshaus: 1.4 }, { stadel: 1 }, 'spitzturm', { eng: 1, haufen: 1 }, 'hell'),
  berneroberland: D({ bernerhaus: 2, siedlungshaus: 1.4 }, { stadel: 1 }, 'spitzturm', { haufen: 1, einzel: 1 }, 'hell'),
  savoyen: D({ einfirsthof: 1.4, karsthaus: 1, pavillon: 1 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'hell'),
  oberoesterreich: D({ siedlungshaus: 2.4, vierkanter: 0.8, neubau: 1 }, { stadel: 1 }, 'zwiebelturm', 'haufen', 'bunt'),
  vogesen: D({ fachwerkgiebel: 1.4, siedlungshaus: 2, einhaus: 1 }, { fachwerkscheune: 1 }, 'kaesbissen', 'haufen', 'bunt'),
  limburg: D({ nlhaus: 2, rijtjes: 1.6, klinkerhaus: 1, backsteinhof: 0.4 }, {}, 'backsteinkirche', { siedlung: 1, strasse: 1 }, 'hell'),
  pommern: D({ kostka: 1.6, polenneu: 1.6, klinkerhaus: 1 }, { feldsteinscheune: 1 }, 'backsteinkirche', 'strasse', 'polnisch'),
  normandie: D({ pavillon: 2, chaumiere: 1.2, bourghaus: 1.2, longere: 0.5 }, {}, 'nadelturm', 'haufen', 'frankreich'),
  picardie: D({ pavillon: 1.6, flandernreihe: 1.4, ferme: 0.7, bourghaus: 1 }, {}, 'nadelturm', 'strasse', 'frankreich'),
  bretagne: D({ longere: 2, bourghaus: 1.2, pavillon: 1 }, {}, 'nadelturm', { haufen: 1, einzel: 1 }, 'frankreich'),
  schonen: D({ daenenhaus: 2, falu: 1, klinkerhaus: 1 }, { rotescheune: 1 }, 'treppengiebel', { einzel: 1, haufen: 1 }, 'daenisch'),
  dalmatien: D({ karsthaus: 3, villa: 1 }, {}, 'campanile', 'eng', 'hell'),
  apulien: D({ palazzina: 1.6, trulli: 1.4, masseria: 0.7, villa: 1 }, {}, 'kuppelkirche', 'eng', 'weiss'),
  andalusien: D({ monte: 2, cortijo: 0.5, mesetahaus: 1 }, {}, 'weisskirche', 'eng', 'weiss'),
  cotswolds: D({ cotswold: 3, cottage: 0.8, semi: 1 }, {}, 'zinnenturm', 'haufen', 'britisch'),
  kent: D({ semi: 2, cottage: 1, terrace: 0.8, oast: 0.5 }, {}, 'zinnenturm', { siedlung: 1, haufen: 1 }, 'britisch'),
  nordengland: D({ terrace: 2.4, semi: 2, steinvilla: 1 }, {}, 'zinnenturm', { siedlung: 2, strasse: 1 }, 'britisch'),
  louisiana: D({ shotgun: 2, ranchhaus: 2, suedstaatenhaus: 0.5 }, {}, 'landkirche', { siedlung: 1, haufen: 1 }, 'pastell'),
};
/** Manche Gegend (gegend.js) reicht über zwei Bauweisen: [Dorf, wo es gilt]; das erste, das passt. */
export const UNTER = {
  alpen: [['graubuenden', (o) => o.cc === 'LI' || (o.cc === 'CH' && o.lon > 8.7)], ['berneroberland', (o) => o.cc === 'CH'], ['savoyen', (o) => o.cc === 'FR' || (o.cc === 'IT' && o.lon < 8.6)]],
  oberland: [['oberoesterreich', (o) => o.cc === 'AT']],
  schwarzwald: [['vogesen', (o) => o.cc === 'FR']],
  niederrhein: [['limburg', (o) => o.cc === 'NL']],
  ostsee: [['pommern', (o) => o.cc === 'PL']],
  nordfrankreich: [['bretagne', (o) => o.lon < -1 && o.lat > 46.8], ['normandie', (o) => o.lat > 48.4 && o.lon < 1.7], ['picardie', (o) => o.lat > 49.3 && o.lon < 4.6]],
  schweden: [['schonen', (o) => o.lat < 56.3 && o.lon < 14.6]],
  kroatien: [['dalmatien', (o) => o.lat < 44.4 || o.lon < 14.9]],
  sueditalien: [['apulien', (o) => o.lon > 16.2 && o.lat > 39.8 && o.lat < 41.5]],
  meseta: [['andalusien', (o) => o.lat < 38.4]],
  england: [['cotswolds', (o) => o.lon > -2.7 && o.lon < -1.3 && o.lat > 51.3 && o.lat < 52.3], ['kent', (o) => o.lon > 0.1 && o.lat < 51.6], ['nordengland', (o) => o.lat > 53.1]],
  suedstaaten: [['texas', (o) => o.lon < -94], ['louisiana', (o) => o.lon < -88.5]],
};
/** Schlüssel in DOERFER an einem Ort (gegend.js gegendBei). */
export const dorfKey = (ort) => UNTER[ort.key]?.find(([, da]) => da(ort))?.[0] ?? ort.key;
const doerfer = new Map();
/** Dorf der Gegend key, dazu arten: alles, was in ihm stehen kann. */
export function dorfVon(key) {
  let v = doerfer.get(key);
  if (!v) {
    const D0 = DOERFER[key] ?? DOERFER.mitte;
    doerfer.set(key, (v = { ...D0, arten: [...new Set([...Object.keys(D0.haus), ...Object.keys(D0.neben), ...Object.keys(D0.kirche), ...gartenArten(key)])] }));
  }
  return v;
}

// --- Grundrisse --------------------------------------------------------------------------------------------------------------
/** Grundriss in (d, s): Mitte, halbe Kanten längs der Front (a) und in die Tiefe (b), um dreh gedreht (0: die Front zeigt nach −d). */
export function grundriss(d, s, breit, tief, dreh = 0) {
  const c = Math.cos(dreh);
  const n = Math.sin(dreh);
  return { d, s, a: [(n * breit) / 2, (-c * breit) / 2], b: [(c * tief) / 2, (n * tief) / 2] };
}
/** Die vier Ecken eines Grundrisses: [[d, s]]. */
export const eckpunkte = ({ d, s, a, b }) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => [d + p * a[0] + q * b[0], s + p * a[1] + q * b[1]]);
/** So weit reicht ein Grundriss an der Straße entlang nach beiden Seiten. */
const halbeBreite = ({ a, b }) => Math.abs(a[1]) + Math.abs(b[1]);
/** Lücke zwischen zwei Grundrissen entlang der besten ihrer Kantenrichtungen (< 0: sie überlappen); f: um so viel ist s gestaucht. */
export function lueckeZu(P, Q, f = 1) {
  let gap = -Infinity;
  for (const [ad, as] of [P.a, P.b, Q.a, Q.b]) {
    const L = Math.hypot(ad, as);
    const nd = ad / L;
    const ns = as / L;
    const halb = (O) => Math.abs(O.a[0] * nd + O.a[1] * ns) + Math.abs(O.b[0] * nd + O.b[1] * ns);
    gap = Math.max(gap, Math.abs((Q.d - P.d) * nd + (Q.s - P.s) * f * ns) - halb(P) - halb(Q));
  }
  return gap;
}
/** Abstand eines Punkts (d, s) vom Grundriss (0, wenn er darin liegt). */
export function abstandZu(P, d, s) {
  let q = 0;
  for (const [ad, as] of [P.a, P.b]) {
    const L = Math.hypot(ad, as);
    const t = Math.abs(((d - P.d) * ad + (s - P.s) * as) / L) - L;
    if (t > 0) q += t * t;
  }
  return Math.sqrt(q);
}
/** Breite und Tiefe eines Baus in Metern. */
export const mass = (name) => BAUTEN[name].mass;

// --- Planung -----------------------------------------------------------------------------------------------------------------
/** Mindestens so weit stehen zwei Häuser auseinander (Dachüberstände ragen bis 1,6 m hinaus), im engen Dorf darf es weniger sein. */
export const ABSTAND = 3;
const ENG = 1;
/**
 * Innen in einer Kurve rücken die Häuser zusammen, je weiter hinten, desto mehr: um 1 − (d + weg) · k, k die engste Krümmung
 * der Straßenart (game/course.js KINDS), weg der Abstand von d = 0 zur Mitte der Straße. Auch dort steht keines im anderen.
 */
export const KURVE = { land: { k: 1 / 110, weg: 6 }, ab: { k: 1 / 420, weg: 0 } };
/** Kronenradius der Gartenbäume bei Maßstab 1 (kit/baeume.js). */
const KRONE = 3.35;
/** So viel Platz (m) hat ein Baum auf dem Kirchhof. */
const KIRCHBAUM = 5.4;
/** So weit (m) steht ein Stamm vom nächsten Zaun weg. */
const STAMM = 1.1;
/** d (m) vor den ersten Häusern, wo ein Teil der Bäume steht: im Vorgarten, an der Autobahn mit Büschen davor. */
const GARTEN_VORN = { land: [1.2, 15], ab: [36, 56] };

/**
 * Das Dorf der Gegend key auf dem Stück a … b: ruft put(name, Grundriss, dreh, farbe) für jeden Bau (Ergebnis false: dort ist
 * kein Platz) und baum(d, s, k, art) für jeden Gartenbaum vom Maßstab k (art: nur bei der Dorflinde und bei 'strauch', den
 * Büschen an der Autobahn). wo: 'land' oder 'ab' · form: Dorfform · kirche: Stelle, an der die Kirche steht, oder null · belegt: Grundrisse, auf denen schon etwas steht · rnd: Zufall mit
 * festem Keim. An der Landstraße dazu, was davor liegt (vorgarten.js), auf der Seite side: vorn(name, Grundriss, farbe, laengs)
 * für jedes Stück Zaun, pfad({ s0, s1, d0, d1, belag }) für jeden Weg, gehweg(s0, s1) für den Gehweg.
 */
export function siedle(key, rnd, a, b, { wo, form, side = 1, kirche = null, belegt = [], put, baum, vorn = null, pfad = null, gehweg = null }) {
  const { haus, neben, kirche: kirchen, putz } = dorfVon(key);
  const farben = PUTZ[putz];
  const { marken, baum: kirchbaum } = VORN[key] ?? VORN.mitte;
  const { k, weg } = KURVE[wo];
  const eng = form === 'eng';
  const grenze = eng ? ENG : ABSTAND;
  const lots = [...belegt];
  const frei = (o) => lots.every((p) => {
    // (im engen Dorf stehen die Häuser in Wirklichkeit Wand an Wand: In der engsten Kurve dürfen sie sich berühren)
    const f = 1 - ((o.d + p.d) / 2 + weg) * (eng ? k / 2 : k);
    return lueckeZu(p, o) >= grenze && lueckeZu(p, o, Math.max(f, 0.2)) >= 0.6;
  });
  /** Setzt den Bau, wenn sein Grundriss ins Stück und in die Lücke passt. */
  const stelle = (name, d, s, dreh) => {
    const o = grundriss(d, s, ...mass(name), dreh);
    const halb = halbeBreite(o);
    if (s - halb < a || s + halb > b || !frei(o)) return null;
    if (put(name, o, dreh, farben[Math.floor(rnd() * farben.length)]) === false) return null;
    lots.push(o);
    return o;
  };
  const erste = []; // die Häuser der ersten Reihe, vor ihnen liegen die Gärten
  if (kirche !== null) {
    const name = waehle(kirchen, rnd());
    const tief = mass(name)[1] / 2;
    // (der Kirchhof liegt vorn, an der Autobahn in der Mitte des Dorfs)
    const d = (wo === 'ab' ? 66 + rnd() * 26 : 9 + rnd() * 6) + tief;
    const schief = (rnd() - 0.5) * 0.3;
    let o = null;
    for (const ds of [0, 12, -12, 24, -24, 36, -36]) if ((o = stelle(name, d, kirche + ds, schief))) break;
    if (o) {
      erste.push({ name, o, dreh: schief, kirche: true });
      // die Dorflinde mit ihrer Bank und der Bildstock neben der Kirche, der Wasserturm dahinter
      const halb = halbeBreite(o);
      for (const [marke, anteil] of Object.entries(marken)) {
        const r = mass(marke)[0] / 2;
        if (rnd() >= anteil) continue;
        const hinten = r > 3;
        const dm = hinten ? d + tief + 12 + r : wo === 'ab' ? d - tief * 0.4 : 3 + r;
        for (const ds of [1, -1, 1.6, -1.6, 2.4, -2.4]) {
          const platz = stelle(marke, dm, o.s + (hinten ? ds * 14 : Math.sign(ds) * (halb + ABSTAND + r + (Math.abs(ds) - 1) * 6)), 0);
          if (!platz) continue;
          if (!hinten) erste.push({ name: marke, o: platz, dreh: 0, platz: true });
          if (marke === 'rundbank') baum(platz.d, platz.s, 1.2, 'linde');
          break;
        }
      }
      // Bäume auf dem Kirchhof, vorn an seinen Ecken
      for (const sg of [-1, 1]) {
        const platz = grundriss(wo === 'ab' ? o.d : 5.6, o.s + sg * (halb + 3.4), KIRCHBAUM, KIRCHBAUM, 0);
        if (Math.abs(platz.s - (a + b) / 2) > (b - a - KIRCHBAUM) / 2 || !lots.every((p) => lueckeZu(p, platz) >= 0.5)) continue;
        lots.push(platz);
        baum(platz.d, platz.s, 0.95 + rnd() * 0.3, kirchbaum);
      }
    }
  }
  let vorige = [];
  for (const [zeile, z] of FORMEN[form][wo].entries()) {
    let n = 0;
    for (let s = a + rnd() * z.luecke[1] * 0.6; s < b; ) {
      // (zweimal dasselbe Haus nebeneinander, das kommt vor, aber nicht oft; nur die Siedlung ist aus einem Guss)
      let name = waehle(haus, rnd());
      for (let i = 0; i < (form === 'siedlung' ? 0 : 3) && vorige.includes(name); i++) name = waehle(haus, rnd());
      const dreh = z.dreh[Math.floor(rnd() * z.dreh.length)] * (Math.PI / 2) + (z.gasse ? Math.PI : 0) + (rnd() - 0.5) * 2 * z.schief;
      const [w, t] = mass(name);
      const [c, q] = [Math.abs(Math.cos(dreh)), Math.abs(Math.sin(dreh))];
      const breit = c * w + q * t;
      const tief = c * t + q * w;
      if (rnd() < z.anteil) {
        const vor = z.ab + rnd() * z.streu * (z.gasse ? -1 : 1);
        let o = null;
        // passt es dort nicht, dann etwas weiter hinten
        for (let i = 0; i < 4 && !o; i++) o = stelle(name, z.gasse ? vor - tief / 2 - i * 2 : vor + tief / 2 + i * 3, s + breit / 2, dreh);
        if (o) {
          vorige = [name, ...vorige].slice(0, Object.keys(haus).length > 2 ? 2 : 1);
          n++;
          // (was hinter ein anderes Haus oder den Platz an der Kirche gerutscht ist, hat vorn keinen Garten)
          if (!zeile && erste.every((e) => Math.abs(e.o.s - o.s) > halbeBreite(e.o) + halbeBreite(o) - 0.5)) erste.push({ name, o, dreh });
          if (rnd() < z.hinten && Object.keys(neben).length) {
            const scheune = waehle(neben, rnd());
            const [sw, st] = mass(scheune);
            const quer = rnd() < 0.5;
            stelle(scheune, o.d + tief / 2 + 5 + rnd() * 5 + (quer ? sw : st) / 2, o.s + (rnd() - 0.5) * 8, (quer ? Math.PI / 2 : 0) + (rnd() - 0.5) * 2 * z.schief);
          }
        }
      }
      s += breit + z.luecke[0] + rnd() * (z.luecke[1] - z.luecke[0]);
      if (z.pause && n >= z.pause[0]) {
        n = 0;
        s += z.pause[1] * (0.6 + rnd() * 0.8);
      }
    }
  }
  // davor die Gärten; auf den Wegen steht kein Baum
  const [wege, zaeune] = [[], []];
  if (vorn) vorgaerten(key, form, rnd, side, erste, a, b, {
    putz: farben,
    put: (name, d, s, farbe, laengs, kehrt = false) => {
      const [w, t] = mass(name);
      const o = grundriss(d, s, w * laengs, t);
      if (d > 1) zaeune.push(o);
      vorn(name, o, farbe, laengs, kehrt ? Math.PI : 0);
    },
    weg: (w) => wege.push(w) && pfad(w),
    gehweg,
  });
  // Bäume in den Gärten, wo Stamm und Krone frei sind (über einen Zaun darf die Krone ragen). Ein Teil steht vor den Häusern: Die
  // dahinter sieht man von der Straße aus kaum, an der Autobahn gar nicht
  const dicht = { haufen: 9, strasse: 8, hufen: 8, einzel: 9, siedlung: 9, eng: 4 }[form];
  const pflanze = (R, [d0, d1], setze) => {
    for (let t = 0; t < 8; t++) {
      const d = d0 + R + rnd() * (d1 - d0 - R);
      const s = a + R + rnd() * (b - a - 2 * R);
      if (!lots.every((p) => abstandZu(p, d, s) >= R) || !zaeune.every((p) => abstandZu(p, d, s) >= STAMM)) continue;
      if (wege.some((w) => s > w.s0 - 0.8 && s < w.s1 + 0.8 && d < w.d1 + 0.8)) continue;
      setze(d, s);
      break;
    }
  };
  for (let i = Math.round((dicht * (b - a)) / 100); i > 0; i--) {
    const davor = wo === 'ab' ? i % 2 === 0 : i % 3 === 0;
    const m = davor && wo === 'land' ? 0.55 + rnd() * 0.3 : 0.6 + rnd() * 0.6;
    pflanze(KRONE * m + 0.3, davor ? GARTEN_VORN[wo] : { land: [1.5, 48], ab: [40, 150] }[wo], (d, s) => baum(d, s, m));
  }
  if (wo === 'ab') for (let i = Math.round((b - a) / 25); i > 0; i--) pflanze(1.6, GARTEN_VORN.ab, (d, s) => baum(d, s, 1, 'strauch'));
  return erste;
}

/** Alle KIRCHWEG Meter hat ein langer Ort eine Kirche, jeder kürzere eine; so nah beieinander ist es links und rechts derselbe Ort. */
export const KIRCHWEG = 560;
const NAH = 90;
/**
 * Was für den Dorflauf [r0, r1] (Meter ab Abschnittsanfang, landcover.js) auf der Seite side gilt: { key (Gegend), form, kirchen (ihre
 * Stellen auf dieser Seite), wand (an der Autobahn steht eine Lärmschutzwand davor, jedes zweite Dorf liegt offen da), keim }. Was
 * links und rechts der Straße nebeneinander liegt, ist ein Ort: Er hat eine Form und eine Kirche, aus beiden Richtungen gesehen.
 * platz(side, s): Passt dort bei s eine Kirche hin? Sonst steht sie gegenüber.
 */
export function dorflauf(sec, side, r0, r1, platz = () => true) {
  const laeufe = [];
  const c = sectionCover(sec);
  for (const [sg, R] of c ? [[-1, c.left], [1, c.right]] : []) for (const [p, q, art] of R) if (art === 'dorf') laeufe.push([p, q, sg]);
  if (!laeufe.some(([p, , sg]) => p === r0 && sg === side)) laeufe.push([r0, r1, -1], [r0, r1, 1]); // (ein Ort ohne Karte: beide Seiten)
  let [a, b] = [r0, r1];
  for (let neu = true; neu; ) {
    neu = false;
    for (const [p, q] of laeufe) {
      if (p >= b + NAH || q <= a - NAH || (p >= a && q <= b)) continue;
      [a, b, neu] = [Math.min(a, p), Math.max(b, q), true];
    }
  }
  // gezählt in der Richtung der Karte: Auf der Rückfahrt ist es derselbe Ort
  const len = sec.len ?? sec.s1 - sec.s0;
  const kehrt = sec.de >= 0 && sec.de & 1 ? -1 : 1;
  const mitte = kehrt > 0 ? (a + b) / 2 : len - (a + b) / 2;
  const ort = hashString(`O${sec.kind}${sec.de >= 0 ? sec.de >> 1 : ''}${sec.place ?? ''}${Math.round(mitte / 60)}`);
  const n = Math.max(1, Math.round((b - a) / KIRCHWEG));
  const kirchen = [];
  for (let i = 0; i < n; i++) {
    const s = a + ((i + 0.5) * (b - a)) / n;
    const wunsch = mulberry32(ort + (kehrt > 0 ? i : n - 1 - i) * 7919)() < 0.5 ? kehrt : -kehrt;
    // (auf der Wunschseite, wenn der Ort dort so weit reicht und kein Fluss im Weg ist, sonst gegenüber)
    const reicht = (sg) => laeufe.some(([p, q, g]) => g === sg && s > p + 30 && s < q - 30) && platz(sg, s);
    const seite = reicht(wunsch) || !reicht(-wunsch) ? wunsch : -wunsch;
    if (seite === side && s > r0 && s < r1) kirchen.push(s);
  }
  const key = dorfKey(gegendBei(sec, (a + b) / 2));
  const keim = hashString(`D${sec.kind}${sec.de ?? ''}${sec.place ?? ''}${Math.round(r0)}${side}`);
  return { key, keim, form: waehle(dorfVon(key).form, mulberry32(ort)()), wand: mulberry32(keim)() < 0.5, kirchen };
}
