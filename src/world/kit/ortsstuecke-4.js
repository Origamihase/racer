// Vierte Reihe der kleinen Stücke am Platz. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite
// nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken.js.
import { PAL } from './palette.js';
import { ziffern } from './ortsstuecke-2.js';
import { rohr, baer } from './ortsstuecke-3.js';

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

// Mainz. Der verschenkte Regiestuhl muss noch einmal zur Unterschrift.
function regiestuhl({ F, lod }) {
  for (const z of [-0.26, 0.26]) {
    F.rod([-0.4, 0.05, z], [0.38, 0.72, z], 0.032, hellholz, stab);
    F.rod([0.4, 0.05, z + 0.05], [-0.38, 0.72, z + 0.05], 0.032, hellholz, stab);
  }
  for (const s of [-1, 1]) {
    F.rbox(s * 0.4, 0, 0.025, 0.09, 0.07, 0.74, 0.02, holz);
    F.rbox(s * 0.4, 0.7, 0.025, 0.08, 0.06, 0.66, 0.02, holz);
    for (const z of [-0.25, 0.3]) F.box(s * 0.4, 0.75, z, 0.05, z < 0 ? 0.76 : 0.24, 0.05, hellholz);
    F.rbox(s * 0.4, 0.98, 0.025, 0.11, 0.045, 0.7, 0.02, holz);
  }
  F.rbox(0, 0.715, 0.025, 0.74, 0.035, 0.54, 0.01, PAL.lavendel[1]);
  F.rbox(0, 1.12, -0.25, 0.92, 0.35, 0.065, 0.02, PAL.lavendel[1]);
  // die Unterschrift: ein schwungvoller Zug auf der Lehne
  const zug = [[-0.32, 1.2], [-0.24, 1.38], [-0.2, 1.22], [-0.1, 1.33], [-0.04, 1.22], [0.05, 1.32], [0.1, 1.23], [0.2, 1.3], [0.33, 1.26]];
  rohr(F, (lod ? zug.filter((_, i) => i % 2 === 0) : zug).map(([x, y]) => [x, y, -0.212]), 0.013, weiss, 4);
  F.rod([-0.3, 1.165, -0.212], [0.3, 1.18, -0.212], 0.009, weiss, { seg: 4, caps: true });
  // der dicke Filzstift lehnt am Stuhl
  F.rod([0.62, 0.075, 0.42], [0.5, 0.86, 0.2], 0.07, tinte, { seg: lod ? 6 : 10, caps: true });
  F.rod([0.524, 0.7, 0.244], [0.496, 0.89, 0.193], 0.08, rot, { seg: lod ? 6 : 10, caps: true });
  F.cyl(0.624, 0, 0.427, 0.03, 0.055, 0.1, weiss, { seg: 7 });
  return { w: 1.44, d: 1.1, h: 1.6, fleck: [1.2, 1.0] };
}

// Eine sitzende Katze, 62 cm hoch, Schwanz um die Pfoten
function katze(F, lod, fell, bauch) {
  F.ball(0, 0.18, -0.03, 0.17, fell, { ...rund, sy: 1.1, sz: 1.15 });
  F.ball(0, 0.32, 0.03, 0.125, fell, { ...rund, sy: 1.15 });
  F.ball(0, 0.26, 0.09, 0.095, bauch, { ...rund, sy: 1.4 });
  F.ball(0, 0.5, 0.05, 0.135, fell, { ...rund, sx: 1.12 });
  for (const s of [-1, 1]) {
    F.rod([s * 0.06, 0.26, 0.11], [s * 0.065, 0.03, 0.15], 0.036, fell, { seg: 5, caps: true });
    F.ball(s * 0.065, 0.033, 0.165, 0.04, bauch, klein);
    F.tri([s * 0.14, 0.57, 0.05], [s * 0.02, 0.62, 0.05], [s * 0.115, 0.71, 0.03], fell, { beide: true });
    F.ball(s * 0.055, 0.52, 0.175, 0.021, tinte, klein);
  }
  F.ball(0, 0.465, 0.172, 0.05, bauch, { ...klein, sx: 1.3, sy: 0.7 });
  F.ball(0, 0.485, 0.213, 0.014, PAL.blossom[0], klein);
  rohr(F, [[0.08, 0.05, -0.16], [0.2, 0.045, -0.1], [0.24, 0.045, 0.04], [0.19, 0.045, 0.16]], 0.038, fell, lod ? 4 : 6);
}

