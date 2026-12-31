// Zweite Stücke für große Städte, dritter Teil (siehe ortsstuecke-wechsel1.js). Datum und Stelle in data-andenken-wechsel.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { pinselzahl } from './feinbau.js';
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
/** Glühende Schliere: ein weicher Strich aus kurzen Stäben im Leuchtnetz. */
const rohrIn = ({ L }, punkte, r, farbe) => punkte.slice(1).forEach((p, i) => L.rod(punkte[i], p, r, farbe, { seg: 4, flat: true, k: 0.97 }));

// New York City. Im Touristenbus zu, wo man hinausschauen möchte: „Ist ja klar. Hauptsache draußen ist Werbung drauf.“
function blindebus(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.03, 0.96, 0.05, PAL.asphaltNeben);
  for (let i = 0; i < 4; i++) F.box(-0.6 + i * 0.4, 0.028, 0.385, 0.22, 0.004, 0.035, weiss);
  b.xf([-0.02, 0.03, -0.12], [0, -0.16, 0], 1, () => {
    // der Bus, dick und rund
    F.rbox(0, 0.13, 0, 1.34, 0.72, 0.5, 0.11, blau);
    F.rbox(0, 0.1, 0, 1.24, 0.08, 0.46, 0.02, PAL.darkMetal);
    F.rbox(0, 0.84, 0, 1.1, 0.045, 0.4, 0.02, weiss);
    F.rbox(-0.2, 0.88, 0, 0.36, 0.06, 0.26, 0.02, chrom);
    for (const x of [-0.42, 0.4]) for (const s of [-1, 1]) {
      F.rod([x, 0.13, s * 0.19], [x, 0.13, s * 0.262], 0.13, tinte, { seg: lod ? 9 : 20, caps: true });
      F.rod([x, 0.13, s * 0.255], [x, 0.13, s * 0.272], 0.068, chrom, { seg: lod ? 7 : 14, caps: true });
    }
    // Front mit Gesicht: Der Bus sieht als Einziger etwas
    F.rbox(0.662, 0.46, 0, 0.03, 0.3, 0.42, 0.012, PAL.glassDark);
    for (const s of [-1, 1]) {
      F.ball(0.676, 0.6, s * 0.1, 0.075, weiss, { ...rund, sx: 0.35 });
      F.ball(0.699, 0.6, s * 0.09, 0.036, tinte, { ...klein, sx: 0.4 });
      L.ball(0.672, 0.27, s * 0.17, 0.045, PAL.haze, { ...rund, sx: 0.35, flat: true, k: 0.86 });
    }
    rohr(F, [[0.678, 0.36, -0.1], [0.688, 0.335, 0], [0.678, 0.36, 0.1]], 0.012, tinte, 5, 4);
    F.rbox(0.665, 0.14, 0, 0.06, 0.06, 0.46, 0.02, chrom);
    // die Seite ist ganz zugeklebt: eine riesige Brezel lacht über alle Fenster hinweg
    F.box(-0.06, 0.24, 0.252, 1.12, 0.54, 0.008, PAL.wall[1]);
    for (let i = 0; i < 9; i++) if (!lod) {
      const w = (i / 9) * TAU + 0.2;
      F.rod([-0.16 + Math.cos(w) * 0.28, 0.51 + Math.sin(w) * 0.2, 0.258], [-0.16 + Math.cos(w) * 0.42, 0.51 + Math.sin(w) * 0.252, 0.258], 0.012, PAL.orange, { seg: 4, caps: true });
    }
    rohr(F, [[-0.05, 0.38, 0.27], [-0.2, 0.52, 0.275], [-0.33, 0.6, 0.27], [-0.38, 0.47, 0.27], [-0.29, 0.35, 0.27], [-0.16, 0.33, 0.265], [-0.03, 0.35, 0.27], [0.06, 0.47, 0.27], [0.01, 0.6, 0.27], [-0.12, 0.52, 0.285], [-0.27, 0.38, 0.285]], 0.034, PAL.roof[4], 7, 2);
    if (!lod) for (const [x, y] of [[-0.36, 0.55], [-0.31, 0.38], [-0.12, 0.345], [0.03, 0.42], [0.03, 0.55], [-0.24, 0.56]]) F.ball(x, y, 0.303, 0.011, weiss, { ws: 5, hs: 3, fest: true });
    for (const s of [-1, 1]) F.ball(-0.16 + s * 0.115, 0.485, 0.29, 0.02, tinte, { ...klein, sz: 0.5 });
    // fünf Sterne in Reihe, für die Aussicht
    for (let i = 0; i < 4; i++) b.xf([0.2 + (i % 2) * 0.13, 0.64 - Math.floor(i / 2) * 0.13, 0.262], [0, 0, 0.15 * (i - 1.5)], 1, () => F.extrude(Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.024 : 0.055), Math.cos(k * TAU / 10) * (k % 2 ? 0.024 : 0.055)]).reverse(), -0.004, 0.012, i % 2 ? rot : PAL.signYellow));
    // ein Fahrgast hat eine Ecke hochgeklappt und schaut mit dem Fernrohr hinaus
    F.box(0.4, 0.44, 0.2535, 0.17, 0.2, 0.012, PAL.glassDark);
    b.xf([0.4, 0.645, 0.262], [-0.95, 0, 0], 1, () => F.box(0, 0, 0.0, 0.18, 0.14, 0.01, PAL.wall[1], { bottom: true }));
    b.organisch(() => {
      F.ball(0.4, 0.525, 0.25, 0.082, PAL.duerr[2], { ...rund, sz: 0.6 });
      for (const s of [-1, 1]) {
        F.ball(0.4 + s * 0.06, 0.6, 0.255, 0.026, PAL.duerr[1], { ...klein, sz: 0.6 });
        F.ball(0.4 + s * 0.075, 0.455, 0.275, 0.028, PAL.duerr[1], klein);
      }
      F.ball(0.434, 0.545, 0.296, 0.014, tinte, klein);
      F.ball(0.41, 0.505, 0.302, 0.019, tinte, { ...klein, sx: 1.2 });
    }, FIGUR);
    F.rod([0.366, 0.542, 0.285], [0.345, 0.528, 0.39], 0.022, PAL.gold, { r1: 0.03, seg: 8, caps: true });
    F.rod([0.349, 0.531, 0.375], [0.343, 0.527, 0.405], 0.037, tinte, { seg: 8, caps: true });
  });
  // eine Taube mit Schirmmütze liest die Werbung und hat Hunger
  b.organisch(() => b.xf([-0.52, 0.03, 0.35], [0, 2.35, 0], 1, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.035, 0.012, 0.01], [s * 0.03, 0.1, 0], 0.009, PAL.orange, stab);
      F.ball(s * 0.037, 0.012, 0.022, 0.024, PAL.orange, { ...klein, sy: 0.4, sz: 1.4 });
    }
    F.ball(0, 0.165, -0.01, 0.1, PAL.roof[3], { ...rund, sy: 0.92, sz: 1.25 });
    F.ball(0, 0.15, -0.14, 0.06, PAL.roof[3], { ...klein, sy: 0.4, sz: 1.5 });
    F.ball(0, 0.235, 0.06, 0.056, PAL.patina, rund);
    F.ball(0, 0.31, 0.075, 0.066, PAL.roof[3], rund);
    F.rod([0, 0.305, 0.13], [0, 0.298, 0.17], 0.017, PAL.orange, { r1: 0.004, seg: 6, caps: true });
    augen(b, 0.036, 0.325, 0.126, 0.014);
    F.lathe(0, 0.345, 0.07, [[0.06, 0], [0.05, 0.03], [0, 0.045]], rot, { seg: lod ? 7 : 12 });
    F.ball(0, 0.35, 0.13, 0.036, rot, { ...klein, sy: 0.25, sz: 1.2 });
    for (const s of [-1, 1]) F.ball(s * 0.092, 0.175, -0.02, 0.07, PAL.asphalt, { ...rund, sx: 0.35, sy: 0.8, sz: 1.35 });
  }), FIGUR);
  return { w: 1.66, d: 1.06, h: 1, fleck: [1.55, 0.9] };
}

