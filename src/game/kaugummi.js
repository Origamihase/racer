// Automaten-TV. Der Spieler und der Chat tippen vor der ersten Münze auf Ja oder Nein.
// Die Wette bestimmt nur die Frage. Der Vorrat wird unabhängig davon gemischt, bevor
// sie auf der Tafel steht. Wer nicht tippt, schaut zu. Die Aktionstaste beschleunigt
// die Ziehung. Eigenes Geld kostet nur die Münze, eine gewonnene Wette ist eine Spende.
// In Alsfeld bleibt die rechte Kammer defekt (Wiki 12.02.2022).
//
// Die Belege für die drei Originalfragen aus Dillich, 24.03.2022, stehen in
// kaugummiwetten.js, die für die Ansagen in automatenrede.js.
// Alsfeld, Karton, der Siebenfache und Automaten-TV bleiben die Originalschauplätze
// und Reaktionen. Hintergründe und Links in INSIDER.md und world/xxl/kaugummi.js.
//
// Eigener Zufall (je Stream neu gesät): Wer nie an einem Automaten hält, hat denselben Stream wie ohne ihn. Was der Chat
// schreibt und was aus dem Automaten kommt, zieht aus eigenen Folgen: Neue Zeilen ändern an den Wetten nichts.
// Reine Logik ohne Grafik (läuft unter Node, tools/kaugummi-test.mjs); die Szene dazu baut scenes/kaugummi.js.
import { viewerNameAt, fillTemplate, canBuy, shopLocked, WETTEN_LINES, VOICES } from '../data.js';
import { estimateSpeech, SATZ_PAUSE, aussprache } from '../speech.js';
import { fmtEuro, kontoStand } from '../util.js';
import { folge, stapel, verteilt, wuerfel } from '../zufall.js';
import { places } from '../map/graph.js';
import { FRIST } from './frist.js';
import { heftOf, cleanHeft } from './kaugummiheft.js';
import { AutomatenRede, bilanz } from './automatenrede.js';
import { KG_WETTEN, KG_KAPUTT, FARBWETTEN, antwort, chatAnteil } from './kaugummiwetten.js';
import { ziehfolge } from './kaugummivorrat.js';
import { hinweisTaste } from '../ui/controls.js';
import { automatOf, nebenAutomat, KAMMER, FARBE, automatenOrte, AUTOMAT } from '../world/xxl/kaugummi.js';

// Sekunden. Ab dem Ende der Frage bleiben acht Sekunden zum Tippen, auf stummen Geräten
// ab Anzeige der Tafel. Auch eine Stimme ohne Endmeldung darf die Fahrt nicht festhalten:
// angebotMax nach der Tafel wird spätestens gezogen, die acht Sekunden laufen davor.
export const KG = {
  aus: 1.3, angebot: 8, angebotMax: 22, nach: 3.8, nachMax: 7, ein: 1.1, remind: 8,
  los: 0.3, takt: 1.15, maximal: 9.0, fall: 0.36,
};

/**
 * So fiebert der Chat in der Runde mit (Sekunden): ab – nach dem Auftakt die erste Zeile, alle – so oft kommt eine bis zum
 * Ausgang, weiter – so oft eine aus KG_TEXT.weiter, wenn um mehr als eine Ziehung gewettet wird.
 * Vor der ersten Ziehung bleiben nach vier Auftaktzeilen sieben weitere für bis zu 18,8 s
 * (KG.aus + KG.angebotMax − ab). Mit mindestens 2,8 s Abstand reichen sie auch ohne Antwort.
 */
export const MITFIEBERN = { ab: 4.5, angebot: [2.8, 3.4], alle: [2, 3.4], weiter: 0.35 };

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
export const TIPP = { at: 150, mindestens: 25 };

