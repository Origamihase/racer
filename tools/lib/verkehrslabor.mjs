// Verkehrslabor: der echte Verkehr der Autobahn (src/world/traffic.js) ohne Grafik, mit einem Spieler nach Drehbuch und
// einem Beobachter, der von außen mitzählt, was an den Fahrern auffällt: harte Bremsungen, Zurücksetzer (der Verkehr
// selbst versetzte einen Wagen, weil er sonst in einem anderen oder in Mini Adam gesteckt hätte – sein Netz unter dem
// Seil), Spurwechsel hin und gleich zurück, Überholen rechts, Schleichen auf der Überholspur, Hängen hinter einem
// Langsameren neben freier Spur, knappes Einscheren vor Mini Adam, Hineinziehen in ihn, Rempler nach Ursache, Wagen,
// die ineinander stecken (unsere Richtung und die Gegenfahrbahn), Wagen, die zur Seite kommen, ohne zu rollen, oder sich
// im Stand drehen, der kürzeste Weg, auf dem einer die Spur wechselt, und wer im Stau warnblinkt. Der Beobachter liest
// nur, was jeder Stand des Verkehrs je Fahrzeug führt (s, x, speed, lane, change, truck, v0, behavior, careless, len,
// w, die Lichter am Fahrzeug und wie es gezeichnet würde: v.group.rotation): Derselbe Lauf misst die KI von gestern und
// die von heute.
//
// Was die Zähler sagen und was nicht (Zweiter Blick, 17.12.2026):
// - Bremsungen zählen nur, wenn der Wagen selbst gebremst hat. Wird er versetzt (Zurücksetzer), springt auch sein
//   Tempo; bis dahin zählte jeder solche Sprung als Notbremsung – ein Unachtsamer, der seitlich in Mini Adam zog,
//   brachte es so auf ein Dutzend.
// - „ineinander“ und „Geister“ zählen, was nach dem Netz des Verkehrs noch ineinander steckt: Das sieht die Rampe am
//   Ende der Autobahn und einen Verkehr ohne Netz (die Gegenfahrbahn von gestern). Ob die Fahrer von selbst Abstand
//   halten, sagen die Zurücksetzer – auf beiden Fahrbahnen (ruecksetzer, ruecksetzerGegen).
//
// Dazu die Bühne (buehne, am Ende der Datei): eine leere Autobahn, auf die ein Prüfstand genau die Wagen stellt, um die
// es geht – für gebaute Lagen statt gesuchter Keime.
//
// Gebraucht von tools/verkehr-mess.mjs (Tabellen) und tools/verkehrski-test.mjs (Grenzen und gebaute Lagen).
import { existsSync } from 'node:fs';
import { Traffic, KMH, elephantPair } from '../../src/world/traffic.js';
import { CAR_TYPES, SCHWER_W, setVehicleLights } from '../../src/models/vehicles.js';
import { ROAD } from '../../src/textures.js';
import { J } from '../../src/game/trip.js';
import { closeLine } from '../../src/world/xxl/junction.js';
import { zufallKeim, zufall, mitZufall } from '../../src/zufall.js';
import { TESLA } from '../../src/models/tesla.js';
import { BAUSTELLE } from '../../src/game/baustelle.js';

// Für Vergleiche mit dem Verkehr vor der Überarbeitung, als es fahrer.js noch nicht gab.
const modell = new URL('../../src/world/fahrer.js', import.meta.url);
const { FAHRER } = existsSync(modell) ? await import(modell) : {};

export { KMH, ROAD };
export const LANE = (i) => ROAD.laneCenter(i);

/** Ein stummes Leinwand-Double: Der Verkehr stellt beim Wetterwechsel Materialien um, die Texturen zeichnen. */
export function attrappen() {
  if (typeof document !== 'undefined') return;
  const ctx = new Proxy(function () {}, {
    get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : ctx),
    apply: () => ctx,
    set: () => true,
  });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => ctx }) };
}
attrappen();
// Die gemeinsamen Materialien der Fahrzeuge entstehen beim ersten Aufruf und würfeln dabei (im Spiel beim Laden,
// prewarmVehicles): hier vorab, sonst zöge der erste Lauf eines Prozesses sie aus der Folge des Verkehrs und führe
// anders als jeder weitere mit demselben Keim.
mitZufall(zufall('fahrzeugbau'), () => setVehicleLights(0, false));

const TRUCK_L = 16.5;
/** Maße eines Fahrzeugs wie in models/vehicles.js (Vehicle), ohne es zu bauen. */
export function masse(kind) {
  if (kind === 'lkw') return { length: TRUCK_L, width: 2.55, height: 4 };
  if (kind === 'schwer') return { length: TRUCK_L, width: SCHWER_W, height: 4 };
  const T = CAR_TYPES[kind === 'polizei' ? 'kombi' : kind === 'begleit' ? 'transporter' : kind];
  return { length: T.L, width: T.half * 2 + 0.12, height: T.H };
}

/** Fahrzeug-Attrappe: Maße und die Lichter, die der Verkehr schaltet (zum Mitlesen). */
function attrappe(kind) {
  return {
    kind,
    ...masse(kind),
    group: { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { y: 0 }, scale: { x: 1, setScalar(k) { this.x = k; } }, visible: true },
    brake: false,
    blinkDir: 0,
    setBrake(b) { this.brake = b; },
    setBlink(d) { this.blinkDir = d; },
    updateLights() {},
    setPoliceText() {},
    formNach() {},
  };
}

/** Der Verkehr mit Attrappen statt three.js-Fahrzeugen. */
export class LaborVerkehr extends Traffic {
  acquire(kind) {
    const v = attrappe(kind);
    v.inUse = true;
    return v;
  }

  releaseVehicle(v) {
    v.inUse = false;
  }
}

/** Ende einer Autobahn bei fs, wie world.js es dem Verkehr gibt (erzwungene Ausfahrt, Verengung nach rechts). */
export const autobahnEnde = (fs) => ({ fs, s1: fs + J.endCap, openLeft: (sv) => closeLine(fs, sv) });

// --- der Spieler nach Drehbuch ---------------------------------------------------------------------------------------
const P_LEN = TESLA.length;
const P_W = TESLA.width;

/**
 * Ein Fahrer nach Drehbuch (kein Mensch: ohne Reaktionszeit und Streuung, dafür in jedem Lauf gleich).
 *   kmh       Wunschtempo
 *   lane      Spur am Anfang (0 links … 3 rechts)
 *   wechselt  false: bleibt stur auf seiner Spur und hält nur Abstand (Tempomat mit Abstandsregler)
 *             true: weicht aus, wo es sich lohnt und passt (ein Fahrer, der Kilometer machen will)
 *   spuren    die Spuren, die er benutzt (die linke ist meist gesperrt: [1, 2, 3])
 *   abstand   false: hält keinen Abstand (stur, auch wenn es rumst – zum Prüfen, wer wem ausweicht)
 *   plan(t, p) optional: ändert Wunschtempo oder Spur nach der Zeit (z. B. anhalten)
 */
export class Fahrer {
  constructor({ kmh = 130, lane = 2, wechselt = false, spuren = [1, 2, 3], abstand = true, plan = null, s = 0 } = {}) {
    this.s = s;
    this.x = LANE(lane);
    this.speed = kmh * KMH;
    this.v = this.speed;
    this.len = P_LEN;
    this.w = P_W;
    this.wunsch = kmh * KMH;
    this.ziel = lane;
    this.wechselt = wechselt;
    this.spuren = spuren;
    this.abstand = abstand;
    this.plan = plan;
    this.denkT = 0;
    this.cooldown = 0;
    this.gebremst = 0; // Sekunden unter 80 % des Wunschtempos
    this.zeit = 0;
  }

