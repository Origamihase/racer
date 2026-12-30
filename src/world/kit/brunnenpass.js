// Brunnenpass: jeder Ort seinen eigenen Hauptbrunnen (der Besitzer am 27.11.2026: „Ist es möglich jeder Stadt ihren
// eigenen Brunnen zu geben? Jede Stadt sollte individuell und einzigartig werden.“). Rein rechnerisch (ohne three.js).
//
// Ein Pass: { kind (Brunnenart, layout.js), fig (Brunnenfigur, brunnenfiguren.js, oder null), stone (Stein der Gegend,
// STONES), mat (wie die Figur gefasst ist: Bronze, Gold, Stein, bunt bemalt), crest ([Farbe, Farbe] des Wappenschilds),
// name (so heißt der Brunnen in Navi und Album), extra (Besonderheit wie der Hochstrahl in Genf und Wien), real
// (Modell mit Vorbild oder Teilvorlage, siehe plan/BRUNNEN.md), form (Bauform innerhalb der Art: achteckig, Säulenhöhe, Röhren) }.
// Sechs Brunnen haben dazu ein Festkleid (Osterkrone, Rosen, Lichterbögen; fest, siehe brunnen-katalog.js): In dieser Zeit
// gilt dessen Pass, mit fest: 'ostern' oder 'advent' (game/festzeit.js).
//
// Gewählt wird nach dem Steckbrief (steckbrief.js): Art nach der Bauweise (ortsprofil.js fountainChoices), Figur nach dem,
// was der Ort ist (Zeche → Bergmann, Wein → Winzer, Hanse → Kogge, Kloster → Mönch, Residenz → Kaiser …), Stein nach
// Fassaden und Gegend (roter Mainsandstein, Blaustein, Basalt, Backstein …). Damit keiner dem anderen gleicht, werden
// alle Orte der Karte einmal gemeinsam verteilt: kein Paar aus Art, Figur und Stein kommt zweimal vor, und Nachbarorte
// meiden dieselbe Figur. Wo ein Ort einen berühmten Brunnen hat, steht der (REAL).
import { ANKUNFT } from './brunnen-ankunft.js';
import { ORTSBRUNNEN } from './brunnen-katalog.js';
import { ENTWUERFE } from './brunnen-namen.js';
import { istZeit } from '../../game/festzeit.js';
import { places } from '../../map/graph.js';
import { WALLS } from './steckbrief.js';
import { profileOf, fountainChoices, sizeOf, hashKey, ownKind, FOUNTAIN_R, slotKind, SPECIAL, isModellstadt } from './ortsprofil.js';

/** Steine (sRGB; sand = wie gebaut). Der Brunnen färbt seine Steinflächen danach um (fountains.js). */
export const STONES = {
  sand: { name: 'Sandstein', hex: null },
  rot: { name: 'roter Sandstein', hex: 0xc27c64 },
  gelb: { name: 'gelber Sandstein', hex: 0xe4c78c },
  weiss: { name: 'Muschelkalk', hex: 0xefeadf },
  grau: { name: 'Granit', hex: 0xb9bbbd },
  basalt: { name: 'Basalt', hex: 0x80858d },
  blaustein: { name: 'Blaustein', hex: 0x929ba3 },
  backstein: { name: 'Backstein', hex: 0xbb6a4c },
  travertin: { name: 'Travertin', hex: 0xebdcbc },
  rosa: { name: 'rosa Granit', hex: 0xdcaa9c },
  muschel: { name: 'Kalkstein', hex: 0xe9d6a6 },
};

/** Fassungen der Figur. */
export const MATS = ['bronze', 'gold', 'stein', 'bunt', 'dunkel', 'rotstein'];

// Arten, deren Werkstoff fest zu ihnen gehört (Gusseisen, Beton, Holz, Granit, Bambus): kein Umfärben
const NATIVE = new Set(['fountainWallace', 'fountainPilz', 'fountainCube', 'fountainSphere', 'fountainWood', 'fountainBamboo', 'fountainPump', 'fountainJets', 'fountainOrigin', 'fountainBoss']);

/** Namen der Brunnen nach ihrer Figur. */
export const FIG_NAMES = {
  bergmann: 'Bergmannsbrunnen', winzer: 'Winzerbrunnen', marktfrau: 'Marktfrauenbrunnen', moench: 'Mönchsbrunnen', kaiser: 'Kaiserbrunnen',
  justitia: 'Gerechtigkeitsbrunnen', neptun: 'Neptunbrunnen', ritter: 'Ritterbrunnen', fischer: 'Fischerbrunnen', bauer: 'Bauernbrunnen',
  nymphe: 'Nymphenbrunnen', narr: 'Narrenbrunnen', rotkaeppchen: 'Rotkäppchenbrunnen', herkules: 'Herkulesbrunnen', heinzel: 'Heinzelmännchenbrunnen',
  engel: 'Engelsbrunnen', madonna: 'Marienbrunnen', gelehrter: 'Gelehrtenbrunnen', schmied: 'Schmiedebrunnen', waescherin: 'Wäscherinnenbrunnen',
  baer: 'Bärenbrunnen', loewe: 'Löwenbrunnen', adler: 'Adlerbrunnen', pferd: 'Rossbrunnen', hirsch: 'Hirschbrunnen', hahn: 'Gockelbrunnen',
  fisch: 'Fischbrunnen', storch: 'Storchenbrunnen', ochse: 'Ochsenbrunnen', gans: 'Gänsebrunnen', anker: 'Ankerbrunnen', kogge: 'Koggenbrunnen',
  krone: 'Kronenbrunnen', globus: 'Weltkugelbrunnen', zahnrad: 'Zahnradbrunnen', zirbel: 'Zirbelbrunnen', manneken: 'Manneken Pis',
};
// Figuren, die nur ein berühmter Brunnen trägt
const ONLY_REAL = new Set(['manneken']);

/**
 * Berühmte Brunnen: Name, Arten (die erste, die auf die Insel passt), Figur, Stein, Fassung, Besonderheit.
 * Vereinfacht wie alles in der Miniaturwelt, aber zu erkennen.
 */
