// Fahrwerk: wie Karosserie und Kameras auf die Querbewegung antworten – Wanken des Wagens, der Kopf des Fahrers,
// die Neigung der Cockpitkamera, der Blick, der auf der Straße bleibt, und wie eng die Verfolgerkamera folgt. Rein
// (ohne three.js), damit tools/steer-test.mjs es unter Node prüft.
//
// Warum: Früher hingen Wanken, Kopf und Kamera an der rohen Querbeschleunigung der Lenkung (beim Drücken Spitzen um
// 40 m/s², beim Loslassen −30 m/s²) mit Gliedern erster Ordnung (Kopf mit 4/s nachgezogen). Bei jedem Spurwechsel
// rollte das Bild um gut 6° zur einen und beim Loslassen zur anderen Seite und kam erst eine Sekunde nach dem Wagen
// zur Ruhe; die Verfolgerkamera ließ den Wagen 3 m durchs Bild gleiten. Der Wagen „schwamm“. Jetzt zählt nur, was die
// Reifen an Querbeschleunigung hergeben (weich begrenzt), und alles hängt an einer kritisch gedämpften Feder (straff,
// ohne Überschwingen); das Sportfahrwerk aus dem Shop macht sie noch straffer und die Ausschläge kleiner.

/**
 * feel: gefühlte Querbeschleunigung höchstens (m/s², weich begrenzt) · w: Eigenfrequenz der Feder (1/s) je Stufe
 * (Serie, Sportfahrwerk 1, 2): zur Ruhe nach gut 4,7/w s · amp: Ausschläge je Stufe · roll: Wanken der Karosserie
 * (rad je m/s², höchstens rollMax) · head: Kopf zur Seite (m je m/s², höchstens headMax) · tilt: Neigung der
 * Cockpitkamera gegen den Wagen (rad je m/s²) · gaze: so viel der Gier nehmen die Augen zurück (der Blick bleibt auf
 * der Straße) · lag: Querversatz der Verfolgerkamera je m/s Querfahrt (m) · droneYaw: Anteil der Gier, mit dem sie
 * schwenkt · follow: wie schnell sie nachführt (1/s) je Stufe.
 */
export const CHASSIS = {
  feel: 7,
  w: [13, 16, 19],
  amp: [1, 0.82, 0.68],
  roll: 0.0022,
  rollMax: 0.018,
  head: 0.0032,
  headMax: 0.024,
  tilt: 0.0011,
  gaze: 0.3,
  lag: 0.08,
  droneYaw: 0.5,
  follow: [10, 12, 14],
  // Nicken (Längsbeschleunigung, m/s², vorwärts positiv): Beim Bremsen taucht die Nase ein, beim Beschleunigen hebt sie
  // sich; der Kopf geht beim Bremsen nach vorn und nickt mit, beim Beschleunigen in den Sitz. feelLon: weich begrenzt
  // · wLon: Feder je Stufe (wie w, etwas weicher: ein Auto nickt gemächlicher, als es wankt) · pitch: rad je m/s²
  // (höchstens pitchMax) · headZ: Kopf nach vorn (m je m/s², höchstens headZMax) · nod: Nicken des Blicks (rad je m/s²)
  feelLon: 10,
  wLon: [10, 12.5, 15],
  pitch: 0.0021,
  pitchMax: 0.025,
  headZ: 0.0032,
  headZMax: 0.03,
  nod: 0.0009,
  // Stöße der Fahrbahn (game/fahrbahn.js): Jede Fuge gibt der Karosserie einen Schubs nach oben (kick m/s je Stärke) und
  // nickt sie kurz (pitchKick rad/s: Vorderachse hebt die Nase, Hinterachse senkt sie) · wBump: Feder je Stufe – das
  // Sportfahrwerk dämpft den Stoß schneller weg · seat: so viel des Hubs nimmt der Sitz dem Kopf ab (der Blick zuckt
  // gegen das Armaturenbrett)
  kick: 0.9,
  pitchKick: 0.12,
  wBump: [24, 28, 32],
  heaveMax: 0.02,
  seat: 0.45,
};

/** Weiche Begrenzung auf ±A (bis 60 % unverändert, darüber stetig in die Sättigung). */
function soft(a, A) {
  const k = 0.6 * A;
  const m = Math.abs(a);
  if (m <= k) return a;
  const r = A - k;
  return Math.sign(a) * (k + r * Math.tanh((m - k) / r));
}

