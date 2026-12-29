// Dritte Reihe der kleinen Stücke am Platz (Lesung bis Paket 154). Aufbau wie in ortsstuecke.js: Ursprung auf dem
// Pflaster, Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken.js.
import { PAL } from './palette.js';
import { ziffern } from './ortsstuecke-2.js';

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

// Viereck aus zwei Dreiecken, von beiden Seiten sichtbar
export function vier(F, a, b, c, d, farbe) {
  F.tri(a, b, c, farbe, { beide: true });
  F.tri(a, c, d, farbe, { beide: true });
}
// Rohr durch mehrere Punkte, jede Biegung mit einer Kugel geschlossen
export function rohr(F, punkte, r, farbe, seg = 5) {
  for (let i = 1; i < punkte.length; i++) {
    F.rod(punkte[i - 1], punkte[i], r, farbe, { seg, caps: i === 1 || i === punkte.length - 1 });
    if (i < punkte.length - 1) F.ball(...punkte[i], r, farbe, { ws: Math.max(5, seg), hs: 3 });
  }
}
// Rad oder Ring in der Ebene z: Mitte, Halbmesser, Dicke
export function ring(F, x, y, z, r, dick, farbe, n) {
  const p = (i) => [x + r * Math.cos((i / n) * Math.PI * 2), y + r * Math.sin((i / n) * Math.PI * 2), z];
  for (let i = 0; i < n; i++) F.rod(p(i), p(i + 1), dick, farbe, stab);
}

// Braunschweig. Am bunten Haus mit den Gesichtern ist kein Fenster wie das andere, der Fensterputzer muss klettern.
function schiefefenster({ F, lod }) {
  F.rbox(0, 0, -0.16, 1.5, 0.1, 0.5, 0.04, PAL.granite);
  F.rbox(-0.36, 0.09, -0.2, 0.7, 1.55, 0.3, 0.05, PAL.wall[5]);
  F.rbox(0.34, 0.09, -0.2, 0.7, 1.35, 0.3, 0.05, PAL.signYellow);
  // zwei Augen und ein Mund auf Rosa, drei krumme Scheiben auf Gelb
  const seg = lod ? 7 : 12;
  for (const [x, y, r] of [[-0.53, 1.3, 0.13], [-0.2, 1.24, 0.16]]) {
    F.disc(x, y, -0.04, r, tinte, { seg });
    F.disc(x, y, -0.03, r * 0.78, PAL.skyHorizon, { seg });
    F.disc(x + 0.02, y - 0.02, -0.02, r * 0.32, tinte, { seg: 7 });
  }
  const schief = (pkt, farbe, z = -0.03) => {
    const m = [0, 1].map((k) => pkt.reduce((s, p) => s + p[k], 0) / 4);
    vier(F, ...pkt.map((p) => [m[0] + (p[0] - m[0]) * 1.28, m[1] + (p[1] - m[1]) * 1.2, z - 0.01]), tinte);
    vier(F, ...pkt.map((p) => [...p, z]), farbe);
  };
  schief([[-0.6, 0.78], [-0.16, 0.7], [-0.22, 0.92], [-0.52, 0.94]], rot);
  schief([[0.12, 1.02], [0.36, 1.08], [0.3, 1.32], [0.08, 1.24]], PAL.skyHorizon);
  schief([[0.1, 0.58], [0.4, 0.5], [0.34, 0.82], [0.18, 0.86]], blau);
  schief([[-0.52, 0.26], [-0.24, 0.22], [-0.2, 0.48], [-0.46, 0.54]], PAL.skyHorizon);
  // Leiter, Abzieher und Eimer
  const l = (s, t) => [0.42 + s * 0.16 - 0.06 * t, 0.0085 + 1.3715 * t, 0.42 - 0.46 * t];
  for (const s of [-1, 1]) F.rod(l(s, 0), l(s, 1), 0.026, hellholz, { seg: 4, caps: true });
  const n = lod ? 4 : 7;
  for (let i = 1; i <= n; i++) F.rod(l(-1, i / (n + 1)), l(1, i / (n + 1)), 0.02, holz, { seg: 4, caps: true });
  F.lathe(-0.36, 0, 0.36, [[0.13, 0], [0.18, 0.26]], blau, { seg: lod ? 7 : 10, top: false });
  F.disc(-0.36, 0.23, 0.36, 0.17, PAL.water, { up: true, seg: lod ? 7 : 10 });
  F.ball(-0.42, 0.25, 0.36, 0.075, weiss, klein);
  F.ball(-0.31, 0.25, 0.4, 0.06, weiss, klein);
  F.rod([-0.26, 0.1, 0.34], [-0.1, 0.62, 0.3], 0.018, holz, stab);
  F.box(-0.1, 0.61, 0.3, 0.3, 0.05, 0.04, tinte);
  return { w: 1.6, d: 1.12, h: 1.72, fleck: [1.5, 1.0] };
}