  get lane() {
    return Math.round((this.x - LANE(0)) / ROAD.laneWidth);
  }

  /** Was auf Spur L vor und hinter ihm fährt (Lücken Stoßstange zu Stoßstange). */
  lage(cars, L) {
    const c0 = LANE(L);
    let ahead = Infinity;
    let aheadV = Infinity;
    let behind = Infinity;
    let behindV = 0;
    let side = false;
    for (const c of cars) {
      const zu = c.change ? LANE(c.change.to) : c.x;
      if (Math.abs(c.x - c0) > 1.9 + c.w / 2 - 0.35 && Math.abs(zu - c0) > 1.9 + c.w / 2 - 0.35) continue;
      const ds = c.s - this.s;
      const need = (c.len + this.len) / 2;
      if (ds > need) {
        if (ds - need < ahead) {
          ahead = ds - need;
          aheadV = c.speed;
        }
      } else if (ds < -need) {
        if (-ds - need < behind) {
          behind = -ds - need;
          behindV = c.speed;
        }
      } else side = true;
    }
    return { ahead, aheadV, behind, behindV, side };
  }

  schritt(dt, t, cars) {
    this.zeit += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.plan) this.plan(t, this);
    // Spurwahl: viermal je Sekunde hinschauen
    this.denkT -= dt;
    if (this.wechselt && this.denkT <= 0 && Math.abs(this.x - LANE(this.ziel)) < 0.3) {
      this.denkT = 0.25;
      const cur = this.ziel;
      const here = this.lage(cars, cur);
      const zeitBis = (e) => (this.speed > e.aheadV + 0.5 ? e.ahead / (this.speed - e.aheadV) : Infinity);
      const eng = zeitBis(here) < 4 || here.ahead < this.speed * 0.9;
      if (eng) {
        let best = null;
        for (const L of [cur - 1, cur + 1]) {
          if (!this.spuren.includes(L)) continue;
          const e = this.lage(cars, L);
          const frei = !e.side && e.ahead > 10 && e.behind > 5 + Math.max(0, e.behindV - this.speed) * 1.5 && zeitBis(e) > 1.5;
          if (!frei) continue;
          const wert = Math.min(zeitBis(e), 30) + Math.min(e.ahead, 300) / 100;
          const jetzt = Math.min(zeitBis(here), 30) + Math.min(here.ahead, 300) / 100;
          if (wert > jetzt + 1 && (!best || wert > best.wert)) best = { L, wert };
        }
        if (best) this.ziel = best.L;
      }
    }
    // quer: mit 3,2 m/s zur Zielspur (ein Spurwechsel dauert gut eine Sekunde)
    const dx = LANE(this.ziel) - this.x;
    this.x += Math.sign(dx) * Math.min(Math.abs(dx), 3.2 * dt);
    // längs: Wunschtempo, hinter einem Langsameren Abstand (0,8 s) – stark wie der Tesla (5 m/s² vor, 9,5 zurück)
    let acc = 4.5 * (1 - Math.pow(this.speed / Math.max(1, this.wunsch), 4));
    if (this.wunsch < 0.5) acc = -Math.min(6, this.speed / Math.max(dt, 0.4));
    if (this.abstand) {
      let gap = Infinity;
      let lv = 0;
      for (const c of cars) {
        if (Math.abs(c.x - this.x) > (c.w + this.w) / 2 + 0.25) continue;
        const g = c.s - this.s - (c.len + this.len) / 2;
        if (g > -1 && g < gap) {
          gap = g;
          lv = c.speed;
        }
      }
      if (gap < Infinity) {
        const dv = this.speed - lv;
        const sStar = 2.5 + Math.max(0, this.speed * 0.8 + (this.speed * dv) / (2 * Math.sqrt(4.5 * 5)));
        acc -= 4.5 * Math.pow(sStar / Math.max(0.3, gap), 2);
      }
    }
    acc = Math.max(-9.5, Math.min(4.5, acc));
    this.speed = Math.max(0, this.speed + acc * dt);
    this.v = this.speed;
    this.s += this.speed * dt;
    if (this.speed < 0.8 * this.wunsch) this.gebremst += dt;
  }

  /** Rempler wie Player.collide, vereinfacht. Gibt true zurück, wenn er zählt (Schonfrist 1,6 s). */
  rempler(e) {
    const c = e.car;
    const counts = this.cooldown <= 0;
    const sideHit = e.lonOverlap > e.latOverlap * 1.6;
    if (!sideHit && e.ds > 0) {
      this.s = c.s - (c.len + this.len) / 2 - 0.35;
      this.speed = counts ? Math.max(0, Math.min(this.speed, c.speed) - 4) : Math.min(this.speed, c.speed);
      e.zone = 'front';
    } else if (!sideHit) {
      c.s = this.s - (c.len + this.len) / 2 - 0.4;
      c.speed = Math.min(c.speed, this.speed);
      e.zone = 'rear';
    } else {
      const dir = e.dx > 0 ? -1 : 1;
      this.x += dir * (e.latOverlap + 0.12);
      if (counts) this.speed *= 0.93;
      e.zone = dir < 0 ? 'right' : 'left';
    }
    if (counts) this.cooldown = 1.6;
    return counts;
  }
}

// --- der Beobachter --------------------------------------------------------------------------------------------------
const neu = () => ({
  zeit: 0, autoZeit: 0, autoKm: 0, autos: 0, anzahl: 0,
  bremsHart: 0, bremsNot: 0, ruecksetzer: 0, ruecksetzerSpieler: 0,
  gegenKm: 0, bremsHartGegen: 0, bremsNotGegen: 0, ruecksetzerGegen: 0,
  wechsel: 0, wechselLkw: 0, wechselAchtsam: 0, abbruch: 0, pingpong: 0, pingpongAchtsam: 0, ueberholt: 0, blinkKurz: 0, blinkSumme: 0, blinkN: 0,
  rechtsUeberholt: 0, rechtsAmSpieler: 0,
  hogZeit: 0, linksZeit: 0, haengtZeit: 0, dichtZeit: 0, stehZeit: 0, stehMax: 0,
  einscherer: 0, einschererKnapp: 0, einschererKnappSchlampig: 0, seitenzug: 0, seitenzugSchlampig: 0,
  rempler: 0, remplerArt: {}, haarscharf: 0,
  wandZeit: 0, spurZeit: [0, 0, 0, 0, 0], spurTempo: [0, 0, 0, 0, 0],
  geister: 0, geisterZeit: 0, gegenZeit: 0, ineinander: 0, ineinanderZeit: 0,
  elefantZeit: 0, lkwLinks: 0,
  gleitet: 0, drehtImStand: 0, gierFehler: 0, rutscht: 0, wechselGanz: 0, wechselWegMin: Infinity,
  stauEnde: 0, stauDunkel: 0, stauMitte: 0, stauMitteWarnt: 0, stauMitteAn: 0,
  spielerKm: 0, spielerGebremst: 0,
});

// harte Bremsungen und Notbremsungen zählen ab diesem Tempo (m/s)
const BREMS_AB = 5;
// ab so vielen Metern neben der Bahn, die sein Tempo ergibt, wurde ein Wagen in diesem Bild versetzt (in einem Bild
// fährt er bei 250 km/h 1,2 m; der Verkehr versetzt um mindestens 0,4 m)
const SPRUNG = 0.25;
// ab so vielen Metern je Bild rollt ein Wagen (1 km/h): Darunter sagt sein Weg in einem Bild nichts über die Richtung
const ROLLT = 0.005;
// ab so vielen Grad zwischen Nase und Weg rutscht ein Wagen (darunter liegt, was die Rechnung in Bildern ausmacht: in
// den gebauten Lagen des Prüfstands höchstens 0,1°)
const SCHIEF = 3;

