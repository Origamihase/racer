// Zweite Reihe der kleinen Stücke am Platz (Lesung ab Paket 106). Aufbau wie in ortsstuecke.js: Ursprung auf dem
// Pflaster, Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { LEUCHTGRUEN, rohr, ring, vier, ohr, brett, weicheBahn, pinselzahl } from './feinbau.js';

const tinte = PAL.ink;
const creme = PAL.haze;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const meer = 0x108683;
const blatt = PAL.crown[1];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = 0xde925d;
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5 };

// Ziffern aus einzelnen Balken: oben, rechts oben, rechts unten, unten, links unten, links oben, Mitte
const BALKEN = { 0: '1111110', 1: '0110000', 2: '1101101', 3: '1111001', 5: '1011011', 6: '1011111', 8: '1111111' };
export function ziffern(F, text, x, y, z, h, farbe) {
  const w = h * 0.52;
  const s = h * 0.13;
  const lage = [[0, h - s, 1], [1, h / 2, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [-1, h / 2, 0], [0, (h - s) / 2, 1]];
  const breite = (c) => (c === ',' || c === ':' ? s * 2.2 : w + s * 2);
  let cx = x - [...text].reduce((n, c) => n + breite(c), 0) / 2;
  for (const c of text) {
    const m = cx + breite(c) / 2;
    if (c === ',') F.box(m, y, z, s, s, 0.012, farbe);
    else if (c === ':') for (const dy of [0.24, 0.62]) F.box(m, y + dy * h, z, s, s, 0.012, farbe);
    else lage.forEach(([seite, dy, quer], i) => {
      if (BALKEN[c][i] === '0') return;
      if (quer) F.box(m, y + dy, z, w - s, s, 0.012, farbe);
      else F.box(m + (seite * w) / 2, y + dy + s * 0.25, z, s, h / 2 - s * 0.5, 0.012, farbe);
    });
    cx += breite(c);
  }
}

// Saarbrücken. Die Küchenwaage steht noch angeschaltet auf dem Tisch, darauf ein voller Teller mit Melone.
function kuechenwaage({ F, L, lod }) {
  const seg = lod ? 8 : 16;
  F.lathe(0, 0, 0, [[0.4, 0], [0.38, 0.06], [0.09, 0.12], [0.065, 0.2], [0.065, 0.79]], [tinte, tinte, chrom, chrom], { seg: lod ? 6 : 10 });
  F.cyl(0, 0.73, 0, 0.66, 0.68, 0.075, holz, { seg });
  F.cyl(0, 0.803, 0, 0.62, 0.62, 0.012, hellholz, { seg });
  F.rbox(0, 0.812, 0.02, 0.86, 0.15, 0.7, 0.05, weiss);
  F.rbox(0, 0.832, 0.352, 0.6, 0.112, 0.05, 0.02, tinte);
  if (!lod) ziffern(L, '1060', -0.07, 0.848, 0.382, 0.078, LEUCHTGRUEN);
  if (!lod) pinselzahl(L, 'g', 0.1, 0.86, 0.384, 0.062, 0.005, LEUCHTGRUEN);
  F.disc(0.24, 0.888, 0.379, 0.022, rot, { seg: 6 });
  F.lathe(0, 0.96, -0.03, [[0.16, 0], [0.36, 0.05], [0.4, 0.085], [0.36, 0.08]], [creme, weiss, PAL.water], { seg });
  // Nudeln, Brokkoli, Frikadellen und das Stück Melone mit der fehlenden Ecke
  F.ball(-0.1, 1.06, 0.0, 0.2, senf, { ...rund, sy: 0.5 });
  F.ball(0.17, 1.06, 0.1, 0.105, holz, { ...rund, sy: 0.7 });
  F.ball(0.05, 1.05, 0.19, 0.1, PAL.timber, { ...rund, sy: 0.7 });
  for (const [x, y, z] of [[-0.24, 1.08, 0.13], [-0.16, 1.13, 0.17], [-0.28, 1.13, 0.06]]) F.ball(x, y, z, 0.085, PAL.crown[0], { ...(lod ? klein : { ws: 9, hs: 6 }), laub: true });
  // Nudelschlingen
  if (!lod) for (let i = 0; i < 9; i++) {
    const w = i * 0.7;
    rohr(F, [-0.6, 0, 0.6].map((t) => [-0.1 + 0.15 * Math.cos(w + t), 1.13 - 0.012 * (i % 3) + 0.035 * Math.cos(t * 2), 0.14 * Math.sin(w + t)]), 0.013, PAL.field[3], 5);
  }
  const n = lod ? 5 : 14;
  for (let i = 0; i < n; i++) {
    const biss = lod ? i === 3 : i >= 9 && i <= 11; // hier hat jemand zugegriffen
    const [a, c] = [i, i + 1].map((k) => Math.PI * (k / n));
    const p = (w, r, z) => [0.08 + r * Math.cos(w), 1.35 - r * Math.sin(w), -0.1 + z];
    for (const z of [-0.045, 0.045]) F.tri([0.08, 1.35, -0.1 + z], p(a, biss ? 0.14 + 0.03 * (i % 2) : 0.265, z), p(c, biss ? 0.17 - 0.03 * (i % 2) : 0.265, z), rot, { beide: true });
    if (biss) continue;
    F.rod(p(a, 0.29, 0), p(c, 0.29, 0), 0.048, PAL.signGreen, { seg: 5, caps: true });
    F.rod(p(a, 0.262, 0.012), p(c, 0.262, 0.012), 0.038, PAL.birch, { seg: 5, caps: true });
  }
  F.box(0.08, 1.33, -0.1, 0.52, 0.026, 0.115, 0xff6a70);
  if (!lod) for (const [x, y] of [[-0.01, 1.285], [0.08, 1.23], [0.2, 1.28], [0.06, 1.14]]) F.ball(x, y, -0.052, 0.017, tinte, { ...klein, sy: 1.6, sz: 0.5 });
  return { w: 1.38, d: 1.38, h: 1.5, fleck: [1.2, 1.2] };
}

// Magdeburg. Die halb nasse Hose tropft auf der Leine ab.
function nasseHose({ F, lod }) {
  const jeans = PAL.awning[1];
  const nass = PAL.marine;
  F.disc(0.02, 0.012, 0.1, 0.55, PAL.water, { up: true, seg: lod ? 8 : 14 });
  if (!lod) for (const s of [-1, 1]) for (const q of [0.05, 0.1]) F.torus(s * 0.26, 0.012, 0.05, q, 0.006, PAL.skyHorizon, { seg: 18, tube: 4 });
  for (const s of [-1, 1]) {
    F.rbox(s * 0.7, 0, 0, 0.12, 0.07, 0.7, 0.03, holz);
    F.rod([s * 0.7, 0.05, 0], [s * 0.7, 1.78, 0], 0.038, holz, { seg: 6 });
    F.ball(s * 0.7, 1.8, 0, 0.062, senf, klein);
  }
  F.rod([-0.7, 1.7, 0], [0.7, 1.7, 0], 0.017, weiss, stab);
  F.lathe(0, 1.52, 0, [[0.365, 0], [0.37, 0.065], [0.365, 0.13]], holz, { seg: 14, sz: 0.46 });
  F.lathe(0, 1.2, 0, [[0.3, 0], [0.365, 0.05], [0.37, 0.13], [0.362, 0.33]], jeans, { seg: 14, sz: 0.445, bottom: true });
  // Hosenstall, Naht und aufgesetzte Taschen
  if (!lod) {
    F.box(0, 1.25, 0.16, 0.016, 0.27, 0.014, PAL.door[2]);
    for (const s of [-1, 1]) rohr(F, [[s * 0.1, 1.515, 0.158], [s * 0.14, 1.43, 0.154], [s * 0.25, 1.39, 0.12], [s * 0.33, 1.39, 0.07]], 0.008, senf, 4);
  }
  for (const s of [-1, 1]) {
    F.rod([s * 0.187, 1.3, 0], [s * 0.21, 0.82, 0], 0.138, jeans, { r1: 0.15, seg: 8 });
    F.rod([s * 0.21, 0.84, 0], [s * 0.235, 0.3, 0], 0.152, nass, { r1: 0.168, seg: 8, caps: true });
    F.cyl(s * 0.235, 0.27, 0, 0.176, 0.176, 0.075, PAL.door[2], { seg: 8 });
    F.rbox(s * 0.27, 1.6, 0, 0.055, 0.19, 0.07, 0.015, rot);
    if (lod) continue;
    F.rbox(s * 0.17, 1.505, 0.153, 0.05, 0.16, 0.022, 0.008, PAL.door[2]);
    // die Wasserlinie verläuft in Wellen
    rohr(F, Array.from({ length: 13 }, (_, i) => [s * 0.212 + 0.156 * Math.cos(i * 0.5236), 0.84 + 0.022 * Math.sin(i * 1.9), 0.156 * Math.sin(i * 0.5236)]), 0.012, PAL.door[2], 5);
    F.rod([s * 0.26, 0.21, 0.05], [s * 0.26, 0.13, 0.05], 0.034, PAL.water, { r1: 0.004, seg: 5, caps: true });
    F.ball(s * 0.26, 0.12, 0.05, 0.036, PAL.water, klein);
  }
  F.ball(0, 1.585, 0.166, 0.036, senf, klein);
  return { w: 1.56, d: 1.4, h: 1.88, fleck: [1.6, 0.9] };
}

// Kapstadt. Auf dem Lageplan klebt der Standort im Meer, an der richtigen Stelle ist nur noch der helle Rest.
function standortplan({ F, lod }) {
  for (const s of [-1, 1]) {
    F.cyl(s * 0.68, 0, -0.03, 0.05, 0.05, 1.86, tinte, { seg: 6 });
    F.ball(s * 0.68, 1.87, -0.03, 0.07, senf, klein);
  }
  F.rbox(0, 0.56, 0, 1.44, 1.2, 0.09, 0.04, tinte);
  F.box(0, 0.62, 0.048, 1.33, 1.08, 0.012, PAL.skyTop);
  // Küste, Hafenbecken und der Tafelberg
  const z = 0.056;
  if (lod) {
    F.box(0.27, 0.63, z, 0.76, 0.52, 0.014, PAL.kohl[1]);
    F.box(0.42, 1.15, z, 0.46, 0.54, 0.014, PAL.kohl[1]);
    F.box(-0.36, 0.63, z, 0.5, 0.26, 0.014, creme);
    F.box(0.36, 0.72, z + 0.008, 0.4, 0.14, 0.014, PAL.granite);
    F.box(0.36, 0.86, z + 0.008, 0.33, 0.045, 0.014, weiss);
  } else {
    // Strand, davor das Land mit geschwungener Küste, der Tafelberg mit seinem Tischtuch aus Wolken
    const kueste = [[0.26, 1.69], [0.2, 1.54], [0.27, 1.38], [0.16, 1.24], [0.0, 1.18], [-0.08, 1.05], [-0.02, 0.93], [-0.2, 0.88], [-0.42, 0.92], [-0.58, 0.82], [-0.65, 0.76]];
    const ufer = weicheBahn(kueste, 4);
    const land = (dx, dy, rand = 0) => [[0.655 - rand, 0.63 + rand], [0.655 - rand, 1.69 - rand], ...ufer.map(([x, y]) => [Math.max(-0.655, x + dx), Math.max(0.64, Math.min(1.69 - rand, y + dy))]), [-0.655 + rand, 0.63 + rand]];
    F.extrude(land(-0.035, 0.03, 0.006), 0.05, 0.062, PAL.haze);
    F.extrude(land(0.0, 0.0), 0.05, 0.068, PAL.kohl[1]);
    F.extrude([[0.08, 0.72], [0.62, 0.72], [0.57, 0.79], [0.54, 0.88], [0.2, 0.88], [0.16, 0.8]], 0.06, 0.078, PAL.granite);
    for (const [x, q] of [[0.24, 0.032], [0.31, 0.038], [0.39, 0.035], [0.46, 0.038], [0.52, 0.03]]) F.ball(x, 0.885, 0.078, q, weiss, { ...klein, sx: 1.4, sz: 0.35 });
    // Straßen, Wellen und eine Windrose
    rohr(F, [[0.62, 1.12, 0.07], [0.42, 1.08, 0.07], [0.42, 1.2, 0.07], [0.42, 1.34, 0.07], [0.5, 1.52, 0.07], [0.48, 1.68, 0.07]], 0.014, senf, 5);
    rohr(F, [[0.42, 1.08, 0.07], [0.2, 1.02, 0.07], [0.04, 0.88, 0.07], [-0.14, 0.76, 0.07], [-0.3, 0.7, 0.07]], 0.012, senf, 5);
    for (const [x, y] of [[-0.12, 1.43], [-0.52, 1.52], [0.02, 1.58], [-0.56, 1.06]]) rohr(F, [0, 1, 2, 3, 4].map((i) => [x - 0.07 + i * 0.035, y + (i % 2 ? 0.014 : -0.004), 0.061]), 0.007, weiss, 4);
    for (let i = 0; i < 4; i++) {
      const w = i * 1.5708;
      for (const q of [-1, 1]) F.tri([-0.55, 0.0 + 1.3, 0.064], [-0.55 + 0.075 * Math.cos(w), 1.3 + 0.075 * Math.sin(w), 0.064], [-0.55 + 0.02 * Math.cos(w + q * 0.785), 1.3 + 0.02 * Math.sin(w + q * 0.785), 0.064], q > 0 ? tinte : weiss, { beide: true });
    }
  }
  F.disc(0.42, 1.28, 0.086, 0.095, weiss, { seg: lod ? 8 : 14 });
  if (!lod) {
    F.disc(0.42, 1.28, 0.091, 0.055, PAL.birch, { seg: 12 });
    for (const [x, y, c] of [[0.6, 1.52, rot], [0.58, 1.2, meer], [0.26, 1.5, meer], [0.22, 0.94, rot], [-0.45, 0.68, blatt]]) F.rbox(x, y, 0.066, 0.09, 0.07, 0.02, 0.008, c);
  }
  // Die rote Nadel „Wir sind hier“ hängt mitten im Wasser
  F.rod([-0.36, 1.03, 0.09], [-0.36, 1.27, 0.11], 0.012, rot, { r1: 0.142, seg: 8 });
  if (!lod) F.disc(-0.36, 1.02, 0.063, 0.05, PAL.marine, { seg: 12 });
  F.ball(-0.36, 1.32, 0.12, 0.17, rot, { ...rund, sz: 0.6 });
  F.disc(-0.36, 1.33, 0.228, 0.07, weiss, { seg: 8 });
  F.rbox(0, 1.76, 0, 1.5, 0.09, 0.2, 0.04, meer);
  return { w: 1.6, d: 0.7, h: 1.95, fleck: [1.6, 0.6] };
}

// Ingolstadt. Wer balanciert am längsten? Die Uhr über der Absperrkette ist bei 3,5 Sekunden stehen geblieben.
function absperrkette({ F, L, lod }) {
  for (const s of [-1, 1]) {
    const x = s * 0.66;
    F.lathe(x, 0, 0, [[0.2, 0], [0.2, 0.07], [0.07, 0.12]], [tinte, tinte], { seg: 8 });
    for (let i = 0; i < 4; i++) F.cyl(x, 0.1 + i * 0.19, 0, 0.062, 0.062, 0.19, i % 2 ? weiss : rot, { seg: 8, top: false });
    F.ball(x, 0.88, 0, 0.09, senf, rund);
  }
  const n = lod ? 5 : 11;
  const punkt = (i) => {
    const t = (i / n) * 2 - 1;
    return [t * 0.62, 0.36 + 0.4 * t * t, 0];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [punkt(i), punkt(i + 1)];
    if (lod) { F.rod(a, b, 0.032, i % 2 ? weiss : rot, stab); continue; }
    // Jedes zweite Glied liegt quer. Zwei Stege je Glied genügen, damit man hindurchsieht.
    const quer = i % 2;
    for (const s of [-1, 1]) {
      const v = quer ? [0, 0, s * 0.04] : [0, s * 0.04, 0];
      F.rod(a.map((q, k) => q + v[k]), b.map((q, k) => q + v[k]), 0.019, quer ? weiss : rot, { seg: 4, caps: true });
    }
    F.ball(...b, 0.04, chrom, klein);
  }
  // Stoppuhr auf eigenem Mast hinter der Kette
  F.lathe(0, 0, -0.3, [[0.24, 0], [0.22, 0.06], [0.05, 0.1], [0.045, 1.1]], [tinte, tinte, chrom], { seg: 8 });
  F.rod([0, 1.4, -0.37], [0, 1.4, -0.23], 0.37, rot, { seg: lod ? 10 : 18, caps: true });
  F.disc(0, 1.4, -0.224, 0.31, weiss, { seg: lod ? 10 : 18 });
  if (!lod) for (let i = 0; i < 24; i++) {
    const w = (i * Math.PI) / 12;
    const q = i % 6 ? 0.27 : 0.25;
    F.rod([q * Math.sin(w), 1.4 + q * Math.cos(w), -0.222], [0.292 * Math.sin(w), 1.4 + 0.292 * Math.cos(w), -0.222], i % 6 ? 0.005 : 0.011, tinte, { seg: 5, caps: true });
  }
  F.rbox(0, 1.29, -0.215, 0.44, 0.22, 0.03, 0.012, tinte);
  ziffern(L, '3,5', -0.045, 1.325, -0.194, 0.15, LEUCHTGRUEN);
  if (!lod) pinselzahl(L, 's', 0.155, 1.33, -0.192, 0.115, 0.009, LEUCHTGRUEN);
  F.cyl(0, 1.75, -0.3, 0.05, 0.05, 0.09, chrom, { seg: 6 });
  F.cyl(0, 1.83, -0.3, 0.09, 0.09, 0.06, tinte, { seg: 8 });
  return { w: 1.74, d: 1.1, h: 1.91, fleck: [1.7, 1.0] };
}

// Clausthal-Zellerfeld. In Torfhaus klappt der Sturm das Taschentuch ganz von allein auf.
function sturmtuch({ F, lod }) {
  F.lathe(-0.42, 0, 0, [[0.36, 0], [0.33, 0.12], [0.2, 0.17]], [PAL.granite, PAL.steel], { seg: lod ? 7 : 10 });
  F.rbox(-0.42, 0.1, 0, 0.14, 0.85, 0.14, 0.03, holz);
  // zwei Streben halten die Platte
  for (const s of [-1, 1]) F.rod([-0.42 + s * 0.2, 0.93, 0], [-0.42 + s * 0.05, 0.72, 0], 0.024, holz, { seg: 6, caps: true });
  F.rbox(-0.42, 0.93, 0, 0.56, 0.06, 0.42, 0.02, hellholz);
  F.rbox(-0.42, 0.985, 0, 0.46, 0.24, 0.32, 0.04, PAL.awning[1]);
  F.box(-0.42, 1.06, 0.162, 0.3, 0.09, 0.012, creme);
  F.ball(-0.42, 1.215, 0, 0.12, weiss, { ...klein, sx: 1.6, sy: 0.4 });
  // Das Tuch weht waagerecht nach rechts, gewellt wie eine Fahne
  const [nx, ny] = lod ? [4, 1] : [22, 8];
  const p = (i, j) => {
    const [t, v] = [i / nx, j / ny];
    const auf = 0.05 + 0.31 * Math.min(1, Math.max(0, t) * 1.7) ** (lod ? 1 : 0.8);
    return [-0.42 + 1.1 * t, 1.29 + 0.2 * Math.sin(t * 2.4) + (v * 2 - 1) * auf + 0.05, 0.15 * Math.sin(t * 9.5 + v * 1.6) * Math.min(1, t * 2)];
  };
  if (lod) for (let i = 0; i < nx; i++) vier(F, p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), weiss);
  else {
    // Vorder- und Rückseite aus einem Netz mit weichen Falten
    for (const s of [1, -1]) {
      const P = [];
      const N = [];
      const idx = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
        const [a, c, d, e] = [p(i - 0.4, j), p(i + 0.4, j), p(i, j - 0.4), p(i, j + 0.4)];
        const [u, v] = [c.map((q, k) => q - a[k]), e.map((q, k) => q - d[k])];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const l = Math.hypot(...n) || 1;
        P.push(...p(i, j));
        N.push(...n.map((q) => (s * q) / l));
        const k = i * (ny + 1) + j;
        if (i < nx && j < ny) idx.push(k, k + ny + 1, k + ny + 2, k, k + ny + 2, k + 1);
      }
      F.mesh(P, N, idx, s > 0 ? weiss : PAL.skyHorizon);
    }
    // der blaue Saum hält das Tuch auch vor hellen Häusern zusammen, daneben ein zweiter, feiner Streifen
    const reihe = (j, von = 0) => Array.from({ length: nx - von + 1 }, (_, i) => p(i + von, j));
    const rand = [...reihe(0), ...Array.from({ length: ny - 1 }, (_, j) => p(nx, j + 1)), ...reihe(ny).reverse()];
    rohr(F, rand, 0.016, PAL.awning[1], 5);
    rohr(F, [...reihe(1).slice(3, -1), ...Array.from({ length: ny - 3 }, (_, j) => p(nx - 1.4, j + 2)), ...reihe(ny - 1).slice(3, -1).reverse()], 0.007, PAL.awning[1], 4);
  }
  return { w: 1.66, d: 0.96, h: 1.95, fleck: [1.4, 0.95] };
}

