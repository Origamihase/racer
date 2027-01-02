// Gegenverkehr abseits der Autobahn (der Eigentümer, 21.11.2026: „Gegenverkehr außerhalb der Autobahn“): Auf
// Ortsstraßen und Landstraßen (auch dem Zubringer) kommen dem Wagen in der Gegenspur Autos entgegen – die Spur dir −1
// der Querschnitte in trip.js PROFILES –, ab und zu ein Transporter, auf der Landstraße selten ein Wohnmobil. Im Ort
// fahren sie 40–50 km/h, draußen 70–95 km/h, mit den Lichtern des Verkehrs (vorn die Scheinwerfer, hinten die
// Rücklichter, models/vehicles.js).
//
// - Sie tauchen weit voraus auf (GEGEN.spawn) und verschwinden hinter dem Wagen; ihre ganze Strecke bis zum Wagen
//   liegt auf Straßen mit Gegenspur – nie auf der Autobahn, einer Rampe, im Ladepark.
// - Über einen Brunnenplatz fahren sie links um die Insel herum, wie die Straße dort gebaut ist (plan.js SQUARE,
//   inselBahn). Bis zum 24.12.2026 fuhr dort keiner: Wer der Insel auf 28 m nahe kam, war in einem Bild weg. Die Parklücke
//   am Markt liegt mitten in diesem Stück (marktbucht.js); wer dort ausparkte, dem verschwand der nächste Entgegenkommende
//   10 m vor der Haube und der übernächste im Spiegel (der Eigentümer nach einer Testfahrt: „In der Stadt ist beim
//   Ausparken vom Weihnachtsmarkt einfach der Gegenverkehr verschwunden.“). Läuft am Brunnen eine Folge BrunnenTV, bleibt
//   der Platz leer (folge).
// - Sie fahren mit dem Fahrermodell des Verkehrs (world/fahrer.js; der Eigentümer, 16.12.2026: „Überarbeite die KI der
//   NPCs“): Jeder hat einen Fahrer mit eigenem Abstand und eigener Beschleunigung, fährt auf sein Tempo zu, wie ein
//   Auto anfährt (bis dahin: stets 2 m/s² bis zum Anschlag), hält hinter dem Vordermann Abstand nach Sekunden statt
//   nach festen Metern und nimmt Kurven so langsam, dass sie sich gemütlich fahren (GEGEN.kurve – bis dahin fuhr er
//   durch jede Landstraßenkurve mit seinen 70 bis 95 km/h, bei 120 m Radius mit 5,8 m/s² zur Seite).
// - Steht oder fährt der Spieler in ihrer Spur, bremsen sie (GEGEN.brake) und warten; wer dann doch hineinfährt,
//   rempelt (Ereignis 'crash' wie im Verkehr der Autobahn, Game.onCrash). Sonst berühren sie ihn nie, und sie lenken nie
//   in seine Spur: Ihre Spurmitte ist die der Gegenspur (laneX), ihr rechter Rand bleibt links der eigenen Spur.
// - Wer wegen des Spielers steht – dicht vor ihm angehalten oder mit ihm zusammengestoßen –, bleibt stehen, bis seine
//   Spur frei ist (GEGEN.warten; der Eigentümer, 17.12.2026: „Wenn man frontal in den Gegenverkehr kommt, einen Unfall
//   baut und dann rückwärts fährt, kommt der Gegenverkehr sehr schnell hinterher. So kann man nicht wirklich gut
//   ausweichen.“). Bis dahin stand er nur, solange 3 m vor dem Spieler kein Platz war: Setzte der zurück, rollte er
//   ihm mit bis zu 22 km/h nach und stand wieder 3 m vor seiner Stoßstange – zum Herauslenken zu wenig, und wer Strom
//   gab, rempelte erneut. Nach einem Rempler wartet er mit Warnblinker.
// - Kommt die Berührung von vorn (ein Bild zuvor lagen beide der Länge nach noch nicht übereinander), ist es ein
//   Frontal-Rempler (headOn, der Besitzer am 24.11.: „fährt man einfach durch das entgegenkommende Auto“): Beide stehen
//   sofort, der Entgegenkommende federt ein Stück zurück (GEGEN.crash) und wartet, der Spieler ebenso (Player.collide);
//   das Ereignis nennt die Annäherung (closing, m/s), nach der die Werkstatt rechnet. Seitlich gestreift (beide waren
//   schon nebeneinander) bleibt es ein seitlicher Rempler.
// - Höchstens GEGEN.max zugleich (je Fahrzeug etwa sieben Zeichenaufrufe, in der Ferne einer: models/fernform.js), aus
//   einem eigenen kleinen Vorrat.
// Gesetzt werden sie wie der Verkehr: im Rahmen ihres Abschnitts (trip.locate), mit dessen Scherung zum Spieler.
import * as THREE from 'three';
import { planenZeichnen, Vehicle } from '../../models/vehicles.js';
import { PROFILES } from '../../game/trip.js';
import { XXL_BEHIND, SQUARE, squareOf } from './plan.js';
import { fahrzeugKontakt, KONTAKT } from './gegenbogen.js';
import { abbiegen, abbiegerVorschau, kurvenRand, setzeAbbieger } from './abbiegen.js';
import { appearScale, augenAbstand, brakeLight } from '../traffic.js';
import { VIEW_BEHIND } from '../road.js';
import { fahrerFuer, beschleunigung, freieFahrt } from '../fahrer.js';
import { curveAt } from '../../curve.js';
import { zufall, mitZufall } from '../../zufall.js';

