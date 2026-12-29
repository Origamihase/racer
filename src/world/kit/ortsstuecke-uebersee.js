// Kleine Stücke am Platz, Amerika, Asien und die Städte im Süden Europas. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster, Schauseite nach +z.
// Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-uebersee.js.
import { PAL } from './palette.js';
import { ziffern } from './ortsstuecke-2.js';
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
const lila = PAL.lavendel[1];
const rosa = PAL.blossom[0];
const rosaTief = PAL.roeschen[0];
const rund = { ws: 8, hs: 5 };
const mittel = { ws: 6, hs: 4 };
const klein = { ws: 5, hs: 3 };
const stab = { seg: 5, caps: true };
// leuchtet von selbst, bei Tag etwas gedämpft
const schein = { flat: true, k: 0.82 };

/** Knopfauge mit Lichtpunkt. */
function auge(F, lod, x, y, z, r) {
  F.ball(x, y, z, r, tinte, { ...klein, sy: 1.12, sz: 0.6 });
  if (!lod) F.ball(x - r * 0.3, y + r * 0.42, z + r * 0.48, r * 0.32, weiss, klein);
}

// Ein sitzender Teddy, 62 cm hoch, mit Halstuch
function teddy(b, redet) {
  const { F, lod } = b;
  const [voll, halb] = lod ? [mittel, klein] : [rund, mittel];
  const [fell, hell] = [PAL.kuerbis[0], PAL.wall[1]];
  b.organisch(() => {
    F.ball(0, 0.17, 0, 0.17, fell, { ...voll, sy: 1.05, sz: 0.92 });
    F.ball(0, 0.165, 0.07, 0.115, hell, { ...voll, sy: 1.1, sz: 0.85 });
    F.ball(0, 0.44, 0.02, 0.17, fell, { ...voll, sx: 1.08, sy: 0.95 });
    F.ball(0, 0.395, 0.15, 0.078, hell, { ...halb, sy: 0.8, sz: 0.75 });
    F.ball(0, 0.428, 0.202, 0.024, tinte, { ...klein, sx: 1.3, sy: 0.8 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.135, 0.575, 0, 0.062, fell, { ...halb, sz: 0.6 });
      if (!lod) F.ball(s * 0.135, 0.572, 0.026, 0.038, hell, { ...klein, sz: 0.5 });
      auge(F, lod, s * 0.068, 0.478, 0.166, 0.024);
      F.ball(s * 0.17, 0.215, 0.07, 0.056, fell, { ...halb, sy: 1.5, sz: 1.2 });
      F.ball(s * 0.115, 0.062, 0.17, 0.066, fell, { ...halb, sz: 1.25 });
      if (!lod) F.ball(s * 0.115, 0.066, 0.226, 0.042, hell, { ...klein, sz: 0.6 });
    }
  }, FIGUR);
  // der eine hat den Mund offen, beim anderen bleibt er ein Strich
  if (redet) F.ball(0, 0.367, 0.196, 0.03, rot, { ...klein, sy: 0.9, sz: 0.5 });
  else F.rod([-0.028, 0.372, 0.206], [0.028, 0.372, 0.206], 0.007, tinte, stab);
  F.lathe(0, 0.268, 0.01, [[0.135, 0], [0.155, 0.03], [0.125, 0.06]], lila, { seg: lod ? 7 : 12 });
  F.tri([-0.07, 0.29, 0.155], [0.07, 0.29, 0.155], [0, 0.19, 0.185], lila, { beide: true });
}

// Paris. Zwei eingetütete Teddys im Messeladen: Der eine plaudert, der andere schweigt.
function zweiteddys(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.5, 0.34, 0.66, 0.05, PAL.marine);
  F.rbox(0, 0.32, 0, 1.6, 0.06, 0.74, 0.025, senf);
  if (!lod) for (const x of [-0.5, 0, 0.5]) F.rbox(x, 0.07, 0.33, 0.42, 0.19, 0.016, 0.005, PAL.signBlue);
  for (const s of [-1, 1]) {
    const x = s * 0.39;
    b.xf([x, 0.42, -0.02], [0, -s * 0.16, 0], 1, () => {
      F.rbox(0, -0.04, 0.04, 0.6, 0.05, 0.5, 0.03, PAL.chalk);
      teddy(b, s < 0);
      // Klarsichttüte: Rückwand, vier Kanten und der Knoten oben
      const oben = [0, 0.78, -0.03];
      for (const u of [-1, 1]) for (const [z, y] of [[0.27, 0.01], [-0.2, 0.01]]) {
        const m = [u * 0.29, 0.4, z < 0 ? -0.2 : 0.24];
        const naht = [[u * 0.28, y, z], m, [u * 0.17, 0.66, z * 0.55], oben];
        for (let i = 0; i < 3; i++) F.rod(naht[i], naht[i + 1], 0.009, PAL.skyHorizon, { seg: 4, caps: true });
      }
      const wand = [[-0.27, 0.01], [-0.28, 0.4], [-0.16, 0.66], [0.16, 0.66], [0.28, 0.4], [0.27, 0.01]];
      for (let i = 1; i + 1 < wand.length; i++) F.tri([...wand[0], -0.205], [...wand[i], -0.205], [...wand[i + 1], -0.205], PAL.skyHorizon, { beide: true });
      F.tri([-0.16, 0.66, -0.205], [0.16, 0.66, -0.205], [0, 0.77, -0.03], PAL.skyHorizon, { beide: true });
      for (let i = 0; i < (lod ? 3 : 7); i++) {
        const w = lod ? -0.7 + i * 0.7 : -0.9 + i * 0.3;
        F.tri([-0.02, 0.77, -0.03], [Math.sin(w - 0.17) * 0.18, 0.77 + Math.cos(w - 0.17) * 0.18, -0.05], [Math.sin(w + 0.17) * 0.18, 0.77 + Math.cos(w + 0.17) * 0.18, -0.01], PAL.skyHorizon, { beide: true });
      }
      for (const u of [-1, 1]) F.ball(u * 0.055, 0.775, 0.0, 0.05, rot, { ...rund, sy: 0.7, sz: 0.5 });
      F.ball(0, 0.775, 0.01, 0.028, PAL.rust, klein);
    });
  }
  // Sprechblase in der Mitte, der Zipfel zeigt auf den linken
  F.rod([0.04, 0.37, -0.29], [0.04, 1.4, -0.29], 0.016, chrom, stab);
  const n = lod ? 3 : 6;
  const blase = (g) => {
    const pts = [];
    for (const [cx, cy, w0] of [[0.27, 0.12, 0], [-0.19, 0.12, 1], [-0.19, -0.1, 2], [0.27, -0.1, 3]]) for (let i = 0; i <= n; i++) {
      const w = (w0 + i / n) * 1.5708;
      pts.push([cx + (0.1 + g) * Math.cos(w), 1.6 + cy + (0.1 + g) * Math.sin(w)]);
      // nach der Ecke unten links kommt der Zipfel
      if (w0 === 2 && i === n) pts.push([-0.15 - g, 1.4 - g], [-0.24 - g, 1.25 - g * 2], [-0.02 + g, 1.4 - g]);
    }
    return pts;
  };
  F.extrude(blase(0.024), -0.275, -0.235, tinte);
  F.extrude(blase(0), -0.245, -0.222, weiss);
  for (const [y, w] of [[0.13, 0.42], [0.05, 0.34], [-0.03, 0.42], [-0.11, 0.24]]) {
    const x0 = -0.17;
    // Schrift als gezacktes Band
    const m = Math.round(w / 0.03);
    const p = (i, q) => [x0 + i * 0.03, 1.6 + y + (i % 2 ? 0.014 : -0.014) + q, -0.214];
    if (lod) F.box(x0 + w / 2, 1.6 + y - 0.018, -0.219, w, 0.036, 0.01, lila);
    else for (let i = 0; i < m; i++) F.quad(p(i, -0.013), p(i + 1, -0.013), p(i + 1, 0.013), p(i, 0.013), lila);
  }
  return { w: 1.62, d: 0.76, h: 1.86, fleck: [1.6, 0.8] };
}

// Orlando. Der sinnlose Becher hat unten ein Fach, und da steckt der Keks.
function keksbecher({ F, lod }) {
  const seg = lod ? 12 : 26;
  const x = -0.12;
  F.cyl(x, 0, 0, 0.62, 0.6, 0.06, PAL.stone, { seg });
  const auf = 0.95; // halbe Öffnung des Fachs
  const bogen = { a0: auf, a1: Math.PI * 2 - auf, seg };
  F.lathe(x, 0.055, 0, [[0.46, 0], [0.47, 0.05]], PAL.signBlue, { seg });
  F.lathe(x, 0.1, 0, [[0.47, 0], [0.47, 0.3]], blau, { ...bogen, top: false });
  F.lathe(x, 0.1, 0, [[0.4, 0.3], [0.4, 0]], PAL.marine, { ...bogen, top: false });
  for (const s of [-1, 1]) {
    const [c, q] = [Math.cos(auf), Math.sin(auf) * s];
    vier(F, [x + q * 0.4, 0.1, c * 0.4], [x + q * 0.47, 0.1, c * 0.47], [x + q * 0.47, 0.4, c * 0.47], [x + q * 0.4, 0.4, c * 0.4], PAL.signBlue);
  }
  F.lathe(x, 0.395, 0, [[0.4, 0], [0.47, 0.001], [0.475, 0.04], [0.485, 0.62], [0.5, 0.66], [0.47, 0.68], [0.44, 0.62], [0.44, 0.56]], [PAL.marine, senf, blau, weiss, weiss, weiss, weiss], { seg, top: false, bottom: true });
  F.disc(x, 0.98, 0, 0.445, PAL.timber, { up: true, seg });
  // Sahnehaube mit Streuseln
  for (const [dx, dz, r] of [[0, 0, 0.2], [-0.17, 0.08, 0.13], [0.16, 0.1, 0.13], [0.02, 0.2, 0.12], [-0.05, -0.17, 0.13], [0.18, -0.1, 0.11]]) F.ball(x + dx, 1.0, dz, r, weiss, { ...rund, sy: 0.72 });
  if (!lod) for (let i = 0; i < 9; i++) F.ball(x + 0.17 * Math.sin(i * 2.4) * (0.5 + (i % 3) * 0.3), 1.125 - (i % 3) * 0.028, 0.17 * Math.cos(i * 2.4) * (0.5 + (i % 3) * 0.3), 0.018, [rot, senf, gruen, rosa][i % 4], klein);
  // Henkel und drei Sterne
  rohr(F, [[x + 0.45, 0.94, 0], [x + 0.66, 0.92, 0], [x + 0.75, 0.74, 0], [x + 0.68, 0.55, 0], [x + 0.45, 0.52, 0]], 0.052, senf, 7);
  if (!lod) for (const w of [-0.7, 0, 0.7]) {
    const p = (i, r) => { const t = (i / 10) * Math.PI * 2; const u = w + (r * Math.sin(t)) / 0.49; return [x + 0.492 * Math.sin(u), 0.73 + r * Math.cos(t), 0.492 * Math.cos(u)]; };
    for (let i = 0; i < 10; i++) F.tri([x + 0.496 * Math.sin(w), 0.73, 0.496 * Math.cos(w)], p(i, i % 2 ? 0.05 : 0.12), p(i + 1, i % 2 ? 0.12 : 0.05), PAL.signYellow, { beide: true });
  }
  // der Keks schaut halb heraus
  F.lathe(x, 0.12, 0.3, [[0.3, 0], [0.335, 0.03], [0.335, 0.07], [0.29, 0.1]], PAL.kuerbis[1], { seg: lod ? 10 : 22, bottom: true });
  for (const [dx, dz] of lod ? [[-0.12, 0.2], [0.13, 0.14], [0.0, 0.05]] : [[-0.18, 0.13], [-0.06, 0.23], [0.09, 0.19], [0.2, 0.08], [0.03, 0.08], [-0.1, 0.02], [0.15, -0.04]]) F.ball(x + dx, 0.222, 0.3 + dz, 0.036, PAL.timber, { ...klein, sy: 0.6 });
  F.disc(0.58, 0.012, 0.42, 0.05, PAL.kuerbis[1], { up: true, seg: 7 });
  if (!lod) for (const [cx, cz, r] of [[0.46, 0.55, 0.028], [0.66, 0.3, 0.022], [0.5, 0.36, 0.018]]) F.ball(cx, r * 0.72, cz, r, PAL.kuerbis[1], { ...klein, sy: 0.7 });
  return { w: 1.5, d: 1.28, h: 1.16, fleck: [1.3, 1.2] };
}

// Miami. Riesiger Eisbecher, winzige Kugel, stolzer Preis.
function einzelkugel({ F, lod }) {
  const seg = lod ? 12 : 28;
  F.lathe(0, 0, 0, [[0.4, 0], [0.41, 0.03], [0.2, 0.075], [0.075, 0.16], [0.06, 0.34], [0.1, 0.4], [0.06, 0.46], [0.09, 0.56]], PAL.skyTop, { seg, top: false });
  // flache Schale mit doppelter Wand, damit man hineinsieht
  F.lathe(0, 0.54, 0, [[0.09, 0], [0.34, 0.07], [0.56, 0.2], [0.68, 0.37], [0.7, 0.4], [0.67, 0.4], [0.54, 0.25], [0.3, 0.14], [0, 0.115]], [PAL.skyTop, PAL.skyTop, PAL.skyTop, weiss, weiss, PAL.skyHorizon, PAL.skyHorizon, PAL.skyHorizon], { seg, top: false });
  // die eine Kugel, mit Waffelröllchen und Fähnchen
  F.lathe(0, 0.65, 0, [[0.13, 0], [0.16, 0.05], [0.1, 0.07]], rosa, { seg: lod ? 7 : 14 });
  F.ball(0, 0.79, 0, 0.13, rosa, rund);
  F.rod([0.03, 0.88, 0], [0.09, 1.16, -0.02], 0.009, hellholz, stab);
  // Schirmchen aus acht Feldern
  for (let i = 0; i < 8; i++) {
    const p = (k) => [0.09 + 0.152 * Math.sin(k * 0.7854), 1.09, -0.02 + 0.152 * Math.cos(k * 0.7854)];
    F.tri([0.09, 1.18, -0.02], p(i), p(i + 1), i % 2 ? rot : senf, { beide: true });
  }
  F.ball(-0.055, 0.905, 0.04, 0.036, rot, klein);
  // Löffel, so lang wie der Becher breit
  F.rod([-0.28, 0.75, 0.1], [-0.72, 1.24, 0.16], 0.02, chrom, { r1: 0.028, seg: 6, caps: true });
  F.ball(-0.25, 0.735, 0.1, 0.09, chrom, { ...rund, sx: 1.3, sy: 0.4 });
  F.ball(-0.7, 1.22, 0.158, 0.05, chrom, { ...rund, sz: 0.5 });
  // Preisschild
  F.rbox(0.36, 0, 0.42, 0.7, 0.03, 0.2, 0.014, holz);
  F.rbox(0.36, 0.028, 0.42, 0.68, 0.32, 0.05, 0.02, tinte);
  F.rbox(0.36, 0.05, 0.446, 0.63, 0.275, 0.012, 0.004, PAL.fir);
  pinselzahl(F, '$', 0.125, 0.103, 0.458, 0.165, 0.012, PAL.brass);
  ziffern(F, '8,50', 0.42, 0.1, 0.456, 0.17, PAL.brass);
  return { w: 1.52, d: 1.42, h: 1.3, fleck: [1.3, 1.2] };
}

