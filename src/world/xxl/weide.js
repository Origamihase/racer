// Weiden und Wiesen der Gegenden (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel, damit es
// nicht langweilig wird.“): Wo die Karte Grünland zeigt, war bis dahin überall dieselbe leere Wiese mit ein paar Bäumen.
// Jetzt stehen dort die Tiere, die in echt dort stehen: Schwarzbunte hinter Gräben in der Marsch, Heidschnucken in der
// blühenden Heide, Braunvieh mit Glocken im Allgäu, Schafe hinter Trockenmauern in Irland, Longhorns in Texas. Dazu
// frisch gemähtes Heu, Rundballen, Heumandln und Stadel, Obstwiesen, Blumenwiesen, und auf manchem Mast ein Storchennest.
//
// Eine Fläche kommt aus demselben Plan wie die Äcker (fieldplan.js, an der Autobahn scenery.js planFields) und wird mit
// ihnen gebaut (feldbau.js); was darauf steht, setzt beweide. Welche Gegend was hat, sagt WEIDEN, Quellen in
// plan/GEGENDEN.md. Rein rechnerisch: Dieselbe Stelle sieht in jeder Fahrt gleich aus.
import { hashString, mulberry32 } from '../../util.js';
import { HOLZ, ZAUN } from '../kit/weidesachen.js';
import { STEINFARBEN } from '../kit/waldsachen.js';
import { auswahl, istSued } from './bestand.js';
import { GEGENDEN, waehle } from './gegend.js';

// --- Flächen ---------------------------------------------------------------------------------------------------------------
/**
 * Was aus Grünland wird, gebaut wie eine Feldfrucht (flur.js CROPS): rgb, row, muster (fieldtex.js); wolken: so weit schwankt
 * die Farbe von Stelle zu Stelle, statt in Reihen zu liegen. lang, tief: Maße [von, bis] in Metern.
 *  tiere   Anteil der Flächen, auf denen Tiere stehen, mehr: höchstens so viele Gruppen · zaun: false, wo ein Schäfer sie hütet · graben: Breite der Gräben
 *  baeume  [von, bis] Schattenbäume · raster: Bäume im Abstand von so viel Metern, art: welche (sonst die der Gärten)
 *  streu   Kleines darauf { Art aus bestand.js: Gewicht }, dicht: so viel je 100 m², vorn: nur so tief ab der Straße
 *  heu     true: gemäht, darauf liegt, was in der Gegend üblich ist · kahl: keine Hecken und Baumreihen ringsum
 *  gras    Gegend, zu deren Boden rgb passt: Anderswo wandert die Farbe mit dem Boden (bodenfarbe.js wiesenTon), auf Heide und
 *          Fjell (null) bleibt sie
 */
const W = (rgb, row, muster, o = {}) => ({ rgb, row, muster, h: 0, vorn: 0, quer: 0.4, wiese: true, wolken: 0.07, gras: 'wetterau', lang: [62, 136], tief: [36, 62], ...o });
export const WIESEN = {
  weide: W([0.6, 0.77, 0.37], 17, 'rasen', { tiere: 1, baeume: [0, 2] }),
  // Marsch und Polder: Gräben statt Zäune
  koog: W([0.57, 0.77, 0.38], 17, 'rasen', { tiere: 1, baeume: [0, 0], graben: 2.4, kahl: true, lang: [70, 150], tief: [40, 70] }),
  mahd: W([1, 1, 1], 4.4, 'schwad', { wolken: 0.03, heu: true }),
  obstwiese: W([0.57, 0.75, 0.37], 17, 'rasen', { tiere: 0.45, raster: 9.5, tief: [28, 46] }),
  blumenwiese: W([0.62, 0.78, 0.4], 17, 'rasen', { wolken: 0.1, blumen: true, tief: [30, 52] }),
  // blühendes Heidekraut mit Wacholder und Birken, die Schnucken ohne Zaun
  heideland: W([0.63, 0.5, 0.62], 17, 'rasen', { ohneFlor: [0.46, 0.5, 0.31], wolken: 0.12, gras: null, tiere: 0.6, zaun: false, kahl: true, baeume: [1, 3], streu: { heidekraut: 30, wacholder: 2, strauch: 0.5 }, dicht: 5, vorn: 22, tief: [40, 74] }),
  // kurzer Rasen auf Kalk, Wacholder wie Säulen, eine Schafherde zieht durch
  wacholder: W([0.75, 0.78, 0.46], 17, 'rasen', { wolken: 0.1, tiere: 0.6, zaun: false, baeume: [0, 2], streu: { wacholder: 5, fels: 2, strauch: 1 }, dicht: 0.9, tief: [36, 66] }),
  // Süden: trockenes Gras zwischen Steinen und Büschen
  trockenweide: W([0.8, 0.77, 0.46], 17, 'rasen', { wolken: 0.1, gras: 'toskana', tiere: 0.85, kahl: true, baeume: [0, 3], streu: { trockenstrauch: 5, fels: 3 }, dicht: 1.1 }),
  steppe: W([0.89, 0.79, 0.5], 17, 'rasen', { wolken: 0.1, gras: 'meseta', tiere: 0.75, kahl: true, baeume: [0, 1], streu: { trockenstrauch: 3, salbei: 2, fels: 1 }, dicht: 0.7, lang: [80, 170], tief: [44, 84] }),
  // Hain aus Stein- und Korkeichen (Dehesa, Montado)
  hain: W([0.84, 0.77, 0.47], 17, 'rasen', { wolken: 0.1, gras: 'portugal', tiere: 0.8, mehr: 3, kahl: true, raster: 17, art: { steineiche: 1 }, streu: { trockenstrauch: 1 }, dicht: 0.2, lang: [80, 160], tief: [44, 80] }),
  // Fjell: Zwergsträucher, Flechten, Steine
  fjell: W([0.72, 0.68, 0.46], 17, 'rasen', { wolken: 0.14, gras: null, tiere: 0.7, zaun: false, kahl: true, baeume: [0, 2], streu: { heidekraut: 6, fels: 3, zwergbirke: 1 }, dicht: 1.6, tief: [40, 74] }),
};

// --- Tiere -----------------------------------------------------------------------------------------------------------------
/**
 * Rassen: stueck (kit/weidetiere.js) und die Töne der Instanz, von denen jede Gruppe einen bekommt. zaun: was sie braucht, wo
 * der Hof sonst Draht spannt. platz: so viele Quadratmeter je Gruppe; mehr: höchstens so viele Gruppen.
 */
