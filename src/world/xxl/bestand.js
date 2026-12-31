// Waldbestände (24.12.2026): was in einem Waldstück wächst und wie es dort steht. Eine Buchenhalle hat graue Säulen,
// Farn und keine Hecke, ein Fichtenforst gerade Reihen, ein Kahlschlag Stümpfe, Weidenröschen und einen Holzstoß.
// Welcher Bestand in welcher Gegend steht, sagt gegend.js; dort steht auch, welche Bäume auf der Flur wachsen.
//
// Reine Zahlen, ohne three.js: forest.js (Landstraßen) und scenery.js (Autobahn) pflanzen daraus. Geschrieben ist ein
// Bestand in Metern ab der Kante der Straße. Quellen: plan/GEGENDEN.md.
import { STEINFARBEN } from '../kit/waldsachen.js';
import { feldtag, laubart, natur } from '../jahreszeit.js';
import { unterwuchs } from './feldjahr.js';
import { GEGENDEN, waehle } from './gegend.js';

// --- Arten: welche Form (forest.js TYPES), wie breit und hoch gegen ihre Geometrie, welche Töne ---------------------------
const GRUEN = [0xffffff, 0xe6f4dc, 0xd2e8c8, 0xf4ffe2, 0xdcefe0, 0xfff6dc];
const HELL = [0xffffff, 0xf4ffe2, 0xeaf6d4, 0xfffbe4];
const DUNKEL = [0xc8dcc8, 0xb6ceba, 0xd4e4cc, 0xbcd0c4];
const KUEHL = [0xc6dcd8, 0xb2cec8, 0xd2e4dc];
const OLIV = [0xbcc6a0, 0xacb890, 0xcad0ac, 0xa2b094];
const EICHE = [0xe8ecc6, 0xdae4b8, 0xf2f2d0, 0xcedcb2];
const TROCKEN = [0xc4c49a, 0xb4b488, 0xd4cca4, 0xa4ac84];
// (max: Maßstab, größer wird die Art auch als einzelner Baum auf der Wiese nicht)
const A = (t, b = 1, h = 1, farben = GRUEN, max = 9) => ({ t, b, h, farben, max });
export const ART = {
  // Nadelbäume
  fichte: A('conifer'),
  schmalfichte: A('conifer', 0.72, 1.14, DUNKEL),
  jungfichte: A('conifer', 0.32, 0.27, HELL),
  tanne: A('conifer', 1.06, 1.12, KUEHL),
  douglasie: A('conifer', 1.02, 1.34, DUNKEL),
  sicheltanne: A('conifer', 0.62, 1.32, [0xd4dcb4, 0xc4d0a8, 0xe0e4c0]),
  braunfichte: A('conifer', 0.86, 1, [0xffa884, 0xe89c7c, 0xffb898]),
  christbaum: A('conifer', 0.24, 0.2, KUEHL),
  laerche: A('laerche', 1, 1, HELL),
  kiefer: A('kiefer', 1, 1, [0xffffff, 0xe8f2e0, 0xdcead6, 0xf6f6e4]),
  schwarzkiefer: A('kiefer', 1.12, 0.94, [0xc6d6be, 0xb6cab2, 0xd2dec6]),
  meerkiefer: A('kiefer', 0.98, 1.16, [0xffffff, 0xf0f6da, 0xe4eccc]),
  gelbkiefer: A('kiefer', 1.04, 1.28, [0xfff6e0, 0xf2ecd2, 0xe6e8c8]),
  sumpfkiefer: A('kiefer', 0.92, 1.26, [0xf6ffda, 0xe8f4ca, 0xffffff]),
  kanarenkiefer: A('kiefer', 0.9, 1.22, [0xe6f0ca, 0xf2f6d6, 0xd8e6c0]),
  hochlandkiefer: A('kiefer', 1.26, 0.92, [0xd6e4dc, 0xc8d8d0, 0xe4ece0]),
  zwergkiefer: A('kiefer', 0.62, 0.5, [0xd6e4dc, 0xe4ece0, 0xc8d8c8]),
  pinie: A('pinie', 1, 1, [0xffffff, 0xeaf2d8, 0xdce8cc]),
  totholz: A('totholz', 1, 1, [0xffffff, 0xeae2d8, 0xdad4ce, 0xf2e6d6]),
  // Laubbäume
  laub: A('decid'),
  eiche: A('decid', 1.12, 1.02, EICHE),
  jungeiche: A('decid', 0.72, 0.8, EICHE),
  esche: A('decid', 0.92, 1.2, GRUEN),
  ahorn: A('decid', 1.02, 1.12, [0xffffff, 0xfff8d6, 0xf4ffe2, 0xf0f0c4]),
  linde: A('decid', 1, 1.06, HELL),
  zwergahorn: A('decid', 0.86, 0.6, [0xffffff, 0xfff8d6, 0xf4ffe2, 0xf0f0c4], 1), // vom Seewind niedrig gehalten
  steineiche: A('decid', 1.06, 0.84, OLIV),
  buche: A('buche', 1, 1, [0xffffff, 0xeef8dc, 0xdcefca, 0xf8ffe4]),
  jungbuche: A('buche', 0.42, 0.3, HELL),
  platane: A('buche', 1.14, 0.96, [0xf4f8e4, 0xe6f0d4, 0xffffff]),
  erle: A('buche', 0.78, 0.86, DUNKEL),
  birke: A('birke', 1, 1, HELL),
  moorbirke: A('birke', 0.8, 0.8, [0xffffff, 0xf2f4d2, 0xe6eec6]),
  zwergbirke: A('birke', 0.62, 0.48, [0xf2f4d2, 0xe6eec6, 0xffffff]),
  espe: A('birke', 0.84, 1.12, [0xf4f8d2, 0xffffff, 0xeaf2c6]),
  eukalyptus: A('birke', 1.22, 1.34, [0xb8d4c6, 0xa8c8bc, 0xcadccc]),
  plantagenpappel: A('birke', 1.02, 1.42, [0xeef6dc, 0xe2f0d0]),
  weide: A('weide', 1, 1, [0xffffff, 0xeaf6e2, 0xdcecd8]),
  kopfweide: A('kopfweide', 1, 1, [0xffffff, 0xeaf6e2, 0xdcecd8], 1.3),
  obst: A('obst', 1, 1, HELL, 1.3),
  eberesche: A('obst', 0.92, 1.18, [0xffffff, 0xeef6dc, 0xfff0e4], 1.3),
  olive: A('olive', 1, 1, [0xffffff, 0xeef0e0, 0xe0e8dc], 1.4),
  palme: A('palme', 1, 1, [0xffffff, 0xf2f8dc, 0xe2f0cc], 1.6),
  saegepalme: A('palme', 0.42, 0.17, [0xe0f0cc, 0xffffff, 0xd2e6bc]),
  kaktus: A('kaktus', 1, 1, [0xffffff, 0xf0f4dc, 0xe2ecd2], 1.4),
  // Säulen
  pappel: A('saeule', 1, 1, HELL),
  zypresse: A('saeule', 0.58, 0.94, [0xa6bca6, 0x98b09e, 0xb2c6ae]),
  wacholder: A('saeule', 0.46, 0.33, [0xb0c8ba, 0xa0bcae, 0xc0d2c2]),
  // Sträucher und Kleines
  strauch: A('bush'),
  holunder: A('bush', 1.05, 1.15, GRUEN, 1.3),
  kartoffelrose: A('bush', 0.9, 0.66, HELL, 1.3),
  dunkelstrauch: A('bush', 1, 1, [0xa8c4a4, 0x98b69a, 0xb4ccac]),
  macchie: A('bush', 1, 0.94, OLIV),
  trockenstrauch: A('bush', 0.94, 0.72, TROCKEN),
  salbei: A('bush', 0.84, 0.66, [0xc6cebc, 0xb6c0b0, 0xd2d4c0]),
  farn: A('fern', 1, 1, [0xffffff, 0xf0ffe0, 0xe2f2d2]),
  heidekraut: A('heide', 1, 1, [0xffffff, 0xf4ecff, 0xffecf6]),
  alpenrose: A('roeschen', 0.72, 0.44, [0xffb0b4, 0xffc0bc]),
  schilf: A('schilf', 1, 1, HELL),
  weidenroeschen: A('roeschen', 1, 1, [0xffffff, 0xfff0fa]),
  stumpf: A('stumpf', 1, 1, [0xffffff, 0xeee6dc]),
  polter: A('polter', 1, 1, [0xffffff, 0xf4ece2]),
  fels: A('fels', 1, 1, null),
  felsturm: A('felsturm', 1, 1, null),
};
// So viel Platz (m) hält eine Pflanze zu Wegen, Wasser und Äckern (forest.js blocked); alles andere gilt als Baum
const PLATZ = { fern: 1, heide: 1, schilf: 1, roeschen: 1, stumpf: 1, bush: 1.5, polter: 3.4, fels: 1.6 };

