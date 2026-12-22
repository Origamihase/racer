// Fahrphysik des Teslas: Beschleunigung wie ein E-Auto (unten raus kräftig), Software-Drossel, Tempomat,
// Lenkung mit Kurven (steering.js), Spurwechsel per Tipp, Spurhalteassistent, Leitplanken, Standstreifen,
// Akku mit Stream-Technik im Kofferraum.
//
// Gerechnet wird in festen Teilschritten (STEER.h) auf einem durchgehenden Zeitraster: Tastendrücke wirken ab dem
// Teilschritt, in dem sie geschahen (ctl.steerLog), Längs- und Querdynamik laufen in denselben Schritten. So ist die
// Bahn unabhängig von der Bildrate.
import { clamp } from '../util.js';
import { ROAD } from '../textures.js';
import { TESLA } from '../models/tesla.js';
import { STEER, CURVE_ASSIST, LANE_ASSIST, lateralStep, steerParams, softclip, SteerControl } from './steering.js';

/** Nachführen der Bild-Gier (1/s, zwei Glieder: auch die Schwenk-Beschleunigung ohne Sprung): nach 0,1 s zu 70 %. */
export const YAW_SMOOTH = 24;
import { Damage } from './damage.js';
import { AKKU_TEMPO } from '../data.js';

export const KMH = 1 / 3.6;
export const VMAX_KMH = [200, 215, 233, 261];

const LEFT_LIMIT = -7.8; // Mittelleitplanke
const RIGHT_LIMIT = 10.0; // äußere Leitplanke
const SHOULDER_X = 7.9; // ab hier steht der Tesla mehr als halb auf dem Standstreifen
const LANES = [0, 1, 2, 3].map((i) => ROAD.laneCenter(i));
// Spurmitten zählen für Assistent und Spurwechsel per Tipp nur, wenn sie so weit innerhalb der Grenzen liegen (m)
const LANE_MARGIN = 0.3;
// so langsam (m/s) ist der Wagen, wenn ihn Wisch, Tipp und Assistent in eine Parklücke führen: Dann hält er noch in ihr
const PARK_V = 10;
const H = STEER.h;
const G = 9.81;

/** Voreinstellungen der Fahrhilfen (main.js setzt die gespeicherten Werte mit configure()). */
export const DRIVE_DEFAULTS = { tip: false, laneAssist: 'sanft', curveAssist: 'sanft', sens: 1, cruise: false, regen: 'standard' };

/**
 * Pedale von Tasten, Knöpfen und Touch (ctl.gasKey/brakeKey; Trigger am Gamepad wirken direkt): Sie setzen mit gas0
 * bzw. brake0 des Pedals ein und wachsen beim Halten in gasT bzw. brakeT Sekunden stetig auf voll – kurz tippen
 * bremst sanft, halten voll. Loslassen wirkt sofort. Sportbremsen sprechen je Stufe um brakePer schneller an.
 */
export const PEDAL = { gas0: 0.45, gasT: 0.3, brake0: 0.3, brakeT: 0.42, brakePer: 0.18 };
/** Wie stark ein seit hold Sekunden gehaltenes Tasten-Pedal tritt (0 … 1). */
export function pedalRamp(hold, p0, T) {
  const x = clamp(hold / T, 0, 1);
  return p0 + (1 - p0) * x * x * (3 - 2 * x);
}

/**
 * Rekuperation wie im echten Tesla: Ohne Pedal bremst der Motor als Generator. Die Leistung ist begrenzt, darum
 * verzögert er bei hohem Tempo schwächer (power / v, m/s² · m/s) und höchstens mit cap m/s²; unter fade[1] m/s läuft
 * es sanft aus, unter fade[0] rollt der Wagen nur noch. Einstellung „Niedrig“: Anteil low. Ein kleiner Teil fließt in
 * den Akku zurück (charge: Prozent je m/s² · m/s und Sekunde, vor AKKU_TEMPO, beim 75-kWh-Akku); solange er
 * rekuperiert, zieht der Antrieb keinen Strom. Ab light m/s² leuchten die Bremslichter wie beim echten Wagen.
 */
export const REGEN = { power: 40, cap: 1.8, fade: [1.2, 4.2], low: 0.5, charge: 0.003, eta: 0.9, light: 1.3 };
/** Verzögerung der Rekuperation (m/s²) bei Tempo v (m/s), Stufe 'standard' | 'niedrig' | 'aus'. */
export function regenDecel(v, mode = 'standard') {
  if (mode === 'aus' || v <= REGEN.fade[0]) return 0;
  const x = clamp((v - REGEN.fade[0]) / (REGEN.fade[1] - REGEN.fade[0]), 0, 1);
  return Math.min(REGEN.cap, REGEN.power / v) * x * x * (3 - 2 * x) * (mode === 'niedrig' ? REGEN.low : 1);
}

/**
 * Bremse bei vollem Pedal: Verzögerung a (m/s²), je Stufe Sportbremsen per mehr; Nässe kostet den Anteil wet davon,
 * mit Sportbremsen je Stufe wetPer weniger (griffigere Beläge, größere Scheiben). Bremsweg ∝ 1 / Verzögerung.
 */
export const BRAKES = { a: 9.5, per: 0.08, wet: 0.18, wetPer: 0.25 };
/** Verzögerung bei vollem Pedal (m/s²): level Sportbremsen (0 … 2), wet 0 … 1. */
export function brakeDecel(level, wet) {
  return BRAKES.a * (1 + BRAKES.per * level) * (1 - wet * BRAKES.wet * (1 - BRAKES.wetPer * level));
}

/**
 * Rückwärtsgang wie im Tesla: Wer im Stand die Bremse ganz (ab press) hold Sekunden hält, legt R ein; dann fährt die
 * Bremse sanft rückwärts (acc m/s², höchstens vmax ≈ 15 km/h), Strom bremst (brake), und im Stand legt Strom wieder D
 * ein. Ohne Pedal rollt er mit coast aus. still: darunter steht der Wagen (m/s). Zurück geht es höchstens back Meter
 * hinter den weitesten Punkt der Fahrt und nie über limits.back hinaus (dahinter hat die Welt nichts mehr); davor
 * bremst er mit soft m/s² weich bis zum Stand.
 */
export const REVERSE = { press: 0.9, hold: 0.5, still: 0.1, vmax: 4.2, acc: 1.5, brake: 6, coast: 1.2, back: 200, soft: 1.2 };
/**
 * Frontal in den Gegenverkehr (collide, ev.headOn): Der Wagen steht sofort und federt zurück – mit k m/s je m/s
 * Annäherung (mindestens min, höchstens max), abklingend mit decel m/s²; so lange zieht das Strompedal nicht. Ab hard
 * km/h Annäherung kostet der Stoß zwei Karosserie-Punkte statt einem.
 */
