// Jede Folge BrunnenTV spricht über ihren Brunnen (der Besitzer am 27.11.2026 zum Vorschlag „Jede Folge spricht über
// ihren Brunnen“: „1 und 3 klingen toll“). Seit dem Brunnenpass (world/kit/brunnenpass.js) hat jeder Ort seinen eigenen
// Hauptbrunnen mit Figur, Stein, Fassung und Namen, berühmte Orte ihren echten Brunnen; der Steckbrief (steckbrief.js)
// sagt in einer Zeile, was der Ort ist. Daraus entstehen hier die Sätze einer Folge: Mini Adams Gruß durchs Megafon,
// Zeilen im Chat, OMIs Satz danach und ab und zu ein Zuschauer, der etwas über den Ort weiß.
//
// Der Ruf „Schöner Brunnen!“ bleibt in jeder Folge, wie er ist (der Besitzer, 27.11.: „‚Schöner Brunnen‘ muss wirklich
// immer sein, sonst ist es kein BrunnenTV“) – er steht nicht hier, sondern in data.js SCHOENER_BRUNNEN.
//
// Längen: Ein Gruß (mega) muss vor dem Ruf zu Ende gesprochen sein, mit Mini Adams Stimme also höchstens gut 38
// Zeichen (Game.brunnenMegafon filtert ohnehin, was zu lang ist; tools/brunnentexte-test.mjs prüft, dass jeder Brunnen
// genug passende Grüße hat). OMIs Satz bleibt unter 91 Zeichen wie ihr längster Bordsatz (tools/sicht-check.js LONG).
// Platzhalter: {brunnen} der Name des Brunnens, {ort} der Ort, {stein} der Stein, {n} die Folge.
// Reine Daten und Logik ohne Grafik (läuft unter Node).
import { places } from '../map/graph.js';
import { passOf, STONES } from '../world/kit/brunnenpass.js';
import { profileOf, fountainName, SPECIAL } from '../world/kit/layout.js';

