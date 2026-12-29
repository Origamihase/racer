// Kleine Stücke am Platz, Süd- und Südwestdeutschland. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-suedwest.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { rohr, ring, vier, pinselzahl } from './feinbau.js';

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

/** Kugel mit genau so vielen Teilen, wie angegeben. Viermal so groß gesetzt wie gebaut: Kleine Kugeln macht fein() nicht feiner. */
const kugel = (b, x, y, z, r, farbe, o) => b.xf([x, y, z], [0, 0, 0], 4, () => b.F.ball(0, 0, 0, r / 4, farbe, { ...o, fest: true }));

/** Knopfaugen mit Lichtpunkt bei [±x, y, z]. */
function augen({ F, lod }, x, y, z, r) {
  for (const s of [-1, 1]) {
    F.ball(s * x, y, z, r, tinte, { ...klein, sy: 1.15, sz: 0.6 });
    if (!lod) F.ball(s * x - r * 0.3, y + r * 0.42, z + r * 0.48, r * 0.32, weiss, klein);
  }
}

// Ludwigsburg. Ein 3D-Drucker druckt einen kleineren 3D-Drucker, und der gleich den nächsten.
const DRUCKER = [[PAL.marine, senf], [PAL.orange, weiss], [blau, senf], [rot, weiss]];
function drucker(b, stufe) {
  const { F, L, lod } = b;
  const [farbe, akzent] = DRUCKER[stufe];
  F.rbox(0, 0, 0, 1.3, 0.24, 0.84, 0.05, farbe);
  for (const s of [-1, 1]) {
    F.rbox(s * 0.56, 0.22, -0.12, 0.13, 1.18, 0.16, 0.03, farbe);
    // die Führungsschiene an der Säule
    if (!lod && stufe < 3) F.box(s * 0.56, 0.3, -0.035, 0.035, 1.05, 0.02, chrom);
  }
  F.rbox(0, 1.38, -0.12, 1.3, 0.14, 0.24, 0.04, farbe);
  // Anzeige mit Fortschrittsbalken und Drehknopf
  F.rbox(-0.3, 0.05, 0.42, 0.44, 0.14, 0.02, 0.01, tinte);
  L.box(-0.3, 0.075, 0.432, 0.38, 0.09, 0.008, PAL.skyTop, schein);
  if (!lod && stufe < 3) {
    F.box(-0.3, 0.095, 0.4365, 0.31, 0.03, 0.008, weiss);
    L.box(-0.345, 0.1, 0.441, 0.2, 0.02, 0.006, PAL.brass, schein);
  }
  F.rod([0.42, 0.12, 0.41], [0.42, 0.12, 0.455], 0.052, akzent, { seg: 8, caps: true });
  // Druckplatte
  F.rbox(0, 0.23, 0.02, 0.92, 0.05, 0.72, 0.02, PAL.glassDark);
  // Querträger mit Schlitten, die Düse berührt das Werkstück
  F.rod([-0.56, 1.28, -0.02], [0.56, 1.28, -0.02], 0.026, chrom, stab);
  if (stufe < 3) {
    F.rbox(0.08, 1.215, -0.005, 0.2, 0.13, 0.12, 0.02, akzent);
    F.lathe(0.08, 1.168, -0.005, [[0.012, 0], [0.04, 0.05]], PAL.brass, { seg: 6, bottom: true });
    b.xf([0, 0.28, 0.0], [0, 0, 0], 0.585, () => drucker(b, stufe + 1));
  } else {
    // ganz innen erst die ersten Lagen
    F.rbox(0.05, 0.28, 0.02, 0.5, 0.34, 0.4, 0.05, gruen);
    F.rbox(0.05, 1.05, -0.01, 0.24, 0.22, 0.16, 0.03, akzent);
    F.lathe(0.05, 0.62, -0.01, [[0.03, 0], [0.06, 0.44]], PAL.brass, { seg: 5 });
  }
}
function druckerdrucker(b) {
  const { F, lod } = b;
  drucker(b, 0);
  // Die Rolle oben auf dem Rahmen, der Faden läuft in den Schlitten
  F.rbox(-0.3, 1.5, -0.12, 0.34, 0.05, 0.14, 0.015, senf);
  for (const z of [-0.2, -0.04]) F.rod([-0.3, 1.71, z - 0.012], [-0.3, 1.71, z + 0.012], 0.18, tinte, { seg: lod ? 8 : 16, caps: true });
  F.rod([-0.3, 1.71, -0.2], [-0.3, 1.71, -0.04], 0.14, PAL.orange, { seg: lod ? 8 : 16 });
  if (!lod) for (let i = 0; i < 5; i++) ring(F, -0.3, 1.71, -0.176 + i * 0.028, 0.139, 0.012, i % 2 ? PAL.kuerbis[1] : PAL.orange);
  F.rod([-0.3, 1.71, -0.03], [-0.3, 1.71, -0.018], 0.05, weiss, { seg: 8, caps: true });
  rohr(F, [[-0.18, 1.79, -0.1], [-0.05, 1.83, -0.04], [0.07, 1.7, 0.04], [0.09, 1.5, 0.05], [0.08, 1.33, 0.02]], 0.012, PAL.orange, 4);
  return { w: 1.36, d: 0.96, h: 1.92, fleck: [1.3, 0.85] };
}

// Weingarten. Dort hält eine Bahn, die sich im Fahrplan wie eine Bobbahn anhört.
function bobhalt({ F, L, lod }) {
  // die Eisrinne: vorn flach, hinten mit hoher Bande
  const eis = PAL.skyHorizon;
  F.rbox(0, 0, 0.02, 1.62, 0.12, 0.92, 0.05, eis);
  const bande = (z, h, r) => rohr(F, [[-0.74, h, z], [-0.3, h + 0.015, z - 0.01], [0.25, h - 0.01, z], [0.74, h + 0.01, z]], r, weiss, 6);
  F.rbox(0, 0.1, -0.35, 1.52, 0.18, 0.12, 0.03, eis);
  bande(-0.35, 0.29, 0.075);
  bande(0.41, 0.14, 0.06);
  if (!lod) for (const z of [-0.1, 0.18]) F.box(-0.02, 0.119, z, 1.4, 0.006, 0.018, PAL.wall[3]);
  // Kufen
  for (const z of [-0.1, 0.18]) {
    rohr(F, [[-0.72, 0.145, z], [0.32, 0.145, z], [0.46, 0.17, z], [0.52, 0.23, z]], 0.02, chrom, 5);
    for (const x of [-0.55, 0.18]) F.rod([x, 0.15, z], [x, 0.3, z * 0.75 + 0.01], 0.022, chrom, stab);
  }
  // der Bob: ein langes rotes Ei, hinten offen
  const mitte = [-0.1, 0.42, 0.04];
  const prof = [[0.19, -0.6], [0.225, -0.52], [0.235, -0.2], [0.22, 0.12], [0.17, 0.38], [0.09, 0.56], [0.0, 0.63]];
  F.bau.xf(mitte, [0, 0, -Math.PI / 2], 1, () => {
    F.lathe(0, 0, 0, prof, [rot, rot, rot, rot, weiss, weiss], { seg: lod ? 8 : 18, sx: 0.88, sz: 1, bottom: true, crease: -1 });
    // Zierstreifen rundum
    if (!lod) F.lathe(0, 0, 0, [[0.2385, -0.47], [0.2395, -0.4]], weiss, { seg: 18, sx: 0.88, top: false });
  });
  // Einstieg mit Polster, zwei Sitze
  F.ball(-0.33, 0.6, 0.04, 0.29, tinte, { ...rund, sx: 1, sy: 0.16, sz: 0.56 });
  for (const x of [-0.56, -0.28]) F.rbox(x, 0.57, 0.04, 0.06, 0.17, 0.22, 0.03, senf);
  F.ball(0.08, 0.56, 0.04, 0.16, rot, { ...rund, sx: 1.5, sy: 0.85, sz: 0.95 });
  F.ball(-0.02, 0.6, 0.04, 0.135, PAL.glassDark, { ...rund, sx: 1.1, sy: 0.85, sz: 0.93 });
  // Startnummer an der Seite
  for (const s of [-1, 1]) F.rod([0.13, 0.44, 0.04 + s * 0.2], [0.13, 0.44, 0.04 + s * 0.226], 0.075, weiss, { seg: lod ? 8 : 16, caps: true });
  pinselzahl(F, '1', 0.13, 0.395, 0.27, 0.09, 0.009, tinte);
  // Schiebebügel hinten
  rohr(F, [[-0.62, 0.52, -0.1], [-0.76, 0.6, -0.1], [-0.77, 0.61, 0.04], [-0.76, 0.6, 0.18], [-0.62, 0.52, 0.18]], 0.018, chrom, 5);
  // die Haltestelle
  const [hx, hz] = [0.55, -0.22];
  F.cyl(hx, 0.1, hz, 0.03, 0.03, 1.6, chrom, { seg: 7 });
  F.ball(hx, 1.71, hz, 0.036, chrom, klein);
  F.rod([hx, 1.42, hz + 0.02], [hx, 1.42, hz + 0.055], 0.27, senf, { seg: lod ? 10 : 24, caps: true });
  if (!lod) ring(F, hx, 1.42, hz + 0.055, 0.25, 0.012, PAL.fir);
  // darauf ein kleiner Bob
  F.extrude([[-0.15, 0], [0.1, 0], [0.17, 0.05], [0.13, 0.09], [0.02, 0.12], [-0.03, 0.07], [-0.12, 0.07], [-0.16, 0.13], [-0.18, 0.12]].map(([x, y]) => [hx + x, 1.39 + y]), hz + 0.05, hz + 0.068, PAL.fir);
  rohr(F, [[hx - 0.16, 1.345, hz + 0.062], [hx + 0.12, 1.345, hz + 0.062], [hx + 0.18, 1.38, hz + 0.062]], 0.011, PAL.fir, 4);
  for (const x of [-0.1, 0.06]) F.rod([hx + x, 1.345, hz + 0.06], [hx + x, 1.4, hz + 0.06], 0.009, PAL.fir, stab);
  // Fahrplan mit leuchtender Anzeige
  F.rbox(hx, 0.74, hz + 0.045, 0.34, 0.34, 0.05, 0.015, tinte);
  L.box(hx, 0.98, hz + 0.072, 0.28, 0.07, 0.008, PAL.brass, schein);
  F.box(hx, 0.77, hz + 0.072, 0.28, 0.18, 0.008, weiss);
  if (!lod) for (let i = 0; i < 4; i++) {
    F.box(hx - 0.09, 0.79 + i * 0.04, hz + 0.078, 0.05, 0.014, 0.006, rot);
    F.box(hx + 0.04, 0.79 + i * 0.04, hz + 0.078, 0.15 - (i % 2) * 0.03, 0.014, 0.006, PAL.stone);
  }
  return { w: 1.68, d: 1.02, h: 1.76, fleck: [1.6, 0.9] };
}

// Darmstadt. Das Gebot lautete: ein sprechendes Kamel finden und mit ihm Schach spielen.
function schachkamel(b) {
  const { F, lod } = b;
  const fell = PAL.wall[1];
  const dunkel = PAL.wood;
  b.organisch(() => {
    F.ball(-0.4, 0.38, -0.1, 0.33, fell, { ...rund, sx: 1.3, sy: 0.86, sz: 0.8 });
    // zwei Höcker mit Schopf
    for (const x of [-0.61, -0.26]) {
      kugel(b, x, 0.64, -0.1, 0.17, fell, { ...rund, sy: 1.35, sz: 0.85, ...(lod ? {} : { ws: 14, hs: 8 }) });
      kugel(b, x - 0.01, 0.82, -0.1, 0.085, dunkel, { ws: lod ? 7 : 10, hs: lod ? 4 : 6, sy: 0.9 });
    }
    // Beine untergeschlagen
    for (const [x, z] of [[-0.6, 0.16], [-0.08, 0.17], [-0.6, -0.34], [-0.08, -0.34]]) {
      kugel(b, x, 0.15, z, 0.13, fell, { ...rund, sx: 1.5, sy: 0.95, sz: 0.75, ...(lod ? {} : { ws: 12, hs: 7 }) });
      kugel(b, x + 0.17, 0.065, z + 0.02, 0.066, dunkel, { ...rund, sx: 1.3, sy: 0.98, ...(lod ? klein : { ws: 9, hs: 5 }) });
    }
    // der Hals im Bogen, oben der Kopf
    rohr(F, [[-0.1, 0.42, -0.1], [0.06, 0.46, -0.09], [0.17, 0.62, -0.08], [0.18, 0.85, -0.07], [0.15, 1.1, -0.06]], (t) => 0.17 - 0.085 * Math.min(1, t * 1.25), fell, lod ? 5 : 7);
    if (!lod) for (const [y, x, r] of [[0.52, 0.18, 0.05], [0.62, 0.255, 0.05], [0.44, 0.09, 0.05]]) F.ball(x, y, -0.08, r, dunkel, { ...rund, sy: 1.4 });
    rohr(F, [[-0.79, 0.42, -0.1], [-0.83, 0.32, -0.08], [-0.81, 0.2, -0.05]], 0.022, fell, 5);
    F.ball(-0.8, 0.17, -0.04, 0.04, dunkel, { ...klein, sy: 1.3 });
    b.xf([0.17, 1.2, -0.04], [0, 0.95, 0], 1, () => {
      F.ball(0, 0, 0, 0.135, fell, { ...rund, sy: 1.02, sz: 1.1 });
      F.ball(0, -0.04, 0.15, 0.1, fell, { ...rund, sx: 1.05, sy: 0.85, sz: 1.2 });
      F.ball(0, -0.075, 0.2, 0.082, PAL.chalk, { ...rund, sx: 1.1, sy: 0.7, sz: 1.0 });
      F.ball(0, 0.145, -0.01, 0.07, dunkel, { ...rund, sy: 0.8 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.125, 0.09, -0.05, 0.045, fell, { ...klein, sx: 0.7, sy: 1.3, sz: 0.6 });
        F.ball(s * 0.035, -0.01, 0.262, 0.012, tinte, klein);
        // schläfrige Lider über den Augen
        F.ball(s * 0.078, 0.042, 0.108, 0.035, fell, { ...klein, sy: 0.9 });
      }
      augen(b, 0.08, 0.026, 0.126, 0.03);
      // das Maul steht offen: Es redet
      F.ball(0, -0.105, 0.245, 0.034, PAL.rust, { ...klein, sx: 1.4, sy: 0.8 });
    });
    // Decke zwischen den Höckern
  }, FIGUR);
  // Satteltuch zwischen den Höckern, mit Borte und Fransen
  const tuch = [[0.31, 0.36], [0.325, 0.48], [0.27, 0.6], [0.14, 0.685], [0, 0.7], [-0.14, 0.685], [-0.27, 0.6], [-0.325, 0.48], [-0.31, 0.36]];
  for (let i = 0; i < tuch.length - 1; i++) {
    const [z0, y0] = tuch[i];
    const [z1, y1] = tuch[i + 1];
    vier(F, [-0.55, y0, z0 - 0.1], [-0.33, y0, z0 - 0.1], [-0.33, y1, z1 - 0.1], [-0.55, y1, z1 - 0.1], i % 2 ? rot : PAL.brick);
  }
  for (const s of [-1, 1]) {
    F.rbox(-0.44, 0.335, -0.1 + s * 0.312, 0.25, 0.05, 0.03, 0.012, senf);
    if (!lod) for (let i = 0; i < 4; i++) F.ball(-0.53 + i * 0.06, 0.32, -0.1 + s * 0.312, 0.02, senf, klein);
  }
  // der Tisch
  const [tx, tz] = [0.53, 0.18];
  F.lathe(tx, 0, tz, [[0.2, 0], [0.2, 0.035], [0.06, 0.09], [0.05, 0.4], [0.12, 0.49]], holz, { seg: 10 });
  F.rbox(tx, 0.48, tz, 0.6, 0.07, 0.6, 0.03, holz);
  const n = lod ? 4 : 8;
  const q = 0.5 / n;
  F.box(tx, 0.545, tz, 0.52, 0.012, 0.52, PAL.walnut);
  for (let i = 0; i < n; i++) for (let j = i % 2; j < n; j += 2) F.box(tx - 0.25 + (i + 0.5) * q, 0.555, tz - 0.25 + (j + 0.5) * q, q, 0.008, q, PAL.chalk);
  const feld = (i, j) => [tx - 0.25 + (i + 0.5) * 0.0625, tz - 0.25 + (j + 0.5) * 0.0625];
  const figur = (i, j, h, farbe, art) => {
    const [x, z] = feld(i, j);
    if (lod) return void F.cyl(x, 0.56, z, 0.026, 0.012, h, farbe, { seg: 4 });
    F.lathe(x, 0.562, z, [[0.027, 0], [0.024, 0.016], [0.01, 0.034], [0.018, h * 0.75]], farbe, { seg: 6 });
    F.ball(x, 0.562 + h * 0.85, z, h * 0.17 + 0.004, farbe, klein);
    if (art) {
      F.box(x, 0.562 + h, z, 0.01, 0.034, 0.01, farbe);
      F.box(x, 0.562 + h + 0.014, z, 0.028, 0.009, 0.009, farbe);
    }
  };
  for (const [i, j, h, f, a] of [[0, 1, 0.17, weiss, 1], [0, 3, 0.15, weiss], [1, 2, 0.1, weiss], [1, 5, 0.1, weiss], [3, 4, 0.1, weiss], [7, 4, 0.17, tinte, 1], [7, 6, 0.15, tinte], [6, 2, 0.1, tinte], [6, 5, 0.1, tinte], [4, 4, 0.1, tinte]]) figur(i, j, h, f, a);
  // das Mikrofon am Tischbein, denn das Kamel spricht
  rohr(F, [[tx + 0.02, 0.5, tz - 0.28], [tx + 0.05, 0.75, tz - 0.29], [tx + 0.05, 0.96, tz - 0.27], [tx - 0.01, 1.03, tz - 0.22]], 0.013, chrom, 5);
  F.rod([tx + 0.01, 1.02, tz - 0.23], [tx - 0.06, 1.075, tz - 0.17], 0.024, tinte, { r1: 0.034, seg: 7, caps: true });
  F.ball(tx - 0.08, 1.092, tz - 0.155, 0.055, blau, rund);
  return { w: 1.72, d: 1.0, h: 1.46, fleck: [1.6, 0.9] };
}

