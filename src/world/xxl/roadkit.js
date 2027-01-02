// Straßenbaukasten der XXL-Welt: Bänder für Rampe, Auffahrt, Verbindungsfahrbahn, Zubringer, Landstraße,
// Ortsdurchfahrt und Terminal aus den Querschnitten von trip.js (PROFILES), mit weichem Asphalt, runden Markierungen,
// Banketten, Schutzplanken oder Bordsteinen mit Gehweg und weichen Übergängen zwischen den Querschnitten.
//
// Ein Abschnitt wird in Stücke (Pieces, siehe plan.js chunksOf) geteilt. Jedes Stück liegt im Rahmen seines
// Abschnitts. Der Bogen eines Knotenpunkts (die ersten J.cap Meter einer Rampe, die letzten einer Auffahrt) liegt laut
// trip.locate im Rahmen der Autobahn bei x + R(u). Beide Rahmen hängen starr über Trip.offsetLin zusammen; im eigenen
// Rahmen liegt derselbe Punkt also fest bei x + R(u) − offsetLin(u) (curveShift). So sieht der Bogen genau gleich aus,
// bleibt aber stehen, wenn die verlassene Autobahn verschwindet.
// Alle Maße hier sind Abschnittskoordinaten (x wie in trip.js, unsere Spur bei J.L0 = 9).
import * as THREE from 'three';
import { W } from '../../curve.js';
import { J, BETA, R as rampR, taperLen } from '../../game/trip.js';
import { GRASS_RGB, ROAD, asphaltBase, guardrailTexture } from '../../textures.js';
import { mulberry32 } from '../../util.js';
import { ASPHALT, RAIL, RAIL_KANTE, asphaltKorn, pfuetzen, wetAsphalt, wetRail } from '../road.js';
import { LAYER, UNTER_Y, blendGround, feldSchnee, meadowTexture } from './ground.js';
import { STREET, profileOf } from '../kit/layout.js';
import { PAVES } from '../kit/steckbrief.js';
import { TROCKEN_MAX } from '../dach.js';
import { places } from '../../map/graph.js';
import { secLinks } from '../../map/linksverkehr.js';
import { PAVEMENT } from '../kit/street.js';
import { squareOf, squareWeight, kitTown, buchtOf } from './plan.js';
import { chargeOf, kerbAt } from './charge.js';
import { BUCHT, buchtTiefe } from './marktbucht.js';
import { bridgeCuts } from './bridgeplan.js';
import { fieldsOf } from './fieldplan.js';
import { bestandVon, ton } from './flur.js';
import { fieldTexture, streifen } from './fieldtex.js';
import { feldFlaechen } from './feldbau.js';
import { BELAG } from './vorgarten.js';
import { VERGE, VIS } from './querschnitt.js';
import { vorstaedteVon } from './vorstadt.js';
import { nurImBlick } from '../blickfeld.js';

// die sichtbaren Querschnitte stehen in querschnitt.js (darauf baut auch bandplan.js); hier weitergereicht
export { VERGE, VIS };

export const AB_EDGE = 10.5; // Asphaltrand der Autobahn (ROAD.right)
export const AB_RAIL = 11.05; // Schutzplanke der Autobahn (ROAD.right + 0.55)
const VERGE_KEEP = 1.4; // so weit behält das Bankett seinen Ton, dann läuft es bis zur Außenkante in den Boden aus
const VERGE_FADE = 12; // über so viele Meter blendet es an einem freien Abschnittsende aus
/** Bankett der Breite w quer, Meter vom Rand des Asphalts: 2 cm unter ihm, bis zu der Reihe, die seinen Ton behält, Außenkante. */
const bankettReihen = (w) => [0.02, 0.02 - Math.min(VERGE_KEEP, (w + 0.02) * 0.4), -w];
const EXIT_T = 60; // so lang wird aus dem Standstreifen die Rampe (und am Ende der Auffahrt umgekehrt)

// der Standstreifen der Autobahn (Verzögerungs- bzw. Beschleunigungsstreifen) als Querschnitt: Linien wie in der
// Autobahntextur (rechte Fahrbahnbegrenzung 7,5–7,8, äußerer Rand 10,15–10,35), Planke bei AB_RAIL
const SHOULDER = { aL: 7.8, aR: AB_EDGE, eL: 7.65, eR: 10.25, ewL: 0.3, ewR: 0.2, mid: null, rails: true, verge: VERGE, kerb: 0, railOutR: AB_RAIL - AB_EDGE };
// Bordstein und Gehweg der Ortsdurchfahrt haben die Maße des Stadtbaukastens (kit/layout.js STREET), dessen Häuser,
// Laternen und Menschen darauf stehen: Bordstein w mit runder Kante (bevel), Pflasterstreifen bis strip, Plattenweg
// bis pave (dort beginnt die Häuserflucht). garden: Vorgärten dahinter, nur wo noch Platzhalterhäuser stehen.
export const KERB = { h: STREET.top, w: STREET.kerb, bevel: 0.035, strip: STREET.strip, pave: STREET.pave, garden: 2.4 };
const KERB_STRIP_W = KERB.strip - KERB.w; // Breite des Pflasterstreifens hinter dem Bordstein
const PAVE_ROUND = KERB.pave - KERB.w; // Halbmesser, mit dem sich der Gehweg an einem Ortsende zum Bordstein einrundet
const WEITUNG = 2; // auf so vielen Metern weitet sich der Gehweg am Brunnenplatz
const LIPPE = { breit: 0.08, tief: 0.015 }; // so weit reicht der Gehweg unter den Boden daneben, und so viel tiefer liegt er dort
/** Nachbar q hat Bordstein und Gehweg (dort gehen sie ohne Ende weiter). */
const kerbedNb = (q) => !!q && q.kind !== 'ab' && !!VIS[q.profile].kerb;
const RAIL_OUT = 0.45; // Planke so weit neben dem Asphaltrand

// --- Stummel: einmündende kleine Straße links --------------------------------------------------------------------
/** Breite (zwei- bzw. einspurig), Eckausrundung und Länge bis zwischen die Bäume. */
export const STUB = { w2: 6.5, w1: 4.2, R: 6, abbieger: 7, len: 24 };
const stubCache = new WeakMap();
/**
 * Stummel von sec oder null (ENGINE.md 2.6): wo die zweispurige Straße an eine einspurige Rampe stößt (Rampe →
 * Zubringer, Zubringer → Auffahrt), biegt die Gegenspur in eine kleine zweispurige Straße links ab bzw. kommt aus
 * ihr; an der Verbindungsfahrbahn (Rampe → Verbindung) bringt eine einspurige Straße links die linke Spur.
 * {s: Mitte der Mündung, w, two, at: 'start' | 'end', near/far: linker Asphaltrand unserer Straße vor/hinter der
 * Mündung, R, a/b: Mündung samt Ausrundungen, cut: dort springt unser Rand von near auf far, rand: Stützstellen von a
 * bis b (unser Rand und der Stummel teilen sie sich, siehe stubInto), x1: Ende zwischen den Bäumen, wait: x der
 * Wartelinie, inA/inB: ihre Spanne}.
 * Abschnittskoordinaten von sec; prev/next dürfen fehlen, wenn die Frage nur die andere Seite betrifft.
 */
export function stubOf(sec, prev, next) {
  let at = null;
  let two = true;
  if (prev && prev.kind === 'ramp' && (sec.profile === 'land' || sec.profile === 'verbindung')) {
    at = 'start';
    two = sec.profile === 'land';
  } else if (next && next.kind === 'auf' && sec.profile === 'land') at = 'end';
  if (!at) return null;
  const c = stubCache.get(sec);
  if (c && c.at === at && c.two === two) return c;
  const w = two ? STUB.w2 : STUB.w1;
  // Nur hier schwenkt der Gegenverkehr in die Seitenstraße. Mit dem größeren
  // Innenradius bleibt auch das Hinterrad des Wohnmobils auf dem Asphalt.
  const R = at === 'start' && two ? STUB.abbieger : STUB.R;
  const own = VIS[sec.profile].aL;
  const ramp = VIS.rampe.aL;
  const near = at === 'start' ? ramp : own;
  const far = at === 'start' ? own : ramp;
  const s = at === 'start' ? sec.s0 + w / 2 + R : sec.s1 - w / 2 - R;
  const cut = at === 'start' ? s + w / 2 - 0.25 : s - w / 2 + 0.25;
  const [a, b] = [s - w / 2 - R, s + w / 2 + R];
  const st = {
    s, w, two, at, near, far, R, a, b,
    cut, rand: [a, a + R / 2, s - w / 2, cut - 0.01, cut + 0.01, s, s + w / 2, b - R / 2, b].sort((p, q) => p - q), x1: Math.min(near, far) - STUB.len,
    wait: near - 0.25, inA: s - w / 2, inB: two ? s : s + w / 2,
  };
  stubCache.set(sec, st);
  return st;
}

/** Zahlen klein halten (float32 in der Grafikkarte): Bezug für Texturkoordinaten, ein Vielfaches der Kachel. */
const uvBase = (s, tile) => Math.floor(s / (tile * 1000)) * tile * 1000;
const sstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/**
 * Grenze der Territorien im Keil zwischen Autobahn und Rampe (Winkelhalbierende zwischen den Asphalträndern), als
 * x im Rahmen der Autobahn, u Meter von der Gabelung bzw. vom Einfädelpunkt. Davor (noch kein Keil): AB_EDGE.
 */
export function wedgeLine(u) {
  return Math.max(AB_EDGE, (AB_EDGE + VIS.rampe.aL + rampR(u)) / 2);
}
/** Spitze der grünen Insel zwischen Autobahn und Rampe (dort endet die Sperrfläche) und Länge ihrer Rundung. */
export const NOSE_U = J.gore;
const NOSE_L = 9;
/** Ab hier (u) stehen Planke der Autobahn und linke Planke der Rampe wieder: hinter der Inselspitze (dort ist im
 * Keil längst Platz für beide, die Winkelhalbierende liegt mehr als 0,5 m neben der Autobahnplanke). */
export const RAIL_U = NOSE_U + 6;
/** Rechter Rand der Insel im Rahmen der Autobahn bei u (vor der Spitze: Rand der Autobahn), rund zur Rampe hin. */
export function noseEdge(u, rampLeft) {
  if (u <= NOSE_U) return AB_EDGE;
  const t = Math.min(1, (u - NOSE_U) / NOSE_L);
  return AB_EDGE + (rampLeft - AB_EDGE) * Math.sqrt(1 - (1 - t) * (1 - t));
}
/** Rahmen der Autobahn → Rahmen des Abschnitts: x_eigen = x_Autobahn − linShift(u) (Trip.offsetLin, u ≥ 0). */
export const linShift = (u) => BETA * (u - J.cap / 2);
/** Versatz eines Abschnittspunkts im eigenen Rahmen: R(u) − offsetLin(u) im Bogen, dahinter 0. */
export const curveShift = (u) => (u < 0 ? 0 : rampR(u) - linShift(u));

// ---------------------------------------------------------------------------------------------------------------
// Querschnitt an einer Stelle

const visOf = (sec) => (sec && sec.kind !== 'ab' ? VIS[sec.profile] : null);

/**
 * Querschnitt von Abschnitt sec bei s (Abschnittskoordinaten), Übergänge eingerechnet. Ergebnis in out.
 * Anfang und Ende haben je ihren eigenen Übergang: zum Standstreifen der Autobahn (Rampe, Auffahrt: EXIT_T), an
 * einem Stummel (der linke Rand springt unter ihm, siehe stubInto) oder zum Querschnitt des Nachbarn: verengt sich
 * der nächste, laufen die Ränder auf den letzten taperLen Metern zusammen (wie die Grenzen in trip.profile); weitet
 * er sich (oder bleibt der Asphalt gleich breit und nur die Randlinien ändern sich, Verbindung → Zubringer), gehen
 * sie auf den ersten J.taper Metern des neuen Abschnitts auseinander. Je Seite gilt der stärkere Übergang
 * (tools/xxl-test.mjs prüft jede Naht: Ränder und Randlinien stoßen ohne Sprung aneinander).
 */
