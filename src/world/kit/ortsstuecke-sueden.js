// Kleine Stücke am Platz, Alpen, Malta, Benelux und der Nahe Osten. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-sueden.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { LEUCHTGRUEN, rohr as rohrFein, ring, vier, pinselzahl, ohr } from './feinbau.js';

const tinte = PAL.ink;
const weiss = PAL.marking;
const rot = PAL.red;
const senf = PAL.awning[3];
const blau = PAL.awning[1];
const gruen = PAL.awning[2];
const chrom = PAL.steel;
const holz = PAL.trunk;
const hellholz = PAL.wood;
const pappe = PAL.kuerbis[1];
const rund = { ws: 8, hs: 5 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5, caps: true };
// leuchtet von selbst, bei Tag etwas gedämpft
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** Punkte auf einem Bogen um (x, y), Winkel von a bis b. */
const bogen = (x, y, r, a, b, n) => reihe(n + 1, (i) => [x + r * Math.cos(a + ((b - a) * i) / n), y + r * Math.sin(a + ((b - a) * i) / n)]);

/** Kugel; aus der Ferne genügen weniger Flächen, winzige fallen weg. */
function kugel(F, x, y, z, r, farbe, o = {}) {
  if (!F.bau.lod) return void F.ball(x, y, z, r, farbe, o);
  if (r < 0.022) return;
  F.ball(x, y, z, r, farbe, { ...o, ws: Math.min(o.ws ?? 6, r < 0.075 ? 4 : 6), hs: Math.min(o.hs ?? 4, r < 0.075 ? 2 : 4) });
}

/** Rohr wie in feinbau.js; aus der Ferne ohne Gelenkkugeln und höchstens in fünf Stücken. */
function rohr(F, punkte, r, farbe, seg = 5) {
  if (!F.bau.lod) return void rohrFein(F, punkte, r, farbe, seg);
  const m = punkte.length - 1;
  const n = Math.min(m, 5);
  const dick = typeof r === 'function' ? r : () => r;
  for (let i = 0; i < n; i++) {
    const [a, e] = [Math.round((i * m) / n), Math.round(((i + 1) * m) / n)];
    F.rod(punkte[a], punkte[e], dick(a / m), farbe, { r1: dick(e / m), seg: dick(a / m) > 0.05 ? 6 : 4 });
  }
}

/** Rundes Verbotsschild an einem Pfosten, Mitte (x, y), Vorderseite bei z + 0,03. Das Bild kommt vor den Schrägstrich. */
function verbot({ F, lod }, x, y, z, r, bild) {
  const n = lod ? 10 : 24;
  F.rod([x, y, z - 0.02], [x, y, z + 0.02], r, rot, { seg: n, caps: true });
  F.disc(x, y, z + 0.026, r * 0.8, weiss, { seg: n });
  bild(x, y, z + 0.03);
  const q = r * 0.6;
  F.rod([x - q, y + q, z + 0.055], [x + q, y - q, z + 0.055], r * 0.075, rot, { seg: 6, caps: true });
}

// Kreuzlingen. Adam steht schon in der Schweiz, das lange Rohr noch nicht.
function grenzrohr({ F, lod }) {
  const seg = lod ? 7 : 14;
  // zwei Hälften Boden mit der Grenze dazwischen
  F.rbox(-0.41, 0, 0, 0.8, 0.05, 1.0, 0.03, PAL.stone);
  F.rbox(0.41, 0, 0, 0.8, 0.05, 1.0, 0.03, PAL.wall[6]);
  for (let i = 0; i < 4; i++) F.box(0, 0.03, -0.375 + i * 0.25, 0.06, 0.035, 0.15, weiss);
  // Grenzpfosten: links Schwarz-Rot-Gold, rechts Rot-Weiß, oben eine Gabel für das Rohr
  const pfosten = (x, oben, farben) => {
    const h = (oben - 0.05) / farben.length;
    farben.forEach((c, i) => F.cyl(x, 0.05 + i * h, -0.12, 0.066, 0.066, h, c, { seg }));
    rohr(F, [[-0.105, 0.13], [-0.1, 0.03], [0, -0.02], [0.1, 0.03], [0.105, 0.13]].map(([z, y]) => [x, oben + y, -0.12 + z]), 0.02, chrom, 5);
  };
  pfosten(-0.55, 0.9, [senf, rot, tinte, senf, rot, tinte]);
  pfosten(0.55, 1.06, [rot, weiss, rot, weiss, rot, weiss]);
  // das Rohr vom Sperrmüll: zwei Stücke, ineinandergesteckt und mit Klebeband umwickelt
  const auf = (t) => [-0.82 + 1.6 * t, 0.935 + 0.235 * t, -0.12];
  F.rod(auf(0), auf(0.56), 0.078, pappe, { seg, caps: true });
  F.rod(auf(0.5), auf(1), 0.062, hellholz, { seg, caps: true });
  for (const t of [0.47, 0.55]) F.rod(auf(t), auf(t + 0.03), 0.085, chrom, { seg, caps: true });
  F.rod(auf(-0.003), auf(0.001), 0.058, tinte, { seg, caps: true });
  // die Naht der Pappe läuft in Spiralen
  if (!lod) for (const [a, b, r] of [[0.03, 0.44, 0.079], [0.62, 0.98, 0.063]]) rohr(F, reihe(17, (i) => {
    const [t, w] = [a + ((b - a) * i) / 16, i * 1.25];
    const p = auf(t);
    return [p[0], p[1] + r * Math.cos(w), p[2] + r * Math.sin(w)];
  }), 0.006, PAL.timber, 4);
  // Wappen: Schweizer Kreuz rechts, drei Streifen links
  F.rbox(0.55, 0.62, -0.045, 0.3, 0.3, 0.03, 0.03, rot);
  F.box(0.55, 0.735, -0.028, 0.2, 0.07, 0.014, weiss);
  F.box(0.55, 0.67, -0.028, 0.07, 0.2, 0.0145, weiss);
  F.rbox(-0.55, 0.52, -0.045, 0.34, 0.27, 0.03, 0.02, tinte);
  F.box(-0.55, 0.6, -0.028, 0.34, 0.08, 0.014, rot);
  F.box(-0.55, 0.52, -0.028, 0.34, 0.08, 0.014, senf);
  // ein Paar Schuhe steht drüben, die Zehen nach vorn
  for (const s of [-1, 1]) {
    const x = 0.38 + s * 0.09;
    F.rbox(x, 0.05, 0.22, 0.125, 0.035, 0.32, 0.06, weiss);
    F.rbox(x, 0.08, 0.15, 0.11, 0.11, 0.17, 0.05, blau);
    kugel(F, x, 0.09, 0.28, 0.058, blau, { ...rund, sz: 1.5, lat: [0, 1.571] });
    F.disc(x, 0.1915, 0.15, 0.036, tinte, { up: true, seg: 8 });
    if (!lod) for (const z of [0.24, 0.275]) F.rod([x - 0.035, 0.148 - (z - 0.24) * 0.2, z], [x + 0.035, 0.148 - (z - 0.24) * 0.2, z], 0.009, weiss, stab);
  }
  return { w: 1.7, d: 1.02, h: 1.3, fleck: [1.6, 0.95] };
}

/** Trompete, 0,5 lang, Trichter nach rechts, liegt in der Ebene z = 0. */
function trompete(F, lod, farbe, dick) {
  rohr(F, [[-0.25, 0.04, 0], [-0.1, 0.04, 0], [0.12, 0.04, 0]], dick, farbe, 5);
  F.rod([0.1, 0.04, 0], [0.17, 0.04, 0], dick, farbe, { r1: dick * 2.2, seg: lod ? 6 : 12 });
  F.rod([0.17, 0.04, 0], [0.25, 0.04, 0], dick * 2.2, farbe, { r1: 0.105, seg: lod ? 6 : 12, caps: true });
  rohr(F, [[0.06, 0.04, 0], [0.13, 0.0, 0], [0.11, -0.055, 0], [0, -0.06, 0], [-0.12, -0.055, 0], [-0.15, 0, 0], [-0.1, 0.035, 0]], dick * 0.85, farbe, 5);
  for (const x of [-0.06, -0.01, 0.04]) {
    F.rod([x, -0.075, 0], [x, 0.09, 0], dick * 0.9, farbe, stab);
    kugel(F, x, 0.105, 0, dick * 0.9, weiss, klein);
  }
}

// Mdina. Am Stadttor sind Trompeten verboten, und elektronische Fledermäuse auch.
function trompetenverbot(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, -0.04, 1.56, 0.42, 0.6, 0.03, PAL.wall[1]);
  F.rbox(0, 0.4, -0.04, 1.66, 0.07, 0.7, 0.02, PAL.wall[0]);
  if (!lod) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const [x0, x1] = [i - 2, i - 1].map((k) => Math.min(0.75, Math.max(-0.75, (k + j * 0.5) * 0.42)));
    F.rbox((x0 + x1) / 2, 0.03 + j * 0.185, 0.255, x1 - x0 - 0.02, 0.17, 0.03, 0.012, (i + j) % 3 ? PAL.wall[0] : PAL.wall[6]);
  }
  for (const x of [-0.4, 0.4]) {
    F.cyl(x, 0.46, -0.18, 0.03, 0.03, 0.98, PAL.darkMetal, { seg: 7 });
    kugel(F, x, 1.62, -0.18, 0.04, PAL.darkMetal, klein);
    F.cyl(x, 1.4, -0.18, 0.03, 0.03, 0.22, PAL.darkMetal, { seg: 7 });
  }
  verbot(b, -0.4, 1.27, -0.12, 0.31, (x, y, z) => b.xf([x, y + 0.01, z], [0, 0, 0.12], [0.82, 0.82, 0.35], () => trompete(F, lod, tinte, 0.021)));
  verbot(b, 0.4, 1.27, -0.12, 0.31, (x, y, z) => {
    const fluegel = [[0, 0.05], [0.05, 0.06], [0.11, 0.13], [0.22, 0.07], [0.19, 0.01], [0.17, -0.05], [0.12, -0.02], [0.08, -0.07], [0.04, -0.03], [0, -0.1]];
    F.extrude([...fluegel, ...fluegel.slice(1, -1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => [x + u, y - 0.01 + v]), z - 0.002, z + 0.01, tinte);
    kugel(F, x, y + 0.055, z, 0.055, tinte, { ...rund, sz: 0.35 });
    for (const s of [-1, 1]) F.tri([x + s * 0.05, y + 0.07, z + 0.008], [x + s * 0.01, y + 0.1, z + 0.008], [x + s * 0.042, y + 0.145, z + 0.008], tinte, { beide: true });
    // Funkwellen: Sie ist elektronisch
    for (const r of [0.05, 0.09]) rohr(F, bogen(x, y + 0.12, r, 0.6, 2.54, 4).map(([u, v]) => [u, v, z + 0.004]), 0.009, blau, 4);
  });
  // unter jedem Schild liegt, was hier nicht sein darf: eine Trompete …
  b.xf([-0.42, 0.555, 0.12], [0, 0.35, -0.04], 1.15, () => trompete(F, lod, PAL.gold, 0.02));
  // … und eine Fledermaus mit Antenne und Lämpchen
  b.xf([0.4, 0.47, 0.12], [0, -0.12, 0], 1, () => {
    b.organisch(() => {
      kugel(F, 0, 0.14, 0, 0.115, PAL.lavendel[1], { ...rund, sy: 1.15 });
      kugel(F, 0, 0.12, 0.05, 0.08, PAL.heide[2], { ...rund, sy: 1.15 });
      kugel(F, 0, 0.32, 0.01, 0.13, PAL.lavendel[1], { ...rund, sx: 1.08 });
      for (const s of [-1, 1]) {
        ohr(b, [s * 0.085, 0.4, 0], s, 0.06, 0.15, PAL.lavendel[1], PAL.blossom[0]);
        kugel(F, s * 0.05, 0.33, 0.12, 0.03, tinte, { ...klein, sy: 1.15, sz: 0.6 });
        if (!lod) kugel(F, s * 0.05 - 0.009, 0.345, 0.135, 0.009, weiss, klein);
        kugel(F, s * 0.05, 0.025, 0.07, 0.036, PAL.heide[1], { ...klein, sy: 0.7, sz: 1.3 });
      }
      kugel(F, 0, 0.295, 0.137, 0.014, PAL.blossom[0], klein);
    }, FIGUR);
    for (const s of [-1, 1]) {
      F.tri([s * 0.02, 0.268, 0.132], [s * 0.04, 0.268, 0.129], [s * 0.03, 0.24, 0.13], weiss, { beide: true });
      const f = [[0.08, 0.2], [0.18, 0.32], [0.31, 0.24], [0.28, 0.17], [0.27, 0.1], [0.21, 0.13], [0.17, 0.06], [0.13, 0.1], [0.08, 0.06]].map(([u, v]) => [s * u, v]);
      F.extrude(f, -0.035, -0.015, PAL.heide[1]);
      for (const k of [2, 4, 6]) F.rod([f[1][0], f[1][1], -0.025], [f[k][0], f[k][1], -0.025], 0.013, PAL.lavendel[1], { r1: 0.007, seg: 4, caps: true });
    }
    F.rod([0, 0.44, 0], [0, 0.54, 0], 0.008, chrom, stab);
    kugel(L, 0, 0.555, 0, 0.026, rot, { ...klein, flat: true });
    kugel(L, 0, 0.14, 0.128, 0.018, LEUCHTGRUEN, { ...klein, flat: true });
  });
  return { w: 1.68, d: 0.8, h: 1.68, fleck: [1.6, 0.75] };
}

