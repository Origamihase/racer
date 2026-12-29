// Zweite Stücke für große Städte, zweiter Teil (siehe ortsstuecke-wechsel1.js). Datum und Stelle in data-andenken-wechsel.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { druckschrift, pinselzahl } from './feinbau.js';
import { augen, leicht, rohr } from './ortsstuecke-kleinorte.js';
import { arm, kopf, rumpf, schlank, stoff } from './ortsstuecke-kleinorte4.js';
import { traene } from './ortsstuecke-wechsel1.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = PAL.wood;
const rosa = PAL.blossom[0];
const rund = { ws: 10, hs: 6, fest: true };
const klein = { ws: 7, hs: 4, fest: true };
const stab = { seg: 5, caps: true };
const TAU = Math.PI * 2;

// Dresden. Die Kuppel der Frauenkirche war zu schwer für einen Kran. „Können wir nicht fünf Kräne auf einmal nehmen?“
function fuenfkraene(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.66, 0], [0.66, 0.04], [0.63, 0.055], [0, 0.055]], PAL.sidewalk, { seg: lod ? 14 : 32, sx: 1.2, sz: 0.86 });
  // der Unterbau wartet schon: ein runder Turm mit Fenstern
  F.lathe(0, 0.05, 0, [[0.27, 0], [0.27, 0.05], [0.235, 0.06], [0.235, 0.36], [0.265, 0.375], [0.265, 0.41], [0, 0.41]], PAL.wall[0], { seg: lod ? 10 : 24 });
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * TAU + TAU / 16;
    b.xf([Math.sin(w) * 0.232, 0.13, Math.cos(w) * 0.232], [0, w, 0], 1, () => {
      F.rbox(0, 0, 0, 0.085, 0.13, 0.014, 0.004, PAL.glassDark);
      if (!lod) F.rod([0, 0.13, -0.007], [0, 0.13, 0.007], 0.042, PAL.glassDark, { seg: 10, caps: true });
    });
  }
  // die Kuppel schwebt, mit Laterne und Kreuz obenauf, und genießt den Flug
  b.organisch(() => b.xf([0, 0.62, 0], [0, 0, 0.05], 1, () => {
    F.lathe(0, 0, 0, [[0.0, 0], [0.24, 0], [0.275, 0.02], [0.272, 0.05], [0.25, 0.075], [0.24, 0.16], [0.2, 0.26], [0.135, 0.34], [0.095, 0.38], [0.09, 0.4], [0, 0.4]], PAL.wall[1], { seg: lod ? 12 : 28 });
    if (!lod) for (let i = 0; i < 8; i++) {
      const w = (i / 8) * TAU + TAU / 16;
      rohr(F, [[Math.sin(w) * 0.252, 0.08, Math.cos(w) * 0.252], [Math.sin(w) * 0.232, 0.19, Math.cos(w) * 0.232], [Math.sin(w) * 0.17, 0.3, Math.cos(w) * 0.17], [Math.sin(w) * 0.1, 0.375, Math.cos(w) * 0.1]], 0.009, PAL.wall[0], 4, 2);
    }
    F.lathe(0, 0.395, 0, [[0.07, 0], [0.07, 0.1], [0.088, 0.112], [0.08, 0.14], [0.05, 0.185], [0.012, 0.215], [0, 0.22]], PAL.wall[0], { seg: lod ? 7 : 14 });
    for (let i = 0; i < 6; i++) if (!lod) F.rbox(Math.sin(i * TAU / 6) * 0.067, 0.415, Math.cos(i * TAU / 6) * 0.067, 0.024, 0.065, 0.024, 0.003, PAL.glassDark);
    F.ball(0, 0.63, 0, 0.026, PAL.gold, klein);
    F.rod([0, 0.64, 0], [0, 0.74, 0], 0.008, PAL.gold, stab);
    F.rod([-0.03, 0.7, 0], [0.03, 0.7, 0], 0.008, PAL.gold, stab);
    for (const s of [-1, 1]) {
      F.ball(s * 0.075, 0.175, 0.222, 0.032, weiss, { ...rund, sz: 0.5 });
      F.ball(s * 0.073, 0.168, 0.236, 0.019, tinte, { ...klein, sz: 0.5 });
      F.ball(s * 0.13, 0.125, 0.208, 0.026, rosa, { ...klein, sz: 0.4 });
    }
    F.ball(0, 0.118, 0.236, 0.022, PAL.door[1], { ...klein, sy: 1.2, sz: 0.4 });
  }), FIGUR);
  // fünf Kräne ringsum, jeder mit eigenem Gesicht am Führerhaus
  const farben = [senf, rot, blau, gruen, PAL.orange];
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * TAU + Math.PI;
    const [x, z] = [Math.sin(w) * 0.62, Math.cos(w) * 0.42];
    const zu = Math.atan2(-x, -z);
    const hoch = 1.22 + 0.06 * Math.sin(i * 2.1);
    const f = farben[i];
    F.rbox(x, 0.045, z, 0.17, 0.05, 0.17, 0.012, PAL.concrete);
    // Turm als Gitter
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (!lod || u === v) F.rod([x + u * 0.034, 0.09, z + v * 0.034], [x + u * 0.034, hoch, z + v * 0.034], 0.0095, f, { seg: 4, caps: true });
    if (!lod) for (let k = 0; k < 7; k++) {
      const [y, y2] = [0.12 + k * 0.15, 0.27 + k * 0.15];
      const q = k % 2 ? 1 : -1;
      F.rod([x - q * 0.034, y, z + 0.034], [x + q * 0.034, y2, z + 0.034], 0.006, f, { seg: 3 });
      F.rod([x + 0.034, y, z + q * 0.034], [x + 0.034, y2, z - q * 0.034], 0.006, f, { seg: 3 });
    }
    b.xf([x, hoch, z], [0, zu, 0], 1, () => {
      const vor = Math.hypot(x, z) - 0.2;
      F.rbox(0, -0.02, 0, 0.1, 0.12, 0.1, 0.02, f);
      F.rod([0, 0.09, -0.02], [0, 0.21, -0.02], 0.012, f, { r1: 0.007, seg: 5, caps: true });
      F.rod([0, 0.085, -0.22], [0, 0.085, vor], 0.013, f, { seg: 4, caps: true });
      F.rod([0, 0.21, -0.02], [0, 0.09, vor], 0.0045, tinte, { seg: 3 });
      F.rod([0, 0.21, -0.02], [0, 0.09, -0.2], 0.0045, tinte, { seg: 3 });
      F.rbox(0, 0.02, -0.2, 0.09, 0.075, 0.07, 0.01, PAL.concrete);
    });
    // Haken am Kuppelrand
    const weit = Math.hypot(x, z);
    const [ex, ez] = [x / weit, z / weit];
    F.rod([ex * 0.21, hoch + 0.085, ez * 0.21], [ex * 0.262, 0.69, ez * 0.262], 0.0055, tinte, { seg: 3 });
    F.ball(ex * 0.262, 0.69, ez * 0.262, 0.024, chrom, klein);
    // Gesicht, immer nach vorn
    for (const s of [-1, 1]) F.ball(x + s * 0.022, hoch + 0.05, z + 0.058, 0.013, tinte, { ...klein, ws: 5, hs: 3, sz: 0.6 });
    L.ball(x, hoch + 0.225, z - 0.02 * Math.cos(zu), 0.013, rot, { ws: 5, hs: 3, fest: true });
  }
  // zwei Bauhelme passen auf
  b.organisch(() => {
    for (const [x, z, f, r] of [[0.2, 0.44, blau, 0.075], [0.36, 0.38, senf, 0.06]]) {
      F.ball(x, 0.05 + r * 0.7, z, r, f, { ...rund, sy: 1.0 });
      F.ball(x, 0.05 + r * 1.9, z, r * 0.8, PAL.wall[1], rund);
      F.lathe(x, 0.05 + r * 2.2, z, [[r * 0.98, 0], [r * 0.86, r * 0.1], [r * 0.6, r * 0.55], [0, r * 0.72]], PAL.signYellow, { seg: lod ? 6 : 12 });
      for (const s of [-1, 1]) F.ball(x + s * r * 0.3, 0.05 + r * 1.95, z + r * 0.72, r * 0.13, tinte, { ws: 5, hs: 3, fest: true });
    }
  }, FIGUR);
  return { w: 1.68, d: 1.34, h: 1.54, fleck: [1.5, 0.95] };
}