// Stau: In einer Schlange sind zwischen zweien höchstens nah Meter frei, und beim Nachrücken fährt keiner schneller als
// rueckt (m/s; 60 km/h). Langsamer als v (m/s) kriecht einer. Und so lange (s) darf einer noch warnblinken, nachdem der
// Nächste hinter ihm angekommen ist
const STAU = { nah: 60, v: 3, rueckt: 60 / 3.6, noch: 3.5 };
/** Zieht der Wagen gerade hinaus (und nicht wieder zurück)? */
const zieht = (o) => !!o.change && !o.change.rueck;

/** Liegt das Fahrzeug (bei x, Breite w) auf Spur L? Wie laneOverlap im Verkehr. */
const aufSpur = (x, w, L) => Math.min(x + w / 2, LANE(L) + 1.875) - Math.max(x - w / 2, LANE(L) - 1.875) > 0.35;

// Die Überdeckung auf beiden Quer- und beiden Längsachsen prüfen. Die Toleranzen
// bleiben wie bei parallelen Wagen. Auf der Gegenfahrbahn wächst s entgegen der Fahrt.
function stecktIn(a, b, dir = 1) {
  const s = dir * (a.s - b.s);
  const x = a.x - b.x;
  const laenge = (a.len + b.len) / 2;
  const wa = a.w ?? a.v.width;
  const wb = b.w ?? b.v.width;
  const breite = (wa + wb) / 2;
  if (!a.gier && !b.gier) return Math.abs(x) < breite - 0.2 && Math.abs(s) < laenge - 0.3;
  if (Math.abs(s) > laenge + breite || Math.abs(x) > laenge + breite) return false;
  const alpha = a.gier || 0;
  const beta = b.gier || 0;
  const sin = Math.abs(Math.sin(alpha - beta)), cos = Math.abs(Math.cos(alpha - beta));
  const deckt = (winkel, u, v, w, andere) => {
    const c = Math.cos(winkel), d = Math.sin(winkel);
    return Math.abs(x * c - s * d) < (w + andere * cos + v.len * sin) / 2 - 0.2 &&
      Math.abs(s * c + x * d) < (u.len + v.len * cos + andere * sin) / 2 - 0.3;
  };
  return deckt(alpha, a, b, wa, wb) && deckt(beta, b, a, wb, wa);
}

export class Beobachter {
  constructor() {
    this.m = neu();
    this.st = new Map();
    this.stG = new Map();
    this.paare = new Map();
    this.gPaare = new Set();
    this.uPaare = new Set();
    this.remplerT = new Map();
    this.adam = { folgt: 0, geloest: 0, warnte: true };
    this.nummern = new WeakMap();
    this.zaehler = 0;
  }

  /** Laufende Nummer eines Fahrzeugs der Gegenfahrbahn (sie tragen keine eigene). */
  nr(o) {
    let n = this.nummern.get(o);
    if (!n) this.nummern.set(o, (n = ++this.zaehler));
    return n;
  }

  /** Ist Spur L zwischen s + a und s + b frei (von Autos und vom Spieler)? */
  frei(cars, P, me, L, a, b) {
    for (const o of cars) {
      if (o === me) continue;
      const ds = o.s - me.s;
      if (ds > a && ds < b && (aufSpur(o.x, o.w, L) || (o.change && o.change.to === L))) return false;
    }
    if (P) {
      const ds = P.s - me.s;
      if (ds > a && ds < b && aufSpur(P.x, P.w, L)) return false;
    }
    return true;
  }

  /**
   * Die Schlange vor (seite 1) oder hinter c (−1), vom Nächsten an: auf einer Spur. Jeder Wagen ist
   * höchstens STAU.nah Meter vom vorigen (von Stoßstange zu Stoßstange) und langsamer als STAU.rueckt. Mini Adam zählt
   * mit, hinter c aber keiner, der gerade hinauszieht.
   */
  schlange(cars, P, c, seite, spur) {
    const reihe = (P ? [P, ...cars] : cars).filter((o) => o !== c && seite * (o.s - c.s) > 0 && aufSpur(o.x, o.w, spur) && (seite > 0 || !o.change || (o.change.rueck && o.lane === spur)));
    reihe.sort((a, b) => seite * (a.s - b.s));
    let am = c;
    const bis = reihe.findIndex((o) => {
      const luft = Math.abs(o.s - am.s) - (o.len + am.len) / 2;
      am = o;
      return luft >= STAU.nah || o.speed >= STAU.rueckt;
    });
    return bis < 0 ? reihe : reihe.slice(0, bis);
  }

  /**
   * Der Stau (der Eigentümer, 23.12.2026: „Wenn es auf der Autobahn wegen eines Staus zum absoluten Stillstand kommt,
   * sollte der letzte Wagen die Warnblinkanlage einschalten“).
   * stauEnde: so lange steht c hinter einem, der auch steht, und in der Schlange hinter ihm steht keiner – er ist der
   * Letzte. stauDunkel: so lange warnblinkt dabei weder er noch einer, der hinter ihm heranrollt (wer gerade
   * hinauszieht, zeigt die Richtung und zählt nicht). Mini Adam zählt wie alle, seinen Warnblinker nennt der Verkehr
   * (tr.P.blink, danach schaltet main.js die Leuchten des Tesla).
   * stauMitte: so lange hat c schon länger als STAU.noch einen hinter sich, der steht oder warnend herankriecht, und
   * stauMitteWarnt: so lange warnblinkt er trotzdem. stauMitteAn: so oft schaltet einer den Warnblinker ein, dem in der
   * Schlange schon länger als eine Sekunde einer folgt. (Wer hinausmuss und nicht zurücksetzen kann, zeigt das mit
   * demselben Licht und zählt nicht.)
   */
  stau(tr, P, c, q, dt) {
    const m = this.m;
    const { cars } = tr;
    // Beim Vergleich mit der alten KI gibt es noch keinen Warnblinker am Spieler.
    const warnt = (o) => (o === P ? tr.P?.blink : o.v.blinkDir) === 2;
    const spur = c === P ? Math.round((P.x - LANE(0)) / ROAD.laneWidth) : c.lane;
    const steht = c.speed < 0.3;
    let folgt = false;
    let geloest = false;
    let letzter = false;
    let dunkel = false;
    let frei = false;
    if (c.speed < STAU.rueckt) {
      // Eine Schlange auf der Nachbarspur kann noch eine Warnung brauchen, obwohl hinter dem Tesla schon einer steht.
      const spuren = c === P ? [spur, spur - 1, spur + 1].filter((L) => aufSpur(P.x, P.w, L)) : [spur];
      for (const L of spuren) {
        const h = this.schlange(cars, P, c, -1, L);
        const halt = h.some((o) => o.speed < 0.3);
        const abgabe = halt || h.some((o) => o.speed < STAU.v && warnt(o));
        folgt ||= h.length > 0;
        geloest ||= abgabe;
        if (halt) continue;
        const zeigen = h.length && h.every((o) => o !== P && o.pflicht !== null && Math.abs(o.v.blinkDir) === 1);
        if (!steht && c !== P && !zeigen) continue;
        const v = this.schlange(cars, P, c, 1, L);
        // Einmal am Ende, darf der Tesla beim Kriechen weiter warnen, bis einer die Warnung übernimmt.
        if (c === P && (q.warntAmEnde ? !abgabe : !h.length) && v.some((o) => o.speed < (q.warntAmEnde ? STAU.v : 0.3))) frei = true;
        if ((steht || zeigen) && v.some((o) => o.speed < 0.3)) {
          if (zeigen) frei = true;
          if (!steht) continue;
          letzter = true;
          if (!h.some(warnt)) dunkel = true;
        }
      }
    }
    q.warntAmEnde = frei;
    q.folgt = !frei && folgt ? q.folgt + dt : 0;
    q.geloest = !frei && geloest ? q.geloest + dt : 0;
    const an = warnt(c);
    const neu = an && !q.warnte;
    q.warnte = an;
    if (c.behavior === 'begleit' || c.rueckWunsch > 0 || zieht(c)) return;
    if (neu && q.folgt > 1) m.stauMitteAn++;
    if (q.geloest > STAU.noch) {
      m.stauMitte += dt;
      if (an) m.stauMitteWarnt += dt;
    }
    if (letzter) m.stauEnde += dt;
    if (!an && dunkel) m.stauDunkel += dt;
  }