export const REAL = {
  ...ORTSBRUNNEN,
  'Alsdorf': { name: 'Karnevalsbrunnen', kinds: ['fountainRing'], fig: 'narr', stone: 'basalt', mat: 'bronze', extra: 'original' },
  'Altdorf bei Nürnberg': { name: 'Wallensteinbrunnen', kinds: ['fountainMarket'], fig: 'wallenstein', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Amsterdam': { name: 'Fontein Haarlemmerplein', kinds: ['fountainJets'], fig: null, stone: 'grau', mat: 'bunt', extra: 'bedriegertjes' },
  'Arnhem': { name: 'AKU-fontein', kinds: ['fountainRing'], fig: 'libelle', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Beton und Bronze' },
  'Bad Arolsen': { name: 'Kreuslerbrunnen', kinds: ['fountainMarket'], fig: null, stone: 'basalt', mat: 'dunkel', extra: 'original' },
  'Bad Godesberg': { name: 'Draitschbrunnen an der Brunnenallee', kinds: ['fountainTempel'], fig: 'becher', stone: 'grau', mat: 'bunt', extra: 'original', stoff: 'Holz und Glas' },
  'Bad Orb': { name: 'Rad am Marktbrunnen', kinds: ['fountainMarket'], fig: 'mainzerrad', stone: 'rot', mat: 'gold', extra: 'original' },
  'Bad Salzschlirf': { name: 'Bonifaziusbrunnen', kinds: ['fountainTrough'], fig: 'relief', stone: 'blaustein', mat: 'bunt', extra: 'original', stoff: 'Fliesen und Stein' },
  'Bad Windsheim': { name: 'Schöner Brunnen am Weinmarkt', kinds: ['fountainTrough'], fig: 'kaiser', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Baden-Baden': { name: 'Wasserkunstanlage Paradies', kinds: ['fountainCascade'], fig: 'grotte', stone: 'sand', mat: 'stein', extra: 'original' },
  'Bilbao': { name: 'Fuente de Doña Casilda', kinds: ['fountainBowls'], fig: 'pergola', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Binz': { name: 'Brunnen an der Normaluhr', kinds: ['fountainRing'], fig: 'uhr', stone: 'basalt', mat: 'bunt', extra: 'original', stoff: 'Dunkler Granit' },
  'Bischofsheim in der Rhön': { name: 'Eisenplatten am Markt', kinds: ['fountainMarket'], fig: 'zierstock', stone: 'grau', mat: 'stein', extra: 'original', stoff: 'Gusseisen und Sandstein' },
  'Bludenz': { name: 'Nepomukbrunnen', kinds: ['fountainTrough'], fig: 'nepomuk', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Bremerhaven': { name: 'Großer Wagen am Stadtpark', kinds: ['fountainMarket'], fig: 'stern', stone: 'grau', mat: 'bunt', extra: 'original' },
  'Béziers': { name: 'Fontaine du Titan', kinds: ['fountainObelisk'], fig: 'atlas', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Tuff, Marmor und Bronze' },
  'Bühl': { name: 'Stadtgarten-Brunnen', kinds: ['fountainMarket'], fig: 'bueste', stone: 'grau', mat: 'bronze', extra: 'original' },
  'Callenberg': { name: 'Kunz von Kaufungen', kinds: ['fountainMarket'], fig: 'ritter', stone: 'basalt', mat: 'dunkel', extra: 'kunz' },
  'Coburg': { name: 'Spenglersbrunnen', kinds: ['fountainMarket'], fig: 'wappenloewe', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Cuxhaven': { name: 'Ziegelbrunnen an der Alten Liebe', kinds: ['fountainTrough'], fig: 'zierstock', stone: 'backstein', mat: 'stein', extra: 'original', stoff: 'Backstein und Sandstein' },
  'Davos': { name: 'Skistürze-Brunnen', kinds: ['fountainStar'], fig: 'skier', stone: 'rot', mat: 'stein', extra: 'original', stoff: 'Kunststein und Schiefer' },
  'Dreieich': { name: 'Schneckenbrunnen in Buchschlag', kinds: ['fountainCascade'], fig: 'spirale', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Eckernförde': { name: 'Gefion-Brunnen', kinds: ['fountainMarket'], fig: 'quelle', stone: 'backstein', mat: 'rotstein', extra: 'original', stoff: 'Klinker' },
  'Eltville am Rhein': { name: 'Ziehbrunnen in der Kirchgasse', kinds: ['fountainWell'], fig: 'eimer', stone: 'rot', mat: 'bunt', extra: 'kirchgasse' },
  'Eschborn': { name: 'Dorfbrunnen zur Ersterwähnung', kinds: ['fountainTrough'], fig: null, stone: 'backstein', mat: 'bunt', extra: 'original', stoff: 'Beton und Ziegel' },
  'Flörsheim am Main': { name: 'Berliner Brunnen am Main', kinds: ['fountainTrough'], fig: 'betonring', stone: 'grau', mat: 'stein', extra: 'kanalrohr' },
  'Friedrichshafen': { name: 'Buchhornbrunnen', kinds: ['fountainMarket'], fig: 'hase', stone: 'grau', mat: 'bronze', extra: 'original' },
  'Friedrichstadt': { name: 'Brunnenhäuschen am Markt', kinds: ['fountainWell'], fig: 'schwengel', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Holz und Eisen' },
  'Geiselwind': { name: 'Johannisbrunnen', kinds: ['fountainTrough'], fig: 'nepomuk', stone: 'gelb', mat: 'stein', extra: 'original' },
  'Horn-Bad Meinberg': { name: 'Brunnentempel im Kurpark', kinds: ['fountainTempel'], fig: 'becher', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Idstein': { name: 'Laufbrunnen in Heftrich', kinds: ['fountainTrough'], fig: 'tierkopf', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Jakobsbad': { name: 'Jakobsbrunnen am Kronberg', kinds: ['fountainWood'], fig: 'rohr', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Fels und Metall' },
  'Kapstadt': { name: 'Adderley Street Fountain', kinds: ['fountainRing'], fig: 'palme', stone: 'muschel', mat: 'bunt', extra: 'adderley' },
  'Kleve': { name: 'Schwanenbrunnen', kinds: ['fountainMarket'], fig: 'schwan', stone: 'basalt', mat: 'dunkel', extra: 'original', stoff: 'Bronze' },
  'Königsbrunn': { name: 'Historischer Königsbrunnen', kinds: ['fountainTempel'], fig: null, stone: 'backstein', mat: 'dunkel', extra: 'original', stoff: 'Ziegel, Holz und Eisen' },
  'Lahnstein': { name: 'Eiserner Pumpbrunnen', kinds: ['fountainPump'], fig: 'schwengel', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Gusseisen' },
  'Landshut': { name: 'Narrenbrunnen an der Altstadt', kinds: ['fountainMarket'], fig: 'narr', stone: 'basalt', mat: 'dunkel', extra: 'original', stoff: 'Bronze' },
  'Lörrach': { name: 'Marktbrunnen aus Jurakalk', kinds: ['fountainTrough'], fig: 'zierstock', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Malmö': { name: 'Fem fontäner och ett klot', kinds: ['fountainRing'], fig: 'steinkugel', stone: 'rosa', mat: 'bronze', extra: 'original', stoff: 'Granit und Bronze' },
  'Newport Beach': { name: 'Iris Fountain', kinds: ['fountainRing'], fig: 'iris', stone: 'weiss', mat: 'bunt', extra: 'original', stoff: 'Stein und Mosaik' },
  'Paderborn': { name: 'Neptun am Dom', kinds: ['fountainRing'], fig: 'neptun', stone: 'muschel', mat: 'dunkel', extra: 'original' },
  'Pfronten': { name: 'Brunnen mit Bub und Mädchen', kinds: ['fountainTrough'], fig: 'sitzend', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Prien am Chiemsee': { name: 'Katharina am Markt', kinds: ['fountainTrough'], fig: 'katharina', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Rastatt': { name: 'Bernhardusbrunnen', kinds: ['fountainMarket'], fig: 'fahnentrager', stone: 'rot', mat: 'rotstein', extra: 'original' },
  'Rattenberg': { name: 'Notburgabrunnen', kinds: ['fountainMarket'], fig: 'notburga', stone: 'rot', mat: 'bronze', extra: 'original' },
  'Rendsburg': { name: 'Gerhard-Brunnen', kinds: ['fountainMarket'], fig: null, stone: 'blaustein', mat: 'dunkel', extra: 'original', stoff: 'Gusseisen' },
  'Reutte (Österreich)': { name: 'Florian am Kög', kinds: ['fountainWood'], fig: 'florian', stone: 'sand', mat: 'bunt', extra: 'original', stoff: 'Stein und bemaltes Holz' },
  'Rüdesheim': { name: 'Säulenpumpe am Rhein', kinds: ['fountainPump'], fig: 'schwengel', stone: 'rot', mat: 'dunkel', extra: 'rhein' },
  'Schneverdingen': { name: 'Stadtbrunnen mit Baumstumpf', kinds: ['fountainMarket'], fig: 'traeger', stone: 'grau', mat: 'bronze', extra: 'original', stoff: 'Bronze und Findlinge' },
  'Seefeld in Tirol': { name: 'Maria am Dorfplatz', kinds: ['fountainTrough'], fig: 'madonna', stone: 'grau', mat: 'stein', extra: 'original', stoff: 'Naturstein' },
  'Soest': { name: 'Freiligrath-Brunnen', kinds: ['fountainTrough'], fig: 'relief', stone: 'sand', mat: 'stein', extra: 'original' },
  'Soltau': { name: 'Heiratsbrunnen', kinds: ['fountainStar'], fig: 'grazie', stone: 'backstein', mat: 'dunkel', extra: 'original' },
  'Speyer': { name: 'Brezelbrunnen', kinds: ['fountainMarket'], fig: 'brezelbub', stone: 'gelb', mat: 'bronze', extra: 'original' },
  'Timmendorfer Strand': { name: 'Seepferdchenbrunnen', kinds: ['fountainRing'], fig: 'seepferd', stone: 'blaustein', mat: 'dunkel', extra: 'original' },
  'Traben-Trarbach': { name: 'Ziehbrunnen von 1754', kinds: ['fountainWell'], fig: null, stone: 'blaustein', extra: 'original', stoff: 'Bruchstein und Holz' },
  'Uelzen': { name: 'Friedrich-Ebert-Brunnen', kinds: ['fountainMarket'], fig: 'steinkugel', stone: 'backstein', mat: 'stein', extra: 'wohnhof' },
  'Ulrichstein': { name: 'Dorfbrunnen bei den Linden', kinds: ['fountainMarket'], fig: 'schwengel', stone: 'basalt', mat: 'dunkel', extra: 'linden' },
  'Vohenstrauß': { name: 'Granitbrunnen am Marktplatz', kinds: ['fountainRing'], fig: 'rohr', stone: 'grau', mat: 'stein', extra: 'original', stoff: 'Granit' },
  'Wurzen': { name: 'Ringelnatz am Markt', kinds: ['fountainTrough'], fig: 'matrose', stone: 'rosa', mat: 'bronze', extra: 'original' },
  'Wüstenrot': { name: 'Kinderbrunnen', kinds: ['fountainMarket'], fig: 'kind', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Bronze und Granit' },
  'Zgorzelec': { name: 'Parkfontäne', kinds: ['fountainCube'], fig: null, stone: 'weiss', mat: 'bronze', extra: 'original', stoff: 'Beton' },
  'Amman': { name: 'Nymphäum von Philadelphia', kinds: ['fountainCascade'], fig: null, stone: 'muschel', mat: 'stein', extra: 'original' },
  'Anaheim': { name: 'Farben der Lagune', kinds: ['fountainGrand'], fig: null, stone: 'blaustein', mat: 'bronze', extra: 'original' },
  'Arles': { name: 'Fontaine de l’Obélisque', kinds: ['fountainObelisk'], fig: 'loewe', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Kalkstein und Granit' },
  'Aschaffenburg': { name: 'Ziehbrunnen im Dörfchen', kinds: ['fountainWell'], fig: 'dorf', stone: 'sand', mat: 'bunt', extra: 'doerfchen' },
  'Bad Hersfeld': { name: 'Lullusbrunnen', kinds: ['fountainTrough'], fig: 'bischof', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Bad Homburg vor der Höhe': { name: 'Elisabethenbrunnen', kinds: ['fountainTempel'], fig: 'grazie', stone: 'rot', mat: 'stein', extra: 'original' },
  'Bergen': { name: 'Fontäne im Lille Lungegårdsvann', kinds: ['fountainBowls'], fig: null, stone: 'gelb', mat: 'bronze', extra: 'bergen' },
  'Bielefeld': { name: 'Merkurbrunnen', kinds: ['fountainMarket'], fig: 'merkur', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Bochum': { name: 'Lokomobile', kinds: ['fountainCube'], fig: null, stone: 'basalt', mat: 'bronze', extra: 'original', stoff: 'Bronze und Kopfstein' },
  'Bonn': { name: 'Martinsbrunnen am Münster', kinds: ['fountainGoose'], fig: 'gans', stone: 'blaustein', mat: 'dunkel', extra: 'original' },
  'Buxtehude': { name: 'Has’-und-Igel-Brunnen', kinds: ['fountainFrog'], fig: 'hase', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Chemnitz': { name: 'Saxoniabrunnen', kinds: ['fountainMarket'], fig: 'saxonia', stone: 'rot', mat: 'bronze', extra: 'original', stoff: 'Granit und Bronze' },
  'Cochem': { name: 'Martinsbrunnen am Markt', kinds: ['fountainMarket'], fig: 'martin', stone: 'basalt', mat: 'dunkel', extra: 'original' },
  'Céret': { name: 'Fontaine des Neuf Jets', kinds: ['fountainRing'], fig: 'loewe', stone: 'weiss', mat: 'stein', extra: 'original', stoff: 'Marmor' },
  'Dortmund': { name: 'Bläserbrunnen', kinds: ['fountainMarket'], fig: 'blaeser', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Granit und Bronze' },
  'Erlangen': { name: 'Hugenottenbrunnen', kinds: ['fountainBowls'], fig: 'herzog', stone: 'sand', mat: 'stein', extra: 'original' },
  'Essen': { name: 'Kugel am Kennedyplatz', kinds: ['fountainSphere'], fig: 'steinkugel', stone: 'rosa', mat: 'stein', extra: 'original' },
  'Frankfurt (Oder)': { name: 'Sieben-Raben-Brunnen', kinds: ['fountainMarket'], fig: 'raben', stone: 'travertin', mat: 'dunkel', extra: 'original', stoff: 'Beton und Bronze' },
  'Freising': { name: 'Andreasbrunnen', kinds: ['fountainTrough'], fig: 'andreas', stone: 'rosa', mat: 'stein', extra: 'original' },
  'Fritzlar': { name: 'Rolandsbrunnen', kinds: ['fountainGothic'], fig: 'ritter', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Gera': { name: 'Simsonbrunnen', kinds: ['fountainMarket'], fig: 'simson', stone: 'sand', mat: 'stein', extra: 'original' },
  'Graz': { name: 'Erzherzog-Johann-Brunnen', kinds: ['fountainGrand'], fig: 'herzog', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Kalkstein und Bronze' },
  'Göteborg': { name: 'Poseidon am Götaplatsen', kinds: ['fountainGrand'], fig: 'poseidon', stone: 'blaustein', mat: 'dunkel', extra: 'original', stoff: 'Granit und Bronze' },
  'Herford': { name: 'Neustädter Brunnen', kinds: ['fountainWell'], fig: 'fahnentrager', stone: 'sand', mat: 'stein', extra: 'original' },
  'Ingolstadt': { name: 'Ludwigsbrunnen', kinds: ['fountainMarket'], fig: 'kaiser', stone: 'weiss', mat: 'dunkel', extra: 'original', stoff: 'Kalkstein und Bronze' },
  'Innsbruck': { name: 'Leopoldsbrunnen', kinds: ['fountainMarket'], fig: 'pferd', stone: 'weiss', mat: 'dunkel', extra: 'original', stoff: 'Marmor und Bronze' },
  'Karlsruhe': { name: 'Großherzog-Ludwig-Brunnen', kinds: ['fountainMarket'], fig: 'herzog', stone: 'rot', mat: 'bronze', extra: 'original' },
  'Katowice': { name: 'Rawa am Rynek', kinds: ['fountainCascade'], fig: 'palme', stone: 'grau', mat: 'bunt', extra: 'rawa' },
  'Krakau': { name: 'Studzienka Żaka', kinds: ['fountainMarket'], fig: 'student', stone: 'muschel', mat: 'bronze', extra: 'original' },
  'Kuopio': { name: 'Veljmies', kinds: ['fountainRing'], fig: 'fischer', stone: 'weiss', mat: 'dunkel', extra: 'original', stoff: 'Granit und Bronze' },
  'Landsberg am Lech': { name: 'Maria am Hauptplatz', kinds: ['fountainBowls'], fig: 'madonna', stone: 'rosa', mat: 'stein', extra: 'original', stoff: 'Marmor' },
  'Langen': { name: 'Vierröhrenbrunnen', kinds: ['fountainMarket'], fig: 'wappenloewe', stone: 'rot', mat: 'stein', extra: 'original' },
  'Lissabon': { name: 'Fonte do Rossio', kinds: ['fountainBowls'], fig: 'meerfrau', stone: 'muschel', mat: 'dunkel', extra: 'original', stoff: 'Kalkstein und Bronze' },
  'Liverpool': { name: 'Steble Fountain', kinds: ['fountainBowls'], fig: 'sitzend', stone: 'basalt', mat: 'dunkel', extra: 'original', stoff: 'Gusseisen' },
  'Ludwigshafen': { name: 'Lutherbrunnen', kinds: ['fountainRing'], fig: 'luther', stone: 'rosa', mat: 'dunkel', extra: 'original', stoff: 'Sandstein und Bronze' },
  'Luxemburg': { name: 'Hämmelsmarsch-Brunnen', kinds: ['fountainRing'], fig: 'blaeser', stone: 'rot', mat: 'dunkel', extra: 'original' },
  'Lübeck': { name: 'Timmermann-Brunnen', kinds: ['fountainTrough'], fig: 'vorleser', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Backstein und Bronze' },
  'Lüneburg': { name: 'Lunabrunnen', kinds: ['fountainMarket'], fig: 'luna', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Stein und Bronze' },
  'Marseille': { name: 'Fontaine du Palais Longchamp', kinds: ['fountainCascade'], fig: 'ochse', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Monterrey': { name: 'Fuente de Neptuno', kinds: ['fountainDolphin'], fig: 'neptun', stone: 'grau', mat: 'bronze', extra: 'original' },
  'Nîmes': { name: 'Fontaine Pradier', kinds: ['fountainMarket'], fig: 'nimes', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Orlando': { name: 'Linton E. Allen Memorial Fountain', kinds: ['fountainRing'], fig: 'seeauge', stone: 'basalt', mat: 'dunkel', extra: 'original' },
  'Oslo': { name: 'Vigelands Fontene', kinds: ['fountainBowls'], fig: 'traeger', stone: 'grau', mat: 'dunkel', extra: 'original' },
  'Osnabrück': { name: 'Haarmannsbrunnen', kinds: ['fountainCascade'], fig: 'bergmann', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Kalkstein und Bronze' },
  'Passau': { name: 'Wittelsbacherbrunnen', kinds: ['fountainDolphin'], fig: 'madonna', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Prag': { name: 'Kohlova kašna', kinds: ['fountainBowls'], fig: 'adler', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Regensburg': { name: 'Justitiabrunnen am Haidplatz', kinds: ['fountainMarket'], fig: 'justitia', stone: 'gelb', mat: 'stein', extra: 'gitter' },
  'Rotterdam': { name: 'Hofpleinfontein', kinds: ['fountainRing'], fig: 'fisch', stone: 'weiss', mat: 'stein', extra: 'hofplein' },
  'Saarbrücken': { name: 'Marktbrunnen St. Johann', kinds: ['fountainGothic'], fig: null, stone: 'weiss', mat: 'stein', extra: 'original' },
  'Schweinfurt': { name: 'Rossbändiger-Brunnen', kinds: ['fountainMarket'], fig: 'pferd', stone: 'muschel', mat: 'stein', extra: 'original' },
  'Schwetzingen': { name: 'Arionbrunnen', kinds: ['fountainDolphin'], fig: 'arion', stone: 'gelb', mat: 'dunkel', extra: 'original' },
  'Stade': { name: 'Fischerbrunnen', kinds: ['fountainFish'], fig: 'fischer', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Bronze und Findlinge' },
  'Stavanger': { name: 'Fontäne im Breiavatnet', kinds: ['fountainCascade'], fig: null, stone: 'rosa', mat: 'bronze', extra: 'original' },
  'Straßburg': { name: 'Fontaine de Janus', kinds: ['fountainCascade'], fig: 'janus', stone: 'rot', mat: 'dunkel', extra: 'original', stoff: 'Backstein und Bronze' },
  'Turin': { name: 'Fontana Angelica', kinds: ['fountainCascade'], fig: 'turia', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Turku': { name: 'Harmonia', kinds: ['fountainRing'], fig: 'fluke', stone: 'blaustein', mat: 'dunkel', extra: 'original', stoff: 'Stahl' },
  'Vancouver': { name: 'Jubilee Fountain', kinds: ['fountainGrand'], fig: null, stone: 'basalt', mat: 'bronze', extra: 'jubilee' },
  'Warschau': { name: 'Syrenka am Altstadtmarkt', kinds: ['fountainRing'], fig: 'syrenka', stone: 'sand', mat: 'dunkel', extra: 'original', stoff: 'Sandstein und Bronze' },
  'Wetzlar': { name: 'Eisenmarktbrunnen', kinds: ['fountainTrough'], fig: 'barbara', stone: 'blaustein', mat: 'bronze', extra: 'original', stoff: 'Granit, Eisen und Bronze' },
  'Worms': { name: 'Siegfriedbrunnen', kinds: ['fountainTempel'], fig: 'ritter', stone: 'weiss', mat: 'stein', extra: 'original' },
  'Überlingen': { name: 'Bodenseereiter', kinds: ['fountainMarket'], fig: 'pferd', stone: 'grau', mat: 'stein', extra: 'original', stoff: 'Kunststein' },
  'Berchtesgaden': { name: 'Löwe am Marktbrunnen', kinds: ['fountainMarket'], fig: 'wappenloewe', stone: 'weiss', mat: 'stein', extra: 'original', stoff: 'Marmor' },
  'Funchal': { name: 'Chafariz da Praça do Município', kinds: ['fountainBowls'], fig: 'armillarsphaere', stone: 'basalt', mat: 'stein', extra: 'municipio', stoff: 'Naturstein' },
  'Konstanz': { name: 'Kaiserbrunnen', kinds: ['fountainFrog'], fig: 'pferd', stone: 'grau', mat: 'dunkel', extra: 'konzil', stoff: 'Stein und Bronze' },
  'Magdeburg': { name: 'Brunnen am Ulrichplatz', kinds: ['fountainRing'], fig: 'duesenkranz', stone: 'sand', mat: 'dunkel', extra: 'ulrichplatz', stoff: 'Stein und Metall' },
  'Miami': { name: 'Bayside-Brunnen', kinds: ['fountainSphere'], fig: 'engel', stone: 'weiss', mat: 'dunkel', extra: 'bayside', stoff: 'Stein und Metall' },
  'Monaco': { name: 'Fontaine de la place d’Armes', kinds: ['fountainCube'], fig: 'steinkugel', stone: 'weiss', mat: 'dunkel', extra: 'armes', stoff: 'Stein und Metall' },
  'Ravensburg': { name: 'Rutenbrunnen', kinds: ['fountainTrough'], fig: 'rutenkind', stone: 'grau', mat: 'dunkel', extra: 'ruten', stoff: 'Stein und Metall' },
  'Santa Monica': { name: 'Trinkbrunnen am Pier', kinds: ['fountainPump'], fig: null, stone: 'sand', extra: 'pier' },
  'Wilhelmshaven': { name: 'Wasserspiel am Theaterplatz', kinds: ['fountainRing'], fig: 'ablaufrost', stone: 'grau', mat: 'dunkel', extra: 'theaterplatz', stoff: 'Pflaster und Metall' },
  'Zürich': { name: 'Münsterhofbrunnen', kinds: ['fountainMarket'], fig: null, stone: 'gelb', extra: 'muensterhof', stoff: 'Stein und Metall',
    fest: { zeit: 'ostern', name: 'Rosenbrunnen', fig: null } },
  'Arona': { name: 'Wassermusik von Las Américas', kinds: ['fountainRing'], fig: null, stone: 'weiss', extra: 'musikinsel', stoff: 'Stein und Metall' },
  'Rostock': { name: 'Brunnen der Lebensfreude', kinds: ['fountainRing'], fig: 'familie', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Pflaster und Bronze' },
  'Detroit': { name: 'James Scott Memorial Fountain', kinds: ['fountainBowls'], fig: 'putto', stone: 'weiss', mat: 'stein', extra: 'original', stoff: 'Marmor' },
  'Palermo': { name: 'Fontana Pretoria', kinds: ['fountainGrand'], fig: 'herzog', stone: 'weiss', mat: 'stein', extra: 'pretoria' },
  'Dublin': { name: 'Anna Livia', kinds: ['fountainRing'], fig: 'livia', stone: 'muschel', mat: 'dunkel', extra: 'original', stoff: 'Stein und Bronze' },
  'Valencia': { name: 'Fuente del Turia', kinds: ['fountainMarket'], fig: 'turia', stone: 'travertin', mat: 'dunkel', extra: 'original' },
  Erlensee: { name: 'Dorfbrunnen von 1699', kinds: ['fountainWell'], fig: null, stone: 'rot', extra: 'original' },
  'Bad Vilbel': { name: 'Friedrich-Karl-Sprudel', kinds: ['fountainTempel'], fig: 'quelle', stone: 'weiss', mat: 'stein', extra: 'original' },
  Hamburg: { name: 'Alsterfontäne', kinds: ['fountainRing'], fig: null, stone: 'blaustein', extra: 'original', stoff: 'Stahl' },
  'Halle an der Saale': { name: 'Fontäne auf der Ziegelwiese', kinds: ['fountainRing'], fig: null, stone: 'basalt', extra: 'hochstrahl' },
  Paris: { name: 'Wallace-Brunnen', kinds: ['fountainWallace'], fig: null, stone: 'sand' },
  Koblenz: { name: 'Schängelbrunnen', kinds: ['fountainMarket'], fig: 'schaengel', stone: 'basalt', mat: 'bronze', extra: 'original' },
  Heidelberg: { name: 'Herkulesbrunnen am Markt', kinds: ['fountainMarket'], fig: 'herkules', stone: 'rot', mat: 'stein', extra: 'original' },
  'Freiburg im Breisgau': { name: 'Fischbrunnen am Münster', kinds: ['fountainGothic'], fig: null, stone: 'rot' },
  Danzig: { name: 'Neptun am Langen Markt', kinds: ['fountainBowls'], fig: 'neptun', stone: 'grau', mat: 'dunkel', extra: 'original', figOpt: { schraeg: true } },
  Görlitz: { name: 'Neptun vom Untermarkt', kinds: ['fountainMarket'], fig: 'neptun', stone: 'muschel', mat: 'stein', extra: 'original' },
  Flensburg: { name: 'Neptun vom Nordermarkt', kinds: ['fountainMarket'], fig: 'neptun', stone: 'grau', mat: 'dunkel', extra: 'original' },
  Bremen: { name: 'Neptun am Domshof', kinds: ['fountainRing'], fig: 'neptun', stone: 'grau', mat: 'dunkel', extra: 'original', stoff: 'Granit und Bronze' },
  Wuppertal: { name: 'Jubiläumsbrunnen', kinds: ['fountainBowls'], fig: 'neptun', stone: 'rot', mat: 'stein', extra: 'original' },
  Erfurt: { name: 'Minervabrunnen', kinds: ['fountainMarket'], fig: 'minerva', stone: 'sand', mat: 'stein', extra: 'original' },
  Dresden: { name: 'Friedensbrunnen', kinds: ['fountainMarket'], fig: 'bellona', stone: 'gelb', mat: 'stein', extra: 'original' },
  Würzburg: { name: 'Frankoniabrunnen', kinds: ['fountainMarket'], fig: 'frankonia', stone: 'weiss', mat: 'dunkel', extra: 'original' },
  Trier: { name: 'Petrusbrunnen', kinds: ['fountainMarket'], fig: 'petrus', stone: 'weiss', mat: 'bunt', extra: 'original', stoff: 'bemalter Sandstein' },
  Eisenach: { name: 'Georgsbrunnen', kinds: ['fountainFrog'], fig: 'georg', stone: 'sand', mat: 'gold', extra: 'original' },
  Bayreuth: { name: 'Markgrafenbrunnen', kinds: ['fountainMarket'], fig: 'pferd', stone: 'sand', mat: 'stein', extra: 'original' },
  Leipzig: { name: 'Mendebrunnen', kinds: ['fountainObelisk'], fig: 'pferd', stone: 'rosa', mat: 'dunkel', extra: 'original' },
  Düsseldorf: { name: 'Radschlägerbrunnen', kinds: ['fountainRing'], fig: 'radschlaeger', stone: 'muschel', mat: 'dunkel', extra: 'original', stoff: 'Stein und Bronze' },
  Basel: { name: 'Fasnachtsbrunnen', kinds: ['fountainRing'], fig: 'zahnrad', stone: 'sand', mat: 'dunkel', extra: 'original', stoff: 'Eisen und Asphalt' },
  Helsinki: { name: 'Havis Amanda', kinds: ['fountainMarket'], fig: 'grazie', stone: 'rot', mat: 'bronze', extra: 'original', stoff: 'roter Granit und Bronze' },
  'New York City': { name: 'Bethesda Fountain', kinds: ['fountainBowls'], fig: 'engel', stone: 'muschel', mat: 'dunkel', extra: 'original', figOpt: { weit: true } },
  London: { name: 'Trafalgar Fountain', kinds: ['fountainBowls'], fig: null, stone: 'grau', extra: 'original', stoff: 'Granit und Bronze' },
  Vatikanstadt: { name: 'Madernos Brunnen', kinds: ['fountainFish'], fig: null, stone: 'travertin', extra: 'petersplatz' },
  Seattle: { name: 'International Fountain', kinds: ['fountainJets'], fig: null, stone: 'sand', extra: 'kuppel' },
  Barcelona: { name: 'Font Màgica', kinds: ['fountainRing'], fig: null, stone: 'travertin', extra: 'original', stoff: 'Naturstein' },
  Jerewan: { name: 'Singende Fontänen', kinds: ['fountainRing'], fig: null, stone: 'rosa', extra: 'musik' },
  'Los Angeles': { name: 'Dancing Fountain', kinds: ['fountainRing'], fig: null, stone: 'muschel', extra: 'tanz', stoff: 'Stein und Metall' },
  Mannheim: { name: 'Fontänen am Wasserturm', kinds: ['fountainRing'], fig: null, stone: 'gelb', extra: 'original' },
  Mailand: { name: 'Fontana del Castello', kinds: ['fountainBowls'], fig: null, stone: 'muschel', extra: 'original', stoff: 'Naturstein' },
  Nizza: { name: 'Fontaine du Soleil', kinds: ['fountainMarket'], fig: 'apollo', stone: 'weiss', mat: 'stein', extra: 'original' },
  Montpellier: { name: 'Les Trois Grâces', kinds: ['fountainMarket'], fig: 'nymphe', stone: 'travertin', mat: 'stein', extra: 'original', stoff: 'Marmor' },
  'San Francisco': { name: 'Vaillancourt Fountain', kinds: ['fountainRing'], fig: null, stone: 'rot', extra: 'original', stoff: 'Beton' },
  Houston: { name: 'Waterwall', kinds: ['fountainCascade'], fig: null, stone: 'weiss', extra: 'original', stoff: 'Beton und Ziegel' },
  'Fort Worth': { name: 'Active Pool', kinds: ['fountainCascade'], fig: null, stone: 'grau', extra: 'stufen' },
  Portland: { name: 'Keller Fountain', kinds: ['fountainCascade'], fig: null, stone: 'sand', extra: 'original', stoff: 'Beton' },
  Stockholm: { name: 'Sergelfontänen', kinds: ['fountainObelisk'], fig: null, stone: 'grau', extra: 'original' },
  Bensheim: { name: 'Georg am Markt', kinds: ['fountainFrog'], fig: 'georg', stone: 'rot', mat: 'stein', extra: 'original' },
  Darmstadt: { name: 'Obelisk am Markt', kinds: ['fountainObelisk'], fig: null, stone: 'rot', extra: 'original' },
  Ludwigsburg: { name: 'Herzogsbrunnen', kinds: ['fountainMarket'], fig: 'herzog', stone: 'gelb', mat: 'stein', extra: 'original', stoff: 'Gusseisen und Sandstein' },
  Hannover: { name: 'Große Fontäne Herrenhausen', kinds: ['fountainRing'], fig: null, stone: 'sand', extra: 'original' },
  Potsdam: { name: 'Große Fontäne Sanssouci', kinds: ['fountainRing'], fig: 'nymphe', stone: 'weiss', mat: 'stein', extra: 'sanssouci' },
  Weimar: { name: 'Fontäne am Belvedere', kinds: ['fountainBowls'], fig: null, stone: 'weiss', extra: 'original' },
  'Frankfurt am Main': { name: 'Gerechtigkeitsbrunnen', kinds: ['fountainMarket'], fig: 'justitia', stone: 'rot', mat: 'dunkel', extra: 'original', figOpt: { binde: false } }, // ohne Augenbinde wie das Original
  // (die Berner Justitia trägt auf den Fotos ein blaues Kleid mit Gold)
  Bern: { name: 'Berner Gerechtigkeitsbrunnen', kinds: ['fountainMarket'], fig: 'justitia', stone: 'grau', mat: 'bunt', crest: [0x3b62a8, 0xe0b040], extra: 'original' },
  'Brüssel': { name: 'Manneken Pis', kinds: ['fountainMarket'], fig: 'manneken', stone: 'grau', mat: 'bronze', extra: 'original' },
  Genf: { name: 'Jet d’eau', kinds: ['fountainRing'], fig: null, stone: 'grau', extra: 'original' },
  Wien: { name: 'Hochstrahlbrunnen', kinds: ['fountainGrand', 'fountainRing'], fig: null, stone: 'grau', extra: 'original' },
  Wiesbaden: { name: 'Kochbrunnen', kinds: ['fountainPilz'], fig: null, stone: 'rot', extra: 'original', stoff: 'Granit und Sinter' },
  'Kassel': { name: 'Kaskaden am Herkules', kinds: ['fountainMarket'], fig: 'herkules', stone: 'basalt', mat: 'dunkel', extra: 'bergpark', stoff: 'Stein und Metall' },
  Chicago: { name: 'Buckingham-Brunnen', kinds: ['fountainBowls'], fig: 'pferd', stone: 'rosa', extra: 'original' },
  Aachen: { name: 'Karlsbrunnen', kinds: ['fountainBowls', 'fountainMarket'], fig: 'kaiser', stone: 'blaustein', mat: 'bronze', extra: 'original', stoff: 'Blaustein und Bronze' },
  Bamberg: { name: 'Gabelmann', kinds: ['fountainMarket'], fig: 'neptun', stone: 'gelb', mat: 'stein', extra: 'original', figOpt: { eisengabel: true } },
  Berlin: { name: 'Neptunbrunnen', kinds: ['fountainGrand'], fig: 'neptun', stone: 'rosa', mat: 'dunkel', extra: 'original' },
  Braunschweig: { name: 'Eulenspiegelbrunnen', kinds: ['fountainMarket'], fig: 'narr', stone: 'sand', mat: 'bronze', extra: 'original', figOpt: { sitzt: true } },
  'Köln': { name: 'Heinzelmännchenbrunnen', kinds: ['fountainMarket', 'fountainBowls'], fig: 'heinzel', stone: 'sand', mat: 'stein', extra: 'original' },
  Mainz: { name: 'Marktbrunnen', kinds: ['fountainGothic', 'fountainMarket'], fig: 'madonna', stone: 'rot', mat: 'stein', extra: 'original' },
  'München': { name: 'Fischbrunnen', kinds: ['fountainMarket', 'fountainBowls'], fig: 'fisch', stone: 'grau', mat: 'dunkel', extra: 'original' },
  Stuttgart: { name: 'Galateabrunnen', kinds: ['fountainMarket', 'fountainBowls'], fig: 'nymphe', stone: 'weiss', mat: 'dunkel', extra: 'original' },
  Salzburg: { name: 'Residenzbrunnen', kinds: ['fountainDolphin'], fig: 'pferd', stone: 'weiss', mat: 'stein', extra: 'original' },
  // Valletta: drei Tritonen aus Bronze (zwei sitzen, einer kniet) tragen auf einem Sockel aus Seetang eine große runde
  // Schale, darunter konzentrische Becken aus Travertin (Vincent Apap, 1959; https://en.wikipedia.org/wiki/Tritons%27_Fountain).
  // Gebaut auf der Grundfläche des Schalenbrunnens (extra, fountains.js), ohne Ortsfigur: die Tritonen sind die Figuren
  Valletta: { name: 'Tritonenbrunnen', kinds: ['fountainBowls'], fig: null, stone: 'travertin', mat: 'bronze', extra: 'tritonen' },
  'Hanau': { name: 'Hanauer Marktbrunnen', kinds: ['fountainWell'], fig: 'sparren', stone: 'rot', mat: 'bunt', extra: 'hanauerMarkt', stoff: 'Sandstein', crest: [0xc8322d, 0xf2c230] },
  Kopenhagen: { name: 'Gefionbrunnen', kinds: ['fountainBowls', 'fountainRing'], fig: 'ochse', stone: 'grau', mat: 'dunkel', extra: 'original' },
  Rom: { name: 'Trevi-Brunnen', kinds: ['fountainDolphin'], fig: 'oceanus', stone: 'travertin', mat: 'stein', extra: 'trevi' },
};

// Was der Ort ist (Steckbrief-Zeile, Name) → Figuren mit Gewicht. Ein Wortteil gilt nicht, wo er etwas anderes meint:
// der Erzbischof (Narbonne) ist kein Erz, Kupferdächer und Kupfertürme (Stockholm, Kopenhagen) sind kein Kupferbergbau
// (Audit 11 R44-P2; tools/brunnentexte-test.mjs prüft die Wörter aller Steckbriefe gegen FALSCHE_FREUNDE). Ebenso sind
// Glasbauten, Glastürme und Glaserker (Eschborn, Vancouver, Houston, Bilbao) Bauweise, keine Glashütte, der Autohof
// (Geiselwind) ist keine Autoindustrie, Burg Stahleck (Bacharach) kein Stahlwerk, die Waldenser (Walldorf) kein Wald,
// die Main Street (Bay Lake) nicht der Main, die Art-déco-Türme (Detroit) keine Stadtbefestigung, „südlich von Bergen“
// (Halhjem) sind keine Berge und die „Königin der Hanse“ (Lübeck) keine Königin (Code-Audit 11 R45-D1, 20.12.2026:
// Eschborn bekam einen Zahnradbrunnen, Vancouver und Geiselwind einen Schmied, Walldorf den Bären, Halhjem den Hirsch)
// Was nur der Text davor ausnimmt, steht in NICHT_GEMEINT, nicht als Rückblick (?<!…) in RULES.
export const RULES = [
  [/Zeche|Bergbau|Bergmann|Bergstadt|\bErz(?!bisch)|Kohle|Silber|Kupfer(?!dach|dächer|türm)|Revier|Schacht|Saline|Salz/, { bergmann: 6, schmied: 1.5, zahnrad: 1 }],
  [/Wein|Winzer|Reben|Riesling|Sekt/, { winzer: 6, engel: 1 }],
  [/Hanse|Kogge/, { kogge: 6, anker: 2 }],
  [/Hafen|Schiff|Werft|Küste|Meer|Ostsee|Nordsee|Insel|Strand|Leuchtturm/, { anker: 3, fischer: 2.5, kogge: 1.5, fisch: 1.5, neptun: 1 }],
  [/Fluss|Ufer|Fähre|\bMain\b(?! Street)|Rhein|Donau|Elbe|Mosel|Lahn|Neckar|Weser|Fulda|Kinzig|Saale|Ruhr|Isar|\bInn\b|Havel|Spree|Oder|\bSee\b/, { fischer: 1.6, waescherin: 1.4, fisch: 1.2, neptun: 0.6 }],
  [/Burg|Ritter|Festung|Stadtmauer|Wehr|Türme|Tore|Zitadelle/, { ritter: 3, loewe: 1, adler: 1 }],
  [/Kloster|Abtei|\bDom\b|Bischof|Stift|Wallfahrt|Mönch|Bonifatius|Kirche|Kathedrale/, { moench: 3, madonna: 2.5, engel: 1.5 }],
  [/Kaiser|König(?!in der)|Pfalz|Residenz|Schloss|Fürst|Herzog|Graf|Krönung/, { kaiser: 3, krone: 2, loewe: 1.5, adler: 1.5, pferd: 1 }],
  [/Reichsstadt|Rathaus|Gericht|Recht/, { justitia: 2.5, adler: 1 }],
  [/Universit|Gelehrt|Hochschule|Studenten/, { gelehrter: 5, globus: 1.5 }],
  [/\bKur|Heilbad|Therm|Quelle|Sole|Bäder|\bBad\b/, { nymphe: 4, engel: 1 }],
  [/Markt|Handel|Messe|Kaufleute|Händler|Krämer/, { marktfrau: 2.5, justitia: 1, globus: 1 }],
  [/Industrie|Fabrik|Stahl(?!eck)|Textil|\bGlas(?!bau|türm|erker)|Porzellan|\bAuto(?!hof|bahn)|\bWerke?\b|Hütte|Chemie|Weber/, { zahnrad: 3, schmied: 2.5 }],
  [/Bauern|Dorf|Obst|Felder|Börde|Landwirtschaft|Höfe|Acker|Weiden|Wiesen|\bHof\b/, { bauer: 2, hahn: 2, ochse: 1.2, gans: 1.2, storch: 1 }],
  [/Wald(?!enser)|Spessart|Vogelsberg|Rhön|Harz|Gebirge|Taunus|Odenwald|Eifel|Hunsrück|Schwarzwald|Alpen|Berge|Jagd/, { hirsch: 3, baer: 1.5 }],
  [/Grimm|Märchen|Rotkäppchen|Schwalm|Dornröschen/, { rotkaeppchen: 6 }],
  [/Fasnacht|Fastnacht|Karneval|Narr|Eulenspiegel/, { narr: 5 }],
  [/Storch/, { storch: 5 }],
];
/**
 * Wendungen, in denen ein Regelwort nur wegen des Texts davor etwas anderes meint („südlich von Bergen“: die Stadt;
 * die Art-déco-Türme: Hochhäuser). Sie werden vor den Regeln gleich lang mit Leerzeichen überschrieben (regelText).
 * Ein Rückblick (?<!…) in RULES ginge auch, aber den versteht Safari erst ab 16.4 – das Spiel läuft ab Safari 16.0
 * (build.mjs target), und esbuild macht daraus ein new RegExp(…), das dort beim Laden wirft: Kein Modul lief, das
 * Ladebild stand für immer (Code-Audit 11 R46-D1, 20.12.2026; tools/mindestbrowser-test.mjs).
 */
export const NICHT_GEMEINT = /von Berge|Art-déco-Türme/g;
/** Der Text, auf den die Regeln schauen: t ohne die Wendungen aus NICHT_GEMEINT (gleich lang, Stellen bleiben). */
export const regelText = (t) => t.replace(NICHT_GEMEINT, (m) => ' '.repeat(m.length));
// was jeder Ort bekommen kann, je Größe (wenig Gewicht: die Regeln des Steckbriefs gehen vor)
const POOL = {
  dorf: { hahn: 1, gans: 1, storch: 0.8, bauer: 1, ochse: 0.7, baer: 0.8, fisch: 0.6, marktfrau: 0.4, heinzel: 0.4 },
  klein: { marktfrau: 1, loewe: 1, baer: 1, hahn: 0.6, engel: 0.7, madonna: 0.6, zirbel: 0.6, fisch: 0.5, ritter: 0.5, narr: 0.3, heinzel: 0.3 },
  stadt: { loewe: 1, adler: 0.9, neptun: 0.8, justitia: 0.8, kaiser: 0.6, globus: 0.6, zirbel: 0.8, krone: 0.6, pferd: 0.6, marktfrau: 0.6, engel: 0.5 },
  gross: { loewe: 1, adler: 1, neptun: 1, justitia: 0.9, kaiser: 0.8, globus: 0.8, zirbel: 0.6, krone: 0.8, pferd: 0.8, herkules: 0.5 },
};
// im Ausland: nichts Deutsches wie Bergmann (außer der Steckbrief sagt es), dafür mehr Mittelmeer und Norden
const ABROAD = {
  med: { neptun: 1.5, engel: 1.5, fisch: 1, nymphe: 1, zirbel: 0.8, loewe: 0.8 },
  levante: { globus: 1, loewe: 1, zirbel: 1, fisch: 0.8 },
  nordic: { anker: 1.5, kogge: 1, fischer: 1.2, hirsch: 1 },
  dutch: { anker: 1, fischer: 1, kogge: 0.8, storch: 1, hahn: 0.6 },
  british: { loewe: 1.5, krone: 1, adler: 0.6, pferd: 0.8 },
  american: { adler: 1.5, globus: 1, pferd: 1, baer: 1 },
  japanese: { fisch: 1.5, hahn: 0.7, hirsch: 1.2, globus: 0.5 },
  haussmann: { nymphe: 1, neptun: 1, globus: 0.8, loewe: 0.6 },
  kolonial: { fisch: 1, anker: 1, engel: 1, globus: 0.8 },
  altstadt: { loewe: 1, adler: 1, ritter: 0.8, madonna: 0.8, kaiser: 0.6 },
};
/** Figuren, die im Ausland nur stehen, wenn der Steckbrief sie nennt. */
export const NOT_ABROAD = new Set(['bergmann', 'heinzel', 'rotkaeppchen', 'narr', 'storch', 'gelehrter']);

// Steine nach den Fassadenfarben des Orts (Paletten aus steckbrief.js WALLS) und nach der Bauweise
const WALL_STONE = [
  ['sandrot', 'rot', 4], ['sandgelb', 'gelb', 3], ['blaustein', 'blaustein', 4], ['backstein', 'backstein', 2], ['klinker', 'backstein', 2],
  ['gelbklinker', 'gelb', 1.5], ['kalkstein', 'muschel', 3], ['haussmann', 'weiss', 2.5], ['tuff', 'rosa', 3], ['mittelmeer', 'travertin', 2],
  ['terrakotta', 'travertin', 1.5], ['lehm', 'gelb', 2], ['bad', 'weiss', 2], ['schiefer', 'grau', 1.5], ['ddr', 'grau', 1.5], ['grau', 'grau', 1],
];
const LOOK_STONE = {
  default: { sand: 1.5, gelb: 0.6, grau: 0.5 }, fachwerk: { sand: 1.5, rot: 0.8, gelb: 0.8 }, schiefer: { grau: 1.5, basalt: 0.6, sand: 0.6 },
  kurort: { weiss: 1.5, sand: 1 }, gruenderzeit: { sand: 1, gelb: 0.8, grau: 0.8, weiss: 0.5 }, sandstein: { rot: 2, gelb: 0.8 },
  brick: { backstein: 1.5, grau: 0.8 }, alpine: { grau: 1.5, weiss: 0.6 }, barock: { gelb: 1, sand: 1, weiss: 0.8 },
  platte: { grau: 1.5, weiss: 0.5 }, nachkrieg: { grau: 1.2, sand: 0.8 }, baeder: { weiss: 1.5 }, schwarzwald: { rot: 1.2, grau: 0.8 },
  dutch: { backstein: 1.5, grau: 0.6 }, med: { travertin: 1.5, muschel: 1 }, nordic: { grau: 1.5, backstein: 0.6 },
  british: { grau: 1, gelb: 1, sand: 0.8 }, american: { grau: 1.2, rosa: 0.8 }, japanese: { grau: 1.5 }, haussmann: { weiss: 1.5, sand: 0.8 },
  laube: { grau: 1, sand: 1 }, levante: { muschel: 1.5, gelb: 1 }, kolonial: { weiss: 1, travertin: 1 }, altstadt: { sand: 1, gelb: 1, rot: 0.6 },
};
// Basaltland: Vogelsberg, Rhön und Eifel
const BASALT_BOX = [{ s: 50.35, n: 50.75, w: 8.85, e: 10.15 }, { s: 50.1, n: 50.45, w: 6.4, e: 7.2 }];

// Wappenfarben, wo der Steckbrief keine Stadtfarben kennt
const TINCTURES = [[0xd8453a, 0xfaf7f0], [0x3f6fb8, 0xfaf7f0], [0xf2c230, 0x2f2a28], [0x4f9a5a, 0xfaf7f0], [0xd8453a, 0xf2c230], [0x3f6fb8, 0xf2c230], [0x2f2a28, 0xfaf7f0], [0xd8453a, 0x3f6fb8]];

const u01 = (s) => (hashKey(s) + 0.5) / 4294967296;
const bump = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);

function figureWeights(place) {
  const pr = profileOf(place);
  const size = sizeOf(place.pop ?? 0);
  const home = (place.cc ?? 'DE') === 'DE';
  // die Zeile des Steckbriefs (der Ortsname nur, wenn er „Bad …“ heißt: Fulda heißt nach dem Fluss, ist aber keine Fischerstadt)
  const text = regelText(`${pr.note}${/^Bad /.test(place.name) ? ' Bad' : ''}`);
  const w = new Map();
  for (const [re, figs] of RULES) if (re.test(text)) for (const [f, v] of Object.entries(figs)) bump(w, f, v);
  for (const [f, v] of Object.entries(POOL[size])) bump(w, f, v * 0.6);
  if (!home) {
    // Japan: nur, was dort hingehört (Karpfen, die Hirsche von Nara, Hahn, Kugel)
    if (pr.looks[0][0] === 'japanese') return new Map(Object.entries(ABROAD.japanese).map(([f, v]) => [f, v * v]));
    for (const [look, share] of pr.looks) for (const [f, v] of Object.entries(ABROAD[look] ?? {})) bump(w, f, v * share * 2);
    for (const f of NOT_ABROAD) if (!RULES.some(([re, figs]) => figs[f] && re.test(regelText(pr.note)))) w.delete(f);
  }
  // Hessen und die Schwalm: Grimms Märchen
  if (home && (place.lat ?? 0) > 50.2 && (place.lat ?? 0) < 51.4 && (place.lon ?? 0) > 8.3 && (place.lon ?? 0) < 10 && size !== 'gross') bump(w, 'rotkaeppchen', 0.35);
  for (const f of ONLY_REAL) w.delete(f);
  // quadriert: was der Steckbrief klar sagt (Zeche, Wein, Hanse …), setzt sich deutlich durch
  for (const [f, v] of w) w.set(f, v * v);
  return w;
}

function stoneWeights(place) {
  const pr = profileOf(place);
  const w = new Map();
  const walls = new Set(pr.walls);
  for (const [pal, stone, v] of WALL_STONE) if (WALLS[pal].some((c) => walls.has(c))) bump(w, stone, v);
  for (const [look, share] of pr.looks) for (const [s, v] of Object.entries(LOOK_STONE[look] ?? { sand: 1 })) bump(w, s, v * share * 1.5);
  if (BASALT_BOX.some((b) => place.lat > b.s && place.lat < b.n && place.lon > b.w && place.lon < b.e)) bump(w, 'basalt', 4);
  if (!w.size) bump(w, 'sand', 1);
  // eine kleine Chance für jeden Stein, damit sich immer eine freie Kombination findet
  for (const s of Object.keys(STONES)) bump(w, s, 0.04);
  return w;
}

function kindWeights(place, size) {
  const w = new Map(fountainChoices(place, size));
  // eine feste Art (Rom, Tokio, Osaka, Baden-Baden) allein
  const own = ownKind(place, size);
  return own ? new Map([[own, 1]]) : w;
}

/** Fassung der Figur nach Figur und Bauweise. */
function matOf(place, fig) {
  const pr = profileOf(place);
  const look = pr.looks[0][0];
  const h = u01('Fassung ' + (place.key ?? place.name));
  if (['krone', 'zirbel', 'globus'].includes(fig)) return h < 0.8 ? 'gold' : 'bronze';
  if (['anker', 'zahnrad'].includes(fig)) return 'dunkel';
  if (['kogge', 'hahn', 'storch', 'gans', 'rotkaeppchen', 'heinzel', 'narr'].includes(fig)) return h < 0.75 ? 'bunt' : 'bronze';
  if ((place.cc === 'CH' || ['fachwerk', 'alpine', 'schwarzwald'].includes(look)) && h < 0.6) return 'bunt';
  if (['barock', 'kurort', 'baeder'].includes(look) && h < 0.5) return 'gold';
  if (['madonna', 'engel', 'nymphe', 'moench'].includes(fig) && h < 0.45) return 'stein';
  if (['platte', 'nachkrieg', 'brick'].includes(look) && h < 0.5) return 'dunkel';
  return h < 0.12 ? 'gold' : h < 0.2 ? 'stein' : 'bronze';
}

function crestOf(place) {
  const pr = profileOf(place);
  if (pr.flag) return pr.flag.slice();
  return TINCTURES[hashKey('Wappen ' + (place.key ?? place.name)) % TINCTURES.length].slice();
}

/**
 * Bauform innerhalb der Art (die Arten mit dem meisten Orten): achteckig oder rund, Säule niedrig bis hoch, wie viele
 * Röhren und woraus sie kommen (Speier: schlichtes Eisenrohr, Messingrohr oder Löwenmaul). Nur Zierde, beim Ausschluss
 * von Doppelten zählt sie nicht mit. Ein berühmter Brunnen (real) behält seine schlichte Form: Was er nicht hat, bekommt
 * er auch nicht angedichtet.
 */
function formOf(key, kind, real = false) {
  const u = (s) => u01('Form ' + s + ' ' + key);
  if (kind === 'fountainMarket') {
    const form = { oct: u('eck') < 0.45, ch: [2.8, 3.1, 3.3, 3.6][Math.floor(u('hoch') * 4)], spouts: [3, 4, 4, 6][Math.floor(u('rohr') * 4)] };
    if (!real) form.speier = SPEIER[Math.floor(u('speier') * SPEIER.length)];
    return form;
  }
  if (real) return null;
  if (kind === 'fountainBowls') return { oct: u('eck') < 0.4, faeden: [5, 6, 8, 10][Math.floor(u('fall') * 4)] };
  if (kind === 'fountainRing') return { boegen: [6, 8, 10, 12, 16][Math.floor(u('bogen') * 5)], versetzt: u('hoch') < 0.5 };
  if (kind === 'fountainJets') return { muster: Math.floor(u('feld') * 7) };
  return null;
}
/** Woraus die Röhren des Marktbrunnens kommen (brunnen-familie1.js marketFountain). */
export const SPEIER = ['rohr', 'messing', 'loewe', 'loewe'];

/**
 * Zierden: was am und um den Hauptbrunnen dazukommt (der Besitzer am 08.12.2026: „Sorge bitte für noch mehr Details
 * und Varianz bei den Brunnen. Bau diese Details auch in die Beschreibungen bei BrunnenTV ein.“). Gebaut in
 * brunnen-zier.js, besprochen in game/brunnentexte.js ZIER. Je Zierde die Arten, an die sie passt (Becken, Platz rund
 * um den Brunnen), und ob sie nur in deutschsprachigen Orten steht (Schild mit deutscher Aufschrift).
 *   gitter     schmiedeeisernes Gitter rund ums Becken, vorn offen
 *   blumen     Blumenkästen außen am Beckenrand
 *   laternen   zwei Kandelaber hinter dem Brunnen
 *   poller     Steinpoller mit Ketten am Rand des Pflasters, vorn offen
 *   masken     Löwenmasken rundum außen am Becken
 *   tafel      Bronzetafel mit dem Namen des Brunnens auf einem Steinpfosten
 *   trinkwasser Emailleschild „Kein Trinkwasser“ an einem Pfosten
 */
const BECKEN = ['fountainMarket', 'fountainBowls', 'fountainGothic', 'fountainObelisk', 'fountainDolphin', 'fountainFrog', 'fountainGoose', 'fountainFish', 'fountainRing'];
const PLATZ = ['fountainMarket', 'fountainBowls', 'fountainGothic', 'fountainObelisk', 'fountainDolphin', 'fountainFrog', 'fountainGoose', 'fountainFish', 'fountainRing', 'fountainWell', 'fountainCube', 'fountainLion', 'fountainSphere', 'fountainWood', 'fountainPump', 'fountainCascade'];
const SCHILD = [...PLATZ, 'fountainPond', 'fountainGrand', 'fountainWallace', 'fountainJets', 'fountainBamboo', 'fountainTrough', 'fountainTempel', 'fountainStar', 'fountainPilz'];
export const ZIERDEN = {
  gitter: { kinds: [...BECKEN, 'fountainWell'], w: 1 },
  blumen: { kinds: BECKEN.filter((k) => k !== 'fountainRing'), w: 1.2 },
  laternen: { kinds: PLATZ.filter((k) => k !== 'fountainSphere'), w: 0.85 },
  poller: { kinds: PLATZ.filter((k) => !['fountainSphere', 'fountainFrog', 'fountainFish', 'fountainGoose', 'fountainCascade'].includes(k)), w: 0.9 },
  masken: { kinds: BECKEN.filter((k) => !['fountainObelisk', 'fountainGothic'].includes(k)), w: 1 },
  tafel: { kinds: SCHILD, w: 0.7 },
  trinkwasser: { kinds: SCHILD, w: 0.8, de: true },
};
// Was nicht zusammen an einen Brunnen gehört: zwei Absperrungen, zwei Schilder auf demselben Platz, ein Schild im
// Gitter, Gitter vor den Blumenkästen, Kästen über den Masken
const ZIER_PAAR = [['gitter', 'poller'], ['tafel', 'trinkwasser'], ['gitter', 'blumen'], ['gitter', 'tafel'], ['gitter', 'trinkwasser'], ['masken', 'blumen']];
const DEUTSCH = new Set(['DE', 'AT', 'CH', 'LI', 'LU']);

/** Die Zierden eines Orts: zwei, mancher Ort eine oder drei; berühmte und besondere Brunnen keine. */
function zierOf(place, kind, real) {
  if (real) return [];
  const key = place.key ?? place.name;
  const de = DEUTSCH.has(place.cc ?? 'DE');
  const cand = Object.entries(ZIERDEN).filter(([, z]) => z.kinds.includes(kind) && (!z.de || de));
  cand.sort((a, b) => rank('Zier ' + key, b[0], b[1].w) - rank('Zier ' + key, a[0], a[1].w));
  const h = u01('Zierzahl ' + key);
  const n = h < 0.2 ? 1 : h < 0.75 ? 2 : 3;
  const out = [];
  for (const [z] of cand) {
    if (out.length >= n) break;
    if (ZIER_PAAR.some(([a, b]) => (a === z && out.includes(b)) || (b === z && out.includes(a)))) continue;
    out.push(z);
  }
  return out;
}

// --- die Verteilung über alle Orte --------------------------------------------------------------------------------
let TABLE = null;

/** Der Pass, der jetzt gilt: in seiner Zeit (game/festzeit.js) das Festkleid. */
const jetzt = (pass) => (pass.festkleid && istZeit(pass.festkleid.fest) ? pass.festkleid : pass);
/** Kennung eines Brunnens samt Kleid, für alles, was je Kleid anders ist: 'Birx', geschmückt 'Birx:ostern'. */
export const kleidKey = (key, pass) => (pass?.fest ? `${key}:${pass.fest}` : key);

// Die SkylineTV-LIVE-Stadt (ortsprofil.js MODELLSTADT) kam am 07.12.2026 als zusätzlicher Ort dazu: Sie nimmt an der
// Verteilung nicht teil (weder als Ort noch als Nachbar), damit kein Brunnen eines anderen Orts sich ändert; ihren
// Hauptbrunnen bekommt sie in build() zum Schluss.
const VERTEILT = () => places.filter((p) => !isModellstadt(p));

function neighbours() {
  const near = new Map();
  const all = VERTEILT();
  for (const p of all) {
    const d = all.filter((q) => q !== p).map((q) => [q, Math.hypot(q.lat - p.lat, (q.lon - p.lon) * Math.cos((p.lat * Math.PI) / 180))]);
    d.sort((a, b) => a[1] - b[1]);
    near.set(p.key, d.slice(0, 4).map(([q]) => q.key));
  }
  return near;
}

/** Gewichtete Rangfolge (Efraimidis–Spirakis): log(u)/w, je größer, desto eher. */
const rank = (salt, k, w) => (w > 0 ? Math.log(u01(salt + k)) / w : -Infinity);

function build() {
  const table = new Map();
  const used = new Set();
  const near = neighbours();
  // die echten Brunnen zuerst (ihr Paar aus Art, Figur und Stein ist vergeben), dann die großen Orte vor den kleinen
  const first = (p) => REAL[p.key] ? 0 : 1;
  const order = VERTEILT().sort((a, b) => first(a) - first(b) || (b.pop ?? 0) - (a.pop ?? 0) || (a.key < b.key ? -1 : 1));
  for (const p of order) table.set(p.key, choose(p, used, near, table));
  // Der Entwurf für die Modellstadt ist unabhängig von der Verteilung der realen Orte.
  for (const p of places) if (isModellstadt(p)) {
    const [fig, art, name] = ENTWUERFE[p.key];
    table.set(p.key, {
      kind: 'fountain' + art, fig, name, extra: 'mikrofon', real: false,
      stone: 'sand', mat: 'bronze', stoff: 'Sandstein und Bronze', form: null,
      mosaik: 'rauten', crest: [0x2a2a30, 0xf4efe4], zier: ['poller', 'laternen'],
    });
  }
  return table;
}

function choose(place, used = null, near = null, table = null) {
  const key = place.key ?? place.name;
  const size = sizeOf(place.pop ?? 0);
  const special = SPECIAL[key];
  const crest = crestOf(place);
  if (special) return { kind: special, fig: null, stone: 'sand', mat: 'bronze', crest, name: null, extra: null, real: true, form: null, zier: [] };
  const kinds = kindWeights(place, size);
  const real = REAL[key];
  if (real) {
    // Bei einem Vorbild zählt seine Grundfläche, auch wenn der Baustil in der Stadt sonst selten ist.
    const slot = FOUNTAIN_R[slotKind(place, size)];
    const kind = real.kinds.find((k) => FOUNTAIN_R[k] <= slot) ?? real.kinds[0];
    const stone = !real.extra && NATIVE.has(kind) ? 'sand' : real.stone;
    const pass = { kind, fig: real.fig, stone, mat: real.mat ?? 'bronze', crest: real.crest ?? crest, name: real.name, extra: real.extra ?? null, real: true, form: real.form ?? (real.extra ? null : formOf(key, kind, true)), zier: [] };
    if (real.extra) pass.ort = key;
    if (real.stoff) pass.stoff = real.stoff;
    if (real.figOpt) pass.figOpt = real.figOpt;
    if (ANKUNFT[key]) pass.ankunft = ANKUNFT[key];
    if (used) used.add(`${kind}|${real.fig}|${stone}`);
    // dieselbe Art, derselbe Stein: nur Name, Figur und Aufbau (bau, brunnen-ortsmodelle.js) sind im Festkleid anders
    if (real.fest) {
      const { zeit, name, fig, mat = pass.mat, stoff = pass.stoff } = real.fest;
      pass.festkleid = { ...pass, fest: zeit, name, fig, mat, stoff };
    }
    return pass;
  }
  const figs = figureWeights(place);
  const stones = stoneWeights(place);
  // Nachbarn (schon verteilt) meiden dieselbe Figur und dieselbe Art
  const nf = new Set();
  const nk = new Set();
  for (const q of near?.get(key) ?? []) {
    const t = table?.get(q);
    if (t) {
      nf.add(t.fig);
      nk.add(t.kind);
    }
  }
  const cand = [];
  for (const [k, wk] of kinds) {
    const rk = rank('Art ' + key, k, wk * wk * (nk.has(k) ? 0.35 : 1));
    for (const [f, wf] of figs) {
      const rf = rank('Figur ' + key, f, wf * (nf.has(f) ? 0.15 : 1));
      const st = NATIVE.has(k) ? [['sand', 1]] : [...stones];
      for (const [s, ws] of st) cand.push([rk + rf + rank('Stein ' + key, s, ws), k, f, s]);
    }
  }
  cand.sort((a, b) => b[0] - a[0]);
  // Vergebene Namen bleiben bei ihrer Kombination, auch wenn anderswo ein Vorbild dazukommt.
  // Nur falls der Entwurf nicht mehr passt, wählt der Ort wie ein neuer Karteneintrag.
  const [motiv, art, titel] = ENTWUERFE[key] ?? [];
  const entwurf = cand.find(([, k, f, s]) => f === motiv && k === 'fountain' + art && !used?.has(`${k}|${f}|${s}`));
  const pick = entwurf ?? cand.find(([, k, f, s]) => !used || !used.has(`${k}|${f}|${s}`)) ?? cand[0];
  const [, kind, fig, stone] = pick;
  if (used) used.add(`${kind}|${fig}|${stone}`);
  const name = entwurf ? titel : FIG_NAMES[fig];
  const statur = [0.86, 0.96, 1.06, 1.16][hashKey('Statue ' + key) % 4];
  const mosaik = ['rauten', 'zacken', 'streifen'][hashKey('Pflaster ' + key) % 3];
  return { kind, fig, stone, mat: matOf(place, fig), crest, name, mosaik, statur, extra: null, real: false, form: kind === 'fountainTrough' ? { rund: stone === 'rot' } : formOf(key, kind), zier: zierOf(place, kind, false) };
}

/** Pass des Hauptbrunnens eines Orts (für Orte der Karte aus der gemeinsamen Verteilung, sonst für sich gewählt), wie er jetzt dasteht. */
export function passOf(place) {
  if (!TABLE) TABLE = build();
  return jetzt(TABLE.get(place.key) ?? choose(place));
}

/** Alle Pässe, wie sie jetzt gelten (Ortskennung → Pass), für Tests und das Album. */
export function allPasses() {
  if (!TABLE) TABLE = build();
  return new Map([...TABLE].map(([key, pass]) => [key, jetzt(pass)]));
}