// Essen. Das Grillo-Theater ist laut Adam bekannt, „weil es dort wunderbar knackige Brathähnchen gibt“. Vorhang auf!
function theaterhuehner(b) {
  const { F, L, lod } = b;
  // Bühne, Rahmen und roter Vorhang
  F.rbox(0, 0, 0, 1.64, 0.19, 1.0, 0.03, PAL.walnut);
  F.rbox(0, 0.185, 0, 1.58, 0.03, 0.95, 0.012, hellholz);
  if (!lod) for (let i = 1; i < 6; i++) F.box(-0.79 + i * 0.263, 0.2145, 0, 0.007, 0.002, 0.94, holz);
  for (const s of [-1, 1]) {
    F.rbox(s * 0.75, 0.2, -0.26, 0.12, 1.2, 0.14, 0.02, PAL.gold);
    F.ball(s * 0.75, 1.46, -0.26, 0.07, PAL.gold, rund);
    for (let i = 0; i < 3; i++) rohr(F, [[s * (0.63 - i * 0.12), 1.36, -0.3], [s * (0.655 - i * 0.075), 0.8, -0.28 + 0.02 * (i % 2)], [s * (0.665 - i * 0.055), 0.22, -0.29]], (t) => 0.075 - 0.02 * Math.sin(Math.PI * t), i % 2 ? PAL.roof[1] : rot, lod ? 5 : 6, 2);
    if (!lod) F.torus(s * 0.6, 0.76, -0.27, 0.1, 0.018, PAL.gold, { seg: 14, tube: 4, sz: 0.8 });
  }
  F.rbox(0, 1.33, -0.27, 1.5, 0.11, 0.12, 0.02, PAL.gold);
  for (let i = 0; i < 7; i++) {
    if (!lod || i % 2 === 0) F.ball(-0.6 + i * 0.2, 1.3, -0.23, 0.108, i % 2 ? rot : PAL.roof[1], { ws: lod ? 6 : 9, hs: lod ? 3 : 4, fest: true, sy: 0.85, sz: 0.4 });
    if (!lod) F.ball(-0.6 + i * 0.2, 1.2, -0.215, 0.022, PAL.gold, { ws: 5, hs: 3, fest: true });
  }
  F.box(0, 0.21, -0.4, 1.4, 1.2, 0.02, PAL.marine);
  // das Schild oben: ein Hähnchen auf dem Teller
  F.rod([0, 1.5, -0.24], [0, 1.5, -0.2], 0.12, PAL.chalk, { seg: lod ? 10 : 22, caps: true });
  F.rod([0, 1.5, -0.245], [0, 1.5, -0.21], 0.135, PAL.gold, { seg: lod ? 10 : 22, caps: true });
  F.ball(-0.01, 1.49, -0.195, 0.062, PAL.kuerbis[0], { ...rund, sy: 0.78, sz: 0.35 });
  for (const s of [-1, 1]) F.rod([s * 0.035, 1.5, -0.188], [s * 0.075, 1.55, -0.185], 0.013, PAL.kuerbis[0], { r1: 0.009, seg: 5, caps: true });
  // Rampenlichter
  for (let i = 0; i < 5; i++) {
    if (!lod) F.lathe(-0.6 + i * 0.3, 0.21, 0.43, [[0.05, 0], [0.045, 0.035], [0, 0.04]], PAL.gold, { seg: lod ? 6 : 12 });
    L.ball(-0.6 + i * 0.3, 0.252, 0.425, 0.026, PAL.haze, { ws: 5, hs: 3, fest: true });
  }
  // zwei knusprige Darsteller: Romeo mit Federhut, Julia mit Krone, Papiermanschetten an den Keulen
  const huhn = (x, dreh, dame) => b.organisch(() => b.xf([x, 0.215, 0.1], [0, dreh, 0], 1, () => {
    const [kruste, hell] = [PAL.kuerbis[1], PAL.wall[1]];
    for (const s of [-1, 1]) {
      F.ball(s * 0.085, 0.045, 0.05, 0.055, tinte, { ...klein, sy: 0.7, sz: 1.4 });
      F.rod([s * 0.08, 0.05, 0.02], [s * 0.085, 0.16, 0.01], 0.022, PAL.birch, stab);
      if (!lod) F.lathe(s * 0.085, 0.115, 0.01, [[0.045, 0], [0.05, 0.025], [0.036, 0.05], [0, 0.05]], weiss, { seg: 9 });
      F.ball(s * 0.095, 0.235, 0.01, 0.092, kruste, { ...rund, sy: 1.1 });
    }
    F.ball(0, 0.4, 0, 0.2, kruste, { ...stoff(lod, 12), sy: 1.12, sz: 0.92 });
    F.ball(0, 0.345, 0.055, 0.155, hell, { ...stoff(lod, 12), sz: 0.92 });
    augen(b, 0.076, 0.5, 0.168, 0.028);
    if (!lod) for (const s of [-1, 1]) F.ball(s * 0.118, 0.44, 0.158, 0.03, PAL.wall[2], { ws: 5, hs: 3, fest: true, sz: 0.4 });
    // Schnabel und Kehllappen: Man soll ja sehen, dass es Hähnchen sind
    F.rod([0, 0.458, 0.17], [0, 0.448, 0.262], 0.036, PAL.kuerbis[0], { r1: 0.006, seg: 6, caps: true });
    if (!lod) F.rod([0, 0.436, 0.17], [0, dame ? 0.42 : 0.408, 0.236], 0.026, PAL.roof[4], { r1: 0.006, seg: 6, caps: true });
    if (!lod) for (const s of [-1, 1]) F.ball(s * 0.018, 0.392, 0.19, 0.024, rot, { ...klein, sy: 1.5, sz: 0.7 });
    // Flügel: große Geste
    for (const s of [-1, 1]) {
      const h = (s > 0) === dame ? 0.66 : 0.34;
      rohr(F, [[s * 0.17, 0.45, 0.02], [s * 0.29, (0.45 + h) / 2 - 0.02, 0.07], [s * 0.3, h, 0.1]], (t) => 0.055 - 0.018 * t, kruste, lod ? 5 : 6, lod ? 1 : 2);
    }
    if (dame) {
      F.lathe(0, 0.595, 0, [[0.085, 0], [0.1, 0.075], [0.09, 0.075], [0.075, 0.02], [0, 0.02]], PAL.gold, { seg: lod ? 7 : 14 });
      for (let i = 0; i < 5; i++) F.ball(Math.sin(i * TAU / 5) * 0.096, 0.68, Math.cos(i * TAU / 5) * 0.096, 0.018, i % 2 ? rot : blau, klein);
      F.lathe(0, 0.22, 0, [[0.2, 0], [0.215, 0.02], [0.19, 0.06], [0.17, 0.05], [0, 0.05]], rosa, { seg: lod ? 9 : 18 });
    } else {
      F.lathe(0, 0.585, -0.01, [[0.15, 0], [0.15, 0.014], [0.09, 0.02], [0.085, 0.09], [0.05, 0.11], [0, 0.112]], PAL.door[2], { seg: lod ? 8 : 18 });
      rohr(F, [[0.07, 0.62, 0.02], [0.17, 0.74, -0.02], [0.24, 0.72, -0.08]], (t) => 0.024 - 0.012 * t, weiss, 6, 3);
      F.lathe(0, 0.555, 0.0, [[0.1, 0], [0.17, 0.0], [0.16, 0.018], [0, 0.03]], weiss, { seg: lod ? 9 : 18 });
      F.rod([0.29, 0.34, 0.13], [0.29, 0.62, 0.17], 0.01, PAL.fir, stab);
      F.ball(0.29, 0.65, 0.174, 0.042, rot, rund);
      F.ball(0.29, 0.655, 0.2, 0.02, PAL.roof[1], klein);
    }
  }), FIGUR);
  huhn(-0.32, 0.4, false);
  huhn(0.32, -0.4, true);
  return { w: 1.66, d: 1.02, h: 1.66, fleck: [1.55, 0.9] };
}

