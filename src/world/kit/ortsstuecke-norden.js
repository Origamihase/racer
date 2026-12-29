// Kleine Stücke am Platz, Nordeuropa und die Ostseeküste. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-norden.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { rohr, ring, vier } from './feinbau.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = PAL.wood;
const stein = PAL.granite;
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
// Lichtpunkte, Sommersprossen, Nieten: so klein, dass die feine Teilung niemand sieht
const punkt = { ws: 5, hs: 3, fest: true };
const winzig = { ws: 6, hs: 4 };
const stab = { seg: 5, caps: true };
// leuchtet von selbst, bei Tag etwas gedämpft
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/**
 * Glatte Haut über Ringe mit gleich vielen Punkten, an beiden Enden zu. farbe: ein Ton oder je Spalte einer (die Bissstelle im Brötchen
 * ist innen hell). Wie herum die Ringe laufen, ist gleich.
 */
function haut(F, ringe, farbe) {
  const m = ringe[0].length;
  const P = ringe.flat(2);
  const N = new Array(P.length).fill(0);
  const drei = [];
  const kante = (a, b, i) => P[b * 3 + i] - P[a * 3 + i];
  let raum = 0;
  const mitte = [0, 1, 2].map((i) => ringe.flat().reduce((s, p) => s + p[i], 0) / (P.length / 3));
  for (let j = 0; j + 1 < ringe.length; j++) for (let k = 0; k < m; k++) {
    const [a, b] = [j * m + k, j * m + ((k + 1) % m)];
    for (const [p, q, r] of [[a, b, b + m], [a, b + m, a + m]]) {
      const [u, v] = [[0, 1, 2].map((i) => kante(p, q, i)), [0, 1, 2].map((i) => kante(p, r, i))];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...n) < 1e-10) continue;
      raum += n.reduce((s, q2, i) => s + q2 * (P[p * 3 + i] - mitte[i]), 0);
      drei.push([p, q, r, k]);
      for (const e of [p, q, r]) for (let i = 0; i < 3; i++) N[e * 3 + i] += n[i];
    }
  }
  const s = raum < 0 ? -1 : 1;
  for (let i = 0; i < N.length; i += 3) {
    const l = (Math.hypot(N[i], N[i + 1], N[i + 2]) || 1) * s;
    for (let k = 0; k < 3; k++) N[i + k] /= l;
  }
  const farben = Array.isArray(farbe) ? farbe : [farbe];
  for (const f of new Set(farben)) {
    F.mesh(P, N, drei.filter(([, , , k]) => farben[k % farben.length] === f).flatMap(([p, q, r]) => (s > 0 ? [p, q, r] : [p, r, q])), f);
  }
  // Deckel: Fächer um die Mitte des ersten und des letzten Rings
  for (const [R, d] of [[ringe[0], -s], [ringe[ringe.length - 1], s]]) {
    const c = [0, 1, 2].map((i) => R.reduce((q, p) => q + p[i], 0) / m);
    if (R.every((p) => Math.hypot(...p.map((q, i) => q - c[i])) < 1e-4)) continue;
    F.mesh([...c, ...R.flat()], null, R.flatMap((_, k) => (d > 0 ? [0, 1 + k, 1 + ((k + 1) % m)] : [0, 1 + ((k + 1) % m), 1 + k])), farben[farben.length - 1]);
  }
}

/** Körper entlang x: Stationen [x, y, z, halbe Höhe, halbe Breite]. e: 2 ist rund, 4 fast kastig. */
function leib(F, stationen, farbe, seg = 12, e = 2) {
  const zug = (q) => Math.sign(q) * Math.abs(q) ** (2 / e);
  haut(F, stationen.map(([x, y, z, ry, rz]) => reihe(seg, (k) => {
    const w = ((k + 0.5) / seg) * TAU;
    return [x, y + ry * zug(Math.sin(w)), z + rz * zug(Math.cos(w))];
  })), farbe);
}

/** Knopfaugen mit Lichtpunkt, Blick nach +z. */
function augen(F, lod, x, y, z, r) {
  for (const s of [-1, 1]) {
    F.ball(s * x, y, z, r, tinte, { ...klein, sy: 1.15, sz: 0.6 });
    if (!lod) F.ball(s * x - r * 0.3, y + r * 0.45, z + r * 0.5, r * 0.32, weiss, punkt);
  }
}

/** Halbe Kugel, Wölbung nach +z: Backen, Nasen, Flecken. tief: wie weit sie vorsteht, im Verhältnis zum Halbmesser. */
function kuppe(b, x, y, z, r, farbe, { hoch = 1, tief = 1 } = {}) {
  const n = b.lod ? 2 : 3;
  // halb so groß gebaut und doppelt gezeigt: die Teilung richtet sich nach dem Halbmesser
  b.xf([x, y, z], [Math.PI / 2, 0, 0], 2, () => b.F.lathe(0, 0, 0, reihe(n + 1, (i) => [(r / 2) * Math.cos((i / n) * 1.5708), (r / 2) * tief * Math.sin((i / n) * 1.5708)]), farbe, { seg: b.lod ? 6 : r < 0.06 ? 8 : 12, crease: -1, sz: hoch }));
}

/** Ein kleiner Wagen, 1 lang, Schnauze nach +x, Räder auf 0. */
function wagen({ F, L, lod }, farbe, blinkt) {
  const seg = lod ? 8 : 16;
  leib(F, [[-0.5, 0.2, 0, 0.05, 0.15], [-0.48, 0.2, 0, 0.09, 0.19], [-0.36, 0.2, 0, 0.12, 0.22], [0.1, 0.19, 0, 0.115, 0.22], [0.38, 0.175, 0, 0.09, 0.21], [0.48, 0.165, 0, 0.065, 0.18], [0.5, 0.16, 0, 0.04, 0.14]], farbe, seg, 3.4);
  leib(F, [[-0.4, 0.27, 0, 0.03, 0.15], [-0.26, 0.32, 0, 0.1, 0.18], [-0.05, 0.33, 0, 0.115, 0.185], [0.1, 0.31, 0, 0.09, 0.18], [0.26, 0.255, 0, 0.02, 0.17]], PAL.glassDark, seg, 3);
  leib(F, [[-0.32, 0.388, 0, 0.012, 0.12], [-0.22, 0.421, 0, 0.016, 0.145], [-0.05, 0.444, 0, 0.016, 0.15], [0.05, 0.43, 0, 0.012, 0.14]], farbe, seg, 3);
  for (const s of [-1, 1]) {
    for (const x of [-0.3, 0.3]) {
      F.rod([x, 0.09, s * 0.14], [x, 0.09, s * 0.225], 0.09, tinte, { seg: lod ? 7 : 12, caps: true });
      F.rod([x, 0.09, s * 0.2], [x, 0.09, s * 0.232], 0.05, chrom, { seg: 7, caps: true });
    }
    L.ball(0.475, 0.19, s * 0.13, 0.03, blinkt ? PAL.orange : PAL.brass, { ...klein, flat: true });
    L.ball(-0.485, 0.22, s * 0.13, 0.028, blinkt ? PAL.orange : rot, { ...klein, flat: true });
    F.ball(0.13, 0.31, s * 0.22, 0.028, farbe, klein);
  }
}

// Rostock. Vier Burger waren gewettet, fast vier wurden es: Der letzte Strich an der Tafel bleibt halb.
function fastvierburger({ F, lod }) {
  const seg = lod ? 14 : 36;
  F.rbox(0, 0.42, 0, 1.62, 0.07, 0.9, 0.06, hellholz);
  for (const x of [-0.68, 0.68]) for (const z of [-0.34, 0.34]) F.rod([x, 0.005, z], [x * 0.93, 0.44, z * 0.93], 0.042, holz, { seg: 6, caps: true });
  // drei leere Schachteln ineinander, die oberste steht offen
  const [sx, sz] = [-0.45, 0.1];
  for (let i = 0; i < 3; i++) F.rbox(sx + (i - 1) * 0.012, 0.49 + i * 0.115, sz, 0.5, 0.11, 0.5, 0.06, i % 2 ? weiss : rot, { prof: [[0.06, 0], [0.012, 0.09], [0, 0.092], [0, 0.11]] });
  F.rbox(sx, 0.823, sz, 0.44, 0.006, 0.44, 0.05, PAL.wall[6]);
  for (const [x, z, r] of [[-0.09, 0.08, 0.02], [0.05, 0.12, 0.015], [0.1, -0.03, 0.022], [-0.03, -0.02, 0.014], [0.0, 0.17, 0.012]]) F.ball(sx + x, 0.832, sz + z, r, PAL.kuerbis[1], klein);
  vier(F, [sx - 0.24, 0.82, sz - 0.246], [sx + 0.24, 0.82, sz - 0.246], [sx + 0.21, 1.1, sz - 0.36], [sx - 0.21, 1.1, sz - 0.36], rot);
  F.rod([sx - 0.21, 1.1, sz - 0.36], [sx + 0.21, 1.1, sz - 0.36], 0.018, senf, stab);
  // der vierte ist angebissen: drei Bissbögen, innen ist das Brötchen hell
  const [bx, bz] = [0.4, 0.06];
  const biss = [[0.27, 0.13, 0.13], [0.13, 0.27, 0.13], [0.35, -0.03, 0.11]];
  const weit = (w) => Math.min(...biss.map(([x, z, r]) => {
    const [q, c] = [x * Math.cos(w) + z * Math.sin(w), x * x + z * z - r * r];
    const d = q * q - c;
    return d > 0 && q > 0 ? q - Math.sqrt(d) : 9;
  }));
  const lage = (prof, farbe, innen = farbe) => {
    const w = reihe(seg, (k) => (k / seg) * TAU);
    const gross = Math.max(...prof.map(([r]) => r));
    const p = (r, y, a) => {
      const q = Math.min(r, weit(a));
      return [bx + q * Math.cos(a), 0.51 + y, bz + q * Math.sin(a)];
    };
    const offen = w.map((a, k) => Math.max(weit(a), weit(w[(k + 1) % seg])) < gross);
    haut(F, prof.map(([r, y]) => w.map((a) => p(r, y, a))), farbe);
    // die Schnittfläche steht für sich, sonst verschmiert das Licht über die Kante
    const [y0, y1] = [prof[0][1], prof[prof.length - 1][1]];
    w.forEach((a, k) => {
      if (!offen[k]) return;
      const hoch = (c) => {
        const i = prof.findLastIndex(([r]) => r >= weit(c));
        const [[r0, h0], [r1, h1]] = [prof[i], prof[i + 1] ?? [0, y1]];
        return Math.min(y1, h0 + ((h1 - h0) * (r0 - weit(c))) / (r0 - r1 || 1));
      };
      const c = w[(k + 1) % seg];
      const v = (q, y) => p(9, y, q).map((d, i) => d + (i === 1 ? 0 : 0.004 * [Math.cos(q), 0, Math.sin(q)][i]));
      vier(F, v(a, y0), v(c, y0), v(c, hoch(c)), v(a, hoch(a)), innen);
    });
  };
  F.cyl(bx, 0.485, bz, 0.36, 0.4, 0.026, weiss, { seg: lod ? 12 : 24 });
  lage([[0.27, 0], [0.32, 0.03], [0.32, 0.075]], PAL.kuerbis[1], PAL.blossom[2]);
  lage([[0.33, 0.076], [0.345, 0.1], [0.345, 0.14], [0.33, 0.16]], PAL.timber);
  lage([[0.335, 0.161], [0.345, 0.178]], PAL.signYellow);
  lage([[0.3, 0.179], [0.31, 0.2], [0.3, 0.214]], rot);
  lage([[0.36, 0.215], [0.375, 0.23], [0.34, 0.248]], gruen);
  lage([[0.32, 0.249], [0.33, 0.29], [0.3, 0.36], [0.23, 0.42], [0.13, 0.455], [0.001, 0.465]], PAL.kuerbis[1], PAL.blossom[2]);
  if (!lod) for (const [w, r] of [[2.7, 0.2], [3.4, 0.1], [3.9, 0.22], [4.6, 0.12], [5.1, 0.23], [5.8, 0.15], [0.1, 0.22], [2.2, 0.08], [4.2, 0.27], [3.1, 0.27]]) {
    F.ball(bx + r * Math.cos(w), 0.51 + 0.468 - 1.02 * r * r - (r > 0.25 ? 0.02 : 0), bz + r * Math.sin(w), 0.015, PAL.chalk, { ...klein, sx: 1.5 });
  }
  // Strichliste
  for (const x of [-0.24, 0.24]) F.rod([x, 0.44, -0.37], [x, 1.5, -0.37], 0.02, holz, stab);
  F.rbox(0, 1.02, -0.35, 0.66, 0.46, 0.05, 0.02, hellholz);
  F.box(0, 1.06, -0.324, 0.58, 0.38, 0.012, PAL.petrol);
  for (let i = 0; i < 3; i++) F.rod([-0.17 + i * 0.11, 1.12, -0.312], [-0.155 + i * 0.11, 1.38, -0.312], 0.014, weiss, stab);
  F.rod([0.166, 1.27, -0.312], [0.172, 1.38, -0.312], 0.014, weiss, stab);
  return { w: 1.66, d: 0.94, h: 1.52, fleck: [1.6, 0.9] };
}

// Kopenhagen. Das Schild stößt immer wieder mit dem Kopf an den Laternenmast.
function kopfschild(b) {
  const { F, lod } = b;
  const n = lod ? 12 : 28;
  F.rbox(0, 0, -0.02, 1.3, 0.1, 0.62, 0.06, PAL.concrete);
  F.lathe(0.47, 0.1, -0.02, [[0.14, 0], [0.12, 0.05], [0.075, 0.12], [0.06, 0.3], [0.05, 0.34], [0.05, 1.6]], PAL.fir, { seg: lod ? 7 : 12 });
  for (const y of [0.44, 1.02]) F.lathe(0.47, y, -0.02, [[0.05, 0], [0.066, 0.02], [0.066, 0.05], [0.05, 0.07]], PAL.fir, { seg: lod ? 7 : 12 });
  // krummer Mast mit Gummifuß, das Schild mit Gesicht
  F.lathe(-0.36, 0.1, -0.02, [[0.15, 0], [0.13, 0.06], [0.05, 0.1]], tinte, { seg: lod ? 7 : 12 });
  rohr(F, [[-0.36, 0.14, -0.02], [-0.4, 0.5, -0.02], [-0.36, 0.86, -0.02], [-0.2, 1.12, -0.03], [0.02, 1.24, -0.04]], 0.034, chrom, 7);
  const [x, y] = [0.05, 1.24];
  F.rod([x, y, -0.02], [x, y, 0.025], 0.35, rot, { seg: n, caps: true });
  F.disc(x, y, 0.032, 0.27, weiss, { seg: n });
  if (!lod) ring(F, x, y, 0.025, 0.343, 0.013, rot);
  b.xf([x, y, 0.04], [0, 0, -0.16], 1, () => {
    // ein Auge zugekniffen, der Mund wellig
    F.ball(-0.09, 0.05, 0, 0.037, tinte, { ...klein, sy: 1.2, sz: 0.4 });
    if (!lod) F.ball(-0.1, 0.066, 0.013, 0.012, weiss, klein);
    rohr(F, [[0.05, 0.085, 0], [0.1, 0.055, 0], [0.05, 0.025, 0]], 0.011, tinte, 5);
    rohr(F, [[-0.1, -0.1, 0], [-0.05, -0.075, 0], [0, -0.1, 0], [0.05, -0.075, 0], [0.1, -0.1, 0]], 0.012, tinte, 5);
    for (const s of [-1, 1]) F.ball(s * 0.16, -0.03, -0.004, 0.034, PAL.blossom[0], { ...klein, sz: 0.2 });
    // Pflaster über Kreuz, dort wo es anstößt
    for (const [w, z] of [[0.75, 0.002], [-0.75, 0.012]]) b.xf([0.17, 0.2, z], [0, 0, w], 1, () => {
      F.rbox(0, -0.034, 0, 0.23, 0.068, 0.014, 0.006, PAL.wall[1]);
      if (!lod) F.box(0, -0.024, 0.005, 0.07, 0.048, 0.008, PAL.chalk);
    });
  });
  // Sternchen am Mast und zwei Schwungbögen
  const stern = (cx, cy, r, c) => {
    F.extrude(reihe(10, (i) => [cx + (i % 2 ? r * 0.45 : r) * Math.sin(i * 0.6283), cy + (i % 2 ? r * 0.45 : r) * Math.cos(i * 0.6283)]), 0.05, 0.075, c);
  };
  stern(0.45, 1.44, 0.13, PAL.signYellow);
  stern(0.55, 1.2, 0.085, PAL.orange);
  F.rod([0.45, 1.44, 0.0], [0.45, 1.44, 0.06], 0.03, PAL.signYellow, stab);
  F.rod([0.52, 1.2, -0.01], [0.54, 1.2, 0.06], 0.025, PAL.orange, stab);
  return { w: 1.36, d: 0.7, h: 1.72, fleck: [1.3, 0.7] };
}

