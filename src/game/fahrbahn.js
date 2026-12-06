// Fahrbahn unter den Rädern: Was der Wagen von der Straße spürt – Fugen der Brücken, Flickstellen und Querfugen der
// Autobahn, Kanaldeckel in den Orten, der raue Standstreifen. Rein (ohne three.js und DOM), damit
// tools/fahrgefuehl-test.mjs es unter Node prüft.
//
// Jede Fuge liegt fest an ihrem Meter der Straße (aus einem Hash, also bei jeder Fahrt gleich) und wird zweimal
// überfahren: erst von der Vorderachse, dann von der Hinterachse – das typische „klack-klack“. Jeder Überfahrt meldet
// update() als Stoß (Stärke 0 … 1, Achse); der Aufrufer gibt ihn ans Fahrwerk (Chassis.bump), an den Ton und ans
// Gamepad. Dazu die Rauheit des Belags (0 … 1) für das feine Vibrieren und das Abrollgeräusch.

/**
 * axle: Abstand der Achsen von der Wagenmitte (m, Model 3: Radstand 2,875 m) · cell: Raster, in dem Fugen liegen (m)
 * je Straßenart, chance: Anteil der Zellen mit Fuge, power: Stärke · bridge: Übergangskonstruktion am Anfang und Ende
 * jeder Brücke · rough: Rauheit je Belag · vFull: ab diesem Tempo (m/s) ist ein Stoß voll zu spüren, darunter weniger.
 */
export const FAHRBAHN = {
  axle: 1.44,
  ab: { cell: 41, chance: 0.22, power: [0.18, 0.35] },
  land: { cell: 33, chance: 0.18, power: [0.2, 0.4] },
  stadt: { cell: 23, chance: 0.3, power: [0.25, 0.5] },
  // der Standstreifen: rissig und geflickt, es rumpelt dicht hintereinander
  shoulder: { cell: 3.5, chance: 0.45, power: [0.1, 0.2] },
  bridge: 0.85,
  rough: { ab: 0.12, land: 0.3, stadt: 0.45, shoulder: 0.85 },
  vFull: 22,
};

/** Welche Fugenart gilt für einen Abschnitt der Reise (trip.js kind). */
export function belagOf(kind) {
  if (kind === 'ab' || kind === 'ramp' || kind === 'conn' || kind === 'auf') return 'ab';
  if (kind === 'stadt' || kind === 'term' || kind === 'park') return 'stadt';
  return 'land';
}

/** Fester Zufall 0 … 1 für eine ganze Zahl (gleich bei jeder Fahrt). */
function hash01(n, salt) {
  let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(salt | 0, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

const SALT = { ab: 11, land: 23, stadt: 37, shoulder: 53 };

export class Fahrbahn {
  constructor() {
    this.bumps = [];
    this.reset();
  }

  reset() {
    this.prevF = null; // Lage der Vorderachse im letzten Bild (Meter der Straße)
    this.prevR = null;
    this.rough = 0;
    this.bumps.length = 0;
  }

  /**
   * Ein Bild. q: { s (Wagenmitte, m), v (m/s, Betrag), kind (Straßenart, belagOf), shoulder (auf dem Standstreifen?),
   * joints (zusätzliche feste Fugen, z. B. Brückenenden: Meter der Straße) }. Gibt die Stöße dieses Bildes zurück
   * ([{ power, axle: 'front' | 'rear' }]); this.rough ist die Rauheit.
   */
  update(q) {
    const B = FAHRBAHN;
    const out = this.bumps;
    out.length = 0;
    const belag = q.shoulder ? 'shoulder' : belagOf(q.kind);
    this.rough = B.rough[belag];
    const f = q.s + B.axle;
    const r = q.s - B.axle;
    // ein Sprung (neue Fahrt, Warp) oder rückwärts: nichts überfahren, nur neu ansetzen
    const jump = this.prevF === null || f < this.prevF - 0.01 || f - this.prevF > 60;
    if (!jump && q.v > 0.5) {
      const scale = Math.min(1, q.v / B.vFull);
      this.cross(this.prevF, f, belag, q.joints, scale, 'front');
      this.cross(this.prevR, r, belag, q.joints, scale, 'rear');
    }
    this.prevF = f;
    this.prevR = r;
    return out;
  }

  /** Fugen zwischen a (ausschließlich) und b (einschließlich) für eine Achse melden. */
  cross(a, b, belag, joints, scale, axle) {
    if (!(b > a)) return;
    const C = FAHRBAHN[belag];
    const salt = SALT[belag];
    for (let k = Math.floor(a / C.cell); k <= Math.floor(b / C.cell); k++) {
      if (hash01(k, salt) >= C.chance) continue;
      const at = (k + 0.2 + 0.6 * hash01(k, salt + 1)) * C.cell;
      if (at > a && at <= b) {
        const p = C.power[0] + (C.power[1] - C.power[0]) * hash01(k, salt + 2);
        this.bumps.push({ power: p * scale, axle });
      }
    }
    if (joints) for (const j of joints) if (j > a && j <= b) this.bumps.push({ power: FAHRBAHN.bridge * scale, axle });
  }
}
