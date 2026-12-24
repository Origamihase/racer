// Die sechs Wetten am Kaugummiautomaten und die Drehscheibe zu jeder (drehscheibe.js). Alle liefen am 24.03.2022 in
// Dillich als Kanalpunktewetten (Wiki, „Übersicht der Wetten“); frage ist ihr Wortlaut – „Adam“ heißt hier Mini Adam, die
// Kammern beschreibend statt mit Sortennamen.
//
// Damals entschied der Automat, und alle sechs gingen mit „Nein“ aus. Hier entscheidet der Spieler: eine Taste, und jede
// Wette verlangt etwas anderes von ihm.
//   1 treffen · 2 leere Fächer meiden, die immer mehr werden · 3 sich die leeren merken · 4 immer schneller treffen ·
//   5 im Takt ziehen und Lücken auslassen · 6 vorausdenken, weil die Scheibe nachrutscht
// Das Zeitlimit der fünften waren drei Minuten, hier sind es 20 Sekunden; die vierte und sechste haben im Spiel auch eine
// Uhr. Ohne sie wäre jede davon mit Geduld zu gewinnen, und die Runde zöge sich (der Besitzer, 17.12.2026: „Automaten TV
// läuft ziemlich lange, ohne, dass etwas passiert“).
//
// Wie schwer eine Wette ist, misst tools/drehscheibe-test.mjs mit nachgestellten Spielern: Wer nur ab und zu spielt, soll
// jede in gut der Hälfte der Versuche schaffen, wer übt, fast immer, und wer nur hämmert oder rät, fast nie.
import { KAMMER } from '../world/xxl/kaugummi.js';

const bunt = KAMMER.bunt.farben;
const glibber = KAMMER.glibber.farben;
const cola = KAMMER.cola.farben;

/**
 * nr – ihre Nummer im Wiki · kammer – aus welcher gezogen wird · n – so viele Ziehungen höchstens · seite – auf welche
 * Antwort Mini Adam setzt, der Chat hält dagegen · einsatz – so viele Euro zahlt der Wettende, wenn es klappt · glaubt – so
 * viele Prozent im Chat trauen es ihm zu (mit etwas Laune).
 *
 * ziel, regel, kniff – so steht es auf der Tafel ({druck}: „Drück E“, „Drück RB“ oder „Tippe“). Ziel und Regel liest das
 * Sprachstudio auch vor, dazwischen sag, den Kniff in kurz · kurz – die Wette in Worten für den Chat.
 *
 * soll, hat(z) – so viele braucht man, so viele hat man (z: { n Ziehungen, scam, farben: Zähler je Farbe, t: Sekunden auf
 * der Uhr }) · secs – die Uhr der Runde, abDruck: Sie läuft erst ab der ersten Ziehung · frist – ohne Uhr: so viele
 * Sekunden für jede Ziehung, dann zieht Mini Adam selbst · ja(z), nein(z) – die Antwort steht fest · rad – die Scheibe,
 * stand(z) – wie weit die Runde ist (0 … 1), davon hängt ihr Tempo ab.
 */
