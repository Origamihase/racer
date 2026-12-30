// Kleine Stücke am Platz, Orte mit ein bis vier Gags im Archiv, dritter Teil. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster,
// Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte3.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { pinselzahl, ring, schlaufe, weicheBahn } from './feinbau.js';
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

// Staufen im Breisgau. Auf dem Weg zur Burg flog ein Handy. „Oh, wessen Handy war das?“ „Das war meins.“
function handysturz(b) {
  const { F, L, lod } = b;
  // Fels und ein Stück Burgmauer
  b.organisch(() => {
    F.lathe(0, 0, 0, [[0.84, 0], [0.8, 0.04], [0.55, 0.075], [0, 0.08]], PAL.grass[2], { seg: lod ? 12 : 26, sz: 0.62 });
    F.lathe(-0.42, 0.03, -0.18, [[0.42, 0], [0.38, 0.16], [0.36, 0.3], [0.3, 0.36], [0, 0.38]], PAL.stone, { seg: lod ? 7 : 12, sz: 0.72 });
  }, true);
  b.xf([-0.42, 0.38, -0.2], [0, 0.12, 0], 1, () => {
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) {
      if (r === 4 && i % 2) continue;
      const w = 0.158;
      const x = -0.24 + i * 0.16 + (r % 2 ? 0.03 : 0);
      if (r === 3 && i === 3) continue;
      F.rbox(x, r * 0.118, 0.006 * ((i * 2 + r) % 3), w, 0.114, 0.22, 0.02, [PAL.concrete, PAL.stone, PAL.wall[6]][(i + r * 2) % 3]);
    }
    // Efeu
    for (let i = 0; i < (lod ? 4 : 10); i++) F.ball(-0.26 + 0.05 * Math.sin(i * 2), 0.04 + i * 0.045, 0.125, 0.042, i % 2 ? PAL.fir : gruen, { ws: 6, hs: 3, fest: true, sz: 0.5, laub: false });
  });
  // der Fallschirm hat sich oben verhängt, die Leinen führen zum Handy
  const [mx, my, mz] = [0.1, 1.3, -0.06];
  b.organisch(() => {
    const n = lod ? 8 : 16;
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * TAU, ((i + 1) / n) * TAU];
      const f = Math.floor((i * 8) / n) % 2 ? weiss : rot;
      const p = (w, r, h) => [mx + Math.sin(w) * r, my + h, mz + Math.cos(w) * r * 0.86];
      const h = [[0.34, 0], [0.31, 0.1], [0.2, 0.2], [0.09, 0.245]];
      for (let j = 0; j + 1 < h.length; j++) F.quad(p(a, ...h[j]), p(c, ...h[j]), p(c, ...h[j + 1]), p(a, ...h[j + 1]), f, { beide: true });
      F.tri(p(a, 0.09, 0.245), p(c, 0.09, 0.245), p(0, 0, 0.255), f, { beide: true });
    }
  }, true);
  // ein Ast hält ihn fest
  rohr(F, [[-0.6, 0.6, -0.36], [-0.44, 1.1, -0.3], [-0.2, 1.42, -0.16], [0.08, 1.56, -0.07]], (t) => 0.045 - 0.028 * t, holz, 7, 4);
  rohr(F, [[-0.4, 1.16, -0.28], [-0.5, 1.36, -0.24], [-0.48, 1.5, -0.2]], (t) => 0.022 - 0.012 * t, holz, 6, 3);
  b.organisch(() => {
    for (const [x, y, z, r] of [[-0.48, 1.54, -0.2, 0.11], [-0.36, 1.46, -0.24, 0.085], [-0.6, 1.44, -0.22, 0.08]]) F.ball(x, y, z, r, PAL.crown[1], { ws: 8, hs: 5, fest: true });
  }, true);
  for (const [x, z] of [[-0.24, 0.16], [0.24, 0.16], [-0.24, -0.16], [0.24, -0.16]]) F.rod([mx + x * 1.05, my + 0.01, mz + z * 1.05], [0.18 + x * 0.35, 0.82, 0.08 + z * 0.1], 0.006, weiss, { seg: 3, caps: true });
  // das Handy: Sprung im Glas, Pflaster, und ihm ist noch schwindlig
  b.xf([0.18, 0.1, 0.12], [-0.12, -0.12, -0.1], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.76, 0.07, 0.06, tinte);
    F.rbox(0, 0.012, -0.03, 0.4, 0.736, 0.02, 0.05, PAL.steel);
    L.rbox(0, 0.045, 0.032, 0.372, 0.67, 0.008, 0.035, PAL.skyHorizon, { flat: true, k: 0.86 });
    // Schwindelaugen und schiefer Mund
    for (const s of [-1, 1]) {
      rohr(F, Array.from({ length: lod ? 5 : 11 }, (_, i, k = lod ? 2 : 1) => [s * 0.085 + Math.cos(i * k * 0.95) * (0.008 + i * k * 0.005), 0.46 + Math.sin(i * k * 0.95) * (0.008 + i * k * 0.005), 0.044]), 0.0075, tinte, 4, 2);
      F.ball(s * 0.135, 0.35, 0.04, 0.032, rosa, { ...klein, sz: 0.25 });
    }
    rohr(F, [[-0.06, 0.32, 0.043], [-0.025, 0.345, 0.044], [0.015, 0.315, 0.044], [0.06, 0.34, 0.043]], 0.009, tinte, 5, 3);
    // Riss von der Ecke aus
    for (const p of [[[0.18, 0.69], [0.1, 0.61], [0.09, 0.56], [0.02, 0.53]], [[0.13, 0.64], [0.15, 0.57], [0.12, 0.53]], [[0.1, 0.61], [0.03, 0.63], [-0.01, 0.6]]]) for (let i = 0; i + 1 < p.length; i++) F.rod([...p[i], 0.0415], [...p[i + 1], 0.0415], 0.0035, PAL.granite, { seg: 3, caps: true });
    // zwei Pflaster über Kreuz
    for (const w of [0.75, -0.75]) F.bau.xf([-0.11, 0.62, 0.043 + (w > 0 ? 0.004 : 0)], [0, 0, w], 1, () => {
      F.rbox(0, -0.08, 0, 0.055, 0.16, 0.009, 0.004, PAL.wall[0]);
      F.rbox(0, -0.025, 0.004, 0.05, 0.05, 0.009, 0.004, PAL.wood);
    });
    // Beule obenauf mit Sternchen
    F.ball(0.1, 0.765, 0, 0.055, rosa, { ...rund, sy: 1.1, sz: 0.6 });
    rohr(F, [[-0.21, 0.36, 0.01], [-0.29, 0.28, 0.05], [-0.25, 0.16, 0.08]], 0.018, tinte, 6, 4);
    F.ball(-0.245, 0.145, 0.085, 0.036, weiss, klein);
    rohr(F, [[0.21, 0.36, 0.01], [0.3, 0.44, 0.04], [0.24, 0.6, 0.06]], 0.018, tinte, 6, 4);
    F.ball(0.235, 0.62, 0.065, 0.036, weiss, klein);
  });
  // Sterne kreisen um den Schirm-Knoten
  for (let i = 0; i < 4; i++) {
    const w = i * TAU / 4 + 0.5;
    b.xf([0.24 + Math.sin(w) * 0.19, 0.95 + 0.02 * Math.cos(w), 0.1 + Math.cos(w) * 0.13], [0, w * 0.4, 0.2], 1, () => {
      const p = Array.from({ length: 10 }, (_, k) => [Math.sin(k * TAU / 10) * (k % 2 ? 0.018 : 0.042), Math.cos(k * TAU / 10) * (k % 2 ? 0.018 : 0.042)]).reverse();
      F.extrude(p, -0.008, 0.008, PAL.signYellow);
    });
  }
  schlaufe(F, Array.from({ length: lod ? 8 : 18 }, (_, i, k = lod ? 8 : 18) => [0.24 + Math.sin(i * TAU / k) * 0.19, 0.95 + 0.02 * Math.cos(i * TAU / k), 0.1 + Math.cos(i * TAU / k) * 0.13]), 0.004, senf, 4);
  return { w: 1.7, d: 1.06, h: 1.66, fleck: [1.45, 0.9] };
}

// Straßburg. „Er rennt. Er rennt auch. Wir rennen auch. Alle rennen.“ Sogar die Schuhe allein.
function rennschuhe(b) {
  const { F, lod } = b;
  // drei Bahnen
  F.rbox(0, 0, 0, 1.68, 0.05, 1.06, 0.03, PAL.roof[0]);
  for (const z of [-0.5, -0.17, 0.17, 0.5]) F.box(0, 0.046, z, 1.62, 0.009, 0.022, weiss);
  // ein Schuh nach dem anderen, jeder in seiner Bahn, jeder in Eile
  const schuh = (x, z, farbe, streif, neig, hoch, blick) => b.organisch(() => b.xf([x, 0.05 + hoch, z], [0, -0.1, neig], 1.12, () => {
    // Sohle, vorn hochgezogen
    const sohle = weicheBahn([[-0.25, 0.0], [-0.1, 0.006], [0.1, 0.0], [0.24, 0.025], [0.29, 0.07]], lod ? 1 : 3);
    F.extrude([...sohle, ...sohle.map(([u, v]) => [u, v + 0.05]).reverse()], -0.092, 0.092, weiss);
    F.ball(-0.2, 0.055, 0, 0.1, weiss, { ...rund, sy: 0.45, sz: 0.9 });
    // Kappe, Schaft und Ferse
    F.ball(0.14, 0.1, 0, 0.13, farbe, { ...stoff(lod, 14), sx: 1.12, sy: 0.72, sz: 0.72 });
    F.ball(-0.06, 0.13, 0, 0.13, farbe, { ...stoff(lod, 14), sx: 1.25, sy: 0.85, sz: 0.72 });
    F.lathe(-0.13, 0.14, 0, [[0.112, 0], [0.108, 0.09], [0.115, 0.15], [0.1, 0.16], [0.088, 0.1], [0, 0.09]], farbe, { seg: lod ? 8 : 14, sz: 0.8 });
    F.torus(-0.13, 0.294, 0, 0.106, 0.017, streif, { seg: lod ? 7 : 14, tube: lod ? 3 : 4, sz: 0.8 });
    // Zunge und Schnürsenkel
    F.bau.xf([-0.015, 0.25, 0], [0, 0, -0.75], 1, () => F.rbox(0, -0.02, 0, 0.025, 0.13, 0.1, 0.01, streif));
    if (!lod) for (let i = 0; i < 3; i++) F.rod([0.015 + i * 0.045, 0.226 - i * 0.028, -0.05], [0.03 + i * 0.045, 0.226 - i * 0.028, 0.05], 0.0085, weiss, stab);
    for (const s of [-1, 1]) rohr(F, [[0.0, 0.25, s * 0.03], [-0.06, 0.29, s * 0.09], [-0.12, 0.26, s * 0.12]], 0.0085, weiss, 5, 1);
    // Streifen an der Seite, nach hinten gezogen
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) if (!lod) rohr(F, [[0.05 - i * 0.06, 0.07, s * 0.094], [0.02 - i * 0.06, 0.13, s * 0.096], [-0.03 - i * 0.06, 0.18, s * 0.09]], 0.012, streif, 5, 1);
    // Gesicht auf der Kappe, zur Seite gedreht
    b.xf([0.185, 0.145, 0.045], [-0.3, 0.75, 0], 1.0, () => {
      for (const s of [-1, 1]) {
        F.ball(s * 0.042, 0.03, 0.02, 0.036, weiss, { ...klein, sz: 0.6 });
        F.ball(s * 0.042 + blick, 0.03, 0.038, 0.018, tinte, { ...winzig, sz: 0.5 });
      }
      F.ball(0, -0.022, 0.032, 0.022, PAL.roeschen[0], { ...klein, sy: 0.8, sz: 0.4 });
    });
    // Staubwölkchen
    for (const [u, v, r] of [[-0.36, 0.05, 0.055], [-0.45, 0.07, 0.042], [-0.52, 0.05, 0.028]]) F.ball(u, v - hoch * 0.3, 0.0, r, PAL.wall[6], { ...klein, sy: 0.8 });
    for (const [v, l] of [[0.14, 0.17], [0.2, 0.22], [0.26, 0.14]]) F.rod([-0.3 - (v - 0.14) * 0.3, v, 0.03], [-0.3 - (v - 0.14) * 0.3 - l, v, 0.03], 0.0065, weiss, { r1: 0.002, seg: 4, caps: true });
  }), FIGUR);
  schuh(0.42, -0.335, blau, weiss, 0.16, 0.05, 0.006);
  schuh(-0.02, 0.0, rot, senf, -0.24, 0.1, 0.01);
  schuh(0.2, 0.335, gruen, weiss, 0.1, 0.035, -0.008);
  // das Zielband steht noch, es weiß von nichts
  for (const z of [-0.46, 0.46]) {
    F.rod([0.79, 0.04, z], [0.79, 0.92, z], 0.018, weiss, { seg: 6, caps: true });
    F.ball(0.79, 0.94, z, 0.032, rot, klein);
  }
  if (lod) F.box(0.79, 0.76, 0, 0.012, 0.151, 0.917, PAL.granite);
  else for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) F.box(0.79, 0.76 + j * 0.076, -0.4133 + i * 0.09184, 0.012, 0.075, 0.0908, (i + j) % 2 ? tinte : weiss);
  // die Stoppuhr kommt nicht mit
  b.xf([-0.62, 0.05, 0.33], [0, 0.12, 0], 1, () => {
    F.rod([0, 0.19, -0.035], [0, 0.19, 0.035], 0.17, chrom, { seg: lod ? 10 : 26, caps: true });
    F.rod([0, 0.19, 0.03], [0, 0.19, 0.041], 0.145, weiss, { seg: lod ? 10 : 26, caps: true });
    F.rod([0, 0.35, 0], [0, 0.41, 0], 0.024, chrom, { seg: 7, caps: true });
    F.rod([0, 0.405, 0], [0, 0.435, 0], 0.038, rot, { seg: lod ? 7 : 12, caps: true });
    F.rod([0.11, 0.32, 0], [0.14, 0.355, 0], 0.017, chrom, stab);
    if (!lod) for (let i = 0; i < 12; i++) F.rod([Math.sin(i * TAU / 12) * 0.118, 0.19 + Math.cos(i * TAU / 12) * 0.118, 0.043], [Math.sin(i * TAU / 12) * 0.134, 0.19 + Math.cos(i * TAU / 12) * 0.134, 0.043], 0.004, tinte, { seg: 3, caps: true });
    F.rod([0, 0.19, 0.047], [0.07, 0.265, 0.047], 0.006, rot, stab);
    b.xf([0, 0.17, 0.043], [0, 0, 0], 1, () => {
      augen(b, 0.05, 0.03, 0.002, 0.017);
      F.ball(0, -0.035, 0.002, 0.021, tinte, { ...klein, sz: 0.3 });
    });
    for (const s of [-1, 1]) F.ball(s * 0.08, 0.018, 0.02, 0.05, chrom, { ...klein, sy: 0.45 });
    F.rbox(0, 0, 0, 0.18, 0.05, 0.07, 0.02, chrom);
  });
  return { w: 1.7, d: 1.08, h: 1, fleck: [1.6, 1.0] };
}

