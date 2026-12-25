// Eine Runde am Kaugummiautomaten ohne Grafik, für die Prüfstände dazu (kaugummi, kaugummi-ton, farbwette): ein echter
// Automat, ein Gastgeber, der nur hat, was game/kaugummi.js braucht, und nachgestellte Spieler.
import { Trip } from '../../src/game/trip.js';
import { Kaugummi, KG_WETTEN } from '../../src/game/kaugummi.js';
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
