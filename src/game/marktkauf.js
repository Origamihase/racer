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
// 3. Er bezahlt aus der Kasse des Streams (gags.js kaufe: Abrechnung, Stimmung, Hinweis am Rand), hält das Mitbringsel in
//    die Kamera und steigt wieder ein. Neun bis sechzehn Sekunden, je Durchfahrt einmal. Nur die Scambetrugstüte dauert ein
//    paar Sekunden länger, denn die packt er noch aus (AUSPACKEN).
// 4. Der Chat ist dabei so begeistert wie bei BrunnenTV (der Eigentümer, 24.12.2026: „muss die Stimmung des Chats genauso
//    hoch wie bei Brunnen TV“): Er drängt auf den Mitleidskauf (DRAENGELN) und feiert ihn dann (gags.js jubel).
//
// In den kleinen Läden am Straßenrand kauft er weiter still ein, wenn der Wagen davor stehen bleibt (gags.js updateMitleid).
//
// Eigener Zufall: Wer nie die Aktionstaste drückt, hat denselben Stream wie ohne sie. Reine Logik ohne Grafik (läuft unter Node,
// tools/marktkauf-test.mjs), die Szene dazu baut scenes/marktkauf.js.
import { places } from '../map/graph.js';
import { fillTemplate, viewerNameAt, shopLocked, GAGS, VOICES } from '../data.js';
import { LAEDEN, SCAMTUETE, SCAM_DANACH, SCAM_DAVOR } from '../data-funde.js';
import { LADEN_ARTEN, LADEN_ORTE, LADEN_STUDIO, LADEN_SZENE, ladenDinge } from '../data-platzladen.js';
import { MARKT_KAUF, MARKT_ORTE, MARKT_STUDIO, MARKT_SZENE } from '../data-weihnachtsmarkt.js';
import { clamp, kontoStand } from '../util.js';
import { folge, stapel, wuerfel } from '../zufall.js';
import { estimateSpeech } from '../speech.js';
import { buchtOf } from '../world/xxl/plan.js';
import { parkfahrt } from '../world/xxl/parkfahrt.js';
import { hinweisTaste, tasteGesprochen } from '../ui/controls.js';
import { DOCK, STOP } from '../world/xxl/charge.js';
import { istZeit } from './festzeit.js';
import { Kaufwahl } from './kaufwahl.js';
import { FRIST } from './frist.js';
import { MITLEID, MARKT, angebotAmOrt } from './gags.js';
import { KG_TEXT } from './kaugummi.js';
import { ANSAGE } from './studio.js';

/**
 * Takt der Szene (Sekunden): aus – Mini Adam steigt aus (schnitt: so lange blendet das Bild ab), pause – zwischen zwei
 * Sätzen, stumm – redet da noch jemand anders, kommt ein Satz spätestens dann als Untertitel ohne Stimme, laenger – so viel
 * langsamer als geschätzt darf eine echte Stimme sein, gabe – mit Karte zahlen, dann die Ware nehmen (zahlt: der
 * Augenblick, in dem gebucht wird), zeigen – so lange hält er es nach seinem Satz noch hoch, ein – er steigt wieder ein.
 */
export const KAUF = { aus: 1.3, schnitt: 0.42, pause: 0.3, stumm: 4, laenger: 2.5, gabe: 1.9, zahlt: 0.95, zeigen: 0.9, ein: 1.1 };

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
export const STIMME = { sek: 16, ab: 200, bis: 400, reicht: 6, warten: 10 };

