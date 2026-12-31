// Kleine Stücke am Platz, Orte mit ein bis vier Gags im Archiv, zweiter Teil. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster,
// Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte3.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { ring, schlaufe, vier, weicheBahn } from './feinbau.js';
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
const winzig = { ws: 5, hs: 2, fest: true };
const stab = { seg: 5, caps: true };
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;

// Davos. Skifahren auf einem Fahrrad ohne Räder. Das Bremsen kam später, zuerst kam der Schneehaufen.
function skibike(b) {
  const { F, lod } = b;
  const schnee = weiss;
  // der Hang mit zwei Spuren und dem Haufen, in dem alles endet
  b.organisch(() => {
    F.lathe(0, 0, 0, [[0.85, 0], [0.8, 0.06], [0.5, 0.1], [0, 0.115]], schnee, { seg: lod ? 12 : 28, sz: 0.66 });
    F.ball(0.36, 0.12, -0.05, 0.42, schnee, { ...stoff(lod, 22), sy: 0.92, sz: 0.85, lat: [-0.25, Math.PI / 2] });
    F.ball(0.64, 0.08, 0.16, 0.2, schnee, { ...stoff(lod, 14), sy: 0.9, lat: [-0.3, Math.PI / 2] });
    F.ball(0.12, 0.08, 0.26, 0.17, schnee, { ...stoff(lod, 14), sy: 0.8, lat: [-0.3, Math.PI / 2] });
  }, true);
  for (const s of [-1, 1]) rohr(F, [[-0.8, 0.045, 0.14 + s * 0.05], [-0.5, 0.098, 0.13 + s * 0.05], [-0.1, 0.108, 0.08 + s * 0.05]], 0.016, PAL.skyHorizon, 5, 3);
  // zwei Beine ragen heraus, mit Skischuhen, sie zappeln
  const fell = PAL.rindeKiefer[1];
  b.organisch(() => {
    for (const s of [-1, 1]) {
      const [x, z] = [0.36 + s * 0.1, 0.0];
      const o = s > 0 ? [0.58, 0.86, 0.04] : [0.24, 0.9, 0.03];
      rohr(F, [[x, 0.42, z], [x + s * 0.03, 0.64, z + 0.02], o], 0.075, fell, lod ? 6 : 10, 4);
      b.xf([o[0], o[1] + 0.02, o[2]], [0.25, 0, -s * 0.35 - 0.05], 1, () => {
        F.rbox(0, -0.03, 0, 0.17, 0.2, 0.18, 0.05, s > 0 ? rot : rot);
        F.rbox(0, 0.13, 0.055, 0.15, 0.075, 0.27, 0.03, tinte);
        for (const y of [0.02, 0.085]) F.rbox(0, y, 0.004, 0.182, 0.025, 0.19, 0.008, senf);
      });
    }
  }, FIGUR);
  // aufgeworfene Schneebrocken rund um die Beine
  for (let i = 0; i < (lod ? 5 : 11); i++) F.ball(0.36 + Math.sin(i * 2.4) * (0.2 + 0.02 * i), 0.44 - 0.02 * i, 0.02 + Math.cos(i * 2.4) * 0.2, 0.05 - 0.002 * i, schnee, { ws: 7, hs: 3, fest: true });
  // die Mütze ist weggeflogen
  b.xf([0.1, 0.27, 0.36], [0.5, 0.2, 0.5], 1, () => {
    F.lathe(0, 0, 0, [[0.115, 0], [0.12, 0.04], [0.1, 0.1], [0.05, 0.15], [0, 0.16]], blau, { seg: lod ? 8 : 18, bottom: true });
    F.lathe(0, -0.004, 0, [[0.124, 0], [0.128, 0.022], [0.124, 0.045]], weiss, { seg: lod ? 8 : 18, top: false });
    F.ball(0, 0.185, 0, 0.042, weiss, rund);
  });
  // das Bike steht allein weiter, zwei kurze Ski statt der Räder
  b.xf([-0.34, 0.128, -0.02], [0, 0.22, 0], 1, () => {
    for (const [x, c] of [[-0.24, blau], [0.29, blau]]) {
      const n = lod ? 4 : 9;
      const p = Array.from({ length: n }, (_, i) => {
        const u = i / (n - 1);
        return [x - 0.2 + u * 0.42, 0.004 + Math.max(0, u - 0.72) ** 2 * 1.5];
      });
      for (let i = 0; i + 1 < n; i++) {
        const [[x0, y0], [x1, y1]] = [p[i], p[i + 1]];
        F.quad([x0, y0 + 0.02, 0.05], [x1, y1 + 0.02, 0.05], [x1, y1 + 0.02, -0.05], [x0, y0 + 0.02, -0.05], c, { beide: true });
        for (const s of [-1, 1]) F.quad([x0, y0, s * 0.05], [x1, y1, s * 0.05], [x1, y1 + 0.02, s * 0.05], [x0, y0 + 0.02, s * 0.05], senf, { beide: true });
      }
      F.rbox(x, 0.02, 0, 0.09, 0.05, 0.06, 0.015, tinte);
    }
    const lack = PAL.orange;
    const [H, S, T] = [[-0.24, 0.08, 0], [0.18, 0.62, 0], [-0.12, 0.56, 0]];
    F.rod(H, [0.02, 0.3, 0], 0.024, lack, { seg: lod ? 6 : 9, caps: true });
    F.rod([0.02, 0.3, 0], T, 0.024, lack, { seg: lod ? 6 : 9, caps: true });
    F.rod([0.02, 0.3, 0], S, 0.028, lack, { seg: lod ? 6 : 9, caps: true });
    F.rod(T, [0.16, 0.58, 0], 0.022, lack, { seg: lod ? 6 : 9, caps: true });
    for (const p of [[0.02, 0.3, 0], T, S]) F.ball(...p, 0.032, lack, klein);
    // Gabel, Lenker und Sattel
    for (const s of [-1, 1]) F.rod([0.29, 0.07, s * 0.03], [0.19, 0.6, s * 0.03], 0.014, chrom, stab);
    F.rod([0.185, 0.6, 0], [0.155, 0.8, 0], 0.02, chrom, { seg: 7, caps: true });
    rohr(F, [[0.09, 0.8, -0.25], [0.14, 0.81, -0.12], [0.155, 0.8, 0], [0.14, 0.81, 0.12], [0.09, 0.8, 0.25]], 0.015, tinte, 6, 3);
    for (const s of [-1, 1]) F.rod([0.12, 0.807, s * 0.19], [0.082, 0.798, s * 0.27], 0.024, rot, { seg: 7, caps: true });
    F.rod(T, [-0.15, 0.68, 0], 0.017, chrom, stab);
    F.ball(-0.18, 0.7, 0, 0.1, tinte, { ...rund, sx: 1.4, sy: 0.35, sz: 0.75 });
    // zwei erstaunte Augen am Lenker
    for (const s of [-1, 1]) {
      F.ball(0.19, 0.88, s * 0.055, 0.048, weiss, rund);
      F.ball(0.228, 0.885, s * 0.052, 0.022, tinte, { ...klein, sx: 0.6 });
    }
  });
  return { w: 1.72, d: 1.14, h: 1.18, fleck: [1.55, 1.0] };
}

// Lahnau. Ein ganzer Stream, um den Kameramann nach Hause ins Bett zu bringen. Seine Kamera schläft schon.
function kamerabett(b) {
  const { F, L, lod } = b;
  // Bettvorleger
  F.rbox(0.62, 0, 0.3, 0.4, 0.018, 0.4, 0.1, PAL.roeschen[1]);
  F.rbox(0.62, 0.012, 0.3, 0.3, 0.021, 0.3, 0.09, weiss);
  b.xf([-0.12, 0, 0], [0, 0.14, 0], 1, () => {
    // Bettgestell, Kopfende hinten
    for (const [x, z] of [[-0.44, -0.4], [0.44, -0.4], [-0.44, 0.44], [0.44, 0.44]]) {
      F.rbox(x, 0, z, 0.08, z < 0 ? 1.0 : 0.56, 0.08, 0.02, hellholz);
      F.ball(x, z < 0 ? 1.03 : 0.59, z, 0.055, hellholz, rund);
    }
    F.rbox(0, 0.3, -0.4, 0.84, 0.6, 0.045, 0.03, hellholz);
    F.rbox(0, 0.84, -0.4, 0.62, 0.12, 0.045, 0.06, hellholz);
    // ausgesägter Mond im Kopfende, neben der Schlafmütze
    F.rod([-0.3, 0.78, -0.378], [-0.3, 0.78, -0.37], 0.07, PAL.signYellow, { seg: lod ? 9 : 20, caps: true });
    F.rod([-0.27, 0.795, -0.3775], [-0.27, 0.795, -0.36], 0.058, hellholz, { seg: lod ? 9 : 20, caps: true });
    F.rbox(0, 0.16, 0.44, 0.84, 0.32, 0.045, 0.03, hellholz);
    for (const s of [-1, 1]) F.rbox(s * 0.43, 0.17, 0.02, 0.045, 0.14, 0.8, 0.012, hellholz);
    F.rbox(0, 0.2, 0.02, 0.82, 0.18, 0.8, 0.06, weiss);
    // Kissen
    F.ball(0, 0.44, -0.24, 0.32, weiss, { ...stoff(lod, 18), sx: 1.12, sy: 0.32, sz: 0.52 });
    // die Decke mit Umschlag und Flicken
    b.organisch(() => {
      F.ball(0, 0.37, 0.18, 0.36, blau, { ...stoff(lod, 22), sx: 1.22, sy: 0.5, sz: 0.82 });
      F.rbox(0, 0.24, 0.18, 0.88, 0.13, 0.5, 0.05, blau);
      rohr(F, [[-0.38, 0.41, -0.09], [-0.2, 0.52, -0.1], [0, 0.555, -0.1], [0.2, 0.52, -0.1], [0.38, 0.41, -0.09]], 0.05, weiss, lod ? 6 : 9, 3);
      if (!lod) for (const [x, z] of [[-0.25, 0.1], [0.0, 0.22], [0.24, 0.08], [-0.16, 0.34], [0.18, 0.35]]) {
        const y = 0.37 + 0.18 * Math.sqrt(1 - (x / 0.44) ** 2 - ((z - 0.18) / 0.295) ** 2);
        F.ball(x, y, z, 0.032, PAL.signYellow, { ws: 8, hs: 3, fest: true, sy: 0.4 });
      }
    }, true);
    // die Kamera mit Schlafmütze, das Objektiv ist zu
    b.organisch(() => b.xf([0, 0.55, -0.17], [-0.42, 0, 0.05], 1, () => {
      F.rbox(0, -0.05, 0, 0.36, 0.25, 0.17, 0.05, PAL.darkMetal);
      F.rod([0, 0.055, 0.07], [0, 0.055, 0.15], 0.1, tinte, { seg: lod ? 9 : 22, caps: true });
      F.rod([0, 0.055, 0.14], [0, 0.055, 0.163], 0.088, PAL.granite, { seg: lod ? 9 : 22, caps: true });
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.062, 0.08, 0.164], [s * 0.04, 0.062, 0.167], [s * 0.018, 0.08, 0.164]], 0.0065, weiss, 4, 2);
        F.ball(s * 0.125, 0.0, 0.086, 0.028, rosa, { ...klein, sz: 0.4 });
      }
      rohr(F, [[-0.022, 0.022, 0.165], [0, 0.01, 0.167], [0.022, 0.022, 0.165]], 0.006, weiss, 4, 2);
      // Zipfelmütze mit Streifen
      const zipfel = [[0, 0.19, 0], [0.02, 0.3, -0.01], [0.12, 0.38, 0.02], [0.24, 0.33, 0.06], [0.29, 0.2, 0.09]];
      const bahn = weicheBahn(zipfel, lod ? 1 : 2);
      const dick = (i) => 0.14 - 0.1 * i / (bahn.length - 1);
      rohr(F, bahn, (t) => dick(t * (bahn.length - 1)), blau, lod ? 7 : 11, 1);
      for (let i = 1; i < bahn.length - 1; i += 2) F.rod(bahn[i], bahn[i + 1], dick(i) + 0.007, PAL.signYellow, { r1: dick(i + 1) + 0.007, seg: lod ? 7 : 12, caps: true });
      F.torus(0, 0.205, 0, 0.135, 0.03, PAL.signYellow, { seg: lod ? 8 : 18, tube: 6, sz: 0.85 });
      F.ball(0.295, 0.155, 0.095, 0.05, blau, rund);
      // ein Teddy im Arm
      b.xf([-0.24, -0.02, 0.05], [0.1, 0.2, 0.32], 0.55, () => {
        const fell = PAL.rindeKiefer[1];
        F.ball(0, 0, 0, 0.2, fell, { ...stoff(lod, 14), sy: 0.92 });
        F.ball(0, -0.05, 0.145, 0.085, PAL.wall[0], { ...rund, sy: 0.78 });
        F.ball(0, -0.015, 0.218, 0.032, tinte, klein);
        for (const s of [-1, 1]) {
          F.ball(s * 0.145, 0.15, -0.01, 0.068, fell, { ...klein, ws: 9, sz: 0.6 });
          rohr(F, [[s * 0.115, 0.045, 0.16], [s * 0.085, 0.022, 0.181], [s * 0.052, 0.045, 0.19]], 0.009, tinte, 4, 2);
        }
      });
    }), FIGUR);
  });
  // Nachttisch mit Lampe
  b.xf([0.6, 0, -0.26], [0, -0.1, 0], 1, () => {
    F.rbox(0, 0.05, 0, 0.32, 0.44, 0.3, 0.03, PAL.walnut);
    for (const [x, z] of [[-0.12, -0.11], [0.12, -0.11], [-0.12, 0.11], [0.12, 0.11]]) F.box(x, 0, z, 0.04, 0.06, 0.04, PAL.walnut);
    F.rbox(0, 0.48, 0, 0.36, 0.035, 0.34, 0.015, hellholz);
    F.rbox(0, 0.29, 0.148, 0.26, 0.14, 0.02, 0.015, hellholz);
    F.ball(0, 0.36, 0.17, 0.02, PAL.brass, klein);
    F.lathe(0, 0.512, 0, [[0.07, 0], [0.06, 0.02], [0.02, 0.05], [0.018, 0.2]], PAL.brass, { seg: lod ? 7 : 14 });
    L.lathe(0, 0.67, 0, [[0.14, 0], [0.08, 0.17], [0, 0.175]], PAL.haze, { seg: lod ? 9 : 20, bottom: true, ...schein });
    F.torus(0, 0.673, 0, 0.14, 0.009, senf, { seg: lod ? 9 : 20, tube: 4 });
    // das Ladekabel führt ins Bett
    rohr(F, [[-0.1, 0.52, 0.1], [-0.2, 0.5, 0.14], [-0.26, 0.42, 0.14], [-0.33, 0.5, 0.12]], 0.008, tinte, 5, 4);
  });
  // drei Traumblasen steigen auf, in der größten läuft ein Film
  for (const [x, y, r] of [[0.02, 1.02, 0.035], [0.1, 1.13, 0.05]]) F.ball(x, y, -0.2, r, weiss, rund);
  b.xf([0.3, 1.38, -0.2], [0, 0.1, 0], 1, () => {
    for (const [x, y, r] of [[-0.13, 0, 0.11], [0, 0.05, 0.15], [0.14, 0.01, 0.12], [0.03, -0.07, 0.12]]) F.ball(x, y, 0, r, weiss, { ws: 10, hs: 5, fest: true, sz: 0.5 });
    F.rbox(0.01, -0.06, 0.055, 0.2, 0.13, 0.03, 0.02, tinte);
    F.tri([-0.025, -0.03, 0.0875], [0.05, 0.005, 0.0875], [-0.025, 0.04, 0.0875], PAL.signYellow, { beide: true });
  });
  F.rod([0.3, 0.51, -0.4], [0.3, 1.32, -0.24], 0.006, weiss, { seg: 3, caps: true });
  return { w: 1.66, d: 1.12, h: 1.6, fleck: [1.5, 0.95] };
}