// Mainz. Die Kurbel der Münzpresse ging so schwer: „Mein Arm ist fast abgefallen.“ Das zählt als Training.
function hantelpresse(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.05, 1.0, 0.03, PAL.asphaltNeben);
  F.rbox(-0.12, 0.045, -0.12, 0.72, 0.09, 0.56, 0.02, PAL.darkMetal);
  // Gestell und Walzen, dazwischen die platte Münze
  for (const s of [-1, 1]) {
    F.rbox(-0.12 + s * 0.28, 0.12, -0.12, 0.12, 0.86, 0.36, 0.035, PAL.patina);
    F.ball(-0.12 + s * 0.28, 1.0, -0.12, 0.07, PAL.gold, { ...rund, sy: 0.7 });
    F.rod([-0.12 + s * 0.28, 0.72, 0.055], [-0.12 + s * 0.28, 0.72, 0.075], 0.07, PAL.gold, { seg: lod ? 8 : 16, caps: true });
    F.ball(-0.12 + s * 0.28, 0.72, 0.08, 0.028, PAL.brass, klein);
  }
  F.rbox(-0.12, 0.86, -0.12, 0.7, 0.09, 0.38, 0.03, PAL.gold);
  F.rod([-0.34, 0.64, -0.08], [0.1, 0.64, -0.08], 0.095, chrom, { seg: lod ? 10 : 22, caps: true });
  F.rod([-0.34, 0.42, -0.08], [0.1, 0.42, -0.08], 0.095, chrom, { seg: lod ? 10 : 22, caps: true });
  b.xf([-0.12, 0.53, 0.1], [-0.25, 0, 0], 1, () => {
    F.lathe(0, 0, 0, [[0, -0.012], [0.12, -0.012], [0.128, 0], [0.12, 0.012], [0, 0.012]], PAL.gold, { seg: lod ? 10 : 24, sz: 1.35 });
  });
  // die frische Münze schaut vorne heraus, noch ganz platt
  b.xf([-0.12, 0.24, 0.24], [-0.3, 0, 0], 1, () => {
    F.rod([0, 0, -0.012], [0, 0, 0.012], 0.12, PAL.gold, { seg: lod ? 10 : 24, caps: true });
    F.rod([0, 0, 0.011], [0, 0, 0.016], 0.1, PAL.brass, { seg: lod ? 10 : 24, caps: true });
    for (const s of [-1, 1]) {
      F.rod([s * 0.022, 0.035, 0.019], [s * 0.05, 0.05, 0.019], 0.006, tinte, stab);
      F.rod([s * 0.022, 0.035, 0.019], [s * 0.05, 0.02, 0.019], 0.006, tinte, stab);
    }
    rohr(F, [[-0.04, -0.035, 0.019], [-0.015, -0.025, 0.02], [0.012, -0.038, 0.02], [0.04, -0.028, 0.019]], 0.006, tinte, 5, 2);
  });
  F.rbox(-0.12, 0.13, 0.23, 0.3, 0.02, 0.16, 0.008, hellholz);
  // die Kurbel ist eine Hantel
  F.rod([0.2, 0.64, -0.08], [0.36, 0.64, -0.08], 0.034, chrom, { seg: 8, caps: true });
  b.xf([0.34, 0.64, -0.08], [0.55, 0, 0], 1, () => {
    F.rbox(0.0, -0.05, 0, 0.05, 0.46, 0.06, 0.015, PAL.darkMetal);
    F.rod([-0.03, 0.37, 0], [0.4, 0.37, 0], 0.019, chrom, { seg: 7, caps: true });
    for (const [x, r, f] of [[0.33, 0.13, rot], [0.375, 0.105, blau], [0.41, 0.075, senf]]) F.rod([x - 0.017, 0.37, 0], [x + 0.017, 0.37, 0], r, f, { seg: lod ? 9 : 20, caps: true });
  });
  // der Bär zieht mit beiden Pfoten, Schweißband und Muskelshirt
  b.organisch(() => b.xf([0.515, 0.05, 0.28], [0, -0.08, 0], 1, () => {
    for (const s of [-1, 1]) {
      F.ball(s * 0.095, 0.05, 0.03, 0.07, blau, { ...rund, sy: 0.7, sz: 1.4 });
      F.ball(s * 0.09, 0.14, 0.0, 0.08, hellholz, rund);
    }
    F.ball(0, 0.32, 0, 0.18, hellholz, { ...stoff(lod, 16), sy: 1.1, sz: 0.92 });
    F.ball(0, 0.31, 0.005, 0.187, rot, { ...stoff(lod, 16), sy: 0.92, sz: 0.93 });
    b.xf([0, 0.62, 0.02], [0.05, 0.05, 0], 0.92, () => {
      kopf(b, hellholz, { hell: PAL.birch, ohr: 'rund', zu: true, ws: 15 });
      F.torus(0, 0.095, 0, 0.18, 0.024, weiss, { seg: lod ? 9 : 18, tube: 4 });
      traene(F, 0.2, 0.03, 0.1, 1.5);
      traene(F, -0.21, 0.09, 0.08, 1.2);
    });
    arm(F, lod, [-0.15, 0.42, 0.0], [-0.25, 0.64, -0.06], [-0.13, 0.905, -0.165], hellholz, 0.042);
    arm(F, lod, [0.15, 0.42, 0.0], [0.26, 0.64, -0.06], [0.105, 0.905, -0.165], hellholz, 0.042);
  }), FIGUR);
  // Eiweißshake und eine Kugelhantel
  F.lathe(-0.66, 0.045, 0.3, [[0.055, 0], [0.065, 0.2], [0.06, 0.205], [0, 0.205]], PAL.wall[3], { seg: lod ? 7 : 14 });
  F.lathe(-0.66, 0.245, 0.3, [[0.066, 0], [0.066, 0.04], [0.03, 0.055], [0.026, 0.085], [0, 0.085]], tinte, { seg: lod ? 7 : 14 });
  F.ball(-0.5, 0.125, 0.38, 0.08, tinte, { ...rund, sy: 0.96 });
  rohr(F, [[-0.55, 0.17, 0.38], [-0.555, 0.25, 0.38], [-0.5, 0.275, 0.38], [-0.445, 0.25, 0.38], [-0.45, 0.17, 0.38]], 0.014, tinte, 6, 3);
  return { w: 1.66, d: 1.06, h: 1.1, fleck: [1.5, 0.9] };
}

