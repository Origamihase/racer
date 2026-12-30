// Gemeinsame Farbpalette der Miniaturwelt. Alle Bausteine (Natur, Häuser, Straßenmöbel, Wahrzeichen)
// greifen hier zu, damit die Welt aus einem Guss ist: warm, freundlich, leicht pastellig, nie rein
// schwarz oder rein weiß. Werte als sRGB-Hex.
//
// Zielpalette Stylized 3D (Paket P2, 09.12.2026), abgestimmt auf den Tonemapper AgX; die Regeln prüft der Prüfstand
// tools/stil-test.mjs. Kurz: große Flächen höchstens Buntheit C 0,15 (OKLab) und Helligkeit L 0,30 bis 0,92; Wiese
// warm um 132° (AgX und die warme Sonne zeigen sie am Bildschirm um 124°, Ziel 122 bis 128°), Laubkronen kühler
// (138 bis 142°) und dunkler als die Wiese, damit Bäume sich abheben, Nadelbäume um 158°; Fensterrahmen mindestens
// 0,06 heller als jede Wandfarbe. Signalfarben (sign…, marking, red, orange, gold)
// bleiben, wie sie waren. Werte, die nicht von hier kommen, zieht der Stilfilter (stil.js) auf dieselben Regeln;
// die Werte hier selbst laufen nie durch ihn.
export const PAL = {
  // Wiesen, Felder, Bäume
  grass: [0x93c75f, 0x7eb44f, 0x649740],
  field: [0xecca76, 0xdcb55e, 0xb9d86a, 0xf2e3a0],
  crown: [0x509341, 0x5fa34b, 0x45833d, 0x70af59],
  conifer: [0x3c7b59, 0x346e4f],
  blossom: [0xf6b7c9, 0xffffff, 0xffd98a],
  trunk: 0x8a5a3c,
  birch: 0xe6e1d6,
  // Baumarten der Gegenden (baumarten.js): Rinde [unten, oben] und Laub [unten, oben]
  rindeKiefer: [0x86705f, 0xc27c4e],
  rindeBuche: [0x90938f, 0xabaea8],
  rindeOlive: [0x7a6f61, 0x968a78],
  rindePalme: [0x897862, 0xa9967b],
  rindeTot: [0x8d8984, 0xbab5ad],
  rindeStrich: 0x4a4542,
  birkenlaub: [0x6ba552, 0x9ccd78],
  laerche: [0x619c58, 0xa0ca76],
  weide: [0x6a9b78, 0xa6c8a2],
  pinie: [0x437d4a, 0x74a55c],
  olive: [0x72917a, 0xa8bfa5],
  palme: [0x4f8a47, 0x89bb5a],
  kaktus: [0x528a5e, 0x82b07c],
  apfel: [0xd2452f, 0xe8a43a],
  // Kraut zwischen den Bäumen (waldsachen.js): Heide [Grund, Blüte, helle Blüte], Schilf, Rohrkolben, Weidenröschen
  heide: [0x6c7048, 0x8d6aa3, 0xa888ba],
  schilf: [0x74964f, 0xbcc07c],
  kolben: 0x6f4a33,
  roeschen: [0xa85a9a, 0xcf8fc0],
  duerr: [0x82694a, 0x9a7d58, 0xc4ae88], // … und was davon im Winter steht: Stängel und leere Fruchtstände
  // Äcker der Gegenden (flursachen.js), je [unten, oben]; Sonnenblume [Blatt, Blüte innen, Blüte außen, Korb], Kohl [Hüllblatt, Kopf]
  mais: [0x4a7a3a, 0x8bb457],
  maisfahne: 0xd8b56e,
  sonne: [0x5f9240, 0xeda32c, 0xf7cc45, 0x5b3d28],
  reben: [0x4c883c, 0x93bf5b],
  trauben: 0x5a4a86,
  hopfen: [0x4f8b3e, 0xa3cc6a],
  kohl: [0x529a56, 0xa4d678],
  lavendel: [0x7f9468, 0x8f7bc8],
  tulpe: 0x4f9150,
  kuerbis: [0xc96a22, 0xf0a03c],
  hay: 0xe6c768,
  earth: 0x9a7b5b,
  water: 0x66b9cc,
  // Dächer und Fassaden
  roof: [0xc95a37, 0xb64c2f, 0xd8783d, 0x6f7f8f, 0x8b5e4a],
  wall: [0xeed6aa, 0xf3c680, 0xefaa94, 0x9fcee0, 0xb9dbb9, 0xf1b6c8, 0xe4d8c8],
  timber: 0x6b4a36,
  brick: 0xc0694d,
  glass: 0x7fb4d9,
  glassDark: 0x4d6f8f,
  frame: 0xf4f2ec,
  door: [0x4f8a8b, 0xb5523b, 0x3f6fa8, 0x7a5a44],
  awning: [0xe5483a, 0x3f8fd0, 0x4fae6a, 0xf2b632],
  // Stein, Beton, Metall
  concrete: 0xcfcabd,
  stone: 0xbdb3a2,
  steel: 0xaab3bb,
  darkMetal: 0x4a4f57,
  // Stein, Metall und Anstriche der Ortsbrunnen
  marine: 0x244773,
  granite: 0x91908b,
  rust: 0xa33e28,
  chalk: 0xf4efe4,
  tuenche: [0xeff2f8, 0xe9edf3, 0xf1f2f4, 0xe6ebf0], // frisch geweißte Wände (ortsfarben.js), heller als jede andere Fassade
  brass: 0xffdc8c,
  fir: 0x205439,
  patina: 0x237665,
  walnut: 0x493c32,
  petrol: 0x204650,
  // Straßen
  asphalt: 0x777471,
  asphaltTown: 0x827f7c,
  asphaltNeben: 0x77808f, // neben einer Fahrbahn der Welt: in der Sonne so grau wie sie (asphaltTown wirkt daneben braun)
  sidewalk: 0xd3cdc2,
  curb: 0xbfb8aa,
  cobble: 0xb9a999,
  marking: 0xf7f5ee,
  // Signalfarben
  signBlue: 0x1f5fae,
  signYellow: 0xffd23f,
  signGreen: 0x2f8f4e,
  red: 0xe5483a,
  orange: 0xf08a2c,
  // Kleinteile: Gold für Turmkugeln und Naben, helles Holz für Zäune und Pfähle, „Tinte“ als dunkelster Ton
  // (Augen, Hufe, Zeiger) – nie reines Schwarz
  gold: 0xf2c230,
  wood: 0xb08a5e,
  ink: 0x2a2a30,
  // Himmel
  skyTop: 0x5aa9e6,
  skyHorizon: 0xcfe9f7,
  haze: 0xffe9c9,
};

