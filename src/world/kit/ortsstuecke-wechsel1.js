// Zweite Stücke für große Städte, erster Teil: Sie stehen in jedem zweiten Stream am Platz (data-andenken.js andenkenAm). Aufbau wie in
// ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z. Datum und Stelle im jeweiligen Stream in data-andenken-wechsel.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { druckschrift, pinselzahl, ring } from './feinbau.js';
import { augen, leicht, rohr } from './ortsstuecke-kleinorte.js';
import { arm, kopf, rumpf, schlank, stoff } from './ortsstuecke-kleinorte4.js';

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
const schein = { flat: true, k: 0.84 };
const TAU = Math.PI * 2;

/** Pfeil aus Stäben: von p nach q, die Spitze bei q (in der Ebene z). */
export function pfeil(F, p, q, z, r, farbe) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const [ux, uy] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  F.rod([...p, z], [...q, z], r, farbe, stab);
  for (const s of [-1, 1]) F.rod([...q, z], [q[0] - (ux + s * uy) * r * 4.2, q[1] - (uy - s * ux) * r * 4.2, z], r, farbe, stab);
}

/** Träne an der Wange. */
export const traene = (F, x, y, z, g = 1) => F.lathe(x, y, z, [[0, -0.022 * g], [0.017 * g, -0.012 * g], [0.02 * g, 0], [0.008 * g, 0.026 * g], [0, 0.036 * g]], PAL.skyTop, { seg: 7 });

// Hamburg. Aus der Wundertüte kommt ein gedruckter Dino, und Adam fällt nur der Orang-Utan ein.
function dinoschild(b) {
  const { F, L, lod } = b;
  // der Drucker: Bett, Rahmen, Schlitten mit Düse, oben die Spule
  F.rbox(0, 0, 0, 1.56, 0.085, 0.98, 0.04, PAL.darkMetal);
  F.rbox(0, 0.08, 0.02, 1.36, 0.028, 0.84, 0.012, PAL.door[2]);
  for (const s of [-1, 1]) F.rbox(s * 0.7, 0.07, -0.36, 0.07, 1.46, 0.07, 0.018, chrom);
  F.rbox(0, 1.5, -0.36, 1.5, 0.075, 0.075, 0.018, chrom);
  F.rod([-0.68, 1.3, -0.36], [0.68, 1.3, -0.36], 0.018, PAL.darkMetal, stab);
  F.rod([-0.68, 1.22, -0.36], [0.68, 1.22, -0.36], 0.018, PAL.darkMetal, stab);
  F.rbox(-0.3, 1.17, -0.3, 0.17, 0.2, 0.13, 0.03, PAL.orange);
  F.lathe(-0.3, 1.06, -0.28, [[0, 0], [0.014, 0.004], [0.05, 0.075], [0.05, 0.12], [0, 0.12]], PAL.brass, { seg: 8 });
  L.ball(-0.3, 1.3, -0.232, 0.018, gruen, klein);
  F.rod([-0.52, 1.72, -0.41], [-0.52, 1.72, -0.29], 0.15, PAL.kaktus[1], { seg: lod ? 9 : 20, caps: true });
  for (const z of [-0.425, -0.275]) F.rod([-0.52, 1.72, z - 0.008], [-0.52, 1.72, z + 0.008], 0.17, weiss, { seg: lod ? 9 : 20, caps: true });
  F.ball(-0.52, 1.72, -0.262, 0.04, PAL.darkMetal, { ...rund, sz: 0.4 });
  F.rbox(-0.52, 1.55, -0.36, 0.06, 0.08, 0.05, 0.01, PAL.darkMetal);
  rohr(F, [[-0.38, 1.76, -0.35], [-0.2, 1.72, -0.34], [-0.18, 1.5, -0.3], [-0.28, 1.37, -0.29]], 0.012, PAL.kaktus[1], 5, 4);
  // der Dino, noch warm vom Druck
  b.organisch(() => b.xf([0.08, 0.1, 0.06], [0, -0.22, 0], 1, () => {
    const [haut, bauch] = [PAL.kaktus[1], PAL.kohl[1]];
    for (const s of [-1, 1]) {
      F.ball(s * 0.15, 0.17, -0.02, 0.13, haut, { ...stoff(lod, 12), sy: 1.15 });
      F.ball(s * 0.16, 0.05, 0.08, 0.085, haut, { ...rund, sy: 0.58, sz: 1.35 });
      for (let i = -1; i <= 1; i++) if (!lod) F.ball(s * 0.16 + i * 0.04, 0.035, 0.18, 0.02, weiss, klein);
    }
    F.ball(0, 0.36, 0, 0.235, haut, { ...stoff(lod), sy: 1.1, sz: 0.92 });
    F.ball(0, 0.33, 0.075, 0.18, bauch, { ...stoff(lod, 14), sy: 1.12 });
    // Schwanz, zur Seite gelegt
    rohr(F, [[-0.06, 0.24, -0.14], [-0.28, 0.14, -0.2], [-0.5, 0.09, -0.08], [-0.62, 0.1, 0.08]], (t) => 0.125 - 0.105 * t, haut, 9, 4);
    // Kopf mit großer Schnauze
    F.ball(0, 0.78, 0.02, 0.21, haut, { ...stoff(lod), sy: 0.95 });
    F.ball(0, 0.73, 0.18, 0.15, haut, { ...stoff(lod, 14), sx: 1.12, sy: 0.72, sz: 1.05 });
    F.ball(0, 0.665, 0.165, 0.128, bauch, { ...stoff(lod, 12), sx: 1.08, sy: 0.5 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.05, 0.795, 0.3, 0.014, PAL.fir, klein);
      if (!lod) for (let i = 0; i < 2; i++) F.lathe(s * (0.055 + i * 0.05), 0.655, 0.29 - i * 0.035, [[0, 0], [0.013, 0.03], [0, 0.034]], weiss, { seg: 5 });
      F.ball(s * 0.15, 0.71, 0.2, 0.034, rosa, { ...klein, sz: 0.5 });
    }
    augen(b, 0.105, 0.86, 0.175, 0.034);
    // fragende Brauen
    F.rod([-0.14, 0.925, 0.165], [-0.075, 0.945, 0.17], 0.011, PAL.fir, stab);
    F.rod([0.075, 0.925, 0.17], [0.14, 0.905, 0.165], 0.011, PAL.fir, stab);
    // Zacken vom Kopf bis zum Schwanz
    for (const [x, y, z, g] of [[0, 0.98, -0.02, 0.9], [0, 0.93, -0.13, 1.1], [0, 0.8, -0.2, 1.15], [0, 0.6, -0.2, 1.2], [-0.02, 0.44, -0.23, 1.2], [-0.16, 0.29, -0.22, 1]]) F.lathe(x, y - 0.03, z, [[0.05 * g, 0], [0.032 * g, 0.045 * g], [0, 0.095 * g]], senf, { seg: lod ? 5 : 8, sx: 0.55 });
    // kurze Arme, darin die Banane
    arm(F, lod, [-0.17, 0.5, 0.12], [-0.21, 0.42, 0.22], [-0.12, 0.44, 0.27], haut, 0.03);
    arm(F, lod, [0.17, 0.5, 0.12], [0.22, 0.44, 0.22], [0.15, 0.49, 0.28], haut, 0.03);
    rohr(F, [[-0.17, 0.42, 0.29], [-0.06, 0.4, 0.315], [0.08, 0.45, 0.315], [0.19, 0.58, 0.29]], (t) => 0.018 + 0.028 * Math.sin(Math.PI * (0.1 + t * 0.8)), PAL.signYellow, 7, 4);
    F.ball(0.198, 0.59, 0.288, 0.02, PAL.walnut, klein);
    // das Namensschild am Band: ein Affe
    for (const s of [-1, 1]) rohr(F, [[s * 0.15, 0.6, 0.1], [s * 0.11, 0.5, 0.225], [s * 0.04, 0.36, 0.28]], 0.009, rot, 4, 3);
  }), FIGUR);
  b.organisch(() => b.xf([0.02, 0.225, 0.4], [-0.12, -0.22, 0], 1, () => {
    F.rbox(0, 0, 0, 0.25, 0.235, 0.022, 0.03, weiss);
    F.rbox(0, 0.232, 0, 0.06, 0.03, 0.02, 0.01, chrom);
    F.ball(0, 0.115, 0.012, 0.078, PAL.kuerbis[0], { ...rund, sz: 0.25 });
    for (const s of [-1, 1]) F.ball(s * 0.08, 0.125, 0.012, 0.026, PAL.wall[1], { ...klein, sz: 0.4 });
    F.ball(0, 0.095, 0.022, 0.05, PAL.wall[1], { ...rund, sy: 0.75, sz: 0.3 });
    for (const s of [-1, 1]) F.ball(s * 0.024, 0.135, 0.03, 0.012, tinte, klein);
    if (!lod) rohr(F, [[-0.022, 0.088, 0.037], [0, 0.076, 0.039], [0.022, 0.088, 0.037]], 0.005, tinte, 4, 2);
  }), FIGUR);
  return { w: 1.58, d: 1, h: 1.92, fleck: [1.5, 0.92] };
}

