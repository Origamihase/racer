// Der Mitleidskauf an der Parklücke hinter dem Brunnen als Szene. Angefangen hat es am Weihnachtsmarkt (der Besitzer am
// 22.12.2026: „Man könnte sich bei den Weihnachtsmärkten auf einen Parkplatz stellen. Dann beginnt eine Szene, ähnlich wie
// beim Kaugummiautomaten. In dieser Szene steht Mini Adam wieder auf einer Kiste und führt einen Mitleidskauf durch.“). Seit
// dem 24.12.2026 gibt es sie in jedem Ort und das ganze Jahr („Zu Weihnachten für Weihnachtsmärkte, Das ganze Jahr über für
// Geschäfte (aus dem Wissensarchiv)“, „An fast jedem Ort sollte ein Mitleidskauf möglich sein“): Hinter der Lücke stehen die
// Hütten des Weihnachtsmarkts oder ein Laden (laden). Wo die Parklücke liegt, steht in world/xxl/marktbucht.js, was es dort
// gibt, in data-funde.js (EINKAEUFE), was dabei gesprochen wird, in data-weihnachtsmarkt.js (MARKT_SZENE) und
// data-platzladen.js (LADEN_SZENE). Hier läuft, was geschieht:
//
// 1. Das Sprachstudio kündigt an, was dort steht, und die freie Lücke, wenn das Geld reicht (im Minus kauft
//    Mini Adam nichts, Regel des Besitzers vom 25.11.), und im Ort des Navi-Ziels erst nach der Folge BrunnenTV. Einen
//    gewöhnlichen Laden sagt es nur ab und zu an (LAUT), es gibt ja in jedem Ort einen.
//    Wird der Wagen vor der Lücke langsam, sagt es, wo er anhalten und was man drücken muss.
// 2. Erst neben der freien Lücke anhalten und die Aktionstaste drücken. Der Wagen parkt wie an
//    der Ladesäule rückwärts ein, dann steigt Mini Adam an der ersten Hütte oder am Laden aus.
// 3. Steht er am Tresen und liegen die Waren vor ihm, kommt am Rand das Menü (Phase 'wahl', tafel, ui/kauftafel.js): Der Chat
//    stimmt ab, die Wahl trifft der Spieler (kaufwahl.js). Nimmt er WAHL.bedenkzeit Sekunden lang nichts, kauft Mini Adam auch
//    nichts: Er kann sich nicht entscheiden, sagt das und steigt wieder ein (Phase 'nichts'). Vorher verrät niemand, was es
//    gibt, auch der Chat nicht (der Eigentümer, 26.12.2026: „Bitte zeig die Auswahl erst, wenn wir den Laden erreicht haben
//    und Mini Adam die Waren auch sehen kann“). Gibt es nur eine Sache, die er bezahlen kann, stimmt niemand ab, aber auch
//    die nimmt der Spieler oder lässt es.
// 4. Er bezahlt aus der Kasse des Streams (gags.js kaufe: Abrechnung, Stimmung, Hinweis am Rand), hält das Mitbringsel in
//    die Kamera und steigt wieder ein. Neun bis sechzehn Sekunden, je Durchfahrt einmal. Mit Menü kommen etwa fünf dazu, wenn
//    der Spieler gleich etwas nimmt. Die Scambetrugstüte dauert auch ein paar länger, denn die packt er noch aus (AUSPACKEN).
// 5. Der Chat ist dabei so begeistert wie bei BrunnenTV (der Eigentümer, 24.12.2026: „muss die Stimmung des Chats genauso
//    hoch wie bei Brunnen TV“): Er drängt auf den Mitleidskauf (DRAENGELN) und feiert ihn dann (gags.js jubel).
//    Nimmt Mini Adam etwas anderes, als der Chat gewählt hat, ist der enttäuscht, und die Stimmung sinkt (ENTTAEUSCHT).
//
// In den kleinen Läden am Straßenrand kauft er weiter still ein, wenn der Wagen davor stehen bleibt (gags.js updateMitleid).
//
// Wo die Stadt eine besondere Erinnerung bietet (data-erlebnisse.js ERLEBNIS_ORTE), sind Ansage und Einparken dieselben, aber dort
// kauft er nichts, er erlebt etwas: In Chicago geht er essen, in Gifhorn fährt er Kinderauto. Was dann geschieht, steht in
// erlebnis.js (besuch).
//
// Eigener Zufall: Wer nie die Aktionstaste drückt, hat denselben Stream wie ohne sie. Reine Logik ohne Grafik (läuft unter Node,
// tools/marktkauf-test.mjs), die Szene dazu baut scenes/marktkauf.js.
import { places } from '../map/graph.js';
import { fillTemplate, viewerNameAt, shopLocked, GAGS, VOICES } from '../data.js';
import { LAEDEN, MITLEID_FUER, MITLEID_GEGEN, NICHTS_CHAT, NICHTS_SATZ, SCAMTUETE, SCAM_DANACH, SCAM_DAVOR, warenname } from '../data-funde.js';
import { LADEN_ARTEN, LADEN_ORTE, LADEN_STUDIO, LADEN_SZENE, ladenDinge } from '../data-platzladen.js';
import { ERLEBNISSE, ERLEBNIS_ORTE } from '../data-erlebnisse.js';
import { MARKT_KAUF, MARKT_ORTE, MARKT_STUDIO, MARKT_SZENE } from '../data-weihnachtsmarkt.js';
import { clamp, kontoStand } from '../util.js';
import { folge, stapel, wuerfel } from '../zufall.js';
import { aussprache, estimateSpeech, SATZ_PAUSE } from '../speech.js';
import { buchtOf } from '../world/xxl/plan.js';
import { parkfahrt } from '../world/xxl/parkfahrt.js';
import { hinweisTaste, tasteGesprochen } from '../ui/controls.js';
import { DOCK, STOP } from '../world/xxl/charge.js';
import { istZeit } from './festzeit.js';
import { Kaufwahl, WAHL, waehle } from './kaufwahl.js';
import { FRIST } from './frist.js';
import { MITLEID, MARKT, angebotAmOrt } from './gags.js';
import { KG_TEXT } from './kaugummi.js';
import { Erlebnis } from './erlebnis.js';
import { ANSAGE } from './studio.js';

/**
 * Takt der Szene (Sekunden): aus – Mini Adam steigt aus (schnitt: so lange blendet das Bild ab), totale – so lange ist er danach
 * noch ganz im Bild, erst dann geht die Kamera an den Tresen und das Menü kommt, pause – zwischen zwei Sätzen, stumm – redet da noch jemand anders, kommt ein Satz spätestens dann als Untertitel ohne Stimme (ohne: so kurz nur noch, wenn sie schon zweimal stumm blieb), laenger – so viel
 * langsamer als geschätzt darf eine echte Stimme sein, gabe – mit Karte zahlen, dann die Ware nehmen (zahlt: der
 * Augenblick, in dem gebucht wird), zeigen – so lange hält er es nach seinem Satz noch hoch, ein – er steigt wieder ein.
 */
export const KAUF = { aus: 1.3, schnitt: 0.42, totale: 0.7, pause: 0.3, stumm: 4, ohne: 0.5, laenger: 2.5, gabe: 1.9, zahlt: 0.95, zeigen: 0.9, ein: 1.1 };