// Tokio. Der Gaming-Stuhl aus dem Kapselautomaten: so groß wie eine Münze.
function kapselstuhl(b) {
  const { F, lod } = b;
  const seg = lod ? 12 : 26;
  const z0 = 0.14;
  // Untere Hälfte, dahinter aufgeklappt die obere
  F.lathe(-0.12, 0, z0, [[0.2, 0], [0.33, 0.09], [0.43, 0.25], [0.46, 0.42], [0.475, 0.43], [0.475, 0.47], [0.43, 0.47], [0.42, 0.42]], [rot, rot, rot, weiss, weiss, weiss, PAL.rust], { seg, top: false, bottom: true });
  F.disc(-0.12, 0.43, z0, 0.43, PAL.rust, { up: true, seg });
  b.xf([-0.12, 0.455, z0 - 0.46], [-1.36, 0, 0], 1, () => {
    F.lathe(0, 0, 0.46, [[0.46, 0], [0.475, 0.03], [0.44, 0.2], [0.33, 0.36], [0.17, 0.445], [0, 0.465]], PAL.skyTop, { seg, top: false });
    F.lathe(0, 0, 0.46, [[0, 0.44], [0.16, 0.42], [0.31, 0.34], [0.41, 0.19], [0.445, 0.03], [0.46, 0]], PAL.skyHorizon, { seg, top: false });
  });
  F.rod([-0.24, 0.45, z0 - 0.46], [0, 0.45, z0 - 0.46], 0.03, weiss, { seg: 7, caps: true });
  // der Stuhl: Fußkreuz mit Rollen, Sitz, Lehne mit zwei Streifen und Kissen
  b.xf([-0.12, 0.43, z0 + 0.02], [0, 0.42, 0], 1.02, () => {
    for (let i = 0; i < 5; i++) {
      const w = i * 1.2566 + 0.3;
      const p = [0.21 * Math.sin(w), 0.045, 0.21 * Math.cos(w)];
      F.rod([0, 0.075, 0], [p[0], 0.055, p[2]], 0.022, tinte, stab);
      F.ball(p[0], 0.028, p[2], 0.028, chrom, klein);
    }
    F.rod([0, 0.06, 0], [0, 0.24, 0], 0.028, chrom, { seg: 7, caps: true });
    F.rbox(0, 0.22, 0.01, 0.36, 0.09, 0.36, 0.05, tinte);
    F.rbox(0, 0.292, 0.02, 0.2, 0.03, 0.3, 0.02, rot);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.16, 0.29, 0.02, 0.07, 0.05, 0.33, 0.025, tinte);
      F.rod([s * 0.21, 0.27, 0], [s * 0.225, 0.41, 0], 0.018, chrom, stab);
      F.rbox(s * 0.225, 0.4, 0.03, 0.065, 0.035, 0.22, 0.02, tinte);
    }
    b.xf([0, 0.27, -0.15], [-0.14, 0, 0], 1, () => {
      F.extrude([[-0.13, 0], [0.13, 0], [0.19, 0.18], [0.2, 0.38], [0.14, 0.44], [0.13, 0.62], [0.08, 0.66], [-0.08, 0.66], [-0.13, 0.62], [-0.14, 0.44], [-0.2, 0.38], [-0.19, 0.18]], -0.05, 0.03, tinte);
      for (const s of [-1, 1]) F.extrude([[s * 0.07, 0.04], [s * 0.115, 0.04], [s * 0.15, 0.22], [s * 0.15, 0.36], [s * 0.1, 0.42], [s * 0.06, 0.42]], 0.02, 0.05, rot);
      F.rbox(0, 0.48, 0.045, 0.2, 0.1, 0.06, 0.03, rot);
      F.rbox(0, 0.1, 0.045, 0.13, 0.12, 0.06, 0.03, rot);
    });
  });
  // zum Vergleich eine Münze mit Loch, sie lehnt an der Kapsel
  b.xf([0.5, 0.262, 0.36], [-0.2, -0.12, 0], 1, () => {
    const m = lod ? 12 : 26;
    const kreis = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 6.2832), r * Math.sin((i / n) * 6.2832)]);
    F.extrude(kreis(0.262, m), -0.025, 0.025, PAL.gold, { holes: [kreis(0.062, 8)] });
    if (!lod) for (const r of [0.225, 0.095]) ring(F, 0, 0, 0.026, r, 0.012, PAL.brass, 12);
    if (!lod) for (let i = 0; i < 5; i++) {
      const w = 0.6 + i * 0.49;
      F.ball(0.16 * Math.cos(w), 0.16 * Math.sin(w), 0.026, 0.03, PAL.brass, { ...klein, sz: 0.4 });
    }
  });
  F.rbox(0.5, 0, 0.36, 0.3, 0.03, 0.2, 0.012, tinte);
  return { w: 1.54, d: 1.4, h: 1.4, fleck: [1.3, 1.1] };
}

// Funchal. Ein Memory aus Magneten: Das erste Pärchen ist gefunden.
function magnetmemory(b) {
  const { F, lod } = b;
  for (const s of [-1, 1]) {
    F.rod([s * 0.6, 0.0075, 0.24], [s * 0.42, 1.5, -0.12], 0.03, holz, stab);
    F.rod([s * 0.52, 0.0055, -0.42], [s * 0.42, 1.44, -0.14], 0.026, holz, stab);
  }
  F.rod([-0.53, 0.42, 0.17], [0.53, 0.42, 0.17], 0.026, holz, stab);
  b.xf([0, 0.44, 0.19], [-0.24, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 1.42, 0.98, 0.05, 0.02, hellholz);
    F.rbox(0, 0.05, 0.022, 1.32, 0.88, 0.02, 0.006, PAL.steel);
    F.rbox(0, -0.04, 0.05, 1.42, 0.05, 0.13, 0.02, holz);
    for (let i = 0; i < 6; i++) {
      const [x, y] = [-0.43 + (i % 3) * 0.43, 0.1 + (i < 3 ? 0.42 : 0)];
      const offen = i === 0 || i === 5;
      if (offen) F.rbox(x, y - 0.018, 0.034, 0.4, 0.406, 0.02, 0.008, PAL.gold);
      F.rbox(x, y, 0.044, 0.365, 0.37, 0.035, 0.014, offen ? PAL.skyTop : rot);
      const z = 0.079;
      if (offen) {
        // Ananas mit Rauten und Blätterschopf
        F.ball(x, y + 0.145, z, 0.095, PAL.gold, { ...rund, sy: 1.25, sz: 0.45 });
        if (!lod) for (const k of [-1, 1]) for (const d of [-0.06, 0, 0.06]) {
          const l = 0.085 - Math.abs(d) * 0.6;
          F.rod([x - l * 0.75 + d * 0.5, y + 0.145 - k * l, z + 0.032], [x + l * 0.75 + d * 0.5, y + 0.145 + k * l, z + 0.032], 0.006, PAL.kuerbis[0], { seg: 4, caps: true });
        }
        for (const w of lod ? [-0.5, 0, 0.5] : [-0.95, -0.5, 0, 0.5, 0.95]) F.rod([x, y + 0.24, z], [x + Math.sin(w) * 0.095, y + 0.245 + Math.cos(w) * 0.095, z + 0.012], 0.024, gruen, { r1: 0.004, seg: 5, caps: true });
      } else {
        // Rückseite: ein kleiner Hufeisenmagnet
        const u = [];
        const n = lod ? 3 : 6;
        for (let k = 0; k <= n; k++) u.push([x + 0.075 * Math.cos(Math.PI * (k / n)), y + 0.2 + 0.085 * Math.sin(Math.PI * (k / n)), z + 0.004]);
        rohr(F, [[x + 0.075, y + 0.13, z + 0.004], ...u, [x - 0.075, y + 0.13, z + 0.004]], 0.026, senf, 5);
        for (const s of [-1, 1]) F.rbox(x + s * 0.075, y + 0.075, z + 0.004, 0.056, 0.07, 0.05, 0.01, weiss);
      }
    }
  });
  return { w: 1.44, d: 0.92, h: 1.54, fleck: [1.4, 0.9] };
}

// Bay Lake. Die Ente nickt im Takt, die große Trommel ist ihr Platz.
function taktente(b) {
  const { F, lod } = b;
  const seg = lod ? 12 : 26;
  const x = -0.2;
  F.lathe(x, 0.06, 0, [[0.5, 0], [0.52, 0.02], [0.52, 0.07], [0.49, 0.08], [0.49, 0.42], [0.52, 0.43], [0.52, 0.49], [0.5, 0.5]], [PAL.brass, PAL.brass, PAL.brass, rot, PAL.brass, PAL.brass, PAL.brass], { seg, bottom: true });
  F.disc(x, 0.567, 0, 0.47, PAL.chalk, { up: true, seg });
  for (let i = 0; i < 3; i++) F.ball(x + 0.42 * Math.sin(i * 2.094 + 0.5), 0.045, 0.42 * Math.cos(i * 2.094 + 0.5), 0.045, tinte, klein);
  const n = lod ? 7 : 11;
  for (let i = 0; i < n; i++) {
    const [a, m, c] = [i, i + 0.5, i + 1].map((k) => (k / n) * 6.2832);
    const p = (w, y) => [x + 0.503 * Math.sin(w), y, 0.503 * Math.cos(w)];
    F.rod(p(a, 0.49), p(m, 0.135), 0.013, weiss, { seg: 4, caps: true });
    F.rod(p(m, 0.135), p(c, 0.49), 0.013, weiss, { seg: 4, caps: true });
  }
  // die Ente: Kopf geneigt, mitten im Nicken
  b.xf([x, 0.565, 0.0], [0, 0.35, 0], 1.12, () => {
    const [kopf, leib, bauch] = [PAL.signGreen, PAL.walnut, PAL.stone];
    b.organisch(() => {
      F.ball(0, 0.18, -0.04, 0.185, bauch, { ...rund, sx: 0.95, sy: 0.88, sz: 1.35 });
      F.ball(0, 0.22, 0.09, 0.135, PAL.timber, { ...rund, sy: 1.0 });
      F.ball(0, 0.345, 0.12, 0.085, weiss, { ...rund, sy: 0.5 });
      F.ball(0, 0.47, 0.16, 0.135, kopf, { ...rund, sy: 1.0, sz: 1.05 });
      F.ball(0, 0.385, 0.135, 0.082, kopf, { ...rund });
      F.ball(0, 0.27, -0.3, 0.07, leib, { ...rund, sx: 0.9, sy: 0.7, sz: 1.5 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.165, 0.2, -0.06, 0.115, PAL.granite, { ...rund, sx: 0.4, sy: 0.85, sz: 1.6 });
        F.ball(s * 0.19, 0.18, -0.12, 0.06, PAL.signBlue, { ...klein, sx: 0.3, sy: 0.6, sz: 1.4 });
        F.ball(s * 0.085, 0.022, 0.13, 0.062, PAL.orange, { ...klein, sy: 0.35, sz: 1.3 });
        auge(F, lod, s * 0.066, 0.5, 0.268, 0.022);
      }
      F.ball(0, 0.435, 0.32, 0.062, PAL.orange, { ...rund, sx: 1.1, sy: 0.4, sz: 1.35 });
      F.ball(0, 0.415, 0.3, 0.05, PAL.kuerbis[0], { ...klein, sx: 1.0, sy: 0.35, sz: 1.2 });
    }, FIGUR);
    if (!lod) rohr(F, [[0, 0.3, -0.36], [0, 0.36, -0.39], [0, 0.4, -0.35], [0, 0.37, -0.31]], 0.016, tinte, 5);
  });
  // zwei Trommelstöcke
  for (const [p, q] of [[[x + 0.2, 0.585, 0.36], [x + 0.45, 0.6, 0.02]], [[x + 0.32, 0.585, 0.32], [x + 0.36, 0.61, -0.1]]]) {
    F.rod(p, q, 0.014, hellholz, { r1: 0.018, seg: 5, caps: true });
    F.ball(...p, 0.026, hellholz, klein);
  }
  // Notenständer mit zwei Noten
  const [sx, sz] = [0.52, 0.12];
  for (let i = 0; i < 3; i++) F.rod([sx, 0.2, sz], [sx + 0.2 * Math.sin(i * 2.094 + 0.3), 0.015, sz + 0.2 * Math.cos(i * 2.094 + 0.3)], 0.014, tinte, stab);
  F.rod([sx, 0.18, sz], [sx, 0.92, sz], 0.016, tinte, stab);
  b.xf([sx, 0.82, sz + 0.05], [-0.3, -0.25, 0], 1, () => {
    F.rbox(0, 0, 0, 0.44, 0.34, 0.025, 0.008, tinte);
    F.rbox(0, -0.01, 0.03, 0.44, 0.025, 0.06, 0.01, tinte);
    F.rbox(0, 0.018, 0.018, 0.38, 0.29, 0.012, 0.004, weiss);
    if (!lod) for (let i = 0; i < 5; i++) F.box(0, 0.09 + i * 0.035, 0.027, 0.34, 0.006, 0.006, chrom);
    for (const [q, y] of [[-0.12, 0.11], [0.0, 0.145]]) {
      F.ball(q, y, 0.034, 0.028, rot, { ...rund, sx: 1.25, sz: 0.4 });
      F.box(q + 0.03, y, 0.034, 0.01, 0.11, 0.008, rot);
    }
    F.quad([-0.095, 0.21, 0.04], [0.035, 0.245, 0.04], [0.035, 0.265, 0.04], [-0.095, 0.23, 0.04], rot, { beide: true });
    F.ball(0.12, 0.13, 0.034, 0.028, blau, { ...rund, sx: 1.25, sz: 0.4 });
    F.box(0.15, 0.13, 0.034, 0.01, 0.11, 0.008, blau);
  });
  return { w: 1.48, d: 1.06, h: 1.26, fleck: [1.4, 1.1] };
}