// --- Zeilen ------------------------------------------------------------------------------------------------------------------
/**
 * Eine Zeile eines Bestands: arten (eine Art oder { Art: Gewicht }; '*' steht für einen Baum der Gegend, gegend.js frei)
 * alle a Meter, d Meter neben der Straße (von … bis), Maßstab k (von … bis).
 * o: h Streckung der Höhe (von … bis), takt: genau im Takt gepflanzt statt gestreut, um versatz Meter verschoben.
 */
const L = (arten, a, d, k, o = {}) => ({ arten: typeof arten === 'string' ? { [arten]: 1 } : arten, a, d, k, h: [0.92, 1.12], ...o });
/** Baumreihen hintereinander (d: ihre Abstände), jede gegen die davor versetzt; streu: so weit steht ein Baum neben der Reihe. */
const reihen = (arten, k, { a = 4.6, d = [4.2, 8.6, 13.4, 18.5], streu = 0.8, ...o } = {}) =>
  d.map((m, i) => L(arten, a, [m - streu, m + streu], k, { versatz: (i % 2) * a * 0.5, baum: true, ...o }));
/** Dichtes Dunkel hinter kahlen Stämmen: Man schaut in den Wald hinein und nicht durch ihn hindurch auf die Wiese. */
const dunkel = (d = [20.4, 22], k = [2.3, 3.1], a = 3.6) => L('dunkelstrauch', a, d, k, { h: [1.05, 1.3] });
/** Hecke am Waldrand: Ein Strauch ist hier gut 3,5 m breit, alle 2,4 m gesetzt schließt sie. */
const hecke = (arten = 'strauch', k = [1.15, 1.6]) => L(arten, 2.4, [1.4, 1.9], k, { h: [0.95, 1.25] });

