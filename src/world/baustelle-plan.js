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

/**
 * Wie schnell die Gasse bei u quer wandert: Ableitung von bauShift nach u (Meter quer je Meter Fahrt, < 0 nach links).
 * Damit fahren Spurhalteassistent und Spurwechsel per Tipp mit der Verschwenkung mit (Baustelle.update, Player).
 */
export function bauShiftRate(u) {
  if (u <= U2 || u >= U5 || (u >= U3 && u <= U4)) return 0;
  if (u < U3) return (-BAU.by * dss((u - U2) / BAU.shift)) / BAU.shift;
  return (BAU.by * dss((u - U4) / BAU.back)) / BAU.back;
}
// (Ableitung von ss)
const dss = (t) => (t <= 0 || t >= 1 ? 0 : 6 * t * (1 - t));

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
  // Über alle Stücke zählen. Ein Neubeginn bei 100 m ließe das Lauflicht dort zurückspringen.
  const anzahl = Math.ceil(BAU.taper / BAU.gap.bend);
  let u = 0, nr = 0;
  while (u <= BAU_LEN) {
    if (u >= u0 && u < u1) {
      bauGasse(u, g);
      const phase = u < BAU.taper ? nr / anzahl : (nr % 2) / 2;
      out.push({ u, x: g.left - 0.18, side: -1, phase });
      if (g.right < BAU.roadRight - 0.15) out.push({ u, x: g.right + 0.18, side: 1, phase });
    }
    nr++;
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
 * Markierung der Baustelle (der Eigentümer, 28.11.2026: „Bei Baustellen fehlt die gelbe Fahrbahnmarkierung“ und
 * „Bitte passe es dem entsprechenden Land an. Nicht jedes Land soll eine deutsche Autobahn bekommen.“): Je eine
 * durchgezogene Fahrbahnbegrenzung an beiden Rändern der Gasse (links neben den Baken, rechts vor dem Standstreifen
 * bzw. den rechten Baken) und dazwischen eine Leitlinie zwischen den beiden schmalen Spuren – in Farbe und Umgang
 * mit den alten weißen Linien so, wie es das Land der Autobahn macht (bauStil).
 * edge: Abstand der Randlinien (Mitte) vom Rand der Gasse, w/wMid: Breite der Linien, mid: die Leitlinie liegt über
 * der weißen zwischen Spur 2 und 3 (x ohne Verschwenkung), dash/period/at: 6 m Strich, 12 m Lücke wie die weißen
 * (textures.js, roadTexture: ein weißer Strich liegt bei s mod 18 = 11,9 … 17,9), etwas länger, damit jeder neue
 * Strich in den geraden Stücken einen weißen ganz zudeckt, step: auf so viele Meter genau wird der Beginn der
 * Baustelle dafür gerundet (ein Bauteil je Rundung), piece: so lang ist ein Stück höchstens (die Straße biegt sich
 * dazwischen nicht), old: x der alten weißen Leitlinien (zugedeckt, wo das Land sie abklebt oder abfräst), wOld:
 * so breit deckt das Klebeband bzw. die Frässpur sie zu, oldEdge/wEdge: dasselbe für die alte rechte
 * Fahrbahnbegrenzung (30 cm bei 7,5 … 7,8 m), wo die Gasse schmaler ist (sonst läge neben der neuen eine zweite).
 */
export const GELB = {
  edge: 0.12, w: 0.15, wMid: 0.19, mid: ROAD.laneWidth, dash: 6.5, period: 18, at: 11.65, step: 0.25, piece: 3,
  old: [-ROAD.laneWidth, 0, ROAD.laneWidth], wOld: 0.24, oldEdge: 7.65, wEdge: 0.34,
};

/** Farben der Markierung (sRGB): Baustellengelb, Orange (Österreich, Schweiz, Tschechien, Ontario), Weiß, schwarzes
 * Abdeckband, Frässpur (etwas dunkler als der Asphalt). */
export const BAU_FARBE = { gelb: '#f6be12', orange: '#f57a1c', weiss: '#f2f1ea', band: '#2a2a2d', fraese: '#5f5d59' };

/**
 * Wie markiert das Land cc eine Baustelle? { left, mid, right }: Farben der neuen Linien, cover: was mit den alten
 * weißen Leitlinien geschieht (null: bleiben sichtbar, die neue Farbe gilt · 'band': schwarz abgeklebt · 'fraese':
 * abgefräst, eine dunkle Spur bleibt). Belegt: Deutschland (gelb, Weiß bleibt), Österreich (BoMaVO § 2: vorübergehende
 * Markierungen orange), Schweden (TRVK Apv: gelb, alte Markierung abgedeckt oder entfernt), Dänemark (gelb, Weiß darf
 * bleiben, wenn Gelb es klar aufhebt), Großbritannien (neue weiße Linien, die alten schwarz abgeklebt), USA (MUTCD:
 * gewohnte Farben, links Gelb, Widersprüchliches entfernt), Schweiz und Kanada/Ontario (orange). Die übrigen nach der
 * Gepflogenheit der Nachbarn (Gelb in fast ganz Europa); unbekannte Länder bekommen Gelb über Weiß.
 */
const STIL = {
  gelb: { left: 'gelb', mid: 'gelb', right: 'gelb', cover: null },
  gelbDeckt: { left: 'gelb', mid: 'gelb', right: 'gelb', cover: 'band' },
  orange: { left: 'orange', mid: 'orange', right: 'orange', cover: null },
  weiss: { left: 'weiss', mid: 'weiss', right: 'weiss', cover: 'band' },
  amerika: { left: 'gelb', mid: 'weiss', right: 'weiss', cover: 'fraese' },
  japan: { left: 'weiss', mid: 'weiss', right: 'weiss', cover: 'fraese' },
};
const LAND_STIL = {
  AT: 'orange', CH: 'orange', LI: 'orange', CZ: 'orange', CA: 'orange', LT: 'orange',
  SE: 'gelbDeckt', NO: 'gelbDeckt', FI: 'gelbDeckt',
  GB: 'weiss', IE: 'weiss', MT: 'weiss',
  US: 'amerika', MX: 'amerika',
  JP: 'japan',
};
/**
 * Leitgeräte und Warnschild der Baustelle je Land (der Eigentümer, 29.11.2026, über das Projekt: auch Leitbaken,
 * Fässer und Warnschilder sollen zum Land passen). geraet: 'bake' (rot-weiße Leitbake, Kontinentaleuropa),
 * 'kegel' (Leitkegel mit weißem Band: Großbritannien, Irland, Malta, Japan), 'fass' (orange-weiß gestreifte Fässer:
 * USA, Kanada, Mexiko). schild: 'dreieck' (weißes Dreieck mit rotem Rand, Zeichen 123 und seine Geschwister),
 * 'dreieckGelb' (dasselbe auf gelbem Grund: Skandinavien, Polen, Tschechien, Italien, Spanien, Baltikum), 'gb'
 * (Dreieck mit dem Zusatz „Roadworks“), 'usText' (orange Raute „ROAD WORK AHEAD“, MUTCD W20-1), 'raute' (orange
 * Raute mit dem Arbeiter: Kanada, Mexiko), 'rauteGelb' (gelbe Raute mit dem Arbeiter: Irland, Japan).
 */
const LAND_GERAET = { GB: 'kegel', IE: 'kegel', MT: 'kegel', JP: 'kegel', US: 'fass', CA: 'fass', MX: 'fass' };
const LAND_SCHILD = {
  SE: 'dreieckGelb', NO: 'dreieckGelb', FI: 'dreieckGelb', PL: 'dreieckGelb', CZ: 'dreieckGelb', IT: 'dreieckGelb',
  ES: 'dreieckGelb', LT: 'dreieckGelb', GB: 'gb', MT: 'gb', US: 'usText', CA: 'raute', MX: 'raute', IE: 'rauteGelb',
  JP: 'rauteGelb',
};
/** Leitgerät für das Land cc ('bake' | 'kegel' | 'fass'). */
export function bauGeraet(cc) {
  return LAND_GERAET[cc] || 'bake';
}
/** Warnschild für das Land cc (siehe oben). */
export function bauSchildArt(cc) {
  return LAND_SCHILD[cc] || 'dreieck';
}

/** Name des Stils für das Land cc (Schlüssel für Bauteile und Prüfbilder). */
export function bauStilName(cc) {
  return LAND_STIL[cc] || 'gelb';
}
/** Der Stil (siehe STIL) für das Land cc oder einen Stilnamen. */
export function bauStil(ccOrName) {
  return STIL[ccOrName] || STIL[bauStilName(ccOrName)];
}

/** Die Leitlinie: von hier (Ende der Verengung) bis hier (Beginn des Endes der Sperrung). */
const MID_FROM = U1;
const MID_TO = U6;

/** Lage des Strichmusters für eine Baustelle, die bei s0 beginnt: s0 mod period, auf GELB.step gerundet. */
export function gelbPhase(s0) {
  const q = Math.round((((s0 % GELB.period) + GELB.period) % GELB.period) / GELB.step) * GELB.step;
  return q >= GELB.period ? 0 : q;
}

/** Ein Linienzug von u0 bis u1 (x(u)) in kurzen Stücken { ua, xa, ub, xb, w, col } nach out. */
function pieces(out, u0, u1, x, w, col) {
  for (let u = u0; u < u1 - 1e-6; u += GELB.piece) {
    const ub = Math.min(u1, u + GELB.piece);
    out.push({ ua: u, xa: x(u), ub, xb: x(ub), w, col });
  }
}

/** Striche im weißen Muster (phase wie bei gelbLeit) zwischen a und b: fn(da, db) je Strich. */
function dashes(a, b, phase, fn) {
  const off = GELB.at - phase;
  for (let d = Math.floor((a - off) / GELB.period) * GELB.period + off; d < b; d += GELB.period) {
    const da = Math.max(d, a);
    const db = Math.min(d + GELB.dash, b);
    if (db > da) fn(da, db);
  }
}

/**
 * Die beiden Randlinien zwischen u0 und u1 (Meter ab Beginn) als kurze Stücke { ua, xa, ub, xb, w, col }: von
 * (ua, xa) nach (ub, xb), w breit, in der Farbe col (Schlüssel von BAU_FARBE). stil: bauStil. Ohne Zufall.
 */
export function gelbRand(u0, u1, stil = STIL.gelb) {
  const out = [];
  const a = Math.max(0, u0);
  const b = Math.min(BAU_LEN, u1);
  const g = { left: 0, right: 0 };
  pieces(out, a, b, (u) => bauGasse(u, g).left + GELB.edge, GELB.w, stil.left);
  pieces(out, a, b, (u) => bauGasse(u, g).right - GELB.edge, GELB.w, stil.right);
  return out;
}

/**
 * Die Leitlinie zwischen u0 und u1, Stücke wie bei gelbRand. phase (gelbPhase): Lage des Beginns im weißen
 * Strichmuster, damit die neuen Striche auf den weißen liegen.
 */
export function gelbLeit(u0, u1, phase, stil = STIL.gelb) {
  const out = [];
  const x = (u) => GELB.mid + bauShift(u);
  dashes(Math.max(MID_FROM, u0), Math.min(MID_TO, u1), phase, (da, db) => pieces(out, da, db, x, GELB.wMid, stil.mid));
  return out;
}

/**
 * Wo das Land die alten weißen Leitlinien zudeckt (stil.cover): über jedem ihrer Striche in der ganzen Baustelle ein
 * Stück Band bzw. Frässpur, gerade (die alten Linien schwenken nicht mit). Leer, wo Weiß sichtbar bleibt.
 */
export function gelbDecke(u0, u1, phase, stil = STIL.gelb) {
  const out = [];
  if (!stil.cover) return out;
  const a = Math.max(0, u0);
  const b = Math.min(BAU_LEN, u1);
  for (const x of GELB.old) dashes(a, b, phase, (da, db) => pieces(out, da, db, () => x, GELB.wOld, stil.cover));
  // die alte rechte Begrenzung, wo die neue rechte Randlinie nach innen gerückt ist
  const g = { left: 0, right: 0 };
  let from = null;
  for (let u = a; u <= b + 1e-6; u += 1) {
    const inside = u < b && bauGasse(u, g).right < BAU.roadRight - 0.15;
    if (inside && from === null) from = u;
    if (!inside && from !== null) {
      pieces(out, from, u, () => GELB.oldEdge, GELB.wEdge, stil.cover);
      from = null;
    }
  }
  return out;
}