// Eigener Zufall (zufall.js): Art, Tempo und Abstand der Entgegenkommenden ziehen aus dem Bereich „gegenverkehr“, den
// der Stream neu sät (zufallKeim, Game.start): gleicher Keim, gleicher Gegenverkehr. Der Bau eines Fahrzeugs (Farbe,
// Kennzeichen, Blinktakt) würfelt wie beim Verkehr der Autobahn in „fahrzeugbau“: Ob ein Wagen neu gebaut oder aus dem
// Vorrat geholt wird, verschiebt die Folge nicht. (Audit 8, Befund W3, 16.12.2026: Bis dahin zog er aus einer eigenen
// Folge mulberry32(1121), die beim Laden der Seite entstand und nie neu gesät wurde, und der Bau zog aus derselben –
// der zweite Stream einer Sitzung mit demselben Keim hatte anderen Gegenverkehr als der erste.)
const GEGEN_ZUFALL = zufall('gegenverkehr');
const BAU = zufall('fahrzeugbau');

const KMH = 1 / 3.6;
// In der Seitenstraße bleibt s fast gleich. Für den Abstand in der Schlange
// zählt weiter die zurückgelegte Strecke entlang der Spur.
const laengs = (c) => c.bogen ? c.bogen.anfang - c.bogen.weg : c.s;
export const GEGEN = {
  // [Typ, Gewicht] (CAR_TYPES in models/vehicles.js; einen Bus gibt es dort nicht)
  kinds: {
    stadt: [['klein', 4], ['kompakt', 5], ['limo', 2], ['kombi', 2], ['suv', 2], ['transporter', 1]],
    land: [['klein', 2], ['kompakt', 4], ['limo', 3], ['kombi', 3], ['suv', 3], ['sport', 0.6], ['transporter', 1.2], ['wohnmobil', 0.4]],
  },
  speed: { stadt: [40, 50], land: [70, 95] }, // km/h
  gap: { stadt: [120, 260], land: [260, 560] }, // Abstand zum vorigen Entgegenkommenden (m)
  // So weit voraus tauchen sie auf (m): Dort ist ein Wagen im Vollbild drei bis fünf Punkte breit. Bis zum 24.12.2026
  // kamen sie im Ort 190 bis 280 m voraus dazu, sechs bis zwölf Punkte breit und mitten auf der geraden Straße.
  spawn: [440, 580],
  max: 5,
  // So weit hinter dem Wagen verschwinden sie: dort ist der Dunst dicht (sky.js backFog). Bis 24.12.2026 waren es 45 m,
  // wo er erst einsetzt – im Innenspiegel war jeder, der eben vorbeigefahren war, mit einem Schlag weg.
  behind: VIEW_BEHIND,
  brake: 6, // m/s², wenn der Spieler in ihrer Spur ist
  ease: 3, // m/s²: so sanft gehen sie vor dem Ortseingang auf das Tempo im Ort herunter
  // Kurven: höchstens lat m/s² zur Seite, dafür schon look Meter davor mit dec m/s² herunter (geschaut wird alle step
  // Meter); reicht das einmal nicht, weil die Kurve sehr eng ist, bremst er mit höchstens hart m/s²
  kurve: { lat: 2.8, dec: 1.5, look: 200, step: 10, hart: 3 },
  look: 90, // so weit voraus achten sie auf ihn
  clear: 0.1, // seitlicher Abstand, unter dem der Spieler als in ihrer Spur gilt (m, zusätzlich zu den halben Breiten)
  taper: 40, // Übergang der Spurmitte zwischen zwei Abschnitten (wie J.taper)
  // nach einem Frontal-Rempler: so lange steht der Entgegenkommende mindestens (s), so federt er zurück (m/s je m/s
  // Annäherung, höchstens back, abklingend mit decel m/s²)
  crash: { stop: 2.5, k: 0.05, back: 2.5, decel: 7 },
  // Wer wegen des Spielers steht, wartet, bis seine Spur frei ist. Wann er anhält, statt dem Spieler nachzurollen:
  // mit weniger als nah Metern Luft zu ihm und langsamer als langsam m/s (über dem Tempo des Rückwärtsgangs,
  // player.js REVERSE.vmax 4,2 m/s: Auch wer einem Zurücksetzenden folgt, ist so langsam) – dann mit mindestens dec
  // m/s² bis zum Stand. Wann es weitergeht: Der Spieler ist frei Sekunden lang nicht mehr vor ihm in seiner Spur, mit
  // mindestens quer Metern Luft zwischen beiden (mehr als clear: Wer anfährt, fährt nicht haarscharf an ihm vorbei).
  warten: { nah: 15, langsam: 7, dec: 3, frei: 0.8, quer: 0.4 },
};

