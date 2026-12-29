// Kleine Stücke am Platz, Orte mit fünf bis neun Gags im Archiv, zweiter Teil. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster,
// Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte2.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { ring, schlaufe, vier, pinselzahl, weicheBahn, LEUCHTGRUEN } from './feinbau.js';
import { augen, korn, leicht, rohr } from './ortsstuecke-kleinorte.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const hellholz = PAL.wood;
const rosa = PAL.blossom[0];
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5, caps: true };
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;
const stoff = (lod, ws = 18) => ({ ws: lod ? 8 : ws, hs: lod ? 5 : Math.round(ws * 0.55), fest: true });

// Marseille. MC Adam reimte über die Aussicht und die LTE-Antenne. Seitdem hat sie ein Mikrofon.
function antennenrap(b) {
  const { F, L, lod } = b;
  // ein Stück Dach mit Mönch und Nonne
  b.organisch(() => {
    F.rbox(0, 0, 0, 1.38, 0.12, 0.96, 0.02, PAL.wall[0]);
    const n = lod ? 5 : 9;
    for (let i = 0; i < n; i++) F.rod([-0.58 + (i / (n - 1)) * 1.16, 0.115, -0.43 - (i % 2) * 0.014], [-0.58 + (i / (n - 1)) * 1.16, 0.115, 0.43 + (i % 2) * 0.014], lod ? 0.1 : 0.078, PAL.roof[i % 2 ? 0 : 2], { seg: lod ? 6 : 10, caps: true });
  }, false);
  // Mast mit drei Streben
  F.rod([0, 0.1, -0.08], [0, 1.72, -0.08], 0.045, chrom, { seg: lod ? 6 : 12, caps: true });
  for (let i = 0; i < 3; i++) {
    const w = (i / 3) * TAU + Math.PI;
    F.rod([Math.sin(w) * 0.34, 0.14, -0.08 + Math.cos(w) * 0.3], [0, 0.62, -0.08], 0.018, chrom, stab);
  }
  // die drei Antennenkästen als Frisur
  for (const [s, w] of [[-1, -0.62], [1, 0.62]]) b.xf([s * 0.17, 1.22, -0.1], [0, w, -s * 0.1], 1, () => {
    F.rbox(s * 0.1, 0, 0, 0.17, 0.62, 0.1, 0.04, PAL.frame);
    F.rbox(s * 0.1, 0.06, 0.046, 0.1, 0.5, 0.012, 0.02, PAL.concrete);
    F.rod([s * 0.1, -0.07, 0], [s * 0.1, 0.01, 0], 0.016, tinte, stab);
    F.rod([-s * 0.13, 0.2, 0], [s * 0.05, 0.2, 0], 0.018, chrom, stab);
  });
  // der Kopf: der mittlere Kasten
  b.organisch(() => {
    F.rbox(0, 0.92, 0.08, 0.44, 0.56, 0.26, 0.1, weiss);
    // Sonnenbrille
    for (const s of [-1, 1]) {
      F.rbox(s * 0.098, 1.23, 0.212, 0.165, 0.12, 0.03, 0.05, tinte);
      if (!lod) F.rod([s * 0.098 - 0.045, 1.27, 0.23], [s * 0.098 - 0.01, 1.32, 0.23], 0.008, PAL.glass, stab);
    }
    F.rod([-0.03, 1.31, 0.222], [0.03, 1.31, 0.222], 0.014, tinte, stab);
    F.ball(-0.03, 1.09, 0.212, 0.066, tinte, { ...rund, sy: 0.85, sz: 0.3 });
    F.ball(-0.03, 1.067, 0.222, 0.04, rot, { ...klein, sy: 0.6, sz: 0.4 });
    for (const s of [-1, 1]) F.ball(s * 0.15, 1.14, 0.205, 0.034, rosa, { ...klein, sz: 0.3 });
    // Kappe, der Schirm zur Seite
    F.ball(0, 1.46, 0.08, 0.235, rot, { ...rund, sy: 0.62, sz: 0.72, lat: [0, 1.571] });
    b.xf([0, 1.47, 0.08], [0, 0.6, 0], 1, () => F.rbox(0, 0, 0.2, 0.26, 0.022, 0.24, 0.09, PAL.rust));
    F.ball(0, 1.605, 0.08, 0.022, weiss, klein);
    // Goldkette
    const kette = weicheBahn([[-0.2, 0.93, 0.18], [-0.13, 0.83, 0.23], [0, 0.78, 0.25], [0.13, 0.83, 0.23], [0.2, 0.93, 0.18]], lod ? 1 : 3);
    kette.forEach((p) => F.ball(...p, 0.022, PAL.gold, { ws: 6, hs: 3, fest: true }));
    F.rod([0, 0.7, 0.245], [0, 0.7, 0.268], 0.075, PAL.gold, { seg: lod ? 8 : 18, caps: true });
    pinselzahl(F, 'm', 0.004, 0.676, 0.276, 0.075, 0.007, tinte);
    // Arme: einer am Mikrofon, einer mit in der Luft
    rohr(F, [[-0.2, 0.98, 0.08], [-0.4, 0.88, 0.16], [-0.36, 0.98, 0.34], [-0.2, 1.04, 0.38]], 0.032, chrom, lod ? 5 : 9);
    F.ball(-0.19, 1.045, 0.385, 0.05, weiss, rund);
    rohr(F, [[0.2, 0.98, 0.08], [0.42, 0.92, 0.12], [0.5, 1.1, 0.16]], 0.032, chrom, lod ? 5 : 9);
    F.ball(0.505, 1.13, 0.165, 0.052, weiss, rund);
    for (const k of [-1, 1]) F.rod([0.505 + k * 0.02, 1.15, 0.17], [0.505 + k * 0.05, 1.235, 0.175], 0.017, weiss, { seg: 6, caps: true });
  }, FIGUR);
  F.rod([-0.26, 0.98, 0.41], [-0.14, 1.07, 0.375], 0.024, tinte, { seg: 8, caps: true });
  F.ball(-0.105, 1.095, 0.365, 0.05, chrom, rund);
  // Funkwellen, sie leuchten am Abend
  for (const s of [-1, 1]) for (const k of lod ? [1] : [0, 1, 2]) {
    const r = 0.09 + k * 0.075;
    rohr(L, [-0.7, 0, 0.7].map((w) => [s * (0.36 + Math.cos(w) * r), 1.72 + Math.sin(w) * r * 0.9 - 0.06, -0.12]), 0.013, LEUCHTGRUEN, 5, lod ? 1 : 3);
  }
  for (const s of [-1, 1]) F.rod([s * 0.3, 1.65, -0.131], [s * 0.61, 1.655, -0.131], 0.006, chrom, { seg: 4, caps: true });
  // Gettoblaster auf dem Dach
  b.xf([0.4, 0.17, 0.22], [0, -0.24, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.24, 0.14, 0.03, PAL.darkMetal);
    for (const s of [-1, 1]) {
      F.rod([s * 0.13, 0.11, 0.066], [s * 0.13, 0.11, 0.078], 0.072, chrom, { seg: lod ? 8 : 18, caps: true });
      F.rod([s * 0.13, 0.11, 0.07], [s * 0.13, 0.11, 0.082], 0.05, tinte, { seg: lod ? 7 : 14, caps: true });
    }
    F.rbox(0, 0.05, 0.068, 0.09, 0.08, 0.012, 0.01, senf);
    if (!lod) for (let i = 0; i < 5; i++) L.box(-0.05 + i * 0.025, 0.18, 0.07, 0.016, 0.018 + (i % 3) * 0.008, 0.006, LEUCHTGRUEN, schein);
    rohr(F, [[-0.17, 0.23, 0], [-0.15, 0.31, 0], [0.15, 0.31, 0], [0.17, 0.23, 0]], 0.014, chrom, 6);
  });
  return { w: 1.42, d: 1.02, h: 1.9, fleck: [1.2, 0.85] };
}

