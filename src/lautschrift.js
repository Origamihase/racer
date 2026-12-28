// Lautschrift für die Stimmen: Was sie zu lesen bekommen, damit es richtig klingt. Untertitel und Chat zeigen weiter das
// richtige Wort, und die geschätzte Dauer eines Satzes rechnet mit ihm (speech.js aussprache, beginne).
//
// (Der Eigentümer, 24.12.2026: „Bei den Durchsagen wird "handmade" zB deutsch ausgesprochen. Könnten wir, ähnlich wie beim
// Sync-Code am Anfang zwar das richtige Wort schreiben, aber für das TTS eine Lautschrift für Sprachdurchsagen wie diese
// verwenden?“ und „Bei 5 Jobs wird "200." nicht als zweihundert punkt sondern als zweihunderste ausgesprochen“; am
// 26.12.2026: „"Mitleidskäufe" wird leider falsch ausgesprochen.“)

/**
 * So geschrieben – so gesprochen. Eine deutsche Stimme kennt die meisten englischen Wörter (live, Stream, Boost, Five
 * Jobs, Partypeople …) und die meisten Orte. Hier steht nur, was sie falsch liest: Aus „handmade“ wird „hant-ma-de“, aus
 * „DJ“ „De-Jott“ – und umgekehrt aus dem See ein englischer „Sie“.
 *
 * Welche Laute sie spricht, ist gemessen, für das Wort und für seine Lautschrift (lautlos mit den deutschen Stimmen von
 * Windows: System.Speech, PhonemeReached): am 24.12.2026 alles Auffällige, am 26.12.2026 jedes gesprochene Wort und jeder
 * Satz, verglichen mit den Lauten, die dort stehen müssten. Ein neues Wort genauso messen oder anhören: Was aussieht, als
 * müsste es klingen, klingt oft nicht. „ai“ liest sie englisch („ei“ schreiben), ein „hd“ am Ende als „hd“ („ht“), „Seh“
 * und Wörter ohne Vokal buchstabiert sie, ein x am Ende ist eine römische Zehn („Birx“ wird „Birzehn“), „-chen“ wird oft
 * „tschen“. „Spenden“ klingt wie „Spende“, klein geschrieben stimmt es, und „selbst.“ am Satzende wie „selbstständig“.
 */
