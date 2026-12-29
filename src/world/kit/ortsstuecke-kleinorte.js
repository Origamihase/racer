// Kleine Stücke am Platz, Orte mit zehn bis neunzehn Gags im Archiv. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { rohr as rohrFein, ring, schlaufe, vier, pinselzahl, weicheBahn, LEUCHTGRUEN } from './feinbau.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = PAL.wood;
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5, caps: true };
// leuchtet von selbst, bei Tag etwas gedämpft
const schein = { flat: true, k: 0.82 };

/** Knopfaugen mit Lichtpunkt bei [±x, y, z]. */
export function augen({ F, lod }, x, y, z, r) {
  for (const s of [-1, 1]) {
    F.ball(s * x, y, z, r, tinte, { ...klein, sy: 1.15, sz: 0.6 });
    if (!lod) F.ball(s * x - r * 0.3, y + r * 0.42, z + r * 0.48, r * 0.32, weiss, klein);
  }
}

/** Kleine Kugel mit genau so vielen Teilen, wie angegeben (für Mengen: Mais, Popcorn). */
export const korn = (F, x, y, z, r, farbe, o) => F.ball(x, y, z, r, farbe, { ws: 4, hs: 3, fest: true, ...o });

/** Rohr wie in feinbau.js. Von weitem reichen dünnen Rohren gerade dreieckige Stäbe durch höchstens vier Punkte. */
export function rohr(F, punkte, r, farbe, seg, teile) {
  const dick = typeof r === 'function' ? r(0) : r;
  if (F.fein || dick > 0.03) return void rohrFein(F, punkte, r, farbe, F.fein ? seg : 5, teile);
  const n = Math.min(3, punkte.length - 1);
  const p = (i) => punkte[Math.round((i / n) * (punkte.length - 1))];
  for (let i = 0; i < n; i++) F.rod(p(i), p(i + 1), dick, farbe, { seg: 3, caps: true });
}

/** Von weitem sieht niemand die kleinen Rundungen: Kugeln bekommen so viele Teile, wie ihre Größe braucht, schmale Kästen scharfe Kanten. */
export const leicht = (bau) => (b, lod) => {
  if (!b.lod) return bau(b, lod);
  const { F, L } = b;
  const { ball, rbox } = F;
  for (const T of [F, L]) T.ball = (x, y, z, r, col, o = {}) => {
    const g = r * Math.max(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    const [ws, hs] = g < 0.035 ? [4, 2] : g < 0.09 ? [5, 3] : g < 0.17 ? [6, 4] : [8, 5];
    return ball.call(T, x, y, z, r, col, { ...o, ws: Math.min(o.ws ?? 10, ws), hs: Math.min(o.hs ?? 6, hs) });
  };
  F.rbox = (x, y, z, w, h, d, r, col, o = {}) => (o.prof || r > 0.035 ? rbox.call(F, x, y, z, w, h, d, r, col, { seg: 2, ...o }) : F.box(x, y, z, w, h, d, col, o));
  try {
    return bau(b, lod);
  } finally {
    for (const T of [F, L]) for (const k of ['ball', 'rbox']) delete T[k];
  }
};

// Baden-Baden. Hundert Marken zu einem Cent, jede einzeln gedruckt, und am Ende liegen sie am Boden.
function markenflut({ F, L, lod }) {
  const [ax, az] = [0.3, -0.2];
  F.rbox(ax, 0, az, 0.6, 0.06, 0.48, 0.03, PAL.darkMetal);
  F.rbox(ax, 0.05, az, 0.2, 0.52, 0.2, 0.04, PAL.darkMetal);
  F.rbox(ax, 0.54, az, 0.74, 1.0, 0.46, 0.06, PAL.signYellow);
  F.rbox(ax, 1.53, az, 0.8, 0.08, 0.52, 0.04, PAL.gold);
  const vorn = az + 0.23;
  // Anzeige: Der Zähler steht auf hundert
  F.rbox(ax - 0.1, 1.2, vorn, 0.44, 0.24, 0.03, 0.015, tinte);
  L.box(ax - 0.1, 1.225, vorn + 0.012, 0.38, 0.19, 0.01, PAL.fir, { flat: true });
  pinselzahl(L, '100', ax - 0.1, 1.255, vorn + 0.025, 0.13, 0.011, LEUCHTGRUEN);
  // Münzschlitz und Tasten
  F.rbox(ax + 0.24, 1.28, vorn, 0.12, 0.16, 0.03, 0.02, chrom);
  F.box(ax + 0.24, 1.31, vorn + 0.012, 0.018, 0.1, 0.01, tinte);
  if (!lod) for (let i = 0; i < 6; i++) F.rbox(ax - 0.2 + (i % 3) * 0.1, 1.01 + (i < 3 ? 0.08 : 0), vorn + 0.005, 0.07, 0.055, 0.03, 0.012, i === 5 ? gruen : weiss);
  // Briefmarke als Bild auf der Front
  F.box(ax + 0.24, 1.0, vorn + 0.002, 0.15, 0.18, 0.012, weiss);
  F.box(ax + 0.24, 1.02, vorn + 0.01, 0.11, 0.14, 0.01, blau);
  pinselzahl(F, '1ct', ax + 0.238, 1.066, vorn + 0.02, 0.05, 0.005, weiss);
  // Ausgabe
  F.rbox(ax - 0.06, 0.66, vorn - 0.01, 0.46, 0.2, 0.06, 0.02, PAL.darkMetal);
  F.box(ax - 0.06, 0.69, vorn + 0.02, 0.36, 0.13, 0.01, tinte);
  // das Band: aus dem Schlitz in Falten auf den Boden und dort in Schlingen weiter
  const bahn = weicheBahn([
    [ax - 0.06, 0.76, vorn], [ax - 0.06, 0.72, vorn + 0.1], [ax - 0.07, 0.45, vorn + 0.15], [ax - 0.08, 0.16, vorn + 0.13], [ax - 0.12, 0.03, vorn + 0.24],
    [ax - 0.36, 0.09, vorn + 0.34], [ax - 0.6, 0.02, vorn + 0.3], [ax - 0.84, 0.08, vorn + 0.18], [ax - 0.98, 0.03, vorn - 0.02], [ax - 0.86, 0.1, vorn - 0.24], [ax - 0.64, 0.03, vorn - 0.22],
    [ax - 0.55, 0.11, vorn - 0.02], [ax - 0.74, 0.17, vorn + 0.1], [ax - 0.86, 0.13, vorn + 0.02],
  ], lod ? 1 : 3);
  const farben = [rot, blau, gruen, PAL.orange];
  for (let i = 0; i < bahn.length - 1; i++) {
    const [p, q] = [bahn[i], bahn[i + 1]];
    // quer zur Laufrichtung, waagerecht; solange das Band fällt, liegt es quer vor dem Automaten
    const quer = (k) => {
      const a = bahn[Math.max(0, k - 1)];
      const c = bahn[Math.min(bahn.length - 1, k + 1)];
      if (k < bahn.length * 0.3) return [0.06, 0];
      const l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
      return [(-(c[2] - a[2]) / l) * 0.06, ((c[0] - a[0]) / l) * 0.06];
    };
    const [u, v] = [quer(i), quer(i + 1)];
    const ecke = (p0, w, s, o = 0) => [p0[0] + w[0] * s, p0[1] + o, p0[2] + w[1] * s + (i < bahn.length * 0.3 ? o : 0)];
    vier(F, ecke(p, u, -1), ecke(p, u, 1), ecke(q, v, 1), ecke(q, v, -1), weiss);
    if (lod) continue;
    // auf jeder Marke ein farbiges Feld mit weißem Rand
    const misch = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t);
    const [p1, q1] = [misch(p, q, 0.14), misch(p, q, 0.86)];
    vier(F, ecke(p1, u, -0.7, 0.004), ecke(p1, u, 0.7, 0.004), ecke(q1, v, 0.7, 0.004), ecke(q1, v, -0.7, 0.004), farben[i % 4]);
  }
  // einzelne Marken ringsum
  if (!lod) for (const [x, z, w, i] of [[0.42, 0.34, 0.4, 0], [0.62, 0.26, -0.5, 1], [0.72, 0.42, 1.1, 2], [0.2, 0.52, -0.2, 3], [-0.18, 0.48, 0.8, 1], [-0.62, 0.42, -0.7, 0], [-0.4, 0.55, 0.2, 2], [0.5, 0.53, 0.9, 3], [-0.76, 0.24, 0.3, 3]]) {
    F.bau.xf([x, 0, z], [0, w, 0], 1, () => {
      F.box(0, 0, 0, 0.11, 0.007, 0.13, weiss);
      F.box(0, 0.006, 0, 0.08, 0.005, 0.1, farben[i]);
    });
  }
  return { w: 1.68, d: 1.26, h: 1.62, fleck: [1.5, 0.95] };
}

// Chemnitz. Der Umriss der Stadt und der Umriss der Antarktis, fast eins zu eins. Einer prüft es nach.
const KUESTE = [[-0.2, 0.06], [-0.12, 0.2], [0, 0.33], [0.2, 0.36], [0.38, 0.26], [0.5, 0.06], [0.46, -0.16], [0.32, -0.32], [0.14, -0.38], [0.05, -0.28], [0, -0.14], [-0.1, -0.2]];
const ANTARKTIS = [[-0.58, 0.32], [-0.5, 0.36], [-0.42, 0.16], [-0.34, 0.06], ...KUESTE, [-0.24, -0.25], [-0.38, -0.16], [-0.46, 0], [-0.54, 0.16]];
const CHEMNITZ = [[-0.44, -0.04], [-0.34, 0.03], ...KUESTE.map(([x, y]) => [x * 0.94, y * 0.92 - 0.012]), [-0.24, -0.21], [-0.36, -0.25], [-0.5, -0.42], [-0.58, -0.38], [-0.53, -0.2]];
function pinguin(b, farbe, bauch) {
  const { F, lod } = b;
  F.ball(0, 0.36, 0, 0.24, farbe, { ws: lod ? 8 : 18, hs: lod ? 5 : 10, fest: true, sy: 1.28, sz: 0.92 });
  F.ball(0, 0.32, 0.068, 0.194, bauch, { ws: lod ? 8 : 18, hs: lod ? 5 : 10, fest: true, sy: 1.3, sz: 0.92 });
  F.ball(0, 0.71, 0.01, 0.19, farbe, { ws: lod ? 8 : 16, hs: lod ? 5 : 8, fest: true, sy: 0.96 });
  for (const s of [-1, 1]) {
    F.ball(s * 0.07, 0.7, 0.085, 0.1, bauch, { ws: lod ? 6 : 14, hs: lod ? 4 : 8, fest: true, sz: 0.95, sy: 1.1 });
    F.ball(s * 0.1, 0.035, 0.12, 0.075, PAL.orange, { ws: lod ? 5 : 12, hs: lod ? 3 : 6, fest: true, sy: 0.45, sz: 1.35 });
  }
  augen(b, 0.072, 0.735, 0.176, 0.026);
  F.bau.xf([0, 0.675, 0.17], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.045, 0], [0.03, 0.05], [0, 0.1]], PAL.orange, { seg: lod ? 5 : 9, sz: 0.7 }));
}
function pinguinumriss(b) {
  const { F, lod } = b;
  // die Tafel, leicht geneigt auf zwei Füßen
  const [tx, tz, tief] = [-0.16, -0.2, 0.05];
  F.rbox(tx, 0.16, tz, 1.34, 1.06, tief, 0.03, PAL.marine);
  for (const s of [-1, 1]) {
    F.rbox(tx + s * 0.5, 0, tz, 0.08, 0.2, 0.5, 0.03, hellholz);
    F.rbox(tx + s * 0.69, 0.13, tz, 0.07, 1.13, 0.08, 0.02, hellholz);
  }
  F.rbox(tx, 1.2, tz, 1.46, 0.07, 0.09, 0.02, hellholz, { seg: 2 });
  F.rbox(tx, 0.11, tz, 1.46, 0.07, 0.09, 0.02, hellholz, { seg: 2 });
  const vorn = tz + tief / 2;
  // rot die Antarktis, weiß Chemnitz: Der eine Zipfel geht hoch, der andere runter
  const auf = (pts, z) => weicheBahn(pts, lod ? 1 : 3, true).map(([x, y]) => [tx + x, 0.7 + y, z]);
  schlaufe(F, auf(ANTARKTIS, vorn + 0.012), 0.02, rot, 5);
  schlaufe(F, auf(CHEMNITZ, vorn + 0.03), 0.018, weiss, 5);
  b.organisch(() => {
    b.xf([0.5, 0, 0.16], [0, -0.5, 0], 0.95, () => {
      pinguin(b, tinte, weiss);
      // Flossen: links hängt sie, rechts hält sie den Zeigestock
      b.xf([0.21, 0.5, 0.02], [0, 0, 0.35], 1, () => F.ball(0, -0.14, 0, 0.16, tinte, { ...rund, sx: 0.34, sz: 0.6 }));
      b.xf([-0.2, 0.5, 0.04], [0, 0, -1.25], 1, () => F.ball(0, -0.13, 0, 0.16, tinte, { ...rund, sx: 0.34, sz: 0.6 }));
    });
    b.xf([-0.12, 0, 0.36], [0, 0.35, 0], 0.56, () => {
      pinguin(b, PAL.stone, PAL.chalk);
      for (const s of [-1, 1]) b.xf([s * 0.2, 0.5, 0.02], [0, 0, s * 0.6], 1, () => F.ball(0, -0.13, 0, 0.15, PAL.stone, { ws: 10, hs: 6, fest: true, sx: 0.34, sz: 0.6 }));
    });
  }, FIGUR);
  // Schal, damit man im Winter nicht friert
  F.torus(0.5, 0.52, 0.17, 0.155, 0.042, rot, { seg: lod ? 8 : 18, tube: lod ? 4 : 7 });
  rohr(F, [[0.4, 0.51, 0.3], [0.38, 0.42, 0.36], [0.4, 0.32, 0.37]], 0.036, rot, 6);
  // der Zeigestock tippt auf den Zipfel
  F.rod([0.2, 0.52, 0.12], [-0.5, 0.82, vorn + 0.05], 0.012, hellholz, stab);
  F.ball(-0.5, 0.82, vorn + 0.05, 0.022, rot, klein);
  // Schnee an den Füßen der Tafel
  if (!lod) for (const [x, z, r] of [[-0.74, 0.06, 0.13], [-0.55, 0.16, 0.09], [0.72, -0.06, 0.1]]) F.ball(x, 0, z, r, weiss, { ws: 10, hs: 3, fest: true, sy: 0.5, lat: [0, 1.571] });
  return { w: 1.8, d: 1.02, h: 1.28, fleck: [1.5, 0.85] };
}