// Mellieħa. Laut Chat sieht es aus, als würden sich die Autos am Strand sonnen.
function sonnenauto(b) {
  const { F, lod } = b;
  const seg = lod ? 8 : 14;
  // Sand und Badetuch
  F.rbox(0, 0, 0, 1.66, 0.07, 1.3, 0.3, PAL.haze, { prof: [[0, 0], [0.02, 0.04], [0.09, 0.07]] });
  for (let i = 0; i < 6; i++) F.box(-0.36 + i * 0.16, 0.065, 0.06, 0.16, 0.022, 1.02, i % 2 ? weiss : PAL.wall[2]);
  if (!lod) for (let i = 0; i < 12; i++) F.box(-0.41 + i * 0.081, 0.066, 0.585, 0.02, 0.014, 0.06, weiss);
  // das Auto, rund und klein, die Schnauze zur Sonne
  const x = 0.04;
  F.rbox(x, 0.16, 0.02, 0.62, 0.2, 0.92, 0.14, rot, { prof: [[0.05, 0], [0, 0.06], [0, 0.13], [0.05, 0.2]], bottom: true });
  F.rbox(x, 0.35, -0.08, 0.53, 0.22, 0.52, 0.13, rot, { prof: [[0, 0], [0.05, 0.15], [0.1, 0.22]] });
  for (const s of [-1, 1]) {
    F.box(x + s * 0.243, 0.38, -0.09, 0.02, 0.1, 0.3, PAL.glassDark);
    for (const z of [-0.27, 0.3]) {
      F.rod([x + s * 0.23, 0.18, z], [x + s * 0.325, 0.18, z], 0.105, tinte, { seg, caps: true });
      F.rod([x + s * 0.3, 0.18, z], [x + s * 0.333, 0.18, z], 0.055, weiss, { seg: 8, caps: true });
    }
  }
  F.box(x, 0.38, -0.33, 0.34, 0.1, 0.02, PAL.glassDark);
  // Scheibe mit Sonnenbrille
  b.xf([x, 0.36, 0.178], [-0.32, 0, 0], 1, () => F.box(0, 0, 0, 0.42, 0.17, 0.02, PAL.glass));
  for (const s of [-1, 1]) {
    F.rod([x + s * 0.115, 0.46, 0.17], [x + s * 0.115, 0.455, 0.205], 0.1, tinte, { seg, caps: true });
    if (!lod) F.rod([x + s * 0.115 - 0.045, 0.45, 0.209], [x + s * 0.115 + 0.01, 0.505, 0.202], 0.01, weiss, stab);
    F.rod([x + s * 0.2, 0.475, 0.18], [x + s * 0.265, 0.49, -0.03], 0.014, tinte, stab);
    kugel(F, x + s * 0.2, 0.28, 0.462, 0.05, PAL.brass, { ...klein, sz: 0.5 });
    kugel(F, x + s * 0.13, 0.22, 0.474, 0.026, PAL.blossom[0], { ...klein, sz: 0.4 });
  }
  F.rod([x - 0.03, 0.475, 0.2], [x + 0.03, 0.475, 0.2], 0.016, tinte, stab);
  // zufriedenes Lächeln als Kühlergrill
  rohr(F, [[-0.085, 0.262, 0.478], [-0.045, 0.232, 0.486], [0.045, 0.232, 0.486], [0.085, 0.262, 0.478]].map(([u, v, z]) => [x + u, v, z]), 0.014, tinte, 5);
  // Sonnenschirm
  F.rod([-0.62, 0.04, -0.4], [-0.5, 1.62, -0.36], 0.024, weiss, { seg: 7, caps: true });
  const n = lod ? 8 : 16;
  const p = (i, r, y) => [-0.38 + r * Math.sin((i / n) * TAU) * 0.96, y, -0.2 + r * Math.cos((i / n) * TAU) * 0.8];
  for (let i = 0; i < n; i++) {
    const c = Math.floor((i * 8) / n) % 2 ? weiss : blau;
    const [o, m1, m2, u1, u2] = [[-0.502, 1.6, -0.36], p(i, 0.27, 1.55), p(i + 1, 0.27, 1.55), p(i, 0.44, 1.38), p(i + 1, 0.44, 1.38)];
    F.tri(m1, m2, o, c, { beide: true });
    vier(F, u1, u2, m2, m1, c);
  }
  kugel(F, -0.5, 1.63, -0.36, 0.035, senf, klein);
  // Sonnencreme und ein Ball
  F.rbox(0.62, 0.05, 0.36, 0.13, 0.2, 0.08, 0.035, senf);
  F.cyl(0.62, 0.25, 0.36, 0.032, 0.032, 0.06, weiss, { seg: 8 });
  F.disc(0.62, 0.15, 0.402, 0.035, PAL.orange, { seg: 8 });
  for (let i = 0; i < 6; i++) kugel(F, 0.62, 0.17, -0.3, 0.12, [rot, weiss, blau, weiss, senf, weiss][i], { hs: 6, ws: lod ? 2 : 4, a0: (i * TAU) / 6, a1: ((i + 1) * TAU) / 6, bottom: false });
  return { w: 1.7, d: 1.34, h: 1.68, fleck: [1.6, 1.2] };
}

