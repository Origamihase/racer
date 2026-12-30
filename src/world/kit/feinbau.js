// Feiner Bau für die kleinen Stücke am Platz (ortsstuecke*.js), 29.12.2026, der Eigentümer: „Optimiere bitte die Darstellung“, „alle
// gebauten Fundstücke“. An ihnen hält man an und schaut hin: In der Nahform sind Räder, Kugeln und Teller deshalb rund statt eckig,
// Kästen haben gebrochene Kanten, die das Licht fangen, und Kabel hängen in weichen Bögen. Die Fernform bleibt, wie sie ist.

const TAU = Math.PI * 2;
const stufe = (r, stufen, sonst) => stufen.find(([ab]) => r >= ab)?.[1] ?? sonst;
const UMFANG = [[0.3, 24], [0.15, 18], [0.06, 13], [0.025, 8], [0, 6]];
const HOEHE = [[0.2, 12], [0.1, 9], [0.045, 6], [0.02, 4]];

/** Ein Stück mit feiner Nahform. Wer drei oder vier Seiten angibt, meint eine Latte: Die bleibt eckig. fest: die angegebenen Lagen bleiben, nur rundum wird es feiner. */
export const fein = (bau) => (b, lod) => {
  if (b.lod) return bau(b, lod);
  const { F, L } = b;
  const { lathe, ball, disc, rbox, bluete } = F;
  const rund = (r, seg) => (seg <= 4 ? seg : Math.max(seg, stufe(r, UMFANG)));
  F.lathe = (x, y, z, prof, col, o = {}) => {
    const r = Math.max(...prof.map((p) => p[0])) * Math.max(o.sx ?? 1, o.sz ?? 1);
    return lathe.call(F, x, y, z, prof, col, o.facet ? o : { ...o, seg: rund(r, o.seg ?? 10) });
  };
  for (const T of [F, L]) T.ball = (x, y, z, r, col, o = {}) => ball.call(T, x, y, z, r, col, o.fest ? o : { ...o, hs: Math.max(o.hs ?? 6, stufe(r, HOEHE, 3)), ws: rund(r, o.ws ?? 10) });
  for (const T of [F, L]) T.disc = (x, y, z, r, col, o = {}) => disc.call(T, x, y, z, r, col, { ...o, seg: rund(r, o.seg ?? 16) });
  F.rbox = (x, y, z, w, h, d, r, col, o = {}) => {
    const f = Math.min(r * 0.7, 0.022, h * 0.3, Math.min(w, d) * 0.2);
    if (o.prof || f < 0.004) return rbox.call(F, x, y, z, w, h, d, r, col, o);
    // was auf dem Pflaster steht, bleibt unten breit; alles andere ist auch von unten zu. Gemessen in der Welt: Ein gekipptes
    // Stück (Kofferdeckel, Brett) hat seine Unterkante oft bei y = 0 und stand mit ihr offen in der Luft
    const e = b.m.elements;
    const steht = e[1] * x + e[5] * y + e[9] * z + e[13] <= 0.001 && e[5] > 0.99 * Math.hypot(e[4], e[5], e[6]);
    const unten = steht ? [[0, 0], [0, f]] : [[f, 0], [0, f]];
    return rbox.call(F, x, y, z, w, h, d, r, col, { ks: [0.86, 0.95, 1, 1.05], seg: r >= 0.1 ? 5 : 3, bottom: !steht, ...o, prof: [...unten, [0, h - f], [f, h]] });
  };
  // Blüten haben hier auch eine Unterseite: Auf dem Kaktus sitzen sie höher als das Auge im Wagen, von unten sah man durch sie hindurch
  F.bluete = (...a) => {
    const { zu } = b;
    b.zu = true;
    bluete.apply(F, a);
    b.zu = zu;
    return F;
  };
  F.fein = true;
  try {
    return bau(b, lod);
  } finally {
    for (const T of [F, L]) for (const k of ['lathe', 'ball', 'disc', 'rbox', 'bluete', 'fein']) delete T[k];
  }
};