// Lüneburg. Nach dem Farbbeutel auf dem Hotelbalkon: Rot und Grün am Fenster, davor Eimer und Klorolle.
function farbfenster({ F, lod }) {
  F.rbox(0, 0, -0.1, 1.4, 0.42, 0.36, 0.04, PAL.roof[4]);
  F.rbox(0, 0.4, 0, 1.5, 0.07, 0.6, 0.03, PAL.sidewalk);
  F.rbox(0, 0.46, -0.14, 1.3, 1.26, 0.12, 0.03, PAL.frame);
  for (const s of [-1, 1]) for (const z of [-0.078, -0.202]) F.box(s * 0.3, 0.54, z, 0.52, 1.08, 0.014, PAL.glass);
  // Spritzer: ein dicker Fleck, kleinere drumherum, darunter die Läufer
  const flecken = [[-0.3, 1.24, 0.23, rot], [-0.5, 1.0, 0.08, rot], [-0.1, 1.47, 0.07, rot], [-0.47, 1.5, 0.06, rot], [0.3, 1.1, 0.21, gruen], [0.47, 1.34, 0.09, gruen], [0.12, 1.36, 0.08, gruen], [0.5, 0.86, 0.06, gruen], [0.02, 0.98, 0.07, gruen]];
  flecken.forEach(([x, y, r, c], k) => {
    F.ball(x, y, -0.07, r > 0.1 ? r * 0.86 : r, c, { ws: lod ? 6 : 10, hs: 4, sz: 0.2 });
    // Zacken nach allen Seiten, damit es nach Aufprall aussieht
    for (let i = 0; r > 0.1 && i < (lod ? 4 : 7); i++) {
      const w = i * 2.4 + k;
      const l = r * (1.05 + 0.4 * Math.abs(Math.sin(i * 1.9 + k)));
      F.rod([x, y, -0.066], [x + Math.cos(w) * l, y + Math.sin(w) * l, -0.068], r * 0.3, c, { r1: r * 0.14, seg: 5, caps: true });
      if (!lod) F.ball(x + Math.cos(w) * l, y + Math.sin(w) * l, -0.068, r * 0.2, c, klein);
    }
  });
  for (const [x, y, l, c] of [[-0.38, 1.12, 0.36, rot], [-0.27, 1.08, 0.5, rot], [-0.19, 1.14, 0.28, rot], [0.22, 0.98, 0.34, gruen], [0.33, 0.96, 0.44, gruen], [0.41, 1.02, 0.22, gruen]]) {
    F.rod([x, y, -0.066], [x, y - l, -0.066], 0.02, c, { seg: 5, caps: true });
    F.ball(x, y - l, -0.062, 0.032, c, klein);
  }
  // auf der Fensterbank der Lappen und die Klorolle, unten der Eimer
  F.rod([0.42, 0.55, 0.16], [0.66, 0.55, 0.16], 0.085, weiss, { seg: lod ? 7 : 12, caps: true });
  F.rod([0.412, 0.55, 0.16], [0.668, 0.55, 0.16], 0.034, holz, { seg: 6, caps: true });
  vier(F, [0.45, 0.55, 0.246], [0.63, 0.55, 0.246], [0.63, 0.24, 0.31], [0.45, 0.24, 0.31], weiss);
  F.ball(-0.12, 0.475, 0.14, 0.14, PAL.signYellow, { ...rund, sy: 0.36 });
  F.ball(-0.02, 0.485, 0.17, 0.08, gruen, { ...klein, sy: 0.5 });
  F.lathe(-0.46, 0, 0.36, [[0.14, 0], [0.19, 0.28]], PAL.lavendel[1], { seg: lod ? 7 : 10, top: false });
  F.disc(-0.46, 0.25, 0.36, 0.18, gruen, { up: true, seg: lod ? 7 : 10 });
  if (!lod) for (const [x, z, c] of [[-0.16, 0.36, rot], [0.1, 0.42, gruen], [0.26, 0.36, rot]]) F.disc(x, 0.014, z, 0.055, c, { up: true, seg: 7 });
  return { w: 1.6, d: 1.16, h: 1.76, fleck: [1.5, 1.0] };
}

// Dortmund. Vor dem ersten Wurf erst das Kleingedruckte: Es reicht von der Dartscheibe bis aufs Pflaster.
function dartkleingedrucktes({ F, lod }) {
  const seg = lod ? 10 : 20;
  F.rbox(0, 0, -0.26, 1.02, 0.12, 0.5, 0.04, tinte);
  F.rbox(0, 0.1, -0.28, 0.94, 1.72, 0.2, 0.05, PAL.marine);
  F.disc(0, 1.3, -0.17, 0.43, tinte, { seg });
  for (let i = 0; i < 5; i++) F.box(0, 0.3 + i * 0.09, -0.384, 0.6, 0.035, 0.02, tinte); // Lüftung hinten
  // zwanzig Felder, außen und innen abwechselnd
  const n = lod ? 10 : 20;
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((k) => ((k - 0.5) / n) * Math.PI * 2);
    const p = (w, r, z) => [Math.sin(w) * r, 1.3 + Math.cos(w) * r, z];
    F.tri([0, 1.3, -0.158], p(a, 0.35, -0.158), p(b, 0.35, -0.158), i % 2 ? PAL.chalk : PAL.walnut, { beide: true });
    if (!lod) vier(F, p(a, 0.32, -0.148), p(b, 0.32, -0.148), p(b, 0.355, -0.148), p(a, 0.355, -0.148), i % 2 ? gruen : rot);
  }
  F.disc(0, 1.3, -0.14, 0.06, gruen, { seg: 8 });
  // der Streifen Papier, unten nach vorn ausgerollt
  const weg = [[1.42, -0.115], [0.9, -0.1], [0.34, -0.06], [0.1, 0.08], [0.02, 0.26], [0.02, 0.52]];
  for (let i = 1; i < weg.length; i++) {
    const [[y0, z0], [y1, z1]] = [weg[i - 1], weg[i]];
    vier(F, [0.02, y0, z0], [0.36, y0, z0], [0.36, y1, z1], [0.02, y1, z1], weiss);
  }
  F.rod([0.02, 0.09, 0.54], [0.36, 0.09, 0.54], 0.09, weiss, { seg: lod ? 7 : 12, caps: true });
  const zeile = (t0, t1, breit, farbe, dick) => {
    // Zeile auf den beiden steilen Stücken des Streifens
    const lage = (y) => (y > 0.9 ? -0.1 - ((y - 0.9) / 0.52) * 0.015 : -0.06 - ((y - 0.34) / 0.56) * 0.04);
    F.box(0.19 + t1, t0, lage(t0) + 0.012, breit, dick, 0.008, farbe);
  };
  zeile(1.32, 0, 0.2, rot, 0.04);
  if (!lod) for (let i = 0; i < 21; i++) zeile(1.26 - i * 0.043, i % 5 === 4 ? -0.05 : 0, i % 5 === 4 ? 0.16 : 0.26, tinte, 0.013);
  // drei Pfeile halten ihn fest
  for (const [x, y, c] of [[0.06, 1.39, rot], [0.32, 1.38, senf], [0.19, 1.1, blau]]) {
    F.rod([x, y, -0.12], [x, y + 0.02, 0.05], 0.014, chrom, stab);
    F.rod([x, y + 0.02, 0.04], [x, y + 0.03, 0.12], 0.024, tinte, stab);
    vier(F, [x - 0.06, y + 0.03, 0.2], [x, y + 0.03, 0.11], [x + 0.06, y + 0.03, 0.2], [x, y + 0.03, 0.17], c);
    vier(F, [x, y - 0.03, 0.2], [x, y + 0.03, 0.11], [x, y + 0.09, 0.2], [x, y + 0.03, 0.17], c);
  }
  return { w: 1.2, d: 1.32, h: 1.86, fleck: [1.2, 1.2] };
}