/**
 * Das Unboxing der Scambetrugstüte (der Besitzer am 24.12.2026: „Zu der Scambetrugstüte gehört aber auch das Unboxing“):
 * Sie kommt gleich nach seinem Satz in die Kamera. wackelt – so viele Sekunden wackelt sie noch, dann springt sie auf, satz –
 * so viel später sagt er etwas zu dem, was drin war, zeigen – so lange hält er es danach noch hoch. rufe – wann der Chat davor
 * ruft, sie soll aufgehen (Sekunden, seit er sie in die Kamera hält), staunt – wann er danach etwas dazu schreibt (Sekunden,
 * seit sie offen ist: erst zu dem Ding, dann SCAM_DANACH), jubel – so viel später als sonst kommt der Jubel über den Kauf.
 */
export const AUSPACKEN = { wackelt: 1.1, satz: 0.45, zeigen: 1.2, rufe: [0.8, 1.7, 2.6], staunt: [1.2, 2.3, 3.6], jubel: 3 };

/**
 * Am Weihnachtsmarkt und dort, wo Adam selbst etwas gekauft hat (data-platzladen.js LADEN_ORTE), spricht das Studio die
 * Lücke immer an, und schon von weitem steht sie am Rand. Einen Laden gibt es aber in jedem Ort: Von den übrigen kommt
 * höchstens alle pause Sekunden einer dran. Wer dort langsam wird, bekommt den Hinweis am Rand trotzdem.
 */
export const LAUT = { pause: 240 };

/**
 * Steigt Mini Adam aus, drängt der Chat auf den Mitleidskauf (data.js GAGS.mitleid.vor), bis bezahlt ist: ab – so viele
 * Sekunden nach dem Einparken die erste Zeile, auftakt – so viele Zeilen kommen dicht hintereinander (dicht), dann eine
 * alle … Sekunden.
 */
export const DRAENGELN = { ab: 0.4, auftakt: 4, dicht: [0.6, 1.2], alle: [2.4, 3.4] };

/**
 * Hat Mini Adam nicht genommen, was der Chat wollte: davor – wann der Chat nach der Entscheidung murrt, danach – wann nach dem
 * Bezahlen (jeweils Sekunden ab dann, je eine Zeile aus MITLEID_GEGEN), studio – so lange darf das Sprachstudio danach noch
 * auf eine Pause warten, um es anzusagen.
 */
export const ENTTAEUSCHT = { davor: [0.5, 1.3, 2.3, 4], danach: [1.9, 3, 4.3, 5.8], studio: 20 };

/** Hat der Spieler nichts genommen: Zu diesen Zeiten (Sekunden ab dann) schreibt der Chat je eine Zeile aus NICHTS_CHAT. */
export const NICHTS = [1.1, 2.4, 4.2];

/**
 * Nur im Stand neben der Lücke auf der eigenen Spur. Der Wagen muss mit dem Heck noch auf
 * der Fahrbahn stehen können, wenn er vor dem Rückwärtsfahren gerade zieht (parkfahrt.js).
 * Auch der linke Außenspiegel bleibt auf dieser Seite der Mittellinie.
 */
export const PARK = { kmh: 0.36, links: 8.45, rechts: 9.9, vor: 150, nah: 25, langsam: 4, remind: 12 };

/**
 * Die Ansage des Sprachstudios, je Durchfahrt eine: Sie kommt sek Sekunden vor der Bucht, mindestens ab und höchstens bis
 * Meter vorher. Redet da noch jemand, wartet sie höchstens warten Sekunden, dann entscheidet ansage neu. Beginnt sie, muss
 * die Bucht noch reicht Sekunden entfernt sein, oder der Wagen steht vor oder neben ihr.
 */
export const STIMME = { sek: 16, ab: 200, bis: 400, reicht: 6, warten: 10, danach: 3, langsamer: 1.35 };

// Dieselben Ziele wie in den Durchsagen zum jeweiligen Erlebnis (data-erlebnis-*.js).
const KURZ = {
  edDebevics: 'Parklücke bei Ed Debbie’s!',
  kinderauto: 'Parklücke beim Kinderauto!',
  wassermassage: 'Parklücke zur Massage!',
  kasse2: 'Parklücke am Supermarkt!',
  baellebad: 'Parklücke beim Bällebad!',
  katzencafe: 'Parklücke am Katzencafé!',
  bulle: 'Parklücke beim Bullenreiten!',
  ballon: 'Parklücke beim Ballon!',
  glueckskekse: 'Parklücke bei den Glückskeksen!',
};

/**
 * Danach lotst das Studio hinein, einmal je Stream und nur, wer noch nie eingeparkt hat (der Eigentümer, 27.12.2026: „Das
 * Sprachstudio muss nicht jedes Mal den Mitleidskauf erklären“). Die Taste steht immer am Rand. Unter v m/s kommt der Satz sek Sekunden und nah Meter vor
 * der Bucht, wenn der Wagen nach den ersten worten (Sekunden) mit brems m/s² noch neben ihr zum Stehen kommt. Wer am
 * Brunnen davor steht, hört ihn noch nicht: Dort gehört die Taste BrunnenTV. Steht er schon neben der Bucht und drückt
 * steht Sekunden lang niemand, sagt es nur noch, welche Taste es ist. Schon frei Sekunden vor der Bucht plaudert es nicht
 * mehr, sonst wäre es noch mittendrin. Auf andere Stimmen wartet jeder der beiden Sätze höchstens warten Sekunden, dann
 * entscheidet lotse neu.
 */
export const LOTSE = { v: 10, sek: 3.5, nah: 6, worte: 2, brems: 4, steht: 1.5, frei: 10, warten: 3 };

export const KAUF_TEXT = {
  vorn: '🅿️ {wo} in {m} m rechts · neben der Lücke anhalten',
  hier: '🅿️ {wo} · neben der freien Lücke anhalten',
  taste: '🅿️ {wo} · {taste}',
  minus: '🛍️ Zahlung fehlgeschlagen – das Konto ist im Minus',
  kasse: '🛍️ Zahlung fehlgeschlagen – die Streamkasse reicht nicht',
  drin: '🛍️ Drin: {t}',
  // (der Chat wollte {t})
  gegen: '💔 Der Chat wollte {t}',
  nichts: '🛍️ Mini Adam konnte sich nicht entscheiden und kauft nichts',
  // wie das Menü geht: bis der Spieler dort zum ersten Mal etwas ausgesucht hat, und nur, wenn gerade niemand spricht
  menue: 'Der Chat stimmt ab, was Mini Adam kauft. Das letzte Wort hast du.',
  // danach, vom Sprachstudio. Belegt: EDj1s8gKIN8 (Weingarten 25.05.2017) 41:33 „der Chat ist enttäuscht wegen des falschen Herzes“
  studioGegen: ['Der Chat ist enttäuscht. Er wollte {t}.', 'Der Chat ist enttäuscht. Abgestimmt hatten sie für {t}.'],
};

