// Was der Chat zur SkylineTV-LIVE-Stadt sagt (game/modellstadtchat.js): Die Zeilen kommen, wenn der Wagen auf ihre Szene
// zufährt (world/kit/modellstadt-plan.js SZENEN) und man sie gerade sieht. Allgemeine Zeilen zur Stadt stehen bei den
// anderen Orten (data-memes.js, Stichwort [modellstadt]).
//
// Jede Zeile hat eine Quelle in Adams Streams. „Hamburg“ ist der Stream vom 29.03.2018 aus dem Miniatur Wunderland
// (https://youtu.be/s-PawEX72hw); was wörtlich ist, steht in „…“. Es schreiben erfundene Zuschauer. Die Discord-Fans
// (data-discord.js) sagen auch hier nur, was sie wirklich geschickt haben: ihr Herz oder ihren Daumen.

export const MODELL_CHAT = {
  // kurz vor der Brücke am Ortseingang. Hamburg 2:50:52 „Ihr seid jetzt 1 zu 87“, 4:38:55 „so eine SkylineTV-LIVE-Stadt bauen
  // mit ganz vielen Brunnen, Papphaufen, Straßen …“, 2:26:51 „Wir arbeiten mit Spielzeug.“
  einfahrt: [
    'Da steht es: „Ihr seid jetzt 1 zu 87“ 🔍',
    'Festhalten, wir sind geschrumpft! 1 zu 87 🔍😂',
    'Seine eigene Stadt, mit ganz vielen Brunnen und Papphaufen. Jetzt fahren wir da durch 🥹',
    '„Wir arbeiten mit Spielzeug.“ Und wir sitzen mittendrin 😄',
  ],
  // dort im Berg rechts. Hamburg 2:54:19 „ein großer Freund von Schattenbahnhöfen, wo Züge sich ein bisschen ausruhen können“,
  // 2:27:44 „der Zug eskalieren, also kurz eine Pause einlegen kann“, 4:09:24 „Das lässt meine kleinen Eisenbahnaugen
  // glühen.“
  schatten: [
    'Pssst, rechts im Berg schlafen die Züge 😴🚆',
    'Ein Schattenbahnhof, „wo Züge sich ein bisschen ausruhen können“ 😴🚆',
    'Guckt mal, die Züge haben die Augen zu 😴🥹',
    '„Das lässt meine kleinen Eisenbahnaugen glühen.“ 🚆✨',
  ],
  // Hamburg 4:52:18 „Man könnte das Studio bauen zum Beispiel tatsächlich.“; „Bananen-Studio“ und „lustige Tapete“
  // (https://youtu.be/tzqvhAvMlH4?t=131); „über 120 Schalthebel“ (https://youtu.be/hwIbo9D8WAI?t=90)
  msStudio: [
    'Das Bananen-Studio! Und die Tapete ist wirklich lustig 🍌😂',
    'Oben sitzt das Sprachstudio, mit über 120 Schalthebeln 🎛️',
    '„Man könnte das Studio bauen“, hat er gesagt. Und da steht es! 🍌📺',
  ],
  // Hamburg 2:10:24 bis 2:10:59: „Petri Heil“, der grüne Knopf und der Stöpsel
  msAngler: [
    '„Petri Heil!“ 🎣',
    'Wer hat den grünen Knopf gedrückt? Das ganze Wasser läuft weg 😂🎣',
    'Er hat keinen Fisch dran, er hat den Stöpsel dran 😂🎣',
  ],
  // der große Mini Adam hinter der Bahn. Hamburg 4:38:55 (er stellt sich vor, wie er die Stadt baut) und 2:50:52
  riese: [
    'Schaut mal nach links! Da sitzt er und baut seine Stadt 🥹',
    'Er winkt uns zu! 👋🥹',
    'Ist er so groß oder sind wir so klein? 😳🔍',
    'Der Baumeister persönlich 🥹🏠',
  ],
  // Hamburg 3:39:11 bis 3:40:06 „Das ist aber deine Frage, die dich immer wieder beschäftigt.“ „Warum diese Hochbahn?“
  // „Das gehört dann zu den Standardfragen.“; 3:22:26 „weil die nur umsteigen, wenn keiner guckt“; 3:29:08 „häufig
  // entweder kaputt oder verspätet“
  msBahnhof: [
    'Da steht seine Standardfrage: „Warum diese Hochbahn?“ 🚆😂',
    'Alle mal weggucken, sonst steigt da oben keiner um 🙈🚆',
    'Der nächste Zug ist bestimmt „entweder kaputt oder verspätet“ 😂🚆',
  ],
  // „Falsche Bude!“ (https://youtu.be/04er2kAqm-0?t=13); das „Wurstauto“: Hamburg 2:20:11 und 2:22:44
  msBuden: [
    'Falsche Bude!! 😂🌭',
    'Ich würde mich garantiert an der falschen Bude anstellen 🙈',
    'Da parkt das Wurstauto 🌭🚗',
  ],
  // Hamburg 4:51:32 bis 4:52:18: „Und Folge zu Folge bauen wir ein Haus.“ „Jedes Mal eine Zeitschrift, bei der der Bauplan
  // und die Einzelteile dazu“, nicht 8,90 €, sondern 7,90 €
  msBauplatz: [
    '„Folge zu Folge bauen wir ein Haus.“ Links wächst schon eins 🏠',
    'Heft 1 kostet nicht 8,90 €, sondern 7,90 € 📰',
    'Bauplan und Einzelteile liegen bei, ich hol mir das Heft 📰🏠',
  ],
  // Hamburg 2:48:58 „Da war irgendwo eine Oma auf dem Gabelstapler anscheinend.“
  msOma: [
    'Da fährt eine Oma Gabelstapler! 👵💪',
    '„Da war irgendwo eine Oma auf dem Gabelstapler“. Gefunden! 👵',
    'Die Oma bringt Nachschub für die Papphaufen 👵📦',
  ],
  // Berlin 21.01.2017: „Oh Gott, was ist das für eine unfreundliche Bäckerei?“ (https://youtu.be/sczCF5oOubM?t=6517).
  // Hier steht das Gegenteil
  msBaeckerei: [
    'Endlich mal eine freundliche Bäckerei 🥨',
    'Sogar die Brezel lächelt 🥨😊',
  ],
  // „Herzlich willkommen, Bürsten-Wunderland. Wir haben alle Bürsten da.“ (https://youtu.be/8XKioZT76RU)
  msBuersten: [
    'Das Bürsten-Wunderland! „Wir haben alle Bürsten da.“ 😂',
    'Ich brauche noch eine Bürste. Oder alle 😂',
  ],
  // „Klingt so, als hätten sie nur ein Buch“ (Potsdam, https://youtu.be/00_TUR7pJ64?t=128)
  msBuch: [
    'Eine Buchhandlung mit genau einem Buch 📖😂',
    'Das Buch ist bestimmt immer ausverkauft 📖😂',
  ],
  // „Dieser Bereich wird videoüberwacht, und zwar von uns.“ (https://youtu.be/SrPchdojOIc?t=700), „DSGVO GmbH“ (dort
  // 0:42), „dann muss ich Sie verpixeln“ (https://youtu.be/3Bz2WAeyeXI?t=634)
  msPixel: [
    'Die DSGVO GmbH hat sogar ihre Leute verpixelt 😂',
    'Hier wird videoüberwacht, „und zwar von uns“ 📹',
    'Verpixelt mich auch, ich trage noch den Schlafanzug 🙈',
  ],
  // Hamburg 2:48:28 bis 2:48:43 „Denn da ist ein Alien drin. Dieser Alien muss in Schach gehalten werden. Das ist der Grund
  // dieses Feuerwehreinsatzes.“
  msAlien: [
    'Feuerwehr im Einsatz, „denn da ist ein Alien drin“ 👽🚒',
    '„Dieser Alien muss in Schach gehalten werden.“ 👽🚒',
    'Der Alien winkt aber ganz lieb 👽👋',
  ],
  // Die Server-Farm (modellstadt-serverfarm.js), vorn der Acker, der Giebel und die ersten Boxen. „So viele Rechner brauchen
  // wir …“ (https://youtu.be/XRwjv__9TuI?t=8001, „war natürlich nur kleiner Spaß“); „Ich zum Beispiel selbst benutze 28 von
  // diesen Dingern. Ups, Hälfte wieder kaputt.“ (https://youtu.be/C5ClUjzA9pI?t=195); „der zieht auch, das ist nicht nur
  // Deko“, der Lüfter an seinem Rucksack (https://youtu.be/XuR-yL3Ily0?t=11840); das gelbe Netzwerkkabel: „das geht wieder
  // rein, aber es sieht einfach geil aus“ (dort ?t=11964); „Wie ich das mit dem Internet mache? Oha. … Oh, guck mal. Ein
  // Eichhörnchen.“ (https://youtu.be/Hy8dqfKvJkU?t=792); Nora, James und Claudia: Bots des Live-Bereichs (Wiki)
  msServerfarm: [
    'Links ist die Server-Farm, da kommt unser Livestream her 🖥️🥹',
    '„So viele Rechner brauchen wir, um den Livestream zu ermöglichen.“ 😂🖥️',
    'Auf dem Acker wachsen 28 Modems. „Ups, Hälfte wieder kaputt.“ 😂',
    'Der blaue Lüfter „zieht auch, das ist nicht nur Deko“ 💙😂',
    '„Oh, guck mal. Ein Eichhörnchen.“ 🐿️😂',
    'Das gelbe Kabel „geht wieder rein, aber es sieht einfach geil aus“ 💛😂',
    'In der Scheune wohnen Nora, James und Claudia 🤖💙',
  ],
  // weiter hinten der Hof. „Wo ist denn da der Empfang?“ „Der Empfang ist auf dem Server.“
  // (https://youtu.be/hsQVikM5sw8?t=612); „Ich habe einen Kochtopf, da kommen alle Tools zusammen. Das wird einmal
  // umgerührt.“ (https://youtu.be/MxbZsz6V8Lo?t=1528); die Boxen von Elise, Volker und Günther, auch Bots des Live-Bereichs;
  // „Ich habe tausende von lustigen Momenten archiviert und markiert und der Server kennt sie alle“
  // (https://youtu.be/ptA5QyqOMfQ?t=6280); 2017: „ich habe einfach einen RTMP-Server aufgesetzt zu Hause bei mir“
  // (https://youtu.be/Hy8dqfKvJkU?t=792)
  farmHof: [
    '„Der Empfang ist auf dem Server.“ Logisch, wo denn sonst 😂',
    'In den Kochtopf kommen alle Tools. „Das wird einmal umgerührt.“ 🍲😂',
    'Elise, Volker und Günther haben jeder eine eigene Box mit Namensschild 🤖😂',
    'In den Silos liegen Tausende lustige Momente, und „der Server kennt sie alle“ 🥹❤',
    '2017 stand sein Server noch „zu Hause bei mir“. Und jetzt eine ganze Farm 🥹',
    'Ein ganzes Silo nur für Brunnen! ⛲😂',
  ],
  // Hamburg 0:14:17 „Hamburg hat eine sehr hohe Pollerdichte“
  msPoller: [
    'Sehr hohe Pollerdichte hier 😂🚧',
    'So viele Poller auf einem Haufen, das muss Hamburg sein 🚧',
  ],
  // „der allerletzte Weihnachtsbaum in der Saison“, und dann stehen da zwei (https://youtu.be/5UPO34y5bkY?t=56)
  msTannen: [
    'Der allerletzte Weihnachtsbaum! Moment, da stehen ja zwei 🎄🎄😂',
    'Noch ein Weihnachtsbaum, also bitte eine neue Abmoderation 🎄😂',
  ],
  // Am selben Platz, wenn gerade nicht Advent ist, der Zettel aus einem selbst bedruckten Glückskeks: „Dies ist ein
  // Platzhalter. Bitte nicht vorlesen. Ja, okay, das ist blöd gelaufen.“ (https://youtu.be/5UPO34y5bkY?t=150)
  msPlatzhalter: [
    '„Dies ist ein Platzhalter, bitte nicht vorlesen.“ Ups, jetzt hab ich es vorgelesen 🥠😂',
    'Der größte Glückskeks der Welt, und dann ist es ein Platzhalter. „Blöd gelaufen“ 🥠😂',
  ],
  // „Meine Geschäftsidee wäre Toiletten mit Fenstern.“ (https://youtu.be/HsdGNQONajg)
  msToiletten: [
    'Toiletten mit Fenstern! Seine Geschäftsidee gibt es hier wirklich 🚽😂',
    'Toiletten mit Fenstern, da kommt endlich ein frisches Lüftchen rein 🚽',
  ],
  // Malente: „Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser.“ (https://youtu.be/igKN8Pbw2cg?t=138)
  wegweiser: [
    'Der Wegweiser zeigt nur zum nächsten Wegweiser 😂',
    '„Zahlreiche Wegweiser weisen den Weg zum nächsten Wegweiser.“ 😂',
  ],
  // Hamburg 4:39:10 „Und dann muss halt jedes Jahr angebaut werden. So nochmal das Gleiche ungefähr.“
  msAnbau: [
    'Da wird schon angebaut! „So nochmal das Gleiche ungefähr“ 🏗️',
    'Die nächsten Straßenschilder stehen schon, nur die Namen fehlen noch 🪧🏗️',
  ],
};