// Buxtehude. Unter der Lupe des Nietenzählers wird eine einzige Niete an der Modelllok riesengroß.
function nietenlok({ F, lod }) {
  const seg = lod ? 8 : 14;
  F.rbox(0, 0, 0, 1.6, 0.42, 0.78, 0.05, holz);
  F.rbox(0, 0.4, 0, 1.68, 0.07, 0.86, 0.03, PAL.grass[1]);
  for (let i = 0; i < (lod ? 5 : 9); i++) F.box(-0.72 + (i * 1.44) / (lod ? 4 : 8), 0.46, -0.1, 0.07, 0.035, 0.44, PAL.timber);
  for (const z of [-0.24, 0.04]) F.box(0, 0.49, z, 1.58, 0.035, 0.035, chrom);
  // Kessel nach links, Führerhaus rechts
  for (const z of [-0.25, 0.05]) for (const [x, r] of [[-0.42, 0.11], [-0.12, 0.15], [0.22, 0.15], [0.52, 0.12]]) {
    F.rod([x, 0.525 + r, z - 0.025], [x, 0.525 + r, z + 0.025], r, rot, { seg: lod ? 7 : 12, caps: true });
    F.rod([x, 0.525 + r, z - 0.04], [x, 0.525 + r, z + 0.04], r * 0.3, chrom, stab);
  }
  F.box(0.02, 0.72, -0.1, 1.2, 0.07, 0.26, rot);
  F.rod([-0.62, 0.96, -0.1], [0.3, 0.96, -0.1], 0.19, PAL.fir, { seg, caps: true });
  for (const x of [-0.5, -0.12, 0.2]) F.rod([x - 0.015, 0.96, -0.1], [x + 0.015, 0.96, -0.1], 0.198, PAL.brass, { seg, caps: true });
  F.rod([-0.64, 0.96, -0.1], [-0.6, 0.96, -0.1], 0.15, tinte, { seg, caps: true });
  F.lathe(-0.46, 1.12, -0.1, [[0.055, 0], [0.055, 0.2], [0.1, 0.3], [0.08, 0.32]], [tinte, tinte, tinte], { seg: 8 });
  F.ball(-0.08, 1.15, -0.1, 0.085, PAL.brass, rund);
  F.rbox(0.47, 0.76, -0.1, 0.38, 0.52, 0.4, 0.03, PAL.fir);
  F.rbox(0.47, 1.27, -0.1, 0.5, 0.06, 0.5, 0.025, tinte);
  F.box(0.47, 1.02, 0.103, 0.22, 0.17, 0.014, PAL.skyHorizon);
  F.box(0.72, 0.66, -0.1, 0.12, 0.05, 0.05, tinte);
  // die Lupe davor, darin die eine Niete
  F.rod([0.06, 0.47, 0.3], [-0.05, 0.74, 0.27], 0.035, holz, stab);
  F.disc(-0.14, 0.97, 0.262, 0.23, PAL.fir, { seg });
  F.ball(-0.14, 0.97, 0.26, 0.13, PAL.brass, { ...rund, sz: 0.5 });
  if (!lod) F.ball(-0.18, 1.02, 0.315, 0.03, weiss, klein);
  ring(F, -0.14, 0.97, 0.262, 0.235, 0.028, chrom, lod ? 8 : 14);
  if (!lod) for (const x of [-0.56, -0.42, 0.16, 0.24]) F.ball(x, 0.99, 0.085, 0.016, PAL.brass, klein);
  // Strichliste an der Kante: vier und einer quer
  F.rbox(0.42, 0.1, 0.4, 0.44, 0.26, 0.03, 0.01, weiss);
  for (let i = 0; i < 4; i++) F.box(0.3 + i * 0.07, 0.16, 0.417, 0.016, 0.14, 0.012, tinte);
  F.rod([0.26, 0.18, 0.43], [0.56, 0.28, 0.43], 0.009, rot, { seg: 4, caps: true });
  return { w: 1.74, d: 0.92, h: 1.5, fleck: [1.7, 0.95] };
}

// Coburg. Der Kameramann läuft rückwärts, also bekommt die Kamera zwei Außenspiegel.
function spiegelkamera(b) {
  const { F, lod } = b;
  for (const w of [0.5, 2.6, 4.7]) F.rod([Math.cos(w) * 0.42, 0.05, Math.sin(w) * 0.42], [0, 0.96, 0], 0.03, tinte, { r1: 0.036, ...stab });
  for (const w of [0.5, 2.6, 4.7]) F.cyl(Math.cos(w) * 0.42, 0, Math.sin(w) * 0.42, 0.055, 0.045, 0.06, rot, { seg: 7 });
  F.cyl(0, 0.5, 0, 0.17, 0.17, 0.03, chrom, { seg: 6 });
  F.cyl(0, 0.92, 0, 0.11, 0.13, 0.1, chrom, { seg: 8 });
  b.xf([0, 1.0, 0], [0, -0.42, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.42, 0.66, 0.05, PAL.darkMetal);
    F.rbox(0, 0.4, -0.02, 0.09, 0.1, 0.42, 0.03, tinte);
    // Objektiv nach hinten, die Rückseite mit dem Bild zeigt zur Straße
    F.rod([0, 0.21, -0.3], [0, 0.21, -0.5], 0.15, tinte, { r1: 0.18, seg: lod ? 7 : 12, caps: true });
    F.rbox(0, 0.05, 0.335, 0.36, 0.28, 0.03, 0.01, tinte);
    F.box(0, 0.08, 0.353, 0.31, 0.22, 0.01, PAL.skyTop);
    F.box(0, 0.085, 0.361, 0.3, 0.08, 0.01, PAL.grass[0]);
    F.ball(0.02, 0.2, 0.366, 0.045, PAL.wall[1], { ...klein, sz: 0.4 });
    F.box(0.02, 0.1, 0.368, 0.08, 0.07, 0.01, rot);
    F.disc(-0.12, 0.36, 0.342, 0.026, rot, { seg: 7 });
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.2, 0.3, 0.1], [s * 0.36, 0.42, 0.14], [s * 0.42, 0.42, 0.16]], 0.022, chrom);
      F.rbox(s * 0.5, 0.29, 0.15, 0.3, 0.26, 0.11, 0.05, rot);
      F.rbox(s * 0.5, 0.32, 0.203, 0.245, 0.2, 0.014, 0.005, PAL.skyHorizon);
      if (!lod) F.box(s * 0.5, 0.325, 0.216, 0.235, 0.075, 0.008, PAL.asphalt);
    }
    F.rod([-0.12, 0.42, -0.1], [-0.12, 0.52, -0.1], 0.02, chrom, stab);
    F.rod([-0.12, 0.54, -0.28], [-0.12, 0.54, 0.02], 0.05, tinte, { seg: 7, caps: true });
  });
  return { w: 1.5, d: 1.3, h: 1.66, fleck: [1.2, 1.1] };
}

