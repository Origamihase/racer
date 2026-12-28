// Was Zuschauer zu ihrer Spende schreiben, aus dem SkylineTV-Wissensarchiv.
//
// Michael, 21.12.2026: „Bitte sorge für mehr Content aus dem Wissensarchiv.“ In den Streams von 2017 bis 2019
// entschieden Ortsspenden, wohin Adam am nächsten Donnerstag fuhr: Wer spendete, schrieb einen Ort dazu, und wofür am
// meisten zusammenkam, das wurde es. Viele schrieben etwas ganz anderes. Das Wiki führt für 66 Streams eine Tabelle
// darüber, mit gut 1.000 Einträgen. Bis zum 22.12.2026 kannte das Spiel 30 Texte und wiederholte sie in einem langen
// Stream mehrmals.
//
// t: der Text, wie ihn James in »…« nennt · q: der Beleg, in derselben Schreibweise wie in src/data-aufschriften.js
// (Stelle im Video, Seite im Wiki; 'spiel' stand schon vorher im Spiel) · darüber, wenn es etwas zu erzählen gibt, die
// Geschichte dazu. Rechtschreibung geglättet, Malte heißt im Spiel Walte. Es fehlen mit Absicht: Namen und Nicks,
// Marken, Alkohol, Politik, alles über Krankheit und Tod.
// Prüfstand: tools/spendentexte-test.mjs, Liste mit Links: plan/SPENDENTEXTE.md. Wer wann welchen Text bekommt:
// src/game/spendentexte.js.

