// Lenkung des Teslas: Aus Tasten, Stick oder Touch wird ein weicher Lenkbefehl und daraus die Querbewegung in
// Straßenkoordinaten (x quer, rechts positiv; kappa > 0: die Straße biegt nach links). Rein – ohne three.js und
// DOM –, damit tools/steer-test.mjs und der Fahrer-Bot (tools/steer-bot.mjs) sie unter Node prüfen können.
//
// Die Querbewegung vx = vs + vc + vi hat drei Teile:
//  vs – was der Spieler lenkt: drei gleich schnelle Glieder erster Ordnung hintereinander (zusammen kritisch
//       gedämpft, also ohne Überschwingen, und ohne Ruck beim Drücken). Die ersten beiden formen aus der Taste den
//       weichen Lenkbefehl u – ihn zeigen Lenkrad, Hände und Vorderräder –, das dritte ist die Quergeschwindigkeit.
//       Aufbau, Loslassen und Gegenlenken sind verschieden schnell.
//  vc – was die Kurve macht: Ein Auto, das in der Welt geradeaus fährt, wandert in einer Linkskurve nach rechts
//       hinaus (relativ zur Straße mit v²κ beschleunigt). Die Reifen halten mit a = −h·v²κ − μ·vc dagegen
//       (Kurvenhilfe h, Selbstausrichtung μ – dieselbe, die auf der Geraden das seitliche Gleiten beendet), aber nie
//       mehr als die Haftgrenze. Freihändig ohne Kurvenhilfe: erst x ≈ ½·v²κ·t² wie geradeaus in der Welt, dann eine
//       gleichmäßige Drift v²κ/μ nach außen. Über der Haftgrenze wächst vc weiter: Der Wagen schiebt nach außen.
//  vi – Stöße (Rempler, Leitplanke); klingen rasch ab.
//
// Gerechnet wird in festen Teilschritten auf einem durchgehenden Zeitraster (siehe Player.update): Ein Tastendruck
// wirkt ab dem Teilschritt, in dem er wirklich geschah. So fährt dasselbe Tastenskript bei 30, 60 und 144 Bildern pro
// Sekunde dieselbe Bahn.

export const STEER = {
  h: 1 / 1000, // Teilschritt (s)
  vLat: 4.7, // höchste Quergeschwindigkeit (m/s) ab vFull: mit dem sanften Anfang eine Spur in knapp 1 s
  vFull: 40 / 3.6, // darunter proportional weniger: beim Rangieren sanfter
  // je nach Tempo: im Ort wendiger (bis agile mehr, bis agileTo km/h, dann bis 100 auf 1), auf der schnellen Autobahn
  // ruhiger (ab calmFrom km/h stetig weniger, ab calmTo km/h um calm): Gehaltene Tasten und der Stick wachsen dort
  // nur auf 1 − calm der vollen Querfahrt (ein Spurwechsel bei 230 dauert gut 1,1 s statt 0,9); der kurze Tipp zum
  // Feinkorrigieren bleibt, wie er ist
  agile: 0.1,
  agileTo: 60 / 3.6,
  calmFrom: 100 / 3.6,
  calmTo: 200 / 3.6,
  calm: 0.2,
  up: 29, // Aufbau (1/s) der drei Glieder: ein Sprung im Lenkwunsch steht nach 0,22 s zu 95 %
  down: 37, // Loslassen: nach 0,18 s ist die Querbewegung vorbei (95 %)
  rev: 42, // Gegenlenken
  tapMin: 0.065, // so lange wirkt jeder Tipp mindestens (s): der kürzeste Tipp ist eine kleine Feinkorrektur (≈ 0,15 m)
  // Halten wird fortschreitend stärker: Die Taste lenkt anfangs mit ease der vollen Querfahrt und wächst zwischen
  // easeFrom und easeTo (s nach dem Drücken) stetig auf die volle. Kurzes Halten ist eine kleine Korrektur, langes ein
  // entschlossener Spurwechsel. Der Lenkwunsch steigt nur (kein Stoß, der wieder abfällt): Die Querbeschleunigung hat
  // einen einzigen weichen Buckel, der Wagen zieht gleichmäßig an, ohne „Ruck, Pause, Ruck“.
  ease: 0.62,
  easeFrom: 0,
  easeTo: 0.26,
  wetSlow: 0.22, // Nässe: so viel langsamere Antwort (Anteil) …
  wetLat: 0.1, // … und so viel weniger Quergeschwindigkeit
  mu: 2.6, // Selbstausrichtung gegen die Kurvendrift (1/s): straff, damit der Wagen in Kurven nicht nach außen schwimmt
  grip: 8, // Haftgrenze trocken (m/s²) für Kurve plus Selbstausrichtung (Sportreifen: +12 % je Stufe)
  gripWet: 5, // nass
  imp: 6, // Abklingen von Stößen (1/s)
  wheelAcc: 9, // so viel Querbeschleunigung (m/s²) zeigt das Lenkrad als vollen Einschlag (Kurvenanteil)
};