// Bad Kreuznach. Der Minigolfball kam erst nach einer Weile wieder zum Vorschein. Wie lang war der Tunnel?
function golftunnel({ F, lod }) {
  F.rbox(0, 0, 0, 1.7, 0.16, 0.96, 0.04, rot);
  F.rbox(0, 0.15, 0, 1.58, 0.03, 0.84, 0.01, PAL.grass[1]);
  // der Tunnel geht hinten hinein, zweimal herum und vorn wieder hinaus
  const n = lod ? 14 : 30;
  const p = [[-0.74, 0.3, -0.24]];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const w = -Math.PI / 2 + t * Math.PI * 4;
    p.push([-0.02 + 0.44 * Math.cos(w) * (1 - 0.12 * Math.sin(t * Math.PI)) + (t - 0.5) * 0.3, 0.8 + 0.5 * Math.sin(w), -0.24 + 0.46 * t]);
  }
  p.push([0.6, 0.3, 0.22]);
  for (let i = 1; i < p.length; i++) {
    F.rod(p[i - 1], p[i], 0.105, PAL.signYellow, { seg: lod ? 6 : 9, caps: i === 1 });
    F.ball(...p[i], 0.105, PAL.signYellow, { ws: lod ? 6 : 9, hs: 4 });
    // blaue Manschette auf jedem dritten Stück
    if (i % 3 !== 2 || i > n) continue;
    const m = (t) => p[i].map((v, k) => p[i - 1][k] + (v - p[i - 1][k]) * t);
    F.rod(m(0.15), m(0.85), 0.128, blau, { seg: lod ? 6 : 10, caps: true });
  }
  F.rod([0.58, 0.3, 0.22], [0.71, 0.3, 0.22], 0.13, weiss, { seg: 10, caps: true });
  F.rod([0.7, 0.3, 0.22], [0.716, 0.3, 0.22], 0.095, tinte, { seg: 10, caps: true });
  for (const x of [-0.72, 0.6]) F.box(x, 0.17, x < 0 ? -0.24 : 0.22, 0.05, 0.05, 0.12, chrom);
  F.ball(0.42, 0.225, 0.36, 0.05, weiss, rund);
  // Loch mit Fahne und der Schläger, der schon wartet
  F.disc(-0.52, 0.186, 0.26, 0.075, tinte, { up: true, seg: 9 });
  F.rod([-0.52, 0.17, 0.26], [-0.52, 1.02, 0.26], 0.014, weiss, stab);
  vier(F, [-0.52, 1.01, 0.26], [-0.52, 0.8, 0.26], [-0.74, 0.88, 0.3], [-0.74, 0.92, 0.3], rot);
  F.rod([-0.14, 0.21, 0.36], [-0.04, 1.0, 0.4], 0.016, chrom, stab);
  F.rod([-0.06, 0.82, 0.391], [-0.036, 1.03, 0.402], 0.03, tinte, stab);
  F.rbox(-0.19, 0.18, 0.355, 0.16, 0.06, 0.05, 0.015, tinte);
  return { w: 1.74, d: 1.0, h: 1.48, fleck: [1.7, 1.0] };
}

// Weeze. Auf dem Schild steht „SCHILD“, zum Ende hin immer schiefer.
function schildschild({ F, lod }) {
  F.lathe(0, 0, 0, [[0.3, 0], [0.26, 0.09], [0.1, 0.13]], [PAL.stone, PAL.stone], { seg: 9 });
  F.box(0, 0.08, -0.02, 0.13, 1.6, 0.13, holz);
  F.rbox(0, 0.98, 0.06, 1.5, 0.56, 0.06, 0.02, PAL.chalk);
  F.tri([0.74, 0.99, 0.06], [0.74, 1.53, 0.06], [0.86, 1.26, 0.06], PAL.chalk, { beide: true });
  if (!lod) for (const y of [1.04, 1.48]) for (const x of [-0.68, 0.66]) F.ball(x, y, 0.09, 0.02, chrom, klein);
  // Buchstaben aus Strichen im Feld 0…1
  const zug = {
    S: [[1, 0.9, 0.6, 1], [0.6, 1, 0.1, 0.88], [0.1, 0.88, 0.1, 0.62], [0.1, 0.62, 0.9, 0.42], [0.9, 0.42, 0.9, 0.14], [0.9, 0.14, 0.4, 0], [0.4, 0, 0, 0.1]],
    C: [[1, 0.88, 0.5, 1], [0.5, 1, 0.05, 0.72], [0.05, 0.72, 0.05, 0.28], [0.05, 0.28, 0.5, 0], [0.5, 0, 1, 0.12]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]],
    I: [[0.5, 0, 0.5, 1]],
    L: [[0, 1, 0, 0], [0, 0, 1, 0]],
    D: [[0, 0, 0, 1], [0, 1, 0.6, 0.94], [0.6, 0.94, 1, 0.6], [1, 0.6, 1, 0.4], [1, 0.4, 0.6, 0.06], [0.6, 0.06, 0, 0]],
  };
  [...'SCHILD'].forEach((c, i) => {
    const h = 0.34 - i * 0.022;
    const w = h * 0.5;
    const kipp = [0, 0, 0.03, 0.05, 0.16, 0.26][i];
    const x0 = -0.66 + i * 0.225;
    const y0 = 1.11 - [0, 0.005, 0.01, 0.02, 0.05, 0.075][i];
    const p = (u, v) => [x0 + u * w + v * h * kipp, y0 + v * h - u * w * kipp, 0.098];
    for (const [a, b, d, e] of zug[c]) F.rod(p(a, b), p(d, e), 0.021, [rot, blau, gruen, PAL.orange, PAL.lavendel[1], rot][i], stab);
  });
  // Farbeimer mit Pinsel, ein Klecks daneben
  F.lathe(-0.46, 0, 0.16, [[0.17, 0], [0.17, 0.3]], chrom, { seg: lod ? 7 : 12, top: false });
  F.disc(-0.46, 0.27, 0.16, 0.165, rot, { up: true, seg: lod ? 7 : 12 });
  F.rod([-0.42, 0.26, 0.17], [-0.24, 0.58, 0.2], 0.022, hellholz, stab);
  F.rod([-0.46, 0.2, 0.163], [-0.4, 0.3, 0.173], 0.045, rot, stab);
  F.ball(-0.46, 0.29, 0.325, 0.045, rot, { ...klein, sy: 1.6 });
  F.disc(-0.2, 0.013, 0.3, 0.1, rot, { up: true, seg: 9 });
  F.disc(0.36, 0.013, 0.24, 0.06, blau, { up: true, seg: 7 });
  return { w: 1.74, d: 0.86, h: 1.7, fleck: [1.4, 0.9] };
}