// Berlin. 135 Gramm: Die kleine Drohne wiegt so viel wie ein halber Apfel. „Die Äpfel fliegen nur in eine Richtung.“
function apfelwaage(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.42, 0], [0.42, 0.045], [0.37, 0.075], [0.16, 0.1], [0.12, 0.15], [0, 0.15]], PAL.walnut, { seg: lod ? 12 : 28 });
  F.lathe(0, 0.13, 0, [[0.075, 0], [0.045, 0.07], [0.036, 0.4], [0.055, 0.52], [0.034, 0.64], [0.034, 1.12], [0.06, 1.18], [0, 1.2]], PAL.brass, { seg: lod ? 8 : 16 });
  F.ball(0, 1.42, 0, 0.055, PAL.gold, rund);
  // Balken mit Zeiger genau in der Mitte
  b.xf([0, 1.26, 0], [0, 0, 0], 1, () => {
    F.ball(0, 0, 0.045, 0.07, PAL.gold, { ...rund, sz: 0.5 });
    for (const s of [-1, 1]) {
      rohr(F, [[0, 0, 0], [s * 0.22, 0.05, 0], [s * 0.44, 0.03, 0], [s * 0.6, 0.0, 0]], (t) => 0.034 - 0.014 * t, PAL.brass, 7, 4);
      F.ball(s * 0.6, 0, 0, 0.032, PAL.gold, klein);
      for (let i = 0; i < 3; i++) {
        const w = (i / 3) * TAU + Math.PI / 6;
        F.rod([s * 0.6, 0, 0], [s * 0.6 + Math.cos(w) * 0.245, -0.6, Math.sin(w) * 0.245], 0.006, PAL.brass, { seg: 4 });
      }
      F.lathe(s * 0.6, -0.655, 0, [[0, 0], [0.12, 0.006], [0.22, 0.03], [0.265, 0.065], [0.25, 0.068], [0.2, 0.045], [0, 0.03]], PAL.brass, { seg: lod ? 12 : 24 });
    }
    F.rod([0, -0.02, 0.075], [0, -0.3, 0.075], 0.008, rot, { r1: 0.003, seg: 5, caps: true });
  });
  F.rbox(0, 0.86, 0.05, 0.15, 0.09, 0.02, 0.02, weiss);
  F.rod([0, 0.875, 0.064], [0, 0.93, 0.064], 0.006, tinte, stab);
  // links die Drohne: vier Rotoren und ein zufriedenes Gesicht
  b.organisch(() => b.xf([-0.6, 0.7, 0.02], [0, 0.22, 0], 1, () => {
    F.ball(0, 0.03, 0, 0.115, weiss, { ...stoff(lod, 16), sy: 0.72, sz: 1.1 });
    F.ball(0, 0.05, 0.02, 0.088, PAL.wall[6], { ...rund, sy: 0.7 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.042, 0.035, 0.118, 0.026, tinte, { ...klein, sy: 1.1, sz: 0.5 });
      if (!lod) F.ball(s * 0.042 - 0.008, 0.045, 0.13, 0.009, weiss, klein);
      F.ball(s * 0.075, 0.008, 0.1, 0.018, rosa, { ...klein, sz: 0.5 });
      for (const t of [-1, 1]) {
        rohr(F, [[s * 0.07, 0.05, t * 0.06], [s * 0.18, 0.085, t * 0.13]], 0.014, PAL.darkMetal, 5, 1);
        F.rod([s * 0.18, 0.06, t * 0.13], [s * 0.18, 0.12, t * 0.13], 0.018, PAL.darkMetal, { seg: 6, caps: true });
        b.xf([s * 0.18, 0.122, t * 0.13], [0, s * 0.7 + t * 0.4, 0], 1, () => {
          F.ball(0, 0, 0, 0.018, blau, klein);
          for (const q of [-1, 1]) F.ball(q * 0.055, 0.004, 0, 0.05, blau, { ...klein, sy: 0.12, sz: 0.28 });
        });
      }
    }
    if (!lod) rohr(F, [[-0.02, 0.006, 0.122], [0, -0.004, 0.124], [0.02, 0.006, 0.122]], 0.005, tinte, 4, 2);
    L.ball(0, 0.116, 0.05, 0.012, gruen, klein);
  }), FIGUR);
  // rechts der halbe Apfel, die Schnittfläche nach vorn, mit kleinen Flügeln
  b.organisch(() => b.xf([0.6, 0.79, -0.02], [-0.18, -0.12, 0], 1, () => {
    b.xf([0, 0, 0], [-Math.PI / 2, 0, 0], 1, () => {
      F.lathe(0, 0, 0, [[0.158, 0], [0.16, 0.03], [0.14, 0.09], [0.085, 0.135], [0, 0.15]], rot, { seg: lod ? 10 : 22, sz: 0.94 });
      F.lathe(0, -0.012, 0, [[0, 0], [0.145, 0.002], [0.15, 0.014], [0, 0.014]], PAL.chalk, { seg: lod ? 10 : 22, sz: 0.94 });
    });
    F.ball(0, 0.0, 0.012, 0.05, PAL.field[3], { ...rund, sy: 1.2, sz: 0.15 });
    for (const s of [-1, 1]) F.ball(s * 0.018, -0.005, 0.02, 0.015, PAL.walnut, { ...klein, sx: 0.7, sy: 1.4, sz: 0.5 });
    rohr(F, [[0, 0.13, -0.03], [0.008, 0.18, -0.03], [0.03, 0.215, -0.03]], 0.01, holz, 5, 3);
    b.xf([0.055, 0.2, -0.03], [0, 0, 0.3], 1, () => F.ball(0, 0, 0, 0.042, gruen, { ...klein, sx: 1.4, sy: 0.5, sz: 0.3, laub: false }));
    augen(b, 0.072, 0.05, 0.014, 0.017);
    if (!lod) rohr(F, [[-0.03, -0.075, 0.016], [0, -0.066, 0.018], [0.03, -0.075, 0.016]], 0.006, tinte, 4, 2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.xf([s * (0.17 + i * 0.012), 0.03 - i * 0.03, -0.05], [0, 0, s * (0.75 - i * 0.35)], 1, () => F.ball(s * 0.05, 0, 0, 0.062 - i * 0.008, weiss, { ...klein, sy: 0.36, sz: 0.3 }));
  }), FIGUR);
  // wohin sie fliegen: die Drohne überallhin, der Apfel nur hinunter
  for (const [x, alle] of [[-0.6, true], [0.6, false]]) b.xf([x, 0.012, 0.32], [-0.2, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.3, 0.3, 0.03, 0.05, alle ? blau : rot, { bottom: true });
    if (alle) for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) pfeil(F, [u * 0.02, 0.15 + v * 0.02], [u * 0.11, 0.15 + v * 0.11], 0.036, 0.0095, weiss);
    else pfeil(F, [0, 0.25], [0, 0.055], 0.036, 0.0135, weiss);
  });
  for (const x of [-0.6, 0.6]) F.rod([x, 0.014, 0.15], [x, 0.2, 0.27], 0.013, PAL.darkMetal, stab);
  return { w: 1.8, d: 0.86, h: 1.5, fleck: [1.4, 0.8] };
}