  bild(tr, P, dt, t, events, opt = {}) {
    const m = this.m;
    const cars = tr.cars;
    m.zeit += dt;
    m.anzahl += cars.length * dt;
    const pLane = Math.round((P.x - LANE(0)) / ROAD.laneWidth);
    const seen = new Set();
    // Ohne Spieler bleibt P die Kamera für die Umgebung. Als Verkehrsteilnehmer zählt er nur auf derselben Straße.
    const dabei = !tr.passive || tr.rampe;
    if (dabei) this.stau(tr, P, P, this.adam, dt);
    for (const c of cars) {
      seen.add(c);
      const mitSpieler = dabei || c.weg;
      let q = this.st.get(c);
      if (!q) {
        q = { s: c.s, v: c.speed, hart: false, not: false, ch: null, last: null, hogT: 0, haengtT: 0, stehT: 0, folgt: 0, geloest: 0, warnte: true, blinkDir: c.v.blinkDir, blinkSeit: Math.abs(c.v.blinkDir) === 1 ? t : null, lane: c.lane, x: c.x, bildX: c.v.group.position.x, weg: 0, gier: c.v.group.rotation.y, rutscht: 0 };
        this.st.set(c, q);
        m.autos++;
        continue;
      }
      m.autoZeit += dt;
      m.autoKm += (c.speed * dt) / 1000;
      const L = Math.min(4, Math.max(0, c.lane));
      m.spurZeit[L] += dt;
      m.spurTempo[L] += c.speed * dt;
      // Beschleunigung und Sprünge der Lage. Ein Sprung heißt: Der Verkehr hat den Wagen versetzt (sein Netz zwischen
      // zwei Wagen, der Auffahrschutz hinter Mini Adam, ein Rempler) – dann springt auch das Tempo, und das ist keine
      // Bremsung des Fahrers
      const acc = (c.speed - q.v) / dt;
      const sprung = c.s - q.s - ((c.speed + q.v) / 2) * dt;
      const versetzt = Math.abs(sprung) > SPRUNG;
      if (versetzt) {
        m.ruecksetzer++;
        const ds = P.s - c.s;
        if (mitSpieler && ds > 0 && ds < 12 && Math.abs(c.x - P.x) < 2) m.ruecksetzerSpieler++;
      }
      // (gezählt ab 18 km/h: Wer im Schritttempo anhält, bremst kurz kräftig, aber nicht hart)
      if (acc < -4.5 && q.v > BREMS_AB && !versetzt) {
        if (!q.hart) m.bremsHart++;
        q.hart = true;
      } else if (acc > -1.5) q.hart = false;
      if (acc < -8 && q.v > BREMS_AB && !versetzt) {
        if (!q.not) m.bremsNot++;
        q.not = true;
      } else if (acc > -4) q.not = false;
      if (c.speed < 2) m.stehZeit += dt;
      // wie lange einer am Stück steht (ein Verkehr, der sich festfährt, fällt daran auf)
      q.stehT = c.speed < 0.3 ? q.stehT + dt : 0;
      if (q.stehT > m.stehMax) m.stehMax = q.stehT;
      this.stau(tr, mitSpieler ? P : null, c, q, dt);
      // Zur Seite nur, so weit er rollt (der Eigentümer, 17.12.2026: „Hier ist gerade ein LKW vom Stand aus nach rechts
      // geslided“): die Meter, die ein Wagen in diesem Bild weiter zur Seite kam, als er vor- oder zurückrollte –
      // steiler als 45° fährt keiner, und wer steht, kommt gar nicht zur Seite. Und die Grad, um die er sich drehte,
      // ohne zu rollen (gezeichnet: v.group.rotation). Gerollt zählt, was er in diesem Bild oder dem davor rollte: Der
      // Verkehr rechnet die Querfahrt eines Bilds aus dem Tempo an dessen Anfang – beim Anhalten kommt der letzte
      // Zehntelmillimeter zur Seite ein Bild nach dem letzten voran.
      // Die gezeichnete Richtung mit dem gezeichneten Weg vergleichen (auch durch die
      // Verschwenkung der Baustelle). Für den Spurwechsel zählt nur der Weg relativ zur Spur.
      const quer = c.v.group.position.x - q.bildX;
      const weg = c.s - q.s;
      const rollt = Math.max(Math.abs(weg), Math.abs(q.weg));
      if (Math.abs(quer) > rollt) m.gleitet += Math.abs(quer) - rollt;
      if (rollt === 0) m.drehtImStand += (Math.abs(c.v.group.rotation.y - q.gier) * 180) / Math.PI;
      // Und er zeigt, wohin er rollt: der größte Winkel (Grad) zwischen seiner gezeichneten Richtung und dem Weg, den
      // er in diesem Bild nahm – solange er rollt und nicht versetzt wurde; verglichen mit dem Weg dieses Bilds und
      // dem des Bilds davor (siehe oben), was näher liegt. Und wie weit er dabei rutscht: die Meter quer zu seiner
      // Nase, am Stück, solange sie mehr als SCHIEF Grad neben seinem Weg liegt (der längste solche Rutsch zählt).
      if (Math.abs(weg) > ROLLT && Math.abs(q.weg) > ROLLT && !versetzt) {
        const nase = -c.v.group.rotation.y;
        const fehler = (Math.min(Math.abs(Math.atan(quer / weg) - nase), Math.abs(Math.atan(quer / q.weg) - nase)) * 180) / Math.PI;
        if (fehler > m.gierFehler) m.gierFehler = fehler;
        if (fehler > SCHIEF) {
          const cs = Math.cos(nase);
          const sn = Math.sin(nase);
          q.rutscht += Math.min(Math.abs(quer * cs - weg * sn), Math.abs(quer * cs - q.weg * sn));
          if (q.rutscht > m.rutscht) m.rutscht = q.rutscht;
        } else q.rutscht = 0;
      } else if (rollt === 0) q.rutscht = 0;
      // Nur eine durchgehende Anzeige derselben Richtung zählt für die Vorlaufzeit.
      if (q.blinkDir !== c.v.blinkDir) {
        q.blinkDir = c.v.blinkDir;
        q.blinkSeit = Math.abs(q.blinkDir) === 1 ? t : null;
      }
      // Spurwechsel: Beginn (Entscheidung), Beginn der Querfahrt, Ende
      const ch = c.change;
      if (ch && !q.ch) {
        // (wen er auf seiner Spur gerade vor sich hat, auch wer eben dorthin zieht: Liegt der beim Zurückwechseln
        // hinter ihm, hat er überholt)
        let vor = null;
        for (const o of cars) {
          const ds = o.s - c.s;
          if (o !== c && ds > 0 && ds < 150 && (aufSpur(o.x, o.w, ch.from) || (o.change && o.change.to === ch.from)) && (!vor || o.s < vor.s)) vor = o;
        }
        const dsP = P.s - c.s;
        if (mitSpieler && dsP > 0 && dsP < 150 && aufSpur(P.x, P.w, ch.from) && (!vor || P.s < vor.s)) vor = P;
        q.ch = { from: ch.from, to: ch.to, t, quer: false, x0: c.x, vor, weg: 0 };
        m.wechsel++;
        if (c.truck) m.wechselLkw++;
        if (!c.careless) m.wechselAchtsam++;
        // hin und gleich zurück (binnen 8 s) – außer er hat dazwischen den überholt, hinter dem er fuhr: Das ist ein
        // Überholvorgang, wie ihn das Rechtsfahrgebot verlangt. Die Achtsamen zählen auch für sich: Ein Unachtsamer
        // wechselt in Mini Adams Nähe nach Laune (UNACHTSAM in traffic.js), die Richtung würfelt er, und so führt
        // seine nächste Laune oft gleich zurück – das ist seine Rolle, kein Pendeln aus der Spurwahl
        if (q.last && q.last.from === ch.to && q.last.to === ch.from && t - q.last.t < 8) {
          if (q.last.vor && q.last.vor.s < c.s) m.ueberholt++;
          else {
            m.pingpong++;
            if (!c.careless) m.pingpongAchtsam++;
          }
        }
      }
      if (ch && q.ch && !q.ch.quer && Math.abs(c.x - q.ch.x0) > 0.05) {
        q.ch.quer = true;
        // wie lange vorher der Blinker schon an war
        // Auf Nanosekunden runden. 42 Bilder bei 60 Hz sind genau 0,7 s, auch spät im Lauf.
        const vor = q.blinkSeit !== null && q.blinkDir === Math.sign(ch.to - ch.from) ? Math.round((t - q.blinkSeit) * 1e9) / 1e9 : 0;
        m.blinkSumme += vor;
        m.blinkN++;
        if (vor < 0.7) m.blinkKurz++;
        // zieht er in Mini Adams Spur?
        if (mitSpieler && aufSpur(P.x, P.w, ch.to)) {
          const half = (c.len + P.len) / 2;
          const ds = c.s - P.s;
          if (Math.abs(ds) < half + 1.5) {
            m.seitenzug++;
            if (c.careless) m.seitenzugSchlampig++;
          }
          else if (ds > 0 && ds - half < 80) {
            m.einscherer++;
            const gap = ds - half;
            const dv = P.speed - c.speed;
            if ((dv > 0.5 && gap / dv < 1.5) || gap < P.speed * 0.3) {
              m.einschererKnapp++;
              if (c.careless) m.einschererKnappSchlampig++;
            }
          }
        }
      }
      // (der Weg, den er rollt, während er zur Seite kommt)
      if (q.ch && c.x !== q.x) q.ch.weg += Math.abs(weg);
      if (!ch && q.ch) {
        if (c.lane === q.ch.from && Math.abs(c.x - LANE(q.ch.from)) < 0.4) m.abbruch++;
        // ein ganzer Wechsel, von der Mitte einer Spur eine Spurbreite weit: auf wie vielen eigenen Längen?
        else if (Math.abs(q.ch.x0 - LANE(q.ch.from)) < 0.05 && Math.abs(Math.abs(c.x - q.ch.x0) - ROAD.laneWidth) < 0.05) {
          m.wechselGanz++;
          m.wechselWegMin = Math.min(m.wechselWegMin, q.ch.weg / c.len);
        }
        q.last = { from: q.ch.from, to: c.lane, t, vor: q.ch.vor };
        q.ch = null;
      }
      // Schleichen links: rechts daneben ist lange frei (40 m zurück, 220 m voraus), und er wechselt nicht
      const rechts = c.truck ? 3 : 3;
      if (c.lane < rechts && c.lane <= 3 && !ch && !['elefant', 'polizei', 'draengler'].includes(c.behavior) && !(tr.end && c.s > tr.end.fs - 700)) {
        m.linksZeit += dt;
        if (this.frei(cars, mitSpieler ? P : null, c, c.lane + 1, -40, 220) && !tr.workClosed?.(c.lane + 1, c.s, 300)) {
          q.hogT += dt;
          if (q.hogT > 6) m.hogZeit += dt;
        } else q.hogT = 0;
      } else q.hogT = 0;
      // Hängen: deutlich unter Wunschtempo hinter einem Langsameren, obwohl links frei ist
      const minLane = c.truck ? 2 : 0;
      let haengt = false;
      if (!ch && c.lane > minLane && c.lane <= 3 && c.speed < c.v0 - 5 && !['elefant', 'kolonne', 'schwer', 'begleit'].includes(c.behavior)) {
        let lead = null;
        for (const o of cars) {
          const ds = o.s - c.s;
          if (o !== c && ds > 0 && ds < 80 && aufSpur(o.x, o.w, c.lane) && (!lead || o.s < lead.s)) lead = o;
        }
        const dsP = P.s - c.s;
        if (mitSpieler && dsP > 0 && dsP < 80 && aufSpur(P.x, P.w, c.lane) && (!lead || P.s < lead.s)) lead = P;
        if (lead && lead.speed < c.v0 - 5 && this.frei(cars, mitSpieler ? P : null, c, c.lane - 1, -70, 110) && !tr.workClosed?.(c.lane - 1, c.s, 400) && !(tr.end && c.s > tr.end.fs - 700)) haengt = true;
      }
      if (haengt) {
        q.haengtT += dt;
        if (q.haengtT > 5) m.haengtZeit += dt;
      } else q.haengtT = 0;
      // dicht auf (unter 0,4 s) bei über 70 km/h
      if (c.speed > 20 && !['draengler', 'polizei'].includes(c.behavior)) {
        let gap = Infinity;
        for (const o of cars) {
          const ds = o.s - c.s;
          if (o !== c && ds > 0 && aufSpur(o.x, o.w, c.lane)) gap = Math.min(gap, ds - (o.len + c.len) / 2);
        }
        const dsP = P.s - c.s;
        if (mitSpieler && dsP > 0 && aufSpur(P.x, P.w, c.lane)) gap = Math.min(gap, dsP - (P.len + c.len) / 2);
        if (gap < c.speed * 0.4) m.dichtZeit += dt;
      }
      if (c.truck && c.lane < 2 && !ch) m.lkwLinks += dt;
      q.s = c.s;
      q.v = c.speed;
      q.lane = c.lane;
      q.x = c.x;
      q.bildX = c.v.group.position.x;
      q.weg = weg;
      q.gier = c.v.group.rotation.y;
    }
    for (const c of this.st.keys()) if (!seen.has(c)) this.st.delete(c);

    // Überholen rechts: ein Wagen zieht an einem auf der Spur links daneben vorbei (beide über 80 km/h, mindestens
    // 7 km/h schneller, keiner wechselt gerade)
    const live = new Set();
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      for (let j = 0; j < cars.length; j++) {
        const b = cars[j];
        if (a === b || a.lane !== b.lane + 1 || a.lane > 3) continue;
        if (Math.abs(a.s - b.s) > 60) continue;
        const key = a.id * 1e6 + b.id;
        live.add(key);
        const d = a.s - b.s;
        const vor = this.paare.get(key);
        if (vor !== undefined && vor < 0 && d >= 0 && a.speed > 22 && b.speed > 22 && a.speed - b.speed > 2 && !a.change && !b.change) m.rechtsUeberholt++;
        this.paare.set(key, d);
      }
      // an Mini Adam rechts vorbei (er fährt links daneben)
      if ((dabei || a.weg) && a.lane === pLane + 1 && a.lane <= 3 && Math.abs(a.s - P.s) < 60) {
        const key = a.id * 1e6;
        live.add(key);
        const d = a.s - P.s;
        const vor = this.paare.get(key);
        if (vor !== undefined && vor < 0 && d >= 0 && a.speed > 22 && a.speed - P.speed > 2) m.rechtsAmSpieler++;
        this.paare.set(key, d);
      }
    }
    for (const k of this.paare.keys()) if (!live.has(k)) this.paare.delete(k);

