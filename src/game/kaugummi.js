// Die Kaugummiautomaten-Sidequest (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute Sidequest“, zum
// Vorschlag „Das klingt gut“). Wo die Automaten stehen, sagt der Plan der Welt (world/xxl/kaugummi.js); hier läuft, was
// an einem geschieht:
//
// 1. Neben einem Automaten anhalten: Der Rand oben bietet ihn an (Taste K, auf dem Handy ein Knopf, am Gamepad der Knopf
//    für BrunnenTV, wo kein Brunnen ist). Wie am echten Automaten kostet jede Ziehung 10 oder 20 Cent aus der Kasse des
//    Streams; im Minus bleibt der Automat zu (Regel des Besitzers vom 25.11.: im Minus kein Geld ausgeben).
// 2. Mini Adam steigt aus (auf den Karton aus Alsfeld, sonst käme er nicht an den Griff), und jemand im Chat bietet eine
//    der sechs Kaugummi-Wetten an, die am 24.03.2022 in Dillich liefen – im Wortlaut des Wikis. Wer hupt, nimmt sie an
//    (wie die Spontan-Wetten in wetten.js: Mini Adam setzt auf „Ja“, der Wettende auf „Nein“; gewinnt Mini Adam, zahlt
//    der Wettende seinen Einsatz als Spende, sonst lacht der Chat – eigenes Geld steht nie auf dem Spiel). Ohne Hupen
//    wetten die Zuschauer mit Kanalpunkten unter sich, wie im echten Stream. Worum es geht, wie es geht und wie es
//    ausgeht, erklären das Sprachstudio und Mini Adam (automatenrede.js, der Eigentümer am 23.12.2026).
// 3. Dann wird gezogen: von selbst in flottem Takt (nach den ersten Ziehungen noch flotter: Mini Adam hat den Dreh raus),
//    mit K schneller. Die Wette „30 Kaugummis“ ist ein Geschicklichkeitsspiel: Ohne K zieht Mini Adam gemächlich und
//    schafft es nie, jedes K bringt eine schnelle Ziehung; die Frist ist kürzer als die drei Minuten von damals.
//    (Der Besitzer, 17.12.2026: „Automaten TV läuft ziemlich lange, ohne, dass etwas passiert“ – bis dahin stand das
//    Angebot 7 s still, jede Ziehung dauerte 1,35 s, und das Geschicklichkeitsspiel wartete ohne K für immer.)
//    Ab und zu verschwindet die Münze, ohne dass etwas kommt – ein Scambetrug (Wiki: „liegt vor, wenn trotz eingeworfener
//    Münze kein Automateninhalt gezogen werden kann“). In Alsfeld kommt aus der rechten Säule nie etwas.
// 4. Steht der Ausgang der Wette fest, endet die Runde: Abrechnung am Rand, alles Gezogene ins Kaugummi-Heft des Albums
//    (über alle Streams, save.kaugummi), Mini Adam steigt wieder ein.
// 5. Der Chat ist dabei so begeistert wie bei BrunnenTV (der Eigentümer, 24.12.2026: „Bei Kaugummi-Automaten-TV oder beim
//    Mitleidskauf muss die Stimmung des Chats genauso hoch wie bei Brunnen TV“): Er ruft die Sendung aus, fiebert mit
//    (MITFIEBERN) und feiert den Ausgang mit „Schöner Automat!“ und Jubel. Stimmung, Zufriedenheit und Zuschauer steigen
//    genauso (economy.js HOEHEPUNKT, Game.hoehepunkt; Prüfstand: tools/chatstimmung-test.mjs).
//
// Eigener Zufall (mulberry32, je Stream neu gesät): Wer nie an einem Automaten hält, hat denselben Stream wie ohne ihn.
// Was der Chat schreibt, zieht eine zweite Folge: Neue Zeilen ändern an den Wetten nichts.
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-test.mjs); die Szene dazu baut scenes/kaugummi.js.
import { viewerNameAt, fillTemplate, canBuy, shopLocked, WETTEN_LINES } from '../data.js';
import { mulberry32, fmtEuro, fmtCent, kontoStand } from '../util.js';
import { folge, stapel, verteilt, wuerfel } from '../zufall.js';
import { places } from '../map/graph.js';
import { FRIST } from './frist.js';
import { heftOf, cleanHeft } from './kaugummiheft.js';
import { AutomatenRede } from './automatenrede.js';
import { hinweisTaste } from '../ui/controls.js';
import { automatOf, nebenAutomat, KAMMER, FARBE, automatenOrte, AUTOMAT } from '../world/xxl/kaugummi.js';

/**
 * Takt der Runde (Sekunden): aus – Mini Adam steigt aus (Abblenden, Schnitt, Aufblenden), angebot – so lange steht die
 * Wette am Rand, ruhig/schnell – Dauer einer Ziehung ohne bzw. mit K, routine – ohne K ab der Ziehung eingespielt,
 * mash – im Geschicklichkeitsspiel mit K, nach – die Abrechnung, ein – Mini Adam steigt ein (Abblenden, Schnitt zurück).
 * hurry: so lange nach dem letzten K bleibt es schnell (im Geschicklichkeitsspiel mashHurry).
 * remind: Steht der Wagen länger daneben, kommt der Hinweis am Rand so oft wieder. einzeln: die einzige Ziehung der ersten
 * Wette (sonst wäre die Runde vorbei, bevor man den Kaugummi gesehen hat).
 * Hört man die Stimmen, wartet die Runde auf drei Sätze (automatenrede.js), aber nie länger als …Max: das Angebot, bis die
 * Wette vorgelesen ist und danach antwort Sekunden zum Hupen blieben, die einzige Ziehung, bis man die Frage kennt, die
 * Abrechnung, bis man hört, wie es ausging.
 */
export const KG = {
  aus: 1.3, angebot: 4, ruhig: 1.05, routine: [3, 0.85], schnell: 0.6, mash: 0.42, hurry: 1.6, mashHurry: 0.3, nach: 2.6, ein: 1.1, remind: 8, doppelt: 0.03,
  einzeln: 2, antwort: 1.4, angebotMax: 16, frageMax: 8, nachMax: 7,
};

/**
 * So fiebert der Chat in der Runde mit (Sekunden): ab – nach dem Auftakt die erste Zeile, alle – so oft kommt eine bis zum
 * Ausgang, weiter – so oft eine aus KG_TEXT.weiter, wenn um mehr als eine Ziehung gewettet wird.
 */
export const MITFIEBERN = { ab: 4.5, alle: [2, 3.4], weiter: 0.35 };