// Hanau. Vor lauter Hunger wandert das Mikrofon in andere Hände, hier gleich ins Brötchen.
function wurstmikro({ F, lod }) {
  F.rbox(-0.16, 0, 0.0, 1.16, 0.52, 0.6, 0.04, weiss);
  // der Tresen ist rot-weiß gestreift
  for (let i = 0; i < 4; i++) F.box(-0.585 + i * 0.283, 0.02, 0.301, 0.142, 0.47, 0.012, rot);
  F.rbox(-0.16, 0.5, 0, 1.26, 0.07, 0.72, 0.03, hellholz);
  // Pappteller mit Riffelrand
  F.lathe(-0.17, 0.57, 0.02, [[0.34, 0], [0.5, 0.035], [0.49, 0.042], [0.33, 0.012]], PAL.chalk, { seg: lod ? 10 : 24, sz: 0.62, bottom: true });
  // das Brötchen: untere Hälfte, Salat, Mikrofon, obere Hälfte
  const kruste = PAL.kuerbis[1];
  F.ball(-0.17, 0.66, 0.02, 0.36, kruste, { ...rund, sy: 0.26, sz: 0.52 });
  rohr(F, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => !lod || i % 2 === 0).map((i) => [-0.52 + i * 0.07, 0.715 + (i % 2 ? 0.02 : -0.012), 0.165]), 0.026, gruen, 5);
  F.rod([-0.62, 0.765, 0.06], [0.2, 0.765, 0.06], 0.062, tinte, { r1: 0.075, seg: lod ? 7 : 14, caps: true });
  F.rod([0.16, 0.765, 0.06], [0.235, 0.765, 0.06], 0.092, chrom, { seg: lod ? 7 : 14, caps: true });
  F.ball(0.3, 0.765, 0.06, 0.125, PAL.steel, { ...rund, sx: 0.95 });
  if (!lod) for (let i = -2; i <= 2; i++) {
    const w = i * 0.42;
    F.bau.xf([0.3, 0.765, 0.06], [0, 0, 0], 1, () => {
      ring(F, 0, 0, 0.127 * Math.sin(w), 0.127 * Math.cos(w) * 0.96, 0.005, PAL.darkMetal);
    });
  }
  F.rod([-0.45, 0.768, 0.122], [-0.36, 0.768, 0.124], 0.013, rot, stab);
  F.ball(-0.17, 0.84, -0.005, 0.35, kruste, { ...rund, sy: 0.42, sz: 0.52, lat: [-0.5, 1.571] });
  if (!lod) for (const x of [-0.32, -0.17, -0.02]) rohr(F, [[x - 0.05, 0.957 - Math.abs(x + 0.17) * 0.16, 0.06], [x, 0.985 - Math.abs(x + 0.17) * 0.1, 0.0], [x + 0.05, 0.965 - Math.abs(x + 0.17) * 0.16, -0.06]], (t) => 0.006 + 0.012 * Math.sin(t * Math.PI), PAL.haze, 5);
  // im Ständer steckt dafür die Wurst
  const [sx, sz] = [0.62, 0.12];
  F.lathe(sx, 0, sz, [[0.2, 0], [0.2, 0.03], [0.05, 0.06]], tinte, { seg: lod ? 8 : 16 });
  F.cyl(sx, 0.05, sz, 0.018, 0.018, 1.13, chrom, { seg: 6 });
  F.cyl(sx, 0.62, sz, 0.032, 0.032, 0.1, tinte, { seg: 8 });
  F.rod([sx + 0.028, 1.105, sz - 0.05], [sx - 0.02, 1.2, sz + 0.035], 0.092, tinte, { r1: 0.097, seg: lod ? 7 : 14, caps: true });
  // schräg wie ein Mikrofon, mit Senf darauf
  rohr(F, [[sx + 0.09, 1.02, sz - 0.12], [sx - 0.01, 1.18, sz + 0.02], [sx - 0.1, 1.36, sz + 0.14], [sx - 0.14, 1.55, sz + 0.2]], (t) => 0.076 - 0.02 * (2 * t - 1) ** 4, PAL.brick, 8);
  F.ball(sx - 0.147, 1.578, sz + 0.207, 0.05, PAL.brick, rund);
  F.ball(sx - 0.152, 1.625, sz + 0.216, 0.02, PAL.rust, klein);
  F.ball(sx + 0.105, 0.985, sz - 0.142, 0.024, PAL.rust, klein);
  const senfzug = [0, 1, 2, 3, 4, 5, 6].filter((i) => !lod || i % 2 === 0).map((i) => {
    const t = i / 6;
    return [sx - 0.045 - 0.1 * t + (i % 2 ? 0.045 : -0.035), 1.27 + 0.27 * t, sz + 0.145 + 0.125 * t];
  });
  rohr(F, senfzug, 0.017, PAL.signYellow, 5);
  // Kabel: Es hängt an der Wurst
  rohr(F, [[sx + 0.11, 0.97, sz - 0.15], [sx + 0.13, 0.7, sz - 0.2], [sx + 0.1, 0.2, sz - 0.2], [sx + 0.03, 0.025, sz - 0.26], [sx - 0.2, 0.02, sz - 0.42]], 0.012, tinte, 4);
  // Konfetti vom Umzug
  if (!lod) for (const [x, z, c] of [[-0.62, 0.42, blau], [-0.4, 0.48, senf], [-0.12, 0.43, rot], [0.1, 0.5, gruen], [0.32, 0.42, PAL.blossom[0]], [0.3, 0.2, senf], [-0.7, 0.2, gruen], [0.46, 0.5, blau]]) F.cyl(x, 0, z, 0.026, 0.026, 0.006, c, { seg: 7 });
  return { w: 1.66, d: 1.1, h: 1.7, fleck: [1.5, 0.9] };
}

// Nürburg. Umziehen geht man daheim, und daheim ist im Zelt: Fußmatte, Hausschuhe, Briefkasten.
function zeltzuhause({ F, L, lod }) {
  const [b, h, z0, z1] = [0.6, 1.14, -0.55, 0.32];
  // Boden, zwei Seiten aus Bahnen, die leicht durchhängen
  F.rbox(-0.1, 0, (z0 + z1) / 2 + 0.01, 2 * b + 0.04, 0.03, z1 - z0 - 0.02, 0.02, PAL.fir);
  const n = lod ? 3 : 7;
  const m = lod ? 2 : 6;
  const p = (s, i, j) => {
    const t = j / m;
    const u = i / n;
    const haeng = 0.045 * Math.sin(Math.PI * t) + 0.02 * Math.sin(Math.PI * u);
    return [-0.1 + s * (b * (1 - t) - haeng * 0.9), 0.02 + (h - 0.02) * t - 0.03 * Math.sin(Math.PI * u) * t, z0 + (z1 - z0) * u];
  };
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) vier(F, p(s, i, j), p(s, i + 1, j), p(s, i + 1, j + 1), p(s, i, j + 1), i % 2 ? PAL.kuerbis[1] : PAL.orange);
  // Rückwand
  for (let j = 0; j < m; j++) vier(F, p(-1, 0, j), p(1, 0, j), p(1, 0, j + 1), p(-1, 0, j + 1), PAL.orange);
  // Stangen und Firstkugel
  F.rod([-0.1, 0.01, z1 - 0.03], [-0.1, h + 0.05, z1 - 0.03], 0.02, hellholz, stab);
  F.ball(-0.1, h + 0.06, z1 - 0.03, 0.035, senf, klein);
  // aufgerollte Klappen links und rechts
  for (const s of [-1, 1]) {
    rohr(F, [[-0.1 + s * 0.04, h - 0.03, z1 + 0.015], [-0.1 + s * 0.27, 0.62, z1 + 0.03], [-0.1 + s * 0.5, 0.12, z1 + 0.03], [-0.1 + s * 0.565, 0.032, z1 + 0.02]], (t) => 0.03 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.1)), PAL.chalk, 7);
    F.rod([-0.1 + s * 0.285, 0.6, z1 - 0.01], [-0.1 + s * 0.255, 0.65, z1 + 0.075], 0.014, rot, stab);
  }
  // drinnen Schlafsack, Kissen und die Lampe am First
  rohr(F, [[-0.28, 0.13, -0.42], [-0.28, 0.13, -0.1], [-0.28, 0.11, 0.16]], (t) => 0.1 - 0.02 * t, blau, 7);
  F.rbox(-0.28, 0.17, -0.4, 0.26, 0.09, 0.16, 0.05, weiss);
  F.rod([-0.1, h - 0.07, -0.1], [-0.1, 0.85, -0.1], 0.005, tinte, stab);
  F.cyl(-0.1, 0.83, -0.1, 0.06, 0.03, 0.05, tinte, { seg: 8 });
  L.ball(-0.1, 0.785, -0.1, 0.06, PAL.brass, { ...rund, flat: true });
  // Heringe und Schnüre
  for (const s of [-1, 1]) {
    const [x, z] = [-0.1 + s * 0.68, 0.46];
    if (s < 0) F.rod([-0.1, h + 0.0, z1 - 0.03], [x, 0.05, z], 0.006, PAL.chalk, { seg: 4, caps: true });
    if (s < 0) F.rod([x + 0.02, 0.09, z], [x - 0.012, 0.012, z + 0.02], 0.014, chrom, stab);
  }
  // Fußmatte mit Herz, darauf die Hausschuhe
  F.rbox(-0.1, 0, 0.55, 0.72, 0.03, 0.36, 0.02, PAL.timber);
  F.rbox(-0.1, 0.02, 0.55, 0.64, 0.018, 0.29, 0.01, PAL.hay);
  for (const s of [-1, 1]) {
    F.bau.xf([-0.1 + s * 0.12 - 0.09, 0.036, 0.55], [0, s * -0.1, 0], 1, () => {
      F.rbox(0, 0, 0, 0.13, 0.028, 0.28, 0.06, weiss);
      F.rbox(0, 0.024, -0.03, 0.1, 0.012, 0.19, 0.045, PAL.chalk);
      // Karopantoffel: Kappe mit Umschlag, hinten offen
      F.ball(0, 0.026, 0.035, 0.066, blau, { ...rund, sy: 0.85, sz: 1.6, lat: [-0.1, 1.571] });
      F.ball(0, 0.05, -0.05, 0.05, PAL.chalk, { ...rund, sy: 0.55, sz: 1.0 });
      F.ball(0, 0.056, -0.075, 0.042, PAL.walnut, { ...rund, sy: 0.55, sz: 1.1 });
    });
  }
  // ein Herz auf der freien Seite der Matte
  F.bau.xf([0.13, 0.04, 0.55], [-Math.PI / 2, 0, 0], 1, () => {
    F.extrude([[0, -0.07], [0.07, 0.0], [0.075, 0.04], [0.04, 0.065], [0, 0.035], [-0.04, 0.065], [-0.075, 0.04], [-0.07, 0.0]], -0.004, 0.006, rot);
  });
  // der Briefkasten
  F.cyl(0.62, 0, 0.36, 0.03, 0.03, 0.72, hellholz, { seg: 6 });
  F.rbox(0.62, 0.7, 0.34, 0.24, 0.16, 0.36, 0.02, blau);
  F.bau.xf([0.62, 0.86, 0.34], [Math.PI / 2, 0, 0], 1, () => F.lathe(0, -0.18, 0, [[0.12, 0], [0.12, 0.36]], blau, { seg: lod ? 8 : 16, bottom: true }));
  F.box(0.62, 0.79, 0.522, 0.15, 0.022, 0.012, tinte);
  F.rod([0.745, 0.84, 0.36], [0.745, 1.075, 0.36], 0.011, chrom, stab);
  F.rbox(0.75, 0.99, 0.41, 0.018, 0.09, 0.11, 0.004, rot);
  // die Hausnummer: ein kleines Haus
  F.extrude([[0.57, 0.86], [0.67, 0.86], [0.67, 0.91], [0.69, 0.91], [0.62, 0.965], [0.55, 0.91], [0.57, 0.91]], 0.515, 0.53, weiss);
  return { w: 1.64, d: 1.48, h: 1.26, fleck: [1.5, 1.2] };
}