// Bischofsheim in der Rhön. Schüssel, Kabelsalat, und Adam ahnte schon, wer gleich kommt.
function kabelwache(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.05, 0.98, 0.04, PAL.cobble);
  // die flache Schüssel auf ihrem Dreibein
  b.xf([-0.4, 0.05, -0.22], [0, 0.3, 0], 1, () => {
    for (let i = 0; i < 3; i++) F.rod([Math.sin(i * TAU / 3 + 0.4) * 0.24, 0, Math.cos(i * TAU / 3 + 0.4) * 0.2], [0, 0.34, 0], 0.018, chrom, stab);
    F.rod([0, 0.3, 0], [0, 0.9, 0], 0.03, PAL.frame, { seg: lod ? 7 : 12, caps: true });
    b.xf([0, 0.98, 0.03], [0.85, 0, 0.12], 1, () => {
      F.lathe(0, 0, 0, [[0.04, -0.09], [0.12, -0.075], [0.33, -0.015], [0.37, 0.03], [0.355, 0.04], [0.31, 0.02], [0.1, -0.015], [0, -0.022]], weiss, { seg: lod ? 12 : 30, bottom: true });
      // Funkwellen, zwei Bögen
      for (const [r, y] of [[0.09, 0.2], [0.15, 0.27]]) rohr(F, Array.from({ length: 5 }, (_, i) => [Math.sin((i / 4 - 0.5) * 2.2) * r, y - (1 - Math.cos((i / 4 - 0.5) * 2.2)) * r, 0]), 0.012, blau, 6, 1);
      F.rod([0, -0.02, 0], [0, 0.11, 0], 0.012, chrom, stab);
      F.ball(0, 0.125, 0, 0.03, rot, rund);
    });
  });
  // die Salatschüssel: Kabel statt Blätter, Gabel und Löffel stecken drin
  const [sx, sz] = [-0.3, 0.24];
  F.lathe(sx, 0.05, sz, [[0.15, 0], [0.16, 0.02], [0.26, 0.12], [0.3, 0.22], [0.285, 0.225], [0.25, 0.14], [0.14, 0.05], [0, 0.045]], hellholz, { seg: lod ? 12 : 28 });
  const farben = [tinte, PAL.kohl[1], rot, tinte, blau, gruen, tinte, senf];
  for (let i = 0; i < (lod ? 4 : 6); i++) {
    const w = i * 1.05;
    const p = Array.from({ length: 6 }, (_, k) => {
      const v = w + k * 1.15;
      const r = 0.1 + 0.11 * Math.abs(Math.sin(k * 1.7 + i));
      return [sx + Math.sin(v) * r, 0.235 + 0.075 * Math.abs(Math.sin(k * 1.3 + i * 0.9)) - r * 0.16, sz + Math.cos(v) * r];
    });
    rohr(F, p, 0.017, farben[i], 6, 2);
  }
  // Stecker gucken heraus, dazu zwei Tomaten
  for (const [x, z, w] of [[0.16, 0.12, 0.6], [-0.2, 0.06, -0.9], [0.02, -0.16, 2.6]]) b.xf([sx + x, 0.3, sz + z], [0.5, w, 0], 1, () => {
    F.rbox(0, 0, 0, 0.07, 0.05, 0.06, 0.015, weiss);
    for (const s of [-1, 1]) F.rod([s * 0.018, 0.045, 0], [s * 0.018, 0.09, 0], 0.008, chrom, stab);
  });
  for (const [x, z] of [[-0.1, 0.17], [0.13, -0.05]]) {
    F.ball(sx + x, 0.3, sz + z, 0.055, rot, { ...rund, sy: 0.9 });
    for (let i = 0; i < 4; i++) F.rod([sx + x, 0.35, sz + z], [sx + x + Math.sin(i * TAU / 4) * 0.035, 0.345, sz + z + Math.cos(i * TAU / 4) * 0.035], 0.006, PAL.fir, stab);
  }
  // die Gabel, um die sich ein Kabel wickelt
  b.xf([sx - 0.13, 0.26, sz + 0.0], [0.1, 0, 0.42], 1, () => {
    F.rod([0, 0.1, 0], [0, 0.52, 0], 0.016, hellholz, { r1: 0.022, seg: 7, caps: true });
    F.ball(0, 0.08, 0, 0.05, hellholz, { ...rund, sz: 0.4 });
    rohr(F, Array.from({ length: 9 }, (_, i) => [Math.sin(i * 1.6) * 0.03, 0.13 + i * 0.013, Math.cos(i * 1.6) * 0.03]), 0.012, rot, 5, 2);
  });
  // ein Kabel läuft zur Schüssel, eins aus dem Bild
  rohr(F, [[-0.4, 0.4, -0.22], [-0.52, 0.2, -0.1], [-0.6, 0.08, 0.05], [-0.53, 0.2, 0.16], [-0.46, 0.27, 0.2]], 0.014, tinte, 6, 3);
  // der Polizeihund notiert den Fall
  const fell = PAL.rindeKiefer[1];
  b.organisch(() => b.xf([0.4, 0.05, 0.06], [0, -0.42, 0], 1.18, () => {
    rumpf(b, fell, { hell: PAL.wall[0], sohle: tinte, ws: 16 });
    F.ball(0, 0.25, -0.012, 0.19, PAL.marine, { ...stoff(lod, 18), sy: 0.86, sz: 0.94, sx: 1.03 });
    for (const y of [0.24, 0.32]) F.ball(0, y, 0.166, 0.013, PAL.gold, klein);
    F.ball(-0.08, 0.32, 0.152, 0.026, PAL.gold, { ws: 5, hs: 3, fest: true, sz: 0.4 });
    b.xf([0, 0.52, 0.03], [0.12, 0.1, -0.05], 1.02, () => {
      kopf(b, fell, { hell: PAL.wall[0], ohr: 'schlapp', innen: PAL.wall[0], ws: 16 });
      F.lathe(0, 0.11, -0.01, [[0.155, 0], [0.16, 0.05], [0.215, 0.11], [0.2, 0.135], [0, 0.15]], PAL.marine, { seg: lod ? 9 : 20 });
      F.lathe(0, 0.115, -0.01, [[0.162, 0], [0.167, 0.032]], weiss, { seg: lod ? 9 : 20, top: false });
      F.ball(0, 0.12, 0.15, 0.1, tinte, { ...rund, sy: 0.14, sz: 0.75 });
      // Blaulicht statt Stern
      F.rod([0, 0.255, -0.01], [0, 0.275, -0.01], 0.055, chrom, { seg: lod ? 8 : 16, caps: true });
      L.ball(0, 0.285, -0.01, 0.05, blau, { ...stoff(lod, 14), sy: 1.15, ...schein });
    });
    arm(F, lod, [-0.16, 0.32, 0.04], [-0.2, 0.22, 0.14], [-0.09, 0.225, 0.22], PAL.marine);
    arm(F, lod, [0.16, 0.32, 0.04], [0.21, 0.22, 0.14], [0.11, 0.26, 0.235], PAL.marine);
    b.xf([-0.04, 0.2, 0.26], [-0.5, 0.15, 0], 1, () => {
      F.rbox(0, 0, 0, 0.13, 0.17, 0.02, 0.01, weiss);
      F.rbox(0, 0.155, 0.002, 0.132, 0.022, 0.028, 0.006, PAL.marine);
      if (!lod) for (let i = 0; i < 4; i++) F.box(-0.01 + (i === 3 ? -0.02 : 0), 0.03 + i * 0.027, 0.0115, i === 3 ? 0.05 : 0.09, 0.007, 0.003, PAL.granite);
    });
    F.rod([0.06, 0.29, 0.29], [0.13, 0.4, 0.27], 0.009, senf, stab);
  }), FIGUR);
  return { w: 1.62, d: 1.1, h: 1.34, fleck: [1.5, 0.95] };
}

