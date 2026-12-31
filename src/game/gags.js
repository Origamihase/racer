// Running Gags aus dem Stream des Eigentümers vom 21.11.2026 (Herr Schönnbrun, Bezahlschranke, Verein, Code ADAM,
// Tracker, Paketsuche, „Schade Schokolade“, Mitleidskauf, Mysteryboxen): reine Regeln, ohne Grafik und ohne DOM.
//
// Der Zufall der Gags ist ein eigener (mulberry32, je Stream neu gesät): Ein Gag zieht nie aus Math.random, schreibt
// seine Zeilen direkt in den Chat (nie über Game.chat oder Game.bot – die würfeln Namen oder schieben die Uhr des
// Chats) und rührt Geld und Stimmung nur an, wo die Welt mitspielt (Schranke, Laden). So verläuft ein Stream mit den
// Gags genauso wie ohne sie – die Prüfstände mit festem Zufall (journey-, geld-, ansagen-test) bleiben, wie sie sind.
// Was in der Mysterybox, im Paket und im Laden steckt (data-funde.js), zieht ein Stapel aus dem eigenen Bereich
// 'fundstuecke' (zufall.js): Jedes Fundstück kommt einmal dran, bevor sich eines wiederholt.
import { BOTS, SCHOENNBRUN, GAGS, viewerNameAt, fillTemplate, canBuy } from '../data.js';
import { OHNE_MITLEIDSKAUF } from '../data-erlebnisse.js';
import { MARKT_KAUF } from '../data-weihnachtsmarkt.js';
import { fmtCent, fmtNum, kontoStand } from '../util.js';
import { istInsel } from '../ortsform.js';
import { folge, stapel, verteilt, zufall } from '../zufall.js';
import { schrankeOf } from '../world/xxl/schranke.js';
import { gradAmOrt } from '../world/temperatur.js';
import { places } from '../map/graph.js';
import { STREET, isModellstadt } from '../world/kit/layout.js';
import { ModellstadtChat } from './modellstadtchat.js';
import { Schilderjagd } from './schilderjagd.js';
import { istZeit } from './festzeit.js';
import { LaFamila } from './lafamila.js';
import { WARM_AB } from './zustand.js';

// Beim Halt vor einem Laden und beim Einparken am Platz gilt dieselbe Temperatur
// wie für das Straßencafé. Vor der Ziehung filtern, damit nichts aus dem Stapel fällt.
export function angebotAmOrt(dinge, kalender, ort) {
  if (!kalender || !ort || !dinge.some((e) => e.eis) || Math.round(gradAmOrt(kalender, ort)) >= WARM_AB) return dinge;
  return dinge.filter((e) => !e.eis);
}

/**
 * Die Bezahlschranke (world/xxl/schranke.js): Erst nach first Sekunden Stream, danach frühestens gap Sekunden nach der
 * letzten, spielt eine Schranke mit der Wahrscheinlichkeit play (sonst steht sie offen). Gewählt wird sie, solange
 * sie noch mehr als look Meter … (Zahlweg + room) voraus liegt; der Chat zahlt, sobald sie näher ist als near Meter
 * oder ahead Sekunden Fahrt, pay Sekunden später fällt die Münze und der Arm öffnet in open Sekunden – lange bevor
 * der Wagen dort ist (ahead > pay + open). Ohne Schranken in der Welt (world.gate fehlt, die Prüfstände) gibt es sie nicht.
 */
export const GATE = { first: 45, gap: 240, play: 0.75, look: 600, room: 30, near: 170, ahead: 5, pay: 0.8, open: 1.2, keep: 40 };

/**
 * Der Verein (GAGS.verein): gegründet found Sekunden nach Streambeginn, danach tritt alle join Sekunden jemand bei. In
 * einer Szene (Folge, Ladestopp) wartet der nächste Beitritt wait Sekunden. Der Eigentümer, 19.12.2026: „60
 * Vereinssprüche pro Stunde sind verrückt. Mach maximal 2 pro Stunde.“ – bis dahin trat alle 35 bis 90 Sekunden jemand
 * bei (bei guter Stimmung öfter), und der Chat lästerte dazu; jetzt sind es höchstens zwei Vereins-Momente je Stunde
 * (Gründung oder Beitritt: „!beitreten“ und James' Willkommen), ohne Lästerei.
 */
export const VEREIN = { found: [70, 110], join: [1800, 2100], wait: 4 };

/**
 * „Nur mit Code ADAM“ (GAGS.code): Der Chat erinnert erstmals nach first, dann alle every Sekunden an den Code (in
 * einer Szene fällt die Erinnerung aus); reply: so oft antwortet jemand.
 */
export const CODE = { first: [150, 260], every: [180, 360], reply: 0.35 };

/**
 * Tracker (GAGS.tracker): Der Geo-Tracker meldet einen Ort, sobald er höchstens near Meter voraus auf dem Weg liegt –
 * mit der Wahrscheinlichkeit geo, frühestens gap Sekunden nach der letzten Meldung; das Glotzometer nennt die
 * Zuschauerzahl erstmals nach first, dann alle every Sekunden. Beide nur außerhalb der Szenen.
 */
export const TRACKER = { near: 1200, geo: 0.7, gap: 90, first: [200, 320], every: [240, 420] };

