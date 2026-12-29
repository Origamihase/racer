// Kleine Stücke am Platz, Nord-, Ost- und Westdeutschland. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-nordwest.js, die Geschichten dazu in plan/fundstuecke/nordwest.md.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { rohr, ring, ohr, pinselzahl } from './feinbau.js';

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

/** Knopfauge mit Lichtpunkt, schaut nach +z. */
function auge({ F, lod }, x, y, z, r) {
  F.ball(x, y, z, r, tinte, { ...klein, sy: 1.15, sz: 0.6 });
  if (!lod) F.ball(x - r * 0.3, y + r * 0.45, z + r * 0.5, r * 0.32, weiss, klein);
}

/** Kasten: nah mit gebrochenen Kanten, fern einfach. */
const kasten = ({ F, lod }, x, y, z, w, h, d, r, farbe) => (lod ? F.box(x, y, z, w, h, d, farbe) : F.rbox(x, y, z, w, h, d, r, farbe));

/** Rad mit Nabe, Achse nach z. */
function rad({ F, lod }, x, y, z, r, breit, reifen, nabe) {
  F.rod([x, y, z - breit / 2], [x, y, z + breit / 2], r, reifen, { seg: lod ? 8 : 18, caps: true });
  F.rod([x, y, z - breit / 2 - 0.012], [x, y, z + breit / 2 + 0.012], r * 0.55, nabe, { seg: lod ? 6 : 14, caps: true });
}

/** Offener Farbeimer mit Bügel, die Farbe steht bis kurz unter den Rand. */
function farbeimer({ F, lod }, x, z, r, h, farbe) {
  const seg = lod ? 8 : 16;
  F.lathe(x, 0, z, [[r * 0.86, 0], [r, h], [r * 1.05, h], [r * 1.05, h + 0.02], [r * 0.93, h + 0.02], [r * 0.9, h - 0.05]], chrom, { seg, top: false });
  F.cyl(x, h - 0.06, z, r * 0.92, r * 0.92, 0.03, farbe, { seg });
  // übergelaufen: eine Nase läuft außen herunter
  F.ball(x + r * 0.25, h - 0.04, z + r * 0.9, r * 0.26, farbe, { ...klein, sy: 1.9, sz: 0.5 });
  if (!lod) rohr(F, Array.from({ length: 7 }, (_, i) => [x + r * 1.04 * Math.cos((i / 6) * Math.PI), h - 0.01 - 0.13 * Math.sin((i / 6) * Math.PI), z + r * 1.0 * Math.sin((i / 6) * Math.PI) * 0.98 + 0.02]), 0.009, PAL.darkMetal, 4);
}

// Gelbensande. Das Ortsschild ist grün und verblasst. Einer hat angefangen, das zu ändern.
function gelbschild(b) {
  const { F, lod } = b;
  for (const x of [-0.6, 0.6]) {
    F.rod([x, 0, -0.04], [x, 1.42, -0.04], 0.038, chrom, { seg: lod ? 6 : 12, caps: true });
    F.ball(x, 1.43, -0.04, 0.042, chrom, klein);
  }
  F.rbox(0, 0.72, 0.02, 1.52, 0.62, 0.05, 0.02, PAL.crown[3]);
  // abgeblätterte Ecken
  if (!lod) for (const [x, y, w] of [[-0.68, 0.77, 0.05], [-0.6, 0.75, 0.03], [-0.69, 1.28, 0.035], [-0.05, 0.76, 0.03]]) F.ball(x, y, 0.043, w, PAL.wall[4], { ...rund, sy: 0.7, sz: 0.08 });
  // die alte Schrift, nur noch Striche
  for (const [x, w] of [[-0.5, 0.2], [-0.24, 0.24], [0.02, 0.2]]) F.rbox(x, 1.03, 0.05, w, 0.085, 0.02, 0.01, PAL.field[3]);
  F.rbox(-0.32, 0.87, 0.05, 0.42, 0.045, 0.02, 0.01, PAL.field[3]);
  // frisch gestrichen: das rechte Ende ist schon gelb, mit Pinselrand
  const rand = [0.2, 0.31, 0.16, 0.27, 0.19, 0.34, 0.24];
  F.extrude([[0.745, 0.735], [0.745, 1.325], ...rand.map((x, i) => [x, 1.325 - (i * 0.59) / 6])], 0.045, 0.062, PAL.signYellow);
  for (const [x, l] of [[0.36, 0.1], [0.52, 0.2], [0.66, 0.07]]) {
    F.rod([x, 0.75, 0.055], [x, 0.74 - l, 0.055], 0.02, PAL.signYellow, stab);
    F.ball(x, 0.735 - l, 0.055, 0.029, PAL.signYellow, { ...klein, sy: 1.3 });
  }
  farbeimer(b, 0.4, 0.4, 0.19, 0.34, PAL.signYellow);
  // der breite Pinsel liegt auf dem Rand
  F.rod([0.14, 0.375, 0.5], [0.36, 0.385, 0.42], 0.024, holz, { r1: 0.032, seg: 7, caps: true });
  b.xf([0.44, 0.35, 0.39], [0, 0.35, 0], 1, () => {
    F.rbox(-0.03, 0.01, 0, 0.09, 0.05, 0.15, 0.012, chrom);
    F.rbox(0.09, 0.012, 0, 0.16, 0.04, 0.14, 0.012, PAL.signYellow);
  });
  // Kleckse auf dem Pflaster
  for (const [x, z, r] of [[0.0, 0.48, 0.07], [0.68, 0.3, 0.06], [0.12, 0.62, 0.04]]) F.cyl(x, 0, z, r, r * 0.85, 0.012, PAL.signYellow, { seg: lod ? 6 : 12 });
  return { w: 1.52, d: 0.75, h: 1.48, fleck: [1.4, 0.7] };
}

// Bonn. Der Geldautomat zeigt fünf Kirschen, das müssten Freispiele sein.
function kirschautomat({ F, L, lod }) {
  F.rbox(0, 0, 0, 1.16, 0.12, 0.72, 0.04, PAL.darkMetal);
  F.rbox(0, 0.12, -0.02, 1.08, 0.62, 0.62, 0.06, PAL.marine);
  F.rbox(0, 0.74, -0.1, 1.08, 0.78, 0.46, 0.06, PAL.marine);
  F.rbox(0, 1.5, -0.08, 1.16, 0.12, 0.52, 0.04, senf);
  // Leuchten wie auf dem Rummel
  for (let i = 0; i < 6; i++) L.ball(-0.45 + i * 0.18, 1.56, 0.185, 0.034, i % 2 ? PAL.signYellow : weiss, { ...klein, ...schein });
  // Bildschirm mit fünf Kirschen
  F.rbox(0, 0.96, 0.135, 0.98, 0.42, 0.05, 0.03, chrom);
  for (let i = 0; i < 5; i++) {
    const x = -0.364 + i * 0.182;
    L.box(x, 1.005, 0.163, 0.166, 0.33, 0.012, weiss, schein);
    for (const [dx, dy] of [[-0.032, 0.0], [0.034, -0.025]]) {
      L.ball(x + dx, 1.105 + dy, 0.178, 0.042, rot, { ...rund, sz: 0.5, ...schein });
      if (!lod) L.ball(x + dx - 0.012, 1.122 + dy, 0.198, 0.009, weiss, { ...klein, ...schein });
      F.rod([x + dx, 1.14 + dy, 0.18], [x + 0.022, 1.245, 0.18], 0.007, PAL.fir, { seg: 4 });
    }
    F.ball(x + 0.05, 1.25, 0.18, 0.034, PAL.crown[1], { ...klein, sy: 0.5, sz: 0.4 });
  }
  // Tastenfeld, Kartenschlitz und ein Schein, der gerade herauskommt
  F.rbox(0, 0.74, 0.2, 0.98, 0.035, 0.2, 0.012, chrom);
  for (let i = 0; i < (lod ? 4 : 12); i++) F.box(-0.34 + (i % 4) * 0.075, 0.772, 0.135 + Math.floor(i / 4) * 0.058, 0.055, 0.022, 0.04, weiss);
  for (const [i, c] of [rot, senf, gruen].entries()) F.box(0.0, 0.772, 0.135 + i * 0.058, 0.09, 0.022, 0.04, c);
  F.rbox(0.27, 0.77, 0.19, 0.3, 0.04, 0.12, 0.012, PAL.darkMetal);
  F.rbox(0.12, 0.43, 0.29, 0.56, 0.12, 0.05, 0.02, PAL.darkMetal);
  F.rbox(0.12, 0.475, 0.38, 0.38, 0.018, 0.17, 0.005, PAL.wall[4]);
  F.cyl(0.12, 0.485, 0.385, 0.05, 0.05, 0.012, gruen, { seg: lod ? 6 : 12 });
  // der Hebel an der Seite
  F.rbox(0.575, 0.76, -0.06, 0.09, 0.2, 0.2, 0.03, chrom);
  rohr(F, [[0.62, 0.86, -0.06], [0.72, 0.88, -0.06], [0.75, 1.02, -0.04], [0.76, 1.24, 0]], 0.024, chrom, 6);
  F.ball(0.76, 1.28, 0.005, 0.075, rot, rund);
  return { w: 1.42, d: 0.83, h: 1.62, fleck: [1.3, 0.78] };
}

/** Bahnübergang: Straße quer, Schranke mit Gegengewicht, Andreaskreuz und Blinklicht. */
function schranke(b, x, winkel) {
  const { F, L, lod } = b;
  kasten(b, x, 0, 0, 0.36, 0.05, 1.3, 0.01, PAL.asphalt);
  for (const z of [-0.5, 0.36, 0.52]) F.box(x, 0.045, z, 0.035, 0.012, 0.09, weiss);
  kasten(b, x - 0.24, 0, 0.42, 0.13, 0.36, 0.13, 0.02, chrom);
  b.xf([x - 0.24, 0.32, 0.5], [0, 0, winkel], 1, () => {
    const n = lod ? 3 : 6;
    kasten(b, -0.1, -0.05, 0, 0.12, 0.1, 0.05, 0.015, PAL.darkMetal);
    for (let i = 0; i < n; i++) kasten(b, (0.5 / n) * (i + 0.5) - 0.04, -0.025, 0, 0.5 / n, 0.05, 0.035, 0.008, i % 2 ? weiss : rot);
  });
  // Andreaskreuz auf der anderen Seite der Straße
  F.rod([x + 0.24, 0, 0.42], [x + 0.24, 0.92, 0.42], 0.02, chrom, { seg: lod ? 5 : 10, caps: true });
  for (const s of [-1, 1]) b.xf([x + 0.24, 0.84, 0.455 + s * 0.006], [0, 0, s * 0.62], 1, () => {
    kasten(b, 0, -0.032, 0, 0.36, 0.064, 0.02, 0.008, weiss);
    for (const e of [-1, 1]) kasten(b, e * 0.145, -0.034, 0.001, 0.072, 0.068, 0.026, 0.008, rot);
  });
  kasten(b, x + 0.24, 0.52, 0.45, 0.12, 0.15, 0.04, 0.02, PAL.darkMetal);
  L.ball(x + 0.24, 0.595, 0.475, 0.038, rot, { ...rund, sz: 0.5, ...schein });
}

// Malente. Der Ort hat zwei Bahnübergänge, und dazwischen fährt der ganze Zug.
function doppelschranke(b) {
  const { F, L, lod } = b;
  kasten(b, 0, 0, -0.08, 1.64, 0.03, 0.62, 0.01, PAL.stone);
  for (let i = 0; i < (lod ? 6 : 12); i++) {
    const x = -0.76 + (i * 1.52) / (lod ? 5 : 11);
    if (Math.abs(Math.abs(x) - 0.45) > 0.22) kasten(b, x, 0.02, -0.08, 0.075, 0.035, 0.5, 0.01, holz);
  }
  for (const z of [-0.23, 0.07]) F.box(0, 0.05, z, 1.63, 0.03, 0.03, chrom);
  schranke(b, -0.45, 0.02);
  schranke(b, 0.45, 0.95);
  // der kleine Zug: rund, rot und gut gelaunt
  b.xf([0, 0.07, -0.08], [0, 0, 0], 1, () => {
    for (const x of [-0.15, 0.15]) for (const z of [-0.15, 0.15]) rad(b, x, 0.065, z, 0.065, 0.04, PAL.darkMetal, chrom);
    kasten(b, 0, 0.08, 0, 0.56, 0.12, 0.28, 0.05, PAL.marine);
    kasten(b, 0, 0.2, 0, 0.54, 0.24, 0.27, 0.07, rot);
    kasten(b, 0, 0.43, 0, 0.5, 0.05, 0.25, 0.03, PAL.chalk);
    for (const s of [-1, 1]) {
      for (const x of [-0.16, 0, 0.16]) L.box(x, 0.29, s * 0.131, 0.105, 0.09, 0.02, PAL.blossom[2], schein);
      F.box(0, 0.235, s * 0.133, 0.5, 0.025, 0.012, PAL.chalk);
      L.ball(s * 0.268, 0.2, 0.08, 0.026, PAL.blossom[2], { ...klein, ...schein });
      L.ball(s * 0.268, 0.2, -0.08, 0.026, PAL.blossom[2], { ...klein, ...schein });
    }
  });
  return { w: 1.72, d: 1.3, h: 0.98, fleck: [1.55, 1.2] };
}