/**
 * Automaten-TV (der Besitzer, 08.12.2026, Idee 14 aus dem Wissensarchiv): In Graz am 14.09.2017 steht Adam vor einem
 * Automaten und sagt „Schöner Automat. Automaten-TV?“ (https://youtu.be/8L9Rw61VUUk?t=5108), später „Wollt ihr
 * Automaten-TV? Dann suche ich euch nächstes Mal ganz viele Automaten raus.“ (https://youtu.be/8L9Rw61VUUk?t=7900). Keine
 * Folge von BrunnenTV: Bei der ersten Runde eines Streams sagt Mini Adam es manchmal (chance) in Herrn Schönnbruns
 * Stimme, am Rand mit seinem Namen; der Chat antwortet. Sonst ruft der Chat die Sendung selbst aus (KG_TEXT.ruf).
 */
export const AUTOMATEN_TV = {
  text: 'Schöner Automat. Automaten-TV?',
  chance: 0.6,
  chat: ['Automaten-TV! 📺', 'Automaten-TV statt BrunnenTV? 😄', 'Ja, Automaten-TV! 🍬📺', '„Dann suche ich euch nächstes Mal ganz viele Automaten raus.“ 😄'],
};

/**
 * Der Tipp vorweg (der Besitzer, 01.12.2026: „Alles drei bauen“ – Chat-Tipp, Zeichen im Navi, Halt mit K – und:
 * „Zusätzlich soll das Sprachstudio den Chat-Tipp vorlesen“). Echter Hintergrund: Den Siebenfach-Automaten in Dillich
 * fand Adam im März 2022 durch den Tipp eines Straßenfotografen. at: so viele Meter vor dem Automaten schreibt jemand
 * im Chat (und das Sprachstudio liest es vor). Anhalten muss der Spieler selbst: Der Wagen bremst nie von allein für
 * einen Automaten (Besitzer, 14.12.2026: „Am Kaugummi-Automaten soll nicht automatisch gebremst werden.“); erst wer
 * daneben steht, startet die Runde mit K.
 */
export const TIPP = { at: 150 };

/**
 * Die sechs Wetten vom 24.03.2022 (Wiki, „Übersicht der Wetten“), in ihrem Wortlaut – „Adam“ heißt hier Mini Adam,
 * die Kammern beschreibend statt mit Sortennamen. n: Ziehungen, kammer: aus welcher, ja(z): steht „Ja“ fest, nein(z):
 * steht „Nein“ fest (z: { n Ziehungen, scam, farben: Zähler je Farbe, t: Sekunden seit der ersten Ziehung }). Die
 * dritte Minute der fünften Wette ist hier eine Frist von secs Sekunden (das habe ich dem Besitzer so vorgeschlagen).
 * sag: Am Rand und im Chat steht der Wortlaut, vorgelesen wird die Frage kürzer (automatenrede.js).
 */
export const KG_WETTEN = [
  { nr: 1, kammer: 'bunt', n: 1, frage: 'Ist der nächste gezogene Kaugummi ein roter?', sag: 'Ist der nächste Kaugummi ein roter?', ja: (z) => (z.farben.rot || 0) > 0, nein: (z) => z.n >= 1 },
  { nr: 2, kammer: 'glibber', n: 10, frage: 'Ist unter zehn Ziehungen mindestens ein Scambetrug dabei?', sag: 'Zehn Ziehungen, ist ein Scambetrug dabei?', ja: (z) => z.scam > 0 },
  { nr: 3, kammer: 'bunt', n: 15, frage: 'Ist unter fünfzehn Ziehungen mindestens ein Scambetrug dabei?', sag: 'Fünfzehn Ziehungen, ist ein Scambetrug dabei?', ja: (z) => z.scam > 0 },
  {
    nr: 4, kammer: 'bunt', n: 20, frage: 'Sind unter zwanzig Ziehungen mindestens fünf weiße Kaugummis dabei?',
    sag: 'Zwanzig Ziehungen, sind fünf weiße Kaugummis dabei?',
    ja: (z) => (z.farben.weiss || 0) >= 5, nein: (z) => (z.farben.weiss || 0) + (20 - z.n) < 5,
  },
  {
    nr: 5, kammer: 'cola', n: 30, secs: 20, mash: true,
    frage: 'Schafft Mini Adam es innerhalb von 20 Sekunden 30 Kaugummis zu ziehen? Es darf keine Scambetrug-Ziehung dabei sein.',
    kurz: '30 Kaugummis in 20 Sekunden, ohne Scambetrug',
    sag: '30 Kaugummis in 20 Sekunden, ohne Scambetrug?',
    ja: (z) => z.n - z.scam >= 30 && z.scam === 0, nein: (z) => z.scam > 0 || z.t > 20,
  },
  {
    nr: 6, kammer: 'glibber', n: 12, frage: 'Sind mindestens vier Glibber-Spielzeuge aus 12 Ziehungen gelb?',
    sag: 'Zwölf Glibber-Spielzeuge, sind vier gelbe dabei?',
    ja: (z) => (z.farben.gelb || 0) >= 4, nein: (z) => (z.farben.gelb || 0) + (12 - z.n) < 4,
  },
];

/** Einsatz des Wettenden nach seiner Chance (p: wie wahrscheinlich „Ja“ ist): je unwahrscheinlicher, desto mehr. */
export const EINSATZ = [[0.3, 15], [0.5, 10], [1.01, 5]];

