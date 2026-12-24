// Lautschrift für die Stimmen: Was sie zu lesen bekommen, damit es richtig klingt. Untertitel und Chat zeigen weiter das
// richtige Wort, und die geschätzte Dauer eines Satzes rechnet mit ihm (speech.js aussprache, beginne).
//
// (Der Eigentümer, 24.12.2026: „Bei den Durchsagen wird "handmade" zB deutsch ausgesprochen. Könnten wir, ähnlich wie beim
// Sync-Code am Anfang zwar das richtige Wort schreiben, aber für das TTS eine Lautschrift für Sprachdurchsagen wie diese
// verwenden?“ und „Bei 5 Jobs wird "200." nicht als zweihundert punkt sondern als zweihunderste ausgesprochen“)

/**
 * So geschrieben – so gesprochen. Eine deutsche Stimme kennt die meisten englischen Wörter (live, Stream, Boost, Five
 * Jobs, Partypeople …) und die meisten Orte. Hier steht nur, was sie falsch liest: Aus „handmade“ wird „hant-ma-de“, aus
 * „DJ“ „De-Jott“ – und umgekehrt aus dem See ein englischer „Sie“.
 *
 * Welche Laute sie spricht, ist gemessen (24.12.2026, lautlos mit den deutschen Stimmen von Windows: System.Speech,
 * PhonemeReached), für das Wort und für seine Lautschrift. Ein neues Wort genauso messen oder anhören: Was aussieht, als
 * müsste es klingen, klingt oft nicht. „ai“ liest sie englisch („ei“ schreiben), ein „hd“ am Ende als „hd“ („ht“), „Seh“
 * und Wörter ohne Vokal buchstabiert sie, ein x am Ende ist eine römische Zehn („Birx“ wird „Birzehn“).
 */