// Köln. An diesem Stand gibt es Wasser. Nur Wasser. Aber mit 37 Jahren Erfahrung.
function wasserprofi(b) {
  const { F, L, lod } = b;
  // der Stand mit Markise
  F.rbox(0, 0, 0, 1.6, 0.05, 1.06, 0.03, PAL.door[3]);
  F.rbox(0, 0.045, -0.04, 1.36, 0.47, 0.5, 0.03, PAL.wall[3]);
  F.rbox(0, 0.5, -0.02, 1.46, 0.05, 0.6, 0.02, hellholz);
  for (let i = 0; i < 5; i++) F.rbox(-0.52 + i * 0.26, 0.09, 0.214, 0.2, 0.36, 0.02, 0.02, i % 2 ? PAL.wall[3] : weiss);
  for (let i = 0; i < 5; i++) traene(F, -0.52 + i * 0.26, 0.26, 0.236, 2.6);
  for (const s of [-1, 1]) F.rod([s * 0.68, 0.04, -0.34], [s * 0.68, 1.56, -0.34], 0.024, weiss, { seg: lod ? 6 : 10, caps: true });
  for (let i = 0; i < 8; i++) b.xf([-0.665 + i * 0.19, 1.5, -0.38], [0.42, 0, 0], 1, () => {
    F.rbox(0, 0, 0.26, 0.19, 0.03, 0.54, 0.004, i % 2 ? weiss : blau, { bottom: true });
    F.rod([0, 0.012, 0.525], [0, 0.03, 0.525], 0.092, i % 2 ? weiss : blau, { seg: lod ? 7 : 12, caps: true });
  });
  // die Wand dahinter hängt voller Urkunden
  F.rbox(0, 0.52, -0.37, 1.3, 0.94, 0.03, 0.02, PAL.petrol);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) {
    const [x, y] = [-0.48 + i * 0.32, 0.86 + r * 0.29];
    if (r === 0 && (i === 1 || i === 2)) continue;
    F.rbox(x, y, -0.348, 0.25, 0.22, 0.022, 0.012, PAL.gold);
    F.rbox(x, y + 0.022, -0.335, 0.206, 0.176, 0.02, 0.008, PAL.chalk);
    if (!lod) traene(F, x, y + 0.115, -0.322, 1.5);
    if (!lod) for (const v of [0.05, 0.068]) F.rod([x - 0.06, y + v, -0.324], [x + 0.06, y + v, -0.324], 0.0035, PAL.stone, { seg: 3, caps: true });
  }
  // der Meister selbst: ein Glas Wasser mit Bart, Brille und Doktorhut
  b.organisch(() => b.xf([0, 0.55, 0.04], [0, 0, 0], 1.12, () => {
    F.lathe(0, 0, 0, [[0.135, 0], [0.14, 0.02], [0.165, 0.4], [0.158, 0.4], [0.155, 0.34], [0, 0.34]], PAL.skyHorizon, { seg: lod ? 12 : 26 });
    F.lathe(0, 0.03, 0, [[0.143, 0], [0.163, 0.29], [0, 0.31]], PAL.skyTop, { seg: lod ? 12 : 26 });
    for (const [x, y, z, r] of [[-0.09, 0.32, 0.135, 0.014], [0.1, 0.1, 0.125, 0.012], [0.12, 0.3, 0.11, 0.01], [-0.11, 0.09, 0.115, 0.01]]) F.ball(x, y, z, r, weiss, klein);
    for (const s of [-1, 1]) {
      F.ball(s * 0.058, 0.245, 0.145, 0.032, weiss, { ...rund, sz: 0.4 });
      F.ball(s * 0.055, 0.245, 0.16, 0.017, tinte, { ...klein, sz: 0.5 });
      if (!lod) ring(F, s * 0.058, 0.245, 0.166, 0.043, 0.0065, tinte, 8);
      F.rod([s * 0.03, 0.3, 0.16], [s * 0.09, 0.312, 0.152], 0.011, weiss, stab);
      // Schnurrbart und Rauschebart
      rohr(F, [[0, 0.185, 0.17], [s * 0.05, 0.178, 0.168], [s * 0.1, 0.195, 0.145]], (t) => 0.024 - 0.016 * t, weiss, 6, 3);
    }
    F.rod([-0.016, 0.25, 0.168], [0.016, 0.25, 0.168], 0.006, tinte, stab);
    for (const [x, y, r] of [[-0.055, 0.135, 0.045], [0.055, 0.135, 0.045], [0, 0.115, 0.058], [-0.028, 0.065, 0.042], [0.028, 0.065, 0.042], [0, 0.02, 0.032]]) F.ball(x, y, 0.15, r, weiss, { ...rund, sz: 0.65 });
    F.ball(0, 0.203, 0.172, 0.02, PAL.wall[2], klein);
    // Doktorhut
    F.lathe(0, 0.4, 0, [[0.14, 0], [0.13, 0.07], [0, 0.075]], tinte, { seg: lod ? 8 : 16 });
    b.xf([0, 0.47, 0], [0.06, 0.5, 0], 1, () => F.rbox(0, 0, 0, 0.36, 0.022, 0.36, 0.01, tinte, { bottom: true }));
    rohr(F, [[0, 0.495, 0], [0.14, 0.495, 0.1], [0.19, 0.43, 0.13]], 0.007, PAL.gold, 4, 3);
    F.lathe(0.19, 0.36, 0.13, [[0.02, 0], [0.016, 0.05], [0.01, 0.075], [0, 0.08]], PAL.gold, { seg: 7 });
    // Zeigestock in der Hand
    rohr(F, [[0.16, 0.2, 0.03], [0.26, 0.16, 0.06], [0.31, 0.25, 0.1]], 0.016, PAL.skyTop, 6, 3);
    F.ball(0.312, 0.262, 0.102, 0.034, weiss, klein);
    F.rod([0.3, 0.2, 0.1], [0.36, 0.52, 0.12], 0.008, holz, { r1: 0.005, seg: 5, caps: true });
    rohr(F, [[-0.16, 0.2, 0.03], [-0.25, 0.13, 0.07], [-0.2, 0.05, 0.14]], 0.016, PAL.skyTop, 6, 3);
    F.ball(-0.195, 0.04, 0.142, 0.034, weiss, klein);
  }), FIGUR);
  // Pokale zu beiden Seiten
  for (const s of [-1, 1]) b.xf([s * 0.52, 0.55, 0.04], [0, 0, 0], s < 0 ? 0.95 : 0.8, () => {
    F.lathe(0, 0, 0, [[0.075, 0], [0.075, 0.04], [0.022, 0.06], [0.02, 0.1], [0.07, 0.15], [0.088, 0.25], [0.08, 0.25], [0.062, 0.17], [0, 0.15]], PAL.gold, { seg: lod ? 8 : 16 });
    for (const t of [-1, 1]) rohr(F, [[t * 0.078, 0.23, 0], [t * 0.13, 0.22, 0], [t * 0.12, 0.16, 0], [t * 0.066, 0.15, 0]], 0.0095, PAL.gold, 5, 2);
    F.ball(0, 0.235, 0, 0.07, PAL.skyTop, { ...rund, sy: 0.35 });
  });
  L.ball(0, 1.42, -0.32, 0.03, PAL.haze, klein);
  return { w: 1.62, d: 1.08, h: 1.58, fleck: [1.5, 0.95] };
}

