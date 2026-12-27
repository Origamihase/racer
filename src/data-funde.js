// Fundstücke aus dem SkylineTV-Wissensarchiv: was in den Mysteryboxen steckt, was im Paket liegt, was Mini Adam aus
// Mitleid kauft, was der Chat dazu zitiert und was Mini Adam durchs Megafon ruft.
//
// Michael, 22.12.2026: „Bitte sorge für mehr Content aus dem Wissensarchiv.“ Auf zwei Messen (2024 und 2025) verkaufte
// Adam „Scambetrugstüten“: lauter Sachen aus seinen Streams, und zu jeder die Geschichte. „Adam ist wie eine alte Oma“,
// schrieb jemand im Chat, „zu jedem Stück erzählt er irgendwas von damals.“ So sind hier die Mysteryboxen gefüllt. Im
// Paket liegt, was Zuschauer ihm im Stream geschenkt haben, und in den Läden, was er dort wirklich gekauft oder bestellt
// hat. Bis zum 22.12.2026 waren es 8, 5 und 27 Dinge, viele davon erfunden („Socken mit Brunnen drauf“), und im Café
// kaufte er einen Kaffee, obwohl er keinen trinkt.
//
// t: das Fundstück, wie es am Rand oben oder bei James steht · c: was ein Zuschauer gleich danach dazu schreibt (ohne c
// eine der üblichen Zeilen) · preis: was es damals gekostet hat, in Euro (sonst gewürfelt, siehe LAEDEN) · q: der Beleg,
// in derselben Schreibweise wie in src/data-aufschriften.js ('spiel' stand schon vorher im Spiel) · darüber die
// Geschichte dazu. Was in „…“ steht, ist im Stream wörtlich gefallen. Es fehlen mit Absicht: Namen und Nicks, Marken,
// Alkohol, Politik, alles über Krankheit und Tod.
// Prüfstand: tools/fundstuecke-test.mjs, Liste mit Links: plan/FUNDSTUECKE.md. Wer was wann bekommt: src/game/gags.js.

