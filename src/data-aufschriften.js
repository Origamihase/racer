// Aufschriften auf Fahrzeugen, Läden, Kinos, Plakaten, Schildern der Fans und Bannern aus dem SkylineTV-Wissensarchiv.
//
// Michael, 22.12.2026: „Verwende das Wissensarchiv auch für neue Beschriftungen auf Kraftfahrzeugen, Gebäuden, etc“.
// Nichts davon ist ausgedacht: Jede Zeile trägt ihren Beleg im Feld q (Prüfstand tools/aufschriften-test.mjs, Tabelle mit
// Links in plan/AUFSCHRIFTEN.md). q ist
//   'ID?t=Sekunde'  – Stelle in einem YouTube-Video des Kanals (https://youtu.be/ID?t=Sekunde)
//   'wiki:Seite'    – Seite im SkylineTV-LIVE-Wiki
//   'clip:Name'     – Clip auf Twitch
//   'spiel'         – stand schon vor dem 22.12.2026 im Spiel (INSIDER.md)
// Mehrere Stellen trennt ein Leerzeichen. Beim Abgleich galt der Rohtext des Videos; wo es eine zweite Mitschrift gibt,
// mussten beide übereinstimmen. Regeln wie überall (tools/regeln-test.mjs): keine echten Marken, keine Privatleute,
// nichts über Krankheit, Tod und Politik.
//
// Die Motive der SkylineTV-LIVE-Stadt (Bürsten-Wunderland, DSGVO GmbH, „nur ein Buch“, Wegweiser zum Wegweiser …) stehen
// dort als eigene Häuser und fehlen hier mit Absicht.

/**
 * Planen der Sattelzüge (models/vehicles.js): n Firma, s Spruch, bg Plane, fg Akzent, bild Piktogramm
 * (models/piktogramme.js), art Aufmachung (models/aufschriften.js PLANEN_ARTEN; ohne: „klassisch“, wie bis zum
 * 22.12.2026), zeit nur dann unterwegs (game/festzeit.js). nurDeutsch: Den Witz gibt es nur auf Deutsch, im Ausland kommt
 * der Lkw nicht dazu. Alle anderen Texte der Fahrzeuge brauchen ihre Übersetzung (aufschriften/fahrzeuge.js). Die ersten
 * zwölf in dieser Reihenfolge lassen und ohne zeit (sie stehen von Anfang an auf den Planen; tools/fernverkehr-test.mjs
 * und autobau-test.mjs nehmen die erste).
 */
export const SPEDITIONEN = [
  { n: 'Plüsch-Logistik', s: 'Wir liefern Mini Adams in ganz Deutschland', bg: '#ffffff', fg: '#c8102e', q: 'spiel' },
  { n: 'Brunnenbau Schönnbrun', s: 'So muss ein Brunnen aussehen', bg: '#e8f1f8', fg: '#1d5fa8', q: 'spiel' },
  { n: 'Kürbis-Express', s: 'Frisch vom Feld – 13,37 € das Kilo', bg: '#f6f6ee', fg: '#3c8d2f', q: 'spiel' },
  { n: 'Pappkarton & Söhne', s: 'Haufenweise Kartons seit 1972', bg: '#d8b98a', fg: '#5a3b1c', q: 'spiel' },
  { n: 'Elsa Fischtransporte', s: 'Kassel · frisch & königlich', bg: '#ffffff', fg: '#1d3f9a', q: 'spiel' },
  { n: 'Bananensaft-Spedition', s: 'Gelb ist das neue Schnell', bg: '#fff6c0', fg: '#a87c00', q: 'spiel' },
  { n: 'Sprachstudio-Logistik', s: 'Wir bringen jede Durchsage an', bg: '#f0f0f0', fg: '#7a2ca0', q: 'spiel' },
  { n: 'Konfetti-Transporte', s: 'Vorsicht: Rutschgefahr beim Öffnen', bg: '#ffffff', fg: '#e5307a', q: 'spiel' },
  { n: 'Ringtennis-Bedarf', s: 'Ringe, Netze, Leidenschaft', bg: '#eef6ff', fg: '#d45a00', q: 'spiel' },
  { n: 'Kanalpunkte-Kurier', s: 'Wetten, dass wir pünktlich sind?', bg: '#f4f4f4', fg: '#6c3fc4', q: 'spiel' },
  { n: 'Leitplanken-Lutz', s: 'Wir halten zusammen', bg: '#e6e6e6', fg: '#444444', q: 'spiel' },
  { n: 'Schnelle Pommes', s: 'Ohne Rückfragen', bg: '#fff3d6', fg: '#d81e1e', q: 'spiel' },
  // Adams „Magazin über Abfalleimer der Welt“: „endlich haben wir ihn in der Sendung, den A337 … mit insgesamt schon drei
  // Öffnungen. Das Vorgängermodell hatte nur zwei.“
  { n: 'MülleimerTV', s: 'Heute: der A337 mit schon drei Öffnungen', bg: '#e3efe0', fg: '#2f6b3a', bild: 'tonne', art: 'bild', q: '2asxBlYvOmI?t=25' },
  // „Ich bin ein Businessmann.“ – „Was importierst du?“ – „Alles, was vom Laster gefallen ist, plus Elektrogeräte.“
  { n: 'Import Export', s: 'Alles, was vom Laster gefallen ist, plus Elektrogeräte', bg: '#f4ead2', fg: '#8a4a12', bild: 'laster', art: 'bild', q: 'peGnaMZoMy4?t=95' },
  // Adams Geschäftsidee auf der Messe: „Kinderhöhle 24, bei dem man einfach fertige Höhlen schon mal ausliefert“
  { n: 'Kinderhöhle 24', s: 'Fertige Höhlen, direkt geliefert', bg: '#ffe9a8', fg: '#b8501a', bild: 'hoehle', art: 'bild', q: 'hTPANuVQmSE?t=808' },
  // „Dinge, die ich gerne mache, wenn ich wirklich zu viel Geld habe“: mit einem ganzen Lkw voller Süßigkeiten durch die
  // Straße fahren, „wo jeder dann sagt: Nee, Adam, das war jetzt zu viel.“
  { n: 'Ein ganzer Lkw Süßigkeiten', s: 'Nee, Adam, das war jetzt zu viel!', bg: '#ffd9e6', fg: '#c2185b', bild: 'bonbon', art: 'bild', q: '5WrMvEulhHk?t=490' },
  // „Der allerletzte Weihnachtsbaum in der Saison 24/25 …“, dann stehen da zwei: „Wir wussten ja nicht, dass hier zwei stehen.“
  { n: 'Der allerletzte Weihnachtsbaum', s: 'Wir wussten ja nicht, dass hier zwei stehen', bg: '#e7f3e6', fg: '#1f6b35', bild: 'tanne', art: 'zwei', zeit: 'advent', q: '5UPO34y5bkY?t=56' },
  // Wette im Chat, was auf dem Zettel im Glückskeks steht
  { n: 'Glückskekse', s: 'Hilfe, ich werde in einer Keksfabrik gefangen gehalten!', bg: '#fff2d8', fg: '#a8641c', bild: 'keks', art: 'bild', q: 'f1jqNVUH5Co?t=10554' },
  // aus Adams selbst bedruckten Glückskeksen: „Dies ist ein Platzhalter, bitte nicht vorlesen“
  { n: 'Dies ist ein Platzhalter', s: 'Bitte nicht vorlesen', bg: '#fdfdfb', fg: '#7b828a', art: 'rahmen', q: '5UPO34y5bkY?t=150' },
  // „Wer will hier Reklame machen? ‚Hier ist Platz für Ihre Reklame.‘ Ja, super!“ … „das hätte wahrscheinlich
  // umgerechnet 3 Euro gekostet“
  { n: 'Hier ist Platz für Ihre Reklame', s: 'Kostet umgerechnet drei Euro', bg: '#ffffff', fg: '#d0202a', art: 'rahmen', q: 'RcP7Pqr78vY?t=315 RcP7Pqr78vY?t=714' },
  // „Ich hab noch 23.480 von diesen Visitenkarten, wegen Mengenrabatt.“
  { n: 'Visitenkarten', s: 'Noch 23.480 Stück übrig, wegen Mengenrabatt', bg: '#e9eef4', fg: '#30475e', bild: 'karte', art: 'bild', q: 'u8sHNWmPoNY?t=8881' },
  // nach der Messe mit fünftausend Bodybuildern: „Meine Geschäftsidee wäre Toiletten mit Fenstern.“
  { n: 'Toiletten mit Fenstern', s: 'Für ein kleines, frisches Lüftchen', bg: '#dff1f7', fg: '#1f7a9a', bild: 'klo', art: 'bild', q: 'V0KkmYixWr0?t=1707' },
  // die rote Autobahn im Osten: „rote Autobahn von der Rote Autobahn GmbH … wann ist das endlich zu Ende?“
  { n: 'Rote Autobahn GmbH', s: 'Wann ist das endlich zu Ende?', bg: '#b8352b', fg: '#fff3d6', bild: 'autobahn', art: 'bild', q: 'aNI0JC6-m9M?t=10141 aNI0JC6-m9M?t=10187' },
  // „1 O-Saft“ auf der Tafel des Frühstücksbuffets las Adam als „10 Saft“; seitdem feiert der Chat den Zehensaft
  { n: 'Zehensaft', s: 'Im Frühstücksbuffet inklusive', bg: '#fff0c4', fg: '#c25f00', bild: 'saft', art: 'zwei', q: 'JntdW7LG-h4?t=4407 JntdW7LG-h4?t=4532' },
  // der Supermarkt mit einem Gang nur für Handtücher: „in jeder Farbe, in jeder Größe … das ist genau mein Humor“
  { n: 'Nur Handtücher', s: 'In jeder Farbe, in jeder Größe', bg: '#eef4fb', fg: '#2c6fb0', bild: 'handtuch', art: 'bild', q: '72rvW29AtHM?t=44' },
  // Messestand: „Möbel, die Tische, die Stühle hier, alles aus Pappe. Es gibt sogar Türen aus Pappe mit Schloss.“
  { n: 'Alles aus Pappe', s: 'Tische, Stühle, sogar Türen mit Schloss', bg: '#d9b98c', fg: '#5a3b1c', bild: 'stuhl', art: 'bild', q: 'HCFXGOTeka4?t=1048' },
  // Adams Werbespot in Siegen gegen Farbflecken: „Klopapier ist ergiebig und flexibel. Nehmen Sie einfach Klopapier.“
  { n: 'Klopapier', s: 'Ergiebig und flexibel', bg: '#f7f9fc', fg: '#4a7fc8', bild: 'rolle', art: 'zwei', q: '-o6f2Zr1xNM?t=6433' },
  // „SkylineTV, heute zu einem Viertel von einer Topfpflanze gesponsert.“
  { n: 'Topfpflanze', s: 'Heute zu einem Viertel Sponsor von SkylineTV', bg: '#e8f3e0', fg: '#3f7f3a', bild: 'pflanze', art: 'bild', q: 'EX5z_mABKS4?t=2864' },
  // All-you-can-eat-Party ohne Gäste, der Weg verstellt: „Container Nummer 1, kein Problem. Container Nummer 4, kein Problem.“
  { n: 'Container Nummer 2', s: 'Nummer 1: kein Problem. Nummer 4: kein Problem.', bg: '#2f7a54', fg: '#fdfbf5', art: 'container', q: 'th6np8QXaNY?t=2389' },
  // Plakat an der Straße: „‚Gute Idee‘ steht hier, Strom … ist immer eine gute Idee, auch mal Strom zu haben.“
  { n: 'Strom', s: 'Immer eine gute Idee, auch mal Strom zu haben', bg: '#ffe25a', fg: '#2b2e34', bild: 'stecker', art: 'bild', q: '29e_0NeISOI?t=457' },
  // am Handyladen: „Es funktioniert! Es funktioniert sehr gut … Entschuldigung, das ist deutsche Technik!“
  { n: 'Deutsche Technik', s: 'Es funktioniert! Es funktioniert sehr gut!', bg: '#e6eaee', fg: '#2b2e34', bild: 'zahnrad', art: 'zwei', q: '7Eh9VfC5Y2c?t=26' },
  // Überraschungstüten auf der Messe
  { n: 'Überraschungstüten', s: 'Der Warenwert ist immer höher als der Kaufpreis', bg: '#efe2ff', fg: '#6a2fa0', bild: 'tuete', art: 'bild', q: 'H8FS-SJu4rQ?t=15' },
  // am Toffeestand der Messe: „Sehr gut! Nicht gut ist, dass ich davon nicht so viel zu Hause habe.“ Der Stand macht auch
  // „Lieferung mit Palette“
  { n: 'Eine ganze Palette Toffee', s: 'Nicht gut ist, dass ich davon nicht so viel zu Hause habe', bg: '#f0e0c4', fg: '#7d4f24', bild: 'palette', art: 'bild', q: 'H8FS-SJu4rQ?t=1262 H8FS-SJu4rQ?t=1273' },
  // „Warum Leute frisches Obst dehydrieren, zu einer trockenen Form verarbeiten … dann esst gleich frisches Obst!“
  { n: 'Trockenobst', s: 'Esst doch gleich frisches Obst!', bg: '#ffe1c2', fg: '#b4541e', bild: 'apfel', art: 'bild', q: 'wJGwctgE_lU?t=4413' },
  // aus der zweiten Folge, 2015: „Erikas Testkanal hat nur noch 162 Abonnenten. Letzten Monat haben die einen ganzen Abonnenten
  // verloren. Ich glaube, das hängt damit zusammen, dass sie Erikas Testkanal mit Apostroph geschrieben haben.“
  { n: 'Erika’s Testkanal', s: 'Letzten Monat einen ganzen Abonnenten verloren', bg: '#fdfbf5', fg: '#23406e', bild: 'testbild', art: 'bild', q: 'bR_KNw2caaE?t=70 5LuiPJK5fo4?t=82' },
  // eigene Sorten Gummibärchen gibt es auf der Messe ab 300 Kilo: „Dann würde ich so eine Aufschrift machen als Firma, wie:
  // So besonders wie Sie sind auch unsere Gummibärchen.“
  { n: 'So besonders wie Sie', s: 'sind auch unsere Gummibärchen', bg: '#ffe3d8', fg: '#c4302b', bild: 'gummibaer', art: 'bild', q: 'yuyxIz-n-ik?t=551' },
  // an einem Stand auf der Motorshow: „Das ist die Felge, und weiter kann ich den Slogan nicht lesen, weil da Felgen davor
  // sind. Vielleicht liegt es an meiner Körpergröße.“
  { n: 'Das ist die Felge', s: 'Weiter kann ich nicht lesen, da sind Felgen davor', bg: '#f2b632', fg: '#2a2a30', art: 'felgen', q: 'g8GhTv369OU?t=69' },
  // Auf der Messe entschied der Chat, was Adam kauft. Vor einem vollen Whirlpool kam der Vorschlag: „Kauf den ganzen Stand und
  // bestell eine Spedition dazu, die das Ganze abholt, dann ist der Stress vorbei.“ – „Abgemacht.“
  { n: 'Der ganze Messestand', s: 'Spedition bestellt, dann ist der Stress vorbei', bg: '#e3f1f4', fg: '#1f6f8a', bild: 'messestand', art: 'bild', q: '11-kviu62hQ?t=538' },
  // Potsdam, der Stream beginnt im Treppenhaus: „ich bin im ersten Erdgeschoss“. Gleich darauf der Vorschlag: „Geh doch mal ins
  // zweite Erdgeschoss.“
  { n: 'Umzüge', s: 'Auch ins zweite Erdgeschoss', bg: '#fbe6b8', fg: '#1f6b5a', bild: 'erdgeschoss', art: 'bild', q: 'f1jqNVUH5Co?t=172 f1jqNVUH5Co?t=216' },
  // New York, auf dem Weg zu einer Markthalle: „Ich glaube, ich habe den besten Text gerade gelesen, den es auf einer Wand zu
  // bestaunen gibt. Und zwar hier: Achtung, das ist eine Wand.“
  { n: 'Achtung, das ist eine Wand', s: 'Der beste Text, den es auf einer Wand zu bestaunen gibt', bg: '#a34a33', fg: '#f1e9da', art: 'mauer', q: 'Ww0mdnYFp9E?t=690' },
  // So nannte sich 2018 jemand beim Spenden, damit Adam es vorliest: „Danke, Kleinvieh macht auch Mett, für die 2,95 Euro.
  // Wohl kalkuliert, vielen Dank.“
  { n: 'Kleinvieh', nurDeutsch: true, s: 'macht auch Mett', bg: '#ffe3ea', fg: '#a83258', bild: 'kleinvieh', art: 'bild', q: 'CcC1Kzms8r4?t=15807' },
  // Potsdam, vor einem Schaufenster voller Fernseher. Adam hat eine Universalfernbedienung dabei und liest die Anleitung vor:
  // „Schalten Sie Ihr Fernsehgerät ein. … Standby genügt nicht. Wieso nicht?“
  { n: 'Standby genügt nicht', s: 'Schalten Sie Ihr Fernsehgerät ein', bg: '#e4e9f7', fg: '#2b3f8c', bild: 'fernbedienung', art: 'bild', q: 'f1jqNVUH5Co?t=8265' },
  // Dortmund, der Mitstreiter vor der Kamera erfindet Neues aus der Stadt: „Es gibt jetzt einen neuen Taxibetrieb … der fährt
  // schon mit anderthalb Wagen, aber nur unter der Woche.“
  { n: 'Neuer Taxibetrieb', s: 'Fährt schon mit anderthalb Wagen', bg: '#f3e4b0', fg: '#2b2e34', bild: 'taxi', art: 'bild', q: 'ul7OBS7nqoM?t=4002' },
  // Im ersten Stream aus Gifhorn wollte der Chat unbedingt in den Supermarkt, und Adam staunte davor: „Krass, oder?
  // Überdachter Parkplatz.“ Im Spiel steht der Markt am Brunnenplatz von Gifhorn (world/kit/lafamila.js), sein Lkw fährt
  // überall
  { n: 'Die Großfamilie', s: 'Krass, oder? Überdachter Parkplatz.', bg: '#f4efe4', fg: '#205439', art: 'laFamila', q: 'XsAC2aZgJEk?t=2870' },
];