// Dettenheim. Die Plastikstühle dort sind „die originalen“, wahrscheinlich. Also gehört einer ins Museum.
function plastikstuhl({ F, L, lod }) {
  const w = weiss;
  // Sockel mit Stufe und Leuchtrand
  F.rbox(0, 0, -0.12, 1.0, 0.1, 0.86, 0.03, PAL.stone);
  F.rbox(0, 0.1, -0.12, 0.84, 0.16, 0.7, 0.03, PAL.chalk);
  L.box(0, 0.1, 0.236, 0.72, 0.02, 0.01, PAL.brass, schein);
  const y = 0.26;
  // vier Beine mit Winkelprofil, unten breiter gestellt
  for (const s of [-1, 1]) {
    F.rod([s * 0.3, y, 0.13], [s * 0.255, y + 0.36, 0.09], 0.034, w, { r1: 0.042, seg: 5, caps: true });
    F.rod([s * 0.29, y, -0.4], [s * 0.235, y + 0.36, -0.32], 0.034, w, { r1: 0.042, seg: 5, caps: true });
    // Armlehne in einem Zug aus dem Vorderbein
    rohr(F, [[s * 0.265, y + 0.34, 0.1], [s * 0.29, y + 0.5, 0.11], [s * 0.3, y + 0.565, 0.05], [s * 0.3, y + 0.58, -0.14], [s * 0.285, y + 0.6, -0.3], [s * 0.255, y + 0.66, -0.38]].filter((_, i) => !lod || i !== 3), 0.03, w, lod ? 4 : 6);
  }
  F.rbox(0, y + 0.33, -0.12, 0.56, 0.045, 0.5, 0.03, w);
  F.rbox(0, y + 0.29, 0.115, 0.5, 0.07, 0.03, 0.012, w);
  // gewölbte Lehne: Fächer aus Stegen, oben der runde Bogen
  const n = lod ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1;
    const oben = y + 0.93 - 0.09 * t * t;
    rohr(F, [[t * 0.17, y + 0.36, -0.35 + 0.02 * t * t], [t * 0.2, y + 0.62, -0.4 + 0.035 * t * t], [t * 0.22, oben, -0.46 + 0.05 * t * t]], lod ? 0.036 : 0.026, w, lod ? 4 : 5);
  }
  const bogen = [];
  for (let i = 0; i <= 8; i += lod ? 2 : 1) {
    const t = i / 4 - 1;
    bogen.push([t * 0.285, y + 0.95 - 0.12 * t * t - 0.12 * t ** 6, -0.465 + 0.06 * t * t]);
  }
  rohr(F, [[-0.26, y + 0.36, -0.33], [-0.285, y + 0.6, -0.375], ...bogen, [0.285, y + 0.6, -0.375], [0.26, y + 0.36, -0.33]], 0.034, w, lod ? 4 : 6);
  // Messingständer mit rotem Seil
  const pf = (x, z) => {
    F.lathe(x, 0, z, lod ? [[0.1, 0], [0.1, 0.02], [0.025, 0.05], [0.02, 0.66]] : [[0.1, 0], [0.1, 0.02], [0.03, 0.05], [0.02, 0.07], [0.02, 0.6], [0.036, 0.62], [0.036, 0.66]], PAL.brass, { seg: lod ? 6 : 12 });
    F.ball(x, 0.695, z, 0.042, PAL.brass, lod ? klein : rund);
  };
  for (const x of [-0.68, 0.68]) for (const z of [0.44, -0.44]) pf(x, z);
  const seil = (a, c, tief) => {
    const pp = [];
    const m = lod ? 4 : 6;
    for (let i = 0; i <= m; i++) { const t = i / m; pp.push([a[0] + (c[0] - a[0]) * t, 0.62 - tief * (1 - (2 * t - 1) ** 2), a[1] + (c[1] - a[1]) * t]); }
    rohr(F, pp, 0.026, rot, lod ? 4 : 7);
  };
  seil([-0.68, 0.44], [0.68, 0.44], 0.24);
  for (const s of [-1, 1]) seil([s * 0.68, 0.44], [s * 0.68, -0.44], 0.2);
  // das Schild mit Fragezeichen: ganz sicher ist es nicht
  F.bau.xf([0.44, 0.7, 0.24], [-0.35, 0, 0], 1, () => {
    F.rbox(0, -0.09, 0, 0.24, 0.18, 0.02, 0.01, PAL.brass);
    rohr(F, [[-0.04, 0.03, 0.014], [-0.03, 0.058, 0.014], [0.005, 0.066, 0.014], [0.036, 0.046, 0.014], [0.03, 0.014, 0.014], [0.002, -0.006, 0.014], [0, -0.03, 0.014]], 0.009, tinte, 4);
    F.ball(0, -0.058, 0.014, 0.012, tinte, klein);
  });
  F.rod([0.44, 0.08, 0.225], [0.44, 0.7, 0.228], 0.014, PAL.brass, stab);
  return { w: 1.6, d: 1.12, h: 1.3, fleck: [1.4, 1.0] };
}

// Freiburg. Der Automat hat die Pizza verschluckt: Sie klebt an der Rückwand, vorn kommt nur der leere Karton.
function pizzaautomat({ F, L, lod }) {
  const k = PAL.fir;
  // Gehäuse als Rahmen, damit man hineinsieht
  F.rbox(-0.12, 0, -0.44, 1.02, 1.62, 0.1, 0.03, k);
  for (const s of [-1, 1]) F.rbox(-0.12 + s * 0.46, 0, -0.1, 0.12, 1.62, 0.66, 0.03, k);
  F.rbox(-0.12, 1.5, -0.1, 1.04, 0.16, 0.7, 0.04, k);
  F.rbox(-0.12, 0.05, -0.1, 0.84, 0.36, 0.62, 0.02, PAL.fir);
  F.rbox(-0.12, 0.4, -0.1, 0.82, 0.03, 0.6, 0.01, chrom);
  // helles Innenleben
  for (const i of [-1, 0, 1]) L.box(-0.12 + i * 0.2633, 0.43, -0.385, 0.2633, 1.05, 0.012, PAL.haze, schein);
  L.box(-0.12, 1.47, -0.1, 0.7, 0.025, 0.12, weiss, { flat: true });
  // Markise und Pizzastück obenauf
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x = -0.12 - 0.52 + (i + 0.5) * (1.04 / n);
    const c = i % 2 ? weiss : rot;
    vier(F, [x - 0.074, 1.5, 0.38], [x + 0.0745, 1.5, 0.38], [x + 0.0745, 1.6, 0.255], [x - 0.074, 1.6, 0.255], c);
    if (!lod) F.rod([x, 1.503, 0.372], [x, 1.503, 0.386], 0.073, c, { seg: 12, caps: true });
  }
  // die Pizza an der Rückwand: unten schon weich, der Käse zieht nach
  const [px, py] = [-0.13, 1.03];
  const rand = [];
  const m = lod ? 10 : 22;
  for (let i = 0; i < m; i++) {
    const w = (i / m) * Math.PI * 2;
    const tief = Math.max(0, -Math.sin(w)) ** 1.5 * (0.09 + 0.05 * Math.sin(w * 5));
    rand.push([px + 0.29 * Math.cos(w), py + 0.29 * Math.sin(w) - tief]);
  }
  F.extrude(rand, -0.38, -0.335, PAL.kuerbis[1]);
  F.extrude(rand.map(([x, y]) => [px + (x - px) * 0.86, py + (y - py) * 0.86 + 0.0]), -0.34, -0.318, rot);
  F.extrude(rand.map(([x, y], i) => [px + (x - px) * (0.75 + 0.05 * Math.sin(i * 1.15)), py + (y - py) * (0.75 + 0.05 * Math.sin(i * 1.15))]), -0.32, -0.306, PAL.hay);
  if (!lod) {
    rohr(F, [...rand, rand[0]].map(([x, y]) => [x, y, -0.345]), 0.028, PAL.kuerbis[1], 5);
    for (const [x, y] of [[-0.12, 0.1], [0.1, 0.12], [0.02, -0.06], [-0.14, -0.08], [0.15, -0.05]]) F.rod([px + x, py + y, -0.31], [px + x, py + y, -0.296], 0.05, rot, { seg: 9, caps: true });
    for (const [x, y, w] of [[-0.02, 0.16, 0.5], [0.08, 0.02, 2.2], [-0.05, 0.01, 1.2], [0.03, -0.17, 0.2]]) F.ball(px + x, py + y, -0.3, 0.034, gruen, { ...klein, sx: 1 + 0.5 * Math.cos(w), sy: 1 + 0.4 * Math.sin(w), sz: 0.35 });
  }
  // Käsefäden und die Spur, auf der sie herunterrutscht
  for (const [x, a, c] of [[-0.24, 0.76, 0.6], [-0.12, 0.68, 0.5], [0.02, 0.74, 0.62]]) {
    F.rod([x, a, -0.35], [x, c, -0.355], 0.022, PAL.hay, { r1: 0.012, seg: 6, caps: true });
    F.ball(x, c - 0.01, -0.352, 0.024, PAL.hay, { ...klein, sy: 1.4 });
  }
  F.cyl(-0.12, 0.43, -0.32, 0.12, 0.09, 0.015, PAL.hay, { seg: lod ? 7 : 14 });
  // Ausgabeschacht, Tasten
  F.rbox(-0.2, 0.11, 0.215, 0.62, 0.17, 0.03, 0.01, tinte);
  F.rbox(0.23, 0.1, 0.215, 0.14, 0.24, 0.03, 0.01, chrom);
  if (!lod) for (let i = 0; i < 6; i++) L.box(0.2 + (i % 2) * 0.06, 0.13 + Math.floor(i / 2) * 0.065, 0.232, 0.035, 0.035, 0.012, i === 4 ? rot : PAL.brass, schein);
  // davor der leere Karton, Deckel auf
  const [kx, kz] = [0.42, 0.36];
  F.bau.at(kx, 0, kz, -0.35, () => {
    F.rbox(0, 0, 0, 0.6, 0.036, 0.5, 0.008, hellholz);
    for (const s of [-1, 1]) {
      F.box(s * 0.29, 0.015, 0, 0.018, 0.075, 0.485, hellholz);
      F.box(0, 0.015, s * 0.24, 0.56, 0.07, 0.018, hellholz);
    }
    F.disc(0, 0.04, 0, 0.17, PAL.earth, { seg: lod ? 8 : 18, up: true });
    // ein paar Krümel sind alles
    if (!lod) for (const [x, z] of [[-0.05, 0.05], [0.09, -0.04], [0.03, 0.12]]) F.ball(x, 0.046, z, 0.016, PAL.kuerbis[1], klein);
    F.bau.xf([0, 0.075, -0.25], [-0.32, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.6, 0.5, 0.02, 0.008, hellholz);
      // auf dem Deckel innen eine gemalte Pizza
      F.extrude([[-0.14, 0.34], [0.14, 0.34], [0, 0.1]], 0.008, 0.016, PAL.hay);
      F.rod([-0.15, 0.345, 0.012], [0.15, 0.345, 0.012], 0.025, PAL.kuerbis[1], { seg: 6, caps: true });
      if (!lod) for (const [x, y] of [[-0.05, 0.28], [0.05, 0.27], [0, 0.19]]) F.rod([x, y, 0.014], [x, y, 0.021], 0.025, rot, { seg: 8, caps: true });
    });
  });
  return { w: 1.7, d: 1.4, h: 1.68, fleck: [1.4, 1.2] };
}

// Riedlingen. Im Nachbarcamp stand ein Piratenschiff, und keiner wusste, wem es gehört. Hier kommt es auf dem Anhänger.
function campschiff({ F, L, lod }) {
  // Rumpf aus Planken, Querschnitte von hinten nach vorn: x, halbe Breite oben und unten, Reling, Kiel
  const spant = [
    [-0.74, 0.28, 0.2, 0.92, 0.27], [-0.46, 0.33, 0.25, 0.86, 0.22], [-0.44, 0.33, 0.25, 0.7, 0.22], [-0.1, 0.34, 0.26, 0.62, 0.21],
    [0.24, 0.31, 0.22, 0.63, 0.22], [0.5, 0.21, 0.12, 0.72, 0.27], [0.7, 0.03, 0.02, 0.86, 0.4],
  ];
  const reihen = lod ? 2 : 5;
  const pk = (i, s, j) => {
    const [x, bo, bu, ho, hu] = spant[i];
    const t = j / reihen;
    return [x, hu + (ho - hu) * t, s * (bu + (bo - bu) * Math.sin(t * Math.PI * 0.5))];
  };
  const planke = (j) => (j === reihen - 1 ? rot : j % 2 ? holz : PAL.wood);
  for (let i = 0; i < spant.length - 1; i++) {
    for (const s of [-1, 1]) for (let j = 0; j < reihen; j++) vier(F, pk(i, s, j), pk(i + 1, s, j), pk(i + 1, s, j + 1), pk(i, s, j + 1), planke(j));
    vier(F, pk(i, -1, 0), pk(i + 1, -1, 0), pk(i + 1, 1, 0), pk(i, 1, 0), holz);
    // Deck, eine Handbreit unter der Reling
    const deck = (k, s) => [spant[k][0], spant[k][3] - 0.09, s * spant[k][1] * 0.97];
    vier(F, deck(i, -1), deck(i + 1, -1), deck(i + 1, 1), deck(i, 1), hellholz);
  }
  for (let j = 0; j < reihen; j++) vier(F, pk(0, -1, j), pk(0, 1, j), pk(0, 1, j + 1), pk(0, -1, j + 1), planke(j));
  // Handlauf und Kiel
  for (const s of [-1, 1]) {
    rohr(F, [[-0.75, 0.93, s * 0.28], [-0.47, 0.87, s * 0.335]], 0.022, senf, 5);
    rohr(F, [[-0.45, 0.71, s * 0.335], [-0.1, 0.63, s * 0.345], [0.24, 0.64, s * 0.315], [0.5, 0.73, s * 0.215], [0.71, 0.875, s * 0.02]], 0.022, senf, 5);
    // Bullaugen, aus denen es warm leuchtet
    for (const [x, z] of [[-0.27, 0.327], [0.03, 0.325], [0.31, 0.283]]) {
      const w = x > 0.2 ? 0.3 : 0;
      F.bau.xf([x, 0.47, s * z], [0, s > 0 ? w : Math.PI - w, 0], 1, () => {
        if (!lod) F.rod([0, 0, -0.03], [0, 0, 0.012], 0.062, PAL.brass, { seg: 14, caps: true });
        L.rod([0, 0, -0.03], [0, 0, 0.02], lod ? 0.055 : 0.043, PAL.brass, { seg: lod ? 6 : 14, caps: true, ...schein });
      });
    }
  }
  rohr(F, [[0.6, 0.8, 0], [0.76, 0.93, 0], [0.84, 0.97, 0]], (t) => 0.034 - 0.016 * t, holz, 5);
  // Heckfenster
  L.box(-0.747, 0.62, 0, 0.012, 0.14, 0.26, PAL.brass, schein);
  if (!lod) for (const z of [-0.07, 0.07]) F.box(-0.752, 0.62, z, 0.012, 0.14, 0.016, PAL.timber);
  // Steuerrad auf dem Achterdeck
  if (!lod) F.bau.xf([-0.5, 1.0, 0], [0, Math.PI / 2, 0], 1, () => {
    ring(F, 0, 0, 0, 0.1, 0.012, holz);
    for (let i = 0; i < 4; i++) {
      const w = (i * Math.PI) / 4;
      F.rod([-0.14 * Math.cos(w), -0.14 * Math.sin(w), 0], [0.14 * Math.cos(w), 0.14 * Math.sin(w), 0], 0.009, holz, stab);
    }
  });
  F.rod([-0.51, 0.76, 0], [-0.51, 1.0, 0], 0.022, holz, stab);
  // Mast mit Rah und geblähtem Segel
  const mx = 0.02;
  F.cyl(mx, 0.5, 0, 0.035, 0.024, 1.34, holz, { seg: 7 });
  F.bau.xf([mx, 0, 0], [0, -0.95, 0], 1, () => {
    F.rod([0.03, 1.5, -0.38], [0.03, 1.5, 0.38], 0.02, holz, stab);
    F.rod([0.03, 0.88, -0.4], [0.03, 0.88, 0.4], 0.018, holz, stab);
    const n = lod ? 3 : 8;
    const punkt = (i, j) => {
      const u = i / n;
      const t = j / 4;
      return [0.05 + 0.17 * Math.sin(Math.PI * u) ** 0.7 * Math.sin(Math.PI * (0.08 + 0.84 * t)), 0.89 + 0.6 * t, (u - 0.5) * (0.76 - 0.06 * t)];
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) vier(F, punkt(i, j), punkt(i + 1, j), punkt(i + 1, j + 1), punkt(i, j + 1), i % 2 ? rot : PAL.chalk);
  });
  // schwarze Flagge, darauf ein Zelt über gekreuzten Heringen
  F.extrude([[mx + 0.02, 1.62], [mx + 0.02, 1.85], [mx - 0.16, 1.865], [mx - 0.38, 1.84], [mx - 0.37, 1.73], [mx - 0.39, 1.62], [mx - 0.17, 1.605]], -0.012, 0.012, tinte);
  for (const s of [-1, 1]) {
    F.bau.xf([mx - 0.18, 1.735, 0], [0, s > 0 ? 0 : Math.PI, 0], 1, () => {
      F.extrude([[-0.075, -0.01], [-0.02, -0.01], [0, 0.04], [0.02, -0.01], [0.075, -0.01], [0, 0.09]], 0.01, 0.02, weiss);
      for (const q of [-1, 1]) F.rod([-0.07 * q, -0.08, 0.014], [0.07 * q, -0.03, 0.014], 0.009, weiss, stab);
    });
  }
  // Lichterkette vom Heck über den Mast zum Bug
  const kette = (a, c, tief, m) => {
    const pp = [];
    for (let i = 0; i <= m; i++) { const t = i / m; pp.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - tief * Math.sin(Math.PI * t), 0]); }
    rohr(F, pp, 0.006, tinte, lod ? 3 : 4);
    pp.slice(1, -1).forEach(([x, y, z], i) => L.ball(x, y - 0.03, z, 0.024, [PAL.brass, PAL.orange, PAL.skyTop, PAL.blossom[0]][i % 4], { ...klein, flat: true }));
  };
  kette([mx, 1.58], [-0.73, 0.96], 0.1, lod ? 4 : 6);
  kette([mx + 0.03, 1.53], [0.82, 0.98], 0.03, lod ? 4 : 6);
  // der Anhänger: Rahmen, Räder, Deichsel mit Stützrad
  F.rbox(-0.08, 0.17, 0, 0.96, 0.06, 0.42, 0.015, PAL.darkMetal);
  for (const s of [-1, 1]) for (const x of [-0.27, 0.05]) {
    F.rod([x, 0.15, s * 0.25], [x, 0.15, s * 0.37], 0.15, tinte, { seg: lod ? 8 : 18, caps: true });
    F.rod([x, 0.15, s * 0.36], [x, 0.15, s * 0.378], 0.085, chrom, { seg: lod ? 6 : 14, caps: true });
    if (!lod) F.rod([x, 0.15, s * 0.37], [x, 0.15, s * 0.39], 0.03, rot, { seg: 6, caps: true });
  }
  F.rod([0.38, 0.2, 0], [0.8, 0.2, 0], 0.026, PAL.darkMetal, stab);
  F.ball(0.81, 0.2, 0, 0.038, chrom, klein);
  F.rod([0.66, 0.055, 0], [0.66, 0.34, 0], 0.018, chrom, stab);
  F.rod([0.66, 0.055, -0.03], [0.66, 0.055, 0.03], 0.055, tinte, { seg: 9, caps: true });
  return { w: 1.72, d: 0.86, h: 1.9, fleck: [1.4, 0.8] };
}

