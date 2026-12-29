// Weihnachtsmärkte auf den Brunnenplätzen (der Besitzer am 22.12.2026, auf die Frage „Sollen Weihnachtsmärkte auf die
// Plätze, wo Adam wirklich auf einem war?“: „Ja, von November bis 6. Januar“). Nur Orte, aus denen es einen Stream vom
// Weihnachtsmarkt gibt; q nennt Datum und Quelle (Wiki, YouTube-Kennung), die Liste mit allen Belegen liegt in den
// Projektdateien unter weihnachtsmarkt/orte.md. Den Markt plant world/kit/weihnachtsmarkt-plan.js, was der Chat dort
// schreibt, steht unten (MARKT_CHAT).
import { feste } from './game/festzeit.js';
import { ORT_CHAT } from './data-orte-chat.js';
import { ERLEBNIS_ORTE } from './data-erlebnisse.js';

/**
 * Schlüssel: places[].key (map/data.js). schild: Baustein der Leuchtschrift (world/kit/weihnachtsmarkt.js, sonst
 * „WEIHNACHTSMARKT“), parken: das Schild an der Parklücke dazu (sonst „MARKT“), huetten: höchstens so viele, warm: nie
 * Schnee, Gäste ohne Mütze, extra: was dort noch liegt, ruhig: siehe MARKT_STUDIO.
 */
export const MARKT_ORTE = {
  Bochum: { q: '23.11.2017, „erster Weihnachtsmarkt in der Geschichte von SkylineTV LIVE“ (Wiki, iuLY_5R3ZRc)' },
  Krakau: { schild: 'xmasSchildPolen', parken: 'xmasParkenPolen', q: '27.11. und 14.12.2017, der erste im Ausland (Wiki, p99TA1oYoVY)' },
  // (dort gründete er den „kleinsten Weihnachtsmarkt Deutschlands“: ein Stand auf einer Hundewiese)
  Gifhorn: { schild: 'xmasSchildGifhorn', huetten: 1, q: '29.11.2018, „kleinster Weihnachtsmarkt Deutschlands“ (Wiki, QFg1HIviH9Q 0:11)' },
  Magdeburg: { ruhig: true, q: '13.12.2018 und 26.12.2019 (Wiki, f5Xm8FcgHcM)' },
  // (dort stand ein Pappkarton zum Reinspringen)
  'Timmendorfer Strand': { extra: ['papphaufen'], q: '20.12.2018 (Wiki, wgC-bHSNANk)' },
  Hannover: { q: '28.11.2019 und 30.11.2023 (Wiki)' },
  Kiel: { q: '05.12.2019, 30.11.2024 und 21.11.2025 (Wiki, H9mvKSN7APk)' },
  Innsbruck: { q: '12.12.2019, Livestream 150 (Wiki)' },
  Salzburg: { q: '13.12.2019 (Wiki)' },
  Mannheim: { ruhig: true, q: '19.12.2019 (Wiki)' },
  Bremen: { q: '21.12.2019 (Wiki)' },
  Cuxhaven: { q: '02.01.2020 (Wiki)' },
  Fulda: { q: '02.12. und 16.12.2021, 23.12.2023 (Wiki, QmZOviWJh8k, YarNwfndf4Y)' },
  'Bad Hersfeld': { q: '09.12.2021 (Wiki)' },
  Berlin: { ruhig: true, q: '19.11.2022 (Wiki, rJJsTw6PGz8)' },
  Bludenz: { q: '28.11.2022 (Wiki, ynuKJTaPL-g)' },
  Feldkirch: { q: '28.11.2022 (Wiki, ynuKJTaPL-g)' },
  'Rüdesheim': { q: '01.12.2022 (Wiki, KFcfbK3_UnU)' },
  Lissabon: { schild: 'xmasSchildPortugal', parken: 'xmasParkenPortugal', warm: true, q: '21.12.2022 (Wiki)' },
  Leipzig: { ruhig: true, q: '22.12.2022 (Wiki)' },
  'Köln': { q: '23.12.2022 (Wiki)' },
  Weimar: { q: '05.01.2023 (Wiki)' },
  'Frankfurt am Main': { q: '12.11.2023 und 16.11.2024 (Wiki)' },
  Hamburg: { q: '17.11.2023 und 01.12.2024 (Wiki)' },
  'Düsseldorf': { q: '25.11.2023 und 07.12.2024 (Wiki)' },
  Schlitz: { q: '10.12.2023 (Wiki)' },
  // („das erste Mal in meinem Leben … auf einem Markt, in dem eine Hitze ist“)
  Funchal: { schild: 'xmasSchildPortugal', parken: 'xmasParkenPortugal', warm: true, q: '31.12.2023 (Wiki, aW3LTbZewEs 7:29)' },
  Katowice: { schild: 'xmasSchildPolen', parken: 'xmasParkenPolen', q: '10.02.2024 (Wiki)' },
  Braunschweig: { q: '24.11.2024 (Wiki)' },
  Helgoland: { q: '14.12.2024 (Wiki)' },
  // (die erste Hütte ist dort der Stand mit den Glückskeksen aus demselben Video, data-erlebnisse.js)
  Speyer: { q: 'Januar 2025 (5UPO34y5bkY)' },
  Essen: { q: 'November 2025, Steele (nhZaoI9wXOE)' },
  'Nürnberg': { schild: 'xmasSchildNuernberg', q: '14.12.2025, Christkindlesmarkt (Wiki, Ku4PjFMt8CM)' },
};