// Hannover. Früher saßen die Omas mit einem Kissen am Fenster und schauten hinaus. Heute gucken sie lieber den Stream.
function kissenfenster(b) {
  const { F, L, lod } = b;
  // ein Stück Hauswand mit Fenster und Läden
  F.rbox(0, 0, -0.2, 1.62, 0.16, 0.34, 0.02, PAL.stone);
  F.rbox(-0.58, 0.15, -0.22, 0.44, 1.5, 0.26, 0.012, PAL.wall[0]);
  F.rbox(0.58, 0.15, -0.22, 0.44, 1.5, 0.26, 0.012, PAL.wall[0]);
  F.rbox(0, 0.15, -0.22, 0.74, 0.44, 0.254, 0.012, PAL.wall[0]);
  F.rbox(0, 1.4, -0.22, 0.74, 0.25, 0.254, 0.012, PAL.wall[0]);
  F.box(0, 0.58, -0.32, 0.74, 0.83, 0.04, PAL.walnut);
  F.rbox(0, 1.63, -0.2, 1.68, 0.09, 0.4, 0.02, PAL.roof[1]);
  for (const s of [-1, 1]) {
    F.rbox(s * 0.355, 0.58, -0.08, 0.05, 0.84, 0.06, 0.012, weiss);
    // Läden mit Herz
    b.xf([s * 0.57, 0.57, -0.075], [0, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.34, 0.84, 0.035, 0.015, PAL.door[0]);
      for (let i = 0; i < 6; i++) if (!lod) F.box(0, 0.05 + i * 0.085, 0.015, 0.27, 0.05, 0.02, PAL.patina);
      for (const t of [-1, 1]) F.ball(t * 0.032, 0.68, 0.02, 0.042, PAL.wall[5], { ...klein, sz: 0.3 });
      b.xf([0, 0.655, 0.02], [0, 0, Math.PI / 4], 1, () => F.rbox(0, -0.036, 0, 0.072, 0.072, 0.02, 0.012, PAL.wall[5]));
    });
    // Gardinen
    rohr(F, [[s * 0.31, 1.38, -0.17], [s * 0.27, 1.1, -0.16], [s * 0.315, 0.86, -0.15]], (t) => 0.075 - 0.03 * t, weiss, 7, 3);
    F.ball(s * 0.315, 0.87, -0.14, 0.038, rosa, klein);
    F.ball(s * 0.32, 0.78, -0.15, 0.055, weiss, { ...rund, sy: 1.5 });
  }
  F.rbox(0, 1.375, -0.08, 0.76, 0.05, 0.06, 0.012, weiss);
  F.rbox(0, 0.555, 0.0, 0.88, 0.05, 0.3, 0.018, PAL.chalk);
  // der Kissenstapel auf dem Fensterbrett
  b.organisch(() => {
    for (const [x, y, f, w] of [[0.02, 0.655, PAL.roof[0], 0.03], [-0.015, 0.765, senf, -0.04], [0.01, 0.865, PAL.door[2], 0.02]]) b.xf([x, y, 0.01], [0, w * 2, w], 1, () => {
      F.ball(0, 0, 0, 0.29, f, { ...stoff(lod, 14), sy: 0.21, sz: 0.48 });
      for (const s of [-1, 1]) for (const t of [-1, 1]) if (!lod) F.ball(s * 0.255, 0, t * 0.095, 0.045, f, { ws: 5, hs: 3, fest: true, sy: 0.6 });
      if (!lod) for (const s of [-1, 1]) F.ball(s * 0.12, 0, 0.134, 0.016, weiss, { ...klein, sz: 0.5 });
    });
  }, true);
  // Oma Eule: Dutt, Brille, Schal, die Flügel auf dem Kissen
  b.organisch(() => b.xf([-0.02, 0.98, -0.02], [0.1, 0.25, 0], 1, () => {
    F.ball(0, 0.0, -0.03, 0.17, PAL.duerr[1], { ...stoff(lod, 12), sy: 0.9 });
    F.ball(0, 0.18, 0, 0.165, PAL.duerr[1], { ...stoff(lod), sy: 0.92 });
    F.ball(0, 0.345, -0.03, 0.068, PAL.concrete, { ...rund, sy: 0.85 });
    F.ball(0, 0.29, -0.02, 0.115, PAL.concrete, { ...stoff(lod, 12), sy: 0.55 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.068, 0.19, 0.118, 0.066, PAL.chalk, { ...rund, sz: 0.45 });
      F.ball(s * 0.062, 0.182, 0.149, 0.028, tinte, { ...klein, sz: 0.5 });
      if (!lod) F.ball(s * 0.062 - 0.008, 0.194, 0.163, 0.009, weiss, klein);
      if (!lod) ring(F, s * 0.068, 0.187, 0.156, 0.06, 0.0075, rot, 7);
      F.lathe(s * 0.11, 0.265, 0, [[0.035, 0], [0.02, 0.05], [0, 0.085]], PAL.duerr[1], { seg: 7 });
      F.ball(s * 0.125, 0.12, 0.1, 0.026, rosa, { ...klein, sz: 0.5 });
      b.xf([s * 0.15, 0.0, 0.05], [0.9, 0, s * 0.5], 1, () => F.ball(0, 0, 0, 0.12, PAL.duerr[0], { ws: 9, hs: 6, fest: true, sx: 0.5, sy: 1.1, sz: 0.45 }));
    }
    F.rod([-0.012, 0.19, 0.162], [0.012, 0.19, 0.162], 0.007, rot, stab);
    b.xf([0, 0.135, 0.155], [1.9, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.026, 0], [0.016, 0.035], [0, 0.055]], PAL.orange, { seg: 7 }));
    for (let i = 0; i < 5; i++) F.ball(-0.1 + i * 0.05, 0.045 - 0.02 * Math.sin((i / 4) * Math.PI), 0.135 + 0.015 * Math.sin((i / 4) * Math.PI), 0.02, weiss, { ws: 5, hs: 3, fest: true });
  }), FIGUR);
  // das Tablet lehnt am Rahmen, darauf der Stream: die Skyline bei Nacht
  b.xf([0.255, 0.6, 0.12], [-0.22, -0.62, 0], 1, () => {
    F.rbox(0, 0, 0, 0.3, 0.225, 0.02, 0.018, tinte, { bottom: true });
    L.rbox(0, 0.014, 0.0095, 0.27, 0.197, 0.004, 0.01, PAL.signBlue, { flat: true, k: 0.75 });
    for (const [x, h, w] of [[-0.1, 0.07, 0.04], [-0.055, 0.115, 0.035], [-0.015, 0.085, 0.04], [0.03, 0.135, 0.035], [0.072, 0.065, 0.04], [0.108, 0.1, 0.026]]) L.box(x, 0.02, 0.0145, w, h, 0.003, senf, { flat: true, k: 0.9 });
    L.ball(0.108, 0.186, 0.0145, 0.011, rot, klein);
  });
  // vorn das Pflaster mit Blumentopf und Katze, die auch lieber mitschaut
  F.rbox(0, 0, 0.24, 1.62, 0.05, 0.56, 0.02, PAL.cobble);
  b.organisch(() => {
    for (const [x, r] of [[-0.6, 0.12], [0.62, 0.1]]) {
      F.lathe(x, 0.045, 0.2, [[r * 0.75, 0], [r, r * 1.7], [r * 1.12, r * 1.75], [r * 1.12, r * 2.05], [0, r * 2.05]], PAL.roof[0], { seg: lod ? 8 : 16 });
      for (let i = 0; i < (lod ? 4 : 7); i++) {
        const w = i * 2.4;
        if (i < 5) F.ball(x + Math.sin(w) * r * 0.75, 0.05 + r * 2.4 + 0.03 * (i % 3), 0.2 + Math.cos(w) * r * 0.75, 0.066, gruen, { ws: 6, hs: 4, fest: true, laub: false });
        F.ball(x + Math.sin(w) * r * 0.85, 0.09 + r * 2.4 + 0.035 * (i % 3), 0.215 + Math.cos(w) * r * 0.85, 0.036, [rot, rosa, weiss][i % 3], { ws: 6, hs: 3, fest: true });
      }
    }
  }, true);
  return { w: 1.7, d: 1.06, h: 1.74, fleck: [1.55, 0.85] };
}

// Nürnberg. „Oh nein, der Baumstamm ist traurig.“ 89 € soll er kosten, dabei hat er doch einfach nur Schubladen.
function holzgesicht(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.05, 1.0, 0.04, PAL.cobble);
  // der Stamm, leicht krumm, oben die Jahresringe
  b.xf([0.1, 0.045, -0.04], [0, -0.14, 0], 1, () => {
    b.organisch(() => {
      F.lathe(0, 0, 0, [[0.4, 0], [0.35, 0.09], [0.315, 0.3], [0.31, 0.9], [0.33, 1.2], [0.322, 1.225], [0, 1.225]], holz, { seg: lod ? 11 : 24 });
      F.lathe(0, 1.215, 0, [[0.29, 0], [0.285, 0.018], [0, 0.02]], PAL.birch, { seg: lod ? 11 : 24 });
      for (let i = 0; i < 6; i++) {
        const w = i * TAU / 6 + 0.45;
        if (Math.cos(w) > 0.72) continue;
        F.rod([Math.sin(w) * 0.31, 0.08, Math.cos(w) * 0.31], [Math.sin(w + 0.08) * 0.315, 1.18, Math.cos(w + 0.08) * 0.315], 0.022, PAL.timber, { r1: 0.012, seg: 5, caps: true });
        F.ball(Math.sin(w) * 0.39, 0.035, Math.cos(w) * 0.39, 0.085, holz, { ...klein, sy: 0.7 });
      }
    }, true);
    if (!lod) for (const r of [0.07, 0.14, 0.21]) F.torus(0.01, 1.236, 0.005, r, 0.006, hellholz, { seg: 14, tube: 3 });
    // drei Schubladen: ein Auge zu, eins offen, darunter der Mund
    const lade = (x, y, w, h, raus) => {
      const z = 0.255;
      F.rbox(x, y, z, w + 0.05, h + 0.05, 0.1, 0.012, PAL.timber);
      F.rbox(x, y + 0.025, z + 0.035 + raus / 2, w, h, 0.07 + raus, 0.012, hellholz);
      if (raus) {
        F.box(x, y + 0.026 + h, z + 0.045 + raus / 2, w - 0.045, 0.003, raus - 0.02, PAL.walnut);
        F.rbox(x, y + 0.03 + h * 0.2, z + 0.069 + raus, w * 0.96, h * 0.9, 0.018, 0.01, PAL.birch);
      } else F.rbox(x, y + 0.03 + h * 0.06, z + 0.0615, w * 0.94, h * 0.86, 0.018, 0.01, PAL.birch);
      return z + 0.078 + raus;
    };
    for (const [s, raus] of [[-1, 0], [1, 0.13]]) {
      const v = lade(s * 0.14, 0.8, 0.2, 0.17, raus);
      const m = 0.92 + (raus ? 0.012 : 0);
      if (raus) {
        F.ball(s * 0.14, m, v, 0.062, weiss, { ...rund, sz: 0.4 });
        F.ball(s * 0.135, m - 0.018, v + 0.018, 0.032, tinte, { ...klein, sz: 0.5 });
        F.ball(s * 0.125, m - 0.004, v + 0.032, 0.011, weiss, klein);
      } else rohr(F, [[s * 0.2, m, v - 0.004], [s * 0.14, m - 0.03, v + 0.004], [s * 0.08, m, v - 0.004]], 0.011, tinte, 5, 4);
      // Sorgenbrauen
      F.rod([s * 0.2, 1.045, 0.33], [s * 0.08, 1.09, 0.33], 0.018, PAL.timber, { r1: 0.012, seg: 6, caps: true });
      traene(F, s * 0.2, 0.75, 0.335, 1.7);
    }
    const v = lade(0, 0.42, 0.34, 0.19, 0);
    rohr(F, [[-0.09, 0.505, v], [-0.05, 0.555, v + 0.004], [0, 0.57, v + 0.004], [0.05, 0.555, v + 0.004], [0.09, 0.505, v]], 0.013, tinte, 5, 3);
    F.ball(0, 0.7, 0.32, 0.045, PAL.timber, { ...rund, sy: 1.1 });
    // Astarme mit Blättchen
    b.organisch(() => {
      rohr(F, [[-0.29, 0.62, 0.06], [-0.42, 0.52, 0.16], [-0.4, 0.4, 0.27]], (t) => 0.036 - 0.018 * t, holz, 7, 4);
      rohr(F, [[0.3, 0.64, 0.06], [0.45, 0.72, 0.1], [0.5, 0.88, 0.14]], (t) => 0.036 - 0.018 * t, holz, 7, 4);
      for (const [x, y, z] of [[-0.44, 0.38, 0.27], [-0.36, 0.38, 0.3], [0.47, 0.91, 0.15], [0.54, 0.9, 0.13]]) F.ball(x, y, z, 0.038, gruen, { ...klein, sx: 1.3, sy: 0.6, sz: 0.5, laub: false });
    }, true);
    // Preisschild am Faden
    rohr(F, [[0.49, 0.8, 0.14], [0.5, 0.7, 0.2], [0.49, 0.62, 0.24]], 0.006, PAL.chalk, 4, 3);
  });
  b.xf([0.59, 0.36, 0.28], [-0.05, -0.14, 0.08], 1, () => {
    F.rbox(0, 0, 0, 0.36, 0.2, 0.02, 0.03, PAL.signYellow);
    F.rod([0, 0.19, 0], [0, 0.32, -0.015], 0.0055, PAL.chalk, { seg: 4, caps: true });
    pinselzahl(F, '89 €', 0.005, 0.045, 0.021, 0.115, 0.0095, tinte);
  });
  // daneben ganz normales Brennholz, das staunt
  b.organisch(() => {
    for (const [x, y, r, blick] of [[-0.62, 0.14, 0.1, 1], [-0.4, 0.13, 0.09, 0], [-0.52, 0.3, 0.095, 1]]) {
      F.rod([x, y, -0.16], [x, y, 0.2], r, holz, { seg: lod ? 7 : 14, caps: true });
      F.rod([x, y, 0.2], [x, y, 0.212], r * 0.86, PAL.birch, { seg: lod ? 7 : 14, caps: true });
      if (blick) {
        for (const s of [-1, 1]) F.ball(x + s * 0.034, y + 0.02, 0.214, 0.015, tinte, { ...klein, sz: 0.5 });
        F.ball(x, y - 0.03, 0.213, 0.014, PAL.timber, { ...klein, sz: 0.5 });
      }
    }
    b.xf([-0.2, 0.05, 0.36], [0, 0.7, Math.PI / 2], 1, () => F.rod([0.06, -0.12, 0], [0.06, 0.12, 0], 0.055, hellholz, { seg: lod ? 6 : 12, caps: true }));
  }, true);
  return { w: 1.62, d: 1.02, h: 1.3, fleck: [1.5, 0.92] };
}