/** Was jede Figur sagen lässt: mega (Gruß durchs Megafon), chat (der Chat dazu), omi (OMIs Satz nach dem Ruf). */
export const FIGUR = {
  bergmann: {
    mega: ['Glück auf, Bergmann!', 'Glück auf! Hier ist BrunnenTV!', 'Schicht im Schacht? Nein: BrunnenTV!'],
    chat: ['Glück auf! ⛏️', 'Der Bergmann hat Feierabend verdient', 'Glück auf, Glück auf! ⛏️⛲', 'Kumpel am Brunnen 😍'],
    omi: ['Ein Bergmann am Brunnen. Endlich mal Wasser, das man nicht abpumpen muss.', 'Glück auf! Die Grubenlampe der Figur leuchtet nicht. Ich habe nachgesehen.'],
  },
  winzer: {
    mega: ['Prost, lieber Winzer! Mit Wasser!', 'Hallo Winzer! Schöne Trauben!', 'BrunnenTV im Weinort, zum Wohl!'],
    chat: ['Der Winzer hat Wasser statt Wein 😂', 'Zum Wohl! 🍇', 'Schorle-Brunnen wann? 🍇💦', 'Trauben am Brunnen, edel'],
    omi: ['Der Winzer hält eine Traube. Ich habe die Trauben gezählt. Essen kann man keine.', 'Dieser Brunnen führt Wasser. Für den Wein ist der Winzer zuständig.'],
  },
  marktfrau: {
    mega: ['Guten Tag, liebe Marktfrau!', 'Was kostet das Wasser, Marktfrau?', 'Frisches Wasser! Hier ist BrunnenTV!'],
    chat: ['Was hat die Marktfrau im Korb? 🧺', 'Zwei Kilo Äpfel bitte 🍎', 'Marktfrau ❤', 'Mitleidskauf bei der Marktfrau! 🛍️'],
    omi: ['Die Marktfrau hat ihren Korb voll. Heute ist Markttag am Brunnen.', 'Ich habe mit der Marktfrau verhandelt. Das Wasser bleibt kostenlos.'],
  },
  moench: {
    mega: ['Grüß Gott, lieber Mönch!', 'Psst! Ganz leise: BrunnenTV!', 'Ein stiller Brunnen. Ein schöner!'],
    chat: ['Der Mönch ist ganz entspannt 🙏', 'Ruhe bitte, hier wird geplätschert 🤫', 'Mönch am Brunnen, sehr friedlich'],
    omi: ['Der Mönch schaut freundlich. Ich glaube, er mag das Plätschern.', 'Hier ist es so ruhig, dass ich meine eigenen Lüfter höre.'],
  },
  kaiser: {
    mega: ['Majestät, hier ist BrunnenTV!', 'Ein Hoch auf den Kaiser! Und Brunnen!', 'Ehre, wem Ehre gebührt: dem Brunnen!'],
    chat: ['Majestät 👑', 'Der Kaiser lässt grüßen', 'Kaiserwetter am Brunnen 👑☀️', 'Verbeugung vor dem Kaiser 🙇'],
    omi: ['Ein Kaiser auf dem Brunnen. Ich habe ihm unseren Stream als Audienz eingetragen.', 'Majestät steht trocken, das Becken ist voll. So soll es sein.'],
  },
  justitia: {
    mega: ['Hohes Gericht, hier ist BrunnenTV!', 'Urteil: Schöner Brunnen!', 'Im Namen des Chats: BrunnenTV!'],
    chat: ['Urteil: ein Brunnen ⚖️', 'Freispruch für den Brunnen! ⚖️💦', 'Die Waage ist im Gleichgewicht', 'Justitia ❤ ⚖️'],
    omi: ['Justitia hält die Waage. Ich habe nachgewogen: Wasser und Chat im Gleichgewicht.', 'Das Urteil des Gerichts: Dieser Brunnen darf weiter plätschern.'],
  },
  neptun: {
    mega: ['Ahoi, Neptun! Hier ist BrunnenTV!', 'Neptun, Herr der Meere: Hallo!', 'Gott des Wassers? Dann richtig hier!'],
    chat: ['Neptun mit Gabel 🔱', 'Der Meeresgott wohnt jetzt hier 🔱💦', 'Neptun, gib mir Wellen 🌊', 'Achtung, Dreizack! 🔱'],
    omi: ['Neptun hält seinen Dreizack. Ich habe gefragt: Er ist für Brunnen zuständig.', 'Der Gott der Meere hat sich für einen kleinen Brunnen entschieden. Gute Wahl.'],
  },
  ritter: {
    mega: ['Edler Ritter, hier ist BrunnenTV!', 'Rüstung glänzt, Wasser plätschert!', 'Hallo Herr Ritter! Schönes Schwert!'],
    chat: ['Ritter am Brunnen ⚔️', 'Der bewacht den Brunnen 🛡️', 'Rüstung poliert? 🛡️✨', 'Stein in den Brunnen werfen! 🪨'],
    omi: ['Der Ritter bewacht den Brunnen. Seit Jahrhunderten keinen einzigen Diebstahl.', 'Ich habe die Rüstung geprüft. Sie ist wasserdicht, im Gegensatz zum Becken.'],
  },
  fischer: {
    mega: ['Petri Heil, lieber Fischer!', 'Was gefangen? Hier ist BrunnenTV!', 'Hallo Fischer! Beißt was?'],
    chat: ['Petri Heil! 🎣', 'Der Fischer hat seinen Fang dabei 🐟', 'Im Brunnen angeln ist verboten 😂', 'Fischbrötchen wann? 🐟'],
    omi: ['Der Fischer hält seinen Fang hoch, das Netz über der Schulter. Im Becken ist nur Wasser.', 'Petri Heil. Ich habe den Fisch der Figur vermessen: ein kapitaler Brocken.'],
  },
  bauer: {
    mega: ['Guten Morgen, lieber Bauer!', 'Hallo Bauer! Gute Ernte heute?', 'BrunnenTV vom Land! Hallo!'],
    chat: ['Bauer am Brunnen, ehrliche Arbeit 🌾', 'Wo sind die Kühe? 🐄', 'Gute Ernte! 🌾', 'Landluft und Brunnen 😍'],
    omi: ['Der Bauer hat die Sense geschultert und eine Garbe im Arm. Wasser gibt es hier reichlich.', 'Ich empfehle diesen Brunnen allen Pflanzen im Umkreis.'],
  },
  nymphe: {
    mega: ['Hallo, liebe Nymphe!', 'Quellnymphe, hier ist BrunnenTV!', 'Was für eine elegante Figur!'],
    chat: ['So elegant 😍', 'Die Nymphe ist auf Sendung ✨', 'Die schönste Figur heute', 'Quellwasser deluxe 💦'],
    omi: ['Die Nymphe ist die Hüterin der Quelle. Sie hat uns gerade freundlich zugenickt.', 'Eine Quellnymphe. Ich habe sie gefragt, wie das Wasser heute ist: ausgezeichnet.'],
  },
  narr: {
    mega: ['Helau und Alaaf! BrunnenTV!', 'Hallo, lieber Narr! Schöne Kappe!', 'Narrenfreiheit am Brunnen!'],
    chat: ['Helau! 🤡', 'Der Narr ist auf Sendung 😂', 'Narrenkappe am Brunnen 🎭', 'Konfetti für den Narren! 🎉'],
    omi: ['Ein Narr auf dem Brunnen. Ich glaube, er macht sich über das Becken lustig.', 'Der Narr läutet mit seiner Schelle. Ich habe zurückgeklingelt.'],
  },
  rotkaeppchen: {
    mega: ['Hallo Rotkäppchen! Wo ist der Wolf?', 'Es war einmal ein schöner Brunnen!', 'Rotkäppchen, hier ist BrunnenTV!'],
    chat: ['Rotkäppchen ❤ 🧺', 'Wo ist der Wolf?? 🐺', 'Es war einmal ein Brunnen ✨', 'Märchenbrunnen 😍'],
    omi: ['Rotkäppchen hat den Korb dabei. Kuchen und Wein für die Großmutter, laut Märchen.', 'Ich habe den Wald abgesucht. Kein Wolf weit und breit. Gute Nachricht.'],
  },
  herkules: {
    mega: ['Starker Herkules, hier ist BrunnenTV!', 'Hallo Herkules! Muskeln wie Stein!', 'Herkules, du starker Brunnen!'],
    chat: ['Herkules 💪', 'Beinahe so stark wie Mini Adam 💪😂', 'Der hat bestimmt zwölf Aufgaben', 'Muskelbrunnen 💪💦'],
    omi: ['Herkules ruht sich aus. Nach zwölf Aufgaben hat er sich diesen Brunnen verdient.', 'Ich habe die Muskeln der Figur gemessen. Ergebnis: Er braucht kein Fitnessstudio.'],
  },
  heinzel: {
    mega: ['Hallo Heinzelmännchen! Fleißig?', 'Wer hat hier aufgeräumt? BrunnenTV!', 'Kleine Helfer, großer Brunnen!'],
    chat: ['Die Heinzelmännchen! ❤', 'Wer räumt hier nachts auf? 😄', 'Heinzelmännchen, bitte das Cockpit putzen 🧹', 'So fleißig 😍'],
    omi: ['Die Heinzelmännchen arbeiten nur nachts. Darum ist der Brunnen so sauber.', 'Ich habe die Heinzelmännchen gebeten, das Cockpit aufzuräumen. Keine Antwort.'],
  },
  engel: {
    mega: ['Hallo, kleiner Engel!', 'Ein Engel am Brunnen! BrunnenTV!', 'Himmlischer Brunnen hier!'],
    chat: ['Engelchen 😇', 'Himmlisch schön ✨', 'So ein süßer Engel ❤'],
    omi: ['Ein Engel wacht über dem Becken. Seitdem ist hier nichts mehr übergelaufen.', 'Himmlisches Wasser. Mein Messwert für Schönheit ist gerade nach oben gegangen.'],
  },
  madonna: {
    mega: ['Grüß Gott! Was für ein Brunnen!', 'Ein feierlicher Brunnen! BrunnenTV!', 'Ganz ruhig und schön hier!'],
    chat: ['Ein wunderschöner alter Brunnen ✨', 'Sehr feierlich hier 🙏', 'So friedlich ❤', 'Der Platz hat was'],
    omi: ['Die Marienfigur ist liebevoll gepflegt. Hier achtet jemand auf seinen Brunnen.', 'Ein feierlicher Brunnen. Ich habe meine Lautstärke ein wenig heruntergedreht.'],
  },
  gelehrter: {
    mega: ['Herr Professor, hier ist BrunnenTV!', 'Wissenschaft plätschert! Hallo!', 'Frage an den Gelehrten: Schön, oder?'],
    chat: ['Der Professor liest Wasserkunde 📚', 'Brunnen mit Doktortitel 🎓', 'Gelehrter Brunnen, kluges Wasser 🤓', 'Prüfung bestanden 🎓'],
    omi: ['Der Gelehrte liest in seinem Buch. Ich habe nachgefragt: Es geht um Brunnen.', 'Dieser Brunnen hat einen Doktortitel. Ich habe die Arbeit gelesen: plätschernd gut.'],
  },
  schmied: {
    mega: ['Hallo Schmied! Heißes Eisen heute?', 'Hammer! Hier ist BrunnenTV!', 'Klopf klopf, Herr Schmied!'],
    chat: ['Der Schmied hat einen Hammer 🔨', 'Hammer Brunnen! 🔨😂', 'Hier wird das Eisen gekühlt 💦', 'Schmiedekunst 😍'],
    omi: ['Der Schmied kühlt sein Eisen im Brunnen. Ich habe die Temperatur geprüft: alles gut.', 'Hammer, Amboss, Wasser. Ein Brunnen mit Handwerk.'],
  },
  waescherin: {
    mega: ['Hallo, fleißige Wäscherin!', 'Waschtag am Brunnen! BrunnenTV!', 'Saubere Sache, dieser Brunnen!'],
    chat: ['Wäsche im Brunnen 🧺💦', 'Waschtag! 🧼', 'Bring meine Socken mit 🧦', 'Blitzsauber hier ✨'],
    omi: ['Die Wäscherin hat früher hier gewaschen. Ich empfehle heute die Waschstraße.', 'Ich habe das Wasser geprüft: sauber genug für Wäsche, aber bitte nicht den Tesla.'],
  },
  baer: {
    mega: ['Hallo, lieber Bär! Brummbrumm!', 'Ein Bär am Brunnen! BrunnenTV!', 'Bärenstark, dieser Brunnen!'],
    chat: ['BÄÄÄR 🐻', 'Bärenstark 🐻💪', 'Der Bär hat Durst 🐻💦', 'Kuschelbär am Brunnen ❤'],
    omi: ['Der Bär sitzt am Becken und schaut zu. Ich glaube, im Herzen ist er aus Plüsch.', 'Ein Bär am Brunnen. Bitte nicht füttern, er ist nur eine Figur.'],
  },
  loewe: {
    mega: ['Hallo, stolzer Löwe!', 'Brüllend schöner Brunnen!', 'Der Löwe brüllt: BrunnenTV!'],
    chat: ['Der Löwe 🦁', 'ROAAAR 🦁', 'König der Brunnen 🦁👑', 'Brüllend schön 🦁💦'],
    omi: ['Der Löwe brüllt nicht, er plätschert. Das ist mir viel lieber.', 'Ich habe dem Löwen einen Gruß gesendet. Er hat stolz zurückgeschaut.'],
  },
  adler: {
    mega: ['Hallo Adler! Flieg nicht weg!', 'Ein Adler am Brunnen! BrunnenTV!', 'Adlerauge, sei wachsam!'],
    chat: ['Adler 🦅', 'Der Adler sieht alles 🦅👀', 'Hoch hinaus 🦅', 'Wappentier am Brunnen 😍'],
    omi: ['Der Adler breitet die Flügel aus. Er hat uns sicher schon von weitem gesehen.', 'Ein Adler, der nicht wegfliegt. Mein Lieblingsvogel.'],
  },
  pferd: {
    mega: ['Hallo, schönes Pferd!', 'Hü hott! Hier ist BrunnenTV!', 'Pferdestärken treffen Plätschern!'],
    chat: ['Pferdchen 🐴', 'Mehr PS als der Tesla? 🐴😂', 'Das Pferd hat Durst 🐴💦', 'Wiiiehhh 🐴'],
    omi: ['Ein Pferd am Brunnen. Früher wurden hier Pferde getränkt, heute Zuschauer.', 'Eine einzige Pferdestärke. Der Tesla hat ein paar mehr.'],
  },
  hirsch: {
    mega: ['Hallo, stolzer Hirsch!', 'Ein Hirsch am Brunnen! BrunnenTV!', 'Was für ein Geweih!'],
    chat: ['Hirsch 🦌', 'Das Geweih! 😍🦌', 'Der Platzhirsch 🦌', 'Waldbrunnen ❤🌲'],
    omi: ['Ich habe die Enden des Geweihs gezählt. Es sind viele. Ein ehrwürdiger Hirsch.', 'Der Hirsch ist hier der Platzhirsch. Im wahrsten Sinne.'],
  },
  hahn: {
    mega: ['Kikeriki! Hier ist BrunnenTV!', 'Guten Morgen, lieber Gockel!', 'Der Hahn kräht: BrunnenTV!'],
    chat: ['KIKERIKI 🐓', 'Gockel am Brunnen 😂🐓', 'Der weckt das ganze Dorf', 'Hahn im Korb 🐓'],
    omi: ['Der Hahn kräht nicht. Ich habe es für ihn erledigt: Kikeriki.', 'Ein Gockel am Brunnen. Er ist hier eindeutig der Chef.'],
  },
  fisch: {
    mega: ['Blubb blubb! Hier ist BrunnenTV!', 'Hallo, lieber Fisch!', 'Ein Fisch springt aus den Wellen!'],
    chat: ['Blubb 🐟', 'Der Fisch macht einen Sprung 😂🐟', 'Fischbrunnen ❤', 'Fischbrötchen wann? 🐟🥖'],
    omi: ['Der Fisch springt aus den Wellen. Er hat sich den Platz gut ausgesucht.', 'Ein Fisch am Brunnen. Endlich hat er genug Wasser.'],
  },
  storch: {
    mega: ['Klapper klapper! Hallo Storch!', 'Hallo Storch! Bringst du was?', 'Ein Storch am Brunnen! BrunnenTV!'],
    chat: ['Storch 🪶', 'Klapperstorch! 😄', 'Der Storch bringt Brunnen 😂', 'Langes Bein, schöner Brunnen'],
    omi: ['Der Storch steht auf einem Bein. Ich habe es nachgemacht. Es klappt nicht.', 'Ein Storch am Brunnen. Hier ist man auf Nachwuchs eingestellt.'],
  },
  ochse: {
    mega: ['Muh! Hier ist BrunnenTV!', 'Hallo, kräftiger Ochse!', 'Ochsenstark, dieser Brunnen!'],
    chat: ['Muuuh 🐂', 'Ochsenstark 💪🐂', 'Der zieht den Brunnen 😂', 'Ochs am Brunnen 😍'],
    omi: ['Der Ochse sieht stark aus. Ich glaube, er könnte den Tesla ziehen.', 'Ein Ochse am Brunnen. Er trinkt hier seit Jahrhunderten umsonst.'],
  },
  gans: {
    mega: ['Hallo, liebe Gans! Schnatter!', 'Gänse und Brunnen! BrunnenTV!', 'Schnatter schnatter! Hallo!'],
    chat: ['Schnatter 🪿', 'Gänseliesel? 🪿❤', 'Die Gans wackelt bestimmt 😂', 'Gänsebrunnen 😍'],
    omi: ['Die Gans schnattert nicht. Sie ist eine Figur. Ich schnattere für sie.', 'Ich habe die Gans gezählt. Es ist eine. Genau richtig für einen Brunnen.'],
  },
  anker: {
    mega: ['Ahoi! Anker gesetzt! BrunnenTV!', 'Ahoi, ihr Landratten!', 'Leinen los für BrunnenTV!'],
    chat: ['Ahoi! ⚓', 'Anker gesetzt ⚓💦', 'Seemannsbrunnen 😍', 'Leinen los! ⛵'],
    omi: ['Der Anker hält den Brunnen fest. Wir treiben nicht ab.', 'Ein Anker am Brunnen. Hier legen Schiffe und Teslas gerne an.'],
  },
  kogge: {
    mega: ['Ahoi, Kogge! Volle Fahrt!', 'Hanse-Gruß vom BrunnenTV!', 'Ein Schiff im Brunnen! Toll!'],
    chat: ['Die Kogge ⛵', 'Die Kogge segelt und segelt und kommt nie an ⛵', 'Hanse-Brunnen 😍', 'Schiff ahoi! ⛵💦'],
    omi: ['Die Kogge war das Schiff der Hanse. Hier fährt sie seit Ewigkeiten auf der Stelle.', 'Ich habe den Kurs der Kogge berechnet. Ergebnis: Sie bleibt im Brunnen.'],
  },
  krone: {
    mega: ['Eine Krone auf dem Brunnen! Hallo!', 'Majestätischer Brunnen hier!', 'Krönung der Folge: BrunnenTV!'],
    chat: ['Die Krone 👑', 'Königlicher Brunnen 👑💦', 'Elsa will die Krone 👑🐟', 'Krönchen richten 👑'],
    omi: ['Die Krone liegt auf ihrem Kissen. Elsa hat gefragt, ob sie die ausleihen darf.', 'Ein gekrönter Brunnen. Ich verneige mich digital.'],
    fassung: { gold: { omi: ['Die goldene Krone glänzt. Ich musste kurz die Kamera abblenden.'] } },
  },
  globus: {
    mega: ['Hallo Welt! Hier ist BrunnenTV!', 'Die ganze Welt auf einem Brunnen!', 'Weltkugel, wir grüßen dich!'],
    chat: ['Hallo Welt 🌍', 'Wo sind wir auf dem Globus? 🌍', 'Weltreise am Brunnen 😂🌍', 'Die Erde ist rund, der Brunnen auch'],
    omi: ['Auf der Weltkugel habe ich unseren Standort gesucht. Wir sind genau hier.', 'Die ganze Welt auf einem Brunnen. Ich habe sie einmal gedreht. Sie dreht sich nicht.'],
  },
  zahnrad: {
    mega: ['Hallo Zahnrad! Läuft wie geschmiert!', 'Industrie trifft Brunnen! Hallo!', 'Alles greift ineinander: BrunnenTV!'],
    chat: ['Zahnrad ⚙️', 'Läuft wie geschmiert ⚙️💦', 'Industriebrunnen 😍', 'Mehr Öl! 😂⚙️'],
    omi: ['Das Zahnrad greift in nichts. Aber es sieht sehr fleißig aus.', 'Ein Zahnrad am Brunnen. Als Maschine fühle ich mich hier verstanden.'],
  },
  zirbel: {
    mega: ['Eine Zirbelnuss! Hallo!', 'Hallo Zirbel! Was für ein Zapfen!', 'Zirbel obenauf! BrunnenTV!'],
    chat: ['Die Zirbelnuss ✨', 'Ist das ein Tannenzapfen? 🌲😂', 'Zirbel! Wie in Augsburg'],
    omi: ['Die Zirbelnuss ist kein Tannenzapfen. Ich wurde dazu mehrfach korrigiert.', 'Eine Zirbelnuss ganz oben. Ich habe die Schuppen gezählt und mich verzählt.'],
    fassung: {
      gold: {
        mega: ['Eine goldene Zirbelnuss! Hallo!', 'Gold am Brunnen! BrunnenTV!'],
        chat: ['Goldener Zapfen 😍'],
        omi: ['Eine goldene Zirbelnuss. Ich habe den Glanz gemessen: maximal.'],
      },
    },
  },
  manneken: {
    mega: ['Hallo, kleiner Mann! Na, na, na!', 'Manneken, hier ist BrunnenTV!', 'Der berühmteste kleine Brunnen!'],
    chat: ['MANNEKEN PIS 😂', 'Der Kleine hat keine Hemmungen 😂💦', 'Der hat mehr Kostüme als Mini Adam Mützen', 'So klein und so berühmt'],
    omi: ['Das Manneken Pis ist nur gut fünfzig Zentimeter groß. Berühmt ist es trotzdem.', 'Das Manneken hat über tausend Kostüme. Heute trägt es ein schlichtes Wams.'],
  },
};