const MINI_ADAM = 'Mini Adam';
/** So heißt am Rand, was hinter der Lücke steht. */
const nameVon = (laden) => (laden === MARKT ? 'Weihnachtsmarkt' : (ERLEBNISSE[laden] ?? LADEN_ARTEN[laden]).name);
/** Wer dort mit der Stimme wer spricht: sein Name im Untertitel, „Am Stand“, „In der Bäckerei“ oder „Kellnerin“. */
const verkauft = (laden, wer) => (laden === MARKT ? 'Am Stand' : ERLEBNISSE[laden]?.leute[wer] ?? LAEDEN[laden][0].replace(/^./, (c) => c.toUpperCase()));
/** Die Szene zum Einkauf what aus diesem Laden. */
const szeneVon = (laden, what) => (laden === MARKT ? MARKT_SZENE : LADEN_SZENE)[what.t];

/** Was in dieser Szene gesagt wird. */
const redeVon = (szene) => [...szene.rede.map(([, text]) => text), szene.dazu];

/** Steht das Zitat einer Chatzeile schon unter den gesprochenen Sätzen (saetze)? Dann käme es zweimal. */
const nur = (t) => t.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, '').replace(/ +/g, ' ').trim();
export const doppelt = (zeile, saetze) => [...zeile.matchAll(/„([^“]+)“/g)].some(([, z]) => saetze.some((s) => nur(s).includes(nur(z)) || nur(z).includes(nur(s))));

// Bei 20 Bildern/s sind z. B. sechs Schritte genau die Pause von 0,3 s. Nach dem Rangieren
// ergab die Differenz der Spielzeiten bisweilen 0,299999999999997 s und kostete je Satz ein Bild.
const vorbei = (dauer, soll) => dauer + 1e-9 >= soll;

export class Marktkauf {
  /** g: das Spiel (Game). */
  constructor(g) {
    this.g = g;
    this.besuch = new Erlebnis(this);
    this.reset(1);
  }

  /** Neuer Stream: kein Einkauf, nichts angesagt. */
  reset(seed) {
    this.rnd = folge((seed ^ 0x51c3) >>> 0);
    this.wahl = new Kaufwahl(seed);
    this.chatRnd = folge((seed ^ 0x7a19) >>> 0);
    this.vor = stapel(wuerfel(this.chatRnd), GAGS.mitleid.vor);
    // was die Sachen im Menü kosten und was der Chat zur Entscheidung schreibt (eigener Zufall)
    this.preisRnd = folge((seed ^ 0x6e35) >>> 0);
    const urteil = wuerfel(folge((seed ^ 0x4c0b) >>> 0));
    this.gegen = stapel(urteil, MITLEID_GEGEN);
    this.fuer = stapel(urteil, MITLEID_FUER);
    // … und was dazu gesagt wird, dass es nichts wurde (eigener Zufall)
    const leer = wuerfel(folge((seed ^ 0x35d9) >>> 0));
    this.nichts = { satz: stapel(leer, NICHTS_SATZ), chat: stapel(leer, NICHTS_CHAT) };
    this.erklaert = false; // Das Studio hat das Menü in diesem Stream schon erklärt
    // was in den Scambetrugstüten steckt und was der Chat dazu ruft (eigener Zufall, wie oben)
    const tuete = wuerfel(folge((seed ^ 0x2b6d) >>> 0));
    this.tuete = { drin: stapel(tuete, SCAMTUETE), davor: stapel(tuete, SCAM_DAVOR), danach: stapel(tuete, SCAM_DANACH) };
    this.run = null;
    this.done = new WeakSet(); // Ortsdurchfahrten, in denen er schon eingekauft hat
    this.tipped = new WeakSet(); // … deren Lücke der Rand schon angesagt hat
    this.lautstark = new WeakMap(); // … ob sie das Studio ansagt (laut)
    this.lautT = -Infinity; // wann es zuletzt eine war
    this.arm = new WeakSet(); // … in deren Bucht das Geld nicht reichte (einmal gesagt)
    this.gesprochen = new WeakSet(); // … deren Lücke das Studio schon angesagt hat
    this.gelotst = false; // Das Studio hat in diesem Stream schon gesagt, wie man einparkt
    this.ansageText = null;
    this.wartet = false; // Gerade wartet eine Ansage, bis die anderen ausgeredet haben
    this.vorlagen = new WeakMap(); // dieselbe Ansage behalten, wenn gerade keine kurze mehr frei ist
    this.zuletzt = new Map(); // wann jeder Satz des Studios zuletzt dran war
    this.bereit = false;
    this.nebenLuecke = false;
    this.zuEng = null;
    this.hintT = -99;
    this.seit = 0; // seit wann er neben der Lücke steht und einparken könnte
    this.n = Math.floor(this.rnd() * 1000) + 200;
    this.besuch.reset();
  }

  /** Darf jetzt eine Szene beginnen (oder der Rand sie ankündigen)? Nicht in einer anderen, nicht beim Halt am Ziel. */
  free() {
    const g = this.g;
    return g.running && !g.over && !g.tv && !g.charging && !g.automat && !g.halt && !(g.funkloch > 0) && !g.navi.stopping && !g.world.stopping?.();
  }

  /**
   * Was es in der Ortsdurchfahrt sec an der Parklücke gibt: das Erlebnis des Orts (data-erlebnisse.js), sonst MARKT (die Hütten des
   * Weihnachtsmarkts) oder die Art des Ladens (data-platzladen.js LADEN_ARTEN); null, wenn dort nichts Platz hat oder der Ort
   * noch nicht geplant ist.
   */
  laden(sec) {
    const markt = this.g.world.town?.(sec)?.plan.markt;
    return markt?.huetten.length ? ERLEBNIS_ORTE[places[sec.place].key] ?? markt.laden ?? MARKT : null;
  }

  /** Die Parklücke der Ortsdurchfahrt sec, wenn dahinter etwas steht, sonst null. */
  bucht(sec) {
    const b = buchtOf(sec);
    return b && this.laden(sec) ? b : null;
  }

  /** Ist die Lücke in sec eine, die das Studio ansagt (LAUT)? Entschieden wird es je Durchfahrt einmal. */
  laut(sec) {
    if (!this.lautstark.has(sec)) {
      const { t } = this.g;
      const ja = this.laden(sec) === MARKT || !!ERLEBNISSE[this.laden(sec)] || !!LADEN_ORTE[places[sec.place].key] || t - this.lautT >= LAUT.pause;
      this.lautstark.set(sec, ja);
      if (ja) this.lautT = t;
    }
    return this.lautstark.get(sec);
  }

  /** Nur die aktuelle Durchfahrt und am Ziel erst nach BrunnenTV. */
  offer() {
    const g = this.g;
    const p = g.player;
    if (!this.free() || Math.abs(p.kmh) >= PARK.kmh || p.x < PARK.links || p.x > PARK.rechts) return null;
    const trip = g.world.trip();
    const sec = trip?.section;
    if (!sec || this.done.has(sec) || (!sec.start && !sec.spotDone && sec.place === trip.target)) return null;
    const b = this.bucht(sec);
    return b && p.s >= b.s0 && p.s <= b.s1 ? { sec, b } : null;
  }

  // Erst an der Lücke prüfen. Vorher ist der Hintermann noch am Bremsen.
  versperrt(o) {
    const { traffic, player } = this.g;
    return player.s >= o.b.s0 && traffic?.parkwegVersperrt?.(player, o.b);
  }

