// Memes aus dem Wiki-Export, aus Zeitung, Radio und TV und aus dem Podcast „Henke's Corner #72“ (21.02.2025), die der
// Besitzer am 27.11.2026 freigegeben hat („Versuch alles zu verwenden“). Gespielt werden sie in src/game/memes.js (mit
// eigenem Zufall, wie die Running Gags in gags.js); was zu einer bestehenden Stelle gehört (Durchsagen, Abspann,
// Steckbriefe, Navi-Hinweise), steht dort. Echte Menschen nur mit dem Namen, den der Insider ihnen gibt (Walte,
// König Knolli, Rollstuhl-Holger) – nie mit dem echten. Die Berichte über Adams Tod sind nie Stoff für einen Gag.
//
// Stichworte am Anfang einer Zeile wie in CHAT.meme (game/parts/ereignisse.js FACTS): Die Zeile kommt nur, wenn jedes
// gerade gilt. Für Orte gilt ein Stichwort, wenn der Ort das Navi-Ziel ist oder der Wagen gerade durch ihn fährt. „Hier“
// darf so eine Zeile darum nicht sagen: Der Wagen kann noch eine Viertelstunde entfernt sein. (Code-Audit 11 R70-A14,
// 23.12.2026: „Hier saß Adam früher im Studiopublikum“ stand auf der ganzen Fahrt nach Köln im Chat)

/**
 * Was der Chat ab und zu schreibt (Memes.updateChat). Jede Zeile kommt je Stream höchstens einmal.
 * Ohne Stichwort: kleine Insider (Wüstenrot 2017 drei Kinder und zwei Atomkraftwerke, der sprechende Kaktus vom
 * Flohmarkt 2022, Reutlingen, der Hase mit Sitzplatz in Nizza, Kopfhörer im Gully in San Francisco, Krabbencocktail-
 * Chips aus London, die Laternen-Superkraft, Walte als Sparfuchs, Elsa im Schaufenster-Fernseher, die Biografie aus
 * dem Podcast, die Fleetball-WM aus Buxtehude 2017).
 */