/**
 * Antrieb (Strompedal voll): a m/s², mit Tempo fallend (Kurve fall bis vmax, nie unter floor); dazu unten heraus
 * low m/s² mehr, das bis lowTo m/s ausläuft – wie beim echten Model 3 (0 auf 100 in gut 4,5 s), oben heraus
 * unverändert. Der Beschleunigungs-Boost aus dem Shop multipliziert alles.
 */
export const DRIVE = { a: 5.4, fall: 2.6, floor: 0.12, low: 3, lowTo: 30 };
/** Antrieb bei vollem Pedal (m/s²) bei Tempo v, Höchsttempo vmax, Boost-Faktor mul. */
export function driveAccel(v, vmax, mul = 1) {
  const D = DRIVE;
  const low = D.low * Math.max(0, 1 - v / D.lowTo) ** 2;
  return (D.a * Math.max(D.floor, 1 - Math.pow(clamp(v / vmax, 0, 1), D.fall)) + low) * mul;
}

/**
 * Tempomat: Er hält erst ab min m/s, wie der des echten Model 3 ohne Wagen davor („available as long as you are driving
 * between 18 mph (30 km/h) and 90 mph (150 km/h)“, Tesla-Handbuch, Traffic-Aware Cruise Control). Darunter rollt der
 * Wagen nach dem Strom aus wie ohne Tempomat: So lässt er sich an Brunnen, Ladesäule und Kaugummi-Automat mit kurzem
 * Gastipp fein setzen (Besitzer nach seiner Testfahrt, 16.12.2026: „Erst ab 30 km/h“).
 */
export const CRUISE = { min: 30 * KMH, luft: 3 * KMH };

export const RECOIL = { k: 0.08, min: 1.5, max: 4, decel: 7, hard: 90 };

export class Player {
  constructor() {
    this.opts = { ...DRIVE_DEFAULTS };
    this.ctrl = new SteerControl();
    // wiederverwendete Objekte für die Teilschritte (keine Speicheranforderung pro Bild)
    this.P = {};
    this.env = { v: 0, kappa: 0, assist: 0 };
    this.pq = { v: 0, wet: 0, latMul: 1, sens: 1, wetGrip: 0.66, grip: 1, firm: 0 };
    this.copt = { tip: false, lanes: LANES, assist: null, vk: 0, h: H, laneV: 0 };
    // brav: Auch das Strompedal hält das Tempolimit der Welt (Autopilot, Prüffahrer). Der Spieler ist es nicht – er
    // darf auf jeder Straße schneller fahren als erlaubt (Besitzer, 21.11.2026), und sein Tempomat hält nur sein Tempo
    this.lawful = false;
    // Linksverkehr (main.js setSpiegel mit SPIEGEL.on): Die Simulation rechnet seitenverkehrt, der eigene Wagen wird
    // aber zurückgespiegelt gezeichnet – eine Seite der Simulation ist am Wagen dann die andere (wagenSeite)
    this.spiegel = false;
    this.reset({});
  }

  /**
   * Die Seite am Wagen zu einer Seite der Simulation ('left'/'right'; vorn und hinten bleiben). Im Linksverkehr
   * (spiegel) wird die seitenverkehrte Simulation gespiegelt gezeichnet, der eigene Wagen aber zurückgespiegelt: Was die
   * Simulation links trifft (die Mittelleitplanke), trifft im Bild und am Wagen rechts. Schramme, Delle, Staubwölkchen,
   * Schadensbild und Kopfruck nehmen diese Seite; Sätze nennen weiter die der Simulation, die seiten() fürs Bild tauscht.
   * (Audit 9, Befund FP2, 16.12.2026: Schaden und Kopfruck kamen auf die Seite der Simulation – im Linksverkehr auf
   * die falsche, OMI sagte dazu die richtige.)
   */
  wagenSeite(zone) {
    if (!this.spiegel) return zone;
    return zone === 'left' ? 'right' : zone === 'right' ? 'left' : zone;
  }