export const LAUTSCHRIFT = {
  // Englisch
  'already': 'all ready',
  'bag in the bag': 'Bäck in the Bäck',
  'bands': 'Bänds',
  'bastelstream': 'Bastel-Stream',
  'bayside-brunnen': 'Bayside Brunnen',
  'blub': 'Blubb',
  'bluescreen': 'Bluhskrihn',
  'chopper': 'Tschopper',
  'comic sans': 'Comic Sanns',
  'cutter': 'Kattah',
  'destroyer': 'Distreuer',
  'dj': 'Die-Dscheh',
  'eine band': 'eine Bänd',
  'eine cap': 'eine Käpp',
  'einer band': 'einer Bänd',
  'ey': 'Äj',
  'finally': 'Feinelli',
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
  'keine band': 'keine Bänd',
  'lake': 'Lehk',
  "let's": 'Letts',
  'looping': 'Luhping',
  'loopings': 'Luhpings',
  'lootbox': 'Luhtbox',
  'mods': 'Moz',
  'nicer': 'neißer',
  'once i': 'Once Ei',
  'road trip': 'Rohd Trip',
  'roomtour': 'Ruhmtour',
  'safety-car': 'Sehfti-Kar',
  'sightseeing': 'Seitßieing',
  'slushi': 'Slaschi',
  'spawnen': 'spohnen',
  'steele': 'Stiel',
  'streamkosten': 'Stream-Kosten',
  'total': 'totahl',
  'twitchcon': 'Twitsch-Konn',
  'water': 'Wohter',
  'waterwall': 'Wohter-Woll',
  'what a': 'uotta',

  // Deutsche Wörter, die sie englisch, zu kurz oder als Abkürzung liest
  'abwechslung': 'Ab-Wechslung',
  'ahoi': 'Aheu',
  'aktiviere': 'aktiviereh',
  'axolotl': 'Aksolottel',
  'bändiger': 'Bänndiger',
  'basteleien': 'Basteleihen',
  'bodenpommes': 'Boden-Pommess',
  'bonscher': 'Bonntscher',
  'boot': 'Boht',
  'brünnchen': 'Brünnchenn',
  'burger': 'Börger',
  'daddeldu': 'Datteldu',
  'das band': 'das Bannt',
  'deo': 'Deh-o',
  'der ice': 'der I-C-E',
  'drachentöter': 'Drachen-Töter',
  'ein band': 'ein Bannt',
  'einen hub': 'einen Huhbb',
  'eskalateur': 'Eskalatör',
  'farbkanone': 'Farb-Kanone',
  'figürchen': 'Fiegührchen',
  'floß': 'Flohß',
  'flosse': 'Fllosse',
  'gedanklich': 'gedank-lich',
  'gerempelt': 'ge-rempelt',
  'geruchssinn': 'Ge-Ruchssinn',
  'geschummelt': 'ge-schummelt',
  'grotte': 'Grrotte',
  'gruselgefahr': 'Grusel-Gefahr',
  'gruselgeschichte': 'Grusel-Geschichte',
  'gude': 'Guhde',
  'gully': 'Gulli',
  'gusseisen': 'Guss-Eisen',
  'helau': 'Hehlau',
  'hoorig': 'Horig',
  'hü hott': 'Hüh hot',
  'iiih': 'Ieh',
  'irgendwen': 'irgend-wen',
  'kapellchen': 'Kapällchen',
  'kogge': 'Kockge',
  'kran': 'Krahn',
  'krönchen': 'Krönhchen',
  'langweiligster': 'langweihligster',
  'laufband': 'Laufbannt',
  'laufbandrad': 'Laufbannt-Rad',
  'limo': 'Liemo',
  'loser': 'Luhser',
  'manometer': 'Mano-Meter',
  'marktstätte': 'Markt-Stätte',
  'meeresbrise': 'Meeres-Brise',
  'ortsspenden': 'Orts-Spennden',
  'pappmaché': 'Pappmascheh',
  'patina': 'Pátina',
  'pergola': 'Per-Gola',
  'pit-pat': 'Pit-Patt',
  'plätschere': 'plätsche-Re',
  'pollern': 'Poll-ern',
  'pommes': 'Pomm-es',
  'progressives': 'progressiewes',
  'psst': 'Psitt',
  'rossbändiger': 'Ross-Bänndiger',
  'rotkäppchen': 'Rot-Käppchen',
  'saline': 'Salliehne',
  'scambetrugstüte': 'Scambetrugs-Tüte',
  'see': 'Seeh',
  'seehasen': 'Seeh-Hasen',
  'seemitte': 'Seeh-Mitte',
  'seepferdchen': 'Seeh-Pferdchen',
  'selbst.': 'selpst.',
  "sieht's": "siehtt's",
  'spenden': 'spenden',
  'spendeneskalation': 'Spennden-Eskalation',
  'tänzchen': 'Tänzchenn',
  'tiramisu': 'Tieramisu',
  'toilette': 'Toalette',
  'türmchen': 'Türmchenn',
  'valider': 'vahlider',
  'vögelchen': 'Vögelchenn',
  'wasserband': 'Wasserbannt',
  'wegfliegt': 'weckfliegt',
  'wegfließen': 'weckfließen',
  'wegschauen': 'weckschauen',
  'wiesn': 'Wiesen',
  'zicklein': 'Zick-Lein',

  // Orte, Autobahnkreuze, Ladeparks und Brunnen
  'adderley': 'Edderli',
  'al qaşr': 'Al Kassehr',
  'alcamo': 'Allkamo',
  'ålesund': 'Ohlesund',
  'åndalsnes': 'Onndalsnes',
  'apollon': 'Apolon',
  'aranda': 'Aránda',
  'årdalstangen': 'Ohrdalstangen',
  'arion': 'Ahrion',
  'arionbrunnen': 'Ahrionbrunnen',
  'arles': 'Arl',
  'arona': 'Arohna',
  'arras': 'Arrass',
  'aţ ţafīlah': 'At Tafila',
  'bagn': 'Bangen',
  'beaugency': 'Boschansi',
  'beaune': 'Bohn',
  'bebel': 'Behbel',
  'bedburdyck': 'Bettburdyck',
  'bellinghoven': 'Bellinghofen',
  'bellinzona': 'Bellinnzona',
  'bellona': 'Bellonna',
  'belvedere': 'Bellwedehre',
  'bethesda': 'Betäsda',
  'béziers': 'Besie-eh',
  'binger': 'Bing-er',
  'birx': 'Birgs',
  'brünchen': 'Brünnichen',
  'buchten': 'Buchtenn',
  'bureå': 'Bureoh',
  'candasnos': 'Kandasnos',
  'caorle': 'Ka-orle',
  'castelnuovo scrivia': 'Kastellnuowo Skriwia',
  'castiglione dei': 'Kastiljohne de-i',
  'celrà': 'Sellra',
  'céret': 'Seräh',
  'cervaro': 'Tscherrwaro',
  'châteauneuf-du-rhône': 'Schattonöff-dü-Rohn',
  'chęciny': 'Hentschini',
  "cortina d'ampezzo": 'Kortina Dampezzo',
  'cottonwood': 'Cottenwudd',
  'crumbach': 'Krumbach',
  'cuvilly': 'Küwieji',
  'cypress': 'Seipress',
  'dalsjöfors': 'Dalschöfors',
  "debevic's": 'Debbewicks',
  'diemelsee': 'Diehmelsee',
  'dießen': 'Dihßen',
  'dinxperlo': 'Dinks-Perlo',
  'dombås': 'Dommbohs',
  'draitschbrunnen': 'Dreitschbrunnen',
  'druskininkai': 'Druskininkei',
  'duero': 'Du-ehro',
  'duszniki': 'Duschnicki',
  'echallens': 'Eschalla',
  'edersee': 'Eder-Seeh',
  'elendsbergquelle': 'Elends-Bergquelle',
  'embarcadero': 'Embarkadehro',
  'enschede': 'Ennschede',
  'essômes-sur-marne': 'Essohm sür Marn',
  'évora': 'Ehwora',
  'èze': 'Ähs',
  'fellsmere': 'Fellsmier',
  'flassans-sur-issole': 'Flassang-sür-Issoll',
  'folkestone': 'Fohksten',
  'fort worth': 'Fort Wörs',
  'frosinone': 'Frosinohne',
  'galatea': 'Galathea',
  'galateabrunnen': 'Galatheabrunnen',
  'gambacher': 'Gammbacher',
  'georgsbrunnen': 'Georgs-Brunnen',
  'glewe': 'Glehwe',
  'goar': 'Go-ahr',
  'godesberg': 'Godes-Berg',
  'goller': 'Goll-er',
  'grandscape': 'Grand-Scape',
  'güldengossa': 'Gülden-Gossa',
  'halhjem': 'Halljemm',
  'havis': 'Hawiss',
  'hennesee': 'Hennehsee',
  'heumar': 'Heu-Mar',
  'hidalgo': 'Iedalgo',
  'houiller': 'Uiller',
  'hrušovany u brna': 'Hruschowani u Brrna',
  'hubbard': 'Habbard',
  'iisalmi': 'Iesalmi',
  'janowie': 'Jahnoffje',
  'janowo': 'Jahnowo',
  'janus': 'Jahnuss',
  'jerewan': 'Jerewahn',
  'johnson city': 'Dschonsen City',
  'joutsa': 'Johutsa',
  'jyväskylä': 'Jüwäskülä',
  'kaivokatos': 'Keiwo-Kattos',
  'kamener': 'Kahmener',
  'kapverden': 'Kappwerden',
  'katowice': 'Kattowitze',
  'kehriger': 'Kehrigah',
  'kissimmee': 'Kissimih',
  'kłomnice': 'Kwomnitze',
  'köckern': 'Köck-Ern',
  'kög': 'Köhk',
  'kragerø': 'Kragerö',
  'krozingen': 'Krohzingen',
  'kump': 'Kummp',
  'ladepark ii': 'Ladepark Ieh', // (in Finnland; „Ii“ allein wäre eine römische Zwei)
  'lake buena vista': 'Lehk Bu-ehna Vista',
  'levanto': 'Lehwanto',
  'lewin brzeski': 'Lewin Bschässki',
  'lodz': 'Lodsch',
  'longchamp': 'Longschang',
  'lotter': 'Lotta',
  'lovosice': 'Lohwositze',
  'lügde': 'Lüchte',
  'lügder': 'Lüchter',
  'marengo': 'Marengoh',
  'marietta-alderwood': 'Marietta-Ollderwudd',
  'masséna': 'Massena',
  'minerva': 'Mienerwa',
  'minervabrunnen': 'Mienerwabrunnen',
  'modena': 'Mohdena',
  'moglia': 'Mollja',
  'mont-roig del camp': 'Mont-Rotsch del Kamp',
  'montjuïc': 'Montschuik',
  'narbonne': 'Narbonn',
  'nîmes': 'Niem',
  'novska': 'Nofska',
  'nürburg': 'Nührburg',
  'nymphäum': 'Nymphä-um',
  'oceanus': 'Ozeahnus',
  'oker': 'Ohker',
  'pancorbo': 'Pankorbo',
  'paradiso degli aranci': 'Paradieso delji Arantschi',
  'parthenaue': 'Parten-Aue',
  'penkridge': 'Penkridsch',
  'pio': 'Pi-o',
  'pis': 'Piss',
  'pizzo': 'Pittso',
  "pont-de-l'isère": 'Pong-de-Lisähr',
  'pont-de-vaux': 'Pong-de-Woh',
  'rače': 'Rahtsche',
  'råholt': 'Rohholt',
  'rastatt': 'Raschtatt',
  'rawa': 'Rahwah',
  'reiskirchener': 'Reis-Kirchener',
  'reliance': 'Rileiens',
  'roade': 'Rohdt',
  'roche-lez-beaupré': 'Rosch-leh-Bopreh',
  'rødby': 'Rödbü',
  'rozvadov': 'Rosswadoff',
  'rozvadově': 'Rosswadoffje',
  'rubens': 'Ruhbens',
  'rzeszów': 'Schäschuff',
  'sainte-menehould': 'Sängt Menuh',
  'san savino': 'San Sahwino',
  'sassendorf': 'Sassendorrf',
  'savona': 'Sawohna',
  'saxonia': 'Saxohnia',
  'seepferdchenbrunnen': 'Seeh-Pferdchenbrunnen',
  'shinshiro': 'Schinschiro',
  'sławno': 'Slafno',
  'sławoborze': 'Slawobosche',
  'slubice': 'Slubitze',
  'słupca': 'Slupza',
  'sochaczew': 'Sochatscheff',
  'sondrio': 'Sonndrio',
  'sosberg': 'Sohsberg',
  'sosberger': 'Sohsberger',
  'spreeau': 'Spree-Au',
  'stanwood': 'Stänwudd',
  'strzegowo': 'Stschegowo',
  'stuer': 'Stuhr',
  'summerton': 'Sammerten',
  'tanglewilde-thompson place': 'Tängelweild-Tommsen Plehs',
  'tarnów': 'Tarnuff',
  'teplice': 'Tepplitze',
  'tilst': 'Tillst',
  'tirano': 'Tirrahno',
  'torino': 'Toríno',
  'trierer': 'Trihrer',
  'tritonen': 'Trietonen',
  'tritonenbrunnen': 'Trietonenbrunnen',
  'ugchelen': 'Üchelen',
  'ulsberg': 'Ullsberg',
  'utsubo': 'Uzubo',
  'vaillancourt': 'Wajankuhr',
  'vallo': 'Wallo',
  'veddel': 'Feddel',
  'ventimiglia': 'Ventimilja',
  'vikeså': 'Wiekesoh',
  'villefranche-de-lauragais': 'Villefranche-de-Loragäh',
  'vittorio veneto': 'Vittorio Wehneto',
  'warder': 'Warrder',
  'warrington': 'Worringten',
  'westhofener': 'West-Hofener',
  'włocławek': 'Wlotzlaweck',
  'wurster': 'Wursta',
  'wyk': 'Wiek',
  'żaka': 'Schaka',
  'zambrów': 'Sambruff',
  'zaragoza': 'Saragossa',
  'zernez': 'Zernetz',
  'zgorzelec': 'Sgoscheletz',
  'ziesar': 'Zi-ehsar',

  // Andere Sprachen
  'barew': 'Bareff',
  'boulangerie': 'Bulongscherie',
  'buongiorno': 'Bu-ondschorno',
  'cześć': 'Tscheschtsch',
  'danske': 'Dannske',
  'daszyńskiego': 'Daschinskjego',
  "de l'obélisque": 'delobelisk',
  'du village': 'dü wielasch',
  'ett': 'et',
  'font': 'Fonnt',
  'fontana': 'Fontána',
  'fontana di': 'Fontána die',
  'fontanna': 'Fontána',
  'fonte': 'Fonnte',
  'funghi': 'Funggi',
  'groeten uit': 'Gruhten eut',
  'hola': 'Ola',
  "jet d'eau": 'Schädo',
  'kašna': 'Kaschna',
  'klot': 'Kluht',
  'konnichiwa': 'Konnitschiwa',
  'la croix': 'la Kroa',
  'labas': 'Lahbas',
  'les quatre dames': 'leh kattre Damm',
  'município': 'Munissipio',
  'neuf': 'Nöff',
  'pampeliška': 'Pampelischka',
  'pas op': 'Pass op',
  'plac': 'Platz',
  "place d'armes": 'Pláss Darm',
  'plads': 'Pláss',
  'praça': 'Prassa',
  'przyjaźni': 'Bschijaschni',
  'salut': 'Sallü',
  'terve': 'Terrwe',
};