// Bad Hersfeld. Mit dem Lebkuchenherz durchs Gedränge, der Ruf dazu: Vorsicht, heiß! Heiß ist daran nichts.
function heissesherz({ F, L, lod }) {
  // Umriss des Herzens, Mitte bei [0, y0]
  const n = lod ? 14 : 40;
  const herz = (r, y0) => {
    const p = [];
    for (let i = 0; i < n; i++) {
      const w = (i / n) * Math.PI * 2;
      p.push([r * 0.0625 * 16 * Math.sin(w) ** 3, y0 + r * 0.0625 * (13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w))]);
    }
    return p.reverse();
  };
  const y0 = 0.86;
  F.extrude(herz(0.6, y0), -0.09, 0.03, PAL.walnut);
  F.extrude(herz(0.585, y0), 0.02, 0.05, holz);
  // Zuckerguss: gewellte Borte, innen Herz und Tupfen
  const borte = herz(0.52, y0).map(([x, y]) => [x, y, 0.055]);
  if (lod) rohr(F, [...borte, borte[0]], 0.03, weiss, 4);
  else {
    // Tupfen in gleichem Abstand, auch wo die Punkte des Umrisses eng liegen
    let rest = 0;
    let k = 0;
    borte.forEach(([x, y, z], i) => {
      const [u, v] = borte[(i + 1) % n];
      const lang = Math.hypot(u - x, v - y);
      for (; rest < lang; rest += 0.083) F.ball(x + ((u - x) * rest) / lang, y + ((v - y) * rest) / lang, z, k % 2 ? 0.037 : 0.03, k++ % 4 === 1 ? PAL.blossom[0] : weiss, { ws: 6, hs: 4, sz: 0.7 });
      rest -= lang;
    });
  }
  // aufgemalte Flamme statt Schrift
  F.extrude([[-0.13, -0.19], [0, -0.24], [0.13, -0.19], [0.18, -0.06], [0.15, 0.06], [0.09, 0.0], [0.06, 0.13], [-0.02, 0.27], [-0.05, 0.1], [-0.11, 0.03], [-0.17, 0.09], [-0.18, -0.06]].map(([x, y]) => [x * 1.05, y0 - 0.02 + y * 1.05]), 0.04, 0.062, rot);
  F.extrude([[-0.07, -0.17], [0, -0.2], [0.07, -0.17], [0.09, -0.08], [0.03, 0.0], [-0.01, 0.1], [-0.05, 0.0], [-0.09, -0.08]].map(([x, y]) => [x * 1.05, y0 - 0.02 + y * 1.05]), 0.055, 0.074, PAL.signYellow);
  // rotes Band zum Umhängen
  for (const s of [-1, 1]) {
    F.rod([s * 0.3, 1.3, -0.03], [s * 0.3, 1.3, 0.056], 0.035, weiss, { seg: 8, caps: true });
    rohr(F, [[s * 0.3, 1.3, -0.03], [s * 0.26, 1.47, -0.05], [s * 0.13, 1.6, -0.06], [0, 1.64, -0.06]], 0.017, rot, 5);
  }
  F.ball(0, 1.64, -0.055, 0.035, rot, klein);
  for (const s of [-1, 1]) F.ball(s * 0.06, 1.66, -0.055, 0.05, rot, { ...klein, sy: 0.7, sz: 0.5 });
  // zwei Ofenhandschuhe halten es an den Seiten
  for (const s of [-1, 1]) {
    F.bau.xf([s * 0.6, 0.76, 0.02], [0, 0, s * 0.42], 1, () => {
      F.ball(0, 0.03, 0, 0.13, blau, { ...rund, sx: 0.82, sy: 1.35, sz: 0.85 });
      F.ball(s * -0.09, 0.05, 0.085, 0.056, blau, { ...rund, sx: 1.3, sy: 0.9 });
      F.lathe(0, -0.26, 0, [[0.1, 0], [0.12, 0.02], [0.115, 0.12]], blau, { seg: lod ? 7 : 14, bottom: true });
      F.lathe(0, -0.275, 0, [[0.127, 0], [0.13, 0.05]], senf, { seg: lod ? 7 : 14, bottom: true });
      if (!lod) for (const [x, y] of [[0, 0.12], [-0.05, 0.0], [0.05, -0.02]]) F.ball(x, y, 0.105, 0.017, weiss, klein);
    });
    // Holzständer für die Handschuhe
    F.rod([s * 0.52, 0.02, -0.02], [s * 0.7, 0.53, 0.01], 0.035, hellholz, stab);
  }
  F.rbox(0, 0, -0.02, 1.24, 0.07, 0.5, 0.03, hellholz);
  F.rod([0, 0.05, -0.04], [0, 0.4, -0.04], 0.045, hellholz, { seg: 7 });
  // Warndreieck davor, darüber steigt Dampf auf
  F.bau.xf([0.3, 0.075, 0.18], [-0.12, -0.1, 0], 1, () => {
    F.extrude([[-0.17, 0], [0.17, 0], [0, 0.29]], -0.012, 0.012, rot);
    F.extrude([[-0.115, 0.032], [0.115, 0.032], [0, 0.225]], 0.01, 0.02, weiss);
    // drei Wellen über einem Strich: heiße Oberfläche
    F.box(0, 0.045, 0.022, 0.14, 0.014, 0.008, tinte);
    if (!lod) for (const q of [-1, 0, 1]) rohr(F, [0, 1, 2, 3].map((i) => [q * 0.042 + (i % 2 ? 0.009 : -0.009), 0.073 + i * (q ? 0.013 : 0.027), 0.022]), 0.007, tinte, 4);
  });
  for (const s of [-1, 1]) rohr(F, [0, 1, 2, 3, 4, 5, 6].filter((i) => !lod || i % 2 === 0).map((i) => [s * 0.45 + 0.035 * Math.sin(i * 1.7), 1.22 + i * 0.06, -0.03]), (t) => 0.026 - 0.016 * t, PAL.chalk, 5);
  L.box(0, 0.072, 0.226, 1.1, 0.014, 0.01, PAL.brass, schein);
  return { w: 1.68, d: 0.7, h: 1.76, fleck: [1.3, 0.6] };
}

// Bad Homburg. Der Stream läuft auf dem Fernseher im Schaufenster, die Kamera filmt ihn, und so geht es immer weiter.
function fernsehtunnel(b) {
  const { F, L, lod } = b;
  // Fernsehtisch
  F.rbox(-0.08, 0.1, -0.26, 1.36, 0.07, 0.46, 0.02, hellholz);
  F.rbox(-0.08, 0.36, -0.26, 1.36, 0.05, 0.46, 0.02, hellholz);
  for (const x of [-0.72, 0.56]) F.rbox(x, 0, -0.26, 0.07, 0.39, 0.44, 0.02, hellholz);
  F.rbox(-0.08, 0.17, -0.28, 0.5, 0.09, 0.3, 0.02, tinte);
  L.box(0.08, 0.2, -0.127, 0.05, 0.02, 0.01, gruen, schein);
  // der Fernseher auf zwei Füßen, im Bild wieder derselbe Fernseher
  for (const x of [-0.4, 0.24]) F.rbox(x, 0.4, -0.26, 0.05, 0.08, 0.26, 0.015, tinte);
  const farben = [PAL.skyTop, PAL.wall[5], PAL.wall[1], PAL.skyHorizon];
  const bild = (stufe) => {
    // Koordinaten: Bildmitte im Ursprung, Schirm 1.2 breit
    F.rbox(0, -0.39, 0, 1.3, 0.78, 0.06, 0.03, stufe % 2 ? PAL.darkMetal : tinte);
    L.box(0, -0.335, 0.028, 1.2, 0.67, 0.008, farben[stufe], schein);
    if (stufe > 2) { F.ball(-0.08, 0, 0.034, 0.2, senf, { ...rund, sz: 0.2 }); return; }
    // Chat rechts am Rand: Zeilen mit bunten Namen
    F.box(0.45, -0.31, 0.0335, 0.28, 0.62, 0.006, PAL.marine);
    const z = lod ? 4 : 8;
    for (let i = 0; i < z; i++) {
      const y = -0.275 + i * (0.56 / z);
      F.box(0.36, y, 0.038, 0.06, 0.03, 0.006, [rot, senf, gruen, blau][i % 4]);
      F.box(0.485, y, 0.038, 0.15 - ((i * 3) % 4) * 0.022, 0.026, 0.006, weiss);
    }
    // im Bild steht wieder ein Fernseher
    F.box(-0.15, -0.3, 0.034, 0.78, 0.07, 0.006, PAL.wood);
    b.xf([-0.15, 0.05, 0.04], [0, 0, 0], 0.6, () => bild(stufe + 1));
  };
  b.xf([-0.08, 0.86, -0.26], [0, 0, 0], 1, () => bild(0));
  // das Handy auf dem Stativ, das filmt
  const [hx, hz] = [0.66, 0.36];
  for (let i = 0; i < 3; i++) {
    const w = i * 2.094 + 0.5;
    F.rod([hx, 0.5, hz], [hx + 0.17 * Math.cos(w), 0.016, hz + 0.17 * Math.sin(w)], 0.016, tinte, stab);
  }
  F.cyl(hx, 0.46, hz, 0.022, 0.022, 0.2, chrom, { seg: 6 });
  b.xf([hx, 0.79, hz], [0.04, -0.62, 0], 1, () => {
    F.rbox(0, -0.09, 0, 0.36, 0.19, 0.03, 0.02, tinte);
    F.box(0, -0.115, 0, 0.09, 0.03, 0.05, chrom);
    // auf dem Handyschirm: noch einmal der Fernseher
    L.box(0, -0.075, 0.017, 0.32, 0.16, 0.006, PAL.skyTop, schein);
    F.box(-0.03, -0.05, 0.021, 0.2, 0.115, 0.006, tinte);
    L.box(-0.03, -0.04, 0.025, 0.17, 0.095, 0.005, PAL.kuerbis[1], schein);
    F.rod([-0.12, 0.05, -0.014], [-0.12, 0.05, -0.028], 0.028, chrom, { seg: 8, caps: true });
  });
  return { w: 1.7, d: 1.2, h: 1.3, fleck: [1.4, 1.0] };
}

