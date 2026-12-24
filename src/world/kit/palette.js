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
  klinker: [0x8a4636, 0x7d4436, 0x6f3c30, 0x94503e],
  gelbklinker: [0xe2c98e, 0xd8bb7a, 0xead6a4, 0xcdb070],
  gracht: [0x8a4636, 0x7d4436, 0x9a5240, 0x74402f, 0xa45a44],
};
export const REET = 0xb2915e;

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