// Bocholt. Am Marktstand steht auf dem grünen Schild: vier Cent.
function viercent({ F, lod }) {
  const seg = lod ? 8 : 16;
  // Kistentisch mit gestreiftem Tuch
  F.rbox(0, 0, 0, 1.3, 0.62, 0.6, 0.02, hellholz);
  if (!lod) for (const y of [0.18, 0.39]) F.box(0, y, 0.301, 1.28, 0.02, 0.012, holz);
  for (let i = 0; i < 8; i++) F.rbox(-0.609 + i * 0.174, 0.5, 0.012, 0.172, 0.155, 0.655, 0.012, i % 2 ? weiss : rot);
  // das grüne Schild mit der großen Vier
  for (const x of [-0.42, 0.42]) F.rod([x, 0.64, -0.2], [x, 1.62, -0.2], 0.022, holz, stab);
  F.rbox(0, 0.98, -0.16, 1.06, 0.62, 0.045, 0.02, PAL.signGreen);
  F.rbox(0, 1.585, -0.16, 1.12, 0.04, 0.075, 0.012, hellholz);
  F.rbox(0, 0.955, -0.16, 1.12, 0.04, 0.075, 0.012, hellholz);
  rohr(F, [[-0.18, 1.49, -0.13], [-0.24, 1.38, -0.13], [-0.33, 1.23, -0.13]], 0.027, weiss, 5);
  rohr(F, [[-0.34, 1.225, -0.13], [-0.2, 1.23, -0.13], [-0.05, 1.235, -0.13]], 0.027, weiss, 5);
  rohr(F, [[-0.13, 1.35, -0.13], [-0.13, 1.2, -0.13], [-0.14, 1.07, -0.13]], 0.027, weiss, 5);
  pinselzahl(F, 'ct', 0.22, 1.09, -0.13, 0.32, 0.025, weiss);
  // drei volle Becher mit Strohhalm
  for (const [x, c] of [[-0.44, PAL.signYellow], [-0.24, PAL.orange], [-0.04, PAL.blossom[0]]]) {
    F.lathe(x, 0.655, 0.14, [[0.055, 0], [0.078, 0.19], [0.085, 0.2], [0.07, 0.2], [0.068, 0.17]], [weiss, c, c, weiss, weiss], { seg: lod ? 6 : 14, top: false });
    F.cyl(x, 0.81, 0.14, 0.07, 0.07, 0.02, c, { seg: lod ? 6 : 14 });
    F.rod([x - 0.02, 0.82, 0.14], [x + 0.05, 1.0, 0.12], 0.011, x < -0.3 ? rot : blau, stab);
  }
  // auf dem Zahlteller liegen genau vier Münzen
  F.lathe(0.36, 0.655, 0.14, [[0.13, 0], [0.19, 0.03], [0.2, 0.045], [0.17, 0.03], [0, 0.02]], PAL.glassDark, { seg });
  for (const [x, z, y] of [[0.3, 0.1, 0], [0.41, 0.09, 0], [0.36, 0.2, 0], [0.35, 0.13, 0.018]]) F.cyl(x, 0.678 + y, z, 0.047, 0.047, 0.018, y ? PAL.roof[2] : PAL.roof[0], { seg: lod ? 6 : 12 });
  return { w: 1.39, d: 0.68, h: 1.63, fleck: [1.3, 0.63] };
}

// Gräfenhainichen. Die Badewanne fährt: mit Lenkrad, Motor und einem Beifahrer aus Gummi.
function wannenauto(b) {
  const { F, L, lod } = b;
  const seg = lod ? 12 : 28;
  for (const z of [-0.3, 0.3]) for (const x of [-0.44, 0.44]) rad(b, x, 0.2, z, 0.2, 0.13, PAL.darkMetal, senf);
  for (const x of [-0.44, 0.44]) F.rod([x, 0.2, -0.3], [x, 0.2, 0.3], 0.03, chrom, stab);
  kasten(b, 0, 0.17, 0, 1.0, 0.1, 0.3, 0.03, PAL.darkMetal);
  // die Wanne: außen himmelblau, innen weiß, mit dickem Rand
  F.lathe(0, 0.25, 0, [[0.4, 0], [0.56, 0.08], [0.64, 0.24], [0.68, 0.42], [0.73, 0.44], [0.73, 0.49], [0.66, 0.5], [0.61, 0.44], [0.6, 0.36]], [PAL.awning[1], PAL.awning[1], PAL.awning[1], weiss, weiss, weiss, weiss, weiss, weiss], { seg, sz: 0.52, top: false });
  F.cyl(0, 0.62, 0, 0.61, 0.61, 0.02, PAL.water, { seg, sz: 0.52 });
  // Schaum auf dem Wasser
  const schaum = [[-0.42, 0.05, 0.12], [-0.3, -0.13, 0.1], [-0.28, 0.14, 0.09], [-0.5, -0.06, 0.08], [0.02, 0.2, 0.08], [0.08, -0.2, 0.09], [0.34, 0.14, 0.1], [0.42, -0.08, 0.09]];
  for (const [x, z, r] of lod ? schaum.slice(0, 5) : schaum) F.ball(x, 0.66, z, r, weiss, { ...rund, sy: 0.8 });
  // Lenkrad und Lenksäule
  F.rod([0.44, 0.62, 0], [0.24, 0.96, 0], 0.024, chrom, stab);
  b.xf([0.235, 0.97, 0], [0, -Math.PI / 2, 0], 1, () => b.xf([0, 0, 0], [-0.55, 0, 0], 1, () => {
    ring(F, 0, 0, 0, 0.15, 0.022, tinte, 8);
    for (const w of [0.5, 2.6, 4.7]) F.rod([0, 0, 0], [0.145 * Math.cos(w), 0.145 * Math.sin(w), 0], 0.013, chrom, stab);
    F.ball(0, 0, 0.0, 0.035, rot, klein);
  }));
  // die Ente fährt
  b.organisch(() => {
    F.ball(-0.12, 0.77, 0, 0.15, PAL.signYellow, { ...rund, sx: 1.2, sy: 0.85 });
    F.rod([-0.26, 0.8, 0], [-0.34, 0.9, 0], 0.06, PAL.signYellow, { r1: 0.012, seg: 6, caps: true });
    F.ball(-0.03, 0.98, 0, 0.125, PAL.signYellow, rund);
    for (const s of [-1, 1]) {
      F.ball(-0.14, 0.8, s * 0.13, 0.085, PAL.gold, { ...rund, sx: 1.3, sy: 0.7, sz: 0.45 });
      F.ball(0.055, 1.02, s * 0.075, 0.022, tinte, klein);
      if (!lod) F.ball(0.072, 1.031, s * 0.079, 0.007, weiss, klein);
    }
    F.ball(0.1, 0.96, 0, 0.05, PAL.orange, { ...klein, sx: 1.2, sy: 0.5, sz: 1.1 });
  }, FIGUR);
  // Scheinwerfer vorn, Motor und Auspuff hinten
  for (const s of [-1, 1]) {
    F.rod([0.62, 0.5, s * 0.15], [0.76, 0.5, s * 0.15], 0.065, chrom, { seg: lod ? 6 : 14, caps: true });
    L.ball(0.76, 0.5, s * 0.15, 0.055, PAL.blossom[2], { ...rund, sx: 0.5, ...schein });
  }
  kasten(b, -0.64, 0.26, 0, 0.2, 0.2, 0.3, 0.04, rot);
  for (const x of [-0.68, -0.6]) kasten(b, x, 0.45, 0, 0.045, 0.06, 0.24, 0.01, chrom);
  rohr(F, [[-0.66, 0.34, 0.15], [-0.7, 0.36, 0.22], [-0.76, 0.5, 0.23], [-0.77, 0.72, 0.23]], 0.026, chrom, 6);
  // Hahn am hinteren Rand
  rohr(F, [[-0.66, 0.74, 0], [-0.67, 0.9, 0], [-0.58, 0.95, 0], [-0.52, 0.87, 0]], 0.024, chrom, 6);
  return { w: 1.6, d: 0.76, h: 1.12, fleck: [1.45, 0.7] };
}

// Elend. Aus den Keksen im Schnee ist ein Bäumchen geworden. Gegossen wird mit Milch.
function keksbaum(b) {
  const { F, lod } = b;
  F.lathe(-0.12, 0, 0, [[0.24, 0], [0.31, 0.27], [0.35, 0.28], [0.35, 0.35], [0.3, 0.35], [0.28, 0.3]], PAL.roof[0], { seg: lod ? 9 : 20, top: false });
  F.cyl(-0.12, 0.26, 0, 0.29, 0.29, 0.04, PAL.earth, { seg: lod ? 9 : 20 });
  rohr(F, [[-0.12, 0.28, 0], [-0.09, 0.55, 0.01], [-0.14, 0.82, 0], [-0.12, 1.12, 0]], (t) => 0.055 - 0.025 * t, holz, 7);
  const laub = [[-0.12, 1.3, -0.04, 0.27], [-0.38, 1.1, 0, 0.21], [0.15, 1.12, -0.02, 0.22], [-0.12, 1.08, -0.16, 0.24]];
  for (const [x, y, z, r] of laub) F.ball(x, y, z, r, y > 1.2 ? PAL.crown[3] : PAL.crown[1], { ws: 9, hs: 6, laub: true });
  for (const [x, y] of [[-0.36, 1.02], [0.12, 1.02]]) F.rod([-0.12, 0.86, 0], [x, y, 0], 0.022, holz, { r1: 0.014, seg: 5 });
  // die Kekse: runde Taler mit Schokostücken
  const kekse = [[-0.45, 1.0, 0.2, 0.1], [-0.2, 1.17, 0.24, 0.105], [0.05, 1.36, 0.2, 0.095], [0.22, 1.05, 0.22, 0.105], [-0.27, 1.42, 0.17, 0.09], [-0.02, 0.97, 0.2, 0.09]];
  kekse.forEach(([x, y, z, r], i) => b.xf([x, y, z], [-0.15 + (i % 3) * 0.12, (i % 2 ? 1 : -1) * 0.22, i], 1, () => {
    F.rod([0, 0, -0.022], [0, 0, 0.022], r, i % 2 ? hellholz : PAL.wall[1], { seg: lod ? 8 : 16, caps: true });
    for (let k = 0; k < (lod ? 2 : 5); k++) F.ball(r * 0.6 * Math.cos(k * 2.3 + i), r * 0.6 * Math.sin(k * 2.3 + i) * (k ? 1 : 0.2), 0.022, r * 0.17, PAL.walnut, { ...klein, sz: 0.7 });
  }));
  // einer ist schon heruntergefallen, mit Biss
  F.cyl(0.22, 0, 0.4, 0.1, 0.1, 0.04, PAL.wall[1], { seg: lod ? 8 : 16 });
  if (!lod) for (const [x, z] of [[0.19, 0.37], [0.26, 0.42], [0.21, 0.45]]) F.ball(x, 0.04, z, 0.018, PAL.walnut, klein);
  // Gießkanne im Kuhfell
  b.xf([0.5, 0, 0.14], [0, 0.35, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.17, 0], [0.185, 0.03], [0.165, 0.3], [0.12, 0.35], [0.12, 0.37], [0.095, 0.37], [0.09, 0.31]], weiss, { seg: lod ? 9 : 20, top: false });
    F.cyl(0, 0.31, 0, 0.1, 0.1, 0.015, PAL.chalk, { seg: lod ? 8 : 14 });
    for (const [w, y, s] of [[0.3, 0.2, 0.065], [1.35, 0.12, 0.075], [2.0, 0.26, 0.05], [2.9, 0.15, 0.06], [4.6, 0.2, 0.08]]) F.ball(0.16 * Math.cos(w), y, 0.16 * Math.sin(w), s, tinte, { ...rund, sy: 0.8, sx: Math.abs(Math.cos(w)) > 0.7 ? 0.35 : 1, sz: Math.abs(Math.cos(w)) > 0.7 ? 1 : 0.35 });
    rohr(F, [[-0.15, 0.1, 0], [-0.25, 0.2, 0], [-0.33, 0.37, 0]], (t) => 0.035 - 0.012 * t, weiss, 6);
    F.rod([-0.32, 0.35, 0], [-0.375, 0.43, 0], 0.03, PAL.blossom[0], { r1: 0.06, seg: lod ? 6 : 12, caps: true });
    rohr(F, [[0.16, 0.08, 0], [0.29, 0.16, 0], [0.27, 0.32, 0], [0.12, 0.35, 0]], 0.018, PAL.blossom[0], 6);
  });
  return { w: 1.39, d: 0.9, h: 1.56, fleck: [1.2, 0.85] };
}

