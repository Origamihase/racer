// Die Baustelle auf der Autobahn (der Eigentümer, 27.11.2026: „Eine Baustelle könnte ein Geschicklichkeitsspiel
// werden.“): Die beiden linken Spuren sind gesperrt, Leitbaken führen den Verkehr auf zwei schmalen Spuren rechts
// vorbei, und in der Mitte schwenkt die Gasse einmal nach links hinüber und wieder zurück. Wer sauber durchkommt, ohne
// eine Bake zu streifen, freut den Chat.
//
// Nur Geometrie, ohne Zufall: die Gasse an jeder Stelle u (Meter ab dem Beginn der Verengung), wie sie das Spiel
// (Grenzen des Wagens), der Verkehr (gesperrte Spuren, Versatz) und die Szenerie (Baken) gleich sehen.
import { ROAD } from '../textures.js';

/**
 * Abschnitte der Baustelle (Meter): taper Verengung von links, a gerade, shift Verschwenkung nach links, mid
 * verschwenkt, back zurück, b gerade, out Ende der Sperrung. left/right: Ränder der Gasse auf den rechten Spuren
 * (x ohne Verschwenkung), by: so weit schwenkt sie in der Mitte nach links (eine Spurbreite).
 */
export const BAU = {
  taper: 120, a: 110, shift: 110, mid: 120, back: 110, b: 100, out: 100,
  left: 0.2, right: 7.2, edge: -7.5, roadRight: 7.5, by: ROAD.laneWidth,
  // Abstand der Baken: in Verengung und Verschwenkung dichter
  gap: { bend: 9, straight: 16 },
};
const ss = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const U1 = BAU.taper;
const U2 = U1 + BAU.a;
const U3 = U2 + BAU.shift;
const U4 = U3 + BAU.mid;
const U5 = U4 + BAU.back;
const U6 = U5 + BAU.b;
/** Gesamtlänge der Baustelle (Meter). */
export const BAU_LEN = U6 + BAU.out;

/** Verschwenkung bei u (0 oder −by, dazwischen weich). */
export function bauShift(u) {
  if (u < U2 || u > U5) return 0;
  if (u < U3) return -BAU.by * ss((u - U2) / BAU.shift);
  if (u <= U4) return -BAU.by;
  return -BAU.by * (1 - ss((u - U4) / BAU.back));
}

/** Linker Rand der Gasse ohne Verschwenkung (−Infinity: alles offen). */
export function bauLeftLogical(u) {
  if (u < 0 || u > BAU_LEN) return -Infinity;
  if (u < U1) return BAU.edge + (BAU.left - BAU.edge) * ss(u / BAU.taper);
  if (u <= U6) return BAU.left;
  return BAU.left + (BAU.edge - BAU.left) * ss((u - U6) / BAU.out);
}

/** Rechter Rand der Gasse ohne Verschwenkung (Infinity: die Fahrbahn bis zum Rand). */
export function bauRightLogical(u) {
  if (u < 0 || u > BAU_LEN) return Infinity;
  if (u < U1) return BAU.roadRight + (BAU.right - BAU.roadRight) * ss(u / BAU.taper);
  if (u <= U6) return BAU.right;
  return BAU.right + (BAU.roadRight - BAU.right) * ss((u - U6) / BAU.out);
}

/** Die Gasse bei u, wie man sie sieht: { left, right } in x der Fahrbahn (null außerhalb der Baustelle). */
export function bauGasse(u, out = { left: 0, right: 0 }) {
  if (u < 0 || u > BAU_LEN) return null;
  const sh = bauShift(u);
  out.left = bauLeftLogical(u) + sh;
  out.right = bauRightLogical(u) + sh;
  return out;
}

/** Liegt u in einer Biegung der Gasse (Verengung, Verschwenkung, Ende)? Dort stehen die Baken dichter. */
export function bauBend(u) {
  return u < U1 || (u > U2 && u < U3) || (u > U4 && u < U5) || u > U6;
}

/**
 * Wo die Baken stehen (u, x), von u0 bis u1 (Meter ab Beginn): links an der Gasse von Anfang bis Ende, rechts nur,
 * wo die Gasse schmaler ist als die Fahrbahn. Ohne Zufall: dieselbe Baustelle sieht immer gleich aus.
 */
export function bakenBetween(u0, u1) {
  const out = [];
  const g = { left: 0, right: 0 };
  let u = 0;
  while (u <= BAU_LEN) {
    if (u >= u0 && u < u1) {
      bauGasse(u, g);
      out.push({ u, x: g.left - 0.18, side: -1 });
      if (g.right < BAU.roadRight - 0.15) out.push({ u, x: g.right + 0.18, side: 1 });
    }
    u += bauBend(u) ? BAU.gap.bend : BAU.gap.straight;
  }
  return out;
}