export const KG_WETTEN = [
  {
    nr: 1, kammer: 'bunt', n: 1, seite: 'ja', einsatz: 5, glaubt: 58,
    frage: 'Ist der nächste gezogene Kaugummi ein roter?',
    ziel: 'Zieh einen roten Kaugummi!',
    regel: '{druck}, sobald ein roter über dem Loch ist.',
    kniff: 'Du hast nur einen Versuch.',
    sag: 'Du hast nur einen Versuch.',
    kurz: 'Ein roter Kaugummi',
    soll: 1, hat: (z) => z.farben.rot || 0, frist: 9,
    ja: (z) => (z.farben.rot || 0) > 0, nein: (z) => z.n >= 1,
    rad: { takt: 0.2, farben: bunt, ziel: 'rot', abstand: [5, 7], luecke: [8, 12] },
    stand: () => 0,
  },
  {
    nr: 2, kammer: 'glibber', n: 10, seite: 'nein', einsatz: 10, glaubt: 44,
    frage: 'Ist unter zehn Ziehungen mindestens ein Scambetrug dabei?',
    ziel: 'Zieh zehnmal ohne Scambetrug!',
    regel: '{druck} nur bei vollen Fächern.',
    kniff: 'Es rutscht nichts nach: Was du ziehst, fehlt beim nächsten Mal.',
    sag: 'Aber es rutscht nichts nach.',
    kurz: 'Zehn Ziehungen ohne Scambetrug',
    soll: 10, hat: (z) => z.n - z.scam, frist: 4,
    ja: (z) => z.scam > 0,
    rad: { takt: [0.3, 0.19], farben: glibber, fest: true },
    stand: (z) => z.n / 9,
  },
  {
    nr: 3, kammer: 'bunt', n: 15, seite: 'nein', einsatz: 15, glaubt: 37,
    frage: 'Ist unter fünfzehn Ziehungen mindestens ein Scambetrug dabei?',
    ziel: 'Zieh fünfzehnmal ohne Scambetrug!',
    regel: '{druck} nur bei vollen Fächern.',
    kniff: 'Merk dir die leeren, bevor die Deckel zugehen.',
    sag: 'Merk dir die leeren Fächer, bevor die Deckel zugehen.',
    kurz: 'Fünfzehn Ziehungen ohne Scambetrug',
    soll: 15, hat: (z) => z.n - z.scam, frist: 4,
    ja: (z) => z.scam > 0,
    rad: { takt: 0.3, farben: bunt, deckel: [1, 2, 3], zuege: 5, zeig: 1, zeigJe: 0.4, fluss: true },
    stand: () => 0,
  },
  {
    nr: 4, kammer: 'bunt', n: 20, seite: 'ja', einsatz: 10, glaubt: 51,
    frage: 'Sind unter zwanzig Ziehungen mindestens fünf weiße Kaugummis dabei?',
    ziel: 'Zieh fünf weiße Kaugummis in 10 Sekunden!',
    regel: '{druck}, sobald ein weißer über dem Loch ist.',
    kniff: 'Mit jedem weißen dreht die Scheibe schneller.',
    sag: 'Mit jedem dreht sie schneller.',
    kurz: 'Fünf weiße Kaugummis in 10 Sekunden',
    soll: 5, hat: (z) => z.farben.weiss || 0, secs: 10,
    ja: (z) => (z.farben.weiss || 0) >= 5, nein: (z) => (z.farben.weiss || 0) + (20 - z.n) < 5 || z.t > 10,
    rad: { takt: [0.21, 0.11], farben: bunt, ziel: 'weiss', abstand: [5, 8], luecke: [8, 13], fluss: true },
    stand: (z) => (z.farben.weiss || 0) / 4,
  },
  {
    nr: 5, kammer: 'cola', n: 30, seite: 'ja', einsatz: 15, glaubt: 33,
    frage: 'Schafft Mini Adam es innerhalb von 20 Sekunden 30 Kaugummis zu ziehen? Es darf keine Scambetrug-Ziehung dabei sein.',
    ziel: 'Zieh 30 Kaugummis in 20 Sekunden!',
    regel: '{druck} bei jedem vollen Fach.',
    kniff: 'Ein leeres Fach ist ein Scambetrug, und die Wette ist verloren.',
    sag: 'Aber lass die leeren Fächer aus.',
    kurz: '30 Kaugummis in 20 Sekunden, ohne Scambetrug',
    soll: 30, hat: (z) => z.n - z.scam, secs: 20, abDruck: true,
    ja: (z) => z.n - z.scam >= 30 && z.scam === 0, nein: (z) => z.scam > 0 || z.t > 20,
    rad: { takt: [0.38, 0.26], farben: cola, luecke: [3, 6], fluss: true },
    stand: (z) => z.n / 29,
  },
  {
    nr: 6, kammer: 'glibber', n: 12, seite: 'ja', einsatz: 10, glaubt: 42,
    frage: 'Sind mindestens vier Glibber-Spielzeuge aus 12 Ziehungen gelb?',
    ziel: 'Zieh vier gelbe Glibber-Spielzeuge in 12 Sekunden!',
    regel: '{druck}, sobald ein gelbes am Pfeil ist.',
    kniff: 'Glibber klebt: Die Scheibe rutscht noch weiter bis zum Loch.',
    sag: 'Sie kleben, die Scheibe rutscht noch weiter.',
    kurz: 'Vier gelbe Glibber-Spielzeuge in 12 Sekunden',
    soll: 4, hat: (z) => z.farben.gelb || 0, secs: 12,
    ja: (z) => (z.farben.gelb || 0) >= 4, nein: (z) => (z.farben.gelb || 0) + (12 - z.n) < 4 || z.t > 12,
    rad: { takt: 0.22, farben: glibber, ziel: 'gelb', abstand: [5, 7], luecke: [8, 12], rutsch: [1, 1, 2, 2], klemmt: 0.5 },
    stand: () => 0,
  },
];

/**
 * Die zweite Wette an der rechten Säule in Alsfeld, aus der nie etwas kommt (Wiki, 12.02.2022: „wobei die rechte
 * Ausgabesäule sich als defekt erwies“): Dort setzt Mini Adam auf „Ja“, und der erste Druck gewinnt.
 */
export const KG_KAPUTT = {
  ...KG_WETTEN[1],
  n: 1, seite: 'ja', einsatz: 5, glaubt: 81, kaputt: true,
  ziel: 'Zieh einen Scambetrug!',
  regel: '{druck}. Mehr brauchst du nicht zu tun.',
  kniff: 'Die rechte Säule ist kaputt, wie 2022 in Alsfeld.',
  sag: 'Die rechte Säule ist kaputt, wie 2022 in Alsfeld.',
  kurz: 'Ein Scambetrug',
  soll: 1, hat: (z) => z.scam,
  rad: { takt: 0.3, farben: glibber, defekt: true },
  stand: () => 0,
};

/**
 * In dieser Reihenfolge lernt man sie kennen, die leichteste zuerst; jede bringt einen Kniff dazu. Wer alle schon einmal
 * hatte, bekommt eine gewürfelte (kaugummi.js naechsteWette).
 */
export const KG_FOLGE = [1, 4, 2, 6, 3, 5];