// Wolfsburg. In der Autostadt sehen sogar die Nuggets aus „wie schöne kleine Felgen“. Dann gehören sie auch ans Auto.
function nuggetauto(b) {
  const { F, L, lod } = b;
  // das Tablett
  F.rbox(0, 0, 0, 1.64, 0.035, 1.0, 0.06, PAL.roof[0]);
  F.rbox(0, 0.034, 0, 1.54, 0.012, 0.9, 0.05, PAL.wall[1]);
  const panade = (x, y, z, r, dreh, felge) => b.xf([x, y, z], dreh, 1, () => {
    F.lathe(0, -0.035, 0, [[0, 0], [r * 0.8, 0], [r, 0.02], [r * 1.02, 0.045], [r * 0.86, 0.068], [0, 0.074]], PAL.kuerbis[1], { seg: lod ? 7 : 13 });
    if (!lod) for (let i = 0; i < 7; i++) {
      const w = i * 2.4;
      F.lathe(Math.sin(w) * r * 0.99, -0.01 + 0.012 * (i % 3), Math.cos(w) * r * 0.99, [[0.016, -0.012], [0.016, 0.006], [0, 0.014]], PAL.kuerbis[0], { seg: 4, facet: true });
    }
    if (felge) {
      for (let i = 0; i < 5; i++) if (!lod) {
        const w = (i / 5) * TAU;
        F.rod([0, 0.042, 0], [Math.sin(w) * r * 0.7, 0.036, Math.cos(w) * r * 0.7], r * 0.13, chrom, { r1: r * 0.09, seg: 5, caps: true });
      }
      if (lod) F.lathe(0, 0.036, 0, [[r * 0.74, 0], [r * 0.7, 0.01], [0, 0.012]], chrom, { seg: 7 });
      else F.torus(0, 0.036, 0, r * 0.72, r * 0.075, chrom, { seg: 16, tube: 3 });
      F.ball(0, 0.047, 0, r * 0.17, PAL.gold, { ...klein, sy: 0.6 });
    }
  });
  // das Auto ist eine Pommesschachtel auf Rädern
  b.xf([-0.12, 0.045, -0.02], [0, -0.38, 0], 1, () => {
    F.rbox(0, 0.13, 0, 0.98, 0.21, 0.46, 0.07, blau);
    F.rbox(0.02, 0.1, 0, 0.9, 0.05, 0.42, 0.02, PAL.darkMetal);
    F.rbox(-0.08, 0.33, 0, 0.52, 0.18, 0.4, 0.05, weiss);
    F.rbox(0.186, 0.35, 0, 0.012, 0.115, 0.31, 0.02, PAL.glassDark);
    for (const s of [-1, 1]) {
      F.rbox(-0.08, 0.355, s * 0.198, 0.4, 0.11, 0.012, 0.02, PAL.glassDark);
      F.rbox(-0.1, 0.35, s * 0.203, 0.03, 0.12, 0.012, 0.004, weiss);
      for (const x of [-0.3, 0.3]) panade(x, 0.125, s * 0.245, 0.125, [s * Math.PI / 2, 0, 0], true);
      L.ball(0.488, 0.25, s * 0.15, 0.042, PAL.haze, { ...rund, sx: 0.4, flat: true, k: 0.86 });
      F.ball(0.5, 0.25, s * 0.15, 0.021, tinte, { ...klein, sx: 0.5 });
      rohr(F, [[0.15, 0.36, s * 0.22], [0.17, 0.375, s * 0.29]], 0.01, tinte, 5, 1);
      F.ball(0.17, 0.38, s * 0.3, 0.032, blau, { ...klein, sx: 0.5 });
    }
    rohr(F, [[0.497, 0.2, -0.08], [0.503, 0.175, 0], [0.497, 0.2, 0.08]], 0.011, tinte, 5, 4);
    F.rbox(0.47, 0.115, 0, 0.06, 0.045, 0.44, 0.018, chrom);
    // auf dem Dach: Pommes als Gepäck
    F.rbox(-0.08, 0.508, 0, 0.34, 0.06, 0.26, 0.02, rot);
    for (let i = 0; i < (lod ? 5 : 11); i++) b.xf([-0.2 + (i % 4) * 0.08, 0.53, -0.08 + Math.floor(i / 4) * 0.075], [0.25 * Math.sin(i * 2.3), i, 0.3 * Math.sin(i * 1.7)], 1, () => F.box(0, 0, 0, 0.032, 0.2 + 0.04 * Math.sin(i * 3), 0.032, i % 3 ? PAL.signYellow : PAL.brass, { bottom: false }));
    for (const x of [-0.18, 0.02]) F.rod([x, 0.5, 0.15], [x, 0.5, -0.15], 0.012, PAL.walnut, stab);
    // die Antenne trägt ein Fähnchen
    F.rod([-0.42, 0.33, -0.16], [-0.5, 0.92, -0.19], 0.009, tinte, stab);
    F.ball(-0.502, 0.93, -0.19, 0.024, rot, klein);
    F.extrude([[-0.49, 0.885], [-0.71, 0.82], [-0.475, 0.755]], -0.196, -0.184, senf);
  });
  // das Ersatzrad und der Wagenheber: eine Gabel
  panade(0.54, 0.17, 0.16, 0.135, [1.18, 0, -0.18], true);
  panade(0.6, 0.082, -0.24, 0.12, [0, 0, 0], false);
  panade(-0.36, 0.082, 0.36, 0.105, [0, 0.4, 0], false);
  // Ketchup und Mechaniker-Maus
  F.lathe(-0.62, 0.044, 0.28, [[0.1, 0], [0.12, 0.05], [0.112, 0.055], [0.095, 0.03], [0, 0.03]], weiss, { seg: lod ? 8 : 18 });
  F.ball(-0.62, 0.075, 0.28, 0.095, rot, { ...rund, sy: 0.2 });
  b.organisch(() => b.xf([0.26, 0.046, 0.33], [0, -0.75, 0], 0.62, () => {
    rumpf(b, PAL.concrete, { hell: weiss, ws: 13 });
    b.xf([0, 0.5, 0.03], [0, 0, 0], 1, () => {
      kopf(b, PAL.concrete, { hell: weiss, ohr: 'rund', ws: 14 });
      F.lathe(0, 0.115, -0.01, [[0.165, 0], [0.15, 0.06], [0.06, 0.1], [0, 0.102]], PAL.door[2], { seg: lod ? 8 : 16 });
      F.ball(0, 0.128, 0.14, 0.09, PAL.door[2], { ...rund, sy: 0.18 });
    });
    arm(F, lod, [-0.15, 0.3, 0.06], [-0.25, 0.3, 0.12], [-0.2, 0.42, 0.2], PAL.concrete, 0.036);
    arm(F, lod, [0.15, 0.3, 0.06], [0.22, 0.2, 0.13], [0.12, 0.14, 0.2], PAL.concrete, 0.036);
    F.rod([-0.2, 0.36, 0.22], [-0.2, 0.62, 0.24], 0.018, chrom, stab);
    for (const s of [-1, 1]) F.rod([-0.2, 0.61, 0.24], [-0.2 + s * 0.045, 0.69, 0.245], 0.017, chrom, stab);
  }), FIGUR);
  return { w: 1.66, d: 1.04, h: 1.02, fleck: [1.55, 0.9] };
}

