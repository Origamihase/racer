// Gesicht und Einzelheiten der Pkw (models/karosserie.js): Scheinwerfer, Grill, Stoßfänger, Rückleuchten, Fugen, Griffe,
// Spiegel, Wischer und was man durch die Scheiben sieht. Fast alles liegt als Auflage auf dem Blech oder dem Glas
// (models/blech.js Grund); wo es sitzt, steht je Typ in models/autotypen.js. Die mittlere Form (stufe 1) und die ferne (2)
// haben nur, was man dort noch sieht: Leuchten, Grill, Stoßfänger, Spiegel. (In stehenden Wagen fehlen die Leute:
// world/kit/standwagen.js lässt sie aus dem Netz.)
import { lerp } from '../util.js';
import { band, imFeld, Netz, oval, quader, ring, rundeck, stab, teilfeld } from './blech.js';
import { SCHILD_FELD_ANTEIL } from './fernform.js';

const { abs, acos, cos, hypot, max, min, PI, sin, sqrt } = Math;

/** Ort auf der Haut: ['v', x, y] vorn quer, ['s', u, y] an der Seite längs, ['h', x, y] hinten quer → [Weg t, Höhe y]. */
const ort = (K, [wo, a, y]) => [wo === 'v' ? K.G.vorn(a) : wo === 's' ? K.G.seite(a) : K.G.hinten(a), y];
/** Umriss mit runden Ecken, so fein wie die Form: K.rund Stücke je Ecke (mittel und fern eckig), klein: nur nah rund. */
const ecken = (K, e, radius, klein = false) => rundeck(e, radius, klein && K.rund < 2 ? 0 : K.rund);
/** Feld um die Wagenmitte (vorn oder hinten), halbe Breite und Höhe unten und oben: die rechte Hälfte genügt. */
const mittig = (K, wo, [x0, y0], [x1, y1]) => {
  const m = wo === 'v' ? 0 : K.G.lang;
  const e = (x, y) => (wo === 'v' ? [K.G.vorn(x), y] : [K.G.hinten(x), y]);
  const [p, q] = [e(x0, y0), e(x1, y1)];
  return [[2 * m - p[0], y0], p, q, [2 * m - q[0], y1]];
};

// ---------------------------------------------------------------------------
// Vorn

/** Tagfahrlicht, wenn der Typ kein eigenes hat: ein Band am unteren Rand, außen nach oben (Anteile im Scheinwerfer). */
const TAG = [[0.05, 0.15], [0.4, 0.15], [0.86, 0.19], [0.925, 0.45], [0.9, 0.78]];
/** Linsen im Scheinwerfer, wenn der Typ keine eigenen hat: Felder [a0, a1, b0, b1] in Anteilen. */
const LINSEN = [[0.12, 0.4, 0.34, 0.86], [0.47, 0.72, 0.36, 0.86]];
/** Was in so einem Feld leuchtet: Außen herum ist es ein Rand aus Chrom. */
const IM_RAND = [0.13, 0.87, 0.16, 0.84];
/** Halbmesser einer Nebelleuchte (nah ein Zwölfeck). */
const NEBEL = 0.027;
/** Fläche eines Ovals aus m Ecken. */
const scheibe = (ra, rb, m) => (m / 2) * sin((2 * PI) / m) * ra * rb;

/** Umriss u um den runden Scheinwerfer S drehen. */
const augenDreh = (K, S, u) => {
  const [a, b] = ort(K, S.oval);
  const w = S.dreh ?? 0;
  return u.map(([x, y]) => [a + (x - a) * cos(w) - (y - b) * sin(w), b + (x - a) * sin(w) + (y - b) * cos(w)]);
};
/** Ring im runden Scheinwerfer: außen k, so breit wie breit (Anteile des Radius), aus m Stücken. */
const augenRing = (K, S, k, breit, m) => {
  const [a, b] = ort(K, S.oval);
  const [ra, rb] = S.r;
  return ring(a, b, ra * k, rb * k, min(ra, rb) * breit, m).map((u) => augenDreh(K, S, u));
};

/** Runder Scheinwerfer: unter klarem Glas ein Ring aus Tagfahrlicht um die Linse. dazu: siehe scheinwerfer. */
function augen(n, K, S, dazu) {
  const { haut } = K.auf;
  const [a, b] = ort(K, S.oval);
  const [ra, rb] = S.r;
  const rund = K.rund > 1 ? 16 : 12;
  const o = (k, spalte, l, m = rund) => haut.auflegen(n, augenDreh(K, S, oval(a, b, ra * k, rb * k, m)), spalte, { ueber: 0.004 + 0.0015 * l, lage: 1 + l, glatt: K.glasig });
  if (!K.fein) {
    const d = min(ra, rb) * 0.15;
    if (K.stufe === 1) {
      o(1.1, 'chrom', 0, 10);
      o(0.95, 'glas', 1, 8);
      o(0.86, 'tagfahr', 2, 8);
      haut.auflegen(n, augenDreh(K, S, oval(a, b, ra * 0.86 - d * 1.09, rb * 0.86 - d * 1.09, 8)), 'glas', { ueber: 0.0085, lage: 4 });
      o(0.478, 'linse', 4, 6);
      return;
    }
    o(1.1, 'glas', 0, 8);
    const licht = scheibe(ra * 0.86, rb * 0.86, 16) - scheibe(ra * 0.86 - d, rb * 0.86 - d, 16) + scheibe(ra * 0.44, rb * 0.44, 16);
    o(sqrt((licht + dazu) / scheibe(ra, rb, 8)), 'linse', 1, 8);
    return;
  }
  o(1.1, 'chrom', 0);
  o(1, 'glas', 1);
  for (const u of augenRing(K, S, 0.86, 0.15, rund)) haut.auflegen(n, u, 'tagfahr', { ueber: 0.007, lage: 3, glatt: K.glasig });
  o(0.56, 'chrom', 2);
  o(0.44, 'linse', 3);
}

/**
 * Scheinwerfer S. Mittel und fern sind sie einfacher, geben aber so viel Licht wie nah: Sonst würde der Gegenverkehr
 * nachts bei jedem Wechsel der Form heller oder dunkler. nebel: die Nebelleuchten, die fern darin aufgehen.
 */