// Narbonne. Aus der alten Colaflasche schießt eine Schlange. Adam war schon weg.
function colaschlange(b) {
  const { F, lod } = b;
  const cola = PAL.walnut;
  // Pfütze
  b.organisch(() => {
    F.ball(0.1, 0, 0.16, 0.56, PAL.kolben, { ws: lod ? 9 : 22, hs: 3, fest: true, sy: 0.03, sz: 0.6, lat: [0, 1.571] });
    F.ball(0.5, 0, 0.3, 0.22, PAL.kolben, { ws: lod ? 7 : 16, hs: 3, fest: true, sy: 0.055, sz: 0.7, lat: [0, 1.571] });
  }, FIGUR);
  // die Flasche liegt schräg auf einem Kissen aus Staub, seit sieben Jahren
  b.xf([-0.5, 0.17, -0.06], [0, 0.2, -1.02], 1, () => {
    F.lathe(0, 0, 0, [[0.1, 0], [0.155, 0.03], [0.16, 0.12], [0.145, 0.2], [0.16, 0.3], [0.16, 0.42], [0.11, 0.55], [0.055, 0.66], [0.052, 0.72], [0.06, 0.725], [0.06, 0.75]], cola, { seg: lod ? 9 : 22, bottom: true });
    F.lathe(0, 0.21, 0, [[0.155, 0], [0.166, 0.03], [0.166, 0.17], [0.162, 0.2]], PAL.orange, { seg: lod ? 9 : 22, top: false });
    F.lathe(0, 0.27, 0, [[0.168, 0], [0.168, 0.055]], weiss, { seg: lod ? 9 : 22, top: false });
    F.lathe(0, 0.74, 0, [[0.052, 0], [0.075, 0.03], [0.05, 0.06]], PAL.haze, { seg: lod ? 7 : 12 });
  });
  F.rbox(-0.34, 0, -0.1, 0.34, 0.24, 0.3, 0.02, hellholz);
  for (const y of [0.05, 0.15]) F.box(-0.34, y, 0.045, 0.34, 0.05, 0.02, PAL.wall[0]);
  // der Strahl wird zur Schlange
  const weg = weicheBahn([[0.14, 0.61, 0.07], [0.32, 0.68, 0.1], [0.52, 0.6, 0.06], [0.56, 0.42, -0.08], [0.38, 0.3, -0.2], [0.16, 0.42, -0.22], [0.12, 0.68, -0.16], [0.22, 0.92, -0.06], [0.2, 1.12, 0.06], [0.08, 1.2, 0.18]], lod ? 1 : 4);
  b.organisch(() => {
    rohr(F, weg, (t) => 0.055 + 0.04 * Math.min(1, t * 4) - 0.012 * t, cola, lod ? 6 : 12, 1);
    // heller Bauch aus Schaum, Flecken auf dem Rücken
    if (!lod) for (let i = 3; i < weg.length - 3; i += 2) {
      const [x, y, z] = weg[i];
      F.ball(x + (i % 4 ? 0.02 : -0.02), y + 0.052, z + 0.058, 0.036, i % 4 ? PAL.haze : PAL.wood, { ws: 7, hs: 4, fest: true });
    }
    // Kopf
    b.xf([0.05, 1.22, 0.24], [0.12, -0.18, 0], 1, () => {
      F.ball(0, 0, 0, 0.135, cola, { ...stoff(lod, 18), sy: 0.82, sz: 1.18 });
      F.ball(0, -0.045, 0.03, 0.118, PAL.haze, { ...stoff(lod, 16), sy: 0.6, sz: 1.2 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.07, 0.085, 0.06, 0.047, PAL.signYellow, rund);
        F.ball(s * 0.072, 0.092, 0.1, 0.02, tinte, { ...klein, sx: 0.6, sy: 1.4 });
        F.ball(s * 0.03, 0.02, 0.157, 0.009, tinte, klein);
        F.ball(s * 0.105, -0.01, 0.095, 0.026, rosa, { ...klein, sz: 0.7 });
      }
      // Zunge
      F.rod([0, -0.03, 0.14], [0, -0.05, 0.25], 0.011, rot, stab);
      for (const s of [-1, 1]) F.rod([0, -0.05, 0.25], [s * 0.035, -0.07, 0.3], 0.008, rot, stab);
    });
  }, FIGUR);
  // eine Schlaufe des Leibs liegt auf der Pfütze auf und trägt den Rest
  b.organisch(() => rohr(F, [[0.52, 0.42, -0.06], [0.6, 0.2, 0.02], [0.5, 0.07, 0.12], [0.3, 0.06, 0.2], [0.12, 0.05, 0.26]], (t) => 0.08 - 0.06 * t, cola, lod ? 6 : 11, 3), FIGUR);
  // Schaum und Bläschen
  b.organisch(() => {
    for (const [x, y, z, r] of [[0.1, 0.6, 0.06, 0.085], [0.18, 0.66, 0.1, 0.06], [0.16, 0.55, 0.13, 0.05], [0.06, 0.53, 0.11, 0.05]]) F.ball(x, y, z, r, PAL.haze, stoff(lod, 10));
    if (!lod) for (const [x, z, r] of [[-0.1, 0.36, 0.05], [0.02, 0.42, 0.036], [-0.18, 0.3, 0.03], [0.34, 0.42, 0.045], [0.44, 0.36, 0.03], [0.6, 0.36, 0.038]]) F.ball(x, 0.02, z, r, PAL.haze, { ...stoff(0, 9), lat: [-0.35, 1.571] });
  }, FIGUR);
  // der Deckel ist bis ans andere Ende geflogen
  b.xf([-0.62, 0, 0.36], [0, 0.4, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.085, 0], [0.085, 0.05], [0.07, 0.062]], rot, { seg: lod ? 8 : 18 });
    if (!lod) for (let i = 0; i < 12; i++) F.rod([Math.sin((i / 12) * TAU) * 0.086, 0.004, Math.cos((i / 12) * TAU) * 0.086], [Math.sin((i / 12) * TAU) * 0.086, 0.046, Math.cos((i / 12) * TAU) * 0.086], 0.007, PAL.rust, { seg: 3, caps: true });
  });
  // ein Spinnennetz am Kistenrand: Sie stand lange ganz hinten
  if (!lod) {
    const m = [-0.505, 0.235, 0.06];
    const p = (w, r) => [m[0] + Math.cos(w) * r, m[1] - Math.sin(w) * r, m[2] + 0.004];
    for (const w of [0, 0.4, 0.8, 1.2, 1.57]) F.rod(m, p(w, 0.17), 0.003, weiss, { seg: 3, caps: true });
    for (const r of [0.06, 0.11, 0.155]) for (let i = 0; i < 4; i++) F.rod(p(i * 0.4, r), p((i + 1) * 0.4, r), 0.003, weiss, { seg: 3, caps: true });
  }
  return { w: 1.64, d: 1.1, h: 1.38, fleck: [1.3, 0.85] };
}

// Rüdersdorf. Eine Heimfahrt mit Mond und Wischwasser: Der Kanister putzt den Mond.
function mondwischer(b) {
  const { F, L, lod } = b;
  // der Mond steht auf einem Sternenhügel
  b.organisch(() => F.ball(0.26, 0, -0.2, 0.5, PAL.marine, { ...stoff(lod, 20), sy: 0.42, sz: 0.62, lat: [0, 1.571] }), FIGUR);
  const [mx, my, mz, R] = [0.26, 1.02, -0.2, 0.52];
  F.rod([mx, 0.1, mz], [mx, 0.62, mz], 0.05, PAL.marine, { seg: lod ? 6 : 12, caps: true });
  L.ball(mx, my, mz, R, PAL.brass, { ws: lod ? 12 : 28, hs: lod ? 6 : 12, fest: true, sz: 0.34, flat: true, k: 0.94 });
  // ein Gesicht mit geschlossenen Augen, Krater
  const vorn = (x, y) => mz + 0.34 * Math.sqrt(Math.max(0, R * R - x * x - y * y));
  const auf = (x, y, d = 0.008) => [mx + x, my + y, vorn(x, y) + d];
  for (const s of [-1, 1]) {
    rohr(F, [-1, -0.5, 0, 0.5, 1].map((t) => auf(s * 0.15 + t * 0.065, 0.06 - 0.035 * (1 - t * t))), 0.012, PAL.rust, 6);
    F.ball(...auf(s * 0.25, -0.05, -0.004), 0.05, PAL.orange, { ...rund, sz: 0.3 });
  }
  rohr(F, [-1, -0.4, 0.4, 1].map((t) => auf(t * 0.09, -0.1 - 0.035 * (1 - t * t))), 0.013, PAL.rust, 6);
  if (!lod) for (const [x, y, r] of [[-0.3, 0.24, 0.05], [0.02, 0.36, 0.04], [0.32, 0.22, 0.035], [-0.12, -0.32, 0.045], [0.18, -0.34, 0.03]]) F.ball(...auf(x, y, -0.006), r, PAL.gold, { ...rund, sz: 0.25 });
  // Straßenstaub auf der rechten Backe, den holt der Wischer noch
  for (const [x, y, r] of [[0.4, 0.06, 0.06], [0.42, -0.08, 0.05], [0.36, -0.2, 0.045], [0.33, 0.12, 0.035]]) F.ball(...auf(x, y, -0.004), r, PAL.stone, { ...rund, sz: 0.3 });
  // Sterne am Hügel
  for (const [x, y, z] of [[-0.02, 0.14, 0.05], [0.24, 0.12, 0.12], [0.5, 0.13, 0.05]]) {
    const k = 0.045;
    L.extrude(Array.from({ length: 10 }, (_, i) => [x + Math.sin((i / 10) * TAU) * (i % 2 ? k * 0.45 : k), y + Math.cos((i / 10) * TAU) * (i % 2 ? k * 0.45 : k)]), z - 0.02, z + 0.012, PAL.brass, { flat: true });
  }
  // der Kanister: blau, mit Griff, rotem Deckel und Gesicht
  b.organisch(() => b.xf([-0.44, 0, 0.2], [0, 0.32, 0], 1, () => {
    F.rbox(0, 0, 0, 0.46, 0.5, 0.3, 0.08, blau);
    F.rbox(-0.04, 0.47, 0, 0.34, 0.1, 0.24, 0.07, blau);
    rohr(F, [[-0.17, 0.52, 0], [-0.18, 0.67, 0], [-0.06, 0.71, 0], [0.04, 0.69, 0], [0.05, 0.54, 0]], 0.032, blau, lod ? 5 : 9);
    F.rod([0.14, 0.49, 0], [0.17, 0.6, 0], 0.05, blau, { seg: lod ? 7 : 14, caps: true });
    F.rod([0.165, 0.585, 0], [0.18, 0.65, 0], 0.062, rot, { seg: lod ? 7 : 14, caps: true });
    // Etikett: eine Scheibe mit Wischer
    F.rbox(0, 0.05, 0.15, 0.36, 0.15, 0.02, 0.03, weiss);
    F.extrude([[-0.13, 0.075], [0.13, 0.075], [0.09, 0.175], [-0.09, 0.175]], 0.15, 0.168, PAL.glass);
    F.rod([0.0, 0.08, 0.171], [0.06, 0.16, 0.171], 0.007, tinte, stab);
    augen(b, 0.085, 0.36, 0.155, 0.034);
    for (const s of [-1, 1]) F.ball(s * 0.15, 0.305, 0.148, 0.032, rosa, { ...klein, sz: 0.3 });
    rohr(F, [[-0.06, 0.305, 0.153], [-0.025, 0.275, 0.156], [0.025, 0.275, 0.156], [0.06, 0.305, 0.153]], 0.01, tinte, 5);
    // Füßchen
    for (const s of [-1, 1]) F.ball(s * 0.12, 0.0335, 0.17, 0.06, rot, { ...rund, sy: 0.55, sz: 1.3 });
    // linker Arm in der Hüfte
    rohr(F, [[-0.22, 0.36, 0.02], [-0.33, 0.28, 0.06], [-0.23, 0.2, 0.12]], 0.026, blau, lod ? 5 : 8);
  }), FIGUR);
  // der rechte Arm ist ein Scheibenwischer und liegt am Mond an
  const hand = auf(0.05, -0.2, 0.05);
  rohr(F, [[-0.25, 0.36, 0.13], [-0.08, 0.46, 0.2], [0.1, 0.6, 0.16], hand], 0.026, blau, lod ? 5 : 9);
  F.ball(...hand, 0.045, weiss, rund);
  const [u, v] = [auf(0.02, -0.26, 0.035), auf(0.3, 0.2, 0.035)];
  F.rod(u, v, 0.018, tinte, { seg: 6, caps: true });
  rohr(F, [0, 0.33, 0.67, 1].map((t) => auf(0.0 + t * 0.32, -0.32 + t * 0.6, 0.016)), 0.014, PAL.darkMetal, 5);
  // Tropfen
  for (const [x, y, r] of [[0.0, -0.4, 0.03], [0.14, -0.42, 0.024], [-0.1, -0.44, 0.022]]) F.ball(...auf(x, y, 0.004), r, PAL.water, { ...rund, sy: 1.35 });
  F.ball(0.16, 0, 0.3, 0.2, PAL.water, { ws: lod ? 8 : 18, hs: 3, fest: true, sy: 0.06, sz: 0.6, lat: [0, 1.571] });
  return { w: 1.62, d: 1.04, h: 1.58, fleck: [1.4, 0.9] };
}