// Valletta. Die erste Katze kommt immer wieder, die zweite nimmt die Karte.
function kartenkatzen(b) {
  const { F, lod } = b;
  F.rbox(0, 0, -0.06, 1.5, 0.5, 0.52, 0.04, PAL.wall[1]);
  F.rbox(0, 0.48, -0.06, 1.6, 0.08, 0.62, 0.03, PAL.wall[0]);
  if (!lod) for (const [x, y] of [[-0.45, 0.12], [0.1, 0.12], [0.5, 0.3], [-0.12, 0.3]]) F.rbox(x, y, 0.202, 0.42, 0.13, 0.02, 0.008, PAL.wall[0]);
  b.xf([-0.4, 0.56, -0.06], [0, 0.3, 0], 1.15, () => katze(F, lod, PAL.kuerbis[1], weiss));
  b.xf([0.38, 0.56, -0.06], [0, -0.2, 0], 1.15, () => katze(F, lod, PAL.darkMetal, PAL.stone));
  // die Visitenkarte im Maul, mit Kopf und drei Zeilen
  b.xf([0.38, 0.56, -0.06], [0, -0.2, 0], 1.15, () => {
    F.box(0, 0.33, 0.232, 0.25, 0.14, 0.012, weiss);
    F.disc(-0.075, 0.405, 0.2425, 0.035, PAL.wall[2], { seg: 8 });
    F.box(-0.075, 0.43, 0.243, 0.018, 0.03, 0.008, PAL.timber);
    if (!lod) for (const [y, w] of [[0.43, 0.1], [0.4, 0.12], [0.37, 0.08]]) F.box(0.035, y, 0.242, w, 0.012, 0.008, tinte);
  });
  return { w: 1.7, d: 0.84, h: 1.42, fleck: [1.6, 0.8] };
}

// Frankfurt. Erst die Fortsetzung, dann endlich Band eins.
function bandeins({ F, lod }) {
  F.rbox(0, 0, 0, 1.5, 0.3, 0.7, 0.04, holz);
  F.rbox(0, 0.28, 0, 1.58, 0.06, 0.78, 0.02, hellholz);
  const buch = (x, farbe, zahl, dick) => {
    F.rbox(x, 0.34, 0.02, 0.62, 0.92, dick, 0.02, farbe);
    F.box(x + 0.02, 0.37, 0.02, 0.605, 0.86, dick - 0.07, PAL.chalk);
    F.box(x - 0.24, 0.35, dick / 2 + 0.02, 0.035, 0.9, 0.012, PAL.gold);
    F.rbox(x + 0.04, 0.6, dick / 2 + 0.02, 0.36, 0.46, 0.02, 0.008, PAL.chalk);
    ziffern(F, zahl, x + 0.04, 0.68, dick / 2 + 0.036, 0.3, tinte);
    if (!lod) for (const y of [1.14, 0.46]) F.box(x + 0.04, y, dick / 2 + 0.022, 0.34, 0.03, 0.012, PAL.gold);
  };
  buch(0.36, blau, '2', 0.26);
  buch(-0.36, rot, '1', 0.3);
  // Lesezeichen in Band zwei, Schleife auf Band eins
  for (const [x, c, h] of [[0.42, senf, 0.12], [0.52, rot, 0.08], [0.3, gruen, 0.1]]) F.box(x, 1.2, 0.02, 0.05, h, 0.014, c);
  for (const s of [-1, 1]) {
    F.ball(-0.36 + s * 0.1, 1.33, 0.02, 0.09, senf, { ...rund, sy: 0.7, sz: 0.5 });
    F.tri([-0.36, 1.29, 0.176], [-0.36 + s * 0.05, 1.12, 0.178], [-0.36 + s * 0.12, 1.14, 0.178], senf, { beide: true });
  }
  F.ball(-0.36, 1.31, 0.02, 0.05, PAL.orange, klein);
  return { w: 1.66, d: 0.86, h: 1.46, fleck: [1.6, 0.8] };
}