    // die Wand: Auf jeder Spur, die Mini Adam benutzen darf, fährt innerhalb von 150 m jemand unter 140 km/h
    if (opt.spuren) {
      let wand = true;
      for (const L of opt.spuren) {
        let zu = false;
        for (const c of cars) {
          const ds = c.s - P.s;
          if (ds > -6 && ds < 150 && c.speed < 140 * KMH && (aufSpur(c.x, c.w, L) || (c.change && c.change.to === L))) {
            zu = true;
            break;
          }
        }
        if (!zu) {
          wand = false;
          break;
        }
      }
      if (wand) m.wandZeit += dt;
    }

    // Gegenfahrbahn: Bremsungen und Zurücksetzer wie in unserer Richtung (sie fährt s rückwärts)
    const og = tr.oncoming;
    const da = new Set();
    for (const o of og) {
      da.add(o);
      const q = this.stG.get(o);
      if (q) {
        m.gegenKm += (o.speed * dt) / 1000;
        const acc = (o.speed - q.v) / dt;
        const versetzt = Math.abs(q.s - o.s - ((o.speed + q.v) / 2) * dt) > SPRUNG;
        if (versetzt) m.ruecksetzerGegen++;
        if (acc < -4.5 && q.v > BREMS_AB && !versetzt) {
          if (!q.hart) m.bremsHartGegen++;
          q.hart = true;
        } else if (acc > -1.5) q.hart = false;
        if (acc < -8 && q.v > BREMS_AB && !versetzt) {
          if (!q.not) m.bremsNotGegen++;
          q.not = true;
        } else if (acc > -4) q.not = false;
        q.s = o.s;
        q.v = o.speed;
      } else this.stG.set(o, { s: o.s, v: o.speed, hart: false, not: false });
    }
    for (const o of this.stG.keys()) if (!da.has(o)) this.stG.delete(o);
    // Gegenfahrbahn: zwei Wagen stecken ineinander
    m.gegenZeit += og.length * dt;
    const jetzt = new Set();
    for (let i = 0; i < og.length; i++) {
      for (let j = i + 1; j < og.length; j++) {
        const a = og[i];
        const b = og[j];
        if (stecktIn(a, b, -1)) {
          const id = this.nr(a) * 1e6 + this.nr(b);
          jetzt.add(id);
          if (!this.gPaare.has(id)) m.geister++;
          m.geisterZeit += dt;
        }
      }
    }
    this.gPaare = jetzt;
    // unsere Richtung, mit demselben Maß: Wer beim Spurwechsel in einen anderen hineinzieht oder auf ihn auffährt,
    // steckt in ihm (auf der Rampe am Ende der Autobahn hintereinander: x trägt dort ihren Versatz, der sich mit s
    // ändert – darum zählt dort die Spur)
    const jetztU = new Set();
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i];
        const b = cars[j];
        const rampe = a.lane === 4 && b.lane === 4 && !a.change && !b.change;
        if (rampe ? Math.abs(a.s - b.s) < (a.len + b.len) / 2 - 0.3 : stecktIn(a, b)) {
          const id = this.nr(a) * 1e6 + this.nr(b);
          jetztU.add(id);
          if (!this.uPaare.has(id)) m.ineinander++;
          m.ineinanderZeit += dt;
        }
      }
    }
    this.uPaare = jetztU;

    if (elephantPair(cars, P.s)) m.elefantZeit += dt;

    // Ereignisse des Verkehrs
    for (const e of events) {
      if (e.type === 'nearMiss') m.haarscharf++;
      if (e.type !== 'crash') continue;
      const c = e.car;
      const zuletzt = this.remplerT.get(c) ?? -1e9;
      this.remplerT.set(c, t);
      if (t - zuletzt < 2.5) continue;
      m.rempler++;
      // Ursache: Der andere zog herüber, bremste vor ihm, oder Mini Adam fuhr selbst hinein
      const half = (c.len + P.len) / 2;
      const art = c.change ? 'npcZiehtRueber' : e.ds > half * 0.7 ? 'aufgefahren' : e.ds < -half * 0.7 ? 'vonHinten' : 'seite';
      m.remplerArt[art] = (m.remplerArt[art] || 0) + 1;
      if (opt.protokoll) opt.protokoll.push({ t: +t.toFixed(2), art, ds: +e.ds.toFixed(2), dx: +e.dx.toFixed(2), kind: c.kind, careless: !!c.careless, behavior: c.behavior, lane: c.lane, change: c.change ? { ...c.change } : null, vC: +(c.speed / KMH).toFixed(0), vP: +(P.speed / KMH).toFixed(0) });
    }
    if (this.remplerT.size > 200) for (const [c, tt] of this.remplerT) if (t - tt > 10) this.remplerT.delete(c);
    m.spielerKm = (P.s - (opt.s0 ?? 0)) / 1000;
    m.spielerGebremst = P.gebremst ?? 0;
  }

  /** Die Zähler als Kennzahlen (je Stunde, je 100 Auto-Kilometer, Anteile in Prozent). */
  kennzahlen() {
    const m = this.m;
    const h = m.zeit / 3600;
    const hkm = Math.max(1e-9, m.autoKm / 100);
    const pct = (a, b) => (b > 0 ? (100 * a) / b : 0);
    return {
      minuten: m.zeit / 60,
      autosImMittel: m.anzahl / Math.max(1e-9, m.zeit),
      autoKm: m.autoKm,
      // je 100 Auto-Kilometer
      bremsHart: m.bremsHart / hkm,
      bremsNot: m.bremsNot / hkm,
      ruecksetzer: m.ruecksetzer / hkm,
      // Gegenfahrbahn, je 100 Auto-Kilometer dort
      bremsHartGegen: m.bremsHartGegen / Math.max(1e-9, m.gegenKm / 100),
      bremsNotGegen: m.bremsNotGegen / Math.max(1e-9, m.gegenKm / 100),
      ruecksetzerGegen: m.ruecksetzerGegen / Math.max(1e-9, m.gegenKm / 100),
      wechsel: m.wechsel / hkm,
      pingpong: m.pingpong / hkm,
      abbruch: m.abbruch / hkm,
      rechtsUeberholt: m.rechtsUeberholt / hkm,
      // Anteile
      pingpongPct: pct(m.pingpong, m.wechsel),
      pingpongAchtsamPct: pct(m.pingpongAchtsam, m.wechselAchtsam),
      ueberholtPct: pct(m.ueberholt, m.wechsel),
      blinkKurzPct: pct(m.blinkKurz, m.blinkN),
      blinkMittel: m.blinkN ? m.blinkSumme / m.blinkN : 0,
      hogPct: pct(m.hogZeit, m.linksZeit),
      haengtPct: pct(m.haengtZeit, m.autoZeit),
      dichtPct: pct(m.dichtZeit, m.autoZeit),
      stehPct: pct(m.stehZeit, m.autoZeit),
      stehMax: m.stehMax,
      wandPct: pct(m.wandZeit, m.zeit),
      elefantPct: pct(m.elefantZeit, m.zeit),
      lkwLinksSek: m.lkwLinks,
      // zur Seite, ohne zu rollen (m) · im Stand gedreht (Grad) · gezeichnete Richtung neben dem Weg (Grad, der
      // größte Winkel) · quer zur eigenen Nase gerutscht (m, das längste Stück) · kürzester ganzer Spurwechsel
      // (eigene Längen)
      gleitet: m.gleitet,
      drehtImStand: m.drehtImStand,
      gierFehler: m.gierFehler,
      rutscht: m.rutscht,
      wechselWegMin: m.wechselWegMin,
      // je Stunde Fahrt von Mini Adam
      ruecksetzerSpieler: m.ruecksetzerSpieler / h,
      einscherer: m.einscherer / h,
      einschererKnapp: m.einschererKnapp / h,
      einschererKnappSchlampig: m.einschererKnappSchlampig / h,
      seitenzug: m.seitenzug / h,
      seitenzugSchlampig: m.seitenzugSchlampig / h,
      rechtsAmSpieler: m.rechtsAmSpieler / h,
      rempler: m.rempler / h,
      remplerArt: m.remplerArt,
      haarscharf: m.haarscharf / h,
      geister: m.geister / h,
      ineinander: m.ineinander / h,
      geisterPct: pct(m.geisterZeit, m.gegenZeit),
      spielerKmh: m.spielerKm / Math.max(1e-9, h),
      spielerGebremstPct: pct(m.spielerGebremst, m.zeit),
      spurAnteil: m.spurZeit.map((z) => pct(z, m.autoZeit)),
      spurKmh: m.spurTempo.map((v, i) => (m.spurZeit[i] ? v / m.spurZeit[i] / KMH : 0)),
      roh: m,
    };
  }
}