  /** Neue Fahrt mit den gekauften Upgrades. */
  reset(upgrades = {}) {
    const l = (id) => upgrades[id] || 0;
    this.upgrades = upgrades;
    this.vmaxBase = VMAX_KMH[Math.min(3, l('vmax'))] * KMH;
    this.accelMul = 1 + 0.2 * l('boost');
    this.capacity = 75 + 4 * l('akku');
    this.streamDrain = 0.1 * (1 - 0.15 * l('encoder'));
    this.latMul = 1 + 0.12 * l('reifen');
    this.wetGrip = 0.66 + 0.13 * l('reifen');
    this.gripMul = 1 + 0.12 * l('reifen');
    this.firm = l('fahrwerk');
    this.brakeLevel = l('bremse');
    this.maxHits = 3 + l('polster');
    // Zustand des Wagens (Zonen, Schrammen, Pflaster); hits zählt mit
    this.damage = new Damage(this.maxHits);

    this.s = 0;
    // Gang ('D' | 'R'), wie lange die Bremse im Stand schon gehalten wird, weitester Punkt der Fahrt, Ende des
    // Rückwegs (Meter der Straße) und ob der Wagen dort schon angekommen ist (siehe REVERSE)
    this.gear = 'D';
    this.revHold = 0;
    this.sFar = 0;
    this.revFloor = -REVERSE.back;
    this.revEnd = false;
    this.x = ROAD.laneCenter(3);
    // Querdynamik (siehe steering.js): Lenkbefehl u (mit Vorstufe u1), Anteile Spieler / Kurve / Stoß
    this.u1 = 0;
    this.u = 0;
    this.vs = 0;
    this.vc = 0;
    this.vi = 0;
    this.as = 0;
    this.ac = 0;
    this.over = 0;
    this.vx = 0;
    this.speed = 95 * KMH;
    this.yaw = 0;
    this.yaw1 = 0; // Vorstufe der Bild-Gier (YAW_SMOOTH)
    this.psi = 0;
    this.latAcc = 0;
    this.lonAcc = 0; // Längsbeschleunigung (m/s², vorwärts positiv) für das Nicken (chassis.js)
    this.lonSum = 0;
    this.regenA = 0; // Verzögerung der Rekuperation in diesem Bild (m/s²)
    this.regenSum = 0;
    this.accE = 0; // gewonnene Bewegungsenergie in diesem Bild (½·Δv², m²/s²)
    this.regenE = 0; // was die Rekuperation in diesem Bild in den Akku bringt (Summe a·v·h)
    this.gasHold = 0; // so lange werden die Tasten-Pedale schon gehalten (PEDAL)
    this.brakeHold = 0;
    this.pedalGas = 0;
    this.pedalBrake = 0; // wie weit das Bremspedal gerade tritt (nach der Rampe der Tasten)
    this.abs = 0; // ABS regelt (0 … 1, Stärke des Ratterns)
    this.latAccSm = 0; // geglättet, für die Wackel-Elsa (Wanken und Kameras: src/game/chassis.js)
    this.steer = 0;
    this.wheel = 0;
    this.understeer = 0;
    this.squeal = 0; // Reifen an der Haftgrenze (0 … 1) für den Ton
    this.throttle = 0;
    this.braking = 0;
    this.battery = 100;
    this.hits = 0;
    this.cooldown = 0;
    this.recoil = 0; // m/s rückwärts nach einem Frontal-Rempler (RECOIL)
    this.len = TESLA.length;
    this.w = TESLA.width;
    this.shoulderTime = 0;
    this.scrapeCooldown = 0;
    this.sugar = 0; // Bananensaft-Zuckerschub (Sekunden)
    this.wobble = 0; // Koriander-Schütteln (Sekunden)
    this.limiter = 0; // Tempolimit-Hinweis
    this.empty = false;
    this.events = [];
    // Tempomat: gehaltenes Tempo (m/s); null = aus bzw. (Einstellung an) noch kein Strom gegeben – er hält erst, was
    // der Spieler mit Strom erreicht hat (Besitzer, 14.12.2026: „Wenn Gas gegeben wird und der Tempomat aktiv ist,
    // darf das Tempo automatisch gehalten werden.“), nie von selbst das Tempo einer Szene oder des Starts, und erst ab
    // CRUISE.min
    this.cruiseSet = null;
    this.aAuto = 0; // Beschleunigung von Tempomat und Drossel (ruckfrei nachgeführt)
    // Simulationsuhr (s): Zeitpunkt des Bildendes, für die Tastenkanten
    this.clock = 0;
    // letzte Krümmung und wo sie galt (zum Fortschreiben innerhalb eines Bildes)
    this.kPrev = 0;
    this.kS = null;
    this.ctrl.reset();
    // Grenzen der Welt: bis die Welt sie setzt (jedes Bild, setLimits), die vier Spuren der Autobahn
    this.limits = { left: LEFT_LIMIT, right: RIGHT_LIMIT, shoulder: SHOULDER_X, lanes: null, extraLane: null, vmax: Infinity, decel: 0, posted: 0, slack: 0, slackR: 0, back: 0, laneDrift: 0 };
    this.lanes = [];
    this.laneKey = null;
    this.parkWisch = false; // auf dem Handy nach rechts gewischt, bevor die Parklücke anfängt (siehe update)
    this.setLimits(this.limits);
  }

  /** Fahrhilfen und Lenkempfindlichkeit (siehe DRIVE_DEFAULTS). */
  configure(opts) {
    Object.assign(this.opts, opts);
    if (!this.opts.cruise) this.cruiseSet = null;
  }

  /**
   * Grenzen der Welt an der aktuellen Stelle; nicht angegebene Werte bleiben. left/right: Grenzen für die Wagenmitte
   * (Leitplanken, m), shoulder: ab hier zählt der Standstreifen (Infinity = keiner), lanes: Spuren wie in
   * trip.profile() ([{ x, dir, closed }], auch bloße Zahlen; null = die vier der Autobahn), extraLane: zusätzliche
   * Spur bei x (Ein- und Ausfädelstreifen, null = keine), vmax: Tempolimit samt Halt in m/s (Infinity = keins, 0 = Halt;
   * es gilt nur für den braven Fahrer, lawful: Autopilot und Prüfstände), decel: Verzögerung in m/s², mit der vmax gerade
   * planmäßig fällt (die XXL-Welt bremst so vor einem Tempolimit und vor dem Halt am Ziel; 0 = fester Wert): Die Drossel
   * bremst dann mit, statt der Grenze nachzulaufen. Das Strompedal des Spielers und sein Tempomat kennen keine Grenze
   * der Welt, nur das Höchsttempo des Wagens (Wer fährt, plan/COMMON.md). posted: das Tempolimit an dieser Stelle in
   * km/h, wie es das Schild zeigt (0 = keins; Anzeige und Stream-Kasse).
   * slack: Querbewegung nach außen in m/s, bis zu der eine Grenze den Wagen nur mitschiebt (siehe rails; 0 = feste
   * Leitplanke, die XXL-Welt gibt ihren wandernden Grenzen dieses Spiel), slackR: rechts wenigstens so viel (dort öffnet
   * sich gleich eine Parklücke: Wer früh einlenkt, gleitet am Bordstein entlang hinein). back: bis hierher (Meter der
   * Straße) darf der Rückwärtsgang zurück (die XXL-Welt setzt den Anfang ihres Abschnitts). laneDrift: so viele Meter
   * wandern die Spuren je Meter Fahrt quer (Verschwenkung der Baustelle; 0 = sie liegen fest): Spurhalteassistent und
   * Spurwechsel per Tipp fahren mit ihnen mit.
   */
  setLimits(l = {}) {
    const L = this.limits;
    if (l.left !== undefined) L.left = l.left;
    if (l.right !== undefined) L.right = l.right;
    if (l.shoulder !== undefined) L.shoulder = l.shoulder;
    if (l.lanes !== undefined) L.lanes = l.lanes;
    if (l.extraLane !== undefined) L.extraLane = l.extraLane;
    if (l.vmax !== undefined) L.vmax = l.vmax >= 0 ? l.vmax : Infinity;
    if (l.decel !== undefined) L.decel = l.decel > 0 ? l.decel : 0;
    if (l.posted !== undefined) L.posted = l.posted > 0 ? l.posted : 0;
    if (l.slack !== undefined) L.slack = l.slack > 0 ? l.slack : 0;
    if (l.slackR !== undefined) L.slackR = l.slackR > 0 ? l.slackR : 0;
    if (l.back !== undefined) L.back = l.back;
    if (l.laneDrift !== undefined) L.laneDrift = l.laneDrift || 0;
    // befahrbare Spuren (unsere Richtung, nicht gesperrt, innerhalb der Grenzen) für den Spurhalteassistenten und den
    // Spurwechsel per Tipp: nur neu bestimmen, wenn sich etwas daran geändert hat, und ohne neue Felder
    const lanes = L.lanes || LANES;
    // (die Spur in eine Parklücke, slackR, zählt schon, bevor der ganze Wagen hineinpasst, und nur, wenn er langsam ist)
    const hinein = L.slackR > 0 && this.speed < PARK_V;
    if (lanes === this.laneKey && L.left === this.laneL && L.right === this.laneR && L.extraLane === this.laneX && hinein === this.laneP) return;
    this.laneKey = lanes;
    this.laneP = hinein;
    this.laneL = L.left;
    this.laneR = L.right;
    this.laneX = L.extraLane;
    const out = this.lanes;
    out.length = 0;
    const lo = L.left + LANE_MARGIN;
    const hi = L.right - LANE_MARGIN;
    for (let i = 0; i <= lanes.length; i++) {
      const ln = i < lanes.length ? lanes[i] : L.extraLane;
      if (ln === null || ln === undefined) continue;
      const x = typeof ln === 'number' ? ln : ln.dir === undefined || ln.dir > 0 ? (ln.closed ? NaN : ln.x) : NaN;
      if (x >= lo && (i === lanes.length && L.slackR > 0 ? hinein : x <= hi)) out.push(x);
    }
    // keine Spur passt (Engstelle): die Mitte des freien Raums
    if (!out.length) out.push((L.left + L.right) / 2);
  }

