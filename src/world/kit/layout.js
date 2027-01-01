// Ortsplan: rein rechnerisch (ohne three.js), damit ein Node-Test jeden Ort der Karte prüfen kann.
//
// Ein Ort ist ein Straßenabschnitt der Länge len. u = Meter ab Ortsbeginn, der Fahrer fährt zu wachsendem u, im Ort
// liegt alles bei z = −u. x ist die seitliche Lage wie im Straßenprofil „stadt“: eigene Spur x = 9,0, Gegenspur 5,75,
// Bordstein rechts bei 11,0 und links bei 3,9. Dahinter je 5 m Gehweg, dann die Häuserflucht.
//
// Die Brunnen-Regel: jeder Ort bekommt mindestens einen Brunnen auf einem Platz direkt an der Straße (rechts, auf
// der Fahrerseite der Fahrbahn), mit Laternen daneben. Alles, was den Blick vom Fahrersitz auf ihn verstellen würde
// (Bäume, Autos, Buden, Menschen), wird nach dem Planen aus den Sichtlinien geräumt; sightBlockers() prüft das
// und wird vom Planer und vom Node-Test (tools/citykit-test.mjs) gleichermaßen benutzt.

import { hofblick, ladeviertel } from './ladeviertel.js';
import { istZeit } from '../../game/festzeit.js';
import { planSchmuck } from './weihnachtsschmuck-plan.js';
import { platzbaum } from './platzzeit.js';
import { weighted } from './steckbrief.js';
import { sizeOf, regionOf, profileOf, MAIN, SPECIAL, FOUNTAIN_R, STYLE_KINDS, OWN_KIND, fountainChoices, slotKind, ownKind, hashKey, isModellstadt } from './ortsprofil.js';
import { MODELL_BRUNNEN, MODELL_PLAETZE, MODELL_ROWS, MODELL_TIEFE, strassenNamen } from './modellstadt.js';
import { BAHN, NIEDRIG_BIS, SCHILD, WEGWEISER, modellBauten, modellBelegt, modellSperren, schilderPlaetze, wegweiserPlatz } from './modellstadt-plan.js';
import { riverSpan, riverHits, riverAt, riverAlong, riverCross } from '../../map/rivers.js';
import { passOf } from './brunnenpass.js';
import { extraVariant, EXTRA_VARIANTS, variantName } from './nebenbrunnen.js';
import { KETTE, kettenImWeg, kettenStellen, planMarkt, marktBausteine } from './weihnachtsmarkt-plan.js';
import { BREITE, ECKNAMEN, LADENHOEFE, NAMEN, glatt, grossstadt } from './grossstadt-plan.js';
import { HOCHHAUS_MASSE } from './hochhaus-liste.js';
import { dahinter, kulissenfarbe } from './kulisse.js';
import { hausBasis, ordneNachbarn } from './nachbarn.js';
import { hausfarben, kleidVon } from './ortsfarben.js';
import { planUfer, uferstrassen } from './ufer-plan.js';
import { PLATZ, parkreihe } from './parkreihe.js';
import { planPlatzrand } from './platzrand.js';
import { QUERSTRASSE, SCHWEBEBAHN, STRECKE, planSchwebebahn } from './schwebebahn-plan.js';
import { terrassenBaeume } from './terrassen.js';
import { amStueck, inHuelle } from '../../util.js';

// Ortsprofil und Brunnenauswahl stehen in ortsprofil.js (darauf baut auch brunnenpass.js); hier weitergereicht
export { sizeOf, regionOf, profileOf, SPECIAL, FOUNTAIN_R, STYLE_KINDS, OWN_KIND, fountainChoices, ownKind, hashKey, isModellstadt };

// Freie Platzseite links der Brunneninsel. Die rechte Seite mit Laden, Markt und Wahrzeichen bleibt stehen.
const OFFEN = new Set([
  'Hamburg', 'Rostock', 'Konstanz', 'Kreuzlingen', 'Genf', 'Bergen', 'Stavanger',
  'Göteborg', 'Oslo', 'Helsinki', 'Hirtshals', 'Hellesylt', 'Binz', 'Hannover',
  'Friedrichstadt', 'Friedrichshafen', 'Eckernförde', 'Büsum', 'Amsterdam',
]);

export const STREET = {
  lane: 9.0, // eigene Spur
  other: 5.75, // Gegenspur
  eye: 8.6, // Fahrerauge seitlich (Linkslenker sitzt links der Spurmitte)
  eyeY: 1.2,
  curbR: 11.0,
  curbL: 3.9,
  pave: 5.0, // Gehwegtiefe: 2,2 m Streifen (Bäume, Laternen, Parkplätze) + 2,8 m Gehweg
  strip: 2.2,
  kerb: 0.26, // Breite des Bordsteins (Teil des Streifens)
  top: 0.12, // Oberkante von Gehweg und Platz
};

/** Ortslänge je Größe (sizeOf); sie folgen graph.js townLen. */
export const TOWN_LEN = { dorf: 300, klein: 500, stadt: 800, gross: 1200 };

/**
 * Ortsbilder (der Besitzer am 24.11.2026: „Gestalte die Orte noch unterschiedlicher, damit sie nicht alle gleich
 * aussehen“): wie die Häuser eines Orts gekleidet sind (town.js DRESS, name@ortsbild) und was zwischen den Laternen
 * steht. Ein Ort hat immer dasselbe – aus seinen Daten (Land, Lage, Name, Größe), sonst aus seinem Namen gezogen.
 * cars: Anteil der Laternenfelder mit parkenden Autos statt eines Baums, old: alte Laternen auch in der Stadt, blocks:
 * Anteil der Wohnblöcke und Bürohäuser, die bleiben (sonst ein Bürgerhaus der Bauweise; ohne Angabe bleiben alle).
 */
export const LOOKS = {
  default: { title: 'Bunt gemischt', cars: 0.55, old: false },
  fachwerk: { title: 'Fachwerk', cars: 0.45, old: true },
  schiefer: { title: 'Schiefer', cars: 0.5, old: true },
  kurort: { title: 'Kurort', cars: 0.25, old: true },
  gruenderzeit: { title: 'Gründerzeit', cars: 0.8, old: false },
  sandstein: { title: 'Sandstein', cars: 0.5, old: true },
  brick: { title: 'Backstein', cars: 0.55, old: false },
  alpine: { title: 'Alpenland', cars: 0.45, old: true },
  barock: { title: 'Barock', cars: 0.5, old: true },
  platte: { title: 'Plattenbau', cars: 0.75, old: false },
  nachkrieg: { title: 'Wiederaufbau', cars: 0.7, old: false },
  baeder: { title: 'Bäderarchitektur', cars: 0.35, old: true },
  schwarzwald: { title: 'Schwarzwald', cars: 0.4, old: true },
  dutch: { title: 'Grachten', cars: 0.35, old: true, blocks: 0.25 },
  med: { title: 'Mittelmeer', cars: 0.5, old: true },
  nordic: { title: 'Skandinavien', cars: 0.45, old: false },
  british: { title: 'Britisch', cars: 0.6, old: true, blocks: 0.3 },
  // Zwischen Hotels und Kaufhäusern Platz für Brownstones und die Läden der Main Street lassen.
  american: { title: 'Amerika', cars: 0.85, old: false, blocks: 0.4 },
  japanese: { title: 'Japan', cars: 0.4, old: false, blocks: 0.4 },
  haussmann: { title: 'Haussmann', cars: 0.7, old: true, blocks: 0.15 },
  laube: { title: 'Lauben', cars: 0.3, old: true, blocks: 0 },
  levante: { title: 'Levante', cars: 0.5, old: false, blocks: 0.45 },
  kolonial: { title: 'Kolonialstil', cars: 0.55, old: true, blocks: 0.2 },
  altstadt: { title: 'Altstadt Mitteleuropas', cars: 0.35, old: true, blocks: 0.1 },
};
// Ersatz für einen Block, der nicht ins Stadtbild passt (blocks = Anteil, der bleibt)
const BLOCK_SWAP = new Map([
  ['apartment', ['townHouse1', 'townHouse2', 'townHouse3', 'townHouse4']],
  ['office', ['townHouse2', 'townHouse4', 'shopBank']],
]);
// Wohnblöcke am Rand einer Stadt (50.000 bis 300.000 Einwohner): In diesen Bauweisen bleibt nur der angegebene Teil, die
// äußersten. In Celle standen zwischen den Fachwerkhäusern sechs Plattenbauten mit lila und türkisen Balkonen in der Zeile
// (Durchsicht 30.12.2026). Was hier fehlt (Platte, Wiederaufbau, Gründerzeit), behält alle, bei einem
// Ort mit mehreren Bauweisen zählt ihr Anteil
const BLOCK_BLEIBT = { fachwerk: 0, baeder: 0, schwarzwald: 0, alpine: 0, altstadt: 0, laube: 0, barock: 0.15, sandstein: 0.15, med: 0.2, kurort: 0.2, brick: 0.3, schiefer: 0.3 };
// … und auf sein Grundstück (22 m) passen genau drei Bürgerhäuser
const DREI_HAEUSER = [['townHouse3', 'townHouse2', 'townHouse4'], ['townHouse1', 'townHouse2', 'townHouse1'], ['townHouse4', 'townHouse1', 'townHouse4'], ['townHouse2', 'townHouse4', 'townHouse3']];

/**
 * Ortsbild eines Orts (Schlüssel in LOOKS bzw. town.js REGIONS): die erste Bauweise seines Steckbriefs (steckbrief.js),
 * außerhalb Deutschlands die Gegend (regionOf).
 */
export function lookOf(place) {
  return profileOf(place).looks[0][0];
}


// Plätze je Größe: Breite entlang der Straße (S) und Tiefe hinter dem Gehweg (D), beides Vielfache der 8-m-Pflasterkachel
const SQUARE = { dorf: [24, 16], klein: [32, 16], stadt: [40, 24], gross: [48, 24] };
const EXTRA = { dorf: [], klein: ['fountainDrink'], stadt: ['fountainPond', 'fountainDrink'], gross: ['fountainPond', 'fountainJets', 'fountainDrink'] };
// Namen derselben Brunnen (info.title, ebenso geprüft): so heißt die Art im Album
export const FOUNTAIN_TITLE = {
  fountainTrough: 'Dorfbrunnen', fountainMarket: 'Marktbrunnen', fountainBowls: 'Schalenbrunnen', fountainJets: 'Wasserspiel', fountainGrand: 'Prachtbrunnen', fountainOrigin: 'Der Ursprung', fountainBoss: 'Der Schöne Brunnen',
  fountainPond: 'Fontäne im Teich', fountainWell: 'Ziehbrunnen', fountainFrog: 'Froschbrunnen', fountainGoose: 'Gänselieselbrunnen', fountainFish: 'Fischbrunnen', fountainLion: 'Löwenbrunnen', fountainCube: 'Wassertisch', fountainRing: 'Rundbecken',
  fountainGothic: 'Gotischer Brunnen', fountainPump: 'Schwengelpumpe', fountainSphere: 'Kugelbrunnen', fountainCascade: 'Wassertreppe', fountainObelisk: 'Obeliskbrunnen',
  fountainPilz: 'Pilzbrunnen', fountainWood: 'Holzbrunnen', fountainTempel: 'Brunnentempel', fountainWallace: 'Wallace-Brunnen', fountainDolphin: 'Delfinbrunnen',
  fountainStar: 'Sternbrunnen', fountainBamboo: 'Bambusbrunnen',
};
// Die Namen, die ein Hauptbrunnen tragen kann, je Art: Jeder Brunnen bekommt aus seiner Kennung (dem Ort) einen Namen,
// und der Name bestimmt, wie er aussieht – ein Gänselieselbrunnen hat seine Figur, ein Marktbrunnen die Säule, ein
// Löwenbrunnen die Löwen. So sehen die Brunnen benachbarter Orte selten gleich aus (der Eigentümer am 20.11.: „Auf den
// Screenshots der BrunnenTV-Folgen sehe ich oft das gleiche Bild“).
export const FOUNTAIN_NAMES = {
  fountainTrough: ['Dorfbrunnen', 'Röhrbrunnen', 'Pumpenbrunnen'],
  fountainWell: ['Ziehbrunnen', 'Eimerbrunnen', 'Schöpfbrunnen'],
  fountainFrog: ['Froschbrunnen', 'Unkenbrunnen', 'Krötenbrunnen'],
  fountainGoose: ['Gänselieselbrunnen', 'Gänsebrunnen', 'Gänseliesel'],
  fountainFish: ['Fischbrunnen', 'Karpfenbrunnen', 'Fischerbrunnen'],
  fountainLion: ['Löwenbrunnen', 'Wappenbrunnen', 'Leuenbrunnen'],
  fountainMarket: ['Marktbrunnen', 'Bärenbrunnen', 'Säulenbrunnen'],
  fountainCube: ['Wassertisch', 'Quellstein', 'Tischbrunnen'],
  fountainBowls: ['Schalenbrunnen', 'Kaskadenbrunnen', 'Etagenbrunnen'],
  fountainRing: ['Rundbecken', 'Strahlenbrunnen', 'Fontänenrund'],
  fountainJets: ['Wasserspiel', 'Fontänenfeld', 'Sprudelplatz'],
  fountainPond: ['Fontäne im Teich', 'Teichfontäne', 'Parkfontäne'],
  fountainGrand: ['Prachtbrunnen', 'Schlossbrunnen', 'Kurbrunnen'],
  fountainGothic: ['Gotischer Brunnen', 'Fialenbrunnen', 'Turmbrunnen'],
  fountainPump: ['Schwengelpumpe', 'Straßenpumpe', 'Stadtpumpe'],
  fountainSphere: ['Kugelbrunnen', 'Granitkugel', 'Steinkugelbrunnen'],
  fountainCascade: ['Wassertreppe', 'Kaskade', 'Stufenbrunnen'],
  fountainObelisk: ['Obeliskbrunnen', 'Nadelbrunnen', 'Pyramidenbrunnen'],
  fountainPilz: ['Pilzbrunnen', 'Betonpilze', 'Schirmbrunnen'],
  fountainWood: ['Holzbrunnen', 'Almbrunnen', 'Baumstammbrunnen'],
  fountainTempel: ['Brunnentempel', 'Quelltempel', 'Heilquelle'],
  fountainWallace: ['Wallace-Brunnen', 'Karyatidenbrunnen', 'Gusseisenbrunnen'],
  fountainDolphin: ['Delfinbrunnen', 'Muschelbrunnen', 'Fontana'],
  fountainStar: ['Sternbrunnen', 'Kachelbrunnen', 'Patiobrunnen'],
  fountainBamboo: ['Bambusbrunnen', 'Steinbecken', 'Wasserbambus'],
};
// Namen, die nur in ihre Gegend passen (sonst trägt der Brunnen einen seiner anderen Namen)
const NAME_ONLY = {
  'Wallace-Brunnen': new Set(['FR', 'MC', 'BE', 'LU', 'CH']),
  Fontana: new Set(['IT', 'VA', 'MT', 'CH']),
};

// Insel des Zielbrunnens im Straßenbau: Bordstein und ein schmaler Pflasterring um das Becken, höchstens 8 m Radius
export const ISLAND = { kerb: 0.45, ring: 0.35, max: 8 };
// Tiefes Standbild einer Folge (world/xxl/brunnentv.js stillShot): die Kamera steht neben dem Becken, um a (Bogenmaß)
// von der Vorderseite des Brunnens gedreht, d Meter außerhalb seines Radius, y über dem Boden; der Garten einer
// größeren Insel (kit/fountains.js) lässt die Stelle frei
export const STILL_LOW = { a: 0.9, d: 1.05, y: 0.5 };
// Walte am Brunnenplatz (planTown): Wo er neben seinem gewohnten Platz noch stehen kann, Meter hinter der Brunnenmitte in
// Fahrtrichtung, am linken Bordstein. An einem davon zeigt ihn die Kamera an jedem Brunnen und bei jedem Halt
const WALTE_PLATZ = [1.5, -9.5, 0, 3, -15.5, 6];

// Häuser je Größe: Rand (außen) und Mitte; gap = Abstand zwischen zwei Häusern [min, max]
const ROWS = {
  dorf: { edge: ['cottage1', 'cottage2', 'cottage3', 'timberHouse1', 'timberHouse2', 'farm'], mid: ['timberHouse1', 'timberHouse2', 'cottage2', 'cottage1', 'inn'], gap: [5, 12], gapMid: [4, 8] },
  klein: { edge: ['cottage1', 'cottage2', 'townHouse1', 'townHouse3', 'timberHouse1'], mid: ['shopBakery', 'shopIce', 'shopPharmacy', 'shopBooks', 'shopFlowers', 'shopCafe', 'shopHair', 'shopKiosk', 'townHouse1', 'townHouse2', 'townHouse4', 'oldTown1', 'oldTown2', 'oldTown3'], gap: [2, 6], gapMid: [0, 0.4] },
  stadt: { edge: ['townHouse1', 'townHouse2', 'townHouse3', 'townHouse4', 'shopKiosk', 'shopElectro', 'apartment'], mid: ['shopBakery', 'shopIce', 'shopDoner', 'shopPharmacy', 'shopBooks', 'shopBank', 'shopVeg', 'shopCafe', 'shopToys', 'shopPizza', 'shopTravel', 'shopDriving', 'townHouse2', 'oldTown4', 'oldTown5', 'hotel', 'cinema'], gap: [0, 1.5], gapMid: [0, 0.3] },
  gross: { edge: ['apartment', 'apartment', 'office', 'townHouse2', 'shopElectro', 'shopDoner', 'hotel', 'messe'], mid: ['shopBakery', 'shopIce', 'shopDoner', 'shopPharmacy', 'shopBank', 'shopCafe', 'shopToys', 'shopPizza', 'shopTravel', 'townHouse2', 'hotel', 'cinema', 'apartment', 'office', 'office', 'deptStore'], gap: [0, 1], gapMid: [0, 0.3] },
};
// Stadttiefe (Stylized 3D, Paket B9b, planTiefe) je Größe: Hinterhäuser der hinteren Reihen (schlanke Form, town.js
// addHinter), Reihen (lass: Anteil freier Stellen, abstand: Hof bis zur Reihe davor), luecke zwischen zwei Häusern,
// leer: Tiefe der Zeile, wo vorn kein Haus steht (Park, Platz, Lücke), hof: wie tief Hof oder Garten reicht, baum:
// Anteil der Hofstücke mit Baum, garten: Rasen und Hecken statt Pflaster, stummel: Anteil der Querstraßen mit Stummel
// (nur Stadt und Großstadt: breitere Einmündung, am Ende ein Giebelhaus), maxD: tiefste Hinterkante. neben (Dorf): in
// den Lücken der Zeile ein Schuppen oder eine Scheune 6–12 m hinter der Flucht (anteil), daneben Hausbaum oder Hecke
const TIEFE = {
  dorf: { haeuser: ['hinterDorf1', 'hinterDorf2', 'hinterDorf3', 'hinterSchuppen', 'hinterSchuppen', 'hinterScheune'], reihen: [{ lass: 0.45, abstand: [10, 18] }], luecke: [6, 14], leer: 10, hof: 26, baum: 0.3, garten: true, stummel: 0, maxD: 48, neben: { haeuser: ['hinterSchuppen', 'hinterScheune', 'hinterSchuppen', 'hinterDorf1'], anteil: 0.75, d: [6, 12], baum: 0.55, hecke: 0.35 } },
  klein: { haeuser: ['hinterDorf1', 'hinterDorf2', 'hinterStadt2', 'hinterStadt4', 'hinterAlt', 'hinterSchuppen'], reihen: [{ lass: 0.25, abstand: [8, 13] }], luecke: [3, 8], leer: 10, hof: 22, baum: 0.25, garten: true, stummel: 0, maxD: 50 },
  stadt: { haeuser: ['hinterStadt1', 'hinterStadt2', 'hinterStadt3', 'hinterStadt4', 'hinterAlt', 'hinterAlt', 'hinterBlock'], reihen: [{ lass: 0.15, abstand: [6, 10] }, { lass: 0.6, abstand: [4, 7] }], luecke: [1, 4], leer: 12, hof: 20, baum: 0.18, garten: false, stummel: 0.25, maxD: 62 },
  gross: { haeuser: ['hinterHoch1', 'hinterHoch2', 'hinterHoch1', 'hinterBuero', 'hinterHoch2', 'hinterBlock'], reihen: [{ lass: 0.08, abstand: [5, 8] }, { lass: 0.35, abstand: [4, 7] }], luecke: [0, 2.5], leer: 14, hof: 20, baum: 0.15, garten: false, stummel: 1, giebel: 'hinterHoch2', maxD: 78 },
};
// Querstraße: so breit die Lücke in der Zeile, mit Stummel etwas breiter (die Einmündung liest sich aus der Fahrt), und
// so lang der Stummel bis zum Giebelhaus an seinem Ende
const QUER = { breit: 10, stummel: 12, lang: 32 };
// Blick durch die Sichtlücke auf ein Wahrzeichen: von so weit bis so weit (m) vor der Mitte der Lücke sieht man am
// meisten von ihm, zeile = so tief sind die Häuser der Zeile, die ihn begrenzen
const BLICK = { von: 40, bis: 12, zeile: 12 };
// Hier passen Fachwerkhof, Gasthof und eine Kirche mit Schieferhelm; anderswo steht, was dort hingehört
const MITTE = new Set(['DE', 'AT', 'CH', 'LI', 'LU', 'CZ', 'PL']);
const STATT = { farm: ['cottage3', 'cottage1'], inn: ['shopCafe'] };
// … auch in den Alpen, an der Ostsee und auf Helgoland, obwohl sie zu Mitteleuropa gehören: In Schwangau, Prora und Zernez
// standen vier Fachwerkhäuser mit rotem Steildach am Platz (Durchsicht 30.12.2026)
const OHNE_FACHWERK = new Set(['alpine', 'baeder', 'laube', 'nachkrieg']);
// Das Friesenhaus ist aus rotem Ziegel, oft weiß getüncht, und mit Reet gedeckt (de.wikipedia.org/wiki/Uthlandfriesisches_Haus),
// das hohe Backsteinhaus der übrigen Dörfer im Norden hat Fachwerk
const FRIESISCH = new Set(['Sylt', 'Wyk auf Föhr']);
const STATT_FRIESISCH = { 'timberHouse1@brick': ['cottage1'], 'timberHouse2@brick': ['cottage3'], 'cottage2@brick': ['cottage1'] };
// Kleine Orte, die trotzdem eine Stadt sind: Haus an Haus statt frei stehender Höfe mit Wiese dazwischen. Rattenberg ist mit 464
// Einwohnern „die kleinste Stadtgemeinde Österreichs“, erbaut im Inn-Salzach-Stil (de.wikipedia.org/wiki/Rattenberg_(Tirol)), Mdina
// hat 244 und steht mit „schmalen Gassen“ hinter „einer starken Festungsmauer“ (de.wikipedia.org/wiki/Mdina)
const STADT_IM_KLEINEN = new Set(['Rattenberg', 'Mdina', 'Vatikanstadt']);
const HAUS_AN_HAUS = ['townHouse1', 'townHouse2', 'townHouse3', 'townHouse4', 'oldTown1', 'oldTown2', 'oldTown4', 'shopCafe', 'shopBooks'];
// Länder, in denen keine Stadtkirche mit spitzem Helm und Wetterhahn am Hauptplatz steht: Dort schließt ein Stadthaus die Lücke
const OHNE_SPITZHELM = new Set(['JO', 'JP', 'ES', 'PT', 'IT', 'MT', 'GR', 'MC', 'CV', 'DO', 'MX', 'AM', 'US']);
// Briefkästen haben je Land ihre Farbe (en.wikipedia.org/wiki/Post_box). Deutschland und alle Länder mit gelben Kästen
// fehlen hier; wo der Artikel nichts sagt oder es keine mehr gibt (Dänemark), steht keiner
const [ROT, BLAU, ORANGE, GRUEN] = [0xcf2e25, 0x24539c, 0xf0761f, 0x1f7a48];
const BRIEFKASTEN = {
  BE: ROT, CA: ROT, GB: ROT, IT: ROT, JP: ROT, MC: ROT, MT: ROT, MX: ROT, NO: ROT, PL: ROT, PT: ROT, ZA: ROT,
  US: BLAU, DO: BLAU, CZ: ORANGE, NL: ORANGE, IE: GRUEN,
};
const KASTEN_GELB = new Set(['DE', 'AT', 'CH', 'ES', 'FI', 'FR', 'HR', 'LI', 'LT', 'SE', 'VA']);
// Rote Zellen mit Gewölbe stehen auch auf Malta (en.wikipedia.org/wiki/Red_telephone_box), gelbe nur in Deutschland
const ZELLE = { DE: 'phoneBox', GB: 'phoneBoxRed', MT: 'phoneBoxRed' };
/** Briefkasten und Telefonzelle, wie sie im Land cc aussehen; ohne Beleg Kübel oder Bank. → [Baustein, Farbe]. */
export function postImLand(name, cc = 'DE') {
  if (name === 'phoneBox') return [ZELLE[cc] ?? 'bench'];
  if (name !== 'postBox' || KASTEN_GELB.has(cc)) return [name];
  return BRIEFKASTEN[cc] === undefined ? ['flowerTub'] : ['postBoxLand', BRIEFKASTEN[cc]];
}
// Höchstens einmal je Ort (die Messe ist ein Unikat)
const ONCE = new Set(['messe']);
// Hafenorte: am Rand der Häuserzeilen stehen Speicher aus Backstein (wie in der Speicherstadt)
const HARBOUR = new Set(['Hamburg', 'Bremen', 'Bremerhaven', 'Cuxhaven', 'Wilhelmshaven', 'Emden', 'Kiel', 'Lübeck', 'Flensburg', 'Rostock', 'Wismar', 'Stralsund', 'Puttgarden', 'Amsterdam', 'Rotterdam', 'Antwerpen', 'Kopenhagen', 'Danzig']);
// Großstadt: Haltestellen statt Parkplätzen an der n-ten Laterne jeder Seite
const HALT_AT = new Set([2, 7, 12]);
// Altstadt vor Wahrzeichen: niedrige Häuser, damit Türme und Kuppeln über die Dächer schauen
const OLD_TOWN = ['oldTown1', 'oldTown2', 'oldTown3', 'oldTown4', 'oldTown5', 'shopCafe', 'shopBakery', 'shopIce', 'townHouse1', 'shopBooks'];
// Rückwand des Hauptplatzes (quer zur Straße, schaut zur Straße)
const BACK = { dorf: ['villageChurch1', 'villageChurch2', 'inn'], klein: ['townHall', 'townChurch', 'marketHall'], stadt: ['townHall', 'townChurch', 'marketHall'], gross: ['townHall', 'townChurch', 'station'] };
const FRONT_KINDS = new Set(['village', 'shop', 'town', 'city', 'region', 'ground', 'landmark', 'rest', 'terminal']);
const THIN = new Set(['lamp', 'tree', 'signal']);
// Was niedriger ist, verdeckt den Brunnen nicht (Bänke, Beete, Tauben, Pflaster)
const LOW = 0.95;
// Freier Kreis um die Mitte des Hauptplatzes, wenn dort kein Brunnen steht (Bänke und Laternen ordnen sich darum)
const CENTRE_R = 2;


/**
 * Der Name des Hauptbrunnens steht im Brunnenpass. Die Sonderbrunnen behalten ihren festen Titel,
 * Brunnen ohne eigenen Titel bekommen einen Namen passend zur Bauform.
 */

export function fountainName(place, size = sizeOf(place.pop ?? 0)) {
  const special = SPECIAL[place.key] ?? SPECIAL[place.name];
  if (special) return FOUNTAIN_TITLE[special];
  // jeder Ort hat seinen eigenen Brunnen (brunnenpass.js): benannt nach seiner Figur oder wie der echte Brunnen
  const pass = passOf(place);
  return pass.name ?? kindName(place, pass.kind);
}

/** Name nach der Art allein (Brunnen ohne Figur): einer der Namen der Art, aus dem Ort gezogen. */
function kindName(place, kind) {
  const key = place.key ?? place.name;
  const all = FOUNTAIN_NAMES[kind];
  const names = all.filter((n) => !NAME_ONLY[n] || NAME_ONLY[n].has(place.cc ?? 'DE'));
  const list = names.length ? names : all;
  return list[hashKey('Brunnenname ' + key) % list.length];
}

/** Art eines Brunnens nach seinem Namen (FOUNTAIN_NAMES, Sonderbrunnen nach ihrem Titel) oder null. */
export function kindOfName(name) {
  for (const [k, list] of Object.entries(FOUNTAIN_NAMES)) if (list.includes(name)) return k;
  for (const k of Object.values(SPECIAL)) if (FOUNTAIN_TITLE[k] === name) return k;
  return null;
}

/**
 * Art des Hauptbrunnens eines Orts, an dem auch jede Fahrt dorthin endet: aus seinem Brunnenpass (brunnenpass.js; die
 * beiden Sonderbrunnen in Augsburg und Nürnberg). Für denselben Ort immer dieselbe, unabhängig vom übrigen Plan.
 */
export function goalKind(place) {
  return passOf(place).kind;
}
/** Radius der Insel, auf der der Zielbrunnen eines Orts mitten im Brunnenplatz der Straße steht. */
export function islandRadius(place) {
  return Math.min(ISLAND.max, FOUNTAIN_R[slotKind(place, sizeOf(place.pop ?? 0))] + ISLAND.kerb + ISLAND.ring);
}

/**
 * Name des Navi-Ziels in einem Ort: sein Hauptbrunnen und der Ort, „Frankoniabrunnen, Würzburg“.
 * name: der Ort, wie das Navi ihn schreibt (Standard: place.name).
 */
export function goalName(place, name = place.name) {
  return `${fountainName(place)}, ${name}`;
}