// Halle an der Saale. Die Azubis haben das Spiel selbst geschrieben, gesetzt wird mit den Zifferntasten.
function tictactoe({ F, L, lod }) {
  // ein kleiner Schreibtisch
  F.rbox(0, 0.5, -0.08, 1.5, 0.06, 0.8, 0.03, hellholz);
  F.rbox(-0.5, 0, -0.08, 0.42, 0.51, 0.7, 0.03, weiss);
  for (const y of [0.05, 0.2, 0.35]) {
    F.rbox(-0.5, y, 0.27, 0.37, 0.125, 0.02, 0.01, PAL.wall[3]);
    if (!lod) F.rod([-0.55, y + 0.065, 0.295], [-0.45, y + 0.065, 0.295], 0.01, chrom, stab);
  }
  for (const z of [-0.4, 0.24]) F.rbox(0.68, 0, z, 0.07, 0.51, 0.07, 0.02, weiss);
  // der alte Bildschirm
  const grau = PAL.wall[6];
  F.rbox(-0.12, 0.56, -0.16, 0.5, 0.05, 0.36, 0.05, PAL.stone);
  F.rbox(-0.12, 0.6, -0.12, 0.98, 0.84, 0.3, 0.06, grau);
  F.rbox(-0.12, 0.66, -0.34, 0.76, 0.68, 0.24, 0.1, PAL.stone);
  const vorn = 0.03;
  F.rbox(-0.12, 0.68, vorn, 0.86, 0.7, 0.02, 0.04, tinte);
  L.box(-0.12, 0.705, vorn + 0.008, 0.8, 0.65, 0.008, PAL.petrol, { flat: true });
  F.rod([0.28, 0.635, vorn], [0.28, 0.635, vorn + 0.02], 0.018, chrom, { seg: 8, caps: true });
  L.ball(0.2, 0.635, vorn + 0.006, 0.012, LEUCHTGRUEN, klein);
  // drei mal drei Felder
  const [mx, my, z, q] = [-0.12, 1.03, vorn + 0.026, 0.195];
  for (const s of [-0.5, 0.5]) {
    L.rod([mx + s * q, my - 1.45 * q, z], [mx + s * q, my + 1.45 * q, z], 0.008, PAL.skyHorizon, stab);
    L.rod([mx - 1.45 * q, my + s * q, z], [mx + 1.45 * q, my + s * q, z], 0.008, PAL.skyHorizon, stab);
  }
  const feld = (n) => [mx + ((n - 1) % 3 - 1) * q, my - (Math.floor((n - 1) / 3) - 1) * q];
  for (const n of [5, 6, 3, 7]) {
    const [x, y] = feld(n);
    const farbe = n === 6 ? PAL.skyTop : LEUCHTGRUEN;
    for (const s of [-1, 1]) L.rod([x - 0.055, y - s * 0.055, z], [x + 0.055, y + s * 0.055, z], 0.012, farbe, stab);
  }
  for (const n of [9, 4, 2]) ring(L, ...feld(n), z, 0.058, 0.011, PAL.orange, 10);
  // die Reihe, die keiner bemerkt hat
  L.rod([mx - 1.36 * q, my - 1.36 * q, z + 0.016], [mx + 1.36 * q, my + 1.36 * q, z + 0.016], 0.013, PAL.brass, stab);
  // der Ziffernblock, die Sieben ist gedrückt
  F.bau.xf([0.5, 0.56, 0.12], [0.16, -0.12, 0], 1, () => {
    F.rbox(0, 0, 0, 0.36, 0.05, 0.36, 0.03, tinte);
    for (let n = 1; n <= 9; n++) F.rbox(((n - 1) % 3 - 1) * 0.105, n === 7 ? 0.035 : 0.045, (Math.floor((n - 1) / 3) - 1) * 0.105, 0.088, 0.035, 0.088, 0.018, n === 7 ? gruen : weiss);
  });
  rohr(F, [[0.5, 0.58, -0.05], [0.46, 0.575, -0.24], [0.3, 0.58, -0.3]], 0.011, tinte, 5);
  // ein Partyhut für den Überraschungssieger, Luftschlangen
  F.bau.xf([-0.34, 1.43, -0.1], [0, 0, 0.16], 1, () => {
    F.lathe(0, 0, 0, [[0.13, 0], [0.09, 0.1], [0.045, 0.21], [0, 0.31]], [rot, senf, rot], { seg: lod ? 7 : 18 });
    F.ball(0, 0.31, 0, 0.045, weiss, rund);
  });
  const locke = (x0, y0, z0, r, h, farbe) => {
    const n = lod ? 5 : 22;
    rohr(F, Array.from({ length: n }, (_, i) => [x0 + Math.sin((i / n) * 15) * r, y0 - (i / n) * h, z0 + Math.cos((i / n) * 15) * r]), 0.011, farbe, 5);
  };
  locke(0.16, 1.44, 0.04, 0.035, 0.34, PAL.blossom[0]);
  locke(0.29, 1.45, 0.05, 0.03, 0.22, senf);
  rohr(F, [[0.12, 1.43, -0.06], [0.16, 1.47, 0.0], [0.17, 1.43, 0.07]], 0.011, PAL.blossom[0], 5);
  rohr(F, [[0.26, 1.43, -0.04], [0.29, 1.47, 0.01], [0.29, 1.44, 0.075]], 0.011, senf, 5);
  if (!lod) for (const [x, y, zz, c] of [[-0.7, 0.562, 0.2, rot], [-0.55, 0.562, 0.26, senf], [-0.4, 0.562, 0.2, blau], [-0.2, 0.562, 0.26, gruen], [0.05, 0.562, 0.22, rot], [0.2, 0.562, 0.27, blau], [0.5, 0, 0.42, senf], [0.2, 0, 0.36, rot], [-0.14, 0, 0.44, blau], [0.74, 0, 0.36, gruen]]) F.cyl(x, y && y - 0.001, zz, 0.021, 0.021, 0.006, c, { seg: 7 });
  return { w: 1.54, d: 0.98, h: 1.8, fleck: [1.45, 0.8] };
}

// Lampertheim. Statt auf Polstern sitzt man im Mais. Tags darauf suchte jemand darin seinen Ring.
function maissofa({ F, L, lod }) {
  const stoff = PAL.wall[3];
  const dunkel = blau;
  for (const x of [-0.62, 0.62]) for (const z of [-0.42, 0.3]) F.lathe(x, 0, z, [[0.035, 0], [0.05, 0.09]], holz, { seg: 8 });
  F.rbox(0, 0.08, -0.06, 1.5, 0.2, 0.88, 0.06, dunkel);
  // Lehne aus zwei dicken Polstern, runde Armlehnen
  for (const s of [-1, 1]) F.bau.xf([s * 0.335, 0.26, -0.4], [-0.1, 0, 0], 1, () => F.rbox(0, 0, 0, 0.68, 0.72, 0.2, 0.09, stoff, { prof: [[0, 0], [0, 0.6], [0.02, 0.67], [0.07, 0.72]], ks: [0.86, 1, 1.03, 1.06] }));
  for (const s of [-1, 1]) {
    F.rbox(s * 0.74, 0.08, -0.05, 0.2, 0.5, 0.92, 0.06, stoff);
    F.bau.xf([s * 0.74, 0.58, -0.5], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.09, 0], [0.12, 0.03], [0.12, 0.88], [0.09, 0.92]], stoff, { seg: lod ? 8 : 18, bottom: true }));
    if (!lod) F.rod([s * 0.74, 0.58, 0.415], [s * 0.74, 0.58, 0.432], 0.055, dunkel, { seg: 12, caps: true });
  }
  F.rbox(0, 0.1, 0.34, 1.3, 0.34, 0.1, 0.04, stoff);
  // der Mais: ein hügeliger Berg, obenauf einzelne Körner
  const h = (x, z) => 0.47 + 0.07 * Math.cos(x * 2.3) + 0.035 * Math.sin(x * 9 + z * 5) + 0.03 * Math.cos(z * 8 - x * 4);
  const [n, m] = lod ? [6, 3] : [14, 7];
  const [x0, x1, z0, z1] = [-0.65, 0.65, -0.34, 0.31];
  const ecke = (i, j) => {
    const x = x0 + ((x1 - x0) * i) / n;
    const z = z0 + ((z1 - z0) * j) / m;
    return [x, h(x, z), z];
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) F.quad(ecke(i, j + 1), ecke(i + 1, j + 1), ecke(i + 1, j), ecke(i, j), (i + j) % 2 ? PAL.gold : senf);
  const zahl = lod ? 14 : 105;
  for (let i = 0; i < zahl; i++) {
    // goldener Winkel: gleichmäßig verteilt, nirgends eine Reihe
    const a = i * 2.39996;
    const r = Math.sqrt((i + 0.5) / zahl);
    const [x, z] = [Math.cos(a) * r * 0.62, -0.02 + Math.sin(a) * r * 0.3];
    korn(F, x, h(x, z) + 0.012, z, lod ? 0.04 : 0.028, i % 4 === 0 ? PAL.brass : i % 3 ? PAL.gold : senf, { sy: 0.8, sx: i % 2 ? 1.25 : 0.95 });
  }
  // ein Kolben als Sofakissen
  F.bau.xf([-0.36, 0.6, -0.17], [-0.35, 0.2, 0.5], 1, () => {
    F.lathe(0, -0.2, 0, [[0.03, 0], [0.1, 0.05], [0.115, 0.16], [0.1, 0.3], [0.05, 0.42], [0, 0.46]], PAL.gold, { seg: lod ? 8 : 14 });
    if (!lod) for (let j = 0; j < 8; j++) for (let k = 0; k < 9; k++) {
      const [y, w] = [-0.13 + j * 0.044, ((k + (j % 2) / 2) / 9) * Math.PI - Math.PI / 2];
      const r = 0.112 - Math.abs(j - 2.4) ** 2 * 0.0022;
      korn(F, Math.sin(w) * r, y, Math.cos(w) * r, 0.022, j % 3 ? senf : PAL.brass);
    }
    for (const [w, k] of [[-0.9, 1], [0.95, 1], [2.4, 0.9], [-2.4, 0.9]]) rohr(F, [[Math.sin(w) * 0.05, -0.23, Math.cos(w) * 0.05], [Math.sin(w) * 0.13, -0.08, Math.cos(w) * 0.13], [Math.sin(w) * 0.17 * k, 0.08, Math.cos(w) * 0.17 * k], [Math.sin(w) * 0.24, 0.17, Math.cos(w) * 0.24]], (t) => 0.045 * (1 - t * 0.85), PAL.mais[1], 5);
  });
  // der Ring blitzt zwischen den Körnern
  const [rx, rz] = [0.33, 0.16];
  F.bau.xf([rx, h(rx, rz) + 0.075, rz], [0, -0.35, 0], 1, () => {
    ring(F, 0, 0, 0, 0.062, 0.012, PAL.brass, 10);
    L.ball(0, 0.083, 0, 0.028, PAL.skyHorizon, { ws: 6, hs: 3, flat: true, fest: true });
  });
  // übergelaufen
  for (const [x, z] of lod ? [[0.2, 0.5], [-0.3, 0.52]] : [[0.2, 0.5], [0.28, 0.55], [0.12, 0.56], [-0.3, 0.5], [-0.42, 0.55], [0.5, 0.5], [0.44, 0.6], [-0.06, 0.52], [0.62, 0.56], [-0.6, 0.53], [-0.22, 0.6], [0.02, 0.62]]) korn(F, x, 0.02, z, 0.027, (x * 100) % 3 ? PAL.gold : senf, { sy: 0.75 });
  return { w: 1.74, d: 1.3, h: 0.98, fleck: [1.6, 1.0] };
}

// Timmendorfer Strand. Gewonnen bei der Tombola, und keiner verrät, was in der gelben Tüte ist. Die Möwe will es wissen.
function gelbetuete(b) {
  const { F, lod } = b;
  // Holzkiste vom Strand
  F.rbox(0.18, 0, -0.06, 1.0, 0.36, 0.7, 0.02, hellholz);
  for (const y of [0.115, 0.235]) F.box(0.18, y, 0.293, 0.99, 0.014, 0.006, PAL.timber);
  for (const x of [-0.27, 0.63]) F.rbox(x, 0.01, 0.295, 0.07, 0.34, 0.025, 0.008, holz);
  // die Tüte: unten breit, oben offen, vorn mit Knicken
  const [tx, tz, y0] = [0.24, -0.08, 0.36];
  F.rbox(tx, y0, tz, 0.62, 0.66, 0.36, 0.03, PAL.signYellow, { prof: [[0.02, 0], [0, 0.03], [0.0, 0.5], [0.012, 0.66], [0.024, 0.66], [0.03, 0.44]], ks: [0.9, 1, 1, 1.03, 1, 0.8], top: false });
  F.rbox(tx, y0 + 0.6, tz, 0.585, 0.03, 0.325, 0.02, PAL.kuerbis[0]);
  F.rbox(tx, y0 + 0.54, tz, 0.63, 0.05, 0.37, 0.03, PAL.gold);
  // Fragezeichen auf der Front
  const vorn = tz + 0.186;
  rohr(F, [[tx - 0.11, y0 + 0.38, vorn], [tx - 0.06, y0 + 0.455, vorn], [tx + 0.04, y0 + 0.46, vorn], [tx + 0.1, y0 + 0.38, vorn], [tx + 0.05, y0 + 0.29, vorn], [tx, y0 + 0.24, vorn], [tx, y0 + 0.18, vorn]], 0.026, PAL.marine, 6);
  F.ball(tx, y0 + 0.105, vorn, 0.035, PAL.marine, rund);
  // Henkel
  for (const s of [-1, 1]) rohr(F, [[tx - 0.13, y0 + 0.62, tz + s * 0.165], [tx - 0.12, y0 + 0.78, tz + s * 0.18], [tx, y0 + 0.84, tz + s * 0.185], [tx + 0.12, y0 + 0.78, tz + s * 0.18], [tx + 0.13, y0 + 0.62, tz + s * 0.165]], 0.014, PAL.rust, 6);
  // Geschenkpapier lugt heraus
  for (const [x, z, w, c] of [[-0.2, 0.03, 0.3, weiss], [0.02, -0.06, -0.2, PAL.blossom[0]], [0.19, 0.04, -0.4, weiss]]) F.bau.xf([tx + x, y0 + 0.6, tz + z], [0, w, w * 0.5], 1, () => F.lathe(0, 0, 0, [[0.05, 0], [0.09, 0.07], [0.03, 0.13], [0, 0.15]], c, { seg: 5, facet: true }));
  // Lostopf aus Glas mit bunten Losen
  const [lx, lz] = [-0.56, 0.06];
  F.lathe(lx, 0, lz, [[0.2, 0], [0.2, 0.04], [0.09, 0.09], [0.08, 0.36], [0.19, 0.42]], holz, { seg: 10 });
  F.lathe(lx, 0.42, lz, [[0.14, 0], [0.2, 0.06], [0.23, 0.17], [0.2, 0.28]], PAL.skyHorizon, { seg: 12, top: false, bottom: true });
  F.torus(lx, 0.7, lz, 0.2, 0.018, chrom, { seg: lod ? 8 : 20, tube: 5 });
  const lose = [rot, blau, gruen, senf, PAL.blossom[0], PAL.orange];
  for (let i = 0; i < (lod ? 5 : 13); i++) {
    const [a, r] = [i * 2.4, 0.03 + 0.012 * i];
    b.xf([lx + Math.cos(a) * r, 0.7 + 0.03 * Math.sin(i * 1.7), lz + Math.sin(a) * r], [i * 0.9, a, 0.6 + i * 0.5], 1, () => {
      F.rod([0, -0.055, 0], [0, 0.055, 0], 0.022, lose[i % 6], stab);
      if (!lod) F.rod([0, -0.012, 0], [0, 0.012, 0], 0.026, weiss, { seg: 6, caps: true });
    });
  }
  F.lathe(lx, 0.69, lz, [[0.195, 0], [0.12, 0.012]], PAL.wall[0], { seg: 12 });
  // die Möwe auf der Kante, Kopf schräg über der Öffnung
  b.organisch(() => b.xf([tx + 0.31, y0 + 0.66, tz - 0.02], [0, -0.8, 0], 1, () => {
    F.ball(0, 0.22, -0.06, 0.155, weiss, { ...rund, sz: 1.45, sy: 0.95 });
    F.ball(0, 0.42, 0.13, 0.115, weiss, rund);
    F.ball(0, 0.32, 0.07, 0.105, weiss, { ...rund, sy: 1.25 });
    for (const s of [-1, 1]) {
      b.xf([s * 0.135, 0.25, -0.1], [0.12, 0, s * -0.12], 1, () => {
        F.ball(0, 0, 0, 0.14, PAL.stone, { ...rund, sx: 0.32, sy: 0.72, sz: 1.5 });
        F.ball(0, 0.0, -0.2, 0.06, tinte, { ...rund, sx: 0.4, sy: 0.6, sz: 1.5 });
      });
      rohr(F, [[s * 0.06, 0.1, 0], [s * 0.06, 0.0, 0.01]], 0.013, PAL.orange, 5);
      F.ball(s * 0.06, -0.008, 0.035, 0.036, PAL.orange, { ...rund, sy: 0.35, sz: 1.4 });
    }
    F.ball(0, 0.24, -0.29, 0.07, weiss, { ...rund, sy: 0.5, sz: 1.3 });
    F.bau.xf([0, 0.395, 0.22], [Math.PI / 2 + 0.35, 0, 0], 1, () => {
      F.lathe(0, 0, 0, [[0.036, 0], [0.028, 0.08], [0, 0.14]], PAL.gold, { seg: lod ? 5 : 9, bottom: true });
      F.ball(0, 0.095, 0.012, 0.018, rot, klein);
    });
    augen(b, 0.062, 0.455, 0.215, 0.021);
  }), FIGUR);
  // Sand und Muscheln
  if (!lod) {
    for (const [x, z, r] of [[-0.25, 0.4, 0.14], [0.5, 0.44, 0.17], [-0.75, 0.32, 0.1]]) F.ball(x, 0, z, r, PAL.wall[0], { ...rund, sy: 0.24, lat: [0, 1.571] });
    for (const [x, z, c] of [[-0.22, 0.44, PAL.blossom[0]], [0.44, 0.5, weiss], [0.58, 0.44, PAL.wall[2]]]) F.ball(x, 0.035, z, 0.04, c, { ...rund, sy: 0.6, sz: 1.2 });
  }
  return { w: 1.86, d: 1.24, h: 1.56, fleck: [1.45, 0.9] };
}