// Bielefeld. Der Strandkorb aus dem Requisitenlager, hinten mit Kulissenstütze und Sandsack.
function strandkorb(b) {
  const { F, lod } = b;
  const korb = PAL.wall[0];
  const flecht = PAL.wood;
  F.rbox(0, 0.1, 0, 1.24, 0.42, 0.74, 0.05, korb);
  // Seitenwand mit Armlehne: vorn schwingt sie zurück und oben in die Haube
  const schwung = weicheBahn([[0.31, 0.8], [0.15, 0.83], [0.05, 0.95], [0.04, 1.12], [0.13, 1.3], [0.3, 1.42], [0.37, 1.52], [0.33, 1.63]], lod ? 1 : 4);
  const seite = [[-0.37, 0.5], [0.31, 0.5], ...schwung, [-0.3, 1.63], [-0.37, 1.55]];
  // wie weit die Wand in dieser Höhe nach vorn reicht
  const vorn = (y) => {
    const i = schwung.findIndex(([, h]) => h >= y);
    if (i <= 0) return 0.31;
    const [[x0, y0], [x1, y1]] = [schwung[i - 1], schwung[i]];
    return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  };
  for (const s of [-1, 1]) {
    for (const z of [0.2, -0.25]) F.box(s * 0.52, 0, z, 0.1, 0.11, 0.16, holz);
    b.at(s * 0.585, 0, 0, -Math.PI / 2, () => F.extrude(seite, -0.04, 0.04, korb));
    F.rbox(s * 0.585, 0.79, 0.24, 0.13, 0.055, 0.24, 0.025, holz);
    // Geflecht: Reihe über Reihe
    if (!lod) for (let i = 0; i < 14; i++) {
      const y = 0.55 + i * 0.075;
      const [z0, z1] = [-0.355, vorn(y) - 0.015];
      F.box(s * 0.628, y, (z0 + z1) / 2, 0.012, 0.018, z1 - z0, flecht);
    }
  }
  if (!lod) {
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.box(s * 0.622, 0.16 + i * 0.085, 0, 0.012, 0.018, 0.66, flecht);
    for (let i = 0; i < 14; i++) F.box(0, 0.55 + i * 0.075, -0.374, 1.1, 0.018, 0.012, flecht);
    for (let i = 0; i < 4; i++) F.box(0, 0.16 + i * 0.085, -0.374, 1.12, 0.018, 0.012, flecht);
  }
  F.rbox(0, 0.5, -0.33, 1.12, 1.12, 0.08, 0.03, korb);
  F.rbox(0, 1.6, -0.0, 1.3, 0.1, 0.78, 0.05, korb);
  // blau-weiß gestreifter Bezug: Sitz, Lehne und die kleine Markise mit runden Zipfeln
  const n = lod ? 4 : 8;
  const br = 1.08 / n;
  for (let i = 0; i < n; i++) {
    const x = -0.54 + (i + 0.5) * br;
    const farbe = i % 2 ? weiss : PAL.awning[1];
    if (lod) F.box(x, 0.5, 0.02, br, 0.1, 0.62, farbe);
    else F.rbox(x, 0.5, 0.03, br, 0.12, 0.64, 0.025, farbe);
    F.box(x, 0.6, -0.27, br, 0.99, 0.06, farbe);
    vier(F, [x - br / 2, 1.63, 0.385], [x + br / 2, 1.63, 0.385], [x + br / 2, 1.46, 0.45], [x - br / 2, 1.46, 0.45], farbe);
    if (!lod) for (let k = 0; k < 4; k++) {
      const p = (j) => [x - (br / 2) * Math.cos((j / 4) * Math.PI), 1.46 - 0.045 * Math.sin((j / 4) * Math.PI), 0.45 + 0.012 * Math.sin((j / 4) * Math.PI)];
      F.tri([x, 1.46, 0.45], p(k), p(k + 1), farbe, { beide: true });
    }
  }
  if (!lod) {
    for (let i = 0; i < 4; i++) F.box(0, 0.16 + i * 0.085, 0.372, 1.12, 0.022, 0.014, PAL.wood);
    // zwei Kissenrollen und die Griffe am Kasten
    F.rod([-0.5, 1.4, -0.2], [0.5, 1.4, -0.2], 0.06, weiss, { seg: 12, caps: true });
    for (const s of [-1, 1]) rohr(F, [[s * 0.2 - 0.09, 0.33, 0.38], [s * 0.2 - 0.05, 0.28, 0.41], [s * 0.2 + 0.05, 0.28, 0.41], [s * 0.2 + 0.09, 0.33, 0.38]], 0.012, holz, 5);
  }
  // das Etikett aus dem Fundus
  F.rod([0.56, 1.42, 0.3], [0.5, 1.2, 0.36], 0.009, tinte, { seg: 3 });
  F.rbox(0.47, 0.98, 0.37, 0.24, 0.24, 0.03, 0.01, senf);
  if (!lod) for (const [y, w] of [[1.14, 0.16], [1.09, 0.12], [1.04, 0.15]]) F.box(0.47, y, 0.388, w, 0.018, 0.012, tinte);
  F.rod([-0.3, 1.45, -0.36], [-0.3, 0.05, -0.62], 0.035, hellholz, { seg: 4, caps: true });
  F.rod([-0.3, 0.05, -0.34], [-0.3, 0.05, -0.66], 0.035, hellholz, { seg: 4, caps: true });
  F.ball(-0.3, 0.13, -0.55, 0.15, PAL.cobble, { ...rund, sx: 1.3, sy: 0.7, sz: 0.85 });
  return { w: 1.4, d: 1.42, h: 1.72, fleck: [1.4, 1.1] };
}