/**
 * Die Paketsuche (GAGS.paket): angekündigt nach first, jeder weitere Schritt step Sekunden später (in einer Szene oder
 * wenn ein Schritt gerade nicht stimmt, wait Sekunden später); in der Packstation liegt das Paket keep Sekunden, dann
 * geht es zurück; again Sekunden nach Abholung oder Rücksendung kommt das nächste. leid: so oft leidet der Chat mit.
 */
export const PAKET = { first: [300, 540], step: [120, 240], wait: 5, keep: 900, again: [900, 1500], leid: 0.6 };

/**
 * „Schade Schokolade“ (GAGS.schade): Geht etwas schief (Game: Ausfahrt verpasst, Bieterfenster bleibt leer, Rempler,
 * Blitzer), tröstet der Chat mit der Wahrscheinlichkeit chance, delay Sekunden später – höchstens alle gap Sekunden.
 */
export const SCHADE = { chance: 0.6, gap: 25, delay: [1.4, 2.8] };

/**
 * Mitleidskauf (GAGS.mitleid): Steht der Wagen in einem Ort ohne Szene stand Sekunden lang (unter kmh), und liegt rechts
 * ein kleiner Laden (GAGS.mitleid.laeden) höchstens reach Meter vor oder hinter ihm, kauft Mini Adam dort ein – in
 * jedem Ort einmal, höchstens alle gap Sekunden, nur mit genug Geld in der Kasse. Rechts: hinter side (x der Straße).
 * Neben dem Weihnachtsmarkt oder dem Laden an der Parklücke kauft er nicht von selbst: Dort gibt es den Einkauf als Szene
 * (marktkauf.js). Auch neben
 * einem Kaugummiautomaten nicht: Dort wartet Automaten-TV (kaugummi.js). szene: So viele Meter hinter der Parklücke und
 * vor dem Automaten auch noch nicht, denn mancher hält zu früh oder rollt vorbei und will dann noch dorthin. bilanz: So
 * lange nach dem Kauf steht am Rand, wie viele Zuschauer er gebracht hat (wie nach dem Ruf bei BrunnenTV).
 */
export const MITLEID = { stand: 1.5, kmh: 1, reach: 9, gap: 45, szene: 15, bilanz: 4.6, side: STREET.curbR + STREET.pave - 0.5 };

/**
 * Mysterybox (GAGS.mystery): erstmals nach first, dann alle every Sekunden schenkt jemand eine (in einer Szene wait
 * Sekunden später, steht oben am Rand gerade ein Hinweis, retry Sekunden später: Sie kommt sofort dorthin; James nennt
 * den Schenker im Chat). Am Rand oben wackelt sie shake Sekunden und springt dann auf (style.css .mystery-*), einen
 * Witz erzählt der Schenker witz Sekunden später. Der Hinweis steht show Sekunden – wartet ein anderer, bleibt das
 * Ausgepackte noch read Sekunden zu lesen (ui.js hold). Löst Dringendes sie vor dem Aufspringen ab, kommt dieselbe Box
 * noch einmal.
 */
export const MYSTERY = { first: [240, 420], every: [480, 840], wait: 10, retry: 1, shake: 1.6, witz: 0.6, read: 2.4, show: 5.5 };

const FUNDE = zufall('fundstuecke');
/** Weihnachtskugel und Adventskalender liegen nur im Advent im Paket (data-funde.js zeit). */
const jetzt = (e) => istZeit(e.zeit);
/** Der Weihnachtsmarkt unter den Läden (data-funde.js LAEDEN): kein Baustein, sondern der ganze Brunnenplatz. */
export const MARKT = 'weihnachtsmarkt';
/** Eine Ortsdurchfahrt unter denen, in denen er schon eingekauft hat (mitleid.towns). */
const ortKey = (sec) => sec.place + '@' + Math.round(sec.s0);

export class StreamGags {
  /** game: das Spiel (ui, later, t, …); reset() sät den Zufall neu und setzt alle Gags zurück. on = false schaltet alle ab. */
  constructor(game) {
    this.g = game;
    this.on = true;
    // was der Chat in der SkylineTV-LIVE-Stadt zu ihren Szenen und Straßenschildern sagt (eigene Folge)
    this.modell = new ModellstadtChat(game);
    // die Jagd nach dem Deppenapostroph auf den Ladenschildern (eigene Folge)
    this.jagd = new Schilderjagd(game);
    // Die Großfamilie in Gifhorn und ihr Hausmeister, in den anderen Orten die Frage danach (eigene Folge)
    this.famila = new LaFamila(game);
    this.fund = {
      box: stapel(FUNDE, GAGS.mystery.inhalt),
      witz: stapel(FUNDE, GAGS.mystery.witze),
      danach: stapel(FUNDE, GAGS.mystery.danach),
      paket: stapel(FUNDE, GAGS.paket.inhalt),
      laden: Object.fromEntries(Object.entries(GAGS.mitleid.laeden).map(([laden, [, dinge]]) => [laden, stapel(FUNDE, dinge)])),
      ruf: stapel(FUNDE, GAGS.mitleid.ruf),
      jubel: stapel(FUNDE, [...GAGS.mitleid.chat, ...GAGS.mitleid.laden, ...MARKT_KAUF]),
    };
    this.reset(1);
  }