/**
 * Heckportale der Sattelzüge, unabhängig von der Firma (wer dahinter hängt, liest genau das). nurRechts: Der Spruch nennt eine
 * Seite und stimmt im Linksverkehr nicht; in englischer Sprache kommt er deshalb nicht dazu.
 */
export const HECKZEILEN = [
  { t: 'Abstand halten!', q: 'spiel' },
  { t: 'Wie fahre ich? 0800-BRUNNEN', q: 'spiel' },
  { t: 'Ladung: 33.333 Kürbisse', q: 'spiel' },
  { t: 'Rechts fahren ist Ehrensache', nurRechts: true, q: 'spiel' },
  { t: 'Mein Wischer zuckt auch', q: 'spiel' },
  { t: 'Grüße an die Polizei Gifhorn', q: 'spiel' },
  { t: 'Nicht hupen, Fahrer träumt von Elsa', q: 'spiel' },
  // „Lkw, da habe ich mal eine Frage: Wieso macht ihr immer Lkw-Rennen so nebeneinander, wenn es berghoch geht?“
  { t: 'Bergauf machen wir immer Lkw-Rennen', q: 'Zjg-oUWHAnQ?t=31' },
  // „Der kommt immer einmal in der Folge vor.“
  { t: 'Müllwagen: kommt in jeder Folge einmal vor', q: 'pybrIitrUk8?t=13082' },
  // Chat zum Tempolimit: „Die Schilder sind pro Person angegeben.“ – „Also zwei mal 60 für 120 zum Beispiel.“
  { t: 'Die Schilder gelten pro Person', q: 'XuR-yL3Ily0?t=3889' },
  // Adams Begrüßung am Donnerstagabend: „Hey Party People, pünktlich wie immer!“
  { t: 'Pünktlich wie immer', q: 'XPobwL75B_Q?t=21' },
  // Toilettenpause im Stream: Im Titel soll stehen, „dass es in 12 Sekunden weitergeht, so lange brauche ich mit Händewaschen“
  { t: 'Es geht in 12 Sekunden weiter', q: 'XPobwL75B_Q?t=4414' },
  // „Wir können es gleich nochmal machen, weil kein Schwein sich das Autokennzeichen gemerkt hat.“
  { t: 'Mein Kennzeichen hat sich kein Schwein gemerkt', q: 'clip:IronicStormySowKreygasm' },
  // „10 Euro gespendet, ich muss rechts ranfahren.“
  { t: 'Bei jeder Spende fahre ich rechts ran', q: 'aNI0JC6-m9M?t=10716 aNI0JC6-m9M?t=10887' },
  // am Tankdeckel eines fremden Übertragungswagens: „Bitte Diesel tanken, wie geil sind die denn?“ – „Da ist schon einmal was
  // schiefgegangen.“
  { t: 'Bitte Diesel tanken', q: 'JntdW7LG-h4?t=14961' },
  // im kleinen Wagen auf der Kieler Woche: „Nicht bremsen! Ich bremse mit meinem Hintern automatisch.“
  { t: 'Ich bremse automatisch mit dem Hintern', q: 'N8Bt2GhCdHg?t=3060' },
  // „Rotkraut muss in den Döner, es gibt keine Kompromisse.“
  { t: 'Rotkraut muss rein. Keine Kompromisse.', q: 'kXc8jkQ2MP0?t=579' },
  // auf einem Festival: „Ihr seid alle unglaublich wunderschön, glaubt an euch! Das ist mein Motto.“
  { t: 'Ihr seid alle unglaublich wunderschön', q: 'Pqn6IuXgWUw?t=563' },
  // an einen Zuschauer, der einen Insider vergeblich gesucht hatte: „Deshalb sind es auch Insider, sonst wären es ja Outsider.“
  { t: 'Insider, sonst wären es ja Outsider', q: 'UOBSMzpMcIM?t=8072' },
  // so erklärt er in drei Streams, warum er schon wieder unterwegs ist: „Ja, ich bin als Businessmann aktiv.“
  { t: 'Ich bin als Businessmann aktiv', q: 'iFPh4Q1aXaY?t=1002 9gUbPeF9DaI?t=9175 lO2fVi53ztY?t=10025' },
  // „Wir streamen mit 5 Mbit, also das ist schon okay. Qualität wird gleich besser.“
  { t: 'Qualität wird gleich besser', q: 'f1jqNVUH5Co?t=10459' },
  // auf der Messe von der Kletterstange abgerutscht: „Warte, warte, warte. Spielstopp! Keiner benutzt irgendwelche Clips!“
  { t: 'Spielstopp!', q: 'ku66H89XTEc?t=1604' },
  // über ein Trinkgeld von 200 Euro: „Lachen ist die größte Form des Trinkgeldes?“ – „Ja, aber da kann ich mir keinen Sekt von kaufen.“
  { t: 'Lachen ist die größte Form des Trinkgeldes', q: 'gfpDB6KsCCs?t=197' },
  // Adams Frage, wenn ihm bei Fremden nichts anderes einfällt (über sechs Jahre in neun Videos)
  { t: 'Magst du gerne Äpfel?', q: 'NCXEO4sbsfk?t=285 00_TUR7pJ64?t=354' },
  // Ein Zuschauer in Coburg: „Such nach Schildern mit Deppenapostroph.“ – „Werde ich hier fündig? In Berlin wurde ich nämlich
  // fündig.“
  { t: 'Suche Schilder mit Deppenapostroph', q: '9W-j7EIyuj4?t=8858' },
  // Madeira, kurz vor der Fahrt im Korbschlitten, da rutschen schon zwei dicht hintereinander los: „Was ist denn hier mit
  // Mindestabstand?“
  { t: 'Was ist denn hier mit Mindestabstand?', q: 'aW3LTbZewEs?t=83' },
  // Schild an einem Umbau auf der Motorshow, von Adam vorgelesen: „Geboren wurde ich als dreiachsiger Allrad-Lkw. Mein neuer
  // Besitzer fand das aber viel zu langweilig.“
  { t: 'Geboren wurde ich als dreiachsiger Allrad-Lkw', q: 'g8GhTv369OU?t=740' },
  // am Abzweig vorbeigefahren: „Ich muss hier wenden, Leute. Ich habe mich mit euch verquatscht.“
  { t: 'Ich muss hier wenden, ich habe mich verquatscht', q: 'dlHhuuqDtjI?t=5179' },
  // im Auto durch Jordanien, es war gerade wieder passiert: „Die Handbremse zu vergessen ist schon sehr beliebt geworden.“
  { t: 'Die Handbremse zu vergessen ist sehr beliebt', q: 'JLiJ4u_J_-0?t=713' },
  // im Linksverkehr auf Malta, mitten im Kreisverkehr: „Ehrlich gesagt weiß ich nicht, was ich hier gerade tue. Ich folge halt
  // meistens irgendwelchen Leuten.“
  { t: 'Ich folge halt meistens irgendwelchen Leuten', q: 'XuR-yL3Ily0?t=5940' },
  // Potsdam, für später steht ein Auto bereit: „Dann können wir rumcruisen wie junge Rumcruiser.“
  { t: 'Rumcruisen wie junge Rumcruiser', q: 'f1jqNVUH5Co?t=943' },
  // Der Chat hat getippt, wie viele Leute Adam auf dem Rückweg trifft, da fährt ein Auto vorbei: „Wie viele Personen waren denn
  // im Auto? Verdammt.“
  { t: 'Wie viele Personen waren denn im Auto?', q: 'AFPJAWJTuzs?t=12849' },
];

/**
 * Transporter: Tafel auf beiden Seitenwänden und am Heck. n Name, s Spruch, bg Grund, fg Schrift, ak Akzent, lack
 * Farbe des Wagens (eine aus models/vehicles.js COLORS), bild Piktogramm, tv: ein Übertragungswagen eines der Formate,
 * die Adam sich ausgedacht hat (mit rotem „LIVE“), comic: die Schrift, die extra kostet; platte: Kennzeichen, das dazu
 * gehört.
 */