// Wiesbaden. Im Automaten liegt eine Uhr, heraus kommen Nieten mit Flaggen.
function uhrenautomat({ F, lod }) {
  const z0 = -0.14;
  F.rbox(0, 0, z0, 0.92, 0.62, 0.66, 0.05, rot);
  F.rbox(0, 0.6, z0, 0.98, 0.07, 0.72, 0.03, senf);
  for (const s of [-1, 1]) for (const z of [-0.29, 0.29]) F.box(s * 0.43, 0.66, z0 + z, 0.055, 0.82, 0.055, chrom);
  F.box(0, 0.66, z0 - 0.265, 0.8, 0.82, 0.03, PAL.marine);
  F.rbox(0, 1.46, z0, 0.98, 0.2, 0.72, 0.05, rot);
  for (let i = 0; i < (lod ? 4 : 7); i++) F.ball(-0.39 + (i * 0.78) / (lod ? 3 : 6), 1.56, z0 + 0.365, 0.035, i % 2 ? weiss : senf, klein);
  // die goldene Uhr auf dem Kissen, darüber der Greifer
  F.rbox(0, 0.665, z0 + 0.05, 0.46, 0.12, 0.34, 0.05, PAL.lavendel[1]);
  F.box(0, 0.78, z0 + 0.06, 0.1, 0.46, 0.03, PAL.timber);
  F.rod([0, 1.0, z0 + 0.05], [0, 1.0, z0 + 0.12], 0.14, PAL.gold, { seg: lod ? 8 : 16, caps: true });
  F.disc(0, 1.0, z0 + 0.126, 0.11, weiss, { seg: lod ? 8 : 16 });
  F.box(0, 1.0, z0 + 0.133, 0.014, 0.085, 0.008, tinte);
  F.box(0.03, 0.993, z0 + 0.133, 0.07, 0.014, 0.0085, tinte);
  F.rod([0.2, 1.4, z0 - 0.27], [0.2, 1.4, z0 - 0.05], 0.026, chrom, stab);
  F.rod([0.2, 1.4, z0 - 0.08], [0.2, 1.3, z0 - 0.08], 0.018, chrom, stab);
  F.ball(0.2, 1.3, z0 - 0.08, 0.05, chrom, klein);
  for (const w of [0, 2.1, 4.2]) rohr(F, [[0.2, 1.29, z0 - 0.08], [0.2 + 0.1 * Math.cos(w), 1.21, z0 - 0.08 + 0.1 * Math.sin(w)], [0.2 + 0.05 * Math.cos(w), 1.12, z0 - 0.08 + 0.05 * Math.sin(w)]], 0.014, chrom, 4);
  F.rbox(-0.18, 0.14, z0 + 0.33, 0.34, 0.24, 0.03, 0.01, tinte);
  F.rod([0.22, 0.34, z0 + 0.33], [0.22, 0.34, z0 + 0.37], 0.07, chrom, { seg: 9, caps: true });
  // drei Nieten: Bolivien, Kuba, Argentinien
  const zettel = (x, y, z, h, farben) => farben.forEach((c, i) => F.box(x, y + ((farben.length - 1 - i) * h) / farben.length, z, 0.3, h / farben.length, 0.02, c));
  zettel(-0.5, 0.05, 0.4, 0.2, [rot, PAL.signYellow, gruen]);
  zettel(0.0, 0.05, 0.46, 0.2, [PAL.signBlue, weiss, PAL.signBlue, weiss, PAL.signBlue]);
  F.tri([-0.15, 0.052, 0.472], [-0.15, 0.248, 0.472], [-0.01, 0.15, 0.472], rot, { beide: true });
  zettel(0.5, 0.05, 0.4, 0.2, [PAL.skyTop, weiss, PAL.skyTop]);
  F.disc(0.5, 0.15, 0.412, 0.024, PAL.gold, { seg: 7 });
  for (const [x, z] of [[-0.5, 0.4], [0, 0.46], [0.5, 0.4]]) F.box(x, 0, z, 0.2, 0.052, 0.09, tinte);
  for (const [x, z, c] of [[-0.26, 0.4, blau], [0.24, 0.38, rot], [0.72, 0.28, gruen]]) F.ball(x, 0.066, z, 0.064, c, rund);
  return { w: 1.64, d: 1.06, h: 1.68, fleck: [1.4, 1.0] };
}

// New York. Die kleine Werbefläche hinten sieht zwischen den großen fast niemand.
function verdecktewerbung({ F, lod }) {
  F.rbox(0, 0, -0.05, 1.5, 0.08, 0.8, 0.03, PAL.granite);
  const tafel = (x, y, z, w, h) => {
    for (const s of w > 0.6 ? [-1, 1] : [0]) F.box(x + s * w * 0.32, 0.06, z - 0.03, 0.06, y - 0.03, 0.06, PAL.darkMetal);
    F.rbox(x, y, z, w, h, 0.1, 0.02, tinte);
  };
  // hinten: Glückwunsch zum Geburtstag
  tafel(0.02, 1.2, -0.32, 0.56, 0.44);
  F.box(0.02, 1.24, -0.266, 0.49, 0.36, 0.01, PAL.blossom[0]);
  F.rbox(0.02, 1.3, -0.255, 0.22, 0.1, 0.02, 0.01, weiss);
  for (const x of [-0.05, 0.02, 0.09]) {
    F.box(x, 1.4, -0.255, 0.018, 0.07, 0.012, blau);
    F.ball(x, 1.49, -0.255, 0.018, PAL.orange, klein);
  }
  // vorn links ein Burger, vorn rechts ein Turnschuh
  tafel(-0.39, 0.4, 0.06, 0.7, 0.98);
  F.box(-0.39, 0.45, 0.116, 0.62, 0.88, 0.01, PAL.signYellow);
  F.ball(-0.39, 0.93, 0.11, 0.21, PAL.kuerbis[1], { ...rund, sy: 0.62, sz: 0.25 });
  for (const [y, h, c, w] of [[0.84, 0.05, gruen, 0.46], [0.78, 0.06, rot, 0.4], [0.7, 0.08, PAL.timber, 0.42], [0.6, 0.1, PAL.kuerbis[1], 0.42]]) F.rbox(-0.39, y, 0.13, w, h, 0.05, 0.02, c);
  if (!lod) for (const [x, y] of [[-0.47, 1.0], [-0.38, 1.03], [-0.3, 0.99]]) F.ball(x, y, 0.158, 0.012, weiss, klein);
  tafel(0.43, 0.52, 0.1, 0.72, 0.8);
  F.box(0.43, 0.57, 0.156, 0.64, 0.7, 0.01, blau);
  F.rbox(0.43, 0.74, 0.17, 0.48, 0.055, 0.04, 0.015, weiss);
  F.rbox(0.4, 0.79, 0.168, 0.4, 0.12, 0.035, 0.03, rot);
  F.rbox(0.29, 0.86, 0.168, 0.2, 0.2, 0.034, 0.03, rot);
  if (!lod) for (const y of [0.9, 0.96]) F.box(0.39, y - 0.03, 0.188, 0.1, 0.018, 0.01, weiss);
  // Lichterketten um die beiden großen Rahmen
  if (!lod) for (const [x, y, z, w, h] of [[-0.39, 0.4, 0.11, 0.7, 0.98], [0.43, 0.52, 0.15, 0.72, 0.8]]) for (let i = 0; i < 5; i++) for (const s of [0, 1]) {
    F.ball(x - w / 2 + 0.05 + (i * (w - 0.1)) / 4, y + 0.02 + s * (h - 0.04), z + 0.004, 0.018, PAL.brass, klein);
  }
  return { w: 1.7, d: 0.96, h: 1.7, fleck: [1.6, 0.9] };
}

