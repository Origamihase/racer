// Stadt-Baukasten, Teil Vorstadt: was vor jeder Stadt ab 300.000 Einwohnern an der Zufahrt steht (Eigentümer, 24.12.2026:
// „Frankfurt am Main und andere Großstädte müssen mehr nach Großstadt aussehen“, „Ich genieße es richtig, wenn jede Stadt
// anders aussieht“, „Wenn du Städte optimierst, sieh dir bitte vorher das Original an“). Vorher fuhr man bis zur ersten
// Häuserzeile durch Wald. Vor jedem Eintrag steht, was auf Fotos der Vorstädte zu sehen ist: Wikimedia Commons,
// Bildersuche nach dem genannten Viertel, angesehen am 24.12.2026. Rein rechnerisch (ohne three.js), für vorstadt-plan.js.
//
// Ein Eintrag: { bau: Bauarten (siedlung.js) mit Anteil an der Straße in Prozent, wand: Farben der Wände (Paletten aus
//   steckbrief.js WALLS oder WAND), bunt: Farben der Balkone, Haustüren und Streifen (BUNT), dach: Farben der schrägen Dächer
//   (steckbrief.js ROOFS), baum: Straßenbaum und Abstand in Metern, gruen: Bäume zwischen den Häusern (TREES), quer: Anteil
//   der Scheiben und Zeilen, die quer zur Straße stehen, bild: Anteil ihrer Giebel mit einem Wandbild, hoch: nur die höheren
//   Häuser jeder Bauart, eng: dicht an dicht mit wenig Grün, zaun: weiße Lattenzäune, mast: Strommasten an der Straße }.
import { TREES, WALLS } from './steckbrief.js';

/** Farben für Balkone, Türen und Streifen. */
export const BUNT = {
  rot: 0xc14a3e, orange: 0xdd8342, gelb: 0xe7bd4c, ocker: 0xcb9a52, gruen: 0x5f9668, tuerkis: 0x4f9f9b, blau: 0x4b78b3, hellblau: 0x9bc0d8,
  braun: 0x87604a, rotbraun: 0x8b463a, rosa: 0xdf9fa6, weiss: 0xf3f0e8, grau: 0x9da2a5, beige: 0xd9c7a6, dunkel: 0x4f565d, mint: 0xa9cdb8,
};
/** Wandfarben, die es nur in den Vorstädten gibt (sonst die Paletten der Steckbriefe). */
export const WAND = {
  platte: [0xe6e2d8, 0xd9d6cd, 0xefece4], // gewaschener Beton, hell gestrichen
  beton: [0xc9c5bb, 0xbdb9b0, 0xd3cfc5],
  gelbklinker: WALLS.gelbklinker,
  hellblau: [0xcfdfe8, 0xbfd3df, 0xdde8ee],
  mint: [0xcfe3d4, 0xbfd8c6, 0xdcebdd],
  braun: [0xa98367, 0x9a765c, 0xb8947a], // Sichtbeton und Waschbeton in Braun
  dunkel: [0x7c7f82, 0x8a8c8d, 0x6f7376],
  pastell: [0xf3d9c8, 0xd5e4e0, 0xf5e9bd, 0xdcd9ec, 0xe9efd2, 0xf6cfc7], // San Francisco, Los Angeles
  bunt: [0x5fb8ae, 0xf0a3b2, 0xf2cf6c, 0x8fbfe0, 0xeb9468, 0xb6d889], // Kapstadt, Monterrey, Santo Domingo
};