// Soltau. Das Mikrofon braucht ein Stativ aus Klemmbausteinen: „Ich weiß schon ganz genau, wie ich keine Ahnung habe, wie ich das mache.“
function klotzstativ(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.6, 0], [0.6, 0.03], [0.58, 0.04], [0, 0.04]], gruen, { seg: lod ? 14 : 30, sx: 1.3, sz: 0.82 });
  const farben = [rot, blau, senf, gruen, PAL.orange, weiss, PAL.roeschen[1]];
  // ein Baustein mit Noppen obenauf
  const stein = (x, y, z, n, dreh, f, hoch = 0.092, noppen = true) => b.xf([x, y, z], dreh, 1, () => {
    if (noppen) F.rbox(0, 0, 0, n * 0.088, hoch, 0.17, 0.008, f);
    else F.box(0, 0, 0, n * 0.088, hoch, 0.17, f);
    if (noppen) for (let i = 0; i < n; i++) for (const s of [-1, 1]) if (!lod) F.rod([(i - (n - 1) / 2) * 0.088, hoch - 0.004, s * 0.043], [(i - (n - 1) / 2) * 0.088, hoch + 0.02, s * 0.043], 0.025, f, { seg: 6, caps: true });
  });
  // drei schiefe Beine, jeder Stein ein wenig versetzt
  for (const [k, [wx, wz]] of [[-0.3, 0.17], [0.27, 0.2], [0.0, -0.27]].entries()) for (let i = 0; i < 5; i++) {
    const t = i / 5.6;
    stein(-0.1 + wx * (1 - t), 0.038 + i * 0.092, wz * (1 - t), 2, [0, k * 0.8 + 0.09 * Math.sin(i * 2.4 + k), 0], farben[(i * 2 + k * 3) % 7], 0.092, i === 4);
  }
  stein(-0.1, 0.498, 0.0, 4, [0, 0.12, 0], senf);
  stein(-0.115, 0.59, 0.0, 2, [0, 0.5, 0.04], rot);
  stein(-0.09, 0.685, 0.0, 2, [0, -0.1, -0.05], blau);
  // das Mikrofon obenauf, mulmig ist ihm
  b.organisch(() => b.xf([-0.09, 0.79, 0], [0.05, 0.1, -0.16], 1, () => {
    F.lathe(0, 0, 0, [[0.052, 0], [0.058, 0.02], [0.05, 0.05], [0.068, 0.25], [0.076, 0.27], [0, 0.27]], tinte, { seg: lod ? 8 : 16 });
    F.torus(0, 0.28, 0, 0.082, 0.015, chrom, { seg: lod ? 9 : 18, tube: 4 });
    F.ball(0, 0.38, 0, 0.125, PAL.darkMetal, { ...stoff(lod, 16) });
    for (const s of [-1, 1]) {
      F.ball(s * 0.048, 0.4, 0.106, 0.036, weiss, { ...klein, sz: 0.55 });
      F.ball(s * 0.046, 0.388, 0.123, 0.018, tinte, { ...klein, sz: 0.55 });
      rohr(F, [[s * 0.062, 0.2, 0.02], [s * 0.17, 0.23, 0.05], [s * 0.21, 0.34, 0.06]], 0.014, tinte, 4, 3);
      F.ball(s * 0.212, 0.36, 0.062, 0.03, weiss, klein);
    }
    rohr(F, [[-0.03, 0.335, 0.115], [-0.01, 0.345, 0.12], [0.012, 0.333, 0.12], [0.032, 0.343, 0.114]], 0.008, weiss, 5, 2);
    traene(F, 0.128, 0.46, 0.03, 1.4);
    L.ball(0, 0.13, 0.066, 0.013, rot, klein);
  }), FIGUR);
  rohr(F, [[-0.09, 0.8, -0.07], [-0.2, 0.55, -0.32], [-0.42, 0.06, -0.3], [-0.62, 0.052, -0.02]], 0.011, tinte, 5, 5);
  // der Bär hält den letzten Stein und den Plan. Auf dem Plan steht ein Fragezeichen
  b.organisch(() => b.xf([0.5, 0.035, 0.1], [0, -0.45, 0], 1.0, () => {
    rumpf(b, holz, { hell: PAL.duerr[2], ws: 14 });
    b.xf([0, 0.5, 0.03], [0, -0.15, 0.13], 1, () => {
      kopf(b, holz, { hell: PAL.duerr[2], ohr: 'rund', ws: 14 });
      F.lathe(0, 0.115, -0.01, [[0.19, 0], [0.175, 0.055], [0.1, 0.105], [0, 0.115]], PAL.signYellow, { seg: lod ? 8 : 16 });
      F.lathe(0, 0.112, 0.035, [[0.2, 0], [0.2, 0.014], [0, 0.016]], PAL.signYellow, { seg: lod ? 8 : 16 });
    });
    arm(F, lod, [-0.15, 0.32, 0.06], [-0.25, 0.4, 0.12], [-0.24, 0.55, 0.16], holz, 0.042);
    arm(F, lod, [0.15, 0.3, 0.06], [0.2, 0.2, 0.17], [0.07, 0.2, 0.26], holz, 0.042);
  }), FIGUR);
  stein(0.215, 0.63, 0.12, 2, [0.1, -0.3, 0.25], PAL.orange);
  b.xf([0.4, 0.135, 0.36], [-0.32, -0.35, 0.04], 1, () => {
    F.box(0, 0, 0, 0.25, 0.27, 0.012, PAL.skyHorizon, { bottom: true });
    if (!lod) pinselzahl(F, '?', 0, 0.075, 0.013, 0.13, 0.011, blau);
  });
  // lose Steine am Boden
  for (const [x, z, n, w, f] of [[-0.665, 0.11, 2, 0.5, blau], [-0.56, 0.36, 3, -0.4, rot], [0.12, 0.42, 2, 0.9, weiss], [0.7, -0.17, 3, 1.2, senf], [0.52, -0.3, 2, 0.2, rot]]) stein(x, 0.038, z, n, [0, w, 0], f);
  stein(-0.545, 0.13, 0.35, 2, [0, 0.15, 0], gruen);
  return { w: 1.68, d: 1.1, h: 1.3, fleck: [1.5, 0.95] };
}