// Wolfsburg. Die Linie 380 fährt in Wolfsburg nach Wolfsburg.
function linie380({ F, lod }) {
  const n = lod ? 7 : 12;
  F.rbox(-0.1, 0.13, -0.12, 1.46, 0.36, 0.5, 0.06, gruen);
  F.rbox(-0.1, 0.46, -0.12, 1.42, 0.36, 0.47, 0.06, weiss);
  F.rbox(-0.1, 0.8, -0.12, 1.3, 0.05, 0.4, 0.02, gruen);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.box(-0.36 + i * 0.27, 0.51, -0.12 + s * 0.236, 0.22, 0.2, 0.012, PAL.glassDark);
  for (const z of [0.135]) F.box(-0.68, 0.2, z, 0.17, 0.5, 0.012, PAL.glass);
  F.box(0.61, 0.5, -0.12, 0.02, 0.24, 0.38, PAL.glassDark);
  for (const s of [-1, 1]) {
    F.ball(0.625, 0.27, -0.12 + s * 0.17, 0.045, PAL.brass, klein);
    for (const x of [-0.5, 0.34]) {
      F.rod([x, 0.135, -0.12 + s * 0.17], [x, 0.135, -0.12 + s * 0.26], 0.135, tinte, { seg: n, caps: true });
      F.rod([x, 0.135, -0.12 + s * 0.2], [x, 0.135, -0.12 + s * 0.268], 0.065, chrom, { seg: 8, caps: true });
    }
  }
  // Anzeige über den Fenstern
  F.rbox(0.05, 0.7, 0.115, 0.5, 0.13, 0.03, 0.01, tinte);
  ziffern(F, '380', -0.02, 0.72, 0.134, 0.085, PAL.brass);
  F.tri([0.17, 0.735, 0.134], [0.17, 0.795, 0.134], [0.24, 0.765, 0.134], PAL.brass, { beide: true });
  // Haltestelle mit Pfeil im Kreis: Abfahrt und Ziel sind gleich
  F.cyl(0.62, 0, 0.32, 0.17, 0.15, 0.06, PAL.stone, { seg: 9 });
  F.cyl(0.62, 0.05, 0.32, 0.027, 0.027, 1.2, chrom, { seg: 6 });
  F.rbox(0.62, 0.72, 0.345, 0.38, 0.26, 0.03, 0.01, tinte);
  ziffern(F, '380', 0.62, 0.77, 0.366, 0.15, PAL.brass);
  F.rod([0.62, 1.33, 0.3], [0.62, 1.33, 0.34], 0.23, PAL.signYellow, { seg: lod ? 9 : 16, caps: true });
  const p = (i) => [0.62 + 0.13 * Math.cos(0.5 + i * 0.52), 1.33 + 0.13 * Math.sin(0.5 + i * 0.52), 0.35];
  const e = 10;
  for (let i = 0; i < e; i++) F.rod(p(i), p(i + 1), 0.022, PAL.fir, stab);
  F.tri([0.62 + 0.06, 1.33 - 0.05, 0.354], [0.62 + 0.2, 1.33 - 0.09, 0.354], [0.62 + 0.15, 1.33 + 0.045, 0.354], PAL.fir, { beide: true });
  return { w: 1.76, d: 0.98, h: 1.6, fleck: [1.7, 0.9] };
}

// Essen. Auf dem Brettspiel stehen Gummibärchen, eins fehlt schon.
function gummibrett(b) {
  const { F, lod } = b;
  for (const x of [-0.6, 0.6]) for (const z of [-0.36, 0.36]) {
    F.rod([x, 0.03, z], [x * 0.94, 0.56, z * 0.94], 0.045, holz, stab);
    F.cyl(x, 0, z, 0.06, 0.055, 0.05, tinte, { seg: 7 });
  }
  F.rbox(0, 0.54, 0, 1.5, 0.08, 1.02, 0.04, hellholz);
  F.rbox(0, 0.62, 0, 1.24, 0.03, 0.82, 0.01, PAL.fir);
  // Rundweg aus Feldern
  const n = 14;
  const feld = (i) => {
    const w = (i / n) * Math.PI * 2;
    return [0.46 * Math.cos(w), 0.29 * Math.sin(w)];
  };
  for (let i = 0; i < n; i++) F.cyl(feld(i)[0], 0.648, feld(i)[1], 0.062, 0.062, 0.012, i % 4 === 0 ? rot : PAL.haze, { seg: lod ? 6 : 10 });
  for (const [i, c, w] of [[1, rot, -0.3], [3, gruen, 0], [5, PAL.signYellow, 0.3], [8, PAL.orange, 0.4], [11, weiss, -0.1]]) {
    const [x, z] = feld(i);
    b.xf([x, 0.665, z], [0, w, 0], 1.12, () => baer(F, lod, c));
  }
  // in der Mitte ein kleines Tor aus Japan, Würfel davor
  for (const s of [-1, 1]) F.rod([s * 0.13, 0.64, -0.02], [s * 0.11, 0.98, -0.02], 0.022, rot, stab);
  F.rbox(0, 0.97, -0.02, 0.42, 0.04, 0.07, 0.015, tinte);
  F.rbox(0, 0.88, -0.02, 0.3, 0.03, 0.04, 0.01, rot);
  F.rbox(0.68, 0.62, 0.38, 0.1, 0.1, 0.1, 0.015, weiss);
  F.ball(0.68, 0.67, 0.432, 0.016, tinte, klein);
  // offene Tüte
  F.rbox(-0.62, 0.62, 0.34, 0.2, 0.3, 0.1, 0.03, PAL.gold);
  for (const [x, c] of [[-0.67, rot], [-0.61, gruen], [-0.56, PAL.orange]]) F.ball(x, 0.93, 0.34, 0.035, c, klein);
  F.disc(-0.62, 0.78, 0.396, 0.055, rot, { seg: 8 });
  return { w: 1.58, d: 1.12, h: 1.12, fleck: [1.5, 1.0] };
}