// Bad Arolsen. „Hallo, ich bin berühmt.“ Ein Stern auf dem roten Teppich, die Kameras blitzen.
function roterteppich(b) {
  const { F, L, lod } = b;
  // Teppich mit zwei Stufen
  F.rbox(0, 0, 0.04, 0.92, 0.02, 1.1, 0.02, rot);
  for (const s of [-1, 1]) F.box(s * 0.4, 0.0165, 0.04, 0.03, 0.0125, 1.08, PAL.gold);
  F.rbox(0, 0.012, -0.22, 0.84, 0.13, 0.52, 0.03, rot);
  F.rbox(0, 0.135, -0.22, 0.86, 0.02, 0.54, 0.008, PAL.roof[1]);
  // vier Pfosten mit Kordel
  for (const s of [-1, 1]) {
    for (const z of [-0.36, 0.4]) {
      F.lathe(s * 0.56, 0, z, [[0.09, 0], [0.085, 0.022], [0.018, 0.04], [0.018, 0.5]], PAL.gold, { seg: lod ? 7 : 14 });
      F.ball(s * 0.56, 0.535, z, 0.042, PAL.gold, rund);
    }
    rohr(F, [[s * 0.56, 0.47, -0.36], [s * 0.56, 0.34, -0.17], [s * 0.56, 0.29, 0.02], [s * 0.56, 0.34, 0.21], [s * 0.56, 0.47, 0.4]], 0.026, PAL.roeschen[0], 7, 4);
  }
  // der Stern: dick, weich, mit Sonnenbrille, eine Hand in der Hüfte
  const gold = PAL.signYellow;
  b.organisch(() => b.xf([0, 0.155, -0.2], [0, -0.1, 0.05], 1, () => {
    const zacke = (i, k = 1) => {
      const w = (i * TAU) / 10;
      const r = (i % 2 ? 0.185 : 0.4) * k;
      return [Math.sin(w) * r, 0.62 + Math.cos(w) * r];
    };
    // gewölbt: Rand in der Mitte, Buckel vorn und hinten
    const rand = weicheBahn(Array.from({ length: 10 }, (_, i) => zacke(i)), lod ? 1 : 3, true);
    const n = rand.length;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const [p, q] = [rand[i], rand[(i + 1) % n]];
      const m = (v, k) => [v[0] * k, 0.62 + (v[1] - 0.62) * k];
      for (const [k0, z0, k1, z1] of [[1, 0.028, 0.72, 0.105]]) F.quad([...m(p, k0), s * z0], [...m(q, k0), s * z0], [...m(q, k1), s * z1], [...m(p, k1), s * z1], gold, { beide: true });
      F.tri([...m(p, 0.72), s * 0.105], [...m(q, 0.72), s * 0.105], [0, 0.62, s * 0.14], gold, { beide: true });
    }
    for (let i = 0; i < n; i++) {
      const [p, q] = [rand[i], rand[(i + 1) % n]];
      F.quad([...p, -0.028], [...q, -0.028], [...q, 0.028], [...p, 0.028], PAL.gold, { beide: true });
    }
    // Sonnenbrille mit Glanz
    for (const s of [-1, 1]) {
      F.rbox(s * 0.092, 0.6, 0.128, 0.155, 0.105, 0.03, 0.04, tinte);
      F.quad([s * 0.092 - 0.03, 0.635, 0.1595], [s * 0.092 - 0.012, 0.635, 0.1595], [s * 0.092 + 0.02, 0.69, 0.1595], [s * 0.092 + 0.002, 0.69, 0.1595], PAL.skyHorizon, { beide: true });
      F.ball(s * 0.14, 0.565, 0.112, 0.034, PAL.orange, { ...klein, sz: 0.4 });
    }
    F.rod([-0.03, 0.675, 0.143], [0.03, 0.675, 0.143], 0.013, tinte, stab);
    rohr(F, [[-0.07, 0.555, 0.13], [-0.02, 0.52, 0.142], [0.03, 0.52, 0.142], [0.075, 0.565, 0.127]], 0.0115, tinte, 6, 3);
    // Beine mit blauen Schuhen, eins kokett vor dem anderen
    for (const [x, x1, z1] of [[-0.12, -0.13, 0.0], [0.12, 0.05, 0.1]]) {
      rohr(F, [[x, 0.4, 0], [x * 1.05, 0.2, 0.02], [x1, 0.05, z1]], 0.036, gold, lod ? 5 : 8, 3);
      F.ball(x1, 0.036, z1 + 0.03, 0.058, blau, { ...rund, sy: 0.65, sz: 1.35 });
    }
    // Arme mit weißen Handschuhen: Hüfte und Gruß
    rohr(F, [[-0.29, 0.68, 0], [-0.42, 0.56, 0.05], [-0.25, 0.44, 0.1]], 0.03, gold, lod ? 5 : 8, 4);
    F.ball(-0.235, 0.435, 0.105, 0.045, weiss, rund);
    rohr(F, [[0.29, 0.68, 0], [0.44, 0.68, 0.05], [0.46, 0.87, 0.07]], 0.03, gold, lod ? 5 : 8, 4);
    F.ball(0.46, 0.91, 0.07, 0.05, weiss, rund);
    for (let i = 0; i < 3; i++) F.rod([0.44 + i * 0.022, 0.94, 0.07], [0.42 + i * 0.042, 1.005 - Math.abs(i - 1) * 0.01, 0.07], 0.014, weiss, stab);
    // Fliege
    for (const s of [-1, 1]) F.bau.xf([0, 0.45, 0.142], [0, 0, (s * Math.PI) / 2], 1, () => F.rod([0, -0.012, 0], [0, -0.09, -0.01], 0.012, rot, { r1: 0.042, seg: 7, caps: true }));
    F.ball(0, 0.45, 0.148, 0.02, PAL.roof[1], klein);
  }), FIGUR);
  // zwei Fotoapparate auf Stativen drängen sich seitlich, die Blitze leuchten
  for (const [x, z, w] of [[-0.68, 0.05, 1.0], [0.68, 0.1, -1.0]]) b.xf([x, 0, z], [0, w, 0], 1, () => {
    for (let i = 0; i < 3; i++) F.rod([Math.sin(i * TAU / 3) * 0.13, 0.0025, Math.cos(i * TAU / 3) * 0.13], [0, 0.62, 0], 0.012, tinte, stab);
    F.rbox(0, 0.61, 0, 0.2, 0.14, 0.1, 0.02, PAL.darkMetal);
    F.rod([0, 0.675, 0.04], [0, 0.675, 0.12], 0.052, tinte, { seg: lod ? 8 : 16, caps: true });
    F.rod([0, 0.675, 0.115], [0, 0.675, 0.126], 0.042, PAL.glassDark, { seg: lod ? 8 : 16, caps: true });
    F.rbox(0, 0.745, 0, 0.05, 0.05, 0.05, 0.01, tinte);
    F.rbox(0, 0.79, 0.01, 0.17, 0.09, 0.06, 0.015, chrom);
    L.rbox(0, 0.802, 0.036, 0.145, 0.066, 0.012, 0.01, PAL.haze, schein);
    if (!lod) for (let i = 0; i < 6; i++) L.rod([Math.sin(i * TAU / 6) * 0.1, 0.835 + Math.cos(i * TAU / 6) * 0.065, 0.06], [Math.sin(i * TAU / 6) * 0.17, 0.835 + Math.cos(i * TAU / 6) * 0.12, 0.08], 0.008, PAL.signYellow, { r1: 0.002, seg: 4, caps: true, ...schein });
  });
  return { w: 1.64, d: 1.2, h: 1.2, fleck: [1.45, 1.05] };
}