export function scheinwerfer(n, K, S, nebel = []) {
  const dazu = nebel.length * scheibe(NEBEL, NEBEL, 12);
  if (S.oval) {
    augen(n, K, S, dazu);
    return;
  }
  const { haut } = K.auf;
  const e = S.ecken.map((o) => ort(K, o));
  const am = (q) => imFeld(e, q);
  if (!K.fein) {
    const l = S.linsen ?? LINSEN;
    const breit = S.tagBreit ?? 0.016;
    const tag = (S.tag ?? TAG).map(am);
    haut.auflegen(n, e, 'glas', { ueber: 0.005 });
    if (K.stufe === 1) {
      for (const q of l) {
        const f = teilfeld(e, ...q);
        haut.auflegen(n, f, 'chrom', { ueber: 0.007, lage: 2 });
        haut.auflegen(n, teilfeld(f, ...IM_RAND), 'linse', { ueber: 0.008, lage: 3 });
      }
      haut.alle(n, band(tag, breit), 'tagfahr', { ueber: 0.009, lage: 3 });
      return;
    }
    // fern ein helles Feld, so groß wie Linsen und Tagfahrlicht zusammen
    const ganz = abs(e.reduce((s, q, i) => s + q[0] * e[(i + 1) % 4][1] - e[(i + 1) % 4][0] * q[1], 0)) / 2;
    const feld = ([a, b, c, d]) => (b - a) * (d - c);
    const hell = l.reduce((s, q) => s + feld(q), 0) * feld(IM_RAND) + (tag.reduce((s, q, i) => s + (i ? hypot(q[0] - tag[i - 1][0], q[1] - tag[i - 1][1]) : 0), 0) * breit + dazu) / ganz;
    const h = min(0.86, hell / 0.8) / 2;
    haut.auflegen(n, teilfeld(e, 0.1, 0.9, 0.5 - h, 0.5 + h), 'linse', { ueber: 0.008, lage: 2 });
    return;
  }
  haut.auflegen(n, ecken(K, e, S.rund ?? 0.03), 'glas', { glatt: K.glasig });
  for (const q of S.linsen ?? LINSEN) {
    const f = teilfeld(e, ...q);
    haut.auflegen(n, ecken(K, f, 0.032), 'chrom', { ueber: 0.006, lage: 2, glatt: K.glasig });
    haut.auflegen(n, ecken(K, teilfeld(f, ...IM_RAND), 0.024, true), 'linse', { ueber: 0.0075, lage: 3, glatt: K.glasig });
  }
  haut.alle(n, band((S.tag ?? TAG).map(am), S.tagBreit ?? 0.016), 'tagfahr', { ueber: 0.0075, lage: 3 });
}

/** Grill, Einlässe und Nebelleuchten (g: models/autotypen.js gesicht). */
export function vorn(n, K, g) {
  const { haut } = K.auf;
  for (const G of g.grill ?? []) {
    const e = mittig(K, 'v', G.unten, G.oben);
    const mitRand = (r) => [[e[0][0] - r, e[0][1] - r], [e[1][0] + r, e[1][1] - r], [e[2][0] + r, e[2][1] + r], [e[3][0] - r, e[3][1] + r]];
    const r = 0.016;
    if (K.stufe === 2) {
      // (hell genug für grillFern: helle Streben, oder nur ein Rahmen aus Chrom um einen schmalen Schlitz)
      const schlitz = G.rahmen === 'chrom' && !G.streben;
      haut.auflegen(n, schlitz ? mitRand(r) : e, schlitz || G.strebe === 'chrom' || G.strebe === 'felge' ? 'grillFern' : 'einlass');
      continue;
    }
    if (G.rahmen) haut.auflegen(n, rundeck(mitRand(r), (G.rund ?? 0.03) + r, K.rund), G.rahmen);
    haut.auflegen(n, ecken(K, e, G.rund ?? 0.03), 'einlass', G.rahmen ? { ueber: 0.006, lage: 2 } : undefined);
    const [q, hoehe] = [G.streben ?? 3, G.dick ?? 0.009];
    for (let k = 1; k <= q; k++) {
      const t = k / (q + 1);
      haut.auflegen(n, teilfeld(e, 0.03, 0.97, t - hoehe / 2 / (e[3][1] - e[0][1]), t + hoehe / 2 / (e[3][1] - e[0][1])), G.strebe ?? 'felgeTief', { ueber: 0.008, lage: 3 });
    }
  }
  for (const [orte, rund, spalte, l = 1] of g.vorn ?? []) haut.auflegen(n, ecken(K, orte.map((o) => ort(K, o)), rund), spalte ?? 'einlass', { ueber: 0.002 + 0.002 * l, lage: l });
  if (K.stufe === 2) return;
  const m = [4, 8, 12, 12][K.rund];
  const r = NEBEL * sqrt(scheibe(1, 1, 12) / scheibe(1, 1, m));
  for (const o of g.nebel ?? []) {
    const [a, b] = ort(K, o);
    if (K.rund > 1) haut.auflegen(n, oval(a, b, 0.036, 0.036, m), 'chrom', { ueber: 0.006, lage: 2 });
    haut.auflegen(n, oval(a, b, r, r, m), 'linse', { ueber: 0.0075, lage: 3 });
  }
}

/** Neutrales Zeichen vorn und hinten (keine echte Marke): ein Ring aus Chrom auf einer dunklen Scheibe. */
export function zeichen(n, K, t, y, r = 0.05) {
  if (K.rund < 2) {
    K.auf.haut.auflegen(n, oval(t, y, r, r, 8), 'chrom', { ueber: 0.01, lage: 4 });
    K.auf.haut.auflegen(n, oval(t, y, r * 0.55, r * 0.55, 6), 'rahmen', { ueber: 0.013, lage: 5 });
    return;
  }
  K.auf.haut.auflegen(n, oval(t, y, r, r, 14), 'rahmen', { ueber: 0.01, lage: 4 });
  K.auf.haut.alle(n, ring(t, y, r * 0.86, r * 0.86, r * 0.27), 'chrom', { ueber: 0.013, lage: 5 });
}

// ---------------------------------------------------------------------------
// Hinten

/** Worauf eine Rückleuchte liegt und ihre Ecken darauf: die Haut oder eine ebene Rückwand (auf, Ecken dort [x, y]). */
const leuchtenOrt = (K, R) => (R.auf ? [K.auf[R.auf], R.ecken, null] : [K.auf.haut, R.ecken.map((o) => ort(K, o)), K.glasig]);

