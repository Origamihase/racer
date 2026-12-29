import { ANDENKEN_NORDEN } from './data-andenken-norden.js';
import { ANDENKEN_UEBERSEE } from './data-andenken-uebersee.js';
import { ANDENKEN_SUEDEN } from './data-andenken-sueden.js';
import { ANDENKEN_NORDWEST } from './data-andenken-nordwest.js';
import { ANDENKEN_SUEDWEST } from './data-andenken-suedwest.js';
import { ANDENKEN_KLEINORTE } from './data-andenken-kleinorte.js';
import { ANDENKEN_KLEINORTE2 } from './data-andenken-kleinorte2.js';
import { ANDENKEN_KLEINORTE3 } from './data-andenken-kleinorte3.js';
import { ANDENKEN_WECHSEL } from './data-andenken-wechsel.js';

// Kleine Fundstücke aus den Streams. 'name' ist das gebaute Stück im Ortsplan.
// Erst beim Heranfahren an dieses Stück kommt der Satz im Chat (stream.js).
export const ANDENKEN = {
  // belegt: sczCF5oOubM (Berlin 21.01.2017) 1:23:38
  Berlin: { name: 'benchSofa', satz: 'Wir haben mit Adam die Bänke gezählt. Zählt das rote Sofa auch? 🛋️' },
  // belegt: 0HELCCdt_1w (Graz 14.09.2017) 7:28 und 12:32 (Bilanz 16:40)
  Graz: { name: 'schirmstaender', satz: 'An einem einzigen Regenabend in Graz gingen Adam gleich zwei Schirme kaputt. ☔' },
  // belegt: hwIbo9D8WAI (Gifhorn 10.05.2018) 25:55
  Gifhorn: { name: 'hundeplatz', satz: 'Vor der Großfamilie gibt es laut Adam sogar „einen Parkplatz für Hunde“ 🐶' },
  // belegt: H-UyQWIEqDo (Augsburg 02.11.2017) 10:15 und 10:22
  Augsburg: { name: 'platzkatze', satz: 'Mitten im Ratschlag lief hier eine Katze durchs Bild. Erst mal die Katze begrüßen! 🐈' },
  // belegt: y5eaT0EBdb0 (Hannover 17.12.2022) 1:04 und 1:24
  Hannover: { name: 'messedrache', satz: 'Auf der Messe in Hannover hatte Adam den Drachen im Arm. Jetzt hat der selbst die Fernsteuerung! 🐉' },
  // belegt: MxbZsz6V8Lo (Köln 27.09.2023) 8:33
  Köln: { name: 'doppelinterview', satz: 'Zwei Mikrofone, zwei Interviews. In Köln sind Adam die beiden durcheinandergeraten. 🎤' },
  // belegt: jKAoJwmRK3o (Leipzig 07.04.2024) 22:06
  Leipzig: { name: 'kaktusbanane', satz: 'Wisst ihr noch die Frage am Leipziger Messestand? Was ruft eine Banane, wenn sie sich am Kaktus sticht? 🍌' },
  // belegt: rLplHgzMCDk (Hamburg 11.05.2024) 3:58
  Hamburg: { name: 'waschroller', satz: 'So ein winziger Roller beim Hafengeburtstag! Adam hat sich gefragt, ob der zu heiß gewaschen wurde. 🛴' },
  // belegt: 7jWGNa7FQm0 (Bern 15.10.2022) 9:15 (Rückgabe 10:55)
  Bern: { name: 'lanwagen', satz: 'Auf der LAN-Party in Bern standen ganze Einkaufswagen voller Getränke. Wer hat noch Durst? 🛒' },
  // belegt: b2M-VPNCCEk (Konstanz 18.05.2017) 7:38
  Konstanz: { name: 'siebenfalter', satz: 'Wie an der Wand bei der Apotheke in Konstanz. Kriegen wir alle sieben Schmetterlingsfarben zusammen? 🦋' },
  // belegt: XRwjv__9TuI (Stavanger 04.05.2023) 2:10:35
  Stavanger: { name: 'tomatenfoto', satz: 'In der Werkstatt in Stavanger hat eine Kamera alle halbe Stunde zwanzig Tomatenpflanzen vermessen. 📷' },
  // belegt: G0QXAtFdkSM (Nürnberg, Spielwarenmesse 31.01.–01.02.2025) 8:54
  Nürnberg: { name: 'ladekatze', satz: 'Auf der Spielwarenmesse hieß es, die Roboterkatze sei müde. Pssst, sie lädt gerade. 💤' },
  // belegt: pybrIitrUk8 (Stuttgart 27.07.2017) 3:07:32
  Stuttgart: { name: 'flugpizza', satz: 'Im Stuttgarter Karaokebistro hat Adam die fliegenden Pizzen wörtlich genommen. Landeplatz frei? 🍕' },
  // belegt: nDh92KoOLdU (Erfurt 06.04.2017) 46:44
  Erfurt: { name: 'dreiMinuten', satz: 'Hat die Waschmaschine einen Bewegungssensor? Jedes Mal, wenn Adam nachschaut, sind es noch drei Minuten. 🧺' },
  // Ab hier die zweite Reihe (kit/ortsstuecke-2.js).
  // belegt: uhSYD9Nwb7w (Saarbrücken 04.01.2018) 1:41:29, 3:44:22 und 4:00:25
  Saarbrücken: { name: 'kuechenwaage', satz: 'Wettessen in Saarbrücken, und Adams Waage lief mit. Jemand nascht Melone: „Zieh 2 Gramm ab“ 🍉' },
  // belegt: UpscqyLN138 (Kapstadt 20.01.2018) 2:38:07
  Kapstadt: { name: 'standortplan', satz: 'Den Standortpunkt auf dem Plan am Hafen konnte man abziehen. Jetzt sind wir laut Karte im Meer 📍' },
  // belegt: CcC1Kzms8r4 (Magdeburg 03.05.2018) 40:47 und 48:59
  Magdeburg: { name: 'nasseHose', satz: 'Erst durch den Brunnen in Magdeburg gerannt, dann gewundert. Adams Hose braucht noch etwas 👖' },
  // belegt: qZpPanLJ5TY (Torfhaus 07.12.2017) 14:14
  'Clausthal-Zellerfeld': { name: 'sturmtuch', satz: 'Oben in Torfhaus musste Adam sein Taschentuch nur in die Luft halten. Aufgeklappt hat es der Sturm 🌬️' },
  // belegt: iFPh4Q1aXaY (Ingolstadt 15.03.2018) 1:10:06 und 1:13:01
  Ingolstadt: { name: 'absperrkette', satz: 'Wer steht länger auf der Absperrkette? In Ingolstadt blieb die Uhr bei „3,5 Sekunden“ stehen ⏱️' },
  // belegt: R3Z_xuWR_9w (Bielefeld 15.02.2018) 11:03
  Bielefeld: { name: 'strandkorb', satz: '„Das ist ein Strandkorb“, mitten in Bielefeld! Da waren wohl die anderen Requisiten alle 🏖️' },
  // belegt: AFPJAWJTuzs (Wilhelmshaven 07.09.2017) 38:32 bis 38:42
  Wilhelmshaven: { name: 'kaesetisch', satz: 'Der Tisch in Wilhelmshaven wackelte. Adams Lösung: „Käse drunter legen“ 🧀' },
  // belegt: jn-wmgW15JA (Berchtesgaden 26.10.2017) 24:34
  Berchtesgaden: { name: 'schweinebank', satz: 'Wer hat die Bank in Berchtesgaden kaputt gemacht? Adam schwört auf ein Mastschwein 🐷' },
  // belegt: Z273llf3ERk (Lahnstein 30.11.2017) 3:58:27
  Lahnstein: { name: 'inlineskates', satz: 'Die Inlineskates am Brunnen gehören wem? Egal, liegen lassen. Weil „in Lahnstein nichts wegkommt“ 🛼' },
  // belegt: u8sHNWmPoNY (London 08.03.2018) 50:33 und 56:24
  London: { name: 'boxrucksack', satz: 'In London kam die neue Lautsprecherbox in den Rucksack, auf voller Lautstärke. Ohren zu! 🔊' },
  // belegt: f1jqNVUH5Co (Potsdam 22.03.2018) 1:46:50 und 1:54:18
  Potsdam: { name: 'konfettihaufen', satz: 'Konfetti mit Visitenkarte garniert ist kein Müll. „Ein Aufsteller ist es.“ Potsdam weiß Bescheid 🎊' },
  // belegt: dEbgyKT-xbo (Danzig 16.11.2017) 4:29 und 5:01
  Danzig: { name: 'mobilerBrunnen', satz: 'An der Klorolle drehen, und mit Glück spritzt es. Für den Chat in Danzig war das ein mobiler Brunnen 🚽' },
  // Ab hier die dritte Reihe (kit/ortsstuecke-3.js).
  // belegt: puFlEtgZFv4 (Braunschweig 24.08.2017) 47:56 bis 48:12
  Braunschweig: { name: 'schiefefenster', satz: 'Am bunten Haus in Braunschweig ist jedes Fenster anders. Der Fensterputzer braucht eine Leiter 🧽' },
  // belegt: -o6f2Zr1xNM (Lüneburg 17.08.2017) 1:06:06 und 1:49:53
  Lüneburg: { name: 'farbfenster', satz: 'Zwei Farbbeutel am Hotelfenster in Lüneburg, und dann haben 250 von uns Adam beim Putzen zugesehen 🎨' },
  // belegt: ul7OBS7nqoM (Dortmund 26.01.2017) 3:12:16
  Dortmund: { name: 'dartkleingedrucktes', satz: 'Vor dem ersten Pfeil wollte Adam in Dortmund „erstmal die AGB lesen“. Sie gehen bis zum Boden 🎯' },
  // belegt: xiTq20NvYaM (Buxtehude 15.06.2017) 3:12
  Buxtehude: { name: 'nietenlok', satz: '„Der berühmte Nietenzähler“ aus dem Modellbahnladen in Buxtehude ist da. Eine Niete hat er schon 🔍' },
  // belegt: 9W-j7EIyuj4 (Coburg 23.01.2017) 14:17
  Coburg: { name: 'spiegelkamera', satz: 'Der Kameramann lief in Coburg die ganze Zeit rückwärts. Dafür braucht die Kamera Außenspiegel 🎥' },
  // belegt: M79r0QA5ZJU (Bad Kreuznach 03.08.2017) 2:29:52
  'Bad Kreuznach': { name: 'golftunnel', satz: 'Beim Minigolf in Bad Kreuznach kam der Ball ewig nicht heraus. Jetzt sieht man, wie lang der Tunnel ist ⛳' },
  // belegt: elqhzjupvdU (Weeze, San Hejmo 19.08.2023) 7:26 bis 7:37
  Weeze: { name: 'schildschild', satz: 'In Weeze sollte Adam ein Schild bemalen. Draufgeschrieben hat er „Schild“, zum Ende hin leicht schief 🖌️' },
  // belegt: GRBA3CXbrhk (Koblenz 31.05.2018) 1:31:29
  Koblenz: { name: 'stresskeks', satz: 'Beim Eis in Koblenz musste der Keks zuerst weg, der hat Adam gestresst. Er guckt immer noch so 🍪' },
  // belegt: th6np8QXaNY (Soltau 20.07.2017) 2:14:23 bis 2:14:29
  Soltau: { name: 'billardparker', satz: 'Falschparker am Billardtisch in Soltau! Und dann wird Adams Gerät auch noch abgeschleppt 🎱' },
  // belegt: p99TA1oYoVY (Krakau 27.11.2017) 1:07:01 und 1:08:20
  Krakau: { name: 'kutschpreis', satz: 'Verstanden hatte Adam 30 Zloty. Bei der Kutsche in Krakau fehlte da leider eine Null 🐴' },
  // belegt: DpMZB71JMDM (Reihen bei Sinsheim 27.04.2017) 1:12:00, 1:31:45 und 1:36:52
  'Sinsheim - Reihen': { name: 'papierschiff', satz: 'Floß oder Schiff? Adam hat es bei Sinsheim aus seinem Ablaufplan gefaltet und sagt: „ich habe es gebaut“ ⛵' },
  // belegt: raFqj8-ygZ0 (Dresden 13.04.2017) 22:47
  Dresden: { name: 'vierupdate', satz: 'Vier gewinnt in Dresden ist aufgebaut. Laut Adam muss nur noch das Software-Update durchlaufen 🔴' },
  // belegt: yuyxIz-n-ik (Düsseldorf 09.01.2025) 9:11 bis 9:27
  Düsseldorf: { name: 'baerchenpflanze', satz: 'Thymian mit Grapefruit! In Düsseldorf hatte Adam das Gefühl, da wächst eine Pflanze aus Gummibärchen 🌱' },
  // belegt: CwcATwClfWg (Bamberg 31.08.2017) 1:20:55 und 1:28:45
  Bamberg: { name: 'entenfenster', satz: 'Der Entenladen in Bamberg war zu. Adam bot am Telefon „20 Euro für eine Ente“, geholfen hat es nicht 🦆' },
  // Ab hier die vierte Reihe (kit/ortsstuecke-4.js).
  // belegt: jSAhkodse5Q (Mainz 30.07.2023) 24:28, 24:37 und 25:01
  Mainz: { name: 'regiestuhl', satz: 'In Mainz wurde ein Regiestuhl verschenkt und gleich wieder eingesammelt. Es fehlte noch die Unterschrift 🎬' },
  // belegt: Kw387jcei5E (Valletta 07.06.2018) 24:15 bis 24:25
  Valletta: { name: 'kartenkatzen', satz: 'Die Katzen in Valletta sind zutraulich, und eine kann Kundenpflege: „sie nimmt die Karte“ 🐈' },
  // belegt: er_-avMUSic (Frankfurt am Main, Buchmesse 21.10.2023) 9:22
  'Frankfurt am Main': { name: 'bandeins', satz: 'Adam hatte nur die Fortsetzung. In Frankfurt kam Band eins dazu, „endlich schließt sich der Kreis“ 📚' },
  // belegt: 3B4N3bsBl7s (Wiesbaden 13.07.2025) 18:07 bis 18:29
  Wiesbaden: { name: 'uhrenautomat', satz: 'Bolivien, Kuba, Argentinien, alles Nieten! Am Automaten in Wiesbaden lernt man wenigstens Flaggen ⌚' },
  // belegt: kXc8jkQ2MP0 (New York City 28.02.2024) 21:53 bis 22:10
  'New York City': { name: 'verdecktewerbung', satz: 'Eine Werbefläche am Times Square, und dann stehen zwei größere davor. Seht ihr den Geburtstagsgruß? 🎂' },
  // belegt: 6d8w-vcrk18 (Wolfsburg 21.06.2018) 3:54
  Wolfsburg: { name: 'linie380', satz: 'Am Bahnhof in Wolfsburg fährt laut Tafel die 380 nach Wolfsburg. Wer steigt mit ein? 🚌' },
  // belegt: --P9hE3NgmM (Essen 06.10.2024) 8:14
  Essen: { name: 'gummibrett', satz: 'Adams Urteil über das Brettspiel in Essen: „ein Spiel mit unfassbar leckeren Gummibärchen“ 🎲' },
  // belegt: EDj1s8gKIN8 (Ravensburg 25.05.2017) 1:28:07
  Ravensburg: { name: 'filmfehler', satz: 'Die Treppe in Ravensburg sind wir doch gerade schon gelaufen! „Voll der Filmfehler“ 🎬' },
  // belegt: N8Bt2GhCdHg (Kiel 21.06.2025) 13:12 bis 13:32
  Kiel: { name: 'handypokale', satz: 'Die Trophäensammlung vom Fahrgeschäft in Kiel: lauter Handys, die nie jemand abgeholt hat 🏆' },
  // belegt: zpNCJGnCemE (Landshut 13.07.2017) 8:27
  Landshut: { name: 'handtuchplatz', satz: 'Muss man in Landshut um sechs Uhr früh ein Handtuch auf die Tribüne legen? Adam hat nachgefragt ⏰' },
  // belegt: yHwhxv_Gzxk (Palma 30.08.2018) 21:00
  Palma: { name: 'baumstrom', satz: 'Auf dem Markt in Palma kam der Strom aus dem Baum. So stellt sich Adam auch einen Livestream vor 🌳' },
  // belegt: t0DozIeITSU (Hameln 09.03.2025) 16:07 bis 16:23
  Hameln: { name: 'reinwachsritter', satz: 'Zu großes Schwert fürs Kind? Manche Väter am Marktstand in Hameln sagen dann: „die wachsen da rein“ 🗡️' },
  // belegt: SCftwqZKT1U (Fulda 12.02.2024) 27:48
  Fulda: { name: 'nesthut', satz: 'Beim Rosenmontagszug in Fulda hat Adam es gesehen: „ein ganzes Vogelnest auf dem Kopf“ 🐦' },
  // Ab hier nach Gegenden, jede in ihrer eigenen Datei.
  ...ANDENKEN_NORDEN,
  ...ANDENKEN_UEBERSEE,
  ...ANDENKEN_SUEDEN,
  ...ANDENKEN_NORDWEST,
  ...ANDENKEN_SUEDWEST,
  ...ANDENKEN_KLEINORTE,
  ...ANDENKEN_KLEINORTE2,
  ...ANDENKEN_KLEINORTE3,
};

/**
 * Welches Stück in diesem Stream am Platz steht. nr: wie viele Streams schon abgerechnet sind (Game.start). Große Städte haben zwei
 * Stücke und zeigen sie abwechselnd, überall sonst bleibt es bei dem einen. Ohne Zufall: Kein Wurf verschiebt den übrigen Stream.
 */
export const andenkenAm = (ort, nr = 0) => (nr % 2 && ANDENKEN_WECHSEL[ort]) || ANDENKEN[ort];