// Ravensburg. Zweimal dieselbe Treppe, das kann nur ein Filmfehler sein.
function filmfehler({ F, lod }) {
  const stufen = 5;
  for (const x of [-0.43, 0.43]) {
    for (let i = 0; i < stufen; i++) F.box(x, 0, 0.12 - i * 0.14, 0.66 - i * 0.002, 0.14 * (i + 1), 0.14 + 0.001 * i, i % 2 ? PAL.stone : PAL.wall[0]);
    for (const s of [-1, 1]) F.rod([x + s * 0.3, 0.13, 0.14], [x + s * 0.3, 0.48, 0.14], 0.018, tinte, stab), F.rod([x + s * 0.3, 0.69, -0.44], [x + s * 0.3, 1.04, -0.44], 0.018, tinte, stab), F.rod([x + s * 0.3, 0.47, 0.15], [x + s * 0.3, 1.05, -0.45], 0.024, tinte, stab);
    // derselbe Blumentopf auf derselben Stufe
    F.lathe(x - 0.16, 0.42, -0.16, [[0.055, 0], [0.075, 0.12]], PAL.roof[2], { seg: 7 });
    F.ball(x - 0.16, 0.6, -0.16, 0.08, gruen, klein);
    F.ball(x - 0.13, 0.66, -0.12, 0.035, rot, klein);
    F.ball(x - 0.2, 0.645, -0.14, 0.035, rot, klein);
  }
  // Filmklappe davor
  F.rod([-0.19, 0.03, 0.34], [-0.19, 0.42, 0.42], 0.018, holz, stab);
  F.rod([0.19, 0.03, 0.34], [0.19, 0.42, 0.42], 0.018, holz, stab);
  F.rbox(0, 0.2, 0.46, 0.56, 0.36, 0.045, 0.01, tinte);
  F.box(0, 0.38, 0.485, 0.5, 0.012, 0.01, weiss);
  ziffern(F, '2', -0.14, 0.235, 0.486, 0.12, weiss);
  F.rod([0.06, 0.24, 0.49], [0.2, 0.35, 0.49], 0.012, rot, { seg: 4, caps: true });
  F.rod([0.06, 0.35, 0.49], [0.2, 0.24, 0.49], 0.012, rot, { seg: 4, caps: true });
  F.box(0, 0.562, 0.46, 0.55, 0.055, 0.04, weiss);
  F.rod([-0.26, 0.64, 0.46], [0.24, 0.84, 0.46], 0.036, weiss, { seg: 4, caps: true });
  F.ball(-0.25, 0.63, 0.46, 0.05, chrom, klein);
  for (let i = 0; i < 4; i++) {
    F.box(-0.2 + i * 0.14, 0.566, 0.482, 0.06, 0.045, 0.008, tinte);
    F.rod([-0.2 + i * 0.125, 0.664 + i * 0.05, 0.46], [-0.145 + i * 0.125, 0.686 + i * 0.05, 0.46], 0.0395, tinte, { seg: 4, caps: true });
  }
  return { w: 1.6, d: 1.06, h: 1.12, fleck: [1.5, 1.0] };
}