const LAENGSTE_ZUERST = Object.keys(LAUTSCHRIFT).sort((a, b) => b.length - a.length);
// (der Buchstabe davor steht als Gruppe im Muster und nicht als Rückblick, \p{L} ausgeschrieben: mindestbrowser-test)
const BUCHSTABE = 'A-Za-zÀ-ÖØ-öø-ſ';
const WOERTER = new RegExp(`(^|[^${BUCHSTABE}])(${LAENGSTE_ZUERST.map((w) => w.replace(/\./g, '\\.').replace(/'/g, "['’]")).join('|')})(?![${BUCHSTABE}])`, 'gi');
// „Mitleidskäufe“ (der Eigentümer, 26.12.2026: „"Mitleidskäufe" wird leider falsch ausgesprochen. TTS scheitert an äu“):
// Ein zusammengesetztes Wort auf „-käufe“ oder „-läufe“ zerlegt eine Stimme falsch, „Mitleidskä-ufe“, „Überlä-ufe“. Alles
// andere mit „äu“ liest sie richtig, auch „Mitleidskäufen“, „Käufe“, „läuft“ und „Säule“, dazu „Einkäufe“, „Verkäufe“,
// „Abläufe“ und „Verläufe“. Mit einem Bindestrich an der Fuge stimmt es: „Mitleids-Käufe“.
const KAEUFE = new RegExp(`([${BUCHSTABE}]{2,})([kl])(äufe)(?![${BUCHSTABE}])`, 'gi');

/**
 * Der Satz, wie eine Stimme ihn lesen soll. Gemeint sind ganze Wörter, groß oder klein, auch in Wörtern mit Bindestrich
 * („Freestyle-Rap“). Dazu zwei Regeln: „-käufe“ und „-läufe“ bekommen einen Bindestrich davor (KAEUFE), und vor einem
 * Bindestrich steht „TV“ für sich: „BrunnenTV“ liest sie richtig, „SkylineTV-Hut“ aber als „Skylinetfau-Hut“.
 */
export const lautschrift = (text) =>
  text
    .replace(WOERTER, (_, davor, wort) => davor + LAUTSCHRIFT[wort.toLowerCase().replace(/’/g, "'")])
    .replace(KAEUFE, (wort, vorn, k, ende) => (/(?:ein|ver|ab)$/i.test(vorn) ? wort : `${vorn}-${k.toUpperCase()}${ende}`))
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