const R = (stueck, toene = [0xffffff], o = {}) => ({ stueck, toene, ...o });
const RIND = (...toene) => R('rind', toene);
const PFERD = (...toene) => R('pferd', toene, { platz: 1000, mehr: 3, zaun: { litze: 3, latten: 1 } });
export const RASSEN = {
  schwarzbunt: R('schwarzbunt'),
  rotbunt: R('rotbunt'),
  fleckvieh: R('fleckvieh'),
  braunvieh: R('braunvieh'),
  hochland: R('hochland', [0xffffff, 0xffffff, 0xffe2b4, 0x6e5a54]),
  steppenrind: R('steppenrind'),
  longhorn: R('longhorn', [0xffffff, 0xe6d2c0, 0xfff0dc]),
  // einfarbige Rinder
  angus: RIND(0x3a3533, 0x332f2e),
  angler: RIND(0x8a452c, 0x7c3c26),
  hoehenvieh: RIND(0xa05232, 0x93492b),
  gelbvieh: RIND(0xdca566, 0xd09a58),
  glanrind: RIND(0xe3b476, 0xd9a868),
  limpurger: RIND(0xdfa75c, 0xcf9248),
  murnauer: RIND(0xc98c50, 0xb67a40),
  grauvieh: RIND(0xb4b0a8, 0xa7a39b),
  charolais: RIND(0xfff8ea, 0xf7ecd8),
  limousin: RIND(0xc27d44, 0xb5723a),
  blonde: RIND(0xeccb94, 0xe4bf84),
  belgier: RIND(0xf6f6f8, 0xc6ccd6, 0xe8ebf0),
  piemonteser: RIND(0xf1ebdc, 0xe7e0d0),
  chianina: RIND(0xfdf9f0, 0xf6f0e4),
  rotvieh: RIND(0x90452c, 0x82402a),
  asturier: RIND(0xc48a4c, 0xb0743c),
  alentejaner: RIND(0x9a4f2c, 0x8b4526),
  barrosa: RIND(0xb06a3a, 0xa25e32),
  kampfrind: RIND(0x342f2f, 0x2d2928, 0x5a3a2c),
  hereford: RIND(0xa24e2e, 0x964628),
  brahman: RIND(0xd9d6cf, 0xc9c5bd),
  jersey: RIND(0xc89a64, 0xb98a56),
  wagyu: RIND(0x352f2e, 0x2f2a29),
  // Schafe und Ziegen
  schaf: R('schaf', [0xffffff, 0xf8f2e6]),
  deichschaf: R('schaf', [0xffffff], { mehr: 7, platz: 230 }),
  fuchsschaf: R('schaf', [0xf2d8b4, 0xeacba0]),
  gotlandschaf: R('schaf', [0xa4a6aa, 0x8e9095]),
  schwarzkopf: R('schwarzkopf'),
  pommernschaf: R('schwarzkopf', [0xa9b0ba, 0x9aa2ae]),
  schnucke: R('schnucke', [0xffffff], { mehr: 7, platz: 240 }),
  ziege: R('ziege', [0xffffff, 0xd9c4a6, 0x8a705c]),
  waldziege: R('ziege', [0xb98a62, 0xa87a54]),
  schwarzeziege: R('ziege', [0x4a423e, 0x5a4c44, 0xc9b294]),
  // Pferde
  brauner: PFERD(0x8f5c38, 0x7d4e30, 0xa96a40),
  bunte: PFERD(0x8f5c38, 0xb0693a, 0x4a403c, 0xe6e2dc),
  rappe: PFERD(0x4a4442, 0x413c3b),
  schimmel: PFERD(0xffffff, 0xf2f0ec),
  falbe: PFERD(0xe6cb98, 0xdcbe88),
  konik: PFERD(0xb9b2a4, 0xaaa396),
  haflinger: R('haflinger', [0xffffff, 0xf2dfc8], { platz: 1000, mehr: 3, zaun: { latten: 2, litze: 1 } }),
  gans: R('gans', [0xffffff], { platz: 90, mehr: 7 }),
};
// Für Hochlandrinder, Steppenrinder und Longhorns ist die Weidesaison länger.
// Die drei haben eigene Modelle, die übrigen einfarbigen Rinder teilen sich eines.
const STALL = new Set(['schwarzbunt', 'rotbunt', 'fleckvieh', 'braunvieh', 'rind']);
/** Halber Platzbedarf einer Gruppe (m), nach kit/weidetiere.js. */
export const GRUPPE = { schaf: 2.85, schwarzkopf: 2.85, schnucke: 2.85, ziege: 2.85, pferd: 3.6, haflinger: 3.6, gans: 2.2 };
const groesse = (stueck) => GRUPPE[stueck] ?? 4.9;

// --- Gegenden --------------------------------------------------------------------------------------------------------------
/**
 * G(Flächen, Rassen, Zäune, o): jeweils { Name: Gewicht }; 'offen' bleibt Wiese mit Bäumen und Büschen wie bisher.
 * o: heu, was auf der Mahd liegt: 'ballen', 'folie' (gewickelte Ballen über die Wiese verstreut), 'silo' (in einer Reihe am
 * Rand gestapelt), 'heumandl', 'heuwand', 'schober' oder 'schwad' (nichts als die Schwaden) · holz: Ton des Zauns
 * (kit/weidesachen.js HOLZ) · hirt: diese Tiere hütet ein Schäfer, wo kein Zaun steht; frei: überall · storch, stadel: Anteil
 * der Flächen mit Storchennest und der Mahd mit Heustadel
 */