// Rust. Im Gruselirrgarten geht der Kettensäge der Sprit aus: „Problemmotor“.
function problemmotor(b) {
  const { F, L, lod } = b;
  // Hauklotz mit Rinde und Jahresringen
  F.lathe(-0.12, 0, -0.08, [[0.47, 0], [0.42, 0.07], [0.39, 0.22], [0.4, 0.44], [0.385, 0.47]], holz, { seg: lod ? 9 : 22 });
  F.cyl(-0.12, 0.465, -0.08, 0.365, 0.365, 0.012, hellholz, { seg: lod ? 9 : 22 });
  if (!lod) {
    for (const r of [0.12, 0.21, 0.3]) b.xf([-0.12, 0.478, -0.08], [Math.PI / 2, 0, 0], 1, () => ring(F, 0, 0, 0, r, 0.004, PAL.earth));
    for (let i = 0; i < 9; i++) {
      const w = i * 0.7 + 0.2;
      F.rod([-0.12 + 0.44 * Math.sin(w), 0.03, -0.08 + 0.44 * Math.cos(w)], [-0.12 + 0.392 * Math.sin(w + 0.06), 0.43, -0.08 + 0.392 * Math.cos(w + 0.06)], 0.018, PAL.timber, stab);
    }
  }
  // die Säge liegt auf dem Klotz, das Schwert ragt nach rechts
  b.xf([-0.2, 0.66, 0.0], [0, -0.16, 0.05], 1, () => {
    F.rbox(-0.14, -0.17, 0, 0.5, 0.3, 0.27, 0.06, blau);
    F.rbox(-0.16, 0.1, 0, 0.36, 0.1, 0.23, 0.05, senf);
    F.rbox(0.13, -0.13, 0.03, 0.1, 0.22, 0.27, 0.03, tinte);
    // Seilzug mit Kühlrippen
    F.rod([-0.16, -0.02, 0.13], [-0.16, -0.02, 0.165], 0.115, tinte, { seg: lod ? 8 : 18, caps: true });
    if (!lod) for (let i = 0; i < 6; i++) {
      const w = (i * Math.PI) / 3;
      F.rod([-0.16 + 0.04 * Math.cos(w), -0.02 + 0.04 * Math.sin(w), 0.167], [-0.16 + 0.095 * Math.cos(w), -0.02 + 0.095 * Math.sin(w), 0.167], 0.009, chrom, stab);
    }
    F.rbox(0.0, 0.01, 0.142, 0.09, 0.035, 0.03, 0.01, rot);
    // Griffe: Bügel vorn, Handgriff hinten
    rohr(F, [[0.09, -0.1, 0.17], [0.06, 0.08, 0.18], [0.02, 0.26, 0.15], [0.02, 0.3, 0.02], [0.02, 0.26, -0.12], [0.05, 0.02, -0.15]], 0.026, tinte, 6);
    rohr(F, [[-0.32, 0.07, 0], [-0.46, 0.09, 0], [-0.54, 0.0, 0], [-0.5, -0.12, 0], [-0.36, -0.13, 0]], 0.03, tinte, 6);
    F.rbox(0.13, 0.12, 0, 0.03, 0.2, 0.2, 0.012, tinte);
    // Schwert mit Kette
    F.extrude([[0.14, -0.085], [0.88, -0.085], [0.95, -0.055], [0.975, 0.0], [0.95, 0.055], [0.88, 0.085], [0.14, 0.085]], -0.014, 0.014, chrom);
    if (!lod) {
      F.extrude([[0.24, -0.02], [0.78, -0.02], [0.8, 0], [0.78, 0.02], [0.24, 0.02]], -0.019, 0.019, PAL.darkMetal);
      const zahn = [];
      for (let i = 0; i <= 11; i++) zahn.push([0.2 + i * 0.062, 0.092, 0]);
      for (let i = 1; i < 6; i++) { const w = Math.PI / 2 - (i * Math.PI) / 6; zahn.push([0.885 + 0.095 * Math.cos(w), 0.092 * Math.sin(w), 0]); }
      for (let i = 11; i >= 0; i--) zahn.push([0.2 + i * 0.062, -0.092, 0]);
      for (const [x, y, z] of zahn) F.box(x, y - 0.014, z, 0.036, 0.028, 0.042, tinte);
    } else F.extrude([[0.14, -0.1], [0.9, -0.1], [0.99, 0], [0.9, 0.1], [0.14, 0.1]], -0.009, 0.009, tinte);
    // Tankanzeige: leer
    F.rbox(-0.3, -0.13, 0.133, 0.1, 0.07, 0.02, 0.008, tinte);
    L.box(-0.332, -0.115, 0.146, 0.022, 0.04, 0.008, rot, schein);
  });
  // der Kürbis schaut betreten zur Seite
  const [kx, kz] = [0.56, 0.27];
  for (let i = 0; i < (lod ? 5 : 8); i++) {
    const w = (i / (lod ? 5 : 8)) * Math.PI * 2 + 0.2;
    F.ball(kx + 0.075 * Math.sin(w), 0.165, kz + 0.075 * Math.cos(w), 0.135, i % 2 ? PAL.kuerbis[0] : PAL.orange, { ...rund, sy: 1.22 });
  }
  rohr(F, [[kx, 0.31, kz], [kx + 0.01, 0.38, kz], [kx + 0.05, 0.42, kz + 0.01]], (t) => 0.032 - 0.012 * t, PAL.fir, 6);
  b.xf([kx, 0.17, kz + 0.02], [0, -0.25, 0], 1, () => {
    for (const s of [-1, 1]) L.extrude([[s * 0.03, 0.05], [s * 0.1, 0.03], [s * 0.095, 0.075], [s * 0.05, 0.09]], 0.16, 0.197, PAL.signYellow, schein);
    // schiefer Mund
    L.extrude([[-0.085, -0.05], [-0.045, -0.025], [0.0, -0.045], [0.045, -0.025], [0.09, -0.06], [0.04, -0.065], [0, -0.082], [-0.045, -0.062]], 0.16, 0.2, PAL.signYellow, schein);
  });
  // der Kanister: umgekippt, ein letzter Tropfen
  b.xf([-0.36, 0.115, 0.42], [0, 0.35, Math.PI / 2], 1, () => {
    F.rbox(0, -0.18, 0, 0.23, 0.36, 0.2, 0.035, rot);
    if (!lod) for (const s of [-1, 1]) F.rod([s * 0.07, -0.12, 0.101], [-s * 0.07, 0.12, 0.101], 0.011, PAL.brick, stab);
    rohr(F, [[-0.06, 0.16, 0], [-0.05, 0.235, 0], [0.02, 0.235, 0], [0.03, 0.17, 0]], 0.016, PAL.brick, 5);
    F.rod([0.075, 0.16, 0], [0.075, 0.24, 0], 0.03, tinte, { seg: 8, caps: true });
  });
  F.ball(-0.66, 0.012, 0.5, 0.05, PAL.water, { ...rund, sx: 1.3, sy: 0.24 });
  return { w: 1.7, d: 1.24, h: 1.1, fleck: [1.4, 1.0] };
}

// Prien. Motor an, Box im Boot, los geht es über den Chiemsee: Nur das Seil hängt noch am Poller.
function vergessenesseil(b) {
  const { F, L, lod } = b;
  // ein Stück See mit Wellenrand
  const m = lod ? 14 : 36;
  const see = (r, w0) => Array.from({ length: m }, (_, i) => {
    const w = (i / m) * Math.PI * 2;
    const q = r + 0.018 * Math.sin(w * 7 + w0);
    return [0.02 + 0.8 * q * Math.cos(w), 0.6 * q * Math.sin(w)];
  });
  b.xf([0, 0, 0], [-Math.PI / 2, 0, 0], 1, () => {
    F.extrude(see(1, 0), 0, 0.05, PAL.water);
    F.extrude(see(0.86, 1.5), 0.04, 0.062, PAL.awning[1]);
  });
  // Steg mit Poller links
  F.rbox(-0.68, 0.06, 0.0, 0.3, 0.26, 0.74, 0.02, holz);
  for (let i = 0; i < 6; i++) F.rbox(-0.67, 0.3, -0.31 + i * 0.124, 0.34, 0.05, 0.108, 0.012, hellholz);
  F.lathe(-0.68, 0.34, 0.14, [[0.085, 0], [0.065, 0.04], [0.06, 0.18], [0.09, 0.22], [0.085, 0.27], [0.03, 0.29]], tinte, { seg: lod ? 7 : 14 });
  for (let i = 0; i < (lod ? 1 : 3); i++) b.xf([-0.68, 0.42 + i * 0.034, 0.14], [Math.PI / 2, 0, 0], 1, () => ring(F, 0, 0, 0, 0.072, 0.019, PAL.hay));
  // das Boot steigt vorn schon hoch: Spanten von hinten nach vorn, x, halbe Breite, Reling, Kiel
  b.xf([0.15, 0.11, -0.03], [0, 0, 0.13], 1.12, () => {
    const spant = [[-0.44, 0.23, 0.29, 0.02], [-0.2, 0.26, 0.28, 0.0], [0.1, 0.25, 0.29, 0.0], [0.34, 0.17, 0.32, 0.05], [0.5, 0.07, 0.35, 0.13], [0.58, 0.006, 0.37, 0.22]];
    const stufen = lod ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 0.88, 1];
    const pk = (i, s, j) => { const [x, bo, ho, hu] = spant[i]; const t = stufen[j]; return [x, hu + (ho - hu) * t, s * bo * Math.min(1, 0.25 + 0.75 * Math.sqrt(t))]; };
    const farbe = (j) => (lod ? [rot, weiss] : [rot, rot, weiss, weiss, blau])[j];
    for (let i = 0; i < spant.length - 1; i++) {
      for (const s of [-1, 1]) for (let j = 0; j < stufen.length - 1; j++) vier(F, pk(i, s, j), pk(i + 1, s, j), pk(i + 1, s, j + 1), pk(i, s, j + 1), farbe(j));
      vier(F, pk(i, -1, 0), pk(i + 1, -1, 0), pk(i + 1, 1, 0), pk(i, 1, 0), rot);
      // Boden innen, vorn das Deck
      const y = i > 2 ? 0.0 : 0.17;
      const innen = (k, s) => [spant[k][0], spant[k][2] - 0.012 - y, s * spant[k][1] * (i > 2 ? 0.96 : 0.68)];
      vier(F, innen(i, -1), innen(i + 1, -1), innen(i + 1, 1), innen(i, 1), i > 2 ? weiss : hellholz);
    }
    for (let j = 0; j < stufen.length - 1; j++) vier(F, pk(0, -1, j), pk(0, 1, j), pk(0, 1, j + 1), pk(0, -1, j + 1), farbe(j));
    for (const s of [-1, 1]) rohr(F, spant.map(([x, bo, ho]) => [x, ho, s * bo]), 0.02, PAL.chalk, lod ? 3 : 5);
    F.rod([-0.44, 0.29, -0.23], [-0.44, 0.29, 0.23], 0.02, PAL.chalk, stab);
    // Windschutzscheibe, Lenkrad, Bank
    for (const s of [-1, 1]) vier(F, [0.36, 0.33, 0], [0.24, 0.3, s * 0.19], [0.2, 0.43, s * 0.17], [0.3, 0.46, 0], PAL.skyHorizon);
    if (!lod) b.xf([0.17, 0.36, 0.09], [0, Math.PI / 2, 0], 1, () => b.xf([0, 0, 0], [0.4, 0, 0], 1, () => ring(F, 0, 0, 0, 0.06, 0.011, tinte)));
    F.rod([0.24, 0.29, 0.09], [0.17, 0.36, 0.09], 0.012, tinte, stab);
    F.rbox(-0.08, 0.13, 0, 0.13, 0.11, 0.33, 0.03, hellholz);
    // die Box, die schon an Bord ist
    F.rbox(-0.3, 0.12, 0.03, 0.17, 0.32, 0.22, 0.03, tinte);
    for (const [y, r] of [[0.21, 0.07], [0.35, 0.045]]) {
      F.rod([-0.3, y, 0.135], [-0.3, y, 0.15], r, chrom, { seg: lod ? 7 : 14, caps: true });
      F.rod([-0.3, y, 0.14], [-0.3, y, 0.156], r * 0.7, PAL.darkMetal, { seg: lod ? 7 : 14, caps: true });
    }
    L.box(-0.3, 0.415, 0.142, 0.09, 0.012, 0.01, gruen, schein);
    // Außenborder in voller Fahrt
    F.rbox(-0.53, 0.26, 0.0, 0.16, 0.2, 0.16, 0.045, senf);
    F.rbox(-0.53, 0.02, 0.0, 0.07, 0.26, 0.07, 0.015, tinte);
    // Bugleuchte
    L.ball(0.5, 0.385, 0, 0.026, PAL.brass, { ...klein, flat: true });
  });
  // Gischt hinter dem Motor
  for (const [x, y, z, r] of [[-0.4, 0.09, 0.02, 0.1], [-0.42, 0.13, 0.14, 0.075], [-0.41, 0.12, -0.12, 0.08], [-0.46, 0.2, 0.05, 0.05], [-0.3, 0.07, 0.24, 0.06], [-0.28, 0.07, -0.26, 0.06], [-0.1, 0.06, 0.3, 0.045], [0.12, 0.06, 0.3, 0.035]]) F.ball(x, y, z, r, weiss, { ...(lod ? klein : rund), sy: 0.85 });
  // das Seil, straff bis zum Zittern
  rohr(F, [[-0.65, 0.475, 0.21], [-0.32, 0.395, 0.24]], 0.02, PAL.hay, 6);
  F.ball(-0.31, 0.39, 0.235, 0.04, PAL.hay, rund);
  // am Steg ein Pfahl mit Rettungsring und Laterne
  F.cyl(-0.72, 0.05, -0.27, 0.045, 0.04, 1.02, holz, { seg: lod ? 6 : 10 });
  F.lathe(-0.72, 1.06, -0.27, [[0.07, 0], [0.075, 0.02], [0.05, 0.03]], tinte, { seg: lod ? 6 : 12, bottom: true });
  L.cyl(-0.72, 1.085, -0.27, 0.05, 0.05, 0.1, PAL.brass, { seg: lod ? 6 : 12, flat: true });
  F.lathe(-0.72, 1.18, -0.27, [[0.08, 0], [0.05, 0.05], [0.015, 0.07]], tinte, { seg: lod ? 6 : 12, bottom: true });
  const teile = lod ? 8 : 16;
  for (let i = 0; i < teile; i++) {
    const p = (k) => [-0.7 + 0.13 * Math.cos((k / teile) * Math.PI * 2), 0.8 + 0.13 * Math.sin((k / teile) * Math.PI * 2), -0.205];
    F.rod(p(i), p(i + 1), 0.036, Math.floor(i / (teile / 8)) % 2 ? weiss : rot, { seg: lod ? 5 : 8 });
  }
  return { w: 1.74, d: 1.26, h: 1.28, fleck: [1.4, 1.0] };
}

// Rüdesheim. Quizfrage zur Brillenschlange. Hoffentlich hat die eine Brille auf.
function brillenschlange(b) {
  const { F, L, lod } = b;
  const haut = PAL.awning[2];
  const bauch = PAL.hay;
  // Pult mit vier Antworttasten
  F.rbox(0, 0, 0.36, 1.2, 0.3, 0.3, 0.04, PAL.marine);
  F.rbox(0, 0.29, 0.36, 1.26, 0.05, 0.36, 0.02, senf);
  [rot, blau, gruen, PAL.orange].forEach((c, i) => {
    const x = -0.42 + i * 0.28;
    F.cyl(x, 0.335, 0.36, 0.1, 0.1, 0.02, tinte, { seg: lod ? 8 : 14 });
    L.ball(x, 0.35, 0.36, 0.082, c, { ws: lod ? 7 : 14, hs: lod ? 3 : 5, fest: true, sy: 0.62, flat: true });
    // Punkte statt Buchstaben: Antwort eins bis vier
    if (!lod) for (let k = 0; k <= i; k++) F.rod([x + (k - i / 2) * 0.05, 0.17, 0.508], [x + (k - i / 2) * 0.05, 0.17, 0.518], 0.018, weiss, { seg: 6, caps: true });
  });
  b.organisch(() => {
    // zusammengerollter Leib, drei Lagen
    for (const [r, y, d] of [[0.37, 0.105, 0.105], [0.285, 0.265, 0.092], [0.2, 0.4, 0.08]]) F.lathe(0, y - d, -0.18, [0, 1, 2, 3, 4, 5, 6].map((i) => { const w = -Math.PI / 2 + (i * Math.PI) / 6; return [r + d * 1.05 * Math.cos(w), d + d * Math.sin(w)]; }).filter((_, i) => !lod || i % 2 === 0), haut, { seg: lod ? 9 : 24, sz: 0.88 });
    if (!lod) for (let i = 0; i < 10; i++) { const w = i * 0.628; kugel(b, 0.46 * Math.sin(w), 0.13, -0.18 + 0.4 * Math.cos(w), 0.042, PAL.fir, { ws: 6, hs: 4, sy: 1.2 }); }
    // Schwanzspitze
    rohr(F, [[0.36, 0.1, -0.3], [0.52, 0.09, -0.22], [0.6, 0.12, -0.08], [0.6, 0.24, -0.04]], (t) => 0.075 - 0.055 * t, haut, 6);
    // Hals und Haube
    rohr(F, [[0.0, 0.42, -0.24], [0.02, 0.62, -0.26], [0.0, 0.85, -0.2], [0, 1.08, -0.12]], (t) => 0.115 - 0.02 * t, haut, lod ? 5 : 7);
    F.ball(0, 0.86, -0.2, 0.3, haut, { ...rund, sx: 1.0, sy: 1.12, sz: 0.3 });
    F.ball(0, 0.82, -0.155, 0.2, bauch, { ...rund, sx: 0.68, sy: 1.45, sz: 0.36 });
    if (!lod) for (let i = 0; i < 5; i++) F.rod([-0.085 + Math.abs(i - 2) * 0.012, 0.64 + i * 0.085, -0.088], [0.085 - Math.abs(i - 2) * 0.012, 0.64 + i * 0.085, -0.088], 0.012, PAL.kuerbis[1], stab);
    // Kopf
    kugel(b, 0, 1.15, -0.06, 0.18, haut, { ...rund, sx: 1.1, sy: 0.88, sz: 1.08, ...(lod ? {} : { ws: 16, hs: 9 }) });
    kugel(b, 0, 1.095, 0.07, 0.13, haut, { ...rund, sx: 1.15, sy: 0.66, sz: 0.95, ...(lod ? {} : { ws: 14, hs: 7 }) });
    for (const s of [-1, 1]) F.ball(s * 0.04, 1.125, 0.185, 0.011, tinte, klein);
    for (const s of [-1, 1]) kugel(b, s * 0.088, 1.205, 0.06, 0.062, weiss, { ws: lod ? 7 : 10, hs: lod ? 4 : 6, sz: 0.8 });
    for (const s of [-1, 1]) F.ball(s * 0.08, 1.2, 0.105, 0.032, tinte, { ...klein, sz: 0.6 });
    if (!lod) for (const s of [-1, 1]) F.ball(s * 0.08 - 0.01, 1.214, 0.123, 0.011, weiss, klein);
    // Lächeln und Zunge
    rohr(F, [[-0.1, 1.09, 0.135], [-0.05, 1.062, 0.18], [0, 1.052, 0.192], [0.05, 1.062, 0.18], [0.1, 1.09, 0.135]], 0.009, PAL.fir, lod ? 3 : 5);
  }, FIGUR);
  rohr(F, [[0.03, 1.05, 0.18], [0.035, 1.03, 0.25], [0.04, 1.0, 0.28]], 0.012, rot, lod ? 3 : 5);
  // die Brille, groß und rot
  for (const s of [-1, 1]) {
    ring(F, s * 0.1, 1.2, 0.135, 0.09, 0.016, rot, lod ? 6 : 10);
    rohr(F, [[s * 0.188, 1.21, 0.13], [s * 0.215, 1.215, 0.02], [s * 0.2, 1.2, -0.12]], 0.012, rot, 5);
  }
  rohr(F, [[-0.02, 1.215, 0.14], [0, 1.228, 0.147], [0.02, 1.215, 0.14]], 0.014, rot, 5);
  // die Quizfrage: ein Fragezeichen auf dem Schild daneben
  F.cyl(-0.56, 0.0, 0.02, 0.022, 0.022, 0.86, chrom, { seg: 6 });
  F.rod([-0.56, 0.98, 0.0], [-0.56, 0.98, 0.04], 0.17, PAL.marine, { seg: lod ? 9 : 20, caps: true });
  rohr(F, [[-0.61, 1.03, 0.046], [-0.6, 1.065, 0.046], [-0.555, 1.078, 0.046], [-0.515, 1.05, 0.046], [-0.525, 1.005, 0.046], [-0.558, 0.98, 0.046], [-0.56, 0.945, 0.046]], 0.014, senf, lod ? 3 : 5);
  F.ball(-0.56, 0.905, 0.046, 0.018, senf, klein);
  return { w: 1.5, d: 1.26, h: 1.4, fleck: [1.3, 1.0] };
}