// Arles. Die Fahne des Liegerads nach den Stunts. Sie ist eben ein Gebrauchsgegenstand.
function restfahne(b) {
  const { F, lod } = b;
  const r = 0.3;
  const [rx, rz] = [0.2, -0.16];
  // das Hinterrad mit einem Stück Rahmen, aufgebockt
  ring(F, rx, r + 0.036, rz, r, 0.036, tinte, 12);
  ring(F, rx, r + 0.036, rz, r - 0.05, 0.013, chrom, 11);
  for (let i = 0; i < (lod ? 3 : 8); i++) {
    const w = (i / (lod ? 3 : 8)) * Math.PI;
    F.rod([rx - Math.cos(w) * (r - 0.05), r + 0.036 - Math.sin(w) * (r - 0.05), rz], [rx + Math.cos(w) * (r - 0.05), r + 0.036 + Math.sin(w) * (r - 0.05), rz], 0.0045, chrom, { seg: 3, caps: true });
  }
  F.rod([rx, r + 0.036, rz - 0.08], [rx, r + 0.036, rz + 0.08], 0.035, chrom, { seg: lod ? 7 : 14, caps: true });
  for (const s of [-1, 1]) {
    rohr(F, [[rx, r + 0.036, rz + s * 0.075], [rx - 0.24, r + 0.02, rz + s * 0.085], [rx - 0.48, r + 0.0, rz + s * 0.05]], 0.02, PAL.orange, 7);
    // Bock
    F.rod([rx - 0.46, r + 0.0, rz + s * 0.05], [rx - 0.52, 0.012, rz + s * 0.26], 0.018, chrom, stab);
    F.rod([rx, r + 0.05, rz + s * 0.075], [rx - 0.1, 0.77, rz + s * 0.085], 0.015, PAL.orange, stab);
  }
  // Rückenlehne des Liegesitzes
  const lehne = weicheBahn([[rx - 0.5, 0.36], [rx - 0.4, 0.42], [rx - 0.28, 0.62], [rx - 0.16, 0.9]], lod ? 1 : 3);
  for (let i = 0; i < lehne.length - 1; i++) {
    const [[x0, y0], [x1, y1]] = [lehne[i], lehne[i + 1]];
    vier(F, [x0, y0, rz - 0.15], [x1, y1, rz - 0.15], [x1, y1, rz + 0.15], [x0, y0, rz + 0.15], i % 2 ? blau : PAL.marine);
  }
  for (const s of [-1, 1]) rohr(F, lehne.map(([x, y]) => [x, y, rz + s * 0.15]), 0.018, chrom, 6, 1);
  F.ball(rx - 0.15, 0.94, rz, 0.075, PAL.marine, { ...stoff(lod, 12), sx: 0.7, sz: 1.7 });
  // Gepäckträger mit gelben Taschen
  F.rbox(rx + 0.12, 0.735, rz, 0.4, 0.03, 0.17, 0.02, chrom);
  for (const s of [-1, 1]) {
    F.rod([rx + 0.26, 0.74, rz + s * 0.07], [rx + 0.02, r + 0.05, rz + s * 0.08], 0.011, chrom, stab);
    F.rbox(rx + 0.16, 0.42, rz + s * 0.14, 0.32, 0.32, 0.11, 0.04, senf);
    F.rbox(rx + 0.16, 0.64, rz + s * 0.145, 0.33, 0.11, 0.125, 0.03, PAL.gold);
    F.rbox(rx + 0.16, 0.58, rz + s * 0.205, 0.05, 0.1, 0.012, 0.01, tinte);
  }
  // die Stange biegt sich, oben hängt, was von der Fahne übrig ist
  const stange = [[rx + 0.3, 0.74, rz], [rx + 0.36, 1.15, rz + 0.01], [rx + 0.33, 1.5, rz + 0.02], [rx + 0.25, 1.76, rz + 0.03]];
  rohr(F, stange, 0.013, weiss, 7);
  F.ball(rx + 0.25, 1.77, rz + 0.03, 0.026, rot, klein);
  // zerfetzter Rand: Dreiecke in zwei Farben, mit Löchern dazwischen
  const st = (y) => {
    const t = (y - 1.3) / 0.42;
    return rx + 0.355 - 0.085 * t;
  };
  const tuch = (u, y) => [st(y) - u, y + 0.02 * Math.sin(u * 9) - u * 0.05, rz + 0.025 + 0.045 * Math.sin(u * 8 + 0.4)];
  const zeilen = lod ? 3 : 6;
  for (let i = 0; i < zeilen; i++) {
    const y0 = 1.3 + (i / zeilen) * 0.42;
    const y1 = 1.3 + ((i + 1) / zeilen) * 0.42;
    const lang = [0.3, 0.5, 0.36, 0.24, 0.42, 0.56][lod ? i * 2 + 1 : i];
    const teile = lod ? 1 : 3;
    for (let k = 0; k < teile; k++) {
      const [a, c] = [(k / teile) * lang, ((k + 1) / teile) * lang];
      const spitz = k === teile - 1;
      vier(F, tuch(a, y0), tuch(spitz ? c * 0.88 : c, y0 + (spitz ? 0.012 : 0)), tuch(c, y1 - (spitz ? 0.018 : 0)), tuch(a, y1), i < zeilen / 2 ? PAL.orange : PAL.signYellow);
    }
  }
  // ein Flicken sitzt schon drauf
  if (!lod) {
    vier(F, ...[[0.07, 1.42], [0.18, 1.41], [0.19, 1.52], [0.08, 1.53]].map(([x, y]) => tuch(x, y).map((q, k) => (k === 2 ? q + 0.006 : q))), blau);
    for (const [x, y] of [[0.07, 1.42], [0.18, 1.41], [0.19, 1.52], [0.08, 1.53]]) {
      const p = tuch(x, y);
      F.rod([p[0] - 0.012, p[1] - 0.008, p[2] + 0.009], [p[0] + 0.012, p[1] + 0.008, p[2] + 0.009], 0.004, weiss, { seg: 3, caps: true });
    }
  }
  // die Fetzen liegen auf dem Pflaster
  for (const [x, z, w, c, k] of [[-0.42, 0.3, 0.4, PAL.orange, 1], [-0.12, 0.42, -0.6, PAL.signYellow, 0.8], [0.06, 0.24, 1.3, PAL.orange, 0.6], [-0.62, 0.42, 2.0, PAL.signYellow, 0.7]]) b.xf([x, 0.008, z], [0, w, 0], k, () => {
    vier(F, [-0.13, 0, -0.05], [0.1, 0.03, -0.06], [0.16, 0.0, 0.05], [-0.1, 0.035, 0.06], c);
  });
  // Nähzeug: Es geht noch
  b.xf([0.5, 0, 0.32], [0, -0.3, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.085, 0], [0.085, 0.025], [0.05, 0.035], [0.05, 0.165], [0.085, 0.175], [0.085, 0.2]], [hellholz, hellholz, PAL.orange, hellholz, hellholz], { seg: lod ? 8 : 18, bottom: true });
    if (!lod) for (let i = 0; i < 6; i++) F.torus(0, 0.05 + i * 0.02, 0, 0.05, 0.009, i % 2 ? PAL.orange : PAL.rust, { seg: 14, tube: 4 });
    F.rod([0.06, 0.015, 0.14], [0.08, 0.3, 0.0], 0.008, chrom, stab);
    rohr(F, [[0.05, 0.1, 0.0], [0.13, 0.16, 0.05], [0.12, 0.29, 0.03], [0.079, 0.285, 0.005]], 0.005, PAL.orange, 4);
  });
  return { w: 1.52, d: 1.08, h: 1.82, fleck: [1.3, 0.85] };
}

