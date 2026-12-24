// Die Kaugummiautomaten-Sidequest (der Besitzer am 29.11.2026: „Kaugummiautomaten wären eine gute Sidequest“, zum
// Vorschlag „Das klingt gut“). Wo die Automaten stehen, sagt der Plan der Welt (world/xxl/kaugummi.js); hier läuft, was
// an einem geschieht:
//
// 1. Neben einem Automaten anhalten: Der Rand oben bietet ihn an (Taste K, auf dem Handy ein Knopf, am Gamepad der Knopf
//    für BrunnenTV, wo kein Brunnen ist). Wie am echten Automaten kostet jede Ziehung 10 oder 20 Cent aus der Kasse des
//    Streams; im Minus bleibt der Automat zu (Regel des Besitzers vom 25.11.: im Minus kein Geld ausgeben).
// 2. Mini Adam steigt aus (auf den Karton aus Alsfeld, sonst käme er nicht an den Griff), und jemand im Chat hält gegen ihn
//    eine der sechs Kaugummi-Wetten, die am 24.03.2022 in Dillich liefen (kaugummiwetten.js). Die Tafel am Rand sagt, was
//    zu tun ist, und macht es vor; das Sprachstudio liest es dazu vor (automatenrede.js, der Eigentümer am 23.12.2026).
//    Gewinnt Mini Adam, zahlt der Wettende seinen Einsatz als Spende, sonst lacht der Chat: Eigenes Geld steht nie auf dem
//    Spiel, die Wette gilt darum immer. Mit Kanalpunkten wetten die Zuschauer mit, wie im echten Stream.
// 3. Dann wird gezogen, und der Spieler entscheidet: Im Automaten dreht sich eine Scheibe (drehscheibe.js), bei jedem Druck
//    fällt heraus, was gerade über dem Loch liegt. Jede Wette verlangt etwas anderes, und eine Uhr läuft mit. Drückt
//    niemand, zieht Mini Adam selbst, blind und gemächlich: So geht die Runde immer zu Ende.
//    (Der Eigentümer, 24.12.2026: „Die Minigames bei AutomatenTV (Kaugummis) sind generell eine sehr gute Idees. Sie sollten
//    aber noch überarbeitet und besser erklärt werden.“ Bis dahin würfelte der Automat fünf der sechs Wetten aus, die Taste
//    machte ihn nur schneller, und die Hupe hieß „Ja“.)
//    Ab und zu verschwindet die Münze, ohne dass etwas kommt – ein Scambetrug (Wiki: „liegt vor, wenn trotz eingeworfener
//    Münze kein Automateninhalt gezogen werden kann“). In Alsfeld kommt aus der rechten Säule nie etwas.
// 4. Steht der Ausgang der Wette fest, endet die Runde: Abrechnung am Rand, alles Gezogene ins Kaugummi-Heft des Albums
//    (über alle Streams, save.kaugummi), Mini Adam steigt wieder ein.
// 5. Der Chat ist dabei so begeistert wie bei BrunnenTV (der Eigentümer, 24.12.2026: „Bei Kaugummi-Automaten-TV oder beim
//    Mitleidskauf muss die Stimmung des Chats genauso hoch wie bei Brunnen TV“): Er ruft die Sendung aus, fiebert mit
//    (MITFIEBERN) und feiert den Ausgang mit „Schöner Automat!“ und Jubel. Stimmung, Zufriedenheit und Zuschauer steigen
//    genauso (economy.js HOEHEPUNKT, Game.hoehepunkt; Prüfstand: tools/chatstimmung-test.mjs).
//
// Eigener Zufall (je Stream neu gesät): Wer nie an einem Automaten hält, hat denselben Stream wie ohne ihn. Was der Chat
// schreibt und was die Tafel vormacht, zieht aus eigenen Folgen: Neue Zeilen ändern an den Wetten nichts.
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-test.mjs); die Szene dazu baut scenes/kaugummi.js.
import { viewerNameAt, fillTemplate, canBuy, shopLocked, WETTEN_LINES } from '../data.js';
import { fmtEuro, kontoStand } from '../util.js';
import { folge, stapel, verteilt, wuerfel } from '../zufall.js';
import { places } from '../map/graph.js';
import { FRIST } from './frist.js';
import { heftOf, cleanHeft } from './kaugummiheft.js';
import { AutomatenRede, bilanz } from './automatenrede.js';
import { Drehscheibe } from './drehscheibe.js';
import { KG_WETTEN, KG_KAPUTT, KG_FOLGE } from './kaugummiwetten.js';
import { hinweisTaste } from '../ui/controls.js';
import { automatOf, nebenAutomat, KAMMER, FARBE, automatenOrte, AUTOMAT } from '../world/xxl/kaugummi.js';