// Leipzig. Kaum ist die eine Uhr gekauft, ruft die nächste über die Sprachbox: „Nimm mich auch mit.“
function uhrenruf(b) {
  const { F, L, lod } = b;
  const uhr = (r, farbe, mund, [hx, hy], [mx, my]) => {
    F.rod([0, 0, -0.05], [0, 0, 0.03], r, farbe, { seg: lod ? 12 : 28, caps: true });
    F.rod([0, 0, 0.028], [0, 0, 0.036], r * 0.84, weiss, { seg: lod ? 12 : 28, caps: true });
    for (let i = 0; i < 12; i++) {
      if (lod && i % 3) continue;
      const w = (i / 12) * TAU;
      F.rod([Math.sin(w) * r * 0.72, Math.cos(w) * r * 0.72, 0.04], [Math.sin(w) * r * (i % 3 ? 0.77 : 0.64), Math.cos(w) * r * (i % 3 ? 0.77 : 0.64), 0.04], i % 3 ? 0.005 : 0.0085, tinte, { seg: 4, caps: true });
    }
    // die Zeiger sind die Nase
    F.rod([0, 0, 0.045], [hx * r, hy * r, 0.045], r * 0.045, rot, { r1: r * 0.025, seg: 5, caps: true });
    F.rod([0, 0, 0.052], [mx * r, my * r, 0.052], r * 0.036, rot, { r1: r * 0.02, seg: 5, caps: true });
    F.ball(0, 0, 0.052, r * 0.075, senf, { ...klein, sz: 0.6 });
    for (const s of [-1, 1]) {
      F.ball(s * r * 0.3, r * 0.2, 0.04, r * 0.15, weiss, { ...rund, sz: 0.4 });
      F.ball(s * r * 0.3, r * 0.2, 0.052, r * 0.095, tinte, { ...klein, sy: 1.2, sz: 0.4 });
      if (!lod) F.ball(s * r * 0.3 - r * 0.03, r * 0.26, 0.064, r * 0.035, weiss, klein);
      F.ball(s * r * 0.46, -r * 0.1, 0.04, r * 0.09, rosa, { ...klein, sz: 0.3 });
      // Glocken obenauf
      F.ball(s * r * 0.55, r * 0.98, -0.01, r * 0.26, PAL.brass, { ...rund, sy: 0.8 });
      F.rod([s * r * 0.55, r * 1.15, -0.01], [s * r * 0.55, r * 1.28, -0.01], r * 0.05, chrom, stab);
    }
    F.rod([0, r * 0.95, -0.01], [0, r * 1.22, -0.01], r * 0.05, chrom, stab);
    F.ball(0, r * 1.26, -0.01, r * 0.1, chrom, klein);
    if (mund === 'offen') F.ball(0, -r * 0.4, 0.038, r * 0.16, PAL.door[1], { ...rund, sy: 1.15, sz: 0.3 });
    else rohr(F, [[-r * 0.2, -r * 0.34, 0.04], [0, -r * 0.46, 0.043], [r * 0.2, -r * 0.34, 0.04]], r * 0.045, tinte, 5, 3);
  };
  // der Verkaufstisch mit Tuch
  F.rbox(-0.22, 0, -0.12, 1.04, 0.44, 0.62, 0.03, PAL.lavendel[1]);
  F.rbox(-0.22, 0.43, -0.12, 1.12, 0.045, 0.7, 0.02, hellholz);
  for (let i = 0; i < 6; i++) F.ball(-0.66 + i * 0.176, 0.4, 0.2, 0.085, weiss, { ...rund, sy: 0.7, sz: 0.25 });
  // die zurückgebliebene Uhr steht oben, streckt die Arme und bietet selbst mit
  b.organisch(() => b.xf([-0.28, 0.86, -0.12], [0, 0.35, 0.06], 1, () => {
    uhr(0.28, rot, 'offen', [0.3, 0.42], [-0.5, 0.2]);
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.1, -0.26, -0.01], [s * 0.12, -0.34, 0.0], [s * 0.12, -0.375, 0.05]], 0.02, chrom, 6, 3);
      F.ball(s * 0.12, -0.358, 0.05, 0.045, rot, { ...rund, sy: 0.6, sz: 1.4 });
    }
    rohr(F, [[0.26, -0.08, 0], [0.4, -0.04, 0.06], [0.5, 0.08, 0.1]], 0.02, tinte, 6, 4);
    F.ball(0.515, 0.1, 0.105, 0.042, weiss, klein);
    rohr(F, [[-0.26, -0.08, 0], [-0.36, 0.06, 0.05], [-0.34, 0.24, 0.1]], 0.02, tinte, 6, 4);
    F.ball(-0.34, 0.26, 0.105, 0.042, weiss, klein);
    traene(F, 0.17, -0.02, 0.05, 1.3);
    // der Schein in der Hand
    b.xf([-0.36, 0.26, 0.12], [0, 0, 0.16], 1, () => {
      F.rbox(0, 0, 0, 0.34, 0.17, 0.014, 0.012, PAL.kuerbis[1]);
      F.rbox(0, 0.015, 0.003, 0.31, 0.14, 0.014, 0.01, PAL.wall[1]);
      pinselzahl(F, '50 €', 0.005, 0.04, 0.0135, 0.09, 0.0085, PAL.kuerbis[0]);
    });
  }), FIGUR);
  // die Sprachbox auf dem Tisch
  F.rbox(0.14, 0.472, -0.2, 0.2, 0.25, 0.17, 0.03, tinte);
  F.rod([0.14, 0.56, -0.12], [0.14, 0.56, -0.108], 0.062, PAL.darkMetal, { seg: lod ? 8 : 16, caps: true });
  F.rod([0.14, 0.67, -0.12], [0.14, 0.67, -0.108], 0.032, PAL.darkMetal, { seg: lod ? 7 : 12, caps: true });
  L.ball(0.205, 0.7, -0.112, 0.01, gruen, klein);
  for (let i = 0; i < 3; i++) {
    const r = 0.07 + i * 0.05;
    rohr(F, [[0.25 + r * 0.5, 0.62 - r * 0.7, -0.1], [0.25 + r, 0.62, -0.1], [0.25 + r * 0.5, 0.62 + r * 0.7, -0.1]], 0.0085, senf, 4, 4);
  }
  // unten die gekaufte Uhr in der Tüte, sie winkt schon
  b.xf([0.52, 0, 0.18], [0, -0.3, 0], 1, () => {
    F.box(0, 0, 0, 0.44, 0.012, 0.24, PAL.wall[1]);
    for (const z of [-0.125, 0.125]) F.rbox(0, 0.004, z, 0.46, 0.42, 0.012, 0.006, PAL.wall[1]);
    for (const s of [-1, 1]) F.rbox(s * 0.221, 0.004, 0, 0.012, 0.415, 0.245, 0.005, PAL.duerr[2]);
    F.box(0, 0.33, 0, 0.436, 0.012, 0.24, PAL.duerr[1]);
    for (const z of [-0.134, 0.134]) rohr(F, [[-0.1, 0.38, z], [-0.1, 0.52, z * 1.25], [0, 0.57, z * 1.4], [0.1, 0.52, z * 1.25], [0.1, 0.38, z]].map(([x, y, q]) => [x, z > 0 ? 0.38 - (y - 0.38) * 0.8 : y, q]), 0.009, rot, 5, 3);
    F.ball(0, 0.15, 0.13, 0.07, rot, { ...rund, sz: 0.12 });
    b.organisch(() => b.xf([0, 0.53, 0], [-0.1, 0.05, -0.06], 1, () => {
      uhr(0.2, blau, 'froh', [-0.3, 0.42], [0.5, 0.15]);
      rohr(F, [[0.19, 0.02, 0], [0.29, 0.08, 0.04], [0.29, 0.22, 0.06]], 0.017, tinte, 6, 4);
      F.ball(0.29, 0.24, 0.062, 0.036, weiss, klein);
    }), FIGUR);
  });
  return { w: 1.7, d: 0.96, h: 1.32, fleck: [1.45, 0.85] };
}