// Bad Salzschlirf. Eine Tür auf dem Platz, dahinter eine programmierte Welt. Drinnen winkt jemand aus Würfeln.
function weltentuer(b) {
  // der offene Flügel braucht vorn Platz
  b.xf([0.03, 0, -0.19], [0, 0, 0], 1, () => tuerbau(b));
  return { w: 1.54, d: 1.1, h: 1.8, fleck: [1.35, 0.95] };
}
function tuerbau(b) {
  const { F, L, lod } = b;
  // Schwelle
  F.rbox(0, 0, -0.04, 1.36, 0.06, 0.6, 0.02, PAL.stone);
  F.rbox(0.1, 0.05, 0.02, 1.02, 0.05, 0.4, 0.02, PAL.concrete);
  // Rahmen, leicht schief
  const [x0, x1, h] = [-0.34, 0.54, 1.66];
  for (const x of [x0, x1]) F.rbox(x, 0.1, 0, 0.1, h - 0.1, 0.16, 0.02, weiss);
  F.rbox((x0 + x1) / 2, h - 0.04, 0, x1 - x0 + 0.16, 0.12, 0.18, 0.02, weiss);
  F.rbox((x0 + x1) / 2, h + 0.07, 0, x1 - x0 + 0.24, 0.05, 0.22, 0.02, PAL.concrete);
  // dahinter: Himmel der anderen Welt, Rasterboden im Fluchtpunkt
  const [l, r, z] = [x0 + 0.05, x1 - 0.05, -0.05];
  const horizont = 0.62;
  L.box((l + r) / 2, 0.1, z - 0.02, r - l, h - 0.14, 0.02, PAL.marine, { flat: true });
  L.box((l + r) / 2, horizont, z, r - l, 0.24, 0.006, PAL.trauben, { flat: true });
  L.box((l + r) / 2, horizont + 0.0, z + 0.002, r - l, 0.09, 0.006, PAL.roeschen[1], { flat: true });
  const m = (l + r) / 2;
  const linie = LEUCHTGRUEN;
  for (let i = 0; i < (lod ? 3 : 6); i++) {
    const t = ((i + 1) / (lod ? 3 : 6)) ** 1.7;
    L.box(m, horizont - t * (horizont - 0.12) - 0.006, z + 0.004, r - l, 0.011, 0.006, linie, { flat: true });
  }
  for (let i = -3; i <= 3; i++) {
    if (lod && i % 2) continue;
    // Strahlen vom Fluchtpunkt bis an den Rahmen
    const ziel = Math.max(l + 0.01, Math.min(r - 0.01, m + i * 0.24));
    const y = Math.abs(i * 0.24) < 0.001 ? 0.11 : Math.max(0.11, horizont - (horizont - 0.11) * Math.min(1, (r - 0.01 - m) / Math.abs(i * 0.24)));
    L.rod([m + i * 0.03, horizont, z + 0.006], [ziel, y, z + 0.006], 0.006, linie, { seg: 4, caps: true, flat: true });
  }
  // Sonne aus Würfeln
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4 && !(lod && (i + j) % 2)) L.box(m + 0.2 + i * 0.056, 1.24 + j * 0.056, z + 0.008, lod ? 0.075 : 0.052, lod ? 0.075 : 0.052, 0.014, j < 0 ? PAL.orange : PAL.signYellow, { flat: true });
  // die rote Brücke
  const br = (t) => [l + 0.03 + t * (r - l - 0.06), 0.5 + 0.17 * Math.sin(t * Math.PI), z + 0.035];
  for (let i = 0; i < (lod ? 4 : 9); i++) {
    const n = lod ? 4 : 9;
    const [p, q] = [br(i / n), br((i + 1) / n)];
    for (const d of [0, 0.12]) L.rod([p[0], p[1] + d, p[2]], [q[0], q[1] + d, q[2]], d ? 0.013 : 0.022, rot, { seg: 5, caps: true, flat: true, k: 0.9 });
    L.rod([q[0], q[1], q[2]], [q[0], q[1] + 0.12, q[2]], 0.009, rot, { seg: 4, caps: true, flat: true, k: 0.9 });
  }
  // schwebende Würfel in der Tür
  if (!lod) for (const [x, y, k, c, w] of [[-0.12, 1.4, 0.09, PAL.water, 0.5], [0.06, 1.12, 0.06, PAL.roeschen[1], 0.9], [-0.18, 1.0, 0.05, PAL.signYellow, 0.2], [0.4, 0.96, 0.05, PAL.water, 0.7]]) b.xf([x, y, z + 0.045], [0.5, w, 0.3], 1, () => L.box(0, -k / 2, 0, k, k, k, c, { flat: true }));
  // der Türflügel steht nach vorn offen
  b.xf([x0 + 0.05, 0.11, 0.08], [0, 0.95 + Math.PI, 0], 1, () => {
    const w = 0.78;
    F.rbox(w / 2, 0, 0, w, h - 0.17, 0.05, 0.015, PAL.door[0]);
    for (const y of [0.14, 0.8]) for (const s of [-1, 1]) F.rbox(w / 2, y, s * 0.024, 0.5, 0.52, 0.02, 0.02, PAL.petrol);
    for (const s of [-1, 1]) {
      F.rod([w - 0.09, 0.72, s * 0.02], [w - 0.09, 0.72, s * 0.075], 0.014, PAL.brass, stab);
      F.rod([w - 0.09, 0.72, s * 0.075], [w - 0.2, 0.72, s * 0.075], 0.016, PAL.brass, { seg: 7, caps: true });
    }
    for (const y of [0.2, 1.2]) F.rod([0, y, 0], [0, y + 0.1, 0], 0.024, chrom, { seg: 7, caps: true });
  });
  // aus der virtuellen Welt winkt eine Hand aus Würfeln heraus
  const k = 0.05;
  const arm = [[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 1, 3], [0, 2, 3], [0, 3, 3], ...[-2, -1, 0, 1, 2].flatMap((x) => [[x, 4, 3], [x, 5, 3]]), [3, 5, 3], [4, 6, 3], ...[-2, 0, 2].flatMap((x) => [[x, 6, 3], [x, 7, 3], ...(x ? [] : [[x, 8, 3]])])];
  b.xf([0.22, 0.74, z + 0.05], [0, 0, -0.12], 1, () => {
    for (const [x, y, d] of arm) F.box(x * k, y * k, d * k, k * 0.95, k * 0.95, k * 0.95, y < 3 ? rot : PAL.haze);
  });
  // davor auf der Platte: der echte Passant ist eine Taube
  b.organisch(() => b.xf([0.36, 0.1, 0.17], [0, 0.6, 0], 1, () => {
    F.ball(0, 0.1, 0, 0.078, PAL.granite, { ...stoff(lod, 13), sz: 1.5, sy: 0.95 });
    F.ball(0, 0.2, 0.08, 0.052, PAL.glassDark, stoff(lod, 12));
    F.ball(0, 0.15, 0.065, 0.054, PAL.patina, { ...rund, sy: 0.8 });
    F.bau.xf([0, 0.195, 0.125], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.014, 0], [0, 0.045]], tinte, { seg: 5 }));
    F.ball(0, 0.105, -0.13, 0.04, PAL.darkMetal, { ...rund, sy: 0.45, sz: 1.7 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.064, 0.11, -0.02, 0.05, chrom, { ...rund, sx: 0.4, sz: 1.6, sy: 0.8 });
      F.rod([s * 0.03, 0, 0.01], [s * 0.03, 0.05, 0.0], 0.008, PAL.red, stab);
      F.ball(s * 0.034, 0.215, 0.11, 0.01, PAL.orange, klein);
    }
  }), FIGUR);
}

// Cuxhaven. Nach Silvester räumt am Strand auch eine Krabbe auf, mit eigener Greifzange.
function muellkrabbe(b) {
  const { F, lod } = b;
  const sand = PAL.wall[0];
  b.organisch(() => {
    F.lathe(0, 0, 0, [[0.82, 0], [0.78, 0.035], [0.5, 0.075], [0.1, 0.09]], sand, { seg: lod ? 10 : 26, sz: 0.68 });
    F.ball(-0.45, 0.02, -0.22, 0.28, sand, { ...stoff(lod, 16), sy: 0.6, lat: [0, 1.571] });
  }, true);
  // die Krabbe
  const farbe = PAL.orange;
  b.organisch(() => b.xf([0.02, 0.06, -0.02], [0, 0.08, 0], 1, () => {
    F.ball(0, 0.3, 0, 0.33, farbe, { ...stoff(lod, 22), sx: 1.12, sy: 0.7, sz: 0.8 });
    F.ball(0, 0.25, 0.06, 0.29, PAL.wall[1], { ...stoff(lod, 16), sx: 1.08, sy: 0.62, sz: 0.76 });
    // Punkte auf dem Rücken
    if (!lod) for (const [x, y, z, r] of [[-0.18, 0.49, 0.05, 0.03], [0.05, 0.525, 0.03, 0.036], [0.22, 0.47, 0.02, 0.026], [-0.05, 0.51, -0.1, 0.028]]) F.ball(x, y, z, r, PAL.kuerbis[0], { ws: 7, hs: 3, fest: true, sy: 0.35 });
    // Beine, je drei
    for (const s of [-1, 1]) for (const k of [-1, 0, 1]) rohr(F, [[s * 0.28, 0.22, k * 0.12], [s * 0.44, 0.24, k * 0.17 + 0.02], [s * 0.5, 0.03, k * 0.2 + 0.03]], (t) => 0.042 - 0.018 * t, farbe, 5, 2);
    // Stielaugen
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.1, 0.48, 0.08], [s * 0.12, 0.62, 0.1], [s * 0.125, 0.68, 0.1]], 0.03, farbe, lod ? 5 : 8, 2);
      F.ball(s * 0.125, 0.72, 0.105, 0.075, weiss, stoff(lod, 14));
      F.ball(s * 0.118, 0.725, 0.165, 0.036, tinte, { ...rund, sz: 0.5 });
      if (!lod) F.ball(s * 0.118 - 0.012, 0.742, 0.183, 0.011, weiss, klein);
      F.ball(s * 0.19, 0.3, 0.25, 0.045, rosa, { ...rund, sz: 0.4 });
    }
    // zufriedener Mund
    rohr(F, [[-0.1, 0.33, 0.283], [-0.05, 0.29, 0.29], [0, 0.28, 0.292], [0.05, 0.29, 0.29], [0.1, 0.33, 0.283]], 0.013, tinte, 6);
    // Scherenarme
    const schere = (p, w, zu) => b.xf(p, [0, 0, w], 1, () => {
      F.ball(0, 0, 0, 0.1, farbe, { ...stoff(lod, 12), sy: 1.1, sz: 0.72 });
      for (const u of [-1, 1]) rohr(F, [[u * 0.05, 0.05, 0], [u * 0.1, 0.14, 0], [u * zu, 0.24, 0]], (t) => 0.05 - 0.032 * t, farbe, lod ? 5 : 7, 3);
    });
    rohr(F, [[-0.3, 0.34, 0.1], [-0.46, 0.4, 0.17], [-0.5, 0.54, 0.2]], 0.05, farbe, lod ? 5 : 8, 3);
    schere([-0.5, 0.62, 0.2], 0.16, 0.02);
    rohr(F, [[0.3, 0.34, 0.1], [0.46, 0.36, 0.2], [0.52, 0.48, 0.24]], 0.05, farbe, lod ? 5 : 8, 3);
    schere([0.52, 0.56, 0.24], -0.2, 0.03);
  }), FIGUR);
  // die Greifzange, oben klemmt der Rest einer Rakete
  const [gu, go] = [[-0.36, 0.42, 0.24], [-0.58, 1.18, 0.2]];
  F.rod(gu, go, 0.018, chrom, { seg: 7, caps: true });
  F.rbox(-0.355, 0.36, 0.24, 0.06, 0.12, 0.05, 0.02, tinte);
  for (const s of [-1, 1]) rohr(F, [go, [go[0] + s * 0.06 - 0.02, go[1] + 0.06, go[2]], [go[0] + s * 0.025 - 0.035, go[1] + 0.15, go[2]]], 0.014, rot, 6, 3);
  b.xf([go[0] - 0.035, go[1] + 0.13, go[2]], [0, 0, 0.9], 1, () => {
    F.rod([-0.17, 0, 0], [0.16, 0, 0], 0.009, hellholz, stab);
    F.rod([0.02, 0.028, 0], [0.18, 0.028, 0], 0.034, blau, { seg: lod ? 6 : 12, caps: true });
    F.rod([0.18, 0.028, 0], [0.25, 0.028, 0], 0.044, senf, { r1: 0.002, seg: lod ? 6 : 12, caps: true });
    F.rod([0.06, 0.028, 0], [0.085, 0.028, 0], 0.036, weiss, { seg: lod ? 6 : 12, caps: true });
  });
  // der Müllsack in der anderen Schere
  b.organisch(() => {
    F.ball(0.58, 0.27, 0.3, 0.19, PAL.marine, { ...stoff(lod, 14), sy: 1.05 });
    F.ball(0.62, 0.13, 0.3, 0.17, PAL.marine, { ...stoff(lod, 12), sy: 0.75 });
    F.lathe(0.57, 0.44, 0.29, [[0.1, 0], [0.04, 0.06], [0.035, 0.09], [0.085, 0.16], [0.074, 0.157], [0.02, 0.09]], PAL.marine, { seg: lod ? 6 : 12, top: false });
  }, FIGUR);
  F.torus(0.57, 0.515, 0.29, 0.042, 0.013, senf, { seg: lod ? 7 : 14, tube: 5 });
  // was noch herumliegt: Flasche im Sand, Dose, Raketenstab
  b.xf([-0.12, 0.12, 0.4], [0.2, 0.3, 1.2], 1, () => F.lathe(0, 0, 0, [[0.05, 0], [0.05, 0.13], [0.018, 0.19], [0.018, 0.25]], PAL.signGreen, { seg: lod ? 6 : 12, bottom: true }));
  b.xf([0.22, 0.1, 0.42], [1.3, 0, 0.5], 1, () => {
    F.lathe(0, 0, 0, [[0.038, 0], [0.046, 0.012], [0.046, 0.12], [0.038, 0.132]], rot, { seg: lod ? 6 : 12, bottom: true });
    F.lathe(0, 0.04, 0, [[0.0475, 0], [0.0475, 0.05]], weiss, { seg: lod ? 6 : 12, top: false });
  });
  F.rod([-0.66, 0.05, 0.12], [-0.5, 0.42, -0.1], 0.009, hellholz, stab);
  F.rod([-0.545, 0.36, -0.04], [-0.49, 0.48, -0.11], 0.03, PAL.roeschen[1], { seg: lod ? 6 : 10, caps: true });
  if (!lod) for (const [x, z, c] of [[-0.36, 0.36, weiss], [0.44, 0.02, rosa], [0.02, 0.36, weiss]]) F.ball(x, 0.095, z, 0.035, c, { ...rund, sy: 0.6, sz: 1.2 });
  return { w: 1.76, d: 1.16, h: 1.56, fleck: [1.4, 0.95] };
}

