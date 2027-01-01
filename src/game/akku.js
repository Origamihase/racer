// Akku und Ladestopps einer Reise: Verbrauch messen, OMIs Warnungen, Reichweite, den Stopp planen, laden, die Akku-Karte
// des Mittelbildschirms und der Zuckerschub danach. Eine eigene Klasse mit eigenem Zustand; vom Spiel (Game, game.js)
// liest sie nur, was AKKU_HOST nennt (die Prüfstände halten die Liste ehrlich: stopp-test).
import { CHAT, REISE_AKKU, fillTemplate, ladeKosten } from '../data.js';
import { clamp, pick, fmtCent, fmtKwh } from '../util.js';
import { stopPlan, STOP } from '../world/xxl/charge.js';
import { ladePreis } from '../map/ladepreis.js';
import { FRIST } from './frist.js';
import { WAY } from './parts/ziel.js';
import { RUEBER } from './trip.js';
import { POST, parkBoard } from '../map/parks.js';
import { BOARD_M, NEAR_M, fmtRoad } from '../map/navroute.js';
import { BRAKE_PLAN } from '../world/xxl/plan.js';
import { hinweisTaste } from '../ui/controls.js';

/** Entfernung für OMIs Ansage: „39 Kilometern“, unter 10 km mit einer Nachkommastelle („4,5 Kilometern“). */
function kmWords(km) {
  if (km < 10) {
    const v = Math.max(0.1, Math.ceil(km * 10 - 1e-6) / 10);
    return v === 1 ? 'einem Kilometer' : v.toFixed(1).replace('.', ',').replace(',0', '') + ' Kilometern';
  }
  return Math.round(km) + ' Kilometern';
}
/**
 * Wo der Ladeplatz q (trip.js restsAhead) liegt, in OMIs Worten und gezählt wie im Navi: „in 39 Kilometern“, das sind
 * Reisekilometer; auf dem letzten Kilometer echter Straße „in 400 Metern“ (navroute.js fmtDistance). Und wo Tafeln und
 * Navi schon die Meter bis zu seiner Ausfahrt zählen (parks.js parkBoard, navroute.js NEAR_M), nennt sie die Ausfahrt.
 * (Code-Audit 11 R80-A16, 30.12.2026, Mitlesen eines Streams aus London: „Nächste Ausfahrt: 5 Rasthof Shap in
 * 450 Metern. Dort fahren wir ab.“, gleich danach „Ladestopp eingeplant: Ladepark Shap, in 10 Kilometern.“)
 */
function wo(q) {
  if (q.ausfahrt <= Math.max(parkBoard(q.fork), NEAR_M)) return (q.post >= 0 ? 'hinter' : 'an') + ' der nächsten Ausfahrt';
  if (q.m <= BOARD_M && q.m - q.realM < 1) return 'in ' + fmtRoad(Math.max(q.m, 10)).replace('m', 'Metern');
  return 'in ' + kmWords(q.ansageKm ?? q.km);
}
/**
 * Akku-Karte des Mittelbildschirms (Akku.lowBattery, Game.screenState lowBattery): unter at[0] Prozent „Akku fast leer“,
 * unter at[1] „Akku kritisch“, je show Sekunden; leer steht „Akku leer“, bis der Wagen ausgerollt ist. fade: Sekunden
 * zum Ein- und Ausblenden. Nach dem Laden (über at[0] + 2 %) kommt sie wieder.
 */
export const AKKU_CARD = { at: [10, 5], show: 8, fade: 0.35 };
/** Stufe der Akku-Karte bei pct Prozent: 0 keine, 1 fast leer, 2 kritisch, 3 leer. */
export function akkuLevel(pct) {
  return pct <= 0 ? 3 : pct <= AKKU_CARD.at[1] ? 2 : pct <= AKKU_CARD.at[0] ? 1 : 0;
}
/**
 * Verbrauch des Akkus seit dem letzten Laden (Akku.journeyBattery): Meter Straße und Prozent, getrennt nach offener
 * Strecke und echter Straße; s und b sind Bandmeter und Akku der letzten Messung (NaN: noch keine); park: der nächste
 * Ladepark für die Akku-Karte (Name, Kilometerstand der Reise dort, eingeplant?), sobald sie kommen kann.
 */
/** So viele Meter je Sekunde muss der Wagen fahren, damit die Akku-Messung die Sekunde zählt (journeyBattery). */
export const AKKU_MOVING = 2;
export const meterAkku = () => ({ next: 0, s: NaN, b: 0, open: { m: 0, pct: 0 }, real: { m: 0, pct: 0 }, park: null });
/** Ein Weg, den kein Akku schafft (Akku.reachable): kein Ziel oder kein Park dahinter. */
const NOWHERE = { m: Infinity, realM: 0 };
/** Um höchstens so viele Meter darf der Weg zum geplanten Ladestopp schwanken und gilt noch als derselbe (stoppS). */
const WEG_GLEICH = 100;
/**
 * So viele Kilometer darf ein Ladeplatz am Weg weiter weg sein als der nächste abseits davon und wird doch genommen: Ein
 * Abstecher kostet auch den Weg zurück (auf der Fahrt nach Alsdorf: Ladepark Aachen abseits in 46,7 km, Alsdorf in 46,8).
 */
const UMWEG = 5;
/** Derselbe Ladeplatz (Park oder Ladesäule eines Orts)? */
const gleich = (a, b) => a.park === b.park && a.post === b.post;

/**
 * Was der Akku vom Spiel liest oder aufruft (und sonst nichts): der Wagen, die Welt mit der Reise, die Spielzeit, ob und
 * welche Szene läuft, OMI, Chat, Rand oben, Töne, Ökonomie, Statistik, die Hooks der Ladeszene und der Route, ob der
 * Wagen auf der Autobahn ist (Zuckerschub), die Kasse für den Ladestrom (payCharge) und das Navi-Ziel samt der
 * letzten Ansage der Auktion (navi, auction: frühe Warnung bei einem neuen Ziel noch einmal). Geschrieben wird nur in player
 * (Akku, empty, sugar) und stats. Nach dem Kontostand fragt der Akku nie: Laden geht immer, auch tief im Minus.
 */
export const AKKU_HOST = [
  'player', 'oha', 'world', 't', 'running', 'over', 'tv', 'halt', 'offAutobahn', 'up', 'touchUI', 'device', 'ui', 'audio', 'eco', 'stats',
  'say', 'sayHeld', 'speech', 'szeneTon', 'chat', 'burst', 'thrill', 'routeMark', 'onCharge', 'payCharge', 'memes', 'automat', 'kaugummi', 'markt', 'wayHint', 'navi', 'auction',
];

export class Akku {
  /** g: das Spiel (Game), von dem nur AKKU_HOST benutzt wird. */
  constructor(g) {
    this.g = g;
    this.reset();
  }