/** Name ohne Zusätze: was in Klammern, nach Komma oder Strich steht, fällt weg – sonst ganz (Ladeparks, parks.js). */
export function plainName(name) {
  return String(name ?? '').split(/[,(–:]/)[0].trim();
}

/** Kurzer Name für Ortsschilder des Stadtbaukastens: Zusätze fallen weg (plainName), über 24 Zeichen gekürzt. */
export function signName(name) {
  const n = plainName(name);
  return n.length > 24 ? n.slice(0, 23) + '…' : n;
}

/** Kleiner, schneller Zufall (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const span = (rnd, [a, b]) => a + rnd() * (b - a);

/**
 * Grundriss eines Bausteins in Ortskoordinaten: Mitte (cx, cz), halbe Maße (hw, hd), Drehung ang, Höhe h.
 * Häuser und Bodenkacheln haben ihren Ursprung in der Mitte der Vorderkante (sie reichen nach −z), alles andere
 * (und was info.centre trägt, etwa der Maibaum) in der Mitte der Grundfläche.
 */
export function footprint(it, info) {
  const front = FRONT_KINDS.has(info.kind) && !info.centre;
  const c = Math.cos(it.ry);
  const s = Math.sin(it.ry);
  // overhang: so viele Meter seiner Tiefe hängt ein Stück vorn nur in der Luft (das Heck der Containerbrücke, 46 m
  // hoch) – sein Grundriss beginnt erst dahinter, wie der einer Laterne an ihrem Mast und nicht an ihrem Arm
  const air = front ? info.overhang || 0 : 0;
  const off = front ? -(info.d + air) / 2 : 0;
  const fp = { cx: it.x + s * off, cz: it.z + c * off, hw: info.w / 2, hd: (info.d - air) / 2, ang: it.ry, h: info.h };
  // Laternen, Ampeln und Bäume verdecken in Augenhöhe nur mit Mast oder Stamm (Arm und Krone hängen darüber)
  if (THIN.has(info.kind)) fp.thin = { cx: it.x, cz: it.z, hw: 0.25, hd: 0.25, ang: 0 };
  return fp;
}

/**
 * Gehende (Abschnitt 5 von planTown markiert sie mit it.walker): Sie gehen wirklich (kit/leben.js), auf ihrer Spur
 * des Gehwegs hin und her, so weit sie frei ist: bis zum nächsten Hindernis davor und dahinter (Bank, Mülleimer,
 * Stehende, Haltestelle, Brücke über den Fluss), höchstens im eigenen Stück der Gehwegreihe (it.walker.lo … hi), so
 * kreuzt keiner den Weg eines anderen. Wer weniger als WALK_MIN Meter frei hat, steht (Haltung 'stand' statt eines
 * eingefrorenen Schritts). Die Gehenden verlassen plan.items (samt Hund) und stehen in plan.walkers:
 * { kind, tint, dogCol, x, y, a, b, u0, cadence (Doppelschritte je s), pause, spin, off }. Eigener Zufall: der Plan
 * des Orts bleibt, wie er war.
 */
const WALK_MIN = 4;
// bis zu dieser Höhe über dem Hausfuß zählt der Vorbau am Boden (citycore.js VOR.h[0], info.vor.h): Stufe, Kübel, Auslage
const VOR_UNTEN = 1.75;
/** Eine Figur, wie sie der Vorbau eines Hauses sieht: nur bis VOR_UNTEN hoch (unter Markise und Vordach steht sie frei). */
const amBoden = (t) => ({ ...t, fp: { ...t.fp, h: Math.min(t.fp.h, VOR_UNTEN - t.y) } });
/**
 * Wo der Hund neben seinem Menschen ('gassi') sitzt oder trabt, in Figur-Koordinaten (rechts vorn); people.js zeichnet
 * die Leine bis dorthin. Bleibt ein Gehender mit Hund stehen, setzt planWalkers den Hund genau dorthin.
 */
export const DOG_AT = [0.62, 0, 0.42];
const WALK_CADENCE = { kind: [1.25, 1.45], opa: [0.8, 0.92], oma: [0.82, 0.95] };
function* planWalkers(plan, infoOf, wet, seed) {
  const rnd = rng(seed);
  plan.walkers = [];
  const out = new Set();
  // (das Pflaster einer Querstraße ist Boden wie der Gehweg selbst: Es beginnt an der Hausflucht, 9 cm neben der Spur mit Hund)
  const solid = plan.items.filter((it) => !it.walker && !/^(pavement|plaza|lawn|gasse)/.test(it.name) && it.fp && it.fp.h > 0.1);
  const boxes = solid.map((it) => ({ it, b: aabb(it.fp.thin ?? it.fp) }));
  // (nicht die hinteren Reihen und die Fronten am Fluss: Deren Flucht kreuzt den Gehweg, vor ihrer Wand geht hier niemand)
  const haeuser = plan.items.filter((it) => !it.tiefe && infoOf(it.name).vor);
  // (die Angaben der Häuser einmal je Art: Der Weg jedes Gehenden fragt sie alle 0,25 m ab, Code-Audit 11 R4-X2)
  const infoHaus = ((m) => (n) => m.get(n) ?? m.set(n, infoOf(n)).get(n))(new Map());
  for (const it of plan.items) {
    if (!it.walker) continue;
    yield;
    const kind = it.name.slice(0, it.name.indexOf('_'));
    const { side, lo, hi } = it.walker;
    const pu = -it.z;
    // mit Hund (rechts an der Leine, 0,62 m neben der Figur) braucht die Spur Platz für beide, in beiden Richtungen
    const dogW = it.dog ? 0.62 : 0;
    let x = it.x;
    if (dogW) {
      const d0 = STREET.strip + 0.95;
      const d1 = STREET.pave - 0.95;
      const d = Math.min(d1, Math.max(d0, side * (x - (side > 0 ? STREET.curbR : STREET.curbL))));
      x = side > 0 ? STREET.curbR + d : STREET.curbL - d;
    }
    const R = 0.42 + dogW;
    let a = Math.max(lo, 8);
    let b = Math.min(hi, plan.len - 8);
    let blocked = false;
    const clip = (u0, u1) => {
      if (pu > u0 && pu < u1) blocked = true;
      else if (u1 <= pu) a = Math.max(a, u1);
      else b = Math.min(b, u0);
    };
    for (const { it: o, b: bx } of boxes) {
      if (o === it.dog || bx[1] < x - R || bx[0] > x + R) continue;
      clip(-bx[3] - 0.45, -bx[2] + 0.45);
    }
    for (const w of wet) if (w.side === side) clip(w.u0 - 1, w.u1 + 1);
    // Was ein Haus vor seiner Wand hat (info.vor: Stufe, Treppe, Auslage, Kübel, Pfosten des Vordachs), ist ein
    // Hindernis wie eine Bank: Die Gehenden liefen hindurch, ihr Hund an der Wandseite erst recht (Audit 11 R3-G1: in
    // 328 von 5.745 Wegen mehr als 10 cm tief, meist durch Kübel und Pfosten vor dem Hotel und die Auslagen der Läden).
    // Geprüft alle 0,25 m mit einem Kasten um Figur und Hund (der Hund wechselt mit der Richtung die Seite: DOG_AT),
    // nur am Boden: Unter Markise und Vordach (Profil info.vor.hoch) gehen sie hindurch.
    const fi = infoOf(it.name);
    const di = it.dog ? infoOf(it.dog.name) : null;
    const fp = { cx: x, cz: 0, hw: di ? DOG_AT[0] + di.w / 2 : fi.w / 2, hd: di ? Math.max(fi.d / 2, DOG_AT[2] + di.d / 2) : fi.d / 2, ang: 0, h: fi.h };
    // (nur die Häuser, vor deren Wand der ganze Weg überhaupt vorbeiführt – sonst prüfte jeder Schritt alle Häuser des
    // Orts, und der Plan einer Großstadt brauchte gut die Hälfte länger; Code-Audit 11 R4-X2)
    const nah = vorbauNah(haeuser, { x, z: -(a + b) / 2, fp: { cx: x, cz: -(a + b) / 2, hw: fp.hw, hd: (b - a) / 2 + fp.hd, ang: 0 } }, (b - a) / 2);
    for (let u = a; u <= b; u += 0.25) {
      fp.cz = -u;
      if (vorbauHaus(nah, infoHaus, amBoden({ x, y: it.y, z: -u, fp }))) clip(u - 0.25, u + 0.25);
    }
    const ri = () => rnd();
    const cad = WALK_CADENCE[kind] ?? [0.95, 1.15];
    const p = { cadence: cad[0] + ri() * (cad[1] - cad[0]), pause: 1.2 + ri() * 2, spin: ri() < 0.5 ? -1 : 1, off: ri() * 600 };
    if (blocked || b - a < WALK_MIN) {
      it.name = kind + '_stand';
      // der Hund sitzt an der Leine neben ihm (DOG_AT, gedreht wie die Figur), nicht da, wo ihn der Plan erst hingestellt
      // hat: dort hing die Leine ins Leere und der Hund saß hinter ihr (17.12.2026). Die Figur rückt dafür wie beim
      // Gehen so weit vom Rand, dass beide auf dem Gehweg Platz haben.
      // Sitzt der Hund so in dem, was ein Haus vor seiner Wand hat (Auslage von Kiosk und Café, Stufe, Treppe; Audit 10
      // W2), rücken beide in 5-cm-Schritten zur Straße, höchstens bis an den Rand der Spur mit Hund (d0); reicht das
      // nicht (Hotel, Kino), dreht sich die Figur um, und der Hund sitzt auf ihrer Straßenseite. Lieber eine Stelle, an
      // der auch die Figur frei steht. (Der Hund mit 3 cm Luft: Das Profil info.vor ist auf 10 cm gerastert.)
      if (it.dog) {
        const ry0 = it.ry ?? 0;
        const setze = (xx, ry) => {
          it.x = xx;
          it.ry = ry;
          it.dog.x = xx + DOG_AT[0] * Math.cos(ry) + DOG_AT[2] * Math.sin(ry);
          it.dog.z = it.z - DOG_AT[0] * Math.sin(ry) + DOG_AT[2] * Math.cos(ry);
          it.dog.ry = ry;
          it.dog.fp = footprint(it.dog, infoOf(it.dog.name));
          it.fp = footprint(it, infoOf(it.name));
        };
        const frei = (t, pad) => !vorbauHaus(haeuser, infoHaus, { ...t, fp: { ...t.fp, hw: t.fp.hw + pad, hd: t.fp.hd + pad } });
        const rand = side > 0 ? STREET.curbR + STREET.strip + 0.95 : STREET.curbL - STREET.strip - 0.95;
        const stellen = [];
        for (const ry of [ry0, ry0 + Math.PI]) for (let xx = x; side * (xx - rand) >= -1e-9; xx -= side * 0.05) stellen.push([xx, ry]);
        // (und nie in eine Sichtlinie zum Brunnen, die Abschnitt 6 von planTown freigeräumt hat)
        const sicht = () => (plan.fountains ?? []).every((f) => !sightBlockers({ items: [it, it.dog] }, f).length);
        const gut = (q) => (setze(...q), frei(it.dog, 0.03) && sicht());
        // (die Figur nur am Boden: unter Markise und Vordach steht sie frei; passt keine Stelle für beide, entfallen
        // beide wie Kleinkram ohne Platz – vorher stand dann die Figur im Kübel oder auf der Treppe, Audit 11 R3-G1)
        const st = stellen.find((q) => gut(q) && frei(amBoden(it), 0));
        if (!st) {
          out.add(it);
          out.add(it.dog);
          continue;
        }
        setze(...st);
      } else {
        // ohne Hund ebenso (Audit 11 R3-G1): Wer stehen bleibt, weil Kübel, Stufe oder Auslage vor ihm liegen, steht
        // oft selbst darin – er rückt in 5-cm-Schritten zur Straße, höchstens bis an den Rand seiner Spur (planTown:
        // STREET.strip + 0,8 m), und nie in eine Sichtlinie zum Brunnen.
        const rand = side > 0 ? STREET.curbR + STREET.strip + 0.8 : STREET.curbL - STREET.strip - 0.8;
        const x0 = it.x;
        const gut = (xx) => {
          it.x = xx;
          it.fp = footprint(it, infoOf(it.name));
          return !vorbauHaus(haeuser, infoHaus, amBoden(it)) && (plan.fountains ?? []).every((f) => !sightBlockers({ items: [it] }, f).length);
        };
        it.fp = footprint(it, infoOf(it.name));
        if (vorbauHaus(haeuser, infoHaus, amBoden(it))) {
          let xx = x0;
          while (!gut(xx) && side * (xx - side * 0.05 - rand) >= -1e-9) xx -= side * 0.05;
          // passt keine Stelle (zwischen Kübel und Pfosten des Hotels), entfällt er wie Kleinkram ohne Platz
          if (!gut(xx)) {
            out.add(it);
            continue;
          }
        }
      }
      it.fp = footprint(it, infoOf(it.name));
      delete it.walker;
      continue;
    }
    out.add(it);
    if (it.dog) out.add(it.dog);
    plan.walkers.push({ kind, tint: it.tint ?? infoOf(it.name).tints[0], dogCol: it.dog ? it.dog.tint ?? infoOf('dog').tints[0] : 0, x, y: it.y, a, b, u0: Math.min(b, Math.max(a, pu)), ...p });
  }
  if (out.size) plan.items = plan.items.filter((it) => !out.has(it));
  // der Hund eines Gehenden, der stehen bleibt, sitzt weiter neben ihm
  for (const it of plan.items) delete it.dog;
}

/** Achsparallele Hülle eines Grundrisses [x0, x1, z0, z1] und ob sich zwei Hüllen überschneiden. */
export function aabb(fp) {
  const c = Math.abs(Math.cos(fp.ang));
  const s = Math.abs(Math.sin(fp.ang));
  const hx = fp.hw * c + fp.hd * s;
  const hz = fp.hw * s + fp.hd * c;
  return [fp.cx - hx, fp.cx + hx, fp.cz - hz, fp.cz + hz];
}
/**
 * Platz der Fangruppe am Zielbrunnen (buildTown): auf dem Platz neben dem Brunnen, so nah wie möglich an ihrer alten
 * Stelle (2,2 m hinter dem Gehweg, 4,5 m vor dem Ende des Platzes), aber in nichts, was der Plan dort aufgestellt hat
 * (Café, Laterne, Kind, Bank, Brunnen), und nie vor dem Brunnen: Sie steht hinter ihm (in Fahrtrichtung oder von der
 * Straße aus gesehen), damit er von der Straße aus frei zu sehen bleibt. ext: ihre Grundfläche [x0, x1, z0, z1] um den
 * Aufstellpunkt. Liefert {x, z} (z = −u) oder null ohne Platz.
 */
export function fanSpot(plan, ext) {
  const sq = plan.squares[0];
  const f = plan.fountains[0];
  if (!sq || !f) return null;
  const x0 = STREET.curbR + sq.d0;
  // (gesucht wird nur auf dem Platz: Was nicht dorthin reicht, steht nie im Weg)
  const hof = [x0, STREET.curbR + sq.d1, -sq.u1, -sq.u0];
  const solid = plan.items.filter((it) => it.fp && it.fp.h > FAN_CLEAR && !/^(pavement|plaza)/.test(it.name)).map((it) => aabb(it.fp)).filter((a) => touches(a, hof));
  // Die Fanreihe bleibt auch dann am selben Platz, wenn das Café die Terrasse räumt.
  if (plan.terrasse) solid.push(aabb(plan.terrasse.tisch.fp));
  // Vor den Fenstern eines Lokals an der Parklücke steht niemand: Man soll vom Wagen aus hineinsehen (platzladen-plan.js)
  if (plan.markt?.fenster) solid.push(plan.markt.fenster);
  const home = [x0 + 2.2, sq.u1 - 4.5];
  let best = null;
  let bestD = Infinity;
  for (let dd = 2.2; x0 + dd + ext[1] <= STREET.curbR + sq.d1; dd += 0.5) {
    for (let u = sq.u1 + ext[2]; u - ext[3] >= sq.u0; u -= 0.5) {
      const x = x0 + dd;
      const b = [x + ext[0], x + ext[1], -u + ext[2], -u + ext[3]];
      // hinter dem Brunnen: ganz nach ihm (u) oder ganz weiter weg von der Straße (x)
      if (!(-b[3] >= f.u + f.r + 0.3 || b[0] >= f.x + f.r + 0.3)) continue;
      if (solid.some((a) => touches(a, b))) continue;
      const d = Math.hypot(x - home[0], u - home[1]);
      if (d < bestD) [best, bestD] = [{ x, z: -u }, d];
    }
  }
  return best;
}
// so hoch darf etwas sein, in dem die Fangruppe stehen darf (Pflaster, Beet, Tauben)
const FAN_CLEAR = 0.3;
/** Grundfläche der Fangruppe (city.js fanExt, aufgerundet), wo der Plan ihr einen Platz lässt (weihnachtsmarkt-plan.js). */
export const FAN_RAUM = [-0.35, 2.5, -3.9, 3.7];
const touches = (a, b) => a[0] < b[1] - 0.05 && b[0] < a[1] - 0.05 && a[2] < b[3] - 0.05 && b[2] < a[3] - 0.05;
/** Liegt der Punkt (x, z) im gedrehten Grundriss f, um pad erweitert (pad < 0: so weit innen)? */
function imGrundriss(f, x, z, pad = 0) {
  return abstandGrundriss(f, x, z, true) <= pad;
}
/**
 * Abstand des Punkts (x, z) vom gedrehten Grundriss f (0 innen); mit innen = true innen negativ (so weit bis zum Rand,
 * am nächsten Rand gemessen), außen die größere der beiden Achsen.
 */
function abstandGrundriss(f, x, z, innen = false) {
  const c = Math.cos(f.ang);
  const s = Math.sin(f.ang);
  const dx = Math.abs((x - f.cx) * c - (z - f.cz) * s) - f.hw;
  const dz = Math.abs((x - f.cx) * s + (z - f.cz) * c) - f.hd;
  if (innen) return Math.max(dx, dz);
  return Math.hypot(Math.max(0, dx), Math.max(0, dz));
}

/** Schneidet die Strecke (ax, az)–(bx, bz) den gedrehten Grundriss f? (Liang–Barsky im Rahmen des Grundrisses) */
export function segHitsBox(ax, az, bx, bz, f, pad = 0) {
  const c = Math.cos(f.ang);
  const s = Math.sin(f.ang);
  // Ortskoordinaten → Rahmen des Grundrisses (lokale x-Achse = (c, −s), lokale z-Achse = (s, c))
  const lx = (x, z) => (x - f.cx) * c - (z - f.cz) * s;
  const lz = (x, z) => (x - f.cx) * s + (z - f.cz) * c;
  const x0 = lx(ax, az);
  const z0 = lz(ax, az);
  const dx = lx(bx, bz) - x0;
  const dz = lz(bx, bz) - z0;
  let t0 = 0;
  let t1 = 1;
  const clip = (p, q) => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };
  const hw = f.hw + pad;
  const hd = f.hd + pad;
  return clip(-dx, x0 + hw) && clip(dx, hw - x0) && clip(-dz, z0 + hd) && clip(dz, hd - z0) && t0 <= t1;
}

/** Fahrerpositionen (Ortskoordinaten x, z), von denen aus ein Brunnen frei zu sehen sein muss. */
export function viewPoints(f) {
  const pts = [];
  // auf der Anfahrt von 45 m vorher (gut 3 s bei 50 km/h) bis zum Vorbeifahren, alle 3 m
  for (let d = 45; d >= 0; d -= 3) pts.push([STREET.eye, -(f.u - d)]);
  return pts;
}

/** So viele Meter vor dem Brunnen f kreuzen die Blicke auf ihn (viewPoints) die Hausflucht bei x. */
function vorplatz(f, x) {
  let u = f.u;
  for (const [ex, ez] of viewPoints(f)) for (const dz of [0, 0.6 * f.r]) u = Math.min(u, -(ez + ((f.z + dz - ez) * (ex - x)) / (ex - f.x)));
  return f.u - u;
}

/**
 * Alles, was die Sicht vom Fahrersitz auf den Brunnen f verstellt: Bausteine mit Höhe über LOW, deren Grundriss eine
 * Sichtlinie schneidet (Ziele: Mitte und beide Seiten des Brunnens). Liefert die Indizes in plan.items.
 */
export function sightBlockers(plan, f, points = viewPoints(f)) {
  const out = new Set();
  const targets = [[f.x, f.z], [f.x, f.z - f.r * 0.6], [f.x, f.z + f.r * 0.6], [f.x - f.r * 0.6, f.z]];
  // Vorauswahl: nur Bausteine im Rechteck um alle Sichtlinien
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const [x, z] of [...points, ...targets]) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const near = [];
  for (let i = 0; i < plan.items.length; i++) {
    const it = plan.items[i];
    if (it.fountain === f.id || it.fp.h <= LOW) continue;
    const e = Math.hypot(it.fp.hw, it.fp.hd) + 0.05;
    if (it.fp.cx + e < x0 || it.fp.cx - e > x1 || it.fp.cz + e < z0 || it.fp.cz - e > z1) continue;
    near.push(i);
  }
  for (const [ex, ez] of points) {
    for (const [tx, tz] of targets) {
      for (const i of near) {
        const fp = plan.items[i].fp;
        if (!out.has(i) && segHitsBox(ex, ez, tx, tz, fp.thin ?? fp, 0.05)) out.add(i);
      }
    }
  }
  return [...out];
}

/**
 * Stele vor der Ladesäule eines Orts (opts.charge.stele = { u, x, w }, xxl/charge.js): Sichtpunkte des Fahrers (Auge im
 * Cockpit) und der Drohne (über der Spur), alle 10 m von STELE_SEE[0] bis STELE_SEE[1] Meter davor.
 */
export const STELE_SEE = [30, 150];
export function steleViews(st) {
  const out = [];
  for (let d = STELE_SEE[0]; d <= STELE_SEE[1]; d += 10) out.push([STREET.eye, -(st.u - d)], [STREET.lane, -(st.u - d)]);
  return out;
}
/**
 * So hoch muss etwas sein, um den Stecker oben auf der Tafel der Stele zu verdecken: Die Sichtlinie vom Auge (1,2 m)
 * dorthin liegt über dem Streifen schon höher (Autos, Bänke, Menschen und Poller sieht man von weitem darunter).
 */
const STELE_LOW = 2.4;
/**
 * So viele Meter vor einer Tafel des Schilderplans (opts.poles mit tafel) verdeckt sie ein Lieferwagen am Bordstein:
 * Weiter vorn geht der Blick vom Fahrersitz links an ihm vorbei.
 */
const TAFEL_BLICK = 27;
/**
 * Was die Stele stört (Indizes in plan.items): alles, was auf ihrem Platz steht (Laternen und Ampeln mit dem Mast,
 * Bäume mit der Krone), und was höher als STELE_LOW eine Sichtlinie zu ihrer Tafel kreuzt – Bäume mit der Krone (die
 * hängt in Höhe der Tafel), ein Häuschen der Straßenbahn. Der Mast einer Laterne verdeckt von der 1 m breiten Tafel
 * nur einen schmalen Streifen: Er bleibt stehen, die Straße bleibt hell. infoOf: Angaben der Bausteine (für die Art).
 */
export function steleBlockers(plan, st, infoOf, points = steleViews(st)) {
  const spot = [st.x - st.w / 2 - 0.5, st.x + st.w / 2 + 0.5, -st.u - 0.8, -st.u + 0.8];
  const targets = [-0.4, 0, 0.4].map((k) => [st.x + k * st.w, -st.u]);
  // Vorauswahl wie in sightBlockers: nur, was im Rechteck um alle Sichtlinien und den Platz der Stele liegt
  const xs = [spot[0], spot[1], ...points.map((q) => q[0])];
  const zs = [spot[2], spot[3], ...points.map((q) => q[1])];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const out = [];
  for (let i = 0; i < plan.items.length; i++) {
    const it = plan.items[i];
    const fp = it.fp;
    if (it.external || fp.h <= STREET.top + 0.01) continue;
    const tree = infoOf(it.name).kind === 'tree';
    const body = tree ? fp : (fp.thin ?? fp);
    const e = Math.hypot(body.hw, body.hd) + 0.1;
    if (body.cx + e < x0 || body.cx - e > x1 || body.cz + e < z0 || body.cz - e > z1) continue;
    if (touches(spot, aabb(body))) out.push(i);
    else if (fp.h > STELE_LOW && (tree || !fp.thin) && points.some(([ex, ez]) => targets.some(([tx, tz]) => segHitsBox(ex, ez, tx, tz, body, 0.05)))) out.push(i);
  }
  return out;
}

/**
 * Was auf dem Platz eines Masts im Streifen steht (cm = { u, x }: ein Blitzer, xxl/blitzer.js, oder die Tafel einer
 * Ladesäule): Indizes in plan.items – alles Hohe, dessen Grundriss (bei Bäumen die Krone, sonst der Mast) in seine
 * 1,8 × 2 m reicht.
 */
export function poleBlockers(plan, cm, infoOf) {
  const spot = [cm.x - 0.9, cm.x + 0.9, -cm.u - 1.0, -cm.u + 1.0];
  const out = [];
  for (let i = 0; i < plan.items.length; i++) {
    const it = plan.items[i];
    const fp = it.fp;
    if (it.external || fp.h <= STREET.top + 0.01) continue;
    const body = infoOf(it.name).kind === 'tree' ? fp : (fp.thin ?? fp);
    if (touches(spot, aabb(body))) out.push(i);
  }
  return out;
}

/** Wie weit vor dem Brunnen (in Metern, bis max) ist seine Mitte vom Fahrersitz aus ununterbrochen frei zu sehen? */
export function sightDistance(plan, f, max = 120) {
  let free = 0;
  for (let d = 0; d <= max; d += 2) {
    if (sightBlockers(plan, f, [[STREET.eye, -(f.u - d)]]).length) break;
    free = d;
  }
  return free;
}

/**
 * Plant einen Ort. place = { key, name, cc, pop, n, lat? }, opts = { len, seed, goal (u des Ziels), infoOf(name),
 * landmarks ([{ name, slot }] aus landmarkFor), signName (Name auf dem Ortsschild, Standard signName(place.name)),
 * nextName (nächster Ort, klein unter dem Ortsende-Schild), charge ({ u, kind, stop }: ein Ladepark rechts, Abschnitt 1c;
 * dann plan.charge = { u, x, kind, park }), markt (Weihnachtsmarkt auf dem Hauptplatz: marktOf in data-weihnachtsmarkt.js;
 * dann plan.markt, siehe weihnachtsmarkt-plan.js), marktBucht (das ganze Jahr: der Meter, an dem dort im Advent die Parklücke
 * endet, damit die Allee einer Großstadt den Lichterketten Platz lässt), luecke ({ u0, u1 }: die Parklücke in jedem Ort, vor ihr
 * mündet keine Gasse) }. Für den Straßenbau, der Fahrbahn, Bordstein und Gehweg
 * selbst baut: mainKind (Art des Hauptbrunnens, z. B. goalKind(place)), pavement: false (keine Gehwegkacheln),
 * signs: false (keine Ortsschilder) und island = { u, x, y, r, ry, u0, u1, kerb(u) }: der Hauptbrunnen steht auf einer
 * Insel mitten in der Straße (Mitte (x, −u), Höhe y, Drehung ry), die sich dafür von u0 bis u1 nach links weitet
 * (kerb(u) = linke Bordsteinkante). Dann ist er fountains[0] und Ziel des Orts, sein Baustein trägt external (ihn baut
 * der Straßenbau), der Hauptplatz rechts liegt auf seiner Höhe und hat eine Mitte ohne Wasser, links stehen die
 * Häuser an der zurückgesetzten Flucht hinter dem geweiteten Gehweg (squares: kind 'island').
 * Ergebnis: { place, size, region, len, items, fountains, squares, texts, goal, landmarks }. Wahrzeichen: 'square' wird
 * Rückwand des Hauptplatzes (der Platz wächst mit), 'skyline' steht links hinter der Häuserzeile, mit einer Lücke in
 * der Zeile, durch die man es sieht. 'river' und 'open' stehen am Fluss des Orts (opts.river, Abschnitt 0): eine Brücke
 * quer im Strom links der Straße, der Hafen am jenseitigen Ufer rechts, Containerbrücken auf einem Kai links – oder,
 * 'open' ohne Fluss, am Ortsende hinter der rechten Zeile. 'river' ohne Fluss bleibt ungesetzt (placed = false).
 * items: { name, x, y, z, ry, tint?, fp } in Ortskoordinaten; fountains: { id, kind, title, x, y, z, u, ry, r, h,
 * place, special, goal, island (nur auf der Insel des Straßenbaus), cam: { pos, look } } (cam in Ortskoordinaten, für
 * die Nahaufnahme aus 2–4 m).
 */
export function planTown(place, opts = {}) {
  return amStueck(planOrt(place, opts));
}

/**
 * planTown in Teilen: Eine Großstadt zu planen dauert am Stück über 100 ms, weil dabei die Geometrien ihrer Bausteine
 * entstehen (infoOf); weit voraus kommt deshalb in jedem Bild nur dazu, was hineinpasst (xxl/raten.js). Ein yield steht,
 * wo ein Bild enden darf: nach jedem Haus, jeder Laterne, jedem Brunnen, vor jeder langen Rechnung. Der Plan ist derselbe.
 */