// Koblenz. Der Eisbecher mit dem Keks, der als Erstes weg muss.
function stresskeks({ F, lod }) {
  const seg = lod ? 9 : 16;
  F.lathe(0, 0, 0, [[0.4, 0], [0.38, 0.07], [0.09, 0.13], [0.08, 0.3], [0.42, 0.52], [0.52, 0.86], [0.47, 0.86]], [PAL.wall[3], PAL.wall[3], PAL.wall[3], PAL.wall[3], PAL.wall[3], weiss], { seg });
  F.ball(-0.23, 0.94, 0.06, 0.27, PAL.blossom[0], rund);
  F.ball(0.22, 0.93, 0.1, 0.27, PAL.timber, rund);
  F.ball(0, 1.17, -0.04, 0.27, PAL.haze, rund);
  F.ball(0.03, 1.4, 0.03, 0.12, weiss, { ...rund, sy: 0.8 });
  F.ball(0.03, 1.53, 0.04, 0.075, rot, rund);
  F.rod([0.03, 1.58, 0.04], [0.09, 1.72, 0.02], 0.011, PAL.crown[1], { seg: 4, caps: true });
  // der Keks: gewellter Rand, zusammengezogene Augenbrauen
  const [kx, ky, kz] = [0.27, 1.27, 0.3];
  F.rod([kx, ky, kz - 0.035], [kx, ky, kz + 0.035], 0.27, PAL.kuerbis[1], { seg, caps: true });
  if (!lod) for (let i = 0; i < 16; i++) F.ball(kx + 0.27 * Math.cos(i * 0.3927), ky + 0.27 * Math.sin(i * 0.3927), kz, 0.042, PAL.field[1], klein);
  for (const s of [-1, 1]) {
    F.disc(kx + s * 0.095, ky + 0.04, kz + 0.044, 0.056, weiss, { seg: 9 });
    F.disc(kx + s * 0.082, ky + 0.03, kz + 0.052, 0.028, tinte, { seg: 7 });
    F.rod([kx + s * 0.17, ky + 0.16, kz + 0.05], [kx + s * 0.04, ky + 0.1, kz + 0.05], 0.018, PAL.timber, stab);
  }
  rohr(F, [[kx - 0.09, ky - 0.12, kz + 0.045], [kx - 0.045, ky - 0.09, kz + 0.045], [kx, ky - 0.12, kz + 0.045], [kx + 0.045, ky - 0.09, kz + 0.045], [kx + 0.09, ky - 0.12, kz + 0.045]], 0.014, PAL.timber);
  F.rod([-0.2, 0.98, -0.16], [-0.4, 1.66, -0.24], 0.032, blau, { seg: 6, caps: true });
  return { w: 1.24, d: 1.2, h: 1.78, fleck: [1.1, 1.1] };
}

// Soltau. „Mein Gerät“ parkt am Billardtisch und soll abgeschleppt werden.
function billardparker({ F, lod }) {
  F.rbox(0, 0.62, -0.2, 1.56, 0.16, 0.8, 0.05, holz);
  F.box(0, 0.785, -0.2, 1.42, 0.012, 0.68, gruen);
  for (const [z, d, x, w] of [[-0.58, 0.1, 0, 1.62], [0.18, 0.1, 0, 1.62]]) F.rbox(x, 0.77, z, w, 0.07, d, 0.03, PAL.walnut);
  for (const s of [-1, 1]) {
    F.rbox(s * 0.745, 0.764, -0.2, 0.1, 0.06, 0.7, 0.03, PAL.walnut);
    for (const z of [-0.5, 0.1]) {
      F.rod([s * 0.66, 0.66, z], [s * 0.66, 0.02, z], 0.075, holz, { r1: 0.055, seg: 7, caps: true });
      F.disc(s * 0.72, 0.8465, z + (z > 0 ? 0.075 : -0.075), 0.045, tinte, { up: true, seg: 8 });
    }
  }
  const kugeln = [[0.1, -0.24, senf], [0.22, -0.31, rot], [0.22, -0.17, blau], [0.34, -0.38, PAL.lavendel[1]], [0.34, -0.24, tinte], [0.34, -0.1, PAL.orange], [-0.4, -0.2, weiss]];
  for (const [x, z, c] of kugeln) F.ball(x, 0.85, z, 0.058, c, lod ? klein : rund);
  F.rod([-0.66, 0.02, 0.4], [-0.52, 1.5, 0.12], 0.024, hellholz, { r1: 0.013, ...stab });
  F.rod([-0.66, 0.02, 0.4], [-0.622, 0.42, 0.324], 0.03, tinte, stab);
  // das rote Rutschauto davor
  const z = 0.46;
  for (const x of [-0.24, 0.4]) for (const s of [-1, 1]) {
    F.rod([x, 0.1, z + s * 0.12], [x, 0.1, z + s * 0.19], 0.1, tinte, { seg: lod ? 7 : 11, caps: true });
    F.rod([x, 0.1, z + s * 0.12], [x, 0.1, z + s * 0.196], 0.045, senf, { seg: 7, caps: true });
  }
  F.rbox(0.08, 0.11, z, 0.96, 0.15, 0.27, 0.07, rot);
  F.rbox(0.36, 0.22, z, 0.36, 0.13, 0.26, 0.08, rot);
  F.rbox(-0.3, 0.22, z, 0.16, 0.16, 0.25, 0.06, rot);
  F.rbox(-0.05, 0.245, z, 0.32, 0.03, 0.2, 0.02, tinte);
  for (const s of [-1, 1]) F.ball(0.54, 0.24, z + s * 0.085, 0.04, PAL.brass, klein);
  F.rod([0.24, 0.32, z], [0.16, 0.5, z], 0.02, tinte, stab);
  // Lenkrad: geneigter Ring quer zur Fahrt
  const nr = lod ? 6 : 10;
  const r = (i) => [0.15 - 0.03 * Math.sin((i / nr) * 6.2832), 0.52 + 0.075 * Math.sin((i / nr) * 6.2832), z + 0.1 * Math.cos((i / nr) * 6.2832)];
  for (let i = 0; i < nr; i++) F.rod(r(i), r(i + 1), 0.018, tinte, stab);
  // Abschleppseil vom Heck zum Queue
  rohr(F, [[-0.37, 0.2, z], [-0.46, 0.1, z], [-0.55, 0.16, 0.44], [-0.638, 0.25, 0.356]], 0.016, senf);
  return { w: 1.7, d: 1.4, h: 1.56, fleck: [1.6, 1.3] };
}