/**
 * Lenkempfindlichkeit 0 … 1 (Regler in den Fahreinstellungen): bei 0 lenkt die Taste mit lat der vollen
 * Querfahrt, Aufbau und Gegenlenken laufen mit rate, das Loslassen mit down der Geschwindigkeit, und die Querfahrt ist
 * höchstens ang × Tempo (die Nase dreht höchstens um ≈ ang rad; bei 1 angMax, das die gemessene Abstimmung nie
 * erreicht); bei 1 alles voll.
 * (Bis 16.12.2026 war 0 nur 0,8 und 0,92 – kaum ein Unterschied zu 1.)
 */
export const SENS = { lat: 0.5, rate: 0.55, down: 0.75, ang: 0.1, angMax: 0.7 };

/**
 * Rangieren: Bis zum Tempo bis (m/s, der ganze Rückwärtsgang) schlägt der Wagen bei jeder Lenkempfindlichkeit mindestens
 * so weit ein wie in der Mittelstellung sens, ab aus gilt allein der Regler, dazwischen geht es stetig über. Der Regler
 * beruhigt den Blick in Fahrt; im Schritttempo nahm er dem Wagen den Wendekreis: Ganz links kam er auf 10 m Weg nur 1 m
 * zur Seite, und wer Nase an Nase vor dem Gegenverkehr stand, musste 24 m zurücksetzen, um neben ihn zu kommen (Besitzer,
 * 24.12.2026: „Wenn ich gerade zurücksetze und nach rechts lenke, komme ich nicht mehr auf die richtige Spur“).
 * Damit der Blick dabei so ruhig bleibt, wie der Regler es verspricht, dreht das Lenkrad ganz links um den Anteil ruhe
 * langsamer in diesen größeren Einschlag und zurück.
 */
export const RANGIEREN = { sens: 0.5, bis: 16 / 3.6, aus: 30 / 3.6, ruhe: 0.5 };

/** Kurvenhilfe: welcher Anteil der Kurve von selbst gefahren wird. */
export const CURVE_ASSIST = { aus: 0, sanft: 0.5, stark: 0.85 };

/**
 * Spurhalteassistent (nur freihändig, nach einer kurzen Pause, weich anfahrend). Er schaut, wo der Wagen ohne Lenken
 * zum Stehen käme: Liegt das in der Totzone um eine Spurmitte (dead, m), bleibt der Wagen dort – Tipps zum
 * Feinpositionieren werden nie zurückgenommen. Liegt es weiter daneben, führt er ihn ganz in die Mitte dieser Spur:
 * gemächlich nach einer Pause (pause s; höchstens max m/s, Anfahren und Verzögern mit acc m/s², am Ende gain 1/s),
 * und zügig, wenn der Wagen sonst auf der Linie zwischen zwei Spuren stünde (weiter als far m daneben; far…-Werte):
 * Wer mitten im Spurwechsel loslässt, wird nicht dort stehen gelassen. In Kurven tritt er zurück – dort lenkt der
 * Spieler, die Kurvenhilfe nimmt ihm nur einen Teil ab.
 */