// Binz. Ein riesiges Bauschild kündigt an, was hier gebaut wird: drei Strandtoiletten.
function bauschildwc(b) {
  const { F, L, lod } = b;
  for (const x of [-0.6, 0.6]) {
    F.rbox(x, 0, -0.2, 0.09, 1.86, 0.09, 0.012, hellholz);
    F.rod([x, 1.1, -0.24], [x, 0.02, -0.56], 0.03, hellholz, stab);
  }
  F.rbox(0, 0.62, -0.13, 1.6, 1.2, 0.05, 0.015, weiss);
  F.box(0, 0.66, -0.104, 1.52, 1.12, 0.012, PAL.skyTop);
  // das Bild: Meer, Strand und die drei Häuschen, groß und stolz
  F.box(0, 1.06, -0.1, 1.5, 0.16, 0.012, PAL.water);
  F.box(0, 0.92, -0.098, 1.485, 0.2, 0.014, PAL.field[3]);
  L.ball(0.58, 1.6, -0.1, 0.095, PAL.signYellow, { ...rund, sz: 0.2, ...schein });
  const bunt = [rot, senf, blau];
  bunt.forEach((c, i) => {
    const x = -0.42 + i * 0.42;
    F.rbox(x, 1.0, -0.09, 0.27, 0.42, 0.05, 0.01, c);
    F.extrude([[x - 0.18, 1.42], [x + 0.18, 1.42], [x, 1.58]], -0.115, -0.05, PAL.chalk);
    F.rbox(x, 1.0, -0.064, 0.16, 0.33, 0.014, 0.006, PAL.chalk);
    // das Herz in der Tür
    for (const s of [-1, 1]) F.ball(x + s * 0.02, 1.245, -0.055, 0.026, tinte, { ...klein, sz: 0.3 });
    F.extrude([[x - 0.042, 1.236], [x, 1.18], [x + 0.042, 1.236]], -0.06, -0.049, tinte);
  });
  // alle Beteiligten, Zeile für Zeile
  for (let i = 0; i < (lod ? 4 : 10); i++) F.box(-0.56 + (i % 5) * 0.28, i < 5 ? 0.82 : 0.735, -0.096, 0.2 - (i % 3) * 0.03, 0.03, 0.012, PAL.marine);
  // davor die Baustelle: ein Sandhaufen, eine Schaufel, drei Pflöcke
  F.ball(-0.32, 0.0, 0.3, 0.32, PAL.field[1], { ...rund, sy: 0.75, sz: 0.8, lat: [0, Math.PI / 2] });
  F.rod([-0.3, 0.16, 0.34], [-0.1, 0.72, 0.24], 0.018, holz, stab);
  F.rod([-0.17, 0.74, 0.24], [-0.03, 0.7, 0.24], 0.018, holz, stab);
  F.rbox(-0.31, 0.1, 0.345, 0.15, 0.14, 0.03, 0.01, chrom);
  for (const [i, x] of [0.18, 0.4, 0.62].entries()) {
    F.rbox(x, 0, 0.32, 0.17, 0.03, 0.17, 0.008, PAL.concrete);
    F.rod([x, 0.02, 0.32], [x, 0.27, 0.32], 0.012, hellholz, stab);
    F.tri([x, 0.27, 0.32], [x, 0.17, 0.32], [x + 0.11, 0.22, 0.33], bunt[i], { beide: true });
  }
  return { w: 1.6, d: 1.18, h: 1.86, fleck: [1.4, 1] };
}

/** Grasbüschel: drei bis fünf Halme aus einem Fuß. */
function halme({ F, lod }, x, z, h, farbe, i) {
  const n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const w = i * 1.7 + (k * 6.28) / n;
    F.rod([x, 0.03, z], [x + 0.07 * Math.cos(w), 0.03 + h * (0.8 + 0.2 * Math.sin(k * 2 + i)), z + 0.07 * Math.sin(w)], 0.017, farbe, { r1: 0.003, seg: 3 });
  }
}

// Wacken. Rasenmähen gratis, mit einem Mäher, der hierher gehört: Er trägt Hörner.
function rasenmaeher(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.05, 0.96, 0.02, PAL.grass[1]);
  // die gemähte Bahn ist heller
  F.box(0.16, 0.045, 0, 1.26, 0.014, 0.52, PAL.grass[0]);
  let i = 0;
  for (let x = -0.72; x <= 0.73; x += lod ? 0.24 : 0.145) for (const z of [-0.41, -0.33, 0.34, 0.42]) {
    i += 1;
    if (lod && i % 2) continue;
    halme(b, x + 0.03 * Math.sin(i * 3), z + 0.02 * Math.cos(i * 5), z < 0 ? 0.3 : 0.19, PAL.grass[i % 3], i);
  }
  if (!lod) for (const z of [-0.2, -0.08, 0.06, 0.2]) halme(b, -0.72, z, 0.26, PAL.grass[1], z * 9);
  for (const [x, z, c] of [[-0.6, 0.38, weiss], [0.1, -0.38, PAL.signYellow], [0.55, 0.4, weiss], [-0.3, -0.36, PAL.blossom[0]]]) {
    F.rod([x, 0.04, z], [x, 0.3, z], 0.009, PAL.fir, { seg: 3 });
    F.bluete([x, 0.3, z], [0, 0.6, 0.8], 0.05, c);
  }
  // der Mäher fährt nach links
  b.xf([0, 0, 0.08], [0, Math.PI, 0], 1, () => {
    for (const s of [-1, 1]) {
      rad(b, 0.18, 0.16, 0.08 + s * 0.24, 0.11, 0.07, tinte, chrom);
      rad(b, 0.52, 0.16, 0.08 + s * 0.24, 0.11, 0.07, tinte, chrom);
    }
    F.rbox(0.35, 0.16, 0.08, 0.56, 0.13, 0.42, 0.05, rot);
    F.rbox(0.37, 0.28, 0.08, 0.34, 0.12, 0.28, 0.05, PAL.darkMetal);
    F.cyl(0.37, 0.4, 0.08, 0.1, 0.085, 0.05, chrom, { seg: lod ? 7 : 14 });
    // Hörner mit goldenen Ringen
    for (const s of [-1, 1]) {
      rohr(F, [[0.4, 0.34, 0.08 + s * 0.11], [0.43, 0.4, 0.08 + s * 0.25], [0.46, 0.52, 0.08 + s * 0.32], [0.48, 0.68, 0.08 + s * 0.27]], (t) => 0.045 - 0.038 * t, PAL.chalk, 7);
      F.ball(0.41, 0.37, 0.08 + s * 0.17, 0.052, PAL.gold, { ...klein, sz: 0.5 });
    }
    // Bügel und Fangkorb
    for (const s of [-1, 1]) rohr(F, [[0.12, 0.2, 0.08 + s * 0.17], [-0.1, 0.5, 0.08 + s * 0.17], [-0.42, 0.96, 0.08 + s * 0.17]], 0.018, chrom, 6);
    F.rod([-0.42, 0.96, -0.11], [-0.42, 0.96, 0.27], 0.028, tinte, { seg: lod ? 5 : 9, caps: true });
    F.rbox(-0.13, 0.16, 0.08, 0.36, 0.25, 0.3, 0.06, PAL.marine);
    F.ball(-0.13, 0.4, 0.08, 0.15, PAL.grass[0], { ...rund, sy: 0.5, laub: true });
    // Nietenband am Griff
    if (!lod) for (let k = 0; k < 5; k++) F.ball(-0.43, 0.99, -0.04 + k * 0.06, 0.012, chrom, klein);
  });
  return { w: 1.62, d: 1.02, h: 1.01, fleck: [1.55, 0.9] };
}

// Bad Sassendorf. Seit der Ballontaufe ist Adam Baron und bringt den Müll nicht mehr runter. Also fährt er mit.
function baronskorb(b) {
  const { F, L, lod } = b;
  // geflochtener Korb: abwechselnd helle und dunkle Bänder
  const n = lod ? 4 : 8;
  for (let i = 0; i < n; i++) F.rbox(0, i * (0.62 / n), 0, 1.0 + (i % 2) * 0.03, 0.62 / n, 0.76 + (i % 2) * 0.03, 0.05, i % 2 ? hellholz : PAL.wall[1]);
  F.rbox(0, 0.6, 0, 1.12, 0.1, 0.88, 0.05, PAL.rust);
  if (!lod) for (const x of [-0.3, 0, 0.3]) F.rbox(x, 0.02, 0.4, 0.05, 0.58, 0.03, 0.01, PAL.roof[4]);
  // Stangen, Rahmen und Brenner mit Flamme
  for (const x of [-0.46, 0.46]) for (const z of [-0.34, 0.34]) F.rod([x, 0.66, z], [x * 0.55, 1.52, z * 0.5], 0.024, chrom, stab);
  F.rbox(0, 1.5, 0, 0.6, 0.05, 0.42, 0.02, PAL.darkMetal);
  F.cyl(0, 1.55, 0, 0.09, 0.12, 0.1, chrom, { seg: lod ? 7 : 14 });
  L.lathe(0, 1.63, 0, [[0.07, 0], [0.1, 0.07], [0.055, 0.17], [0.008, 0.25]], PAL.orange, { seg: lod ? 6 : 12, ...schein });
  // die Müllsäcke stehen drin, oben zugebunden
  b.organisch(() => {
    F.ball(-0.2, 0.78, 0, 0.23, PAL.glassDark, { ...rund, sy: 1.05 });
    F.ball(0.23, 0.74, 0.03, 0.2, PAL.marine, { ...rund, sy: 1.05 });
  }, FIGUR);
  for (const [x, y, z, c] of [[-0.2, 1.0, 0, PAL.glassDark], [0.23, 0.93, 0.03, PAL.marine]]) {
    F.rod([x, y - 0.03, z], [x, y + 0.03, z], 0.04, senf, { seg: 6, caps: true });
    F.rod([x, y + 0.02, z], [x + 0.03, y + 0.13, z], 0.02, c, { r1: 0.07, seg: 6, caps: true });
  }
  // Bananenschale über dem Rand
  for (const [dx, dz] of [[-0.07, 0.02], [0.0, 0.05], [0.07, 0.01]]) rohr(F, [[0.44, 0.74, 0.36], [0.44 + dx * 0.6, 0.73, 0.4 + dz], [0.44 + dx, 0.62, 0.45 + dz]], (t) => 0.026 - 0.014 * t, PAL.signYellow, 5);
  // die Baronskrone auf rotem Samt, vorn am Korb
  F.rbox(-0.06, 0.18, 0.41, 0.5, 0.3, 0.05, 0.02, rot);
  const zacken = [[-0.17, 0.25], [0.17, 0.25], [0.2, 0.41], [0.1, 0.34], [0, 0.44], [-0.1, 0.34], [-0.2, 0.41]];
  F.extrude(zacken.map(([x, y]) => [x - 0.06, y]), 0.43, 0.455, PAL.gold);
  for (const [x, y] of [[-0.2, 0.42], [0, 0.445], [0.2, 0.42]]) F.ball(x - 0.06, y, 0.445, 0.027, PAL.gold, klein);
  for (const [i, x] of [-0.1, 0, 0.1].entries()) F.ball(x - 0.06, 0.285, 0.458, 0.02, [blau, gruen, blau][i], { ...klein, sz: 0.6 });
  return { w: 1.12, d: 0.96, h: 1.88, fleck: [1.07, 0.91] };
}

// Bremen. Das Bremer Zauberschwein: dreimal rubbeln, ein bisschen brummeln, dann kommt ein echtes Schwein heraus.
function zauberschwein(b) {
  const { F, L, lod } = b;
  const seg = lod ? 10 : 24;
  // runder Tisch mit Sternentuch
  F.lathe(0, 0, 0, [[0.46, 0], [0.42, 0.3], [0.43, 0.56], [0.45, 0.6], [0.43, 0.63]], [PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1], PAL.gold, PAL.lavendel[1]], { seg });
  for (const [w, y, r] of [[0.9, 0.38, 0.05], [1.57, 0.2, 0.055], [2.25, 0.4, 0.05], [1.35, 0.46, 0.035], [0.2, 0.22, 0.05], [3.0, 0.2, 0.05]]) {
    const rr = 0.435;
    b.xf([rr * Math.cos(w), y, rr * Math.sin(w)], [0, Math.PI / 2 - w, 0], 1, () => {
      const p = Array.from({ length: 10 }, (_, k) => [(k % 2 ? 0.45 : 1) * r * Math.sin((k * Math.PI) / 5), (k % 2 ? 0.45 : 1) * r * Math.cos((k * Math.PI) / 5)]);
      F.extrude(p.reverse(), -0.03, 0.012, PAL.gold);
    });
  }
  // der Zylinder steht auf dem Kopf
  F.lathe(0, 0.63, 0, [[0.22, 0], [0.235, 0.02], [0.215, 0.12], [0.225, 0.3], [0.27, 0.345], [0.35, 0.355], [0.35, 0.375], [0.24, 0.375], [0.21, 0.32]], [tinte, tinte, tinte, tinte, tinte, tinte, tinte, tinte, tinte], { seg, top: false });
  F.lathe(0, 0.67, 0, [[0.232, 0], [0.228, 0.08]], rot, { seg, top: false });
  F.cyl(0, 0.93, 0, 0.22, 0.22, 0.02, PAL.walnut, { seg });
  // das Schwein schaut heraus, die Vorderfüße auf der Krempe
  const rosa = PAL.wall[5];
  const dunkel = PAL.wall[2];
  b.organisch(() => {
    F.ball(0, 1.05, -0.01, 0.2, rosa, { ...rund, sy: 1.1 });
    F.ball(0, 1.32, 0.03, 0.215, rosa, { ...rund, sx: 1.08, sy: 0.95 });
    F.ball(0, 1.285, 0.225, 0.092, dunkel, { ...rund, sx: 1.15, sy: 0.85, sz: 0.6 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.033, 1.287, 0.277, 0.017, PAL.rust, { ...klein, sy: 1.4, sz: 0.5 });
      auge(b, s * 0.1, 1.375, 0.217, 0.031);
      F.ball(s * 0.15, 1.27, 0.17, 0.04, PAL.blossom[0], { ...klein, sz: 0.5 });
      ohr(b, [s * 0.14, 1.46, 0.03], s * 1.6, 0.075, 0.14, rosa, dunkel);
      F.rod([s * 0.13, 1.08, 0.12], [s * 0.15, 1.03, 0.25], 0.055, rosa, { r1: 0.05, seg: 7, caps: true });
      F.ball(s * 0.15, 1.03, 0.27, 0.05, dunkel, { ...klein, sy: 0.8 });
    }
  }, FIGUR);
  // Zauberstab auf dem Tisch und Funken in der Luft (an dünnen Drähten)
  F.rod([-0.36, 0.655, 0.2], [-0.05, 0.655, 0.36], 0.018, tinte, stab);
  F.rod([-0.05, 0.655, 0.36], [0.03, 0.655, 0.4], 0.02, weiss, stab);
  for (const [x, y, z, r] of [[-0.42, 1.3, 0, 0.055], [0.42, 1.42, -0.02, 0.06], [-0.3, 1.58, -0.05, 0.04], [0.28, 1.68, -0.05, 0.045]]) {
    F.rod([x * 0.62, 0.99, z - 0.1], [x, y, z], 0.006, PAL.gold, { seg: 3 });
    for (const q of [0, 1]) L.ball(x, y, z, r, PAL.signYellow, { ...klein, sx: q ? 1 : 0.3, sy: q ? 0.3 : 1.2, sz: 0.3, ...schein });
  }
  return { w: 0.97, d: 0.92, h: 1.74, fleck: [0.89, 0.87] };
}

