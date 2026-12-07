// Ortsprofil: was ein Ort ist (Größe, Gegend, aufgelöster Steckbrief) und welche Brunnenarten für seinen Hauptbrunnen
// in Frage kommen. Rein rechnerisch (ohne three.js). Eigene Datei, damit der Ortsplan (layout.js) und der Brunnenpass
// (brunnenpass.js) beide darauf bauen, ohne sich gegenseitig zu importieren; layout.js reicht alles weiter.

import { resolveProfile } from './steckbrief.js';
import { STECKBRIEFE as DE } from './steckbriefe-de.js';
import { STECKBRIEFE as AUSLAND } from './steckbriefe-ausland.js';

const STECKBRIEFE = { ...DE, ...AUSLAND };

/** Ortsgröße aus der Einwohnerzahl; die Längen folgen graph.js townLen. */
export function sizeOf(pop) {
  return pop >= 300000 ? 'gross' : pop >= 50000 ? 'stadt' : pop >= 5000 ? 'klein' : 'dorf';
}

/** Baustil der Gegend (für die regionalen Hausvarianten). */
export function regionOf(place) {
  const cc = place.cc;
  const lat = place.lat ?? 50;
  if (cc === 'DE') return lat > 52.7 ? 'brick' : lat < 47.9 ? 'alpine' : 'default';
  if (cc === 'AT' || cc === 'CH' || cc === 'LI') return 'alpine';
  if (['IT', 'ES', 'PT', 'GR', 'HR', 'MT', 'MC', 'VA', 'CV', 'DO', 'MX', 'JO'].includes(cc)) return 'med';
  if (cc === 'FR') return lat < 45.5 ? 'med' : 'default';
  if (['SE', 'NO', 'FI', 'DK'].includes(cc)) return 'nordic';
  if (cc === 'NL' || cc === 'BE') return 'dutch';
  if (cc === 'GB' || cc === 'IE') return 'british';
  if (cc === 'US' || cc === 'CA') return 'american';
  if (cc === 'JP') return 'japanese';
  return 'default';
}

// Fachwerkstädte der Karte (ihre Altstadt ist berühmt dafür), Schiefer im Bergischen Land, Siegerland und Sauerland,
// roter Buntsandstein an Main, Neckar und Rhein (Aschaffenburg, Mainz, Heidelberg, Speyer, Würzburg)
const FACHWERK = new Set(['Gelnhausen', 'Idstein', 'Alsfeld', 'Schlüchtern', 'Marburg', 'Fritzlar', 'Celle', 'Wetzlar', 'Bensheim']);
const SCHIEFER = { s: 50.4, n: 51.5, w: 7.0, e: 8.45 };
const SANDSTEIN = { s: 49.0, n: 50.05, w: 7.5, e: 10.0 };
const inBox = (b, lat, lon) => lat > b.s && lat < b.n && lon > b.w && lon < b.e;

const PROFILES = new Map();
/** Aufgelöster Steckbrief eines Orts (steckbrief.js resolveProfile), je Ort einmal gerechnet. */
export function profileOf(place) {
  const key = (place.key ?? place.name ?? '') + '|' + place.cc;
  let pr = PROFILES.get(key);
  if (!pr) {
    pr = resolveProfile(place, STECKBRIEFE, regionOf(place), ruleLook(place));
    PROFILES.set(key, pr);
  }
  return pr;
}

/** Ortsbild nach Regeln (vor den Steckbriefen; jetzt nur noch Rückfall für einen deutschen Ort ohne Eintrag). */
function ruleLook(place) {
  const region = regionOf(place);
  if (place.cc !== 'DE' || region !== 'default') return region;
  const name = place.name ?? place.key ?? '';
  const size = sizeOf(place.pop ?? 0);
  const lat = place.lat ?? 50;
  const lon = place.lon ?? 9;
  if (/^Bad /.test(name)) return 'kurort';
  if (FACHWERK.has(name)) return 'fachwerk';
  if (size !== 'gross' && inBox(SCHIEFER, lat, lon)) return 'schiefer';
  const h = hashKey('Ortsbild ' + (place.key ?? name));
  // im Sandsteinland statt der Gründerzeit (Städte) bzw. neben Fachwerk (kleine Orte)
  const red = inBox(SANDSTEIN, lat, lon);
  if (size === 'stadt' || size === 'gross') return h % 4 === 0 ? 'default' : red ? 'sandstein' : 'gruenderzeit';
  return h % 5 < 2 ? 'fachwerk' : red && h % 5 === 2 ? 'sandstein' : 'default';
}