const G = (flaechen, tiere, zaun = { draht: 3, litze: 1 }, o = {}) => ({ flaechen, tiere, zaun, heu: { ballen: 3, silo: 1.4, folie: 1, schwad: 1 }, holz: 'grau', storch: 0, stadel: 0, ...o });
const STEIN = { mauer: 5, draht: 2 };
export const WEIDEN = {
  // --- Deutschland, von Norden nach Süden --------------------------------------------------------------------------------
  marsch: G({ koog: 6, mahd: 2, offen: 1 }, { schwarzbunt: 5, deichschaf: 4, gans: 1 }, { latten: 1 }, { holz: 'braun' }),
  nordseeinsel: G({ weide: 5, mahd: 1, offen: 3 }, { deichschaf: 5, schwarzbunt: 2, brauner: 1 }, { draht: 1, latten: 1 }, { holz: 'braun' }),
  foehr: G({ koog: 4, weide: 2, mahd: 2, offen: 1 }, { schwarzbunt: 5, deichschaf: 3, brauner: 1 }, { latten: 1 }, { holz: 'braun' }),
  altesland: G({ koog: 3, obstwiese: 3, mahd: 2, offen: 1 }, { schwarzbunt: 3, deichschaf: 2, brauner: 1 }, { latten: 1 }, { holz: 'weiss' }),
  knicks: G({ weide: 6, mahd: 2, offen: 1.5 }, { angler: 3, rotbunt: 3, schwarzbunt: 3, brauner: 2 }),
  ostsee: G({ weide: 4, mahd: 3, blumenwiese: 1, offen: 2 }, { schwarzbunt: 4, pommernschaf: 3, brauner: 1 }, undefined, { storch: 0.15 }),
  seen: G({ weide: 4, mahd: 3, offen: 2 }, { schwarzbunt: 5, brauner: 2, schaf: 1 }, undefined, { storch: 0.2 }),
  spreewald: G({ mahd: 5, weide: 3, offen: 1.5 }, { schwarzbunt: 3, schaf: 1 }, undefined, { heu: { schober: 1 }, storch: 0.4 }),
  oberlausitz: G({ weide: 3, mahd: 3, blumenwiese: 1, offen: 2 }, { schwarzbunt: 4, schaf: 2 }, undefined, { storch: 0.15 }),
  brandenburg: G({ weide: 5, mahd: 3, offen: 2 }, { schwarzbunt: 5, brauner: 1, schaf: 1 }, undefined, { storch: 0.3 }),
  heide: G({ heideland: 6, weide: 2, mahd: 1, offen: 1 }, { schwarzbunt: 2, brauner: 2 }, { latten: 2, draht: 1 }, { hirt: { schnucke: 1 } }),
  altmark: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 5, brauner: 1 }, undefined, { storch: 0.35 }),
  moor: G({ weide: 5, mahd: 2, heideland: 1, offen: 1 }, { schwarzbunt: 6, gans: 1, brauner: 2 }, undefined, { hirt: { schaf: 1 } }),
  niederrhein: G({ weide: 5, mahd: 2, obstwiese: 1, offen: 1.5 }, { schwarzbunt: 5, rotbunt: 2, brauner: 1, schaf: 1 }),
  muensterland: G({ weide: 6, mahd: 2, offen: 1.5 }, { rotbunt: 4, brauner: 4, schwarzbunt: 2 }, { latten: 2, draht: 2 }),
  ruhrgebiet: G({ weide: 5, mahd: 2, blumenwiese: 1, offen: 2 }, { bunte: 5, schwarzbunt: 2, schaf: 1 }, { litze: 2, latten: 1 }),
  boerde: G({ weide: 4, mahd: 3, offen: 2 }, { schwarzbunt: 4, schaf: 2, brauner: 1 }),
  leipzig: G({ weide: 4, mahd: 3, blumenwiese: 1, offen: 2 }, { schwarzbunt: 5, schaf: 1, brauner: 1 }),
  harz: G({ weide: 4, blumenwiese: 3, mahd: 2, offen: 1.5 }, { hoehenvieh: 5, ziege: 1 }, { latten: 2, draht: 2 }),
  weserbergland: G({ weide: 4, mahd: 3, obstwiese: 1, offen: 1.5 }, { schwarzbunt: 3, schaf: 3, brauner: 1 }),
  sauerland: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 3, hoehenvieh: 3, brauner: 1 }),
  siegerland: G({ weide: 5, mahd: 2, blumenwiese: 1, offen: 1.5 }, { hoehenvieh: 5, schwarzbunt: 1 }),
  bergisch: G({ weide: 5, obstwiese: 2, mahd: 2, offen: 1 }, { schwarzbunt: 3, rotbunt: 2, bunte: 3 }, { draht: 2, latten: 1, litze: 1 }),
  wetterau: G({ obstwiese: 6, weide: 2, mahd: 2, offen: 1 }, { schaf: 3, brauner: 2, rotbunt: 1 }, { draht: 2, latten: 1 }),
  westerwald: G({ weide: 4, mahd: 3, obstwiese: 1, offen: 1.5 }, { hoehenvieh: 3, schwarzbunt: 2, bunte: 2 }),
  mosel: G({ weide: 3, mahd: 2, obstwiese: 2, offen: 2 }, { glanrind: 2, ziege: 2, schaf: 1 }),
  weinrhein: G({ obstwiese: 3, weide: 3, mahd: 2, offen: 2 }, { glanrind: 3, ziege: 1, brauner: 1 }),
  weinstrasse: G({ obstwiese: 4, mahd: 2, weide: 2, offen: 2 }, { glanrind: 3, schaf: 2 }),
  pfaelzerwald: G({ weide: 4, mahd: 3, obstwiese: 1, offen: 1.5 }, { glanrind: 5, ziege: 1 }),
  eifel: G({ weide: 6, mahd: 3, blumenwiese: 1, offen: 1 }, { schwarzbunt: 5, hoehenvieh: 2, haflinger: 1 }),
  hunsrueck: G({ weide: 5, mahd: 3, blumenwiese: 1, offen: 1.5 }, { glanrind: 4, schwarzbunt: 2 }),
  spessart: G({ obstwiese: 3, weide: 3, mahd: 2, offen: 1.5 }, { hoehenvieh: 3, schaf: 2, haflinger: 1 }, { latten: 1, draht: 2 }),
  kaiserstuhl: G({ obstwiese: 4, blumenwiese: 2, mahd: 2, weide: 1, offen: 1 }, { fleckvieh: 3, schaf: 1, ziege: 1 }),
  schwarzwald: G({ weide: 6, mahd: 3, blumenwiese: 2, offen: 1 }, { fleckvieh: 6, haflinger: 2, ziege: 1 }, { latten: 3, draht: 1 }, { holz: 'braun' }),
  rheinebene: G({ mahd: 3, obstwiese: 3, weide: 2, offen: 2 }, { bunte: 4, schwarzbunt: 1, schaf: 1 }, { litze: 1, latten: 1 }, { storch: 0.2 }),
  wuerttemberg: G({ obstwiese: 6, mahd: 2, weide: 2, offen: 1 }, { limpurger: 3, schaf: 3, brauner: 1 }),
  alb: G({ wacholder: 5, blumenwiese: 2, weide: 2, mahd: 2, offen: 1 }, { brauner: 3, fleckvieh: 3 }, { latten: 3, draht: 1 }, { hirt: { schaf: 1 }, holz: 'braun' }),
  bodensee: G({ obstwiese: 5, weide: 3, mahd: 2, offen: 1 }, { braunvieh: 5, fleckvieh: 1 }),
  oberschwaben: G({ weide: 6, mahd: 4, blumenwiese: 1, offen: 0.8 }, { braunvieh: 7, haflinger: 1 }, { latten: 1, draht: 2, litze: 1 }, { stadel: 0.3, holz: 'braun' }),
  mainfranken: G({ obstwiese: 4, mahd: 2, weide: 2, wacholder: 1, offen: 2 }, { gelbvieh: 4, schaf: 1 }, undefined, { hirt: { schaf: 1 } }),
  rhoen: G({ blumenwiese: 4, weide: 5, mahd: 2, offen: 1 }, { schwarzkopf: 6, hoehenvieh: 1 }, { draht: 2, latten: 1 }),
  vogelsberg: G({ weide: 6, mahd: 2, blumenwiese: 1, offen: 1 }, { hoehenvieh: 5, schwarzbunt: 2 }),
  nordhessen: G({ weide: 4, mahd: 3, obstwiese: 1, offen: 1.5 }, { schwarzbunt: 3, schwarzkopf: 2, hoehenvieh: 1 }),
  thueringen: G({ mahd: 3, weide: 3, obstwiese: 2, wacholder: 1, offen: 1.5 }, { schaf: 4, schwarzbunt: 2 }, undefined, { hirt: { schaf: 1 } }),
  thueringerwald: G({ blumenwiese: 4, weide: 4, mahd: 2, offen: 1 }, { waldziege: 4, hoehenvieh: 3 }, { latten: 2, draht: 1 }),
  erzgebirge: G({ blumenwiese: 4, weide: 4, mahd: 2, offen: 1 }, { hoehenvieh: 4, schwarzbunt: 2 }, { latten: 2, draht: 1 }),
  sachsen: G({ weide: 4, mahd: 3, obstwiese: 2, offen: 1.5 }, { schwarzbunt: 5, schaf: 1, brauner: 1 }),
  reichswald: G({ mahd: 3, weide: 3, obstwiese: 1, offen: 2 }, { fleckvieh: 3, schaf: 2, brauner: 1 }),
  fraenkischealb: G({ obstwiese: 3, wacholder: 2, weide: 3, mahd: 2, offen: 1 }, { fuchsschaf: 3, gelbvieh: 3, fleckvieh: 1 }, undefined, { hirt: { fuchsschaf: 1 } }),
  mittelfranken: G({ weide: 4, mahd: 3, obstwiese: 2, offen: 1.5 }, { gelbvieh: 4, fleckvieh: 3, schaf: 1 }),
  oberpfalz: G({ weide: 4, mahd: 3, offen: 2 }, { fleckvieh: 5, hoehenvieh: 2 }),
  bayerwald: G({ weide: 5, mahd: 3, blumenwiese: 2, offen: 1 }, { fleckvieh: 6, schaf: 1 }, { latten: 2, draht: 1 }, { holz: 'braun' }),
  hallertau: G({ mahd: 3, weide: 3, offen: 2 }, { fleckvieh: 5, brauner: 1 }),
  niederbayern: G({ mahd: 3, weide: 4, offen: 1.5 }, { fleckvieh: 6, brauner: 1 }),
  oberland: G({ weide: 6, mahd: 4, blumenwiese: 1, offen: 0.8 }, { fleckvieh: 5, murnauer: 2, haflinger: 2 }, { latten: 3, draht: 1, litze: 1 }, { stadel: 0.35, holz: 'braun' }),
  alpen: G({ weide: 6, mahd: 4, blumenwiese: 2, offen: 0.6 }, { braunvieh: 5, fleckvieh: 3, haflinger: 2, grauvieh: 1, ziege: 1 }, { latten: 3, stangen: 1 }, { heu: { heumandl: 4, heuwand: 2, schwad: 1 }, stadel: 0.55, holz: 'braun' }),
  mitte: G({ weide: 5, mahd: 3, obstwiese: 1, offen: 1.5 }, { schwarzbunt: 5, schaf: 1, brauner: 1 }),
  // --- Nachbarn und der Rest der Welt --------------------------------------------------------------------------------------
  wien: G({ weide: 4, mahd: 3, blumenwiese: 1, offen: 2 }, { fleckvieh: 3, steppenrind: 3, gans: 2 }, { latten: 1, draht: 2 }, { storch: 0.25 }),
  steiermark: G({ obstwiese: 4, weide: 4, mahd: 3, offen: 1 }, { fleckvieh: 5, schimmel: 2 }, { latten: 3, draht: 1 }, { heu: { heumandl: 2, ballen: 2, schwad: 1 }, holz: 'braun' }),
  mittelland: G({ obstwiese: 4, weide: 5, mahd: 3, offen: 0.8 }, { fleckvieh: 4, braunvieh: 3 }, { draht: 2, litze: 2, latten: 1 }),
  elsass: G({ weide: 4, obstwiese: 2, mahd: 2, offen: 1.5 }, { schwarzbunt: 4, gans: 2 }, undefined, { storch: 0.5 }),
  nordfrankreich: G({ weide: 6, obstwiese: 2, mahd: 2, offen: 1.5 }, { charolais: 5, rotbunt: 3 }),
  landes: G({ weide: 5, mahd: 2, offen: 2.5 }, { blonde: 4, limousin: 3, gans: 2, schaf: 1 }),
  provence: G({ trockenweide: 6, mahd: 1, offen: 2 }, { schimmel: 4, kampfrind: 3, schaf: 2 }, { draht: 3, mauer: 1 }),
  mittelmeer: G({ trockenweide: 6, hain: 1, offen: 2 }, { ziege: 3, schaf: 3 }, STEIN),
  toskana: G({ trockenweide: 4, weide: 2, mahd: 3, offen: 1.5 }, { chianina: 5, steppenrind: 3, schaf: 1 }, { latten: 2, draht: 2 }, { heu: { ballen: 1 } }),
  sueditalien: G({ trockenweide: 7, offen: 2 }, { steppenrind: 3, schaf: 3, ziege: 2 }, STEIN),
  poebene: G({ mahd: 5, weide: 3, offen: 2 }, { schwarzbunt: 4, piemonteser: 3 }, undefined, { heu: { ballen: 2, schwad: 2 } }),
  apennin: G({ weide: 3, trockenweide: 3, mahd: 2, offen: 1 }, { schaf: 5, chianina: 3 }, { draht: 2, latten: 1 }, { heu: { ballen: 1 } }),
  meseta: G({ hain: 5, steppe: 4, offen: 1.5 }, { kampfrind: 4, schaf: 4 }, { mauer: 2, draht: 3 }),
  atlantik: G({ weide: 7, mahd: 2, obstwiese: 1, offen: 1 }, { schwarzbunt: 4, asturier: 4, rappe: 1 }, { draht: 2, latten: 1, mauer: 1 }),
  portugal: G({ hain: 6, trockenweide: 2, offen: 1.5 }, { alentejaner: 4, schaf: 2, barrosa: 1, schimmel: 1 }, { draht: 3, mauer: 1 }),
  kanaren: G({ trockenweide: 5, offen: 3 }, { ziege: 1 }, { mauer: 1 }),
  polder: G({ koog: 8, mahd: 2, offen: 0.5 }, { schwarzbunt: 6, deichschaf: 3, rappe: 1 }, { latten: 1 }, { heu: { silo: 2, ballen: 1, schwad: 1 }, holz: 'dunkel' }),
  veluwe: G({ heideland: 3, weide: 5, mahd: 2, offen: 1 }, { rotbunt: 4, schwarzbunt: 2 }, undefined, { hirt: { hochland: 1 } }),
  flandern: G({ weide: 6, mahd: 2, obstwiese: 1, offen: 1 }, { belgier: 5, schwarzbunt: 1, brauner: 1 }),
  ardennen: G({ weide: 6, mahd: 3, blumenwiese: 1, offen: 1 }, { belgier: 5, haflinger: 1 }),
  daenemark: G({ weide: 5, mahd: 3, offen: 2 }, { rotvieh: 4, schwarzbunt: 3, schaf: 1 }),
  schweden: G({ weide: 5, mahd: 3, blumenwiese: 1, offen: 1.5 }, { rotvieh: 5, gotlandschaf: 2 }, { stangen: 4, draht: 1 }),
  norwegen: G({ weide: 5, mahd: 3, blumenwiese: 1, offen: 1.5 }, { rotvieh: 4, schaf: 5, falbe: 1.4, ziege: 1.4 }, { stangen: 3, draht: 2 }, { heu: { folie: 3, heuwand: 2, ballen: 1 } }),
  finnland: G({ weide: 4, mahd: 3, offen: 2 }, { rotbunt: 6, schaf: 1 }, { stangen: 3, draht: 2 }, { heu: { ballen: 2, heumandl: 2, silo: 1 } }),
  lappland: G({ fjell: 6, mahd: 1, offen: 3 }, { rotbunt: 1 }, { stangen: 1 }, { heu: { heuwand: 1 }, hirt: { schaf: 1 } }),
  masowien: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 5, konik: 2, gans: 1 }, undefined, { storch: 0.55 }),
  schlesien: G({ weide: 4, mahd: 3, offen: 2 }, { schwarzbunt: 5, schaf: 2 }, undefined, { storch: 0.3 }),
  litauen: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 5, brauner: 1 }, undefined, { storch: 0.55 }),
  boehmen: G({ weide: 4, mahd: 3, blumenwiese: 1, offen: 1.5 }, { fleckvieh: 6, rappe: 1, schimmel: 1 }),
  slawonien: G({ weide: 5, mahd: 2, offen: 2 }, { steppenrind: 4, fleckvieh: 3 }, { latten: 1, draht: 2 }, { storch: 0.35 }),
  kroatien: G({ trockenweide: 4, weide: 3, mahd: 1, offen: 1.5 }, { schaf: 5, ziege: 1, fleckvieh: 1 }, STEIN),
  england: G({ weide: 9, mahd: 1, offen: 0.6 }, { schaf: 5, schwarzbunt: 2, hereford: 2 }, { mauer: 2, latten: 2, draht: 2 }),
  schottland: G({ heideland: 4, weide: 5, offen: 1 }, { hochland: 4, angus: 3, schwarzkopf: 3 }, STEIN, { hirt: { schwarzkopf: 1 } }),
  irland: G({ weide: 9, mahd: 1, offen: 0.6 }, { schaf: 3, angus: 3, schwarzbunt: 2, schimmel: 2 }, { mauer: 5, draht: 1 }),
  malta: G({ trockenweide: 5, offen: 2 }, { ziege: 3, schaf: 2 }, { mauer: 1 }),
  florida: G({ weide: 5, offen: 3 }, { brahman: 5, brauner: 2 }, { draht: 3, bretter: 1 }, { holz: 'dunkel' }),
  suedstaaten: G({ weide: 6, mahd: 2, offen: 1.5 }, { brauner: 4, angus: 4 }, { bretter: 3, zickzack: 1, draht: 1 }, { heu: { ballen: 1 }, holz: 'weiss' }),
  texas: G({ steppe: 7, offen: 2 }, { longhorn: 5, hereford: 2, angus: 1 }, { draht: 1 }),
  praerie: G({ steppe: 5, mahd: 3, weide: 2, offen: 1.5 }, { angus: 5, hereford: 3 }, { draht: 1 }, { heu: { ballen: 1 } }),
  neuengland: G({ weide: 6, mahd: 2, offen: 1 }, { schwarzbunt: 5, jersey: 2 }, { mauer: 3, zickzack: 1, latten: 1 }),
  grosseseen: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 6, brauner: 1 }, { draht: 3, bretter: 1 }, { heu: { ballen: 2, silo: 2 } }),
  rockies: G({ steppe: 4, weide: 2, mahd: 2, offen: 2 }, { angus: 4, bunte: 3, hereford: 1 }, { zickzack: 3, draht: 2 }, { heu: { ballen: 1 } }),
  suedwesten: G({ steppe: 3, offen: 6 }, { hereford: 3, bunte: 1, schaf: 1 }, { draht: 1 }),
  grossesbecken: G({ steppe: 5, offen: 3 }, { bunte: 4, angus: 2, schaf: 1 }, { draht: 1 }),
  kalifornien: G({ steppe: 5, hain: 2, offen: 2 }, { angus: 4, schwarzbunt: 2 }, { draht: 3, bretter: 1 }, { holz: 'dunkel' }),
  pazifik: G({ weide: 5, mahd: 3, offen: 1.5 }, { schwarzbunt: 5, schaf: 1 }),
  mexiko: G({ steppe: 5, offen: 4 }, { ziege: 3, brahman: 2, hereford: 1 }, { draht: 2, mauer: 1 }),
  karibik: G({ weide: 5, offen: 3 }, { brahman: 4, ziege: 2 }, { draht: 1 }),
  jordanien: G({ steppe: 5, offen: 3 }, { schwarzeziege: 1 }, { mauer: 1 }, { hirt: { schwarzkopf: 3, schwarzeziege: 2 }, frei: true }),
  armenien: G({ steppe: 4, weide: 3, blumenwiese: 1, offen: 1.5 }, { schaf: 4, asturier: 2, brauner: 1 }, { mauer: 1, draht: 1 }),
  kap: G({ steppe: 5, weide: 1, offen: 3 }, { schaf: 5, rotbunt: 1 }, { draht: 1 }),
  japan: G({ weide: 3, mahd: 2, offen: 3 }, { wagyu: 5, schwarzbunt: 1 }, { latten: 1, draht: 1 }),
};