export const TRANSPORTER = [
  // Aufschrift auf der Weste: „Wir sind ein qualifiziertes Team, um Unordnung zu schaffen.“
  { n: 'Unordnungsamt', s: 'Qualifiziertes Team, um Unordnung zu schaffen', bg: '#23407a', fg: '#ffffff', ak: '#ffd23f', lack: 0xf2f3f0, bild: 'besen', platte: 'UN-OR 1', q: 'ioMFRR0NN_8?t=1967' },
  // „Es ist der Putzinator. Er ist unterwegs und schrubbt jede Londoner Bude richtig besenrein.“
  { n: 'Der Putzinator', s: 'Schrubbt jede Bude richtig besenrein', bg: '#dff3f2', fg: '#12706a', ak: '#35b3a8', lack: 0x35b3a8, bild: 'eimer', q: 'u8sHNWmPoNY?t=14605' },
  // „Ich bin eigentlich Vertreter und ich verkaufe Wassersprenganlagen“, „einmalig zum Vorzugspreis von 899 Euro“
  { n: 'Wassersprenganlagen', s: 'Einmalig zum Vorzugspreis von 899 Euro', bg: '#e2f0fb', fg: '#1d5fa8', ak: '#4fae6a', lack: 0x7fc8e8, bild: 'regner', platte: 'EU-R 899', q: 'YKOWUZebxEw?t=4294 YKOWUZebxEw?t=4310' },
  // Geschäftskonzept: „Klassenfahrten für Party People, so ab 25“; ab 22 Uhr bitten gespielte Lehrer um Ruhe, „und dann
  // wird trotzdem Party gemacht“
  { n: 'Klassenfahrten ab 25', s: 'Ab 22 Uhr bitte Ruhe, dann trotzdem Party', bg: '#ffd23f', fg: '#3a3f47', ak: '#e5483a', lack: 0xf2c230, bild: 'bus', q: 'EDj1s8gKIN8?t=7496' },
  // zu weit weg vom Imbiss: „Bringt mir den Burrito nächstes Mal – SkylineTV Delivery, neues Konzept.“
  { n: 'SkylineTV Delivery', s: 'Neues Konzept: Bringt mir den Burrito!', bg: '#3a3f47', fg: '#fdfbf5', ak: '#f2b632', lack: 0x2b2e34, bild: 'burrito', q: 'LGfQ7_gUVdw?t=11187' },
  // „Der Paketbote war heute bei mir, und er hat diesmal auch wirklich geklingelt.“
  { n: 'Der Paketbote', s: 'Hat diesmal auch wirklich geklingelt', bg: '#f0dcb4', fg: '#6b3f16', ak: '#c9372c', lack: 0xd9c39a, bild: 'klingel', q: 'grI5kvZLUPI?t=0' },
  // ein Transporter in Saarbrücken: „Das sind ganz viele Packkartons! … Und dem fällt sogar was runter!“
  { n: 'Ganz viele Packkartons', s: 'Dem fällt sogar was runter!', bg: '#d9b98c', fg: '#4a2f16', ak: '#8a5a2b', lack: 0xf2f3f0, bild: 'karton', q: 'uhSYD9Nwb7w?t=14254' },
  // „Rentdemonstrant … dann kannst du einfach eingeben, was auf dem Schild steht“, Comic Sans „kostet natürlich extra“
  { n: 'Rentdemonstrant', s: 'Comic Sans kostet extra', bg: '#fff7e0', fg: '#2b2e34', ak: '#e5307a', lack: 0xe86a8a, bild: 'schild', comic: true, q: 'AMnB8bdbpdM?t=649' },
  // im verlassenen Gebäude, falls doch jemand fragt: „Wir sind Abrissunternehmen, wir müssen uns das ja noch mal angucken.“
  { n: 'Abrissunternehmen', s: 'Wir müssen uns das nur noch mal angucken', bg: '#f08a2c', fg: '#2b2e34', ak: '#ffffff', lack: 0xf08a2c, bild: 'kugel', q: 'Z273llf3ERk?t=9637' },
  // „Kurzes Tutorial, das lade ich dann hoch auf einem neuen Kanal, der nennt sich dann Bastelanleitung 24.“
  { n: 'Bastelanleitung 24', s: 'Noch mal ein kurzes Tutorial', bg: '#f3e6fb', fg: '#7a2ca0', ak: '#f2b632', lack: 0xb9a7e0, bild: 'schere', q: 'DpMZB71JMDM?t=5522' },
  // Übertragungswagen tragen die Formate, die Adam im Stream ausgerufen hat. „Party People, herzlich willkommen bei Quiztaxi. … Der
  // Quizmaster weiß die Antwort selbst nicht.“
  { n: 'Quiztaxi', s: 'Der Quizmaster weiß die Antwort selbst nicht', bg: '#ffd23f', fg: '#2b2e34', ak: '#2b2e34', lack: 0xffe08a, bild: 'frage', tv: true, q: 'IVH_07Yz3CE?t=0' },
  // „Wenn jemand Döner TV produzieren möchte, ich moderiere das freiwillig, für nichts.“
  { n: 'Döner TV', s: 'Ich moderiere das freiwillig für nichts', bg: '#b8352b', fg: '#fff3d6', ak: '#ffd98a', lack: 0xc9372c, bild: 'doener', tv: true, q: 'UOBSMzpMcIM?t=7050' },
  // „Keiner streamt von zu Hause, wie er auf dem Laufband unterwegs ist. Damit ist jetzt Schluss, denn herzlich willkommen zu meinem
  // Zweitkanal Laufband TV.“
  { n: 'Laufband TV', s: 'Willkommen auf meinem Zweitkanal', bg: '#2d5d6b', fg: '#fdfbf5', ak: '#8fd3c2', lack: 0x8fd3c2, bild: 'laufband', tv: true, q: 'V0KkmYixWr0?t=1729' },
  // Die Zwischenrechnung ist plötzlich ausgebucht, der Chef gerade nicht da: „Das ist das System. Da wollte ich schon mal ein ganzes
  // Format drüber machen, das nannte sich Zwischenrechnungs-TV.“
  { n: 'Zwischenrechnungs-TV', s: 'Das ist das System', bg: '#2b2e34', fg: '#fdfbf5', ak: '#4fae6a', lack: 0x6d747d, bild: 'rechnung', tv: true, q: 'AFPJAWJTuzs?t=7242' },
  // „Zuckerwatte TV, wir besuchen eine andere Stadt … aber wir brauchen den Strom, deswegen müssen wir zurückfahren“
  { n: 'Zuckerwatte TV', s: 'Wir bräuchten dann nur noch Strom', bg: '#f6b7c9', fg: '#7a1f4a', ak: '#ffffff', lack: 0xf6b7c9, bild: 'watte', tv: true, q: 'v7vaRUgBeNw?t=1268' },
  // „Jetzt ist der Zeitpunkt, der heute Abend am spannendsten ist, denn ich gehe gerade auf Toilette. Toiletten-TV!“
  { n: 'Toiletten-TV', s: 'Der spannendste Zeitpunkt des Abends', bg: '#3f8fd0', fg: '#ffffff', ak: '#ffd23f', lack: 0x2f5fa8, bild: 'klo', tv: true, platte: 'KL-O 12', q: 'XPobwL75B_Q?t=4356' },
  // Adams Beruf an einem Abend in München: „Ich bin so ein Typ, der bei der Qualitätssicherung für Schilder arbeitet. Und dann
  // gucke ich halt immer, ob die richtig sind … Und da sind halt ganz viele Apostrophe dabei.“
  { n: 'Qualitätssicherung für Schilder', s: 'Da sind halt ganz viele Apostrophe dabei', bg: '#fdfbf5', fg: '#1d4f8a', ak: '#e5483a', lack: 0xc3c8ce, bild: 'lupe', q: '3NLWznkppoM?t=356 jxYlIGuXPlo?t=4673' },
  // Für den neuen Bahnhof in Stuttgart müssen Bäume weg, in denen Käfer leben: „Kann man die Juchtenkäfer nicht einfach mal
  // transportieren, mit einem kleinen Lkw oder so? Mit so einem Miniatur-Lkw?“
  { n: 'Juchtenkäfer-Transporte', s: 'Mit so einem Miniatur-Lkw', bg: '#e4efcf', fg: '#4a3320', ak: '#5f8f3a', lack: 0xa8d672, bild: 'kaefer', q: 'pybrIitrUk8?t=1317' },
  // Schlamm in Wacken, dazu eine Geschäftsidee fürs nächste Jahr. Der Haken daran: „10.000 Gummistiefel auf dem Transporter, und
  // dann regnet es hier nicht.“
  { n: '10.000 Gummistiefel', s: 'Und dann regnet es hier nicht', bg: '#1f6fae', fg: '#ffffff', ak: '#ffd23f', lack: 0x4aa3d8, bild: 'stiefel', q: 'iEuybtca6M8?t=1615' },
  // ebenda: „Ich habe ungefähr 10.000 Business-Ideen, die ich durchführen würde, wenn ich hier wohnen würde.“ Eine davon, „mit
  // weniger Priorität: ein warmes Fußbad“
  { n: 'Warmes Fußbad', s: 'Eine von ungefähr 10.000 Business-Ideen', bg: '#fbe4d5', fg: '#8a3b2a', ak: '#3f8fd0', lack: 0xf2f3f0, bild: 'fussbad', q: 'iEuybtca6M8?t=1593' },
  // Der Hausmeister des Supermarkts in Gifhorn verlangte 2019, dass Adam die Kamera ausmacht und alles löscht: „Sie löschen
  // jetzt alle Frequenzen!“ Im Spiel steht er vor der Großfamilie (world/xxl/lafamila.js), sein Wagen fährt überall
  { n: 'Der Hausmeister', s: 'Sie löschen jetzt alle Frequenzen!', bg: '#f4efe4', fg: '#205439', ak: '#205439', lack: 0x3f7f5f, bild: 'funk', platte: 'FR-EQ 1', q: 'ptA5QyqOMfQ?t=7648' },
];

/** Wohnmobile: ein Band auf beiden Seiten, dieselbe Zeile am Heck. */
export const WOHNMOBILE = [
  // „Ich bin jeden Donnerstag woanders.“
  { t: 'Jeden Donnerstag woanders', bg: '#2f5fa8', fg: '#ffffff', q: 'XsAC2aZgJEk?t=4550' },
  // Frage aus dem Chat: „Warum kauft er sich kein Wohnmobil? Dann hat er immer einen festen Schlafplatz.“ – „Das stimmt.“
  { t: 'Immer ein fester Schlafplatz', bg: '#3f7f5f', fg: '#ffffff', q: 'yrzjiFv1ucU?t=7058' },
  // Schild mit einer Schraube, die aussieht wie ein Knopf
  { t: 'Bitte nicht stören beim Winterschlaf', bg: '#4a5568', fg: '#ffe9a8', q: 'nhZaoI9wXOE?t=249' },
  // im Hotelzimmer in Lüneburg, nach einigem Durcheinander: „Ich bin der Hoteltester.“
  { t: 'Ich bin der Hoteltester', bg: '#c9372c', fg: '#ffffff', q: '-o6f2Zr1xNM?t=4121' },
  // der PEZ-Spender aus Orlando: „Das Ding ist also weiter gereist als ich.“
  { t: 'Weiter gereist als ich', bg: '#f2b632', fg: '#3a2a08', q: 'jKAoJwmRK3o?t=556' },
  // im Gespräch über den letzten Regionalexpress und die Rückfahrt über Nürnberg: „Ja, solche Spielchen kenne ich. Ich bin auch so ein
  // ganz Vielfahrer.“
  { t: 'Ich bin auch so ein ganz Vielfahrer', bg: '#35b3a8', fg: '#0d2f2c', q: 'YKOWUZebxEw?t=10497' },
  // vor einem Festivalzelt: „dass das meiste Lager und Stauraum ist … ist bei meiner Wohnung zu Hause auch so“
  { t: 'Lager und Stauraum, wie bei mir zu Hause', bg: '#8a5a3c', fg: '#fff3d6', q: 'o_pLSOYcsAE?t=105' },
  // „Das Schöne ist, hier gibt es keine Rezeption. Beziehungsweise, es gibt eine, aber die hat schon zu.“
  { t: 'Keine Rezeption. Und die hat schon zu.', bg: '#6c3fc4', fg: '#ffffff', q: 'XsAC2aZgJEk?t=8663' },
  // „Der Erste, der hier mit einem Zelt steht, und der Letzte, der mit dem Zelt geht“
  { t: 'Der Erste, der kommt, der Letzte, der geht', bg: '#d9571b', fg: '#ffffff', q: 'elqhzjupvdU?t=1375' },
];

/**
 * Aufkleber auf der Heckscheibe der Pkw: höchstens zwei kurze Zeilen (|). nur: nur bei diesem Anfang des Kennzeichens
 * ('GF') oder dieser Lackfarbe ('blau'). nurDeutsch: siehe SPEDITIONEN, nurRechts: siehe HECKZEILEN.
 */