  press() {
    const o = this.offer();
    return o && !this.versperrt(o) ? this.start(o) : null;
  }

  /**
   * Die nächste Bucht vorn auf dem Weg ({ sec, b, d }: d Meter bis dorthin, wo er in ihr stehen kann) bis vor Meter.
   * Im Ort des Navi-Ziels zählt erst der Brunnen: Bis zur Folge dort gibt es sie noch nicht.
   */
  ahead(vor = PARK.vor) {
    const trip = this.g.world.trip();
    for (const sec of trip?.cur?.sections ?? []) {
      if (sec.s1 < trip.s || sec.kind !== 'stadt') continue;
      if (sec.s0 > trip.s + vor) break;
      if (this.done.has(sec) || (!sec.start && !sec.spotDone && sec.place === trip.target)) continue;
      const b = this.bucht(sec);
      const d = b ? b.s0 - trip.s : NaN;
      if (d <= vor && trip.s <= b.s1) return { sec, b, d };
    }
    return null;
  }

  /** Was es dort heute gibt (data-funde.js EINKAEUFE). */
  waren(sec) {
    const laden = this.laden(sec);
    const ort = places[sec.place];
    return laden === MARKT ? this.g.gags.angebot(MARKT, sec.place) : angebotAmOrt(ladenDinge(laden, ort.key), this.g.kalender, ort);
  }

  /** … und was sich Mini Adam davon leisten kann (ohne Preis zählt der höchste des Ladens). */
  angebot(sec) {
    const { gags } = this.g;
    const laden = this.laden(sec);
    return this.waren(sec).filter((e) => gags.kannZahlen(gags.preisHoechstens(laden, e)));
  }

  /** Reicht das Geld für das, was es an der Lücke von sec gibt? */
  kannHin(sec) {
    const laden = this.laden(sec);
    return ERLEBNISSE[laden] ? this.besuch.kannHin(laden) : this.angebot(sec).length > 0;
  }

  /** Der Hinweis zur Taste gilt nur im Stand. Beim Weiterfahren verschwindet er wieder. */
  hinweis() {
    const g = this.g;
    const hier = this.offer();
    const o = hier || (this.free() ? this.ahead() : null);
    const genug = o && this.kannHin(o.sec);
    const eng = hier && genug && this.versperrt(hier) ? hier.sec : null;
    const bereit = !!hier && !!genug && !eng;
    // Beim letzten Stück Bremsweg darf ein zu früher Druck keinen Ladestopp bestellen.
    const neben = !!hier || !!(o && o.d <= 0 && g.player.s <= o.b.s1);
    if (neben && !this.nebenLuecke) g.ui.dropKey('ladestopp');
    this.nebenLuecke = neben;
    if (eng && eng !== this.zuEng) {
      this.tipped.add(eng);
      g.ui.toast('Zu wenig Platz zum Einparken.', 'bad', 'marktkauf');
    } else if (bereit && (!this.bereit || g.t - this.hintT >= PARK.remind)) {
      this.hintT = g.t;
      this.tipped.add(o.sec);
      const taste = g.touchUI ? '„Einparken“ antippen' : hinweisTaste('einparken', g.device);
      g.ui.toast(fillTemplate(KAUF_TEXT.taste, { wo: nameVon(this.laden(o.sec)), taste }), 'info', 'marktkauf', null, FRIST.jetzt);
    } else if (!bereit && !eng && (this.bereit || this.zuEng)) g.ui.dropKey('marktkauf');
    this.zuEng = eng;
    this.bereit = bereit;
    // Ohne Angebot gibt es keinen Knopf. Den Grund schon beim Anhalten nennen.
    if (hier && !genug && !this.arm.has(hier.sec)) {
      this.arm.add(hier.sec);
      g.ui.toast(ERLEBNISSE[this.laden(hier.sec)]?.arm ?? (shopLocked(kontoStand(g.save?.wallet, g.money)) ? KAUF_TEXT.minus : KAUF_TEXT.kasse), 'bad', 'marktkauf');
    }
    if (hier || !genug || this.tipped.has(o.sec)) return;
    if (Math.abs(g.player.speed) < PARK.langsam || (o.d >= PARK.nah && this.laut(o.sec))) {
      this.tipped.add(o.sec);
      const m = Math.round(o.d / 10) * 10;
      g.ui.toast(fillTemplate(m >= 20 ? KAUF_TEXT.vorn : KAUF_TEXT.hier, { wo: nameVon(this.laden(o.sec)), m }), 'info', 'marktkauf', null, FRIST.weg);
    }
  }

  /** Die Ortsdurchfahrt, deren Lücke das Studio jetzt ansagen kann (STIMME, laut), sonst null. */
  anlass() {
    // Wer gleich beim Aufleuchten der Taste drückt, soll nicht den Anfang eines
    // verspäteten Satzes hören. Vorn auf der Strecke gilt weiter der volle Vorlauf.
    if (this.bereit && this.g.t - this.hintT < 0.3) return null;
    const { player } = this.g;
    const v = Math.abs(player.speed);
    const o = this.free() && player.x <= PARK.rechts ? this.ahead(clamp(v * STIMME.sek, STIMME.ab, STIMME.bis)) : null;
    if (!o || this.gesprochen.has(o.sec) || !this.kannHin(o.sec) || !this.laut(o.sec) || this.versperrt(o)) return null;
    return o.d >= v * STIMME.reicht || v * 3.6 < PARK.kmh ? o.sec : null;
  }

  /**
   * Wozu das Studio nach der Ansage lotsen kann (LOTSE): { sec, was } mit was = 'rein' vor der Lücke, 'steht' neben ihr
   * (MARKT_STUDIO) oder 'gleich', solange der Augenblick dafür erst noch kommt. Sonst null, auch für den, der schon weiß,
   * wie es geht.
   */
  lotse() {
    const { player, save } = this.g;
    if (this.gelotst || save?.kannEinparken) return null;
    const v = Math.abs(player.speed);
    const inSpur = player.x >= PARK.links && player.x <= PARK.rechts;
    const o = this.free() && inSpur ? this.ahead(v * LOTSE.frei + LOTSE.nah) : null;
    if (!o || !this.gesprochen.has(o.sec) || !this.kannHin(o.sec) || this.versperrt(o)) return null;
    if (this.bereit) return { sec: o.sec, was: this.g.t - this.seit >= LOTSE.steht ? 'steht' : 'gleich' };
    const nah = v < LOTSE.v && o.d > 0 && o.d <= v * LOTSE.sek + LOTSE.nah;
    const haelt = player.s + v * LOTSE.worte + v ** 2 / (2 * LOTSE.brems) <= o.b.s1;
    return { sec: o.sec, was: nah && haelt ? 'rein' : 'gleich' };
  }