// --- Planen ------------------------------------------------------------------------------------------------------------------
/** So viele Meter an der Straße gehört das Land einem Hof: Er hält zwei Rassen und setzt überall denselben Zaun. */
export const HOF = 1400;
const hoefe = new Map();
function hof(key, strasse, nr) {
  const name = `${key}|${strasse}|${nr}`;
  let h = hoefe.get(name);
  if (h) return h;
  const rnd = mulberry32(hashString('Hof' + name));
  const dort = WEIDEN[key];
  const zwei = (w) => {
    const a = waehle(w, rnd());
    const { [a]: weg, ...rest } = w;
    return [a, weg && Object.keys(rest).length ? waehle(rest, rnd()) : a];
  };
  h = {
    tiere: zwei(dort.tiere), hirt: zwei(dort.hirt ?? dort.tiere), zaun: waehle(dort.zaun, rnd()), holz: HOLZ[dort.holz][Math.floor(rnd() * 3)],
    heu: waehle(dort.heu, rnd()), stein: Math.floor(rnd() * 1000),
  };
  hoefe.set(name, h);
  return h;
}
/** Die Herden (kit/weidetiere.js), die in der Gegend key vorkommen: Wer dorthin fährt, näht sie vorher (world.js). */
export function herdenVon(key) {
  const { tiere, hirt = {}, storch } = WEIDEN[key] ?? WEIDEN.mitte;
  return [...new Set([...Object.keys(tiere), ...Object.keys(hirt)].map((n) => RASSEN[n].stueck).concat(storch ? 'storch' : []))];
}
/** Zäune, die auch um eine gemähte Wiese stehen: Sie sind für immer gebaut. */
const FEST = new Set(['mauer', 'stangen', 'zickzack']);