// Kiel. Die Trophäensammlung vom Fahrgeschäft: Handys, die nie jemand abgeholt hat.
function handypokale({ F, lod }) {
  F.rbox(0, 0, -0.08, 1.46, 0.4, 0.62, 0.04, PAL.signBlue);
  F.rbox(0, 0.38, -0.08, 1.54, 0.05, 0.7, 0.02, senf);
  F.rbox(0, 0.42, -0.24, 1.38, 0.3, 0.34, 0.03, PAL.marine);
  F.rbox(0, 0.71, -0.24, 1.44, 0.04, 0.38, 0.02, senf);
  const pokal = (x, y, z, farbe, bild, kipp) => {
    F.rbox(x, y, z, 0.24, 0.11, 0.16, 0.02, holz);
    F.box(x, y + 0.03, z + 0.083, 0.15, 0.05, 0.01, PAL.brass);
    F.lathe(x, y + 0.105, z, [[0.07, 0], [0.025, 0.03], [0.025, 0.09], [0.075, 0.14]], PAL.gold, { seg: lod ? 6 : 9 });
    F.rbox(x, y + 0.235, z, 0.19, 0.36, 0.035, 0.015, farbe);
    F.box(x, y + 0.265, z + 0.02, 0.16, 0.29, 0.008, bild);
    // der Sprung im Bildschirm
    if (!lod && kipp) for (const [dx, dy] of [[0.06, 0.1], [-0.07, 0.07], [0.03, -0.12], [-0.05, -0.08]]) F.rod([x + 0.02, y + 0.42, z + 0.027], [x + 0.02 + dx * 0.8, y + 0.42 + dy, z + 0.027], 0.005, weiss, { seg: 3, caps: true });
  };
  pokal(-0.5, 0.43, 0.12, tinte, PAL.skyTop, true);
  pokal(0, 0.43, 0.12, rot, PAL.haze, false);
  pokal(0.5, 0.43, 0.12, PAL.lavendel[1], PAL.glassDark, true);
  pokal(-0.27, 0.75, -0.24, weiss, gruen, false);
  pokal(0.27, 0.75, -0.24, PAL.gold, PAL.skyHorizon, true);
  // eins klingelt noch
  for (const s of [-1, 1]) for (const r of lod ? [0.17] : [0.15, 0.2]) {
    const p = (w) => [0.27 + s * r * Math.cos(w), 1.17 + r * Math.sin(w), -0.24];
    F.rod(p(-0.5), p(0), 0.012, rot, stab);
    F.rod(p(0), p(0.5), 0.012, rot, stab);
  }
  for (const s of [-1, 1]) F.rod([0.27 + s * 0.09, 1.17, -0.24], [0.27 + s * 0.2, 1.17, -0.24], 0.008, rot, { seg: 4, caps: true });
  return { w: 1.62, d: 0.86, h: 1.42, fleck: [1.5, 0.8] };
}

// Landshut. Um sechs Uhr früh liegt schon ein Handtuch auf der Tribüne.
function handtuchplatz({ F, lod }) {
  for (const x of [-0.7, 0.7]) {
    F.box(x, 0, 0.22, 0.09, 0.4, 0.34, PAL.granite);
    F.box(x, 0, -0.3, 0.09, 0.78, 0.34, PAL.granite);
  }
  for (const [y, z] of [[0.4, 0.13], [0.4, 0.32], [0.78, -0.39], [0.78, -0.2]]) F.rbox(0, y, z, 1.62, 0.055, 0.17, 0.02, hellholz);
  // das gestreifte Handtuch hängt vorn über die Kante
  const n = lod ? 5 : 9;
  const w = 0.78 / n;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? weiss : blau;
    const x = -0.16 + (i - (n - 1) / 2) * w;
    F.box(x, 0.456, 0.225, w, 0.022, 0.37, c);
    F.box(x, 0.2, 0.416, w, 0.278, 0.018, c);
    if (!lod) for (const d of [-0.25, 0.25]) F.box(x + d * w, 0.165, 0.416, 0.012, 0.036, 0.01, c);
  }
  // der Wecker steht auf sechs
  F.rod([0.52, 0.62, 0.17], [0.52, 0.62, 0.27], 0.15, rot, { seg: lod ? 9 : 16, caps: true });
  F.disc(0.52, 0.62, 0.277, 0.12, weiss, { seg: lod ? 9 : 16 });
  F.box(0.52, 0.62, 0.284, 0.014, 0.1, 0.008, tinte);
  F.box(0.52, 0.55, 0.284, 0.022, 0.07, 0.008, tinte);
  for (const s of [-1, 1]) {
    F.ball(0.52 + s * 0.09, 0.775, 0.22, 0.055, PAL.gold, klein);
    F.rod([0.52 + s * 0.08, 0.49, 0.22], [0.52 + s * 0.12, 0.456, 0.22], 0.02, tinte, stab);
  }
  // Wimpel an der oberen Reihe
  F.rod([-0.62, 0.8, -0.3], [-0.62, 1.42, -0.3], 0.016, holz, stab);
  F.tri([-0.62, 1.41, -0.3], [-0.62, 1.15, -0.3], [-0.24, 1.27, -0.27], senf, { beide: true });
  return { w: 1.7, d: 1.02, h: 1.46, fleck: [1.6, 0.9] };
}