// --- ein Lauf ----------------------------------------------------------------------------------------------------------
/**
 * Ein Lauf im Labor.
 *   keim       Keim des Zufalls (zufallKeim: Verkehr und Fahrzeugbau beginnen ihre Folgen neu)
 *   minuten    Dauer in Spielminuten
 *   fahrer     Optionen für Fahrer (siehe dort) oder ein fertiger Fahrer
 *   schwierig  fest 0 … 1, sonst wie im Spiel nach gefahrenen Metern (16 km bis 1)
 *   regen      0 … 1
 *   leftOpen   linke Spur freigeschaltet
 *   baustelle  { ab } Baustellen alle ab Meter (die erste nach ab / 2); jede beginnt so weit vor Mini Adam wie im
 *              Spiel (BAUSTELLE.ahead)
 *   ende       Meter bis zum Ende der Autobahn (danach beginnt eine neue, wie beim Wechsel der Autobahn)
 *   muster(tr, P, t) optional: je Bild, um Verkehrsmuster zu bestellen
 *   fps        Bilder je Sekunde (60)
 *   Verkehr    die Klasse des Verkehrs (LaborVerkehr; eine Unterklasse für Gegenproben)
 *   protokoll  Liste, in die jeder Rempler mit seiner Ursache geschrieben wird
 *   jeBild(tr, P, t, ev) optional: nach jedem Bild (zum Mitzählen)
 */