  /**
   * Neue Fahrt: kein Ladestopp ({ t0, from, park, name, sec, plan, … }, start), Verbrauch seit dem letzten Laden
   * (meterAkku: Meter Straße und Akku je Art der Straße, für OMIs Warnung) und wann sie wieder misst; warned: 1 früh,
   * 2 bei 25 %, 3 bei 10 % (journeyBattery); low: Stufe der Akku-Karte und seit wann; hint: neben einer Ladesäule oder
   * Bucht wird Laden mit L angeboten, der Hinweis kam zuletzt bei hintT und steht noch (amRand); sugarDue: der
   * Zuckerschub des Bananensafts kommt, sobald der Wagen nach dem Stopp wieder auf der Autobahn ist.
   */
  reset() {
    this.charging = null;
    this.sugarDue = false;
    this.meter = meterAkku();
    this.warned = 0;
    this.warns = 0;
    // die Ladeplätze, die OMIs frühe Warnung seit dem letzten Laden genannt hat, und das Navi-Ziel (navi.target) ihrer
    // letzten (journeyBattery: früh noch einmal bei einem neuen Ziel)
    this.named = new Set();
    this.earlyTarget = null;
    // der Ladeplatz, nach dem OMI zuletzt gefragt hat („… Einplanen?“): { park, post, t }, t wann ihr Satz begann
    // (journeyBattery); Taste L nimmt ihn an (planStop)
    this.angebot = null;
    this.hadPlan = false;
    this.low = { lvl: 0, t: 0 };
    this.hint = false;
    this.wartet = false;
    this.hintT = 0;
    this.amRand = false;
    // der Park, den OMI zuletzt als zu weit gestrichen hat (journeyBattery); nach dem Laden wieder keiner
    this.dropped = -1;
    // wo auf dem Band der geplante Stopp lag, als er eingeplant wurde (planStop; −∞: unbekannt, jeder Weg gilt als neu)
    this.stoppS = -Infinity;
    // wann OMI den geplanten Park wieder auf „zu weit“ prüft (Spielzeit) und welchen Plan sie behalten hat
    // (journeyBattery). (Audit 8, Befund S1, 16.12.2026: Beide überlebten Game.start; die Spielzeit beginnt aber in
    // jedem Stream bei 0, und im nächsten Stream derselben Seite war die Prüfung so lange gesperrt, wie der vorige
    // gedauert hatte – der Wagen fuhr auf dem Umweg zu einem nicht mehr erreichbaren Park leer)
    this.recheck = 0;
    this.keep = null;
    this.planSatz = null; // OMIs Satz zum Plan, der gilt: der jüngste (melde)
  }

  // Die Freigabe in xxlStep kann noch im selben Bild nach offerHint kommen.
  warteHinweisAus() {
    if (!this.wartet) return;
    this.wartet = this.hint = this.amRand = false;
    this.g.ui.dropKey('ladenHier');
  }

  /**
   * Laden ohne Plan: steht (oder kriecht) der Wagen neben einer Ladesäule oder Bucht, bietet es der Rand oben an –
   * Aktionstaste, auf dem Handy der Knopf „Jetzt laden“ (Besitzer, 21.11.2026: „Es sollte ein manuelles Triggern des Ladens
   * (wie bei BrunnenTV mit B) möglich sein.“), wie bei BrunnenTV alle WAY.remind Sekunden wieder.
   */
  offerHint() {
    const g = this.g;
    const o = this.chargeOffer();
    // (wo der Stopp von selbst beginnt, sobald der Wagen steht – am geplanten Ladeplatz –, gibt es nichts zu drücken.
    // Code-Audit 11 R69-A13, 23.12.2026: „🔌 Ladesäule: Jetzt laden mit Taste E“ stand in den letzten Metern vor jedem
    // geplanten Stopp am Rand, eine Sekunde später lud der Wagen)
    if (o?.wartet) {
      if (!this.wartet || g.t - this.hintT >= 2.5) {
        this.hintT = g.t;
        const taste = g.touchUI ? 'Abbrechen' : 'Abbrechen mit ' + hinweisTaste('ladeabbruch', g.device);
        g.ui.dropKey('ladestopp');
        g.ui.toast('🔌 Warte auf freie Fahrt · ' + taste, 'info', 'ladenHier', null, FRIST.antwort);
      }
      this.hint = this.amRand = this.wartet = true;
      return;
    }
    this.warteHinweisAus();
    const here = !!o && !o.selbst;
    if (here && (!this.hint || g.t - this.hintT >= WAY.remind)) {
      if (!this.hint && o.post >= 0) g.oha?.merke('laden', () => this.hint);
      this.hintT = g.t;
      this.amRand = true;
      g.ui.dropKey('ladestopp');
      g.ui.toast(g.touchUI ? '🔌 Ladesäule: Knopf „Jetzt laden“' : '🔌 Ladesäule: Jetzt laden mit ' + hinweisTaste('ladestopp', g.device), 'info', 'ladenHier', null, FRIST.jetzt);
    } else if (!o && this.amRand) {
      this.amRand = false;
      g.ui.dropKey('ladenHier');
    }
    this.hint = here;
  }

  /** Je Bild nach Verkehr, Spur und Wetter: der laufende Ladestopp und danach der Zuckerschub des Bananensafts. */
  tick() {
    const g = this.g;
    if (this.charging) this.tickCharge();
    if (this.sugarDue && !g.offAutobahn) {
      this.sugarDue = false;
      // mit der Plüschbrause-Kiste aus dem Shop (Code ADAM, gags.js) hält er länger
      g.player.sugar = g.up.brause ? 10 : 6;
      g.audio.coin();
      g.ui.toast(g.up.brause ? '🍌 Bananensaft und zuckerfreie Plüschbrause! Extra-Schub' : '🍌 Bananensaft! Zuckerschub', 'good');
    }
  }

  /** Am Ende jedes Bilds: OMI nennt den nächsten Ladepark (journeyBattery), die Akku-Karte merkt sich die Stufe (lowBattery). */
  watch() {
    this.journeyBattery();
    this.lowBattery();
  }