/**
 * Berühmte Brunnen (die Orte aus brunnenpass.js REAL und die beiden Sonderbrunnen): eigene Grüße, Chat und OMI,
 * dazu fakt (ein Zuschauer weiß etwas darüber; nur, was sicher stimmt). Sie gehen den Sätzen der Figur vor.
 */
export const ECHT = {
  'Frankfurt am Main': {
    mega: ['Hallo Justitia! Hallo Frankfurt!', 'Römerberg, hier ist BrunnenTV!'],
    chat: ['Der Gerechtigkeitsbrunnen 😍⚖️', 'Römerberg! Heimspiel! 🏙️', 'Skyline-Stadt, Skyline-Brunnen'],
    omi: ['Die Justitia auf dem Römerberg trägt keine Augenbinde. Sie sieht also auch den Chat.'],
    fakt: 'Die Frankfurter Justitia hat keine Augenbinde 👀⚖️',
  },
  Bern: {
    mega: ['Grüezi, Justitia! BrunnenTV!', 'Hallo Bern! Was für Farben!'],
    chat: ['Grüezi! 🇨🇭', 'So bunt bemalt 😍', 'Berner Brunnen sind die besten'],
    omi: ['Die Berner Justitia trägt eine Augenbinde. Ich habe ihr den Stream beschrieben.'],
    fakt: 'Bern hat über hundert Brunnen in der Altstadt ⛲',
  },
  'Brüssel': {
    mega: ['Bonjour, Manneken! BrunnenTV!', 'Hallo Brüssel! Hallo kleiner Mann!'],
    chat: ['MANNEKEN PIS 😂', 'Der Kleine kennt keine Scham 😂', 'Bonjour Bruxelles! 🇧🇪'],
    omi: ['Das Manneken Pis steht ganz oben auf der Säule. Heute im schlichten Wams.'],
    fakt: 'Das Manneken Pis hat einen ganzen Kleiderschrank: über 1000 Kostüme 👕',
  },
  Genf: {
    mega: ['Bonjour Genf! Was für ein Strahl!', 'Jet d’eau, hier ist BrunnenTV!'],
    chat: ['Der Strahl ist RIESIG 😱💦', 'Bis in die Wolken ☁️💦', 'Höher als der Chat-Rekord'],
    omi: ['Der Jet d’eau spritzt etwa 140 Meter hoch. Ich bleibe lieber im Wagen.'],
    fakt: 'Der Jet d’eau in Genf schießt rund 140 Meter hoch 💦',
  },
  Wien: {
    mega: ['Servus Wien! Hier ist BrunnenTV!', 'Hochstrahlbrunnen, servus!'],
    chat: ['Servus! 🇦🇹', 'Wir sammeln die tragikomischsten Brunnen 😂', 'Wien hat schöne Brunnen ⛲'],
    omi: ['Der Hochstrahlbrunnen leuchtet abends bunt. Am Tag reicht ihm das Wasser.'],
    fakt: 'Abends wird der Hochstrahlbrunnen in Wien bunt beleuchtet 🌈',
  },
  Wiesbaden: {
    mega: ['Hallo Kochbrunnen! Schön warm?', 'Wiesbaden, hier ist BrunnenTV!'],
    chat: ['Kochbrunnen 🔥💦', 'Nicht anfassen, heiß! 😅', 'Wellness-Brunnen 🧖'],
    omi: ['Das Wasser des Kochbrunnens kommt sehr heiß aus der Erde. Bitte keine Hand hineinhalten.'],
    fakt: 'Der Kochbrunnen in Wiesbaden ist eine heiße Quelle, das Wasser kommt mit über 60 Grad heraus 🔥',
  },
  Kassel: {
    mega: ['Hallo Herkules! Grüße an Elsa!', 'Kassel, hier ist BrunnenTV!'],
    chat: ['Elsa-Stadt! 👑🐟', 'Herkules oben auf dem Berg 💪', 'Kassel ❤'],
    omi: ['In Kassel wacht Herkules hoch über der Stadt. Hier unten wacht sein kleiner Bruder.'],
    fakt: 'Oben im Bergpark von Kassel steht der große Herkules, mit Wasserspielen darunter 💪💦',
  },
  Chicago: {
    mega: ['Hello Chicago! BrunnenTV!', 'Buckingham, hier ist BrunnenTV!'],
    chat: ['Den kenn ich aus dem Fernsehen! 📺', 'Authentische Berichterstattung aus Übersee ⛲', 'Hello from Germany 🇩🇪'],
    omi: ['Diesen Brunnen kennt man aus dem Vorspann einer Fernsehserie. Jetzt auch aus BrunnenTV.'],
    fakt: 'Der Buckingham-Brunnen war im Vorspann einer bekannten US-Fernsehserie 📺',
  },
  Aachen: {
    mega: ['Hallo Kaiser Karl! BrunnenTV!', 'Aachen, hier ist BrunnenTV!'],
    chat: ['Karl der Große 👑', 'Printen wann? 🍪', 'Kaiserstadt ❤'],
    omi: ['Karl der Große steht auf dem Marktbrunnen. Er hat Aachen zu seiner Lieblingsstadt gemacht.'],
    fakt: 'Auf dem Aachener Marktbrunnen steht Karl der Große 👑',
  },
  Bamberg: {
    mega: ['Hallo Gabelmann! BrunnenTV!', 'Bamberg, hier ist BrunnenTV!'],
    chat: ['GABELMANN 🔱😂', 'Der heißt wirklich Gabelmann', 'Bamberg ist so schön 😍'],
    omi: ['Die Bamberger nennen ihren Neptun Gabelmann. Wegen der Gabel. Sehr logisch.'],
    fakt: 'Die Bamberger nennen ihren Neptunbrunnen einfach Gabelmann 🔱',
  },
  Berlin: {
    mega: ['Hallo Berlin! Hallo Neptun!', 'Hauptstadt, hier ist BrunnenTV!'],
    chat: ['Berlin, Berlin! 🐻', 'Neptun ganz oben 🔱', 'Hauptstadtbrunnen 😍'],
    omi: ['Neptun thront ganz oben auf der Schale. Die Frösche am Rand spucken für ihn.'],
    fakt: 'Der Neptunbrunnen in Berlin wurde 1891 eingeweiht 🔱',
  },
  Braunschweig: {
    mega: ['Hallo Till Eulenspiegel!', 'Braunschweig, hier ist BrunnenTV!'],
    chat: ['Eulenspiegel 🦉🪞', 'Der hat bestimmt was ausgeheckt 😂', 'Narrenbrunnen ❤'],
    omi: ['Till Eulenspiegel sitzt hier mit Eule und Spiegel. Ich halte meine Kamera lieber fest.'],
    fakt: 'Till Eulenspiegel sitzt auf dem Brunnen mit Eule und Spiegel 🦉🪞',
  },
  'Köln': {
    mega: ['Alaaf, Heinzelmännchen!', 'Köln, hier ist BrunnenTV!'],
    chat: ['Kölle Alaaf! 🎉', 'Die Erbsen! 😂', 'Heinzelmännchen ❤'],
    omi: ['Die Heinzelmännchen gingen, als jemand Erbsen auf die Treppe streute. Ich streue nichts.'],
    fakt: 'Laut Sage verschwanden die Kölner Heinzelmännchen wegen der Erbsen auf der Treppe 🫛',
  },
  Mainz: {
    mega: ['Helau, Mainz! Hier ist BrunnenTV!', 'Mainzer Marktbrunnen, hallo!'],
    chat: ['Helau! 🎭', 'Fastnacht am Brunnen 😄', 'Was für ein alter Brunnen 😍'],
    omi: ['Der Mainzer Marktbrunnen ist einer der ältesten Renaissancebrunnen in Deutschland.'],
    fakt: 'Der Mainzer Marktbrunnen gehört zu den ältesten Renaissancebrunnen Deutschlands ⛲',
  },
  'München': {
    mega: ['Servus München! BrunnenTV!', 'Marienplatz, hier ist BrunnenTV!'],
    chat: ['Servus! 🥨', 'Marienplatz ❤', 'Geldbeutel waschen! 💶💦'],
    omi: ['Am Aschermittwoch waschen die Münchner hier ihren Geldbeutel. Unserer bleibt trocken.'],
    fakt: 'Am Fischbrunnen in München wäscht man am Aschermittwoch den Geldbeutel 💶💦',
  },
  Stuttgart: {
    mega: ['Hallo Galatea! BrunnenTV!', 'Stuttgart, hier ist BrunnenTV!'],
    chat: ['Galatea ✨', 'Grüß Gott, Stuttgart!', 'Schwäbischer Brunnen 😍'],
    omi: ['Galatea steht hoch über dem Becken. Sie hat den besten Blick auf den Tesla.'],
    fakt: 'Die Figur auf dem Galateabrunnen in Stuttgart ist die Meeresnymphe Galatea 🌊',
  },
  Salzburg: {
    mega: ['Servus Salzburg! BrunnenTV!', 'Residenzbrunnen, servus!'],
    chat: ['Servus! 🇦🇹', 'Das Pferd! 🐴😍', 'BrunnenTV ist ein seriöses Format 🧐'],
    omi: ['Der Residenzbrunnen ist einer der größten Barockbrunnen nördlich der Alpen.'],
    fakt: 'Der Residenzbrunnen gilt als größter Barockbrunnen nördlich der Alpen 🐴',
  },
  Valletta: {
    // (drei Tritonen aus Bronze tragen die große Schale, zwei sitzend, einer kniend; azuritblau seit 2018 –
    // https://en.wikipedia.org/wiki/Tritons%27_Fountain; so steht er auch im Spiel, world/kit/brunnen-tritonen.js)
    mega: ['Bonġu Valletta! BrunnenTV!', 'Hallo Tritonen! BrunnenTV!'],
    chat: ['Malta! ☀️', 'Drei Tritonen stemmen die Schale 💪', 'Urlaubsbrunnen 🏖️'],
    omi: ['Drei Tritonen halten die große Schale hoch. Zwei sitzen, einer kniet.'],
    fakt: 'Der Tritonenbrunnen steht direkt vor dem Stadttor von Valletta ⛲',
  },
  Hanau: {
    mega: ['Hallo Hanau! Es war einmal!', 'Märchenbrunnen, hier ist BrunnenTV!'],
    chat: ['Brüder-Grimm-Stadt! 📖', 'Es war einmal ein Brunnen ✨', 'Hanau ❤'],
    omi: ['In Hanau wurden die Brüder Grimm geboren. Darum wohnen hier die Märchen.'],
    fakt: 'Die Brüder Grimm sind in Hanau geboren 📖',
  },
  Kopenhagen: {
    mega: ['Hej Kopenhagen! BrunnenTV!', 'Hallo Gefion! BrunnenTV!'],
    chat: ['Hej! 🇩🇰', 'Der Ochse! 🐂💦', 'Wikinger-Brunnen 😄'],
    omi: ['Ganz oben liegt ein Ochse. Mit seinesgleichen hat Gefion laut Sage eine Insel gepflügt.'],
    fakt: 'Laut Sage hat Gefion mit vier Ochsen die Insel Seeland aus dem Land gepflügt 🐂',
  },
  Rom: {
    mega: ['Ciao Roma! Hier ist BrunnenTV!', 'Trevi, hier ist BrunnenTV!'],
    chat: ['Münze werfen! 🪙', 'Über die Schulter, nicht vergessen 🪙', 'Ciao! 🇮🇹', 'Dolce Vita ⛲'],
    omi: ['Wer eine Münze über die Schulter in den Trevi-Brunnen wirft, kommt zurück. Ich werfe eine.'],
    fakt: 'Wer eine Münze in den Trevi-Brunnen wirft, kommt nach Rom zurück 🪙',
  },
  Augsburg: {
    mega: ['Hallo Ursprung! Hier fing alles an!', 'Augsburg, hier ist BrunnenTV!', 'Zurück am Ursprung! BrunnenTV!'],
    chat: ['DER URSPRUNG 😱⛲', 'Hier hat alles angefangen ❤', 'Historischer Moment 🏛️', 'Zurück zu den Wurzeln'],
    omi: ['Hier begann BrunnenTV. Ich habe diesen Brunnen als Denkmal gespeichert.', 'Der Ursprung. Ich habe die Zirbelnuss gegrüßt, ganz offiziell.', 'Am Ursprung ist das Wasser besonders historisch. Messwert: unbezahlbar.'],
    fakt: 'Hier fing BrunnenTV an: der Ursprung ⛲',
  },
  'Nürnberg': {
    // (Stream 01.02.2018: der Brunnen-Endgegner, Staffelfinale von BrunnenTV; am Hauptmarkt „So ein goldenes großes
    // Ding – das ist ein Brunnen, ist schöner Brunnen“, die Legende vom goldenen Ring im Gitter. Nach dem Finale fordert
    // der Chat trotzdem neue Folgen, obwohl der Endgegner besiegt ist – Wiki BrunnenTV)
    mega: ['Hallo, schöner Brunnen! Hier ist BrunnenTV!', 'Wieder beim schönen Brunnen!', 'Der Endgegner! Hier ist BrunnenTV!'],
    chat: ['DER SCHÖNE BRUNNEN 😍', 'Der Endgegner ist doch längst besiegt 😂', 'Staffel 1 ist vorbei, wir wollen trotzdem mehr!', 'So ein goldenes großes Ding ✨', 'Am goldenen Ring drehen! 💍'],
    omi: ['Der schöne Brunnen ist sehr hoch. Ich habe ihn vermessen und meine Messung bewundert.', 'Der schöne Brunnen ist ein schöner Brunnen. Das habe ich jetzt auch gespeichert.', 'So viele Figuren an einem Brunnen. Ich habe aufgehört zu zählen.'],
    fakt: 'Im Gitter am Schönen Brunnen hängt ein goldener Ring: Wer ihn dreht, hat Glück 💍',
  },
};