export const MEME_CHAT = [
  'Adam hat angeblich drei Kinder und zwei Atomkraftwerke. Wie geht es denen? ☢️',
  'Der sprechende Kaktus vom Flohmarkt sollte „Mach mich billiger“ sagen. Wollte er nicht 🌵',
  'Falls jemand fragt: Wir kommen aus Reutlingen. Hat Adam am Automaten auch behauptet 😄',
  'Im Zug nach Nizza hatte ein Hase einen eigenen Sitzplatz. Ist hier noch einer frei? 🐇',
  'Kopfhörer festhalten! In San Francisco ist Adam einer in den Gully gefallen 🎧',
  'In London gibt es Chips mit Krabbencocktail-Geschmack. Mini Adam, probierst du? 🦀',
  '[ort spaet dunkel] Eine Handbewegung, und die Laterne geht aus. Das ist eine Superkraft! 🏮',
  'Walte hat bestimmt wieder das bessere Hotelzimmer, und billiger war es auch. Sparfuchs 🦊',
  'Wisst ihr noch, 2022? Adam filmt einen Fernseher, darin sein Stream. Elsa-Inception 🐟📺',
  'Adams Biografie soll »13 SIM-Karten waren nicht genug« heißen. Ich kauf sie sofort 📖',
  'Fleetball-WM, mit zwei Frisbees und einem Ball. Gab es die wirklich? 🏸',
  'Wäre Adam Kanzler, gäbe es überall Vier K. Und was käme als Zweites? 😄',
  // König Knolli raidet gerade (Instagram 20.05.2026)
  '[knolli] Proben wir heute wieder den Tigerangriff? 🐯',
  '[knolli] König Knolli, Tigerangriff auf drei! 🐯👑',
  // Scarbex raidet gerade: Er fuhr mit Adam sechs Tage auf dem Laufbandrad von Amsterdam nach Hamburg (April 2025) und
  // acht auf dem Liegerad nach Barcelona (Mai 2026, Wiki). Am ersten Tag der Liegeradtour verkeilten sich nach „30 Meter“
  // zwei Räder (Twitch-Clip 03.05.2026). Auf der Gamescom 2025 wollte ihn ein Fan treffen, Adam rief ihn „bitte ganz
  // schnell“ in die Halle, „Ja, das war nur ein Spaß“ (https://youtu.be/pT_nBZpnquU?t=1243). Und den Salat auf der Tour
  // fand er nur der Croutons wegen gut, die Adam nie verstanden hat (https://youtu.be/oYrL-wvrlKM)
  '[scarbex] Vierzehn Tage Radtour mit Adam hat Scarbex schon hinter sich. Heute darf er zuschauen 😄',
  '[scarbex] Bitte Abstand halten! Auf der Liegeradtour war nach 30 Metern alles verkeilt 😂',
  '[scarbex] Auf der Gamescom sollte Scarbex „ganz schnell“ kommen. War nur ein Spaß. Heute ist er da 😂',
  '[scarbex] Croutons für Scarbex, Salat für Adam. So klappt jede Tour 🥗',
  // Hamburg: Rollstuhl-Holger aus den Sprachdurchsagen (am 29.03.2018 vergessen, er wartet noch immer) und das
  // Rollstuhlexperiment vom 27.08.2020 (der Besitzer: „So konnten wir einen Perspektivwechsel sehen“) – der Witz ist
  // das Warten, nie der Rollstuhl
  '[hamburg] Hat eigentlich schon jemand Rollstuhl-Holger abgeholt? Der wartet seit 2018 🙈',
  '[hamburg] Kurz anhalten? Rollstuhl-Holger wartet bestimmt noch auf uns 🚏',
  '[hamburg] Weißt du noch, das Rollstuhlexperiment 2020? Ein ganzer Stream Perspektivwechsel ❤',
  // Trier: Schlössertour 23.01.2021 und Moseltour 13.02.2021, beide Male nicht erreicht
  '[trier] Trier im Navi? Das hat noch nie geklappt 😂',
  '[trier] Schlössertour, Moseltour … jetzt der dritte Versuch nach Trier 🍷',
  '[trier] Ich glaube erst an Trier, wenn die Porta Nigra im Bild ist',
  // Fulda: Platzverweis vom Weihnachtsmarkt am 09.12.2021, eine Woche später Glühwein zur Versöhnung (Fuldaer Nachrichten)
  '[fulda advent] Achtung, Ordnungsamt Fulda! Diesmal bitte nicht vom Weihnachtsmarkt fliegen 🎄',
  '[fulda] Bauchbinde bereithalten: »Gleich geht es weiter« 😂',
  '[fulda] Fulda hat sich ja mit Glühwein entschuldigt ☕❤',
  // Bonn 11.05.2017: der KiBa, der nie ausgegeben wurde
  '[bonn] Adam sollte 2017 in Bonn einem Herrn einen KiBa ausgeben. Der wartet noch heute 🍹',
  '[bonn] Ein KiBa für Bonn, seit 2017 überfällig. Kirsche, Banane, Mahnung 🍒🍌',
  // Dortmund: scharfe Currywurst, danach die Pappe ablecken, der Eimer Wasser (Dresden 2017, Berlin)
  '[dortmund] Nach der scharfen Wurst die Pappe ablecken! Der Eimer Wasser steht bereit 🌶️🪣',
  // SkylineTV-LIVE-Stadt (Adams erträumte Modellbahnstadt, Hamburg 29.03.2018 im Miniatur Wunderland, 4:38:55: „ganz
  // vielen Brunnen, Papphaufen, Straßen, die sind dann benannt nach den einzelnen Zuschauern … ungefähr 600 verschiedene
  // Straßen und dann muss halt jedes Jahr angebaut werden“). Im selben Stream ruft der Chat „Brunnen, Papphaufen“
  // (0:42:28), gestohlene Figuren heißen dort „entführt“ (Adam, 4:49:32: „Ich mag das Vokabular“); „Komm her, du Haufen,
  // ich liebe Haufen!“ ruft Adam in Konstanz am 18.05.2017 (Highlights 26:22)
  '[modellstadt] Brunnen, Papphaufen! ⛲📦',
  '[modellstadt] Komm her, du Haufen, ich liebe Haufen! 📦',
  '[modellstadt] Ungefähr 600 Straßen, und jedes Jahr wird angebaut 🏗️',
  '[modellstadt] Gibt es da auch eine Straße mit meinem Namen? 🪧',
  '[modellstadt] In der SkylineTV-LIVE-Stadt wird keine Figur gestohlen. Die wird entführt 😄',
  // Köln: mit dem Zug ins Studiopublikum von TV Total (Podcast)
  '[koeln] In Köln saß Adam früher im Studiopublikum von TV Total 📺',
  '[koeln] Mit dem Zug zur Studioaufzeichnung, das waren Zeiten 🚆',
  // Konstanz 18.05.2017: Ein Reporter des Südkuriers gab dem Sprachstudio seinen Namen
  '[konstanz] In Konstanz hat das Sprachstudio seinen Namen bekommen 🎧',
  // Lübeck/Travemünde: Goldschmied wäre sein Handwerk geworden (Podcast)
  '[luebeck] Lübeck! In Travemünde hätte Adam Goldschmied werden können 💍',
  // Gifhorn: der Hausmeister, der „alle Frequenzen löschen“ ließ (Podcast: der Ursprung des Gifhorn-Memes)
  '[gifhorn] Sie löschen jetzt alle Frequenzen! 📡',
  '[gifhorn] Wo ist der Hausmeister? Alle Frequenzen löschen! 😂',
  // Polnisch statt Französisch in der Schule (Podcast)
  '[polen] Dzień dobry! Endlich wird das Schulpolnisch gebraucht 🇵🇱',
  '[frankreich] Französisch hatte er in der Schule abgewählt. Wird spannend 😅',
  // BrunnenTV: Klinkenputzen von klein auf (Podcast, Predigtdienst von Tür zu Tür)
  '[tv] An fremden Türen klingeln konnte er schon als Kind. BrunnenTV ist nur die Fortsetzung 🚪⛲',
  '[tv] Klinkenputzen für den Brunnen. Profi am Werk 😄',
  // im Ort: die Ein-Guide-Regel und die „Strafe“ Schuh zubinden (Siegen 08.11.2018)
  '[ort] Nur ein Guide pro Ort! Wer trotzdem mitläuft, dem bindet Adam den Schuh zu 👟😂',
  // die Bürstenfrau (Grüne Woche 2026 und Haus-Garten-Freizeit Leipzig, 07.02.2026: ihre Bürstenliste in einem Atemzug,
  // Adams Frage, ob er der Erste sei, der sie bis zum Ende gehört hat, die Bürstenbürste); ohne Namen, immer freundlich
  'Hausbürsten, Gartenbürsten, Freizeitbürsten, Messebürsten … BÜRSTEN~ 🧹',
  'Bin ich der Erste, der sich die Bürstenliste bis zum Ende angehört hat? 😂',
  'Mit der Bürstenbürste kann man alle Bürsten bürsten. Logisch 🧹',
  'Einen bürstigen Tag euch allen! Auf Wieder-Bürsten 🧹',
  '[leipzig] Leipzig! Ist die Bürstenfrau wieder auf der Messe? 🧹❤',
  '[leipzig] Auf der Messe in Leipzig gab es den eigenen Scambetrugstüten-Stand 🛍️',
  // (die Messe ist im Januar, die Zeile kommt das ganze Jahr: Code-Audit 11 R83-A58, 31.12.2026 – sie rief auch im Juli
  // „Grüne Woche!“. Darum steht hier der Titel des Videos: im9BUIO-bAs)
  '[berlin] Adams Video von der Grünen Woche 2026: „Für JEDES PROBLEM die PASSENDE BÜRSTE?!“ 🧹',
  // … und aus den Twitch-Clips (Grüne Woche 17.01.2026, Clip „Alle Bürsten“; Leipzig 07.02.2026, Clip „Alle Bürsten
  // da!“): Viele hören sich die Liste seit drei Jahren an; Adam wollte beim Wiedersehen mitsprechen, aber „Es ist eine
  // andere Reihenfolge“, und sie: „Es kommt immer mal eine neue Bürste dazu“ (Wellensittich-, Goldfisch-,
  // Elefantenzahnbürsten)
  'Mitsprechen bei der Bürstenliste? Keine Chance, „es ist eine andere Reihenfolge“ 😂🧹',
  'Viele hören sich die Bürstenliste schon seit drei Jahren an. Ich auch 🧹❤',
  'Es kommt immer mal eine neue Bürste dazu. Jetzt auch Elefantenzahnbürsten 🐘🧹',
  // „Erfinder von IRL“: Adams Ruf auf der Zipline (Twitch-Clip 12.10.2023) und auf der Wackelbrücke (31.03.2024), der
  // Pokal für Joko und Klaas (ProSieben-Liveshow, 26.04.2026: „für erfolgreichen und netten Auftritt beim Erfinder von
  // IRL, in Klammern Adam, damit das halt nicht unklar ist, live auf Twitch“). König Knolli bekommt ihn im Abspann (POKAL).
  '„Ich bin der Erfinder von IRL!“ 😂',
  '[knolli] Kriegt König Knolli auch einen Pokal? Für erfolgreichen und netten Auftritt beim Erfinder von IRL 🏆',
  // Navi-Ziel per Gebot, Clip „Zieländerung v. Bulgarien zu Bulgarien.“ (08.11.2025): Adam vor der Durchsage zu einer
  // Adresse in Sofia: „Ich muss nicht tagelang tausende Kilometer fahren, oder? Bitte, bitte, bitte.“
  '[weit] „Ich muss nicht tagelang tausende Kilometer fahren, oder? Bitte, bitte, bitte.“ 😂',
  // Scambetrug (Wiki: Münze rein, nichts raus; Kaugummiwetten 24.03.2022, Mystery-Tüten auf Caggtus und Polaris,
  // „Geniale Erfindung oder Scambetrug?“ in Hannover 2024, Jordanien 2020, New York 2024)
  'Münze rein, nichts raus: So geht ein astreiner Scambetrug 😤',
  'Wer kauft eine Scambetrugstüte? Warenwert garantiert höher! Vielleicht 🛍️',
  'Noch nie so gescammt worden wie in New York 😂🗽',
  '[hannover] Geniale Erfindung oder Scambetrug? 🤔',
  '[hamburg] In Hamburg gab es die Scambetrugstüten, auf der Polaris 🛍️',
  // Fischbrötchen (Innsbruck 2019: drei für 18 €, der Chat triezte ihn mit dem Wucher; Ortsspende Bremen 2019;
  // Laboe 2022: 2,20 €, Stand geschlossen)
  '[ort nichtinnsbruck] Was kostet hier ein Fischbrötchen? Hoffentlich keine 6 € wie in Innsbruck 🐟💸',
  '[innsbruck] Drei Fischbrötchen für 18 €. Ich sag nur: WUCHER 🐟💸',
  '[innsbruck] Innsbruck! Bitte vorher nach dem Fischbrötchen-Preis fragen 😂',
  '[bremen] Die Ortsspende »Überteuertes Fischbrötchen in Bremen« ist noch offen 🐟',
  '[laboe] Fischbrötchen für 2,20 €! … und der Stand hat zu 😭',
  '[hamburg] Fischbrötchen am Hafen? Aber nicht zum Innsbruck-Preis 🐟',
  // Frau Eber (Adams ehemalige Lehrerin; ihr echter Name kommt nie vor, nur dieser Parodiename): in Mdina erzählte
  // er, wie sie das Buch zuklappte, „So ein Unfug muss ich mir nicht mehr geben“ sagte und rausging – in Wahrheit nur
  // für ein Telefonat; „Deswegen benutze ich das Wort immer ganz gerne, das kommt alles von ihr“ (Malta 07.06.2018,
  // https://youtu.be/XuR-yL3Ily0?t=10007). In Hamburg (29.03.2018, https://youtu.be/s-PawEX72hw?t=2778) der Tadel für
  // den Zwischenruf „Schule darf keinen Spaß machen“: „störte den Unterricht durch Zwischenrufe … und verhielt sich
  // unsozial auch während der Pausen“ – „Ich weiß bis heute nicht, was heißt während der Pausen.“ Bei mieser Laune
  // im Chat (mau) zitiert einer sie.
  '[mdina] Mdina! Von da kommt die Geschichte: Buch zu, »So ein Unfug«, raus zum Telefonieren 📕☎️',
  '[mdina] In der stillen Stadt hat Adam über Frau Eber ausgepackt 🤫📕',
  '[hamburg] Aus Hamburg kommt die Tadel-Geschichte: »Schule darf keinen Spaß machen« 📝',
  '[hamburg] Unsozial während der Pausen? Bis heute weiß keiner, was Frau Eber damit meinte 📝',
  '[mau] So ein Unfug muss ich mir nicht mehr geben! *Buch zu* 📕 (frei nach Frau Eber)',
  // ein Übertragungswagen steht am Rand (Memes.uewagen)
  '[uewagen] Da steht ein Ü-Wagen! Hupen, dann sind wir im Fernsehen 📺',
];