// Bispingen. Zwei Stunden extra nach Norden gefahren, dann das Gebot: „Das neue Ziel lautet Sizilien.“
function stiefelkick(b) {
  const { F, lod } = b;
  // das Meer
  F.rbox(0, 0, 0, 1.66, 0.05, 1.02, 0.04, blau);
  for (const [x, z, l] of [[-0.6, 0.36, 0.13], [0.1, 0.4, 0.12], [0.62, -0.36, 0.11], [-0.66, -0.3, 0.1], [0.24, -0.42, 0.13]]) rohr(F, [[x - l, 0.05, z], [x - l / 2, 0.066, z], [x, 0.052, z], [x + l / 2, 0.066, z], [x + l, 0.05, z]], 0.01, weiss, 5, 2);
  // der Stiefel: Schaft hoch, Absatz, Spitze nach links vorn, er holt aus
  b.organisch(() => b.xf([0.32, 0.1, -0.06], [0, 0.16, 0.2], 1, () => {
    // Umriss von der Seite, die Spitze zeigt nach -x
    const umriss = weicheBahn([[0.2, 0.06], [0.23, 0.3], [0.2, 0.55], [0.26, 0.86], [0.3, 1.08], [0.02, 1.16], [-0.02, 0.9], [-0.03, 0.6], [-0.08, 0.4], [-0.3, 0.3], [-0.55, 0.26], [-0.62, 0.15], [-0.5, 0.07], [-0.2, 0.08], [-0.02, 0.12], [0.06, 0.08]], lod ? 1 : 3, true);
    const mitte = [0.04, 0.5];
    // dreimal übereinander, außen schmaler: so wird er rund
    F.extrude([...umriss].reverse(), -0.1, 0.1, gruen);
    for (const [k, t] of [[0.93, 0.125]]) F.extrude(umriss.map(([x, y]) => [mitte[0] + (x - mitte[0]) * k, mitte[1] + (y - mitte[1]) * k]).reverse(), -t, t, weiss);
    F.extrude(umriss.map(([x, y]) => [mitte[0] + (x - mitte[0]) * 0.86, mitte[1] + (y - mitte[1]) * 0.86]).reverse(), -0.145, 0.145, rot);
    // Sohle und Absatz
    F.rbox(0.14, -0.05, 0, 0.13, 0.14, 0.18, 0.02, holz);
    // Stulpe
    F.bau.xf([0.165, 1.08, 0], [0, 0, 0.28], 1, () => F.rbox(0, 0, 0, 0.36, 0.13, 0.32, 0.05, senf));
    // Gesicht an der Seite, entschlossen
    b.xf([-0.02, 0.47, 0.147], [0, 0, 0], 1.5, () => {
      augen(b, 0.05, 0.03, 0.003, 0.02);
      for (const s of [-1, 1]) {
        F.rod([s * 0.075, 0.075, 0.004], [s * 0.025, 0.056, 0.004], 0.007, tinte, stab);
        F.ball(s * 0.078, -0.015, 0, 0.018, rosa, { ...klein, sz: 0.4 });
      }
      rohr(F, [[-0.03, -0.02, 0.003], [0, -0.035, 0.005], [0.035, -0.012, 0.003]], 0.007, tinte, 5, 3);
    });
  }), FIGUR);
  // eine Welle hält den Absatz
  F.lathe(0.42, 0.045, -0.06, [[0.2, 0], [0.15, 0.03], [0.09, 0.07], [0, 0.085]], PAL.water, { seg: lod ? 8 : 18, sz: 0.8 });
  // die Insel fliegt als Ball davon, mit Zielnadel und großen Augen
  const [ix, iy, iz] = [-0.54, 0.4, 0.12];
  F.lathe(ix, 0.045, iz, [[0.12, 0], [0.085, 0.05], [0.06, 0.13], [0.05, 0.22], [0.06, 0.31]], PAL.water, { seg: lod ? 7 : 14 });
  for (let i = 0; i < 6; i++) F.ball(ix + Math.sin(i * TAU / 6) * 0.13, 0.075 + (i % 2) * 0.03, iz + Math.cos(i * TAU / 6) * 0.13, 0.026, weiss, klein);
  b.organisch(() => b.xf([ix, iy, iz], [0.12, 0.05, 0.16], 1, () => {
    const insel = weicheBahn([[-0.22, 0.11], [-0.05, 0.13], [0.2, 0.12], [0.17, 0.0], [0.15, -0.12], [0.0, -0.05], [-0.2, 0.0]], lod ? 1 : 3, true);
    F.extrude([...insel].reverse(), -0.075, 0.075, PAL.grass[1]);
    F.extrude(insel.map(([x, y]) => [x * 0.86, 0.03 + (y - 0.03) * 0.86]).reverse(), -0.095, 0.095, PAL.grass[0]);
    b.xf([0.0, 0.05, 0.098], [0, 0, 0], 1.25, () => {
      for (const s of [-1, 1]) {
        F.ball(s * 0.05, 0.018, 0, 0.032, weiss, { ...rund, sz: 0.5 });
        F.ball(s * 0.05, 0.018, 0.012, 0.015, tinte, { ...winzig, sz: 0.5 });
      }
      F.ball(0, -0.036, 0, 0.016, tinte, { ...klein, sz: 0.4 });
    });
    // kleiner Vulkan
    F.lathe(0.13, 0.115, 0, [[0.06, 0], [0.025, 0.07], [0.018, 0.06], [0, 0.055]], PAL.granite, { seg: lod ? 6 : 10 });
    F.ball(0.14, 0.215, 0, 0.026, weiss, klein);
    F.ball(0.165, 0.25, 0, 0.034, weiss, klein);
    // die Nadel vom Navi
    F.lathe(-0.08, 0.12, 0, [[0.004, 0], [0.05, 0.12], [0.075, 0.18]], rot, { seg: lod ? 8 : 16, top: false });
    F.ball(-0.08, 0.315, 0, 0.078, rot, { ...rund, ws: 14, hs: 8 });
    F.ball(-0.08, 0.32, 0.066, 0.032, weiss, { ...klein, sz: 0.4 });
  }), FIGUR);
  // Schwunglinien
  for (const y of [0.3, 0.38, 0.46]) F.rod([-0.3, y, 0.1], [-0.22 + (y - 0.38) * 0.2, y - 0.01, 0.1], 0.007, weiss, { seg: 4, caps: true });
  return { w: 1.68, d: 1.04, h: 1.42, fleck: [1.55, 0.95] };
}

// Petersberg. Mitten im August war Adam kalt, das Auto sollte kräftig heizen (der Wortlaut steht bei HEY_OMI in data.js).
function heizung(b) {
  const { F, L, lod } = b;
  // Teppich
  F.rbox(0, 0, 0.06, 1.6, 0.018, 0.94, 0.06, PAL.wall[4]);
  F.rbox(0, 0.012, 0.06, 1.44, 0.02, 0.78, 0.05, weiss);
  // der Heizkörper glüht zwischen den Rippen
  b.xf([-0.14, 0, -0.18], [0, 0.06, 0], 1, () => {
    const n = 8;
    for (const s of [-1, 1]) F.rbox(s * 0.36, 0, 0, 0.08, 0.12, 0.2, 0.02, PAL.frame);
    // die Glut füllt jede Fuge, eine große Fläche dahinter verschwände hinter den Rippen
    for (let i = 1; i < n; i++) L.box(-0.44 + ((i - 0.5) * 0.88) / (n - 1), 0.16, 0, 0.05, 0.66, 0.13, PAL.orange, { ...schein, skip: 'lrtb' });
    for (let i = 0; i < n; i++) {
      const x = -0.44 + (i * 0.88) / (n - 1);
      F.rbox(x, 0.1, 0, 0.092, 0.8, 0.2, 0.04, i % 2 ? weiss : PAL.frame);
      if (!lod) F.rbox(x, 0.2, 0.093, 0.04, 0.6, 0.02, 0.012, PAL.wall[5]);
    }
    for (const y of [0.16, 0.8]) F.rod([-0.5, y, 0], [0.5, y, 0], 0.03, PAL.frame, { seg: lod ? 6 : 12, caps: true });
    // der Thermostat steht ganz auf rot
    F.rod([0.5, 0.8, 0], [0.56, 0.8, 0], 0.026, PAL.brass, { seg: 7, caps: true });
    F.rod([0.55, 0.8, 0], [0.68, 0.8, 0], 0.062, weiss, { seg: lod ? 8 : 18, caps: true });
    F.rod([0.6, 0.8, 0], [0.64, 0.8, 0], 0.065, rot, { seg: lod ? 8 : 18, caps: true });
    F.rod([0.56, 0.16, 0], [0.56, 0.0, 0], 0.022, PAL.brass, { seg: 7, caps: true });
    F.rod([0.48, 0.16, 0], [0.57, 0.16, 0], 0.022, PAL.brass, { seg: 7, caps: true });
    // Gesicht über den mittleren Rippen, mit Schweiß
    b.xf([0, 0.6, 0.1], [0, 0, 0], 1.3, () => {
      for (const s of [-1, 1]) {
        F.ball(s * 0.1, 0.04, 0.0, 0.055, weiss, { ...rund, ws: 14, sz: 0.4 });
        F.ball(s * 0.09, 0.035, 0.018, 0.027, tinte, { ...klein, sz: 0.4 });
        F.ball(s * 0.165, -0.045, 0.0, 0.038, rot, { ...klein, sz: 0.35 });
        F.rod([s * 0.14, 0.115, 0.004], [s * 0.065, 0.13, 0.004], 0.009, tinte, stab);
      }
      rohr(F, [[-0.05, -0.055, 0.006], [-0.017, -0.075, 0.009], [0.017, -0.06, 0.009], [0.05, -0.08, 0.006]], 0.009, tinte, 5, 3);
      for (const [x, y] of [[-0.21, 0.12], [0.2, 0.06], [0.16, 0.19]]) F.lathe(x, y, 0.008, [[0, -0.024], [0.019, -0.013], [0.021, 0], [0.009, 0.028], [0, 0.04]], PAL.skyTop, { seg: 7 });
    });
    // Strohhut und zwei Socken auf der Leine
    b.xf([-0.02, 0.895, 0], [0, 0, -0.1], 1, () => {
      F.lathe(0, 0, 0, [[0.27, 0], [0.28, 0.014], [0.15, 0.035], [0.135, 0.12], [0.1, 0.15], [0, 0.155]], PAL.hay, { seg: lod ? 10 : 24, bottom: true });
      F.lathe(0, 0.03, 0, [[0.155, 0], [0.145, 0.045]], rot, { seg: lod ? 10 : 24, top: false });
    });
    for (const [x, f] of [[-0.42, blau], [0.4, senf]]) b.xf([x, 0.86, 0.1], [0, 0, 0], 1, () => {
      F.rbox(0, -0.2, 0.015, 0.085, 0.24, 0.035, 0.016, f);
      F.rbox(0, 0.012, 0.012, 0.092, 0.035, 0.045, 0.014, weiss);
      F.ball(0, -0.2, 0.05, 0.05, f, { ...klein, sz: 1.4, sy: 0.8 });
    });
  });
  // Hitzewellen steigen auf
  for (const x of lod ? [-0.5] : [-0.5, 0.36]) rohr(F, [[x, 0.98, -0.16], [x + 0.04, 1.06, -0.16], [x - 0.03, 1.15, -0.16], [x + 0.04, 1.25, -0.16], [x, 1.34, -0.16]], (t) => 0.018 - 0.01 * Math.abs(t - 0.4), PAL.orange, 6, 4);
  for (const x of [-0.5, 0.36]) F.rod([x, 0.88, -0.17], [x, 0.985, -0.16], 0.007, PAL.orange, stab);
  // der Pinguin friert trotzdem, mit Schal und Wärmflasche
  b.organisch(() => b.xf([0.5, 0.02, 0.26], [0, -0.45, 0], 1.05, () => {
    F.ball(0, 0.24, 0, 0.19, PAL.marine, { ...stoff(lod, 18), sy: 1.2, sz: 0.95 });
    F.ball(0, 0.23, 0.052, 0.15, weiss, { ...stoff(lod, 16), sy: 1.25, sz: 0.92 });
    for (const s of [-1, 1]) F.ball(s * 0.08, 0.026, 0.1, 0.065, PAL.orange, { ...rund, sy: 0.38, sz: 1.35 });
    b.xf([0, 0.54, 0.02], [0.04, 0, 0.06], 1, () => {
      F.ball(0, 0, 0, 0.19, PAL.marine, { ...stoff(lod, 18), sy: 0.94 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.07, 0.0, 0.085, 0.105, weiss, { ...rund, ws: 12, sy: 1.05 });
        F.ball(s * 0.12, -0.05, 0.168, 0.028, rosa, { ...klein, sz: 0.4 });
      }
      augen(b, 0.07, 0.03, 0.186, 0.022);
      F.ball(0, -0.025, 0.2, 0.034, PAL.orange, { ...klein, sx: 1.2, sy: 0.6, sz: 1.2 });
      // Bommelmütze
      F.lathe(0, 0.085, -0.01, [[0.178, 0], [0.165, 0.06], [0.1, 0.13], [0, 0.155]], blau, { seg: lod ? 9 : 20 });
      F.torus(0, 0.095, -0.01, 0.174, 0.026, weiss, { seg: lod ? 9 : 20, tube: 6 });
      F.ball(0, 0.255, -0.01, 0.045, weiss, rund);
    });
    F.torus(0, 0.38, 0.015, 0.145, 0.04, rot, { seg: lod ? 8 : 18, tube: lod ? 5 : 6 });
    F.bau.xf([-0.08, 0.34, 0.165], [0.08, 0, -0.12], 1, () => F.rbox(0, -0.2, 0, 0.08, 0.22, 0.03, 0.012, rot));
    for (const s of [-1, 1]) rohr(F, [[s * 0.17, 0.33, 0.02], [s * 0.22, 0.23, 0.12], [s * 0.07, 0.2, 0.215]], (t) => 0.045 - 0.01 * t, PAL.marine, lod ? 5 : 8, 4);
    F.rbox(0.02, 0.1, 0.235, 0.15, 0.18, 0.06, 0.025, PAL.wall[2]);
    F.rod([0.02, 0.27, 0.235], [0.02, 0.315, 0.235], 0.024, PAL.wall[2], { seg: 7, caps: true });
    F.rod([0.02, 0.31, 0.235], [0.02, 0.335, 0.235], 0.03, tinte, { seg: 7, caps: true });
  }), FIGUR);
  return { w: 1.62, d: 1.14, h: 1.38, fleck: [1.5, 0.9] };
}