  reset(seed) {
    this.rnd = folge(seed >>> 0);
    this.modell.reset((seed ^ 0x3187) >>> 0);
    this.jagd.reset((seed ^ 0x2e95) >>> 0);
    this.famila.reset((seed ^ 0x6b41) >>> 0);
    // Bezahlschranke: die gerade gespielte, die nächste frühestens um gateT, entschieden ist über jede nur einmal
    this.gate = null;
    this.gateT = GATE.first;
    this.gatesSeen = new Set();
    this.gatesPaid = 0;
    // Verein: gegründet?, wann es weitergeht (Gründung, dann der nächste Beitritt), die Mitglieder (in der Reihenfolge
    // des Beitritts)
    this.verein = { founded: false, due: this.between(...VEREIN.found), members: [] };
    this.codeT = this.between(...CODE.first);
    // Tracker: der zuletzt gemeldete Ort, wann der Geo-Tracker wieder darf, wann das Glotzometer dran ist
    this.trackedKey = null;
    this.geoT = 0;
    this.glotzT = this.between(...TRACKER.first);
    // Paketsuche: der nächste Schritt (−1: noch keine Sendung), wann; die Packstation ({ place, name }); der Ort, in
    // dem der Wagen zuletzt war (dort ist das Paket dann gerade); abgeholt in einer Folge, gemeldet nach ihr
    this.paket = { step: 0, due: this.between(...PAKET.first), pack: null, picked: false, n: 0 };
    this.lastTown = null;
    this.schadeT = 0;
    // Mitleidskäufe: Anzahl, Summe, wie lange der Wagen schon steht, die Orte mit Kauf, wann wieder
    this.mitleid = { n: 0, sum: 0, still: 0, towns: new Set(), next: 0 };
    // Mysteryboxen: wann die nächste kommt, wie viele es gab, eine noch ungeöffnete (unbox)
    this.boxT = this.between(...MYSTERY.first);
    this.boxes = 0;
    this.unopened = null;
  }

  /**
   * Was Abrechnung und Abspann von den Gags wissen (Game.end): { verein: { name, members } | null, mitleid: { n, sum },
   * deppen: { n, alle } (gefundene Deppenapostrophe), frequenzen: { n } (so oft gelöscht, lafamila.js) }.
   */
  report() {
    const V = this.verein;
    const M = this.mitleid;
    return { verein: V.founded ? { name: GAGS.verein.name, members: V.members.slice() } : null, mitleid: { n: M.n, sum: Math.round(M.sum * 100) / 100 }, deppen: this.jagd.report(), frequenzen: this.famila.report() };
  }

  /** Einmal je Bild (Game.update), dt: Sekunden seit dem letzten. */
  update(dt) {
    if (!this.on) return;
    if (this.g.world.gate) this.updateGate();
    // (hat der Hausmeister der Großfamilie seinen Auftritt, warten die anderen, lafamila.js)
    if (!this.famila.laeuft) {
      this.updateVerein();
      this.updateCode();
      this.updateTracker();
      this.updatePaket();
      this.updateMystery();
    }
    if (this.g.world.town) {
      this.updateMitleid(dt);
      this.modell.update();
      // (über zwei Dinge auf einmal redet der Chat nicht: erst der Hausmeister, dann wieder die Ladenschilder)
      this.jagd.update(!this.famila.szene);
      this.famila.update(this.g.t >= this.jagd.redet);
    }
  }

  /** Mini Adam hupt: Galt es dem Hausmeister der Großfamilie (lafamila.js) oder einem falschen Ladenschild (schilderjagd.js)? */
  honk() {
    return this.on && (this.famila.honk() || this.jagd.honk());
  }

  /** Einer aus dem Chat hupt per Fernsteuerung: Das stört höchstens den Hausmeister der Großfamilie in seinem Transporter. */
  fernHupe() {
    return this.on && this.famila.stoert(true);
  }

  /** Wartet einer dieser Gags gerade auf die Hupe? Dann nimmt sie ihm kein Wettangebot weg (wetten.js). */
  hupeOffen() {
    return this.on && (this.famila.hupeOffen() || this.jagd.hupeOffen());
  }

  /** Eine Zeile eines Vorrats, die gerade stimmt (FACTS über Game.fits), ohne Stichwort; '' wenn keine passt. */
  line(pool, vars = {}) {
    const fits = pool.filter((l) => this.g.fits(l));
    if (!fits.length) return '';
    const l = this.pick(fits);
    return fillTemplate(l.charCodeAt(0) === 91 ? l.slice(l.indexOf(']') + 2) : l, vars);
  }