/**
 * Baustoffe, die man an ihrer Farbe erkennt (sRGB-Hex; citycore.js geoRaten): Eine Hauswand in einem Ton aus BACKSTEINE
 * trägt Steine und Fugen, ein Dach in REET Halme.
 */
export const BACKSTEINE = {
  backstein: [0xc0613f, 0xb65c42, 0xa95640, 0x9c4f3b],
  klinker: [0xa05a48, 0x965244, 0x8b4b3d, 0xa96551], // (heller als der echte Stein: Im Schatten stand sonst ein schwarzes Haus im Gitter seiner Fugen)
  gelbklinker: [0xe2c98e, 0xd8bb7a, 0xead6a4, 0xcdb070],
  gracht: [0x8a4636, 0x7d4436, 0x9a5240, 0x74402f, 0xa45a44],
};
export const REET = 0xb2915e;
/** Wände mit Schieferbehang, Blaugrau (Anthrazit kam im Spiel schwarz heraus: Sie standen wie Löcher in der Zeile). */
export const SCHIEFERBEHANG = [0x6b7580, 0x76808b, 0x636d78, 0x7c858f];

/**
 * Fassaden der Großstadt (stadthaus.js, hochhaus.js): Putz, Naturstein, Beton, Metall und Klinker, vom Hellen zum Dunklen.
 * Was dort nur einmal vorkommt (Haustüren, Markisen, bunte Balkone), steht am Haus.
 */