/** Rückleuchte: rotes Glas, darin Rücklicht (band), Bremslicht und Rückfahrlicht. */
export function leuchteHinten(n, K, R) {
  const [haut, e, glatt] = leuchtenOrt(K, R);
  const baender = R.band ?? [[[[0.05, 0.84], [0.45, 0.84], [0.88, 0.82], [0.94, 0.55], [0.92, 0.2]], 0.022]];
  const bremse = R.bremse ?? [[0.1, 0.8, 0.2, 0.62]];
  if (K.stufe === 2) {
    // so hell wie die Nahform: oben ein Feld so groß wie die Bänder des Rücklichts, darunter eins wie die Bremslichter
    haut.auflegen(n, e, 'lichtGlas', { ueber: 0.005 });
    const weit = (P) => P.reduce((a, q, i) => (i ? a + hypot(q[0] - P[i - 1][0], q[1] - P[i - 1][1]) : 0), 0);
    const rueck = baender.reduce((a, [punkte, breit]) => a + weit(punkte.map((q) => imFeld(e, q))) * breit, 0) / (weit([e[0], e[1]]) * weit([e[0], e[3]]));
    const stopp = bremse.reduce((a, [s0, s1, t0, t1]) => a + (s1 - s0) * (t1 - t0), 0);
    for (const [teil, anteil, t] of [['licht', rueck, 0.71], ['bremse', stopp, 0.28]]) {
      const h = min(0.42, anteil / 0.87) / 2;
      haut.auflegen(n, teilfeld(e, 0.05, 0.92, t - h, t + h), teil, { ueber: 0.008, lage: 2 });
    }
    return;
  }
  haut.auflegen(n, ecken(K, e, R.rund ?? 0.03), 'lichtGlas', { ueber: 0.005, glatt });
  const o = { ueber: 0.0075, lage: 3, glatt };
  for (const [punkte, breit] of baender) haut.alle(n, band(punkte.map((q) => imFeld(e, q)), breit), 'licht', o);
  for (const q of bremse) haut.auflegen(n, ecken(K, teilfeld(e, ...q), 0.016, true), 'bremse', o);
  for (const q of R.rueckfahr ?? []) haut.auflegen(n, ecken(K, teilfeld(e, ...q), 0.01, true), 'klarglas', o);
}

function hinten(n, K, g) {
  const { haut } = K.auf;
  const nah = K.fein;
  for (const [a, b, rund, spalte, l = 1] of g.mitte ?? []) if (nah || (spalte !== 'fuge' && spalte !== 'chrom')) haut.auflegen(n, ecken(K, mittig(K, 'h', a, b), rund), spalte, { ueber: 0.002 + 0.003 * l, lage: l });
  for (const [orte, rund, spalte] of g.hinten ?? []) if (nah || spalte === 'lippe') haut.auflegen(n, ecken(K, orte.map((o) => ort(K, o)), rund), spalte, { ueber: 0.006, lage: 2 });
  if (!nah) return;
  for (const [x, y, b, h] of g.auspuff ?? []) {
    const [a] = ort(K, ['h', x, y]);
    const f = (k) => [[a - b * k, y - h * k], [a + b * k, y - h * k], [a + b * k, y + h * k], [a - b * k, y + h * k]];
    haut.auflegen(n, ecken(K, f(1), h * 0.9), 'chrom', { ueber: 0.02, lage: 3 });
    haut.auflegen(n, ecken(K, f(0.72), h * 0.6, true), 'rahmen', { ueber: 0.022, lage: 4 });
  }
}

/** Mitte des Kennzeichens hinten und vorn: [y, z] (die Tafel steht senkrecht davor). tafel: [vorn y, hinten y, hinten u]. */
export function tafelOrt(K, g) {
  const [yv, yh, uh] = g.tafel ?? [0.47, 0.66];
  const tief = (t, y, f) => f(...[-0.054, 0, 0.054].map((d) => K.haut.f(t, y + d)[2]));
  return { vorn: [yv, tief(0, yv, min) - 0.014], hinten: [yh, (uh ? K.z(uh) : tief(K.G.lang, yh, max)) + 0.014] };
}

/**
 * Fernform: die Kennzeichen als Felder der Palette (nah sind sie ein eigenes Netz mit der Schrift), links das blaue.
 */
export function tafeln(n, { vorn: [yv, zv], hinten: [yh, zh] }) {
  const x = 0.26 - 0.52 * SCHILD_FELD_ANTEIL;
  const feld = (x0, x1, y, z, d, teil) => n.quad([x0, y - 0.056, z], [x1, y - 0.056, z], [x1, y + 0.056, z], [x0, y + 0.056, z], teil, [0, 0, d], 2);
  n.beide(() => {
    for (const [y, z, d] of [[yh, zh, 1], [yv, zv, -1]]) {
      feld(-0.26 * d, -x * d, y, z, d, 'schildFeld');
      feld(-x * d, 0.26 * d, y, z, d, 'schild');
    }
  });
}

/**
 * Blinker einer Seite (s: 1 rechts, −1 links): vorn das Tagfahrlicht in Orange, hinten ein Feld der Rückleuchte, dazu
 * ein Streifen außen am Spiegel. Ein eigenes Netz, das nur zu sehen ist, solange er leuchtet (models/vehicles.js). Für
 * die mittlere und die ferne Form (stufe 1, 2) sind die Felder größer (blinkerWeit).
 */
export function blinker(K, s, stufe) {
  const n = new Netz();
  const g = K.p.gesicht;
  const R = g.rueckleuchten;
  if (stufe > 0) {
    const [auf, e] = leuchtenOrt(K, R);
    blinkerWeit(n, K, g.scheinwerfer, [auf, e, K.mitte + 0.03], stufe);
    return n.einzeln(s);
  }
  blinkerVorn(n, K, g.scheinwerfer);
  const [grund, e, glatt] = leuchtenOrt(K, R);
  for (const q of R.blinker ?? [[0.34, 0.86, 0.2, 0.62]]) grund.auflegen(n, rundeck(teilfeld(e, ...q), 0.016, 2), 'blinker', { ueber: 0.012, lage: 0, glatt });
  // am Spiegel um das Gehäuse herum, vier Millimeter davor (quer und längs die Punkte seiner Schichten, siehe spiegel)
  const m = spiegelMitte(K);
  const streifen = [[0.012, -0.077], [0.0753, -0.0656], [0.0995, -0.0263], [0.1016, 0.01]].map(([x, z]) => [-0.012, 0.01].map((y) => [m[0] + x, m[1] + y, m[2] + z]));
  for (let i = 0; i < 3; i++) {
    const [[a, d], [b, c]] = [streifen[i], streifen[i + 1]];
    n.quad(a, b, c, d, 'blinker', [i ? 1 : 0, 0, i < 2 ? -1 : 0]);
  }
  return n.einzeln(s);
}

/**
 * Blinker, die man von weitem sieht (wer am Ende eines Staus warnt, soll auf 300 m auffallen): In echter Größe wären sie
 * dort kleiner als ein Bildpunkt. Mittel leuchten rund zwei Drittel der Leuchte, fern ein Feld von gut einem halben Meter
 * davor. S: Scheinwerfer; heck: worauf die Rückleuchte liegt, ihre Ecken darauf und z der Rückseite des Wagens.
 */