// Wilhelmshaven. Der Tisch hat gewackelt, jetzt liegt ein Stück Käse unter dem kurzen Bein.
function kaesetisch({ F, lod }) {
  const seg = lod ? 8 : 16;
  F.cyl(0, 1.0, 0, 0.56, 0.58, 0.075, hellholz, { seg });
  F.cyl(0, 0.965, 0, 0.5, 0.5, 0.04, holz, { seg });
  F.rod([0, 0.98, 0], [0, 0.34, 0], 0.055, tinte, { seg: 7 });
  F.ball(0, 0.36, 0, 0.085, tinte, klein);
  for (const [x, z, y] of [[-0.44, 0.1, 0.045], [0.1, -0.44, 0.045], [0.36, 0.3, 0.235]]) {
    F.rod([0, 0.37, 0], [x, y, z], 0.045, tinte, { seg: 6 });
    F.ball(x, y, z, 0.045, tinte, klein);
  }
  // Käseecke mit Löchern: vorn die gelbe Schnittfläche, hinten die Rinde
  const [a, b, c] = [[0.04, 0.33], [0.62, 0.05], [0.66, 0.57]];
  const hoch = 0.19;
  const o = ([x, z]) => [x, hoch, z];
  const u = ([x, z]) => [x, 0, z];
  F.tri(o(a), o(b), o(c), PAL.signYellow, { beide: true });
  for (const [p, q, f] of [[a, b, PAL.gold], [b, c, PAL.orange], [c, a, PAL.gold]]) {
    F.tri(u(p), u(q), o(q), f, { beide: true });
    F.tri(u(p), o(q), o(p), f, { beide: true });
  }
  if (!lod) for (const [t, y, r] of [[0.3, 0.09, 0.035], [0.55, 0.13, 0.03], [0.75, 0.07, 0.045]]) {
    F.ball(a[0] + (c[0] - a[0]) * t, y, a[1] + (c[1] - a[1]) * t, r, PAL.sonne[1], klein);
  }
  // zwei Gläser Melonenbowle
  for (const [x, z, f] of [[-0.23, 0.1, 0xff7a6b], [0.2, -0.06, PAL.orange]]) {
    F.lathe(x, 1.075, z, [[0.115, 0], [0.105, 0.02], [0.022, 0.04], [0.022, 0.17]], [chrom, chrom, chrom], { seg: 7 });
    F.lathe(x, 1.24, z, [[0.03, 0], [0.15, 0.13], [0.165, 0.25]], [f, f], { seg: lod ? 7 : 10 });
    F.ball(x + 0.1, 1.51, z, 0.085, PAL.grass[0], klein);
    F.rod([x - 0.03, 1.4, z], [x - 0.13, 1.72, z + 0.03], 0.014, rot, { seg: 4 });
  }
  return { w: 1.4, d: 1.3, h: 1.76, fleck: [1.2, 1.2] };
}