// Liverpool. Ein stolzer Einheimischer erklärt alles. „Hab ich eigentlich nichts verstanden.“
function hoerrohr(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.56, 0.05, 0.96, 0.04, PAL.wall[5]);
  F.rbox(0, 0.04, 0, 1.44, 0.016, 0.84, 0.03, PAL.roeschen[1]);
  // der Hase mit den längsten Ohren hält trotzdem ein Hörrohr
  const fell = PAL.rindeOlive[1];
  b.organisch(() => b.xf([-0.4, 0.055, 0.02], [0, 0.32, 0], 1.12, () => {
    rumpf(b, fell, { hell: weiss });
    b.xf([0, 0.5, 0.03], [0, 0.2, -0.2], 1.04, () => {
      kopf(b, fell, { hell: weiss, ohr: 'ohne', traurig: true });
      // ein Ohr steht, eins steckt im Rohr
      F.bau.xf([-0.09, 0.15, -0.01], [0, 0, 0.2], 1, () => {
        F.ball(0, 0.16, 0, 0.18, fell, { ...rund, ws: 12, sx: 0.36, sz: 0.28 });
        F.ball(0, 0.16, 0.028, 0.135, rosa, { ...rund, sx: 0.3, sz: 0.22 });
      });
      rohr(F, [[0.1, 0.14, -0.01], [0.17, 0.26, 0.0], [0.3, 0.25, 0.02], [0.36, 0.14, 0.03]], (t) => 0.06 - 0.014 * t, fell, lod ? 6 : 9, 4);
      // eine Braue hoch
      F.rod([-0.12, 0.125, 0.155], [-0.05, 0.14, 0.165], 0.0095, tinte, stab);
      F.rod([0.05, 0.1, 0.172], [0.12, 0.09, 0.158], 0.0095, tinte, stab);
    });
    arm(F, lod, [0.15, 0.32, 0.04], [0.27, 0.3, 0.1], [0.35, 0.42, 0.08], fell);
    arm(F, lod, [-0.15, 0.31, 0.04], [-0.2, 0.2, 0.13], [-0.08, 0.18, 0.2], fell);
    // Zettel voller Fragezeichen
    b.xf([-0.04, 0.12, 0.25], [-0.4, 0, 0.08], 1, () => {
      F.rbox(0, 0, 0, 0.17, 0.2, 0.012, 0.005, weiss);
      pinselzahl(F, '???', 0, 0.075, 0.01, 0.075, 0.008, tinte, true);
    });
  }), FIGUR);
  // das Hörrohr: vom Ohr in einem Bogen zum großen Trichter
  rohr(F, [[0.02, 0.8, 0.0], [0.1, 0.7, 0.05], [0.2, 0.66, 0.06], [0.28, 0.72, 0.06]], (t) => 0.034 + 0.02 * t, PAL.brass, lod ? 6 : 10, 4);
  F.bau.xf([0.27, 0.71, 0.06], [0, 0.1, -0.95], 1, () => {
    F.lathe(0, 0, 0, [[0.05, 0], [0.07, 0.1], [0.13, 0.22], [0.25, 0.31], [0.26, 0.325], [0.24, 0.325], [0.12, 0.23], [0.05, 0.12], [0, 0.11]], PAL.brass, { seg: lod ? 10 : 26, bottom: true });
    F.torus(0, 0.32, 0, 0.255, 0.012, PAL.gold, { seg: lod ? 10 : 26, tube: 5 });
    F.torus(0, 0.1, 0, 0.074, 0.011, PAL.gold, { seg: lod ? 7 : 16, tube: 4 });
  });
  // ein Ständer trägt den Trichter
  F.rod([0.42, 0.05, -0.02], [0.42, 0.78, 0.03], 0.016, PAL.walnut, { seg: 6, caps: true });
  F.lathe(0.42, 0.052, -0.02, [[0.11, 0], [0.09, 0.025], [0.02, 0.045]], PAL.walnut, { seg: lod ? 7 : 14 });
  // was ankommt: Kringel und Zacken in Sprechblasen
  const blase = (x, y, z, r, farbe, malen) => b.xf([x, y, z], [0, -0.16, 0], 1, () => {
    F.rbox(0, -r * 0.7, 0, r * 2.5, r * 1.5, 0.05, r * 0.6, weiss, { seg: 4 });
    F.tri([r * 0.5, -r * 0.62, 0.02], [r * 0.95, -r * 0.62, 0.02], [r * 1.05, -r * 1.1, 0.02], weiss, { beide: true });
    malen(r, farbe);
  });
  blase(0.36, 1.32, -0.1, 0.17, rot, (r, f) => rohr(F, Array.from({ length: lod ? 7 : 19 }, (_, i, k = lod ? 3 : 1) => [-r * 0.85 + i * k * r * 0.094 + Math.cos(i * k * 1.05) * 0.03, 0.01 + Math.sin(i * k * 1.05) * 0.055, 0.0285]), 0.008, f, 5, 2));
  blase(-0.12, 1.5, -0.16, 0.11, blau, (r, f) => rohr(F, Array.from({ length: 8 }, (_, i) => [-r * 0.9 + i * r * 0.257, 0.005 + (i % 2 ? 0.04 : -0.035), 0.0285]), 0.008, f, 5, 1));
  F.rod([0.36, 1.21, -0.115], [0.42, 0.76, 0.02], 0.005, weiss, { seg: 3, caps: true });
  F.rod([-0.12, 1.43, -0.17], [0.28, 1.3, -0.1], 0.005, weiss, { seg: 3, caps: true });
  // ein roter Doppelbecher Tee, sehr englisch
  F.lathe(0.12, 0.055, 0.3, [[0.1, 0], [0.13, 0.014], [0.135, 0.022], [0, 0.016]], weiss, { seg: lod ? 8 : 18 });
  F.lathe(0.12, 0.07, 0.3, [[0.045, 0], [0.07, 0.04], [0.08, 0.1], [0.073, 0.1], [0.06, 0.068], [0, 0.066]], rot, { seg: lod ? 8 : 18 });
  F.lathe(0.12, 0.15, 0.3, [[0.068, 0], [0, 0.005]], holz, { seg: lod ? 8 : 18 });
  schlaufe(F, [[0.195, 0.15, 0.3], [0.235, 0.145, 0.3], [0.235, 0.105, 0.3], [0.19, 0.1, 0.3]], 0.01, rot, 5);
  return { w: 1.58, d: 0.98, h: 1.6, fleck: [1.45, 0.9] };
}

// Aldenhoven. „Denk immer dran, auch immer schön viel Mathe üben.“ Der Taschenrechner schwitzt schon.
function matheblatt(b) {
  const { F, L } = b;
  F.rbox(0, 0, 0, 1.6, 0.03, 0.96, 0.02, hellholz);
  // die Tafel auf ihrem Gestell
  b.xf([-0.24, 0, -0.18], [0, 0.1, 0], 1, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.46, 0.02, 0.13], [s * 0.42, 1.52, -0.04], 0.022, holz, { seg: 6, caps: true });
      F.rod([s * 0.44, 0.02, -0.26], [s * 0.42, 1.4, -0.05], 0.018, holz, { seg: 6, caps: true });
    }
    b.xf([0, 0.62, 0.075], [-0.11, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 1.0, 0.82, 0.04, 0.02, holz);
      F.rbox(0, 0.045, 0.012, 0.9, 0.73, 0.02, 0.008, PAL.patina);
      F.rbox(0, -0.03, 0.045, 0.9, 0.025, 0.07, 0.008, holz);
      const z = 0.034;
      const kreide = (p, f = weiss, r = 0.0065) => rohr(F, p.map(([x, y]) => [x, y, z]), r, f, 4, p.length > 3 ? 3 : 1);
      // eine Parabel mit Achsen, zwei Nullstellen angekreuzt
      for (const [p, q] of [[[-0.4, 0.27], [-0.03, 0.27]], [[-0.215, 0.12], [-0.215, 0.7]]]) kreide([p, q]);
      F.tri([-0.03, 0.29, z], [-0.03, 0.25, z], [0.005, 0.27, z], weiss, { beide: true });
      F.tri([-0.235, 0.7, z], [-0.195, 0.7, z], [-0.215, 0.735, z], weiss, { beide: true });
      kreide(Array.from({ length: 9 }, (_, i) => {
        const u = -1 + i / 4;
        return [-0.215 + u * 0.155, 0.17 + 0.45 * u * u];
      }), PAL.signYellow, 0.0085);
      for (const s of [-1, 1]) ring(F, -0.215 + s * 0.073, 0.27, z, 0.022, 0.005, rosa, 6);
      // Dreieck mit rechtem Winkel und ein Kreis mit Tortenstück
      kreide([[0.1, 0.46], [0.38, 0.46]]);
      kreide([[0.38, 0.46], [0.38, 0.68]]);
      kreide([[0.38, 0.68], [0.1, 0.46]]);
      kreide([[0.33, 0.46], [0.33, 0.51]], PAL.skyTop);
      kreide([[0.33, 0.51], [0.38, 0.51]], PAL.skyTop);
      ring(F, 0.2, 0.24, z, 0.095, 0.0065, weiss, 9);
      kreide([[0.2, 0.24], [0.2, 0.335]]);
      kreide([[0.2, 0.24], [0.288, 0.205]]);
      pinselzahl(F, '?', 0.37, 0.16, z, 0.15, 0.01, PAL.signYellow);
      // Kreide und Schwamm in der Rinne
      for (const [x, f] of [[-0.3, weiss], [-0.19, rosa]]) F.rod([x, 0.008, 0.05], [x + 0.08, 0.008, 0.056], 0.011, f, { seg: 6, caps: true });
      F.rbox(0.26, -0.006, 0.05, 0.13, 0.05, 0.05, 0.015, senf);
    });
  });
  // der Taschenrechner mit Schweißband und Bleistift
  b.organisch(() => b.xf([0.46, 0.03, 0.14], [0, -0.32, 0], 1, () => {
    for (const s of [-1, 1]) {
      F.rod([s * 0.09, 0.04, 0.0], [s * 0.09, 0.15, 0.0], 0.03, tinte, { seg: 7, caps: true });
      F.ball(s * 0.095, 0.036, 0.035, 0.055, rot, { ...rund, sy: 0.65, sz: 1.35 });
    }
    F.rbox(0, 0.13, 0, 0.42, 0.62, 0.13, 0.055, PAL.door[2]);
    F.rbox(0, 0.15, 0.05, 0.38, 0.58, 0.036, 0.04, PAL.skyHorizon);
    // Anzeige mit Gesicht
    F.rbox(0, 0.5, 0.0625, 0.32, 0.19, 0.0165, 0.02, tinte);
    L.box(0, 0.514, 0.071, 0.292, 0.162, 0.004, PAL.kohl[1], { flat: true, k: 0.9 });
    b.xf([0, 0.59, 0.076], [0, 0, 0], 1.2, () => {
      augen(b, 0.06, 0.018, 0.002, 0.021);
      for (const s of [-1, 1]) F.rod([s * 0.09, 0.05, 0.002], [s * 0.04, 0.06, 0.002], 0.006, tinte, stab);
      rohr(F, [[-0.035, -0.04, 0.001], [-0.012, -0.028, 0.002], [0.012, -0.043, 0.002], [0.035, -0.03, 0.001]], 0.0055, tinte, 4, 2);
    });
    // Tasten
    for (let i = 0; i < 12; i++) F.rbox(-0.117 + (i % 4) * 0.078, 0.2 + Math.floor(i / 4) * 0.09, 0.072, 0.06, 0.065, 0.024, 0.012, i % 4 === 3 ? PAL.orange : weiss);
    // Schweißband und Tropfen
    F.rbox(0, 0.69, 0, 0.434, 0.05, 0.145, 0.055, rot);
    F.rbox(0, 0.708, 0, 0.442, 0.014, 0.153, 0.055, weiss);
    for (const [x, y, z] of [[-0.25, 0.62, 0.05], [0.25, 0.56, 0.05], [0.17, 0.81, 0.02]]) F.lathe(x, y, z, [[0, -0.026], [0.02, -0.014], [0.023, 0], [0.01, 0.03], [0, 0.044]], PAL.skyTop, { seg: 7 });
    // Arme: Bleistift hoch, Heft im Arm
    rohr(F, [[-0.21, 0.42, 0.0], [-0.31, 0.38, 0.06], [-0.28, 0.52, 0.12]], 0.02, tinte, 6, 4);
    F.ball(-0.275, 0.54, 0.125, 0.038, weiss, klein);
    b.xf([-0.275, 0.54, 0.13], [0.1, 0, 0.3], 1, () => {
      F.rod([0, -0.12, 0], [0, 0.18, 0], 0.02, PAL.signYellow, { seg: 6, caps: true });
      F.rod([0, -0.12, 0], [0, -0.18, 0], 0.02, PAL.wall[0], { r1: 0.003, seg: 6, caps: true });
      F.rod([0, 0.175, 0], [0, 0.215, 0], 0.021, rosa, { seg: 6, caps: true });
    });
    rohr(F, [[0.21, 0.42, 0.0], [0.3, 0.33, 0.06], [0.2, 0.28, 0.14]], 0.02, tinte, 6, 4);
    F.ball(0.19, 0.27, 0.145, 0.038, weiss, klein);
  }), FIGUR);
  // zerknüllte Zettel
  for (const [x, z, r] of [[0.02, 0.34, 0.06], [-0.16, 0.4, 0.045], [-0.42, 0.3, 0.055], [0.7, 0.36, 0.05]]) F.ball(x, 0.03 + r * 0.8, z, r, weiss, { ws: 6, hs: 4, fest: true, facet: true });
  return { w: 1.62, d: 1.02, h: 1.54, fleck: [1.5, 0.9] };
}

