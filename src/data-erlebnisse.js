// Erlebnisse an der Parklücke: Wo eine Stadt eine besondere Erinnerung an SkylineTV LIVE hat, kauft Mini Adam dort nichts, er
// erlebt sie noch einmal. Der Eigentümer, 28.12.2026: „Ich hätte mehr Erlebnisse, wie Ed Debbie’s, aus dem Wissensarchiv im
// Spiel. Der Mitleidskauf soll Standard sein. Wenn aber eine Stadt eine besondere Erinnerung bietet, soll dieses Erlebnis
// eingebaut werden. In Gifhorn sollte dies auch schon der Fall sein.“ Um 13:23 kam dazu: „In San Francisco soll es beim Parkplatz
// die Massage geben. (Die Massagemaschine mit dem Wasserstrahl)“
//
// Gespielt wird es von
// game/erlebnis.js, das Bild macht scenes/erlebnis.js mit einer Datei je Erlebnis, Häuser und Leute baut
// world/xxl/erlebnisse.js. Prüfstände: tools/erlebnisse-test.mjs (alle), tools/eddebevics-test.mjs (Chicago genauer).
//
// Ein Eintrag:
//   name – so heißt es am Rand und beim Zuwachs an Zuschauern, zeichen – das Symbol davor
//   leute – wer außer Mini Adam spricht: { Stimme (data.js VOICES): Name im Untertitel }
//   akte – { Name: { schritte, chat } }. Ein Schritt: w – wer spricht, t – was (beides fehlt, wenn nur etwas geschieht), zu –
//     'chat': Er redet mit den Zuschauern und schaut in die Kamera · bild – die Einstellung, tut – was dabei geschieht (beides:
//     die Szene) · dauer – so viele Sekunden dauert der Schritt mindestens, ohne t genau so lange · ton – [Name, …]: Dann ruft
//     das Spiel audio[Name](…) auf · zahlt – { euro, t }: so viel kostet es, und das steht am Rand · chat: true – ab hier
//     schreibt der Chat die Zeilen dieses Akts · q – der Beleg, in derselben Schreibweise wie in src/data-aufschriften.js ·
//     frei: true – eigene Worte über den Moment, der dort zu sehen ist (siehe unten)
//   wahlen – { Name: … }, wo der Spieler etwas aussucht (game/erlebnis.js beschreibt die Felder)
//   besuche – je Besuch die Folge der Akte. Ein Eintrag { wahl: Name } ist eine Entscheidung des Spielers. Beim ersten Besuch
//     kommt der erste, dann der nächste, nach dem letzten wieder der erste.
//     { gast: i } ist der Akt für den i-ten Gast dieses Besuchs (gaeste).
//   gaeste – { namen, je, akte }, wo echte Fans mitspielen: So viele (je) von namen kommen je Besuch, niemand zum zweiten Mal, bevor alle
//     da waren (game/erlebnis.js). Jeder bekommt den nächsten Akt aus akte, darin steht {gast} für seinen Namen. Er selbst sagt nichts.
//   posten – die Zeile der Abrechnung (data.js FINES), wenn es etwas kostet
//   So wird ein Gespräch daraus (der Eigentümer, 29.12.2026: „Nutze das Wissensarchiv, setze aber kein Wissen vorraus“, „Finde den
//     Sweetspot zwischen Zitat/Meme und 'unsinnig und/oder hölzern'“): Den Witz macht, was im Stream wirklich gefallen ist. Damit
//     er auch für jemanden zündet, der den Stream nie gesehen hat, steht davor, worum es geht: erst die Frage, dann die Antwort,
//     und das Ding hat einen Namen. Dafür darf ein Zitat gekürzt, umgestellt und mit ein paar Worten angebunden sein. Fehlt der
//     Anlass im Original ganz, kommt ein Satz in eigenen Worten dazu (frei: true), knapp und ohne etwas zu behaupten, das nicht
//     belegt ist, höchstens einer von vieren. Jeder Satz lässt sich ohne Vorwissen verstehen, die Erklärung steht nicht nur im
//     Chat. Das prüft tools/verstaendlich-test.mjs.
//   studio – was das Sprachstudio sagt, wenn der Wagen auf die Lücke zufährt, arm – der Rand, wenn das Geld nicht reicht
import { ED_DEBBIES } from './data-eddebevics.js';
import { GIFHORN } from './data-erlebnis-gifhorn.js';
import { MASSAGE_BESUCH } from './data-erlebnis-massage.js';
import { KASSE_BESUCH } from './data-erlebnis-kasse.js';
import { BAELLEBAD_BESUCH } from './data-erlebnis-baellebad.js';
import { KATZENCAFE_BESUCH } from './data-erlebnis-katzencafe.js';
import { BULLE_BESUCH } from './data-erlebnis-bulle.js';
import { BALLON_BESUCH } from './data-erlebnis-ballon.js';
import { KEKSE_BESUCH } from './data-erlebnis-kekse.js';

export const ERLEBNISSE = { edDebevics: ED_DEBBIES, kinderauto: GIFHORN, wassermassage: MASSAGE_BESUCH, kasse2: KASSE_BESUCH, baellebad: BAELLEBAD_BESUCH, katzencafe: KATZENCAFE_BESUCH, bulle: BULLE_BESUCH, ballon: BALLON_BESUCH, glueckskekse: KEKSE_BESUCH };

/**
 * Wo es welches gibt (Schlüssel: places[].key), das ganze Jahr: Steht in so einem Ort gerade der Weihnachtsmarkt an der Lücke, ist er
 * dort Kulisse; ein Erlebnis mit eigenem Stand (kit/platzladen-plan.js LOKALE, etwa in Speyer) ist dann seine erste Hütte. In der Verteilung der Läden (ladenwahl.js) zählen die Orte weiter wie vorher, sonst wählten andere Orte neu.
 */
export const ERLEBNIS_ORTE = { Chicago: 'edDebevics', Gifhorn: 'kinderauto', 'San Francisco': 'wassermassage', Königsbrunn: 'kasse2', Leuna: 'baellebad', München: 'katzencafe', 'Fort Worth': 'bulle', Warstein: 'ballon', Speyer: 'glueckskekse' };

/**
 * Meist gehört dem Erlebnis das Haus an der Lücke. laden: Hier steht dort etwas anderes, nur zum Anschauen (kit/platzladen-waren.js
 * ARTEN). ersetzt: als was der Ort in der Verteilung zählt, wenn dort vorher ein bestimmter Laden stand (München: ein Kiosk).
 */
export const KULISSE = { Gifhorn: { laden: 'laFamila', ersetzt: 'shopIce' }, München: { ersetzt: 'shopKiosk' } };

/**
 * Hier gibt es überhaupt keinen Mitleidskauf, auch nicht still am Straßenrand (gags.js updateMitleid). Der Eigentümer, 28.12.2026:
 * „Einen Mitleidskauf soll es auch in Gifhorn nicht geben, da wir hier besondere Erlebnisse und Erinnerungen haben.“
 */
export const OHNE_MITLEIDSKAUF = new Set(['Gifhorn']);
