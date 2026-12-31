// Lautschrift für die Stimmen (src/lautschrift.js; der Eigentümer, 24.12.2026: „Bei den Durchsagen wird "handmade" zB
// deutsch ausgesprochen. Könnten wir, ähnlich wie beim Sync-Code am Anfang zwar das richtige Wort schreiben, aber für das
// TTS eine Lautschrift für Sprachdurchsagen wie diese verwenden?“ und „Bei 5 Jobs wird "200." nicht als zweihundert punkt
// sondern als zweihunderste ausgesprochen“; am 26.12.2026: „"Mitleidskäufe" wird leider falsch ausgesprochen. TTS scheitert
// an äu“ und „"Mitleidskauf" wird richtig ausgesprochen“; am 28.12.2026: „"Tieflader" wird falsch ausgesprochen. Vielleicht
// hilft der TTS ein Bindestrich (Tief-Lader)“). Geprüft:
// 1. Jede Stimme bekommt die Lautschrift, Untertitel und geschätzte Dauer bleiben die des richtig geschriebenen Satzes.
// 2. Gemeint sind ganze Wörter, groß oder klein, auch vor und nach einem Bindestrich, und ein zweites Mal ändert nichts.
//    Namen aus dem Chat, die ihre Wörter aneinanderschreiben, bekommen Abstände, und kein anderes Wort.
// 3. Eine Zahl am Ende eines Satzes und ein Jahr vor 1900 werden ein Wort; Ordnungszahlen, Daten, Uhrzeiten und Beträge
//    bleiben.
// 4. In Streams und in allen Texten des Spiels endet kein gesprochener Satz mehr mit einer Ziffer vor dem Punkt.
//   node tools/lautschrift-test.mjs
import { readFileSync } from 'node:fs';
import { DURCHSAGEN, VOICES } from '../src/data.js';
import { LAUTSCHRIFT, lautschrift, zahlAmSatzende, zahlwort } from '../src/lautschrift.js';
import { PARKS } from '../src/map/parks.js';
import { Speech, aussprache, estimateSpeech } from '../src/speech.js';
import { dateien, zeichenketten } from './lib/quelltexte.mjs';
import { messen } from './sprache-probe.mjs';

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    console.error('FEHLER: ' + msg);
  }
};
const gleich = (ist, soll, was) => ok(ist === soll, `${was}: „${ist}“ statt „${soll}“`);

// --- 1. Was die Stimme bekommt, und was am Rand steht ------------------------------------------------------------------
{
  const alt = { window: globalThis.window, utt: globalThis.SpeechSynthesisUtterance };
  const gesagt = [];
  globalThis.window = { speechSynthesis: { getVoices: () => [{ name: 'Google Deutsch', lang: 'de-DE' }], speak: (u) => gesagt.push(u.text), cancel() {} } };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  const handmade = DURCHSAGEN.map((d) => d.text).find((t) => /\bhandmade\b/i.test(t)) ?? 'Aber dafür handmade.';
  const saetze = [
    [handmade, handmade.replace(/\bhandmade\b/i, 'Händmeht')],
    ['Fahr einmal Tempo 200.', 'Fahr einmal Tempo zweihundert.'],
    ['Danke an DJ_Jonas78. Zum 3. Mal!', 'Danke an Die-Dscheh Jonas achtundsiebzig. Zum 3. Mal!'],
    ['Ein Stand für Mitleidskäufe.', 'Ein Stand für Mitleids-Käufe.'],
    ['Zeit für einen Mitleidskauf!', 'Zeit für einen Mitleidskauf!'],
    ['Hupe den Brunnen auf dem Tieflader an.', 'Hupe den Brunnen auf dem Tief-Lader an.'],
    ['Danke an TanteKrümel!', 'Danke an Tante Krümel!'],
  ];
  try {
    for (const voice of Object.keys(VOICES))
      for (const [satz, soll] of saetze) {
        const sp = new Speech();
        let rand = null;
        let dauer = null;
        sp.say(satz, voice, { onStart: (d, text) => ([dauer, rand] = [d, text]) });
        sp.stopAll();
        gleich(gesagt.at(-1), soll, `Stimme ${voice}`);
        gleich(rand, satz, `Untertitel zu ${voice}`);
        ok(dauer === estimateSpeech(satz, VOICES[voice].rate), `Stimme ${voice}: „${satz}“ dauert ${dauer} s, geschätzt nach der Lautschrift statt nach dem Satz`);
      }
  } finally {
    Object.assign(globalThis, { window: alt.window, SpeechSynthesisUtterance: alt.utt });
    if (alt.window === undefined) delete globalThis.window;
    if (alt.utt === undefined) delete globalThis.SpeechSynthesisUtterance;
  }
}