export function* planOrt(place, opts = {}) {
  const infoOf = opts.infoOf;
  const stumm = opts.stumm ?? ((f) => f());
  // (die Stücke des Weihnachtsmarkts, Abschnitt 9e, zuerst und ohne Wurf aus der Zufallsfolge des Spiels)
  if (opts.markt) for (const name of marktBausteine(opts.markt)) {
    stumm(() => infoOf(name));
    yield;
  }
  const size = opts.size ?? sizeOf(place.pop ?? 0);
  const len = opts.len ?? TOWN_LEN[size];
  const rnd = rng(opts.seed ?? hashKey(place.key ?? place.name ?? 'Ort'));
  const top = STREET.top;
  const plan = { place: { key: place.key, name: place.name ?? place.key, cc: place.cc, lat: place.lat }, size, region: regionOf(place), look: lookOf(place), len, items: [], fountains: [], squares: [], texts: [], goal: opts.goal ?? opts.island?.u ?? null, landmarks: [] };
  const look = LOOKS[plan.look] ?? LOOKS.default;
  // die SkylineTV-LIVE-Stadt (modellstadt.js): Brunnenplätze auf beiden Seiten, Papphaufen, Straßen nach Zuschauern
  const modell = isModellstadt(place);
  // Steckbrief des Orts (steckbrief.js): Bauweisen, Farben, Bäume, Laternen, Pflaster, Stadtfarben
  const prof = profileOf(place);
  plan.pave = prof.paveKey;
  plan.note = prof.note;
  // eigener Zufall für Stil und Farben: der Plan des Orts (Plätze, Brunnen, Lücken) bleibt davon unberührt
  const srnd = rng(hashKey('Ortsstil ' + (place.key ?? place.name ?? 'Ort')));
  const marks = opts.landmarks ?? [];
  // Spielart eines Hauses nach einer Bauweise des Orts (Anteile laut Steckbrief), wenn es sie gibt (town.js:
  // name@bauweise; 'default' sind die Grundhäuser)
  const reg = (name) => {
    const lk = weighted(prof.looks, srnd());
    if (lk === 'default' || !opts.has) return name;
    // Wohnblöcke und Bürohäuser gibt es überall; wo sie nicht ins Stadtbild passen (Pariser Boulevard, Lauben,
    // Altstadt), steht meist ein Bürgerhaus der Bauweise an ihrer Stelle
    if (BLOCK_SWAP.has(name) && LOOKS[lk]?.blocks !== undefined && srnd() >= LOOKS[lk].blocks) name = pick(srnd, BLOCK_SWAP.get(name));
    const r = name + '@' + lk;
    return opts.has(r) ? r : name;
  };
  const trees = prof.trees;
  const plazaKind = prof.paveKey === 'platten' || !opts.has || !opts.has('plaza:' + prof.paveKey) ? 'plaza' : 'plaza:' + prof.paveKey;
  const tree = (alt) => (trees.length ? pick(srnd, trees) : alt);
  const squareMark = marks.find((m) => m.slot === 'square');
  const busy = []; // belegte Grundrisse (Häuser, Plätze), um Überschneidungen zu vermeiden

  // Farben je Bauweise (ortsfarben.js), jede einmal gerechnet; vom Baustoff, den der Steckbrief nicht nennt, je Ort nur drei Töne
  const ort0 = place.key ?? place.name ?? '';
  const ortsfarben = new Map();
  const farbenVon = (name, info) => {
    const kleid = kleidVon(name, prof) + (info.material ? '!' : '');
    if (!ortsfarben.has(kleid)) {
      const k = hashKey('Baustoff ' + name.slice(name.indexOf('@') + 1) + ort0);
      ortsfarben.set(kleid, hausfarben(name, info, prof, hashKey('Dazu ' + ort0) >>> 4, info.material ? [0, 1, 2].map((i) => info.tints[(k + i) % info.tints.length]) : null));
    }
    return ortsfarben.get(kleid);
  };
  // Reet liegt nur auf niedrigen Häusern: Auf vier Geschossen in Sylt und Kapstadt sah es wie eine Strohmütze aus. Und nur dort, wo
  // der Steckbrief es nennt, nicht auf jedem Backsteinhof in Westfalen (Werl)
  const reetOrt = prof.roofs.some(([c]) => c === THATCH);
  const andere = prof.roofs.filter(([c]) => c !== THATCH);
  const dachVon = (roof, name, info) => {
    if (roof === THATCH && info.kind !== 'village') return andere[0]?.[0] ?? info.roofCol;
    if (roof === undefined && info.roofCol === THATCH && !reetOrt && andere.length && name.includes('@brick')) return andere[0][0];
    return roof;
  };

  const add = (name, x, y, z, ry, o = {}) => {
    const info = infoOf(name);
    const it = { name, x, y, z, ry, ...o };
    if (o.tint === undefined && info.tints && info.tints.length > 1) it.tint = pick(rnd, info.tints);
    // Häuser in den Farben des Orts: Putz und Gefache aus seinen Paletten, Baustoffe (Backstein, Schiefer, Sandstein, Holz) in
    // ihren Tönen und je Bauweise ein Teil gestrichen (ortsfarben.js). Dächer in seinen Dachfarben, Reet bleibt Reet.
    if (o.tint === undefined && PAINTED.has(info.kind) && prof.walls.length) it.tint = pick(srnd, farbenVon(name, info));
    if (o.roof === undefined && info.roofCol !== undefined && info.roofCol !== THATCH && prof.roofs.length) it.roof = weighted(prof.roofs, srnd());
    const dach = dachVon(it.roof, name, info);
    if (dach !== undefined) it.roof = dach;
    it.fp = footprint(it, info);
    plan.items.push(it);
    return it;
  };
  // Seitenrahmen: side +1 rechts, −1 links; d = Abstand von der Bordsteinkante nach außen
  const sx = (side, d) => (side > 0 ? STREET.curbR + d : STREET.curbL - d);
  // Welches Rasenstück bei u in der Tiefe d liegt: vorn am Gehweg steht das Gras etwas länger, auf gut der Hälfte blüht es,
  // und nebenan nie gleich (die Ziffern sind die Muster, 0: keine Blümchen)
  const wiese0 = hashKey('Rasen ' + (place.key ?? place.name ?? ''));
  const rasen = (u, d) => {
    const vorn = d < 8;
    if (opts.rasenbluete === false) return vorn ? 'lawn:r' : 'lawn';
    const muster = '1023010203'[(wiese0 + Math.floor(u / 8 + 0.26) + (vorn ? 0 : 3)) % 10].replace('0', '');
    return 'lawn' + (vorn || muster ? ':' : '') + (vorn ? 'r' : '') + muster;
  };
  const toRoad = (side) => (side > 0 ? -Math.PI / 2 : Math.PI / 2);
  const lineD = STREET.pave; // Häuserflucht

  // --- 0. Fluss quer durch den Ort (opts.river, map/rivers.js riverOf): sein Band samt Uferweg bleibt frei. Häuser,
  // Plätze und Sichtlücken weichen ihm aus (busy: so tief, wie die tiefsten Häuser der Zeile reichen), auf Streifen
  // und Gehweg (wet) stehen dort nur die Laternen der Brücke
  const river = opts.river ?? null;
  const wet = [];
  const band = {}; // sein Band je Seite (1 rechts, −1 links): Wahrzeichen am Ufer weiten es
  const taken = []; // Uferstücke { sg (Ufer, 0 = beide), X0, X1 }, die ein Wahrzeichen belegt: dort kein Baum, keine Bank
  const muendungen = []; // wo eine Uferstraße in die Straße mündet (wie gaps, unten)
  if (river) {
    plan.river = river;
    // was der Flussbau für die Wahrzeichen am Ufer braucht (river.js buildRiver): Kaiflächen und offene Uferstücke
    plan.riverside = { aprons: [], open: [] };
    for (const side of [1, -1]) {
      const [u0, u1] = riverSpan(river, sx(side, 0), sx(side, lineD + 40), river.bank);
      band[side] = { side, u0, u1 };
      busy.push(band[side]);
      const [w0, w1] = riverSpan(river, sx(side, 0), sx(side, lineD), river.bank);
      wet.push({ side, u0: w0, u1: w1 });
      // Uferstraßen (ufer-plan.js) reichen bis an den Gehweg: Die Häuserzeile beginnt erst dahinter
      for (const { sg, von, bis, hinter } of uferstrassen(place.key, side)) {
        const [a, b] = riverSpan(river, sx(side, lineD), sx(side, lineD + 15), hinter);
        if (sg < 0) band[side].u0 = Math.min(u0, a);
        else band[side].u1 = Math.max(u1, b);
        const us = [0, lineD].flatMap((d) => [von, bis].map((t) => river.u + ((sx(side, d) - river.x) * river.sin + sg * (river.half + t)) / river.cos));
        muendungen.push({ side, u: Math.min(...us), breit: Math.max(...us) - Math.min(...us), stummel: false });
      }
    }
    // Wahrzeichen am Wasser, in Flusskoordinaten gesetzt und wie der Fluss gedreht. hw: halbe Breite der Straße samt
    // Gehwegen; stX: wo die Straßenmitte die Lage D quer zum Fluss kreuzt (sie läuft schräg über die Ufer – der
    // Abstand zur Straße gilt deshalb für den ganzen Kasten eines Stücks, vom Land bis über den Strom)
    const hw = (STREET.curbR - STREET.curbL) / 2 + STREET.pave;
    const stX = (D) => (D * river.sin) / river.cos;
    const put = (m, X, D, y, ry, side) => {
      const [x, u] = riverAt(river, X, D);
      const it = add(m.name, x, y, -u, ry, { river: true });
      // die Zeile dieser Seite bleibt neben dem Stück frei
      const [, , z0, z1] = aabb(it.fp);
      band[side].u0 = Math.min(band[side].u0, -z1 - 4);
      band[side].u1 = Math.max(band[side].u1, -z0 + 4);
      return Math.round(u);
    };
    for (const m of marks) {
      const info = infoOf(m.name);
      if (m.slot === 'river' && info.river && Math.abs(info.river.half - river.half) < 0.01) {
        // Brücke: ihr Flussstück (so breit wie der Fluss) liegt quer im Strom links der Straße, die Schauseite zur
        // Straßenbrücke; ihr Wasser liegt knapp unter dem des Flusses, ihr Ufer unter dem Uferweg
        const X0 = Math.min(stX(-river.half), stX(river.half)) - hw - RIVER_MARK.bridge;
        const u = put(m, X0, 0, -river.drop - RIVER_MARK.sink, river.ang + Math.PI / 2, -1);
        taken.push({ sg: 0, X0: X0 - info.d - 3, X1: X0 + 3 });
        // reicht ihr Ufer (mit den Rampen der Eisenbahnbrücke) hinter den Uferweg, liegt dort ein gepflasterter
        // Vorplatz bis an den Gehweg der Straße: aus ihm steigt die Rampe, sein Pflaster deckt den Uferblock
        const far = info.w / 2 + RIVER_MARK.court;
        if (far > river.half + river.bank + RIVER_MARK.court) {
          for (const sg of [-1, 1]) plan.riverside.aprons.push({ lx: -hw, X: X0 - info.d - RIVER_MARK.court, D0: sg * (river.half + river.bank), D1: sg * far });
        }
        plan.landmarks.push({ name: m.name, slot: m.slot, placed: true, u });
      } else if (m.slot === 'river' && info.quay) {
        // Hafen: der Kai am jenseitigen Ufer rechts der Straße (seine Oberkante knapp über dem Boden), Schiff und
        // Ausleger im Strom; bis zum Gehweg pflastert der Flussbau, Uferkante und Uferweg setzen vor dem Kai aus
        const D = river.half + info.quay.d;
        const X0 = Math.max(stX(D - info.d), stX(D)) + hw + RIVER_MARK.beside;
        const u = put(m, X0 + info.w / 2, D, RIVERSIDE.y + 0.03 - info.quay.y, river.ang + Math.PI, 1);
        plan.riverside.open.push({ side: 1, X0, X1: X0 + info.w });
        plan.riverside.aprons.push({ lx: hw, X: X0, D0: river.half + river.bank, D1: D });
        taken.push({ sg: 1, X0: X0 - 3, X1: X0 + info.w + 3 });
        plan.landmarks.push({ name: m.name, slot: m.slot, placed: true, u });
      } else if (m.slot === 'open') {
        // Containerbrücken: auf einem Kai am jenseitigen Ufer links der Straße, die Ausleger über dem Strom
        const D = river.half + RIVER_MARK.quay;
        const X1 = Math.min(stX(D - info.d), stX(D)) - hw - RIVER_MARK.beside;
        let u = 0;
        for (let k = 0; k < RIVER_MARK.cranes; k++) u = put(m, X1 - info.w / 2 - k * (info.w + RIVER_MARK.gap), D, RIVERSIDE.y, river.ang + Math.PI, -1);
        const X0 = X1 - RIVER_MARK.cranes * (info.w + RIVER_MARK.gap);
        plan.riverside.aprons.push({ lx: -hw, X: X0, D0: river.half + river.bank, D1: D + 4 });
        taken.push({ sg: 1, X0: X0 - 3, X1: 0 });
        plan.landmarks.push({ name: m.name, slot: m.slot, placed: true, u, n: RIVER_MARK.cranes });
      }
    }
  }
  // ragt der Grundriss eines Stücks ins Band des Flusses (pad Meter über die Wasserkante hinaus)?
  const inRiver = (it, pad) => {
    const [x0, x1, z0, z1] = aabb(it.fp);
    return riverHits(river, x0, x1, -z1, -z0, pad);
  };

  yield;

  // --- 1. Hauptplatz mit Brunnen, rechts an der Straße, beim Ziel (60 % wie das Ziel im Straßenbau) ---------------
  const isl = opts.island ?? null;
  let andenken;
  const special = SPECIAL[place.key] ?? SPECIAL[place.name];
  // der Zufall zieht auch, wenn der Straßenbau die Art vorgibt: der übrige Ort bleibt derselbe
  const drawn = special ?? pick(rnd, MAIN[size]);
  const mainKind = opts.mainKind ?? drawn;
  const mainInfo = infoOf(mainKind);
  yield;
  // Steht der Hauptbrunnen auf der Insel der Straße, bekommt der Platz rechts eine Mitte ohne Wasser: Maibaum oder Linde
  // Nur der Weihnachtsmarkt ersetzt die Platzmitte durch seine Tanne. Auch der ganzjährige
  // Laden steht in opts.markt, lässt aber den örtlichen Baum stehen (planMarkt).
  const weihnachtsmarkt = opts.markt && !opts.markt.laden;
  const platzart = size !== 'dorf' ? 'streetTreeTall' : weihnachtsmarkt ? 'maypole' : platzbaum(place, prof, istZeit('mai'));
  const centre = isl ? platzart : null;
  let baumFlaeche = null;
  const baumAmPlatz = (d, u) => {
    // Als 'village' zieht der Maibaum eine Fassadenfarbe und hält in planTiefe 4 × 4 m frei.
    // Beides auch für den Ersatzbaum beibehalten, sonst wechseln Farbe und Abstand der Häuser.
    if (size === 'dorf' && platzart !== 'maypole') {
      if (prof.walls.length) srnd();
      baumFlaeche = aabbOf(1, d - CENTRE_R, d + CENTRE_R, u - CENTRE_R, u + CENTRE_R);
    }
    add(platzart, sx(1, d), top, -u, 0);
  };
  const mr = centre ? CENTRE_R : mainInfo.r ?? mainInfo.w / 2;
  // Der Platz wächst mit seinem Brunnen (der Endgegner braucht auch im Dorf Raum) und mit einem Wahrzeichen als Rückwand
  const S = Math.max(SQUARE[size][0], Math.ceil((2 * mr + 10) / 8) * 8, squareMark ? Math.ceil((infoOf(squareMark.name).w + 4) / 8) * 8 : 0);
  const D = Math.max(SQUARE[size][1], Math.ceil((2 * mr + 3) / 8) * 8);
  const uc = isl ? Math.round(isl.u) : Math.round(Math.min(len - S / 2 - 30, Math.max(S / 2 + 40, opts.goal ?? len * 0.6)));
  const sq = { kind: 'main', side: 1, u0: uc - S / 2, u1: uc + S / 2, d0: lineD, d1: lineD + D };
  plan.squares.push(sq);
  // Großstadt (grossstadt-plan.js): Häuserblöcke von fünf bis dreizehn Geschossen und Hochhäuser statt der Reihenhäuser und
  // Läden der kleineren Orte, gepflasterte Plätze statt Rasen
  const stadt = size === 'gross' && !modell && opts.has?.('shopBakery@gruenderzeit-gross')
    ? grossstadt({ place, prof, len, uc, infoOf, rng, zufall: rng(hashKey('Großstadt ' + (place.key ?? place.name ?? 'Ort'))), add, sx, toRoad, lineD, touches, kasten: aabbOf })
    : null;
  // vor dem Platz stehen drei Poller auf dem Streifen (unten gesetzt), dort parkt niemand: von wo bis wo (m), mit Abstand
  // (ein Fundstück steht 11,7 m vor der Insel, davor bleibt der Blick frei: In Wacken standen die Poller direkt davor)
  const fundU = isl && opts.andenken && opts.andenken !== 'benchSofa' ? isl.u - 11.7 : Infinity;
  const pollerU = Math.abs(sq.u0 - 2 - fundU) < 3.5 ? fundU - 5.5 : sq.u0 - 2;
  const poller = { u: pollerU, von: pollerU - 1.35 - 1.2, bis: pollerU + 1.35 + 1.2 };
  const fountains = [];
  const fountainAt = (kind, x, y, u, ry, o = {}) => {
    // o.def: eine Spielart der Art (nebenbrunnen.js, gleiche Grundfläche), sonst die Art selbst
    const info = infoOf(o.def ?? kind);
    const z = -u;
    const id = fountains.length;
    const it = add(o.def ?? kind, x, y, z, ry, o.external ? { fountain: id, external: true } : { fountain: id });
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const tr = ([px, py, pz]) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
    const f = {
      id, kind, title: info.title, x, y, z, u, ry, r: info.r ?? Math.max(info.w, info.d) / 2, h: info.h,
      place: place.key, special: info.special ?? null, goal: !!o.goal, size: info.size,
      cam: info.cam ? { pos: tr(info.cam.pos), look: tr(info.cam.look) } : null,
    };
    if (o.external) f.island = true;
    fountains.push(f);
    return { f, it };
  };
  const placeFountain = (kind, side, d, u, ryExtra = 0, o = {}) => fountainAt(kind, sx(side, d), o.y ?? top, u, toRoad(side) + ryExtra, o);
  // Brunnen nah an die Straße: Vorderkante 1,2 m hinter dem Gehweg, aber im Platz
  const md = centre ? lineD + D / 2 : Math.min(lineD + D - mr - 1.5, lineD + 1.2 + mr);
  const main = isl
    ? fountainAt(mainKind, isl.x, isl.y, isl.u, isl.ry, { goal: true, external: true })
    : placeFountain(mainKind, 1, md, uc, 0, { goal: opts.goal != null });
  if (centre) baumAmPlatz(md, uc);
  yield;
  // Pflaster des Platzes
  for (let u = sq.u0 + 4; u < sq.u1; u += 8) for (let d = lineD + 4; d < sq.d1; d += 8) add(plazaKind, sx(1, d), 0, -u, 0);
  // Vor dem Platz eine kleine Grünfläche ohne Haus: der Brunnen ist schon von weitem zu sehen
  // Steht ein Wahrzeichen an der Rückwand, bleibt davor ein längerer Rasen frei: aus dem Cockpit sieht man es schon
  // beim Heranfahren schräg über den Rasen, nicht erst im Vorbeifahren (der Ortsanfang und ein Ladepark davor bleiben)
  let sight = 0;
  if (squareMark) {
    const c = opts.charge;
    const cEnd = c && c.u < sq.u0 ? c.u + infoOf(c.kind).w / 2 + 2 : 0;
    sight = Math.max(0, Math.min(96, Math.floor((sq.u0 - 14 - Math.max(24, cEnd)) / 8) * 8));
  }
  yield;
  // (in der Großstadt ist auch das ein Platz, gepflastert bis an den Brunnen)
  const greenU0 = sq.u0 - (stadt ? 16 : 14) - sight;
  busy.push({ side: 1, u0: greenU0, u1: sq.u1 });
  // (die letzten 14 m vor dem Platz sind blanker Boden ohne Rasenstück: Beet und Bank stehen auf ihm, nicht auf der Höhe des
  // Gehwegs – dort schwebten sie 14 cm über ihrem Schatten; Code-Audit 11, R65-A3, 23.12.2026)
  add('flowerBed', sx(1, lineD + 2.2), stadt ? top : 0, -(sq.u0 - 7), 0);
  add('bench', sx(1, lineD + 4.2), stadt ? top : 0, -(sq.u0 - 10.5), -Math.PI / 2);
  for (let u = greenU0 + 4; u + 4 <= sq.u0 - (stadt ? 0 : 14) + 0.01; u += 8) for (const d of [4, 12]) add(stadt ? plazaKind : rasen(u, d), sx(1, lineD + d), 0, -u, 0);
  for (let u = greenU0 + 10; u < sq.u0 - 18; u += 16) add('flowerBed', sx(1, lineD + 2.4), top, -u, 0);

  yield;

  // Rückwand des Platzes: ein Wahrzeichen oder ein großes Haus quer, schaut zur Straße
  const backName = pick(rnd, BACK[size]);
  const bi = infoOf(backName);
  if (squareMark) {
    add(squareMark.name, sx(1, sq.d1), 0, -uc, toRoad(1));
    baumFlaeche = terrassenBaeume(squareMark.name, sq.d1, uc, { add, sx, infoOf, kasten: aabbOf }) ?? baumFlaeche;
    plan.landmarks.push({ name: squareMark.name, slot: 'square', placed: true });
  } else if (bi.w <= S + 0.5) {
    const rueck = add(backName, sx(1, sq.d1), 0, -uc, toRoad(1));
    // (in der Großstadt stehen links und rechts davon Stadthäuser: Der Platz hat eine Rückwand)
    if (stadt) for (const s of [-1, 1]) {
      const [a, e] = [uc + s * (bi.w / 2 + 0.4), uc + s * (S / 2 + 6)];
      yield* inHuelle(stumm, stadt.zeile({ side: 1, x: sx(1, sq.d1), u0: Math.min(a, e), u1: Math.max(a, e) }));
    }
    // (erst jetzt: Würfe und Nachbarn bleiben, wie sie waren)
    if (stadt && backName === 'townChurch' && OHNE_SPITZHELM.has(place.cc)) {
      const wand = plan.items.filter((it) => it.x === rueck.x && it.name.includes('-gross'));
      const kleid = '@' + (BREITE[plan.look] ? plan.look : 'gruenderzeit');
      const breite = BREITE[kleid.slice(1)];
      const frei = NAMEN.filter((n, i) => n !== 'townHouse2' && breite[i] <= bi.w + 0.3 && !wand.some((it) => hausBasis(it.name) === n)).sort((m, n) => breite[NAMEN.indexOf(n)] - breite[NAMEN.indexOf(m)]);
      const name = (frei[0] ?? 'shopBakery') + kleid + '-gross';
      const info = stumm(() => infoOf(name));
      const nah = wand.filter((it) => Math.abs(it.z - rueck.z) < 20).map((it) => it.tint);
      const list = info.material || info.kind === 'city' || !prof.walls.length ? info.tints : prof.walls;
      Object.assign(rueck, { name, tint: list.find((c) => !nah.includes(c)) ?? list[0] });
      delete rueck.roof;
      rueck.fp = footprint(rueck, info);
    }
  } else add(reg(pick(rnd, ROWS[size].mid)), sx(1, sq.d1), 0, -uc, toRoad(1));

  yield;

  // Laternen am Brunnen: hinter ihm (weiter weg von der Straße) und nach ihm (in Fahrtrichtung)
  const lamp = prof.lamp ?? (size === 'dorf' || size === 'klein' || look.old ? 'lampOld' : 'lampModern');
  const cars = prof.cars ?? look.cars;
  const halt = prof.bushalt ? 'cityBusStop' : (prof.tram ?? size === 'gross') ? 'tramStop' : null;
  // Surfbrett auf dem Dach nur in Orten an der Meeresküste (Steckbrief x 'kueste', unabhängig von der Bauweise: der
  // Eigentümer 12.12., „auch an Orten wie Miami“); die Wahl des Wagens bleibt dieselbe
  const seebad = prof.kueste;
  const parkRnd = rng(hashKey('Parkreihe ' + (opts.seed ?? place.key ?? place.name ?? 'Ort')));
  const fx = centre ? sx(1, md) : main.f.x;
  add(lamp, fx + mr + 1.4, top, -(uc - mr * 0.7), 0);
  add(lamp, fx - mr * 0.5, top, -(uc + mr + 1.6), 0);
  yield;
  // Bänke um den Brunnen, Blumen, Bäume an den hinteren Ecken, Tauben vorn
  add('bench', fx + mr + 1.2, top, -(uc + mr * 0.5 + 0.5), -Math.PI / 2);
  add('benchPark', fx, top, -(uc + mr + 1.6) + 0.0, Math.PI);
  add('flowerTub', fx + mr + 1.0, top, -(uc - mr - 1.2), 0);
  add('flowerTub', fx - mr - 0.4, top, -(uc + mr + 1.4), 0);
  for (const du of [-S / 2 + 3, S / 2 - 3]) {
    // In Ismaning steht der mehrjährige Maibaum an einer Ecke. Auch dann beide Bäume auswürfeln.
    const art = tree(pick(rnd, ['streetTree', 'streetTree2']));
    const mast = prof.maibaum && size !== 'dorf' && du < 0;
    add(mast ? 'maypole' : art, sx(1, sq.d1 - 3), top, -(uc + du), rnd() * 6, mast ? { tint: 0xffffff } : {});
  }
  for (let i = 0; i < 3; i++) add(i % 2 ? 'pigeonPeck' : 'pigeon', fx - mr - 0.8 - rnd() * 0.8, top, -(uc + (rnd() - 0.5) * mr), rnd() * 6.28);
  yield;
  // Dorf: Platzbaum hinten; Kleinstadt und größer: Marktstände hinter dem Brunnen, Café nach dem Brunnen. Die Stände beginnen am
  // Anfang des Platzes, vor einem bekannten Bauwerk (ortsbild-bau.js bauwerk) am Ende: Sie verdeckten sonst seinen Fuß
  if (size === 'dorf') {
    if (!centre) baumAmPlatz(sq.d1 - 3, uc + S / 2 - 7);
  } else {
    const stalls = ['stallFruit', 'stallFlowers', 'stallBakery'];
    const ab = squareMark?.frei ? 1 : -1;
    for (let i = 0; i < (size === 'klein' ? 2 : 3); i++) add(stalls[i], sx(1, sq.d1 - 2.2), top, -(uc + ab * (S / 2 - 6 - i * 4.2)), toRoad(1));
    add('cafeSet', fx - mr * 0.3, top, -(uc + S / 2 - 3), 0);
  }
  // Menschen auf dem Platz
  const people = opts.people ?? true;
  if (people) {
    yield;
    add('oma_sit', fx + mr + 1.2, top + 0.03, -(uc + mr * 0.5 + 0.5), -Math.PI / 2);
    yield;
    add(pick(rnd, ['kind_wave', 'kind_cheer']), fx - mr * 0.2, top, -(uc + mr + 3.0), Math.PI * 0.9);
    yield;
    add(pick(rnd, ['mann_stand', 'frau_stand', 'frau2_stand']), fx + mr + 2.6, top, -(uc - 2), -Math.PI / 2);
  }

  yield;
  // Countdown-Ampel (Memes) ab der Kleinstadt: am Bordstein rechts, wo der Brunnenplatz beginnt (dort stehen keine
  // Laternen), zur ankommenden Straße gedreht; mit QR-Schild „Grün kaufen“ und Tombola-Zettel. plan.ampel: ihre Lage
  if (size !== 'dorf') {
    const au = sq.u0 + 1.5;
    add('countdownAmpel', sx(1, 0.45), top, -au, 0);
    plan.ampel = { u: au };
  }

  // Walte (Memes, „Wo ist Walte?“): halb hinter dem Zielbrunnen, vom haltenden Wagen aus gesehen, und filmt zum Wagen
  // (an der Insel hält der Wagen rechts von ihr: Walte steht drüben am Gehweg, gut 6 m vor dem Brunnen – so steht er
  // klein am Bildrand der Brunnen-Kamera, brunnentv.js tvShots, und wer genau hinschaut, findet ihn). Versteckt gebaut (city.js group.walte), zu sehen nur in einer Folge, in der er
  // sich versteckt (scenes/tv.js); zieht keinen Zufall. Er kommt erst ganz am Ende in den Plan: Die Regeln, die um den
  // Brunnen und seine Sichtlinien freiräumen, gelten ihm nicht. (Seit die Kamera auf Augenhöhe steht, verdecken ihn Säule
  // und Schalen je nach Brunnen und Halt: Dann nimmt er einen der anderen Plätze am selben Bordstein, plan.walte; welchen
  // die Kamera zeigt, weiß erst die Folge, brunnentv.js walteWo)
  const walteAt = isl
    ? [isl.kerb(main.f.u - 6.3) - 0.7, top, -(main.f.u - 6.3), toRoad(-1)]
    : [main.f.x + main.f.r + 0.7, top, -(main.f.u - main.f.r * 0.2), toRoad(1)];

  // --- 1b. Insel des Zielbrunnens: links weitet sich die Straße, der Straßenbau pflastert bis zur zurückgesetzten
  // Flucht. Dort stehen Häuser mit Blick auf den Brunnen, davor Bänke, Laternen und Blumen, in den Ecken Bäume
  if (isl) {
    const xb = isl.kerb(isl.u) - lineD;
    plan.squares.push({ kind: 'island', side: -1, u0: isl.u0, u1: isl.u1, d0: lineD, d1: STREET.curbL - xb });
    busy.push({ side: -1, u0: isl.u0 - 1, u1: isl.u1 + 1 });
    // Zeile aus der Ortsmitte, mittig zwischen die Nachbarn gesetzt (die Reste an beiden Enden bleiben gleich schmal)
    const row = [];
    let total = 0;
    // (in der SkylineTV-LIVE-Stadt dieselben kleinen Häuser wie überall dort, keine Bürohäuser)
    const R = modell ? MODELL_ROWS : ROWS[size];
    // (in der Großstadt stehen sie erst, wenn die Wahrzeichen stehen: Abschnitt 4)
    while (!stadt) {
      yield;
      const name = reg(pick(rnd, R.mid));
      const w = infoOf(name).w;
      const g = row.length ? span(rnd, R.gapMid) : 0;
      if (total + g + w > isl.u1 - isl.u0 - 1) break;
      row.push({ name, w, g });
      total += g + w;
    }
    let u = (isl.u0 + isl.u1 - total) / 2;
    for (const h of row) {
      u += h.g;
      add(h.name, xb, 0, -(u + h.w / 2), toRoad(-1));
      u += h.w;
    }
    for (const sg of [-1, 1]) {
      yield;
      // Licht am Brunnen: zwei Laternen am rechten Bordstein gegenüber der Insel, zwei vor den Häusern links
      add(lamp, sx(1, 0.45), top, -(isl.u + sg * (isl.r * 0.5 + 2)), -Math.PI / 2);
      add(lamp, xb + 2.4, top, -(isl.u + sg * (isl.r + 7)), Math.PI / 2);
      const bank = add('bench', xb + 0.9, top, -(isl.u + sg * 3.4), toRoad(-1));
      add('flowerTub', xb + 0.8, top, -(isl.u + sg * 6.2), 0);
      if (sg > 0 && opts.andenken === 'benchSofa') andenken = bank;
      add(tree(pick(rnd, ['streetTree', 'streetTree2'])), xb + 2.8, top, -(isl.u + sg * (isl.r + 20)), rnd() * 6);
    }
    if (people) {
      yield;
      add('oma_sit', xb + 0.9, top + 0.03, -(isl.u + 3.4), toRoad(-1));
      yield;
      add(pick(rnd, ['fan_wave', 'kind_cheer', 'frau_wave']), xb + 2.2, top, -(isl.u - 1.2), toRoad(-1));
      yield;
      add(pick(rnd, ['mann_stand', 'frau2_stand', 'opa_stand']), xb + 1.9, top, -(isl.u - isl.r - 9.5), 0);
    }
  }

  // --- 1c. Ladepark, wo der Straßenbau ihn bestellt (charge = { u: Mitte längs der Straße, kind, price }, siehe
  // xxl/charge.js): rechts an der Häuserflucht, zur Straße gedreht wie die Häuser. Davor senkt der Straßenbau den
  // Bordstein zur Einfahrt ab; auf Streifen und Gehweg vor dem Park steht nichts (keep). Drei Buchten belegen
  // Elektroautos, rückwärts eingeparkt; die Heldenbucht und ihre Nachbarn bleiben frei. price: der Preis, den die
  // Bildschirme seiner Säulen zeigen (map/ladepreis.js, rest.js priceScreens).
  const keep = [...wet];
  if (opts.charge) {
    const c = opts.charge;
    yield;
    const info = infoOf(c.kind);
    yield;
    const x0 = sx(1, lineD);
    const park = add(c.kind, x0, 0, -c.u, toRoad(1), c.price ? { extras: { price: c.price } } : {});
    // gleich vor dem Park der Pizzaautomat, wie immer defekt (Memes): sein Platz gehört mit zum freien Stück
    // (vor dem Park, nicht dahinter: dahinter kann am Ortsende die Containerbrücke stehen)
    const pizzaSpan = { side: 1, u0: c.u - info.w / 2 - 3, u1: c.u + info.w / 2 + 1 };
    add('pizza_automat', x0 + 1.0, 0, -(c.u - info.w / 2 - 1.7), toRoad(1));
    busy.push(pizzaSpan);
    keep.push(pizzaSpan);
    for (const [i, car] of info.parked) {
      yield;
      const [bx, bz] = info.bays[i];
      add(car, x0 - bz + 0.2, info.ground, -(c.u - bx), Math.PI / 2);
    }
    // stop: hier hält ein Ladestopp (wie in den Ladeparks, planPark) – die Popcorn-Maschine oben auf der Heldensäule,
    // der Eimer auf ihrem Poller
    if (c.stop) {
      const [px, pz] = info.posts[info.heroPost];
      add('popcorn_post', x0 - pz, info.ground, -(c.u - px), toRoad(1));
      add('popcorn_eimer', x0 - info.popcorn[2], info.popcorn[1], -(c.u - info.popcorn[0]), 0.4);
    }
    plan.charge = { u: c.u, x: x0, kind: c.kind, park: aabb(park.fp), stele: c.stele || null };
  }

  // --- 2m. Die SkylineTV-LIVE-Stadt: „ganz viele Brunnen“. Auf beiden Seiten ein Brunnenplatz nach dem anderen, jeder
  // eine andere Art (modellstadt.js MODELL_BRUNNEN), dazwischen kurze Häuserzeilen; vorn auf jedem Platz ein Papphaufen
  // davor gehört der Straßenrand den Szenen aus dem Wissensarchiv und den Enden der Hochbahn (modellstadt-plan.js)
  let szenen = [];
  const beigaben = [];
  if (modell) {
    const m = modellBelegt(len, busy);
    busy.push(...m.belegt);
    szenen = m.szenen;
    for (const { szene, side } of szenen) {
      yield;
      if (!opts.has(szene.name)) continue;
      const it = add(szene.name, sx(side, lineD), 0, -szene.u, toRoad(side));
      // Menschen und Dinge darin (modellstadt-szenen.js info.zutaten), aus dem Rahmen der Szene in den des Orts gedreht
      const [c, s] = [Math.cos(it.ry), Math.sin(it.ry)];
      for (const [name, x, y, z, ry = 0, tint] of infoOf(szene.name).zutaten ?? []) {
        beigaben.push({ name, x: it.x + x * c + z * s, y, z: it.z - x * s + z * c, ry: it.ry + ry, tint: tint ?? pick(rnd, infoOf(name).tints) });
      }
    }
    yield* planModellBrunnen();
  }

  // --- 2. Weitere Brunnen in größeren Orten: auf eigenen kleinen Plätzen (in der Großstadt nach den Wahrzeichen) ----
  if (!stadt) yield* planNebenbrunnen();

  // was planTiefe zuletzt aufräumt, sobald feststeht, welche Häuser bleiben (Abschnitt 9b unten)
  let tiefeAufraeumen = null;
  /**
   * Stadttiefe (Stylized 3D, Paket B9b): hinter der Zeile an der Straße eine zweite Reihe, in Stadt und Großstadt
   * stellenweise eine dritte, gestaffelt nach der Größe des Orts (TIEFE), aus schlanken Hinterhäusern (town.js
   * addHinter); dazwischen Höfe (Pflaster) oder Gärten (Rasen, Hecken), Bäume darin. Im Dorf steht in den Lücken der
   * Zeile ein Schuppen oder eine Scheune nah dahinter, mit Hausbaum oder Hecke; in Stadt und Großstadt führt in einen
   * Teil der Querstraßen ein kurzer Stummel mit Gasse und einem Giebelhaus als Abschluss. Bäume und Boden in der
   * Fernform (it.fern: auch das nahe Ortsstück nimmt sie), keine Schilder, kein Aufruf mehr; eigener Zufall. Frei
   * bleiben die Sichtlücken zu Wahrzeichen (views), das Band eines Flusses, der Ladepark und alles Hohe, was schon steht.
   */
  function* planTiefe() {
    const T = modell ? MODELL_TIEFE : TIEFE[size];
    const trnd = rng(hashKey('Stadttiefe ' + (place.key ?? place.name ?? 'Ort')));
    const top0 = top;
    const tiefe = (it) => {
      it.fern = true;
      it.tiefe = true;
      return it;
    };
    // was schon hoch steht (Häuser, Wahrzeichen, Türme): daran stößt nichts; Bäume und Laternen zählen nicht
    const hochIt = plan.items.filter((it) => {
      const k = infoOf(it.name).kind;
      return HOUSE_KINDS.has(k) || k === 'landmark';
    });
    const hoch = hochIt.map((it) => aabb(it.fp));
    if (baumFlaeche) hoch.push(baumFlaeche);
    // die Hochbahn, die Berge an ihren Enden und die Werkstatt des Modellbauers (modellstadt-plan.js)
    if (modell) hoch.push(...modellSperren(len));
    // sie und die Hinterhäuser: Was in ihnen stünde oder ganz unter ihnen läge, entfällt am Ende (Befund BK-2 unten)
    const haeuser = [...hochIt];
    // Stücke am Fluss (Containerbrücken, Kai, Brücken): ihr Kasten in Flusskoordinaten [X0, X1, D0, D1] wie in
    // tools/fluesse-test.mjs, gegen den das ganze Hinterhaus samt Umkreis geprüft wird (an Land; der achsparallele
    // Kasten ihres Grundrisses allein ließe es in ihre schrägen Ecken rücken)
    const amFluss = river ? plan.items.filter((it) => it.river).map((it) => {
      const info = infoOf(it.name);
      const X = riverAlong(river, it.x, -it.z);
      const Q = riverCross(river, it.x, -it.z);
      return info.river ? [X - info.d, X, -info.w / 2, info.w / 2] : [X - info.w / 2, X + info.w / 2, Q - info.d, Q];
    }) : [];
    // … und was der Flussbau pflastert (Uferstraßen und Vorplätze: ufer-plan.js): Darüber liegen kein Hof und keine Gasse
    const pflaster = river ? plan.riverside.aprons.map((a) => {
      const an = [a.D0, a.D1].map((q) => a.X0 ?? (a.lx + q * river.sin) / river.cos);
      return [Math.min(...an, a.X), Math.max(...an, a.X), Math.min(a.D0, a.D1), Math.max(a.D0, a.D1)];
    }) : [];
    const aufPflaster = (b) => {
      if (!pflaster.length) return false;
      const e = [[b[0], b[2]], [b[1], b[2]], [b[0], b[3]], [b[1], b[3]]].map(([x, z]) => [riverAlong(river, x, -z), riverCross(river, x, -z)]);
      const [laengs, quer] = [0, 1].map((i) => e.map((q) => q[i]));
      return pflaster.some((k) => Math.max(...laengs) > k[0] && Math.min(...laengs) < k[1] && Math.max(...quer) > k[2] && Math.min(...quer) < k[3]);
    };
    // Brunnen am Gehweg (Trinkbrunnen): auch an sie stößt nichts
    for (const it of plan.items) if (it.fountain !== undefined) hoch.push(aabb(it.fp));
    const neu = [];
    // Abstand eines Grundrisses von der Bordsteinkante seiner Seite: [vorn, hinten]
    const dOf = (side, b) => (side > 0 ? [b[0] - STREET.curbR, b[1] - STREET.curbR] : [STREET.curbL - b[1], STREET.curbL - b[0]]);
    // gesperrt bis zur Tiefe d (Abstand von der Bordsteinkante): Sichtlücken zu Wahrzeichen sind es nur bis dorthin, wo
    // das Wahrzeichen beginnt (v.tief); dahinter schließt die zweite Reihe die Lücke, ohne es zu verdecken
    const sperre = (side, u0, u1) => {
      let t = keep.some((q) => q.side === side && u1 > q.u0 - 2 && u0 < q.u1 + 2) ? Infinity : 0;
      for (const v of views) if (v.side === side && u1 > v.u0 - 2 && u0 < v.u1 + 2) t = Math.max(t, v.tief ?? Infinity);
      return t;
    };
    const gesperrt = (side, u0, u1, d = 0) => sperre(side, u0, u1) > d;
    const stummel = [];
    const quer = []; // Mitte jeder Einmündung mit Stummel (Prüfbilder, debug.js towns)
    // hinterste Kante der Häuser einer Seite zwischen u0 und u1 (ab Tiefe dMin), sonst die Flucht plus Standardtiefe
    const hinten = (side, u0, u1, dMax, liste) => {
      let d = -1;
      for (const b of liste) {
        const [f, h] = dOf(side, b);
        if (h <= 0 || -b[3] > u1 || -b[2] < u0 || f > dMax) continue;
        d = Math.max(d, h);
      }
      return d;
    };
    const frei = (b, pad = 0.8) => {
      const p = [b[0] - pad, b[1] + pad, b[2] - pad, b[3] + pad];
      if (hoch.some((q) => touches(q, p)) || neu.some((q) => touches(q, p)) || skyBoxes.some((q) => touches(q, p))) return false;
      if (stummel.some((q) => touches(q, p))) return false;
      if (plan.squares.some((q) => touches(aabbOf(q.side, q.d0, q.d1, q.u0, q.u1), p))) return false;
      if (amFluss.length) {
        const cx = (b[0] + b[1]) / 2;
        const cu = -(b[2] + b[3]) / 2;
        const r = Math.hypot(b[1] - b[0], b[3] - b[2]) / 2 + pad;
        const X = riverAlong(river, cx, cu);
        const Q = riverCross(river, cx, cu);
        if (amFluss.some((k) => X + r > k[0] && X - r < k[1] && Q + r > k[2] && Q - r < k[3])) return false;
      }
      return !(river && riverHits(river, b[0], b[1], -b[3], -b[2], river.bank + 2));
    };
    // ein Hinterhaus mit seiner Vorderkante d hinter der Bordsteinkante, von u bis u + w längs der Straße
    const setze = (name, side, d, u) => {
      const info = infoOf(name);
      const it = add(name, sx(side, d), 0, -(u + info.w / 2), toRoad(side));
      const b = aabb(it.fp);
      const [f, h] = dOf(side, b);
      if (f < lineD + 6 || h > lineD + T.maxD || -b[3] < 16 || -b[2] > len - 16 || gesperrt(side, -b[3], -b[2], f) || imBlick(side, b) || !frei(b)) {
        plan.items.pop();
        return null;
      }
      neu.push(b);
      haeuser.push(it);
      return tiefe(it);
    };
    const haus = () => pick(trnd, T.haeuser);
    const baum = () => tree(pick(trnd, ['streetTree', 'streetTree2', 'streetTreeTall']));
    // die Bäume der Stadttiefe und Boden und Hecken ihrer Höfe: am Ende noch einmal gegen alles, was dann steht
    const baeume = [];
    const pflanze = (it) => {
      const [side, b] = [it.x > STREET.curbL ? 1 : -1, aabb(it.fp)];
      // (so nah an der Straße steht er selbst in einer Lücke der Zeile, kein Haus begrenzt dort den Blick)
      if (imBlick(side, b, dOf(side, b)[0] < lineD + BLICK.zeile)) {
        plan.items.pop();
        return null;
      }
      baeume.push(it);
      return tiefe(it);
    };
    const hof = [];
    // Querstraßen-Stummel (Stadt, Großstadt): Gasse so breit wie die Einmündung, QUER.lang tief, am Ende quer davor ein
    // Giebelhaus, breiter als die Gasse (so schließt es sie aus der Fahrt gesehen ab), daneben ein Baum
    for (const g of gaps) {
      yield;
      if (!g.stummel || gesperrt(g.side, g.u, g.u + g.breit)) continue;
      const lane = aabbOf(g.side, lineD, lineD + QUER.lang, g.u, g.u + g.breit);
      if (hoch.some((q) => touches(q, lane)) || aufPflaster(lane) || (river && riverHits(river, lane[0], lane[1], -lane[3], -lane[2], river.bank + 2))) continue;
      // (nicht durch das Pflaster eines Brunnenplatzes: Gasse und Platz lägen auf einer Höhe und flimmerten)
      if (plan.squares.some((q) => touches(aabbOf(q.side, q.d0, q.d1, q.u0, q.u1), lane))) continue;
      // (und nicht dort, wo das Giebelhaus an ihrem Ende ein Wahrzeichen verstellte: Ohne es endete die Gasse im Leeren)
      const giebel = (stadt && T.giebel) || 'hinterGiebel';
      const gw = infoOf(giebel).w;
      const gd = lineD + QUER.lang + 1.2;
      if (imBlick(g.side, aabbOf(g.side, gd, gd + infoOf(giebel).d, g.u + (g.breit - gw) / 2, g.u + (g.breit + gw) / 2))) continue;
      // (in der Großstadt zuerst das Haus: Hat es keinen Platz, gibt es auch keine Gasse)
      if (stadt && !setze(giebel, g.side, gd, g.u + g.breit / 2 - gw / 2)) continue;
      for (let d = lineD + 4; d < lineD + QUER.lang; d += 8) tiefe(add('gasse', sx(g.side, d), 0, -(g.u + g.breit / 2), toRoad(g.side)));
      stummel.push(lane);
      quer.push({ side: g.side, u: r1(g.u + g.breit / 2) });
      if (!stadt) setze(giebel, g.side, gd, g.u + g.breit / 2 - gw / 2);
      const tb = aabbOf(g.side, lineD + QUER.lang - 5, lineD + QUER.lang - 1, g.u + g.breit + 0.5, g.u + g.breit + 4.5);
      if (frei(tb, 0.3)) pflanze(add(baum(), sx(g.side, lineD + QUER.lang - 3), top0, -(g.u + g.breit + 2.5), trnd() * 6.28));
    }
    // Dorf: in den Lücken der Zeile ein Nebengebäude nah dahinter, daneben ein Hausbaum oder vorn eine Hecke
    if (T.neben) {
      const N = T.neben;
      for (const side of [1, -1]) {
        const zeile = hoch.map((b) => [b, dOf(side, b)]).filter(([, [f]]) => f >= lineD - 0.5 && f < lineD + 2).map(([b]) => [-b[3], -b[2]]).sort((p, q) => p[0] - q[0]);
        for (let i = 0; i + 1 < zeile.length; i++) {
          yield;
          const u0 = zeile[i][1];
          const u1 = zeile[i + 1][0];
          if (u1 - u0 < 5 || trnd() >= N.anteil) continue;
          const name = pick(trnd, N.haeuser);
          const w = infoOf(name).w;
          // mittig hinter die Lücke; steht es dort an einem Nachbarn an, ein Stück weiter hinten (höchstens N.d[1])
          const um = (u0 + u1) / 2 - w / 2 + (trnd() - 0.5) * 2;
          let it = null;
          for (let d = lineD + span(trnd, N.d); !it && d <= lineD + N.d[1] + 0.01; d += 1.5) it = setze(name, side, d, um);
          const r = trnd();
          if (r < N.baum) {
            const du = trnd() < 0.5 ? u0 + 2.5 : u1 - 2.5;
            const tb = aabbOf(side, lineD + 1, lineD + 5, du - 2, du + 2);
            if (frei(tb, 0.3)) pflanze(add(baum(), sx(side, lineD + 3), top0, -du, trnd() * 6.28));
          } else if (r < N.baum + N.hecke && it) {
            const hb = aabbOf(side, lineD + 1.2, lineD + 2.4, (u0 + u1) / 2 - 4, (u0 + u1) / 2 + 4);
            if (u1 - u0 >= 9 && frei(hb, 0.2)) tiefe(add('gartenHecke', sx(side, lineD + 1.8), top0, -(u0 + u1) / 2, toRoad(side)));
          }
        }
      }
    }
    // Reihen: die zweite hinter der Zeile an der Straße, die dritte hinter der zweiten
    let vorne = [...hoch, ...neu];
    for (let r = 0; r < T.reihen.length; r++) {
      const R = T.reihen[r];
      const reihe = [];
      for (const side of [1, -1]) {
        let u = 18 + trnd() * 8;
        while (u < len - 20) {
          yield;
          const name = haus();
          const breite = infoOf(name).w;
          const sp = sperre(side, u, u + breite);
          if (trnd() < R.lass || sp > lineD + T.maxD - 10) {
            u += breite * 0.7 + span(trnd, T.luecke);
            continue;
          }
          const back = hinten(side, u - 2, u + breite + 2, r === 0 ? lineD + 26 : Infinity, vorne);
          const d0 = Math.max(back < 0 ? lineD + T.leer : back, lineD + 6, sp) + span(trnd, R.abstand);
          const it = setze(name, side, d0, u);
          if (it) reihe.push(aabb(it.fp));
          u += breite + span(trnd, T.luecke);
        }
      }
      vorne = reihe;
      if (!reihe.length) break;
    }
    // Höfe und Gärten zwischen der Zeile und der zweiten Reihe, ab 8 m hinter der Flucht (dort enden die flachsten
    // Häuser); was in ein Haus der hinteren Reihen fiele, entfällt. Bäume und im Dorf Hecken darin
    // (in einer Sichtlücke wird der Park bis an die hintere Reihe verlängert: Rasen, Bäume erst ab ihrer freien Tiefe)
    yield;
    const boden = T.garten ? 'lawn' : plazaKind;
    const bodenAlt = plan.items.filter((it) => infoOf(it.name).kind === 'ground' && !it.tiefe).map((it) => aabb(it.fp));
    for (const side of [1, -1]) {
      for (let u = 20; u + 8 <= len - 16; u += 8) {
        yield;
        const sp = sperre(side, u, u + 8);
        if (sp === Infinity || plan.squares.some((q) => q.side === side && u + 8 > q.u0 && u < q.u1)) continue;
        for (let d = lineD + 12; d < lineD + Math.max(T.hof, sp > 0 ? sp + 4 : 0); d += 8) {
          const b = aabbOf(side, d - 4, d + 4, u, u + 8);
          if (bodenAlt.some((q) => touches(q, b))) continue;
          if (neu.some((q) => touches(q, b)) || stummel.some((q) => touches(q, b)) || skyBoxes.some((q) => touches(q, b))) break;
          if (river && riverHits(river, b[0], b[1], -b[3], -b[2], river.bank)) break;
          if (aufPflaster(b)) continue;
          if (T.boden !== false) hof.push(tiefe(add(sp > 0 ? 'lawn' : T.garten && trnd() < 0.35 ? plazaKind : boden, sx(side, d), 0, -(u + 4), 0)));
          if (sp > 0) {
            if (d - 3 >= sp && trnd() < 0.5) pflanze(add(baum(), sx(side, d - 1 + trnd() * 2), top0, -(u + 2 + trnd() * 4), trnd() * 6.28));
          } else if (trnd() < T.baum) {
            const tb = aabbOf(side, d - 3, d + 3, u + 1, u + 7);
            if (frei(tb, 0.5)) pflanze(add(baum(), sx(side, d - 2 + trnd() * 4), top0, -(u + 2 + trnd() * 4), trnd() * 6.28));
          } else if (T.garten && T.boden !== false && trnd() < 0.5) {
            hof.push(tiefe(add('gartenHecke', sx(side, d + 3.4), top0, -(u + 4), toRoad(side))));
          }
        }
      }
    }
    if (plan.charge) {
      // Der freigehaltene Abschnitt für Pizzaautomat und Buchten endet an der Rückkante des
      // Ladeparks. Sichtachsen, Flussufer und der Platz vor dem Brunnen bleiben weiter frei.
      yield* ladeviertel({
        plan, prof, infoOf, aabb, hund: DOG_AT, size: modell ? 'klein' : size,
        frei(b) {
          const [f, h] = dOf(1, b);
          return f >= lineD + 6 && h <= lineD + T.maxD && -b[3] >= 16 && -b[2] <= len - 16 &&
            !views.some((v) => v.side === 1 && -b[2] > v.u0 - 2 && -b[3] < v.u1 + 2 && f < (v.tief ?? Infinity)) &&
            !imBlick(1, b) && !aufPflaster(b) && frei(b);
        },
        stellen(...args) {
          const it = tiefe(add(...args));
          if (infoOf(it.name).hinter) {
            neu.push(aabb(it.fp));
            haeuser.push(it);
          }
          return it;
        },
      });
    }
    // Regel, nicht Zufall, nach allen Würfen (Häuser und Zufallsfolge bleiben, wie sie waren): Ein Baum, dessen Krone in
    // den Grundriss eines Hauses oder Wahrzeichens reicht, entfällt, und Rasen, Pflaster und Hecken der Höfe, die ganz in
    // einem lägen (unsichtbar, nur Dreiecke), ebenso – gegen die Häuser, die nach Abschnitt 9 noch stehen (Sichtlinien,
    // Stele, Masten und Fluss räumen danach noch ab; unter einem abgeräumten Haus bliebe sonst ein Loch im Hof).
    // (Audit 8, Befund BK-2, 16.12.2026: Die Bäume am Stummel und im Dorf standen vor den hinteren Reihen, deren Häuser
    // frei() nur gegen Häuser prüft, und die Bäume einer Sichtlücke kamen ohne frei(); die Hof-Schleife bricht nur an den
    // Hinterhäusern ab. So wuchsen 124 Bäume mit Stamm oder Krone aus Hinterhäusern und Glastürmen, und gut 1500
    // Hofstücke lagen ganz unter einem Haus.)
    const krone = new Map(baeume.map((it) => {
      const info = infoOf(it.name);
      return [it, Math.max(info.w, info.d) / 2 - 0.05];
    }));
    tiefeAufraeumen = function* (items) {
      const da = new Set(items);
      const fps = haeuser.filter((it) => da.has(it)).map((it) => it.fp);
      // die Häuser, deren Umkreis näher als r an (x, z) heranreicht: Nur sie können etwas dort treffen
      const nah = (x, z, r) => fps.filter((f) => Math.hypot(f.cx - x, f.cz - z) < Math.hypot(f.hw, f.hd) + r + 0.1);
      const weg = new Set();
      // (auch einer, der in einem Straßenbaum steht: In Bacharach und an der Nürburg waren es zwei Stämme auf einem halben Meter)
      const staemme = items.filter((it) => !it.tiefe && infoRest(it.name).kind === 'tree');
      for (const it of baeume) {
        const r = krone.get(it);
        if (nah(it.x, it.z, r).some((f) => abstandGrundriss(f, it.x, it.z) < r) || staemme.some((q) => Math.hypot(q.x - it.x, q.z - it.z) < r)) weg.add(it);
        yield;
      }
      // Ein Baum vor einem Turm, den vom Wagen aus auch kein Haus der Zeile verdeckt, entfällt (Büsum: Hinter dem letzten
      // Haus stand einer vor dem Leuchtturm). Gerechnet in Steigungen vom Auge aus wie in imBlick
      for (const l of plan.landmarks) {
        const ziel = l.slot === 'skyline' && l.placed && l.view !== null && items.find((it) => it.name === l.name);
        // (nur Türme und das Hauptstück breiter Wahrzeichen: Vor einem Berg oder einer Burg stehen Bäume, wie sie sollen)
        const { w, mitte } = infoRest(l.name);
        if (!ziel || (mitte === undefined && w > 40)) continue;
        const [mx, mz] = [ziel.x - mitte * Math.sin(ziel.ry), ziel.z - mitte * Math.cos(ziel.ry)];
        const stueck = mitte === undefined ? aabb(ziel.fp) : [mx - 14, mx + 14, mz - 14, mz + 14];
        const seite = ziel.x > STREET.lane ? 1 : -1;
        const vorn = items.filter((it) => !it.tiefe && it.fp && (it.x - STREET.lane) * seite > 0 && HOUSE_KINDS.has(infoRest(it.name).kind)).map((it) => aabb(it.fp));
        for (let c = l.view - 57; c <= l.view + 3; c += 12) {
          const winkel = ([x0, x1, z0, z1]) => {
            const q = [x0, x1].flatMap((x) => [z0, z1].map((z) => (-z - c) / Math.max(0.1, (x - STREET.lane) * seite)));
            return [Math.min(...q), Math.max(...q)];
          };
          const [lo, hi] = winkel(stueck);
          const zeile = vorn.filter((b) => -b[2] > c).map(winkel);
          for (const it of baeume) {
            if ((it.x - STREET.lane) * seite < 0 || -it.z < c || -it.z > -ziel.z || weg.has(it)) continue;
            const [a, b] = winkel(aabb(it.fp));
            if (a < hi && b > lo && !zeile.some((q) => q[0] <= a && q[1] >= b)) weg.add(it);
          }
        }
        yield;
      }
      for (const it of hof) {
        const b = aabb(it.fp);
        if (nah(b[0], b[2], 0).some((f) => [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]].every(([x, z]) => imGrundriss(f, x, z, 0.05)))) weg.add(it);
        yield;
      }
      const bleibt = weg.size ? items.filter((it) => !weg.has(it)) : items;
      // Ein Baum am Stummel und Baum und Hecke in der Lücke der Zeile stehen auf der Höhe von Rasen und Pflaster, auch wo
      // keins von beiden liegt: Dort kommen sie auf den blanken Boden herunter, sonst schwebten sie 14 cm hoch (R65-A3)
      const belag = bleibt.filter((it) => it.y === 0 && infoRest(it.name).kind === 'ground').map((it) => aabb(it.fp));
      for (const it of bleibt) {
        if (it.tiefe && it.y === top0 && !belag.some((b) => it.x > b[0] && it.x < b[1] && it.z > b[2] && it.z < b[3])) it.y = 0;
      }
      return bleibt;
    };
    plan.tiefe = { haeuser: neu.length, stummel: stummel.length, quer, maxD: lineD + T.maxD, sicht: views.map((v) => ({ side: v.side, u0: v.u0, u1: v.u1, tief: v.tief ?? null })) };
  }
  // Rechteck [x0, x1, z0, z1] einer Seite zwischen den Abständen d0 … d1 von der Bordsteinkante und u0 … u1
  function aabbOf(side, d0, d1, u0, u1) {
    const xa = sx(side, d0);
    const xb = sx(side, d1);
    return [Math.min(xa, xb), Math.max(xa, xb), -u1, -u0];
  }

  /**
   * SkylineTV-LIVE-Stadt: Tafeln, die über den Gehweg ragen (orte { side, u }). Auf ihrer Seite steht kein Straßenbaum von
   * vor Metern vor bis nach Metern hinter ihnen, dessen Krone sie dem Fahrer verdeckt.
   */
  function keinBaumVor(orte, vor, nach, info) {
    plan.items = plan.items.filter((it) => {
      if (info(it.name).kind !== 'tree') return true;
      const side = it.x > (STREET.curbL + STREET.curbR) / 2 ? 1 : -1;
      const d = side > 0 ? it.x - STREET.curbR : STREET.curbL - it.x;
      return d > lineD || !orte.some((t) => t.side === side && -it.z > t.u - vor && -it.z < t.u + nach);
    });
  }

  /**
   * Weitere Brunnen in größeren Orten, jeder auf seinem eigenen kleinen Platz (2): links, der erste nach einem Viertel des
   * Orts. In der Großstadt liegen sie in jeder woanders, auch rechts (grossstadt-plan.js plaetze), und sie weichen den
   * Lücken vor den Wahrzeichen aus: Dort sind sie erst nach Abschnitt 3 an der Reihe.
   */
  function* planNebenbrunnen() {
    const extras = modell ? [] : special && size === 'gross' ? EXTRA.gross.slice(1) : EXTRA[size];
    const weite = (kind) => {
      const info = infoOf(kind);
      const r = info.r ?? info.w / 2;
      return { r, w2: Math.ceil((2 * r + 6) / 8) * 8, d2: Math.ceil((2 * r + 4) / 8) * 8 };
    };
    // am Fluss liegt der erste 100 m vor dem Ufer; einer, der ins Band fiele, rückt hinter den Fluss
    const bandL = band[-1];
    let side2u = bandL ? Math.min(len * 0.25, bandL.u0 - 100) : len * 0.25;
    const wo = stadt?.plaetze({ breiten: extras.map((kind) => weite(kind).w2), busy, platz: S });
    for (const [i, kind] of extras.entries()) {
      yield;
      if (wo && !wo[i]) continue;
      const { r, w2, d2 } = weite(kind);
      const side = wo ? wo[i].side : -1;
      let u2 = wo ? wo[i].u : Math.round(side2u + w2 / 2);
      if (bandL && u2 + w2 / 2 > bandL.u0 - 8 && u2 - w2 / 2 < bandL.u1 + 8) u2 = Math.ceil(bandL.u1 + 8 + w2 / 2);
      if (u2 + w2 / 2 > len - 40) break;
      if (Math.abs(u2 - uc) < S / 2 + w2 / 2 + 20) {
        side2u = uc + S / 2 + 30;
        continue;
      }
      const sq2 = { kind: 'extra', side, u0: u2 - w2 / 2, u1: u2 + w2 / 2, d0: lineD, d1: lineD + d2 };
      plan.squares.push(sq2);
      busy.push({ side, u0: sq2.u0, u1: sq2.u1 });
      for (let u = sq2.u0 + 4; u < sq2.u1; u += 8) for (let d = lineD + 4; d < sq2.d1; d += 8) add(plazaKind, sx(side, d), 0, -u, 0);
      yield;
      // jeder Ort seine eigene Spielart (Trinkbrunnen in Farbe mit Figürchen, Schwanenteich, Kugel-Wasserspiel …)
      placeFountain(kind, side, lineD + d2 / 2, u2, 0, { def: extraVariant(place.key ?? place.name, kind, profileOf(place).looks.map(([l]) => l), hashKey) });
      add(lamp, sx(side, lineD + d2 / 2 + r + 1.3), top, -(u2 - r * 0.5), 0);
      add('bench', sx(side, lineD + d2 - 1.0), top, -(u2 + r * 0.4), toRoad(side));
      // Baum in der hinteren Ecke, wenn seine Krone den Brunnen nicht berührt; sonst ein Blumenkübel
      const td = lineD + d2 - 2.1;
      const tu = u2 + w2 / 2 - 2.1;
      const roomy = Math.max(Math.abs(td - (lineD + d2 / 2)), Math.abs(tu - u2)) >= r + 2.1;
      add(roomy ? pick(rnd, ['streetTree', 'streetTreeTall']) : 'flowerTub', sx(side, td), top, -tu, rnd() * 6);
      yield;
      if (people) add(pick(rnd, ['mann_stand', 'frau_stand', 'opa_stand']), sx(side, lineD + 1), top, -(u2 + r + 1), Math.PI);
      side2u = u2 + w2 / 2 + 60 + rnd() * 60;
    }
  }

  /**
   * Die Brunnenplätze der SkylineTV-LIVE-Stadt (2m): beide Seiten zugleich, immer auf der, die gerade weiter hinten
   * ist, damit sich rechts und links abwechseln. Jeder Platz bekommt den nächsten Brunnen der Liste (erst die Arten,
   * dann die Spielarten der Nebenbrunnen), wo ein Platz nicht hinpasst (Hauptplatz, Ladepark, Fluss), rückt er dahinter.
   */
  function* planModellBrunnen() {
    const P = MODELL_PLAETZE;
    const brunnenRng = rng(hashKey('Brunnenplätze ' + (place.key ?? place.name)));
    const looks = prof.looks.map(([l]) => l);
    const list = MODELL_BRUNNEN.filter((k) => k !== mainKind).map((k) => ({ kind: k, def: k }));
    for (const [kind, vs] of Object.entries(EXTRA_VARIANTS)) {
      vs.forEach((v, i) => {
        if (!v.only || v.only.some((l) => looks.includes(l))) list.push({ kind, def: variantName(kind, i) });
      });
    }
    // (die Suche unten fragt gleich nach den Maßen vieler Brunnen: vorab, je Teil einen)
    for (const { def } of list) {
      yield;
      infoOf(def);
    }
    const at = { 1: P.first + 12, [-1]: P.first };
    const platz = {}; // Maße des zuletzt geprüften Platzes
    // steht der Hauptbrunnen auf seiner Insel beim Heranfahren vor dem Brunnen bei (side, d, u)?
    const insel = plan.items.filter((it) => it.external);
    const hinterInsel = (side, d, u, r) => sightBlockers({ items: insel }, { x: sx(side, d), z: -u, u, r }).length > 0;
    let n = 0;
    const open = { 1: true, [-1]: true };
    while ((open[1] || open[-1]) && list.length) {
      yield;
      const side = !open[1] ? -1 : !open[-1] ? 1 : at[1] <= at[-1] ? 1 : -1;
      // das nächste Hindernis: ein Platz, der Ladepark, das Band des Flusses (busy), mit etwas Luft; hinter einer Szene
      // mehr (nach), damit sie nicht in der Sichtlinie auf den Brunnen steht
      const hinter = (b) => b.u1 + P.margin + (b.nach ?? 0);
      const hit = busy.filter((b) => b.side === side && hinter(b) > at[side]).reduce((a, b) => (!a || b.u0 < a.u0 ? b : a), null);
      const bis = Math.min(len - P.end, hit ? hit.u0 - P.margin : Infinity);
      // der nächste Brunnen der Liste, dessen Platz davor passt (ein kleinerer darf einen großen überholen)
      const wahl = list.findIndex(({ def }) => {
        const info = infoOf(def);
        const r = info.r ?? Math.max(info.w, info.d) / 2;
        const w2 = Math.ceil((2 * r + 6) / 8) * 8;
        // Der Platzrand allein reicht bei kleinen Trinkbrunnen nicht aus. Auch nach
        // dem Ausweichen an einem Wahrzeichen müssen die Brunnenmitten 40 m trennen.
        const zuNah = isl && Math.abs(at[side] + w2 / 2 - isl.u) < 40;
        const d2 = Math.ceil((2 * r + 4) / 8) * 8;
        let u0 = zuNah ? Math.ceil(isl.u + 40 - w2 / 2) : at[side];
        while (hinterInsel(side, lineD + d2 / 2, u0 + w2 / 2, r)) u0 += 2;
        Object.assign(platz, { r, w2, d2, u0 });
        return u0 + w2 <= bis;
      });
      if (wahl < 0) {
        if (hit && hinter(hit) < len - P.end) at[side] = hinter(hit);
        else open[side] = false;
        continue;
      }
      const { kind, def } = list.splice(wahl, 1)[0];
      const { r, w2, d2 } = platz;
      // der letzte Platz vor einer Szene rückt an sie heran: Dann verdeckt sie beim Heranfahren kein Haus
      const vorSzene = hit?.szene && bis - (platz.u0 + w2) < P.gap[1] + 8 && !(isl && Math.abs(bis - w2 / 2 - isl.u) < 40);
      const u0 = vorSzene ? bis - w2 : platz.u0;
      const u1 = u0 + w2;
      const u2 = u0 + w2 / 2;
      const sq2 = { kind: 'extra', side, u0, u1, d0: lineD, d1: lineD + d2 };
      plan.squares.push(sq2);
      busy.push({ side, u0, u1 });
      for (let u = u0 + 4; u < u1; u += 8) for (let d = lineD + 4; d < sq2.d1; d += 8) add(plazaKind, sx(side, d), 0, -u, 0);
      placeFountain(kind, side, lineD + d2 / 2, u2, 0, kind === def ? {} : { def });
      // vom Wagen aus gesehen: zuerst die Ecke vorn, dann der Brunnen. Hinten eine Laterne und eine Bank, in der hinteren
      // Ecke nach dem Brunnen ein Baum, vorn an der ersten Ecke ein Papphaufen
      add(lamp, sx(side, lineD + d2 / 2 + r + 1.3), top, -(u2 - r * 0.5), 0);
      add('bench', sx(side, lineD + d2 - 1.0), top, -(u2 + r * 0.4), toRoad(side));
      const td = lineD + d2 - 2.1;
      const tu = u1 - 2.1;
      const roomy = Math.max(Math.abs(td - (lineD + d2 / 2)), Math.abs(tu - u2)) >= r + 2.1;
      add(roomy ? tree('streetTree') : 'flowerTub', sx(side, td), top, -tu, brunnenRng() * 6);
      add('papphaufen', sx(side, lineD + 1.05), top, -(u0 + 2.2), toRoad(side) + (brunnenRng() - 0.5) * 0.5);
      // der leere Sockel: vorn an der anderen Ecke, die Tafel zur Straße
      if (++n === P.entfuehrt) {
        plan.texts.push({ name: 'figurEntfuehrt', x: sx(side, lineD + 1.0), y: top, z: -(u1 - 1.3), ry: toRoad(side), text: 'Entführt' });
        plan.entfuehrt = { side, u: u1 - 1.3 };
      } else if (people) add(pick(brunnenRng, ['mann_stand', 'frau_stand', 'opa_stand', 'kind_cheer']), sx(side, lineD + 1), top, -(u2 + r + 1), toRoad(side));
      at[side] = u1 + span(brunnenRng, P.gap);
    }
    plan.modell = { plaetze: n };
  }

  // --- 3. Wahrzeichen hinter der linken Zeile, je mit einer Lücke (Grünstreifen), durch die man es sieht -------------
  const skyBoxes = [];
  const views = []; // Sichtlücken: dort kein Straßenbaum vor dem Wahrzeichen
  // Steht ein Grundriss b vor dem Wahrzeichen, das man durch die Lücke daneben sieht? Der Blick geht schräg nach vorn:
  // Hinter der Lücke selbst war immer frei, ein Stück weiter vorn aber stand die zweite Reihe im Bild. So sah man vom
  // Hochzeitsturm in Darmstadt nichts, vom Herkules in Kassel 8 % und vom Eiffelturm ein Viertel (23.12.2026,
  // „Grafik weiter verbessern“, Teil 13; wahrzeichenblick-test.mjs misst es nach). Gerechnet in Steigungen vom Auge aus
  // (Meter längs je Meter quer), von BLICK.von bis BLICK.bis Metern vor der Mitte der Lücke
  // luecke: b steht selbst in einer Lücke der Zeile, durch sie sieht man das Wahrzeichen ein zweites Mal (Büsum, Leuchtturm)
  const imBlick = (side, b, luecke = false) => {
    const [f, h] = side > 0 ? [b[0] - STREET.curbR, b[1] - STREET.curbR] : [STREET.curbL - b[1], STREET.curbL - b[0]];
    return views.some((v) => {
      if (!v.blick || v.side !== side) return false;
      const { u0, u1, d0, d1 } = v.blick;
      for (let c = (v.u0 + v.u1) / 2 - BLICK.von; c <= (v.u0 + v.u1) / 2 - BLICK.bis; c += 4) {
        const s = (d, u) => (u - c) / (d + STREET.lane - STREET.curbL);
        // was von hier aus frei ist: zwischen den Häusern der Zeile links und rechts der Lücke, so weit das Stück reicht
        const lo = Math.max(s(lineD, v.u0), Math.min(s(d0, u0), s(d1, u0)));
        const hi = Math.min(luecke ? Infinity : s(lineD + BLICK.zeile, v.u1), Math.max(s(d0, u1), s(d1, u1)));
        if (Math.min(s(f, -b[3]), s(h, -b[3])) < hi && Math.max(s(f, -b[2]), s(h, -b[2])) > lo && lo < hi) return true;
      }
      return false;
    });
  };
  // tief: ab dieser Tiefe hinter der Bordsteinkante verstellt nichts mehr die Sicht (Stadttiefe, planTiefe)
  if (sight) views.push({ side: 1, u0: greenU0, u1: sq.u0, tief: sq.d1 + 4 });
  const free = (side, u0, u1) => busy.every((b) => b.side !== side || u1 <= b.u0 || u0 >= b.u1);
  // Reihe um Reihe: vor dem Platz beginnend in Fahrtrichtung; was hinter dem Ortsende anfinge, kommt in eine Reihe
  // weiter hinten (Türme dürfen über das Ortsende hinaus stehen, sie sind von weitem zu sehen)
  // Stücke bis 150 m Höhe (Dom, Michel, Herkules) stehen 30 m hinter der Flucht, höhere (ganze Skylines,
  // Fernsehtürme) 90 m: von der Straße sieht man sie durch die Lücke und über die Dächer hinweg, ohne Wand
  let ahead = uc + 140;
  let deepNear = lineD + 30;
  let deepFar = lineD + 90;
  let back = lineD; // tiefste Hinterkante aller bisher gesetzten Stücke
  let inRow = 0;
  // Die Schwebebahn (schwebebahn-plan.js) steht gleich hinter den Plätzen über der Straße; wo genau, entscheidet Abschnitt 8b
  let bahn = null;
  for (const m of marks) {
    if (m.slot === 'strasse') {
      const ab = Math.max(sq.u1, isl?.u1 ?? 0) + 6;
      bahn = { name: m.name, ab, u0: ab - SCHWEBEBAHN.kragt, u1: ab + SCHWEBEBAHN.abstand + STRECKE + SCHWEBEBAHN.kragt };
      continue;
    }
    if (m.slot !== 'skyline') {
      // 'square' steht am Hauptplatz, 'river' und 'open' am Fluss (Abschnitt 0)
      if (m.slot === 'square' || plan.landmarks.some((l) => l.name === m.name)) continue;
      if (m.slot === 'open') {
        // ohne Fluss (Containerbrücke in Bremen, Bremerhaven, Kiel): am Ortsende rechts, die Straße ist ihre Kaistraße –
        // die landseitige Schiene liegt gleich hinter dem Gehweg, der Ausleger zeigt vom Ort weg, und das Heck mit dem
        // Maschinenhaus ragt 46 m hoch über die Fahrbahn, wie über die Fahrspuren eines Terminals. Neben der Straße
        // verdecken die Häuser der Zeile jedes Stück, das weiter als ein paar Meter hinter dem Gehweg steht, bis kurz
        // davor; über der Straße sieht man das Heck vom Auto aus schon von weitem, die Beine ab der Lücke der Zeile
        const info = infoOf(m.name);
        const u = len - OPEN_MARK.end - info.w / 2;
        busy.push({ side: 1, u0: u - info.w / 2 - OPEN_MARK.view, u1: len });
        views.push({ side: 1, u0: u - info.w / 2 - OPEN_MARK.view, u1: len });
        add(m.name, sx(1, lineD + OPEN_MARK.rail) - info.rail, 0, -u, toRoad(1));
        plan.landmarks.push({ name: m.name, slot: m.slot, placed: true, u });
        continue;
      }
      plan.landmarks.push({ name: m.name, slot: m.slot, placed: false });
      continue;
    }
    yield;
    const info = infoOf(m.name);
    if (inRow > 0 && ahead > len - 40) {
      deepNear = back + 30;
      deepFar = back + 90;
      inRow = 0;
      ahead = uc + 140;
    }
    // Hohe Stücke (Skylines, Fernsehtürme) stehen tiefer und bekommen die breitere Lücke
    const tall = info.h > 150;
    const deep = tall ? deepFar : deepNear;
    const half = tall ? 36 : 24;
    const u = Math.round(ahead + info.w / 2);
    ahead += info.w + 70;
    back = Math.max(back, deep + info.d);
    inRow++;
    // Lücke in der Zeile vor dem Stück (im Ort), so weit vor seiner Mitte, dass man es von dort schräg nach vorn sieht
    // (knapp 30° neben der Fahrtrichtung: mitten im Bild, nicht quer zur Seite oder unter den Tafeln am Rand); liegt dort ein Nebenplatz, daneben
    // mitte: wie tief im Stück das steht, worauf es ankommt, wo es nicht die Mitte ist (Schloss vor seinem Berg)
    const gc = Math.min(Math.max(Math.round(u - 1.9 * (deep + (info.mitte ?? info.d / 2) - 6)), 44), len - 40);
    let gu = null;
    // (die feineren Schritte braucht nur ein Dorf: Dort sind 48 m neben Platz und Ortsende knapp)
    // (und einen Turm, der alles überragt, sieht man auch weiter vorn und hinten: Vor dem Berliner Fernsehturm liegen der Platz und die
    // Lücke des Brandenburger Tors)
    for (const du of [0, 30, -30, 60, -60, 15, -15, 45, -45, 75, -75, 90, -90, ...(tall ? [-105, 105, -120, 120, -135, 135, -150, 150, -165, 165, -180] : [])]) {
      if (free(-1, gc + du - half, gc + du + half) && gc + du - half > 20 && gc + du + half < len - 16) {
        gu = gc + du;
        break;
      }
    }
    const it = add(m.name, sx(-1, deep), 0, -u, toRoad(-1));
    skyBoxes.push(aabb(it.fp));
    plan.landmarks.push({ name: m.name, slot: 'skyline', placed: true, u, view: gu });
    if (gu === null) continue;
    busy.push({ side: -1, u0: gu - half, u1: gu + half });
    // blick: was man durch die Lücke sehen soll, die Mitte des Stücks (breite Berge und Skylines nur 60 m nach jeder
    // Seite) in seiner vorderen Hälfte
    const bw = Math.min(0.4 * info.w, 60);
    views.push({ side: -1, u0: gu - half, u1: gu + half, tief: deep, blick: { u0: u - bw, u1: u + bw, d0: deep, d1: deep + 0.6 * info.d, skyline: tall && info.w > 200 } });
    // Grünstreifen mit nur Niedrigem: Rasen (Großstadt: Pflaster), Beete und Bänke, zwei kleine Bäume an den Enden
    for (let du = -half + 4; du <= half - 4; du += 8) for (const d of [4, 12]) add(stadt ? plazaKind : rasen(gu + du, d), sx(-1, lineD + d), 0, -(gu + du), stadt ? 0 : Math.PI);
    for (let du = -half + 12; du <= half - 12; du += 12) add('flowerBed', sx(-1, lineD + 2.4), top, -(gu + du), 0);
    for (const du of [-6, 6]) add('bench', sx(-1, lineD + 5.2), top, -(gu + du), toRoad(-1));
    for (const du of [-half + 3, half - 3]) add(tree(pick(rnd, ['streetTree', 'streetTree2'])), sx(-1, lineD + 3), top, -(gu + du), rnd() * 6);
  }

  if (stadt) yield* planNebenbrunnen();

  // --- 4. Häuserzeilen auf beiden Seiten --------------------------------------------------------------------------
  // Vor einem Wahrzeichen (linke Seite) stehen in Stadt und Großstadt niedrige Altstadthäuser: über eine Zeile der Höhe
  // Hr sieht man ein Stück im seitlichen Abstand X erst ab 1,2 + (Hr − 1,2) · X / 11 m, also hält die Altstadt die
  // Türme frei
  const harbour = size !== 'dorf' && (HARBOUR.has(place.key) || HARBOUR.has(place.name));
  const klein = size === 'dorf' && STADT_IM_KLEINEN.has(place.key ?? place.name) ? { edge: HAUS_AN_HAUS, mid: HAUS_AN_HAUS, gap: ROWS.klein.gapMid, gapMid: ROWS.klein.gapMid } : null;
  const rows = klein ? klein : modell ? MODELL_ROWS : harbour ? { ...ROWS[size], edge: [...ROWS[size].edge, 'speicher1', 'speicher2', 'speicher1'] } : ROWS[size];
  const once = new Set();
  const oldTown = (size === 'gross' || size === 'stadt') ? plan.landmarks.filter((l) => l.slot === 'skyline' && l.placed).map((l) => {
    const r = Math.min(infoOf(l.name).w, 160) / 2 + 70;
    return [l.u - r, l.u + r];
  }) : [];
  const gaps = muendungen; // Querstraßen { side, u: wo die Lücke beginnt, breit, stummel: führt ein Stummel hinein }
  const stummelRnd = rng(hashKey('Stummel ' + (place.key ?? place.name ?? 'Ort')));
  if (stadt) {
    const altstadt = () => reg(pick(srnd, OLD_TOWN));
    const vorplaetze = [];
    // Die Häuser hinter der Insel des Zielbrunnens: niedrige, wo man über sie hinweg ein Wahrzeichen sieht (Tokio, Jerewan)
    if (isl) {
      const xb = isl.kerb(isl.u) - lineD;
      const wand = { side: -1, x: xb, u0: isl.u0 - 0.5, u1: isl.u1 + 0.5 };
      if (imBlick(-1, [xb - 14, xb, -wand.u1, -wand.u0])) wand.niedrig = altstadt;
      yield* inHuelle(stumm, stadt.zeile(wand));
    }
    // Die kleinen Brunnenplätze: Davor bleibt frei, was die Sicht auf den Brunnen kreuzte (Abschnitt 6 räumte dort sonst das
    // Haus ab, auch ein Hochhaus), gepflastert wie der Platz, und hinten schließen Stadthäuser ihn ab
    for (const q of plan.squares.filter((p) => p.kind === 'extra')) {
      const { side } = q;
      const f = fountains.find((o) => o.x < STREET.curbL === side < 0 && o.u > q.u0 && o.u < q.u1);
      const voll = (b) => busy.some((o) => o.side === side && o.u1 > b.u0 && o.u0 < b.u1);
      const vor = { side, u0: q.u0, u1: q.u0 };
      for (const bis = f.u - vorplatz(f, sx(side, lineD)); vor.u0 > bis && !voll({ u0: vor.u0 - 8, u1: vor.u0 });) {
        vor.u0 -= 8;
        for (let d = lineD + 4; d < q.d1; d += 8) add(plazaKind, sx(side, d), 0, -(vor.u0 + 4), 0);
      }
      busy.push(vor);
      vorplaetze.push({ ...vor, d1: q.d1 });
      yield;
      // (tiefer als die Häuser daneben: Die Wand reicht dann hinter sie, sonst sähe man an den Ecken hindurch)
      const mehr = q.d1 - lineD >= 16 ? 6 : 0;
      const wand = { side, x: sx(side, q.d1 + 0.4), u0: vor.u0 - mehr, u1: q.u1 + mehr };
      const b = aabbOf(side, q.d1, q.d1 + 16, wand.u0, wand.u1);
      // (nicht im Fluss, in einem Wahrzeichen oder im Blick darauf)
      const marken = plan.items.filter((it) => infoOf(it.name).kind === 'landmark').map((it) => aabb(it.fp));
      if (marken.some((o) => touches(o, b)) || imBlick(side, b) || (river && riverHits(river, b[0], b[1], wand.u0, wand.u1, river.bank + 2))) continue;
      yield* inHuelle(stumm, stadt.zeile(wand));
    }
    yield* inHuelle(stumm, stadt.zeilen({ busy, gaps, views, skyBoxes, imBlick, altstadt, hafen: harbour ? ['speicher1', 'speicher2'] : null }));
    // (was zwischen dem letzten Haus und dem Vorplatz übrig bleibt, wird mitgepflastert)
    const flucht = (side) => plan.items.filter((it) => Math.abs(it.x - sx(side, lineD)) < 0.1 && HOUSE_KINDS.has(infoOf(it.name).kind)).map((it) => -aabb(it.fp)[2]);
    for (const v of vorplaetze) {
      const ende = Math.max(0, ...flucht(v.side).filter((u) => u < v.u0 + 0.1));
      if (v.u0 - ende > 0.4 && v.u0 - ende < 8) for (let d = lineD + 4; d < v.d1; d += 8) add(plazaKind, sx(v.side, d), 0, -(v.u0 - 4), 0);
    }
  } else for (const side of [1, -1]) {
    let u = 18 + rnd() * 6;
    let sinceStreet = 0;
    while (u < len - 16) {
      yield;
      const mid = Math.abs(u - uc) < len * 0.28;
      const low = side === -1 && oldTown.some(([a, b]) => u + 6 > a && u < b);
      // (über die ersten Häuser links schaut der Modellbauer der SkylineTV-LIVE-Stadt)
      const list = modell && side === -1 && u < NIEDRIG_BIS ? rows.niedrig : mid ? rows.mid : rows.edge;
      let base = low ? pick(rnd, OLD_TOWN) : pick(rnd, list);
      if (ONCE.has(base) && once.has(base)) base = pick(rnd, list.filter((n) => !ONCE.has(n)));
      const name = reg(base);
      const info = infoOf(name);
      // Querstraße: alle 110–160 m eine Lücke von 10 m (nicht in Dörfern)
      if (size !== 'dorf' && sinceStreet > (modell ? MODELL_QUER : 110) + rnd() * 50) {
        // (ob ein Stummel hineinführt, zieht ein eigener Zufall: die Zeile bleibt, wie sie war, nur um die Einmündung verschoben;
        // vor der Parklücke hinter dem Platz nie, dort bleibt es bei der Lücke in der Zeile)
        const vorLuecke = side === 1 && !!opts.luecke && u < opts.luecke.u1 && u + QUER.stummel > opts.luecke.u0;
        const stummel = !modell && stummelRnd() < TIEFE[size].stummel && !vorLuecke;
        const breit = stummel ? QUER.stummel : QUER.breit;
        gaps.push({ side, u, breit, stummel });
        u += breit;
        sinceStreet = 0;
        continue;
      }
      if (!free(side, u, u + info.w)) {
        const b = busy.find((q) => q.side === side && u + info.w > q.u0 && u < q.u1);
        u = b ? b.u1 + 0.01 : u + 2;
        continue;
      }
      if (u + info.w > len - 14) break;
      add(name, sx(side, lineD), 0, -(u + info.w / 2), toRoad(side));
      if (ONCE.has(base)) once.add(base);
      const g = span(rnd, mid ? rows.gapMid : rows.gap);
      u += info.w + g;
      sinceStreet += info.w + g;
    }
  }

  // Großstadt: eine Gruppe Glastürme um die Mitte, hinter den Häuserzeilen gestaffelt, als Skyline über den Dächern
  // (nicht, wo ein Wahrzeichen steht, und gar nicht neben einer ganzen Skyline wie in Frankfurt)
  if (size === 'gross' && !modell && !stadt && !marks.some((m) => m.slot === 'skyline' && infoOf(m.name).h > 150 && infoOf(m.name).w > 200)) {
    const towers = ['glassTower1', 'glassTower2', 'glassTower3'];
    const n = 7;
    for (let k = 0; k < n; k++) {
      yield;
      const side = k % 2 ? -1 : 1;
      const u = uc + (k - (n - 1) / 2) * 42 + (rnd() - 0.5) * 18;
      if (u < 60 || u > len - 60) continue;
      if (plan.squares.some((q) => q.side === side && u > q.u0 - 40 && u < q.u1 + 40)) continue;
      const it = add(pick(rnd, towers), sx(side, lineD + 32 + (k % 3) * 24 + rnd() * 8), 0, -u, toRoad(side));
      // nicht in ein Wahrzeichen, nicht vor eins (in Paris stand einer vor dem Eiffelturm) und nicht in ein tiefes Haus
      // der Zeile (Messe 34 m, Kaufhaus 20 m)
      const tb = aabb(it.fp);
      if (skyBoxes.some((b) => touches(b, tb)) || imBlick(side, tb) || (river && inRiver(it, river.bank)) || plan.items.some((o) => o !== it && HOUSE_KINDS.has(infoOf(o.name).kind) && touches(aabb(o.fp), tb))) plan.items.pop();
    }
  }

  // --- 4b. Dieselben Häuser und Läden stehen nicht nebeneinander (nachbarn.js): Was gleich ist, tauscht den Platz. Vor allem
  // anderen, damit Kleinkram, Bäume und Höfe sich nach den Häusern richten, die dann dort stehen
  // (Orte mit Fachwerk im Steckbrief behalten es, auch im Elsass und in Frankenmuth)
  const verbannt = new Set(); // was heimisch ersetzt hat: Der Tausch der Nachbarn holt es nicht zurück
  if (opts.heimat !== false && !modell && !prof.looks.some(([l]) => l === 'fachwerk')) {
    if (size === 'dorf' && (!MITTE.has(place.cc) || prof.looks.some(([l]) => OHNE_FACHWERK.has(l)))) yield* heimisch(STATT);
    if (FRIESISCH.has(place.key ?? place.name)) yield* heimisch(STATT_FRIESISCH);
  }
  if (opts.heimat !== false && size === 'stadt') yield* bloeckeErsetzen();
  let faerbeKulisse = null;
  if (opts.nachbarn !== false) yield* nachbarnOrdnen();
  /**
   * Hof und Gasthof gibt es nur aus Fachwerk. Wo es keins gibt, stehen auf ihrem Grundstück Häuser der Gegend, statt des
   * Gasthofs ein Café (in Florida standen Fachwerkgasthaus und Scheune, Durchsicht 30.12.2026). Eigener Zufall für die Farben.
   */
  function* heimisch(statt) {
    const h = rng(hashKey('Heimisch ' + (place.key ?? place.name)));
    const kleider = prof.looks.map(([l]) => l);
    let cafe = MITTE.has(place.cc);
    for (const n in statt) verbannt.add(n);
    for (const it of plan.items.filter((o) => statt[o.name] && !o.tiefe)) {
      // (ein Café genügt. In Mitteleuropa keins: In Helgoland steckten die Buden des Weihnachtsmarkts in seiner Markise)
      const basen = it.name === 'inn' && cafe ? ['cottage3'] : statt[it.name];
      cafe ||= it.name === 'inn';
      yield* setzeStatt(it, basen.map((b) => [b, ...kleider.map((l) => b + '@' + l)].findLast((n) => opts.has?.(n)) ?? b), h);
    }
  }
  /** Drei Bürgerhäuser statt eines Wohnblocks, wo er nicht ins Stadtbild passt (BLOCK_BLEIBT); die äußersten bleiben. */
  function* bloeckeErsetzen() {
    const alt = prof.looks.filter(([l]) => BLOCK_BLEIBT[l] !== undefined);
    if (!alt.length || !opts.has) return;
    const h = rng(hashKey('Wohnblöcke ' + (place.key ?? place.name)));
    const bloecke = plan.items.filter((o) => o.name === 'apartment' && !o.tiefe).sort((a, b) => Math.abs(-b.z - uc) - Math.abs(-a.z - uc));
    const summe = alt.reduce((n, [, w]) => n + w, 0);
    const bleibt = Math.round(bloecke.length * prof.looks.reduce((n, [l, w]) => n + w * (BLOCK_BLEIBT[l] ?? 1), 0));
    for (const it of bloecke.slice(bleibt)) {
      const kleid = '@' + weighted(alt.map(([l, w]) => [l, w / summe]), h());
      yield* setzeStatt(it, pick(h, DREI_HAEUSER).map((b) => (opts.has(b + kleid) ? b + kleid : b)), h);
    }
  }
  /** Auf dem Grundstück von it stehen stattdessen die Häuser neu, gleichmäßig verteilt. h: Zufall für ihre Farben. */
  function* setzeStatt(it, neu, h) {
    yield;
    const infos = neu.map((n) => stumm(() => infoOf(n)));
    const luft = (infoOf(it.name).w - infos.reduce((n, i) => n + i.w, 0)) / neu.length;
    let u = -it.z - infoOf(it.name).w / 2 + luft / 2;
    // Breiter als das alte (das Friesenhaus um einen Meter): Es rückt in die freie Seite. Ist daneben kein Platz, bleibt das alte.
    if (luft < 0) {
      const [von, bis] = nebenan(it);
      const breit = infos.reduce((n, i) => n + i.w, 0);
      if (bis - von < breit + 0.2) return;
      u = Math.min(Math.max(u, von + 0.1), bis - breit - 0.1);
    }
    plan.items.splice(plan.items.indexOf(it), 1);
    for (const [i, name] of neu.entries()) {
      const info = infos[i];
      const roof = info.roofCol !== undefined && info.roofCol !== THATCH && prof.roofs.length ? weighted(prof.roofs, h()) : undefined;
      add(name, it.x, 0, -(u + info.w / 2), it.ry, { tint: pick(h, farbenVon(name, info)), ...(roof === undefined ? {} : { roof }) });
      u += info.w + Math.max(0, luft);
    }
  }
  /** Von wo bis wo (u) neben dem Haus it auf seiner Seite kein anderes Haus und kein Platz liegt. */
  function nebenan(it) {
    const [x0, x1, z0, z1] = aabb(it.fp);
    let [von, bis] = [-Infinity, Infinity];
    const grenze = (q) => {
      if (q[1] < x0 || q[0] > x1) return;
      if (-q[2] <= -z1 + 0.5) von = Math.max(von, -q[2]);
      else if (-q[3] >= -z0 - 0.5) bis = Math.min(bis, -q[3]);
    };
    for (const o of plan.items) if (o !== it && !o.tiefe && HOUSE_KINDS.has(infoOf(o.name).kind)) grenze(aabb(o.fp));
    for (const q of plan.squares) grenze(aabbOf(q.side, q.d0, q.d1, q.u0, q.u1));
    return [von, bis];
  }
  function* nachbarnOrdnen() {
    const zeilen = { 1: [], [-1]: [] };
    const xInsel = isl ? isl.kerb(isl.u) - lineD : null;
    const getrennt = (side, u0, u1) => busy.some((b) => b.side === side && b.u1 > u0 + 0.05 && b.u0 < u1 - 0.05) || gaps.some((g) => g.side === side && g.u + g.breit > u0 + 0.05 && g.u < u1 - 0.05);
    const vorn = (info) => (info.vor ? Math.max(0, ...info.vor.z) : 0);
    for (const it of plan.items) {
      const info = infoOf(it.name);
      // (der Maibaum gehört zu den Dorfbauten: Zählte er mit, stünden im Mai andere Häuser am Platz als im Juli)
      if (!HOUSE_KINDS.has(info.kind) || it.name === 'maypole') continue;
      const side = it.x > STREET.curbL ? 1 : -1;
      const inZeile = it.x === sx(side, lineD);
      // (Hochhäuser stehen neben dem Blick auf ein Wahrzeichen, die Szenen der SkylineTV-LIVE-Stadt an ihrem Platz)
      const fest = !(inZeile || it.x === xInsel) || it.name in HOCHHAUS_MASSE || ONCE.has(it.name) || szenen.some((q) => q.szene.name === it.name);
      // (die freie Wand eines Eckhauses gehört zu seinem Platz an der Querstraße, nicht zum Haus: Dort steht nach dem Tausch
      // wieder ein Eckhaus)
      const ecke = /-eck[rl]$/.exec(it.name)?.[0] ?? '';
      zeilen[side].push({ it, ecke, name: it.name.slice(0, it.name.length - ecke.length), u: -it.z, w: info.w, d: info.d, vor: vorn(info), tint: it.tint, roof: it.roof, fest, insel: !inZeile });
    }
    let lauf = 0;
    for (const side of [1, -1]) {
      zeilen[side].sort((a, b) => a.u - b.u);
      zeilen[side].forEach((h, i) => {
        const v = zeilen[side][i - 1];
        // (die Insel des Zielbrunnens steht selbst in busy)
        if (v && (v.it.x !== h.it.x || !h.insel && getrennt(side, v.u + v.w / 2, h.u - h.w / 2))) lauf++;
        h.lauf = lauf;
      });
      lauf++;
      for (const h of zeilen[side]) {
        const nach = [...busy.filter((b) => b.side === side).map((b) => b.u0), ...gaps.filter((g) => g.side === side).map((g) => g.u)].filter((u) => u > h.u);
        h.bis = h.insel ? isl?.u1 - 0.5 : Math.min(len - 14, ...nach);
      }
    }
    yield;
    // Was wo stehen darf: niedrige Häuser vor einem Wahrzeichen, Läden in der Mitte, Höfe und Wohnhäuser am Rand
    const klasse = (side, u0) => {
      if (side === -1 && oldTown.some(([a, b]) => u0 + 6 > a && u0 < b)) return OLD_TOWN;
      if (modell && side === -1 && u0 < NIEDRIG_BIS) return rows.niedrig;
      return Math.abs(u0 - uc) < len * 0.28 ? rows.mid : rows.edge;
    };
    const gross = (h) => h.name.includes('-gross');
    const passt = (h, platz, u0) => {
      if (platz.insel && h.vor > Math.max(platz.vor, 0.45)) return false;
      if (stadt) return gross(h) === gross(platz) && h.d < platz.d + 1.5 && (!platz.ecke || (ECKNAMEN.includes(hausBasis(h.name)) && opts.has(h.name + platz.ecke)));
      if (h.insel && platz.insel) return true;
      const k = klasse(platz.side, u0);
      return k === klasse(h.side, h.u - h.w / 2) || k.includes(hausBasis(h.name));
    };
    const steht = new Set([...zeilen[1], ...zeilen[-1]].map((h) => h.name));
    function* ersatz(h, da) {
      // (Hotel, Kino und Gasthof haben keine Bauweise: Ihr Ersatz trägt die des Orts)
      const kleid = h.name.slice(hausBasis(h.name).length) || (stadt || prof.looks[0][0] === 'default' ? '' : '@' + prof.looks[0][0]);
      const list = stadt ? (!gross(h) ? OLD_TOWN : h.ecke ? ECKNAMEN : NAMEN) : h.insel ? rows.mid : klasse(h.side, h.u - h.w / 2);
      // (im Dorf und am Rand der Kleinstadt liegt zwischen den Häusern Garten: Dort bleibt ein schmaleres in der Mitte)
      const garten = !h.insel && (size === 'dorf' || (size === 'klein' && list === rows.edge));
      const out = [];
      for (const b of new Set(list)) {
        if (!/^(shop|townHouse|oldTown|cottage|timberHouse)/.test(b)) continue;
        const name = opts.has?.(b + kleid) ? b + kleid : b;
        // (Stadthäuser der Großstadt nur, wo sie schon stehen: Eins zu bauen dauert)
        if (steht.has(name) !== da || verbannt.has(name)) continue;
        if (!da) {
          if (stadt) continue;
          yield;
        }
        const info = stumm(() => infoOf(name));
        const mehr = info.w - h.w;
        // (die Blöcke der Großstadt gehen auf den Meter genau auf: grossstadt-plan.js)
        if (!stadt || Math.abs(mehr) < 0.02) out.push({ name, w: info.w, d: info.d, vor: vorn(info), mittig: garten && mehr < 0 && mehr > -3.1 });
      }
      return out;
    }
    // Farben wie in add, in der Großstadt die, in denen Häuser dieser Bauweise hier schon stehen (grossstadt-bild.js)
    const farben = (name) => {
      const info = infoOf(name);
      const kleid = name.slice(hausBasis(name).length);
      if (stadt && kleid) return [...new Set(plan.items.filter((it) => it.name.includes(kleid)).map((it) => it.tint))];
      return PAINTED.has(info.kind) && prof.walls.length ? [...new Set(farbenVon(name, info))] : info.tints;
    };
    yield* ordneNachbarn({ zeilen, passt, ersatz, farben });
    // Das Haus, vor dem der Zielbrunnen beim Ankommen steht, trägt eine andere Farbe als er (kulisse.js). Welches das ist, steht
    // erst fest, wenn die Sichtlinien geräumt sind
    if (isl) faerbeKulisse = () => {
      const da = new Set(plan.items);
      const alle = [...zeilen[1], ...zeilen[-1]].filter((h) => da.has(h.it));
      for (const { q } of dahinter(alle.map((h) => ({ q: h, x: h.it.x, seite: h.side, u: h.u, w: h.w, d: h.d })), main.f)) {
        const neben = [zeilen[q.side][q.i - 1], zeilen[q.side][q.i + 1]].filter(Boolean).map((n) => n.tint);
        q.it.tint = q.tint = kulissenfarbe(place.key, q.tint, farben(q.name), neben, hashKey('Kulisse ' + place.key));
      }
    };
    for (const h of [...zeilen[1], ...zeilen[-1]]) {
      const { it } = h;
      const name = h.name + h.ecke;
      if (name === it.name && h.tint === it.tint && h.roof === it.roof && h.u === -it.z) continue;
      Object.assign(it, { name, tint: h.tint, z: -h.u });
      const info = stumm(() => infoOf(name));
      if (h.ecke) yield;
      const dach = info.roofCol === undefined ? undefined : dachVon(h.roof, name, info);
      if (dach !== undefined) it.roof = dach;
      else delete it.roof;
      it.fp = footprint(it, info);
    }
  }

  // --- 5. Gehwege: Kacheln, Laternen, Bäume, Parkplätze, Kleinkram, Menschen -------------------------------------
  for (const side of [1, -1]) {
    // 8-m-Platten bis kurz vor das Ortsende, dann 4-m-Platten: der Gehweg endet genau bei len (Ortslängen sind Vielfache
    // von 4); baut der Straßenbau Bordstein und Gehweg selbst (pavement: false), entfallen sie
    for (let u = 0; opts.pavement !== false && u + 4 <= len + 1e-6;) {
      const L = u + 8 <= len + 1e-6 ? 8 : 4;
      add(L === 8 ? 'pavement' : 'pavement4', sx(side, 0), 0, -(u + L / 2), toRoad(side));
      u += L;
    }
    // auch vor dem Ladepark (keep) bleiben Streifen und Gehweg leer
    const hit = (q, u) => q.side === side && u > q.u0 - 1 && u < q.u1 + 1;
    // (und vor den Szenen der SkylineTV-LIVE-Stadt, man soll sie schon beim Heranfahren aus dem Wagen sehen)
    const onSquare = (u) => plan.squares.some((q) => hit(q, u)) || keep.some((q) => hit(q, u)) || szenen.some((q) => q.frei && (hit(q, u) || hit(q, u + 11)));
    const inQuerstrasse = (von, bis) => !!stadt && gaps.some((g) => g.side === side && bis > g.u && von < g.u + g.breit);
    // (unter den beiden Brücken ihrer Hochbahn steht keine Laterne und kein Baum)
    const unterBahn = (u) => modell && [BAHN.u, len - BAHN.u].some((b) => Math.abs(u - b) < BAHN.halb + 2.2);
    let u = 14 + rnd() * 8;
    let k = 0;
    let lampNo = 0;
    let lampK = 0;
    const geparkt = []; // die Lacke der Wagen am Bordstein dieser Seite
    // Vor einer Tafel des Schilderplans parkt kein Lieferwagen: 2,5 m hoch, verdeckte er „Ortsende“ (Code-Audit 11, R84-A172)
    const vorTafel = (von, bis) => (opts.poles || []).some((t) => t.tafel && bis > t.u - TAFEL_BLICK && von < t.u);
    while (u < len - 12) {
      yield;
      while (unterBahn(u)) u++;
      if (!onSquare(u)) {
        // Laterne am Bordstein, Arm über die Fahrbahn
        add(lamp, sx(side, 0.45), top, -u, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        // Fahnen in den Stadtfarben an jeder zweiten Laterne (ab der Kleinstadt)
        if (prof.flag && size !== 'dorf' && lampK++ % 2 === 0) add('lampBanner', sx(side, 0.45), top, -u, side > 0 ? -Math.PI / 2 : Math.PI / 2, { tint: prof.flag[0], roof: prof.flag[1] });
        const a = u + 6;
        const b = u + 24;
        yield;
        // zwischen zwei Laternen: Haltestelle (Großstadt), Baum oder Autos (ab Kleinstadt), sonst Grün
        if (halt && HALT_AT.has(lampNo++) && !onSquare(u + 10) && !onSquare(u + 16) && u + 20 < len - 3) {
          add(halt, sx(side, 1.15), top, -(u + 13), toRoad(side));
        } else if (size !== 'dorf' && rnd() < cars) {
          // die Plätze; wer dort steht, sucht parkreihe.js aus
          const plaetze = [];
          let cu = a + 1;
          while (cu + 4.6 < b) {
            yield;
            const wahl = pick(rnd, ['carSmall', 'carCompact', 'carCompact', 'carVan']);
            const d = PLATZ[wahl];
            if (onSquare(cu) || onSquare(cu + d) || cu + d > len - 2) break;
            plaetze.push({ wahl, u: cu, lack: pick(rnd, infoOf(wahl).tints) });
            cu += d + 1.2 + rnd() * 1.5;
          }
          yield;
          // (in der Großstadt parkt auch in der Einmündung einer Querstraße niemand)
          const beiPollern = (von, bis) => (side > 0 && bis > poller.von && von < poller.bis) || inQuerstrasse(von, bis);
          const reihe = parkreihe(plaetze.filter((p) => !beiPollern(p.u, p.u + PLATZ[p.wahl])), {
            infoOf, rnd: parkRnd, lacke: infoOf('carCompact').tints, davor: geparkt, surf: seebad,
            frei: (v) => !onSquare(v) && v < len - 2 && !beiPollern(v, v),
            hoch: !views.some((v) => v.side === side && b > v.u0 - 3 && a < v.u1 + 3) && !(side > 0 && vorTafel(a, b)),
          });
          for (const w of reihe) add(w.name, sx(side, w.quer), top, -w.u, (side > 0 ? Math.PI : 0) + w.schief, { tint: w.lack });
          geparkt.push(...reihe.filter((w) => w.name !== 'carDelivery').map((w) => w.lack));
        } else if (u + 13 < len - 3 && !onSquare(u + 13) && !unterBahn(u + 13) && !views.some((v) => v.side === side && u + 13 > v.u0 - 3 && u + 13 < v.u1 + 3)) {
          // Krone (bis 2 m Radius) bleibt über dem Gehweg; vor einer Sichtlücke steht keiner
          // der Straßenbaum des Orts; wo keiner steht (enge Altstadt), ein Blumenkübel
          // (in der Großstadt nie ein einzelner Baum: Entweder hat sie ihre Allee, unten, oder in ihrer Straße steht keiner)
          const alt = pick(rnd, ['streetTree', 'streetTree2', 'streetTreeTall']);
          const baum = trees.length && !stadt;
          if (!stadt?.mitAllee && !inQuerstrasse(u + 12, u + 14)) add(baum ? tree(alt) : 'flowerTub', sx(side, baum ? 2.05 : 1.2), top, -(u + 13), rnd() * 6.28);
        }
        yield;
        // Kleinkram am Rand des Gehwegs (nah an der Hauswand stört er niemanden)
        const small = modell ? MODELL_KLEIN : ['bin', 'bench', 'postBox', 'hydrant', 'bikeStand', 'flowerTub', 'adColumn', 'phoneBox', 'parkingMeter'];
        if (rnd() < 0.7) {
          const [nm, farbe] = postImLand(small[k++ % small.length], opts.post === false ? 'DE' : place.cc);
          const si = infoOf(nm);
          // (in der Großstadt nicht mitten in der Einmündung einer Querstraße)
          const halb = Math.max(si.d, si.w) / 2;
          if (!onSquare(u + 9) && !inQuerstrasse(u + 9 - halb, u + 9 + halb)) add(nm, sx(side, lineD - Math.max(si.d, si.w) / 2 - 0.15), top, -(u + 9), toRoad(side) + (nm === 'bikeStand' ? Math.PI / 2 : 0), farbe === undefined ? {} : { tint: farbe });
        }
        yield;
        // Fußgänger auf dem Gehweg
        if (people && rnd() < (size === 'dorf' ? 0.35 : 0.7)) {
          const walk = rnd() < 0.6;
          const nm = walk ? pick(rnd, ['mann_walk', 'frau_walk', 'frau2_walk', 'opa_walk', 'oma_walk', 'kind_walk', 'gassi_walk']) : pick(rnd, ['mann_wave', 'frau_wave', 'kind_wave', 'fan_wave', 'polizei_wave', 'markt_wave']);
          const pu = u + 16 + rnd() * 4;
          if (!onSquare(pu) && pu < len - 2) {
            const ry = walk ? (rnd() < 0.5 ? 0 : Math.PI) : toRoad(side);
            const it = add(nm, sx(side, STREET.strip + 0.8 + rnd() * 1.2), top, -pu, ry);
            // wer hier geht, geht wirklich (planWalkers am Ende, kit/leben.js); der Hund trabt an der Leine mit
            if (walk) it.walker = { side, lo: u + 6, hi: u + 30 };
            if (nm === 'gassi_walk') yield;
            if (nm === 'gassi_walk') it.dog = add('dog', sx(side, STREET.strip + 1.4), top, -pu + (ry === 0 ? -0.6 : 0.6), ry);
          }
        }
      }
      u += 28 + rnd() * 4;
    }
  }
  // Der Weihnachtsmarkt (Abschnitt 9e) und seine Lichterketten: Am Bordstein bleibt frei, was auch die Laternen freilassen,
  // Einfahrt des Ladeparks und Ufer, dazu die Querstraßen; und auch ihm gelten die Regeln der Abschnitte 6 bis 9 (Brunnen,
  // Fluss, Stele, Masten) und der Platz von Walte
  const marktStrasse = () => ({ u0: Math.min(sq.u0, isl?.u0 ?? sq.u0), u1: Math.max(sq.u1, isl?.u1 ?? sq.u1), len, leer: [...keep, ...(bahn ? [bahn] : []), ...gaps.map((g) => ({ side: g.side, u0: g.u, u1: g.u + g.breit }))] });
  const nachRegeln = (it, info) => !fountains.some((f) => sightBlockers({ items: [it] }, f).length) &&
    !(river && inRiver(it, RIVER_CLEAR)) && !(opts.charge?.stele && steleBlockers({ items: [it] }, opts.charge.stele, info).length) &&
    !(opts.poles || []).some((cm) => poleBlockers({ items: [it] }, cm, info).length) &&
    !touches(aabb(it.fp), [walteAt[0] - 0.6, walteAt[0] + 0.6, walteAt[2] - 0.6, walteAt[2] + 0.6]);
  // Großstadt: die Allee am Bordstein (grossstadt-plan.js); was davon einen Brunnen verdeckte, räumt Abschnitt 6. Wo im Advent
  // ein Weihnachtsmarkt steht, bleiben die Stellen für seine Lichterketten das ganze Jahr ohne Baum
  let ketten;
  if (stadt?.mitAllee && opts.marktBucht) {
    const { u0, u1, leer } = marktStrasse();
    const [hw, hd] = KETTE.mast.map((m) => m / 2);
    ketten = kettenStellen({
      strasse: { u0: glatt(u0), u1: glatt(u1), len: glatt(len), leer: leer.map((q) => ({ u0: glatt(q.u0), u1: glatt(q.u1) })) }, bucht: glatt(opts.marktBucht),
      sx, touches, stoert: kettenImWeg(plan.items, { infoOf, aabb, touches, top, sx, len }),
      frei: (u) => [1, -1].every((side) => nachRegeln({ name: lamp, fp: { cx: sx(side, KETTE.d), cz: -u, hw, hd, ang: 0, h: 6.4 } }, infoOf)),
    });
    yield;
  }
  if (stadt) yield* inHuelle(stumm, stadt.allee({
    items: plan.items, aabb, views, gaps, top, ketten,
    leer: (side, u) => [...plan.squares, ...keep].some((q) => q.side === side && u > q.u0 - 1 && u < q.u1 + 1),
  }));
  // Kleinkram, der in einer Türstufe, Treppe, einem Erker oder einer Auslage stünde, rückt zur Seite (vorbauRaeumen)
  // (in der Großstadt nicht in die Einmündung einer Querstraße)
  const muendung = (b) => !!stadt && gaps.some((g) => b[0] + b[1] > STREET.curbL + STREET.curbR === g.side > 0 && -b[2] > g.u && -b[3] < g.u + g.breit);
  if (opts.vorbau !== false) yield* vorbauRaeumen(plan, infoOf, muendung);
  // SkylineTV-LIVE-Stadt: Straßenschilder mit den Namen der Zuschauer (modellstadt.js strassenNamen) an jeder Querstraße
  // und an der Ecke jedes Brunnenplatzes, die Tafel quer über den Gehweg: Man liest sie beim Heranfahren. Sie stehen mit
  // der Hochbahn in plan.modell.bauten (city.js setzt sie in die Ortsstücke); in plan.texts nur für Navi und Prüfstände
  if (modell) {
    const orte = schilderPlaetze(gaps, plan.squares, len);
    const names = strassenNamen(orte.length);
    plan.modell.strassen = names;
    plan.modell.bauten = [...modellBauten(len), ...beigaben];
    orte.forEach(({ side, u }, i) => {
      const at = { x: sx(side, SCHILD.d), y: top, z: -u, ry: toRoad(side) };
      plan.modell.bauten.push({ name: 'msSchild', ...at, strasse: i });
      plan.texts.push({ name: 'streetSign', ...at, text: names[i], gebaut: true });
    });
    // sie ragen über den Gehweg: davor und dahinter steht kein Straßenbaum, dessen Krone sie verdeckt
    keinBaumVor(orte, 9, 2.2, infoOf);
  }
  // Ortsschild und Ortsende mit dem Namen, den auch das Navi zeigt (opts.signName vom Straßenbau, sonst gekürzt: bis zur
  // ersten Klammer, zum ersten Komma oder Gedankenstrich, höchstens 24 Zeichen)
  const sign = opts.signName ?? signName(plan.place.name);
  plan.signName = sign;
  if (opts.signs !== false) {
    plan.texts.push({ name: 'townSign', x: sx(1, 0.9), y: top, z: -8, ry: 0, text: sign });
    plan.texts.push({ name: 'townExit', x: sx(1, 0.9), y: top, z: -(len - 8), ry: 0, text: sign, next: opts.nextName ?? '' });
  }
  yield;
  add('bollards3', sx(1, 1.0), top, -poller.u, Math.PI / 2);
  // Laternen der Brücke: je Seite in gleichem Abstand von Ufer zu Ufer, am Bordstein wie im übrigen Ort
  if (river) {
    for (const side of [1, -1]) {
      const x = sx(side, 0.45);
      const [u0, u1] = riverSpan(river, x, x);
      const n = Math.round((u1 - u0) / 30);
      for (let i = 0; i <= n; i++) add(lamp, x, top, -(u0 + ((u1 - u0) * i) / n), side > 0 ? -Math.PI / 2 : Math.PI / 2, { river: true });
    }
    // Uferwege (river.js pflastert sie): an beiden Ufern links und rechts der Straße eine Reihe Bäume längs des Flusses
    // und Bänke mit Blick aufs Wasser. lx: Abstand seitlich von der Straßenmitte (die Straße kreuzt das Ufer schräg)
    // (wo ein Wahrzeichen am Ufer steht, bleiben sie weg: taken)
    const hw = (STREET.curbR - STREET.curbL) / 2 + STREET.pave;
    const bank = (lx, sg, d) => {
      const abstand = sg * (river.half + d);
      const X = (lx + abstand * river.sin) / river.cos;
      return taken.some((t) => (t.sg === 0 || t.sg === sg) && X > t.X0 && X < t.X1) ? null : riverAt(river, X, abstand);
    };
    for (const sg of [-1, 1]) {
      for (const dir of [-1, 1]) {
        yield;
        for (let k = 0; k < RIVERSIDE.trees; k++) {
          const at = bank(dir * (hw + 7 + k * RIVERSIDE.step), sg, river.bank - 2.6);
          if (at) add(tree(pick(rnd, ['streetTree', 'streetTree2'])), at[0], RIVERSIDE.y, -at[1], rnd() * 6.28);
        }
        for (let k = 0; k < RIVERSIDE.benches; k++) {
          const at = bank(dir * (hw + 7 + (k * 2 + 0.5) * RIVERSIDE.step), sg, 3.1);
          if (at) add('bench', at[0], RIVERSIDE.y, -at[1], river.ang + (sg < 0 ? Math.PI : 0));
        }
      }
    }
  }

  // --- 5a. Die Ufer von Main, Rhein und Elbe: an beiden eine Front aus Häusern links und rechts der Brücke (ufer-plan.js)
  if (stadt && river && opts.tiefe !== false) {
    const hw = (STREET.curbR - STREET.curbL) / 2 + STREET.pave;
    const hoehe = (it) => (it.fp ? it.fp.h : 0);
    yield* inHuelle(stumm, planUfer({
      river, key: place.key, hw, infoOf, rng, touches, kasten: (it) => aabb(it.fp), setze: add, baum: (r) => tree(pick(r, ['streetTree', 'streetTree2'])),
      weg: () => plan.items.pop(), ab: hw + 7 + RIVERSIDE.trees * RIVERSIDE.step, riverside: plan.riverside,
      steht: plan.items.filter((it) => hoehe(it) > 2 && !it.river).map((it) => aabb(it.fp)),
      zeile: plan.items.filter((it) => HOUSE_KINDS.has(infoOf(it.name).kind) && !it.river).map((it) => aabb(it.fp)).filter((b) => Math.min(Math.abs(b[0] - sx(1, lineD)), Math.abs(b[1] - sx(-1, lineD))) < 4),
      frei: (it, b) => !imBlick(it.x > STREET.curbL ? 1 : -1, b) && !skyBoxes.some((q) => touches(q, b)) &&
        !plan.squares.some((q) => touches(aabbOf(q.side, q.d0, q.d1, q.u0, q.u1), b)),
    }));
  }

  // Erst jetzt die zurückgesetzte Zeile am Platz öffnen. Die Würfe für die Häuser, die anschließenden
  // Zeilen, die Bänke und das Leben auf dem Platz bleiben gleich. Die Sichtlücke hält auch die hinteren
  // Reihen, Gassen und Höfe aus dem Wasser bzw. dem Garten (platzseite.js).
  if (isl && OFFEN.has(place.key)) {
    const x = isl.kerb(isl.u) - lineD;
    plan.platzseite = { key: place.key, x, u: isl.u, halb: (isl.u1 - isl.u0) / 2 };
    plan.items = plan.items.filter((it) => Math.abs(it.x - x) > 0.01 || Math.abs(-it.z - isl.u) > plan.platzseite.halb || !HOUSE_KINDS.has(infoOf(it.name).kind));
    views.push({ side: -1, u0: isl.u0, u1: isl.u1 });
    yield;
  }

  // --- 5b. Stadttiefe (Stylized 3D, Paket B9b): zweite und stellenweise dritte Häuserreihe, Lücken hinter Parks und
  // Plätzen geschlossen, Querstraßen-Stummel, Höfe und Gärten (planTiefe unten)
  // (stumm, city.js: Bausteine, die erst die Stadttiefe braucht, ziehen beim Bau nicht aus der Zufallsfolge des Spiels)
  if (opts.tiefe !== false) yield* inHuelle(stumm, planTiefe());
  // (der Rest des Plans fragt die Angaben aller Stücke ab, auch der hinteren Reihen: Abrufe, die es ohne die Stadttiefe
  // nicht gäbe, holen keine Würfe nach)
  const still = opts.tiefe !== false && opts.stumm ? (n) => opts.stumm(() => infoOf(n), true) : infoOf;
  // (je Name nur einmal geholt: Die Parklücke am Platz fragte für jede Stelle, an der ein Auto stehen könnte, nach allen
  // Stücken des Orts)
  const geholt = new Map();
  const infoRest = (n) => geholt.get(n) ?? geholt.set(n, still(n)).get(n);

  yield;

  // --- 6. Sichtlinien zum Brunnen freiräumen (Regel, nicht Zufall), und im Becken steht nichts --------------------
  plan.fountains = fountains;
  const boxes = plan.items.filter((it) => it.fountain !== undefined).map((it) => aabb(it.fp));
  plan.items = plan.items.filter((it) => it.fountain !== undefined || it.fp.h <= STREET.top + 0.01 || boxes.every((b) => !touches(b, aabb(it.fp))));
  for (const f of fountains) {
    yield;
    const drop = new Set(sightBlockers(plan, f));
    if (drop.size) plan.items = plan.items.filter((_, i) => !drop.has(i));
  }
  // --- 7. Die Stele der Ladesäule (opts.charge.stele): ihr Platz im Streifen und die Sichtlinien bis 150 m davor
  // bleiben frei (Regel, nicht Zufall: vor der Einfahrt wächst kein Baum, und die Straßenbahn hält woanders)
  const st = opts.charge && opts.charge.stele;
  yield;
  if (st) {
    const drop = new Set(steleBlockers(plan, st, infoRest));
    if (drop.size) plan.items = plan.items.filter((_, i) => !drop.has(i));
  }
  yield;
  // --- 8. Masten im Streifen (opts.poles = [{ u, x, tafel }]: Blitzer, xxl/blitzer.js, und die Tafeln im Ort,
  // xxl/signplan.js): auf ihrem Platz steht nichts anderes (Regel, nicht Zufall: der Plan bleibt sonst derselbe)
  for (const cm of opts.poles || []) {
    const drop = new Set(poleBlockers(plan, cm, infoRest));
    if (drop.size) plan.items = plan.items.filter((_, i) => !drop.has(i));
  }
  yield;
  // --- 8b. Die Schwebebahn: Ihre Beine stehen am Rand des Gehwegs zwischen Laternen und Wagen, sie selbst hängt über der
  // Straße und belegt keinen Grundriss (plan.ueber). Im Weg stehen nur Kronen und Kleinkram, parkende Wagen rücken
  if (bahn) {
    const x = (STREET.curbL + STREET.curbR) / 2;
    const dinge = plan.items.filter((it) => -it.z > bahn.u0 - 14 && -it.z < bahn.u1 + 14 && it.fp.h > top + 0.01 && it.x > STREET.curbL - STREET.strip - 2 && it.x < STREET.curbR + STREET.strip + 2 && !HOUSE_KINDS.has(infoRest(it.name).kind)).map((it) => {
      const { kind } = infoRest(it.name);
      return { it, box: aabb(kind === 'tree' ? it.fp : (it.fp.thin ?? it.fp)), stamm: it.fp.thin && aabb(it.fp.thin), art: kind === 'tree' ? 'baum' : it.name.startsWith('car') ? 'wagen' : THIN.has(kind) ? 'fest' : 'klein' };
    });
    for (const cm of opts.poles || []) dinge.push({ it: cm, box: [cm.x - 0.6, cm.x + 0.6, -cm.u - 0.7, -cm.u + 0.7], art: 'fest' });
    // Die Sichtlinien aus 6. und 7. sind schon frei: Ein Wagen rückt nicht wieder hinein (im Probeplan steht nur er)
    const passt = (it, z) => {
      const neu = { ...it, z };
      const probe = { items: [{ ...neu, fp: footprint(neu, infoRest(it.name)) }] };
      return fountains.every((f) => !sightBlockers(probe, f).length) && !(st && steleBlockers(probe, st, infoRest).length);
    };
    const { u, boegen, weg, rueckt } = planSchwebebahn({ ab: bahn.ab, x, dinge, sperren: (plan.tiefe?.quer ?? []).map((q) => ({ u0: q.u - QUERSTRASSE, u1: q.u + QUERSTRASSE })), passt });
    plan.items = plan.items.filter((it) => !weg.has(it));
    for (const [it, z] of rueckt) {
      it.z = z;
      it.fp = footprint(it, infoRest(it.name));
    }
    for (const v of boegen) for (const s of [-1, 1]) add('schwebeFuss', x + s * SCHWEBEBAHN.bein, top, -v, 0);
    plan.ueber = [{ name: bahn.name, x, y: 0, z: -u, ry: 0 }];
    plan.landmarks.push({ name: bahn.name, slot: 'strasse', placed: true, u });
    yield;
  }
  // --- 9. Im Fluss steht nichts (Regel, nicht Zufall): was mit seinem Grundriss ins Wasser oder auf die Uferkante
  // ragte, entfällt – bis auf das, was zum Fluss gehört (river: Laternen der Brücke) und die Wahrzeichen (die setzt der
  // Plan mit Abstand, tools/fluesse-test.mjs prüft es)
  if (river) plan.items = plan.items.filter((it) => it.river || infoRest(it.name).kind === 'landmark' || !inRiver(it, RIVER_CLEAR));
  // --- 9b. Bäume und Höfe der Stadttiefe in den Häusern, die nun bleiben (planTiefe, Audit 8, Befund BK-2)
  yield;
  if (tiefeAufraeumen) plan.items = yield* tiefeAufraeumen(plan.items);
  // --- 9c. Keine Krone in einem Haus (Regel, nicht Zufall; Michael am 17.12.2026: „Die neuen Bäume clippen sich in
  // die Gebäude rein“): gemessen an der echten Form, auch an Vordach, Markise, Erker und Balkon (kronenFrei unten)
  // (stumm: die Form liest gebaute Fassungen und holt keine Würfe nach, die Zufallsfolge des Spiels bleibt dieselbe)
  if (opts.formOf) plan.items = yield* kronenFrei(plan.items, infoRest, opts.stumm ? (n) => opts.stumm(() => opts.formOf(n), true) : opts.formOf);
  // --- 9c2. Eine Baumscheibe liegt im Pflaster. Steht der Stamm auf Rasen oder ohne Belag hinter dem Gehweg, wächst er aus dem Gras
  if (opts.wiese !== false && opts.has) {
    const boden = plan.items.filter((it) => infoRest(it.name).kind === 'ground').map((it) => ({ gras: it.name.startsWith('lawn'), b: aabb(it.fp) }));
    for (const it of plan.items) {
      if (infoRest(it.name).kind !== 'tree' || it.name.endsWith('Wiese') || !opts.has(it.name + 'Wiese')) continue;
      // (die Platzmitte liegt genau auf der Kante zweier Platten)
      const da = boden.filter(({ b }) => it.x > b[0] - 0.01 && it.x < b[1] + 0.01 && it.z > b[2] - 0.01 && it.z < b[3] + 0.01);
      const hinten = it.x > STREET.curbR + STREET.pave || it.x < STREET.curbL - STREET.pave;
      if (da.length ? da.every((q) => q.gras) : hinten && !it.river) it.name += 'Wiese';
    }
    yield;
  }
  // --- 9d. Die Wegweiser der SkylineTV-LIVE-Stadt: zuletzt, dort wo auf dem Gehweg noch Platz ist und keiner einen Brunnen
  // verdeckt; jeder zeigt schräg über die Straße zum nächsten (fällt einer aus, geht es erst drüben weiter)
  if (modell) {
    const orte = [];
    for (const [side, u0] of WEGWEISER.plaetze) {
      yield;
      if (orte.at(-1)?.side === side) continue;
      const x = sx(side, WEGWEISER.d);
      // (nur was in den Bereich ragt, in dem gesucht wird)
      const nah = plan.items.filter((o) => Math.abs(o.fp.cz + u0) < WEGWEISER.suche + 2 + Math.hypot(o.fp.hw, o.fp.hd));
      const u = wegweiserPlatz(u0, (v) => {
        // (in Augenhöhe steht nur der Pfosten im Weg, die Tafel hängt darüber, wie der Arm einer Laterne)
        const tafel = { cx: x, cz: -v, hw: 1.4, hd: 0.5, ang: 0, h: 3, thin: { cx: x, cz: -v, hw: 0.25, hd: 0.25, ang: 0 } };
        return !nah.some((o) => o.fp.h > STREET.top + 0.3 && infoRest(o.name).kind !== 'tree' && touches(aabb(o.fp), aabb(tafel))) &&
          !plan.texts.some((t) => t.name === 'streetSign' && Math.abs(t.x - x) < 3 && Math.abs(-t.z - v) < 4) &&
          ![...(opts.poles || []).map((q) => [q.x, -q.u]), [walteAt[0], walteAt[2]]].some(([px, pz]) => Math.hypot(px - x, pz + v) < 2.2) &&
          !fountains.some((f) => sightBlockers({ items: [{ fp: tafel }] }, f).length);
      });
      if (u === undefined) continue;
      add(side > 0 ? 'msWegweiserL' : 'msWegweiserR', x, top, -u, 0);
      orte.push({ side, u });
    }
    yield;
    keinBaumVor(orte, 12, 2.5, infoRest);
  }
  yield;
  // --- 9e. Weihnachtsmarkt (opts.markt, data-weihnachtsmarkt.js) statt der Marktstände. Zuletzt und mit eigenem Zufall: Der
  // übrige Ort bleibt Stück für Stück derselbe
  if (opts.markt) {
    planMarkt(plan, opts.markt, { sq, uc, centre, md, auge: STREET.lane - 0.37, segHitsBox, rnd: rng(hashKey('Weihnachtsmarkt ' + (place.key ?? place.name ?? 'Ort'))), add, sx, toRoad, top, aabb, touches, frei: (it) => nachRegeln(it, infoRest), fans: () => !!fanSpot(plan, FAN_RAUM), infoOf: infoRest, vorbau: stadt ? 1 : 0, strasse: marktStrasse(), ketten });
  }
  yield;
  // Die Einkaufskamera schaut aus dem ersten Stand auf den Platz. Die übrigen
  // Hütten sieht man nur von außen. Ihre Dächer brauchen keinen Platz im Regenfeld.
  const stand = plan.markt?.huetten[0];
  if (stand) {
    const dach = infoRest(stand.name).regendach;
    if (dach) plan.kaufDach = { ...dach, h: top + dach.h };
  }
  // (die Ampel kann den Sichtlinien zum Brunnen weichen: dann gibt es auch keine Ampel im Plan)
  if (plan.ampel && !plan.items.some((it) => it.name === 'countdownAmpel')) delete plan.ampel;
  add('walte', ...walteAt);
  plan.walte = [walteAt.slice(0, 3)];
  if (isl) {
    const fest = plan.items.filter((it) => it.name !== 'walte' && !/^(pavement|plaza|lawn)/.test(it.name) && it.fp.h > 0.1).map((it) => aabb(it.fp.thin ?? it.fp));
    for (const du of WALTE_PLATZ) {
      const [x, z] = [isl.kerb(main.f.u + du) - 0.7, -(main.f.u + du)];
      if (!fest.some((b) => touches(b, [x - 0.4, x + 0.4, z - 0.4, z + 0.4]))) plan.walte.push([x, top, z]);
    }
  }
  // Vor dem Platz rechts zum ankommenden Wagen gedreht. Erst nach den Ständen einsetzen,
  // aber vor den Laufwegen. Die freie Stelle liegt zwischen Ampel und erster Platzlaterne.
  if (isl && opts.andenken && opts.andenken !== 'benchSofa') {
    andenken = add(opts.andenken, sx(1, 1.11), top, -fundU, -0.23);
    yield;
  }
  yield* planWalkers(plan, infoRest, wet, hashKey('Gehende ' + (place.key ?? place.name ?? 'Ort')));
  // was das Leben auf den Gehwegen noch wissen muss (stadtleben.js): die linke Bordsteinkante, wo keiner geht (Ladepark, Ufer,
  // Szenen der SkylineTV-LIVE-Stadt), wo Masten und der Kaugummiautomat stehen, und die Mitte des Platzes
  plan.gehweg = {
    kante: isl ? isl.kerb : null, masten: opts.poles ?? [], mitte: { x: sx(1, md), u: uc },
    sperren: [...keep, ...szenen.filter((q) => q.frei)].map(({ side, u0, u1 }) => ({ side, u0, u1 })),
  };
  yield;
  // (am Weihnachtsmarkt nicht: Der hat seinen eigenen Schmuck. Ein Laden an der Parklücke stört ihn nicht)
  if (opts.weihnachten && !modell && !weihnachtsmarkt) {
    for (const name of ['xmasTree', 'adventsStern', 'xmasBogen', 'xmasLichtmast']) {
      stumm(() => infoOf(name));
      yield;
    }
    planSchmuck(plan, {
      add, infoOf: infoRest, frei: (it) => nachRegeln(it, infoRest), abstand: abstandGrundriss, footprint,
      strasse: marktStrasse(), sx, top, aabb, touches,
    });
    yield;
  }
  // Der Rand des Brunnenplatzes und der Lücken vor einem Wahrzeichen (platzrand.js): zuletzt, eigener Zufall. Der übrige Plan bleibt,
  // wie er ist. Bäume und Zäune stehen erst hinter der Sichtlinie (views), davor nur Niedriges.
  if (opts.vorn && !modell && opts.tiefe !== false && opts.has) {
    const zonen = views.filter((v) => v.blick).map((v) => ({ side: v.side, u0: v.u0, u1: v.u1, tief: v.tief })).filter((v) => v.tief < lineD + 60);
    zonen.unshift({ side: 1, u0: greenU0, u1: sq.u0, tief: sq.d1 + 4, platz: sq.d1, stadt: !!stadt });
    // Der Blick über den Ladepark (Titelbild) bleibt so weit offen, wie ladeviertel.js ihn lässt: Dort nichts Hohes mehr
    const hof = plan.charge?.park;
    const imHof = (b) => hof && b[1] > hof[1] && b[0] < hof[1] + 60 && b[3] > hof[2] - 40 && b[2] < hof[3] + 5;
    const titelbild = hof && hofblick(plan.charge);
    const pf = opts.platzFrei; // was xxl/towns.js später selbst dorthin stellt
    const pylon = pf && [pf.x - pf.hw, pf.x + pf.hw, -pf.u - pf.hd, -pf.u + pf.hd];
    yield* inHuelle(stumm, planPlatzrand(plan, {
      ort: place.key ?? place.name ?? 'Ort', size, zonen, vorn: opts.vorn, note: prof.note, trees, add, infoOf: infoRest, has: opts.has, sx, toRoad, lineD, top, aabb, touches, imTitelbild: (b) => imHof(b) && titelbild(b) !== 0,
      frei: (it, b, hoch) => nachRegeln(it, infoRest) && !(river && riverHits(river, b[0], b[1], -b[3], -b[2], river.bank + 1)) &&
        !(pylon && touches(pylon, b)) && !(hoch && (imHof(b) || imBlick(it.x > STREET.curbL ? 1 : -1, b))) && !keep.some((q) => touches(aabbOf(q.side, 0, lineD + 60, q.u0, q.u1), b)) && -b[3] > 14 && -b[2] < len - 14,
    }));
  }
  // An einem offenen Platz sieht man die Giebel der nächsten hinteren Häuserreihen.
  // Nur diese bekommen Seitenfenster, bei unverändertem Grundriss und Farbton.
  if (plan.platzseite && opts.has) {
    const { x, u, halb } = plan.platzseite;
    for (const it of plan.items) {
      if (!it.tiefe || it.x >= x) continue;
      // Hinter der ersten Reihe wird der sichtbare Streifen breiter. Bis zu einem
      // Blickwinkel von 45 Grad zählt die Entfernung zur hinteren Kante des Hauses.
      const blick = Math.max(13, x - it.x + 2 * it.fp.hd);
      if (Math.abs(it.z + u) - it.fp.hw >= halb + blick || !opts.has(it.name + '-ufer')) continue;
      it.name += '-ufer';
      stumm(() => infoOf(it.name));
      yield;
    }
  }
  // Durch die Lücke vor dem Wahrzeichen ist auch die nächste Häuserreihe zu sehen.
  // Nur die zur Straße gewandten Großstadthäuser an dieser Öffnung erhalten die Uferform.
  const luecken = views.filter((v) => v.blick && v.side === -1);
  if (opts.has && luecken.length) for (const it of plan.items) {
    if (!it.tiefe || it.ry !== toRoad(-1) || !opts.has(it.name + '-ufer') || infoRest(it.name).kind !== 'city') continue;
    if (!luecken.some(v => it.x > STREET.curbL - v.tief - 2 * it.fp.hd && -it.z + it.fp.hw > v.u0 && -it.z - it.fp.hw < v.u1 + 12)) continue;
    it.name += '-ufer';
    stumm(() => infoOf(it.name));
    yield;
  }
  faerbeKulisse?.();
  // An jeder Brunneninsel sieht man auch den linken Giebel hinter dem Brunnen.
  if (opts.has) {
    const stirnwand = (seite, kante, richtung, ende, frei = Infinity, erwartet = null) => {
      let erstes;
      let nah = Infinity;
      for (const it of plan.items) {
        if (it.tiefe || it.x !== sx(seite, lineD) || it.ry !== toRoad(seite)) continue;
        const abstand = richtung * (-it.z - kante);
        if (abstand <= 0 || abstand >= nah || !HOUSE_KINDS.has(infoRest(it.name).kind)) continue;
        erstes = it;
        nah = abstand;
      }
      if (!erstes || (erwartet && erstes.name !== erwartet) || !opts.has(erstes.name + ende)) return;
      // An der Brunneninsel endet die freie Sicht erst am ersten Haus, auch wenn zwischen Insel und
      // Haus eine Querstraße oder ein breiter Platz liegt (z. B. in Erfurt).
      if (nah - infoRest(erstes.name).w / 2 >= frei) return;
      erstes.name += ende;
      stumm(() => infoOf(erstes.name));
      return true;
    };
    // Beim Zurückblicken ist die andere Seite des Platzes zu sehen. Vor dem Ladepark
    // bleiben drei Meter bis zur Einfahrt. Nur das jeweils letzte Haus der Zeile öffnet sich.
    const hof = LADENHOEFE[place.key];
    if (hof && plan.charge) {
      if (hof.platz && isl && stirnwand(1, greenU0, -1, '-hof', 0.1, hof.platz)) yield;
      const laden = opts.charge.stop ? hof.park : hof.start;
      if (laden && stirnwand(1, -plan.charge.park[3], -1, '-hof', 3.1, laden)) yield;
    }
    // Siegen: An der schiefergedeckten Fahrschule hinter dem kleinen Platz steht
    // das Spalier im Sommer und Winter zwischen denselben Fenstern.
    if (place.key === 'Siegen' && isl) for (const q of plan.squares) {
      if (q.kind === 'extra' && q.side === -1 && stirnwand(-1, q.u1, 1, '-kai', 0.1, 'shopDriving@schiefer')) yield;
    }
    if (stirnwand(1, sq.u1, 1, '-platz', 14)) yield;
    if (isl && stirnwand(-1, isl.u1, 1, '-kai')) yield;
    // Auch vor dem Wahrzeichen selbst kann eine Querstraße liegen (Hannover, Neues Rathaus).
    // Das Haus vor der Gasse ist nur manchmal ein Eckhaus. Sonst hat es eine kahle Brandwand.
    if (stadt) for (const g of gaps) {
      if (!g.stummel) continue;
      if (stirnwand(g.side, g.u, -1, g.side === -1 ? '-platz' : '-kai', 1)) yield;
      if (stirnwand(g.side, g.u + g.breit, 1, g.side === -1 ? '-kai' : '-platz', 1)) yield;
    }
    for (const v of luecken) {
      // Durch die Lücke sieht man beide Giebel, beim Ankommen und beim Zurückschauen.
      if (stirnwand(-1, v.u0, -1, '-platz', 14)) yield;
      if (stirnwand(-1, v.u1, 1, '-kai', 14)) yield;
      // Ende der niedrigen Altstadt nach der Sichtlücke, z. B. das erste Bürohaus in Hannover.
      if (size !== 'gross') continue;
      const reihe = plan.items.filter((it) => !it.tiefe && it.x === sx(-1, lineD) && it.ry === toRoad(-1) &&
        -it.z > v.u1 && -it.z < v.u1 + 60 && HOUSE_KINDS.has(infoRest(it.name).kind)).sort((a, b) => b.z - a.z);
      for (let i = 1; i < reihe.length; i++) {
        const it = reihe[i], davor = reihe[i - 1];
        if (!opts.has(it.name + '-stufe') || infoRest(davor.name).h > 18) continue;
        if (davor.z - it.z > davor.fp.hw + it.fp.hw + 2) continue;
        it.name += '-stufe';
        stumm(() => infoOf(it.name));
        yield;
        break;
      }
    }
    // Aus BrunnenTV und beim Zurückblicken auch die andere Stirnwand, etwa an den Buchhandlungen
    // in Karlsruhe und Weimar. Erst nach den Sichtlücken: Hat das Haus dort schon Fenster links,
    // bekommt es die beidseitige Form -kai-platz (Düsseldorf und Innsbruck).
    if (isl && stirnwand(-1, isl.u0, -1, '-platz')) yield;
    // Beim Zurückblicken aus der Vorstadt sieht man die beiden letzten Hauswände
    // der Großstadt in voller Höhe. Nur an der offenen Seite die Fenster fortsetzen.
    if (stadt) for (const side of [-1, 1]) {
      if (stirnwand(side, len, -1, side === -1 ? '-platz' : '-kai')) yield;
    }
  }
  // Erst nach dem Freiräumen die Berliner Bank austauschen. Der Chat setzt das gebaute Stück voraus.
  if (andenken && plan.items.includes(andenken)) {
    andenken.name = opts.andenken;
    plan.andenken = andenken.name;
  }
  // Erst nach der Platzplanung einräumen, damit Laden, Parklücke und Nachbarhäuser bleiben.
  if (opts.aussencafe === false) {
    const i = plan.items.findIndex((it) => it.name === 'cafeSet');
    if (i >= 0) plan.terrasse = { i, tisch: plan.items.splice(i, 1)[0] };
  }
  plan.layout = townLayout(plan, infoRest);
  return plan;
}