/**
 * Was die Gegend key aus einem Stück Grünland macht, das ort Meter nach dem Anfang der Straße strasse liegt: null (offene
 * Wiese) oder, was der Eintrag seiner Fläche dafür braucht (fieldplan.js): { wiese (WIESEN), key, rasse (RASSEN, oder null), zaun
 * (kit/weidesachen.js, oder null), holz, stein (Töne), heu, nr (Samen) }. Zieht immer fünf Zahlen aus rnd.
 */
export function wiesenplan(key, rnd, strasse, ort) {
  const [r1, r2, r3, r4, r5] = [rnd(), rnd(), rnd(), rnd(), rnd()];
  const k = WEIDEN[key] ? key : 'mitte';
  const dort = WEIDEN[k];
  const wiese = waehle(dort.flaechen, r1);
  if (wiese === 'offen') return null;
  const C = WIESEN[wiese];
  const h = hof(k, strasse, Math.floor(ort / HOF));
  const frei = C.zaun === false || dort.frei === true;
  const rasse = r2 < (C.tiere ?? 0) ? (frei ? h.hirt : h.tiere)[r3 < 0.62 ? 0 : 1] : null;
  // (Pferde stehen nie hinter Draht, sonst hat auch ihre Koppel den Zaun des Hofs: weiße Bretter in Kentucky, Mauern in Irland)
  const statt = h.zaun === 'draht' && RASSEN[rasse]?.zaun;
  const zaun = frei || C.graben ? null : rasse ? (statt ? waehle(statt, r4) : h.zaun) : FEST.has(h.zaun) ? h.zaun : null;
  const steine = STEINFARBEN[GEGENDEN[k].stein];
  return { wiese, key: k, rasse, zaun, holz: h.holz, stein: steine[h.stein % steine.length], heu: h.heu, nr: Math.floor(r5 * 0x7fffffff) };
}