/** Was Chat, Sprachstudio und Rand dazu sagen – jede Zeile mit Bezug zu einem echten Kaugummi-Stream des Wikis. */
export const KG_TEXT = {
  // ({taste}: „Taste K“, am Gamepad „Knopf RB“; {k}: nur „K“ bzw. „RB“ – controls.js hinweisTaste, Code-Audit 11 R40-E1)
  hier: '🍬 Kaugummiautomat: {taste}',
  hierTouch: '🍬 Kaugummiautomat: Knopf unten',
  zu: '🍬 Kein Kleingeld: Im Minus bleibt der Kaugummiautomat zu',
  // im Plus, aber zu wenig für die Wette: derselbe Satz ohne den Teil über das Minus (Audit 11 R8-C1, M3 aus Runde 7)
  kleingeld: '🍬 Kein Kleingeld',
  // der Tipp vorweg: am Rand, im Chat und vom Sprachstudio vorgelesen ({name}: wer ihn schreibt)
  vorn: '🍬 Kaugummiautomat in {m} m rechts · daneben anhalten, dann {k}',
  vornTouch: '🍬 Kaugummiautomat in {m} m rechts · daneben anhalten, dann Knopf',
  tipp: [
    'Da vorne rechts hängt ein Kaugummiautomat! 🍬',
    'Kaugummiautomat in Sicht, gleich rechts! Kanalpunkte bereit? 🍬',
    'Tipp: Gleich rechts kommt ein Kaugummiautomat, wie der Tipp vom Straßenfotografen für Dillich 📸',
    'Rechts! Ein Kaugummiautomat! Anhalten, Mini Adam 🍬',
  ],
  tippEcht: {
    gifhorn: 'Gleich kommt der Kaugummiautomat bei La Famila, wie am 06.02.2022 in Gifhorn! 🍬',
    alsfeld: 'Da vorne ist der Automat aus Alsfeld, der mit der kaputten rechten Säule! 🍬',
    dillich: 'Gleich rechts: DER Siebenfach-Automat aus Dillich! 🤩',
  },
  studio: ['Tipp aus dem Chat von {name}: Da vorne rechts hängt ein Kaugummiautomat.', '{name} schreibt: Gleich rechts kommt ein Kaugummiautomat.'],
  // Mini Adam steigt aus (Chat): Jemand ruft die Sendung aus, und bis gezogen wird, freuen sich alle auf den Automaten.
  // (Zitate hier und weiter unten: YouTube-Kennung und Zeitpunkt, in den Mitschriften nachgelesen; ein Jahr ist das des
  // Streams)
  ruf: ['AUTOMATEN-TV! 📺🍬', 'AUTOMATEN-TV!!! 🥳🍬', 'Automaten-TV! Automaten-TV! 📺🍬'],
  los: [
    'Kaugummiautomat! Kanalpunkte bereit 🍬', 'Endlich wieder ein Kaugummi-Stream 🍬', 'Wie damals in Dillich 😄', 'Kanalpunktewetten am Automaten, mein Lieblingsformat',
    'Automaten-TV ist auf Sendung! 📺🍬',
    '„Juhu, ein Automat!“ 🥳🍬', // yVze3D9XdtA 3:12
    '„Warte mal, sind da Automaten? Da sind Automaten!“ 👀🍬', // ms02yf1GnKk 8:22
    '„Ganz schnell Automatenrunde!“ 😄🍬', // ms02yf1GnKk 8:32
    '„Endlich wieder Scam-Automaten!“ 😂', // dguJfcO6Ix0 2:44
    '„Glaubt mir, der Automat gönnt.“ 🍀', // 0SByy30PVz0 26:53
    // in Saarbrücken, mitten in einem Satz über die Alte Brücke: UOBSMzpMcIM 41:43
    'Kaugummiautomat! Adam 2017: „Ja, sorry, ich bin ein bisschen abgelenkt.“ 😍🍬',
  ],
  karton: ['Ist das der Karton aus Alsfeld? 📦', 'Der Karton aus Alsfeld kommt wieder zum Einsatz 📦'],
  echt: {
    gifhorn: ['Gifhorn, La Famila, Kaugummiautomat: genau wie am 06.02.2022 😄', 'So endete der Tesla-Stream nach Gifhorn auch 🍬'],
    alsfeld: ['Vorsicht, die rechte Säule ist kaputt! Wie 2022 😅', 'Der Automat aus Alsfeld! Rechts kommt nichts raus'],
    dillich: ['DER Siebenfach-Automat! 🤩', 'Sieben Kammern, wie in Dillich 😍'],
  },
  // Es wird gezogen: So fiebert der Chat mit …
  zieht: [
    '„Er dreht sich, er dreht sich!“ 🤞🍬', // qiWidVrKN8c 5:55
    '„100 % Skill-abhängig“ 😂', // 55LaX28PTu4 1:16
    '„Ich bin mir sicher, bei mir will der Automat geben.“ 🍀', // 0SByy30PVz0 26:59
    '„Es gibt so viele Überraschungen in diesem Automaten.“ 😍', // hA0KKxJvyhM 7:34
    '„Krass, dass es noch Kaugummiautomaten gibt, die so eine Kette für 50 Cent ausspucken.“ 😂', // MxbZsz6V8Lo 3:58
    'Adam 2017: „Ich hab mich nämlich immer gefragt, ob das Beschiss ist oder nicht.“ 🤔🍬', // UOBSMzpMcIM 42:08
    'Saarbrücken 2017, frisch gezogen: „Was ist es jetzt genau? Ein schönes Auge.“ 👁️', // UOBSMzpMcIM 42:18
    '„Was soll ein Kind eigentlich jetzt mit einem Dollar-Emoji?“ Gezogen in Gifhorn 2018 🤑', // hwIbo9D8WAI 55:02
    // „… weil dann kommt das nächste Kind, und vielleicht geht dann der Automat nicht mehr“: hwIbo9D8WAI 54:17
    'Kieselstein rein? Adam: „Vielleicht geht dann der Automat nicht mehr“, fürs nächste Kind ❤',
    'Zwei Stunden lang hat Adam 2022 am Kaugummiautomaten in Dillich gestreamt ❤🍬', // Wiki 24.03.2022
  ],
  // … und so nur, wenn noch mehr als eine Ziehung kommt
  weiter: [
    '„Dreh weiter, dreh weiter, mein Engel!“ 🍀', // DEDUCnEXSjw 12:08
    '„Eine Runde noch, eine Runde noch, eine Runde noch!“ 😂🍬', // DEDUCnEXSjw 12:04
    '„… oder spielt man weiter, weil jetzt ist der Automat heiß?“ 🔥', // dguJfcO6Ix0 4:12
    '„Ich kann jederzeit aufhören, weißt du?“ 😂', // qB0bojQho3Y 10:37
  ],
  // Der Ausgang steht fest: So hallt er nach, wie „Schöner Brunnen!“ bei BrunnenTV („Schöner Automat.“, Graz am
  // 14.09.2017: 8L9Rw61VUUk 1:25:08), und dann der Jubel, der zu jedem Ausgang passt
  schoen: ['SCHÖÖÖNER AUTOMAT! 🍬', 'Schöner Automat! 😍', 'SCHÖÖÖÖNER AUTOMAT!!! 📺', 'schöööööner automat', 'SCHÖNER AUTOMAT! 👏', 'SCHÖÖÖNER AUTOMAT 🍬🍬'],
  jubel: [
    '„Ich bin nie im Leben drauf gekommen, dass ihr darauf steht.“ Und wie! 🍬❤', // 8L9Rw61VUUk 2:11:38
    '„Very nice Automat!“ 😍', // 1tZqXlMKwHE 11:42
    '„Was muss das für eine Spannung gewesen sein?“ 😂🍬', // qiWidVrKN8c 6:00
    '„Kann jemand zurückspulen?“ Das will ich noch mal sehen! 😍', // hwIbo9D8WAI 59:28
    '„Aber gute Qualität, guck mal!“ 😍🍬', // hwIbo9D8WAI 54:57
    'Beste Folge Automaten-TV! ❤🍬', 'Mehr Automaten-TV!!! 📺🍬', 'Automaten-TV, Folge des Jahres 🏆', 'Gänsehaut am Kaugummiautomaten 😍', 'Clip it! 🎬🍬',
    'So schön wie damals in Dillich 😍🍬', 'Ich bin nur wegen Automaten-TV hier 🍬', 'Nächster Automat, bitte! 🍬', 'Ganz großes Kino am Kaugummiautomaten 🍿',
    'Stundenlang könnte ich da zuschauen 😍🍬', 'Eskalation am Kaugummiautomaten! 🥳', 'Hallo Mama, guck mal, Automaten-TV! 👋', 'Automat des Tages 🍬🏆',
    'Applaus für Mini Adam am Griff! 👏👏👏', '🍬🍬🍬',
  ],
  angebot: ['Wette! {frage} Ich sage Nein und setze {betrag} 🎲', '{betrag} auf Nein: {frage} 😏', 'Kanalpunkte reichen mir nicht. {frage} {betrag} auf Nein 🤝'],
  scam: [
    'SCAMBETRUG! 😂', 'Münze weg, nichts da: Scambetrug!', 'Scambetrug liegt vor! 🚨', 'Klassischer Scambetrug 😂',
    '„… wir haben einen Scambetrug aufgedeckt.“ 🕵️😂', // QtIUi7hYbXo 8:52
    '„Dieses Format geht ja auch ein bisschen darum, dass wir solche Sachen aufdecken.“ 🕵️', // AeJpgWJwzJk 8:49
  ],
  scamDefekt: ['Die rechte Säule, wie 2022 in Alsfeld 😂', 'Wir haben es doch gesagt: rechts ist kaputt'],
  doppelt: ['Zwei auf einmal! Wie gleich zu Beginn in Dillich 😮', 'Zwei für den Preis von einem 🍬'],
  ja: ['Kanalpunkte auf Ja ausgezahlt 🎉', 'Ja! Wer hätte das gedacht 😮'],
  nein: ['Nein, wie alle sechs Wetten in Dillich 😄', 'Kanalpunkte auf Nein ausgezahlt 😎', '„Nicht verzagen, nochmal wagen.“ 🍀'], // c5ParSIlrFY 2:33
  passant: '🍬 Ein Passant fragt nach der Kameratechnik. Mini Adam schenkt ihm ein paar Kaugummis.',
  reutlingen: ['Und wenn jemand fragt: Wir kommen aus Reutlingen 😄'],
};