/**
 * Bäume, deren Krone in ein Haus ragt (Fassade, Vordach des Kinos, Markise, Erker, Balkon): erst um die eigene Achse
 * gedreht (die Polster sitzen versetzt, eine andere Seite passt oft), sonst fällt der Baum weg. Gemessen werden die
 * äußersten Punkte der Krone, 0,1 m eingezogen (ein Streifen der Spitze zählt nicht), gegen die belegten Zellen der
 * Häuser (city.js formOf). Ein Baum der Stadttiefe zählt gegen alle Häuser, die übrigen nur gegen die Häuser an der
 * Straße: So bleibt der Plan ohne die Stadttiefe Stück für Stück derselbe (tools/stadttiefe-test.mjs).
 */
function* kronenFrei(items, infoOf, formOf) {
  const haeuser = items.filter((it) => HOUSE_KINDS.has(infoOf(it.name).kind)).map((it) => ({ it, b: aabb(it.fp) }));
  const weg = new Set();
  for (const it of items) {
    if (infoOf(it.name).kind !== 'tree') continue;
    const nah = haeuser.filter(({ it: h, b }) => (it.tiefe || !h.tiefe) && it.x > b[0] - 4 && it.x < b[1] + 4 && it.z > b[2] - 4 && it.z < b[3] + 4);
    if (!nah.length) continue;
    yield;
    const krone = formOf(it.name).krone;
    const stoesst = (ry) => {
      const c = Math.cos(ry);
      const s = Math.sin(ry);
      for (const [x0, y, z0] of krone) {
        const r = Math.hypot(x0, z0);
        const k = r > 0.1 ? (r - 0.1) / r : 0;
        const x = x0 * k;
        const z = z0 * k;
        const wx = it.x + x * c + z * s;
        const wz = it.z - x * s + z * c;
        for (const { it: h } of nah) {
          const dx = wx - h.x;
          const dz = wz - h.z;
          const hc = Math.cos(h.ry);
          const hs = Math.sin(h.ry);
          if (formOf(h.name).has(dx * hc - dz * hs, it.y + y - h.y, dx * hs + dz * hc)) return true;
        }
      }
      return false;
    };
    if (!stoesst(it.ry)) continue;
    let ok = false;
    for (let i = 1; i < 8 && !ok; i++) {
      if (!stoesst(it.ry + (i * Math.PI) / 4)) {
        it.ry += (i * Math.PI) / 4;
        ok = true;
      }
    }
    if (!ok) weg.add(it);
  }
  return weg.size ? items.filter((it) => !weg.has(it)) : items;
}