/** Hinweise vor und am Automaten, dazu die Reaktionen im Chat. */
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
    'Kleiner Tipp: Gleich rechts kommt ein Kaugummiautomat 📸',
    'Rechts! Ein Kaugummiautomat! Anhalten, Mini Adam 🍬',
  ],
  tippEcht: {
    gifhorn: 'Gleich kommt der Kaugummiautomat bei der Großfamilie, wie am 06.02.2022 in Gifhorn! 🍬',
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
    gifhorn: ['Gifhorn, Großfamilie, Kaugummiautomat: genau wie am 06.02.2022 😄', 'So endete der Tesla-Stream nach Gifhorn auch 🍬'],
    alsfeld: ['Vorsicht, die rechte Säule ist kaputt! Wie 2022 😅', 'Der Automat aus Alsfeld! Rechts kommt nichts raus'],
    dillich: ['DER Siebenfach-Automat! 🤩', 'Sieben Kammern, wie in Dillich 😍'],
  },
  // Es wird gezogen: So fiebert der Chat mit …
  zieht: [
    '„Er dreht sich, er dreht sich!“ 🤞🍬', // qiWidVrKN8c 5:55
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
  angebot: ['Ich sage {gegen} und setze {betrag} 🎲', '{betrag} auf {gegen} 😏', 'Ich halte dagegen. {betrag} auf {gegen} 🤝'],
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
  reutlingen: ['Und wenn jemand fragt, woher wir sind: aus Reutlingen. Hat Adam in Dillich auch behauptet 😄'],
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

export { antwort };

/** Beide Kugeln einer Doppelziehung zählen, auch bei verschiedenen Farben. */
function zaehle(z, c) {
  z.n++;
  if (c.scam) z.scam++;
  for (const f of c.farben) z.farben[f] = (z.farben[f] || 0) + 1;
}

// Beim Einwurf ist die Ziehung bezahlt. F5 und Neustart nehmen diesen Stand, ohne dass
// die Kugeln noch in der Schale landen. Nur das Heft und offenGeld rechnen so weit voraus.
function antwortNachFall(R) {
  const z = { ...R.z, farben: { ...R.z.farben } };
  zaehle(z, R.faellt);
  return antwort(R.w, z);
}

function insHeft(h, R) {
  const c = R.faellt;
  h.z++;
  const key = places[R.a.place].key;
  h.o[key] = (h.o[key] || 0) + 1;
  if (c.scam) h.s++;
  if (c.doppelt) h.d++;
  for (const f of c.farben) {
    const fk = c.kammer + ':' + f;
    h.f[fk] = (h.f[fk] || 0) + 1;
  }
  const r = antwortNachFall(R);
  if (!r) return;
  const nr = R.w.nr;
  h.r++;
  h.v[nr] = (h.v[nr] || 0) + 1;
  if (r === R.tipp) {
    h.w++;
    h.g[nr] = (h.g[nr] || 0) + 1;
  }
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
    this.kugelRnd = folge((seed ^ 0x51d3) >>> 0);
    this.stapel = new Map(); // je Vorrat an Zeilen (pick)
    this.run = null;
    this.rede.reset();
    this.done = new WeakSet(); // Ortsdurchfahrten, deren Automat in diesem Stream schon dran war
    this.hint = false;
    this.hintT = -99;
    this.entfernung = null;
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

  /** Alsfeld spielt mit der kaputten Säule. Jeder andere Automat hat die bunte Kammer. */
  wettenFor(a) {
    if (a.defekt >= 0) return [KG_KAPUTT];
    return KG_WETTEN;
  }

  /** Geld entscheidet nur darüber, welche Fragen angeboten werden dürfen. */
  naechsteWette(list) {
    const h = heftOf(this.g.save || {});
    if (!h.r && !this.last && list.includes(FARBWETTEN[0])) return FARBWETTEN[0];
    const andere = list.filter((w) => w !== this.last);
    const pool = andere.length ? andere : list;
    const original = this.rnd() < 0.2;
    const wahl = pool.filter((w) => w.original === original);
    const aus = wahl.length ? wahl : pool;
    return aus[Math.floor(this.rnd() * aus.length)];
  }

  /** Am Automaten anhalten und starten. Nach der Frage nur das Kurbeln beschleunigen. */
  press() {
    const R = this.run;
    if (R) {
      if (R.phase === 'ziehen') this.zieh();
      return true;
    }
    const o = this.offer();
    return o ? this.start(o) : false;
  }

  /** Ausschließlich ein frischer Druck auf eine Antwort zählt. */
  tippe(seite) {
    if (this.run?.phase !== 'angebot' || (seite !== 'ja' && seite !== 'nein')) return false;
    this.los(seite);
    return true;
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
    const o = this.free() ? this.ahead(TIPP.at) : null;
    // Der Hinweis kann noch hinter einer Verwarnung warten. Nur diesen einen zurücknehmen,
    // damit die Taste am Automaten und „Kein Kleingeld“ mit demselben Schlüssel stehen bleiben.
    if (this.entfernung) {
      const { hinweis, sec } = this.entfernung;
      if (!hinweis.gone && (o?.sec !== sec || o.d <= 0)) hinweis.drop();
      if (hinweis.gone) this.entfernung = null;
    }
    if (!o || o.d < TIPP.mindestens || this.tipped.has(o.sec)) return;
    this.tipped.add(o.sec);
    // ohne Kleingeld für die billigste Wette hier kein Tipp (die Runde ginge ohnehin nicht los)
    const billig = Math.min(...this.wettenFor(o.a).map((w) => Kaugummi.kosten(w)));
    const bezahlbar = () => canBuy(kontoStand(g.save?.wallet, g.money), billig);
    if (!bezahlbar()) return;
    const hinweisText = (d) => fillTemplate(g.touchUI ? KG_TEXT.vornTouch : KG_TEXT.vorn, { m: Math.round(d / 10) * 10, k: hinweisTaste('kaugummi', g.device, true) });
    // Nach einer Verwarnung kann der Automat schon viel näher sein. Die Zahl beim
    // Einblenden einmal neu holen, dann bleibt sie zum Lesen stehen.
    const wortlaut = () => {
      const jetzt = this.free() && bezahlbar() ? this.ahead(TIPP.at) : null;
      return jetzt?.sec === o.sec && jetzt.d >= TIPP.mindestens ? hinweisText(jetzt.d) : null;
    };
    // Nach der Mysterybox kann die drei Sekunden alte Zahl schon falsch sein, der Tipp aber noch passen.
    // Nur mit neu gemessener Entfernung darf er so lange warten wie der Hinweis auf eine Taste.
    const hinweis = g.ui.toast(hinweisText(o.d), 'info', 'kaugummi', null, { ...FRIST.jetzt, sofort: true, wortlaut });
    if (hinweis?.drop) this.entfernung = { hinweis, sec: o.sec };
    const name = viewerNameAt(this.n++);
    const echt = o.a.echt && KG_TEXT.tippEcht[o.a.echt];
    this.say(echt || this.pick(KG_TEXT.tipp), name);
    if (!g.studio?.tipp) return;
    // Nach dem Funkloch bleibt manchmal nur Zeit für den kurzen Satz oder den Chat.
    // Wie bei der Ausfahrt 35 % längere Sprechzeit einplanen, danach noch drei Sekunden zum Reagieren.
    const satz = fillTemplate(this.pick(KG_TEXT.studio), { name });
    const kurz = fillTemplate(KG_TEXT.studio[1], { name });
    // Auch beim zweiten Blick die Viertelsekunde Spielraum lassen. Das Satzende fällt
    // zwischen zwei Spielschritte, und das Tempo kann beim Gasgeben etwas schwanken.
    const passend = (text, meter) => {
      const v = Math.max(0, g.player.speed);
      const reicht = (t) => meter > v * (SATZ_PAUSE + 1.35 * estimateSpeech(aussprache(t), VOICES.sprachstudio.rate) + 3);
      return reicht(text) ? text : reicht(kurz) ? kurz : null;
    };
    const vorab = passend(satz, o.d);
    if (!vorab) return;
    // In der Satzpause kann z. B. das Megafon vorziehen. Direkt vor dem Gong noch einmal
    // nach demselben Automaten sehen. Der Name bleibt derselbe.
    g.studio.tipp(vorab, () => {
      if (!this.free() || !bezahlbar()) return null;
      const jetzt = this.ahead(TIPP.at);
      if (jetzt?.sec !== o.sec || jetzt.d < TIPP.mindestens) return null;
      return passend(vorab, jetzt.d);
    });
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
      folge: ziehfolge(this.kugelRnd), glaubt: chatAnteil(w, this.chatRnd),
      tipp: null, stake: 0, bekannt: heftOf(g.save || {}).r > 0,
      z: { n: 0, scam: 0, farben: {} }, items: [], schale: [], ergebnis: null, geschafft: false, bilanz: '', kosten: 0,
      letzte: null, faellt: null, naechste: Infinity, frist: null,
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
    R.beitraege = this.jubel(KG_TEXT.los, tv ? 3 : 4, 0.8, 3.8, offen);
    this.rede.beginnt(R, tv);
    // (die Tafel sagt, wie die Wette steht; eine Spontan-Wette in der Jobliste ruht so lange)
    g.ui.wette(null);
    return R;
  }

  angebot() {
    const R = this.run;
    R.phase = 'angebot';
    R.phaseT = this.g.t;
    this.say(R.w.frage, R.name);
  }

  los(tipp = null) {
    const R = this.run;
    R.tipp = tipp;
    R.phase = 'ziehen';
    R.phaseT = this.g.t;
    R.naechste = this.g.t + KG.los;
    if (tipp) {
      R.stake = R.w[tipp];
      const gegen = tipp === 'ja' ? 'Nein' : 'Ja';
      this.say(fillTemplate(this.pick(KG_TEXT.angebot), { gegen, betrag: fmtEuro(R.stake) }), R.name);
    }
    this.rede.zieht();
  }

  /** Eine Münze bezahlt genau einen Platz in der Schale, auch bei null oder zwei Kugeln. */
  zieh() {
    const R = this.run, g = this.g;
    if (R.faellt) return;
    const { w, z } = R;
    const preis = KAMMER[w.kammer].preis;
    g.money -= preis;
    g.breakdown.Kaugummiautomat = Math.round(((g.breakdown.Kaugummiautomat || 0) - preis) * 100) / 100;
    R.kosten = Math.round((R.kosten + preis) * 100) / 100;
    this.stats.ziehungen++;
    this.stats.ausgaben = Math.round((this.stats.ausgaben + preis) * 100) / 100;
    const farben = w.kaputt ? [] : R.folge[z.n];
    R.letzte = R.faellt = {
      i: z.n + 1, t0: g.t, dur: KG.fall, kammer: w.kammer, kaputt: w.kaputt,
      farben, f: farben[0] ?? null, doppelt: farben.length === 2, scam: !farben.length,
      q: (w.hat(z) + farben.filter((f) => f === w.farbe).length) / w.soll,
      gut: w.kaputt ? false : w.farbe ? farben.includes(w.farbe) : !farben.length,
    };
    R.naechste = g.t + Math.min(KG.takt, KG.maximal / w.n);
    insHeft(heftOf(g.save || {}), R);
    this.rede.gedrueckt(R.letzte);
  }

  tickZiehen() {
    const R = this.run, t = this.g.t;
    if (R.faellt && t >= R.faellt.t0 + R.faellt.dur) this.gelandet();
    if (R.phase === 'ziehen' && t >= R.naechste) this.zieh();
  }

  gelandet() {
    const R = this.run, g = this.g;
    const { z, w, faellt: c } = R;
    R.faellt = null;
    R.schale.push(c);
    zaehle(z, c);
    if (c.scam) {
      this.stats.scam++;
      g.eco.cheer('scambetrug');
      this.say(this.pick(c.kaputt ? KG_TEXT.scamDefekt : KG_TEXT.scam));
    }
    for (const f of c.farben) R.items.push({ kammer: c.kammer, f });
    if (c.doppelt) this.say(this.pick(KG_TEXT.doppelt));
    this.rede.gezogen(c);
    const r = antwort(w, z);
    if (r) this.result(r);
  }

  /**
   * Was cutShort noch an Geld bucht (Euro; Game.interim): den Einsatz des Wettenden, wenn das, was gerade fällt, die Wette
   * gewinnt – sonst 0. (Code-Audit 11 R57-A2, 20.12.2026: „Neustart“ und der Zwischenstand buchten ohne ihn, „Stream
   * beenden“ im selben Moment mit – 10 € Unterschied, Simulator Keim 9 in Alsfeld.)
   */
  offenGeld() {
    const R = this.run;
    if (!R?.faellt || !R.tipp) return 0;
    return antwortNachFall(R) === R.tipp ? R.stake : 0;
  }

  result(r) {
    const R = this.run;
    const g = this.g;
    const { w } = R;
    R.ergebnis = r;
    R.geschafft = r === R.tipp;
    R.chatRichtig = r === (R.glaubt > 50 ? 'ja' : 'nein');
    R.phase = 'fertig';
    R.phaseT = g.t;
    R.bilanz = bilanz(w, R.z);
    this.rede.ausgang(R.bilanz);
    if (R.kosten > 0) g.ui.money(-R.kosten, 'Kaugummiautomat');
    g.audio?.coin?.();
    // der Höhepunkt der Runde: Der Chat ist so begeistert wie beim Ruf „Schöner Brunnen!“ (Game.brunnenCall)
    R.zuschauer = g.viewers;
    g.eco.cheer('kaugummi');
    g.hoehepunkt?.();
    if (R.geschafft) {
      this.stats.gewonnen++;
      this.say(this.pick(WETTEN_LINES.verloren), R.name);
      g.eco.cheer('wetteGewonnen');
      g.laterGeld(1.2, R.stake, () => g.donate(R.name, R.stake, '', { label: 'Wetten', line: fillTemplate(this.pick(WETTEN_LINES.zahlt), { name: R.name, betrag: fmtEuro(R.stake), text: w.kurz }) }));
    } else if (R.tipp) this.say(this.pick(WETTEN_LINES.gewonnen), R.name);
    g.later(1.6, () => this.say(this.pick(r === 'ja' ? KG_TEXT.ja : KG_TEXT.nein)));
    this.jubel(KG_TEXT.schoen, 3, 0.6, 3.1);
    this.jubel(KG_TEXT.jubel, 4, 3.4, 6.4);
    // wie in Dillich: ein Passant fragt nach der Technik und bekommt Kaugummis geschenkt; selten die Ausrede mit Reutlingen
    const roll = this.rnd();
    if (roll < 0.18 && R.items.length) g.later(1.4, () => g.ui.toast(KG_TEXT.passant, 'info', 'kaugummiPassant'));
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
    if (R.phase === 'aus' && t >= KG.aus) this.angebot();
    else if (R.phase === 'angebot') {
      // (spätestens angebotMax nach der Tafel wird gezogen, also läuft die Frist rechtzeitig davor an. Code-Audit 11 R81-A18,
      // 30.12.2026: Sprach vorher noch eine Durchsage, stand „Noch 6 s zum Tippen“ da, und die erste Münze fiel schon)
      if (R.frist === null && (this.rede.angebotDurch(0) || t >= KG.angebotMax - KG.angebot)) R.frist = g.t + KG.angebot;
      if (R.frist !== null && g.t >= R.frist) this.los();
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
    const wartet = R.phase === 'angebot';
    const [von, bis] = wartet ? MITFIEBERN.angebot : MITFIEBERN.alle;
    R.chatT = g.t + von + (bis - von) * this.chatRnd();
    // Ein Stapel kann mitten in der Runde neu gemischt werden. Auch dann die Zeilen
    // vom Auftakt und die bisherigen Zwischenrufe dieser Runde überspringen.
    const neu = (text) => !R.beitraege.has(text);
    const weiter = !wartet && R.w.n - R.z.n > 1 && this.chatRnd() < MITFIEBERN.weiter;
    const text = (weiter && this.pick(KG_TEXT.weiter, neu)) || this.pick(wartet ? KG_TEXT.los : KG_TEXT.zieht, neu);
    if (text) {
      R.beitraege.add(text);
      this.say(text);
    }
  }

  /**
   * n verschiedene Zeilen aus liste, verteilt auf die Zeit von … bis (Sekunden ab jetzt), jede von jemand anderem.
   * gilt(): Passt die Zeile noch, wenn sie dran ist? Sonst schreibt sie niemand.
   */
  jubel(liste, n, von, bis, gilt = () => true) {
    const zeilen = new Set();
    for (const t of verteilt(this.chatRnd, n, von, bis)) {
      const text = this.pick(liste, (l) => !zeilen.has(l));
      zeilen.add(text);
      this.g.later(t, () => gilt() && this.say(text));
    }
    return zeilen;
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
    if (R.faellt) this.gelandet();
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

  /** Die Tafel sieht nur die offene Frage und die bisherigen Züge, nie den Rest der Folge. */
  tafel() {
    const R = this.run;
    if (!R || R.phase === 'aus' || R.phase === 'ein') return null;
    const { phase, phaseT, w, z, tipp, name, stake, glaubt, geschafft, kosten, schale, faellt, chatRichtig, ergebnis } = R;
    const g = this.g;
    return {
      phase, phaseT, w, t: g.t, device: g.touchUI ? 'touch' : g.device, taste: g.touchUI ? null : hinweisTaste('kaugummi', g.device, true),
      n: z.n, hat: w.hat(z), tipp, name, stake, glaubt, geschafft, bilanz: R.bilanz, kosten,
      schale, faellt, chatRichtig, ergebnis, rest: R.frist === null ? null : Math.max(0, R.frist - g.t),
    };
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