// Dinxperlo. Vor der Schranke steht schon ein Poller, und außen herum ist alles frei.
function schrankenpoller({ F, L, lod }) {
  const seg = lod ? 8 : 16;
  F.rbox(0, 0, 0, 1.68, 0.05, 1.3, 0.05, PAL.asphaltTown);
  // Schrankenkasten und Baum
  F.rbox(-0.62, 0.04, -0.12, 0.3, 0.92, 0.32, 0.04, PAL.orange);
  F.rbox(-0.62, 0.95, -0.12, 0.34, 0.06, 0.36, 0.03, weiss);
  F.rbox(-0.62, 0.35, 0.045, 0.2, 0.28, 0.02, 0.01, PAL.darkMetal);
  kugel(L, -0.62, 1.04, -0.12, 0.06, rot, { ...rund, flat: true, lat: [-0.6, 1.571] });
  F.rod([-0.62, 0.8, 0.02], [-0.62, 0.8, 0.155], 0.07, PAL.darkMetal, { seg, caps: true });
  for (let i = 0; i < 6; i++) F.rbox(-0.565 + i * 0.165, 0.745, 0.115, 0.165, 0.11, 0.05, 0.004, i % 2 ? weiss : rot);
  kugel(F, 0.35, 0.8, 0.115, 0.05, rot, klein);
  // der Poller, genau davor
  const x = -0.08;
  F.lathe(x, 0.04, 0.34, [[0.15, 0], [0.15, 0.05], [0.1, 0.09], [0.1, 0.62], [0.13, 0.65], [0.13, 0.7], [0.07, 0.78]], [tinte, tinte, tinte, tinte, tinte, tinte], { seg });
  for (const y of [0.36, 0.5]) F.cyl(x, y, 0.34, 0.106, 0.106, 0.075, y > 0.4 ? weiss : rot, { seg });
  // der Weg außen herum, auf den Boden gemalt
  const weg = [[-0.42, 0.54], [0.1, 0.56], [0.44, 0.44], [0.58, 0.16], [0.56, -0.14], [0.46, -0.32]];
  const breit = weg.map(([u, v], i) => {
    const [a, c] = [weg[Math.max(0, i - 1)], weg[Math.min(weg.length - 1, i + 1)]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const [nx, nz] = [(-(c[1] - a[1]) / l) * 0.05, ((c[0] - a[0]) / l) * 0.05];
    return [[u + nx, 0.056, v + nz], [u - nx, 0.056, v - nz]];
  });
  for (let i = 0; i + 1 < breit.length; i++) vier(F, breit[i][0], breit[i + 1][0], breit[i + 1][1], breit[i][1], weiss);
  F.tri([0.61, 0.056, -0.38], [0.35, 0.056, -0.26], [0.36, 0.056, -0.54], weiss, { beide: true });
  // hier ist jemand längst vorbeigefahren: ein Laufrad steht dahinter
  const [ry, rz] = [0.235, -0.4];
  for (const u of [-0.32, 0.1]) {
    ring(F, u, ry, rz, 0.165, 0.022, tinte, lod ? 7 : 10);
    F.rod([u, ry, rz - 0.03], [u, ry, rz + 0.03], 0.03, chrom, { seg: 7, caps: true });
    if (!lod) for (let i = 0; i < 4; i++) F.rod([u - 0.16 * Math.cos(i * 0.785), ry - 0.16 * Math.sin(i * 0.785), rz], [u + 0.16 * Math.cos(i * 0.785), ry + 0.16 * Math.sin(i * 0.785), rz], 0.005, chrom, { seg: 3 });
  }
  rohr(F, [[-0.32, ry, rz], [-0.18, 0.42, rz], [0.03, 0.44, rz]], 0.027, blau);
  F.rod([0.1, ry, rz], [0.02, 0.6, rz], 0.02, blau, stab);
  F.rod([-0.18, 0.41, rz], [-0.2, 0.52, rz], 0.018, chrom, stab);
  F.rbox(-0.21, 0.51, rz, 0.2, 0.05, 0.11, 0.05, tinte);
  F.rod([0.02, 0.6, rz - 0.14], [0.02, 0.6, rz + 0.14], 0.018, chrom, stab);
  return { w: 1.72, d: 1.34, h: 1.14, fleck: [1.6, 1.2] };
}

/** Katzengesicht als flaches Bild, Mitte (x, y), r Halbmesser. */
function katzenbild(F, x, y, z, r, fell) {
  F.disc(x, y, z, r, fell, { seg: 12 });
  for (const s of [-1, 1]) {
    F.tri([x + s * r * 0.95, y + r * 0.3, z], [x + s * r * 0.25, y + r * 0.9, z], [x + s * r * 0.85, y + r * 1.35, z], fell, { beide: true });
    F.disc(x + s * r * 0.4, y + r * 0.15, z + 0.004, r * 0.17, tinte, { seg: 8 });
  }
  F.disc(x, y - r * 0.25, z + 0.004, r * 0.13, PAL.wall[2], { seg: 6 });
}

// Rotterdam. In der Wundertüte stecken fünf Karten, und alle schauen schon heraus.
function wundertuete({ F, L, lod }) {
  const seg = lod ? 8 : 14;
  F.rbox(0, 0, 0, 1.1, 0.12, 0.72, 0.06, PAL.darkMetal);
  F.rbox(0, 0.1, 0, 1.18, 0.05, 0.8, 0.03, senf);
  // die Tüte, unten breit, oben offen
  F.rbox(0, 0.15, 0, 0.92, 0.84, 0.42, 0.05, PAL.lavendel[1], { prof: [[0.01, 0], [0, 0.1], [0.0, 0.5], [0.02, 0.8], [0.032, 0.8], [0.036, 0.65]], top: false });
  F.rbox(0, 0.8, 0, 0.84, 0.02, 0.35, 0.03, tinte);
  const zacken = lod ? 6 : 11;
  for (const s of [-1, 1]) for (let i = 0; i < zacken; i++) {
    const [a, w] = [-0.44 + (i * 0.88) / zacken, 0.88 / zacken];
    F.tri([a, 0.945, s * 0.19], [a + w, 0.945, s * 0.19], [a + w / 2, 1.01, s * 0.195], PAL.lavendel[1], { beide: true });
  }
  // fünf Karten im Fächer
  const bilder = [
    [senf, (z) => F.extrude(reihe(10, (i) => [(i % 2 ? 0.045 : 0.1) * Math.sin((i * TAU) / 10), 0.36 + (i % 2 ? 0.045 : 0.1) * Math.cos((i * TAU) / 10)]), z, z + 0.006, weiss)],
    [gruen, (z) => { for (const [u, v] of [[-0.05, 0.38], [0.05, 0.38], [0, 0.31]]) F.disc(u, v, z + 0.004, 0.052, weiss, { seg: 10 }); }],
    [PAL.kuerbis[1], (z) => katzenbild(F, 0, 0.34, z + 0.004, 0.095, weiss)],
    [rot, (z) => { for (const s of [-1, 1]) F.disc(s * 0.042, 0.385, z + 0.004, 0.055, weiss, { seg: 12 }); F.tri([-0.092, 0.365, z + 0.005], [0.092, 0.365, z + 0.005], [0, 0.26, z + 0.005], weiss, { beide: true }); }],
    [blau, (z) => { F.disc(0, 0.35, z + 0.004, 0.09, weiss, { seg: 14 }); F.disc(0.045, 0.375, z + 0.008, 0.072, blau, { seg: 14 }); }],
  ];
  bilder.forEach(([c, bild], i) => {
    const k = i - 2;
    // die Katze steckt vorn in der Mitte
    F.bau.xf([k * 0.13, 0.84, 0.08 - Math.abs(k) * 0.055], [0, 0, -k * 0.25], 1, () => {
      F.rbox(0, 0, 0, 0.32, 0.52, 0.022, 0.03, weiss);
      F.rbox(0, 0.17, 0.004, 0.265, 0.32, 0.02, 0.02, c);
      if (!lod || k === 0) bild(0.0155);
    });
  });
  // vorn ein großes Fragezeichen, darunter noch einmal alle fünf in klein
  rohr(F, [[-0.13, 0.72, 0.222], [-0.09, 0.81, 0.222], [0.02, 0.84, 0.218], [0.13, 0.76, 0.222], [0.1, 0.65, 0.224], [0.01, 0.58, 0.224], [0, 0.5, 0.224]], 0.034, senf, 6);
  kugel(F, 0, 0.415, 0.215, 0.042, senf, { ...rund, sz: 0.7 });
  bilder.forEach(([c], i) => {
    F.rbox(-0.3 + i * 0.15, 0.2, 0.212, 0.115, 0.15, 0.02, 0.012, weiss);
    F.box(-0.3 + i * 0.15, 0.225, 0.222, 0.085, 0.1, 0.006, c);
  });
  for (const [x, z] of [[-0.5, 0.31], [0.5, 0.31]]) kugel(L, x, 0.17, z, 0.045, PAL.brass, { ...rund, flat: true });
  // eine Folge kleiner Sterne auf dem Sockel
  if (!lod) for (let i = 0; i < 7; i++) F.disc(-0.42 + i * 0.14, 0.06, 0.366, 0.02, senf, { seg });
  return { w: 1.4, d: 0.84, h: 1.42, fleck: [1.2, 0.8] };
}

// Osijek. Den Euro gibt es hier erst seit ein paar Wochen, also liegen die Münzen frisch auf Eis.
function frischemuenzen({ F, lod }) {
  const seg = lod ? 8 : 18;
  for (const x of [-0.66, 0.66]) {
    F.box(x, 0, 0.3, 0.07, 0.62, 0.07, holz);
    F.box(x, 0, -0.34, 0.07, 0.86, 0.07, holz);
  }
  F.rbox(0, 0.2, -0.02, 1.36, 0.05, 0.6, 0.02, hellholz);
  // schräge Kiste voll Eis
  const schraeg = 0.36;
  F.bau.xf([0, 0.7, 0], [schraeg, 0, 0], 1, () => {
    F.rbox(0, -0.05, 0, 1.5, 0.05, 0.92, 0.02, blau);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.73, -0.02, 0, 0.05, 0.17, 0.92, 0.015, blau);
      F.rbox(0, -0.021, s * 0.44, 1.42, 0.172, 0.05, 0.015, blau);
    }
    F.box(0, 0, 0, 1.41, 0.07, 0.85, PAL.skyTop);
    // Eiswürfel in Lagen, nach einer festen Reihe verstreut
    for (let i = 0; i < (lod ? 10 : 30); i++) {
      const [u, v] = [((i * 0.618) % 1) * 1.28 - 0.64, ((i * 0.755 + 0.17) % 1) * 0.72 - 0.36];
      F.bau.xf([u, 0.045 + (i % 3) * 0.012, v], [0.4 * Math.sin(i), i * 1.3, 0.3 * Math.cos(i * 2)], 1, () => F.box(0, 0, 0, 0.13, 0.12, 0.13, i % 3 ? weiss : PAL.skyTop));
    }
    // Münzen: Ring und Kern in zwei Farben oder Kupfer, geprägt mit einem Schachbrett
    const muenze = (u, v, r, a, c, kipp) => F.bau.xf([u, 0.145, v], [kipp, 0, 0.1 * Math.sin(u * 9)], 1, () => {
      F.cyl(0, 0, 0, r, r, 0.03, a, { seg, bottom: true });
      F.cyl(0, 0.028, 0, r * 0.7, r * 0.7, 0.008, c, { seg });
      if (!lod) for (let i = 0; i < 9; i++) if (i % 2 === 0) F.box((i % 3) * r * 0.27 - r * 0.27, 0.034, Math.floor(i / 3) * r * 0.27 - r * 0.27, r * 0.26, 0.007, r * 0.26, a);
    });
    muenze(-0.42, -0.17, 0.19, chrom, PAL.gold, 0.25);
    muenze(0.02, -0.19, 0.17, PAL.gold, chrom, 0.3);
    muenze(0.44, -0.16, 0.18, PAL.gold, PAL.brass, 0.25);
    muenze(-0.22, 0.17, 0.14, PAL.roof[2], PAL.kuerbis[1], 0.2);
    muenze(0.17, 0.18, 0.16, chrom, PAL.gold, 0.22);
    muenze(-0.54, 0.2, 0.1, PAL.roof[2], PAL.kuerbis[1], 0.2);
    // Zitrone und Petersilie wie beim Fisch
    for (const [u, v] of [[0.5, 0.2], [0.39, 0.3]]) F.bau.xf([u, 0.13, v], [0.5, 0, 0.1], 1, () => {
      F.cyl(0, 0, 0, 0.09, 0.09, 0.025, PAL.signYellow, { seg, bottom: true });
      F.disc(0, 0.027, 0, 0.072, PAL.haze, { up: true, seg });
      if (!lod) for (let i = 0; i < 3; i++) F.rod([-0.065 * Math.cos(i * 1.047), 0.028, -0.065 * Math.sin(i * 1.047)], [0.065 * Math.cos(i * 1.047), 0.028, 0.065 * Math.sin(i * 1.047)], 0.006, PAL.signYellow, { seg: 4 });
    });
    for (const [u, v] of [[-0.63, -0.02], [0.23, -0.02], [-0.03, 0.32]]) for (const [du, dv, r] of [[0, 0, 0.06], [0.05, 0.03, 0.045], [-0.045, 0.03, 0.045]]) kugel(F, u + du, 0.13, v + dv, r, gruen, { ...klein, laub: true, sy: 0.7 });
  });
  // die Tafel hinten: frisch aus dem Jahr 2023
  for (const s of [-1, 1]) F.box(s * 0.36, 0.8, -0.4, 0.04, 0.4, 0.04, holz);
  F.rbox(0, 1.14, -0.4, 0.96, 0.36, 0.05, 0.02, holz);
  F.rbox(0, 1.17, -0.372, 0.88, 0.3, 0.02, 0.01, PAL.fir);
  pinselzahl(F, '2023', 0, 1.225, -0.354, 0.19, 0.014, weiss);
  return { w: 1.56, d: 1.08, h: 1.54, fleck: [1.5, 0.95] };
}

// Amsterdam. Hinter jedem Fensterchen wartet etwas Frittiertes, dafür wäre Adam sehr weit gefahren.
function snackwand({ F, L, lod }) {
  const seg = lod ? 6 : 12;
  F.rbox(0, 0, -0.08, 1.5, 0.16, 0.56, 0.03, PAL.darkMetal);
  F.rbox(0, 0.15, -0.08, 1.56, 1.36, 0.5, 0.04, rot);
  F.rbox(0, 1.5, -0.08, 1.64, 0.14, 0.6, 0.04, senf);
  if (!lod) for (let i = 0; i < 9; i++) kugel(L, -0.72 + i * 0.18, 1.57, 0.23, 0.026, PAL.haze, { ...klein, flat: true });
  F.rbox(0, 0.2, 0.17, 1.44, 0.08, 0.16, 0.02, chrom);
  const kroket = (x, y, z) => { F.rod([x - 0.1, y + 0.05, z], [x + 0.1, y + 0.05, z], 0.05, PAL.kuerbis[0], { seg, caps: true }); for (const s of [-1, 1]) kugel(F, x + s * 0.1, y + 0.05, z, 0.05, PAL.kuerbis[0], rund); };
  const burger = (x, y, z) => { F.rbox(x, y, z, 0.2, 0.04, 0.12, 0.05, pappe); F.rbox(x, y + 0.04, z, 0.21, 0.035, 0.125, 0.05, PAL.timber); F.rbox(x, y + 0.072, z, 0.22, 0.016, 0.13, 0.05, gruen); kugel(F, x, y + 0.085, z, 0.1, pappe, { ...rund, sy: 0.75, sz: 0.6, lat: [0, 1.571] }); };
  const baellchen = (x, y, z) => { for (const [u, v] of [[-0.075, 0.04], [0, 0.04], [0.075, 0.04], [-0.037, 0.105], [0.037, 0.105]]) kugel(F, x + u, y + v, z, 0.042, PAL.kuerbis[0], rund); };
  const tasche = (x, y, z) => { F.extrude(bogen(x, y + 0.01, 0.12, 0, Math.PI, 8), z - 0.03, z + 0.03, pappe); if (!lod) for (const [u, v] of bogen(x, y + 0.01, 0.11, 0.2, 2.94, 6)) kugel(F, u, v, z + 0.03, 0.016, PAL.kuerbis[0], klein); };
  const inhalt = [kroket, burger, tasche, baellchen, baellchen, tasche, null, kroket, burger, kroket, baellchen, tasche];
  for (const [i, was] of inhalt.entries()) {
    const [x, y] = [-0.525 + (i % 4) * 0.35, 1.1 - Math.floor(i / 4) * 0.38];
    // helles Fach mit Rahmen, dahinter das Licht
    L.box(x, y + 0.02, 0.174, 0.27, 0.26, 0.01, PAL.haze, schein);
    for (const s of [-1, 1]) F.box(x + s * 0.145, y, 0.225, 0.03, 0.3, 0.12, chrom);
    F.box(x, y - 0.005, 0.226, 0.32, 0.03, 0.122, chrom);
    F.box(x, y + 0.275, 0.226, 0.32, 0.03, 0.122, chrom);
    if (was) was(x, y + 0.028, 0.225);
    // Griff und Münzschlitz
    if (was && !lod) kugel(F, x + 0.145, y + 0.13, 0.293, 0.02, tinte, klein);
    if (!lod) F.box(x - 0.09, y - 0.045, 0.176, 0.05, 0.014, 0.012, senf);
  }
  // ein Fach steht offen und ist leer: Hier war jemand schneller
  F.bau.xf([-0.525 + 0.7 - 0.145, 0.725, 0.285], [0, -1.15, 0], 1, () => {
    for (const s of [0, 1]) F.box(0.02 + s * 0.23, 0, 0, 0.03, 0.29, 0.02, chrom);
    for (const s of [0, 1]) F.box(0.135, s * 0.262, 0, 0.23, 0.028, 0.019, chrom);
    kugel(F, 0.25, 0.14, 0.018, 0.02, tinte, klein);
  });
  return { w: 1.66, d: 1.12, h: 1.68, fleck: [1.56, 0.7] };
}