  /**
   * Akku auf der Reise (REISE.md A5): Geladen wird in den Ladeparks an den Ausfahrten und an der Ladesäule jedes Orts auf
   * dem Weg. OMI warnt bei REISE_AKKU.warn (25 % und 10 %) und nennt den nächsten Ladeplatz in Reichweite mit
   * Entfernung – denselben, den Taste L einplant (genannt). Schon früher, unter REISE_AKKU.early, warnt sie, sobald auf
   * dem Weg nur noch einer in Reichweite liegt (reachable): Der übernächste und das Ziel liegen weiter weg, wer an ihm
   * vorbeifährt, kommt nicht mehr an. Fragt sie, ob sie ihn einplanen soll, nimmt Taste L genau ihn (angebot, planStop).
   * Ist ein Stopp geplant, sagt sie nur, wie weit es bis dorthin ist. warned: 1 früh, 2 bei 25 %, 3 bei 10 %; nach dem
   * Laden wieder 0, ebenso, wenn ein geplanter Stopp entfällt (warns zählt alle Warnungen). Einmal je Sekunde misst sie
   * dazu den Verbrauch je Meter Straße (meter, perM).
   */
  journeyBattery() {
    const p = this.g.player;
    const A = REISE_AKKU;
    if (this.charging || this.g.t < this.meter.next) return;
    const a = this.meter;
    const trip = this.g.world.trip();
    a.next = this.g.t + 1;
    // gemessen wird, wo der Wagen fährt: auf der offenen Strecke (Zeitraffer) oder auf echter Straße (1:1); ein Sprung auf
    // dem Band zählt nicht, der Stand auch nicht (Stream-Technik bei BrunnenTV, im Bieterfenster oder an der Ampel
    // kostet Akku ohne einen Meter – je Meter gerechnet, hielte die Prognose jeden Ladeplatz für zu weit)
    const ds = p.s - a.s;
    if (ds >= AKKU_MOVING && ds < 120) {
      const k = trip.scale > 1 ? a.open : a.real;
      k.m += Math.max(0, ds);
      k.pct += Math.max(0, a.b - p.battery);
    }
    a.s = p.s;
    a.b = p.battery;
    // die Akku-Karte nennt denselben Ladeplatz wie OMI
    const fits = (q) => this.reachable(q);
    if (p.battery <= AKKU_CARD.at[0] + 1) {
      const q = this.genannt();
      a.park = q ? { name: q.name, at: trip.km + q.km, planned: q.planned } : null;
    }
    if (p.battery > A.early + 5) {
      this.warned = 0;
      this.named.clear();
    }
    // ein geplanter Stopp ist ohne Laden entfallen (neues Ziel, dessen Weg nicht an der Säule vorbeiführt, oder an der
    // Ausfahrt des Parks vorbei): OMI sieht neu nach und nennt, was jetzt in Reichweite liegt
    let planned = trip.stop >= 0 || trip.post >= 0;
    // ein geplanter Park, den der Weg nach einem neuen Ziel nicht mehr erreicht (der Stopp wurde am Brunnen geplant, das
    // nächste Gebot führt anderswohin, der Park ist jetzt ein langer Umweg): OMI streicht ihn und sucht neu, statt den
    // Akku auf dem Umweg leer zu fahren (Prüfstand zielwahl, Keim 513: 21 s ohne Strom vor der Einfahrt) – aber nur,
    // wenn es ohne ihn etwas Besseres gibt: einen Platz in Reichweite oder einen näheren. Ist der geplante der nächste,
    // bleibt er, auch knapp: Sonst strich OMI ihn alle fünf Sekunden, nannte ihn gleich wieder, und der Wagen fuhr
    // an ihm vorbei leer (CI-Prüfung vom 08.12.2026, zielwahl unter verschobenem Zufall). Einmal geprüft, bleibt es bei
    // dieser Entscheidung, bis ein neues Ziel oder ein anderer Stopp den Weg ändert.
    // Ist der Weg dorthin nicht länger geworden (stoppS), streicht sie ihn erst, wenn der Akku auch mit seiner Reserve
    // nicht mehr reicht: Dafür ist sie da. (Code-Audit 11 R71-A5, 23.12.2026, Mitlesen eines Streams aus Leipzig:
    // „Ladepark Braunschweig in 89 Kilometern liegt noch in Reichweite. Ladestopp einplanen?“, der Fahrer nahm an, und
    // elf Sekunden später war der Stopp weg, „auf dem neuen Weg zu weit“ – es gab keinen neuen Weg, der Wagen hatte nur
    // im Verkehr etwas mehr verbraucht) Und nicht, während der Wagen gerade abfährt (trip.nah).
    const key = trip.stop + ':' + trip.version;
    if (trip.stop >= 0 && p.battery < A.early && this.g.t >= (this.recheck ?? 0) && key !== this.keep && !trip.nah()) {
      this.recheck = this.g.t + 5;
      const r = trip.nextRest();
      // (… und nur einmal je Park: Plant der Spieler ihn danach wieder ein, bleibt er eingeplant – sonst strich und
      // nannte OMI ihn alle fünf Sekunden neu, Prüfstand zielwahl, Keim 533; dropped, nach dem Laden wieder keiner)
      const neu = !!r && trip.s + r.m > this.stoppS + WEG_GLEICH;
      if (r && r.planned && !this.reachable(r, neu ? A.reserve : 1) && r.park !== this.dropped) {
        const pk = trip.stop;
        trip.setStop(-1);
        const alt = this.naechste(trip.restsAhead(6, fits));
        // (derselbe Park ohne Plan, als Abstecher gerechnet, zählt nicht als etwas Besseres)
        if (alt && (alt.park !== pk || alt.post >= 0) && (fits(alt) || alt.km < r.km)) {
          this.dropped = r.park;
          this.ohnePlan(fillTemplate(neu ? A.tooFar : A.tooFarNow, { park: r.name }), 15, A.sucheNah);
          planned = false;
        } else {
          trip.setStop(pk);
          this.keep = trip.stop + ':' + trip.version;
        }
      }
    }
    if (this.hadPlan && !planned) this.warned = 0;
    this.hadPlan = planned;
    // BrunnenTV hat Vorrang (Besitzer, 16.12.2026: „Das Angebot einen Ladestopp einzuplanen ist gerade mit BrunnenTV
    // kollidiert. Es wurde beides gleichzeitig angesagt. BrunnenTV sollte Vorrang haben und das Angebot zum Ladestopp
    // sollte sich hinten einreihen“): Hält der Wagen auf den Brunnen des Ziels zu, läuft eine Folge oder steht er am
    // Kaugummiautomaten, wartet die Warnung samt Angebot – sie kommt ganz, sobald die Szene vorbei ist
    // Ebenso, solange die Welt den Wagen zu einem Halt bremst (world.stopping: am Brunnen oder an der Säule bzw. in der
    // Bucht, an der er gleich lädt): Am Haltepunkt des Parks oder der Säule ist der geplante Stopp schon erledigt
    // (trip.js update 'park'/'post'), geladen wird aber erst, wenn der Wagen steht. Bis 19.12.2026 warnte OMI in diesen
    // Sekunden neu und bot einen anderen Ladeplatz an („Akku 20 Prozent. Nächster Ladestopp: … Einplanen?“, am Rand
    // „Ladestopp einplanen: Taste L“), während der Wagen in die Bucht rollte (Audit 11, R16-A1). Rollt er vorbei,
    // endet der Halt, und die Warnung kommt dann.
    if (this.g.halt || this.g.tv || this.g.automat || (this.g.world.stopping && this.g.world.stopping())) return;
    const lvl = this.stufe();
    if (lvl && lvl <= this.warned) return;
    // Früh warnt sie einmal je Ladung – und noch einmal, wenn mit einem neuen Ziel ein anderer Ladeplatz der letzte in
    // Reichweite ist, auch wenn sie schon gewarnt hat (Eigentümer, 19.12.2026, auf Audit 11 R16, Frage F1: „Ja, bei neuem
    // letztem Ladeplatz“ – „Ist mit einem neuen Ziel ein anderer Ladeplatz der letzte in Reichweite, warnt OMI noch
    // einmal, auch wenn sie schon gewarnt hat.“ Bis dahin kam nach einer abgelehnten frühen Warnung keine mehr bis 25 %:
    // Keim 2020, Start Dassow, früh gewarnt bei 63 % ohne Ziel, nach dem neuen Ziel Torfhaus war der Ladepark
    // Braunschweig bei 36 % der letzte in Reichweite, der Akku war 300 m vor der Bucht leer). Jeden Platz nennt sie
    // dabei höchstens einmal je Ladung (named): Springt das Ziel hin und her, kommt kein Satz doppelt. Neu ist ein Ziel,
    // sobald OMI es angesagt hat (auction.said): Die Ziele mitten in einem Bieterrennen sagt sie nicht an, für sie warnt
    // sie auch nicht – sonst kamen zwei Warnungen in fünf Sekunden, mit einem Platz am Weg zu einem Ziel, das schon
    // wieder überboten war. Angesagt heißt: Die Durchsage hat begonnen (said.gesagt), die Warnung reiht sich dahinter
    // ein. (Code-Audit 11 R18-D1: Mit „steht in said“ – gesetzt, sobald die Durchsage bestellt ist – kam die Warnung
    // nach dem Gong und vor der Durchsage, die erst 1,3 s nach ihm in die Warteschlange geht und dort als Satz ohne Frist
    // hinter jedem wichtigen steht: Keim 2020 „Akku 40 Prozent. Ladepark Bispingen in 74 Kilometern …“, dann „Das neue
    // Ziel lautet Hannover.“ – bei 2 von 3 zweiten Warnungen.)
    const ziel = this.g.navi.target;
    const said = this.g.auction.said;
    const nochmal = !lvl && this.warned === 1 && !!ziel && ziel !== this.earlyTarget && said?.t === ziel && !!said.gesagt;
    if (!lvl && (p.battery > A.early || (this.warned && !nochmal))) return;
    const an = this.anlass();
    if (!an) return;
    const r = an.r;
    // (noch einmal nur für einen Platz in Reichweite, der noch nicht genannt war)
    const platz = r ? (r.post >= 0 ? 'post:' + r.post : 'park:' + r.park) : null;
    if (nochmal && (!fits(r) || this.named.has(platz))) return;
    const vorher = this.warned;
    const stufe = (this.warned = lvl || 1);
    this.warns++;
    const frueh = !lvl && platz && !this.named.has(platz);
    const zielVorher = this.earlyTarget;
    if (!lvl) {
      if (frueh) this.named.add(platz);
      this.earlyTarget = ziel;
    }
    const satz = (q) => fillTemplate(!q ? A.none : q.planned ? A.planned : lvl === 3 ? A.veryLow : lvl || !fits(q) ? A.low : A.last, { pct: Math.round(p.battery), park: q ? q.name : '', wo: q ? wo(q) : '' });
    const text = satz(r);
    // Die Warnung lautet, wie es ist, wenn OMI sie spricht – auch nach einer Folge, die sie abbrach, oder nach einer
    // Szene, in der sie wartete (speech.js wortlaut): Prozent und Kilometer von dann. Passt sie nicht mehr – der Akku
    // ist über ihrer Stufe (geladen), der Platz liegt hinter dem Wagen, er wurde inzwischen eingeplant oder gestrichen,
    // jetzt liegt doch einer am Weg –, entfällt sie (onDrop: der nächste Durchlauf warnt neu, falls nötig). Regel des
    // Eigentümers 19.12.2026 (Code-Audit 11 R29-Antwort-13): „Es ist wichtig, dass die Ansagen zur aktuellen Situation
    // passen.“ Bis dahin kam nach einer Folge „Akku 20 Prozent. … in 3,1 Kilometern.“ mit den Zahlen von vorher.
    const schwelle = lvl === 3 ? A.warn[1] : lvl ? A.warn[0] : A.early;
    let bis = r ? trip.km + r.km : 0; // der Kilometerstand an der Säule, nach der sie fragt (planStop)
    const wortlaut = () => {
      if (lvl ? p.battery >= schwelle : p.battery > schwelle) return null;
      if (!r) return this.genannt() ? null : satz(null);
      // („Nächster Ladestopp“ nur, solange er der nächste ist; der letzte in Reichweite, solange er voraus liegt)
      const q = lvl ? this.genannt() : this.amWeg().find((x) => gleich(x, r));
      if (!q || !gleich(q, r) || q.planned !== r.planned) return null;
      bis = trip.km + q.km;
      return satz(q);
    };
    // das Angebot am Rand und der Chat kommen mit OMIs Satz, nicht schon, wenn er sich anstellt: Beginnt eine Folge
    // mitten in ihm, geht das Angebot mit ihm (onDrop) und kommt mit ihm nach der Folge wieder (speech.js cutForEpisode)
    const offer = r && !r.planned;
    const chat = pick(['Akku! 🔋', r && r.post >= 0 ? 'Ab an die Ladesäule!' : 'Ab in den Ladepark!', 'Popcorn-Pause? 🍿', 'Lade-Pause!']);
    let chatted = false;
    this.g.say(text, 'worried', {
      wortlaut,
      onStart: () => {
        if (offer) this.angebot = { park: r.park, post: r.post, bis, t: this.g.t };
        if (offer && !this.hint && !this.g.wayHint && !this.g.kaugummi?.hint && !this.g.markt?.nebenLuecke) this.g.ui.toast('🔌 Ladestopp einplanen: ' + (this.g.touchUI ? 'Knopf unten' : hinweisTaste('ladestopp', this.g.device)), 'info', 'ladestopp', null, FRIST.jetzt);
        if (!chatted) this.g.chat(chat);
        chatted = true;
      },
      onDrop: () => {
        if (offer) {
          this.angebot = null;
          this.g.ui.dropKey('ladestopp');
        }
        // nie gesprochen (verfallen, weil sie zu lange hinter einem langen Satz oder einer Folge BrunnenTV unterwegs
        // wartete): Die Warnung gilt als nicht gegeben, der nächste Durchlauf warnt neu, mit den Zahlen von dann – sonst
        // kam bis zur nächsten Stufe weder Satz noch Angebot noch Chat (Audit 10, Befund S2, 18.12.2026). Ein Satz, den
        // eine Folge mittendrin abbricht, kommt nach ihr von selbst wieder (speech.js cutForEpisode).
        if (!chatted && this.warned === stufe) this.warned = vorher;
        // (… samt dem Platz und dem Ziel, die sie früh nennen sollte)
        if (!chatted && !lvl) {
          if (frueh) this.named.delete(platz);
          this.earlyTarget = zielVorher;
        }
      },
    });
  }