  /**
   * Das Sprachstudio sagt den Markt oder den Laden mit seiner freien Lücke an (der Besitzer am 23.12.2026: „Das Studio soll
   * den Weihnachtsmarkt ansprechen und sagen, dass da noch eine Parklücke ist.“) und lotst dann hinein („Lenk in die Lücke
   * oder sowas könnte nicht schaden“).
   */
  ansage() {
    const g = this.g;
    if (!this.bereit) this.seit = g.t;
    // (ein Satz nach dem anderen: Beim Druck auf die Taste endet der letzte, start)
    if (!g.studio || this.wartet || (this.ansageText && g.speech.pending(this.ansageText))) return;
    const sec = this.anlass();
    if (sec) return void this.sprich(sec, 'vorn', STIMME.warten, () => this.anlass() === sec);
    const l = this.lotse();
    if (!l) return;
    g.dsHold = Math.max(g.dsHold || 0, g.t + 0.3); // solange plaudert das Studio nicht
    if (l.was !== 'gleich') this.sprich(l.sec, l.was, LOTSE.warten, () => this.lotse()?.was === l.was);
  }

  /** Die Sätze des Studios für die Lücke in sec: Wie man einparkt (was 'rein', 'steht'), gilt am Markt wie am Laden. */
  saetze(sec, was) {
    const { key } = places[sec.place];
    if (was !== 'vorn') return (MARKT_ORTE[key]?.ruhig ? MARKT_STUDIO.ruhig : MARKT_STUDIO)[was];
    if (this.laden(sec) === MARKT) return MARKT_STUDIO.vorn;
    const erlebnis = ERLEBNISSE[this.laden(sec)];
    if (erlebnis) return erlebnis.studio;
    // (kamen die Sätze für die Orte mit Adams eigenem Einkauf gerade erst, tut es auch einer für alle)
    const { hier, vorn } = LADEN_STUDIO;
    return LADEN_ORTE[key] && !LADEN_ORTE[key].erdacht && hier.some((l) => this.frisch(l)) ? hier : vorn;
  }

  /** War dieser Satz des Studios eine Weile nicht dran (ANSAGE.sperre)? */
  frisch(satz) {
    return !(this.g.t - this.zuletzt.get(satz) < ANSAGE.sperre);
  }

  /** Wenn das Studio drankommt, soll nach dem Satz und der Pause noch Zeit zum Reagieren bleiben.
   * Im Stand ist die Zeit unbegrenzt. In Fahrt zählt das längere Maß aus Untertitel und Aussprache. */
  vorlauf(sec, lang) {
    const { player } = this.g;
    const v = Math.abs(player.speed);
    if (v * 3.6 < PARK.kmh) return lang;
    const frei = (this.bucht(sec).s0 - player.s) / v - STIMME.danach - SATZ_PAUSE;
    const sek = (text) => estimateSpeech(text, VOICES.sprachstudio.rate);
    const passt = (text) => STIMME.langsamer * Math.max(sek(text), sek(aussprache(text))) <= frei;
    if (passt(lang)) return lang;
    const laden = this.laden(sec);
    const ein = LADEN_ARTEN[laden]?.ein;
    const kurz = laden === MARKT
      ? ['Parklücke am Weihnachtsmarkt!', 'Weihnachtsmarkt! Parklücke!']
      : [KURZ[laden] ?? (ein && 'Parklücke frei! Rechts ist ' + ein + '.'), 'Rechts ist eine Parklücke frei!', 'Parklücke rechts!'];
    return kurz.find((s) => s && this.frisch(s) && passt(s)) ?? null;
  }

  /**
   * Das Studio sagt einen Satz für die Lücke in sec (was: saetze). Spricht noch jemand, wartet er höchstens warten
   * Sekunden. Ist er dran, muss er noch stimmen (gilt), und er nennt die Taste des Geräts, an dem der Spieler dann ist.
   * Keiner kommt wieder, der eben erst dran war (ANSAGE.sperre), dann lieber keiner.
   */
  sprich(sec, was, warten, gilt) {
    const g = this.g;
    const vorn = was === 'vorn';
    const frisch = this.saetze(sec, was).filter((l) => this.frisch(l));
    if (!frisch.length) return;
    const alt = vorn && this.vorlagen.get(sec);
    const vorlage = frisch.includes(alt) ? alt : this.pick(frisch);
    if (vorn) this.vorlagen.set(sec, vorlage);
    const { ein } = LADEN_ARTEN[this.laden(sec)] ?? {};
    const t = LADEN_ORTE[places[sec.place].key]?.t[0];
    const satz = () => {
      const druck = g.touchUI ? 'tipp auf Einparken' : 'drück ' + tasteGesprochen('einparken', g.device);
      return fillTemplate(vorlage, { druck, Druck: druck[0].toUpperCase() + druck.slice(1), ein, t });
    };
    const wortlaut = () => vorn ? this.vorlauf(sec, satz()) : satz();
    const text = wortlaut();
    if (!text) return;
    const weg = () => (this.wartet = false);
    const los = (gesagt) => {
      weg();
      this.ansageText = gesagt;
      if (vorn) this.gesprochen.add(sec);
      else this.gelotst = true;
      this.zuletzt.set(vorn && gesagt !== satz() ? gesagt : vorlage, g.t);
    };
    this.ansageText = text;
    this.wartet = true;
    if (!g.studio.hinweis(this.ansageText, { stale: warten, wortlaut: () => (gilt() ? wortlaut() : null), los, weg })) weg();
  }

  /** Ein Druck beginnt die Szene. Gebucht wird erst am Tresen oder am Tisch. */
  start({ sec, b }) {
    const g = this.g;
    const laden = this.laden(sec);
    const mehr = ERLEBNISSE[laden] ? this.besuch.plane(laden) : this.einkauf(sec, laden);
    if (!mehr) return null;
    this.done.add(sec);
    if (g.save) g.save.kannEinparken = true;
    this.run = { sec, b, laden, what: null, szene: null, inhalt: null, gegen: false, preis: null, gefragt: null, place: places[sec.place], huette: g.world.town(sec).plan.markt.huetten[0], phase: 'einparken', fahrt: parkfahrt(b, g.player.s, g.player.x), pose: {}, phaseT: g.t, i: 0, satz: null, still: 0, geparkt: false, bezahlt: 0, chatT: Infinity, vor: null, zeilen: 0, zuschauer: 0, ...mehr };
    this.bereit = this.nebenLuecke = false;
    this.zuEng = null;
    this.tipped.add(sec);
    const p = g.player;
    p.ctrl?.reset();
    p.cruiseSet = null;
    p.u1 = p.u = p.vs = p.vi = p.vc = p.vx = p.speed = p.revHold = p.recoil = 0;
    p.gasHold = p.brakeHold = p.throttle = p.pedalGas = p.pedalBrake = 0;
    g.ui.dropKey('marktkauf');
    g.ui.dropKey('brunnenHier');
    g.ui.dropKey('ladestopp');
    g.world.hold(sec);
    // (ab jetzt beginnt in der Sprachausgabe nur, was zur Szene gehört: Game.szeneTon)
    g.szeneTon?.();
    // Bei spätem Sprechbeginn kann der Satz über die freie Lücke noch laufen.
    // Nur diesen Satz samt Untertitel zurücknehmen, alle anderen reden aus.
    if (this.ansageText) g.speech?.withdraw?.(this.ansageText);
    g.onMood?.('happy', 0.4);
    return this.run;
  }