/**
 * Was jede Brunnenart selbst zeigt (fountains.js: Frösche, Delfine, Löwenköpfe, Kuppel …). Der Besitzer am 01.12.2026:
 * „Die gezeigten Brunnen werden bei BrunnenTV auch falsch beschrieben. Was gesagt wird passt nicht zu dem was man
 * sieht.“ Oft prägt die Art das Bild viel mehr als die Figur des Orts, die am Rand oder obenauf steht; darum kommen ihre
 * Sätze mit in jede Folge. Nur, was der Brunnen dieser Art wirklich zeigt.
 */
export const ART = {
  fountainTrough: {
    mega: ['Hallo Dorfbrunnen! Schöner Trog!', 'Ein Trog, ein Rohr: BrunnenTV!'],
    chat: ['Klassischer Trog 😍', 'Der Blumenkasten am Trog ❤🌸'],
    omi: ['Aus dem Brunnenstock läuft Wasser in den langen Trog. Früher haben hier Kühe getrunken.'],
  },
  fountainMarket: {
    mega: ['Hallo Marktbrunnen! Schöne Säule!', 'Säule, Röhren, Becken: BrunnenTV!'],
    chat: ['Die Säule in der Mitte 😍', 'Aus den Röhren plätschert es 💦'],
    omi: ['Aus der Säule laufen Röhren ins Becken. Ich habe jede einzeln gezählt.'],
  },
  fountainBowls: {
    mega: ['Hallo Schalen! Schön übereinander!', 'Von Schale zu Schale: BrunnenTV!'],
    chat: ['Schale über Schale 😍', 'Das Wasser fällt wie Vorhänge 💦'],
    omi: ['Das Wasser fällt von Schale zu Schale. Ganz unten kommt es entspannt an.'],
  },
  fountainGrand: {
    mega: ['Was für ein Prachtbrunnen! Hallo!', 'Hallo Frösche! Hier ist BrunnenTV!'],
    chat: ['Die Frösche am Rand 🐸💦', 'Riesige Fontäne 😱', 'Das ist ein Prachtstück 😍'],
    omi: ['In der Mitte steigt eine hohe Fontäne, am Rand spucken vier Frösche mit.'],
  },
  fountainOrigin: {
    mega: ['Hallo Zirbelnuss! Hallo Ursprung!'],
    chat: ['Die goldene Zirbelnuss ✨'],
    omi: ['Die goldene Zirbelnuss auf der Säule glänzt. Wie am ersten Tag von BrunnenTV.'],
  },
  fountainBoss: {
    mega: ['Was für ein Turm von Brunnen!'],
    chat: ['Der Turm ist RIESIG 😱', 'Wie viele Figuren sind das? 🤯'],
    omi: ['Der Turm hat Stockwerke voller bunter Figuren. Ganz oben eine goldene Spitze.'],
  },
  fountainWell: {
    mega: ['Hallo Ziehbrunnen! Eimer hoch!', 'Kurbeln für BrunnenTV!'],
    chat: ['Ein echter Ziehbrunnen 🪣', 'Wer kurbelt den Eimer hoch? 😄', 'Das Dach ist so schön 😍'],
    omi: ['Am Seil hängt ein Eimer, oben die Kurbel. Ich kurbele nicht, ich bin nur das Navi.'],
  },
  fountainFrog: {
    mega: ['Hallo Froschkönig! Quak quak!', 'Quak! Hier ist BrunnenTV!', 'Frösche, wir sind auf Sendung!'],
    chat: ['Der Froschkönig 🐸👑', 'QUAAAK 🐸', 'Die Frösche spucken 😂🐸💦', 'Nicht küssen! 🐸💋'],
    omi: ['Der Frosch mit dem Krönchen spuckt ins Becken, die kleinen Frösche am Rand machen mit.', 'Ich habe die Frösche gezählt. Einer trägt eine Krone. Ich küsse ihn nicht.'],
  },
  fountainGoose: {
    mega: ['Hallo Gänseliesel! Hallo Gans!', 'Gänseliesel, hier ist BrunnenTV!'],
    chat: ['Das Gänseliesel 😍🪿', 'Die Gans spuckt in die Schale 😂', 'Mädchen mit Gans ❤'],
    omi: ['Oben auf der Säule trägt ein Mädchen eine Gans. Die Gans spuckt in die Schale.'],
  },
  fountainFish: {
    mega: ['Hallo, großer Koi! Spring hoch!', 'Ein Koi springt! Hier ist BrunnenTV!'],
    chat: ['Der dicke Koi 🐟😍', 'Der springt aus dem Felsen 😂🐟', 'Fische spucken zur Mitte 💦'],
    omi: ['Ein dicker Koi springt aus dem Felsen und spuckt in die Höhe. Die kleinen Fische helfen.'],
  },
  fountainLion: {
    mega: ['Hallo Löwenköpfe! Drei auf einmal!', 'Drei Löwen spucken für BrunnenTV!'],
    chat: ['Drei Löwenköpfe 🦁🦁🦁', 'Die Löwen spucken 😂🦁💦', 'Was für eine Brunnenwand 😍'],
    omi: ['Drei Löwenköpfe aus Messing spucken in den langen Trog. Keiner brüllt, alle plätschern.'],
  },
  fountainCube: {
    mega: ['Hallo Wassertisch! Schön glatt!', 'Ein Tisch aus Wasser! BrunnenTV!'],
    chat: ['Das Wasser läuft über die Kanten 😍', 'Ein Wassertisch! Wo sind die Teller? 😂', 'So glatt 💦'],
    omi: ['Über die Kanten des Granittischs läuft ein Wasserfilm. Bitte nichts abstellen.'],
  },
  fountainRing: {
    mega: ['Hallo Rundbecken! Was für Bögen!', 'Zwölf Bögen für BrunnenTV!'],
    chat: ['Die Wasserbögen 😍💦', 'Alles springt zur Mitte 💦', 'Was für ein Kreis ⭕'],
    omi: ['Vom Rand springen die Wasserbögen zur Mitte. Ich habe zwölf gezählt.'],
  },
  fountainGothic: {
    mega: ['Hallo gotischer Turm! So bunt!', 'Was für Türmchen! BrunnenTV!'],
    chat: ['Der bunte Turm 😍', 'Wie viele Figürchen? 🤯', 'Goldene Spitze ✨'],
    omi: ['Aus dem Becken wächst ein bunter Turm voller Figürchen, oben eine goldene Spitze.'],
  },
  fountainPump: {
    mega: ['Hallo Pumpe! Schwengel runter!', 'Pumpen für BrunnenTV!'],
    chat: ['Eine echte Schwengelpumpe 😍', 'Wer pumpt? 💪💦', 'So schön grün 💚'],
    omi: ['Die grüne Pumpe aus Gusseisen hat einen langen Schwengel. Pumpen muss heute jemand anders.'],
  },
  fountainSphere: {
    mega: ['Hallo Kugel! Schön rund!', 'Eine Kugel auf Wasser! BrunnenTV!'],
    chat: ['Die Kugel dreht sich 😱', 'Eine Kugel auf Wasser 🤯', 'So rund ⚪'],
    omi: ['Die große Granitkugel liegt auf Wasser und dreht sich. Ich habe sie nicht angeschubst.'],
  },
  fountainCascade: {
    mega: ['Hallo Wassertreppe! Stufe für Stufe!', 'Treppab für BrunnenTV!'],
    chat: ['Die Wassertreppe 😍', 'Stufe für Stufe 💦', 'Die Maske oben spuckt 😂'],
    omi: ['Das Wasser fällt in Schleiern von Stufe zu Stufe. Oben spuckt eine Maske.'],
  },
  fountainObelisk: {
    mega: ['Hallo Obelisk! Schön spitz!', 'Ein Obelisk! Hier ist BrunnenTV!'],
    chat: ['Der Obelisk 😍', 'Goldene Spitze ✨', 'Die Masken spucken in alle Richtungen 💦'],
    omi: ['Unten spucken vier Masken in alle Richtungen, oben glänzt die goldene Spitze.'],
  },
  fountainPilz: {
    mega: ['Hallo Pilze! Was für Hüte!', 'Pilzbrunnen, hier ist BrunnenTV!'],
    chat: ['Pilze aus Beton 🍄😂', 'Wie in den Siebzigern 😍', 'Das Mosaik 😍'],
    omi: ['Fünf Pilze aus Beton, und über jeden Hut fällt ein Vorhang aus Wasser. Sehr siebziger.'],
  },
  fountainWood: {
    mega: ['Hallo Holzbrunnen! Ganz aus Holz!', 'Ein Baumstamm voll Wasser! Hallo!'],
    chat: ['Ein ganzer Baumstamm 🪵😍', 'Das rote Herz ❤', 'Die Geranien 🌺'],
    omi: ['Der Trog ist ein ausgehöhlter Baumstamm. Am Brunnenstock hängt ein rotes Herz.'],
  },
  fountainTempel: {
    mega: ['Hallo Brunnentempel! Was für Säulen!', 'Ein Tempel! Hier ist BrunnenTV!'],
    chat: ['Die grüne Kuppel 😍', 'Ein Tempel für einen Brunnen 🏛️', 'Wellness-Tempel 🧖'],
    omi: ['Acht Säulen tragen die grüne Kuppel. Darunter sprudelt die Quelle in einer Schale.'],
  },
  fountainWallace: {
    mega: ['Bonjour Wallace! Schöne Kuppel!', 'Vier Damen, ein Brunnen! Hallo!'],
    chat: ['Wie in Paris 😍', 'Die vier Damen tragen das Dach 💚', 'So schön grün 💚'],
    omi: ['Vier Figuren tragen die grüne Kuppel aus Gusseisen. In der Mitte fällt ein dünner Strahl.'],
  },
  fountainDolphin: {
    mega: ['Hallo Delfine! Was für Sprünge!', 'Delfine, hier ist BrunnenTV!'],
    chat: ['Die Delfine 🐬😍', 'Delfine tragen die Muschel 🐬🐚', 'Italien-Feeling 🇮🇹'],
    omi: ['Drei Delfine tragen eine große Muschel, und aus der Muschel steigt eine Fontäne.'],
  },
  fountainStar: {
    mega: ['Hallo Sternbrunnen! Schöne Kacheln!', 'Ein Stern voll Wasser! BrunnenTV!'],
    chat: ['Ein Stern 🌟', 'Die blauen Kacheln 😍', 'Die Orangenbäumchen 🍊'],
    omi: ['Das Becken ist ein Stern mit acht Zacken und blau-weißen Kacheln. Hinten wachsen Orangen.'],
  },
  fountainJets: {
    mega: ['Hallo Fontänen! Spritzt mal!', 'Fontänen aus dem Boden! Hallo!'],
    chat: ['Die springen aus dem Boden 😱💦', 'Reinlaufen! 🏃💦', 'Wasserspiel 😍'],
    omi: ['Die Fontänen springen direkt aus dem Pflaster. Ich rate allen Sensoren zum Abstand.'],
  },
  fountainBamboo: {
    mega: ['Konnichiwa! Hier ist BrunnenTV!', 'Hallo Bambus! Klack!'],
    chat: ['Das Bambusrohr klackt 🎋', 'So ruhig hier 🍁', 'Die Steinlaterne 😍'],
    omi: ['Das Bambusrohr füllt sich, kippt und klackt. Ein sehr geduldiger Brunnen.'],
  },
};

