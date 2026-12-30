// Stadt-Baukasten, Teil Großstadt: wie viele Hochhäuser in den Häuserzeilen einer Großstadt stehen und welche (hochhaus.js).
// Rein rechnerisch (ohne three.js), für den Ortsplaner (grossstadt-plan.js).
//
// Die Zahl richtet sich nach den echten Hochhäusern der Stadt, gezählt in der Wikipedia am 23./24.12.2026: Frankfurt bekommt
// viele, Dublin keins. Die Türme selbst sind erfunden, art nennt nur, welche zum Bild der Stadt passen (die echten Türme
// gehören zu den Wahrzeichen).

const HD = 'de:Liste der Hochhäuser in Deutschland';
const WELT = 'en:List of cities with the most skyscrapers';
const en = (stadt) => 'en:List of tallest buildings in ' + stadt;

// was zusammenpasst: Bankenviertel, Verwaltung und Wohnen in Europa, die hohen Stufentürme Amerikas …
const EUROPA = ['hochScheibe', 'hochKisten', 'hochRund', 'hochWohn', 'hochBunt', 'hochKlinker', 'hochSchraeg'];
const RUHR = ['hochScheibe', 'hochBunt', 'hochKlinker', 'hochKisten'];
const AMERIKA = ['hochDeco', 'hochStein', 'hochStahl', 'hochKupfer', 'hochWohn', 'hochSchraeg', 'hochKlinker', 'hochBank', 'hochKisten', 'hochScheibe'];
const KUESTE = ['hochHotel', 'hochWohn', 'hochRund', 'hochScheibe', 'hochSchraeg', 'hochKisten'];
const JAPAN = ['hochTokio', 'hochScheibe', 'hochRund', 'hochTokio', 'hochSchraeg', 'hochBunt', 'hochKisten', 'hochStahl'];
const NORDEN = ['hochWohn', 'hochScheibe', 'hochKlinker', 'hochKisten'];
const SUEDEN = ['hochHotel', 'hochScheibe', 'hochRund', 'hochBunt', 'hochWohn'];

/**
 * Je Stadt (Schlüssel wie in places): echt Hochhäuser ab ab Metern nach dem Artikel q (Sprache:Titel). aussen: Sie stehen laut
 * Artikel nicht in der Innenstadt, sondern in einem Büroviertel davor – dann stehen halb so viele im Ort, nur am Rand.
 * keins: ausdrücklich keins (Grund daneben). flach: Die Quelle nennt keins ab 100 m, eins bis 94 m darf stehen.
 */