/**
 * Kritisch gedämpfte Feder auf ein im Bild festes Ziel, genau gelöst (bildratenfest): gibt die neue Lage zurück, die
 * neue Änderung steht in out.v (keine Speicheranforderung je Bild).
 */
const SP = { v: 0 };
function spring(x, v, target, w, dt, out) {
  const c1 = x - target;
  const c2 = v + w * c1;
  const e = Math.exp(-w * dt);
  out.v = (c2 - w * (c1 + c2 * dt)) * e;
  return target + (c1 + c2 * dt) * e;
}

export class Chassis {
  constructor() {
    this.reset();
  }

  reset() {
    this.a = 0; // gefühlte Querbeschleunigung (m/s²), Federweg
    this.av = 0; // ihre Änderung (m/s³)
    this.l = 0; // gefühlte Längsbeschleunigung (m/s²) und ihre Änderung
    this.lv = 0;
    this.pitch = 0;
    this.headZ = 0;
    this.nod = 0;
    this.h = 0; // Hub der Karosserie durch Fugen (m) und seine Änderung
    this.hv = 0;
    this.bp = 0; // Nicken durch Fugen (rad) und seine Änderung
    this.bpv = 0;
    this.heave = 0;
    this.headY = 0;
    this.rough = 0; // Rauheit des Belags (0 … 1), für das feine Vibrieren
    this.grip = 0; // Reifen an der Haftgrenze (0 … 1): Zittern im Lenkrad
    this.roll = 0;
    this.head = 0;
    this.tilt = 0;
    this.level = 0;
  }

  /**
   * Ein Bild: Feder auf die gefühlte Querbeschleunigung (genau gelöst für ein im Bild festes Ziel, also unabhängig
   * von der Bildrate). latAcc: Querbeschleunigung der Lenkung (m/s², rechts positiv), level: Sportfahrwerk 0 … 2,
   * lonAcc: Längsbeschleunigung (m/s², vorwärts positiv; fehlt sie, nickt nichts).
   */
  update(dt, latAcc, level = 0, lonAcc = 0) {
    const C = CHASSIS;
    const i = Math.max(0, Math.min(C.w.length - 1, level | 0));
    this.level = i;
    const target = soft(Number.isFinite(latAcc) ? latAcc : 0, C.feel);
    const lonT = soft(Number.isFinite(lonAcc) ? lonAcc : 0, C.feelLon);
    if (dt > 0) {
      this.a = spring(this.a, this.av, target, C.w[i], dt, SP);
      this.av = SP.v;
      this.l = spring(this.l, this.lv, lonT, C.wLon[i], dt, SP);
      this.lv = SP.v;
      this.h = spring(this.h, this.hv, 0, C.wBump[i], dt, SP);
      this.hv = SP.v;
      this.bp = spring(this.bp, this.bpv, 0, C.wBump[i], dt, SP);
      this.bpv = SP.v;
    }
    this.heave = Math.max(-C.heaveMax, Math.min(C.heaveMax, this.h));
    this.headY = -this.heave * C.seat;
    const k = C.amp[i];
    this.pitch = Math.max(-C.pitchMax, Math.min(C.pitchMax, this.l * C.pitch * k + this.bp));
    this.headZ = Math.max(-C.headZMax, Math.min(C.headZMax, this.l * C.headZ * k));
    this.nod = this.l * C.nod * k;
    this.roll = Math.max(-C.rollMax, Math.min(C.rollMax, this.a * C.roll * k));
    this.head = Math.max(-C.headMax, Math.min(C.headMax, -this.a * C.head * k));
    this.tilt = -this.a * C.tilt * k;
    return this;
  }

  /** Ein Stoß der Fahrbahn (game/fahrbahn.js): power 0 … 1, axle 'front' | 'rear'. Wirkt ab dem nächsten update. */
  bump(power, axle = 'front') {
    const C = CHASSIS;
    this.hv += C.kick * power;
    this.bpv += (axle === 'rear' ? -1 : 1) * C.pitchKick * power;
  }

  /** Wie schnell die Verfolgerkamera nachführt (1/s). */
  get follow() {
    return CHASSIS.follow[this.level];
  }
}