// Eisenach. Der Schatz der Wartburg: lauter Scheine aus dem Automaten, jeder null Euro wert.
function schein0(b, dicht) {
  // ein Geldschein, Mitte 0, liegt in der Ebene z: Rand, Burg, Null
  const { F, lod } = b;
  F.rbox(0, -0.15, 0, 0.6, 0.3, 0.012, 0.012, PAL.wall[4]);
  if (!dicht) return;
  F.box(0, -0.13, 0.004, 0.56, 0.26, 0.013, PAL.wall[3]);
  const z = 0.016;
  // Burg mit Bergfried
  F.extrude([[-0.24, -0.1], [0.02, -0.1], [0.02, -0.02], [-0.03, -0.02], [-0.03, 0.02], [-0.09, 0.02], [-0.09, 0.08], [-0.16, 0.08], [-0.16, -0.01], [-0.24, -0.01]], z - 0.006, z + 0.004, PAL.patina);
  if (!lod) {
    F.extrude([[-0.175, 0.08], [-0.075, 0.08], [-0.125, 0.125]], z - 0.005, z + 0.0065, PAL.rust);
    for (const x of [-0.2, -0.125, -0.05]) F.box(x, -0.075, z + 0.005, 0.022, 0.035, 0.008, PAL.haze);
  }
  pinselzahl(F, '0 €', 0.155, -0.055, z + 0.008, 0.12, 0.011, PAL.fir);
}
function nullschatz(b) {
  const { F, L, lod } = b;
  const eiche = PAL.trunk;
  // die Truhe
  b.xf([0.08, 0, -0.12], [0, -0.16, 0], 1, () => {
    const [w, d, h] = [1.06, 0.6, 0.46];
    for (const x of [-0.44, 0.44]) for (const z of [-0.22, 0.22]) F.rbox(x, 0, z, 0.12, 0.07, 0.12, 0.02, PAL.darkMetal);
    F.rbox(0, 0.05, 0, w, h - 0.05, d, 0.02, eiche);
    if (!lod) for (const y of [0.18, 0.31]) F.box(0, y, d / 2 + 0.001, w - 0.02, 0.012, 0.006, PAL.walnut);
    for (const x of [-0.4, 0, 0.4]) F.rbox(x, 0.045, 0, 0.09, h - 0.03, d + 0.03, 0.01, PAL.darkMetal);
    if (!lod) for (const x of [-0.4, 0.4]) for (const y of [0.1, 0.22, 0.34]) F.ball(x, y, d / 2 + 0.018, 0.016, chrom, klein);
    F.rbox(0, 0.2, d / 2 + 0.02, 0.16, 0.18, 0.03, 0.02, PAL.brass);
    F.rod([0, 0.3, d / 2 + 0.03], [0, 0.3, d / 2 + 0.04], 0.022, tinte, { seg: 9, caps: true });
    F.box(0, 0.24, d / 2 + 0.034, 0.018, 0.055, 0.006, tinte);
    // der Deckel steht offen
    b.xf([0, h, -d / 2 + 0.02], [-0.16, 0, 0], 1, () => {
      const bogen = lod ? 5 : 11;
      const p = (i) => {
        const v = (i / bogen) * Math.PI;
        return [0.29 - Math.cos(v) * 0.29, Math.sin(v) * 0.16];
      };
      for (let i = 0; i < bogen; i++) {
        const [[y0, z0], [y1, z1]] = [p(i), p(i + 1)];
        vier(F, [-w / 2, y0, -z0], [w / 2, y0, -z0], [w / 2, y1, -z1], [-w / 2, y1, -z1], i % 2 ? eiche : PAL.door[3]);
        for (const s of [-1, 1]) F.tri([(s * w) / 2, 0.29, 0], [(s * w) / 2, y0, -z0], [(s * w) / 2, y1, -z1], eiche, { beide: true });
        for (const x of [-0.4, 0, 0.4]) vier(F, [x - 0.045, y0, -z0 - 0.012], [x + 0.045, y0, -z0 - 0.012], [x + 0.045, y1, -z1 - 0.012], [x - 0.045, y1, -z1 - 0.012], PAL.darkMetal);
      }
      F.rbox(0, 0, 0.0, w, 0.58, 0.03, 0.01, eiche);
      F.rbox(0, 0.05, 0.016, w - 0.12, 0.48, 0.012, 0.01, PAL.rust);
      schlaufe(F, [[-w / 2 + 0.01, 0.01, 0.01], [w / 2 - 0.01, 0.01, 0.01], [w / 2 - 0.01, 0.57, 0.01], [-w / 2 + 0.01, 0.57, 0.01]], 0.016, PAL.brass, 5);
    });
    // Innen leuchtet es ein wenig, wie bei jedem Schatz
    L.box(0, h - 0.02, 0, w - 0.12, 0.03, d - 0.1, PAL.brass, { flat: true, k: 0.8 });
    // der Berg aus Scheinen
    const zahl = lod ? 9 : 22;
    for (let i = 0; i < zahl; i++) {
      const t = i / zahl;
      const v = i * 2.399;
      b.xf([Math.cos(v) * 0.27 * (1 - t * 0.6), h + 0.03 + t * 0.17, Math.sin(v) * 0.13 * (1 - t * 0.5)], [-Math.PI / 2 + 0.35 * Math.sin(i * 1.9), 0.3 * Math.sin(i * 1.3), i * 1.1], 0.62, () => {
        F.rbox(0, -0.15, 0, 0.6, 0.3, 0.016, 0.012, [PAL.wall[4], PAL.wall[3], PAL.wall[5]][i % 3], { bottom: true });
        if (!lod) F.ball(0, 0, 0.004, 0.09, PAL.patina, { ws: 8, hs: 2, fest: true, sz: 0.12 });
      });
    }
    // zwei stehen heraus
    for (const [x, dreh] of [[-0.27, 0.3], [0.26, -0.24]]) b.xf([x, h + 0.2, 0.06], [-0.16, 0, dreh], 0.72, () => schein0(b, !lod));
  });
  // der große Schein lehnt vorn an der Truhe
  b.xf([-0.36, 0.23, 0.36], [-0.28, 0.24, 0.05], 1.42, () => schein0(b, true));
  // Bündel mit Banderole
  b.xf([0.5, 0, 0.36], [0, -0.4, 0], 1, () => {
    for (let i = 0; i < 3; i++) F.rbox(0.01 * (i % 2), i * 0.055, 0, 0.32, 0.05, 0.17, 0.008, PAL.wall[i % 2 ? 3 : 4]);
    for (let i = 0; i < 3; i++) F.rbox(0.01 * (i % 2), i * 0.055 - 0.001 + 0.002, 0, 0.07, 0.05, 0.176, 0.006, senf);
  });
  // der Schlüssel zum Reichtum
  if (!lod) b.xf([0.16, 0.012, 0.44], [Math.PI / 2, 0, 0.5], 1, () => {
    ring(F, 0, 0, 0, 0.045, 0.012, PAL.brass, 8);
    F.rod([0.045, 0, 0], [0.2, 0, 0], 0.012, PAL.brass, { seg: 7, caps: true });
    for (const x of [0.15, 0.19]) F.rod([x, 0, 0], [x, 0.045, 0], 0.011, PAL.brass, stab);
  });
  return { w: 1.6, d: 1.4, h: 1.12, fleck: [1.45, 0.95] };
}