// Mittweida. Warum ist die Turbine orange? Weil sie das Orange haben wollten.
function orangeturbine(b) {
  const { F, lod } = b;
  F.rbox(-0.03, 0, -0.08, 1.38, 0.16, 0.66, 0.03, PAL.concrete);
  for (const x of [-0.3, 0.3]) F.rbox(x, 0.16, -0.1, 0.18, 0.2, 0.42, 0.03, PAL.granite);
  // die Schnecke: ein Rohr, das sich um das Rad wickelt und dünner wird
  const [cx, cy, cz] = [0, 0.82, -0.08];
  const m = lod ? 9 : 16;
  const bahn = Array.from({ length: m }, (_, i) => {
    const w = -Math.PI / 2 + 0.25 - (i / (m - 1)) * 5.7;
    const r = 0.46 - 0.1 * (i / (m - 1));
    return [cx + r * Math.cos(w) * 1, cy + r * Math.sin(w), cz];
  });
  rohr(F, bahn, (t) => 0.185 - 0.11 * t, PAL.orange, lod ? 7 : 12);
  // Zulauf nach rechts mit Flansch
  F.rod([0.06, cy - 0.455, cz], [0.66, cy - 0.455, cz], 0.18, PAL.orange, { r1: 0.2, seg: lod ? 8 : 20, caps: true });
  F.rod([0.62, cy - 0.455, cz], [0.7, cy - 0.455, cz], 0.255, PAL.orange, { seg: lod ? 8 : 20, caps: true });
  if (!lod) for (let i = 0; i < 8; i++) F.ball(0.705, cy - 0.455 + 0.225 * Math.sin(i * 0.785 + 0.4), cz + 0.225 * Math.cos(i * 0.785 + 0.4), 0.02, chrom, klein);
  // Deckel mit Schrauben und das Laufrad in der Mitte
  F.rod([cx, cy, cz - 0.16], [cx, cy, cz + 0.13], 0.33, PAL.orange, { seg: lod ? 10 : 24, caps: true });
  F.rod([cx, cy, cz + 0.12], [cx, cy, cz + 0.155], 0.25, PAL.darkMetal, { seg: lod ? 10 : 24, caps: true });
  for (let i = 0; i < (lod ? 5 : 9); i++) {
    const w = (i * 6.283) / (lod ? 5 : 9);
    b.xf([cx, cy, cz + 0.155], [0, 0, w], 1, () => rohr(F, [[0.05, 0, 0.01], [0.14, 0.035, 0.015], [0.225, 0.01, 0.01]], 0.024, chrom, 5));
    if (!lod) F.ball(cx + 0.293 * Math.cos(w), cy + 0.293 * Math.sin(w), cz + 0.132, 0.02, chrom, klein);
  }
  F.ball(cx, cy, cz + 0.165, 0.075, chrom, { ...rund, sz: 0.8 });
  // frisch gestrichen: Eimer und Pinsel stehen noch da
  farbeimer(b, -0.5, 0.42, 0.15, 0.27, PAL.orange);
  F.rod([-0.52, 0.22, 0.42], [-0.4, 0.5, 0.36], 0.02, holz, { r1: 0.028, seg: 6, caps: true });
  for (const [x, z, r] of [[-0.22, 0.5, 0.06], [-0.1, 0.4, 0.035]]) F.cyl(x, 0, z, r, r * 0.85, 0.012, PAL.orange, { seg: lod ? 6 : 12 });
  return { w: 1.45, d: 1.02, h: 1.34, fleck: [1.4, 0.9] };
}

// Bottrop. Achterbahn neunzig Prozent Spaß, Freifallturm fünf. Zwei Säulen, zwei Gesichter.
function spassmesser(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.5, 0.14, 0.62, 0.04, PAL.marine);
  for (const [x, voll, c, froh] of [[-0.38, 0.9, gruen, true], [0.38, 0.07, rot, false]]) {
    F.cyl(x, 0.14, 0, 0.2, 0.18, 0.1, chrom, { seg: lod ? 8 : 18 });
    F.cyl(x, 0.24, 0, 0.125, 0.125, 0.86, PAL.chalk, { seg: lod ? 8 : 18 });
    // die Füllung vorn, dazu Teilstriche
    F.rbox(x, 0.26, 0.105, 0.13, 0.82, 0.06, 0.02, PAL.darkMetal);
    L.box(x, 0.28, 0.138, 0.085, 0.78 * voll, 0.014, c, schein);
    if (!lod) for (let i = 0; i < 9; i++) F.box(x + 0.088, 0.3 + i * 0.09, 0.102, 0.035, 0.012, 0.03, tinte);
    F.cyl(x, 1.09, 0, 0.15, 0.17, 0.05, chrom, { seg: lod ? 8 : 18 });
    // Gesicht oben drauf
    b.organisch(() => F.ball(x, 1.38, 0, 0.27, froh ? PAL.signYellow : PAL.wall[4], rund), FIGUR);
    for (const s of [-1, 1]) auge(b, x + s * 0.095, 1.44, 0.245, 0.036);
    if (froh) {
      const bogen = Array.from({ length: 7 }, (_, i) => [x - 0.13 + (i * 0.26) / 6, 1.335 - 0.09 * Math.sin((i * Math.PI) / 6)]);
      F.extrude([...bogen, [x + 0.13, 1.35], [x - 0.13, 1.35]], 0.2, 0.272, PAL.rust);
      F.box(x, 1.325, 0.262, 0.21, 0.024, 0.026, weiss);
    } else rohr(F, [[x - 0.08, 1.31, 0.252], [x - 0.04, 1.33, 0.263], [x, 1.31, 0.267], [x + 0.04, 1.33, 0.263], [x + 0.08, 1.31, 0.252]], 0.012, tinte, 5);
  }
  // links die Achterbahn, rechts der Turm: kleine Zeichen auf dem Sockel
  rohr(F, [[-0.62, 0.05, 0.325], [-0.52, 0.055, 0.325], [-0.42, 0.105, 0.325], [-0.33, 0.055, 0.325], [-0.24, 0.1, 0.325], [-0.14, 0.05, 0.325]], 0.01, weiss, 4);
  F.box(0.38, 0.03, 0.315, 0.02, 0.085, 0.016, weiss);
  F.extrude([[0.33, 0.055], [0.38, 0.02], [0.43, 0.055]], 0.312, 0.326, weiss);
  return { w: 1.5, d: 0.67, h: 1.65, fleck: [1.4, 0.62] };
}

/** Eine Taube, sitzt nach +z gedreht. */
function taube(b, fell, hals) {
  const { F, lod } = b;
  b.organisch(() => {
    F.ball(0, 0.13, -0.03, 0.15, fell, { ...rund, sx: 0.95, sy: 0.82, sz: 1.35 });
    F.ball(0, 0.2, 0.1, 0.1, hals, { ...rund, sy: 1.15 });
    F.ball(0, 0.34, 0.12, 0.095, fell, rund);
    for (const s of [-1, 1]) {
      F.ball(s * 0.115, 0.15, -0.07, 0.11, PAL.granite, { ...rund, sx: 0.4, sy: 0.75, sz: 1.5 });
      F.ball(s * 0.062, 0.362, 0.185, 0.021, tinte, klein);
      if (!lod) F.ball(s * 0.062 - 0.005, 0.372, 0.202, 0.0065, weiss, klein);
    }
    F.rbox(0, 0.1, -0.29, 0.13, 0.03, 0.2, 0.012, PAL.darkMetal);
  }, FIGUR);
  F.ball(0, 0.35, 0.205, 0.02, weiss, { ...klein, sx: 1.3 });
  F.rod([0, 0.332, 0.2], [0, 0.315, 0.265], 0.022, PAL.orange, { r1: 0.005, seg: 6, caps: true });
}

// Lübeck. Auf dem Kirchturm brütet eine Taube. Küssen geht nicht, die steht unter Naturschutz.
function taubennest(b) {
  const { F, lod } = b;
  // ein Stück Turm aus Backstein mit zwei Zinnen
  F.rbox(0, 0, 0, 1.3, 0.1, 0.8, 0.02, PAL.granite);
  F.rbox(0, 0.1, 0, 1.2, 0.56, 0.7, 0.012, PAL.brick);
  if (!lod) for (let r = 0; r < 5; r++) {
    F.box(0, 0.2 + r * 0.1, 0.351, 1.19, 0.012, 0.01, PAL.stone);
    for (let i = 0; i < 6; i++) F.box(-0.5 + i * 0.19 + (r % 2) * 0.095, 0.112 + r * 0.1, 0.351, 0.012, 0.09, 0.009, PAL.stone);
  }
  F.rbox(0, 0.66, 0, 1.28, 0.07, 0.78, 0.02, PAL.stone);
  for (const x of [-0.5, 0.5]) {
    F.rbox(x, 0.73, -0.02, 0.24, 0.24, 0.56, 0.012, PAL.brick);
    F.rbox(x, 0.97, -0.02, 0.29, 0.06, 0.62, 0.02, PAL.stone);
  }
  // Nest mit zwei Eiern, darin die Taube
  F.lathe(-0.05, 0.73, 0.02, [[0.2, 0], [0.29, 0.05], [0.31, 0.12], [0.26, 0.15], [0.2, 0.09]], [holz, holz, hellholz, hellholz, holz], { seg: lod ? 9 : 18, top: false });
  F.cyl(-0.05, 0.75, 0.02, 0.22, 0.24, 0.06, holz, { seg: lod ? 8 : 14 });
  if (!lod) for (let i = 0; i < 12; i++) {
    const w = i * 2.4;
    F.rod([-0.05 + 0.2 * Math.cos(w), 0.86, 0.02 + 0.2 * Math.sin(w)], [-0.05 + 0.33 * Math.cos(w + 0.5), 0.84 + 0.03 * (i % 3), 0.02 + 0.33 * Math.sin(w + 0.5)], 0.011, i % 2 ? holz : hellholz, { r1: 0.005, seg: 4, caps: true });
  }
  for (const [x, z] of [[-0.21, 0.17], [0.08, 0.2]]) F.ball(x, 0.86, z, 0.05, PAL.chalk, { ...rund, sy: 1.3 });
  b.xf([-0.05, 0.84, -0.03], [0, 0.25, 0], 1.12, () => taube(b, PAL.steel, PAL.glassDark));
  // das Schild: kein Herz und kein Kuss
  F.rod([0.5, 1.03, -0.02], [0.5, 1.3, -0.02], 0.018, chrom, stab);
  F.rod([0.5, 1.45, -0.03], [0.5, 1.45, 0], 0.175, weiss, { seg: lod ? 10 : 24, caps: true });
  ring(F, 0.5, 1.45, 0.005, 0.165, 0.022, rot, 9);
  for (const s of [-1, 1]) F.ball(0.5 + s * 0.037, 1.475, 0.004, 0.05, PAL.blossom[0], { ...rund, sz: 0.3 });
  F.extrude([[0.418, 1.455], [0.5, 1.355], [0.582, 1.455]], -0.005, 0.014, PAL.blossom[0]);
  F.rod([0.385, 1.565, 0.022], [0.615, 1.335, 0.022], 0.019, rot, stab);
  return { w: 1.38, d: 0.88, h: 1.64, fleck: [1.3, 0.8] };
}

/** Ein kleines Fahrrad, Fahrtrichtung +x, Räder auf 0. */
function fahrrad({ F, lod }, farbe, korb) {
  for (const x of [-0.36, 0.36]) {
    if (!lod) ring(F, x, 0.23, 0, 0.21, 0.02, tinte, 8);
    else for (let i = 0; i < 7; i++) F.rod([x + 0.21 * Math.cos(i * 0.8976), 0.23 + 0.21 * Math.sin(i * 0.8976), 0], [x + 0.21 * Math.cos((i + 1) * 0.8976), 0.23 + 0.21 * Math.sin((i + 1) * 0.8976), 0], 0.022, tinte, { seg: 3 });
    F.rod([x, 0.23, -0.03], [x, 0.23, 0.03], 0.03, chrom, { seg: 6, caps: true });
    if (!lod) for (let i = 0; i < 3; i++) F.rod([x - 0.2 * Math.cos(i * 1.047), 0.23 - 0.2 * Math.sin(i * 1.047), 0], [x + 0.2 * Math.cos(i * 1.047), 0.23 + 0.2 * Math.sin(i * 1.047), 0], 0.004, chrom, { seg: 3 });
  }
  const st = [[[-0.36, 0.23], [-0.04, 0.23]], [[-0.36, 0.23], [-0.12, 0.52]], [[-0.04, 0.23], [-0.14, 0.62]], [[-0.04, 0.23], [0.25, 0.54]], [[-0.12, 0.52], [0.24, 0.57]], [[0.36, 0.23], [0.22, 0.7]]];
  for (const [[x0, y0], [x1, y1]] of st) F.rod([x0, y0, 0], [x1, y1, 0], 0.018, farbe, { seg: lod ? 3 : 5 });
  F.rbox(-0.15, 0.61, 0, 0.2, 0.05, 0.1, 0.02, PAL.walnut);
  for (const s of [-1, 1]) F.rod([0.225, 0.715, 0], [0.17, 0.74, s * 0.17], 0.015, chrom, { seg: 5, caps: true });
  if (!lod) F.rod([-0.04, 0.23, -0.06], [-0.04, 0.23, 0.06], 0.045, chrom, { seg: 7, caps: true });
  if (korb) F.lathe(0.36, 0.55, 0, [[0.09, 0], [0.13, 0.17], [0.11, 0.17], [0.08, 0.03]], hellholz, { seg: lod ? 6 : 12, top: false });
}