export function blinkerWeit(n, K, S, heck, stufe) {
  const [a, b] = S.oval ? ort(K, S.oval) : [];
  const vorne = S.oval ? [[a - S.r[0], b - S.r[1]], [a + S.r[0], b - S.r[1]], [a + S.r[0], b + S.r[1]], [a - S.r[0], b + S.r[1]]] : S.ecken.map((q) => ort(K, q));
  for (const [grund, e, zz, d] of [[K.auf.haut, vorne, K.z(0) - 0.03, -1], [...heck, 1]]) {
    if (stufe === 1) {
      grund.auflegen(n, d < 0 ? teilfeld(e, 0.2, 1, -0.15, 0.6) : teilfeld(e, 0.32, 1.02, -0.12, 1.12), 'blinker', { ueber: 0.014, lage: 0 });
      continue;
    }
    const [x, y] = grund.zuschnitt(teilfeld(e, 0.45, 0.55, 0.45, 0.55))[0][0];
    n.quad([x - 0.27, y - 0.2, zz], [x + 0.27, y - 0.2, zz], [x + 0.27, y + 0.2, zz], [x - 0.27, y + 0.2, zz], 'blinker', [0, 0, d]);
  }
}

/** Vorderer Blinker: das Tagfahrlicht des Scheinwerfers S in Orange. */
export function blinkerVorn(n, K, S) {
  const { haut } = K.auf;
  const o = { ueber: 0.012, lage: 0, glatt: K.glasig };
  if (S.oval) for (const u of augenRing(K, S, 0.9, 0.24, 16)) haut.auflegen(n, u, 'blinker', o);
  else {
    const e = S.ecken.map((q) => ort(K, q));
    haut.alle(n, band((S.tag ?? TAG).map((q) => imFeld(e, q)), (S.tagBreit ?? 0.016) * 1.5), 'blinker', o);
  }
}

// ---------------------------------------------------------------------------
// Seiten, Fugen, Anbauteile

function fugen(n, K, g) {
  const { auf, G, rand, breit, p, rA, wr, cl } = K;
  const T = p.tueren;
  const f = 0.011;
  const o = { ueber: 0.002, lage: 1 };
  const farbe = K.fuge ?? 'fuge';
  const haut = (punkte, b = f) => auf.haut.alle(n, band(punkte, b), farbe, o);
  const an = (u, y) => [G.seite(u), y];
  const y0 = cl + 0.125;
  const oben = (u) => rand(u) - 0.004;
  const ende = T.hinten ?? T.b;
  const fein = K.rund > 1;
  // vordere Tür: vorn leicht nach vorn geschwungen, B-Säule senkrecht; unten am Schweller entlang (nur nah)
  haut([an(T.vorn, oben(T.vorn)), ...(fein ? [an(T.vorn, lerp(y0, rand(T.vorn), 0.6)), an(T.vorn + 0.025, lerp(y0, rand(T.vorn), 0.22))] : []), an(T.vorn + 0.06, y0), ...(fein ? [an(T.hinten ? min(ende, K.axles[1] - rA - 0.07) : T.b, y0)] : []), ...(T.hinten || !fein ? [] : [an(T.b, oben(T.b))])]);
  if (T.hinten || !fein) haut([an(T.b, oben(T.b)), an(T.b, y0)]);
  if (T.hinten) {
    // die hintere Tür läuft um den Radlauf herum
    const a = K.axles[1];
    const r = rA + (fein ? 0.075 : 0.105);
    const w0 = acos(min(1, max(-1, (a - T.hinten) / r)));
    const m = fein ? 4 : 1;
    const bogen = Array.from({ length: m + 1 }, (_, i) => {
      const w = lerp(w0, 0.1, i / m);
      return an(a - r * cos(w), wr + r * sin(w));
    });
    haut([an(T.hinten, oben(T.hinten)), ...bogen, ...(fein ? [an(min(T.hinten, a - r), y0)] : [])]);
  }
  // Haube: an den Seiten bis zur Scheibe, vorn quer über die Kante
  const h = g.haube ?? {};
  const uH = (fein ? [0, 0.35, 0.7] : [0, 0.5]).map((t) => lerp(h.von ?? 0.36, p.hood, t));
  auf.haube.alle(n, band([...uH, p.hood + 0.12].map((u) => [breit(u) - 0.055, u]), f), farbe, o);
  if (fein) haut([[0, p.nose - 0.024], [G.vorn(h.breit ?? 0.43), p.nose - 0.024]], 0.009);
  // Heckklappe: neben den Leuchten hinunter, unten quer
  if (g.klappe) {
    const { x: [xU, xO], y } = g.klappe;
    haut([[G.hinten(xO), K.hinten - 0.004], [G.hinten(xU), y], [G.lang, y]]);
  }
}

function griffe(n, K, stufe) {
  const { auf, haut, G, knick, p } = K;
  for (const u of [p.tueren.b - 0.17, ...(p.tueren.hinten ? [p.tueren.hinten - 0.2] : [])]) {
    const y = knick(u) + (p.griffHoch ?? 0.028);
    const t = G.seite(u);
    if (stufe > 0) {
      auf.haut.auflegen(n, [[t - 0.09, y - 0.012], [t + 0.09, y - 0.012], [t + 0.09, y + 0.014], [t - 0.09, y + 0.014]], 'fuge', { ueber: 0.003 });
      continue;
    }
    auf.haut.auflegen(n, oval(t - 0.015, y - 0.004, 0.06, 0.024, 10), 'fuge', { ueber: 0.0025 });
    const P = [[-0.095, 0.004], [-0.075, 0.026], [0.075, 0.026], [0.095, 0.004]].map(([a, d]) => haut.ecke(t + a, y, d).slice(0, 3));
    stab(n, P, 0.0115, p.griff ?? 'lack', { platt: 1.1, enden: false });
  }
}

/** Mitte des rechten Außenspiegels; dazu der Punkt an der Scheibe, an dem sein Fuß sitzt. */
function spiegelMitte(K) {
  const { seite, saeule, rand, p } = K;
  const u = saeule.a(0.1) + (p.spiegel?.u ?? 0.1);
  const y = rand(u) + 0.085 * (p.spiegel?.hoch ?? 1);
  const [x, , z] = seite.f(u, y);
  const m = [x + 0.125, y, z - 0.01];
  m.fuss = [x, y, z];
  return m;
}