// Wien. „Adam, der Gehweg ist Lava.“ „Ja gut, dann fahr ich auf der Straße.“
function lavasteig(b) {
  const { F, L, lod } = b;
  // links die Straße, rechts der Gehweg, in dem es brodelt
  F.rbox(-0.46, 0, 0, 0.72, 0.05, 1.04, 0.03, PAL.asphaltNeben);
  for (let i = 0; i < 3; i++) F.box(-0.47, 0.048, -0.34 + i * 0.34, 0.035, 0.004, 0.19, weiss);
  F.rbox(-0.065, 0, 0, 0.1, 0.12, 1.04, 0.02, PAL.curb);
  F.rbox(0.42, 0, 0, 0.88, 0.06, 1.04, 0.03, PAL.walnut);
  L.rbox(0.415, 0.05, 0, 0.84, 0.032, 1.0, 0.012, PAL.orange, { flat: true, k: 0.92 });
  // Schollen aus Pflaster treiben darin
  const schollen = [[0.17, -0.36, 0.17, 0.16, 0.25], [0.66, -0.36, 0.19, 0.15, 0.2], [0.72, 0.06, 0.13, 0.16, -0.3], [0.14, 0.19, 0.12, 0.17, -0.2], [0.44, 0.4, 0.17, 0.12, 0.1]];
  for (const [i, [x, z, w, d, r]] of schollen.entries()) b.xf([x, 0.06, z], [0.05 * Math.sin(i * 2.3), r, 0.06 * Math.cos(i * 1.7)], 1, () => F.rbox(0, 0, 0, w, 0.06, d, 0.015, i % 2 ? PAL.sidewalk : PAL.stone));
  // Blasen, eine zerplatzt gerade
  for (const [x, z, r] of [[0.31, -0.2, 0.07], [0.6, 0.24, 0.075], [0.27, 0.3, 0.05], [0.63, -0.13, 0.045]]) L.ball(x, 0.08, z, r, PAL.kuerbis[1], { ...rund, sy: 0.75, flat: true, k: 0.96 });
  // glühende Schlieren und kleine Flammen
  for (const [z, x0, x1, f] of [[-0.46, 0.06, 0.78, PAL.signYellow], [-0.22, 0.42, 0.8, PAL.signYellow], [0.08, 0.05, 0.33, PAL.signYellow], [0.17, 0.52, 0.8, PAL.signYellow], [0.32, 0.4, 0.8, rot], [0.475, 0.06, 0.7, PAL.signYellow], [-0.1, 0.06, 0.24, rot]]) if (!lod) rohrIn(b, Array.from({ length: 5 }, (_, i) => [x0 + ((x1 - x0) * i) / 4, 0.082, z + (i % 2 ? 0.022 : -0.022)]), 0.013, f);
  for (const [x, z, g] of [[0.32, -0.42, 0.8], [0.58, 0.05, 1], [0.79, -0.18, 0.75], [0.3, 0.13, 0.7], [0.67, 0.44, 0.9]]) {
    if (!lod || (x > 0.5 && z < 0.1)) L.lathe(x, 0.08, z, [[0.05 * g, 0], [0.06 * g, 0.05 * g], [0.03 * g, 0.12 * g], [0, 0.2 * g]], rot, { seg: lod ? 5 : 8, flat: true, k: 0.95 });
    if (!lod) L.lathe(x + 0.006, 0.08, z + 0.03 * g, [[0.03 * g, 0], [0.036 * g, 0.035 * g], [0.016 * g, 0.075 * g], [0, 0.12 * g]], PAL.signYellow, { seg: 7, flat: true, k: 0.97 });
  }
  // vorn läuft sie schon über den Rand
  for (const [x, l] of [[0.16, 0.05], [0.29, 0.075], [0.4, 0.045], [0.56, 0.07], [0.7, 0.05]]) if (!lod || l > 0.06) L.rbox(x, 0.088 - l, 0.514, 0.1, l, 0.03, 0.012, PAL.orange, { flat: true, k: 0.92 });
  // auf der einen sicheren Insel: ein Laternenpfahl, an dem ein Kätzchen klebt
  F.lathe(0.44, 0.05, 0.02, [[0.13, 0], [0.12, 0.07], [0.05, 0.09], [0.042, 0.16], [0, 0.16]], PAL.fir, { seg: lod ? 8 : 16 });
  F.rod([0.44, 0.2, 0.02], [0.44, 1.32, 0.02], 0.024, PAL.fir, { seg: 7, caps: true });
  F.lathe(0.44, 1.3, 0.02, [[0.05, 0], [0.1, 0.02], [0.1, 0.035], [0, 0.036]], PAL.fir, { seg: lod ? 7 : 14 });
  L.lathe(0.44, 1.335, 0.02, [[0.075, 0], [0.105, 0.15], [0, 0.15]], PAL.haze, { seg: lod ? 7 : 14, flat: true, k: 0.94 });
  F.lathe(0.44, 1.484, 0.02, [[0.13, 0], [0.12, 0.02], [0.05, 0.07], [0.018, 0.09], [0, 0.12]], PAL.fir, { seg: lod ? 7 : 14 });
  b.organisch(() => b.xf([0.44, 0.52, 0.1], [0, 0.1, 0], 0.88, () => {
    F.ball(0, 0.12, 0.04, 0.15, PAL.concrete, { ...stoff(lod, 14), sy: 1.25, sz: 0.85 });
    F.ball(0, 0.13, 0.1, 0.1, weiss, { ...rund, sy: 1.3 });
    b.xf([0, 0.43, 0.06], [0, 0, 0.1], 0.98, () => {
      kopf(b, PAL.concrete, { ohr: 'spitz', ws: 14 });
      if (!lod) for (const x of [-0.05, 0, 0.05]) F.rod([x, 0.135, 0.125], [x * 0.8, 0.178, 0.06], 0.012, PAL.asphalt, stab);
    });
    for (const s of [-1, 1]) {
      arm(F, lod, [s * 0.13, 0.22, 0.05], [s * 0.16, 0.24, -0.08], [s * 0.03, 0.27, -0.13], PAL.concrete, 0.034);
      arm(F, lod, [s * 0.1, 0.0, 0.05], [s * 0.18, -0.02, -0.02], [s * 0.05, 0.02, -0.12], PAL.concrete, 0.04);
    }
    // der Schwanz steht steil, die Spitze raucht
    rohr(F, [[0.08, 0.02, -0.05], [0.24, -0.09, -0.03], [0.3, 0.06, 0.0], [0.26, 0.2, 0.0]], (t) => 0.032 - 0.008 * t, PAL.concrete, 6, 3);
    F.ball(0.262, 0.215, 0, 0.032, tinte, klein);
    for (const [x, y, r] of [[0.275, 0.285, 0.026], [0.25, 0.345, 0.034], [0.285, 0.415, 0.026]]) F.ball(x, y, 0, r, PAL.chalk, klein);
  }), FIGUR);
  // auf der Straße: der Hase rollt gemütlich vorbei und winkt
  b.xf([-0.46, 0.05, 0.05], [0, 0.35, 0], 1, () => {
    F.rbox(0, 0.05, 0, 0.13, 0.03, 0.56, 0.012, rot);
    for (const z of [-0.22, 0.24]) F.rod([-0.02, 0.055, z], [0.02, 0.055, z], 0.055, tinte, { seg: lod ? 8 : 16, caps: true });
    F.rod([0, 0.07, 0.25], [0, 0.62, 0.19], 0.016, chrom, { seg: 6, caps: true });
    F.rod([-0.15, 0.61, 0.19], [0.15, 0.61, 0.19], 0.015, tinte, { seg: 6, caps: true });
    L.ball(0, 0.55, 0.222, 0.026, PAL.haze, klein);
    b.organisch(() => b.xf([0, 0.075, -0.1], [0, 0, 0], 0.92, () => {
      for (const s of [-1, 1]) {
        F.ball(s * 0.055, 0.04, 0.04, 0.05, weiss, { ...klein, sz: 1.5, sy: 0.8 });
        F.rod([s * 0.055, 0.05, 0], [s * 0.07, 0.2, 0], 0.045, PAL.birch, { seg: 7, caps: true });
      }
      F.ball(0, 0.33, 0, 0.15, PAL.birch, { ...stoff(lod, 14), sy: 1.2, sz: 0.88 });
      F.ball(0, 0.32, 0.06, 0.1, weiss, { ...rund, sy: 1.25 });
      b.xf([0, 0.63, 0.02], [0, 0.3, 0], 0.94, () => {
        kopf(b, PAL.birch, { ohr: 'lang', ws: 14 });
      });
      arm(F, lod, [0.12, 0.42, 0.03], [0.2, 0.42, 0.14], [0.13, 0.57, 0.3], PAL.birch, 0.033);
      arm(F, lod, [-0.12, 0.42, 0.03], [-0.25, 0.5, 0.06], [-0.26, 0.66, 0.08], PAL.birch, 0.033);
    }), FIGUR);
  });
  return { w: 1.74, d: 1.08, h: 1.62, fleck: [1.6, 1.0] };
}