/** Frage und Antwort, je Stream einmal: Physalis heißt jedes Mal anders (Bielefeld „Mirabellen“, Potsdam „Äpfel“). */
export const MEME_PAARE = [
  ['[laden] Weiß noch jemand, wie Adam in Bielefeld seine Physalis genannt hat?', 'Mirabellen! 🍑', 'Und in Potsdam dann Äpfel 😂'],
  ['Wer hat eigentlich die meisten Zooms gezählt? 🔍', 'Ich führe seit Augsburg 2017 Liste 📋'],
];

/**
 * Wie alt ist Mini Adam? (Podcast: Als Kind gab es keine Geburtstage, er muss bis heute rechnen; „Ich bin
 * paarunddreißig, muss gleich noch mal rechnen, circa“, Henke's Corner 10:23. Der Besitzer, 30.11.2026: Er sagte oft,
 * er sei „paar und dreißig“.) Einer fragt, ein anderer antwortet mit Adams Satz (Mini Adam schreibt nicht in den
 * Chat, Besitzer 08.12.2026), der Chat spielt mit der Alter-Skala.
 */
export const ALTER_FRAGE = {
  frage: ['Wie alt bist du eigentlich, Mini Adam?', 'Mini Adam, wie alt bist du?', 'Ganz ehrlich: Wie alt bist du?'],
  antwort: ['Paar und dreißig. Circa. Sagt er doch immer 😂', 'Paar und dreißig, er rechnet gleich noch mal 😄', 'Moment, er muss erst rechnen 😂', 'Wie immer: paar und dreißig'],
  echo: ['Alter! 😂', 'Mittelalter? 🏰', 'Er rechnet noch 😂', 'Paar und dreißig, wie immer 😂', 'Ein ganzes Alter, mindestens'],
};

