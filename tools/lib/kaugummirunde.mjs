// Eine Runde am Kaugummiautomaten ohne Grafik, für die Prüfstände dazu (kaugummi, kaugummi-ton, drehscheibe): ein echter
// Automat, ein Gastgeber, der nur hat, was game/kaugummi.js braucht, und nachgestellte Spieler.
import { Trip } from '../../src/game/trip.js';
import { Kaugummi, KG, KG_WETTEN } from '../../src/game/kaugummi.js';
import { SCHEIBE } from '../../src/game/drehscheibe.js';
import { findPlace } from '../../src/map/graph.js';
import { autoTarget } from '../../src/world/xxl/plan.js';
import { AUTOMAT, automatOf } from '../../src/world/xxl/kaugummi.js';
import { mulberry32 } from '../../src/util.js';

const fahrten = new Map();
/**
 * Fährt eine Reise (Saat 5) bis in den Ort name: { sec, a, seen } – seine Ortsdurchfahrt, der Automat darin und alle Orte,
 * die unterwegs zu sehen waren. Jeder Ort nur einmal, Math.random ist danach wieder das alte.
 */
export function automatIn(name) {
  if (fahrten.has(name)) return fahrten.get(name);
  const zufall = Math.random;
  Math.random = mulberry32(5);
  const trip = new Trip({ rng: Math.random });
  const want = findPlace(name);
  trip.setTarget(want);
  let sec = null;
  const seen = new Set();
  for (let i = 0, s = trip.s; i < 200000 && !sec; i++) {
    s += 5;
    trip.update(s, autoTarget(trip));
    for (const c of trip.cur.sections) if (c.kind === 'stadt' && !c.start) seen.add(c);
    sec = trip.cur.sections.find((c) => c.kind === 'stadt' && c.place === want && !c.start) || null;
  }
  Math.random = zufall;
  const O = { sec, a: automatOf(sec), seen: [...seen] };
  fahrten.set(name, O);
  return O;
}

/**
 * Ein kleiner Gastgeber: Der Wagen steht neben dem Automaten in name, und alles, was am Rand und im Chat ankommt, steht in
 * log. step(sek, taste, dt): so lange läuft das Spiel in Bildern zu dt Sekunden; taste(t, dt): Drückt jemand in diesem Bild?
 * bild(R, t): nach jedem Bild (die Tafel ist dann schon gemalt).
 */
export function host({ name = 'Borken (Hessen)', wallet = 0, money = 10, seed = 7, device, touchUI = false, bild = null } = {}) {
  const { sec, a } = automatIn(name);
  const log = { toast: [], chat: [], money: [], donate: [], cheer: [], wette: [], hold: 0, release: 0 };
  const timers = [];
  const g = {
    running: true, over: null, tv: null, charging: null, halt: null, funkloch: 0, navi: { stopping: false }, touchUI, device,
    t: 0, money, breakdown: {}, save: { wallet }, player: { x: 9, speed: 0 },
    world: {
      trip: () => ({ section: sec, s: a.s + AUTOMAT.stop.at }), stopping: () => false,
      hold: () => log.hold++, release: () => log.release++,
    },
    ui: {
      toast: (text, kind, key) => (log.toast.push({ text, kind, key }), { t: 3 }),
      dropKey: () => {}, money: (v, label) => log.money.push({ v, label }), wette: (r) => log.wette.push(r), adam: () => {},
    },
    chat: (text, who) => log.chat.push({ text, who }),
    later: (d, fn) => timers.push([g.t + d, fn]),
    laterGeld: (d, euro, fn) => timers.push([g.t + d, fn]),
    donate: (who, v, what, o) => log.donate.push({ who, v, o }),
    eco: { cheer: (k) => log.cheer.push(k) },
    audio: {},
    sayHeld: () => {},
    wetten: {},
  };
  const kg = new Kaugummi(g);
  kg.reset(seed);
  const step = (secs, taste = () => false, dt = 1 / 30) => {
    for (let i = 0, n = Math.max(1, Math.round(secs / dt)); i < n; i++) {
      g.t += dt;
      for (let k = timers.length - 1; k >= 0; k--) if (timers[k][0] <= g.t) timers.splice(k, 1)[0][1]();
      // (wie im Spiel: erst die Taste, dann der Takt, zuletzt das Bild)
      if (taste(g.t, dt)) kg.press();
      kg.update();
      kg.tafel();
      bild?.(kg.run, g.t);
    }
  };
  return { g, kg, log, step, a, sec };
}

/** … und an diesem Automaten gilt die Wette nr (oder eine eigene, wette). */
export function runde(nr, { wette = KG_WETTEN.find((w) => w.nr === nr), ...opts } = {}) {
  const H = host(opts);
  H.kg.wettenFor = () => [wette];
  return H;
}