// Aussichtsturm mit Untertasse als Prägung, 20 cm hoch, flach auf der Ebene z = 0
function turm(F) {
  F.extrude([[-0.038, 0], [-0.022, 0], [0, 0.1], [0.022, 0], [0.038, 0], [0.013, 0.105], [0.032, 0.15], [-0.032, 0.15], [-0.013, 0.105]], 0, 0.012, PAL.walnut);
  F.extrude([[-0.024, 0.145], [0.024, 0.145], [0.086, 0.16], [0.086, 0.168], [0.035, 0.178], [0.022, 0.192], [0.004, 0.196], [0.003, 0.235], [-0.003, 0.235], [-0.004, 0.196], [-0.022, 0.192], [-0.035, 0.178], [-0.086, 0.168], [-0.086, 0.16]], 0, 0.016, PAL.walnut);
}

// Seattle. Die Souvenirmünzen kommen frisch vom Blech.
function muenzblech(b) {
  const { F, L, lod } = b;
  const z0 = -0.26;
  for (const s of [-1, 1]) for (const z of [-0.22, 0.2]) F.cyl(s * 0.48, 0, z0 + z, 0.045, 0.055, 0.1, tinte, { seg: 7 });
  // Ofen: Kasten um eine offene Röhre
  F.rbox(0, 0.09, z0, 1.2, 0.24, 0.62, 0.05, PAL.patina);
  F.rbox(0, 0.86, z0, 1.2, 0.26, 0.62, 0.05, PAL.patina);
  for (const s of [-1, 1]) F.rbox(s * 0.525, 0.31, z0, 0.15, 0.57, 0.62, 0.04, PAL.patina);
  F.box(0, 0.32, z0 - 0.24, 0.94, 0.55, 0.05, PAL.darkMetal);
  F.box(0, 0.326, z0 + 0.02, 0.93, 0.012, 0.52, PAL.walnut);
  L.box(0, 0.36, z0 - 0.2, 0.84, 0.44, 0.02, PAL.kuerbis[1], schein);
  for (const y of [0.42, 0.72]) rohr(F, [[-0.42, y, z0 - 0.15], [-0.14, y + 0.02, z0 - 0.15], [0.14, y - 0.02, z0 - 0.15], [0.42, y, z0 - 0.15]], 0.02, PAL.orange, 5);
  // Blende: vier Knöpfe, in der Mitte die Uhr
  F.rod([0, 0.99, z0 + 0.29], [0, 0.99, z0 + 0.33], 0.085, weiss, { seg: lod ? 9 : 18, caps: true });
  F.box(0, 0.99, z0 + 0.332, 0.012, 0.06, 0.008, tinte);
  F.box(0.02, 0.984, z0 + 0.332, 0.045, 0.012, 0.0085, tinte);
  for (const x of [-0.42, -0.24, 0.24, 0.42]) {
    F.rod([x, 0.99, z0 + 0.29], [x, 0.99, z0 + 0.35], 0.045, PAL.brass, { seg: lod ? 7 : 12, caps: true });
    if (!lod) F.box(x, 0.99, z0 + 0.351, 0.01, 0.036, 0.008, tinte);
  }
  L.ball(0.12, 1.06, z0 + 0.312, 0.018, PAL.red, { ...klein, flat: true });
  F.rbox(0, 1.1, z0, 1.26, 0.05, 0.68, 0.02, PAL.fir);
  // Ofenklappe unten, aufgeklappt
  F.rbox(0, 0.28, z0 + 0.5, 0.92, 0.04, 0.42, 0.02, PAL.fir);
  for (const s of [-1, 1]) F.rod([s * 0.42, 0.6, z0 + 0.3], [s * 0.42, 0.31, z0 + 0.66], 0.012, chrom, stab);
  rohr(F, [[-0.32, 0.3, z0 + 0.7], [-0.32, 0.31, z0 + 0.76], [0.32, 0.31, z0 + 0.76], [0.32, 0.3, z0 + 0.7]], 0.02, PAL.brass, 5);
  // Blech mit Münzen, halb herausgezogen
  b.xf([0, 0.36, z0 + 0.4], [0.1, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.8, 0.03, 0.66, 0.03, PAL.darkMetal);
    for (const s of [-1, 1]) F.rbox(s * 0.39, 0.01, 0, 0.03, 0.05, 0.66, 0.01, chrom);
    for (const s of [-1, 1]) F.rbox(0, 0.01, s * 0.325, 0.8, 0.05, 0.03, 0.01, chrom);
    for (let i = 0; i < 6; i++) {
      const [x, z] = [-0.25 + (i % 3) * 0.25, i < 3 ? 0.16 : -0.12];
      F.lathe(x, 0.028, z, [[0.105, 0], [0.112, 0.012], [0.112, 0.036], [0.1, 0.046]], PAL.gold, { seg: lod ? 9 : 18 });
      if (lod) continue;
      // Turm mit Scheibe als Prägung
      F.lathe(x, 0.074, z, [[0.09, 0], [0.085, 0.006], [0.078, 0]], PAL.brass, { seg: 18, top: false });
      b.xf([x, 0.073, z + 0.06], [-1.5708, 0, 0], 0.58, () => turm(F));
    }
  });
  // ein Ofenhandschuh liegt bereit, eine Münze kühlt schon ab
  b.xf([-0.34, 1.145, z0 + 0.06], [0, -0.35, 0], 1, () => {
    F.ball(0, 0.05, -0.06, 0.13, rot, { ...rund, sx: 0.85, sy: 0.4, sz: 1.2 });
    F.rod([0, 0.05, -0.06], [0, 0.05, 0.1], 0.052, rot, { seg: 8, caps: true });
    F.ball(0.115, 0.045, 0.0, 0.055, rot, { ...rund, sy: 0.75, sz: 1.5 });
    F.rbox(0, 0.004, 0.13, 0.2, 0.09, 0.09, 0.03, weiss);
  });
  b.xf([0.26, 1.15, z0 - 0.04], [-0.18, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.3, 0.04, 0.12, 0.02, holz);
    F.rod([0, 0.185, -0.02], [0, 0.185, 0.025], 0.165, PAL.gold, { seg: lod ? 10 : 22, caps: true });
    if (!lod) ring(F, 0, 0.185, 0.026, 0.135, 0.01, PAL.brass, 10);
    b.xf([0, 0.075, 0.022], [0, 0, 0], 1.02, () => turm(F));
  });
  return { w: 1.28, d: 1.22, h: 1.52, fleck: [1.3, 1.2] };
}

// Die Rakete für Houston, ihre Achse liegt bei z = -0,1
function rakete(b) {
  const { F, L, lod } = b;
  const seg = lod ? 12 : 28;
  const auf = 0.98;
  F.cyl(0, 0, -0.1, 0.66, 0.62, 0.07, PAL.granite, { seg });
  if (!lod) for (let i = 0; i < 8; i++) F.ball(0.57 * Math.sin(i * 0.785 + 0.39), 0.075, -0.1 + 0.57 * Math.cos(i * 0.785 + 0.39), 0.022, senf, klein);
  F.lathe(0, 0.065, -0.1, [[0.27, 0], [0.2, 0.1]], tinte, { seg: lod ? 8 : 16 });
  // untere Stufe, vorn offen
  F.lathe(0, 0.15, -0.1, [[0.34, 0], [0.4, 0.04], [0.4, 0.1]], [senf, weiss], { seg, bottom: true });
  const bogen = { a0: auf, a1: Math.PI * 2 - auf, seg, top: false };
  F.lathe(0, 0.25, -0.1, [[0.4, 0], [0.4, 0.5]], weiss, bogen);
  F.lathe(0, 0.25, -0.1, [[0.35, 0.5], [0.35, 0]], PAL.marine, bogen);
  for (const s of [-1, 1]) {
    const [c, q] = [Math.cos(auf), Math.sin(auf) * s];
    vier(F, [q * 0.35, 0.25, -0.1 + c * 0.35], [q * 0.4, 0.25, -0.1 + c * 0.4], [q * 0.4, 0.75, -0.1 + c * 0.4], [q * 0.35, 0.75, -0.1 + c * 0.35], chrom);
  }
  F.lathe(0, 0.745, -0.1, [[0.35, 0], [0.4, 0.001], [0.41, 0.02], [0.41, 0.07], [0.39, 0.09], [0.38, 0.3], [0.33, 0.48], [0.24, 0.66], [0.13, 0.79]], [PAL.marine, rot, rot, rot, weiss, weiss, rot, rot], { seg, bottom: true });
  // Modem auf der Spitze, drei Antennen
  F.rbox(0, 1.53, -0.1, 0.36, 0.075, 0.22, 0.025, tinte);
  for (const s of [-1, 0, 1]) {
    F.rod([s * 0.13, 1.59, -0.17], [s * 0.2, 1.84, -0.17], 0.016, tinte, stab);
    L.box(s * 0.07, 1.555, 0.012, 0.035, 0.022, 0.008, s ? PAL.crown[3] : PAL.orange, { flat: true });
  }
  // Bullauge
  F.rod([0, 1.0, 0.24], [0, 1.0, 0.292], 0.115, chrom, { seg: lod ? 9 : 18, caps: true });
  L.disc(0, 1.0, 0.296, 0.085, PAL.skyTop, { ...schein, seg: lod ? 9 : 18 });
  // Flossen
  for (const w of [1.57, 3.14, -1.57]) b.xf([0, 0, -0.1], [0, w, 0], 1, () => {
    b.xf([0, 0, 0], [0, -1.5708, 0], 1, () => F.extrude([[0.38, 0.6], [0.38, 0.24], [0.46, 0.08], [0.62, 0.07], [0.62, 0.3]], -0.03, 0.03, rot));
  });
  // Regiepult: schräge Platte mit Schiebereglern, darüber zwei Bildschirme
  F.rbox(0, 0.25, 0.1, 0.48, 0.14, 0.3, 0.02, PAL.darkMetal);
  b.xf([0, 0.38, 0.13], [0.42, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 0.54, 0.05, 0.36, 0.02, tinte);
    for (let i = 0; i < (lod ? 3 : 6); i++) {
      const x = lod ? -0.16 + i * 0.16 : -0.2 + i * 0.08;
      F.box(x, 0.048, 0.03, 0.012, 0.006, 0.2, chrom);
      F.rbox(x, 0.05, -0.02 + 0.1 * Math.sin(i * 2.3), 0.045, 0.03, 0.03, 0.008, [rot, senf, gruen, blau, weiss, PAL.orange][i]);
      if (!lod) L.ball(x, 0.052, -0.12, 0.014, i % 3 === 2 ? PAL.red : PAL.crown[3], { ...klein, flat: true });
    }
  });
  for (const s of [-1, 1]) b.xf([s * 0.125, 0.52, -0.1], [0, -s * 0.2, 0], 1, () => {
    F.rbox(0, 0, 0, 0.23, 0.17, 0.03, 0.01, tinte);
    L.box(0, 0.016, 0.017, 0.2, 0.138, 0.006, s < 0 ? PAL.skyTop : gruen, schein);
    if (s < 0) F.ball(0, 0.07, 0.022, 0.035, PAL.wall[2], { ...klein, sz: 0.3 });
    else if (!lod) for (let i = 0; i < 4; i++) L.box(-0.07 + i * 0.045, 0.03, 0.022, 0.028, 0.03 + 0.03 * ((i * 2) % 3), 0.006, PAL.brass, { flat: true });
  });
  F.box(0, 0.38, -0.14, 0.05, 0.16, 0.03, chrom);
  // Kopfhörer hängen an der rechten Flosse
  b.xf([0.52, 0.36, 0.0], [0, 0.5, 0], 1, () => {
    rohr(F, [0, 1, 2, 3, 4, 5, 6].map((i) => [0.11 * Math.cos((i / 6) * Math.PI), 0.1 * Math.sin((i / 6) * Math.PI), 0]), 0.018, tinte, 5);
    for (const s of [-1, 1]) {
      F.ball(s * 0.11, -0.035, 0, 0.055, lila, { ...rund, sx: 0.6 });
      F.ball(s * 0.085, -0.035, 0, 0.045, tinte, { ...rund, sx: 0.5 });
    }
  });
}

// Houston. In der unteren Stufe der Rakete reist die mobile Regie mit.
function regierakete(b) {
  b.xf([0, 0, 0.1], [0, 0, 0], 1, () => rakete(b));
  return { w: 1.34, d: 1.34, h: 1.86, fleck: [1.3, 1.3] };
}