  /** Unter welcher Warnstufe der Akku ist: 0 (keiner), 2 (REISE_AKKU.warn[0]) oder 3 (warn[1]). */
  stufe() {
    const b = this.g.player.battery;
    return b < REISE_AKKU.warn[1] ? 3 : b < REISE_AKKU.warn[0] ? 2 : 0;
  }

  /**
   * Nennt OMI beim Akkustand von jetzt einen Ladeplatz, unter einer Warnstufe oder früh? Dann { r } mit dem Platz (r null:
   * keiner in Sicht, auch das sagt sie), sonst null. Ob sie es schon gesagt hat (warned), prüft journeyBattery.
   */
  anlass() {
    const A = REISE_AKKU;
    const lvl = this.stufe();
    if (!lvl && this.g.player.battery > A.early) return null;
    // (Unter warn nennt sie den nächsten Ladeplatz, den Taste L einplant, auch abseits des Wegs; früh den letzten in
    // Reichweite auf dem Weg. Bis 23.12.2026 nannte sie auch unter warn nur einen am Weg – „Nächster Ladestopp: Ladepark
    // Riedstadt, in 26 Kilometern“ –, und L plante einen näheren abseits davon: Code-Audit 11 R70-A1)
    if (lvl) return { r: this.genannt() };
    const trip = this.g.world.trip();
    const fits = (q) => this.reachable(q);
    const rests = this.amWeg();
    const r = rests.find(fits) ?? rests[0];
    // früh nur, wenn r der letzte Halt in Reichweite ist: Hinter ihm liegt keiner in Reichweite, der die Fahrt verlängert
    // (A.past km und mehr dahinter – die Ladesäulen der nächsten Orte zählen nicht), und auch das Ziel samt einem Park
    // von dort ist nicht zu schaffen. Liegt die volle Liste ganz in diesen A.past km, ist unbekannt, was danach kommt:
    // dann nicht. Und nicht für einen Platz hinter einer Überfahrt (hop): Dorthin rollt der Wagen ohnehin, gewarnt wird
    // drüben, mit den Kilometern von dort (Code-Audit 11 R70-A1: „Ladesäule in Kapstadt in 10809 Kilometern liegt noch in
    // Reichweite. Ladestopp einplanen?“ kam auf der A3, 16 km vor dem Flughafen).
    const open = rests.length >= A.look && Math.max(...rests.map((q) => q.km)) < r.km + A.past;
    const beyond = () => open || rests.some((q) => q.km >= r.km + A.past && fits(q)) || fits(trip.pastTarget() ?? NOWHERE);
    return !r || r.planned || r.hop || (fits(r) && beyond()) ? null : { r };
  }