  get kmh() {
    return this.speed * 3.6;
  }

  /** Tempo längs der Straße mit Richtung (m/s): im Rückwärtsgang negativ; speed bleibt immer der Betrag. */
  get v() {
    return this.gear === 'R' ? -this.speed : this.speed;
  }

  get vmax() {
    return this.vmaxBase * (this.sugar > 0 ? 1.08 : 1);
  }

  /** Nächste Fahrspur (0 = links … 3 = rechts). */
  get lane() {
    return clamp(Math.round((this.x + 5.625) / 3.75), 0, 3);
  }

  /** Steht der Tesla (überwiegend) auf der linken Spur? */
  get inLeftLane() {
    return this.x < -3.75 - 0.35;
  }

  get onShoulder() {
    return this.x > this.limits.shoulder;
  }

  /** Spurwechsel per Tipp läuft gerade (für Anzeigen und den Bot). */
  get laneChanging() {
    return !!this.ctrl.lc;
  }

  /** Ein Abschnitt mit unveränderten Pedalen. Die Kräfte der Tasten wachsen beim Halten (Wert zur
   * Abschnittsmitte). Erst danach gewinnt je Pedal die stärkere Eingabe aus Taste und analogem Trigger. */
  applyPedals(dt, ctl, part) {
    const gasKey = part ? part.gas : ctl.gasKey;
    const brakeKey = part ? part.brake : ctl.brakeKey;
    const gasIn = part ? Number(gasKey) : clamp(ctl.throttle || 0, 0, 1);
    const brakeIn = part ? Number(brakeKey) : clamp(ctl.brake || 0, 0, 1);
    this.gasHold = gasKey && gasIn > 0 ? this.gasHold + dt : 0;
    this.brakeHold = brakeKey && brakeIn > 0 ? this.brakeHold + dt : 0;
    const brakeT = PEDAL.brakeT * (1 - PEDAL.brakePer * this.brakeLevel);
    const gas = gasKey ? gasIn * pedalRamp(this.gasHold - dt / 2, PEDAL.gas0, PEDAL.gasT) : gasIn;
    const brake = brakeKey ? brakeIn * pedalRamp(this.brakeHold - dt / 2, PEDAL.brake0, brakeT) : brakeIn;
    const strom = Math.max(ctl.gasTrigger || 0, gas);
    this.pedalBrake = Math.max(ctl.brakeTrigger || 0, brake);
    // Auch ein Tipp mit zwei gleichen Zeitstempeln schaltet den Tempomaten aus (COMMON.md §10).
    if (this.pedalBrake > 0.02) this.cruiseSet = null;
    if (this.gear === 'D') {
      // Nur die Bremse allein legt R ein. (Code-Audit 11 R59-D1: Wer beide Pedale hielt, dem klackte der Gang im Stand
      // alle halbe Sekunde zwischen R und D hin und her, denn Strom legt D wieder ein.)
      const hold = this.mayR && strom <= 0.02 && this.pedalBrake >= REVERSE.press && this.speed < REVERSE.still;
      this.revHold = hold ? this.revHold + dt : 0;
      if (this.revHold >= REVERSE.hold) this.shift('R');
    } else if (this.speed < REVERSE.still && (gasIn > 0.02 || ctl.gasTrigger > 0.02 || !this.mayR)) this.shift('D');
    // Leer zieht das Strompedal nicht mehr – im Rückwärtsgang bremst es aber weiter, wie jede Bremse ohne Akku.
    // (Code-Audit 11 R57-F1: Mit leerem Akku rollte der Wagen in R trotz vollem Strom 3,5 s statt 0,7 s aus, ohne
    // Bremslicht.)
    this.pedalGas = this.empty && this.gear !== 'R' ? 0 : strom;
    // Im Rückwärtsgang bremst das Strompedal.
    this.braking = this.gear === 'R' ? (this.mayR ? this.pedalGas : 1) : this.pedalBrake;
  }