// Dortmund. Ein Schulranzen im Schaufenster: „In fünf Jahren kostet er wahrscheinlich auch wieder 500 Mark.“
function markranzen(b) {
  const { F, L, lod } = b;
  // das Podest mit Absperrkordel, wie im Museum
  F.lathe(0, 0, 0, [[0.6, 0], [0.6, 0.06], [0.57, 0.075], [0, 0.075]], PAL.marine, { seg: lod ? 14 : 32, sx: 1.12, sz: 0.76 });
  F.lathe(0, 0.07, -0.02, [[0.4, 0], [0.4, 0.13], [0.38, 0.145], [0, 0.145]], PAL.wall[0], { seg: lod ? 12 : 28, sx: 1.0, sz: 0.75 });
  F.torus(0, 0.15, -0.02, 0.402, 0.012, PAL.gold, { seg: lod ? 12 : 28, tube: 3, sz: 0.75 });
  // der Ranzen, stolz mit Krone
  b.organisch(() => b.xf([0, 0.215, -0.02], [0, -0.16, 0], 1, () => {
    F.rbox(0, 0, 0, 0.56, 0.62, 0.3, 0.09, PAL.door[2]);
    F.rbox(0, 0.0, 0.12, 0.44, 0.21, 0.12, 0.05, blau);
    F.rbox(0, 0.3, 0.03, 0.575, 0.34, 0.285, 0.1, rot);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.17, 0.17, 0.172, 0.065, 0.19, 0.022, 0.01, PAL.walnut);
      F.rbox(s * 0.17, 0.155, 0.185, 0.085, 0.07, 0.018, 0.01, PAL.gold);
      F.rbox(s * 0.3, 0.04, 0.02, 0.075, 0.24, 0.2, 0.035, blau);
      // Reflektoren
      L.rbox(s * 0.17, 0.03, 0.181, 0.07, 0.035, 0.006, 0.01, senf, { flat: true, k: 0.9 });
      F.ball(s * 0.085, 0.49, 0.172, 0.047, weiss, { ...rund, sz: 0.4 });
      F.ball(s * 0.08, 0.482, 0.189, 0.026, tinte, { ...klein, sz: 0.5 });
      if (!lod) F.ball(s * 0.08 - 0.008, 0.493, 0.201, 0.009, weiss, klein);
      F.ball(s * 0.165, 0.43, 0.168, 0.032, rosa, { ...klein, sz: 0.35 });
      F.rod([s * 0.13, 0.565, 0.166], [s * 0.055, 0.552, 0.17], 0.011, tinte, stab);
      // Arme in die Seiten gestemmt
      rohr(F, [[s * 0.33, 0.34, 0.03], [s * 0.46, 0.26, 0.07], [s * 0.36, 0.14, 0.12]], 0.02, tinte, 6, 4);
      F.ball(s * 0.355, 0.13, 0.122, 0.04, weiss, klein);
    }
    rohr(F, [[-0.06, 0.4, 0.176], [0, 0.375, 0.182], [0.07, 0.41, 0.175]], 0.011, tinte, 5, 4);
    rohr(F, [[-0.09, 0.635, -0.04], [-0.07, 0.71, -0.04], [0.07, 0.71, -0.04], [0.09, 0.635, -0.04]], 0.018, PAL.walnut, 6, 3);
    // die Krone
    b.xf([0.02, 0.705, -0.02], [0, 0, -0.1], 1, () => {
      F.lathe(0, 0, 0, [[0.12, 0], [0.125, 0.06], [0.112, 0.06], [0.108, 0.01], [0, 0.01]], PAL.gold, { seg: lod ? 8 : 18 });
      for (let i = 0; i < 6; i++) {
        const w = (i / 6) * TAU;
        if (!lod || i % 2) F.lathe(Math.sin(w) * 0.115, 0.05, Math.cos(w) * 0.115, [[0.032, 0], [0.004, 0.08], [0, 0.082]], PAL.gold, { seg: 4 });
        if (!lod) F.ball(Math.sin(w) * 0.115, 0.138, Math.cos(w) * 0.115, 0.016, i % 2 ? rot : gruen, { ws: 5, hs: 3, fest: true });
      }
      F.ball(0, 0.012, 0, 0.1, rot, { ...rund, sy: 0.5 });
    });
    // Schlüsselanhänger, ein Stern
    F.rod([0.24, 0.18, 0.165], [0.25, 0.08, 0.19], 0.006, chrom, stab);
    b.xf([0.25, 0.035, 0.195], [0, 0, 0.2], 1, () => F.extrude(Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.022 : 0.05), Math.cos(k * TAU / 10) * (k % 2 ? 0.022 : 0.05)]).reverse(), -0.01, 0.01, PAL.signYellow));
  }), FIGUR);
  // das Preisschild: Euro ist durchgestrichen, darüber wieder Mark
  b.xf([0.52, 0.07, 0.3], [-0.16, -0.3, 0], 1, () => {
    F.rod([0, 0, -0.03], [0, 0.2, -0.03], 0.014, chrom, stab);
    F.rbox(0, 0.13, 0, 0.42, 0.24, 0.024, 0.03, PAL.signYellow);
    druckschrift(F, '500 DM', 0.0, 0.19, 0.0285, 0.095, 0.0095, tinte);
    F.rod([-0.17, 0.165, 0.0285], [0.17, 0.165, 0.0285], 0.007, rot, stab);
  });
  // Kordel an drei Pfosten
  const pf = [[-0.7, 0.18], [-0.32, 0.46], [0.14, 0.52]];
  for (const [x, z] of pf) {
    F.lathe(x, 0, z, [[0.07, 0], [0.065, 0.02], [0.016, 0.035], [0.015, 0.34], [0, 0.345]], PAL.gold, { seg: lod ? 5 : 12 });
    F.ball(x, 0.37, z, 0.034, PAL.gold, rund);
  }
  for (let i = 0; i < 2; i++) {
    const [[x, z], [u, v]] = [pf[i], pf[i + 1]];
    rohr(F, [[x, 0.32, z], [(x + u) / 2, 0.21, (z + v) / 2 + 0.02], [u, 0.32, v]], 0.018, rot, 6, 5);
  }
  // davor spart eine kleine Maus schon mal
  b.organisch(() => b.xf([-0.52, 0, 0.3], [0, 0.75, 0], 0.5, () => {
    rumpf(b, PAL.wall[6], { hell: weiss, ws: 10 });
    b.xf([0, 0.5, 0.03], [-0.25, 0, 0], 1, () => kopf(b, PAL.wall[6], { hell: weiss, ohr: 'rund', ws: 13 }));
    F.rod([0.13, 0.14, 0.3], [0.13, 0.14, 0.33], 0.1, chrom, { seg: lod ? 7 : 14, caps: true });
    arm(F, lod, [0.15, 0.3, 0.06], [0.24, 0.24, 0.16], [0.2, 0.16, 0.27], PAL.wall[6], 0.036);
    arm(F, lod, [-0.15, 0.3, 0.06], [-0.16, 0.2, 0.18], [0.03, 0.14, 0.28], PAL.wall[6], 0.036);
  }), FIGUR);
  return { w: 1.56, d: 1.2, h: 1.1, fleck: [1.4, 0.95] };
}

// Erfurt. Diesen Crêpe gibt Adam nicht her: „Ich kann den dir nicht geben, der sieht zu perfekt aus.“ Also kommt er ins Museum.
function crepeglocke(b) {
  const { F, L, lod } = b;
  // die Säule
  F.lathe(0, 0, -0.04, [[0.44, 0], [0.44, 0.08], [0.36, 0.11], [0.3, 0.14], [0.27, 0.2], [0.27, 0.5], [0.31, 0.55], [0.41, 0.58], [0.41, 0.63], [0, 0.63]], PAL.wall[6], { seg: lod ? 10 : 26 });
  for (let i = 0; i < 12; i++) if (!lod) {
    const w = (i / 12) * TAU;
    F.rod([Math.sin(w) * 0.27, 0.2, -0.04 + Math.cos(w) * 0.27], [Math.sin(w) * 0.27, 0.5, -0.04 + Math.cos(w) * 0.27], 0.022, PAL.chalk, { seg: 6 });
  }
  F.lathe(0, 0.625, -0.04, [[0.36, 0], [0.37, 0.02], [0.35, 0.035], [0, 0.035]], PAL.gold, { seg: lod ? 14 : 32 });
  F.lathe(0, 0.655, -0.04, [[0.24, 0], [0.3, 0.02], [0.29, 0.03], [0.2, 0.016], [0, 0.016]], weiss, { seg: lod ? 14 : 30 });
  // der Crêpe: gefaltet, goldbraun, mit Gesicht und Krönchen aus Sahne
  b.organisch(() => b.xf([0, 0.685, -0.02], [-0.16, 0, 0], 1, () => {
    for (let i = 0; i < 3; i++) {
      const z = -0.05 + i * 0.045;
      const g = 1 - i * 0.045;
      F.extrude([[0, 0], [0.13 * g, 0.16], [0.215 * g, 0.31 * g], [0.13 * g, 0.365 * g], [0, 0.385 * g], [-0.13 * g, 0.365 * g], [-0.215 * g, 0.31 * g], [-0.13 * g, 0.16]], z - 0.02, z + 0.02, [PAL.kuerbis[1], PAL.wall[1], PAL.brass][i]);
      rohr(F, [[0.215 * g, 0.31 * g, z], [0.13 * g, 0.367 * g, z], [0, 0.387 * g, z], [-0.13 * g, 0.367 * g, z], [-0.215 * g, 0.31 * g, z]], 0.023, [PAL.kuerbis[1], PAL.wall[1], PAL.brass][i], lod ? 4 : 5, lod ? 1 : 2);
    }
    if (!lod) for (const [x, y, r] of [[0.1, 0.2, 0.026], [-0.09, 0.16, 0.018], [0.13, 0.29, 0.02], [-0.15, 0.29, 0.024], [0.01, 0.31, 0.018]]) F.ball(x, y, 0.06, r, PAL.kuerbis[1], { ...klein, sz: 0.12 });
    augen(b, 0.06, 0.235, 0.062, 0.022);
    for (const s of [-1, 1]) F.ball(s * 0.1, 0.19, 0.06, 0.024, PAL.wall[2], { ...klein, sz: 0.25 });
    rohr(F, [[-0.03, 0.185, 0.064], [0, 0.165, 0.067], [0.03, 0.185, 0.064]], 0.008, tinte, 5, 4);
    // Schokosoße und Zuckerperlen
    rohr(F, [[-0.17, 0.345, 0.05], [-0.09, 0.315, 0.064], [-0.04, 0.36, 0.062], [0.03, 0.325, 0.064], [0.09, 0.35, 0.06], [0.16, 0.32, 0.052]], 0.011, PAL.walnut, 5, 3);
    F.ball(0, 0.415, 0, 0.055, weiss, rund);
    F.ball(0, 0.46, 0, 0.034, weiss, klein);
    F.ball(0.012, 0.5, 0.004, 0.03, rot, klein);
  }), FIGUR);
  // die Glasglocke: nur Rippen und Glanz, damit man ihn sieht
  for (let i = 0; i < 3; i++) {
    const w = (i / 3) * Math.PI + Math.PI / 6;
    const p = (r, y, s) => [Math.sin(w) * r * s, 0.66 + y, -0.04 + Math.cos(w) * r * s];
    rohr(F, [p(0.33, 0, -1), p(0.33, 0.38, -1), p(0.24, 0.58, -1), p(0, 0.67, 1), p(0.24, 0.58, 1), p(0.33, 0.38, 1), p(0.33, 0, 1)], 0.0085, PAL.skyHorizon, 4, lod ? 1 : 2);
  }
  F.torus(0, 0.668, -0.04, 0.33, 0.013, PAL.skyHorizon, { seg: lod ? 12 : 30, tube: 4 });
  if (!lod) F.torus(0, 1.03, -0.04, 0.33, 0.0075, PAL.skyHorizon, { seg: lod ? 12 : 30, tube: 3 });
  F.ball(0, 1.365, -0.04, 0.04, PAL.gold, rund);
  F.rod([0, 1.31, -0.04], [0, 1.35, -0.04], 0.018, PAL.gold, stab);
  // Medaille an der Säule
  for (const s of [-1, 1]) F.rod([s * 0.09, 0.52, 0.255], [s * 0.012, 0.35, 0.275], 0.022, s < 0 ? rot : weiss, { seg: 4, caps: true });
  F.rod([0, 0.3, 0.26], [0, 0.3, 0.29], 0.075, PAL.gold, { seg: lod ? 9 : 20, caps: true });
  b.xf([0, 0.3, 0.295], [0, 0, 0], 1, () => F.extrude(Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.021 : 0.05), Math.cos(k * TAU / 10) * (k % 2 ? 0.021 : 0.05)]).reverse(), -0.008, 0.006, PAL.brass));
  // der Museumswärter passt auf: eine Bulldogge mit Mütze und Lätzchen
  b.organisch(() => b.xf([0.56, 0, 0.12], [0, -0.55, 0], 0.98, () => {
    rumpf(b, PAL.door[2], { hell: weiss, sohle: tinte, ws: 13 });
    for (let i = 0; i < 2; i++) F.ball(0, 0.14 + i * 0.11, 0.2 - i * 0.012, 0.017, PAL.gold, klein);
    b.xf([0, 0.5, 0.03], [0.05, 0.3, 0.05], 1, () => {
      kopf(b, PAL.wall[6], { hell: weiss, ohr: 'schlapp', ws: 13 });
      F.lathe(0, 0.12, 0, [[0.17, 0], [0.17, 0.045], [0.2, 0.1], [0.19, 0.115], [0, 0.12]], PAL.door[2], { seg: lod ? 9 : 18 });
      F.ball(0, 0.135, 0.13, 0.105, tinte, { ...rund, sy: 0.2 });
      F.ball(0, 0.185, 0.175, 0.024, PAL.gold, klein);
      F.rod([0.04, -0.11, 0.2], [0.07, -0.155, 0.225], 0.02, rosa, stab);
    });
    arm(F, lod, [-0.15, 0.3, 0.06], [-0.25, 0.22, 0.12], [-0.2, 0.12, 0.2], PAL.door[2], 0.045);
    arm(F, lod, [0.15, 0.3, 0.06], [0.28, 0.33, 0.1], [0.3, 0.48, 0.14], PAL.door[2], 0.045);
    F.ball(0.3, 0.5, 0.142, 0.05, weiss, rund);
  }), FIGUR);
  // links hängen schon Besucher an der Scheibe: zwei Gabeln mit großen Augen
  for (const [x, z, h, d] of [[-0.5, 0.16, 0.62, 0.45], [-0.62, -0.06, 0.52, 0.7]]) b.xf([x, 0, z], [0, d, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.08, 0], [0.075, 0.02], [0.02, 0.035], [0, 0.036]], chrom, { seg: lod ? 7 : 14 });
    F.rod([0, 0.02, 0], [0, h * 0.62, 0], 0.02, chrom, { r1: 0.013, seg: 7, caps: true });
    F.rbox(0, h * 0.6, 0, 0.13, 0.1, 0.026, 0.012, chrom);
    for (let i = 0; i < 4; i += lod ? 3 : 1) F.rod([-0.05 + i * 0.0335, h * 0.6 + 0.08, 0], [-0.05 + i * 0.0335, h * 0.6 + 0.23, 0], 0.0105, chrom, { r1: 0.006, seg: 5, caps: true });
    for (const s of [-1, 1]) {
      F.ball(s * 0.032, h * 0.6 + 0.055, 0.016, 0.03, weiss, { ...klein, sz: 0.5 });
      F.ball(s * 0.034, h * 0.6 + 0.065, 0.029, 0.017, tinte, { ...klein, sz: 0.5 });
    }
  });
  L.ball(0, 1.24, -0.04, 0.012, PAL.haze, klein);
  return { w: 1.62, d: 0.98, h: 1.42, fleck: [1.5, 0.85] };
}