  /**
   * Der nächste Ort voraus auf dem Weg, höchstens TRACKER.near Meter entfernt: { sec, name, d } oder null. Im Zielort
   * keiner, bis der Brunnen erreicht ist und der Wagen dort gehalten hat: Was dahinter liegt, kommt nicht gleich, und das
   * nächste Gebot führt vielleicht ganz woandershin. (Code-Audit 11 R72-A2, 23.12.2026: Mini Adam bremste am Brunnen in
   * Valletta, und der Chat schrieb „Mein Geo-Tracker meldet: Mdina kommt gleich 👀“)
   */
  nextTown() {
    const nv = this.g.navi;
    const trip = this.g.world.trip();
    // (Prüfstände mit einer Fahrt ohne Abschnitte: kein Ort)
    if (!trip || !trip.cur || nv.stopping || nv.inTown) return null;
    const s = this.g.player.s;
    for (const sec of trip.cur.sections) {
      if (sec.kind !== 'stadt' || sec.s0 <= s) continue;
      return sec.s0 - s <= TRACKER.near && places[sec.place] ? { sec, name: places[sec.place].name, d: sec.s0 - s } : null;
    }
    return null;
  }

  // --- Zufall der Gags ------------------------------------------------------------------------------------------
  pick(list) {
    return list[Math.floor(this.rnd() * list.length)];
  }

  chance(p) {
    return this.rnd() < p;
  }

  between(a, b) {
    return a + (b - a) * this.rnd();
  }

  /** Ein Zuschauername aus der festen Folge der Namen (data.js viewerNameAt), gewählt mit dem Zufall der Gags. */
  name() {
    return viewerNameAt(Math.floor(this.rnd() * 997));
  }

  // --- Chat --------------------------------------------------------------------------------------------------------
  /**
   * Eine Zeile im Chat (fertig ausgefüllt), von name; gag markiert sie für die Prüfstände (die Oberfläche übergeht es).
   * Auch sie merkt sich der Chat, damit er dasselbe nicht gleich noch einmal erzählt (erzaehlt.js; R83-A51, 31.12.2026).
   */
  say(text, name = this.name()) {
    this.g.gefallen?.(text);
    this.g.ui.chat({ name, text, gag: true });
  }

  /** Bot James (Finanz-Bot) meldet etwas. */
  james(text) {
    const b = BOTS.james;
    this.g.ui.chat({ name: b.name, text, bot: 'james', icon: b.icon, gag: true });
  }

  /** In delay Sekunden Spielzeit (Game.later: dieselbe Warteschlange wie alles andere). */
  later(delay, fn) {
    this.g.later(delay, fn);
  }