export const VORSTADT = {
  // --- Deutschland ---
  // Nordweststadt: weiße Scheiben und Punkthäuser mit 8 bis 14 Geschossen, orange und rote Balkone, Rasen, hohe Bäume;
  // Hanauer Landstraße: Backstein und bunte Wohnhäuser mit fünf Geschossen
  'Frankfurt am Main': { bau: 'scheibeLoggia 34 turmLoggia 22 zeileFlach 16 scheibeStufe 14 zeileSattel 14', wand: 'platte weiss platte creme', bunt: 'orange rot orange weiss', dach: 'ziegel dunkelrot', baum: 'platane 11', gruen: 'gemischt', quer: 0.55 },
  // Marzahn: Plattenbauten mit elf Geschossen, Loggien in Rot, Gelb und Blau, Türme mit 18 bis 22 Geschossen
  Berlin: { bau: 'scheibeLoggia 40 turmStreif 22 scheibeRaster 24 zeileFlach 14', wand: 'platte weiss platte', bunt: 'rot gelb blau weiss', dach: 'ziegel', baum: 'linde 10', gruen: 'pappel', quer: 0.4 },
  // Barmbek: Blöcke aus dunkelrotem Klinker, vier bis fünf Geschosse, weiße Fensterrahmen, flache Dächer, Straßenbäume
  Hamburg: { bau: 'zeileFlach 58 reiheKlinker 18 scheibeRaster 14 turmLoggia 10', wand: 'klinker klinker backstein', bunt: 'weiss gruen weiss', dach: 'schiefer anthrazit', baum: 'linde 9', gruen: 'linde', quer: 0.35 },
  // Neuperlach: hohe weiße Scheiben hinter Rasen und dichten Bäumen
  München: { bau: 'scheibeBand 40 scheibeStufe 22 zeileSattel 26 turmLoggia 12', wand: 'weiss weiss creme', bunt: 'weiss ocker weiss gruen', dach: 'ziegel biber', baum: 'ahorn 11', gruen: 'gemischt', quer: 0.6 },
  // Chorweiler: gestaffelte Hochhäuser in Grauweiß mit gelben, ockerfarbenen und orangen Teilen
  Köln: { bau: 'scheibeStufe 46 turmLoggia 22 zeileSattel 20 zeileFlach 12', wand: 'platte grau platte weiss', bunt: 'gelb ocker orange gelb', dach: 'dunkelrot anthrazit', baum: 'platane 12', gruen: 'gemischt', quer: 0.45 },
  // Bilk, Unterrath: cremefarbene Häuser der Fünfziger mit Loggien, kleine weiße Häuser mit steilen dunklen Dächern
  Düsseldorf: { bau: 'zeileWalm 40 hausSteil 26 zeileSattel 16 scheibeBand 18', wand: 'creme weiss creme gelb', bunt: 'weiss beige gruen', dach: 'anthrazit schiefer anthrazit', baum: 'ahorn 10', gruen: 'linde', quer: 0.4 },
  // Asemwald: drei riesige weiße Scheiben mit über 20 Geschossen neben Feldern und Wald
  Stuttgart: { bau: 'scheibeBand 52 zeileSattel 30 hausSteil 18', wand: 'weiss weiss creme', bunt: 'weiss weiss grau', dach: 'ziegel dunkelrot', baum: 'obst 13', gruen: 'gemischt', quer: 0.5, hoch: 1 },
  // Margarethenhöhe und Zechensiedlungen: weiße Häuser mit steilen grauen Dächern, Backsteinhäuser mit roten Dächern
  Essen: { bau: 'hausZeche 52 zeileSattel 26 turmLoggia 10 zeileFlach 12', wand: 'weiss backstein weiss creme', bunt: 'gruen weiss gruen', dach: 'schiefer ziegel anthrazit', baum: 'kastanie 11', gruen: 'linde', quer: 0.3 },
  // Gartenstadt: steile Giebel in Weiß und Ocker; Hannibal: weißes, nach oben abgetrepptes Haus
  Dortmund: { bau: 'scheibeTerrasse 26 hausSteil 34 zeileSattel 24 zeileFlach 16', wand: 'weiss ocker weiss creme', bunt: 'weiss ocker weiss', dach: 'ziegel dunkelrot', baum: 'linde 12', gruen: 'gemischt', quer: 0.35 },
  // Prohlis: weißgraue Scheiben mit zehn Geschossen, Türme mit 17, rotbraune Streifen an den Balkonen
  Dresden: { bau: 'scheibeRaster 40 scheibeLoggia 26 turmStreif 22 zeileWalm 12', wand: 'platte weiss platte', bunt: 'rotbraun beige rotbraun', dach: 'ziegel', baum: 'linde 10', gruen: 'birke', quer: 0.5 },
  // Tenever: weiße Türme mit 16 bis 20 Geschossen, dunkelrote und braune Stirnseiten
  Bremen: { bau: 'turmStreif 44 scheibeStufe 20 reiheKlinker 24 zeileFlach 12', wand: 'weiss platte weiss', bunt: 'rotbraun braun rotbraun', dach: 'ziegel biber', baum: 'linde 13', gruen: 'pappel', quer: 0.4 },
  // Langwasser: Scheiben in Ocker, Orange und Weiß, ein dunkler Turm, graue Häuser mit roten Akzenten
  Nürnberg: { bau: 'scheibeLoggia 36 turmBand 14 zeileSattel 30 scheibeRaster 20', wand: 'sandgelb creme weiss grau', bunt: 'orange rot weiss', dach: 'ziegel dunkelrot', baum: 'kiefer 14', gruen: 'kiefer', quer: 0.5 },
  // Mühlenberg, Sahlkamp: weißer Block mit acht Geschossen, oranger Putz, Klinker mit hellen Streifen, weiße Zeilen
  Hannover: { bau: 'zeileFlach 34 zeileSattel 28 scheibeRaster 24 turmLoggia 14', wand: 'weiss terrakotta klinker weiss', bunt: 'weiss orange weiss', dach: 'ziegel', baum: 'linde 12', gruen: 'gemischt', quer: 0.6 },
  // Grünau: orange Türme mit 16 Geschossen und blauweißen Streifen, Zeilen mit fünf bis sechs, grüne und rote Balkone
  Leipzig: { bau: 'turmStreif 30 scheibeRaster 40 scheibeLoggia 18 zeileFlach 12', wand: 'terrakotta platte creme platte', bunt: 'gruen rot blau weiss', dach: 'ziegel', baum: 'ahorn 11', gruen: 'pappel', quer: 0.45 },
  // Querenburg und Dahlhauser Heide: gelbweißer Turm mit 15 Geschossen, weiße Siedlungshäuser mit dunklen Giebeln
  Bochum: { bau: 'hausZeche 38 turmBand 18 scheibeBand 20 zeileSattel 24', wand: 'weiss creme weiss', bunt: 'gelb dunkel gelb', dach: 'anthrazit dunkelrot', baum: 'ahorn 12', gruen: 'gemischt', quer: 0.4 },
  // Uellendahl: große weiße Scheibe mit schräg versetzten Balkonen, rotorange Zeilen mit drei und vier Geschossen
  Wuppertal: { bau: 'scheibeVersetzt 34 zeileSattel 40 hausSteil 26', wand: 'weiss terrakotta weiss creme', bunt: 'weiss orange weiss', dach: 'schiefer anthrazit', baum: 'ahorn 13', gruen: 'gemischt', quer: 0.3 },
  // Sennestadt: weiße Häuser mit zwei bis drei Geschossen und roten Dächern, graue Blöcke mit vier
  Bielefeld: { bau: 'hausSteil 38 zeileSattel 34 zeileFlach 18 turmLoggia 10', wand: 'weiss weiss grau creme', bunt: 'weiss rot weiss', dach: 'ziegel hell ziegel', baum: 'kastanie 14', gruen: 'kiefer', quer: 0.45 },
  // Tannenbusch: hellgraue Punkthäuser mit 10 bis 14 Geschossen und dunkelroten Streifen
  Bonn: { bau: 'turmStreif 38 zeileSattel 30 scheibeLoggia 16 zeileWalm 16', wand: 'platte grau weiss', bunt: 'rotbraun rot rotbraun', dach: 'dunkelrot ziegel', baum: 'kastanie 11', gruen: 'gemischt', quer: 0.5 },
  // Gievenbeck, Kinderhaus (fast nur Luftbilder): Häuser aus rotem Backstein mit Ziegeldächern zwischen Gärten
  Münster: { bau: 'reiheKlinker 38 hausSteil 38 zeileSattel 24', wand: 'backstein klinker backstein weiss', bunt: 'weiss blau weiss', dach: 'ziegel dunkelrot ziegel', baum: 'linde 11', gruen: 'linde', quer: 0.3 },
  // Vogelstang: schlanke Türme mit 20 bis 23 Geschossen, weiße Balkonbänder vor dunklen Wänden
  Mannheim: { bau: 'turmBand 40 scheibeBand 24 zeileFlach 20 zeileSattel 16', wand: 'dunkel braun dunkel', bunt: 'weiss weiss weiss beige', dach: 'dunkelrot', baum: 'platane 12', gruen: 'pappel', quer: 0.5 },
  // Schwabencenter: drei grauweiße Türme mit 23 Geschossen, weiße Scheiben
  Augsburg: { bau: 'turmLoggia 34 scheibeBand 26 zeileSattel 40', wand: 'platte weiss creme', bunt: 'weiss grau weiss', dach: 'ziegel biber', baum: 'linde 12', gruen: 'gemischt', quer: 0.6, hoch: 1 },

  // --- Österreich und Schweiz ---
  // Gemeindebauten: vier bis fünf Geschosse in Creme und Grau, rote Dächer und Balkone, Torbögen; Alterlaa: weiße Terrassen
  // voller Grün, darüber senkrecht weiter
  Wien: { bau: 'zeileHof 54 scheibeTerrasse 34 zeileWalm 12', wand: 'creme grau creme weiss', bunt: 'rot rot gruen', dach: 'ziegel dunkelrot', baum: 'kastanie 10', gruen: 'kastanie', quer: 0.2 },
  // Terrassenhaus St. Peter: Beton in Beige und Braun, bepflanzte Terrassen; gelbe Punkthäuser mit 14 Geschossen
  Graz: { bau: 'scheibeTerrasse 40 turmLoggia 20 zeileWalm 24 hausSteil 16', wand: 'beton braun gelb', bunt: 'braun beige gruen', dach: 'ziegel', baum: 'ahorn 12', gruen: 'gemischt', quer: 0.4 },
  // Hardau und Leutschenbach: rotbraune Türme, Haus mit rosa, grünen und gelben Balkonen
  Zürich: { bau: 'turmKlinker 28 scheibeLoggia 34 zeileFlach 24 zeileSattel 14', wand: 'braun weiss grau', bunt: 'rosa gruen gelb', dach: 'anthrazit ziegel', baum: 'linde 11', gruen: 'birke', quer: 0.4 },

  // --- Großbritannien und Irland ---
  // Hackney, Walthamstow: Reihenhäuser aus braunem und gelbem Backstein, weiße Fenster; Wohnblocks mit hellen Bändern
  London: { bau: 'reiheBritisch 58 scheibeGalerie 26 zeileFlach 16', wand: 'gelbklinker backstein braun', bunt: 'weiss blau rot gruen', dach: 'schiefer anthrazit', baum: 'platane 14', gruen: 'platane', quer: 0.25 },
  // Anfield, Toxteth: Reihenhäuser aus rotbraunem Backstein mit drei Geschossen, weiße Fenster, bunte Haustüren
  Liverpool: { bau: 'reiheBritisch 74 hausDoppel 26', wand: 'backstein klinker backstein', bunt: 'rot blau gruen gelb', dach: 'schiefer', baum: 'ahorn 16', gruen: 'gemischt', quer: 0 },
  // Raheny, Ballymun: Doppelhäuser, unten roter Backstein, oben weiß, Walmdächer, Hecken; Betontürme mit 15 Geschossen
  Dublin: { bau: 'hausDoppel 74 turmStreif 14 reiheBritisch 12', wand: 'weiss weiss creme', bunt: 'rot blau gruen gelb', dach: 'anthrazit braun', baum: 'ahorn 15', gruen: 'gemischt', quer: 0 },

  // --- Frankreich ---
  // Tours Aillaud in Nanterre: runde Türme mit Wolken aus Mosaik in Blau, Grau, Grün und Ocker; weiße Scheiben
  Paris: { bau: 'turmRund 44 scheibeRaster 30 scheibeBand 26', wand: 'platte weiss platte', bunt: 'hellblau weiss gruen', dach: 'anthrazit', baum: 'platane 12', gruen: 'gemischt', quer: 0.5 },
  // La Rouvière: riesige weiße Scheiben mit 16 bis 20 Geschossen zwischen Pinien
  Marseille: { bau: 'scheibeBand 62 turmLoggia 20 hausPalazzina 18', wand: 'weiss bad weiss', bunt: 'weiss weiss beige', dach: 'hell', baum: 'kiefer 13', gruen: 'kiefer', quer: 0.55, hoch: 1 },
  // Cimiez, Saint-Isidore: weiße und ockerfarbene Häuser mit Balkonen, Pinien, Zypressen, Palmen
  Nizza: { bau: 'hausPalazzina 60 scheibeBand 22 zeileWalm 18', wand: 'bad terrakotta creme weiss', bunt: 'weiss tuerkis weiss', dach: 'hell ziegel', baum: 'palme 13', gruen: 'kiefer', quer: 0.3 },

  // --- Italien ---
  // Corviale: grauer Riegel, fast einen Kilometer lang; weiße Palazzine mit runden Ecken und langen Balkonen; Pinien
  Rom: { bau: 'hausPalazzina 56 scheibeGalerie 28 zeileWalm 16', wand: 'weiss ocker beton terrakotta', bunt: 'weiss weiss grau', dach: 'hell', baum: 'kiefer 12', gruen: 'kiefer', quer: 0.2 },
  // Lorenteggio, Gallaratese: Wohnhäuser in Rot und Rotbraun mit vier bis fünf Geschossen, graue Blöcke, Bäume
  Mailand: { bau: 'zeileWalm 34 hausPalazzina 30 scheibeRaster 36', wand: 'terrakotta sandrot grau creme', bunt: 'weiss braun weiss', dach: 'dunkelrot ziegel', baum: 'platane 11', gruen: 'pappel', quer: 0.4 },
  // Falchera, Mirafiori: weiße Türme mit neun bis elf Geschossen im Grünen
  Turin: { bau: 'turmLoggia 40 scheibeBand 32 zeileWalm 28', wand: 'weiss creme gelbklinker', bunt: 'weiss gruen braun', dach: 'dunkelrot', baum: 'platane 12', gruen: 'pappel', quer: 0.45 },
  // (keine Fotos der Vorstadt gefunden, nur Blicke über die Stadt: Häuser in Creme und Ocker mit Balkonen, Berge dahinter)
  Palermo: { bau: 'hausPalazzina 58 scheibeBand 24 hausWuerfel 18', wand: 'ocker creme mittelmeer', bunt: 'weiss gruen beige', dach: 'hell', baum: 'palme 14', gruen: 'kiefer', quer: 0.3 },

  // --- Spanien und Portugal ---
  // Bellvitge: lange braune und graue Scheiben mit 12 bis 13 Geschossen in Reihen, fensterlose Giebel mit Wandbildern
  Barcelona: { bau: 'scheibeRaster 66 scheibeBand 20 zeileFlach 14', wand: 'braun beton sandgelb', bunt: 'weiss ocker weiss', dach: 'hell', baum: 'platane 10', gruen: 'platane', quer: 0.85, bild: 0.7, hoch: 1 },
  // Benimaclet, Campanar: Hochhäuser in Ocker und Beige mit 10 bis 15 Geschossen, niedrige gelbe Häuser
  Valencia: { bau: 'turmLoggia 40 scheibeBand 32 hausKolonial 28', wand: 'ocker sandgelb gelb creme', bunt: 'weiss gruen ocker', dach: 'hell ziegel', baum: 'palme 12', gruen: 'palme', quer: 0.4 },
  // Otxarkoaga: Punkthäuser in Braun und Beige auf grünen Hängen, oranger Backstein, graue Türme mit 14 Geschossen
  Bilbao: { bau: 'turmKlinker 34 zeileFlach 34 turmLoggia 18 scheibeRaster 14', wand: 'terrakotta braun backstein beton', bunt: 'weiss beige gruen', dach: 'ziegel', baum: 'ahorn 13', gruen: 'gemischt', quer: 0.5 },
  // Son Gotleu, Llevant: vier bis fünf Geschosse in Rosé und Beige mit weißen Bändern, Palmen
  Palma: { bau: 'hausPalazzina 62 zeileFlach 38', wand: 'rose sandgelb creme', bunt: 'weiss weiss gruen', dach: 'hell', baum: 'palme 11', gruen: 'palme', quer: 0.4 },
  // Telheiras, Olivais: Blöcke in Rosé und Beige mit acht Geschossen, Gärten
  Lissabon: { bau: 'scheibeLoggia 48 turmLoggia 18 zeileFlach 34', wand: 'rose creme rose sandgelb', bunt: 'weiss rosa weiss', dach: 'hell ziegel', baum: 'ahorn 12', gruen: 'kiefer', quer: 0.4 },

  // --- Belgien und Niederlande ---
  // Cité Modèle: weiße Scheiben und Türme mit 16 Geschossen auf Stelzen zwischen Bäumen, kleine Backsteinhäuser
  Brüssel: { bau: 'scheibeRaster 36 turmBand 20 reiheHolland 44', wand: 'weiss backstein weiss', bunt: 'weiss hellblau grau', dach: 'anthrazit ziegel', baum: 'linde 12', gruen: 'gemischt', quer: 0.6 },
  // Bijlmermeer: Scheiben mit zehn Geschossen, im Winkel aneinandergesetzt wie Honigwaben, Laubengänge, Parks
  Amsterdam: { bau: 'scheibeWabe 58 reiheHolland 42', wand: 'platte grau backstein', bunt: 'blau rot gelb hellblau', dach: 'ziegel anthrazit', baum: 'linde 11', gruen: 'pappel', quer: 0.2 },
  // Ommoord, Schiebroek: Laubenganghäuser mit acht bis zehn Geschossen und blauweißen Balkonen in Gärten, oranger Turm
  Rotterdam: { bau: 'scheibeGalerie 48 reiheHolland 32 turmStreif 20', wand: 'platte backstein terrakotta', bunt: 'blau hellblau weiss orange', dach: 'ziegel', baum: 'linde 12', gruen: 'pappel', quer: 0.6 },

  // --- Skandinavien ---
  // Bellahøj und Bispebjerg: graugelbe Türme mit 12 bis 16 Geschossen, Blöcke aus gelbem Klinker, flache Dächer
  Kopenhagen: { bau: 'turmLoggia 34 zeileFlach 48 scheibeRaster 18', wand: 'gelbklinker gelbklinker sandgelb', bunt: 'weiss grau weiss', dach: 'ziegel anthrazit', baum: 'birke 13', gruen: 'birke', quer: 0.6 },
  // Hökarängen, Vällingby: Häuser in Rosa und Rot mit drei bis vier Geschossen und dunklen Balkonen, braune Punkthäuser
  Stockholm: { bau: 'zeileSattel 52 turmLoggia 30 zeileFlach 18', wand: 'rose falun terrakotta gelb', bunt: 'dunkel braun gruen', dach: 'anthrazit schiefer', baum: 'birke 13', gruen: 'kiefer', quer: 0.4 },
  // Hammarkullen: hellgraue Scheiben mit neun Geschossen und grünen Balkonen
  Göteborg: { bau: 'scheibeLoggia 62 zeileSattel 38', wand: 'platte grau weiss', bunt: 'gruen gruen mint', dach: 'ziegel anthrazit', baum: 'birke 14', gruen: 'birke', quer: 0.4 },
  // Rosengård: helle Scheiben mit acht bis neun Geschossen, weißer Rasterturm mit 16, Gelb mit blauen Balkonen
  Malmö: { bau: 'scheibeLoggia 44 turmLoggia 20 zeileFlach 36', wand: 'weiss gelb gelbklinker', bunt: 'blau hellblau weiss', dach: 'ziegel', baum: 'linde 14', gruen: 'birke', quer: 0.5 },
  // Manglerud, Lambertseter: weiße Punkthäuser mit 12 bis 13 Geschossen auf Wiesen am Waldrand
  Oslo: { bau: 'turmLoggia 48 zeileSattel 34 zeileFlach 18', wand: 'weiss weiss creme', bunt: 'weiss gelb rot', dach: 'anthrazit schiefer', baum: 'birke 15', gruen: 'kiefer', quer: 0.4 },
  // Kontula: weiße Scheiben mit acht bis neun Geschossen und Fensterbändern zwischen Kiefern und Granit
  Helsinki: { bau: 'scheibeBand 50 zeileFlach 32 turmLoggia 18', wand: 'weiss platte weiss', bunt: 'weiss hellblau gelb', dach: 'anthrazit', baum: 'kiefer 12', gruen: 'kiefer', quer: 0.5 },

  // --- Polen, Tschechien, Baltikum, Kaukasus ---
  // Ursynów: weiße und graue Scheiben mit 11 bis 16 Geschossen, blaue und gelbe Akzente
  Warschau: { bau: 'scheibeStufe 40 scheibeLoggia 34 turmStreif 26', wand: 'platte weiss grau', bunt: 'blau gelb blau hellblau', dach: 'ziegel', baum: 'linde 11', gruen: 'pappel', quer: 0.45 },
  // Nowa Huta: grauweiße Häuser mit vier bis fünf Geschossen, rote Dächer, Bogengänge; Scheiben mit gelben Balkonen
  Krakau: { bau: 'zeileHof 46 scheibeLoggia 36 zeileWalm 18', wand: 'grau creme ddr', bunt: 'gelb weiss gelb', dach: 'ziegel dunkelrot', baum: 'linde 10', gruen: 'pappel', quer: 0.3 },
  // Przymorze, Zaspa: Wellenhäuser (Falowce) mit elf Geschossen und Laubengängen, Giebel mit Wandbildern
  Danzig: { bau: 'scheibeWelle 56 scheibeRaster 44', wand: 'mint creme platte weiss', bunt: 'gruen beige weiss', dach: 'ziegel', baum: 'linde 13', gruen: 'pappel', quer: 0.6, bild: 0.9 },
  // Jižní Město: sehr lange Scheiben mit 12 bis 13 Geschossen in Rosa, Creme, Gelb und Grün, Wiesen
  Prag: { bau: 'scheibeRaster 60 scheibeLoggia 26 turmStreif 14', wand: 'rose creme gelb gruen', bunt: 'weiss rosa gelb gruen', dach: 'ziegel', baum: 'ahorn 13', gruen: 'birke', quer: 0.35, hoch: 1 },
  // Lazdynai, Karoliniškės: graubeige Scheiben mit fünf Geschossen und hellblauen Balkonen, Kiefern
  Vilnius: { bau: 'zeileFlach 46 scheibeLoggia 36 turmLoggia 18', wand: 'ddr beton gelbklinker', bunt: 'hellblau weiss hellblau', dach: 'ziegel', baum: 'kiefer 13', gruen: 'kiefer', quer: 0.5 },
  // Arabkir, Nor Nork: Häuser aus rosa und braunem Tuff mit fünf bis neun Geschossen
  Jerewan: { bau: 'scheibeLoggia 44 zeileFlach 40 turmLoggia 16', wand: 'tuff tuff braun', bunt: 'weiss braun beige', dach: 'ziegel', baum: 'pappel 11', gruen: 'pappel', quer: 0.4 },

  // --- Naher Osten und Afrika ---
  // Jabal al-Nasr, Tabarbour: dicht an dicht Würfel aus cremefarbenem Kalkstein mit vier bis fünf Geschossen
  Amman: { bau: 'hausWuerfel 100', wand: 'kalkstein creme sandgelb', bunt: 'weiss grau braun', dach: 'hell', baum: 'kiefer 16', gruen: 'kiefer', quer: 0, eng: 1 },
  // Sea Point, Observatory: bunte niedrige Wohnhäuser in Rosa und Türkis, weiße Villen
  Kapstadt: { bau: 'hausKolonial 44 hausFlach 26 zeileFlach 30', wand: 'bunt weiss bunt', bunt: 'weiss tuerkis rosa', dach: 'dunkelrot ziegel', baum: 'palme 14', gruen: 'kiefer', quer: 0.3 },

  // --- Amerika ---
  // Co-op City und Queens: rotbraune Backsteintürme mit über 20 Geschossen im Park, Reihenhäuser aus Backstein
  'New York City': { bau: 'turmKreuz 60 reiheBritisch 24 zeileFlach 16', wand: 'klinker backstein klinker', bunt: 'weiss gruen dunkel', dach: 'anthrazit', baum: 'platane 12', gruen: 'platane', quer: 0.4, hoch: 1 },
  // Beverly, Chatham: Bungalows aus Backstein mit breiten Walmdächern, Veranden, Rasen
  Chicago: { bau: 'hausBungalow 60 zeileFlach 24 turmKreuz 16', wand: 'backstein gelbklinker klinker', bunt: 'weiss gruen weiss', dach: 'braun anthrazit', baum: 'ahorn 12', gruen: 'ahorn', quer: 0.3 },
  // Highland Park, Echo Park: Holzbungalows in Pastell, flache Ladenzeile mit Parkplatz, Palmen
  'Los Angeles': { bau: 'hausBungalow 62 hausSpanisch 26 hausFlach 12', wand: 'pastell weiss pastell', bunt: 'weiss tuerkis gelb', dach: 'braun anthrazit hell', baum: 'palme 10', gruen: 'palme', quer: 0 },
  // The Heights: weiße viktorianische Holzhäuser mit Veranden, weiße Lattenzäune, breite Rasen
  Houston: { bau: 'hausVeranda 100', wand: 'weiss weiss hellblau creme', bunt: 'weiss gruen blau', dach: 'anthrazit braun', baum: 'ahorn 13', gruen: 'ahorn', quer: 0, zaun: 'weiss' },
  // Sunset District: Putzhäuser Wand an Wand in Pastell, unten die Garage, darüber ein Erker
  'San Francisco': { bau: 'reiheSunset 100', wand: 'weiss', bunt: 'weiss', dach: 'hell', baum: 'kugel 15', gruen: 'kiefer', quer: 0 },
  // Queen Anne, Wallingford: weiße Villen und dunkelgrüne Holzhäuser mit Veranden, Nadelbäume
  Seattle: { bau: 'hausVeranda 48 hausBungalow 52', wand: 'gruen weiss blau grau', bunt: 'weiss rot weiss', dach: 'anthrazit braun', baum: 'ahorn 14', gruen: 'kiefer', quer: 0 },
  // Laurelhurst, Hawthorne: Holzhäuser in Beige, Grün und Rosa mit breiten Veranden
  Portland: { bau: 'hausBungalow 78 hausVeranda 22', wand: 'gruen sandgelb rose creme', bunt: 'weiss rot gruen', dach: 'braun anthrazit', baum: 'ahorn 11', gruen: 'ahorn', quer: 0 },
  // Boston-Edison, Palmer Woods: Villen aus dunkelrotem Backstein mit Walmdächern und Schornsteinen, breite Rasen
  Detroit: { bau: 'hausVilla 84 hausBungalow 16', wand: 'klinker backstein klinker', bunt: 'weiss gruen weiss', dach: 'braun anthrazit', baum: 'ahorn 12', gruen: 'ahorn', quer: 0 },
  // Westchester, Little Havana: flache Bungalows in Rosa und Weiß, Palmen
  Miami: { bau: 'hausFlach 76 hausSpanisch 24', wand: 'rose weiss pastell', bunt: 'weiss tuerkis gelb', dach: 'hell', baum: 'palme 10', gruen: 'palme', quer: 0 },
  // International Drive: Wohnturm, Hotels, Büros aus Glas, Palmen
  Orlando: { bau: 'turmBand 30 hausSpanisch 38 scheibeBand 32', wand: 'creme terrakotta weiss', bunt: 'weiss beige tuerkis', dach: 'hell', baum: 'palme 11', gruen: 'palme', quer: 0.4 },
  // Anaheim Colony: weiße Häuser im spanischen Stil, rote Dächer, Palmen
  Anaheim: { bau: 'hausSpanisch 72 hausBungalow 28', wand: 'weiss bad creme', bunt: 'weiss braun blau', dach: 'ziegel hell', baum: 'palme 11', gruen: 'palme', quer: 0 },
  // Fairmount: Holzbungalows unter großen Eichen, weiße Zäune
  'Fort Worth': { bau: 'hausBungalow 82 hausVeranda 18', wand: 'creme gelb weiss gruen', bunt: 'weiss rotbraun gruen', dach: 'anthrazit braun', baum: 'ahorn 10', gruen: 'ahorn', quer: 0, zaun: 'weiss' },
  // Vancouver Specials: Kästen mit zwei Geschossen, flachem Giebel und einem Balkon über die ganze Breite; Türme in Burnaby
  Vancouver: { bau: 'hausVancouver 72 turmBand 28', wand: 'weiss pastell creme', bunt: 'weiss braun weiss', dach: 'anthrazit braun', baum: 'ahorn 12', gruen: 'kiefer', quer: 0 },
  // Barrio Antiguo, San Jerónimo: bunte Häuser in Gelb und Blau, Türme vor den Bergen
  Monterrey: { bau: 'hausKolonial 70 turmBand 30', wand: 'bunt gelb bunt', bunt: 'weiss blau weiss', dach: 'hell', baum: 'palme 13', gruen: 'palme', quer: 0 },
  // (kein Foto der Vorstadt gefunden; wie an der Hauptstraße: Betonhäuser mit Balkonen in Weiß, Gelb und Hellblau, Palmen)
  'Santo Domingo Este': { bau: 'hausKolonial 66 hausWuerfel 34', wand: 'weiss gelb hellblau kolonial', bunt: 'weiss blau rot', dach: 'hell', baum: 'palme 11', gruen: 'palme', quer: 0 },

  // --- Japan ---
  // Danchi (Takashimadaira, Hibarigaoka): weißbeige Zeilen mit 5 bis 14 Geschossen, durchgehende Balkone, Strommasten, Hecken
  Tokio: { bau: 'zeileDanchi 52 scheibeBand 32 hausSteil 16', wand: 'platte creme weiss', bunt: 'weiss beige weiss', dach: 'grau anthrazit', baum: 'kugel 13', gruen: 'gemischt', quer: 0.6, mast: 1 },
  // Senri, Tsurumi: beige Danchi mit fünf Geschossen, hohe Türme
  Osaka: { bau: 'zeileDanchi 56 turmBand 28 scheibeBand 16', wand: 'creme sandgelb platte', bunt: 'beige weiss braun', dach: 'grau', baum: 'kugel 12', gruen: 'gemischt', quer: 0.6, mast: 1 },
};