// Hauptbrunnen je Größe (Auswahl nach Zufall des Ortes), dazu weitere in größeren Orten
export const MAIN = {
  dorf: ['fountainTrough', 'fountainTrough', 'fountainMarket'],
  klein: ['fountainMarket', 'fountainBowls', 'fountainTrough'],
  stadt: ['fountainBowls', 'fountainJets', 'fountainMarket'],
  gross: ['fountainGrand', 'fountainBowls', 'fountainJets'],
};

export const SPECIAL = { Augsburg: 'fountainOrigin', 'Nürnberg': 'fountainBoss' };

/**
 * Die SkylineTV-LIVE-Stadt: Adams erträumte Modellbahnstadt aus dem Hamburg-Stream vom 29.03.2018 (Miniatur Wunderland,
 * 4:38:55): „Ich würde so eine SkylineTV-LIVE-Stadt bauen mit ganz vielen Brunnen, Papphaufen, Straßen, die sind dann
 * benannt nach den einzelnen Zuschauern.“ Ein zusätzlicher Ort der Karte (der Besitzer am 07.12.2026: „soll keine
 * bestehende Stadt ersetzen, sondern zusätzlich eingebaut werden“); was ihn ausmacht, steht in modellstadt.js.
 */
export const MODELLSTADT = 'SkylineTV-LIVE-Stadt';
/** Ist place die SkylineTV-LIVE-Stadt? */
export const isModellstadt = (place) => !!place && (place.key ?? place.name) === MODELLSTADT;
// Radius der Brunnen, die Hauptbrunnen eines Orts sein können (info.r aus fountains.js; tools/citykit-test.mjs prüft,
// dass beide übereinstimmen): damit lässt sich die Insel eines Zielbrunnens ohne Grafik planen
export const FOUNTAIN_R = {
  fountainTrough: 2.8, fountainMarket: 4.2, fountainBowls: 4.3, fountainJets: 4.6, fountainGrand: 7.5, fountainOrigin: 4.5, fountainBoss: 7.3,
  fountainPond: 5.6, fountainWell: 2.4, fountainFrog: 2.7, fountainGoose: 2.8, fountainFish: 2.8, fountainLion: 2.8, fountainCube: 2.8, fountainRing: 4.1,
  fountainGothic: 4.2, fountainPump: 1.9, fountainSphere: 2.6, fountainCascade: 4.2, fountainObelisk: 4.2, fountainPilz: 4.2, fountainWood: 2.6,
  fountainTempel: 3.4, fountainWallace: 1.9, fountainDolphin: 4.0, fountainStar: 2.8, fountainBamboo: 2.6,
};

// Welche Arten zur Größe eines Orts passen (gewählt wird nur, was auch auf die Insel seines Platzes passt, slotKind)
const KINDS = {
  dorf: ['fountainTrough', 'fountainWell', 'fountainFrog', 'fountainGoose', 'fountainFish', 'fountainLion', 'fountainMarket'],
  klein: ['fountainMarket', 'fountainBowls', 'fountainGoose', 'fountainFish', 'fountainLion', 'fountainFrog', 'fountainWell', 'fountainCube', 'fountainRing', 'fountainTrough'],
  stadt: ['fountainBowls', 'fountainJets', 'fountainMarket', 'fountainRing', 'fountainCube', 'fountainLion', 'fountainGoose', 'fountainFish', 'fountainFrog'],
  gross: ['fountainGrand', 'fountainBowls', 'fountainJets', 'fountainRing', 'fountainPond', 'fountainCube', 'fountainLion', 'fountainGoose', 'fountainFish', 'fountainMarket'],
};
// Die dritte Familie (27.11.2026) passt nicht überall hin: in welche Ortsgrößen jede Art gehört
const NEW_SIZES = {
  fountainGothic: ['dorf', 'klein', 'stadt', 'gross'],
  fountainPump: ['dorf', 'klein', 'stadt'],
  fountainSphere: ['klein', 'stadt', 'gross'],
  fountainCascade: ['klein', 'stadt', 'gross'],
  fountainObelisk: ['klein', 'stadt', 'gross'],
  fountainPilz: ['klein', 'stadt', 'gross'],
  fountainWood: ['dorf', 'klein'],
  fountainTempel: ['dorf', 'klein', 'stadt'],
  fountainWallace: ['dorf', 'klein', 'stadt', 'gross'],
  fountainDolphin: ['klein', 'stadt', 'gross'],
  fountainStar: ['dorf', 'klein', 'stadt'],
  fountainBamboo: ['dorf', 'klein', 'stadt', 'gross'],
};
const sizeFits = (k, size) => KINDS[size].includes(k) || (NEW_SIZES[k] ?? []).includes(size);
/**
 * Brunnen, die zu einer Bauweise gehören (Steckbrief s, steckbrief.js LOOK_KEYS): Der Besitzer am 27.11.2026: „Das
 * Spiel braucht noch mehr Arten von Brunnen“ – und sie sollen zum Ort passen: Gotik und Röhrbrunnen in der
 * Fachwerkstadt, Holztrog in den Alpen, Pilzbrunnen vor der Platte, Brunnentempel im Kurort, Wallace-Brunnen in Paris,
 * Delfine in Italien, Kacheln in Spanien, Bambus in Japan. Jede Bauweise hat mehrere, damit Nachbarorte gleicher
 * Bauweise verschiedene bekommen.
 */