// Zürich. „Darf ich hier in die Taskleiste gehen?“ „Ah, das ist kein Touchscreen.“ Die Fingerabdrücke sind trotzdem drauf.
function keintouch(b) {
  const { F, L, lod } = b;
  // der Bildschirm auf zwei Füßen
  for (const s of [-1, 1]) {
    F.rbox(-0.18 + s * 0.36, 0, -0.14, 0.12, 0.05, 0.5, 0.02, PAL.darkMetal);
    F.rbox(-0.18 + s * 0.36, 0.045, -0.17, 0.06, 0.44, 0.06, 0.012, PAL.darkMetal);
  }
  b.organisch(() => b.xf([-0.18, 0.44, -0.14], [0, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 1.18, 0.86, 0.1, 0.05, tinte);
    L.rbox(0, 0.05, 0.047, 1.08, 0.76, 0.01, 0.02, PAL.skyTop, { flat: true, k: 0.84 });
    // Taskleiste mit bunten Kacheln, eine lachende Mitte
    L.box(0, 0.056, 0.054, 1.066, 0.1, 0.008, PAL.marine, { flat: true, k: 0.9 });
    for (let i = 0; i < 7; i++) L.box(-0.44 + i * 0.105, 0.076, 0.061, 0.06, 0.06, 0.006, [senf, gruen, rot, weiss, PAL.orange, rosa, PAL.kohl[1]][i], { flat: true, k: 0.92 });
    // er ist kitzlig
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.26 - 0.075, 0.55, 0.064], [s * 0.26, 0.62, 0.066], [s * 0.26 + 0.075, 0.55, 0.064]], 0.018, tinte, 5, 5);
      F.ball(s * 0.37, 0.45, 0.058, 0.055, rosa, { ...rund, sz: 0.2 });
    }
    F.extrude([[-0.13, 0.46], [-0.1, 0.38], [0, 0.34], [0.1, 0.38], [0.13, 0.46]], 0.052, 0.066, tinte);
    F.ball(0, 0.375, 0.064, 0.055, rot, { ...rund, sy: 0.5, sz: 0.2 });
    traene(F, 0.38, 0.6, 0.07, 1.5);
    traene(F, -0.39, 0.62, 0.07, 1.2);
    // lauter Pfotenabdrücke rund um die Leiste
    for (const [x, y, w] of [[0.33, 0.24, 0.3], [0.16, 0.22, -0.3], [-0.12, 0.23, 0.1], [-0.36, 0.25, -0.2], [0.43, 0.36, 0.6]]) b.xf([x, y, 0.0615], [0, 0, w], 1, () => {
      F.ball(0, 0, 0, 0.034, PAL.skyHorizon, { ...klein, sz: 0.12 });
      if (!lod) for (let i = 0; i < 3; i++) F.ball(-0.03 + i * 0.03, 0.042 + (i === 1 ? 0.01 : 0), 0, 0.013, PAL.skyHorizon, { ws: 5, hs: 3, fest: true, sz: 0.2 });
    });
    // kleine Arme aus dem Rahmen wehren ab
    rohr(F, [[-0.58, 0.4, 0.02], [-0.68, 0.5, 0.06], [-0.6, 0.62, 0.1]], 0.022, tinte, 6, 4);
    F.ball(-0.595, 0.64, 0.105, 0.045, weiss, klein);
  }), FIGUR);
  // das Schild daneben: Pfote durchgestrichen
  F.lathe(-0.68, 0, 0.3, [[0.11, 0], [0.1, 0.03], [0.016, 0.045], [0.014, 0.36], [0, 0.36]], chrom, { seg: lod ? 8 : 16 });
  F.rod([-0.68, 0.46, 0.29], [-0.68, 0.46, 0.31], 0.13, weiss, { seg: lod ? 10 : 24, caps: true });
  b.xf([-0.68, 0.46, 0.313], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.115, 0.016, rot, { seg: lod ? 10 : 24, tube: 4 }));
  F.ball(-0.68, 0.438, 0.312, 0.038, tinte, { ...klein, sx: 1.15, sz: 0.2 });
  for (let i = 0; i < 3; i++) F.ball(-0.716 + i * 0.036, 0.49 + (i === 1 ? 0.012 : 0), 0.312, 0.015, tinte, { ws: 5, hs: 3, fest: true, sz: 0.3 });
  F.rod([-0.76, 0.54, 0.319], [-0.6, 0.38, 0.319], 0.013, rot, stab);
  // die Kuh steht auf einem Hocker und drückt trotzdem
  F.lathe(0.5, 0, 0.2, [[0.17, 0], [0.16, 0.13], [0.18, 0.145], [0.17, 0.17], [0, 0.17]], hellholz, { seg: lod ? 9 : 20 });
  b.organisch(() => b.xf([0.5, 0.165, 0.2], [0, -0.5, 0], 0.96, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.075, 0.0, 0.0], [s * 0.075, 0.05, 0.0], 0.056, tinte, { seg: 8, caps: true });
      F.rod([s * 0.075, 0.045, 0.0], [s * 0.075, 0.17, 0.0], 0.05, weiss, { seg: 8, caps: true });
    }
    F.ball(0, 0.31, 0, 0.17, weiss, { ...stoff(lod, 14), sy: 1.12, sz: 0.88 });
    for (const [x, y, z, r] of [[0.1, 0.35, 0.1, 0.07], [-0.12, 0.27, 0.07, 0.065], [0.0, 0.36, -0.12, 0.09]]) F.ball(x, y, z, r, PAL.trunk, { ...rund, sz: 0.55 });
    F.torus(0, 0.445, 0.01, 0.115, 0.022, rot, { seg: lod ? 8 : 16, tube: 4 });
    F.lathe(0, 0.335, 0.14, [[0.055, 0], [0.045, 0.03], [0.03, 0.075], [0, 0.085]], PAL.gold, { seg: lod ? 7 : 12 });
    F.ball(0, 0.332, 0.14, 0.017, PAL.brass, klein);
    b.xf([0, 0.61, 0.03], [0, -0.22, 0.05], 0.95, () => {
      kopf(b, weiss, { mund: 'ruessel', ohr: 'schlapp', ws: 14 });
      F.ball(0.09, 0.08, 0.1, 0.09, PAL.trunk, { ...rund, sz: 0.75 });
      for (const s of [-1, 1]) rohr(F, [[s * 0.075, 0.155, 0], [s * 0.125, 0.205, 0], [s * 0.115, 0.26, 0.01]], (t) => 0.026 - 0.014 * t, PAL.haze, 6, 2);
    });
    arm(F, lod, [-0.13, 0.4, 0.04], [-0.27, 0.37, -0.02], [-0.42, 0.33, -0.09], weiss, 0.042);
    arm(F, lod, [0.13, 0.4, 0.04], [0.22, 0.3, 0.09], [0.15, 0.22, 0.14], weiss, 0.042);
    F.ball(-0.44, 0.325, -0.1, 0.052, tinte, klein);
  }), FIGUR);
  return { w: 1.78, d: 0.92, h: 1.32, fleck: [1.5, 0.9] };
}