/** Zahlen des Hefts: Automaten der Karte, davon benutzt, Sorten und Farben gesammelt. */
export function heftCounts(h) {
  const orte = automatenOrte();
  const keys = new Set(orte.map((p) => p.key));
  const used = Object.keys(h.o).filter((k) => keys.has(k)).length;
  let sorten = 0;
  for (const [k, K] of Object.entries(KAMMER)) for (const f of Object.keys(K.farben)) sorten += h.f[k + ':' + f] ? 1 : 0;
  let alle = 0;
  for (const K of Object.values(KAMMER)) alle += Object.keys(K.farben).length;
  return { automaten: orte.length, benutzt: used, sorten, alle, z: h.z, s: h.s, r: h.r, w: h.w, d: h.d };
}

/** Name eines gezogenen Dings: „roter Kaugummi“, „gelbes Glibber-Spielzeug“, „Cola-Kugel“, „Flummi“. */
export function dingName(kammer, f) {
  const K = KAMMER[kammer];
  if (kammer === 'spielzeug') return FARBE[f];
  if (kammer === 'cola') return K.ding;
  const adj = { rot: 'rot', weiss: 'weiß', gelb: 'gelb', gruen: 'grün', blau: 'blau', orange: 'orange', rosa: 'rosa', lila: 'lila' }[f] || f;
  // rosa und lila bleiben, wie sie sind („rosa Kaugummi“); auf -e nur noch r bzw. s („oranger Kaugummi“). (Code-Audit 11
  // R50-K1, 20.12.2026: Im Heft hießen sie „rosaer Kaugummi“, „lilaes Glibber-Spielzeug“ und „orangeer Kaugummi“.)
  if (adj.endsWith('a')) return `${adj} ${K.ding}`;
  const end = adj.endsWith('e') ? '' : 'e';
  return kammer === 'glibber' ? `${adj}${end}s ${K.ding}` : `${adj}${end}r ${K.ding}`;
}

/** Farbe nach Gewichten (r: Zufallszahl 0 … 1). */
function farbe(farben, r) {
  let acc = 0;
  const keys = Object.keys(farben);
  for (const k of keys) {
    acc += farben[k];
    if (r < acc) return k;
  }
  return keys[keys.length - 1];
}

/**
 * Wie wahrscheinlich „Ja“ bei einer Wette w an einer Kammer ist, ohne Wissen um eine kaputte Säule (so schätzt es der
 * Wettende): gerechnet mit festem Zufall, immer gleich. Die fünfte zählt als halb und halb (Geschick).
 */
export function chanceJa(w) {
  if (w.mash) return 0.5;
  const K = KAMMER[w.kammer];
  const rnd = mulberry32(4242 + w.nr);
  let ja = 0;
  const N = 600;
  for (let i = 0; i < N; i++) {
    const z = { n: 0, scam: 0, farben: {}, t: 0 };
    for (let k = 0; k < w.n; k++) {
      z.n++;
      if (rnd() < K.scam) z.scam++;
      else {
        const f = farbe(K.farben, rnd());
        z.farben[f] = (z.farben[f] || 0) + 1;
      }
      if (w.ja(z)) {
        ja++;
        break;
      }
      if (w.nein && w.nein(z)) break;
    }
  }
  return ja / N;
}
export { heftOf, cleanHeft };
const CHANCE = new Map(KG_WETTEN.map((w) => [w.nr, chanceJa(w)]));

/** Eine Ziehung c im Stand z der Runde zählen (pulled, und offenGeld an einer Kopie): Zahl, Scambetrug, Farben. */
function zaehle(z, c) {
  z.n++;
  if (c.scam) z.scam++;
  else z.farben[c.f] = (z.farben[c.f] || 0) + (c.doppelt ? 2 : 1);
}

