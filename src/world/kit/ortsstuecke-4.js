// Vierte Reihe der kleinen Stücke am Platz. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite
// nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken.js.
import { PAL } from './palette.js';
import { ziffern } from './ortsstuecke-2.js';
import { baer } from './ortsstuecke-3.js';
import { FIGUR } from '../../curve.js';
import { rohr, ring, pinselzahl, ohr } from './feinbau.js';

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
  const zug = [[-0.35, 1.23], [-0.27, 1.37], [-0.22, 1.4], [-0.25, 1.27], [-0.29, 1.21], [-0.2, 1.24], [-0.14, 1.31], [-0.1, 1.25], [-0.05, 1.31], [-0.01, 1.25], [0.05, 1.28], [0.12, 1.4], [0.1, 1.24], [0.17, 1.3], [0.21, 1.25], [0.28, 1.27], [0.36, 1.33]];
  rohr(F, (lod ? zug.filter((_, i) => i % 2 === 0) : zug).map(([x, y]) => [x, y, -0.214]), 0.012, weiss, 4);
  rohr(F, [[-0.28, 1.175, -0.214], [0, 1.165, -0.214], [0.33, 1.2, -0.214]], (t) => 0.012 - 0.007 * t, weiss, 4);
  // Nähte am Stoff und vier Knöpfe
  if (!lod) for (const x of [-0.4, 0.4]) for (const y of [1.18, 1.41]) F.ball(x, y, -0.212, 0.018, PAL.brass, { ...klein, sz: 0.6 });
  // der dicke Filzstift lehnt am Stuhl
  F.rod([0.62, 0.075, 0.42], [0.5, 0.86, 0.2], 0.07, tinte, { seg: lod ? 6 : 10, caps: true });
  F.rod([0.524, 0.7, 0.244], [0.496, 0.89, 0.193], 0.08, rot, { seg: lod ? 6 : 10, caps: true });
  F.cyl(0.624, 0, 0.427, 0.03, 0.055, 0.1, weiss, { seg: 7 });
  if (!lod) F.rod([0.575, 0.7, 0.335], [0.555, 0.84, 0.297], 0.014, weiss, stab);
  return { w: 1.44, d: 1.1, h: 1.6, fleck: [1.2, 1.0] };
}

// Eine sitzende Katze, 62 cm hoch: großer runder Kopf, Schwanz um die Pfoten
function katze(b, fell, bauch, streif) {
  const { F, lod } = b;
  b.organisch(() => {
    F.ball(0, 0.17, -0.04, 0.17, fell, { ...rund, sy: 1.1, sz: 1.15 });
    F.ball(0, 0.29, 0.02, 0.13, fell, { ...rund, sy: 1.2 });
    F.ball(0, 0.24, 0.08, 0.095, bauch, { ...rund, sy: 1.5 });
    F.ball(0, 0.49, 0.06, 0.158, fell, { ...rund, sx: 1.14, sy: 0.94 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.115, 0.1, 0.03, 0.095, fell, { ...rund, sz: 1.3 });
      F.rod([s * 0.06, 0.26, 0.09], [s * 0.065, 0.04, 0.15], 0.042, fell, { seg: 5, caps: true });
      F.ball(s * 0.065, 0.036, 0.17, 0.046, bauch, { ...klein, sy: 0.8, sz: 1.25 });
      ohr(b, [s * 0.1, 0.585, 0.04], s, 0.068, 0.15, fell, PAL.blossom[0]);
      // Knopfaugen mit einem Lichtpunkt
      F.ball(s * 0.066, 0.505, 0.198, 0.03, tinte, { ...klein, sy: 1.15, sz: 0.6 });
      if (!lod) F.ball(s * 0.066 - 0.009, 0.52, 0.213, 0.009, weiss, klein);
      F.ball(s * 0.03, 0.448, 0.196, 0.036, bauch, { ...klein, sy: 0.8, sz: 0.8 });
      // Schnurrhaare
      if (!lod) for (const k of [-1, 1]) F.rod([s * 0.05, 0.45 + k * 0.008, 0.215], [s * 0.17, 0.455 + k * 0.022, 0.19], 0.003, bauch, { seg: 3, r1: 0.001 });
    }
    F.ball(0, 0.472, 0.222, 0.017, PAL.wall[2], { ...klein, sx: 1.3, sy: 0.8 });
    // Streifen auf Stirn und Rücken
    if (!lod) for (const x of [-0.05, 0, 0.05]) F.rod([x, 0.638 - Math.abs(x) * 0.3, 0.05], [x * 0.8, 0.578, 0.188 - Math.abs(x) * 0.12], 0.013, streif, { r1: 0.004, seg: 5, caps: true });
    rohr(F, [[0.08, 0.06, -0.17], [0.2, 0.05, -0.12], [0.26, 0.05, 0.02], [0.2, 0.05, 0.15]], (t) => 0.044 - 0.008 * t, fell, 6);
    F.ball(0.2, 0.05, 0.15, 0.042, bauch, klein);
  }, FIGUR);
}