export const STYLE_KINDS = {
  default: ['fountainPump', 'fountainMarket', 'fountainLion', 'fountainBowls', 'fountainGoose', 'fountainFrog', 'fountainRing', 'fountainFish'],
  fachwerk: ['fountainGothic', 'fountainTrough', 'fountainGoose', 'fountainLion', 'fountainMarket', 'fountainWell', 'fountainFish'],
  schiefer: ['fountainGothic', 'fountainTrough', 'fountainPump', 'fountainLion', 'fountainWell'],
  kurort: ['fountainTempel', 'fountainCascade', 'fountainWallace', 'fountainBowls', 'fountainSphere', 'fountainGrand', 'fountainRing', 'fountainFrog'],
  gruenderzeit: ['fountainPump', 'fountainBowls', 'fountainObelisk', 'fountainRing', 'fountainMarket', 'fountainLion', 'fountainWallace'],
  sandstein: ['fountainGothic', 'fountainLion', 'fountainMarket', 'fountainBowls', 'fountainTrough'],
  brick: ['fountainPump', 'fountainFish', 'fountainMarket', 'fountainSphere', 'fountainGothic', 'fountainRing'],
  alpine: ['fountainWood', 'fountainTrough', 'fountainWell', 'fountainMarket'],
  barock: ['fountainCascade', 'fountainObelisk', 'fountainTempel', 'fountainBowls', 'fountainLion', 'fountainDolphin'],
  platte: ['fountainPilz', 'fountainSphere', 'fountainPump', 'fountainCube', 'fountainJets', 'fountainRing'],
  nachkrieg: ['fountainPilz', 'fountainSphere', 'fountainCube', 'fountainPump', 'fountainJets', 'fountainRing'],
  baeder: ['fountainTempel', 'fountainWallace', 'fountainCascade', 'fountainSphere', 'fountainRing', 'fountainFish'],
  schwarzwald: ['fountainWood', 'fountainTrough', 'fountainWell'],
  dutch: ['fountainPump', 'fountainFish', 'fountainSphere', 'fountainCube'],
  med: ['fountainDolphin', 'fountainStar', 'fountainObelisk', 'fountainBowls', 'fountainLion'],
  nordic: ['fountainSphere', 'fountainCube', 'fountainPump', 'fountainJets', 'fountainFish'],
  british: ['fountainWallace', 'fountainPump', 'fountainObelisk', 'fountainBowls', 'fountainLion'],
  american: ['fountainWallace', 'fountainSphere', 'fountainJets', 'fountainRing', 'fountainBowls', 'fountainPond'],
  japanese: ['fountainBamboo', 'fountainSphere', 'fountainCube'],
  haussmann: ['fountainWallace', 'fountainObelisk', 'fountainCascade', 'fountainBowls', 'fountainGrand'],
  laube: ['fountainGothic', 'fountainLion', 'fountainTrough', 'fountainMarket', 'fountainWood'],
  levante: ['fountainStar', 'fountainDolphin', 'fountainObelisk', 'fountainCube'],
  kolonial: ['fountainDolphin', 'fountainStar', 'fountainObelisk', 'fountainBowls', 'fountainRing'],
  altstadt: ['fountainGothic', 'fountainMarket', 'fountainObelisk', 'fountainLion', 'fountainGoose'],
};
// Gewicht der Bauweise gegen das allgemeine Angebot der Ortsgröße (im Ausland eigene Brunnen fast immer: Der
// Besitzer am 25.11.: „Gerade das Ausland sollte sich doch von Deutschland abheben“)
const STYLE_W = { DE: 0.8, abroad: 0.95 };
// was im Ausland neben den Brunnen der Bauweise in Frage kommt: nichts typisch Deutsches
// Orte, deren Brunnen jeder kennt: die Art steht fest (wenn sie auf den Platz passt)
export const OWN_KIND = { Rom: 'fountainDolphin', Tokio: 'fountainBamboo', Osaka: 'fountainBamboo', 'Baden-Baden': 'fountainTempel' };
// Arten, die nur in ihre Gegend gehören (Länder): Kacheln dorthin, wo die Mauren und ihre Erben bauten, Bambus nach Japan
const ONLY_IN = {
  fountainStar: new Set(['ES', 'PT', 'MT', 'JO', 'MX', 'DO', 'CV']),
  fountainBamboo: new Set(['JP']),
};