// Enschede. „Und ich zeige euch Rohbetonwände!“ Herangezoomt wie ein Drittklässler, also mit Ranzen.
function rohbeton(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.04, 1.0, 0.02, PAL.walnut);
  if (!lod) for (let i = 0; i < 5; i++) F.box(0, 0.0365, -0.36 + i * 0.18, 1.6, 0.005, 0.008, PAL.timber);
  // die Museumswand, das Bild ist ein Stück roher Beton
  F.rbox(-0.12, 0.03, -0.4, 1.3, 1.58, 0.08, 0.02, PAL.wall[6]);
  F.rbox(-0.12, 0.03, -0.35, 1.3, 0.09, 0.03, 0.01, PAL.frame);
  const [mx, my] = [-0.2, 0.94];
  for (const [x, y, w, h] of [[0, -0.42, 1.0, 0.08], [0, 0.34, 1.0, 0.08], [-0.46, -0.42, 0.08, 0.84], [0.46, -0.42, 0.08, 0.84]]) F.rbox(mx + x, my + y, -0.325, w, h, 0.07, 0.025, PAL.gold);
  for (const [x, y] of [[-0.46, -0.38], [0.46, -0.38], [-0.46, 0.38], [0.46, 0.38]]) F.ball(mx + x, my + y, -0.285, 0.055, PAL.brass, { ...rund, sz: 0.5 });
  F.rbox(mx, my - 0.35, -0.345, 0.86, 0.7, 0.03, 0.01, PAL.concrete);
  // Schalungsfugen, Ankerlöcher, kleine Luftblasen und ein Riss
  F.box(mx, my - 0.012, -0.3295, 0.84, 0.012, 0.004, PAL.granite);
  F.box(mx + 0.02, my - 0.345, -0.3293, 0.012, 0.69, 0.004, PAL.granite);
  for (const x of [-0.26, 0.29]) for (const y of [-0.2, 0.17]) {
    F.rod([mx + x, my + y, -0.332], [mx + x, my + y, -0.326], 0.032, PAL.granite, { seg: lod ? 8 : 16, caps: true });
    F.rod([mx + x, my + y, -0.33], [mx + x, my + y, -0.323], 0.02, tinte, { seg: lod ? 7 : 12, caps: true });
  }
  if (!lod) for (let i = 0; i < 22; i++) F.ball(mx - 0.38 + ((i * 0.293) % 0.76), my - 0.31 + ((i * 0.177) % 0.62), -0.33, 0.006 + 0.005 * ((i * 0.37) % 1), i % 3 ? PAL.stone : PAL.granite, winzig);
  rohr(F, [[mx - 0.12, my + 0.34, -0.328], [mx - 0.09, my + 0.24, -0.328], [mx - 0.14, my + 0.15, -0.328], [mx - 0.1, my + 0.06, -0.328]], 0.004, PAL.granite, 4, 1);
  // das Schildchen daneben und eine Bilderlampe
  F.rbox(0.42, 0.86, -0.354, 0.13, 0.09, 0.012, 0.005, weiss);
  for (let i = 0; i < 3; i++) F.box(0.42 - (i === 2 ? 0.015 : 0), 0.93 - i * 0.022 - 0.01, -0.3475, i === 2 ? 0.06 : 0.095, 0.008, 0.003, PAL.granite);
  rohr(F, [[mx, my + 0.43, -0.36], [mx, my + 0.5, -0.32], [mx, my + 0.52, -0.24]], 0.012, PAL.brass, 6, 3);
  F.rod([mx - 0.2, my + 0.52, -0.235], [mx + 0.2, my + 0.52, -0.235], 0.026, PAL.brass, { seg: lod ? 6 : 10, caps: true });
  L.rod([mx - 0.18, my + 0.503, -0.23], [mx + 0.18, my + 0.503, -0.23], 0.02, PAL.haze, { seg: lod ? 5 : 8, caps: true, ...schein });
  // Absperrung: zwei Messingpfosten mit rotem Seil
  for (const x of [-0.68, 0.16]) {
    F.lathe(x, 0.038, -0.06, [[0.085, 0], [0.08, 0.02], [0.018, 0.035], [0.018, 0.42]], PAL.brass, { seg: lod ? 7 : 14 });
    F.ball(x, 0.49, -0.06, 0.036, PAL.brass, rund);
  }
  rohr(F, [[-0.68, 0.42, -0.06], [-0.48, 0.31, -0.06], [-0.26, 0.275, -0.06], [-0.04, 0.31, -0.06], [0.16, 0.42, -0.06]], 0.024, rot, 7, 4);
  // die Kamera als Schulkind: Ranzen, Kappe, und das Objektiv fährt bis vor das Bild
  b.organisch(() => b.xf([0.44, 0.04, 0.2], [0, 2.56, 0], 1, () => {
    for (let i = 0; i < 3; i++) F.rod([Math.sin(i * TAU / 3 + 0.5) * 0.2, 0, Math.cos(i * TAU / 3 + 0.5) * 0.2], [0, 0.5, 0], 0.02, tinte, stab);
    for (let i = 0; i < 3; i++) F.ball(Math.sin(i * TAU / 3 + 0.5) * 0.2, 0.026, Math.cos(i * TAU / 3 + 0.5) * 0.2, 0.034, rot, { ...klein, sy: 0.75 });
    F.rbox(0, 0.5, 0, 0.3, 0.24, 0.2, 0.04, PAL.darkMetal);
    // das lange Zoomobjektiv in vier Stufen
    for (const [z0, z1, r, c] of [[0.08, 0.17, 0.095, tinte], [0.16, 0.26, 0.08, PAL.granite], [0.25, 0.35, 0.068, tinte], [0.34, 0.41, 0.076, PAL.darkMetal]]) F.rod([0, 0.615, z0], [0, 0.615, z1], r, c, { seg: lod ? 8 : 18, caps: true });
    F.rod([0, 0.615, 0.4], [0, 0.615, 0.416], 0.064, PAL.glassDark, { seg: lod ? 8 : 18, caps: true });
    // hinten der Sucher als Gesicht, zum Betrachter
    F.rbox(0, 0.52, -0.1, 0.26, 0.2, 0.02, 0.02, PAL.skyHorizon);
    b.xf([0, 0.63, -0.11], [0, Math.PI, 0], 1.25, () => {
      augen(b, 0.045, 0.015, 0.002, 0.02);
      rohr(F, [[-0.03, -0.03, 0.001], [0, -0.05, 0.003], [0.03, -0.03, 0.001]], 0.006, tinte, 4, 3);
      for (const s of [-1, 1]) F.ball(s * 0.075, -0.02, 0, 0.015, rosa, { ...klein, sz: 0.4 });
    });
    // Kappe
    F.ball(0, 0.74, -0.01, 0.13, gruen, { ...stoff(lod, 16), sy: 0.75, lat: [0, Math.PI / 2] });
    F.ball(0, 0.745, -0.13, 0.09, senf, { ...rund, sy: 0.14 });
    F.ball(0, 0.845, -0.01, 0.018, senf, klein);
  }), FIGUR);
  // der Ranzen steht daneben, mit Lineal
  b.xf([0.68, 0.04, 0.02], [0, -0.5, 0], 1, () => {
    F.rbox(0, 0, 0, 0.26, 0.28, 0.13, 0.035, blau);
    F.rbox(0, 0.14, 0.012, 0.264, 0.15, 0.13, 0.035, rot);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.07, 0.1, 0.072, 0.03, 0.07, 0.016, 0.006, weiss);
      F.ball(s * 0.07, 0.112, 0.082, 0.011, PAL.gold, winzig);
    }
    F.rbox(-0.05, 0.27, -0.01, 0.035, 0.16, 0.008, 0.003, PAL.signYellow);
    F.rod([0.05, 0.27, -0.01], [0.055, 0.4, -0.01], 0.011, gruen, { seg: 6, caps: true });
    F.rod([0.055, 0.4, -0.01], [0.056, 0.425, -0.01], 0.011, PAL.wall[0], { r1: 0.002, seg: 6, caps: true });
  });
  return { w: 1.68, d: 1.02, h: 1.64, fleck: [1.55, 0.95] };
}

// Erlangen. Quatschen und „Autobahn-ASMR“: Das Mikrofon liegt auf dem Kissen und lauscht dem Verkehr.
function autobahnasmr(b) {
  const { F, L, lod } = b;
  // das große Kissen mit Kordel
  b.organisch(() => {
    F.ball(0, 0.174, 0, 0.72, PAL.roeschen[1], { ...stoff(lod, 24), sx: 1.12, sy: 0.24, sz: 0.68 });
    F.lathe(0, 0, 0, [[0.5, 0], [0.62, 0.05], [0.7, 0.12]], PAL.roeschen[0], { seg: lod ? 12 : 28, sx: 1.1, sz: 0.66, top: false });
    for (const [x, z] of [[-0.72, -0.36], [0.72, -0.36], [-0.72, 0.36], [0.72, 0.36]]) {
      F.ball(x * 0.95, 0.15, z * 0.95, 0.1, PAL.roeschen[1], { ...rund, sy: 0.7 });
      F.ball(x * 1.05, 0.13, z * 1.08, 0.045, PAL.gold, rund);
      rohr(F, [[x * 1.05, 0.12, z * 1.08], [x * 1.09, 0.06, z * 1.14], [x * 1.08, 0.041, z * 1.18]], (t) => 0.018 + 0.016 * t, PAL.gold, 6, 2);
    }
  }, true);
  // die Spielzeugautobahn läuft im Bogen darüber
  const mitte = weicheBahn([[-0.74, 0.2], [-0.45, 0.27], [-0.1, 0.24], [0.2, 0.06], [0.48, 0.0], [0.76, 0.1]], lod ? 1 : 3);
  const hoehe = (x, z) => 0.17 + 0.173 * Math.sqrt(Math.max(0.02, 1 - (x / 0.806) ** 2 - (z / 0.49) ** 2)) + 0.012;
  const quer = mitte.map(([x, z], i) => {
    const [p, q] = [mitte[Math.max(0, i - 1)], mitte[Math.min(mitte.length - 1, i + 1)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return { x, z, nx: -(q[1] - p[1]) / l, nz: (q[0] - p[0]) / l };
  });
  const punkt = (e, s, h) => [e.x + e.nx * s, hoehe(e.x, e.z) + h, e.z + e.nz * s];
  const band = (s0, s1, h, farbe, ab = () => true) => {
    for (let i = 0; i + 1 < quer.length; i++) if (ab(i)) F.quad(punkt(quer[i], s1, h), punkt(quer[i + 1], s1, h), punkt(quer[i + 1], s0, h), punkt(quer[i], s0, h), farbe, { beide: true });
  };
  band(-0.13, 0.13, 0.01, PAL.asphaltTown);
  for (const s of [-1, 1]) {
    band(s * 0.115 - 0.006, s * 0.115 + 0.006, 0.0145, weiss);
    for (let i = 0; i + 1 < quer.length; i++) F.quad(punkt(quer[i], s * 0.13, 0.01), punkt(quer[i + 1], s * 0.13, 0.01), punkt(quer[i + 1], s * 0.13, -0.05), punkt(quer[i], s * 0.13, -0.05), PAL.concrete, { beide: true });
  }
  band(-0.005, 0.005, 0.0145, weiss, (i) => i % 2 === 0);
  // zwei kleine Autos, ganz leise
  const auto = (i, s, farbe, dreh) => {
    const e = quer[Math.round(i * (quer.length - 1))];
    const [x, y, z] = punkt(e, s, 0.012);
    b.xf([x, y, z], [0, Math.atan2(-e.nx, e.nz) + Math.PI / 2 + dreh, 0], 1, () => {
      F.rbox(0, 0.018, 0, 0.09, 0.045, 0.17, 0.025, farbe);
      F.rbox(0, 0.058, -0.012, 0.074, 0.038, 0.085, 0.02, PAL.glassDark);
      F.rbox(0, 0.09, -0.012, 0.066, 0.01, 0.07, 0.004, farbe);
      for (const u of [-1, 1]) for (const v of [-0.05, 0.05]) F.rod([u * 0.034, 0.018, v], [u * 0.05, 0.018, v], 0.02, tinte, { seg: lod ? 6 : 10, caps: true });
      for (const u of [-1, 1]) L.ball(u * 0.028, 0.042, 0.085, 0.01, PAL.brass, { ...winzig, ...schein });
    });
  };
  auto(0.24, 0.058, rot, 0);
  auto(0.82, -0.058, weiss, Math.PI);
  // das Mikrofon im Plüschpelz lehnt an einem kleinen Kissen und träumt
  const pelz = PAL.rindeTot[1];
  b.organisch(() => b.xf([0.02, 0.36, -0.2], [-0.12, 0.06, 0.16], 1, () => {
    F.ball(0, 0.36, 0, 0.26, pelz, { ...stoff(lod, 20), sy: 1.28, sz: 0.94 });
    // Zotteln rundum
    const n = lod ? 14 : 58;
    for (let i = 0; i < n; i++) {
      const h = -0.92 + 1.84 * ((i + 0.5) / n);
      const w = i * 2.4;
      const q = Math.sqrt(1 - h * h);
      const [x, y, z] = [Math.sin(w) * q * 0.255, 0.36 + h * 0.325, Math.cos(w) * q * 0.24];
      if (z > 0.1 && Math.abs(x) < 0.17 && Math.abs(y - 0.4) < 0.14) continue;
      F.rod([x, y, z], [x * 1.3, y - 0.055 + h * 0.03, z * 1.3], 0.034, i % 3 ? pelz : PAL.rindeTot[0], { r1: 0.005, seg: 5, caps: true });
    }
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.13, 0.45, 0.205], [s * 0.09, 0.42, 0.228], [s * 0.05, 0.45, 0.236]], 0.0105, tinte, 5, 3);
      F.ball(s * 0.145, 0.36, 0.198, 0.036, rosa, { ...klein, sz: 0.4 });
    }
    rohr(F, [[-0.04, 0.355, 0.24], [0, 0.33, 0.243], [0.04, 0.355, 0.24]], 0.009, tinte, 5, 3);
    // Kopfhörer
    rohr(F, [[-0.25, 0.42, 0], [-0.24, 0.62, 0], [-0.12, 0.74, 0], [0, 0.77, 0], [0.12, 0.74, 0], [0.24, 0.62, 0], [0.25, 0.42, 0]], 0.024, tinte, 7, 3);
    for (const s of [-1, 1]) {
      F.rod([s * 0.24, 0.41, 0], [s * 0.3, 0.41, 0], 0.095, tinte, { seg: lod ? 8 : 18, caps: true });
      F.rod([s * 0.295, 0.41, 0], [s * 0.315, 0.41, 0], 0.07, blau, { seg: lod ? 8 : 18, caps: true });
    }
    // Griff unten mit rotem Lämpchen
    F.rod([0, 0.08, 0], [0, -0.06, 0], 0.07, tinte, { seg: lod ? 8 : 16, caps: true });
  }), FIGUR);
  // Schallwellen als kleine Bögen über dem roten Auto
  for (const r of [0.05, 0.09]) rohr(F, Array.from({ length: 5 }, (_, i) => [-0.37 + Math.sin((i / 4 - 0.5) * 1.9) * r, 0.44 + Math.cos((i / 4 - 0.5) * 1.9) * r, 0.33]), 0.009, blau, 5, 3);
  return { w: 1.64, d: 1.1, h: 1.16, fleck: [1.5, 0.95] };
}