  /**
   * OMI sagt, dass gerade kein Ladestopp (mehr) geplant ist – gestrichen, verpasst, zu weit, keiner zu finden. Das gilt
   * nur, solange keiner geplant ist, und kommt als Nächstes an die Reihe (vorn), höchstens stale Sekunden später: vor
   * ihrer Warnung mit dem neuen Ladeplatz, auch wenn beide hinter einem langen Satz warten (die Warnung darf 20 s
   * warten, speech.js STALE). (Code-Audit 11 R69-A12, 23.12.2026: Dann hieß es erst „Nächster Ladestopp: Ladesäule in
   * Celle …“ und danach „… ist auf dem neuen Weg zu weit. Ich suche eine nähere Ladesäule.“)
   *
   * suche: „Ich suche die nächste Ladesäule.“ – das sagt sie dazu, wenn sie gleich danach auch einen Platz nennt: Der
   * Akku ist unter einer Warnstufe, oder nur noch ein Platz liegt in Reichweite (anlass). Reicht er noch lange, bleibt es
   * bei „Ladestopp verpasst.“ (Code-Audit 11 R78-A3, 24.12.2026: Wer mit gut gefülltem Akku an seinem geplanten Stopp
   * vorbeifuhr, hörte „Ich suche die nächste Ladesäule.“, und dann kam nichts – die nächste Warnung kommt erst, wenn
   * der Akku es verlangt, bei 94 % in sechs Fahrten nach fünf bis elf Minuten.)
   */
  ohnePlan(text, stale = 8, suche = '') {
    const trip = this.g.world.trip();
    const satz = () => (suche && this.anlass() ? `${text} ${suche}` : text);
    this.melde(text, satz(), 'think', () => (trip.stop < 0 && trip.post < 0 ? satz() : null), { priority: false, vorn: true, stale });
  }

  /**
   * OMI sagt, was mit dem Ladestopp ist: einmal, und was zuletzt gilt. Von mehreren Sätzen, die noch warten, zählt nur der
   * jüngste. Sagt sie genau das gerade (was: derselbe Platz, dieselbe Absage), auch schon im Gong davor, bleibt es dabei.
   * (Codex beim Gegenprüfen von Code-Audit 11, R84-A192, 1.1.2027: Jeder Satz fragte nur, ob der Plan noch stimmt. Wer dreimal
   * L drückte – einplanen, streichen, wieder einplanen –, hörte „Ladestopp eingeplant …“ zweimal hintereinander, jedes Mal mit
   * Gong, nach viermal L zweimal „Ladestopp gestrichen.“)
   */
  melde(was, text, miene, wortlaut, opts) {
    const laut = this.g.speech?.current?.opts.wortlaut;
    if (laut?.plan === was) {
      this.planSatz = laut;
      return;
    }
    const satz = () => (this.planSatz === satz ? wortlaut() : null);
    satz.plan = was;
    this.planSatz = satz;
    this.g.say(text, miene, { ...opts, wortlaut: satz });
  }

  /**
   * Akku-Karte (AKKU_CARD): merkt sich, wann der Akku unter eine Stufe fiel. Leer sagt es auch das HUD – in jeder
   * Ansicht, nicht nur im Cockpit.
   */
  lowBattery() {
    const p = this.g.player;
    const c = this.low;
    const lvl = akkuLevel(p.battery);
    if (lvl > c.lvl) {
      c.lvl = lvl;
      c.t = this.g.t;
      if (lvl === 3) this.g.ui.toast('🔋 Akku leer – der Wagen rollt aus', 'bad', 'akku');
    } else if (p.battery > AKKU_CARD.at[0] + 2) c.lvl = 0;
  }

  /**
   * Die Akku-Karte für den Mittelbildschirm (null: keine): Stufe (akkuLevel), Prozent, Deckkraft beim Ein- und
   * Ausblenden und der Ladepark, den OMI nennt (Name, Reisekilometer bis dorthin, eingeplant?).
   */
  card() {
    const c = this.low;
    const age = this.g.t - c.t;
    if (!c.lvl || (c.lvl < 3 && age > AKKU_CARD.show)) return null;
    const F = AKKU_CARD.fade;
    const alpha = Math.min(1, age / F, c.lvl < 3 ? (AKKU_CARD.show - age) / F : 1);
    const pk = c.lvl < 3 ? this.meter.park : null;
    return { lvl: c.lvl, pct: this.g.player.battery, alpha, park: pk ? pk.name : '', km: pk ? Math.max(0, pk.at - this.g.world.trip().km) : 0, planned: !!(pk && pk.planned) };
  }