const B = (name, ...zeilen) => ({ name, zeilen: zeilen.flat() });
export const BESTAENDE = {
  // --- Laubwald
  buchenhalle: B('Buchenhalle', reihen({ buche: 14, eiche: 1 }, [1.35, 1.85], { a: 5.2, d: [3.9, 8.4, 13.2, 17.8] }), L({ farn: 5, jungbuche: 1 }, 2.4, [1.5, 15], [0.9, 1.5]), dunkel()),
  eichenmisch: B('Eichenmischwald', reihen({ eiche: 6, buche: 2, birke: 1 }, [1.3, 1.7], { a: 5.6 }), hecke({ strauch: 3, jungeiche: 1 }, [1, 1.5]), L({ farn: 3, strauch: 2 }, 3, [2.6, 14], [0.7, 1.2])),
  mischwald: B('Mischwald', reihen({ fichte: 5, laub: 5, birke: 1, laerche: 1 }, [1.3, 1.75]), hecke(), L({ farn: 3, strauch: 2 }, 3.4, [2.6, 14], [0.7, 1.3])),
  ahornwald: B('Ahornwald', reihen({ ahorn: 6, buche: 2, fichte: 1 }, [1.3, 1.75], { a: 5 }), L({ farn: 3, jungbuche: 1, strauch: 1 }, 2.4, [1.5, 14], [0.9, 1.4]), dunkel()),
  hartholzaue: B('Hartholzaue', reihen({ eiche: 4, esche: 4, linde: 1 }, [1.45, 1.9], { a: 5.6 }), hecke('strauch', [1.2, 1.8]), L({ strauch: 3, farn: 2 }, 3, [2.6, 15], [0.8, 1.4])),
  auwald: B('Auwald', reihen({ weide: 4, erle: 2, esche: 2, pappel: 1 }, [1.05, 1.5], { a: 5.4 }), L('schilf', 2.1, [1.3, 5], [0.85, 1.25]), L('strauch', 3.4, [3, 15], [0.9, 1.6])),
  erlenbruch: B('Erlenbruch', reihen({ erle: 8, birke: 1 }, [1.25, 1.75], { a: 4.8 }), L('schilf', 1.8, [1.3, 9], [0.8, 1.2]), L({ farn: 2, strauch: 1 }, 4, [3, 16], [0.8, 1.2]), dunkel()),
  birkenwald: B('Birkenwald', reihen({ birke: 9, espe: 1 }, [1.25, 1.7], { a: 5 }), L({ farn: 3, strauch: 1 }, 2.6, [1.5, 15], [0.7, 1.2]), dunkel([20.4, 22], [2, 2.7])),
  hauberg: B('Hauberg', reihen({ birke: 5, jungeiche: 5 }, [1, 1.45], { a: 4.1, d: [3.4, 7.2, 11.4, 15.6, 19.6] }), L({ farn: 4, strauch: 1 }, 2.6, [1.4, 14], [0.7, 1.2])),
  // --- Nadelwald
  fichtenforst: B('Fichtenforst', reihen('fichte', [1.5, 1.72], { a: 3.9, d: [4.6, 8.4, 12.2, 16, 19.8], streu: 0.3, takt: true, h: [1.02, 1.16] }), L({ jungfichte: 3, farn: 4 }, 2.6, [1.5, 3.4], [0.8, 1.5]), L('polter', 150, [2.9, 3.5], [0.85, 1.05])),
  fichtenberg: B('Bergfichtenwald', reihen({ schmalfichte: 6, fichte: 4, birke: 1 }, [0.95, 1.95], { a: 4.8 }), L({ jungfichte: 1, farn: 3 }, 2.8, [1.5, 13], [0.8, 1.7]), L('fels', 13, [1.8, 9], [0.6, 1.4])),
  tannenberg: B('Tannenwald', reihen({ tanne: 7, fichte: 2, buche: 2 }, [1.45, 2.1], { a: 5 }), L({ farn: 6, jungfichte: 1 }, 2.2, [1.5, 13], [0.9, 1.6]), L('fels', 24, [1.8, 8], [0.6, 1.3])),
  kiefernforst: B('Kiefernforst', reihen('kiefer', [1.38, 1.65], { a: 5, d: [4, 8, 12, 16, 19.8], streu: 0.35, takt: true, h: [0.98, 1.1] }), L({ farn: 5, strauch: 1, jungbuche: 1 }, 3.4, [1.4, 14], [0.6, 1]), dunkel([20.6, 22], [1.9, 2.6])),
  kiefernheide: B('Kiefernheide', reihen({ kiefer: 5, birke: 2 }, [1.1, 1.6], { a: 7.4 }), L('heidekraut', 1.7, [1.3, 13], [0.8, 1.35]), L({ wacholder: 2, strauch: 1 }, 9, [2.4, 15], [0.8, 1.3]), dunkel([20.4, 22], [1.8, 2.6], 4)),
  kiefernfels: B('Kiefern auf Sandstein', reihen({ kiefer: 6, birke: 1, buche: 1 }, [1.1, 1.6], { a: 6 }), L('felsturm', 42, [7, 15], [0.9, 1.5]), L('fels', 7, [1.8, 14], [0.7, 1.7]), L({ farn: 3, heidekraut: 2 }, 3, [1.4, 13], [0.8, 1.2]), dunkel()),
  schwarzkiefern: B('Schwarzkiefernwald', reihen('schwarzkiefer', [1.2, 1.6], { a: 5.2 }), L('fels', 11, [1.8, 12], [0.6, 1.3]), L({ trockenstrauch: 2, strauch: 2, wacholder: 1 }, 3.6, [1.5, 15], [0.6, 1.1]), dunkel()),
  meerkiefern: B('Seekiefernforst', reihen('meerkiefer', [1.4, 1.7], { a: 5.4, d: [4.4, 9.4, 14.4, 19.4], streu: 0.3, takt: true }), L({ farn: 5, heidekraut: 2 }, 1.9, [1.3, 14], [0.8, 1.3]), dunkel([20.8, 22], [1.7, 2.4], 4)),
  kanarenkiefern: B('Kanarenkiefern', reihen('kanarenkiefer', [1.2, 1.6], { a: 7.2 }), L('fels', 6.4, [1.6, 15], [0.6, 1.5]), L('trockenstrauch', 4, [1.5, 16], [0.5, 1])),
  kaledonien: B('Kaledonischer Kiefernwald', reihen({ hochlandkiefer: 5, moorbirke: 2 }, [1.1, 1.6], { a: 8.4 }), L({ heidekraut: 6, farn: 3 }, 1.7, [1.3, 15], [0.8, 1.4]), L('fels', 16, [2, 12], [0.6, 1.5])),
  sumpfkiefern: B('Sumpfkiefern', reihen('sumpfkiefer', [1.35, 1.7], { a: 7.4 }), L('saegepalme', 2.6, [1.4, 16], [0.8, 1.3], { h: [0.8, 1.3] }), L('schilf', 9, [1.3, 4], [0.7, 1.1]), dunkel([20.6, 22], [1.8, 2.5], 4)),
  gelbkiefern: B('Gelbkiefernwald', reihen('gelbkiefer', [1.25, 1.65], { a: 7.4 }), L({ salbei: 3, trockenstrauch: 1 }, 3.2, [1.5, 16], [0.6, 1]), L('fels', 10, [1.8, 13], [0.6, 1.6])),
  bergwald: B('Bergmischwald', reihen({ fichte: 5, tanne: 2, buche: 3, laerche: 1 }, [1.15, 1.95], { a: 4.9 }), L({ farn: 4, jungfichte: 1 }, 2.8, [1.5, 13], [0.8, 1.5]), L('fels', 12, [1.8, 10], [0.7, 1.7])),
  laerchenberg: B('Lärchenwald', reihen({ laerche: 8, fichte: 1 }, [1.15, 1.75], { a: 6.2 }), L('alpenrose', 3, [1.5, 14], [0.8, 1.3]), L('fels', 8, [1.7, 13], [0.6, 1.6])),
  nordwald: B('Nordischer Wald', reihen({ schmalfichte: 5, birke: 3, kiefer: 2 }, [1, 1.6], { a: 4.5 }), L({ farn: 2, heidekraut: 1 }, 2.8, [1.4, 13], [0.7, 1.1]), L('fels', 9, [1.8, 12], [0.7, 1.8])),
  lappland: B('Lappland', reihen({ zwergkiefer: 4, moorbirke: 3, schmalfichte: 3 }, [0.8, 1.25], { a: 6 }), L('heidekraut', 2.8, [1.3, 18], [0.6, 1]), L('fels', 9, [1.8, 16], [0.6, 1.5])),
  regenwald: B('Regenwald', reihen({ douglasie: 6, tanne: 2 }, [1.8, 2.4], { a: 6 }), L({ farn: 7, jungfichte: 1 }, 1.5, [1.3, 14], [1.1, 1.9]), L('dunkelstrauch', 4, [2.4, 16], [0.9, 1.5]), L('stumpf', 26, [2.4, 9], [1.3, 1.9])),
  sicheltannen: B('Sicheltannenforst', reihen('sicheltanne', [1.5, 1.72], { a: 3.7, d: [4, 7.6, 11.2, 14.8, 18.4], streu: 0.25, takt: true }), L('farn', 2.2, [1.3, 12], [0.9, 1.4]), dunkel([20.6, 22], [2, 2.7])),
  // --- Sturm, Käfer und Forst
  totholz: B('Totes Fichtenholz', reihen({ totholz: 9, braunfichte: 2, fichte: 1 }, [1.2, 1.75], { a: 5.2 }), L('weidenroeschen', 2.4, [1.4, 13], [0.8, 1.3]), L({ jungfichte: 4, zwergbirke: 1 }, 3, [2, 18], [0.8, 1.7]), L('stumpf', 17, [2.4, 12], [0.9, 1.4]), L('polter', 120, [2.9, 3.6], [0.9, 1.1])),
  kahlschlag: B('Kahlschlag', L('stumpf', 3.4, [2.4, 17], [0.9, 1.5]), L('weidenroeschen', 2.4, [1.4, 16], [0.8, 1.3]), L({ jungfichte: 3, zwergbirke: 1 }, 5, [2, 17], [0.8, 1.6]), L('polter', 44, [2.9, 3.8], [0.9, 1.15]), L({ birke: 1, kiefer: 2 }, 34, [5, 14], [1.2, 1.6]), reihen({ fichte: 1 }, [1.45, 1.85], { a: 3.8, d: [18.8, 21.8], hinten: true })),
  christbaeume: B('Weihnachtsbaumkultur', reihen('christbaum', [0.95, 1.4], { a: 3.3, d: [2.6, 5.8, 9, 12.2, 15.4], streu: 0.1, takt: true, baum: false, reihe: true }), reihen('fichte', [1.4, 1.8], { a: 4, d: [18.6, 21.6], hinten: true })),
  pappelpflanzung: B('Pappelpflanzung', reihen('plantagenpappel', [1.3, 1.42], { a: 6.4, d: [4, 9.6, 15.2, 20.8], streu: 0.12, takt: true, versatz: 0, h: [0.98, 1.05] })),
  // --- Heide, Moor und Fels
  wacholderheide: B('Wacholderheide', L({ wacholder: 6, strauch: 1 }, 4.6, [2.2, 18], [0.8, 1.6]), L({ kiefer: 2, birke: 1 }, 36, [6, 16], [1, 1.5]), L('fels', 12, [1.8, 16], [0.5, 1.1]), reihen({ laub: 3, kiefer: 2 }, [1.1, 1.5], { a: 4.8, d: [19.6, 22], hinten: true })),
  birkenmoor: B('Moorbirken', reihen({ moorbirke: 7, zwergkiefer: 2 }, [1.05, 1.65], { a: 5.6 }), L({ schilf: 3, heidekraut: 3 }, 2.5, [1.3, 14], [0.7, 1.15]), L('strauch', 6, [3, 16], [0.7, 1.2]), dunkel([20.4, 22], [1.6, 2.2], 4)),
  kalkfels: B('Felsen im Kalk', reihen({ buche: 5, kiefer: 2 }, [1.15, 1.6], { a: 6.4 }), L('felsturm', 36, [6, 14], [1, 1.7]), L('fels', 8, [1.7, 12], [0.7, 1.7]), L({ farn: 2, strauch: 2 }, 3.2, [1.4, 13], [0.7, 1.2]), dunkel()),
  basaltberg: B('Basaltblöcke', reihen({ buche: 7, ahorn: 1 }, [1.25, 1.7], { a: 6 }), L('fels', 3.2, [1.7, 15], [0.6, 1.7]), L('farn', 2.6, [1.4, 14], [0.9, 1.4]), dunkel()),
  birkenberg: B('Birken am Fjell', reihen({ zwergbirke: 5, moorbirke: 2 }, [0.95, 1.55], { a: 5.4 }), L('fels', 6, [1.7, 16], [0.6, 1.7]), L({ heidekraut: 3, farn: 1 }, 2.8, [1.3, 17], [0.6, 1])),
  // --- Insel im Seewind
  inselgebuesch: B('Inselgebüsch', L({ kartoffelrose: 4, holunder: 3 }, 2.2, [1.4, 8], [0.8, 1.3]), L({ holunder: 3, kartoffelrose: 2 }, 2.4, [8, 20], [0.9, 1.3]), L('zwergahorn', 28, [6, 18], [0.8, 1], { baum: true })),
  // --- Süden
  mittelmeer: B('Macchie mit Pinien', reihen({ pinie: 3, zypresse: 2, steineiche: 3, olive: 1 }, [1.1, 1.5], { a: 7 }), L('macchie', 1.9, [1.4, 17], [0.7, 1.4]), L('fels', 11, [1.6, 14], [0.6, 1.4])),
  pinienwald: B('Pinienwald', reihen('pinie', [1.3, 1.65], { a: 7.6 }), L({ macchie: 3, trockenstrauch: 1 }, 2.8, [1.4, 16], [0.6, 1.2]), dunkel([20.6, 22], [1.8, 2.5], 4)),
  steineichen: B('Steineichen', reihen('steineiche', [1.15, 1.55], { a: 5.2 }), hecke('macchie', [0.9, 1.4]), L('fels', 13, [1.7, 12], [0.6, 1.3])),
  dehesa: B('Steineichenhain', L('steineiche', 13, [4.5, 11], [1.1, 1.5], { baum: true }), L('steineiche', 15, [13, 22], [1.1, 1.55], { baum: true }), L('trockenstrauch', 6, [1.6, 20], [0.4, 0.8]), L('fels', 22, [2, 18], [0.6, 1.5])),
  eukalyptus: B('Eukalyptuswald', reihen('eukalyptus', [1.3, 1.65], { a: 5.2, streu: 0.5 }), L({ farn: 3, macchie: 1 }, 2.4, [1.4, 14], [0.8, 1.3]), dunkel()),
  trockenbusch: B('Trockenbusch', L({ trockenstrauch: 3, macchie: 2 }, 1.9, [1.5, 21], [0.5, 1.1]), L('*', 22, [4, 20], [0.8, 1.2]), L('fels', 6, [1.7, 20], [0.5, 1.4])),
  wueste: B('Kakteenwüste', L('kaktus', 11, [2.6, 21], [0.75, 1.45], { baum: true }), L({ salbei: 3, trockenstrauch: 2 }, 2.6, [1.5, 21], [0.45, 0.9]), L('fels', 9, [1.7, 20], [0.5, 1.5]), L('felsturm', 85, [13, 20], [1.4, 2.4])),
  palmenhain: B('Palmenhain', reihen('palme', [1.05, 1.6], { a: 6.4 }), L({ strauch: 3, saegepalme: 2 }, 2.6, [1.4, 17], [0.8, 1.4]), dunkel([20.6, 22], [1.8, 2.5], 4)),
  espen: B('Espenwald', reihen({ espe: 9, schmalfichte: 1 }, [1.25, 1.6], { a: 4.4, d: [3.8, 8, 12.2, 16.4, 20] }), L({ farn: 2, weidenroeschen: 1, salbei: 1 }, 3, [1.4, 14], [0.7, 1.1]), dunkel([20.8, 22], [1.8, 2.4])),
};