// Großarl. Adam hing schon fast in den Gurten und rief nach einem Taxi. Dieses hier fliegt.
function gleittaxi(b) {
  const { F, L, lod } = b;
  // Startwiese
  b.organisch(() => F.lathe(0, 0, 0, [[0.78, 0], [0.74, 0.05], [0.55, 0.11], [0.2, 0.14]], PAL.grass[1], { seg: lod ? 10 : 24, sz: 0.72 }), true);
  if (!lod) for (const [x, z, c] of [[-0.5, 0.2, weiss], [-0.36, 0.34, PAL.signYellow], [0.46, 0.28, PAL.blossom[0]], [0.56, 0.06, weiss], [-0.6, -0.05, PAL.blossom[0]], [0.3, 0.4, PAL.signYellow], [-0.14, 0.42, weiss]]) {
    F.rod([x, 0.03, z], [x, 0.14, z], 0.007, gruen, stab);
    F.bluete([x, 0.15, z + 0.005], [0, 0.6, 0.8], 0.045, c);
  }
  // der Schirm: elf pralle Kammern auf einem Bogen, gelb, mit dem Karoband der Taxis
  const n = lod ? 7 : 11;
  const R = 0.86;
  const mitteY = 0.92;
  for (let i = 0; i < n; i++) {
    const w = ((i - (n - 1) / 2) / (n - 1)) * 2.36;
    const breit = (2.36 / (n - 1)) * R;
    const tief = 0.56 - 0.24 * (Math.abs(w) / 1.18) ** 2;
    b.xf([Math.sin(w) * R * 0.92, mitteY + Math.cos(w) * R * 0.86, -0.04], [0, 0, -w], 1, () => {
      b.xf([0, 0, 0], [0.1, 0, 0], 1, () => {
        F.rbox(0, -0.05, 0, breit * 1.04, 0.11, tief, 0.05, PAL.signYellow, { prof: [[0.02, 0], [0, 0.03], [0, 0.07], [0.025, 0.11]], ks: [0.9, 1, 1, 1.04], bottom: true, seg: lod ? 2 : 4 });
        // Karo auf der Vorderkante, versetzt in zwei Reihen
        const k = breit / 2;
        for (const s of [-1, 1]) F.box(s * k * 0.5, s > 0 ? -0.018 : 0.006, tief / 2 + 0.002, k * 0.98, 0.024, 0.014, tinte);
      });
    });
  }
  // das Taxischild sitzt oben auf
  const oben = mitteY + R * 0.86 + 0.05;
  F.rbox(0, oben - 0.01, -0.02, 0.34, 0.04, 0.16, 0.02, tinte);
  L.rbox(0, oben + 0.025, -0.02, 0.32, 0.13, 0.12, 0.03, PAL.brass, { flat: true, k: 0.9 });
  // darauf ein kleiner Wagen als Zeichen
  F.extrude([[-0.1, 0], [0.1, 0], [0.1, 0.035], [0.06, 0.042], [0.035, 0.072], [-0.045, 0.072], [-0.07, 0.042], [-0.1, 0.035]].map(([x, y]) => [x, oben + 0.05 + y]), 0.036, 0.05, tinte);
  for (const s of [-1, 1]) F.rod([s * 0.055, oben + 0.05, 0.038], [s * 0.055, oben + 0.05, 0.054], 0.019, tinte, { seg: 9, caps: true });
  // Mast hinter dem Sitz, er trägt den Schirm
  F.rod([0, 0.08, -0.2], [0, mitteY + R * 0.86 - 0.03, -0.06], 0.022, chrom, { seg: 8, caps: true });
  // Leinen: von den Kammern zu den beiden Karabinern
  const gurt = [0.17, 0.78, 0.02];
  for (let i = 0; i < n; i += lod ? 2 : 1) {
    const w = ((i - (n - 1) / 2) / (n - 1)) * 2.36;
    if (Math.abs(w) < 0.05) continue;
    for (const z of lod ? [0.1] : [-0.2, 0.14]) F.rod([Math.sign(w) * gurt[0] + w * 0.018, gurt[1] + 0.03 * Math.cos(w * 1.3), gurt[2] + z * 0.07], [Math.sin(w) * (R * 0.92 - 0.03), mitteY + Math.cos(w) * (R * 0.86 - 0.03), z * (1 - Math.abs(w) * 0.3)], 0.004, i % 3 ? weiss : rot, { seg: 3, caps: true });
  }
  // der Sitz: ein Taxipolster im Gurtzeug
  F.rbox(0, 0.3, 0.06, 0.44, 0.12, 0.4, 0.05, tinte);
  F.bau.xf([0, 0.4, -0.1], [-0.16, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.44, 0.11, 0.05, tinte);
    for (let i = 0; i < 4; i++) for (const j of [0, 1]) F.box(-0.135 + i * 0.09, 0.26 + j * 0.05, 0.052, 0.09, 0.05, 0.008, (i + j) % 2 ? PAL.signYellow : weiss);
  });
  for (const s of [-1, 1]) {
    rohr(F, [[s * 0.2, 0.36, 0.2], [s * 0.225, 0.56, 0.14], [s * 0.19, 0.7, 0.05], [s * gurt[0], gurt[1] - 0.045, gurt[2]]], 0.017, senf, 6);
    F.torus(s * gurt[0], gurt[1], gurt[2], 0.03, 0.009, rot, { seg: lod ? 6 : 12, tube: 4 });
    F.rod([s * 0.16, 0.1, 0.0], [s * 0.16, 0.31, 0.03], 0.02, chrom, stab);
  }
  // Helm auf dem Sitz
  F.ball(0, 0.5, 0.1, 0.13, rot, { ...rund, sy: 0.92, lat: [-0.35, 1.571] });
  F.torus(0, 0.455, 0.1, 0.12, 0.016, tinte, { seg: lod ? 8 : 18, tube: 5 });
  if (!lod) for (const x of [-0.045, 0.045]) rohr(F, [[x, 0.52, 0.226], [x, 0.605, 0.155], [x, 0.612, 0.05]], 0.012, weiss, 5);
  return { w: 1.72, d: 1.14, h: 1.88, fleck: [1.4, 0.95] };
}

// Mailand. Am Schild stehen vier Ziffern. Streicht man die 3 und die 0, kommt Adams Preis heraus.
function taschenpreis({ F, L, lod }) {
  // Marmorsockel mit Lichtkante
  F.rbox(0, 0, -0.14, 1.24, 0.08, 0.74, 0.03, PAL.stone);
  F.rbox(0, 0.08, -0.14, 1.1, 0.56, 0.6, 0.04, PAL.chalk);
  F.rbox(0, 0.63, -0.14, 1.2, 0.07, 0.7, 0.03, PAL.stone);
  L.box(0, 0.612, 0.166, 1.02, 0.016, 0.01, PAL.brass, schein);
  if (!lod) for (const pts of [[[-0.5, 0.2], [-0.36, 0.34], [-0.4, 0.5], [-0.3, 0.6]], [[0.52, 0.56], [0.44, 0.4], [0.5, 0.22]]]) rohr(F, pts.map(([x, y]) => [x, y, 0.158]), (t) => 0.006 - 0.003 * t, PAL.concrete, 4);
  // Samtkissen mit Quasten
  F.rbox(0, 0.69, -0.14, 0.92, 0.12, 0.54, 0.09, PAL.marine, { prof: [[0.07, 0], [0.01, 0.03], [0, 0.06], [0.02, 0.09], [0.08, 0.12]], ks: [0.8, 0.95, 1, 1.03, 1.05], bottom: true, seg: lod ? 2 : 5 });
  for (const x of [-0.45, 0.45]) for (const z of [0.1, -0.38]) {
    F.ball(x, 0.745, z, 0.026, PAL.brass, rund);
    F.lathe(x * 1.04, 0.665, z + Math.sign(z) * 0.015, [[0.03, 0], [0.012, 0.075]], PAL.brass, { seg: 7, bottom: true });
  }
  // die Tasche: rotes Leder, runde Ecken, Klappe und goldener Verschluss
  const leder = PAL.rust;
  const y0 = 0.795;
  const zt = -0.14;
  F.rbox(0, y0, zt, 0.74, 0.46, 0.26, 0.07, leder, { prof: [[0.03, 0], [0, 0.035], [0.015, 0.3], [0.05, 0.43], [0.09, 0.46]], ks: [0.85, 0.98, 1, 1.03, 1.05], bottom: true, seg: lod ? 2 : 5 });
  const klappe = [[-0.33, 0.45], [0.33, 0.45], [0.352, 0.3], [0.3, 0.215], [0.16, 0.18], [0, 0.165], [-0.16, 0.18], [-0.3, 0.215], [-0.352, 0.3]];
  F.bau.xf([0, y0, zt + 0.118], [-0.1, 0, 0], 1, () => {
    F.extrude(klappe.map(([x, y]) => [x, y]), 0, 0.03, PAL.brick);
    if (!lod) schlaufe(F, weicheBahn(klappe.map(([x, y]) => [x * 0.93, 0.31 + (y - 0.31) * 0.88, 0.032]), 2, true), 0.005, PAL.haze, 5);
    F.rbox(0, 0.16, 0.035, 0.13, 0.1, 0.025, 0.012, PAL.brass);
    F.rod([0, 0.21, 0.045], [0, 0.21, 0.065], 0.026, PAL.gold, { seg: lod ? 7 : 14, caps: true });
  });
  // Henkel mit Ringen
  for (const s of [-1, 1]) {
    F.torus(s * 0.24, y0 + 0.47, zt, 0.03, 0.009, PAL.brass, { seg: lod ? 6 : 12, tube: 4 });
    F.ball(s * 0.24, y0 + 0.455, zt, 0.022, PAL.brass, klein);
  }
  rohr(F, [[-0.24, y0 + 0.48, zt], [-0.24, y0 + 0.66, zt], [-0.13, y0 + 0.79, zt], [0.13, y0 + 0.79, zt], [0.24, y0 + 0.66, zt], [0.24, y0 + 0.48, zt]], 0.026, leder, 7);
  // das Preisschild hängt am Henkel und liegt vorn am Sockel an
  rohr(F, [[0.24, y0 + 0.5, zt + 0.03], [0.34, y0 + 0.3, zt + 0.2], [0.46, 0.76, 0.25], [0.44, 0.52, 0.262]], 0.007, PAL.brass, 5);
  F.extrude([[-0.52, 0.16], [0.4, 0.16], [0.52, 0.27], [0.52, 0.47], [0.4, 0.57], [-0.52, 0.57]], 0.235, 0.26, weiss);
  F.extrude([[-0.495, 0.18], [0.39, 0.18], [0.5, 0.28], [0.5, 0.46], [0.39, 0.55], [-0.495, 0.55]], 0.255, 0.266, PAL.haze);
  F.rod([0.445, 0.5, 0.25], [0.445, 0.5, 0.274], 0.022, PAL.brass, { seg: 9, caps: true });
  pinselzahl(F, '2380€', -0.05, 0.26, 0.276, 0.215, 0.017, tinte);
  // weg mit der 3 und der 0
  for (const i of [1, 3]) {
    const x = -0.05 + (i - 2) * 0.172;
    for (const s of lod ? [1] : [1, -1]) F.rod([x - 0.085, 0.365 - s * 0.12, 0.297], [x + 0.085, 0.365 + s * 0.12, 0.297], 0.014, rot, stab);
  }
  // der Rotstift liegt noch da
  F.bau.xf([0.05, 0.03, 0.42], [0, 0.35, 0], 1, () => {
    F.rod([-0.2, 0, 0], [0.16, 0, 0], 0.028, rot, { seg: 6, caps: true });
    F.rod([0.16, 0, 0], [0.225, 0, 0], 0.028, PAL.wood, { r1: 0.009, seg: 6 });
    F.rod([0.222, 0, 0], [0.24, 0, 0], 0.01, rot, { r1: 0.002, seg: 6 });
  });
  return { w: 1.26, d: 1.04, h: 1.64, fleck: [1.25, 0.9] };
}

// Uelzen. Der Besuch bei der Feuerwehr fiel aus, gezeigt wurden bemalte Steine. Auf diesem fährt sie doch noch vor.
function malstein(b) {
  const { F, lod } = b;
  const [RX, RY, RZ, my, mz] = [0.72, 0.62, 0.46, 0.5, -0.12];
  // der Findling und ein kleinerer daneben
  F.ball(0, my, mz, 1, PAL.stone, { fest: true, ws: lod ? 14 : 34, hs: lod ? 7 : 16, sx: RX, sy: RY, sz: RZ, lat: [-0.93, 1.571], bottom: true });
  F.ball(0.62, 0.12, 0.14, 0.2, PAL.granite, { ...rund, sx: 1.05, sy: 0.85, lat: [-0.75, 1.571] });
  // auf der Oberfläche: aus Breite und Höhe wird ein Punkt auf dem Stein
  const luft = lod ? 0.03 : 0.01;
  const auf = (x, y, d = 0) => {
    const [u, v] = [x / RX, (y - my) / RY];
    const w = Math.sqrt(Math.max(0.04, 1 - u * u - v * v));
    const l = Math.hypot(u / RX, v / RY, w / RZ);
    const k = luft + d;
    return [x + (u / RX / l) * k, y + (v / RY / l) * k, mz + w * RZ + (w / RZ / l) * k];
  };
  const strich = (pts, r, farbe, d = 0.004) => rohr(F, pts.map(([x, y]) => auf(x, y, d)), r, farbe, 5);
  const flaeche = (x0, x1, y0, y1, farbe, d = 0) => {
    const [n, m] = lod ? [3, 2] : [Math.max(2, Math.round((x1 - x0) / 0.07)), Math.max(1, Math.round((y1 - y0) / 0.07))];
    const p = (i, j) => auf(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / m, d);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) F.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), farbe);
  };
  const scheibe = (x, y, r, farbe, d) => {
    const n = lod ? 7 : 16;
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI];
      F.tri(auf(x, y, d), auf(x + Math.cos(a) * r, y + Math.sin(a) * r, d), auf(x + Math.cos(c) * r, y + Math.sin(c) * r, d), farbe);
    }
  };
  // das Feuerwehrauto, gemalt wie von Kinderhand
  flaeche(-0.42, 0.18, 0.4, 0.66, rot);
  flaeche(0.18, 0.4, 0.4, 0.58, rot);
  flaeche(0.2, 0.35, 0.58, 0.72, PAL.skyHorizon);
  flaeche(-0.42, 0.4, 0.46, 0.495, weiss, 0.006);
  if (!lod) {
    for (const x of [-0.34, -0.19, -0.04]) flaeche(x - 0.045, x + 0.045, 0.53, 0.62, PAL.skyHorizon, 0.006);
    strich([[-0.43, 0.395], [-0.43, 0.67], [0.18, 0.67], [0.18, 0.73], [0.36, 0.73], [0.42, 0.57], [0.42, 0.395], [-0.43, 0.395]], 0.009, weiss);
  }
  // Leiter und Blaulicht
  for (const y of [0.73, 0.8]) strich([[-0.42, y - 0.02], [-0.12, y + 0.005], [0.14, y + 0.02]], 0.01, senf);
  if (!lod) for (let i = 0; i < 6; i++) strich([[-0.38 + i * 0.09, 0.71 + i * 0.006], [-0.38 + i * 0.09, 0.785 + i * 0.006]], 0.008, senf);
  scheibe(0.27, 0.765, 0.036, blau, 0.006);
  if (!lod) for (const [a, c] of [[-0.055, 0.03], [0, 0.065], [0.055, 0.03]]) strich([[0.27 + a, 0.79 + c * 0.4], [0.27 + a * 1.7, 0.8 + c]], 0.006, blau);
  for (const x of [-0.26, 0.24]) {
    scheibe(x, 0.375, 0.085, tinte, 0.012);
    scheibe(x, 0.375, 0.038, weiss, 0.018);
  }
  // die Kinder auf dem Stein: ein fragwürdiges Männchen
  if (!lod) {
    strich([[0.5, 0.42], [0.5, 0.52]], 0.008, weiss);
    strich([[0.46, 0.34], [0.5, 0.42], [0.54, 0.34]], 0.008, weiss);
    strich([[0.45, 0.52], [0.5, 0.47], [0.55, 0.53]], 0.008, weiss);
    scheibe(0.5, 0.575, 0.05, weiss, 0.004);
    for (const [x, y] of [[0.482, 0.585], [0.5, 0.6], [0.518, 0.585]]) scheibe(x, y, 0.009, tinte, 0.012);
    // Straße aus Kreide
    strich([[-0.5, 0.275], [-0.2, 0.28], [0.2, 0.275], [0.5, 0.29]], 0.012, weiss);
  }
  // Moos und Gras am Fuß
  b.organisch(() => {
    for (const [x, z, r] of [[-0.6, 0.1, 0.13], [-0.42, 0.22, 0.1], [0.36, 0.26, 0.1]]) F.ball(x, 0.02, z, r, PAL.grass[2], { ws: lod ? 5 : 8, hs: 3, sy: 0.7, laub: true, lat: [0, 1.571] });
  }, true);
  // der Eimer mit den Kreiden, für die Zweifler
  const [ex, ez] = [-0.36, 0.5];
  F.lathe(ex, 0, ez, [[0.1, 0], [0.13, 0.2], [0.138, 0.2], [0.138, 0.22], [0.127, 0.22], [0.112, 0.09]], blau, { seg: lod ? 8 : 18, top: false, bottom: true });
  F.lathe(ex, 0.17, ez, [[0.12, 0], [0.05, 0.004]], tinte, { seg: 10 });
  rohr(F, [[ex - 0.135, 0.2, ez], [ex - 0.12, 0.09, ez + 0.09], [ex, 0.05, ez + 0.135], [ex + 0.12, 0.09, ez + 0.09], [ex + 0.135, 0.2, ez]], 0.008, chrom, 5);
  for (const [x, z, w, v, c] of [[-0.05, 0.02, 0.25, 0.1, rot], [0.04, 0.04, -0.2, 0.15, senf], [0, -0.05, 0.05, -0.2, weiss], [0.06, -0.03, -0.35, -0.1, gruen]]) b.xf([ex + x, 0.12, ez + z], [v, 0, w], 1, () => F.lathe(0, 0, 0, [[0.026, 0], [0.024, 0.21], [0.016, 0.225]], c, { seg: 8 }));
  F.rod([-0.06, 0.026, 0.52], [0.13, 0.026, 0.46], 0.026, weiss, { r1: 0.022, seg: 9, caps: true });
  return { w: 1.66, d: 1.3, h: 1.14, fleck: [1.5, 1.0] };
}