/**
 * Vom 1. November bis 6. Januar und nur bei „Nach dem Datum“. Ohne örtlichen Kalender bestimmt diese
 * Vorgabe auch das Dach. Im Spiel zählt dafür die Temperatur im Ort (world/xxl/towns.js).
 */
export function marktzeit(t, wahl) {
  if (!feste(wahl) || t == null) return '';
  const d = new Date(t);
  const m = d.getMonth();
  if (m === 10) return 'herbst';
  return m === 11 || (m === 0 && d.getDate() <= 6) ? 'winter' : '';
}

/**
 * Der Weihnachtsmarkt des Orts place (places[…]) zur Zeit zeit (marktzeit) für den Ortsplaner (layout.js planTown,
 * opts.markt), sonst null.
 */
export function marktOf(place, zeit = 'winter') {
  const m = MARKT_ORTE[place?.key];
  if (!m || !zeit) return null;
  return { schild: m.schild ?? 'xmasSchild', parken: m.parken ?? 'xmasParken', huetten: m.huetten, warm: !!m.warm, schnee: !m.warm && zeit === 'winter', extra: m.extra ?? [], erlebnis: ERLEBNIS_ORTE[place.key] ?? null };
}

/**
 * Was der Chat schreibt, während der Wagen an einem dieser Märkte vorbeikommt (game/parts/ereignisse.js ortChat):
 * zuerst die Zeilen des Orts (dazu die aus data-orte-chat.js, die vom Weihnachtsmarkt erzählen), dann MARKT_CHAT_ALLE.
 * Sie kommen nur dort, wo der Markt gerade zu sehen ist, darum darf in jeder „hier“ stehen. Dahinter die Quelle:
 * Wiki-Datum oder YouTube-Kennung mit Zeitpunkt. Was Adam gesagt hat, zitiert ein Zuschauer in „…“.
 */