/**
 * Takt der Runde (Sekunden): aus – Mini Adam steigt aus (Abblenden, Schnitt, Aufblenden) · angebot – so lange steht die
 * Erklärung auf der Tafel, bekannt – … wenn man die Wette schon einmal gespielt hat; ein Druck startet sofort · los – so
 * lange nach dem Start zählt noch kein Druck (der Finger ist noch vom Start auf der Taste) · selbst – hat bis dahin niemand
 * gedrückt und drückt so lange weiter niemand, zieht Mini Adam selbst, alle takt Sekunden einmal · geduld – so lange wartet
 * er auf die erste Ziehung, wenn erst mit ihr die Uhr beginnt · nach – der Ausgang steht auf der Tafel · ein – Mini Adam
 * steigt ein (Abblenden, Schnitt zurück) · remind – steht der Wagen länger daneben, kommt der Hinweis am Rand so oft wieder ·
 * doppelt – so oft kommen beim ersten Mal zwei auf einmal, wie in Dillich · anzeige – so lange braucht ein gemaltes Bild
 * bis auf den Schirm, altesBild – älter wird es auch auf einem langsamen Gerät nicht gerechnet (sonst zählte nach einem
 * Hänger, was längst vorbei ist).
 * Hört man die Stimmen, wartet die Runde auf zwei Sätze (automatenrede.js), aber nie länger als …Max: die Erklärung, bis
 * sie vorgelesen und gelesen Sekunden her ist, und den Ausgang, bis man hört, wie es ausging.
 */
export const KG = {
  aus: 1.3, angebot: 4.2, bekannt: 2.8, gelesen: 0.4, angebotMax: 14, los: 0.6, selbst: 3.6, takt: 0.95, geduld: 8, nach: 2.6, nachMax: 7, ein: 1.1, remind: 8, doppelt: 0.03,
  anzeige: 0.015, altesBild: 0.15,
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

/** Was die Tafel gleich nach dem Druck ruft (drehscheibe.js urteil); ein leeres Fach heißt immer Scambetrug. */
export const KG_RUF = { genau: 'Genau richtig!', treffer: 'Treffer!', frueh: 'Zu früh!', spaet: 'Zu spät!', daneben: 'Daneben!', leer: 'Scambetrug!' };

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
  // ({gegen}: die Antwort, auf die der Wettende setzt)
  angebot: ['Wette! {frage} Ich sage {gegen} und setze {betrag} 🎲', '{betrag} auf {gegen}: {frage} 😏', 'Kanalpunkte reichen mir nicht. {frage} {betrag} auf {gegen} 🤝'],
  scam: [
    'SCAMBETRUG! 😂', 'Münze weg, nichts da: Scambetrug!', 'Scambetrug liegt vor! 🚨', 'Klassischer Scambetrug 😂',
    '„… wir haben einen Scambetrug aufgedeckt.“ 🕵️😂', // QtIUi7hYbXo 8:52
    '„Dieses Format geht ja auch ein bisschen darum, dass wir solche Sachen aufdecken.“ 🕵️', // AeJpgWJwzJk 8:49
  ],
  scamDefekt: ['Die rechte Säule, wie 2022 in Alsfeld 😂', 'Wir haben es doch gesagt: rechts ist kaputt'],
  doppelt: ['Zwei auf einmal! Wie gleich zu Beginn in Dillich 😮', 'Zwei für den Preis von einem 🍬'],
  ja: ['Kanalpunkte auf Ja ausgezahlt 🎉', 'Ja! Wer hätte das gedacht 😮'],
  nein: ['Nein, wie alle sechs Wetten in Dillich 😄', 'Kanalpunkte auf Nein ausgezahlt 😎', '„Nicht verzagen, nochmal wagen.“ 🍀'], // c5ParSIlrFY 2:33
  passant: '🍬 Ein Passant fragt nach der Kameratechnik und bekommt Kaugummis.',
  reutlingen: ['Und wenn jemand fragt: Wir kommen aus Reutlingen 😄'],
};