export function lauf({ keim = 1, minuten = 20, fahrer = {}, schwierig = null, regen = 0, leftOpen = false, baustelle = null, ende = null, muster = null, fps = 60, protokoll = null, jeBild = null, Verkehr = LaborVerkehr } = {}) {
  zufallKeim(keim);
  const alt = Math.random;
  // (was noch aus Math.random zöge, soll den Lauf nicht vom Aufrufer abhängig machen)
  let a = (keim * 2654435761) >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  try {
    const tr = new Verkehr({ add() {} }, { emit() {} });
    const P = fahrer instanceof Fahrer ? fahrer : new Fahrer(fahrer);
    const B = new Beobachter();
    const dt = 1 / fps;
    let t = 0;
    const s0 = P.s;
    // Wie beim Autobahnwechsel im Spiel kennen schon die ersten Fahrer die Schwierigkeit
    // und rechnen beim Einsetzen mit demselben Regenabstand wie im ersten Fahrbild.
    tr.difficulty = schwierig ?? 0;
    tr.nass = regen;
    if (FAHRER) tr.Tn = 1 + FAHRER.nass.abstand * regen;
    if (ende) tr.end = autobahnEnde(P.s + ende);
    tr.populate(P.s, P.speed);
    let bauNext = baustelle ? P.s + baustelle.ab / 2 : Infinity;
    const opt = { spuren: P.spuren, protokoll, s0 };
    const welt = { s: P.s, x: P.x, speed: P.speed, v: P.speed, len: P.len, w: P.w };
    const env = { difficulty: 0, leftOpen, rain: regen };
    const n = Math.round(minuten * 60 * fps);
    for (let i = 0; i < n; i++) {
      t += dt;
      // Baustelle: beginnt so weit voraus, wie das Spiel sie einrichtet (BAUSTELLE.ahead; bis zum 17.12.2026 stand hier
      // 900 m – näher, als der Verkehr vor Mini Adam reicht: Wer weiter voraus war, fuhr schon mitten in ihr, als sie
      // auftauchte), endet hinter dem Wagen
      if (baustelle) {
        if (!tr.work && P.s > bauNext) {
          const s0 = P.s + BAUSTELLE.ahead;
          if (tr.platzVorBaustelle(s0)) {
            tr.work = { s0 };
            bauNext = P.s + baustelle.ab;
          } else bauNext = P.s + BAUSTELLE.shift;
        } else if (tr.work && P.s > tr.work.s0 + 1100) tr.work = null;
      }
      // Ende der Autobahn: dahinter beginnt die nächste (neuer Verkehr)
      if (ende && tr.end && P.s > tr.end.fs + 60) {
        tr.end = autobahnEnde(P.s + ende);
        tr.begin = P.s - 200;
        tr.populate(P.s, P.speed);
        B.st.clear();
        B.stG.clear();
      }
      P.schritt(dt, t, tr.cars);
      env.difficulty = schwierig ?? Math.min(1, Math.max(0, (P.s - s0) / 16000));
      if (muster) muster(tr, P, t);
      // (in der Baustelle fährt er die Verschwenkung der Gasse mit, wie der brave Fahrer des Spiels – game/baustelle.js
      // steer; gerechnet wird hier wie im Verkehr ohne sie)
      welt.s = P.s;
      welt.x = P.x + tr.shiftAt(P.s);
      welt.speed = welt.v = P.speed;
      const ev = tr.update(dt, t, welt, env);
      for (const e of ev) if (e.type === 'crash') P.rempler(e);
      B.bild(tr, P, dt, t, ev, opt);
      if (jeBild) jeBild(tr, P, t, ev);
    }
    return { ...B.kennzahlen(), verkehr: tr, fahrer: P };
  } finally {
    Math.random = alt;
  }
}