// Schriesheim. Dort gibt es eine Kochlöffelkönigin. Und so sieht ein Löffel von Stand aus.
function loeffelkoenigin(b) {
  const { F, L, lod } = b;
  // Podest, darauf das Samtkissen mit Quasten
  F.rbox(0, 0, 0, 1.1, 0.14, 0.9, 0.03, PAL.chalk);
  F.rbox(0, 0.13, 0, 0.94, 0.07, 0.76, 0.03, PAL.stone);
  L.box(0, 0.045, 0.452, 0.9, 0.02, 0.01, PAL.brass, schein);
  F.rbox(0, 0.19, 0, 0.8, 0.17, 0.62, 0.09, rot);
  F.ball(0, 0.33, 0, 0.36, rot, { ...rund, sy: 0.22, sz: 0.74 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    F.ball(x * 0.39, 0.27, z * 0.3, 0.04, senf, klein);
    F.lathe(x * 0.42, 0.15, z * 0.325, [[0.036, 0], [0.03, 0.05], [0.012, 0.1]], senf, { seg: 7, bottom: true });
  }
  // Umhang: vorn offen, unten Hermelin
  const mantel = [[0.36, 0], [0.33, 0.12], [0.24, 0.36], [0.16, 0.56], [0.11, 0.66]];
  F.lathe(0, 0.38, -0.06, mantel, PAL.trauben, { seg: lod ? 10 : 24, sz: 0.74, a0: Math.PI * 0.16, a1: Math.PI * 1.84, top: false });
  // das Futter: der Umhang ist nach vorn offen, man schaut hinein
  F.lathe(0, 0.38, -0.06, (lod ? [mantel[4], mantel[0]] : [...mantel].reverse()).map(([r, y]) => [r - 0.012, y]), PAL.trauben, { seg: lod ? 10 : 24, sz: 0.74, a0: Math.PI * 0.16, a1: Math.PI * 1.84, top: false, k: 0.72 });
  const saum = [];
  for (let i = 0; i <= (lod ? 8 : 16); i++) { const w = Math.PI * (0.16 + (1.68 * i) / (lod ? 8 : 16)); saum.push([0.36 * Math.sin(w), 0.4, -0.06 + 0.36 * 0.74 * Math.cos(w)]); }
  rohr(F, saum, 0.045, weiss, lod ? 5 : 8);
  for (const s of [-1, 1]) rohr(F, mantel.map(([r, y]) => [s * r * Math.sin(Math.PI * 0.16), 0.38 + y, -0.06 + r * 0.74 * Math.cos(Math.PI * 0.16)]), 0.034, weiss, lod ? 5 : 7);
  rohr(F, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const w = (i / 8) * Math.PI * 2 * 0.86 + Math.PI * 0.14; return [0.135 * Math.sin(w), 1.05, -0.05 + 0.115 * Math.cos(w)]; }), 0.052, weiss, 7);
  if (!lod) {
    for (let i = 0; i < 9; i++) { const w = Math.PI * (0.24 + i * 0.19); F.ball(0.4 * Math.sin(w), 0.41, -0.06 + 0.4 * 0.74 * Math.cos(w), 0.014, tinte, { ...klein, sy: 1.7 }); }
    for (const s of [-1, 1]) F.ball(s * 0.15, 0.62, 0.115, 0.013, tinte, { ...klein, sy: 1.7 });
    F.ball(0, 1.03, 0.1, 0.03, senf, rund);
  }
  // der Kochlöffel: Stiel, oben die Laffe mit Gesicht
  F.rod([0, 0.36, 0], [0, 1.16, 0], 0.052, hellholz, { r1: 0.046, seg: lod ? 6 : 10, caps: true });
  F.ball(0, 1.34, 0, 0.205, hellholz, { ...rund, sx: 0.93, sy: 1.2, sz: 0.5 });
  F.ball(0, 1.345, 0.058, 0.165, PAL.wall[1], { ...rund, sx: 0.93, sy: 1.2, sz: 0.36 });
  for (const s of [-1, 1]) {
    F.ball(s * 0.06, 1.37, 0.114, 0.024, tinte, { ...klein, sy: 1.25, sz: 0.6 });
    if (!lod) F.ball(s * 0.06 - 0.007, 1.38, 0.126, 0.008, weiss, klein);
    F.ball(s * 0.1, 1.31, 0.098, 0.026, PAL.blossom[0], { ...klein, sz: 0.4 });
  }
  rohr(F, [[-0.045, 1.305, 0.116], [-0.02, 1.285, 0.119], [0.02, 1.285, 0.119], [0.045, 1.305, 0.116]], 0.009, rot, 5);
  // Krone
  const kr = 0.128;
  F.lathe(0, 1.535, 0, [[kr, 0], [kr + 0.006, 0.05]], PAL.gold, { seg: lod ? 8 : 20, sz: 0.8, top: false, bottom: true });
  for (let i = 0; i < 6; i++) {
    const w = (i / 6) * Math.PI * 2;
    const [x, z] = [kr * Math.sin(w), kr * 0.8 * Math.cos(w)];
    F.rod([x, 1.56, z], [x * 1.12, 1.69, z * 1.12], 0.042, PAL.gold, { r1: 0.008, seg: 5 });
    F.ball(x * 1.13, 1.7, z * 1.13, 0.021, i % 2 ? rot : blau, klein);
  }
  F.ball(0, 1.585, 0, 0.11, rot, { ...rund, sz: 0.8, sy: 0.7 });
  return { w: 1.14, d: 0.94, h: 1.76, fleck: [1.1, 0.9] };
}

// Trier. Elefantenparade: eine Technoparade nur für Elefanten.
function technoelefant(b) {
  const { F, L, lod } = b;
  const haut = PAL.wall[3];
  // Pult mit zwei Plattentellern
  F.rbox(0, 0, 0.34, 1.3, 0.46, 0.34, 0.03, tinte);
  F.rbox(0, 0.45, 0.35, 1.38, 0.05, 0.42, 0.02, PAL.darkMetal);
  // Lichtbalken an der Front, wie ein Pegel
  const f = [rot, PAL.orange, PAL.signYellow, gruen, PAL.skyTop];
  const n = lod ? 5 : 9;
  for (let i = 0; i < n; i++) {
    const h = [0.16, 0.26, 0.2, 0.32, 0.24, 0.34, 0.18, 0.28, 0.14][i];
    L.box((i - (n - 1) / 2) * (1.14 / n), 0.07, 0.514, 0.075, h, 0.012, f[i % 5], schein);
  }
  for (const s of [-1, 1]) {
    F.cyl(s * 0.42, 0.495, 0.35, 0.18, 0.18, 0.02, chrom, { seg: lod ? 9 : 22 });
    F.cyl(s * 0.42, 0.51, 0.35, 0.165, 0.165, 0.016, tinte, { seg: lod ? 9 : 22 });
    F.cyl(s * 0.42, 0.52, 0.35, 0.06, 0.06, 0.012, s < 0 ? rot : senf, { seg: lod ? 7 : 14 });
    if (!lod) rohr(F, [[s * 0.42 + 0.19, 0.54, 0.22], [s * 0.42 + 0.17, 0.555, 0.34], [s * 0.42 + 0.1, 0.545, 0.41]], 0.009, chrom, 5);
  }
  for (let i = 0; i < 3; i++) F.rbox(-0.07 + i * 0.07, 0.495, 0.33 + (i % 2) * 0.05, 0.035, 0.03, 0.05, 0.006, weiss);
  b.organisch(() => {
    // Bauch hinter dem Pult, bunt gefleckt wie die Figuren der Parade
    F.ball(0, 0.42, -0.24, 0.4, haut, { ...rund, sy: 1.02, sz: 0.86 });
    for (const s of [-1, 1]) {
      F.cyl(s * 0.21, 0, -0.2, 0.15, 0.13, 0.3, haut, { seg: lod ? 7 : 14 });
      // Ohren, groß und innen rosa
      kugel(b, s * 0.42, 1.08, -0.2, 0.27, haut, { ...rund, sx: 0.95, sy: 1.12, sz: 0.24, ...(lod ? {} : { ws: 16, hs: 8 }) });
      kugel(b, s * 0.43, 1.07, -0.165, 0.2, PAL.wall[5], { ...rund, sx: 0.92, sy: 1.12, sz: 0.24, ...(lod ? {} : { ws: 16, hs: 8 }) });
      // Arme auf den Platten
      rohr(F, [[s * 0.3, 0.62, -0.12], [s * 0.42, 0.66, 0.06], [s * 0.4, 0.58, 0.26]], (t) => 0.1 - 0.02 * t, haut, 7);
      if (!lod) for (const q of [-1, 0, 1]) kugel(b, s * 0.4 + q * 0.04, 0.55, 0.33 - Math.abs(q) * 0.012, 0.02, weiss, { ws: 6, hs: 4 });
    }
    F.ball(0, 1.06, -0.12, 0.3, haut, { ...rund, sy: 0.98, sz: 0.95 });
    // Rüssel in der Luft
    rohr(F, [[0, 0.98, 0.12], [0.02, 0.88, 0.27], [0.09, 0.86, 0.38], [0.2, 0.97, 0.42], [0.24, 1.14, 0.4], [0.2, 1.28, 0.38]], (t) => 0.1 - 0.045 * t, haut, 8);
    F.ball(0.195, 1.295, 0.38, 0.05, PAL.wall[5], { ...rund, sy: 0.4 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.12, 1.13, 0.14, 0.036, tinte, { ...klein, sy: 1.15, sz: 0.6 });
      if (!lod) F.ball(s * 0.12 - 0.011, 1.146, 0.158, 0.012, weiss, klein);
      F.ball(s * 0.19, 1.03, 0.115, 0.04, PAL.wall[5], { ...klein, sz: 0.4 });
      rohr(F, [[s * 0.08, 0.9, 0.14], [s * 0.11, 0.84, 0.2], [s * 0.13, 0.83, 0.24]], (t) => 0.028 - 0.016 * t, PAL.chalk, 5);
    }
    // Farbkleckse
    if (!lod) for (const [x, y, z, r, c] of [[-0.12, 1.31, -0.02, 0.06, PAL.orange], [0.1, 1.33, -0.1, 0.05, rot], [0, 1.27, 0.08, 0.05, senf], [-0.22, 1.24, -0.05, 0.045, gruen], [0.26, 0.6, -0.0, 0.055, senf], [-0.26, 0.56, 0.0, 0.055, rot]]) kugel(b, x, y, z, r, c, { ws: 9, hs: 5, sz: 0.55, sy: 0.6 });
  }, FIGUR);
  // Kopfhörer
  rohr(F, [[-0.31, 1.12, -0.1], [-0.27, 1.32, -0.12], [-0.12, 1.42, -0.13], [0.12, 1.42, -0.13], [0.27, 1.32, -0.12], [0.31, 1.12, -0.1]], 0.032, tinte, 6);
  for (const s of [-1, 1]) {
    F.rod([s * 0.27, 1.08, -0.06], [s * 0.37, 1.08, -0.04], 0.115, tinte, { seg: lod ? 8 : 16, caps: true });
    L.rod([s * 0.365, 1.08, -0.04], [s * 0.38, 1.08, -0.038], 0.07, PAL.signYellow, { seg: lod ? 8 : 16, caps: true, ...schein });
  }
  return { w: 1.44, d: 1.18, h: 1.5, fleck: [1.3, 1.0] };
}