/**
 * Danach lotst das Studio hinein, auch das je Durchfahrt einmal: Unter v m/s kommt der Satz sek Sekunden und nah Meter vor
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
};

const MINI_ADAM = 'Mini Adam';
/** So heißt am Rand, was hinter der Lücke steht. */
const nameVon = (laden) => (laden === MARKT ? 'Weihnachtsmarkt' : LADEN_ARTEN[laden].name);
/** Wer dort verkauft (rede 'stand'): sein Name im Untertitel, „Am Stand“ oder „In der Bäckerei“. */
const verkauft = (laden) => (laden === MARKT ? 'Am Stand' : LAEDEN[laden][0].replace(/^./, (c) => c.toUpperCase()));
/** Die Szene zum Einkauf what aus diesem Laden. */
const szeneVon = (laden, what) => (laden === MARKT ? MARKT_SZENE : LADEN_SZENE)[what.t];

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
    this.reset(1);
  }

  /** Neuer Stream: kein Einkauf, nichts angesagt. */
  reset(seed) {
    this.rnd = folge((seed ^ 0x51c3) >>> 0);
    this.wahl = new Kaufwahl(seed);
    this.chatRnd = folge((seed ^ 0x7a19) >>> 0);
    this.vor = stapel(wuerfel(this.chatRnd), GAGS.mitleid.vor);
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
    this.gelotst = new WeakSet(); // … in denen es schon gesagt hat, wie man einparkt
    this.ansageText = null;
    this.wartet = false; // Gerade wartet eine Ansage, bis die anderen ausgeredet haben
    this.zuletzt = new Map(); // wann jeder Satz des Studios zuletzt dran war
    this.bereit = false;
    this.nebenLuecke = false;
    this.hintT = -99;
    this.seit = 0; // seit wann er neben der Lücke steht und einparken könnte
    this.n = Math.floor(this.rnd() * 1000) + 200;
  }

  /** Darf jetzt eine Szene beginnen (oder der Rand sie ankündigen)? Nicht in einer anderen, nicht beim Halt am Ziel. */
  free() {
    const g = this.g;
    return g.running && !g.over && !g.tv && !g.charging && !g.automat && !g.halt && !(g.funkloch > 0) && !g.navi.stopping && !g.world.stopping?.();
  }

  /**
   * Was in der Ortsdurchfahrt sec hinter der Parklücke steht: MARKT (die Hütten des Weihnachtsmarkts) oder die Art des Ladens
   * (data-platzladen.js LADEN_ARTEN); null, wenn dort nichts Platz hat oder der Ort noch nicht geplant ist.
   */
  laden(sec) {
    const markt = this.g.world.town?.(sec)?.plan.markt;
    return markt?.huetten.length ? markt.laden ?? MARKT : null;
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
      const ja = this.laden(sec) === MARKT || !!LADEN_ORTE[places[sec.place].key] || t - this.lautT >= LAUT.pause;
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

  press() {
    const o = this.offer();
    return o && this.start(o);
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

  /** Was sich Mini Adam dort leisten kann (data-funde.js EINKAEUFE; ohne Preis zählt der höchste des Ladens). */
  angebot(sec) {
    const { gags } = this.g;
    const laden = this.laden(sec);
    const ort = places[sec.place];
    const dinge = laden === MARKT ? gags.angebot(MARKT, sec.place) : angebotAmOrt(ladenDinge(laden, ort.key), this.g.kalender, ort);
    return dinge.filter((e) => gags.kannZahlen(gags.preisHoechstens(laden, e)));
  }

  /** Der Hinweis zur Taste gilt nur im Stand. Beim Weiterfahren verschwindet er wieder. */
  hinweis() {
    const g = this.g;
    const hier = this.offer();
    const o = hier || (this.free() ? this.ahead() : null);
    const genug = o && this.angebot(o.sec).length > 0;
    const bereit = !!hier && !!genug;
    // Beim letzten Stück Bremsweg darf ein zu früher Druck keinen Ladestopp bestellen.
    const neben = !!hier || !!(o && o.d <= 0 && g.player.s <= o.b.s1);
    if (neben && !this.nebenLuecke) g.ui.dropKey('ladestopp');
    this.nebenLuecke = neben;
    if (bereit && (!this.bereit || g.t - this.hintT >= PARK.remind)) {
      this.hintT = g.t;
      this.tipped.add(o.sec);
      const taste = g.touchUI ? '„Einparken“ antippen' : hinweisTaste('einparken', g.device);
      g.ui.toast(fillTemplate(KAUF_TEXT.taste, { wo: nameVon(this.laden(o.sec)), taste }), 'info', 'marktkauf', null, FRIST.jetzt);
    } else if (!bereit && this.bereit) g.ui.dropKey('marktkauf');
    this.bereit = bereit;
    // Ohne Angebot gibt es keinen Knopf. Den Grund schon beim Anhalten nennen.
    if (hier && !genug && !this.arm.has(hier.sec)) {
      this.arm.add(hier.sec);
      g.ui.toast(shopLocked(kontoStand(g.save?.wallet, g.money)) ? KAUF_TEXT.minus : KAUF_TEXT.kasse, 'bad', 'marktkauf');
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
    if (!o || this.gesprochen.has(o.sec) || !this.angebot(o.sec).length || !this.laut(o.sec)) return null;
    return o.d >= v * STIMME.reicht || v * 3.6 < PARK.kmh ? o.sec : null;
  }

  /**
   * Wozu das Studio nach der Ansage lotsen kann (LOTSE): { sec, was } mit was = 'rein' vor der Lücke, 'steht' neben ihr
   * (MARKT_STUDIO) oder 'gleich', solange der Augenblick dafür erst noch kommt. Sonst null.
   */
  lotse() {
    const { player } = this.g;
    const v = Math.abs(player.speed);
    const inSpur = player.x >= PARK.links && player.x <= PARK.rechts;
    const o = this.free() && inSpur ? this.ahead(v * LOTSE.frei + LOTSE.nah) : null;
    if (!o || !this.gesprochen.has(o.sec) || this.gelotst.has(o.sec) || !this.angebot(o.sec).length) return null;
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
    // (kamen die Sätze für die Orte mit Adams eigenem Einkauf gerade erst, tut es auch einer für alle)
    const { hier, vorn } = LADEN_STUDIO;
    return LADEN_ORTE[key] && !LADEN_ORTE[key].erdacht && hier.some((l) => this.frisch(l)) ? hier : vorn;
  }

  /** War dieser Satz des Studios eine Weile nicht dran (ANSAGE.sperre)? */
  frisch(satz) {
    return !(this.g.t - this.zuletzt.get(satz) < ANSAGE.sperre);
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
    if (!vorn && !frisch.length) this.gelotst.add(sec);
    if (!frisch.length) return;
    const vorlage = this.pick(frisch);
    const { ein } = LADEN_ARTEN[this.laden(sec)] ?? {};
    const t = LADEN_ORTE[places[sec.place].key]?.t[0];
    const satz = () => {
      const druck = g.touchUI ? 'tipp auf Einparken' : 'drück ' + tasteGesprochen('einparken', g.device);
      return fillTemplate(vorlage, { druck, Druck: druck[0].toUpperCase() + druck.slice(1), ein, t });
    };
    const weg = () => (this.wartet = false);
    const los = (text) => {
      weg();
      this.ansageText = text;
      (vorn ? this.gesprochen : this.gelotst).add(sec);
      this.zuletzt.set(vorlage, g.t);
    };
    this.ansageText = satz();
    this.wartet = true;
    if (!g.studio.hinweis(this.ansageText, { stale: warten, wortlaut: () => (gilt() ? satz() : null), los, weg })) weg();
  }

  /** Ein Druck beginnt die Szene. Der Kauf selbst wird erst am Tresen gebucht. */
  start({ sec, b }) {
    const g = this.g;
    const dinge = this.angebot(sec);
    if (!dinge.length) return null;
    this.done.add(sec);
    const laden = this.laden(sec);
    const ziehe = g.gags.fund.laden[laden];
    const damals = LADEN_ORTE[places[sec.place].key];
    const wahl = dinge.length > 1 ? this.wahl.plane(dinge, damals?.laden === laden ? damals.t : null, ziehe) : null;
    const what = wahl ? wahl.what : ziehe((e) => e === dinge[0]);
    const szene = szeneVon(laden, what);
    // (inhalt: was in der Scambetrugstüte ist, offen: seit wann sie offen ist)
    this.run = { sec, b, laden, what, wahl, szene, inhalt: szene.auspacken ? this.tuete.drin((e) => istZeit(e.zeit)) : null, offen: 0, place: places[sec.place], huette: g.world.town(sec).plan.markt.huetten[0], t0: g.t, phase: 'einparken', fahrt: parkfahrt(b, g.player.s, g.player.x), pose: {}, phaseT: g.t, i: 0, satz: null, geparkt: false, bezahlt: 0, chatT: Infinity, vor: this.danach(szene, GAGS.mitleid.vor), zeilen: 0, zuschauer: 0 };
    this.bereit = this.nebenLuecke = false;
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
    if (wahl) {
      const frage = wahl.auswahl.map((e, i) => (i + 1) + ') ' + e.t).join(' · ');
      g.ui.toast('🗳️ Was soll es werden? ' + frage, 'info', 'kaufwahl', null, { ...FRIST.angebot(this.run.fahrt.ein), sofort: true });
      // Nur in einer freien Lücke fragen. Die Stimmen im Chat warten nicht auf eine Ansage.
      if (wahl.frage && g.speech && !g.speech.busy && !g.speech.queue?.length) this.sag('adam', wahl.frage, 'chat');
    }
    return this.run;
  }

  phase(p) {
    const R = this.run;
    R.phase = p;
    R.phaseT = this.g.t;
    R.satz = null;
    if (p === 'rede') this.sag(...R.szene.rede[(R.i = 0)]);
    else if (p === 'zeigen') {
      this.sag('adam', R.szene.dazu, 'chat');
      if (R.inhalt) this.rufe(AUSPACKEN.rufe, () => this.tuete.davor().t);
    }
  }

  /**
   * wer ('adam' oder 'stand', wer dort verkauft; auch die Stimme heißt so, data.js VOICES) sagt text, mit Untertitel, zu: den Leuten am Stand oder den Zuschauern ('chat'), danach richten sich Blick und
   * Kamera. Reden noch andere aus, wartet der Satz auf sie (gesagt: höchstens KAUF.stumm).
   */
  sag(wer, text, zu = 'stand') {
    const g = this.g;
    const R = this.run;
    const S = { wer, text, zu, at: g.t, von: null, dur: 0 };
    S.los = (dur) => {
      if (S.von !== null) return;
      S.von = g.t;
      S.dur = dur;
      g.ui.adam(text, dur + KAUF.pause, wer === 'adam' ? MINI_ADAM : verkauft(R.laden));
    };
    R.satz = S;
    g.speech?.say?.(text, wer, { scene: true, wortlaut: () => (this.run === R && R.satz === S && S.von === null ? text : null), onStart: S.los });
  }

  /** Ist der Satz zu Ende gesprochen? */
  gesagt() {
    const g = this.g;
    const S = this.run.satz;
    if (S.von === null) {
      if (vorbei(g.t - S.at, KAUF.stumm)) {
        S.los(estimateSpeech(S.text, VOICES[S.wer].rate));
        g.speech?.withdraw?.(S.text);
      }
      return false;
    }
    const rest = S.von + S.dur - g.t;
    return rest <= -KAUF.laenger || (rest <= 0 && !g.speech?.pending?.(S.text));
  }

  // Die drei oder vier Stimmen ersetzen ebenso viele der ersten Drängler. Die letzte Stimme
  // fällt vor dem Stillstand. Das Ergebnis ist schon zu sehen, bevor das Gespräch am Tresen beginnt.
  abstimmen(R, t) {
    const w = R.wahl;
    const n = w.stimmen.length;
    // Eine Sekunde zwischen den Stimmen. Damit bleibt der dichte Auftakt
    // auch bei langem Vorrollen erhalten. Bei drei Stimmen folgt der vierte
    // Ruf 0,4 s nach dem Einparken, also 4,4 s nach der ersten Stimme.
    const erste = R.fahrt.ein - 2 - (n - 1);
    while (w.i < n && t >= erste + w.i) {
      // Auch zwei aufeinanderfolgende Nummern können denselben Nick ergeben.
      let name = viewerNameAt(this.n++);
      while (w.nicks.has(name.toLowerCase())) name = viewerNameAt(this.n++);
      w.nicks.add(name.toLowerCase());
      this.g.chat(w.stimmen[w.i++], name);
      R.zeilen++;
    }
    if (!w.fertig && t >= R.fahrt.ein - 1) {
      w.fertig = true;
      const text = '🗳️ Nr. ' + w.nummer + ' gewinnt · ' + R.what.t + ' · 2 von ' + n + ' Stimmen';
      this.g.ui.toast(text, 'good', 'kaufwahl', null, { ...FRIST.jetzt, sofort: true });
    }
  }

  /** Wie an der Säule folgen Tacho, Räder, Rückfahrlicht und Kamera dem Wagen der Szene. */
  rangieren(R, t) {
    const g = this.g;
    const p = g.player;
    const rein = R.phase === 'einparken';
    if (rein && R.wahl) this.abstimmen(R, t);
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
      R.chatT = g.t + (R.zeilen < DRAENGELN.auftakt ? DRAENGELN.ab : DRAENGELN.alle[0]);
      this.phase('aus');
      // Einmal je Stream fällt dem Chat der Karton auf, am Kaugummiautomaten oder hier.
      if (g.kaugummi && !g.kaugummi.kartonSaid) {
        g.kaugummi.kartonSaid = true;
        g.later(2.2, () => this.say(this.pick(KG_TEXT.karton)));
      }
    } else if (!rein && t >= f.aus) this.finish();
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
    else if (R.phase === 'aus') {
      if (vorbei(t, KAUF.aus)) this.phase('rede');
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
    R.bezahlt = g.gags.kaufe(R.laden, R.what, R.sec);
    g.gags.mitleid.next = g.t + MITLEID.gap;
    const hier = [...this.danach(R.szene, R.laden === MARKT ? MARKT_KAUF : GAGS.mitleid.laden), ...this.danach(R.szene, GAGS.mitleid.chat)];
    // (in den Läden sagt manche Szene schon, was sonst im Chat stünde: Dann hat sie dafür eine eigene Zeile)
    g.gags.jubel({ ...R.what, c: R.szene.c ?? R.what.c }, (l) => hier.includes(l), R.inhalt ? AUSPACKEN.jubel : 0);
  }

  /** Was der Chat aus liste zu dem Einkauf schreiben kann, ohne einen Satz dieser Szene zu wiederholen. */
  danach(szene, liste) {
    const saetze = [...szene.rede.map(([, text]) => text), szene.dazu];
    return liste.filter((l) => !doppelt(l, saetze));
  }

  /** Mini Adam ist wieder eingestiegen: Der Wagen darf weiter. */
  finish() {
    const g = this.g;
    g.zuwachs?.('Mitleidskauf', this.run.zuschauer);
    this.run = null;
    g.world.release();
    g.szeneTon?.();
    // was OMI in der Szene sagen wollte, sagt sie jetzt
    g.sayHeld?.();
  }

  /** Der Stream endet mitten im Einkauf: Bezahlt ist, was bezahlt ist. */
  cutShort() {
    if (this.run) {
      if (this.run.wahl) this.g.ui.dropKey('kaufwahl');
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