// --- 2. Wörter -----------------------------------------------------------------------------------------------------------
{
  const gross = (wort) => [...wort].map((c) => (c === 'ß' ? c : c.toUpperCase())).join('');
  for (const [wort, laut] of Object.entries(LAUTSCHRIFT)) {
    ok(wort === wort.toLowerCase().normalize('NFKC'), `LAUTSCHRIFT „${wort}“: klein und mit ganzen Umlauten geschrieben, sonst findet es niemand`);
    const Gross = gross(wort[0]) + wort.slice(1);
    for (const [satz, soll] of [
      [`Ein ${wort}!`, `Ein ${laut}!`],
      [`${Gross}.`, `${laut}.`],
      [`„${gross(wort)}“`, `„${laut}“`],
      [`Der ${Gross}-Plan`, `Der ${laut}-Plan`],
      [`Mini-${Gross}, bitte`, `Mini-${laut}, bitte`],
      [`${Gross} und ${wort}`, `${laut} und ${laut}`],
    ]) gleich(lautschrift(satz), soll, 'Lautschrift');
    // (mit einem Buchstaben davor oder dahinter steht es nicht da: In „Einroad trip“ und „road tripähnlich“ zählt jedes Wort für sich)
    for (const satz of [`Ein${wort}`, `${wort}ähnlich`, `${wort}s`.replace(/ss$/, 'sx')]) {
      const einzeln = satz.split(' ').map((w) => LAUTSCHRIFT[w] ?? w).join(' ');
      gleich(lautschrift(satz), einzeln, 'Teil eines anderen Worts');
    }
    // (zweimal gelesen: Keine Lautschrift enthält ein Wort, das wieder eine bekommt)
    gleich(lautschrift(laut), laut, `Lautschrift von „${wort}“ noch einmal`);
  }
  gleich(lautschrift('Let’s dance! Let\'s go!'), 'Letts dance! Letts go!', 'beide Apostrophe');
  // „Mitleidskä-ufe“: Vor „-käufe“ und „-läufe“ am Ende eines zusammengesetzten Worts gehört ein Bindestrich, sonst nirgends
  for (const [satz, soll] of [
    ['Es gab schon mal schlimmere Mitleidskäufe, finde ich.', 'Es gab schon mal schlimmere Mitleids-Käufe, finde ich.'],
    ['Mein Bad läuft über. Überall Überläufe!', 'Mein Bad läuft über. Überall Über-Läufe!'],
    ['„MITLEIDSKÄUFE“', '„MITLEIDS-KÄUFE“'],
    ['Mitleidskauf, Mitleidskäufen, Käufe, Verkäufer', 'Mitleidskauf, Mitleidskäufen, Käufe, Verkäufer'],
    ['Einkäufe, Verkäufe, Abläufe, Straßenverläufe', 'Einkäufe, Verkäufe, Abläufe, Straßenverläufe'],
  ]) {
    gleich(lautschrift(satz), soll, 'äu');
    gleich(lautschrift(soll), soll, 'äu, noch einmal');
  }
  // Namen aus dem Chat: „TanteKrümel“ liest eine Stimme halb buchstabiert, „xX_Blinker_Xx“ als „zwanzig Blinker zwanzig“
  for (const [name, soll] of [
    ['TanteKrümel', 'Tante Krümel'], ['OtterImPyjamaTV', 'Otter Im PyjamaTV'], ['xX_Blinker_Xx', 'Blinker'], ['xWischerx', 'Wischer'],
    ['Handkäsoma', 'Handkäs-Oma'], ['dachsmithut', 'Dax Mit Hut'], ['iamigel', 'Ei ämm Igel'],
    // (was sie so schon richtig liest, bleibt ganz: „YouTube“, „kWh“, „FullHD“, ein Name mit „TV“ am Ende)
    ...['BrunnenTV', 'YouTube', 'YouTuber', 'kWh', 'FullHD', 'DomZe', 'Igel', 'OMI', 'NOMI'].map((n) => [n, n]),
  ]) {
    gleich(aussprache(`Danke an ${name}!`), `Danke an ${soll}!`, 'Name');
    gleich(aussprache(`Danke an ${soll}!`), `Danke an ${soll}!`, 'Name, noch einmal');
  }
  gleich(aussprache('Danke an xX_Blinker_Xx und xX_Bremse_Xx!'), 'Danke an Blinker und Bremse!', 'zwei Namen');
  // ein Eintrag mit Punkt gilt nur vor dem Punkt, und „Ii“ in Finnland ist keine römische Zwei
  gleich(lautschrift('Das macht er selbst. Von selbst geht es nicht.'), 'Das macht er selpst. Von selbst geht es nicht.', 'am Satzende');
  gleich(lautschrift('Ladestopp: Ladepark Ii. Ludwig II. grüßt.'), 'Ladestopp: Ladepark Ieh. Ludwig II. grüßt.', 'Ii');
  // 517 neue Wörter aus Keksladen, Ballon, Kasse, Bällebad, Katzencafé und den Folgen, gemessen am 31.12.2026: Aus „Makrelenfilet“
  // wurde „Makronen-eln-Filet“, aus „Livestreams“ „Liewe-Schtre-ams“, aus „Johanner“ „Joi-hanaö“. Und „St.“ klang mit langem a
  for (const [satz, soll] of [
    ['Makrelenfilet! Das wollten Sie doch kaufen?', 'Makrelen-Filet! Das wollten Sie doch kaufen?'],
    ['Ich esse auch mal nichts vor Livestreams, und dann bekomme ich Hunger.', 'Ich esse auch mal nichts vor Leifstriems, und dann bekomme ich Hunger.'],
    ['Der Brunnen am St. Johanner Markt entstand 1759 und 1760.', 'Der Brunnen am Sankt Jo-Hanner Markt entstand siebzehnhundertneunundfünfzig und siebzehnhundertsechzig.'],
    ['Thank you so much, Texas!', 'Ssänck you so matsch, Texas!'],
    ['Und ihr habt ja Dutzende Donations geschickt.', 'Und ihr habt ja Dutzende Donehschens geschickt.'],
    ['Dann nehme ich zwei Kugeln: Carrot Cake und Kaffee.', 'Dann nehme ich zwei Kugeln: Kärret Keehk und Kaffee.'],
    ['Die ist ja dunkelblau! Das machen wir in der Postproduction anders.', 'Die ist ja dunkelblau! Das machen wir in der Post-Prodackschen anders.'],
    ['Ja, schnupper ruhig, das ist das Mikro.', 'Ja, sschnupper ruhig, das ist das Mikro.'],
    ['Drei Becken wie eine Torte, dazu vier grüne Seepferde.', 'Drei Becken wie eine Thorte, dazu vier grüne Seep-Ferde.'],
    ['Der Heißluftballon steht, die Ballons werden bunter, sagt der Ballonfahrer.', 'Der Heißluftballon steht, die Ballongs werden bunter, sagt der Ballon-Fahrer.'],
    ['Glaub mal nicht, dass ich den für dich individualisiert habe.', 'Glaub mal nicht, dass ich den für dich individua-Lisiert habe.'],
    ['Hallo, St.-Georg-Brunnen! Grüße nach St. Goar und St. Gallen.', 'Hallo, Sankt-Georg-Brunnen! Grüße nach Sankt Go-ahr und Sankt Gallen.'],
    // (ein ganzes Wort muss es sein: „Rest.“, „am 1.1.“ und „Stadt“ bleiben)
    ...['Das war der Rest. Danke!', 'Stadt und Stein.', 'Der Seehafen und die Tortenplatte.'].map((t) => [t, t]),
  ]) gleich(aussprache(satz), soll, 'gemessen am 31.12.2026');
  // Ortsnamen, wie man sie dort spricht, nach der Lautschrift der Wikipedia: Titisee und Lodz mit kurzem Vokal, das polnische ł wie in
  // „Kwomnitze“, Helsingborg mit j am Ende. „Bad Krozingen“ bekam ein langes o, das es nicht hat (gemessen am 31.12.2026)
  for (const [satz, soll] of [
    ['Das neue Ziel lautet Titisee-Neustadt.', 'Das neue Ziel lautet Tittihsee-Neustadt.'],
    ['Weiter nach Bad Krozingen.', 'Weiter nach Bad Krozingen.'],
    ['Weiter nach Helsingborg, Kolding und Lodz.', 'Weiter nach Hels-Ingborj, Kolleng und Lottsch.'],
    ['Das neue Ziel lautet Slubice.', 'Das neue Ziel lautet Swubitze.'],
    ...[['Sławno', 'Swaffno'], ['Sławoborze', 'Swawobosche'], ['Słupca', 'Swupza'], ['Włocławek', 'Fwozwaweck'], ['Kłomnice', 'Kwomnitze'], ['Mont-roig del Camp', 'Munrotsch del Kamm'], ['Évora Monte', 'Äwurra Monte'], ['Echallens', 'Eschall-Ang']].map(([ort, laut]) => [`Rasthof ${ort}`, `Rasthof ${laut}`]),
  ]) gleich(aussprache(satz), soll, 'Ortsname');
  // Was die Stimmen von Windows richtig lasen, zog „Google Deutsch“ in die Länge: „Uhps“ 1.341 statt 861 ms, „Quarkbä-Llchen“ 1.541 statt
  // 1.301. So stimmt es bei beiden (841 und 1.301 ms, gemessen am 31.12.2026)
  gleich(aussprache('Ups, das war eng'), 'Uuhps, das war eng', 'beide Stimmen');
  gleich(aussprache('Danke an Quarkbällchen!'), 'Danke an Quarckbellchen!', 'beide Stimmen');
  // vor einem Bindestrich liest eine Stimme „TV“ nicht mehr als „Te-Vau“
  gleich(lautschrift('Willkommen bei BrunnenTV, der BrunnenTV-Folge aus der SkylineTV-LIVE-Stadt!'), 'Willkommen bei BrunnenTV, der Brunnen TV-Folge aus der Skyline TV-LIVE-Stadt!', 'TV mit Bindestrich');
}