/** Zu jeder Bauart ihre Bausteine (siedlung.js, siedlung-haus.js): die Endungen des Namens, die höheren hinten. */
export const VARIANTEN = {
  scheibeLoggia: [8, 11, 14], scheibeRaster: [5, 10, 13], scheibeVersetzt: [9], scheibeBand: [8, 12, 17], scheibeGalerie: [9], scheibeWelle: [11],
  scheibeWabe: [10], scheibeStufe: [1, 2], scheibeTerrasse: [9, 13],
  turmLoggia: [12, 15, 22], turmStreif: [14, 18], turmBand: [15, 21], turmKlinker: [13, 19], turmRund: [13, 17], turmKreuz: [18, 24],
  zeileSattel: [3, 4], zeileWalm: [4, 5], zeileFlach: [4, 5], zeileHof: [4, 5], zeileDanchi: [3, 7, 8],
  reiheBritisch: [2, 3], reiheKlinker: [1], reiheHolland: [1], reiheSunset: [1, 2],
  hausSteil: [1, 2], hausZeche: [1], hausDoppel: [1, 2], hausBungalow: [1, 2, 3], hausVeranda: [1, 2], hausVilla: [1, 2], hausVancouver: [1, 2],
  hausSpanisch: [1, 2], hausFlach: [1, 2], hausKolonial: [1, 2, 3], hausWuerfel: [4, 5], hausPalazzina: [4, 5],
};