// Valletta. Die erste Katze kommt immer wieder, die zweite nimmt die Karte.
function kartenkatzen(b) {
  const { F, lod } = b;
  F.rbox(0, 0, -0.06, 1.5, 0.5, 0.52, 0.04, PAL.wall[1]);
  F.rbox(0, 0.48, -0.06, 1.6, 0.08, 0.62, 0.03, PAL.wall[0]);
  // drei Lagen Quader, jede zweite versetzt
  if (!lod) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const [x0, x1] = [i - 2, i - 1].map((k) => Math.min(0.72, Math.max(-0.72, (k + (j % 2) * 0.5) * 0.38)));
    const breit = i === 3 && j % 2 === 0 ? x1 - x0 : x1 - x0;
    if (breit > 0.05) F.rbox((x0 + x1) / 2, 0.03 + j * 0.15, 0.2, breit - 0.02, 0.13, 0.03, 0.012, (i + j) % 3 ? PAL.wall[0] : PAL.wall[6]);
  }
  b.xf([-0.4, 0.56, -0.06], [0, 0.3, 0], 1.15, () => katze(b, PAL.kuerbis[1], weiss, PAL.kuerbis[0]));
  b.xf([0.38, 0.56, -0.06], [0, -0.2, 0], 1.15, () => katze(b, PAL.darkMetal, PAL.stone, tinte));
  // die Visitenkarte im Maul, mit Kopf und drei Zeilen
  b.xf([0.38, 0.56, -0.06], [0, -0.2, 0], 1.15, () => {
    F.box(0, 0.305, 0.242, 0.25, 0.14, 0.012, weiss);
    F.disc(-0.075, 0.38, 0.2525, 0.035, PAL.wall[2], { seg: 8 });
    F.box(-0.075, 0.405, 0.253, 0.018, 0.03, 0.008, PAL.timber);
    if (!lod) for (const [y, w] of [[0.405, 0.1], [0.375, 0.12], [0.345, 0.08]]) F.box(0.035, y, 0.252, w, 0.012, 0.008, tinte);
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
    pinselzahl(F, zahl, x + 0.04, 0.68, dick / 2 + 0.032, 0.3, 0.024, tinte);
    if (!lod) for (const y of [1.14, 0.46]) F.box(x + 0.04, y, dick / 2 + 0.022, 0.34, 0.03, 0.012, PAL.gold);
  };
  buch(0.36, blau, '2', 0.26);
  buch(-0.36, rot, '1', 0.3);
  // Lesezeichen in Band zwei
  for (const [x, c, h] of [[0.5, senf, 0.12], [0.22, rot, 0.08], [0.36, gruen, 0.1]]) F.box(x, 1.2, 0.02, 0.06, h, 0.014, c);
  // Band eins ist ein Geschenk: Schleife aus zwei Schlaufen, die Enden hängen über den Deckel
  for (const s of [-1, 1]) {
    const v = [[0.01, 1.29], [0.07, 1.36], [0.17, 1.4], [0.21, 1.34], [0.14, 1.29], [0.02, 1.285]];
    rohr(F, v.map(([x, y]) => [-0.36 + s * x, y, 0.06]), 0.024, senf, 5);
    rohr(F, [[-0.36, 1.285, 0.06], [-0.36 + s * 0.05, 1.27, 0.15], [-0.36 + s * 0.09, 1.2, 0.182], [-0.36 + s * 0.13, 1.1, 0.184]], 0.02, senf, 5);
  }
  F.ball(-0.36, 1.29, 0.065, 0.045, PAL.orange, klein);
  return { w: 1.66, d: 0.86, h: 1.46, fleck: [1.6, 0.8] };
}