export const HOCHHAUS_STAEDTE = {
  'Frankfurt am Main': { echt: 44, ab: 100, q: HD, art: ['hochBank', 'hochRund', 'hochStahl', 'hochStein', 'hochSchraeg', 'hochKisten', 'hochWohn', 'hochScheibe', 'hochKupfer', 'hochKlinker'] },
  Berlin: { echt: 12, ab: 100, q: HD, art: ['hochKlinker', 'hochKisten', 'hochSchraeg', 'hochScheibe', 'hochBunt', 'hochStein'] },
  Köln: { echt: 9, ab: 100, q: HD, art: ['hochScheibe', 'hochRund', 'hochBunt', 'hochKisten', 'hochWohn'] },
  // (um den Marienplatz steht keins: „auch außerhalb des Stadtkerns auf die Turmhöhe der Frauenkirche von 100 Metern begrenzt“,
  // de:Liste der Hochhäuser in München)
  München: { echt: 6, ab: 100, q: HD, aussen: true, art: ['hochZwilling', 'hochScheibe', 'hochRund', 'hochKisten'] },
  Mannheim: { echt: 4, ab: 100, q: HD, art: RUHR },
  Hamburg: { echt: 3, ab: 100, q: HD, art: ['hochKlinker', 'hochScheibe', 'hochKisten'] },
  Essen: { echt: 3, ab: 100, q: HD, art: ['hochRund', 'hochScheibe', 'hochKlinker'] },
  Düsseldorf: { echt: 3, ab: 100, q: HD, art: ['hochScheibe', 'hochSchraeg', 'hochRund'] },
  Bonn: { echt: 3, ab: 100, q: HD, art: ['hochKisten', 'hochScheibe', 'hochRund'] },
  Augsburg: { echt: 1, ab: 100, q: HD, art: ['hochHotel'] },
  Leipzig: { echt: 1, ab: 100, q: HD, art: ['hochSchraeg', 'hochScheibe'] },
  // (der Business Tower an der Ostendstraße, am Ostring: de:Business Tower Nürnberg)
  Nürnberg: { echt: 1, ab: 100, q: HD, aussen: true, art: ['hochRund'] },
  Stuttgart: { flach: 1, q: HD, art: ['hochScheibe'] },
  Dortmund: { flach: 1, q: HD, art: ['hochBunt'] },
  Bremen: { flach: 1, q: HD, art: ['hochBunt'] },
  Hannover: { flach: 1, q: HD, art: ['hochScheibe'] },
  Bochum: { flach: 1, q: HD, art: ['hochScheibe'] },
  Bielefeld: { flach: 1, q: HD, art: ['hochBunt'] },
  Wuppertal: { flach: 1, q: HD, art: ['hochScheibe'] },
  Dresden: { keins: 'barocke Altstadt, keins ab 100 m', q: HD },
  Münster: { keins: 'keins ab 100 m', q: HD },

  Wien: { echt: 30, ab: 100, q: 'de:Liste der Hochhäuser in Wien', aussen: true, art: EUROPA },
  Zürich: { echt: 1, ab: 100, q: en('Switzerland'), art: ['hochScheibe'] },
  Graz: { keins: 'keine Quelle gefunden' },
  Amsterdam: { echt: 11, ab: 100, q: en('Amsterdam'), aussen: true, art: ['hochKisten', 'hochKlinker', 'hochWohn'] },
  Rotterdam: { echt: 27, ab: 100, q: en('Rotterdam'), art: ['hochKisten', 'hochWohn', 'hochScheibe', 'hochKlinker', 'hochSchraeg', 'hochRund', 'hochStahl'] },
  Brüssel: { echt: 19, ab: 100, q: en('Brussels'), art: EUROPA },
  Kopenhagen: { echt: 4, ab: 100, q: en('Copenhagen'), aussen: true, art: NORDEN },
  Stockholm: { echt: 6, ab: 100, q: en('Stockholm'), aussen: true, art: NORDEN },
  Göteborg: { echt: 3, ab: 100, q: en('Sweden'), art: NORDEN },
  Malmö: { echt: 2, ab: 100, q: en('Sweden'), art: ['hochWohn', 'hochKisten'] },
  Oslo: { echt: 2, ab: 100, q: en('Norway'), art: ['hochSchraeg', 'hochScheibe'] },
  Helsinki: { echt: 5, ab: 100, q: en('Helsinki'), aussen: true, art: NORDEN },
  Warschau: { echt: 33, ab: 100, q: en('Warsaw'), art: ['hochSchraeg', 'hochStahl', 'hochRund', 'hochScheibe', 'hochStein', 'hochKisten', 'hochWohn', 'hochBank'] },
  Krakau: { echt: 2, ab: 100, q: en('Poland'), aussen: true, art: ['hochScheibe'] },
  Danzig: { echt: 2, ab: 100, q: en('Poland'), aussen: true, art: ['hochRund'] },
  Prag: { echt: 3, ab: 100, q: en('Prague'), aussen: true, art: ['hochScheibe', 'hochRund'] },
  Vilnius: { echt: 2, ab: 100, q: en('Lithuania'), art: ['hochScheibe', 'hochSchraeg'] },
  London: { echt: 43, ab: 150, q: WELT, art: ['hochSchraeg', 'hochStahl', 'hochRund', 'hochKisten', 'hochWohn', 'hochScheibe', 'hochStein', 'hochBank'] },
  Liverpool: { echt: 4, ab: 100, q: 'en:List of tallest buildings and structures in Liverpool', art: ['hochWohn', 'hochScheibe', 'hochRund'] },
  Dublin: { keins: 'das höchste ist 82 m hoch', q: 'en:List of tallest buildings and structures in Dublin' },
  Paris: { keins: 'seit 1977 in der Innenstadt höchstens sieben Geschosse', q: 'en:List of tallest buildings and structures in the Paris region' },
  Marseille: { echt: 2, ab: 100, q: en('France'), art: SUEDEN },
  Nizza: { keins: 'nicht in der Liste', q: en('France') },
  Mailand: { echt: 18, ab: 100, q: en('Milan'), art: ['hochSchraeg', 'hochWohn', 'hochScheibe', 'hochRund', 'hochKisten', 'hochStahl'] },
  Turin: { echt: 3, ab: 100, q: en('Italy'), art: ['hochScheibe', 'hochStein'] },
  Rom: { keins: 'die zwei der Liste stehen weit vor der Stadt', q: en('Italy') },
  Palermo: { keins: 'nicht in der Liste', q: en('Italy') },
  Barcelona: { echt: 9, ab: 100, q: en('Barcelona'), aussen: true, art: SUEDEN },
  Valencia: { echt: 3, ab: 100, q: en('Spain'), art: SUEDEN },
  Bilbao: { echt: 2, ab: 100, q: en('Spain'), art: ['hochSchraeg', 'hochScheibe'] },
  Palma: { keins: 'nicht in der Liste', q: en('Spain') },
  Lissabon: { echt: 4, ab: 100, q: en('Lisbon'), aussen: true, art: SUEDEN },
  Amman: { echt: 7, ab: 100, q: en('Amman'), art: ['hochStein', 'hochHotel', 'hochScheibe', 'hochSchraeg'] },
  Jerewan: { keins: 'keine Quelle gefunden' },
  Kapstadt: { echt: 10, ab: 100, q: en('Cape Town'), art: ['hochStein', 'hochHotel', 'hochScheibe', 'hochSchraeg', 'hochKisten'] },
  Tokio: { echt: 200, ab: 150, q: WELT, art: JAPAN },
  Osaka: { echt: 47, ab: 150, q: WELT, art: JAPAN },
  'New York City': { echt: 328, ab: 150, q: WELT, art: ['hochDeco', 'hochStahl', 'hochStein', 'hochKupfer', 'hochNadel', 'hochWohn', 'hochKlinker', 'hochDeco', 'hochBank', 'hochSchraeg'] },
  Chicago: { echt: 137, ab: 150, q: WELT, art: ['hochStahl', 'hochDeco', 'hochRund', 'hochStein', 'hochKupfer', 'hochKlinker', 'hochWohn', 'hochBank', 'hochScheibe'] },
  Miami: { echt: 73, ab: 150, q: WELT, art: KUESTE },
  Houston: { echt: 40, ab: 150, q: WELT, art: AMERIKA },
  'Los Angeles': { echt: 32, ab: 150, q: WELT, art: AMERIKA },
  'San Francisco': { echt: 27, ab: 150, q: WELT, art: ['hochDeco', 'hochStein', 'hochWohn', 'hochSchraeg', 'hochStahl', 'hochKupfer', 'hochRund'] },
  Vancouver: { echt: 72, ab: 100, q: en('Vancouver'), art: ['hochWohn', 'hochRund', 'hochWohn', 'hochSchraeg', 'hochKisten', 'hochScheibe', 'hochStahl'] },
  Seattle: { echt: 54, ab: 122, q: en('Seattle'), art: AMERIKA },
  Detroit: { echt: 39, ab: 91, q: en('Detroit'), art: ['hochDeco', 'hochKlinker', 'hochStein', 'hochKupfer', 'hochRund', 'hochStahl'] },
  Portland: { echt: 4, ab: 150, q: en('Portland, Oregon'), art: ['hochKlinker', 'hochStein', 'hochWohn', 'hochScheibe'] },
  Orlando: { echt: 12, ab: 91, q: en('Orlando'), art: KUESTE },
  'Fort Worth': { echt: 11, ab: 91, q: en('Fort Worth, Texas'), art: ['hochKlinker', 'hochStein', 'hochDeco', 'hochScheibe'] },
  Monterrey: { echt: 28, ab: 115, q: en('Monterrey'), art: KUESTE },
  Anaheim: { keins: 'keine Quelle gefunden' },
  'Santo Domingo Este': { keins: 'keine Quelle gefunden' },
};