export function crossSection(sec, prev, next, s, out) {
  const P = VIS[sec.profile];
  const Pp = prev && prev.kind === 'ab' && sec.kind === 'ramp' ? SHOULDER : visOf(prev);
  const Pn = next && next.kind === 'ab' && sec.kind === 'auf' ? SHOULDER : visOf(next);
  const st = stubOf(sec, prev, next);
  // Nachbar und Gewicht je Seite
  let NL = null;
  let NR = null;
  let wl = 0;
  let wr = 0;
  const take = (Q, l, r) => {
    if (l > wl) {
      NL = Q;
      wl = l;
    }
    if (r > wr) {
      NR = Q;
      wr = r;
    }
  };
  if (Pp === SHOULDER) {
    const t = 1 - sstep((s - sec.s0) / EXIT_T);
    take(SHOULDER, t, t);
  } else if (Pp) {
    // weiter als der Vorgänger (oder gleich breit mit anderen Randlinien): hier laufen die Ränder auseinander
    const t = 1 - sstep((s - sec.s0) / J.taper);
    const stub = st && st.at === 'start';
    const left = Pp.aL > P.aL || (Pp.aL === P.aL && (Pp.eL !== P.eL || Pp.ewL !== P.ewL));
    const right = Pp.aR < P.aR || (Pp.aR === P.aR && (Pp.eR !== P.eR || Pp.ewR !== P.ewR));
    take(Pp, stub ? (s < st.cut ? 1 : 0) : left ? t : 0, right ? t : 0);
  }
  if (Pn === SHOULDER) {
    const t = 1 - sstep((sec.s1 - s) / EXIT_T);
    take(SHOULDER, t, t);
  } else if (Pn) {
    const tl = taperLen(sec, next);
    const t = sstep((s - (sec.s1 - tl)) / tl);
    const stub = st && st.at === 'end';
    take(Pn, stub ? (s > st.cut ? 1 : 0) : Pn.aL > P.aL ? t : 0, Pn.aR < P.aR ? t : 0);
  }
  const mix = (a, b, w) => a + (b - a) * w;
  out.aL = NL ? mix(P.aL, NL.aL, wl) : P.aL;
  out.aR = NR ? mix(P.aR, NR.aR, wr) : P.aR;
  out.eL = NL ? mix(P.eL, NL.eL, wl) : P.eL;
  out.eR = NR ? mix(P.eR, NR.eR, wr) : P.eR;
  out.ewL = NL ? mix(P.ewL, NL.ewL, wl) : P.ewL;
  out.ewR = NR ? mix(P.ewR, NR.ewR, wr) : P.ewR;
  out.verge = P.verge;
  out.kerb = P.kerb;
  out.rails = P.rails;
  out.railOutR = NR === SHOULDER ? mix(RAIL_OUT, SHOULDER.railOutR, wr) : RAIL_OUT;
  // Mittellinie: endet, wo der Übergang zu einem Querschnitt ohne sie beginnt, und beginnt erst nach dem Übergang
  const m = P.mid;
  out.mid = !!m && !((NL && !NL.mid && wl > 0) || (NR && !NR.mid && wr > 0));
  if (m) {
    const Q = wr > wl ? NR : NL;
    out.midX = Q && Q.mid ? mix(m.x, Q.mid.x, Math.max(wl, wr)) : m.x;
    out.midW = m.w;
    out.midDash = m.dash;
    out.midPeriod = m.period;
  }
  // Stummel: in der Mündung keine linke Randlinie und kein Bankett links, die Mittellinie erst hinter ihr
  out.edgeL = true;
  out.vergeL = true;
  if (st && s > st.a + 1e-6 && s < st.b - 1e-6) out.edgeL = out.vergeL = false;
  if (st && (st.at === 'start' ? s < st.b - 1e-6 : s > st.a + 1e-6)) out.mid = false;
  // Brunnenplatz: links weitet sich die Straße um die Insel, die Mittellinie endet in einer Strichlücke davor
  out.square = 0;
  const sq = squareOf(sec);
  if (sq) {
    const w = squareWeight(sq, s);
    if (w > 0) {
      out.square = w;
      out.aL = Math.min(out.aL, P.aL + (sq.aL - P.aL) * w);
    }
    const c = squareCuts(sec, sq);
    if (s > c.a + 1e-6 && s < c.b - 1e-6) out.mid = false;
  }
  return out;
}

/**
 * Wo die Mittellinie vor dem Brunnenplatz endet und dahinter wieder beginnt: jeweils mitten in einer Strichlücke
 * (Strich und Periode wie VIS.stadt.mid, gezählt ab sec.s0), damit kein Strich abgeschnitten wird.
 */