// Rastatt. Das Handy schleppt sich mit seinem letzten Prozent dahin, der Ersatzakku rennt.
function einprozent(b) {
  const { F, L, lod } = b;
  // das müde Handy, auf einen Stock gestützt
  b.organisch(() => b.xf([-0.24, 0, -0.06], [0, 0.18, 0], 1, () => {
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.15, 0.34, 0], [s * 0.18, 0.18, 0.04], [s * 0.16, 0.06, 0.02]], 0.04, tinte, lod ? 5 : 9, 3);
      F.ball(s * 0.165, 0.045, 0.06, 0.075, blau, { ...stoff(lod, 13), sy: 0.6, sz: 1.35 });
    }
    b.xf([0, 0.3, 0], [0.1, 0, 0.09], 1, () => {
      F.rbox(0, 0, 0, 0.62, 1.12, 0.12, 0.09, tinte);
      F.rbox(0, 0.045, 0.054, 0.54, 1.03, 0.02, 0.07, PAL.petrol);
      F.rbox(0, 1.0, 0.066, 0.17, 0.035, 0.012, 0.015, tinte);
      // Akkuanzeige: ein roter Rest
      const y = 0.68;
      for (const [p, q] of [[[-0.17, y, 0.072], [0.15, y, 0.072]], [[0.15, y, 0.072], [0.15, y + 0.18, 0.072]], [[0.15, y + 0.18, 0.072], [-0.17, y + 0.18, 0.072]], [[-0.17, y + 0.18, 0.072], [-0.17, y, 0.072]]]) L.rod(p, q, 0.011, weiss, { seg: 6, caps: true, flat: true });
      L.rbox(0.175, y + 0.055, 0.066, 0.03, 0.07, 0.012, 0.006, weiss, { flat: true });
      L.rbox(-0.136, y + 0.028, 0.068, 0.03, 0.124, 0.01, 0.006, rot, { flat: true });
      pinselzahl(L, '1 %', -0.0, y + 0.03, 0.076, 0.12, 0.011, weiss);
      // Gesicht: halb geschlossene Lider
      for (const s of [-1, 1]) {
        F.ball(s * 0.11, 0.46, 0.066, 0.062, weiss, { ...stoff(lod, 14), sz: 0.35 });
        F.ball(s * 0.105, 0.44, 0.084, 0.03, tinte, { ...rund, sz: 0.4 });
        F.ball(s * 0.11, 0.464, 0.0665, 0.067, PAL.patina, { ...stoff(lod, 14), sz: 0.4, lat: [0.05, 1.571] });
        F.ball(s * 0.19, 0.35, 0.068, 0.036, PAL.roeschen[0], { ...klein, sz: 0.25 });
      }
      rohr(F, [[-0.07, 0.3, 0.076], [-0.025, 0.325, 0.078], [0.03, 0.318, 0.078], [0.075, 0.29, 0.076]], 0.012, weiss, 6, 3);
      // Schweißtropfen
      F.ball(0.24, 0.6, 0.075, 0.032, PAL.water, { ...rund, sy: 1.3, sz: 0.7 });
      if (!lod) F.lathe(0.24, 0.622, 0.075, [[0.023, 0], [0, 0.055]], PAL.water, { seg: 8 });
      // Arme: einer auf dem Stock, einer hängt
      rohr(F, [[-0.3, 0.52, 0], [-0.42, 0.42, 0.06], [-0.39, 0.33, 0.16]], 0.032, tinte, lod ? 5 : 8);
      F.ball(-0.385, 0.325, 0.17, 0.052, weiss, rund);
      rohr(F, [[0.3, 0.5, 0], [0.38, 0.34, 0.03], [0.36, 0.18, 0.06]], 0.032, tinte, lod ? 5 : 8);
      F.ball(0.36, 0.155, 0.065, 0.05, weiss, rund);
    });
  }), FIGUR);
  // der Stock
  rohr(F, [[-0.645, 0.018, 0.2], [-0.645, 0.4, 0.19], [-0.645, 0.62, 0.185], [-0.61, 0.67, 0.18], [-0.56, 0.64, 0.178]], 0.018, hellholz, 7, 3);
  // der Ersatzakku kommt gerannt
  b.organisch(() => b.xf([0.52, 0.0, 0.2], [0, -0.5, 0], 1, () => {
    b.xf([0, 0.17, 0], [0, 0, 0.2], 1, () => {
      F.rbox(0, 0, 0, 0.28, 0.36, 0.17, 0.05, gruen);
      F.rbox(0, 0.29, 0, 0.29, 0.075, 0.18, 0.05, PAL.fir);
      for (const s of [-1, 1]) F.rbox(s * 0.07, 0.35, 0, 0.055, 0.045, 0.06, 0.01, PAL.brass);
      L.extrude([[0.03, 0.18], [-0.042, 0.095], [-0.008, 0.095], [-0.026, 0.022], [0.046, 0.115], [0.012, 0.115]].reverse(), 0.084, 0.094, PAL.signYellow, { flat: true });
      for (const s of [-1, 1]) {
        F.ball(s * 0.062, 0.23, 0.088, 0.036, weiss, { ...rund, sz: 0.4 });
        F.ball(s * 0.055 - 0.004, 0.232, 0.101, 0.019, tinte, { ...klein, sz: 0.4 });
      }
      rohr(F, [[-0.14, 0.2, 0], [-0.23, 0.25, 0.03], [-0.25, 0.34, 0.03]], 0.02, tinte, 6);
      rohr(F, [[0.14, 0.2, 0], [0.23, 0.15, -0.03], [0.25, 0.07, 0.0]], 0.02, tinte, 6);
      F.ball(-0.252, 0.35, 0.03, 0.032, weiss, klein);
      F.ball(0.252, 0.06, 0.0, 0.032, weiss, klein);
    });
    rohr(F, [[-0.07, 0.19, 0.02], [-0.17, 0.13, 0.04], [-0.17, 0.035, 0.05]], 0.026, tinte, 7);
    F.ball(-0.19, 0.036, 0.05, 0.05, rot, { ...rund, sy: 0.65, sx: 1.4 });
    rohr(F, [[0.05, 0.19, -0.02], [0.13, 0.11, -0.04], [0.25, 0.14, -0.05]], 0.026, tinte, 7);
    F.ball(0.27, 0.15, -0.05, 0.048, rot, { ...rund, sx: 0.65, sy: 1.35 });
  }), FIGUR);
  // Staubwölkchen
  if (!lod) b.organisch(() => { for (const [x, z, r] of [[0.76, 0.42, 0.055], [0.83, 0.34, 0.04], [0.7, 0.48, 0.035]]) F.ball(x, r * 0.645, z, r, PAL.chalk, { ...stoff(0, 9), lat: [-0.7, 1.571] }); }, FIGUR);
  return { w: 1.74, d: 1.1, h: 1.5, fleck: [1.35, 0.85] };
}

// Schweinfurt. „20 CM“ stand groß am Laden. Wer nachmisst, landet beim Strohhalm.
function bubbletea(b) {
  const { F, lod } = b;
  // Untersetzer
  F.lathe(-0.12, 0, 0, [[0.52, 0], [0.52, 0.03], [0.46, 0.045]], PAL.wood, { seg: lod ? 10 : 26 });
  b.organisch(() => b.xf([-0.12, 0.04, 0], [0, 0.12, 0], 1, () => {
    const tee = PAL.roeschen[1];
    // der Becher: unten Perlen, darüber Tee
    F.lathe(0, 0, 0, [[0.28, 0], [0.3, 0.03], [0.325, 0.3]], PAL.kolben, { seg: lod ? 10 : 26 });
    F.lathe(0, 0.3, 0, [[0.325, 0], [0.365, 0.38]], PAL.wall[5], { seg: lod ? 10 : 26 });
    F.lathe(0, 0.68, 0, [[0.365, 0], [0.375, 0.09]], tee, { seg: lod ? 10 : 26 });
    F.torus(0, 0.785, 0, 0.385, 0.024, weiss, { seg: lod ? 10 : 28, tube: lod ? 4 : 7 });
    // Deckel als flache Kuppel
    F.lathe(0, 0.78, 0, [[0.375, 0], [0.33, 0.08], [0.22, 0.14], [0.1, 0.165]], PAL.skyHorizon, { seg: lod ? 10 : 26 });
    // Tapiokaperlen, sie drücken sich an die Wand
    const n = lod ? 9 : 34;
    for (let i = 0; i < n; i++) {
      const w = -1.6 + (i / (n - 1)) * 3.2;
      const y = 0.06 + (i % 3) * 0.085 + 0.012 * Math.sin(i * 3.1);
      const r = 0.302 + y * 0.075;
      F.ball(Math.sin(w) * r, y, Math.cos(w) * r, lod ? 0.055 : 0.044, tinte, { ws: lod ? 5 : 8, hs: lod ? 3 : 5, fest: true });
    }
    // Gesicht im Tee
    const auf = (x, y, d) => [x, y, Math.sqrt(Math.max(0.01, (0.325 + (y - 0.3) * 0.105) ** 2 - x * x)) + d];
    for (const s of [-1, 1]) {
      F.ball(...auf(s * 0.1, 0.55, 0.0), 0.036, tinte, { ...rund, sy: 1.25, sz: 0.5 });
      if (!lod) F.ball(...auf(s * 0.1 - 0.01, 0.57, 0.018), 0.011, weiss, klein);
      F.ball(...auf(s * 0.18, 0.47, -0.004), 0.036, PAL.roeschen[1], { ...rund, sy: 0.7, sz: 0.4 });
    }
    rohr(F, [auf(-0.05, 0.49, 0.008), auf(-0.02, 0.465, 0.009), auf(0.02, 0.465, 0.009), auf(0.05, 0.49, 0.008)], 0.01, tinte, 5);
  }), FIGUR);
  // der dicke Strohhalm: 20 Zentimeter, schräg abgeschnitten, mit Streifen
  const [p, q] = [[-0.12, 0.93, 0], [0.02, 1.62, 0.02]];
  const an = (t) => p.map((v, k) => v + (q[k] - v) * t);
  const n = lod ? 5 : 10;
  for (let i = 0; i < n; i++) F.rod(an(i / n), an((i + 1) / n), 0.055, i % 2 ? weiss : gruen, { seg: lod ? 7 : 16, caps: i === n - 1 });
  F.rod(an(0.985), an(1.004), 0.036, tinte, { seg: lod ? 6 : 12, caps: true });
  // das Maßband misst nach: ein großer Zollstock steht daneben
  b.xf([0.46, 0, 0.1], [0, -0.2, 0.0], 1, () => {
    F.rbox(0, 0, -0.03, 0.34, 0.05, 0.3, 0.02, hellholz);
    F.rbox(0, 0.04, 0, 0.2, 1.62, 0.03, 0.012, PAL.signYellow);
    for (let i = 0; i <= (lod ? 8 : 20); i++) {
      const y = 0.1 + (i / (lod ? 8 : 20)) * 1.4;
      const lang = i % 5 ? 0.05 : 0.09;
      F.box(-0.09 + lang / 2, y, 0.016, lang, 0.012, 0.004, tinte);
    }
    b.xf([0.0, 1.28, 0.03], [0, 0, 0.0], 1, () => {
      F.rbox(0.03, -0.02, 0, 0.52, 0.26, 0.03, 0.05, rot);
      F.rbox(0.03, 0.0, 0.012, 0.48, 0.22, 0.014, 0.04, weiss);
      pinselzahl(F, '20 cm', 0.03, 0.045, 0.028, 0.13, 0.011, rot);
    });
  });
  // eine Handvoll Perlen ist heruntergefallen
  for (const [x, z] of [[0.16, 0.4], [0.24, 0.34], [-0.62, 0.3], [0.62, 0.36]]) F.ball(x, 0.044, z, 0.044, tinte, { ws: lod ? 5 : 10, hs: lod ? 3 : 7, fest: true });
  return { w: 1.52, d: 1.08, h: 1.7, fleck: [1.2, 0.95] };
}