export const MARKT_CHAT = {
  Bochum: [
    'Bochum! Hier war 2017 der allererste Weihnachtsmarkt bei SkylineTV LIVE 🎄', // Wiki 23.11.2017
    'Bochum 2017: Der Weihnachtsmann kommt geflogen, mit fast 15 Minuten Verspätung 🎅🚆', // iuLY_5R3ZRc 3:07
    'Gebrannte Mandeln in Bochum 2017: „Was ist denn das für eine geile Quittung hier?“ 🧾🥜', // iuLY_5R3ZRc 1:37
  ],
  Krakau: [
    'Krakau 2017: der erste Weihnachtsmarkt von SkylineTV LIVE im Ausland 🎄🇵🇱', // Wiki 27.11. und 14.12.2017
    'Schneeregen in Krakau, Adam als Wirt: „… den ganzen Tag 2 Grad. Hol mal alle Stühle raus.“ 🪑🥶', // p99TA1oYoVY 15:05
  ],
  Gifhorn: [
    'Da steht er! „Kleinster Weihnachtsmarkt Deutschlands und einziger mit Full-HD-Livestream“ 🎄', // QFg1HIviH9Q 9:20
    'Eine Hütte, ein Schild, fertig: So gründete Adam 2018 in Gifhorn einen Weihnachtsmarkt 🎄', // QFg1HIviH9Q 0:11
    'Glühwein kalt, Teelicht gratis, Standort Hundewiese: Adams Weihnachtsmarkt in Gifhorn 💩🎄', // QFg1HIviH9Q 10:42, 11:27
  ],
  Magdeburg: [
    'Aufgabe in Magdeburg 2018: „Ich habe den Elch gefunden, das macht mich sehr froh“ 🫎', // f5Xm8FcgHcM 6:31
    'Magdeburg 2018: Adam sucht Glühwein für 1,50 €. Der Preis stimmte, halt letztes Jahr 😂', // f5Xm8FcgHcM 5:16
    'Aufgabe in Magdeburg: am Kartoffelstand eine Minute mit Fremden über Kartoffeln reden 🥔', // f5Xm8FcgHcM 12:07
    'Zweiter Feiertag 2019: Andere essen Reste, Adam streamt vom Weihnachtsmarkt in Magdeburg 🎄', // Wiki 26.12.2019
  ],
  'Timmendorfer Strand': [
    'Da liegt Pappe unterm Baum! So einen Karton zum Reinspringen bekam Adam 2018 geschenkt 📦🎄', // wgC-bHSNANk 9:35
    '„Macht die verdammte Tüte auf!“ Der Chat 2018 an der Losbude in Timmendorfer Strand 🎁😤', // wgC-bHSNANk 17:15
  ],
  Hannover: [
    'Weihnachtsmarkt Hannover 2023: Adam sucht Abiturienten. Zwischen Glühwein und Lebkuchen 🎓', // Wiki 30.11.2023
    'Hannover 2019 und 2023: beide Male Weihnachtsmarkt, beide Male mit Elti als Guide 🧢🎄', // Wiki 28.11.2019, 30.11.2023
  ],
  Kiel: [
    'Kiel 2024: „Weihnachtsmarkt am Morgen“. Um kurz vor elf ist Glühwein noch Frühstück ☕🎄', // Wiki 30.11.2024
    'Dreimal Weihnachtsmarkt in Kiel: 2019, 2024 und 2025. Adam weiß, wo die Waffel wohnt 🧇', // Wiki 05.12.2019, 30.11.2024, 21.11.2025
  ],
  Innsbruck: [
    'Erst Innsbruck, am Tag danach Salzburg: Adams Weihnachtsmarkt-Doppelpack 2019 🎄🇦🇹', // Wiki 12.12. und 13.12.2019
  ],
  Salzburg: [
    'Weihnachtsmarkt in Salzburg: 2019 war der Stream nur für VIPs, heute dürfen alle mit 🎄😎', // Wiki 13.12.2019
    '„Weihnachtsmarkt der Mozartstadt“ hieß der Stream 2019. In Full HD statt in D-Dur 🎶', // Wiki 13.12.2019
  ],
  Mannheim: [
    'Ende 2019 jeden Donnerstag ein Weihnachtsmarkt: Hannover, Kiel, Innsbruck, Mannheim 🎄📅', // Wiki 28.11., 05.12., 12.12., 19.12.2019
  ],
  Bremen: [
    'Weihnachtsmarkt in Bremen, Kleingeld übrig? Adam warf es 2019 nachts ins Bremer Loch 🪙🕳️', // Wiki 21.12.2019
  ],
  Cuxhaven: [
    '„Eisbrecher“ heißt in Cuxhaven Glühwein mit Rum. Mini Adam fährt, der kriegt Kinderpunsch 🧃', // Wiki 02.01.2020
    'Cuxhaven hat Ausdauer: Am 2. Januar 2020 streamt Adam dort noch vom Weihnachtsmarkt 🎄💪', // Wiki 02.01.2020
  ],
  Fulda: [
    'Weihnachtsmarkt Fulda 2021: erst rausgeworfen, zwei Wochen später zum Glühwein eingeladen 🎄', // Wiki 02.12. und 16.12.2021
    'Fulda 2021, Punsch mit der Stadt. Adam: „Ich muss heute noch fahren.“ Mini Adam auch 🚗🧃', // YarNwfndf4Y 1:57
    '[regen] „Der nasseste Weihnachtsmarkt-Besuch“ hieß der Stream 2023 in Fulda. Heute Teil zwei ☔🎄', // Wiki 23.12.2023
  ],
  'Bad Hersfeld': [
    'Streamtitel 2021 in Bad Hersfeld: „Glühwein trinken“. Selten war ein Plan so klar 🎄', // Wiki 09.12.2021
  ],
  Berlin: [
    'Berlin 2022: Adam braucht „dringend für meinen Chat einen Stern“. Zahlt auch mit Yen ⭐💴', // rJJsTw6PGz8 4:16
    'Schild in Berlin 2022: „Sorry, keine Dumplings mehr.“ Adam: „Sind die alle?“ 🥟😭', // rJJsTw6PGz8 8:46, 8:58
    'Berlin 2022: „Verfügen Sie über sogenannte Ladenhüter?“ Adam nimmt eine Schokobanane 🍌', // rJJsTw6PGz8 10:28
  ],
  Bludenz: [
    'Bludenz! Adam 2022: „Da können wir uns einen sehr, sehr urigen Weihnachtsmarkt angucken“ ⛰️🎄', // ynuKJTaPL-g 0:32
  ],
  Feldkirch: [
    'Krampusse auf dem Weihnachtsmarkt Feldkirch, so war\'s 2022. Chat, heute brav sein 👹', // ynuKJTaPL-g 7:58
    'Feldkirch, Adam an der Bude: „Ihr müsst euch mit Gewalt was aussuchen.“ Budget: 5 € 😂', // ynuKJTaPL-g 7:18
  ],
  'Rüdesheim': [
    'Millionenquiz Rüdesheim 2022: „Adam, du kannst ruhig 200 € ausgeben.“ Danke, Chat 💸😂', // KFcfbK3_UnU 15:30
    'Rüdesheim 2022, der Zug ist nur für Kinder. Adam: „Aber ich bin nicht so groß“ 🚂😂', // KFcfbK3_UnU 3:02
  ],
  Lissabon: [
    'Mittwoch Lissabon, Donnerstag Leipzig, Freitag Köln: Adams Woche vor Weihnachten 2022 🧳🎄', // Wiki 21., 22. und 23.12.2022
  ],
  Leipzig: [
    'Leipzig 2022: Weihnachtsmarkt und Zugfahrt in einem Stream, über fünf Stunden am Stück 🚆🎄', // Wiki 22.12.2022
  ],
  'Köln': [
    'Köln 2022: Adam steht am Dom und sucht den Weihnachtsmarkt. Der war einmal um die Ecke ⛪🎄', // Wiki 23.12.2022
    '23. Dezember 2022: Andere kaufen Geschenke, Adam streamt vom Weihnachtsmarkt in Köln 🎁😅', // Wiki 23.12.2022
  ],
  'Frankfurt am Main': [
    'Weihnachtsmarkt Frankfurt 2023: Der DJ spielt Adams Musikwünsche. Am 12. November! 🎧🎄', // Wiki 12.11.2023
    '„Der frühste Weihnachtsmarkt“: Frankfurt, 16. November 2024. Warten kann Adam nicht 🎄', // Wiki 16.11.2024
  ],
  Hamburg: [
    'Hamburg 2023: „Wie TOS ist der Weihnachtsmarkt auf der Reeperbahn?“ Mods, Augen zu 🙈🎄', // Wiki 17.11.2023
    'Erster Advent 2024 in Hamburg: erst Weihnachtsmarkt, dann Gewinnshow. Gute Reihenfolge 🎄🎬', // Wiki 01.12.2024
  ],
  'Düsseldorf': [
    'Weihnachtsmarkt Düsseldorf 2023: Adam im Riesenrad, natürlich in der VIP-Gondel 🎡😎', // Wiki 25.11.2023
  ],
  Schlitz: [
    'Zweiter Advent 2023: Andere zünden zwei Kerzen an, Schlitz eine mit 42 Metern 🕯️🎄', // Wiki 10.12.2023
  ],
  Funchal: [
    'Adams Englisch in Funchal: „first time in life Christmas market when hot“ ☀️🎄', // aW3LTbZewEs 10:31
    'Funchal, am Stand: „Ich suche ein progressives Geschenk.“ Es wurden Croissant-Ohrringe 🥐', // aW3LTbZewEs 8:52
  ],
  Braunschweig: [
    'Braunschweig 2024: Weihnachtsmarkt mit Eisbahn. Auf Kufen hilft kein Assistenzsystem ⛸️🎄', // Wiki 24.11.2024
  ],
  Helgoland: [
    'Weihnachtsmarkt mitten im Meer: Auf Helgoland war Adam 2024 über sechs Stunden live 🎄🌊', // Wiki 14.12.2024
  ],
  Speyer: [
    'Speyer, „fast schon rekordverdächtig“: Adam trifft den dritten oder vierten Crêpe-Stand 🥞', // 5UPO34y5bkY 13:27
  ],
  Essen: [
    'Der Baum steht still? 2 € einwerfen! So war\'s 2025 auf dem Weihnachtsmarkt in Essen 🎄💶', // nhZaoI9wXOE 1:58
    '„Breaking News … der Baum dreht sich.“ Essen 2025, mit 0,02 km/h 🎄🌀', // nhZaoI9wXOE 7:13, 8:18
    'Adams Idee für den Drehbaum in Essen: „mit jeden 2 € einfach ein km/h schneller“ 🎄💨', // nhZaoI9wXOE 11:13
  ],
  'Nürnberg': [
    'Christkindlesmarkt! 2025 wollte Adam in Nürnberg jeden Glühwein testen. Mini Adam fährt 🧃🎄', // Ku4PjFMt8CM (Titel)
    '„Meine These ist nämlich, dass mit Amaretto eh alles gut schmeckt.“ Adam in Nürnberg ☕🎄', // Ku4PjFMt8CM 0:26
    'Adams Frage in Nürnberg: Was braucht mehr Strom, die Lichterkette oder der Glühwein? 💡🎄', // Ku4PjFMt8CM 0:11
  ],
};
/** … und auf jedem Weihnachtsmarkt. */
export const MARKT_CHAT_ALLE = [
  'Mitleidskauf-Regel: Wer am Stand drei Stunden nichts eingenommen hat, bei dem kauft Adam ❤️', // KFcfbK3_UnU 20:43
  'Weihnachtsmarkt-Marathon heißt das bei SkylineTV LIVE. Heute dabei: Mini Adam 🎄', // hTPANuVQmSE 0:00
  'Weihnachtsmarkt! Mini Adam bleibt lieber bei Kinderpunsch 🧃🎄', // YarNwfndf4Y 0:32, 1:57
];
/**
 * … und zu jedem Mitleidskauf an einer Hütte (game/marktkauf.js), nach der Zeile zu genau diesem Kauf. Was Mini Adam dort
 * kauft, steht in data-funde.js (EINKAEUFE, laden 'weihnachtsmarkt'), was dabei gesprochen wird, in MARKT_SZENE.
 */