/** Wofür gespendet wird: „… hat 5,00 € für »irgendwas mit B« gespendet!“ */
export const SPENDENZWECKE = [
  { t: 'eine Runde Bananensaft', q: 'spiel' },
  { t: 'neue Wischerblätter', q: 'spiel' },
  { t: 'Strom für den Tesla', q: 'spiel' },
  { t: 'eine Powerbank fürs Sprachstudio', q: 'spiel' },
  { t: 'ein Eis für Mini Adam', q: 'spiel' },
  { t: 'die sechzehnte SIM-Karte', q: 'spiel' },
  { t: 'eine Dose Pfefferminz', q: 'spiel' },
  { t: 'die nächste Pandamütze', q: 'spiel' },
  { t: 'Popcorn an der Ladesäule', q: 'spiel' },
  { t: 'ein neues HDMI-Kabel', q: 'spiel' },
  { t: 'ein Putztuch für Elsas Krone', q: 'spiel' },
  { t: 'den Brunnen-Fonds', q: 'spiel' },
  { t: 'Konfetti-Nachschub', q: 'spiel' },
  { t: 'die Waschstraße', q: 'spiel' },
  { t: 'Meister Pünktlichs Wecker', q: 'spiel' },
  { t: 'Waltes Bahnticket', q: 'spiel' },
  { t: 'Pommes ohne Rückfragen', q: 'spiel' },
  { t: 'einen Ringtennis-Ring', q: 'spiel' },
  { t: 'frische 0-Euro-Scheine', q: 'spiel' },
  { t: 'ein Lob an den Wischer', q: 'spiel' },
  { t: 'Kaffee für die Polizei Gifhorn', q: 'spiel' },
  { t: 'einen Magneten aus jedem Ort', q: 'spiel' },
  { t: 'noch mehr Rahmen', q: 'spiel' },
  { t: 'die Streamkosten-Tabelle', q: 'spiel' },
  { t: 'die Drohnen-Akkus', q: 'spiel' },
  { t: 'einen Keks aus dem Zug', q: 'spiel' },
  { t: 'die richtige Currywurstbude', q: 'spiel' },
  { t: 'einen eindeutigen Wasserfall', q: 'spiel' },
  { t: 'neue Kaugummi-Münzen', q: 'spiel' },
  { t: 'gute Laune', q: 'spiel' },
  // --- Technik und Kasse
  { t: 'die Technik (verprasse es, wie du willst)', q: 'wiki:18.07.2019_Foxtrail' },
  { t: 'den Technik- und Sonstiges-Topf', q: 'wiki:15.08.2019_Dublin' },
  { t: 'eine funktionierende Sprachansage', q: 'wiki:27.09.2018_Perth' },
  { t: 'Datenvolumen für voice, data und fone ;-)', q: 'wiki:27.06.2019_Kieler_Woche' },
  // 5 €
  { t: 'die nächsten zwei Minuten Datenvolumen', q: 'ul7OBS7nqoM?t=1690' },
  { t: 'einen neuen Laptop', q: 'wJGwctgE_lU?t=12695' },
  { t: 'einen neuen Rucksack', q: '9W-j7EIyuj4?t=1618' },
  // 50 €, im Ersatzstream bei Unwetter. „Eigentlich weiß ich gar nicht, ob ich das annehmen soll.“
  { t: 'die Unterkunft', q: '9gUbPeF9DaI?t=1749' },
  // 19 €, eine Viertelstunde nach 100 € vom selben Zuschauer. „119 Euro sind doch nicht gleich 19 Euro Umsatzsteuer“, rechnete Adam nach
  { t: 'die Umsatzsteuer (sorry, mein Fehler)', q: 'puFlEtgZFv4?t=12342' },
  // in Graz; Adam riet zum Antrag auf Vorsteuererstattung, dafür müssten aber mindestens 50 Euro zusammenkommen
  { t: 'die österreichische Umsatzsteuer', q: 'Hy8dqfKvJkU?t=15152' },
  { t: 'die Umsatzsteuerrückerstattung für 2017/2018', q: 'wiki:06.12.2018_Wattenscheid' },
  { t: 'die Gewinnbeteiligung 2018', q: 'wiki:13.12.2018_Magdeburg' },
  // 7,90 €
  { t: 'die Kostenrückerstattung vom Naschmarkt', q: 'wiki:25.10.2018_Wien' },
  // 10 €. Adam zu einem Wirt in Potsdam: „Das ist das Trinkgeld, was ich Ihnen geben soll, glaube ich.“
  { t: 'die Rentenkasse des netten Herrn', q: '00_TUR7pJ64?t=1273 f1jqNVUH5Co?t=15527' },
  { t: 'die Arrestzelle Gifhorn (Kosten übernehmen wir)', q: 'wiki:31.05.2018_Koblenz GRBA3CXbrhk?t=3109' },
  // 10 €, „und wir erzählen das dem Chef nicht“
  { t: 'das Trinkgeld für die nette Bedienung', q: 'DpMZB71JMDM?t=2181' },
  // --- Essen, Laune, Leute
  // 6,66 €. „Das ist sehr cool, sehr kreativ.“ In den zwei Wochen davor war Adam in Braunschweig und Bamberg, an diesem Tag am Jadebusen
  { t: 'irgendwas mit B', q: 'AFPJAWJTuzs?t=6647' },
  // 20 €. Adam: „Ah, okay, du warst das.“
  { t: 'bessere Laune von Adam und ausdrücklich nicht für die Erleichterung meines schlechten Gewissens', q: 'XsAC2aZgJEk?t=3719' },
  // nachträglich, in München
  { t: 'das gegessene Eis', q: 'jxYlIGuXPlo?t=12635' },
  { t: 'die Würste', q: 'wiki:29.11.2018_Gifhorn' },
  // „Das hilft, die Grillkohle zu finanzieren, für unser nächstes Treffen.“
  { t: 'die Grillkohle fürs nächste Treffen', q: 'GxoBgkmQ68M?t=9193' },
  // 40 €. Adam: „Eine kleine Margherita ist auch rund.“
  { t: 'eine Runde Pizza für alle', q: 'hVvaesQ4uh0?t=6124' },
  { t: 'Getränke', q: 'wiki:25.07.2019_Karlsruhe' },
  // in München, 5 €
  { t: 'die verrückten Leute', q: 'jxYlIGuXPlo?t=12903' },
  // 6,66 €
  { t: 'die Trolle', q: 'i18ttNga9wE?t=11436' },
  { t: 'alle fleißigen Nicht-Spender', q: 'wiki:14.02.2019_Vilnius' },
  // damals Platz 1 mit 168,00 €. Drei Wochen später ließ sich Adam im Stream „Ein Abend beim Friseur“ live die Haare schneiden
  { t: 'den Friseur', q: 'wiki:27.12.2018_Lego-Stream' },
  // 15 €, wenn sie getragen wird: „die Mütze bezahlt und 5 Euro Honorar“
  { t: 'die pinke Pandamütze', q: 'ul7OBS7nqoM?t=1690' },
  // Jemand spendete für Malta, und Walte: „Wenn du mir das Flugticket nach Malta bezahlst, sehr gerne.“
  { t: 'Waltes Flugticket nach Malta', q: 'hVvaesQ4uh0?t=2966' },
  { t: '1/1000 von Waltes Urlaubskosten', q: 'wiki:14.02.2019_Vilnius' },
  // --- Ein Stream dauerte vier Stunden, also wünschte sich der Chat auch alles andere vier Stunden lang
  // „Wenn ich zwischendurch auch mal fahren darf, dann ist das ganz cool.“
  { t: 'vier Stunden Stream von der Autobahn', q: 'wiki:21.06.2018_Wolfsburg 6d8w-vcrk18?t=941' },
  { t: 'vier Stunden Stream vom Pferderücken', q: 'wiki:22.11.2018_Winter-Kampf_Folge_1' },
  { t: 'vier Stunden Roomtour im Finanzamt Frankfurt IV', q: 'wiki:29.11.2018_Gifhorn' },
  { t: 'vier Stunden Gassi gehen, egal wo', q: 'wiki:14.02.2019_Vilnius' },
  { t: 'vier Stunden mit einem Pedalo durch Köthen', q: 'wiki:24.01.2019_Uelzen' },
  { t: 'vier Stunden Parabelflug', q: 'wiki:26.07.2018_Turin' },
  { t: 'vier Stunden lang Trampen', q: 'wiki:21.06.2018_Wolfsburg' },
  { t: 'vier Stunden ICE fahren', q: 'wiki:11.04.2019_Hamburg' },
  { t: 'vier Stunden U-Bahn fahren in Berlin', q: 'wiki:21.02.2019_Baden-Baden' },
  { t: 'vier Stunden Berg- und Talbahn auf der Kirmes', q: 'wiki:15.08.2019_Dublin' },
  { t: 'vier Stunden lang die Zuschauer trollen', q: 'wiki:10.05.2018_Gifhorn' },
  { t: 'vier Stunden lang denselben Satz wiederholen (egal wo)', q: 'wiki:02.08.2018_Mülheim' },
  // 70,45 €
  { t: 'vier Stunden den Mühlstein mit Symbolcharakter rollen', q: 'wiki:30.08.2018_Mallorca' },
  { t: 'vier Stunden Retrogames', q: 'wiki:08.08.2019_Innsbruck' },
  // --- Das Deppenapostroph (src/data-apostroph.js)
  // Coburg, ein Zuschauer: „Such nach Schildern mit Deppenapostroph.“
  { t: 'die Suche nach dem Deppenapostroph', q: '9W-j7EIyuj4?t=8856' },
  // München: „Angebot aus dem Chat: 10 €, wenn ich Comic Sans finde. Finde ich sehr cool.“
  { t: 'ein Schild in Comic Sans', q: 'jxYlIGuXPlo?t=4673' },
  // München, einem Passanten erklärt: „Ich bin so ein Typ, der bei der Qualitätssicherung für Schilder arbeitet.“
  { t: 'die Qualitätssicherung für Schilder', q: '3NLWznkppoM?t=352' },
  // --- Was Adam sonst noch machen könnte
  // 1,20 €
  { t: '15-mal hocken und „Tschüss, du Betrüger“ rufen', q: 'nDh92KoOLdU?t=5713' },
  { t: 'eine Fahrstunde für Adam', q: 'wiki:07.06.2018_Malta' },
  { t: 'Adam im Zug (egal wohin)', q: 'wiki:25.04.2019_Bremen' },
  { t: 'einen Escape Room in der Stadt deiner Wahl', q: 'wiki:29.11.2018_Gifhorn' },
  { t: 'eine Klassenfahrt mit vielen Guides', q: 'wiki:09.08.2018_Hamburg' },
  { t: 'vier Guides im Stream', q: 'wiki:27.09.2018_Perth' },
  { t: 'einen Teleporter an alle Streamorte', q: 'wiki:27.12.2018_Lego-Stream' },
  { t: 'die große Fleetball-WM', q: 'wiki:26.07.2018_Turin' },
  { t: 'das große Beach-Fleetball-Turnier', q: 'wiki:31.08.2017_Bamberg' },
  // 48,45 €
  { t: 'das große Schlag den Adam', q: 'wiki:15.03.2018_Ingolstadt' },
  { t: 'Adam gegen Walte – das Duell', q: 'wiki:21.06.2018_Wolfsburg' },
  { t: 'DSGVO im Praxistest mit Dr. Walte: eine Real-Satire anhand von intuitiven Fallbeispielen', q: 'wiki:06.09.2018_Ahlen' },
  // damals Platz 2 mit 122,98 €
  { t: 'eine reguläre Folge SkylineTV anstelle des LIVE-Streams', q: 'wiki:13.12.2018_Magdeburg' },
  { t: 'einen Stream aus dem Bett heraus', q: 'wiki:14.06.2018_Valencia' },
  { t: 'einen Stream im Auto, inklusive Kofferraum, aber ohne Dachfenster', q: 'wiki:27.06.2019_Kieler_Woche' },
  { t: 'einen Eskalations-Stream', q: 'wiki:01.08.2019_Gifhorn' },
  { t: 'einen Murmel-Stream', q: 'wiki:13.09.2018_Trier' },
  { t: 'einen Bingo-Abend', q: 'wiki:04.10.2018_Oktoberfest_München' },
  { t: 'einen SkylineTV-Badetag', q: 'wiki:08.08.2019_Innsbruck' },
  { t: 'ein Bällebad', q: 'wiki:08.11.2018_Siegen' },
  { t: 'ein Community-Treffen zwischen den Jahren', q: 'wiki:18.10.2018_Köln' },
  { t: 'einen intensiven Monat in Gifhorn', q: 'wiki:08.08.2019_Innsbruck' },
  { t: 'irgendwas in 4K', q: 'wiki:26.07.2018_Turin' },
  { t: 'in irgendwas reinholzen', q: 'wiki:02.05.2019_Nürnberg' },
  { t: 'Wörter mit UN lernen', q: 'wiki:08.08.2019_Innsbruck' },
  { t: 'Adams Wahl', q: 'wiki:08.11.2018_Siegen' },
];