/** Viereck aus zwei Dreiecken, von beiden Seiten sichtbar. */
export function vier(F, a, b, c, d, farbe) {
  F.tri(a, b, c, farbe, { beide: true });
  F.tri(a, c, d, farbe, { beide: true });
}

/** Punkte auf einer weichen Bahn durch alle Stützpunkte (Catmull-Rom), je Abschnitt n; zu: Ende und Anfang hängen zusammen. */
export function weicheBahn(punkte, n = 4, zu = false) {
  const m = punkte.length;
  const hol = (i) => punkte[zu ? (i + m) % m : Math.min(m - 1, Math.max(0, i))];
  const bahn = [];
  const abschnitte = zu ? m : m - 1;
  for (let i = 0; i < abschnitte; i++) {
    const [a, b, c, d] = [hol(i - 1), hol(i), hol(i + 1), hol(i + 2)];
    for (let j = 0; j < n; j++) {
      const u = j / n;
      bahn.push(b.map((q, k) => 0.5 * (2 * q + (c[k] - a[k]) * u + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * u * u + (3 * q - a[k] - 3 * c[k] + d[k]) * u * u * u)));
    }
  }
  if (!zu) bahn.push([...hol(m - 1)]);
  return bahn;
}

const minus = (a, b) => a.map((q, k) => q - b[k]);
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const eins = (a) => {
  const l = Math.hypot(...a) || 1;
  return a.map((q) => q / l);
};