export const LANE_ASSIST = {
  aus: null,
  sanft: { dead: 0.7, pause: 0.25, max: 1.5, acc: 3, gain: 7, far: 0.9, farPause: 0.1, farMax: 2.4, farAcc: 5 },
  an: { dead: 0.2, pause: 0.3, max: 1, acc: 1.2, gain: 5.5, far: 0.9, farPause: 0.1, farMax: 2.4, farAcc: 5 },
};

/** Weiche Begrenzung auf ±A: bis 75 % unverändert, darüber stetig (ohne Knick) in die Sättigung. */
export function softclip(a, A) {
  const k = 0.75 * A;
  const m = Math.abs(a);
  if (m <= k) return a;
  const r = A - k;
  return Math.sign(a) * (k + r * Math.tanh((m - k) / r));
}

/** Im Ort wendiger: Faktor auf die Querfahrt bei Tempo v (m/s), 1 + agile bis agileTo, ab calmFrom 1. */
export function agileSteer(v) {
  const S = STEER;
  return 1 + S.agile * (1 - smooth(S.agileTo, S.calmFrom, v));
}

/** Schnell ruhiger: so weit wachsen gehaltene Tasten und der Stick bei Tempo v (m/s), 1 bis calmFrom, ab calmTo 1 − calm. */
export function calmSteer(v) {
  const S = STEER;
  return 1 - S.calm * smooth(S.calmFrom, S.calmTo, v);
}

/** Lenkung je nach Tempo v (m/s): volle Querfahrt gehalten, relativ zu 100 km/h (Anzeige und Prüfstand). */
export function speedSteer(v) {
  return agileSteer(v) * calmSteer(v);
}

/** Geschwindigkeit (1/s), mit der ein Glied von cur auf target zuläuft. */
function rate(target, cur, P) {
  if (target * cur < 0) return P.rev;
  return Math.abs(target) >= Math.abs(cur) ? P.up : P.down;
}

/** Höchste Querfahrt (m/s) bei Tempo v und Lenkempfindlichkeit sens; voll: die ungebremste (sens 1). */
function querfahrt(voll, v, sens) {
  // langsam (Landstraße, Ort, Baustelle) dreht die Nase nicht weiter als SENS.ang (Querfahrt zu Tempo): Bei 50 km/h ließ
  // die volle Querfahrt den Blick um 20° herumschwenken („ruckelt bei niedriger Geschwindigkeit sehr“)
  return Math.min(voll * (SENS.lat + (1 - SENS.lat) * sens), Math.max(0.5, v) * (SENS.ang + (SENS.angMax - SENS.ang) * sens));
}

/**
 * Wirksame Lenk-Kennwerte für Tempo, Nässe, Reifen-Upgrade, Sportfahrwerk und Lenkempfindlichkeit.
 * @param {object} out wird befüllt und zurückgegeben (keine Speicheranforderung pro Teilschritt)
 * @param {{v:number, wet:number, latMul:number, sens:number, wetGrip:number, grip?:number, firm?:number}} q grip:
 *   Faktor auf die Haftgrenze (Sportreifen), firm: Stufe des Sportfahrwerks (0 … 2: straffer in Kurven; Wanken und
 *   Kameras macht es in src/game/chassis.js straffer)
 */