/**
 * Was manche nur dazuschreiben: „… hat 5,00 € gespendet und schreibt: »Grüße an alle!«“ dann: Die nächste Spende
 * antwortet darauf, wie damals.
 */
export const SPENDENGRUESSE = [
  { t: 'Grüße an alle!', q: 'wiki:06.12.2018_Wattenscheid' },
  { t: 'Danke für die tollen Streams!', q: 'wiki:24.01.2019_Uelzen' },
  { t: 'mega stream heute, geile arbeit danke dir sehr', q: 'wiki:19.07.2018_Chiemsee' },
  // 155,00 €, nur drei Euro hinter dem Ort, der gewann
  { t: 'Weil es so geil ist', q: 'wiki:10.01.2019_Winter-Kampf_Folge_2' },
  { t: 'WIR SIND FULL HD!', q: 'wiki:02.05.2019_Nürnberg' },
  // 10 €
  { t: 'Weil du es geschafft hast: meine kleine versprochene Spende.', q: 'wiki:19.04.2018_Mainz' },
  { t: 'Runde geht auf mich, wie versprochen! Viel Spaß!', q: 'wiki:13.09.2018_Trier' },
  { t: 'Eis für euch beide!!!', q: 'wiki:30.08.2018_Mallorca' },
  { t: 'Kauft euch jetzt ne Cola.', q: 'wiki:02.08.2018_Mülheim' },
  { t: 'Pfeif dir mal ’n Hotdog rein!', q: 'wiki:14.02.2019_Vilnius' },
  { t: 'Dieses Geld muss konsumiert werden!', q: 'wiki:27.06.2019_Kieler_Woche' },
  { t: 'Aufgabe erfüllt!', q: 'wiki:13.12.2018_Magdeburg' },
  { t: 'Mach die Box an.', q: 'wiki:28.06.2018_Marburg' },
  { t: 'Keine Moderation, das passt schon so.', dann: 'Okay, ein bisschen Moderation wär vielleicht nicht schlecht. Aber nicht übertreiben!', q: 'wiki:02.05.2019_Nürnberg' },
  { t: 'Nachzahlung Gehalt. Sorry, hat ein wenig gedauert. Rest kommt auch bald.', q: 'wiki:19.07.2018_Chiemsee' },
  { t: 'Auszahlung Jahresdividende 2018', q: 'wiki:13.12.2018_Magdeburg' },
  { t: 'Kann mich nicht erinnern, Käuferschutzantrag läuft!', q: 'wiki:12.07.2018_Troll-Stream' },
  { t: 'Wir sind verschwiegen wie die Vase der Triade der siebten Dynastie', q: 'wiki:15.03.2018_Ingolstadt' },
  { t: 'Ortsangabe war eine leere Angabe.', q: 'wiki:27.09.2018_Perth' },
  { t: 'Suchs dir aus, Adam', q: 'wiki:31.01.2019_Genf' },
  { t: 'Mir egal, wohin', q: 'wiki:23.05.2019_Freising' },
  { t: 'Ist mir latte', q: 'wiki:16.05.2019_Maidult_in_Regensburg' },
  { t: 'Random!', q: 'wiki:31.05.2018_Koblenz' },
  { t: 'Tortuga! Aarrr!', q: 'wiki:25.07.2019_Karlsruhe' },
  { t: 'MC Adam freestylet allein ohne Reime', q: 'wiki:04.07.2019_Heider_Marktfrieden' },
  { t: 'Walte fährt vier Stunden lang mit dem Auto quer durch Deutschland – live in Full HD!', q: 'wiki:09.05.2019_Bilbao' },
  { t: 'Adam zappt durch seine 450 polnischen Fernsehsender. Vier Stunden lang.', q: 'wiki:27.12.2018_Lego-Stream' },
];