/** So weit hinter dem Grünstreifen (m) steht die Vorderseite eines Hauses, je Art; quer: der Giebel eines Hauses quer zur Straße. */
export const VORN = { scheibe: 13.5, zeile: 10, turm: 14, reihe: 6.6, haus: 7.4, quer: 7.5 };
/** Der Fußweg an der Straße: Mitte und Breite, gemessen wie VORN. */
export const FUSSWEG = { v: 1.5, w: 1.8 };
/** Dahinter beginnen Wege, Einfahrten und Parkplätze. Sie stoßen genau an, sonst blitzt dazwischen der Rasen durch. */
export const HINTER = FUSSWEG.v + FUSSWEG.w / 2;
/** Länge der Wege von ihm bis zur Haustür, je Art; vorn: vom Weg entlang der Front eines Hauses quer zur Straße. */
export const WEGE = { ...Object.fromEntries(['scheibe', 'zeile', 'turm', 'reihe', 'haus'].map((a) => [a, VORN[a] - HINTER])), vorn: 1.5 };
/**
 * Schwenk des Fußwegs auf den Gehweg der Stadt: Länge (bogen: so weit der Schwenk, dann geradeaus), wie weit zur Straße hin und
 * wie weit in die Stadt hinein. Dort steigt ihr Gehweg erst aus dem Boden, der Fußweg endet unter ihm.
 */