// Augsburg. Nach dem Laden hat das Handy 15 %, der Laptop dafür 103 %. Wer hat da wen geladen?
function ladetausch(b) {
  const { F, L, lod } = b;
  // der Kaffeehaustisch
  F.lathe(0, 0, 0, [[0.3, 0], [0.28, 0.03], [0.07, 0.06], [0.05, 0.1], [0.05, 0.4], [0.16, 0.45], [0, 0.45]], PAL.darkMetal, { seg: lod ? 10 : 22 });
  F.lathe(0, 0.445, 0, [[0.6, 0], [0.62, 0.02], [0.6, 0.045], [0, 0.045]], PAL.walnut, { seg: lod ? 16 : 36, sx: 1.3, sz: 0.76 });
  F.lathe(0.24, 0.485, 0, [[0.36, 0], [0.35, 0.008], [0, 0.009]], weiss, { seg: lod ? 12 : 26, sz: 0.95 });
  // der Laptop, satt und kugelrund zufrieden
  b.organisch(() => b.xf([0.26, 0.492, -0.02], [0, -0.22, 0], 1, () => {
    F.rbox(0, 0, 0.06, 0.6, 0.075, 0.36, 0.035, chrom);
    F.rbox(0, 0.07, 0.08, 0.5, 0.012, 0.2, 0.004, PAL.darkMetal);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) if (!lod) F.box(-0.206 + i * 0.059, 0.08, 0.02 + r * 0.055, 0.045, 0.008, 0.042, PAL.concrete);
    b.xf([0, 0.07, -0.11], [-0.18, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.62, 0.48, 0.05, 0.05, chrom);
      F.ball(0, 0.23, -0.085, 0.27, chrom, { ...stoff(lod, 16), sy: 0.8, sz: 0.36 });
      L.rbox(0, 0.03, 0.026, 0.55, 0.42, 0.008, 0.03, PAL.signGreen, { flat: true, k: 0.86 });
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.16, 0.355, 0.034], [s * 0.115, 0.385, 0.036], [s * 0.07, 0.355, 0.034]], 0.011, weiss, 4, 3);
        F.ball(s * 0.19, 0.3, 0.031, 0.034, rosa, { ...klein, sz: 0.25 });
      }
      if (!lod) rohr(F, [[-0.06, 0.315, 0.034], [0, 0.285, 0.036], [0.06, 0.315, 0.034]], 0.011, weiss, 5, 4);
      pinselzahl(F, '103 %', 0, 0.085, 0.034, 0.125, 0.0105, weiss);
      // ein Bäuerchen aus Blitzen
      F.extrude([[0, 0], [0.05, 0.075], [0.022, 0.075], [0.05, 0.145], [-0.035, 0.05], [-0.003, 0.05], [-0.03, 0]].map(([x, y]) => [x + 0.2, y + 0.5]), -0.008, 0.012, PAL.signYellow);
    });
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.31, 0.2, -0.1], [s * 0.4, 0.12, 0.04], [s * 0.26, 0.11, 0.18]], 0.019, tinte, 6, 3);
      F.ball(s * 0.25, 0.108, 0.19, 0.036, weiss, klein);
    }
  }), FIGUR);
  // das Handy hängt leer gesaugt auf einem Kissen
  b.organisch(() => {
    F.ball(-0.5, 0.52, 0.04, 0.19, PAL.wall[3], { ...stoff(lod, 14), sy: 0.3, sz: 0.85 });
    b.xf([-0.52, 0.535, 0.02], [-0.5, 0.3, 0.13], 1, () => {
      F.rbox(0, 0, 0, 0.26, 0.46, 0.045, 0.045, tinte);
      L.rbox(0, 0.028, 0.0215, 0.226, 0.404, 0.006, 0.028, PAL.door[1], { flat: true, k: 0.8 });
      for (const s of [-1, 1]) {
        F.rod([s * 0.085, 0.315, 0.031], [s * 0.035, 0.3, 0.031], 0.0095, weiss, stab);
        F.rod([s * 0.03, 0.36 - 0.012, 0.031], [s * 0.09, 0.345 - 0.012, 0.031], 0.007, weiss, stab);
        rohr(F, [[s * 0.13, 0.22, 0.0], [s * 0.21, 0.13, 0.03], [s * 0.2, 0.02, 0.05]], 0.015, tinte, 6, 4);
        F.ball(s * 0.2, 0.005, 0.052, 0.03, weiss, klein);
      }
      rohr(F, [[-0.035, 0.235, 0.031], [0, 0.25, 0.032], [0.035, 0.235, 0.031]], 0.008, weiss, 5, 3);
      F.ball(0.02, 0.222, 0.033, 0.02, rosa, { ...klein, sy: 1.4, sz: 0.3 });
      if (!lod) pinselzahl(F, '15 %', 0, 0.09, 0.031, 0.075, 0.0075, weiss);
      traene(F, 0.098, 0.35, 0.034, 1.1);
    });
  }, FIGUR);
  // das Kabel pumpt vom Handy zum Laptop: kleine Wülste wandern hinüber
  const bahn = [[-0.5, 0.52, 0.2], [-0.42, 0.505, 0.36], [-0.2, 0.505, 0.4], [-0.06, 0.505, 0.3], [-0.02, 0.53, 0.14]];
  rohr(F, bahn, 0.013, weiss, 6, 5);
  for (const [x, z] of [[-0.41, 0.365], [-0.29, 0.402], [-0.15, 0.378]]) F.ball(x, 0.508, z, 0.03, gruen, { ...rund, sx: 1.25, sy: 0.9 });
  F.rbox(-0.022, 0.512, 0.13, 0.05, 0.035, 0.06, 0.01, weiss);
  // Kaffee ohne Koffein und ein Stück Kuchen
  F.lathe(0.02, 0.488, 0.36, [[0.055, 0], [0.09, 0.008], [0.085, 0.014], [0, 0.012]], weiss, { seg: lod ? 8 : 18, sz: 0.8 });
  F.lathe(0.02, 0.498, 0.355, [[0.03, 0], [0.05, 0.055], [0.044, 0.055], [0, 0.045]], PAL.door[0], { seg: lod ? 8 : 16 });
  if (!lod) F.lathe(0.02, 0.54, 0.355, [[0.042, 0], [0, 0.004]], PAL.trunk, { seg: lod ? 8 : 16 });
  // zwei Stühle
  for (const [x, w] of [[-0.62, 0.5], [0.66, -0.5]]) b.xf([x, 0, -0.3], [0, w, 0], 1, () => {
    F.lathe(0, 0.27, 0, [[0.15, 0], [0.155, 0.02], [0.14, 0.04], [0, 0.04]], hellholz, { seg: lod ? 7 : 18 });
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([u * 0.12, 0.003, v * 0.11], [u * 0.095, 0.28, v * 0.09], 0.013, PAL.darkMetal, stab);
    rohr(F, [[-0.12, 0.28, -0.1], [-0.13, 0.58, -0.14], [0, 0.68, -0.15], [0.13, 0.58, -0.14], [0.12, 0.28, -0.1]], 0.014, PAL.darkMetal, 5, 3);
    rohr(F, [[-0.12, 0.5, -0.13], [0, 0.53, -0.145], [0.12, 0.5, -0.13]], 0.012, PAL.darkMetal, 5, 3);
  });
  return { w: 1.72, d: 1.02, h: 1.22, fleck: [1.45, 0.8] };
}