// Newport Beach. Vollgas, und die Hand geht nicht mehr vom Griff: Das Rad ist schon halb auf der Düne.
function vollgasrad(b) {
  const { F, L, lod } = b;
  const sand = PAL.wall[0];
  // die Düne
  b.organisch(() => {
    F.ball(0.44, 0, -0.02, 0.42, sand, { ...rund, sx: 0.98, sy: 0.92, sz: 0.95, lat: [0, 1.571] });
    F.ball(0.1, 0, 0.16, 0.24, sand, { ...rund, sx: 1.3, sy: 0.55, sz: 0.85, lat: [0, 1.571] });
  }, true);
  // Bremsspur, die keine ist: Der Reifen hat nur gedreht
  F.rbox(-0.55, 0, -0.02, 0.56, 0.012, 0.09, 0.03, PAL.darkMetal);
  // das Rad, um die Hinterachse nach oben gekippt
  const r = 0.27;
  b.xf([-0.4, r + 0.036, -0.02], [0, 0, 0.46], 1, () => {
    const vx = 0.88;
    for (const x of [0, vx]) {
      ring(F, x, 0, 0, r, 0.034, tinte, 12);
      ring(F, x, 0, 0, r - 0.045, 0.012, chrom, 10);
      for (let i = 0; i < (lod ? 3 : 7); i++) {
        const w = (i / (lod ? 3 : 7)) * Math.PI;
        F.rod([x - Math.cos(w) * (r - 0.04), -Math.sin(w) * (r - 0.04), 0], [x + Math.cos(w) * (r - 0.04), Math.sin(w) * (r - 0.04), 0], 0.004, chrom, { seg: 3, caps: true });
      }
    }
    // Motor in der Hinterachse, er glüht
    F.rod([0, 0, -0.05], [0, 0, 0.05], 0.085, PAL.darkMetal, { seg: lod ? 8 : 18, caps: true });
    L.rod([0, 0, 0.045], [0, 0, 0.056], 0.05, PAL.orange, { seg: lod ? 7 : 14, caps: true, ...schein });
    F.rod([vx, 0, -0.045], [vx, 0, 0.045], 0.032, chrom, { seg: 8, caps: true });
    // Rahmen eines Strandrads: tiefer Bogen, dicke Rohre
    const lack = PAL.wall[3];
    rohr(F, [[0.04, 0.02, 0], [0.22, -0.02, 0], [0.42, 0.04, 0], [0.62, 0.22, 0], [0.71, 0.4, 0]], 0.032, blau, 7);
    rohr(F, [[0.34, 0.0, 0], [0.27, 0.22, 0], [0.22, 0.42, 0]], 0.026, blau, 7);
    rohr(F, [[0.03, 0.03, 0], [0.14, 0.2, 0], [0.26, 0.27, 0], [0.5, 0.3, 0], [0.69, 0.4, 0]], 0.022, blau, 7);
    // Gabel, Lenker und die Griffe
    for (const s of [-1, 1]) rohr(F, [[0.71, 0.36, s * 0.045], [0.8, 0.16, s * 0.055], [vx, 0, s * 0.055]], 0.017, chrom, 6);
    F.rod([0.72, 0.34, 0], [0.655, 0.52, 0], 0.03, blau, { seg: 9, caps: true });
    rohr(F, [[0.52, 0.6, 0.27], [0.62, 0.62, 0.19], [0.655, 0.53, 0.05], [0.655, 0.53, -0.05], [0.62, 0.62, -0.19], [0.52, 0.6, -0.27]], 0.015, chrom, 6);
    for (const s of [-1, 1]) F.rod([0.44, 0.585, s * 0.32], [0.545, 0.605, s * 0.255], 0.026, s > 0 ? rot : tinte, { seg: 8, caps: true });
    // Sattel, Gepäckträger mit Akku, Schutzblech
    F.rod([0.22, 0.4, 0], [0.2, 0.5, 0], 0.014, chrom, stab);
    F.ball(0.18, 0.52, 0, 0.1, holz, { ...rund, sx: 1.45, sy: 0.42, sz: 0.9 });
    F.rbox(-0.04, 0.33, 0, 0.36, 0.03, 0.16, 0.02, chrom);
    F.rbox(-0.05, 0.355, 0, 0.3, 0.1, 0.13, 0.03, tinte);
    for (let i = 0; i < 4; i++) L.box(-0.14 + i * 0.05, 0.385, 0.066, 0.036, 0.035, 0.008, LEUCHTGRUEN, schein);
    for (const s of [-1, 1]) F.rod([-0.12, 0.335, s * 0.06], [0, 0.02, s * 0.06], 0.009, chrom, stab);
    const p = (w, x) => [x + Math.cos(w) * (r + 0.055), Math.sin(w) * (r + 0.055), 0];
    rohr(F, [0.55, 1.1, 1.7, 2.3, 2.9].map((w) => p(w, 0)), 0.022, lack, 6);
    rohr(F, [0.35, 0.8, 1.3, 1.8, 2.3].map((w) => p(w, vx)), 0.022, lack, 6);
    // Tretlager, Kurbel, Pedale
    F.rod([0.34, 0, 0.02], [0.34, 0, 0.045], 0.065, chrom, { seg: lod ? 8 : 16, caps: true });
    for (const s of [-1, 1]) {
      F.rod([0.34, 0, s * 0.05], [0.34 + s * 0.07, s * 0.1, s * 0.06], 0.012, chrom, stab);
      F.rbox(0.34 + s * 0.07, s * 0.1 - 0.012, s * 0.1, 0.09, 0.025, 0.07, 0.01, tinte);
    }
    // Scheinwerfer und Korb mit Handtuch
    L.ball(0.79, 0.44, 0, 0.042, PAL.brass, { ...rund, flat: true });
    F.rod([0.72, 0.43, 0], [0.785, 0.44, 0], 0.044, chrom, { seg: 9, caps: true });
  });
  // Sand spritzt hinten weg
  if (!lod) for (const [x, y, z, k] of [[-0.68, 0.06, 0.06, 0.05], [-0.76, 0.03, -0.06, 0.06], [-0.74, 0.02, 0.1, 0.045], [-0.63, 0.02, -0.1, 0.05]]) F.ball(x, Math.max(y, k * 0.8), z, k, sand, { ...rund, sy: 0.8 });
  // ein Surfbrett steckt im Sand, mit Welle drauf
  b.xf([0.62, 0.1, -0.36], [-0.08, 0.1, -0.1], 1, () => {
    const brett = weicheBahn([[0, -0.1], [0.12, 0.05], [0.155, 0.5], [0.11, 0.95], [0, 1.16], [-0.11, 0.95], [-0.155, 0.5], [-0.12, 0.05]], lod ? 1 : 4, true);
    F.extrude(brett, -0.022, 0.022, weiss);
    F.extrude(brett.map(([x, y]) => [x * 0.42, 0.53 + (y - 0.53) * 0.8]), 0.018, 0.03, rot);
  });
  // Seestern und Muschel
  if (!lod) {
    F.bau.xf([0.2, 0.012, 0.44], [-Math.PI / 2, 0, 0.3], 1, () => F.extrude(Array.from({ length: 10 }, (_, i) => [Math.sin((i / 10) * 2 * Math.PI) * (i % 2 ? 0.035 : 0.085), Math.cos((i / 10) * 2 * Math.PI) * (i % 2 ? 0.035 : 0.085)]), -0.012, 0.022, PAL.orange));
    F.ball(0.56, 0.03, 0.42, 0.045, PAL.blossom[0], { ...rund, sy: 0.65, sz: 1.1 });
  }
  return { w: 1.72, d: 1.06, h: 1.26, fleck: [1.5, 0.75] };
}

// Vilnius. Aufs Klo nur mit dem Code vom Kassenzettel, und der Automat für den Kassenzettel lädt. Wer dringend muss, kneift.
function klocode(b) {
  const { F, L, lod } = b;
  // links die Tür im Rahmen, dahinter die Wand
  const [tx, tz] = [0.4, -0.22];
  F.rbox(tx, 0, tz - 0.06, 0.92, 1.72, 0.12, 0.03, PAL.wall[4]);
  F.rbox(tx - 0.03, 0, tz + 0.02, 0.66, 1.5, 0.06, 0.02, weiss);
  F.rbox(tx - 0.03, 0.02, tz + 0.045, 0.57, 1.44, 0.05, 0.015, PAL.door[0]);
  for (const y of [0.12, 0.42]) F.rbox(tx - 0.03, y, tz + 0.068, 0.42, 0.24, 0.012, 0.008, PAL.patina);
  // das Herz in der Tür leuchtet, denn drinnen wäre frei
  const herz = weicheBahn([[0, -0.09], [0.075, -0.01], [0.092, 0.055], [0.045, 0.09], [0, 0.05], [-0.045, 0.09], [-0.092, 0.055], [-0.075, -0.01]], lod ? 1 : 3, true);
  L.extrude(herz.map(([x, y]) => [tx - 0.03 + x, 1.16 + y]), tz + 0.066, tz + 0.078, PAL.brass, { flat: true });
  F.rod([tx - 0.24, 0.76, tz + 0.06], [tx - 0.24, 0.76, tz + 0.12], 0.018, chrom, stab);
  F.rod([tx - 0.25, 0.76, tz + 0.12], [tx - 0.13, 0.76, tz + 0.12], 0.017, chrom, { seg: 7, caps: true });
  // das Zahlenschloss, rot
  F.rbox(tx + 0.375, 0.74, tz + 0.01, 0.15, 0.32, 0.05, 0.02, tinte);
  L.box(tx + 0.375, 0.98, tz + 0.033, 0.11, 0.05, 0.008, rot, schein);
  for (let i = 0; i < (lod ? 0 : 12); i++) F.rbox(tx + 0.34 + (i % 3) * 0.035, 0.93 - Math.floor(i / 3) * 0.045, tz + 0.037, 0.026, 0.032, 0.014, 0.006, weiss);
  // rechts der Bestellautomat: Sanduhr und ein Balken, der kaum voran kommt
  const [ax, az] = [-0.5, -0.14];
  F.rbox(ax, 0, az, 0.46, 0.05, 0.4, 0.05, PAL.darkMetal);
  F.rbox(ax, 0.05, az - 0.03, 0.2, 0.52, 0.16, 0.04, chrom);
  F.rbox(ax, 0.5, az, 0.6, 1.02, 0.18, 0.06, PAL.orange);
  F.rbox(ax, 0.74, az + 0.09, 0.52, 0.72, 0.02, 0.03, tinte);
  L.box(ax, 0.765, az + 0.097, 0.47, 0.67, 0.008, PAL.signBlue, { flat: true, k: 0.95 });
  const s0 = az + 0.112;
  const [my, hw, hh] = [1.2, 0.09, 0.13];
  for (const s of [-1, 1]) {
    L.rod([ax - hw - 0.02, my + s * hh, s0], [ax + hw + 0.02, my + s * hh, s0], 0.013, weiss, stab);
    for (const q of [-1, 1]) L.rod([ax + q * hw, my + s * hh, s0], [ax + q * 0.008, my, s0], 0.009, weiss, stab);
  }
  L.extrude([[ax - 0.045, my + 0.065], [ax + 0.045, my + 0.065], [ax, my + 0.012]], s0 - 0.004, s0 + 0.004, PAL.brass, { flat: true });
  L.extrude([[ax - 0.066, my - hh + 0.012], [ax + 0.066, my - hh + 0.012], [ax, my - hh + 0.055]], s0 - 0.004, s0 + 0.004, PAL.brass, { flat: true });
  L.box(ax, 0.86, s0 - 0.006, 0.38, 0.055, 0.01, PAL.marine, { flat: true });
  L.box(ax - 0.155, 0.87, s0 + 0.002, 0.055, 0.035, 0.008, LEUCHTGRUEN, { flat: true });
  // Schlitz für den Kassenzettel, ein leerer Streifen hängt heraus
  F.rbox(ax, 0.58, az + 0.09, 0.28, 0.08, 0.03, 0.015, tinte);
  // die Klorolle hat es eilig: Beine über Kreuz, Schweißtropfen
  b.organisch(() => b.xf([0.0, 0, 0.36], [0, 0.12, -0.05], 1, () => {
    F.lathe(0, 0.2, 0, [[0.15, 0], [0.172, 0.02], [0.172, 0.31], [0.15, 0.33]], PAL.chalk, { seg: lod ? 10 : 22, bottom: true });
    F.lathe(0, 0.525, 0, [[0.075, 0], [0.06, 0.008]], PAL.wood, { seg: lod ? 7 : 14 });
    // das lose Blatt
    vier(F, [0.168, 0.5, -0.05], [0.168, 0.5, 0.05], [0.215, 0.24, 0.07], [0.215, 0.24, -0.05], weiss);
    rohr(F, [[-0.07, 0.21, 0.02], [-0.03, 0.12, 0.1], [0.06, 0.042, 0.1]], 0.03, PAL.chalk, 6);
    rohr(F, [[0.07, 0.21, 0.02], [0.05, 0.12, 0.04], [-0.06, 0.042, 0.04]], 0.03, PAL.chalk, 6);
    F.ball(0.09, 0.034, 0.13, 0.05, rot, { ...rund, sy: 0.6, sz: 1.35 });
    F.ball(-0.09, 0.03, 0.07, 0.05, rot, { ...rund, sy: 0.6, sz: 1.35 });
    // zusammengekniffene Augen und Mund
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.088, 0.43, 0.15], [s * 0.04, 0.405, 0.17], [s * 0.088, 0.38, 0.152]], 0.01, tinte, 5);
      F.ball(s * 0.098, 0.345, 0.145, 0.024, PAL.blossom[0], { ...klein, sz: 0.4 });
      rohr(F, [[s * 0.165, 0.36, 0.03], [s * 0.2, 0.28, 0.08], [s * 0.1, 0.25, 0.17]], 0.022, PAL.chalk, 6);
    }
    rohr(F, [[-0.035, 0.335, 0.172], [-0.012, 0.35, 0.174], [0.012, 0.333, 0.174], [0.035, 0.348, 0.172]], 0.008, tinte, 5);
    F.lathe(-0.185, 0.46, 0.07, [[0, 0], [0.02, 0.012], [0.018, 0.03], [0, 0.075]], PAL.skyTop, { seg: 7, top: false });
  }), FIGUR);
  // Zettel im Papierkorb, kein passender dabei
  F.lathe(-0.5, 0, 0.36, [[0.1, 0], [0.135, 0.28], [0.126, 0.28], [0.106, 0.1]], PAL.steel, { seg: lod ? 8 : 16, top: false, bottom: true });
  F.lathe(-0.5, 0.24, 0.36, [[0.13, 0], [0.05, 0.03]], PAL.darkMetal, { seg: 10 });
  for (const [x, z, w] of lod ? [[0, 0, 0.3]] : [[0, 0.02, 0.3], [-0.06, -0.03, -0.5], [0.06, -0.02, 0.9]]) F.bau.xf([-0.5 + x, 0.25, 0.36 + z], [0.3, w, w * 0.5], 1, () => F.rbox(0, 0, 0, 0.075, 0.14, 0.008, 0.003, weiss));
  if (!lod) for (const [x, z, w] of [[-0.3, 0.5, 0.4], [-0.68, 0.5, -0.6]]) F.bau.xf([x, 0, z], [0, w, 0], 1, () => F.box(0, 0, 0, 0.07, 0.006, 0.15, weiss));
  return { w: 1.74, d: 1.18, h: 1.74, fleck: [1.6, 0.9] };
}