/** Was ein besonderer Brunnen statt seiner Art zeigt (brunnenpass.js REAL extra): der Tritonenbrunnen in Valletta. */
export const ART_EXTRA = {
  tritonen: {
    mega: ['Hallo Tritonen! Starke Arme!', 'Drei Tritonen, eine Riesenschale!'],
    chat: ['Die Tritonen sind blau 💙', 'Die Schale ist riesig 😱', 'Fischschwanz statt Beine 🐟'],
    omi: ['Die Tritonen haben Fischschwänze und tragen die Schale. Über ihren Rand fällt das Wasser.'],
  },
};

/**
 * Was die Zierden eines Brunnens zeigen (brunnenpass.js ZIERDEN, gebaut in world/kit/brunnen-zier.js), dazu die
 * Bauform (Speier des Marktbrunnens, achteckiges Becken). Der Besitzer am 08.12.2026: „Sorge bitte für noch mehr
 * Details und Varianz bei den Brunnen. Bau diese Details auch in die Beschreibungen bei BrunnenTV ein.“ Nur, was
 * wirklich dasteht; wo es passt, mit echten Sätzen aus BrunnenTV: das Gitter mit dem goldenen Ring am Schönen Brunnen
 * (Nürnberg 2018), „Schöner Brunnen. Schönes Licht.“ (Stuttgart 2017), die Wiki-Kritik, ein Trinkbrunnen sei kein
 * valider Brunnen (Santa Monica 2022).
 */