export const AUFKLEBER = [
  // ein echter Aufkleber aus der Tauschrunde: „leicht verdellt leider, mit der Aufschrift: Ich frag für einen Freund“
  { t: 'Ich frag für|einen Freund', q: 'jKAoJwmRK3o?t=580' },
  // wer am genauesten tippt, bekommt einen Genau-Sticker: 180 Euro Druckkosten, Mindestabnahme 10.000 Stück
  { t: 'Genau.', q: 'jn-wmgW15JA?t=9685' },
  // über einen zu lauten Zug in Japan: „Ja, der Zug war unhöflich. Das schickt sich nicht, lieber Zug.“
  { t: 'Das schickt|sich nicht!', q: 'v5Zmh-mwekU?t=188' },
  // im Streifenwagen der Polizei Gifhorn
  { t: 'Ich komme|in Frieden', q: 'fiau61aDQOI?t=134' },
  // über Seifenkisten: „Die haben ja auch keinen Heckscheibenwischer.“
  { t: 'Kein Heck-|scheibenwischer', q: 'a385DXrIq7c?t=753' },
  // Vorschlag des Chats, was Adam in Orlando auf einen Zauberstab gravieren lassen soll
  { t: 'Eigentum der|Stadtbibliothek', q: 'dguJfcO6Ix0?t=1454' },
  // die Begrüßung, die in fast jedem Stream fällt
  { t: 'Hallo|Party People!', q: '-tzWnhMyZVI?t=3 15dMc9rcCLo?t=7' },
  // jemand im Vorbeigehen auf der Straße in Hamburg: „Hallo, bin ich jetzt im Fernsehen? Hallo Mama!“
  { t: 'Hallo Mama!', q: '_kStNUwezjY?t=994' },
  // am Automaten in der Spielhalle: „Leute, ich wiederhole noch mal: 100 Prozent skillabhängig.“
  { t: '100 % Skill-|abhängig', q: '55LaX28PTu4?t=76' },
  // „Maximal 30 km pro Tim. Also wenn ihr zwei Tims im Auto habt, könnt ihr 60 fahren.“
  { t: 'Zwei Tims|an Bord', q: 'XRwjv__9TuI?t=417' },
  // auf der Motorshow: „Ich vertusche seit drei Stunden, dass ich keine Ahnung von Autos habe.“
  { t: 'Keine Ahnung|von Autos', q: 'kwp76Ua5Ajw?t=968' },
  // Idee für T-Shirts mit Sätzen, „die dann auch zur Hälfte Insider sind. Zum Beispiel: Wir bleiben in Kontakt.“
  { t: 'Wir bleiben|in Kontakt', q: 'EX5z_mABKS4?t=5818' },
  // Dortmund 2017, die Pommes sind schon bestellt, da schreibt der ganze Chat: „Falsche Bude! Falsche Bude!“ So fing alles an.
  { t: 'Falsche Bude!', q: '04er2kAqm-0?t=84' },
  // auf einem Festival: „Ihr seid alle unglaublich wunderschön, glaubt an euch! Das ist mein Motto.“
  { t: 'Glaubt|an euch!', q: 'Pqn6IuXgWUw?t=563' },
  // noch eine Begrüßung: „Hallo Freunde! Freunde der Sonne!“
  { t: 'Freunde|der Sonne!', q: 'Sj7YzOXpNjc?t=0 pybrIitrUk8?t=13555' },
  // Adams Zweitkanal heißt auf jeder Messe anders. Am Stand mit den Milchbonbons: „I have two channels, the one is Naschkatze3000 …“
  { t: 'Naschkatze|3000', q: 'eeNhLNjw0gU?t=732' },
  // bei den Modellbauern mit den Panzern: „Ich habe einen Zweitaccount, der nennt sich Panzerknacker 3000.“
  { t: 'Panzerknacker|3000', q: 'iELgQN57kLc?t=244' },
  // am Käsestand: „Mein Zweitkanalname ist Käsefan 3000.“
  { t: 'Käsefan|3000', q: 'NvhLmC7ekZk?t=489' },
  // auf der Spielemesse: „Party People, das entdecken wir auch durch alle Hallen, alle Stände.“
  { t: 'Alle Hallen,|alle Stände', q: 'SVFe344yKxM?t=101' },
  // „145 Eskalatoren sind gerade live dabei.“
  { t: '145 Eskalatoren|live dabei', q: 'jn-wmgW15JA?t=16158' },
  // „Bei der Fahrt sitze ich vorne links im Auto, also bin ich der Fahrer. Oder es gibt Linksverkehr.“
  { t: 'Vorne links|sitzt der Fahrer', nurRechts: true, q: 'Z-eX-SwT8Is?t=277' },
  // „Nicht über die Sticker wundern, die sind von meiner kleinen Cousine. Die durfte ich nicht abmachen.“
  { t: 'Sticker von der|kleinen Cousine', q: 'N8Bt2GhCdHg?t=669' },
  // vor einem Stapel Kartons in der Fußgängerzone: „I love erneut reduziert. Links sind wirklich schöne Kartons.“
  { t: 'I love|erneut reduziert', q: '15dMc9rcCLo?t=8527' },
  // am Handyladen: „Es funktioniert sehr gut! … Entschuldigung, das ist deutsche Technik!“
  { t: 'Das ist deutsche|Technik!', q: '7Eh9VfC5Y2c?t=37' },
  // „Deshalb sind es auch Insider, sonst wären es ja Outsider.“
  { t: 'Insider|an Bord', q: 'UOBSMzpMcIM?t=8072' },
  // „Das ist das Konzept: Ich bin jeden Donnerstag von 18 bis 22 Uhr in einer anderen Stadt.“
  { t: 'Donnerstag|18 bis 22 Uhr', q: '15dMc9rcCLo?t=7' },
  // „Alles live auf Twitch, was soll ich sagen? Ich bin der Erfinder von IRL!“
  { t: 'Erfinder|von IRL', q: 'GlUFEMIJ6Hs?t=385' },
  // am Mikrofon des Autoscooters: „Meine Damen und Herren, ab sofort jede Fahrt nur 1 Euro! … War Spaß, war Spaß.“
  { t: 'Jede Fahrt|nur 1 Euro!', q: '3B4N3bsBl7s?t=1735' },
  // „Deswegen auch das Kürzel GF für Geschäftsführer.“
  { t: 'GF wie|Geschäftsführer', nurDeutsch: true, nur: 'GF', q: 'XsAC2aZgJEk?t=2648' },
  // „ins Taxi gesetzt und sagen: Folgen Sie dem blauen Wagen! Und wir warten, bis ein blauer Wagen vorbeikommt.“
  { t: 'Folgen Sie dem|blauen Wagen!', nur: 'blau', q: 'GRBA3CXbrhk?t=12263' },
  // Tipp für Straßenmusiker: „Schreib einfach auf das Schild: Brauche ganz dringend Gitarrenunterricht. Dann spenden die Leute.“
  { t: 'Brauche dringend|Gitarrenunterricht', q: 'AMnB8bdbpdM?t=317' },
  // im Gewühl eines Festivals: „Eigentlich bist du auch schon so eine Bummelhummel.“ – „Die Community nennt mich Trödel-Adam, und
  // das ist ungefähr dasselbe anscheinend.“
  { t: 'Bummel-|hummel', q: 'CP-taJM775s?t=915' },
  // zu Fuß zum Schloss Gelbensande: „Warum haben wir das Auto nicht mitgenommen? Weil ich nicht an ein Auto gewöhnt bin.“
  { t: 'Nicht an ein|Auto gewöhnt', q: 'dlHhuuqDtjI?t=2336' },
  // hinter einer Bahnschranke in der Schweiz angehupt: „Ich habe den halt dreimal abgewürgt, das E-Auto. Warte mal, kann man die
  // abwürgen?“
  { t: 'E-Auto, dreimal|abgewürgt', q: '3-VHUGBulVs?t=937' },
];

/** Kennzeichen: gültige Kürzel, höchstens acht Zeichen. Die ersten 16 standen schon vorher im Spiel. */
export const KENNZEICHEN = [
  { t: 'KS-EL 5A', q: 'spiel' },
  { t: 'GF-PO 110', q: 'spiel' },
  { t: 'FD-BR 1', q: 'spiel' },
  { t: 'SI-EG 3', q: 'spiel' },
  { t: 'F-SK 2017', q: 'spiel' },
  { t: 'MZ-RT 1369', q: 'spiel' },
  { t: 'B-AN 333', q: 'spiel' },
  { t: 'KS-ZF 33', q: 'spiel' },
  { t: 'HU-PA 42', q: 'spiel' },
  { t: 'F-AB 1234', q: 'spiel' },
  { t: 'DA-HD 1080', q: 'spiel' },
  { t: 'OF-RT 333', q: 'spiel' },
  { t: 'GF-MA 3', q: 'spiel' },
  { t: 'HH-MA 1', q: 'spiel' },
  { t: 'FD-VIP 3', q: 'spiel' },
  { t: 'K-OE 1337', q: 'spiel' },
  // „Wenn ihr ein Kennzeichen mit D-O-O-F findet, spende ich 2,50 Euro.“ (Dortmund)
  { t: 'DO-OF 250', q: 'ul7OBS7nqoM?t=1107' },
  // „Ich bin halt Chef … deswegen auch das Kürzel GF für Geschäftsführer.“ (Gifhorn)
  { t: 'GF-CH 1', q: 'XsAC2aZgJEk?t=2648' },
  // Mülleimer A337 aus MülleimerTV
  { t: 'MÜ-LL 337', q: '2asxBlYvOmI?t=33' },
  // „1.000 Abonnenten!“ (Böller angekündigt)
  { t: 'AB-O 1000', q: 'Sjnbu_zuts4?t=2444' },
  // „dieses konsequente Donnerstag von 18 bis 22 Uhr“
  { t: 'DO-NN 1800', q: 'XuR-yL3Ily0?t=1553' },
  // dasselbe: live von 18 bis 22 Uhr
  { t: 'LI-VE 1822', q: 'XuR-yL3Ily0?t=1553' },
  // „Hallo, bin ich jetzt im Fernsehen? Hallo Mama!“
  { t: 'MA-MA 1', q: '_kStNUwezjY?t=994' },
  // die Rutsche: der Prüfer brauchte 28 Sekunden, die Stammgäste 18,5
  { t: 'TÜ-V 185', q: 'ECO7ILiDVKM?t=34' },
  // Senioren-Bingo ab 60: „Ich wollte schon so lange Bingo spielen, aber leider bin ich nicht ab 60.“
  { t: 'BI-NG 60', q: 'myxxHMXZPEg?t=818' },
  // auf dem Weihnachtsmarkt mit selbst bedruckten Glückskeksen: „Habt ihr Bock, einen Glückskeks zu ziehen?“
  { t: 'KE-KS 1', q: '5UPO34y5bkY?t=135' },
  // „Es geht in 12 Sekunden weiter“, so lange braucht er mit Händewaschen
  { t: 'KL-O 12', q: 'XPobwL75B_Q?t=4414' },
  // die Wassersprenganlage, „einmalig zum Vorzugspreis von 899 Euro“
  { t: 'EU-R 899', q: 'YKOWUZebxEw?t=4310' },
  // „Deshalb sind es auch Insider, sonst wären es ja Outsider.“
  { t: 'IN-SI 1', q: 'UOBSMzpMcIM?t=8072' },
  // „Wir streamen mit 5 Mbit.“
  { t: 'WI-FI 5', q: 'f1jqNVUH5Co?t=10459' },
  // in Gifhorn stellte die Polizei fest: ein WLAN-Router im Rucksack
  { t: 'WL-AN 1', q: 'C5ClUjzA9pI?t=125' },
  // das Unordnungsamt: „Wir sind ein qualifiziertes Team, um Unordnung zu schaffen.“
  { t: 'UN-OR 1', q: 'ioMFRR0NN_8?t=1967' },
  // „Streamen in Full HD“
  { t: 'HD-TV 1080', q: '7Eh9VfC5Y2c?t=487' },
  // die Papphaufen, auf die Adam springt
  { t: 'PA-PP 3', q: 'wiki:Pappkarton-Sprünge' },
  // „Adam trinkt gerne Bananensaft und verabscheut Koriander.“
  { t: 'BA-NA 3', q: 'wiki:Adam_Wolke' },
  // „Liebe Regie“
  { t: 'RE-GI 3', q: 'XPobwL75B_Q?t=4356' },
  // „145 Eskalatoren sind gerade live dabei.“
  { t: 'ES-KA 145', q: 'jn-wmgW15JA?t=16158' },
  // der Hausmeister der Großfamilie: „Sie löschen jetzt alle Frequenzen!“
  { t: 'FR-EQ 1', q: 'ptA5QyqOMfQ?t=7648' },
];

/**
 * Ladenschilder in den Orten (world/kit/schilder.js): an Art des Ladens (Schlüssel seines alten Schilds im Atlas, world/kit/
 * citycore.js), n Name, s Spruch darunter, bg Tafel, fg Schrift, art Aufmachung (schilder.js SCHILD_ARTEN; ohne: „band“),
 * schrift (schriftsatz.js), bild Piktogramm (models/piktogramme.js) oder icon Zeichen (citycore.js ICONS; ohne beides das
 * der alten Schilder, icon: '' lässt es weg), aus: Nummern der Buchstaben, die am Leuchtschild nicht mehr leuchten.
 * ort: Schlüssel des Orts (map/graph.js), in dem Adam den Satz sagte oder das Schild fand; dort hängt es zuerst. Die alten
 * Schilder (Bäckerei Bimmel, Hotel Goldener Brunnen …) hängen weiter in jedem Ort dazwischen.
 * nurDeutsch: Der Witz steckt in der deutschen Schreibweise, das Schild hängt nur im deutschen Sprachraum. Alle anderen brauchen
 * ihre Übersetzung in aufschriften/texte.js (#589).
 */