  /** Was zum Einkauf im Laden (oder am Markt) in run steht, null: Dort gibt es nichts, das er bezahlen könnte. */
  einkauf(sec, laden) {
    const { g } = this;
    const dinge = this.angebot(sec);
    if (!dinge.length) return null;
    const ziehe = g.gags.fund.laden[laden];
    // (was Adam hier wirklich gefunden hat, steht immer mit zur Wahl)
    const ort = LADEN_ORTE[places[sec.place].key];
    const damals = laden === MARKT ? g.gags.hiesig(MARKT, sec.place).map((e) => e.t) : ort?.laden === laden ? ort.t : null;
    const ware = { preis: (e) => this.preis(laden, e), ding: (e) => szeneVon(laden, e).ding };
    const wahl = dinge.length > 1 ? this.wahl.plane(dinge, damals, ziehe, ware) : this.wahl.einzeln(ziehe((e) => e === dinge[0]), { ...ware, knapp: this.waren(sec).length > 1 });
    // (das steht schon jetzt fest, damit die Szene es im Dunkeln bauen kann, solange niemand das Ruckeln sieht)
    const inhalt = wahl.auswahl.some((e) => szeneVon(laden, e).auspacken) ? this.tuete.drin((e) => istZeit(e.zeit)) : null;
    // (what: was er kauft, null: Das steht erst nach dem Menü fest, entscheide. inhalt: was in der Scambetrugstüte ist, offen: seit
    // wann sie offen ist, gegen: Er nimmt etwas anderes, als der Chat wollte, gefragt: womit er den Chat um seine Meinung gebeten hat,
    // seit: wann der Spieler sich entschieden hat, vor: Bis dahin passt keine Zeile, die danach jemand am Tresen sagt)
    const vor = wahl.auswahl.reduce((liste, e) => this.danach(szeneVon(laden, e), liste), GAGS.mitleid.vor);
    return { wahl, inhalt, seit: 0, offen: 0, vor };
  }

  /**
   * Mini Adam steht vor den Waren. Wer es noch nicht kennt, dem erklärt das Studio das Menü, sonst fragt er den Chat. Beides nur, wenn
   * es etwas abzustimmen gibt und gerade niemand spricht: Die Stimmen im Chat warten nicht darauf.
   */
  frage() {
    const g = this.g;
    const { frage, favorit } = this.run.wahl;
    if (favorit === null || !g.speech || g.speech.busy || g.speech.queue?.length) return;
    if (!this.erklaert && !g.save?.kenntKaufmenue && g.ui.studio) this.erklaere();
    else if (frage) {
      this.sag('adam', frage, 'chat');
      this.run.gefragt = frage;
    }
  }

  /** Was e in diesem Laden heute kostet: so viel wie damals, sonst gewürfelt. */
  preis(laden, e) {
    const [lo, hi] = LAEDEN[laden][1];
    return e.preis ?? Math.round((lo + (hi - lo) * this.preisRnd()) * 10) / 10;
  }

  /** Mini Adam kauft what: Ab jetzt steht fest, was am Tresen gesagt wird und was er nachher in der Hand hält. */
  nimm(what) {
    const R = this.run;
    R.what = what;
    R.szene = szeneVon(R.laden, what);
    if (!R.szene.auspacken) R.inhalt = null;
    R.vor = this.danach(R.szene, R.vor ?? GAGS.mitleid.vor);
  }

  /** Das Studio erklärt das Menü, höchstens einmal je Stream. Sucht der Spieler schon aus, bevor es zu Wort kommt, weiß er Bescheid. */
  erklaere() {
    const g = this.g;
    const R = this.run;
    const text = KAUF_TEXT.menue;
    this.erklaert = true;
    let line = null;
    g.speech.say(text, g.studio?.voice() ?? 'sprachstudio', {
      scene: true,
      wortlaut: () => (this.run === R && !R.what ? text : null),
      onStart: (d) => (line = g.ui.studio(text, d + 0.8)),
      onDrop: () => line && (line.t = 0),
    });
  }

  /**
   * Der Spieler im Menü ({ schritt, nimm, ding }: kaufwahl.js waehle). Solange der Chat abstimmt, darf er es sich anders
   * überlegen, danach gilt, was er nimmt, sofort. Wer etwas anderes markiert, sucht noch aus: Seine Bedenkzeit beginnt neu.
   */
  waehle(was) {
    const R = this.run;
    if (R?.besuch) return void this.besuch.waehle(was);
    if (R?.phase !== 'wahl' || R.what || !was || !waehle(R.wahl, was)) return;
    R.wahl.ab = this.g.t;
    this.g.audio.click?.();
  }

  /** So viele Sekunden hat der Spieler noch, um etwas zu nehmen; null: Der Chat stimmt noch ab, oder es ist entschieden. */
  rest() {
    const { wahl: w, what } = this.run;
    return w.fertig && !w.fest && !what ? Math.max(0, w.ab + WAHL.bedenkzeit - this.g.t) : null;
  }

  /** Passt die Zeile l (NICHTS_SATZ, NICHTS_CHAT)? Manche setzen voraus, dass es mehreres gab (mehrere). */
  passt(l) {
    return !l.mehrere || this.run.wahl.auswahl.length > 1;
  }

  /** Die Zeit ist um, und der Spieler hat nichts genommen: Also kauft Mini Adam nichts, auch nicht, was gerade markiert war. */
  ohneKauf() {
    const g = this.g;
    const R = this.run;
    R.wahl.zeiger = null;
    R.chatT = Infinity; // Jetzt drängt niemand mehr auf den Kauf
    g.gags.verzichtet(R.sec);
    this.phase('nichts');
    g.ui.toast(KAUF_TEXT.nichts, 'info', 'mitleid', null, FRIST.jetzt);
    const gesagt = [R.satz.text];
    this.rufe(NICHTS, () => this.nichts.chat((l) => this.passt(l) && !doppelt(l.t, gesagt)).t);
  }

  /** Der Spieler hat sich entschieden: Mini Adam nimmt die markierte Ware. Der Chat hat dazu eine Meinung. */
  entscheide() {
    const R = this.run;
    const w = R.wahl;
    const i = w.zeiger;
    this.nimm(w.auswahl[i]);
    R.seit = this.g.t;
    R.preis = w.dinge[i].preis;
    if (w.favorit === null) return;
    if (this.g.save) this.g.save.kenntKaufmenue = true;
    R.gegen = i !== w.favorit;
    if (!R.gegen) {
      this.rufe([0.3], () => this.urteil(this.fuer));
      return;
    }
    // Jetzt drängt niemand mehr auf den Kauf
    R.chatT = Infinity;
    this.rufe(ENTTAEUSCHT.davor, () => this.urteil(this.gegen));
  }

  /** Eine Zeile aus stapel (MITLEID_GEGEN, MITLEID_FUER) zu dieser Entscheidung, die weder am Tresen jemand sagt noch Mini Adam eben gefragt hat. */
  urteil(ziehe) {
    const R = this.run;
    const w = R.wahl;
    const wunsch = w.auswahl[w.favorit];
    const saetze = redeVon(R.szene).concat(R.gefragt ?? []);
    const { t: d } = R.what;
    return fillTemplate(ziehe((l) => !doppelt(l.t, saetze)).t, { t: wunsch.kurz ?? wunsch.t, n: warenname(wunsch), d: d[0].toUpperCase() + d.slice(1) });
  }