// Rom. Beim Glashändler: ein Schwein mit zwei Köpfen.
function glasschwein(b) {
  const { F, G, lod } = b;
  F.rbox(0, 0, 0, 1.24, 0.09, 0.72, 0.03, PAL.walnut);
  F.rbox(0, 0.08, 0, 1.12, 0.44, 0.6, 0.04, holz);
  if (!lod) for (const s of [-1, 1]) F.rbox(s * 0.27, 0.15, 0.295, 0.46, 0.3, 0.02, 0.008, hellholz);
  F.rbox(0, 0.51, 0, 1.24, 0.06, 0.72, 0.025, PAL.walnut);
  F.rbox(0, 0.565, 0, 1.0, 0.07, 0.56, 0.05, PAL.marine);
  for (const s of [-1, 1]) for (const z of [-0.25, 0.25]) F.ball(s * 0.47, 0.59, z, 0.035, PAL.brass, klein);
  b.xf([0, 0.63, -0.02], [0, 0, 0], 1, () => {
    const o = { ...rund };
    G.ball(0, 0.28, -0.03, 0.235, rosa, { ...o, sx: 1.45, sy: 0.88, sz: 0.95 });
    for (const s of [-1, 1]) for (const z of [-0.13, 0.08]) G.cyl(s * 0.2, 0, z, 0.05, 0.065, 0.16, PAL.roeschen[1], { seg: lod ? 7 : 12 });
    // bunte Glasfäden um den Bauch
    for (const [x, c] of [[-0.16, PAL.skyTop], [0, PAL.signYellow], [0.16, PAL.skyTop]]) {
      const h = Math.sqrt(1 - (x / 0.341) ** 2);
      rohr(G, Array.from({ length: lod ? 5 : 9 }, (_, i) => { const w = -1.1 + (i / (lod ? 4 : 8)) * 3.6; return [x + 0.02 * Math.sin(i * 2), 0.28 + 0.21 * h * Math.sin(w), -0.03 + 0.227 * h * Math.cos(w)]; }), 0.014, c, 5);
    }
    for (const s of [-1, 1]) b.xf([s * 0.2, 0.44, 0.13], [0.05, s * 0.32, -s * 0.12], 1, () => {
      G.ball(0, 0, 0, 0.17, rosa, { ...o, sx: 1.05, sy: 0.98 });
      G.rod([0, -0.02, 0.13], [0, -0.02, 0.205], 0.075, PAL.roeschen[1], { seg: lod ? 8 : 14, caps: true });
      for (const u of [-1, 1]) {
        F.ball(u * 0.027, -0.02, 0.207, 0.014, PAL.rust, { ...klein, sz: 0.4 });
        auge(F, lod, u * 0.074, 0.048, 0.142, 0.022);
        // Schlappohren
        G.lathe(u * 0.11, 0.115, 0.015, [[0.058, 0], [0.045, 0.05], [0.006, 0.12]], PAL.roeschen[1], { seg: lod ? 5 : 9, sz: 0.5 });
      }
    });
    rohr(G, [[0, 0.36, -0.24], [0.03, 0.4, -0.29], [0.0, 0.44, -0.3], [-0.03, 0.41, -0.27], [0.01, 0.38, -0.3]], 0.018, PAL.roeschen[1], 5);
  });
  // daneben zwei Glasvasen
  G.lathe(-0.5, 0.565, -0.2, [[0.05, 0], [0.085, 0.08], [0.06, 0.2], [0.025, 0.3], [0.05, 0.38]], [PAL.skyTop, blau, blau, PAL.skyTop], { seg: lod ? 7 : 14 });
  G.lathe(0.5, 0.565, -0.2, [[0.045, 0], [0.09, 0.06], [0.095, 0.12], [0.04, 0.2], [0.06, 0.26]], [PAL.orange, senf, PAL.orange, senf], { seg: lod ? 7 : 14 });
  return { w: 1.26, d: 0.74, h: 1.34, fleck: [1.3, 0.8] };
}

// Ein kleiner Stuhl, Sitzhöhe 0,13
function stuehlchen(F, lod, farbe) {
  for (const s of [-1, 1]) {
    F.box(s * 0.062, 0, 0.06, 0.022, 0.13, 0.022, farbe);
    F.box(s * 0.062, 0, -0.062, 0.022, 0.3, 0.022, farbe);
  }
  if (lod) F.box(0, 0.125, 0, 0.16, 0.024, 0.16, farbe);
  else F.rbox(0, 0.125, 0, 0.16, 0.024, 0.16, 0.01, farbe);
  for (const y of lod ? [0.23] : [0.185, 0.25]) F.box(0, y, -0.062, 0.11, 0.035, 0.014, farbe);
}

// Vatikanstadt. Statt der Tiere gehen die Stühle an Bord, immer zwei und zwei.
function stuhlarche(b) {
  const { F, lod } = b;
  const z0 = -0.26;
  for (const s of [-1, 1]) F.rbox(s * 0.36, 0, z0, 0.14, 0.14, 0.44, 0.02, PAL.stone);
  // Rumpf aus Spanten: [x, halbe Breite oben, Kiel, Bordkante]
  const sp = [[-0.79, 0.02, 0.56, 1.0], [-0.62, 0.19, 0.28, 0.86], [-0.34, 0.28, 0.14, 0.77], [0, 0.3, 0.12, 0.74], [0.34, 0.28, 0.14, 0.77], [0.62, 0.19, 0.28, 0.86], [0.79, 0.02, 0.56, 1.0]];
  const planken = lod ? 2 : 4;
  const p = ([x, br, k, o], t, s, plus = 0) => [x, k + (o - k) * t, z0 + s * (br * [0.35, 0.78, 0.94, 1, 1][Math.round(t * 4)] + plus)];
  for (const s of [-1, 1]) for (let i = 0; i + 1 < sp.length; i++) for (let j = 0; j < planken; j++) {
    const [t0, t1] = [j / planken, (j + 1) / planken];
    vier(F, p(sp[i], t0, s), p(sp[i + 1], t0, s), p(sp[i + 1], t1, s), p(sp[i], t1, s), j % 2 ? PAL.wood : PAL.trunk);
  }
  for (let i = 0; i + 1 < sp.length; i++) vier(F, p(sp[i], 0, -1), p(sp[i + 1], 0, -1), p(sp[i + 1], 0, 1), p(sp[i], 0, 1), PAL.timber);
  for (const s of [-1, 1]) rohr(F, sp.map((q) => p(q, 1, s, 0.004)), 0.026, PAL.timber, 5);
  for (let i = 1; i + 2 < sp.length; i++) {
    const [[x0, b0], [x1, b1]] = [sp[i], sp[i + 1]];
    F.quad([x0, 0.7, z0 + b0 * 0.97], [x1, 0.7, z0 + b1 * 0.97], [x1, 0.7, z0 - b1 * 0.97], [x0, 0.7, z0 - b0 * 0.97], hellholz, { beide: true });
  }
  // Haus mit Dach
  F.rbox(-0.22, 0.69, z0 - 0.02, 0.5, 0.36, 0.34, 0.02, PAL.wall[1]);
  F.extrude([[-0.32, 0], [0.32, 0], [0, 0.22]].map(([u, v]) => [-0.22 + u, 1.04 + v]), z0 - 0.24, z0 + 0.2, PAL.roof[0]);
  for (const x of [-0.34, -0.1]) {
    F.rbox(x, 0.82, z0 + 0.145, 0.14, 0.14, 0.02, 0.006, PAL.timber);
    F.box(x, 0.835, z0 + 0.157, 0.105, 0.11, 0.004, PAL.glassDark);
  }
  // auf dem Deck stehen schon welche
  for (const [x, z] of [[0.17, 0.12], [0.17, -0.12], [0.4, 0.1], [0.4, -0.1]]) b.xf([x, 0.7, z0 + z], [0, 1.57, 0], 1, () => stuehlchen(F, lod, x > 0.3 ? gruen : blau));
  // Tor in der Bordwand, davor ein Podest und die Rampe
  F.rbox(-0.3, 0.3, 0.03, 0.42, 0.42, 0.06, 0.02, PAL.timber);
  F.rbox(-0.3, 0.33, 0.045, 0.33, 0.35, 0.06, 0.01, tinte);
  F.rbox(-0.3, 0.28, 0.27, 0.42, 0.045, 0.44, 0.012, PAL.timber);
  for (const x of [-0.47, -0.13]) F.rod([x, 0, 0.44], [x, 0.3, 0.44], 0.026, PAL.timber, stab);
  const [xa, ya, xe, ye] = [0.52, 0.012, -0.1, 0.318];
  const neig = Math.atan2(ye - ya, xa - xe);
  F.quad([xa, ya, 0.49], [xa, ya, 0.07], [xe, ye, 0.07], [xe, ye, 0.49], PAL.haze, { beide: true });
  for (const z of [0.07, 0.49]) F.rod([xa, ya + 0.01, z], [xe, ye + 0.01, z], 0.022, PAL.timber, stab);
  for (let i = 1; i < (lod ? 4 : 8); i++) {
    const t = i / (lod ? 4 : 8);
    F.rod([xa + (xe - xa) * t, ya + (ye - ya) * t + 0.006, 0.08], [xa + (xe - xa) * t, ya + (ye - ya) * t + 0.006, 0.48], 0.012, PAL.timber, { seg: 4, caps: true });
  }
  // Paar für Paar, das letzte wartet unten
  for (const z of [0.17, 0.38]) {
    b.xf([-0.29, 0.324, z], [0, -2.4, 0], 0.95, () => stuehlchen(F, lod, senf));
    b.xf([xa + (xe - xa) * 0.5, ya + (ye - ya) * 0.5 + 0.004, z], [0, 0, -neig], 0.95, () => b.xf([0, 0, 0], [0, -1.5708, 0], 1, () => stuehlchen(F, lod, rot)));
    b.xf([0.7, 0, z], [0, -1.5708, 0], 0.95, () => stuehlchen(F, lod, lila));
  }
  return { w: 1.66, d: 1.2, h: 1.28, fleck: [1.6, 1.1] };
}

// Barcelona. Links die eigene Melone, rechts der Nachbartisch mit den Schalen.
function melonendieb(b) {
  const { F, lod } = b;
  const seg = lod ? 12 : 24;
  const tisch = (x, z, farbe) => {
    F.lathe(x, 0, z, [[0.25, 0], [0.24, 0.035], [0.045, 0.07], [0.032, 0.12], [0.032, 0.6]], tinte, { seg: lod ? 8 : 14 });
    F.cyl(x, 0.6, z, 0.385, 0.395, 0.045, farbe, { seg });
    F.disc(x, 0.6455, z, 0.35, PAL.chalk, { up: true, seg });
  };
  // Schnitz in der Ebene z: rotes Fleisch, weißer Rand, grüne Schale; Radius r
  const schnitz = (r, dick, biss) => {
    const n = lod ? 6 : 14;
    const bogen = (q, a0, a1) => Array.from({ length: n + 1 }, (_, i) => { const w = a0 + ((a1 - a0) * i) / n; return [q * Math.cos(w), q * Math.sin(w)]; });
    const [a, z] = [Math.PI, Math.PI * 2];
    F.extrude([...bogen(r, a, z), ...bogen(r * 0.86, z, a)], -dick / 2, dick / 2, PAL.fir);
    F.extrude([...bogen(r * 0.86, a, z), ...bogen(r * 0.78, z, a)], -dick / 2 + 0.002, dick / 2 - 0.002, PAL.chalk);
    if (biss) {
      // bis auf einen Rest abgenagt
      F.extrude([...bogen(r * 0.78, a, z), ...bogen(r * 0.62, z, a)], -dick / 2 + 0.004, dick / 2 - 0.004, rot);
      return;
    }
    F.extrude(bogen(r * 0.78, a, z), -dick / 2 + 0.004, dick / 2 - 0.004, rot);
    if (!lod) for (const [u, v] of [[-0.45, -0.18], [-0.2, -0.38], [0.05, -0.2], [0.26, -0.42], [0.48, -0.16]]) for (const s of [-1, 1]) F.ball(u * r, v * r, s * (dick / 2 - 0.002), 0.012, tinte, { ...klein, sy: 1.5, sz: 0.5 });
  };
  tisch(-0.42, 0, rot);
  tisch(0.44, 0.04, blau);
  // links: die halbe Melone und das letzte Stück
  b.xf([-0.5, 0.65, -0.1], [0, 0.15, 0], 1.2, () => {
    b.xf([0, 0.235, 0], [1.25, 0, 0], 1, () => {
      F.lathe(0, -0.235, 0, [[0, 0], [0.12, 0.03], [0.2, 0.11], [0.235, 0.235], [0.225, 0.24], [0.2, 0.24]], [PAL.fir, PAL.signGreen, PAL.fir, PAL.fir, PAL.chalk], { seg: lod ? 10 : 20, top: false });
      F.disc(0, 0.006, 0, 0.205, rot, { up: true, seg: lod ? 10 : 20 });
      if (!lod) for (let i = 0; i < 12; i++) F.ball((i % 2 ? 0.13 : 0.075) * Math.sin(i * 0.5236), 0.008, (i % 2 ? 0.13 : 0.075) * Math.cos(i * 0.5236), 0.013, tinte, { ...klein, sy: 0.5 });
    });
  });
  F.cyl(-0.29, 0.647, 0.17, 0.15, 0.17, 0.018, weiss, { seg: lod ? 9 : 18 });
  b.xf([-0.29, 0.86, 0.17], [0, 0.25, 0], 1, () => schnitz(0.2, 0.07));
  // rechts: der Teller voller Schalen
  F.cyl(0.44, 0.647, 0.04, 0.27, 0.3, 0.02, weiss, { seg: lod ? 9 : 18 });
  for (const [x, y, z, w, k] of [[0.33, 0.845, -0.06, 0.5, 0.05], [0.54, 0.855, -0.05, -0.4, -0.06], [0.4, 0.862, 0.1, 0.15, 0.1], [0.56, 0.85, 0.12, 0.9, -0.12], [0.45, 1.0, -0.02, 0.1, 0.16]]) b.xf([x, y, z], [0, w, k], 1, () => schnitz(0.18, 0.055, true));
  F.ball(0.44, 0.69, 0.03, 0.1, PAL.chalk, { ...rund, sx: 1.6, sy: 0.4 });
  return { w: 1.68, d: 0.9, h: 1.22, fleck: [1.6, 0.9] };
}

// Eine Garnele hängt über den Rand: Ursprung am Rand, außen (+z) der Schwanz, innen der Kopf
function garnele(F, lod) {
  const bahn = [[0, -0.27, 0.115], [0, -0.17, 0.19], [0, -0.03, 0.2], [0, 0.09, 0.12], [0, 0.12, -0.01], [0, 0.06, -0.12], [0, -0.03, -0.16]];
  const dick = (t) => 0.032 + 0.046 * Math.sin(Math.min(1, t * 1.25) * 1.9);
  rohr(F, lod ? bahn.filter((_, i) => i % 2 === 0) : bahn, dick, PAL.wall[2], lod ? 5 : 8);
  // helle Ringe auf dem Panzer
  if (!lod) for (let i = 1; i < 5; i++) {
    const [p, q] = [bahn[i], bahn[i + 1]];
    const m = p.map((v, k) => (v + q[k]) / 2);
    const n = p.map((v, k) => m[k] + (v - m[k]) * 0.2);
    F.rod(m, n, dick((i + 0.5) / 6) * 1.1, PAL.orange, { seg: 8, caps: true });
  }
  // Schwanzfächer
  for (const s of [-1, 0, 1]) F.tri([0, -0.25, 0.118], [s * 0.06 - 0.035, -0.375, 0.075 + Math.abs(s) * 0.01], [s * 0.06 + 0.035, -0.375, 0.075 + Math.abs(s) * 0.01], PAL.orange, { beide: true });
}