// Krakau. Die Kutsche wartet, am Preis hängt eine Null mehr als verstanden.
function kutschpreis({ F, lod }) {
  const n = lod ? 8 : 14;
  for (const z of [-0.42, 0.14]) for (const [x, r] of [[-0.52, 0.24], [0.16, 0.32]]) {
    ring(F, x, r + 0.028, z, r, 0.028, tinte, n);
    for (let i = 0; i < (lod ? 2 : 4); i++) {
      const w = (i / (lod ? 2 : 4)) * Math.PI;
      F.rod([x - r * Math.cos(w), r + 0.028 - r * Math.sin(w), z], [x + r * Math.cos(w), r + 0.028 + r * Math.sin(w), z], 0.015, senf, { seg: 4 });
    }
    F.rod([x, r + 0.028, z - 0.05], [x, r + 0.028, z + 0.05], 0.05, senf, { seg: 7, caps: true });
  }
  for (const [x, y] of [[-0.52, 0.268], [0.16, 0.348]]) F.rod([x, y, -0.42], [x, y, 0.14], 0.024, tinte, stab);
  F.box(-0.18, 0.4, -0.14, 0.94, 0.05, 0.3, tinte);
  // Wanne mit Sitzbank, dahinter das Verdeck, vorn der Bock
  F.rbox(-0.02, 0.44, -0.14, 0.66, 0.26, 0.46, 0.08, PAL.rust);
  F.rbox(0.2, 0.68, -0.14, 0.26, 0.09, 0.42, 0.04, PAL.roeschen[1]);
  F.rbox(0.34, 0.62, -0.14, 0.09, 0.44, 0.49, 0.04, PAL.rust);
  F.rbox(-0.56, 0.62, -0.14, 0.24, 0.09, 0.42, 0.04, PAL.rust);
  F.box(-0.5, 0.44, -0.14, 0.08, 0.2, 0.3, tinte);
  const bogen = [];
  for (let i = 0; i <= 5; i++) bogen.push([0.36 - 0.42 * (1 - Math.cos((i / 5) * 1.75)), 0.98 + 0.46 * Math.sin((i / 5) * 1.75)]);
  for (let i = 0; i < 5; i++) {
    const [[x0, y0], [x1, y1]] = [bogen[i], bogen[i + 1]];
    vier(F, [x0, y0, -0.38], [x1, y1, -0.38], [x1, y1, 0.1], [x0, y0, 0.1], i % 2 ? PAL.walnut : tinte);
    for (const z of [-0.38, 0.1]) F.tri([0.34, 1.0, z], [x0, y0, z], [x1, y1, z], tinte, { beide: true });
  }
  for (const z of [-0.36, 0.08]) {
    F.rod([-0.52, 0.42, z * 0.6], [-0.84, 0.3, z * 0.6], 0.02, hellholz, stab);
    F.ball(-0.64, 0.8, z, 0.055, PAL.brass, klein);
    F.rod([-0.6, 0.66, z], [-0.64, 0.8, z], 0.015, tinte, stab);
  }
  // Preistafel: die 30 ist durchgestrichen
  F.rbox(0.56, 0, 0.34, 0.34, 0.06, 0.28, 0.02, holz);
  F.rod([0.56, 0.05, 0.31], [0.56, 0.6, 0.31], 0.024, holz, stab);
  F.rbox(0.56, 0.5, 0.34, 0.54, 0.56, 0.04, 0.02, holz);
  F.box(0.56, 0.54, 0.362, 0.47, 0.48, 0.01, PAL.petrol);
  ziffern(F, '30', 0.56, 0.84, 0.374, 0.13, PAL.stone);
  F.rod([0.42, 0.85, 0.39], [0.7, 0.97, 0.39], 0.014, rot, stab);
  ziffern(F, '300', 0.56, 0.6, 0.374, 0.17, PAL.brass);
  return { w: 1.76, d: 1.08, h: 1.56, fleck: [1.7, 1.0] };
}