/**
 * Frau Eber, Adams ehemalige Lehrerin (Besitzer, 08.12.2026: „Bau bitte Frau Eber ein. Beschimpfungen dürfen sein
 * (aber lieber clever und nicht zu derb)“). Eine echte Privatperson: im Spiel nur unter diesem Parodienamen, nie ein
 * Bild von ihr. Die Frage stellte der Chat in Malta wirklich, und Adam antwortete „Nja, Frau L. war das Schlimmste.“;
 * im Spiel zitiert ihn ein Zuschauer (Mini Adam schreibt nicht in den Chat)
 * (07.06.2018, 4:10:19, https://youtu.be/XuR-yL3Ily0?t=15019). Was der Chat danach schreibt, hat jedes Mal eine
 * Geschichte von ihm zum Grund: das Buch auf den Tisch geknallt, „So ein Unfug“ und raus zum Telefonat, danach „Jetzt
 * hoffe ich, dass da mehr Qualität drin ist“, „die dumme Nuss“ (alles Malta, 2:46:47–2:49:14); der Tadel für „Schule
 * darf keinen Spaß machen“ und „unsozial auch während der Pausen“ (Hamburg 29.03.2018, 0:45:43); „In den ersten zehn
 * Minuten ist sie zu jedem nett“ (Magdeburg 03.05.2018, https://youtu.be/CcC1Kzms8r4?t=9060). Seine derben Wörter
 * bleiben draußen, Witze mit Krankheiten auch.
 */
export const FRAU_EBER = {
  frage: [
    'Adam, hattest du eine Lehrerin, die so gemein war wie Frau Eber?',
    'Mini Adam, gab es eine Lehrerin, die schlimmer war als Frau Eber?',
    'War irgendeine Lehrerin so schlimm wie Frau Eber?',
  ],
  // (Mini Adam schreibt nicht in den Chat – Besitzer, 08.12.2026 –: ein Zuschauer antwortet mit Adams Satz)
  antwort: ['Hat er doch selbst gesagt: Frau Eber war das Schlimmste 😂', 'O-Ton Adam: »Frau Eber war das Schlimmste.«', 'Frau Eber war das Schlimmste. Hat er in Malta gesagt 📕'],
  echo: [
    'Frau Eber, die dumme Nuss 🥜',
    'Buch zuklappen, »So ein Unfug«, rausgehen – und dann nur telefonieren. Pädagogisch wertvoll ☎️📕',
    'Jetzt hoffe ich, dass da mehr Qualität drin ist. Sagt die, die rausgegangen ist 😤',
    'Tadel zurück: Frau Eber störte den Unterricht durch Rausgehen 📝',
    '»Unsozial während der Pausen« – sagt die, die Bücher auf den Tisch knallt 📕',
    'Schule darf keinen Spaß machen. Frau Eber hat sich voll daran gehalten 😑',
    'In den ersten zehn Minuten ist sie ja zu jedem nett. Danach: Frau Eber 😬',
    'Daher hat er sein Lieblingswort: Unfug 😂',
    'Wenn das Frau Eber sieht, knallt sie wieder ein Buch auf den Tisch 📕',
  ],
};

/**
 * Durchsagen, auf die der Chat mit Adams Antwort von damals reagiert (Feld adam in data.js DURCHSAGEN und
 * data-orte-durchsagen.js ORT_DURCHSAGEN; Mini Adam selbst schreibt nicht in den Chat). Was in „…“ steht, hat Adam auf
 * genau diese Durchsage gesagt; beide Abschriften (YouTube und Whisper) sind verglichen.
 */