// Jerewan. Gehstöcke? Nein, Fleischspieße. Im Schirmständer sieht man den Unterschied erst spät.
function spiessstaender({ F, lod }) {
  const seg = lod ? 9 : 18;
  F.lathe(0, 0, 0, [[0.34, 0], [0.4, 0.05], [0.4, 0.55], [0.43, 0.56], [0.43, 0.61], [0.37, 0.61], [0.37, 0.2]], [PAL.brass, PAL.rust, PAL.brass, PAL.brass, PAL.brass, tinte], { seg, top: false });
  F.disc(0, 0.3, 0, 0.375, tinte, { up: true, seg });
  for (const y of [0.16, 0.44]) F.lathe(0, y, 0, [[0.402, 0], [0.415, 0.015], [0.402, 0.03]], PAL.brass, { seg, top: false });
  const fleisch = PAL.timber;
  const stueck = [[fleisch, 1], [rot, 0.7], [fleisch, 1], [weiss, 0.55], [fleisch, 1], [gruen, 0.7], [fleisch, 1]];
  // zwei echte Stöcke, vier Spieße, alle mit demselben Bogengriff
  const alle = [[-0.27, 0.0, -0.36, 0.04, 0], [0.26, -0.05, 0.36, 0.0, 0], [-0.13, 0.18, -0.17, 0.2, 1], [0.13, 0.19, 0.14, 0.22, 1], [-0.09, -0.17, -0.12, -0.14, 1], [0.12, -0.16, 0.16, -0.12, 1]];
  alle.forEach(([x, z, dx, dz, echt], i) => {
    const h = 1.3 + (i % 3) * 0.09;
    const auf = (t) => [x + dx * t, 0.32 + (h - 0.32) * t, z + dz * t];
    F.rod(auf(0), auf(1), echt ? 0.016 : 0.028, echt ? chrom : i ? PAL.walnut : holz, { seg: 6, caps: true });
    // Griff: ein halber Kreis nach außen
    const o = auf(1);
    const s = x < 0 ? -1 : 1;
    rohr(F, [[0, -0.03], [0.005, 0.05], [0.05, 0.11], [0.12, 0.115], [0.165, 0.06], [0.165, 0]].map(([u, v]) => [o[0] + s * u, o[1] + v, o[2]]), echt ? 0.022 : 0.03, echt ? holz : i ? PAL.walnut : holz, 6);
    if (!echt) return void F.rod(auf(0.9), auf(0.95), 0.036, PAL.gold, { seg: 7, caps: true });
    const teile = lod ? stueck.filter((_, k) => k % 2 === 0) : stueck;
    teile.forEach(([c, dick], k) => {
      const [a, e] = [0.36 + (k * 0.5) / teile.length, 0.36 + ((k + dick * 0.92) * 0.5) / teile.length];
      F.rod(auf(a), auf(e), dick < 1 ? 0.07 : 0.062, c, { r1: dick < 1 ? 0.064 : 0.07, seg: lod ? 5 : 7, caps: true });
    });
  });
  // die Frage des Tages steht davor
  F.bau.xf([0.02, 0.0035, 0.5], [-0.2, 0, 0], 1, () => {
    F.rbox(0, 0.0, 0, 0.42, 0.44, 0.035, 0.02, hellholz);
    F.rbox(0, 0.035, 0.012, 0.35, 0.37, 0.02, 0.01, PAL.fir);
    rohr(F, [[-0.08, 0.28, 0.034], [-0.05, 0.34, 0.034], [0.02, 0.35, 0.034], [0.08, 0.3, 0.034], [0.06, 0.23, 0.034], [0.005, 0.19, 0.034], [0, 0.15, 0.034]], 0.016, weiss, 5);
    kugel(F, 0, 0.095, 0.034, 0.02, weiss, klein);
  });
  return { w: 1.7, d: 1.14, h: 1.66, fleck: [1.0, 1.0] };
}

// Bludenz. Socken mit Zitronen und Kirschen, frisch gewaschen.
function obstsocken({ F, lod }) {
  for (const s of [-1, 1]) {
    F.rbox(s * 0.74, 0, 0, 0.16, 0.08, 0.5, 0.03, PAL.stone);
    F.cyl(s * 0.74, 0.06, 0, 0.034, 0.03, 1.5, hellholz, { seg: 8 });
    kugel(F, s * 0.74, 1.58, 0, 0.05, rot, rund);
    F.rod([s * 0.74, 0.98, 0.0], [s * 0.74, 0.08, 0.2], 0.02, hellholz, stab);
  }
  rohr(F, [[-0.74, 1.5, 0], [-0.35, 1.455, 0], [0, 1.44, 0], [0.35, 1.455, 0], [0.74, 1.5, 0]], 0.012, weiss, 5);
  // Umriss einer Socke: Bund oben, Ferse hinten, Spitze vorn
  const form = [[-0.13, 0], [0.13, 0], [0.135, -0.5], [0.17, -0.62], [0.32, -0.7], [0.4, -0.78], [0.4, -0.88], [0.33, -0.95], [0.1, -0.95], [-0.06, -0.93], [-0.14, -0.84], [-0.155, -0.7], [-0.135, -0.5]];
  const socke = (x, dreh, grund, rand, obst) => F.bau.xf([x, 1.42, 0], [0, 0, dreh], 1, () => {
    F.extrude(form, -0.045, 0.045, grund);
    // Bund mit Rippen, Ferse und Spitze in der zweiten Farbe
    F.rbox(0, -0.13, 0, 0.29, 0.15, 0.125, 0.04, rand);
    if (!lod) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) F.box(-0.1 + i * 0.04, -0.12, s * 0.063, 0.014, 0.13, 0.008, weiss);
    F.extrude([[0.3, -0.69], [0.4, -0.78], [0.404, -0.88], [0.33, -0.954], [0.27, -0.954], [0.255, -0.8]], -0.052, 0.052, rand);
    F.extrude([[-0.158, -0.7], [-0.03, -0.76], [0.0, -0.86], [-0.05, -0.934], [-0.144, -0.843]], -0.052, 0.052, rand);
    for (const s of lod ? [1] : [-1, 1]) for (const [u, v, w] of [[-0.06, -0.24, 0.3], [0.065, -0.36, -0.4], [-0.065, -0.5, 0.2], [0.07, -0.61, -0.2], [0.13, -0.82, 0.3]]) F.bau.xf([u, v, s * 0.048], [0, s < 0 ? Math.PI : 0, w], 1, () => obst());
    for (const u of [-0.09, 0.09]) {
      F.rbox(u, -0.04, 0.02, 0.035, 0.13, 0.05, 0.01, hellholz);
      F.rbox(u, -0.041, -0.025, 0.034, 0.131, 0.045, 0.01, hellholz);
    }
  });
  const zitrone = () => {
    kugel(F, 0, 0, 0, 0.044, PAL.signYellow, { ...rund, sx: 1.25, sz: 0.4 });
    for (const s of [-1, 1]) kugel(F, s * 0.054, 0, 0, 0.014, PAL.signYellow, klein);
    F.tri([0.01, 0.036, 0.008], [0.075, 0.045, 0.008], [0.04, 0.075, 0.008], gruen, { beide: true });
  };
  const kirschen = () => {
    for (const [u, v] of [[-0.03, -0.022], [0.032, -0.03]]) {
      kugel(F, u, v, 0, 0.032, rot, { ...rund, sz: 0.5 });
      F.rod([u, v + 0.025, 0.004], [0.01, 0.05, 0.004], 0.005, PAL.fir, { seg: 4 });
      if (!lod) kugel(F, u - 0.01, v + 0.012, 0.014, 0.007, weiss, klein);
    }
    F.tri([0.01, 0.048, 0.006], [0.06, 0.04, 0.006], [0.045, 0.075, 0.006], gruen, { beide: true });
  };
  socke(-0.42, 0.05, PAL.skyHorizon, blau, zitrone);
  socke(0.24, -0.05, PAL.haze, gruen, kirschen);
  return { w: 1.66, d: 0.54, h: 1.64, fleck: [1.5, 0.5] };
}

// Feldkirch. Schade, dass die Berge nachts nicht beleuchtet sind. Dieser hier schon.
function bergstrahler(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.06, 1.26, 0.2, PAL.grass[1]);
  // drei Gipfel mit gezackter Schneegrenze; was nach vorn schaut, liegt im Licht der Scheinwerfer
  const berg = (x, z, r, h, n, dreh, neig) => {
    const spitze = [x + neig, h, z];
    const w = (i) => dreh + ((i % n) / n) * TAU;
    // Grate stehen vor, Rinnen liegen zurück
    const ecke = (i, y, dick) => {
      const grat = i % 2 ? 0.8 : 1.06;
      const q = (y - 0.04) / (h - 0.04);
      return [x + neig * q + Math.sin(w(i)) * r * dick * grat, y, z + Math.cos(w(i)) * r * dick * grat * 0.68];
    };
    for (let i = 0; i < n; i++) {
      const licht = Math.cos(dreh + ((i + 0.5) / n) * TAU) > 0.1;
      const T = licht ? L : F;
      const hell = (k) => (licht ? { flat: true, k: k * (i % 2 ? 1 : 0.84) } : undefined);
      const grenze = (j) => (j % 2 ? 0.44 : 0.62) * h + 0.03 * h * Math.sin(j * 2.4 + dreh);
      const g = [0, 1].map((k) => { const y = grenze((i + k) % n); return ecke(i + k, y, 1 - (y - 0.04) / (h - 0.04)); });
      const u = [0, 1].map((k) => ecke(i + k, 0.04, 1));
      T.quad(u[0], u[1], g[1], g[0], licht ? PAL.wall[6] : PAL.granite, hell(0.72));
      T.tri(g[0], g[1], spitze, licht ? PAL.haze : weiss, hell(0.98));
    }
  };
  const n = lod ? 8 : 12;
  berg(-0.04, -0.2, 0.62, 1.4, n, 0.1, -0.04);
  berg(-0.4, -0.13, 0.42, 0.86, n, 0.4, -0.06);
  berg(0.4, -0.16, 0.42, 1.0, n, -0.2, 0.08);
  // zwei Scheinwerfer auf Dreibeinen, die nach oben zeigen
  for (const s of [-1, 1]) {
    const [x, z] = [s * 0.5, 0.42];
    for (const w of [0.3, 2.4, 4.5]) F.rod([x, 0.24, z], [x + 0.11 * Math.cos(w), 0.05, z + 0.11 * Math.sin(w)], 0.014, tinte, stab);
    b.xf([x, 0.3, z], [0.62, s * 0.4, 0], 1, () => {
      F.rod([0, 0, 0.1], [0, 0, -0.09], 0.07, PAL.darkMetal, { seg: lod ? 7 : 14, r1: 0.12, caps: true });
      F.rod([0, 0, -0.085], [0, 0, -0.11], 0.13, chrom, { seg: lod ? 7 : 14, caps: true });
      L.rod([0, 0, -0.1], [0, 0, -0.118], 0.108, PAL.haze, { seg: lod ? 7 : 14, caps: true, flat: true });
    });
    rohr(F, [[x, 0.26, z + 0.04], [x - s * 0.1, 0.075, z + 0.1], [x - s * 0.3, 0.072, z + 0.08], [0, 0.072, z + 0.06]], 0.012, tinte, 4);
  }
  // der Schalter steht auf an
  F.rbox(0, 0.05, 0.48, 0.2, 0.11, 0.14, 0.025, senf);
  F.rod([0.02, 0.15, 0.48], [0.05, 0.23, 0.46], 0.016, tinte, stab);
  kugel(F, 0.052, 0.24, 0.457, 0.03, rot, klein);
  kugel(L, -0.055, 0.165, 0.48, 0.022, LEUCHTGRUEN, { ...klein, flat: true });
  // Tannen und eine Hütte mit Licht
  for (const [x, z, h] of [[-0.66, 0.26, 0.34], [-0.36, 0.34, 0.26], [0.68, 0.22, 0.3], [0.3, 0.32, 0.24]]) {
    F.cyl(x, 0.05, z, 0.018, 0.018, 0.06, holz, { seg: 5 });
    for (let k = 0; k < 3; k++) F.lathe(x, 0.09 + k * h * 0.26, z, [[h * (0.32 - k * 0.075), 0], [0.004, h * 0.42]], PAL.fir, { seg: lod ? 5 : 9, bottom: true });
  }
  F.rbox(0.02, 0.05, 0.33, 0.17, 0.11, 0.13, 0.01, holz);
  for (const s of [-1, 1]) b.xf([0.02 + s * 0.052, 0.18, 0.33], [0, 0, -s * 0.62], 1, () => F.rbox(0, -0.012, 0, 0.15, 0.024, 0.18, 0.008, PAL.roof[0]));
  return { w: 1.7, d: 1.3, h: 1.5, fleck: [1.6, 1.2] };
}

/** Ein Fischbrötchen, gut 0,4 lang: längliche Semmel, vorn und hinten schaut der Fisch heraus. */
function fischbroetchen(F, lod) {
  const seg = lod ? 6 : 12;
  kugel(F, 0, 0.05, 0, 0.18, PAL.kuerbis[1], { ws: seg, hs: 5, sz: 0.5, sy: 0.3 });
  if (!lod) rohr(F, reihe(7, (i) => [-0.15 + i * 0.05, 0.085 + (i % 2 ? 0.012 : -0.008), 0.078]), 0.018, gruen, 5);
  else F.box(0, 0.07, 0.03, 0.3, 0.025, 0.13, gruen);
  // der Fisch: Kopf links mit Auge, Schwanz rechts
  kugel(F, -0.01, 0.112, 0.02, 0.225, chrom, { ws: lod ? 6 : 18, hs: lod ? 5 : 7, sy: 0.2, sz: 0.36, fest: true });
  F.extrude([[0.17, 0.112], [0.29, 0.055], [0.265, 0.118], [0.29, 0.18]], 0.008, 0.032, chrom);
  kugel(F, -0.2, 0.128, 0.055, 0.014, tinte, { ...klein, fest: true });
  kugel(F, 0.0, 0.135, -0.01, 0.175, PAL.kuerbis[1], { ws: seg, hs: 5, sz: 0.48, sy: 0.46, lat: [0, 1.571], bottom: true });
  // zwei Einschnitte in der Kruste
  if (!lod) for (const x of [-0.06, 0.05]) F.rod([x - 0.02, 0.2, 0.035], [x + 0.03, 0.213, -0.03], 0.009, PAL.haze, { seg: 5, caps: true });
}