// --- Aufstellen --------------------------------------------------------------------------------------------------------------
const TAU = Math.PI * 2;
/** Größe von Kleinem auf der Weide, von … bis. */
const KLEIN = { heidekraut: [0.95, 1.5], wacholder: [0.75, 1.7], strauch: [0.6, 1.1], fels: [0.45, 1.2], trockenstrauch: [0.35, 0.85], salbei: [0.45, 0.85], zwergbirke: [0.7, 1.1] };
/** Farben der Folie um die Heuballen und des trockenen Heus darin. */
const FOLIE = [0xf4f7f2, 0xf4f7f2, 0xbcd8bc, 0x54585c];
const HEUBALLEN = [0xdcd49a, 0xd0ca90];
/** Farbe, die auf der Blumenwiese überwiegt: Margeriten weiß, Hahnenfuß, Klee und Storchschnabel. */
const WIESENTON = [0xffffff, 0xffe486, 0xf8c4d8, 0xdccbff];
/** Obstwiese: Apfel, Birne, Kirsche, hier und da ein Nussbaum. */
const STREUOBST = { obst: 9, laub: 1 };

/**
 * Stellt auf die Fläche f (fieldplan.js, mit den Angaben aus wiesenplan) mit der Art C (WIESEN), was auf ihr zwischen den
 * Stellen a und b steht: ruft put(art, d, s, rot, [sx, sy, sz], rgb, y) auf wie flur.js bestelle. Gewürfelt wird immer für die
 * ganze Fläche, so passen zwei Stücke der Straße aneinander.
 * rand(s): so weit liegt der Rand der Straße an der Stelle s von ihrer Mitte weg (der Zaun folgt ihm) · weit: Anteil der
 * Tiefe, in der Kleines liegt (Autobahn: weniger) · wuchs: Maßstab der Bäume · tor: ein Gatter zur Straße
 */