  /**
   * @param {number} dt
   * @param {{steer:number, throttle:number, brake:number, steerKey?:number, steerCancelled?:boolean, steerLog?:Array<[number, number]>,
   *   gasKey?:boolean, brakeKey?:boolean, gasTrigger?:number, brakeTrigger?:number,
   *   pedalLog?:Array<{until:number, gas:boolean, brake:boolean}>,
   *   analog?:number, lane?:number}} ctl steerKey: Lenktasten am Bildende (−1/0/1), steerLog: ihre Kanten in diesem
   *   Bild als [Anteil 0 … 1 am Bild, Richtung], analog: Stick oder Touch-Zug, lane: Spurwechsel-Wunsch (Wischen).
   *   steer ist die Summe für ältere Leser; fehlen Tastenstand und Protokoll oder hat jemand steer selbst gesetzt
   *   (Autopilot), lenkt steer stufenlos.
   * @param {{wet?:number, kappa?:number, grade?:number}} env Nässe 0 … 1, Krümmung (1/m, > 0 links), Steigung dh/ds
   */
  update(dt, ctl, env = {}) {
    this.events.length = 0;
    const wet = env.wet || 0;
    const kappa = env.kappa || 0;
    const grade = env.grade || 0;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.scrapeCooldown = Math.max(0, this.scrapeCooldown - dt);
    this.sugar = Math.max(0, this.sugar - dt);
    this.wobble = Math.max(0, this.wobble - dt);

    // --- Akku --------------------------------------------------------------
    const vr = this.speed / 55;
    // wer rekuperiert, verbraucht keinen Fahrstrom (die Stream-Technik zieht weiter)
    const drivePct = this.regenA > 0.3 ? 0 : 0.25 * vr * vr * (0.4 + 0.6 * Math.max(this.throttle, 0.35));
    const drain = (this.streamDrain + drivePct) * (75 / this.capacity) * AKKU_TEMPO;
    this.battery = Math.max(0, this.battery - drain * dt);
    this.empty = this.battery <= 0;

    // --- Eingaben dieses Bildes ----------------------------------------------
    // Gang (REVERSE): R legt nur der Spieler selbst ein (env.reverse), nie Autopilot, Vorführung oder Halt; ohne
    // diese Erlaubnis bremst R bis zum Stand und legt D ein
    this.mayR = env.reverse === true;
    this.revFloor = Math.max(this.sFar - REVERSE.back, this.limits.back);
    const keyed = ctl.steerLog && ctl.steerKey !== undefined && (ctl.steer || 0) === (ctl.steerKey || ctl.analog || 0);
    const log = keyed ? ctl.steerLog : null;
    const C = this.ctrl;
    if (ctl.steerCancelled) C.cancelPress();
    C.analog = clamp(keyed ? ctl.analog || 0 : ctl.steer || 0, -1, 1);
    // nur die Hand des Spielers (Stick, Touch-Zug) wird bei hohem Tempo ruhiger (STEER.calm); Autopilot und Bots, die
    // steer selbst setzen, lenken wie berechnet
    C.calmAnalog = keyed;
    const o = this.opts;
    const copt = this.copt;
    copt.tip = !!o.tip;
    copt.lanes = this.lanes;
    copt.assist = LANE_ASSIST[o.laneAssist] || null;
    const E = this.env;
    E.kappa = kappa;
    E.assist = CURVE_ASSIST[o.curveAssist] ?? 0;
    const pq = this.pq;
    pq.wet = wet;
    pq.latMul = this.latMul;
    pq.sens = o.sens;
    pq.wetGrip = this.wetGrip;
    pq.grip = this.gripMul;
    pq.firm = this.firm;

    // --- Teilschritte -------------------------------------------------------------------------
    // Das Bild wird an den Tastenkanten geteilt und jedes Stück in gleiche Schritte von höchstens STEER.h zerlegt:
    // Jede Kante wirkt genau zu ihrem Zeitpunkt, und der letzte Schritt endet genau am Bildende (kein Zeitversatz
    // zwischen Bild und Physik, also kein Ruckeln). So fährt dasselbe Tastenskript bei jeder Bildrate dieselbe Bahn.
    const t0 = this.clock;
    const t1 = t0 + dt;
    const keyNow = keyed ? Math.sign(ctl.steerKey) : 0;
    // verlorene Kanten (Pause, Menü) oder ein Aufrufer ohne Protokoll: Tastenstand gleich zu Bildbeginn abgleichen
    if ((!log || !log.length) && C.key !== keyNow) {
      // (eine Szene übernimmt das Steuer – Ladestopp, Folge, Automat: STOP_CTL kommt ohne Tastenstand. Die noch
      // gehaltene Lenktaste ist damit weg, aber nicht losgelassen: Sie zählt nicht als Tipp)
      if (keyed) C.setKey(keyNow, t0, this, copt);
      else C.cancelPress();
    }
    // Spurwechsel-Wunsch (Wischen auf dem Handy). Wer kurz vor der Parklücke am Weihnachtsmarkt nach rechts wischt, meint
    // sie: Der Wagen merkt sich das, bis sie da ist und er langsam genug, um in ihr zu halten – oder bis die Hand lenkt.
    // (Sonst galt der Wisch nur auf zwei Metern Straße)
    const wisch = Math.sign(ctl.lane || 0);
    if (wisch) this.parkWisch = !C.requestLane(wisch, this, copt) && wisch > 0;
    else if (this.parkWisch) this.parkWisch = this.limits.slackR > 0 && !keyNow && !C.analog && !C.requestLane(1, this, copt);
    // Krümmung: der Aufrufer misst sie am Bildanfang; innerhalb des Bildes wird sie aus dem letzten Wert
    // fortgeschrieben (stetige Klothoiden genau, Sprünge bleiben Sprünge) – das hält auch Kurven bildratenfest
    const s0 = this.s;
    let kSlope = 0;
    if (this.kS !== null && s0 - this.kS > 0.05 && Math.abs(kappa - this.kPrev) < 0.002) kSlope = (kappa - this.kPrev) / (s0 - this.kS);
    this.kPrev = kappa;
    this.kS = s0;
    let li = 0;
    let aSum = 0;
    this.lonSum = 0;
    this.regenSum = 0;
    let over = 0;
    let N = 0;
    let ta = t0;
    const pedals = ctl.pedalLog;
    const changes = pedals?.length || 0;
    let from = 0;
    // Input.takePedals liefert den Stand vor jeder Änderung. Für den Rest gilt der Stand am Schrittende.
    // Jede Pedalrampe einmal je Abschnitt berechnen, unabhängig davon, wie oft der Spieler nebenbei lenkt.
    for (let i = 0; i <= changes; i++) {
      const part = pedals?.[i];
      const until = part ? part.until : 1;
      this.applyPedals((until - from) * dt, ctl, part);
      from = until;
      const partEnd = t0 + until * dt;
      while (ta < partEnd - 1e-12) {
        // Kanten, die jetzt fällig sind
        while (log && li < log.length && t0 + log[li][0] * dt <= ta + 1e-9) {
          C.setKey(log[li][1], ta, this, copt);
          li++;
        }
        const tb = log && li < log.length ? Math.min(partEnd, t0 + log[li][0] * dt) : partEnd;
        const n = Math.max(1, Math.ceil((tb - ta) / H - 1e-6));
        const h = (tb - ta) / n;
        copt.h = h;
        for (let k = 1; k <= n && h > 0; k++) {
          const t = ta + k * h;
          this.longStep(this.pedalGas, this.pedalBrake, wet, grade, h);
          E.v = this.speed;
          pq.v = this.speed;
          steerParams(this.P, pq);
          E.kappa = kappa + kSlope * (this.s - s0);
          copt.vk = this.speed * this.speed * E.kappa;
          // (wandern die Spuren quer – Verschwenkung der Baustelle –, so schnell bei diesem Tempo; rückwärts andersherum)
          copt.laneV = this.limits.laneDrift * this.v;
          let d = C.command(t, this, this.P, copt);
          // Koriander: der Wagen schlingert ein wenig (sanft, vorhersehbar)
          if (this.wobble > 0) d = clamp(d + Math.sin(this.wobble * 9 + t * 2) * 0.22, -1, 1);
          lateralStep(this, d, this.P, E, h);
          this.rails();
          aSum += (this.as + this.ac - STEER.imp * this.vi) * h;
          over = Math.max(over, this.over);
          N++;
        }
        ta = tb;
      }
    }
    const brake = this.pedalBrake;
    for (; log && li < log.length; li++) C.setKey(log[li][1], t1, this, copt);
    if (log && log.length && C.key !== keyNow) C.setKey(keyNow, t1, this, copt);
    this.clock = t1;
    if (this.s > this.sFar) this.sFar = this.s;
    // am Ende des Rückwegs angekommen, die Bremse noch gehalten: einmal melden (OMI sagt es)
    if (this.gear === 'R' && !this.revEnd && brake > 0.5 && this.s - this.revFloor < 0.3) {
      this.revEnd = true;
      this.events.push({ type: 'reverseEnd' });
    }

    // --- Ausgaben für Anzeige, Kamera und Spielregeln ------------------------------
    this.vx = this.vs + this.vc + this.vi;
    if (N && dt > 0) {
      this.latAcc = aSum / dt;
      this.lonAcc = this.lonSum / dt;
      this.regenA = this.regenSum > 0 ? this.regenSum / dt : 0;
    }
    // Rekuperation lädt ein klein wenig nach (nicht mit leerem Akku: bei 0 % bleibt der Wagen stehen)
    const kE = REGEN.charge * AKKU_TEMPO * (75 / this.capacity);
    if (this.regenE > 0 && !this.empty) this.battery = Math.min(100, this.battery + this.regenE * kE);
    // … und Schnellerwerden kostet die gewonnene Bewegungsenergie, von der beim Rekuperieren nur eta zurückkommt
    if (this.accE > 0) this.battery = Math.max(0, this.battery - (this.accE * kE) / REGEN.eta);
    this.accE = 0;
    this.empty = this.battery <= 0;
    this.regenE = 0;
    // Bremslichter: Pedal oder kräftige Rekuperation (wie beim echten Wagen)
    if (this.gear === 'D' && this.regenA >= REGEN.light) this.braking = Math.max(this.braking, 0.2);
    // ABS regelt bei voller Bremse in Fahrt (mit Sportbremsen sanfter); nass schon etwas früher
    this.abs = this.gear === 'D' && this.speed > 3 && brake >= 0.9 - 0.15 * wet ? 1 - 0.25 * this.brakeLevel : 0;
    this.latAccSm += (clamp(this.latAcc, -12, 12) - this.latAccSm) * (1 - Math.exp(-8 * dt));
    this.steer = this.u;
    // Lenkrad, Hände und Vorderräder: der Lenkbefehl plus das, was die Kurve gerade braucht
    this.wheel = clamp(this.u + this.ac / STEER.wheelAcc, -1.35, 1.35);
    // rückwärts führt das Heck: Die Nase dreht zur Gegenseite der Querbewegung (lenkt man links, geht das Heck nach
    // links und die Nase nach rechts – wie bei jedem echten Auto)
    const nose = this.gear === 'R' ? -1 : 1;
    this.psi = nose * Math.atan2(this.vx, Math.max(this.speed, 1));
    // Gier fürs Bild (Wagen, Cockpit, Drohne): weich begrenzt statt hart abgeschnitten – der harte Anschlag bei 0,22
    // ließ den Blick im Ort mitten im Schwenk stehen bleiben – und leicht nachgeführt (YAW_SMOOTH), damit ein
    // Tastendruck den Blick nicht ruckartig herumreißt (Besitzer, 16.12.2026: „Es ruckelt“)
    const yawWant = nose * softclip(Math.atan2(this.vx, Math.max(this.speed, 4)), 0.22);
    const ky = 1 - Math.exp(-YAW_SMOOTH * dt);
    this.yaw1 += (yawWant - this.yaw1) * ky;
    this.yaw += (this.yaw1 - this.yaw) * ky;
    const was = this.understeer;
    this.understeer = clamp(over, 0, 1.5);
    if (this.understeer >= 1 && was < 1) this.events.push({ type: 'understeer' });
    // Quietschen: leise ab 85 % der Haftung, voll, wenn der Wagen deutlich schiebt
    const use = this.P.grip > 0 ? Math.abs(this.ac) / this.P.grip : 0;
    this.squeal = clamp((use - 0.85) / 0.15, 0, 1) * 0.6 + clamp(this.understeer, 0, 1) * 0.4;

    // Standstreifen
    if (this.onShoulder && this.speed > 5) {
      this.shoulderTime += dt;
    } else {
      this.shoulderTime = Math.max(0, this.shoulderTime - dt * 2);
    }
  }

