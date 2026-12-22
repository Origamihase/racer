// Stadt-Baukasten, Teil Wahrzeichen: liebevoll vereinfachte Spielzeugfassungen der Bauwerke, an denen man einen Ort
// sofort erkennt – keine Nachbauten, sondern das, was man aus dem Auto in einer Sekunde wiedererkennt: Umriss, die
// zwei, drei Merkmale, die Farben. Jedes ist ein Einzelstück (kit.build(name)) mit
//   info = { w, d, h, far, places, slot, title }
//   far    – true: Skyline-Stück, gedacht für einige hundert Meter Abstand,
//   places – Ortsschlüssel (Wiki-Namen der Karte), zu denen es gehört,
//   slot   – wo es im Ort steht: 'square' (Rückwand des Hauptplatzes, schaut zur Straße), 'plaza' (auf dem Platz),
//            'skyline' (hinter den Häuserzeilen), 'river' (über einem Fluss; bringt sein Wasser selbst mit, siehe
//            opts.water), 'open' (frei im Land neben der Straße).
// Ursprung wie bei den Häusern: Mitte der Vorderkante, das Stück reicht nach −z, die Schauseite blickt nach +z.
// Alles liegt in den Eimern F (matt) und G (Scheiben, Bänder, Gold), Wasser in W: höchstens vier Draw Calls je Stück.
// Jedes Stück hat eine Fernfassung (kit.build(name, { far: true })) mit weniger Teilung und ohne Kleinteile.
// Sakralbauten und Denkmäler erscheinen neutral und respektvoll als Architektur; nichts wird verulkt.
//
// Hier: die Wahrzeichen der Teile wahrzeichen-*.js (in dieser Reihenfolge angemeldet), die Wahrzeichen im Ausland
// (abroad.js) und die zweite Runde in Deutschland (heimat.js), und die Auswahl je Ort. Werkzeuge: wahrzeichen-formen.js,
// Anmeldung: wahrzeichen-liste.js.
import { ortsbilder } from './ortsbilder.js';
import { makeKit } from './citycore.js';
import { sizeOf, regionOf, hashKey } from './layout.js';
import { registerAbroad } from './abroad.js';
import { registerHeimat } from './heimat.js';
import { chamfer, rrect, ngon, circle, grow, move, loft, prism, spire, bands, slots, gridLines, terrain, mottle } from './wahrzeichen-formen.js';
import { defs, META, BY_PLACE, landmark } from './wahrzeichen-liste.js';
import { containers, crane, dial, lancet, pinnacle, river, truss } from './wahrzeichen-frankfurt-koeln-hamburg.js';
import { antenna, baroqueHelm, flatArch, galleryMill, goldDial, millSails } from './wahrzeichen-berlin-bis-hannover.js';
import { castleHouse, gothicSpire, merlons, voluteGable } from './wahrzeichen-kassel-bis-wiesbaden.js';
import { cargoPlane, robedFigure, roundTower, strandkorb, wheelRotor, wheelStand } from './wahrzeichen-kueste-alpen-sammel.js';
import './lafamila.js';
export { landmarkDims } from './wahrzeichen-liste.js';
export { terrainEdges } from './wahrzeichen-formen.js';

// Wahrzeichen im Ausland und weitere Sammelsätze stehen in abroad.js und nutzen dieselben Werkzeuge
registerAbroad({
  landmark, loft, prism, spire, bands, slots, chamfer, rrect, ngon, circle, grow, move, terrain, gridLines, mottle, river, truss,
  antenna, dial, galleryMill, millSails, gothicSpire, pinnacle, lancet, merlons, castleHouse, roundTower, containers, crane,
  cargoPlane, strandkorb, wheelStand, wheelRotor, robedFigure,
});
// die zweite Runde für Orte in Deutschland steht in heimat.js
registerHeimat({ landmark, loft, prism, spire, chamfer, rrect, ngon, circle, lancet, flatArch, goldDial, baroqueHelm, voluteGable, roundTower, terrain, gridLines });
ortsbilder();
// Schwangau: erst das Schloss auf seinem Fels (nah hinter der Zeile, mit Sichtlücke), dann die Alpen dahinter; in der
// Reihenfolge der Anmeldung käme der Berg zuerst und schöbe das Schloss in eine Reihe hinter sich
BY_PLACE.set('Schwangau', ['neuschwanstein', 'alpenGipfel']);