/** So viele Türme stehen höchstens in einem Ort: Mehr passen nicht zwischen die Häuser von 1,2 km Straße. */
export const HOCHHAUS_MAX = 22;

/**
 * Die Hochhäuser einer Stadt: { zahl, art, aussen }. Aus n echten werden 1,1 · n^0,7 im Ort (aus 3 zwei, aus 44 sechzehn): So
 * bleibt die Reihenfolge der Städte, obwohl der Ort nur 1,2 km lang ist.
 */
export function hochhaeuserIn(key) {
  const s = HOCHHAUS_STAEDTE[key];
  if (!s || s.keins) return { zahl: 0, art: [], aussen: false };
  const zahl = s.flach ?? Math.max(1, Math.min(HOCHHAUS_MAX, Math.round((s.aussen ? 0.55 : 1.1) * s.echt ** 0.7)));
  return { zahl, art: s.art, aussen: !!s.aussen };
}

/** Grundstück der Türme [Breite an der Straße, Tiefe] in Metern, damit der Plan rechnen kann, ohne sie zu bauen. */
export const HOCHHAUS_MASSE = {
  hochBank: [32, 30], hochRund: [28, 27], hochStein: [30, 29], hochWohn: [30, 28], hochScheibe: [36, 24], hochKisten: [32, 28],
  hochSchraeg: [30, 28], hochStahl: [34, 28], hochZwilling: [40, 27], hochKlinker: [28, 26], hochBunt: [34, 20], hochHotel: [34, 26],
  hochDeco: [38, 34], hochKupfer: [32, 30], hochNadel: [24, 24], hochTokio: [27, 24],
};