// Münster. So viele Fahrräder! Und das sind heute noch wenige.
function radknaeuel(b) {
  const { F, lod } = b;
  // der Ständer: für vier Räder gedacht
  for (const z of [-0.32, 0.32]) F.rbox(0, 0, z, 1.5, 0.05, 0.05, 0.015, chrom);
  const farben = [blau, rot, senf, gruen, PAL.lavendel[1]];
  for (let i = 0; i < 5; i++) {
    const x = -0.6 + i * 0.3;
    if (!lod) rohr(F, [[x + 0.06, 0.04, 0.32], [x + 0.06, 0.36, 0.3], [x + 0.06, 0.4, 0.2], [x + 0.06, 0.04, 0.12]], 0.013, chrom, 5);
    b.xf([x, 0.002, -0.04 + (i % 2) * 0.09], [0, -Math.PI / 2 + (i % 2 ? 0.06 : -0.05), 0], 1, () => b.xf([0, 0, 0], [(i - 2) * 0.05, 0, 0], 1, () => fahrrad(b, farben[i], i === 2)));
  }
  // eins hat unten keinen Platz mehr gefunden
  b.xf([-0.08, 0.6, 0.1], [0.32, 0.08, 0.05], 1.15, () => fahrrad(b, PAL.orange, true));
  // Blumen im Korb oben
  for (const [dx, dy, c] of [[-0.05, 0.05, PAL.blossom[0]], [0.05, 0.08, PAL.signYellow], [0.0, 0.12, weiss]]) F.ball(0.33 + dx, 1.4 + dy, 0.28, 0.06, c, { ...klein, laub: true });
  return { w: 1.54, d: 1.28, h: 1.58, fleck: [1.49, 1.1] };
}

// Bröllin. Der Pokal für den Erfinder von IRL, kaum überreicht und schon entzwei.
function pokalbruch(b) {
  const { F, L, lod } = b;
  const seg = lod ? 10 : 26;
  F.rbox(0, 0, 0, 0.86, 0.1, 0.72, 0.03, PAL.darkMetal);
  F.rbox(0, 0.1, 0, 0.72, 0.6, 0.6, 0.03, PAL.marine);
  F.rbox(0, 0.7, 0, 0.84, 0.07, 0.7, 0.03, PAL.darkMetal);
  F.rbox(0, 0.32, 0.305, 0.42, 0.2, 0.02, 0.01, PAL.gold);
  // auf dem Schildchen: ein Handy, das filmt
  F.rbox(-0.05, 0.365, 0.316, 0.15, 0.1, 0.016, 0.02, tinte);
  L.ball(-0.05, 0.415, 0.325, 0.024, weiss, { ...klein, sz: 0.4, ...schein });
  L.ball(0.1, 0.445, 0.318, 0.019, rot, { ...klein, sz: 0.4, ...schein });
  // der Fuß steht noch, mit gezacktem Bruch
  F.lathe(-0.2, 0.77, -0.05, [[0.19, 0], [0.19, 0.06], [0.16, 0.08], [0.06, 0.13], [0.045, 0.2], [0.06, 0.23]], [tinte, tinte, PAL.gold, PAL.gold, PAL.gold, PAL.gold], { seg });
  for (let i = 0; i < 5; i++) F.rod([-0.2 + 0.035 * Math.cos(i * 1.26), 0.99, -0.05 + 0.035 * Math.sin(i * 1.26)], [-0.2 + 0.045 * Math.cos(i * 1.26), 1.05 + 0.02 * (i % 2), -0.05 + 0.045 * Math.sin(i * 1.26)], 0.02, PAL.gold, { r1: 0.003, seg: 4, caps: true });
  // der Kelch ist umgekippt und liegt daneben
  b.xf([-0.01, 0.908, 0.06], [0, -0.3, -1.35], 1, () => {
    F.lathe(0, -0.05, 0, [[0.03, 0], [0.09, 0.03], [0.17, 0.12], [0.205, 0.26], [0.22, 0.4], [0.24, 0.42], [0.22, 0.43], [0.19, 0.4], [0.17, 0.26], [0.1, 0.12], [0, 0.1]], [PAL.gold, PAL.gold, PAL.gold, PAL.gold, PAL.gold, PAL.gold, PAL.gold, PAL.brass, PAL.brass, PAL.brass, PAL.brass], { seg });
    rohr(F, [[-0.19, 0.28, 0], [-0.33, 0.3, 0], [-0.34, 0.15, 0], [-0.17, 0.08, 0]], 0.022, PAL.gold, 7);
    const stern = Array.from({ length: 10 }, (_, k) => [(k % 2 ? 0.036 : 0.085) * Math.sin((k * Math.PI) / 5), 0.21 + (k % 2 ? 0.036 : 0.085) * Math.cos((k * Math.PI) / 5)]).reverse();
    F.extrude(stern, 0.16, 0.215, rot);
  });
  // der zweite Henkel liegt unten, dazu Splitter
  b.xf([0.42, 0.022, 0.5], [-Math.PI / 2, 0, 0.5], 1, () => rohr(F, [[-0.1, 0.1, 0], [0.08, 0.12, 0], [0.11, -0.05, 0], [-0.06, -0.12, 0]], 0.022, PAL.gold, 7));
  for (const [x, z, r] of [[-0.35, 0.5, 0.035], [-0.12, 0.56, 0.028], [0.1, 0.48, 0.022]]) F.rod([x, 0, z], [x, r * 1.3, z], r, PAL.gold, { r1: r * 0.3, seg: 4, caps: true });
  // Klebeband steht bereit
  F.rod([-0.5, 0.112, 0.24], [-0.42, 0.112, 0.27], 0.11, senf, { seg: lod ? 8 : 18, caps: true });
  F.rod([-0.505, 0.11, 0.238], [-0.415, 0.11, 0.272], 0.055, holz, { seg: lod ? 6 : 12, caps: true });
  return { w: 1.13, d: 1.02, h: 1.33, fleck: [1.05, 0.97] };
}

/** Ein Pflaster, Mitte p, gedreht um z. */
function pflaster(b, p, rot2, gr = 1) {
  const { F, lod } = b;
  b.xf(p, rot2, gr, () => {
    F.rbox(0, -0.03, 0, 0.2, 0.06, 0.022, 0.028, PAL.wall[1]);
    F.box(0, -0.026, 0.006, 0.065, 0.052, 0.022, PAL.wall[6]);
    if (!lod) for (const x of [-0.07, 0.07]) F.ball(x, 0, 0.012, 0.006, hellholz, klein);
  });
}

// Alsdorf. Im Bergwerk hat der Teddy noch mehr Aua bekommen. Jetzt ist er verpflastert.
function teddypflaster(b) {
  const { F, L, lod } = b;
  const fell = PAL.roof[4];
  const hell = PAL.wall[1];
  // die Lore auf einem Stück Gleis
  for (const z of [-0.22, 0.22]) F.box(0, 0.03, z, 1.4, 0.05, 0.05, chrom);
  for (let i = 0; i < 5; i++) F.box(-0.56 + i * 0.28, 0, 0, 0.12, 0.04, 0.72, holz);
  for (const x of [-0.27, 0.27]) for (const z of [-0.22, 0.22]) rad(b, x, 0.17, z, 0.1, 0.06, PAL.darkMetal, PAL.rust);
  kasten(b, 0, 0.19, 0, 0.84, 0.06, 0.4, 0.015, PAL.darkMetal);
  // Trog: oben breiter als unten, offen
  for (const s of [-1, 1]) {
    b.xf([0, 0.24, s * 0.23], [s * 0.2, 0, 0], 1, () => kasten(b, 0, 0, 0, 0.96, 0.36, 0.045, 0.012, PAL.petrol));
    b.xf([s * 0.46, 0.24, 0], [0, 0, -s * 0.2], 1, () => kasten(b, 0, 0, 0, 0.045, 0.36, 0.56, 0.012, PAL.petrol));
    kasten(b, 0, 0.575, s * 0.31, 1.16, 0.05, 0.06, 0.018, PAL.rust);
    kasten(b, s * 0.55, 0.578, 0, 0.06, 0.044, 0.6, 0.018, PAL.rust);
  }
  F.box(0, 0.4, 0, 0.94, 0.06, 0.5, tinte);
  for (const [x, z, r] of lod ? [[-0.35, 0.05, 0.11], [0.36, 0.05, 0.12]] : [[-0.4, 0.12, 0.09], [-0.34, -0.1, 0.12], [0.36, 0.1, 0.1], [0.4, -0.08, 0.12], [0.27, 0.17, 0.07], [-0.27, 0.19, 0.07]]) F.lathe(x, 0.44, z, [[r * 0.7, 0], [r, r * 0.8], [r * 0.55, r * 1.7]], tinte, { seg: 6, facet: true });
  // der Teddy
  b.organisch(() => {
    F.ball(0, 0.68, 0, 0.23, fell, { ...rund, sy: 1.08 });
    F.ball(0, 0.68, 0.09, 0.165, hell, { ...rund, sy: 1.1, sz: 0.95 });
    F.ball(0, 1.05, 0.02, 0.235, fell, { ...rund, sx: 1.08 });
    F.ball(0, 0.985, 0.2, 0.1, hell, { ...rund, sx: 1.15, sy: 0.85, sz: 0.8 });
    F.ball(0, 1.02, 0.28, 0.033, tinte, { ...klein, sx: 1.3, sy: 0.8, sz: 0.7 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.2, 1.22, 0, 0.09, fell, { ...rund, sz: 0.6 });
      F.ball(s * 0.2, 1.22, 0.035, 0.055, hell, { ...rund, sz: 0.5 });
      F.ball(s * 0.17, 0.57, 0.3, 0.095, fell, { ...rund, sz: 0.9 });
      F.ball(s * 0.17, 0.57, 0.372, 0.06, hell, { ...rund, sz: 0.4 });
      auge(b, s * 0.09, 1.09, 0.236, 0.032);
    }
    F.rod([0.2, 0.8, 0.02], [0.35, 0.72, 0.16], 0.075, fell, { seg: 8, caps: true });
    F.ball(0.36, 0.71, 0.17, 0.08, fell, rund);
    F.rod([-0.2, 0.8, 0.02], [-0.16, 0.7, 0.2], 0.075, fell, { seg: 8, caps: true });
  }, FIGUR);
  // Mund: ein bisschen tapfer
  rohr(F, [[-0.04, 0.94, 0.282], [0, 0.955, 0.288], [0.04, 0.94, 0.282]], 0.008, tinte, 4);
  // verbundener Arm in der Schlinge
  F.rod([-0.19, 0.79, 0.06], [-0.165, 0.72, 0.17], 0.083, weiss, { seg: lod ? 6 : 12, caps: true });
  rohr(F, [[-0.16, 0.66, 0.24], [0.02, 0.8, 0.245], [0.16, 0.89, 0.12]], 0.02, weiss, 5);
  // Pflaster über Kreuz auf der Stirn, eins auf dem Bauch, eins am Fuß
  pflaster(b, [0.07, 1.215, 0.192], [-0.62, 0.25, 0.75], 0.9);
  pflaster(b, [0.07, 1.217, 0.194], [-0.62, 0.25, -0.75], 0.9);
  pflaster(b, [0.07, 0.64, 0.25], [0.1, 0.28, 0.3], 0.85);
  // Verband um ein Ohr
  F.ball(-0.2, 1.245, 0.005, 0.078, weiss, { ...rund, sz: 0.85 });
  // Grubenlampe hängt vorn
  F.rod([-0.42, 0.6, 0.35], [-0.42, 0.5, 0.4], 0.01, chrom, stab);
  kasten(b, -0.42, 0.46, 0.41, 0.11, 0.035, 0.11, 0.012, PAL.brass);
  L.rbox(-0.42, 0.33, 0.41, 0.085, 0.13, 0.085, 0.02, PAL.blossom[2], schein);
  kasten(b, -0.42, 0.3, 0.41, 0.11, 0.035, 0.11, 0.012, PAL.brass);
  return { w: 1.4, d: 0.83, h: 1.33, fleck: [1.35, 0.78] };
}