/**
 * So gut spielt jemand: sd, bias – Streuung und Verzug beim Drücken (Sekunden) · merk – so oft merkt er sich ein leeres Fach
 * falsch, je leerem Fach · blick – so lange schaut er nach einer Ziehung erst hin · fern – so lange vorher muss er sein
 * Fach kommen sehen · hemm – so oft drückt er im Takt auch bei einer Lücke · takt – er hämmert nur, alle takt Sekunden ·
 * blind – er drückt irgendwann.
 */
export const SPIELER = {
  geuebt: { sd: 0.045, bias: 0, merk: 0, blick: 0.15, fern: 0.25, hemm: 0 },
  gelegentlich: { sd: 0.08, bias: 0.03, merk: 0.07, blick: 0.25, fern: 0.35, hemm: 0.015 },
  schwach: { sd: 0.12, bias: 0.05, merk: 0.15, blick: 0.35, fern: 0.45, hemm: 0.04 },
  blind: { blind: true },
  haemmern: { takt: 0.12 },
};

const N = SCHEIBE.n;
const mod = (a) => ((a % N) + N) % N;

/**
 * Ein nachgestellter Spieler an der laufenden Runde von kg: (t, dt) → Drückt er in diesem Bild? Er weiß nur, was die Tafel
 * zeigt, und er sieht das Bild davor: So alt ist es, wenn seine Taste ankommt. Die Erklärung überspringt er.
 */
export function spieler(kg, art, seed = 1) {
  const P = SPIELER[art];
  const wurf = mulberry32((seed * 104729) >>> 0);
  const glocke = () => Math.sqrt(-2 * Math.log(1 - wurf())) * Math.cos(2 * Math.PI * wurf());
  let plan = null; // so weit muss die Tafel sein, damit er drückt
  let zug = -1;
  let ab = 0; // ab hier hält er wieder Ausschau
  let will = new Map(); // Fach (Umläufe mitgezählt) → möchte er es?
  let auf = null; // die Deckel, unter die er zuletzt schaute, und wo er seitdem leere vermutet
  let leer = new Set();
  const voll = (S, j) => !leer.has(mod(j)) && !S.weg.has(mod(j));
  const moechte = (S, j) => {
    const { rad } = S;
    // (lieber mitten in drei vollen als am Rand)
    if (rad.deckel) return voll(S, j) && ((voll(S, j - 1) && voll(S, j + 1)) || wurf() < 0.3);
    if (rad.fest) {
      const nachbarn = S.gut(j - 1) + S.gut(j + 1);
      return S.gut(j) && (nachbarn === 2 || wurf() < (nachbarn ? 0.7 : 0.5));
    }
    return S.gut(j) || (!rad.ziel && wurf() < P.hemm);
  };
  const plane = (S, seh) => {
    if (P.blind) return Math.max(seh, S.frei) + 0.2 + wurf();
    const t = Math.max(seh, ab);
    const { p, v } = S.lauf.bei(t);
    const x = p + S.rutsch;
    // (im gleichmäßigen Takt der fünften Wette drückt er auf jedes Fach, das er kommen sieht)
    const imTakt = S.rad.fluss && !S.rad.ziel && !S.rad.deckel;
    for (let j = Math.max(Math.ceil(x + (imTakt ? 0.1 : P.fern) * v), S.genommen + 1); j <= Math.min(S.oben, p + N / 2 - 0.5); j++) {
      if (!will.has(j)) will.set(j, moechte(S, j));
      if (will.get(j)) return t + (j - x) / v + (P.bias + P.sd * glocke()) * (imTakt ? 0.6 : 1);
    }
    return null;
  };
  return (t, dt) => {
    const R = kg.run;
    if (!R) return false;
    if (R.phase === 'angebot') return true;
    if (R.phase !== 'ziehen') return false;
    if (P.takt) {
      if (t < ab) return false;
      ab = t + P.takt;
      return true;
    }
    const { S } = R;
    const seh = t - dt - KG.anzeige;
    if (S.auf !== auf) {
      auf = S.auf;
      leer = new Set();
      const n = S.fach.filter((f, i) => f === null && !S.weg.has(i)).length;
      S.fach.forEach((f, i) => f === null && !S.weg.has(i) && leer.add(wurf() < P.merk * n ? mod(i + (wurf() < 0.5 ? 1 : -1)) : i));
    }
    if (zug !== R.pulls) {
      zug = R.pulls;
      plan = null;
      will = new Map();
      ab = Math.max(t, S.frei) + (S.rad.fluss ? 0 : P.blick * (0.6 + 0.8 * wurf()));
    }
    if (seh < S.frei) return false;
    plan ??= plane(S, seh);
    if (plan === null || seh < plan) return false;
    plan = null;
    return true;
  };
}