  /**
   * Das Menü für die Tafel am Rand (ui/kauftafel.js), sonst null: solange Mini Adam vor den Waren steht und aussucht, und
   * danach noch WAHL.zeigt Sekunden, was es wurde und was der Chat davon hält. stand: Prozente je Ware, null: Noch hat niemand
   * abgestimmt. zeiger: was der Spieler markiert hat, null: noch nichts. rest: seine Bedenkzeit in Sekunden (rest).
   */
  tafel() {
    const R = this.run;
    if (R?.besuch) return this.besuch.tafel();
    const w = R?.wahl;
    if (R?.phase !== 'wahl') return null;
    const g = this.g;
    return {
      wahl: w, laden: nameVon(R.laden), dinge: w.dinge, stand: w.stand[w.i], stimmen: w.i, favorit: w.fertig ? w.favorit : null,
      zeiger: w.zeiger, fest: w.fest, entschieden: !!R.what, gegen: w.fertig && w.zeiger !== null && w.favorit !== null && w.zeiger !== w.favorit,
      rest: this.rest(), device: g.touchUI ? 'touch' : g.device,
    };
  }

  phase(p) {
    const R = this.run;
    R.phase = p;
    R.phaseT = this.g.t;
    R.satz = null;
    if (R.besuch) return void this.besuch.beginnt(p);
    // (die Frage an den Chat ist beantwortet: Hängt eine stumme Stimme noch an ihr, wartet am Tresen niemand mehr darauf)
    if ((p === 'rede' || p === 'nichts') && R.gefragt) this.g.speech?.withdraw?.(R.gefragt);
    if (p === 'wahl') this.frage();
    else if (p === 'rede') this.sag(...R.szene.rede[(R.i = 0)]);
    else if (p === 'nichts') this.sag('adam', this.nichts.satz((l) => this.passt(l)).t, 'chat');
    else if (p === 'zeigen') {
      this.sag('adam', R.szene.dazu, 'chat');
      if (R.inhalt) this.rufe(AUSPACKEN.rufe, () => this.tuete.davor().t);
    }
  }

  /**
   * wer ('adam' oder 'stand', wer dort verkauft; bei einem Erlebnis, wer in leute steht; auch die Stimme heißt so, data.js VOICES)
   * sagt text, mit Untertitel, zu: den Leuten dort oder den Zuschauern ('chat'), danach richten sich Blick und Kamera. Reden noch andere aus, wartet der Satz auf sie (gesagt: höchstens KAUF.stumm).
   * beimStart läuft einmal mit dem Untertitel, auch wenn gesagt für eine stumme Stimme einspringt.
   */
  sag(wer, text, zu = 'stand', beimStart = null) {
    const g = this.g;
    const R = this.run;
    const S = { wer, text, zu, at: g.t, von: null, dur: 0 };
    S.los = (dur) => {
      if (S.von !== null) return;
      S.von = g.t;
      S.dur = dur;
      g.gefallen?.(text);
      g.ui.adam(text, dur + KAUF.pause, wer === 'adam' ? MINI_ADAM : verkauft(R.laden, wer));
      beimStart?.();
    };
    R.satz = S;
    g.speech?.say?.(text, wer, { scene: true, wortlaut: () => (this.run === R && R.satz === S && S.von === null ? text : null), onStart: S.los });
  }

  /**
   * Ist der Satz zu Ende gesprochen? Meldet sich die Stimme zweimal hintereinander nicht (sie beginnt nicht oder sagt nie, dass sie
   * fertig ist), wartet danach niemand mehr lange auf sie: Bei Ed Debbie’s säße Mini Adam sonst fast drei Minuten.
   */
  gesagt() {
    const g = this.g;
    const R = this.run;
    const S = R.satz;
    if (S.ende) return true;
    const still = R.still >= 2;
    if (S.von === null) {
      if (vorbei(g.t - S.at, still ? KAUF.ohne : KAUF.stumm)) {
        S.still = true;
        S.los(estimateSpeech(S.text, VOICES[S.wer].rate));
        g.speech?.withdraw?.(S.text);
      }
      return false;
    }
    const rest = S.von + S.dur - g.t;
    if (rest > 0) return false;
    const fertig = !g.speech?.pending?.(S.text);
    if (!fertig && rest > -(still ? KAUF.ohne : KAUF.laenger)) return false;
    S.ende = true;
    R.still = fertig && !S.still ? 0 : R.still + 1;
    return true;
  }

  /**
   * Der Chat stimmt ab, t Sekunden nachdem Mini Adam am Tresen steht: Zeile für Zeile, danach steht sein Wunsch fest. Die Stimmen
   * ersetzen die ersten Drängler.
   */
  abstimmen(R, t) {
    const g = this.g;
    const w = R.wahl;
    const n = w.stimmen.length;
    while (w.i < n && vorbei(t, WAHL.vorlauf + WAHL.takt * w.i)) {
      // Auch zwei aufeinanderfolgende Nummern können denselben Nick ergeben.
      let name = viewerNameAt(this.n++);
      while (w.nicks.has(name.toLowerCase())) name = viewerNameAt(this.n++);
      w.nicks.add(name.toLowerCase());
      g.chat(w.stimmen[w.i++].t, name);
      R.zeilen++;
    }
    if (!vorbei(t, WAHL.vorlauf + WAHL.takt * (n - 1) + WAHL.ergebnis)) return;
    w.fertig = true;
    w.ab = g.t;
    if (n) R.chatT = g.t + DRAENGELN.alle[0];
  }

  /** Wie an der Säule folgen Tacho, Räder, Rückfahrlicht und Kamera dem Wagen der Szene. */
  rangieren(R, t) {
    const g = this.g;
    const p = g.player;
    const rein = R.phase === 'einparken';
    const f = R.fahrt;
    const q = rein ? f.rein(t, R.pose) : f.raus(t, R.pose);
    const gear = rein && t >= f.vor && t < f.ein ? 'R' : 'D';
    if (p.gear !== gear) g.audio.gear?.(gear);
    p.gear = gear;
    p.s = q.u;
    p.x = q.x;
    p.speed = Math.abs(q.v);
    p.yaw = p.yaw1 = q.yaw;
    p.wheel = q.steer / 0.35;
    p.braking = (rein && t > f.vor - 0.5 && t < f.vor + STOP.shift) || t > (rein ? f.ein : f.aus) - DOCK.down ? 1 : 0;
    if (rein && t >= f.ein) {
      R.geparkt = true;
      // (gibt es etwas auszusuchen, stimmt der Chat erst ab)
      if (!R.besuch && R.wahl.favorit === null) R.chatT = g.t + DRAENGELN.ab;
      this.steigtAus();
    } else if (!rein && t >= f.aus) this.finish();
  }

  steigtAus() {
    const g = this.g;
    this.phase('aus');
    // Einmal je Stream fällt dem Chat der Karton auf, am Kaugummiautomaten oder hier.
    if (!this.run.besuch && g.kaugummi && !g.kaugummi.kartonSaid) {
      g.kaugummi.kartonSaid = true;
      g.later(2.2, () => this.say(this.pick(KG_TEXT.karton)));
    }
  }