// Frankfurt am Main. Ein Buch auf der Messe: Eine Katze sucht den Hund namens Hund, aber niemand kennt ihn.
function hundnamenshund(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.62, 0.05, 1.04, 0.05, PAL.door[2]);
  F.rbox(0, 0.046, 0, 1.5, 0.012, 0.92, 0.04, PAL.wall[3]);
  // das große Buch steht aufgeklappt, vorn drauf eine Pfote
  b.xf([0, 0.055, -0.1], [0, 0, 0], 1, () => {
    for (const s of [-1, 1]) b.xf([0, 0, 0], [0, s * 0.42, 0], 1, () => {
      F.rbox(s * 0.3, 0, 0, 0.6, 0.98, 0.028, 0.02, s < 0 ? PAL.awning[1] : rot);
      F.rbox(s * 0.29, 0.03, -0.05, 0.54, 0.92, 0.075, 0.012, PAL.chalk);
      if (!lod) for (let i = 0; i < 3; i++) F.box(s * 0.562, 0.04, -0.073 + i * 0.022, 0.003, 0.9, 0.004, PAL.stone);
      F.rbox(s * 0.31, 0.12, 0.012, 0.44, 0.72, 0.012, 0.04, s < 0 ? PAL.wall[3] : PAL.wall[1]);
      if (s < 0) {
        // Pfote
        F.ball(-0.31, 0.42, 0.022, 0.105, PAL.door[3], { ...rund, sy: 0.85, sz: 0.12 });
        for (const [x, y] of [[-0.44, 0.55], [-0.36, 0.63], [-0.26, 0.63], [-0.18, 0.55]]) F.ball(x, y, 0.022, 0.045, PAL.door[3], { ...klein, sy: 1.2, sz: 0.2 });
      } else {
        // und auf der anderen Seite ein großes Fragezeichen
        if (!lod) pinselzahl(F, '?', 0.32, 0.28, 0.026, 0.42, 0.03, PAL.door[2]);
      }
    });
    F.rod([0, 0, 0.004], [0, 0.99, 0.004], 0.028, PAL.door[2], { seg: lod ? 6 : 12, caps: true });
  });
  // der Hund sitzt davor, seelenruhig, mit seinem Namen am Halsband
  b.organisch(() => b.xf([-0.36, 0.055, 0.2], [0, 0.28, 0], 1.08, () => {
    rumpf(b, PAL.wall[1], { hell: weiss, ws: 13 });
    b.xf([0, 0.5, 0.03], [0.02, 0.05, 0.08], 1, () => {
      kopf(b, PAL.wall[1], { hell: weiss, ohr: 'ohne', innen: rosa, ws: 15 });
      F.ball(0.085, 0.045, 0.13, 0.075, PAL.door[3], { ...rund, sz: 0.55 });
      augen(b, 0.078, 0.035, 0.186, 0.027);
      for (const s of [-1, 1]) b.xf([s * 0.17, 0.1, 0.0], [0.1, 0, s * 0.35], 1, () => F.ball(s * 0.02, -0.075, 0, 0.12, PAL.door[3], { ...stoff(lod, 12), sx: 0.5, sz: 0.36 }));
      F.ball(0.02, -0.112, 0.2, 0.032, PAL.wall[2], { ...klein, sy: 1.1, sz: 0.5 });
    });
    F.torus(0, 0.345, 0.02, 0.135, 0.022, rot, { seg: lod ? 9 : 18, tube: lod ? 3 : 5 });
    arm(F, lod, [-0.15, 0.3, 0.06], [-0.19, 0.2, 0.14], [-0.13, 0.08, 0.2], PAL.wall[1], 0.042);
    arm(F, lod, [0.15, 0.3, 0.06], [0.19, 0.2, 0.14], [0.13, 0.08, 0.2], PAL.wall[1], 0.042);
    rohr(F, [[0.1, 0.1, -0.16], [0.26, 0.12, -0.2], [0.32, 0.27, -0.16]], (t) => 0.04 - 0.012 * t, PAL.door[3], 7, 4);
    // die Marke
    b.xf([0, 0.185, 0.215], [-0.16, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.29, 0.125, 0.018, 0.05, PAL.gold);
      F.rod([0, 0.12, 0], [0, 0.155, -0.02], 0.009, PAL.gold, stab);
      if (lod) F.box(0, 0.045, 0.012, 0.2, 0.04, 0.004, tinte);
      else druckschrift(F, 'HUND', 0, 0.032, 0.0125, 0.066, 0.0062, tinte);
    });
  }), FIGUR);
  // die Katze sucht mit der Lupe, genau in die andere Richtung
  b.organisch(() => b.xf([0.4, 0.055, 0.2], [0, 0.85, 0], 0.98, () => {
    rumpf(b, PAL.concrete, { hell: weiss, ws: 13 });
    b.xf([0, 0.5, 0.03], [0.05, 0.12, -0.05], 1, () => {
      kopf(b, PAL.concrete, { hell: weiss, ohr: 'spitz', ws: 15 });
      for (const x of [-0.035, 0.035]) if (!lod) F.rod([x, 0.178, 0.07], [x * 0.8, 0.13, 0.148], 0.011, PAL.granite, { seg: 5 });
      if (!lod) for (const s of [-1, 1]) for (const v of [-0.012, 0.012]) F.rod([s * 0.09, -0.04 + v, 0.2], [s * 0.21, -0.035 + v * 2.6, 0.17], 0.0035, tinte, { seg: 3 });
      // Detektivhut
      F.lathe(0, 0.125, -0.01, [[0.2, 0], [0.2, 0.012], [0.135, 0.02], [0.125, 0.085], [0.06, 0.12], [0, 0.125]], PAL.duerr[1], { seg: lod ? 10 : 20, sz: 0.95 });
      F.torus(0, 0.155, -0.01, 0.13, 0.012, PAL.walnut, { seg: lod ? 8 : 16, tube: 3 });
    });
    arm(F, lod, [-0.15, 0.3, 0.06], [-0.24, 0.26, 0.15], [-0.17, 0.35, 0.27], PAL.concrete, 0.04);
    arm(F, lod, [0.15, 0.3, 0.06], [0.2, 0.2, 0.13], [0.12, 0.14, 0.2], PAL.concrete, 0.04);
    rohr(F, [[-0.1, 0.1, -0.16], [-0.28, 0.12, -0.16], [-0.32, 0.3, -0.12], [-0.24, 0.4, -0.12]], 0.032, PAL.concrete, 7, 4);
    b.xf([-0.17, 0.36, 0.29], [0, 0, 0.1], 1, () => {
      F.rod([0, -0.06, 0], [0, 0.07, 0], 0.017, PAL.walnut, { seg: 7, caps: true });
      if (lod) F.rod([0, 0.165, -0.003], [0, 0.165, 0.003], 0.104, PAL.brass, { seg: 9, caps: true });
      else ring(F, 0, 0.165, 0, 0.092, 0.013, PAL.brass, 8);
      F.rod([0, 0.165, -0.004], [0, 0.165, 0.004], 0.086, PAL.skyHorizon, { seg: lod ? 9 : 20, caps: true });
      F.rod([-0.045, 0.185, 0.007], [-0.01, 0.215, 0.007], 0.006, weiss, stab);
    });
  }), FIGUR);
  // Pfotenspuren führen von der Katze geradewegs zum Hund
  if (!lod) for (let i = 0; i < 4; i++) {
    const [x, z] = [0.17 - i * 0.12, 0.44 + (i % 2) * 0.045];
    F.lathe(x, 0.056, z, [[0.022, 0], [0.018, 0.005], [0, 0.006]], PAL.door[3], { seg: 4, facet: true });
    for (const q of [-1, 0, 1]) F.lathe(x - 0.03, 0.056, z + q * 0.018, [[0.01, 0], [0, 0.005]], PAL.door[3], { seg: 4, facet: true });
  }
  return { w: 1.64, d: 1.24, h: 1.06, fleck: [1.5, 0.95] };
}