// SkylineTV-LIVE-Stadt: Querstraßen schon nach 40–90 m (sonst 110–160 m), denn jede trägt den Namen eines Zuschauers
const MODELL_QUER = 40;
// … und am Rand des Gehwegs liegen Papphaufen zwischen dem übrigen Kleinkram
const MODELL_KLEIN = ['papphaufen', 'bin', 'bench', 'papphaufen', 'postBox', 'flowerTub', 'papphaufen', 'hydrant', 'bikeStand', 'adColumn'];

// Was die Farben des Orts trägt (Häuser; Hochhäuser, Wahrzeichen und Glastürme behalten ihre), Reet bleibt Reet
const PAINTED = new Set(['village', 'shop', 'town']);
const THATCH = 0xb2915e;

// so weit hinter der Wasserkante eines Flusses steht nichts (dort liegt seine Uferkante aus Stein)
const RIVER_CLEAR = 1;
// Uferweg eines Flusses: Bäume je Reihe, ihr Abstand, Bänke je Reihe, Höhe des Pflasters (river.js RIVER_KIT.pave)
const RIVERSIDE = { trees: 9, step: 16, benches: 4, y: 0.03 };
// Wahrzeichen am Fluss. sink: so tief liegt das Wasser einer Brücke unter dem des Flusses · bridge: Abstand ihres
// Flussstücks vom Gehweg der Straßenbrücke · court: so weit reicht das Pflaster des Vorplatzes über ihr Ufer hinaus,
// wo es hinter dem Uferweg hervorkäme · beside: Abstand von Hafenkai und Containerbrücken zum Gehweg · quay: Tiefe
// des Kais der Containerbrücken (wie der des Hafens: die Schienen liegen 6 und 36 m hinter der Wasserkante) · cranes:
// so viele Containerbrücken, gap Meter Luft dazwischen (so viel, dass sich auch ihre achsparallelen Hüllen nicht
// berühren: sie stehen um den Winkel des Flusses gedreht)
const RIVER_MARK = { sink: 0.09, bridge: 12, court: 1, beside: 6, quay: 58, cranes: 2, gap: 18 };
// Containerbrücke ohne Fluss: end Meter vor dem Ortsende (hinter dem Ladepark), ihre landseitige Schiene rail Meter
// hinter der Häuserflucht (so reicht ihr Heck genau über Fahrbahn und Gehwege), davor view Meter ohne Haus und Baum
const OPEN_MARK = { end: 20, rail: 5, view: 40 };