// Sirmione. „Torto alla Limonata“, sagte Adam. Im Anschnitt sprudelt wirklich Limonade.
function limotorte(b) {
  const { F, lod } = b;
  // karierte Decke auf rundem Tisch
  F.lathe(0, 0, 0, [[0.3, 0], [0.26, 0.04], [0.07, 0.08], [0.06, 0.38]], PAL.darkMetal, { seg: lod ? 9 : 20 });
  F.lathe(0, 0.24, 0, [[0.77, 0], [0.74, 0.14], [0.7, 0.18], [0, 0.182]], weiss, { seg: lod ? 12 : 32, sz: 0.68, bottom: true });
  const n0 = lod ? 12 : 24;
  for (let i = 0; i < n0; i += 2) {
    const [a, c] = [(i / n0) * TAU, ((i + 1) / n0) * TAU];
    const p = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r * 0.68];
    F.quad(p(a, 0.776, 0.25), p(c, 0.776, 0.25), p(c, 0.75, 0.375), p(a, 0.75, 0.375), senf, { beide: true });
  }
  const t = 0.422;
  // der Tortenfuß
  const [cx, cz] = [-0.2, -0.04];
  F.lathe(cx, t, cz, [[0.14, 0], [0.05, 0.03], [0.05, 0.1], [0.36, 0.13], [0.37, 0.15], [0, 0.152]], weiss, { seg: lod ? 11 : 28 });
  const u = t + 0.15;
  // drei Böden, ein Stück fehlt vorn rechts: gebaut als Fächer mit zwei Schnittflächen
  const [w0, w1] = [0.95, 0.2 + TAU];
  const n = lod ? 10 : 26;
  const p = (i, r, y) => {
    const w = w0 + ((w1 - w0) * i) / n;
    return [cx + Math.sin(w) * r, y, cz + Math.cos(w) * r];
  };
  const lagen = [[0, 0.1, PAL.wall[1]], [0.1, 0.125, weiss], [0.125, 0.225, PAL.wall[1]], [0.225, 0.25, PAL.signYellow], [0.25, 0.34, PAL.wall[1]]];
  for (const [y0, y1] of [[0, 0.34]]) for (let i = 0; i < n; i++) F.quad(p(i, 0.31, u + y0), p(i + 1, 0.31, u + y0), p(i + 1, 0.31, u + y1), p(i, 0.31, u + y1), PAL.brass, { beide: true });
  for (const i of [0, n]) for (const [y0, y1, f] of lagen) F.quad(p(i, 0.005, u + y0), p(i, 0.305, u + y0), p(i, 0.305, u + y1), p(i, 0.005, u + y1), f, { beide: true });
  // der Guss läuft in Nasen über den Rand
  for (let i = 0; i < n; i++) F.tri(p(i, 0, u + 0.345), p(i, 0.318, u + 0.345), p(i + 1, 0.318, u + 0.345), PAL.signYellow, { beide: true });
  for (let i = 0; i < n; i++) F.quad(p(i, 0.318, u + 0.3), p(i + 1, 0.318, u + 0.3), p(i + 1, 0.318, u + 0.345), p(i, 0.318, u + 0.345), PAL.signYellow, { beide: true });
  for (let i = 1; i < n; i += lod ? 3 : 2) {
    const l = 0.05 + 0.08 * Math.abs(Math.sin(i * 1.9));
    rohr(F, [p(i, 0.318, u + 0.32), p(i, 0.32, u + 0.32 - l)], 0.02, PAL.signYellow, 6, 1);
  }
  // Sahnetupfen und Zitronenscheiben obenauf
  for (let i = 1; i < n; i += lod ? 4 : 3) {
    const [x, y, z] = p(i, 0.25, u + 0.345);
    F.lathe(x, y - 0.003, z, [[0.045, 0], [0.04, 0.02], [0.022, 0.045], [0, 0.065]], weiss, { seg: lod ? 6 : 9 });
  }
  const scheibe = (pos, rot3, r) => b.xf(pos, rot3, 1, () => {
    F.rod([0, 0, -0.012], [0, 0, 0.012], r, PAL.signYellow, { seg: lod ? 9 : 20, caps: true });
    F.rod([0, 0, -0.0135], [0, 0, 0.0135], r * 0.86, weiss, { seg: lod ? 9 : 20, caps: true });
    for (let i = 0; i < 7; i++) {
      const [a, c] = [(i / 7) * TAU + 0.08, ((i + 1) / 7) * TAU - 0.08];
      for (const s of [-1, 1]) F.tri([Math.sin((a + c) / 2) * r * 0.1, Math.cos((a + c) / 2) * r * 0.1, s * 0.0155], [Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78, s * 0.0155], [Math.sin(c) * r * 0.78, Math.cos(c) * r * 0.78, s * 0.0155], PAL.brass, { beide: true });
    }
  });
  scheibe([cx - 0.02, u + 0.43, cz - 0.1], [0, 0.3, 0.2], 0.1);
  // Strohhalm und Schirmchen stecken in der Torte
  rohr(F, [[cx + 0.03, u + 0.33, cz + 0.02], [cx + 0.09, u + 0.62, cz + 0.0], [cx + 0.2, u + 0.7, cz + 0.02]], 0.017, rot, 7, 4);
  F.rod([cx - 0.12, u + 0.33, cz + 0.06], [cx - 0.2, u + 0.66, cz + 0.06], 0.007, hellholz, stab);
  b.xf([cx - 0.2, u + 0.62, cz + 0.06], [0, 0, 0.24], 1, () => {
    for (let i = 0; i < 10; i++) {
      const [a, c] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
      F.tri([0, 0.055, 0], [Math.sin(a) * 0.14, 0, Math.cos(a) * 0.14], [Math.sin(c) * 0.14, 0, Math.cos(c) * 0.14], i % 2 ? blau : weiss, { beide: true });
    }
    F.ball(0, 0.06, 0, 0.013, blau, winzig);
  });
  // aus dem Anschnitt läuft Limonade in ein Glas
  const [gx, gz] = [0.36, 0.2];
  rohr(F, [[cx + 0.14, u + 0.24, cz + 0.11], [cx + 0.34, u + 0.23, cz + 0.17], [gx, t + 0.26, gz], [gx, t + 0.12, gz]], (k) => 0.032 - 0.01 * k, PAL.signYellow, 8, 4);
  F.lathe(gx, t, gz, [[0.075, 0], [0.08, 0.01], [0.095, 0.17], [0, 0.172]], PAL.signYellow, { seg: lod ? 8 : 18, bottom: true });
  F.lathe(gx, t, gz, [[0.084, 0.0], [0.087, 0.02], [0.105, 0.22], [0.099, 0.22], [0.096, 0.18]], PAL.skyHorizon, { seg: lod ? 8 : 18, top: false });
  for (let i = 0; i < (lod ? 4 : 9); i++) F.ball(gx + Math.sin(i * 2.4) * 0.055, t + 0.178 + (i % 3) * 0.008, gz + Math.cos(i * 2.4) * 0.055, 0.017, weiss, winzig);
  scheibe([gx + 0.1, t + 0.22, gz], [0, 0.4, 0], 0.06);
  // das herausgeschnittene Stück auf dem Teller, mit Gesicht
  F.lathe(0.42, t, -0.14, [[0.1, 0], [0.18, 0.016], [0.185, 0.024], [0, 0.018]], weiss, { seg: lod ? 9 : 22 });
  b.xf([0.4, t + 0.022, -0.2], [0, -0.25, 0], 0.95, () => {
    const dreieck = [[-0.12, 0.19], [0.12, 0.19], [0, -0.09]];
    const q = ([x, z], y) => [x, y, z];
    for (const [y0, y1, f] of lagen.map(([a, c, g]) => [a * 0.72, c * 0.72, g])) for (let i = 0; i < 3; i++) F.quad(q(dreieck[i], y0), q(dreieck[(i + 1) % 3], y0), q(dreieck[(i + 1) % 3], y1), q(dreieck[i], y1), i ? f : PAL.brass, { beide: true });
    F.tri(q(dreieck[0], 0.246), q(dreieck[1], 0.246), q(dreieck[2], 0.246), PAL.signYellow, { beide: true });
    F.tri(q(dreieck[0], 0.002), q(dreieck[1], 0.002), q(dreieck[2], 0.002), PAL.wall[1], { beide: true });
    b.xf([0, 0.13, 0.19], [0, 0, 0], 1.1, () => {
      augen(b, 0.045, 0.02, 0.004, 0.019);
      rohr(F, [[-0.025, -0.02, 0.003], [0, -0.04, 0.005], [0.025, -0.02, 0.003]], 0.006, tinte, 4, 3);
      for (const s of [-1, 1]) F.ball(s * 0.07, -0.015, 0, 0.014, rosa, { ...winzig, sz: 0.4 });
    });
    F.lathe(0, 0.243, 0.1, [[0.05, 0], [0.042, 0.022], [0.022, 0.05], [0, 0.07]], weiss, { seg: lod ? 6 : 10 });
  });
  return { w: 1.58, d: 1.08, h: 1.32, fleck: [1.4, 0.95] };
}