// Monaco. Den Royal Flush trug Adam schon beim Hereinkommen, aufgenäht auf die Mütze.
const KARTEN = {
  A: [[[0, 0], [0.31, 1], [0.62, 0]], [[0.12, 0.36], [0.5, 0.36]]],
  K: [[[0.06, 0], [0.06, 1]], [[0.58, 1], [0.08, 0.44]], [[0.24, 0.6], [0.6, 0]]],
  Q: [[[0.31, 1], [0.08, 0.82], [0.03, 0.5], [0.08, 0.18], [0.31, 0], [0.54, 0.18], [0.59, 0.5], [0.54, 0.82], [0.33, 1]], [[0.36, 0.26], [0.62, -0.04]]],
  J: [[[0.5, 1], [0.5, 0.26], [0.42, 0.06], [0.26, 0], [0.1, 0.08], [0.04, 0.26]]],
};
const HERZ = [[0, -0.05], [0.042, -0.006], [0.051, 0.03], [0.025, 0.05], [0, 0.028], [-0.025, 0.05], [-0.051, 0.03], [-0.042, -0.006]];
function royalmuetze({ F, L, lod }) {
  // der runde Pokertisch mit Polsterrand
  F.lathe(0, 0, -0.08, [[0.34, 0], [0.32, 0.05], [0.1, 0.12], [0.09, 0.4], [0.2, 0.47]], holz, { seg: lod ? 9 : 20 });
  F.lathe(0, 0.45, -0.08, [[0.6, 0], [0.7, 0.04], [0.7, 0.075]], holz, { seg: lod ? 12 : 30, sz: 0.76, bottom: true });
  F.lathe(0, 0.525, -0.08, [[0.6, 0], [0.59, 0.004]], PAL.signGreen, { seg: lod ? 12 : 30, sz: 0.74 });
  // Polsterrand als ovale Schlaufe
  schlaufe(F, Array.from({ length: lod ? 12 : 30 }, (_, i) => [Math.cos((i / (lod ? 12 : 30)) * 2 * Math.PI) * 0.655, 0.535, -0.08 + Math.sin((i / (lod ? 12 : 30)) * 2 * Math.PI) * 0.5]), 0.048, PAL.walnut, 6);
  // die Mütze: sechs Bahnen, Knopf, Schirm nach vorn
  const [mx, mz, y0] = [0, -0.14, 0.56];
  F.ball(mx, y0, mz, 0.42, weiss, { ...rund, sy: 1.02, lat: [0, 1.571], sz: 0.95 });
  F.lathe(mx, y0 - 0.025, mz, [[0.41, 0], [0.425, 0.02], [0.422, 0.07]], rot, { seg: lod ? 10 : 26, sz: 0.95, top: false });
  F.ball(mx, y0 + 0.43, mz, 0.036, rot, rund);
  if (!lod) for (let i = 0; i < 6; i++) {
    const w = (i / 6) * 2 * Math.PI + Math.PI / 6;
    rohr(F, [0.12, 0.5, 0.9, 1.3].map((v) => [mx + Math.sin(w) * Math.cos(v) * 0.424, y0 + Math.sin(v) * 0.432, mz + Math.cos(w) * Math.cos(v) * 0.403]), 0.006, PAL.stone, 4);
  }
  // Schirm: ein flacher Bogen
  const n = lod ? 5 : 12;
  const schirm = (t, a) => {
    const w = (t - 0.5) * 2.3;
    const r = 0.4 + a * 0.24 * Math.cos(w * 0.85);
    return [mx + Math.sin(w) * r, y0 + 0.005 - a * 0.05 - 0.05 * Math.sin(w) ** 2 * a, mz + Math.cos(w) * r * 0.97];
  };
  for (let i = 0; i < n; i++) {
    const [t, u] = [i / n, (i + 1) / n];
    vier(F, schirm(t, 0), schirm(t, 1), schirm(u, 1), schirm(u, 0), rot);
  }
  rohr(F, Array.from({ length: n + 1 }, (_, i) => schirm(i / n, 1)), 0.012, PAL.rust, 5);
  // fünf Karten als Fächer auf der Stirn, alles Herz
  const blatt = ['10', 'J', 'Q', 'K', 'A'];
  blatt.forEach((name, i) => {
    const w = (i - 2) * -0.27;
    F.bau.xf([mx, y0 + 0.03, mz + 0.425 + i * 0.013], [-0.14, 0, w], 1, () => {
      F.rbox(0, 0.29, 0, 0.255, 0.37, 0.011, 0.005, weiss);
      const y = 0.52;
      const h = 0.09;
      const zuege = name === '10' ? null : KARTEN[name];
      if (zuege) for (const zug of zuege) rohr(F, zug.map(([u, v]) => [-0.105 + u * h, y + v * h, 0.009]), 0.0085, rot, 4);
      else pinselzahl(F, '10', -0.05, y, 0.009, h * 0.92, 0.0085, rot);
      if (i === 4) F.extrude(HERZ.map(([x, yy]) => [0.03 + x * 1.7, 0.405 + yy * 1.7]), 0.004, 0.012, rot);
      else F.extrude(HERZ.map(([x, yy]) => [-0.08 + x * 0.62, 0.468 + yy * 0.62]), 0.004, 0.011, rot);
    });
  });
  // Chips in Türmen
  const turm = (x, z, k, farbe) => {
    for (let i = 0; i < (lod ? 1 : k); i++) {
      const h = lod ? k * 0.026 : 0.024;
      F.cyl(x + (i % 2) * 0.004, 0.53 + i * 0.026, z, 0.056, 0.056, h, farbe, { seg: lod ? 7 : 13 });
      if (!lod) for (let j = 0; j < 4; j++) F.bau.xf([x + (i % 2) * 0.004, 0.53 + i * 0.026, z], [0, j * 1.571 + i * 0.4, 0], 1, () => F.box(0, 0.003, 0.053, 0.026, 0.018, 0.01, weiss));
    }
  };
  turm(0.5, 0.12, 5, rot);
  turm(0.55, -0.05, 3, blau);
  turm(-0.5, 0.12, 4, PAL.fir);
  turm(-0.55, -0.06, 2, PAL.orange);
  // kleine Tischlampe wirft Licht
  F.lathe(0.42, 0.53, -0.32, [[0.06, 0], [0.012, 0.03], [0.012, 0.3]], PAL.brass, { seg: 9 });
  L.lathe(0.42, 0.8, -0.32, [[0.11, 0], [0.06, 0.12]], PAL.brass, { seg: lod ? 8 : 16, flat: true, k: 0.9 });
  return { w: 1.42, d: 1.26, h: 1.26, fleck: [1.2, 1.0] };
}

// Erlensee. Der erste Test mit dem Megafon war zu leise. Am Regler ist noch Luft nach oben, beim Spatz eher nicht.
function megafonregler(b) {
  const { F, L, lod } = b;
  // Dreibein
  const kopf = [-0.3, 0.92, -0.1];
  for (const [x, z] of [[-0.72, 0.18], [0.02, 0.24], [-0.34, -0.56]]) {
    F.rod(kopf, [x, 0.03, z], 0.024, PAL.darkMetal, { r1: 0.018, seg: 7, caps: true });
    F.ball(x, 0.034, z, 0.034, tinte, rund);
  }
  F.lathe(kopf[0], 0.86, kopf[2], [[0.06, 0], [0.08, 0.05], [0.05, 0.16]], tinte, { seg: 10, bottom: true });
  // das Megafon zeigt nach rechts vorn
  b.xf([-0.3, 1.2, -0.1], [0, -0.42, 0.06], 1, () => b.xf([0, 0, 0], [0, 0, -Math.PI / 2], 1, () => {
    F.lathe(0, -0.42, 0, [[0.13, 0], [0.15, 0.02], [0.15, 0.2], [0.12, 0.24]], tinte, { seg: lod ? 9 : 20, bottom: true });
    F.lathe(0, -0.2, 0, [[0.09, 0], [0.105, 0.2], [0.17, 0.44], [0.27, 0.62], [0.34, 0.68]], [weiss, weiss, weiss, rot], { seg: lod ? 12 : 28, top: false, crease: -1 });
    // innen dunkel, vorn ein Wulst, in der Mitte der Kegel
    F.lathe(0, -0.2, 0, [[0.333, 0.675], [0.262, 0.61], [0.16, 0.43], [0.09, 0.25]], PAL.rust, { seg: lod ? 12 : 28, crease: -1, top: true });
    F.torus(0, 0.48, 0, 0.337, 0.018, rot, { seg: lod ? 12 : 28, tube: lod ? 4 : 6 });
    F.lathe(0, 0.06, 0, [[0.07, 0], [0.085, 0.06], [0.05, 0.22], [0, 0.26]], chrom, { seg: lod ? 7 : 14 });
  }));
  // Griff
  b.xf([-0.3, 1.2, -0.1], [0, -0.42, 0.06], 1, () => {
    rohr(F, [[-0.32, 0.13, 0], [-0.3, 0.24, 0], [-0.1, 0.25, 0], [-0.06, 0.1, 0]], 0.024, tinte, 7);
  });
  // der Regler: eine Kiste mit Skala, der Zeiger steht erst in der Mitte
  const [kx, kz] = [-0.3, 0.3];
  F.rbox(kx, 0.0, kz, 0.66, 0.58, 0.28, 0.05, PAL.marine);
  F.rbox(kx, 0.04, kz + 0.135, 0.58, 0.5, 0.02, 0.03, tinte);
  const z = kz + 0.15;
  const [rx, ry] = [kx, 0.23];
  const zahl = lod ? 6 : 11;
  for (let i = 0; i < zahl; i++) {
    const w = -1.95 + (3.9 * i) / (zahl - 1);
    const farbe = i < zahl * 0.6 ? LEUCHTGRUEN : i < zahl * 0.8 ? PAL.signYellow : rot;
    F.bau.xf([rx, ry, z], [0, 0, -w], 1, () => (i <= zahl * 0.55 ? L : F).rbox(0, 0.165, 0, 0.026, 0.05, 0.014, 0.006, i <= zahl * 0.55 ? farbe : i < zahl * 0.8 ? PAL.gold : PAL.rust, i <= zahl * 0.55 ? { flat: true, k: 0.9 } : {}));
  }
  F.rod([rx, ry, z - 0.01], [rx, ry, z + 0.05], 0.115, chrom, { r1: 0.1, seg: lod ? 9 : 22, caps: true });
  F.bau.xf([rx, ry, z + 0.05], [0, 0, -0.12], 1, () => F.rbox(0, 0.02, 0, 0.022, 0.075, 0.012, 0.005, rot));
  // Pfeil: noch höher
  if (!lod) {
    const b2 = [0.5, 0.9, 1.3, 1.6].map((w) => [rx + Math.sin(w) * 0.145, ry + Math.cos(w) * 0.145, z + 0.02]);
    rohr(F, b2, 0.009, weiss, 5);
    F.bau.xf(b2[3], [0, 0, -1.6 - Math.PI / 2], 1, () => F.lathe(0, 0, 0, [[0.03, 0], [0, 0.05]], weiss, { seg: 6 }));
  }
  rohr(F, [[kx + 0.28, 0.52, kz - 0.08], [kx + 0.36, 0.72, kz - 0.1], [-0.12, 0.98, 0.06], [-0.24, 1.08, 0.02]], 0.014, tinte, 5);
  // Schallwellen
  for (const [i, r] of [[0, 0.16], [1, 0.25]]) {
    const p = (w) => [0.36 + r * Math.cos(w) * 0.92, 1.24 + r * Math.sin(w) * 1.1, 0.2 + r * Math.cos(w) * 0.4];
    rohr(F, [-0.7, -0.35, 0, 0.35, 0.7].map(p), 0.014, i ? PAL.skyTop : blau, 6);
  }
  // der Spatz auf dem Pfosten, mit Gehörschutz und zerzaust
  F.lathe(0.62, 0, 0.32, [[0.09, 0], [0.09, 0.02], [0.07, 0.06], [0.07, 0.58], [0.085, 0.6], [0.085, 0.64]], hellholz, { seg: lod ? 8 : 16 });
  b.organisch(() => b.xf([0.62, 0.64, 0.32], [0, -0.35, -0.13], 1, () => {
    F.ball(0, 0.15, 0, 0.15, PAL.roof[4], { ...rund, sz: 1.08, sy: 0.98 });
    F.ball(0, 0.13, 0.05, 0.12, PAL.haze, { ...rund, sy: 1.02 });
    F.ball(0, 0.31, 0.02, 0.115, PAL.roof[4], rund);
    F.ball(0, 0.285, 0.065, 0.08, PAL.haze, rund);
    F.bau.xf([0, 0.3, 0.125], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.028, 0], [0, 0.06]], PAL.gold, { seg: lod ? 5 : 8 }));
    for (const s of [-1, 1]) {
      // zugekniffen
      rohr(F, [[s * 0.075, 0.36, 0.105], [s * 0.04, 0.342, 0.125], [s * 0.075, 0.325, 0.112]], 0.008, tinte, 5);
      F.ball(s * 0.145, 0.15, -0.03, 0.09, PAL.timber, { ...rund, sx: 0.42, sz: 1.25 });
      F.rod([s * 0.1, 0.32, 0.01], [s * 0.145, 0.32, 0.01], 0.055, rot, { seg: lod ? 8 : 16, caps: true });
      F.ball(s * 0.145, 0.32, 0.01, 0.045, PAL.rust, { ...rund, sx: 0.4 });
      F.ball(s * 0.05, 0.012, 0.05, 0.03, PAL.orange, { ...klein, sy: 0.5, sz: 1.5 });
    }
    rohr(F, [[-0.125, 0.34, 0.01], [-0.1, 0.42, 0.01], [0, 0.455, 0.01], [0.1, 0.42, 0.01], [0.125, 0.34, 0.01]], 0.014, tinte, 6);
    for (const [x, z1, h] of [[0.03, -0.04, 0.09], [0.0, -0.06, 0.1], [-0.03, -0.05, 0.075]]) rohr(F, [[x, 0.4, z1], [x + 0.05, 0.45, z1 - 0.04], [x + 0.1, 0.4 + h, z1 - 0.06]], (t) => 0.014 * (1.15 - t), PAL.timber, 5);
    rohr(F, [[0, 0.14, -0.13], [0.03, 0.17, -0.24], [0.06, 0.22, -0.3]], (t) => 0.045 - 0.02 * t, PAL.timber, 6);
  }), FIGUR);
  return { w: 1.7, d: 1.2, h: 1.6, fleck: [1.45, 1.0] };
}