const r1 = (v) => Math.round(v * 100) / 100;
const HOUSE_KINDS = new Set(['village', 'shop', 'town', 'city', 'region']);
// Kleinkram an der Hauswand, der in einem Vorbau stünde, rückt so weit die Wand entlang (Meter, in dieser Folge)
const VOR_RUECK = Array.from({ length: 16 }, (_, i) => (i % 2 ? -1 : 1) * 0.5 * (1 + (i >> 1)));
// … oder so weit vom Haus weg (Meter), doch nie weiter als VOR_GEHWEG vor die Wand (der Gehweg ist 2,8 m breit)
const VOR_VOR = Array.from({ length: 10 }, (_, i) => 0.2 * (i + 1));
const VOR_GEHWEG = STREET.pave - STREET.strip - 0.2;
/**
 * Wie weit ragt der Vorbau eines Hauses (info.vor, citycore.js Bau.vorbau) zwischen x = a und b (Hausmaß) vor die Wand,
 * für etwas, das bis zur Höhe top (über dem Hausfuß) reicht?
 */
export function vorTiefe(vor, a, b, top) {
  if (!vor) return 0;
  const z = top <= vor.h ? vor.z : vor.hoch;
  let t = 0;
  const k1 = Math.min(z.length - 1, Math.floor((b - vor.x0) / vor.step));
  for (let k = Math.max(0, Math.floor((a - vor.x0) / vor.step)); k <= k1; k++) t = Math.max(t, z[k]);
  return t;
}

