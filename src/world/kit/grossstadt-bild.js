// Stadt-Baukasten, Teil Großstadt: das Gesicht jeder einzelnen Stadt ab 300.000 Einwohnern (Eigentümer, 24.12.2026: „Ich
// genieße es richtig, wenn jede Stadt anders aussieht“ und „Wenn du Städte optimierst, sieh dir bitte vorher das Original
// an“). Vor jedem Eintrag steht, was auf Fotos ihrer Hauptstraße zu sehen ist: Wikimedia Commons, Bildersuche nach der
// genannten Straße, angesehen am 24.12.2026. Rein rechnerisch (ohne three.js), für grossstadt-plan.js.
//
// Ein Eintrag: { bau: Bauweisen mit Anteil in Prozent, farben: Farben der Putzhäuser (Paletten aus steckbrief.js WALLS, was
//   zweimal dasteht, kommt doppelt so oft; ohne: die Farben aus dem Steckbrief), baum: Alleebaum und Abstand in Metern (ohne:
//   keine Allee, am Bordstein stehen Blumenkübel), heute: Anteil der Neubauten (ohne: nach der Bauweise), block: Länge
//   eines Häuserblocks in Metern, wurf: ein anderer Zufall für die kleinen Brunnenplätze, art: nur für Amerika und Japan, wie oft die vier Hausarten vorkommen: Amerika Backstein mit
//   Feuertreppe, heller Stein mit Kupfergesims, Art déco mit Stufen, Glas und Stahl; Japan Fliesen, dunkler Stein, helle
//   Tafeln, Glas }.
import { WALLS, TREES } from './steckbrief.js';