export const ZIER = {
  gitter: {
    mega: ['Ein Gitter wie am Schönen Brunnen!', 'Hinter Gittern: ein schöner Brunnen!'],
    chat: ['Das Gitter! Wie in Nürnberg 😍', 'Hängt da ein goldener Ring im Gitter? 💍', 'Gitter mit goldenen Spitzen ✨'],
    omi: ['Ein Gitter mit goldenen Spitzen. Einen Ring zum Drehen gibt es hier nicht.', 'Das Gitter schützt den Brunnen. Vorn ist es offen, für die Kamera.'],
  },
  blumen: {
    mega: ['Blumenkästen am Becken! So schön!', 'Hier blüht sogar das Becken!'],
    chat: ['Die Blumenkästen am Rand 🌸', 'Wer gießt die Blumen? 💦🌼', 'Blumen und Brunnen ❤'],
    omi: ['Am Beckenrand hängen Blumenkästen. Gießen ist hier kein Problem.', 'Ich habe die Blumenkästen gezählt. Alle blühen.'],
  },
  laternen: {
    mega: ['Schöner Brunnen. Schöne Laternen!', 'Zwei Laternen! Schönes Licht!'],
    chat: ['Schöner Brunnen, schöne Laternen ✨', 'Die Laternen 😍', 'Abends bestimmt wunderschön 🏮'],
    omi: ['Zwei Laternen stehen am Brunnen. Schöner Brunnen, schönes Licht.', 'Hinter dem Brunnen zwei Laternen. Für BrunnenTV bei Nacht ist gesorgt.'],
  },
  poller: {
    mega: ['Poller mit Ketten! Abstand halten!', 'Steinpoller! Ich parke draußen!'],
    chat: ['Die Ketten zwischen den Pollern ⛓️', 'Nicht mit dem Tesla reinfahren 😂', 'Poller-Parcours 😄'],
    omi: ['Steinpoller mit Ketten rund um den Brunnen. Ich parke lieber draußen.', 'Zwischen den Pollern hängen Ketten. Hier fährt niemand aufs Pflaster.'],
  },
  masken: {
    mega: ['Hallo Löwenköpfe am Becken!', 'Löwen rundum! Schönes Becken!'],
    chat: ['Die Löwenköpfe rundum 🦁', 'Goldene Löwenköpfe am Becken 😍', 'Wie viele Löwen sind das? 🦁'],
    omi: ['Rund um das Becken schauen Löwenköpfe aus Messing heraus. Keiner brüllt.', 'Ich habe die Löwenköpfe am Becken gezählt. Alle schauen nach draußen.'],
  },
  tafel: {
    mega: ['Laut Tafel: {brunnen}!', 'Da steht es: {brunnen}!'],
    chat: ['Da steht sogar der Name auf der Tafel 📜', 'Bronzetafel! Sehr offiziell 🧐', 'Steht auf der Tafel: {brunnen} ✨'],
    omi: ['Auf der Bronzetafel steht sein Name: {brunnen}. Ich habe vorgelesen.', 'Die Tafel nennt Brunnen und Ort. Sehr ordentlich beschriftet.'],
  },
  trinkwasser: {
    mega: ['Kein Trinkwasser! Steht da!', 'Achtung: kein Trinkwasser!'],
    chat: ['„Kein Trinkwasser“ 😂', 'Kein Trinkbrunnen, also ein valider Brunnen? 🤔', 'Nicht trinken, Adam! 🚱'],
    omi: ['Auf dem Schild steht: Kein Trinkwasser. Ich trinke ohnehin nur Strom.', 'Kein Trinkwasser, sagt das Schild. Also ein echter Brunnen, kein Trinkbrunnen.'],
  },
  speierLoewe: {
    mega: ['Röhren aus Löwenmäulern! Toll!'],
    chat: ['Das Wasser kommt aus Löwenmäulern 🦁💦', 'Die Löwen an der Säule 😍'],
    omi: ['Die Röhren kommen aus Löwenmäulern aus Messing. Ein Brunnen mit Biss.'],
  },
  speierMessing: {
    mega: ['Messingröhren! Frisch poliert!'],
    chat: ['Die Messingrohre glänzen ✨', 'Wer poliert die Röhren? 🧽'],
    omi: ['Die Röhren sind aus Messing und glänzen. Hier poliert jemand fleißig.'],
  },
  achteck: {
    mega: ['Acht Ecken, ein schöner Brunnen!'],
    chat: ['Achteckiges Becken 😍', 'Acht Ecken, ich hab gezählt 🧐'],
    omi: ['Das Becken hat acht Ecken. Ich habe zweimal nachgezählt.'],
  },
};
/** Welche Sätze aus ZIER ein Pass hat: seine Zierden, dazu die Bauform (Speier, achteckiges Becken). */
export function zierKeys(pass) {
  if (!pass) return [];
  const out = [...(pass.zier ?? [])];
  if (pass.form?.speier === 'loewe') out.push('speierLoewe');
  if (pass.form?.speier === 'messing') out.push('speierMessing');
  if (pass.form?.oct && (pass.kind === 'fountainMarket' || pass.kind === 'fountainBowls') && !pass.extra) out.push('achteck');
  return out;
}
/**
 * Anteil der Sätze über die Zierden an den eigenen Sätzen einer Folge (mega, chat, omi): Sie stehen so oft in der
 * Liste, dass etwa dieser Anteil der Ziehungen auf sie fällt – die Details sollen in den Folgen auch vorkommen.
 */