/**
 * Kleinkram vor Häusern (Hydrant-Clipping 17.12.2026: ein Hydrant stand halb in einer Türstufe): Was in dem steht, was
 * ein Haus vor seiner Wand am Boden hat (info.vor: Stufe, Treppe, Erker, Auslage, Lampe; Markise und Vordach für
 * Litfaßsäule und Telefonzelle), rückt die Hauswand entlang (VOR_RUECK), bis es frei steht und an nichts anderes stößt,
 * sonst entfällt es. Ebenso eine Litfaßsäule vor dem Ladenschild einer Großstadt (vorSchild). Kein Wurf: Der übrige Plan
 * bleibt, wie er war.
 */
/**
 * Die Häuser (aus haeuser), die vorbauHaus für irgendein Stück innerhalb der Hülle it.fp ansehen kann: deren Wand
 * höchstens 6 m davor liegt und die nicht weiter weg sind als 25 m (plus weit: so weit reicht die Hülle von ihrer
 * Mitte aus über die Stücke hinaus). Für vorbauHaus dasselbe Ergebnis wie mit allen Häusern.
 */
export function vorbauNah(haeuser, it, weit = 0) {
  const [X0, X1, Z0, Z1] = aabb(it.fp);
  return haeuser.filter((h) => {
    if (Math.abs(h.z - it.z) > 25 + weit || Math.abs(h.x - it.x) > 25 + weit) return false;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const zs = [X0, X1].flatMap((X) => [Z0, Z1].map((Z) => (X - h.x) * s + (Z - h.z) * c));
    return Math.max(...zs) >= 0 && Math.min(...zs) <= 6;
  });
}
/** Das Haus (aus haeuser), in dessen Vorbau it mit seinem Grundriss it.fp steht, oder null. */
export function vorbauHaus(haeuser, infoOf, it) {
  const [X0, X1, Z0, Z1] = aabb(it.fp);
  for (const h of haeuser) {
    if (Math.abs(h.z - it.z) > 25 || Math.abs(h.x - it.x) > 25) continue;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const xs = [];
    const zs = [];
    for (const X of [X0, X1]) for (const Z of [Z0, Z1]) {
      xs.push((X - h.x) * c - (Z - h.z) * s);
      zs.push((X - h.x) * s + (Z - h.z) * c);
    }
    const z0 = Math.min(...zs);
    if (Math.max(...zs) < 0 || z0 > 6) continue;
    if (vorTiefe(infoOf(h.name).vor, Math.min(...xs) + 0.02, Math.max(...xs) - 0.02, it.y - h.y + it.fp.h) > z0 + 0.02) return h;
  }
  return null;
}
function* vorbauRaeumen(plan, infoOf, muendung) {
  const haeuser = plan.items.filter((it) => infoOf(it.name).vor);
  const fest = plan.items.filter((it) => !/^(pavement|plaza|lawn)/.test(it.name) && it.fp && it.fp.h > STREET.top + 0.05);
  const imVorbau = (it) => vorbauHaus(haeuser, infoOf, infoOf(it.name).kind === 'person' ? amBoden(it) : it) ?? vorSchild(haeuser, infoOf, it);
  const weg = new Set();
  for (const it of plan.items) {
    // (und wer dort steht: Passanten, Fans, Polizei – sie standen im Kübel vor dem Hotel und in den Auslagen, Audit 11
    // R3-G1; Gehende regelt planWalkers, Sitzende rücken mit ihrer Bank)
    const fig = infoOf(it.name);
    if (!(VOR_KLEIN.has(it.name) || (fig.kind === 'person' && !fig.sit)) || it.walker) continue;
    yield;
    const h = imVorbau(it);
    if (!h) continue;
    // wer darauf sitzt (Oma auf der Bank an der Brunneninsel, Audit 10 W1: sie blieb in der Luft sitzen, wo die Bank
    // war), rückt mit und entfällt mit ihr: jede Figur, die sitzt (info.sit), genau an der Stelle des Stücks
    const auf = plan.items.filter((o) => o !== it && infoOf(o.name).sit && Math.hypot(o.x - it.x, o.z - it.z) < 0.05);
    const auf0 = auf.map((o) => [o.x, o.z]);
    // entlang der Front des Hauses (sein x im Hausmaß), nicht in etwas anderes
    const info = infoOf(it.name);
    const [x0, z0] = [it.x, it.z];
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const passt = () => {
      it.fp = footprint(it, info);
      auf.forEach((o, i) => {
        o.x = auf0[i][0] + it.x - x0;
        o.z = auf0[i][1] + it.z - z0;
        o.fp = footprint(o, infoOf(o.name));
      });
      return [it, ...auf].every((t) => {
        if (imVorbau(t)) return false;
        const b = aabb(t.fp);
        if (fig.kind !== 'person' && muendung(b)) return false;
        return fest.every((o) => o === it || auf.includes(o) || weg.has(o) || !touches(aabb(o.fp.thin ?? o.fp), b));
      });
    };
    // zuerst die Front entlang; geht das nicht, vom Haus weg vor den Vorbau, solange es auf dem Gehweg bleibt
    // (vorn höchstens VOR_GEHWEG vor der Wand)
    const zMax = (it2) => {
      const [X0, X1, Z0, Z1] = aabb(it2.fp);
      return Math.max(...[X0, X1].flatMap((X) => [Z0, Z1].map((Z) => (X - h.x) * s + (Z - h.z) * c)));
    };
    const laengs = VOR_RUECK.some((du) => ((it.x = x0 + c * du), (it.z = z0 - s * du), passt()));
    const vor = laengs || VOR_VOR.some((dz) => ((it.x = x0 + s * dz), (it.z = z0 + c * dz), passt() && zMax(it) <= VOR_GEHWEG));
    if (!vor) [it, ...auf].forEach((t) => weg.add(t));
  }
  if (weg.size) plan.items = plan.items.filter((it) => !weg.has(it));
}
/**
 * Das Haus der Großstadt, dessen Ladenschild it verdeckt (info.schilder: [von, bis, Unterkante] im Hausmaß), oder null: die
 * Litfaßsäule, höchstens drei Meter vor der Wand. So weit davor steht auch die Kamera des Beweisfotos (main/beweisfoto.js).
 */