export function beweide(f, C, a, b, put, { weit = 1, rand = () => 0, wuchs = 1, tor = true, laub } = {}) {
  if (C.leer) return;
  const { side, d0, d1, s0, s1 } = f;
  const g = laub ? { ...GEGENDEN[f.key], laub } : GEGENDEN[f.key];
  const rnd = mulberry32((f.nr + Math.round((s0 - (f.saat ?? s0)) * 7)) >>> 0);
  const [L, T] = [s1 - s0, d1 - d0];
  const ZUR_STRASSE = side < 0 ? 0 : Math.PI;
  const stelle = (art, d, s, rot, mass, farbe, y = 0) => {
    if (s < a || s >= b) return;
    // Erst hier auslassen. Die Plätze der Gruppe sind bereits ausgelost,
    // damit Tor, Bäume und Sträucher an ihren alten Stellen bleiben.
    if (C.stall && STALL.has(art)) return;
    if (C.storchFort && art === 'storch') return;
    if (C.ungeschnitten && (art === 'ballen' || art === 'schober' || art === 'heuwand' || art === 'heumandl')) return;
    if (C.farbeAmTag && (art === 'heide' || art === 'schilf')) farbe = C.farbeAmTag;
    put(art, d, s, rot, typeof mass === 'number' ? [mass, mass, mass] : mass, [(farbe >> 16) / 255, ((farbe >> 8) & 255) / 255, (farbe & 255) / 255], y);
  };
  // was schon steht: [d, s, Halbmesser]
  const da = [];
  const frei = (d, s, r) => da.every(([x, y, q]) => (x - d) ** 2 + (y - s) ** 2 >= (q + r) ** 2);
  const von = (p, r) => p[0] + (p[1] - p[0]) * r;

  // --- Zaun ringsum ---
  /** Ein Stück von [d, s] nach [d, s], so viele Teile, wie es braucht, jedes ein wenig gestreckt. */
  const kante = (name, [da0, sa], [db0, sb], farbe) => {
    const n = Math.max(1, Math.round(Math.hypot(db0 - da0, sb - sa) / ZAUN[name]));
    for (let i = 0; i < n; i++) {
      const [p0, p1] = [sa + ((sb - sa) * i) / n, sa + ((sb - sa) * (i + 1)) / n];
      const s = (p0 + p1) / 2;
      if (s < a || s >= b) continue;
      const [q0, q1] = [da0 + ((db0 - da0) * i) / n + rand(p0), da0 + ((db0 - da0) * (i + 1)) / n + rand(p1)];
      stelle(name, (q0 + q1) / 2 - rand(s), s, Math.atan2(side * (q1 - q0), p0 - p1), [1, 1, Math.hypot(q1 - q0, p1 - p0) / ZAUN[name]], farbe);
    }
  };
  // (die Enden liegen ein paar Zentimeter innen: Sie gehören immer genau einem Stück der Straße)
  const [e0, e1] = side > 0 ? [s0 + 0.05, s1 - 0.05] : [s1 - 0.05, s0 + 0.05];
  const offen = rnd();
  if (f.zaun) {
    const farbe = f.zaun === 'mauer' ? f.stein : f.zaun === 'litze' ? 0xffffff : f.holz;
    if (tor && f.rasse && L > 24) {
      // das Gatter steht vorn an der Straße, dahinter die Tränke
      const m = s0 + L * (0.2 + offen * 0.6);
      const h = (Math.sign(e1 - e0) * ZAUN.gatter) / 2;
      kante(f.zaun, [d0, e0], [d0, m - h], farbe);
      kante('gatter', [d0, m - h], [d0, m + h], 0xffffff);
      kante(f.zaun, [d0, m + h], [d0, e1], farbe);
      da.push([d0 + 2.4, m, 1.3]);
    } else kante(f.zaun, [d0, e0], [d0, e1], farbe);
    kante(f.zaun, [d0, e1], [d1, e1], farbe);
    kante(f.zaun, [d1, e1], [d1, e0], farbe);
    kante(f.zaun, [d1, e0], [d0, e0], farbe);
  }
  // Marsch und Polder: Schilf an den Gräben; ein kurzes Stück Zaun mit dem Gatter steht dort, wo der Weg hinüberführt
  const g0 = C.graben ?? 0;
  if (g0) {
    for (let s = s0 + 1 + rnd() * 3; s < s1 - 1; s += 2.2 + rnd() * 4) stelle('schilf', d0 + (rnd() < 0.5 ? 0.3 : g0 - 0.3), s, rnd() * TAU, 0.75 + rnd() * 0.45, 0xf4ffe2);
    for (let d = d0 + g0 + 1; d < d1 - 1; d += 2.6 + rnd() * 5) stelle('schilf', d, s1 - (rnd() < 0.5 ? 0.3 : g0 - 0.3), rnd() * TAU, 0.7 + rnd() * 0.45, 0xf4ffe2);
    if (tor && L > 40) {
      const m = s0 + L * (0.2 + offen * 0.55);
      const h = (Math.sign(e1 - e0) * ZAUN.gatter) / 2;
      const w = Math.sign(e1 - e0) * ZAUN.latten;
      const d = d0 + g0 + 0.5;
      kante('latten', [d, m - h - w], [d, m - h], f.holz);
      kante('gatter', [d, m - h], [d, m + h], 0xffffff);
      kante('latten', [d, m + h], [d, m + h + w], f.holz);
      da.push([d + 2.4, m, 1.3]);
    }
  }
  // hier drinnen steht alles, mit etwas Abstand zu Zaun und Graben
  const [i0, i1, j0, j1] = [d0 + g0 + 0.7, d1 - 0.7, s0 + 0.7, s1 - g0 - 0.7];

  // --- Bäume ---
  const baum = (arten, d, s, k0, k1) => {
    const [art, farbe, form] = auswahl(arten, rnd, g);
    const k = Math.min(k0 + rnd() * (k1 - k0), art.max) * wuchs;
    stelle(form, d, s, rnd() * TAU, [k * art.b, k * art.h * (0.92 + rnd() * 0.2), k * art.b], farbe);
  };
  if (C.raster) {
    const arten = C.art ?? (istSued(g) ? g.frei : STREUOBST);
    const [nd, ns] = [Math.max(1, Math.round((T - 5) / C.raster)), Math.max(1, Math.round((L - 5) / C.raster))];
    for (let i = 0; i <= nd; i++) {
      for (let j = 0; j <= ns; j++) {
        const [d, s] = [d0 + 2.5 + ((T - 5) * i) / nd + (rnd() - 0.5) * 1.8, s0 + 2.5 + ((L - 5) * j) / ns + (rnd() - 0.5) * 1.8];
        // (Lücken, wo ein alter Baum gefallen ist)
        if (rnd() < 0.12 || !frei(d, s, 1)) continue;
        baum(arten, d, s, 0.95, 1.35);
        da.push([d, s, 1]);
      }
    }
  } else if (C.baeume) {
    // Schattenbäume, lieber hinten als vorn
    for (let n = Math.floor(C.baeume[0] + rnd() * (C.baeume[1] - C.baeume[0] + 0.999)); n > 0; n--) {
      const [d, s] = [i0 + (i1 - i0) * (0.3 + 0.62 * Math.sqrt(rnd())), j0 + 2 + rnd() * (j1 - j0 - 4)];
      const stamm = rnd();
      if (!frei(d, s, 3)) continue;
      baum(g.frei, d, s, 1.15 + stamm * 0.3, 1.6 + stamm * 0.3);
      da.push([d, s, 1.6]);
    }
  }

  // --- Heu, Stadel, Storchennest ---
  if (C.heu) {
    if (rnd() < WEIDEN[f.key].stadel && T > 20 && L > 20) {
      const [d, s] = [d0 + T * (0.3 + rnd() * 0.45), s0 + 6 + rnd() * (L - 12)];
      stelle('heustadel', d, s, ZUR_STRASSE + (rnd() - 0.5) * 0.7, 1, 0xffffff);
      da.push([d, s, 4.6]);
    }
    heuen(f.heu, { i0, i1: i0 + (i1 - i0) * weit, j0, j1, luft: 1 / Math.sqrt(weit) }, rnd, { stelle, frei, da });
  }
  if (rnd() < WEIDEN[f.key].storch && (C.heu || C.tiere === 1)) {
    const [d, s] = [i0 + 1.6 + rnd() * 3, j0 + 3 + rnd() * (j1 - j0 - 6)];
    if (frei(d, s, 0.6)) {
      stelle('storch', d, s, rnd() * TAU, 1, 0xffffff);
      da.push([d, s, 0.9]);
    }
  }

  // --- Tiere ---
  if (f.rasse) {
    const { stueck, toene, mehr = 5, platz } = RASSEN[f.rasse];
    const r = groesse(stueck);
    const eng = r < 3; // Schafe, Ziegen und Gänse halten sich beieinander, Rinder und Pferde verteilen sich
    const n = Math.min(mehr, C.mehr ?? mehr, Math.max(1, Math.round((T * L) / (platz ?? (eng ? 420 : 950)))));
    const [x0, x1, y0, y1] = [i0 + r, i1 - r, j0 + r, j1 - r];
    if (x1 > x0 && y1 > y0) {
      const mitte = [x0 + (x1 - x0) * rnd() * 0.6, y0 + (y1 - y0) * (0.25 + rnd() * 0.5)];
      const umkreis = r * 1.5 * Math.sqrt(n);
      const blick = rnd() * TAU;
      for (let i = 0; i < n; i++) {
        for (let t = 0; t < 40; t++) {
          let [d, s] = [x0 + (x1 - x0) * rnd() ** 1.4, y0 + (y1 - y0) * rnd()];
          if (eng) {
            const [w, q] = [rnd() * TAU, Math.sqrt(rnd()) * umkreis];
            [d, s] = [Math.min(x1, Math.max(x0, mitte[0] + Math.sin(w) * q)), Math.min(y1, Math.max(y0, mitte[1] + Math.cos(w) * q * 1.4))];
          }
          if (!frei(d, s, r * 0.94)) continue;
          stelle(stueck, d, s, blick + (rnd() - 0.5) * 1.8, 0.95 + rnd() * 0.12, toene[Math.floor(rnd() * toene.length)]);
          da.push([d, s, r * 0.94]);
          break;
        }
      }
    }
  }

  // --- Kleines: Heidekraut, Wacholder, Steine, Büsche, Blumen ---
  const gitter = (weite, tief, tu) => {
    const [nd, ns] = [Math.max(1, Math.round(tief / weite)), Math.max(1, Math.round((j1 - j0) / weite))];
    for (let i = 0; i < nd; i++) for (let j = 0; j < ns; j++) tu(i0 + (tief * (i + rnd())) / nd, j0 + ((j1 - j0) * (j + rnd())) / ns, i, j);
  };
  if (C.streu) {
    gitter(10 / Math.sqrt(C.dicht), Math.min(i1 - i0, (C.vorn || 60) * weit), (d, s) => {
      const name = waehle(C.streu, rnd());
      const [art, farbe, form] = auswahl({ [name]: 1 }, rnd, g);
      const k = von(KLEIN[name], rnd());
      const [hoch, rot] = [0.88 + rnd() * 0.24, rnd() * TAU];
      if (frei(d, s, name === 'heidekraut' ? 0.5 : 0.9)) stelle(form, d, s, rot, [k * art.b, k * art.h * hoch, k * art.b], farbe);
    });
  }
  if (C.blumen) {
    const [nd, ns] = [Math.max(1, Math.round((Math.min(i1 - i0, 17) * weit) / 4)), Math.max(1, Math.round((j1 - j0) / 5))];
    const laune = rnd() * WIESENTON.length;
    for (let i = 0; i < nd; i++) {
      for (let j = 0; j < ns; j++) {
        // die Farbe läuft in Flecken über die Wiese: Hier überwiegt der Hahnenfuß, ein paar Schritte weiter der Klee
        const ton = WIESENTON[Math.floor((laune + Math.sin(i * 0.9 + j * 0.55 + laune) * 0.9 + rnd() * 1.1 + 4) % WIESENTON.length)];
        stelle('blumen', i0 + 2 + i * 4, j0 + ((j + 0.5) * (j1 - j0)) / ns, rnd() < 0.5 ? 0 : Math.PI, [1, 0.85 + rnd() * 0.3, (j1 - j0) / ns / 5], ton);
      }
    }
  }
}