// Ein Troll, 1,1 m hoch: dicke Nase, spitze Ohren, wilde Haare, Schwanz mit Quaste
function troll(b, { fell, haar, kittel, dame }) {
  const { F, lod } = b;
  b.organisch(() => {
    for (const s of [-1, 1]) {
      b.xf([s * 0.12, 0.07, 0.07], [0, 0, 0], 2, () => F.ball(0, 0, 0, 0.05, fell, { ...(lod ? klein : { ws: 9, hs: 6, fest: true }), sy: 0.7, sz: 1.5 }));
      F.rod([s * 0.11, 0.08, 0], [s * 0.1, 0.28, 0], 0.07, fell, { seg: 7 });
    }
    F.lathe(0, 0.2, 0, dame ? [[0.27, 0], [0.25, 0.1], [0.2, 0.25], [0.15, 0.36]] : [[0.17, 0], [0.24, 0.1], [0.22, 0.24], [0.15, 0.36]], kittel, { seg: lod ? 8 : 16, bottom: true, sz: 0.9 });
    F.ball(0, 0.75, 0.01, 0.235, fell, { ...(lod ? winzig : { ws: 17, hs: 8, fest: true }), sx: 1.12, sy: 0.95 });
    // Nase, Backen, Augen unter dicken Brauen
    kuppe(b, 0, 0.73, 0.22, 0.1, PAL.wall[2], { tief: 1.75 });
    for (const s of [-1, 1]) {
      kuppe(b, s * 0.145, 0.685, 0.13, 0.08, fell, { tief: 1.25 });
      kuppe(b, s * 0.095, 0.82, 0.195, 0.044, weiss, { tief: 0.6 });
      kuppe(b, s * 0.09, 0.82, 0.216, 0.026, tinte, { tief: 0.6 });
      if (!lod) F.ball(s * 0.09 - 0.008, 0.832, 0.23, 0.008, weiss, punkt);
      F.rod([s * 0.05, 0.9, 0.2], [s * 0.15, 0.882, 0.175], dame ? 0.012 : 0.02, haar, stab);
      // spitze Ohren zur Seite
      F.rod([s * 0.23, 0.76, 0], [s * 0.42, 0.86, -0.03], 0.065, fell, { r1: 0.008, seg: lod ? 5 : 9, caps: true });
      if (!lod) F.rod([s * 0.25, 0.77, 0.03], [s * 0.37, 0.835, 0.005], 0.036, PAL.wall[2], { r1: 0.005, seg: 7, caps: true });
    }
    // breites Grinsen, ein Zahn steht hoch
    if (lod) F.rod([-0.12, 0.62, 0.2], [0.12, 0.62, 0.2], 0.014, tinte, stab);
    else rohr(F, [[-0.12, 0.63, 0.19], [0, 0.592, 0.236], [0.12, 0.635, 0.19]], 0.013, tinte, 5);
    if (!lod) F.rbox(0.045, 0.6, 0.236, 0.034, 0.036, 0.016, 0.005, weiss);
    // Haare: Büschel in alle Richtungen
    const n = lod ? 5 : 10;
    b.xf([0, 0.83, -0.045], [0, 0, 0], 2, () => F.ball(0, 0, 0, 0.1075, haar, { ...(lod ? winzig : { ws: 13, hs: 5, fest: true }), sx: 1.1, sy: 0.85, lat: [-0.5, 1.571] }));
    for (let i = 0; i < n; i++) {
      const w = (i / n) * TAU;
      const hoch = i % 2 ? 0.34 : 0.22;
      F.rod([0.13 * Math.sin(w), 0.92, -0.05 + 0.1 * Math.cos(w)], [(0.24 + 0.05 * (i % 3)) * Math.sin(w), 0.86 + hoch * (0.7 + 0.3 * Math.cos(i)), -0.07 + 0.2 * Math.cos(w)], 0.075, haar, { r1: 0.006, seg: 4, caps: true });
    }
    F.rod([0, 0.93, -0.03], [0.03, 1.2, -0.05], 0.08, haar, { r1: 0.006, seg: 6, caps: true });
    // Schwanz mit Quaste
    if (!lod) rohr(F, [[0, 0.3, -0.19], [0.12, 0.2, -0.3], [0.36, 0.34, -0.22]], 0.022, fell, 5);
    F.ball(0.37, 0.38, -0.215, 0.05, haar, { ...(lod ? klein : { ws: 8, hs: 5, fest: true }), sy: 1.5 });
  }, FIGUR);
}

const arm = (F, punkte, farbe, hand) => {
  rohr(F, F.fein ? punkte : punkte.filter((_, i) => i !== 1), 0.05, farbe, 6);
  F.ball(...punkte[punkte.length - 1], 0.059, hand, F.fein ? { ws: 10, hs: 6, fest: true } : winzig);
};

// Oslo. Der eine Troll im Laden hat Adams Nase, die andere hat schöne Augen.
function trollnase(b) {
  const { F, lod } = b;
  F.rbox(0, 0, -0.04, 1.6, 0.15, 0.9, 0.16, stein, { prof: [[0, 0], [0, 0.1], [0.05, 0.15]] });
  for (const [x, z, r] of [[-0.7, 0.26, 0.09], [0.68, 0.3, 0.1]]) b.xf([x, 0.15, z], [0, 0, 0], 2, () => F.ball(0, 0, 0, r / 2, PAL.conifer[0], { ...(lod ? klein : rund), sy: 0.45, laub: true }));
  const [fell, hell] = [PAL.rindeKiefer[1], PAL.kuerbis[1]];
  b.xf([-0.36, 0.14, 0], [0, 0.28, 0], 1.08, () => {
    troll(b, { fell, haar: PAL.walnut, kittel: PAL.awning[1] });
    b.organisch(() => {
      // er tippt sich an die Nase
      arm(F, [[0.16, 0.48, 0.05], [0.3, 0.42, 0.14], [0.27, 0.56, 0.28], [0.13, 0.69, 0.34]], blau, fell);
      arm(F, [[-0.16, 0.48, 0.04], [-0.29, 0.38, 0.05], [-0.3, 0.26, 0.12]], blau, fell);
    }, FIGUR);
    F.lathe(0, 0.27, 0, [[0.236, 0], [0.252, 0.004], [0.252, 0.05], [0.24, 0.054]], tinte, { seg: lod ? 8 : 18, sz: 0.9, top: false });
    F.rbox(0, 0.265, 0.224, 0.1, 0.062, 0.022, 0.008, PAL.brass);
  });
  b.xf([0.4, 0.14, 0.02], [0, -0.3, 0], 1, () => {
    troll(b, { fell: hell, haar: PAL.kuerbis[0], kittel: rot, dame: true });
    b.organisch(() => {
      arm(F, [[0.15, 0.48, 0.05], [0.27, 0.38, 0.09], [0.2, 0.3, 0.24]], rot, hell);
      arm(F, [[-0.15, 0.48, 0.05], [-0.27, 0.38, 0.1], [-0.14, 0.34, 0.25]], rot, hell);
    }, FIGUR);
    // weißer Saum am Kleid und eine Blume im Haar
    F.lathe(0, 0.2, 0, [[0.26, 0], [0.281, 0.004], [0.276, 0.045], [0.262, 0.05]], weiss, { seg: lod ? 8 : 18, sz: 0.9, top: false });
    F.bluete([-0.14, 0.99, 0.13], [-0.35, 0.45, 0.82], 0.085, PAL.blossom[1]);
  });
  // Fliegenpilz zwischen den beiden
  for (const [x, z, h] of [[0.02, 0.24, 0.17], [-0.08, 0.31, 0.1]]) {
    F.cyl(x, 0.14, z, 0.028, 0.02, h, weiss, { seg: 7 });
    F.ball(x, 0.13 + h, z, h * 0.5, rot, { ...(lod ? klein : { ws: 13, hs: 4, fest: true }), sy: 0.75, lat: [0, 1.571] });
    F.disc(x, 0.131 + h, z, h * 0.4, PAL.chalk, { seg: 8, up: true });
    if (!lod && h > 0.15) for (const w of [0.2, 1.6, 2.9, 4.4]) F.ball(x + h * 0.33 * Math.sin(w), 0.13 + h * 1.27, z + h * 0.33 * Math.cos(w), h * 0.07, weiss, punkt);
  }
  return { w: 1.74, d: 1.0, h: 1.52, fleck: [1.6, 0.9] };
}

// Trondheim. Ein QR-Code wie ein Gemälde im Museum, und dahinter war nur ein Video.
function qrgemaelde({ F, L, lod }) {
  // roter Teppich, zwei goldene Pfosten mit Kordel
  F.rbox(0, 0, 0.0, 1.5, 0.03, 1.1, 0.02, PAL.rust);
  F.rbox(0, 0.028, 0.0, 1.36, 0.01, 0.96, 0.02, rot);
  for (const x of [-0.6, 0.6]) {
    F.lathe(x, 0.03, 0.4, [[0.11, 0], [0.11, 0.02], [0.03, 0.05], [0.022, 0.08], [0.022, 0.5], [0.04, 0.53]], PAL.gold, { seg: lod ? 7 : 14 });
    F.ball(x, 0.6, 0.4, 0.045, PAL.gold, rund);
  }
  rohr(F, [[-0.58, 0.53, 0.4], [-0.36, 0.38, 0.42], [0, 0.31, 0.43], [0.36, 0.38, 0.42], [0.58, 0.53, 0.4]], 0.026, PAL.lavendel[1], 7);
  // Staffelei mit Goldrahmen
  for (const s of [-1, 1]) F.rod([s * 0.42, 0.03, -0.12], [s * 0.1, 1.62, -0.3], 0.028, holz, { seg: 6, caps: true });
  F.rod([0, 0.03, -0.48], [0, 1.5, -0.31], 0.026, holz, { seg: 6, caps: true });
  F.rbox(0, 0.52, -0.13, 0.98, 0.05, 0.12, 0.02, holz);
  const z = -0.13;
  F.rbox(0, 0.57, z, 0.96, 0.96, 0.07, 0.02, PAL.gold);
  F.box(0, 0.62, z + 0.03, 0.86, 0.86, 0.02, PAL.kuerbis[1]);
  F.box(0, 0.65, z + 0.035, 0.8, 0.8, 0.022, weiss);
  // das Muster ist erfunden und führt nirgendwohin
  const n = 17;
  const q = 0.72 / n;
  const ecke = (i, j) => [[0, 0], [n - 5, 0], [0, n - 5]].find(([a, c]) => i >= a && i < a + 5 && j >= c && j < c + 5);
  const an = (i, j) => {
    const e = ecke(i, j);
    if (e) return Math.max(Math.abs(i - e[0] - 2), Math.abs(j - e[1] - 2)) !== 1;
    if ([[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, c]) => ecke(i + a, j + c))) return false;
    if (Math.hypot(i - 8, j - 8) < 3.6) return false;
    return Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1 > 0.02;
  };
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i++) {
    if (!an(i, j)) continue;
    let k = i;
    while (k + 1 < n && an(k + 1, j)) k++;
    if (!lod || ecke(i, j) || j % 2) F.rect(-0.36 + ((i + k + 1) / 2) * q, 1.41 - (j + 1) * q, z + 0.056, (k - i + 1) * q, q, tinte);
    i = k;
  }
  // in der Mitte das Zeichen für ein Video
  F.rod([0, 1.05, z + 0.04], [0, 1.05, z + 0.066], 0.125, blau, { seg: lod ? 10 : 20, caps: true });
  F.tri([-0.04, 0.985, z + 0.074], [0.075, 1.05, z + 0.074], [-0.04, 1.115, z + 0.074], weiss, { beide: true });
  // ein paar Tröpfchen auf dem Glas
  if (!lod) for (const [x, y, r] of [[0.31, 1.33, 0.02], [0.27, 1.24, 0.014], [-0.3, 0.83, 0.018], [0.2, 0.75, 0.02], [0.33, 0.92, 0.015], [-0.17, 1.38, 0.013]]) F.ball(x, y, z + 0.06, r, PAL.skyHorizon, { ...rund, sy: 1.35, sz: 0.5 });
  // Bilderleuchte
  rohr(F, [[0, 1.52, z - 0.02], [0, 1.62, z + 0.04], [0, 1.63, z + 0.16]], 0.014, PAL.gold, 5);
  F.rod([-0.22, 1.62, z + 0.17], [0.22, 1.62, z + 0.17], 0.032, PAL.gold, { seg: 8, caps: true });
  L.rod([-0.2, 1.597, z + 0.17], [0.2, 1.597, z + 0.17], 0.02, PAL.brass, { seg: 6, caps: true, flat: true });
  return { w: 1.54, d: 1.14, h: 1.68, fleck: [1.5, 1.1] };
}