// Kissimmee. Ein Cocktail aus Garnelen, und im Glas steckt ein Strohhalm.
function garnelencocktail(b) {
  const { F, lod } = b;
  const seg = lod ? 10 : 24;
  // Glas: Fuß, Stiel, bauchiger Kelch
  F.lathe(0, 0, 0, [[0.4, 0], [0.41, 0.03], [0.16, 0.08], [0.055, 0.15], [0.05, 0.3], [0.1, 0.36], [0.26, 0.45], [0.38, 0.6], [0.41, 0.76], [0.44, 0.98], [0.46, 1.0], [0.42, 1.0], [0.4, 0.9]], PAL.skyHorizon, { seg, top: false });
  F.lathe(0, 0.5, 0, [[0.332, 0], [0.402, 0.12], [0.424, 0.26], [0.433, 0.33]], rot, { seg, top: false });
  F.disc(0, 0.93, 0, 0.415, rot, { up: true, seg });
  // Salatblätter und ein Zitronenschnitz
  for (let i = 0; i < (lod ? 3 : 5); i++) {
    const w = i * (lod ? 2.1 : 1.2566) + 0.5;
    F.ball(0.2 * Math.sin(w), 0.95, 0.2 * Math.cos(w), 0.13, PAL.crown[3], { ...klein, sy: 0.7 });
  }
  const n = 6;
  for (let i = 0; i < n; i++) {
    const w = (i / n) * 6.2832 + 0.26;
    b.xf([0.44 * Math.sin(w), 0.995, 0.44 * Math.cos(w)], [0, w, 0], 1, () => garnele(F, lod));
  }
  b.xf([-0.12, 1.08, 0.06], [-0.35, 0.25, 0.2], 1, () => {
    F.rod([0, 0, -0.025], [0, 0, 0.025], 0.17, PAL.signYellow, { seg: lod ? 8 : 18, caps: true });
    if (lod) return;
    F.disc(0, 0, 0.031, 0.142, weiss, { seg: 18 });
    for (let i = 0; i < 6; i++) {
      const w = i * 1.0472;
      F.tri([0.018 * Math.sin(w), 0.018 * Math.cos(w), 0.038], [0.125 * Math.sin(w + 0.44), 0.125 * Math.cos(w + 0.44), 0.038], [0.125 * Math.sin(w - 0.44), 0.125 * Math.cos(w - 0.44), 0.038], PAL.gold);
    }
  });
  // der Strohhalm, rot und weiß geringelt, mit Knick
  const [p, q, k] = [[0.1, 0.9, -0.06], [0.2, 1.56, -0.12], [0.48, 1.72, 0.0]];
  const st = lod ? 5 : 9;
  const auf = (a, c, t) => a.map((v, i) => v + (c[i] - v) * t);
  for (let i = 0; i < st; i++) F.rod(auf(p, q, i / st), auf(p, q, (i + 1) / st), 0.042, i % 2 ? rot : weiss, { seg: lod ? 6 : 10, caps: i === 0 });
  F.ball(...q, 0.045, weiss, { ...rund });
  for (let i = 0; i < 4; i++) F.rod(auf(q, k, i / 4), auf(q, k, (i + 1) / 4), 0.042, i % 2 ? weiss : rot, { seg: lod ? 6 : 10, caps: i === 3 });
  return { w: 1.38, d: 1.38, h: 1.78, fleck: [1.1, 1.1] };
}

// Lake Buena Vista. Das Axolotl ist zu gut gestopft, das Kleid geht nicht mehr zu.
function axolotl(b) {
  const { F, lod } = b;
  const [voll, halb] = lod ? [mittel, klein] : [rund, mittel];
  const seg = lod ? 12 : 26;
  const [haut, hell, kiemen] = [PAL.blossom[0], PAL.wall[1], PAL.roeschen[1]];
  const x = -0.1;
  b.organisch(() => {
    F.ball(x, 0.42, 0, 0.42, haut, { ws: lod ? 8 : 10, hs: lod ? 5 : 6, sy: 0.98, sz: 0.9 });
    F.ball(x, 0.4, 0.15, 0.29, hell, { ...voll, sy: 1.02, sz: 0.92 });
    // breiter flacher Kopf
    F.ball(x, 0.98, 0.04, 0.34, haut, { ws: lod ? 8 : 10, hs: lod ? 5 : 6, sx: 1.18, sy: 0.82, sz: 0.9 });
    for (const s of [-1, 1]) {
      F.ball(x + s * 0.2, 0.095, 0.3, 0.13, haut, { ...voll, sy: 0.72, sz: 1.2 });
      F.rod([x + s * 0.33, 0.62, 0.08], [x + s * 0.54, 0.74, 0.17], 0.085, haut, { r1: 0.07, seg: lod ? 6 : 10, caps: true });
      F.ball(x + s * 0.55, 0.745, 0.175, 0.075, haut, voll);
      auge(F, lod, x + s * 0.235, 1.03, 0.29, 0.036);
      F.ball(x + s * 0.29, 0.945, 0.265, 0.045, kiemen, { ...klein, sy: 0.7, sz: 0.4 });
      // drei Kiemenäste je Seite
      for (const [w, l] of [[0.25, 0.24], [0.72, 0.28], [1.2, 0.24]]) {
        const a = [x + s * (0.27 + 0.07 * Math.sin(w)), 1.0 + 0.17 * Math.cos(w) , -0.02];
        const e = [a[0] + s * l * Math.sin(w), a[1] + l * Math.cos(w), -0.07];
        F.rod(a, e, 0.045, kiemen, { r1: 0.022, seg: 5, caps: true });
        F.ball(...e, 0.03, kiemen, klein);
        for (let i = 1; i < (lod ? 2 : 3); i++) for (const k of [-1, 1]) {
          const t = lod ? 0.6 : 0.1 + i * 0.35;
          const m = a.map((q, j) => q + (e[j] - q) * t);
          F.rod(m, [m[0] + s * 0.07 * Math.sin(w + k * 0.9), m[1] + 0.07 * Math.cos(w + k * 0.9), m[2] + 0.01], 0.02, rosaTief, { r1: 0.012, seg: 4, caps: true });
        }
      }
    }
  }, FIGUR);
  // breites Lächeln
  rohr(F, [[x - 0.15, 0.94, 0.33], [x - 0.08, 0.9, 0.348], [x, 0.888, 0.35], [x + 0.08, 0.9, 0.348], [x + 0.15, 0.94, 0.33]], 0.011, tinte, 5);
  // das Kleid klafft vorn auf, eine Schnur hält es gerade noch
  const auf = 0.62;
  const o = { a0: auf, a1: Math.PI * 2 - auf, seg, sz: 0.92, top: false };
  F.lathe(x, 0.22, 0, [[0.56, 0], [0.5, 0.05], [0.455, 0.17], [0.445, 0.27], [0.4, 0.42], [0.335, 0.5]], [lila, lila, lila, lila, lila], o);
  F.lathe(x, 0.22, 0, [[0.325, 0.5], [0.435, 0.27], [0.49, 0.05], [0.55, 0]], lila, o);
  const rand = (s, q, y) => [x + s * q * Math.sin(auf), y, 0.92 * q * Math.cos(auf)];
  const stufen = [[0.555, 0.225], [0.495, 0.27], [0.45, 0.39], [0.44, 0.49], [0.395, 0.64], [0.33, 0.72]];
  for (const s of [-1, 1]) for (let i = 1; i < stufen.length; i++) F.rod(rand(s, ...stufen[i - 1]), rand(s, ...stufen[i]), 0.018, weiss, { seg: 5, caps: true });
  const loch = stufen.slice(1);
  for (let i = 0; i + 1 < loch.length; i++) for (const s of [-1, 1]) {
    const [a, c] = [rand(s, loch[i][0], loch[i][1]), rand(-s, loch[i + 1][0], loch[i + 1][1])];
    const m = [x + s * 0.004, (a[1] + c[1]) / 2, Math.max(a[2], c[2]) + 0.045 + (s > 0 ? 0.032 : 0)];
    F.rod(a, m, 0.011, senf, { seg: 4, caps: true });
    F.rod(m, c, 0.011, senf, { seg: 4, caps: true });
  }
  for (let i = 0; i < (lod ? 5 : 10); i++) {
    const w = auf + 0.1 + ((Math.PI * 2 - auf * 2 - 0.2) * i) / (lod ? 4 : 9);
    F.ball(x + 0.555 * Math.sin(w), 0.225, 0.51 * Math.cos(w), 0.052, weiss, klein);
  }
  // Füllwatte, eine Nadel mit Faden steckt im Nadelkissen
  for (const [u, z, r] of [[0.53, 0.38, 0.1], [0.65, 0.42, 0.085], [0.58, 0.49, 0.07]]) F.ball(u, r, z, r, weiss, halb);
  F.ball(0.6, 0.0915, -0.12, 0.14, rot, { ...voll, sy: 0.65 });
  F.rod([0.6, 0.14, -0.12], [0.7, 0.72, -0.2], 0.013, chrom, { r1: 0.02, seg: 5, caps: true });
  rohr(F, [[0.7, 0.69, -0.2], [0.75, 0.42, -0.04], [0.69, 0.05, 0.13], [0.56, 0.016, 0.2]], 0.01, senf, 3);
  return { w: 1.54, d: 1.14, h: 1.46, fleck: [1.5, 1.1] };
}

// Valencia. Ein Hufeisenmagnet, und alle Souvenirs hängen schon dran.
function magneto(b) {
  const { F, lod } = b;
  const seg = lod ? 7 : 12;
  F.rbox(0, 0, 0, 1.36, 0.1, 0.62, 0.03, PAL.walnut);
  // Magnet: zwei Schenkel und der Bogen, Polschuhe blank
  const dick = 0.15;
  const bogen = [];
  for (let i = 0; i <= (lod ? 6 : 12); i++) { const w = (i / (lod ? 6 : 12)) * Math.PI; bogen.push([0.44 * Math.cos(w), 0.96 + 0.44 * Math.sin(w), 0]); }
  rohr(F, [[0.44, 0.3, 0], ...bogen, [-0.44, 0.3, 0]], dick, rot, seg);
  for (const s of [-1, 1]) F.cyl(s * 0.44, 0.09, 0, 0.165, 0.165, 0.26, chrom, { seg });
  const m = (x, y, w, fn) => b.xf([x, y, dick + 0.012], [0, 0, w], 1, fn);
  // Orange
  m(-0.44, 0.86, 0.1, () => {
    F.rod([0, 0, -0.02], [0, 0, 0.03], 0.15, PAL.orange, { seg: lod ? 9 : 18, caps: true });
    F.disc(0, 0, 0.036, 0.128, PAL.wall[1], { seg: lod ? 9 : 18 });
    for (let i = 0; i < 6; i++) {
      const w = i * 1.0472;
      F.tri([0.018 * Math.sin(w), 0.018 * Math.cos(w), 0.045], [0.112 * Math.sin(w + 0.44), 0.112 * Math.cos(w + 0.44), 0.045], [0.112 * Math.sin(w - 0.44), 0.112 * Math.cos(w - 0.44), 0.045], PAL.orange);
    }
  });
  // Paella mit Garnelen
  m(0.44, 0.82, -0.12, () => {
    F.rod([0, 0, -0.02], [0, 0, 0.035], 0.17, tinte, { seg: lod ? 9 : 18, caps: true });
    F.disc(0, 0, 0.042, 0.145, PAL.signYellow, { seg: lod ? 9 : 18 });
    for (const s of [-1, 1]) rohr(F, [[s * 0.15, 0.05, 0.02], [s * 0.225, 0.035, 0.02], [s * 0.225, -0.035, 0.02], [s * 0.15, -0.05, 0.02]], 0.014, tinte, 4);
    for (const [u, v, w] of [[-0.05, 0.05, 0.4], [0.06, 0.02, 2.4], [-0.02, -0.07, 4.4]]) rohr(F, [0, 1, 2, 3, 4].map((i) => [u + 0.036 * Math.cos(w + i * 0.8), v + 0.036 * Math.sin(w + i * 0.8), 0.05]), (t) => 0.02 - 0.009 * t, PAL.orange, 5);
    if (!lod) for (const [u, v] of [[0.0, 0.1], [0.1, -0.05], [-0.1, -0.03], [0.02, -0.01]]) F.ball(u, v, 0.044, 0.016, gruen, { ...klein, sz: 0.6 });
  });
  // Fächer
  b.xf([-0.29, 1.27, dick + 0.004], [0, 0, 0.5], 1, () => {
    const k = lod ? 4 : 8;
    const p = (i, r, z) => { const w = -1.1 + (2.2 * i) / k; return [r * Math.sin(w), r * Math.cos(w) - 0.06, z]; };
    for (let i = 0; i < k; i++) {
      vier(F, p(i, 0.09, 0.02), p(i + 1, 0.09, 0.02), p(i + 1, 0.25, i % 2 ? 0.02 : 0.045), p(i, 0.25, i % 2 ? 0.045 : 0.02), i % 2 ? lila : PAL.lavendel[0]);
      F.rod([0, -0.06, 0.02], p(i, 0.1, 0.022), 0.007, hellholz, { seg: 4, caps: true });
    }
    F.rod([0, -0.06, 0.02], p(k, 0.1, 0.022), 0.007, hellholz, { seg: 4, caps: true });
    F.ball(0, -0.06, 0.02, 0.02, PAL.gold, klein);
  });
  // Sonne
  m(0.24, 1.33, 0.2, () => {
    F.rod([0, 0, -0.02], [0, 0, 0.03], 0.085, PAL.signYellow, { seg: lod ? 8 : 14, caps: true });
    for (let i = 0; i < 8; i++) { const w = i * 0.7854; F.rod([0.09 * Math.sin(w), 0.09 * Math.cos(w), 0.005], [0.145 * Math.sin(w), 0.145 * Math.cos(w), 0.005], 0.022, PAL.orange, { r1: 0.004, seg: 4, caps: true }); }
    if (!lod) for (const s of [-1, 1]) F.ball(s * 0.03, 0.02, 0.031, 0.01, tinte, klein);
    if (!lod) rohr(F, [[-0.035, -0.02, 0.032], [0, -0.038, 0.032], [0.035, -0.02, 0.032]], 0.006, tinte, 4);
  });
  // Segelboot, das noch angezogen wird, steht auf dem Sockel zwischen den Polen
  F.extrude([[-0.16, 0.2], [0.16, 0.2], [0.11, 0.1], [-0.11, 0.1]], -0.03, 0.03, blau);
  F.rod([0, 0.18, 0], [0, 0.55, 0], 0.012, holz, stab);
  F.tri([0.014, 0.53, 0], [0.014, 0.24, 0], [0.16, 0.24, 0], weiss, { beide: true });
  F.tri([-0.014, 0.49, 0], [-0.014, 0.24, 0], [-0.12, 0.24, 0], senf, { beide: true });
  return { w: 1.4, d: 0.64, h: 1.58, fleck: [1.3, 0.6] };
}