export const DURCHSAGE_ANTWORT = {
  // Meister Pünktlich hat Frau Eber getroffen (Magdeburg 03.05.2018, 2:30:53: „Übrigens, ich habe vorhin Frau L.
  // getroffen.“ – „Eine nette Frau.“ – „Nein, nein, … ohne Scheiß. In den ersten zehn Minuten ist sie zu jedem nett. Aber
  // dann …“)
  eber: ['In den ersten zehn Minuten ist sie zu jedem nett. Aber dann … 😬', 'Nett? Die ersten zehn Minuten vielleicht. Aber dann … 😬'],
  // Wien 25.10.2018, auf dem Leihrad (https://youtu.be/-h7CoEofYqk?t=281)
  lava: ['Adam in Wien darauf: „Ja gut, dann fahr ich auf der Straße.“ 🌋', 'Kein Problem: „Ja gut, dann fahr ich auf der Straße.“ 😂'],
  // Mainz 19.04.2018 (https://youtu.be/RaxZ46YXOaU?t=849): Der Lautsprecher sprang gerade wieder an, und Adam rechnete mit
  // einer neuen Aufgabe: „Der Moment, wenn ihr denkt, da kommt jetzt schon wieder irgendwas total Stressiges, und das ist
  // einfach nur ein harmloser Witz.“
  witz: ['Adam in Mainz: „… und das ist einfach nur ein harmloser Witz.“ 😌', 'Keine neue Aufgabe, „einfach nur ein harmloser Witz“ 😅'],
  // ebenda (https://youtu.be/RaxZ46YXOaU?t=1945), damals im Namen der Bahn
  bahnkarte: ['Adam in Mainz: „Ich habe einen persönlichen Kundenbetreuer?“ 😳', 'Adam dazu: „Macht alles überhaupt keinen Sinn.“ 😂'],
  // ebenda (https://youtu.be/RaxZ46YXOaU?t=4165): Goethe, „Frühling übers Jahr“, das ganze Gedicht
  gedicht: ['„War das jetzt pervers oder war das nicht pervers? Ich bin mir nicht ganz sicher.“ 😂', 'Goethe! Und Adam in Mainz: „War das jetzt pervers oder war das nicht pervers?“ 😂'],
  // Greifswald 26.04.2018 (https://youtu.be/3Bz2WAeyeXI?t=255): Adam erklärt, warum seine Box jede Nachricht mit „Achtung“
  // begann
  achtung: ['Das „Achtung“ war nur da, damit die Box nicht die ersten Wörter verschluckt 🤓', 'Adams Erklärung: Die Box verschluckte immer die ersten Wörter. Also lieber „Achtung“ 🤓'],
  // Gifhorn 10.05.2018 (https://youtu.be/hwIbo9D8WAI?t=1297)
  troll: ['Adam in Gifhorn: „Jeder Troll steht am Anfang.“ 😂', '„Jeder Troll steht am Anfang.“ Nur Mut! 😂'],
  // ebenda (https://youtu.be/hwIbo9D8WAI?t=3740)
  apfel: ['Adam in Gifhorn: „Habt ihr irgendwie ein Rad offen heute?“ 😂', '„Was ist denn mit euch los heute?“, fragte Adam 🍎'],
  // ebenda (https://youtu.be/hwIbo9D8WAI?t=10030)
  quatschen: ['Adam in Gifhorn: „Aber andererseits quatschen die Ansagen mir rein.“ 😂', 'Wer hat angefangen? „… quatschen die Ansagen mir rein“, sagt Adam 😅'],
  // Wolfsburg 21.06.2018 (https://youtu.be/6d8w-vcrk18?t=1735)
  nett: ['Adam in Wolfsburg: „Das ist ausnahmsweise eine nette Lautsprecherdurchsage.“ 🥰', '„Wenn ich dich … überzeugt habe, dann bin ich sehr glücklich“, sagte Adam da ❤️'],
  // Gifhorn 10.05.2018 (https://youtu.be/hwIbo9D8WAI?t=12115): Jemand schickte einen ganzen Rennbericht durch den Lautsprecher
  brasilien: ['Adam in Gifhorn: „Kannst du mir noch mal den Kontext wiederholen?“ 🤔', 'Welches Rennen? „Kannst du mir noch mal den Kontext wiederholen?“ 🏁'],
  // Ahlen 06.09.2018 (https://youtu.be/4hRfJtky5UQ?t=657)
  kind: ['Adam in Ahlen: „Die erste unschuldige Kindernachricht!“ 😇', '„Die erste unschuldige Kindernachricht“, hat Adam gestaunt 😇'],
  // Mainz 19.04.2018 (https://youtu.be/RaxZ46YXOaU?t=4935) und (https://youtu.be/RaxZ46YXOaU?t=1799)
  schnabeltier: ['Adam über diese Nachricht: „Ich fand sie auch nicht schlecht.“ 😂', 'Die mit dem Schnabeltier? „Ich fand sie auch nicht schlecht“, sagte Adam 😂'],
  heinz: ['Adam dazu: „Das ist wirklich lustig.“ 😂', 'Der war gut. Adam damals: „Das ist wirklich lustig.“ 😂'],
  // Der Unterhosen-Witz lief in fast jeder Folge: Malta 07.06.2018 (https://youtu.be/XuR-yL3Ily0?t=4899), Potsdam
  // 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=11268), Magdeburg 03.05.2018 (https://youtu.be/CcC1Kzms8r4?t=2496)
  unterhose: [
    'Adam auf Malta: „Ganz herzlichen Dank für doch diesen sehr subtilen Humor.“ 😂',
    'Adam in Potsdam: „Ja, das Projekt lebt von diesem Unterhosenwitz, kann man sagen.“ 🩲',
    'Adam in Magdeburg: „Das ist natürlich ein witziger Witz.“ 😌',
  ],
  // Gifhorn 10.05.2018 (https://youtu.be/hwIbo9D8WAI?t=2282), Mainz 19.04.2018 (https://youtu.be/RaxZ46YXOaU?t=13334)
  dachs: ['Adam in Gifhorn: „Dachs grüßt Efeu, und ich weiß immer noch nicht, was es heißt.“ 🦡', 'Adam in Mainz: „Vielen lieben Dank für diese Sprachnachricht … und Grüße zurück.“ 🦡'],
  // Mainz 19.04.2018 (https://youtu.be/RaxZ46YXOaU?t=4631)
  verlaufen: ['Adam: „Kann ich machen. Aber wenn ich mich da auch verlaufe, was machen wir dann?“ 😂', '„Aber wenn ich mich da auch verlaufe, was machen wir dann?“, fragte Adam in Mainz 🧭'],
  // Malta 07.06.2018 (https://youtu.be/XuR-yL3Ily0?t=7552): „Hältst du endlich deine Zusage ein …?“
  zusage: ['Adam: „Dann ist das ein Missverständnis.“ Er fuhr ja immer hin, wo abgestimmt wurde 😂', '„… immer hingefahren, wo für abgestimmt wird. Und ich dachte, dass du da bist.“ 😂'],
  // Hamburg 29.03.2018 (https://youtu.be/s-PawEX72hw?t=3519)
  suchen: ['Adam in Hamburg: „Ich weiß nicht, ob es so viel Sinn macht, ihn zu suchen.“ 😂', '„Wir gucken gleich mal nach hinten und nach vorne.“ Adam hat ihn trotzdem gesucht 👀'],
  // Potsdam 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=4640)
  saftladen: ['Adam in Potsdam: „Das ist eine schlechte Bewertung auf jeden Fall.“ 😂', 'Saftladen? An der Ladesäule? „Das ist eine schlechte Bewertung auf jeden Fall.“ ⚡'],
  // Hamburg 29.03.2018 (https://youtu.be/s-PawEX72hw?t=818)
  kopf: ['Adam in Hamburg: „Das Angebot nimmt keiner an.“ 😂', 'Fünf Euro für einmal Kopf anfassen? „Das Angebot nimmt keiner an“, sagte Adam 😅'],
  // Gifhorn 10.05.2018 (https://youtu.be/hwIbo9D8WAI?t=5326): „… wie wird das Wetter heute in Gifhorn?“
  wetter: ['Adam 2018: „Das Wetter wird in den nächsten zwölf Stunden immer besser.“ ☀️', 'So klang Adam als Wetterbericht: „Das Hoch zieht in den Osten.“ Dann kam der Versprecher 😂'],
  // Magdeburg 03.05.2018 (https://youtu.be/CcC1Kzms8r4?t=7379)
  rezension: ['Adam in Magdeburg: „Cool, danke schön für diese Produktwerbung.“ 😂', 'Wer den Lautsprecher will: „ab nächste Woche bei mir käuflich erwerben“, sagte Adam 😂'],
  // Potsdam 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=8020)
  botschaft: ['Adam in Potsdam: „Ja, okay. Ich habe die Botschaft verstanden.“ 😅', '„Ich habe die Botschaft verstanden.“ Eskalation bitte, Mini Adam! 🎉'],
  // Ingolstadt 15.03.2018 (https://youtu.be/iFPh4Q1aXaY?t=15189): Das Taxi hatte keine Batterien für die Fernbedienung
  taxi: ['Adam in Ingolstadt: „Ja, der kriegt eigentlich eine recht gute Bewertung.“ ⭐', '„Er hatte halt nur keine Batterien, aber das ist in Ordnung“, sagte Adam übers Taxi 🔋'],
  // Wolfsburg 21.06.2018 (https://youtu.be/6d8w-vcrk18?t=460) und (https://youtu.be/6d8w-vcrk18?t=3741)
  fraeulein: ['Adam in Wolfsburg: „Okay, also hallo, Fräulein Kassandra.“ 😊', '„Ich habe das Fräulein vergessen. Jetzt wird sie mir auch gar nicht mehr antworten.“ 😅'],
  // Potsdam 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=11816): „Ich heiße übrigens nur Ehrenkameramann, weil er mich
  // nicht dafür bezahlt.“
  ehrenkamera: ['Ehrenkameramann = filmt ohne Bezahlung. „Das offizielle Vokabular“, sagte Adam 😂', '„Ja, das ist tatsächlich das offizielle Vokabular bei SkylineTV.“ Ehre statt Euro 🎥'],
  // Magdeburg 03.05.2018 (https://youtu.be/CcC1Kzms8r4?t=12256) und (https://youtu.be/CcC1Kzms8r4?t=12377): „Das heißt hier
  // Tempo, kann man nicht mal in Ruhe essen?“
  tempo: ['Adam in Magdeburg: „Das sehe ich aber auch so, lieber Chat.“ 😂', 'Tempo? „… kann man nicht mal in Ruhe essen?“ – „Nein.“ So lief das schon 2018 🌶️'],
  // Potsdam 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=6131)
  gurgelstrom: ['Adam in Potsdam: „Keiner hat irgendeine Ahnung, was du damit ausdrücken wolltest …“ 😂', 'Gurgelstrom?! „… aber vielen Dank dafür“, sagte Adam. Höflich bleibt er immer 😌'],
  // Ingolstadt 15.03.2018 (https://youtu.be/iFPh4Q1aXaY?t=15320)
  millionen: ['Adam in Ingolstadt: „Ich habe schon so viel da reinbezahlt.“ 💸', 'Acht Millionen? „Ja, nein, nein, bestimmt habe ich das getan“, sagte Adam 2018 😂'],
  // Saarbrücken 31.01.2017 (https://youtu.be/UOBSMzpMcIM?t=11293): Ein Zuschauer ruft an, dessen Ton beim letzten Mal
  // schlecht war. Adam spielt den Testservice, der Anrufer sagt „frische Fische“ auf
  tonprobe: ['Adam nach so einer Tonprobe: „… wir haben es noch verstanden, glaube ich.“ 😂', 'Adam 2017 als Testservice: „Sprich doch jetzt einfach nach dem Piepton eine Nachricht.“ 😂'],
  // Malta 07.06.2018 (https://youtu.be/XuR-yL3Ily0?t=6964)
  rucksack: ['Adam auf Malta: „… ich habe zwei oder drei Rucksäcke links.“ 🎒', 'Linksseitig überladen? „Und die sind alle links, da habt ihr recht“, sagte Adam 🎒'],
  // Gifhorn 10.05.2018 (https://youtu.be/hwIbo9D8WAI?t=12439; dort weiter: „Diese Ausgabe hätten wir nicht anerkannt, so
  // wie du das Eis vernachlässigst.“) und (https://youtu.be/hwIbo9D8WAI?t=3681)
  beleg: ['Adam in Gifhorn, nur ein Wort: „Stimmt.“ 🍦', 'Das Finanzamt gegen ein Eis. Adam gab es zu: „Stimmt.“ 😂'],
  braunschweig: ['Adam in Gifhorn: „Komm gerne, also komm her, ja.“ 🥰', 'Ihn abholen? „Da müsste ich erst mal eine Verkehrsmöglichkeit suchen“, sagte Adam 😂'],
  // Hamburg 29.03.2018 (https://youtu.be/s-PawEX72hw?t=3782), gerade gab er den Karton zurück
  pappboot: ['Adam in Hamburg: „Ja, dann würden wir es verschmutzen.“ 😂', 'Adam erklärte: „Das ist ein Lautsprecher, der redet immer komisch zusammen.“ 😂'],
  // Ingolstadt 15.03.2018 (https://youtu.be/iFPh4Q1aXaY?t=5477)
  pommes: ['Adam in Ingolstadt: „Vielen lieben Dank, das war ein lustiger Scherz.“ 🍟', 'Palim, palim! „Dafür hat jetzt jemand gespendet, dass das durchkommt.“ 😂'],
  // Magdeburg 03.05.2018 (https://youtu.be/CcC1Kzms8r4?t=3858). (Wer von den beiden vor der Kamera das sagte, ist nicht
  // sicher: ohne Adams Namen)
  loewen: ['Antwort 2018: „Schnapp dir einfach einen Löwen und reite auf ihm hierher.“ 🦁', 'Abholen? „Bis wir da sind, ist der Stream rum“, hieß es 2018 in Magdeburg 🦁'],
  // Potsdam 22.03.2018 (https://youtu.be/f1jqNVUH5Co?t=4899)
  sos: ['Adam in Potsdam: „Nein, das stimmt nicht. Das können die Leute schicken.“ 😂', 'Entwarnung von Adam: „Nein, das stimmt nicht.“ Im Lautsprecher sitzt niemand 😅'],
};