// Malmö. Eingeladen für nächsten Donnerstag, und dann lagen fünf Kalender dazwischen.
function donnerstagkalender(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.56, 0.32, 0.72, 0.05, holz);
  F.rbox(0, 0.31, 0, 1.64, 0.06, 0.8, 0.03, hellholz);
  // links der Kalender zum Abreißen, der vierte Tag der Woche ist eingekreist
  const x = -0.34;
  F.rbox(x, 0.37, -0.02, 0.8, 0.94, 0.12, 0.03, PAL.signBlue);
  F.box(x, 0.42, 0.03, 0.7, 0.68, 0.055, PAL.chalk);
  F.rbox(x, 1.13, 0.03, 0.83, 0.14, 0.1, 0.02, PAL.signYellow);
  for (const s of [-0.24, 0, 0.24]) rohr(F, [[x + s, 1.24, -0.05], [x + s, 1.33, 0.02], [x + s, 1.27, 0.09], [x + s, 1.19, 0.09]], 0.016, chrom, 5);
  const [q, y0, z] = [0.094, 0.99, 0.063];
  for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
    const c = j === 0 ? (i === 3 ? rot : PAL.signBlue) : i === 3 ? PAL.wall[2] : PAL.wall[6];
    if (!lod || j === 0 || i === 3) F.rect(x + (i - 3) * q, y0 - j * q, z, q * 0.8, q * 0.7, c);
  }
  ring(F, x, y0 - 2 * q + 0.033, z + 0.008, 0.075, 0.012, rot);
  // eine Ecke des Blatts rollt sich hoch
  F.tri([x + 0.35, 0.42, z + 0.004], [x + 0.35, 0.56, z + 0.004], [x + 0.21, 0.42, z + 0.004], PAL.wall[6], { beide: true });
  F.tri([x + 0.35, 0.56, z + 0.006], [x + 0.21, 0.42, z + 0.006], [x + 0.245, 0.535, z + 0.05], PAL.chalk, { beide: true });
  // rechts fünf abgelaufene Kalender im Stapel, mit Band verschnürt
  [blau, gruen, rot, PAL.lavendel[1], PAL.kuerbis[1]].forEach((c, i) => b.xf([0.44 + (i % 2 ? 0.02 : -0.015), 0.37 + i * 0.125, 0.02], [0, (i % 2 ? 1 : -1) * 0.07, 0], 1, () => {
    F.rbox(0, 0, 0, 0.6, 0.024, 0.46, 0.02, c);
    F.box(0, 0.02, 0.0, 0.565, 0.08, 0.43, PAL.chalk);
    F.rbox(0, 0.096, 0, 0.6, 0.027, 0.46, 0.02, c);
    if (!lod) for (const s of [-0.17, 0.17]) rohr(F, [[s, 0.12, -0.215], [s, 0.06, -0.25], [s, 0.005, -0.215]], 0.01, chrom, 5);
  }));
  for (const s of [-1, 1]) F.box(0.44, 0.38, 0.02 + s * 0.252, 0.05, 0.62, 0.012, senf);
  F.box(0.44, 0.994, 0.02, 0.05, 0.012, 0.51, senf);
  for (const s of [-1, 1]) rohr(F, [[0.44, 1.01, 0.02], [0.44 + s * 0.06, 1.08, 0.02], [0.44 + s * 0.16, 1.1, 0.02], [0.44 + s * 0.15, 1.03, 0.02], [0.44, 1.005, 0.02]], 0.022, senf, 5);
  F.ball(0.44, 1.015, 0.02, 0.036, PAL.orange, klein);
  return { w: 1.7, d: 0.86, h: 1.38, fleck: [1.6, 0.8] };
}

// Molde. Im Fjord blubbert es: Es ist ein Hai, aber ein netter.
function blubberhai(b) {
  const { F, lod } = b;
  const n = lod ? 9 : 14;
  F.lathe(0, 0, 0, [[0.72, 0], [0.7, 0.2]], stein, { seg: lod ? 12 : 26, top: false, sz: 0.88 });
  F.disc(0, 0.2, 0, 0.6, PAL.water, { seg: lod ? 12 : 26, up: true });
  // Felsen ringsum
  for (let i = 0; i < n; i++) {
    const w = (i / n) * TAU + 0.2;
    const r = 0.1 + 0.035 * ((i * 7) % 4) / 3;
    b.xf([0.65 * Math.sin(w), 0.13 + (r - 0.1), 0.53 * Math.cos(w)], [0, i * 1.3, 0], 3, () => F.ball(0, 0, 0, (r + 0.02) / 3, i % 3 ? stein : PAL.stone, lod ? winzig : { ws: 10, hs: 5, sx: 1.2, sy: 1.05 }));
  }
  for (const [w, r] of [[2.2, 0.09], [4.4, 0.08]]) F.ball(0.66 * Math.sin(w), 0.27, 0.56 * Math.cos(w), r, PAL.conifer[0], { ...rund, sy: 0.5, laub: true });
  // Wellenringe um den Hai
  if (!lod) for (const [r, c] of [[0.31, weiss], [0.42, PAL.skyHorizon]]) rohr(F, reihe(10, (i) => [r * Math.sin((i / 9) * TAU), 0.203, -0.04 + r * 0.8 * Math.cos((i / 9) * TAU)]), 0.012, c, 5);
  const grau = PAL.wall[3];
  b.organisch(() => {
    b.xf([0, 0.12, -0.05], [0.1, 0, 0], 1, () => {
      // der Kopf taucht senkrecht auf, vorn der helle Bauch
      F.lathe(0, 0, 0, [[0.25, 0], [0.265, 0.2], [0.26, 0.42], [0.225, 0.62], [0.16, 0.76], [0.08, 0.84], [0.001, 0.87]], grau, { seg: lod ? 10 : 20, crease: -1 });
      const [bogen, m] = [(y) => 0.27 - 0.035 * Math.max(0, (y - 0.42) / 0.2), lod ? 8 : 18];
      const rand = (q) => reihe(m, (i) => {
        const [w, y] = [q * 0.78 * Math.sin((i / m) * TAU), 0.2 + q * 0.27 * Math.cos((i / m) * TAU)];
        return [bogen(y) * Math.sin(w), y, bogen(y) * Math.cos(w)];
      });
      haut(F, (lod ? [1, 0.6, 0.3, 0.02] : [1, 0.8, 0.6, 0.4, 0.2, 0.02]).map(rand), weiss);
      augen(F, lod, 0.115, 0.66, 0.18, 0.036);
      for (const s of [-1, 1]) {
        F.ball(s * 0.165, 0.575, 0.17, 0.034, PAL.blossom[0], { ...klein, sz: 0.35 });
        F.ball(s * 0.03, 0.735, 0.195, 0.01, PAL.glassDark, klein);
        // Kiemen
        if (!lod) for (const k of [0, 1, 2]) rohr(F, [[s * 0.232, 0.42 - k * 0.055, 0.12], [s * 0.255, 0.4 - k * 0.055, 0.04]], 0.007, PAL.glassDark, 4);
      }
      // offenes Lachen mit Zähnchen
      F.ball(0, 0.5, 0.212, 0.115, PAL.rust, { ...rund, sy: 0.62, sz: 0.55, lat: [-1.571, 0.02] });
      F.ball(0, 0.452, 0.24, 0.055, PAL.wall[2], { ...rund, sy: 0.4, sz: 0.65 });
      rohr(F, [[-0.125, 0.515, 0.205], [-0.06, 0.505, 0.265], [0.06, 0.505, 0.265], [0.125, 0.515, 0.205]], 0.014, grau, 5);
      for (const x of [-0.075, -0.027, 0.027, 0.075]) F.rod([x, 0.5, 0.272 - 3.2 * x * x], [x, 0.462, 0.27 - 3.2 * x * x], 0.02, weiss, { r1: 0.003, seg: 5, caps: true });
    });
    // Brustflossen liegen auf dem Felsrand, die Rückenflosse ragt hinten hoch
    for (const s of [-1, 1]) leib(F, [[0.2, 0.34, 0.12, 0.05, 0.1], [0.36, 0.38, 0.22, 0.036, 0.09], [0.5, 0.32, 0.34, 0.026, 0.06], [0.58, 0.27, 0.42, 0.012, 0.02]].map(([x, ...p]) => [s * x, ...p]), grau, lod ? 6 : 10);
    leib(F, [[-0.02, 0.4, -0.3, 0.13, 0.09], [0.0, 0.4, -0.3, 0.15, 0.1], [0.02, 0.4, -0.3, 0.13, 0.09]], grau, lod ? 6 : 10);
  }, FIGUR);
  // Blubberblasen
  const blasen = [[-0.36, 0.23, 0.2, 0.06], [-0.4, 0.31, 0.12, 0.04], [0.36, 0.23, -0.12, 0.055], [-0.26, 0.23, 0.32, 0.04], [-0.44, 0.22, -0.1, 0.045], [0.12, 0.22, 0.36, 0.045], [0.2, 0.22, 0.4, 0.03], [0.4, 0.3, -0.16, 0.035]];
  for (const [x, y, z, r] of lod ? blasen.slice(0, 5) : blasen) {
    F.ball(x, y, z, r, PAL.skyHorizon, lod ? klein : rund);
    if (!lod) F.ball(x - r * 0.35, y + r * 0.5, z + r * 0.62, r * 0.25, weiss, klein);
  }
  return { w: 1.68, d: 1.4, h: 1.08, fleck: [1.4, 1.2] };
}

// Bergen. Die Ziege hat das letzte Mikrofonkabel zwischen den Zähnen.
function kabelziege(b) {
  const { F, lod } = b;
  const [fell, dunkel] = [PAL.chalk, PAL.walnut];
  const seg = lod ? 8 : 16;
  // Felsplatte mit Gras
  F.rbox(-0.05, 0, -0.05, 1.5, 0.1, 0.84, 0.2, stein, { prof: [[0, 0], [0, 0.06], [0.05, 0.1]] });
  for (const [x, z, r] of [[-0.62, 0.18, 0.09], [0.52, -0.3, 0.1], [-0.3, -0.34, 0.08]]) F.ball(x, 0.09, z, r, PAL.crown[3], { ...rund, sy: 0.6, laub: true });
  b.organisch(() => {
    leib(F, [[-0.6, 0.66, -0.06, 0.06, 0.05], [-0.56, 0.66, -0.06, 0.15, 0.13], [-0.42, 0.65, -0.06, 0.2, 0.18], [-0.15, 0.63, -0.06, 0.22, 0.2], [0.08, 0.66, -0.06, 0.2, 0.17], [0.2, 0.71, -0.05, 0.16, 0.13], [0.26, 0.74, -0.04, 0.08, 0.06]], fell, seg);
    // braune Flecken auf Rücken und Schulter
    F.ball(-0.3, 0.74, -0.03, 0.17, PAL.wood, { ...rund, sy: 0.75, sz: 1.0, sx: 1.15 });
    F.ball(0.12, 0.72, 0.05, 0.085, PAL.wood, { ...rund, sz: 0.7 });
    // Beine mit dunklen Hufen, vorn etwas gestemmt
    for (const [x, z, dx] of [[-0.46, 0.05, -0.03], [-0.44, -0.18, -0.05], [0.1, 0.05, 0.07], [0.1, -0.17, 0.05]]) {
      F.rod([x, 0.62, z], [x + dx * 0.5, 0.34, z], 0.062, fell, { r1: 0.042, seg: 7, caps: true });
      F.rod([x + dx * 0.5, 0.34, z], [x + dx, 0.15, z], 0.04, fell, { r1: 0.038, seg: 7, caps: true });
      F.cyl(x + dx, 0.09, z, 0.052, 0.042, 0.075, dunkel, { seg: 7 });
    }
    rohr(F, [[-0.57, 0.76, -0.06], [-0.66, 0.84, -0.06], [-0.69, 0.92, -0.05]], (t) => 0.05 - 0.03 * t, fell, 6);
    rohr(F, [[0.14, 0.76, -0.05], [0.26, 0.9, -0.03], [0.36, 1.02, 0.0]], (t) => 0.115 - 0.02 * t, fell, 8);
    // der Kopf schaut zum Betrachter
    b.xf([0.38, 1.08, 0.03], [0, 0.35, 0], 1, () => {
      b.xf([0, 0, 0], [0, -Math.PI / 2, 0.0], 1, () => leib(F, [[-0.12, 0.02, 0, 0.05, 0.06], [-0.08, 0.02, 0, 0.12, 0.12], [0.02, 0.01, 0, 0.135, 0.13], [0.12, -0.03, 0, 0.1, 0.095], [0.21, -0.065, 0, 0.075, 0.075], [0.26, -0.075, 0, 0.055, 0.055], [0.275, -0.075, 0, 0.02, 0.02]], fell, seg));
      augen(F, lod, 0.082, 0.05, 0.1, 0.03);
      for (const s of [-1, 1]) {
        F.rod([s * 0.1, 0.05, 0], [s * 0.27, 0.0, 0.03], 0.045, fell, { r1: 0.02, seg: 7, caps: true });
        if (!lod) F.rod([s * 0.13, 0.05, 0.028], [s * 0.24, 0.012, 0.042], 0.028, PAL.blossom[0], { r1: 0.01, seg: 5, caps: true });
        rohr(F, [[s * 0.05, 0.12, -0.02], [s * 0.07, 0.24, -0.05], [s * 0.1, 0.31, -0.14], [s * 0.13, 0.3, -0.22]], (t) => 0.034 - 0.024 * t, PAL.stone, 6);
        F.ball(s * 0.022, -0.05, 0.268, 0.01, dunkel, klein);
      }
      F.ball(0, -0.085, 0.262, 0.036, PAL.blossom[0], { ...klein, sy: 0.55, sz: 0.4 });
      // brauner Fleck auf der Stirn, Bart
      F.ball(0, 0.12, 0.045, 0.06, PAL.wood, { ...rund, sy: 0.6 });
      F.rod([0, -0.12, 0.15], [0, -0.29, 0.17], 0.045, PAL.wall[6], { r1: 0.006, seg: 7, caps: true });
      // das Kabel quer im Maul, rechts abgekaut, die Adern stehen heraus
      if (!lod) rohr(F, [[-0.16, -0.17, 0.24], [-0.09, -0.115, 0.245], [0, -0.108, 0.25], [0.09, -0.115, 0.245], [0.16, -0.18, 0.24], [0.17, -0.27, 0.25]], 0.018, tinte, 6);
      if (!lod) for (const [dx, c] of [[-0.02, rot], [0, PAL.brass], [0.02, blau]]) F.rod([0.17 + dx * 0.4, -0.265, 0.25], [0.172 + dx, -0.33, 0.255 + Math.abs(dx)], 0.006, c, { seg: 4, caps: true });
    });
  }, FIGUR);
  // vom Maul hinunter zum Mikrofon
  rohr(F, [[0.305, 0.91, 0.31], [0.22, 0.7, 0.4], [0.12, 0.4, 0.42], [0.02, 0.15, 0.4], [-0.12, 0.118, 0.32], [-0.2, 0.118, 0.2], [-0.34, 0.118, 0.17], [-0.42, 0.13, 0.26]].filter((_, i) => !lod || i % 2 === 0 || i > 6), 0.018, tinte, 6);
  F.rod([-0.42, 0.155, 0.255], [-0.56, 0.2, 0.3], 0.036, PAL.darkMetal, { r1: 0.046, seg: 9, caps: true });
  F.rod([-0.545, 0.196, 0.296], [-0.57, 0.203, 0.303], 0.056, rot, { seg: 9, caps: true });
  F.ball(-0.62, 0.205, 0.31, 0.075, blau, rund);
  return { w: 1.6, d: 0.96, h: 1.42, fleck: [1.5, 0.8] };
}