export function steerParams(out, q) {
  const wet = Math.min(1, Math.max(0, q.wet || 0));
  // Reifen-Upgrade nimmt einen Teil des Nässe-Nachteils weg (wetGrip 0,66 … 1)
  const wetK = wet * (1 - Math.min(1, Math.max(0, ((q.wetGrip ?? 0.66) - 0.66) / 0.34)) * 0.5);
  const sens = q.sens ?? 1;
  const slow = 1 - STEER.wetSlow * wetK;
  const low = Math.min(1, Math.max(0, q.v / STEER.vFull));
  // Lenkempfindlichkeit (Besitzer, 16.12.2026: „kann auf der Tastatur gerne noch etwas runter“): ganz links lenkt
  // ein Tastendruck nur halb so weit zur Seite und baut sich gut halb so schnell auf – der Blick schwenkt ruhig statt
  // ruckartig. Ganz rechts (1) bleibt alles wie gemessen und abgestimmt.
  let sr = SENS.rate + (1 - SENS.rate) * sens;
  let sd = SENS.down + (1 - SENS.down) * sens;
  const voll = STEER.vLat * (q.latMul || 1) * (1 - STEER.wetLat * wetK) * low * agileSteer(q.v);
  out.vq = querfahrt(voll, q.v, sens);
  // beim Rangieren mindestens wie in der Mittelstellung (RANGIEREN)
  const R = RANGIEREN;
  if (sens < R.sens && q.v < R.aus) {
    const w = 1 - smooth(R.bis, R.aus, q.v);
    out.vq += (querfahrt(voll, q.v, R.sens) - out.vq) * w;
    const k = 1 - R.ruhe * w * (1 - sens / R.sens);
    sr *= k;
    sd *= k;
  }
  out.calm = calmSteer(q.v);
  out.up = STEER.up * slow * sr;
  out.down = STEER.down * slow * sd;
  out.slow = slow;
  out.rev = STEER.rev * slow * sr;
  out.mu = STEER.mu * (1 + 0.2 * (q.firm || 0));
  out.grip = (STEER.grip + (STEER.gripWet - STEER.grip) * wetK) * (q.grip || 1);
  return out;
}

/**
 * Ein Teilschritt der Querdynamik (rein). s: { x, u1, u, vs, vc, vi } wird fortgeschrieben, dazu s.as (Beschleunigung des
 * Spieler-Anteils), s.ac (Querbeschleunigung der Reifen für die Kurve, Welt) und s.over (wie weit über der Haftgrenze).
 * @param {object} s Zustand
 * @param {number} d Lenkwunsch −1 … 1 (Tasten, Stick, Assistenten)
 * @param {object} P aus steerParams()
 * @param {{v:number, kappa:number, assist:number}} env Tempo (m/s), Krümmung (1/m, > 0 links), Kurvenhilfe 0 … 1
 * @param {number} h Schrittweite (s)
 */
export function lateralStep(s, d, P, env, h) {
  const a0 = s.u1;
  s.u1 = d + (a0 - d) * Math.exp(-rate(d, a0, P) * h);
  const u0 = s.u;
  s.u = s.u1 + (u0 - s.u1) * Math.exp(-rate(s.u1, u0, P) * h);
  // Kurve: was die Reifen gegen die Fliehkraft leisten sollen (Kurvenhilfe plus Selbstausrichtung)
  const vk = env.v * env.v * env.kappa;
  const want = -env.assist * vk - P.mu * s.vc;
  const tgt = s.u * P.vq;
  const v0 = s.vs;
  let vs = tgt + (v0 - tgt) * Math.exp(-rate(tgt, v0, P) * h);
  // An der Haftgrenze lässt sich nicht weiter zur Kurveninnenseite einlenken: Die Reifen sind schon ausgelastet
  // (nach außen geht immer). Unterhalb von 80 % Auslastung merkt man davon nichts.
  if ((vs - v0) * want > 0) vs = v0 + (vs - v0) * (1 - smooth(0.8, 1.05, Math.abs(want) / P.grip));
  s.vs = vs;
  s.as = (vs - v0) / h;
  const ac = softclip(want, P.grip);
  s.ac = ac;
  // Untersteuern: was die Reifen nicht mehr schaffen (0 bis zur Grenze, 1 deutlich darüber)
  s.over = (Math.abs(want) - Math.abs(ac)) / (0.25 * P.grip);
  s.vc += (vk + ac) * h;
  s.vi *= Math.exp(-STEER.imp * h);
  s.x += (s.vs + s.vc + s.vi) * h;
}