// Innsbruck. Drei Fischbrötchen für 18 Euro, die gehören hinter die Kordel wie Juwelen.
function fischjuwelen(b) {
  const { F, L, lod } = b;
  const seg = lod ? 8 : 16;
  F.rbox(0, 0, 0, 1.68, 0.05, 1.24, 0.06, PAL.rust);
  for (const [x, z, h] of [[-0.48, -0.22, 0.58], [0, -0.3, 0.82], [0.48, -0.22, 0.58]]) {
    F.rbox(x, 0.05, z, 0.4, 0.07, 0.4, 0.02, tinte);
    F.rbox(x, 0.11, z, 0.32, h - 0.17, 0.32, 0.02, PAL.chalk);
    F.rbox(x, h - 0.07, z, 0.42, 0.05, 0.42, 0.02, PAL.gold);
    // Samtkissen mit Quasten
    F.rbox(x, h - 0.025, z, 0.4, 0.09, 0.38, 0.09, PAL.lavendel[1], { prof: [[0.03, 0], [0, 0.045], [0.04, 0.09]] });
    for (const s of [-1, 1]) kugel(F, x + s * 0.19, h + 0.018, z + 0.17, 0.026, senf, { ...klein, fest: true });
    b.xf([x - 0.02, h + 0.055, z], [0, -0.12, 0], 1.08, () => fischbroetchen(F, lod));
  }
  // Kordel an zwei Messingpfosten
  for (const x of [-0.72, 0.72]) {
    F.lathe(x, 0.05, 0.44, [[0.11, 0], [0.1, 0.03], [0.026, 0.05], [0.022, 0.46], [0.04, 0.48], [0.04, 0.51]], PAL.gold, { seg });
    kugel(F, x, 0.6, 0.44, 0.048, PAL.gold, rund);
  }
  rohr(F, [[-0.72, 0.52], [-0.6, 0.41], [-0.32, 0.33], [0, 0.305], [0.32, 0.33], [0.6, 0.41], [0.72, 0.52]].map(([x, y]) => [x, y, 0.44]), 0.03, rot, 6);
  // Preisschild an der Kordel: 18 €
  b.xf([0, -0.17, 0.05], [0, 0, 0], 1, () => {
    F.rbox(0, 0.2, 0.405, 0.58, 0.27, 0.03, 0.02, tinte);
    L.box(0, 0.225, 0.4215, 0.53, 0.22, 0.008, PAL.haze, schein);
    F.rod([-0.16, 0.25, 0.432], [-0.16, 0.42, 0.432], 0.014, tinte, stab);
    F.rod([-0.16, 0.42, 0.432], [-0.205, 0.38, 0.432], 0.014, tinte, stab);
    for (const y of [0.29, 0.378]) ring(F, -0.055, y, 0.432, y > 0.3 ? 0.036 : 0.044, 0.013, tinte, 7);
    // Eurozeichen: offener Bogen und zwei Querstriche
    rohr(F, bogen(0.16, 0.335, 0.08, 0.85, 5.43, 7).map(([u, v]) => [u, v, 0.432]), 0.014, tinte, 5);
    for (const y of [0.316, 0.356]) F.rod([0.045, y, 0.433], [0.165, y, 0.433], 0.011, tinte, stab);
  });
  return { w: 1.72, d: 1.28, h: 1.2, fleck: [1.6, 1.15] };
}

// Basel. Im Museum hielt jemand den Pokal für ein Brot. Verwechseln kann man das schon.
function brotpokal({ F, lod }) {
  const seg = lod ? 10 : 22;
  F.lathe(0, 0, 0, [[0.5, 0], [0.5, 0.06], [0.42, 0.08], [0.4, 0.5], [0.46, 0.52], [0.46, 0.57]], [PAL.marine, PAL.gold, PAL.marine, PAL.gold, PAL.marine], { seg });
  F.rbox(0, 0.2, 0.392, 0.34, 0.17, 0.05, 0.02, PAL.gold);
  if (!lod) for (const [y, w] of [[0.315, 0.24], [0.275, 0.18], [0.24, 0.22]]) F.box(0, y, 0.414, w, 0.014, 0.01, PAL.timber);
  // Fuß und Stiel in Gold, darauf ein runder Laib mit Henkeln
  F.lathe(0, 0.57, 0, [[0.24, 0], [0.22, 0.05], [0.07, 0.1], [0.055, 0.18], [0.09, 0.21], [0.055, 0.24], [0.16, 0.33]], PAL.gold, { seg });
  F.lathe(0, 0.86, 0, [[0.14, 0], [0.32, 0.09], [0.41, 0.24], [0.4, 0.37], [0.32, 0.49], [0.18, 0.56], [0, 0.585]], [hellholz, hellholz, hellholz, PAL.kuerbis[1], PAL.kuerbis[1], PAL.kuerbis[1]], { seg, crease: -1, bottom: true });
  for (const s of [-1, 1]) rohr(F, [[0.36, 1.27, 0], [0.52, 1.33, 0], [0.63, 1.23, 0], [0.58, 1.08, 0], [0.46, 0.99, 0], [0.33, 0.99, 0]].map(([x, y, z]) => [s * x, y, z]), 0.032, PAL.gold, 6);
  // Einschnitte in der Kruste, hell und mehlig
  const kruste = (x, z) => {
    const r = Math.hypot(x, z);
    const p = [[0, 1.445], [0.18, 1.42], [0.32, 1.35], [0.4, 1.23], [0.41, 1.1]];
    for (let i = 1; i < p.length; i++) if (r <= p[i][0]) return p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * (r - p[i - 1][0])) / (p[i][0] - p[i - 1][0]);
    return 1.1;
  };
  for (const x of [-0.18, 0, 0.18]) rohr(F, [-0.2, -0.08, 0.04, 0.16, 0.27].map((z) => { const u = x + z * 0.35; return [u, kruste(u, z) - 0.006, z]; }), (t) => 0.012 + 0.024 * Math.sin(t * Math.PI), PAL.haze, 6);
  if (!lod) for (let i = 0; i < 16; i++) {
    const [w, r] = [i * 2.4, 0.1 + 0.017 * i];
    const [x, z] = [r * Math.cos(w), r * Math.sin(w)];
    kugel(F, x, kruste(x, z) + 0.002, z, 0.009, weiss, klein);
  }
  // Band in den Vereinsfarben
  for (const s of [-1, 1]) F.extrude([[s * 0.0, 0.79], [s * 0.05, 0.8], [s * 0.16, 0.6], [s * 0.1, 0.625], [s * 0.06, 0.59]], 0.09, 0.105 + s * 0.004, s < 0 ? rot : blau);
  kugel(F, 0, 0.785, 0.09, 0.034, senf, klein);
  // Butter und Messer liegen bereit
  F.cyl(0.62, 0, 0.3, 0.2, 0.17, 0.5, hellholz, { seg: lod ? 7 : 14 });
  F.cyl(0.62, 0.5, 0.3, 0.16, 0.19, 0.025, weiss, { seg: lod ? 8 : 16, bottom: true });
  F.rbox(0.6, 0.524, 0.27, 0.19, 0.085, 0.11, 0.012, PAL.signYellow);
  F.rbox(0.68, 0.524, 0.39, 0.03, 0.02, 0.09, 0.008, PAL.signYellow);
  F.rod([0.46, 0.545, 0.42], [0.62, 0.545, 0.43], 0.018, holz, stab);
  F.rbox(0.71, 0.532, 0.44, 0.2, 0.02, 0.034, 0.012, chrom);
  return { w: 1.66, d: 1.04, h: 1.48, fleck: [1.5, 1.0] };
}

// Jakobsbad. Am Start der Rodelbahn hängt ein Rauchverbot. Bei dem Tempo weht es das Schild fast um.
function rauchfreibob(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.05, 1.2, 0.12, PAL.grass[0]);
  // zwei Rohre auf Stützen, links hoch, rechts unten
  const y = (x) => 0.42 - 0.3 * x - 0.1 * Math.sin((x + 0.8) * 1.9);
  for (const z of [0.0, 0.32]) rohr(F, reihe(7, (i) => [-0.8 + i * 0.265, y(-0.8 + i * 0.265), z]), 0.035, chrom, 6);
  for (const x of [-0.68, -0.27, 0.14, 0.55]) {
    F.rod([x, y(x) - 0.03, -0.01], [x, y(x) - 0.03, 0.33], 0.02, PAL.darkMetal, stab);
    for (const z of [0, 0.32]) F.rod([x, 0.03, z], [x, y(x) - 0.02, z], 0.022, PAL.darkMetal, stab);
  }
  // der Schlitten: Wanne, Lehne, Bremshebel
  b.xf([-0.2, y(-0.2) + 0.045, 0.16], [0, 0, -0.38], 1, () => {
    F.rbox(0, 0, 0, 0.72, 0.14, 0.42, 0.12, rot, { prof: [[0.05, 0], [0, 0.06], [0, 0.14]], bottom: true });
    F.rbox(0.0, 0.138, 0, 0.6, 0.012, 0.31, 0.09, tinte);
    F.box(0, 0.05, 0.212, 0.5, 0.035, 0.012, weiss);
    F.box(0, 0.05, -0.212, 0.5, 0.035, 0.012, weiss);
    b.xf([-0.28, 0.12, 0], [0, 0, 0.3], 1, () => F.rbox(0, 0, 0, 0.09, 0.34, 0.36, 0.04, rot));
    b.xf([-0.225, 0.14, 0], [0, 0, 0.3], 1, () => F.rbox(0, 0.02, 0, 0.04, 0.26, 0.28, 0.02, tinte));
    for (const s of [-1, 1]) {
      F.rod([0.12, 0.12, s * 0.1], [0.2, 0.36, s * 0.1], 0.017, chrom, stab);
      F.rod([0.2, 0.36, s * 0.1], [0.215, 0.4, s * 0.1], 0.03, tinte, { seg: 6, caps: true });
    }
    F.rod([0.19, 0.33, -0.1], [0.19, 0.33, 0.1], 0.014, chrom, stab);
    // ein Schal hängt noch an der Lehne und flattert
    rohr(F, [[-0.33, 0.43, 0.03], [-0.45, 0.47, 0.05], [-0.56, 0.42, 0.02], [-0.67, 0.46, 0.05]], (t) => 0.035 + 0.012 * Math.sin(t * 9), senf, 6);
  });
  // das Schild biegt sich im Fahrtwind
  rohr(F, [[0.52, 0.04, -0.36], [0.52, 0.5, -0.36], [0.48, 0.95, -0.36], [0.38, 1.28, -0.36]], 0.026, chrom, 6);
  b.xf([0.4, 1.24, -0.31], [0, 0, 0.26], 1, () => verbot(b, 0, 0, 0, 0.29, (x, yy, z) => {
    F.rbox(x - 0.03, yy - 0.045, z, 0.25, 0.06, 0.016, 0.005, tinte);
    F.rbox(x + 0.125, yy - 0.045, z, 0.05, 0.06, 0.017, 0.005, PAL.orange);
    rohr(F, [[0.13, 0.03], [0.1, 0.07], [0.14, 0.11], [0.1, 0.16]].map(([u, v]) => [x + u, yy + v, z + 0.004]), 0.013, tinte, 5);
  }));
  kugel(F, 0.52, 0.072, -0.36, 0.07, PAL.stone, rund);
  // zwei Tannen und ein Büschel Blumen
  for (const [x, z, h] of [[-0.62, -0.4, 0.75], [-0.3, -0.45, 0.5]]) {
    F.cyl(x, 0.04, z, 0.03, 0.03, 0.12, holz, { seg: 6 });
    for (let k = 0; k < 3; k++) F.lathe(x, 0.13 + k * h * 0.26, z, [[Math.min(0.17, h * 0.28) - k * 0.04, 0], [0.006, h * 0.4]], PAL.fir, { seg: lod ? 6 : 11, bottom: true });
  }
  for (const [x, z, c] of [[0.7, 0.44, weiss], [0.6, 0.5, PAL.signYellow], [-0.66, 0.48, weiss], [-0.52, 0.5, rot]]) {
    F.rod([x, 0.04, z], [x, 0.12, z], 0.008, gruen, { seg: 4 });
    if (lod) kugel(F, x, 0.13, z, 0.03, c, klein);
    else F.bluete([x, 0.125, z], [0, 0.8, 0.6], 0.045, c, x * 9);
  }
  return { w: 1.7, d: 1.24, h: 1.62, fleck: [1.6, 1.1] };
}