/**
 * Dichter Streifen, der die Autobahn verdeckt, wo sie erscheint und verschwindet (trip.curtains): überall Hecke und vier
 * volle Reihen, aber mit den Bäumen der Gegend. Nur Bäume, deren Krone tief genug beginnt; die Bäume mit kahlem Stamm
 * stehen als Vorposten dazwischen. Zwischen Hecke und Kronen, wo man sonst unter Laubbäumen hindurchsieht, steht 11 m
 * neben der Straße eine Reihe hoher Sträucher. Wie dicht das ist, misst tools/gegenden-test.mjs.
 */
const TIEFE_KRONE = new Set(['fichte', 'schmalfichte', 'tanne', 'douglasie', 'sicheltanne', 'laub', 'eiche', 'esche', 'ahorn', 'linde', 'steineiche', 'weide', 'laerche', 'jungeiche']);
const vorhaenge = new Map();
export function vorhang(name) {
  let v = vorhaenge.get(name);
  if (v) return v;
  const alle = {};
  for (const z of BESTAENDE[name].zeilen) if (z.baum) for (const a in z.arten) alle[a] = (alle[a] || 0) + z.arten[a];
  const dicht = {};
  let n = 0;
  for (const a in alle) if (TIEFE_KRONE.has(a)) n += dicht[a] = alle[a];
  const sued = 'steineiche' in alle || 'pinie' in alle || 'palme' in alle || !Object.keys(alle).length;
  if (!n) Object.assign(dicht, sued ? { steineiche: 3 } : { laub: 2, fichte: 1 });
  // (ein Fünftel des Vorhangs sind die übrigen Bäume des Bestands, sie stehen in der ersten und zweiten Reihe)
  const vorn = { ...dicht };
  const rest = Object.keys(alle).filter((a) => !TIEFE_KRONE.has(a) && ART[a].h > 0.6);
  const summe = Object.values(dicht).reduce((q, w) => q + w, 0);
  for (const a of rest) vorn[a] = (summe * 0.45) / rest.length;
  const [r1, r2, r3, r4] = [4.2, 8.6, 13.4, 18.5];
  // (Laubbäume sind breiter als Fichten, 8 bis 10 m statt 6 bis 8: Sie schließen auch mit mehr Abstand)
  const breit = Object.keys(dicht).reduce((q, w) => q + (ART[w].t === 'conifer' || ART[w].t === 'laerche' ? 0 : dicht[w]), 0) / summe;
  const a = 4.6 + 1.6 * breit;
  v = {
    name: 'Vorhang ' + BESTAENDE[name].name,
    vorhang: true,
    zeilen: [
      ...reihen(vorn, [1.3, 1.75], { d: [r1, r2], a }),
      ...reihen(dicht, [1.35, 1.8], { d: [r3, r4], a }),
      hecke(sued ? 'macchie' : 'strauch'),
      ...reihen('dunkelstrauch', [2.6, 3.2], { a: 4.1, d: [11], streu: 0.6, takt: true, h: [1.5, 1.85], baum: false }),
    ],
  };
  vorhaenge.set(name, v);
  return v;
}