export const LAEDEN = [
  // geschlossenes Gasthaus mit Zettel an der Tür, ab 15. Februar ist „dann wieder Alles beim Alten. Genau, alles
  // großgeschrieben, ganz wichtig.“
  { an: 'inn', n: 'Gasthof Alles beim Alten', s: 'Alles großgeschrieben, ganz wichtig', bg: '#4a3020', fg: '#f6dfa8', art: 'holz', schrift: 'serif', q: 'UOBSMzpMcIM?t=2375' },
  // „Im Süden sagt man Wirtschaft zu einer Gaststätte. … Ich dachte mir: Hä, du gehst zur Wirtschaft? Warum?“
  { an: 'inn', n: 'Gasthof Zur Wirtschaft', nurDeutsch: true, s: 'So sagt man im Süden zu einer Gaststätte', bg: '#f3ead2', fg: '#6b3a1e', art: 'rahmen', schrift: 'serif', q: 'jn-wmgW15JA?t=2269' },
  // hungrig auf der Wanderung im Harz: „Die meisten Gaststätten sind generell einfach zu. Es ist sehr, sehr hart.“
  { an: 'inn', n: 'Gasthof Generell Zu', s: 'Die meisten Gaststätten sind generell einfach zu', bg: '#4f6242', fg: '#fdf3d0', schrift: 'serif', ort: 'Elend', q: 'jlebPSIgQMI?t=453' },
  // Bushaltestelle am Bahnhof: „Die nennt sich Bustreff. Das klingt für mich wie eine Kneipe.“
  { an: 'inn', n: 'Zum Bustreff', s: 'Das klingt für mich wie eine Kneipe', bg: '#ffd23f', fg: '#2a5a3a', bild: 'bus', q: 'i18ttNga9wE?t=61' },
  // Schild vor dem Lokal: „Nach 20 Uhr bitte Ruhe vor dem Lokal.“ – „Mal ganz ehrlich, waren wir … jemals laut unterwegs?“
  { an: 'inn', n: 'Nach 20 Uhr bitte Ruhe', s: 'Mal ganz ehrlich, waren wir jemals laut unterwegs?', bg: '#fdfbf5', fg: '#8a2a2a', art: 'rahmen', schrift: 'serif', q: 'H-UyQWIEqDo?t=658' },
  // „Das ist eine Metzgerei und Restaurant und Hotel … Es klingt wie ein Horrorfilm!“
  { an: 'inn', n: 'Metzgerei, Restaurant, Hotel', s: 'Es klingt wie ein Horrorfilm', bg: '#1c1416', fg: '#ff6a58', art: 'neon', ort: 'Sinsheim - Reihen', q: 'DpMZB71JMDM?t=5411' },
  // das alte Hotel in Buxtehude: „Gibt es schon seit 450 Jahren … Wie man sehen kann, besteht dieses Hotel komplett nur aus
  // Steinen und ein bisschen Holz.“
  { an: 'hotel', n: 'Hotel 450 Jahre', s: 'Komplett nur aus Steinen und ein bisschen Holz', bg: '#54402e', fg: '#f4e3bd', art: 'holz', schrift: 'serif', q: 'xiTq20NvYaM?t=15550' },
  // Adams Anruf in einer Radiosendung über Hotels (2013): Er habe in Frankfurt „ein Schweinehotel gegründet … für echte
  // Schweine oder Leute, die sich einfach wie Schweine benehmen möchten“
  { an: 'hotel', n: 'Schweinehotel', s: 'Für echte Schweine und für Leute, die sich so benehmen', bg: '#f9ccd4', fg: '#8a2a48', icon: 'pig', schrift: 'rund', ort: 'Frankfurt am Main', q: 'hmNorng3QpI?t=25' },
  // „Hat das Hotelzimmer in Braunschweig einen Balkon?“ – „Ich glaube, ich kann keins mehr buchen. Ich bin auf so einer
  // Sperrkartei von internationalen Balkonhotels.“
  { an: 'hotel', n: 'Internationales Balkonhotel', s: 'Adam steht auf der Sperrkartei', bg: '#e8f1f8', fg: '#23507a', art: 'rahmen', schrift: 'serif', ort: 'Braunschweig', q: 'puFlEtgZFv4?t=384' },
  // „… was noch übrig ist von der Leuchtreklame. Seit wir hier sind, seit dreieinhalb Jahren, ist das niemals repariert
  // worden.“ Der Chat fand die fehlenden Buchstaben lustig.
  { an: 'hotel', n: 'Hotel Leuchtreklame', s: 'Seit dreieinhalb Jahren niemals repariert', bg: '#171a2b', fg: '#ffd36a', art: 'neon', aus: [1, 9, 13], ort: 'Hamburg', q: 'AMnB8bdbpdM?t=13038 AMnB8bdbpdM?t=13120' },
  // was der Chat nach jedem Stream erfährt: „Erste News immer: Ihr habt das Hotel erreicht. Zweite News: Sicherung ist
  // raus. … Dritte Meldung: Geht wieder.“
  { an: 'hotel', n: 'Hotel Breaking News', s: 'Hotel erreicht. Zweite News: Sicherung ist raus', bg: '#b3202a', fg: '#fdfbf5', schrift: 'schmal', q: 'FrBEZYdThPc?t=211' },
  // in Berchtesgaden heißen die Läden einfach „Der Schuhladen“, „Der Spielzeugladen“: „Er muss keinen Namen haben“
  { an: 'toys', n: 'Der Spielzeugladen', s: 'Er muss keinen Namen haben', bg: '#ffd23f', fg: '#a82a24', schrift: 'rund', q: '7eHTOjdFKI0?t=127 jn-wmgW15JA?t=1445' },
  // Spielemesse: Darf man beim Brettspiel Chips essen? Adam schlägt eine „Abwaschbar-Edition“ vor: „Das ist eine
  // Marktlücke, glaube ich.“
  { an: 'toys', n: 'Spiele, abwaschbar', s: 'Das ist eine Marktlücke, glaube ich', bg: '#dff3ea', fg: '#1f6f52', schrift: 'rund', ort: 'Essen', q: '--P9hE3NgmM?t=95' },
  // In Buxtehude kaufte er Straßenschilder als Spielzeug und stellte in Mittelfranken einen Zebrastreifen auf: „Wären Sie
  // mehr so der Zebrastreifen-Typ oder der Ampel-Typ?“
  { an: 'toys', n: 'Straßenschilder zum Spielen', s: 'Sind Sie der Zebrastreifen-Typ oder der Ampel-Typ?', bg: '#1f5fae', fg: '#fdfbf5', schrift: 'klar', icon: '', q: 'YKOWUZebxEw?t=1945' },
  // Modellbagger auf der Messe: „Vorschriftsmäßig nach Deutsche-Industrie-Norm piept es natürlich auch beim Rückwärtsfahren.“
  { an: 'toys', n: 'Modellbagger mit Piep', s: 'Vorschriftsmäßig nach Norm beim Rückwärtsfahren', bg: '#ffc52e', fg: '#2b2e34', schrift: 'schmal', icon: '', ort: 'Nürnberg', q: 'G0QXAtFdkSM?t=248' },
  // „Wir würden nur zwei Brötchen kaufen.“ – „Und Fleisch und alles?“ – „Einfach nur das Brot.“
  { an: 'doner', n: 'Döner ohne alles', s: 'Einfach nur das Brot, zwei Stück', bg: '#fff3d6', fg: '#a82a1a', bild: 'doener', schrift: 'fett', ort: 'Köln', q: 'JntdW7LG-h4?t=10721' },
  // Der Laden hieß irgendwas mit Country: „Das heißt doch alles so in Mainz … Pommesbuden heißen Pommes Country.“
  { an: 'doner', n: 'Pommes Country', s: 'Heißt doch alles so in Mainz', bg: '#7a2f1c', fg: '#ffd98a', art: 'holz', schrift: 'serif', ort: 'Mainz', q: 'RaxZ46YXOaU?t=3354' },
  // „Ein typischer Fake-Klassiker … Ich habe versehentlich das Dönerpapier mitgegessen.“
  { an: 'doner', n: 'Döner mit Papier', s: 'Ich habe versehentlich das Dönerpapier mitgegessen', bg: '#fdfbf5', fg: '#1f7a3d', bild: 'doener', schrift: 'rund', q: '39ekFFBPZ04?t=1220' },
  // vor einem Schild in Berlin: „Hier ist wirklich alles falsch, was man falsch machen kann. Erst mal ist das ein englischer
  // Plural. Also, wieso ist da überhaupt jetzt ein Apostroph? … Aber warum in Snacks?“
  { an: 'doner', n: 'Snack’s', nurDeutsch: true, s: 'Hier ist wirklich alles falsch', bg: '#ffcf3a', fg: '#981a1a', schrift: 'comic', ort: 'Berlin', q: 'sczCF5oOubM?t=4246' },
  // Rosenmontagszug: „Du hast uns eine Wurst versprochen!“ – „Ach ja, die Currywurst. Sorry.“
  { an: 'doner', n: 'Ach ja, die Currywurst', s: 'Du hast uns eine Wurst versprochen!', bg: '#ffe08a', fg: '#8a2a12', schrift: 'rund', ort: 'Fulda', q: 'SCftwqZKT1U?t=841 SCftwqZKT1U?t=879' },
  // Begrüßung vor dem Heidepark: „Ich gehe immer dahin, wo ihr mich hinschickt, und manchmal gibt es so Entscheidungen, die
  // ich selbst nicht verstehe.“
  { an: 'travel', n: 'Reisebüro Party People', s: 'Ich gehe immer dahin, wo ihr mich hinschickt', bg: '#b8325a', fg: '#fff3d6', schrift: 'rund', q: '7hCendUFLXc?t=5' },
  // Was für ein Buch er schreiben würde: „einen Trollreiseführer, der Städte beschreibt, wie man sie eigentlich überhaupt
  // nicht erleben möchte … mit Informationen über Brunnen, Pappstapel und Co.“
  { an: 'travel', n: 'Trollreiseführer', s: 'Städte, wie man sie überhaupt nicht erleben möchte', bg: '#2f5f43', fg: '#f7e9b0', schrift: 'serif', icon: 'book', q: 'uBEI3SSfbCA?t=13475' },
  // am Bahnhof steht nur „Gleis 1“, kein Ortsname: „Du denkst, du bist in dem Ort mit dem Namen Gleis 1.“
  { an: 'travel', n: 'Reisebüro Gleis 1', s: 'Du denkst, du bist in dem Ort mit dem Namen Gleis 1', bg: '#1c4fa0', fg: '#fdfbf5', schrift: 'klar', icon: '', q: 'yrzjiFv1ucU?t=3306' },
  // Zwei Besucher auf der Messe kommen aus Bielefeld: „Und doch, an alle im Chat: Bielefeld existiert tatsächlich.“
  { an: 'travel', n: 'Reisen nach Bielefeld', s: 'Bielefeld existiert tatsächlich', bg: '#e6f2d5', fg: '#2a6b3a', art: 'rahmen', schrift: 'rund', ort: 'Bielefeld', q: '0SByy30PVz0?t=1502' },
  // Buchmesse, ein Freund kaufte ein ganzes Lexikon: „Nee, das ist einfach für den Schrank, sieht besser aus.“
  { an: 'books', n: 'Bücher für den Flex', s: 'Das ist einfach für den Schrank, sieht besser aus', bg: '#20242c', fg: '#e8c874', art: 'rahmen', schrift: 'serif', q: 'm6b4QakM_kM?t=581' },
  // Spielemesse in Leipzig: Am Glücksrad gibt es ein Witzebuch, er liest gleich daraus vor. „Ich versteh die auch irgendwie
  // gar nicht.“
  { an: 'books', n: 'Das Witzebuch', s: 'Ich versteh die auch irgendwie gar nicht', bg: '#ffe25a', fg: '#6a2460', schrift: 'comic', ort: 'Leipzig', q: 'jKAoJwmRK3o?t=1573' },
  // mit einem Stapel Bücher auf der Buchmesse: „Das ist ein bisschen mein Brillenersatz.“
  { an: 'books', n: 'Bücher als Brillenersatz', s: 'Ich fühle mich intellektuell mit diesem Stapel Bücher', bg: '#2d5d6b', fg: '#fff3d6', schrift: 'serif', ort: 'Frankfurt am Main', q: 'mTyBvsOXSjg?t=0' },
  // Werbeschild einer Fahrschule: „99 Euro, das klingt seriös. 99 Euro für was denn jetzt?“
  { an: 'driving', n: 'Fahrschule 99 Euro', s: '99 Euro für was denn jetzt?', bg: '#ffe100', fg: '#b01414', schrift: 'fett', q: 'sczCF5oOubM?t=6086' },
  // dieselbe Fahrschule, ein paar Städte später: „Sehr seriöse Fahrschule, wo ich gerne noch mal einen Führerschein machen
  // würde. Ich habe zwar schon einen, aber ein zweiter kann nie schaden.“
  { an: 'driving', n: 'Sehr seriöse Fahrschule', s: 'Ich habe zwar schon einen, aber ein zweiter kann nie schaden', bg: '#1d2a44', fg: '#f4ecd8', art: 'rahmen', schrift: 'serif', q: 'ul7OBS7nqoM?t=509' },
  // Kieler Woche, Gespräch mit einem Schausteller: „Karussellführerscheine? Nee, Karussellführerscheine an sich gibt es nicht.“
  { an: 'driving', n: 'Karussellführerschein', s: 'Den gibt es an sich nicht', bg: '#a81f52', fg: '#ffe08a', schrift: 'rund', ort: 'Kiel', q: 'N8Bt2GhCdHg?t=1128' },
  // mit dem Handwerker unterwegs: „Hier lernt man auf jeden Fall auch das Einparken. … Unglaublich peinlich, aber es hat
  // geklappt. Ich bin auch ein bisschen stolz.“
  { an: 'driving', n: 'Fahrschule Einparken', s: 'Unglaublich peinlich, aber es hat geklappt', bg: '#1f5fae', fg: '#fdfbf5', schrift: 'klar', q: 'Q80jzouIKCY?t=288' },
  // Durchsage im Stream: „Die Prüfung ist beendet. Bitte fahren Sie zurück zur Fahrschule. Sie sind durchgefallen.“
  { an: 'driving', n: 'Prüfung beendet', s: 'Bitte fahren Sie zurück zur Fahrschule', bg: '#fdfbf5', fg: '#1f3f7a', art: 'rahmen', schrift: 'klar', ort: 'Greifswald', q: 'aNI0JC6-m9M?t=9979' },
  // Brötchen mit Schokokuss: „Das nennt sich Matschbrötchen übrigens.“ – „Hat das schon wieder überall ’ne andere Bezeichnung?“
  { an: 'bakery', n: 'Bäckerei Matschbrötchen', s: 'Heißt überall schon wieder anders', bg: '#f5e3c0', fg: '#7a4520', schrift: 'rund', ort: 'Köln', q: 'JntdW7LG-h4?t=7172 JntdW7LG-h4?t=10866' },
  // Gamescom: Ein Mönch bringt „Bruder Adam“ nach langer Pilgerreise die heilige Zitronenrolle. „Doch leider hatte der
  // Bäcker unseres Vertrauens geschlossen. Darum ist es nun Zitronenkuchen geworden.“
  { an: 'bakery', n: 'Bäckerei Zitronenrolle', s: 'Nun ist es Zitronenkuchen geworden', bg: '#fff07a', fg: '#4f5f14', schrift: 'serif', ort: 'Köln', q: 'gnnqAqx1kZc?t=624' },
  // „Unser Plätzchen-Stream“ im Harzer Schnee, die Plätzchen aus Schnee und die Streusel auch: „Am besten vorgeheizten
  // Backofen, macht Umluft, Umluft ist King.“
  { an: 'bakery', n: 'SkylineTV-LIVE-Bäckerei', s: 'Eisplätzchen aus Schnee. Umluft ist King!', bg: '#28344a', fg: '#fdfbf5', bild: 'keks', schrift: 'schmal', q: 'qZpPanLJ5TY?t=6241 qZpPanLJ5TY?t=6325' },
  // „Leute, habt ihr Bock auf einen kleinen Reim? Hier läuft die Ware nicht vom Band. Wir backen mit Herz und Hand.“
  { an: 'bakery', n: 'Bäckerei Herz und Hand', s: 'Hier läuft die Ware nicht vom Band', bg: '#7a4a2e', fg: '#fff3d6', icon: 'heart', schrift: 'serif', ort: 'Hamburg', q: 'rLplHgzMCDk?t=33' },
  // Messestand einer Eisdiele: „Können wir eine Eisdiele in Kooperation machen? Mit den Lieblingssorten von mir.“ – „Was
  // sind denn deine Lieblingssorten?“ – „Himbeere, Himbeere, Himbeere.“
  { an: 'ice', n: 'SkylineTV-LIVE-Eisdiele', s: 'Himbeere, Himbeere, Himbeere', bg: '#ffd6e2', fg: '#a8174e', schrift: 'rund', ort: 'Berlin', q: '7EESxS1l9fA?t=120' },
  // Schild einer Eisdiele: „Nach dem E haben die dann einen Akzent hingemacht. Nach dem E, noch nicht mal auf dem E!“
  { an: 'ice', n: 'Eiscafe´', nurDeutsch: true, s: 'Akzent nach dem E, noch nicht mal auf dem E', bg: '#fff3d6', fg: '#23605f', art: 'rahmen', schrift: 'serif', ort: 'Magdeburg', q: 'CcC1Kzms8r4?t=5302' },
  // Das Schlumpfeis sah im Stream nicht blau aus: „Dann müsste mal jemand seinen Bildschirm kalibrieren. … Habe ich
  // Himmelblau bestellt?“
  { an: 'ice', n: 'Eis Himmelblau', s: 'Nicht blau? Dann Bildschirm kalibrieren', bg: '#a4dbf6', fg: '#14456b', schrift: 'rund', ort: 'Darmstadt', q: 'Sjnbu_zuts4?t=2148' },
  // „Wenn ich eines kann, dann ist es, im Stream Eis zu essen.“
  { an: 'ice', n: 'Eis essen im Stream', s: 'Wenn ich eines kann, dann das', bg: '#fdfbf5', fg: '#b02a5e', schrift: 'comic', ort: 'Wolfsburg', q: '6d8w-vcrk18?t=5114' },
  // Ein Kiosk, der „Kiosk“ heißt: „Ja, aber da weiß man, was man hat.“
  { an: 'kiosk', n: 'Kiosk', s: 'Da weiß man, was man hat', bg: '#c01c26', fg: '#fdfbf5', schrift: 'fett', ort: 'Magdeburg', q: 'CcC1Kzms8r4?t=10848' },
  // Messe mit nachgebautem Kiosk: „Ich hätte gern zwei weiße Mäuse, drei Frösche und dann die Lakritzraute.“
  { an: 'kiosk', n: 'Kiosk Lakritzraute', s: 'Zwei weiße Mäuse, drei Frösche, bitte', bg: '#24262c', fg: '#ffd23f', schrift: 'rund', q: 'eeNhLNjw0gU?t=505' },
  // „Nur bar ist das Wahre. Mich können sie nicht ausspionieren. Ich zahle mit meinem Handy einfach alles bar.“
  { an: 'kiosk', n: 'Nur bar ist das Wahre', s: 'Mit dem Handy zahle ich einfach alles bar', bg: '#2a5f34', fg: '#fdf3d0', schrift: 'serif', icon: '', q: 'eeNhLNjw0gU?t=526' },
  // Geschäftsidee auf dem Christkindlesmarkt: ein Stand „mit allen Getränken, die es gibt. Und zwar fahre ich bei jedem
  // Getränkewunsch zum Getränkemarkt im Notfall und besorge das.“
  { an: 'kiosk', n: 'Alle Getränke, die es gibt', s: 'Im Notfall fahre ich zum Getränkemarkt', bg: '#e3f0fb', fg: '#1d4f8a', schrift: 'schmal', icon: 'cup', q: 'Ku4PjFMt8CM?t=1086' },
  // Adams Liebling ist „ein Holzkohlengrill von einem Herren“, geschrieben mit seinem Vornamen, „dann ein S und dann
  // Apostroph. Das ist schön! Das Beste, was ich bisher an Deppenapostrophen gesehen …“ (Den Laden gab es wirklich, hier hat
  // er einen anderen Namen.) Der Spruch fiel beim Probieren: „Wer hat diese Pommes versalzen? … Die wurden in Salz getränkt.“
  { an: 'kiosk', n: 'Axels’ Holzkohlengrill', nurDeutsch: true, s: 'Wer hat diese Pommes versalzen?', bg: '#245f94', fg: '#fdfbf5', schrift: 'rund', q: 'UOBSMzpMcIM?t=12003 39ekFFBPZ04?t=1627' },
  // nachts eine Brunnenapotheke, natürlich gab es sofort eine Folge BrunnenTV: „Na, was haben wir denn entdeckt?“
  { an: 'pharmacy', n: 'Brunnen-Apotheke', s: 'Na, was haben wir denn entdeckt?', bg: '#fdfbf5', fg: '#b3202a', art: 'rahmen', schrift: 'serif', ort: 'Saarbrücken', q: 'uhSYD9Nwb7w?t=15600 uhSYD9Nwb7w?t=15817' },
  // „Meinst du, das ist eine echte Apotheke?“ An der Tür: „Bitte benutzen Sie den Haupteingang.“
  { an: 'pharmacy', n: 'Echte Apotheke', s: 'Bitte benutzen Sie den Haupteingang', bg: '#1b6b3c', fg: '#fdfbf5', schrift: 'klar', ort: 'Ahlen', q: '4hRfJtky5UQ?t=144' },
  // „Das ist jetzt irgendwie die fünfte Drogerie hintereinander. Das ist die Drogeriestraße.“
  { an: 'pharmacy', n: 'Die fünfte Drogerie', s: 'Das ist die Drogeriestraße', bg: '#e9f4f7', fg: '#1c5f8a', schrift: 'rund', ort: 'Jerewan', q: 'scseaZ5VoeQ?t=116' },
  // Zwei Mückensprays im Vergleich: „Herzlich willkommen bei Mückenspraykritik.tv!“
  { an: 'pharmacy', n: 'Drogerie Mückenspray', s: 'Willkommen bei Mückenspraykritik.tv', bg: '#d8efb0', fg: '#2f5a1c', schrift: 'rund', ort: 'Braunschweig', q: 'puFlEtgZFv4?t=11182' },
  // Ein Ort ohne Apotheke: „Dann lassen Sie uns doch eine Apotheke eröffnen, noch heute! … Ich suche noch eine Aushilfe.“
  { an: 'pharmacy', n: 'Adams Apotheke', s: 'Eröffnung noch heute, Aushilfe gesucht', bg: '#fdfbf5', fg: '#c01c26', schrift: 'serif', q: 'DpMZB71JMDM?t=1376' },
  // Der Chat wollte in jeder Stadt wissen, welche Farbe die Kasse hat: „Ihr habt es euch gewünscht, ihr bekommt es: die
  // weiße … Voilà!“
  { an: 'bank', n: 'Die weiße Kasse', s: 'Ihr habt sie euch gewünscht. Voilà!', bg: '#ffffff', fg: '#3a3f47', art: 'rahmen', schrift: 'fett', ort: 'Augsburg', q: 'EX5z_mABKS4?t=9596' },
  // dieselbe Frage in Hamburg: „War hier gerade eine nicht-rote?“ – „Der war ausgegraut. Das war einfach nur, dass das
  // Licht aus ist.“
  { an: 'bank', n: 'Nicht-rote Kasse', s: 'Ausgegraut, nur das Licht ist aus', bg: '#b9bdc2', fg: '#2f343b', schrift: 'fett', q: 'AMnB8bdbpdM?t=4530' },
  // „Die typische Frage, die jedes Mal gestellt wird, welche Farbe … Sieht mir nach einem guten Rot aus.“
  { an: 'bank', n: 'Rote Kasse', s: 'Sieht mir nach einem guten Rot aus', bg: '#cc1a1f', fg: '#fdfbf5', schrift: 'fett', q: 'M79r0QA5ZJU?t=431' },
  // Jemand hat ihm kurz etwas gehalten: „Was bekommst du?“ Der Chat weiß es: „Null-Euro-Schein, stimmt, ihr habt recht! Ich
  // hätte ihm den Null-Euro-Schein geben können.“
  { an: 'bank', n: 'Null-Euro-Bank', s: 'Hier gibt es den Null-Euro-Schein', bg: '#2d4f7a', fg: '#f4e3a0', schrift: 'serif', ort: 'Bern', q: '7jWGNa7FQm0?t=504' },
  // „Die Dönerpflanze hier im Hintergrund, die ist ja geil! Kann mir irgendjemand sagen, wo ich die bestellen kann? … So
  // eine Dönerblumenvase.“
  { an: 'flowers', n: 'Blumen Dönerpflanze', s: 'Wo kann ich die bestellen?', bg: '#e6f2d5', fg: '#2a6b34', bild: 'pflanze', schrift: 'rund', q: 'EX5z_mABKS4?t=12133' },
  // Witz an der Supermarktkasse: „Kommt ein Pferd in einen Blumenladen und fragt: Haben Sie Margeriten?“
  { an: 'flowers', n: 'Haben Sie Margeriten?', s: 'Kommt ein Pferd in einen Blumenladen', bg: '#f7bfd3', fg: '#5a1f45', schrift: 'serif', q: 'Y9PHiBktB7o?t=639' },
  // aus Adams selbst gemachten Glückskeksen: „Ich habe heute keine Rosen für dich.“ – „Oh, okay. Nächstes Mal dann.“
  { an: 'flowers', n: 'Heute keine Rosen', s: 'Oh, okay, nächstes Mal dann', bg: '#8a1c3a', fg: '#ffe3ea', schrift: 'serif', q: '5UPO34y5bkY?t=142' },
  // am Buffet, unter Weintrauben, Melone und so weiter: „Da sind vier Schilder ‚Obst‘ nebeneinander. Und überall ist auch
  // Obst tatsächlich. Also der Name ist Programm.“
  { an: 'veg', n: 'Obst Obst Obst Obst', s: 'Der Name ist Programm', bg: '#2a6f2a', fg: '#fff7d0', schrift: 'fett', q: 'wJGwctgE_lU?t=4464' },
  // Einkaufsliste vom Chat: „Drei Bananen und eine Tomate. Eine, und nur so ’ne ganz kleine. Ich mach Trinkgeld drauf.“
  { an: 'veg', n: 'Drei Bananen, eine Tomate', s: 'Nur so eine ganz kleine', bg: '#2c3a33', fg: '#ffe98a', art: 'tafel', q: 'IiaUppeq5as?t=573' },
  // Der Chat gab die Frage vor: „Magst du gerne Äpfel?“ – „In letzter Zeit nicht so sehr. Magst du Äpfel?“ – „Eigentlich
  // schon, aber nur die roten.“
  { an: 'veg', n: 'Magst du gerne Äpfel?', s: 'Eigentlich schon, aber nur die roten', bg: '#f4f8e6', fg: '#a81c26', bild: 'apfel', schrift: 'rund', ort: 'Potsdam', q: '00_TUR7pJ64?t=354' },
  // unter einem Mirabellenbaum: „Dreimal darf man raten, warum er so heißt … Weil da eine Mira war, die den ganzen Tag
  // nur rumgebellt hat.“
  { an: 'veg', n: 'Mirabellen', nurDeutsch: true, s: 'Eine Mira, die den ganzen Tag bellt', bg: '#f7c948', fg: '#5a2f12', schrift: 'serif', q: 'Lj-wsEu6bNQ?t=227' },
  // Frage nach Vereinen im Ort, eine heißt Kuchenverein: „Die Leute setzen sich und essen einfach Kuchen … Ich glaub, das
  // bezeichnen die dort als Sport.“
  { an: 'cafe', n: 'Café Kuchenverein', s: 'Kuchen essen bezeichnen die als Sport', bg: '#fbe3e8', fg: '#7a2f4a', art: 'rahmen', schrift: 'serif', q: 'DpMZB71JMDM?t=1214' },
  // „Haben Sie Bananensaft?“ – „Eine Menge!“
  { an: 'cafe', n: 'Haben Sie Bananensaft?', s: 'Eine Menge!', bg: '#ffe25a', fg: '#5a3b1c', bild: 'saft', schrift: 'rund', ort: 'Buxtehude', q: 'xiTq20NvYaM?t=11045' },
  // „Das ist jetzt kein versehentliches Leerzeichen, das ist bewusst gesetzt.“
  { an: 'cafe', n: 'Steh Café', nurDeutsch: true, s: 'Das Leerzeichen ist bewusst gesetzt', bg: '#5f4030', fg: '#fff3d6', schrift: 'rund', ort: 'Bremen', q: 'ooln78a8Hw0?t=1362' },
  // vor dem Schild: „Da hat man doch glatt Bock, ein Internetcafé zu eröffnen.“
  { an: 'cafe', n: 'Internetcafé', s: 'Da hat man glatt Bock, eins zu eröffnen', bg: '#0f2430', fg: '#7be6ff', art: 'neon', ort: 'Bochum - Wattenscheid', q: 'bk4vl75JaAY?t=879' },
  // „Hier ist das Buffethaus. … Auf dem Plakat ist das Buffet mit Ü geschrieben, aber oben ist es klassisch noch ohne Ü.“
  { an: 'cafe', n: 'Buffethaus', nurDeutsch: true, s: 'Auf dem Plakat steht Büffet mit Ü', bg: '#98241c', fg: '#ffd98a', schrift: 'serif', ort: 'Braunschweig', q: 'puFlEtgZFv4?t=4531' },
  // Der Automat auf der Messe macht einfach weiter, Adam in seinem Englisch: „Not making! Stop it! Sorry.“
  { an: 'cafe', n: 'Café Automat', s: 'Not making! Stop it! Sorry.', bg: '#dfe6ea', fg: '#2b3a44', schrift: 'maschine', ort: 'Köln', q: 'V0KkmYixWr0?t=1111' },
  // Adam sammelt Friseurnamen mit Wortspiel, „das sollten wir vielleicht auch noch mal als Liste eröffnen bei SkylineTV“
  { an: 'hair', n: 'Friseur Wortspiel', s: 'Kommt auf die Liste der Friseurnamen', bg: '#6a3f92', fg: '#fdf3ff', schrift: 'rund', ort: 'Coburg', q: '9W-j7EIyuj4?t=5098' },
  // über Ladenschilder in Comicschrift, mit einer ausgedachten Silke, „die ihr Haarstudio eröffnet hat“ und es halt nicht
  // besser weiß. Hier weiß sie es auch beim Apostroph nicht besser.
  { an: 'hair', n: 'Silke’s Haarstudio', nurDeutsch: true, s: 'Silke weiß es halt nicht besser', bg: '#ffe0f0', fg: '#6f2380', schrift: 'comic', q: 'WXz9liC7OtA?t=431' },
  // „Damit ich mal gucken kann, wie wuschig meine Haare sind jetzt in dem ganzen Wind. Meine drei Haare.“
  { an: 'hair', n: 'Salon Drei Haare', s: 'Ganz wuschig in dem ganzen Wind', bg: '#e7f0e0', fg: '#3f5a2a', art: 'rahmen', bild: 'schere', schrift: 'serif', q: 'UpscqyLN138?t=413' },
  // „Das hat 24 Kinoräume. Wenn die überall 3D-Filme zeigen, dann ist das ja quasi 72 D.“
  { an: 'cinema', n: 'Kino 72 D', s: '24 Kinoräume, und überall läuft 3D', bg: '#14161f', fg: '#ff7ab6', art: 'neon', ort: 'Nürnberg', q: '15dMc9rcCLo?t=4248' },
  // Kinoplakat in Magdeburg, der Film lief dort „nur in 2D“, und drin hing ein Plakat: „Jetzt vorbestellen und 2D-Brille
  // sichern!“
  { an: 'cinema', n: 'Kino nur in 2D', s: 'Jetzt vorbestellen und 2D-Brille sichern', bg: '#8a1f2a', fg: '#ffd98a', schrift: 'schmal', ort: 'Magdeburg', q: 'CcC1Kzms8r4?t=873' },
  // Was es von SkylineTV alles geben könnte: erst ein Sammelalbum, „so als Klebesticker für 70 Cent die Tüte“, dann
  // „SkylineTV als Daumenkino“
  { an: 'cinema', n: 'Daumenkino', s: 'Heute: SkylineTV als Daumenkino', bg: '#243a5a', fg: '#ffe9a8', schrift: 'rund', q: 'jn-wmgW15JA?t=16158' },
  // Werbung im Schaufenster: „‚Ein Mega-Datenvolumen für viele mobile Geräte.‘ Das ist aus der Kategorie die besten Slogans
  // der Welt.“
  { an: 'electro', n: 'Mega-Datenvolumen', s: 'Für viele mobile Geräte', bg: '#fdfbf5', fg: '#b01c55', schrift: 'fett', ort: 'Wolfsburg', q: '6d8w-vcrk18?t=5406' },
  // Adam an der Supermarktkasse über den Lautsprecher: „Interne Powerbank bitte an Kasse 1 für das Streaming-Equipment.“
  { an: 'electro', n: 'Interne Powerbank', s: 'Bitte an Kasse 1', bg: '#2b2f3a', fg: '#a6e87a', schrift: 'schmal', q: 'Y9PHiBktB7o?t=767' },
  // Zettel am Handyladen: „Außerhalb unserer Öffnungszeiten befindet sich die gesamte Ware im Safe. … Die Safe-Böden sind
  // fest verschweißt.“ Das Apostroph ist aus Coburg: „Man könnte in einem Handyladen eigentlich mit allem rechnen, mit jedem
  // Apostroph.“
  { an: 'electro', n: 'Handy’s im Safe', nurDeutsch: true, s: 'Die Safe-Böden sind fest verschweißt', bg: '#4c5560', fg: '#fdfbf5', schrift: 'klar', ort: 'Wolfsburg', q: '6d8w-vcrk18?t=5490 9W-j7EIyuj4?t=10555' },
  // „Ich habe einen Selfiestick gekauft … Ich wusste noch nicht, dass er so lang ist. … Und jetzt renne ich durch Offenbach.“
  // Dazu die Erklärung aus Coburg, was ein Deppenapostroph ist: „Plural-S einfach noch mal getrennt oder so“
  { an: 'electro', n: 'Selfiestick’s', nurDeutsch: true, s: 'Ich wusste noch nicht, dass er so lang ist', bg: '#ffd23f', fg: '#1f466c', bild: 'selfiestick', schrift: 'rund', ort: 'Offenbach am Main', q: 'it7nHO_a7oI?t=462 9W-j7EIyuj4?t=8882' },
  // Messe in Bern, es geht um das Licht auf Bildern: „In der Düsternis ist Licht.“ – „Wo Licht ist, ist auch ein
  // Energiekonzern.“
  { an: 'electro', n: 'Lampen', s: 'Wo Licht ist, ist auch ein Energiekonzern', bg: '#1b1b24', fg: '#ffd36a', art: 'neon', ort: 'Bern', q: 'jrDdSK-KP8A?t=147' },
  // zum ersten Mal auf Skiern, beim Bremsen: „Wie weiter?“ – „Adam, die Technik nennt sich Pizza!“
  { an: 'pizza', n: 'Pizzeria Zum Bremsen', s: 'Adam, die Technik nennt sich Pizza', bg: '#256b34', fg: '#fff3d6', schrift: 'serif', q: 'fdNcPGvbTWA?t=566' },
  // auf dem Bestellbildschirm: „Bei der Pizza steht null Kalorien. Da muss es sich bestimmt um einen Fehler handeln.“ Seit
  // dem 22.12.2026 sind es zwei: Das Deppenapostroph kam dazu.
  { an: 'pizza', n: 'Pizza’s mit 0 Kalorien', nurDeutsch: true, s: 'Da muss es sich um einen Fehler handeln', bg: '#fff3d6', fg: '#a81c26', schrift: 'rund', q: '55LaX28PTu4?t=2182' },
  // ein paar Minuten vom Times Square: „Fresh Pizza, 99 Cent. Das muss seriös sein!“
  { an: 'pizza', n: 'Frische Pizza, 99 Cent', s: 'Das muss seriös sein', bg: '#b81820', fg: '#ffe25a', schrift: 'fett', ort: 'New York City', q: 'kXc8jkQ2MP0?t=180' },
  // „Nur Monster mögen Ananas auf Pizza. Kontroverses Thema, aber es muss angesprochen werden.“
  { an: 'pizza', n: 'Pizzeria Ananas', s: 'Nur Monster mögen Ananas auf Pizza', bg: '#ffd23f', fg: '#2f5a1c', schrift: 'rund', ort: 'Freiburg im Breisgau', q: 'WXz9liC7OtA?t=623' },
];