// Palma. Strom vom Baum: Steckdose in der Rinde, der Stream läuft.
function baumstrom({ F, lod }) {
  const [bx, bz] = [-0.32, -0.1];
  F.lathe(bx, 0, bz, [[0.38, 0], [0.25, 0.14], [0.2, 0.5], [0.19, 1.0], [0.21, 1.16]], PAL.trunk, { seg: lod ? 7 : 11 });
  F.disc(bx, 1.165, bz, 0.2, hellholz, { up: true, seg: lod ? 7 : 11 });
  F.rod([bx - 0.05, 0.85, bz], [bx - 0.4, 1.25, bz - 0.05], 0.07, PAL.trunk, { r1: 0.04, seg: 6, caps: true });
  F.rod([bx + 0.08, 0.98, bz - 0.06], [bx + 0.34, 1.35, bz - 0.12], 0.06, PAL.trunk, { r1: 0.035, seg: 6, caps: true });
  for (const [x, y, z, r] of [[-0.6, 1.4, -0.14, 0.21], [0.0, 1.44, -0.24, 0.24], [-0.32, 1.47, -0.14, 0.31]]) F.ball(x, y, z, r, PAL.crown[1], { ...rund, sy: 0.8, laub: false });
  // Steckdose mit Stecker
  F.rbox(bx, 0.62, bz + 0.2, 0.24, 0.24, 0.05, 0.02, weiss);
  F.rod([bx, 0.74, bz + 0.22], [bx, 0.74, bz + 0.232], 0.085, PAL.stone, { seg: 10, caps: true });
  F.rod([bx, 0.74, bz + 0.225], [bx, 0.74, bz + 0.32], 0.055, tinte, { seg: 8, caps: true });
  rohr(F, [[bx, 0.74, bz + 0.31], [bx + 0.03, 0.66, bz + 0.38], [bx + 0.06, 0.24, bz + 0.42], [bx + 0.16, 0.04, bz + 0.46], [bx + 0.4, 0.03, bz + 0.5], [bx + 0.6, 0.12, bz + 0.36], [bx + 0.62, 0.46, bz + 0.3]], 0.018, rot, 5);
  // Hocker mit Laptop, im Bild Adam mit dem Zeichen für live
  for (const [x, z] of [[0.22, 0.24], [0.66, 0.24], [0.22, -0.08], [0.66, -0.08]]) F.rod([x, 0.01, z], [0.44 + (x - 0.44) * 0.8, 0.44, 0.08 + (z - 0.08) * 0.8], 0.026, holz, stab);
  F.rbox(0.44, 0.43, 0.08, 0.6, 0.05, 0.46, 0.03, senf);
  F.rbox(0.44, 0.48, 0.12, 0.48, 0.03, 0.32, 0.01, chrom);
  F.box(0.44, 0.508, 0.14, 0.4, 0.008, 0.18, tinte);
  F.rbox(0.44, 0.5, -0.05, 0.5, 0.36, 0.03, 0.01, chrom);
  F.box(0.44, 0.535, -0.032, 0.44, 0.29, 0.008, PAL.skyTop);
  F.ball(0.44, 0.7, -0.026, 0.06, PAL.wall[2], { ...rund, sz: 0.25 });
  F.box(0.44, 0.755, -0.022, 0.026, 0.045, 0.01, PAL.timber);
  F.box(0.44, 0.54, -0.024, 0.15, 0.1, 0.01, tinte);
  F.rbox(0.3, 0.765, -0.024, 0.1, 0.04, 0.01, 0.004, rot);
  return { w: 1.66, d: 1.04, h: 1.74, fleck: [1.5, 1.0] };
}

// Hameln. „Die wachsen da rein“: kleiner Ritter, großes Schwert, Messlatte.
function reinwachsritter({ F, lod }) {
  F.rbox(-0.46, 0, -0.2, 0.5, 0.06, 0.4, 0.02, holz);
  F.rbox(-0.46, 0.05, -0.24, 0.32, 1.7, 0.05, 0.015, PAL.haze);
  for (let i = 1; i < (lod ? 5 : 16); i++) {
    const gross = lod || i % 5 === 0;
    F.box(-0.46 - (gross ? 0.05 : 0.1), i * (lod ? 0.4 : 0.1) + 0.02, -0.211, gross ? 0.2 : 0.1, 0.016, 0.01, gross ? rot : tinte);
  }
  F.tri([-0.28, 0.94, -0.205], [-0.44, 0.9, -0.205], [-0.28, 0.86, -0.205], blau, { beide: true });
  // der Ritter, kaum halb so hoch wie sein Schwert
  const x = 0.05;
  for (const s of [-1, 1]) {
    F.rod([x + s * 0.09, 0.05, 0.02], [x + s * 0.09, 0.28, 0], 0.07, chrom, { seg: 7, caps: true });
    F.rbox(x + s * 0.09, 0, 0.05, 0.13, 0.08, 0.22, 0.04, PAL.darkMetal);
  }
  F.lathe(x, 0.24, 0, [[0.21, 0], [0.17, 0.12], [0.19, 0.32], [0.09, 0.38]], [rot, rot, chrom], { seg: lod ? 8 : 12 });
  F.box(x, 0.38, 0.185, 0.05, 0.16, 0.012, weiss);
  F.box(x, 0.45, 0.186, 0.14, 0.045, 0.012, weiss);
  F.ball(x, 0.74, 0, 0.175, chrom, { ws: lod ? 7 : 12, hs: 6 });
  F.rbox(x, 0.71, 0.125, 0.25, 0.06, 0.07, 0.015, tinte);
  for (const s of [-1, 1]) F.ball(x + s * 0.055, 0.74, 0.163, 0.018, weiss, klein);
  F.rod([x, 0.9, 0], [x - 0.02, 1.0, -0.04], 0.03, rot, { r1: 0.05, seg: 6, caps: true });
  F.ball(x - 0.04, 1.02, -0.08, 0.065, rot, klein);
  F.rod([x - 0.17, 0.52, 0], [x - 0.24, 0.3, 0.06], 0.05, chrom, stab);
  F.rod([x + 0.16, 0.52, 0], [x + 0.36, 0.44, 0.13], 0.05, chrom, stab);
  F.ball(x + 0.38, 0.44, 0.14, 0.065, PAL.darkMetal, klein);
  // das Schwert, Spitze oben
  const [sx, sz] = [x + 0.41, 0.17];
  F.cyl(sx, 0.02, sz, 0.03, 0.03, 0.5, PAL.timber, { seg: 7 });
  F.ball(sx, 0.05, sz, 0.05, PAL.gold, klein);
  F.rbox(sx, 0.51, sz, 0.42, 0.06, 0.08, 0.02, PAL.gold);
  F.box(sx, 0.57, sz, 0.12, 1.02, 0.035, PAL.skyHorizon);
  F.box(sx, 0.6, sz, 0.03, 0.92, 0.043, chrom);
  for (const s of [-1, 1]) F.tri([sx - 0.06, 1.59, sz + s * 0.0175], [sx + 0.06, 1.59, sz + s * 0.0175], [sx, 1.76, sz], PAL.skyHorizon, { beide: true });
  for (const s of [-1, 1]) F.tri([sx + s * 0.06, 1.59, sz - 0.0175], [sx + s * 0.06, 1.59, sz + 0.0175], [sx, 1.76, sz], PAL.skyHorizon, { beide: true });
  return { w: 1.5, d: 0.86, h: 1.8, fleck: [1.3, 0.8] };
}