/** Hat dieser Abschnitt eine Gegenspur, auf der Gegenverkehr fährt? 'stadt', 'land' oder null. */
export function twoWay(sec) {
  if (!sec) return null;
  // Hinter dem Terminal läuft die Gegenspur bis unter das Verladedach oder auf die Fähre weiter.
  if (sec.kind === 'stadt' || (sec.kind === 'term' && sec.arrival)) return 'stadt';
  if (sec.kind === 'land' || sec.kind === 'zub') return 'land';
  return null;
}

// Wunschtempo auch beim ersten Einsetzen auf den verbleibenden Bremsweg begrenzen. Ein Wagen kann auf
// dem Zubringer nur wenige Meter vor dem Ort auftauchen. Selbst eine Vollbremsung käme dann zu spät.
function streckenTempo(path, sec, s, pace) {
  const kind = twoWay(sec) || 'stadt';
  const [a, b] = GEGEN.speed[kind];
  const v = (a + (b - a) * pace) * KMH;
  if (kind !== 'land' || twoWay(path.sections[path.sections.indexOf(sec) - 1]) !== 'stadt') return v;
  const [p, q] = GEGEN.speed.stadt;
  const vS = (p + (q - p) * pace) * KMH;
  return Math.min(v, Math.sqrt(vS * vS + 2 * GEGEN.ease * Math.max(0, s - sec.s0 - 2)));
}

/** Mitte der Gegenspur eines Abschnitts (Rahmenkoordinate x). */
export function oncomingX(sec) {
  const P = PROFILES[sec.profile];
  const l = P && P.lanes.find((q) => q.dir < 0);
  return l ? l.x : null;
}

const _bahn = { x: 0, m: 0 };
const _kf = { x: 0, z: 0, th: 0, y: 0, k: 0, dk: 0, xr: 0, g: 0 };
/**
 * Höchsttempo d Meter vor dem Spieler für einen, der ihm entgegenkommt (voraus liegt für ihn, was näher am Spieler
 * ist): so, dass er jede Kurve der nächsten GEGEN.kurve.look Meter mit sanftem Bremsen gemütlich nimmt (Infinity: keine
 * Grenze). Die Bahn ist die des Spielers (curve.js) – der Gegenverkehr fährt nur auf seinem Weg.
 */
export function kurvenTempo(d) {
  const K = GEGEN.kurve;
  let v = Infinity;
  for (let u = 0; u <= K.look; u += K.step) {
    const k = Math.abs(curveAt(d - u, _kf).k);
    if (k < 1e-5) continue;
    v = Math.min(v, Math.sqrt(K.lat / k + 2 * K.dec * u));
  }
  return v;
}

/**
 * Links um die Brunneninsel q (plan.js squareOf): Über den ganzen Platz, von seinem einen Ende bis zum anderen, schwenkt
 * die Gegenspur (Mitte x) in einem weichen Bogen aus, neben der Insel liegt sie mitten in der Fahrbahn links von ihr.
 * out: x – Mitte der Spur bei s, m – ihre Neigung dort (dx/ds). Die engsten Stellen sind neben der Insel und an den Enden
 * des Platzes, dort hat der Bogen die Krümmung inselKruemmung (Radius 12 m an der größten Insel, 21 m an der kleinsten).
 */
export function inselBahn(q, s, x, out) {
  const L = q.r + SQUARE.run;
  const ds = s - q.s;
  const t = Math.abs(ds) / L;
  out.x = x;
  out.m = 0;
  if (t >= 1) return out;
  const weit = x - (q.aL + SQUARE.loop / 2);
  out.x = x - weit * (1 - t * t * (3 - 2 * t));
  out.m = (Math.sign(ds) * weit * 6 * t * (1 - t)) / L;
  return out;
}
export const inselKruemmung = (q, x) => (6 * (x - (q.aL + SQUARE.loop / 2))) / (q.r + SQUARE.run) ** 2;

// Auch das ausschwenkende Heck muss am stehenden Tesla vorbeipassen (#541). Nur der
// Teil des Bogens in Reichweite zählt, für den gedrehten Wagen bis zur halben Diagonale.
// Die äußere Ecke liegt höchstens |m| mal eine halbe Wagenlänge neben der Spurmitte
// plus der halben Breite. Das Maximum von x + |m| * len / 2 auf der halben Inselbahn
// liegt bei u (Ableitung von inselBahn), begrenzt auf den erreichbaren Abschnitt.
function ausschlag(q, x, s, len, c) {
  const L = q.r + SQUARE.run;
  const d = Math.abs(s - q.s);
  const h = (len + Math.hypot(c.len, c.w)) / 2;
  if (d >= L + h) return -Infinity;
  const u = (L - c.len + Math.hypot(L, c.len)) / 2;
  const y = Math.max(d - h, Math.min(u, d + h));
  const bahn = inselBahn(q, q.s + y, x, _bahn);
  return bahn.x + Math.abs(bahn.m) * c.len / 2;
}