/** Filmplakate in den beiden Schaukästen der Kinos (schilder.js): n Titel, s Zeile dazu, bild Piktogramm, art wie PLAKATE. */
export const FILME = [
  // „‚Adam rennt‘ ist ein schöner Filmtitel, wäre ein schöner deutscher Film aus den 90ern.“
  { n: 'Adam rennt', s: 'Ein schöner deutscher Film aus den 90ern', bg: '#c93a1c', fg: '#fff3d6', bild: 'laeufer', q: 'th6np8QXaNY?t=3088' },
  // Es ist stockdunkel, der Stream läuft weiter: „die Dunkelheit in Full HD. Einfach, weil wir es können.“
  { n: 'Dunkelheit in Full HD', s: 'Einfach, weil wir es können', bg: '#0b0c10', fg: '#c9d1da', art: 'dunkel', q: 'GxoBgkmQ68M?t=11489' },
  // „Der Film heißt ‚Die Spenden-Eskalation‘“, nächste Woche soll er laufen
  { n: 'Die Spenden-Eskalation', s: 'Nächste Woche', bg: '#2a1a4a', fg: '#ffd23f', bild: 'muenzen', q: 'M79r0QA5ZJU?t=13182' },
  // frei erzählt vor den Kinoplakaten: „Mein Lieblingsfilm: ‚Familientag‘ … was so gefaltete Geldscheine alles anrichten
  // können“
  { n: 'Familientag', s: 'Was gefaltete Geldscheine alles anrichten können', bg: '#1f4a34', fg: '#f4f0d8', bild: 'schein', q: 'jxYlIGuXPlo?t=7117' },
  // seine Filmkritik-Parodie: Der Film „ist mit fünf Sekunden deutlich kürzer als ein Großteil anderer Produktionen aus
  // Hollywood“
  { n: 'Fünf Sekunden', s: 'Deutlich kürzer als andere Produktionen aus Hollywood', bg: '#f4ead2', fg: '#8a1f2a', bild: 'uhr', q: 'XdybZHQ0kTs?t=58' },
  // so hieß der erste Stream, in dem die Zuschauer das Ziel im Navi bestimmten (30.01.2021), das Vorbild dieses Spiels
  { n: 'Ihr steuert mein Navi!', s: 'Das Experiment', bg: '#123a5e', fg: '#fdfbf5', bild: 'navi', q: 'wiki:30.01.2021_Ihr_steuert_mein_Navi!_Das_Experiment' },
  // Gespräch mit einem Mann vom Kino: „Die besten Trailer sind die, die nichts vom Film verraten.“
  { n: 'Der beste Trailer', s: 'Verrät nichts vom Film', bg: '#3a3f47', fg: '#ffe9a8', bild: 'klappe', q: 'rtDAI7r3cHI?t=410' },
];

