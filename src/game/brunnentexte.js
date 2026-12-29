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
import { GESCHICHTEN } from './brunnengeschichten.js';
import { places } from '../map/graph.js';
import { JETS_V } from '../world/kit/nebenbrunnen.js';
import { passOf, kleidKey, STONES } from '../world/kit/brunnenpass.js';
import { profileOf, fountainName, SPECIAL } from '../world/kit/layout.js';
import { setzeEin } from '../ortsform.js';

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
    chat: ['Majestät 👑', 'Der Kaiser lässt grüßen', 'Kaiserlicher Auftritt 👑', 'Verbeugung vor dem Kaiser 🙇'],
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
    mega: ['Guten Tag, lieber Bauer!', 'Hallo Bauer! Gute Ernte heute?', 'BrunnenTV vom Land! Hallo!'],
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
    omi: ['Ein Narr auf dem Brunnen. Ich glaube, er macht sich über das Becken lustig.', 'An den Zipfeln der Kappe hängen Schellen. Da klingelt es bei mir.'],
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
    omi: ['Der Bär sitzt am Brunnen und schaut zu. Ich glaube, im Herzen ist er aus Plüsch.', 'Ein Bär am Brunnen. Bitte nicht füttern, er ist nur eine Figur.'],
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
    omi: ['Ein Pferd am Brunnen. Eine Pferdestärke auf dem Parkplatz.', 'Eine einzige Pferdestärke. Der Tesla hat ein paar mehr.'],
  },
  hirsch: {
    mega: ['Hallo, stolzer Hirsch!', 'Ein Hirsch am Brunnen! BrunnenTV!', 'Was für ein Geweih!'],
    chat: ['Hirsch 🦌', 'Das Geweih! 😍🦌', 'Der Platzhirsch 🦌', 'Waldbrunnen ❤🌲'],
    omi: ['Ich habe die Enden des Geweihs gezählt. Es sind viele. Ein ehrwürdiger Hirsch.', 'Der Hirsch ist hier der Platzhirsch. Im wahrsten Sinne.'],
  },
  hahn: {
    mega: ['Kikeriki! Hier ist BrunnenTV!', 'Guten Tag, lieber Gockel!', 'Der Hahn kräht: BrunnenTV!'],
    chat: ['KIKERIKI 🐓', 'Gockel am Brunnen 😂🐓', 'Der weckt das ganze Dorf', 'Hahn im Korb 🐓'],
    omi: ['Der Hahn kräht nicht. Ich habe es für ihn erledigt: Kikeriki.', 'Ein Gockel am Brunnen. Er ist hier eindeutig der Chef.'],
  },
  fisch: {
    mega: ['Blubb blubb! Hier ist BrunnenTV!', 'Hallo, lieber Fisch!', 'Wer hat hier Flossen? Hallo!'],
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
    omi: ['Die Gans schnattert nicht. Sie ist eine Figur. Ich schnattere für sie.', 'Ich habe der Gans die Vorfahrt gelassen. Wir stehen immer noch hier.'],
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
    chat: ['Hallo Welt 🌍', 'Wo sind wir auf dem Globus? 🌍', 'Weltreise am Brunnen 😂🌍', 'Eine ganze Erde am Brunnen'],
    omi: ['Auf der Weltkugel habe ich unseren Standort gesucht. Wir sind genau hier.', 'Die ganze Welt auf einem Brunnen. Ich habe sie einmal gedreht. Sie dreht sich nicht.'],
  },
  zahnrad: {
    mega: ['Hallo Zahnrad! Läuft wie geschmiert!', 'Industrie trifft Brunnen! Hallo!', 'Alles greift ineinander: BrunnenTV!'],
    chat: ['Zahnrad ⚙️', 'Läuft wie geschmiert ⚙️💦', 'Industriebrunnen 😍', 'Mehr Öl! 😂⚙️'],
    omi: ['Das Zahnrad greift in nichts. Aber es sieht sehr fleißig aus.', 'Ein Zahnrad am Brunnen. Als Maschine fühle ich mich hier verstanden.'],
  },
  zirbel: {
    mega: ['Eine Zirbelnuss! Hallo!', 'Hallo Zirbel! Was für ein Zapfen!', 'Zirbel gesichtet! BrunnenTV!'],
    chat: ['Die Zirbelnuss ✨', 'Ist das ein Tannenzapfen? 🌲😂', 'Zirbel! Wie in Augsburg'],
    omi: ['Die Zirbelnuss ist kein Tannenzapfen. Ich wurde dazu mehrfach korrigiert.', 'Eine Zirbelnuss am Brunnen. Ich habe die Schuppen gezählt und mich verzählt.'],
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
 * dazu fakt (ein Zuschauer weiß etwas darüber; nur, was sicher stimmt). Sie gehen den Sätzen der Figur vor. Ein Brunnen
 * im Festschmuck hat eigene Sätze ('Birx:ostern', brunnenpass.js kleidKey).
 */
export const ECHT = {
  ...GESCHICHTEN,
  'Alsdorf': {
    mega: ['Alaaf, Alsdorf!', 'Hallo, Karnevalsbrunnen!'],
    chat: ['Ein ganzes Schiff voller Narren 🎉'],
    omi: ['Der Narr steht ganz oben im Mast. Von da sieht er als Erster, wo es Kamelle gibt.'],
    fakt: 'Den Karnevalsbrunnen in Alsdorf schuf der Bildhauer Bonifatius Stirnberg.',
  },
  'Altdorf bei Nürnberg': {
    mega: ['Wallenstein, grüß dich!', 'Hallo, Wallensteinbrunnen!'],
    chat: ['Mit Federhut zum BrunnenTV'],
    omi: ['Wallenstein hat Gesellschaft im Wasser. Seine Feder ist trotzdem am höchsten.'],
    fakt: 'Der Wallensteinbrunnen in Altdorf steht vor dem Gebäude der Polizeiwache.',
  },
  'Amsterdam': {
    mega: ['Pas op, Amsterdam!', 'Hallo, Fontein Haarlemmerplein!'],
    chat: ['Wer schafft es trocken durch alle drei Reihen?'],
    omi: ['Drei Streifen mit je vierzehn Düsen. Zusammen sind das zweiundvierzig.'],
    fakt: 'Auf dem Haarlemmerplein bleibt der Brunnen mittwochs aus. Dann ist dort Markt.',
  },
  'Arnhem': {
    mega: ['Eine Libelle im Anflug!', 'Hallo, AKU-fontein!'],
    chat: ['Eine Libelle am langen Pfeiler'],
    omi: ['Vier schmale Flügel und ein hoher Pfeiler. Die Libelle hat den besten Platz am Becken.'],
    fakt: 'Die AKU-fontein auf dem Arnheimer Willemsplein wurde 1961 eingeweiht. Ihre Figur heißt Libelle.',
  },
  'Bad Arolsen': {
    mega: ['Grüße in die Große Allee!', 'Hallo, Kreuslerbrunnen!'],
    chat: ['Ein Brunnen mit eingebauter Bank'],
    omi: ['Links eine Bank, rechts eine Bank. In der Mitte schaut ein Gesicht aus dem Stein.'],
    fakt: 'Der Kreuslerbrunnen steht an der Großen Allee in Bad Arolsen und ist als Kulturdenkmal erfasst.',
  },
  'Bad Godesberg': {
    mega: ['Zwei Quellen zur Wahl!', 'Hallo, Draitschbrunnen an der Brunnenallee!'],
    chat: ['Zwei Hähne, ein Pavillon'],
    omi: ['Zwei Hähne hinter der offenen Seite. Ich nehme von jedem einen Schluck.'],
    fakt: 'Seit 1977 gibt es an der Godesberger Brunnenallee einen Pavillon für den Ausschank beider Mineralwässer.',
  },
  'Bad Orb': {
    mega: ['Das Rad überrascht mich!', 'Hallo, Rad am Marktbrunnen!'],
    chat: ['Ein goldenes Rad da oben ☸️'],
    omi: ['Ein Rad mit sechs Speichen. Es sitzt oben auf dem Pfeiler und dreht sich keinen Millimeter.'],
    fakt: 'Das Rad aus der Zeit des Erzstifts Mainz schmückt auch den Bad Orber Marktbrunnen.',
  },
  'Bad Salzschlirf': {
    mega: ['Zum Wohl, Bad Salzschlirf!', 'Hallo, Bonifaziusbrunnen!'],
    chat: ['Einmal zapfen, bitte!'],
    omi: ['Rote Fliesen, ein weißes Bild im Kranz und ein Hahn. So fein wird hier gezapft.'],
    fakt: 'Der 1746 erbohrte Bonifaziusbrunnen trug zum Ruf von Salzschlirf als Heilbad bei.',
  },
  'Bad Windsheim': {
    mega: ['Kaiser Karl, guten Tag!', 'Hallo, Schöner Brunnen am Weinmarkt!'],
    chat: ['Das Gitter hat lauter Rauten!'],
    omi: ['Der Kaiser steht hoch auf der glatten Säule. Um das Becken läuft ein Gitter aus Rauten.'],
    fakt: 'Am Bad Windsheimer Weinmarkt steht seit 1904 eine Kopie der Figur Karls VI.',
  },
  'Baden-Baden': {
    mega: ['So viele Stufen, so viel Wasser!', 'Hallo, Grotte da oben!'],
    chat: ['Die vielen Stufen bis ins Tal!'],
    omi: ['Oben drei Bögen, unten ein rundes Becken. Dazwischen hüpft das Wasser von Stein zu Stein.'],
    fakt: 'Das Paradies am Annaberg in Baden-Baden überwindet im Original vierzig Meter Höhenunterschied.',
  },
  'Bilbao': {
    mega: ['Kaixo, Bilbao!', 'Hallo, Fuente de Doña Casilda!'],
    chat: ['Das ist eine Bühne für Wasser'],
    omi: ['Von den Säulen aus hätte ich alle Wasserbögen auf einmal im Blick.'],
    fakt: 'Im Park Doña Casilda in Bilbao gibt es an Festtagen Wasserspiele mit Licht und Musik.',
  },
  'Binz': {
    mega: ['Wie spät ist es in Binz?', 'Hallo, Brunnen an der Normaluhr!'],
    chat: ['Die Uhr steht mittendrin'],
    omi: ['Links Wasser, rechts Wasser und dazwischen die Uhr. Zu spät kommt hier keiner.'],
    fakt: 'Am Ende der Binzer Hauptstraße treffen an der Strandpromenade Brunnen und Normaluhr aufeinander.',
  },
  'Bischofsheim in der Rhön': {
    mega: ['Zwei auf einen Streich!', 'Hallo, Eisenplatten am Markt!'],
    chat: ['Die Platten passen genau zusammen'],
    omi: ['Einer ist achteckig, der andere lang. Beide tragen Platten aus Eisen mit lauter Bildern.'],
    fakt: 'Zwei Brunnen auf dem Bischofsheimer Marktplatz sind von verzierten Gusseisenplatten umgeben.',
  },
  'Bludenz': {
    mega: ['Grüß Gott, Bludenz!', 'Hallo, Nepomukbrunnen!'],
    chat: ['Blumen zu Füßen von Nepomuk 🌸'],
    omi: ['Acht Ecken und vier lange Rohre. Nepomuk behält von oben alles im Blick.'],
    fakt: 'Johann Ladner gestaltete den Bludenzer Nepomukbrunnen von 1730.',
  },
  'Bremerhaven': {
    mega: ['Sieben Sterne am Tag!', 'Hallo, Großer Wagen am Stadtpark!'],
    chat: ['Der Große Wagen aus Granit ✨'],
    omi: ['Sieben Stelen bilden den Großen Wagen. Auf jeder glänzt eine schwarze Halbkugel.'],
    fakt: 'Der Brunnen am Eingang zum Stadtpark in Lehe zeichnet das Sternbild mit sieben Granitstelen nach.',
  },
  'Béziers': {
    mega: ['Bon courage, Atlas!', 'Hallo, Fontaine du Titan!'],
    chat: ['Er trägt einfach die ganze Welt 🌍'],
    omi: ['Ganz oben stemmt Atlas die Kugel. Unten kommt das Wasser aus dem Mund von Pan.'],
    fakt: 'Die 1892 eingeweihte Fontaine du Titan im Park der Dichter ist mit ihrem Felssockel 17 Meter hoch.',
  },
  'Bühl': {
    mega: ['Grüße in den Stadtgarten!', 'Hallo, Stadtgarten-Brunnen!'],
    chat: ['Hier reicht ein halber Großherzog'],
    omi: ['Zwei Treppen führen zum Großherzog. Das Wasser nimmt den Weg dazwischen.'],
    fakt: 'Der Brunnen im Bühler Stadtgarten trägt eine Bronzebüste von Großherzog Friedrich I. von Baden.',
  },
  'Callenberg': {
    mega: ['Ritter Kunz auf Sendung!', 'Hallo, Kunz von Kaufungen!'],
    chat: ['Links und rechts eine Tafel'],
    omi: ['Der Ritter steht genau zwischen zwei Tafeln. Von hier kann ich beide sehen.'],
    fakt: 'Die Brunnenfigur im Zentrum von Callenberg erinnert am früheren Rittergut an Kunz von Kaufungen.',
  },
  'Coburg': {
    mega: ['Der Löwe hat Dienst!', 'Hallo, Spenglersbrunnen!'],
    chat: ['Das Schild gehört dem Löwen 🦁'],
    omi: ['Acht Ecken unten, eine Säule in der Mitte. Der Löwe hält sein Schild gut fest.'],
    fakt: 'Der Coburger Spenglersbrunnen steht an der Einmündung der Ketschengasse in den Markt.',
  },
  'Cuxhaven': {
    mega: ['Acht Ecken, ahoi!', 'Hallo, Ziegelbrunnen an der Alten Liebe!'],
    chat: ['Die Fugen sind versetzt!'],
    omi: ['Auf jeder Seite strahlt ein heller Stein wie eine kleine Sonne. Und das bei jedem Wetter.'],
    fakt: 'Der achteckige Ziegelbrunnen an der Alten Liebe in Cuxhaven stammt von 1927.',
  },
  'Davos': {
    mega: ['Hals- und Beinbruch!', 'Hallo, Skistürze-Brunnen!'],
    chat: ['Das tut schon beim Zusehen weh ⛷'],
    omi: ['In jeder Wabe stürzt einer. Da bleibe ich lieber bei vier Rädern.'],
    fakt: 'Davos hat dem Skifahren auch einen Brunnen mit dem Namen Skistürze gewidmet.',
  },
  'Dreieich': {
    mega: ['Die Schnecke hat Vorfahrt!', 'Hallo, Schneckenbrunnen in Buchschlag!'],
    chat: ['Eine Schnecke aus Metall 🐌'],
    omi: ['Lauter blaue und grüne Steinchen. Das Wasser läuft von einem Becken ins nächste.'],
    fakt: 'Bernd Rosenheim entwarf den Schneckenbrunnen mit seinen Wasserterrassen für Dreieich-Buchschlag.',
  },
  'Eckernförde': {
    mega: ['Land in Sicht, Gefion!', 'Hallo, Gefion-Brunnen!'],
    chat: ['Zwei Fische spucken um die Wette 🐟'],
    omi: ['Gefion hat ihre Söhne gleich mitgebracht. Von da oben haben alle drei gute Sicht.'],
    fakt: 'Am Gefion-Brunnen in Eckernförde steht eine Kopie der Galionsfigur der Fregatte Gefion.',
  },
  'Eltville am Rhein': {
    mega: ['Eimer frei, Eltville!', 'Hallo, Ziehbrunnen in der Kirchgasse!'],
    chat: ['Ein runder Schacht im Hof'],
    omi: ['Ein schmaler Bügel spannt sich über den runden Stein. Der Eimer hängt genau mittig.'],
    fakt: 'Der Hof Langwerth von Simmern in der Eltviller Kirchgasse hat einen runden Sandsteinbrunnen.',
  },
  'Eschborn': {
    mega: ['Hallo, Eschborn!', 'Hallo, Dorfbrunnen zur Ersterwähnung!'],
    chat: ['Das Wasser springt unter dem Bogen'],
    omi: ['Der Bogen kommt nur auf einer Seite an. Auf der anderen hört er einfach auf.'],
    fakt: 'Der Eschborner Dorfbrunnen erinnert an die erste Erwähnung als Aschenbrunne im Jahr 770.',
  },
  'Flörsheim am Main': {
    mega: ['Ein Brunnen aus Kanalrohren!', 'Hallo, Berliner Brunnen am Main!'],
    chat: ['Waren das mal Rohre?'],
    omi: ['Lauter runde Öffnungen. Aus so einem einfachen Stück Rohr kann ein ganzer Brunnen werden.'],
    fakt: 'Für den Berliner Brunnen in Flörsheim wurden vorgefertigte Kanalrohre verwendet.',
  },
  'Friedrichshafen': {
    mega: ['Der Zeppelin hat ein Gesicht!', 'Hallo, Buchhornbrunnen!'],
    chat: ['Aus dem Horn fallen lauter Zahnräder', 'Der Seehase vorn spuckt in die Stufe'],
    omi: ['Eine Buche und ein Horn. So hieß die Stadt früher, Buchhorn.'],
    fakt: 'Die Buche und das Horn stehen für Buchhorn, wie Friedrichshafen früher hieß. Gebaut hat ihn 2001 das Ehepaar Rumpf und sich selbst als zwei Mäuse auf den Rand gesetzt.',
  },
  'Friedrichstadt': {
    mega: ['Moin, Friedrichstadt!', 'Hallo, Brunnenhäuschen am Markt!'],
    chat: ['Ein Gedicht an jeder Seite'],
    omi: ['Blau und weiß mit vier spitzen Giebeln. Darunter wohnt eine schwarze Pumpe.'],
    fakt: 'Vier plattdeutsche Wassersprüche von Klaus Groth schmücken das Friedrichstädter Brunnenhäuschen von 1879.',
  },
  'Geiselwind': {
    mega: ['Hallo, Nepomuk!', 'Hallo, Johannisbrunnen!'],
    chat: ['Zwei Rohre für einen langen Trog'],
    omi: ['Ein Kranz aus Sternen um den Kopf und das Kreuz in der Hand. Das ist Nepomuk.'],
    fakt: 'Auf dem Geiselwinder Marktplatz steht der heilige Johannes Nepomuk auf dem Johannisbrunnen.',
  },
  'Horn-Bad Meinberg': {
    mega: ['Willkommen im Kurpark!', 'Hallo, Brunnentempel!'],
    chat: ['Ein runder Tempel für ein Glas Wasser'],
    omi: ['Zwölf Säulen tragen das grüne Dach. Darunter steht das Wasser im Glas.'],
    fakt: 'Im Zentrum des Kurparks in Bad Meinberg stand schon ab 1768 ein Brunnenhaus. Das erste war achteckig.',
  },
  'Idstein': {
    mega: ['Wasser marsch in Heftrich!', 'Hallo, Laufbrunnen in Heftrich!'],
    chat: ['Der Brunnen trägt einen Spitzhut 😄'],
    omi: ['Oben ein spitzes Dach, darunter das Rohr. Vorn am Trog zähle ich drei verzierte Felder.'],
    fakt: 'In der Wilhelmstraße in Idstein-Heftrich ersetzte ein Betontrog den alten Trog aus Gusseisen.',
  },
  'Jakobsbad': {
    mega: ['Grüezi am Kronberg!', 'Hallo, Jakobsbrunnen am Kronberg!'],
    chat: ['Frisch aus der Felswand in den Trog'],
    omi: ['Der Felsen trägt eine Frisur aus Gras. Meine sitzt nach der Bergtour auch nicht besser.'],
    fakt: 'Westlich der Kapelle St. Jakob am Kronberg liegt auf 1515 Metern der Jakobsbrunnen.',
  },
  'Kapstadt': {
    mega: ['Grüße ans Kap!', 'Hallo, Adderley Street Fountain!'],
    chat: ['Rundherum stehen Palmen 🌴'],
    omi: ['Der hohe Strahl steht in der Mitte. Durch die Palmwedel sehe ich die kleineren Bögen.'],
    fakt: 'Die Adderley Street Fountain steht in Kapstadt in einem kleinen Park in einem Kreisverkehr.',
  },
  'Kleve': {
    mega: ['Hals lang, Kleve!', 'Hallo, Schwanenbrunnen!'],
    chat: ['Der Schwan ist der Chef im Hof'],
    omi: ['Zwei Schalen, und obendrauf reckt der Schwan den Hals. Er hat die bessere Aussicht.'],
    fakt: 'Im Innenhof der Klever Schwanenburg steht der Schwanenbrunnen von Alfred Sabisch.',
  },
  'Königsbrunn': {
    mega: ['Hier fing alles an!', 'Hallo, Historischer Königsbrunnen!'],
    chat: ['Der Brunnen hat ein eigenes Häuschen'],
    omi: ['Unter dem roten Dach steht eine Bank. So bleibt man beim Brunnengucken trocken.'],
    fakt: 'Der Historische Königsbrunnen an der Haunstetter Straße ist einer der drei Urbrunnen von Königsbrunn.',
  },
  'Lahnstein': {
    mega: ['Einmal pumpen, bitte!', 'Hallo, Eiserner Pumpbrunnen!'],
    chat: ['Unten blüht der Trog 🌷'],
    omi: ['Vier Beine aus Eisen und oben lauter Ranken. Der Trog hat sich Blumen angesteckt.'],
    fakt: 'Der gusseiserne Pumpbrunnen in Oberlahnstein stammt aus der zweiten Hälfte des 19. Jahrhunderts.',
  },
  'Landshut': {
    mega: ['Die Kappe sitzt!', 'Hallo, Narrenbrunnen an der Altstadt!'],
    chat: ['Der Narr hat das letzte Wort'],
    omi: ['Ein Narr aus Bronze über dem dunklen Becken. Der lacht auch bei Regen.'],
    fakt: 'Am Landshuter Narrenbrunnen zweigt die Ländgasse von der Altstadt ab.',
  },
  'Lörrach': {
    mega: ['Grüße aus Lörrach!', 'Hallo, Marktbrunnen aus Jurakalk!'],
    chat: ['Der helle Stein leuchtet richtig'],
    omi: ['Heller Kalkstein bis zur Spitze. Drei lange Rohre reichen weit über das Wasser.'],
    fakt: 'Urs Bargetzi nahm für Lörrachs Marktbrunnen von 1838 einen Brunnen am Basler Münsterberg zum Vorbild.',
  },
  'Malmö': {
    mega: ['Hej, Malmö!', 'Hallo, Fem fontäner och ett klot!'],
    chat: ['Fünf Fontänen und eine Kugel'],
    omi: ['Fünf kleine Fontänen stehen im Bogen. Die Kugel hält sich aus dem Wasser heraus.'],
    fakt: 'Sivert Lindblom gestaltete für den Gustav Adolfs torg in Malmö fünf Fontänen und eine Kugel.',
  },
  'Newport Beach': {
    mega: ['Eine Blüte unter Wasser!', 'Hallo, Iris Fountain!'],
    chat: ['Am Grund liegt eine Blume 🌸'],
    omi: ['Zwölf Blätter aus Mosaik liegen unter Wasser. Gießen muss diese Blume keiner.'],
    fakt: 'Die Iris Fountain entstand in einem runden Hof im Einkaufszentrum Fashion Island in Newport Beach.',
  },
  'Paderborn': {
    mega: ['Hallo, Neptun!', 'Hallo, Neptun am Dom!'],
    chat: ['Neptun im Wellengang 🌊'],
    omi: ['Unter Neptun türmen sich die Wellen aus Bronze. Mir reicht schon das Spritzwasser.'],
    fakt: 'Josef Rikus gestaltete den Neptunbrunnen vor dem Paderborner Dom.',
  },
  'Pfronten': {
    mega: ['Na, wer spritzt hier wen nass?', 'Hallo, Brunnen mit Bub und Mädchen!'],
    chat: ['Der Junge trägt eine Schirmmütze 🧢'],
    omi: ['Sie sitzt auf dem Rand, er streckt den Arm aus. Gleich wird einer von beiden nass.'],
    fakt: 'In Pfronten spielen zwei Kinder aus Bronze an einem runden Brunnen mit dem Wasser.',
  },
  'Prien am Chiemsee': {
    mega: ['Grüß dich, Katharina!', 'Hallo, Katharina am Markt!'],
    chat: ['Ein Rad mitten am Wasser'],
    omi: ['Am Fuß von Katharina erkenne ich das Rad. Der Beckenrand schwingt in vier Bögen.'],
    fakt: 'Friedrich Lommel schuf die Priener Brunnenfigur der heiligen Katharina 1923.',
  },
  'Rastatt': {
    mega: ['Fahne hoch, Rastatt!', 'Hallo, Bernhardusbrunnen!'],
    chat: ['Zwei Delfine füllen die Muscheln 🐬'],
    omi: ['Beim Fahnenträger lohnt sich der zweite Blick. Am roten Stein sitzt ein Medaillon.'],
    fakt: 'Der Bernhardusbrunnen aus rotem Sandstein wurde 1776 in Rastatt vollendet.',
  },
  'Rattenberg': {
    mega: ['Guten Tag, Notburga!', 'Hallo, Notburgabrunnen!'],
    chat: ['Mitten in der Stadt schon Erntezeit 🌾'],
    omi: ['Roter Stein unten, Notburga oben. Die Sichel hält sie immer noch griffbereit.'],
    fakt: 'Der Stadtbrunnen in der Rattenberger Hassauerstraße ist der heiligen Notburga gewidmet.',
  },
  'Rendsburg': {
    mega: ['Moin, Rendsburg!', 'Hallo, Gerhard-Brunnen!'],
    chat: ['Ganz in Grün bis zur goldenen Spitze'],
    omi: ['Ein Kirchturm im Kleinformat, nur mit Wasser drumherum. Zum Läuten fehlt die Glocke.'],
    fakt: 'Die Inschrift am Rendsburger Schlossplatz erinnert an Graf Gerhard und den Nikolaustag 1339.',
  },
  'Reutte (Österreich)': {
    mega: ['Wasser marsch, Florian!', 'Hallo, Florian am Kög!'],
    chat: ['Zum Glück ist der Eimer voll'],
    omi: ['Florian gießt am kleinen Haus vorbei ins Becken. Das Haus hat ja auch nicht gebrannt.'],
    fakt: 'Am Brunnen von 1992 in Reutte steht eine geschnitzte Floriansfigur aus dem 19. Jahrhundert.',
  },
  'Rüdesheim': {
    mega: ['Wasser für Rüdesheim!', 'Hallo, Säulenpumpe am Rhein!'],
    chat: ['Am Rhein gibt es doch Wasser!'],
    omi: ['Schmale Säule, langer Griff und ein kleines Auffangbecken direkt unter dem Auslauf.'],
    fakt: 'Eine gusseiserne Pumpe gehörte um 1900 zur öffentlichen Wasserversorgung in Rüdesheim am Rhein.',
  },
  'Schneverdingen': {
    mega: ['Moin, Schneverdingen!', 'Hallo, Stadtbrunnen mit Baumstumpf!'],
    chat: ['Aus dem Baumstumpf sprudelt es 🌳'],
    omi: ['Einer stemmt einen ganzen Findling. Mir reicht schon der Korb mit den Getränken.'],
    fakt: 'Frijo Müller-Beleckes Stadtbrunnen in Schneverdingen wurde am 12. Oktober 1996 eingeweiht.',
  },
  'Seefeld in Tirol': {
    mega: ['Servus, Seefeld!', 'Hallo, Maria am Dorfplatz!'],
    chat: ['Der Trog wird nach oben breiter'],
    omi: ['Die schmale Marienfigur steht hoch über einem Steintrog mit acht schrägen Wänden.'],
    fakt: 'Der Seefelder Dorfbrunnen wurde um 1960 aufgestellt. Die Maria stammt von Johann Schwenninger.',
  },
  'Soest': {
    mega: ['Ein Gedicht für Soest!', 'Hallo, Freiligrath-Brunnen!'],
    chat: ['Ein Brunnen mit eigenem Dach'],
    omi: ['Vier Pfeiler tragen das Dach, und oben schaut der Dichter aus seinem runden Rahmen.'],
    fakt: 'Georg Hengstenbergs Sandsteinbrunnen für Ferdinand Freiligrath wurde 1910 in Soest enthüllt.',
  },
  'Soltau': {
    mega: ['Ja, ich will!', 'Hallo, Heiratsbrunnen!'],
    chat: ['Die beiden haben Ja gesagt 💍'],
    omi: ['Die zwei stehen mitten im Wasser. Kalte Füße hat trotzdem keiner bekommen.'],
    fakt: 'Karlheinz Goedtke schuf den Soltauer Heiratsbrunnen 1978 am Hagen.',
  },
  'Speyer': {
    mega: ['Eine Brezel, bitte!', 'Hallo, Brezelbrunnen!'],
    chat: ['Die Brezel ist fast so groß wie der Bub 🥨'],
    omi: ['Zwei Schlaufen, ein Knoten und mittendrin der Brezelbub. Jetzt habe ich Hunger.'],
    fakt: 'Seit 1953 gehört der Brezelbub von Karl Wex zum Handwerkerbrunnen am Speyerer Königsplatz.',
  },
  'Timmendorfer Strand': {
    mega: ['Moin, Seepferdchen!', 'Hallo, ihr drei Seepferdchen!'],
    chat: ['Gleich drei Seepferdchen 🐚'],
    omi: ['Drei Seepferdchen und ringsum sprudelt es. Fehlt nur das Meer.'],
    fakt: 'Der Seepferdchenbrunnen steht im Neuen Kurpark am Timmendorfer Strand.',
  },
  'Traben-Trarbach': {
    mega: ['Durst hinter Gittern!', 'Hallo, Ziehbrunnen von 1754!'],
    chat: ['Oben wacht ein Lämmchen 🐑'],
    omi: ['Hinter dem Gitter wartet eine Winde aus Holz. Kurbeln darf hier wohl niemand mehr.'],
    fakt: 'Am Ziehbrunnen in der Kordelstraße in Traben-Trarbach steht die Jahreszahl 1754.',
  },
  'Uelzen': {
    mega: ['Grüße in den Innenhof!', 'Hallo, Friedrich-Ebert-Brunnen!'],
    chat: ['Der ganze Hof guckt zu'],
    omi: ['Die Häuser bilden einen Halbkreis um den Brunnen. Jedes Fenster hat einen Logenplatz.'],
    fakt: 'Ein Wohnensemble von 1928 gruppiert sich in Uelzen um den Friedrich-Ebert-Brunnen.',
  },
  'Ulrichstein': {
    mega: ['Ein Schattenplatz!', 'Hallo, Dorfbrunnen bei den Linden!'],
    chat: ['Gleich zwei Bäume für die Pumpe 🌳'],
    omi: ['Zwei Linden flankieren die Pumpe. Unter den beiden Kronen würde ich gerne parken.'],
    fakt: 'Beim früheren Amtsgericht von Ulrichstein stehen zwei historische Linden am Dorfbrunnen.',
  },
  'Vohenstrauß': {
    mega: ['Wächter aus Granit!', 'Hallo, Granitbrunnen am Marktplatz!'],
    chat: ['Die runden Poller passen auf das Wasser auf'],
    omi: ['Rund um den Trog stehen dicke Steine. Da parkt bestimmt keiner aus Versehen drin.'],
    fakt: 'Am Marktplatz von Vohenstrauß stehen runde Poller aus Granit um den Brunnen.',
  },
  'Wurzen': {
    mega: ['Ahoi, Ringelnatz!', 'Hallo, Ringelnatz am Markt!'],
    chat: ['Die Gesichter tragen alle Matrosenmützen'],
    omi: ['Rund um den Pfeiler spucken kleine Matrosen Wasser. Seegang gibt es trotzdem keinen.'],
    fakt: 'Wurzen widmete seinen Marktbrunnen 1983 dem hier geborenen Dichter Joachim Ringelnatz.',
  },
  'Wüstenrot': {
    mega: ['Kinder, das Wasser ist da!', 'Hallo, Kinderbrunnen!'],
    chat: ['Zwei tuscheln am Rand, eins winkt vom Stein'],
    omi: ['Die Kinder sitzen am Rand und die Füße sind schon nass. So habe ich das auch gemacht.'],
    fakt: 'Auf dem Brunnen in der Ortsmitte von Wüstenrot sitzen Kinder aus Bronze.',
  },
  'Zgorzelec': {
    mega: ['Dzień dobry!', 'Hallo, Parkfontäne!'],
    chat: ['Ein Strahl steht gerade, fünf lehnen sich an'],
    omi: ['In der Mitte geht es hoch hinaus. Die anderen Strahlen machen lieber einen Bogen.'],
    fakt: 'In einem Park in Zgorzelec steht ein großer, runder Springbrunnen aus Beton.',
  },
  'Amman': {
    mega: ['Marhaba, Amman!', 'Hallo, Nymphäum von Philadelphia!'],
    chat: ['Wie eine Bühne für das Wasser'],
    omi: ['Drei große Nischen und viele kleine. Dahinter könnte sich der ganze Chat verstecken.'],
    fakt: 'Das römische Nymphäum ist heute nur teilweise erhalten. Amman hieß in der Antike Philadelphia.',
  },
  'Anaheim': {
    mega: ['Licht an in Anaheim!', 'Hallo, Farben der Lagune!'],
    chat: ['Die Farben wandern von Düse zu Düse 🌈'],
    omi: ['Hinten große Bögen, vorn kleine Hüpfer. Das ist Wasserballett mit bunten Lampen.'],
    fakt: 'Vorbild ist die Wassershow World of Color im Freizeitpark in Anaheim.',
  },
  'Arles': {
    mega: ['Salut, Arles!', 'Hallo, Fontaine de l’Obélisque!'],
    chat: ['Vier Löwen liegen unter dem Obelisken 🦁'],
    omi: ['Über den Löwen wird der Stein immer schmaler. Mein Blick wandert bis zur Spitze.'],
    fakt: 'Der römische Obelisk auf der Place de la République stand einst im Zirkus von Arles.',
  },
  'Aschaffenburg': {
    mega: ['Ein Dorf im Park!', 'Hallo, Ziehbrunnen im Dörfchen!'],
    chat: ['Fünf Häuser für einen Eimer 🏡'],
    omi: ['Die fünf kleinen Häuser haben einen gemeinsamen Ziehbrunnen. Das spart Wege.'],
    fakt: 'Im Park Schönbusch gruppieren sich seit 1788 fünf Häuschen um einen Ziehbrunnen.',
  },
  'Bad Hersfeld': {
    mega: ['Hallo, Lullus!', 'Hallo, Lullusbrunnen!'],
    chat: ['Die hohe Mütze ist eine Mitra!'],
    omi: ['Der Bischof hat einen Krummstab. Das obere Ende rollt sich fast zu einem Kreis.'],
    fakt: 'Seit 1866 erinnert eine Bischofsfigur auf dem Brunnen vor dem Rathaus an den Stadtgründer.',
  },
  'Bad Homburg vor der Höhe': {
    mega: ['Gute Gesundheit!', 'Hallo, Elisabethenbrunnen!'],
    chat: ['Die Göttin hat ein Dach über dem Kopf'],
    omi: ['Die Figur unter dem runden Dach ist Hygieia. Für Gesundheit ist sie die richtige Adresse.'],
    fakt: 'Die Homburger Quelle ist nach Prinzessin Elisabeth benannt. Die Figur im Tempel stellt Hygieia dar.',
  },
  'Bergen': {
    mega: ['Hei, Bergen!', 'Hallo, Fontäne im Lille Lungegårdsvann!'],
    chat: ['Wer zählt alle Düsen mit?'],
    omi: ['Zwanzig rundherum und eine in der Mitte. Einundzwanzig Düsen im Achteck.'],
    fakt: 'Die 2004 eröffnete Fontäne im achteckigen See von Bergen hat 21 Düsen und 36 Scheinwerfer.',
  },
  'Bielefeld': {
    mega: ['Merkur hebt ab!', 'Hallo, Merkurbrunnen!'],
    chat: ['Der fliegt ja auf einem Ring 😮'],
    omi: ['Der Götterbote liegt waagerecht in der Luft. Ich bekomme schon vom Zusehen Rücken.'],
    fakt: 'Der Merkurbrunnen zog vom Alten Markt auf den Bunnemannplatz um.',
  },
  'Bochum': {
    mega: ['Nächster Halt, Bochum!', 'Hallo, Lokomobile!'],
    chat: ['Räder und Bullaugen auf Stelzen 🚂'],
    omi: ['Räder, Rohre und Bullaugen auf fünf Stangen. Oben rinnt es aus einem kleinen Pilz.'],
    fakt: 'In Dahlhausen baute Hermann Kunkler eine Brunnenskulptur mit Teilen, die das Wasser bewegt.',
  },
  'Bonn': {
    mega: ['Gänse, bitte sammeln!', 'Hallo, Martinsbrunnen am Münster!'],
    chat: ['Eine Gans haut schon ab 😂'],
    omi: ['Die vier Kinder treiben die Gänse zusammen. Die Gänse haben einen anderen Plan.'],
    fakt: 'Der Bildhauer nannte die Szene am Bonner Münster selbst „Martinitreiben“.',
  },
  'Buxtehude': {
    mega: ['Ich bin schon da!', 'Hallo, Has’-und-Igel-Brunnen!'],
    chat: ['Der Igel gewinnt schon wieder 🦔'],
    omi: ['Der Hase fliegt über den Acker. An jedem Ende wartet ein Igel und ist schon da.'],
    fakt: 'Fritz Fleer gestaltete den Has’-und-Igel-Brunnen in Buxtehude 1968.',
  },
  'Chemnitz': {
    mega: ['Glück auf, Saxonia!', 'Hallo, Saxoniabrunnen!'],
    chat: ['Schmied links, Spinnerin rechts'],
    omi: ['Saxonia steht ganz oben. Die beiden Figuren unten haben Hammer und Spindel mitgebracht.'],
    fakt: 'Auf dem Chemnitzer Johannisplatz stehen wieder Saxonia, Schmied und Spinnerin am Brunnen.',
  },
  'Cochem': {
    mega: ['Hallo an der Mosel!', 'Hallo, Martinsbrunnen am Markt!'],
    chat: ['Martin teilt seinen Mantel'],
    omi: ['Das Pferd steht auf den Hinterbeinen. Martin teilt trotzdem in Ruhe seinen Mantel.'],
    fakt: 'Die Bronzefigur des heiligen Martin vor dem Cochemer Rathaus stammt von 1935.',
  },
  'Céret': {
    mega: ['Neunmal Wasser, bitte!', 'Hallo, Fontaine des Neuf Jets!'],
    chat: ['Der Löwe hat neun Wasserhähne 🦁'],
    omi: ['Aus der Schale fallen neun Strahlen. Der Löwe darüber bleibt trocken.'],
    fakt: 'Der Löwe von Céret wechselte im Lauf der Geschichte sogar seine Blickrichtung.',
  },
  'Dortmund': {
    mega: ['Ein Tusch für den Markt!', 'Hallo, Bläserbrunnen!'],
    chat: ['So ein Horn passt in keinen Rucksack 🎺'],
    omi: ['Der Bläser hält sein gewundenes Horn bereit. Unter ihm sprudeln vier Steintische.'],
    fakt: 'Der Bläserbrunnen auf dem Alten Markt in Dortmund wurde 1901 gebaut.',
  },
  'Erlangen': {
    mega: ['Grüße in den Schlossgarten!', 'Hallo, Hugenottenbrunnen!'],
    chat: ['Auf dem Felsen sitzen überall Figuren 👀'],
    omi: ['Familien, Götter und ganz oben der Markgraf. Drei Stockwerke aus Fels.'],
    fakt: 'Der Erlanger Schlossgarten hat seit 1706 einen Brunnen mit einem Felsenberg im ovalen Becken.',
  },
  'Essen': {
    mega: ['Volltreffer in Essen!', 'Hallo, Kugel am Kennedyplatz!'],
    chat: ['Von vier Seiten auf die Kugel 🎯'],
    omi: ['Vier Rohre zielen auf die Kugel. Sie schaut nur zur Hälfte heraus, das ist klug.'],
    fakt: 'Vier Wasserstrahlen zielen am Essener Kennedyplatz auf eine Kugel.',
  },
  'Frankfurt (Oder)': {
    mega: ['Sieben Raben auf Sendung!', 'Hallo, Sieben-Raben-Brunnen!'],
    chat: ['Links leuchtet ein goldener Mond 🌙'],
    omi: ['Der größte Rabe sitzt ganz oben. Einer wartet lieber draußen auf der Stufe.'],
    fakt: 'Der Name des Frankfurter Nachbarhauses „Sieben Raben“ gab Horst Engelhardt das Motiv für den Baum.',
  },
  'Freising': {
    mega: ['Grüß Gott, Andreas!', 'Hallo, Andreasbrunnen!'],
    chat: ['Das X sieht man schon von Weitem'],
    omi: ['Das schräge Kreuz gehört zu Andreas. Das kleine Becken hat acht Seiten.'],
    fakt: 'Auf dem Freisinger Domberg steht der Andreasbrunnen von 1697.',
  },
  'Fritzlar': {
    mega: ['Roland, grüß dich!', 'Hallo, Rolandsbrunnen!'],
    chat: ['Roland mit eigener Wetterfahne 🌬️'],
    omi: ['Roland hält die Wetterfahne fest. Dann weiß er immer, woher der Wind weht.'],
    fakt: 'Der Rolandsbrunnen steht am Fritzlarer Marktplatz bei der ehemaligen Münze.',
  },
  'Gera': {
    mega: ['Hallo, Löwenbändiger!', 'Hallo, Simsonbrunnen!'],
    chat: ['Der Löwe spuckt im hohen Bogen 🦁'],
    omi: ['Simson hält den Löwen fest. Das Wasser schießt dem Löwen vor Schreck aus dem Maul.'],
    fakt: 'Der Simsonbrunnen stand früher in einer Ecke des Geraer Markts. Erst 1823 rückte er in die Mitte.',
  },
  'Graz': {
    mega: ['Servus, Erzherzog!', 'Hallo, Erzherzog-Johann-Brunnen!'],
    chat: ['Vier Flüsse auf dem Hauptplatz'],
    omi: ['Oben steht Johann. Die vier Flüsse darunter sind hier als Figuren zu Gast.'],
    fakt: 'Am Grazer Hauptplatz stehen die vier Flussfiguren für Mur, Enns, Drau und Sann.',
  },
  'Göteborg': {
    mega: ['Hej, Poseidon!', 'Hallo, Poseidon am Götaplatsen!'],
    chat: ['Der Fisch in der Hand spritzt!'],
    omi: ['Links spritzt der Fisch, rechts tropft die Muschel. Poseidon hat alle Hände voll zu tun.'],
    fakt: 'Carl Milles schuf für Göteborg einen sieben Meter hohen Poseidon aus Bronze.',
  },
  'Herford': {
    mega: ['Fahnen hoch!', 'Hallo, Neustädter Brunnen!'],
    chat: ['Der kleine Ritter steht ganz oben 🛡️'],
    omi: ['Sechs Pfeiler tragen eine Krone aus Stein. Obendrauf hält ein kleiner Ritter die Fahne.'],
    fakt: 'Auf dem Herforder Brunnen von 1599 trägt der Ritter den Schild der freien Reichsstadt.',
  },
  'Ingolstadt': {
    mega: ['Grüß Gott, Kaiser!', 'Hallo, Ludwigsbrunnen!'],
    chat: ['Der Rand sieht aus wie eine Blüte 🌸'],
    omi: ['Vier große und vier kleine Bögen hat der Rand. In der Mitte steht Kaiser Ludwig.'],
    fakt: 'Die Ingolstädter Brunnenfigur zeigt Ludwig den Bayern. Das Werk stammt von 1881.',
  },
  'Innsbruck': {
    mega: ['Hoch zu Ross in Tirol!', 'Hallo, Leopoldsbrunnen!'],
    chat: ['Das Pferd hebt die Vorderbeine 🐎'],
    omi: ['Das Pferd steigt, der Reiter bleibt im Sattel. Ich würde mich gut festhalten.'],
    fakt: 'Gegenüber der Hofburg zeigt der Innsbrucker Brunnen Erzherzog Leopold den Fünften zu Pferd.',
  },
  'Karlsruhe': {
    mega: ['Hoheit, guten Tag!', 'Hallo, Großherzog-Ludwig-Brunnen!'],
    chat: ['Ludwig hat den Logenplatz'],
    omi: ['Vier Löwenköpfe spucken Wasser. Ganz oben grüßt der Großherzog, und ich winke zurück.'],
    fakt: 'Der Brunnen mit dem Standbild des Großherzogs steht im Süden des Karlsruher Marktplatzes.',
  },
  'Katowice': {
    mega: ['Palmen in Katowice!', 'Hallo, Rawa am Rynek!'],
    chat: ['Ein Fluss mitten auf dem Platz 🌴'],
    omi: ['Die Palmen stehen am Wasserlauf Spalier. Da vorn geht es eine Stufe tiefer.'],
    fakt: 'Der Brunnen auf dem Kattowitzer Markt zeichnet den Lauf der Rawa nach.',
  },
  'Krakau': {
    mega: ['Hallo, junger Gelehrter!', 'Hallo, Studzienka Żaka!'],
    chat: ['Der hockt da oben ganz bequem 😮'],
    omi: ['Der Bursche verschränkt die Arme und schaut herunter. Der hat Zeit, der Student.'],
    fakt: 'Die Figur am Marienplatz in Krakau geht auf ein Detail am Altar von Veit Stoß zurück.',
  },
  'Kuopio': {
    mega: ['Terve, Kuopio!', 'Hallo, Veljmies!'],
    chat: ['Ein Fischer mitten auf dem Markt'],
    omi: ['Ein Fischer allein auf seinem Stein. Den Fang hat er schon in der Hand.'],
    fakt: 'Die Bronzefigur von Heikki Konttinen steht seit 1959 bei der Markthalle von Kuopio.',
  },
  'Landsberg am Lech': {
    mega: ['Servus, Landsberg!', 'Hallo, Maria am Hauptplatz!'],
    chat: ['Maria hoch über den acht Buchten'],
    omi: ['Acht runde Buchten hat das Becken. Maria steht oben auf einer goldenen Kugel.'],
    fakt: 'Am Landsberger Marienbrunnen ist die Schale von 1701 älter als die Marienfigur von 1782.',
  },
  'Langen': {
    mega: ['Vier Rohre, volle Kraft!', 'Hallo, Vierröhrenbrunnen!'],
    chat: ['Die Rohre sind ja riesig lang 😮'],
    omi: ['Vier lange Rohre, vier Wappen und ganz oben ein Löwe. Der passt auf das Wasser auf.'],
    fakt: 'Der Langener Sandsteinbrunnen von 1553 war der Endpunkt einer hölzernen Wasserleitung.',
  },
  'Lissabon': {
    mega: ['Olá, Lisboa!', 'Hallo, Fonte do Rossio!'],
    chat: ['Die obere Schale ist die kleinere'],
    omi: ['Vier Meerfrauen schicken das Wasser im hohen Bogen zur Schale. Und sie treffen jedes Mal.'],
    fakt: 'Die beiden Bronzebrunnen auf dem Rossio wurden aus Frankreich nach Lissabon gebracht.',
  },
  'Liverpool': {
    mega: ['Hello, Liverpool!', 'Hallo, Steble Fountain!'],
    chat: ['Alles aus schwarzem Eisen 🖤'],
    omi: ['Zwei Schalen übereinander. Darunter sitzen vier Figuren und bleiben erstaunlich trocken.'],
    fakt: 'Das Original an der William Brown Street besteht aus Gusseisen mit Teilen aus Bronze.',
  },
  'Ludwigshafen': {
    mega: ['Grüße an Martin und Käthe!', 'Hallo, Lutherbrunnen!'],
    chat: ['Die zwei gehören zusammen'],
    omi: ['Martin und Käthe schauen von der Mauer. Vor ihnen schlagen drei Wellen aus Bronze.'],
    fakt: 'Barbara und Gernot Rumpf gestalteten 1992 den Brunnen am Platz der ehemaligen Lutherkirche.',
  },
  'Luxemburg': {
    mega: ['Auf zur Kirmes!', 'Hallo, Hämmelsmarsch-Brunnen!'],
    chat: ['Ein Konzert für fünf Schafe 🐑'],
    omi: ['Vier Musikanten, zwei Kinder und fünf Schafe. Den Takt gibt hier das Wasser an.'],
    fakt: 'Im Luxemburger Hämmelsmarsch hat sich Wil Lofy selbst als Akkordeonspieler dargestellt.',
  },
  'Lübeck': {
    mega: ['Erzähl uns was!', 'Hallo, Timmermann-Brunnen!'],
    chat: ['Zwei hören zu und der ganze Chat 👂'],
    omi: ['Einer erzählt, zwei Kinder hören zu. Und wem gehören die Stiefel neben der Mauer?'],
    fakt: 'In Travemünde erinnert der Brunnen auf dem alten Marktplatz an Otto Timmermann, der dort Geschichten erzählt.',
  },
  'Lüneburg': {
    mega: ['Grüße an den Mond, Luna!', 'Hallo, Lunabrunnen!'],
    chat: ['Da oben sitzt ein kleiner Mond 🌙'],
    omi: ['Über Lunas Kopf erkenne ich die Mondsichel. Die passt auf den kleinsten Bildschirm.'],
    fakt: 'Der Brunnen am Lüneburger Markt greift die alte Verbindung des Stadtnamens mit der Mondgöttin Luna auf.',
  },
  'Marseille': {
    mega: ['Bonjour, Marseille!', 'Hallo, Fontaine du Palais Longchamp!'],
    chat: ['Vier Stiere vor der Kaskade'],
    omi: ['Vier Stiere, darüber drei Frauen. Das Wasser fällt über die Stufen vor den Tieren.'],
    fakt: 'Im Palais Longchamp stehen die drei Frauen für die Durance, den Wein und das Getreide.',
  },
  'Monterrey': {
    mega: ['¡Hola, Neptuno!', 'Hallo, Fuente de Neptuno!'],
    chat: ['Neptuns Kutsche hat Seepferdestärken'],
    omi: ['Neptun steht auf seinem Muschelwagen. Zwei Meerpferde bäumen sich davor auf.'],
    fakt: 'Die Fuente de Neptuno zeigt den Meeresgott mit seinem Gespann und fünf Nymphen.',
  },
  'Nîmes': {
    mega: ['Bonjour, Nîmes!', 'Hallo, Fontaine Pradier!'],
    chat: ['Sie trägt ja einen ganzen Tempel!'],
    omi: ['Vier Figuren sitzen um den Sockel. Die Dame oben trägt einen kleinen Tempel als Krone.'],
    fakt: 'Die Kopfbedeckung der Stadtfigur von Nîmes greift die Form der Maison Carrée auf.',
  },
  'Orlando': {
    mega: ['Welcome to Orlando!', 'Hallo, Linton E. Allen Memorial Fountain!'],
    chat: ['Eine fliegende Untertasse auf dem See 🛸'],
    omi: ['Die grüne Kuppel sieht aus wie ein gelandetes Raumschiff. Oben sprudelt es.'],
    fakt: 'Die Fontäne im Lake Eola hieß ursprünglich Centennial Fountain und erhielt 1966 ihren heutigen Namen.',
  },
  'Oslo': {
    mega: ['Alle zusammen anheben!', 'Hallo, Vigelands Fontene!'],
    chat: ['Sechs tragen eine Schale!'],
    omi: ['Die sechs Männer unter der Schale haben alle Hände voll zu tun.'],
    fakt: 'Am Rand der großen Fontäne im Vigeland-Park stehen im Original zwanzig Baumgruppen.',
  },
  'Osnabrück': {
    mega: ['Glück auf im Stollen!', 'Hallo, Haarmannsbrunnen!'],
    chat: ['Der Bergmann hat eine Wasserader getroffen'],
    omi: ['Das Wasser kommt von oben aus der Felswand. Der Bergmann steht direkt darunter.'],
    fakt: 'Seit 1909 erinnert der Haarmannsbrunnen am Herrenteichswall an die Arbeit der Bergleute.',
  },
  'Passau': {
    mega: ['Grüße an drei Flüsse!', 'Hallo, Wittelsbacherbrunnen!'],
    chat: ['Die kleinen Engel unter Maria 👼'],
    omi: ['Über den drei kleinen Engeln steht Maria. Zu ihren Füßen läuft die große Schale über.'],
    fakt: 'Der Brunnenschmuck am Passauer Residenzplatz erinnert an Donau, Inn und Ilz.',
  },
  'Prag': {
    mega: ['Ahoj, Prag!', 'Hallo, Kohlova kašna!'],
    chat: ['Oben balancieren Löwen eine Kugel'],
    omi: ['Vier Männer unter der ersten Schale, zwei unter der zweiten. Ganz oben thront der Adler.'],
    fakt: 'Der Brunnen im zweiten Hof der Prager Burg wird wegen seiner Löwen auch Löwenbrunnen genannt.',
  },
  'Regensburg': {
    mega: ['Einspruch, Frau Justitia!', 'Hallo, Justitiabrunnen am Haidplatz!'],
    chat: ['Auch das Gitter ist ein Kunstwerk!'],
    omi: ['Ein Gitter läuft um alle acht Seiten des Beckens. Darüber hält Justitia die Waage.'],
    fakt: 'Das Ziergitter von 1592 ist älter als die Regensburger Justitia von 1656.',
  },
  'Rotterdam': {
    mega: ['Hallo, Rotterdam!', 'Hallo, Hofpleinfontein!'],
    chat: ['Wassertiere auf dem ganzen Rand'],
    omi: ['Ich zähle acht Wassertiere. Die Düsen dazwischen sehen aus wie Seerosen.'],
    fakt: 'Cor van Kralingens Wassertiere standen schon vor dem Brunnen auf dem Hofplein.',
  },
  'Saarbrücken': {
    mega: ['Salü, Saarbrücken!', 'Hallo, Marktbrunnen St. Johann!'],
    chat: ['Das Gitter ist ja ein Kunstwerk'],
    omi: ['In der Mitte ragt ein Obelisk auf. Vier Schalen außen fangen das Wasser.'],
    fakt: 'Der Brunnen am St. Johanner Markt entstand 1759 und 1760. Oben auf dem Vorgänger von 1602 stand ein Mann mit zwei Schilden.',
  },
  'Schweinfurt': {
    mega: ['Ruhig, Brauner!', 'Hallo, Rossbändiger-Brunnen!'],
    chat: ['Der Mann neben dem Pferd hat Mut'],
    omi: ['Das Pferd bäumt sich auf, der Bändiger bleibt ruhig. Aufsteigen lieber erst später.'],
    fakt: 'Josef Wackerles Rossbändiger-Brunnen von 1934 steht vor der Schweinfurter Kunsthalle.',
  },
  'Schwetzingen': {
    mega: ['Ein Lied für die Delfine!', 'Hallo, Arionbrunnen!'],
    chat: ['Das nenne ich ein Wassertaxi 🐬'],
    omi: ['Arion hat ein Saiteninstrument und einen Delfin. Mehr braucht er auf See offenbar nicht.'],
    fakt: 'Im Schwetzinger Schlossgarten erinnert der Brunnen an den Sänger Arion, den ein Delfin gerettet haben soll.',
  },
  'Stade': {
    mega: ['Butt, hörst du mich?', 'Hallo, Fischerbrunnen!'],
    chat: ['Der Fischer hat Besuch vom Butt 🐟'],
    omi: ['Der Fischer kühlt sich die Füße. Der Butt schaut heraus und wartet auf den Wunsch.'],
    fakt: 'Horus Engels griff in Stade das Märchen vom Fischer und seiner Frau auf.',
  },
  'Stavanger': {
    mega: ['Hei, Stavanger!', 'Hallo, Fontäne im Breiavatnet!'],
    chat: ['Eine Insel aus Sprühnebel'],
    omi: ['Ein hoher Strahl aus der Seemitte und ein niedriger Kranz außen herum.'],
    fakt: 'Schon 1924 bekam der See Breiavatnet im Zentrum von Stavanger eine Fontäne.',
  },
  'Straßburg': {
    mega: ['Bonjour und guten Tag!', 'Hallo, Fontaine de Janus!'],
    chat: ['Der Kopf schaut in beide Richtungen!'],
    omi: ['Ein Gesicht schaut zu uns, das andere von uns weg. Janus hat den besten Rückspiegel.'],
    fakt: 'Die zwei Gesichter stehen für Straßburgs französische und deutsche Geschichte. Die Bögen erinnern an ein Aquädukt.',
  },
  'Turin': {
    mega: ['Buongiorno, Torino!', 'Hallo, Fontana Angelica!'],
    chat: ['Alle vier Jahreszeiten auf einmal'],
    omi: ['Zwei Riesen gießen von oben. Die beiden Damen am Rand bleiben zum Glück trocken.'],
    fakt: 'Die Fontana Angelica von Giovanni Riva zeigt die vier Jahreszeiten.',
  },
  'Turku': {
    mega: ['Hei, Turku!', 'Hallo, Harmonia!'],
    chat: ['Ein Wal taucht ab 🐋'],
    omi: ['Vom Wal sieht man nur die große Schwanzflosse. Das Wasser sprüht aus der Mitte herab.'],
    fakt: 'Die Stahlskulptur Harmonia im Fluss Aura wird in Turku auch „Walschwanz“ genannt.',
  },
  'Vancouver': {
    mega: ['Hello, Vancouver!', 'Hallo, Jubilee Fountain!'],
    chat: ['Ein Fächer mitten in der Lagune!'],
    omi: ['Ein breiter Wasserfächer und dahinter die hohen Fontänen. Das braucht viel Platz.'],
    fakt: 'Die Jubilee Fountain in der Lost Lagoon entstand 1936 zum fünfzigjährigen Stadtjubiläum.',
  },
  'Warschau': {
    mega: ['Dzień dobry, Syrenka!', 'Hallo, Syrenka am Altstadtmarkt!'],
    chat: ['Säbel, Schild und eine Flosse!'],
    omi: ['Den Säbel hält sie über dem Kopf, den Schild daneben. Wir grüßen sehr freundlich.'],
    fakt: 'Die bewaffnete Meerjungfrau des Altstadtmarkts ist auch das Wahrzeichen Warschaus.',
  },
  'Wetzlar': {
    mega: ['Hallo, Barbara!', 'Hallo, Eisenmarktbrunnen!'],
    chat: ['Barbara breitet die Arme aus 🤗'],
    omi: ['Barbara steht oben auf ihrer Säule und breitet die Arme aus. So begrüßt man Gäste!'],
    fakt: 'Die Figur am Wetzlarer Eisenmarktbrunnen stellt die heilige Barbara dar.',
  },
  'Worms': {
    mega: ['Siegfried, Schwert hoch!', 'Hallo, Siegfriedbrunnen!'],
    chat: ['Sogar das Becken hat sieben Ecken!'],
    omi: ['Ich habe zweimal gezählt. Unten sieben Bögen, oben sieben Rippen und ein Siegfried.'],
    fakt: 'Vor dem Haus zur Münze erinnert der siebeneckige Brunnen an Siegfried den Drachentöter.',
  },
  'Überlingen': {
    mega: ['Einmal über den See, bitte!', 'Hallo, Bodenseereiter!'],
    chat: ['Zwei Meerjungfrauen tragen ein Pferd!'],
    omi: ['Der Reiter sitzt hoch zu Ross. Und das Ross steht auf zwei Schwanzflossen.'],
    fakt: 'Peter Lenk stellte 1999 in Überlingen den Ritt über den Bodensee auf den Kopf.',
  },
  'Berchtesgaden': {
    mega: ['Grüß Gott, Berchtesgaden!', 'Hallo, bayerischer Löwe!'],
    chat: ['Der Löwe hält das Wappen fest 🦁'],
    omi: ['Fünf Stufen führen hinauf. Der Löwe guckt mir trotzdem genau ins Gesicht.'],
    fakt: 'Vier Rohre versorgen den Marktbrunnen in Berchtesgaden. Das achteckige Becken ist aus Untersberger Marmor.',
  },
  'Funchal': {
    mega: ['Olá, Funchal!', 'Hallo, Rathausplatz!'],
    chat: ['Die Ringe ganz oben!'],
    omi: ['Die Kugel auf dem Obelisken besteht aus Ringen. Da pfeift der Wind durch.'],
    fakt: 'Auf der Praça do Município in Funchal steht ein Brunnen mit einem hohen Obelisken.',
  },
  'Konstanz': {
    mega: ['Grüße von der Marktstätte!', 'Hallo, ihr Seehasen!'],
    chat: ['Der Pfau hat drei Köpfe!'],
    omi: ['Zwei Seehasen, ein Pferd und ein Pfau mit drei Köpfen. Wer führt hier die Liste?'],
    fakt: 'Gernot Rumpf hat den Konstanzer Kaiserbrunnen mit Seehasen und einem dreiköpfigen Pfau gestaltet.',
  },
  'Magdeburg': {
    mega: ['Grüße vom Ulrichplatz!', 'Hallo, Magdeburg!'],
    chat: ['Die Bögen fächern sich auf!'],
    omi: ['Die Mitte sieht aus wie ein aufgeklappter Regenschirm. Darunter wird man nass.'],
    fakt: 'Im runden Brunnen am Magdeburger Ulrichplatz fächern sich die Wasserbögen um die Mitte auf.',
  },
  'Miami': {
    mega: ['Hello, Miami!', 'Hallo, Bayside!'],
    chat: ['Drei Schalen übereinander'],
    omi: ['Eine kleine Schale, eine mittlere und eine große. Das nenne ich gut gestapelt.'],
    fakt: 'Am Bayside Marketplace in Miami fällt das Wasser von Schale zu Schale.',
  },
  'Monaco': {
    mega: ['Bonjour, Monaco!', 'Grüße von der Place d’Armes!'],
    chat: ['Der rote Blumenkranz 🌺'],
    omi: ['Zwei dunkle Schalen und ringsherum Blumen. Da kann der Gärtner gleich nachfüllen.'],
    fakt: 'An der Place d’Armes in Monaco steht ein zweistufiger Schalenbrunnen.',
  },
  'Ravensburg': {
    mega: ['Hallo, Ravensburg!', 'Grüße zum Rutenfest!'],
    chat: ['Die Zweige über den Köpfen 🌿'],
    omi: ['Vier Kinder mit Zweigen. Für den Scheibenwischer leihen wir uns keinen aus.'],
    fakt: 'Der Brunnen in der oberen Marktstraße erinnert an das Ravensburger Rutenfest.',
  },
  'Santa Monica': {
    mega: ['Hello, Santa Monica!', 'Hallo, Trinkbrunnen am Pier!'],
    chat: ['Nur ein Schluck am Pier 🚰'],
    omi: ['Unter den blauen Bogen passt eine Flasche. Mein Wischwassertank leider nicht.'],
    fakt: '2013 bekam der Pier von Santa Monica einen Trinkbrunnen zum Auffüllen von Flaschen.',
  },
  'Wilhelmshaven': {
    mega: ['Moin, Wilhelmshaven!', 'Hallo, Theaterplatz!'],
    chat: ['Zwei Reihen, eine Gasse 🎭'],
    omi: ['Von beiden Seiten geht es zur Mitte. Da spare ich mir die Unterbodenwäsche.'],
    fakt: 'Am Wilhelmshavener Theaterplatz richten sich die Wasserbögen von beiden Seiten zur Mitte.',
  },
  'Zürich': {
    mega: ['Grüezi, Zürich!', 'Hallo, Münsterhofbrunnen!'],
    chat: ['Das lange Rohr im Bogen über der Schale'],
    omi: ['Eine große Schale und eine kleine. Ein einziges Rohr füllt beide.'],
    fakt: 'Der Brunnen auf dem Zürcher Münsterhof misst sechs Meter im Durchmesser und ist fast vier Meter hoch.',
  },
  'Zürich:ostern': {
    mega: ['Grüezi, Zürich!', 'Hallo, Rosenbrunnen!'],
    chat: ['Ein Meer aus Rosen 🌹'],
    omi: ['Eine große und eine kleine Schale voller Rosen. Wer kriegt den kleinen Strauß?'],
    fakt: 'Vor Ostern schwimmen auf dem Zürcher Münsterhof Rosen in beiden Brunnenschalen.',
  },
  'Arona': {
    mega: ['Hola, Las Américas!', 'Hallo, Wassermusik von Las Américas!'],
    chat: ['Das Licht unter dem Beckenrand ✨'],
    omi: ['Die Bögen stehen wie die Tasten eines Klaviers nebeneinander. Wer spielt mit?'],
    fakt: 'Im Safari Centre in Playa de las Américas gehört Musik zum Wasserspiel.',
  },
  'Rostock': {
    mega: ['Moin, Rostock!', 'Hallo, Brunnen der Lebensfreude!'],
    chat: ['Das Kind ganz oben hat einen Ball!'],
    omi: ['Vier in der Mitte, zwei liegen in der Sonne. Und die Vögel haben den besten Platz.'],
    fakt: 'Das Rostocker Vorbild auf dem Universitätsplatz zeigt 16 Skulpturen.',
  },
  'Detroit': {
    mega: ['Hello, Belle Isle!', 'Hallo, James Scott Memorial Fountain!'],
    chat: ['Die Löwen liegen in der ersten Reihe 🦁'],
    omi: ['Oben springt das Wasser aus der Schale. Die Löwen lassen sich davon nicht stören.'],
    fakt: 'Der Marmorbrunnen im Belle Isle Park wurde 1925 fertiggestellt.',
  },
  'Palermo': {
    mega: ['Buongiorno, Palermo!', 'Hallo, Fontana Pretoria!'],
    chat: ['Die vier Treppen 😍'],
    omi: ['Vier Treppen führen zum inneren Kreis. Die Figuren nehmen mir die Parkplatzsuche ab.'],
    fakt: 'Die Fontana Pretoria kam in Einzelteilen aus Florenz nach Palermo.',
  },
  'Dublin': {
    mega: ['Hello, Anna Livia!', 'Hallo, Anna Livia!'],
    chat: ['Ihre Haare fließen wie Wasser 💚'],
    omi: ['Anna Livia ruht sich im großen Becken aus. Ich aktiviere den Ruhemodus.'],
    fakt: 'Anna Livia verkörpert den Fluss Liffey. Das Vorbild stand früher in der O’Connell Street.',
  },
  'Valencia': {
    mega: ['Hola, Valencia!', 'Hallo, Fuente del Turia!'],
    chat: ['Acht Frauen um den Turia 👀'],
    omi: ['Der Flussgott liegt ganz bequem oben. Die Arbeit mit den Krügen machen acht Frauen.'],
    fakt: 'Die acht Frauen am Original stehen für die Bewässerungskanäle der Region.',
  },
  Erlensee: {
    mega: ['Hallo Langendiebach!', 'Zwei Pfeiler, ein Brunnen!'],
    chat: ['Ganz oben sitzt ein Zapfen aus Stein 😍'],
    omi: ['Zwei rote Pfeiler tragen den Querbalken. Darauf sitzt ein runder Giebel mit einem Kranz.'],
    fakt: 'Der Dorfbrunnen in Langendiebach trägt die Jahreszahl 1699.',
  },
  'Bad Vilbel': {
    mega: ['Grüße in den Kurpark!', 'Was für ein Dach!'],
    chat: ['Die Blüten zwischen den Säulen 🌺'],
    omi: ['Unter dem grünen Dach hält die Figur die Hand über die Augen. Sie sucht uns schon.'],
    fakt: 'Der Friedrich-Karl-Sprudel steht im Kurpark von Bad Vilbel.',
  },
  Hamburg: {
    mega: ['Moin, Binnenalster!', 'Ein Strahl für Hamburg!'],
    chat: ['Die Alsterfontäne gehört einfach dazu ⚓'],
    omi: ['Eine einzige Düse. Für diesen Auftritt braucht Hamburg keine zweite.'],
    fakt: 'Die Idee für die Alsterfontäne kam beim Blick auf den Jet d’eau in Genf.',
  },
  'Halle an der Saale': {
    mega: ['Grüße an die Saale!', 'Hallo Ziegelwiese!'],
    chat: ['Der ovale Teich von oben 👀'],
    omi: ['Der Teich ist oval. Meine Sensoren bleiben vorsichtshalber am Ufer.'],
    fakt: 'Der Fontänenteich auf der Ziegelwiese war einmal eine Lehmgrube.',
  },
  Paris: {
    mega: ['Bonjour, Paris!', 'Salut, les quatre dames!'],
    chat: ['Die vier Pariserinnen 💚'],
    omi: ['Vier Frauen tragen das Dach. Eine fünfte Person müsste nur den Becher halten.'],
    fakt: 'Die grünen Wallace-Brunnen verdanken ihren Namen Richard Wallace.',
  },
  Koblenz: {
    mega: ['Hallo Schängel!', 'Vorsicht, der spuckt!'],
    chat: ['Fenster hoch, der Schängel kommt 😂'],
    omi: ['Der Junge steht auf einer Säule über dem Achteck. Ich kenne seine Reichweite.'],
    fakt: 'Der echte Schängel spuckt in Abständen sogar über den Beckenrand hinaus.',
  },
  Heidelberg: {
    mega: ['Herkules, grüß den Neckar!', 'Hallo Heidelberger Markt!'],
    chat: ['Starke Säule, starker Kerl 💪'],
    omi: ['Herkules steht auf der Säule. Ob er sie wohl auch tragen könnte?'],
    fakt: 'Herkules erinnert auf dem Marktplatz an den Wiederaufbau Heidelbergs.',
  },
  'Freiburg im Breisgau': {
    mega: ['Grüße vom Münsterplatz!', 'Freiburg, so viele Figuren!'],
    chat: ['Das Achteck am Münster 😍'],
    omi: ['Die Figuren verteilen sich auf den Turm. Mein Aufzug endet am Beckenrand.'],
    fakt: 'Der Freiburger Fischbrunnen steht heute vor dem Kornhaus am Münsterplatz.',
  },
  Danzig: {
    mega: ['Dzień dobry, Neptun!', 'Grüße vom Langen Markt!'],
    chat: ['Der Dreizack vor dem Artushof 🔱'],
    omi: ['Neptun hat seinen Dreizack dabei. Diesmal fahren wir nicht an ihm vorbei.'],
    fakt: 'Der Danziger Neptun steht auf dem Langen Markt vor dem Artushof.',
  },
  Görlitz: {
    mega: ['Hallo Görlitz!', 'Neptun, grüß den Untermarkt!'],
    chat: ['Diese Riesengesichter 😮'],
    omi: ['Vier riesige Gesichter spucken Wasser. Neptun tut so, als kennt er sie nicht.'],
    fakt: 'Auf dem Görlitzer Untermarkt steht der Neptunbrunnen von Johann Georg Mattausch.',
  },
  Flensburg: {
    mega: ['Moin, Nordermarkt!', 'Hej, Neptun!'],
    chat: ['Danske version wann? 🇩🇰'],
    omi: ['Neptun wacht über den Brunnen. Ich übernehme die Parkplatzsuche.'],
    fakt: 'In Flensburg gab es am Neptunbrunnen eine dänische Ausgabe von BrunnenTV.',
  },
  Bremen: {
    mega: ['Moin vom Domshof!', 'Neptun, Ahoi!'],
    chat: ['Neptun und zwei Pferdeköpfe 🔱'],
    omi: ['Von den Pferden sieht man nur die Köpfe. Für zwei Pferdestärken reicht das locker.'],
    fakt: 'Der Neptun auf dem Bremer Domshof ist ein Werk von Waldemar Otto.',
  },
  Wuppertal: {
    mega: ['Grüße nach Elberfeld!', 'Was für ein Jubiläum!'],
    chat: ['Der rote Neptun 😍'],
    omi: ['Unten Pferde und Meeresmänner, ganz oben Neptun. Die Rangordnung ist geklärt.'],
    fakt: 'Der Jubiläumsbrunnen am Neumarkt hat ein Vorbild im italienischen Trient.',
  },
  Erfurt: {
    mega: ['Salve, Minerva!', 'Grüße vom Domplatz!'],
    chat: ['Helm und Schild, sicher ist sicher 🛡️'],
    omi: ['Minerva hat Speer, Helm und Schild. Ihr fehlt nur noch die Warnweste.'],
    fakt: 'Minerva steht seit dem 18. Jahrhundert auf dem Brunnen am Erfurter Domplatz.',
  },
  Dresden: {
    mega: ['Hallo Bellona!', 'Frieden am Brunnen!'],
    chat: ['Acht Ecken und eine Maske 👀'],
    omi: ['Bellona wacht oben auf der Säule. Unten hat die Maske den Mund offen.'],
    fakt: 'Auf dem Dresdner Friedensbrunnen steht ausgerechnet die Kriegsgöttin Bellona.',
  },
  Würzburg: {
    mega: ['Grüß dich, Frankonia!', 'Grüße an die Residenz!'],
    chat: ['Das Fähnchen über den Köpfen 🚩'],
    omi: ['Oben hält Frankonia das Fähnlein. Die drei Herren darunter bleiben gelassen.'],
    fakt: 'Der Frankoniabrunnen steht vor der Würzburger Residenz.',
  },
  Trier: {
    mega: ['Petrus, hast du den Schlüssel?', 'Hallo Trierer Hauptmarkt!'],
    chat: ['Sechs Ecken für Petrus 🔑'],
    omi: ['Sechs Ecken, vier Figuren und darüber Petrus. Das ist eine eigene Sitzordnung.'],
    fakt: 'Die vier Gestalten unter Petrus stehen für die vier Kardinaltugenden.',
  },
  Eisenach: {
    mega: ['Georg, da unten ist der Drache!', 'Grüße an die Wartburg!'],
    chat: ['Georg ganz in Gold ✨'],
    omi: ['Der Drache liegt Georg zu Füßen. Darunter klettern vier Echsen und spucken Wasser.'],
    fakt: 'Der Georgsbrunnen auf dem Markt erinnert an den Drachentöter Georg.',
  },
  Bayreuth: {
    mega: ['Hoch zu Ross in Bayreuth!', 'Grüße vom Residenzplatz!'],
    chat: ['Eine Pferdestärke für Bayreuth 🐴'],
    omi: ['Der Markgraf sitzt hoch zu Ross. Die vier Gruppen darunter stehen für Flüsse.'],
    fakt: 'Die vier Flüsse am Markgrafenbrunnen entspringen im Fichtelgebirge.',
  },
  Leipzig: {
    mega: ['Hallo Augustusplatz!', 'Was für ein Obelisk!'],
    chat: ['Die Pferde am Obelisken 🐴'],
    omi: ['Über den Pferden ragt der Obelisk auf. Den findet sogar mein altes Navi.'],
    fakt: 'Die Pferde des Leipziger Mendebrunnens sind eigentlich Fabelwesen mit Fischschwanz.',
  },
  Düsseldorf: {
    mega: ['Helau, Radschläger!', 'Kopfüber am Rhein!'],
    chat: ['Der eine jubelt, der andere steht kopf 🤸'],
    omi: ['Ein Junge schlägt das Rad, der andere jubelt. Meine Räder bleiben lieber unten.'],
    fakt: 'Der Radschlägerbrunnen steht am Düsseldorfer Burgplatz.',
  },
  Basel: {
    mega: ['Salü, Basel!', 'Hallo Wasserwerkstatt!'],
    chat: ['Das ist ja ein ganzes Orchester ⚙️'],
    omi: ['Räder, Siebe und Schläuche spritzen durcheinander. Mein Diagnosegerät möchte mitspielen.'],
    fakt: 'Jean Tinguely baute den Fasnachtsbrunnen am ehemaligen Basler Stadttheater.',
  },
  Helsinki: {
    mega: ['Moi, Manta!', 'Grüße vom Markt in Helsinki!'],
    chat: ['Die Seelöwen am Rand 😍'],
    omi: ['Vier Seelöwen schauen zur Mitte. Da steht Amanda und hat den besten Überblick.'],
    fakt: 'Zum ersten Mai bekommt Havis Amanda traditionell eine Studentenmütze.',
  },
  'New York City': {
    mega: ['Hello, Central Park!', 'Hallo Wasserengel!'],
    chat: ['Die Flügel über der Schale 🪽'],
    omi: ['Ein Engel über zwei Schalen. Den Platz im Central Park habe ich gespeichert.'],
    fakt: 'Emma Stebbins schuf den Wasserengel der Bethesda Fountain.',
  },
  London: {
    mega: ['Hello, Trafalgar Square!', 'London, what a fountain!'],
    chat: ['Die Delfine spucken zur Mitte 🐬'],
    omi: ['Vier runde Buchten, Delfine und Meerjungfrauen. Der Strahl in der Mitte hat noch Platz.'],
    fakt: 'Am Trafalgar Square stehen zwei große Springbrunnen.',
  },
  Vatikanstadt: {
    mega: ['Buongiorno, San Pietro!', 'Eine Schale verkehrt herum!'],
    chat: ['Der steinerne Regenschirm ☂️'],
    omi: ['Die obere Schale ist umgedreht. So verteilt sie das Wasser wie ein Schirm.'],
    fakt: 'Madernos Brunnen auf dem Petersplatz hat einen fast identischen Zwilling.',
  },
  Seattle: {
    mega: ['Hello, Seattle Center!', 'Eine Kuppel voller Düsen!'],
    chat: ['Der halbe Silberball 🪩'],
    omi: ['Die Düsen sitzen auf einer silbernen Halbkugel. Ich zähle lieber von hier.'],
    fakt: 'Die International Fountain entstand zur Weltausstellung 1962 in Seattle.',
  },
  Barcelona: {
    mega: ['Hola, Montjuïc!', 'Magie am Brunnen!'],
    chat: ['Der innere Kranz ist höher 😍'],
    omi: ['Zwei Kränze um die Mitte. Von außen nach innen wächst die Wasserkrone.'],
    fakt: 'Die Font Màgica am Montjuïc wurde für die Weltausstellung 1929 gebaut.',
  },
  Jerewan: {
    mega: ['Barew, Jerewan!', 'Grüße vom Platz der Republik!'],
    chat: ['Die Welle aus Düsen 🎶'],
    omi: ['Die Düsen stehen in Reihen. Für die Melodie ist heute das Radio zuständig.'],
    fakt: 'Das Vorbild auf dem Platz der Republik verbindet Wasser mit Musik.',
  },
  'Los Angeles': {
    mega: ['Hello, Los Angeles!', 'Let’s dance!'],
    chat: ['Die Bögen kreuzen sich 💃'],
    omi: ['Von der Brücke aus kann man den Wasserbögen beim Tanzen zusehen.'],
    fakt: 'Die Wasserspiele von The Grove und vom Bellagio in Las Vegas stammen von WET Design.',
  },
  Mannheim: {
    mega: ['Grüße vom Friedrichsplatz!', 'Hallo Wasserturm!'],
    chat: ['Der hohe Strahl in der Mitte ⛲'],
    omi: ['Vom Rand springt das Wasser in Bögen zur Mitte. Sehr ordentlich.'],
    fakt: 'Am Mannheimer Friedrichsplatz gehören die Wasserspiele zum Ensemble am Wasserturm.',
  },
  Mailand: {
    mega: ['Ciao, Milano!', 'Alle Fontanellen!'],
    chat: ['Die vielen kleinen Fontänen ⛲'],
    omi: ['Zwei Stockwerke und eine Fontäne als Kerze. Mailands Hochzeitstorte steht bereit.'],
    fakt: 'Die Mailänder nennen den Brunnen vor dem Castello auch Hochzeitstorte.',
  },
  Nizza: {
    mega: ['Bonjour, Apollon!', 'Salut, Place Masséna!'],
    chat: ['Die Sonne vor der Riviera ☀️'],
    omi: ['Apollo steht in der Mitte. Fünf kleinere Gruppen umgeben ihn wie Planeten.'],
    fakt: 'Die fünf Bronzegruppen am Sonnenbrunnen in Nizza stehen für Planeten.',
  },
  Montpellier: {
    mega: ['Bonjour, les trois Grâces!', 'Drei Grazien auf Sendung!'],
    chat: ['Drei Rücken an Rücken 😍'],
    omi: ['Die drei Grazien schauen in verschiedene Richtungen. Eine sieht uns bestimmt.'],
    fakt: 'Die drei Grazien sind das Wahrzeichen der Place de la Comédie in Montpellier.',
  },
  'San Francisco': {
    mega: ['Hello, Embarcadero!', 'Ecken statt Kurven!'],
    chat: ['Ein Labyrinth aus Beton 🧩'],
    omi: ['Die dicken Rohre knicken ab, wie sie wollen. Mein Routenplaner gibt auf.'],
    fakt: 'Die Vaillancourt Fountain bekam die Embarcadero Plaza im Jahr 1971. Ihr Künstler heißt Armand Vaillancourt.',
  },
  Houston: {
    mega: ['Howdy, Houston!', 'Was für eine Wasserwand!'],
    chat: ['Erst drei Bögen, dann ganz viel Wasser 👀'],
    omi: ['Hinter den drei Bögen rauscht die runde Wand. Dafür sind meine Scheibenwischer zu klein.'],
    fakt: 'Die halbkreisförmige Waterwall steht im Uptown District von Houston.',
  },
  'Fort Worth': {
    mega: ['Texas, Stufe für Stufe!', 'Hallo Water Gardens!'],
    chat: ['Die Stufen runter ins Wasser 😱'],
    omi: ['Die Terrassen führen zur Mitte hinab. Ich parke lieber oben.'],
    fakt: 'Der Active Pool ist eines von drei Becken in den Fort Worth Water Gardens.',
  },
  Portland: {
    mega: ['Grüße nach Portland!', 'Felsen mitten in der Stadt!'],
    chat: ['Die versetzten Blöcke 😍'],
    omi: ['Die Blöcke wirken wie Felsen. Vorn liegen Platten im Wasser, da könnte man fast parken.'],
    fakt: 'Die Keller Fountain erinnert an Wasserfälle der Columbia River Gorge.',
  },
  Stockholm: {
    mega: ['Hej, Stockholm!', 'Ein Turm aus Glas!'],
    chat: ['Die Säule funkelt 💎'],
    omi: ['Die hohe Säule steht mitten im Wasser. Fensterputzen wäre hier ein Vollzeitjob.'],
    fakt: 'Auf dem Sergels torg steht ein gläserner Obelisk im Brunnen.',
  },
  Bensheim: {
    mega: ['Grüß dich, Georg!', 'Grüße an die Bergstraße!'],
    chat: ['Ein Ritter für die Bergstraße 🛡️'],
    omi: ['Der Brunnenstock ist eckig, das Becken rund. Georg steht auf beiden sicher.'],
    fakt: 'Seit 1895 krönt der heilige Georg den Marktbrunnen in Bensheim.',
  },
  Darmstadt: {
    mega: ['Hallo Darmstädter Markt!', 'Vier Kugeln für die Spitze!'],
    chat: ['Wie hält das auf vier Kugeln? 😮'],
    omi: ['Der rote Obelisk steht auf vier Kugeln. Ich habe die Handbremse gesucht.'],
    fakt: 'Der Darmstädter Marktbrunnen wurde 1780 aus rotem Sandstein gebaut.',
  },
  Ludwigsburg: {
    mega: ['Guten Tag, Herr Herzog!', 'Hallo Ludwigsburg!'],
    chat: ['Grün und Gold, wie es sich gehört 👑'],
    omi: ['Der Herzog grüßt von seinem Sockel. Bitte einmal zurückwinken.'],
    fakt: 'Auf dem Marktbrunnen steht der Stadtgründer Eberhard Ludwig.',
  },
  Hannover: {
    mega: ['Hallo Herrenhausen!', 'Eine Düse reicht!'],
    chat: ['Runder geht’s kaum ⭕'],
    omi: ['Das Sandsteinbecken ist ein Kreis. Mein Kompass findet keinen Anfang.'],
    fakt: 'In Herrenhausen kommt das Wasser aus einem ringförmigen Schlitz.',
  },
  Potsdam: {
    mega: ['Bonjour, Sanssouci!', 'Hallo Schlosspark!'],
    chat: ['Die Figuren ringsum 😍'],
    omi: ['Die Figuren stehen im Kreis um den Strahl. Alle haben einen Platz am Wasser.'],
    fakt: 'Im Park Sanssouci rahmen Skulpturen das große Wasserbecken ein.',
  },
  Weimar: {
    mega: ['Grüße nach Belvedere!', 'Hallo Weimar!'],
    chat: ['Ein Strahl bis in den Himmel 😍'],
    omi: ['Ein kleiner Felsen, ein einziger Strahl. Mehr braucht ein Teich nicht zum Angeben.'],
    fakt: 'Der Schirmteich liefert den Wasserdruck für die Große Fontäne im Park Belvedere.',
  },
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
    omi: ['Eine große Nische mit Muschel für einen so kleinen Mann. Er nimmt es sportlich.'],
    fakt: 'Das Manneken Pis hat einen ganzen Kleiderschrank: über 1000 Kostüme 👕',
  },
  Genf: {
    mega: ['Bonjour Genf! Was für ein Strahl!', 'Jet d’eau, hier ist BrunnenTV!'],
    chat: ['Der Strahl ist RIESIG 😱💦', 'Bis in die Wolken ☁️💦', 'Höher als der Chat-Rekord'],
    omi: ['Ein einzelner Strahl hoch über dem Wasser. Ich bleibe lieber im Wagen.'],
    fakt: 'Das Vorbild am Genfersee schafft rund 140 Meter 💦',
  },
  Wien: {
    mega: ['Servus Wien! Hier ist BrunnenTV!', 'Hochstrahlbrunnen, servus!'],
    chat: ['Servus! 🇦🇹', 'Wir sammeln fleißig: wieder ein Brunnen mehr 😂', 'Wien hat schöne Brunnen ⛲'],
    omi: ['Zwölf hohe und vierundzwanzig kleine Strahlen umringen die Felsen mit dem großen Strahl.'],
    fakt: 'Abends wird der Hochstrahlbrunnen in Wien bunt beleuchtet 🌈',
  },
  Wiesbaden: {
    mega: ['Hallo Kochbrunnen! Schön warm?', 'Wiesbaden, hier ist BrunnenTV!'],
    chat: ['Kochbrunnen 🔥💦', 'Nicht anfassen, heiß! 😅', 'Wellness-Brunnen 🧖'],
    omi: ['Das Wasser des Kochbrunnens kommt sehr heiß aus der Erde. Bitte keine Hand hineinhalten.', 'Ein Pilz in Rostrot, aus dem es heiß sprudelt. Bitte nicht ins Körbchen legen.'],
    fakt: 'Der Kochbrunnen in Wiesbaden ist eine heiße Quelle, das Wasser kommt mit über 60 Grad heraus 🔥',
  },
  'Kassel': {
    mega: ['Hallo, Herkules! Grüße an Elsa!', 'Kassel, hier ist BrunnenTV!'],
    chat: ['Die Treppen links und rechts!'],
    omi: ['Herkules steht ganz oben. Die vielen Treppen zähle ich jetzt aber nicht nach.'],
    fakt: 'In Kassel führen die Kaskaden unter dem Herkules über drei ovale Zwischenbecken zum Neptunbassin.',
  },
  Chicago: {
    mega: ['Hello Chicago! BrunnenTV!', 'Buckingham, hier ist BrunnenTV!'],
    chat: ['Den kenn ich aus dem Fernsehen! 📺', 'Authentische Berichterstattung aus Übersee ⛲', 'Hello from Germany 🇩🇪'],
    omi: ['Diesen Brunnen kennt man aus dem Vorspann einer Fernsehserie. Jetzt auch aus BrunnenTV.', 'Drei Becken wie eine Torte, dazu vier grüne Seepferde. Eine Kerze ist auch dabei.'],
    fakt: 'Der Buckingham-Brunnen war im Vorspann einer bekannten US-Fernsehserie 📺',
  },
  Aachen: {
    mega: ['Hallo Kaiser Karl! BrunnenTV!', 'Aachen, hier ist BrunnenTV!'],
    chat: ['Karl der Große 👑', 'Printen wann? 🍪', 'Kaiserstadt ❤'],
    omi: ['Karl der Große steht auf dem Marktbrunnen. Er hat Aachen zu seiner Lieblingsstadt gemacht.'],
    fakt: 'Die große Bronzeschale am Karlsbrunnen heißt in Aachen „Eäzekomp“, Erbsenschüssel 👑',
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
    omi: ['Vier Frauen sitzen am Beckenrand. Jede steht für einen Fluss, sitzen darf sie trotzdem.'],
    fakt: 'Der Neptunbrunnen in Berlin wurde 1891 eingeweiht 🔱',
  },
  Braunschweig: {
    mega: ['Hallo Till Eulenspiegel!', 'Braunschweig, hier ist BrunnenTV!'],
    chat: ['Eulen und Meerkatzen 🦉🐒', 'Der hat bestimmt was ausgeheckt 😂', 'Narrenbrunnen ❤'],
    omi: ['Eulen und Meerkatzen spucken um die Wette. Till sitzt daneben und hat seinen Spaß.'],
    fakt: 'Till Eulenspiegel soll hier beim Bäcker statt Brot Eulen und Meerkatzen gebacken haben 🦉🐒',
  },
  'Köln': {
    mega: ['Alaaf, Heinzelmännchen!', 'Köln, hier ist BrunnenTV!'],
    chat: ['Kölle Alaaf! 🎉', 'Die Erbsen! 😂', 'Heinzelmännchen ❤'],
    omi: ['Oben hält die Schneidersfrau ihre Laterne. Auf der Treppe purzeln die Heinzelmännchen.', 'Die Heinzelmännchen gingen, als jemand Erbsen auf die Treppe streute. Ich streue nichts.'],
    fakt: 'Laut Sage verschwanden die Kölner Heinzelmännchen wegen der Erbsen auf der Treppe 🫛',
  },
  Mainz: {
    mega: ['Helau, Mainz! Hier ist BrunnenTV!', 'Mainzer Marktbrunnen, hallo!'],
    chat: ['Helau! 🎭', 'Fastnacht am Brunnen 😄', 'Was für ein alter Brunnen 😍'],
    omi: ['Drei Pfeiler, drei Seiten und ganz oben Maria. Mainz kann Geometrie.', 'Der Mainzer Marktbrunnen ist einer der ältesten Renaissancebrunnen in Deutschland.'],
    fakt: 'Der Mainzer Marktbrunnen gehört zu den ältesten Renaissancebrunnen Deutschlands ⛲',
  },
  'München': {
    mega: ['Servus München! BrunnenTV!', 'Marienplatz, hier ist BrunnenTV!'],
    chat: ['Servus! 🥨', 'Marienplatz ❤', 'Geldbeutel waschen! 💶💦'],
    omi: ['Unter dem Fisch leeren drei Burschen ihre Eimer aus. Sehr gründlich.', 'Am Aschermittwoch waschen die Münchner hier ihren Geldbeutel. Unserer bleibt trocken.'],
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
    chat: ['Servus! 🇦🇹', 'Vier Pferde springen aus dem Felsen! 🐴', 'BrunnenTV ist ein seriöses Format 🧐'],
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
  'Hanau': {
    mega: ['Hallo, Hanauer Marktplatz!', 'Grüße vom Ziehbrunnen!'],
    chat: ['Drei rote Sparren über dem Schacht'],
    omi: ['Zwei Pfeiler, drei Sparren und kein Eimer. Heute bleibt der Sitz trocken.'],
    fakt: 'Auf dem Hanauer Marktplatz wurde 1984 ein Ziehbrunnen nachgebaut. Früher standen dort Brunnen an den vier Platzecken.',
  },
  Kopenhagen: {
    mega: ['Hej Kopenhagen! BrunnenTV!', 'Hallo Gefion! BrunnenTV!'],
    chat: ['Hej! 🇩🇰', 'Vier Ochsen auf einmal! 🐂', 'Wikinger-Brunnen 😄'],
    omi: ['Vier Ochsen ziehen vor Gefion den Pflug. Mein Navi zählt acht Hörner.'],
    fakt: 'Laut Sage hat Gefion mit vier Ochsen die Insel Seeland aus dem Land gepflügt 🐂',
  },
  Rom: {
    mega: ['Ciao Roma! Hier ist BrunnenTV!', 'Trevi, hier ist BrunnenTV!'],
    chat: ['Münze werfen! 🪙', 'Über die Schulter, nicht vergessen 🪙', 'Ciao! 🇮🇹', 'Dolce Vita ⛲'],
    omi: ['Oceanus steht unter dem großen Bogen. Seine beiden Pferde sind schon im Wasser.', 'Wer eine Münze über die Schulter in den Trevi-Brunnen wirft, kommt zurück. Ich werfe eine.'],
    fakt: 'Wer eine Münze in den Trevi-Brunnen wirft, kommt nach Rom zurück 🪙',
  },
  Augsburg: {
    mega: ['Hallo Ursprung! Hier fing alles an!', 'Augsburg, hier ist BrunnenTV!', 'Zurück am Ursprung! BrunnenTV!'],
    chat: ['DER URSPRUNG 😱⛲', 'Hier hat alles angefangen ❤', 'Historischer Moment 🏛️', 'Zurück zu den Wurzeln'],
    omi: ['Hier begann BrunnenTV. Ich habe diesen Brunnen als Denkmal gespeichert.', 'Kaiser Augustus hebt die Hand. Ich glaube, er hat uns zuerst gegrüßt.', 'Am Ursprung ist das Wasser besonders historisch. Messwert: unbezahlbar.'],
    fakt: 'Am Rathausplatz in Augsburg zeigt der Augustusbrunnen den Kaiser und vier Flussfiguren.',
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
    omi: ['Das Wasser läuft in den langen Trog. Eine ganze Kuhfamilie hätte hier Platz.'],
  },
  fountainMarket: {
    mega: ['Hallo Marktbrunnen! Schöne Säule!', 'Säule, Röhren, Becken: BrunnenTV!'],
    chat: ['Die Säule in der Mitte 😍', 'Aus den Röhren plätschert es 💦'],
    omi: ['Die Rohre ragen aus der Säule. Darunter zieht das Wasser Kreise.'],
  },
  fountainBowls: {
    mega: ['Hallo Schalen! Schön übereinander!', 'Von Schale zu Schale: BrunnenTV!'],
    chat: ['Schale über Schale 😍', 'Das Wasser fällt wie Vorhänge 💦'],
    omi: ['Das Wasser fällt von Schale zu Schale. Ganz unten kommt es entspannt an.'],
  },
  fountainGrand: {
    mega: ['Was für ein Prachtbrunnen! Hallo!', 'Hallo Frösche! Hier ist BrunnenTV!'],
    chat: ['Die Frösche am Rand 🐸💦', 'Das ist ein Prachtstück 😍'],
    omi: ['Vier Frösche am Rand. Die große Schale in der Mitte haben sie fest im Blick.'],
  },
  fountainOrigin: {
    mega: ['Salve, Augustus! Hallo Ursprung!'],
    chat: ['Vier Flüsse am Beckenrand!'],
    omi: ['Vier Flüsse machen es sich am Beckenrand bequem. Nur der Kaiser muss stehen.'],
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
    mega: ['Hallo Rundbecken! Was für Bögen!', 'Ein Kranz für BrunnenTV!'],
    chat: ['Die Wasserbögen 😍💦', 'Alles springt zur Mitte 💦', 'Was für ein Kreis ⭕'],
    omi: ['Die Bögen springen vom Rand zur Mitte. Ich bleibe außerhalb ihrer Reichweite.'],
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
    chat: ['Die Kugel ist riesig 😱', 'Eine Kugel auf Wasser 🤯', 'So rund ⚪'],
    omi: ['Die große Granitkugel sitzt auf einem dünnen Wasserfilm. Ich habe sie nicht angeschubst.'],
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
    chat: ['Das Bambusrohr 🎋', 'So ruhig hier 🍁', 'Die Steinlaterne 😍'],
    omi: ['Bambusrohr und Steinlaterne. Ich schalte für einen Moment auf lautlos.'],
  },
};

/** Besondere Aufbauten ersetzen die allgemeinen Sprüche ihrer Brunnenart. */
export const ART_EXTRA = {
  mikrofon: {
    mega: ['Mikrofontest! Eins, zwei, schön!', 'Hallo, SkylineTV LIVE!', 'Die Kamera läuft!'],
    chat: ['Das Mikro ist größer als die Hochhäuser 🎤', 'Die kleine Kamera steht schon auf dem Stativ 📹', 'Sogar der Römer hat es auf die Insel geschafft!', 'ON AIR direkt am Beckenrand 🔴'],
    omi: [
      'Adam, du kannst leiser sprechen. Das Mikrofon ist größer als der Messeturm.',
      'Die Kamera steht auf dem Stativ. Wer drückt jetzt auf Aufnahme?',
      'Da ist der Frankfurter Römer. Heute hat er einen Wasserfall direkt vor der Haustür.',
      'Sechs Bögen aus der kleinen Schale. Das Mikrofon in der Mitte bleibt trocken.',
    ],
  },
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
  rauten: {
    mega: ['Die Rauten am Rand! Hallo!'],
    chat: ['Rauten im Pflaster 💎', 'Die bunten Rauten außen 😍'],
    omi: ['Am Rand des Pflasters wechseln die Rauten bei jedem Stein die Farbe.'],
  },
  zacken: {
    mega: ['Das Zackenmuster am Rand!'],
    chat: ['Die kleinen Dreiecke am Rand 😍', 'Zickzack im Pflaster 🔺'],
    omi: ['Die Dreiecke außen im Pflaster ergeben einen gezackten Kranz.'],
  },
  streifen: {
    mega: ['Gestreifter Rand, schöner Brunnen!'],
    chat: ['Zwei Farben im Wechsel 😍', 'Die Streifen außen im Pflaster 👀'],
    omi: ['Streifen in zwei Farben laufen einmal um das Pflaster herum.'],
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
  if (pass.mosaik) out.push(pass.mosaik);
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
  fountainWood: 'Holz', fountainBamboo: 'Bambus und Stein', fountainJets: 'Pflaster und Wasser', fountainOrigin: 'Stein und Bronze', fountainBoss: 'Sandstein',
};

// Werkstoff der Sonderanfertigung, unabhängig davon, welche Grundfläche sie belegt.
export const STOFF_EXTRA = {
  pyramidenkopf: 'Beton und Gusseisen', loeschen: 'Holz', bedriegertjes: 'Pflaster und Metall', jurakalk: 'Jurakalkstein',
  kanalrohr: 'Beton', alteLiebe: 'Ziegel', eisenplatten: 'Gusseisen', eisen: 'Gusseisen', rhein: 'Gusseisen', linden: 'Gusseisen',
  fem: 'Granit, Bronze und Klinker', wagenstern: 'Granit', schnecke: 'Mosaik und Metall',
  trinken: 'Stein und Metall', bruchstein: 'Bruchstein', stranduhr: 'Stein und Metall',
  fluke: 'Stahl', arion: 'Metall und Stein', lok: 'Metall', steble: 'Gusseisen und Bronze',
  eola: 'Glas und Metall', doerfchen: 'Holz und Stein', syrenka: 'Granit und Bronze', marsch: 'Basalt und Bronze',
  gitter: 'Sandstein und Eisen', andreaskreuz: 'Marmor', janus: 'Backstein und Bronze', tempel: 'Marmor',
  pier: 'Metall', scott: 'Marmor', pretoria: 'Marmor',
  livia: 'Stein und Bronze', turia: 'Stein und Bronze',
  kuppel: 'Edelstahl', glas: 'Glas und Stahl', maschinen: 'Eisen', rohre: 'Beton',
  keller: 'Beton', stufen: 'Beton', wand: 'Beton', tritonen: 'Travertin und Bronze',
};

/** OMI über den Stein ({stein}), wenn der Brunnen umgefärbt ist. */
export const STEIN_OMI = [
  'Ich habe den Stein gescannt: {stein}. Das passt gut zur Form.',
  'Dieser Brunnen ist aus {stein}. Der Chat findet, er steht ihm gut.',
  '{stein}, sauber gearbeitet. Meine Steinanalyse vergibt fünf von fünf Tropfen.',
];

/** OMI über die Fassung der Figur. */
export const FASSUNG_OMI = {
  gold: ['Die Figur ist vergoldet. Ich habe den Glanz gemessen und musste kurz die Augen schließen.', 'Gold am Brunnen. Bitte nicht in die Stream-Kasse einzahlen.'],
  bunt: ['Die Figur ist bunt bemalt. Jemand hat hier mit sehr viel Liebe gepinselt.', 'So bunt wie der Chat. Ich mag diese Figur.'],
  bronze: ['Die Figur ist aus Bronze. Ihr warmer Farbton steht ihr gut.', 'Bronze, frisch poliert. Ich sehe mich fast darin.'],
  dunkel: ['Die Figur ist grün angelaufen. Das ist kein Schmutz, das ist Patina. Und Würde.', 'Die Figur ist dunkel gefasst. Sehr elegant.'],
  stein: ['Die Figur ist aus Stein gehauen. Ich habe großen Respekt vor dem Steinmetz.'],
};

/**
 * Echte Sätze aus BrunnenTV (Prüfung 30.11.2026: die Figur-Sprüche sind eigene Witze, darum kommt in jede Folge auch
 * etwas, das wirklich so gesagt wurde): „BrunnenTV ist ein seriöses Format, die brauchen echte Brunnen“ (Bern 2022),
 * „Schöner Brunnen. Schönes Licht.“ (Stuttgart 2017), „3, 2, 1, willkommen zu BrunnenTV“, die Aufforderung, jemand möge
 * den Kanal BrunnenTV anlegen, und „Und wir sammeln fleißig. Ich glaube, wir sind jetzt schon beim dritten Brunnen“
 * (Konstanz 2017; die YouTube-Untertitel hören dort „tragikomischen dritten Grund“), „Stein in den Brunnen werfen“
 * (ein SkylineTV-Klassiker, Bamberg 2017), „BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung“
 * (Houston 2024), keine Münzen ins Wasser, „sonst steigt der Meeresspiegel“ (Rom 2022), und die Wiki-Kritik, ein
 * Trinkbrunnen sei kein valider Brunnen (Santa Monica 2022).
 */
export const ECHT_SAETZE = {
  mega: ['Schöner Brunnen. Schönes Licht.', 'Ein seriöses Format! Echte Brunnen!', 'Und wir sammeln fleißig!'],
  chat: ['BrunnenTV ist ein seriöses Format 🧐', 'Schöner Brunnen. Schönes Licht. ✨', 'Ist das ein valider Brunnen? 🤔',
    'Stein in den Brunnen werfen! 🪨', 'Jedes Mal, Partypeople: Kanal anlegen! ⛲', 'Und wir sammeln fleißig ⛲😂'],
  omi: ['BrunnenTV ist immer ausgerichtet auf authentische Berichterstattung. Ich auch.',
    'Keine Münzen ins Wasser, sonst steigt der Meeresspiegel. Sagt Mini Adam.',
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
  const real = ECHT[kleidKey(key, pass)];
  const fig = pass && !real && pass.fig ? FIGUR[pass.fig] : null;
  if (real) {
    out.echt = true;
    out.mega.push(...real.mega);
    out.chat.push(...real.chat);
    out.omi.push(...real.omi);
    if (real.omiPointe) out.omiPointe = real.omi[0];
    out.fakt = real.fakt;
  }
  if (fig) {
    out.mega.push(...fig.mega);
    out.chat.push(...fig.chat);
    out.omi.push(...fig.omi);
    // (was nur in einer Fassung stimmt, „die goldene Zirbelnuss“, nur in ihr)
    const f = fig.fassung?.[pass.mat];
    if (f) for (const k of ['mega', 'chat', 'omi']) out[k].push(...(f[k] ?? []));
  }
  // was die Art selbst zeigt (Frösche, Delfine, Löwenköpfe …; der Tritonenbrunnen das Seine)
  const art = pass && (pass.extra ? ART_EXTRA[pass.extra] : ART[pass.kind]);
  if (art) for (const k of ['mega', 'chat', 'omi']) out[k].push(...art[k]);
  const blickStart = out.chat.length;
  // Die gleiche Form steuert Düsen und Kommentar. Die Mitteldüse zählt getrennt von den Randbögen.
  const form = pass?.form;
  if (form?.rund) {
    out.chat.push('Die zwei Messingringe an der Säule ✨');
    out.omi.push('Am runden Brunnenstock glänzen zwei Ringe aus Messing.');
  }
  if (form?.boegen) {
    out.mega.push(`${form.boegen} Bögen für BrunnenTV!`);
    out.chat.push(`${form.boegen} Bögen und ein Sprudler in der Mitte ⛲`);
    out.omi.push(form.versetzt
      ? `Ich zähle ${form.boegen} Bögen. Immer abwechselnd ein hoher und ein niedriger.`
      : `${form.boegen} Bögen, alle gleich hoch. In der Mitte sprudelt es noch einmal.`);
  }
  if (form?.faeden) {
    out.omi.push(`Oben fallen ${form.faeden} Wasserfäden über den Rand, unten sind es ${form.faeden * 2}.`);
    out.chat.push('Unten doppelt so viele Wasserfäden wie oben 👀');
  }
  if (form?.spouts) out.omi.push(`An der Säule zähle ich ${form.spouts} Rohre. Keines zeigt zum Himmel.`);
  if (form?.muster != null) {
    const pat = JETS_V[form.muster].pat;
    const muster = { ring: 'einen Kreis', doppel: 'zwei Kreise', raster: 'ein Raster', kreuz: 'ein Kreuz', spirale: 'eine Spirale' }[pat];
    out.omi.push(`Die Düsen bilden ${muster} im Pflaster. Von oben sehe ich das besonders gut.`);
  }
  // Im ersten Chat der normalen Folge erkennt man den Ort an seinem Vorbild oder einem konkreten Detail.
  out.blick = real ? [...real.chat] : [...(art?.chat ?? []), ...(fig?.chat ?? []), ...out.chat.slice(blickStart)];
  // (dazu immer die echten Sätze aus BrunnenTV)
  out.mega.push(...ECHT_SAETZE.mega);
  out.chat.push(...ECHT_SAETZE.chat);
  out.omi.push(...ECHT_SAETZE.omi);
  if (!SPECIAL[key]) out.mega.push(...NAME_MEGA);
  const st = pass && STONES[pass.stone];
  const werkstoff = pass?.stoff ?? STOFF_EXTRA[pass?.extra];
  if (!werkstoff && st && st.hex !== null && !SPECIAL[key]) {
    out.stein = st.name;
    out.omi.push(...STEIN_OMI);
  }
  // woraus er ist (das Interview fragt danach): eigener Werkstoff der Art, sonst sein Stein (wie gebaut: Sandstein)
  out.stoff = werkstoff ?? (pass?.extra === 'ortsmodell' && st ? st.name : null) ?? (pass && STOFF[pass.kind]) ?? out.stein ?? (st ? st.name : null);
  if (pass && !pass.extra && pass.fig && FASSUNG_OMI[pass.mat]) out.omi.push(...FASSUNG_OMI[pass.mat]);
  // die Zierden (Gitter, Laternen, Tafel …): so oft in der Liste, dass etwa ZIER_ANTEIL der Ziehungen auf sie fällt
  const zk = zierKeys(pass).filter((z) => ZIER[z]);
  if (zk.length) {
    out.zier = zk;
    if (!real) out.blick.push(...zk.flatMap((z) => ZIER[z].chat));
    for (const k of ['mega', 'chat', 'omi']) {
      const own = zk.flatMap((z) => ZIER[z][k]);
      const times = Math.max(1, Math.round((ZIER_ANTEIL * out[k].length) / ((1 - ZIER_ANTEIL) * own.length)));
      for (let i = 0; i < times; i++) out[k].push(...own);
    }
  }
  // Was der Brunnen nicht hat, sagt keiner: Der Ziehbrunnen hat einen Schacht statt eines Beckens (Michael,
  // 13.12.2026: „alle Beschreibungen der Brunnen müssen zum zu sehenden Brunnen passen“; tools/brunnentexte-test.mjs)
  if (pass && OHNE_BECKEN.has(pass.kind) && pass.extra !== 'kuppel') for (const k of ['mega', 'chat', 'omi', 'blick']) out[k] = out[k].filter((l) => !BECKEN_WORT.test(l));
  if (!out.fakt) {
    const t = profileOf(place).note;
    if (t) out.fakt = { tpl: FAKT.zeile, t };
  }
  return out;
}

/** Arten ohne Becken (das Wasser steht im Schacht) und die Wörter, die eins voraussetzen. */
export const OHNE_BECKEN = new Set(['fountainWell', 'fountainJets']);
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
  const mitStein = steinIn(text, T.stoff ?? T.stein ?? 'Stein').replaceAll('{brunnen}', T.brunnen ?? 'Brunnen');
  return setzeEin(mitStein, (k) => (k === 'ort' ? (T.ort ?? '') : k === 'n' ? String(n) : `{${k}}`));
}