// Mogendorf. 723 Kilometer, weil der Chat das Navi hatte. Am Ende schläft der Wagen an der Säule ein.
function umwegstein(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.07, 1.16, 0.12, PAL.grass[0]);
  // die Strecke: lauter Schleifen, jede ein wenig höher als die davor
  const bahn = weicheBahn([
    [-0.72, 0.47], [-0.5, 0.36], [-0.3, 0.12], [-0.42, -0.08], [-0.62, 0.0], [-0.6, 0.22], [-0.34, 0.34], [-0.08, 0.26], [0.06, 0.06], [-0.06, -0.08], [-0.2, 0.04], [-0.12, 0.26], [0.1, 0.42], [0.34, 0.4], [0.5, 0.3],
  ], lod ? 2 : 6);
  const m = bahn.length - 1;
  const rand = (i, s) => {
    const [a, c] = [bahn[Math.max(0, i - 1)], bahn[Math.min(m, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    return [bahn[i][0] - ((c[1] - a[1]) / l) * s, bahn[i][1] + ((c[0] - a[0]) / l) * s];
  };
  const y = (i) => 0.078 + (i / m) * 0.05;
  for (let i = 0; i < m; i++) {
    const streifen = (s0, s1, h, farbe) => {
      const p = (k, s) => {
        const [x, z] = rand(k, s);
        return [x, y(k) + h, z];
      };
      F.quad(p(i, s1), p(i + 1, s1), p(i + 1, s0), p(i, s0), farbe, { beide: true });
    };
    streifen(-0.058, 0.058, 0, PAL.asphalt);
    if (!lod && i % 3 !== 2) streifen(-0.007, 0.007, 0.006, weiss);
  }
  // vier Ziele aus dem Chat stecken als Nadeln an der Strecke
  for (const [x, z, c] of [[-0.72, -0.12, rot], [-0.44, 0.5, blau], [-0.02, -0.2, PAL.orange], [0.22, 0.14, PAL.blossom[0]]]) {
    F.lathe(x, 0.06, z, [[0.004, 0], [0.03, 0.09], [0.062, 0.17], [0.058, 0.23], [0.03, 0.262], [0, 0.27]], c, { seg: lod ? 7 : 14 });
    F.ball(x, 0.245, z + 0.045, 0.026, weiss, { ...rund, sz: 0.7 });
  }
  // der Kilometerstein
  const [sx, sz] = [-0.3, -0.36];
  F.rbox(sx, 0.05, sz, 1.02, 0.1, 0.3, 0.04, PAL.granite);
  const stein = [[-0.46, 0], [0.46, 0], [0.46, 0.5], [0.4, 0.68], [0.26, 0.8], [0, 0.85], [-0.26, 0.8], [-0.4, 0.68], [-0.46, 0.5]];
  F.extrude(stein.map(([x, h]) => [sx + x, 0.14 + h]), sz - 0.09, sz + 0.09, PAL.chalk);
  F.extrude(stein.map(([x, h]) => [sx + x * 0.92, 0.17 + h * 0.93]), sz + 0.085, sz + 0.1, weiss);
  pinselzahl(F, '723', sx, 0.5, sz + 0.11, 0.24, 0.022, tinte);
  pinselzahl(F, 'km', sx, 0.25, sz + 0.11, 0.18, 0.017, PAL.rust);
  // ein Pfeil im Kreis als Zeichen für den Umweg
  if (!lod) {
    rohr(F, [0.4, 1.2, 2.1, 3, 3.9, 4.7, 5.4].map((w) => [sx + Math.sin(w) * 0.062, 0.86 + Math.cos(w) * 0.062, sz + 0.11]), 0.012, rot, 5);
    F.bau.xf([sx + Math.sin(5.4) * 0.062, 0.86 + Math.cos(5.4) * 0.062, sz + 0.11], [0, 0, -0.75], 1, () => F.lathe(0, 0, 0, [[0.034, 0], [0, 0.055]], rot, { seg: 6 }));
  }
  // die Ladesäule und der müde Wagen
  F.rbox(0.66, 0.06, -0.34, 0.2, 0.86, 0.18, 0.06, weiss);
  F.rbox(0.66, 0.06, -0.34, 0.24, 0.08, 0.22, 0.05, PAL.darkMetal);
  L.box(0.66, 0.68, -0.247, 0.12, 0.13, 0.008, LEUCHTGRUEN, schein);
  F.extrude([[0.665, 0.8], [0.63, 0.735], [0.658, 0.735], [0.648, 0.69], [0.69, 0.76], [0.662, 0.76]], -0.244, -0.234, PAL.fir);
  b.xf([0.52, 0.128, 0.16], [0, 0.62, 0], 1, () => {
    F.rbox(0, 0.05, 0, 0.3, 0.13, 0.56, 0.09, weiss, { ks: [0.88, 0.97, 1.02, 1.05] });
    F.ball(0, 0.165, -0.03, 0.15, PAL.glassDark, { ...rund, sx: 0.88, sy: 0.78, sz: 1.25 });
    F.ball(0, 0.185, -0.04, 0.142, weiss, { ...rund, sx: 0.84, sy: 0.75, sz: 1.05 });
    for (const s of [-1, 1]) for (const z of [-0.17, 0.17]) {
      F.rod([s * 0.115, 0.06, z], [s * 0.158, 0.06, z], 0.06, tinte, { seg: lod ? 7 : 14, caps: true });
      if (!lod) F.rod([s * 0.156, 0.06, z], [s * 0.163, 0.06, z], 0.03, chrom, { seg: 9, caps: true });
    }
    // geschlossene Augen und ein kleiner Mund
    for (const s of [-1, 1]) rohr(F, [[s * 0.105, 0.128, 0.268], [s * 0.08, 0.108, 0.281], [s * 0.05, 0.126, 0.284]], 0.009, tinte, 5);
    rohr(F, [[-0.02, 0.085, 0.285], [0, 0.078, 0.286], [0.02, 0.085, 0.285]], 0.006, tinte, 5);
    F.rod([-0.15, 0.145, -0.19], [-0.2, 0.155, -0.2], 0.022, tinte, { seg: 7, caps: true });
    // eine Schlafmütze mit Bommel
    F.bau.xf([0, 0.275, -0.03], [-0.1, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.118, 0], [0.108, 0.05], [0.07, 0.11]], blau, { seg: lod ? 8 : 16 }));
    F.torus(0, 0.284, -0.03, 0.115, 0.022, PAL.haze, { seg: lod ? 8 : 18, tube: lod ? 4 : 6 });
    rohr(F, [[0, 0.375, -0.04], [0.06, 0.435, -0.05], [0.15, 0.4, -0.04], [0.19, 0.32, -0.02]], (t) => 0.075 - 0.05 * t, blau, 8);
    F.ball(0.195, 0.29, -0.015, 0.038, PAL.haze, rund);
  });
  rohr(F, [[0.24, 0.283, 0.11], [0.2, 0.22, 0.02], [0.27, 0.13, -0.14], [0.42, 0.24, -0.27], [0.57, 0.5, -0.33]], 0.014, tinte, 6);
  return { w: 1.68, d: 1.18, h: 1, fleck: [1.6, 1.1] };
}

// Langgöns. Ein Gasthof mit amerikanischem Briefkasten, und dafür gab es im Netz einen Stern.
function sternbriefkasten({ F, lod }) {
  // das Fachwerkhaus, klein wie eine Puppenstube
  const [hx, hz] = [-0.4, -0.2];
  F.rbox(hx, 0, hz, 0.86, 0.1, 0.6, 0.02, PAL.stone);
  F.box(hx, 0.1, hz, 0.8, 0.66, 0.54, PAL.chalk);
  F.extrude([[hx - 0.4, 0.75], [hx + 0.4, 0.75], [hx, 1.27]], hz - 0.265, hz + 0.265, PAL.chalk);
  const v = hz + 0.27;
  const balken = (x0, y0, x1, y1, d = 0.052, vor = 0.004) => {
    const l = Math.hypot(x1 - x0, y1 - y0);
    F.bau.xf([hx + (x0 + x1) / 2, (y0 + y1) / 2, v], [0, 0, Math.atan2(y1 - y0, x1 - x0)], 1, () => F.box(0, -d / 2, vor, l, d, 0.028, PAL.timber));
  };
  for (const y of [0.125, 0.45, 0.745]) balken(-0.41, y, 0.41, y);
  for (const x of [-0.38, -0.13, 0.13, 0.38]) balken(x, 0.15, x, 0.72, 0.05, 0.001);
  balken(-0.35, 0.17, -0.16, 0.43, 0.04, -0.003);
  balken(0.35, 0.17, 0.16, 0.43, 0.04, -0.003);
  balken(-0.18, 0.77, 0, 1.03, 0.04, -0.003);
  balken(0.18, 0.77, 0, 1.03, 0.04, -0.003);
  balken(0, 0.77, 0, 1.16, 0.045, 0.001);
  // Fenster mit Läden und Blumen, Tür
  for (const x of [-0.255, 0.255]) {
    F.box(hx + x, 0.51, v + 0.004, 0.15, 0.18, 0.012, PAL.glassDark);
    F.box(hx + x, 0.595, v + 0.012, 0.15, 0.012, 0.01, weiss);
    F.box(hx + x, 0.51, v + 0.012, 0.012, 0.18, 0.01, weiss);
    F.rbox(hx + x, 0.475, v + 0.03, 0.19, 0.04, 0.05, 0.01, holz);
    for (const s of lod ? [0] : [-0.06, 0, 0.06]) F.ball(hx + x + s, 0.528, v + 0.04, 0.03, s ? rot : PAL.blossom[0], { ...klein, laub: true });
  }
  F.rbox(hx, 0.14, v + 0.014, 0.2, 0.3, 0.02, 0.01, PAL.fir);
  F.ball(hx + 0.065, 0.28, v + 0.032, 0.014, PAL.brass, klein);
  // Dach mit Ziegelreihen, Schornstein
  for (const s of [-1, 1]) {
    F.bau.xf([hx + s * 0.225, 1.02, hz], [0, 0, -s * 0.915], 1, () => {
      F.rbox(0, 0, 0, 0.7, 0.05, 0.68, 0.015, PAL.roof[0]);
      if (!lod) for (let i = 0; i < 5; i++) F.rbox(-0.27 + i * 0.135, 0.045, 0, 0.05, 0.02, 0.67, 0.008, PAL.roof[1]);
    });
  }
  F.rbox(hx - 0.2, 1.08, hz - 0.1, 0.12, 0.34, 0.12, 0.015, PAL.brick);
  // der Briefkasten, viel zu groß und viel zu amerikanisch
  const [bx, bz, by] = [0.46, 0.02, 0.78];
  F.rbox(bx, 0, bz, 0.11, 0.8, 0.11, 0.02, hellholz);
  F.bau.xf([bx, 0.56, bz + 0.02], [0.75, 0, 0], 1, () => F.rbox(0, 0, 0.02, 0.07, 0.24, 0.07, 0.015, hellholz));
  F.rbox(bx, by - 0.01, bz, 0.44, 0.04, 0.7, 0.02, hellholz);
  const bogen = [[-0.19, 0], [0.19, 0], ...Array.from({ length: lod ? 6 : 15 }, (_, i) => {
    const w = (i / (lod ? 5 : 14)) * Math.PI;
    return [Math.cos(w) * 0.19, 0.2 + Math.sin(w) * 0.19];
  })];
  F.extrude(bogen.map(([x, y]) => [bx + x, by + 0.03 + y]), bz - 0.33, bz + 0.3, chrom);
  F.extrude(bogen.map(([x, y]) => [bx + x * 1.06, by + 0.022 + y * 1.05]), bz + 0.27, bz + 0.295, PAL.darkMetal);
  F.extrude(bogen.map(([x, y]) => [bx + x * 0.9, by + 0.045 + y * 0.92]), bz + 0.296, bz + 0.304, tinte);
  // die Klappe steht offen, Post schaut heraus
  F.bau.xf([bx, by + 0.035, bz + 0.31], [1.95, 0, 0], 1, () => F.extrude(bogen.map(([x, y]) => [x, y]), -0.012, 0.012, chrom));
  for (const [x, w, c] of [[-0.06, 0.12, weiss], [0.05, -0.16, PAL.wall[0]]]) F.bau.xf([bx + x, by + 0.05, bz + 0.33], [0, w, w * 0.6], 1, () => {
    F.rbox(0, 0, 0, 0.13, 0.19, 0.22, 0.004, c, { prof: [[0, 0], [0, 0.012]] });
    F.box(0.0, 0.0125, 0.06, 0.05, 0.004, 0.05, rot);
  });
  // die rote Fahne ist oben
  F.rod([bx + 0.19, by + 0.17, bz + 0.05], [bx + 0.226, by + 0.17, bz + 0.05], 0.025, PAL.brass, { seg: 8, caps: true });
  F.rbox(bx + 0.208, by + 0.16, bz + 0.05, 0.014, 0.36, 0.035, 0.005, rot);
  F.rbox(bx + 0.208, by + 0.42, bz + 0.105, 0.022, 0.1, 0.14, 0.005, rot);
  // die Bewertung: ein Stern von fünf
  F.rbox(-0.2, 0, 0.36, 0.05, 0.14, 0.05, 0.015, holz);
  F.rbox(-0.7, 0, 0.36, 0.05, 0.14, 0.05, 0.015, holz);
  F.rbox(-0.45, 0.1, 0.36, 0.8, 0.22, 0.04, 0.02, PAL.marine);
  for (let i = 0; i < 5; i++) {
    const stern = Array.from({ length: 10 }, (_, j) => [Math.sin((j / 10) * 2 * Math.PI) * (j % 2 ? 0.032 : 0.074), Math.cos((j / 10) * 2 * Math.PI) * (j % 2 ? 0.032 : 0.074)]);
    F.extrude(stern.map(([x, y]) => [-0.75 + i * 0.15 + x, 0.205 + y]), 0.375, i ? 0.386 : 0.402, i ? PAL.glassDark : PAL.gold);
  }
  return { w: 1.76, d: 1.4, h: 1.44, fleck: [1.6, 1.0] };
}

// Bad Soden-Salmünster. „Das ist nichts für Staubsauger“, sagte einer an der Ladesäule. Er saugt trotzdem.
function saeulensauger(b) {
  const { F, L, lod } = b;
  // die Säule mit Lichtkante
  const [sx, sz] = [-0.52, -0.24];
  F.rbox(sx, 0, sz, 0.5, 0.08, 0.4, 0.05, PAL.concrete);
  F.rbox(sx, 0.07, sz, 0.38, 1.4, 0.28, 0.09, weiss, { prof: [[0, 0], [0, 1.3], [0.03, 1.37], [0.08, 1.4]], ks: [0.92, 1, 1.03, 1.05] });
  F.rbox(sx, 0.3, sz + 0.135, 0.28, 1.0, 0.02, 0.05, tinte);
  L.box(sx, 1.1, sz + 0.142, 0.2, 0.14, 0.01, LEUCHTGRUEN, schein);
  F.extrude([[0.012, 0.055], [-0.034, -0.008], [-0.004, -0.008], [-0.014, -0.055], [0.034, 0.012], [0.004, 0.012]].map(([x, y]) => [sx + x, 1.17 + y]), sz + 0.148, sz + 0.158, PAL.fir);
  for (const s of [-1, 1]) L.box(sx + s * 0.155, 0.34, sz + 0.142, 0.014, 0.9, 0.008, PAL.skyTop, schein);
  // eine ganz normale Steckdose, mitten in der Säule
  F.rod([sx, 0.74, sz + 0.14], [sx, 0.74, sz + 0.16], 0.085, weiss, { seg: lod ? 9 : 22, caps: true });
  F.rod([sx, 0.74, sz + 0.158], [sx, 0.74, sz + 0.225], 0.055, rot, { r1: 0.042, seg: lod ? 8 : 16, caps: true });
  // das Kabel liegt in Schlaufen bis zum Sauger
  rohr(F, [[sx, 0.74, sz + 0.22], [sx + 0.02, 0.62, sz + 0.36], [sx - 0.02, 0.2, sz + 0.4], [sx - 0.12, 0.032, sz + 0.52], [sx + 0.1, 0.018, sz + 0.68], [sx + 0.28, 0.028, sz + 0.5], [sx + 0.38, 0.1, sz + 0.3], [-0.02, 0.2, -0.06]], 0.015, tinte, 6);
  // der Teppich, man ist ja hier wie zu Hause
  F.rbox(0.38, 0, 0.18, 0.92, 0.032, 0.78, 0.03, PAL.rust);
  F.rbox(0.38, 0.026, 0.18, 0.78, 0.012, 0.64, 0.02, PAL.haze);
  F.rbox(0.38, 0.032, 0.18, 0.7, 0.012, 0.56, 0.02, PAL.brick);
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) F.box(0.38 + s * 0.475, 0, -0.14 + i * 0.08, 0.04, 0.012, 0.022, PAL.haze);
  // der Staubsauger: rund, rot, mit freundlichem Gesicht
  b.organisch(() => b.xf([0.22, 0.042, -0.06], [0, 0.55, 0], 1, () => {
    F.ball(0, 0.2, 0, 0.21, rot, { ...rund, sy: 0.88, sz: 1.32 });
    F.torus(0, 0.17, 0, 0.215, 0.022, tinte, { seg: lod ? 10 : 26, tube: 5 });
    F.ball(0, 0.3, -0.03, 0.14, PAL.rust, { ...rund, sy: 0.75, sz: 1.2 });
    for (const s of [-1, 1]) F.bau.xf([s * 0.17, 0.09, -0.16], [0, 0, Math.PI / 2], 1, () => F.lathe(0, -0.03, 0, [[0.08, 0], [0.09, 0.015], [0.09, 0.045], [0.08, 0.06]], tinte, { seg: lod ? 8 : 18, bottom: true }));
    F.ball(0, 0.035, 0.2, 0.036, tinte, rund);
    augen(b, 0.075, 0.27, 0.225, 0.032);
    rohr(F, [[-0.045, 0.2, 0.27], [0, 0.18, 0.279], [0.045, 0.2, 0.27]], 0.009, tinte, 5);
  }), FIGUR);
  // Schlauch mit Rippen, Rohr und Düse
  const schlauch = [[0.24, 0.32, 0.03], [0.3, 0.52, 0.12], [0.44, 0.68, 0.14], [0.6, 0.72, 0.08], [0.7, 0.66, 0.06]];
  rohr(F, schlauch, 0.034, PAL.darkMetal, 8);
  if (!lod) {
    const p = weicheBahn(schlauch, 5);
    for (let i = 1; i < p.length - 1; i++) F.rod(p[i].map((q, k) => q - (p[i + 1][k] - p[i][k]) * 0.12), p[i].map((q, k) => q + (p[i + 1][k] - p[i][k]) * 0.12), 0.04, tinte, { seg: 9, caps: true });
  }
  F.rod([0.69, 0.67, 0.06], [0.62, 0.1, 0.42], 0.022, chrom, { seg: 9, caps: true });
  F.rod([0.7, 0.72, 0.03], [0.69, 0.6, 0.105], 0.03, tinte, { seg: 9, caps: true });
  F.bau.xf([0.62, 0.043, 0.45], [0, -0.2, 0], 1, () => {
    F.rbox(0, 0, 0, 0.32, 0.06, 0.1, 0.03, tinte);
    F.rbox(0, 0.01, 0.052, 0.3, 0.02, 0.01, 0.004, rot);
  });
  // Popcorn liegt noch herum
  const puff = (x, z, k) => {
    korn(F, x, 0.064, z, k, weiss, { ws: 6 });
    if (lod) return;
    korn(F, x + k * 0.8, 0.068, z + k * 0.3, k * 0.75, PAL.haze, { ws: 6 });
    korn(F, x - k * 0.5, 0.063, z + k * 0.7, k * 0.7, weiss, { ws: 6 });
  };
  for (const [x, z, k] of [[0.2, 0.36, 0.03], [0.36, 0.28, 0.034], [0.32, 0.42, 0.028], [0.1, 0.24, 0.03], [0.72, 0.24, 0.03]]) puff(x, z, k);
  return { w: 1.76, d: 1.16, h: 1.48, fleck: [1.55, 1.0] };
}