export const ZIER_ANTEIL = 0.45;

/** Woraus ein Brunnen ist, dessen Art ihren eigenen Werkstoff hat (brunnenpass.js NATIVE; sonst sein Stein). */
export const STOFF = {
  fountainWallace: 'Gusseisen', fountainPump: 'Gusseisen', fountainPilz: 'Beton', fountainCube: 'Granit', fountainSphere: 'Granit',
  fountainWood: 'Holz', fountainBamboo: 'Bambus und Stein', fountainJets: 'Pflaster und Wasser', fountainOrigin: 'Sandstein', fountainBoss: 'Sandstein',
};

/** OMI über den Stein ({stein}), wenn der Brunnen umgefärbt ist. */
export const STEIN_OMI = [
  'Ich habe den Stein gescannt: {stein}. Er stammt aus der Gegend.',
  'Dieser Brunnen ist aus {stein}. Der Chat findet, er steht ihm gut.',
  '{stein}, sauber gearbeitet. Meine Steinanalyse vergibt fünf von fünf Tropfen.',
];

/** OMI über die Fassung der Figur. */
export const FASSUNG_OMI = {
  gold: ['Die Figur ist vergoldet. Ich habe den Glanz gemessen und musste kurz die Augen schließen.', 'Gold am Brunnen. Bitte nicht in die Stream-Kasse einzahlen.'],
  bunt: ['Die Figur ist bunt bemalt. Jemand hat hier mit sehr viel Liebe gepinselt.', 'So bunt wie der Chat. Ich mag diese Figur.'],
  bronze: ['Die Figur ist aus Bronze. Sie glänzt warm in der Sonne.', 'Bronze, frisch poliert. Ich sehe mich fast darin.'],
  dunkel: ['Die Figur ist grün angelaufen. Das ist kein Schmutz, das ist Patina. Und Würde.', 'Die Figur ist dunkel gefasst. Sehr elegant.'],
  stein: ['Die Figur ist aus Stein gehauen. Ich habe großen Respekt vor dem Steinmetz.'],
};