  /**
   * Erreicht der Wagen das Stück Weg r (m Meter Straße, davon realM auf echter Straße; ein Ladepark aus trip.restsAhead
   * oder trip.reach() bis zum Ziel) mit dem Akku, den er hat, und der Reserve? Der Akku leert sich je Sekunde, im
   * Zeitraffer der offenen Strecke trägt ein Prozent rund zwanzigmal so viele Reisekilometer wie auf echter Straße – je
   * Meter Straße dagegen kostet die Fahrt fast überall gleich viel (perM). reserve: so viel des Akkus zählt.
   */
  reachable(r, reserve = REISE_AKKU.reserve) {
    const need = (r.m - r.realM) * this.perM('open') + r.realM * this.perM('real');
    return need <= this.g.player.battery * reserve;
  }

  /**
   * Akku in Prozent je Meter Straße seit dem letzten Laden, k = 'open' (offene Strecke) oder 'real' (echte Straße):
   * gemessen, sobald REISE_AKKU.measure Meter davon gefahren sind, bis dahin vorsichtig geschätzt (REISE_AKKU.perM, für
   * einen größeren Akku entsprechend weniger).
   */
  perM(k) {
    const a = this.meter[k];
    return a.m >= REISE_AKKU.measure ? a.pct / a.m : (REISE_AKKU.perM[k] * 75) / this.g.player.capacity;
  }

  /**
   * Soll der Touch-Knopf zu sehen sein? Neben einer Ladesäule oder Bucht als „Jetzt laden“ (chargeHint), sonst als
   * „Ladestopp einplanen“ (kein Stopp geplant, Akku halb leer oder Warnung). Nicht in einer Folge BrunnenTV und nicht am
   * Kaugummiautomaten: Dort nimmt das Spiel keine Taste L an (main.js STOP_CTL, KG_CTL), der Knopf täte nichts, und das
   * Angebot reiht sich hinter BrunnenTV ein (journeyBattery). (Audit 11 R8-C2: Der Knopf stand die ganze Folge da.)
   */
  stopOffer() {
    if (!this.g.running || this.charging || this.g.tv || this.g.automat) return false;
    if (this.hint) return true;
    if (this.rueckAmPlatz()) return false;
    const trip = this.g.world.trip();
    // im Park selbst nicht: dort hält der Wagen ohnehin an der Säule – außer im Ladepark eines Rasthofs an der
    // Landstraße (trip.js addLand, inline): Dort hält er nur mit geplantem Stopp (Audit 11, R16-A2: der Knopf verschwand
    // dort, obwohl der Wagen ohne Plan vorbeifährt)
    if (trip.section && trip.section.kind === 'park' && !trip.section.inline) return false;
    // … und nicht, solange die Welt den Wagen an die Säule oder in die Bucht bremst, an der er gleich lädt (world.stopping
    // ohne Halt am Brunnen; dort nimmt das Spiel L und der Knopf bleibt, R8-C2): Am Haltepunkt ist der geplante Stopp schon
    // erledigt (trip.js update 'post'/'park'), stop und post sind −1 – der Knopf bot bis 19.12.2026 an der Ortssäule und
    // im Rasthof-Park mit Plan „Ladestopp einplanen“ an; kam der Wagen schneller als rund 41 km/h an den Haltepunkt (Taste
    // L lädt dann nicht hier, chargeSpot), plante ein Tipp einen anderen Stopp („Ladestopp eingeplant: …“), und das Laden
    // strich ihn gleich wieder (Code-Audit 11 R17-D1, wie die Warnung in journeyBattery, R16-A1)
    if (!this.g.halt && this.g.world.stopping && this.g.world.stopping()) return false;
    return trip.stop < 0 && trip.post < 0 && (this.g.player.battery <= 50 || this.warned > 0);
  }

  /**
   * Ladeplatz neben dem Wagen ({ sec, park, post, name }, plan.js Arrival.chargeSpot) oder null: nicht in einer Szene
   * (Folge, Ladestopp, Halt am Brunnen). Ein Funkloch stört nicht: Sonst plante L dort einen Stopp oder striche ihn.
   */
  chargeOffer(press = false, v) {
    if (!this.g.running || this.g.over || this.g.tv || this.charging || this.g.automat || this.g.halt || !this.g.world.chargeSpot) return null;
    return this.g.world.chargeSpot(v ?? this.g.player.v ?? this.g.player.speed, press);
  }

  // Beim Zurücksetzen kein Halt in Vorwärtsrichtung. Innerhalb der Ladezone soll L
  // bis zum Stillstand auch keinen entfernten Stopp planen oder streichen.
  rueckAmPlatz() {
    return this.g.player.v < 0 && !!this.chargeOffer(false, 0);
  }

  /**
   * Taste L neben einer Ladesäule oder Bucht (chargeOffer): Der Ladestopp beginnt hier, auch ohne Plan – steht der
   * Wagen, gleich; rollt er noch, merkt sich die Welt den Platz, und der Stopp beginnt, sobald der Spieler in der Zone
   * steht ('charge', onTrip). Bremsen muss er selbst (Wer fährt, plan/COMMON.md §10): Das sagt der Rand. false: hier
   * gibt es nichts zu laden (dann plant L den nächsten Stopp).
   */
  chargeHere() {
    const o = this.chargeOffer(true);
    if (!o) return this.rueckAmPlatz();
    if (!!o.wartet !== this.wartet) return true;
    this.g.ui.dropKey('ladenHier');
    const e = this.g.world.charge(this.g.player.v ?? this.g.player.speed);
    this.amRand = !e;
    if (e) this.start(e);
    else if (!o.wartet && !this.chargeOffer()?.wartet) this.g.ui.toast('🔌 Hier laden: neben der Säule anhalten', 'info', 'ladenHier', null, FRIST.antwort);
    return true;
  }

  /**
   * Die nächsten Ladeplätze, auch abseits des Wegs (trip.restsAhead mit alle), die der Wagen noch nimmt, wenn er vorher
   * sek Sekunden weiterfährt wie jetzt: Vor der Säule am Weg kommt er dann noch sanft zum Stehen (BRAKE_PLAN; langsam in
   * einem Ort zählt sie auch auf 60 m noch, nicht erst ab POST.near), an die Ausfahrt kommt er noch hinüber (RUEBER), und
   * am nächsten Knoten steht der Weg dorthin noch nicht anders fest.
   */
  plaetze(sek = 0) {
    return this.voraus(6, true, sek);
  }