/** Außenspiegel: ein gerundetes Gehäuse auf kurzem Fuß, hinten das Spiegelglas (fern zwei Felder, vorn und hinten). */
function spiegel(n, K, stufe) {
  const { p } = K;
  const m = spiegelMitte(K);
  const [x, y, z] = m.fuss;
  const { farbe = 'lack', hoch = 1 } = p.spiegel ?? {};
  if (stufe > 1) {
    for (const d of [-1, 1]) n.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [m[0] + 0.095 * a, m[1] + 0.06 * hoch * b, m[2]]), d > 0 ? 'glasHell' : farbe, [0, 0, d], 1);
    return;
  }
  if (stufe > 0) {
    // (vor den Seitenscheiben, die selbst Lagen haben: Auf 200 m und mehr schiene deren Rand sonst durch)
    const [w, h, t] = [0.088, 0.056 * hoch, 0.042];
    quader(n, m, [w, h, t], farbe, 1, 1, 'z+');
    n.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [m[0] + w * a, m[1] + h * b, m[2] + t]), 'glasHell', [0, 0, 1], 1);
    return;
  }
  // Querschnitt: ein Zehneck mit runden Ecken; Schichten von hinten (Glas) nach vorn (Kuppe)
  const schicht = (k, dz) => Array.from({ length: 10 }, (_, i) => {
    const w = ((i + 0.5) / 10) * PI * 2;
    const f = 1 / (abs(cos(w)) ** 3 + abs(sin(w)) ** 3) ** (1 / 3);
    return [m[0] + 0.1 * k * cos(w) * f + 0.012 * (1 - k), m[1] + 0.066 * hoch * k * sin(w) * f, m[2] + dz];
  });
  const R = [schicht(0.97, 0.05), schicht(1, 0.03), schicht(0.96, -0.025), schicht(0.7, -0.062)];
  for (let i = 0; i < R.length - 1; i++) {
    for (let k = 0; k < 10; k++) {
      const j = (k + 1) % 10;
      const mitte = [0, 1, 2].map((a) => (R[i][k][a] + R[i][j][a] + R[i + 1][k][a] + R[i + 1][j][a]) / 4 - m[a]);
      n.quad(R[i][k], R[i][j], R[i + 1][j], R[i + 1][k], farbe, mitte);
    }
  }
  n.faecher([m[0], m[1], m[2] - 0.075], R[3], farbe, 0, [0, 0, -1]);
  n.faecher([m[0], m[1], m[2] + 0.05], R[0], 'rahmen', 0, [0, 0, 1]);
  n.klein(() => n.faecher([m[0], m[1], m[2] + 0.052], R[0].map((q) => [lerp(m[0], q[0], 0.86), lerp(m[1], q[1], 0.84), m[2] + 0.052]), 'glasHell', 1, [0, 0, 1]));
  stab(n, [[x - 0.03, y - 0.075 * hoch, z + 0.01], [m[0] - 0.05, m[1] - 0.045 * hoch, m[2] + 0.005]], 0.022, 'rahmen', { enden: false, platt: 0.7 });
}

/** Dachkantenspoiler: verlängert das Dach über die Heckscheibe, hinten darin die dritte Bremsleuchte. */
function spoiler(n, K, stufe) {
  const S = K.p.spoiler;
  if (!S) return;
  const { dach, dachB, p, z } = K;
  const J = [5, 3, 1][stufe];
  const lang = S.lang ?? 0.13;
  const u0 = p.re - 0.05;
  const xB = dachB(p.re) - 0.055;
  const fall = 0.02 + lang * 0.1;
  // Vorn liegt er zwei Millimeter auf dem Dach, nah ist diese Fuge zu (sonst blitzt von vorn der Himmel hindurch); mittel
  // beginnt er darum knapp darunter.
  const fuge = stufe === 1 ? -0.004 : 0.002;
  const R = Array.from({ length: J + 1 }, (_, j) => {
    const s = j / J;
    const x = xB * s;
    // zur Seite hin kürzer und flacher, damit er in die Säule ausläuft
    const [k, l] = [1 - 0.55 * s ** 4, lang * (1 - 0.35 * s ** 3)];
    const [, y0] = dach.f(x, u0);
    return [[x, y0 + fuge, z(u0)], [x, y0 - fall * 0.5, z(p.re + l)], [x, y0 - fall * 0.5 - 0.03 * k, z(p.re + l - 0.004)], [x, y0 - fall - 0.035 * k - 0.012, z(p.re - 0.03)]];
  });
  for (let j = 0; j < J; j++) {
    const [a, b] = [R[j], R[j + 1]];
    const [av, bv] = [a, b].map((q) => [q[0][0], q[0][1] - 0.02, q[0][2]]);
    if (stufe === 0) n.quad(av, bv, b[0], a[0], 'lack', [0, 0, -1]);
    n.quad(a[0], b[0], b[1], a[1], 'lack', [0, 1, 0.1]);
    n.quad(a[1], b[1], b[2], a[2], S.farbe ?? 'lack', [0, 0, 1]);
    n.quad(a[2], b[2], b[3], a[3], 'lippe', [0, -1, 0]);
  }
  n.quad(R[J][0], R[J][1], R[J][2], R[J][3], 'lack', [1, 0, 0]);
  if (stufe > 0) return;
  const [, a, b] = R[0];
  const at = (x, s) => [x, lerp(a[1], b[1], s), lerp(a[2], b[2], s) + 0.004];
  n.klein(() => n.beide(() => n.quad(at(-0.17, 0.3), at(0.17, 0.3), at(0.17, 0.72), at(-0.17, 0.72), 'bremse', [0, 0, 1], 1)));
}

/** Antennenflosse hinten auf dem Dach. */
function antenne(n, K) {
  const { dach, p, z } = K;
  const u = p.antenne ?? p.re - 0.24;
  const [, y] = dach.f(0, u);
  const spitze = [0, y + 0.05, z(u) + 0.075];
  const [v, h] = [[0, y - 0.004, z(u) - 0.1], [0, y - 0.004, z(u) + 0.09]];
  n.beide(() => {
    for (const s of [-1, 1]) {
      const q = [s * 0.026, y - 0.006, z(u) + 0.05];
      n.tri(v, q, spitze, p.dachFarbe ?? 'lack', [s, 0.4, -0.2]);
      n.tri(q, h, spitze, p.dachFarbe ?? 'lack', [s, 0.4, 0.4]);
    }
  });
}