const tiefen = new Map();
/**
 * Was hinter den ersten 22 m weiterwächst, zu sehen nur an der Autobahn (aus der Drohne, am Hang): { arten, k: Maßstab,
 * n: Bäume je 100 m }. Hinter einem Kahlschlag der Hochwald, sonst dieselben Bäume wie vorn, im offenen Hain nur wenige.
 */
export function dahinter(b) {
  let v = tiefen.get(b);
  if (v) return v;
  const baeume = b.zeilen.filter((z) => z.baum);
  const hinten = baeume.filter((z) => z.hinten);
  const reihe = hinten.length ? hinten : baeume;
  const arten = {};
  for (const z of reihe) for (const a in z.arten) if (ART[a] && ART[a].h > 0.6) arten[a] = (arten[a] || 0) + z.arten[a] / z.a;
  const offen = reihe.length > 0 && reihe.every((z) => z.a >= 11);
  v = Object.keys(arten).length ? { arten, k: reihe[reihe.length - 1].k, n: offen ? 9 : 20 } : { arten: { strauch: 1 }, k: [0.5, 1], n: 0 };
  tiefen.set(b, v);
  return v;
}

const TAU = Math.PI * 2;
const zwischen = (p, r) => p[0] + (p[1] - p[0]) * r;
/** Ein Ton der Art; Steine haben den der Gegend (stein: Name aus STEINFARBEN). */
const ton = (art, g, r) => {
  const farbe = !(g.duerr && art === ART.weidenroeschen) && g.unterwuchs?.[art.t];
  if (farbe) return farbe;
  const f = art.farben || STEINFARBEN[g.stein] || STEINFARBEN.granit;
  return f[Math.floor(r * f.length)];
};