  /**
   * Die Ladeplätze am Weg, unter denen OMI früh den letzten in Reichweite sucht: die nach ihrem Satz noch zu nehmenden,
   * wie bei genannt. (Code-Audit 11 R82-A39, 31.12.2026, Fund von Codex: „Ladepark Basel an der nächsten Ausfahrt liegt
   * noch in Reichweite. Ladestopp einplanen?“ kam 300 m vor ihr, und L plante Basel über einen Umweg von 87 Kilometern)
   */
  amWeg() {
    const { satz, look } = REISE_AKKU;
    return this.voraus(look, false, satz);
  }

  /** Die nächsten n Ladeplätze (trip.restsAhead near, alle), wenn der Wagen vorher sek Sekunden weiterfährt wie jetzt. */
  voraus(n, alle, sek) {
    const v = Math.max(0, this.g.player.speed);
    // Auch vor einem Rasthof ohne Ausfahrt muss nach OMIs Frage noch der Bremsweg bleiben.
    const halt = 40 + (v * v) / (2 * BRAKE_PLAN);
    const near = Math.max(alle ? 0 : POST.near, Math.min(POST.near, halt) + v * sek);
    return this.g.world.trip().restsAhead(n, (q) => this.reachable(q), near, alle, v * (sek + RUEBER), v * sek);
  }

  /**
   * Der nächste Ladeplatz, den der Akku schafft – oder der am Weg, wenn er kaum weiter weg ist (UMWEG). null:
   * Er schafft keinen von rs.
   */
  geschafft(rs) {
    const da = rs.filter((q) => this.reachable(q));
    return da.find((q) => !q.abseits && q.km <= da[0].km + UMWEG) ?? da[0] ?? null;
  }

  /** Der Ladeplatz, den Taste L nimmt (geschafft); schafft der Akku keinen, der nächste überhaupt (null: keiner). */
  naechste(rs = this.plaetze()) {
    return this.geschafft(rs) ?? rs[0] ?? null;
  }

  /**
   * Der Ladeplatz, den OMI nennt: der nächste, der nach ihrem Satz noch zu nehmen ist (REISE_AKKU.satz). Schafft der Akku
   * keinen davon, der nächste, den Taste L jetzt plant: Lieber eine Ausfahrt gleich voraus als ein Park außer Reichweite.
   */
  genannt() {
    return this.geschafft(this.plaetze(REISE_AKKU.satz)) ?? this.naechste();
  }

  /**
   * Ladestopp einplanen (Reise; Taste L, Touch-Knopf „Ladestopp einplanen“): Der Ladeplatz, nach dem OMI eben gefragt hat
   * (angebot, REISE_AKKU.angebot Sekunden lang), sonst der nächste wird Zwischenziel – ein Ladepark (das Navi führt hinein
   * und danach weiter zum Ziel) oder die Ladesäule eines Orts (der Wagen hält dort). Ein zweiter Druck streicht den Stopp
   * wieder.
   */
  planStop() {
    if (!this.g.running || this.charging) return;
    const A = REISE_AKKU;
    const trip = this.g.world.trip();
    if (trip.stop >= 0 || trip.post >= 0) {
      trip.setStop(-1);
      trip.setPost(-1);
      this.ohnePlan(A.cancel);
      return;
    }
    // Wer OMIs Frage mit L beantwortet, bekommt den Ladeplatz, nach dem sie gefragt hat – solange er voraus liegt und der
    // Akku ihn schafft (oder keinen anderen). (Code-Audit 11 R70-A1, 23.12.2026: „Ladepark Alsfeld-Nord in 2,7 Kilometern
    // liegt noch in Reichweite. Ladestopp einplanen?“, L plante die Ladesäule 100 m voraus; bei 19 von 48 Fragen kam ein
    // anderer Platz)
    const rs = this.plaetze();
    // (plaetze(A.satz): Sie nannte ihn, weil eine Ausfahrt zu einem näheren für ihren Satz schon zu nah war)
    const frage = this.angebot && this.g.t - this.angebot.t < A.angebot ? this.angebot : null;
    // (… und voraus liegt er, solange er nicht viel weiter weg ist als gesagt: Drückt der Fahrer erst hinter seiner Ausfahrt
    // oder führt ein neues Ziel anderswohin, bekommt er den nächsten statt eines Umwegs von 95 Kilometern zurück. R82-A39)
    const an = frage && [...rs, ...this.plaetze(A.satz)].find((q) => gleich(q, frage) && trip.km + q.km <= frage.bis + A.past);
    // (Hier zählt der ganze Akku, wie danach beim eingeplanten Stopp: Bis der Fahrer drückt, ist er etwas leerer.
    // Code-Audit 11 R81-A33, 31.12.2026: „Ladepark Worms in 28 Kilometern liegt noch in Reichweite. Ladestopp
    // einplanen?“ mit 25,9 %, sieben Sekunden später waren es 25,5 %, und L plante den Ladepark Lampertheim)
    const r = an && (this.reachable(an, 1) || !rs.some((q) => this.reachable(q))) ? an : this.naechste(rs);
    this.angebot = null;
    if (!r) {
      this.ohnePlan(A.noPark);
      return;
    }
    // (liegt der Ort abseits des Wegs, ist er ein Abstecher: trip.restsAhead, wenn am Weg nichts in Reichweite ist)
    if (r.post >= 0) trip.setPost(r.post, !!r.abstecher);
    else trip.setStop(r.park);
    // (Liegt er hinter dem Ziel, kennt nextRest ihn erst nach der Ankunft: Bis dahin gilt der Weg, mit dem er gewählt wurde.
    // Codex beim Gegenprüfen von Code-Audit 11, R84-A195, 1.1.2027: Ohne ihn galt nach der Ankunft jeder Weg als neu, und OMI
    // strich den Park elf Sekunden nach L als „auf dem neuen Weg zu weit“, mit 28 % Akku für 24 % Bedarf)
    const halt = trip.nextRest();
    this.stoppS = trip.s + (halt?.planned ? halt : r).m;
    this.g.ui.dropKey('ladestopp');
    this.g.stats.stopsPlanned++;
    // (lautet, wie es ist, wenn OMI spricht: die Kilometer von dann; ist der Stopp inzwischen erreicht, gestrichen oder
    // ein anderer eingeplant, entfällt der Satz – R29-Antwort-13, wie bei der Warnung oben)
    // (Ob er noch gilt, sagt der Plan der Fahrt – trip.stop/post –, nicht nextRest: Liegt der Stopp hinter dem Ziel –
    // L im Zielort, der nächste Park liegt dahinter –, kennt nextRest ihn erst nach der Ankunft und fand nichts, und der
    // Satz entfiel schon beim Einplanen: L plante, OMI schwieg. Dann bleiben die Kilometer vom Einplanen. Code-Audit 11
    // R30-D2, 19.12.2026, Prüffahrer Keim 1105 in San Francisco: „Ladestopp eingeplant: Ladepark Suisun …“ kam nie)
    const satz = fillTemplate(A.set, { park: r.name, wo: wo(r) });
    const wortlaut = () => {
      if (this.charging || trip.stop !== r.park || trip.post !== r.post) return null;
      const q = trip.nextRest();
      return q && q.planned && q.park === r.park && q.post === r.post ? fillTemplate(A.set, { park: q.name, wo: wo(q) }) : satz;
    };
    this.melde(`${r.park} ${r.post}`, satz, 'happy', wortlaut);
  }