export const STADTBILD = {
  // --- Deutschland ---
  // Kaiserstraße, Zeil: gelber und roter Mainsandstein, fünf Geschosse, Schiefermansarden mit Zwerchgiebeln und Eckkuppeln,
  // Platanen, am Ende der Straße die Banktürme; auf der Zeil Kaufhäuser und Nachkriegsbauten
  'Frankfurt am Main': { bau: 'gruenderzeit 52 nachkrieg 33 sandstein 15', farben: 'sandgelb sandgelb sandrot creme', baum: 'platane 10', heute: 0.25 },
  // Kurfürstendamm: breite Allee, heller Stein der Gründerzeit, Scheiben der Sechziger, Kandelaber
  Berlin: { bau: 'gruenderzeit 60 nachkrieg 22 platte 18', farben: 'stein creme saniert', baum: 'linde 10' },
  // Mönckebergstraße: Kontorhäuser aus rotbraunem Klinker mit Staffelgeschossen und Kupferdächern, dazwischen Sandstein, Weiß
  Hamburg: { bau: 'brick 58 gruenderzeit 27 nachkrieg 15', farben: 'weiss sandgelb creme', baum: 'linde 16', block: 85 },
  // Sendlinger Straße: Putz in Gelb, Orange und Creme, fünf Geschosse, Erker, rote Dächer, dazwischen helle Raster
  München: { bau: 'gruenderzeit 45 barock 40 nachkrieg 15', farben: 'gelb creme ocker barock', baum: 'kastanie 24' },
  // Hohenzollernring: breiter Ring mit dichten Platanenreihen, Gründerzeit aus Sandstein neben schlichten Nachkriegshäusern
  Köln: { bau: 'nachkrieg 52 gruenderzeit 48', farben: 'sandgelb creme grau pastell', baum: 'platane 9' },
  // Königsallee: dichte Kastanien, Raster aus Stein und Glas, gelber Sandstein, Kaufhaus mit Pfeilern
  Düsseldorf: { bau: 'gruenderzeit 50 nachkrieg 50', farben: 'weiss sandgelb stein', baum: 'kastanie 8', heute: 0.32 },
  // Königstraße: dichte Baumreihen, schlichte Kaufhäuser und Nachkriegsbauten aus hellem Kalkstein
  Stuttgart: { bau: 'nachkrieg 78 gruenderzeit 22', farben: 'kalkstein stein weiss weiss grau pastell', baum: 'platane 9' },
  // Kettwiger Straße: gelber Klinker und Sandstein, einzelne Jugendstilgiebel
  Essen: { bau: 'nachkrieg 58 gruenderzeit 42', farben: 'gelbklinker sandgelb grau', baum: 'platane 19' },
  // Westenhellweg: Klinker, helle Eckhäuser mit rundem Turm, Fassaden der Fünfziger
  Dortmund: { bau: 'nachkrieg 52 brick 28 gruenderzeit 20', farben: 'creme stein weiss grau pastell', baum: 'platane 22' },
  // Königstraße: barocke Häuser in Creme, Rosé und Ocker, vier Geschosse, rote Dächer mit Gauben, Linden
  Dresden: { bau: 'barock 72 gruenderzeit 16 platte 12', farben: 'barock rose sandgelb', baum: 'linde 11' },
  // Obernstraße: Giebel aus Backstein und Klinker neben hellen Fassaden, Straßenbahn, kaum Bäume
  Bremen: { bau: 'brick 42 gruenderzeit 36 altstadt 22', farben: 'creme weiss pastell' },
  // Königstraße: rötlicher Sandstein, Chörlein, hohe Dächer mit vielen Gauben, Fensterbänder der Fünfziger in hellem Stein
  Nürnberg: { bau: 'sandstein 56 nachkrieg 26 altstadt 18', farben: 'sandgelb sandrot creme', baum: 'linde 26' },
  // Georgstraße: Bürohäuser der Fünfziger mit Fensterbändern, Blöcke aus rotbraunem Klinker, junge Bäume
  Hannover: { bau: 'nachkrieg 46 gruenderzeit 28 brick 26', farben: 'creme grau weiss', baum: 'linde 14' },
  // Petersstraße: reicher Historismus aus Sandstein, rote und weiße Fassaden mit Türmchen, Kaufhäuser, keine Bäume
  Leipzig: { bau: 'gruenderzeit 76 barock 14 platte 10', farben: 'sandgelb stein sandrot weiss' },
  // Kortumstraße: weiße und graue Nachkriegshäuser, vier bis fünf Geschosse, Vordächer, wenige Bäume
  Bochum: { bau: 'nachkrieg 86 gruenderzeit 14', farben: 'weiss grau creme', baum: 'ahorn 28' },
  // Friedrich-Ebert-Straße: Klassizismus und Gründerzeit in Creme, Weiß und Grau, verschieferte Häuser, einzelne Sechziger
  Wuppertal: { bau: 'gruenderzeit 50 schiefer 34 nachkrieg 16', farben: 'creme weiss grau', baum: 'ahorn 21' },
  // Bahnhofstraße: einzelne reiche Eckhäuser mit Giebeln in Weiß und Rot, viele Kaufhäuser der Fünfziger und Sechziger
  Bielefeld: { bau: 'nachkrieg 60 gruenderzeit 40', farben: 'weiss sandrot creme', baum: 'kastanie 23' },
  // Südstadt: Gründerzeit in Weiß, Creme und Gelb, Erker, geschweifte Giebel, dichte Kastanien
  Bonn: { bau: 'gruenderzeit 74 barock 18 nachkrieg 8', farben: 'weiss creme rose gelb', baum: 'kastanie 9' },
  // Prinzipalmarkt, Ludgeristraße: Giebelhäuser aus Backstein und hellem Stein über Bogengängen
  Münster: { bau: 'brick 42 altstadt 34 laube 24', farben: 'sandgelb creme weiss', baum: 'linde 17' },
  // Planken: breit, Baumreihen, Straßenbahn, Nachkriegshäuser, am Ende der Wasserturm
  Mannheim: { bau: 'nachkrieg 56 gruenderzeit 30 sandstein 14', farben: 'creme sandgelb grau', baum: 'platane 11' },
  // Maximilianstraße: Putz in Orange, Grün und Braunrosé, Volutengiebel, vier Geschosse, rote Dächer
  Augsburg: { bau: 'barock 62 altstadt 28 nachkrieg 10', farben: 'terrakotta gruen barock rose' },

  // --- Österreich und Schweiz ---
  // Mariahilfer Straße: Gründerzeit in Creme und Weiß, fünf bis sechs Geschosse, Eckhäuser mit Kuppel, Baumreihen
  Wien: { bau: 'gruenderzeit 78 barock 22', farben: 'haussmann weiss creme', baum: 'kastanie 12' },
  // Herrengasse: schmale Häuser des Barocks in Grün, Rosé, Graublau und Creme, rote Dächer, Straßenbahn, keine Bäume
  Graz: { bau: 'barock 82 gruenderzeit 18', farben: 'pastell gruen rose blau' },
  // Bahnhofstrasse: helle Steinfassaden mit vielen Achsen, alle gleich hoch, eine Reihe Linden, Straßenbahn
  Zürich: { bau: 'gruenderzeit 56 haussmann 30 altstadt 14', farben: 'stein grau creme weiss pastell', baum: 'linde 9' },

  // --- Großbritannien und Irland ---
  // Oxford Street: roter Backstein mit hellen Bändern neben weißem Portland-Stein, Kuppeln an den Ecken, einzelne Platanen
  London: { bau: 'british 72 haussmann 28', farben: 'stein weiss', baum: 'platane 18' },
  // Castle Street: Banken der viktorianischen Zeit aus rotem und gelbem Sandstein, fünf Geschosse, keine Bäume
  Liverpool: { bau: 'british 58 haussmann 42', farben: 'sandrot sandgelb stein' },
  // O'Connell Street: roter Backstein neben hellem Stein mit Säulen, breite Straße, Bäume
  Dublin: { bau: 'british 82 haussmann 18', farben: 'stein grau', baum: 'platane 12' },

  // --- Frankreich ---
  // Boulevard Haussmann: cremefarbener Kalkstein, alle gleich hoch, durchlaufende Balkone, Zinkmansarden, dichte Platanen
  Paris: { bau: 'haussmann 100', farben: 'haussmann', baum: 'platane 9', heute: 0.03 },
  // La Canebière: graubeiger Stein, Klappläden, eiserne Balkone, dichte Platanen, Straßenbahn
  Marseille: { bau: 'haussmann 64 med 36', farben: 'stein sandgelb haussmann', baum: 'platane 10' },
  // Avenue Jean Médecin, Place Masséna: rote Fassaden mit Bogengängen, dahinter Creme und Ocker, Baumreihen
  Nizza: { bau: 'laube 40 med 36 haussmann 24', farben: 'terrakotta sandrot creme ocker', baum: 'platane 13' },

  // --- Italien ---
  // Via Nazionale: Ocker, Orange und Terrakotta, kräftige Kranzgesimse, Klappläden, kaum Bäume
  Rom: { bau: 'med 76 barock 24', farben: 'terrakotta ocker mittelmeer' },
  // Corso Buenos Aires: Ocker, Gelb und Hellgrau, runde Eckhäuser, dazwischen Bauten der Fünfziger, kaum Bäume
  Mailand: { bau: 'haussmann 40 med 30 nachkrieg 30', farben: 'ocker creme stein' },
  // Via Po: lange, gleiche Reihen über Bogengängen, Creme und Ocker, keine Bäume
  Turin: { bau: 'laube 88 barock 12', farben: 'creme ocker sandgelb' },
  // Via Maqueda: sandfarbene Häuser mit vielen eisernen Balkonen, Barock, enge Straße, keine Bäume
  Palermo: { bau: 'med 56 barock 44', farben: 'kalkstein sandgelb stein' },

  // --- Spanien und Portugal ---
  // Passeig de Gràcia: sandfarbener Stein, Erker und Balkone, sechs bis sieben Geschosse, dichte Platanen
  Barcelona: { bau: 'haussmann 74 med 26', farben: 'sandgelb creme ocker rose', baum: 'platane 8', block: 113 },
  // Calle Colón: hohe Häuser der Fünfziger bis Siebziger mit Balkonen, dazwischen helle Eckhäuser mit Türmchen, runde Bäume
  Valencia: { bau: 'haussmann 40 nachkrieg 36 med 24', farben: 'weiss creme ocker', baum: 'kugel 9' },
  // Gran Vía: graubeiger Stein, runde Eckhäuser, verglaste Erker, Platanen
  Bilbao: { bau: 'haussmann 48 gruenderzeit 38 nachkrieg 14', farben: 'stein grau weiss weiss rose', baum: 'platane 13' },
  // Passeig des Born: Ocker, Rosé und Creme, grüne Klappläden, dichte Platanenallee
  Palma: { bau: 'med 100', farben: 'kalkstein rose ocker creme', baum: 'platane 9' },
  // Rua Augusta, Avenida da Liberdade: gleichmäßige Reihen in Creme, Ocker und Hellgrün, Mansarden, auf der Avenida Bäume
  Lissabon: { bau: 'haussmann 54 med 46', farben: 'gelb weiss gruen rose', baum: 'platane 15' },

  // --- Belgien und Niederlande ---
  // Boulevard Anspach: wie in Paris, dazu Rotbraun, Kuppeln an den Ecken, einzelne Bauten der Fünfziger, junge Bäume
  Brüssel: { bau: 'haussmann 58 dutch 26 nachkrieg 16', farben: 'haussmann creme terrakotta', baum: 'linde 16' },
  // Damrak: schmale, hohe Giebelhäuser aus dunklem und rotem Backstein, große helle Fenster, wenig Bäume
  Amsterdam: { bau: 'dutch 100', heute: 0.05 },
  // Coolsingel: sehr breit, Bauten der Fünfziger aus Beton und Backstein, dahinter Glastürme, Baumreihen
  Rotterdam: { bau: 'nachkrieg 80 dutch 20', farben: 'grau weiss stein', baum: 'platane 12', heute: 0.45 },

  // --- Der Norden ---
  // Vesterbrogade: roter Backstein und cremefarbener Putz, Eckhäuser mit Turmhaube, kaum Bäume
  Kopenhagen: { bau: 'nordic 50 brick 36 dutch 14', farben: 'creme hanse gelb' },
  // Kungsgatan: geschlossene Reihen in Rostrot, Ocker und Grau, glatte Fassaden der Zwanziger, wenige Bäume
  Stockholm: { bau: 'nordic 64 gruenderzeit 20 nachkrieg 16', farben: 'terrakotta ocker grau' },
  // Kungsportsavenyen: Steinhäuser in Weiß, Creme und Rosé mit Dachhauben, zwei Baumreihen, Straßenbahn
  Göteborg: { bau: 'gruenderzeit 62 nordic 38', farben: 'weiss creme rose', baum: 'linde 10' },
  // Södergatan: rotbrauner Backstein mit Türmchen, gelber Putz, graue Bauten der Sechziger, keine Bäume
  Malmö: { bau: 'brick 52 nordic 28 nachkrieg 20', farben: 'gelb creme' },
  // Karl Johans gate: Granitgrau, Creme und roter Backstein, Eckhäuser mit Kuppel, breite Straße
  Oslo: { bau: 'nordic 44 gruenderzeit 40 brick 16', farben: 'stein creme grau', baum: 'linde 25' },
  // Aleksanterinkatu: Jugendstil aus grauem und braunem Granit, gelbe Bauten am Senatsplatz, Straßenbahn, keine Bäume
  Helsinki: { bau: 'nordic 58 gruenderzeit 42', farben: 'gelb stein grau' },

  // --- Der Osten ---
  // Marszałkowska: sehr breit, Steinbauten in Sandgrau mit sechs bis acht Geschossen, Plattenbauten, dahinter Glastürme
  Warschau: { bau: 'gruenderzeit 36 nachkrieg 34 platte 30', farben: 'stein sandgelb grau', baum: 'linde 14', heute: 0.35 },
  // Floriańska: Bürgerhäuser in Weiß, Rosé, Creme und Hellgelb, enge Straße, keine Bäume
  Krakau: { bau: 'altstadt 58 barock 42', farben: 'weiss rose creme gelb' },
  // Długa: schmale, hohe Giebelhäuser in vielen Farben, keine Bäume
  Danzig: { bau: 'altstadt 86 brick 14', farben: 'altstadt hanse gruen' },
  // Václavské náměstí: breiter Boulevard, Neorenaissance und Jugendstil in Creme, Hellgelb und Grau, Linden
  Prag: { bau: 'gruenderzeit 50 barock 30 altstadt 20', farben: 'creme gelb rose grau', baum: 'linde 12', wurf: 'c' },
  // Gedimino prospektas: Historismus in Weiß, Creme und Ziegelrosé, vier bis fünf Geschosse, dichte Linden
  Vilnius: { bau: 'barock 46 gruenderzeit 44 altstadt 10', farben: 'weiss creme rose', baum: 'linde 9' },
  // Abovjan-Straße: rosa, orangebrauner und dunkelgrauer Tuff, Rundbögen, viele Straßenbäume
  Jerewan: { bau: 'levante 100', farben: 'tuff tuff terrakotta blaustein', baum: 'platane 11' },
  // Innenstadt: Würfel aus hellem Kalkstein mit flachen Dächern, viele Autos, einzelne Palmen
  Amman: { bau: 'levante 100', farben: 'kalkstein kalkstein weiss' },

  // --- Afrika ---
  // Long Street: Häuser mit eisernen Balkonen in Rot, Blau, Gelb und Grün, daneben Bürohäuser, Palmen
  Kapstadt: { bau: 'kolonial 62 nachkrieg 20 british 18', farben: 'bunt kolonial weiss', baum: 'palme 27' },

  // --- Nordamerika ---
  // Fifth Avenue: Schluchten aus hellem Kalkstein und braunem Backstein, Art-déco-Stufen, Wasserspeicher, kaum Bäume
  'New York City': { bau: 'american 100', art: [34, 31, 25, 10], block: 80, heute: 0.12 },
  // State Street: helle Terrakotta über Stahl, breite dreiteilige Fenster, zehn bis sechzehn Geschosse
  Chicago: { bau: 'american 100', art: [8, 56, 16, 20], block: 100, baum: 'ahorn 24' },
  // Broadway: Beaux-Arts in Sand und Creme, Feuerleitern, rote Backsteinblöcke, einzelne Palmen
  'Los Angeles': { bau: 'american 80 kolonial 20', farben: 'sandgelb creme weiss', art: [32, 50, 14, 4], baum: 'palme 14' },
  // Main Street: grauer und beiger Stein um 1910, daneben sehr hohe Glastürme, Stadtbahn, junge Bäume
  Houston: { bau: 'american 100', art: [18, 34, 4, 44], baum: 'gemischt 14', heute: 0.35 },
  // Market Street: Beaux-Arts in Creme, dazu viktorianische Erkerhäuser in Pastell, Straßenbahn
  'San Francisco': { bau: 'american 54 nordic 46', farben: 'pastell weiss bunt', art: [16, 64, 10, 10], baum: 'platane 17' },
  // Pioneer Square, First Avenue: roter Backstein und Sandstein, fünf bis sieben Geschosse, Alleebäume
  Seattle: { bau: 'american 100', art: [66, 20, 4, 10], baum: 'ahorn 10' },
  // Innenstadt: roter Backstein mit weißen Bändern, Banken aus weißer Terrakotta, viele Bäume, sehr kurze Blöcke
  Portland: { bau: 'american 100', art: [54, 42, 0, 4], baum: 'ahorn 9', block: 61 },
  // Woodward Avenue: schmale helle Terrakottafassaden, dunkelrote Art-déco-Türme, breite Straße, wenig Bäume
  Detroit: { bau: 'american 100', art: [18, 42, 40, 0] },
  // Ocean Drive: Art déco in Weiß und Pastell mit waagerechten Bändern und runden Ecken, Palmen in Reihe
  Miami: { bau: 'kolonial 86 american 14', farben: 'weiss pastell kolonial', art: [0, 30, 70, 0], baum: 'palme 9' },
  // Orange Avenue: Geschäftshäuser aus Backstein neben beigen und verspiegelten Büros, Palmen
  Orlando: { bau: 'american 66 kolonial 34', farben: 'creme sandgelb weiss', art: [46, 18, 0, 36], baum: 'palme 12', heute: 0.35 },
  // Center Street: niedriger, moderne Bauten in Beige und Weiß, ein Turm im spanischen Stil, viele Straßenbäume
  Anaheim: { bau: 'kolonial 48 american 32 nachkrieg 20', farben: 'creme weiss gelb', art: [10, 30, 6, 54], baum: 'palme 11', heute: 0.3 },
  // Main Street: orangeroter und beiger Backstein um 1920, Art déco, Baumreihen
  'Fort Worth': { bau: 'american 86 kolonial 14', farben: 'sandgelb lehm', art: [56, 14, 30, 0], baum: 'gemischt 12' },
  // Granville Street: Kaufhäuser aus heller Terrakotta, schlanke grünblaue Wohntürme, dunkle Bäume in zwei Reihen
  Vancouver: { bau: 'american 76 nordic 24', farben: 'grau weiss stein', art: [8, 50, 0, 42], baum: 'ahorn 9', heute: 0.4 },
  // Zentrum: bunte Häuser der Kolonialzeit, Betonbauten der Sechziger und Siebziger, runde Bäume und Palmen
  Monterrey: { bau: 'kolonial 60 nachkrieg 30 american 10', farben: 'kolonial lehm weiss', art: [20, 20, 0, 60], baum: 'palme 22' },
  // Avenida: Betonhäuser mit Balkonen in Weiß, Gelb und Hellblau, Palmen
  'Santo Domingo Este': { bau: 'kolonial 80 nachkrieg 20', farben: 'weiss gelb blau pastell', baum: 'palme 11' },

  // --- Japan ---
  // Ginza, Chūō-dōri: neun bis zwölf Geschosse ohne Lücke, jede Fassade anders, viel Glas, senkrechte Schilder, kleine Bäume
  Tokio: { bau: 'japanese 100', art: [18, 16, 30, 36], baum: 'kugel 14', heute: 0.3 },
  // Midōsuji: sehr breite Allee mit hohen Ginkgos, gleich hohe Bürohäuser in Hellgrau und Beige
  Osaka: { bau: 'japanese 100', art: [44, 32, 20, 4], baum: 'pappel 8', heute: 0.12 },
};

const zahlen = (s) => s.trim().split(/\s+/);

/** Die Bauweisen einer Zeile „gruenderzeit 52 nachkrieg 33 sandstein 15“ als [[Bauweise, Anteil 0–1], …]. */
export function bauVon(s) {
  const w = zahlen(s);
  const out = [];
  for (let i = 0; i < w.length; i += 2) out.push([w[i], +w[i + 1] / 100]);
  return out;
}

/** Bild einer Stadt für den Plan: { bau, farben (Töne), baum: { arten, abstand } | null, heute, block, wurf, art }; ohne Eintrag null. */
export function stadtbild(key) {
  const e = STADTBILD[key];
  if (!e) return null;
  const baum = e.baum ? zahlen(e.baum) : null;
  return {
    bau: bauVon(e.bau),
    farben: e.farben ? zahlen(e.farben).flatMap((p) => WALLS[p]) : null,
    baum: baum && { arten: TREES[baum[0]], abstand: +baum[1] },
    heute: e.heute, block: e.block, wurf: e.wurf ?? '', art: e.art ?? null,
  };
}