// Braunschweig. LupoLeo-Gala, eine Künstlerin mit Hula-Hoop-Reifen: „100 Hula Hoop.“ „Und mit einer Person?“ Der Pinguin übt noch.
function reifenpinguin(b) {
  const { F, L, lod } = b;
  // die Manege mit Lichtern am Rand
  F.lathe(0, 0, 0, [[0.6, 0], [0.6, 0.12], [0.57, 0.135], [0, 0.135]], rot, { seg: lod ? 16 : 36, sx: 1.18, sz: 0.8 });
  F.lathe(0, 0.13, 0, [[0.52, 0], [0.52, 0.012], [0, 0.0125]], PAL.haze, { seg: lod ? 16 : 34, sx: 1.18, sz: 0.8 });
  for (let i = 0; i < 7; i++) {
    const w = (i / 6 - 0.5) * 2.7;
    if (!lod || i % 2) L.ball(Math.sin(w) * 0.714, 0.066, Math.cos(w) * 0.486, 0.03, PAL.haze, klein);
  }
  // der Pinguin, vor lauter Reifen kaum zu sehen
  b.organisch(() => {
    for (const s of [-1, 1]) F.ball(s * 0.095, 0.172, 0.07, 0.08, PAL.orange, { ...rund, sy: 0.42, sz: 1.35 });
    F.ball(0, 0.5, 0, 0.25, PAL.darkMetal, { ...stoff(lod, 14), sy: 1.35, sz: 0.92 });
    F.ball(0, 0.49, 0.075, 0.205, weiss, { ...stoff(lod, 14), sy: 1.45, sz: 0.88 });
    b.xf([0, 0.98, 0.02], [0, 0, 0.09], 1.12, () => {
      kopf(b, PAL.darkMetal, { ohr: 'ohne', mund: 'schnabel', ws: 16 });
      for (const s of [-1, 1]) F.ball(s * 0.075, 0.03, 0.128, 0.068, weiss, { ...rund, sz: 0.7 });
      // Stirnband mit Stern
      F.torus(0, 0.115, 0, 0.158, 0.02, senf, { seg: lod ? 9 : 18, tube: 4 });
      b.xf([0, 0.125, 0.182], [-0.35, 0, 0], 1, () => F.extrude(Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.02 : 0.046), Math.cos(k * TAU / 10) * (k % 2 ? 0.02 : 0.046)]).reverse(), -0.01, 0.008, rot));
      traene(F, 0.21, 0.09, 0.07, 1.3);
    });
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.19, 0.76, 0.03], [s * 0.36, 0.86, 0.05], [s * 0.45, 1.02, 0.06]], (t) => 0.05 - 0.018 * t, PAL.darkMetal, 6, 3);
    }
  }, FIGUR);
  // Reifen um den Bauch, jeder kippt ein wenig anders
  const bunt = [blau, senf, rot, gruen, PAL.roeschen[1], PAL.orange, PAL.patina, rosa];
  const m = lod ? 5 : 9;
  for (let i = 0; i < m; i++) {
    const t = i / (m - 1);
    const w = i * 2.1;
    b.xf([Math.sin(w) * 0.022, 0.27 + t * 0.4, 0.01 + Math.cos(w) * 0.018], [0.13 * Math.sin(i * 1.7), 0, 0.12 * Math.cos(i * 1.3)], 1, () => F.torus(0, 0, 0, 0.3 + 0.07 * Math.sin(Math.PI * t) + 0.012 * (i % 3), 0.0145, bunt[i % 8], { seg: lod ? 9 : 20, tube: 3 }));
  }
  // auch an den Flossen kreisen welche
  for (const s of [-1, 1]) for (let i = 0; i < (lod ? 1 : 3); i++) b.xf([s * (0.37 + i * 0.035), 0.88 + i * 0.05, 0.05], [0.25 * i, 0, -s * (0.75 + 0.14 * i)], 1, () => F.torus(0, 0, 0, 0.1 + 0.014 * i, 0.012, bunt[(i * 3 + (s > 0 ? 1 : 4)) % 8], { seg: lod ? 7 : 13, tube: 3 }));
  // der Vorrat: ein schiefer Stapel und ein Reifen, der wegrollt
  const v = lod ? 4 : 8;
  for (let i = 0; i < v; i++) F.torus(0.62 + 0.02 * Math.sin(i * 1.9), 0.152 + (i / v) * 0.36, -0.12 + 0.02 * Math.cos(i * 2.3), 0.17, 0.018, bunt[(i * 5 + 2) % 8], { seg: lod ? 7 : 16, tube: 3 });
  b.xf([-0.62, 0.3, -0.1], [Math.PI / 2, 0, 0.5], 1, () => F.torus(0, 0, 0, 0.165, 0.0155, rot, { seg: lod ? 10 : 24, tube: 4 }));
  // eine Maus staunt mit offenem Mund
  b.organisch(() => b.xf([-0.5, 0.14, 0.16], [0, 0.9, 0], 0.5, () => {
    F.ball(0, 0.18, 0, 0.18, PAL.wall[6], { ...stoff(lod, 10), sz: 0.92 });
    for (const s of [-1, 1]) F.ball(s * 0.12, 0.05, 0.17, 0.06, PAL.wall[6], { ...klein, sz: 1.35 });
    b.xf([0, 0.5, 0.03], [-0.35, 0, 0], 1, () => {
      kopf(b, PAL.wall[6], { hell: weiss, ohr: 'rund', ws: 10 });
      F.ball(0, -0.088, 0.21, 0.03, PAL.door[1], { ...klein, sy: 1.3, sz: 0.6 });
    });
    for (const s of [-1, 1]) arm(F, lod, [s * 0.15, 0.3, 0.06], [s * 0.26, 0.33, 0.12], [s * 0.2, 0.47, 0.16], PAL.wall[6], 0.036);
  }), FIGUR);
  return { w: 1.68, d: 1.06, h: 1.2, fleck: [1.5, 0.95] };
}