  /**
   * Der Wagen steht im Ladepark oder an der Ladesäule eines Orts in der Spur hinter der freien Heldenbucht (Ereignis
   * 'charge' der Welt; e.park bzw. e.post): der Ladestopp
   * beginnt, eine kleine Szene nach dem Fahrplan von xxl/charge.js stopPlan (Sekunden ab jetzt, Spielzeit): einparken,
   * einstecken, im Zeitraffer laden, Popcorn und Bananensaft, ausstecken, ausparken. Das Spiel führt die Zeit, den Akku,
   * Chat, OMI und Spenden; main.js zeigt dazu Wagen, Kabel, Kamera (onCharge) und lässt den Wagen am Ende in die Spur
   * rollen. Ohne Szene (Node-Tests) läuft derselbe Fahrplan, der Wagen wartet bis zum Ausparken an seinem Halt.
   * price: der Preis dieses Ladeplatzes (map/ladepreis.js, derselbe, den seine Säulen zeigen) für die Rechnung.
   */
  start(e) {
    if (this.charging) return;
    this.warteHinweisAus();
    const p = this.g.player;
    const plan = stopPlan(e.sec, p.s, p.x);
    const post = e.post ?? -1;
    this.charging = { t0: this.g.t, from: p.battery, park: e.park, post, name: e.name, sec: e.sec, plan, said: 0, price: ladePreis({ park: e.park, post }) };
    // (ab jetzt beginnt in der Sprachausgabe nur der Satz der Szene: Game.szeneTon)
    this.g.szeneTon?.();
    this.g.routeMark('laden', e.post >= 0 ? { post: e.post } : { park: e.park });
    this.g.onCharge(this.charging);
    // im Ladepark: Pizzaautomat (defekt), Wischwasser nachfüllen (memes.js)
    this.g.memes.chargeStart();
  }

  /** Sekunden seit dem Halt im Park (Fahrplan des Ladestopps). */
  sceneT() {
    return this.charging ? this.g.t - this.charging.t0 : 0;
  }

  tickCharge() {
    const c = this.charging;
    const p = this.g.player;
    const P = c.plan;
    const t = this.g.t - c.t0;
    // übersprungen (skip): gleich so, wie der Stopp sonst endet
    if (c.skip) {
      if (!c.rolled) this.g.world.release();
      this.finishCharge();
      return;
    }
    // im Zeitraffer, solange der Stecker steckt
    const q = clamp((t - P.at(STOP.fill[0])) / (STOP.fill[1] - STOP.fill[0]), 0, 1);
    p.battery = Math.max(p.battery, c.from + (100 - c.from) * q * q * (3 - 2 * q));
    p.empty = false;
    // die schönen Momente je einmal: OMI, Popcorn, Bananensaft (eine Spende kommt nach den Regeln der Ökonomie)
    const moments = [
      [STOP.nomi, () => {
        this.g.say(fillTemplate(REISE_AKKU.start, { park: c.name }), 'happy', { scene: true });
        this.g.audio.chime();
      }],
      [STOP.pop[0] + 0.6, () => {
        this.g.eco.cheer('funny');
        this.g.burst(CHAT.popcorn, 3, 2.2);
      }],
      [STOP.juice, () => {
        this.g.stats.bananas++;
        c.juice = true;
        this.g.thrill('banana', 'Bananensaft-Pause');
        this.g.burst(CHAT.saftpause, 2, 1.6);
      }],
    ];
    while (c.said < moments.length && t >= P.at(moments[c.said][0])) moments[c.said++][1]();
    // ausparken: der Halt ist vorbei (main.js lässt den Wagen aus der Bucht in die Spur rollen)
    if (t >= P.roll && !c.rolled) {
      c.rolled = true;
      this.g.world.release();
    }
    if (t >= P.end) this.finishCharge();
  }

  /**
   * Ladestopp überspringen (main.js: jede Taste, wie in der Startszene): Er endet im nächsten Bild so, wie er sonst
   * enden würde – Akku voll, Stecker im Halter, der Wagen in der Spur; was noch nicht gesagt war, bleibt ungesagt.
   */
  skip() {
    if (this.charging) this.charging.skip = true;
  }

  /**
   * Der Stream endet mitten im Ladestopp (Game.end): Der Strom, der bis dahin geflossen ist, kommt auf die Rechnung –
   * einmal, ohne Chat. Der Stopp selbst bleibt, wie er ist (die Szene läuft in den Abspann).
   */
  cutShort() {
    const c = this.charging;
    if (!c || c.billed) return;
    c.billed = true;
    this.g.payCharge(this.g.player.battery - c.from, { name: c.name, quiet: true, price: c.price });
  }

  /** Was der laufende Ladestopp bis jetzt an Strom gekostet hat (Euro; Game.interim), sonst 0. */
  openCharge() {
    const c = this.charging;
    return c && !c.billed ? ladeKosten(this.g.player.battery - c.from, this.g.player.capacity, c.price.euro).euro : 0;
  }

  finishCharge() {
    const c = this.charging;
    const p = this.g.player;
    this.charging = null;
    p.battery = 100;
    p.empty = false;
    if (!c.juice) this.g.stats.bananas++;
    this.g.stats.parkCharges++;
    this.meter = meterAkku();
    this.warned = 0;
    this.named.clear();
    this.dropped = -1;
    // voll geladen, und der Strom kommt auf die Rechnung (Besitzer, 25.11.2026) – ohne Blick auf den Kontostand; am Rand
    // ein Hinweis für beides
    const bill = c.billed ? { kwh: 0, euro: 0 } : this.g.payCharge(100 - c.from, { name: c.name, price: c.price });
    if (bill.euro > 0) {
      const parts = [['🔋 Akku voll', 'plus'], ['\u00a0· '], [`${fmtKwh(bill.kwh)} Ladestrom −${fmtCent(bill.euro)}`, 'minus']];
      this.g.ui.toast(parts.map((x) => x[0]).join(''), 'good', 'ladestrom', parts);
    } else this.g.ui.toast('🔋 Akku voll', 'good');
    this.g.szeneTon?.();
    this.g.sayHeld();
    // selten ein Knöllchen unter dem Wischer (memes.js)
    this.g.memes.chargeEnd();
    // der Zuckerschub des Bananensafts, sobald der Wagen wieder auf der Autobahn ist (im Park und auf dem Zubringer
    // gilt ohnehin ein Tempolimit)
    this.sugarDue = true;
  }
}