// Dassow. Im Modell stehen keine echten Bäume, denn das Ungeziefer wäre Maßstab eins zu eins.
function kaefermassstab(b) {
  const { F, lod } = b;
  // Modelltisch mit Rahmen
  for (const x of [-0.62, 0.62]) for (const z of [-0.36, 0.36]) kasten(b, x, 0, z, 0.08, 0.62, 0.08, 0.012, hellholz);
  kasten(b, 0, 0.58, 0, 1.44, 0.12, 0.92, 0.02, hellholz);
  kasten(b, 0, 0.69, 0, 1.34, 0.04, 0.82, 0.01, PAL.grass[1]);
  // Straße und zwei Häuschen
  F.box(0, 0.725, 0.22, 1.33, 0.014, 0.15, PAL.asphalt);
  for (let i = 0; i < (lod ? 4 : 8); i++) F.box(-0.56 + i * (lod ? 0.34 : 0.16), 0.734, 0.22, 0.07, 0.01, 0.014, weiss);
  for (const [x, z, w, c, d] of [[-0.5, -0.12, 0.2, PAL.wall[1], PAL.roof[0]], [-0.24, -0.26, 0.17, PAL.wall[3], PAL.roof[3]]]) {
    kasten(b, x, 0.725, z, w, 0.15, 0.17, 0.008, c);
    F.extrude([[x - w * 0.62, 0.875], [x + w * 0.62, 0.875], [x, 0.98]], z - 0.105, z + 0.105, d);
    F.box(x - w * 0.2, 0.78, z + 0.086, 0.045, 0.05, 0.008, PAL.glassDark);
    F.box(x + w * 0.2, 0.728, z + 0.086, 0.05, 0.095, 0.008, holz);
  }
  // Bäumchen, kaum höher als eine Hand
  const wald = [[-0.6, -0.33], [0.5, -0.3], [0.61, -0.1], [-0.02, -0.33], [0.36, -0.34], [-0.62, 0.36], [0.62, 0.35], [-0.3, 0.36]];
  wald.forEach(([x, z], i) => {
    F.rod([x, 0.72, z], [x, 0.8, z], 0.012, holz, { seg: 4 });
    if (i % 2) F.lathe(x, 0.77, z, [[0.07, 0], [0.035, 0.08], [0.05, 0.08], [0.004, 0.2]], PAL.fir, { seg: lod ? 5 : 9 });
    else F.ball(x, 0.86, z, 0.075, PAL.crown[i % 4], { ...klein, laub: true });
  });
  // das Auto auf der Straße traut sich nicht weiter
  kasten(b, -0.32, 0.755, 0.22, 0.17, 0.05, 0.085, 0.015, blau);
  kasten(b, -0.335, 0.8, 0.22, 0.09, 0.04, 0.075, 0.012, PAL.glassDark);
  for (const x of [-0.375, -0.265]) F.rod([x, 0.755, 0.172], [x, 0.755, 0.268], 0.022, tinte, { seg: 8, caps: true });
  // der Marienkäfer: riesig und freundlich
  b.xf([0.22, 0.73, 0.03], [0, 0.35, 0], 1, () => {
    b.organisch(() => {
      F.ball(0, 0.2, -0.06, 0.25, rot, { ...rund, sy: 0.88, sz: 1.08 });
      F.ball(0, 0.2, 0.19, 0.145, tinte, rund);
    }, FIGUR);
    rohr(F, [[0, 0.33, 0.13], [0, 0.425, -0.06], [0, 0.34, -0.24]], 0.012, tinte, 5);
    for (const [x, y, z, r] of [[0.11, 0.37, 0.02, 0.05], [0.17, 0.29, -0.14, 0.055], [0.2, 0.24, 0.05, 0.045]]) for (const s of [-1, 1]) F.ball(s * x, y, z, r, tinte, { ...rund, sy: 0.5 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.06, 0.235, 0.305, 0.047, weiss, { ...rund, sz: 0.6 });
      F.ball(s * 0.056, 0.232, 0.332, 0.026, tinte, { ...klein, sz: 0.5 });
      rohr(F, [[s * 0.05, 0.31, 0.22], [s * 0.08, 0.42, 0.27], [s * 0.14, 0.46, 0.31]], 0.009, tinte, 4);
      F.ball(s * 0.14, 0.46, 0.31, 0.021, tinte, klein);
      for (const z of [-0.18, -0.02, 0.12]) rohr(F, [[s * 0.16, 0.12, z], [s * 0.27, 0.12, z + 0.02], [s * 0.31, 0.005, z + 0.03]], 0.015, tinte, 4);
    }
    rohr(F, [[-0.045, 0.16, 0.315], [0, 0.145, 0.325], [0.045, 0.16, 0.315]], 0.007, weiss, 4);
  });
  return { w: 1.44, d: 0.92, h: 1.22, fleck: [1.39, 0.87] };
}

// Neustadt-Glewe. Beim Camping stand ein selbst gebauter Hund. Hier ist er aus lauter Campingsachen.
function gebauterhund(b) {
  const { F, L, lod } = b;
  // Beine: vier Dosen übereinander
  for (const x of [-0.34, 0.3]) for (const z of [-0.15, 0.15]) {
    F.cyl(x, 0, z, 0.075, 0.075, 0.2, chrom, { seg: lod ? 7 : 14 });
    F.cyl(x, 0.2, z, 0.07, 0.07, 0.2, z > 0 ? gruen : senf, { seg: lod ? 7 : 14 });
    F.rbox(x + 0.03, 0, z, 0.21, 0.07, 0.15, 0.03, tinte);
  }
  // Rumpf: die Kühlbox, mit Griff und Deckel
  F.rbox(0, 0.38, 0, 0.94, 0.34, 0.48, 0.05, blau);
  F.rbox(0, 0.71, 0, 0.98, 0.09, 0.52, 0.03, weiss);
  F.rbox(-0.05, 0.46, 0.245, 0.3, 0.05, 0.02, 0.01, weiss);
  for (const x of [-0.19, 0.09]) F.rbox(x, 0.66, 0.262, 0.07, 0.09, 0.025, 0.01, PAL.darkMetal);
  // Schwanz: ein Zeltschlauch mit Heringsspitze
  rohr(F, [[-0.45, 0.68, 0], [-0.6, 0.8, 0.02], [-0.6, 1.0, 0.05], [-0.7, 1.1, 0.06]], (t) => 0.04 - 0.015 * t, senf, 7);
  // Hals und Kopf
  F.rod([0.33, 0.76, 0], [0.42, 1.0, 0], 0.09, chrom, { seg: lod ? 7 : 14, caps: true });
  F.rod([0.345, 0.82, 0], [0.365, 0.87, 0], 0.115, rot, { seg: lod ? 8 : 16, caps: true });
  F.ball(0.4, 0.78, 0.1, 0.035, PAL.gold, klein);
  b.xf([0.46, 0.95, 0], [0, -0.75, 0], 1, () => {
    F.rbox(0, 0, 0, 0.38, 0.34, 0.36, 0.06, hellholz);
    F.rbox(0.25, 0.02, 0, 0.24, 0.17, 0.24, 0.05, PAL.wall[1]);
    F.ball(0.375, 0.175, 0, 0.05, tinte, { ...rund, sz: 1.25 });
    // Zunge und Augen aus Knöpfen
    F.rbox(0.35, -0.045, 0.02, 0.05, 0.1, 0.09, 0.02, PAL.blossom[0]);
    for (const s of [-1, 1]) {
      F.ball(0.19, 0.245, s * 0.095, 0.052, weiss, { ...rund, sx: 0.5 });
      F.ball(0.212, 0.242, s * 0.09, 0.03, tinte, { ...klein, sx: 0.5 });
      if (!lod) F.ball(0.227, 0.255, s * 0.085 + 0.008, 0.009, weiss, klein);
      // Ohren: zwei Badelatschen, die herunterhängen
      b.xf([-0.02, 0.32, s * 0.19], [s * -0.35, 0, 0], 1, () => {
        F.rbox(0, -0.3, s * 0.02, 0.15, 0.32, 0.035, 0.02, PAL.lavendel[1]);
        rohr(F, [[-0.055, -0.13, s * 0.04], [0, -0.21, s * 0.075], [0.055, -0.13, s * 0.04]], 0.014, weiss, 5);
      });
    }
  });
  // Lichterkette um den Bauch
  if (!lod) for (let i = 0; i < 6; i++) L.ball(-0.4 + i * 0.13, 0.59 - 0.03 * Math.sin(i * 1.3), 0.25, 0.022, [PAL.signYellow, PAL.orange, PAL.blossom[0]][i % 3], { ...klein, ...schein });
  // Napf mit Wasser
  F.lathe(0.62, 0, 0.42, [[0.15, 0], [0.12, 0.09], [0.1, 0.09], [0.09, 0.05]], rot, { seg: lod ? 8 : 18, top: false });
  F.cyl(0.62, 0.05, 0.42, 0.1, 0.1, 0.015, PAL.water, { seg: lod ? 8 : 14 });
  return { w: 1.53, d: 0.88, h: 1.31, fleck: [1.35, 0.83] };
}

// Sylt. Der Kinderdetektor findet keine Münzen. Hier verliert man wohl nur Scheine, und die piepen nicht.
function scheinsucher(b) {
  const { F, L, lod } = b;
  F.ball(0, 0, 0, 0.8, PAL.field[3], { ws: lod ? 10 : 20, hs: 5, sy: 0.16, sz: 0.72, lat: [0, Math.PI / 2] });
  // zwei Scheine schauen aus dem Sand
  for (const [x, z, w, c, g] of [[0.32, 0.2, -0.35, PAL.wall[4], 1], [-0.42, 0.24, 0.5, PAL.wall[2], 0.85]]) b.xf([x, 0.06, z], [-0.25, w, 0.22], g, () => {
    F.rbox(0, 0, 0, 0.34, 0.23, 0.014, 0.006, c);
    F.rod([0, 0.13, 0.002], [0, 0.13, 0.013], 0.055, c === PAL.wall[4] ? gruen : rot, { seg: lod ? 7 : 14, caps: true });
    for (const s of [-1, 1]) F.box(s * 0.13, 0.17, 0.007, 0.045, 0.03, 0.008, c === PAL.wall[4] ? gruen : rot);
  });
  // der Detektor steht im Sand: bunt und eher kurz
  F.rod([-0.1, 0.13, 0.1], [-0.1, 0.17, 0.1], 0.23, senf, { seg: lod ? 10 : 24, caps: true });
  F.rod([-0.1, 0.16, 0.1], [-0.1, 0.185, 0.1], 0.15, rot, { seg: lod ? 8 : 20, caps: true });
  F.rod([-0.1, 0.17, 0.08], [0.18, 1.0, -0.2], 0.034, blau, { seg: lod ? 6 : 12, caps: true });
  F.rod([0.03, 0.555, -0.05], [0.055, 0.63, -0.075], 0.046, senf, { seg: lod ? 6 : 12, caps: true });
  // Kasten mit Anzeige und Lämpchen, Griff und Armstütze
  b.xf([0.14, 0.86, -0.14], [-0.35, 0, -0.3], 1, () => {
    F.rbox(0, 0, 0.03, 0.3, 0.2, 0.12, 0.04, rot);
    L.rbox(-0.03, 0.06, 0.09, 0.17, 0.1, 0.014, 0.01, PAL.wall[4], schein);
    // die Nadel steht auf nichts
    F.rod([-0.03, 0.065, 0.1], [-0.09, 0.14, 0.1], 0.006, tinte, { seg: 4 });
    for (const [i, c] of [PAL.signYellow, blau].entries()) L.ball(0.1, 0.075 + i * 0.065, 0.095, 0.02, c, { ...klein, ...schein });
  });
  F.rod([0.18, 1.0, -0.2], [0.26, 1.16, -0.3], 0.03, blau, { seg: lod ? 6 : 12, caps: true });
  rohr(F, [[0.14, 1.16, -0.27], [0.18, 1.08, -0.28], [0.32, 1.08, -0.33], [0.37, 1.18, -0.33]], 0.028, senf, 7);
  // Kopfhörer hängen am Griff
  rohr(F, [[0.12, 0.98, -0.02], [0.13, 1.14, -0.08], [0.25, 1.2, -0.12], [0.36, 1.13, -0.13], [0.38, 0.98, -0.1]], 0.016, tinte, 6);
  for (const x of [0.12, 0.38]) F.ball(x, 0.95, x < 0.2 ? -0.01 : -0.09, 0.062, rot, { ...rund, sx: 0.6 });
  // Muschel und Seestern
  if (!lod) {
    const p = Array.from({ length: 10 }, (_, k) => [(k % 2 ? 0.045 : 0.11) * Math.sin((k * Math.PI) / 5), (k % 2 ? 0.045 : 0.11) * Math.cos((k * Math.PI) / 5)]).reverse();
    b.xf([0.06, 0.075, 0.42], [-1.2, 0, 0.3], 1, () => F.extrude(p, 0, 0.03, PAL.orange));
    F.ball(-0.55, 0.06, -0.1, 0.06, PAL.chalk, { ...rund, sy: 0.6 });
  }
  // Eimerchen
  F.lathe(0.5, 0.05, -0.15, [[0.09, 0], [0.13, 0.2], [0.14, 0.2], [0.14, 0.22], [0.115, 0.22], [0.1, 0.14]], blau, { seg: lod ? 8 : 18, top: false });
  F.cyl(0.5, 0.2, -0.15, 0.115, 0.115, 0.03, PAL.field[1], { seg: lod ? 8 : 14 });
  return { w: 1.6, d: 1.16, h: 1.22, fleck: [1.45, 1] };
}