  // --- 1. Herr Schönnbrun ------------------------------------------------------------------------------------------
  /** BrunnenTV: Kaum ist die Folge auf Sendung, grüßt der Chat Herrn Schönnbrun mit Namen – ein, zwei Zuschauer. */
  tvGreet() {
    if (!this.on) return;
    const lines = SCHOENNBRUN.gruss.slice();
    const n = this.chance(0.45) ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const k = Math.floor(this.rnd() * lines.length);
      const text = lines.splice(k, 1)[0];
      const name = this.name();
      this.later(0.4 + i * this.between(0.7, 1.3), () => this.say(text, name));
    }
  }

  // --- 2. Bezahlschranke ---------------------------------------------------------------------------------------------
  updateGate() {
    const g = this.g;
    const trip = g.world.trip();
    const s = g.player.s;
    const near = Math.max(GATE.near, GATE.ahead * Math.max(0, g.player.speed));
    const gt = this.gate;
    if (gt) {
      // zu, bis die Münze fällt, dann öffnet der Arm; vorbei (oder nicht mehr auf dem Weg): sie bleibt offen stehen
      g.world.gate(gt.sec, gt.openAt === Infinity ? 0 : (g.t - gt.openAt) / GATE.open);
      if (s > gt.s + GATE.keep || !trip.cur.sections.includes(gt.sec)) {
        g.world.gate(gt.sec, 1);
        this.gate = null;
      } else if (!gt.paid && (gt.s - s < near || this.vorSchrankenstau(gt, s))) this.payGate(gt);
      return;
    }
    if (g.t < this.gateT || g.tv || g.charging || g.automat) return;
    for (const sec of trip.cur.sections) {
      const sc = sec.s1 > s ? schrankeOf(sec) : null;
      if (!sc || sc.s - s > GATE.look) continue;
      const key = sec.place + '@' + Math.round(sec.s0);
      if (this.gatesSeen.has(key) || sc.s - s < near + GATE.room) continue;
      this.gatesSeen.add(key);
      if (!this.chance(GATE.play)) continue;
      // Die Sperrfrist kann enden, während ein Mitfahrer schon an der Schranke ist. Nach dem Los auslassen,
      // wenn einer noch unter dem Arm ist oder nicht mehr mit 4 m/s², 1 s Vorlauf und seiner Standlücke hält.
      if (g.traffic?.cars?.some((c) => c.weg && c.s - c.len / 2 <= sc.s &&
        sc.s - c.s - c.len / 2 <= c.speed * c.speed / 8 + c.speed + c.f.s0)) continue;
      this.gate = { sec, s: sc.s, paid: false, openAt: Infinity };
      this.gateT = g.t + GATE.gap;
      g.world.gate(sec, 0);
      return;
    }
  }

  // Bleibt die Kolonne bis vor den Zahlbereich stehen, zahlt der Chat schon am Stauende.
  vorSchrankenstau(gt, s) {
    const g = this.g;
    if (Math.abs(g.player.speed) > 2 || !g.traffic?.cars?.length) return false;
    const reihe = g.traffic.cars.filter((c) => c.weg && !c.halt && c.speed < 0.3 && c.s > s && c.s < gt.s);
    reihe.sort((a, b) => b.s - a.s);
    let von = gt.s;
    for (const c of reihe) {
      if (von - c.s >= GATE.room) return false;
      von = c.s;
    }
    return von - s < GATE.room;
  }

  /** Der Chat sieht die Schranke: Spam, einer zahlt (James meldet es), die Schranke öffnet, OMI kommentiert. */
  payGate(gt) {
    gt.paid = true;
    const g = this.g;
    const S = GAGS.schranke;
    const spam = S.spam.slice();
    const n = this.chance(0.5) ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const text = spam.splice(Math.floor(this.rnd() * spam.length), 1)[0];
      const name = this.name();
      this.later(i * this.between(0.25, 0.45), () => this.say(text, name));
    }
    const name = this.name();
    const amount = this.pick(S.betrag);
    // (gezahlt wird, wenn die Schranke öffnet – endet der Stream davor, zahlt niemand: kein laterGeld, Game.laterGeld)
    this.later(GATE.pay, () => {
      gt.openAt = g.t;
      this.gatesPaid++;
      g.donate(name, amount, 'die Bezahlschranke', { line: fillTemplate(S.james, { name, betrag: fmtCent(amount) }) });
    });
    this.later(GATE.pay + GATE.open + 0.6, () => g.say(S.omi, 'happy', { priority: false }));
  }

  // --- 3. Der Verein -------------------------------------------------------------------------------------------------
  updateVerein() {
    const g = this.g;
    const V = this.verein;
    if (g.t < V.due) return;
    if (g.tv || g.charging || g.automat) {
      V.due = g.t + VEREIN.wait;
      return;
    }
    const G = GAGS.verein;
    V.due = g.t + this.between(...VEREIN.join);
    if (!V.founded) {
      V.founded = true;
      this.james(G.gruendung);
      return;
    }
    let name = this.name();
    for (let i = 0; i < 4 && V.members.includes(name); i++) name = this.name();
    this.say(this.pick(G.beitreten), name);
    const hello = this.pick(G.willkommen);
    this.later(this.between(1.1, 1.8), () => {
      if (!V.members.includes(name)) V.members.push(name);
      this.james(fillTemplate(hello, { name }));
    });
  }

  // --- 4. Nur mit Code ADAM ------------------------------------------------------------------------------------------
  updateCode() {
    const g = this.g;
    if (g.t < this.codeT) return;
    this.codeT = g.t + this.between(...CODE.every);
    if (g.tv || g.charging || g.automat) return;
    const C = GAGS.code;
    this.say(this.pick(C.chat));
    if (this.chance(CODE.reply)) {
      const text = this.pick(C.antwort);
      const name = this.name();
      this.later(this.between(1.2, 2.6), () => this.say(text, name));
    }
  }

  // --- 5. Geo-Tracker und Glotzometer ---------------------------------------------------------------------------------
  updateTracker() {
    const g = this.g;
    const T = GAGS.tracker;
    const scene = g.tv || g.charging || g.automat;
    const next = this.nextTown();
    const key = next ? next.sec.place + '@' + Math.round(next.sec.s0) : null;
    if (key && key !== this.trackedKey) {
      this.trackedKey = key;
      if (!scene && g.t >= this.geoT && this.chance(TRACKER.geo)) {
        // gap zählt von Zeile zu Zeile: Die Zeile kommt erst nach der Verzögerung, also auch die Sperre um die
        // längste Verzögerung länger (sonst konnten zwei Meldungen 1,6 s zu dicht kommen)
        this.geoT = g.t + TRACKER.gap + 2.2;
        const name = this.name();
        const pick = this.rnd();
        // gesagt wird, was im Moment der Zeile stimmt (der Ort kann inzwischen erreicht sein: dann nichts)
        this.later(this.between(0.6, 2.2), () => {
          const now = this.nextTown();
          const fits = (now && istInsel(now.name) ? T.insel : T.geo).filter((l) => g.fits(l));
          if (now && fits.length) this.say(fillTemplate(fits[Math.floor(pick * fits.length)].replace(/^\[[^\]]*\] /, ''), { ort: now.name }), name);
        });
      }
    }
    if (g.t < this.glotzT) return;
    this.glotzT = g.t + this.between(...TRACKER.every);
    if (scene) return;
    const text = this.line(T.glotz, { n: fmtNum(Math.round(g.viewers)) });
    if (text) this.say(text);
  }

  // --- 6. Das Leid mit der Paketsuche --------------------------------------------------------------------------------
  /**
   * Ein Ort für das Paket: ein echter Ort der Karte (big: eine Großstadt für das Paketzentrum), nie der, in dem er ist –
   * und nie die erträumte SkylineTV-LIVE-Stadt (Paketzentren gibt es dort nicht).
   */
  somewhere(big = false) {
    const here = this.g.world.trip().section;
    const list = places.filter((p) => (!big || p.pop >= 100000) && p.i !== here.place && !isModellstadt(p));
    return list[Math.floor(this.rnd() * list.length)];
  }

  updatePaket() {
    const g = this.g;
    const P = this.paket;
    const G = GAGS.paket;
    const sec = g.world.trip().section;
    if (sec.kind === 'stadt' && places[sec.place]) this.lastTown = places[sec.place];
    // abgeholt: in einer Folge am Ort der Packstation; gemeldet, sobald die Folge vorbei ist
    if (P.pack && g.tv && g.tv.place === P.pack.place) P.picked = true;
    if (P.picked && !g.tv) {
      const drin = this.fund.paket(jetzt);
      this.james(fillTemplate(G.abgeholt, { stadt: P.pack.name, inhalt: drin.t }));
      // erst der Jubel, dann sagt jemand etwas zu genau diesem Geschenk
      let t = 0;
      for (const text of [this.pick(G.jubel), drin.c]) {
        if (!text) continue;
        const name = this.name();
        this.later((t += this.between(1, 2)), () => this.say(text, name));
      }
      P.n++;
      Object.assign(P, { step: 0, due: g.t + this.between(...PAKET.again), pack: null, picked: false });
      return;
    }
    if (g.t < P.due) return;
    if (g.tv || g.charging || g.automat) {
      P.due = g.t + PAKET.wait;
      return;
    }
    if (P.pack) {
      // zu lange in der Packstation: zurück an den Absender, später eine neue Sendung
      this.say(G.zurueck, G.fuchs);
      Object.assign(P, { step: 0, due: g.t + this.between(...PAKET.again), pack: null });
      return;
    }
    let text = G.schritte[P.step];
    if (!g.fits(text)) {
      P.due = g.t + PAKET.wait;
      return;
    }
    text = text.replace(/^\[[^\]]*\] /, '');
    if (P.step === 1) text = fillTemplate(text, { stadt: this.somewhere(true).name });
    // das Paket ist immer dort, wo der Wagen gerade war
    if (P.step === 2) text = fillTemplate(text, { stadt: (this.lastTown && this.lastTown.i !== sec.place ? this.lastTown : this.somewhere()).name });
    if (P.step === 4) {
      // die Packstation steht am Navi-Ziel (ohne Ziel: irgendwo), nie in dem Ort, durch den der Wagen gerade fährt (am
      // Ziel angekommen, ehe das nächste gewählt ist: dann etwas später)
      const t = g.navi?.target;
      if (t && sec.kind === 'stadt' && sec.place === t.place) {
        P.due = g.t + PAKET.wait;
        return;
      }
      P.pack = t ? { place: t.place, name: t.name } : (({ i, name }) => ({ place: i, name }))(this.somewhere());
      text = fillTemplate(text, { stadt: P.pack.name });
    }
    this.say(text, G.fuchs);
    P.due = g.t + (P.step === 4 ? PAKET.keep : this.between(...PAKET.step));
    P.step++;
    if (this.chance(PAKET.leid)) {
      const leid = this.pick(G.leid);
      const name = this.name();
      this.later(this.between(1.2, 3), () => this.say(leid, name));
    }
  }

  // --- 7. Schade Schokolade ------------------------------------------------------------------------------------------
  /**
   * Etwas ist schiefgegangen (kind: ausfahrt, fenster, rempler, blitzer): vielleicht tröstet der Chat – nach einem leeren
   * Bieterfenster nur, solange noch niemand bietet (Code-Audit 11 R70-A19: Der Trost kam in derselben Sekunde wie das Gebot).
   */
  fail(kind) {
    const g = this.g;
    if (!this.on || g.t < this.schadeT || !this.chance(SCHADE.chance)) return;
    this.schadeT = g.t + SCHADE.gap;
    const text = this.pick(GAGS.schade);
    const name = this.name();
    this.later(this.between(...SCHADE.delay), () => {
      if (kind !== 'fenster' || g.auction.phase === 'fenster') this.say(text, name);
    });
  }

  // --- 8. Mitleidskauf -----------------------------------------------------------------------------------------------
  /**
   * Der nächste kleine Laden rechts neben dem Wagen in der Ortsdurchfahrt sec (Plan des Orts, x wie die Straße, z = −u),
   * sein Schlüssel in GAGS.mitleid.laeden, oder null. Ein Haus heißt im Plan nach Laden und Bauweise des Orts, etwa
   * „shopBakery@fachwerk“ (kit/layout.js reg). (Bis zum 24.12.2026 zählte nur der bloße Name: In 303 von 427 Orten gab es
   * deshalb keinen einzigen Mitleidskauf.) An der Parklücke hinter dem Brunnen (plan.markt: Weihnachtsmarkt oder Laden)
   * keiner: Dort wartet die Szene (marktkauf.js).
   */
  shopAt(sec, u) {
    const plan = this.g.world.town(sec)?.plan;
    if (!plan) return null;
    const { markt } = plan;
    if (markt?.huetten.length && u >= markt.u0 && u <= Math.max(markt.u1, (markt.bucht?.u1 ?? 0) + MITLEID.szene)) return null;
    let [shop, nah] = [null, MITLEID.reach];
    for (const it of plan.items) {
      const d = Math.abs(-it.z - u);
      if (it.x <= MITLEID.side || d > nah) continue;
      const [laden] = it.name.split('@');
      if (GAGS.mitleid.laeden[laden]) [shop, nah] = [laden, d];
    }
    return shop;
  }

  /**
   * Was es im Laden shop des Orts place für Mini Adam gibt: Hat Adam selbst dort etwas gefunden (e.ort), dann nur das. Sonst
   * nichts, was es nur anderswo gab. Am Weihnachtsmarkt stammt jedes Ding von einem bestimmten Markt: Liegen dort weniger als
   * drei von hier, kommen die von den anderen Märkten dazu, sonst gäbe es im Menü nichts zu wählen (hiesig: was davon von hier
   * ist, steht immer mit darin).
   */
  angebot(shop, place) {
    const dinge = GAGS.mitleid.laeden[shop][1];
    const vonHier = this.hiesig(shop, place);
    const ueberall = dinge.filter((e) => !e.ort);
    const auswahl = shop === MARKT ? (vonHier.length > 2 ? vonHier : dinge) : vonHier.length ? vonHier : ueberall;
    return angebotAmOrt(auswahl, this.g.kalender, places[place]);
  }

  /** Was Adam im Ort place selbst in so einem Laden gefunden hat. */
  hiesig(shop, place) {
    return GAGS.mitleid.laeden[shop][1].filter((e) => e.ort === places[place]?.key);
  }

  /** Was es dort höchstens kostet: so viel wie damals, sonst der höchste Preis des Ladens. */
  preisHoechstens(shop, e) {
    return e.preis ?? GAGS.mitleid.laeden[shop][2][1];
  }

  /**
   * Reicht das Geld? Bezahlt wird aus der Kasse des Streams, und im Minus kauft Mini Adam nichts (data.js canBuy: das
   * gespeicherte Guthaben samt der Kasse dieses Streams, wie es die Abrechnung buchen würde).
   */
  kannZahlen(preis) {
    const g = this.g;
    return kontoStand(0, g.money) >= preis && canBuy(kontoStand(g.save?.wallet, g.money), preis);
  }

  updateMitleid(dt) {
    const g = this.g;
    const M = this.mitleid;
    // (nach Automaten-TV fährt er erst einmal weiter: Der Chat soll das eine feiern, bevor das Nächste kommt)
    if (g.automat) M.next = g.t + MITLEID.gap;
    if (g.player.kmh >= MITLEID.kmh || g.tv || g.charging || g.automat || g.halt || g.navi.stopping || g.world.stopping()) {
      M.still = 0;
      return;
    }
    M.still += dt;
    if (M.still < MITLEID.stand || g.t < M.next) return;
    const sec = g.world.trip().section;
    if (sec.kind !== 'stadt' || OHNE_MITLEIDSKAUF.has(places[sec.place]?.key) || M.towns.has(ortKey(sec)) || g.kaugummi?.ahead?.(MITLEID.szene)) return;
    const shop = this.shopAt(sec, g.player.s - sec.s0);
    if (!shop) return;
    const dinge = this.angebot(shop, sec.place);
    M.next = g.t + MITLEID.gap;
    // Das Geld muss für das Teuerste reichen, bevor er etwas aussucht, sonst wäre ein Fundstück weg, das niemand gesehen
    // hat. Der Ort zählt erst, wenn er gekauft hat
    if (!this.kannZahlen(Math.max(...dinge.map((e) => this.preisHoechstens(shop, e))))) return;
    const what = this.fund.laden[shop]((e) => dinge.includes(e));
    const vorher = g.viewers;
    this.kaufe(shop, what, sec);
    this.jubel(what, (l) => !MARKT_KAUF.includes(l));
    // (läuft dann schon eine Szene, gehört der Rand ihr)
    this.later(MITLEID.bilanz, () => {
      if (!g.tv && !g.charging && !g.automat) g.zuwachs?.('Mitleidskauf', vorher);
    });
  }

  /**
   * Der Chat feiert den Kauf von what wie den Ruf „Schöner Brunnen!“ (Game.brunnenCall): Zuerst sagt jemand etwas zu genau
   * diesem Ding, dann rufen es zwei aus, und fünf jubeln. passt(zeile): Stimmt sie hier (im Laden nichts vom
   * Weihnachtsmarkt und umgekehrt)? spaeter: um so viele Sekunden kommt der Jubel später (dazwischen packt Mini Adam noch
   * aus, marktkauf.js).
   */
  jubel(what, passt, spaeter = 0) {
    const { ruf, jubel } = this.fund;
    const zeilen = [what.c || ruf(), ruf(), ruf()];
    while (zeilen.length < 8) zeilen.push(jubel((l) => passt(l) && !zeilen.includes(l)));
    const zeiten = [this.between(1.1, 1.5), ...verteilt(this.rnd, 2, 1.7, 3.2), ...verteilt(this.rnd, 5, 3.4 + spaeter, 6.6 + spaeter)];
    for (const [i, text] of zeilen.entries()) {
      const name = this.name();
      this.later(zeiten[i], () => this.say(text, name));
    }
  }

  /**
   * Mini Adam bezahlt what im Laden shop der Ortsdurchfahrt sec aus der Kasse des Streams (eine Zeile der Abrechnung, bei
   * den Abzügen), Stimmung und Zuschauer steigen wie bei einer Folge BrunnenTV, der Rand nennt Ding und Preis. Gibt den
   * Preis zurück: was im Menü stand (preis), sonst was es damals gekostet hat oder gewürfelt. gegen: Der Chat hatte etwas
   * anderes gewählt (marktkauf.js), dann sinkt die Stimmung.
   */
  kaufe(shop, what, sec, { preis = null, gegen = false } = {}) {
    const g = this.g;
    const M = this.mitleid;
    const [where, , [lo, hi]] = GAGS.mitleid.laeden[shop];
    const amount = preis || what.preis || Math.round(this.between(lo, hi) * 10) / 10;
    M.towns.add(ortKey(sec));
    g.money -= amount;
    g.breakdown['Mitleidskäufe'] = (g.breakdown['Mitleidskäufe'] || 0) - amount;
    M.n++;
    M.sum += amount;
    g.ui.money(-amount, 'Mitleidskauf');
    g.ui.toast(`🛍️ Mitleidskauf ${where}: ${what.kurz ?? what.t} · −${fmtCent(amount)}`, gegen ? 'info' : 'good', 'mitleid');
    g.audio.kasse();
    g.eco.cheer(gegen ? 'mitleidGegen' : 'mitleid');
    if (gegen) g.zufrieden?.enttaeuscht();
    else g.hoehepunkt?.();
    return amount;
  }

  /** In der Ortsdurchfahrt sec hat der Spieler am Tresen nichts genommen: Dann kauft Mini Adam dort auch im Vorbeifahren nichts. */
  verzichtet(sec) {
    this.mitleid.towns.add(ortKey(sec));
  }

  // --- 9. Mysterybox -------------------------------------------------------------------------------------------------
  updateMystery() {
    const g = this.g;
    if (g.t < this.boxT) return;
    if (g.tv || g.charging || g.automat) {
      this.boxT = g.t + MYSTERY.wait;
      return;
    }
    // sie kommt sofort an den Rand oben (dann passt das Pling zum Aufspringen), also erst, wenn dort nichts steht
    if (g.ui.noticeBusy?.()) {
      this.boxT = g.t + MYSTERY.retry;
      return;
    }
    // eine Box, die Dringendes vor dem Aufspringen abgelöst hat: dieselbe noch einmal (geschenkt ist sie schon)
    if (this.unopened) {
      const b = this.unopened;
      this.unopened = null;
      this.boxT = b.nextT;
      this.unbox(b);
      return;
    }
    this.boxT = g.t + this.between(...MYSTERY.every);
    this.boxes++;
    const M = GAGS.mystery;
    const name = this.name();
    const drin = this.fund.box(jetzt);
    // wer sie schenkt, sagt James im Chat, und der Chat fiebert mit; dann wird ausgepackt
    this.james(fillTemplate(M.james, { name }));
    const hype = this.pick(M.chat);
    const hypeName = this.name();
    this.later(this.between(0.3, 0.9), () => this.say(hype, hypeName));
    // danach sagt jemand etwas zu genau diesem Fundstück, jedes zweite Mal noch jemand etwas Allgemeines (und ohne
    // eigene Zeile immer); den Witz erzählt vorher der Schenker
    const witz = drin.art === 'witz' ? this.fund.witz().t : '';
    const danach = drin.c ? [drin.c] : [];
    if (!drin.c || this.chance(0.5)) danach.push(this.fund.danach());
    let t = witz ? MYSTERY.witz : 0;
    this.unbox({ name, drin, witz, danach: danach.map((text) => ({ text, name: this.name(), t: (t += this.between(1, 2)) })) });
  }

  /**
   * Die Box b ({ name: wer sie schenkt, drin: das Fundstück, witz, danach: [{ text, name, t }] }) am Rand oben: Sie
   * wackelt, springt mit einem Pling auf, dann steht da, was drin war (die Teile: style.css .mystery-*), und der Chat
   * reagiert, t Sekunden später. Löst Dringendes sie vor dem Aufspringen ab, plingt nichts, und dieselbe Box kommt
   * wieder, sobald der Rand frei ist.
   */
  unbox(b) {
    const g = this.g;
    const what = b.drin.t;
    const n = g.ui.toast(`🎁 Mysterybox: ${what}`, 'good', 'mystery', [['🎁', 'mystery-box'], [' Mysterybox: '], [what, 'mystery-what']]);
    // (ui.js toast gibt den Hinweis zurück: Er steht länger als andere, und was danach kommt, wartet, bis das
    // Ausgepackte zu lesen war – nur Dringendes nicht)
    const box = n && typeof n === 'object' ? n : null;
    if (box) {
      box.t = MYSTERY.show;
      box.hold = MYSTERY.shake + MYSTERY.read;
    }
    let open = !box;
    this.later(MYSTERY.shake, () => {
      if (box && box.gone) {
        this.unopened = { ...b, nextT: this.boxT };
        this.boxT = g.t + MYSTERY.retry;
        return;
      }
      open = true;
      g.audio.pling();
      if (b.drin.art === 'sound') this.later(0.35, () => g.audio.pling());
    });
    // der Witz selbst: vom Schenker, gleich nach dem Auspacken; dann sagt der Chat etwas dazu
    if (b.witz) {
      this.later(MYSTERY.shake + MYSTERY.witz, () => {
        if (open) this.say(b.witz, b.name);
      });
    }
    for (const d of b.danach) {
      this.later(MYSTERY.shake + d.t, () => {
        if (open) this.say(d.text, d.name);
      });
    }
  }
}