// Halhjem. Auf der Fähre heult ein Autoalarm, und es ist der eigene.
function piepfaehre(b) {
  const { F, L, lod } = b;
  const n = lod ? 12 : 28;
  // Umriss von oben: Mitte breit, an beiden Enden rund zugespitzt
  const umriss = (y, l, w) => reihe(n, (k) => {
    const a = ((k + 0.5) / n) * TAU;
    return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * l, y, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.55 * w];
  });
  haut(F, [umriss(0, 0.84, 0.42), umriss(0.05, 0.84, 0.42), umriss(0.075, 0.8, 0.4)], PAL.water);
  for (const [s, l] of [[1, 0.66], [-1, 0.6]]) rohr(F, reihe(lod ? 5 : 9, (i) => [-l + (i / (lod ? 4 : 8)) * l * 2, 0.08 + (i % 2 ? 0.012 : 0), s * 0.345]), 0.02, weiss, 5);
  haut(F, [umriss(0.06, 0.66, 0.27), umriss(0.16, 0.72, 0.3)], rot);
  haut(F, [umriss(0.16, 0.725, 0.303), umriss(0.34, 0.76, 0.32)], weiss);
  haut(F, [umriss(0.33, 0.7, 0.285), umriss(0.348, 0.7, 0.285)], PAL.asphaltNeben);
  // blauer Streifen, Bullaugen
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) F.rod([-0.3 + i * 0.12, 0.25, s * 0.29], [-0.3 + i * 0.12, 0.25, s * 0.323], 0.022, PAL.glassDark, { seg: 7, caps: true });
  // rechts der Aufbau auf vier Stützen, darunter ist Platz für die Autos
  for (const x of [0.1, 0.56]) for (const s of [-1, 1]) F.box(x, 0.34, s * 0.245, 0.06, 0.32, 0.05, weiss);
  F.rbox(0.33, 0.64, 0, 0.66, 0.05, 0.62, 0.05, PAL.signBlue);
  F.rbox(0.33, 0.69, 0, 0.56, 0.17, 0.5, 0.05, weiss);
  F.rbox(0.33, 0.86, 0, 0.6, 0.03, 0.54, 0.04, PAL.signBlue);
  F.rbox(0.24, 0.89, 0, 0.32, 0.16, 0.36, 0.04, weiss);
  F.rbox(0.24, 1.05, 0, 0.36, 0.03, 0.4, 0.04, rot);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) L.box(0.15 + i * 0.12, 0.745, s * 0.252, 0.075, 0.07, 0.01, PAL.brass, schein);
    for (let i = 0; i < 2; i++) F.box(0.17 + i * 0.14, 0.94, s * 0.182, 0.11, 0.08, 0.01, PAL.glassDark);
  }
  F.box(0.079, 0.94, 0, 0.01, 0.08, 0.3, PAL.glassDark);
  F.lathe(0.5, 0.89, 0, [[0.075, 0], [0.065, 0.2]], [rot], { seg: lod ? 7 : 12 });
  F.lathe(0.5, 1.03, 0, [[0.074, 0], [0.072, 0.04]], [weiss], { seg: lod ? 7 : 12 });
  F.rod([0.24, 1.07, 0], [0.24, 1.26, 0], 0.012, tinte, stab);
  F.rod([0.24, 1.2, -0.08], [0.24, 1.2, 0.08], 0.008, tinte, stab);
  // die Reling, vorn die hochgeklappte Rampe
  if (!lod) for (const s of [-1, 1]) {
    rohr(F, [[-0.56, 0.43, s * 0.27], [-0.3, 0.43, s * 0.302], [0.08, 0.43, s * 0.302]], 0.01, weiss, 5);
    for (const [x, z] of [[-0.56, 0.27], [-0.38, 0.296], [-0.2, 0.302], [-0.04, 0.302]]) F.rod([x, 0.33, s * z], [x, 0.43, s * z], 0.009, weiss, { seg: 4 });
  }
  b.xf([-0.67, 0.33, 0], [0, 0, 0.3], 1, () => {
    F.rbox(0, 0, 0, 0.035, 0.22, 0.34, 0.012, senf);
    for (const s of [-0.1, 0, 0.1]) F.box(-0.017, 0.03, s, 0.012, 0.16, 0.03, tinte);
  });
  // unser Wagen: blinkt an allen vier Ecken und hupt
  b.xf([-0.29, 0.345, 0.02], [0, Math.PI + 0.12, 0], 0.6, () => wagen(b, tinte, true));
  if (!lod) for (const [r, w] of [[0.1, 0.55], [0.16, 0.6]]) for (const s of [-1, 1]) {
    rohr(F, [-w, -w / 2, 0, w / 2, w].map((a) => [-0.27 + s * r * Math.cos(a), 0.74 + r * Math.sin(a), 0.02]), 0.012, rot, 5);
  }
  F.rod([-0.27, 0.6, 0.02], [-0.27, 0.7, 0.02], 0.01, tinte, stab);
  L.ball(-0.27, 0.74, 0.02, 0.045, PAL.orange, { ...rund, flat: true });
  F.rod([-0.41, 0.74, 0.02], [-0.13, 0.74, 0.02], 0.009, rot, stab);
  return { w: 1.72, d: 0.88, h: 1.28, fleck: [1.7, 0.8] };
}

// Helsinki. Das Riesenrad mit blauen Fenstern, davor das Schild: Hier wird nicht nachgedacht.
function gruebelverbot(b) {
  const { F, L, lod } = b;
  const [cx, cy, cz, R] = [-0.12, 0.93, -0.14, 0.55];
  F.rbox(-0.12, 0, cz, 1.2, 0.09, 0.66, 0.06, PAL.concrete);
  F.rbox(-0.12, 0.088, cz, 1.08, 0.03, 0.56, 0.04, PAL.signBlue);
  for (const s of [-1, 1]) {
    for (const x of [-0.36, 0.36]) F.rod([cx + x, 0.1, cz + s * 0.24], [cx, cy, cz + s * 0.13], 0.026, weiss, { seg: 6, caps: true });
    F.rod([cx - 0.19, 0.55, cz + s * 0.19], [cx + 0.19, 0.55, cz + s * 0.19], 0.014, weiss, stab);
    ring(F, cx, cy, cz + s * 0.075, R, 0.018, weiss, lod ? 8 : 12);
    if (!lod) ring(F, cx, cy, cz + s * 0.075, R * 0.55, 0.01, weiss, 12);
    if (!lod || s > 0) for (let i = 0; i < 8; i++) {
      const w = (i / 8) * TAU + 0.39;
      F.rod([cx, cy, cz + s * 0.075], [cx + R * Math.cos(w), cy + R * Math.sin(w), cz + s * 0.075], 0.009, weiss, { seg: 4 });
    }
  }
  F.rod([cx, cy, cz - 0.17], [cx, cy, cz + 0.17], 0.05, chrom, { seg: 9, caps: true });
  L.ball(cx, cy, cz + 0.17, 0.05, PAL.brass, { ...rund, sz: 0.5, flat: true });
  const ecke = lod ? { seg: 1 } : {};
  // acht Gondeln, die Fenster sind blau
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * TAU + 0.39;
    const [x, y] = [cx + R * Math.cos(w), cy + R * Math.sin(w)];
    F.rod([x, y, cz - 0.09], [x, y, cz + 0.09], 0.014, chrom, stab);
    if (!lod) L.ball(cx + R * Math.cos(w + 0.39), cy + R * Math.sin(w + 0.39), cz + 0.094, 0.016, PAL.brass, { ...klein, flat: true });
    F.rbox(x, y - 0.06, cz, 0.15, 0.022, 0.13, 0.03, weiss, ecke);
    L.rbox(x, y - 0.13, cz, 0.128, 0.075, 0.11, 0.03, PAL.skyTop, { ...schein, ...ecke });
    F.rbox(x, y - 0.185, cz, 0.15, 0.06, 0.13, 0.03, weiss, ecke);
    F.rod([x, y - 0.045, cz], [x, y, cz], 0.012, chrom, stab);
  }
  // die Tafel: eine Denkblase, dick durchgestrichen
  F.cyl(0.52, 0, 0.36, 0.13, 0.11, 0.05, tinte, { seg: lod ? 7 : 12 });
  F.cyl(0.52, 0.04, 0.34, 0.022, 0.022, 0.6, chrom, { seg: 7 });
  const [tx, ty, tz] = [0.52, 0.76, 0.37];
  F.rod([tx, ty, tz - 0.02], [tx, ty, tz + 0.012], 0.26, rot, { seg: lod ? 12 : 26, caps: true });
  F.disc(tx, ty, tz + 0.02, 0.21, weiss, { seg: lod ? 12 : 26 });
  for (const [x, y, r] of [[-0.06, 0.03, 0.062], [0.02, 0.065, 0.068], [0.085, 0.03, 0.058], [0.02, 0.005, 0.062], [-0.05, -0.08, 0.026], [-0.09, -0.125, 0.016]]) F.ball(tx + x, ty + y, tz + 0.022, r, blau, { ...(lod ? klein : rund), sz: 0.18 });
  F.rod([tx - 0.155, ty + 0.155, tz + 0.042], [tx + 0.155, ty - 0.155, tz + 0.042], 0.021, rot, { seg: 6, caps: true });
  return { w: 1.6, d: 1.0, h: 1.56, fleck: [1.4, 0.9] };
}

// Stor-Elvdal. Schneeballschlacht gegen die eigene Kamera, sie läuft trotzdem weiter.
function schneekamera(b) {
  const { F, L, lod } = b;
  const seg = lod ? 9 : 18;
  const k = lod ? klein : rund;
  F.lathe(0, 0, 0, [[0.74, 0], [0.7, 0.05], [0.5, 0.1], [0.2, 0.125], [0.001, 0.13]], weiss, { seg: lod ? 12 : 26, sz: 0.86 });
  for (const [x, z, r] of [[-0.42, -0.24, 0.2], [0.44, -0.28, 0.17], [0.12, -0.42, 0.15]]) F.ball(x, 0.125, z, r, weiss, { ...(lod ? winzig : rund), sy: 0.6 });
  // Stativ
  const fuss = [[-0.38, 0.16], [0.36, 0.12], [0.02, -0.4]];
  for (const [x, z] of fuss) {
    F.rod([x, 0.07, z], [x * 0.5, 0.5, z * 0.5], 0.022, chrom, { seg: 6, caps: true });
    F.rod([x * 0.54, 0.46, z * 0.54], [x * 0.12, 0.88, z * 0.12], 0.034, tinte, { seg: 6, caps: true });
    F.rbox(x * 0.52, 0.45, z * 0.52, 0.09, 0.05, 0.09, 0.02, rot);
  }
  F.cyl(0, 0.82, 0, 0.07, 0.085, 0.2, tinte, { seg: 9 });
  b.xf([0, 0.95, 0], [-0.08, 0.75, 0], 1.12, () => {
    F.rbox(0, 0, -0.08, 0.34, 0.33, 0.56, 0.06, PAL.darkMetal);
    F.rbox(0, 0.06, -0.09, 0.352, 0.05, 0.4, 0.05, PAL.orange);
    // Tragegriff, Mikrofon mit Fell, Sucher
    rohr(F, [[0, 0.32, -0.26], [0, 0.44, -0.24], [0, 0.45, 0.02], [0, 0.32, 0.06]], 0.024, tinte, 6);
    F.rod([0.23, 0.28, -0.12], [0.23, 0.29, 0.22], 0.05, PAL.stone, { seg: 9, caps: true });
    F.ball(0.23, 0.29, 0.22, 0.05, PAL.stone, k);
    F.rod([0.12, 0.27, 0.0], [0.23, 0.28, 0.0], 0.018, tinte, stab);
    F.rbox(-0.22, 0.2, -0.16, 0.1, 0.11, 0.2, 0.03, tinte);
    L.ball(-0.11, 0.285, 0.2, 0.026, rot, { ...klein, flat: true });
    // Objektiv mit Streulichtblende
    F.rod([0, 0.15, 0.18], [0, 0.15, 0.34], 0.115, tinte, { seg, caps: true });
    F.rod([0, 0.15, 0.33], [0, 0.15, 0.42], 0.13, PAL.darkMetal, { r1: 0.16, seg, caps: true });
    // der Treffer: ein dicker Klecks, Spritzer nach allen Seiten, eine Träne läuft herunter
    F.ball(0.01, 0.16, 0.42, 0.13, weiss, { ...rund, sz: 0.42 });
    for (let i = 0; i < (lod ? 5 : 9); i++) {
      const w = i * 0.7 + 0.3;
      const [r, q] = [0.13 + 0.045 * (i % 3), 0.052 - 0.007 * (i % 4)];
      F.ball(0.01 + r * Math.cos(w), 0.16 + r * Math.sin(w), 0.418 - r * 0.12, q, weiss, { ...k, sz: 0.5 });
    }
    rohr(F, [[-0.07, 0.06, 0.44], [-0.075, -0.02, 0.435], [-0.078, -0.09, 0.42]], (t) => 0.03 - 0.008 * t, weiss, 6);
    // Schneehaube
    leib(F, [[-0.13, 0.335, -0.27, 0.02, 0.05], [-0.09, 0.345, -0.24, 0.035, 0.1], [0.05, 0.345, -0.25, 0.04, 0.09], [0.13, 0.335, -0.26, 0.02, 0.05]], weiss, 8);
    for (const [x, y, z, r] of [[-0.175, 0.17, 0.08, 0.04], [0.178, 0.12, 0.12, 0.05]]) F.ball(x, y, z, r, weiss, { ...k, sx: 0.45 });
  });
  // Vorrat an Schneebällen
  for (const [x, y, z] of [[0.44, 0.13, 0.3], [0.62, 0.1, 0.24], [0.52, 0.12, 0.43], [0.525, 0.255, 0.33]]) F.ball(x, y, z, 0.1, weiss, lod ? winzig : rund);
  return { w: 1.5, d: 1.32, h: 1.52, fleck: [1.3, 1.1] };
}