/**
 * Höchsttempo bei s vor und auf dem Bogen um die Insel q (Mitte der Gegenspur x): Bis der Platz beginnt, ist er so langsam,
 * dass sich der ganze Bogen gemütlich fährt (GEGEN.kurve, 21 bis 28 km/h), und bleibt es bis an sein Ende.
 */
export function inselTempo(q, s, x) {
  const K = GEGEN.kurve;
  const L = q.r + SQUARE.run;
  const ds = s - q.s;
  return ds < -L ? Infinity : Math.sqrt(K.lat / inselKruemmung(q, x) + 2 * K.dec * Math.max(0, ds - L));
}

const pickW = (list, rnd) => {
  let r = rnd() * list.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of list) {
    r -= w;
    if (r <= 0) return k;
  }
  return list[list.length - 1][0];
};

// Beim Lenken kann der erste Kontakt zwischen zwei Bildern liegen. Für die
// Wertung zählt die Lage bei der Berührung. Zum Trennen der Wagen braucht
// Player.collide weiterhin die volle Überdeckung am Ende des Schritts.
function streiferBeimLenken(p, vorher, c, dx, ds, davor, kontakt) {
  const wagen = { w: p.w, len: p.len, yaw: vorher.yaw };
  const quer = c.xPrev - vorher.x;
  let frei = 0, trifft = 1, erster = kontakt;
  // Zwölf Halbierungen grenzen selbst vier Meter auf einen Millimeter ein.
  for (let i = 0; i < 12; i++) {
    const k = (frei + trifft) / 2;
    wagen.yaw = vorher.yaw + k * ((p.yaw || 0) - vorher.yaw);
    const an = fahrzeugKontakt(wagen, c, quer + k * (dx - quer), davor + k * (ds - davor), davor);
    if (an) {
      trifft = k;
      erster = an;
    } else frei = k;
  }
  return erster.lonOverlap > erster.latOverlap * KONTAKT.seitenFaktor;
}

export class Gegenverkehr {
  /**
   * @param {THREE.Object3D|null} parent Szene (null: ohne Bild, Node-Tests)
   * @param {object} o rnd: Zufall (Standard: der Bereich „gegenverkehr“, siehe oben), make(kind): Fahrzeug bauen ({ group,
   *   length, width, updateLights?, setBrake? }; Standard: Vehicle aus models/vehicles.js, gewürfelt in „fahrzeugbau“)
   */
  constructor(parent, { rnd = GEGEN_ZUFALL.random, make = null } = {}) {
    this.group = new THREE.Group();
    this.group.name = 'Gegenverkehr';
    if (parent) parent.add(this.group);
    this.rnd = rnd;
    this.make = make || ((kind) => mitZufall(BAU, () => new Vehicle(kind)));
    this.pool = new Map();
    this.cars = [];
    this.events = [];
    this.next = 0; // nächster Abstand (m), ab dem einer nachkommt
    this.spracheBei = null; // (s) => Sprache des Lands dort, für die Aufschriften neuer Wagen (main/fahrt.js); null: deutsch
    // Solange eine Folge BrunnenTV läuft (main/fahrt.js platzFrei): (c) => kann der Wagen c jetzt verschwinden, ohne dass
    // es jemand sieht? Sonst null
    this.folge = null;
    this.platz = false;
    this.pPrev = null; // wo der Spieler ein Bild zuvor war (von vorn oder von der Seite?)
    this.stats = { spawned: 0, crashes: 0, headOn: 0, max: 0 };
  }

  /** Ein Fahrzeug aus dem Vorrat, das bei s auf die Straße kommt. */
  acquire(kind, s) {
    const list = this.pool.get(kind) || [];
    this.pool.set(kind, list);
    let v = list.find((x) => !x.inUse);
    if (!v) {
      v = this.make(kind);
      list.push(v);
      this.group.add(v.group);
    }
    v.inUse = true;
    v.group.visible = true;
    v.setBrake?.(false);
    v.setBlink?.(0);
    v.formNeu = true; // (Fernform: nimmt beim nächsten Bild die Form seiner Seite der Schwelle, Vehicle.formNach)
    v.neuBeschriften?.(this.spracheBei?.(s)); // (Plane, Tafel, Aufkleber, Kennzeichen; würfelt im eigenen Bereich)
    return v;
  }

  release(c) {
    c.v.inUse = false;
    c.v.group.visible = false;
  }

  reset() {
    for (const c of this.cars) this.release(c);
    this.cars = [];
    this.events.length = 0;
    this.next = 0;
    this.platz = false;
    this.pPrev = null;
  }