/** Pi auf 250 Stellen (Podcast): Bei der Zahlen-Aktion schreibt einer Pi, der Rest zählt die Dreien. */
export const PI = {
  zahl: '3,14159265358979323846',
  echo: ['Pi! Da sind sogar vier Dreien drin 🤓', 'Wer kann weiter als 250 Stellen? 😂', 'Synchron mit dem Kreis 🤝', 'Streber 😄'],
};

/**
 * Das Sitcom-Lachen (Podcast: Adam lacht meist nach innen; seine Idee: Schreibt der Chat LOL, spielt ihm eine KI ein
 * Lachen vom Band ins Ohr). Der Chat lacht in einem Schwall (lol), man hört kurz das Lachen vom Band (audio.js
 * sitcomLaugh), und das Sprachstudio sagt es an (studio; jeden Satz höchstens alle ANSAGE.sperre Sekunden, Studio.fresh).
 */
export const LOL = {
  lol: ['LOL', 'LOL 😂', 'lol', 'LOOOL', 'LOL!!!', '😂😂😂', 'lol 😂'],
  studio: ['Der Chat lacht.', 'Kurze Meldung: Der Chat lacht gerade sehr.', 'Ich lese viele LOL.'],
};

/**
 * Der Zoom-Zähler (Augsburg 04.05.2017 und Hannover 22.06.2017: Seitdem zählt der Chat jeden Zoom). Ein Zoom ist
 * jeder Wechsel der Kamera und jedes Öffnen der Kofferraum-Kamera ({n}: der wievielte im Stream).
 */