export const FASSADE = {
  weiss: 0xf3f0e8, frost: 0xe4ecf0, creme: 0xeee6d6, nebel: 0xdfe3e6, sand: 0xe9dcc4, duene: 0xe2d2ba, kiesel: 0xd9d7d0,
  travertin: 0xd8cbb8, sandstein: 0xd9c3a4, rosenstein: 0xd3b8a0, kalk: 0xcfc4b4, muschel: 0xb9ab93,
  alu: 0xc9d3d9, zink: 0xb7bfc4, blech: 0x8d979f, beton: 0x8d8a84, schiefer: 0x6f6a64, anthrazit: 0x59626c, stahl: 0x4a525b,
  lehm: 0xc08a62, ziegel: 0xb06a4a, ziegelrot: 0xa75c40, dunkelrot: 0x9d5143, klinker: 0x9a5a44,
  nussbaum: 0x5a4030, tanne: 0x2f4f3f, signal: 0xd8453a, licht: 0xffe3a6, // Holz, Fensterläden, Schilder, Lampen
};

// --- Die Dörfer am Straßenrand (dorfbau.js, dorfhaeuser*.js, dorfkirchen.js, dorfgarten.js) ------------------------------------
// Ein Ton hat überall denselben Namen, vom Reethaus in Dithmarschen bis zur Ranch in Texas. Wie die Fassaden der Großstadt
// laufen diese Werte beim Bauen noch durch den Stilfilter (stil.js).
/** Dächer: Ziegel, Schiefer, Schindeln, Blech, Steinplatten, Gras; Reet steht oben. */
export const DECKE = {
  rot: 0xb5523a, hellrot: 0xc4663f, dunkelrot: 0x8b3e2c, braun: 0x7c5547, anthrazit: 0x565a60, orange: 0xd07a48,
  moench: 0xcc9066, terra: 0xbf7149, schiefer: 0x596069, schieferhell: 0x757d86, pech: 0x55524f, zinn: 0x6b7178,
  schindel: 0x82776b, holzschindel: 0x6b5f57, kalkplatte: 0xaea48f, tuffplatte: 0xb48974,
  blech: 0xa7b0b4, blechgruen: 0x5c7a68, kupfer: 0x7fae93, gras: 0x7e9c50,
};
/** Holz, vom geschälten Stamm bis zum schwarzen Balken, und die Anstriche des Nordens. */
export const HOLZ = {
  hell: 0xc99a62, honig: 0xb87c44, stamm: 0xa8724a, braun: 0x8d5f3e, eiche: 0x8a6a4c, laerche: 0x7c5236, teer: 0x6d5543,
  dunkel: 0x62442f, schwarz: 0x453830, grau: 0x978d80,
  ochsenblut: 0x84382c, falun: 0xa8443a, weiss: 0xf3efe4, gruen: 0x3f6b4c, blau: 0x3f6f96,
};
/** Sockel, Gewände und Mauern aus Naturstein. */
export const STEIN = {
  granit: 0x9fa09c, grauwacke: 0x9b978e, feldstein: 0xa79f92, schiefer: 0x8b8a86, bruch: 0x8d8477,
  hellsand: 0xe0cfaa, gelbsand: 0xd8b98a, sandstein: 0xcfa77c, rotsand: 0xb9806a, kalk: 0xdccba6, tuff: 0xd09a80, tufflicht: 0xe5b8a2,
};
/** Türen, Läden, Tore und Blumenkästen. */
export const LACK = {
  weinrot: 0x9a4038, graphit: 0x40484c, tanne: 0x3f7a5c, salbei: 0x4d6f60, oliv: 0x5b6a5e, tuerkis: 0x4d8f7c, see: 0x4d9ba6,
  kornblume: 0x5d86b8, taube: 0x7d8f96, himmel: 0x7f9fae, ocker: 0xe0a03c, lachs: 0xc77a5e,
  geranie: 0xd8413a, rosa: 0xe88aa8, sonne: 0xf0c04a,
};
/** Womit in einer Gegend verputzt, gekalkt oder gestrichen wird (xxl/dorf.js: welche Gegend welche Reihe nimmt). */
export const PUTZ = {
  hell: [0xf8f3e6, 0xf4ead2, 0xf6efe0, 0xf1e8d8],
  land: [0xf6f0e0, 0xf3e3b4, 0xf1d3b0, 0xf0e8d6, 0xe2e8cf, 0xf2dccb],
  bunt: [0xf3d98a, 0xf0c79c, 0xcfe0bd, 0xf3e7cc, 0xe9b9a2, 0xc9dbe4],
  revier: [0xe4dccb, 0xd9cdb6, 0xf0e2bc, 0xe9cdb4, 0xcfd6d4],
  frankreich: [0xefe2c6, 0xf4ecda, 0xe6d3ae, 0xf1d9be, 0xe9e4d8],
  ocker: [0xecc27e, 0xe6a878, 0xf0d6a0, 0xf1e3c6, 0xdfa07c, 0xe9b89e],
  sand: [0xe2bd86, 0xd8a877, 0xead3a8, 0xf0e4ca],
  weiss: [0xfaf7ee, 0xf6f1e4],
  daenisch: [0xf0cf8a, 0xf7f2e6, 0xe8b27c, 0xf3e2b8],
  nord: [0xf6f3ea, 0xf0d894, 0xe9e2cf, 0xc96a52, 0xbfd0d6, 0xe8cfa0],
  finnisch: [0xf2dfa4, 0xf4efe2, 0xdfe5d0, 0xe9cfae, 0xcfdce2],
  polnisch: [0xf0dc9a, 0xf1c9a4, 0xdfe6c6, 0xece7da, 0xe8b99c, 0xcfdde3],
  baltisch: [0xe7c468, 0x9fbf9a, 0x8fb3c9, 0xb9785a, 0xd9cba6, 0xc98f5e],
  britisch: [0xf4efe6, 0xf0e6cc, 0xe8dcc0, 0xf0d0c4, 0xd6e2d4],
  irisch: [0xf7f4ec, 0xf0d27c, 0xe59a84, 0xa9cfe0, 0xb9d8a8, 0xf3c9d2],
  pastell: [0xf6dcc0, 0xcfe8dc, 0xf7ecc0, 0xd3e6f0, 0xf4cfc6, 0xf3efe4],
  bretter: [0xf4f1ea, 0xc9dbe8, 0xf2e2a8, 0xc7d6b8, 0xdedbd2, 0xc2b8a4],
  stuck: [0xf0dfc2, 0xe8cba4, 0xf3e8d6, 0xe3c1a0, 0xddd2bd],
  kraeftig: [0xf08a5d, 0xf6d06a, 0x5fbfb4, 0xe86f7c, 0xf2a7b8, 0x8fc3e8, 0xf4ecdc],
  japanisch: [0xf2efe6, 0xe9e4d8, 0xdcd8cf, 0xe8e0cc, 0xcfcabf],
};
/** Gras am Boden der Gegenden (xxl/bodenfarbe.js), je [Rot je Grün im Satellitenbild, Farbe]: von der satten Weide bis zum Stroh. */
export const HALM = { satt: [0.66, 0x62aa42], trocken: [[0.95, 0x92b24c], [1.1, 0xb2b25a], [1.35, 0xd2b872]] };
/** Blüten der Wiesenblumen am Straßenrand (xxl/wiesenflor.js). */
export const BLUMEN = {
  weiss: 0xf4f3ea, gelb: 0xf0c33c, gold: 0xe8a32e, orange: 0xec8433, rot: 0xd9473a, rosa: 0xe28bb6, magenta: 0xc9569a, lila: 0x9674c6, blau: 0x5f7fd0, himmel: 0x8db2e6,
};
/** Zäune, Mauern und Blüten der Vorgärten (xxl/vorgarten.js). */
export const GARTENFARBEN = {
  laub: [0xffffff, 0xeef4dc, 0xdfeacb, 0xf4f0d2],
  natur: [0xc49a6d, 0xa9815a, 0xb3a994, 0xb98f64],
  weiss: [0xf6f3ea, 0xf1ecdf],
  bunt: [0xe7c468, 0x9fbf9a, 0x8fb3c9, 0xb9785a, 0xf1ecdf],
  jaeger: [0xa9815a, 0x8f6a48, 0xb98f64],
  ziegel: [0xb5654a, 0xa85c44, 0xbd7a58],
  schiefer: [0x99958d, 0x8b8983, 0xa8a194],
  kalk: [0xe0d3b4, 0xd6c7a6, 0xe6dcc2],
  granit: [0xb9b5ac, 0xa9a69e, 0xc6c1b6],
  sandstein: [0xcf9f84, 0xc8a98a, 0xd8b99a],
  tuff: [0xd9a08c, 0xc98d7c, 0xb9928a],
  lehm: [0xd8b184, 0xcfa577, 0xe0c39a],
  // Blüten im Beet: von allem etwas, Rosen, Hortensien, Lavendel, Oleander und Bougainvillea, Azaleen
  blumen: [0xe98aa8, 0xf0c552, 0xdc5a4a, 0xa487cc, 0xf6f1e6],
  rosen: [0xe0708a, 0xf0ccd4, 0xd2483f, 0xf6f1e6],
  hortensien: [0x8da6e2, 0xd99ccb, 0xe7e2f2],
  lavendel: [0x8d79c8, 0x9d8bd2, 0x8d79c8, 0xf6f1e6],
  oleander: [0xe0559a, 0xea7f3f, 0xe98aa8, 0xf6f1e6],
  azaleen: [0xe0609a, 0xf3b7cf, 0xd2483f],
  // … und was außerhalb des Sommers blüht (xxl/gartenjahr.js): Tulpen und Narzissen, Astern, Alpenveilchen, Weihnachtsstern
  tulpen: [0xf2cf46, 0xd8433c, 0xf6f1e6, 0xf0c552, 0xc95f9b, 0xef9a4a],
  astern: [0x9a78cc, 0xc977b4, 0xb58fd6, 0xe0a83c, 0xb8573a, 0xf0e6f2],
  zyklamen: [0xd84f8e, 0xf0a9c6, 0xf6f1f2, 0xc9374f],
  weihnachtsstern: [0xc92f35, 0xd23b3a, 0xc92f35, 0xf3dfd6],
  christrose: [0xfffcf1],
};