// Stuttgart. Die Juchtenkäfer sollen umziehen, findet Adam. „Mit so einem Miniatur-LKW?“
function kaeferlaster(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.05, 0.92, 0.04, PAL.asphaltTown);
  for (let i = 0; i < 4; i++) F.box(-0.6 + i * 0.4, 0.047, 0.36, 0.22, 0.006, 0.035, weiss);
  b.xf([0, 0.05, -0.06], [0, -0.16, 0], 1, () => {
    // Fahrgestell und Räder
    F.rbox(-0.02, 0.12, 0, 1.34, 0.07, 0.34, 0.02, PAL.darkMetal);
    for (const [x, d] of [[-0.44, 1], [-0.16, 1], [0.44, 1]]) for (const s of [-1, 1]) {
      F.rod([x, 0.12, s * 0.17], [x, 0.12, s * 0.27], 0.12 * d, tinte, { seg: lod ? 9 : 20, caps: true });
      F.rod([x, 0.12, s * 0.268], [x, 0.12, s * 0.278], 0.066, senf, { seg: lod ? 7 : 14, caps: true });
      F.ball(x, 0.12, s * 0.28, 0.024, chrom, { ...klein, sz: 0.5 });
    }
    // Führerhaus mit freundlichem Gesicht
    F.rbox(0.47, 0.17, 0, 0.36, 0.26, 0.5, 0.06, rot);
    F.rbox(0.42, 0.41, 0, 0.27, 0.24, 0.46, 0.06, rot);
    F.rbox(0.42, 0.625, 0, 0.29, 0.03, 0.48, 0.015, weiss);
    F.rbox(0.548, 0.45, 0, 0.022, 0.155, 0.38, 0.025, PAL.glassDark);
    for (const s of [-1, 1]) {
      F.rbox(0.43, 0.45, s * 0.225, 0.17, 0.14, 0.022, 0.025, PAL.glassDark);
      L.ball(0.65, 0.3, s * 0.17, 0.045, PAL.haze, { ...rund, sx: 0.4, ...schein });
      F.rbox(0.44, 0.31, s * 0.252, 0.06, 0.02, 0.012, 0.005, chrom);
      rohr(F, [[0.55, 0.52, s * 0.23], [0.58, 0.53, s * 0.3]], 0.008, tinte, 5, 1);
      F.rbox(0.58, 0.47, s * 0.31, 0.02, 0.1, 0.05, 0.01, tinte);
    }
    F.rbox(0.652, 0.21, 0, 0.022, 0.05, 0.28, 0.01, chrom);
    F.rbox(0.655, 0.14, 0, 0.05, 0.05, 0.5, 0.015, weiss);
    L.ball(0.38, 0.675, 0, 0.04, PAL.orange, { ...rund, ...schein });
    // Pritsche mit Holzwänden
    F.rbox(-0.25, 0.185, 0, 0.98, 0.04, 0.53, 0.012, holz);
    for (const s of [-1, 1]) for (const y of [0.235, 0.325]) F.rbox(-0.25, y, s * 0.262, 0.98, 0.075, 0.022, 0.01, hellholz);
    for (const x of [-0.728, 0.23]) for (const y of [0.235, 0.325]) F.rbox(x, y, 0, 0.022, 0.075, 0.5, 0.01, hellholz);
    for (const s of [-1, 1]) for (const x of [-0.7, -0.25, 0.2]) F.rbox(x, 0.215, s * 0.277, 0.035, 0.2, 0.014, 0.006, PAL.darkMetal);
    // der Lieblingsstamm fährt mit, samt Mulm und Pilz
    b.organisch(() => {
      F.lathe(-0.56, 0.22, -0.06, [[0.15, 0], [0.13, 0.12], [0.135, 0.4], [0.1, 0.42], [0.085, 0.3], [0, 0.3]], PAL.timber, { seg: lod ? 8 : 16 });
      F.ball(-0.42, 0.42, 0.0, 0.05, PAL.wall[1], { ...rund, sy: 0.4 });
      F.ball(-0.44, 0.34, 0.045, 0.036, PAL.wall[1], { ...klein, sy: 0.4 });
      rohr(F, [[-0.62, 0.55, -0.1], [-0.7, 0.68, -0.12], [-0.66, 0.78, -0.12]], (t) => 0.03 - 0.018 * t, PAL.timber, 6, 3);
      for (const [x, y] of [[-0.67, 0.81], [-0.72, 0.76], [-0.6, 0.79]]) F.ball(x, y, -0.12, 0.05, PAL.crown[1], { ...klein, sy: 0.7 });
    }, true);
    // der Käfer: braun glänzend, mit Reisekoffer und Kissen
    b.organisch(() => b.xf([-0.16, 0.25, 0.02], [0, 0.42, 0], 1, () => {
      F.ball(0, 0.18, -0.03, 0.2, PAL.walnut, { ...stoff(lod), sy: 1.0, sz: 0.88 });
      F.ball(0, 0.17, 0.05, 0.155, PAL.duerr[0], { ...stoff(lod, 14), sy: 1.05 });
      F.rod([0, 0.36, -0.13], [0, 0.06, -0.2], 0.008, PAL.brass, stab);
      F.ball(0, 0.45, 0.03, 0.165, PAL.walnut, { ...stoff(lod), sy: 0.9 });
      F.ball(0, 0.41, 0.115, 0.1, PAL.duerr[1], { ...stoff(lod, 12), sy: 0.72, sz: 0.8 });
      augen(b, 0.075, 0.485, 0.168, 0.034);
      for (const s of [-1, 1]) {
        F.ball(s * 0.112, 0.425, 0.158, 0.03, rosa, { ...klein, sz: 0.4 });
        rohr(F, [[s * 0.06, 0.58, 0.05], [s * 0.1, 0.68, 0.08], [s * 0.18, 0.7, 0.1]], 0.011, tinte, 5, 4);
        for (let i = 0; i < 3; i++) F.ball(s * (0.18 + i * 0.022), 0.705 + (i - 1) * 0.03, 0.105, 0.02, PAL.brass, klein);
        for (let i = 0; i < 2; i++) rohr(F, [[s * 0.15, 0.24 - i * 0.12, 0.08], [s * 0.24, 0.22 - i * 0.12, 0.13], [s * 0.2, 0.13 - i * 0.085, 0.19]], 0.018, tinte, 5, 3);
      }
      rohr(F, [[-0.034, 0.408, 0.193], [0, 0.39, 0.2], [0.034, 0.408, 0.193]], 0.008, tinte, 5, 3);
      // er winkt zum Abschied
      rohr(F, [[0.15, 0.32, 0.06], [0.27, 0.36, 0.1], [0.32, 0.5, 0.12]], 0.018, tinte, 5, 4);
      F.ball(0.322, 0.51, 0.122, 0.03, tinte, klein);
      // Reisehut
      F.lathe(0, 0.585, 0.02, [[0.125, 0], [0.125, 0.01], [0.075, 0.016], [0.07, 0.07], [0.03, 0.082], [0, 0.082]], senf, { seg: lod ? 8 : 18 });
      F.torus(0, 0.605, 0.02, 0.075, 0.009, rot, { seg: lod ? 7 : 14, tube: 3 });
    }), FIGUR);
    // Gepäck
    F.rbox(0.12, 0.225, -0.08, 0.15, 0.2, 0.26, 0.025, PAL.door[0]);
    for (const z of [-0.15, -0.01]) F.rbox(0.12, 0.2255, z, 0.156, 0.203, 0.022, 0.006, PAL.brass);
    rohr(F, [[0.12, 0.42, -0.12], [0.12, 0.46, -0.08], [0.12, 0.42, -0.04]], 0.01, PAL.walnut, 5, 3);
  });
  // ein kleiner Wegweiser: Bäume, dort entlang
  F.rod([-0.7, 0.04, 0.3], [-0.7, 0.72, 0.3], 0.018, chrom, stab);
  b.xf([-0.62, 0.54, 0.318], [0, 0, 0], 1, () => {
    F.extrude([[-0.16, 0], [0.12, 0], [0.2, 0.085], [0.12, 0.17], [-0.16, 0.17]].reverse(), -0.012, 0.012, PAL.signYellow);
    F.rod([-0.05, 0.025, 0.016], [-0.05, 0.07, 0.016], 0.011, holz, stab);
    F.ball(-0.05, 0.105, 0.016, 0.042, PAL.fir, { ...klein, sz: 0.3, laub: false });
    F.rod([0.05, 0.025, 0.016], [0.05, 0.06, 0.016], 0.009, holz, stab);
    F.ball(0.05, 0.09, 0.016, 0.034, PAL.fir, { ...klein, sz: 0.3, laub: false });
  });
  return { w: 1.68, d: 0.94, h: 1.08, fleck: [1.55, 0.85] };
}