/**
 * Plakate an Haltestellen und Litfaßsäulen (schilder.js): n Überschrift, s Zeile darunter, bild Piktogramm, art
 * Aufmachung (schilder.js PLAKAT_ARTEN; ohne: „bild“), ort wie bei LAEDEN.
 */
export const PLAKATE = [
  // Schild am Stand: „Sorry, keine Dumplings mehr.“ – „Hi, ich bin über 200 Kilometer gefahren, um die Dumplings hier zu essen.“
  { n: 'Sorry, keine Dumplings mehr', s: 'Ich bin über 200 Kilometer gefahren', bg: '#ffe9c4', fg: '#a8321c', bild: 'dumpling', ort: 'Berlin', q: 'rJJsTw6PGz8?t=529' },
  // „Hier steht nur ‚Achtung‘. Ich frage mich: Warum warnt es hier?“
  { n: 'Achtung!', s: 'Ich frage mich: Warum warnt es hier?', bg: '#ffd23f', fg: '#2b2e34', bild: 'warnung', ort: 'Hamburg', q: 'AMnB8bdbpdM?t=2986' },
  // Warnschild vor einem Lokal in Chicago: „Nicht empfohlen für die, die nicht einen Witz verstehen können … und das wird
  // einfach immer, immer kleiner. Die haben einfach keinen Platz mehr gehabt.“
  { n: 'Warnung!', s: 'Nicht empfohlen|für alle, die|keinen Witz|verstehen. Das|wird immer, immer|kleiner, die haben|einfach keinen Platz|mehr gehabt', bg: '#fdfbf5', fg: '#c01c26', art: 'kleiner', ort: 'Chicago', q: 'MZrSvK8ITH8?t=7' },
  // Schild am Weg, die Kamera läuft: „Dieser Bereich wird videoüberwacht. Und zwar von uns!“
  { n: 'Dieser Bereich wird videoüberwacht', s: 'Und zwar von uns', bg: '#1f5fae', fg: '#fdfbf5', bild: 'kamera', ort: 'Koblenz', q: 'SrPchdojOIc?t=700' },
  // Idee für die große Bildwand über der S-Bahn: „ein großes Schild: Der Zug fährt gerade leider nicht“
  { n: 'Der Zug fährt gerade leider nicht', bg: '#23406e', fg: '#fdfbf5', bild: 'zug', q: 'FgghJ5G11IA?t=817' },
  // Bild eines Zuschauers, über das Adam sich sehr freute: „Mit dem Zug direkt ins Glück, jeden Donnerstag ab 18 Uhr“
  { n: 'Mit dem Zug direkt ins Glück', s: 'Jeden Donnerstag ab 18 Uhr', bg: '#e8f4ea', fg: '#1f6b45', bild: 'zug', ort: 'Augsburg', q: 'EX5z_mABKS4?t=7453' },
  // Auf einem Festival zeigt ihm der Chat schon das Plakat für sein eigenes: „Skyline for All, bald in deiner Nähe,
  // irgendwo in Deutschland. Geringer Eintritt, viele saubere Toiletten.“
  { n: 'Skyline for All', s: 'Irgendwo in Deutschland. Viele saubere Toiletten', bg: '#ff9e54', fg: '#3a1a4a', bild: 'klo', q: 'oRo9NaOM4OU?t=397' },
  // Hinweis an einer Plakatwand: „… berechnen wir für jedes hier unberechtigt angebrachte Plakat eine Bearbeitungsgebühr von
  // 100 Euro zuzüglich gesetzlicher Mehrwertsteuer.“ – „Ach so, also 119 Euro.“
  { n: 'Unberechtigt plakatiert: 100 Euro', s: 'Zuzüglich Mehrwertsteuer, also 119 Euro', bg: '#fff3d6', fg: '#8a2a12', art: 'text', ort: 'Augsburg', q: 'EX5z_mABKS4?t=12026' },
  // „Habt ihr schon mal zwei QR-Codes auf dem Haufen gehabt?“ Der Chat: „Der QR-Code ist anscheinend defekt.“
  { n: 'Zwei QR-Codes auf einem Haufen', s: 'Anscheinend defekt', bg: '#fdfbf5', fg: '#22252b', art: 'qr', ort: 'Braunschweig', q: 'puFlEtgZFv4?t=1780 puFlEtgZFv4?t=1890' },
  // Da hängt ein Telefon mit Wählscheibe: „Da steht: Nicht abheben. Und ich bin die ganze Zeit gereizt. Abheben, abheben!“
  { n: 'Nicht abheben!', s: 'Und ich bin die ganze Zeit gereizt', bg: '#f7dfe2', fg: '#a01c2a', bild: 'telefon', ort: 'Köln', q: 'ZZD8PeUuVGM?t=461' },
  // Er will seine Fundstücke beschriften: „Ihr könnt Werbefläche kaufen, pro Quadratzentimeter. … ist das nur 10 Cent.“
  { n: 'Werbefläche', s: 'Pro Quadratzentimeter nur 10 Cent', bg: '#fdfbf5', fg: '#5a626c', art: 'leer', ort: 'Darmstadt', q: 'Sjnbu_zuts4?t=6905' },
  // Vor einer Galerie spielt er nach, wie sie zu ihrem Namen kam: „Sie hat nur ein einziges Bild. Ach komm, Schatz, wir
  // nennen sie Oink. Ja, und als Logo machen wir so ein Schweinchen mit einem knuffigen Rüssel.“
  { n: 'Galerie Oink', s: 'Sie hat nur ein einziges Bild', bg: '#f4f0e6', fg: '#8a2a48', bild: 'schweinebild', ort: 'Kapstadt', q: 'UpscqyLN138?t=9990' },
  // Aushang „ab 60“: „Ich wollte schon so lange Bingo spielen, aber leider bin ich nicht ab 60.“
  { n: 'Bingo', s: 'Leider bin ich nicht ab 60', bg: '#d8ecf5', fg: '#1d4f8a', bild: 'bingo', ort: 'Wilhelmshaven', q: 'myxxHMXZPEg?t=818' },
  // „In den ersten drei Streamstunden habe ich behauptet, es wäre ein Festival ohne Bands. Die Aussage ist nicht richtig. Es
  // gibt eine Band.“
  { n: 'Festival ohne Bands', s: 'Gegendarstellung: Es gibt eine Band', bg: '#2a1f3d', fg: '#ffd98a', bild: 'gitarre', q: 'ioMFRR0NN_8?t=1920' },
  // Beim Entenrennen für den guten Zweck hilft ein Taucher nach: „So eine Form der Schiebung habe ich auch selten gesehen.“
  { n: 'Entenrennen', s: 'So eine Form der Schiebung habe ich selten gesehen', bg: '#bfe6f2', fg: '#174a6b', bild: 'ente', ort: 'Wiesbaden', q: '3B4N3bsBl7s?t=437' },
  // so beginnt die Folge „Viele kleine Brunnen in Karlsruhe“: „Willkommen bei BrunnenTV, die schönsten Brunnen Europas!“
  { n: 'BrunnenTV', s: 'Die schönsten Brunnen Europas', bg: '#dff1f7', fg: '#14567a', bild: 'brunnen', ort: 'Karlsruhe', q: 'iD1mE_y9x_4?t=0' },
  // Schild auf Sylt: „‚Aufgrund des Sandmangels ist dieser Strandabschnitt unbewacht.‘ Guckt doch, wie wenig Sand da ist!“
  { n: 'Dieser Strandabschnitt ist unbewacht', s: 'Aufgrund des Sandmangels', bg: '#fff0c0', fg: '#1c5f8a', bild: 'schirm', ort: 'Sylt', q: '8NhQ1MFGqrM?t=497' },
  // Tafel auf dem Königsplatz: „1997 gereinigt von der Stadtreinigung. Cool.“
  { n: '1997 gereinigt', s: 'Von der Stadtreinigung', bg: '#ffb84a', fg: '#4a2a0c', bild: 'besen', ort: 'Augsburg', q: 'EX5z_mABKS4?t=10501' },
  // Spruch an einem Lokal in der Nacht: „Da steht: We never close. Na ja, das wage ich auch zu bezweifeln.“
  { n: 'We never close', s: 'Das wage ich auch zu bezweifeln', bg: '#1b2430', fg: '#ff9a7a', bild: 'tuer', ort: 'Erfurt', q: 'nDh92KoOLdU?t=9986' },
  // Schild an der Camera obscura, „was die Camera obscura alles nicht ist“: Aufzug zur Oberstadt, Kassenhäuschen, Kamin,
  // Grillhütte, Sauna … Adam bastelte daraufhin ein Gegenschild.
  { n: 'Was das hier alles nicht ist', s: 'Aufzug|Kamin|Grillhütte|Sauna|Toilette', bg: '#fdfbf5', fg: '#2b2e34', art: 'liste', ort: 'Marburg', q: 'FrbtZZxtuB4?t=652' },
];