function wischer(n, K, g) {
  const { auf, xVorn } = K;
  const xw = xVorn(0) - 0.08;
  const o = { ueber: 0.013, lage: 6 };
  // (zwei Arme in dieselbe Richtung: jeder für sich, nicht gespiegelt)
  n.beide(() => {
    auf.front.alle(n, band([[xw * 0.05, 0.065], [xw * 0.45, 0.058], [xw * 0.84, 0.068]], 0.016), 'wischer', o);
    auf.front.alle(n, band([[xw * 0.84, 0.03], [xw * 0.42, 0.07]], 0.013), 'wischer', { ueber: 0.016, lage: 7 });
  });
  auf.front.alle(n, band([[xw * 0.03, 0.068], [xw * 0.42, 0.058], [xw * 0.82, 0.065]], 0.016), 'wischer', { ...o, links: true });
  auf.front.alle(n, band([[xw * 0.03, 0.03], [xw * 0.4, 0.07]], 0.013), 'wischer', { ueber: 0.016, lage: 7, links: true });
  if (!g.heckwischer) return;
  n.beide(() => auf.heck.alle(n, band([[0, 0.035], [0.09, 0.085], [0.36, 0.105]], 0.016), 'wischer', o));
  auf.heck.auflegen(n, oval(0, 0.035, 0.026, 0.026, 8), 'wischer', { ueber: 0.015, lage: 7 });
}

/**
 * Genähte Gesichter für die Nahform. Maße in Millimetern um die Kopfmitte, auch für das höhere Fahrerhaus.
 * Im Profil sieht man nur ein Auge und die runde Nase vor der Wange. Die Lichtpunkte liegen über den Knopfaugen.
 */
export function pluesch(x, y, k, zeichne, profil = false, dienst = false) {
  const teil = (u, farbe, lage = 6) => zeichne(u.map(([a, b]) => [x + a * k / 1000, y + b * k / 1000]), farbe, lage);
  if (!profil) {
    // Eine hellere Stoffbahn im Gesicht, über den Rand fällt der Pony aus Wollsträhnen.
    teil(oval(0, -30, 91, 60, 12), 'stoff', 5);
    if (!dienst) for (const a of [-55, -10, 40]) teil(oval(a, 52, 34, 26, 6), 'haare');
  }
  for (const seite of profil ? [-1] : [-1, 1]) {
    const a = seite * (profil ? 56 : 43);
    if (!profil) teil(oval(seite * 100, -8, 21, 25, 6), 'gesicht', 4);
    teil(oval(a, 0, 25, 27, 8), 'augenrand');
    teil(oval(a, 0, 19, 23, 10), 'garn', 7);
    teil(oval(a - 5, 8, 8, 8, 6), 'lichtpunkt', 8);
    teil(oval(seite * (profil ? 28 : 64), -34, 19, 11, 6), 'wange', 7);
  }
  if (profil) {
    teil(oval(-89, -24, 21, 17, 6), 'wange');
    teil(oval(22, -9, 21, 25, 6), 'stoff');
    return;
  }
  teil(oval(0, -23, 19, 14, 6), 'wange');
  for (const u of ring(0, -34, 33, 28, 9, 4, 0.59, 0.91)) teil(u, 'garn');
  if (dienst) return;
  // Heftstiche am Kragen
  for (const [i, u] of ring(0, -87, 90, 55, 9, 7, 0.56, 0.94).entries()) if (i % 2 === 0) teil(u, 'naht');
}

/** Die beiden Fäustlinge liegen über dem Lenkrad, die Daumen innen am Kranz. */
export function lenkrad(x, y, k, zeichne) {
  for (const u of ring(x, y, 0.17 * k, 0.13 * k, 0.022 * k, 9, 0.05, 0.45)) zeichne(u, 'sitz', 5);
  for (const r of [-1, 1]) {
    zeichne(oval(x + r * 0.127 * k, y + 0.077 * k, 0.042 * k, 0.045 * k, 8), 'gesicht', 6);
    zeichne(oval(x + r * 0.098 * k, y + 0.091 * k, 0.022 * k, 0.024 * k, 6), 'stoff', 7);
  }
}

/**
 * Hinter den Scheiben: Sitze mit Kopfstützen, am Steuer (links) ein Mensch (in der mittleren Form ist alles eckig, ein Kopf
 * ist dort fünf Bildpunkte hoch, und fern bleiben Jacke und Gesicht).
 * Gezeichnet auf dem Glas, dort, wo man sie aus einiger Entfernung in Augenhöhe durch die Scheibe sähe.
 */
// Dienstmütze wie bei der Fußstreife (figur.js). Der Umriss liegt auf dem jeweiligen Glas.
// Die zweite Person trägt die gleiche Uniform. Darum dürfen sich beide die gespiegelten Flächen teilen.
function dienstmuetze(glas, n, abbilden, profil, nah) {
  const teil = (u, farbe, lage) => glas.auflegen(n, abbilden(u), farbe, { lage, ueber: 0.0092 + 0.0008 * (lage - 6) });
  const heckblick = profil === 'heck';
  const seite = profil === 'seite';
  const b = heckblick ? 90 : 135;
  teil([[-b + 22, 59], [b - 22, 59], [b, 108], ...(nah ? [[0, 123]] : []), [-b, 108]], 'dienst', 7);
  teil([[-b + 24, 39], [b - 24, 39], [b - 16, 68], [-b + 16, 68]], 'band', 8);
  if (heckblick) return;
  if (nah) {
    teil(seite ? [[-160, 22], [-74, 25], [-38, 48], [-105, 48]] : [[-111, 44], [-70, 29], [70, 29], [111, 44]], 'haare', 9);
  }
  if (!seite) teil(nah ? oval(0, 91, 19, 19, 6) : [[-22, 76], [22, 76], [0, 112]], 'knopf', 9);
}