// London. „Es gibt nichts Schöneres als einen Selfie-Stick auf den Mülleimer zu stellen. Und dann auch noch schief.“
function schieferstick(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.58, 0], [0.58, 0.03], [0.56, 0.04], [0, 0.04]], PAL.sidewalk, { seg: lod ? 14 : 30, sx: 1.3, sz: 0.82 });
  // der Mülleimer, geschmeichelt
  b.organisch(() => {
    F.lathe(-0.12, 0.035, 0, [[0.23, 0], [0.24, 0.03], [0.24, 0.06], [0.22, 0.07], [0.255, 0.56], [0.27, 0.57], [0.27, 0.61], [0, 0.61]], PAL.fir, { seg: lod ? 11 : 26 });
    F.lathe(-0.12, 0.635, 0, [[0.275, 0], [0.285, 0.02], [0.24, 0.1], [0.12, 0.15], [0, 0.158]], PAL.patina, { seg: lod ? 11 : 26 });
    for (const y of [0.13, 0.55]) F.torus(-0.12, y, 0, y > 0.3 ? 0.257 : 0.229, 0.012, PAL.gold, { seg: lod ? 11 : 26, tube: 4 });
    for (let i = 0; i < 7; i++) if (!lod) {
      const w = (i - 3) * 0.62 + Math.PI;
      F.rod([-0.12 + Math.sin(w) * 0.228, 0.15, Math.cos(w) * 0.228], [-0.12 + Math.sin(w) * 0.254, 0.53, Math.cos(w) * 0.254], 0.012, PAL.patina, { seg: 4, caps: true });
    }
    // der Einwurf ist sein Mund
    F.ball(-0.12, 0.31, 0.222, 0.085, tinte, { ...rund, sx: 1.25, sy: 0.55, sz: 0.3 });
    F.ball(-0.12, 0.285, 0.236, 0.05, rosa, { ...klein, sy: 0.4, sz: 0.35 });
    for (const s of [-1, 1]) {
      F.ball(-0.12 + s * 0.085, 0.445, 0.228, 0.05, weiss, { ...rund, sz: 0.5 });
      F.ball(-0.12 + s * 0.075, 0.458, 0.247, 0.027, tinte, { ...klein, sz: 0.5 });
      if (!lod) F.ball(-0.12 + s * 0.075 - 0.008, 0.47, 0.259, 0.009, weiss, klein);
      F.ball(-0.12 + s * 0.17, 0.37, 0.18, 0.035, PAL.awning[0], { ...klein, sz: 0.4 });
    }
  }, FIGUR);
  // der Selfiestick lehnt windschief im Deckel, das Telefon klammert sich fest
  F.rod([-0.1, 0.73, 0.0], [0.24, 1.38, 0.03], 0.017, chrom, { seg: 7, caps: true });
  F.rod([-0.118, 0.705, 0.0], [-0.04, 0.845, 0.006], 0.028, tinte, { seg: 7, caps: true });
  F.rod([-0.082, 0.765, 0.02], [-0.078, 0.772, 0.036], 0.013, rot, stab);
  F.ball(0.24, 1.38, 0.03, 0.032, tinte, klein);
  b.organisch(() => b.xf([0.262, 1.43, 0.045], [0.08, 0.12, -0.62], 1, () => {
    F.rbox(0, -0.05, 0, 0.13, 0.05, 0.07, 0.012, tinte);
    F.rbox(0, -0.02, 0, 0.44, 0.25, 0.038, 0.04, PAL.darkMetal);
    L.rbox(0, 0.004, 0.018, 0.395, 0.205, 0.006, 0.028, PAL.skyTop, { flat: true, k: 0.86 });
    // schwindlig: ein Auge ist eine Schnecke, das andere auch
    for (const s of [-1, 1]) {
      F.ball(s * 0.085, 0.125, 0.026, 0.05, weiss, { ...rund, sz: 0.25 });
      rohr(F, Array.from({ length: 9 }, (_, i) => [s * 0.085 + Math.cos(i * 0.95) * i * 0.0046, 0.125 + Math.sin(i * 0.95) * i * 0.0046, 0.041]), 0.006, tinte, 4, 1);
      F.ball(s * 0.155, 0.075, 0.025, 0.024, rosa, { ...klein, sz: 0.25 });
      rohr(F, [[s * 0.215, 0.09, 0], [s * 0.27, 0.05, 0.03], [s * 0.21, -0.03, 0.05]], 0.014, tinte, 5, 3);
    }
    rohr(F, [[-0.05, 0.052, 0.028], [-0.02, 0.066, 0.03], [0.015, 0.05, 0.03], [0.05, 0.064, 0.028]], 0.008, tinte, 5, 2);
  }), FIGUR);
  // Sternchen kreisen um das Telefon
  for (let i = 0; i < 4; i++) {
    const w = i * 1.57 + 0.5;
    if (!lod || i % 2) b.xf([0.31 + Math.cos(w) * 0.2, 1.74 + Math.sin(w) * 0.035, 0.05 + Math.sin(w) * 0.12], [0, 0, i], 1, () => F.extrude(Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.015 : 0.035), Math.cos(k * TAU / 10) * (k % 2 ? 0.015 : 0.035)]).reverse(), -0.008, 0.008, PAL.signYellow));
  }
  // Fuchs und Taube legen den Kopf schief, dann stimmt das Bild wieder
  b.organisch(() => {
    b.xf([0.44, 0.035, 0.16], [0, 0.25, 0], 0.86, () => {
      rumpf(b, PAL.roof[2], { hell: weiss, sohle: tinte, ws: 13 });
      b.xf([0.05, 0.49, 0.03], [-0.16, -0.25, -0.55], 1, () => kopf(b, PAL.roof[2], { hell: weiss, ohr: 'spitz', innen: PAL.wall[2], ws: 14 }));
      for (const s of [-1, 1]) arm(F, lod, [s * 0.15, 0.3, 0.06], [s * 0.22, 0.2, 0.13], [s * 0.09, 0.14, 0.2], PAL.roof[2], 0.038);
      rohr(F, [[0.12, 0.08, -0.12], [0.3, 0.09, -0.12], [0.38, 0.24, -0.06]], (t) => 0.05 + 0.035 * Math.sin(Math.PI * t) - 0.02 * t, PAL.roof[2], 7, 4);
      F.ball(0.385, 0.27, -0.05, 0.05, weiss, rund);
    });
    b.xf([-0.56, 0.035, 0.2], [0, 0.6, 0], 1.05, () => {
      for (const s of [-1, 1]) {
        F.rod([s * 0.035, 0.012, 0.01], [s * 0.03, 0.1, 0], 0.009, PAL.orange, stab);
        F.ball(s * 0.037, 0.012, 0.022, 0.024, PAL.orange, { ...klein, sy: 0.4, sz: 1.4 });
      }
      F.ball(0, 0.165, -0.01, 0.1, PAL.roof[3], { ...rund, sy: 0.92, sz: 1.25 });
      F.ball(0, 0.15, -0.14, 0.06, PAL.roof[3], { ...klein, sy: 0.4, sz: 1.5 });
      F.ball(0, 0.235, 0.06, 0.056, PAL.patina, rund);
      b.xf([0, 0.3, 0.075], [0, 0, -0.5], 1, () => {
        F.ball(0, 0.01, 0, 0.066, PAL.roof[3], rund);
        F.rod([0, 0.005, 0.055], [0, -0.002, 0.095], 0.017, PAL.orange, { r1: 0.004, seg: 6, caps: true });
        augen(b, 0.036, 0.025, 0.051, 0.014);
      });
      for (const s of [-1, 1]) F.ball(s * 0.092, 0.175, -0.02, 0.07, PAL.asphalt, { ...rund, sx: 0.35, sy: 0.8, sz: 1.35 });
    });
  }, FIGUR);
  return { w: 1.6, d: 0.98, h: 1.82, fleck: [1.45, 0.9] };
}