// Göteborg. Die große Kuh aus dem Laden ist nicht zu verkaufen und nicht zum Anfassen. Die Socken schon.
function sockenkuh(b) {
  const { F, lod } = b;
  const [fell, fleck] = [PAL.chalk, PAL.walnut];
  const seg = lod ? 8 : 18;
  F.rbox(0, 0, 0, 1.56, 0.1, 0.84, 0.12, hellholz);
  F.rbox(0, 0.095, 0, 1.44, 0.03, 0.72, 0.1, PAL.awning[2]);
  b.organisch(() => {
    leib(F, [[-0.62, 0.8, 0, 0.08, 0.07], [-0.59, 0.8, 0, 0.2, 0.16], [-0.46, 0.8, 0, 0.25, 0.22], [-0.15, 0.78, 0, 0.255, 0.235], [0.12, 0.8, 0, 0.245, 0.215], [0.26, 0.83, 0, 0.2, 0.17], [0.31, 0.85, 0, 0.1, 0.08]], fell, seg, 2.5);
    // Flecken liegen flach im Fell
    for (const [x, y, z, r, t] of [[-0.42, 0.93, 0.12, 0.15, 0.55], [0.13, 0.82, 0.14, 0.13, 0.7], [-0.36, 0.86, -0.13, 0.17, 0.62], [0.06, 0.9, -0.12, 0.13, 0.65]]) F.ball(x, y, z, r, fleck, { ...(lod ? winzig : rund), sz: t, sy: 0.95 });
    // Hals und Kopf, der Blick geht zum Betrachter
    rohr(F, [[0.2, 0.88, 0], [0.34, 1.0, 0.02], [0.44, 1.12, 0.05]], (t) => 0.165 - 0.03 * t, fell, lod ? 7 : 10);
    b.xf([0.48, 1.2, 0.08], [0.08, 0.3, 0], 1, () => {
      b.xf([0, 0, 0], [0, -Math.PI / 2, 0], 1, () => leib(F, [[-0.14, 0.03, 0, 0.06, 0.07], [-0.1, 0.03, 0, 0.14, 0.15], [0.02, 0.02, 0, 0.16, 0.16], [0.12, -0.03, 0, 0.13, 0.125], [0.2, -0.065, 0, 0.1, 0.11]], fell, seg, 2.3));
      b.xf([0, 0, 0], [0, -Math.PI / 2, 0], 1, () => leib(F, [[0.18, -0.07, 0, 0.1, 0.12], [0.25, -0.08, 0, 0.105, 0.135], [0.31, -0.085, 0, 0.09, 0.115], [0.34, -0.085, 0, 0.04, 0.06]], PAL.blossom[0], seg, 2.4));
      augen(F, lod, 0.095, 0.075, 0.13, 0.034);
      for (const s of [-1, 1]) {
        F.ball(s * 0.05, -0.06, 0.335, 0.018, PAL.rust, klein);
        F.rod([s * 0.13, 0.07, -0.02], [s * 0.3, 0.02, 0.02], 0.058, s > 0 ? fleck : fell, { r1: 0.02, seg: 7, caps: true });
        rohr(F, [[s * 0.07, 0.14, -0.03], [s * 0.13, 0.21, -0.03], [s * 0.13, 0.28, -0.01]], (t) => 0.034 - 0.022 * t, PAL.stone, 6);
      }
      F.ball(0.075, 0.1, 0.06, 0.085, fleck, { ...(lod ? winzig : rund), sz: 0.9 });
      rohr(F, [[-0.06, -0.125, 0.325], [0, -0.14, 0.335], [0.06, -0.125, 0.325]], 0.009, PAL.rust, 5);
      F.ball(0, 0.17, 0.02, 0.05, fleck, { ...klein, sy: 0.7 });
    });
    // Euter
    F.ball(-0.24, 0.55, 0, 0.13, PAL.blossom[0], { ...(lod ? winzig : rund), sy: 0.75 });
    // Schwanz mit Quaste
    rohr(F, [[-0.6, 0.92, 0], [-0.69, 0.84, 0.02], [-0.7, 0.62, 0.03]], 0.02, fell, 5);
    F.ball(-0.7, 0.56, 0.03, 0.045, fleck, { ...klein, sy: 1.6 });
    // vier Beine in vier Paar bunten Socken
    const paare = [[rot, weiss], [blau, senf], [senf, blau], [gruen, PAL.blossom[0]]];
    [[-0.46, 0.13], [-0.46, -0.13], [0.14, 0.12], [0.14, -0.12]].forEach(([x, z], i) => {
      F.rod([x, 0.34, z], [x, 0.7, z], 0.066, fell, { r1: 0.09, seg: 8 });
      const [c, d] = paare[i];
      if (lod) F.lathe(x, 0.13, z, [[0.07, 0], [0.075, 0.13], [0.079, 0.23], [0.092, 0.232], [0.092, 0.28]], [c, d, d, d], { seg: 7 });
      else F.lathe(x, 0.13, z, [[0.066, 0], [0.076, 0.03], [0.075, 0.08], [0.075, 0.13], [0.077, 0.18], [0.079, 0.23], [0.092, 0.232], [0.092, 0.28], [0.07, 0.282]], [c, c, d, c, d, d, d, d], { seg: 13 });
      F.ball(x + 0.035, 0.165, z, 0.07, c, { ...(lod ? winzig : rund), sx: 1.45, sy: 0.6 });
    });
  }, FIGUR);
  // das Schild hängt genau vor dem Euter: Hand weg
  const [x, y, z] = [-0.17, 0.56, 0.27];
  if (!lod) for (const s of [-1, 1]) rohr(F, [[x + s * 0.06, y + 0.13, z], [x + s * 0.06, 0.8, 0.246], [x + s * 0.055, 0.95, 0.2], [x + s * 0.05, 1.03, 0.09], [x + s * 0.05, 1.045, 0]], 0.008, holz, 5);
  F.rod([x, y, z - 0.012], [x, y, z + 0.012], 0.175, rot, { seg: lod ? 12 : 26, caps: true });
  F.disc(x, y, z + 0.018, 0.138, weiss, { seg: lod ? 12 : 26 });
  F.rbox(x, y - 0.075, z + 0.018, 0.085, 0.08, 0.016, 0.007, tinte);
  if (!lod) for (const [i, h] of [[-1.5, 0.075], [-0.5, 0.092], [0.5, 0.088], [1.5, 0.065]]) F.rod([x + i * 0.0215, y - 0.005, z + 0.026], [x + i * 0.024, y + h - 0.01, z + 0.026], 0.0095, tinte, stab);
  F.rod([x + 0.035, y - 0.05, z + 0.026], [x + 0.077, y + 0.008, z + 0.026], 0.011, tinte, stab);
  F.rod([x - 0.108, y + 0.108, z + 0.037], [x + 0.108, y - 0.108, z + 0.037], 0.013, rot, stab);
  return { w: 1.6, d: 0.9, h: 1.5, fleck: [1.5, 0.8] };
}

// Halsskov. Die Brücke über den Großen Belt ist so hoch, dass sogar ein Flugzeugträger darunter durchpasst.
function traegerbruecke(b) {
  const { F, lod } = b;
  const grau = PAL.steel;
  F.rbox(0, 0, 0, 1.68, 0.09, 1.24, 0.12, PAL.water, { prof: [[0, 0], [0, 0.07], [0.02, 0.09]] });
  const [T, H, D] = [0.44, 1.42, 0.68];
  const bz = -0.12;
  // zwei Pylone, je zwei Stiele mit Riegeln
  for (const s of [-1, 1]) {
    F.rbox(s * T, 0.08, bz, 0.24, 0.07, 0.46, 0.05, PAL.concrete);
    for (const z of [-1, 1]) F.frust(s * T, 0.14, bz + z * 0.13, 0.1, 0.09, 0.06, 0.06, H - 0.14, PAL.chalk);
    for (const y of [0.36, D + 0.3, H - 0.1]) F.box(s * T, y, bz, 0.05, 0.06, 0.24, PAL.chalk);
    // Ankerblock am Ufer
    F.rbox(s * 0.78, 0.08, bz, 0.12, D - 0.1, 0.24, 0.02, PAL.concrete);
  }
  // Fahrbahn mit Mittelstrich
  F.rbox(0, D - 0.025, bz, 1.7, 0.04, 0.21, 0.01, PAL.stone);
  F.box(0, D + 0.013, bz, 1.69, 0.008, 0.18, PAL.asphaltNeben);
  if (!lod) for (let i = -8; i <= 8; i++) F.box(i * 0.1, D + 0.02, bz, 0.05, 0.004, 0.01, weiss);
  // Tragseile, Hänger
  const seil = (x) => {
    const a = Math.abs(x);
    return a <= T ? D + 0.1 + (H - 0.04 - D - 0.1) * (a / T) ** 2 : H - 0.04 - (H - 0.08 - D) * ((a - T) / (0.8 - T)) ** 0.85;
  };
  for (const z of [-0.115, 0.115]) {
    for (const [von, bis, n] of [[-0.8, -T, 3], [-T, T, 7], [T, 0.8, 3]]) rohr(F, reihe(lod ? Math.ceil(n / 2) + 1 : n, (i) => {
      const x = von + ((bis - von) * i) / (lod ? Math.ceil(n / 2) : n - 1);
      return [x, seil(x), bz + z];
    }), 0.014, rot, 5);
    for (let x = -0.72; x < 0.73; x += lod ? 0.16 : 0.08) if (Math.abs(Math.abs(x) - T) > 0.03) F.rod([x, D, bz + z], [x, seil(x), bz + z], 0.005, weiss, { seg: 3 });
  }
  // Verkehr
  for (const [x, z, c] of [[-0.6, 0.045, blau], [-0.18, -0.045, senf], [0.12, 0.045, rot], [0.62, -0.045, gruen]]) {
    F.rbox(x, D + 0.022, bz + z, 0.09, 0.028, 0.045, 0.01, c);
    if (!lod) F.rbox(x - 0.005, D + 0.048, bz + z, 0.05, 0.02, 0.038, 0.008, PAL.glassDark);
  }
  // der Flugzeugträger fährt gerade durch, der Bug zeigt nach vorn
  b.xf([-0.06, 0.085, 0.02], [0, 0.32, 0], 1, () => {
    const deck = (k) => [[-0.09 * k, 0.6], [0.09 * k, 0.6], [0.15 * k, 0.4], [0.17 * k, -0.1], [0.15 * k, -0.56], [-0.15 * k, -0.56], [-0.2 * k, -0.2], [-0.2 * k, 0.12], [-0.13 * k, 0.4]];
    haut(F, [[0, 0.62, 0.93], [0.13, 0.8, 0.97], [0.2, 1, 1]].map(([y, k, l]) => deck(k).map(([x, z]) => [x * k, y, z * l])), PAL.asphalt);
    haut(F, [[0.2, 1], [0.225, 1]].map(([y, k]) => deck(k).map(([x, z]) => [x, y, z])), PAL.darkMetal);
    // Bugwelle
    for (const s of [-1, 1]) rohr(F, [[0, 0.012, 0.565], [s * 0.065, 0.012, 0.46], [s * 0.1, 0.01, 0.3], [s * 0.125, 0.01, 0.12]], (t) => 0.026 - 0.016 * t, weiss, 5);
    // Landebahn, Insel mit Mast
    b.xf([-0.045, 0.227, -0.04], [0, 0.13, 0], 1, () => {
      F.box(0, 0, 0, 0.012, 0.004, 0.98, weiss);
      for (const s of [-0.07, 0.07]) F.box(s, 0, -0.05, 0.007, 0.004, 0.8, senf);
    });
    F.rbox(0.115, 0.22, -0.05, 0.07, 0.11, 0.2, 0.015, grau);
    F.rbox(0.115, 0.325, -0.03, 0.09, 0.05, 0.12, 0.015, grau);
    F.box(0.115, 0.34, 0.032, 0.076, 0.02, 0.006, PAL.glassDark);
    F.rod([0.115, 0.37, -0.05], [0.115, 0.5, -0.05], 0.008, tinte, stab);
    F.rod([0.075, 0.44, -0.05], [0.155, 0.44, -0.05], 0.006, tinte, stab);
    // drei Flieger auf Deck
    for (const [x, z, w] of [[0.1, 0.27, 0.5], [0.1, -0.32, 0.5], [-0.12, 0.2, -0.2]]) b.xf([x, 0.245, z], [0, w, 0], 1, () => {
      F.rod([0, 0, -0.06], [0, 0, 0.07], 0.014, weiss, { r1: 0.003, seg: 5, caps: true });
      F.tri([-0.06, 0, -0.04], [0.06, 0, -0.04], [0, 0.002, 0.03], weiss, { beide: true });
      F.tri([0, 0.004, -0.06], [0, 0.004, -0.02], [0, 0.045, -0.065], rot, { beide: true });
      F.rod([0, -0.018, 0], [0, 0, 0], 0.006, tinte, { seg: 4 });
    });
  });
  // und ein U-Boot schaut auch vorbei
  leib(F, [[0.36, 0.09, 0.42, 0.01, 0.01], [0.41, 0.09, 0.42, 0.045, 0.05], [0.56, 0.09, 0.42, 0.055, 0.06], [0.7, 0.09, 0.42, 0.035, 0.04], [0.76, 0.09, 0.42, 0.008, 0.01]], PAL.signYellow, lod ? 6 : 12);
  F.rbox(0.53, 0.13, 0.42, 0.11, 0.075, 0.05, 0.022, PAL.signYellow);
  rohr(F, [[0.53, 0.19, 0.42], [0.53, 0.28, 0.42], [0.5, 0.295, 0.42]], 0.01, tinte, 5);
  return { w: 1.74, d: 1.28, h: 1.46, fleck: [1.6, 1.1] };
}