// Potsdam. Konfettihaufen als Aufsteller, garniert mit einer Visitenkarte.
function konfettihaufen({ F, lod }) {
  const farben = [rot, senf, meer, PAL.awning[1], 0xe463ae, blatt, weiss, PAL.lavendel[1]];
  F.lathe(0, 0, 0, [[0.68, 0], [0.53, 0.16], [0.28, 0.36], [0.08, 0.46], [0, 0.47]], [PAL.blossom[0], PAL.hay, PAL.glass, PAL.blossom[0]], { seg: lod ? 8 : 12 });
  const hoehe = (r) => (r > 0.53 ? (0.68 - r) * 1.07 : r > 0.28 ? 0.16 + (0.53 - r) * 0.8 : 0.36 + (0.28 - r) * 0.42);
  const n = lod ? 30 : 110;
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n);
    const w = i * 2.4;
    const r = 0.61 * t;
    const y = hoehe(r) + 0.012;
    const g = lod ? 0.085 : 0.056;
    const [x, z] = [Math.cos(w) * r, Math.sin(w) * r];
    const k = i * 1.7;
    const v = (d) => [x + g * Math.cos(k + d), y + g * 0.45 + g * 0.3 * Math.sin(d + i), z + g * Math.sin(k + d)];
    // Schnipsel, Quadrate und runde Punkte durcheinander
    if (lod || i % 3 === 0) F.tri(v(0), v(2.1), v(4.2), farben[i % 8], { beide: true });
    else if (i % 3 === 1) vier(F, v(0), v(1.57), v(3.14), v(4.71), farben[i % 8]);
    else for (let j = 1; j < 6; j++) F.tri(v(0), v(j * 0.898), v((j + 1) * 0.898), farben[i % 8], { beide: true });
  }
  // die Kanone, noch mit Papierschlangen in der Mündung
  F.rod([-0.42, 0.06, -0.12], [-0.16, 1.06, -0.2], 0.12, PAL.lavendel[1], { r1: 0.135, seg: lod ? 7 : 12, caps: true });
  F.rod([-0.36, 0.3, -0.14], [-0.332, 0.4, -0.148], 0.142, senf, { seg: lod ? 7 : 12, caps: true });
  F.rod([-0.182, 0.97, -0.194], [-0.158, 1.065, -0.2], 0.155, senf, { seg: lod ? 7 : 12, caps: true });
  for (const [dx, dy, dz, c] of [[0.3, 0.36, 0.08, rot], [0.06, 0.52, 0.02, PAL.awning[1]], [-0.2, 0.44, 0.1, blatt], [0.2, 0.55, -0.12, senf]]) {
    const q = lod ? 3 : 7;
    const p = Array.from({ length: q + 1 }, (_, i) => {
      const t = i / q;
      const dreh = lod ? 0.04 * (i % 2 ? 1 : -1) : 0.05 * Math.sin(t * 11) * Math.min(1, t * 3);
      return [-0.16 + dx * t + dreh, 1.06 + dy * Math.sin(t * 1.9), -0.2 + dz * t + (lod ? 0 : 0.05 * Math.cos(t * 11) * Math.min(1, t * 3))];
    });
    rohr(F, p, (t) => 0.018 - 0.006 * t, c, 5);
  }
  // die Karte: Gesicht mit Irokesenschnitt und drei Zeilen
  F.rbox(0.2, 0.26, 0.23, 0.56, 0.36, 0.025, 0.008, weiss);
  F.disc(0.05, 0.44, 0.246, 0.085, PAL.wall[2], { seg: 8 });
  F.box(0.05, 0.505, 0.247, 0.045, 0.075, 0.012, PAL.timber);
  if (!lod) for (const [y, w] of [[0.5, 0.2], [0.44, 0.24], [0.38, 0.16]]) F.box(0.32, y, 0.246, w, 0.024, 0.012, y > 0.48 ? rot : tinte);
  return { w: 1.4, d: 1.4, h: 1.68, fleck: [1.4, 1.4] };
}