// Bremen. Ein Euro ins Bremer Loch, und es kam nichts zurück. Der Hahn angelt ihn wieder heraus.
function lochangler(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.05, 1.08, 0.05, PAL.cobble);
  if (!lod) for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) {
    const [x, z] = [-0.68 + i * 0.226 + (r % 2 ? 0.05 : 0), -0.4 + r * 0.265];
    if (Math.hypot(x - 0.3, z - 0.1) < 0.47 || Math.abs(x) > 0.72) continue;
    F.rbox(x, 0.044, z, 0.2, 0.014 + 0.003 * ((i * 3 + r) % 3), 0.235, 0.004, [PAL.stone, PAL.concrete, PAL.granite][(i + r * 2) % 3]);
  }
  // die runde Bronzeplatte mit dem Schlitz
  F.lathe(0.3, 0.045, 0.1, [[0.43, 0], [0.42, 0.022], [0.38, 0.03], [0.37, 0.024], [0, 0.024]], PAL.brass, { seg: lod ? 14 : 32 });
  F.torus(0.3, 0.071, 0.1, 0.26, 0.01, PAL.duerr[0], { seg: lod ? 12 : 26, tube: 3 });
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * TAU;
    if (!lod) F.lathe(0.3 + Math.sin(w) * 0.325, 0.066, 0.1 + Math.cos(w) * 0.325, [[0.022, 0], [0.014, 0.01], [0, 0.012]], PAL.duerr[0], { seg: 6, facet: true });
  }
  F.rbox(0.3, 0.066, 0.1, 0.46, 0.008, 0.11, 0.04, tinte);
  // der Euro steckt halb im Schlitz und schaut ganz unschuldig
  b.xf([0.3, 0.19, 0.1], [0, 0, 0.1], 1, () => {
    F.rod([0, 0, -0.022], [0, 0, 0.022], 0.19, PAL.gold, { seg: lod ? 12 : 28, caps: true });
    for (const s of [-1, 1]) F.rod([0, 0, s * 0.02], [0, 0, s * 0.026], 0.135, chrom, { seg: lod ? 12 : 26, caps: true });
    for (const s of [-1, 1]) {
      F.ball(s * 0.05, 0.05, 0.028, 0.024, tinte, { ...klein, sy: 1.15, sz: 0.5 });
      F.ball(s * 0.085, 0.01, 0.027, 0.02, rosa, { ...klein, sz: 0.3 });
    }
    rohr(F, [[-0.03, -0.0, 0.03], [0, -0.014, 0.031], [0.03, -0.0, 0.03]], 0.006, tinte, 5, 3);
    // der Haken in der Öse oben
    if (!lod) ring(F, 0, 0.21, 0, 0.026, 0.008, PAL.brass, 6);
    if (!lod) pinselzahl(F, '1 €', 0, 0.088, 0.029, 0.062, 0.0062, PAL.kuerbis[0]);
  });
  // unten halten zwei Pfoten dagegen
  b.organisch(() => {
    for (const s of [-1, 1]) {
      rohr(F, [[0.3 + s * 0.2, 0.05, 0.12], [0.3 + s * 0.23, 0.14, 0.14], [0.3 + s * 0.16, 0.19, 0.14]], 0.03, PAL.concrete, 7, 3);
      F.ball(0.3 + s * 0.145, 0.195, 0.142, 0.045, PAL.concrete, rund);
      if (!lod) for (let i = -1; i <= 1; i++) F.ball(0.3 + s * 0.115, 0.195 + i * 0.025, 0.16, 0.016, rosa, klein);
    }
  }, true);
  // der Hahn stemmt sich mit der Angel dagegen
  b.organisch(() => b.xf([-0.36, 0.05, -0.04], [0, 0.62, 0.14], 1, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.08, 0.02, 0.05], [s * 0.075, 0.2, 0.0], 0.018, PAL.orange, stab);
      for (const w of [-0.5, 0, 0.5]) F.rod([s * 0.08, 0.018, 0.05], [s * 0.08 + Math.sin(w) * 0.11, 0.016, 0.05 + Math.cos(w) * 0.11], 0.015, PAL.orange, { seg: lod ? 3 : 5, caps: true });
    }
    F.ball(0, 0.36, 0, 0.2, PAL.kuerbis[0], { ...stoff(lod), sy: 1.02 });
    F.ball(0, 0.35, 0.06, 0.155, PAL.kuerbis[1], { ...stoff(lod, 14), sy: 1.08 });
    F.lathe(0, 0.44, 0.02, [[0.17, 0], [0.15, 0.09], [0.12, 0.2], [0, 0.22]], PAL.brass, { seg: lod ? 9 : 18 });
    F.ball(0, 0.72, 0.03, 0.145, PAL.brass, { ...stoff(lod, 16) });
    // Kamm, Kehllappen, Schnabel
    for (const [z, y, r] of [[0.09, 0.86, 0.05], [0.02, 0.895, 0.06], [-0.06, 0.87, 0.052]]) F.ball(0, y, z, r, rot, { ...rund, sx: 0.5 });
    b.xf([0, 0.715, 0.165], [1.57, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.045, 0], [0.03, 0.05], [0, 0.095]], PAL.orange, { seg: lod ? 6 : 10 }));
    for (const s of [-1, 1]) F.ball(s * 0.028, 0.635, 0.155, 0.034, rot, { ...klein, sy: 1.35, sz: 0.6 });
    augen(b, 0.068, 0.76, 0.14, 0.026);
    for (const s of [-1, 1]) F.rod([s * 0.1, 0.825, 0.13], [s * 0.04, 0.8, 0.155], 0.01, PAL.walnut, stab);
    // Schwanzfedern
    for (const [w, f, l] of [[-0.5, PAL.patina, 0.3], [-0.2, PAL.fir, 0.36], [0.12, PAL.patina, 0.38], [0.42, PAL.fir, 0.32]]) if (!lod || Math.abs(w) > 0.15) rohr(F, [[w * 0.1, 0.42, -0.16], [w * 0.3, 0.42 + l * 0.7, -0.27], [w * 0.5, 0.42 + l * 0.92, -0.4], [w * 0.6, 0.42 + l * 0.55, -0.48]], (t) => 0.04 - 0.024 * t, f, 6, 2);
    // Flügel um die Rute
    for (const s of [-1, 1]) rohr(F, [[s * 0.17, 0.46, 0.03], [s * 0.2, 0.36, 0.14], [s * 0.05, 0.37 + s * 0.035, 0.24]], (t) => 0.06 - 0.02 * t, PAL.kuerbis[0], 7, 4);
  }), FIGUR);
  rohr(F, [[-0.36, 0.33, 0.06], [-0.18, 0.55, 0.13], [0.02, 0.92, 0.15], [0.2, 1.12, 0.13], [0.33, 1.08, 0.11]], (t) => 0.02 - 0.012 * t, holz, 6, 4);
  F.rod([-0.16, 0.585, 0.14], [-0.16, 0.585, 0.2], 0.045, chrom, { seg: lod ? 7 : 12, caps: true });
  F.rod([0.33, 1.08, 0.11], [0.279, 0.42, 0.1], 0.0055, weiss, { seg: 4, caps: true });
  // schon bereit: das Sparschwein
  b.organisch(() => b.xf([-0.62, 0.05, 0.34], [0, 0.35, 0], 0.72, () => {
    F.ball(0, 0.15, 0, 0.16, rosa, { ...stoff(lod, 14), sx: 0.9, sz: 1.1 });
    F.rod([0, 0.15, 0.14], [0, 0.15, 0.205], 0.05, PAL.wall[5], { seg: lod ? 6 : 12, caps: true });
    augen(b, 0.06, 0.2, 0.145, 0.018);
    for (const s of [-1, 1]) {
      F.ball(s * 0.02, 0.152, 0.206, 0.01, PAL.roeschen[0], klein);
      F.lathe(s * 0.075, 0.265, 0.06, [[0.035, 0], [0.018, 0.04], [0, 0.06]], PAL.wall[5], { seg: 6 });
      for (const z of [-0.08, 0.08]) F.rod([s * 0.075, 0, z], [s * 0.075, 0.08, z], 0.036, PAL.wall[5], { seg: 6, caps: true });
    }
    F.rbox(0, 0.302, -0.02, 0.022, 0.012, 0.1, 0.004, tinte);
  }), FIGUR);
  return { w: 1.94, d: 1.1, h: 1.16, fleck: [1.45, 0.95] };
}

const stuecke = { dinoschild, apfelwaage, wasserprofi, kissenfenster, holzgesicht, uhrenruf, hundnamenshund, kaeferlaster, lochangler };
export const ortsstueckeWechsel1 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