/** Was auf der gemähten Wiese liegt (WEIDEN heu) zwischen i0 und i1 (quer), j0 und j1 (längs); luft: so viel weiter auseinander. */
function heuen(art, F, rnd, { stelle, frei, da }) {
  const { i0, i1, j0, j1, luft } = F;
  const leg = (name, d, s, r, rot, mass, farbe, y = 0) => {
    if (d < i0 + r || d > i1 - r || s < j0 + r || s > j1 - r || !frei(d, s, r)) return;
    stelle(name, d, s, rot, mass, farbe, y);
    da.push([d, s, r]);
  };
  if (art === 'ballen' || art === 'folie') {
    const farben = art === 'folie' ? FOLIE : HEUBALLEN;
    const farbe = farben[Math.floor(rnd() * farben.length)];
    for (let d = i0 + 3 + rnd() * 3; d < i1; d += 11) {
      for (let s = j0 + rnd() * 14; s < j1; s += 13 + rnd() * 12) leg('ballen', d + (rnd() - 0.5) * 6, s, 0.9, rnd() * TAU, 1, farbe);
    }
  } else if (art === 'silo') {
    // in Folie gewickelt, in einer Reihe am Rand, darauf eine zweite Lage
    const farbe = FOLIE[Math.floor(rnd() * FOLIE.length)];
    const n = Math.min(11, Math.floor((j1 - j0 - 4) / 1.46));
    const m = Math.max(3, Math.floor(n * (0.6 + rnd() * 0.4)));
    const s = rnd() < 0.5 ? j0 + 1.5 : j1 - 1.5 - (m - 1) * 1.46;
    const d = i0 + 1.6 + rnd() * 2;
    for (let i = 0; i < m; i++) leg('ballen', d, s + i * 1.46, 0.72, 0, 1, farbe);
    for (let i = 0; i < m - 1; i++) if (i % 5 !== 4) stelle('ballen', d, s + (i + 0.5) * 1.46, 0, 1, farbe, 1.24);
  } else if (art === 'heumandl' || art === 'schober') {
    const gross = art === 'schober';
    const [quer, laengs] = (gross ? [17, 19] : [7.5, 5.6]).map((v) => v * luft);
    for (let d = i0 + quer * 0.35; d < i1; d += quer) {
      for (let s = j0 + laengs * (0.2 + rnd() * 0.3); s < j1; s += laengs) leg(art, d + (rnd() - 0.5) * quer * 0.16, s + (rnd() - 0.5) * laengs * 0.2, gross ? 1.9 : 0.8, rnd() * TAU, [1, 0.92 + rnd() * 0.16, 1], 0xffffff);
    }
  } else if (art === 'heuwand') {
    for (let d = i0 + 4; d < i1 - 1; d += 10 * luft) {
      for (let s = j0 + 3 + rnd() * 6; s < j1 - 2; ) {
        const n = 3 + Math.floor(rnd() * 3);
        for (let i = 0; i < n && s < j1 - 2; i++, s += 4) leg('heuwand', d, s, 1.9, 0, 1, 0xffffff);
        s += 6 + rnd() * 8;
      }
    }
  }
}