/**
 * Die Kammern, die das Heft zählt: aus denen eine Wette zieht. (Bis 24.12.2026 stand dort auch das Kleinspielzeug. Um das ging
 * in Dillich keine Wette, die vier Sorten fehlten darum für immer.)
 */
export const HEFT_KAMMERN = Object.entries(KAMMER).filter(([k]) => KG_WETTEN.some((w) => w.kammer === k));

/** Zahlen des Hefts: Automaten der Karte, davon benutzt, Sorten und Farben gesammelt. */
export function heftCounts(h) {
  const orte = automatenOrte();
  const keys = new Set(orte.map((p) => p.key));
  const used = Object.keys(h.o).filter((k) => keys.has(k)).length;
  const sorten = HEFT_KAMMERN.flatMap(([k, K]) => Object.keys(K.farben).map((f) => h.f[k + ':' + f] || 0));
  return { automaten: orte.length, benutzt: used, sorten: sorten.filter((n) => n > 0).length, alle: sorten.length, z: h.z, s: h.s, r: h.r, w: h.w, d: h.d };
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

export { heftOf, cleanHeft, KG_WETTEN };

/** Eine Ziehung c im Stand z der Runde zählen (und nachher an einer Kopie): Zahl, Scambetrug, Farben. */
function zaehle(z, c) {
  z.n++;
  if (c.scam) z.scam++;
  else z.farben[c.f] = (z.farben[c.f] || 0) + (c.doppelt ? 2 : 1);
}

/** Steht die Antwort auf die Wette w beim Stand z fest ('ja' | 'nein'), oder ist sie noch offen (null)? */
export function antwort(w, z) {
  if (w.ja(z)) return 'ja';
  return (w.nein && w.nein(z)) || z.n >= w.n ? 'nein' : null;
}

/** Unter welchem Schlüssel das Heft die Wette w zählt: ihre Nummer, die an der kaputten Säule in Alsfeld für sich. */
const imHeft = (w) => (w.kaputt ? 'alsfeld' : w.nr);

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
    this.vorRnd = folge((seed ^ 0x51d3) >>> 0); // die Scheibe, mit der die Tafel vormacht, wie es geht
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
    // die zuletzt gespielte Wette: nie zweimal dieselbe hintereinander
    this.last = null;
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

  /**
   * Die Wetten, die an diesem Automaten gehen (ihre Kammer hat er). In Alsfeld geht es zuerst um die kaputte rechte Säule;
   * die übrigen Wetten um ihre Kammer entfallen dort, aus ihr kommt ja nie etwas.
   */
  wettenFor(a) {
    const kaputt = a.defekt >= 0 ? a.kammern[a.defekt] : null;
    if (kaputt === KG_KAPUTT.kammer && this.last !== KG_KAPUTT) return [KG_KAPUTT];
    const alle = KG_WETTEN.filter((w) => a.kammern.includes(w.kammer) && w.kammer !== kaputt);
    const andere = alle.filter((w) => w !== this.last);
    return andere.length ? andere : alle;
  }

  /**
   * Welche Wette aus list als Nächstes dran ist: erst jede einmal, die leichteste zuerst (KG_FOLGE), danach gewürfelt, und
   * dabei öfter eine, die noch nicht geschafft ist.
   */
  naechsteWette(list) {
    const h = heftOf(this.g.save || {});
    const neu = KG_FOLGE.map((nr) => list.find((w) => w.nr === nr)).find((w) => w && !h.v[imHeft(w)]);
    if (neu) return neu;
    const offen = list.filter((w) => !h.g[imHeft(w)]);
    const aus = offen.length && this.rnd() < 2 / 3 ? offen : list;
    return aus[Math.floor(this.rnd() * aus.length)];
  }

  /**
   * Taste K (Knopf, Gamepad): neben einem Automaten beginnt die Runde, steht die Erklärung da, geht es los, und beim Ziehen
   * fällt heraus, was über dem Loch liegt. Vor dem Automaten tut K nichts: Anhalten muss der Spieler selbst (TIPP). Gibt
   * true zurück, wenn K etwas tat.
   */
  press() {
    const R = this.run;
    if (R) {
      if (R.phase === 'angebot') this.phase('ziehen', true);
      else if (R.phase === 'ziehen') this.zieh(true);
      return true;
    }
    const o = this.offer();
    return o ? this.start(o) : false;
  }

  /** Die Hupe in der Runde: Mini Adam steht draußen, sie ist darum dieselbe Taste wie K. true: Sie ist verbraucht. */
  horn() {
    return !!this.run && this.press();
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
    const w = list.length ? this.naechsteWette(list) : null;
    // der Hinweis „🍬 Kaugummiautomat: Taste K“ ist hier erledigt (beide Zweige nehmen ihn weg): offerHint darf im
    // nächsten Bild nicht noch einmal alles mit dem Schlüssel 'kaugummi' wegnehmen. (Code-Audit 11 R50-K3, 20.12.2026:
    // So verschwand „🍬 Kein Kleingeld“ im Bild nach K, der Spieler sah den Hinweis nur gehen.)
    this.hint = false;
    if (!w) {
      this.done.add(sec);
      g.ui.dropKey('kaugummi');
      g.ui.toast(shopLocked(konto) ? KG_TEXT.zu : KG_TEXT.kleingeld, 'bad', 'kaugummi');
      return true;
    }
    this.last = w;
    this.done.add(sec);
    g.ui.dropKey('kaugummi');
    g.world.hold(sec);
    const p = places[a.place];
    // die Spalte: vor der Kammer der Wette (die erste von links, die sie hat; in Alsfeld die kaputte)
    const col = w.kaputt ? a.defekt : Math.max(0, a.kammern.indexOf(w.kammer));
    this.run = {
      a, sec, w, col, p, t0: g.t, phase: 'aus', phaseT: g.t, name: viewerNameAt(this.n++),
      // der Einsatz des Wettenden, und wie viele Prozent im Chat an Mini Adam glauben (Kanalpunkte)
      stake: w.einsatz, glaubt: Math.round(w.glaubt + (this.rnd() - 0.5) * 16),
      // hat man sie schon einmal gespielt (dann steht die Erklärung kürzer da)?
      bekannt: heftOf(g.save || {}).v[imHeft(w)] > 0,
      z: { n: 0, scam: 0, farben: {}, t: 0 }, items: [], ergebnis: null, geschafft: false, bilanz: '', kosten: 0, pulls: 0,
      // die Scheibe (drehscheibe.js), was gerade fällt, der letzte Druck, der Zuruf auf der Tafel, ab wann die Uhr läuft, so
      // viel Zeit hat diese Ziehung, dann (selbst) zieht Mini Adam, und ob ein Spieler mitmacht
      S: null, faellt: [], letzte: null, druckT: -Infinity, ruf: null, uhrT: null, zeit: 0, selbst: Infinity, spielt: false, fest: false,
      gezeigt: null, // von wann das zuletzt gezeigte Bild der Tafel ist (tafel)
      chatT: g.t + MITFIEBERN.ab, zuschauer: 0,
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
    // (die Tafel sagt, wie die Wette steht; eine Spontan-Wette in der Jobliste ruht so lange)
    g.ui.wette(null);
    return R;
  }

  /** Die Runde kommt in die Phase p. spieler: Jemand hat gedrückt, er ist also da. */
  phase(p, spieler = false) {
    const R = this.run;
    const g = this.g;
    const { w } = R;
    R.phase = p;
    R.phaseT = g.t;
    if (p === 'angebot') {
      // die Tafel macht es vor: dieselbe Scheibe, und die Taste drückt im richtigen Moment (vormachen)
      // Am klebrigen Rad kostet das Nachrutschen Zeit. Nur in der Vorführung kommt das erste Ziel
      // zwei Fächer früher, damit auch ohne Ton zwei richtige Drücke vor dem Start zu sehen sind.
      R.S = new Drehscheibe(w.rad, this.vorRnd, g.t, w.rad.rutsch ? 1 : undefined);
      R.vorT = null;
      this.say(fillTemplate(this.pick(KG_TEXT.angebot), { frage: w.frage, gegen: w.seite === 'ja' ? 'Nein' : 'Ja', betrag: fmtEuro(R.stake) }), R.name);
    } else if (p === 'ziehen') {
      const los = g.t + KG.los;
      R.S = new Drehscheibe(w.rad, this.rnd, g.t);
      R.S.frei = Math.max(R.S.frei, los);
      Object.assign(R, { faellt: [], letzte: null, ruf: null, druckT: -Infinity, spielt: spieler });
      // (die Uhr läuft ab dem Start, bei der fünften ab der ersten Ziehung)
      if (w.secs && !w.abDruck) R.uhrT = los;
      this.frist(KG.selbst);
      this.rede.zieht();
    }
  }

  // --- vormachen und ziehen -----------------------------------------------------------------------------------------

  /** So geht’s (nur auf der Tafel): Die Scheibe dreht sich, und jemand drückt immer im richtigen Moment. */
  vormachen() {
    const R = this.run;
    const { S } = R;
    const { t } = this.g;
    S.tick(t);
    R.faellt = R.faellt.filter((c) => t < c.t0 + c.dur);
    if (R.vorT !== null && t >= R.vorT) {
      const c = S.druck(R.vorT) || S.druck(t);
      R.vorT = null;
      if (c) {
        R.druckT = t;
        R.faellt.push({ ...c, fach: c.i, t0: t, dur: c.fall, scam: c.f === null });
        S.durchgang(t + c.fall);
      }
    }
    // (an der kaputten Säule ist kein Fach das richtige: Da drückt sie irgendwann)
    if (R.vorT === null) R.vorT = S.naechstes(t + 0.3) ?? (R.w.kaputt ? Math.max(t, S.frei) + 1 : null);
  }

  /**
   * Bis wann die nächste Ziehung Zeit hat, ab dem Moment, in dem man wieder drücken kann: ohne Uhr die Frist der Wette, mit
   * Uhr so lange, wie sie läuft (vor der ersten Ziehung der fünften KG.geduld). Lässt sie jemand verstreichen, zieht Mini
   * Adam – und danach allein weiter, in seinem Takt, bis wieder jemand drückt. sonst: so lange wartet er, wenn niemand
   * mitspielt.
   */
  frist(sonst = KG.takt) {
    const R = this.run;
    const { w } = R;
    const ab = Math.max(this.g.t, R.S.frei);
    R.zeit = R.spielt ? (w.frist ?? (R.uhrT === null ? KG.geduld : Infinity)) : sonst;
    R.selbst = ab + R.zeit;
  }

  /** Der Stand der Runde, wenn alles gelandet ist, was gerade fällt. */
  nachher() {
    const R = this.run;
    const z = { ...R.z, farben: { ...R.z.farben } };
    for (const c of R.faellt) zaehle(z, c);
    return z;
  }

  /**
   * Eine Ziehung: Münze rein (aus der Kasse), und heraus fällt, was über dem Loch liegt. spieler: Jemand hat gedrückt; sonst
   * zieht Mini Adam selbst.
   */
  zieh(spieler) {
    const R = this.run;
    const g = this.g;
    const { w, S } = R;
    const { t } = g;
    // (steht der Ausgang mit dem fest, was gerade fällt, oder ist die Uhr abgelaufen, zählt kein Druck mehr)
    if (R.fest || (R.uhrT !== null && t - R.uhrT > w.secs)) return;
    if (spieler) R.druckT = t;
    // (gedrückt hat man auf das Bild, das zuletzt zu sehen war)
    const c = spieler ? S.druck(t, R.gezeigt === null ? undefined : Math.max(t - KG.altesBild, R.gezeigt - KG.anzeige)) : S.druck(t, t, 0);
    if (!c) return;
    const K = KAMMER[w.kammer];
    if (R.uhrT === null && w.secs) R.uhrT = t;
    // bezahlt: still in die Kasse (was die Runde gekostet hat, steht am Ende auf der Tafel)
    g.money -= K.preis;
    g.breakdown.Kaugummiautomat = Math.round(((g.breakdown.Kaugummiautomat || 0) - K.preis) * 100) / 100;
    R.kosten = Math.round((R.kosten + K.preis) * 100) / 100;
    R.pulls++;
    this.stats.ziehungen++;
    this.stats.ausgaben = Math.round((this.stats.ausgaben + K.preis) * 100) / 100;
    const scam = c.f === null;
    // gleich die erste kann zwei auf einmal bringen (wie in Dillich: zwei Kaugummis für 10 Cent)
    const doppelt = !scam && R.pulls === 1 && this.rnd() < KG.doppelt;
    R.letzte = { i: R.pulls, fach: c.i, t0: t, dur: c.fall, f: c.f, gut: c.gut, urteil: c.urteil, scam, doppelt, kammer: w.kammer, kaputt: !!w.kaputt };
    R.faellt.push(R.letzte);
    // der Zuruf kommt mit dem Druck: So lernt man, ob es zu früh oder zu spät war (wo jedes volle Fach recht ist, zählt die
    // Tafel nur mit)
    if (scam || w.rad.ziel) R.ruf = { text: KG_RUF[scam ? 'leer' : c.urteil], gut: scam ? !!w.kaputt : c.gut, t };
    const z = this.nachher();
    // (so weit ist die Wette mit dieser Ziehung, 0 … 1: Jeder Treffer klingt höher als der davor, scenes/kaugummi-ton.js)
    R.letzte.q = Math.min(1, w.hat(z) / w.soll);
    R.fest = antwort(w, z) !== null;
    if (!R.fest) this.rede.gedrueckt(R.letzte, spieler);
    R.spielt = spieler;
    this.frist();
  }

  /** Je Bild beim Ziehen: Was fällt, landet, die Uhr läuft, und drückt niemand, zieht Mini Adam. */
  tickZiehen() {
    const R = this.run;
    const { w, z, S } = R;
    const { t } = this.g;
    S.tick(t);
    while (R.faellt.length && t >= R.faellt[0].t0 + R.faellt[0].dur) {
      this.gelandet(R.faellt.shift());
      if (R.phase !== 'ziehen') return;
    }
    if (R.uhrT !== null) {
      z.t = Math.max(0, t - R.uhrT);
      if (!R.faellt.length && antwort(w, z)) return void this.result(antwort(w, z));
    }
    if (t < R.selbst || !S.bereit(t)) return;
    // (im Takt der fünften Wette greift er nicht ins Leere: Er ist nur zu gemächlich)
    if (w.rad.fluss && !w.rad.ziel && !w.rad.deckel && !S.gut(Math.round(S.lage(t)))) return;
    this.zieh(false);
  }

  /** Eine Ziehung liegt in der Klappe: Sie zählt (Wette, Heft, Chat). */
  gelandet(c) {
    const R = this.run;
    const g = this.g;
    const { z, w, S } = R;
    zaehle(z, c);
    const h = heftOf(g.save || {});
    h.z++;
    const key = places[R.a.place].key;
    h.o[key] = (h.o[key] || 0) + 1;
    if (c.scam) {
      h.s++;
      this.stats.scam++;
      g.eco.cheer('scambetrug');
      this.say(this.pick(c.kaputt && z.scam === 1 ? KG_TEXT.scamDefekt : KG_TEXT.scam));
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
    this.rede.gezogen(c);
    const r = antwort(w, z);
    if (r) return this.result(r);
    S.setzeStand(w.stand(z), g.t);
    // (mit Deckeln: Nach fünf Ziehungen gehen sie auf, und andere Fächer sind leer)
    if (!R.faellt.length && S.durchgang(g.t)) this.frist();
  }

  /**
   * Was cutShort noch an Geld bucht (Euro; Game.interim): den Einsatz des Wettenden, wenn das, was gerade fällt, die Wette
   * gewinnt – sonst 0. (Code-Audit 11 R57-A2, 20.12.2026: „Neustart“ und der Zwischenstand buchten ohne ihn, „Stream
   * beenden“ im selben Moment mit – 10 € Unterschied, Simulator Keim 9 in Alsfeld.)
   */
  offenGeld() {
    const R = this.run;
    if (!R || R.phase !== 'ziehen' || !R.faellt.length) return 0;
    return antwort(R.w, this.nachher()) === R.w.seite ? R.stake : 0;
  }

  /** Ausgang der Runde ('ja' | 'nein', die Antwort auf die Wette): Tafel, Geld, Chat, Heft. */
  result(r) {
    const R = this.run;
    const g = this.g;
    const { w } = R;
    R.ergebnis = r;
    R.geschafft = r === w.seite;
    R.phase = 'fertig';
    R.phaseT = g.t;
    const zuletzt = R.items.at(-1);
    R.bilanz = bilanz(w, R.z, zuletzt ? dingName(zuletzt.kammer, zuletzt.f) : '', R.letzte?.urteil);
    this.rede.ausgang(R.bilanz);
    const h = heftOf(g.save || {});
    h.r++;
    const nr = imHeft(w);
    h.v[nr] = (h.v[nr] || 0) + 1;
    if (R.kosten > 0) g.ui.money(-R.kosten, 'Kaugummiautomat');
    g.audio?.coin?.();
    // der Höhepunkt der Runde: Der Chat ist so begeistert wie beim Ruf „Schöner Brunnen!“ (Game.brunnenCall)
    R.zuschauer = g.viewers;
    g.eco.cheer('kaugummi');
    g.hoehepunkt?.();
    if (R.geschafft) {
      h.w++;
      h.g[nr] = (h.g[nr] || 0) + 1;
      this.stats.gewonnen++;
      this.say(this.pick(WETTEN_LINES.verloren), R.name);
      g.eco.cheer('wetteGewonnen');
      g.laterGeld(1.2, R.stake, () => g.donate(R.name, R.stake, '', { label: 'Wetten', line: fillTemplate(this.pick(WETTEN_LINES.zahlt), { name: R.name, betrag: fmtEuro(R.stake), text: w.kurz }) }));
    } else this.say(this.pick(WETTEN_LINES.gewonnen), R.name);
    g.later(1.6, () => this.say(this.pick(r === 'ja' ? KG_TEXT.ja : KG_TEXT.nein)));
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
    else if (R.phase === 'angebot') {
      if (t >= (R.bekannt ? KG.bekannt : KG.angebot) && (this.rede.angebotDurch(KG.gelesen) || t >= KG.angebotMax)) this.phase('ziehen');
      else this.vormachen();
    } else if (R.phase === 'ziehen') this.tickZiehen();
    else if (R.phase === 'fertig' && t >= KG.nach && (this.rede.ausgangGesagt() || t >= KG.nachMax)) {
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

  /** Endet der Stream mitten in der Runde: Gezogen und bezahlt ist, was gezogen ist. */
  cutShort() {
    const R = this.run;
    if (!R) return;
    if (R.phase === 'ziehen') while (R.phase === 'ziehen' && R.faellt.length) this.gelandet(R.faellt.shift());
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

  /**
   * Was die Tafel in diesem Bild zeigt (ui/automatentafel.js), oder null, wenn Mini Adam noch im Wagen sitzt:
   * phase · w die Wette · regel, kniff mit der Taste des Geräts · S die Scheibe, t die Spielzeit · hat von soll ·
   * uhr – so viel ist übrig (0 … 1, null: läuft nicht), sek – … in Sekunden · los – so weit ist die Zeit bis zum Start um
   * (0 … 1) · faellt, letzte, ruf, druckT (siehe run) · name, stake, glaubt die Wette des Chats · geschafft, kosten, alle –
   * die Nummern der Wetten, die man schon einmal geschafft hat.
   */
  tafel() {
    const R = this.run;
    if (!R || R.phase === 'aus' || R.phase === 'ein') return null;
    const g = this.g;
    const { w, z } = R;
    const { t } = g;
    R.gezeigt = t;
    const druck = g.touchUI ? 'Tippe' : `Drück ${hinweisTaste('kaugummi', g.device, true)}`;
    const zieht = R.phase === 'ziehen';
    let [uhr, sek] = [null, null];
    if (zieht && w.secs) {
      sek = R.uhrT === null ? w.secs : Math.max(0, w.secs - Math.max(0, t - R.uhrT));
      uhr = sek / w.secs;
    } else if (zieht && R.zeit > KG.takt) uhr = Math.min(1, Math.max(0, (R.selbst - t) / R.zeit));
    const H = heftOf(g.save || {});
    return {
      phase: R.phase, phaseT: R.phaseT, w, t, taste: g.touchUI ? null : hinweisTaste('kaugummi', g.device, true),
      regel: fillTemplate(w.regel, { druck }), kniff: fillTemplate(w.kniff, { druck }),
      S: R.S, hat: Math.min(w.soll, w.hat(z)), n: z.n, uhr, sek, los: R.phase === 'angebot' ? this.bisLos() : null,
      faellt: R.faellt, letzte: R.letzte, ruf: R.ruf, druckT: R.druckT, spielt: R.spielt,
      name: R.name, stake: R.stake, glaubt: R.glaubt, geschafft: R.geschafft, bilanz: R.bilanz, kosten: R.kosten,
      alle: KG_WETTEN.filter((x) => H.g[imHeft(x)]).map((x) => x.nr),
    };
  }

  /** Wie weit die Zeit bis zum Start von selbst um ist (0 … 1): die Erklärung, bis sie gelesen oder vorgelesen ist. */
  bisLos() {
    const R = this.run;
    const t = this.g.t - R.phaseT;
    const min = R.bekannt ? KG.bekannt : KG.angebot;
    // (dauert ein Satz länger als geschätzt, bleibt der Balken stehen, er läuft nie zurück)
    return (R.los = Math.max(R.los || 0, Math.min(1, t / Math.max(min, t + this.rede.angebotNoch()))));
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