// Romanshorn. Für die Tricks auf dem Skateboard verlangt Adam Eintritt: drei Franken.
function skatekasse(b) {
  const { F, L, lod } = b;
  // kleine Rampe
  const h = 0.62;
  const kurve = reihe(9, (i) => { const t = i / 8; return [0.36 - 0.86 * t, 0.03 + (h - 0.03) * t * t]; });
  F.extrude([[-0.78, 0], [0.42, 0], ...kurve, [-0.78, h]], -0.5, 0.14, PAL.wood);
  const breit = [-0.51, 0.15];
  for (let i = 0; i + 1 < kurve.length; i++) {
    const [p, q] = [kurve[i], kurve[i + 1]];
    F.quad([p[0], p[1] + 0.008, breit[1]], [p[0], p[1] + 0.008, breit[0]], [q[0], q[1] + 0.008, breit[0]], [q[0], q[1] + 0.008, breit[1]], i % 2 ? PAL.stone : PAL.wall[6]);
  }
  F.rod([-0.5, h + 0.005, -0.51], [-0.5, h + 0.005, 0.15], 0.026, chrom, { seg: 8, caps: true });
  // bunte Kringel an der Seite
  rohr(F, [[-0.7, 0.14], [-0.64, 0.38], [-0.52, 0.42], [-0.46, 0.26], [-0.34, 0.24], [-0.26, 0.12], [-0.12, 0.08]].map(([x, y]) => [x, y, 0.142]), 0.024, rot, 5);
  for (const [x, y, c] of [[-0.68, 0.5, blau], [-0.38, 0.1, senf], [-0.55, 0.12, blau]]) kugel(F, x, y, 0.142, 0.04, c, { ...rund, sz: 0.4 });
  // das Brett steht mitten im Kunststück über der Kante
  b.xf([-0.45, h + 0.018, -0.16], [0, 0.12, -0.3], 1, () => {
    F.extrude([[-0.44, 0.075], [-0.4, 0.05], [-0.3, 0], [0.3, 0], [0.4, 0.05], [0.44, 0.075], [0.435, 0.1], [0.39, 0.078], [0.295, 0.03], [-0.295, 0.03], [-0.39, 0.078], [-0.435, 0.1]], -0.105, 0.105, blau);
    for (const s of [-1, 1]) {
      F.box(s * 0.22, -0.045, 0, 0.07, 0.05, 0.07, chrom);
      F.rod([s * 0.22, -0.05, -0.115], [s * 0.22, -0.05, 0.115], 0.013, chrom, stab);
      for (const z of [-0.105, 0.105]) F.rod([s * 0.22, -0.05, z - 0.022], [s * 0.22, -0.05, z + 0.022], 0.045, senf, { seg: lod ? 7 : 13, caps: true });
    }
    F.box(0, 0.029, 0, 0.56, 0.006, 0.18, tinte);
  });
  // die Kasse: Kästchen mit Schlitz, Rolle Eintrittskarten, Tafel mit dem Preis: 3 Fr.
  const x = 0.58;
  F.rbox(x, 0, 0.2, 0.36, 0.6, 0.34, 0.03, rot);
  for (let i = 0; i < 3; i++) F.box(x - 0.12 + i * 0.12, 0.03, 0.371, 0.06, 0.52, 0.012, weiss);
  F.rbox(x, 0.6, 0.2, 0.44, 0.05, 0.42, 0.02, hellholz);
  F.rod([x - 0.1, 0.735, 0.2], [x + 0.02, 0.735, 0.2], 0.085, senf, { seg: lod ? 8 : 16, caps: true });
  F.rod([x - 0.105, 0.735, 0.2], [x + 0.025, 0.735, 0.2], 0.03, holz, { seg: 8, caps: true });
  // drei Karten hängen als Streifen herunter
  for (let i = 0; i < 3; i++) F.box(x - 0.04, 0.545 - i * 0.12, 0.422 - i * 0.004, 0.11, 0.112, 0.01, i % 2 ? PAL.haze : senf);
  F.box(x - 0.04, 0.652, 0.34, 0.11, 0.008, 0.17, senf);
  F.cyl(x + 0.13, 0.65, 0.24, 0.05, 0.05, 0.06, chrom, { seg: lod ? 7 : 12 });
  for (const s of [-1, 1]) F.box(x + s * 0.17, 0.64, 0.05, 0.03, 0.42, 0.03, hellholz);
  F.rbox(x, 0.98, 0.05, 0.46, 0.44, 0.05, 0.03, tinte);
  L.box(x, 1.01, 0.077, 0.4, 0.38, 0.008, PAL.haze, schein);
  pinselzahl(F, '3', x - 0.095, 1.065, 0.09, 0.27, 0.022, rot);
  const fr = (...zug) => rohr(F, zug.map(([u, v]) => [x + u, 1.065 + v, 0.09]), 0.013, rot, 5);
  fr([0.03, 0], [0.03, 0.12], [0.092, 0.12]);
  fr([0.03, 0.065], [0.08, 0.065]);
  fr([0.115, 0], [0.115, 0.072]);
  fr([0.115, 0.042], [0.13, 0.068], [0.153, 0.07]);
  F.rod([x + 0.165, 1.067, 0.082], [x + 0.165, 1.067, 0.1], 0.015, rot, { seg: 7, caps: true });
  // darüber das Kreuz der Schweiz
  F.rbox(x + 0.1, 1.225, 0.085, 0.13, 0.13, 0.016, 0.015, rot);
  F.box(x + 0.1, 1.276, 0.094, 0.088, 0.028, 0.008, weiss);
  F.box(x + 0.1, 1.246, 0.094, 0.028, 0.088, 0.0085, weiss);
  return { w: 1.74, d: 1.06, h: 1.46, fleck: [1.55, 0.95] };
}

// Amman. Mitten auf dem Gehweg steht eine Waage, falls sich jemand wiegen möchte.
function gehwegwaage({ F, L, lod }) {
  const seg = lod ? 10 : 24;
  // Teppich mit Fransen und Rauten
  F.rbox(0, 0, 0.06, 1.5, 0.022, 1.16, 0.01, PAL.rust);
  F.box(0, 0.012, 0.06, 1.34, 0.016, 1.02, senf);
  F.box(0, 0.014, 0.06, 1.24, 0.02, 0.92, PAL.marine);
  for (const s of [-1, 1]) {
    for (let i = 0; i < (lod ? 0 : 14); i++) F.box(s * 0.775, 0, -0.47 + i * 0.081, 0.06, 0.012, 0.028, PAL.chalk);
    for (const z of [-0.2, 0.32]) {
      const [x, r] = [s * 0.5, 0.11];
      F.quad([x - r, 0.036, z], [x, 0.036, z + r], [x + r, 0.036, z], [x, 0.036, z - r], rot);
      F.quad([x - r / 2, 0.038, z], [x, 0.038, z + r / 2], [x + r / 2, 0.038, z], [x, 0.038, z - r / 2], senf);
    }
  }
  // Trittplatte mit zwei Fußspuren, die Zehen zeigen zum Zifferblatt: Wer sich wiegt, will es ablesen
  F.rbox(0, 0.03, 0.14, 0.6, 0.1, 0.56, 0.05, PAL.patina);
  F.rbox(0, 0.128, 0.16, 0.5, 0.014, 0.44, 0.04, tinte);
  const sohle = [[0.035, 0], [0.052, 0.045], [0.062, 0.1], [0.048, 0.152], [0.012, 0.186], [-0.026, 0.186], [-0.05, 0.152], [-0.052, 0.09], [-0.04, 0.04], [-0.035, 0]];
  const ferse = [[-0.036, -0.028], [-0.042, -0.065], [-0.028, -0.102], [0, -0.116], [0.028, -0.102], [0.042, -0.065], [0.036, -0.028]];
  for (const s of [-1, 1]) F.bau.xf([s * 0.115, 0.14, 0.195], [-Math.PI / 2, 0, -s * 0.12], 1, () => {
    for (const teil of [sohle, ferse]) F.extrude(s > 0 ? teil : teil.map(([x, y]) => [-x, y]).reverse(), 0, 0.008, weiss);
  });
  // Säule und großes rundes Zifferblatt, abends beleuchtet
  F.rbox(0, 0.03, -0.24, 0.32, 0.16, 0.26, 0.04, PAL.patina);
  F.rbox(0, 0.18, -0.24, 0.19, 0.82, 0.15, 0.04, PAL.patina, { prof: [[0, 0], [0.02, 0.4], [0, 0.82]] });
  for (const y of [0.22, 0.93]) F.rbox(0, y, -0.24, 0.23, 0.035, 0.19, 0.04, PAL.brass);
  const [cy, z] = [1.29, -0.24];
  F.rod([0, cy, z - 0.09], [0, cy, z + 0.09], 0.34, PAL.patina, { seg, caps: true });
  F.rod([0, cy, z + 0.08], [0, cy, z + 0.105], 0.345, PAL.brass, { seg, caps: true });
  L.disc(0, cy, z + 0.108, 0.3, PAL.haze, { seg, ...schein });
  const n = lod ? 8 : 24;
  for (let i = 0; i < n; i++) {
    const w = (i / n) * TAU;
    const lang = lod || i % 3 === 0;
    F.rod([0.28 * Math.sin(w), cy + 0.28 * Math.cos(w), z + 0.11], [(lang ? 0.22 : 0.25) * Math.sin(w), cy + (lang ? 0.22 : 0.25) * Math.cos(w), z + 0.11], lang ? 0.009 : 0.005, tinte, { seg: 4, caps: true });
  }
  F.rod([-0.03, cy - 0.06, z + 0.122], [0.1, cy + 0.2, z + 0.122], 0.014, rot, { r1: 0.004, seg: 5, caps: true });
  kugel(F, 0, cy, z + 0.122, 0.028, PAL.brass, rund);
  kugel(F, 0, cy + 0.375, z, 0.05, PAL.brass, rund);
  // Münzschale auf einem Hocker
  F.lathe(0.52, 0.03, -0.24, [[0.13, 0], [0.09, 0.04], [0.09, 0.36], [0.16, 0.38], [0.16, 0.42]], hellholz, { seg: lod ? 7 : 14 });
  F.lathe(0.52, 0.45, -0.24, [[0.06, 0], [0.14, 0.06], [0.13, 0.065], [0.05, 0.02]], PAL.brass, { seg: lod ? 7 : 14 });
  for (const [x, zz, k] of [[0.49, -0.26, 0.2], [0.56, -0.23, -0.3], [0.52, -0.19, 0.4]]) F.bau.xf([x, 0.488, zz], [k, 0, k], 1, () => F.cyl(0, 0, 0, 0.034, 0.034, 0.012, chrom, { seg: 9, bottom: true }));
  return { w: 1.66, d: 1.32, h: 1.76, fleck: [1.4, 1.1] };
}