/** Hafenfronten und Anstriche der Schiffe, vom Kai aus gesehen. Die Reihen folgen dem Ufer von links nach rechts. */
export const HAFEN = {
  hamburg: [0xe8dec9, 0xd9bea0, 0xfff8e6, 0xc98e72, 0xfff2d6, 0xe2c9b0],
  rostock: [0xc58263, 0xfff8e6, 0xb66843, 0xccc6a4, 0xffd18c, 0xe1bca0, 0xab5644],
  bergen: [0x9e3e32, 0xd49446, 0xac5836, 0x863e30, 0xfff8e6, 0xcf9445, 0x993233],
  stavanger: [0xfff8e6, 0xfff3d9, 0xc35f41, 0xfff8e6, 0xe1a34b, 0xfff7df, 0xfff8e6],
  helsinki: [0xf8d087, 0xd8af8a, 0xe3c7b1, 0xf7df99, 0xe8e5ce],
  giebel: [0xe3aa5e, 0xfcebd4, 0xcd8364, 0xd8d0b1],
  traufe: [0xead6bf, 0xd8b9a2, 0xf3e3bc, 0xcfad93],
  weiss: 0xfff8e6, tau: 0xcaa776, blau: 0x254967, rot: 0xc64431, eisen: 0x374850,
  tannengruen: 0x317361, flaschengruen: 0x376b5d, petrol: 0x276d85, ocker: 0xe3aa38, azur: 0x265b8a,
  seeblau: 0x316980, marine: 0x255480, kutterrot: 0x8e2f33, tuerkis: 0x26749b, stahlblau: 0x33526d,
  planken: 0xb89165, pfahl: 0x695343, ring: 0xe84925, segeltuch: 0xf3ddad, holz: 0xb57840,
  sockel: 0x857669, mauer: 0xcbbca8, rotziegel: 0x933b2f, schindel: 0x53494b, schiefer: 0x48515d, kupfer: 0x54786c, tor: 0x5c3c33,
  pflaster: 0xbfb5a6, kante: 0xe7d9bb, rand: 0xa39b91, mole: 0xb5ab9b, fuss: 0x857a71, feuer: 0xffe6a8,
};
/** Das Ufer am Meer und an den Seen. Farben für den Hang werden beim Bau wie die der Dörfer gefiltert. */
export const UFER = {
  nadel: 0x335744, gras: 0x61864c, fels: 0x647585, busch: [0x4c7531, 0x658543], stamm: 0x67452e, wipfel: 0x38683c,
  sand: 0xebd2a2, kies: 0xb9ac94, duene: 0xe9c87d, dunst: 0x67807d, wald: 0x467250, laub: 0x61863a,
  kalk: 0xf3ebd9, schwedenrot: 0xaa4334, stein: 0x898675, ziegel: 0xb3432a, schiefer: 0x414043, glas: 0x465b6b,
  kai: 0x948b82, dachrot: 0x9a4935, blech: 0x51525a, fenster: 0x4a6179,
};