  /** Der Abschnitt mit Gegenspur bei s auf diesem Weg oder null (dort fährt kein Gegenverkehr). */
  allowed(path, s) {
    const L = path.sections;
    let i = L.length - 1;
    while (i > 0 && s < L[i].s0) i--;
    const sec = L[i];
    return sec && s >= sec.s0 && s <= sec.s1 && twoWay(sec) ? sec : null;
  }

  /** Nur beim Überqueren der Grenze neu suchen. Wo die Gegenspur an einer
   * Rampe endet, gilt am Rand weiter der letzte Abschnitt mit Gegenverkehr. */
  abschnittBei(path, sec, s) {
    return s >= sec.s0 && s < sec.s1 ? sec : this.allowed(path, s) || sec;
  }

  /** Kann auf der ganzen Strecke von a bis b (a < b) Gegenverkehr fahren? */
  clearPath(path, a, b) {
    for (let s = a; s < b; s += 8) if (!this.allowed(path, s)) return false;
    return !!this.allowed(path, b);
  }

  /** Spurmitte bei s: die des Abschnitts, an seinen Enden weich in die des Nachbarn übergeführt. */
  laneX(path, sec, s) {
    const x = oncomingX(sec);
    const L = path.sections;
    const i = L.indexOf(sec);
    const h = GEGEN.taper / 2;
    // auf den letzten bzw. ersten h Metern halb in die Spurmitte des Nachbarn (an der Grenze genau die Mitte)
    const up = s > sec.s1 - h;
    const nb = up ? L[i + 1] : s < sec.s0 + h ? L[i - 1] : null;
    const y = nb && twoWay(nb) ? oncomingX(nb) : null;
    if (y === null || y === x) return x;
    const k = up ? (s - (sec.s1 - h)) / (2 * h) : (sec.s0 + h - s) / (2 * h);
    return x + (y - x) * Math.min(0.5, Math.max(0, k));
  }

  /** Bahn bei s: Spurmitte x (laneX, an einer Brunneninsel links um sie herum) und Neigung m (dx/ds, nur dort). */
  bahn(path, sec, s, out) {
    const x = this.laneX(path, sec, s);
    const q = squareOf(sec);
    if (q) return inselBahn(q, s, x, out);
    out.x = x;
    out.m = 0;
    return out;
  }

  /** So schnell fährt sich gemütlich, was vor ihm liegt: die Kurven der Straße und der Bogen um die Insel (Infinity: gerade). */
  bogenTempo(sec, s, sP) {
    const q = squareOf(sec);
    return Math.min(kurvenTempo(s - sP), q ? inselTempo(q, s, oncomingX(sec)) : Infinity);
  }

  spawn(path, s, sec) {
    const kind = twoWay(sec);
    const rnd = this.rnd;
    const k = pickW(GEGEN.kinds[kind], rnd);
    const v = this.acquire(k, s);
    const pace = rnd();
    // m: Neigung seiner Bahn (bahn), rad: gefahrene Meter für die Räder (wie s, im Bogen um eine Insel mehr)
    // f: sein Fahrer (fahrer.js: Abstand, Beschleunigung), acc: Beschleunigung im letzten Bild (der Hintermann liest sie)
    // warte: −1, solange er fährt; sonst wartet er wegen des Spielers (GEGEN.warten) und zählt die Sekunden, seit seine
    // Spur frei ist. unfall: Er wartet nach einem Rempler (Warnblinker).
    const car = {
      v, kind: k, s, sec, x: oncomingX(sec), m: 0, rad: s, len: v.length, w: v.width, pace, f: fahrerFuer(k, rnd),
      speed: streckenTempo(path, sec, s, pace), acc: 0, brakeT: 0, stop: 0, back: 0, hit: false, frame: sec.frame, age: 0, sPrev: s,
      warte: -1, unfall: false,
    };
    this.cars.push(car);
    this.stats.spawned++;
    return car;
  }