// Petra. Die Reittiere kennen ihren Weg allein. Dieses hier hat vorsichtshalber ein Navi.
function navikamel(b) {
  const { F, L, lod } = b;
  const fell = PAL.wall[1];
  const bauch = PAL.haze;
  F.rbox(0, 0, 0, 1.6, 0.04, 0.95, 0.25, PAL.wall[2]);
  b.organisch(() => {
    // vier kurze Beine, runder Bauch, ein Höcker
    kugel(F, -0.12, 0.56, 0, 0.27, fell, { ...rund, sx: 1.4, sy: 0.86, sz: 0.92 });
    kugel(F, -0.16, 0.76, 0, 0.17, fell, { ...rund, sx: 1.05, sy: 1.15 });
    for (const x of [-0.34, 0.1]) for (const s of [-1, 1]) {
      F.rod([x, 0.46, s * 0.14], [x + 0.01, 0.1, s * 0.15], 0.075, fell, { r1: 0.055, seg: 8, caps: true });
      kugel(F, x + 0.02, 0.085, s * 0.15, 0.072, PAL.timber, { ...rund, sy: 0.7, sz: 1, sx: 1.15 });
    }
    // Hals und Kopf
    rohr(F, [[0.16, 0.56, 0], [0.34, 0.6, 0], [0.42, 0.78, 0], [0.45, 1.05, 0.02]], (t) => 0.14 - 0.045 * t, fell, 8);
    b.xf([0.47, 1.13, 0.04], [0, 0.95, 0], 1, () => {
      kugel(F, 0, 0.03, 0, 0.165, fell, { ...rund, sz: 1.05 });
      kugel(F, 0, -0.035, 0.15, 0.115, bauch, { ...rund, sx: 1.05, sy: 0.82, sz: 0.95 });
      for (const s of [-1, 1]) {
        ohr(b, [s * 0.12, 0.14, -0.03], s * 2, 0.042, 0.12, fell, PAL.blossom[0]);
        kugel(F, s * 0.075, 0.06, 0.142, 0.031, tinte, { ...klein, sy: 1.15, sz: 0.6 });
        if (!lod) kugel(F, s * 0.075 - 0.009, 0.076, 0.158, 0.01, weiss, klein);
        kugel(F, s * 0.04, -0.01, 0.25, 0.012, PAL.timber, klein);
      }
      for (const [x, y] of [[0, 0.2], [-0.05, 0.18], [0.05, 0.18]]) kugel(F, x, y, 0, 0.05, PAL.kuerbis[1], klein);
    });
  }, FIGUR);
  // Lächeln
  b.xf([0.47, 1.13, 0.04], [0, 0.95, 0], 1, () => rohr(F, [[-0.05, -0.055, 0.249], [0, -0.075, 0.256], [0.05, -0.055, 0.249]], 0.007, PAL.timber, 4));
  // die gestrickte Decke: bunte Streifen quer über den Rücken, unten Bommeln
  const decke = [rot, senf, PAL.petrol, weiss, rot, senf, PAL.petrol];
  decke.forEach((c, i) => {
    const x = -0.37 + i * 0.07;
    const d = (x + 0.16) / 0.19;
    const oben = 0.79 + (Math.abs(d) < 1 ? 0.19 * Math.sqrt(1 - d * d) : 0);
    const bahn = [[0.45, 0.265], [0.62, 0.268], [0.755, 0.205]];
    const pkt = [...bahn, [oben, 0.095], [oben, -0.095], ...[...bahn].reverse().map(([y, z]) => [y, -z])];
    for (let k = 0; k + 1 < pkt.length; k++) vier(F, [x - 0.0347, pkt[k][0], pkt[k][1]], [x + 0.0347, pkt[k][0], pkt[k][1]], [x + 0.0347, pkt[k + 1][0], pkt[k + 1][1]], [x - 0.0347, pkt[k + 1][0], pkt[k + 1][1]], c);
    if (!lod || i % 2 === 0) for (const s of [-1, 1]) kugel(F, x, 0.43, s * 0.267, 0.026, c, klein);
  });
  // das Navi an einem Schwanenhals vor dem Höcker
  rohr(F, [[0.02, 0.74, 0.0], [0.08, 0.94, 0.03], [0.06, 1.12, 0.08]], 0.016, tinte, 5);
  b.xf([0.0, 1.06, 0.12], [-0.1, 0.12, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.3, 0.04, 0.03, tinte);
    L.box(0, 0.03, 0.0205, 0.37, 0.24, 0.006, PAL.grass[0], schein);
    // die Route und der Pfeil
    rohr(L, [[-0.12, 0.055, 0.028], [-0.1, 0.12, 0.028], [0.0, 0.13, 0.028], [0.06, 0.18, 0.028], [0.12, 0.245, 0.028]], 0.016, PAL.signBlue, 5);
    L.tri([-0.165, 0.05, 0.046], [-0.075, 0.05, 0.046], [-0.12, 0.125, 0.046], weiss, { beide: true, flat: true });
    kugel(L, 0.12, 0.235, 0.03, 0.026, rot, { ...klein, flat: true });
  });
  // Schwanz und ein kleiner Kaktus
  rohr(F, [[-0.46, 0.62, 0], [-0.54, 0.56, 0.01], [-0.56, 0.42, 0.03]], 0.02, fell, 5);
  kugel(F, -0.56, 0.39, 0.03, 0.04, PAL.timber, klein);
  F.cyl(0.64, 0.03, -0.26, 0.055, 0.05, 0.26, PAL.kaktus[1], { seg: 8 });
  kugel(F, 0.64, 0.29, -0.26, 0.05, PAL.kaktus[1], rund);
  rohr(F, [[0.64, 0.14, -0.26], [0.72, 0.15, -0.26], [0.725, 0.23, -0.26]], 0.026, PAL.kaktus[1], 6);
  kugel(F, 0.64, 0.345, -0.26, 0.022, PAL.blossom[0], klein);
  return { w: 1.64, d: 1.0, h: 1.44, fleck: [1.5, 0.85] };
}

// Genf. Im Depot machen die Straßenbahnen Bubu, mit Schlafmütze und Decke.
function schlafbahn(b) {
  const { F, L, lod } = b;
  const seg = lod ? 8 : 16;
  // Bettgestell auf zwei Schienen
  for (const x of [-0.38, 0.38]) F.rbox(x, 0, 0, 0.07, 0.05, 1.3, 0.01, chrom);
  F.rbox(0, 0.05, -0.02, 1.16, 0.12, 1.2, 0.05, hellholz);
  F.rbox(0, 0.05, -0.62, 1.24, 0.86, 0.07, 0.03, hellholz);
  for (const s of [-1, 1]) kugel(F, s * 0.58, 0.94, -0.62, 0.055, senf, rund);
  F.rbox(0, 0.16, -0.02, 1.1, 0.08, 1.12, 0.05, weiss);
  // die Bahn von vorn: runder Wagenkasten, Fenster wie geschlossene Augen
  F.rbox(0, 0.22, -0.12, 0.84, 0.86, 0.8, 0.16, rot, { prof: [[0.03, 0], [0, 0.08], [0, 0.66], [0.05, 0.8], [0.12, 0.86]] });
  F.rbox(0, 0.62, -0.12, 0.852, 0.3, 0.812, 0.16, weiss);
  F.rbox(0, 1.06, -0.12, 0.5, 0.06, 0.5, 0.05, PAL.darkMetal);
  for (const s of [-1, 1]) for (const z of [-0.36, -0.12, 0.1]) F.box(s * 0.421, 0.66, z - 0.02, 0.016, 0.2, 0.18, PAL.glassDark);
  F.rbox(0, 0.645, 0.277, 0.62, 0.25, 0.022, 0.06, PAL.glassDark);
  // Lider mit Wimpern
  for (const s of [-1, 1]) {
    const x = s * 0.16;
    rohr(F, [[-0.09, 0.785], [-0.05, 0.745], [0, 0.733], [0.05, 0.745], [0.09, 0.785]].map(([u, v]) => [x + u, v, 0.298]), 0.014, PAL.haze, 5);
    if (!lod) for (const [u, v] of [[-0.05, 0.745], [0, 0.733], [0.05, 0.745]]) F.rod([x + u, v, 0.298], [x + u * 1.35, v - 0.04, 0.302], 0.008, PAL.haze, { seg: 4, caps: true });
    kugel(F, s * 0.28, 0.555, 0.262, 0.055, PAL.blossom[0], { ...rund, sz: 0.4 });
  }
  kugel(F, 0, 0.53, 0.285, 0.028, PAL.brass, { ...rund, sy: 1.2 });
  // Schlafmütze mit Bommel
  F.lathe(0.06, 1.05, -0.06, [[0.27, 0], [0.29, 0.03], [0.27, 0.08]], weiss, { seg, sz: 0.85 });
  const zipfel = [[0.06, 1.1, -0.06], [0.08, 1.24, -0.05], [0.2, 1.37, -0.02], [0.37, 1.36, 0.04], [0.5, 1.22, 0.1]];
  rohr(F, zipfel, (t) => 0.245 * (1 - t) ** 1.15 + 0.03, blau, lod ? 7 : 12);
  kugel(F, 0.51, 1.19, 0.105, 0.062, weiss, rund);
  // Bettdecke mit Umschlag, darauf zwei Reihen Flicken
  F.rbox(0, 0.23, 0.33, 1.02, 0.17, 0.5, 0.08, PAL.lavendel[1], { prof: [[0, 0], [0, 0.1], [0.05, 0.17]] });
  rohr(F, [[-0.5, 0.35, 0.13], [-0.42, 0.44, 0.31], [0, 0.455, 0.34], [0.42, 0.44, 0.31], [0.5, 0.35, 0.13]], 0.055, weiss, 7);
  if (!lod) for (let i = 0; i < 5; i++) F.rbox(-0.36 + i * 0.18, 0.398, 0.46, 0.1, 0.008, 0.1, 0.015, [senf, PAL.blossom[0], gruen, senf, PAL.blossom[0]][i]);
  F.box(0, 0.23, 0.578, 0.9, 0.05, 0.012, senf);
  // Mond als Nachtlicht am Bettpfosten
  F.rod([-0.58, 0.95, -0.62], [-0.58, 1.3, -0.6], 0.014, chrom, stab);
  L.extrude([...bogen(-0.58, 1.44, 0.14, 0.9, 5.4, 12), ...bogen(-0.52, 1.44, 0.105, 4.95, 1.33, 9)], -0.62, -0.58, PAL.brass, { flat: true });
  return { w: 1.48, d: 1.38, h: 1.62, fleck: [1.2, 1.2] };
}

// Wien. Hundert Gramm bestellt, zwei Kilo bekommen.
function zweikilotuete({ F, lod }) {
  const seg = lod ? 8 : 16;
  F.rbox(0, 0, 0, 1.0, 0.09, 0.5, 0.06, holz);
  F.lathe(0, 0.08, 0, [[0.12, 0], [0.05, 0.08], [0.036, 0.8], [0.06, 0.84], [0.036, 0.88], [0.03, 1.02]], PAL.brass, { seg });
  // der Balken kippt: links leicht, rechts schwer
  const kipp = -0.2;
  const p = (u) => [u * Math.cos(kipp), 1.1 + u * Math.sin(kipp), 0];
  F.rod(p(-0.52), p(0.52), 0.026, PAL.brass, { seg: 7, caps: true });
  kugel(F, 0, 1.1, 0, 0.06, PAL.brass, rund);
  F.rod([0, 1.1, 0.03], [0.05, 1.32, 0.03], 0.012, rot, { r1: 0.004, seg: 5, caps: true });
  rohr(F, bogen(0, 1.12, 0.2, 0.9, 2.24, 6).map(([x, y]) => [x, y, 0]), 0.012, PAL.brass, 5);
  F.rod([0, 1.1, 0], [0, 1.32, 0], 0.012, PAL.brass, stab);
  const schale = (u, tief) => {
    const o = p(u);
    const y = o[1] - tief;
    kugel(F, ...o, 0.034, PAL.brass, klein);
    for (const w of [0.52, 2.62, 4.71]) F.rod(o, [o[0] + 0.23 * Math.cos(w), y + 0.045, 0.23 * Math.sin(w)], 0.006, PAL.brass, { seg: 4 });
    F.lathe(o[0], y, 0, [[0.05, 0], [0.2, 0.02], [0.26, 0.055], [0.245, 0.055], [0.19, 0.03]], PAL.brass, { seg, bottom: true });
    return [o[0], y + 0.03];
  };
  const [lx, ly] = schale(-0.52, 0.5);
  // links das kleine Gewicht: 100 g
  F.lathe(lx, ly, 0, [[0.085, 0], [0.09, 0.1], [0.07, 0.125], [0.03, 0.14], [0.03, 0.17]], PAL.darkMetal, { seg });
  kugel(F, lx, ly + 0.185, 0, 0.034, PAL.darkMetal, rund);
  pinselzahl(F, '100', lx, ly + 0.06, 0.094, 0.045, 0.006, weiss);
  if (!lod) ring(F, lx, ly + 0.036, 0.092, 0.011, 0.005, weiss, 6);
  if (!lod) rohr(F, [[0.012, 0.05], [0.012, 0.016], [0, 0.009], [-0.011, 0.013]].map(([u, v]) => [lx + u, ly + v, 0.092]), 0.005, weiss, 4);
  // rechts die riesige Tüte
  const [rx, ry] = schale(0.52, 0.76);
  F.rbox(rx, ry, 0, 0.4, 0.62, 0.3, 0.05, PAL.haze, { prof: [[0.05, 0], [0.0, 0.12], [0, 0.45], [0.02, 0.62], [0.03, 0.62], [0.034, 0.49]], top: false });
  F.rbox(rx, ry + 0.5, 0, 0.34, 0.02, 0.24, 0.04, PAL.timber);
  for (const s of [-1, 1]) for (let i = 0; i < (lod ? 4 : 8); i++) {
    const [a, w] = [rx - 0.17 + (i * 0.34) / (lod ? 4 : 8), 0.34 / (lod ? 4 : 8)];
    F.tri([a, ry + 0.618, s * 0.13], [a + w, ry + 0.618, s * 0.13], [a + w / 2, ry + 0.655, s * 0.132], PAL.haze, { beide: true });
  }
  for (let i = 0; i < 4; i++) F.box(rx - 0.135 + i * 0.09, ry + 0.13, 0.151, 0.045, 0.32, 0.006, rot);
  F.rbox(rx, ry + 0.19, 0.153, 0.24, 0.2, 0.012, 0.02, weiss);
  pinselzahl(F, '2', rx - 0.065, ry + 0.23, 0.166, 0.12, 0.012, tinte);
  const strich = (...bahn) => rohr(F, bahn.map(([u, v]) => [rx + u, ry + v, 0.166]), 0.009, tinte, 5);
  strich([0.005, 0.23], [0.005, 0.33]);
  strich([0.045, 0.23], [0.01, 0.265], [0.042, 0.295]);
  ring(F, rx + 0.08, ry + 0.257, 0.166, 0.022, 0.009, tinte, 7);
  strich([0.102, 0.285], [0.102, 0.22], [0.08, 0.205], [0.06, 0.212]);
  // getrocknete Früchte quellen heraus: Aprikosen, Kiwi, Feigen, Kirschen
  const frucht = [PAL.orange, gruen, PAL.heide[1], rot, senf];
  for (let i = 0; i < (lod ? 8 : 20); i++) {
    const w = i * 2.4;
    const r = 0.145 * Math.sqrt((i + 0.5) / (lod ? 8 : 20));
    kugel(F, rx + 1.15 * r * Math.cos(w), ry + 0.665 - r * 0.7, r * 0.8 * Math.sin(w), 0.056, frucht[i % 5], { ...rund, sy: 0.6 });
  }
  // was nicht mehr hineinpasst, liegt schon unten
  for (const [x, z, c] of [[0.36, 0.17, PAL.orange], [0.44, 0.1, rot], [0.27, 0.2, gruen], [0.12, 0.19, senf], [-0.3, 0.16, PAL.heide[1]]]) kugel(F, x, 0.115, z, 0.05, c, { ...rund, sy: 0.6 });
  // kleine Zange zum Einpacken
  for (const s of [-1, 1]) F.rod([-0.4, 0.115, -0.04], [-0.15, 0.1, 0.02 + s * 0.05], 0.012, chrom, stab);
  return { w: 1.56, d: 0.6, h: 1.4, fleck: [1.4, 0.55] };
}