// Lahnstein. Zwei Inlineskates warten auf den, dem sie gehören.
function inlineskates(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.44, 0.24, 0.72, 0.05, PAL.stone);
  F.rbox(0, 0.22, 0, 1.52, 0.07, 0.8, 0.03, PAL.sidewalk);
  const skate = (farbe) => {
    const r = 0.1;
    for (let i = 0; i < 4; i++) {
      const x = -0.31 + i * 0.207;
      F.rod([x, r, -0.035], [x, r, 0.035], r, senf, { seg: lod ? 6 : 10, caps: true });
      if (!lod) F.rod([x, r, -0.044], [x, r, 0.044], 0.034, tinte, { seg: 9, caps: true });
    }
    F.box(0, 0.13, 0, 0.72, 0.1, 0.062, chrom);
    F.rbox(0, 0.21, 0, 0.8, 0.07, 0.21, 0.03, tinte);
    F.rbox(-0.03, 0.27, 0, 0.72, 0.17, 0.22, 0.08, farbe);
    F.ball(0.27, 0.34, 0, 0.14, farbe, { ...rund, sy: 0.8, sz: 0.84 });
    F.rod([-0.2, 0.34, 0], [-0.25, 0.8, 0], 0.145, farbe, { r1: 0.155, seg: lod ? 6 : 9 });
    F.cyl(-0.25, 0.78, 0, 0.165, 0.165, 0.07, creme, { seg: lod ? 6 : 9 });
    F.disc(-0.25, 0.853, 0, 0.12, tinte, { up: true, seg: 8 });
    F.rod([-0.42, 0.21, 0], [-0.45, 0.13, 0], 0.055, rot, stab);
    if (!lod) for (const [x, y, w] of [[-0.225, 0.62, 0.3], [-0.21, 0.48, 0.31]]) {
      F.cyl(x, y, 0, w / 2 + 0.012, w / 2 + 0.012, 0.05, weiss, { seg: 9 });
      F.rbox(x + w / 2, y - 0.012, 0, 0.05, 0.075, 0.09, 0.015, rot);
    }
  };
  b.xf([-0.2, 0.285, 0.16], [0, 0.12, 0], 1.05, () => skate(PAL.awning[1]));
  b.xf([0.22, 0.285, -0.2], [0, -0.16, 0], 1.05, () => skate(PAL.awning[1]));
  return { w: 1.64, d: 1.0, h: 1.3, fleck: [1.6, 0.9] };
}