// Monterrey. An diesem Birnenbaum wachsen Glühbirnen.
function birnenbaum(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.27, 0], [0.36, 0.3], [0.4, 0.31], [0.4, 0.38], [0.35, 0.38], [0.34, 0.32]], [PAL.rust, PAL.roof[0], PAL.rust, PAL.rust, PAL.rust], { seg: lod ? 10 : 20, top: false, bottom: true });
  F.disc(0, 0.33, 0, 0.35, PAL.earth, { up: true, seg: lod ? 10 : 20 });
  b.organisch(() => {
    F.rod([0, 0.3, 0], [0.02, 0.72, 0], 0.085, holz, { r1: 0.06, seg: 7 });
    F.rod([0.02, 0.7, 0], [0.03, 1.2, -0.02], 0.06, holz, { r1: 0.03, seg: 6, caps: true });
    for (const [q, z] of [[-0.42, 0.06], [0.44, 0.08], [0.1, 0.36]]) F.rod([0.02, 0.76, 0], [q, 1.06, z], 0.036, holz, { r1: 0.02, seg: 5, caps: true });
    for (const [x, y, z, r, k] of [[0, 1.5, -0.04, 0.32, 1], [-0.38, 1.26, -0.02, 0.28, 0], [0.4, 1.28, 0, 0.28, 2], [0.06, 1.24, 0.24, 0.26, 1], [0.02, 1.2, -0.3, 0.27, 0]]) F.ball(x, y, z, r, PAL.crown[k], { ws: 9, hs: 6, sy: 0.85, laub: true });
  }, FIGUR);
  // Birnen: Fassung am Stiel, der Kolben leuchtet
  const birne = (x, y, z, g = 1) => {
    F.rod([x, y + 0.27 * g, z], [x, y + 0.4 * g, z], 0.012, PAL.timber, stab);
    F.cyl(x, y + 0.175 * g, z, 0.045 * g, 0.04 * g, 0.09 * g, PAL.brass, { seg: lod ? 6 : 10 });
    if (!lod) for (const h of [0.195, 0.23]) F.lathe(x, y + h * g, z, [[0.044 * g, 0], [0.052 * g, 0.009 * g], [0.044 * g, 0.018 * g]], PAL.brass, { seg: 10, top: false });
    L.lathe(x, y - 0.01 * g, z, [[0.035 * g, 0], [0.075 * g, 0.018 * g], [0.102 * g, 0.055 * g], [0.108 * g, 0.09 * g], [0.095 * g, 0.13 * g], [0.06 * g, 0.165 * g], [0.044 * g, 0.19 * g]], PAL.signYellow, { seg: lod ? 7 : 18, bottom: true, flat: true, k: 0.92 });
    // der Glühdraht als Zeichen im Kolben
    if (!lod) for (const s of [-1, 1]) F.rod([x + s * 0.03 * g, y + 0.14 * g, z + 0.088 * g], [x - s * 0.012 * g, y + 0.075 * g, z + 0.11 * g], 0.006, PAL.kuerbis[0], { seg: 4, caps: true });
  };
  birne(-0.5, 0.75, 0.12, 1.15);
  birne(-0.2, 0.7, 0.3, 1.2);
  birne(0.24, 0.72, 0.36, 1.2);
  birne(0.55, 0.78, 0.12, 1.15);
  birne(-0.3, 0.76, -0.26, 1.1);
  birne(0.36, 0.76, -0.24, 1.1);
  return { w: 1.36, d: 1.14, h: 1.78, fleck: [1.2, 1.1] };
}

// Vancouver. Vier alte Häuschen halten zwischen den Hochhäusern die Stellung.
function vierhaeuser(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.6, 0.07, 1.0, 0.02, PAL.granite);
  F.rbox(0, 0.06, 0.22, 1.5, 0.03, 0.5, 0.01, PAL.grass[1]);
  // Hochhäuser dahinter und an den Seiten, Fenster als Bänder
  const hochhaus = (x, z, w, d, h, farbe) => {
    F.rbox(x, 0.06, z, w, h, d, 0.015, farbe);
    F.rbox(x, 0.06 + h - 0.005, z, w * 0.55, 0.05, d * 0.5, 0.01, PAL.darkMetal);
    const n = Math.round(h / (lod ? 0.36 : 0.14));
    for (let i = 0; i < n - 1; i++) {
      const y = 0.06 + ((i + 0.6) * h) / n;
      F.box(x, y, z, w + 0.012, (h / n) * 0.55, d - 0.05, i % 5 === 2 && !lod ? PAL.glass : PAL.glassDark);
      F.box(x, y + 0.002, z, w - 0.05, (h / n) * 0.54, d + 0.012, i % 5 === 2 && !lod ? PAL.glass : PAL.glassDark);
    }
    if (!lod) for (const [i, u] of [[1, -0.25], [3, 0.2], [4, -0.1], [6, 0.28]]) if (i < n - 1) L.box(x + u * w, 0.06 + ((i + 0.6) * h) / n + 0.015, z + d / 2 + 0.008, w * 0.14, (h / n) * 0.36, 0.006, PAL.signYellow, schein);
  };
  hochhaus(-0.6, -0.3, 0.32, 0.34, 1.5, PAL.steel);
  hochhaus(-0.2, -0.34, 0.36, 0.26, 1.72, PAL.chalk);
  hochhaus(0.21, -0.34, 0.34, 0.26, 1.38, PAL.skyHorizon);
  hochhaus(0.61, -0.3, 0.32, 0.34, 1.62, PAL.wall[0]);
  // vier Häuschen
  for (const [x, wand, dach, tuer] of [[-0.57, PAL.wall[2], PAL.roof[1], gruen], [-0.19, PAL.signYellow, PAL.roof[0], blau], [0.19, PAL.skyTop, PAL.rust, rot], [0.57, PAL.blossom[0], PAL.walnut, PAL.door[2]]]) {
    F.rbox(x, 0.08, 0.14, 0.31, 0.26, 0.3, 0.01, wand);
    F.extrude([[x - 0.155, 0.335], [x + 0.155, 0.335], [x, 0.5]], 0.0, 0.284, wand);
    // Dach mit Überstand
    for (const s of [-1, 1]) vier(F, [x + s * 0.2, 0.298, -0.03], [x + s * 0.2, 0.298, 0.33], [x, 0.522, 0.33], [x, 0.522, -0.03], dach);
    for (const s of [-1, 1]) F.rod([x + s * 0.2, 0.296, 0.328], [x, 0.52, 0.328], 0.013, weiss, { seg: 4, caps: true });
    F.box(x + 0.09, 0.4, 0.05, 0.05, 0.16, 0.05, PAL.brick);
    F.rbox(x - 0.07, 0.085, 0.285, 0.075, 0.16, 0.02, 0.005, tuer);
    F.rbox(x + 0.065, 0.16, 0.285, 0.1, 0.1, 0.018, 0.005, weiss);
    L.box(x + 0.065, 0.173, 0.297, 0.074, 0.074, 0.006, PAL.signYellow, schein);
    F.rod([x, 0.4, 0.282], [x, 0.4, 0.292], 0.03, weiss, { seg: 8, caps: true });
    F.box(x - 0.07, 0.075, 0.36, 0.07, 0.02, 0.2, PAL.sidewalk);
  }
  // Gartenzaun
  for (let i = 0; i < (lod ? 0 : 21); i++) {
    const x = -0.75 + (1.5 * i) / 20;
    if ([-0.64, -0.26, 0.12, 0.5].some((t) => Math.abs(x - t) < 0.05)) continue;
    F.box(x, 0.07, 0.455, 0.034, 0.1, 0.014, weiss);
  }
  F.box(0, 0.115, 0.443, 1.52, 0.018, 0.012, weiss);
  return { w: 1.62, d: 1.02, h: 1.86, fleck: [1.6, 1.0] };
}

// The Colony. Wozu werfen? Für die Hundebälle gibt es eine Kanone.
function ballkanone(b) {
  const { F, lod } = b;
  const seg = lod ? 9 : 18;
  const ball = (x, y, z, r = 0.075) => {
    F.ball(x, y, z, r, PAL.field[2], { ...(lod ? klein : rund), laub: false });
    // die weiße Naht, zur Schauseite hin
    const p = (i) => { const w = -1.2 + i * 0.6; return [x + r * (0.62 - 0.42 * Math.cos(w)), y + r * 0.72 * Math.sin(w), z + r * (0.6 + 0.2 * Math.cos(w))]; };
    if (!lod) for (let i = 0; i < 4; i++) F.rod(p(i), p(i + 1), r * 0.12, weiss, { seg: 4, caps: true });
  };
  // Kanone auf zwei Speichenrädern, sie zeigt nach rechts oben
  const kx = -0.38;
  for (const s of [-1, 1]) {
    const z = s * 0.27;
    ring(F, kx, 0.285, z, 0.25, 0.035, holz, lod ? 8 : 20);
    for (let i = 0; i < (lod ? 4 : 6); i++) { const w = i * (lod ? 1.5708 : 1.0472); F.rod([kx, 0.285, z], [kx + 0.24 * Math.cos(w), 0.285 + 0.24 * Math.sin(w), z], 0.018, hellholz, { seg: 4 }); }
    F.rod([kx, 0.285, z - 0.03], [kx, 0.285, z + 0.03], 0.05, PAL.brass, { seg: 8, caps: true });
    F.extrude([[kx - 0.14, 0.26], [kx + 0.16, 0.26], [kx + 0.1, 0.56], [kx - 0.06, 0.56]], z * 0.72 - 0.02, z * 0.72 + 0.02, PAL.darkMetal);
  }
  F.rod([kx, 0.285, -0.285], [kx, 0.285, 0.285], 0.026, PAL.darkMetal, stab);
  F.rod([kx - 0.02, 0.27, 0], [kx - 0.32, 0.05, 0], 0.045, holz, stab);
  b.xf([kx + 0.02, 0.53, 0], [0, 0, -0.95], 1, () => {
    F.lathe(0, -0.3, 0, [[0.04, 0], [0.15, 0.04], [0.185, 0.14], [0.17, 0.3], [0.15, 0.72], [0.18, 0.75], [0.18, 0.82], [0.125, 0.82], [0.115, 0.68]], [rot, rot, rot, rot, senf, senf, senf, tinte], { seg, top: true, bottom: true });
    F.ball(0, -0.33, 0, 0.05, senf, klein);
    F.lathe(0, 0.02, 0, [[0.172, 0], [0.19, 0.02], [0.19, 0.06], [0.165, 0.08]], senf, { seg, top: false });
    ball(0, 0.53, 0, 0.105);
  });
  // Trichter mit Nachschub
  F.lathe(kx - 0.06, 0.66, 0, [[0.06, 0], [0.06, 0.1], [0.23, 0.3], [0.24, 0.33], [0.21, 0.33], [0.08, 0.16]], [chrom, chrom, blau, blau, blau], { seg, top: false });
  F.disc(kx - 0.06, 0.92, 0, 0.17, PAL.marine, { up: true, seg });
  for (const [u, y, z] of [[-0.09, 0.985, 0.05], [0.07, 0.985, 0.08], [0.08, 0.985, -0.08], [-0.07, 0.985, -0.09], [0, 1.07, 0.0]]) ball(kx - 0.06 + u, y, z);
  // der Hund wartet, einen Ball hat er schon im Maul
  b.xf([0.5, 0, 0.12], [0, -0.42, 0], 1.12, () => {
    const [fell, hell, ohrf] = [PAL.hay, weiss, PAL.walnut];
    b.organisch(() => {
      F.ball(0, 0.19, -0.08, 0.175, fell, { ...rund, sy: 1.05, sz: 1.1 });
      F.ball(0, 0.32, 0.02, 0.135, fell, { ...rund, sy: 1.25 });
      F.ball(0, 0.285, 0.075, 0.1, hell, { ...rund, sy: 1.4 });
      F.ball(0, 0.57, 0.07, 0.165, fell, { ...rund, sx: 1.08, sy: 0.95 });
      F.ball(0, 0.515, 0.2, 0.09, hell, { ...rund, sy: 0.8, sz: 1.05 });
      F.ball(0, 0.555, 0.288, 0.034, tinte, { ...klein, sx: 1.3, sy: 0.85 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.125, 0.09, 0.0, 0.09, fell, { ...rund, sz: 1.35 });
        F.rod([s * 0.075, 0.3, 0.09], [s * 0.08, 0.05, 0.15], 0.044, fell, { seg: 6, caps: true });
        F.ball(s * 0.08, 0.0395, 0.175, 0.052, hell, { ...klein, sy: 0.75, sz: 1.25 });
        F.ball(s * 0.175, 0.52, 0.05, 0.07, ohrf, { ...rund, sx: 0.5, sy: 1.65 });
        auge(F, lod, s * 0.072, 0.605, 0.215, 0.026);
      }
      rohr(F, [[0, 0.12, -0.24], [0.1, 0.18, -0.32], [0.14, 0.3, -0.33], [0.1, 0.38, -0.3]], (t) => 0.036 - 0.014 * t, fell, 6);
    }, FIGUR);
    ball(0, 0.44, 0.24, 0.07);
    F.lathe(0, 0.42, 0.02, [[0.13, 0], [0.145, 0.02], [0.13, 0.04]], rot, { seg: lod ? 7 : 12 });
  });
  ball(0.12, 0.075, 0.42);
  ball(0.74, 0.075, -0.3);
  return { w: 1.66, d: 1.02, h: 1.16, fleck: [1.6, 1.0] };
}