// Monheim. Eine Viertelstunde lang saß da jemand im Regal. Gut getarnt, bis auf die Schuhe.
function regalversteck({ F, L, lod }) {
  const tief = 0.52;
  for (const x of [-0.79, 0.79]) F.rbox(x, 0, -0.1, 0.06, 1.62, tief, 0.02, PAL.marine);
  F.rbox(0, 0.02, -0.1 - tief / 2 + 0.012, 1.54, 1.58, 0.02, 0.01, PAL.glassDark);
  const boden = [0.06, 0.6, 1.14, 1.58];
  for (const y of boden) F.rbox(0, y, -0.1, 1.54, 0.045, tief - 0.01, 0.012, blau);
  // Kartons, mal sauber, mal schief
  const karton = (x, y, z, w, h, d, dreh, farbe = PAL.wood) => F.bau.xf([x, y, z], [0, dreh, 0], 1, () => {
    F.rbox(0, 0, 0, w, h, d, 0.012, farbe);
    F.rbox(0, h * 0.42, 0, w * 0.2, h * 0.585, d + 0.008, 0.004, PAL.haze);
    if (!lod) F.box(w * 0.28, h * 0.12, d / 2 + 0.001, w * 0.26, h * 0.2, 0.008, weiss);
  });
  karton(-0.52, 0.105, -0.08, 0.42, 0.34, 0.36, 0.06);
  karton(-0.56, 0.446, -0.1, 0.3, 0.13, 0.26, -0.2, PAL.hay);
  karton(0.56, 0.645, -0.08, 0.38, 0.4, 0.36, -0.05);
  karton(-0.58, 0.645, -0.1, 0.32, 0.26, 0.34, 0.1, PAL.hay);
  karton(-0.58, 0.906, -0.12, 0.24, 0.19, 0.24, -0.15);
  karton(-0.36, 1.185, -0.1, 0.62, 0.28, 0.36, 0.03);
  karton(0.42, 1.185, -0.12, 0.36, 0.33, 0.32, 0.08, PAL.hay);
  karton(0.1, 1.625, -0.12, 0.44, 0.2, 0.34, -0.12);
  // das Versteck: im dunklen Fach zwei Augen unter einem Karton als Hut
  F.rbox(0.0, 0.64, -0.2, 0.7, 0.5, 0.26, 0.02, tinte);
  L.ball(-0.06, 0.86, -0.045, 0.062, weiss, { ...rund, sz: 0.5, flat: true, k: 0.9 });
  L.ball(0.11, 0.86, -0.045, 0.062, weiss, { ...rund, sz: 0.5, flat: true, k: 0.9 });
  for (const x of [-0.045, 0.125]) F.ball(x, 0.85, -0.015, 0.03, tinte, { ...rund, sz: 0.5 });
  F.bau.xf([0.02, 0.94, -0.06], [0, 0.05, -0.06], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.15, 0.3, 0.012, PAL.wood);
    F.rbox(0, 0.06, 0, 0.09, 0.093, 0.308, 0.004, PAL.haze);
    for (const s of [-1, 1]) F.bau.xf([s * 0.215, 0.0, 0], [0, 0, s * 0.7], 1, () => F.rbox(0, -0.09, 0, 0.012, 0.1, 0.28, 0.004, PAL.wood));
  });
  // ein Karton davor, Finger halten ihn fest
  karton(0.02, 0.645, 0.0, 0.46, 0.13, 0.22, 0.02, PAL.hay);
  for (const s of [-1, 1]) for (let i = 0; i < (lod ? 1 : 4); i++) rohr(F, [[0.02 + s * 0.17 - s * i * 0.034, 0.79, 0.02], [0.02 + s * 0.17 - s * i * 0.034, 0.795, 0.105], [0.02 + s * 0.17 - s * i * 0.034, 0.75, 0.128]], 0.016, PAL.wall[1], 6);
  // unten ragen zwei Turnschuhe heraus
  for (const [x, w] of [[0.1, 0.1], [0.36, -0.22]]) F.bau.xf([x, 0.105, 0.1], [0, w, 0], 1, () => {
    rohr(F, [[0, 0.11, -0.3], [0, 0.11, -0.1], [0, 0.12, -0.03]], 0.062, PAL.petrol, 7);
    F.rbox(0, 0, 0.05, 0.13, 0.035, 0.3, 0.06, weiss);
    F.ball(0, 0.035, 0.1, 0.066, rot, { ...rund, sy: 0.95, sz: 1.5, lat: [0, 1.571] });
    F.ball(0, 0.07, -0.02, 0.066, rot, { ...rund, sy: 1.05, sz: 1.05 });
    F.ball(0, 0.034, 0.175, 0.055, weiss, { ...rund, sy: 0.75, sz: 0.65, lat: [0, 1.571] });
    if (!lod) for (const z of [0.05, 0.085, 0.12]) F.rod([-0.03, 0.094 - z * 0.12, z], [0.03, 0.094 - z * 0.12, z], 0.007, weiss, stab);
  });
  // die Uhr am Regal: eine Viertelstunde ist rot markiert
  const [ux, uy, uz] = [0.6, 0.35, 0.02];
  F.rod([ux, uy, uz - 0.05], [ux, uy, uz + 0.02], 0.15, weiss, { seg: lod ? 12 : 28, caps: true });
  ring(F, ux, uy, uz + 0.02, 0.15, 0.018, rot, 12);
  F.extrude([[ux, uy], ...Array.from({ length: 7 }, (_, i) => [ux + Math.sin((i / 6) * 1.571) * 0.118, uy + Math.cos((i / 6) * 1.571) * 0.118])], uz + 0.016, uz + 0.028, PAL.roof[2]);
  F.rod([ux, uy, uz + 0.036], [ux + 0.105, uy, uz + 0.036], 0.01, tinte, stab);
  F.rod([ux, uy, uz + 0.036], [ux - 0.03, uy + 0.066, uz + 0.036], 0.012, tinte, stab);
  F.ball(ux, uy, uz + 0.036, 0.018, tinte, klein);
  F.rod([ux, 0.105, uz - 0.02], [ux, 0.22, uz - 0.02], 0.03, rot, { seg: 8, caps: true });
  return { w: 1.66, d: 0.74, h: 1.84, fleck: [1.6, 0.7] };
}

// Montpellier. Das Wasser war tiefer als gedacht. Vom Liegerad schauen Vorderrad und Fahne heraus, und obenauf die trockene Kappe.
function badeliegerad(b) {
  const { F, lod } = b;
  // ein Becken aus Naturstein
  const form = weicheBahn([[-0.8, 0.02], [-0.66, 0.38], [-0.2, 0.52], [0.3, 0.5], [0.7, 0.36], [0.8, 0], [0.62, -0.38], [0.2, -0.5], [-0.3, -0.5], [-0.68, -0.36]], lod ? 2 : 4, true);
  F.bau.xf([0, 0, 0], [-Math.PI / 2, 0, 0], 1, () => {
    F.extrude(form.map(([x, z]) => [x * 0.9, -z * 0.9]), 0, 0.135, PAL.water);
  });
  const steine = lod ? 14 : 26;
  b.organisch(() => {
    // gleich weit auseinander, gemessen am Ufer entlang
    const weg = [0];
    form.forEach((p, i) => weg.push(weg[i] + Math.hypot(p[0] - form[(i + 1) % form.length][0], p[1] - form[(i + 1) % form.length][1])));
    for (let i = 0; i < steine; i++) {
      const [x, z] = form[weg.findIndex((l) => l > (i / steine) * weg.at(-1)) - 1];
      const k = 0.1 + 0.022 * Math.sin(i * 2.7);
      F.ball(x * 0.94, k * 0.98 * Math.sin(1), z * 0.93, k, i % 3 ? PAL.stone : PAL.concrete, { fest: true, ws: lod ? 5 : 7, hs: lod ? 2 : 3, sx: 1.15, sy: 0.98, lat: [-1, 1.571] });
    }
  }, true);
  // Ringe auf dem Wasser
  const welle = (x, z, r) => void (lod || schlaufe(F, Array.from({ length: 20 }, (_, i) => [x + Math.cos((i / 20) * 2 * Math.PI) * r, 0.172, z + Math.sin((i / 20) * 2 * Math.PI) * r * 0.7]), 0.006, PAL.skyHorizon, 3));
  welle(0.18, 0.02, 0.16);
  welle(0.18, 0.02, 0.26);
  welle(-0.32, 0.04, 0.14);
  // das Liegerad: vorn taucht es auf, hinten ist es weg
  const lack = PAL.orange;
  b.xf([0.02, 0.2, 0], [0, 0.22, -0.52], 1, () => {
    // Vorderräder (das Dreirad hat zwei) und die Kurbel ganz vorn
    for (const s of [-1, 1]) {
      const z = s * 0.24;
      ring(F, -0.3, 0.12, z, 0.17, 0.026, tinte, 10);
      if (!lod) ring(F, -0.3, 0.12, z, 0.142, 0.009, chrom, 9);
      for (let i = 0; i < (lod ? 2 : 5); i++) {
        const w = (i / (lod ? 2 : 5)) * Math.PI;
        F.rod([-0.3 - Math.cos(w) * 0.145, 0.12 - Math.sin(w) * 0.145, z], [-0.3 + Math.cos(w) * 0.145, 0.12 + Math.sin(w) * 0.145, z], 0.0045, chrom, { seg: 3, caps: true });
      }
      F.rod([-0.3, 0.12, z - s * 0.05], [-0.3, 0.12, z + s * 0.02], 0.028, chrom, { seg: 8, caps: true });
      // Griffe neben dem Sitz
      rohr(F, [[-0.24, 0.12, s * 0.14], [-0.12, 0.16, s * 0.2], [-0.1, 0.36, s * 0.21]], 0.015, chrom, 6, 4);
      F.rod([-0.105, 0.3, s * 0.21], [-0.095, 0.42, s * 0.21], 0.024, tinte, { seg: 8, caps: true });
    }
    F.rod([-0.3, 0.12, -0.22], [-0.3, 0.12, 0.22], 0.022, lack, { seg: 8, caps: true });
    rohr(F, [[-0.66, 0.22, 0], [-0.45, 0.16, 0], [-0.2, 0.08, 0], [0.1, 0.03, 0], [0.4, 0.08, 0]], 0.03, lack, 8, 3);
    F.rod([-0.66, 0.22, -0.02], [-0.66, 0.22, 0.05], 0.07, chrom, { seg: lod ? 9 : 18, caps: true });
    for (const s of [-1, 1]) {
      F.rod([-0.66, 0.22, s * 0.055], [-0.66 - s * 0.06, 0.22 + s * 0.09, s * 0.07], 0.013, chrom, stab);
      F.rbox(-0.66 - s * 0.06, 0.21 + s * 0.09, s * 0.115, 0.08, 0.025, 0.08, 0.01, tinte);
    }
    // der Liegesitz aus Netzstoff
    rohr(F, [[-0.16, 0.13, 0], [0.02, 0.1, 0], [0.14, 0.18, 0], [0.26, 0.4, 0], [0.34, 0.56, 0]], 0.02, tinte, 6);
    const sitz = weicheBahn([[-0.18, 0.17], [-0.02, 0.13], [0.1, 0.2], [0.2, 0.38], [0.29, 0.57]], lod ? 1 : 3);
    for (let i = 0; i < sitz.length - 1; i++) {
      const [[x0, y0], [x1, y1]] = [sitz[i], sitz[i + 1]];
      vier(F, [x0, y0, -0.13], [x1, y1, -0.13], [x1, y1, 0.13], [x0, y0, 0.13], i % 2 ? blau : PAL.marine);
    }
    for (const s of [-1, 1]) rohr(F, sitz.filter((_, i) => i % 2 === 0 || i === sitz.length - 1).map(([x, y]) => [x, y, s * 0.13]), 0.015, chrom, 5, 1);
  });
  // die Fahne am langen Stab, daran die Kappe
  rohr(F, [[0.36, 0.1, -0.1], [0.38, 0.7, -0.11], [0.34, 1.3, -0.12], [0.31, 1.44, -0.12]], 0.012, weiss, 6);
  const wimpel = (t) => [[0.35 + t * 0.3, 1.21 - t * 0.02 + 0.02 * Math.sin(t * 6), -0.115 + 0.03 * Math.sin(t * 5)], [0.37 + t * 0.28, 1.02 + t * 0.09 + 0.02 * Math.sin(t * 6), -0.115 + 0.03 * Math.sin(t * 5)]];
  for (let i = 0; i < 4; i++) {
    const [a, c] = [wimpel(i / 4), wimpel((i + 1) / 4)];
    vier(F, a[0], a[1], c[1], c[0], i % 2 ? PAL.signYellow : PAL.orange);
  }
  b.xf([0.31, 1.44, -0.11], [0.12, -0.3, 0.12], 1, () => {
    F.ball(0, 0, 0, 0.13, rot, { ...rund, sy: 0.95, lat: [-0.05, 1.571] });
    F.torus(0, 0.0, 0, 0.128, 0.012, PAL.rust, { seg: lod ? 9 : 20, tube: 5 });
    F.ball(0, 0.126, 0, 0.018, weiss, klein);
    F.extrude(weicheBahn([[-0.115, 0], [-0.1, 0.12], [0, 0.17], [0.1, 0.12], [0.115, 0]], lod ? 1 : 3).map(([x, y]) => [x, y]), -0.006, 0.006, rot, {});
  });
  // Luftblasen und eine Ente, die sich das anschaut
  for (const [x, z, r] of [[0.32, 0.1, 0.036], [0.4, 0.04, 0.026], [0.27, 0.19, 0.024], [0.44, 0.15, 0.03]]) F.ball(x, 0.178, z, r, PAL.skyHorizon, { ...rund, lat: [0, 1.571] });
  b.organisch(() => b.xf([-0.34, 0.165, 0.24], [0, 0.75, 0], 1, () => {
    F.ball(0, 0.055, 0, 0.085, PAL.signYellow, { ...rund, sz: 1.35, sy: 0.85 });
    F.ball(0, 0.165, 0.065, 0.066, PAL.signYellow, rund);
    F.ball(0, 0.15, 0.135, 0.032, PAL.orange, { ...rund, sy: 0.5, sz: 1.2 });
    F.ball(0, 0.1, -0.12, 0.034, PAL.signYellow, { ...rund, sy: 0.9 });
    for (const s of [-1, 1]) F.ball(s * 0.07, 0.07, -0.01, 0.05, PAL.gold, { ws: lod ? 5 : 8, hs: lod ? 3 : 5, fest: true, sx: 0.45, sy: 0.75, sz: 1.3 });
    augen(b, 0.036, 0.185, 0.118, 0.013);
  }), FIGUR);
  return { w: 1.76, d: 1.22, h: 1.62, fleck: [1.65, 1.1] };
}