// Berchtesgaden. Adams Erklärung für die kaputte Bank sitzt noch drauf.
function schweinebank(b) {
  const { F, lod } = b;
  const rosa = PAL.blossom[0];
  const dunkel = 0xe07f90;
  for (const s of [-1, 1]) {
    F.rbox(s * 0.62, 0, 0, 0.13, 0.46, 0.5, 0.03, PAL.granite);
    F.rbox(s * 0.62, 0.44, -0.22, 0.11, 0.62, 0.09, 0.02, PAL.granite);
    // Sitz und Lehne sind in der Mitte durchgebrochen und hängen zur Mitte hin durch
    for (const [z, c] of [[-0.12, holz], [0.06, hellholz], [0.24, holz]]) {
      const [p, q] = [[s * 0.78, 0.51, z], [s * 0.03, 0.26 + (z > 0.1 ? 0.03 : 0), z]];
      if (lod) F.rod(p, q, 0.07, c, { seg: 4, caps: true });
      else brett(b, p, q, 0.155, 0.055, c);
    }
    for (const y of [0.72, 0.94]) {
      const [p, q] = [[s * 0.78, y, -0.27], [s * 0.05, y - 0.09, -0.27]];
      if (lod) F.rod(p, q, 0.06, hellholz, { seg: 4, caps: true });
      else b.xf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.27], [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], 1, () => F.rbox(0, -0.065, 0, 0.74, 0.13, 0.045, 0.015, hellholz));
    }
    if (!lod) F.rod([s * 0.09, 0.26, 0.3], [s * 0.02, 0.42, 0.33], 0.025, hellholz, { r1: 0.002, seg: 3 });
  }
  // das Schwein, sitzend, zufrieden
  b.organisch(() => {
    F.ball(0, 0.68, 0.02, 0.41, rosa, { ws: lod ? 7 : 12, hs: lod ? 5 : 8, sy: 0.94, sz: 0.9 });
    F.ball(0, 0.66, 0.13, 0.3, PAL.wall[5], { ...rund, sy: 1.05 });
    F.ball(0, 1.2, 0.08, 0.3, rosa, { ws: lod ? 7 : 12, hs: lod ? 5 : 8, sx: 1.1 });
    F.ball(0, 1.145, 0.37, 0.13, dunkel, { ...rund, sx: 1.05, sy: 0.88, sz: 0.62 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.25, 0.42, 0.37, 0.12, rosa, { ...rund, sz: 1.3 });
      F.ball(s * 0.27, 0.41, 0.51, 0.075, PAL.door[3], klein);
      F.rod([s * 0.32, 0.86, 0.17], [s * 0.2, 0.68, 0.38], 0.085, rosa, { r1: 0.07, seg: 6, caps: true });
      F.ball(s * 0.2, 0.68, 0.38, 0.075, PAL.door[3], klein);
      // Schlappohren: nach vorn geknickt
      b.xf([s * 0.2, 1.4, 0.1], [0.5, 0, 0], 1, () => ohr(b, [0, 0, 0], s * 1.6, 0.1, 0.22, rosa, dunkel));
      F.ball(s * 0.045, 1.15, 0.446, 0.024, PAL.door[3], { ...klein, sy: 1.4, sz: 0.5 });
      F.ball(s * 0.12, 1.28, 0.335, 0.038, tinte, { ...klein, sy: 1.15, sz: 0.7 });
      if (!lod) {
        F.ball(s * 0.12 - 0.011, 1.298, 0.36, 0.011, weiss, klein);
        F.ball(s * 0.215, 1.17, 0.295, 0.055, 0xff8a9b, { ...klein, sz: 0.5 });
      }
    }
    // Lächeln unter dem Rüssel und das Ringelschwänzchen
    if (!lod) {
      rohr(F, [[-0.1, 1.045, 0.345], [-0.05, 1.015, 0.36], [0, 1.006, 0.364], [0.05, 1.015, 0.36], [0.1, 1.045, 0.345]], 0.009, PAL.door[3], 4);
      rohr(F, Array.from({ length: 9 }, (_, i) => [0.05 * Math.cos(i * 1.2) - 0.05, 0.6 + i * 0.008 + 0.05 * Math.sin(i * 1.2), -0.33 - i * 0.012]), 0.016, dunkel, 5);
    }
  }, FIGUR);
  return { w: 1.72, d: 1.24, h: 1.62, fleck: [1.7, 1.1] };
}