export const MARKT_KAUF = [
  'Mitleidskauf auf dem Weihnachtsmarkt! 🛍️🎄',
  'Adam: „Ein Stand für Mitleidskäufe“ 🛍️', // rJJsTw6PGz8 4:09
  'Adam rundet am Stand gern auf: „Machen wir bei jedem Zehner voll?“ 😂', // aW3LTbZewEs 8:35
  'Adam: „Noch mal ein bisschen Basteleien unterstützen, Chat“ ❤️', // aW3LTbZewEs 8:42
  '„Ich habe gemerkt, in meinem Koffer ist noch Platz.“ Im Kofferraum auch 🧳😂', // aW3LTbZewEs 7:32
  'Die Hütte freut sich 😊🎄',
];

// Drei Sätze, die Adam zu Mitleidskäufen gesagt hat und die an jeden Stand passen, auch an die Läden (data-platzladen.js)
export const GESCHAEFT = 'Ich würde gerne diesen Mitleidskauf hier machen.'; // y5eaT0EBdb0 2:19
export const SCHLIMMER = 'Also es gab schon mal schlimmere Mitleidskäufe, finde ich.'; // 3-VHUGBulVs 2:45
export const STAND = '… ich kann nie von so einem Stand weggehen, ohne was zu kaufen.'; // scseaZ5VoeQ 4:54
/**
 * Der Einkauf als Szene (der Besitzer am 22.12.2026: „In dieser Szene steht Mini Adam wieder auf einer Kiste und führt
 * einen Mitleidskauf durch.“; game/marktkauf.js): was dabei gesprochen wird, je Einkauf in data-funde.js (EINKAEUFE, laden
 * 'weihnachtsmarkt', sein Text t). Jeder Satz ist wirklich so gefallen, meist an dem Stand, an dem Adam genau das gekauft
 * hat. rede: vor dem Kauf, je Satz wer ('adam' oder 'stand': die Leute dort) und was. Mini Adam redet dabei mit den Leuten am
 * Stand und sieht sie an, die Kamera zeigt beide. Hat er den Satz im Video zu den Zuschauern gesagt, steht dahinter 'chat',
 * dann schaut er in die Kamera (scenes/marktkauf.js). dazu: Mini Adam, wenn er es in die Kamera hält, das gilt immer den
 * Zuschauern. Das Gespräch davor ist dann vorbei: Diesen Satz versteht man allein mit dem, was man sieht, und ein Witz, der das
 * Gespräch braucht, gehört ganz in rede (der Eigentümer, 28.12.2026, zu „Ich dachte, das wäre genau andersrum“: „Ich versteh
 * den Spruch ohne Kontext nicht“). Die Zuschauer duzt er (der Eigentümer, 24.12.2026: „Adam duzt natürlich“); am Stand hat er
 * oft gesiezt, solche Sätze gehören in rede, ohne 'chat'. „…“ steht, wo der echte Satz weitergeht (eine Marke, ein halber
 * Satz). ding: was er in der Hand hat (models/mitbringsel.js). Was der Chat dazu schreibt (c in EINKAEUFE), wiederholt keinen dieser Sätze.
 */