// Kehrig. Auf der Moseltour war Trier das Ziel, und Trier wurde wieder nicht erreicht. Es baumelt immer davor.
function portaesel(b) {
  const { F, lod } = b;
  // Weg mit Gras
  F.rbox(0, 0, 0, 1.7, 0.045, 0.8, 0.05, PAL.grass[1]);
  F.rbox(0, 0.036, 0.02, 1.68, 0.018, 0.42, 0.02, PAL.wall[0]);
  for (let i = 0; i < (lod ? 4 : 9); i++) F.ball(-0.75 + i * 0.187, 0.05, i % 2 ? -0.32 : 0.33, 0.045, PAL.grass[2], { ws: 6, hs: 3, fest: true, sy: 0.6 });
  // der Esel läuft nach rechts
  const grau = PAL.rindeTot[1];
  b.organisch(() => b.xf([-0.3, 0.05, 0], [0, -0.12, 0], 1, () => {
    F.ball(0, 0.47, 0, 0.23, grau, { ...stoff(lod, 20), sx: 1.42, sy: 0.95, sz: 0.88 });
    F.ball(0.03, 0.42, 0, 0.2, weiss, { ...stoff(lod, 14), sx: 1.25, sy: 0.88, sz: 0.85 });
    // vier Beine im Schritt
    for (const [x, z, k] of [[-0.2, -0.1, -0.08], [-0.17, 0.1, 0.09], [0.19, -0.1, 0.1], [0.17, 0.1, -0.07]]) {
      F.rod([x, 0.36, z], [x + k, 0.07, z], 0.066, grau, { r1: 0.05, seg: lod ? 6 : 10, caps: true });
      F.rod([x + k, 0.085, z], [x + k * 1.05, 0.0, z], 0.055, PAL.walnut, { r1: 0.062, seg: lod ? 6 : 10, caps: true });
    }
    // Schwanz
    rohr(F, [[-0.31, 0.52, 0], [-0.4, 0.44, 0.02], [-0.42, 0.3, 0.04]], 0.018, grau, 6, 4);
    F.ball(-0.425, 0.26, 0.045, 0.04, PAL.walnut, { ...klein, sy: 1.5 });
    // Hals und Kopf, die Zunge hängt schon heraus
    rohr(F, [[0.2, 0.52, 0], [0.31, 0.68, 0], [0.36, 0.8, 0.01]], (t) => 0.14 - 0.03 * t, grau, lod ? 6 : 11, 3);
    for (let i = 0; i < 5; i++) F.ball(0.12 + i * 0.045, 0.66 + i * 0.065, 0, 0.048, PAL.walnut, { ...klein, sz: 0.7 });
    b.xf([0.4, 0.88, 0.03], [0.02, 0.85, 0.05], 1.02, () => {
      F.ball(0, 0.02, 0, 0.165, grau, { ...stoff(lod, 18), sy: 1.02 });
      F.ball(0, -0.06, 0.13, 0.12, weiss, { ...stoff(lod, 16), sx: 0.95, sy: 0.8, sz: 1.15 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.04, -0.035, 0.262, 0.014, PAL.walnut, { ...winzig, sy: 1.5 });
        F.ball(s * 0.12, -0.02, 0.12, 0.03, rosa, { ...klein, sz: 0.4 });
        F.bau.xf([s * 0.085, 0.15, -0.02], [0, 0, -s * 0.38], 1, () => {
          F.ball(0, 0.13, 0, 0.15, grau, { ...rund, ws: 12, sx: 0.36, sz: 0.3 });
          F.ball(0, 0.13, 0.026, 0.11, rosa, { ...rund, sx: 0.3, sz: 0.24 });
        });
      }
      augen(b, 0.07, 0.065, 0.142, 0.026);
      rohr(F, [[-0.06, -0.105, 0.232], [0, -0.13, 0.25], [0.06, -0.105, 0.232]], 0.0075, tinte, 5, 3);
      F.ball(0.025, -0.15, 0.24, 0.036, PAL.roeschen[1], { ...klein, sy: 1.4, sz: 0.4 });
      F.ball(0, 0.18, 0.03, 0.055, PAL.walnut, klein);
    });
    // Satteldecke und Packtaschen
    F.ball(-0.02, 0.51, 0, 0.225, rot, { ...stoff(lod, 18), sx: 0.85, sy: 0.92, sz: 1.0, lat: [-0.05, Math.PI / 2] });
    F.torus(-0.02, 0.5, 0, 0.226, 0.014, senf, { seg: lod ? 9 : 22, tube: 4, sx: 0.85 });
    F.rbox(-0.03, 0.34, 0.215, 0.24, 0.22, 0.09, 0.03, PAL.walnut);
    F.rbox(-0.03, 0.46, 0.225, 0.25, 0.11, 0.095, 0.03, hellholz);
    F.ball(-0.03, 0.47, 0.277, 0.018, PAL.gold, klein);
  }), FIGUR);
  // die Angelrute steckt im Sattel, vorn hängt die Porta Nigra
  rohr(F, [[-0.34, 0.74, 0], [-0.1, 1.2, 0.0], [0.25, 1.46, 0.02], [0.56, 1.44, 0.04]], (t) => 0.019 - 0.01 * t, hellholz, 6, 5);
  F.rod([0.56, 1.44, 0.04], [0.56, 0.98, 0.04], 0.0045, weiss, { seg: 3, caps: true });
  b.xf([0.56, 0.5, 0.04], [0, -0.32, 0.05], 1, () => {
    const stein = PAL.asphalt;
    for (const s of [-1, 1]) {
      F.rod([s * 0.17, 0, 0.03], [s * 0.17, s < 0 ? 0.48 : 0.36, 0.03], 0.085, stein, { seg: lod ? 8 : 16, caps: true });
      F.rbox(s * 0.17, 0, -0.05, 0.17, s < 0 ? 0.48 : 0.36, 0.13, 0.012, stein);
    }
    F.rbox(0, 0.13, -0.02, 0.2, 0.24, 0.14, 0.01, stein);
    F.rbox(0, 0, -0.02, 0.05, 0.14, 0.14, 0.008, stein);
    for (const y of [0.12, 0.235, 0.35]) F.rbox(0, y, 0.0, y > 0.3 ? 0.46 : 0.5, 0.016, 0.22, 0.006, PAL.cobble);
    // Fensterbögen
    for (const [x, y, z] of [[-0.17, 0.16, 0.112], [0.17, 0.16, 0.112], [-0.17, 0.275, 0.112], [0.17, 0.275, 0.112], [-0.17, 0.39, 0.112], [-0.05, 0.16, 0.052], [0.05, 0.16, 0.052], [-0.05, 0.275, 0.052], [0.05, 0.275, 0.052]]) {
      F.rbox(x, y, z, 0.044, 0.04, 0.012, 0.004, tinte);
      F.ball(x, y + 0.04, z, 0.022, tinte, { ...winzig, ws: 7, hs: 3, sz: 0.27 });
    }
    // Öse und Glöckchen
    rohr(F, [[-0.17, 0.48, 0.0], [-0.02, 0.5, 0.0], [0.17, 0.36, 0.0]], 0.006, weiss, 4, 2);
  });
  return { w: 1.72, d: 0.82, h: 1.5, fleck: [1.6, 0.72] };
}