// Lauterbrunnen. „Wir sind live im Eis.“ Das Mikrofon hat sich warm angezogen.
function eismikro(b) {
  const { F, L, lod } = b;
  // verschneiter Boden
  b.organisch(() => F.lathe(0, 0, 0, [[0.82, 0], [0.79, 0.05], [0.6, 0.08], [0, 0.09]], weiss, { seg: lod ? 12 : 28, sz: 0.64 }), true);
  // die Eishöhle: ein Bogen aus Blöcken, innen dunkler
  const eis = [PAL.skyHorizon, PAL.wall[3], PAL.concrete, PAL.skyHorizon];
  const m = lod ? 7 : 11;
  for (let i = 0; i < m; i++) {
    const w = (i / (m - 1)) * Math.PI;
    const [r, g] = [0.6, 0.27 + 0.03 * Math.sin(i * 2.3)];
    b.xf([Math.cos(w) * r, 0.36 + Math.sin(w) * r * 1.22, -0.14], [0.05 * Math.sin(i * 3), 0.12 * Math.sin(i * 1.7), w], 1, () => {
      F.rbox(0, -0.14, 0, g, 0.28 + (lod ? 0.12 : 0), 0.42 + 0.04 * Math.sin(i * 1.3), 0.05, eis[i % 4]);
      if (!lod) F.quad([-g * 0.2, -0.08, 0.2145 + 0.02 * Math.sin(i * 1.3)], [g * 0.1, 0.05, 0.2145 + 0.02 * Math.sin(i * 1.3)], [g * 0.17, 0.03, 0.2145 + 0.02 * Math.sin(i * 1.3)], [-g * 0.1, -0.1, 0.2145 + 0.02 * Math.sin(i * 1.3)], weiss, { beide: true });
    });
  }
  for (const s of [-1, 1]) F.rbox(s * 0.62, 0.02, -0.14, 0.3, 0.3, 0.46, 0.06, eis[s > 0 ? 1 : 0]);
  // Rückwand
  F.rbox(0, 0.05, -0.33, 1.06, 0.84, 0.08, 0.05, PAL.water);
  // Eiszapfen am Bogen
  for (let i = 0; i < (lod ? 5 : 11); i++) {
    const x = -0.36 + (i / (lod ? 4 : 10)) * 0.72;
    const y = 0.36 + Math.sqrt(1 - (x / 0.47) ** 2) * 0.6;
    const l = 0.1 + 0.12 * Math.abs(Math.sin(i * 2.1));
    F.rod([x, y + 0.05, -0.02], [x, y - l, -0.02], 0.032, i % 2 ? weiss : PAL.wall[3], { r1: 0.003, seg: 6, caps: true });
  }
  // das Mikrofon auf seinem Stativ, mit Ohrenschützern und Schal
  b.organisch(() => b.xf([0, 0.08, 0.14], [0, 0.06, 0.04], 1, () => {
    F.lathe(0, 0, 0, [[0.19, 0], [0.18, 0.03], [0.04, 0.05], [0.032, 0.16]], tinte, { seg: lod ? 9 : 22 });
    F.rod([0, 0.13, 0], [0, 0.46, 0], 0.075, PAL.darkMetal, { r1: 0.095, seg: lod ? 8 : 18, caps: true });
    F.torus(0, 0.47, 0, 0.12, 0.022, PAL.gold, { seg: lod ? 9 : 22, tube: 6 });
    F.ball(0, 0.62, 0, 0.18, chrom, { ...stoff(lod, 22), sy: 1.05 });
    // Gitter: Ringe über den Kopf
    if (!lod) {
      for (const h of [-0.09, 0, 0.09]) F.torus(0, 0.62 + h, 0, Math.sqrt(0.0331 - (h / 1.05) ** 2), 0.006, PAL.granite, { seg: 22, tube: 4 });
      for (let i = 0; i < 3; i++) F.bau.xf([0, 0.62, 0], [Math.PI / 2, 0, (i * Math.PI) / 3 + 0.52], 1, () => F.torus(0, 0, 0, 0.184, 0.005, PAL.granite, { seg: 22, tube: 4 }));
    }
    F.ball(0, 0.63, 0.085, 0.13, PAL.wall[3], { ...stoff(lod, 16), sy: 0.85, sz: 0.82 });
    augen(b, 0.052, 0.655, 0.178, 0.022);
    // klappernde Zähne
    F.rbox(0, 0.568, 0.166, 0.1, 0.04, 0.03, 0.015, weiss);
    if (!lod) rohr(F, Array.from({ length: 7 }, (_, i) => [-0.045 + i * 0.015, 0.588 + (i % 2 ? 0.007 : -0.007), 0.1825]), 0.004, tinte, 4, 1);
    for (const s of [-1, 1]) F.ball(s * 0.088, 0.605, 0.155, 0.024, rosa, { ...klein, sz: 0.4 });
    // Ohrenschützer
    rohr(F, [[-0.19, 0.64, 0], [-0.17, 0.77, 0], [0, 0.835, 0], [0.17, 0.77, 0], [0.19, 0.64, 0]], 0.017, rot, 6, 4);
    for (const s of [-1, 1]) F.ball(s * 0.2, 0.62, 0, 0.085, rot, { ...stoff(lod, 14), sx: 0.65 });
    // Schal
    F.torus(0, 0.435, 0, 0.115, 0.045, blau, { seg: lod ? 9 : 22, tube: 7 });
    for (let i = 0; i < 4; i++) F.bau.xf([0.07 + i * 0.006, 0.4 - i * 0.052, 0.125 + i * 0.008], [0.1, 0, 0.1], 1, () => F.rbox(0, -0.045, 0, 0.09, 0.056, 0.032, 0.012, i % 2 ? weiss : blau));
  }), FIGUR);
  // das Schild LIVE ohne Buchstaben: rote Lampe und Welle
  b.xf([0.5, 0.07, 0.34], [-0.1, -0.3, 0], 1, () => {
    F.rbox(0, 0, 0, 0.26, 0.17, 0.05, 0.03, tinte);
    L.ball(-0.065, 0.085, 0.026, 0.034, rot, { ...rund, sz: 0.4, ...schein });
    rohr(L, [[-0.01, 0.085, 0.0285], [0.015, 0.12, 0.0285], [0.04, 0.05, 0.0285], [0.065, 0.12, 0.0285], [0.09, 0.085, 0.0285]], 0.007, weiss, 4, 2);
  });
  // kleine Schneeflocken im Schnee und eine Thermoskanne
  F.lathe(-0.5, 0.065, 0.32, [[0.058, 0], [0.06, 0.02], [0.06, 0.22], [0.045, 0.25]], PAL.patina, { seg: lod ? 7 : 14 });
  F.lathe(-0.5, 0.31, 0.32, [[0.05, 0], [0.047, 0.055], [0, 0.057]], chrom, { seg: lod ? 7 : 14, bottom: true });
  return { w: 1.66, d: 1.08, h: 1.26, fleck: [1.45, 0.95] };
}

// Dreieich. „Der schlimmste Bahnübergang Deutschlands“: Dem Zwerg ist beim Warten der Bart bis zum Boden gewachsen.
function schrankencamp(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.045, 1.02, 0.03, PAL.asphaltTown);
  F.box(-0.02, 0.042, -0.18, 1.5, 0.008, 0.09, weiss);
  // die geschlossene Schranke, quer über die ganze Breite
  const z = -0.34;
  for (const s of [-1, 1]) {
    const x = s < 0 ? -0.6 : 0.7;
    F.rbox(x, 0.04, z, 0.18, 0.05, 0.2, 0.02, PAL.concrete);
    F.rbox(x, 0.08, z, 0.1, s < 0 ? 0.8 : 0.62, 0.1, 0.02, PAL.frame);
    F.rbox(x, 0.26, z, 0.104, 0.12, 0.104, 0.02, rot);
  }
  F.box(0.02, 0.7, z + 0.08, 1.5, 0.085, 0.045, weiss);
  for (let i = 0; i < 4; i++) F.box(-0.5 + i * 0.36, 0.695, z + 0.08, 0.18, 0.095, 0.055, rot);
  // das Andreaskreuz mit dem Blinklicht
  b.xf([-0.6, 1.26, z], [0, 0.12, 0], 0.94, () => {
    F.rod([0, -0.42, 0], [0, 0.28, 0], 0.026, chrom, { seg: 7, caps: true });
    for (const s of [-1, 1]) b.xf([0, 0.08, 0.02 + s * 0.008], [0, 0, s * 0.95], 1, () => {
      F.box(0, -0.29, 0.012, 0.085, 0.58, 0.014, weiss);
      for (const k of [-1, 1]) F.box(0, k > 0 ? 0.16 : -0.292, 0.0125, 0.087, 0.132, 0.017, rot);
    });
    F.rbox(0, -0.36, 0.03, 0.16, 0.16, 0.05, 0.05, tinte);
    L.ball(0, -0.28, 0.055, 0.052, rot, { ...rund, sz: 0.5, ...schein });
  });
  // Spinnweben zwischen Baum und Pfosten, mit Spinne
  const netz = (x, s) => {
    const [o, r] = [[x, 0.7, z + 0.09], 5];
    const e = Array.from({ length: r }, (_, i) => {
      const w = (i / (r - 1)) * (Math.PI / 2);
      return [x + s * Math.cos(w) * 0.27, 0.7 - Math.sin(w) * 0.27, z + 0.09];
    });
    for (const p of e) F.rod(o, p, 0.0035, weiss, { seg: 3, caps: true });
    for (const k of [0.35, 0.62, 0.88]) for (let i = 0; i + 1 < r; i++) F.rod(e[i].map((q, j) => o[j] + (q - o[j]) * k), e[i + 1].map((q, j) => o[j] + (q - o[j]) * k), 0.003, weiss, { seg: 3, caps: true });
  };
  if (!lod) for (const s of [-1, 1]) netz(s < 0 ? -0.53 : 0.63, -s);
  F.rod([0.36, 0.7, z + 0.1], [0.36, 0.5, z + 0.1], 0.003, weiss, { seg: 3, caps: true });
  F.ball(0.36, 0.475, z + 0.1, 0.036, tinte, rund);
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.rod([0.36, 0.48, z + 0.1], [0.36 + s * (0.05 + 0.01 * (i % 2)), 0.515 - i * 0.026, z + 0.105], 0.0035, tinte, { seg: 3, caps: true });
  // der Gartenzwerg im Campingstuhl
  b.xf([0.0, 0.045, 0.12], [0, 0.18, 0], 1.08, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.22, 0, 0.17], [s * 0.22, 0.42, -0.14], 0.013, chrom, stab);
      F.rod([s * 0.22, 0, -0.14], [s * 0.22, 0.38, 0.17], 0.013, chrom, stab);
      F.rod([s * 0.22, 0.38, 0.19], [s * 0.22, 0.41, -0.16], 0.02, hellholz, { seg: 6, caps: true });
      F.rod([s * 0.22, 0.36, -0.12], [s * 0.21, 0.74, -0.2], 0.013, chrom, stab);
    }
    F.rbox(0, 0.22, 0.0, 0.42, 0.025, 0.3, 0.01, blau);
    b.xf([0, 0.36, -0.13], [-0.2, 0, 0], 1, () => F.rbox(0, 0, 0, 0.42, 0.34, 0.02, 0.008, blau));
    b.organisch(() => {
      F.ball(0, 0.38, -0.01, 0.17, gruen, { ...stoff(lod, 18), sy: 1.05, sz: 0.85 });
      F.torus(0, 0.33, -0.005, 0.166, 0.02, PAL.walnut, { seg: lod ? 8 : 18, tube: 5, sz: 0.86 });
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.08, 0.28, 0.06], [s * 0.1, 0.27, 0.2], [s * 0.11, 0.08, 0.24]], 0.055, PAL.marine, lod ? 5 : 8, 4);
        F.ball(s * 0.115, 0.05, 0.275, 0.065, PAL.walnut, { ...rund, sy: 0.75, sz: 1.35 });
        arm(F, lod, [s * 0.15, 0.46, 0.0], [s * 0.22, 0.42, 0.08], [s * 0.2, 0.43, 0.17], gruen);
        F.ball(s * 0.2, 0.43, 0.2, 0.04, PAL.wall[2], rund);
      }
      F.ball(0, 0.65, 0.0, 0.145, PAL.wall[2], { ...stoff(lod, 18), sy: 0.95 });
      F.ball(0, 0.635, 0.145, 0.04, PAL.wall[5], rund);
      augen(b, 0.055, 0.68, 0.12, 0.018);
      for (const s of [-1, 1]) {
        F.rod([s * 0.09, 0.725, 0.11], [s * 0.03, 0.715, 0.132], 0.013, weiss, stab);
        F.ball(s * 0.15, 0.65, 0, 0.035, PAL.wall[2], klein);
      }
      // der Bart wächst über die Knie bis auf die Straße
      const bart = [[0, 0.58, 0.115], [0, 0.46, 0.2], [0.0, 0.33, 0.3], [0.0, 0.16, 0.335], [0.0, 0.055, 0.38], [0.06, 0.035, 0.44]];
      rohr(F, bart, (t) => 0.095 - 0.055 * t, weiss, lod ? 6 : 11, 4);
      if (!lod) for (const s of [-1, 1]) {
        rohr(F, bart.slice(0, 5).map(([x, y, c], i) => [x + s * (0.05 - i * 0.006), y - 0.005, c - 0.02]), (t) => 0.068 - 0.042 * t, weiss, lod ? 5 : 8, 3);
        rohr(F, [[s * 0.01, 0.6, 0.145], [s * 0.05, 0.6, 0.15], [s * 0.095, 0.625, 0.13]], (t) => 0.026 - 0.014 * t, weiss, 6, 3);
      }
      // Zipfelmütze
      F.lathe(0, 0.735, -0.005, [[0.142, 0], [0.148, 0.03], [0.11, 0.12], [0.055, 0.25], [0.015, 0.33], [0, 0.335]], blau, { seg: lod ? 9 : 20 });
    }, FIGUR);
  });
  // das kleine Zelt und der Kocher
  b.xf([0.54, 0.045, 0.02], [0, -0.35, 0], 1, () => {
    const [A, B, C, D, E, G] = [[-0.21, 0, 0.2], [0.21, 0, 0.2], [0, 0.4, 0.2], [-0.21, 0, -0.2], [0.21, 0, -0.2], [0, 0.4, -0.2]];
    vier(F, A, C, G, D, PAL.orange);
    vier(F, C, B, E, G, senf);
    F.tri(D, G, E, PAL.orange, { beide: true });
    F.tri([-0.19, 0.003, 0.185], [0.19, 0.003, 0.185], [0, 0.36, 0.185], tinte, { beide: true });
    F.tri(A, [-0.05, 0, 0.21], C, PAL.orange, { beide: true });
    F.tri([0.05, 0, 0.21], B, C, senf, { beide: true });
    F.rod([0, 0.4, -0.22], [0, 0.4, 0.22], 0.012, hellholz, stab);
    for (const s of [-1, 1]) F.rod([0, 0.4, s * 0.21], [s * 0.0, 0.01, s * 0.29], 0.004, weiss, { seg: 3, caps: true });
  });
  b.xf([-0.5, 0.045, 0.26], [0, 0.3, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.09, 0], [0.09, 0.07], [0.07, 0.085]], blau, { seg: lod ? 7 : 14 });
    for (let i = 0; i < 3; i++) L.ball(Math.sin(i * TAU / 3) * 0.035, 0.1, Math.cos(i * TAU / 3) * 0.035, 0.022, PAL.skyTop, { ...klein, sy: 1.3, ...schein });
    F.lathe(0, 0.118, 0, [[0.085, 0], [0.1, 0.03], [0.095, 0.1], [0.05, 0.13], [0, 0.135]], chrom, { seg: lod ? 8 : 16, bottom: true });
    F.ball(0, 0.262, 0, 0.018, tinte, klein);
    rohr(F, [[0.09, 0.17, 0], [0.13, 0.2, 0], [0.15, 0.235, 0]], (t) => 0.02 - 0.007 * t, chrom, 6, 3);
    schlaufe(F, [[-0.07, 0.24, 0], [-0.06, 0.31, 0], [0.0, 0.335, 0], [0.06, 0.31, 0], [0.07, 0.24, 0], [0, 0.248, 0.004]], 0.0075, tinte, 5);
  });
  return { w: 1.7, d: 1.24, h: 1.54, fleck: [1.55, 1.0] };
}