/**
 * Echte Sätze aus BrunnenTV (Prüfung 30.11.2026: die Figur-Sprüche sind eigene Witze, darum kommt in jede Folge auch
 * etwas, das wirklich so gesagt wurde): „BrunnenTV ist ein seriöses Format, die brauchen echte Brunnen“ (Bern 2022),
 * „Schöner Brunnen. Schönes Licht.“ (Stuttgart 2017), „3, 2, 1, willkommen zu BrunnenTV“, „Jedes Mal, Leute: den
 * BrunnenTV-Kanal anlegen!“ und „Wir sammeln die tragikomischsten Brunnen“ (Konstanz 2017), „Stein in den Brunnen
 * werfen“ (ein SkylineTV-Klassiker, Bamberg 2017), „BrunnenTV ist immer ausgerichtet auf authentische
 * Berichterstattung“ (Houston 2024), keine Münzen ins Wasser, „sonst steigt der Meeresspiegel“ (Rom 2022), und die
 * Wiki-Kritik, ein Trinkbrunnen sei kein valider Brunnen (Santa Monica 2022).
 */
export const ECHT_SAETZE = {
  mega: ['Schöner Brunnen. Schönes Licht.', 'Ein seriöses Format! Echte Brunnen!', 'Tragikomische Brunnen sammeln!'],
  chat: ['BrunnenTV ist ein seriöses Format 🧐', 'Schöner Brunnen. Schönes Licht. ✨', 'Ist das ein valider Brunnen? 🤔',
    'Stein in den Brunnen werfen! 🪨', 'Jedes Mal, Leute: Kanal anlegen! ⛲', 'Wir sammeln die tragikomischsten Brunnen 😂'],
  omi: ['BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung. Ich auch.',
    'Keine Münzen ins Becken, sonst steigt der Meeresspiegel. Sagt Mini Adam.',
    'Echtes Wasser, echter Brunnen. BrunnenTV braucht echte Brunnen.'],
};

/** Gruß mit dem Namen des Brunnens (für jeden Ort; zu lange fallen von selbst heraus). */
export const NAME_MEGA = ['Hallo {brunnen}!', 'Achtung, {brunnen}! BrunnenTV!', '{brunnen}, du bist auf Sendung!'];

/** Ein Zuschauer, der etwas über den Ort weiß (die Zeile des Steckbriefs), und wie oft das kommt. */
export const FAKT = {
  chance: 0.45,
  // (der Zuschauer schreibt die Zeile des Steckbriefs ab: „{ort}: …“)
  zeile: ['📖 Wusstet ihr? {ort}: {t}', '📖 Ich hab nachgelesen: {ort}, {t}', '📖 Kurz zu {ort}: {t}'],
};

/** So oft kommt der Gruß, OMIs Satz und eine Chatzeile vom Brunnen (sonst die allgemeinen aus data.js). */
export const ANTEIL = { mega: 0.75, omi: 0.75 };

/**
 * Die Sätze einer Folge an einem Ort (places-Index oder Ort): { brunnen (Name), mega, chat, omi (Listen, die Platzhalter
 * noch drin), fakt (eine Chatzeile über den Ort oder null) }. Ohne Pass (unbekannter Ort) leere Listen.
 */
export function folgeTexte(at) {
  const place = typeof at === 'number' ? places[at] : at;
  const out = { brunnen: null, ort: place ? place.name : '', stein: null, stoff: null, mega: [], chat: [], omi: [], fakt: null, echt: false, zier: [] };
  if (!place) return out;
  const key = place.key ?? place.name;
  const pass = passOf(place);
  out.brunnen = fountainName(place);
  const real = ECHT[key];
  const fig = pass && pass.fig ? FIGUR[pass.fig] : null;
  if (real) {
    out.echt = true;
    out.mega.push(...real.mega);
    out.chat.push(...real.chat);
    out.omi.push(...real.omi);
    out.fakt = real.fakt;
  }
  if (fig) {
    out.mega.push(...fig.mega);
    out.chat.push(...fig.chat);
    // (ein echter Brunnen hat seinen eigenen OMI-Satz; die der Figur kommen dazu)
    out.omi.push(...fig.omi);
    // (was nur in einer Fassung stimmt, „die goldene Zirbelnuss“, nur in ihr)
    const f = fig.fassung?.[pass.mat];
    if (f) for (const k of ['mega', 'chat', 'omi']) out[k].push(...(f[k] ?? []));
  }
  // was die Art selbst zeigt (Frösche, Delfine, Löwenköpfe …; der Tritonenbrunnen das Seine)
  const art = pass && ((pass.extra && ART_EXTRA[pass.extra]) || ART[pass.kind]);
  if (art) for (const k of ['mega', 'chat', 'omi']) out[k].push(...art[k]);
  // (dazu immer die echten Sätze aus BrunnenTV)
  out.mega.push(...ECHT_SAETZE.mega);
  out.chat.push(...ECHT_SAETZE.chat);
  out.omi.push(...ECHT_SAETZE.omi);
  if (!SPECIAL[key]) out.mega.push(...NAME_MEGA);
  const st = pass && STONES[pass.stone];
  if (st && st.hex !== null && !SPECIAL[key]) {
    out.stein = st.name;
    out.omi.push(...STEIN_OMI);
  }
  // woraus er ist (das Interview fragt danach): eigener Werkstoff der Art, sonst sein Stein (wie gebaut: Sandstein)
  out.stoff = (pass && STOFF[pass.kind]) ?? out.stein ?? (st ? st.name : null);
  if (pass && pass.fig && FASSUNG_OMI[pass.mat]) out.omi.push(...FASSUNG_OMI[pass.mat]);
  // die Zierden (Gitter, Laternen, Tafel …): so oft in der Liste, dass etwa ZIER_ANTEIL der Ziehungen auf sie fällt
  const zk = zierKeys(pass).filter((z) => ZIER[z]);
  if (zk.length) {
    out.zier = zk;
    for (const k of ['mega', 'chat', 'omi']) {
      const own = zk.flatMap((z) => ZIER[z][k]);
      const times = Math.max(1, Math.round((ZIER_ANTEIL * out[k].length) / ((1 - ZIER_ANTEIL) * own.length)));
      for (let i = 0; i < times; i++) out[k].push(...own);
    }
  }
  // Was der Brunnen nicht hat, sagt keiner: Der Ziehbrunnen hat einen Schacht statt eines Beckens (Michael,
  // 13.12.2026: „alle Beschreibungen der Brunnen müssen zum zu sehenden Brunnen passen“; tools/brunnentexte-test.mjs)
  if (pass && OHNE_BECKEN.has(pass.kind)) for (const k of ['mega', 'chat', 'omi']) out[k] = out[k].filter((l) => !BECKEN_WORT.test(l));
  if (!out.fakt) {
    const t = profileOf(place).note;
    if (t) out.fakt = { tpl: FAKT.zeile, t };
  }
  return out;
}

/** Arten ohne Becken (das Wasser steht im Schacht) und die Wörter, die eins voraussetzen. */
export const OHNE_BECKEN = new Set(['fountainWell']);
export const BECKEN_WORT = /becken|schale/i;

/**
 * Der Stein s ({stein}) in seinem Satz: Am Satzanfang (auch nach „:“ oder „„“) groß, mitten im Satz wie er heißt; nach
 * „aus“ im Dativ – „aus gelbem Sandstein“, „Aus rotem Sandstein.“. (Audit 11 R13-C1, 19.12.2026: Der Stein wurde immer
 * groß und im Nominativ eingesetzt – OMI sagte „Dieser Brunnen ist aus Gelber Sandstein“, die Übersetzung im Interview
 * „Aus Roter Sandstein.“ und „Außen Gelber Sandstein, …“, an 81 Brunnen der Karte.)
 */
function steinIn(text, s) {
  return text.replace(/(\b[Aa]us )?\{stein\}/g, (_, aus, at) => {
    // (ein kleingeschriebenes Eigenschaftswort vor dem Stein: „gelber Sandstein“ → „gelbem Sandstein“)
    if (aus) return aus + s.replace(/^([a-zäöüß]+)er (?=[A-ZÄÖÜ])/, '$1em ');
    return /(^|[.!?:„]\s*)$/.test(text.slice(0, at)) ? s[0].toUpperCase() + s.slice(1) : s;
  });
}

/** Füllt die Platzhalter eines Satzes der Folge. */
export function fuelle(text, T, n = 1) {
  return steinIn(text, T.stoff ?? T.stein ?? 'Stein')
    .replaceAll('{brunnen}', T.brunnen ?? 'Brunnen')
    .replaceAll('{ort}', T.ort ?? '')
    .replaceAll('{n}', String(n));
}