/** Ein Rohr aus einem Stück durch alle Punkte einer Bahn. r: Halbmesser oder r(t) für t von 0 bis 1. */
function rohrnetz(F, bahn, r, farbe, seg, zu) {
  const n = bahn.length;
  const dick = typeof r === 'function' ? r : () => r;
  const P = [];
  const N = [];
  const idx = [];
  let quer = null;
  for (let i = 0; i < n; i++) {
    const vor = eins(minus(bahn[zu ? (i + 1) % n : Math.min(n - 1, i + 1)], bahn[zu ? (i + n - 1) % n : Math.max(0, i - 1)]));
    // die Querrichtung des vorigen Rings mitnehmen, damit sich das Rohr nicht verdreht
    quer ??= Math.abs(vor[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const s = eins(kreuz(vor, quer));
    quer = kreuz(s, vor);
    for (let k = 0; k <= seg; k++) {
      const w = (k / seg) * TAU;
      const v = quer.map((q, j) => q * Math.cos(w) + s[j] * Math.sin(w));
      P.push(...bahn[i].map((q, j) => q + v[j] * dick(i / (n - 1))));
      N.push(...v);
    }
  }
  const m = seg + 1;
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < seg; k++) idx.push(i * m + k, (i + 1) * m + k, (i + 1) * m + k + 1, i * m + k, (i + 1) * m + k + 1, i * m + k + 1);
  // ein Ring endet verdreht gegen seinen Anfang: Jede Ecke sucht sich ihre nächste
  if (zu) {
    const e = (n - 1) * m;
    const weg = (k) => Math.hypot(...[0, 1, 2].map((j) => P[k * 3 + j] - P[e * 3 + j]));
    let dreh = 0;
    for (let k = 1; k < seg; k++) if (weg(k) < weg(dreh)) dreh = k;
    for (let k = 0; k < seg; k++) {
      const [a, b] = [(k + dreh) % seg, (k + 1 + dreh) % seg];
      idx.push(e + k, a, b, e + k, b, e + k + 1);
    }
  }
  F.mesh(P, N, idx, farbe);
  if (!zu) for (const [p, t] of [[bahn[0], 0], [bahn[n - 1], 1]]) if (dick(t) > 0.003) F.ball(...p, dick(t), farbe, { ws: 6, hs: 3 });
}

/** Rohr durch mehrere Punkte: nah ein weicher Bogen aus einem Stück (teile: Schritte je Abschnitt), fern gerade Stäbe mit einer Kugel in jeder Biegung. */
export function rohr(F, punkte, r, farbe, seg = 5, teile = Math.max(2, Math.min(5, Math.round(24 / punkte.length)))) {
  if (F.fein) return void rohrnetz(F, weicheBahn(punkte, punkte.length === 2 ? 1 : teile), r, farbe, Math.max(6, seg), false);
  const dick = typeof r === 'function' ? r : () => r;
  const m = punkte.length - 1;
  for (let i = 1; i <= m; i++) {
    F.rod(punkte[i - 1], punkte[i], dick((i - 1) / m), farbe, { r1: dick(i / m), seg, caps: i === 1 || i === m });
    if (i < m) F.ball(...punkte[i], dick(i / m), farbe, { ws: Math.max(5, seg), hs: 3 });
  }
}

/** Rad oder Ring in der Ebene z: Mitte, Halbmesser, Dicke, Teile der Fernform. */
export function ring(F, x, y, z, r, dick, farbe, n = 8) {
  const m = F.fein ? Math.max(16, n * 2) : n;
  const p = (i) => [x + r * Math.cos((i / m) * TAU), y + r * Math.sin((i / m) * TAU), z];
  if (F.fein) return void rohrnetz(F, Array.from({ length: m }, (_, i) => p(i)), dick, farbe, 6, true);
  for (let i = 0; i < m; i++) F.rod(p(i), p(i + 1), dick, farbe, { seg: 5, caps: true });
}

/** Geschlossene Schlaufe durch beliebige Punkte im Raum (Lenkrad, Schlinge, Umriss). */
export function schlaufe(F, punkte, r, farbe, seg = 6) {
  if (F.fein) return void rohrnetz(F, punkte, r, farbe, seg, true);
  punkte.forEach((p, i) => F.rod(p, punkte[(i + 1) % punkte.length], r, farbe, { seg: 5, caps: true }));
}

/** So leuchten Ziffern und Lämpchen an den Geräten. */
export const LEUCHTGRUEN = 0x8aff91;

// Ziffern und Zeichen wie mit dem Pinsel geschrieben, im Feld 0,62 breit und 1 hoch: Züge aus Punkten
const O = [[0.31, 1], [0.08, 0.82], [0.03, 0.5], [0.08, 0.18], [0.31, 0], [0.54, 0.18], [0.59, 0.5], [0.54, 0.82], [0.33, 1]];
const PINSEL = {
  0: [O],
  1: [[[0.1, 0.74], [0.36, 1]], [[0.36, 1], [0.36, 0]]],
  2: [[[0.05, 0.76], [0.16, 0.95], [0.36, 1], [0.55, 0.86], [0.52, 0.62], [0.3, 0.34], [0.05, 0.02]], [[0.05, 0.02], [0.6, 0.02]]],
  3: [[[0.06, 0.88], [0.28, 1], [0.52, 0.88], [0.5, 0.64], [0.26, 0.54]], [[0.26, 0.54], [0.53, 0.46], [0.57, 0.2], [0.34, 0], [0.04, 0.1]]],
  4: [[[0.4, 1], [0.04, 0.3]], [[0.04, 0.3], [0.6, 0.3]], [[0.42, 0.66], [0.42, 0]]],
  5: [[[0.54, 1], [0.13, 1]], [[0.13, 1], [0.1, 0.57]], [[0.1, 0.57], [0.32, 0.64], [0.54, 0.48], [0.55, 0.2], [0.32, 0], [0.05, 0.1]]],
  6: [[[0.5, 0.93], [0.33, 1], [0.14, 0.86], [0.04, 0.55], [0.05, 0.22], [0.2, 0.02], [0.42, 0.02], [0.57, 0.2], [0.55, 0.42], [0.38, 0.56], [0.2, 0.52], [0.07, 0.36]]],
  7: [[[0.05, 1], [0.58, 1]], [[0.58, 1], [0.24, 0]]],
  8: [[[0.31, 0.54], [0.1, 0.66], [0.1, 0.88], [0.31, 1], [0.52, 0.88], [0.52, 0.66], [0.31, 0.54], [0.06, 0.36], [0.07, 0.12], [0.31, 0], [0.55, 0.12], [0.56, 0.36], [0.34, 0.53]]],
  9: [[[0.12, 0.07], [0.29, 0], [0.48, 0.14], [0.58, 0.45], [0.57, 0.78], [0.42, 0.98], [0.2, 0.98], [0.05, 0.8], [0.07, 0.58], [0.24, 0.44], [0.42, 0.48], [0.55, 0.64]]],
  // Einheiten: An einem Preis steht die Währung, an einem Gewicht das Gramm (Hinweis des Eigentümers, 29.12.2026)
  '€': [[[0.6, 0.86], [0.44, 0.98], [0.26, 0.92], [0.15, 0.72], [0.12, 0.5], [0.15, 0.28], [0.26, 0.08], [0.44, 0.02], [0.6, 0.14]], [[0, 0.6], [0.48, 0.6]], [[0, 0.4], [0.44, 0.4]]],
  $: [[[0.56, 0.78], [0.44, 0.91], [0.22, 0.92], [0.07, 0.76], [0.16, 0.58], [0.31, 0.5], [0.48, 0.42], [0.56, 0.24], [0.43, 0.09], [0.2, 0.08], [0.06, 0.22]], [[0.31, 1.07], [0.31, -0.07]]],
  z: [[[0.08, 0.62], [0.52, 0.62]], [[0.52, 0.62], [0.08, 0]], [[0.08, 0], [0.55, 0]]],
  ł: [[[0.3, 1], [0.3, 0]], [[0.12, 0.4], [0.48, 0.68]]],
  c: [[[0.52, 0.52], [0.32, 0.62], [0.12, 0.5], [0.07, 0.3], [0.14, 0.09], [0.33, 0], [0.54, 0.1]]],
  t: [[[0.24, 0.9], [0.24, 0.5], [0.25, 0.16], [0.36, 0], [0.52, 0.04]], [[0.05, 0.62], [0.47, 0.62]]],
  g: [[[0.48, 0.5], [0.3, 0.62], [0.12, 0.52], [0.08, 0.3], [0.2, 0.1], [0.38, 0.12], [0.48, 0.28]], [[0.49, 0.62], [0.49, 0.2], [0.46, -0.16], [0.28, -0.28], [0.1, -0.2]]],
  k: [[[0.12, 1], [0.12, 0]], [[0.5, 0.62], [0.14, 0.27]], [[0.24, 0.36], [0.54, 0]]],
  m: [[[0.02, 0.62], [0.02, 0]], [[0.02, 0.46], [0.16, 0.62], [0.31, 0.48], [0.31, 0]], [[0.31, 0.46], [0.46, 0.62], [0.6, 0.48], [0.6, 0]]],
  ' ': [],
  '%': [[[0.54, 0.97], [0.08, 0.03]], [[0.14, 0.98], [0.02, 0.88], [0.02, 0.72], [0.14, 0.62], [0.26, 0.72], [0.26, 0.88], [0.15, 0.98]], [[0.48, 0.38], [0.36, 0.28], [0.36, 0.12], [0.48, 0.02], [0.6, 0.12], [0.6, 0.28], [0.49, 0.38]]],
  '?': [[[0.08, 0.76], [0.2, 0.96], [0.42, 0.97], [0.55, 0.78], [0.47, 0.58], [0.33, 0.46], [0.31, 0.26]], [[0.31, 0.05], [0.31, 0.01]]],
  D: [[[0.06, 1], [0.06, 0]], [[0.06, 1], [0.34, 0.97], [0.56, 0.74], [0.56, 0.26], [0.34, 0.03], [0.06, 0]]],
  H: [[[0.05, 1], [0.05, 0]], [[0.57, 1], [0.57, 0]], [[0.05, 0.5], [0.57, 0.5]]],
  M: [[[0.02, 0], [0.05, 1]], [[0.05, 1], [0.31, 0.36]], [[0.31, 0.36], [0.57, 1]], [[0.57, 1], [0.6, 0]]],
  N: [[[0.06, 0], [0.06, 1]], [[0.06, 1], [0.56, 0]], [[0.56, 0], [0.56, 1]]],
  U: [[[0.05, 1], [0.05, 0.3], [0.17, 0.05], [0.31, 0], [0.45, 0.05], [0.57, 0.3], [0.57, 1]]],
  s: [[[0.5, 0.5], [0.32, 0.62], [0.12, 0.52], [0.16, 0.38], [0.32, 0.31], [0.48, 0.22], [0.5, 0.08], [0.3, 0], [0.09, 0.1]]],
};
/**
 * Zahl oder Einheit in runden Zügen, Mitte x, Unterkante y, h hoch. verkehrt: seitenverkehrt gemalt, für Orte mit Linksverkehr.
 * Dort zeichnet das Spiel die Welt gespiegelt (world/spiegel.js), im Bild steht die Zahl dann wieder richtig herum.
 */
export function pinselzahl(F, text, x, y, z, h, r, farbe, verkehrt = false) {
  // eine Lücke ist halb so breit wie ein Zeichen, sonst passen Zahl und Einheit nicht zusammen auf ein Schild
  const breite = (c) => (c === ' ' ? 0.32 : 0.8) * h;
  let lauf = x - [...text].reduce((s, c) => s + breite(c), 0) / 2;
  [...text].forEach((c) => {
    const x0 = lauf + 0.09 * h;
    lauf += breite(c);
    for (const zug of PINSEL[c]) rohr(F, zug.map(([u, v]) => [verkehrt ? 2 * x - x0 - u * h : x0 + u * h, y + v * h, z]), r, farbe, 4, h < 0.15 ? 2 : undefined);
  });
}

/** Dasselbe in schlichten Strichen, für kleine Schrift: Mitte x, Unterkante y, h hoch, je Zeichen 0,8 h breit. */
export function druckschrift(F, text, x, y, z, h, r, farbe) {
  [...text].forEach((c, i) => {
    const x0 = x + (i - text.length / 2) * h * 0.8 + 0.09 * h;
    const p = ([u, v]) => [x0 + u * h, y + v * h, z];
    for (const zug of PINSEL[c]) for (let j = 0; j + 1 < zug.length; j++) F.rod(p(zug[j]), p(zug[j + 1]), r, farbe, { seg: 4 });
  });
}

/** Brett von a nach b: breit in der Tiefe (z), dick quer dazu, mit gebrochenen Kanten. */
export function brett(b, p, q, breit, dick, farbe) {
  const [dx, dy, dz] = minus(q, p);
  const lang = Math.hypot(dx, dy, dz);
  b.xf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [0, 0, Math.atan2(dy, dx)], 1, () => b.F.rbox(0, -dick / 2, 0, lang, dick, breit, 0.02, farbe));
}

/**
 * Ein spitzes Tierohr: Fuß an p, Seite s (−1 links, 1 rechts), halb so breit wie b2, h hoch, vorn mit einem kleineren Stück in Rosa.
 * Ein flacher Kegel statt eines Blatts, damit es auch von der Seite ein Ohr ist.
 */
export function ohr(b, p, s, b2, h, farbe, innen) {
  const { F } = b;
  const form = (r, hoch) => [[r, 0], [r * 0.82, hoch * 0.35], [r * 0.42, hoch * 0.74], [r * 0.1, hoch]];
  b.xf(p, [0, 0, -s * 0.24], 1, () => {
    F.lathe(0, 0, 0, form(b2, h), farbe, { seg: b.lod ? 5 : 10, sz: 0.5 });
    if (!b.lod) F.lathe(0, h * 0.1, b2 * 0.22, form(b2 * 0.66, h * 0.7), innen, { seg: 8, sz: 0.45 });
  });
}