export const LAUTSCHRIFT = {
  // Englisch
  'already': 'all ready',
  'bands': 'Bänds',
  'bastelstream': 'Bastel-Stream',
  'bluescreen': 'Bluhskrihn',
  'chopper': 'Tschopper',
  'comic sans': 'Comic Sanns',
  'cutter': 'Kattah',
  'destroyer': 'Distreuer',
  'dj': 'Die-Dscheh',
  'eine cap': 'eine Käpp',
  'fleetball': 'Flietball',
  'fountain': 'Faunten',
  'freestyle': 'Friesteil',
  'gimbal': 'Gimbel',
  'greenscreen': 'Grihnskrihn',
  'handmade': 'Händmeht',
  'howdy': 'Haudi',
  'international fountain': 'Internäschenel Faunten',
  'jingle': 'Dschingel',
  'justice': 'Dschastis',
  "let's": 'Letts',
  'looping': 'Luhping',
  'loopings': 'Luhpings',
  'lootbox': 'Luhtbox',
  'nicer': 'neißer',
  'once i': 'Once Ei',
  'road trip': 'Rohd Trip',
  'roomtour': 'Ruhmtour',
  'safety-car': 'Sehfti-Kar',
  'sightseeing': 'Seitßieing',
  'slushi': 'Slaschi',
  'spawnen': 'spohnen',
  'water': 'Wohter',
  'waterwall': 'Wohter-Woll',
  'what a': 'uotta',

  // Deutsche Wörter, die sie englisch, zu kurz oder als Abkürzung liest
  'ahoi': 'Aheu',
  'axolotl': 'Aksolottel',
  'boot': 'Boht',
  'burger': 'Börger',
  'das band': 'das Bannt',
  'deo': 'Deh-o',
  'drachentöter': 'Drachen-Töter',
  'ein band': 'ein Bannt',
  'einen hub': 'einen Huhbb',
  'eskalateur': 'Eskalatör',
  'figürchen': 'Fiegührchen',
  'gude': 'Guhde',
  'gully': 'Gulli',
  'helau': 'Hehlau',
  'hoorig': 'Horig',
  'laufband': 'Laufbannt',
  'laufbandrad': 'Laufbannt-Rad',
  'limo': 'Liemo',
  'patina': 'Pátina',
  'pit-pat': 'Pit-Patt',
  'psst': 'Psitt',
  'saline': 'Salliehne',
  'see': 'Seeh',
  'seehasen': 'Seeh-Hasen',
  'seemitte': 'Seeh-Mitte',
  'seepferdchen': 'Seeh-Pferdchen',
  'toilette': 'Toalette',
  'wasserband': 'Wasserbannt',
  'wiesn': 'Wiesen',

  // Orte, Autobahnkreuze und Brunnen
  'adderley': 'Edderli',
  'apollon': 'Apolon',
  'arion': 'Ahrion',
  'arionbrunnen': 'Ahrionbrunnen',
  'arles': 'Arl',
  'arona': 'Arohna',
  'bay lake': 'Bay Lehk',
  'bebel': 'Behbel',
  'bedburdyck': 'Bettburdyck',
  'bellona': 'Bellonna',
  'belvedere': 'Bellwedehre',
  'bethesda': 'Betäsda',
  'béziers': 'Besie-eh',
  'binger': 'Bing-er',
  'birx': 'Birgs',
  'brünchen': 'Brünnichen',
  'caorle': 'Ka-orle',
  'celrà': 'Sellra',
  'céret': 'Seräh',
  'crumbach': 'Krumbach',
  'diemelsee': 'Diehmelsee',
  'dießen': 'Dihßen',
  'dinxperlo': 'Dinks-Perlo',
  'draitschbrunnen': 'Dreitschbrunnen',
  'edersee': 'Eder-Seeh',
  'embarcadero': 'Embarkadehro',
  'enschede': 'Ennschede',
  'èze': 'Ähs',
  'fort worth': 'Fort Wörs',
  'galatea': 'Galathea',
  'galateabrunnen': 'Galatheabrunnen',
  'georgsbrunnen': 'Georgs-Brunnen',
  'glewe': 'Glehwe',
  'goar': 'Go-ahr',
  'goller': 'Goll-er',
  'grandscape': 'Grand-Scape',
  'güldengossa': 'Gülden-Gossa',
  'halhjem': 'Halljemm',
  'havis': 'Hawiss',
  'hennesee': 'Hennehsee',
  'heumar': 'Heu-Mar',
  'janowie': 'Jahnoffje',
  'janowo': 'Jahnowo',
  'janus': 'Jahnuss',
  'jerewan': 'Jerewahn',
  'kaivokatos': 'Keiwo-Kattos',
  'kamener': 'Kahmener',
  'katowice': 'Kattowitze',
  'kehriger': 'Kehrigah',
  'kissimmee': 'Kissimih',
  'köckern': 'Köck-Ern',
  'kög': 'Köhk',
  'krozingen': 'Krohzingen',
  'kump': 'Kummp',
  'lake buena vista': 'Lehk Bu-ehna Vista',
  'lodz': 'Lodsch',
  'longchamp': 'Longschang',
  'lotter': 'Lotta',
  'lügde': 'Lüchte',
  'lügder': 'Lüchter',
  'masséna': 'Massena',
  'minerva': 'Mienerwa',
  'minervabrunnen': 'Mienerwabrunnen',
  'modena': 'Mohdena',
  'montjuïc': 'Montschuik',
  'narbonne': 'Narbonn',
  'nîmes': 'Niem',
  'oceanus': 'Ozeahnus',
  'oker': 'Ohker',
  'parthenaue': 'Parten-Aue',
  'pio': 'Pi-o',
  'pis': 'Piss',
  "pont-de-l'isère": 'Pong-de-Lisähr',
  'rastatt': 'Raschtatt',
  'rawa': 'Rahwah',
  'reiskirchener': 'Reis-Kirchener',
  'rozvadov': 'Rosswadoff',
  'rozvadově': 'Rosswadoffje',
  'rubens': 'Ruhbens',
  'savona': 'Sawohna',
  'saxonia': 'Saxohnia',
  'seepferdchenbrunnen': 'Seeh-Pferdchenbrunnen',
  'slubice': 'Slubitze',
  'sondrio': 'Sonndrio',
  'sosberg': 'Sohsberg',
  'sosberger': 'Sohsberger',
  'spreeau': 'Spree-Au',
  'stuer': 'Stuhr',
  'teplice': 'Tepplitze',
  'torino': 'Toríno',
  'tritonen': 'Trietonen',
  'tritonenbrunnen': 'Trietonenbrunnen',
  'utsubo': 'Uzubo',
  'vaillancourt': 'Wajankuhr',
  'vallo': 'Wallo',
  'veddel': 'Feddel',
  'warder': 'Warrder',
  'westhofener': 'West-Hofener',
  'wurster': 'Wursta',
  'wyk': 'Wiek',
  'żaka': 'Schaka',
  'zaragoza': 'Saragossa',
  'zernez': 'Zernetz',
  'zgorzelec': 'Sgoscheletz',
  'ziesar': 'Zi-ehsar',

  // Andere Sprachen
  'barew': 'Bareff',
  'boulangerie': 'Bulongscherie',
  'buongiorno': 'Bu-ondschorno',
  'cześć': 'Tscheschtsch',
  'font': 'Fonnt',
  'fontana': 'Fontána',
  'fontana di': 'Fontána die',
  'fontanna': 'Fontána',
  'fonte': 'Fonnte',
  'groeten uit': 'Gruhten eut',
  'hola': 'Ola',
  'kašna': 'Kaschna',
  'konnichiwa': 'Konnitschiwa',
  'la croix': 'la Kroa',
  'labas': 'Lahbas',
  'município': 'Munissipio',
  'neuf': 'Nöff',
  'pampeliška': 'Pampelischka',
  'pas op': 'Pass op',
  'praça': 'Prassa',
  'terve': 'Terrwe',
};