/** Ist diese Spur (0 … 3, logisch, ohne Verschwenkung) bei u gesperrt? */
export function bauLaneClosed(lane, u) {
  const c = ROAD.laneCenter(lane);
  return c < bauLeftLogical(u) + 0.6 || c > bauRightLogical(u) - 0.6;
}

/**
 * Gelbe Markierung der Baustelle (der Eigentümer, 28.11.2026: „Bei Baustellen fehlt die gelbe Fahrbahnmarkierung“),
 * wie in einer deutschen Autobahnbaustelle: Gelb gilt, die weißen Linien bleiben darunter sichtbar. Je eine
 * durchgezogene gelbe Fahrbahnbegrenzung an beiden Rändern der Gasse (links neben den Baken, rechts vor dem
 * Standstreifen bzw. den rechten Baken) und dazwischen eine gelbe Leitlinie zwischen den beiden schmalen Spuren.
 * edge: Abstand der Randlinien (Mitte) vom Rand der Gasse, w/wMid: Breite der Linien, mid: die Leitlinie liegt über
 * der weißen zwischen Spur 2 und 3 (x ohne Verschwenkung), dash/period/at: 6 m Strich, 12 m Lücke wie die weißen
 * (textures.js, roadTexture: ein weißer Strich liegt bei s mod 18 = 11,9 … 17,9), etwas länger, damit jeder gelbe
 * Strich in den geraden Stücken einen weißen ganz zudeckt, step: auf so viele Meter genau wird der Beginn der
 * Baustelle dafür gerundet (ein Bauteil je Rundung), piece: so lang ist ein Stück höchstens (die Straße biegt sich
 * dazwischen nicht).
 */
export const GELB = { edge: 0.12, w: 0.15, wMid: 0.19, mid: ROAD.laneWidth, dash: 6.5, period: 18, at: 11.65, step: 0.25, piece: 3 };

/** Die Leitlinie: von hier (Ende der Verengung) bis hier (Beginn des Endes der Sperrung). */
const MID_FROM = U1;
const MID_TO = U6;

/** Lage des Strichmusters für eine Baustelle, die bei s0 beginnt: s0 mod period, auf GELB.step gerundet. */
export function gelbPhase(s0) {
  const q = Math.round((((s0 % GELB.period) + GELB.period) % GELB.period) / GELB.step) * GELB.step;
  return q >= GELB.period ? 0 : q;
}

/** Ein Linienzug von u0 bis u1 (x(u)) in kurzen Stücken { ua, xa, ub, xb, w } nach out. */
function pieces(out, u0, u1, x, w) {
  for (let u = u0; u < u1 - 1e-6; u += GELB.piece) {
    const ub = Math.min(u1, u + GELB.piece);
    out.push({ ua: u, xa: x(u), ub, xb: x(ub), w });
  }
}

/**
 * Die beiden gelben Randlinien zwischen u0 und u1 (Meter ab Beginn) als kurze Stücke { ua, xa, ub, xb, w }: von
 * (ua, xa) nach (ub, xb), w breit. Ohne Zufall, jedes 100-m-Stück jeder Baustelle sieht gleich aus.
 */
export function gelbRand(u0, u1) {
  const out = [];
  const a = Math.max(0, u0);
  const b = Math.min(BAU_LEN, u1);
  const g = { left: 0, right: 0 };
  pieces(out, a, b, (u) => bauGasse(u, g).left + GELB.edge, GELB.w);
  pieces(out, a, b, (u) => bauGasse(u, g).right - GELB.edge, GELB.w);
  return out;
}

/**
 * Die gelbe Leitlinie zwischen u0 und u1, Stücke wie bei gelbRand. phase (gelbPhase): Lage des Beginns im weißen
 * Strichmuster, damit die gelben Striche auf den weißen liegen.
 */
export function gelbLeit(u0, u1, phase) {
  const out = [];
  const a = Math.max(MID_FROM, u0);
  const b = Math.min(MID_TO, u1);
  const x = (u) => GELB.mid + bauShift(u);
  // Strich-Anfänge bei u ≡ at − phase (mod period)
  const off = GELB.at - phase;
  for (let d = Math.floor((a - off) / GELB.period) * GELB.period + off; d < b; d += GELB.period) {
    const da = Math.max(d, a);
    const db = Math.min(d + GELB.dash, b);
    if (db > da) pieces(out, da, db, x, GELB.wMid);
  }
  return out;
}