/** Kennzahlen mehrerer Läufe zusammenfassen (Zähler addiert, dann erst geteilt). */
export function zusammen(laeufe) {
  const B = new Beobachter();
  const m = B.m;
  for (const l of laeufe) {
    const r = l.roh;
    for (const k of Object.keys(m)) {
      if (k === 'stehMax' || k === 'gierFehler' || k === 'rutscht') m[k] = Math.max(m[k], r[k]);
      else if (k === 'wechselWegMin') m[k] = Math.min(m[k], r[k]);
      else if (typeof m[k] === 'number') m[k] += r[k];
      else if (Array.isArray(m[k])) r[k].forEach((v, i) => (m[k][i] += v));
      else for (const [a, v] of Object.entries(r[k])) m[k][a] = (m[k][a] || 0) + v;
    }
  }
  return B.kennzahlen();
}

// --- die Bühne: gebaute Lagen ------------------------------------------------------------------------------------------
/**
 * Fahrer mit festen Werten für gebaute Lagen (dort würfelt niemand): ein Pkw aus der Mitte des Typs „normal“ mit dem
 * Können eines Kompakten, ein Lkw aus der Mitte seines Typs (src/world/fahrer.js TYPEN und KOENNEN; dass sie dort
 * hineinpassen, prüft tools/verkehrski-test.mjs). o: was die Lage anders haben will, etwa { rechts: 0 }.
 */
export const pkwFahrer = (o = {}) => ({ art: 'normal', a: 1.6, b: 2.8, T: 1.25, s0: 3, hoef: 0.3, rechts: 0.3, geduld: 11, eng: false, careless: false, ...o });
export const lkwFahrer = (o = {}) => ({ art: 'lkw', a: 0.6, b: 2.0, T: 1.7, s0: 4, hoef: 0.3, rechts: 0.3, geduld: 25, eng: false, careless: false, ...o });

/**
 * Eine leere Autobahn, auf die ein Prüfstand genau die Wagen stellt, um die es geht (Regel „Zufall“ in
 * tools/PRUEFEN.md: die Lage bauen, statt Keime zu suchen). Kein Nachschub, kein Würfel: Wer wohin will, sagt die Lage.
 *   Verkehr    die Klasse des Verkehrs (LaborVerkehr; eine Unterklasse mit einer ausgeschalteten Regel: Gegenprobe)
 *   spieler    Mini Adam, wie update() ihn bekommt ({ s, x, speed, v, len, w }, auch ein Fahrer nach Drehbuch) – ohne
 *              ihn sieht er nur von weitem zu, und der Verkehr fährt, als wäre er nicht da (passive)
 *   env        Umgebung für update() (sonst trocken, linke Spur offen, Schwierigkeit 0)
 * Liefert { tr, P, t, ev, auto(), gegen(), nachschub(), beginne(), wechsle(), spiele() }.
 */
export function buehne({ Verkehr = LaborVerkehr, spieler = null, env = null, keim = 1 } = {}) {
  zufallKeim(keim);
  const wuerfel = zufall('verkehr');
  class Leer extends Verkehr {
    nachschub() {}

    spawnOncoming() {
      return false;
    }
  }
  const tr = new Leer({ add() {} }, { emit() {} });
  tr.reset();
  tr.passive = !spieler;
  const P = spieler || { s: 0, x: LANE(3), speed: 0, v: 0, len: P_LEN, w: P_W };
  const st = { tr, P, t: 0, ev: [], env: env || { difficulty: 0, leftOpen: true, rain: 0 } };
  /**
   * Ein Wagen bei s auf Spur lane mit kmh. wunsch: sein Wunschtempo (sonst kmh) · kind: Fahrzeugart (kompakt) ·
   * fahrer: Abweichungen vom festen Fahrer · bleibt: Er hält seine Spur (entscheidet nie über einen Wechsel).
   */
  st.auto = (s, lane, kmh, { wunsch = kmh, kind = 'kompakt', fahrer = {}, bleibt = false, ...rest } = {}) => {
    // (der Verkehr räumt ab, wer mehr als 240 m hinter dem Spieler oder 1250 m vor ihm ist – so einer stünde nur ein
    // Bild lang da, und die Lage wäre eine andere, als ihr Text sagt)
    if (spieler && (s - P.s < -240 || s - P.s > 1250)) throw new Error(`Bühne: ${Math.round(s - P.s)} m vom Spieler räumt der Verkehr den Wagen sofort ab`);
    const lkw = kind === 'lkw' || kind === 'schwer';
    const c = tr.spawn(s, lane, { kind, speed: kmh * KMH, v0: wunsch * KMH, careless: !!fahrer.careless, f: lkw ? lkwFahrer(fahrer) : pkwFahrer(fahrer), ...rest });
    if (bleibt) c.decideIn = 1e9;
    return c;
  };
  /** Dasselbe auf der Gegenfahrbahn (sie fährt gegen s: Wer bei größerem s beginnt, ist der Hintere). */
  st.gegen = (s, lane, kmh, o) => {
    const c = st.auto(s, lane, kmh, o);
    tr.cars.splice(tr.cars.indexOf(c), 1);
    tr.oncoming.push(c);
    return c;
  };
  /** Einen Spurwechsel von c nach Spur to beginnen, wie der Wagen ihn selbst begänne: Blinken und Dauer würfelt der Verkehr. */
  st.beginne = (c, to) => {
    mitZufall(wuerfel, () => tr.startChange(c, to));
    return c.change;
  };
  /**
   * Den Nachschub des Verkehrs einmal rufen – den echten, den die Bühne sonst stilllegt, mit seinem Würfel. Liefert
   * den Wagen, der dabei hinzukam, sonst null (kein Platz, oder die Straße ist voll). Vorher ein Bild spielen: Der
   * Verkehr muss Mini Adam kennen.
   */
  st.nachschub = () => {
    const n = tr.cars.length;
    mitZufall(wuerfel, () => Verkehr.prototype.nachschub.call(tr, tr.hin, P));
    return tr.cars.length > n ? tr.cars[tr.cars.length - 1] : null;
  };
  /**
   * Einen Spurwechsel von c nach Spur to beginnen, mit festen Zeiten: blinken (s), hinüber (s), fest: zieht durch.
   * k: so weit ist er schon (Anteil des Wechsels) – dort steht er dann auch quer, vom ersten Bild an.
   */
  st.wechsle = (c, to, { blinken = 1.2, dauer = c.truck ? 4.75 : 3, fest = false, k = 0 } = {}) => {
    const ch = Object.assign(st.beginne(c, to), { delay: blinken, dur: dauer, fest, k });
    if (k > 0) c.x = LANE(ch.from) + (LANE(to) - LANE(ch.from)) * k * k * (3 - 2 * k);
    return ch;
  };
  /**
   * sek Sekunden spielen (60 Bilder je Sekunde). jeBild(t, ev) nach jedem Bild; gibt es false zurück, endet das
   * Spielen. Hat der Spieler ein Drehbuch (schritt), fährt er danach; ohne Spieler bleibt der Zuschauer in der Nähe
   * (sonst räumte der Verkehr die Wagen ab, die ihm zu weit weg sind).
   */
  st.spiele = (sek, jeBild = null) => {
    const dt = 1 / 60;
    const n = Math.round(sek * 60);
    for (let i = 0; i < n; i++) {
      st.t += dt;
      if (P.schritt) P.schritt(dt, st.t, tr.cars);
      else if (spieler) P.s += P.speed * dt;
      else {
        let hinten = Infinity;
        for (const c of tr.cars) hinten = Math.min(hinten, c.s);
        for (const c of tr.oncoming) hinten = Math.min(hinten, c.s);
        if (hinten < Infinity) P.s = hinten - 60;
      }
      st.ev = tr.update(dt, st.t, P, st.env);
      if (jeBild && jeBild(st.t, st.ev) === false) break;
    }
  };
  return st;
}