// Wiesbaden. Im Automaten liegt eine Uhr, heraus kommen Nieten mit Flaggen.
function uhrenautomat({ F, L, lod }) {
  const z0 = -0.14;
  F.rbox(0, 0, z0, 0.92, 0.62, 0.66, 0.05, rot);
  F.rbox(0, 0.6, z0, 0.98, 0.07, 0.72, 0.03, senf);
  for (const s of [-1, 1]) for (const z of [-0.29, 0.29]) F.box(s * 0.43, 0.66, z0 + z, 0.055, 0.82, 0.055, chrom);
  F.box(0, 0.66, z0 - 0.265, 0.8, 0.82, 0.03, PAL.marine);
  F.rbox(0, 1.46, z0, 0.98, 0.2, 0.72, 0.05, rot);
  for (let i = 0; i < (lod ? 4 : 7); i++) L.ball(-0.39 + (i * 0.78) / (lod ? 3 : 6), 1.56, z0 + 0.365, 0.036, i % 2 ? PAL.haze : PAL.brass, { ...klein, flat: true });
  // Kapseln rund um das Kissen, darin stecken die Nieten
  if (!lod) for (const [x, z, c] of [[-0.32, 0.17, blau], [0.33, 0.2, PAL.orange], [-0.34, -0.02, rot], [0.35, 0.02, gruen], [-0.31, -0.17, senf], [0.3, -0.16, PAL.lavendel[1]], [0.1, -0.18, rot], [-0.12, -0.17, blau]]) {
    F.ball(x, 0.735, z0 + z, 0.065, weiss, { ...rund, lat: [-1.571, 0] });
    F.ball(x, 0.735, z0 + z, 0.065, c, { ...rund, lat: [0, 1.571] });
  }
  // die goldene Uhr auf dem Kissen, darüber der Greifer
  F.rbox(0, 0.665, z0 + 0.05, 0.46, 0.12, 0.34, 0.05, PAL.lavendel[1]);
  F.rbox(0, 0.775, z0 + 0.06, 0.12, 0.45, 0.035, 0.015, PAL.kuerbis[0]);
  F.rod([0, 1.0, z0 + 0.05], [0, 1.0, z0 + 0.12], 0.14, PAL.gold, { seg: lod ? 8 : 16, caps: true });
  F.disc(0, 1.0, z0 + 0.126, 0.11, weiss, { seg: lod ? 8 : 16 });
  if (!lod) for (let i = 0; i < 12; i++) F.ball(0.088 * Math.sin((i * Math.PI) / 6), 1.0 + 0.088 * Math.cos((i * Math.PI) / 6), z0 + 0.128, i % 3 ? 0.006 : 0.011, tinte, klein);
  F.box(0, 1.0, z0 + 0.133, 0.014, 0.075, 0.008, tinte);
  F.box(0.03, 0.993, z0 + 0.133, 0.07, 0.014, 0.0085, tinte);
  F.rod([0.2, 1.4, z0 - 0.27], [0.2, 1.4, z0 - 0.05], 0.026, chrom, stab);
  F.rod([0.2, 1.4, z0 - 0.08], [0.2, 1.3, z0 - 0.08], 0.018, chrom, stab);
  F.ball(0.2, 1.3, z0 - 0.08, 0.05, chrom, klein);
  for (const w of [0.5, 2.6, 4.7]) rohr(F, [[0, 1.3], [0.09, 1.25], [0.115, 1.17], [0.05, 1.09]].map(([q, y]) => [0.2 + q * Math.cos(w), y, z0 - 0.08 + q * Math.sin(w)]), 0.016, chrom, 4);
  F.rbox(-0.18, 0.14, z0 + 0.33, 0.34, 0.24, 0.03, 0.01, tinte);
  F.rod([0.22, 0.34, z0 + 0.33], [0.22, 0.34, z0 + 0.37], 0.07, chrom, { seg: 9, caps: true });
  F.box(0.22, 0.3, z0 + 0.372, 0.014, 0.08, 0.01, tinte);
  F.rbox(0.22, 0.46, z0 + 0.332, 0.2, 0.08, 0.02, 0.008, PAL.brass);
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
function verdecktewerbung({ F, L, lod }) {
  F.rbox(0, 0, -0.05, 1.5, 0.08, 0.8, 0.03, PAL.granite);
  const tafel = (x, y, z, w, h) => {
    for (const s of w > 0.6 ? [-1, 1] : [0]) F.box(x + s * w * 0.32, 0.06, z - 0.03, 0.06, y - 0.03, 0.06, PAL.darkMetal);
    F.rbox(x, y, z, w, h, 0.1, 0.02, tinte);
  };
  // hinten: Glückwunsch zum Geburtstag
  tafel(0.02, 1.2, -0.32, 0.56, 0.44);
  L.box(0.02, 1.24, -0.266, 0.49, 0.36, 0.01, PAL.blossom[0], schein);
  F.rbox(0.02, 1.3, -0.255, 0.22, 0.1, 0.02, 0.01, weiss);
  for (const x of [-0.05, 0.02, 0.09]) {
    F.box(x, 1.4, -0.255, 0.018, 0.07, 0.012, blau);
    L.ball(x, 1.485, -0.255, 0.02, PAL.brass, { ...klein, sy: 1.4, flat: true });
  }
  // vorn links ein Burger, vorn rechts ein Turnschuh
  tafel(-0.39, 0.4, 0.06, 0.7, 0.98);
  L.box(-0.39, 0.45, 0.116, 0.62, 0.88, 0.01, PAL.signYellow, schein);
  // Strahlenkranz hinter dem Burger
  if (!lod) for (let i = 0; i < 12; i++) {
    const [u, v] = [i * 0.5236 - 0.13, i * 0.5236 + 0.13];
    const [cx, cy] = [-0.39, 0.86];
    const weit = (w) => Math.min(0.3 / Math.max(1e-6, Math.abs(Math.cos(w))), (Math.sin(w) > 0 ? 0.45 : 0.39) / Math.max(1e-6, Math.abs(Math.sin(w))));
    L.tri([cx, cy, 0.123], [cx + Math.cos(u) * weit(u), cy + Math.sin(u) * weit(u), 0.123], [cx + Math.cos(v) * weit(v), cy + Math.sin(v) * weit(v), 0.123], PAL.field[3], schein);
  }
  F.ball(-0.39, 0.9, 0.13, 0.225, PAL.kuerbis[1], { ...rund, sy: 0.75, sz: 0.3, lat: [0, 1.571] });
  for (const [y, h, c, w] of [[0.79, 0.055, rot, 0.43], [0.72, 0.07, PAL.timber, 0.45], [0.61, 0.1, PAL.kuerbis[1], 0.43]]) F.rbox(-0.39, y, 0.13, w, h, 0.09, 0.04, c);
  // Salat in Wellen, eine Ecke Käse hängt über
  rohr(F, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !lod || i % 2 === 0).map((i) => [-0.63 + i * 0.06, 0.875 + (i % 2 ? -0.022 : 0.012), 0.165]), 0.026, gruen, 5);
  F.tri([-0.53, 0.795, 0.18], [-0.33, 0.795, 0.18], [-0.43, 0.7, 0.182], PAL.signYellow, { beide: true });
  if (!lod) for (const [x, y] of [[-0.5, 0.97], [-0.42, 1.02], [-0.33, 1.01], [-0.27, 0.95], [-0.38, 0.96]]) F.ball(x, y, 0.188, 0.012, weiss, { ...klein, sx: 1.5 });
  tafel(0.43, 0.52, 0.1, 0.72, 0.8);
  L.box(0.43, 0.57, 0.156, 0.64, 0.7, 0.01, blau, schein);
  // Turnschuh von der Seite: Sohle, runde Kappe, Schaft, Streifen und Senkel
  F.rbox(0.43, 0.74, 0.18, 0.5, 0.06, 0.05, 0.024, weiss);
  F.extrude([[0.21, 0.795], [0.66, 0.795], [0.665, 0.85], [0.62, 0.895], [0.53, 0.92], [0.45, 0.97], [0.4, 1.07], [0.36, 1.1], [0.24, 1.1], [0.2, 1.06], [0.215, 0.95]], 0.165, 0.2, rot);
  F.ball(0.6, 0.835, 0.185, 0.062, weiss, { ...rund, sy: 0.75, sz: 0.5 });
  rohr(F, [[0.25, 0.94, 0.203], [0.33, 0.85, 0.203], [0.47, 0.88, 0.203]], (t) => 0.016 - 0.01 * t, weiss, 5);
  if (!lod) for (const [x, y] of [[0.5, 0.915], [0.455, 0.95], [0.425, 1.0]]) F.rod([x - 0.05, y - 0.03, 0.204], [x + 0.012, y + 0.012, 0.204], 0.009, weiss, { seg: 5, caps: true });
  F.rbox(0.3, 1.09, 0.18, 0.15, 0.025, 0.03, 0.01, weiss);
  // Lichterketten um die beiden großen Rahmen
  if (!lod) for (const [x, y, z, w, h] of [[-0.39, 0.4, 0.11, 0.7, 0.98], [0.43, 0.52, 0.15, 0.72, 0.8]]) for (let i = 0; i < 5; i++) for (const s of [0, 1]) {
    L.ball(x - w / 2 + 0.05 + (i * (w - 0.1)) / 4, y + 0.02 + s * (h - 0.04), z + 0.004, 0.019, PAL.brass, { ...klein, flat: true });
  }
  return { w: 1.7, d: 0.96, h: 1.7, fleck: [1.6, 0.9] };
}