/** Wald und freie Flur verwenden denselben Kalender. Die Gegend bleibt über Fahrten hinweg unverändert. */
export function waldAmTag(k, key, h, g = GEGENDEN[key]) {
  if (!k) return g;
  const laub = {};
  for (const art of KALENDER) laub[art] = natur(k, key, h, art);
  // Alpenrose und Weidenröschen blühen von Juni bis August. Hier gilt
  // wie am Straßenrand der Monat vor Ort, auch in kühlen Lagen.
  let farben = unterwuchs(feldtag(k, key));
  if (k.nr < 152 || k.nr >= 244) farben = { ...farben, roeschen: 0x7bff57 };
  // Die Alpenrose bleibt im Winter dunkelgrün, vom Weidenröschen stehen von Oktober bis April nur noch dürre Stängel.
  const duerr = k.nr < 121 || k.nr >= 274;
  if (duerr) farben.roeschen = 0x5a9a48;
  return { ...g, laub, unterwuchs: farben, duerr };
}

// Am botanischen Namen entscheiden, da z.B. der Eukalyptus die Form der Birke teilt.
// Aus dem vorhandenen Farblos einen zweiten Anteil bilden. So ändern sich keine
// Standorte, und eine ganze Farbgruppe wechselt nicht auf einen Schlag ihr Laub.
const BAUMJAHR = {};
const HERBST = new Set(['buche', 'jungbuche', 'birke', 'moorbirke', 'zwergbirke']);
for (const [name, art] of Object.entries(ART)) {
  const artjahr = laubart(name);
  if (artjahr && ['buche', 'birke', 'decid', 'weide', 'kopfweide', 'saeule', 'obst', 'laerche'].includes(art.t)) {
    BAUMJAHR[name] = artjahr;
  }
}
const KALENDER = new Set(Object.values(BAUMJAHR));
export function tagesform(name, g, los) {
  const typ = ART[name].t;
  if (name === 'weidenroeschen' && g.duerr) return 'roeschenWinter';
  const jahr = g.laub?.[BAUMJAHR[name]];
  if (!jahr) return typ;
  const wert = (los * 13) % 1;
  if (wert >= jahr.laub) return typ + 'Winter';
  return wert < jahr.bunt && HERBST.has(name) ? typ + 'Herbst' : typ;
}