// --- 3. Zahlen -----------------------------------------------------------------------------------------------------------
{
  for (const [n, wort] of [
    [0, 'null'], [1, 'eins'], [7, 'sieben'], [12, 'zwölf'], [16, 'sechzehn'], [17, 'siebzehn'], [21, 'einundzwanzig'], [30, 'dreißig'], [99, 'neunundneunzig'],
    [100, 'hundert'], [101, 'hunderteins'], [200, 'zweihundert'], [312, 'dreihundertzwölf'], [1000, 'tausend'], [1050, 'tausendfünfzig'], [1730, 'siebzehnhundertdreißig'],
    [1901, 'neunzehnhunderteins'], [2001, 'zweitausendeins'], [2018, 'zweitausendachtzehn'], [21000, 'einundzwanzigtausend'], [999999, 'neunhundertneunundneunzigtausendneunhundertneunundneunzig'],
  ]) gleich(zahlwort(n), wort, `Zahl ${n}`);

  // am Ende eines Satzes ein Wort
  for (const [satz, soll] of [
    ['Job 1: Fahr einmal Tempo 200.', 'Job 1: Fahr einmal Tempo zweihundert.'],
    ['Willkommen zu Stream Nummer 1.', 'Willkommen zu Stream Nummer eins.'],
    ['Eine Serie von 5. Das wird der Clip des Streams.', 'Eine Serie von fünf. Das wird der Clip des Streams.'],
    ['Rekord bisher: 231. Der Chat wettet schon.', 'Rekord bisher: zweihunderteinunddreißig. Der Chat wettet schon.'],
    ['Der Rekord liegt bei 200. Mal sehen, ob mehr geht.', 'Der Rekord liegt bei zweihundert. Mal sehen, ob mehr geht.'],
    ['„Meine Cousine war schon in Folge 3.“', '„Meine Cousine war schon in Folge drei.“'],
    ['Nimm die 5.', 'Nimm die fünf.'],
    ['Das ist die Nr. 4. Danke!', 'Das ist die Nr. vier. Danke!'],
    ['Er stammt von 1730.', 'Er stammt von siebzehnhundertdreißig.'],
    ['Es sind schon 1.503.', 'Es sind schon tausendfünfhundertdrei.'],
    ['Die Wertung: 4,5.', 'Die Wertung: vier Komma fünf.'],
    // … auch an einer Straße oder einem Namen, führende Nullen und lange Nummern Ziffer für Ziffer
    ['Wir bleiben auf der A44.', 'Wir bleiben auf der A vierundvierzig.'],
    ['Willkommen, Birgit508. Hier entlang.', 'Willkommen, Birgit fünfhundertacht. Hier entlang.'],
    ['Grüße an den felix_07.', 'Grüße an den felix_null sieben.'],
    ['Danke, user1234567. Danke!', 'Danke, user eins zwei drei vier fünf sechs sieben. Danke!'],
  ]) gleich(zahlAmSatzende(satz), soll, 'Zahl am Satzende');

  // ein Jahr vor 1900 mitten im Satz: sonst „eintausendsiebenhundertsechsundsiebzig“
  for (const [satz, soll] of [
    ['Er wurde 1776 in Rastatt vollendet.', 'Er wurde siebzehnhundertsechsundsiebzig in Raschtatt vollendet.'],
    ['Das Rathaus (1899) steht noch.', 'Das Rathaus (achtzehnhundertneunundneunzig) steht noch.'],
    ['Er wurde 1776.', 'Er wurde siebzehnhundertsechsundsiebzig.'],
    // (eine Ordnungszahl bleibt, „unser elfhundertdrei. Stream“, und eine Menge auch: „Noch fünfzehnhundert Meter“, beides gefunden von Codex)
    ...['Das ist unser 1103. Stream zusammen.', 'Köln, zum 1234. Mal.', 'Er kostet 1500 €.', '„1213 Abonnenten.“', 'Er steht seit 1904 hier.', 'Das sind 1.776 Meter.', 'Es ist 11:30 Uhr.', 'Sie kostet 1500,50 €.', 'Der Code A1500 gilt.', 'Ein Weg von 15000 Metern.'].map((x) => [x, x]),
  ]) gleich(aussprache(satz), soll, 'Jahr');
  for (let n = 1100; n < 1900; n++) {
    gleich(aussprache(`Das ist unser ${n}. Stream zusammen.`), `Das ist unser ${n}. Stream zusammen.`, 'Ordnungszahl');
    for (const mass of ['Meter', 'Metern', 'Kilometer', 'km', 'm', 'Zuschauer', 'Euro', '€', 'kWh']) gleich(aussprache(`Noch ${n} ${mass}!`), `Noch ${n} ${mass}!`, 'Menge');
    for (const wort of ['mit', 'mal', 'kam', 'gebaut', 'und']) gleich(aussprache(`Er wurde ${n} ${wort} …`), `Er wurde ${zahlwort(n)} ${wort} …`, 'Jahr');
    gleich(aussprache(`Er steht seit ${n}.`), `Er steht seit ${zahlwort(n)}.`, 'Jahr am Satzende');
  }

  // unverändert: Ordnungszahlen, Daten, Uhrzeiten, Beträge, Zahlen mitten im Satz
  for (const satz of [
    'Das ist unser 3. Stream zusammen.', 'Köln, zum 5. Mal. Wir sind hier schon Stammgäste.', 'Der 1. FC Brunnen-Fanclub hat 6 Mitglieder.', 'Neu: 1. FC Brunnen-Fanclub!',
    'Er ist aus dem 19. Jahrhundert.', 'Heute, 24. Dezember, ist Heiligabend.', 'Vom 1. bis 24. Dezember.', 'Der 3. und 4. Platz gehen an uns.', 'Heute ist der 24.', '4. Advent!',
    'Am 24.12. ist Heiligabend.', 'Um 20:15.', 'Der Rekord liegt bei 1.503 €.', 'Es hat −5 °C. Brr!', 'Noch 200 Meter.', 'Noch 3, 2, 1 …', 'Noch 200...',
  ]) gleich(zahlAmSatzende(satz), satz, 'bleibt eine Zahl');
}