// =============================================================================================================
// Auswahl je Ort
// =============================================================================================================
// Ergänzungen zum Hauptplatz, etwa Berge hinter der Häuserzeile oder die
// Containerbrücke am Hafen. Ein Platz hat immer nur eine Rückwand.
const HINTERGRUND = {
  burgBerg: ['Salzburg', 'Graz', 'Vaduz', 'Feldkirch', 'Reutte (Österreich)', 'Rattenberg', 'Luxemburg', 'Marburg',
    'Passau', 'Landshut', 'Koblenz', 'Siegen', 'Bacharach', 'St. Goar', 'St. Goarshausen', 'Bingen am Rhein', 'Lahnstein',
    'Traben-Trarbach', 'Rüdesheim', 'Eisenach', 'Coburg', 'Königstein im Taunus', 'Singen (Hohentwiel)', 'Staufen im Breisgau',
    'Lörrach', 'Edertal', 'Schriesheim', 'Hilpoltstein', 'Ellwangen'],
  schloss: ['Potsdam', 'Ludwigsburg', 'Karlsruhe', 'Celle', 'Braunschweig', 'Bayreuth', 'Wolfsburg', 'Erlangen',
    'Saarbrücken', 'Münster', 'Bonn', 'Weimar', 'Osnabrück', 'Schwetzingen', 'Prien am Chiemsee'],
  alpenGipfel: ['Bad Hindelang', 'Berchtesgaden', 'Bludenz', 'Davos', 'Genf', 'Gmund am Tegernsee', 'Grindelwald',
    'Großarl', 'Jakobsbad', 'Lauterbrunnen', 'Pfronten', 'Seefeld in Tirol', 'Zernez', 'Überlingen'],
  kirmes: ['Rust', 'Soltau', 'Geiselwind', 'Großpösna', 'Göteborg'],
  zeche: ['Ahlen', 'Alsdorf', 'Bochum - Wattenscheid', 'Mülheim an der Ruhr'],
  containerCrane: ['Bremerhaven'],
  kielFaehre: ['Romanshorn', 'Friedrichshafen', 'Laboe'],
  mittelmeerDorf: ['Palermo', 'Marseille', 'Nizza', 'Béziers', 'Montpellier', 'Narbonne'],
  saunaSee: ['Jämsän seutukunta', 'Kajaanin seutukunta', 'Lahden seutukunta', 'Sisä-Savon seutukunta', 'Stor-Elvdal'],
  stadion: ['Liverpool', 'Mailand', 'Inglewood'],
  syltLeuchtturm: ['Büsum', 'Rostock'],
  zooEingang: ['Hodenhagen'],
};
for (const [name, keys] of Object.entries(HINTERGRUND)) {
  for (const key of keys) BY_PLACE.set(key, [...(BY_PLACE.get(key) ?? []), name]);
}

// je Land (nicht Deutschland): nach Größe oder 'all'; eine leere Liste heißt bewusst nichts
const BY_COUNTRY = {
  AT: { dorf: ['alpenGipfel'], klein: ['alpenGipfel'], stadt: ['burgBerg'], gross: ['burgBerg'] },
  CH: { all: ['alpenGipfel'] },
  LI: { all: ['burgBerg'] },
  IT: { gross: ['stadion'], all: ['campanile'] },
  ES: { gross: ['stadion'], all: ['mittelmeerDorf'] },
  PT: { all: ['tramHuegel'] },
  HR: { all: [] },
  DK: { dorf: ['hollaenderMuehle'], klein: ['nyhavn'] },
  NO: { dorf: ['saunaSee'], klein: ['bryggen'], stadt: ['bryggen'] },
  SE: { dorf: ['saunaSee'], klein: ['saunaSee'] },
  FI: { all: ['saunaSee'] },
  NL: { all: ['hollaenderMuehle'] },
  BE: { all: ['hollaenderMuehle'] },
  GB: { gross: ['stadion'], all: ['burgBerg'] },
  US: { dorf: ['texasFarm'], klein: ['texasFarm'], gross: ['chicagoSkyline'] },
  CA: { gross: ['chicagoSkyline'] },
  DO: { all: ['miamiDeco'] },
};
// je Gegend (auch Deutschland): Gipfel in den Alpen, Windmühle im Norden, weißes Dorf am Mittelmeer
const BY_REGION = {
  alpine: { dorf: ['alpenGipfel'], klein: ['alpenGipfel'] },
  brick: { dorf: ['hollaenderMuehle'], klein: ['hollaenderMuehle'] },
  med: { dorf: ['mittelmeerDorf'], klein: ['mittelmeerDorf'], stadt: ['mittelmeerDorf'], gross: ['stadion'] },
  nordic: { dorf: ['saunaSee'] },
};
// zuletzt nach Größe (Auswahl nach dem Namen): Großstädte bekommen ihr Stadion, kleinere Orte nichts Erfundenes
const BY_SIZE = { gross: ['stadion'] };

/**
 * Wahrzeichen für einen Ort: place = { key, name, cc, pop, n, lat }. Die erste Quelle, die etwas sagt, gilt: die
 * eigenen Stücke des Orts (Wiki-Name der Karte), das Land (BY_COUNTRY, nach
 * Größe oder 'all'), die Gegend (BY_REGION) und zuletzt die Größe (BY_SIZE, nach dem Namen gewählt, damit es bei
 * jedem Besuch dasselbe ist). Eine leere Liste in einer Tabelle heißt bewusst nichts.
 * Ergebnis: [{ name, slot, far, title }]; leer heißt: keins.
 */
export function landmarkFor(place) {
  const key = place.key ?? place.name ?? '';
  const size = sizeOf(place.pop ?? 0);
  const country = place.cc && place.cc !== 'DE' ? BY_COUNTRY[place.cc] : null;
  const generic = BY_SIZE[size] ? [BY_SIZE[size][hashKey(key) % BY_SIZE[size].length]] : [];
  const names = BY_PLACE.get(key) ?? BY_PLACE.get(place.name) ?? country?.[size] ?? country?.all ?? BY_REGION[regionOf(place)]?.[size] ?? generic;
  return names.filter((n) => defs[n]).map((name) => ({ name, ...META[name] }));
}

export function createLandmarkKit(F) {
  return makeKit(F, defs);
}