// Ahlen, die Mammutstadt. Gruselig? Nein, ganz zahm.
function mammut(b) {
  const { F, lod } = b;
  const fell = PAL.roof[4];
  const dunkel = PAL.trunk;
  b.xf([0, 0, -0.05], [0, 0.35, 0], 0.88, () => {
    b.organisch(() => {
      // Beine, Rumpf mit Buckel, Kopf mit Haube
      for (const x of [-0.22, 0.22]) for (const z of [-0.36, 0.14]) {
        F.lathe(x, 0, z, [[0.13, 0], [0.135, 0.06], [0.115, 0.2], [0.12, 0.32], [0.07, 0.48]], fell, { seg: lod ? 7 : 14 });
        for (const s of [-1, 0, 1]) F.ball(x + s * 0.06, 0.035, z + 0.12 - Math.abs(s) * 0.02, 0.028, PAL.chalk, klein);
      }
      F.ball(0, 0.64, -0.12, 0.38, fell, { ...rund, sy: 0.92, sz: 1.2 });
      F.ball(0, 0.88, -0.05, 0.26, fell, { ...rund, sy: 0.85 });
      F.ball(0, 0.95, 0.33, 0.27, fell, { ...rund, sy: 1.05 });
      F.ball(0, 1.2, 0.29, 0.16, dunkel, { ...rund, sy: 0.85 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.28, 0.94, 0.25, 0.14, fell, { ...rund, sx: 0.4, sy: 1.2, sz: 0.9 });
        F.ball(s * 0.315, 0.93, 0.27, 0.09, PAL.wall[2], { ...rund, sx: 0.32, sy: 1.2, sz: 0.9 });
        auge(b, s * 0.115, 1.0, 0.575, 0.036);
        F.ball(s * 0.17, 0.89, 0.53, 0.04, PAL.blossom[0], { ...klein, sz: 0.5 });
      }
    }, FIGUR);
    // Rüssel mit einer Blume darin
    rohr(F, [[0, 0.88, 0.55], [0, 0.66, 0.67], [0, 0.44, 0.68], [0.05, 0.36, 0.78], [0.1, 0.47, 0.86]], (t) => 0.095 - 0.05 * t, fell, 9);
    F.rod([0.1, 0.45, 0.86], [0.13, 0.66, 0.88], 0.011, PAL.fir, { seg: 4 });
    F.bluete([0.13, 0.67, 0.885], [0, 0.35, 0.94], 0.085, PAL.signYellow);
    // Stoßzähne, rund gebogen
    for (const s of [-1, 1]) rohr(F, [[s * 0.13, 0.8, 0.52], [s * 0.22, 0.6, 0.68], [s * 0.24, 0.52, 0.86], [s * 0.15, 0.62, 0.97]], (t) => 0.045 - 0.033 * t, PAL.chalk, 7);
    // zottiges Fell an Bauch und Haube
    const zotteln = lod ? 8 : 18;
    for (let i = 0; i < zotteln; i++) {
      const w = (i / zotteln) * 6.283;
      const [cx, cz] = [Math.cos(w), Math.sin(w)];
      F.rod([0.33 * cx, 0.52, -0.12 + 0.41 * cz], [0.37 * cx, 0.3 + 0.03 * (i % 3), -0.12 + 0.45 * cz], 0.075, i % 2 ? dunkel : fell, { r1: 0.01, seg: 4, caps: true });
    }
    for (const [x, z] of [[-0.11, 0.42], [-0.04, 0.45], [0.04, 0.45], [0.11, 0.42]]) F.rod([x * 0.8, 1.26, z - 0.1], [x * 1.3, 1.13, z + 0.12], 0.045, dunkel, { r1: 0.008, seg: 5, caps: true });
    F.rod([0, 0.7, -0.56], [0.03, 0.42, -0.62], 0.03, dunkel, { r1: 0.012, seg: 5, caps: true });
    // Halsband mit Marke: so zahm ist es
    rohr(F, [[-0.2, 0.74, 0.44], [-0.1, 0.67, 0.53], [0, 0.65, 0.56], [0.1, 0.67, 0.53], [0.2, 0.74, 0.44]], 0.026, rot, 6);
  });
  return { w: 0.9, d: 1.4, h: 1.18, fleck: [0.85, 1.3] };
}

// Lügde. Feuerwerk im Stream, und genau davor steht ein Baum.
function baumfeuerwerk(b) {
  const { F, L, lod } = b;
  // Stativ
  for (const [x, z] of [[-0.42, 0.22], [0.42, 0.22], [0, -0.45]]) {
    F.rod([x, 0.036, z], [x * 0.12, 0.8, z * 0.12], 0.024, PAL.darkMetal, stab);
    F.ball(x, 0.034, z, 0.034, tinte, klein);
  }
  F.cyl(0, 0.72, 0, 0.075, 0.06, 0.14, PAL.darkMetal, { seg: lod ? 7 : 14 });
  // die Kamera von hinten: ein großer Bildschirm
  F.rbox(0, 0.84, 0, 1.36, 0.82, 0.14, 0.05, tinte);
  F.box(0, 0.9, 0.066, 1.26, 0.7, 0.016, PAL.marine);
  F.rod([0, 1.24, -0.05], [0, 1.24, -0.34], 0.17, PAL.darkMetal, { r1: 0.21, seg: lod ? 9 : 20, caps: true });
  F.rod([0, 1.24, -0.32], [0, 1.24, -0.355], 0.16, PAL.glassDark, { seg: lod ? 9 : 20, caps: true });
  F.rbox(0.34, 1.65, 0, 0.3, 0.05, 0.09, 0.02, PAL.darkMetal);
  L.ball(-0.56, 1.53, 0.078, 0.026, rot, { ...klein, sz: 0.4, ...schein });
  // Feuerwerk: drei Kugeln aus Strahlen, die der Baum halb verdeckt. Was ganz hinter dem Laub läge, entsteht gar nicht erst
  const laub = [[0, 1.32, 0.17], [-0.15, 1.2, 0.14], [0.15, 1.2, 0.15], [0.01, 1.16, 0.14]];
  const frei = (u, v) => laub.every(([x, y, r]) => Math.hypot(u - x, v - y) > r);
  for (const [x, y, r, c, n] of [[-0.36, 1.35, 0.2, PAL.signYellow, 12], [0.33, 1.38, 0.18, PAL.blossom[0], 11], [0.02, 1.36, 0.2, PAL.wall[3], 12]]) {
    const m = lod ? 6 : n;
    for (let i = 0; i < m; i++) {
      const w = (i / m) * 6.283 + x;
      if (!frei(x + 0.9 * r * Math.cos(w), y + 0.9 * r * Math.sin(w))) continue;
      L.rod([x + 0.05 * Math.cos(w), y + 0.05 * Math.sin(w), 0.08], [x + r * Math.cos(w), y + r * Math.sin(w), 0.08], 0.006, c, { r1: 0.013, seg: 4, caps: true, ...schein });
    }
    if (frei(x, y)) L.ball(x, y, 0.08, 0.022, weiss, { ...klein, sz: 0.4, ...schein });
  }
  // der Baum im Bild
  F.rbox(0.0, 0.905, 0.082, 0.1, 0.26, 0.022, 0.008, holz);
  for (const [x, y, r] of laub) F.ball(x, y, 0.085, r, PAL.crown[2], { ...rund, sz: 0.16 });
  F.box(0, 0.9, 0.078, 1.25, 0.05, 0.016, PAL.crown[2]);
  // Kabel zum Akku
  rohr(F, [[0.52, 0.9, -0.07], [0.6, 0.5, -0.12], [0.5, 0.2, -0.05], [0.52, 0.12, 0.12]], 0.014, tinte, 5);
  F.rbox(0.52, 0, 0.2, 0.28, 0.16, 0.2, 0.03, PAL.darkMetal);
  for (let i = 0; i < 4; i++) L.box(0.44 + i * 0.05, 0.075, 0.302, 0.032, 0.05, 0.008, i < 3 ? PAL.grass[0] : PAL.granite, schein);
  return { w: 1.36, d: 0.8, h: 1.7, fleck: [1.2, 0.75] };
}

// Norderstedt. Frisch vom Friseur und kein Igel mehr. Der Nächste sitzt schon im Stuhl.
function friseurigel(b) {
  const { F, L, lod } = b;
  // Friseurstuhl
  F.cyl(-0.12, 0, 0, 0.32, 0.28, 0.06, chrom, { seg: lod ? 10 : 24 });
  F.cyl(-0.12, 0.05, 0, 0.055, 0.055, 0.3, chrom, { seg: lod ? 7 : 14 });
  F.rbox(-0.12, 0.33, 0.02, 0.64, 0.13, 0.58, 0.05, rot);
  F.rbox(-0.12, 0.42, -0.25, 0.62, 0.64, 0.12, 0.05, rot);
  for (const s of [-1, 1]) {
    F.rod([-0.12 + s * 0.36, 0.4, -0.18], [-0.12 + s * 0.36, 0.62, -0.18], 0.022, chrom, stab);
    F.rod([-0.12 + s * 0.36, 0.4, 0.16], [-0.12 + s * 0.36, 0.62, 0.16], 0.022, chrom, stab);
    F.rbox(-0.12 + s * 0.36, 0.61, 0, 0.1, 0.06, 0.46, 0.025, tinte);
  }
  F.rbox(-0.12, 0.14, 0.34, 0.4, 0.03, 0.16, 0.01, chrom);
  F.rod([-0.12, 0.2, 0.1], [-0.12, 0.16, 0.34], 0.022, chrom, stab);
  // Umhang, darüber der Igel
  b.xf([-0.12, 0.46, 0.03], [0, 0.12, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.29, 0], [0.3, 0.05], [0.23, 0.22], [0.14, 0.34], [0.12, 0.37]], [PAL.skyTop, PAL.skyTop, PAL.skyTop, weiss, weiss], { seg: lod ? 10 : 22 });
    b.organisch(() => {
      F.ball(0, 0.56, -0.02, 0.23, PAL.walnut, { ...rund, sx: 1.05 });
      F.ball(0, 0.52, 0.09, 0.185, PAL.wall[1], { ...rund, sx: 1.05, sy: 0.95 });
      F.rod([0, 0.49, 0.2], [0, 0.505, 0.36], 0.09, PAL.wall[1], { r1: 0.025, seg: lod ? 7 : 12, caps: true });
      F.ball(0, 0.512, 0.37, 0.036, tinte, klein);
      for (const s of [-1, 1]) {
        auge(b, s * 0.085, 0.575, 0.238, 0.03);
        F.ball(s * 0.18, 0.66, 0.05, 0.055, PAL.wall[1], { ...rund, sz: 0.6 });
        F.ball(s * 0.12, 0.5, 0.215, 0.032, PAL.blossom[0], { ...klein, sz: 0.5 });
      }
    }, FIGUR);
    // rechts noch Stacheln, links schon weiche Locken
    const m = lod ? 14 : 44;
    for (let i = 0; i < m; i++) {
      const h = 1 - (i / m) * 1.15;
      const w = i * 2.4;
      const q = Math.sqrt(Math.max(0, 1 - h * h));
      const n = [q * Math.cos(w), h, q * Math.sin(w)];
      if (n[2] > 0.5 - Math.max(0, n[1]) * 0.35 || n[0] < -0.05) continue;
      F.rod(n.map((v, k) => v * 0.2 + [0, 0.56, -0.02][k]), n.map((v, k) => v * 0.37 + [0, 0.56, -0.02][k]), 0.034, i % 3 ? PAL.walnut : holz, { r1: 0.004, seg: 4, caps: true });
    }
    for (const [x, y, z, r] of [[-0.08, 0.79, 0.05, 0.075], [-0.17, 0.72, 0.0, 0.08], [-0.1, 0.76, -0.1, 0.09], [-0.22, 0.6, -0.08, 0.085], [-0.18, 0.62, -0.18, 0.09], [-0.06, 0.68, -0.2, 0.09]]) F.ball(x, y, z, r, holz, { ...rund });
  });
  // Drehsäule des Friseurs
  F.cyl(0.52, 0, -0.1, 0.13, 0.1, 0.08, chrom, { seg: lod ? 8 : 18 });
  L.cyl(0.52, 0.08, -0.1, 0.085, 0.085, 0.9, weiss, { seg: lod ? 8 : 18, ...schein });
  for (const [k, c] of [rot, blau].entries()) {
    const nb = lod ? 9 : 15;
    rohr(L, Array.from({ length: nb }, (_, i) => [0.52 + 0.082 * Math.cos((i / (nb - 1)) * 11 + k * Math.PI), 0.11 + (i / (nb - 1)) * 0.84, -0.1 + 0.082 * Math.sin((i / (nb - 1)) * 11 + k * Math.PI)]), 0.02, c, 5);
  }
  F.cyl(0.52, 0.98, -0.1, 0.1, 0.12, 0.07, chrom, { seg: lod ? 8 : 18 });
  F.ball(0.52, 1.09, -0.1, 0.075, chrom, rund);
  // abgeschnittene Stacheln am Boden
  if (!lod) for (let i = 0; i < 8; i++) {
    const [x, z] = [-0.5 + 0.09 * i, 0.46 + 0.06 * Math.sin(i * 2.3)];
    F.rod([x, 0.01, z], [x + 0.08 * Math.cos(i * 1.9), 0.01, z + 0.06 * Math.sin(i * 1.9)], 0.009, i % 2 ? holz : PAL.walnut, { r1: 0.002, seg: 4, caps: true });
  }
  return { w: 1.18, d: 0.93, h: 1.39, fleck: [1.13, 0.88] };
}