/**
 * Steht ein Schild an diesem Ort (places[]) auf Deutsch da? Der Eigentümer, 28.12.2026: „Ich würde deutsch nur in Österreich,
 * Deutschland, Südtirol, Liechtenstein und der Schweiz wählen.“ und „Im Zweifel lieber englisch“. Aus Südtirol ist noch kein Ort auf der
 * Karte: Käme eine seiner acht Städte dazu, wäre sie hier schon richtig. Überall sonst steht es in der Landessprache da
 * (aufschriften/sprachen.js, #589).
 */
export const aufDeutsch = (place) => DEUTSCHSPRACHIG.has(place.cc) || (place.cc === 'IT' && SUEDTIROL.has(place.key));
const DEUTSCHSPRACHIG = new Set(['DE', 'AT', 'CH', 'LI']);
const SUEDTIROL = new Set(['Bozen', 'Brixen', 'Bruneck', 'Glurns', 'Klausen', 'Leifers', 'Meran', 'Sterzing']);

/**
 * Schilder der Fans am Ziel und auf den Plätzen (world/kit/people.js SIGNS): t Text, „|“ trennt die Zeilen.
 */
export const FANSCHILDER = [
  // Kölner Karneval, geworfen wird Popcorn: „Nächstes Mal bauen wir so große Schilder, wo draufsteht: Bitte kein Popcorn
  // mehr.“
  { t: 'Bitte kein|Popcorn mehr!', bg: '#fff3d6', fg: '#a82a1a', q: 'pCal9GzbbYg?t=117' },
  // vor dem Stadion: „1. Liga, SkylineTV! Das müsst ihr wissen.“ (Wunsch des Eigentümers, 28.12.2026:
  // „1st League“, wo Englisch auf den Schildern steht: aufschriften/texte.js)
  { t: '1. Liga,|SkylineTV!', bg: '#1f5fae', fg: '#fdfbf5', q: 'AtOnP6baL8c?t=435' },
  // Mann in Ingolstadt: „Meine Stadt, Ingolstadt, bringt mich ins Fernsehen.“
  { t: 'Meine Stadt bringt|mich ins Fernsehen', bg: '#fdfbf5', fg: '#2f5f43', q: 'iFPh4Q1aXaY?t=1722' },
  // im eigenen Bällebad im Einkaufszentrum: „Tanzen mit Adam? Wer hat das denn geschrieben?“
  { t: 'Tanzen|mit Adam', bg: '#f7bfd3', fg: '#5a1f45', q: '0V_p1Y-0-hQ?t=1183' },
  // Im Stream zum 1.000. Abonnenten malt Adam selbst ein Pappschild: „So einen hässlichen Stern wie bei komischen
  // Pizza-Flyern … 1000 Abos, und ich mache fälschlicherweise Plural-Semikolon hier, damit die Leute wissen, was das hier für
  // eine Qualität haben soll.“ (Gemeint ist das Deppenapostroph.)
  { t: '1000|Abo’s', bg: '#d9b98c', fg: '#3a2410', stern: '#ffd23f', q: 'Sjnbu_zuts4?t=7840' },
  // so hieß die Talk-Folge vom 19.10.2017, die sich der Chat gewünscht hatte
  { t: 'Endlich|Donnerstag!', bg: '#ffd23f', fg: '#2b2e34', q: 'uBEI3SSfbCA?t=1' },
  // Signierstunde: „Sagst du mir deinen Namen?“ – „Adam.“ – „Adam? Genau, der von Eva?“ – „Ja, genau.“
  { t: 'Adam? Genau,|der von Eva', bg: '#fdfbf5', fg: '#8a2a48', q: 'er_-avMUSic?t=518' },
  // im Stadion rief eine ganze Tribüne seinen Namen: „Oh, die Adamkurve hier, die ging ja voll ab!“
  { t: 'Adamkurve', bg: '#2f7a3a', fg: '#fdfbf5', q: 'lmAkhQf6urA?t=666' },
  // der Satz aus jeder Folge BrunnenTV
  { t: 'Schöner|Brunnen!', bg: '#dff1f7', fg: '#14567a', q: 'iD1mE_y9x_4?t=0' },
  // Spenden für das nächste Ziel: „Vielen lieben Dank für die 5 Euro für Siegen. Siegen ist weiter im Rennen.“
  { t: '5 Euro|für Siegen', bg: '#e6f2d5', fg: '#2a6b34', q: 'XuR-yL3Ily0?t=10182' },
  // „Haben Sie Bananensaft?“ – „Eine Menge!“
  { t: 'Eine Menge|Bananensaft!', bg: '#ffe25a', fg: '#5a3b1c', q: 'xiTq20NvYaM?t=11045' },
  // „Die Leute fragen auch immer, ob es live ist, obwohl da live steht. Auch auf dem Mikro.“
  { t: 'Ist das|live?', bg: '#3a3f47', fg: '#fdfbf5', q: 'XL5q5dJOJY8?t=750' },
];

/** Banner der Fans an den Brücken über die Autobahn (world/scenery.js labelBridge): t Text, „|“ trennt zwei Zeilen. */
export const BANNER = [
  { t: 'Grüße an Mini Adam!', q: 'spiel' },
  { t: 'Linke Spur freischalten: jetzt!', q: 'spiel' },
  { t: 'BrunnenTV Fanclub', q: 'spiel' },
  { t: 'Walte Walte Walte', q: 'spiel' },
  { t: 'Elsa ❤', q: 'spiel' },
  { t: 'Ehrenmenschen-Brücke', q: 'spiel' },
  { t: 'Rechts fahren, Adam!', q: 'spiel' },
  { t: 'Wir streamen in Full HD', q: 'spiel' },
  { t: 'Live-Eskalationen immer woanders', q: 'spiel' },
  { t: 'Ringtennis-Verein grüßt', q: 'spiel' },
  { t: 'Danke für alles ❤', q: 'spiel' },
  { t: 'Bimmel hurra!', q: 'spiel' },
  { t: 'Kanalpunkte-Wette läuft', q: 'spiel' },
  // Abstimmung über das nächste Ziel, Siegen lag wieder zurück: „Irgendwann wird Siegen siegen.“
  { t: 'Irgendwann wird Siegen siegen', q: 'XuR-yL3Ily0?t=10182' },
  // steht in der Beschreibung des Videos: „Du liebst SkylineTV? Dann liebe ich dich auch!“
  { t: 'Du liebst SkylineTV?|Dann liebe ich dich auch!', q: '1uHHNU0EECM?t=0' },
  // Schild auf Malta: „Kameraüberwachung, aktuell im Einsatz. Das kann ich nur bestätigen, liebes Malta: von 18 bis 22 Uhr.“
  { t: 'Kameraüberwachung|von 18 bis 22 Uhr', q: 'XuR-yL3Ily0?t=4994' },
  // Schild am Tiergehege auf Madeira, frei übersetzt: „Alimente sind an die Tiere zu zahlen.“
  { t: 'Alimente sind an|die Tiere zu zahlen', q: 'aW3LTbZewEs?t=607' },
  // „Ich wusste, dass das eskaliert! Ich wollte nie, dass es eskaliert.“
  { t: 'Ich wollte nie, dass es eskaliert', q: 'LGfQ7_gUVdw?t=11616' },
  // schwedisches Schild „30 km/tim“ (tim heißt Stunde): „Wenn ihr zwei Tims im Auto habt, könnt ihr 60 fahren.“
  { t: 'Maximal 30 km pro Tim', q: 'XRwjv__9TuI?t=417' },
  // „BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung.“
  { t: 'BrunnenTV:|authentische Berichterstattung', q: 'd4tPwPF9q9k?t=660' },
  // auf dem Hafengeburtstag: „Die Segler, das sind die Rennradfahrer des Meeres.“
  { t: 'Die Segler sind die|Rennradfahrer des Meeres', q: 'rLplHgzMCDk?t=535' },
  // „Sei dabei, solange die Server … noch frei sind.“
  { t: 'Sei dabei, solange|die Server noch frei sind', q: 'iPUmC-Zl2oE?t=242' },
  // Frage auf der Straße, für welchen Sender er filmt: „Von wem sind Sie?“ – „Ich bin von mir selbst.“
  { t: 'Von wem sind Sie?|Ich bin von mir selbst', q: 'R2Rw4PjGuB8?t=29' },
  // vor dem Stadion ins Mikrofon: „Wisst ihr jetzt endlich Bescheid?“
  { t: 'Wisst ihr jetzt endlich Bescheid?', q: 'AtOnP6baL8c?t=435' },
  // Fahrt durch Wien, die Uhr läuft: „Der Fahrer hätte schon längst über die Brücke fahren sollen. Bedauerlicherweise zahlt
  // Adam pro Kilometer.“
  { t: 'Der Fahrer hätte schon längst|über die Brücke fahren sollen', q: '-h7CoEofYqk?t=943' },
  // Silvester in Köln: „Das ist diese wunderschöne, legendäre Brücke, auf der ich immer im Zug stehe“
  { t: 'Diese wunderschöne,|legendäre Brücke', q: 'ow8tRU17ptg?t=537' },
  // im Linksverkehr auf Malta vor dem Kreisverkehr: „Ja, ich überlege noch. Nicht hupen, ich überlege noch!“
  { t: 'Nicht hupen,|ich überlege noch!', q: 'XuR-yL3Ily0?t=6096' },
  // nach einer Runde an der Rennspiel-Konsole: „Bei uns in Deutschland liegen leider nicht so viele Pilze auf der Fahrbahn.“
  { t: 'Leider liegen hier nicht so|viele Pilze auf der Fahrbahn', q: 'jrDdSK-KP8A?t=782' },
  // wer ist zuständig, Stadt oder Autobahn? „Nee, das ist offiziell noch Autobahngebiet.“
  { t: 'Das ist offiziell|noch Autobahngebiet', q: '5WrMvEulhHk?t=24' },
  // an einer Brücke, die 1967 Weltrekord hielt: „Mit 100 Spontaningenieuren kreuze ich hier auf, und wir spannen die Brücke zu
  // einem neuen Rekord auf.“
  { t: 'Wir spannen die Brücke|zu einem neuen Rekord auf', q: '3B4N3bsBl7s?t=662' },
  // am Polizeisimulator auf der Messe: „Den würde ich schon mal stoppen. Er hat noch nicht mal geblinkt!“
  { t: 'Er hat noch nicht mal geblinkt!', q: 'XL5q5dJOJY8?t=1328' },
  // Wunsch aus dem Chat, daraus wurde das Hup-Spiel an der Donau
  { t: 'Wink mal den Autofahrern!', q: 'iFPh4Q1aXaY?t=4466 bdOKRYb-va4?t=551' },
  // im Unwetter: „Zum Glück habe ich Navi, da weiß ich, wie der Fahrtverlauf ist.“
  { t: 'Zum Glück habe ich Navi!', q: 'okAdoKcjzRI?t=459' },
  // über Leute, die auf der Autobahn gaffen und filmen: „Einfach geradeaus gucken … geiler Mensch sein.“
  { t: 'Einfach geradeaus gucken,|geiler Mensch sein', q: '1uHHNU0EECM?t=1637' },
  // Beim Winken zur Fankurve: „Hallo, sehen Sie? Ich bin berühmt!“
  { t: 'Hallo, sehen Sie?|Ich bin berühmt!', q: 'lmAkhQf6urA?t=624' },
  // so wirbt er am Ende eines kurzen Videos für den Stream: „Jackpot-Spiele, Sightseeing und Eskalation, jeden Donnerstag
  // live“
  { t: 'Jackpot-Spiele, Sightseeing|und Eskalation', q: 'woN87naqlSU?t=80' },
  // Der Chat will, dass Adam auf der Brücke jemanden anspricht: „Ihr habt den Lautsprecher. Ihr seid lauter als ich.“
  { t: 'Ihr habt den Lautsprecher,|ihr seid lauter als ich', q: 'RaxZ46YXOaU?t=12342' },
  // auf der Brücke zwischen Mainz und Wiesbaden: „Hört ihr die Autos? Neue Mikrofontechnik.“
  { t: 'Hört ihr die Autos?|Neue Mikrofontechnik', q: 'RaxZ46YXOaU?t=11995' },
  // So nannte sich jemand beim Spenden, damit Adam es vorliest: „Was ist schlimmer als verlieren?“ hat gespendet, für Siegen.
  { t: 'Was ist schlimmer als|verlieren? Siegen', q: '15dMc9rcCLo?t=11160 6d8w-vcrk18?t=433' },
  // Wette mit einem Passanten, wer den Hula-Hoop-Reifen länger oben hält. Aus Adams Mund klang es nach hupen: „20 Euro, wenn du
  // länger hupst als ich!“
  { t: '20 Euro, wenn du|länger hupst als ich', q: 'LGfQ7_gUVdw?t=6890' },
];