function vorSchild(haeuser, infoOf, it) {
  const r = Math.max(it.fp.hw, it.fp.hd);
  return haeuser.find((h) => {
    const { schilder } = infoOf(h.name);
    if (!schilder || Math.abs(h.z - it.z) > 25 || Math.abs(h.x - it.x) > 25) return false;
    const c = Math.cos(h.ry);
    const s = Math.sin(h.ry);
    const x = (it.x - h.x) * c - (it.z - h.z) * s;
    const z = (it.x - h.x) * s + (it.z - h.z) * c;
    return z > 0 && z < 3 && schilder.some(([a, b, y]) => it.y - h.y + it.fp.h > y && x + r > a && x - r < b);
  }) ?? null;
}
// was so verrückt wird: der Kleinkram der Gehwege und Plätze
const VOR_KLEIN = new Set(['bin', 'bench', 'postBox', 'postBoxLand', 'phoneBoxRed', 'hydrant', 'bikeStand', 'flowerTub', 'adColumn', 'phoneBox', 'parkingMeter', 'papphaufen']);

/**
 * Lageplan eines geplanten Orts für das Navi: reine Daten, gerundet auf 1 cm, für denselben Ort immer gleich. Alles im
 * Rahmen des Ortsabschnitts wie plan.items: x seitlich wie im Straßenprofil „stadt“ (rechts +), z = −u (u = Meter ab
 * Ortsbeginn). buildTown baut genau das; tools/citykit-test.mjs prüft es an den gebauten Meshes nach.
 * - streets: [{ id, kind, width, pts: [[x, z], …], lanes: [x eigene Spur, x Gegenspur] }]: die Ortsdurchfahrt zwischen
 *   den Bordsteinen (der Ort hat keine Querstraßen, nur Lücken zwischen den Häusern)
 * - walks: Gehwege [{ side, x0, x1, z0, z1 }] (Bordstein bis Häuserflucht)
 * - squares: Plätze [{ kind ('main' | 'extra' | 'island'), side, x0, x1, z0, z1, fountain }]; 'island': die Fläche, um
 *   die sich die Straße links für die Insel des Zielbrunnens weitet (bis zur zurückgesetzten Häuserflucht)
 * - fountains: [{ id, kind, x, z, r, goal, island (steht auf der Insel mitten in der Straße) }]
 * - name: Name auf Ortsschild und Ortsende (wie im Navi), signs: [{ kind ('townSign' | 'townExit'), x, z, text }]
 * - goal: Zielplatz { x, z (Mitte des Hauptbrunnens: die Stecknadel), kind, square (Index in squares) }
 * - buildings: Häuser und Türme [[x0, x1, z0, z1, h], …]; landmarks: gesetzte Wahrzeichen [{ name, slot, x0, x1, z0, z1, h }]
 */
export function townLayout(plan, infoOf) {
  const box = (fp) => aabb(fp).map(r1);
  const sideX = (side, d0, d1) => (side > 0 ? [STREET.curbR + d0, STREET.curbR + d1] : [STREET.curbL - d1, STREET.curbL - d0]);
  const walks = [1, -1].map((side) => {
    const tiles = plan.items.filter((it) => (it.name === 'pavement' || it.name === 'pavement4') && Math.sign(it.x - (STREET.curbL + STREET.curbR) / 2) === side);
    // ohne Kacheln (Gehweg vom Straßenbau) reicht er wie mit ihnen über den ganzen Ort
    const z0 = tiles.length ? Math.min(...tiles.map((it) => it.fp.cz - it.fp.hw)) : -plan.len;
    const z1 = tiles.length ? Math.max(...tiles.map((it) => it.fp.cz + it.fp.hw)) : 0;
    const [x0, x1] = sideX(side, 0, STREET.pave);
    return { side, x0: r1(x0), x1: r1(x1), z0: r1(z0), z1: r1(z1) };
  });
  const squares = plan.squares.map((q) => {
    const [x0, x1] = sideX(q.side, q.d0, q.d1);
    const f = plan.fountains.find((ff) => Math.sign(ff.x - (STREET.curbL + STREET.curbR) / 2) === q.side && -ff.z > q.u0 && -ff.z < q.u1);
    return { kind: q.kind, side: q.side, x0: r1(x0), x1: r1(x1), z0: r1(-q.u1), z1: r1(-q.u0), fountain: f ? f.id : null };
  });
  const fountains = plan.fountains.map((f) => ({ id: f.id, kind: f.kind, x: r1(f.x), z: r1(f.z), r: r1(f.r), goal: f.goal, ...(f.island ? { island: true } : {}) }));
  const main = plan.fountains[0];
  const buildings = [];
  const landmarks = [];
  for (const it of plan.items) {
    const info = infoOf(it.name);
    if (info.kind === 'landmark') {
      const m = plan.landmarks.find((l) => l.name === it.name && l.placed);
      const [x0, x1, z0, z1] = box(it.fp);
      landmarks.push({ name: it.name, slot: m ? m.slot : 'skyline', x0, x1, z0, z1, h: r1(info.h) });
    } else if (HOUSE_KINDS.has(info.kind) && !info.centre && info.h > 2) buildings.push([...box(it.fp), r1(info.h)]);
  }
  const xc = (STREET.curbL + STREET.curbR) / 2;
  return {
    len: plan.len,
    name: plan.signName,
    signs: plan.texts.map((t) => ({ kind: t.name, x: r1(t.x), z: r1(t.z), text: t.text })),
    streets: [{ id: 'main', kind: 'main', width: r1(STREET.curbR - STREET.curbL), pts: [[r1(xc), 0], [r1(xc), -plan.len]], lanes: [STREET.lane, STREET.other] }],
    walks,
    squares,
    fountains,
    goal: main ? { x: r1(main.x), z: r1(main.z), kind: main.kind, square: Math.max(0, plan.squares.findIndex((q) => q.kind === 'island')) } : null,
    buildings,
    landmarks,
  };
}

/**
 * Zielbrunnen: ein Brunnen mit kleinem Platz (Pflaster, Bänke, Blumen, Laternen, Tauben) am Ende einer Straße.
 * Rahmen des Platzes: Brunnen im Ursprung, der Spieler kommt von +z (schaut nach −z). opts = { size | pop, seed,
 * place (Schlüssel, für die beiden Sonderbrunnen), infoOf, people }.
 * Ergebnis: { kind, title, special, S, items (im Rahmen des Platzes), cam: { pos, look } }.
 */
export function planGoal(opts = {}) {
  const infoOf = opts.infoOf;
  const size = opts.size ?? sizeOf(opts.pop ?? 0);
  const rnd = rng(opts.seed ?? hashKey(String(opts.place ?? 'Ziel')));
  const top = STREET.top;
  const special = SPECIAL[opts.place];
  const GOAL = { dorf: ['fountainTrough', 'fountainMarket', 'fountainWall'], klein: ['fountainMarket', 'fountainBowls', 'fountainTrough'], stadt: ['fountainBowls', 'fountainJets', 'fountainPond'], gross: ['fountainGrand', 'fountainJets', 'fountainBowls'] };
  const kind = opts.kind ?? special ?? pick(rnd, GOAL[size]);
  const info = infoOf(kind);
  const r = info.r ?? info.w / 2;
  const S = Math.max(16, Math.ceil((2 * r + 8) / 8) * 8);
  const items = [];
  const add = (name, x, y, z, ry, o = {}) => {
    const i2 = infoOf(name);
    const it = { name, x, y, z, ry, ...o };
    if (o.tint === undefined && i2.tints && i2.tints.length > 1) it.tint = pick(rnd, i2.tints);
    it.fp = footprint(it, i2);
    items.push(it);
    return it;
  };
  for (let x = -S / 2 + 4; x < S / 2; x += 8) for (let z = -S / 2 + 4; z < S / 2; z += 8) add('plaza', x, 0, z, 0);
  // Der Wandbrunnen bringt seine Mauer mit; er rückt nach hinten, damit vor ihm Platz bleibt
  const fz = info.wall ? -1.5 : 0;
  add(kind, 0, top, fz, 0, { fountain: 0 });
  const a = Math.max(r + 1.6, 3.2);
  add('bench', -a, top, 0.4, Math.PI / 2);
  add('bench', a, top, 0.4, -Math.PI / 2);
  for (const sx of [-1, 1]) {
    add('flowerTub', sx * (S / 2 - 1.2), top, S / 2 - 1.2, 0);
    add('lampOld', sx * (S / 2 - 1.0), top, -(S / 2 - 1.0), 0);
    add('flowerBed', sx * (S / 2 - 2.4), top, -(S / 2 - 2.4), 0);
  }
  if (r < 5) add(pick(rnd, ['streetTree', 'streetTree2']), 0, top, -(S / 2 - 2.2), rnd() * 6);
  // Tauben links vorn (rechts vorn steht die Kamera der Nahaufnahme)
  for (let i = 0; i < 3; i++) add(i === 1 ? 'pigeonPeck' : 'pigeon', -1.2 - rnd() * 1.4, top, r + 0.6 + rnd() * 1.2, rnd() * 6.28);
  if (opts.people !== false) {
    add('oma_sit', -a, top + 0.03, 0.4, Math.PI / 2);
    add(pick(rnd, ['fan_signHallo', 'fan2_signDanke', 'fan_cheer']), a + 1.6, top, -1.2, -Math.PI / 2 - 0.4);
  }
  const cam = info.cam ? { pos: [info.cam.pos[0], top + info.cam.pos[1], fz + info.cam.pos[2]], look: [info.cam.look[0], top + info.cam.look[1], fz + info.cam.look[2]] } : null;
  // Lageplan im Rahmen des Platzes: Pflaster S × S um den Ursprung, Stecknadel auf der Brunnenmitte
  const layout = { squares: [{ kind: 'goal', x0: -S / 2, x1: S / 2, z0: -S / 2, z1: S / 2 }], goal: { x: 0, z: fz, kind, square: 0 } };
  return { kind, title: info.title, special: info.special ?? null, r, S, items, cam, fz, layout };
}

// --- Rastanlage (Autobahn-Tanke) ----------------------------------------------------------------------------------
// Rahmen wie bei einem Ort: x seitlich wie im Profil „rampe“ (eigene Spur x = 9,0, rechts +), z = −u, u = Meter ab
// Beginn der Anlage. Die Zufahrt (Einbahn, Asphalt x 6 … 12) läuft gerade von (9, 0) bis (9, −len): dort schließen
// Ausfahrt (Verzögerungsstreifen, Rampe) und Einfahrt (Beschleunigungsstreifen) des Straßenbaus an; die Schleife
// Autobahn → Zufahrt → Autobahn entsteht so aus drei Abschnitten. Rechts der Zufahrt in Fahrtrichtung: Tafel, Mast,
// Tankdach mit Vorplatz und Lkw-Hof dahinter, Ladepark mit Picknickwiese, Raststätte mit Parkplätzen, am Ende eine
// Wiese; links ein Baumgürtel zur Autobahn hin, rechts hinten ein zweiter. Die Anlage bringt ihren Boden mit: Rasen
// in Mähstreifen bei y = lawn, alle Fahr- und Gehflächen bei y = pave (die Zufahrt sinkt an beiden Enden auf 0).
export const REST = { len: 180, lane: 9.0, road: [6.0, 12.0], x0: -10, x1: 76, lawn: 0.03, pave: 0.05, ramp: 6, stripe: 6 };

/**
 * Plant eine Rastanlage. opts = { name (Ort, nach dem sie heißt), seed, infoOf, people }. Ergebnis: { name, title, len,
 * items, texts, ground, park, layout }; items wie bei planTown ({ name, x, y, z, ry, tint?, fp }), ground die Flächen
 * für den Boden (rest_ground in rest.js), park die Ladebuchten mit Heldenbucht, Haltepunkt und Kamera.
 */
export function planRest(opts = {}) {
  const infoOf = opts.infoOf;
  const title = opts.title ?? `Rastanlage ${signName(opts.name ?? 'Kirchheim')}`;
  const rnd = rng(opts.seed ?? hashKey(title));
  const { len, lawn, pave } = REST;
  const [r0, rest1] = REST.road;
  const items = [];
  const add = (name, x, y, z, ry, o = {}) => {
    const info = infoOf(name);
    const it = { name, x, y, z, ry, ...o };
    if (o.tint === undefined && info.tints && info.tints.length > 1) it.tint = pick(rnd, info.tints);
    it.fp = footprint(it, info);
    items.push(it);
    return it;
  };
  // Drehung, die die Vorderseite (+z) eines Bausteins zur Zufahrt (−x) dreht; seine +x-Achse zeigt dann nach +z
  const FACE_ROAD = -Math.PI / 2;
  // Ort eines Punkts (lx, lz) im Rahmen eines zur Zufahrt gedrehten Bausteins mit Ursprung (x0, z0)
  const toRoad = (x0, z0, lx, lz) => [x0 - lz, z0 + lx];
  const paved = [];
  const pave2 = (kind, x0, x1, u0, u1) => paved.push({ kind, x0, x1, z0: -u1, z1: -u0 });
  const marks = [];

  // Zufahrt mit Randlinien und Pfeilen
  paved.push({ kind: 'road', x0: r0, x1: rest1, z0: -len, z1: 0 });
  marks.push({ kind: 'line', x0: r0 + 0.15, x1: r0 + 0.3, z0: -len + 2, z1: -2 });
  for (const u of [24, 100, 160]) marks.push({ kind: 'arrow', x: REST.lane, z: -u, ry: 0 });

  // 1. Tafel und Mast an der Einfahrt
  add('autobahn_schild', 14.4, lawn, -5, 0);
  const pylon = add('preis_pylon', 17, lawn, -13, 0);

  // 2. Tankdach mit Vorplatz, dahinter der Lkw-Hof (Reihen längs, Fahrerhaus in Fahrtrichtung)
  const canU = 32;
  const canopy = add('rasthof_canopy', 14.5, 0, -canU, FACE_ROAD);
  pave2('yard', rest1, 38, 10, 56);
  const lorryX = [42.5, 49.5, 56.5, 63.5];
  const lorryU = [23, 41.5, 64];
  pave2('yard', 38, 68, 10, 76);
  const lorries = [];
  lorryX.forEach((x, i) => lorryU.forEach((u, j) => {
    // einige Plätze bleiben frei, sonst wirkt der Hof wie ein Lager
    if ((i * 3 + j) % 4 === 3) return;
    add('lkw_stehend', x, pave, -u, Math.PI);
    lorries.push([x, -u, Math.PI]);
  }));
  for (const x of [39, 46, 53, 60, 67]) marks.push({ kind: 'line', x0: x - 0.06, x1: x + 0.06, z0: -73, z1: -13 });
  // Autos an den Zapfsäulen (die Inseln liegen bei x 18,5 und 26,5)
  add('carCompact', 22.5, pave, -26, Math.PI);
  add('carEstate', 22.5, pave, -41, Math.PI);
  add('carSedan', 16.3, pave, -35.5, Math.PI);

  // 3. Ladepark: Vorderkante an der Zufahrt, Buchten quer (Bug nach +x), Säulen am Bug
  const parkU = 67;
  const park = add('ladepark', rest1, 0, -parkU, FACE_ROAD);
  const pi = infoOf('ladepark');
  const bays = pi.bays.map(([bx, bz], i) => {
    const [x, z] = toRoad(rest1, -parkU, bx, bz);
    return { id: i, x, z, ry: -Math.PI / 2 };
  });
  const posts = pi.posts.map(([px, pz, top, kind]) => {
    const [x, z] = toRoad(rest1, -parkU, px, pz);
    return { x, y: top, z, kind };
  });
  // Geparkte E-Autos (vorwärts eingeparkt, ihre Kabel stecken: rest.js PARKED); Bucht 1 bis 5 bleibt frei
  // (Heldenbucht 3, die Kamera steht in Bucht 4)
  for (const [i, car] of pi.parked) {
    const b = bays[i];
    add(car, b.x + 0.2, 0.05, b.z, Math.PI / 2);
    b.free = false;
  }
  for (const b of bays) b.free = b.free ?? true;
  const hero = bays[pi.hero];
  const post = posts[pi.heroPost];
  // Haltepunkt: Mitte der Heldenbucht, rückwärts eingeparkt (Bug zur Zufahrt, −x): die Säule steht dann an der linken
  // hinteren Ecke des Autos, an der Ladeklappe. Auf ihrem Poller steht der Popcorn-Eimer.
  const stop = { x: hero.x, y: pi.ground, z: hero.z, ry: Math.PI / 2 };
  const P = (lx, lz) => toRoad(rest1, -parkU, lx, lz);
  const postX = pi.posts[pi.heroPost][0];
  const [pcx, pcz] = P(pi.popcorn[0], pi.popcorn[2]);
  const popcorn = [pcx, pi.popcorn[1], pcz];
  if (opts.popcorn !== false) add('popcorn_eimer', pcx, pi.popcorn[1], pcz, 0.4);
  // Popcorn-Maschine oben auf der Säule, ihr Kabel steckt in deren Rückwand (rest.js popcorn_post, im Rahmen der Säule)
  const [psx, psz] = P(postX, pi.posts[pi.heroPost][1]);
  if (opts.popcorn !== false) add('popcorn_post', psx, pi.ground, psz, FACE_ROAD);
  // Nahaufnahme aus gut 3 m in 1,2 m Höhe: die Kamera steht in der freien Nachbarbucht, Blick schräg auf Säule, Eimer
  // und das Heck des Autos
  const [ccx, ccz] = P(postX + 1.6, -2.5);
  const [clx, clz] = P(postX - 0.3, -5.0);
  const cam = { pos: [ccx, pi.ground + 1.2, ccz], look: [clx, pi.ground + 0.95, clz] };
  // Picknickwiese hinter dem Ladepark
  for (const [x, u] of [[27, 58.5], [31.5, 66], [27, 73]]) add('picknick', x, lawn, -u, Math.PI / 2);
  for (const [x, u] of [[34.5, 59], [34, 75], [25, 79]]) add(pick(rnd, ['parkTree', 'parkTree2']), x, lawn, -u, rnd() * 6.28);
  add('bin', 24.5, lawn, -63.2, FACE_ROAD);

  // 4. Raststätte mit Vorplatz: Parkbuchten an der Zufahrt, Gehweg vor der Glasfront
  const shopU = 110.5;
  const shopX = 21;
  const shop = add('rasthof_pavilion', shopX, 0, -shopU, FACE_ROAD);
  const si = infoOf('rasthof_pavilion');
  pave2('yard', rest1, 17, 80, 141);
  // Gehweg bis an die Glasfront (5 m hinter der Vorderkante des Bausteins, unter dem Vordach)
  pave2('walk', 17, shopX + 5, 80, 141);
  for (let u = 84; u <= 137.01; u += 2.6) marks.push({ kind: 'line', x0: rest1 + 0.3, x1: 16.8, z0: -u - 0.06, z1: -u + 0.06 });
  let k = 0;
  for (let u = 85.3; u < 137; u += 2.6, k++) {
    if (k % 3 === 1 || rnd() < 0.3) continue;
    add(pick(rnd, ['carSmall', 'carCompact', 'carSedan', 'carEstate', 'carVan', 'carSport', 'carCompact', 'carEstate']), 14.6, pave, -u, Math.PI / 2);
  }
  const [dx, dz] = toRoad(shopX, -shopU, si.door[0], si.door[1]);
  for (const du of [-8, 8]) add('bench', 18.2, pave, dz + du, Math.PI / 2);
  add('bin', 18.0, pave, dz - 5, Math.PI / 2);
  add('flowerTub', 18.2, pave, dz + 4.5, 0);
  add('flowerTub', 18.2, pave, dz - 3.5, 0);
  if (opts.people !== false) {
    add('mann_stand', 19.3, pave, dz + 11, 0);
    add(pick(rnd, ['frau_wave', 'kind_wave']), 19.0, pave, dz - 7, Math.PI / 2);
  }

  // 5. Wiese am Ende mit Picknick, Bäumen und einer Bank; Bäume hinter der Raststätte
  for (const [x, u] of [[19, 152], [26, 160], [19, 168]]) add('picknick', x, lawn, -u, rnd() * 0.4 - 0.2);
  for (const [x, u] of [[29.5, 150], [15.5, 160], [31, 171], [42, 156], [54, 148], [58, 166], [46, 174]]) add(pick(rnd, ['parkTree', 'parkTree2']), x, lawn, -u, rnd() * 6.28);
  for (const [x, u] of [[55, 90], [62, 104], [56, 120], [63, 134]]) add(pick(rnd, ['parkTree', 'parkTree2']), x, lawn, -u, rnd() * 6.28);

  // 6. Laternen an der Zufahrt (Arm über die Fahrbahn), wo nichts im Weg steht
  for (const u of [8, 57, 82, 143, 174]) add('lampModern', rest1 + 0.5, u < 10 ? lawn : pave, -u, FACE_ROAD);
  for (const u of [20, 60, 100, 140]) add('lampModern', r0 - 0.5, lawn, -u, Math.PI / 2);

  // 7. Baumgürtel: links zur Autobahn (zwei versetzte Reihen), rechts hinten eine Reihe Fichten
  for (let u = 4; u <= len - 4; u += 8) {
    add('spruce', -7, lawn, -u, rnd() * 6.28);
    add(pick(rnd, ['parkTree', 'parkTree2']), -1.6, lawn, -(u + 4), rnd() * 6.28);
  }
  for (let u = 8; u <= len - 8; u += 9) add('spruce', 72, lawn, -u, rnd() * 6.28);

  // Boden: Rasen ringsum, dazu die Flächen in Gehhöhe
  const ground = { base: [REST.x0, REST.x1, -len, 0], lawn, pave, stripe: REST.stripe, ramp: REST.ramp, paved, marks, holes: [] };
  // unter dem Ladepark liegt sein eigener Boden: dort kein Rasen
  const pk = aabb(park.fp);
  ground.holes.push({ x0: pk[0], x1: Math.min(pk[1], rest1 + pi.groundD), z0: pk[2], z1: pk[3] });

  const box = (fp) => aabb(fp).map(r1c);
  const shopBox = box(shop.fp);
  const parkBox = box(park.fp);
  const layout = {
    len,
    name: title,
    streets: [{ id: 'schleife', kind: 'loop', width: rest1 - r0, pts: [[REST.lane, 0], [REST.lane, -len]], lanes: [REST.lane] }],
    entry: [REST.lane, 0],
    exit: [REST.lane, -len],
    paved: paved.filter((p) => p.kind !== 'road').map((p) => ({ kind: p.kind, x0: r1c(p.x0), x1: r1c(p.x1), z0: r1c(p.z0), z1: r1c(p.z1) })),
    park: { x0: parkBox[0], x1: parkBox[1], z0: parkBox[2], z1: parkBox[3], bays: bays.map((b) => ({ id: b.id, x: r1c(b.x), z: r1c(b.z), free: b.free })), hero: hero.id },
    stop: { x: r1c(stop.x), z: r1c(stop.z), ry: stop.ry },
    post: [r1c(post.x), r1c(post.y), r1c(post.z)],
    shop: { x0: shopBox[0], x1: shopBox[1], z0: shopBox[2], z1: shopBox[3], door: [r1c(dx), r1c(dz)], name: si.name },
    canopy: box(canopy.fp),
    pylon: [r1c(pylon.x), r1c(pylon.z)],
    lorries,
    buildings: [shopBox.concat(r1c(si.h)), box(canopy.fp).concat(r1c(infoOf('rasthof_canopy').h))],
  };
  return { name: opts.name ?? null, title, len, items, texts: [{ name: 'autobahn_schild', at: 0, title }], ground, park: { bays, posts, hero: hero.id, stop, cam, post, popcorn }, layout };
}
const r1c = (v) => Math.round(v * 100) / 100;

// --- Ladepark an einer Autobahn-Ausfahrt („Autohof“, src/map/parks.js) --------------------------------------------
/**
 * Plant den Ladepark hinter einer Ausfahrt. Sein Abschnitt ist eine Straße wie im Ort (Rahmen wie bei planTown: x
 * seitlich wie im Profil „stadt“, z = −u, u = Meter ab Abschnittsbeginn; Fahrbahn, Bordstein und Gehweg baut der
 * Straßenbau). Rechts an der Häuserflucht steht der Ladepark (Mitte u, zur Straße gedreht wie in Erlensee, planTown
 * 1c; drei Buchten belegt, die Heldenbucht und ihre Nachbarn frei), an seiner Heldensäule der Popcorn-Stand mit dem
 * Eimer auf dem Poller, dahinter ein kleines Rasthaus (Kiosk) mit Picknickwiese, an der Einfahrt die blaue Tafel mit
 * dem Namen; Bäume auf beiden Seiten, Laternen am Gehweg. Vor dem Park bleiben Streifen und Gehweg frei (dort senkt
 * der Straßenbau den Bordstein zur Einfahrt ab, xxl/charge.js).
 * opts = { infoOf, title, len, u, seed, people }. Ergebnis wie planTown (für buildTown): { place, size: 'park', region,
 * len, items, fountains: [], squares: [], texts: [], goal: null, landmarks: [], charge: { u, x, kind, park }, layout }.
 */
export function planPark(opts = {}) {
  const infoOf = opts.infoOf;
  const title = opts.title ?? 'Ladepark';
  const len = opts.len ?? 250;
  const u = opts.u ?? 110;
  const rnd = rng(opts.seed ?? hashKey(title));
  const top = STREET.top;
  const items = [];
  const add = (name, x, y, z, ry, o = {}) => {
    const info = infoOf(name);
    const it = { name, x, y, z, ry, ...o };
    if (o.tint === undefined && info.tints && info.tints.length > 1) it.tint = pick(rnd, info.tints);
    it.fp = footprint(it, info);
    items.push(it);
    return it;
  };
  const x0 = STREET.curbR + STREET.pave; // Häuserflucht
  const FACE = -Math.PI / 2; // Vorderseite (+z) zur Straße (−x), wie planTown toRoad(1)
  // kind 'ladepark_start': die Heldensäule ohne Stecker und Kabel (die bringt die Reise mit, xxl/chargerig.js)
  const kind = opts.kind ?? 'ladepark';
  const pi = infoOf('ladepark');
  // Punkt (lx, lz) im Rahmen des Parks → Ortskoordinaten
  const P = (lx, lz) => [x0 - lz, -u + lx];
  // (die Bildschirme der Säulen zeigen den Preis des Parks, opts.price: map/ladepreis.js)
  const park = add(kind, x0, 0, -u, FACE, opts.price ? { extras: { price: opts.price } } : {});
  for (const [i, car] of pi.parked) {
    const [bx, bz] = pi.bays[i];
    add(car, x0 - bz + 0.2, pi.ground, -(u - bx), Math.PI / 2);
  }
  // an der Heldensäule: die Popcorn-Maschine oben darauf (Kabel in ihrer Rückwand), der Eimer auf dem Poller
  const [postX, postZ] = pi.posts[pi.heroPost];
  const [psx, psz] = P(postX, postZ);
  add('popcorn_post', psx, pi.ground, psz, FACE);
  const [pcx, pcz] = P(pi.popcorn[0], pi.popcorn[2]);
  add('popcorn_eimer', pcx, pi.popcorn[1], pcz, 0.4);
  // Tafel an der Einfahrt, zum ankommenden Wagen gedreht
  add('autobahn_schild', x0 + 2.2, 0, -14, 0, { extras: { title, icons: ['plug', 'cup', 'WC'] } });
  // kleines Rasthaus hinter dem Park, Picknickwiese daneben
  const kiosk = add('shopKiosk', x0, 0, -(u + pi.w / 2 + 6), FACE);
  const uk = u + pi.w / 2 + 6;
  // vor dem Rasthaus der Pizzaautomat, wie immer defekt (Memes)
  add('pizza_automat', x0 + 1.3, 0, -(uk - infoOf('shopKiosk').w / 2 - 1.4), FACE);
  for (const [dx, du] of [[5.5, 19], [9, 25], [5.5, 31]]) add('picknick', x0 + dx, 0, -(uk + du), Math.PI / 2);
  add('bin', x0 + 2.2, 0, -(uk + 13), FACE);
  add('bench', x0 + 1.4, 0, -(uk + 37), FACE);
  if (opts.people !== false) add(pick(rnd, ['mann_stand', 'frau_stand']), x0 + 8.2, 0, -(uk + 22), Math.PI / 2);
  // Laternen am Streifen rechts (nicht vor dem Park) und links, nicht dort, wo sich der Gehweg am Ende einrundet
  // (xxl/roadkit.js paveW)
  for (const du of [30, 70, 160, 205, 240]) if (du < len - 10) add('lampModern', STREET.curbR + 0.45, top, -du, -Math.PI / 2);
  for (const du of [50, 130, 215]) if (du < len - 10) add('lampModern', STREET.curbL - 0.45, top, -du, Math.PI / 2);
  // Bäume: rechts vor dem Park und hinter Kiosk und Wiese an der Flucht, dahinter eine lockere Reihe; links zwei Reihen
  const trees = ['parkTree', 'parkTree2'];
  for (let du = 26; du < u - pi.w / 2 - 4; du += 13) add(pick(rnd, trees), x0 + 3.5 + rnd(), 0, -du, rnd() * 6.28);
  for (let du = uk + 48; du < len - 6; du += 13) add(pick(rnd, trees), x0 + 3.5 + rnd(), 0, -du, rnd() * 6.28);
  for (let du = 8; du < len - 4; du += 11) add(pick(rnd, [...trees, 'spruce']), x0 + 19 + rnd() * 5, 0, -(du + rnd() * 3), rnd() * 6.28);
  for (let du = 6; du < len - 4; du += 10) {
    add(pick(rnd, trees), STREET.curbL - STREET.pave - 3 - rnd(), 0, -(du + rnd() * 2), rnd() * 6.28);
    add('spruce', STREET.curbL - STREET.pave - 10 - rnd() * 2, 0, -(du + 5), rnd() * 6.28);
  }
  return {
    place: { key: title, name: title, cc: null }, size: 'park', region: 'default', len, items, fountains: [], squares: [], texts: [], goal: null, landmarks: [],
    charge: { u, x: x0, kind, park: aabb(park.fp) },
    layout: { name: title, len, squares: [], goal: null, park: aabb(park.fp).map(r1c), shop: aabb(kiosk.fp).map(r1c) },
  };
}