export const ZOOM = ['Zoom Nr. {n}! 🔍', 'ZOOM {n} 🔍', 'Zoom Nummer {n}, ich zähle mit 📋', 'Und das war Zoom {n} 🔍'];

/** Das Fleetball-Set im Kofferraum (Buxtehude 15.06.2017, 28 Euro, reiste mit und kam fast nie zum Einsatz). */
export const FLEETBALL = {
  chat: ['Ist das da hinten das Fleetball-Set?! 🏸', 'Das Fleetball-Set für 28 Euro fährt immer noch mit 😂', 'Fleetball-Set gesichtet! Zwei Scheiben, ein Ball, und keiner spielt 😅'],
  streit: ['Die Fleetball-WM gab es wirklich!', 'Fleetball-WM? Nie gehört 🤔', 'Einmal ausgepackt seit 2017 😂', 'Wann wird endlich gespielt? 🏸'],
};

/**
 * Die Glücksradspende (Community-Wiki, Seite „Glücksrad“; Regeln, Ablauf und Belege: game/gluecksrad.js): Wer mindestens
 * die Hälfte des führenden Gebots gibt, lässt ein Rad mit Orten drehen, auf die schon einmal geboten wurde. Wo es stehen
 * bleibt, ist das neue Ziel – die Navi-Durchsage bleibt dieselbe wie bei jedem Gebot. Der Chat zitiert Adam vor einem
 * Glücksrad auf der Gamescom im August 2026 (https://youtu.be/wULHsTAhAIo?t=34): „Ich liebe Glücksräder!“, „Gutes
 * Glücksrad. Jeder Dreh ein Gewinn.“ siegen: nur, wenn Siegen auf dem Rad steht. wer, wahl: die Einblendung am Rand
 * (ui/gluecksrad.js).
 */
export const GLUECKSRAD = {
  james: '🎡 Glücksradspende von {name}: {betrag}! Das Rad wählt aus allen Orten, auf die je geboten wurde.',
  chat: ['GLÜCKSRAD! 🎡', 'Dreh, dreh, dreh! 🎡', 'Jetzt entscheidet das Schicksal 🎡', 'Das Rad hat immer recht', '„Ich liebe Glücksräder!“ 🎡'],
  siegen: 'Bitte nicht Siegen 😂',
  danach: ['Das Rad hat gesprochen 🎡', 'Schicksal! 😂', '„Gutes Glücksrad!“', '„Jeder Dreh ein Gewinn!“ 😂', 'Na dann, auf nach {ort}!'],
  wer: 'Glücksradspende von {name}',
  wahl: 'aus {n} je gebotenen Orten',
};

/** Wo ist Walte? (Laboe 30.01.2022: „Wo ist Walter?“ mit Kamera-Zoom.) Walte versteckt sich am Brunnenplatz. */
export const WALTE = {
  frage: ['Wo ist Walte? 🔍', 'Ich hab Walte gesehen! Irgendwo am Platz 👀', 'Walte versteckt sich wieder 😄'],
  tipp: '🔍 Walte am Brunnen entdeckt? Dann hupen ({taste})!',
  gefunden: ['DA IST WALTE! 🎉', 'Gefunden! Walte Walte Walte', 'Adleraugen! 🦅'],
  james: '🔍 {name} spendet {betrag}: Walte gefunden!',
  weg: ['Walte war wieder zu gut versteckt 😅', 'Nächstes Mal finden wir ihn'],
};

/**
 * Sammelaktion Streamabbruch (Moseltour 13.02.2021: „Technik kaputt, dunkel, kalt, reicht für heute“ füllte die
 * Aktion). Claudia startet sie sehr selten, nur nach einer langen Fahrt und höchstens einmal je Stream, mit einem Ziel
 * weit über den anderen Sammelaktionen (memes.js ABBRUCH_RULE); wird sie voll, endet der Stream liebevoll mit dem
 * Abspann. Dagegen zahlen kann niemand (Besitzer, 29.11.2026: „Dagegen zahlen soll nicht ins Spiel“).
 */
export const ABBRUCH = {
  name: 'Streamabbruch',
  start: 'Sammelaktion gestartet: »{name}« – Ziel: {ziel}. Wird sie voll, ist für heute Schluss 👋',
  chat: ['Nein, nicht abbrechen! 😭', '[spaet] Doch, ab ins Bett 😴', '[spaet dunkel kalt] Dunkel und kalt ist es wirklich', 'Technik kaputt? Läuft doch 😂', 'Das wird teuer, das schafft ihr nie 😂'],
  voll: 'Die Sammelaktion ist voll: Technik kaputt, dunkel, kalt, reicht für heute. Gute Nacht! 🌙',
  // solange die Reiseuhr noch keine Nacht zeigt
  vollTag: 'Die Sammelaktion ist voll: Technik kaputt, reicht für heute. Bis zum nächsten Mal! 👋',
  omi: 'Der Chat hat entschieden: Für heute ist Schluss. Danke fürs Zuschauen.',
  // wer einzahlt (Besitzer, 29.11.2026: „Trolle und unzufriedene Leute im Chat oder im Lurk“); sonst ein Name aus dem Chat
  zahler: ['Ein Lurker', 'Jemand aus dem Lurk', 'Ein stiller Mitleser', 'Ein Troll', 'Ein unzufriedener Zuschauer', 'Anonym aus dem Lurk'],
};

/** Countdown-Ampeln mit QR-Code „Grün kaufen“ (Jerewan 24.05.2025: Adams Idee). Der Chat bietet natürlich 5 Cent. */
export const AMPEL = ['5 Cent für Grün! 🚦', 'QR-Code scannen, Grün kaufen 😂', 'Ich kauf die Ampel grün! 💶', 'Countdown-Ampel, wie Adam es wollte 🚦'];

/** Die 0190-Tombola (Podcast: als Kind Flyer „Tolle Gewinne!“ verteilt; niemand rief an, aber Omas schenkten Kekse). */
export const TOMBOLA = [
  'Da hängt ein Zettel: »Tombola! Tolle Gewinne!« 😂',
  'Tombola-Zettel! Ruft da jemand an? ☎️',
  'Niemand hat damals angerufen, aber es gab Kekse von den Omas 🍪',
  'Die 0190-Tombola lebt! 🎟️',
];