// Hellesylt. Neben dem tosenden Wasserfall steht das Waschbecken, aus dem ein einziger Tropfen fällt.
function sparwasserfall(b) {
  const { F, lod } = b;
  const k = lod ? winzig : rund;
  F.rbox(0, 0, 0, 1.64, 0.08, 1.04, 0.16, PAL.grass[1]);
  // Felswand aus geschichteten Blöcken, links und rechts vom Wasser höher
  const fels = [[-0.63, 0.06, -0.14, 0.36, 0.52, 0.56, 0.1], [-0.65, 0.56, -0.17, 0.32, 0.5, 0.48, -0.08], [-0.64, 1.04, -0.19, 0.3, 0.44, 0.42, 0.12], [-0.38, 0.06, -0.22, 0.46, 0.56, 0.48, 0.04], [-0.4, 0.6, -0.25, 0.42, 0.52, 0.42, -0.05], [-0.38, 1.1, -0.24, 0.42, 0.48, 0.44, 0],
   
    [-0.08, 0.06, -0.12, 0.34, 0.46, 0.58, -0.1], [-0.06, 0.5, -0.17, 0.3, 0.46, 0.5, 0.09], [-0.1, 0.94, -0.2, 0.27, 0.42, 0.42, -0.12], [-0.71, 0.06, 0.16, 0.2, 0.34, 0.28, 0.3], [0.08, 0.06, 0.1, 0.2, 0.26, 0.26, 0.5]];
  fels.forEach(([x, y, z, w, h, d, r], i) => b.xf([x, y, z], [0, r, 0], 1, () => F.rbox(0, 0, 0, w, h, d, 0.06, [1, 4, 7, 10].includes(i) ? PAL.stone : stein, { prof: lod ? [[0, 0], [0.03, h]] : [[0.02, 0], [0, h * 0.25], [0.012, h - 0.05], [0.05, h]], seg: lod ? 1 : 2 })));
  for (const [x, y, z, r] of [[-0.7, 1.46, -0.18, 0.13], [-0.1, 1.34, -0.2, 0.12], [-0.72, 0.4, 0.17, 0.09]]) F.ball(x, y, z, r, PAL.grass[1], { ...k, sy: 0.5, laub: true });
  for (const [x, y, z, h] of [[-0.74, 1.48, -0.24, 0.3], [-0.06, 1.35, -0.26, 0.26]]) {
    F.rod([x, y - 0.03, z], [x, y + 0.08, z], 0.018, holz, { seg: 5 });
    F.lathe(x, y + 0.04, z, [[0.09, 0], [0.045, h * 0.45], [0.066, h * 0.45], [0.001, h]], PAL.conifer[0], { seg: lod ? 6 : 10 });
  }
  // das Wasser: Bach über die Kante, breite Bahn, helle Strähnen
  const bahn = [[1.6, -0.34], [1.605, -0.1], [1.56, 0.0], [1.4, 0.05], [0.9, 0.1], [0.4, 0.15], [0.12, 0.2]];
  const breit = [0.09, 0.1, 0.11, 0.115, 0.13, 0.15, 0.17];
  haut(F, bahn.map(([y, z], i) => [[-1, 0], [-0.5, 0.025], [0.5, 0.025], [1, 0], [0.5, -0.05], [-0.5, -0.05]].map(([q, t]) => [-0.38 + q * breit[i], y + (i < 2 ? t : 0), z + (i < 2 ? 0 : t)])), PAL.skyHorizon);
  for (const [q, r, c, von] of [[-0.8, 0.014, weiss, 0], [-0.45, 0.01, PAL.glass, 1], [-0.2, 0.017, weiss, 0], [0.15, 0.009, PAL.glass, 2], [0.42, 0.015, weiss, 1], [0.78, 0.013, weiss, 0]]) {
    if (!lod || c === weiss) rohr(F, bahn.map(([y, z], i) => [-0.38 + (q + 0.07 * Math.sin(i * 2.1 + q * 9)) * breit[i], y + (i < 2 ? 0.022 : 0), z + (i < 2 ? 0 : 0.022)]).filter((_, i) => i >= von && (!lod || i % 3 === 0)), (t) => r * (0.7 + 0.9 * t), c, 5);
  }
  // Becken unten mit Gischt
  F.lathe(-0.36, 0.07, 0.26, [[0.36, 0], [0.34, 0.035]], PAL.water, { seg: lod ? 10 : 22, sz: 0.62 });
  for (const [x, y, z, r] of [[-0.5, 0.13, 0.24, 0.08], [-0.37, 0.14, 0.27, 0.1], [-0.24, 0.12, 0.25, 0.075], [-0.43, 0.1, 0.34, 0.055], [-0.29, 0.1, 0.35, 0.05]]) F.ball(x, y, z, r, weiss, { ...k, sy: 0.8 });
  for (const [x, z, r] of [[-0.72, 0.38, 0.07], [-0.05, 0.42, 0.06], [-0.6, 0.47, 0.05]]) F.ball(x, 0.09, z, r, stein, { ...k, sy: 0.8 });
  // rechts das Waschbecken auf seiner Säule
  const [bx, bz] = [0.48, 0.12];
  F.lathe(bx, 0.07, bz, [[0.13, 0], [0.12, 0.04], [0.07, 0.1], [0.065, 0.5], [0.11, 0.56]], weiss, { seg: lod ? 8 : 16 });
  F.lathe(bx, 0.6, bz, [[0.1, 0], [0.24, 0.06], [0.29, 0.15], [0.29, 0.18], [0.25, 0.18], [0.2, 0.09], [0.001, 0.06]], [weiss, weiss, weiss, weiss, PAL.skyHorizon, PAL.skyHorizon], { seg: lod ? 10 : 24, sz: 0.85 });
  F.rbox(bx, 0.7, bz - 0.24, 0.5, 0.08, 0.14, 0.03, weiss);
  rohr(F, [[bx, 0.76, bz - 0.23], [bx, 0.98, bz - 0.23], [bx, 1.03, bz - 0.15], [bx, 1.0, bz - 0.06], [bx, 0.94, bz - 0.05]], 0.024, chrom, 7);
  for (const s of [-1, 1]) {
    F.cyl(bx + s * 0.1, 0.78, bz - 0.23, 0.02, 0.02, 0.05, chrom, { seg: 7 });
    F.rod([bx + s * 0.1 - 0.035, 0.84, bz - 0.23], [bx + s * 0.1 + 0.035, 0.84, bz - 0.23], 0.014, s < 0 ? rot : blau, stab);
  }
  // ein Tropfen, mehr nicht
  F.rod([bx, 0.9, bz - 0.05], [bx, 0.945, bz - 0.05], 0.022, PAL.skyTop, { r1: 0.004, seg: 7, caps: true });
  F.ball(bx, 0.895, bz - 0.05, 0.023, PAL.skyTop, k);
  // Becher mit Zahnbürste
  F.lathe(bx + 0.19, 0.775, bz - 0.2, [[0.045, 0], [0.055, 0.12], [0.046, 0.12], [0.04, 0.02]], PAL.signYellow, { seg: lod ? 7 : 12 });
  F.rod([bx + 0.185, 0.8, bz - 0.2], [bx + 0.24, 1.16, bz - 0.17], 0.015, rot, { seg: 6, caps: true });
  b.xf([bx + 0.24, 1.15, bz - 0.17], [0, 0, -0.15], 1, () => {
    F.rbox(0, 0, 0, 0.032, 0.15, 0.03, 0.01, rot);
    for (let i = 0; i < 4; i++) F.box(-0.036, 0.015 + i * 0.034, 0, 0.045, 0.024, 0.028, i % 2 ? blau : weiss);
  });
  return { w: 1.7, d: 1.1, h: 1.84, fleck: [1.6, 1.0] };
}

/** Turnschuh, Spitze nach +z, aus ihm schaut eine Ringelsocke. */
function schuh(b, farbe, ton) {
  const { F, lod } = b;
  b.xf([0, 0, 0], [0, -Math.PI / 2, 0], 1, () => {
    leib(F, [[-0.13, 0.022, 0, 0.018, 0.045], [-0.1, 0.022, 0, 0.022, 0.058], [0.08, 0.022, 0, 0.022, 0.066], [0.15, 0.024, 0, 0.018, 0.05]], weiss, lod ? 6 : 12, 4);
    leib(F, [[-0.125, 0.08, 0, 0.05, 0.035], [-0.1, 0.085, 0, 0.065, 0.052], [-0.02, 0.075, 0, 0.062, 0.056], [0.06, 0.055, 0, 0.042, 0.057], [0.13, 0.045, 0, 0.022, 0.045], [0.145, 0.04, 0, 0.01, 0.03]], farbe, lod ? 6 : 12);
  });
  if (!lod) for (let i = 0; i < 3; i++) F.rod([-0.03, 0.128 - i * 0.012, 0.015 + i * 0.024], [0.03, 0.128 - i * 0.012, 0.015 + i * 0.024], 0.006, weiss, stab);
  F.lathe(0, 0.13, -0.06, [[0.04, 0], [0.043, 0.03], [0.043, 0.06], [0.045, 0.09], [0.05, 0.12], [0.03, 0.12]], [weiss, ton, weiss, ton, ton], { seg: lod ? 6 : 10 });
}

// Röttle. Füße in den See gehalten: Schuhe und Socken warten am Steg, das Thermometer ist unten zugefroren.
function eisfuesse(b) {
  const { F, lod } = b;
  const k = lod ? winzig : rund;
  // See mit verschneitem Rand
  F.lathe(0, 0, 0, [[0.82, 0], [0.8, 0.09], [0.72, 0.13], [0.715, 0.1]], weiss, { seg: lod ? 14 : 30, sz: 0.76, top: false });
  F.lathe(0, 0.09, 0, [[0.735, 0], [0.735, 0.025]], PAL.water, { seg: lod ? 14 : 30, sz: 0.76 });
  for (const [x, z, r] of [[-0.62, 0.3, 0.11], [-0.68, -0.1, 0.11], [0.36, -0.54, 0.12], [0.02, 0.57, 0.1], [0.6, 0.38, 0.1], [-0.42, 0.5, 0.09]]) F.ball(x, 0.09, z, r, weiss, { ...k, sx: 1.5, sy: 0.65 });
  // Eisschollen
  for (const [x, z, r, w] of [[0.22, 0.32, 0.17, 0.3], [-0.12, 0.42, 0.1, 1.1], [0.5, 0.12, 0.12, 2], [-0.5, 0.2, 0.09, 0.7]]) {
    const pts = reihe(7, (i) => {
      const a = (i / 7) * TAU + w;
      const q = r * (0.82 + 0.18 * Math.sin(i * 2.4 + w));
      return [x + q * Math.cos(a), z + q * 0.8 * Math.sin(a)];
    });
    haut(F, [[0.1, 1], [0.145, 1], [0.155, 0.88]].map(([y, q]) => pts.map(([px, pz]) => [x + (px - x) * q, y, z + (pz - z) * q])), PAL.skyHorizon);
  }
  // Steg aus Brettern, er kommt von hinten links
  b.xf([-0.3, 0, -0.2], [0, 0.22, 0], 1, () => {
    for (const x of [-0.17, 0.17]) for (const z of [-0.3, 0.24]) F.cyl(x, 0.05, z, 0.034, 0.034, z > 0 ? 0.36 : 0.26, holz, { seg: 7 });
    for (const x of [-0.13, 0.13]) F.box(x, 0.225, -0.05, 0.04, 0.05, 0.74, holz);
    for (let i = 0; i < 7; i++) F.rbox(i % 2 ? 0.008 : -0.006, 0.27, -0.375 + i * 0.112, 0.46, 0.032, 0.1, 0.008, hellholz);
    // nasse Fußspuren, sie laufen sehr schnell zurück
    if (!lod) for (const [i, s] of [[0, 1], [1, -1], [2, 1]]) {
      b.xf([0.085 + s * 0.035, 0.3035, 0.21 - i * 0.18], [0, 0.1 * s, 0], 1, () => {
        F.lathe(0, 0, 0, [[0.03, 0], [0.028, 0.002]], PAL.trunk, { seg: 8, sz: 1.8 });
        for (let j = 0; j < 4; j++) F.disc(-0.024 + j * 0.016, 0.002, -0.066 + Math.abs(j - 1) * 0.006, 0.008, PAL.trunk, { seg: 6, up: true });
      });
    }
    b.xf([-0.15, 0.3, 0.2], [0, -0.2, 0], 1.15, () => schuh(b, rot, blau));
    b.xf([-0.02, 0.3, 0.16], [0, 0.15, 0], 1.15, () => schuh(b, rot, blau));
  });
  // Thermometer: blaue Säule ganz unten, Schneehaube, Eiszapfen
  b.xf([0.4, 0, -0.2], [0, -0.18, -0.03], 1, () => {
    F.rbox(0, 0.06, -0.06, 0.1, 0.5, 0.06, 0.02, holz);
    F.rbox(0, 0.28, 0, 0.4, 1.12, 0.07, 0.03, PAL.signBlue);
    F.rbox(0, 0.32, 0.03, 0.33, 1.04, 0.02, 0.01, weiss);
    F.rod([-0.03, 0.52, 0.056], [-0.03, 1.27, 0.056], 0.036, PAL.skyHorizon, { seg: 9, caps: true });
    F.rod([-0.03, 0.44, 0.072], [-0.03, 0.62, 0.072], 0.028, blau, { seg: 9, caps: true });
    F.ball(-0.03, 0.44, 0.062, 0.078, blau, { ...k, sz: 0.7 });
    for (let i = 0; i < 9; i++) F.box(0.075, 0.6 + i * 0.075, 0.049, i % 2 ? 0.05 : 0.09, 0.014, 0.008, i < 5 ? blau : rot);
    leib(F, [[-0.23, 1.4, 0, 0.02, 0.04], [-0.16, 1.42, 0, 0.055, 0.075], [0.02, 1.43, 0, 0.07, 0.08], [0.17, 1.41, 0, 0.05, 0.07], [0.23, 1.395, 0, 0.02, 0.04]], weiss, lod ? 6 : 12);
    for (const [x, h] of [[-0.17, 0.14], [-0.11, 0.09], [0.02, 0.16], [0.1, 0.1], [0.165, 0.18]]) F.rod([x, 0.3, 0.02], [x, 0.3 - h, 0.02], 0.022, PAL.skyHorizon, { r1: 0.002, seg: 6, caps: true });
  });
  return { w: 1.7, d: 1.36, h: 1.52, fleck: [1.5, 1.1] };
}

// Stockholm. Eine Waffel mit Erdbeeren und Schokosoße, in extra groß.
function riesenwaffel(b) {
  const { F, lod } = b;
  const [teig, kante, soss] = [PAL.kuerbis[1], PAL.wood, PAL.walnut];
  F.lathe(0, 0, 0, [[0.4, 0], [0.42, 0.03], [0.74, 0.085], [0.73, 0.097], [0.7, 0.094], [0.63, 0.082], [0.44, 0.05], [0.001, 0.045]], [weiss, weiss, weiss, weiss, blau, weiss, weiss], { seg: lod ? 14 : 34, sz: 0.72 });
  b.xf([-0.08, 0.63, -0.02], [-0.16, 0, 0], 1, () => {
    // fünf Herzen im Kreis, wie das Waffeleisen sie backt
    const rand = (r) => reihe(lod ? 25 : 60, (i) => {
      const a = (i / (lod ? 25 : 60)) * TAU + Math.PI / 2;
      const w = ((i / (lod ? 25 : 60)) * 5) % 1;
      const q = r * (1 - 0.13 * Math.abs(Math.cos(w * Math.PI)) ** 5 - 0.055 * Math.abs(Math.sin(w * Math.PI)) ** 14);
      return [q * Math.cos(a), q * Math.sin(a)];
    });
    F.extrude(rand(0.6), -0.05, 0.05, kante);
    F.extrude(rand(0.575), 0.045, 0.06, teig);
    // Gitter: zwei Scharen von Stegen
    for (let i = -4; i <= 4; i++) {
      const p = i * 0.115;
      const h = Math.sqrt(0.535 * 0.535 - p * p) * 0.97;
      F.box(p, -h, 0.069, 0.026, 2 * h, 0.026, kante);
      F.box(0, p - 0.013, 0.066, 2 * h, 0.026, 0.026, kante);
      if (lod) continue;
      F.box(p, -h, -0.054, 0.026, 2 * h, 0.02, teig);
      F.box(0, p - 0.013, -0.057, 2 * h, 0.026, 0.02, teig);
    }
    // die Fugen zwischen den Herzen
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + Math.PI / 2;
      F.rod([0.06 * Math.cos(a), 0.06 * Math.sin(a), 0.066], [0.5 * Math.cos(a), 0.5 * Math.sin(a), 0.066], 0.02, kante, stab);
    }
    // Schokosoße läuft von oben herunter
    const guss = [[-0.42, 0.24], [-0.4, 0.31], [-0.33, 0.4], [-0.24, 0.47], [-0.12, 0.52], [0, 0.54], [0.12, 0.52], [0.24, 0.47], [0.33, 0.4], [0.4, 0.31], [0.42, 0.24], [0.33, 0.17], [0.2, 0.15], [0.05, 0.12], [-0.1, 0.13], [-0.25, 0.15]];
    F.extrude(guss, 0.07, 0.105, soss);
    for (const [x, y, u, q] of [[0.37, 0.27, 0.12, 0.042], [0.25, 0.2, 0.02, 0.05], [0.12, 0.2, -0.16, 0.045], [-0.03, 0.2, -0.28, 0.05], [-0.16, 0.2, -0.02, 0.046], [-0.27, 0.2, 0.0, 0.04], [-0.38, 0.26, 0.1, 0.04]]) {
      F.rod([x, y, 0.074], [x, u, 0.074], q * 0.8, soss, { r1: q, seg: 7, caps: true });
      F.ball(x, u, 0.074, q, soss, { ...(lod ? klein : rund), sy: 1.15 });
    }
    // Sahne und Erdbeeren
    for (const [x, y] of [[-0.2, 0.33], [0.05, 0.36], [0.26, 0.31]]) b.xf([x, y, 0.09], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.1, 0], [0.115, 0.03], [0.08, 0.05], [0.085, 0.075], [0.045, 0.1], [0.001, 0.14]], weiss, { seg: lod ? 7 : 14, crease: -1 }));
    for (const [x, y, z, w] of [[-0.08, 0.24, 0.13, 0.3], [0.17, 0.22, 0.13, -0.4], [-0.3, 0.2, 0.12, 0.8], [0.02, 0.45, 0.14, 0.1], [0.3, 0.02, 0.1, -0.2], [-0.12, -0.24, 0.1, 0.5]]) b.xf([x, y, z], [0.5, 0, w], 1, () => {
      F.lathe(0, -0.075, 0, [[0.001, 0], [0.035, 0.03], [0.062, 0.085], [0.058, 0.115], [0.03, 0.13]], rot, { seg: lod ? 6 : 12, crease: -1 });
      F.lathe(0, 0.045, 0, [[0.066, 0], [0.02, 0.02], [0.012, 0.045]], gruen, { seg: 5, facet: true });
      if (!lod) for (const [a, h, r] of [[0.2, 0.05, 0.05], [-0.5, 0.075, 0.06], [0.75, 0.085, 0.062], [0.1, 0.1, 0.062]]) F.ball(r * Math.sin(a), h - 0.075, r * Math.cos(a), 0.007, PAL.brass, klein);
    });
  });
  // eine Gabel steckt schon bereit
  b.xf([0.6, 0.06, 0.12], [0, -0.35, -0.12], 1, () => {
    F.rod([0, 0, 0], [0, 0.62, 0], 0.03, chrom, { r1: 0.018, seg: 7, caps: true });
    F.rbox(0, 0.6, 0, 0.17, 0.12, 0.03, 0.012, chrom);
    for (const x of [-0.068, -0.023, 0.023, 0.068]) F.rod([x, 0.71, 0], [x, 0.92, 0.012], 0.015, chrom, { r1: 0.008, seg: 5, caps: true });
  });
  return { w: 1.6, d: 1.1, h: 1.24, fleck: [1.4, 1.0] };
}