function insassen(n, K) {
  const { auf, front, heck, saeule, rand, p, kante, langV, langH } = K;
  const { polizei } = K;
  const eckig = !K.rund;
  const fern = K.stufe === 2;
  const sitz = 0.37; // Mitte eines Sitzes quer
  const gurt = p.belt;
  const k = min(1, (kante(lerp(p.ws, p.re, 0.4)) - gurt) / 0.44); // niedrige Dächer: alles etwas kleiner
  // Höhe über dem Boden → Stelle auf der schrägen Scheibe (Umrisse in echten Maßen angeben)
  const glas = (fl, lang) => {
    const [y0, y1] = [fl.f(0, 0)[1], fl.f(0, 1)[1]];
    return (u) => u.map(([x, y]) => [x, ((y - y0) / (y1 - y0)) * lang]);
  };
  const V = glas(front, langV);
  const H = glas(heck, langH);
  // Sitz, Kleidung, Haare, Gesicht (vor der Kleidung: Am Kinn liegen sie übereinander)
  const lagen = [{ ueber: 0.006, lage: 3 }, { ueber: 0.0068, lage: fern ? 3 : 4 }, { ueber: 0.0084, lage: 5 }, { ueber: 0.0076, lage: fern ? 3 : 4 }];
  const kasten = (x, y0, b0, b1, h, r) => rundeck([[x - b0, y0], [x + b0, y0], [x + b1, y0 + h], [x - b1, y0 + h]], r * k, eckig ? 0 : 2);
  const kopf = (x, y, rx, ry) => (eckig ? kasten(x, y - ry * 0.88, rx * 0.88, rx * 0.88, ry * 1.76, 0) : oval(x, y, rx, ry, 12));
  // ein Sitz: Lehne und Kopfstütze
  const lehne = (y0) => (eckig ? [kasten(sitz, y0, 0.2 * k, 0.1 * k, 0.33 * k, 0)] : [kasten(sitz, y0, 0.2 * k, 0.17 * k, 0.2 * k, 0.05), kasten(sitz, y0 + 0.22 * k, 0.1 * k, 0.09 * k, 0.11 * k, 0.035)]);
  const yS = gurt + 0.05;
  const yK = gurt + 0.3 * k; // Mitte des Kopfs
  const rechts = (fn) => n.beide(fn);
  // durch die Frontscheibe
  for (const u of fern || polizei ? [] : lehne(yS)) {
    rechts(() => auf.front.auflegen(n, V(u), 'sitz', lagen[0]));
    auf.front.auflegen(n, V(u), 'sitz', { ...lagen[0], links: true });
  }
  // (fern ohne Haare, die sind so dunkel wie das Glas: Das Gesicht reicht dann nur bis zu ihnen, die Kleidung nur bis
  // zum Gesicht)
  const mensch = [
    [kasten(sitz, yS - 0.01, 0.2 * k, 0.13 * k, fern ? min(0.17 * k, 0.21 * k - 0.04) : 0.17 * k, 0.06), 'jacke', 1],
    [fern ? kasten(sitz, yK - 0.088 * k, 0.066 * k, 0.066 * k, 0.118 * k, 0) : kopf(sitz, yK, (eckig ? 0.075 : 0.105) * k, 0.1 * k), 'gesicht', 3],
    ...(fern || polizei ? [] : [[kasten(sitz, yK + 0.03 * k, (eckig ? 0.083 : 0.108) * k, (eckig ? 0.062 : 0.077) * k, 0.085 * k, 0.04), 'haare', 2]]),
  ];
  for (const [u, farbe, l] of mensch) {
    if (polizei && farbe === 'jacke') {
      auf.front.auflegen(n, V(u), 'uniform', lagen[l]);
      continue;
    }
    auf.front.auflegen(n, V(u), farbe, { ...lagen[l], links: true });
    rechts(() => auf.front.auflegen(n, V(u), farbe + '2', lagen[l]));
  }
  if (polizei) {
    const bild = (u) => V(u.map(([x, y]) => [sitz + x * k / 1000, yK + y * k / 1000]));
    dienstmuetze(auf.front, n, bild, 'front', !eckig);
    // Heller Hemdkragen, dunkle Krawatte und kurze Schulterklappen.
    auf.front.auflegen(n, bild([[-78, -107], [0, -180], [78, -107]]), 'band', { ueber: 0.0071, lage: 5 });
    if (!eckig) auf.front.auflegen(n, bild([[-20, -114], [0, -203], [20, -114]]), 'dienst', { ueber: 0.008, lage: 6 });
    for (const s of [-1, 1]) auf.front.auflegen(n, bild([[88 * s, -120], [146 * s, -138], ...(eckig ? [] : [[146 * s, -120]]), [88 * s, -102]]), 'band', lagen[2]);
  }
  const stickerei = (lage) => ({ ueber: lagen[2].ueber + (lage - 5) * 0.0008, lage });
  if (!eckig) {
    pluesch(sitz, yK, k, (u, farbe, lage) => {
      auf.front.auflegen(n, V(u), farbe, { ...stickerei(lage), links: true });
      rechts(() => auf.front.auflegen(n, V(u), farbe + '2', stickerei(lage)));
    }, false, polizei);
    lenkrad(sitz, gurt + 0.02, k, (u, farbe, lage) => auf.front.auflegen(n, V(u), farbe, { ...stickerei(polizei ? lage + 3 : lage), links: true }));
  }
  // durch die Heckscheibe: vorn die Kopfstütze und der Kopf am Steuer, davor die Rückbank
  if (p.rear !== 'box' && !fern) {
    if (!polizei) rechts(() => auf.heck.auflegen(n, H(kasten(0.33, gurt + 0.23 * k, 0.085, 0.075, 0.11 * k, 0.03)), 'sitz', lagen[0]));
    if (polizei) {
      // Die Laufschrift reicht zu beiden Seiten bis 45 cm. Im schmalen Streifen daneben
      // bleiben Kopf und Mützenband der jeweiligen Seite auch von hinten erkennbar.
      const bild = (u) => H(u.map(([x, y]) => [0.517 + x * k / 1000, gurt + (0.242 + y / 1000) * k]));
      auf.heck.auflegen(n, bild([[-65, -55], [65, -55], [74, 52], [-74, 52]]), 'haare', lagen[1]);
      dienstmuetze(auf.heck, n, bild, 'heck', !eckig);
    } else auf.heck.auflegen(n, H(kopf(0.33, gurt + 0.3 * k, 0.07 * k, 0.09 * k)), 'haare', { ...lagen[0], links: true });
    if (p.rear !== 'coupe') auf.heck.auflegen(n, H(kasten(0.36, K.hinten + 0.05, 0.13, 0.11, 0.13 * k, 0.04)), 'sitz', lagen[1]);
  }
  // durch die vordere Seitenscheibe: Lehne und Kopfstütze, auf der linken Seite der Mensch am Steuer
  const uS = saeule.a(0) + (p.sitz ?? 0.98);
  const s = (liste) => liste.map(([u, t]) => [uS + u, lerp(rand(uS) + 0.04, kante(uS) - 0.03, t)]);
  const stuhl = eckig ? [s([[-0.01, 0], [0.17, 0], [0.27, 0.8], [0.14, 0.8]])]
    : [ecken(K, s([[-0.01, 0], [0.17, 0], [0.24, 0.5], [0.1, 0.5]]), 0.04), ecken(K, s([[0.13, 0.56], [0.24, 0.56], [0.27, 0.84], [0.17, 0.84]]), 0.03)];
  for (const u of fern || polizei ? [] : stuhl) auf.seite.auflegen(n, u, 'sitz', lagen[0]);
  const [mitteK] = s([polizei ? [0.115, 0.655] : [0.05, 0.68]]);
  if (fern) {
    // (die Seitenscheibe liegt hier eine Lage tiefer: baueSeitenscheiben)
    const o = { ueber: 0.006, lage: 2, links: true };
    auf.seite.auflegen(n, s([[-0.17, 0], [0.12, 0], [0.16, 0.42], [-0.02, 0.44]]), 'jacke', o);
    auf.seite.auflegen(n, s([[-0.03, 0.46], [0.09, 0.46], [0.07, 0.8], [-0.04, 0.8]]), 'gesicht', o);
    return;
  }
  if (polizei) {
    const bild = (u) => u.map(([x, y]) => [mitteK[0] + x * k / 1000, mitteK[1] + y * k / 1000]);
    auf.seite.auflegen(n, s([[-0.095, 0], [0.225, 0], [0.218, 0.42], [0.034, 0.44]]), 'uniform', lagen[1]);
    auf.seite.auflegen(n, kopf(...mitteK, 0.09 * k, 0.105 * k), 'gesicht', lagen[3]);
    dienstmuetze(auf.seite, n, bild, 'seite', !eckig);
    auf.seite.auflegen(n, bild([[-68, -139], [60, -161], ...(eckig ? [] : [[60, -137]]), [-68, -115]]), 'band', lagen[2]);
    if (!eckig) {
      auf.seite.auflegen(n, bild([[36, 44], [45, -32], [97, -55], [94, 44]]), 'haare', lagen[2]);
      pluesch(...mitteK, k, (u, farbe, lage) => auf.seite.auflegen(n, u, farbe, stickerei(lage)), true, true);
    }
    return;
  }
  for (const [u, farbe, l] of [
    [rundeck(s([[-0.17, 0], [0.12, 0], [0.16, 0.42], [-0.02, 0.44]]), 0.05, K.rund), 'jacke', 1],
    [kopf(...mitteK, 0.09 * k, 0.105 * k), 'gesicht', 3],
    [rundeck(s([[0.05, 0.62], [0.16, 0.5], [0.15, 0.93], ...(eckig ? [[-0.03, 0.9]] : [[-0.02, 0.95], [-0.03, 0.8]])]), 0.04, K.rund), 'haare', 2],
  ]) auf.seite.auflegen(n, u, farbe, { ...lagen[l], links: true });
  if (!eckig) pluesch(...mitteK, k, (u, farbe, lage) => auf.seite.auflegen(n, u, farbe, { ...stickerei(lage), links: true }), true);
}