// Helgoland. Die Mutter eines Bekannten steht plötzlich da. „So klein ist immer die Welt.“
function kleinewelt(b) {
  const { F, lod } = b;
  const fels = PAL.roof[1];
  // die rote Insel im Meer
  F.lathe(0, 0, 0, [[0.86, 0], [0.84, 0.035], [0.7, 0.055], [0, 0.062]], PAL.water, { seg: lod ? 12 : 30, sz: 0.66 });
  b.organisch(() => {
    F.lathe(0, 0.03, -0.02, [[0.7, 0], [0.68, 0.1], [0.63, 0.19], [0.58, 0.2], [0, 0.205]], fels, { seg: lod ? 10 : 22, sz: 0.6 });
    F.lathe(0, 0.205, -0.02, [[0.62, 0], [0.645, 0.02], [0.61, 0.055], [0, 0.065]], gruen, { bottom: true, seg: lod ? 10 : 22, sz: 0.6 });
  }, true);
  for (const y of [0.09, 0.165]) F.lathe(0, y, -0.02, [[0.694 - y * 0.06, 0], [0.692 - y * 0.12, 0.018]], PAL.wall[2], { seg: lod ? 10 : 22, sz: 0.6, top: false });
  // ein einzelner Felsturm ragt hinten auf
  b.organisch(() => F.lathe(0.56, 0.02, -0.3, [[0.13, 0], [0.105, 0.2], [0.115, 0.45], [0.085, 0.7], [0.09, 0.82], [0, 0.86]], fels, { seg: lod ? 7 : 12, sz: 0.75 }), true);
  for (const y of [0.24, 0.42, 0.6]) F.lathe(0.56, y, -0.3, [[0.12, 0], [0.12, 0.024]], PAL.wall[2], { seg: lod ? 7 : 12, sz: 0.75, top: false });
  F.ball(0.56, 0.9, -0.3, 0.085, gruen, { ...rund, sy: 0.4 });
  // die Welt, klein wie ein Ball, auf ihrem Ständer
  const [wx, wy, wz] = [0, 0.66, 0.1];
  F.lathe(wx, 0.265, wz, [[0.12, 0], [0.11, 0.025], [0.025, 0.05], [0.02, 0.13]], PAL.walnut, { seg: lod ? 8 : 18 });
  b.xf([wx, wy, wz], [0, 0.2, -0.4], 1, () => {
    F.ball(0, 0, 0, 0.17, blau, stoff(lod, 20));
    // Kontinente als flache Kissen auf der Kugel
    const land = (la, lo, r, sx, sy, f = gruen) => F.bau.xf([Math.sin(lo) * Math.cos(la) * 0.153, Math.sin(la) * 0.153, Math.cos(lo) * Math.cos(la) * 0.153], [-la, lo, 0], 1, () => F.ball(0, 0, 0, r, f, { ...klein, ws: 9, sx, sy, sz: 0.36 }));
    for (const [la, lo, r, sx, sy] of [[0.75, 0.1, 0.06, 1.2, 0.8], [0.05, 0.25, 0.068, 0.8, 1.25], [0.6, 1.0, 0.08, 1.3, 0.8], [0.55, -1.3, 0.07, 1.1, 0.8], [-0.3, -0.95, 0.055, 0.7, 1.4], [-0.45, 2.0, 0.05, 1.2, 0.8], [0.7, 2.3, 0.08, 1.2, 0.7]]) land(la, lo, r, sx, sy);
    for (const s of [-1, 1]) F.ball(0, s * 0.155, 0, 0.055, weiss, { ...rund, sy: 0.4 });
    F.rod([0, -0.21, 0], [0, 0.21, 0], 0.01, PAL.brass, stab);
  });
  const w0 = 1.2;
  rohr(F, Array.from({ length: 7 }, (_, i) => {
    const w = -Math.PI / 2 - w0 + (i / 6) * (w0 + 1.95) + 0.25;
    return [wx + Math.cos(w) * 0.215, wy + Math.sin(w) * 0.215, wz - 0.02];
  }), 0.014, PAL.brass, 6, 3);
  // zwei Robben winken einander über die Kugel hinweg zu
  const robbe = (s, farbe, tuch) => b.organisch(() => b.xf([s * 0.42, 0.26, 0.05], [0, -s * 0.55, 0], 1, () => {
    F.ball(0, 0.17, -0.02, 0.15, farbe, { ...stoff(lod, 15), sy: 1.25, sz: 1.05 });
    F.ball(0, 0.16, 0.04, 0.115, weiss, { ...stoff(lod, 14), sy: 1.2 });
    F.ball(0, 0.06, -0.17, 0.09, farbe, { ...rund, sz: 1.5, sy: 0.65 });
    for (const k of [-1, 1]) F.bau.xf([k * 0.055, 0.045, -0.29], [0, k * -0.6, 0], 1, () => F.ball(0, 0, 0, 0.07, farbe, { ...klein, sx: 0.55, sy: 0.3, sz: 1.2 }));
    b.xf([0, 0.42, 0.04], [0, 0, s * 0.08], 0.86, () => {
      F.ball(0, 0, 0, 0.2, farbe, { ...stoff(lod, 18), sy: 0.92 });
      for (const k of [-1, 1]) {
        F.ball(k * 0.05, -0.05, 0.165, 0.058, weiss, { ...klein, ws: 9, sy: 0.8 });
        F.ball(k * 0.13, -0.03, 0.148, 0.03, rosa, { ...klein, sz: 0.4 });
        if (!lod) for (const v of [-1, 0, 1]) F.rod([k * 0.08, -0.05 + v * 0.014, 0.2], [k * 0.18, -0.045 + v * 0.034, 0.185], 0.0035, tinte, { seg: 3, caps: true });
      }
      F.ball(0, -0.015, 0.214, 0.026, tinte, { ...klein, sx: 1.3 });
      augen(b, 0.08, 0.045, 0.175, 0.03);
    });
    F.torus(0, 0.31, 0.01, 0.122, 0.024, tuch, { seg: lod ? 8 : 18, tube: 6 });
    // die innere Flosse reicht zur Kugel, die äußere winkt
    rohr(F, [[-s * 0.12, 0.24, 0.05], [-s * 0.21, 0.28, 0.12], [-s * 0.25, 0.37, 0.12]], (t) => 0.045 - 0.012 * t, farbe, lod ? 5 : 7, 3);
    rohr(F, [[s * 0.12, 0.24, 0.03], [s * 0.22, 0.3, 0.06], [s * 0.25, 0.44, 0.08]], (t) => 0.045 + 0.005 * t, farbe, lod ? 5 : 7, 3);
  }), FIGUR);
  robbe(-1, chrom, rot);
  robbe(1, PAL.rindeOlive[1], senf);
  // Leuchtturm-Winzling und zwei Wellen
  for (const [x, z0] of [[-0.62, 0.36], [0.5, 0.42]]) rohr(F, [[x - 0.09, 0.055, z0], [x - 0.04, 0.078, z0 + 0.005], [x, 0.058, z0 + 0.008], [x + 0.05, 0.078, z0 + 0.005], [x + 0.1, 0.055, z0]], 0.011, weiss, 5, 2);
  return { w: 1.74, d: 1.16, h: 0.96, fleck: [1.6, 1.0] };
}