// Wolfsburg. Die Linie 380 fährt in Wolfsburg nach Wolfsburg.
function linie380({ F, L, lod }) {
  const n = lod ? 7 : 12;
  F.rbox(-0.1, 0.13, -0.12, 1.46, 0.36, 0.5, 0.06, gruen);
  F.rbox(-0.1, 0.46, -0.12, 1.42, 0.36, 0.47, 0.06, weiss);
  F.rbox(-0.1, 0.8, -0.12, 1.3, 0.05, 0.4, 0.02, gruen);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.box(-0.36 + i * 0.27, 0.51, -0.12 + s * 0.236, 0.22, 0.2, 0.012, PAL.glassDark);
  // Falttür aus zwei Flügeln, Windschutzscheibe, Radkästen und Außenspiegel
  for (const x of [-0.725, -0.635]) F.rbox(x, 0.2, 0.135, 0.08, 0.5, 0.014, 0.005, PAL.glass);
  for (const x of [-0.5, 0.34]) rohr(F, [0, 1, 2, 3, 4, 5, 6].map((i) => [x - 0.155 * Math.cos(i * 0.5236), 0.14 + 0.155 * Math.sin(i * 0.5236), 0.132]), 0.016, PAL.fir, 5);
  F.box(-0.1, 0.44, -0.12, 1.45, 0.024, 0.506, senf);
  rohr(F, [[0.62, 0.74, 0.06], [0.7, 0.76, 0.12], [0.71, 0.68, 0.13]], 0.012, tinte, 4);
  F.rbox(0.71, 0.58, 0.13, 0.03, 0.12, 0.07, 0.012, tinte);
  F.box(0.61, 0.5, -0.12, 0.02, 0.24, 0.38, PAL.glassDark);
  for (const s of [-1, 1]) {
    L.ball(0.622, 0.27, -0.12 + s * 0.17, 0.045, PAL.brass, { ...klein, flat: true });
    for (const x of [-0.5, 0.34]) {
      F.rod([x, 0.135, -0.12 + s * 0.17], [x, 0.135, -0.12 + s * 0.26], 0.135, tinte, { seg: n, caps: true });
      F.rod([x, 0.135, -0.12 + s * 0.2], [x, 0.135, -0.12 + s * 0.268], 0.065, chrom, { seg: 8, caps: true });
    }
  }
  // Anzeige über den Fenstern
  F.rbox(0.05, 0.7, 0.115, 0.5, 0.13, 0.03, 0.01, tinte);
  ziffern(L, '380', -0.02, 0.72, 0.134, 0.085, PAL.brass);
  L.tri([0.17, 0.735, 0.134], [0.17, 0.795, 0.134], [0.24, 0.765, 0.134], PAL.brass, { beide: true, flat: true });
  // Haltestelle mit Pfeil im Kreis: Abfahrt und Ziel sind gleich
  F.cyl(0.62, 0, 0.32, 0.17, 0.15, 0.06, PAL.stone, { seg: 9 });
  F.cyl(0.62, 0.05, 0.3, 0.027, 0.027, 1.42, chrom, { seg: 6 });
  F.ball(0.62, 1.47, 0.3, 0.03, chrom, klein);
  F.rbox(0.62, 0.72, 0.345, 0.38, 0.26, 0.03, 0.01, tinte);
  ziffern(L, '380', 0.62, 0.77, 0.366, 0.15, PAL.brass);
  F.rod([0.62, 1.33, 0.32], [0.62, 1.33, 0.345], 0.23, PAL.signYellow, { seg: lod ? 9 : 16, caps: true });
  if (!lod) ring(F, 0.62, 1.33, 0.342, 0.222, 0.012, PAL.fir);
  rohr(F, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((i) => !lod || i % 2 === 0).map((i) => [0.62 + 0.13 * Math.cos(0.5 + i * 0.52), 1.33 + 0.13 * Math.sin(0.5 + i * 0.52), 0.352]), 0.022, PAL.fir, 5);
  F.tri([0.62 + 0.06, 1.33 - 0.05, 0.366], [0.62 + 0.2, 1.33 - 0.09, 0.366], [0.62 + 0.15, 1.33 + 0.045, 0.366], PAL.fir, { beide: true });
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
  // die Drei liegt vorn, oben die Fünf
  for (const [x, y] of [[-0.025, 0.695], [0, 0.67], [0.025, 0.645]]) F.ball(0.68 + x, y, 0.429, 0.011, tinte, klein);
  if (!lod) for (const [x, z] of [[-0.025, -0.025], [0.025, 0.025], [0, 0], [-0.025, 0.025], [0.025, -0.025]]) F.ball(0.68 + x, 0.719, 0.38 + z, 0.011, tinte, klein);
  // offene Tüte
  F.rbox(-0.62, 0.62, 0.34, 0.24, 0.3, 0.12, 0.05, PAL.gold, { prof: [[0.03, 0], [0, 0.05], [0, 0.2], [0.03, 0.27], [0.015, 0.3]], top: false });
  if (!lod) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) F.tri([-0.72 + i * 0.0286, 0.918, 0.34 + s * 0.044], [-0.6914 + i * 0.0286, 0.918, 0.34 + s * 0.044], [-0.7057 + i * 0.0286, 0.945, 0.34 + s * 0.05], PAL.gold, { beide: true });
  for (const [x, z, c] of [[-0.68, 0.34, rot], [-0.61, 0.35, gruen], [-0.55, 0.34, PAL.orange], [-0.64, 0.325, senf]]) F.ball(x, 0.905, z, 0.042, c, klein);
  F.disc(-0.62, 0.76, 0.405, 0.06, rot, { seg: 8 });
  if (!lod) for (const [x, y, q] of [[0, 0.745, 0.026], [0, 0.782, 0.02], [-0.016, 0.8, 0.008], [0.016, 0.8, 0.008]]) F.disc(-0.62 + x, y, 0.41, q, weiss, { seg: 8 });
  return { w: 1.58, d: 1.12, h: 1.12, fleck: [1.5, 1.0] };
}