// Danzig. Das Kinderspiel mit der verrückten Klospülung, wie der Chat es sah: ein mobiler Brunnen.
function mobilerBrunnen({ F, lod }) {
  const seg = lod ? 8 : 14;
  F.rbox(0, 0, 0, 1.06, 0.12, 1.0, 0.05, PAL.lavendel[1]);
  F.lathe(0, 0.11, 0.1, [[0.26, 0], [0.2, 0.14], [0.21, 0.24], [0.37, 0.44], [0.41, 0.5]], [weiss, weiss, weiss, weiss], { seg, top: false });
  F.lathe(0, 0.6, 0.1, [[0.4, 0], [0.45, 0.02], [0.43, 0.07], [0.29, 0.06]], [PAL.awning[1], PAL.awning[1], PAL.awning[1]], { seg, top: false });
  F.disc(0, 0.625, 0.1, 0.31, PAL.wall[3], { up: true, seg });
  F.rbox(0, 0.55, -0.33, 0.76, 0.52, 0.24, 0.06, weiss);
  F.rbox(0, 1.05, -0.33, 0.82, 0.08, 0.29, 0.03, PAL.awning[1]);
  F.cyl(0, 1.125, -0.33, 0.07, 0.06, 0.05, senf, { seg: 7 });
  // die Klorolle, an der man dreht
  F.rod([0.34, 0.86, -0.22], [0.66, 0.86, -0.02], 0.028, tinte, stab);
  F.rod([0.47, 0.86, -0.15], [0.62, 0.86, -0.05], 0.125, creme, { seg: lod ? 7 : 12, caps: true });
  F.tri([0.52, 0.76, -0.02], [0.63, 0.76, 0.05], [0.63, 0.5, 0.06], creme, { beide: true });
  F.tri([0.52, 0.76, -0.02], [0.63, 0.5, 0.06], [0.52, 0.5, -0.01], creme, { beide: true });
  // Wasserstrahlen im Bogen
  const n = lod ? 3 : 7;
  for (const [dx, dz, h, f, d] of [[0, 0.06, 0.9, PAL.skyHorizon, 0.044], [-0.32, 0.12, 0.72, PAL.wall[3], 0.04], [0.3, 0.16, 0.7, PAL.wall[3], 0.037]]) {
    const p = Array.from({ length: n + 1 }, (_, i) => [dx * (0.2 + 0.8 * (i / n)), 0.63 + h * Math.sin((i / n) * (dx ? 2.5 : 1.6)), 0.1 + dz * (i / n)]);
    rohr(F, p, (t) => d - 0.012 * t, f, 6);
    F.ball(...p[n], 0.062, f, klein);
    // Tropfen, die der Strahl verliert
    if (!lod) for (const [t, q] of [[0.55, 0.05], [0.75, 0.07], [0.95, 0.09]]) F.ball(dx * t * 1.12 + (dx ? 0 : q * 0.7), 0.63 + h * Math.sin(t * (dx ? 2.5 : 1.6)) + (dx ? q : -q * 0.4), 0.13 + dz * t, 0.02, f, { ...klein, sy: 1.3 });
  }
  if (!lod) {
    // Ringe auf dem Wasser und eine kleine Pfütze am Sockel
    for (const q of [0.12, 0.2]) F.torus(0, 0.63, 0.1, q, 0.007, weiss, { seg: 18, tube: 4 });
    for (const [x, z, q] of [[-0.36, 0.36, 0.08], [-0.24, 0.43, 0.045]]) F.disc(x, 0.128, z, q, PAL.water, { up: true, seg: 12 });
  }
  return { w: 1.42, d: 1.12, h: 1.62, fleck: [1.2, 1.1] };
}