// Turku. Zwei Feuerlöscher am leeren Stand, und süßer geht es nicht.
function loeschpaar(b) {
  const { F, lod } = b;
  const k = lod ? winzig : rund;
  // ein Herz als Fußmatte
  const herz = (m) => reihe(lod ? 16 : 36, (i) => {
    const a = (i / (lod ? 16 : 36)) * TAU;
    return [m * Math.sin(a) ** 3, m * (0.8125 * Math.cos(a) - 0.3125 * Math.cos(2 * a) - 0.125 * Math.cos(3 * a) - 0.0625 * Math.cos(4 * a)) + 0.06];
  });
  b.xf([0, 0, -0.05], [-Math.PI / 2, 0, 0], 1, () => {
    F.extrude(herz(0.72), 0, 0.045, PAL.blossom[0]);
    F.extrude(herz(0.63), 0.04, 0.06, PAL.wall[5]);
  });
  const einer = (g, neig, seite) => b.xf([seite * 0.27, 0.058, -0.12 + 0.05 * seite], [0, -seite * 0.22, neig], g, () => {
    const seg = lod ? 9 : 22;
    F.lathe(0, 0, 0, [[0.19, 0], [0.205, 0.015], [0.205, 0.05], [0.195, 0.06]], tinte, { seg });
    F.lathe(0, 0.05, 0, [[0.2, 0], [0.212, 0.03], [0.212, 0.66], [0.19, 0.75], [0.13, 0.82], [0.06, 0.86]], rot, { seg, crease: -1 });
    // Ventil, Griffe, Manometer
    F.cyl(0, 0.89, 0, 0.055, 0.05, 0.09, PAL.brass, { seg: lod ? 7 : 12 });
    F.rbox(0, 0.97, 0.02, 0.07, 0.05, 0.16, 0.015, tinte);
    b.xf([0, 1.0, -0.05], [-0.18, 0, 0], 1, () => F.rbox(0, 0, 0.14, 0.06, 0.028, 0.34, 0.013, tinte));
    b.xf([0, 1.02, -0.05], [-0.5, 0, 0], 1, () => F.rbox(0, 0, 0.13, 0.05, 0.024, 0.32, 0.012, rot));
    if (!lod) ring(F, seite * -0.055, 1.04, 0.07, 0.03, 0.007, PAL.signYellow, 7);
    // Gesicht auf dem hellen Feld
    F.lathe(0, 0.27, 0, [[0.2125, 0], [0.2165, 0.004], [0.2165, 0.33], [0.2125, 0.334]], PAL.chalk, { seg: lod ? 5 : 11, a0: -0.85, a1: 0.85, top: false });
    b.xf([0, 0.47, 0.19], [0, 0, 0], 1, () => {
      augen(F, lod, 0.072, 0.02, 0.018, 0.034);
      for (const s of [-1, 1]) kuppe(b, s * 0.12, -0.045, -0.014, 0.03, PAL.blossom[0], { tief: 0.6 });
      rohr(F, [[-0.045, -0.045, 0.024], [0, -0.072, 0.03], [0.045, -0.045, 0.024]], 0.01, tinte, 5);
    });
    // der Schlauch als Arm, die Tülle zeigt zum anderen
    rohr(F, [[seite * 0.05, 0.93, 0], [seite * 0.24, 0.92, 0.02], [seite * 0.3, 0.7, 0.05], [seite * 0.27, 0.42, 0.1], [seite * 0.235, 0.27, 0.13]], 0.024, tinte, 6);
    F.rod([seite * 0.24, 0.29, 0.125], [seite * 0.205, 0.13, 0.16], 0.026, tinte, { r1: 0.05, seg: lod ? 6 : 10, caps: true });
  });
  einer(1.12, -0.09, -1);
  einer(0.92, 0.11, 1);
  // Schleife für den einen, Blume für den anderen
  b.xf([-0.24, 1.02, -0.02], [0, 0.2, -0.09], 1, () => {
    for (const s of [-1, 1]) F.rod([0, 0, 0.12], [s * 0.1, 0.012, 0.12], 0.012, blau, { r1: 0.05, seg: lod ? 5 : 8, caps: true });
    F.ball(0, 0, 0.125, 0.026, PAL.signBlue, k);
  });
  F.bluete([0.17, 0.98, 0.0], [-0.2, 0.55, 0.81], 0.075, PAL.blossom[1]);
  // kleine Herzen auf Stielen
  for (const [x, z, h, m] of [[0.0, 0.2, 0.34, 0.07], [-0.12, 0.3, 0.22, 0.05], [0.13, 0.29, 0.24, 0.055]]) {
    F.rod([x, 0.05, z], [x, h, z], 0.008, gruen, { seg: 5 });
    b.xf([x, h + m * 0.9, z - 0.012], [0, 0, 0], 1, () => F.extrude(herz(m).map(([p, q]) => [p, q - 0.06]), 0, 0.026, PAL.awning[0]));
  }
  return { w: 1.5, d: 1.36, h: 1.38, fleck: [1.3, 1.0] };
}

// Greifswald. Die Brücke ist nur für Anwohner. Wer schnell hinterherfährt, den hebt der Poller hoch.
function pollerlift(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.06, 0.92, 0.04, PAL.asphaltNeben);
  for (const s of [-1, 1]) F.rbox(0, 0.055, s * 0.42, 1.64, 0.05, 0.07, 0.015, PAL.curb);
  for (const x of [-0.66, 0.66]) F.box(x, 0.058, 0, 0.2, 0.008, 0.035, weiss);
  // der Poller, frisch ausgefahren
  F.lathe(0.02, 0.055, 0, [[0.2, 0], [0.2, 0.014], [0.115, 0.018]], chrom, { seg: lod ? 10 : 22 });
  F.lathe(0.02, 0.06, 0, [[0.1, 0], [0.1, 0.12], [0.1, 0.2], [0.1, 0.33], [0.1, 0.41], [0.1, 0.55], [0.085, 0.57]], [PAL.darkMetal, weiss, rot, weiss, rot, PAL.darkMetal], { seg: lod ? 9 : 20 });
  if (!lod) for (let i = 0; i < 6; i++) F.ball(0.02 + 0.158 * Math.cos(i * 1.047 + 0.4), 0.072, 0.158 * Math.sin(i * 1.047 + 0.4), 0.013, tinte, klein);
  // obendrauf der fremde Wagen, die Schnauze hängt herunter
  b.xf([-0.02, 0.52, 0], [0, 0.0, -0.2], 1.36, () => wagen(b, blau, true));
  // ein Rad liegt schon auf der Straße
  b.xf([0.6, 0.063, 0.27], [0, 0.4, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.05, 0], [0.09, 0.006], [0.095, 0.02], [0.08, 0.034], [0.035, 0.03]], chrom, { seg: lod ? 8 : 16 });
    F.ball(0, 0.03, 0, 0.025, PAL.darkMetal, klein);
  });
  // die Ampel steht auf Rot
  F.cyl(-0.7, 0.1, -0.4, 0.03, 0.03, 0.86, PAL.darkMetal, { seg: 7 });
  F.rbox(-0.7, 0.94, -0.4, 0.17, 0.42, 0.12, 0.04, tinte);
  for (const [y, c] of [[1.27, rot], [1.03, PAL.fir]]) {
    F.rod([-0.7, y, -0.35], [-0.7, y, -0.322], 0.064, PAL.darkMetal, { seg: lod ? 8 : 14, caps: true });
    (c === rot ? L : F).ball(-0.7, y, -0.322, 0.05, c, { ...(lod ? winzig : rund), sz: 0.45, ...(c === rot ? schein : {}) });
  }
  return { w: 1.7, d: 0.98, h: 1.4, fleck: [1.6, 0.9] };
}

