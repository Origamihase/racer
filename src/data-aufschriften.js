// Aufschriften auf Fahrzeugen, Läden, Plakaten und Bannern aus dem SkylineTV-Wissensarchiv.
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
 * 22.12.2026). Die ersten zwölf in dieser Reihenfolge lassen (tools/fernverkehr-test.mjs und autobau-test.mjs nehmen die
 * erste).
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
  { n: 'Der allerletzte Weihnachtsbaum', s: 'Wir wussten ja nicht, dass hier zwei stehen', bg: '#e7f3e6', fg: '#1f6b35', bild: 'tanne', art: 'zwei', q: '5UPO34y5bkY?t=56' },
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
];

/** Heckportale der Sattelzüge, unabhängig von der Firma (wer dahinter hängt, liest genau das). */
export const HECKZEILEN = [
  { t: 'Abstand halten!', q: 'spiel' },
  { t: 'Wie fahre ich? 0800-BRUNNEN', q: 'spiel' },
  { t: 'Ladung: 33.333 Kürbisse', q: 'spiel' },
  { t: 'Rechts fahren ist Ehrensache', q: 'spiel' },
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
  // über ein Trinkgeld von 200 Euro: „Wenn die Leute lachen, ist das die größte Form des Trinkgeldes.“
  { t: 'Wenn die Leute lachen, ist das die größte Form des Trinkgeldes', q: 'gfpDB6KsCCs?t=197' },
  // Adams Frage, wenn ihm bei Fremden nichts anderes einfällt (über sechs Jahre in neun Videos)
  { t: 'Magst du gerne Äpfel?', q: 'NCXEO4sbsfk?t=285 00_TUR7pJ64?t=354' },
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
 * ('GF') oder dieser Lackfarbe ('blau').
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
  { t: 'Vorne links|sitzt der Fahrer', q: 'Z-eX-SwT8Is?t=277' },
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
  { t: 'GF wie|Geschäftsführer', nur: 'GF', q: 'XsAC2aZgJEk?t=2648' },
  // „ins Taxi gesetzt und sagen: Folgen Sie dem blauen Wagen! Und wir warten, bis ein blauer Wagen vorbeikommt.“
  { t: 'Folgen Sie dem|blauen Wagen!', nur: 'blau', q: 'GRBA3CXbrhk?t=12263' },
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
];