export class Kaugummi {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.rede = new AutomatenRede(g);
    this.reset(1);
  }

  /** Neuer Stream: keine Runde, nichts gezogen. */
  reset(seed) {
    this.rnd = folge((seed ^ 0x6b61) >>> 0);
    this.chatRnd = folge((seed ^ 0x2f1d) >>> 0);
    this.stapel = new Map(); // je Vorrat an Zeilen (pick)
    this.run = null;
    this.rede.reset();
    this.done = new WeakSet(); // Ortsdurchfahrten, deren Automat in diesem Stream schon dran war
    this.hint = false;
    this.hintT = -99;
    this.tipped = new WeakSet(); // Ortsdurchfahrten, deren Automat schon vorweg angesagt ist
    this.kartonSaid = false;
    this.atv = false; // Automaten-TV war in diesem Stream schon dran (oder ist entfallen)
    this.n = Math.floor(this.rnd() * 1000) + 500;
    this.stats = { runden: 0, ziehungen: 0, scam: 0, ausgaben: 0, gewonnen: 0 };
    // die zuletzt gefragte Wette je Automat: nie zweimal dieselbe hintereinander
    this.lastNr = 0;
  }

  /** Läuft gerade eine Runde (Mini Adam ist ausgestiegen)? */
  get on() {
    return !!this.run;
  }

  /** Der Automat neben dem Wagen ({ a, sec }) oder null: in einem Ort, fast still, nicht in einer anderen Szene. */
  offer() {
    const g = this.g;
    if (!g.running || g.over || this.run || g.automat || g.tv || g.charging || g.halt || g.funkloch > 0 || g.navi.stopping) return null;
    if (g.world.stopping && g.world.stopping()) return null;
    const trip = g.world.trip();
    const sec = trip && trip.section;
    if (!sec || sec.kind !== 'stadt' || this.done.has(sec)) return null;
    const a = automatOf(sec);
    if (!a || !nebenAutomat(a, trip.s, g.player.x, g.player.speed)) return null;
    return { a, sec };
  }

  /** Was eine Runde an diesem Automaten höchstens kostet (alle Ziehungen der Wette). */
  static kosten(w) {
    return Math.round(w.n * KAMMER[w.kammer].preis * 100) / 100;
  }

  /** Die Wetten, die an diesem Automaten gehen (ihre Kammer hat er). In Alsfeld die über die rechte Säule. */
  wettenFor(a) {
    const has = (k) => a.kammern.includes(k);
    let list = KG_WETTEN.filter((w) => has(w.kammer) && w.nr !== this.lastNr);
    if (a.defekt >= 0) {
      const kaputt = a.kammern[a.defekt];
      const dort = list.filter((w) => w.kammer === kaputt);
      if (dort.length) list = dort;
    }
    return list.length ? list : KG_WETTEN.filter((w) => has(w.kammer));
  }

  /**
   * Taste K (Knopf, Gamepad): neben einem Automaten beginnt die Runde, in einer Runde wird schneller gezogen (bzw. im
   * Geschicklichkeitsspiel einmal gezogen), im Angebot geht es ohne Wette los. Vor dem Automaten tut K nichts: Anhalten
   * muss der Spieler selbst (TIPP). Gibt true zurück, wenn K etwas tat.
   */
  press() {
    if (this.run) return this.pressInRun();
    const o = this.offer();
    return o ? this.start(o) : false;
  }

  /**
   * Der nächste Automat vorn auf dem Weg ({ a, sec, d }: d Meter bis zu seinem Halt) bis max Meter, in dem er noch
   * nicht dran war, oder null.
   */
  ahead(max) {
    const g = this.g;
    const trip = g.world.trip();
    const L = trip && trip.cur && trip.cur.sections;
    if (!L) return null;
    const s = trip.s;
    for (const sec of L) {
      if (sec.s1 < s || sec.kind !== 'stadt') continue;
      if (sec.s0 > s + max) break;
      if (this.done.has(sec)) continue;
      const a = automatOf(sec);
      if (!a) continue;
      const d = a.s + AUTOMAT.stop.at - s;
      if (d >= -AUTOMAT.stop.back && d <= max) return { a, sec, d };
    }
    return null;
  }

  /** Darf jetzt etwas vorweg kommen (der Tipp)? Nicht in einer Szene, nicht im Funkloch, nicht beim Halt am Ziel. */
  free() {
    const g = this.g;
    return g.running && !g.over && !this.run && !g.automat && !g.tv && !g.charging && !g.halt && !(g.funkloch > 0) && !g.navi.stopping;
  }

  /**
   * Der Tipp vorweg: TIPP.at Meter vor einem Automaten (einmal je Durchfahrt) schreibt jemand im Chat, das Sprachstudio
   * liest es vor, und am Rand steht, wie weit es noch ist und dass man daneben anhalten muss. Ohne Kleingeld kein Tipp.
   */
  tickTipp() {
    const g = this.g;
    if (!this.free()) return;
    const o = this.ahead(TIPP.at);
    if (!o || o.d < 25 || this.tipped.has(o.sec)) return;
    this.tipped.add(o.sec);
    // ohne Kleingeld für die billigste Wette hier kein Tipp (die Runde ginge ohnehin nicht los)
    const billig = Math.min(...this.wettenFor(o.a).map((w) => Kaugummi.kosten(w)));
    if (!canBuy(kontoStand(g.save?.wallet, g.money), billig)) return;
    const m = Math.max(50, Math.round(o.d / 10) * 10);
    g.ui.toast(fillTemplate(g.touchUI ? KG_TEXT.vornTouch : KG_TEXT.vorn, { m, k: hinweisTaste('kaugummi', g.device, true) }), 'info', 'kaugummi', null, FRIST.weg);
    const name = viewerNameAt(this.n++);
    const echt = o.a.echt && KG_TEXT.tippEcht[o.a.echt];
    this.say(echt || this.pick(KG_TEXT.tipp), name);
    g.studio?.tipp?.(fillTemplate(this.pick(KG_TEXT.studio), { name }));
  }

  start({ a, sec }) {
    const g = this.g;
    // im Minus (gespeichertes Guthaben samt Kasse dieses Streams) bleibt er zu; im Plus reicht es vielleicht für keine
    // Wette – dann sagt der Rand nur „Kein Kleingeld“, nicht „Im Minus“ (das wäre falsch)
    const konto = kontoStand(g.save?.wallet, g.money);
    // gewettet wird, was das Konto hergibt: Der Tipp vorweg (tickTipp) kommt schon, wenn es für die billigste Wette reicht,
    // aber bis 22.12.2026 fiel das Los auch auf eine zu teure – „Kein Kleingeld“, und der Automat war für diese Durchfahrt
    // erledigt (Rüttel-Probe, Verschiebung 5: 4 € in der Kasse, die Wette um 30 Kaugummis kostet 6 €)
    const list = this.wettenFor(a).filter((x) => canBuy(konto, Kaugummi.kosten(x)));
    const w = list[Math.floor(this.rnd() * list.length)];
    // der Hinweis „🍬 Kaugummiautomat: Taste K“ ist hier erledigt (beide Zweige nehmen ihn weg): offerHint darf im
    // nächsten Bild nicht noch einmal alles mit dem Schlüssel 'kaugummi' wegnehmen. (Code-Audit 11 R50-K3, 20.12.2026:
    // So verschwand „🍬 Kein Kleingeld“ im Bild nach K, der Spieler sah den Hinweis nur gehen; nach der Runde ebenso die
    // Abrechnung am Rand, wenn sie noch stand.)
    this.hint = false;
    if (!w) {
      this.done.add(sec);
      g.ui.dropKey('kaugummi');
      g.ui.toast(shopLocked(konto) ? KG_TEXT.zu : KG_TEXT.kleingeld, 'bad', 'kaugummi');
      return true;
    }
    this.lastNr = w.nr;
    this.done.add(sec);
    g.ui.dropKey('kaugummi');
    g.world.hold(sec);
    const p = places[a.place];
    // die Spalte: vor der Kammer der Wette (die erste von links, die sie hat; in Alsfeld die kaputte)
    let col = a.defekt >= 0 && a.kammern[a.defekt] === w.kammer ? a.defekt : a.kammern.indexOf(w.kammer);
    if (col < 0) col = 0;
    const p0 = CHANCE.get(w.nr);
    // Kanalpunkte des Chats: mehr auf Nein, wenn Ja unwahrscheinlich ist (mit etwas Laune)
    const jaPct = Math.round(Math.min(85, Math.max(12, 100 * p0 + (this.rnd() - 0.5) * 24)));
    const stake = EINSATZ.find(([q]) => p0 < q)[1];
    this.run = {
      a, sec, w, col, p, t0: g.t, phase: 'aus', phaseT: g.t, stake, jaPct, name: viewerNameAt(this.n++),
      accepted: false, z: { n: 0, scam: 0, farben: {}, t: 0 }, items: [], cur: null, first: null, fastUntil: -1,
      ergebnis: null, kosten: 0, pulls: 0, chatT: g.t + MITFIEBERN.ab, zuschauer: 0,
    };
    this.stats.runden++;
    const R = this.run;
    // (ab jetzt beginnt in der Sprachausgabe nur, was zur Runde gehört: Game.szeneTon)
    g.szeneTon?.();
    g.onMood?.('happy', 0.4);
    // an einem der echten Automaten weiß der Chat, wo er ist; einmal je Stream fällt ihm der Karton auf
    if (a.echt) g.later(1.6, () => this.say(this.pick(KG_TEXT.echt[a.echt])));
    if (!this.kartonSaid) {
      this.kartonSaid = true;
      g.later(2.6, () => this.say(this.pick(KG_TEXT.karton)));
    }
    // bei der ersten Runde des Streams manchmal: „Schöner Automat. Automaten-TV?“ – der Chat antwortet nach dem Satz
    // (spricht beim Beginn der Runde noch eine Durchsage, wartet er hinter ihr. Code-Audit 11 R28-S2, 19.12.2026:
    // Untertitel und Antwort kamen beim Einreihen und waren vorbei, bevor er sprach)
    let tv = null;
    if (!this.atv) {
      this.atv = true;
      if (this.rnd() < AUTOMATEN_TV.chance) {
        const dann = (dur) => {
          this.stats.automatenTV = (this.stats.automatenTV || 0) + 1;
          this.jubel(AUTOMATEN_TV.chat, 3, dur + 0.4, dur + 2.8);
        };
        tv = { text: AUTOMATEN_TV.text, dann };
      }
    }
    // Fragt Mini Adam nicht nach Automaten-TV, ruft der Chat es gleich selbst; dann freut er sich auf die Runde (nur bis
    // zum Ausgang: Wer sehr schnell zieht, ist nach gut zwei Sekunden fertig)
    const offen = () => this.run === R && !R.ergebnis;
    if (!tv) this.jubel(KG_TEXT.ruf, 1, 0.4, 0.7, offen);
    this.jubel(KG_TEXT.los, tv ? 3 : 4, 0.8, 3.8, offen);
    this.rede.beginnt(R, tv);
    g.ui.wette(this.row());
    return R;
  }

  /** K in der Runde. */
  pressInRun() {
    const R = this.run;
    const g = this.g;
    if (R.phase === 'angebot') {
      this.phase('ziehen');
      return true;
    }
    if (R.phase !== 'ziehen') return true;
    // die laufende Ziehung wird schneller fertig, die nächsten auch (im Geschicklichkeitsspiel: nur die nächste)
    const kurz = R.w.mash ? KG.mash : KG.schnell;
    R.fastUntil = g.t + (R.w.mash ? KG.mashHurry : KG.hurry);
    if (R.cur) R.cur.dur = Math.min(R.cur.dur, Math.max(g.t - R.cur.t0 + 0.08, kurz));
    else this.pull();
    return true;
  }

  /** Die Hupe in der Runde: Steht das Angebot, gilt die Wette. Gibt true zurück, wenn die Hupe dafür verbraucht ist. */
  horn() {
    const R = this.run;
    if (!R) return false;
    if (R.phase === 'angebot') {
      R.accepted = true;
      const g = this.g;
      g.ui.dropKey('kaugummiWette');
      g.ui.toast(`🤝 Wette gilt: ${R.w.kurz || R.w.frage}`, 'good', 'kaugummiWette', null, FRIST.antwort);
      this.say(this.pick(WETTEN_LINES.top), R.name);
      g.audio?.chime?.();
      this.phase('ziehen');
      return true;
    }
    // in der Runde ist die Hupe still (Mini Adam steht draußen)
    return true;
  }

  phase(p) {
    const R = this.run;
    const g = this.g;
    R.phase = p;
    R.phaseT = g.t;
    if (p === 'angebot') {
      const w = R.w;
      const key = g.hornKey();
      // (auf dem Handy kurz und mit der Frage, wie das Sprachstudio sie vorliest: Der ganze Satz stand dort in bis zu acht
      // Zeilen auf Mini Adams Augen. Wer wettet, steht im Chat und im Untertitel)
      const text = g.touchUI ? `🎲 Wette um ${fmtEuro(R.stake)}: ${w.sag} Ja: Hupen (${key})` : `🎲 ${R.name} wettet ${fmtEuro(R.stake)} auf Nein: ${w.frage} Annehmen (Ja): Hupen (${key})`;
      // (es steht, bis gezogen wird: Mit dem Ziehen geht es weg. Ohne Stimmen sind das nur KG.angebot Sekunden, darum sofort)
      g.ui.toast(text, 'info', 'kaugummiWette', null, { ...FRIST.angebot(KG.angebotMax), sofort: true });
      this.rede.angebot();
      this.say(fillTemplate(this.pick(KG_TEXT.angebot), { frage: w.frage, betrag: fmtEuro(R.stake) }), R.name);
    } else if (p === 'ziehen') {
      // (das Angebot geht weg; hat die Hupe es angenommen, hat horn es schon durch „🤝 Wette gilt“ ersetzt – das bleibt
      // stehen. Code-Audit 11 R50-K2, 20.12.2026: Hier ging auch die Bestätigung weg, sie stand kein einziges Bild.)
      if (!R.accepted) g.ui.dropKey('kaugummiWette');
      // im Geschicklichkeitsspiel: sagen, was zu tun ist (ohne K zieht Mini Adam zu gemächlich)
      if (R.w.mash) g.ui.toast(`🍬 Schnell! Jedes ${g.touchUI ? 'Tippen auf den Knopf' : hinweisTaste('kaugummi', g.device, true)} eine Ziehung · ${R.w.kurz}`, 'info', 'kaugummiWette', null, { ...FRIST.jetzt, sofort: true });
      this.rede.zieht();
      g.ui.wette(this.row());
    }
  }

  /** Eine Ziehung beginnen: Münze rein (aus der Kasse), Griff drehen; was herauskommt, steht jetzt schon fest. */
  pull() {
    const R = this.run;
    const g = this.g;
    const K = KAMMER[R.w.kammer];
    if (R.first === null) R.first = g.t;
    const kaputt = R.a.defekt >= 0 && R.col === R.a.defekt;
    const scam = kaputt || this.rnd() < K.scam;
    const f = scam ? null : farbe(K.farben, this.rnd());
    // gleich die erste kann zwei auf einmal bringen (wie in Dillich: zwei Kaugummis für 10 Cent)
    const doppelt = !scam && R.pulls === 0 && this.rnd() < KG.doppelt;
    // bezahlt: still in die Kasse (die Abrechnung am Rand kommt am Ende der Runde)
    g.money -= K.preis;
    g.breakdown.Kaugummiautomat = Math.round(((g.breakdown.Kaugummiautomat || 0) - K.preis) * 100) / 100;
    R.kosten = Math.round((R.kosten + K.preis) * 100) / 100;
    R.pulls++;
    const fast = g.t < R.fastUntil;
    const takt = R.w.n === 1 ? KG.einzeln : R.w.mash || R.pulls <= KG.routine[0] ? KG.ruhig : KG.routine[1];
    R.cur = { i: R.pulls, t0: g.t, dur: fast ? (R.w.mash ? KG.mash : KG.schnell) : takt, scam, f, doppelt, kammer: R.w.kammer, kaputt };
    this.stats.ziehungen++;
    this.stats.ausgaben = Math.round((this.stats.ausgaben + K.preis) * 100) / 100;
  }

  /** Die Ziehung ist fertig: was herauskam, zählt (Wette, Heft, Chat). */
  pulled() {
    const R = this.run;
    const g = this.g;
    const c = R.cur;
    R.cur = null;
    const z = R.z;
    zaehle(z, c);
    const h = heftOf(g.save || {});
    h.z++;
    const key = places[R.a.place].key;
    h.o[key] = (h.o[key] || 0) + 1;
    if (c.scam) {
      h.s++;
      this.stats.scam++;
      g.eco.cheer('scambetrug');
      this.say(this.pick(c.kaputt && R.a.echt === 'alsfeld' && z.scam === 1 ? KG_TEXT.scamDefekt : KG_TEXT.scam));
    } else {
      const n = c.doppelt ? 2 : 1;
      R.items.push({ kammer: c.kammer, f: c.f, n });
      const fk = c.kammer + ':' + c.f;
      h.f[fk] = (h.f[fk] || 0) + n;
      if (c.doppelt) {
        h.d++;
        this.say(this.pick(KG_TEXT.doppelt));
      }
    }
    if (R.first !== null) z.t = g.t - R.first;
    this.rede.gezogen(c);
    g.ui.wette(this.row());
    this.decide();
  }

  /**
   * Was cutShort noch an Geld bucht (Euro; Game.interim): den Einsatz einer angenommenen Wette, die mit der Ziehung
   * entschieden wird, die gerade läuft – sonst 0. (Code-Audit 11 R57-A2, 20.12.2026: „Neustart“ und der Zwischenstand
   * buchten ohne ihn, „Stream beenden“ im selben Moment mit – 10 € Unterschied, Simulator Keim 9 in Alsfeld.)
   */
  offenGeld() {
    const R = this.run;
    const c = R && R.cur;
    if (!c || !R.accepted) return 0;
    const z = { ...R.z, farben: { ...R.z.farben } };
    zaehle(z, c);
    if (R.first !== null) z.t = this.g.t - R.first;
    return R.w.ja(z) ? R.stake : 0;
  }

  /** Steht der Ausgang fest (oder sind alle Ziehungen durch), endet das Ziehen. */
  decide() {
    const R = this.run;
    const w = R.w;
    const z = R.z;
    let r = null;
    if (w.ja(z)) r = 'ja';
    else if ((w.nein && w.nein(z)) || z.n >= w.n) r = 'nein';
    if (r) this.result(r);
  }

  /** Ausgang der Runde: Wette, Abrechnung am Rand, Chat, Heft. */
  result(r) {
    const R = this.run;
    const g = this.g;
    R.ergebnis = r;
    R.phase = 'fertig';
    R.phaseT = g.t;
    const zuletzt = R.items.at(-1);
    this.rede.ausgang(r, zuletzt ? dingName(zuletzt.kammer, zuletzt.f) : '');
    const h = heftOf(g.save || {});
    h.r++;
    g.ui.wette(null);
    if (R.kosten > 0) g.ui.money(-R.kosten, 'Kaugummiautomat');
    g.audio?.coin?.();
    const what = R.z.scam ? ` · ${R.z.scam} Scambetrug` : '';
    const parts = R.z.n === 1 ? '1 Ziehung' : `${R.z.n} Ziehungen`;
    g.ui.toast(`🍬 ${parts}${what} · −${fmtCent(R.kosten)}`, 'info', 'kaugummi');
    // der Höhepunkt der Runde: Der Chat ist so begeistert wie beim Ruf „Schöner Brunnen!“ (Game.brunnenCall)
    R.zuschauer = g.viewers;
    g.eco.cheer('kaugummi');
    g.hoehepunkt?.();
    if (R.accepted && r === 'ja') {
      h.w++;
      this.stats.gewonnen++;
      g.ui.toast(`🎲 Wette gewonnen! ${R.name} zahlt ${fmtEuro(R.stake)}`, 'good', 'kaugummiWette');
      this.say(this.pick(WETTEN_LINES.verloren), R.name);
      g.eco.cheer('wetteGewonnen');
      const text = R.w.kurz || R.w.frage;
      g.laterGeld(1.2, R.stake, () => g.donate(R.name, R.stake, '', { label: 'Wetten', line: fillTemplate(this.pick(WETTEN_LINES.zahlt), { name: R.name, betrag: fmtEuro(R.stake), text }) }));
    } else if (R.accepted) {
      g.ui.toast(`🎲 Wette verloren: ${R.w.kurz || R.w.frage}`, 'info', 'kaugummiWette');
      this.say(this.pick(WETTEN_LINES.gewonnen), R.name);
    } else {
      this.say(this.pick(r === 'ja' ? KG_TEXT.ja : KG_TEXT.nein));
    }
    this.jubel(KG_TEXT.schoen, 3, 0.6, 3.1);
    this.jubel(KG_TEXT.jubel, 4, 3.4, 6.4);
    // wie in Dillich: ein Passant fragt nach der Technik und bekommt Kaugummis geschenkt; selten die Ausrede mit Reutlingen
    const roll = this.rnd();
    if (roll < 0.18) g.later(1.4, () => g.ui.toast(KG_TEXT.passant, 'info', 'kaugummiPassant'));
    else if (roll < 0.26) g.later(1.8, () => this.say(this.pick(KG_TEXT.reutlingen)));
    g.onKaugummi?.(R);
  }

  update() {
    const g = this.g;
    const R = this.run;
    if (!R) {
      this.tickTipp();
      if (!this.run) this.offerHint();
      return;
    }
    this.rede.tick();
    const t = g.t - R.phaseT;
    if (R.phase === 'aus' && t >= KG.aus) this.phase('angebot');
    else if (R.phase === 'angebot' && t >= KG.angebot && (this.rede.angebotDurch(KG.antwort) || t >= KG.angebotMax)) this.phase('ziehen');
    else if (R.phase === 'ziehen') {
      // das Geschicklichkeitsspiel endet mit seiner Frist
      if (R.w.mash && R.first !== null && !R.cur) {
        R.z.t = g.t - R.first;
        if (R.z.t > R.w.secs) return this.result('nein');
      }
      if (R.cur && g.t >= R.cur.t0 + R.cur.dur) this.pulled();
      // (bei einer einzigen Ziehung käme der Ausgang sonst vor der Frage)
      if (this.run && R.phase === 'ziehen' && !R.cur && (R.w.n > 1 || this.rede.wetteGesagt() || t >= KG.frageMax)) this.pull();
      if (R.w.mash && R.first !== null && R.phase === 'ziehen') {
        const left = Math.max(0, Math.ceil(R.w.secs - (g.t - R.first)));
        if (left !== R.left) {
          R.left = left;
          g.ui.wette(this.row());
        }
      }
    } else if (R.phase === 'fertig' && t >= KG.nach && (this.rede.ausgangGesagt() || t >= KG.nachMax)) {
      R.phase = 'ein';
      R.phaseT = g.t;
    } else if (R.phase === 'ein' && t >= KG.ein) this.finish();
    // (zuletzt: Steht der Ausgang jetzt fest, ruft niemand mehr „Dreh weiter“)
    this.mitfiebern();
  }

  /** Bis zum Ausgang schreibt der Chat immer wieder etwas zum Automaten (MITFIEBERN): vor der ersten Ziehung und dabei. */
  mitfiebern() {
    const R = this.run;
    const g = this.g;
    if (!R || g.t < R.chatT || (R.phase !== 'angebot' && R.phase !== 'ziehen')) return;
    const [von, bis] = MITFIEBERN.alle;
    R.chatT = g.t + von + (bis - von) * this.chatRnd();
    const weiter = R.w.n > 1 && this.chatRnd() < MITFIEBERN.weiter;
    this.say(this.pick(R.phase === 'angebot' ? KG_TEXT.los : weiter ? KG_TEXT.weiter : KG_TEXT.zieht));
  }

  /**
   * n verschiedene Zeilen aus liste, verteilt auf die Zeit von … bis (Sekunden ab jetzt), jede von jemand anderem.
   * gilt(): Passt die Zeile noch, wenn sie dran ist? Sonst schreibt sie niemand.
   */
  jubel(liste, n, von, bis, gilt = () => true) {
    const zeilen = [];
    for (const t of verteilt(this.chatRnd, n, von, bis)) {
      const text = this.pick(liste, (l) => !zeilen.includes(l));
      zeilen.push(text);
      this.g.later(t, () => gilt() && this.say(text));
    }
  }

  /** Mini Adam ist wieder eingestiegen: Der Wagen darf weiter. */
  finish() {
    const g = this.g;
    g.zuwachs?.('Automaten-TV', this.run.zuschauer);
    this.run = null;
    this.rede.endet();
    g.world.release();
    g.szeneTon?.();
    // was OMI während der Runde sagen wollte, sagt sie jetzt
    g.sayHeld?.();
    // eine Spontan-Wette, die während der Runde ruhte, steht wieder in der Jobliste
    if (g.wetten?.bet) g.ui.wette(g.wetten.row());
  }

  /** Endet der Stream mitten in der Runde: Gezogen und bezahlt ist, was gezogen ist; der Rand wird leer. */
  cutShort() {
    const R = this.run;
    if (!R) return;
    if (R.cur) this.pulled();
    this.run = null;
    this.rede.endet();
  }

  /** Steht der Wagen neben einem Automaten, sagt es der Rand oben (alle KG.remind Sekunden wieder). */
  offerHint() {
    const g = this.g;
    const o = !!this.offer();
    if (o && (!this.hint || g.t - this.hintT >= KG.remind)) {
      this.hintT = g.t;
      g.ui.toast(g.touchUI ? KG_TEXT.hierTouch : fillTemplate(KG_TEXT.hier, { taste: hinweisTaste('kaugummi', g.device) }), 'info', 'kaugummi', null, FRIST.jetzt);
    } else if (!o && this.hint) g.ui.dropKey('kaugummi');
    this.hint = o;
  }

  /** Die Zeile in der Jobliste: Wette, Stand der Ziehungen, Kanalpunkte bzw. Einsatz; im Geschicklichkeitsspiel die Frist. */
  row() {
    const R = this.run;
    if (!R || R.phase === 'fertig' || R.phase === 'ein') return null;
    const w = R.w;
    const what = R.accepted ? `${fmtEuro(R.stake)} von ${R.name}` : `Kanalpunkte: ${R.jaPct} % Ja`;
    const left = w.mash && R.first !== null ? Math.max(0, Math.ceil(w.secs - (this.g.t - R.first))) : null;
    const done = w.mash ? R.z.n - R.z.scam : R.z.n;
    return { text: `🍬 ${w.kurz || w.frage} (${what})`, progress: Math.min(1, done / w.n), left };
  }

  /** Für den Abspann: was die Automaten in diesem Stream gebracht und gekostet haben. */
  report() {
    return { ...this.stats };
  }

  say(text, name = null) {
    this.g.chat(text, name || viewerNameAt(this.n++));
  }

  /** Der nächste Satz aus list, für den passt gilt: Jeder kommt einmal dran, bevor sich einer wiederholt. */
  pick(list, passt) {
    if (!this.stapel.has(list)) this.stapel.set(list, stapel(wuerfel(this.chatRnd), list));
    return this.stapel.get(list)(passt);
  }
}

/** Die Ziehung gerade (für die Szene): Anteil 0 … 1 der laufenden, oder null. */
export function ziehungJetzt(run, t) {
  const c = run && run.cur;
  return c ? { ...c, k: Math.min(1, Math.max(0, (t - c.t0) / c.dur)) } : null;
}