// Paris. „Leute, welch Wunder: Wir gehen immer weiter darauf zu und es wird einfach nicht kleiner.“ Vielleicht läuft er ja mit.
function laufturm(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.6, 0], [0.6, 0.03], [0.58, 0.04], [0, 0.04]], PAL.grass[0], { seg: lod ? 14 : 30, sx: 1.34, sz: 0.8 });
  // ein Kiesweg mit Fußspuren führt ihm hinterher
  for (let i = 0; i < 7; i++) F.lathe(-0.66 + i * 0.2, 0.036, 0.14 + 0.03 * Math.sin(i * 1.4), [[0.105, 0], [0.095, 0.012], [0, 0.0125]], PAL.haze, { seg: lod ? 7 : 12, sz: 0.85 });
  const braun = PAL.duerr[1];
  const dunkel = PAL.duerr[0];
  // der Turm rennt: Körper vorgebeugt, vier Beine enden in Turnschuhen
  b.organisch(() => b.xf([0.28, 0.075, 0], [0, -0.12, -0.1], 1, () => {
    const knie = [[-0.2, 0.09, -0.3, 0.17, 0.1], [0.2, 0.1, 0.33, 0.055, 0.12], [-0.17, -0.1, -0.13, 0.055, -0.13], [0.19, -0.1, 0.2, 0.2, -0.12]];
    for (const [i, [kx, kz, fx, fy, fz]] of knie.entries()) {
      rohr(F, [[Math.sign(kx) * 0.13, 0.52, kz * 0.75], [kx * 1.1, 0.34, kz * 1.1], [fx, fy + 0.04, fz]], (t) => 0.036 + 0.012 * t, i > 1 ? dunkel : braun, lod ? 5 : 7, lod ? 2 : 4);
      b.xf([fx + 0.03, fy, fz], [0, Math.PI / 2, 0], 1, () => b.xf([0, 0, 0], [[0.5, -0.05, -0.05, -0.35][i], 0, 0], 1, () => {
        F.rbox(0, -0.05, 0.01, 0.1, 0.03, 0.2, 0.01, weiss);
        F.ball(0, 0.0, 0.03, 0.062, [rot, rot, PAL.roof[1], PAL.roof[1]][i], { ...rund, sx: 0.78, sy: 0.75, sz: 1.45 });
        if (!lod) for (const z of [0.02, 0.06]) F.rod([-0.03, 0.043, z], [0.03, 0.043, z], 0.008, weiss, { seg: 4, caps: true });
      }));
    }
    // erste Plattform mit Bögen, dann die beiden Stockwerke
    F.rbox(0, 0.5, 0, 0.42, 0.05, 0.34, 0.012, dunkel);
    F.rbox(0, 0.545, 0, 0.37, 0.025, 0.3, 0.008, braun);
    for (const z of [-0.15, 0.15]) rohr(F, [[-0.15, 0.4, z], [-0.09, 0.48, z], [0.09, 0.48, z], [0.15, 0.4, z]], 0.014, dunkel, 5, 3);
    const stock = (y0, y1, r0, r1) => {
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) F.rod([u * r0, y0, v * r0 * 0.85], [u * r1, y1, v * r1 * 0.85], 0.021, braun, { r1: 0.016, seg: 5, caps: true });
      const n = lod ? 1 : 3;
      for (let k = 0; k < n; k++) {
        const [t, t2] = [k / n, (k + 1) / n];
        const [a, c] = [r0 + (r1 - r0) * t, r0 + (r1 - r0) * t2];
        const [y, y2] = [y0 + (y1 - y0) * t, y0 + (y1 - y0) * t2];
        for (const v of [-1, 1]) for (const u of [-1, 1]) F.rod([u * a, y, v * a * 0.85], [-u * c, y2, v * c * 0.85], 0.009, dunkel, { seg: 3 });
        for (const u of [-1, 1]) for (const v of [-1, 1]) if (!lod) F.rod([u * a, y, v * a * 0.85], [u * c, y2, -v * c * 0.85], 0.009, dunkel, { seg: 3 });
      }
    };
    stock(0.565, 0.86, 0.145, 0.092);
    F.rbox(0, 0.855, 0, 0.25, 0.04, 0.22, 0.01, dunkel);
    stock(0.89, 1.42, 0.08, 0.026);
    F.rbox(0, 1.41, 0, 0.105, 0.045, 0.1, 0.01, dunkel);
    F.lathe(0, 1.45, 0, [[0.036, 0], [0.036, 0.05], [0.02, 0.075], [0.007, 0.09], [0.005, 0.18], [0, 0.19]], braun, { seg: lod ? 6 : 10 });
    L.ball(0, 1.645, 0, 0.018, PAL.haze, klein);
    // Gesicht über der ersten Plattform, Schweißband darüber
    for (const s of [-1, 1]) {
      F.ball(s * 0.056 + 0.015, 0.74, 0.108, 0.048, weiss, { ...rund, sz: 0.5 });
      F.ball(s * 0.056 - 0.002, 0.738, 0.126, 0.025, tinte, { ...klein, sz: 0.5 });
      F.ball(s * 0.105 + 0.01, 0.665, 0.118, 0.026, rosa, { ...klein, sz: 0.4 });
      // Arme schwingen mit
      rohr(F, [[s * 0.115, 0.72, 0.03], [s * 0.24, 0.66 + s * 0.03, 0.07], [s * 0.25 + 0.05, 0.75 + s * 0.05, 0.13]], 0.021, dunkel, 6, 4);
      F.ball(s * 0.25 + 0.055, 0.765 + s * 0.05, 0.135, 0.038, weiss, klein);
    }
    rohr(F, [[-0.045, 0.655, 0.126], [0.005, 0.632, 0.13], [0.055, 0.66, 0.124]], 0.011, tinte, 5, 4);
    F.rbox(0, 0.795, 0, 0.225, 0.032, 0.195, 0.01, rot);
    traene(F, -0.17, 0.86, 0.05, 1.5);
    traene(F, -0.21, 0.76, 0.02, 1.2);
  }), FIGUR);
  // dahinter keucht eine Schnecke mit Rucksack und Stadtplan
  b.organisch(() => b.xf([-0.5, 0.045, 0.16], [0, 1.05, 0], 0.95, () => {
    rohr(F, [[0, 0.03, -0.24], [0, 0.04, -0.05], [0, 0.05, 0.12], [0, 0.17, 0.2], [0, 0.26, 0.2]], (t) => 0.028 + 0.035 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.022 * t, PAL.wall[0], 8, 3);
    F.rod([-0.055, 0.19, -0.05], [0.055, 0.19, -0.05], 0.135, PAL.kuerbis[1], { seg: lod ? 9 : 20, caps: true });
    for (const s of [-1, 1]) {
      b.xf([s * 0.057, 0.19, -0.05], [0, 0, Math.PI / 2], 1, () => { F.torus(0, 0, 0, 0.095, 0.017, PAL.roof[4], { seg: lod ? 8 : 16, tube: 3 }); F.torus(0, 0, 0, 0.045, 0.017, PAL.roof[4], { seg: lod ? 6 : 12, tube: 3 }); });
      F.rod([s * 0.03, 0.3, 0.2], [s * 0.05, 0.4, 0.22], 0.013, PAL.wall[0], stab);
      F.ball(s * 0.052, 0.415, 0.224, 0.033, weiss, klein);
      F.ball(s * 0.05, 0.413, 0.246, 0.018, tinte, { ...klein, sz: 0.6 });
    }
    F.ball(0, 0.28, 0.205, 0.075, PAL.wall[0], rund);
    F.ball(0, 0.255, 0.27, 0.024, PAL.door[1], { ...klein, sy: 1.1, sz: 0.5 });
    F.rod([0.0, 0.23, 0.275], [0.02, 0.2, 0.295], 0.014, rosa, stab);
    traene(F, 0.1, 0.34, 0.2, 1.3);
    // der Plan
    for (const s of [-1, 1]) b.xf([s * 0.052, 0.075, 0.31], [-0.5, s * 0.35, 0], 1, () => {
      F.box(0, 0, 0, 0.105, 0.13, 0.008, PAL.chalk, { bottom: true });
      if (!lod) F.rod([-0.035, 0.03 + s * 0.02, 0.006], [0.035, 0.09, 0.006], 0.006, s < 0 ? blau : rot, { seg: 4 });
    });
  }), FIGUR);
  return { w: 1.62, d: 0.98, h: 1.76, fleck: [1.5, 0.9] };
}