export const MARKT_SZENE = {
  // rJJsTw6PGz8 4:21
  'einen kleinen Stern': { ding: 'stern', rede: [['adam', 'Ist das der günstigste?'], ['stand', 'Nein, wir haben die kleinen, 3 Euro.']], dazu: SCHLIMMER },
  // rJJsTw6PGz8 5:53
  'einen Kinderpunsch': {
    ding: 'punsch', rede: [['adam', 'Ich hätte gerne einmal Punsch, alkoholfrei.'], ['stand', 'Kinderpunsch.'], ['adam', 'Ach so, das heißt der Kinderpunsch.']], dazu: STAND,
  },
  // rJJsTw6PGz8 10:30, 10:43; empfohlen hat er sie in nDh92KoOLdU 3:07:31
  'eine Schokobanane': {
    ding: 'schokobanane', rede: [['adam', 'Verfügen Sie über sogenannte Ladenhüter?'], ['adam', 'Haben Sie so eine Banane einfach mit Schokoüberzug?']],
    dazu: '… Schokobanane kann ich übrigens empfehlen, auch echt cool.',
  },
  // rJJsTw6PGz8 4:09 (damals noch mit „Leute“ am Ende, die Zuseher heißen im Spiel aber Partypeople), 12:20
  'ein hässliches Schild': { ding: 'schild', rede: [['adam', 'Ein Stand für Mitleidskäufe.', 'chat']], dazu: 'Das ist schon sehr primitiv, das gefällt mir schon sehr gut.' },
  // ynuKJTaPL-g 0:58, 1:00, 1:07
  'zehn Zimtsterne': {
    ding: 'zimtsterne', rede: [['adam', 'Was sind die leckersten Kekse, die Sie haben?'], ['stand', '… natürlich die Zimtsterne.']],
    dazu: 'Anscheinend ist das ein bisschen teurer, als ich dachte, ehrlich gesagt.',
  },
  // ynuKJTaPL-g 7:28 (auf dem Schild: 2,50 €), 7:43
  'einen Teekerzenhalter': { ding: 'teekerze', rede: [['adam', 'Hier hab ich zum Beispiel einen schönen Teekerzenhalter für zwei fünfzig.', 'chat']], dazu: 'Typisch weihnachtlicher Artikel auf jeden Fall.' },
  // ynuKJTaPL-g 10:53, 7:25
  'drei Schokobananen': { ding: 'schokobananen', rede: [['adam', 'Drei Schokobananen hätte ich gerne.']], dazu: 'Wir fördern die Wirtschaft hier.' },
  // f5Xm8FcgHcM 6:03, 6:34 (die Schnitzeljagd in Magdeburg)
  'einen Elch': {
    ding: 'elch', rede: [['adam', 'Ich suche den Elch. Hat jemand den Elch gesehen?']], dazu: 'Ich habe den Elch gefunden, das macht mich sehr froh.',
  },
  // KFcfbK3_UnU 16:41: Wer das Quiz gewonnen hatte, wollte nur ein kleines Herz („Ich bin ein kleiner Mensch“). Adam fand, kleine
  // Menschen brauchen gerade große. dazu: EDj1s8gKIN8 41:41
  'ein Lebkuchenherz': {
    ding: 'herz', rede: [['adam', 'Kleine Menschen brauchen kleine Lebkuchenherzen?'], ['stand', 'Ja.'], ['adam', 'Ich dachte, das wäre genau andersrum.']],
    dazu: 'Also, ich habe dieses Herz ja auch selbst gekauft.',
  },
  // KFcfbK3_UnU 17:25, 18:00, 17:57
  'etwas zum Umklappen': {
    ding: 'wende', rede: [['adam', 'Bleiben Sie offen, bleiben Sie offen. Wir kommen mit Umsatz.'], ['adam', 'Okay, dann nehmen wir den.']],
    dazu: 'Da kannst du immer deine Stimmung visualisieren, damit jeder Bescheid weiß.',
  },
  // aW3LTbZewEs 8:36, 8:39
  'ein schwarzes Schaf': { ding: 'schaf', rede: [['adam', '… lass uns auf Krampf noch irgendwas kaufen, was zwei Euro kostet.', 'chat']], dazu: 'Hier, das schwarze Schaf der Familie.' },
  // aW3LTbZewEs 7:45, 8:20
  'Kopfhörer aus Wachs': {
    ding: 'kopfhoerer', rede: [['adam', 'Was mir auffällt: total günstig.', 'chat']], dazu: '… guck mal, wie geil.',
  },
  // aW3LTbZewEs 8:59, 9:01
  'Croissant-Ohrringe': {
    ding: 'croissant', rede: [['adam', 'Ich such ein progressives Geschenk.']], dazu: '… ich nehme die Croissant-Dinger.',
  },
  // aW3LTbZewEs 8:42, 9:17
  'einen Weihnachtsmann': { ding: 'haekel', rede: [['adam', 'Noch mal ein bisschen Basteleien unterstützen, Chat.', 'chat']], dazu: 'Das ist wirklich einer der schönsten Weihnachtsmänner, die ich jemals …' },
  'gebrannte Mandeln': { ding: 'mandeln', rede: [['adam', GESCHAEFT]], dazu: STAND },
  'eine Handvoll Lose': { ding: 'lose', rede: [['adam', GESCHAEFT]], dazu: SCHLIMMER },
  // rJJsTw6PGz8 4:09, QFg1HIviH9Q 5:55
  'drei Würste': { ding: 'wuerste', rede: [['adam', 'Ein Stand für Mitleidskäufe.', 'chat']], dazu: 'Ich würde diese drei Würste verschenken.' },
  // f5Xm8FcgHcM 10:24, 10:28 (am Fotoautomaten; „ich schenke Ihnen das einfach mal“, 11:04, galt den Leuten auf der Karte)
  'eine Postkarte': { ding: 'postkarte', rede: [['adam', 'Guck mal da, wie schön, oder?', 'chat']], dazu: 'Kein Grußtext, ist mir zu teuer.' },
  // Ku4PjFMt8CM 10:24, 10:26
  'eine Schneekugel': { ding: 'schneekugel', rede: [['adam', 'Da weiß ich gar nicht, wo ich mich entscheiden soll.'], ['stand', 'Kommt drauf an, Geschmäcker sind verschieden.']], dazu: SCHLIMMER },
  // nhZaoI9wXOE 12:12
  'Rettich-Mandeln': {
    ding: 'rettich', rede: [['adam', GESCHAEFT]], dazu: 'Rettichgeschmack-Mandeln gibt es. Das würde mich ja mal interessieren.',
  },
  // 5UPO34y5bkY 20:41, 20:44, 20:45, 21:07
  'eine Bananenwaffel': {
    ding: 'waffel', rede: [['adam', 'Hallo, ich hätte gerne eine Waffel mit … Sahne.'], ['stand', 'Keine mehr.'], ['adam', 'Ja, nehme ich Bananen …']],
    dazu: '… es sieht doch geil aus.',
  },
  'einen Waffel-Crêpe': { ding: 'crepe', rede: [['adam', GESCHAEFT]], dazu: SCHLIMMER },
};