/** Gegenüber am Brunnenplatz (platzufer.js), Farben nach den Fotos in plan/ORTE.md, „Wasser am Platz“. */
export const PLATZUFER = {
  // die beiden Grachten
  holz: 0x5d4c3c, bruchstein: 0x6f685f, weg: 0xa39a8c, gewoelbe: 0x4e4943, tuer: 0x35564a, kalkweiss: 0xf3ede0, pfanne: 0x51484a,
  ziegelrot: 0xa4533c, pfanneRot: 0x8d3f31, ziegelhell: 0xb4654a, creme: 0xeee3c8, pfanneBraun: 0x7f3d31, kalkhell: 0xf5f0e6, ziegeltief: 0x9c4c38,
  schiefer: 0x4b4648, weide: 0x93a544, weideTief: 0x8a9c40, weideHell: 0x9dae4d, schieferdach: 0x4a4648, tuerGrachten: 0x24433a, kaimauer: 0x86584a,
  klinkerweg: 0x9a7568, ochsenblut: 0x6e3a30, teer: 0x3f3b3a, sandstein: 0xe9e2d3, backstein: 0x8d4a38, braun: 0x57423b, backsteinHell: 0xa65a43,
  russ: 0x44403f, backsteinTief: 0x7b4334, ulme: 0x6f8f3e,
  // Räder am Kai, Friedrichshafen
  radBlau: 0x3c5f8a, radRot: 0xb23c33, radSchwarz: 0x2f2f33, radGruen: 0x4d7a57, radGelb: 0xc99a3a, mole: 0x7e776c, treppe: 0x6b6a66,
  huegel: 0x5d7a78, huegelHell: 0x6b8886, alpen: 0x8299ad, alpenHell: 0xa9b9c6,
  // Eckernförde
  werft: 0xa23a30, werftdach: 0xb9b4aa, fuge: 0x8a2f28, hafenhaus: 0xb0563f, pfanneOrange: 0xc9683c, eisenpfahl: 0x3f4144, haeuschen: 0xe9eae6,
  deckel: 0xc9cbc6, faehnchen: 0xf2622a,
  // Büsum
  pfanneHafen: 0xa8452f, schieferHafen: 0x59565a, putz: 0xf1f0ea, putzHell: 0xfbfaf4, schaufenster: 0x3c5a70, markiseBlau: 0x2f5f94, markiseRot: 0xc23b30,
  rahmen: 0xd9d2c2, klinkerbraun: 0x9a6b45, dachaufbau: 0xb9c0c2, glasbau: 0x6d8796, glas: 0x4d7288, schuppen: 0x8c4a36,
  // Boote
  hausboot: 0x3a4c44, bootsdach: 0x4b4f55, faehre: 0xe3ebee,
};

/** Tiefbau. Lack, Kette und Löffel des Baggers, dann der offene Belag und die Schichten im Graben. */
export const BAUFELD = {
  gelb: 0xffb21c, hell: 0xffcf46, lueftung: 0xcd7b0e, klappe: 0xbc720e, ruecklicht: 0xac2d1f, glas: 0x416880,
  stahl: 0x454954, gummi: 0x20232b, silber: 0xb9c4c6, nabe: 0x727581, boden: 0x393840, loeffel: 0x383740, zahn: 0x817766,
  asphalt: [0x575962, 0x464750], bordsteine: [0xb7af9e, 0xa39e94],
  erde: [0x4e4525, 0x44391f, 0x5a4d32], kies: [0x99928a, 0x786f65, 0xaba091],
  sohle: [0x43372a, 0x3e3225, 0x4a3d2e], kante: [0x4b3f32, 0x60503c],
};