// Fulda. Beim Rosenmontagszug trug jemand ein ganzes Vogelnest auf dem Kopf.
function nesthut({ F, lod }) {
  const seg = lod ? 9 : 16;
  F.lathe(0, 0, 0, [[0.36, 0], [0.33, 0.07], [0.07, 0.13], [0.055, 0.6], [0.12, 0.68]], [holz, holz, holz, holz], { seg: 9 });
  // Hut mit breiter Krempe und Band
  F.lathe(0, 0.68, 0, [[0.56, 0.02], [0.57, 0.05], [0.33, 0.07], [0.3, 0.27], [0.26, 0.3]], [PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1]], { seg, bottom: true });
  F.lathe(0, 0.75, 0, [[0.338, 0], [0.326, 0.075]], senf, { seg, top: false });
  // Nest: Ringe aus Zweigen
  const n = lod ? 7 : 12;
  for (let k = 0; k < (lod ? 2 : 4); k++) {
    const [r, y] = [0.23 + k * (lod ? 0.07 : 0.03), 1.0 + k * (lod ? 0.09 : 0.045)];
    const p = (i) => [r * Math.cos((i / n) * 6.2832 + k), y + 0.012 * Math.sin(i * 2.3), r * Math.sin((i / n) * 6.2832 + k)];
    for (let i = 0; i < n; i++) F.rod(p(i), p(i + 1), lod ? 0.055 : 0.036, k % 2 ? hellholz : PAL.timber, { seg: 5, caps: true });
  }
  F.disc(0, 1.05, 0, 0.27, PAL.timber, { up: true, seg });
  if (!lod) for (let i = 0; i < 9; i++) {
    const w = i * 2.4;
    F.rod([0.3 * Math.cos(w), 1.08, 0.3 * Math.sin(w)], [0.43 * Math.cos(w + 0.3), 1.15 + 0.03 * (i % 3), 0.43 * Math.sin(w + 0.3)], 0.013, i % 2 ? holz : hellholz, { r1: 0.006, seg: 4, caps: true });
  }
  // drei Eier und der Vogel dazu
  for (const [x, z, c] of [[-0.12, 0.09, PAL.skyTop], [0.02, 0.15, PAL.blossom[0]], [0.13, 0.06, PAL.signYellow]]) F.ball(x, 1.13, z, 0.075, c, { ...rund, sy: 1.3 });
  F.ball(0, 1.23, -0.1, 0.13, rot, { ...rund, sz: 1.2 });
  F.ball(0, 1.4, -0.03, 0.095, rot, rund);
  F.rod([0, 1.39, 0.05], [0, 1.375, 0.13], 0.03, PAL.orange, { r1: 0.004, seg: 5, caps: true });
  for (const s of [-1, 1]) F.ball(s * 0.042, 1.425, 0.048, 0.017, tinte, klein), F.ball(s * 0.12, 1.24, -0.12, 0.08, PAL.rust, { ...klein, sx: 0.45, sz: 1.4 });
  F.tri([-0.06, 1.24, -0.22], [0.06, 1.24, -0.22], [0, 1.36, -0.38], PAL.rust, { beide: true });
  // Luftschlangen hängen von der Krempe
  for (const [w, c] of [[0.5, rot], [1.4, gruen], [2.5, blau], [4.4, senf]]) {
    const [cx, cz] = [Math.cos(w), Math.sin(w)];
    rohr(F, [0, 1, 2, 3, 4].slice(0, lod ? 3 : 5).map((i) => [cx * 0.53 + (i % 2 ? 0.05 : -0.02), 0.71 - i * 0.09, cz * 0.53]), 0.016, c, 4);
  }
  return { w: 1.3, d: 1.2, h: 1.56, fleck: [1.1, 1.1] };
}

export const ortsstuecke4 = { regiestuhl, kartenkatzen, bandeins, uhrenautomat, verdecktewerbung, linie380, gummibrett, filmfehler, handypokale, handtuchplatz, baumstrom, reinwachsritter, nesthut };