// London. Die neue Lautsprecherbox schaut aus dem Rucksack und legt los.
function boxrucksack({ F, L, lod }) {
  const seg = lod ? 8 : 14;
  F.rbox(0, 0, 0, 1.12, 0.1, 0.8, 0.04, PAL.granite);
  F.rbox(0, 0.09, -0.03, 0.86, 0.9, 0.46, 0.14, PAL.signBlue);
  F.rbox(0, 0.16, 0.22, 0.64, 0.42, 0.14, 0.06, PAL.marine);
  F.box(0, 0.5, 0.294, 0.5, 0.022, 0.012, senf);
  for (const s of [-1, 1]) {
    F.rbox(s * 0.3, 0.62, 0.2, 0.075, 0.34, 0.04, 0.015, tinte);
    F.rbox(s * 0.3, 0.72, 0.224, 0.11, 0.07, 0.03, 0.01, senf);
    F.rbox(s * 0.45, 0.2, -0.03, 0.09, 0.34, 0.3, 0.04, PAL.marine);
  }
  // Box mit zwei Membranen, die Klappe des Rucksacks hängt hinten herunter
  F.rbox(0, 0.86, 0, 0.7, 0.66, 0.36, 0.06, tinte);
  F.rbox(0, 0.78, -0.3, 0.78, 0.3, 0.07, 0.03, PAL.marine);
  F.disc(0, 1.16, 0.187, 0.22, chrom, { seg });
  F.disc(0, 1.16, 0.194, 0.185, PAL.ink, { seg });
  F.ball(0, 1.16, 0.17, 0.085, rot, { ...rund, sz: 0.7 });
  F.disc(-0.23, 1.42, 0.187, 0.06, chrom, { seg: 8 });
  L.disc(0.23, 1.42, 0.187, 0.03, PAL.skyTop, { seg: 6, flat: true, k: 0.9 });
  // Sicke um die Membran, Schrauben und der Reißverschluss vorn
  if (!lod) {
    ring(F, 0, 1.16, 0.19, 0.2, 0.018, PAL.darkMetal, 14);
    ring(F, 0, 1.16, 0.192, 0.13, 0.008, PAL.darkMetal, 14);
    for (const [x, y] of [[-0.3, 0.92], [0.3, 0.92], [-0.3, 1.46], [0.3, 1.46]]) F.ball(x, y, 0.18, 0.014, chrom, klein);
    F.rod([0.2, 0.505, 0.3], [0.21, 0.42, 0.306], 0.012, senf, { seg: 5, caps: true });
    // Trageriemen links und rechts am Rucksack
    for (const s of [-1, 1]) rohr(F, [[s * 0.36, 0.9, 0.12], [s * 0.47, 0.8, 0.16], [s * 0.49, 0.5, 0.16], [s * 0.42, 0.24, 0.12]], 0.022, PAL.marine, 6);
  }
  F.rod([-0.18, 1.5, 0], [-0.18, 1.6, 0], 0.024, chrom, stab);
  F.rod([0.18, 1.5, 0], [0.18, 1.6, 0], 0.024, chrom, stab);
  F.rod([-0.2, 1.6, 0], [0.2, 1.6, 0], 0.036, chrom, { seg: 6, caps: true });
  // Schallwellen links und rechts, jede Seite an einem dünnen Halter
  for (const s of [-1, 1]) F.rod([s * 0.34, 1.2, 0.06], [s * 0.66, 1.2, 0.06], 0.012, chrom, { seg: 4, caps: true });
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const r = 0.18 + k * 0.17;
    const n = lod ? 2 : 6;
    rohr(F, Array.from({ length: n + 1 }, (_, i) => {
      const w = -0.75 + (1.5 * i) / n;
      return [s * (0.31 + r * Math.cos(w)), 1.2 + r * 1.15 * Math.sin(w), 0.06];
    }), 0.027, k ? senf : rot, 5);
  }
  return { w: 1.42, d: 0.86, h: 1.66, fleck: [1.25, 0.95] };
}

export const ortsstuecke2 = { kuechenwaage, nasseHose, standortplan, absperrkette, sturmtuch, strandkorb, kaesetisch, konfettihaufen, inlineskates, schweinebank, mobilerBrunnen, boxrucksack };