  /**
   * Ein Bild. trip: die Fahrt (Weg trip.cur, Abschnitt des Spielers), player: { s, x, speed, len, w }, shears: Map
   * Rahmen → { a, b } (trip.shears()), t: Zeit für die Lichter. Gibt die Ereignisse dieses Bilds zurück.
   */
  update(dt, trip, player, shears, t = 0) {
    planenZeichnen();
    this.events.length = 0;
    const path = trip.cur;
    const sP = player.s;
    // Hinter dem Laden sieht die Kamera fast 300 m weit. Die Schlange und das
    // Entfernen der Wagen müssen dieselbe Grenze benutzen, auch beim Ausparken.
    const hinten = sP - (this.platz ? XXL_BEHIND : GEGEN.behind);
    const vorher = this.pPrev ??= { s: sP, x: player.x, yaw: player.yaw || 0 };
    // Nachschub: der nächste weit voraus, wenn der vorige weit genug herangekommen ist
    const here = twoWay(trip.section);
    if (here && trip.section.kind !== 'term' && !this.folge && this.cars.length < GEGEN.max) {
      const far = this.cars.reduce((m, c) => Math.max(m, c.s), -Infinity);
      const [lo, hi] = GEGEN.spawn;
      const want = sP + lo + (hi - lo) * this.rnd();
      if (far === -Infinity || want - far > this.next) {
        const sec = this.allowed(path, want);
        if (sec && this.clearPath(path, sP + 5, want)) {
          const c = this.spawn(path, want, sec);
          c.speed = Math.min(c.speed, this.bogenTempo(sec, want, sP));
          const [g0, g1] = GEGEN.gap[twoWay(sec)];
          this.next = g0 + (g1 - g0) * this.rnd();
        }
      }
    }
    // fahren: dem Vordermann (zum Spieler hin) folgen, vor dem Spieler in der eigenen Spur bremsen
    const W = GEGEN.warten;
    const secP = this.allowed(path, sP); // (seine Gegenspur neben dem Spieler, null: Dort ist keine)
    const insel = secP?.kind === 'stadt' ? squareOf(secP) : null;
    this.cars.sort((a, b) => laengs(a) - laengs(b));
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i];
      c.age += dt;
      const sec = this.allowed(path, c.s - 1) || c.sec;
      let vmax = streckenTempo(path, sec, c.s, c.pace);
      if (!c.bogen && sec.kind === 'zub' && c.s - sec.s0 < 160) {
        c.bogen = abbiegen(path, sec, c, oncomingX(sec), hinten, player, GEGEN.kurve.lat);
      }
      const bogen = c.bogen;
      if (bogen) {
        // Bis zum Anfang des Bogens sanft auf Kurventempo. In der Simulation
        // rechts blinken, die Linksverkehrsländer spiegeln die gesamte Welt.
        const rest = Math.max(0, -bogen.weg - c.speed * dt);
        const limit = Math.sqrt(bogen.tempo ** 2 + 2 * GEGEN.ease * rest);
        if (rest < 35 || c.speed >= limit) bogen.blinkt = true;
        if (!c.unfall) c.v.setBlink?.(bogen.weg < 12 && bogen.blinkt ? 1 : 0);
        vmax = Math.min(vmax, limit);
      }
      // vor Kurven und Brunneninseln gemütlich: so schnell, wie der Bogen es hergibt
      const vk = this.bogenTempo(sec, c.s, sP);
      const ziel = Math.min(vmax, vk);
      // Abstandsregler (fahrer.js): frei auf dieses Tempo zu, hinter dem Vordermann – dem nächsten näher am Spieler –
      // mit seinem Abstand
      const lead = this.cars[i - 1];
      const folgt = lead && lead.s > hinten;
      let acc = folgt ? beschleunigung(c.f, c.speed, ziel, laengs(c) - laengs(lead) - (c.len + lead.len) / 2, lead.speed, lead.acc) : freieFahrt(c.f, c.speed, ziel);
      // (das Tempo der Kurve hält er ein, statt sich ihm nur zu nähern: So früh, wie kurvenTempo vorausschaut, genügt
      // dafür sanftes Bremsen)
      if (c.speed > vk && dt > 0) acc = Math.min(acc, Math.max(-GEGEN.kurve.hart, (vk - c.speed) / dt));
      let v = c.speed + Math.max(-GEGEN.brake, Math.min(c.f.a, acc)) * dt;
      // der Spieler in der Gegenspur voraus: anhalten, bis er weg ist
      // Wer direkt in der Mündung steht, sperrt auch den Bogen vor sich.
      // Den Einlenkpunkt freihalten, bis er Platz gemacht hat.
      const sperrt = bogen && sP + player.len / 2 >= bogen.grenze;
      const ds = c.s - (sperrt && bogen.weg <= 0 ? Math.max(sP, bogen.anfang) : sP);
      // (luft: so viel Platz ist quer zwischen seinem rechten Rand und dem linken des Spielers, solange beide nebeneinander
      // sind; negativ: Der Spieler ragt in seine Spur. Wer um eine Insel kommt, ist noch weit links von ihm: Es zählt,
      // wie weit rechts seine Bahn dort läuft)
      const halb = (c.len + player.len) / 2;
      let spur = c.x;
      if (bogen) {
        if (!sperrt) spur = -Infinity;
        else if (bogen.weg <= 0) spur = kurvenRand(bogen, c, player);
        else spur = Math.min(bogen.mitte + bogen.ausschlag, c.x + (Math.hypot(c.len, c.w) - c.w) / 2);
      } else if (secP) {
        // Steht der Spieler am Ortsschild, kann eine der beiden Stellen
        // bereits auf der anderen Seite der Grenze liegen.
        const a = sP - halb, b = sP + halb;
        const xA = this.bahn(path, this.abschnittBei(path, secP, a), a, _bahn).x;
        const xB = this.bahn(path, this.abschnittBei(path, secP, b), b, _bahn).x;
        spur = Math.max(xA, xB);
        if (insel) spur = Math.max(spur, ausschlag(insel, oncomingX(secP), sP, player.len, c));
      }
      const luft = player.x - player.w / 2 - (spur + c.w / 2);
      const inLane = luft < GEGEN.clear;
      if (inLane && ds > 0 && ds < GEGEN.look) {
        const room = ds - halb - 3;
        vmax = Math.min(vmax, Math.sqrt(2 * GEGEN.brake * Math.max(0, room)));
        // dicht vor ihm und schon langsam: Er hält an und wartet – sonst rollte er dem Spieler nach, sobald der
        // zurücksetzt, und stünde gleich wieder vor seiner Stoßstange
        if (c.warte < 0 && room + 3 < W.nah && c.speed < W.langsam) c.warte = 0;
      }
      if (c.stop > 0) {
        c.stop -= dt;
        vmax = 0;
      }
      if (c.warte >= 0) {
        // er wartet, bis seine Spur frei ist: der Spieler nicht mehr vor ihm oder mit Luft daneben – wie weit der auch
        // zurückgesetzt hat (weiter als GEGEN.look, und er führe sonst wieder los, ihm hinterher)
        c.warte = ds > 0 && luft < W.quer ? 0 : c.warte + dt;
        if (c.warte >= W.frei && c.stop <= 0) {
          c.warte = -1;
          if (c.unfall) c.v.setBlink?.(0);
          c.unfall = false;
        } else vmax = Math.min(vmax, Math.max(0, c.speed - W.dec * dt));
      }
      // was gerade geht, hält er genau ein (das Tempo im Ort, den Halt vor dem Spieler): mit GEGEN.brake
      v = Math.max(0, Math.min(v, Math.max(vmax, c.speed - GEGEN.brake * dt)));
      c.acc = dt > 0 ? (v - c.speed) / dt : 0;
      c.speed = v;
      c.sPrev = c.s;
      c.xPrev = c.x;
      c.mPrev = c.m;
      // (weg: gefahrene Meter; schräg über den Brunnenplatz kommt er längs der Straße um weniger voran. Nach einem
      // Frontal-Rempler federt er ein Stück zurück)
      const weg = (c.speed - c.back) * dt;
      c.rad -= weg;
      if (bogen) setzeAbbieger(bogen, bogen.weg + weg, c);
      else c.s -= weg / Math.hypot(1, c.m);
      if (c.back > 0) c.back = Math.max(0, c.back - GEGEN.crash.decel * dt);
      // das Netz unter dem Seil (wie Traffic.netz): nie in den Vordermann hinein
      if (lead) this.netz(c, lead);
      // Für das Tempo schaut er einen Meter voraus. Die Spurmitte und die
      // Darstellung richten sich nach seiner Stelle nach dem Schritt.
      c.sec = this.abschnittBei(path, sec, c.s);
      if (!bogen) {
        this.bahn(path, c.sec, c.s, _bahn);
        c.x = _bahn.x;
        c.m = _bahn.m;
      }
      c.v.setBrake?.(brakeLight(c, c.acc, dt));
      c.v.updateLights?.(t);
    }
    // hinter dem Wagen außer Sicht oder am Ende der Straße mit Gegenspur (vor einer Rampe): weg. Ebenso, wen die Kamera
    // einer Folge BrunnenTV nicht sieht (folge): Niemand fährt über den Brunnenplatz, während sie dort filmt
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      // Das ganze Heck muss schon im zuletzt gezeichneten Bild hinter
      // dem Bewuchs sein, nicht erst in dem Schritt, der es entfernt.
      const ab = c.bogen?.verdeckt;
      if (c.bogen) c.bogen.verdeckt = c.x + c.len / 2 <= c.bogen.ende;
      if (ab || c.s < hinten || (Math.abs(c.s - sP) > 6 && !this.allowed(path, c.s)) || this.folge?.(c)) {
        this.release(c);
        this.cars.splice(i, 1);
      }
    }
    this.stats.max = Math.max(this.stats.max, this.cars.length);
    // Rempler: nur wer in die Gegenspur gerät (wie im Verkehr der Autobahn: seitlich und der Länge nach überlappend)
    for (const c of this.cars) {
      const dx = c.x - player.x;
      const ds = c.s - sP;
      const before = c.sPrev - vorher.s;
      const kontakt = fahrzeugKontakt(player, c, dx, ds, before);
      if (kontakt) {
        // Im Bogen mit belegtem Straßenrand bleibt nur Platz zum Anhalten.
        const amRand = c.bogen?.weg < 0 && dx > 0 && player.x - kontakt.latOverlap < player.limits?.left;
        const naehert = ds > 0 && before > ds && !c.hit;
        // Auf gerader Gegenspur. Bei geradem Spieler entscheidet schon fahrzeugKontakt.
        if (naehert && kontakt.sideHit === undefined && !c.bogen && !c.m && !c.mPrev) {
          kontakt.sideHit = streiferBeimLenken(player, vorher, c, dx, ds, before, kontakt);
        }
        const headOn = naehert && kontakt.sideHit !== undefined
          ? !kontakt.sideHit
          : before > 0 && ((c.len + player.len) / 2 - before <= KONTAKT.laengs || (amRand && naehert));
        // (wer zurücksetzt, kommt ihm nicht entgegen: zählt das Tempo längs mit Richtung, Player.v – speed ist im Spiel
        // der Betrag. Audit 11, R36-V2, 20.12.2026: Bis dahin zählte der Rückwärtsgang als Annäherung, die Werkstatt
        // rechnete den Frontal-Rempler um bis zu 15 km/h zu teuer, und ab 75 km/h des anderen kostete er zwei Punkte)
        const closing = Math.max(0, player.v ?? player.speed) + c.speed;
        const proxy = { s: c.s, speed: -c.speed, len: c.len, w: c.w, x: c.x, behavior: 'normal', oncoming: true };
        // der Entgegenkommende steht danach still (stop) und wartet mit Warnblinker, bis der Spieler aus seiner Spur
        // ist (warte, GEGEN.warten)
        c.stop = Math.max(c.stop, headOn ? GEGEN.crash.stop : 1.5);
        c.warte = 0;
        if (!c.unfall) c.v.setBlink?.(2);
        c.unfall = true;
        if (headOn) {
          c.back = Math.min(GEGEN.crash.back, GEGEN.crash.k * closing);
          this.stats.headOn++;
        }
        c.speed = 0;
        if (!c.hit) this.stats.crashes++;
        c.hit = true;
        this.events.push({ type: 'crash', car: proxy, ds, dx, ...kontakt, headOn, closing });
      } else c.hit = false;
    }
    vorher.s = sP;
    vorher.x = player.x;
    vorher.yaw = player.yaw || 0;
    this.place(trip, sP, shears);
    return this.events;
  }

  /**
   * Das Netz unter dem Seil (wie Traffic.netz): Steckt c in seinem Vordermann lead (dem nächsten zum Spieler hin), steht
   * er danach einen halben Meter hinter ihm und fährt höchstens dessen Tempo. Der Abstandsregler bremst mit höchstens
   * GEGEN.brake; nach einem Frontal-Rempler steht der Vordermann aber in einem Bild und federt sogar zurück – der
   * Hintermann (1 bis 1,4 s Abstand) fuhr dann bis zu 4,2 m in ihn hinein und ganz durch ihn hindurch (Audit 10, V2).
   */
  netz(c, lead) {
    const minD = (c.len + lead.len) / 2 + 0.5;
    if (laengs(c) - laengs(lead) < minD) {
      // Die Räder rollen nur den verbleibenden Weg. In der Kurve zählt die Neigung aus demselben Schritt.
      const s = laengs(lead) + minD;
      if (c.bogen) {
        c.rad += s - laengs(c);
        setzeAbbieger(c.bogen, c.bogen.anfang - s, c);
      } else {
        c.rad += (s - c.s) * Math.hypot(1, c.m);
        c.s = s;
      }
      c.speed = Math.min(c.speed, lead.speed);
    }
  }

  /**
   * Die Entgegenkommenden, wie die Kamera des Abspanns sie braucht (camera/orbit.js): Ihr speed zählt längs unserer Straße,
   * also rückwärts, und querIn(tau) sagt, wo einer in tau Sekunden quer steht, am Brunnenplatz also links um die Insel.
   */
  fuerKamera(path) {
    return this.cars.map((c) => c.bogen ? abbiegerVorschau(c) : ({
      v: c.v, s: c.s, x: c.x, len: c.len, w: c.w, speed: -c.speed,
      querIn: (tau) => {
        const s = c.s - c.speed * tau;
        return this.bahn(path, this.allowed(path, s) || c.sec, s, _bahn).x;
      },
    }));
  }

  /** Form nach dem Abstand zum Auge und Räder nach der Stelle, wie der Verkehr der Autobahn (traffic.js formen). */
  formen(ex, ez, zoom) {
    for (const c of this.cars) c.v.formNach?.(augenAbstand(c.v, ex, ez), zoom, -c.rad);
  }

  /** Setzen wie der Verkehr: Rahmen des Abschnitts (im Bogen eines Knotens der der Autobahn), dazu dessen Scherung. */
  place(trip, sP, shears) {
    for (const c of this.cars) {
      const d = c.s - sP;
      const loc = trip.locate(c.sec, c.s, c.x);
      const sh = shears ? shears.get(loc.frame) : null;
      const vis = !!sh && trip.visible(c.sec);
      c.v.group.visible = vis;
      if (!vis) continue;
      c.v.group.position.set(loc.x + sh.a + sh.b * d, 0, -d);
      c.v.group.rotation.y = Math.PI - Math.atan(sh.b + (loc.slope || 0) + c.m);
      // er taucht weit voraus auf (GEGEN.spawn), bei klarem Wetter aber noch vor dem dichten Nebel: Er wächst aus der
      // Straße, statt aus dem Nichts zu erscheinen
      c.v.group.scale.setScalar(appearScale(c.age));
    }
  }
}