/**
 * Wo käme der Wagen zum Stehen (quer), wenn ab jetzt nicht mehr gelenkt würde? Für die Kette aus drei Gliedern mit
 * der Loslass-Geschwindigkeit k ist der Restweg genau (vs + vq·(u + u1)) / k; Kurvendrift und Stoß laufen etwas weiter.
 */
export function stopPoint(s, P) {
  return s.x + (s.vs + P.vq * (s.u + s.u1)) / P.down + s.vc * (3 / P.down) + s.vi / STEER.imp;
}

/**
 * Lenkwunsch aus Tasten, Stick/Touch, Spurwechsel per Tipp und Spurhalteassistent. Läuft in den Teilschritten der
 * Querdynamik mit (Simulationszeit t in Sekunden).
 */
export class SteerControl {
  constructor() {
    this.reset();
  }

  reset() {
    this.key = 0; // Tastenrichtung, wie gedrückt (zuletzt gedrückte gewinnt, siehe Input)
    this.held = 0; // wirksame Tastenrichtung (mit Mindestdauer eines Tipps)
    this.pressT = -1e9; // Zeitpunkt des letzten Drückens
    this.gainT = -1e9; // ab hier zählt der sanfte Anfang (keyGain); beim Wieder-Drücken fortgesetzt, siehe setKey
    this.slow = 1; // zuletzt wirksame Nässe-Verlangsamung (für keyGainAge)
    this.calm = 1; // zuletzt wirksame Beruhigung bei hohem Tempo (STEER.calm, für keyGainAge)
    this.calmAnalog = true; // gilt sie auch für den stufenlosen Wert? (nur für die Hand des Spielers, Player.update)
    this.pressX = 0; // Lage beim Drücken (Ziel eines Spurwechsels per Tipp)
    this.holdUntil = -1e9; // ein kurzer Tipp wirkt bis hierhin
    this.chain = null; // laufender Spurwechsel, an den ein weiterer Tipp anschließt
    this.analog = 0; // Stick oder Touch-Zug −1 … 1
    this.free = 0; // seit wann freihändig (s)
    this.centring = 0; // Spurhalteassistent führt gerade in die Spurmitte (1 gemächlich, 2 zügig) …
    this.pull = 0; // … mit dieser Quergeschwindigkeit (m/s)
    this.lv0 = undefined; // Querfahrt der Spuren im letzten Teilschritt (für lvVor, siehe command)
    this.lvVor = 0;
    this.lc = null; // Spurwechsel per Tipp: { to, from, dir }
    this.lcDone = 0;
    this.presses = 0; // gezählte Tastendrücke (für den Bot und die Statistik)
  }

  /** Der Browser hat den Druck abgebrochen. Kein Tipp und kein Nachlenken bis zur Mindestdauer.
   * Ein schon vorher beauftragter Spurwechsel und der Spurhalteassistent fahren weiter. */
  cancelPress() {
    this.key = this.held = 0;
    this.holdUntil = -1e9;
    this.chain = null;
  }