// --- 4. Alles, was das Spiel sagt ---------------------------------------------------------------------------------------
{
  // (eine Ziffer vor dem Punkt darf nur als Ordnungszahl stehen bleiben: nach „der“, „zum“, „unser“ … oder vor FC, Monat, Jahrhundert)
  const ORDNUNG = /(?:\b(?:der|die|das|den|dem|des|am|im|vom|zum|zur|unser) \d+\.(?= [A-ZÄÖÜ]|$)|\b\d+\. (?:FC|Jahrhundert|Advent|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember))/gi;
  const uebrig = (text) => aussprache(text).replace(ORDNUNG, '').match(/.{0,40}\d\.(?!\d).{0,20}/);
  let gesagt = 0;
  let mitZahl = 0;
  for (const { text } of messen({ min: 25, laeufe: [['mittel', 5], ['zuegig', 9]] }).saetze) {
    gesagt++;
    if (/\d\.(?!\d)/.test(text)) mitZahl++;
    const m = uebrig(text);
    ok(!m, `im Stream liest die Stimme eine Ordnungszahl: „${m?.[0]}“`);
  }
  // (Nur, damit die Regel oben nicht über null Sätze grün ist. Mit 350 Verschiebungen des Zufalls waren es 343 bis 385
  // Sätze, 6 bis 24 davon mit einer Zahl vor dem Punkt. Bis 26.12.2026 stand hier „mehr als 10“, und die Rüttel-Probe
  // fiel bei den Verschiebungen 20 und 359 durch, obwohl jeder Satz stimmte)
  ok(gesagt > 200 && mitZahl > 0, `Streams: nur ${gesagt} Sätze, ${mitZahl} mit einer Zahl vor dem Punkt – prüft der Prüfstand noch etwas?`);

  // Und jede Zeile im Quelltext, die mit einer Zahl oder einem Platzhalter vor dem Punkt endet ({kmh}, {n} … gefüllt mit 200)
  const VORLAGE = /(?:\d|\{\w+\}|␣)\.$/;
  let vorlagen = 0;
  const kommtVor = new Map(Object.keys(LAUTSCHRIFT).map((w) => [w, 0]));
  for (const f of dateien('src').filter((f) => f !== 'src/lautschrift.js'))
    for (const { text, zeile } of zeichenketten(readFileSync(new URL('../' + f, import.meta.url), 'utf8'))) {
      const klein = text.toLowerCase().replace(/’/g, "'").replace(/_/g, ' ');
      for (const w of kommtVor.keys()) if (klein.includes(w)) kommtVor.set(w, kommtVor.get(w) + 1);
      if (!/[a-zäöüß]{2} /.test(text) || !VORLAGE.test(text)) continue;
      vorlagen++;
      const m = aussprache(text.replace(/\{\w+\}|␣/g, '200')).replace(ORDNUNG, '').match(/.{0,60}\d\.$/);
      ok(!m, `${f}:${zeile}: Am Ende liest die Stimme eine Ordnungszahl: „${m?.[0]}“`);
    }
  ok(vorlagen > 20, `nur ${vorlagen} Zeilen mit einer Zahl oder einem Platzhalter vor dem letzten Punkt gefunden`);
  // (die Namen der Ladeparks setzt parks.js zusammen: „Rasthof Ii“ wird „Ladepark Ii“)
  for (const { name } of PARKS) for (const w of kommtVor.keys()) if (name.toLowerCase().includes(w)) kommtVor.set(w, kommtVor.get(w) + 1);
  // (ein Hinweis, kein Fehler: Wer eine Durchsage streicht, muss die Lautschrift nicht suchen)
  const ohne = [...kommtVor].filter(([, n]) => !n).map(([w]) => w);
  console.log(`  ${gesagt} Sätze aus zwei Streams (${mitZahl} mit einer Zahl vor dem Punkt), ${vorlagen} Vorlagen, ${kommtVor.size} Wörter mit Lautschrift${ohne.length ? ` (in keinem Text mehr: ${ohne.join(', ')})` : ''}`);
}

console.log(fails ? `lautschrift-test: ${fails} Fehler (${checks} Prüfungen)` : `lautschrift-test: ok (${checks} Prüfungen)`);
process.exit(fails ? 1 : 0);
