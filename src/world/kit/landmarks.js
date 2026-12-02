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
// Schwangau: erst das Schloss auf seinem Fels (nah hinter der Zeile, mit Sichtlücke), dann die Alpen dahinter; in der
// Reihenfolge der Anmeldung käme der Berg zuerst und schöbe das Schloss in eine Reihe hinter sich
BY_PLACE.set('Schwangau', ['neuschwanstein', 'alpenGipfel']);

// =============================================================================================================
// Auswahl je Ort
// =============================================================================================================
// Orte ohne eigenes Wahrzeichen: viel besuchte bekommen ein passendes Stück aus den Sammelsätzen, das Ausland eines
// nach Land, die Berge einen Gipfel mit Kreuz; kleine Orte kommen mit Kirche, Rathaus und Brunnen aus.
const EXTRA = {
  // Burg oder Festung auf dem Berg über der Stadt
  Salzburg: ['burgBerg'], Graz: ['burgBerg'], Vaduz: ['burgBerg'], Feldkirch: ['burgBerg'], 'Reutte (Österreich)': ['burgBerg'],
  Rattenberg: ['burgBerg'], 'Neuhausen am Rheinfall': ['burgBerg'], Luxemburg: ['burgBerg'], Vilnius: ['burgBerg'],
  'Perth (Schottland)': ['burgBerg'], Marburg: ['burgBerg'], Passau: ['burgBerg'], Landshut: ['burgBerg'], Koblenz: ['burgBerg'],
  Siegen: ['burgBerg'], Bacharach: ['burgBerg'], 'St. Goar': ['burgBerg'], 'St. Goarshausen': ['burgBerg'], 'Bingen am Rhein': ['burgBerg'],
  Lahnstein: ['burgBerg'], 'Traben-Trarbach': ['burgBerg'], 'Eltville am Rhein': ['burgBerg'], 'Rüdesheim': ['burgBerg'],
  Eisenach: ['burgBerg'], Coburg: ['burgBerg'], 'Königstein im Taunus': ['burgBerg'],
  'Singen (Hohentwiel)': ['burgBerg'], 'Staufen im Breisgau': ['burgBerg'], 'Lörrach': ['burgBerg'], Kleve: ['burgBerg'],
  Edertal: ['burgBerg'], Schriesheim: ['burgBerg'], Hilpoltstein: ['burgBerg'], Ellwangen: ['burgBerg'], 'Bad Godesberg': ['burgBerg'],
  // Residenzschloss mit Garten
  // (Mannheim, Hanau und Darmstadt: das Schloss steht dort neben ihrem eigenen Wahrzeichen, siehe abroad.js schloss)
  Potsdam: ['schloss'], Ludwigsburg: ['schloss'], Karlsruhe: ['schloss'], Celle: ['schloss'],
  Braunschweig: ['schloss'], Bayreuth: ['schloss'], Aschaffenburg: ['schloss'], Wolfsburg: ['schloss'],
  Erlangen: ['schloss'], 'Saarbrücken': ['schloss'], 'Münster': ['schloss'], Bonn: ['schloss'],
  Weimar: ['schloss'], 'Osnabrück': ['schloss'], Schwetzingen: ['schloss'], Bruchsal: ['schloss'], Rastatt: ['schloss'],
  'Bad Arolsen': ['schloss'], 'Jüchen': ['schloss'], Eichenzell: ['schloss'], 'Wächtersbach': ['schloss'], 'Prien am Chiemsee': ['schloss'],
  // Kurhaus, römische Arena, Hafen, Leuchtturm, Zeche, Rummel, Skyline, Karibik, Küste
  'Baden-Baden': ['kurhaus'], 'Bad Kreuznach': ['kurhaus'], 'Verwaltungsgemeinschaft Bad Mergentheim': ['kurhaus'],
  'Bad Homburg vor der Höhe': ['kurhaus'], Teplice: ['kurhaus'], 'Nîmes': ['kolosseum'], Arles: ['kolosseum'],
  Kreuzlingen: ['konstanzHafen'], Romanshorn: ['kielFaehre'], Friedrichshafen: ['kielFaehre'], Laboe: ['kielFaehre'],
  Danzig: ['nyhavn'], Flensburg: ['nyhavn'], Stade: ['nyhavn'], Cuxhaven: ['syltLeuchtturm'], Rostock: ['syltLeuchtturm'],
  Wilhelmshaven: ['syltLeuchtturm'], 'Büsum': ['syltLeuchtturm'], 'Wurster Nordseeküste': ['syltLeuchtturm'],
  Bremerhaven: ['syltLeuchtturm', 'containerCrane'], Katowice: ['zeche'], Ahlen: ['zeche'], Alsdorf: ['zeche'],
  'Clausthal-Zellerfeld': ['zeche'], 'Bochum - Wattenscheid': ['zeche'], 'Mülheim an der Ruhr': ['zeche'],
  Rust: ['kirmes'], Soltau: ['kirmes'], Geiselwind: ['kirmes'], 'Großpösna': ['kirmes'], 'Göteborg': ['kirmes'],
  Hodenhagen: ['zooEingang'], Stuer: ['zooEingang'], Warder: ['zooEingang'], Warschau: ['chicagoSkyline'],
  'Santo Domingo Este': ['miamiDeco'], Palermo: ['mittelmeerDorf'], Marseille: ['mittelmeerDorf'], Nizza: ['mittelmeerDorf'],
  // bewusst nichts: kein Hochgebirge in Sicht
  'Büsingen am Hochrhein': [],
};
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
 * eigenen Stücke des Orts (Wiki-Name der Karte), EXTRA (Sammelstücke für bestimmte Orte), das Land (BY_COUNTRY, nach
 * Größe oder 'all'), die Gegend (BY_REGION) und zuletzt die Größe (BY_SIZE, nach dem Namen gewählt, damit es bei
 * jedem Besuch dasselbe ist). Eine leere Liste in einer Tabelle heißt bewusst nichts.
 * Ergebnis: [{ name, slot, far, title }]; leer heißt: keins.
 */
export function landmarkFor(place) {
  const key = place.key ?? place.name ?? '';
  const size = sizeOf(place.pop ?? 0);
  const country = place.cc && place.cc !== 'DE' ? BY_COUNTRY[place.cc] : null;
  const generic = BY_SIZE[size] ? [BY_SIZE[size][hashKey(key) % BY_SIZE[size].length]] : [];
  const names = BY_PLACE.get(key) ?? BY_PLACE.get(place.name) ?? EXTRA[key] ?? country?.[size] ?? country?.all ?? BY_REGION[regionOf(place)]?.[size] ?? generic;
  return names.filter((n) => defs[n]).map((name) => ({ name, ...META[name] }));
}

export function createLandmarkKit(F) {
  return makeKit(F, defs);
}