const einsd = (v) => v.map((q) => q / Math.hypot(...v));

// Ravensburg. Zweimal dieselbe Treppe, das kann nur ein Filmfehler sein.
function filmfehler(b) {
  const { F, lod } = b;
  const stufen = 5;
  for (const x of [-0.43, 0.43]) {
    for (let i = 0; i < stufen; i++) F.box(x, 0, 0.12 - i * 0.14, 0.66 - i * 0.002, 0.14 * (i + 1), 0.14 + 0.001 * i, i % 2 ? PAL.stone : PAL.wall[0]);
    // Handlauf links, an beiden Treppen genau gleich
    const h = x - 0.3;
    for (const [y, z] of [[0.13, 0.12], [0.41, -0.16], [0.69, -0.44]]) F.rod([h, y, z], [h, y + 0.36, z], 0.015, tinte, stab);
    rohr(F, [[h, 0.44, 0.19], [h, 0.49, 0.12], [h, 0.77, -0.16], [h, 1.05, -0.44], [h, 1.06, -0.5]], 0.022, tinte);
    // derselbe Blumentopf auf derselben Stufe
    const t = x + 0.17;
    F.lathe(t, 0.42, -0.16, [[0.06, 0], [0.078, 0.1], [0.09, 0.1], [0.09, 0.135]], PAL.roof[2], { seg: 7 });
    F.ball(t, 0.63, -0.16, 0.115, gruen, { ...rund, laub: true });
    for (const [dx, dy, dz] of [[-0.06, 0.05, 0.07], [0.05, 0.08, 0.05], [0, 0.0, 0.11], [0.07, 0.0, 0.08], [-0.02, 0.11, 0.0]]) {
      if (lod) F.ball(t + dx, 0.63 + dy, -0.16 + dz, 0.03, rot, klein);
      else F.bluete([t + dx, 0.63 + dy, -0.16 + dz], einsd([dx, dy + 0.02, dz]), 0.042, rot, dx * 20);
    }
  }
  // Filmklappe davor
  // (klein und tief zwischen beiden, damit man von jeder alles sieht)
  b.xf([0, 0.004, 0.36], [-0.16, 0, 0], 0.82, () => {
    F.rbox(0, 0.0, 0, 0.56, 0.36, 0.045, 0.012, tinte);
    F.box(0, 0.19, 0.024, 0.5, 0.01, 0.008, weiss);
    F.box(0.02, 0.03, 0.024, 0.01, 0.16, 0.008, weiss);
    pinselzahl(F, '2', -0.13, 0.04, 0.026, 0.12, 0.011, weiss);
    F.rod([0.08, 0.05, 0.026], [0.2, 0.16, 0.026], 0.012, rot, { seg: 6, caps: true });
    F.rod([0.08, 0.16, 0.026], [0.2, 0.05, 0.026], 0.012, rot, { seg: 6, caps: true });
    for (const [y, w] of [[0.31, 0.4], [0.25, 0.3]]) F.box(-0.24 + w / 2, y, 0.024, w, 0.014, 0.008, PAL.stone);
    // Zahnleiste und der aufgeklappte Balken, schwarz-weiß gestreift
    for (let i = 0; i < 8; i++) F.box(-0.245 + i * 0.07, 0.36, 0, 0.07, 0.06, 0.04, i % 2 ? tinte : weiss);
    F.ball(-0.26, 0.42, 0, 0.032, chrom, klein);
    b.xf([-0.26, 0.42, 0], [0, 0, 0.42], 1, () => {
      for (let i = 0; i < 8; i++) F.box(0.035 + i * 0.07, 0.004, 0, 0.07, 0.06, 0.038, i % 2 ? weiss : tinte);
    });
  });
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
    if (lod) return;
    // Hörschlitz, Uhrzeit auf dem Sperrbild; der Sprung läuft von der Ecke her durchs Glas
    F.box(x, y + 0.572, z + 0.019, 0.05, 0.008, 0.008, PAL.stone);
    for (const [dy, w] of [[0.24, 0.09], [0.215, 0.06]]) F.box(x, y + 0.265 + dy, z + 0.0245, w, 0.012, 0.004, weiss);
    if (!kipp) return void F.ball(x, y + 0.34, z + 0.024, 0.02, weiss, { ...klein, sz: 0.3 });
    const e = [x + 0.075, y + 0.545];
    for (const weg of [[[-0.03, -0.05], [-0.04, -0.11], [-0.085, -0.17]], [[-0.05, -0.02], [-0.09, -0.045], [-0.145, -0.05]], [[-0.012, -0.07], [-0.005, -0.15], [-0.03, -0.24]], [[-0.04, -0.11], [-0.015, -0.12], [-0.005, -0.15]]]) {
      let von = weg.length && weg[0][0] === -0.04 ? weg.shift() : [0, 0];
      for (const p of weg) {
        F.rod([e[0] + von[0], e[1] + von[1], z + 0.026], [e[0] + p[0], e[1] + p[1], z + 0.026], 0.004, weiss, { seg: 3, caps: true });
        von = p;
      }
    }
  };
  pokal(-0.5, 0.43, 0.12, tinte, PAL.skyTop, true);
  pokal(0, 0.43, 0.12, rot, PAL.haze, false);
  pokal(0.5, 0.43, 0.12, PAL.lavendel[1], PAL.glassDark, true);
  pokal(-0.27, 0.75, -0.24, weiss, gruen, false);
  pokal(0.27, 0.75, -0.24, PAL.gold, PAL.skyHorizon, true);
  // eins klingelt noch
  for (const s of [-1, 1]) for (const r of lod ? [0.17] : [0.15, 0.2]) {
    rohr(F, [-0.55, -0.28, 0, 0.28, 0.55].map((w) => [0.27 + s * r * Math.cos(w), 1.17 + r * Math.sin(w), -0.24]), 0.012, rot, 5);
  }
  // Lorbeer an der Vorderseite
  if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const w = -1.35 + i * 0.52;
    F.ball(s * 0.12 * Math.cos(w), 0.2 + 0.12 * Math.sin(w), 0.236, 0.034, senf, { ...klein, sx: 0.55, sz: 0.3 });
  }
  if (!lod) pinselzahl(F, '1', 0, 0.13, 0.236, 0.13, 0.014, senf);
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
  if (!lod) for (let i = 0; i < 12; i++) F.ball(0.52 + 0.1 * Math.sin((i * Math.PI) / 6), 0.62 + 0.1 * Math.cos((i * Math.PI) / 6), 0.278, i % 3 ? 0.006 : 0.011, tinte, klein);
  F.box(0.52, 0.62, 0.284, 0.014, 0.085, 0.008, tinte);
  F.box(0.52, 0.55, 0.284, 0.022, 0.07, 0.008, tinte);
  for (const s of [-1, 1]) {
    F.ball(0.52 + s * 0.09, 0.775, 0.22, 0.055, PAL.gold, klein);
    F.rod([0.52 + s * 0.09, 0.75, 0.22], [0.52 + s * 0.07, 0.72, 0.22], 0.014, chrom, stab);
    F.rod([0.52 + s * 0.08, 0.49, 0.22], [0.52 + s * 0.12, 0.456, 0.22], 0.02, tinte, stab);
  }
  rohr(F, [[0.45, 0.79, 0.22], [0.49, 0.85, 0.22], [0.55, 0.85, 0.22], [0.59, 0.79, 0.22]], 0.013, chrom, 4);
  // Wimpel an der oberen Reihe
  F.rod([-0.62, 0.8, -0.3], [-0.62, 1.42, -0.3], 0.016, holz, stab);
  F.ball(-0.62, 1.43, -0.3, 0.028, PAL.gold, klein);
  // er flattert ein wenig
  const m = lod ? 2 : 6;
  const wimpel = (i, s) => [-0.62 + (0.42 * i) / m, 1.28 + s * 0.12 * (1 - i / m), -0.3 + 0.035 * Math.sin((i / m) * 5)];
  for (let i = 0; i < m; i++) {
    F.tri(wimpel(i, 1), wimpel(i, -1), wimpel(i + 1, -1), i % 2 ? weiss : blau, { beide: true });
    if (i + 1 < m) F.tri(wimpel(i, 1), wimpel(i + 1, -1), wimpel(i + 1, 1), i % 2 ? weiss : blau, { beide: true });
  }
  return { w: 1.7, d: 1.02, h: 1.46, fleck: [1.6, 0.9] };
}