// Sinsheim. Aus dem Ablaufplan gefaltet und zu Wasser gelassen: Es ist ein Schiff, kein Floß.
function papierschiff({ F, lod }) {
  const seg = lod ? 10 : 18;
  F.lathe(0, 0, 0, [[0.6, 0], [0.68, 0.4], [0.72, 0.42], [0.66, 0.44]], [chrom, PAL.granite, chrom], { seg, top: false });
  F.lathe(0, 0.18, 0, [[0.645, 0], [0.662, 0.05]], PAL.granite, { seg });
  F.disc(0, 0.4, 0, 0.675, PAL.skyTop, { up: true, seg });
  for (const s of [-1, 1]) rohr(F, [[s * 0.7, 0.3, -0.1], [s * 0.78, 0.34, -0.1], [s * 0.78, 0.34, 0.1], [s * 0.7, 0.3, 0.1]], 0.02, tinte);
  // Rumpf mit zwei hochgezogenen Spitzen, in der Mitte das Dreieck
  const [bug, heck] = [[-0.62, 0.86, 0], [0.62, 0.86, 0]];
  const [ku, kv] = [[-0.36, 0.36, 0], [0.36, 0.36, 0]];
  for (const s of [-1, 1]) {
    const rand = [0, 0.72, s * 0.24];
    F.tri(bug, ku, rand, weiss, { beide: true });
    F.tri(ku, kv, rand, PAL.chalk, { beide: true });
    F.tri(kv, heck, rand, weiss, { beide: true });
    F.tri([-0.32, 0.72, s * 0.02], [0.32, 0.72, s * 0.02], [0, 1.24, 0], s > 0 ? weiss : PAL.chalk, { beide: true });
    if (lod) continue;
    // Zeilen vom Ablaufplan auf Rumpf und Segel
    for (const [t, y] of [[0.2, 0.44], [0.24, 0.5], [0.16, 0.56]]) {
      const z = s * (0.24 * ((y - 0.36) / 0.36) + 0.012);
      F.rod([-t, y, z], [t * 0.7, y, z], 0.008, blau, { seg: 4, caps: true });
    }
    for (const [t, y] of [[0.17, 0.82], [0.12, 0.9], [0.08, 0.98]]) F.rod([-t, y, s * 0.036], [t, y, s * 0.036], 0.008, y > 0.95 ? rot : tinte, { seg: 4, caps: true });
  }
  // Fähnchen: ein Namensschild, Leugnen ist zwecklos
  F.rod([0, 1.1, 0], [0, 1.56, 0], 0.013, holz, stab);
  vier(F, [0, 1.55, 0], [0, 1.36, 0], [0.26, 1.4, 0.05], [0.26, 1.52, 0.05], rot);
  if (!lod) for (const [x, z] of [[-0.4, 0.34], [0.36, 0.38], [0.1, -0.44]]) F.disc(x, 0.412, z, 0.08, PAL.skyHorizon, { up: true, seg: 8 });
  return { w: 1.64, d: 1.48, h: 1.6, fleck: [1.4, 1.4] };
}

// Dresden. Vier gewinnt steht, oben läuft noch das Software-Update.
function vierupdate({ F, lod }) {
  for (const s of [-1, 1]) {
    F.rbox(s * 0.72, 0, 0, 0.12, 1.36, 0.16, 0.04, PAL.signBlue);
    F.rbox(s * 0.72, 0, 0, 0.17, 0.09, 0.72, 0.04, PAL.signBlue);
  }
  F.rbox(0, 0.22, 0, 1.36, 1.1, 0.13, 0.03, blau);
  // 0 leer, 1 rot, 2 gelb; von unten nach oben. Die rote Vier liegt schräg.
  const reihen = ['1221210', '2112100', '0121000', '0210000', '0000000', '0000000'];
  const seg = lod ? 6 : 12;
  reihen.forEach((reihe, j) => [...reihe].forEach((c, i) => {
    const [x, y] = [-0.555 + i * 0.185, 0.33 + j * 0.172];
    for (const s of lod ? [1] : [1, -1]) {
      if (c === '0') F.rod([x, y, s * 0.06], [x, y, s * 0.069], 0.068, PAL.skyHorizon, { seg, caps: true });
      else F.rod([x, y, s * 0.06], [x, y, s * 0.074], 0.068, c === '1' ? rot : PAL.signYellow, { seg, caps: true });
    }
  }));
  // Bildschirm auf dem Rahmen: ein Balken, der seit Minuten bei zwei Dritteln steht
  for (const s of [-1, 1]) F.box(s * 0.3, 1.3, 0, 0.05, 0.1, 0.05, chrom);
  F.rbox(0, 1.38, 0, 0.92, 0.36, 0.12, 0.03, tinte);
  F.box(0, 1.42, 0.062, 0.82, 0.28, 0.01, PAL.marine);
  F.box(0, 1.47, 0.07, 0.68, 0.075, 0.01, weiss);
  F.box(-0.115, 1.482, 0.078, 0.43, 0.05, 0.01, gruen);
  const n = lod ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const w = (i / n) * Math.PI * 2;
    F.ball(Math.cos(w) * 0.058, 1.625 + Math.sin(w) * 0.05, 0.07, 0.007 + (i / n) * 0.007, weiss, klein);
  }
  // noch nicht eingeworfene Steine
  for (const [x, z, c, h] of [[-0.3, 0.3, rot, 3], [0.12, 0.34, PAL.signYellow, 4], [0.36, 0.26, rot, 1]]) {
    for (let k = 0; k < h; k++) F.cyl(x + (k % 2) * 0.012, k * 0.036, z, 0.085, 0.085, 0.034, c, { seg: lod ? 7 : 12 });
  }
  return { w: 1.7, d: 0.94, h: 1.76, fleck: [1.5, 0.9] };
}

// Ein sitzendes Gummibärchen, 32 cm hoch
export function baer(F, lod, farbe) {
  F.ball(0, 0.1, 0, 0.085, farbe, { ...rund, sy: 1.15 });
  F.ball(0, 0.235, 0.01, 0.07, farbe, rund);
  for (const s of [-1, 1]) {
    F.ball(s * 0.05, 0.295, 0, 0.028, farbe, klein);
    if (lod) continue;
    F.ball(s * 0.065, 0.14, 0.06, 0.032, farbe, klein);
    F.ball(s * 0.055, 0.03, 0.055, 0.038, farbe, klein);
    F.ball(s * 0.025, 0.25, 0.072, 0.009, tinte, klein);
  }
}