/**
 * Ein Übertragungswagen am Rand (Stuttgarter Zeitung 26.10.2026: Er schlich sich in eine Quizshow, eine Bundesliga-
 * Übertragung und die Lokalzeit). Wer hupt, ist kurz im Fernsehen.
 */
export const UEWAGEN = {
  gesehen: '📺 Ü-Wagen am Rand! Hupen ({taste}) bringt Adam ins Fernsehen',
  tv: ['WIR SIND IM FERNSEHEN! 📺', 'Mama, ich bin im Fernsehen! 😂', 'Reingeschlichen, wie immer 📺', 'Clip it, das läuft bestimmt in der Lokalzeit 🎬'],
  vorbei: ['Nicht gehupt? Kein Fernsehen 😅', 'Da war die Kamera, und keiner hat gehupt'],
};

/**
 * Knöllchen am Ladepark (Wiki, 30.01.2022 Laboe: Adam übersah, dass er ein Parkticket lösen muss, 20 €). Kommt auf die
 * Abrechnung als Verwarngeld. Mini Adam erklärt es selbst, sobald der Zettel klemmt (adam; Besitzer, 24.12.2026: „Das
 * wird nicht wirklich erklärt“ und „Mini Adam sollte das sagen“). Der Satz ist der Vorschlag des Besitzers, kein Zitat
 * von Adam; belegt sind Laboe und die 20 €.
 */
export const KNOELLCHEN = {
  toast: '🧾 Strafzettel: beim Laden Parkschein vergessen! {betrag}',
  adam: 'Mist, schon wieder den Parkschein vergessen! Das macht {euro} Euro. In Laboe waren es damals nur 20.',
  chat: ['KNÖLLCHEN! 😂', 'Parkschein vergessen, wie in Laboe', 'Hab ich drauf gewettet! 🤑', 'Das Ordnungsamt war schneller'],
};

/** Der Pizzaautomat im Ladepark (12.04.2022: defekt). Das Popcorn bleibt bei Adams eigener Maschine. */
export const PIZZA = ['Der Pizzaautomat ist schon wieder defekt 😂', 'Pizzaautomat: defekt. Wie immer 🍕', 'Gut, dass es Popcorn gibt 🍿', 'Ein Automat, der funktioniert? Nicht hier 😄'];

/**
 * Wischwasser (21.08.2021, Heimfahrt mit Mond: Adam lernt Wischwasser kennen). Der Tank leert sich mit jedem Wisch;
 * ist er leer, schmiert der Wischer nur noch (die Scheibe bleibt schlierig), bis Mini Adam im Ladepark nachfüllt.
 */
export const WISCHWASSER = {
  leer: 'Wischwasser leer. Bitte beim nächsten Ladestopp nachfüllen.',
  chat: ['Wischwasser leer 😂', 'Jetzt schmiert er nur noch', 'Adam lernt Wischwasser kennen 🧴', 'Ich seh nur Schlieren'],
  voll: '🧴 Wischwasser nachgefüllt. Adam lernt Wischwasser kennen!',
  jubel: ['WISCHWASSER! 🎉', 'Premiere! 🧴', 'Endlich klare Sicht', 'Seit 21.08.2021 ein Profi 🧴'],
};

/** Radio Nordfriesland (06.02.2020 Sylt: Interview beim Inselradio, der Interviewer war Stammzuschauer). */
export const INSELRADIO = {
  name: 'Radio Nordfriesland',
  gruss: 'Moin Mini Adam, Gruß an die Küste!',
  chat: ['Moin! 🌊', 'Radio Nordfriesland, wie damals auf Sylt 📻', 'Der Interviewer war doch Stammzuschauer 😄', 'Inselradio! 🏝️'],
};

/** Das Megafon bei BrunnenTV im Ausland (Podcast: Polnisch statt Französisch). {ort}: der Ort. */
export const MEGAFON_AUSLAND = {
  PL: ['Dzień dobry, {ort}! Tu BrunnenTV!', 'Dzień dobry! Piękna fontanna!'],
  FR: ['Bonjour? … Hallo {ort}! Hier ist BrunnenTV!', 'Bonjour? Äh … schöner Brunnen!'],
};

/**
 * Ein Cent mehr (Twitch-Clip „Zieländerung v. Bulgarien zu Bulgarien.“, 08.11.2025, https://clips.twitch.tv/CrispyCaringParrotBuddhaBar-6U8yxjmoZSbeBf4J):
 * Ein Bieter stellt das Navi auf eine Adresse in Sofia, Bulgarien; kurz darauf bietet derselbe Bieter noch einmal, für
 * dasselbe Ziel, einen Cent mehr, und die Navi-Durchsage kommt ein zweites Mal. Adam: „Hat der gleiche Bieter nochmal
 * geboten? … Nochmal für dasselbe Ziel. Ein Cent mehr. Vielen Dank.“ Im Spiel (game/memes.js, nur im Spiel selbst)
 * höchstens einmal je Stream. Mini Adam schreibt nicht in den Chat: Seine Worte liest das Sprachstudio vor, der Chat
 * zitiert sie. {ort}: das Ziel.
 */
export const CENT_MEHR = {
  studio: 'Der gleiche Bieter hat nochmal geboten. Nochmal für dasselbe Ziel. Ein Cent mehr. Vielen Dank.',
  chat: [
    'Zieländerung von {ort} zu {ort} 😂',
    '„Hat der gleiche Bieter nochmal geboten?“ 😂',
    'Ein Cent mehr, für dasselbe Ziel. Ehrenmensch 🫡',
    'Das Navi-Ziel wurde umgestellt … auf dasselbe Ziel 😂',
  ],
};

/**
 * Der Pokal im Abspann (ProSieben-Liveshow, 26.04.2026, Twitch-Clips „Geschenk für Joko und Klaas“ und „Joko bekommt
 * seinen Pokal.“): Adam prämierte Gäste, die es live in seinen Stream geschafft haben. Im Spiel bekommen ihn die
 * großen Streamer, die geraidet haben (König Knolli und Scarbex), und der kleine, der in diesem Stream die meisten
 * Gäste mitbrachte, ab data.js CREW.klein.pokal (ui/menus.js), mit Adams Aufschrift; {name}: der Gast.
 */
export const POKAL = {
  titel: 'Pokal',
  text: '{name}: für erfolgreichen und netten Auftritt beim Erfinder von IRL (Mini Adam, damit das nicht unklar ist), live im Stream 🏆',
};