// Palma. Strom vom Baum: Steckdose in der Rinde, der Stream läuft.
function baumstrom({ F, L, lod }) {
  const [bx, bz] = [-0.32, -0.1];
  F.lathe(bx, 0, bz, [[0.4, 0], [0.31, 0.06], [0.235, 0.2], [0.2, 0.5], [0.185, 0.9], [0.15, 1.2], [0.08, 1.42]], PAL.trunk, { seg: lod ? 7 : 11 });
  // Wurzeln und drei Äste, die in der Krone verschwinden
  for (const w of [0.5, 1.9, 3.4, 4.9]) F.rod([bx + 0.16 * Math.cos(w), 0.16, bz + 0.16 * Math.sin(w)], [bx + 0.42 * Math.cos(w), 0.022, bz + 0.38 * Math.sin(w)], 0.075, PAL.trunk, { r1: 0.02, seg: 6, caps: true });
  if (!lod) for (let i = 0; i < 9; i++) {
    const w = 0.35 + i * 0.68;
    const p = (r, y) => [bx + r * Math.sin(w), y, bz + r * Math.cos(w)];
    if (Math.sin(w) ** 2 > 0.12 || Math.cos(w) < 0) rohr(F, [p(0.236, 0.22 + 0.05 * (i % 3)), p(0.202, 0.52), p(0.188, 0.86 + 0.05 * (i % 2))], 0.012, PAL.timber, 4);
  }
  rohr(F, [[bx - 0.06, 0.88, bz], [bx - 0.22, 1.05, bz - 0.02], [bx - 0.3, 1.3, bz - 0.04]], (t) => 0.075 - 0.03 * t, PAL.trunk, 6);
  rohr(F, [[bx + 0.06, 0.95, bz - 0.04], [bx + 0.22, 1.1, bz - 0.08], [bx + 0.3, 1.34, bz - 0.12]], (t) => 0.07 - 0.03 * t, PAL.trunk, 6);
  const krone = lod ? [[-0.6, 1.4, -0.14, 0.21], [0.0, 1.44, -0.24, 0.24], [-0.32, 1.47, -0.14, 0.31]] : [[-0.61, 1.36, -0.12, 0.2], [0.01, 1.4, -0.22, 0.22], [-0.32, 1.42, 0.03, 0.22], [-0.33, 1.43, -0.3, 0.22], [-0.45, 1.53, -0.12, 0.2], [-0.17, 1.54, -0.13, 0.2]];
  krone.forEach(([x, y, z, r], i) => F.ball(x, y, z, r, PAL.crown[i % 2 ? 3 : 1], { ws: 11, hs: 7, sy: 0.85, laub: true, mitte: [-0.31, 1.42, -0.14] }));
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
  L.box(0.44, 0.535, -0.032, 0.44, 0.29, 0.008, PAL.skyTop, schein);
  F.box(0.44, 0.536, -0.0295, 0.438, 0.07, 0.008, PAL.crown[3]);
  F.ball(0.44, 0.7, -0.026, 0.06, PAL.wall[2], { ...rund, sz: 0.25 });
  F.box(0.44, 0.755, -0.022, 0.026, 0.045, 0.01, PAL.timber);
  F.box(0.44, 0.54, -0.024, 0.15, 0.1, 0.01, tinte);
  L.rbox(0.3, 0.765, -0.024, 0.1, 0.04, 0.01, 0.004, rot, { flat: true });
  if (!lod) for (const s of [-1, 1]) F.ball(0.44 + s * 0.022, 0.712, -0.011, 0.008, tinte, klein);
  if (!lod) for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) F.box(0.272 + i * 0.048, 0.515, 0.085 + j * 0.05, 0.036, 0.006, 0.036, PAL.darkMetal);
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
  F.rbox(x, 0.71, 0.13, 0.27, 0.065, 0.095, 0.045, tinte);
  // Rand am Helm, Atemlöcher und ein Kamm
  F.lathe(x, 0.585, 0, [[0.15, 0], [0.165, 0.02], [0.155, 0.045]], PAL.gold, { seg: 12, top: false });
  if (!lod) for (const [dx, y] of [[-0.05, 0.665], [0, 0.66], [0.05, 0.665], [-0.025, 0.635], [0.025, 0.635]]) F.ball(x + dx, y, 0.155, 0.009, tinte, klein);
  if (!lod) rohr(F, [[x, 0.82, 0.15], [x, 0.9, 0.08], [x, 0.922, 0], [x, 0.89, -0.1]], 0.018, PAL.gold, 5);
  for (const s of [-1, 1]) F.ball(x + s * 0.05, 0.742, 0.178, 0.017, weiss, klein);
  rohr(F, [[x, 0.9, -0.01], [x, 1.02, -0.02], [x, 1.07, -0.1], [x, 1.0, -0.19]], (t) => 0.03 + 0.03 * Math.sin(t * 2.6), rot, 6);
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
function nesthut(b) {
  const { F, lod } = b;
  const seg = lod ? 9 : 16;
  F.lathe(0, 0, 0, [[0.36, 0], [0.33, 0.07], [0.07, 0.13], [0.055, 0.6], [0.12, 0.68]], [holz, holz, holz, holz], { seg: 9 });
  // Hut mit breiter Krempe und Band
  F.lathe(0, 0.68, 0, [[0.56, 0.02], [0.57, 0.05], [0.33, 0.07], [0.3, 0.27], [0.26, 0.3]], [PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1], PAL.lavendel[1]], { seg, bottom: true });
  F.lathe(0, 0.75, 0, [[0.338, 0], [0.326, 0.075]], senf, { seg, top: false });
  // eine Blüte steckt am Hutband
  F.ball(0.2, 0.79, 0.28, 0.03, PAL.signYellow, klein);
  for (let i = 0; i < (lod ? 0 : 6); i++) F.ball(0.2 + 0.052 * Math.cos(i * 1.047), 0.79 + 0.052 * Math.sin(i * 1.047), 0.275 - 0.03 * Math.cos(i * 1.047), 0.032, weiss, { ...klein, sz: 0.6 });
  // Nest: Ringe aus Zweigen
  if (lod) for (let k = 0; k < 2; k++) {
    const p = (i) => [(0.23 + k * 0.07) * Math.cos(i * 0.898 + k), 1.0 + k * 0.09, (0.23 + k * 0.07) * Math.sin(i * 0.898 + k)];
    for (let i = 0; i < 7; i++) F.rod(p(i), p(i + 1), 0.055, k ? hellholz : PAL.timber, { seg: 5, caps: true });
  }
  else for (let k = 0; k < 5; k++) {
    F.torus(0, 0.995 + k * 0.034, 0, 0.225 + k * 0.024, 0.034, k % 2 ? hellholz : PAL.timber, { seg: 26, tube: 6 });
    // einzelne Halme liegen schräg über den Ringen
    for (let i = 0; i < 6; i++) {
      const [w, q] = [i * 1.047 + k * 0.7, 0.262 + k * 0.024];
      F.rod([q * Math.cos(w), 0.985 + k * 0.034, q * Math.sin(w)], [q * Math.cos(w + 0.42), 1.02 + k * 0.034, q * Math.sin(w + 0.42)], 0.011, [holz, PAL.hay, hellholz][(i + k) % 3], { seg: 5, r1: 0.006, caps: true });
    }
  }
  F.disc(0, 1.05, 0, 0.27, PAL.timber, { up: true, seg });
  if (!lod) for (let i = 0; i < 9; i++) {
    const w = i * 2.4;
    F.rod([0.3 * Math.cos(w), 1.08, 0.3 * Math.sin(w)], [0.43 * Math.cos(w + 0.3), 1.15 + 0.03 * (i % 3), 0.43 * Math.sin(w + 0.3)], 0.013, i % 2 ? holz : hellholz, { r1: 0.006, seg: 4, caps: true });
  }
  // drei Eier und der Vogel dazu
  for (const [x, z, c] of [[-0.12, 0.09, PAL.skyTop], [0.02, 0.15, PAL.blossom[0]], [0.13, 0.06, PAL.signYellow]]) F.ball(x, 1.13, z, 0.075, c, { ...rund, sy: 1.3 });
  b.organisch(() => {
    F.ball(0, 1.22, -0.1, 0.13, rot, { ...rund, sz: 1.25 });
    F.ball(0, 1.2, -0.03, 0.095, PAL.wall[2], { ...rund, sy: 1.1 });
    F.ball(0, 1.39, -0.03, 0.105, rot, rund);
    for (const s of [-1, 1]) {
      F.ball(s * 0.115, 1.23, -0.13, 0.085, PAL.rust, { ...rund, sx: 0.45, sy: 0.85, sz: 1.5 });
      F.ball(s * 0.045, 1.415, 0.055, 0.02, tinte, klein);
      if (!lod) F.ball(s * 0.045 - 0.006, 1.424, 0.07, 0.006, weiss, klein);
    }
  }, FIGUR);
  F.rod([0, 1.385, 0.06], [0, 1.37, 0.135], 0.032, PAL.orange, { r1: 0.004, seg: 6, caps: true });
  // drei Federn auf dem Kopf und der Schwanz
  for (const [x, z] of [[0, -0.02], [-0.03, -0.06], [0.03, -0.06]]) F.rod([x * 0.5, 1.47, -0.03], [x, 1.545, z - 0.03], 0.014, rot, { r1: 0.004, seg: 5, caps: true });
  for (const s of [-1, 0, 1]) F.rod([s * 0.02, 1.2, -0.23], [s * 0.07, 1.32, -0.4], 0.02, PAL.rust, { r1: 0.032, seg: 6, caps: true });
  // Luftschlangen hängen von der Krempe
  for (const [w, c] of [[0.5, rot], [1.4, gruen], [2.5, blau], [4.4, senf]]) {
    const [cx, cz] = [Math.cos(w), Math.sin(w)];
    // nah ringeln sie sich, fern reicht ein Zickzack
    rohr(F, Array.from({ length: lod ? 3 : 13 }, (_, i) => (lod ? [cx * 0.53 + (i % 2 ? 0.05 : -0.02), 0.71 - i * 0.09, cz * 0.53] : [cx * 0.53 + 0.035 * Math.sin(i * 1.57), 0.705 - i * 0.03, cz * 0.53 + 0.035 * Math.cos(i * 1.57)])), lod ? 0.016 : 0.012, c, 4);
  }
  return { w: 1.3, d: 1.2, h: 1.56, fleck: [1.1, 1.1] };
}

export const ortsstuecke4 = { regiestuhl, kartenkatzen, bandeins, uhrenautomat, verdecktewerbung, linie380, gummibrett, filmfehler, handypokale, handtuchplatz, baumstrom, reinwachsritter, nesthut };