export function squareCuts(sec, sq) {
  const m = VIS.stadt.mid;
  const g = (m.dash + m.period) / 2; // Mitte der Lücke
  return {
    a: sec.s0 + Math.floor((sq.s0 - g - sec.s0) / m.period) * m.period + g,
    b: sec.s0 + Math.ceil((sq.s1 - g - sec.s0) / m.period) * m.period + g,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Texturen und Materialien

function asphaltTexture() {
  // der Grund der Autobahntextur ohne Markierungen (textures.js): gleiches Grau, gleiche Körnung je Meter
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  asphaltBase(c.getContext('2d'), S, S, (ASPHALT_TILE * ASPHALT_TILE) / (ROAD.width * ROAD.texLength));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export const ASPHALT_TILE = 9.6; // Meter je Kachel: 26,7 Pixel je Meter wie die Autobahntextur

// --- Gehweg der Orte: Pflaster mit Fugen ---------------------------------------------------------------------------
// In den Farben des Stadtbaukastens (kit/street.js PAVEMENT) bzw. des Pflasters eines Steckbriefs (kit/steckbrief.js
// PAVES). Jeder Stein hat seinen eigenen Ton zwischen den beiden Farben, eine feine Körnung, eine leicht helle Kante
// oben links, eine dunkle unten rechts und eine schmale Fuge – vorher lagen dort zwei Töne im Schachbrett ohne Fugen,
// das sah nach Karomuster aus, nicht nach Pflaster. Gezeichnet wird je Pixel: Die Steine laufen über den Rand der
// Kachel hinweg (Modulo), so liegt sie nahtlos aneinander.

/** Plattenweg: quadratische Gehwegplatten von WALK_SLAB m, WALK_NU quer (die ganze Breite) × WALK_NV längs je Kachel. */
const WALK_SLAB = 0.4;
const WALK_NU = 7; // 7 × 0,4 m = 2,8 m (KERB.pave − KERB.strip)
const WALK_NV = 8;
/** Pflasterstreifen: Rechteckpflaster im Läuferverband, Reihen längs der Straße, STRIP_NU Reihen quer × STRIP_NV längs. */
const STRIP_NU = 14;
const STRIP_NV = 6;
const STRIP_LEN = (1.5 * KERB_STRIP_W) / STRIP_NU; // Steinlänge längs: anderthalb Reihen (0,21 m)

const rgbOf = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const hash2 = (a, b, k) => {
  let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x79b9, 0xc2b2ae35) ^ Math.imul(k, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

/**
 * Muster einer Pflasterkachel W × H Pixel aus Steinen, unabhängig von den Farben: je Pixel t (Ton des Steins zwischen
 * den beiden Farben, 0…1) und k (Helligkeit: Körnung, Verlauf, Fase, Fuge). stone(x, y) gibt { i, j, dx, dy, w, h }
 * (Stein i, j, Lage im Stein, seine Größe in Pixeln); key: Keim. Einmal gerechnet; je Pflasterart wird nur noch
 * eingefärbt (pavingTexture), damit ein Ort mit neuem Pflaster mitten in der Fahrt nicht stockt.
 */
function pavingPattern(pw, H, key, stone, o = {}) {
  const T = new Float32Array(pw * H);
  const K = new Float32Array(pw * H);
  const fuge = o.fuge ?? 1.4; // Fugenbreite in Pixeln (je Stein die Hälfte)
  const kante = o.kante ?? 2.5; // Breite der gefasten Kante
  const spread = o.spread ?? 1;
  const half = fuge / 2;
  const rnd = mulberry32(key);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < pw; x++) {
      const st = stone(x + 0.5, y + 0.5);
      const r2 = hash2(st.i, st.j, key + 1);
      const ang = hash2(st.i, st.j, key + 2) * Math.PI * 2;
      // Ton des Steins zwischen den beiden Farben, dazu etwas heller oder dunkler, ein sanfter Verlauf im Stein, Körnung
      let k = 1 + (r2 - 0.5) * 0.07 * spread;
      k += ((st.dx / st.w - 0.5) * Math.cos(ang) + (st.dy / st.h - 0.5) * Math.sin(ang)) * 0.035 * spread;
      k += (rnd() - 0.5) * 0.05;
      if (rnd() < 0.012) k -= 0.06 * rnd();
      // Fuge und Fase nach dem Abstand zur nächsten Kante: Licht von links und (im Bild, flipY) oben her
      const dl = st.dx;
      const dr = st.w - st.dx;
      const dt = st.dy;
      const db = st.h - st.dy;
      const d = Math.min(dl, dr, dt, db);
      if (d < half + 0.5) k *= 1 - 0.3 * Math.min(1, half + 0.5 - d);
      else if (d < half + kante) k *= 1 + (d === dl || d === db ? 1 : -1) * 0.05 * (1 - (d - half) / kante);
      T[y * pw + x] = hash2(st.i, st.j, key);
      K[y * pw + x] = k;
    }
  }
  return { W: pw, H, T, K };
}

/** Pflasterkachel aus einem Muster (pavingPattern) in zwei Steintönen colors. */
function pavingTexture(pat, colors) {
  const { W: pw, H, T, K } = pat;
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(pw, H);
  const A = rgbOf(colors[0]);
  const B = rgbOf(colors[1]);
  const D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const px = img.data;
  for (let q = 0, p = 0; q < pw * H; q++, p += 4) {
    const t = T[q];
    const k = K[q];
    px[p] = (A[0] + D[0] * t) * k;
    px[p + 1] = (A[1] + D[1] * t) * k;
    px[p + 2] = (A[2] + D[2] * t) * k;
    px[p + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Plattenweg: quadratische Platten, WALK_NU × WALK_NV je Kachel (64 Pixel je Platte). */
let slabPat = null;
function slabTexture(colors) {
  const P = 64;
  slabPat ??= pavingPattern(P * WALK_NU, P * WALK_NV, 3, (x, y) => {
    const i = Math.floor(x / P);
    const j = Math.floor(y / P);
    return { i, j, dx: x - i * P, dy: y - j * P, w: P, h: P };
  }, { fuge: 1.6, kante: 3, spread: 1 });
  return pavingTexture(slabPat, colors);
}

/** Pflasterstreifen: Rechtecksteine, Reihen längs der Straße, jede zweite um einen halben Stein versetzt. */
let paverPat = null;
function paverTexture(colors) {
  const RW = 28; // Pixel je Reihe (quer)
  const SL = RW * 1.5; // Pixel je Steinlänge (längs, STRIP_LEN)
  const H = SL * STRIP_NV;
  paverPat ??= pavingPattern(RW * STRIP_NU, H, 7, (x, y) => {
    const i = Math.floor(x / RW);
    const yy = (y + (i % 2) * SL * 0.5) % H;
    const j = Math.floor(yy / SL);
    return { i, j, dx: x - i * RW, dy: yy - j * SL, w: RW, h: SL };
  }, { fuge: 1.6, kante: 2.5, spread: 1.15 });
  return pavingTexture(paverPat, colors);
}
/** Meter je Kachel längs (Pflasterstreifen, Plattenweg) und quer (Pflasterstreifen; der Plattenweg zählt Platten). */
const STRIP_TILE = STRIP_LEN * STRIP_NV;
const WALK_TILE = WALK_SLAB * WALK_NV;

function cobbleTexture() {
  // Kopfsteinpflaster für den Brunnenplatz: Reihen kleiner Granitsteine (12 × 10 je Kachel), versetzt, dunkle Fugen
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(11);
  ctx.fillStyle = '#5d5a55';
  ctx.fillRect(0, 0, S, S);
  const cols = 12;
  const rows = 10;
  const w = S / cols;
  const h = S / rows;
  for (let j = 0; j < rows; j++) {
    const shift = (j % 2) * w * 0.5;
    for (let i = -1; i < cols; i++) {
      const x = i * w + shift;
      const tone = rnd();
      const v = 128 + Math.floor((tone - 0.5) * 44);
      const warm = rnd() < 0.3 ? 10 : 0;
      ctx.fillStyle = `rgb(${v + warm},${v + warm * 0.6},${v - 6})`;
      const r = 4;
      const x0 = x + 1.6;
      const y0 = j * h + 1.6;
      const ww = w - 3.2;
      const hh = h - 3.2;
      ctx.beginPath();
      ctx.moveTo(x0 + r, y0);
      ctx.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, r);
      ctx.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, r);
      ctx.arcTo(x0, y0 + hh, x0, y0, r);
      ctx.arcTo(x0, y0, x0 + ww, y0, r);
      ctx.fill();
      // Licht von oben links auf der gewölbten Oberfläche
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(x0 + 2, y0 + 2, ww * 0.55, hh * 0.4);
      // Steine am rechten Rand auch links zeigen (kachelbar)
      if (x + w > S) {
        ctx.fillStyle = `rgb(${v + warm},${v + warm * 0.6},${v - 6})`;
        ctx.fillRect(x0 - S, y0, ww, hh);
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export const COBBLE_TILE = 1.2;

// Markierungen: jede Linie ist ein schmales Band; Strich, Lücke und runde Strichenden rechnet der Shader mit
// Kantenglättung aus (scharf in jeder Entfernung). aMark = (längs [m], quer [m], halbe Breite, Art) ·
// aMark2 = (Strich, Periode) für Linien bzw. (Abstand, Breite) für Sperrflächen-Schraffur.
const MARK_GLSL = /* glsl */ `
  float mk;
  {
    float hw = vMark.z;
    float q = mod(vMark.x, vMark2.y);
    float a1 = max(vMark2.x - hw, hw);
    float dx = vMark2.x >= vMark2.y ? 0.0 : min(max(max(hw - q, q - a1), 0.0), max(vMark2.y + hw - q, 0.0));
    float d = length(vec2(dx, vMark.y)) - hw;
    mk = clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0);
    // (vor der Verzweigung: darin ist fwidth nicht verlässlich)
    float f = (vMark.x + vMark.y) / vMark2.x;
    float w = fwidth(f);
    if (vMark.w > 0.5) mk = mkSchraffur(f, w, vMark2.y / (vMark2.x * 0.7071));
  }
  diffuseColor.a *= mk;
`;
// Schraffur einer Sperrfläche: Streifen unter 45° (Abstand vMark2.x längs gemessen, Breite vMark2.y). f zählt die
// Streifen, w ist die Breite des Bildpunkts in Streifen, weiss der weiße Anteil der Fläche. Gerechnet wird, wie viel vom
// Bildpunkt weiß ist: Das gibt vorn glatte Kanten. Wo ein Bildpunkt so breit wird wie ein Streifen, bleibt der mittlere
// Ton stehen, sonst ergeben Bildpunkte und Streifen zusammen große Bögen, die beim Fahren flimmern.
const SCHRAFFUR_GLSL = /* glsl */ `
float mkSchraffur(float f, float w, float weiss) {
  float b = max(w, 1e-4);
  float bis = f + 0.5 * b;
  float von = f - 0.5 * b;
  float anteil = (floor(bis) - floor(von)) * weiss + min(fract(bis), weiss) - min(fract(von), weiss);
  return mix(clamp(anteil / b, 0.0, 1.0), weiss, smoothstep(0.35, 0.7, w));
}
`;
function markMaterial(layer, trocken, color = 0xf2f0e8) {
  const m = W.std({ color, roughness: 0.62, transparent: true, depthWrite: false, ...layer });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh) => {
    base(sh);
    sh.vertexShader = 'attribute vec4 aMark;\nattribute vec2 aMark2;\nvarying vec4 vMark;\nvarying vec2 vMark2;\n'
      + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMark = aMark;\n  vMark2 = aMark2;');
    sh.fragmentShader = 'varying vec4 vMark;\nvarying vec2 vMark2;\n' + SCHRAFFUR_GLSL
      + sh.fragmentShader.replace('#include <alphatest_fragment>', MARK_GLSL + '#include <alphatest_fragment>');
  };
  return trockenPatch(m, trocken, 'curved-world-xxl-mark');
}

/**
 * Trocken unter großen Dächern (world/dach.js TROCKEN_MAX; Entscheidung des Eigentümers 20.12.2026: „Ja, unter großen
 * Dächern trocken“): Unter den Kästen uTrocken (Meter voraus d0, d1 und seitlich x0, x1 in der ungebogenen Welt, wie
 * der Spieler) nimmt das Material seine trockenen Werte uDry = (Rauheit, Faktor der Farbe) – über TROCKEN_RAND Meter
 * weich, wie der Regen unter dem Dach (dach.js DACH_RAND). Leer: weit weg. Die Spiegelung hat keinen Faktor: Ohne eigenes
 * envMap nimmt three.js scene.environmentIntensity, nass wie trocken, und envMapIntensity gar nicht. (Bis Code-Audit 11,
 * R60-L13, stand hier das Verhältnis der beiden envMapIntensity, 0,2: Im Regen lag unter jedem Dach ein fast schwarzer
 * Streifen, ein Drittel dunkler als die trockene Fahrbahn.)
 */
export const TROCKEN_RAND = 1.0;
export function trockenAnteil(boxes, d, x) {
  let k = 0;
  for (const b of boxes) {
    const e = Math.min(d - b.x, b.y - d, x - b.z, b.w - x);
    const t = Math.min(1, Math.max(0, (e + TROCKEN_RAND / 2) / TROCKEN_RAND));
    k = Math.max(k, t * t * (3 - 2 * t));
  }
  return k;
}
/** Dasselbe im Shader: cwTrocken( Meter voraus und quer ), auch für die Spiegelbilder der Autos (fx/spiegelung.js). */
export const TROCKEN_GLSL = /* glsl */ `
uniform vec4 uTrocken[${TROCKEN_MAX}];
float cwTrocken( vec2 p ) {
  float k = 0.0;
  for ( int i = 0; i < ${TROCKEN_MAX}; i++ ) {
    vec4 b = uTrocken[ i ];
    float e = min( min( p.x - b.x, b.y - p.x ), min( p.y - b.z, b.w - p.y ) );
    k = max( k, smoothstep( ${(-TROCKEN_RAND / 2).toFixed(2)}, ${(TROCKEN_RAND / 2).toFixed(2)}, e ) );
  }
  return k;
}
`;
export function trockenPatch(m, shared, key) {
  const base = m.onBeforeCompile;
  const dry = { uDry: { value: new THREE.Vector2(m.roughness, 1) } };
  m.userData.trocken = dry.uDry;
  m.userData.trockenKaesten = shared.uTrocken; // (für Prüfungen: die Kästen relativ zum Wagen)
  m.onBeforeCompile = (sh, renderer) => {
    base(sh, renderer);
    Object.assign(sh.uniforms, shared, dry);
    sh.vertexShader = 'varying vec2 vTrocken;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  #ifdef USE_INSTANCING
    vec4 trockenW = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
  #else
    vec4 trockenW = modelMatrix * vec4(transformed, 1.0);
  #endif
  vTrocken = vec2(-trockenW.z, trockenW.x);`);
    sh.fragmentShader = `#define CW_TROCKEN\nuniform vec2 uDry;\nvarying vec2 vTrocken;\n${TROCKEN_GLSL}` + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  float trockenK = cwTrocken( vTrocken );
  roughnessFactor = mix(roughnessFactor, uDry.x, trockenK);
  diffuseColor.rgb *= mix(1.0, uDry.y, trockenK);`);
  };
  m.customProgramCacheKey = () => key + '-trocken';
  return m;
}

// (Asphalt bei Nässe w und trocken, für die Werte unter großen Dächern: dieselbe Rechnung wie road.js wetAsphalt)
const NASS = { roughness: 0, envMapIntensity: 0, color: new THREE.Color() };
const TROCKEN = { roughness: 0, envMapIntensity: 0, color: new THREE.Color() };

export class RoadMaterials {
  constructor() {
    this.asphaltTex = asphaltTexture();
    this.asphalt = pfuetzen(asphaltKorn(W.std({ map: this.asphaltTex, ...ASPHALT }), 7));
    // Asphalt, der unter dem der Autobahn liegen darf (Überlappung am Keil)
    this.asphaltUnder = pfuetzen(asphaltKorn(W.std({ map: this.asphaltTex, ...ASPHALT, ...LAYER.under }), 7));
    // trocken unter großen Dächern (trockenPatch, setTrocken): Asphalt und Markierung, die beiden einzigen Flächen
    // der Fahrbahn, die im Regen glänzen (Gehweg und Pflaster der Terminals sind matt)
    this.trockenU = { uTrocken: { value: Array.from({ length: TROCKEN_MAX }, () => new THREE.Vector4(1e5, 1e5, 0, 0)) } };
    // Die gelbe Mittellinie der Querstraßen teilt sich das Programm der weißen. Ohne den Regenschutz
    // übersetzte die Grafikkarte erst an der ersten gelben Linie ein weiteres Programm (Fort Worth, #541).
    this.mark = markMaterial(LAYER.mark, this.trockenU);
    this.mark2 = markMaterial(LAYER.mark2, this.trockenU);
    this.yellow = markMaterial(LAYER.mark, this.trockenU, 0xf2c230);
    // Bankette der XXL-Straßen: die Wiese des Bodens, eine Spur dunkler
    this.grassTex = meadowTexture(GRASS_RGB.map((c) => Math.round(c * 0.93)), 9);
    // am Außenrand und an den Enden geht es in den Boden über (aGround, siehe buildPiece)
    this.grass = blendGround(W.lambert({ map: this.grassTex, ...LAYER.verge }), 'vGround', true);
    this.railTex = guardrailTexture();
    // lackiert wie die Schutzplanken in road.js (RAIL)
    this.rail = W.lack({ map: this.railTex, ...RAIL, side: THREE.DoubleSide });
    // Gehweg der Orte: matt und in den Farben des Stadtbaukastens, wie dessen Plätze (auch im Regen)
    this.strip = W.lambert({ map: paverTexture(PAVEMENT.cobble) });
    this.walk = W.lambert({ map: slabTexture(PAVEMENT.slab) });
    // je Pflaster der Steckbriefe (kit/steckbrief.js PAVES) ein Paar, erst wenn ein Ort es braucht
    this.paveMats = new Map([['platten', { strip: this.strip, walk: this.walk }]]);
    this.cobble = W.std({ map: cobbleTexture(), roughness: 0.82, envMapIntensity: 0.6 });
    this.solid = W.std({ vertexColors: true, roughness: 0.6, metalness: 0.1 });
    // Äcker (fieldplan.js): Farbe der Feldfrucht je Ecke, Reihen aus der Textur
    this.field = W.lambert({ map: fieldTexture(), vertexColors: true, side: THREE.DoubleSide, ...LAYER.patch });
    feldSchnee(this.field);
    this.wet = 0;
    trockenPatch(this.asphalt, this.trockenU, 'curved-world-asphalt');
    trockenPatch(this.asphaltUnder, this.trockenU, 'curved-world-asphalt');
  }

  /**
   * Bild für Bild: die großen Dächer (world/dach.js Daecher.trocken, Meter der Fahrt) relativ zum Wagen bei s an den
   * Shader von Asphalt und Markierung; ohne roofs ist die Fahrbahn überall so nass wie das Wetter.
   */
  setTrocken(roofs, s) {
    const B = this.trockenU.uTrocken.value;
    const n = roofs ? roofs.nDry : 0;
    for (let i = 0; i < TROCKEN_MAX; i++) {
      if (i < n) {
        const b = roofs.dry[i];
        B[i].set(b.s0 - s, b.s1 - s, b.x0, b.x1);
      } else B[i].set(1e5, 1e5, 0, 0);
    }
  }

  /** Pflasterstreifen und Plattenweg im Pflaster key (PAVES), z. B. Klinker im Norden, Basalt in der Eifel. */
  pave(key) {
    let m = this.paveMats.get(key);
    if (!m) {
      const P = PAVES[key] ?? PAVES.platten;
      m = { strip: W.lambert({ map: paverTexture(P.cobble) }), walk: W.lambert({ map: slabTexture(P.slab) }) };
      this.paveMats.set(key, m);
    }
    return m;
  }

  /** Nässe wie Road.setWet: Asphalt dunkler und spiegelnder, Gras dunkler. */
  setWet(w) {
    if (Math.abs(w - this.wet) < 1e-4) return;
    this.wet = w;
    wetAsphalt(this.asphalt, w);
    wetAsphalt(this.asphaltUnder, w);
    this.cobble.roughness = 0.82 - w * 0.5;
    this.cobble.color.setScalar(1 - w * 0.35);
    this.cobble.envMapIntensity = 0.6 + w * 0.8;
    wetRail(this.rail, w);
    this.grass.color.setScalar(1 - w * 0.25);
    this.field.color.setScalar(1 - w * 0.3);
    this.mark.roughness = this.mark2.roughness = this.yellow.roughness = 0.62 - w * 0.4;
    // die trockenen Werte unter großen Dächern (trockenPatch): Rauheit und Farbe wie bei Nässe 0
    wetAsphalt(NASS, w);
    wetAsphalt(TROCKEN, 0);
    this.asphalt.userData.trocken.value.set(TROCKEN.roughness, TROCKEN.color.r / NASS.color.r);
    this.asphaltUnder.userData.trocken.value.copy(this.asphalt.userData.trocken.value);
    this.mark.userData.trocken.value.set(0.62, 1);
    this.mark2.userData.trocken.value.set(0.62, 1);
    this.yellow.userData.trocken.value.set(0.62, 1);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Geometrie-Puffer

export class GeoBuf {
  /** opts.y: so viel höher (m) liegt alles in diesem Puffer, siehe ground.js UNTER_Y. */
  constructor(opts = {}) {
    this.y = opts.y || 0;
    this.pos = [];
    this.nrm = [];
    this.uv = opts.uv === false ? null : [];
    this.col = opts.color ? [] : null;
    this.gnd = opts.ground ? [] : null; // Anteil des Bodens je Ecke (Bankette, siehe blendGround)
    this.mark = opts.mark ? [] : null;
    this.mark2 = opts.mark ? [] : null;
    this.idx = [];
  }
  get count() {
    return this.pos.length / 3;
  }
  vert(x, y, z, nx, ny, nz, u = 0, v = 0, gnd = 0) {
    this.pos.push(x, y + this.y, z);
    this.nrm.push(nx, ny, nz);
    if (this.uv) this.uv.push(u, v);
    if (this.gnd) this.gnd.push(gnd);
    return this.pos.length / 3 - 1;
  }
  color(r, g, b) {
    this.col.push(r, g, b);
  }
  markAttr(along, across, hw, kind, p1, p2) {
    this.mark.push(along, across, hw, kind);
    this.mark2.push(p1, p2);
  }
  /** Viereck a-b-c-d (gegen den Uhrzeigersinn von der Vorderseite gesehen). */
  quad(a, b, c, d) {
    this.idx.push(a, b, c, a, c, d);
  }
  tri(a, b, c) {
    this.idx.push(a, b, c);
  }
  build() {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.gnd) g.setAttribute('aGround', new THREE.Float32BufferAttribute(this.gnd, 1));
    if (this.mark) {
      g.setAttribute('aMark', new THREE.Float32BufferAttribute(this.mark, 4));
      g.setAttribute('aMark2', new THREE.Float32BufferAttribute(this.mark2, 2));
    }
    g.setIndex(this.idx);
    return g;
  }
}

/** Box (vertex-farbig) in einen Puffer: Mitte x, y, z, halbe Maße, Drehung um y. */
export function boxInto(buf, x, y, z, hx, hy, hz, col, rotY = 0) {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const P = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
  const N = (nx, nz) => [nx * c + nz * s, -nx * s + nz * c];
  const faces = [
    [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]]],
    [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]]],
    [[0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]]],
    [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
    [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
  ];
  for (const [n, corners] of faces) {
    const [nx, nz] = N(n[0], n[2]);
    const ids = corners.map(([px, py, pz]) => {
      const p = P(px, py, pz);
      const i = buf.vert(p[0], p[1], p[2], nx, n[1], nz);
      buf.color(col.r, col.g, col.b);
      return i;
    });
    buf.quad(ids[0], ids[1], ids[2], ids[3]);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Ein Stück Straße bauen

const COL = {
  post: new THREE.Color(0x8e9398),
  white: new THREE.Color(0xf2f2ee),
  black: new THREE.Color(0x1d1d1f),
  orange: new THREE.Color(0xff9a2a),
  kerb: new THREE.Color(PAVEMENT.kerb),
};

const KURVIG = new Set(['land', 'zub', 'conn']);

/** Wege und Einfahrten im Dorf liegen einen Fingerbreit über Bankett und Wiese (dazu der Polygon-Versatz ihres Materials). */
const WEG_Y = 0.012;
/** Der Gehweg im Dorf: so hoch, mit einer so breiten Bordkante zur Straße, und so tief reichen seine Seiten in den Boden. */
const DORFWEG = { h: 0.07, kante: 0.12, fuss: 0.04 };

/**
 * Baut ein Stück [sa, sb] von Abschnitt sec (Nachbarn prev, next) als Gruppe mit wenigen Meshes im Rahmen von sec.
 * inCurve: das Stück ist der Bogen eines Knotenpunkts (Versatz curveShift, Grenzen zur Autobahn). Es steht bei z = −sa.
 * doerfer: die Dörfer am Rand der Landstraße (dorfplan.js doerferAn), deren Gehwege, Wege und Einfahrten dazugehören.
 */
export function buildPiece(mats, sec, prev, next, sa, sb, inCurve, doerfer = [], kalender) {
  const sRef = sa;
  const link = sec.link;
  const uOf = (s) => (link.type === 'exit' ? s - link.s : link.s - s);
  const off = (s) => (inCurve ? curveShift(uOf(s)) : 0);
  // Rand der Autobahn und Winkelhalbierende des Keils, umgerechnet in den eigenen Rahmen
  const abEdge = (s) => AB_EDGE - linShift(uOf(s));
  // Stützstellen: dichter im Bogen, an Übergängen und am Brunnenplatz (dessen Kanten und Linienenden liegen genau
  // auf Stützstellen)
  const sq = squareOf(sec);
  const plaza = (s) => !!sq && s > sq.s0 && s < sq.s1;
  const ss = [];
  // Landstraßen und Zubringer biegen bis auf 110 m Radius ab (course.js): Alle 10 m eine Stützstelle gab dort sichtbare
  // Knicke im Rand der Fahrbahn (5° je Stück), alle 4 m läuft er rund
  const near = (s) => s - sec.s0 < 70 || sec.s1 - s < 160 || KURVIG.has(sec.kind);
  for (let s = sa; s < sb - 1e-6;) {
    ss.push(s);
    s += inCurve ? 3 : plaza(s) ? 2 : near(s) ? 4 : 10;
  }
  ss.push(sb);
  const extra = [];
  if (sq) {
    const c = squareCuts(sec, sq);
    // (davor und dahinter weitet sich der Gehweg links bis zur zurückgesetzten Flucht, siehe x3: auf WEITUNG Metern. Bis
    // zur nächsten Stützstelle, bis 10 m weit, läge er schräg über dem Rasen daneben, gleich hoch wie er)
    extra.push(sq.s0 - WEITUNG, sq.s0, sq.s1, sq.s1 + WEITUNG, c.a, c.b);
  }
  const st = stubOf(sec, prev, next);
  if (st) {
    // an der Mündung samt Ausrundungen nur ihre eigenen Stützstellen: Dort setzt der Stummel an unserem Rand an
    for (let i = ss.length - 2; i > 0; i--) if (ss[i] > st.a && ss[i] < st.b) ss.splice(i, 1);
    extra.push(...st.rand);
  }
  // Einfahrt des Ladeparks (charge.js): der Bordstein rechts ist dort abgesenkt, mit Übergängen davor und dahinter
  const dw = chargeOf(sec)?.drive ?? null;
  if (dw) extra.push(dw.s0 - dw.ramp, dw.s0, dw.s1, dw.s1 + dw.ramp);
  // Parklücke hinter dem Brunnenplatz (marktbucht.js): Der Bordstein rechts weicht dort zurück
  const bucht = buchtOf(sec);
  if (bucht) extra.push(bucht.s0, bucht.s0 + BUCHT.rein, bucht.s1 - BUCHT.raus, bucht.s1);
  // gerundete Gehwegenden (Ortsenden, siehe paveW)
  if (VIS[sec.profile].kerb) {
    for (const k of [0.04, 0.1, 0.18, 0.28, 0.4, 0.55, 0.75]) {
      if (!kerbedNb(prev)) extra.push(sec.s0 + k * PAVE_ROUND);
      if (!kerbedNb(next)) extra.push(sec.s1 - k * PAVE_ROUND);
    }
  }
  // Brücken (bridgeplan.js): dort liegen statt der Bankette die Kappen
  const cuts = sec.kind === 'stadt' ? [] : bridgeCuts(sec);
  for (const [c0, c1] of cuts) extra.push(c0, c0 + 0.01, c1 - 0.01, c1);
  const onBridge = (s) => cuts.some(([c0, c1]) => s > c0 + 0.005 && s < c1 - 0.005);
  // Gehwege im Dorf, vor und hinter einer Brücke zu Ende: [Seite, s0, s1, d0, d1, Pflasterstreifen]
  const s00 = (sec.orig || sec).s0;
  const gehwege = [];
  for (const { side, plan } of doerfer) {
    for (const [g0, g1] of plan.quer && plan.pflaster ? plan.gehwege : []) {
      let von = s00 + g0;
      for (const [c0, c1] of [...cuts, [Infinity, Infinity]]) {
        const bis = Math.min(s00 + g1, c0 - 2);
        if (bis - von > 3 && von < sb && bis > sa) gehwege.push([side, von, bis, ...plan.quer, plan.streifen]);
        von = Math.max(von, c1 + 2);
      }
    }
  }
  for (const [, g0, g1] of gehwege) extra.push(g0, g1);
  // Endet die Autobahn hier (erzwungene Ausfahrt), liegt ab J.endCap hinter der Gabelung keine Fahrbahn mehr neben der Rampe
  const ohneAb = inCurve && link.type === 'exit' && prev?.fork?.forced ? link.s + J.endCap : Infinity;
  if (ohneAb < sb) extra.push(ohneAb, ohneAb + 0.01);
  if (extra.length) {
    for (const e of extra) if (e > sa + 0.005 && e < sb - 0.005 && !ss.some((q) => Math.abs(q - e) < 0.005)) ss.push(e);
    ss.sort((a, b) => a - b);
  }
  const n = ss.length;
  const X = ss.map((s) => crossSection(sec, prev, next, s, {}));
  const vororte = vorstaedteVon(sec, prev, next);
  const O = ss.map(off);
  const Z = ss.map((s) => -(s - sRef));
  const asph = new GeoBuf();
  const under = new GeoBuf({ y: UNTER_Y });
  const grass = new GeoBuf({ ground: true });
  const marks = new GeoBuf({ mark: true, uv: false });
  const rails = new GeoBuf();
  const solid = new GeoBuf({ color: true, uv: false });
  const posts = new GeoBuf({ color: true, uv: false });
  const strip = new GeoBuf();
  const walk = new GeoBuf();
  const cobble = new GeoBuf();
  const aBase = uvBase(sRef, ASPHALT_TILE);
  const gBase = uvBase(sRef, 7);
  const stBase = uvBase(sRef, STRIP_TILE);
  const wBase = uvBase(sRef, WALK_TILE);
  const wedge = inCurve ? (s) => wedgeLine(uOf(s)) - linShift(uOf(s)) : null;

  // --- Asphalt (im Bogen: der Teil über der Autobahn bleibt ihr, die Rampe liegt dort darunter) -------------------
  {
    const rows = [];
    for (let i = 0; i < n; i++) {
      const x = X[i];
      const xl = x.aL + O[i];
      const xr = x.aR + O[i];
      rows.push([xl, xr]);
    }
    // seg(i): das Stück zwischen Stützstelle i − 1 und i gehört in diesen Puffer
    const band = (buf, l, r, tile, base, seg = null) => {
      let prevPair = null;
      for (let i = 0; i < n; i++) {
        const xl = l(i);
        const xr = r(i);
        const v = (ss[i] - base) / tile;
        const pair = [buf.vert(xl, 0, Z[i], 0, 1, 0, (xl - O[i]) / tile, v), buf.vert(xr, 0, Z[i], 0, 1, 0, (xr - O[i]) / tile, v)];
        if (prevPair && (!seg || seg(i))) buf.quad(prevPair[0], prevPair[1], pair[1], pair[0]);
        prevPair = pair;
      }
    };
    if (inCurve) {
      // über der Autobahn (x < AB_EDGE) liegt deren Asphalt; dort nur ein schmaler Streifen darunter gegen Ritzen
      // bis zur Inselspitze ist der Keil gepflastert (Sperrfläche), dahinter rundet sich die Insel zur Rampe
      // (hinter dem Ende einer Autobahn liegt daneben Wiese: Die Rampe hat dort ihren eigenen Rand, ohne Keil und ohne Streifen
      // darunter. Bis dahin stand links von ihr ein Dreieck Asphalt mit abgeschnittenen Kanten im Gras)
      const frei = (i) => ss[i] > ohneAb + 0.005;
      const E = ss.map(abEdge);
      const N = ss.map((s, i) => {
        const u = uOf(s);
        const sh = linShift(u);
        if (frei(i)) return rows[i][0];
        return u <= NOSE_U ? E[i] : noseEdge(u, rows[i][0] + sh) - sh;
      });
      band(asph, (i) => Math.max(rows[i][0], N[i]), (i) => Math.max(rows[i][1], N[i] + 0.001), ASPHALT_TILE, aBase);
      // der Keil liegt auf Höhe der Fahrbahn, tiefer nur, was unter der Autobahn liegt (UNTER_Y): Unter dem Keil laufen die
      // Bankette durch. Läge auch er tiefer, wüchse neben dem Wagen Gras über die Sperrfläche
      const keil = (i) => (uOf(ss[i]) <= NOSE_U && !frei(i) ? Math.max(rows[i][0], E[i]) : E[i]);
      band(asph, (i) => E[i], keil, ASPHALT_TILE, aBase, (i) => keil(i - 1) > E[i - 1] || keil(i) > E[i]);
      band(under, (i) => Math.min(rows[i][0], E[i] - 0.08), (i) => (uOf(ss[i]) <= NOSE_U ? Math.min(E[i] + 0.005, rows[i][1]) : Math.min(rows[i][0], E[i] - 0.08)), ASPHALT_TILE, aBase, (i) => !frei(i));
    } else if (sq) {
      // der Brunnenplatz ist über die ganze Breite gepflastert, davor und dahinter Asphalt
      const inPlaza = (i) => plaza((ss[i - 1] + ss[i]) / 2);
      band(asph, (i) => rows[i][0], (i) => rows[i][1], ASPHALT_TILE, aBase, (i) => !inPlaza(i));
      band(cobble, (i) => rows[i][0], (i) => rows[i][1], COBBLE_TILE, uvBase(sRef, COBBLE_TILE), inPlaza);
    } else band(asph, (i) => rows[i][0], (i) => rows[i][1], ASPHALT_TILE, aBase);
  }

  // --- Parklücke am Weihnachtsmarkt: gepflastert wie der Streifen, den sie einnimmt, auf Höhe der Fahrbahn -----------
  const tiefe = ss.map((s) => (bucht ? buchtTiefe(bucht, s) : 0));
  if (bucht && bucht.s0 < sb && bucht.s1 > sa) {
    let vorher = null;
    for (let i = 0; i < n; i++) {
      const x = X[i].aR;
      const v = (ss[i] - stBase) / STRIP_TILE;
      const paar = [strip.vert(x, 0, Z[i], 0, 1, 0, -KERB.w / KERB_STRIP_W, v), strip.vert(x + tiefe[i], 0, Z[i], 0, 1, 0, (tiefe[i] - KERB.w) / KERB_STRIP_W, v)];
      if (vorher && tiefe[i - 1] + tiefe[i] > 0.001) strip.quad(vorher[0], vorher[1], paar[1], paar[0]);
      vorher = paar;
    }
    buchtMarken(marks, bucht, X[0].aR, sa, sb, sRef, secLinks(sec));
  }

  // --- Brunneninsel: runder Bordstein, gepflastert (der Brunnen selbst kommt von world.js) ------------------------
  if (sq && sq.s >= sa && sq.s < sb) islandInto(solid, cobble, sq.x, -(sq.s - sRef), sq.r, ISLAND_H);

  // --- Stummel (einmündende Straße links) ---------------------------------------------------------------------------
  if (st && st.s >= sa && st.s < sb) stubInto(asph, marks, grass, st, sRef, prev, sec, next, ss);

  // --- Fahrstreifen-Ende: die linke Spur der Verbindungsfahrbahn endet vor der Auffahrt (taperLen) -------------------
  // drei Verschwenkungspfeile in der endenden Spur zeigen schräg nach rechts, dann läuft der Rand zusammen
  if (sec.profile === 'verbindung' && next && next.profile === 'rampe') {
    const t0 = sec.s1 - taperLen(sec, next);
    const xl = (VIS.verbindung.aL + VIS.verbindung.mid.x) / 2;
    for (const back of [130, 80, 30]) {
      const s0 = t0 - back;
      if (s0 < sa || s0 + 8 > sb) continue;
      const tip = [xl + 1.15, s0 + 6.4];
      markLine(marks, [[xl, s0], [xl, s0 + 3.6], tip], 0.11, 1, 1, sRef);
      const dx = 1.15;
      const ds = 2.8;
      const L = Math.hypot(dx, ds);
      const ux = dx / L;
      const us = ds / L;
      markFill(marks, [[tip[0] + ux * 1.5, tip[1] + us * 1.5], [tip[0] - us * 0.48, tip[1] + ux * 0.48], [tip[0] + us * 0.48, tip[1] - ux * 0.48]], sRef);
    }
  }

  // --- Randlinien und Mittellinie --------------------------------------------------------------------------------
  const line = (xs, ws, on, dash, period, anchor) => {
    // xs(i): Mitte, ws(i): Breite, on(i): vorhanden
    let prevPair = null;
    for (let i = 0; i < n; i++) {
      if (!on(i)) {
        prevPair = null;
        continue;
      }
      const w = ws(i);
      const hw = w / 2;
      const pad = 0.06;
      const xc = xs(i) + O[i];
      const along = ss[i] - anchor;
      const a = marks.vert(xc - hw - pad, 0, Z[i], 0, 1, 0);
      marks.markAttr(along, -hw - pad, hw, 0, dash, period);
      const b = marks.vert(xc + hw + pad, 0, Z[i], 0, 1, 0);
      marks.markAttr(along, hw + pad, hw, 0, dash, period);
      if (prevPair) marks.quad(prevPair[0], prevPair[1], b, a);
      prevPair = [a, b];
    }
  };
  if (!X[0].kerb) {
    line((i) => X[i].eL, (i) => X[i].ewL, (i) => X[i].edgeL, 1, 1, sec.s0);
    line((i) => X[i].eR, (i) => X[i].ewR, () => true, 1, 1, sec.s0);
  }
  if (VIS[sec.profile].mid) {
    const m = VIS[sec.profile].mid;
    line((i) => X[i].midX, () => m.w, (i) => X[i].mid, m.dash, m.period, sec.s0);
  }

  // --- Bankette ----------------------------------------------------------------------------------------------------
  if (X[0].verge > 0) {
    // Außen läuft das Bankett in den Boden aus (aGround 1), ebenso an einem Abschnittsende, hinter dem kein Bankett
    // weitergeht (Ort mit Gehweg, Autobahn: deren Bankett blendet selbst aus, road.js) – sonst stünde dort eine Kante
    const ends = (q) => !q || q.kind === 'ab' || !(VIS[q.profile].verge > 0);
    const endA = ends(prev);
    const endB = ends(next);
    const fade = (s) => {
      const d = Math.min(endA ? s - sec.s0 : 1e9, endB ? sec.s1 - s : 1e9) / VERGE_FADE;
      const t = Math.max(0, Math.min(1, d));
      return 1 - t * t * (3 - 2 * t);
    };
    // in: Kante am Asphalt, out: Außenkante; dazwischen eine Reihe, bis zu der das Bankett seinen Ton behält
    const seitenStreifen = (side, inner, outer, on) => {
      let prev3 = null;
      for (let i = 0; i < n; i++) {
        const xi = inner(i);
        const xo = outer(i);
        if (!(side * (xo - xi) > 0.01) || !on(i)) {
          prev3 = null;
          continue;
        }
        const xm = xi + side * Math.min(VERGE_KEEP, side * (xo - xi) * 0.4);
        const v = (ss[i] - gBase) / 7;
        const f = fade(ss[i]);
        const row = [[xi, f], [xm, f], [xo, 1]].map(([x, gnd]) => grass.vert(x, 0, Z[i], 0, 1, 0, (x - O[i]) / 7, v, gnd));
        if (prev3) for (let k = 0; k < 2; k++) upQuad(grass, prev3[k], prev3[k + 1], row[k + 1], row[k]);
        prev3 = row;
      }
    };
    // rechts
    seitenStreifen(1, (i) => X[i].aR + O[i] - 0.02, (i) => X[i].aR + O[i] + X[i].verge, (i) => !onBridge(ss[i]));
    // links (im Bogen nur bis zur Winkelhalbierenden des Keils)
    seitenStreifen(-1, (i) => X[i].aL + O[i] + 0.02, (i) => (inCurve ? Math.max(X[i].aL + O[i] - X[i].verge, wedge(ss[i])) : X[i].aL - X[i].verge), (i) => X[i].vergeL && !onBridge(ss[i]));
    // In einer Vorstadt neben der Autobahn geht der Rasen bis hinter die Häuser weiter, genau wie der Boden (vorstadt.js rasen)
    for (const v of vororte) for (const side of [1, -1]) {
      let vorher = null;
      for (let i = 0; i < n; i++) {
        const breit = v.rasen(ss[i], side);
        if (!breit) {
          vorher = null;
          continue;
        }
        const xi = side > 0 ? X[i].aR + X[i].verge : X[i].aL - X[i].verge;
        const reihe = [xi, xi + side * breit].map((x) => grass.vert(x, 0, Z[i], 0, 1, 0, x / 7, (ss[i] - gBase) / 7, 1));
        if (vorher) upQuad(grass, vorher[0], vorher[1], reihe[1], reihe[0]);
        vorher = reihe;
      }
    }
  }

  // --- Gehweg und Bordstein (Ortsdurchfahrt) ---------------------------------------------------------------------
  if (X[0].kerb) {
    // Bordstein und Gehweg steigen an den Ortsenden auf 4 m aus dem Boden (zwischen zwei Ortsstücken nicht)
    const kerbed = kerbedNb;
    const rise = (s) => KERB.h * Math.max(0, Math.min(1, kerbed(prev) ? 1 : (s - sec.s0) / 4, kerbed(next) ? 1 : (sec.s1 - s) / 4));
    // dort endet auch der Gehweg nicht mit einem geraden Schnitt in der Wiese: er rundet sich zum Bordstein hin ein
    const paveW = (s) => {
      const d = Math.min(kerbed(prev) ? 1e9 : s - sec.s0, kerbed(next) ? 1e9 : sec.s1 - s);
      const t = 1 - Math.max(0, Math.min(1, d / PAVE_ROUND));
      return KERB.w + (KERB.pave - KERB.w) * Math.sqrt(1 - t * t);
    };
    const wide = !!sq && kitTown(sec);
    // Platten quer: gezählt ab dem Rand des Pflasterstreifens der ungeweiteten Straße, so bleiben sie am Brunnenplatz
    // gerade liegen, wo der Bordstein schräg läuft
    const slabU = (side, x) => (side * (x - (side < 0 ? VIS.stadt.aL : VIS.stadt.aR)) - KERB.strip) / (WALK_SLAB * WALK_NU);
    for (const side of [-1, 1]) {
      let prevRow = null;
      for (let i = 0; i < n; i++) {
        const s = ss[i];
        const hh = dw && side > 0 ? kerbAt(dw, s, rise(s)) : rise(s);
        const edge = side < 0 ? X[i].aL : X[i].aR;
        const bv = Math.min(KERB.bevel, hh); // runde Kante (verschwindet, wo der Bordstein aus dem Boden steigt)
        const zurueck = side > 0 ? tiefe[i] : 0; // in der Parklücke weicht der Bordstein in den Streifen zurück
        const x0 = edge + side * zurueck; // Bordsteinkante zur Fahrbahn
        const xb = x0 + side * bv;
        const x1 = x0 + side * KERB.w; // Bordstein oben
        const pw = paveW(s);
        const d2 = Math.max(zurueck + KERB.w, Math.min(KERB.strip, pw));
        const x2 = edge + side * d2; // Pflasterstreifen außen
        // Plattenweg außen: die Häuserflucht. Am Brunnenplatz eines Orts aus dem Stadtbaukasten reicht er links über
        // den ganzen Platz bis zur zurückgesetzten Flucht (dort stehen dessen Häuser, kit/layout.js planTown island)
        const x3 = wide && side < 0 && s >= sq.s0 && s <= sq.s1 ? sq.aL - KERB.pave : edge + side * pw;
        // … und mit einer Lippe unter den Boden daneben: Platz und Gehweg stoßen dort an verschieden geteilten Kanten
        // aneinander, und durch die Haarrisse dazwischen blitzte die helle Außenkante (Code-Audit 11 R64-A16). Wo der
        // Gehweg aus dem Boden steigt, wächst sie mit
        const auf = hh / KERB.h;
        const xl = x3 + side * LIPPE.breit * auf;
        const hl = hh - LIPPE.tief * auf;
        const z = Z[i];
        // Bordstein: Stirn, runde Kante und Oberseite (vertex-farbig), Pflasterstreifen, Plattenweg, Lippe, Außenkante
        const row = {
          f0: solid.vert(x0, 0, z, -side, 0, 0), f1: solid.vert(x0, hh - bv, z, -side, 0, 0),
          c0: solid.vert(x0, hh - bv, z, -side * Math.SQRT1_2, Math.SQRT1_2, 0), c1: solid.vert(xb, hh, z, -side * Math.SQRT1_2, Math.SQRT1_2, 0),
          t0: solid.vert(xb, hh, z, 0, 1, 0), t1: solid.vert(x1, hh, z, 0, 1, 0),
          o0: solid.vert(xl, hl, z, side, 0, 0), o1: solid.vert(xl, 0, z, side, 0, 0),
          s0: strip.vert(x1, hh, z, 0, 1, 0, zurueck / KERB_STRIP_W, (s - stBase) / STRIP_TILE),
          s1: strip.vert(x2, hh, z, 0, 1, 0, (d2 - KERB.w) / KERB_STRIP_W, (s - stBase) / STRIP_TILE),
          w0: walk.vert(x2, hh, z, 0, 1, 0, slabU(side, x2), (s - wBase) / WALK_TILE),
          w1: walk.vert(x3, hh, z, 0, 1, 0, slabU(side, x3), (s - wBase) / WALK_TILE),
          l1: walk.vert(xl, hl, z, 0, 1, 0, slabU(side, xl), (s - wBase) / WALK_TILE),
        };
        for (let k = 0; k < 8; k++) solid.color(COL.kerb.r, COL.kerb.g, COL.kerb.b);
        if (prevRow) {
          const A = prevRow;
          const B = row;
          // rechts liegt die innere Kante bei kleinerem x, links bei größerem: die Vorderseite zeigt so immer nach
          // oben bzw. außen
          const q = (buf, a, b, c, d) => (side > 0 ? buf.quad(a, d, c, b) : buf.quad(a, b, c, d));
          q(solid, A.f0, B.f0, B.f1, A.f1);
          q(solid, A.c0, B.c0, B.c1, A.c1);
          q(solid, A.t0, B.t0, B.t1, A.t1);
          q(solid, A.o0, B.o0, B.o1, A.o1);
          if (Math.max(d2 - zurueck, prevRow.breit) > KERB.w + 0.001) q(strip, A.s0, B.s0, B.s1, A.s1);
          q(walk, A.w0, B.w0, B.w1, A.w1);
          q(walk, A.w1, B.w1, B.l1, A.l1);
        }
        row.breit = d2 - zurueck; // Bordstein und Streifen: In der Parklücke bleibt nur der Bordstein
        prevRow = row;
      }
    }
    // Grünstreifen hinter dem Gehweg (Vorgärten), wo noch Platzhalterhäuser stehen; die Orte des Stadtbaukastens
    // beginnen gleich am Gehweg
    for (const side of kitTown(sec) ? [] : [-1, 1]) {
      let prevPair = null;
      for (let i = 0; i < n; i++) {
        const edge = side < 0 ? X[i].aL : X[i].aR;
        const xa = edge + side * (paveW(ss[i]) - 0.02);
        const xb = xa + side * (KERB.garden + 0.02);
        const l = Math.min(xa, xb);
        const r = Math.max(xa, xb);
        const v = (ss[i] - gBase) / 7;
        const pair = [grass.vert(l, 0, Z[i], 0, 1, 0, l / 7, v), grass.vert(r, 0, Z[i], 0, 1, 0, r / 7, v)];
        if (prevPair) grass.quad(prevPair[0], prevPair[1], pair[1], pair[0]);
        prevPair = pair;
      }
    }
  }

  // --- Schutzplanken -------------------------------------------------------------------------------------------
  if (X[0].rails) {
    const railRange = railSpans(sec, prev, next, sa, sb);
    for (const side of [-1, 1]) {
      // Die rechte Planke der Auffahrt endet an der separat gebauten Autobahn.
      const bisAutobahn = side > 0 && sec.kind === 'auf' && next?.kind === 'ab' && sb === sec.s1;
      for (const [r0, r1, endA, endB] of railRange[side < 0 ? 0 : 1]) {
        railStrip(rails, posts, ss, X, O, side, r0, r1, endA, endB, sRef, bisAutobahn);
      }
    }
  }

  // --- Leitpfosten alle 50 m ---------------------------------------------------------------------------------------
  // (in einer Vorstadt stehen Laternen statt ihrer, kit/vorstadt-plan.js)
  if (!X[0].kerb) {
    const k0 = Math.ceil(sa / 50);
    for (let k = k0; k * 50 < sb; k++) {
      const s = k * 50;
      if (s - sec.s0 < 8 || sec.s1 - s < 8 || onBridge(s)) continue;
      const x = crossSection(sec, prev, next, s, {});
      const inMouth = st && s > st.a - 3 && s < st.b + 3;
      const o = off(s);
      const z = -(s - sRef);
      for (const side of [-1, 1]) {
        // (im Keil stehen sie links wie die Planke erst hinter der Inselspitze: Davor ist alles Sperrfläche, und einer stand
        // hinter etwa jeder vierten Ausfahrt mitten auf ihren Streifen)
        if (side < 0 && inCurve && uOf(s) < RAIL_U) continue;
        if (side < 0 && inMouth) continue;
        if (vororte.some((v) => v.tiefeBei(s, side) > 0)) continue;
        if (gehwege.some(([sg, g0, g1]) => sg === side && s > g0 && s < g1)) continue; // (im Ort stehen keine)
        // (und in einem Dorf ohne Gehweg keiner mitten in einer Einfahrt oder auf dem Weg zu einer Haustür)
        if (doerfer.some((q) => q.side === side && q.plan.wege.some((w) => w.d0 < 0 && s > s00 + w.s0 - 0.3 && s < s00 + w.s1 + 0.3))) continue;
        const xp = side < 0 ? x.aL - (x.rails ? 1.0 : 0.75) : x.aR + (x.rails ? 1.0 : 0.75);
        delineator(solid, xp + o, z, side);
      }
    }
  }

  // --- Äcker und Weiden neben Landstraße und Zubringer (fieldplan.js, flur.js, weide.js, feldbau.js) ------------------
  const fieldBuf = new GeoBuf({ color: true });
  {
    const XF = {};
    const farbe = new THREE.Color();
    // Rand des Straßenbands bei s, je Seite nur einmal gerechnet
    const raender = [new Map(), new Map()];
    const rand = (s, side) => {
      const m = raender[side < 0 ? 0 : 1];
      let x = m.get(s);
      if (x === undefined) {
        crossSection(sec, prev, next, s, XF);
        const band = XF.kerb ? KERB.pave + KERB.garden : XF.rails ? Math.max(VERGE, 1.6) : XF.verge;
        m.set(s, (x = (side < 0 ? XF.aL - band : XF.aR + band) + off(s)));
      }
      return x;
    };
    for (const f of fieldsOf(sec)) {
      const a = Math.max(f.s0, sa);
      const b = Math.min(f.s1, sb);
      if (b <= a) continue; // (auch ein schmaler Rest gehört dazu: In ihm liegt die Wand am Ende des Felds)
      feldFlaechen(f, bestandVon(f, kalender), a, b, { bezug: sRef, schritt: inCurve ? 3 : 8, kalender }, (ecken, farben, us, v, nn) => {
        const e = ecken.map(([d, s, y], i) => {
          const k = fieldBuf.vert(rand(s, f.side) + f.side * d, y, -(s - sRef), ...nn, us[i], v);
          farbe.setRGB(...farben[i], THREE.SRGBColorSpace);
          fieldBuf.color(farbe.r, farbe.g, farbe.b);
          return k;
        });
        fieldBuf.quad(...e);
      });
    }

    // --- Wege, Einfahrten und Gehwege im Dorf (dorfplan.js) --------------------------------------------------------------
    for (const { side, plan } of doerfer) {
      for (const w of plan.wege) {
        const [a, b] = [s00 + w.s0, s00 + w.s1];
        const m = (a + b) / 2;
        if (m < sa || m >= sb) continue;
        const { stein, rgb, muster, je } = BELAG[w.belag];
        // (Steine wie auf dem Gehweg, mit einer Fuge am Rand des Wegs; alles andere im Netz der Äcker)
        const [buf, ku, kv] = stein === 'platte' ? [walk, WALK_SLAB * WALK_NU, WALK_TILE] : stein ? [strip, KERB_STRIP_W, STRIP_TILE] : [fieldBuf, je, 0];
        if (!stein) farbe.setRGB(...ton({ rgb }, w.s0, 0), THREE.SRGBColorSpace);
        const teile = Math.ceil((w.d1 - w.d0) / 8);
        let vorher = null;
        for (let i = 0; i <= teile; i++) {
          const d = w.d0 + ((w.d1 - w.d0) * i) / teile;
          const paar = [a, b].map((s) => {
            const k = buf.vert(rand(s, side) + side * d, WEG_Y, -(s - sRef), 0, 1, 0, (d - w.d0) / ku, stein ? (s - a) / kv : streifen(muster));
            if (!stein) buf.color(farbe.r, farbe.g, farbe.b);
            return k;
          });
          if (vorher) upQuad(buf, vorher[0], vorher[1], paar[1], paar[0]);
          vorher = paar;
        }
      }
    }
    for (const [side, g0, g1, d0, d1, pf] of gehwege) {
      const { h, kante, fuss } = DORFWEG;
      let vorher = null;
      for (let i = 0; i < n; i++) {
        const s = ss[i];
        if (s < g0 - 0.004 || s > g1 + 0.004) continue;
        const [x0, xk, xs, x1] = [d0, d0 + kante, d0 + kante + pf, d1].map((d) => rand(s, side) + side * d);
        const v = (s - wBase) / WALK_TILE;
        const reihe = {
          f0: solid.vert(x0, -fuss, Z[i], -side, 0, 0), f1: solid.vert(x0, h, Z[i], -side, 0, 0),
          k0: solid.vert(x0, h, Z[i], 0, 1, 0), k1: solid.vert(xk, h, Z[i], 0, 1, 0),
          r0: solid.vert(x1, h, Z[i], side, 0, 0), r1: solid.vert(x1, -fuss, Z[i], side, 0, 0),
          w0: walk.vert(xs, h, Z[i], 0, 1, 0, 0, v), w1: walk.vert(x1, h, Z[i], 0, 1, 0, (d1 - d0 - kante - pf) / (WALK_SLAB * WALK_NU), v),
        };
        if (pf) for (const [k, x, u] of [['s0', xk, 0], ['s1', xs, pf / KERB_STRIP_W]]) reihe[k] = strip.vert(x, h, Z[i], 0, 1, 0, u, (s - stBase) / STRIP_TILE);
        for (let k = 0; k < 6; k++) solid.color(COL.kerb.r, COL.kerb.g, COL.kerb.b);
        // die Stirnen an seinen Enden
        for (const [ende, nz] of [[g0, 1], [g1, -1]]) {
          if (Math.abs(s - ende) > 0.004) continue;
          const e = [[x0, -fuss], [x1, -fuss], [x1, h], [x0, h]].map(([x, y]) => solid.vert(x, y, Z[i], 0, 0, nz));
          for (let k = 0; k < 4; k++) solid.color(COL.kerb.r, COL.kerb.g, COL.kerb.b);
          solid.quad(...(side * nz > 0 ? e : e.reverse()));
        }
        if (vorher) {
          const [A, B] = [vorher, reihe];
          const q = (buf, a, b, c, d) => (side > 0 ? buf.quad(a, d, c, b) : buf.quad(a, b, c, d));
          q(solid, A.f0, B.f0, B.f1, A.f1);
          q(solid, A.k0, B.k0, B.k1, A.k1);
          q(solid, A.r0, B.r0, B.r1, A.r1);
          q(walk, A.w0, B.w0, B.w1, A.w1);
          if (pf) q(strip, A.s0, B.s0, B.s1, A.s1);
        }
        vorher = reihe;
      }
    }
  }

  const g = new THREE.Group();
  g.position.z = -sRef;
  const add = (buf, mat, cast = false) => {
    const geo = buf.build();
    if (!geo) return;
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    m.castShadow = cast;
    g.add(nurImBlick(m));
  };
  add(asph, mats.asphalt);
  add(under, mats.asphaltUnder);
  add(grass, mats.grass);
  // Gehweg im Pflaster des Orts (Steckbrief) oder des Dorfs, sonst den Platten des Stadtbaukastens
  const pm = mats.pave(sec.kind === 'stadt' && sec.place >= 0 && places[sec.place] ? profileOf(places[sec.place]).paveKey : doerfer.find((q) => q.plan.pflaster)?.plan.pflaster ?? 'platten');
  add(strip, pm.strip);
  add(walk, pm.walk);
  add(cobble, mats.cobble);
  add(marks, mats.mark);
  add(rails, mats.rail);
  add(fieldBuf, mats.field);
  // Planken und ihre Pfosten werfen keinen Schatten (warum: road.js), Leitpfosten, Bordsteine und Inseln schon
  add(posts, mats.solid);
  add(solid, mats.solid, true);
  return g;
}

/**
 * Markierungen der Parklücke b in einem Stück [sa, sb]: gestrichelte Kante zur Fahrbahn (xr) und ein weißes P, lang gezogen
 * wie jede Schrift auf der Straße, damit man es vom Fahrersitz aus liest. Jeder Strich gehört in das Stück, in dem seine
 * Mitte liegt. links: Linksverkehr. Dort zeichnet das Bild die Welt gespiegelt (world/spiegel.js), das P liegt darum andersherum.
 */
const P_MARKE = { x: 11.62, w: 1.15, s: 6.8, h: 3.6, hw: 0.13 };
export function buchtMarken(marks, b, xr, sa, sb, sRef, links = false) {
  const hier = (s) => s >= sa && s < sb;
  const n = Math.round((b.s1 - b.s0) / 1.8);
  const je = (b.s1 - b.s0) / n;
  for (let i = 0; i < n; i++) {
    const s = b.s0 + (i + 0.5) * je;
    if (hier(s)) markLine(marks, [[xr + 0.02, s - je * 0.27], [xr + 0.02, s + je * 0.27]], 0.06, 1, 1, sRef);
  }
  const P = P_MARKE;
  const s0 = b.s0 + P.s;
  if (!hier(s0)) return;
  const quer = (dx) => P.x + (links ? P.w - dx : dx);
  markLine(marks, [[quer(0), s0], [quer(0), s0 + P.h]], P.hw, 1, 1, sRef);
  // der Bauch: oben am Stamm nach rechts, im Halbkreis (längs gestreckt) zurück
  const r = P.h * 0.27;
  const bauch = [[quer(0), s0 + P.h - P.hw]];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    bauch.push([quer(P.w * 0.45 + Math.sin(a) * P.w * 0.55), s0 + P.h - P.hw - r + Math.cos(a) * r]);
  }
  bauch.push([quer(0), s0 + P.h - P.hw - 2 * r]);
  markLine(marks, bauch, P.hw, 1, 1, sRef);
}

// --- Markierungen als Linienzug und als Fläche (Abschnittskoordinaten [x, s]) --------------------------------------
/** Linienzug pts mit halber Breite hw, Strich/Periode (dash ≥ period: durchgezogen), runde Strichenden. */
export function markLine(marks, pts, hw, dash, period, sRef) {
  const pad = 0.06;
  let along = 0;
  let prev = null;
  for (let i = 0; i < pts.length; i++) {
    const [x, s] = pts[i];
    if (i > 0) along += Math.hypot(x - pts[i - 1][0], s - pts[i - 1][1]);
    // Richtung (gemittelt an Knicken), Querrichtung nach links
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const ds = b[1] - a[1];
    const L = Math.hypot(dx, ds) || 1;
    const nx = -ds / L;
    const ns = dx / L;
    const w = hw + pad;
    const l = marks.vert(x + nx * w, 0, -(s + ns * w - sRef), 0, 1, 0);
    marks.markAttr(along, w, hw, 0, dash, period);
    const r = marks.vert(x - nx * w, 0, -(s - ns * w - sRef), 0, 1, 0);
    marks.markAttr(along, -w, hw, 0, dash, period);
    if (prev) upQuad(marks, prev[0], prev[1], r, l);
    prev = [l, r];
  }
}
/** Gefüllte konvexe Fläche (Wartelinie, Dreieck): ohne Kantenglättung im Shader (die Kanten glättet MSAA). */
function markFill(marks, pts, sRef) {
  const ids = pts.map(([x, s]) => {
    const i = marks.vert(x, 0, -(s - sRef), 0, 1, 0);
    marks.markAttr(0, 0, 50, 0, 1, 1);
    return i;
  });
  for (let k = 1; k < ids.length - 1; k++) upTri(marks, ids[0], ids[k], ids[k + 1]);
}
/** Dreieck/Viereck mit Vorderseite nach oben (+y), egal in welcher Reihenfolge die Ecken kommen. */
export function upTri(buf, a, b, c) {
  const P = buf.pos;
  const ax = P[a * 3];
  const az = P[a * 3 + 2];
  const cr = (P[b * 3] - ax) * (P[c * 3 + 2] - az) - (P[b * 3 + 2] - az) * (P[c * 3] - ax);
  // cr = −((b − a) × (c − a)).y: die Normale zeigt nach oben, wenn cr < 0
  if (cr < 0) buf.tri(a, b, c);
  else buf.tri(a, c, b);
}
export function upQuad(buf, a, b, c, d) {
  upTri(buf, a, b, c);
  upTri(buf, a, c, d);
}

/**
 * Stummel: Asphalt, Eckausrundungen, Bankette, Rand- und Mittellinien, Wartelinie und Dreieck „Vorfahrt gewähren“ für die
 * Einmündung (Abschnittskoordinaten, Bezug sRef; ss: Stützstellen des Stücks).
 */
function stubInto(asph, marks, grass, st, sRef, prev, sec, next, ss) {
  const tile = ASPHALT_TILE;
  const base = uvBase(sRef, tile);
  const gBase = uvBase(sRef, 7);
  const Va = (x, s) => asph.vert(x, 0, -(s - sRef), 0, 1, 0, x / tile, (s - base) / tile);
  const Vg = (x, s, gnd) => grass.vert(x, 0, -(s - sRef), 0, 1, 0, x / 7, (s - gBase) / 7, gnd);
  const { R } = st;
  // Der Stummel setzt an unserem Rand an, Mündung und Ausrundungen an denselben Stützstellen wie er: Unter unserer Straße
  // lägen zwei Beläge auf gleicher Höhe und tauschten von Bild zu Bild die Plätze (ground.js UNTER_Y), und zwischen
  // verschiedenen Stützstellen klaffte im Bogen eine haarfeine Ritze, in der für ein Bild der Boden aufblitzt.
  // Wie buildPiece die 5 mm am Stückende addieren und abziehen. Genau auf der Grenze kann
  // die Differenz der beiden Streckenwerte durch Rundung etwas größer als 5 mm sein.
  const eigen = st.rand.map((m) => ss.find((s) => m >= s - 0.005 && m <= s + 0.005) ?? m);
  const [a, , sN] = eigen; // Anfang der Ausrundung, nahe Kante der Mündung (kleineres s)
  const [sF, , b] = eigen.slice(-3); // ferne Kante, Ende der Ausrundung
  const stellen = [...eigen, ...ss.filter((s) => s > a && s < b && !eigen.includes(s))].sort((p, q) => p - q);
  const nah = (s) => s < st.cut || (s === st.cut && st.at === 'end'); // wie crossSection
  // quer von unserem Rand weg, dabei auch die Stellen, an denen die Ausrundungen enden
  const xi = Math.min(st.near, st.far) - 1;
  const quer = [...new Set([st.near - R, st.far - R, ...Array.from({ length: 9 }, (_, k) => xi + ((st.x1 - xi) * k) / 8)])].sort((p, q) => q - p);
  let vor = null;
  for (const s of stellen) {
    if (s < sN || s > sF) continue;
    const reihe = [nah(s) ? st.near : st.far, ...quer].map((x) => Va(x, s));
    if (vor) for (let k = 1; k < reihe.length; k++) upQuad(asph, vor[k - 1], vor[k], reihe[k], reihe[k - 1]);
    vor = reihe;
  }
  // Eckausrundungen (Fächer von der Ecke aus) und Bankett um sie herum und am Stummel entlang (Breite vw wie das Bankett
  // der Straße, die dort an die Ecke stößt)
  const N = 14;
  const nearQ = st.at === 'start' ? prev : sec;
  const farQ = st.at === 'start' ? sec : next;
  const vwOf = (q) => Math.min(R - 1, q ? VIS[q.profile].verge || VERGE : VERGE);
  const corner = (ex, es, cs, vw) => {
    // Ecke (ex, es); Kreismitte (cx, cs), cs = a: nahe Ecke (Kreis bei kleinerem s), cs = b: ferne Ecke
    const cx = ex - R;
    const r = Math.sign(es - cs);
    // Bogen von unserem Rand (k = 0) bis zum Rand des Stummels (k = N), d Meter weiter außen als der Asphalt
    const bogen = (k, d) => {
      if (k === 0) return [ex + d, cs];
      if (k === N) return [cx, es + r * d];
      const t = (k / N) * Math.PI * 0.5;
      return [cx + (R + d) * Math.cos(t), cs + (es - cs + r * d) * Math.sin(t)];
    };
    const ecke = Va(ex, es);
    // die beiden geraden Kanten von der Ecke weg, mit den Stützstellen unseres Rands und des Stummels
    const laengs = stellen.filter((s) => r * (es - s) > 0).sort((p, q) => r * (q - p)).map((s) => Va(ex, s));
    const seitlich = quer.filter((x) => x < ex && x >= cx).map((x) => Va(x, es));
    let vorher = null;
    let gras = null;
    for (let k = 0; k <= N; k++) {
      const A = k === 0 ? laengs.at(-1) : k === N ? seitlich.at(-1) : Va(...bogen(k, 0));
      if (k === 1) [ecke, ...laengs].forEach((v, i, l) => i && upTri(asph, A, l[i - 1], v));
      else if (k === N) [ecke, ...seitlich].forEach((v, i, l) => i && upTri(asph, vorher, l[i - 1], v));
      else if (k > 1) upTri(asph, ecke, vorher, A);
      vorher = A;
      const reihe = bankettReihen(vw).map((d, i) => Vg(...bogen(k, d), i > 1 ? 1 : 0));
      if (gras) for (let i = 1; i < 3; i++) upQuad(grass, gras[i - 1], gras[i], reihe[i], reihe[i - 1]);
      gras = reihe;
    }
    const ende = bankettReihen(vw).map((d, i) => Vg(st.x1, es + r * d, i > 1 ? 1 : 0));
    for (let i = 1; i < 3; i++) upQuad(grass, gras[i - 1], gras[i], ende[i], ende[i - 1]);
  };
  corner(st.near, sN, a, vwOf(nearQ));
  corner(st.far, sF, b, vwOf(farQ));
  // Randlinien: um die Ecke von unserer Randlinie in die des Stummels
  const eoff = (q) => (q ? VIS[q.profile].eL - VIS[q.profile].aL : 0.25);
  const edge = (ex, es, sg, off) => {
    const cx = ex - R;
    const cs = es + sg * R;
    const pts = [];
    for (let k = 0; k <= N; k++) {
      const t = (k / N) * Math.PI * 0.5;
      pts.push([cx + (R + off) * Math.cos(t), cs - sg * (R + off) * Math.sin(t)]);
    }
    pts.push([st.x1 + 3, es - sg * off]);
    markLine(marks, pts, 0.07, 1, 1, sRef);
  };
  edge(st.near, sN, -1, eoff(nearQ));
  edge(st.far, sF, 1, eoff(farQ));
  // Mittellinie (zweispurig): an der Einmündung durchgezogen, dann gestrichelt
  const xm = Math.min(st.near, st.far) - 1.2;
  if (st.two) {
    markLine(marks, [[xm, st.s], [xm - 8, st.s]], 0.06, 1, 1, sRef);
    markLine(marks, [[xm - 8 - 3, st.s], [st.x1 + 3, st.s]], 0.06, 3, 6, sRef);
  }
  // Wartelinie (Breitstrich 0,5 m, Striche 0,5 m, Lücken 0,25 m) über die einmündende Spur
  const wa = st.inA + 0.25;
  const wb = st.inB - 0.15;
  const nBlk = Math.max(1, Math.floor((wb - wa + 0.25) / 0.75));
  const off0 = wa + (wb - wa - (nBlk * 0.75 - 0.25)) / 2;
  for (let k = 0; k < nBlk; k++) {
    const s0 = off0 + k * 0.75;
    markFill(marks, [[st.wait - 0.25, s0], [st.wait + 0.25, s0], [st.wait + 0.25, s0 + 0.5], [st.wait - 0.25, s0 + 0.5]], sRef);
  }
  // Dreieck „Vorfahrt gewähren“ davor, Spitze zum ankommenden Wagen
  const sc = (st.inA + st.inB) / 2;
  const xt = st.wait - 2.6;
  markFill(marks, [[xt, sc - 0.55], [xt, sc + 0.55], [xt - 2.6, sc]], sRef);
}

/** Höhe der Brunneninsel (Bordstein): darauf steht der Brunnen. */
export const ISLAND_H = 0.14;

/** Runde Insel: Bordstein (Stirn, abgerundete Oberkante) und gepflasterte Fläche, Mitte x, z, Radius r, Höhe h. */
function islandInto(solid, cobble, x, z, r, h) {
  const N = 64;
  const kw = 0.24; // Breite des Bordsteins oben
  const col = COL.kerb;
  const ring = [];
  for (let k = 0; k <= N; k++) {
    const a = (k / N) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // Stirn (außen, senkrecht), Fase, Oberseite
    const v = [
      solid.vert(x + c * r, 0, z + s * r, c, 0, s),
      solid.vert(x + c * r, h - 0.025, z + s * r, c, 0, s),
      solid.vert(x + c * r, h - 0.025, z + s * r, c * 0.7, 0.7, s * 0.7),
      solid.vert(x + c * (r - 0.025), h, z + s * (r - 0.025), c * 0.7, 0.7, s * 0.7),
      solid.vert(x + c * (r - 0.025), h, z + s * (r - 0.025), 0, 1, 0),
      solid.vert(x + c * (r - kw), h, z + s * (r - kw), 0, 1, 0),
    ];
    for (let i = 0; i < v.length; i++) solid.color(col.r, col.g, col.b);
    if (k > 0) {
      const p = ring[k - 1];
      solid.quad(p[0], p[1], v[1], v[0]);
      solid.quad(p[2], p[3], v[3], v[2]);
      solid.quad(p[4], p[5], v[5], v[4]);
    }
    ring.push(v);
  }
  // Pflaster (Fächer von der Mitte), Texturkoordinaten in Metern wie der Platz
  const ri = r - kw;
  const mid = cobble.vert(x, h, z, 0, 1, 0, x / COBBLE_TILE, -z / COBBLE_TILE);
  let prev = -1;
  for (let k = 0; k <= N; k++) {
    const a = (k / N) * Math.PI * 2;
    const px = x + Math.cos(a) * ri;
    const pz = z + Math.sin(a) * ri;
    const i = cobble.vert(px, h, pz, 0, 1, 0, px / COBBLE_TILE, -pz / COBBLE_TILE);
    if (prev >= 0) cobble.tri(mid, i, prev);
    prev = i;
  }
}

/**
 * Wo stehen Planken (je Seite [[s0, s1, Anfang mit Endstück, Ende mit Endstück], …]) im Stück [sa, sb]?
 * Rechts läuft die Planke der Autobahn in die der Rampe über (kein Endstück); links beginnt sie im Keil erst bei
 * RAIL_U. An Übergängen zu Abschnitten ohne Planken enden sie mit einem abgesenkten Endstück.
 */
function railSpans(sec, prev, next, sa, sb) {
  const has = (q) => !!q && q.kind !== 'ab' && VIS[q.profile].rails;
  let l0 = sec.s0;
  let l1 = sec.s1;
  let r0 = sec.s0;
  let r1 = sec.s1;
  let eL0 = !has(prev);
  let eL1 = !has(next);
  let eR0 = !has(prev);
  let eR1 = !has(next);
  if (sec.kind === 'ramp' && prev && prev.kind === 'ab') {
    l0 = sec.s0 + RAIL_U;
    eL0 = true;
    eR0 = false;
  }
  if (sec.kind === 'auf' && next && next.kind === 'ab') {
    l1 = sec.s1 - RAIL_U;
    eL1 = true;
    eR1 = false;
  }
  // links mündet ein Stummel: dort ist die Planke unterbrochen (sie endet kurz vor und beginnt kurz nach der Mündung)
  const st = stubOf(sec, prev, next);
  if (st && st.at === 'start') {
    l0 = st.b + 2;
    eL0 = true;
  }
  if (st && st.at === 'end') {
    l1 = st.a - 2;
    eL1 = true;
  }
  if (sec.kind === 'ramp' && next && stubOf(next, sec, null)) {
    l1 = sec.s1 - 3;
    eL1 = true;
  }
  if (sec.kind === 'auf' && prev && stubOf(prev, null, sec)) {
    l0 = sec.s0 + 3;
    eL0 = true;
  }
  const clip = (a, b, ea, eb) => {
    const x0 = Math.max(a, sa);
    const x1 = Math.min(b, sb);
    return x1 > x0 + 0.01 ? [[x0, x1, ea && a >= sa - 1e-6, eb && b <= sb + 1e-6]] : [];
  };
  return [clip(l0, l1, eL0, eL1), clip(r0, r1, eR0, eR1)];
}

// Die fünf Flächen sind für alle Pfosten gleich. Nur Lage und Index ändern sich.
const pfosten = new GeoBuf({ color: true, uv: false });
boxInto(pfosten, 0, 0.4, 0, 0.05, 0.4, 0.035, COL.post);
function plankenpfosten(posts, x, z) {
  const { pos, nrm, col, idx } = pfosten;
  const start = posts.count;
  for (let i = 0; i < pos.length; i += 3) {
    posts.vert(x + pos[i], pos[i + 1], z + pos[i + 2], nrm[i], nrm[i + 1], nrm[i + 2]);
    posts.color(col[i], col[i + 1], col[i + 2]);
  }
  for (let i = 0; i < idx.length; i += 3) posts.tri(start + idx[i], start + idx[i + 1], start + idx[i + 2]);
}

/** Schutzplanke (W-Profil wie an der Autobahn) mit Pfosten alle 2 m; Endstücke senken sich auf 4 m in den Boden. */
function railStrip(rails, posts, ss, X, O, side, s0, s1, endA, endB, sRef, bisAutobahn) {
  const y0 = 0.52;
  const y1 = 0.84;
  // eigene Stützstellen im Bereich [s0, s1] (die Endstücke brauchen feine Schritte)
  const pts = [];
  // Beide Durchgänge laufen vorwärts. Den Querschnitt nur am Anfang neu suchen.
  let i = 0;
  const at = (s) => {
    // lineare Interpolation der vorberechneten Querschnitte
    while (i < ss.length - 2 && ss[i + 1] < s) i++;
    const t = Math.min(1, Math.max(0, (s - ss[i]) / Math.max(1e-6, ss[i + 1] - ss[i])));
    const xa = side < 0 ? X[i].aL - RAIL_OUT : X[i].aR + X[i].railOutR;
    const xb = side < 0 ? X[i + 1].aL - RAIL_OUT : X[i + 1].aR + X[i + 1].railOutR;
    return xa + (xb - xa) * t + O[i] + (O[i + 1] - O[i]) * t;
  };
  for (let s = s0; s < s1;) {
    pts.push(s);
    const fine = (endA && s - s0 < 4) || (endB && s1 - s < 4);
    s = Math.min(s1, s + (fine ? 1 : 3));
    if (s >= s1) pts.push(s1);
  }
  const drop = (s) => {
    const a = endA ? Math.min(1, (s - s0) / 4) : 1;
    const b = endB ? Math.min(1, (s1 - s) / 4) : 1;
    return sstep(Math.min(a, b));
  };
  const facing = -side; // Vorderseite zur Fahrbahn
  let prev = null;
  for (const s of pts) {
    const x = at(s);
    const k = drop(s);
    const z = -(s - sRef);
    const ya = y0 * k;
    const yb = 0.12 + (y1 - 0.12) * k;
    // Textur wie an der Autobahn (4 m je Kachel), Bezug ein Vielfaches davon (kleine Zahlen)
    const u = s / 4 - Math.floor(sRef / 4);
    const a = rails.vert(x, ya, z, facing, 0, 0, u, 0);
    const b = rails.vert(x, yb, z, facing, 0, 0, u, 1);
    const c = rails.vert(x - RAIL_KANTE.tief * facing, yb - RAIL_KANTE.hinab, z, 0, 1, 0, u, 0);
    const d = rails.vert(x, yb, z, 0, 1, 0, u, 1);
    if (prev) {
      if (side > 0) {
        rails.quad(prev.a, a, b, prev.b);
        rails.quad(prev.c, c, d, prev.d);
      } else {
        rails.quad(prev.a, prev.b, b, a);
        rails.quad(prev.c, prev.d, d, c);
      }
    }
    prev = { a, b, c, d };
  }
  // Der Pfosten auf der Stückgrenze gehört dem Folgestück. Nur an der
  // Autobahn baut kein Folgestück diesen letzten Pfosten der Auffahrt.
  i = 0;
  for (let s = Math.ceil(s0 / 2) * 2; s <= s1; s += 2) {
    if (s === s1 && !bisAutobahn) break;
    if ((endA && s - s0 < 3) || (endB && s1 - s < 3)) continue;
    // Pfosten 0,17 m hinter der Planke (wie an der Autobahn)
    plankenpfosten(posts, at(s) + side * 0.17, -(s - sRef));
  }
}

/** Leitpfosten: weiß, schwarzes Band, rechts ein oranger Rückstrahler, links zwei weiße (wie in Deutschland). */
function delineator(buf, x, z, side) {
  boxInto(buf, x, 0.33, z, 0.06, 0.35, 0.06, COL.white);
  boxInto(buf, x, 0.805, z, 0.062, 0.125, 0.062, COL.black);
  boxInto(buf, x, 1.0, z, 0.06, 0.07, 0.06, COL.white);
  // Rückstrahler zur Fahrbahn hin (nach +z, dem Fahrer entgegen)
  if (side > 0) boxInto(buf, x, 0.81, z + 0.07, 0.025, 0.06, 0.012, COL.orange);
  else for (const dy of [-0.04, 0.04]) boxInto(buf, x, 0.81 + dy, z + 0.07, 0.022, 0.022, 0.012, COL.white);
}