/** Radlaufleisten aus dunklem Kunststoff (SUV): von Schweller zu Schweller, der ist aus demselben. */
function radlaufleisten(n, K) {
  const V = K.p.verkleidung;
  if (!V || !K.bogen) return;
  const { haut, G, axles, rA, wr, bogen: m } = K; // (so viele Felder wie der Radlauf darunter: kein Spalt)
  // Die Leiste steht außen so weit vor dem Blech und innen so weit; um so viel ragt sie innen über seine Kante. (Mittel
  // weiter: Dessen Felder sind dort größer und stünden sonst vor ihr.)
  const [aussen, innen, ragt] = K.stufe ? [0.013, 0.006, 0.012] : [0.007, 0.002, 0.006];
  for (const a of axles) {
    // Sie liegt auf dem Blech, wie es gezeichnet ist (zwischen seinen Spalten läuft es gerade, bis zu einem Zentimeter
    // neben der Fläche), innen über dem Ausschnitt auf der Fläche selbst
    const ecke = (u, y, ueber) => K.auf.haut.ecke(G.seite(u), y, ueber) ?? haut.ecke(G.seite(u), y, ueber);
    // Unten hört sie an der Kante auf, an der der dunkle Schweller beginnt (karosserie.js spalten), innen neben dem Blech
    // und mindestens vier Millimeter vor ihm: Es knickt an seinem Rand und stünde sonst vor ihr
    const ende = (s, r, ueber) => {
      const u = a + s * max(r, rA + 0.001);
      const q = ecke(u, max(wr, K.zeilen(G.seite(a + s * rA)).y[2] + 0.02), ueber > 0 ? max(ueber, 0.004) : ueber);
      q[2] += a + s * r - u;
      return q;
    };
    const reihe = (r, ueber) => [
      ende(-1, r, ueber),
      ...Array.from({ length: m - 1 }, (_, i) => ecke(a - r * cos(((i + 1) / m) * PI), wr + r * sin(((i + 1) / m) * PI), ueber)),
      ende(1, r, ueber),
    ];
    // (innen dicht am Blech, sonst schaut es von schräg als Strich in Wagenfarbe dahinter hervor)
    const rand = reihe(rA + V, aussen);
    n.gitter([reihe(rA - ragt, innen), rand], 'lippe', 1);
    // ihr äußerer Rand, bis ins Blech
    const fuss = reihe(rA + V, -aussen / 2);
    for (let i = 1; i < rand.length; i++) {
      const E = [rand[i - 1], rand[i], fuss[i], fuss[i - 1]].map((q) => q.slice(0, 3));
      n.quad(...E, 'lippe', [0, (E[0][1] + E[1][1]) / 2 - wr, (E[0][2] + E[1][2]) / 2 - K.z(a)], 1);
    }
  }
}

/** Dachreling: zwei Stäbe auf Füßen. */
function reling(n, K, stufe) {
  if (!K.p.reling) return;
  const { dach, dachB, p, z } = K;
  const us = [p.ws + 0.16, p.ws + 0.26, lerp(p.ws, p.re, 0.5), p.re - 0.22, p.re - 0.1];
  const P = us.map((u, i) => {
    const x = dachB(u) - 0.075;
    return [x, dach.f(x, u)[1] + (i === 0 || i === 4 ? 0 : 0.042), z(u)];
  });
  stab(n, stufe === 0 ? P : [P[0], P[1], P[3], P[4]], 0.0135, p.reling, { enden: false });
}

/** Alles, was auf der Karosserie sitzt. */
export function einzelheiten(n, K, stufe) {
  const g = K.p.gesicht;
  spiegel(n, K, stufe);
  spoiler(n, K, stufe);
  if (stufe < 2) reling(n, K, stufe);
  if (!g) return;
  n.klein(() => {
    radlaufleisten(n, K);
    scheinwerfer(n, K, g.scheinwerfer, g.nebel);
    vorn(n, K, g);
    leuchteHinten(n, K, g.rueckleuchten);
    hinten(n, K, g);
    insassen(n, K);
    if (!K.fein) return;
    if (g.zeichen?.[0]) zeichen(n, K, 0, g.zeichen[0], g.zeichen[2]);
    if (g.zeichen?.[1]) zeichen(n, K, K.G.lang, g.zeichen[1]);
    fugen(n, K, g);
    griffe(n, K, stufe);
    if (stufe === 0) wischer(n, K, g);
  });
  if (stufe === 0) n.klein(() => antenne(n, K));
}