// Bilbao. Schachtel wie vom Konditor, in den Förmchen liegt Salami.
function salamischachtel(b) {
  const { F, lod } = b;
  F.rbox(0, 0, -0.06, 1.3, 0.42, 0.7, 0.03, hellholz);
  if (!lod) for (const y of [0.05, 0.17, 0.29]) F.rbox(0, y, 0.285, 1.24, 0.1, 0.03, 0.01, holz);
  F.rbox(0, 0.41, -0.06, 1.37, 0.035, 0.79, 0.012, weiss);
  for (let i = 0; i < 7; i++) if (i % 2 === 0) F.rbox(-0.6 + i * 0.2, 0.395, -0.06, 0.2, 0.056, 0.816, 0.01, rot);
  const scheibe = (x, y, z, r, k) => {
    // Salamischeibe mit Rand und Fettpunkten, liegt in der xz-Ebene
    F.lathe(x, y, z, [[r, 0], [r, 0.02]], PAL.brick, { seg: lod ? 7 : 14, bottom: !lod });
    F.disc(x, y + 0.026, z, r * 0.88, PAL.wall[2], { up: true, seg: lod ? 7 : 14 });
    if (!lod) for (let i = 0; i < 5; i++) { const w = i * 1.26 + k; F.disc(x + r * 0.52 * Math.cos(w), y + 0.032, z + r * 0.52 * Math.sin(w), r * 0.13, PAL.chalk, { up: true, seg: 5 }); }
  };
  b.xf([0, 0.52, 0.02], [0.52, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 1.12, 0.13, 0.66, 0.02, PAL.walnut);
    F.rbox(0, 0.1, 0, 1.04, 0.036, 0.58, 0.01, PAL.timber);
    for (let i = 0; i < 8; i++) {
      const [x, z] = [-0.375 + (i % 4) * 0.25, i < 4 ? -0.135 : 0.14];
      // gefälteltes Papierförmchen
      const n = lod ? 8 : 18;
      const p = (k, r, y) => { const w = (k / n) * 6.2832; return [x + r * Math.cos(w), y, z + r * Math.sin(w)]; };
      for (let k = 0; k < n; k++) vier(F, p(k, k % 2 ? 0.092 : 0.082, 0.135), p(k + 1, k % 2 ? 0.082 : 0.092, 0.135), p(k + 1, k % 2 ? 0.108 : 0.124, 0.2), p(k, k % 2 ? 0.124 : 0.108, 0.2), PAL.gold);
      b.xf([x, 0.15, z], [0.12 * ((i % 3) - 1), 0, 0.1 * ((i % 2) * 2 - 1)], 1, () => {
        scheibe(0, 0.0, 0, 0.09, i);
        if (!lod) scheibe(0.006, 0.03, 0.004, 0.086, i + 0.5);
        scheibe(-0.005, 0.06, -0.004, 0.08, i * 1.7);
      });
    }
  });
  // Deckel mit Schleife lehnt dahinter
  b.xf([0, 0.68, -0.34], [-0.2, 0, 0], 1, () => {
    F.rbox(0, 0, 0, 1.18, 0.72, 0.07, 0.02, PAL.walnut);
    F.rbox(0, 0.04, 0.03, 1.08, 0.64, 0.02, 0.006, PAL.wall[1]);
    F.rbox(0, 0, 0.036, 0.09, 0.722, 0.024, 0.004, rot);
    // Schleife
    for (const s of [-1, 1]) {
      F.ball(s * 0.1, 0.5, 0.065, 0.09, rot, { ...rund, sx: 1.2, sy: 0.75, sz: 0.4 });
      F.rod([0, 0.48, 0.055], [s * 0.13, 0.34, 0.055], 0.028, rot, { seg: 5, caps: true });
    }
    F.ball(0, 0.5, 0.07, 0.045, PAL.brick, { ...klein, sz: 0.7 });
  });
  F.rod([0, 0.42, -0.3], [0, 0.8, -0.4], 0.02, holz, stab);
  // davor eine ganze Salami, angeschnitten
  F.rod([-0.62, 0.083, 0.46], [0.12, 0.083, 0.5], 0.075, PAL.brick, { seg: lod ? 7 : 12 });
  F.ball(-0.62, 0.083, 0.46, 0.075, PAL.brick, rund);
  F.rod([0.115, 0.083, 0.4995], [0.122, 0.083, 0.5], 0.069, PAL.wall[2], { seg: lod ? 7 : 12, caps: true });
  if (!lod) for (const t of [0.12, 0.34, 0.56, 0.78]) F.rod([-0.62 + 0.74 * t, 0.083, 0.46 + 0.04 * t], [-0.608 + 0.74 * t, 0.083, 0.4607 + 0.04 * t], 0.081, weiss, { seg: 12, caps: true });
  rohr(F, [[-0.69, 0.08, 0.455], [-0.76, 0.1, 0.46], [-0.78, 0.04, 0.5], [-0.72, 0.012, 0.52]], 0.01, weiss, 4);
  return { w: 1.6, d: 1.16, h: 1.42, fleck: [1.5, 1.1] };
}

// Fredericksburg. Kein Foto, kein Hund, kein Klo: Das ist die deutsche Stadt.
function verbotstafel(b) {
  const { F, lod } = b;
  const seg = lod ? 12 : 26;
  // Fachwerkgiebel als Schildträger
  for (const s of [-1, 1]) F.rbox(s * 0.66, 0, 0, 0.12, 1.3, 0.12, 0.02, PAL.timber);
  F.rbox(0, 0.22, 0, 1.32, 1.08, 0.07, 0.01, PAL.chalk);
  for (const y of [0.2, 1.22]) F.rbox(0, y, 0, 1.44, 0.1, 0.11, 0.015, PAL.timber);
  F.extrude([[-0.7, 1.31], [0.7, 1.31], [0, 1.72]], -0.03, 0.03, PAL.chalk);
  for (const s of [-1, 1]) {
    F.rod([s * 0.6, 1.3, 0.035], [0, 1.67, 0.035], 0.032, PAL.timber, { seg: 4, caps: true });
    F.rod([s * 0.3, 1.31, 0.035], [0, 1.52, 0.035], 0.028, PAL.timber, { seg: 4, caps: true });
    vier(F, [s * 0.8, 1.25, -0.17], [s * 0.8, 1.25, 0.17], [0, 1.77, 0.17], [0, 1.77, -0.17], PAL.roof[0]);
    vier(F, [s * 0.8, 1.22, -0.17], [s * 0.8, 1.22, 0.17], [0, 1.74, 0.17], [0, 1.74, -0.17], PAL.timber);
    for (const z of [-0.17, 0.17]) vier(F, [s * 0.8, 1.22, z], [s * 0.8, 1.25, z], [0, 1.77, z], [0, 1.74, z], PAL.timber);
    F.rod([s * 0.6, 0.29, 0.04], [s * 0.24, 0.6, 0.04], 0.028, PAL.timber, { seg: 4, caps: true });
  }
  F.rod([0, 1.3, 0.035], [0, 1.68, 0.035], 0.03, PAL.timber, { seg: 4, caps: true });
  // drei Verbotsschilder
  const schild = (x, y, r, bild) => b.xf([x, y, 0.05], [0, 0, 0], r / 0.24, () => {
    F.rod([0, 0, 0], [0, 0, 0.03], 0.24, rot, { seg, caps: true });
    F.disc(0, 0, 0.036, 0.19, weiss, { seg });
    bild();
    b.xf([0, 0, 0.056], [0, 0, 0.7854], 1, () => F.box(0, -0.2, 0, 0.03, 0.4, 0.014, rot));
  });
  schild(-0.35, 0.93, 0.27, () => {
    F.rbox(0, -0.075, 0.042, 0.24, 0.15, 0.012, 0.004, tinte);
    F.rbox(0, 0.07, 0.042, 0.1, 0.035, 0.0125, 0.004, tinte);
    F.disc(0, 0, 0.0505, 0.056, weiss, { seg: lod ? 8 : 16 });
    F.disc(0, 0, 0.0525, 0.036, tinte, { seg: lod ? 8 : 16 });
  });
  schild(0.35, 0.93, 0.27, () => {
    // Hund von der Seite
    F.extrude([[-0.12, 0.03], [-0.145, 0.085], [-0.12, 0.09], [-0.1, 0.045], [0.03, 0.045], [0.055, 0.1], [0.075, 0.125], [0.085, 0.095], [0.14, 0.075], [0.138, 0.045], [0.09, 0.035], [0.07, -0.02], [0.075, -0.11], [0.045, -0.11], [0.04, -0.035], [-0.07, -0.035], [-0.08, -0.11], [-0.11, -0.11], [-0.105, -0.03]], 0.036, 0.048, tinte);
  });
  schild(0, 0.47, 0.25, () => {
    // Klo von der Seite: Spülkasten, Deckel, Schüssel
    F.rbox(-0.098, 0.004, 0.042, 0.062, 0.126, 0.012, 0.004, tinte);
    F.rbox(-0.098, 0.134, 0.042, 0.082, 0.02, 0.012, 0.004, tinte);
    F.rbox(0.03, 0.0, 0.042, 0.19, 0.022, 0.0125, 0.004, tinte);
    F.extrude([[-0.125, -0.008], [0.118, -0.008], [0.105, -0.05], [0.05, -0.085], [0.05, -0.122], [0.072, -0.138], [-0.09, -0.138], [-0.07, -0.122], [-0.07, -0.075]], 0.036, 0.048, tinte);
  });
  // Blumenkasten unter dem Schild
  F.rbox(0, 0.0, 0.12, 1.0, 0.16, 0.2, 0.02, holz);
  for (let i = 0; i < (lod ? 5 : 9); i++) {
    const x = -0.42 + (0.84 * i) / (lod ? 4 : 8);
    F.ball(x, 0.17, 0.12, lod ? 0.09 : 0.065, PAL.crown[1], klein);
    F.ball(x + 0.01, 0.225, 0.15 - (i % 2) * 0.04, 0.036, rot, klein);
  }
  return { w: 1.62, d: 0.46, h: 1.8, fleck: [1.5, 0.6] };
}

// Volente. Helm auf und los: die Schildkröte an der Zipline.
function seilschildkroete(b) {
  const { F, lod } = b;
  // zwei Masten mit Seil
  F.rod([-0.74, 0, -0.1], [-0.74, 1.5, -0.1], 0.05, holz, { seg: 7, caps: true });
  F.rod([0.74, 0, -0.1], [0.74, 1.8, -0.1], 0.05, holz, { seg: 7, caps: true });
  for (const s of [-1, 1]) {
    F.cyl(s * 0.74, 0, -0.1, 0.11, 0.09, 0.08, PAL.stone, { seg: 9 });
    F.rod([s * 0.74, 0.5, -0.1], [s * 0.74 - s * 0.2, 0.03, -0.1], 0.028, holz, stab);
  }
  const [sa, se] = [[-0.74, 1.42, -0.1], [0.74, 1.72, -0.1]];
  F.rod(sa, se, 0.012, tinte, { seg: 4, caps: true });
  for (const p of [sa, se]) F.rod([p[0], p[1] - 0.03, -0.1], [p[0], p[1] + 0.03, -0.1], 0.06, chrom, { seg: 8, caps: true });
  // Laufrolle, zwei Gurte
  const m = [0.04, 1.578, -0.1];
  for (const u of [-0.06, 0.06]) F.rod([m[0] + u, m[1] + 0.03 + u * 0.2, m[2] - 0.025], [m[0] + u, m[1] + 0.03 + u * 0.2, m[2] + 0.025], 0.04, chrom, { seg: lod ? 7 : 12, caps: true });
  F.rbox(m[0], m[1] - 0.07, m[2] + 0.03, 0.2, 0.1, 0.02, 0.008, senf);
  // die Schildkröte liegt in der Luft, Kopf voraus nach links vorn
  b.xf([0.04, 0.86, 0.0], [0, -0.72, 0], 1.12, () => {
    const [haut, panzer, naht] = [PAL.field[2], PAL.fir, PAL.signGreen];
    b.xf([0, 0, 0], [0.12, 0, 0], 1, () => {
      b.organisch(() => {
        F.ball(0, 0.02, -0.05, 0.27, PAL.hay, { ...rund, sy: 0.5, sz: 1.22 });
        F.ball(0, 0.05, -0.06, 0.3, panzer, { ws: 10, hs: 6, sy: 0.85, sz: 1.2, lat: [0, 1.5708] });
        F.ball(0, 0.05, -0.06, 0.3, panzer, { ws: 10, hs: 6, sy: 0.3, sz: 1.2 });
        F.rod([0, 0.04, 0.22], [0, 0.12, 0.38], 0.085, haut, { seg: 7 });
        F.ball(0, 0.16, 0.45, 0.155, haut, { ...rund, sy: 0.95 });
        for (const s of [-1, 1]) {
          F.ball(s * 0.34, 0.03, 0.2, 0.1, haut, { ...rund, sx: 1.6, sy: 0.5, sz: 0.9 });
          F.ball(s * 0.26, 0.0, -0.36, 0.09, haut, { ...rund, sx: 1.1, sy: 0.55, sz: 1.4 });
          auge(F, lod, s * 0.066, 0.165, 0.592, 0.032);
          F.ball(s * 0.1, 0.105, 0.565, 0.03, PAL.blossom[0], { ...klein, sz: 0.4 });
        }
        F.rod([0, 0.0, -0.36], [0, -0.03, -0.5], 0.035, haut, { r1: 0.006, seg: 5, caps: true });
      }, FIGUR);
      rohr(F, [[-0.055, 0.095, 0.59], [0, 0.078, 0.6], [0.055, 0.095, 0.59]], 0.008, tinte, 4);
      // Platten auf dem Panzer
      for (const [x, y, z, r] of lod ? [[0, 0.3, -0.06, 0.11]] : [[0, 0.3, -0.06, 0.1], [0, 0.262, 0.13, 0.075], [0, 0.262, -0.26, 0.075], [0.175, 0.225, 0.02, 0.07], [-0.175, 0.225, 0.02, 0.07], [0.17, 0.225, -0.17, 0.07], [-0.17, 0.225, -0.17, 0.07]]) F.ball(x, y - 0.01, z, r, naht, { ws: 6, hs: 3, sy: 0.35 });
      // Helm mit Kinnriemen
      b.xf([0, 0.222, 0.43], [-0.3, 0, 0], 1, () => {
        F.ball(0, 0, 0, 0.17, rot, { ...rund, sy: 0.95, lat: [0, 1.5708] });
        F.lathe(0, -0.015, 0, [[0.165, 0], [0.185, 0.008], [0.173, 0.03]], weiss, { seg: lod ? 8 : 16, bottom: true });
        if (!lod) for (const x of [-0.055, 0.055]) rohr(F, [[x, 0.09, 0.125], [x, 0.155, 0.03], [x, 0.135, -0.085]], 0.014, weiss, 4);
      });
      for (const s of [-1, 1]) F.rod([s * 0.155, 0.2, 0.44], [s * 0.06, 0.035, 0.47], 0.012, tinte, { seg: 4, caps: true });
      // Gurtzeug um den Panzer
      for (const z of [-0.16, 0.06]) rohr(F, Array.from({ length: lod ? 7 : 13 }, (_, i) => { const w = (i / (lod ? 6 : 12)) * Math.PI * 2; return [0.31 * Math.sin(w), 0.06 + (Math.cos(w) > 0 ? 0.272 : 0.16) * Math.cos(w), z]; }), 0.018, senf, 5);
    });
  });
  for (const [x, z] of [[0.16, -0.03], [-0.07, 0.0]]) F.rod([x * 0.9, 1.2, z + 0.03], [m[0], m[1] - 0.05, m[2] + 0.03], 0.014, senf, stab);
  return { w: 1.72, d: 1.26, h: 1.82, fleck: [1.6, 0.9] };
}