// Tokio. Eine Dattel in Plastik in Plastik in der Tüte: „Das ist ja richtig Matrjoschka Deluxe.“
function tuetenpuppen(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.06, 0.86, 0.04, PAL.walnut);
  F.rbox(0, 0.055, 0, 1.56, 0.02, 0.78, 0.02, rot);
  // die Tüten: außen die größte, jede mit Schleife, Gesicht und Glanz
  const puppe = (x, z, g, haut, band, dreh, auf) => b.organisch(() => b.xf([x, 0.072, z], [0, dreh, 0], g, () => {
    F.lathe(0, 0, 0, [[0.17, 0], [0.235, 0.05], [0.265, 0.2], [0.235, 0.38], [0.175, 0.49], ...(auf ? [[0.19, 0.53], [0.178, 0.53], [0.16, 0.48], [0, 0.46]] : [[0.185, 0.58], [0.17, 0.72], [0.1, 0.83], [0.045, 0.86], [0, 0.862]])], haut, { seg: lod ? 8 : 18 });
    // Knicke im Plastik, die glänzen
    if (!lod) rohr(F, [[-0.2, 0.09, 0.135], [-0.225, 0.22, 0.14], [-0.19, 0.37, 0.14]], 0.0095, weiss, 4, 2);
    // Bauch: ein Etikett mit Blume
    F.ball(0, 0.2, 0.2, 0.115, weiss, { ...klein, sy: 1.05, sz: 0.62 });
    for (let i = 0; i < 5; i++) if (!lod) F.ball(Math.sin(i * TAU / 5) * 0.045, 0.2 + Math.cos(i * TAU / 5) * 0.045, 0.265, 0.028, band, { ws: 5, hs: 3, fest: true, sz: 0.4 });
    F.ball(0, 0.2, 0.272, 0.022, senf, { ...klein, sz: 0.5 });
    if (auf) return;
    F.ball(0, 0.63, 0.1, 0.13, PAL.haze, { ...rund, sz: 0.68 });
    augen(b, 0.048, 0.65, 0.178, 0.017);
    for (const s of [-1, 1]) F.ball(s * 0.08, 0.605, 0.165, 0.024, rosa, { ...klein, sz: 0.4 });
    rohr(F, [[-0.025, 0.592, 0.182], [0, 0.578, 0.186], [0.025, 0.592, 0.182]], 0.0075, PAL.door[1], 4, 2);
    // oben zugebunden, das Kopftuch ist der Zipfel
    F.torus(0, 0.505, 0, 0.182, 0.02, band, { seg: lod ? 8 : 18, tube: lod ? 3 : 4 });
    for (const s of [-1, 1]) F.ball(s * 0.055, 0.5, 0.2, 0.045, band, { ...klein, sx: 1.3, sy: 0.8, sz: 0.5 });
    if (!lod) F.torus(0, 0.848, 0, 0.044, 0.015, band, { seg: 10, tube: 4 });
    for (let i = 0; i < 5; i += lod ? 2 : 1) {
      const w = (i / 5) * TAU;
      F.rod([Math.sin(w) * 0.022, 0.85, Math.cos(w) * 0.022], [Math.sin(w) * 0.075, 0.94, Math.cos(w) * 0.075], 0.012, haut, { r1: 0.024, seg: 5, caps: true });
    }
  }), FIGUR);
  puppe(-0.53, -0.1, 1.28, PAL.skyHorizon, rot, 0.2, false);
  puppe(-0.02, -0.02, 0.96, PAL.wall[4], blau, 0.06, false);
  puppe(0.36, 0.06, 0.7, PAL.wall[5], PAL.roeschen[0], -0.12, false);
  // die kleinste ist offen, und drin sitzt die Dattel, natürlich auch in Folie
  puppe(0.64, 0.14, 0.42, PAL.wall[3], senf, -0.3, true);
  b.organisch(() => b.xf([0.64, 0.275, 0.14], [0, -0.3, -0.08], 1, () => {
    F.ball(0, 0.09, 0, 0.082, PAL.roof[4], { ...stoff(lod, 12), sy: 1.4 });
    for (const s of [-1, 1]) if (!lod) rohr(F, [[s * 0.03, 0.18, 0.045], [s * 0.05, 0.12, 0.062], [s * 0.04, 0.03, 0.06]], 0.006, PAL.trunk, 4, 2);
    augen(b, 0.03, 0.115, 0.072, 0.016);
    F.ball(0, 0.07, 0.078, 0.02, tinte, { ...klein, sy: 1.1, sz: 0.5 });
    F.ball(0, 0.063, 0.085, 0.011, rosa, { ...klein, sz: 0.5 });
    for (const s of [-1, 1]) rohr(F, [[s * 0.07, 0.1, 0.02], [s * 0.12, 0.13, 0.03], [s * 0.125, 0.185, 0.03]], 0.009, PAL.trunk, 5, 2);
    F.rod([0, 0.2, 0], [0.012, 0.235, 0], 0.01, PAL.duerr[2], stab);
  }), FIGUR);
  // der abgenommene Deckel liegt daneben, dazu eine Schere
  b.organisch(() => b.xf([0.38, 0.07, 0.32], [0, 0.5, 0], 0.5, () => {
    F.lathe(0, 0, 0, [[0.19, 0], [0.185, 0.07], [0.17, 0.2], [0.1, 0.31], [0.045, 0.34], [0, 0.342]], PAL.wall[3], { seg: lod ? 8 : 18 });
    if (!lod) F.torus(0, 0.33, 0, 0.044, 0.018, senf, { seg: 10, tube: 4 });
    F.ball(0, 0.36, 0, 0.05, PAL.wall[3], { ...klein, sy: 0.7 });
    F.ball(0, 0.12, 0.1, 0.11, PAL.haze, { ...rund, sz: 0.8 });
    augen(b, 0.045, 0.135, 0.18, 0.018);
  }), FIGUR);
  b.xf([-0.14, 0.088, 0.31], [Math.PI / 2, 0, -0.9], 1, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.05, -0.08, s * 0.006], [-s * 0.03, 0.17, s * 0.006], 0.012, chrom, { r1: 0.004, seg: 4, caps: true });
      b.xf([s * 0.062, -0.115, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.036, 0.0105, PAL.orange, { seg: lod ? 5 : 14, tube: lod ? 3 : 4 }));
    }
    F.rod([0, 0.03, -0.016], [0, 0.03, 0.016], 0.013, PAL.gold, { seg: 7, caps: true });
  });
  // dahinter ein kleiner Paravent mit roter Sonne, abends leuchtet sie
  F.rbox(0.42, 0.07, -0.33, 0.66, 0.74, 0.03, 0.01, PAL.chalk);
  L.rod([0.42, 0.47, -0.32], [0.42, 0.47, -0.31], 0.17, rot, { seg: lod ? 11 : 28, caps: true });
  for (const x of [0.09, 0.42, 0.75]) F.rod([x, 0.06, -0.33], [x, 0.85, -0.33], 0.019, PAL.walnut, stab);
  return { w: 1.76, d: 0.9, h: 1.32, fleck: [1.6, 0.8] };
}