// Traben-Trarbach. „Dann mache ich auch bald in meinem Rucksack einen Bunker“, für die ganze Streamingtechnik.
function rucksackbunker(b) {
  const { F, L, lod } = b;
  F.lathe(0, 0, 0, [[0.82, 0], [0.8, 0.035], [0.6, 0.055], [0, 0.06]], PAL.earth, { seg: lod ? 12 : 26, sz: 0.62 });
  // der Rucksack aus Beton
  b.organisch(() => b.xf([-0.06, 0.05, -0.08], [0, 0.1, 0], 1, () => {
    F.rbox(0, 0, 0, 0.74, 0.86, 0.44, 0.12, PAL.concrete);
    F.ball(0, 0.84, 0, 0.36, PAL.concrete, { ...stoff(lod, 22), sy: 0.44, sz: 0.6 });
    // Schalungsfugen und Ankerlöcher
    F.rbox(0, 0.28, 0, 0.746, 0.012, 0.446, 0.12, PAL.granite);
    // Riemen und Schnallen über der Klappe
    for (const s of [-1, 1]) {
      F.rbox(s * 0.27, 0.05, 0.215, 0.055, 0.78, 0.024, 0.008, PAL.fir);
      F.rbox(s * 0.27, 0.62, 0.225, 0.085, 0.07, 0.024, 0.01, chrom);
      F.rbox(s * 0.27, 0.636, 0.234, 0.045, 0.038, 0.016, 0.004, tinte);
      // Seitentasche mit Sandsack-Rolle
      F.rbox(s * 0.41, 0.06, 0.02, 0.14, 0.34, 0.28, 0.05, PAL.granite);
      F.rbox(s * 0.415, 0.34, 0.02, 0.155, 0.07, 0.295, 0.03, PAL.concrete);
      // Schulterriemen hinten
      rohr(F, [[s * 0.2, 0.84, -0.2], [s * 0.27, 0.72, -0.34], [s * 0.28, 0.4, -0.36], [s * 0.24, 0.12, -0.21]], 0.03, PAL.fir, lod ? 5 : 8, 4);
    }
    // die Tresortür vorn, einen Spalt offen, aus dem zwei Augen schauen
    F.rod([0, 0.38, 0.2], [0, 0.38, 0.235], 0.21, PAL.granite, { seg: lod ? 11 : 28, caps: true });
    F.rod([0, 0.38, 0.22], [0, 0.38, 0.242], 0.17, tinte, { seg: lod ? 11 : 28, caps: true });
    for (const s of [-1, 1]) {
      L.ball(-0.02 + s * 0.05, 0.4, 0.243, 0.035, weiss, { ...rund, sz: 0.3, ...schein });
      F.ball(-0.015 + s * 0.05, 0.398, 0.252, 0.016, tinte, { ...winzig, ws: 7, hs: 3, sz: 0.4 });
    }
    b.xf([0.19, 0.38, 0.25], [0, 0.95, 0], 1, () => {
      F.rod([-0.18, 0, 0], [-0.18, 0, 0.05], 0.18, chrom, { seg: lod ? 11 : 28, caps: true });
      F.rod([-0.18, 0, 0.04], [-0.18, 0, 0.065], 0.14, PAL.darkMetal, { seg: lod ? 11 : 28, caps: true });
      if (!lod) for (let i = 0; i < 8; i++) F.ball(-0.18 + Math.sin(i * TAU / 8 + 0.2) * 0.16, Math.cos(i * TAU / 8 + 0.2) * 0.16, 0.05, 0.012, PAL.granite, { ...winzig, sz: 0.6 });
      // Handrad
      ring(F, -0.18, 0, 0.1, 0.075, 0.011, PAL.gold, 9);
      for (let i = 0; i < 3; i++) F.rod([-0.18 - Math.sin(i * TAU / 6) * 0.075, -Math.cos(i * TAU / 6) * 0.075, 0.1], [-0.18 + Math.sin(i * TAU / 6) * 0.075, Math.cos(i * TAU / 6) * 0.075, 0.1], 0.008, PAL.gold, stab);
      F.rod([-0.18, 0, 0.06], [-0.18, 0, 0.115], 0.018, PAL.gold, { seg: 7, caps: true });
    });
    // Tarnnetz-Blätter obenauf
    for (let i = 0; i < (lod ? 5 : 12); i++) F.ball(Math.sin(i * 2.4) * 0.07 * Math.sqrt(i), 0.99 - i * 0.006, Math.cos(i * 2.4) * 0.045 * Math.sqrt(i), 0.05, [PAL.fir, gruen, PAL.kohl[0]][i % 3], { ...winzig, ws: 6, hs: 3, sy: 0.4, laub: false });
  }), true);
  // das Sehrohr schaut heraus
  F.rod([0.12, 0.95, -0.08], [0.12, 1.42, -0.08], 0.04, PAL.darkMetal, { seg: lod ? 7 : 14, caps: true });
  F.torus(0.12, 1.12, -0.08, 0.043, 0.012, chrom, { seg: lod ? 7 : 14, tube: 5 });
  F.ball(0.12, 1.42, -0.08, 0.055, PAL.darkMetal, rund);
  F.rod([0.12, 1.42, -0.08], [0.04, 1.42, 0.06], 0.05, PAL.darkMetal, { seg: lod ? 7 : 14, caps: true });
  b.xf([0.03, 1.42, 0.07], [0, -0.52, 0], 1, () => {
    F.rod([0, 0, 0], [0, 0, 0.018], 0.058, chrom, { seg: lod ? 8 : 18, caps: true });
    F.ball(0, 0, 0.012, 0.047, weiss, { ...rund, sz: 0.5 });
    F.ball(-0.006, 0.004, 0.032, 0.021, tinte, { ...klein, sz: 0.4 });
  });
  // Antenne mit rotem Licht
  F.rod([-0.26, 0.9, -0.12], [-0.3, 1.5, -0.14], 0.01, tinte, stab);
  L.ball(-0.3, 1.515, -0.14, 0.026, rot, { ...klein, ...schein });
  for (const r of [0.06, 0.1]) for (const s of [-1, 1]) rohr(F, Array.from({ length: 4 }, (_, i) => [-0.3 + s * Math.cos((i / 3 - 0.5) * 1.3) * r, 1.515 + Math.sin((i / 3 - 0.5) * 1.3) * r, -0.14]), 0.006, blau, 5, 2);
  for (const s of [-1, 1]) F.rod([-0.3, 1.515, -0.14], [-0.3 + s * 0.1, 1.515, -0.14], 0.0035, blau, { seg: 3, caps: true });
  // Sandsäcke davor
  b.organisch(() => {
    for (const [x, y, z, w] of [[-0.5, 0.1, 0.27, 0.35], [-0.25, 0.1, 0.36, 0.08], [0.02, 0.1, 0.38, -0.04], [0.5, 0.1, 0.26, -0.4], [-0.39, 0.205, 0.31, 0.2], [-0.12, 0.205, 0.37, 0.02]]) b.xf([x, y, z], [0, w, 0], 1, () => {
      F.ball(0, 0, 0, 0.135, PAL.wall[0], { ...rund, ws: 12, sy: 0.46, sz: 0.6 });
      F.ball(0.13, 0, 0, 0.032, PAL.wood, { ...winzig, sy: 0.8 });
    });
  }, true);
  // Mikrofon und Kabel stehen schon in Deckung
  F.rod([0.3, 0.06, 0.36], [0.3, 0.2, 0.36], 0.026, tinte, { seg: 7, caps: true });
  F.ball(0.3, 0.24, 0.36, 0.055, chrom, rund);
  rohr(F, [[0.3, 0.07, 0.36], [0.2, 0.07, 0.42], [0.08, 0.068, 0.3], [0.05, 0.12, 0.2], [0.0, 0.26, 0.16]], 0.01, tinte, 5, 4);
  return { w: 1.66, d: 1.04, h: 1.6, fleck: [1.5, 0.92] };
}

// Haunetal. Von unten war die Burg selbst mit der Drohne kaum zu sehen. Jetzt sucht sie mit der Lupe.
function drohnenblick(b) {
  const { F, L, lod } = b;
  // der Burgberg
  b.organisch(() => {
    F.lathe(0, 0, 0, [[0.84, 0], [0.8, 0.05], [0.66, 0.1], [0, 0.11]], PAL.grass[1], { seg: lod ? 12 : 26, sz: 0.62 });
    F.lathe(0.28, 0.06, -0.1, [[0.46, 0], [0.4, 0.12], [0.26, 0.3], [0.14, 0.42], [0, 0.46]], PAL.grass[2], { seg: lod ? 10 : 22, sz: 0.76 });
  }, true);
  // Tannen, dazwischen eine winzige Burg
  const tanne = (x, y, z, h) => {
    if (!lod) F.rod([x, y - 0.02, z], [x, y + h * 0.25, z], h * 0.05, holz, stab);
    for (let i = 0; i < 3; i++) F.rod([x, y + h * (0.14 + i * 0.24), z], [x, y + h * (0.5 + i * 0.25), z], h * (0.24 - i * 0.055), i % 2 ? PAL.conifer[1] : PAL.conifer[0], { r1: 0.002, seg: lod ? 5 : 8, caps: true });
  };
  for (const [x, y, z, h] of [[0.02, 0.28, 0.02, 0.26], [0.13, 0.36, 0.06, 0.24], [0.46, 0.34, 0.06, 0.27], [0.57, 0.24, 0.0, 0.25], [0.3, 0.22, 0.17, 0.2], [0.62, 0.13, 0.16, 0.24], [-0.02, 0.14, 0.2, 0.22], [0.16, 0.18, 0.2, 0.18], [0.45, 0.2, 0.19, 0.19], [0.1, 0.34, -0.22, 0.26], [0.5, 0.3, -0.2, 0.28]]) tanne(x, y, z, h);
  b.xf([0.3, 0.49, -0.06], [0, 0.1, 0], 1, () => {
    F.rod([-0.055, 0, 0], [-0.055, 0.17, 0], 0.036, PAL.stone, { seg: lod ? 6 : 10, caps: true });
    F.rod([-0.055, 0.165, 0], [-0.055, 0.235, 0], 0.046, PAL.roof[0], { r1: 0.002, seg: lod ? 6 : 10, caps: true });
    F.rbox(0.03, 0, 0, 0.15, 0.1, 0.09, 0.008, PAL.stone);
    for (let i = 0; i < 4; i++) F.box(-0.025 + i * 0.037, 0.098, 0, 0.02, 0.022, 0.09, PAL.stone);
    F.rbox(0.035, 0, 0.042, 0.034, 0.055, 0.012, 0.004, tinte);
    F.box(-0.055, 0.1, 0.034, 0.014, 0.03, 0.008, tinte);
    F.rod([-0.055, 0.23, 0], [-0.055, 0.29, 0], 0.003, tinte, { seg: 3, caps: true });
    F.tri([-0.055, 0.29, 0], [-0.055, 0.262, 0], [-0.01, 0.276, 0], rot, { beide: true });
  });
  // die Drohne: vier Arme, zusammengekniffene Augen
  const [dx, dy, dz] = [-0.34, 1.02, 0.02];
  F.rod([dx, 0.1, dz - 0.06], [dx, dy - 0.05, dz - 0.03], 0.008, weiss, { seg: 4, caps: true });
  b.organisch(() => b.xf([dx, dy, dz], [0.02, -0.5, -0.06], 1, () => {
    F.ball(0, 0, 0, 0.17, weiss, { ...stoff(lod, 22), sy: 0.72, sz: 1.05 });
    F.ball(0, -0.012, 0.055, 0.135, PAL.darkMetal, { ...stoff(lod, 18), sy: 0.68, sz: 1.0 });
    for (const [s, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      F.rod([s * 0.1, 0.04, v * 0.08], [s * 0.31, 0.08, v * 0.2], 0.022, weiss, { r1: 0.017, seg: 7, caps: true });
      F.rod([s * 0.31, 0.06, v * 0.2], [s * 0.31, 0.125, v * 0.2], 0.03, PAL.darkMetal, { seg: lod ? 6 : 10, caps: true });
      // Rotor als zwei Blätter mit Schutzring
      F.bau.xf([s * 0.31, 0.13, v * 0.2], [0, s * v * 0.7 + 0.4, 0], 1, () => {
        for (const k of [-1, 1]) F.ball(k * 0.07, 0, 0, 0.075, blau, { ...winzig, ws: 8, hs: 2, sy: 0.1, sz: 0.26 });
        if (!lod) F.ball(0, 0.006, 0, 0.018, rot, winzig);
      });
      F.torus(s * 0.31, 0.12, v * 0.2, 0.158, 0.008, tinte, { seg: lod ? 8 : 20, tube: 4 });
      L.ball(s * 0.31, 0.055, v * 0.2, 0.016, v > 0 ? PAL.kohl[1] : rot, { ...winzig, ...schein });
    }
    // ein Auge zu, eins groß hinter der Lupe
    rohr(F, [[0.085, 0.022, 0.166], [0.058, 0.01, 0.182], [0.028, 0.022, 0.188]], 0.009, weiss, 5, 3);
    F.rod([0.095, 0.052, 0.155], [0.025, 0.042, 0.186], 0.009, weiss, stab);
    F.ball(-0.062, 0.02, 0.17, 0.05, weiss, { ...rund, ws: 14, sz: 0.4 });
    F.ball(-0.058, 0.014, 0.188, 0.026, tinte, { ...klein, sz: 0.4 });
    rohr(F, [[-0.03, -0.045, 0.186], [0.0, -0.036, 0.19], [0.035, -0.047, 0.185]], 0.007, weiss, 5, 2);
    F.bau.xf([-0.068, 0.018, 0.225], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.078, 0.012, PAL.gold, { seg: lod ? 9 : 22, tube: 6 }));
    F.rod([-0.1, -0.058, 0.225], [-0.16, -0.19, 0.21], 0.016, holz, { seg: 6, caps: true });
    rohr(F, [[-0.13, -0.05, 0.06], [-0.2, -0.14, 0.12], [-0.15, -0.16, 0.2]], 0.014, tinte, 6, 4);
    F.ball(-0.148, -0.16, 0.208, 0.028, weiss, klein);
    // Kufen
    for (const s of [-1, 1]) rohr(F, [[s * 0.07, -0.09, -0.05], [s * 0.11, -0.17, -0.06], [s * 0.115, -0.18, 0.06]], 0.011, tinte, 5, 3);
  }), FIGUR);
  // ein Wegweiser: Burg, und der Pfeil zeigt steil nach oben
  F.rod([-0.6, 0.06, 0.2], [-0.6, 0.56, 0.2], 0.018, holz, { seg: 6, caps: true });
  b.xf([-0.6, 0.42, 0.225], [0, 0.1, 0], 1, () => {
    F.rbox(0, 0, 0, 0.22, 0.24, 0.022, 0.012, hellholz);
    F.rod([-0.045, 0.05, 0.015], [0.015, 0.15, 0.015], 0.011, weiss, stab);
    F.tri([-0.012, 0.165, 0.017], [0.04, 0.132, 0.017], [0.048, 0.198, 0.017], weiss, { beide: true });
  });
  return { w: 1.76, d: 1.06, h: 1.22, fleck: [1.5, 0.9] };
}