// Neuhausen am Rheinfall. Im Fischerboot steht ein solider Gamingstuhl.
function gamingboot(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.68, 0.05, 1.16, 0.3, PAL.water);
  for (const [x, z, w] of [[-0.62, 0.42, 0.3], [0.5, 0.45, 0.36], [0.62, -0.42, 0.26], [-0.45, -0.46, 0.3]]) F.rbox(x, 0.045, z, w, 0.014, 0.035, 0.015, weiss);
  // Bootsrumpf, vorn spitz (rechts)
  const riss = [[-0.72, 0], [-0.72, 0.22], [-0.4, 0.3], [0.05, 0.31], [0.4, 0.23], [0.62, 0.1], [0.76, 0]];
  const rund2 = (k, y, hoch) => [...riss, ...riss.slice(1, -1).reverse().map(([x, z]) => [x, -z])].map(([x, z]) => [x * k, y + (x > 0.3 ? hoch * (x - 0.3) : 0), z * k]);
  const [unten, oben, innen, tief] = [rund2(0.84, 0.04, 0), rund2(1, 0.36, 0.2), rund2(0.92, 0.365, 0.2), rund2(0.8, 0.17, 0)];
  const m = unten.length;
  for (let i = 0; i < m; i++) {
    const j = (i + 1) % m;
    vier(F, unten[i], unten[j], oben[j], oben[i], blau);
    vier(F, oben[i], oben[j], innen[j], innen[i], weiss);
    vier(F, innen[i], innen[j], tief[j], tief[i], hellholz);
  }
  F.poly(tief.map((q) => [...q]).reverse(), holz, { beide: true });
  rohr(F, [...riss.slice(1, -1), [0.77, 0.0]].map(([x, z]) => [x * 1.0, 0.255 + (x > 0.3 ? 0.15 * (x - 0.3) : 0), z + 0.008]), 0.018, weiss, 5);
  // der Stuhl: Rollenkreuz, Säule, Sitz, hohe Lehne mit Streifen, Kissen, Armlehnen
  b.xf([-0.2, 0.17, -0.01], [0, 0.45, 0], 1, () => {
    for (let i = 0; i < 5; i++) {
      const w = i * 1.2566;
      F.rod([0, 0.06, 0], [0.17 * Math.cos(w), 0.045, 0.17 * Math.sin(w)], 0.018, tinte, stab);
      kugel(F, 0.17 * Math.cos(w), 0.025, 0.17 * Math.sin(w), 0.026, tinte, klein);
    }
    F.cyl(0, 0.05, 0, 0.026, 0.026, 0.2, chrom, { seg: 8 });
    F.rbox(0, 0.24, 0.02, 0.42, 0.1, 0.42, 0.09, tinte);
    F.rbox(0, 0.33, 0.03, 0.27, 0.03, 0.36, 0.07, rot);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.185, 0.3, 0.02, 0.085, 0.07, 0.36, 0.035, tinte);
      F.rod([s * 0.235, 0.3, 0], [s * 0.255, 0.48, 0], 0.018, chrom, stab);
      F.rbox(s * 0.255, 0.475, 0.03, 0.075, 0.035, 0.26, 0.03, tinte);
    }
    b.xf([0, 0.32, -0.17], [-0.16, 0, 0], 1, () => {
      F.extrude([[-0.17, 0], [0.17, 0], [0.21, 0.2], [0.17, 0.38], [0.24, 0.55], [0.2, 0.72], [0.13, 0.82], [-0.13, 0.82], [-0.2, 0.72], [-0.24, 0.55], [-0.17, 0.38], [-0.21, 0.2]], -0.05, 0.04, tinte);
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.15, 0.04, 0.045], [s * 0.175, 0.2, 0.05], [s * 0.135, 0.38, 0.05], [s * 0.19, 0.55, 0.05], [s * 0.15, 0.7, 0.045]], 0.024, rot, 6);
        F.rbox(s * 0.075, 0.6, 0.041, 0.06, 0.06, 0.01, 0.02, senf);
      }
      F.rbox(0, 0.1, 0.05, 0.22, 0.13, 0.06, 0.03, rot);
      F.rbox(0, 0.68, 0.05, 0.22, 0.1, 0.06, 0.03, rot);
      L.box(0, 0.4, 0.043, 0.02, 0.14, 0.008, PAL.skyTop, { flat: true });
      for (const s of [-1, 1]) L.rod([s * 0.236, 0.55, 0.0], [s * 0.196, 0.72, 0.0], 0.012, PAL.skyTop, { seg: 5, caps: true, flat: true });
    });
  });
  // Angel mit Schnur, daran ein Fisch
  F.rod([0.22, 0.2, 0.1], [0.6, 1.22, 0.36], 0.014, PAL.timber, { r1: 0.006, seg: 5, caps: true });
  F.rod([0.26, 0.33, 0.13], [0.3, 0.4, 0.15], 0.04, chrom, { seg: 8, caps: true });
  F.rod([0.6, 1.22, 0.36], [0.61, 0.66, 0.4], 0.004, weiss, { seg: 3 });
  kugel(F, 0.61, 0.5, 0.4, 0.07, PAL.orange, { ...rund, sy: 1.6, sz: 0.55 });
  F.extrude([[0.61, 0.42], [0.54, 0.33], [0.61, 0.36], [0.68, 0.33]], 0.39, 0.41, PAL.orange);
  kugel(F, 0.61, 0.61, 0.4, 0.03, PAL.orange, klein);
  F.rod([0.61, 0.6, 0.4], [0.61, 0.67, 0.4], 0.006, chrom, { seg: 4 });
  kugel(F, 0.635, 0.555, 0.435, 0.013, tinte, klein);
  // Eimer am Bug
  F.lathe(0.4, 0.17, -0.02, [[0.075, 0], [0.095, 0.17], [0.085, 0.17], [0.075, 0.12]], senf, { seg: lod ? 7 : 14, top: false });
  F.disc(0.4, 0.3, -0.02, 0.083, PAL.water, { up: true, seg: lod ? 7 : 14 });
  return { w: 1.7, d: 1.2, h: 1.32, fleck: [1.6, 1.05] };
}

// Zürich. Eine Briefmarke mit Rettich. Der Händler müsste suchen.
function rettichmarke({ F, lod }) {
  const [w, h] = [1.0, 1.24];
  // Staffelei
  for (const s of [-1, 1]) F.rod([s * 0.46, 0.013, 0.28], [s * 0.2, 1.62, -0.13], 0.03, holz, stab);
  F.rod([0, 0.013, -0.44], [0, 1.4, -0.14], 0.03, holz, stab);
  F.rbox(0, 0.29, 0.22, 1.1, 0.055, 0.14, 0.02, hellholz);
  F.bau.xf([0, 0.345, 0.215], [-0.245, 0, 0], 1, () => {
    // Marke mit gezacktem Rand: kleine Halbkreise sitzen außen dran
    F.box(0, 0.03, 0, w, h - 0.06, 0.03, weiss);
    const n = lod ? 6 : 11;
    const m = lod ? 7 : 13;
    const zahn = (x, y, t) => F.rod([x, y, -t], [x, y, t], w / n / 3.1, weiss, { seg: lod ? 6 : 8, caps: true });
    for (let i = 0; i < n; i++) for (const y of [0.03, h - 0.03]) zahn(-w / 2 + ((i + 0.5) * w) / n, y, 0.011);
    for (let i = 0; i < m; i++) for (const s of [-1, 1]) zahn((s * w) / 2, 0.03 + ((i + 0.5) * (h - 0.06)) / m, 0.008);
    F.box(0, 0.34, 0.012, w - 0.164, h - 0.46, 0.012, PAL.skyTop);
    F.box(0, 0.12, 0.017, w - 0.16, 0.24, 0.012, PAL.earth);
    // der Rettich steckt halb in der Erde
    F.bau.xf([0.02, 0.74, 0.034], [0, 0, 0.14], 1, () => {
      F.lathe(0, -0.52, 0, [[0.004, 0], [0.02, 0.08], [0.07, 0.2], [0.125, 0.36], [0.145, 0.47], [0.11, 0.54], [0.04, 0.565]], [weiss, weiss, weiss, weiss, PAL.crown[3], PAL.crown[3]], { seg: lod ? 8 : 16, sz: 0.32 });
      if (!lod) for (const [x, y, l] of [[-0.05, -0.12, 0.08], [0.045, -0.2, 0.06], [-0.03, -0.29, 0.05], [0.07, -0.06, 0.05]]) F.rod([x - l / 2, y, 0.046], [x + l / 2, y + 0.004, 0.044], 0.005, PAL.stone, { seg: 4 });
      // Knopfaugen
      for (const s of [-1, 1]) {
        kugel(F, s * 0.05, -0.04, 0.044, 0.018, tinte, { ...klein, sz: 0.5 });
        if (!lod) kugel(F, s * 0.05 - 0.006, -0.032, 0.053, 0.006, weiss, klein);
      }
      rohr(F, [[-0.03, -0.085, 0.045], [0, -0.1, 0.046], [0.03, -0.085, 0.045]], 0.007, tinte, 4);
      for (const [dx, dy, k] of [[-0.24, 0.2, 0.9], [-0.1, 0.31, 1], [0.06, 0.33, 1], [0.22, 0.22, 0.9]]) {
        rohr(F, [[0, 0.03, 0], [dx * 0.45, 0.03 + dy * 0.6, 0.005], [dx, 0.03 + dy, 0.01]], 0.013, PAL.crown[3], 5);
        for (const t of [0.5, 0.75, 1]) kugel(F, dx * (0.35 + 0.65 * t), 0.03 + dy * t, 0.006, 0.062 * k * (0.7 + 0.35 * t), gruen, { ...rund, sz: 0.25 });
      }
    });
    // Poststempel über der Ecke: zwei Kreise und Wellen
    for (const r of [0.13, 0.085]) ring(F, 0.31, h - 0.27, 0.031, r, 0.008, tinte, lod ? 9 : 14);
    if (!lod) for (let i = 0; i < 4; i++) rohr(F, reihe(7, (k) => [-0.36 + k * 0.085, h - 0.35 + i * 0.05 + 0.011 * (k % 2 ? 1 : -1), 0.028]), 0.006, tinte, 4);
  });
  // Lupe und Pinzette auf der Ablage
  ring(F, 0.4, 0.5, 0.38, 0.13, 0.02, PAL.gold, lod ? 9 : 14);
  F.rod([0.47, 0.385, 0.38], [0.6, 0.16, 0.38], 0.024, tinte, { seg: 7, caps: true });
  F.rod([0.4, 0.5, 0.375], [0.4, 0.5, 0.385], 0.12, PAL.skyHorizon, { seg: lod ? 9 : 18, caps: true });
  if (!lod) F.rod([0.34, 0.52, 0.388], [0.4, 0.57, 0.388], 0.008, weiss, stab);
  F.rbox(0.6, 0, 0.37, 0.24, 0.17, 0.26, 0.02, PAL.rust);
  F.rbox(0.6, 0.165, 0.37, 0.27, 0.03, 0.29, 0.02, PAL.gold);
  return { w: 1.56, d: 1.06, h: 1.7, fleck: [1.3, 0.9] };
}

export const ortsstueckeSueden = {
  grenzrohr, trompetenverbot, sonnenauto, schrankenpoller, wundertuete, frischemuenzen, snackwand, spiessstaender, obstsocken, bergstrahler,
  fischjuwelen, brotpokal, rauchfreibob, skatekasse, gehwegwaage, navikamel, schlafbahn, zweikilotuete, gamingboot, rettichmarke,
};