// Solingen. „Zugstream mit Maske für 3 Kekse“: drei Kekse fahren mit und teilen sich eine Maske.
function kekszug(b) {
  const { F, lod } = b;
  // ein Stück Gleis
  for (let i = 0; i < 6; i++) F.rbox(-0.65 + i * 0.26, 0, 0, 0.11, 0.05, 0.86, 0.01, PAL.earth);
  for (const z of [-0.29, 0.29]) {
    F.rbox(0, 0.045, z, 1.56, 0.02, 0.08, 0.005, PAL.rust);
    F.rbox(0, 0.06, z, 1.56, 0.045, 0.04, 0.008, chrom);
  }
  // der offene Wagen
  for (const x of [-0.42, 0.42]) {
    F.rod([x, 0.21, -0.34], [x, 0.21, 0.34], 0.024, PAL.darkMetal, { seg: 7, caps: true });
    for (const s of [-1, 1]) {
      F.rod([x, 0.21, s * 0.29], [x, 0.21, s * 0.34], 0.108, PAL.darkMetal, { seg: lod ? 9 : 22, caps: true });
      F.rod([x, 0.21, s * 0.335], [x, 0.21, s * 0.35], 0.066, senf, { seg: lod ? 8 : 16, caps: true });
    }
  }
  F.rbox(0, 0.29, 0, 1.42, 0.05, 0.56, 0.02, PAL.darkMetal);
  F.rbox(0, 0.33, 0, 1.4, 0.2, 0.54, 0.03, rot);
  F.rbox(0, 0.5, 0, 1.46, 0.045, 0.6, 0.02, senf);
  if (!lod) for (let i = 0; i < 6; i++) F.box(-0.58 + i * 0.232, 0.35, 0.272, 0.016, 0.14, 0.006, PAL.rust);
  for (const s of [-1, 1]) {
    F.rod([s * 0.7, 0.33, 0], [s * 0.77, 0.33, 0], 0.03, chrom, { seg: 8, caps: true });
    F.rod([s * 0.77, 0.33, 0], [s * 0.785, 0.33, 0], 0.062, PAL.darkMetal, { seg: lod ? 8 : 14, caps: true });
  }
  // drei Kekse, dicht an dicht
  const teig = PAL.field[1];
  const kante = PAL.roof[2];
  const [ky, kz] = [0.86, 0.06];
  b.organisch(() => {
    for (const [i, x] of [-0.445, 0, 0.445].entries()) b.xf([x, i === 1 ? ky + 0.02 : ky, i === 1 ? kz + 0.0 : kz], [-0.08, 0, [0.08, 0, -0.08][i]], 1, () => {
      const r = i === 1 ? 0.3 : 0.27;
      F.ball(0, 0, -0.012, r, kante, { ws: lod ? 9 : 22, hs: lod ? 5 : 7, fest: true, sz: 0.26 });
      F.ball(0, 0, 0.012, r * 0.955, teig, { ws: lod ? 9 : 24, hs: lod ? 5 : 9, fest: true, sz: 0.25 });
      // Schokostücke oben und am Rand
      for (const [u, v, k] of [[-0.12, 0.2, 0.038], [0.04, 0.235, 0.032], [0.16, 0.15, 0.036], [-0.21, 0.08, 0.03], [0.22, 0.02, 0.028], [-0.02, 0.15, 0.026]]) F.ball(u * (r / 0.3), v * (r / 0.3), 0.075 - Math.hypot(u, v) * 0.12, k, PAL.walnut, { ws: lod ? 5 : 7, hs: lod ? 2 : 3, fest: true, sz: 0.6 });
      augen(b, 0.085, 0.055, 0.082, 0.032);
    });
  }, FIGUR);
  // die eine Maske für alle: ein langes Tuch über drei Mündern, mit Falten
  const stoffbahn = (t, y) => {
    const x = -0.68 + t * 1.36;
    const wellen = 0.028 * Math.cos((t - 0.5) * 6 * Math.PI);
    return [x, y, kz + 0.1 + wellen * 0.6 - 0.09 * Math.abs(2 * t - 1) ** 6];
  };
  const n = lod ? 9 : 24;
  const [y0, y1] = [0.665, 0.85];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, (i + 1) / n];
    const ende = (t) => 0.035 * Math.abs(2 * t - 1) ** 5;
    const zeile = lod ? [0, 1] : [0, 0.25, 0.32, 0.6, 0.67, 1];
    for (let k = 0; k < zeile.length - 1; k++) {
      const h = (u, t) => y0 + ende(t) + (y1 - y0 - 2 * ende(t)) * u;
      const vor = (p, u) => [p[0], p[1], p[2] + 0.022 * Math.sin(u * Math.PI)];
      vier(F, vor(stoffbahn(t0, h(zeile[k], t0)), zeile[k]), vor(stoffbahn(t1, h(zeile[k], t1)), zeile[k]), vor(stoffbahn(t1, h(zeile[k + 1], t1)), zeile[k + 1]), vor(stoffbahn(t0, h(zeile[k + 1], t0)), zeile[k + 1]), k % 2 ? PAL.glass : PAL.wall[3]);
    }
  }
  for (const y of [y0 + 0.004, y1 - 0.004]) rohr(F, Array.from({ length: lod ? 5 : 13 }, (_, i) => {
    const t = i / (lod ? 4 : 12);
    const p = stoffbahn(t, y + (y < 0.75 ? 1 : -1) * 0.035 * Math.abs(2 * t - 1) ** 5);
    return [p[0], p[1], p[2] + 0.004];
  }), 0.01, weiss, 5, 2);
  // Gummibänder hinter die äußeren Kekse
  for (const s of [-1, 1]) rohr(F, [[s * 0.675, 0.8, kz + 0.02], [s * 0.735, 0.87, kz - 0.03], [s * 0.7, 0.93, kz - 0.06], [s * 0.6, 0.95, kz - 0.05]], 0.009, weiss, 5, 3);
  // Krümel und eine Milchflasche als Fahrgast nebenan
  for (const [x, z] of [[-0.3, 0.5], [-0.16, 0.56], [0.24, 0.5], [0.42, 0.55], [0.06, 0.52]]) korn(F, x, 0.024, z, 0.024, kante, { sx: 1.3 });
  return { w: 1.66, d: 1.22, h: 1.24, fleck: [1.55, 0.95] };
}

// Turin. Das Handy steckte in einer Hose ohne Taschen. Es lag die ganze Zeit in der Nähe und kicherte.
function hosenhandy(b) {
  const { F, L, lod } = b;
  // Kleiderständer
  F.lathe(-0.2, 0, -0.16, [[0.3, 0], [0.3, 0.03], [0.05, 0.07]], PAL.darkMetal, { seg: lod ? 9 : 22 });
  F.rod([-0.2, 0.05, -0.16], [-0.2, 1.66, -0.16], 0.024, chrom, { seg: lod ? 6 : 12, caps: true });
  // der Bügel mit zwei Klammern
  rohr(F, [[-0.2, 1.62, -0.16], [-0.2, 1.7, -0.13], [-0.2, 1.68, -0.06], [-0.2, 1.6, -0.04], [-0.2, 1.52, -0.04]], 0.013, chrom, 6);
  F.rod([-0.52, 1.5, -0.04], [0.12, 1.5, -0.04], 0.02, hellholz, { seg: lod ? 6 : 10, caps: true });
  // die Hose: kurze Sommerhose, weit, mit Bund
  const stoffarbe = PAL.wall[3];
  b.organisch(() => {
    F.lathe(-0.2, 1.3, -0.04, [[0.3, 0], [0.285, 0.1], [0.27, 0.16], [0.275, 0.2]], stoffarbe, { seg: lod ? 9 : 22, sz: 0.5, top: true });
    F.lathe(-0.2, 1.42, -0.04, [[0.277, 0], [0.284, 0.02], [0.284, 0.07], [0.277, 0.09]], blau, { seg: lod ? 9 : 22, sz: 0.52 });
    F.ball(-0.2, 1.25, -0.04, 0.3, stoffarbe, { ...stoff(lod, 20), sy: 0.55, sz: 0.52 });
    for (const s of [-1, 1]) {
      rohr(F, [[-0.2 + s * 0.13, 1.26, -0.04], [-0.2 + s * 0.17, 1.0, -0.03], [-0.2 + s * 0.188, 0.9, -0.023]], (t) => 0.15 + 0.022 * t, stoffarbe, lod ? 7 : 15, 3);
      F.lathe(-0.2 + s * 0.2, 0.7, -0.02, [[0.186, 0], [0.192, 0.015], [0.192, 0.07], [0.186, 0.08], [0.184, 0.08], [0.172, 0.26]], [blau, blau, blau, stoffarbe, stoffarbe], { seg: lod ? 8 : 18, top: false });
      F.lathe(-0.2 + s * 0.2, 0.71, -0.02, [[0.178, 0], [0.165, 0.02]], PAL.marine, { seg: lod ? 8 : 16, bottom: true });
    }
  }, FIGUR);
  // Knopf, Naht und die Stellen, an denen Taschen sein müssten: nur gestrichelt
  F.rod([-0.2, 1.465, 0.1], [-0.2, 1.465, 0.112], 0.022, PAL.brass, { seg: 9, caps: true });
  rohr(F, [[-0.2, 1.42, 0.112], [-0.2, 1.3, 0.122], [-0.2, 1.18, 0.115]], 0.006, PAL.marine, 4);
  for (const s of [-1, 1]) {
    const p = (t) => [-0.2 + s * (0.08 + 0.14 * Math.sin(t * 1.5)), 1.38 - 0.17 * t, 0.115 + 0.012 * Math.sin(t * 3) - 0.045 * t * t];
    for (let i = 0; i < (lod ? 2 : 5); i++) F.rod(p(i / 5), p(i / 5 + 0.11), 0.009, weiss, stab);
  }
  // ein Fragezeichen am Schild
  b.xf([0.13, 1.18, 0.12], [0, -0.1, -0.14], 1, () => {
    F.rod([-0.05, 0.27, -0.02], [-0.04, 0.17, 0], 0.005, tinte, { seg: 3, caps: true });
    F.rbox(0, -0.05, 0, 0.18, 0.24, 0.016, 0.03, PAL.haze);
    pinselzahl(F, '?', 0, -0.01, 0.016, 0.15, 0.013, rot);
  });
  // das Handy: sitzt am Boden, klingelt und hält sich den Mund zu
  b.organisch(() => b.xf([0.42, 0, 0.2], [0, -0.34, 0], 1, () => {
    b.xf([0, 0.055, 0], [-0.14, 0, -0.08], 1, () => {
      F.rbox(0, 0, 0, 0.32, 0.56, 0.075, 0.05, tinte);
      L.rbox(0, 0.03, 0.033, 0.27, 0.5, 0.012, 0.04, PAL.water, { flat: true, k: 0.9 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.062, 0.36, 0.05, 0.032, tinte, { ...rund, sy: 1.2, sz: 0.4 });
        if (!lod) F.ball(s * 0.062 - 0.01, 0.376, 0.062, 0.01, weiss, klein);
        F.ball(s * 0.1, 0.285, 0.047, 0.026, rosa, { ...klein, sz: 0.3 });
      }
      rohr(F, [[-0.16, 0.26, 0], [-0.24, 0.2, 0.08], [-0.12, 0.23, 0.11], [-0.03, 0.26, 0.085]], 0.02, tinte, 6);
      F.ball(-0.015, 0.265, 0.08, 0.04, weiss, rund);
      rohr(F, [[0.16, 0.28, 0], [0.25, 0.22, 0.03], [0.24, 0.12, 0.08]], 0.02, tinte, 6);
      F.ball(0.24, 0.105, 0.085, 0.036, weiss, rund);
      // Hörer leuchtet grün
      L.rod([0, 0.13, 0.044], [0, 0.13, 0.052], 0.045, gruen, { seg: lod ? 8 : 16, caps: true, flat: true });
    });
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.08, 0.08, 0.02], [s * 0.1, 0.07, 0.13], [s * 0.1, 0.05, 0.21]], 0.024, tinte, 6);
      F.ball(s * 0.1, 0.06, 0.24, 0.045, rot, { ...rund, sy: 1.25, sz: 0.75 });
    }
  }), FIGUR);
  // Klingelwellen an Drähten
  for (const s of [-1, 1]) for (const k of lod ? [0] : [0, 1]) rohr(F, [-0.6, 0, 0.6].map((w) => [0.46 + s * (0.17 + 0.09 * k + Math.cos(w) * 0.05), 0.6 + 0.04 * k + Math.sin(w) * (0.07 + 0.03 * k) + 0.02, 0.17 - s * 0.05]), 0.009, senf, 5, lod ? 1 : 3);
  for (const s of [-1, 1]) F.rod([0.46 + s * 0.1, 0.56, 0.17 - s * 0.04], [0.46 + s * 0.32, 0.655, 0.17 - s * 0.05], 0.004, chrom, { seg: 3, caps: true });
  // Lupe: Die Zuschauer suchen mit
  b.xf([-0.56, 0.0, 0.32], [-0.3, 0.3, 0.0], 1, () => {
    ring(F, 0, 0.4, 0, 0.14, 0.022, tinte, 9);
    F.rod([0, 0.4, -0.004], [0, 0.4, 0.004], 0.13, PAL.skyHorizon, { seg: lod ? 9 : 22, caps: true });
    F.rod([0, 0.27, 0], [0, 0.02, 0], 0.024, rot, { seg: lod ? 6 : 10, caps: true });
    F.rod([-0.05, 0.44, 0.007], [-0.015, 0.475, 0.007], 0.008, weiss, stab);
  });
  F.rod([-0.55, 0.26, 0.23], [-0.44, 0.012, 0.02], 0.01, chrom, stab);
  return { w: 1.62, d: 1.06, h: 1.75, fleck: [1.3, 0.9] };
}