  /** Ein Teilschritt der Längsdynamik (Strom, Bremse, Tempomat, Steigung, Tempo-Obergrenzen). */
  longStep(throttleIn, brake, wet, grade, hSchritt) {
    if (this.gear === 'R') return this.reverseStep(throttleIn, brake, wet, grade, hSchritt);
    // nach einem Frontal-Rempler: zurückfedern, solange zieht nichts nach vorn (nie hinter das Ende des Rückwegs)
    if (this.recoil > 0) {
      this.s = Math.max(Math.min(this.s, this.revFloor), this.s - this.recoil * hSchritt);
      this.recoil = Math.max(0, this.recoil - RECOIL.decel * hSchritt);
      this.speed = 0;
      this.aAuto = 0;
      this.throttle += (0 - this.throttle) * (1 - Math.exp(-8 * hSchritt));
      return;
    }
    const v = this.speed;
    // steil bergauf etwas weniger Höchsttempo (bei 6 % gut 3 %, bei 8 % 6 %)
    const vmax = this.vmax * (1 - 1.2 * Math.max(0, grade - 0.03));
    const slope = G * grade * 0.55; // Hangabtrieb, bewusst gedämpft
    const drag = 0.12 + 0.00011 * v * v;
    // die Bremse gewinnt immer: wer beide Pedale tritt, bremst
    let throttle = brake > 0.02 ? 0 : throttleIn;
    let acc = 0;
    // mit leerem Akku hält der Tempomat nichts mehr: Der Wagen rollt aus wie ohne Pedal (das Tempo folgt ihm), und er
    // ist aus – sein Schild neben dem Tempo (ui.js CruiseBadge) geht weg. (Audit 11 R50-F2: Es zeigte beim Ausrollen
    // bis zum Ende des Streams „Tempomat 130“, gut 20 s lang, als hielte er das Tempo)
    if (this.empty) this.cruiseSet = null;
    // Unter CRUISE.min hält er nichts (Besitzer, 16.12.2026: „Erst ab 30 km/h“) – auch nicht, wenn das Tempo ohne
    // Bremse dorthin fiel: Wer auf ein Stauende auffährt, steht danach fast (collide), und der Tempomat fuhr ihn ohne
    // Pedal wieder auf sein Tempo und gleich noch einmal in den Wagen davor (Code-Audit 11 R56-R1). Er ist dann aus,
    // bis der Spieler wieder Strom gibt; die Luft darunter (CRUISE.luft) fängt kleine Schwankungen um 30 km/h ab.
    if (this.cruiseSet !== null && v < CRUISE.min - CRUISE.luft) this.cruiseSet = null;
    const cruise = this.cruiseSet !== null && brake <= 0.02 && throttle <= 0.02;
    // Obergrenze: Wer fährt, bestimmt der Spieler (plan/COMMON.md). Sein Pedal und sein Tempomat kennen nur das
    // Höchsttempo des Wagens – kein Tempolimit, keinen Halt, keinen Blitzer (Code-Audit 7, Besitzer 14.12.2026: der
    // Tempomat „darf das Tempo automatisch halten“, mehr nicht). Nur der brave Fahrer (lawful: Autopilot, Prüfstände)
    // hält vmax der Welt und bremst mit ihr vor Limits und Halten
    const L = this.limits;
    const law = this.lawful;
    const top = law ? Math.min(vmax, L.vmax) : vmax;
    // fällt die Obergrenze der Welt gerade planmäßig, bremst der brave Fahrer mit ihr mit (sonst liefe er ihr hinterher)
    const fall = law && L.vmax < vmax ? L.decel : 0;
    if (cruise) {
      // Tempomat: hält das gesetzte Tempo, auch am Berg (bergab bremst er dafür mit dem Motor: Bremslicht wie beim
      // Rekuperieren)
      const want = clamp((Math.min(this.cruiseSet, top) - v) * 0.9, -2.2, 1.6) - (top < this.cruiseSet ? fall : 0);
      this.aAuto += clamp(want - this.aAuto, -5 * hSchritt, 5 * hSchritt);
      acc = this.aAuto;
      throttle = clamp((acc + drag + slope) / DRIVE.a, 0, 1);
      if (acc < -drag) this.regenSum += (-acc - drag) * hSchritt;
    } else {
      if (throttle > 0.02 && v < top) {
        acc += throttle * driveAccel(v, vmax, this.accelMul);
      }
      if (brake > 0.02) acc -= brake * brakeDecel(this.brakeLevel, wet);
      if (throttle <= 0.02 && brake <= 0.02) {
        // ohne Pedal: Rekuperation (REGEN), mit leerem Akku rollt er wie bisher schwer aus
        const rg = this.empty ? 0 : regenDecel(v, this.opts.regen);
        acc -= drag + rg + (this.empty ? 1.4 : 0);
        this.regenSum += rg * hSchritt;
        this.regenE = (this.regenE || 0) + rg * v * hSchritt;
      }
      acc -= slope;
      // über der Obergrenze sanft herunter (Software-Drossel: Höchsttempo, beim braven Fahrer das Tempolimit und der Halt)
      if (v > top) acc = Math.min(acc, -fall - clamp((v - top) * 0.8, 0.3, v > vmax ? 1.5 : 2.5));
      // Übernimmt gleich der Tempomat, beginnt er beim Halten (0), nie beim Schub des Pedals: Er baut seine
      // Beschleunigung ruckfrei nur mit 5 m/s³ ab und trug den Wagen so nach dem Loslassen weit über das Tempo, das er
      // halten soll – ein Gastipp von 0,3 s aus dem Stand endete bei 30 statt 6 km/h (Testfahrt 16.12.2026: „ein kurzer
      // Tipp auf das Gas, der Wagen sofort auf 50 km/h beschleunigt“), bei 90 km/h ging es noch 1 s lang bis 98 km/h
      this.aAuto = Math.min(acc, 0);
      // Strom setzt das Tempo des Tempomaten (Einstellung an) und hebt es, ab CRUISE.min; jedes Bremsen, auch kurz,
      // schaltet ihn ab, bis wieder Strom kommt (Besitzer, 14.12.2026)
      if (brake > 0.02) this.cruiseSet = null;
      else if (this.opts.cruise && throttle > 0.02) this.cruiseSet = v >= CRUISE.min ? v : null;
    }
    this.throttle += (throttle - this.throttle) * (1 - Math.exp(-8 * hSchritt));
    this.speed = Math.max(0, v + acc * hSchritt);
    if (v <= top && this.speed > top) this.speed = top;
    this.lonSum += this.speed - v;
    if (this.speed > v) this.accE += (this.speed * this.speed - v * v) / 2;
    this.s += this.speed * hSchritt;
  }