// Wieda. Zuschauer bringen Adam am Bienenpfad etwas mit: „Alter, wie geil! Ein Löffel!“
function loeffelschleife(b) {
  const { F, lod } = b;
  // ein Samtkissen mit vier Quasten
  b.organisch(() => {
    F.ball(-0.1, 0.13, 0, 0.6, rot, { ...stoff(lod, 26), sx: 1.12, sy: 0.215, sz: 0.68 });
    F.lathe(-0.1, 0, 0, [[0.4, 0], [0.52, 0.04], [0.6, 0.1]], PAL.roof[1], { seg: lod ? 12 : 26, sx: 1.1, sz: 0.66, top: false });
  }, true);
  for (const [x, z] of [[-0.68, -0.32], [0.48, -0.32], [-0.68, 0.32], [0.48, 0.32]]) {
    F.ball(x, 0.115, z, 0.075, rot, { ...klein, ws: 9, sy: 0.75 });
    F.ball(x * 1.06 + 0.006, 0.1, z * 1.14, 0.034, PAL.gold, klein);
    rohr(F, [[x * 1.06 + 0.006, 0.09, z * 1.14], [x * 1.08 + 0.006, 0.045, z * 1.22], [x * 1.08 + 0.006, 0.046, z * 1.26]], (t) => 0.015 + 0.016 * t, PAL.gold, 6, 1);
  }
  // der Löffel, groß wie ein Schatz, steht im Kissen
  b.organisch(() => b.xf([-0.1, 0.2, -0.04], [-0.1, 0.14, 0.1], 1, () => {
    rohr(F, [[0, -0.03, 0], [0, 0.2, 0.01], [0, 0.5, 0.0], [0, 0.78, 0.01]], (t) => 0.058 - 0.026 * Math.sin(t * Math.PI * 0.8), chrom, lod ? 6 : 10, 4);
    // die Laffe: hinten rund, vorn hohl
    const n = lod ? 9 : 22;
    const [ry, rx] = [0.3, 0.215];
    const auf = (i, k, z) => [Math.sin((i / n) * TAU) * rx * k * (1 - 0.12 * Math.cos((i / n) * TAU)), 1.06 + Math.cos((i / n) * TAU) * ry * k, z];
    const stufen = [[1, 0.03], [0.9, 0.012], [0.65, -0.066], [0.3, -0.108], [0, -0.116]];
    for (let j = 0; j + 1 < stufen.length; j++) for (let i = 0; i < n; i++) {
      const [[k0, z0], [k1, z1]] = [stufen[j], stufen[j + 1]];
      const f = j < 1 ? chrom : PAL.concrete;
      if (k1) F.quad(auf(i, k0, z0), auf(i, k1, z1), auf(i + 1, k1, z1), auf(i + 1, k0, z0), f, { beide: true });
      else F.tri(auf(i, k0, z0), [0, 1.06, z1], auf(i + 1, k0, z0), f, { beide: true });
    }
    F.bau.xf([0, 1.06, 0.03], [-Math.PI / 2, 0, 0], 1, () => F.ball(0, 0, 0, 0.2, chrom, { ...stoff(lod, 20), hs: lod ? 3 : 6, sx: 1.06, sy: 0.84, sz: 1.48, lat: [0, Math.PI / 2] }));
    schlaufe(F, Array.from({ length: n }, (_, i) => auf(i, 1, 0.034)), 0.015, chrom, 6);
    // Honig steht in der Laffe, ein Faden läuft über den Rand
    F.ball(0.005, 0.95, -0.035, 0.15, senf, { ...stoff(lod, 16), sx: 1.0, sy: 0.92, sz: 0.42 });
    rohr(F, [[0.03, 0.9, 0.025], [0.045, 0.79, 0.045], [0.05, 0.71, 0.05], [0.052, 0.62, 0.05]], (t) => 0.034 - 0.012 * Math.sin(t * Math.PI), senf, lod ? 5 : 8, 2);
    if (!lod) rohr(F, [[-0.135, 1.13, -0.012], [-0.115, 1.2, -0.02], [-0.07, 1.255, -0.014]], 0.012, weiss, 5, 2);
  }), true);
  // die große Schleife um den Stiel
  b.xf([-0.05, 0.6, 0.02], [0, 0.14, 0.1], 1.1, () => {
    for (const s of [-1, 1]) {
      schlaufe(F, weicheBahn([[0, 0, 0.05], [s * 0.1, 0.09, 0.07], [s * 0.22, 0.09, 0.05], [s * 0.24, 0, 0.04], [s * 0.2, -0.07, 0.05], [s * 0.09, -0.05, 0.07]], lod ? 1 : 2, true), 0.026, senf, 6);
      F.bau.xf([s * 0.05, -0.02, 0.06], [0, 0, s * 0.32], 1, () => F.rbox(0, -0.26, 0, 0.065, 0.26, 0.018, 0.008, senf));
    }
    F.ball(0, 0, 0.07, 0.05, PAL.gold, { ...rund, sy: 1.1 });
  });
  // eine Biene hält den Stiel und staunt
  b.organisch(() => b.xf([0.42, 0.32, 0.1], [0, -0.55, 0], 0.95, () => {
    F.ball(0, 0.16, -0.02, 0.155, PAL.signYellow, { ...stoff(lod, 18), sy: 1.12, sz: 0.95 });
    for (const y of [0.09, 0.19]) F.lathe(0, y, -0.02, [[0.151 - Math.abs(y - 0.16) * 0.2, 0], [0.156 - Math.abs(y - 0.13) * 0.2, 0.045]], tinte, { seg: lod ? 9 : 20, top: false });
    F.rod([0, 0.02, -0.03], [0, -0.05, -0.05], 0.03, tinte, { r1: 0.004, seg: 7, caps: true });
    for (const s of [-1, 1]) {
      F.bau.xf([s * 0.12, 0.3, -0.12], [0.2, s * 0.5, -s * 0.85], 1, () => F.ball(0, 0.12, 0, 0.13, PAL.skyHorizon, { ...rund, ws: 12, sx: 0.55, sz: 0.14 }));
      F.bau.xf([s * 0.11, 0.22, -0.13], [0.2, s * 0.5, -s * 1.45], 1, () => F.ball(0, 0.09, 0, 0.095, PAL.skyHorizon, { ...rund, ws: 12, sx: 0.55, sz: 0.14 }));
    }
    b.xf([0, 0.41, 0.02], [-0.18, 0, 0.06], 0.9, () => {
      F.ball(0, 0, 0, 0.2, PAL.signYellow, { ...stoff(lod, 20), sy: 0.94 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.075, 0.035, 0.158, 0.056, weiss, { ...rund, sz: 0.55 });
        F.ball(s * 0.068, 0.045, 0.186, 0.029, tinte, { ...klein, sz: 0.5 });
        F.ball(s * 0.13, -0.045, 0.142, 0.03, rosa, { ...klein, sz: 0.4 });
        rohr(F, [[s * 0.06, 0.17, 0.04], [s * 0.09, 0.28, 0.07], [s * 0.14, 0.31, 0.09]], 0.01, tinte, 5, 2);
        F.ball(s * 0.145, 0.312, 0.092, 0.028, tinte, klein);
      }
      F.ball(0, -0.07, 0.178, 0.033, PAL.roeschen[0], { ...klein, sz: 0.4 });
    });
    for (const s of [-1, 1]) rohr(F, [[s * 0.13, 0.22, 0.06], [s * 0.17, 0.26, 0.16], [s * 0.07 - 0.02, 0.3, 0.24]], 0.024, tinte, 6, 3);
    for (const s of [-1, 1]) rohr(F, [[s * 0.06, 0.03, 0.05], [s * 0.07, -0.06, 0.09], [s * 0.075, -0.09, 0.13]], 0.026, tinte, 6, 2);
  }), FIGUR);
  // eine Blume vom Pfad
  for (const [x, z, h, f] of [[0.7, -0.12, 0.6, weiss]]) {
    rohr(F, [[x, 0.014, z], [x + 0.02, h * 0.5, z], [x - 0.01, h, z + 0.02]], 0.011, PAL.fir, 5, 3);
    for (let i = 0; i < 6; i++) F.ball(x - 0.01 + Math.sin(i * TAU / 6) * 0.048, h + 0.01 + Math.cos(i * TAU / 6) * 0.048, z + 0.03, 0.03, f, { ...winzig, ws: 6, sz: 0.5 });
    F.ball(x - 0.01, h + 0.01, z + 0.042, 0.028, PAL.gold, klein);
    F.ball(x + 0.05, h * 0.45, z, 0.05, PAL.fir, { ...klein, sy: 0.35, laub: false });
  }
  F.lathe(0.68, 0, -0.08, [[0.15, 0], [0.13, 0.025], [0, 0.05]], PAL.grass[2], { seg: lod ? 7 : 14, sz: 1.1 });
  return { w: 1.68, d: 0.88, h: 1.58, fleck: [1.45, 0.82] };
}

// Cochem. „Intercity-Ananas-Fahrt“ hieß der Stream. So ungefähr muss der Zug ausgesehen haben.
function ananaszug(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.68, 0.045, 0.74, 0.03, PAL.stone);
  for (let i = 0; i < 7; i++) F.rbox(-0.72 + i * 0.24, 0.035, 0, 0.11, 0.045, 0.62, 0.012, holz);
  for (const s of [-1, 1]) {
    F.box(0, 0.078, s * 0.19, 1.66, 0.012, 0.065, PAL.darkMetal);
    F.box(0, 0.088, s * 0.19, 1.65, 0.036, 0.022, PAL.darkMetal);
    F.box(0, 0.121, s * 0.19, 1.66, 0.014, 0.04, chrom);
  }
  const y = 0.134;
  const rad = (x, r, farbe) => {
    for (const s of [-1, 1]) {
      F.rod([x, y + r, s * 0.17], [x, y + r, s * 0.215], r, farbe, { seg: lod ? 8 : 14, caps: true });
      if (!lod) F.rod([x, y + r, s * 0.2], [x, y + r, s * 0.225], r * 0.45, senf, { seg: lod ? 6 : 10, caps: true });
    }
  };
  // die Lok ist eine liegende Ananas, vorn das Gesicht
  for (const x of [0.12, 0.34, 0.56]) rad(x, 0.085, tinte);
  for (const s of [-1, 1]) F.rbox(0.34, y + 0.07, s * 0.236, 0.5, 0.032, 0.018, 0.008, chrom);
  F.rbox(0.34, y + 0.13, 0, 0.72, 0.07, 0.36, 0.025, rot);
  const [ax, ay] = [0.36, y + 0.42];
  b.organisch(() => {
    F.bau.xf([ax, ay, 0], [0, 0, -Math.PI / 2], 1, () => F.ball(0, 0, 0, 0.26, PAL.gold, { ...stoff(lod, 24), sy: 1.36 }));
    // Schuppen im Zickzack
    const reihen = lod ? 4 : 7;
    const rundum = lod ? 5 : 10;
    for (let j = 0; j < reihen; j++) for (let i = 0; i < rundum; i++) {
      const u = -0.72 + (j / (reihen - 1)) * 1.3;
      const w = ((i + (j % 2) * 0.5) / rundum) * TAU;
      const q = Math.sqrt(1 - u * u);
      if (Math.cos(w) < -0.72) continue;
      F.bau.xf([ax + u * 0.345, ay + Math.cos(w) * q * 0.255, Math.sin(w) * q * 0.255], [w, 0, 0], 1, () => F.ball(0, 0, 0, 0.036, PAL.kuerbis[1], { ws: 4, hs: 2, fest: true, sy: 0.55 }));
    }
  }, true);
  // der Blattschopf sitzt hinten auf dem Führerhaus
  F.rbox(0.0, y + 0.18, 0, 0.26, 0.56, 0.38, 0.04, gruen);
  for (const s of [-1, 1]) {
    F.rbox(0.0, y + 0.46, s * 0.186, 0.16, 0.18, 0.02, 0.02, tinte);
    F.rbox(0.0, y + 0.475, s * 0.19, 0.13, 0.15, 0.02, 0.015, PAL.skyHorizon);
  }
  F.rbox(0.0, y + 0.72, 0, 0.36, 0.05, 0.46, 0.022, PAL.patina);
  b.organisch(() => {
    for (let i = 0; i < (lod ? 6 : 13); i++) {
      const w = i * 2.4;
      const k = 0.35 + 0.65 * Math.sqrt(i / 13);
      const [dx, dz] = [Math.sin(w) * k, Math.cos(w) * k];
      rohr(F, [[dx * 0.05, y + 0.735 + i * 0.003, dz * 0.05], [dx * 0.12, y + 0.93 + 0.06 * (1 - k), dz * 0.12], [dx * 0.24, y + 1.0 + 0.16 * (1 - k), dz * 0.24]], (t) => 0.034 - 0.032 * t, i % 2 ? PAL.fir : gruen, 6, 2);
    }
  }, true);
  // Gesicht und Lampe vorn an der Lok, zur Seite gedreht, damit man es sieht
  b.xf([ax + 0.225, ay + 0.01, 0.15], [0, 0.72, 0], 1.25, () => {
    for (const s of [-1, 1]) {
      F.ball(s * 0.062, 0.05, 0.03, 0.05, weiss, { ...rund, sz: 0.6 });
      F.ball(s * 0.055, 0.048, 0.056, 0.025, tinte, { ...klein, sz: 0.5 });
      F.ball(s * 0.12, -0.02, 0.012, 0.028, rosa, { ...klein, sz: 0.5 });
    }
    rohr(F, [[-0.05, -0.035, 0.04], [0, -0.07, 0.048], [0.05, -0.035, 0.04]], 0.009, tinte, 5, 3);
  });
  F.lathe(ax + 0.06, ay + 0.22, 0, [[0.05, 0], [0.045, 0.12], [0.075, 0.18], [0.075, 0.2], [0.055, 0.2], [0.04, 0.14], [0, 0.14]], tinte, { seg: lod ? 7 : 14 });
  for (const [dx, dy, r] of [[-0.02, 0.5, 0.05], [-0.1, 0.61, 0.07], [-0.22, 0.7, 0.085]]) F.ball(ax + 0.06 + dx, ay + dy, 0, r, weiss, rund);
  L.ball(0.72, y + 0.2, 0.1, 0.04, PAL.brass, { ...rund, sx: 0.6, ...schein });
  L.ball(0.72, y + 0.2, -0.1, 0.04, PAL.brass, { ...rund, sx: 0.6, ...schein });
  // der Wagen mit Ananasringen
  for (const x of [-0.66, -0.36]) rad(x, 0.07, tinte);
  F.rod([-0.2, y + 0.14, 0], [-0.1, y + 0.14, 0], 0.02, chrom, stab);
  F.rbox(-0.51, y + 0.11, 0, 0.6, 0.05, 0.4, 0.02, blau);
  for (const s of [-1, 1]) {
    F.rbox(-0.51, y + 0.155, s * 0.188, 0.6, 0.15, 0.024, 0.01, blau);
    F.rbox(-0.51 + s * 0.288, y + 0.155, 0, 0.024, 0.15, 0.36, 0.01, blau);
    F.box(-0.51, y + 0.215, s * 0.1985, 0.56, 0.03, 0.006, weiss);
  }
  for (let i = 0; i < 4; i++) b.xf([-0.71 + i * 0.135, y + 0.33, 0.01 + (i % 2) * 0.02], [0, 0, Math.PI / 2 - 0.22], 1, () => {
    F.torus(0, 0, 0, 0.11, 0.045, PAL.signYellow, { seg: lod ? 7 : 16, tube: lod ? 4 : 6 });
    if (!lod) for (let k = 0; k < 7; k++) F.rod([Math.sin(k * TAU / 7) * 0.08, 0.042, Math.cos(k * TAU / 7) * 0.08], [Math.sin(k * TAU / 7) * 0.14, 0.03, Math.cos(k * TAU / 7) * 0.14], 0.005, PAL.gold, { seg: 3, caps: true });
  });
  return { w: 1.7, d: 0.76, h: 1.36, fleck: [1.6, 0.7] };
}