/** Eine Pflanze aus gewichte ({ Art: Gewicht }): [Art aus ART, Farbton, Form am Tag der Fahrt]. */
export function auswahl(gewichte, rnd, g) {
  const name = waehle(gewichte, rnd());
  const art = ART[name], los = rnd();
  return [art, ton(art, g, los), tagesform(name, g, los)];
}
const SUEDLICH = ['olive', 'palme', 'pinie', 'kaktus', 'steineiche', 'zypresse'];
const sued = new Map();
/** Trockene, südliche Gegend: Macchie statt Hecke, im Garten Ölbaum statt Apfelbaum. */
export function istSued(g) {
  let v = sued.get(g.frei);
  if (v === undefined) sued.set(g.frei, (v = SUEDLICH.some((a) => a in g.frei)));
  return v;
}
/** Sträucher der Flur und Bäume der Gärten einer Gegend. */
export const straeucher = (g) => (istSued(g) ? { macchie: 3, trockenstrauch: 1 } : { strauch: 1 });
export const garten = (g) => (istSued(g) ? g.frei : { obst: 3, laub: 2, birke: 0.5, fichte: 0.5 });

/**
 * Einen Bestand pflanzen: von s0 bis s1 (Meter der Fahrt), höchstens tiefe Meter weit von der Straße.
 * b: Eintrag aus BESTAENDE oder vorhang(…) · gegend: Eintrag aus gegend.js GEGENDEN (für '*' und das Gestein)
 * setze(form, d, s, breite, höhe, drehung, farbe, platz) stellt eine Pflanze d Meter neben die Straße.
 * luft: so viel weiter auseinander als geschrieben (pflanzen.js luft; für dieselbe Straße immer gleich viel)
 */