// Veitsbronn. Der Dinosaurier kommt erst im Schnitt dazu. Drei Stunden war er grün, jetzt soll er rot werden.
function dinofarbe(b) {
  const { F, lod } = b;
  const g = gruen;
  b.organisch(() => {
    b.xf([0.08, 0, -0.14], [0, -0.5, 0], 1, () => {
      // der Schwanz und die eine Hälfte sind schon rot
      rohr(F, [[0, 0.36, -0.12], [0, 0.24, -0.38], [0.04, 0.12, -0.56], [0.14, 0.09, -0.66]], (t) => 0.17 - 0.135 * t, rot, 9, 4);
      for (const s of [-1, 1]) F.bau.xf([0, 0.46, 0], [0, 0, (-s * Math.PI) / 2], 1, () => F.ball(0, 0, 0, 0.3, s > 0 ? g : rot, { ws: lod ? 8 : 22, hs: lod ? 3 : 6, fest: true, sx: 1.16, lat: [0, 1.571] }));
      // der Rand der frischen Farbe
      if (!lod) schlaufe(F, Array.from({ length: 22 }, (_, i) => [0.012 + 0.022 * Math.sin(i * 2.3), 0.46 + Math.cos((i / 22) * 2 * Math.PI) * 0.345, Math.sin((i / 22) * 2 * Math.PI) * 0.297]), 0.012, rot, 4);
      F.ball(0, 0.42, 0.105, 0.23, PAL.haze, { ws: lod ? 8 : 18, hs: lod ? 5 : 9, fest: true, sy: 1.2, sz: 0.93 });
      // Beine
      for (const s of [-1, 1]) {
        F.ball(s * 0.2, 0.2, 0.02, 0.15, s > 0 ? g : rot, { ws: lod ? 6 : 14, hs: lod ? 4 : 8, fest: true, sy: 1.25 });
        F.ball(s * 0.21, 0.055, 0.1, 0.106, s > 0 ? g : rot, { ws: lod ? 6 : 12, hs: lod ? 3 : 7, fest: true, sy: 0.52, sz: 1.35 });
        if (!lod) for (const k of [-1, 0, 1]) F.ball(s * 0.21 + k * 0.05, 0.035, 0.235, 0.022, weiss, { ws: 6, hs: 4, fest: true });
        // die berühmten kurzen Arme
        rohr(F, [[s * 0.24, 0.6, 0.12], [s * 0.27, 0.54, 0.24], [s * 0.2, 0.55, 0.31]], 0.04, s > 0 ? g : rot, 7, 3);
        F.ball(s * 0.19, 0.555, 0.325, 0.042, s > 0 ? g : rot, rund);
      }
      // Hals und großer Kopf
      F.ball(0, 0.8, 0.05, 0.17, g, { ws: lod ? 8 : 16, hs: lod ? 4 : 6, fest: true, sy: 1.2 });
      F.ball(0, 1.05, 0.1, 0.25, g, { ws: lod ? 8 : 20, hs: lod ? 5 : 9, fest: true, sy: 0.92 });
      F.ball(0, 1.0, 0.31, 0.18, g, { ws: lod ? 8 : 16, hs: lod ? 4 : 8, fest: true, sy: 0.72, sz: 1.05, sx: 1.08 });
      F.ball(0, 0.945, 0.3, 0.155, PAL.haze, { ws: lod ? 8 : 16, hs: lod ? 4 : 7, fest: true, sy: 0.55, sz: 1.08, sx: 1.06 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.055, 1.085, 0.46, 0.016, tinte, klein);
        F.ball(s * 0.125, 1.2, 0.2, 0.078, g, { ws: lod ? 6 : 12, hs: lod ? 3 : 5, fest: true });
        F.ball(s * 0.15, 1.02, 0.33, 0.04, PAL.blossom[0], { ws: lod ? 5 : 8, hs: 3, fest: true, sz: 0.8 });
        // Zähnchen
        if (!lod) for (const [x, z] of [[0.07, 0.468], [0.125, 0.42]]) F.bau.xf([s * x, 0.958, z], [Math.PI, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.017, 0], [0, 0.04]], weiss, { seg: 5 }));
      }
      // ein Klecks an der Backe
      F.ball(-0.165, 1.09, 0.08, 0.125, rot, { ws: lod ? 6 : 14, hs: lod ? 4 : 8, fest: true, sx: 0.8 });
      augen(b, 0.13, 1.205, 0.262, 0.036);
      rohr(F, [[-0.14, 0.985, 0.39], [-0.07, 0.955, 0.475], [0, 0.95, 0.495], [0.07, 0.955, 0.475], [0.14, 0.985, 0.39]], 0.008, PAL.fir, 5);
      // Rückenzacken, vom Kopf bis zum Schwanz
      for (const [y, z, k, w, c] of [[1.28, 0.02, 0.1, -0.2, senf], [1.16, -0.13, 0.11, -0.75, senf], [0.95, -0.14, 0.11, -1.3, senf], [0.74, -0.23, 0.12, -1.1, PAL.orange], [0.55, -0.31, 0.12, -1.2, PAL.orange], [0.4, -0.38, 0.1, -0.9, PAL.orange], [0.27, -0.5, 0.08, -0.7, PAL.orange]]) {
        b.xf([0, y - 0.03, z], [w, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.055, 0], [0.03, k * 0.6], [0, k]], c, { seg: lod ? 4 : 8, sx: 0.5 }));
      }
      // die Farbe läuft über den Bauch
      for (const [x, y, h] of [[0.2, 0.68, 0.14], [0.27, 0.56, 0.2]]) {
        const zz = 0.12;
        F.rod([x, y, zz - 0.02], [x * 1.03, y - h, zz + 0.01], 0.022, rot, { seg: 8, caps: true });
        F.ball(x * 1.03, y - h, zz + 0.012, 0.03, rot, klein);
      }
    });
  }, FIGUR);
  // Farbeimer und Rolle
  const [ex, ez] = [0.6, 0.32];
  F.lathe(ex, 0, ez, [[0.13, 0], [0.145, 0.01], [0.15, 0.26], [0.158, 0.26], [0.158, 0.285], [0.146, 0.285], [0.138, 0.18]], chrom, { seg: lod ? 9 : 22, top: false, bottom: true });
  F.lathe(ex, 0.235, ez, [[0.147, 0], [0.05, 0.004]], rot, { seg: lod ? 9 : 22 });
  for (const w of lod ? [0.2] : [0.2, 0.75, -0.45]) rohr(F, [[ex + Math.sin(w) * 0.15, 0.285, ez + Math.cos(w) * 0.15], [ex + Math.sin(w) * 0.166, 0.24, ez + Math.cos(w) * 0.166], [ex + Math.sin(w) * 0.163, 0.17 - w * 0.06, ez + Math.cos(w) * 0.163]], 0.018, rot, 5, 2);
  rohr(F, [[ex - 0.155, 0.26, ez], [ex - 0.17, 0.4, ez - 0.03], [ex, 0.47, ez - 0.05], [ex + 0.17, 0.4, ez - 0.03], [ex + 0.155, 0.26, ez]], 0.008, chrom, 5, 3);
  F.lathe(0.36, 0, 0.5, [[0.13, 0], [0.12, 0.006]], rot, { seg: lod ? 8 : 18, sz: 0.6 });
  // die Rolle lehnt am Eimer, der Griff ragt nach oben
  F.rod([0.3, 0.05, 0.5], [0.46, 0.05, 0.5], 0.05, PAL.rust, { seg: lod ? 7 : 14, caps: true });
  rohr(F, [[0.46, 0.05, 0.5], [0.5, 0.05, 0.5], [0.5, 0.1, 0.49], [0.4, 0.13, 0.49], [0.42, 0.24, 0.465]], 0.009, chrom, 5);
  F.rod([0.42, 0.23, 0.467], [0.445, 0.4, 0.42], 0.022, hellholz, { seg: 8, caps: true });
  // die Filmklappe
  const [kx, kz] = [-0.56, 0.3];
  F.bau.xf([kx, 0.02, kz], [-0.2, 0.3, 0], 1, () => {
    F.rbox(0, 0, 0, 0.5, 0.34, 0.035, 0.012, tinte);
    for (const y of [0.1, 0.2]) F.box(0, y, 0.017, 0.44, 0.008, 0.004, weiss);
    F.box(0.05, 0.02, 0.017, 0.008, 0.08, 0.004, weiss);
    const latte = (yy) => {
      F.rbox(0, yy, 0, 0.5, 0.075, 0.04, 0.008, weiss);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
        const x = -0.2 + i * 0.125;
        F.quad([x - s * 0.03, yy + 0.004, s * 0.0215], [x + s * 0.03, yy + 0.004, s * 0.0215], [x + 0.03 + s * 0.03, yy + 0.071, s * 0.0215], [x + 0.03 - s * 0.03, yy + 0.071, s * 0.0215], tinte);
      }
    };
    latte(0.345);
    F.bau.xf([-0.235, 0.43, 0], [0, 0, 0.42], 1, () => F.bau.xf([0.235, 0, 0], [0, 0, 0], 1, () => latte(0)));
    F.rod([-0.235, 0.42, -0.024], [-0.235, 0.42, 0.028], 0.018, PAL.brass, { seg: 8, caps: true });
  });
  F.rod([kx - 0.02, 0.24, kz - 0.06], [kx - 0.06, 0.012, kz - 0.24], 0.012, chrom, stab);
  return { w: 1.68, d: 1.4, h: 1.36, fleck: [1.5, 1.0] };
}

// Salzburg. Auf der Autorennbahn fuhr Adam gemütlich. Die Schnecke setzt schon zum Überholen an.
function schneckenrennen(b) {
  const { F, lod } = b;
  // Gestell: vorn niedrig, hinten hoch, damit man die ganze Bahn sieht
  F.rbox(0, 0, -0.44, 1.36, 0.56, 0.07, 0.03, PAL.marine);
  F.rbox(0, 0, 0.42, 1.36, 0.17, 0.07, 0.03, PAL.marine);
  for (const s of [-1, 1]) F.bau.xf([s * 0.62, 0, 0], [0, -Math.PI / 2, 0], 1, () => F.extrude([[-0.44, 0], [0.42, 0], [0.42, 0.17], [-0.44, 0.54]], -0.03, 0.03, PAL.marine));
  b.xf([0, 0.4, -0.02], [0.44, 0, 0], 1, () => {
    F.rbox(0, -0.03, 0, 1.6, 0.06, 1.06, 0.12, PAL.grass[1]);
    const n = lod ? 14 : 40;
    // Oval: zwei Geraden, zwei Halbkreise
    const oval = (r, y) => Array.from({ length: n }, (_, i) => {
      const w = (i / n) * 2 * Math.PI;
      const [c, s] = [Math.cos(w), Math.sin(w)];
      return [Math.sign(c) * 0.3 * Math.min(1, Math.abs(c) * 3) + c * r, y, s * r];
    });
    const [innen, aussen] = [oval(0.2, 0.045), oval(0.44, 0.045)];
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      F.quad(innen[i], innen[k], aussen[k], aussen[i], PAL.asphalt, { beide: true });
      F.quad([aussen[i][0], 0.025, aussen[i][2]], [aussen[i][0], 0.045, aussen[i][2]], [aussen[k][0], 0.045, aussen[k][2]], [aussen[k][0], 0.025, aussen[k][2]], PAL.darkMetal, { beide: true });
    }
    // zwei Schlitze mit blanken Leitern
    for (const r of lod ? [] : [0.265, 0.375]) schlaufe(F, oval(r, 0.047), 0.007, chrom, 4);
    // Leitplanken rot-weiß in den Kurven
    if (!lod) for (let i = 0; i < n; i++) {
      const [p, q] = [oval(0.455, 0.07)[i], oval(0.455, 0.07)[(i + 1) % n]];
      if (Math.abs(p[0]) > 0.36 && Math.abs(q[0]) > 0.36) F.rod(p, q, 0.02, i % 2 ? rot : weiss, { seg: 4 });
    }
    // Start und Ziel: Karostreifen
    for (let i = 0; i < 6; i++) for (const j of [0, 1]) F.box(-0.02 + j * 0.035, 0.044, -0.42 + i * 0.038 + 0.02, 0.035, 0.006, 0.038, (i + j) % 2 ? tinte : weiss);
    // die Rennwagen
    const wagen = (x, z, w, farbe, streifen) => b.xf([x, 0.05, z], [0, w, 0], 1, () => {
      F.rbox(0, 0.015, 0, 0.21, 0.045, 0.1, 0.035, farbe, { ks: [0.88, 0.97, 1.02, 1.05] });
      F.ball(-0.01, 0.06, 0, 0.05, PAL.glassDark, { ...rund, sx: 1.2, sy: 0.75, sz: 0.85, lat: [0, 1.571] });
      if (!lod) F.box(0.0, 0.0585, 0, 0.19, 0.005, 0.026, streifen);
      F.rbox(-0.095, 0.07, 0, 0.03, 0.01, 0.11, 0.004, tinte);
      if (!lod) for (const s of [-1, 1]) F.rod([-0.092, 0.05, s * 0.035], [-0.095, 0.075, s * 0.035], 0.005, tinte, stab);
      for (const dx of [-0.062, 0.062]) for (const s of [-1, 1]) F.rod([dx, 0.022, s * 0.038], [dx, 0.022, s * 0.062], 0.024, tinte, { seg: lod ? 6 : 11, caps: true });
    });
    wagen(-0.28, -0.265, 0, rot, weiss);
    wagen(-0.62, 0.12, -1.2, senf, tinte);
    wagen(0.24, -0.375, 0, blau, weiss);
    // Adams Wagen: weiß, mit Sonnenschirm und Picknickkorb
    wagen(0.3, 0.3, Math.PI, weiss, rot);
    b.xf([0.34, 0.1, 0.3], [-0.2, 0, 0.12], 1, () => {
      F.rod([0, 0, 0], [0, 0.26, 0], 0.007, hellholz, stab);
      const m = lod ? 6 : 12;
      for (let i = 0; i < m; i++) F.lathe(0, 0.2, 0, [[0.16, 0], [0.09, 0.055], [0, 0.075]], i % 2 ? rot : weiss, { seg: 1, a0: (i / m) * 2 * Math.PI, a1: ((i + 1) / m) * 2 * Math.PI, facet: true });
      F.ball(0, 0.278, 0, 0.013, rot, klein);
    });
    // die Schnecke auf der Außenspur, Nase vorn
    b.organisch(() => b.xf([-0.12, 0.05, 0.4], [0, -0.12, 0], 1, () => {
      const k = PAL.wall[1];
      F.ball(0.0, 0.035, 0, 0.06, k, { ...rund, sx: 2.6, sy: 0.6, sz: 0.95 });
      rohr(F, [[-0.1, 0.045, 0], [-0.17, 0.075, 0], [-0.185, 0.15, 0]], 0.044, k, 8);
      F.ball(-0.19, 0.185, 0, 0.064, k, rund);
      for (const s of [-1, 1]) {
        rohr(F, [[-0.2, 0.22, s * 0.026], [-0.215, 0.28, s * 0.04]], 0.011, k, 5);
        F.ball(-0.218, 0.295, s * 0.042, 0.026, weiss, rund);
        F.ball(-0.226, 0.298, s * 0.046 + 0.013, 0.014, tinte, klein);
      }
      rohr(F, [[-0.225, 0.168, 0.048], [-0.245, 0.158, 0.026], [-0.25, 0.165, 0]], 0.006, PAL.rust, 5);
      F.ball(-0.205, 0.175, 0.056, 0.014, PAL.blossom[0], { ...klein, sz: 0.5 });
      // das Haus, eine dicke Spirale
      F.ball(0.035, 0.145, 0, 0.118, PAL.orange, { ...rund, sz: 0.68 });
      const spirale = Array.from({ length: lod ? 6 : 15 }, (_, i) => {
        const t = i / (lod ? 5 : 14);
        const [w, r] = [t * 11, 0.1 * (1 - t * 0.9)];
        return [0.035 + Math.cos(w) * r, 0.145 + Math.sin(w) * r, 0.03 + 0.055 * Math.sqrt(Math.max(0, 1 - (r / 0.118) ** 2))];
      });
      rohr(F, spirale, 0.013, PAL.rust, 6);
    }), FIGUR);
    // Fahrtwind hinter den Schnellen
    if (!lod) for (const [x, z] of [[-0.44, -0.24], [-0.46, -0.29], [0.08, -0.35], [0.06, -0.4]]) F.rod([x - 0.05, 0.075, z], [x + 0.03, 0.075, z], 0.005, weiss, { seg: 4, caps: true });
    // Zielbogen über der hinteren Geraden
    for (const z of [-0.5, -0.17]) F.rod([0.0, 0.03, z], [0.0, 0.32, z], 0.013, chrom, stab);
    F.rbox(0.0, 0.29, -0.335, 0.03, 0.1, 0.38, 0.01, weiss);
    for (let i = 0; i < 8; i++) for (const j of [0, 1]) if ((i + j) % 2) for (const s of [-1, 1]) F.box(s * 0.014, 0.3 + j * 0.042, -0.503 + i * 0.048, 0.006, 0.042, 0.048, tinte);
  });
  // der Handregler liegt davor
  F.bau.xf([-0.36, 0.0, 0.53], [0, 0.4, 0], 1, () => {
    F.rbox(0, 0, 0, 0.12, 0.09, 0.1, 0.03, tinte);
    F.rod([0, 0.08, 0], [0, 0.13, 0], 0.024, rot, { seg: 9, caps: true });
  });
  rohr(F, [[-0.3, 0.04, 0.52], [-0.12, 0.018, 0.54], [0.02, 0.018, 0.5], [0.06, 0.08, 0.46]], 0.01, tinte, 5);
  return { w: 1.62, d: 1.2, h: 0.98, fleck: [1.5, 1.0] };
}

const stuecke = {
  markenflut, pinguinumriss, tictactoe, maissofa, gelbetuete, gleittaxi, taschenpreis, malstein, vollgasrad, klocode, royalmuetze, megafonregler,
  umwegstein, sternbriefkasten, saeulensauger, regalversteck, badeliegerad, dinofarbe, schneckenrennen,
};
export const ortsstueckeKleinorte = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(bau)]));