// Magdeburg. „Geil, hier ist ein ganzer Stand voller Mandarinen. Wirklich, die acht Meter Breite.“
function mandarinenberg(b) {
  const { F, lod } = b;
  // der Stand: Tresen aus Kisten, darüber eine Markise
  F.rbox(0, 0, -0.04, 1.6, 0.05, 0.86, 0.02, holz);
  F.rbox(0, 0.045, -0.06, 1.5, 0.34, 0.66, 0.02, hellholz);
  for (let i = 0; i < 4; i++) F.box(0, 0.075 + i * 0.078, 0.273, 1.44, 0.056, 0.014, i % 2 ? PAL.duerr[2] : PAL.duerr[1]);
  for (const x of [-0.71, -0.24, 0.24, 0.71]) F.box(x, 0.05, 0.281, 0.05, 0.33, 0.02, holz);
  for (const s of [-1, 1]) for (const z of [-0.34, 0.22]) F.rod([s * 0.74, 0.04, z], [s * 0.74, z > 0 ? 1.3 : 1.46, z], 0.022, holz, stab);
  // Markise in Bahnen, mit runden Zungen vorn
  const n = 8;
  for (let i = 0; i < n; i++) {
    const x = -0.735 + i * 0.21;
    const f = i % 2 ? PAL.chalk : PAL.orange;
    b.xf([x, 1.3, 0.3], [0, 0, 0], 1, () => {
      b.xf([0, 0.1, -0.355], [0.248, 0, 0], 1, () => F.box(0, -0.01, 0, 0.21, 0.02, 0.78, f, { bottom: true }));
      F.rod([0, 0.012, 0.022], [0, 0.012, 0.036], 0.103, f, { seg: lod ? 6 : 10, caps: true });
    });
  }
  // der Berg: lauter Mandarinen in Reihen, jede mit kleinem Stielansatz
  const frucht = (x, y, z, r, blatt, berg) => {
    F.ball(x, y, z, r, (Math.round(x * 90) + Math.round(y * 70)) % 3 ? PAL.orange : PAL.kuerbis[1], { ws: lod ? 6 : 7, hs: berg && !lod ? 3 : 4, ...(berg && { lat: [-0.9, Math.PI / 2] }), fest: true, sy: 0.86 });
    if (blatt && !lod) b.xf([x, y + r * 0.8, z], [0.5, x * 9, 0.5], 1, () => F.ball(0.03, 0.006, 0, 0.032, gruen, { ws: 4, hs: 2, fest: true, sy: 0.22, sz: 0.55 }));
  };
  F.lathe(0, 0.38, -0.08, [[0.66, 0], [0.5, 0.14], [0.27, 0.36], [0.1, 0.46], [0, 0.47]], PAL.kuerbis[0], { seg: lod ? 12 : 24, sz: 0.42 });
  const stufen = lod ? [[0.6, 0.42, 9], [0.36, 0.66, 5]] : [[0.65, 0.425, 11], [0.55, 0.53, 9], [0.44, 0.63, 7], [0.33, 0.73, 5], [0.2, 0.82, 3]];
  stufen.forEach(([r, y, k], e) => {
    for (let i = 0; i < k; i++) {
      const w = ((i + (e % 2 ? 0.5 : 0.1)) / k - 0.5) * 3.1;
      frucht(Math.sin(w) * r, y, -0.08 + Math.cos(w) * r * 0.42, 0.072, (i + e) % 5 === 0, true);
    }
  });
  // mittendrin taucht der Verkäufer auf: ein Waschbär mit Mandarine auf dem Kopf
  b.organisch(() => b.xf([0.02, 0.98, -0.05], [0.1, 0, -0.06], 0.95, () => {
    kopf(b, PAL.concrete, { hell: weiss, ohr: 'rund', ws: 13 });
    for (const s of [-1, 1]) F.ball(s * 0.085, 0.032, 0.128, 0.068, PAL.darkMetal, { ...rund, sx: 1.15, sy: 0.72, sz: 0.62 });
    for (const s of [-1, 1]) F.ball(s * 0.082, 0.04, 0.176, 0.03, weiss, { ...klein, sz: 0.4 });
    augen(b, 0.08, 0.038, 0.187, 0.02);
    F.ball(0, 0.235, 0.0, 0.066, PAL.orange, { ...rund, sy: 0.86 });
    F.ball(0.03, 0.296, 0.0, 0.034, gruen, { ...klein, sy: 0.24, sz: 0.55 });
    for (const s of [-1, 1]) {
      arm(F, lod, [s * 0.14, -0.16, 0.06], [s * 0.26, -0.1, 0.1], [s * 0.34, 0.03, 0.12], PAL.concrete, 0.036);
      F.ball(s * 0.35, 0.1, 0.125, 0.06, PAL.orange, { ...rund, sy: 0.86 });
    }
  }), FIGUR);
  // Kisten davor und ein paar Ausreißer
  b.xf([0.46, 0, 0.44], [0, -0.2, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.02, 0.26, 0.004, PAL.duerr[1]);
    for (const s of [-1, 1]) {
      for (const y of [0.028, 0.092]) F.box(0, y, s * 0.124, 0.42, 0.05, 0.012, PAL.duerr[2]);
      for (const y of [0.03, 0.094]) F.box(s * 0.204, y, 0, 0.012, 0.047, 0.236, PAL.duerr[1]);
    }
    for (let i = 0; i < 8; i++) frucht(-0.14 + (i % 4) * 0.093, 0.125 + 0.008 * (i % 2), -0.052 + Math.floor(i / 4) * 0.1, 0.055, i % 3 === 1);
  });
  for (const [x, z] of [[-0.62, 0.45], [0.1, 0.5]]) frucht(x, 0.052, z, 0.06, true);
  // eine Kundin, ein Igel: Die erste steckt schon auf den Stacheln
  b.organisch(() => b.xf([-0.33, 0, 0.45], [0, 0.65, 0], 0.62, () => {
    F.ball(0, 0.178, -0.04, 0.19, PAL.trunk, { ...stoff(lod, 14), sy: 0.92, sz: 1.1 });
    for (let i = 0; i < (lod ? 7 : 20); i++) {
      const [w, u] = [i * 2.4, 0.15 + (i / (lod ? 7 : 20)) * 1.1];
      const p = [Math.sin(w) * Math.sin(u), Math.cos(u), Math.cos(w) * Math.sin(u) - 0.25];
      F.rod([p[0] * 0.15, 0.17 + p[1] * 0.14, -0.04 + p[2] * 0.17], [p[0] * 0.25, 0.17 + p[1] * 0.25, -0.05 + p[2] * 0.27], 0.02, PAL.walnut, { r1: 0.003, seg: 4 });
    }
    F.ball(0, 0.16, 0.13, 0.12, PAL.wall[0], { ...rund, sy: 0.95 });
    F.ball(0, 0.15, 0.25, 0.027, tinte, klein);
    augen(b, 0.055, 0.2, 0.232, 0.02);
    for (const s of [-1, 1]) F.ball(s * 0.08, 0.044, 0.13, 0.042, PAL.wall[0], { ...klein, sz: 1.3 });
    F.ball(0.05, 0.43, -0.09, 0.085, PAL.orange, { ...rund, sy: 0.86 });
  }), FIGUR);
  return { w: 1.7, d: 1.24, h: 1.52, fleck: [1.55, 1.0] };
}

const stuecke = { fuenfkraene, theaterhuehner, hantelpresse, nuggetauto, markranzen, crepeglocke, ladetausch, reifenpinguin, mandarinenberg };
export const ortsstueckeWechsel2 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