/** Was in einer Mysterybox steckt, art: 'ding' (wenn nichts dasteht), 'sticker', 'sound' (bimmelt) oder 'witz' (WITZE). */
export const MYSTERYBOX = [
  { art: 'sticker', t: 'Sticker »Brunnenfreund« ✨', q: 'spiel' },
  { art: 'sticker', t: 'Sticker »Herr Schönnbrun« 🎩', q: 'spiel' },
  { art: 'sound', t: 'Chat-Sound »Bimmel hurra« 🔔', q: 'spiel' },
  { art: 'witz', t: 'ein Flachwitz 😄', q: 'spiel' },
  { t: 'ein Gutschein für einmal Wischen 🌧️', q: 'spiel' },
  // Es gibt sie zu fast jedem Bauwerk, gedruckt wie echtes Geld. Mit einem ganzen Stapel davon in den Dönerladen gehen und trotzdem keinen Döner bekommen? „Inflation“
  { t: 'ein 0-Euro-Schein 💶', c: 'Dafür gibt es im Dönerladen trotzdem keinen Döner. Inflation! 😂', q: 'AiUypYYfA60?t=942 j-thOAKXj7Y?t=50' },
  { t: 'ein Kühlschrankmagnet 🧲', c: 'Adam: „Ich habe sehr lange Magnete gesammelt“ 🧲', q: 'lbItN-BYlKE?t=214' },
  // --- Scambetrugstüten 2024
  // online teurer gekauft, als die ganze Tüte kostete. „Eigentlich nur ein Stück Plastik. Du wirst enttäuscht sein, wie leicht es ist.“
  { t: 'ein Zauberstab 🪄', c: 'Adam: „Der Stab an sich ist schon der übelste Scambetrug“ 😂', q: 'jKAoJwmRK3o?t=165' },
  { t: 'eine Weihnachtskugel 🎄', c: 'Adam: „Ich feiere irgendwie kein Weihnachten. Deswegen hast du hier eine wunderschöne Weihnachtskugel.“ 😂', q: 'jKAoJwmRK3o?t=215' },
  // eine von mehreren Karten, mit denen er in Amerika „so ein bisschen auf lustig“ fragte, ob er damit bezahlen kann
  { t: 'eine Kundenkarte von BrunnenTV ⛲', c: 'Die BrunnenTV Loyalty Card! Damit wollte Adam in Amerika bezahlen 😂', q: 'jKAoJwmRK3o?t=40 qprz8VpPekI?t=824' },
  // … und an einer Kasse in New York wollte er mit dieser hier zahlen. Danach nahm er die Kreditkarte
  { t: 'eine Guthabenkarte von La Famila 🛒', c: 'Damit wollte Adam in New York bezahlen! 😂', q: 'kXXd296H_pE?t=275' },
  { t: 'eine Telefonkarte vom Erfinder von IRL ☎️', c: '„Vom Erfinder von IRL mit eigener Telefonkarte“ 😂', q: 'jKAoJwmRK3o?t=45' },
  // „gekauft für den Stream, aber niemals im Stream verwendet“. Jetzt war es das Richtige für die Rückfahrt von zwei Käufern
  { t: 'ein Musikinstrument, wie neu 🎺', c: 'Adam: „Hauptsache, ich bin’s los“ 😂', q: 'jKAoJwmRK3o?t=400' },
  { art: 'sticker', t: 'Aufkleber »Ich frag für einen Freund« 🙃', c: 'Leicht verdellt, aber praktisch 😂', q: 'jKAoJwmRK3o?t=582' },
  { t: 'ein Buch, fast gelesen 📖', c: 'Adam: „Ein grandioses Buch, ich habe es auch fast gelesen“ 😂', q: 'jKAoJwmRK3o?t=622' },
  { t: 'eine Sonnenbrille, völlig zerkratzt 😎', c: 'Von Adam persönlich getragen. Dreimal 😂', q: 'jKAoJwmRK3o?t=655' },
  // aus Houston. Das mit dem Gold schrieb auch damals jemand im Chat
  { t: 'eine Münze aus dem Weltraumzentrum 🪙', c: 'Das ist echt Gold! 😂', q: 'jKAoJwmRK3o?t=1062' },
  // --- Scambetrugstüten 2025
  // „Das ist eines der ganz wenigen Sachen, wo ich nicht wusste, was das überhaupt zu bedeuten hat“
  { t: 'irgendwas. Keiner weiß, was 🤔', c: 'Adam: „Warum ist es da? Was will es hier?“ 😂', q: 'qprz8VpPekI?t=71' },
  { t: 'eine Krone 👑', c: 'Damit ist Adam eine Stunde lang über die TwitchCon gerannt 👑', q: 'qprz8VpPekI?t=80' },
  { t: 'ein Ritterschutz vom Mittelaltermarkt ⚔️', c: 'Von Adam anprobiert, in Hameln. Ob er komplett ist, weiß keiner 😂', q: 'qprz8VpPekI?t=273' },
  { t: 'LED-Streifen vom Retourenautomaten 💡', c: 'Adam: „Das spricht dann damit für sich“ 😂', q: 'qprz8VpPekI?t=325' },
  { t: 'eine Riesenbox mit einer winzigen Figur 📦', c: '„Sozusagen ein Verpackungsscam.“ – „Das hast du schön gesagt.“ 😂', q: 'qprz8VpPekI?t=329' },
  // „Ich bin froh, wenn ich es los bin“
  { t: 'ein Ventilator für den Nacken 🌀', c: 'Adam: „Wir haben es ausgepackt, wir haben es wieder eingepackt“ 😂', q: 'qprz8VpPekI?t=395' },
  // Adam empfahl sie zum Keksebacken. „Oh, der Chat korrigiert, das ist für Eiswürfel“
  { t: 'eine Backform 🧁', c: 'Ich muss kurz korrigieren: Die ist für Eiswürfel 🧊', q: 'qprz8VpPekI?t=415' },
  { t: 'ein Bumerang 🪃', c: 'Adam: „Ich wollte den im ganzen Stream ausprobieren und habe das dann komplett vergessen“ 😂', q: 'qprz8VpPekI?t=550' },
  // Die Kellnerin gab sie ihm, „damit man mitmacht“
  { t: 'eine Papiertüte, die man als Hut trägt 🎩', c: 'Die gab es im unfreundlichsten Restaurant der USA 😂', q: 'qprz8VpPekI?t=571' },
  // „Man sieht uns da nämlich sehr freudig Bingo spielen. Das sind die Original-Bingokarten von damals“
  { t: 'Bingokarten vom Kreuzfahrtschiff 🎱', c: 'Bingo! Die Originale von Adam und König Knolli 🎱', q: 'qprz8VpPekI?t=626' },
  { t: 'ein Messeausweis, komplett verknickt 🎫', c: 'So sehen die nach einer halben Stunde Messebetrieb aus 😂', q: 'qprz8VpPekI?t=637' },
  { t: 'eine Wundertüte vom Kiosk 🎉', c: 'Adam hat sie nur einmal kurz geöffnet, um reinzuschauen 😂', q: 'qprz8VpPekI?t=778' },
  // vom Messestream, für einen „höheren zweistelligen Betrag“
  { t: 'zwei Fantasy-Gemälde 🖼️', c: 'Unikate! Adam: „Es sind wirklich immer noch wunderschöne Werke“ 🖼️', q: 'qprz8VpPekI?t=793' },
  // Die Rückseite war nie im Stream zu sehen. Aus dem Flugzeug hatte Adam live gestreamt, und nach hinten kam der Kapitän selbst, ein Zuschauer
  { t: 'eine Vielfliegerkarte ✈️', c: 'Auf der Rückseite steht: „Approved by Zuschauerpiloten“ ✈️', q: 'qprz8VpPekI?t=828' },
  // Die CAGGTUS ist eine Messe in Leipzig. Dort hatte Adam im Jahr davor schon Tüten verkauft, und dort gab es genau diesen Kaktus
  { t: 'ein fröhlicher Kaktus 🌵', c: 'Adam: „Einen fröhlichen Kaktus von der Kaktus“ 😂', q: 'qprz8VpPekI?t=849' },
  { t: 'eine Kopfbedeckung aus der Wüste 🐪', c: 'Original aus dem Stream aus Jordanien! 🐪', q: 'qprz8VpPekI?t=908' },
  { t: 'eine Mysterybox in der Mysterybox 🎁', c: 'Adam: „Eine Bag in the Bag“ 😂', q: 'qprz8VpPekI?t=1035' },
  { t: 'ein Foto vom Times Square 📸', c: 'Das Originalfoto vom Fotomenschen in New York 📸', q: 'qprz8VpPekI?t=1115' },
  { t: 'ein unbekannter Bär 🧸', c: 'Den hat Adam aus dem Greifautomaten gezogen 🧸', q: 'qprz8VpPekI?t=1164' },
  // das Geschenk von einer Stadtführung in Chemnitz
  { t: 'ein Spülmittel aus Chemnitz 🧼', c: 'Adam: „… da ich zu viel Spülmittel eh zu Hause habe“ 😂', q: 'qprz8VpPekI?t=1175' },
  // für zwanzig Euro. „Boah, geil, Alter“, sagte der Käufer
  { t: 'ein Bonscher. Das war es 🍬', c: 'Adam: „Scambetrug muss Scambetrug sein“ 😂', q: 'qprz8VpPekI?t=1369' },
  // --- Vom Flohmarkt und von unterwegs
  // Adam wollte ihn dazu bringen, dem Verkäufer neun Euro zu sagen. Der fiel nicht darauf herein, und er zahlte die vollen 18,50 €
  { t: 'ein sprechender Papagei 🦜', c: 'Jetzt hat der sprechende Kaktus endlich jemanden zum Reden 🌵🦜', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  { t: 'ein Blechschild »VIP Lounge« 😎', c: 'Das hat Adam damals nur gekauft, weil der Chat es wollte 😎', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  { t: 'ein Massagegerät in Autoform 🚗', c: 'Mit Massagerollen statt Rädern 😂', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  // für 1,50 € gekauft, „in künstlich gehobenem Deutsch“. Dann legte er sie heimlich auf den Stand einer Verkäuferin, die gerade zusammenpackte, und sie packte sie einfach mit ein
  { t: 'eine Flachfeile 🔧', c: 'Die hat Adam mal heimlich auf einen fremden Flohmarktstand gelegt. Hat keiner gemerkt 😂', q: 'wiki:20.02.2022_Auf_dem_Flohmarkt' },
  // Das Klorollen-Spiel ging verloren, Adam zahlte 40 Euro und fragte: „Darf ich Ihnen eine Klorolle schenken?“
  { t: 'eine Klorolle 🧻', c: 'Herzlichen Glückwunsch! Wie damals beim Klorollen-Spiel 🧻', q: 'w1QhkSRIuxc?t=67' },
  { t: 'ein völlig kaputter Schirm ☂️', c: 'Adam: „Falls du möchtest, dann kannst du dich schützen“ 😂', q: '8L9Rw61VUUk?t=11868' },
];

/** Was der Chat nach dem Auspacken noch sagt, gleich was drin war. */
export const BOX_DANACH = [
  { t: 'Wow 😂', q: 'spiel' },
  { t: 'Bester Inhalt ever', q: 'spiel' },
  { t: 'Will ich auch 😍', q: 'spiel' },
  { t: 'Mysterybox hat geliefert 🎁', q: 'spiel' },
  // So antwortete eine Käuferin oder ein Käufer nach dem Auspacken der Tüte, und Adam fand es schade
  { t: '„Ich fühle mich nicht betrogen und nicht gescammt.“ – „Das ist schade.“ 😂', q: 'jKAoJwmRK3o?t=590' },
  { t: '„Das ist der Scam dabei. Das hört nicht auf.“ 😂', q: 'qprz8VpPekI?t=100' },
  // schrieb jemand im Chat, während Adam Tüte um Tüte erklärte
  { t: 'Adam ist wie eine alte Oma, zu jedem Stück erzählt er irgendwas von damals 😂', q: 'jKAoJwmRK3o?t=665' },
];

/** Die Flachwitze der Mysterybox: Der Schenker erzählt einen, gleich nach dem Auspacken. */
export const WITZE = [
  // der Unterhosen-Witz. 2018 schickten ihn Zuschauer immer wieder ein, sogar in einer holländischen Fassung: „Du siehst so gelb aus“
  { t: 'Treffen sich zwei Unterhosen. Fragt die eine: Warst du im Urlaub? Du bist so braun! 😄', q: 'spiel i18ttNga9wE?t=2305 i18ttNga9wE?t=13839' },
  { t: 'Was sagt die Null zur Acht? Schöner Gürtel! 😄', q: '9W-j7EIyuj4?t=9824' },
  // Adam las ihn aus dem Chat vor und wollte damit lieber nichts zu tun haben
  { t: 'Was macht ein Lachs im Rhein? Er studiert Chemie 😄', q: '9W-j7EIyuj4?t=10655' },
  // „Der alte Gag“, in Saarbrücken: Bei Hochwasser steht dort die Autobahn unter Wasser
  { t: 'Nenne einen saarländischen Fluss mit 13 Buchstaben. Stadtautobahn! 😄', q: 'UOBSMzpMcIM?t=2951' },
  { t: 'Warum klaut Robin Hood Deo? Damit er es unter den Armen verteilen kann 😄', q: '0V_p1Y-0-hQ?t=664' },
  // aus einem Kartenspiel, bei dem man nicht lachen darf
  { t: 'Mathelehrer teilt mit: Schüler kann nicht alleine dividieren 😄', q: 'G0QXAtFdkSM?t=1110' },
];

/** Was im Paket aus der Packstation liegt: lauter Geschenke, die Adam im Stream bekam. */
export const PAKET_INHALT = [
  { t: 'eine Kiste Bananensaft', q: 'spiel' },
  { t: 'neue Wischerblätter (endlich)', q: 'spiel' },
  // Ein Ordensbruder pilgerte damit monatelang zur Messe. Zitronenrolle gab es keine, der Bäcker seines Vertrauens hatte zu
  { t: 'ein Zitronenkuchen vom Orden der heiligen Zitronenrolle', c: '„Es wäre töricht, diese Gabe abzulehnen“ 🍋', q: 'gnnqAqx1kZc?t=624' },
  { t: 'eine Weißwurst aus Marzipan', c: 'Weil Adam so gerne Marzipan mag 😋', q: 'ZZD8PeUuVGM?t=850' },
  // „Nachdem das Chaos in deiner Tasche in Landshut nicht mehr ertragbar war …“, stand im Brief dazu
  { t: 'gehäkelte Kabelbinder', c: 'Gegen das Chaos in der Tasche. „Gehäkelt aus Wollresten“ 🧶', q: 'jn-wmgW15JA?t=10444' },
  // im Stream gespendet, und wer spendete, durfte sonst einen Ort nennen
  { t: 'ein Kasten Wasserfarben', c: 'Adam: „Dann fahr ich einfach nächsten Donnerstag nach Wasserfarben, falls das gewinnen sollte“ 😂', q: 'uBEI3SSfbCA?t=8476' },
  { t: 'ein Windschutz fürs Mikrofon', c: '„Macht voll was her“ 🎤', q: 's-PawEX72hw?t=14878' },
  // zur Erinnerung an eine Stadtführung. Zwei Monate später steckte es in einer Scambetrugstüte
  { t: 'ein Spülmittel, das aussieht wie der Rote Turm in Chemnitz', c: 'Eine hervorragende Einladung, mal wieder selbst abzuwaschen 😂', q: 'nLK-0cZH8kM?t=260' },
  { t: 'ein Pappkarton zum Draufspringen', c: '„Das Geschenk hat sich wirklich gelohnt“ 📦', q: 'wgC-bHSNANk?t=575' },
  // „Bitte mach das nicht“, hatte Adam vorher schon öfter gesagt: „Ich kann es nicht mitschleppen“
  { t: 'ein riesiger Fernseher', c: 'Adam: „Es ist lieb gemeint, aber logistisch ist es halt schwierig“ 😂', q: 'JntdW7LG-h4?t=7224' },
  { t: 'ein Stück Käse', c: 'Adam: „Dankeschön für diesen köstlichen Käse“ 🧀', q: '7VBnmUqrSF8?t=1263' },
  { t: 'ein kleines Manneken Pis aus Brüssel', c: 'Adam: „Ich war mal live im Stream vor ihm“ ⛲', q: 'gnnqAqx1kZc?t=689' },
  // am 7. Dezember, und der Rest war schon leer: „Irgendwie habe ich mich verrechnet mit den Tagen“
  { t: 'ein Adventskalender, fünf Türchen sind noch zu', c: 'Adam: „Dann würde ich die 17 nehmen“ 😋', q: 'qZpPanLJ5TY?t=12038' },
  { t: 'ein Lunchpaket, sehr liebevoll verpackt', c: 'Adam: „Die Folie ist fast so dick wie das Brot selbst“ 🥪', q: '7eHTOjdFKI0?t=540' },
  // „Das habe ich letzte Woche geschenkt bekommen im Stream“, ein Ein-Euro-Artikel
  { t: 'ein paar Mini-Kreisel', c: 'Adam: „Ich bin Kreiselmeister“ 🌀', q: 'puFlEtgZFv4?t=8130 puFlEtgZFv4?t=8717' },
  { t: 'eine Mitleidskauf-Tasche', c: 'Adam: „Da kann ich immer die Mitleidskäufe reinmachen“ 🛍️', q: 'bRmQVkJgmsk?t=3985' },
  { t: 'eine Wollmütze', c: 'So eine hat Adam mal in Cuxhaven am Stand geschenkt bekommen 🧶', q: 'wiki:02.01.2020_Cuxhaven' },
  // Im Chat hieß es sofort: „Adam sammelt die“
  { t: 'eine traditionelle Mütze aus Madeira', c: 'Adam sammelt die! 🧢', q: 'Sj7YzOXpNjc?t=469' },
  // eine Mozartkugel, von einer Zuschauerin zum Abschluss des Streams
  { t: 'eine Praline', c: 'In Innsbruck hat er so eine noch im Stream vernascht 😋', q: 'wiki:08.08.2019_Innsbruck' },
  { t: 'ein teures Handtuch vom Hauptbahnhof Leipzig', c: 'Adam: „Wie süß!“ 😂', q: 'H8FS-SJu4rQ?t=592' },
  // auf einem Volksfest geschenkt bekommen: „Ich habe es ja direkt bekommen, nicht per Versand“
  { t: 'Fruchtspieße', c: 'Adam: „Normalerweise nehme ich nur Geldspenden an, aber das ist praktisch“ 😂', q: 'nDh92KoOLdU?t=7485' },
  { t: 'die Skyline von London, zum Selberbauen', c: '„Ich kann das nicht annehmen.“ – „Doch, musst du.“ 😂', q: 'u8sHNWmPoNY?t=13016' },
  // „Möchtegernalbum, sagen wir dazu“, stellte es der Bassist vor
  { t: 'das Möchtegernalbum einer Band aus Braunschweig', c: '„Metal! Kein Metal hier!“ 🤘', q: 'puFlEtgZFv4?t=13802 puFlEtgZFv4?t=13877' },
  { t: 'eine Rose', c: 'Adam: „Jetzt bin ich ganz verlegen“ 🌹', q: '5WrMvEulhHk?t=1804' },
];

/**
 * Die kleinen Läden des Baukastens: wo, und was dort etwas kostet, von … bis (Euro). Dieselben stehen auch an den
 * Parklücken (data-platzladen.js), dazu zwei Stände, die es nur dort gibt: Andenken und Scambetrugstüten. Und der
 * Weihnachtsmarkt: kein Baustein, sondern der ganze Brunnenplatz (game/gags.js shopAt), also nur dort und nur zur
 * Marktzeit (data-weihnachtsmarkt.js).
 */
export const LAEDEN = {
  shopBakery: ['in der Bäckerei', [2, 6]],
  laFamila: ['bei La Famila', [1, 5]],
  diner: ['im Diner', [4, 8]],
  shopIce: ['in der Eisdiele', [2, 6]],
  shopCafe: ['im Café', [3, 6]],
  shopKiosk: ['am Kiosk', [2, 5]],
  shopBooks: ['im Buchladen', [2, 7]],
  shopFlowers: ['im Blumenladen', [3, 7]],
  shopToys: ['im Spielzeugladen', [2, 7]],
  shopVeg: ['im Gemüseladen', [2, 4]],
  shopDoner: ['beim Imbiss', [3, 7]],
  shopPizza: ['in der Pizzeria', [3, 6]],
  shopElectro: ['im Elektroladen', [4, 7]],
  andenken: ['am Andenkenstand', [3, 7]],
  scambetrug: ['am Stand', [15, 20]],
  weihnachtsmarkt: ['an der Hütte', [2, 7]],
};

/**
 * eis: Speiseeis, wie die Terrasse nur ab 15 °C am Ort. Die Erinnerungen daran bleiben das ganze Jahr.
 * Was er dort kauft: „Mitleidskauf in der Bäckerei: einen Erdbeerkuchen“. ort (places[].key): Auf dem Weihnachtsmarkt
 * dort hat Adam es wirklich gekauft (Schneekugel und Rettich-Mandeln nur bewundert, der Waffel-Crêpe ist der Titel des
 * Streams), und dort steht es immer mit zur Wahl. Auf kleinen Märkten kommt dazu, was er auf anderen gefunden hat (gags.js
 * angebot). In einem Laden mit ort gibt es das Ding nur in diesem Ort.
 */
export const EINKAEUFE = [
  // Am Rand steht nur der Artikel. Dass der Wagen eigentlich gratis ist, verrät der Chat.
  { laden: 'laFamila', ort: 'Gifhorn', t: 'einen kostenfreien Einkaufswagen', kurz: 'einen Einkaufswagen', name: 'Einkaufswagen', preis: 1, c: 'Dabei sind die hier „komplett umsonst“ 🛒😂', q: 'XsAC2aZgJEk?t=3669 hsQVikM5sw8?t=304 hsQVikM5sw8?t=275 XsAC2aZgJEk?t=3593' },
  { laden: 'laFamila', ort: 'Gifhorn', t: 'eine Guthabenkarte', c: 'Mit so einer wollte Adam in New York bezahlen 💳😂', q: 'kXXd296H_pE?t=275 XsAC2aZgJEk?t=2881' },
  // Im Diner mit der absichtlich unfreundlichen Bedienung in Chicago am 17.07.2024.
  { laden: 'diner', ort: 'Chicago', t: 'einen Riesen-Brownie', c: 'Die Box mit dem Rest hat Adam damals vergessen. Also noch mal rein ins Diner 😂', q: 'MZrSvK8ITH8?t=669 MZrSvK8ITH8?t=1081 MZrSvK8ITH8?t=1152' },
  { laden: 'diner', ort: 'Chicago', t: 'einen Unmöglich-Burger', c: 'Vegetarisch und mit „drei Gurkenscheiben an einem Platz“ 🍔', q: 'MZrSvK8ITH8?t=82 MZrSvK8ITH8?t=176 MZrSvK8ITH8?t=303' },
  { laden: 'diner', ort: 'Chicago', t: 'den kleinsten Eisbecher der Welt', name: 'Mini-Eisbecher', eis: true, c: 'Und der war Adam noch „wirklich enttäuschend groß“ 🍨😂', q: 'MZrSvK8ITH8?t=482 MZrSvK8ITH8?t=660' },
  // Er wollte nur wissen, welche die leckersten sind. Dann kam der Preis: „Ich dachte, wir sind nicht in der Schweiz oder so“
  { laden: 'shopBakery', t: 'eine Tüte Kekse', c: 'Teure Kekse! Adam: „Der teuerste Mitleidskauf, den wir jetzt in den letzten Tagen hatten“ 🍪💸', q: 'ynuKJTaPL-g?t=58' },
  { laden: 'shopBakery', t: 'einen Erdbeerkuchen', c: 'Der Chat war sich weitgehend einig 🍓', q: 'DpMZB71JMDM?t=500' },
  // „Einer hat auch gesagt, ich soll den Tortenboden ganz links nehmen“
  { laden: 'shopBakery', t: 'einen Tortenboden', preis: 4.5, c: 'Adam: „Kann man den so pur essen?“ 😂', q: 'DpMZB71JMDM?t=510' },
  { laden: 'shopBakery', t: 'ein Lebkuchenherz', c: 'Da steht drauf: „Ich bin eigentlich blond“ 😂', q: '-G9wmvZePkU?t=364' },
  { laden: 'shopBakery', t: 'eine Riesenbrezel', c: 'Adam: „Die ist wirklich trocken“ 🥨', q: '0yXq7OvClrE?t=1650' },
  // Auf dem Oktoberfest stimmte der Chat ab: „Süßer Sunnyboy, meine kleine Kröte oder ich finde dich treu“
  { laden: 'shopBakery', t: 'ein Herz mit der Kröte', kurz: 'ein Krötenherz', name: 'Herz mit der Kröte', preis: 6, c: 'Zur Wahl standen „Süßer Sunnyboy“, „Meine kleine Kröte“ und „Ich finde dich treu“ 🐸❤️', q: 'tsrvTDiWvLI?t=7790 tsrvTDiWvLI?t=7848' },
  { laden: 'shopIce', t: 'einmal Himmelblau', eis: true, c: '„Habe ich Himmelblau bestellt?“ – „Du kannst es ja reklamieren.“ 😂', q: 'Sjnbu_zuts4?t=2148' },
  { laden: 'shopIce', t: 'ein Marzipaneis', eis: true, c: 'Schnell, bevor an der Eisbude eine Durchsage kommt 😂', q: 'SrPchdojOIc?t=378' },
  // In Bad Godesberg wollte er nur die Tüten. Das Eis dazu nahm er im Becher
  { laden: 'shopIce', t: 'zwei leere Waffeln', name: 'Zwei leere Waffeln', preis: 0.2, c: 'Eis ist keins drin. Adam: „Also die kann man ja kaufen, oder?“ 😂', q: 'DzLLyDbcqIA?t=5980' },
  { laden: 'shopIce', t: 'eine Zuckerwatte', c: 'Adam: „Ich brauche dringend eine kleine Zuckerwatte“ 😋', q: 'EX5z_mABKS4?t=14066' },
  // „Vielleicht haben Sie irgendwas voll Ekliges.“ Es wurden Karottenkuchen und Kaffee, und Kaffee mag er nicht mal als Getränk
  { laden: 'shopIce', t: 'zwei Kugeln Eis', eis: true, c: 'Gefragt hat er eigentlich nach „so Mayo-Eis oder so“ 😂🍨', q: 'RfkZOFol_3Q?t=1108' },
  { laden: 'shopCafe', t: 'eine Menge Bananensaft', name: 'Eine Menge Bananensaft', c: '„Haben Sie Bananensaft?“ – „Eine Menge.“ – „Dann würde ich gerne eine Menge bekommen.“ 🍌', q: 'xiTq20NvYaM?t=11045' },
  { laden: 'shopCafe', t: 'einen Kakao', c: 'Adam: „Kaffee trinke ich halt nicht“ ☕', q: '8JEVx0MEb7U?t=2' },
  // auf einer Stadtrundfahrt am 20.01.2024: „Baumstöcke“, durch eine Art Schredder gedreht. Wie es wirklich heißt, wusste niemand
  { laden: 'shopCafe', ort: 'Miami', t: 'ein Baumgetränk', c: 'Baumstöcke aus dem Schredder! Adam: „Sehr erfrischend, schmeckt nach Ast“ 🌴😂', q: 'ci4FQHyDId4?t=1147' },
  // Wunsch des Eigentümers (26.12.2026): „oder Crêpe“. In Saarbrücken gab es ihn am Stand, der Vorschlag Marzipan kam aus dem Chat
  { laden: 'shopCafe', t: 'einen Crêpe mit Marzipan', name: 'Crêpe mit Marzipan', preis: 1.1, c: 'Adam: „Wie ist der Crêpe-Index hier in Saarbrücken?“ 🥞📈', q: 'UOBSMzpMcIM?t=8761 UOBSMzpMcIM?t=9290' },
  // aus einem Automaten in Freiburg, gegessen mit dem Löffel vom Eis
  { laden: 'shopCafe', t: 'ein Stück Käsekuchen', name: 'Stück Käsekuchen', c: '„Schmeckt richtig normal nach Käsekuchen“, und der kam aus dem Automaten 🍰', q: 'tuHA0o8rMTY?t=629' },
  { laden: 'shopKiosk', t: 'sieben Gummipilze', c: 'Ungefähr sieben wollte er, genau sieben hat er gekriegt 🍄', q: 'Sjnbu_zuts4?t=10675' },
  // „Ich sehe den sogenannten Mitleidskauf bei uns: Lose ohne Nieten“
  { laden: 'shopKiosk', t: 'ein Los ohne Nieten', preis: 1.5, c: '„… ja, okay, komm, ich kaufe euch 10.“ Au ja, bitte zehn Lose! 🎟️😂', q: 'wRWwTjtKUaw?t=34 wRWwTjtKUaw?t=39' },
  { laden: 'shopKiosk', t: 'indische Kekse', c: 'Er wollte halt nicht rausgehen, ohne etwas zu kaufen 🍪', q: 'tsrvTDiWvLI?t=2810' },
  // Den Euro dafür wollte er sich leihen, und kalt gab es keins mehr. „Also wenn Sie die warme loswerden wollen, nehme ich die auch“
  { laden: 'shopKiosk', t: 'ein warmes Trinkpäckchen', c: 'Adam: „Ich koche ja innerlich sowieso“ 🥵', q: 'JSuTsiSuUBg?t=1651' },
  // Der Chat rief zu, was hinein soll: zwei Frösche, eine Schlange, „fünf mal die 18“
  { laden: 'shopKiosk', t: 'eine gemischte Tüte', c: 'Adam: „Wer hat jetzt mitgerechnet?“ Ich nicht, ich war noch bei den weißen Mäusen 🐭🍬😂', q: 'ul7OBS7nqoM?t=7311 ul7OBS7nqoM?t=7400' },
  { laden: 'shopKiosk', ort: 'Zürich', t: 'eine teure Schokolade', name: 'Teure Schokolade', preis: 9, c: 'Was sie kostet, musste er raten: erst 7,50 Franken, dann 8. Es waren 9 🍫😂', q: 'O5l2BqdxN4k?t=493' },
  { laden: 'shopBooks', t: 'eine Frosch-Postkarte', c: '„Etwas, was ich nicht vermutet hätte als Einkauf bei der Leipziger Buchmesse“ 🐸', q: 'm6b4QakM_kM?t=795' },
  // eine Geschäftsidee von der Buchmesse, weil ein Freund seine Bücher nur für den Schrank kauft
  { laden: 'shopBooks', t: 'ein Buch, innen leer', c: '„Bücher, die innen leer sind, aber einfach eine schöne, schöne Bücherwand haben“ 📚', q: 'm6b4QakM_kM?t=604' },
  // auf der Buchmesse in Frankfurt, nach den ersten Seiten: „Weil wenn das so weitergeht, dann ist ja irre lustig“. Der Eigentümer, 27.12.2026: „Warum ist ein Krimi ein Brillenersatz?“ Adam ging es um den ganzen Stapel Bücher: „Ich fühle mich intellektuell“
  { laden: 'shopBooks', t: 'einen lustigen Krimi', name: 'Lustiger Krimi', c: 'Bücher statt Brille, um schlau auszusehen: „Das ist so ein bisschen mein Brillenersatz“ 📚🤓', q: 'er_-avMUSic?t=923 er_-avMUSic?t=938' },
  // am Bahnhof in Montpellier. „… was ja keinen Unterschied macht, weil ich ja dann entsprechend das in die andere Richtung lesen kann“
  { laden: 'shopBooks', t: 'ein kleines Wörterbuch', name: 'Kleines Wörterbuch', c: 'Es ist eigentlich für Franzosen. Adam liest es einfach andersherum 📖😂', q: '5LuiPJK5fo4?t=1388' },
  // 3,76 € sollte es kosten, Adam rundete auf. Am Ende des Streams las er ein Gedicht daraus vor
  { laden: 'shopBooks', t: 'ein altes Gedichtbuch', preis: 4, c: 'Adam über Adam: „großer Poetist“ 📖', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  { laden: 'shopFlowers', t: 'eine Blume ohne Topf', preis: 5, c: 'Adam: „Super, vielen Dank, ich empfehle euch weiter“ 🌼', q: '-G9wmvZePkU?t=786' },
  // Er bot einen 0-Euro-Schein an. „Es ist nichts wert. Also, es ist zum Sammeln.“ Dann gab er zwei Euro
  { laden: 'shopFlowers', t: 'eine Rose', preis: 2, c: 'Erst wollte er mit einem 0-Euro-Schein zahlen: „Ich habe null Euro, ist das okay?“ 🌹😂', q: '_kStNUwezjY?t=368' },
  // aus Heide, damals wirklich ein Mitleidskauf. An seinem eigenen Stand fragte ihn später jemand, was es ist
  { laden: 'shopFlowers', t: 'einen Blumentopf', c: '„Ist das ein Blumentopf oder ist das ein Aschenbecher?“ – „Ja, das weiß ich gar nicht.“ 😂', q: 'jKAoJwmRK3o?t=434' },
  // Er spricht alles nach. Diesen Satz sollte er dem Verkäufer sagen, aber da weigerte er sich
  { laden: 'shopFlowers', t: 'einen Plapperkaktus', c: '„Mach mich billiger, ich koste acht Euro!“ 🌵', q: 'wiki:20.02.2022_Auf_dem_Flohmarkt' },
  { laden: 'shopToys', t: 'ein Rutschauto', preis: 4, c: 'Hupe kaputt, TÜV abgelaufen, dafür einen Euro runtergehandelt 😂', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  { laden: 'shopToys', t: 'sieben Murmeln', preis: 0.5, c: 'Die kommen in seine Kaugummiautomaten, hat er dem Verkäufer erzählt 😂', q: 'wiki:20.02.2022_Auf_dem_Flohmarkt' },
  { laden: 'shopToys', t: 'einen Plüschhund', preis: 5, c: 'Der läuft ihm nach, nur viel zu langsam. Ab in die Bauchtasche 🐕', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  { laden: 'shopToys', t: 'den Riesenflummi', c: 'In einer Messehalle hat er ihn ausprobiert: „Ich stelle mir vor, das bleibt oben kleben …“ 😂', q: 'qprz8VpPekI?t=467' },
  // aus Holz, im Spielzeugladen in Buxtehude: „Diese Verkehrsschilder lasse ich nicht mehr los.“ Nur wegen der Kinder, die morgen dringend welche brauchen, hatte er ein schlechtes Gewissen
  { laden: 'shopToys', t: 'Verkehrsschilder', c: 'Adam: „Da würde ich Leute darauf hinweisen, dass sie zum Beispiel im Parkverbot stehen“ 🚸', q: 'xiTq20NvYaM?t=930 xiTq20NvYaM?t=1032' },
  // am selben Tag. Am Ende standen 95,22 € auf der Quittung: „Ich weiß auch nicht, wie ich jetzt auf einmal auf so viel Geld komme“
  { laden: 'shopToys', t: 'Seifenblasen', preis: 1, c: 'Adam: „Rot und Gelb. Das sind super Farben“ 🫧', q: 'xiTq20NvYaM?t=1159 xiTq20NvYaM?t=1336' },
  { laden: 'shopToys', t: 'zwei Sammelkarten', c: 'Adam: „Ich habe jetzt zwei Karten und fühle mich wie der King“ 👑', q: 'kGGewwvJBLs?t=745' },
  // auf dem Hero Fest in Bern. Der Musiker spielte damit auf Zuruf, was er wollte
  { laden: 'shopToys', t: 'eine Okarina', c: 'Adam zum Musiker: „Dann kann ich 3 Franken Trinkgeld geben und du spielst noch Pippi Langstrumpf“ 🎶', q: 'jrDdSK-KP8A?t=536' },
  // in einer Messehalle in Hannover: „Der kann natürlich richtig rollen, weil der ist wie ein Golfball oder so“
  { laden: 'shopToys', t: 'den 100er-Würfel', c: '„Hi, ich bin Adam, und wir würfeln jetzt mit einem hundertseitigen Würfel“ 🎲😂', q: 'gZIZq9Ia09I?t=1140' },
  // ein Geburtstagsgeschenk, nach einer Liste der Zuschauer
  { laden: 'shopVeg', t: 'drei Bananen', c: 'Und wo ist die Tomate? Die stand auch auf dem Einkaufszettel 🍅😂', q: 'IiaUppeq5as?t=573' },
  { laden: 'shopVeg', t: 'eine Pfeffergurke', preis: 2, c: 'Adam: „Das ist mal eine Gurke“ 🥒', q: 'pgo5rmDcsbI?t=1767' },
  // So heißen Apfelsorten wirklich, gelernt an einem Messestand
  { laden: 'shopVeg', t: 'einen Apfel', c: 'Geflammter Kardinal oder Graue Herbstrenette? So heißen Apfelsorten wirklich 🍎', q: '7EESxS1l9fA?t=882' },
  // Am Obststand in Berlin riet der Chat durcheinander: „Ananas, schält sich easy“, „drei Melonen“. Gekauft hat er am Ende die Birne
  { laden: 'shopVeg', t: 'eine Ananas', c: 'Ein Rat aus dem Chat in Berlin: „Ananas, schält sich easy“ 🍍', q: 'sczCF5oOubM?t=1117' },
  { laden: 'shopVeg', t: 'eine Melone', c: 'In Berlin wollte der Chat, dass er gleich „drei Melonen“ kauft 🍉😂', q: 'sczCF5oOubM?t=1079 sczCF5oOubM?t=1122' },
  // „Kann man eine Birne mit Schale essen? Kann man.“ Die Quittung brauchte er für die Steuer
  { laden: 'shopVeg', ort: 'Berlin', t: 'eine Berliner Birne', c: 'Da sind 7 % Umsatzsteuer drauf. Adam nimmt die Quittung mit 🍐🧾', q: 'sczCF5oOubM?t=1138' },
  // Die Wette: bestellen, ohne dass jemand etwas nachfragt. Es klappte mit einer kleinen Portion mit Ketchup
  { laden: 'shopDoner', t: 'Pommes ohne Rückfragen', c: 'Kleine Portion mit Ketchup, null Rückfragen! 🍟', q: 'wiki:05.02.2022_Tesla-Navi_ferngesteuert' },
  // 15 Stück waren es, in einem Freizeitpark in Japan
  { laden: 'shopDoner', t: 'genau 15 Pommes', c: 'Adam: „Ich habe noch nie so wenig Pommes als Portion Pommes erlebt“ 🍟', q: 'KnjQ5gSVLlI?t=31' },
  { laden: 'shopDoner', t: 'eine große Pommes', c: 'In Dortmund war die Pommes schon bestellt, da schrieb der Chat: Das ist die falsche Bude 🍟😂', q: 'DIw13cxysSs?t=95' },
  { laden: 'shopDoner', t: 'zwei leere Dönerfladen', c: 'Daraus wurde das „Matschbrötchen 2.0“: Schaumküsse in den Fladen, zuklappen, zerdrücken 😂', q: 'JntdW7LG-h4?t=8738 JntdW7LG-h4?t=10721 98W60YgYYrU?t=861' },
  // Der Vorschlag war, Stufe 2 zu essen und dem Chat Stufe 4 zu erzählen
  { laden: 'shopDoner', t: 'Currywurst, Stufe 2', c: '„Ich finde nicht, dass man bei SkylineTV falsche Schärfe bei Currywurst angeben soll“ 🌶️', q: 'raFqj8-ygZ0?t=3874' },
  // zur Karnevalszeit, für zwei Leute, die ihn darum gebeten hatten. Danach wollte er schon weiter: „Ach ja, die Currywurst. Sorry.“
  { laden: 'shopDoner', ort: 'Fulda', t: 'eine Currywurst', c: 'Dabei hatten die beiden nur im Spaß nach der Wurst gefragt: „Das war ein Gag.“ 🌭😂', q: 'SCftwqZKT1U?t=825 SCftwqZKT1U?t=881' },
  // „Das ist gemacht wie Eis, aber es ist aus Eis“
  { laden: 'shopPizza', t: 'ein Pizza-Eis', eis: true, c: 'Adam: „Eis ist ja auch ein interessantes Abendessen“ 😂', q: 'xiTq20NvYaM?t=11989' },
  { laden: 'shopPizza', t: 'eine 99-Cent-Pizza', preis: 1.5, c: 'Adam: „Jetzt steht hier nichts mehr von 99 Cent“ 😂', q: 'kXc8jkQ2MP0?t=179' },
  { laden: 'shopPizza', t: 'eine Pizza Funghi', c: 'Adam: „Auf der Funghi ist ein bisschen Salami, oder?“ 🍕', q: '3B4N3bsBl7s?t=1000' },
  // in Kroatien. Auf dem Weg nach draußen ließ er es „mal ganz kurz versehentlich“ stehen
  { laden: 'shopPizza', t: 'Pizza-Popcorn', c: 'Adam: „Das ist ein Traumpopcorn“ 🍿🍕', q: 'NB2QUngc59o?t=1170' },
  // „Zum Glück haben wir das ja gar nicht mehr“: Vorher flackerte das Bild grün
  { laden: 'shopElectro', t: 'HDMI-Kabel Nummer 6', c: 'Adam: „… weil das sechste Kabel, das ich gekauft habe, ein richtig gutes ist“ 😂', q: 'u8sHNWmPoNY?t=3637' },
  // eine für alle Geräte, um in fremden Schaufenstern die Werbung wegzuschalten
  { laden: 'shopElectro', t: 'eine Fernbedienung', c: 'Die Idee: Werbung in Schaufenstern wegschalten. Nur an die Batterien hat er nicht gedacht 📺😂', q: 'iFPh4Q1aXaY?t=9665 iFPh4Q1aXaY?t=9694' },
  { laden: 'shopElectro', t: 'Megafon-Batterien', c: 'Adam: „Ich habe genau das gleiche Megafon im Auto, aber ohne Batterien“ 📣', q: 'ioMFRR0NN_8?t=430' },
  { laden: 'shopElectro', t: 'USB-Kabel Nummer 10', c: 'Zu Hause warten schon „neun andere Kabel“ 🔌😂', q: 'dEbgyKT-xbo?t=14436' },
  // die Zugangssoftware für Modems, 2022 auf dem Flohmarkt
  { laden: 'shopElectro', t: 'Internet auf CD-ROM', preis: 1, c: 'Adam: „Irgendjemand muss den Müll ja kaufen!“ 💿', q: 'wiki:13.03.2022_Auf_dem_Flohmarkt' },
  // --- am Andenkenstand ---
  // In Basel erzählte er einer Dame von seiner Sammlung, in Timmendorfer Strand kostete ihn 2018 einer 4,95 €
  { laden: 'andenken', t: 'einen Magneten', c: 'Sein Problem: „… die haben zu viel Platz benötigt. Dann habe ich sie in eine Kiste gepackt.“ 🧲📦😂', q: 'lbItN-BYlKE?t=231 wiki:20.12.2018_Timmendorfer_Strand' },
  // von einer Messe, erzählt vor einem Stand mit Socken in Bludenz
  { laden: 'andenken', t: 'bunte Socken', name: 'Bunte Socken', c: 'Mit Zitronen und Kirschen. Die braucht man „als junger Mann“, sagt Adam 🍋🍒🧦', q: 'ynuKJTaPL-g?t=293' },
  // eine Überraschung von seinem Mitreisenden: „Aber da kann ja niemand Nein sagen“
  { laden: 'andenken', ort: 'Funchal', t: 'eine Madeira-Mütze', preis: 7, c: '„Und ich gebe jetzt 7 Euro unnötig aus.“ So kam Adam zu seiner Mütze 🧢😂', q: 'Sj7YzOXpNjc?t=470' },
  // im Touristenladen, als Deko für eine Sendung. Einpacken wollte die Verkäuferin ihn auf jeden Fall
  { laden: 'andenken', ort: 'Bremen', t: 'einen Roland', c: 'Der Ritter vom Bremer Marktplatz. Adam: „… ein richtig großer, schöner Roland“ 😂', q: 'ooln78a8Hw0?t=1894' },
  // --- am Scambetrugsstand: was in der Tüte ist, steht unten (SCAMTUETE) ---
  // An seinem eigenen Stand sagte er: „Kostet aber 20 Euro trotzdem“
  { laden: 'scambetrug', t: 'eine Scambetrugstüte', preis: 20, c: '„Die 20er-Tüte geht eigentlich über 30 los“ 🛍️😂', q: 'qprz8VpPekI?t=1364 H8FS-SJu4rQ?t=20' },
  // --- auf dem Weihnachtsmarkt ---
  // „Ein Stand für Mitleidskäufe“, und er brauchte „dringend für meinen Chat einen Stern“. Die kleinen gab es für 3 €
  { laden: 'weihnachtsmarkt', ort: 'Berlin', t: 'einen kleinen Stern', name: 'Kleiner Stern', preis: 3, c: 'Adam: „Habt ihr den Stern von Bethlehem zufällig?“ ⭐', q: 'rJJsTw6PGz8?t=257' },
  { laden: 'weihnachtsmarkt', ort: 'Berlin', t: 'einen Kinderpunsch', c: 'Genau dieses Gespräch gab es 2022 wirklich, am Stand in Berlin 🧃😂', q: 'rJJsTw6PGz8?t=353' },
  // „Verfügen Sie über sogenannte Ladenhüter? Irgendwas, was Sie nicht verkaufen?“ Nur lange halten sollte es
  { laden: 'weihnachtsmarkt', ort: 'Berlin', t: 'eine Schokobanane', c: 'Bestellt hat er, „was am längsten schon hier rumliegt“ 🍌😂', q: 'rJJsTw6PGz8?t=630' },
  // von einem Schilderstand, „von dem ich nicht glaube, dass da wirklich großer Umsatz ist“, für eine Passantin, die Geburtstag hatte
  { laden: 'weihnachtsmarkt', ort: 'Berlin', t: 'ein hässliches Schild', c: 'Adam: „Wir kommen da sofort dran, weil da keiner steht“ 😂', q: 'rJJsTw6PGz8?t=715' },
  // „Wenn da ungefähr zehn Dinger von denen drin sind, dann kostet halt jedes Ding einfach einen Euro“
  { laden: 'weihnachtsmarkt', ort: 'Bludenz', t: 'zehn Zimtsterne', preis: 10, c: 'Ein Stern, ein Euro: „Du nimmst einfach einen Euro in den Mund und lässt es im Mund zerfließen“ 😋💶', q: 'ynuKJTaPL-g?t=79' },
  // Zwei Fans mussten sich an einer Bude „mit Gewalt“ etwas aussuchen
  { laden: 'weihnachtsmarkt', ort: 'Feldkirch', t: 'einen Teekerzenhalter', preis: 2.5, c: 'Ein Kerzenhalter aus Korken! „Das ist so mit Korken.“ – „Ja, das ist mit Korken.“ 🍾😂', q: 'ynuKJTaPL-g?t=448' },
  { laden: 'weihnachtsmarkt', ort: 'Feldkirch', t: 'drei Schokobananen', c: 'Adam: „Wir kommen eigentlich in der Schokobananen-Mission“ 🍌', q: 'ynuKJTaPL-g?t=548 ynuKJTaPL-g?t=653' },
  // Wer sein Quiz gewann, durfte sich etwas aussuchen. „49 €, das geht auch, oder?“
  { laden: 'weihnachtsmarkt', ort: 'Rüdesheim', t: 'einen Elch', preis: 15, c: 'Hübscher als der Pinguin für 49 €, meint er 🫎😂', q: 'KFcfbK3_UnU?t=888' },
  { laden: 'weihnachtsmarkt', ort: 'Rüdesheim', t: 'ein Lebkuchenherz', c: '„Ein kleines Lebkuchenherz reicht mir auch“, hieß es in Rüdesheim am Stand ❤️', q: 'KFcfbK3_UnU?t=996' },
  // „Hier ist auf einer Seite wirklich schön, die andere Seite …“
  { laden: 'weihnachtsmarkt', ort: 'Rüdesheim', t: 'etwas zum Umklappen', c: 'Adam: „Da kannst du immer deine Stimmung visualisieren, damit jeder Bescheid weiß“ 😊😡', q: 'KFcfbK3_UnU?t=1077' },
  // Bei 8 € fragte er den Chat: „Machen wir bei jedem Zehner voll?“ Es wurde „das schwarze Schaf der Familie“
  { laden: 'weihnachtsmarkt', ort: 'Funchal', t: 'ein schwarzes Schaf', preis: 2, c: 'Adam: „Lass uns auf Krampf noch irgendwas kaufen, was 2 € kostet“ 🐑😂', q: 'aW3LTbZewEs?t=515' },
  { laden: 'weihnachtsmarkt', ort: 'Funchal', t: 'Kopfhörer aus Wachs', preis: 5, c: 'Kopfhörer aus Wachs: kabellos, und der Akku hält ewig 🎧😂', q: 'aW3LTbZewEs?t=500' },
  { laden: 'weihnachtsmarkt', ort: 'Funchal', t: 'Croissant-Ohrringe', preis: 7, c: 'Ohrringe mit Croissants dran, gefunden auf dem Weihnachtsmarkt in Funchal 🥐😂', q: 'aW3LTbZewEs?t=541' },
  // „Das ist wirklich einer der schönsten Weihnachtsmänner, die ich jemals …“ Später verschenkte er ihn
  { laden: 'weihnachtsmarkt', ort: 'Funchal', t: 'einen Weihnachtsmann', c: 'Gehäkelt! Und am Stand ist man wohl „auch zufrieden, wenn das wegkommt“ 🎅😂', q: 'aW3LTbZewEs?t=557 aW3LTbZewEs?t=670' },
  // Spendiert hatte sie jemand aus dem Chat. Auch diese Spende musste Adam versteuern, also wollte er eine Quittung
  { laden: 'weihnachtsmarkt', ort: 'Bochum', t: 'gebrannte Mandeln', preis: 5, c: 'Auf der Quittung steht wirklich: „Fünf Euro erhalten für Mandeln“ 🧾😂', q: 'iuLY_5R3ZRc?t=97' },
  { laden: 'weihnachtsmarkt', ort: 'Timmendorfer Strand', t: 'eine Handvoll Lose', name: 'Eine Handvoll Lose', c: 'Adam: „Da ist eine Losbude, ich muss Lose kaufen“ 🎟️', q: 'wgC-bHSNANk?t=923' },
  // Mehr hatte die Bude nicht mehr. Der Preis ist mit Trinkgeld
  { laden: 'weihnachtsmarkt', ort: 'Gifhorn', t: 'drei Würste', preis: 7, c: 'Adam: „Ich verschenke Wurst, weil der Typ da hinten hat eine Bude mit drei Würsten“ 🌭😂', q: 'wiki:29.11.2018_Gifhorn QFg1HIviH9Q?t=355' },
  // Am Fotoautomaten knipste er Passanten: „Und dann versuche ich, das ganz schnell zu kaufen und denen zu schenken“
  { laden: 'weihnachtsmarkt', ort: 'Magdeburg', t: 'eine Postkarte', preis: 3.5, c: 'Drauf sind Fremde. Adam zu ihnen: „Ich habe eine Postkarte versehentlich mit Ihrem Motiv“ 📸😂', q: 'wiki:13.12.2018_Magdeburg f5Xm8FcgHcM?t=600 f5Xm8FcgHcM?t=664' },
  // Am liebsten hätte er sie alle gekauft: „Da weiß ich gar nicht, wo ich mich entscheiden soll“
  { laden: 'weihnachtsmarkt', ort: 'Nürnberg', t: 'eine Schneekugel', c: 'Adam: „Das ist ja mal die heftigste Schneekugel, die ich seit langem gesehen habe“ ❄️', q: 'Ku4PjFMt8CM?t=612' },
  // entdeckt, während ihm eine Verkäuferin gerade ihre Teelichter erklärte
  { laden: 'weihnachtsmarkt', ort: 'Essen', t: 'Rettich-Mandeln', c: 'Mandeln mit Rettichgeschmack, die gab es 2025 wirklich in Essen 🥜😂', q: 'nhZaoI9wXOE?t=732' },
  { laden: 'weihnachtsmarkt', ort: 'Speyer', t: 'eine Bananenwaffel', c: 'Die ausverkaufte Sorte hätte er gleich selbst von der Preisliste gestrichen 🧇😂', q: '5UPO34y5bkY?t=1241' },
  { laden: 'weihnachtsmarkt', ort: 'Kiel', t: 'einen Waffel-Crêpe', c: '„Waffel in den Crêpe rein“, so hieß 2025 der Stream in Kiel 🧇🥞', q: 'wiki:21.11.2025_Waffel_in_den_Crêpe_rein_-_Weihnachtsmarkt_Kiel' },
];

/**
 * Was in einer Scambetrugstüte steckt (der Besitzer am 24.12.2026: „Scambetrugstüten passen auch zu einem Mitleidskauf“
 * und „Zu der Scambetrugstüte gehört aber auch das Unboxing“): nur Dinge, die in Adams Tüten von 2024 und 2025 und in den
 * Retourentüten von 2026 wirklich drin waren. Mini Adam packt am Stand aus (game/marktkauf.js), am Rand steht t.
 * satz: was Adam beim Auspacken genau zu diesem Ding gesagt hat („…“: Der Satz ging dort weiter) · ding: das Modell
 * (models/mitbringsel.js) · c: was danach jemand im Chat schreibt · zeit: nur in dieser Zeit ist es drin (game/festzeit.js).
 */
export const SCAMTUETE = [
  // aus einer Retourentüte, das erste Ding daraus: „So, das ist 25 Euro Artikel“
  { t: 'ein Headset', ding: 'headset', satz: '… ein komplettes Headset, das geht doch.', c: '25 € wert, 20 € bezahlt. Das ist ja gar kein Scam 🎧😂', q: 'H8FS-SJu4rQ?t=33' },
  // aus derselben Tüte: „das Gegenteil von einem iPhone“
  { t: 'eine Tischdecke', ding: 'tischdecke', satz: '… es ist eine Tischdecke.', c: '„Ja, und wie immer können wir jetzt sagen, damit haben wir nicht gerechnet“ 😂', q: 'H8FS-SJu4rQ?t=144' },
  { t: 'ein Hochglanzreiniger', ding: 'reiniger', satz: '… damit können wir die Kamera sauber machen.', c: 'Endlich, die Kamera hat es nötig 📷✨😂', q: 'H8FS-SJu4rQ?t=123' },
  // online teurer gekauft, als die ganze Tüte kostete
  { t: 'ein Zauberstab', ding: 'zauberstab', satz: 'Also der Stab an sich ist schon der übelste Scambetrug.', c: 'Ein Zauberstab! Simsalabim, 20 € verschwunden 🪄😂', q: 'jKAoJwmRK3o?t=165' },
  // (die Tüten verkaufte er im April. Im Spiel kommt sie nur im Advent, wie aller Weihnachtsschmuck)
  { t: 'eine Weihnachtskugel', ding: 'weihnachtskugel', zeit: 'advent', satz: 'Also ich feiere irgendwie kein Weihnachten.', c: 'Eine Kugel ohne Baum. Und ohne Weihnachten 🎄😂', q: 'jKAoJwmRK3o?t=215' },
  { t: 'eine Pappkrone', ding: 'krone', satz: 'Ich bin da auf der TwitchCon noch irgendwie eine Stunde damit rumgerannt.', c: 'Alle verbeugen, König Mini Adam hat eine Krone 👑😂', q: 'qprz8VpPekI?t=80' },
  { t: 'ein LED-Streifen', ding: 'ledstreifen', satz: 'Das war im Retourenautomat und das spricht dann damit für sich.', c: 'Den hat schon mal jemand zurückgeschickt 💡😂', q: 'qprz8VpPekI?t=325' },
  // „Sozusagen ein Verpackungsscam“
  { t: 'eine Riesenbox mit Minifigur', ding: 'riesenbox', satz: 'Es ist eine große Box …', c: '… und drin steht eine winzige Figur 📦🤏😂', q: 'qprz8VpPekI?t=329' },
  // „Das ist eines der ganz wenigen Sachen, wo ich nicht wusste, was das überhaupt zu bedeuten hat“
  { t: 'irgendwas', ding: 'irgendwas', satz: 'Warum ist es da? Was will es hier?', c: 'Es ist … ja, was ist es denn? 🤔😂', q: 'qprz8VpPekI?t=71' },
  // Adam empfahl sie zum Keksebacken
  { t: 'eine Eiswürfelform', ding: 'eiswuerfelform', satz: 'Oh, der Chat korrigiert, das ist für Eiswürfel.', c: 'Er wollte damit Kekse backen! Das geht höchstens im Tiefkühlfach 🧊😂', q: 'qprz8VpPekI?t=415' },
  { t: 'ein Bumerang', ding: 'bumerang', satz: 'Ich wollte den im ganzen Stream ausprobieren …', c: '„… und habe das dann komplett vergessen, dass ich den eingesteckt habe“ 🪃😂', q: 'qprz8VpPekI?t=550' },
  { t: 'eine Tüte in der Tüte', ding: 'tuetentuete', satz: 'Eine Bag in the Bag. Allerdings ist da gar nicht so viel drin.', c: 'Zwei Tüten zum Preis von zwanzig Euro 🛍️🛍️😂', q: 'qprz8VpPekI?t=1035' },
  // aus dem Greifautomaten
  { t: 'ein unbekannter Bär', ding: 'baer', satz: 'Ein unbekannter Bär.', c: 'Jetzt kennen wir ihn. Hallo, Bär! 🧸❤️', q: 'qprz8VpPekI?t=1164' },
  // das Geschenk von einer Stadtführung in Chemnitz
  { t: 'ein Spülmittel aus Chemnitz', ding: 'spuelmittel', satz: 'Und da ich zu viel Spülmittel eh zu Hause habe …', c: 'Jetzt hat Mini Adam auch zu viel Spülmittel 🧼😂', q: 'qprz8VpPekI?t=1175' },
  // von der CAGGTUS in Leipzig, auf der Adam im Jahr davor schon Tüten verkauft hatte (gesprochen: Kaktus)
  { t: 'ein fröhlicher Kaktus', ding: 'kaktus', satz: '… einen fröhlichen Kaktus von der Kaktus. Von der Messe Kaktus.', c: 'Der lacht, weil er weiß, was die Tüte gekostet hat 🌵😂', q: 'qprz8VpPekI?t=849' },
  // „Boah, geil, Alter“, sagte der Käufer
  { t: 'ein einziges Bonbon', ding: 'bonscher', satz: 'Aber Scambetrug muss Scambetrug sein. Deswegen ist hier einmal ein Bonscher.', c: 'Ein Bonscher, das ist ein Bonbon. Also genau eins, für 20 € 🍬😂', q: 'qprz8VpPekI?t=1369' },
];

/** Was der Chat ruft, bevor die Scambetrugstüte aufgeht. */
export const SCAM_DAVOR = [
  // „Edel verpackt“, hieß es dann
  { t: '„Wollen wir mal aufmachen?“ Jaaa! 🛍️👀', q: 'jKAoJwmRK3o?t=170' },
  { t: '„… aber es kann auch sein, dass da nicht viel drin ist und so.“ 😂', q: 'jKAoJwmRK3o?t=239' },
  // auf der Tüte steht ja „Scam“
  { t: '„Richtig, genau. Steht ja drauf, was drin ist.“ 😂🛍️', q: 'jKAoJwmRK3o?t=246' },
  // am Stand mit den Retourentüten
  { t: '„Ja, also wir wissen selber nicht, was drin ist.“ 🤷😂', q: 'H8FS-SJu4rQ?t=86' },
  { t: 'Unboxing! Unboxing! 🛍️👀', q: 'spiel' },
  { t: 'Aufmachen! Aufmachen! 🛍️🥳', q: 'spiel' },
];

/** Was der Chat nach dem Auspacken einer Scambetrugstüte ruft, gleich was drin war. Alles von Adams Ständen. */
export const SCAM_DANACH = [
  { t: '„Viel Spaß mit dem Scam!“ 😂', q: 'jKAoJwmRK3o?t=1055' },
  { t: '„Lasst euch bald wieder scammen!“ 😂🛍️', q: 'jKAoJwmRK3o?t=1058' },
  // eine Käuferin und Adam
  { t: '„Also ich fühle mich nicht betrogen und nicht gescammt.“ – „Das ist schade.“ 😂', q: 'jKAoJwmRK3o?t=582' },
  { t: '„Viel Spaß mit deiner Scambetrugstüte!“ 🛍️', q: 'qprz8VpPekI?t=594' },
  { t: '„Kostet aber 20 Euro trotzdem“ 💶😂', q: 'qprz8VpPekI?t=1364' },
];

/**
 * Was Adam zu Mitleidskäufen gesagt hat, so zitiert es der Chat: vor dem Bezahlen (wann: 'vor', auf dem Weihnachtsmarkt,
 * solange Mini Adam noch aussucht) oder danach, in jedem Laden und an jeder Hütte. Was der Chat sonst noch ruft und
 * jubelt, steht in data.js GAGS.mitleid.
 */
export const MITLEID_CHAT = [
  // vor einer Tombola auf einer Messe in Düsseldorf: drei Lose für fünf Euro
  { wann: 'vor', t: '„Chat, da können wir nicht Nein sagen, oder?“ 😂', q: 'c5ParSIlrFY?t=149' },
  // in einem riesigen Kaufhaus in Japan, vor lauter Automaten
  { wann: 'vor', t: '„Hier schreien einige Sachen wirklich nach ein paar Mitleidskäufen.“ 🛍️', q: 'qB0bojQho3Y?t=631' },
  // an einem Stand auf der TwitchCon in Rotterdam
  { wann: 'vor', t: '„Ja komm, einen kleinen Mitleidskauf können wir noch machen.“ 🛍️', q: 'QtIUi7hYbXo?t=455' },
  // In der Schweiz sollte er etwas für 30 Franken kaufen. „Ich war da bisher immer ganz durchsetzungsstark“
  { wann: 'vor', t: '„Aber jetzt gerade fange ich auch an zu zweifeln an meinem Nein.“ 😂', q: 'lbItN-BYlKE?t=336' },
  // in einem Ein-Dollar-Laden in Vancouver. Und zwar „diese hässliche Matte“
  { wann: 'vor', t: '„Mitleidskauf? Okay, da hätte ich schon etwas in Aussicht.“ 👀🛍️', q: '01MnQ0igURQ?t=516' },
  // bei einem Künstler auf einer Einkaufsmesse in Hannover. „Und dann fiel mir ein, dass es dann vielleicht auch außerhalb meines Preissegments ist“
  { wann: 'vor', t: '„Ja, ich habe auch gerade überlegt, ob wir einen Mitleidskauf machen.“ 🤔🛍️', q: 'hhPOoKabqu0?t=1494' },
  // in Texas fragte er den Chat. In dem Laden war „glaube ich schon ein paar Tage lang keiner gewesen“
  { wann: 'vor', t: '„… was sagt ihr? Mitleidskauf?“ 👀🛍️', q: '72rvW29AtHM?t=581' },
  // in Bergen, in „Europas kuriosestem Laden“, vor einem alten Bild der Stadt: „leicht Kaffeefleck, aber gut“
  { t: '„Ich glaube, ich habe so einen Mitleidskauf noch nie so sehr gefühlt.“ 😂❤', q: 'XRwjv__9TuI?t=4953' },
  // an einem Automaten mit Sachen aus der Werkstatt eines sozialen Projekts. Danach sah er, was es wirklich kostet: 3,80 €
  { t: 'Freiburg 2022: „Aber komm, Mitleidskauf, hier die vier Euro.“ 😂', q: 'tuHA0o8rMTY?t=666' },
  { t: 'Warum ein Mitleidskauf? Adam: „damit die denken, dass das Erfolg hat“ 😂', q: 'tuHA0o8rMTY?t=673' },
  // auf einem Markt in Armenien: Bezahlt hatte er schon, nur eingesteckt noch nicht
  { t: '„Man darf beim Mitleidskauf nicht vergessen, das wieder mitzunehmen.“ 😂', q: 'scseaZ5VoeQ?t=446' },
  // an einem Kiosk in Köln, nach einer langen Wunschliste aus dem Chat
  { t: '„Ich kaufe immer gerne ein, damit die Leute auch ein bisschen Geld verdienen.“ ❤', q: 'BV_iYYq7ErE?t=352' },
  // auf der Leipziger Buchmesse, an einem kleinen Stand
  { t: '„Ja, ich kaufe immer lieber bei kleinen Händlern.“ ❤🛍️', q: 'm6b4QakM_kM?t=1482' },
  { t: 'Warum beim kleinen Händler? „Individuelle Betreuung, kommt sofort dran, keine Schlange.“ 😄', q: 'm6b4QakM_kM?t=1484' },
  // Texas, März 2024: „Das ist jetzt der Grund, warum ich nicht mehr drauf hören werde, wenn ihr Mitleidskauf in den Chat schreibt.“ Ein Jahr später hieß ein Video „ALLES auf ARMENISCHEM MARKT GEKAUFT“
  { t: 'Adam wollte nicht mehr drauf hören, wenn wir „Mitleidskauf“ schreiben. Hat super geklappt 😂', q: '72rvW29AtHM?t=1096' },
];

/**
 * Beim Mitleidskauf hat der Chat abgestimmt (game/kaufwahl.js), und Mini Adam hat etwas anderes genommen: So enttäuscht ist er
 * dann (der Eigentümer, 26.12.2026: „Wenn man etwas anderes wählt, als der Chat, wird aber der Chat enttäuscht“). {t} und {n}
 * sind, was der Chat wollte („eine Zuckerwatte“, „Zuckerwatte“), {d} ist, was es stattdessen gab („Eine Pizza Funghi“).
 */
export const MITLEID_GEGEN = [
  // Ravensburg und Weingarten 2017: Der Chat wollte ein Lebkuchenherz mit einem ganz anderen Spruch
  { t: '2017 war es ein Lebkuchenherz: „Wie bitte, der Chat ist enttäuscht wegen des falschen Herzes?“ 💔', q: 'EDj1s8gKIN8?t=2493' },
  { t: 'Adam: „Ich glaube, es ist egal, was man kauft, die Leute interpretieren alles hinein“ 😂', q: 'EDj1s8gKIN8?t=2525' },
  // zwei Titel: New York 2019, wo der Chat über Adams Bart bestimmte, und eine Messe in Leipzig 2023
  { t: '„Das passiert, wenn IHR bestimmt“, hieß mal ein Video. Jetzt bestimmen wir, und nix passiert 😤🗳️', q: 'SbzzvDXGKXI?t=201' },
  { t: '„Der Chat entscheidet was ich kaufe“, stand mal über einem Video. Lang ist’s her 😢', q: '11-kviu62hQ?t=0' },
  // schrieb jemand im Chat, als bei der Aufstiegsfeier in Kiel statt des Busses nur die Mannschaft kam
  { t: 'So enttäuscht war der Chat, als in Kiel nur die Mannschaft kam: „Wir wollten den Bus sehen“ 😢', q: 'AtOnP6baL8c?t=934' },
  { t: 'Wir wollten doch {t} 😢', q: 'spiel' },
  { t: 'Und ich hatte mich so auf {t} gefreut 😭', q: 'spiel' },
  { t: 'Und wofür haben wir jetzt abgestimmt? 🗳️😤', q: 'spiel' },
  { t: 'Team {n} ist raus 💔', q: 'spiel' },
  { t: 'Gewählt hatten wir was anderes 😤🗳️', q: 'spiel' },
  { t: 'Nächstes Mal bitte {t} 🙏', q: 'spiel' },
  { t: '{d}?! Dafür hatten wir nicht gestimmt 😂😭', q: 'spiel' },
  { t: 'Ich zähle nochmal nach. Doch, {t} hatten wir gewählt 🗳️😢', q: 'spiel' },
  { t: 'Schade Schokolade, Mini Adam 🍫😢', q: 'spiel' },
];
/** … und so freut er sich, wenn Mini Adam nimmt, was er wollte: eine Zeile gleich nach der Entscheidung. */
export const MITLEID_FUER = [
  // Seattle 2021 und das Hero Fest in Bern 2022
  { t: '„… und lassen jetzt euch mal wieder entscheiden.“ Und er macht es wirklich ❤🗳️', q: '5ByMA-cwhyk?t=547' },
  { t: '„Ich lasse den Chat mal entscheiden. Das ist immer die beste Idee.“ 🗳️😎', q: 'kGGewwvJBLs?t=409' },
  { t: 'Er hört auf uns! 🥳🗳️', q: 'spiel' },
  { t: 'Der Chat hat gesprochen 🗳️😎', q: 'spiel' },
  { t: '{n}! Genau so haben wir gewählt ❤', q: 'spiel' },
  { t: 'Es gibt wirklich {t}! 🥳', q: 'spiel' },
];

/**
 * Hat der Spieler nichts genommen, kauft Mini Adam nichts (der Eigentümer, 27.12.2026: „Wenn beim Mitleidskauf nichts gewählt
 * wird, wird auch nichts gekauft“). Er konnte sich dann nicht entscheiden, und genau das sagt er den Zuschauern, bevor er wieder
 * einsteigt … (mehrere: passt nur, wenn es mehr als eine Sache gab)
 */
export const NICHTS_SATZ = [
  // Berlin 2023, Beratung am Stand für Airbrush: „Lieber so Badass oder lieber Flower Power?“
  { t: 'Oh, da kann ich mich immer nicht entscheiden.', q: 'Ogd5pVtmQRU?t=1147' },
  // Berchtesgaden 2017: In der Abstimmung über das nächste Ziel lagen eine Kneipentour und Köln vorn, und er wäre auch gern in Krakau geblieben
  { t: 'Ich kann mich nicht entscheiden, das ist so schwierig.', q: 'jn-wmgW15JA?t=6308' },
  // Augsburg 2017: Ein Zuschauer hatte ihm 15 Euro fürs Essen geschickt
  { t: 'Jetzt weiß ich gar nicht, was ich nehmen soll.', q: 'EX5z_mABKS4?t=649', mehrere: true },
  // New York 2024, an der Theke mit den Donuts
  { t: 'Ich bin ja komplett überfordert. Das ist zu viel Auswahl.', q: 'Ww0mdnYFp9E?t=726', mehrere: true },
];
/** … und das schreibt der Chat dazu. Enttäuscht ist er nicht, er hat ja auch nichts Falsches bekommen. */
export const NICHTS_CHAT = [
  // Münster 2018, die Frage kam aus dem Chat. Weiter ging es so: „Die beantworte ich nicht. Ich kann mich nicht entscheiden.“
  { t: 'Kennen wir! „Bananensaft oder Tic Tacs?“ – „Das ist eine sehr schwierige Frage.“ 😂', q: 'v7vaRUgBeNw?t=887', mehrere: true },
  // Wolfsburg 2018, nach einem Rundgang durchs Outlet: „… dadurch, dass wir jetzt hier nichts gekauft haben.“
  { t: 'Nichts gekauft? „Da haben wir schon eine Menge Geld gespart“ 💸😄', q: '6d8w-vcrk18?t=3539' },
  // die Donuts in New York: Wer zu viel Auswahl hat, sagt seltener Ja, „als wenn man nur so zwei oder drei Sachen hat“
  { t: 'Zu viel Auswahl? Adam: „Es gibt ein psychologisches Phänomen dafür.“ 🤓😂', q: 'Ww0mdnYFp9E?t=728', mehrere: true },
  { t: 'Wir hätten schon gewusst, was 😂🗳️', q: 'spiel', mehrere: true },
  { t: 'Und dafür haben wir extra abgestimmt 😂🗳️', q: 'spiel', mehrere: true },
  { t: 'Alles genau angeschaut und dann nichts gekauft. Auch schön 😄', q: 'spiel', mehrere: true },
  { t: 'So nah dran am Mitleidskauf 😅🛍️', q: 'spiel' },
  { t: 'Am Tresen haben sie sich schon so gefreut 🥲', q: 'spiel' },
  { t: 'Vielleicht klappt es beim nächsten Mal 🛍️😄', q: 'spiel' },
];

/** Der Name der Ware e, wie er auf einem Schild stünde: „Zuckerwatte“, nicht „eine Zuckerwatte“ (name, wo das nicht reicht). */
export const warenname = (e) => e.name ?? e.t.replace(/^(einen|einem|eine|ein|einmal|den|die|das) /, '').replace(/^./, (c) => c.toUpperCase());

/** Was Mini Adam auf Wunsch eines Zuschauers durchs Megafon ruft (gekaufte Aktion). */
export const MEGAFON = [
  { t: 'Achtung, Achtung! Der Chat wünscht allen eine gute Fahrt!', q: 'spiel' },
  { t: 'Hier spricht Mini Adam. Bitte einmal freundlich winken!', q: 'spiel' },
  { t: 'Durchsage vom Chat: Wer einen Brunnen sieht, bitte hupen!', q: 'spiel' },
  { t: 'Achtung! Hier fährt ein Plüschmann. Bitte nicht streicheln!', q: 'spiel' },
  // Der Tesla war voller Konfetti, und die Suche nach einer Tankstelle mit Staubsauger zog sich. Also fragte Adam die Öffentlichkeit
  { t: 'Achtung, Achtung! Hat hier jemand einen Staubsauger?', q: 'wiki:05.02.2022_Tesla-Navi_ferngesteuert' },
  // aus einer Rikscha, quer durch eine Messe: „Ich will ja auch den Handel ankurbeln“
  { t: 'Alle Produkte links und rechts heute 80 Prozent Rabatt!', q: 'qh-Zzls5w5k?t=45' },
  // dieselbe Rikscha, jetzt an den Spieltischen vorbei
  { t: 'Meine Damen und Herren, bitte würfeln Sie auf Humor!', q: 'qh-Zzls5w5k?t=135' },
];