// Scharbeutz. Beim Wettrutschen lag Adam auf der Bahn wie ein nasser Sack. Hier liegt der Sack selbst.
function nassersack(b) {
  const { F, L, lod } = b;
  // die Rutsche fällt von links nach rechts und läuft unten flach aus
  const bahn = [[-0.76, 1.12], [-0.5, 1.06], [-0.2, 0.78], [0.1, 0.46], [0.4, 0.24], [0.78, 0.19]];
  const n = lod ? 6 : 14;
  const an = (t) => {
    const u = t * (bahn.length - 1);
    const i = Math.min(bahn.length - 2, Math.floor(u));
    const f = u - i;
    return [0, 1].map((k) => bahn[i][k] * (1 - f) + bahn[i + 1][k] * f);
  };
  // Boden der Rinne als Platten, darüber dünnes Wasser
  for (let i = 0; i < n; i++) {
    const [p, q] = [an(i / n), an((i + 1) / n)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    b.xf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0], [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], 1, () => {
      F.box(0, -0.05, 0, l + 0.03, 0.05, 0.56, PAL.signYellow);
      F.box(0, -0.002, 0, l + 0.012, 0.012, 0.42, PAL.water);
    });
  }
  for (const s of [-1, 1]) rohr(F, bahn.map(([x, y]) => [x, y + 0.03, s * 0.29]), 0.06, PAL.orange, 8);
  // Stützen und Leiter
  for (const [x, y] of [[-0.62, 1.05], [-0.06, 0.58], [0.5, 0.17]]) for (const s of [-1, 1]) F.rod([x, 0, s * 0.27], [x, y, s * 0.27], 0.03, blau, stab);
  for (let i = 0; i < 4; i++) F.rod([-0.62, 0.18 + i * 0.22, -0.27], [-0.62, 0.18 + i * 0.22, 0.27], 0.02, blau, stab);
  // der nasse Sack, breit und schlaff
  b.xf([-0.02, 0.62, 0], [0, 0, -0.8], 1, () => {
    b.organisch(() => {
      F.ball(-0.08, 0.12, 0, 0.24, hellholz, { ...rund, sx: 1.25, sy: 0.72, sz: 0.95 });
      F.ball(0.2, 0.09, 0.02, 0.18, hellholz, { ...rund, sx: 1.1, sy: 0.7, sz: 1.1 });
      F.ball(0.12, 0.07, 0, 0.21, holz, { ...rund, sx: 1.3, sy: 0.5, sz: 1.08 });
    }, FIGUR);
    F.rod([-0.34, 0.16, 0], [-0.4, 0.18, 0], 0.075, rot, { seg: lod ? 7 : 14, caps: true });
    F.rod([-0.38, 0.17, 0], [-0.52, 0.23, 0.02], 0.05, hellholz, { r1: 0.12, seg: lod ? 7 : 12, caps: true });
    // ein Flicken
    F.rbox(0.0, 0.265, 0.09, 0.15, 0.02, 0.12, 0.008, senf);
  });
  // Tropfen und die Pfütze am Ende
  for (const [x, y, z] of [[0.05, 0.36, 0.33], [0.2, 0.26, 0.34], [-0.12, 0.5, 0.33]]) F.ball(x, y, z, 0.03, PAL.water, { ...klein, sy: 1.6 });
  F.cyl(0.52, 0, 0.42, 0.2, 0.19, 0.012, PAL.water, { seg: lod ? 8 : 18 });
  // die Stoppuhr am Ziel
  F.rod([0.68, 0, -0.42], [0.68, 1.0, -0.42], 0.025, chrom, stab);
  F.rod([0.68, 1.18, -0.45], [0.68, 1.18, -0.37], 0.2, rot, { seg: lod ? 10 : 26, caps: true });
  L.rod([0.68, 1.18, -0.4], [0.68, 1.18, -0.36], 0.165, weiss, { seg: lod ? 10 : 26, caps: true, ...schein });
  F.rod([0.68, 1.18, -0.352], [0.68, 1.3, -0.352], 0.012, tinte, stab);
  F.rod([0.68, 1.18, -0.352], [0.75, 1.11, -0.352], 0.009, rot, stab);
  if (!lod) for (let i = 0; i < 12; i++) F.ball(0.68 + 0.14 * Math.sin(i * 0.5236), 1.18 + 0.14 * Math.cos(i * 0.5236), -0.358, 0.009, tinte, klein);
  F.rod([0.68, 1.37, -0.41], [0.68, 1.44, -0.41], 0.032, chrom, { seg: 8, caps: true });
  return { w: 1.7, d: 1.08, h: 1.44, fleck: [1.55, 0.9] };
}

// Stade. In der Nudelschmiede gibt es Blumensträuße aus Nudeln.
function nudelstrauss(b) {
  const { F, lod } = b;
  // Hocker
  F.cyl(0, 0.44, 0, 0.36, 0.36, 0.07, hellholz, { seg: lod ? 10 : 24 });
  for (let i = 0; i < 3; i++) F.rod([0.22 * Math.cos(i * 2.094 + 0.5), 0.45, 0.22 * Math.sin(i * 2.094 + 0.5)], [0.33 * Math.cos(i * 2.094 + 0.5), 0.0085, 0.33 * Math.sin(i * 2.094 + 0.5)], 0.032, hellholz, stab);
  // Papiertüte mit Schleife
  F.lathe(0, 0.51, 0, [[0.12, 0], [0.13, 0.16], [0.24, 0.42], [0.31, 0.56], [0.28, 0.55], [0.18, 0.34]], [PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1], weiss, weiss, weiss], { seg: lod ? 9 : 16, top: false, facet: true });
  F.lathe(0, 0.65, 0, [[0.15, 0], [0.155, 0.035], [0.15, 0.07]], rot, { seg: lod ? 9 : 18, top: false });
  for (const s of [-1, 1]) {
    rohr(F, [[0, 0.685, 0.155], [s * 0.1, 0.75, 0.18], [s * 0.15, 0.69, 0.18], [s * 0.02, 0.68, 0.16]], 0.02, rot, 6);
    F.rod([s * 0.01, 0.68, 0.16], [s * 0.08, 0.54, 0.19], 0.022, rot, { r1: 0.014, seg: 5, caps: true });
  }
  const gelb = PAL.field[0];
  const farben = [gelb, PAL.walnut, PAL.lavendel[1], PAL.orange, gruen];
  // Spaghetti als Gräser
  for (let i = 0; i < (lod ? 8 : 22); i++) {
    const w = i * 2.4;
    const q = 0.05 + 0.008 * i;
    F.rod([0.06 * Math.cos(w), 0.8, 0.06 * Math.sin(w)], [q * 1.9 * Math.cos(w), 1.5 + 0.1 * Math.sin(i * 1.7), q * 1.9 * Math.sin(w) - 0.05], 0.007, gelb, { seg: 3, caps: true });
  }
  // Blüten: Schmetterlingsnudeln, vorn zum Betrachter
  const blueten = [[-0.21, 1.2, 0.17, 0, 0.2], [0.03, 1.15, 0.27, 1, -0.15], [0.25, 1.23, 0.13, 3, 0.3], [-0.09, 1.38, 0.14, 2, -0.3], [0.14, 1.42, 0.1, 4, 0.15]];
  for (const [x, y, z, c, w] of blueten) {
    F.rod([x * 0.3, 0.82, z * 0.3], [x, y, z - 0.015], 0.014, gruen, { seg: 5 });
    b.xf([x, y, z], [-0.2, x * 1.1, w], 1, () => {
      for (const s of [-1, 1]) F.extrude(s > 0 ? [[0.015, -0.03], [0.12, -0.085], [0.108, -0.045], [0.125, -0.01], [0.108, 0.03], [0.12, 0.085], [0.015, 0.03]] : [[-0.015, 0.03], [-0.12, 0.085], [-0.108, 0.03], [-0.125, -0.01], [-0.108, -0.045], [-0.12, -0.085], [-0.015, -0.03]], -0.011, 0.011, farben[c]);
      F.ball(0, 0, 0.004, 0.034, farben[c], { ...klein, sx: 0.8, sy: 1.2 });
    });
  }
  // Spiralnudeln und Röhren dazwischen
  for (const [x, z, y, c] of [[-0.3, 0.02, 1.0, 3], [0.33, -0.02, 1.02, 0], [-0.04, 0.22, 0.98, 0]]) {
    const m = lod ? 5 : 13;
    F.rod([x * 0.5, 0.85, z * 0.5], [x, y + 0.22, z], 0.018, farben[c], { seg: 5, caps: true });
    rohr(F, Array.from({ length: m }, (_, i) => {
      const f = i / (m - 1);
      return [x * (0.75 + 0.25 * f) + 0.035 * Math.cos(f * 15), y + 0.23 * f, z * (0.75 + 0.25 * f) + 0.035 * Math.sin(f * 15)];
    }), 0.018, farben[c], 5);
  }
  for (const [x, z, c] of [[-0.15, 0.24, 1], [0.19, 0.22, 0]]) F.rod([x * 0.8, 0.95, z * 0.85], [x * 1.25, 1.11, z * 1.12], 0.034, farben[c], { seg: lod ? 6 : 12, caps: true });
  return { w: 0.78, d: 0.75, h: 1.61, fleck: [0.73, 0.7] };
}

// Bochum. Adam am Amboss, und es sah aus wie Grillen.
function grillamboss(b) {
  const { F, L, lod } = b;
  // Holzklotz mit Eisenband
  F.lathe(0, 0, 0, [[0.4, 0], [0.37, 0.08], [0.36, 0.5]], [PAL.roof[4], PAL.roof[4], hellholz], { seg: lod ? 9 : 20 });
  F.lathe(0, 0.33, 0, [[0.378, 0], [0.376, 0.07]], PAL.darkMetal, { seg: lod ? 9 : 20, top: false });
  // Amboss: Fuß, Taille, Bahn und Horn
  F.rbox(0, 0.5, 0, 0.56, 0.08, 0.38, 0.02, PAL.darkMetal);
  F.extrude([[-0.24, 0.57], [0.24, 0.57], [0.15, 0.66], [0.15, 0.71], [0.3, 0.8], [-0.36, 0.8], [-0.15, 0.71], [-0.15, 0.66]], -0.13, 0.13, PAL.darkMetal);
  F.rbox(-0.05, 0.795, 0, 0.72, 0.13, 0.34, 0.02, PAL.darkMetal);
  F.rbox(-0.05, 0.92, 0, 0.7, 0.02, 0.32, 0.006, chrom);
  F.rod([0.28, 0.855, 0], [0.7, 0.89, 0], 0.09, PAL.darkMetal, { r1: 0.018, seg: lod ? 7 : 14, caps: true });
  // drei Bratwürste mit Grillstreifen, dazwischen das glühende Eisen
  for (const [i, x] of [-0.31, -0.15, 0.19].entries()) {
    rohr(F, [[x - 0.03, 0.99, -0.21], [x + 0.025, 0.982, -0.09], [x + 0.025, 0.982, 0.09], [x - 0.03, 0.99, 0.21]], 0.05, i === 1 ? PAL.roof[2] : PAL.kuerbis[0], 10);
    for (const z of [-0.225, 0.225]) F.rod([x - 0.03, 0.99, z], [x - 0.045, 0.995, z * 1.22], 0.018, PAL.roof[4], { r1: 0.012, seg: 5, caps: true });
    if (!lod) for (const z of [-0.12, -0.04, 0.04, 0.12]) rohr(F, [[x - 0.02, 1.008, z - 0.014], [x + 0.022, 1.0275, z], [x + 0.064, 1.008, z + 0.014]], 0.007, PAL.trunk, 4);
  }
  L.rod([0.05, 0.965, 0.16], [0.05, 0.965, -0.04], 0.03, PAL.orange, { seg: 4, caps: true, ...schein });
  F.rod([0.05, 0.965, -0.04], [0.05, 0.99, -0.42], 0.022, PAL.darkMetal, { seg: 4, caps: true });
  // der Hammer lehnt am Klotz, die Grillzange hängt daran
  F.rod([0.62, 0.05, 0.28], [0.4, 0.62, 0.12], 0.025, holz, { seg: lod ? 5 : 9, caps: true });
  F.rod([0.56, 0.063, 0.2], [0.69, 0.063, 0.37], 0.062, chrom, { seg: lod ? 6 : 12, caps: true });
  for (const s of [-1, 1]) rohr(F, [[-0.2, 0.52, 0.385], [-0.2 + s * 0.045, 0.36, 0.4], [-0.2 + s * 0.06, 0.16, 0.42], [-0.2 + s * 0.02, 0.06, 0.42]], 0.014, chrom, 5);
  F.ball(-0.2, 0.52, 0.385, 0.028, rot, klein);
  // Senf gehört dazu
  F.lathe(0.42, 0, 0.5, [[0.075, 0], [0.08, 0.15], [0.05, 0.2], [0.05, 0.22], [0.02, 0.3], [0.012, 0.31]], [PAL.signYellow, PAL.signYellow, PAL.signYellow, rot, rot, rot], { seg: lod ? 7 : 16 });
  return { w: 1.16, d: 1.01, h: 1.04, fleck: [1, 0.95] };
}

/** Rückt ein Stück auf die Mitte seiner Grundfläche. */
const mittig = (bau, x, z) => (b) => {
  let m;
  b.xf([x, 0, z], [0, 0, 0], 1, () => {
    m = bau(b);
  });
  return m;
};

export const ortsstueckeNordwest = {
  gelbschild: mittig(gelbschild, 0, -0.29),
  kirschautomat: mittig(kirschautomat, -0.13, -0.05),
  doppelschranke,
  viercent,
  wannenauto,
  keksbaum: mittig(keksbaum, -0.11, -0.06),
  bauschildwc,
  rasenmaeher,
  baronskorb: mittig(baronskorb, 0, -0.04),
  zauberschwein,
  orangeturbine: mittig(orangeturbine, 0, -0.09),
  spassmesser,
  taubennest: mittig(taubennest, 0, 0.03),
  radknaeuel,
  pokalbruch: mittig(pokalbruch, 0, -0.15),
  teddypflaster: mittig(teddypflaster, 0, -0.05),
  kaefermassstab,
  gebauterhund: mittig(gebauterhund, -0.03, -0.14),
  scheinsucher,
  mammut: mittig(mammut, -0.03, -0.11),
  baumfeuerwerk: mittig(baumfeuerwerk, 0, 0.09),
  friseurigel: mittig(friseurigel, -0.06, -0.1),
  nassersack: mittig(nassersack, -0.03, -0.09),
  nudelstrauss: mittig(nudelstrauss, -0.03, 0),
  grillamboss: mittig(grillamboss, -0.16, -0.08),
};