// Düsseldorf. Eine neue Pflanze, die Gummibärchen trägt.
function baerchenpflanze(b) {
  const { F, lod } = b;
  const seg = lod ? 8 : 14;
  F.lathe(0, 0, 0, [[0.3, 0], [0.4, 0.4], [0.45, 0.4], [0.46, 0.52], [0.4, 0.52]], [PAL.roof[2], PAL.roof[2], PAL.roof[0], PAL.roof[0]], { seg });
  F.disc(0, 0.485, 0, 0.42, PAL.timber, { up: true, seg });
  const laub = PAL.crown[1];
  // Zweige: an jeder Spitze sitzt ein Bärchen auf einem Blatt
  const zweige = [[0, 1.42, 0, rot], [-0.42, 1.12, 0.1, gruen], [0.44, 1.18, 0.06, PAL.orange], [-0.3, 0.78, 0.36, PAL.signYellow], [0.32, 0.74, 0.38, rot], [0.12, 1.02, -0.36, PAL.signYellow], [0.02, 1.06, 0.32, PAL.birch]];
  F.rod([0, 0.46, 0], [0, 1.42, 0], 0.035, laub, { r1: 0.022, seg: 6, caps: true });
  zweige.forEach(([x, y, z, farbe], i) => {
    if (i) rohr(F, [[0, y - 0.24, 0], [x * 0.6, y - 0.08, z * 0.6], [x, y, z]], 0.02, laub);
    for (let k = 0; k < (lod ? 2 : 4); k++) {
      const w = k * (lod ? 3.14 : 1.57) + 0.7 + i;
      const [cx, cz] = [Math.cos(w), Math.sin(w)];
      const spitze = [x + cx * 0.19, y + 0.045, z + cz * 0.19];
      F.tri([x - cz * 0.02, y, z + cx * 0.02], [x + cx * 0.1 - cz * 0.065, y + 0.05, z + cz * 0.1 + cx * 0.065], spitze, laub, { beide: true });
      F.tri([x + cz * 0.02, y, z - cx * 0.02], [x + cx * 0.1 + cz * 0.065, y + 0.05, z + cz * 0.1 - cx * 0.065], spitze, PAL.crown[3], { beide: true });
    }
    b.xf([x, y - 0.01, z], [0, x * 0.7, 0], 1, () => baer(F, lod, farbe));
  });
  // Kräuterschild: halbe Grapefruit und ein Zweig Thymian
  F.rod([0.2, 0.46, 0.26], [0.2, 0.62, 0.34], 0.016, hellholz, stab);
  F.rbox(-0.02, 0.1, 0.45, 0.46, 0.26, 0.03, 0.01, PAL.chalk);
  F.disc(-0.12, 0.23, 0.468, 0.09, PAL.orange, { seg: 10 });
  F.disc(-0.12, 0.23, 0.475, 0.07, PAL.wall[2], { seg: 10 });
  F.rod([0.06, 0.15, 0.47], [0.12, 0.31, 0.47], 0.009, PAL.fir, stab);
  for (let k = 0; k < 4; k++) F.ball(0.075 + k * 0.014 + (k % 2 ? 0.03 : -0.03), 0.18 + k * 0.036, 0.472, 0.02, gruen, klein);
  return { w: 1.36, d: 1.14, h: 1.78, fleck: [1.1, 1.1] };
}

// Bamberg. Die Ente bleibt im geschlossenen Laden, der Zwanziger davor half nicht.
function entenfenster({ F, lod }) {
  F.rbox(0, 0, 0, 1.36, 0.5, 0.74, 0.04, PAL.fir);
  F.rbox(0, 0.06, 0.36, 1.1, 0.34, 0.04, 0.02, PAL.patina);
  F.rbox(0, 0.48, 0, 1.44, 0.07, 0.82, 0.03, PAL.walnut);
  F.box(0, 0.54, -0.325, 1.3, 0.96, 0.05, PAL.wall[0]);
  for (const s of [-1, 1]) for (const z of [-0.33, 0.33]) F.box(s * 0.65, 0.54, z, 0.07, 0.96, 0.07, PAL.walnut);
  F.rbox(0, 1.49, 0, 1.44, 0.09, 0.82, 0.03, PAL.walnut);
  const n = lod ? 4 : 8;
  for (let i = 0; i < n; i++) {
    const [x, b] = [-0.7 + ((i + 0.5) * 1.4) / n, 0.7 / n];
    vier(F, [x - b, 1.6, 0.3], [x + b, 1.6, 0.3], [x + b, 1.44, 0.52], [x - b, 1.44, 0.52], i % 2 ? weiss : gruen);
  }
  // die Ente mit Reiterhelm und zwei kleine dahinter
  const ente = (x, y, z, g) => {
    F.ball(x, y + 0.17 * g, z, 0.2 * g, PAL.signYellow, { ...rund, sx: 1.25, sy: 0.85 });
    F.tri([x + 0.2 * g, y + 0.2 * g, z - 0.08 * g], [x + 0.2 * g, y + 0.2 * g, z + 0.08 * g], [x + 0.34 * g, y + 0.34 * g, z], PAL.signYellow, { beide: true });
    F.ball(x - 0.13 * g, y + 0.42 * g, z + 0.03 * g, 0.14 * g, PAL.signYellow, rund);
    F.ball(x - 0.17 * g, y + 0.39 * g, z + 0.17 * g, 0.07 * g, PAL.orange, { ...klein, sy: 0.5, sx: 1.2 });
    for (const s of [-1, 1]) F.ball(x - 0.14 * g + s * 0.06 * g, y + 0.46 * g, z + 0.145 * g, 0.022 * g, tinte, klein);
    F.ball(x + 0.02 * g, y + 0.19 * g, z + 0.17 * g, 0.1 * g, senf, { ...klein, sz: 0.5, sx: 1.3 });
  };
  F.cyl(-0.12, 0.55, 0.02, 0.36, 0.36, 0.06, PAL.wall[5], { seg: lod ? 8 : 14 });
  ente(-0.12, 0.605, 0.0, 1.22);
  if (!lod) { ente(0.4, 0.55, -0.12, 0.6); ente(-0.5, 0.55, -0.16, 0.5); }
  // der Zwanziger klebt außen am Rahmen, daneben hängt der Mond: geschlossen
  F.rbox(0.42, 0.62, 0.372, 0.4, 0.2, 0.014, 0.004, PAL.glass);
  ziffern(F, '20', 0.42, 0.665, 0.382, 0.115, PAL.marine);
  F.box(0.62, 0.68, 0.368, 0.06, 0.05, 0.03, PAL.chalk);
  F.rbox(0.42, 1.22, 0.35, 0.3, 0.2, 0.024, 0.01, PAL.marine);
  F.disc(0.42, 1.32, 0.368, 0.07, PAL.brass, { seg: 12 });
  F.disc(0.45, 1.34, 0.376, 0.058, PAL.marine, { seg: 12 });
  for (const s of [-1, 1]) F.rod([0.42 + s * 0.1, 1.4, 0.35], [0.42 + s * 0.1, 1.51, 0.35], 0.008, chrom, { seg: 4, caps: true });
  return { w: 1.54, d: 1.1, h: 1.7, fleck: [1.4, 0.9] };
}

export const ortsstuecke3 = { schiefefenster, farbfenster, dartkleingedrucktes, nietenlok, spiegelkamera, golftunnel, schildschild, stresskeks, billardparker, kutschpreis, papierschiff, vierupdate, baerchenpflanze, entenfenster };