// Wüstenrot. Viel zu viele Trinkbeutel. Oben auf dem Berg steckt eine Fahne.
function trinkbeutel(b, farbe, halm) {
  const { F, lod } = b;
  // Fuß bei 0, Schauseite +z: unten bauchig, oben flach zugeschweißt
  if (lod) F.frust(0, 0, 0, 0.2, 0.1, 0.2, 0.02, 0.27, farbe);
  else {
    F.ball(0, 0.105, 0, 0.1, chrom, { ws: 8, hs: 4, fest: true, sy: 1.05, sz: 0.52 });
    F.box(0, 0.006, 0, 0.196, 0.27, 0.02, chrom);
    F.ball(0, 0.115, 0.014, 0.084, farbe, { ws: 8, hs: 3, fest: true, sy: 1.02, sz: 0.52 });
    F.box(0, 0.238, 0.007, 0.17, 0.026, 0.01, farbe);
  }
  if (halm) {
    F.rod([0.04, 0.2, 0.02], [0.075, 0.33, 0.035], 0.009, PAL.signYellow, stab);
    if (!lod) F.rod([0.075, 0.33, 0.035], [0.12, 0.35, 0.05], 0.009, PAL.signYellow, stab);
  }
}
function trinkberg(b) {
  const { F, lod } = b;
  const sorten = [PAL.orange, rot, senf, PAL.roeschen[0], gruen];
  // der Einkaufswagen von der Seite
  const draht = chrom;
  const [l, r, v, h] = [-0.52, 0.42, 0.24, -0.24];
  const ecken = (y, k, dx = 0) => [[l * k + dx, y, v * k], [r * k + dx, y, v * k], [r * k + dx, y, h * k], [l * k + dx, y, h * k]];
  b.xf([0, 0, -0.06], [0, 0.12, 0], 1, () => {
    const [u, o] = [ecken(0.4, 0.84), ecken(0.78, 1)];
    for (const e of [u, o]) for (let i = 0; i < 4; i++) F.rod(e[i], e[(i + 1) % 4], 0.015, draht, stab);
    const n = lod ? 3 : 9;
    for (let s = 0; s < 4; s++) for (let i = 0; i < (s % 2 ? Math.ceil(n / 2) : n); i++) {
      const t = i / (s % 2 ? Math.ceil(n / 2) : n);
      const p = (e) => e[s].map((q, k) => q + (e[(s + 1) % 4][k] - q) * t);
      F.rod(p(u), p(o), 0.0075, draht, { seg: 3, caps: false });
    }
    for (const y of lod ? [] : [0.53, 0.66]) {
      const e = ecken(y, 0.84 + (y - 0.4) * 0.42);
      for (const s of [0, 2]) F.rod(e[s], e[(s + 1) % 4], 0.006, draht, { seg: 3 });
    }
    F.rbox(0, 0.385, 0, 0.78, 0.02, 0.4, 0.01, PAL.granite);
    // Fahrgestell, Griff, Rollen
    for (const s of [-1, 1]) {
      rohr(F, [[l + 0.06, 0.13, s * 0.21], [l + 0.03, 0.4, s * 0.22], [l - 0.06, 0.86, s * 0.23], [l - 0.13, 0.92, s * 0.23]], 0.018, draht, 6, 3);
      F.rod([l + 0.06, 0.142, s * 0.21], [r - 0.08, 0.142, s * 0.18], 0.016, draht, stab);
      F.rod([r - 0.08, 0.13, s * 0.18], [r - 0.12, 0.39, s * 0.18], 0.014, draht, stab);
      for (const x of [l + 0.08, r - 0.09]) {
        F.rod([x, 0.055, s * 0.2 - 0.018], [x, 0.055, s * 0.2 + 0.018], 0.055, tinte, { seg: lod ? 7 : 16, caps: true });
        F.rod([x, 0.05, s * 0.2], [x, 0.14, s * 0.2], 0.016, chrom, stab);
      }
    }
    F.rod([l - 0.13, 0.92, -0.25], [l - 0.13, 0.92, 0.25], 0.026, rot, { seg: lod ? 6 : 12, caps: true });
    // der Berg
    const lagen = lod
      ? [[-0.36, 0.62, 0.12, 0.2], [-0.12, 0.6, 0.18, -0.2], [0.14, 0.62, 0.18, 0.1], [0.34, 0.6, 0.08, -0.3], [-0.22, 0.78, 0.1, 0.2], [0.02, 0.8, 0.12, -0.2], [0.22, 0.77, 0.08, 0.3], [-0.08, 0.96, 0.04, 0.1], [0.12, 0.94, 0.02, -0.2]]
      : [[-0.4, 0.58, 0.14, 0.3], [-0.24, 0.6, 0.19, -0.2], [-0.06, 0.58, 0.2, 0.14], [0.12, 0.6, 0.2, -0.24], [0.28, 0.58, 0.18, 0.2], [-0.36, 0.7, 0.02, 0.5], [0.36, 0.68, 0.02, -0.5],
        [-0.28, 0.77, 0.12, 0.24], [-0.1, 0.79, 0.15, -0.3], [0.07, 0.77, 0.16, 0.2], [0.24, 0.78, 0.11, -0.2], [-0.18, 0.78, -0.06, 0.4], [0.16, 0.78, -0.06, -0.4], [-0.15, 0.95, 0.07, 0.3], [0.02, 0.97, 0.09, -0.16], [0.17, 0.94, 0.05, -0.4], [-0.03, 1.1, 0.02, 0.1]];
    lagen.forEach(([x, y, z, w], i) => b.xf([x, y, z], [-0.2, w * 0.6, w], 1, () => trinkbeutel(b, sorten[i % 5], i % 3 === 1)));
    F.ball(0, 0.72, 0, 0.33, chrom, { ws: lod ? 7 : 12, hs: lod ? 4 : 6, fest: true, sy: 0.95, sz: 0.4 });
    // Gipfelfahne
    F.rod([0.02, 1.0, -0.02], [0.02, 1.56, -0.02], 0.011, hellholz, stab);
    const wehen = (t) => 0.02 * Math.sin(t * 5);
    for (let i = 0; i < 4; i++) vier(F, [0.02 + i * 0.06, 1.38 + i * 0.012, wehen(i / 4) - 0.02], [0.02 + (i + 1) * 0.06, 1.38 + (i + 1) * 0.012, wehen((i + 1) / 4) - 0.02], [0.02 + (i + 1) * 0.06, 1.54 - (i + 1) * 0.022, wehen((i + 1) / 4) - 0.02], [0.02 + i * 0.06, 1.54 - i * 0.022, wehen(i / 4) - 0.02], i % 2 ? weiss : rot);
  });
  // einige sind heruntergerutscht, einer hat ein Gesicht und wartet auf den nächsten Durstigen
  for (const [i, [x, z, w, kipp]] of [[-0.6, 0.36, 0.5, 0], [0.56, 0.3, -0.6, 0], [0.7, 0.02, -1.0, 0]].entries()) b.xf([x, 0, z], [kipp, w, 0], 1.15, () => {
    trinkbeutel(b, sorten[(i * 2 + 1) % 5], true);
    if (i < 2 && !lod) {
      augen(b, 0.032, 0.14, 0.06, 0.013);
      rohr(F, [[-0.02, 0.1, 0.058], [0, 0.09, 0.06], [0.02, 0.1, 0.058]], 0.005, tinte, 4);
    }
  });
  // die gekaufte Pflanze ist auch noch da
  b.organisch(() => {
    F.lathe(-0.3, 0, 0.42, [[0.075, 0], [0.1, 0.13], [0.108, 0.135], [0.108, 0.16]], PAL.roof[0], { seg: lod ? 7 : 16 });
    for (let i = 0; i < (lod ? 4 : 8); i++) {
      const w = (i / (lod ? 4 : 8)) * TAU;
      b.xf([-0.3, 0.15, 0.42], [0, w, 0], 1, () => rohr(F, [[0, 0, 0], [0.04, 0.1, 0], [0.11, 0.13, 0]], (t) => 0.012 + 0.018 * Math.sin(t * Math.PI), i % 2 ? gruen : PAL.fir, 5, 2));
    }
    F.bluete([-0.3, 0.32, 0.43], [0, 0.5, 0.87], 0.06, PAL.roeschen[1], 0, lod ? 1 : 2);
    F.rod([-0.3, 0.14, 0.42], [-0.3, 0.32, 0.425], 0.008, gruen, stab);
  }, FIGUR);
  return { w: 1.7, d: 1.08, h: 1.6, fleck: [1.4, 0.9] };
}

const stuecke = { antennenrap, colaschlange, mondwischer, restfahne, weltentuer, muellkrabbe, nullschatz, einprozent, bubbletea, kekszug, hosenhandy, trinkberg };
export const ortsstueckeKleinorte3 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(bau)]));