  update() {
    const g = this.g;
    const R = this.run;
    if (!R) {
      this.hinweis();
      this.ansage();
      return;
    }
    const t = g.t - R.phaseT;
    if (R.phase === 'einparken' || R.phase === 'ausparken') this.rangieren(R, t);
    else if (R.besuch && R.phase !== 'ein') this.besuch.update(R, t);
    else if (R.phase === 'aus') {
      if (vorbei(t, KAUF.aus + KAUF.totale)) this.phase('wahl');
    } else if (R.phase === 'wahl') {
      if (!R.wahl.fertig) this.abstimmen(R, t);
      if (R.what) {
        if (vorbei(g.t - R.seit, WAHL.zeigt)) this.phase('rede');
      } else if (R.wahl.fertig && R.wahl.fest) this.entscheide();
      else if (this.rest() === 0) this.ohneKauf();
    } else if (R.phase === 'nichts') {
      if (!this.gesagt()) R.stille = g.t;
      else if (vorbei(g.t - R.stille, KAUF.pause)) this.phase('ein');
    } else if (R.phase === 'rede') {
      if (!this.gesagt()) R.stille = g.t;
      else if (vorbei(g.t - R.stille, KAUF.pause)) {
        if (++R.i < R.szene.rede.length) this.sag(...R.szene.rede[R.i]);
        else this.phase('gabe');
      }
    } else if (R.phase === 'gabe') {
      if (!R.bezahlt && vorbei(t, KAUF.zahlt)) this.zahlen();
      else if (vorbei(t, KAUF.gabe)) this.phase('zeigen');
    } else if (R.phase === 'zeigen') {
      if (!this.gesagt()) R.stille = g.t;
      else if (R.inhalt) this.phase('auspacken');
      else if (vorbei(g.t - R.stille, KAUF.zeigen)) this.phase('ein');
    } else if (R.phase === 'auspacken') this.auspacken(R, t);
    else if (vorbei(t, KAUF.ein)) {
      R.geparkt = false;
      this.phase('ausparken');
    }
    if (g.t >= R.chatT && !R.bezahlt) this.draengeln(R);
  }

  /** Die Scambetrugstüte (AUSPACKEN): Sie wackelt, springt auf, und Mini Adam sagt etwas zu dem, was drin war. */
  auspacken(R, t) {
    const g = this.g;
    if (!R.offen) {
      if (!vorbei(t, AUSPACKEN.wackelt)) return;
      R.offen = g.t;
      g.ui.toast(fillTemplate(KAUF_TEXT.drin, R.inhalt), 'good', 'mitleid', null, FRIST.jetzt);
      g.audio.pling();
      this.rufe(AUSPACKEN.staunt, (i) => (i ? this.tuete.danach().t : R.inhalt.c));
    } else if (!R.satz) {
      if (vorbei(g.t - R.offen, AUSPACKEN.satz)) this.sag('adam', R.inhalt.satz, 'chat');
    } else if (!this.gesagt()) R.stille = g.t;
    else if (vorbei(g.t - R.stille, AUSPACKEN.zeigen)) this.phase('ein');
  }

  /** Der Chat ruft zu diesen Zeiten (Sekunden ab jetzt) je eine Zeile, solange dieser Einkauf läuft. */
  rufe(zeiten, zeile) {
    const R = this.run;
    for (const [i, t] of zeiten.entries()) {
      const text = zeile(i);
      this.g.later(t, () => this.run === R && this.say(text));
    }
  }

  /** Noch ist nicht bezahlt: Der Chat will den Mitleidskauf sehen. In einer Szene kommt keine Zeile zweimal. */
  draengeln(R) {
    const [von, bis] = ++R.zeilen < DRAENGELN.auftakt ? DRAENGELN.dicht : DRAENGELN.alle;
    R.chatT = this.g.t + von + (bis - von) * this.chatRnd();
    const text = this.vor((l) => R.vor.includes(l));
    R.vor = R.vor.filter((l) => l !== text);
    if (text) this.say(text);
  }

  /** Das Geld ist auf dem Tresen: buchen, und der Chat feiert den Mitleidskauf. */
  zahlen() {
    const g = this.g;
    const R = this.run;
    R.zuschauer = g.viewers;
    R.bezahlt = g.gags.kaufe(R.laden, R.what, R.sec, R);
    g.gags.mitleid.next = g.t + MITLEID.gap;
    if (R.gegen) {
      // Zu der Sache selbst sagt trotzdem jemand etwas, gefeiert wird sie nicht
      const [erste, ...weitere] = [this.zuSache(R), ...ENTTAEUSCHT.danach.map(() => this.urteil(this.gegen))];
      this.rufe([1.2, ...ENTTAEUSCHT.danach], (i) => (i ? weitere[i - 1] : erste));
      return;
    }
    const hier = [...this.danach(R.szene, R.laden === MARKT ? MARKT_KAUF : GAGS.mitleid.laden), ...this.danach(R.szene, GAGS.mitleid.chat)];
    g.gags.jubel({ ...R.what, c: this.zuSache(R) }, (l) => hier.includes(l), R.inhalt ? AUSPACKEN.jubel : 0);
  }

  /** Was der Chat zu genau diesem Einkauf schreibt. (In den Läden sagt manche Szene schon, was sonst im Chat stünde: Dann hat sie dafür eine eigene Zeile.) */
  zuSache(R) {
    return R.szene.c ?? R.what.c;
  }

  /** Was der Chat aus liste zu dem Einkauf schreiben kann, ohne einen Satz dieser Szene zu wiederholen. */
  danach(szene, liste) {
    const saetze = redeVon(szene);
    return liste.filter((l) => !doppelt(l, saetze));
  }

  /** Mini Adam ist wieder eingestiegen: Der Wagen darf weiter. */
  finish() {
    const g = this.g;
    const R = this.run;
    if (R.besuch) this.besuch.fertig(R);
    else if (R.gegen) {
      const wunsch = R.wahl.auswahl[R.wahl.favorit];
      const t = wunsch.kurz ?? wunsch.t;
      g.ui.toast(fillTemplate(KAUF_TEXT.gegen, { t }), 'bad', 'zuschauer');
      g.studio?.remember(fillTemplate(this.pick(KAUF_TEXT.studioGegen), { t }), ENTTAEUSCHT.studio);
    } else if (R.what) g.zuwachs?.('Mitleidskauf', R.zuschauer);
    // Ohne Kauf ist die Lücke wieder frei: Wer die Zeit verpasst hat, darf noch einmal einparken
    else this.done.delete(R.sec);
    this.run = null;
    g.world.release();
    g.szeneTon?.();
    // was OMI in der Szene sagen wollte, sagt sie jetzt
    g.sayHeld?.();
  }

  /** Der Stream endet mitten im Einkauf: Bezahlt ist, was bezahlt ist. */
  cutShort() {
    if (this.run) {
      if (this.run.besuch) this.g.audio.stopMusik?.();
      // Vor dem Abspann steht er wieder in der Fahrspur, ohne Sprung über den Bordstein.
      const p = this.g.player;
      p.x = 9;
      p.speed = p.yaw = p.yaw1 = p.wheel = 0;
      p.gear = 'D';
    }
    this.run = null;
  }

  say(text) {
    this.g.chat(text, viewerNameAt(this.n++));
  }

  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }
}