// Fränkisch-Crumbach. Auf dem Flohmarkt wirken die Preise wie gewürfelt. Gesucht: ein Preis für das Riesenrad.
function wuerfelpreise(b) {
  const { F, L, lod } = b;
  // Tapeziertisch mit Decke
  F.rbox(0, 0.52, 0, 1.6, 0.05, 0.74, 0.015, hellholz);
  for (const x of [-0.66, 0.66]) for (const s of [-1, 1]) F.rod([x, 0.018, s * 0.27], [x, 0.53, -s * 0.2], 0.024, holz, stab);
  F.box(0, 0.572, 0, 1.12, 0.008, 0.752, rot);
  F.box(0, 0.36, 0.374, 1.12, 0.22, 0.01, rot);
  if (!lod) for (let i = 0; i < 7; i++) F.box(-0.48 + i * 0.16, 0.36, 0.381, 0.05, 0.22, 0.006, PAL.chalk);
  // das Riesenrad: zwei Kränze, acht Gondeln, bunte Lampen
  const [rx, ry, rz] = [0.3, 1.16, -0.1];
  for (const s of [-1, 1]) {
    if (!lod || s > 0) ring(F, rx, ry, rz + s * 0.07, 0.42, lod ? 0.022 : 0.016, s > 0 ? senf : weiss, 12);
    if (!lod) ring(F, rx, ry, rz + s * 0.07, 0.17, 0.009, s > 0 ? senf : weiss, 8);
    for (const q of [-1, 1]) F.rod([rx + q * 0.3, 0.57, rz + s * 0.16], [rx, ry, rz + s * 0.095], 0.022, blau, stab);
  }
  F.rod([rx, ry, rz - 0.12], [rx, ry, rz + 0.12], 0.045, rot, { seg: 10, caps: true });
  F.rbox(rx, 0.572, rz, 0.76, 0.03, 0.4, 0.01, blau);
  for (let i = 0; i < 8; i++) {
    const w = (i / 8) * Math.PI * 2 + 0.2;
    const [x, y] = [rx + 0.42 * Math.cos(w), ry + 0.42 * Math.sin(w)];
    for (const s of lod ? [1] : [-1, 1]) F.rod([rx + 0.03 * Math.cos(w), ry + 0.03 * Math.sin(w), rz + s * 0.07], [x, y, rz + s * 0.07], 0.008, PAL.chalk, { seg: 4 });
    const c = [rot, gruen, PAL.orange, blau][i % 4];
    if (lod) {
      F.box(x, y - 0.12, rz, 0.11, 0.12, 0.1, c);
      if (i % 2) L.box(rx + 0.42 * Math.cos(w + 0.39), ry + 0.42 * Math.sin(w + 0.39) - 0.02, rz + 0.085, 0.04, 0.04, 0.04, PAL.brass, { flat: true });
      continue;
    }
    F.rod([x, y, rz - 0.08], [x, y, rz + 0.08], 0.01, chrom, stab);
    F.box(x, y - 0.13, rz, 0.11, 0.055, 0.1, c);
    F.box(x, y - 0.03, rz, 0.12, 0.025, 0.11, c);
    for (const q of [-1, 1]) F.rod([x + q * 0.045, y - 0.08, rz], [x + q * 0.045, y - 0.02, rz], 0.008, chrom, stab);
    L.ball(rx + 0.42 * Math.cos(w + 0.39), ry + 0.42 * Math.sin(w + 0.39), rz + 0.085, 0.022, [PAL.brass, PAL.orange, PAL.skyTop][i % 3], { ...klein, flat: true });
  }
  // zwei dicke Würfel vor dem Riesenrad
  const wuerfel = (x, y, z, g, ry0, farbe, punkt, seiten) => b.xf([x, y, z], [0, ry0, 0], 1, () => {
    F.rbox(0, 0, 0, g, g, g, g * 0.16, farbe);
    const o = g * 0.26;
    const bild = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
    seiten.forEach((n, k) => {
      if (lod && k) return;
      const dreh = [[0, 0, 0], [0, Math.PI / 2, 0], [-Math.PI / 2, 0, 0], [0, -Math.PI / 2, 0]][k];
      b.xf([0, g / 2, 0], dreh, 1, () => {
        for (const [u, v] of bild[n]) F.rod([u * o, v * o, g * 0.48], [u * o, v * o, g * 0.507], g * 0.095, punkt, { seg: lod ? 4 : 8, caps: true });
      });
    });
  });
  wuerfel(-0.12, 0.578, 0.26, 0.17, 0.4, weiss, tinte, [5, 3, 6, 2]);
  wuerfel(0.1, 0.578, 0.27, 0.14, -0.35, PAL.chalk, rot, [2, 4, 3, 1]);
  // die hässliche Vase, mit der man Kinder verscheuchen kann
  const [vx, vz] = [-0.57, -0.02];
  F.lathe(vx, 0.57, vz, [[0.08, 0], [0.1, 0.03], [0.07, 0.07], [0.15, 0.2], [0.17, 0.3], [0.12, 0.42], [0.075, 0.48], [0.1, 0.56], [0.125, 0.59], [0.1, 0.585], [0.06, 0.5]], PAL.patina, { seg: lod ? 9 : 22, top: false });
  for (const s of [-1, 1]) {
    F.ball(vx + s * 0.062, 0.9, vz + 0.135, 0.04, weiss, { ...klein, sz: 0.7 });
    F.ball(vx + s * 0.056, 0.895, vz + 0.162, 0.017, tinte, klein);
    F.rod([vx + s * 0.02, 0.945, vz + 0.145], [vx + s * 0.11, 0.985, vz + 0.105], 0.014, tinte, stab);
    rohr(F, [[vx + s * 0.13, 0.95, vz], [vx + s * 0.215, 0.99, vz], [vx + s * 0.21, 0.86, vz], [vx + s * 0.16, 0.8, vz]], 0.017, senf, lod ? 4 : 6);
  }
  F.ball(vx, 0.86, vz + 0.172, 0.034, PAL.orange, rund);
  F.rbox(vx, 0.765, vz + 0.145, 0.13, 0.055, 0.04, 0.012, tinte);
  if (!lod) for (let i = 0; i < 4; i++) F.box(vx - 0.045 + i * 0.03, 0.772 + (i % 2) * 0.012, vz + 0.166, 0.022, 0.026, 0.01, weiss);
  // Preisschilder: statt Zahlen Würfelaugen, dahinter das Eurozeichen
  for (const [x, y, z, n] of [[-0.4, 0.578, 0.24, 4], [0.62, 0.578, 0.2, 6]]) b.xf([x, y, z], [-0.35, x < 0 ? -0.15 : 0.1, 0], 1, () => {
    F.rbox(0.045, 0, 0, 0.25, 0.13, 0.014, 0.004, PAL.signYellow);
    if (!lod) pinselzahl(F, '€', 0.112, 0.03, 0.01, 0.075, 0.007, tinte);
    F.rod([0, 0.01, -0.005], [0, 0.0, -0.06], 0.008, PAL.wood, { seg: 4 });
    if (!lod) for (let k = 0; k < n; k++) F.rod([(k % 2 ? 1 : -1) * 0.035, 0.105 - Math.floor(k / 2) * (n > 4 ? 0.04 : 0.055), 0.006], [(k % 2 ? 1 : -1) * 0.035, 0.105 - Math.floor(k / 2) * (n > 4 ? 0.04 : 0.055), 0.013], 0.013, tinte, { seg: 7, caps: true });
  });
  // unter dem Tisch die Kiste mit dem Rest
  F.rbox(-0.25, 0, 0.02, 0.5, 0.22, 0.34, 0.015, PAL.wood);
  if (!lod) for (const [x, h, c] of [[-0.42, 0.12, blau], [-0.33, 0.16, rot], [-0.26, 0.1, senf], [-0.16, 0.14, gruen], [-0.08, 0.1, PAL.orange]]) F.box(x, 0.2, 0.02, 0.06, h, 0.26, c);
  return { w: 1.64, d: 0.92, h: 1.68, fleck: [1.5, 0.8] };
}

// Neuwied. Currywurst „Flower Power“: mit essbaren Blüten obendrauf.
function bluetenwurst({ F, lod }) {
  // Stehtisch
  F.lathe(0, 0, 0, [[0.36, 0], [0.36, 0.03], [0.08, 0.08], [0.055, 0.12], [0.055, 0.44], [0.2, 0.52]], tinte, { seg: lod ? 9 : 22 });
  F.lathe(0, 0.51, 0, [[0.68, 0], [0.7, 0.02], [0.7, 0.05], [0.68, 0.065]], hellholz, { seg: lod ? 12 : 32, sz: 0.82, bottom: true });
  // die Pappschale, Rand rot-weiß. Sie kippt nach vorn, damit man sieht, was darin liegt, hinten stützt ein Holzkeil
  F.bau.xf([0, 0.57, 0], [0, -Math.PI / 2, 0], 1, () => {
    for (const s of [-1, 1]) F.extrude([[-0.2, 0], [0.16, 0], [-0.2, 0.26]], s * 0.3 - 0.03, s * 0.3 + 0.03, holz);
  });
  F.bau.xf([0, 0.715, 0.02], [0.52, 0, 0], 1.08, () => {
    const [y0, y1] = [0.0, 0.15];
    const unten = [[-0.42, -0.24], [0.42, -0.24], [0.42, 0.24], [-0.42, 0.24]];
    const oben = [[-0.54, -0.34], [0.54, -0.34], [0.54, 0.34], [-0.54, 0.34]];
    vier(F, [-0.42, y0, 0.24], [0.42, y0, 0.24], [0.42, y0, -0.24], [-0.42, y0, -0.24], PAL.chalk);
    const n = lod ? 3 : 8;
    for (let k = 0; k < 4; k++) {
      const [a, c] = [unten[k], unten[(k + 1) % 4]];
      const [d, e] = [oben[k], oben[(k + 1) % 4]];
      const m = k % 2 ? Math.max(2, Math.round(n * 0.6)) : n;
      for (let i = 0; i < m; i++) {
        const g = (p, q, t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t];
        vier(F, g(a, c, i / m, y0), g(a, c, (i + 1) / m, y0), g(d, e, (i + 1) / m, y1), g(d, e, i / m, y1), i % 2 ? rot : weiss);
      }
      F.rod([d[0], y1, d[1]], [e[0], y1, e[1]], 0.014, weiss, stab);
    }
    // Soße, darin die Wurst in Scheiben
    F.rbox(0, 0.03, 0, 0.92, 0.075, 0.52, 0.04, PAL.rust);
    for (let i = 0; i < 8; i++) {
      const x = -0.36 + (i % 4) * 0.2 + (i > 3 ? 0.06 : 0);
      const z = i > 3 ? 0.12 : -0.12;
      F.bau.xf([x, 0.13, z], [0.12 * (i % 3 - 1), 0.3 * (i % 2 ? 1 : -1), 1.05], 1, () => {
        F.rod([-0.06, 0, 0], [0.06, 0, 0], 0.095, PAL.brick, { seg: lod ? 7 : 16, caps: true });
        if (!lod) for (const s of [-1, 1]) F.rod([s * 0.055, 0, 0], [s * 0.064, 0, 0], 0.08, PAL.wall[2], { seg: 14, caps: true });
      });
      F.ball(x + 0.02, 0.195, z, 0.075, PAL.rust, { ...(lod ? klein : rund), sy: 0.45 });
    }
    if (!lod) for (let i = 0; i < 16; i++) F.ball(-0.4 + ((i * 7) % 16) * 0.053, 0.205 - (i % 3) * 0.03, -0.2 + ((i * 5) % 11) * 0.04, 0.011, PAL.signYellow, klein);
    // Blüten in allen Farben, eine blüht hoch hinaus
    const bluete = (x, y, z, r, farbe, neig, dreh) => F.bau.xf([x, y, z], [neig, dreh, 0], 1, () => {
      const m = lod ? 5 : 6;
      for (let i = 0; i < m; i++) {
        const w = (i / m) * Math.PI * 2;
        F.ball(r * 0.62 * Math.cos(w), 0.01, r * 0.62 * Math.sin(w), r * 0.42, farbe, { ...klein, sy: 0.4 });
      }
      F.ball(0, r * 0.14, 0, r * 0.32, senf, { ...klein, sy: 0.7 });
    });
    const farben = [PAL.wall[5], PAL.trauben, PAL.orange, weiss, PAL.roeschen[1], blau];
    for (const [i, x, y, z, r, q] of [[0, -0.32, 0.24, 0.13, 0.11, 0.15], [1, -0.16, 0.25, -0.05, 0.095, -0.1], [2, 0.14, 0.25, 0.19, 0.105, 0.15], [3, 0.36, 0.23, -0.02, 0.105, 0], [5, 0.37, 0.21, 0.2, 0.075, 0.2]]) bluete(x, y, z, r, farben[i], q, i * 0.7);
    if (!lod) for (const [x, z, w] of [[-0.19, 0.2, 0.4], [0.22, 0.02, 1.8], [-0.2, -0.02, 2.7]]) F.ball(x, 0.23, z, 0.055, gruen, { ...rund, sx: 1 + 0.6 * Math.abs(Math.cos(w)), sz: 1 + 0.6 * Math.abs(Math.sin(w)), sy: 0.25 });
    // Holzgabel steckt in einem Stück und hält eine Blüte hoch
    F.bau.xf([0.14, 0.16, -0.14], [-0.5, 0.35, -0.2], 1, () => {
      F.extrude([[-0.045, 0.0], [-0.03, 0.0], [-0.022, 0.09], [-0.007, 0.09], [-0.007, 0], [0.007, 0], [0.007, 0.09], [0.022, 0.09], [0.03, 0], [0.045, 0], [0.045, 0.13], [0.022, 0.18], [0.02, 0.44], [-0.02, 0.44], [-0.022, 0.18], [-0.045, 0.13]], -0.011, 0.011, PAL.hay);
    });
    bluete(0.23, 0.56, -0.36, 0.15, PAL.roeschen[1], 0.9, 0.2);
  });
  return { w: 1.42, d: 1.18, h: 1.68, fleck: [1.0, 0.9] };
}

// Marburg. Als Plüschtier nimmt man dort gleich ein Riesenschaf.
function riesenschaf(b) {
  const { F, lod } = b;
  const wolle = PAL.chalk;
  const gesicht = PAL.walnut;
  const locke = (x, y, z, r) => kugel(b, x, y, z, r, wolle, lod ? klein : { ws: 9, hs: 6 });
  b.organisch(() => {
    // Beine und Bauch: Das Schaf sitzt
    F.ball(-0.08, 0.56, -0.08, 0.5, wolle, { ...rund, sx: 1.0, sy: 1.02, sz: 0.9 });
    const locken = lod ? 6 : 25;
    for (let i = 0; i < locken; i++) {
      // gleichmäßig über die Kugel verteilt
      const y = 1 - (2 * (i + 0.5)) / locken;
      const r = Math.sqrt(1 - y * y);
      const w = i * 2.39996;
      if (y < -0.72 || (y < 0.05 && r * Math.cos(w) > 0.93)) continue;
      locke(-0.08 + 0.45 * r * Math.sin(w), 0.57 + 0.46 * y, -0.08 + 0.4 * r * Math.cos(w), lod ? 0.2 : 0.15);
    }
    for (const s of [-1, 1]) {
      kugel(b, -0.08 + s * 0.27, 0.15, 0.32, 0.14, gesicht, { ...rund, sx: 0.85, sy: 0.95, sz: 1.3, ...(lod ? {} : { ws: 12, hs: 7 }) });
      F.ball(-0.08 + s * 0.27, 0.15, 0.49, 0.085, PAL.wall[5], { ...rund, sy: 1.1, sz: 0.4 });
      kugel(b, -0.08 + s * 0.45, 0.52, 0.2, 0.11, gesicht, { ...rund, sx: 0.8, sy: 1.5, ...(lod ? {} : { ws: 12, hs: 7 }) });
      // Schlappohren
      kugel(b, -0.08 + s * 0.35, 1.18, 0.14, 0.13, gesicht, { ...rund, sx: 1.35, sy: 0.6, sz: 0.5, ...(lod ? {} : { ws: 12, hs: 7 }) });
      kugel(b, -0.08 + s * 0.36, 1.172, 0.175, 0.09, PAL.wall[5], { ...rund, sx: 1.35, sy: 0.55, sz: 0.4, ...(lod ? {} : { ws: 12, hs: 7 }) });
    }
    // Kopf mit Lockenmütze
    F.ball(-0.08, 1.15, 0.16, 0.27, gesicht, { ...rund, sx: 0.95, sy: 1.02, sz: 0.95 });
    kugel(b, -0.08, 1.05, 0.33, 0.15, PAL.earth, { ...(lod ? rund : { ws: 14, hs: 8 }), sx: 1.05, sy: 0.75, sz: 0.75 });
    for (const [x, y, z, r] of [[0, 1.41, 0.12, 0.14], [-0.15, 1.37, 0.14, 0.12], [0.15, 1.37, 0.14, 0.12], [0.07, 1.36, 0.27, 0.1], [-0.07, 1.36, 0.27, 0.1], [0, 1.35, -0.04, 0.17]].slice(lod ? 1 : 0)) locke(-0.08 + x, y, z, r);
    for (const s of [-1, 1]) {
      F.ball(-0.08 + s * 0.105, 1.2, 0.385, 0.05, weiss, { ...rund, sy: 1.15, sz: 0.5 });
      F.ball(-0.08 + s * 0.098, 1.195, 0.408, 0.031, tinte, { ...klein, sy: 1.15, sz: 0.5 });
      if (!lod) F.ball(-0.09 + s * 0.098, 1.21, 0.422, 0.011, weiss, klein);
      F.ball(-0.08 + s * 0.05, 1.075, 0.436, 0.014, tinte, klein);
    }
    rohr(F, [[-0.15, 1.01, 0.42], [-0.115, 0.99, 0.437], [-0.08, 1.005, 0.445], [-0.045, 0.99, 0.437], [-0.01, 1.01, 0.42]], 0.009, tinte, 5);
    // zum Größenvergleich ein gewöhnlicher Teddy
    const [tx, tz] = [0.6, 0.36];
    const br = PAL.kuerbis[1];
    kugel(b, tx, 0.105, tz, 0.095, br, { ws: lod ? 7 : 11, hs: lod ? 4 : 7, sy: 1.1 });
    kugel(b, tx, 0.255, tz, 0.08, br, { ws: lod ? 7 : 11, hs: lod ? 4 : 7 });
    F.ball(tx, 0.238, tz + 0.066, 0.035, PAL.hay, { ...klein, sy: 0.8 });
    F.ball(tx, 0.25, tz + 0.1, 0.011, tinte, klein);
    for (const s of [-1, 1]) {
      F.ball(tx + s * 0.06, 0.32, tz, 0.032, br, klein);
      F.ball(tx + s * 0.03, 0.272, tz + 0.071, 0.011, tinte, klein);
      F.ball(tx + s * 0.06, 0.04, tz + 0.09, 0.04, br, { ...klein, sz: 1.3 });
      F.ball(tx + s * 0.095, 0.15, tz + 0.03, 0.03, br, { ...klein, sy: 1.4 });
    }
  }, FIGUR);
  // rote Schleife mit Preisschild am Hals
  for (const s of [-1, 1]) F.ball(-0.08 + s * 0.12, 0.885, 0.375, 0.11, rot, { ...rund, sx: 1.1, sy: 0.75, sz: 0.45 });
  F.ball(-0.08, 0.885, 0.4, 0.05, PAL.brick, rund);
  F.rod([-0.06, 0.86, 0.41], [0.02, 0.77, 0.45], 0.007, PAL.chalk, { seg: 4 });
  b.xf([0.05, 0.67, 0.455], [-0.12, 0.1, -0.35], 1, () => {
    F.extrude([[-0.07, -0.09], [0.07, -0.09], [0.07, 0.06], [0.03, 0.11], [-0.03, 0.11], [-0.07, 0.06]], -0.007, 0.007, PAL.signYellow);
    F.rod([0, 0.075, 0.005], [0, 0.075, 0.01], 0.014, tinte, { seg: 7, caps: true });
    // Größe: ein Schaf, sehr groß
    F.rbox(0, -0.065, 0.007, 0.09, 0.02, 0.006, 0.002, rot);
    F.rbox(0, -0.025, 0.007, 0.09, 0.02, 0.006, 0.002, rot);
  });
  return { w: 1.46, d: 1.24, h: 1.58, fleck: [1.2, 1.0] };
}