  /**
   * Tastenrichtung ändert sich zur Zeit t (Simulationszeit). opts: { tip, lanes } – Spurwechsel per Tipp an?
   */
  setKey(dir, t, st, opts) {
    if (dir === this.key) return;
    const prev = this.key;
    this.key = dir;
    if (dir !== 0) {
      this.presses++;
      this.pressT = t;
      // Lenkt der Wagen noch in diese Richtung (kurz losgelassen), geht es dort weiter, wo das Lenkrad steht
      this.gainT = Math.sign(st.u) === dir ? t - keyGainAge(Math.abs(st.u), this.slow, this.calm) : t;
      this.pressX = st.x;
      this.holdUntil = t + STEER.tapMin;
      this.held = dir;
      this.chain = null;
      if (this.lc && dir === -this.lc.dir) {
        // Tipp in die Gegenrichtung bricht einen laufenden Spurwechsel ab: zurück auf die alte Spur
        this.lc = opts.tip || this.lc.swipe ? { to: this.lc.from, from: this.lc.to, dir, back: true } : null;
        this.cancelT = t;
      } else if (this.lc && opts.tip) {
        // noch ein Tipp in dieselbe Richtung: eine Spur weiter (der Spurwechsel läuft so lange weiter)
        this.chain = this.lc;
      } else this.lc = null;
      return;
    }
    // losgelassen: kurzer Tipp → bis zur Mindestdauer weiterwirken; im Tipp-Modus wird daraus ein Spurwechsel
    const dur = t - this.pressT;
    if (opts.tip && dur <= TIP.window && prev !== 0) {
      if (this.lc && this.lc.back && this.cancelT === this.pressT) {
        // der Abbruch-Tipp selbst: Ziel steht schon fest
        this.held = 0;
        this.holdUntil = -1e9;
        return;
      }
      const base = this.chain ? this.chain.to : this.pressX;
      const to = nextLane(opts.lanes, base, prev);
      if (to !== null) {
        this.lc = { to, from: this.chain ? this.chain.from : nearestLane(opts.lanes, this.pressX), dir: prev, back: false };
        this.chain = null;
        this.held = 0;
        this.holdUntil = -1e9;
        return;
      }
    }
    this.chain = null;
    if (t >= this.holdUntil) this.held = 0;
  }

  /** Spurwechsel auf Wunsch (Wischen): eine Spur in Richtung dir; in die Gegenrichtung zurück auf die alte Spur. */
  requestLane(dir, st, opts) {
    if (this.lc && dir === -this.lc.dir) {
      this.lc = { to: this.lc.from, from: this.lc.to, dir, back: true, swipe: true };
      return true;
    }
    const to = nextLane(opts.lanes, this.lc ? this.lc.to : st.x, dir);
    if (to === null) return false;
    this.lc = { to, from: this.lc ? this.lc.from : nearestLane(opts.lanes, st.x), dir, back: false, swipe: true };
    this.free = 0;
    return true;
  }