/**
 * Zu den Straßenschildern (Hamburg 4:38:55 „Straßen, die sind dann benannt nach den einzelnen Zuschauern … ungefähr 600
 * verschiedene Straßen“, 4:51:45 „Er wollte seine eigene Straße haben mit den Namen der Leute“): eigene sagt ein
 * Stammgast (data.js STAMM) an seinem eigenen Schild, wenn er zuschaut; gruss und zahl sagt sonst jemand. {strasse}: was auf
 * dem Schild steht, {in}: „in die Sven-Gasse“ oder „in den Kante-Weg“, {wo}: „In der Sven-Gasse“ oder „Im Kante-Weg“,
 * {nr}: die Nummer auf dem Zusatzschild, {rest}: so viele fehlen noch bis 600.
 */
export const MODELL_STRASSEN = {
  eigene: [
    'Das ist MEINE Straße! 🥹🪧',
    'Ich habe eine eigene Straße, ich werd verrückt 😭❤',
    'Hier wohne ich ab jetzt 🪧🏠',
    'Bitte kurz anhalten, da steht mein Name! 📸🪧',
  ],
  gruss: [
    'Grüße {in}! 👋🪧',
    '{strasse}! Hier steht auf jedem Schild einer von uns 🥹',
    '{wo} würde ich auch gern wohnen 🪧😄',
  ],
  zahl: [
    'Straße {nr} von ungefähr 600, da geht noch was 🏗️',
    'Straße {nr}! Fehlen nur noch ungefähr {rest} 😂🪧',
  ],
};