/**
 * Was das Sprachstudio am Markt sagt (game/marktkauf.js ansage; der Besitzer am 23.12.2026: „Das Studio soll den
 * Weihnachtsmarkt ansprechen und sagen, dass da noch eine Parklücke ist.“ Und: „Lenk in die Lücke oder sowas könnte nicht
 * schaden“). vorn: auf dem Weg dorthin. Zwei Sätze beginnen mit Adams Worten von dort, die anderen sagen, was man sieht:
 * Die Hütten stehen rechts am Brunnen, die Lücke mit dem weißen P kommt gleich dahinter. rein: kurz davor, wenn der Wagen
 * langsam wird, steht: wenn er schon daneben wartet. {druck} ist „drück“ mit der Aktionstaste des Geräts, auf dem Handy
 * „tipp auf Einparken“, {Druck} dasselbe am Satzanfang. Vom P sagt rein nichts: Zuerst sieht man das auf dem Parkschild,
 * und das steht noch vor der Lücke. ruhig: rein und steht für die Orte mit diesem Zeichen in MARKT_ORTE, dort sagt das
 * Studio nur, wo man anhält.
 */
export const MARKT_STUDIO = {
  vorn: [
    'Weihnachtsmarkt! Rechts hinter dem Brunnen ist noch eine Parklücke frei.',
    'Rechts am Brunnen ist Weihnachtsmarkt. Da ist noch eine Parklücke frei.',
    'Zeit für einen Mitleidskauf! Am Weihnachtsmarkt rechts ist noch eine Parklücke frei.',
    'Weihnachtsmarkt-Marathon! Rechts hinter dem Brunnen ist noch eine Parklücke frei.', // hTPANuVQmSE 0:00
    'Da können wir uns einen urigen Weihnachtsmarkt angucken. Rechts ist noch eine Parklücke frei.', // ynuKJTaPL-g 0:32
  ],
  // XuR-yL3Ily0 (Malta, 07.06.2018), beim Rangieren: 57:09 „da ist eine Lücke, da kannst du reinfahren“, 57:29 „ab in die
  // Lücke“, 57:35 „Mut zur Lücke“
  rein: [
    'Mut zur Lücke! Halt daneben an und {druck}.',
    'Da ist die Lücke, da kannst du rein. Halt daneben an und {druck}.',
    'Ab in die Lücke! Halt daneben an und {druck}.',
  ],
  steht: ['Mut zur Lücke! {Druck}, den Rest macht der Wagen allein.', '{Druck}, dann parkt der Wagen von allein ein.'],
  ruhig: {
    rein: ['Die freie Lücke ist gleich rechts. Halt daneben an und {druck}.', 'Rechts ist noch Platz. Halt neben der Lücke an und {druck}.'],
    steht: ['Hier ist die freie Lücke. {Druck}.'],
  },
};

const AM_MARKT = /Weihnachtsm[aä]rkt|Weihnachtsbaum|Drehbaum/;
/** Die Zeilen des Orts key für den Chat am Markt: die eigenen und die des Ortsgedächtnisses, die davon erzählen. */
export function marktChat(key) {
  return [...(MARKT_CHAT[key] ?? []), ...(ORT_CHAT[key] ?? []).filter((l) => AM_MARKT.test(l))];
}