// Rumia. Auf dem leeren Parkplatz ging ein Licht nach dem anderen aus. Zeit, ins Bett zu gehen.
function schlaflampe(b) {
  const { F, L, lod } = b;
  // drei Stellplätze
  F.rbox(0, 0, 0, 1.62, 0.04, 1.0, 0.02, PAL.asphaltNeben);
  for (const x of [-0.72, -0.24, 0.24, 0.72]) F.box(x, 0.0365, 0.08, 0.035, 0.007, 0.74, weiss);
  F.box(0, 0.036, -0.29, 1.47, 0.007, 0.035, weiss);
  // zwei Laternen: eine schläft tief, die kleine gähnt noch
  const laterne = (x, z, h, bieg, k, tun) => {
    F.lathe(x, 0.035, z, [[0.13 * k, 0], [0.12 * k, 0.05], [0.05 * k, 0.1], [0.036 * k, 0.16]], PAL.patina, { seg: lod ? 8 : 18 });
    const kx = x + bieg * 0.34;
    rohr(F, [[x, 0.12, z], [x, h * 0.6, z], [x + bieg * 0.05, h * 0.92, z + 0.01], [x + bieg * 0.2, h, z + 0.06], [kx, h * 0.93, z + 0.12]], 0.034 * k, PAL.patina, lod ? 6 : 10, 5);
    b.organisch(() => b.xf([kx, h * 0.86, z + 0.13], [0.24, -0.08, -bieg * 0.2], k, () => {
      // der Schirm als Kopf
      F.lathe(0, -0.08, 0, [[0.25, 0], [0.26, 0.02], [0.2, 0.14], [0.1, 0.21], [0, 0.22]], PAL.patina, { seg: lod ? 10 : 24 });
      F.ball(0, -0.11, 0, 0.205, PAL.wall[0], { ...stoff(lod, 20), sy: 0.92 });
      tun();
    }), FIGUR);
  };
  laterne(-0.44, -0.2, 1.42, 1, 1, () => {
    for (const s of [-1, 1]) {
      rohr(F, [[s * 0.115, -0.105, 0.172], [s * 0.078, -0.13, 0.192], [s * 0.042, -0.105, 0.202]], 0.0105, tinte, 5, 3);
      F.ball(s * 0.125, -0.165, 0.155, 0.032, rosa, { ...klein, sz: 0.4 });
    }
    F.ball(0.0, -0.19, 0.187, 0.026, PAL.roeschen[0], { ...klein, sz: 0.4 });
    // die Schlafmütze hängt herunter
    rohr(F, [[0, 0.1, 0], [0.03, 0.24, -0.01], [0.15, 0.29, 0.02], [0.27, 0.2, 0.05], [0.3, 0.06, 0.07]], (t) => 0.135 - 0.1 * t, blau, lod ? 7 : 12, 5);
    F.torus(0, 0.1, 0, 0.142, 0.03, weiss, { seg: lod ? 9 : 20, tube: 6 });
    F.ball(0.305, 0.02, 0.075, 0.048, PAL.signYellow, rund);
    if (!lod) for (const [x, y, z] of [[0.0, 0.2, 0.125], [0.1, 0.29, 0.1], [0.2, 0.26, 0.108]]) F.ball(x, y, z, 0.02, weiss, { ...winzig, sz: 0.6 });
  });
  laterne(0.6, -0.26, 0.96, -1, 0.78, () => {
    // ihr Licht glimmt noch, sie gähnt
    L.ball(0, -0.112, 0.004, 0.2, PAL.brass, { ...stoff(lod, 18), sy: 0.92, ...schein });
    for (const s of [-1, 1]) {
      F.rod([s * 0.115, -0.085, 0.175], [s * 0.05, -0.075, 0.203], 0.0115, tinte, stab);
      F.ball(s * 0.13, -0.155, 0.158, 0.03, rosa, { ...klein, sz: 0.4 });
    }
    F.ball(0, -0.185, 0.182, 0.048, PAL.roeschen[0], { ...rund, sy: 1.25, sz: 0.4 });
    F.ball(0, -0.205, 0.198, 0.028, rosa, { ...klein, sz: 0.4 });
  });
  // drei Z steigen auf, jedes größer als das vorige
  let vor = [-0.02, 1.36, -0.02];
  for (const [x, y, k] of [[0.12, 1.44, 0.05], [0.24, 1.56, 0.07], [0.4, 1.7, 0.095]]) {
    const z = 0.0;
    for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [-1, -1]], [[-1, -1], [1, -1]]]) F.rod([x + p[0] * k * 0.8, y + p[1] * k, z], [x + q[0] * k * 0.8, y + q[1] * k, z], k * 0.19, blau, { seg: lod ? 4 : 6, caps: true });
    F.rod(vor, [x - k * 0.8, y - k, z], 0.0035, blau, { seg: 3, caps: true });
    vor = [x + k * 0.8, y + k, z];
  }
  // der vergessene Einkaufswagen hat sich zugedeckt
  b.xf([-0.02, 0.04, 0.24], [0, -0.35, 0], 1, () => {
    for (const [x, z] of [[-0.17, -0.1], [0.17, -0.1], [-0.17, 0.1], [0.17, 0.1]]) {
      F.rod([x, 0.035, z - 0.012], [x, 0.035, z + 0.012], 0.034, tinte, { seg: lod ? 6 : 12, caps: true });
      F.rod([x, 0.05, z], [x * 0.9, 0.17, z], 0.009, chrom, stab);
    }
    F.rod([-0.17, 0.115, -0.1], [0.17, 0.115, -0.1], 0.008, chrom, stab);
    F.rod([-0.17, 0.115, 0.1], [0.17, 0.115, 0.1], 0.008, chrom, stab);
    const korb = (x, y) => [[-0.17 - y * 0.12, 0.17 + y], [0.17 + y * 0.32, 0.17 + y]][x];
    for (const y of [0, 0.075, 0.15, 0.225]) {
      const [[x0, h], [x1]] = [korb(0, y), korb(1, y)];
      const t = 0.115 + y * 0.2;
      const r = y > 0.2 ? 0.011 : 0.0055;
      for (const s of [-1, 1]) F.rod([x0, h, s * t], [x1, h, s * t], r, chrom, stab);
      for (const x of [x0, x1]) F.rod([x, h, -t], [x, h, t], r, chrom, stab);
    }
    for (let i = 0; i < (lod ? 3 : 7); i++) {
      const u = i / (lod ? 2 : 6);
      for (const s of [-1, 1]) F.rod([-0.17 + u * 0.34, 0.17, s * 0.115], [-0.197 + u * 0.439, 0.395, s * 0.16], 0.0045, chrom, { seg: 3, caps: true });
    }
    if (!lod) for (let i = 0; i < 4; i++) F.rod([-0.17, 0.17, -0.08 + i * 0.053], [0.17, 0.17, -0.08 + i * 0.053], 0.0045, chrom, { seg: 3, caps: true });
    F.rod([-0.2, 0.41, -0.17], [-0.2, 0.41, 0.17], 0.018, rot, { seg: 7, caps: true });
    // Decke mit Flicken
    b.organisch(() => {
      F.ball(0.03, 0.34, 0, 0.19, PAL.roeschen[1], { ...stoff(lod, 18), sx: 1.12, sy: 0.6, sz: 0.76 });
      F.ball(-0.12, 0.41, 0.0, 0.075, weiss, { ...rund, sx: 0.8, sy: 0.6, sz: 1.5 });
    }, true);
  });
  return { w: 1.64, d: 1.02, h: 1.84, fleck: [1.5, 0.9] };
}