  /**
   * Lenkwunsch für den nächsten Teilschritt.
   * @param {number} t Simulationszeit
   * @param {object} st Zustand der Querdynamik (x, u1, u, vs, vc, vi)
   * @param {object} P steerParams
   * @param {{tip:boolean, lanes:number[], assist:object|null, vk:number, h:number, laneV?:number}} opts laneV: so schnell
   *   wandern die Spuren gerade quer (m/s; Verschwenkung der Baustelle, sonst 0)
   */
  command(t, st, P, opts) {
    if (this.held !== 0 && this.key === 0 && t >= this.holdUntil) this.held = 0;
    // wandern die Spuren quer, wandert ein laufender Spurwechsel mit ihnen: Ziel und alte Spur bleiben Spurmitten
    // (Audit 9, Befund FP1, 16.12.2026)
    const lv = opts.laneV || 0;
    if (this.lc && lv) {
      this.lc.to += lv * opts.h;
      this.lc.from += lv * opts.h;
    }
    // gibt es die Zielspur nicht mehr (die Ausfahrt ist genommen, die Baustelle sperrt sie, das Autobahnende drängt
    // die Spuren zusammen), ist der Spurwechsel vorbei: Der Spurhalteassistent führt in eine Spur, die es gibt. (Audit
    // 11 R50-F1: Wer 2 bis 6 m vor der Gabelung nach links wischte, fuhr auf der Rampe 12 s lang freihändig an der
    // Leitplanke entlang – 22 Schrammen –, die Zielspur der Autobahn neben sich, und erreichte sie erst dahinter)
    if (this.lc && !laneNear(opts.lanes, this.lc.to)) {
      this.lc = null;
      this.chain = null;
    }
    // Querfahrt, mit der Assistent und Spurwechsel der wandernden Spur folgen: um die Verzögerung der drei Glieder
    // (je 1/up beim Zunehmen, 1/down beim Abnehmen) vorausgeschätzt. Sonst hinkt der Wagen ihr nach – bei kleiner
    // Lenkempfindlichkeit (langsamere Glieder) bis 0,36 m neben der Mitte der Gassenspur (Code-Audit 10, W4)
    const la = lv && this.lv0 !== undefined ? (lv - this.lv0) / opts.h : 0;
    this.lv0 = lv;
    this.lvVor = lv + (la * 3) / (la * lv >= 0 ? P.up : P.down);
    this.slow = P.slow;
    this.calm = P.calm ?? 1;
    let d = this.held * keyGain(t - this.gainT, P.slow, this.calm);
    if (d === 0 && this.analog !== 0) d = this.analog * (this.calmAnalog ? this.calm : 1);
    if (d !== 0) {
      this.free = 0;
      this.centring = 0;
      // wer frei lenkt (halten, Stick), beendet einen Spurwechsel per Tipp
      if (this.key !== 0 && t - this.pressT > TIP.window) {
        this.lc = null;
        this.chain = null;
      }
      if (this.analog !== 0 && this.key === 0) this.lc = null;
      if (!this.lc) return d;
    }
    if (this.lc) return this.laneChange(st, P, opts);
    this.free += opts.h;
    const A = opts.assist;
    const curve = A ? 1 - smooth(0.2, 0.8, Math.abs(opts.vk)) : 0;
    if (curve <= 0 || !opts.lanes.length) {
      this.centring = 0;
      return 0;
    }
    // Ziel: die Spur, in der der Wagen ohne Lenken zum Stehen käme. Wandern die Spuren quer (Verschwenkung der
    // Baustelle), gilt das relativ zu ihnen, und der Assistent fährt mit ihnen mit (ff; in Kurven zurückgenommen wie er
    // selbst): Ohne das lief er der wandernden Spur mit seiner Totzone hinterher, und die Baken schoben den Wagen
    // (Audit 9, Befund FP1, 16.12.2026)
    const vl = lv * curve;
    const ff = vl !== 0 && P.vq > 0.05 ? (this.lvVor * curve) / P.vq : 0;
    const sp = stopPoint(st, P) - (3 * vl) / P.down;
    const e = nearestLane(opts.lanes, sp) - sp;
    if (!this.centring) {
      if (Math.abs(e) <= A.dead) return ff;
      this.centring = Math.abs(e) > A.far ? 2 : 1;
      this.pull = 0;
    }
    if (Math.abs(e) < 0.01 && Math.abs(st.vs + st.vc + st.vi - vl) < 0.05) {
      this.centring = 0;
      return ff;
    }
    const far = this.centring === 2;
    if (this.free < (far ? A.farPause : A.pause)) return ff;
    // Zuggeschwindigkeit: höchstens max, zum Ziel hin verzögert, ganz am Ende proportional; sie ändert sich höchstens
    // mit acc (weiches Anfahren ohne Ruck)
    const acc = far ? A.farAcc : A.acc;
    const m = Math.abs(e);
    const want = Math.sign(e) * Math.min(far ? A.farMax : A.max, m * A.gain, Math.sqrt(2 * acc * m)) * curve;
    const dv = acc * opts.h;
    this.pull += Math.max(-dv, Math.min(dv, want - this.pull));
    return P.vq > 0.05 ? Math.max(-1, Math.min(1, (this.pull + this.lvVor * curve) / P.vq)) : 0;
  }