// Miami. „Warum blähen Busse eigentlich immer?“ Druckluft? „Kenne ich aus meinem Körper.“
function pupsbus(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.03, 0.98, 0.05, PAL.asphaltNeben);
  for (let i = 0; i < 4; i++) F.box(-0.6 + i * 0.4, 0.028, 0.41, 0.22, 0.004, 0.035, weiss);
  b.organisch(() => b.xf([0.2, 0.03, -0.08], [0, -0.3, 0], 1, () => {
    // ein aufgeblähter Bus: hinten kneift er, vorn schaut er unschuldig
    F.rbox(0, 0.12, 0, 1.0, 0.62, 0.48, 0.16, PAL.kohl[1]);
    F.ball(-0.02, 0.44, 0, 0.5, PAL.kohl[1], { ...stoff(lod, 18), sy: 0.72, sz: 0.62 });
    F.rbox(0, 0.1, 0, 0.92, 0.08, 0.45, 0.02, PAL.darkMetal);
    F.rbox(0.0, 0.28, 0, 1.03, 0.05, 0.5, 0.02, weiss);
    for (const x of [-0.3, 0.3]) for (const s of [-1, 1]) {
      F.rod([x, 0.12, s * 0.2], [x, 0.12, s * 0.29], 0.12, tinte, { seg: lod ? 9 : 20, caps: true });
      F.rod([x, 0.12, s * 0.28], [x, 0.12, s * 0.298], 0.062, chrom, { seg: lod ? 7 : 14, caps: true });
    }
    // Fenster auf der Seite, hinter jedem hält sich jemand die Nase zu
    for (let i = 0; i < 3; i++) {
      const x = -0.27 + i * 0.25;
      F.rbox(x, 0.42, 0.262, 0.2, 0.2, 0.06, 0.03, weiss);
      F.rbox(x, 0.44, 0.28, 0.165, 0.16, 0.05, 0.02, PAL.glassDark);
      const f = [PAL.birch, PAL.wall[2], PAL.duerr[2]][i];
      F.ball(x, 0.505, 0.295, 0.062, f, { ...rund, sz: 0.5 });
      for (const s of [-1, 1]) {
        F.ball(x + s * 0.045, 0.563, 0.308, 0.019, f, { ...klein, sz: 0.6 });
        F.rod([x + s * 0.034, 0.527, 0.325], [x + s * 0.014, 0.518, 0.329], 0.0055, tinte, stab);
      }
      F.ball(x + 0.008, 0.492, 0.33, 0.02, weiss, klein);
      F.ball(x - 0.014, 0.488, 0.33, 0.016, weiss, klein);
    }
    // Gesicht vorn, die Backen dick
    F.rbox(0.49, 0.44, 0, 0.05, 0.2, 0.36, 0.02, PAL.glassDark);
    for (const s of [-1, 1]) {
      F.ball(0.52, 0.55, s * 0.088, 0.068, weiss, { ...rund, sx: 0.4 });
      F.ball(0.541, 0.572, s * 0.088 + 0.012, 0.032, tinte, { ...klein, sx: 0.4 });
      F.ball(0.485, 0.31, s * 0.155, 0.062, rosa, { ...rund, sx: 0.5 });
      L.ball(0.505, 0.215, s * 0.17, 0.036, PAL.haze, { ...klein, sx: 0.4, flat: true, k: 0.86 });
    }
    F.torus(0.52, 0.335, 0, 0.026, 0.013, tinte, { seg: lod ? 7 : 12, tube: 4 });
    F.rbox(0.0, 0.765, 0, 0.5, 0.07, 0.24, 0.03, weiss);
    // der Auspuff
    F.rod([-0.47, 0.17, 0.08], [-0.6, 0.17, 0.08], 0.036, chrom, { r1: 0.046, seg: 8, caps: true });
  }), FIGUR);
  // die Wolke, zufrieden mit sich
  b.organisch(() => b.xf([-0.46, 0.3, -0.22], [0, 0.1, 0], 1.3, () => {
    for (const [x, y, z, r] of [[0, 0.12, 0, 0.14], [-0.14, 0.09, 0.02, 0.105], [0.12, 0.05, 0.02, 0.09], [-0.05, 0.22, -0.02, 0.1], [0.07, 0.2, 0, 0.09], [-0.07, 0.01, 0.03, 0.085]]) F.ball(x, y, z, r, PAL.wall[4], { ...rund, ws: 11 });
    for (const s of [-1, 1]) {
      F.ball(-0.015 + s * 0.052, 0.155, 0.128, 0.017, tinte, { ...klein, sy: 1.2, sz: 0.6 });
      F.ball(-0.015 + s * 0.09, 0.115, 0.125, 0.023, rosa, { ...klein, sz: 0.4 });
    }
    rohr(F, [[-0.05, 0.11, 0.135], [-0.015, 0.09, 0.142], [0.02, 0.11, 0.136]], 0.008, tinte, 5, 4);
  }), FIGUR);
  for (const [x, y, z, r] of [[-0.7, 0.74, -0.22, 0.05], [-0.6, 0.84, -0.26, 0.036], [-0.7, 0.9, -0.24, 0.025]]) F.ball(x, y, z, r, PAL.wall[4], { ...klein, laub: false });
  // ein Flamingo mit Sonnenbrille hält sich den Schnabel zu
  b.organisch(() => b.xf([-0.5, 0.03, 0.27], [0, 0.25, 0], 1.12, () => {
    F.rod([0, 0, 0.01], [0, 0.26, 0], 0.014, PAL.roeschen[1], stab);
    F.ball(0, 0.012, 0.03, 0.03, PAL.roeschen[1], { ...klein, sy: 0.4, sz: 1.5 });
    rohr(F, [[0.05, 0.27, 0], [0.06, 0.17, 0.05], [0.02, 0.15, 0.0]], 0.013, PAL.roeschen[1], 5, 2);
    F.ball(0, 0.35, -0.02, 0.115, rosa, { ...rund, ws: 12, sy: 0.92, sz: 1.3 });
    F.ball(0, 0.39, -0.16, 0.065, PAL.roeschen[1], { ...klein, sz: 1.3 });
    rohr(F, [[0, 0.38, 0.1], [0, 0.48, 0.17], [0, 0.6, 0.12], [0, 0.72, 0.06]], (t) => 0.042 - 0.008 * t, rosa, 7, 3);
    F.ball(0, 0.75, 0.065, 0.072, rosa, rund);
    rohr(F, [[0, 0.745, 0.12], [0, 0.735, 0.18], [0, 0.69, 0.205]], (t) => 0.032 - 0.014 * t, weiss, 6, 3);
    F.ball(0, 0.68, 0.206, 0.02, tinte, klein);
    for (const s of [-1, 1]) F.ball(s * 0.034, 0.77, 0.122, 0.03, tinte, { ...klein, sz: 0.5 });
    F.rod([-0.03, 0.782, 0.13], [0.03, 0.782, 0.13], 0.008, tinte, stab);
    rohr(F, [[0.1, 0.38, 0.03], [0.17, 0.5, 0.11], [0.05, 0.69, 0.18]], (t) => 0.036 - 0.012 * t, PAL.roeschen[1], 6, 4);
    rohr(F, [[-0.1, 0.38, 0.03], [-0.19, 0.42, 0.04], [-0.24, 0.53, 0.02]], (t) => 0.036 - 0.012 * t, PAL.roeschen[1], 6, 3);
  }), FIGUR);
  return { w: 1.66, d: 1.06, h: 0.98, fleck: [1.55, 0.9] };
}

const stuecke = { blindebus, klotzstativ, lavasteig, keintouch, schieferstick, laufturm, tuetenpuppen, pupsbus };
export const ortsstueckeWechsel3 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