// Los Angeles. Hier hat offenbar jemand mitten auf der Straße nach Öl gebohrt.
function bohrloecher(b) {
  const { F, G, lod } = b;
  const kontur = (cx, cz, r, k, n) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.2832; const q = r * (1 + 0.14 * Math.sin(i * 2.1 + k) + 0.08 * Math.sin(i * 3.7 + k * 2)); return [cx + q * Math.cos(w), cz + q * Math.sin(w)]; });
  const nn = lod ? 8 : 13;
  const loecher = [[-0.42, 0.3, 0.17, 0], [0.5, 0.32, 0.14, 2], [0.06, 0.36, 0.1, 4], [-0.55, -0.24, 0.11, 1], [0.22, -0.14, 0.27, 3]];
  // Straßenstück mit echten Löchern, liegt auf dem Rücken: Extrusion nach oben gedreht
  b.xf([0, 0, 0], [-1.5708, 0, 0], 1, () => {
    F.extrude([[-0.8, -0.58], [-0.2, -0.61], [0.3, -0.57], [0.8, -0.6], [0.78, 0.0], [0.81, 0.58], [0.2, 0.6], [-0.4, 0.57], [-0.79, 0.6], [-0.82, 0.1]], 0.03, 0.17, PAL.darkMetal, { holes: loecher.map(([x, z, r, k]) => kontur(x, -z, r, k, nn)) });
    F.extrude([[-0.77, -0.55], [0.77, -0.57], [0.77, 0.57], [-0.77, 0.57]], 0, 0.04, PAL.earth);
  });
  // Bröckchen am Rand
  for (const [x, z, r, k] of loecher) for (let i = 0; i < (lod ? 2 : 4); i++) {
    const w = k + i * 1.7;
    F.rbox(x + r * 1.3 * Math.cos(w), 0.165, z + r * 1.3 * Math.sin(w), 0.05 + 0.02 * (i % 2), 0.035, 0.045, 0.012, i % 2 ? PAL.granite : tinte);
  }
  // gelber Mittelstreifen, von den Löchern unterbrochen
  for (const [x, w] of [[-0.68, 0.2], [-0.18, 0.26]]) for (const z of [0.0, 0.07]) F.box(x, 0.168, z, w, 0.008, 0.035, PAL.signYellow);
  for (const z of [0.0, 0.07]) F.box(0.69, 0.168, z, 0.18, 0.008, 0.035, PAL.signYellow);
  // Bohrturm über dem größten Loch
  const [tx, tz, y0, y1] = [0.22, -0.14, 0.16, 1.42];
  const e = (u, v, t) => [tx + u * (0.33 - 0.27 * t), y0 + (y1 - y0) * t, tz + v * (0.33 - 0.27 * t)];
  const ecken = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [u, v] of ecken) F.rod(e(u, v, 0), e(u, v, 1), 0.022, rot, { seg: 4, caps: true });
  const st = lod ? 3 : 5;
  const hoehe = (i) => 1 - (1 - i / st) ** 1.35;
  for (let i = 0; i < st; i++) for (let k = 0; k < 4; k++) {
    const [a, c] = [ecken[k], ecken[(k + 1) % 4]];
    const [t0, t1] = [hoehe(i), hoehe(i + 1)];
    F.rod(e(...a, t1), e(...c, t1), 0.013, weiss, { seg: 4, caps: true });
    F.rod(e(...a, Math.max(0.01, t0)), e(...c, t1), 0.011, weiss, { seg: 4, caps: true });
    if (!lod) F.rod(e(...c, Math.max(0.01, t0)), e(...a, t1), 0.011, weiss, { seg: 4, caps: true });
  }
  F.rbox(tx, y1 - 0.01, tz, 0.2, 0.05, 0.2, 0.015, tinte);
  F.rod([tx, 0.03, tz], [tx, y1, tz], 0.022, chrom, { seg: 6, caps: true });
  F.rbox(tx, 0.5, tz, 0.11, 0.12, 0.11, 0.02, senf);
  // die Bohrung war erfolgreich: Öl im Loch vorn und ein Fass
  for (const [x, z, r, k] of [loecher[0], loecher[4]]) {
    const p = kontur(x, z, r * 1.02, k, nn);
    for (let i = 1; i + 1 < p.length; i++) G.tri([p[0][0], 0.12, p[0][1]], [p[i + 1][0], 0.12, p[i + 1][1]], [p[i][0], 0.12, p[i][1]], tinte, { beide: true });
  }
  b.xf([-0.42, 0.165, -0.32], [0, 0, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.15, 0], [0.15, 0.12], [0.162, 0.13], [0.162, 0.145], [0.15, 0.155], [0.15, 0.27], [0.162, 0.28], [0.162, 0.295], [0.15, 0.305], [0.15, 0.42], [0.14, 0.43]], blau, { seg: lod ? 9 : 18 });
    F.cyl(0.06, 0.428, 0.03, 0.03, 0.03, 0.02, tinte, { seg: 7 });
    // Tropfen als Zeichen
    b.xf([0, 0.21, 0.157], [0, 0, 0], 1, () => { F.disc(0, 0, 0.004, 0.05, tinte, { seg: 10 }); F.tri([-0.045, 0.02, 0.006], [0.045, 0.02, 0.006], [0, 0.11, 0.003], tinte, { beide: true }); });
  });
  return { w: 1.66, d: 1.24, h: 1.48, fleck: [1.6, 1.2] };
}

// Osaka. Gewonnen! Nur passt das Handtuch nirgends mehr hinein.
function handtuchkoffer(b) {
  const { F, lod } = b;
  // Koffer: Schale unten, Deckel klafft
  F.rbox(0, 0.03, 0.08, 1.24, 0.32, 0.66, 0.08, PAL.door[0]);
  F.rbox(0, 0.32, 0.08, 1.27, 0.05, 0.69, 0.02, chrom);
  for (const s of [-1, 1]) for (const z of [-0.16, 0.32]) F.rod([s * 0.5, 0.036, z], [s * 0.56, 0.036, z], 0.036, tinte, { seg: 8, caps: true });
  if (!lod) for (const x of [-0.4, -0.2, 0.2, 0.4]) F.rbox(x, 0.08, 0.405, 0.035, 0.2, 0.02, 0.008, PAL.patina);
  rohr(F, [[-0.12, 0.2, 0.41], [-0.1, 0.17, 0.47], [0.1, 0.17, 0.47], [0.12, 0.2, 0.41]], 0.02, tinte, 5);
  b.xf([0, 0.36, -0.25], [-0.98, 0, 0], 1, () => {
    F.rbox(0, 0.02, 0.33, 1.24, 0.2, 0.66, 0.08, PAL.door[0]);
    F.rbox(0, -0.015, 0.33, 1.27, 0.05, 0.69, 0.02, chrom);
    F.rbox(0, -0.022, 0.33, 1.12, 0.02, 0.54, 0.006, PAL.lavendel[0]);
    for (const s of [-1, 1]) F.rod([s * 0.4, -0.03, 0.08], [-s * 0.4, -0.03, 0.58], 0.016, tinte, { seg: 4, caps: true });
  });
  // randvoll: Hemden, Socken, Kissen
  const stapel = [[-0.42, 0.36, 0.0, 0.34, 0.13, 0.42, rot], [-0.06, 0.36, -0.04, 0.36, 0.16, 0.4, weiss], [0.36, 0.36, 0.02, 0.42, 0.12, 0.46, senf], [-0.4, 0.47, 0.02, 0.32, 0.1, 0.36, PAL.skyTop], [0.36, 0.46, 0.0, 0.36, 0.1, 0.38, gruen]];
  for (const [x, y, z, w, h, d, c] of stapel) if (lod) F.box(x, y - 0.01, z, w, h, d, c); else F.rbox(x, y - 0.01, z, w, h, d, 0.045, c);
  for (const [x, k, c] of [[-0.24, 0.3, lila], [0.12, -0.2, PAL.orange]]) b.xf([x, 0.36, 0.36], [0, k, 0], 1, () => {
    // Socke hängt über den Rand
    F.rbox(0, 0, 0.0, 0.1, 0.05, 0.16, 0.02, c);
    F.rbox(0, -0.16, 0.076, 0.1, 0.2, 0.05, 0.02, c);
    F.rbox(0, -0.2, 0.1, 0.1, 0.065, 0.11, 0.025, c);
    F.rbox(0, 0.0, -0.06, 0.112, 0.06, 0.05, 0.015, weiss);
  });
  // das Handtuch, zusammengerollt, hängt in der Greifklaue
  const hy = 0.93;
  const hz = 0.08;
  F.rod([-0.4, hy, hz], [0.4, hy, hz], 0.145, PAL.blossom[0], { seg: lod ? 9 : 18, caps: true });
  for (const x of [-0.31, 0.31]) F.rod([x - 0.03, hy, hz], [x + 0.03, hy, hz], 0.15, weiss, { seg: lod ? 9 : 18, caps: true });
  for (const s of [-1, 1]) {
    const x = s * 0.402;
    if (!lod) rohr(F, Array.from({ length: 15 }, (_, i) => { const w = i * 0.85; const r = 0.125 - i * 0.0078; return [x + s * 0.004, hy + r * Math.cos(w), hz + r * Math.sin(w)]; }), 0.01, PAL.roeschen[1], 4);
  }
  // loser Zipfel mit Fransen
  vier(F, [-0.25, hy + 0.02, hz + 0.147], [0.25, hy + 0.02, hz + 0.147], [0.25, hy - 0.3, hz + 0.2], [-0.25, hy - 0.3, hz + 0.2], PAL.blossom[0]);
  vier(F, [-0.25, hy - 0.2, hz + 0.189], [0.25, hy - 0.2, hz + 0.189], [0.25, hy - 0.25, hz + 0.197], [-0.25, hy - 0.25, hz + 0.197], weiss);
  for (let i = 0; i < (lod ? 0 : 11); i++) { const x = -0.24 + (0.48 * i) / 10; F.rod([x, hy - 0.295, hz + 0.2], [x, hy - 0.35, hz + 0.205], 0.009, weiss, { seg: 4, caps: true }); }
  // Greifer an seiner Brücke
  for (const s of [-1, 1]) F.rod([s * 0.72, 0, -0.36], [s * 0.72, 1.72, -0.36], 0.032, rot, { seg: 6, caps: true });
  F.rod([-0.75, 1.7, -0.36], [0.75, 1.7, -0.36], 0.036, rot, { seg: 6, caps: true });
  for (const s of [-1, 1]) F.rbox(s * 0.72, 0, -0.36, 0.16, 0.05, 0.3, 0.015, tinte);
  F.rbox(0, 1.64, -0.14, 0.12, 0.09, 0.52, 0.02, PAL.signYellow);
  F.rod([0, 1.3, hz], [0, 1.66, hz], 0.02, chrom, { seg: 6 });
  F.lathe(0, 1.2, hz, [[0.09, 0], [0.12, 0.03], [0.12, 0.09], [0.05, 0.14]], chrom, { seg: lod ? 8 : 16, bottom: true });
  for (const [u, v] of [[-0.13, 1], [0.13, 1], [-0.13, -1], [0.13, -1]]) {
    rohr(F, [[u * 0.5, 1.22, hz + v * 0.07], [u, 1.16, hz + v * 0.19], [u, 1.0, hz + v * 0.2], [u, 0.85, hz + v * 0.155], [u, 0.79, hz + v * 0.09]], 0.017, chrom, 5);
    F.ball(u, 1.16, hz + v * 0.19, 0.028, tinte, klein);
  }
  return { w: 1.62, d: 1.06, h: 1.76, fleck: [1.5, 1.0] };
}

export const ortsstueckeUebersee = {
  zweiteddys, keksbecher, einzelkugel, kapselstuhl, magnetmemory, taktente, muenzblech, regierakete, glasschwein, stuhlarche, melonendieb,
  garnelencocktail, axolotl, magneto, birnenbaum, vierhaeuser, ballkanone, salamischachtel, verbotstafel, seilschildkroete, bohrloecher, handtuchkoffer,
};