  /**
   * Ein Teilschritt im Rückwärtsgang (REVERSE): Die Bremse fährt sanft rückwärts, das Strompedal bremst; vor dem Ende
   * des Rückwegs (revFloor) bremst der Wagen weich bis zum Stand. speed bleibt der Betrag, s fällt. Ohne Erlaubnis
   * (mayR) zählt das Pedal nicht, und der Wagen bremst bis zum Stand.
   */
  reverseStep(gas, pedal, wet, grade, h) {
    const R = REVERSE;
    const v = this.speed;
    const room = Math.max(0, this.s - this.revFloor - 0.05);
    // (die Tempolimits der Welt gelten rückwärts nicht: Wer am Brunnen zu weit gerollt ist, setzt zurück, R.vmax genügt)
    const top = Math.min(R.vmax, Math.sqrt(2 * R.soft * room));
    const stop = this.mayR ? gas : 1;
    const drive = this.mayR && !this.empty && stop <= 0.02 ? pedal : 0;
    let acc;
    if (stop > 0.02) acc = -R.brake * stop * (1 - wet * 0.18);
    else if (drive > 0.02) acc = drive * R.acc;
    else acc = -R.coast;
    // Steigung voraus heißt Gefälle hinter dem Wagen: rückwärts rollt er dort etwas leichter (wie vorwärts gedämpft)
    acc += G * grade * 0.55;
    if (v > top) acc = Math.min(acc, -R.soft - (v - top) * 4);
    this.aAuto = 0;
    this.throttle += (drive * 0.5 - this.throttle) * (1 - Math.exp(-8 * h));
    this.speed = Math.max(0, v + acc * h);
    if (v <= top && this.speed > top) this.speed = top;
    // rückwärts schneller werden heißt nach hinten beschleunigen
    this.lonSum -= this.speed - v;
    const s1 = this.s - this.speed * h;
    // nie hinter das Ende des Rückwegs – und wer schon dahinter steht (eben erst in einen neuen Abschnitt gerollt),
    // bleibt stehen, statt nach vorn zu springen
    if (s1 < this.revFloor) {
      this.s = Math.min(this.s, this.revFloor);
      this.speed = 0;
    } else this.s = s1;
  }