// Burghaun. Bestellt, nach der Mahnung bezahlt, nie abgeholt: Adams Schuheinlagen warten seit Jahren.
function schuheinlagen(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.03, 0.96, 0.02, PAL.wall[4]);
  if (!lod) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) F.box(-0.65 + i * 0.26, 0.0275, -0.345 + j * 0.23, 0.258, 0.006, 0.228, weiss);
  // Rückwand mit Uhr und Nummernanzeige
  F.rbox(0, 0.02, -0.42, 1.5, 1.5, 0.06, 0.02, PAL.wall[0]);
  F.rbox(0, 0.02, -0.385, 1.5, 0.08, 0.03, 0.01, PAL.frame);
  F.rod([-0.42, 1.24, -0.395], [-0.42, 1.24, -0.36], 0.15, tinte, { seg: lod ? 10 : 26, caps: true });
  F.rod([-0.42, 1.24, -0.37], [-0.42, 1.24, -0.353], 0.13, weiss, { seg: lod ? 10 : 26, caps: true });
  if (!lod) for (let i = 0; i < 12; i++) F.rod([-0.42 + Math.sin(i * TAU / 12) * 0.1, 1.24 + Math.cos(i * TAU / 12) * 0.1, -0.351], [-0.42 + Math.sin(i * TAU / 12) * 0.118, 1.24 + Math.cos(i * TAU / 12) * 0.118, -0.351], 0.005, tinte, { seg: 4, caps: true });
  F.rod([-0.42, 1.24, -0.349], [-0.36, 1.27, -0.349], 0.009, tinte, stab);
  F.rod([-0.42, 1.24, -0.347], [-0.43, 1.335, -0.347], 0.007, tinte, stab);
  F.ball(-0.42, 1.24, -0.346, 0.013, rot, klein);
  // Spinnweben an der Uhr
  for (let i = 0; i < 4; i++) F.rod([-0.31, 1.33, -0.36], [-0.31 + Math.cos(i * 0.5) * 0.2, 1.33 + 0.02 + Math.sin(i * 0.5) * 0.14, -0.385], 0.003, PAL.concrete, { seg: 3, caps: true });
  for (const k of [0.5, 0.85]) for (let i = 0; i < 3; i++) F.rod([-0.31 + Math.cos(i * 0.5) * 0.2 * k, 1.33 + (0.02 + Math.sin(i * 0.5) * 0.14) * k, -0.36 - 0.025 * k], [-0.31 + Math.cos((i + 1) * 0.5) * 0.2 * k, 1.33 + (0.02 + Math.sin((i + 1) * 0.5) * 0.14) * k, -0.36 - 0.025 * k], 0.003, PAL.concrete, { seg: 3, caps: true });
  // ein Fußabdruck als Ladenschild
  F.rbox(0.36, 1.02, -0.375, 0.42, 0.4, 0.03, 0.03, gruen);
  for (const s of [-1, 1]) {
    F.ball(0.36 + s * 0.09, 1.26, -0.36, 0.065, weiss, { ...rund, sx: 0.8, sz: 0.2 });
    F.ball(0.36 + s * 0.085, 1.13, -0.36, 0.048, weiss, { ...rund, sx: 0.8, sz: 0.2 });
    F.ball(0.36 + s * 0.095, 1.195, -0.36, 0.045, weiss, { ...rund, sx: 0.55, sz: 0.2 });
    for (let i = 0; i < 4; i++) F.ball(0.36 + s * (0.05 + i * 0.03), 1.345 - i * 0.013, -0.36, 0.016 - i * 0.0015, weiss, { ...klein, sz: 0.4 });
  }
  // die Wartebank
  for (const x of [-0.52, 0.52]) for (const z of [-0.24, 0.06]) F.rod([x, 0.02, z], [x * 0.96, 0.4, z * 0.8 - 0.02], 0.018, chrom, stab);
  F.rod([-0.52, 0.395, -0.09], [0.52, 0.395, -0.09], 0.02, chrom, stab);
  for (const x of [-0.27, 0.27]) {
    F.rbox(x, 0.4, -0.09, 0.48, 0.05, 0.38, 0.022, PAL.orange);
    b.xf([x, 0.44, -0.27], [-0.14, 0, 0], 1, () => F.rbox(0, 0, 0, 0.48, 0.36, 0.04, 0.018, PAL.orange));
  }
  // zwei Einlagen sitzen da, eine strickt, eine hält den Abholschein
  const einlage = (s, tun) => b.organisch(() => b.xf([s * 0.26, 0.445, -0.07], [-0.12, s * -0.12, 0], 1, () => {
    const umriss = weicheBahn([[-0.09, 0.02], [0.09, 0.02], [0.115, 0.12], [0.085, 0.3], [0.13, 0.5], [0.12, 0.66], [0.0, 0.76], [-0.125, 0.67], [-0.14, 0.5], [-0.1, 0.3], [-0.115, 0.12]].map(([x, y]) => [x * s * 1.12, y]), lod ? 1 : 3, true);
    if (s < 0) umriss.reverse();
    F.extrude(umriss, -0.025, 0.02, PAL.wood);
    F.extrude(umriss.map(([x, y]) => [x * 0.9, 0.03 + y * 0.93]), 0.012, 0.032, PAL.wall[0]);
    // Polster an Ferse und Ballen
    F.ball(0, 0.14, 0.03, 0.085, rosa, { ...rund, sz: 0.24 });
    b.xf([0, 0.5, 0.034], [0, 0, s * 0.03], 1.2, () => {
      augen(b, 0.042, 0.03, 0.004, 0.018);
      for (const k of [-1, 1]) {
        F.ball(k * 0.072, -0.004, 0, 0.017, rosa, { ...klein, sz: 0.4 });
        F.rod([k * 0.058, 0.064, 0.004], [k * 0.026, 0.07, 0.004], 0.005, tinte, stab);
      }
      rohr(F, [[-0.022, -0.028, 0.002], [0, -0.022, 0.004], [0.022, -0.028, 0.002]], 0.0055, tinte, 4, 2);
      // Lesebrille der Strickerin
      if (s < 0) for (const k of [-1, 1]) ring(F, k * 0.042, 0.026, 0.02, 0.026, 0.0035, PAL.gold, 6);
    });
    // Beinchen baumeln über die Kante
    for (const k of [-1, 1]) {
      rohr(F, [[k * 0.05, 0.03, 0.02], [k * 0.055, 0.035, 0.17], [k * 0.055, -0.12, 0.2]], 0.022, PAL.wood, 7, 4);
      F.ball(k * 0.055, -0.13, 0.22, 0.036, rot, { ...klein, sy: 0.75, sz: 1.3 });
    }
    tun();
  }), FIGUR);
  einlage(-1, () => {
    for (const k of [-1, 1]) {
      rohr(F, [[k * 0.12, 0.36, 0.02], [k * 0.17, 0.28, 0.1], [k * 0.06, 0.29, 0.17]], 0.02, PAL.wood, 7, 4);
      F.rod([k * 0.11, 0.35, 0.21], [-k * 0.05, 0.26, 0.17], 0.006, chrom, stab);
    }
    // ein Schal, der längst auf dem Boden liegt
    for (let i = 0; i < 7; i++) F.bau.xf([0.0, 0.25 - i * 0.082, 0.19 + Math.min(i, 2) * 0.03], [i < 2 ? -0.35 : 0, 0, 0], 1, () => F.rbox(0, -0.042, 0, 0.12 + (i % 2) * 0.004, 0.088, 0.022 + (i % 2) * 0.005, 0.008, i % 2 ? weiss : blau));
  });
  einlage(1, () => {
    rohr(F, [[-0.12, 0.36, 0.02], [-0.18, 0.26, 0.08], [-0.05, 0.25, 0.15]], 0.02, PAL.wood, 7, 4);
    rohr(F, [[0.12, 0.36, 0.02], [0.19, 0.27, 0.08], [0.07, 0.24, 0.15]], 0.02, PAL.wood, 7, 4);
    b.xf([0.01, 0.17, 0.17], [-0.2, 0, 0.08], 1, () => {
      F.rbox(0, 0, 0, 0.16, 0.15, 0.008, 0.003, PAL.signYellow);
      for (let i = 0; i < 3; i++) F.box(-0.01 - (i === 2 ? 0.02 : 0), 0.115 - i * 0.022, 0.0055, i === 2 ? 0.07 : 0.11, 0.008, 0.003, PAL.granite);
      F.ball(0.045, 0.035, 0.005, 0.02, rot, { ...klein, sz: 0.2 });
    });
  });
  // die Glocke, die niemand läutet, auf dem Tresen rechts
  F.rbox(0.68, 0.02, 0.24, 0.2, 0.56, 0.3, 0.025, PAL.walnut);
  F.rbox(0.68, 0.575, 0.24, 0.25, 0.04, 0.36, 0.015, hellholz);
  F.lathe(0.68, 0.613, 0.26, [[0.07, 0], [0.066, 0.02], [0.056, 0.05], [0.026, 0.076], [0, 0.08]], PAL.brass, { seg: lod ? 8 : 16 });
  F.ball(0.68, 0.7, 0.26, 0.013, PAL.brass, klein);
  F.lathe(0.68, 0.613, 0.13, [[0.04, 0], [0.036, 0.09], [0.03, 0.09], [0.03, 0.02]], blau, { seg: lod ? 7 : 12, top: false });
  L.rod([0.68, 0.625, 0.13], [0.7, 0.8, 0.12], 0.008, PAL.signYellow, { seg: 5, caps: true, flat: true });
  return { w: 1.64, d: 0.98, h: 1.54, fleck: [1.5, 0.9] };
}

const stuecke = { skibike, kamerabett, kabelwache, rohbeton, autobahnasmr, limotorte, eismikro, schrankencamp, kleinewelt, loeffelschleife, ananaszug, schuheinlagen };
export const ortsstueckeKleinorte5 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