  /**
   * Spurwechsel per Tipp: volle Querfahrt, bis der Haltepunkt die Zielspur erreicht, dann sanft hinein. Wandert die
   * Zielspur quer (opts.laneV, Verschwenkung der Baustelle), relativ zu ihr und mit ihrer Querfahrt.
   */
  laneChange(st, P, opts) {
    const lc = this.lc;
    const vl = opts.laneV || 0;
    const q = Math.max(P.vq, 0.5);
    const e = lc.to - (stopPoint(st, P) - (3 * vl) / P.down);
    const vx = st.vs + st.vc + st.vi - vl;
    if (Math.abs(lc.to - st.x) < 0.04 && Math.abs(vx) < 0.12) {
      this.lc = null;
      this.lcDone++;
      return 0;
    }
    const B = TIP.boost;
    const v = Math.max(-B, Math.min(B, (e * TIP.gain) / q));
    // gegen die Kurvendrift: im Ziel steht der Wagen, die Drift setzt erst nach dem Spurwechsel wieder ein
    return Math.max(-B, Math.min(B, v - st.vc / q + (this.lvVor ?? vl) / q));
  }
}

/**
 * Spurwechsel per Tipp: so lange darf ein Tastendruck dauern (s), Verstärkung des Einparkens (1/m) und wie viel
 * schneller als beim Halten der Wagen dabei quer fahren darf (eine Spur in gut 0,8 s).
 */
export const TIP = { window: 0.2, gain: 9, boost: 1.3 };

/**
 * Wie stark eine gehaltene Taste lenkt, tau Sekunden nach dem Drücken: erst sanft (ease), dann stetig bis voll.
 * slow < 1 (Nässe): der Übergang zur vollen Querfahrt dauert so viel länger wie die Antwort der Glieder.
 */
export function keyGain(tau, slow = 1, top = 1) {
  return STEER.ease + (Math.max(STEER.ease, top) - STEER.ease) * smooth(STEER.easeFrom, STEER.easeTo, tau * slow);
}

/**
 * Umkehrung von keyGain: Wie lange müsste die Taste schon gehalten sein, damit sie mit g lenkt? Wer während eines
 * Lenkvorgangs kurz loslässt und wieder drückt, lenkt dort weiter, wo das Lenkrad gerade steht – der sanfte Anfang
 * beginnt nicht von vorn (sonst bräche die Querfahrt mitten im Spurwechsel ein).
 */
export function keyGainAge(g, slow = 1, top = 1) {
  const s = (g - STEER.ease) / (Math.max(STEER.ease + 1e-6, top) - STEER.ease);
  if (!(s > 0)) return 0;
  // smoothstep umkehren: 3x² − 2x³ = s  ⇔  x = ½ − sin(asin(1 − 2s) / 3)
  const x = s >= 1 ? 1 : 0.5 - Math.sin(Math.asin(1 - 2 * s) / 3);
  return (STEER.easeFrom + x * (STEER.easeTo - STEER.easeFrom)) / slow;
}

function smooth(a, b, v) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export function nearestLane(lanes, x) {
  let best = lanes[0];
  for (const c of lanes) if (Math.abs(c - x) < Math.abs(best - x)) best = c;
  return best;
}

/** Liegt eine der Spurmitten höchstens 0,5 m von x? (Die Zielspur eines Spurwechsels gibt es noch.) */
export function laneNear(lanes, x) {
  for (const c of lanes) if (Math.abs(c - x) <= 0.5) return true;
  return false;
}

/** Nächste Spurmitte in Richtung dir, mindestens 0,9 m entfernt (sonst wäre es nur ein Zurechtrücken). */
export function nextLane(lanes, x, dir) {
  let best = null;
  for (const c of lanes) {
    const d = (c - x) * dir;
    if (d > 0.9 && (best === null || d < (best - x) * dir)) best = c;
  }
  return best;
}