export const ANSCHLUSS = { lang: 9.8, bogen: 9, quer: 3.3, rein: 2.4 };
/** Parkplatz mit vier Buchten (siedlung-haus.js parkbucht): Breite, Tiefe, die Mitten der Buchten. */
export const BUCHTEN = { w: 10.8, d: 5, mitten: [-4.05, -1.35, 1.35, 4.05] };

const cache = new Map();
/** Der Eintrag einer Stadt, ausgelesen: { bau: [[Bauart, Anteil]], wand: [[Farbe …] …], bunt: [Farbe], dach: [Name], … } oder null. */
export function vorstadtbild(key) {
  let b = cache.get(key);
  if (b === undefined) {
    const e = VORSTADT[key];
    const teile = (s) => s.trim().split(/\s+/);
    const paare = (s) => { const t = teile(s); return t.filter((_, i) => i % 2 === 0).map((name, i) => [name, +t[2 * i + 1]]); };
    const [baum, abstand] = e ? teile(e.baum) : [];
    b = e ? {
      ...e, bau: paare(e.bau), wand: teile(e.wand).map((n) => WAND[n] ?? WALLS[n]), bunt: teile(e.bunt).map((n) => BUNT[n]), dach: teile(e.dach),
      baum: { arten: TREES[baum], abstand: +abstand }, gruen: TREES[e.gruen],
    } : null;
    cache.set(key, b);
  }
  return b;
}