const LAENGSTE_ZUERST = Object.keys(LAUTSCHRIFT).sort((a, b) => b.length - a.length);
// (der Buchstabe davor steht als Gruppe im Muster und nicht als Rückblick, \p{L} ausgeschrieben: mindestbrowser-test)
const BUCHSTABE = 'A-Za-zÀ-ÖØ-öø-ſ';
const WOERTER = new RegExp(`(^|[^${BUCHSTABE}])(${LAENGSTE_ZUERST.map((w) => w.replace(/'/g, "['’]")).join('|')})(?![${BUCHSTABE}])`, 'gi');

/**
 * Der Satz, wie eine Stimme ihn lesen soll. Gemeint sind ganze Wörter, groß oder klein, auch in Wörtern mit Bindestrich
 * („Freestyle-Rap“). Und vor einem Bindestrich steht „TV“ für sich: „BrunnenTV“ liest sie richtig, „SkylineTV-Hut“ aber
 * als „Skylinetfau-Hut“.
 */
export const lautschrift = (text) =>
  text
    .replace(WOERTER, (_, davor, wort) => davor + LAUTSCHRIFT[wort.toLowerCase().replace(/’/g, "'")])
    .replace(/([a-z])TV(?=-)/g, '$1 TV');

const ZIFFERN = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
const BIS_ZWANZIG = ['', 'ein', ...ZIFFERN.slice(2), 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

/** Jede Ziffer für sich: „1050“ wird „eins null fünf null“. */
export const ziffern = (zahl) => [...zahl].map((z) => ZIFFERN[z]).join(' ');

// (0 bis 999 vor einem weiteren Zahlwort: „ein“, „hundertein“; „hundert“ und „tausend“ ohne „ein“ davor)
const unterTausend = (n) => {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const rest = r < 20 ? BIS_ZWANZIG[r] : (r % 10 ? BIS_ZWANZIG[r % 10] + 'und' : '') + ZEHNER[Math.floor(r / 10)];
  return (h ? (h > 1 ? BIS_ZWANZIG[h] : '') + 'hundert' : '') + rest;
};

/** Die Zahl als Wort, von 0 bis 999.999; wieJahr: 1100 bis 1999 in Hunderten, „siebzehnhundertdreißig“. */
export function zahlwort(n, wieJahr = true) {
  if (!n) return ZIFFERN[0];
  const jahr = wieJahr && n >= 1100 && n < 2000;
  const teiler = jahr ? 100 : 1000;
  const t = Math.floor(n / teiler);
  const vorn = t ? (t > 1 ? unterTausend(t) : '') + (jahr ? 'hundert' : 'tausend') : '';
  return vorn + unterTausend(n % teiler) + (n % 100 === 1 ? 's' : '');
}

/** Nach diesen Wörtern ist eine Zahl mit Punkt eine Ordnungszahl („zum 3. Mal“, „unser 5. Stream“), am Anfang eines Satzes auch. */
const ORDNUNG_NACH = /(?:^|[.!?] |[„“"»«(]|\d\. (?:und|oder|bis) |(?:^|[^A-Za-zÀ-ÖØ-öø-ſ])(?:der|die|das|den|dem|des|am|im|vom|zum|zur|beim|ans|ins|euer|(?:ein|kein|unser|eur|mein|dein|sein|ihr|jed|dies)(?:e[nmrs]?)?) )$/i;
/** … und vor diesen immer, ebenso vor einem kleinen Buchstaben („der 3. und 4. Platz“): Da beginnt kein neuer Satz. */
const ORDNUNG_VOR = /^ (?:[a-zß-öø-ÿ]|(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Advent|Jahrhundert|Jahrtausend|FC)(?![a-zß-öø-ÿ]))/;
/** … am Ende eines Textes nur nach diesen: „Heute ist der 24.“, aber „Nimm die 5.“ */
const ORDNUNG_AM_ENDE = /(?:^|[^A-Za-zÀ-ÖØ-öø-ſ])(?:der|den|dem|am|vom|zum) $/i;

/**
 * Eine Zahl am Ende eines Satzes als Wort: Vor dem Punkt liest eine deutsche Stimme sie als Ordnungszahl, „Fahr einmal
 * Tempo 200.“ klingt wie „Tempo zweihundertster“. Eine echte Ordnungszahl („zum 3. Mal“, „im 19. Jahrhundert“) bleibt, wie
 * sie ist. Hängt die Zahl an einem Namen oder einer Straße („Birgit508.“, „auf der A44.“), ist sie nie eine.
 */
export function zahlAmSatzende(text) {
  return text.replace(/(^|[^\d.,:/])(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\.(?![\d.])/g, (ganz, davor, zahl, komma, i) => {
    const vorn = text.slice(0, i) + davor;
    const danach = text.slice(i + ganz.length);
    const haengt = /[A-Za-zÀ-ÖØ-öø-ſ_]/.test(davor);
    if (!haengt && !komma) {
      const ende = /^[“”"»«)]|^\s*$/.test(danach);
      if (ende ? ORDNUNG_AM_ENDE.test(vorn) : ORDNUNG_VOR.test(danach) || (ORDNUNG_NACH.test(vorn) && !/Nr\. $/.test(vorn))) return ganz;
    }
    const roh = zahl.replace(/\./g, '');
    // („felix_07“ und alles über 999.999: Ziffer für Ziffer)
    const wort = (roh.length > 1 && roh[0] === '0') || roh.length > 6 ? ziffern(roh) : zahlwort(+roh, roh === zahl);
    return `${davor}${haengt && davor !== '_' ? ' ' : ''}${wort}${komma ? ' Komma ' + ziffern(komma) : ''}.`;
  });
}