// Laboe. Kitesurfer schauen, den Parkschein vergessen, und der Chat wettet auf den Strafzettel: 20 €.
function kiteschein(b) {
  const { F, lod } = b;
  // Strand und eine große Welle
  F.rbox(0, 0, 0, 1.68, 0.045, 0.98, 0.05, PAL.wall[0]);
  b.organisch(() => {
    F.lathe(-0.12, 0.03, 0.0, [[0.66, 0], [0.62, 0.05], [0.45, 0.085], [0, 0.1]], PAL.water, { seg: lod ? 12 : 26, sz: 0.62 });
    // der Wellenkamm rollt nach rechts über
    const n = lod ? 7 : 14;
    const profil = [[-0.6, 0.06], [-0.34, 0.14], [-0.12, 0.3], [0.04, 0.42], [0.16, 0.44], [0.22, 0.36], [0.15, 0.33], [0.09, 0.22], [0.14, 0.1], [0.3, 0.06]];
    const z = (i) => -0.32 + (i / n) * 0.5;
    const k = (i) => Math.sqrt(Math.max(0.12, Math.sin(((i + 0.6) / (n + 1.2)) * Math.PI)));
    const p = (j, i) => [-0.14 + profil[j][0] * (0.85 + 0.15 * k(i)), 0.05 + (profil[j][1] - 0.05) * k(i), z(i)];
    for (let i = 0; i < n; i++) for (let j = 0; j + 1 < profil.length; j++) F.quad(p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i), j > 2 && j < 6 ? weiss : j > 5 ? PAL.water : blau, { beide: true });
    for (const i of [0, n]) for (let j = 1; j + 1 < profil.length; j++) F.tri(p(0, i), p(j, i), p(j + 1, i), blau, { beide: true });
    for (let i = 0; i < (lod ? 4 : 9); i++) F.ball(0.12 + 0.03 * Math.sin(i * 2), 0.05 + 0.36 * k((i * n) / 9 + 0.5), z((i * n) / 9 + 0.4), 0.045, weiss, klein);
  }, true);
  // die Möwe auf dem Brett, tief in den Knien
  b.organisch(() => b.xf([-0.36, 0.33, 0.06], [0, 0.35, 0.42], 1, () => {
    F.ball(0.02, 0, 0, 0.36, rot, { ...rund, ws: 16, sx: 1, sy: 0.06, sz: 0.3 });
    F.ball(0.02, 0.012, 0, 0.3, weiss, { ...rund, ws: 14, sx: 1, sy: 0.045, sz: 0.1 });
    b.xf([0, 0.02, 0], [0, 0, -0.3], 0.94, () => {
      F.ball(0, 0.24, 0, 0.15, weiss, { ...stoff(lod, 18), sy: 1.15, sx: 1.0 });
      F.ball(-0.045, 0.26, -0.01, 0.145, PAL.concrete, { ...stoff(lod, 14), sy: 1.05, sx: 0.92, sz: 0.98 });
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.06, 0.13, 0.02], [s * 0.12, 0.07, 0.04], [s * 0.13, 0.01, 0.02]], 0.017, PAL.orange, 6, 3);
        F.ball(s * 0.135, 0.018, 0.04, 0.045, PAL.orange, { ...klein, sy: 0.35, sz: 1.3 });
      }
      b.xf([0.03, 0.48, 0.03], [-0.25, 0.25, 0], 0.82, () => {
        kopf(b, weiss, { ohr: 'ohne', mund: 'schnabel' });
        // Taucherbrille hochgeschoben, Haarsträhne im Wind
        F.torus(0, 0.095, -0.01, 0.178, 0.018, tinte, { seg: lod ? 8 : 18, tube: 5 });
        F.rbox(0, 0.075, 0.165, 0.2, 0.075, 0.05, 0.025, blau);
        for (const k of [-1, 0, 1]) rohr(F, [[0, 0.18, -0.02], [-0.08, 0.24 + k * 0.03, -0.04], [-0.17, 0.23 + k * 0.05, -0.05]], 0.011, weiss, 5, 3);
      });
      // Flügel greifen die Lenkstange
      for (const s of [-1, 1]) rohr(F, [[0.05, 0.33, s * 0.12], [0.2, 0.32, s * 0.16], [0.28, 0.42, s * 0.09]], (t) => 0.05 - 0.018 * t, PAL.concrete, lod ? 5 : 8, 4);
      F.rod([0.29, 0.43, -0.17], [0.29, 0.43, 0.17], 0.013, tinte, { seg: 6, caps: true });
    });
  }), FIGUR);
  // der Strafzettel als Drachen, vier Leinen
  const [zx, zy, zz] = [0.5, 1.24, 0.06];
  b.xf([zx, zy, zz], [-0.12, -0.3, -0.2], 1, () => {
    const n = lod ? 4 : 10;
    const [w, h] = [0.56, 0.62];
    const p = (i, y, t = 0) => {
      const u = i / n - 0.5;
      return [u * w, y * h, 0.09 * (1 - 4 * u * u) - 0.045 + t];
    };
    for (let i = 0; i < n; i++) {
      F.quad(p(i, -0.5), p(i + 1, -0.5), p(i + 1, 0.5), p(i, 0.5), PAL.signYellow, { beide: true });
      F.quad(p(i, 0.32, 0.004), p(i + 1, 0.32, 0.004), p(i + 1, 0.5, 0.004), p(i, 0.5, 0.004), rot, { beide: true });
    }
    for (const y of [-0.5, 0.5]) rohr(F, Array.from({ length: 5 }, (_, i) => p((i * n) / 4, y)), 0.013, blau, 5, 2);
    for (const i of [0, n]) F.rod(p(i, -0.5), p(i, 0.5), 0.011, blau, stab);
    pinselzahl(F, '20 €', -0.008, -0.05, 0.056, 0.165, 0.014, tinte);
    for (const [y, l] of [[-0.24, 0.3], [-0.33, 0.22]]) F.rod([-l / 2, y * h, 0.044], [l / 2, y * h, 0.044], 0.006, PAL.granite, { seg: 4, caps: true });
    // bunter Schweif
    for (let i = 0; i < 4; i++) F.bau.xf([0.03 * Math.sin(i * 2), -0.37 - i * 0.07, 0.03], [0, 0, 0.5 * Math.sin(i * 1.7)], 1, () => {
      for (const s of [-1, 1]) F.tri([0, 0, 0], [s * 0.05, 0.026, 0], [s * 0.05, -0.026, 0], [rot, blau, gruen, PAL.orange][i], { beide: true });
    });
    F.rod([0, -0.3, 0.03], [0.02, -0.6, 0.03], 0.004, tinte, { seg: 3, caps: true });
  });
  for (const [z0, z1, y1, x1] of [[-0.1, -0.12, 0.98, 0.24], [0.16, 0.2, 0.94, 0.27], [-0.06, -0.06, 1.5, 0.3], [0.12, 0.12, 1.52, 0.38]]) F.rod(z0 < 0 ? [-0.204, 0.785, -0.136] : [-0.114, 0.785, 0.11], [x1, y1, 0.04 + z1], 0.0035, weiss, { seg: 3, caps: true });
  // Muscheln und eine Schaufel am Strand
  for (const [x, z, f] of [[0.62, 0.36, rosa], [0.72, 0.22, weiss], [0.46, 0.41, PAL.wall[1]]]) F.ball(x, 0.052, z, 0.045, f, { ...klein, sy: 0.5 });
  return { w: 1.72, d: 1, h: 1.62, fleck: [1.55, 0.9] };
}

// Striche für das Ortsschild, je Buchstabe im Feld 0,6 breit und 1 hoch
const STRICHE = {
  H: [[[0, 0], [0, 1]], [[0.6, 0], [0.6, 1]], [[0, 0.5], [0.6, 0.5]]],
  E: [[[0, 0], [0, 1]], [[0, 1], [0.52, 1]], [[0, 0.5], [0.44, 0.5]], [[0, 0], [0.52, 0]]],
  N: [[[0, 0], [0, 1]], [[0, 1], [0.6, 0]], [[0.6, 0], [0.6, 1]]],
  I: [[[0.3, 0], [0.3, 1]]],
  G: [[[0.58, 0.8], [0.44, 0.98], [0.16, 0.98], [0, 0.75], [0, 0.25], [0.16, 0.02], [0.44, 0.02], [0.58, 0.2], [0.58, 0.45]], [[0.58, 0.45], [0.33, 0.45]]],
  S: [[[0.55, 0.82], [0.4, 0.98], [0.15, 0.98], [0.03, 0.78], [0.13, 0.57], [0.45, 0.45], [0.57, 0.22], [0.42, 0.02], [0.15, 0.02], [0.02, 0.18]]],
  D: [[[0, 0], [0, 1]], [[0, 1], [0.35, 1], [0.58, 0.75], [0.58, 0.25], [0.35, 0], [0, 0]]],
  O: [[[0.3, 1], [0.05, 0.85], [0, 0.5], [0.05, 0.15], [0.3, 0], [0.55, 0.15], [0.6, 0.5], [0.55, 0.85], [0.3, 1]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.42, 1], [0.56, 0.86], [0.56, 0.64], [0.42, 0.5], [0, 0.5]], [[0.28, 0.5], [0.6, 0]]],
  F: [[[0, 0], [0, 1]], [[0, 1], [0.54, 1]], [[0, 0.52], [0.44, 0.52]]],
};

// Hennigsdorf. Bei der Abstimmung gewann „Henningsdorf“. Das eine N ist seither übrig.
function buchstaben(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.64, 0.05, 0.9, 0.04, PAL.cobble);
  // das Ortsschild
  b.xf([0, 0.04, -0.24], [0, 0.04, 0], 1, () => {
    for (const s of [-1, 1]) F.rod([s * 0.62, 0, 0], [s * 0.62, 1.42, 0], 0.024, chrom, { seg: lod ? 6 : 12, caps: true });
    F.rbox(0, 0.92, 0.035, 1.5, 0.44, 0.03, 0.03, tinte);
    F.rbox(0, 0.935, 0.045, 1.47, 0.41, 0.025, 0.025, PAL.signYellow);
    const wort = 'HENNIGSDORF';
    const [h, breit] = [0.19, 0.122];
    if (lod) for (let i = 0; i < wort.length; i++) F.box(-0.61 + i * breit, 1.05, 0.058, 0.075, h, 0.004, tinte);
    else [...wort].forEach((c, i) => {
      for (const zug of STRICHE[c]) for (let j = 0; j + 1 < zug.length; j++) {
        const [p, q] = [zug[j], zug[j + 1]].map(([x, y]) => [-0.65 + i * breit + x * 0.128, 1.05 + y * h, 0.0585]);
        F.rod(p, q, 0.0105, tinte, { seg: 4, caps: true });
      }
    });
    // zwischen I und G ein roter Haken: hier wollte es hinein
    F.rod([-0.045, 1.005, 0.06], [-0.045 - 0.028, 0.965, 0.06], 0.008, rot, stab);
    F.rod([-0.045, 1.005, 0.06], [-0.045 + 0.028, 0.965, 0.06], 0.008, rot, stab);
  });
  // das überzählige N sitzt auf seinem Koffer
  b.organisch(() => b.xf([0.14, 0.05, 0.14], [0, -0.16, 0], 1, () => {
    F.rbox(0, 0, -0.02, 0.44, 0.24, 0.22, 0.04, PAL.door[1]);
    for (const s of [-1, 1]) F.rbox(s * 0.14, -0.0005, -0.02, 0.04, 0.245, 0.228, 0.01, PAL.walnut);
    F.rbox(0, 0.1, 0.092, 0.07, 0.05, 0.014, 0.008, PAL.brass);
    b.xf([0, 0.24, -0.01], [0, 0, 0.05], 1, () => {
      // die drei Balken des Buchstabens
      F.rbox(-0.17, 0, 0, 0.11, 0.56, 0.13, 0.03, tinte);
      F.rbox(0.17, 0, 0, 0.11, 0.56, 0.13, 0.03, tinte);
      F.extrude([[-0.215, 0.555], [-0.1, 0.555], [0.215, 0.005], [0.1, 0.005]].reverse(), -0.055, 0.055, tinte);
      // Gesicht auf dem Schrägbalken
      b.xf([-0.01, 0.31, 0.062], [0, 0, 0], 1.45, () => {
        for (const s of [-1, 1]) {
          F.ball(s * 0.052, 0.022, 0.004, 0.036, weiss, { ...rund, sz: 0.5 });
          F.ball(s * 0.047, 0.012, 0.018, 0.018, tinte, { ...winzig, ws: 7, hs: 3, sz: 0.5 });
          F.rod([s * 0.085, 0.06, 0.006], [s * 0.032, 0.074, 0.006], 0.006, weiss, stab);
        }
        rohr(F, [[-0.026, -0.052, 0.008], [0, -0.038, 0.01], [0.026, -0.052, 0.008]], 0.0065, weiss, 5, 3);
        F.lathe(0.075, -0.02, 0.014, [[0, -0.018], [0.013, -0.01], [0.015, 0], [0.006, 0.02], [0, 0.028]], PAL.skyTop, { seg: 7 });
      });
      // Beine baumeln, Arme halten ein Bündel und winken zaghaft
      for (const s of [-1, 1]) {
        rohr(F, [[s * 0.17, 0.03, 0.05], [s * 0.17, 0.03, 0.16], [s * 0.165, -0.15, 0.18]], 0.021, tinte, 6, 4);
        F.ball(s * 0.165, -0.175, 0.205, 0.045, rot, { ...rund, sy: 0.7, sz: 1.35 });
      }
      rohr(F, [[-0.225, 0.3, 0], [-0.32, 0.24, 0.05], [-0.33, 0.4, 0.08]], 0.019, tinte, 6, 4);
      F.ball(-0.33, 0.43, 0.082, 0.038, weiss, rund);
      rohr(F, [[0.225, 0.3, 0], [0.32, 0.22, 0.04], [0.27, 0.12, 0.1]], 0.019, tinte, 6, 4);
      F.ball(0.262, 0.105, 0.105, 0.036, weiss, rund);
    });
  }), FIGUR);
  // eine Schnecke mit Fragezeichen wartet mit ihm
  b.organisch(() => b.xf([-0.52, 0.048, 0.22], [0, 0.5, 0], 1, () => {
    rohr(F, [[-0.16, 0.02, 0], [-0.04, 0.035, 0], [0.09, 0.04, 0], [0.15, 0.1, 0], [0.16, 0.17, 0]], (t) => 0.022 + 0.026 * Math.sin(t * 2.6), PAL.wall[1], lod ? 6 : 9, 4);
    F.ball(-0.03, 0.135, 0, 0.115, PAL.orange, { ...stoff(lod, 16), sz: 0.62 });
    for (const s of [-1, 1]) rohr(F, Array.from({ length: lod ? 5 : 11 }, (_, i, k = lod ? 2 : 1) => [-0.03 + Math.cos(i * k * 0.9) * (0.082 - i * k * 0.007), 0.135 + Math.sin(i * k * 0.9) * (0.082 - i * k * 0.007), s * (0.05 + i * k * 0.0025)]), 0.011, PAL.walnut, 5, 2);
    for (const s of [-1, 1]) {
      F.rod([0.165, 0.19, s * 0.015], [0.18, 0.265, s * 0.04], 0.007, PAL.wall[1], stab);
      F.ball(0.182, 0.275, s * 0.042, 0.02, tinte, klein);
    }
  }), FIGUR);
  return { w: 1.66, d: 0.92, h: 1.48, fleck: [1.55, 0.85] };
}

const stuecke = { handysturz, rennschuhe, roterteppich, stiefelkick, heizung, hoerrohr, matheblatt, portaesel, rucksackbunker, drohnenblick, schlaflampe, kiteschein, buchstaben };
export const ortsstueckeKleinorte6 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