// Wurster Nordseeküste. Der Pfandsack ist breiter als die Tür vom Supermarkt.
function pfandsack(b) {
  const { F, L, lod } = b;
  const glas = PAL.skyHorizon;
  F.rbox(0, 0, -0.1, 1.68, 0.05, 1.0, 0.04, PAL.concrete);
  F.rbox(0, 0.045, 0.02, 0.8, 0.014, 0.5, 0.03, PAL.darkMetal);
  // Eingang: Pfosten, Sturz mit Markise, zwei offene Schiebetüren
  for (const x of [-0.79, 0.79]) F.rbox(x, 0.04, -0.34, 0.09, 1.42, 0.16, 0.02, PAL.awning[2]);
  F.rbox(0, 1.44, -0.34, 1.68, 0.2, 0.2, 0.03, PAL.awning[2]);
  F.box(0, 1.5, -0.236, 1.5, 0.07, 0.012, weiss);
  for (const s of [-1, 1]) for (const [t, z] of [[0.575, -0.36], [0.5, -0.31]]) {
    F.box(s * t, 0.05, z, 0.34, 1.38, 0.012, glas);
    for (const x of [-0.17, 0.17]) F.box(s * t + x, 0.05, z, 0.03, 1.385, 0.03, chrom);
    for (const y of [0.05, 1.4]) F.box(s * t, y, z, 0.32, 0.035, 0.028, chrom);
  }
  F.box(0, 0.06, -0.41, 1.5, 1.38, 0.012, PAL.haze);
  // von hinten der Automat: ein kleines rundes Loch für eine Flasche nach der anderen
  F.rbox(0, 0.05, -0.465, 0.86, 1.3, 0.1, 0.03, PAL.stone);
  F.rbox(0, 0.76, -0.52, 0.7, 0.44, 0.03, 0.02, PAL.signBlue);
  F.rod([0, 0.97, -0.53], [0, 0.97, -0.56], 0.13, weiss, { seg: lod ? 9 : 20, caps: true });
  F.rod([0, 0.97, -0.555], [0, 0.97, -0.566], 0.095, tinte, { seg: lod ? 9 : 20, caps: true });
  F.rbox(0, 0.5, -0.53, 0.3, 0.07, 0.06, 0.02, tinte);
  L.ball(0.26, 1.1, -0.538, 0.026, gruen, { ...klein, ...schein });
  // der Sack: innen Folie, außen Flaschen und Dosen, ein Netz hält alles zusammen
  const [cy, cz, rx, ry, rz] = [0.6, 0.06, 0.6, 0.54, 0.44];
  const huelle = (a, h, q = 1) => {
    // oben schmaler, unten sackt er breit auf
    const c = Math.sqrt(Math.max(0, 1 - h * h)) ** 0.8 * (h > 0 ? 1 - 0.24 * h : 1);
    return [rx * q * c * Math.sin(a), cy + ry * q * h, cz + rz * q * c * Math.cos(a)];
  };
  haut(F, [-0.98, -0.8, -0.45, 0, 0.45, 0.8, 0.98].map((h) => reihe(lod ? 9 : 16, (i) => huelle((i / (lod ? 9 : 16)) * TAU, h, 0.86))), PAL.skyHorizon);
  const farben = [gruen, PAL.skyTop, PAL.orange, weiss, PAL.timber, rot, PAL.skyHorizon, senf];
  const n = lod ? 15 : 40;
  for (let i = 0; i < n; i++) {
    const h = 0.93 - (1.8 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const p = huelle(a, h, 0.83);
    if (p[2] < cz - 0.2) continue; // dahinter steht die Tür
    const dose = i % 4 === 3;
    b.xf(p, [0.5 * Math.sin(i * 1.7), a, 1.2 * Math.sin(i * 2.3) + 0.3], lod ? 1.7 : 1.4, () => {
      const c = farben[i % 8];
      if (dose) F.lathe(0, -0.075, 0, [[0.045, 0], [0.056, 0.012], [0.056, 0.13], [0.045, 0.145]], [chrom, c, chrom], { seg: lod ? 5 : 8, bottom: true });
      else F.lathe(0, -0.12, 0, [[0.045, 0], [0.055, 0.012], [0.055, 0.14], [0.021, 0.2], [0.021, 0.25]], [c, c, c, i % 3 ? weiss : rot], { seg: lod ? 5 : 7, bottom: true, crease: -1 });
    });
  }
  // Netz: Längs- und Querseile, oben zusammengebunden
  const m = lod ? 5 : 8;
  for (let i = 0; i < m; i++) if (Math.cos((i / m) * TAU + 0.2) > -0.6) rohr(F, (lod ? [-0.9, 0, 0.9] : [-0.97, -0.6, 0, 0.6, 0.97]).map((h) => huelle((i / m) * TAU + 0.2, h, 1.03)), 0.008, PAL.signBlue, 4);
  if (!lod) for (const h of [-0.35, 0.35]) rohr(F, reihe(9, (i) => huelle((i / 8) * TAU, h, 1.03)), 0.008, PAL.signBlue, 4);
  F.lathe(0, cy + ry - 0.03, cz, [[0.15, 0], [0.06, 0.07], [0.055, 0.11], [0.12, 0.2], [0.14, 0.25], [0.05, 0.22]], PAL.skyHorizon, { seg: lod ? 7 : 14 });
  F.lathe(0, cy + ry + 0.045, cz, [[0.062, 0], [0.072, 0.012], [0.072, 0.03], [0.062, 0.042]], PAL.signBlue, { seg: lod ? 7 : 12 });
  // ein paar sind schon herausgefallen
  for (const [x, z, w, c] of [[-0.62, 0.3, 0.5, gruen], [0.66, 0.24, 2.2, PAL.orange]]) b.xf([x, 0.105, z], [Math.PI / 2, 0, w], 1, () => F.lathe(0, -0.12, 0, [[0.045, 0], [0.055, 0.012], [0.055, 0.14], [0.02, 0.2], [0.02, 0.225], [0.026, 0.226], [0.026, 0.25]], [c, c, c, c, weiss, weiss], { seg: lod ? 5 : 9, bottom: true, crease: -1 }));
  // Bewegungsmelder über der Tür
  L.ball(0, 1.47, -0.225, 0.026, rot, { ...klein, ...schein });
  return { w: 1.72, d: 1.22, h: 1.66, fleck: [1.6, 1.0] };
}

// Kuopio. Die Sirene auf dem Dach schlägt Alarm, der Elch steht trotzdem neben der Tür.
function elchsirene(b) {
  const { F, L, lod } = b;
  const k = lod ? winzig : rund;
  F.rbox(0, 0, 0, 1.66, 0.07, 1.06, 0.18, PAL.grass[1]);
  // rotes Holzhaus mit weißen Ecken
  const [hx, hz, w, d, h] = [-0.4, -0.14, 0.74, 0.62, 0.66];
  F.box(hx, 0.05, hz, w, h, d, PAL.rust);
  F.box(hx, 0.05, hz, w + 0.03, 0.08, d + 0.03, stein);
  for (const s of [-1, 1]) for (const t of [-1, 1]) F.box(hx + s * (w / 2 - 0.015), 0.13, hz + t * (d / 2 - 0.015), 0.06, h - 0.09, 0.06, weiss);
  if (!lod) for (let i = 0; i < 6; i++) F.box(hx, 0.2 + i * 0.085, hz + d / 2 + 0.002, w - 0.08, 0.008, 0.008, PAL.trunk);
  F.extrude([[hx - w / 2, 0.05 + h], [hx + w / 2, 0.05 + h], [hx, 1.04]], hz - d / 2, hz + d / 2, PAL.rust);
  for (const s of [-1, 1]) {
    const [l, a] = [0.535, 0.735];
    b.xf([hx, 1.075, hz], [0, 0, -s * a], 1, () => F.rbox((s * l) / 2, -0.055, 0, l, 0.05, d + 0.14, 0.02, PAL.darkMetal));
    b.xf([hx, 1.075, hz], [0, 0, -s * a], 1, () => F.box((s * l) / 2, -0.06, d / 2 + 0.074, l, 0.06, 0.02, weiss));
  }
  // Tür und ein helles Fenster
  F.box(hx - 0.17, 0.12, hz + d / 2 + 0.012, 0.22, 0.44, 0.03, weiss);
  F.box(hx - 0.17, 0.12, hz + d / 2 + 0.02, 0.17, 0.41, 0.03, PAL.door[2]);
  F.ball(hx - 0.115, 0.32, hz + d / 2 + 0.04, 0.014, PAL.brass, klein);
  F.box(hx + 0.15, 0.31, hz + d / 2 + 0.012, 0.25, 0.25, 0.03, weiss);
  L.box(hx + 0.15, 0.335, hz + d / 2 + 0.02, 0.2, 0.2, 0.026, PAL.brass, schein);
  F.box(hx + 0.15, 0.335, hz + d / 2 + 0.024, 0.016, 0.2, 0.028, weiss);
  F.box(hx + 0.15, 0.427, hz + d / 2 + 0.023, 0.2, 0.016, 0.028, weiss);
  // die Sirene: Rundumlicht und zwei Trichter
  F.rod([hx, 1.0, hz + 0.08], [hx, 1.3, hz + 0.08], 0.022, chrom, { seg: 7, caps: true });
  for (const s of [-1, 1]) {
    F.rod([hx + s * 0.02, 1.2, hz + 0.08], [hx + s * 0.13, 1.2, hz + 0.12], 0.022, PAL.signYellow, { r1: 0.035, seg: 8, caps: true });
    F.rod([hx + s * 0.13, 1.2, hz + 0.12], [hx + s * 0.25, 1.2, hz + 0.165], 0.035, PAL.signYellow, { r1: 0.095, seg: lod ? 8 : 14, caps: true });
    F.rod([hx + s * 0.24, 1.2, hz + 0.161], [hx + s * 0.256, 1.2, hz + 0.167], 0.08, tinte, { seg: lod ? 8 : 14, caps: true });
  }
  F.cyl(hx, 1.29, hz + 0.08, 0.075, 0.075, 0.035, tinte, { seg: lod ? 8 : 14 });
  L.lathe(hx, 1.325, hz + 0.08, [[0.062, 0], [0.062, 0.07], [0.045, 0.11], [0.001, 0.125]], PAL.orange, { seg: lod ? 8 : 14, crease: -1, flat: true });
  // der Elch, halb hinter dem Haus hervor
  const [fell, hell] = [PAL.timber, PAL.rindePalme[0]];
  b.organisch(() => {
    b.xf([0.35, 0.06, -0.05], [0, -1.28, 0], 1, () => {
      leib(F, [[-0.46, 0.66, 0, 0.06, 0.05], [-0.43, 0.66, 0, 0.15, 0.12], [-0.28, 0.66, 0, 0.19, 0.165], [-0.05, 0.68, 0, 0.2, 0.17], [0.1, 0.73, 0, 0.23, 0.165], [0.2, 0.76, 0, 0.18, 0.13], [0.25, 0.78, 0, 0.09, 0.07]], fell, lod ? 8 : 16);
      for (const [x, z] of [[-0.36, 0.09], [-0.34, -0.09], [0.1, 0.09], [0.12, -0.09]]) {
        F.rod([x, 0.62, z], [x, 0.3, z], 0.068, fell, { r1: 0.04, seg: 7, caps: true });
        F.rod([x, 0.32, z], [x, 0.05, z], 0.036, hell, { r1: 0.034, seg: 7, caps: true });
        F.cyl(x + 0.01, 0, z, 0.052, 0.042, 0.07, tinte, { seg: 7 });
      }
      rohr(F, [[0.14, 0.82, 0], [0.26, 0.9, 0], [0.34, 0.98, 0]], (t) => 0.14 - 0.02 * t, fell, lod ? 7 : 9);
      // Kopf mit langer, dicker Nase
      b.xf([0.36, 1.03, 0], [0, 0.2, 0], 1, () => {
        leib(F, [[-0.1, 0.02, 0, 0.05, 0.05], [-0.06, 0.02, 0, 0.11, 0.1], [0.06, 0.0, 0, 0.115, 0.1], [0.2, -0.05, 0, 0.085, 0.075]], fell, lod ? 8 : 14);
        leib(F, [[0.17, -0.045, 0, 0.082, 0.074], [0.27, -0.09, 0, 0.1, 0.092], [0.35, -0.115, 0, 0.095, 0.09], [0.4, -0.125, 0, 0.045, 0.05]], hell, lod ? 8 : 14);
        F.rod([0.05, -0.1, 0], [0.06, -0.27, 0], 0.035, fell, { r1: 0.008, seg: 6, caps: true });
        for (const s of [-1, 1]) {
          F.ball(0.115, 0.04, s * 0.082, 0.028, tinte, k);
          if (!lod) F.ball(0.137, 0.054, s * 0.092, 0.009, weiss, klein);
          F.ball(0.385, -0.1, s * 0.04, 0.014, tinte, klein);
          F.rod([-0.03, 0.09, s * 0.07], [-0.06, 0.14, s * 0.22], 0.036, fell, { r1: 0.012, seg: 6, caps: true });
          // Schaufelgeweih
          rohr(F, [[0, 0.1, s * 0.05], [0, 0.17, s * 0.15], [0, 0.2, s * 0.24]], 0.022, PAL.stone, 6);
          b.xf([0, 0.2, s * 0.2], [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0], 1, () => {
            F.extrude([[0, -0.03], [0.09, -0.05], [0.2, -0.01], [0.27, 0.05], [0.24, 0.08], [0.25, 0.16], [0.195, 0.12], [0.17, 0.21], [0.13, 0.13], [0.08, 0.2], [0.06, 0.1], [0, 0.08], [-0.02, 0.02]], -0.016, 0.016, PAL.stone);
          });
        }
      });
    });
  }, FIGUR);
  // Tannen am Rand
  for (const [x, z, q] of [[-0.02, -0.4, 0.62], [0.72, -0.4, 0.46]]) {
    F.rod([x, 0.05, z], [x, 0.18, z], 0.028, holz, { seg: 5 });
    F.lathe(x, 0.14, z, [[0.13, 0], [0.07, q * 0.35], [0.1, q * 0.35], [0.045, q * 0.68], [0.07, q * 0.68], [0.001, q]], PAL.conifer[0], { seg: lod ? 6 : 10 });
  }
  return { w: 1.76, d: 1.36, h: 1.56, fleck: [1.6, 1.0] };
}

// Jämsän seutukunta. Das Schneemobil fährt los wie eine Rakete, die Ski bleiben stecken.
function schneemobil(b) {
  const { F, L, lod } = b;
  const k = lod ? winzig : rund;
  const seg = lod ? 8 : 18;
  F.lathe(0, 0, 0, [[0.82, 0], [0.79, 0.05], [0.6, 0.09], [0.001, 0.12]], weiss, { seg: lod ? 14 : 30, sz: 0.66, crease: -1 });
  leib(F, [[-0.8, 0.07, 0.02, 0.03, 0.1], [-0.68, 0.1, 0.02, 0.1, 0.2], [-0.45, 0.1, 0.02, 0.09, 0.22], [-0.2, 0.08, 0.02, 0.05, 0.16]], weiss, lod ? 7 : 12);
  b.xf([0.06, 0.18, 0.06], [0, 0.18, 0.14], 1, () => {
    // Raupe
    leib(F, [[-0.62, 0.05, 0, 0.05, 0.12], [-0.58, 0.06, 0, 0.095, 0.13], [-0.1, 0.03, 0, 0.09, 0.13], [0.08, 0.05, 0, 0.05, 0.12]], tinte, lod ? 8 : 14, 3.6);
    for (const x of [-0.5, -0.31, -0.12]) F.rod([x, 0.045, -0.142], [x, 0.045, 0.142], 0.055, PAL.darkMetal, { seg: lod ? 6 : 12, caps: true });
    // Rumpf, Haube, Sitzbank
    leib(F, [[-0.6, 0.2, 0, 0.03, 0.11], [-0.5, 0.2, 0, 0.055, 0.15], [-0.1, 0.19, 0, 0.075, 0.17], [0.15, 0.2, 0, 0.12, 0.19], [0.36, 0.18, 0, 0.11, 0.18], [0.52, 0.13, 0, 0.06, 0.12], [0.56, 0.12, 0, 0.025, 0.06]], rot, seg, 2.8);
    leib(F, [[-0.56, 0.29, 0, 0.03, 0.06], [-0.5, 0.31, 0, 0.055, 0.09], [-0.2, 0.29, 0, 0.055, 0.095], [-0.02, 0.32, 0, 0.05, 0.08], [0.02, 0.32, 0, 0.02, 0.04]], tinte, seg, 3);
    leib(F, [[-0.42, 0.195, 0, 0.018, 0.155], [-0.1, 0.19, 0, 0.018, 0.178], [0.2, 0.2, 0, 0.018, 0.196], [0.36, 0.19, 0, 0.018, 0.186], [0.47, 0.16, 0, 0.014, 0.15]], weiss, seg, 5);
    // Scheibe und Lenker
    vier(F, [0.2, 0.3, -0.15], [0.2, 0.3, 0.15], [0.06, 0.52, 0.12], [0.06, 0.52, -0.12], PAL.skyHorizon);
    F.rod([0.06, 0.52, -0.12], [0.06, 0.52, 0.12], 0.01, tinte, stab);
    F.rod([0.08, 0.28, 0], [0.0, 0.46, 0], 0.02, tinte, stab);
    F.rod([-0.01, 0.45, -0.2], [-0.01, 0.45, 0.2], 0.013, chrom, stab);
    for (const s of [-1, 1]) {
      F.rod([-0.01, 0.45, s * 0.13], [-0.03, 0.45, s * 0.23], 0.022, tinte, { seg: 6, caps: true });
      L.ball(0.485, 0.18, s * 0.085, 0.036, PAL.brass, { ...klein, flat: true });
      // vorn zwei Kufen an schrägen Beinen
      F.rod([0.3, 0.14, s * 0.12], [0.36, -0.06, s * 0.24], 0.02, chrom, { seg: 6, caps: true });
      const z = s * 0.25;
      haut(F, [[0.08, -0.1], [0.2, -0.105], [0.45, -0.1], [0.58, -0.06], [0.65, 0.01]].map(([x, y]) => [[x, y, z - 0.045], [x, y, z + 0.045], [x - 0.004, y + 0.022, z + 0.045], [x - 0.004, y + 0.022, z - 0.045]]), PAL.signYellow);
    }
    F.ball(-0.585, 0.21, 0, 0.03, PAL.orange, { ...klein, sz: 2 });
  });
  // die Fontäne hinter der Raupe
  for (const [x, y, z, r] of [[-0.62, 0.24, 0.1, 0.1], [-0.7, 0.36, 0.0, 0.085], [-0.72, 0.3, 0.18, 0.07], [-0.77, 0.46, 0.1, 0.06], [-0.64, 0.4, 0.14, 0.055], [-0.78, 0.55, 0.02, 0.04]]) F.ball(x, y, z, r, weiss, k);
  // zwei Ski und zwei Stöcke stecken im Schnee
  for (const [x, z, w, dy] of [[0.36, -0.36, 0.08, 0], [0.5, -0.34, -0.1, 0.3]]) b.xf([x, 0.03, z], [0.05, dy, w], 1, () => {
    haut(F, [[0, 0], [0.9, 0], [1.05, 0.015], [1.15, 0.06], [1.19, 0.1]].map(([y, t], i) => [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([q, u]) => [q * (i > 3 ? 0.022 : 0.042), y, t + u * 0.018])), blau);
    F.rbox(0, 0.48, 0.03, 0.06, 0.2, 0.04, 0.012, tinte);
    F.box(0, 0.83, 0.0185, 0.05, 0.09, 0.004, senf);
  });
  for (const [x, z, w] of [[0.2, -0.38, 0.16], [0.66, -0.26, -0.14]]) b.xf([x, 0.04, z], [0.04, 0, w], 1, () => {
    F.rod([0, 0, 0], [0, 0.86, 0], 0.011, chrom, stab);
    F.rod([0, 0.8, 0], [0, 0.95, 0], 0.021, tinte, { seg: 6, caps: true });
    F.lathe(0, 0.1, 0, [[0.05, 0], [0.05, 0.012]], rot, { seg: lod ? 6 : 10, bottom: true });
  });
  return { w: 1.72, d: 1.12, h: 1.26, fleck: [1.6, 1.0] };
}

export const ortsstueckeNorden = {
  fastvierburger, kopfschild, trollnase, qrgemaelde, donnerstagkalender, blubberhai, kabelziege, piepfaehre, gruebelverbot, schneekamera,
  sockenkuh, traegerbruecke, sparwasserfall, eisfuesse, riesenwaffel, loeschpaar, pollerlift, pfandsack, elchsirene, schneemobil,
};