// Offenbach. Die lange Selfiestange war gründlich getestet: daheim, zwei Zimmer, Decke auf 2,20 Meter.
function stangentest(b) {
  const { F, L, lod } = b;
  // das aufgeschnittene Zimmer
  const wand = PAL.wall[1];
  F.rbox(0, 0, 0, 1.5, 0.08, 0.94, 0.02, holz);
  if (!lod) for (let i = 0; i < 6; i++) F.box(0, 0.08, -0.33 + i * 0.135, 1.36, 0.006, 0.122, i % 2 ? PAL.wood : hellholz);
  F.box(0, 0.08, -0.42, 1.44, 0.82, 0.07, wand);
  F.box(-0.7, 0.08, 0.0, 0.07, 0.82, 0.84, PAL.wall[0]);
  F.box(0.12, 0.08, -0.13, 0.06, 0.82, 0.52, wand);
  // die Decke, vorn aufgebrochen, dort geht die Stange durch
  const [sx, sz] = [-0.33, 0.1];
  F.box(0.42, 0.9, -0.03, 0.6, 0.06, 0.88, weiss);
  F.box(-0.615, 0.9, -0.03, 0.24, 0.06, 0.88, weiss);
  F.box(-0.185, 0.899, -0.29, 0.63, 0.062, 0.36, weiss);
  F.box(-0.185, 0.899, 0.33, 0.63, 0.062, 0.16, weiss);
  F.box(0.0, 0.8985, 0.07, 0.255, 0.063, 0.37, weiss);
  F.box(-0.19, 0.08, -0.383, 0.02, 0.02, 0.01, wand);
  // Bröckchen rund um das Loch und auf dem Boden
  for (const [x, y, z, r] of [[-0.46, 0.96, 0.16, 0.05], [-0.42, 0.965, -0.02, 0.055], [-0.26, 0.97, -0.05, 0.05], [-0.2, 0.96, 0.2, 0.05], [-0.36, 0.965, 0.24, 0.045], [-0.5, 0.105, 0.22, 0.04], [-0.2, 0.1, 0.3, 0.035], [-0.42, 0.1, 0.34, 0.028]]) F.ball(x, y, z, r, PAL.chalk, { ws: 5, hs: 3, sy: 0.7 });
  // die Stange in fünf Auszügen, unten steckt sie im Schirmständer
  F.lathe(sx, 0.085, sz, [[0.1, 0], [0.11, 0.02], [0.095, 0.17], [0.11, 0.19], [0.098, 0.19], [0.085, 0.16], [0.085, 0.03]], blau, { seg: lod ? 7 : 14, top: false, bottom: true });
  const zug = [[0.09, 0.5, 0.034], [0.48, 0.86, 0.028], [0.84, 1.2, 0.023], [1.18, 1.5, 0.018], [1.48, 1.68, 0.014]];
  zug.forEach(([a, c, r], i) => {
    F.cyl(sx, a, sz, r, r, c - a, i % 2 ? chrom : tinte, { seg: lod ? 6 : 10 });
    if (i) F.cyl(sx, a - 0.012, sz, r + 0.013, r + 0.013, 0.045, rot, { seg: lod ? 6 : 10 });
  });
  // oben das Handy, schaut herunter
  b.xf([sx, 1.72, sz + 0.02], [0.42, 0, 0], 1, () => {
    F.rbox(0, -0.05, 0, 0.36, 0.19, 0.028, 0.02, tinte);
    L.box(0, -0.035, 0.016, 0.32, 0.16, 0.006, PAL.skyTop, schein);
    F.rbox(0, -0.07, -0.012, 0.08, 0.05, 0.05, 0.01, chrom);
    // im Bild: das Dach von oben
    F.box(-0.02, 0.0, 0.0205, 0.2, 0.09, 0.005, weiss);
    F.box(-0.05, 0.03, 0.024, 0.045, 0.035, 0.005, tinte);
  });
  // Wohnzimmer: Sofa, Lampe, Bild mit schrägem Stand
  F.rbox(-0.52, 0.085, -0.22, 0.24, 0.13, 0.28, 0.03, rot);
  F.rbox(-0.61, 0.085, -0.22, 0.08, 0.28, 0.3, 0.03, rot);
  b.xf([-0.1, 0.55, -0.375], [0, 0, -0.22], 1, () => {
    F.rbox(0, -0.1, 0, 0.26, 0.2, 0.02, 0.008, PAL.wood);
    F.box(0, -0.08, 0.012, 0.21, 0.16, 0.008, PAL.skyHorizon);
    F.extrude([[-0.09, -0.075], [0.09, -0.075], [0.02, 0.03], [-0.02, -0.01], [-0.05, 0.02]], 0.01, 0.02, gruen);
  });
  // Schlafzimmer: Bett und Nachttisch
  F.rbox(0.43, 0.085, -0.14, 0.44, 0.12, 0.46, 0.03, hellholz);
  F.rbox(0.45, 0.18, -0.14, 0.4, 0.08, 0.42, 0.035, blau);
  F.rbox(0.43, 0.085, -0.36, 0.46, 0.3, 0.05, 0.02, hellholz);
  F.rbox(0.43, 0.23, -0.27, 0.27, 0.07, 0.13, 0.03, weiss);
  F.rbox(0.62, 0.085, 0.24, 0.15, 0.2, 0.15, 0.01, hellholz);
  F.cyl(0.62, 0.28, 0.24, 0.012, 0.012, 0.09, tinte, { seg: 5 });
  L.lathe(0.62, 0.36, 0.24, [[0.07, 0], [0.04, 0.09]], PAL.brass, { seg: lod ? 7 : 14, bottom: true, flat: true });
  // Maß an der Wand: so hoch ist die Decke
  F.box(-0.655, 0.09, 0.36, 0.012, 0.8, 0.06, PAL.signYellow);
  if (!lod) for (let i = 1; i < 11; i++) F.box(-0.65, 0.09 + i * 0.072, i % 5 ? 0.375 : 0.365, 0.012, 0.008, i % 5 ? 0.025 : 0.045, tinte);
  return { w: 1.54, d: 0.98, h: 1.88, fleck: [1.5, 0.9] };
}

// Regensburg. Lauter Briefmarken zu einem Cent, alle auf einer Postkarte. Für den Gruß bleibt eine Ecke.
function centkarte({ F, L, lod }) {
  // die Karte lehnt an einem Briefkasten
  F.bau.xf([-0.12, 0.004, 0.16], [-0.17, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 1.4, 0.98, 0.03, 0.012, PAL.chalk);
    const nx = 10;
    const ny = lod ? 5 : 9;
    const farben = [rot, blau, gruen, senf, PAL.orange, PAL.trauben, PAL.patina];
    const bw = 1.3 / nx;
    const bh = 0.88 / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      // unten rechts bleibt ein Eckchen frei
      if (i > 6 && j < ny * 0.34) continue;
      const x = -0.65 + (i + 0.5) * bw;
      const y = 0.05 + (j + 0.5) * bh;
      const schief = lod ? 0 : ((i * 5 + j * 3) % 7 - 3) * 0.022;
      F.bau.xf([x, y, 0], [0, 0, schief], 1, () => {
        F.box(0, -bh * 0.45, 0.017 + ((i + j) % 2) * 0.003, bw * 0.92, bh * 0.9, 0.006, weiss);
        F.box(0, -bh * 0.35, 0.021 + ((i + j) % 2) * 0.003, bw * 0.72, bh * 0.7, 0.006, farben[(i * 3 + j * 5) % 7]);
        // die Münze auf jeder Marke
        if (!lod) F.rod([0, 0, 0.0225 + ((i + j) % 2) * 0.003], [0, 0, 0.0285 + ((i + j) % 2) * 0.003], 0.02, PAL.kuerbis[1], { seg: 6, caps: true });
      });
    }
    // der ganze Gruß: ein Herz und zwei kurze Zeilen
    F.extrude([[0, -0.055], [0.055, 0.0], [0.058, 0.032], [0.03, 0.05], [0, 0.028], [-0.03, 0.05], [-0.058, 0.032], [-0.055, 0.0]].map(([x, y]) => [0.36 + x, 0.22 + y]), 0.013, 0.021, rot);
    rohr(F, [0, 1, 2, 3, 4, 5, 6].map((i) => [0.45 + i * 0.03, 0.22 + (i % 2 ? 0.014 : -0.014), 0.018]), 0.006, PAL.marine, 4);
    rohr(F, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [0.35 + i * 0.034, 0.11 + (i % 2 ? 0.014 : -0.014), 0.018]), 0.006, PAL.marine, 4);
  });
  // auf der Bildseite: Himmel, Hügel und eine Bogenbrücke über dem Fluss
  F.bau.xf([-0.12, 0.004, 0.16], [-0.17, Math.PI, 0], 1, () => {
    F.box(0, 0.06, 0.0165, 1.3, 0.86, 0.006, PAL.skyHorizon);
    F.extrude([[-0.64, 0.4], [-0.64, 0.62], [-0.4, 0.7], [-0.15, 0.6], [0.15, 0.72], [0.42, 0.62], [0.64, 0.68], [0.64, 0.4]], 0.018, 0.024, gruen);
    F.box(0, 0.065, 0.022, 1.27, 0.36, 0.01, PAL.water);
    const bogen = [[-0.645, 0.5], [0.645, 0.5], [0.645, 0.24]];
    for (let k = 2; k >= -2; k--) for (let i = 0; i <= (lod ? 2 : 6); i++) { const w = (i / (lod ? 2 : 6)) * Math.PI; bogen.push([k * 0.25 + 0.095 * Math.cos(w), 0.24 + 0.17 * Math.sin(w)]); }
    bogen.push([-0.645, 0.24]);
    F.extrude(bogen, 0.02, 0.034, PAL.stone);
    F.rod([-0.42, 0.79, 0.016], [-0.42, 0.79, 0.024], 0.06, PAL.signYellow, { seg: lod ? 7 : 16, caps: true });
  });
  // Briefkasten dahinter
  F.cyl(0.3, 0, -0.26, 0.06, 0.06, 0.6, PAL.darkMetal, { seg: lod ? 7 : 12 });
  F.cyl(0.3, 0, -0.26, 0.16, 0.14, 0.04, PAL.darkMetal, { seg: lod ? 8 : 16 });
  F.rbox(0.3, 0.55, -0.26, 0.56, 0.78, 0.34, 0.05, PAL.signYellow);
  F.rbox(0.3, 1.31, -0.26, 0.6, 0.06, 0.38, 0.025, PAL.gold);
  F.rbox(0.3, 1.16, -0.085, 0.4, 0.05, 0.03, 0.01, tinte);
  F.rbox(0.3, 1.215, -0.075, 0.44, 0.02, 0.05, 0.008, PAL.gold);
  // Ein paar Marken kleben schon am Kasten, die Rolle liegt daneben
  if (!lod) for (const [x, y, w, c] of [[0.14, 1.06, 0.2, rot], [0.44, 1.07, -0.15, blau]]) F.bau.xf([x, y, -0.09], [0, 0, w], 1, () => {
    F.box(0, -0.045, 0, 0.09, 0.09, 0.008, weiss);
    F.box(0, -0.035, 0.004, 0.07, 0.07, 0.008, c);
  });
  F.rod([-0.6, 0.1, 0.38], [-0.6, 0.1, 0.48], 0.1, weiss, { seg: lod ? 9 : 20, caps: true });
  F.rod([-0.6, 0.1, 0.375], [-0.6, 0.1, 0.485], 0.045, PAL.wood, { seg: lod ? 6 : 12, caps: true });
  const band = [[-0.6, 0.005], [-0.42, 0.006], [-0.26, 0.012], [-0.08, 0.006]];
  for (let i = 0; i < band.length - 1; i++) {
    const [[a, ya], [c, yc]] = [band[i], band[i + 1]];
    vier(F, [a, ya, 0.48], [c, yc, 0.48], [c, yc, 0.38], [a, ya, 0.38], weiss);
    if (!lod) for (const q of [0.27, 0.77]) F.box(a + (c - a) * q, Math.max(ya, yc) + 0.001, 0.43, 0.06, 0.004, 0.07, [rot, blau, gruen][(i + (q > 0.5 ? 1 : 0)) % 3]);
  }
  // Leerungsanzeige leuchtet
  L.box(0.3, 1.02, -0.087, 0.12, 0.05, 0.012, PAL.brass, schein);
  return { w: 1.66, d: 1.0, h: 1.4, fleck: [1.4, 0.9] };
}

export const ortsstueckeSuedwest = {
  druckerdrucker, bobhalt, schachkamel, wurstmikro, zeltzuhause, plastikstuhl, pizzaautomat, campschiff, heissesherz, fernsehtunnel,
  problemmotor, vergessenesseil, brillenschlange, loeffelkoenigin, technoelefant, wuerfelpreise, bluetenwurst, riesenschaf, stangentest, centkarte,
};