  /**
   * Gang wechseln (REVERSE) und den Spielregeln melden. Jeder Wechsel schaltet den Tempomaten aus, bis wieder Strom kommt,
   * und beendet ein Zurückfedern (RECOIL).
   */
  shift(gear) {
    this.gear = gear;
    this.revHold = 0;
    this.revEnd = false;
    this.speed = 0;
    this.aAuto = 0;
    this.recoil = 0;
    this.cruiseSet = null;
    this.events.push({ type: 'gear', gear });
  }

  /**
   * Leitplanken: sanft abprallen; wer weiter nach außen lenkt oder treibt, schrammt weiter. Eine Grenze, die auf den
   * quer ruhenden Wagen zukommt (die XXL-Welt verengt so die Fahrbahn und führt um die Brunneninsel), schiebt ihn
   * nur mit, ohne Schramme: dafür nennt die Welt mit limits.slack, bis zu welcher Querbewegung nach außen der Wagen
   * als ruhend gilt (die abklingenden Anteile werden nie genau null). An der festen Leitplanke ist das 0.
   */
  rails() {
    const L = this.limits;
    if (this.x >= L.left && this.x <= L.right) return;
    const side = this.x < L.left ? -1 : 1;
    this.x = side < 0 ? L.left : L.right;
    const out = (this.vs + this.vc + this.vi) * side;
    if (out <= (side > 0 ? Math.max(L.slack, L.slackR) : L.slack)) return;
    const hard = out > 1.2;
    if (this.vs * side > 0) this.vs = 0;
    if (this.vc * side > 0) this.vc = 0;
    this.vi = -side * Math.min(1.5, out * 0.4);
    if (this.scrapeCooldown <= 0) {
      this.scrapeCooldown = 0.6;
      this.speed *= hard ? 0.9 : 0.97;
      // kostet keinen Punkt, zeichnet aber die Seite – am Wagen (wagenSeite), dorthin ruckt auch der Kopf (main.js)
      const wagen = this.wagenSeite(side < 0 ? 'left' : 'right');
      this.damage.scrape(wagen);
      this.events.push({ type: 'rail', side, hard, wagen });
    }
  }

  /**
   * Zusammenstoß verarbeiten. Gibt true zurück, wenn er zählt; ev.zone (front/rear/left/right, Seite der Simulation),
   * ev.wagen (dieselbe Zone am Wagen, wagenSeite: Schaden, Kopfruck) und ev.power (m/s).
   */
  collide(ev, zaehlt = true) {
    // Auseinanderschieben gibt es immer, nur der Karosserie-Punkt hat eine Schonfrist (und im Abspann zählt keiner
    // mehr: zaehlt false, game.js abspannFahrt)
    const counts = zaehlt && this.cooldown <= 0;
    const c = ev.car;
    const sideHit = ev.lonOverlap > ev.latOverlap * 1.6;
    if (c.oncoming && ev.headOn) {
      // frontal in den Gegenverkehr: kein Durchfahren – zurück an die Stoßstelle, Stillstand, Zurückfedern; der
      // Tempomat ist danach aus (er führe sonst gleich wieder hinein), bis der Spieler wieder Strom gibt
      ev.zone = 'front';
      ev.power = ev.closing;
      this.s = Math.min(this.s, c.s - (c.len + this.len) / 2 - 0.35);
      this.speed = 0;
      this.aAuto = 0;
      this.cruiseSet = null;
      // (das Zurückfedern gibt es nur vorwärts: longStep federt nur in D, rückwärts fährt der Wagen ohnehin vom anderen weg.
      // Code-Audit 11 R57-F2: Im Rückwärtsgang blieb es liegen und kam erst beim nächsten D, Sekunden später – der Wagen
      // stand trotz Strom und rutschte zurück)
      if (counts && this.gear === 'D') this.recoil = clamp(RECOIL.k * ev.closing, RECOIL.min, RECOIL.max);
    } else if (!sideHit && ev.ds > 0) {
      // Auffahren: hinter dem Fahrzeug bleiben
      ev.zone = 'front';
      ev.power = Math.max(0, this.speed - c.speed);
      this.s = c.s - (c.len + this.len) / 2 - 0.35;
      if (counts) {
        this.speed = Math.max(0, Math.min(this.speed, c.speed) - 4);
        c.speed += 2.5;
      } else this.speed = Math.min(this.speed, c.speed);
    } else if (!sideHit && ev.ds < 0 && this.gear === 'R') {
      // rückwärts angestoßen: unser Rempler, der Wagen steht vor dem anderen
      ev.zone = 'rear';
      ev.power = this.speed + Math.max(0, c.speed);
      const s1 = c.s + (c.len + this.len) / 2 + 0.35;
      this.s = s1;
      this.speed = 0;
      if (counts) c.speed = Math.max(0, c.speed - 2);
    } else if (!sideHit && ev.ds < 0) {
      // jemand fährt uns hinten drauf (selten, die KI passt eigentlich auf). angefahren: Der andere war der Schnellere,
      // er hat Mini Adam gerammt, nicht umgekehrt (Game.onCrash verhaftet dann nicht; Audit 10, V1)
      ev.zone = 'rear';
      ev.angefahren = c.speed > this.speed;
      ev.power = Math.max(0, c.speed - this.speed);
      if (counts) {
        this.speed += 2;
        c.speed = Math.max(0, this.speed - 4);
      } else c.speed = Math.min(c.speed, this.speed);
      c.s = this.s - (c.len + this.len) / 2 - 0.4;
    } else {
      // seitlicher Rempler: der Stoß schiebt quer weg (vi), Spieler- und Kurvenanteil bleiben
      const dir = ev.dx > 0 ? -1 : 1;
      ev.zone = dir < 0 ? 'right' : 'left';
      ev.power = Math.abs(this.vx) + 1.5;
      const vx = this.vs + this.vc + this.vi;
      if (counts) {
        this.x += dir * (ev.latOverlap + 0.12);
        this.vi += dir * 3.2 - vx;
        this.speed *= 0.93;
        c.speed *= 0.97;
      } else {
        this.x += dir * (ev.latOverlap + 0.05);
        this.vi += dir * Math.max(1.5, vx * dir) - vx;
      }
    }
    ev.wagen = this.wagenSeite(ev.zone);
    if (!counts) return false;
    this.damage.hit(ev.wagen);
    // ein harter Frontal-Rempler kostet zwei Punkte
    if (c.oncoming && ev.headOn && ev.closing * 3.6 >= RECOIL.hard) this.damage.hit(ev.wagen);
    this.hits = this.damage.hits;
    this.cooldown = 1.6;
    return true;
  }

  /** Repariert bis zu n Karosserie-Punkte (älteste Schäden zuerst, mit Pflaster). Gibt die Zahl zurück. */
  repair(n = 1) {
    const k = this.damage.repair(n);
    this.hits = this.damage.hits;
    return k;
  }
}