export function pflanze(b, gegend, rnd, s0, s1, tiefe, setze, luft = 1) {
  for (const z of b.zeilen) {
    if (z.d[0] > tiefe) continue;
    const { takt } = z;
    const a = z.a * luft;
    const versatz = (z.versatz ?? 0) * luft;
    // Im Takt: die Reihen laufen über die Stücke der Straße hinweg durch. Sonst gestreut, wie eine Reihe von Hand gesetzt
    let s = takt ? Math.ceil((s0 - versatz) / a) * a + versatz : s0 + (a > 20 ? rnd() * a : versatz * 0.6 + rnd() * a * 0.5);
    for (; s < s1; s += takt ? a : a * (0.75 + rnd() * 0.5)) {
      let name = waehle(z.arten, rnd());
      if (name === '*') name = waehle(gegend.frei, rnd());
      const art = ART[name];
      const d = zwischen(z.d, rnd());
      const k = zwischen(z.k, rnd());
      const h = zwischen(z.h, rnd());
      // (ein Holzstoß liegt längs am Weg, seine Schnittflächen zeigen zur Straße)
      const rot = art.t === 'polter' ? null : rnd() * TAU;
      const los = rnd();
      setze(tagesform(name, gegend, los), d, s, k * art.b, k * art.h * h, rot, ton(art, gegend, los), PLATZ[art.t] ?? 3);
    }
  }
}