// kleinster Anteil, den der Brunnen vom Radius seiner Insel einnimmt
const MIN_FILL = 0.5;
const NEUTRAL = new Set(['fountainBowls', 'fountainRing', 'fountainJets', 'fountainCube', 'fountainGrand', 'fountainPond', 'fountainMarket']);

/**
 * Brunnenarten, die für den Hauptbrunnen eines Orts in Frage kommen, mit Gewicht: die seiner Bauweisen (nach ihrem
 * Anteil im Steckbrief) und, schwächer, das allgemeine Angebot seiner Größe; nur Arten, die zur Größe passen und auf
 * die Insel seines Platzes. Ergebnis: [[Art, Gewicht], …] in fester Reihenfolge.
 */
export function fountainChoices(place, size = sizeOf(place.pop ?? 0)) {
  const slot = FOUNTAIN_R[slotKind(place, size)];
  // nicht zu klein für die Insel: Eine Schwengelpumpe ginge mitten auf dem Platz einer Stadt im Garten unter
  const fits = (k) => FOUNTAIN_R[k] <= slot && FOUNTAIN_R[k] >= slot * MIN_FILL && sizeFits(k, size) && (!ONLY_IN[k] || ONLY_IN[k].has(place.cc));
  const home = place.cc === 'DE' || !place.cc;
  const sw = home ? STYLE_W.DE : STYLE_W.abroad;
  const w = new Map();
  const add = (k, v) => w.set(k, (w.get(k) ?? 0) + v);
  const looks = profileOf(place).looks;
  let styled = 0;
  for (const [look, share] of looks) {
    // die ersten Arten einer Bauweise sind ihre typischsten: mehr Gewicht; was nicht passt, gibt sein Gewicht an das
    // allgemeine Angebot ab (sonst bekäme ein kleiner Platz immer dieselbe eine Art, die passt)
    const list = STYLE_KINDS[look] ?? [];
    const ws = list.map((_, i) => 1 / (1 + i * 0.45));
    const sum = ws.reduce((a, c) => a + c, 0);
    list.forEach((k, i) => {
      if (!fits(k)) return;
      add(k, (sw * share * ws[i]) / sum);
      styled += (share * ws[i]) / sum;
    });
  }
  const base = KINDS[size].filter((k) => fits(k) && (home || NEUTRAL.has(k)));
  const rest = 1 - sw * styled;
  for (const k of base) add(k, rest / base.length);
  return [...w.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
}

/**
 * Platz des Hauptbrunnens eines Orts: die Art, nach der seine Insel bemessen ist (die beiden Sonderbrunnen, sonst nach
 * der Größe des Orts). Die Insel und damit der Halt jeder Fahrt bleiben so, wie sie vor der zweiten Brunnenfamilie waren.
 */
export function slotKind(place, size) {
  const special = SPECIAL[place.key] ?? SPECIAL[place.name];
  if (special) return special;
  const list = MAIN[size];
  return list[hashKey('Brunnen ' + (place.key ?? place.name)) % list.length];
}

/** Feste Art eines Orts (OWN_KIND), wenn sie auf seine Insel und zu seiner Größe passt, sonst null. */
export function ownKind(place, size = sizeOf(place.pop ?? 0)) {
  const own = OWN_KIND[place.key ?? place.name];
  return own && FOUNTAIN_R[own] <= FOUNTAIN_R[slotKind(place, size)] && sizeFits(own, size) ? own : null;
}

/** Fester Zufallskeim aus einem Namen. */
export function hashKey(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