/**
 * Ortsspenden nannten den Ort, in den der nächste Stream gehen sollte, oft mit einer Bemerkung dahinter. An einem
 * erreichten Ziel steht ein Text bei mancher Ortsspende: „Ortsspende von …: 5,00 € für »Stuttgart oder so«“.
 * ort: der Ort des Spiels (Schlüssel in src/map/data.js), an dem dieser Text zuerst kommt. dann: Die nächste Ortsspende
 * antwortet darauf.
 */
export const ORTSSPENDEN = [
  { t: 'Schöööööööööööööner Brunnen', q: 'wiki:28.02.2019_Weiberfastnacht_Köln' },
  // stand in zehn Streams in der Tabelle, einmal mit 173,50 €. In Kiel kam die Antwort dazu
  { t: 'Bei mir zu Hause', dann: 'Nein, bei mir zu Hause!', q: 'wiki:11.07.2019_Kiel' },
  { t: 'DIE STADT!', q: 'wiki:07.06.2018_Malta' },
  { t: 'Irgendwo, außer Bayern', q: 'wiki:22.11.2018_Winter-Kampf_Folge_1' },
  { t: 'Irgendwo am Bodensee', q: 'wiki:28.06.2018_Marburg' },
  // damals Platz 1 mit 481,72 €. Eine Woche später war Adam ohne Guide in Erfurt
  { t: 'Irgendwas, Hauptsache ohne Guide', q: 'wiki:11.04.2019_Hamburg' },
  { t: 'Großstadt OHNE Guides', q: 'wiki:18.10.2018_Köln' },
  // damals Platz 1 mit 103,66 €. Aus Kostengründen wurde es statt Schottland dann Hamburg
  { t: 'Blind Booking Welt', q: 'wiki:02.08.2018_Mülheim' },
  { t: 'Bei Adams Nachbarn', q: 'wiki:10.01.2019_Winter-Kampf_Folge_2' },
  { t: 'Oh wie schön ist Panama', q: 'wiki:05.07.2018_Stade' },
  { t: 'Vulgarien', q: 'wiki:10.05.2018_Gifhorn' },
  // damals Platz 2 mit 100,12 €
  { t: 'Adams Island', q: 'wiki:26.04.2018_Greifswald' },
  { t: 'Area 51', q: 'wiki:25.07.2019_Karlsruhe' },
  { t: 'Südpol', q: 'wiki:11.07.2019_Kiel' },
  { t: 'Weihnachtsinsel (Australien)', q: 'wiki:13.12.2018_Magdeburg' },
  // Fürs Ausland musste eine Mindestsumme zusammenkommen
  { t: 'Nordkapp, weil wegen 900 € Mindestsumme für Europa', q: 'wiki:14.03.2019_New_York' },
  { t: 'Schönberg, Ortsteil Kalifornien', q: 'wiki:08.11.2018_Siegen' },
  { t: 'Zugspitze inklusive Berg- und Talfahrt', q: 'wiki:15.08.2019_Dublin' },
  // 56,55 €
  { t: 'Kanalisation von Wesel', q: 'wiki:26.07.2018_Turin' },
  { t: 'Bananenmuseum Sierksdorf', q: 'wiki:04.04.2019_Regensburg' },
  { t: 'Twistringen (Weltrekord: 79 Stunden Dauertennis)', q: 'wiki:31.08.2017_Bamberg' },
  { t: 'Peine, weil peinlich', q: 'wiki:30.08.2018_Mallorca' },
  { t: 'Septemberfest', q: 'wiki:06.09.2018_Ahlen' },
  { t: 'Gemeinde Lederhose', q: 'wiki:11.04.2019_Hamburg' },
  // „Dann fahr ich einfach nächsten Donnerstag nach Wasserfarben, falls das gewinnen sollte.“
  { t: 'Wasserfarben', q: 'uBEI3SSfbCA?t=8510' },
  { t: 'Speck (Neuss)', q: 'wiki:24.01.2019_Uelzen' },
  { t: 'Wetter (Ruhr)', q: 'wiki:17.05.2018_Lübeck' },
  { t: 'Faulebutter im Rothaargebirge', q: 'wiki:12.04.2018_Prora' },
  // --- Für Orte, die es im Spiel gibt
  { t: 'Auf geht’s nach Aachen', ort: 'Aachen', q: 'wiki:31.01.2019_Genf' },
  // Im September 2018 war er in Ahlen
  { t: 'AALEN (nicht Ahlen)', ort: 'Ahlen', q: 'wiki:11.04.2019_Hamburg' },
  { t: 'Aalen ohne H', ort: 'Ahlen', q: 'wiki:18.04.2019_Erfurt' },
  { t: 'Berlin in Schleswig-Holstein (Ortsteil von Seedorf)', ort: 'Berlin', q: 'wiki:09.05.2019_Bilbao' },
  { t: 'Burghaun (Schuheinlagen abholen)', ort: 'Burghaun', q: 'wiki:31.08.2017_Bamberg' },
  // die deutsche Gemeinde mitten in der Schweiz: stand in acht Streams in der Tabelle
  { t: 'Büsingen am Hochrhein', ort: 'Büsingen am Hochrhein', q: 'wiki:26.04.2018_Greifswald' },
  { t: 'Dortmund klingt gut!', ort: 'Dortmund', q: 'wiki:24.01.2019_Uelzen' },
  // gleich beim Stream in Dublin
  { t: 'Nochmal Dublin (weil es so schön war)', ort: 'Dublin', q: 'wiki:15.08.2019_Dublin' },
  // Dublin auf Irisch
  { t: 'Baile Átha Cliath', ort: 'Dublin', q: 'wiki:27.12.2018_Lego-Stream' },
  { t: 'Elend im Harz (weil es so schön war)', ort: 'Elend', q: 'wiki:08.08.2019_Innsbruck' },
  { t: 'Sorge im Harz (besser als Elend)', ort: 'Elend', q: 'wiki:15.03.2018_Ingolstadt' },
  { t: 'Erfurt oder Weimar (fünf Weihnachtsmärkte)', ort: 'Erfurt', q: 'wiki:01.11.2018_Leipzig' },
  // damals Platz 1 mit 1.302,01 €, eine Woche später war er dort
  { t: 'Gifhorn – Die Revanche', ort: 'Gifhorn', q: 'wiki:03.05.2018_Magdeburg' },
  // damals Platz 2 mit 328,79 €
  { t: 'Gifhorn (aller guten Dinge sind drei)', ort: 'Gifhorn', q: 'wiki:06.09.2018_Ahlen' },
  // damals Platz 2 mit 779,56 €
  { t: 'Gifhorn – Immer eine Reise wert', ort: 'Gifhorn', q: 'wiki:13.09.2018_Trier' },
  { t: 'Gifhorn inklusive Besichtigung der neuen Polizeiwache', ort: 'Gifhorn', q: 'wiki:27.06.2019_Kieler_Woche' },
  // 30 €, vorgelesen am 18.01.2018 in Kapstadt; 10 €, vorgelesen am 03.05.2018 in Magdeburg. Der Supermarkt heißt im Spiel
  // Die Großfamilie (data-lafamila.js)
  { t: 'Eskalation auf dem überdachten Parkplatz', ort: 'Gifhorn', q: '2jat3eDIIN8?t=1565' },
  { t: 'Gifhorn inklusive überdachtem Parkplatz', ort: 'Gifhorn', q: 'CcC1Kzms8r4?t=597' },
  // GIF, JPEG, PNG: Gifhorn als Bilddatei
  { t: 'Jpeghorn', ort: 'Gifhorn', q: 'wiki:12.07.2018_Troll-Stream' },
  { t: 'Pnghorn', ort: 'Gifhorn', q: 'wiki:18.10.2018_Köln' },
  { t: 'NICHT Hamburg', ort: 'Hamburg', q: 'wiki:14.02.2019_Vilnius' },
  { t: 'Der schattigste Platz Hamburgs', ort: 'Hamburg', q: 'wiki:02.08.2018_Mülheim' },
  // Elf Monate später war er dort auf dem Heider Marktfrieden
  { t: 'Heide in Schleswig-Holstein, zum größten Marktplatz Deutschlands', ort: 'Heide', q: 'wiki:02.08.2018_Mülheim' },
  { t: 'Hochseeinsel Helgoland (Kreis Pinneberg)', ort: 'Helgoland', q: 'wiki:21.03.2019_Berlin' },
  { t: 'Zissel-Bodybuilding mit Elsa aus Kassel', ort: 'Kassel', q: 'wiki:01.08.2019_Gifhorn' },
  // damals Platz 1 mit 136,00 €, eine Woche später war er dort
  { t: 'Lübeck, da muss Adam sowieso hin', ort: 'Lübeck', q: 'wiki:10.05.2018_Gifhorn' },
  // damals Platz 1 mit 367,45 €, eine Woche später war er dort
  { t: 'Milano, Bella Italia!', ort: 'Mailand', q: 'wiki:28.02.2019_Weiberfastnacht_Köln' },
  { t: 'Mal ohne Ente', ort: 'Malente', q: 'wiki:01.03.2018_Malente' },
  { t: 'Mannheim – Erfinder des Spaghettieises uvm.', ort: 'Mannheim', q: 'wiki:28.06.2018_Marburg' },
  { t: 'Gießen – weil Marburg! Grrrr', ort: 'Marburg', q: 'wiki:14.02.2019_Vilnius' },
  { t: 'Adam als Elsa verkleidet in Marburg', ort: 'Marburg', q: 'wiki:01.08.2019_Gifhorn' },
  { t: 'Mülheim an der Ruhr mit mir als Guide!', ort: 'Mülheim an der Ruhr', q: 'wiki:10.05.2018_Gifhorn' },
  { t: 'Nürnberger Christkindlesmarkt (mit Walte, wenn er Zeit und Lust hat)', ort: 'Nürnberg', q: 'wiki:13.12.2018_Magdeburg' },
  { t: 'Osnabrück (wird mal Zeit)', ort: 'Osnabrück', q: 'wiki:01.08.2019_Gifhorn' },
  // 322,50 €, damals Platz 2, gut fünf Euro hinter Sibiu
  { t: 'Trevi-Brunnen in Rom', ort: 'Rom', q: 'wiki:21.03.2019_Berlin' },
  { t: 'Rostock mit Walte im Dezember', ort: 'Rostock', q: 'wiki:25.07.2019_Karlsruhe' },
  // dreimal im Juli 2019 gewünscht, im September war er dort
  { t: 'Na was wohl … Sankt Tönis', ort: 'Sankt Tönis', q: 'wiki:04.07.2019_Heider_Marktfrieden' },
  { t: 'Es kann nur einen Ort geben … Sankt Tönis', ort: 'Sankt Tönis', q: 'wiki:18.07.2019_Foxtrail' },
  { t: 'Auf ein köstliches Eis in Sankt Tönis', ort: 'Sankt Tönis', q: 'wiki:25.07.2019_Karlsruhe' },
  // Neuschwanstein, auf Englisch. Das Schloss steht bei Schwangau
  { t: 'NewSwanStone', ort: 'Schwangau', q: 'wiki:14.03.2019_New_York' },
  // Sechs Wochen später war er dort
  { t: 'Siegen – damit das mal wieder ins Gedächtnis kommt', ort: 'Siegen', q: 'wiki:27.09.2018_Perth' },
  // damals Platz 1 mit 735,66 €, eine Woche später war er dort
  { t: 'Reihen bei Sinsheim (checken, ob noch alles in Ordnung ist)', ort: 'Sinsheim - Reihen', q: 'wiki:15.08.2019_Dublin' },
  { t: 'Stuttgart oder so', ort: 'Stuttgart', q: 'wiki:06.09.2018_Ahlen' },
  // 60,00 €
  { t: 'Schneeball-WM in Torfhaus', ort: 'Torfhaus', q: 'wiki:31.01.2019_Genf' },
  { t: 'Torfhaus im Harz (endlich Sommer!)', ort: 'Torfhaus', q: 'wiki:25.04.2019_Bremen' },
  // damals Platz 1 mit 158,01 €, zwei Wochen später war er dort
  { t: 'Uelzen inklusive Feuerwehr', ort: 'Uelzen', q: 'wiki:10.01.2019_Winter-Kampf_Folge_2' },
  // damals Platz 1 mit 89,80 €, eine Woche später war er dort
  { t: 'Vilnius, Litauen – Adam, ab ins Baltikum!', ort: 'Vilnius', q: 'wiki:07.02.2019_Las_Vegas' },
  { t: 'Wie wäre es mal wieder mit Wolfsburg, Herr Wolke?', ort: 'Wolfsburg', q: 'wiki:15.08.2019_Dublin' },
  // eine Woche nach dem Stream in Wolfsburg
  { t: 'Blind Booking Wolfsburg', ort: 'Wolfsburg', q: 'wiki:28.06.2018_Marburg' },
  { t: 'Wolfsburg – Schützenfest (da ist richtig was los!)', ort: 'Wolfsburg', q: 'wiki:23.05.2019_Freising' },
  { t: 'Wuppertal, Schwebebahn fahren', ort: 'Wuppertal', q: 'wiki:01.08.2019_Gifhorn' },
];
