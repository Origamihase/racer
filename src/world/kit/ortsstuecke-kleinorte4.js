// Kleine Stücke am Platz, Orte mit ein bis vier Gags im Archiv, erster Teil. Aufbau wie in ortsstuecke.js: Ursprung auf dem Pflaster,
// Schauseite nach +z. Zuordnung, Datum und Stelle im jeweiligen Stream in data-andenken-kleinorte3.js.
import { PAL } from './palette.js';
import { FIGUR } from '../../curve.js';
import { ring, schlaufe, vier, weicheBahn } from './feinbau.js';
import { augen, leicht, rohr } from './ortsstuecke-kleinorte.js';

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
// kleine Kugeln mit fester Zahl an Teilen: Von nahem sieht man ihnen die Ecken nicht an
const rund = { ws: 10, hs: 6, fest: true };
const klein = { ws: 7, hs: 4, fest: true };
const stab = { seg: 5, caps: true };
const schein = { flat: true, k: 0.82 };
const TAU = Math.PI * 2;
/** Stoff und Teig brauchen eine feste Zahl an Teilen, sonst werden große weiche Körper teuer. */
export const stoff = (lod, ws = 18) => ({ ws: lod ? 8 : ws, hs: lod ? 5 : Math.round(ws * 0.55), fest: true });

/** Sparsam, wo es auch von nahem niemand sieht: Kästen mit kleinem Eckradius bekommen eine einfache Fase, kleine Kugeln (auch die Enden der Rohre) weniger Teile. */
export const schlank = (bau) => (b, lod) => {
  const { F } = b;
  const { rbox, ball } = F;
  if (!b.lod) {
    F.rbox = (x, y, z, w, h, d, r, col, o = {}) => rbox.call(F, x, y, z, w, h, d, r, col, { seg: r <= 0.03 ? 1 : r <= 0.06 ? 2 : 3, ...o });
    F.ball = (x, y, z, r, col, o = {}) => {
      if (r > 0.1) return ball.call(F, x, y, z, r, col, o);
      const [ws, hs] = r < 0.02 ? [5, 3] : r < 0.045 ? [7, 4] : r < 0.08 ? [9, 5] : [10, 6];
      return ball.call(F, x, y, z, r, col, { ...o, ws: Math.min(ws, o.ws ?? 9), hs: Math.min(hs, o.hs ?? 5), fest: true });
    };
  }
  return bau(b, lod);
};

/** Plüschkopf um [0, 0, 0] mit Halbmesser 0,2. ohr: rund, spitz, lang, schlapp oder ohne; mund: schnauze, schnabel oder ruessel; zu: Augen geschlossen. */
export function kopf(b, farbe, { hell = weiss, ohr = 'rund', mund = 'schnauze', innen = rosa, zu = false, traurig = false, ws = 18 } = {}) {
  const { F, lod } = b;
  F.ball(0, 0, 0, 0.2, farbe, { ...stoff(lod, ws), sy: 0.92 });
  if (mund === 'schnauze') {
    F.ball(0, -0.05, 0.145, 0.085, hell, { ...stoff(lod, 12), sy: 0.78 });
    F.ball(0, -0.015, 0.218, 0.03, tinte, { ...rund, sx: 1.3, sy: 0.85, sz: 0.7 });
    const m = traurig ? -1 : 1;
    if (!lod) rohr(F, [[-0.04, -0.072 - m * -0.006, 0.216], [-0.02, -0.078 - m * 0.006, 0.222], [0, -0.076, 0.226], [0.02, -0.078 - m * 0.006, 0.222], [0.04, -0.072 - m * -0.006, 0.216]], 0.006, tinte, 4, 2);
  } else if (mund === 'schnabel') {
    F.ball(0, -0.035, 0.2, 0.075, PAL.orange, { ...stoff(lod, 12), sx: 1.35, sy: 0.42, sz: 1.05 });
    F.ball(0, -0.07, 0.185, 0.06, PAL.kuerbis[0], { ...rund, sx: 1.2, sy: 0.4 });
  } else if (mund === 'ruessel') {
    F.rod([0, -0.03, 0.15], [0, -0.035, 0.255], 0.075, innen, { seg: lod ? 7 : 16, caps: true });
    for (const s of [-1, 1]) F.ball(s * 0.03, -0.032, 0.254, 0.016, PAL.roeschen[0], { ...klein, sy: 1.4, sz: 0.4 });
  }
  if (zu) for (const s of [-1, 1]) rohr(F, [[s * 0.115, 0.045, 0.16], [s * 0.085, 0.022, 0.181], [s * 0.052, 0.045, 0.19]], 0.0075, tinte, 4, 3);
  else augen(b, 0.078, 0.035, 0.182, 0.026);
  if (!lod) for (const s of [-1, 1]) F.ball(s * 0.125, -0.032, 0.15, 0.03, innen, { ...klein, sz: 0.4 });
  for (const s of [-1, 1]) {
    if (ohr === 'rund') {
      F.ball(s * 0.145, 0.15, -0.01, 0.068, farbe, { ...rund, sz: 0.6 });
      F.ball(s * 0.145, 0.15, 0.022, 0.042, innen, { ...klein, sz: 0.5 });
    } else if (ohr === 'spitz') {
      F.bau.xf([s * 0.12, 0.13, 0], [0, 0, -s * 0.35], 1, () => {
        F.lathe(0, 0, 0, [[0.07, 0], [0.05, 0.06], [0.012, 0.13], [0, 0.135]], farbe, { seg: lod ? 5 : 10, sz: 0.55 });
        if (!lod) F.lathe(0, 0.012, 0.022, [[0.042, 0], [0.03, 0.045], [0.006, 0.09], [0, 0.092]], innen, { seg: 8, sz: 0.5 });
      });
    } else if (ohr === 'lang') {
      F.bau.xf([s * 0.1, 0.15, -0.01], [0, 0, -s * 0.28], 1, () => {
        F.ball(0, 0.13, 0, 0.15, farbe, { ...stoff(lod, 12), sx: 0.36, sz: 0.3 });
        F.ball(0, 0.13, 0.026, 0.11, innen, { ...rund, sx: 0.3, sz: 0.24 });
      });
    } else if (ohr === 'schlapp') {
      F.bau.xf([s * 0.16, 0.12, 0.03], [0.5, 0, s * 0.75], 1, () => F.ball(0, -0.03, 0, 0.085, farbe, { ...rund, sx: 0.75, sz: 0.35 }));
    }
  }
}

/** Sitzender Plüschkörper unter so einem Kopf: Bauch auf dem Boden, Füße nach vorn. Der Kopf gehört auf [0, 0,5, 0,03]. */
export function rumpf({ F, lod }, farbe, { hell = weiss, sohle = rosa, ws = 18 } = {}) {
  F.ball(0, 0.2, 0, 0.19, farbe, { ...stoff(lod, ws), sy: 1.05, sz: 0.92 });
  F.ball(0, 0.2, 0.052, 0.14, hell, { ...stoff(lod, ws - 4), sy: 1.08 });
  for (const s of [-1, 1]) {
    F.ball(s * 0.13, 0.068, 0.15, 0.072, farbe, { ...rund, ws: 10, sy: 0.92, sz: 1.35 });
    F.ball(s * 0.135, 0.07, 0.235, 0.042, sohle, { ...klein, sz: 0.35 });
  }
}

/** Arm mit Pfote von der Schulter über den Ellenbogen zur Hand. */
export const arm = (F, lod, a, m, e, farbe, r = 0.045) => rohr(F, [a, m, e], (t) => r + t * 0.012, farbe, lod ? 5 : 6, 3);

// Kleve. „Ich bin der Schrankenmann“: Damit die Draisine passieren kann, kurbelt ein Bär die Schranke hoch.
function schrankenmann(b) {
  const { F, L, lod } = b;
  // Schotter mit einem Stück Gleis, es läuft unter dem Baum durch
  F.rbox(0.02, 0, 0, 1.62, 0.05, 1.12, 0.03, PAL.granite);
  if (!lod) for (let i = 0; i < 44; i++) F.ball(0.02 + 0.76 * Math.sin(i * 2.4), 0.048, 0.5 * Math.sin(i * 1.71 + 1), 0.022 + 0.008 * Math.sin(i * 5), i % 3 ? PAL.stone : PAL.concrete, { ws: 5, hs: 2, fest: true, sy: 0.6 });
  for (let i = 0; i < 4; i++) F.rbox(0.42, 0.04, -0.42 + i * 0.28, 0.66, 0.05, 0.12, 0.012, holz);
  for (const s of [-1, 1]) {
    F.box(0.42 + s * 0.22, 0.088, 0, 0.07, 0.014, 1.08, PAL.darkMetal);
    F.box(0.42 + s * 0.22, 0.1, 0, 0.026, 0.04, 1.08, PAL.darkMetal);
    F.box(0.42 + s * 0.22, 0.137, 0, 0.044, 0.016, 1.08, chrom);
  }
  // der Schrankenbock mit Kurbel
  const [px, py, pz] = [-0.2, 0.86, 0.04];
  F.rbox(px, 0.04, pz, 0.26, 0.06, 0.28, 0.02, PAL.concrete);
  F.rbox(px, 0.09, pz, 0.15, 0.84, 0.15, 0.03, PAL.frame);
  F.rbox(px, 0.3, pz, 0.156, 0.12, 0.156, 0.02, rot);
  F.rbox(px, 0.56, pz, 0.156, 0.12, 0.156, 0.02, rot);
  F.ball(px, 1.03, pz, 0.09, PAL.darkMetal, { ...rund, sy: 0.6 });
  F.rod([px, 0.92, pz], [px, 1.05, pz], 0.05, PAL.darkMetal, { seg: 8, caps: true });
  L.ball(px, 1.13, pz, 0.075, rot, { ...stoff(lod, 14), ...schein });
  // der Baum steht schon halb oben, hinten hält das Gewicht dagegen
  b.xf([px, py, pz - 0.12], [0, 0, 0.56], 1, () => {
    F.rod([0, 0, -0.05], [0, 0, 0.05], 0.06, chrom, { seg: lod ? 7 : 14, caps: true });
    F.box(0.42, -0.04, 0, 1.0, 0.08, 0.045, weiss);
    for (let i = 0; i < 3; i++) F.box(0.17 + i * 0.32, -0.045, 0, 0.16, 0.09, 0.055, rot);
    F.rbox(-0.18, -0.09, 0, 0.18, 0.18, 0.09, 0.03, PAL.darkMetal);
    L.ball(0.92, 0, 0.02, 0.05, PAL.orange, { ...rund, ...schein });
    // kleiner Behang aus Kettchen
    if (!lod) for (let i = 0; i < 7; i++) F.bau.xf([0.24 + i * 0.1, -0.04, 0], [0, 0, -0.56], 1, () => F.rod([0, 0, 0], [0, -0.1, 0], 0.006, chrom, stab));
  });
  // die Kurbel an der Seite, der Bär dreht mit beiden Pfoten
  F.rod([px - 0.06, 0.52, pz], [px - 0.13, 0.52, pz], 0.03, chrom, { seg: 7, caps: true });
  F.rod([px - 0.12, 0.52, pz], [px - 0.12, 0.62, pz + 0.12], 0.017, chrom, stab);
  F.rod([px - 0.11, 0.62, pz + 0.12], [px - 0.26, 0.62, pz + 0.12], 0.024, hellholz, { seg: 7, caps: true });
  const fell = PAL.rindeKiefer[1];
  b.organisch(() => b.xf([-0.56, 0.045, 0.06], [0, 0.42, 0], 1, () => {
    // er steht, damit er an die Kurbel kommt
    F.ball(0, 0.33, 0, 0.17, fell, { ...stoff(lod, 18), sy: 1.2, sz: 0.9 });
    F.ball(0, 0.33, 0.045, 0.13, PAL.wall[0], { ...stoff(lod, 14), sy: 1.2 });
    for (const s of [-1, 1]) {
      F.rod([s * 0.08, 0.04, 0], [s * 0.08, 0.2, 0], 0.07, fell, { seg: 9, caps: true });
      F.ball(s * 0.085, 0.045, 0.04, 0.066, fell, { ...rund, sy: 0.68, sz: 1.35 });
    }
    // Weste in Warnfarbe
    F.lathe(0, 0.2, 0, [[0.172, 0], [0.185, 0.1], [0.175, 0.2], [0.12, 0.28]], PAL.orange, { seg: lod ? 9 : 18, sz: 0.92, top: false });
    F.torus(0, 0.27, 0, 0.18, 0.014, PAL.signYellow, { seg: lod ? 8 : 18, tube: 4 });
    b.xf([0, 0.66, 0.02], [0.05, 0, -0.06], 1, () => {
      kopf(b, fell, { hell: PAL.wall[0] });
      // Schirmmütze mit rotem Band
      F.lathe(0, 0.115, -0.01, [[0.15, 0], [0.16, 0.05], [0.205, 0.105], [0.19, 0.125], [0, 0.135]], PAL.marine, { seg: lod ? 9 : 20 });
      F.lathe(0, 0.12, -0.01, [[0.158, 0], [0.165, 0.035]], rot, { seg: lod ? 9 : 20, top: false });
      F.ball(0, 0.125, 0.15, 0.1, tinte, { ...rund, sy: 0.14, sz: 0.75 });
      F.ball(0, 0.185, 0.175, 0.026, PAL.gold, { ...klein, sz: 0.5 });
    });
    arm(F, lod, [0.14, 0.45, 0.04], [0.2, 0.4, 0.14], [0.2, 0.555, 0.17], fell);
    arm(F, lod, [-0.13, 0.45, 0.04], [-0.1, 0.38, 0.2], [0.1, 0.545, 0.215], fell);
  }), FIGUR);
  return { w: 1.68, d: 1.14, h: 1.42, fleck: [1.55, 1.05] };
}

// Kranenburg. „Ich radel! Ich radel! Ich radel!“ Sechs Sekunden später: „Oh, ich kann nicht mehr.“
function draisine(b) {
  const { F, lod } = b;
  F.rbox(0, 0, 0, 1.66, 0.04, 0.96, 0.03, PAL.stone);
  for (let i = 0; i < 6; i++) F.rbox(-0.68 + i * 0.272, 0.03, 0, 0.12, 0.05, 0.9, 0.012, holz);
  for (const s of [-1, 1]) {
    F.box(0, 0.078, s * 0.3, 1.62, 0.014, 0.07, PAL.darkMetal);
    F.box(0, 0.09, s * 0.3, 1.62, 0.04, 0.024, PAL.darkMetal);
    F.box(0, 0.127, s * 0.3, 1.62, 0.014, 0.042, chrom);
  }
  const y = 0.138;
  // vier Räder mit Spurkranz
  for (const x of [-0.44, 0.44]) {
    F.rod([x, y + 0.1, -0.32], [x, y + 0.1, 0.32], 0.02, tinte, stab);
    for (const s of [-1, 1]) {
      F.rod([x, y + 0.1, s * 0.28], [x, y + 0.1, s * 0.325], 0.1, PAL.darkMetal, { seg: lod ? 9 : 20, caps: true });
      F.rod([x, y + 0.1, s * 0.315], [x, y + 0.1, s * 0.335], 0.05, senf, { seg: lod ? 7 : 12, caps: true });
    }
  }
  // Rahmen und Bretter
  for (const s of [-1, 1]) F.rbox(0, y + 0.13, s * 0.24, 1.2, 0.05, 0.05, 0.015, rot);
  for (let i = 0; i < 4; i++) F.rbox(0, y + 0.178, -0.225 + i * 0.15, 1.24, 0.03, 0.142, 0.01, i % 2 ? hellholz : PAL.hay);
  const d = y + 0.207;
  // die Sitzbank mit Lehne
  F.rbox(-0.3, d, 0, 0.32, 0.17, 0.5, 0.03, gruen);
  F.rbox(-0.3, d + 0.165, 0, 0.36, 0.05, 0.54, 0.025, PAL.wall[0]);
  b.xf([-0.47, d + 0.17, 0], [0, 0, 0.14], 1, () => {
    F.rbox(0, 0, 0, 0.05, 0.36, 0.54, 0.02, gruen);
    if (!lod) for (const z of [-0.16, 0, 0.16]) F.rbox(0.022, 0.06, z, 0.02, 0.24, 0.1, 0.01, PAL.patina);
  });
  // Tretlager, die Pedale stehen still
  F.rbox(0.16, d, 0, 0.1, 0.2, 0.09, 0.025, PAL.darkMetal);
  F.rod([0.16, d + 0.19, -0.13], [0.16, d + 0.19, 0.13], 0.02, chrom, stab);
  for (const s of [-1, 1]) {
    F.rod([0.16, d + 0.19, s * 0.12], [0.16 + s * 0.09, d + 0.19 - s * 0.05, s * 0.13], 0.014, chrom, stab);
    F.rbox(0.16 + s * 0.09, d + 0.175 - s * 0.05, s * 0.18, 0.08, 0.025, 0.09, 0.008, tinte);
  }
  // Lenker, darüber hängt die Ente
  F.rod([0.42, d, 0], [0.3, d + 0.5, 0], 0.02, chrom, { seg: 7, caps: true });
  rohr(F, [[0.2, d + 0.49, -0.24], [0.27, d + 0.51, -0.16], [0.3, d + 0.5, 0], [0.27, d + 0.51, 0.16], [0.2, d + 0.49, 0.24]], 0.016, chrom, 6, 3);
  for (const s of [-1, 1]) F.rod([0.24, d + 0.503, s * 0.19], [0.18, d + 0.485, s * 0.265], 0.026, tinte, { seg: 7, caps: true });
  F.ball(0.34, d + 0.56, 0.07, 0.036, PAL.brass, { ...rund, sy: 0.75 });
  // Fähnchen am Heck
  F.rod([-0.58, d - 0.01, -0.2], [-0.62, d + 0.98, -0.2], 0.011, weiss, stab);
  vier(F, [-0.618, d + 0.95, -0.2], [-0.42, d + 0.885, -0.18], [-0.615, d + 0.8, -0.2], [-0.617, d + 0.86, -0.2], PAL.orange);
  // die Ente ist mit dem Kopf auf den Lenker gesunken
  const gelb = PAL.signYellow;
  b.organisch(() => {
    b.xf([-0.2, d + 0.37, 0], [0, 0, -0.72], 1, () => {
      F.ball(0, 0.03, 0, 0.18, gelb, { ...stoff(lod, 18), sy: 1.25, sx: 0.95 });
      F.ball(-0.16, -0.08, 0, 0.075, gelb, { ...rund, sx: 1.3, sy: 0.7 });
    });
    rohr(F, [[-0.1, d + 0.46, 0], [0.02, d + 0.55, 0], [0.14, d + 0.61, 0.01]], (t) => 0.13 - 0.03 * t, gelb, lod ? 6 : 11, 3);
    b.xf([0.19, d + 0.655, 0.03], [0.34, 0.3, 0.3], 1, () => {
      kopf(b, gelb, { ohr: 'ohne', mund: 'schnabel', zu: true });
      rohr(F, [[0, 0.17, 0], [-0.03, 0.25, -0.02], [0.02, 0.27, -0.03]], 0.014, gelb, 5, 3);
      // Zunge und Schweißtropfen
      F.ball(0.03, -0.105, 0.22, 0.035, rosa, { ...rund, sx: 0.8, sy: 1.3, sz: 0.35 });
      if (!lod) for (const [x, y0, z] of [[-0.19, 0.1, 0.1], [-0.13, 0.17, 0.12], [0.2, 0.08, 0.1]]) F.lathe(x, y0, z, [[0, -0.022], [0.018, -0.012], [0.02, 0], [0.008, 0.026], [0, 0.036]], PAL.skyTop, { seg: 7 });
      // Stirnband
      F.torus(0, 0.075, 0, 0.188, 0.017, rot, { seg: lod ? 8 : 20, tube: 5 });
    });
    // Flügel hängen herunter, die Füße neben den Pedalen
    for (const s of [-1, 1]) {
      rohr(F, [[-0.1, d + 0.47, s * 0.13], [0.04, d + 0.4, s * 0.225], [0.05, d + 0.24, s * 0.24]], (t) => 0.05 - 0.02 * t, gelb, lod ? 5 : 8, 4);
      rohr(F, [[-0.16, d + 0.26, s * 0.1], [-0.03, d + 0.2, s * 0.12], [-0.02, d + 0.06, s * 0.13]], 0.024, PAL.orange, 6, 3);
      F.ball(0.02, d + 0.03, s * 0.13, 0.06, PAL.orange, { ...rund, sy: 0.4, sx: 1.3 });
    }
  }, FIGUR);
  // eine leere Trinkflasche ist heruntergekollert
  b.xf([0.62, 0.03, 0.42], [0, 0.6, 0], 1, () => {
    F.rod([-0.1, 0.045, 0], [0.06, 0.045, 0], 0.04, blau, { seg: lod ? 7 : 12, caps: true });
    F.rod([0.055, 0.045, 0], [0.1, 0.045, 0], 0.022, weiss, { seg: 7, caps: true });
  });
  return { w: 1.68, d: 1.04, h: 1.34, fleck: [1.55, 0.95] };
}

// Warder. Zwei Schweine im Tierpark bekamen von Adam Namen: „Kopernikus“ und „Hannelore“.
function schweinepaar(b) {
  const { F, lod } = b;
  F.lathe(0, 0, 0, [[0.86, 0], [0.84, 0.03], [0.6, 0.055], [0, 0.065]], PAL.hay, { seg: lod ? 12 : 30, sz: 0.66 });
  if (!lod) for (let i = 0; i < 14; i++) {
    const w = i * 2.4;
    const r = 0.25 + 0.5 * ((i * 0.37) % 1);
    F.bau.xf([Math.sin(w) * r, 0.055, Math.cos(w) * r * 0.66], [0, i * 1.3, (i % 3) * 0.12 - 0.1], 1, () => F.rod([-0.07, 0, 0], [0.07, 0, 0], 0.006, i % 2 ? PAL.gold : PAL.hay, { seg: 3, caps: true }));
  }
  // der Zaun dahinter
  for (const x of [-0.74, 0, 0.74]) {
    F.rbox(x, 0, -0.42, 0.08, 0.92, 0.07, 0.02, holz);
    F.ball(x, 0.92, -0.42, 0.045, holz, rund);
  }
  for (const y of [0.36, 0.68]) F.rbox(0, y, -0.37, 1.6, 0.09, 0.035, 0.012, hellholz);
  const haut = rosa;
  const schwein = (x, dreh, farbe, extra) => b.organisch(() => b.xf([x, 0.045, 0.04], [0, dreh, 0], 1.08, () => {
    rumpf(b, farbe, { hell: PAL.wall[5], sohle: PAL.roeschen[1], ws: 15 });
    b.xf([0, 0.5, 0.03], [0, 0, 0], 1.08, () => {
      kopf(b, farbe, { ohr: 'schlapp', mund: 'ruessel', innen: PAL.roeschen[1], ws: 16 });
      extra(true);
    });
    extra(false);
  }), FIGUR);
  // Kopernikus: Barett, Zwicker und Fernrohr
  schwein(-0.42, 0.22, haut, (oben) => {
    if (oben) {
      F.ball(0, 0.185, -0.02, 0.17, PAL.marine, { ...stoff(lod, 14), sy: 0.36 });
      F.torus(0, 0.145, 0, 0.13, 0.02, PAL.petrol, { seg: lod ? 8 : 18, tube: 5 });
      rohr(F, [[0.08, 0.23, -0.02], [0.14, 0.3, -0.03], [0.21, 0.27, -0.05]], 0.012, PAL.gold, 5, 3);
      for (const s of [-1, 1]) if (!lod) F.bau.xf([s * 0.078, 0.032, 0.205], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.046, 0.007, PAL.gold, { seg: 14, tube: 4 }));
      F.rod([-0.034, 0.036, 0.212], [0.034, 0.036, 0.212], 0.006, PAL.gold, stab);
      return;
    }
    // Schleckerfleck auf der Seite
    F.ball(-0.12, 0.26, 0.06, 0.1, PAL.earth, { ...rund, sx: 0.8, sz: 0.7 });
    arm(F, lod, [0.14, 0.28, 0.05], [0.23, 0.22, 0.14], [0.24, 0.29, 0.24], haut);
    b.xf([0.235, 0.33, 0.24], [-0.62, 0.5, 0], 1, () => {
      F.rod([0, 0, -0.17], [0, 0, 0.0], 0.034, PAL.brass, { seg: lod ? 7 : 14, caps: true });
      F.rod([0, 0, -0.01], [0, 0, 0.17], 0.045, PAL.walnut, { seg: lod ? 7 : 14, caps: true });
      F.rod([0, 0, 0.16], [0, 0, 0.21], 0.054, PAL.brass, { seg: lod ? 7 : 14, caps: true });
      F.ball(0, 0, 0.206, 0.044, PAL.glass, { ...rund, sz: 0.3 });
    });
    arm(F, lod, [-0.15, 0.27, 0.05], [-0.2, 0.17, 0.12], [-0.1, 0.13, 0.19], haut);
  });
  // Hannelore: Perlenkette, Hut mit Blume und ein Stück Brot
  schwein(0.42, -0.24, PAL.wall[2], (oben) => {
    if (oben) {
      F.lathe(0.02, 0.135, -0.02, [[0.26, 0], [0.265, 0.012], [0.14, 0.035], [0.13, 0.12], [0.1, 0.15], [0, 0.155]], PAL.roeschen[0], { seg: lod ? 10 : 24 });
      F.lathe(0.02, 0.165, -0.02, [[0.138, 0], [0.135, 0.035]], weiss, { seg: lod ? 9 : 20, top: false });
      for (let i = 0; i < 5; i++) F.ball(0.12 + Math.sin(i * TAU / 5) * 0.034, 0.215 + Math.cos(i * TAU / 5) * 0.034, 0.105, 0.024, PAL.signYellow, { ...klein, sz: 0.5 });
      F.ball(0.12, 0.215, 0.118, 0.018, PAL.orange, klein);
      // Wimpern
      if (!lod) for (const s of [-1, 1]) for (const k of [0, 1]) F.rod([s * (0.095 + k * 0.01), 0.055 - k * 0.012, 0.19], [s * (0.12 + k * 0.012), 0.08 - k * 0.018, 0.19], 0.0045, tinte, { seg: 3, caps: true });
      return;
    }
    const n = lod ? 7 : 11;
    for (let i = 0; i < n; i++) {
      const w = (i / (n - 1) - 0.5) * 2.5;
      F.ball(Math.sin(w) * 0.172, 0.335 - Math.cos(w) * 0.045, Math.cos(w) * 0.16 + 0.035, 0.026, weiss, { ws: 6, hs: 3, fest: true });
    }
    arm(F, lod, [-0.14, 0.27, 0.05], [-0.17, 0.18, 0.16], [-0.05, 0.19, 0.22], PAL.wall[2]);
    arm(F, lod, [0.14, 0.27, 0.05], [0.17, 0.18, 0.16], [0.06, 0.19, 0.22], PAL.wall[2]);
    F.rbox(0.005, 0.18, 0.245, 0.12, 0.13, 0.05, 0.025, PAL.wood);
    F.rbox(0.005, 0.192, 0.262, 0.094, 0.104, 0.026, 0.02, PAL.wall[0]);
  });
  // der Eimer mit dem Futter
  F.lathe(0, 0.055, 0.34, [[0.09, 0], [0.115, 0.17], [0.124, 0.175], [0.124, 0.186], [0.108, 0.186], [0.1, 0.12], [0, 0.12]], chrom, { seg: lod ? 9 : 16 });
  for (let i = 0; i < (lod ? 4 : 7); i++) F.ball(Math.sin(i * 2.4) * 0.036 * Math.sqrt(i), 0.2 + (i % 3) * 0.012, 0.34 + Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), 0.034, i % 3 ? PAL.orange : PAL.kohl[1], { ws: 6, hs: 3, fest: true, laub: false });
  return { w: 1.74, d: 1.16, h: 0.98, fleck: [1.6, 1.0] };
}

// Werne. Ins Müsli kam Orangensaft statt Milch. Die Kuh daneben versteht die Welt nicht mehr.
function saftmuesli(b) {
  const { F, lod } = b;
  // Holzbrett als Tisch
  F.rbox(0, 0, 0, 1.66, 0.05, 1.02, 0.03, hellholz);
  if (!lod) for (const z of [-0.25, 0.25]) F.box(0, 0.047, z, 1.58, 0.006, 0.012, holz);
  // die große Schale
  const [sx, sz] = [-0.32, 0.02];
  F.lathe(sx, 0.045, sz, [[0.2, 0], [0.21, 0.03], [0.19, 0.045], [0.32, 0.16], [0.42, 0.32], [0.445, 0.42], [0.43, 0.43], [0.41, 0.415], [0.385, 0.33]], blau, { seg: lod ? 12 : 32, top: false });
  F.torus(sx, 0.4, sz, 0.436, 0.012, weiss, { seg: lod ? 12 : 32, tube: 4 });
  // Orangensaft bis fast zum Rand, darauf Flocken, Beeren und Nüsse
  F.lathe(sx, 0.405, sz, [[0.402, 0], [0.38, 0.008], [0, 0.012]], PAL.orange, { seg: lod ? 12 : 32, flat: true });
  const n = lod ? 12 : 44;
  for (let i = 0; i < n; i++) {
    const r = 0.36 * Math.sqrt((i + 0.5) / n);
    const w = i * 2.4;
    const art = i % 7;
    const [x, z] = [sx + Math.sin(w) * r, sz + Math.cos(w) * r];
    if (art === 0) F.ball(x, 0.425, z, 0.032, rot, { ws: 7, hs: 3, fest: true });
    else if (art === 3) F.ball(x, 0.425, z, 0.027, PAL.trauben, { ws: 7, hs: 3, fest: true });
    else if (art === 5) F.box(x, 0.41, z, 0.05, 0.03, 0.05, PAL.walnut);
    else F.bau.xf([x, 0.425, z], [Math.sin(i * 3) * 0.5, i, Math.cos(i * 5) * 0.5], 1, () => F.ball(0, 0, 0, 0.045, i % 2 ? PAL.gold : PAL.wall[1], { ws: 6, hs: 2, fest: true, sy: 0.28, sx: 0.8 }));
  }
  // Strahl aus der Flasche, die schräg darüber schwebt und an einem Ständer hängt
  F.rod([-0.74, 0.03, -0.38], [-0.7, 1.34, -0.3], 0.02, holz, { seg: 6, caps: true });
  F.rod([-0.7, 1.3, -0.3], [-0.52, 1.24, -0.06], 0.016, holz, stab);
  b.xf([-0.46, 1.2, 0.0], [0, 0.35, -2.05], 1.05, () => {
    F.lathe(0, -0.17, 0, [[0.09, 0], [0.105, 0.02], [0.105, 0.22], [0.08, 0.29], [0.042, 0.33], [0.042, 0.38], [0.03, 0.38], [0.03, 0.3], [0, 0.29]], PAL.kuerbis[1], { seg: lod ? 8 : 18, bottom: true });
    F.lathe(0, -0.09, 0, [[0.107, 0], [0.108, 0.13]], weiss, { seg: lod ? 8 : 18, top: false });
    F.ball(0, -0.025, 0.1, 0.045, PAL.orange, { ...rund, sz: 0.3 });
    F.ball(0.014, 0.028, 0.104, 0.016, gruen, { ...klein, sz: 0.4 });
  });
  rohr(F, [[-0.285, 1.095, 0.065], [-0.255, 1.02, 0.075], [-0.245, 0.85, 0.08], [-0.243, 0.42, 0.08]], (t) => 0.026 - 0.004 * t, PAL.orange, 7, 3);
  for (let i = 0; i < (lod ? 3 : 8); i++) F.ball(-0.243 + Math.sin(i * TAU / 8) * 0.07, 0.44 + (i % 2) * 0.03, 0.08 + Math.cos(i * TAU / 8) * 0.07, 0.015, PAL.orange, { ws: 5, hs: 2, fest: true });
  // ein Löffel lehnt am Rand
  rohr(F, [[-0.02, 0.44, 0.17], [0.08, 0.58, 0.23], [0.15, 0.72, 0.27]], 0.014, chrom, 6, 3);
  F.bau.xf([0.165, 0.755, 0.28], [0, 0.4, -0.5], 1, () => F.ball(0, 0, 0, 0.045, chrom, { ...rund, sy: 1.4, sz: 0.4 }));
  // die Kuh mit ihrer Milchkanne, beleidigt
  b.organisch(() => b.xf([0.47, 0.045, -0.02], [0, -0.36, 0], 1.12, () => {
    rumpf(b, weiss, { hell: PAL.wall[5], sohle: PAL.walnut });
    F.ball(-0.14, 0.27, 0.05, 0.09, PAL.walnut, { ...rund, ws: 12, sx: 0.7, sy: 1.1 });
    F.ball(0.11, 0.3, -0.06, 0.1, PAL.walnut, { ...rund, ws: 12 });
    b.xf([0, 0.5, 0.03], [0.04, -0.1, 0.1], 1.08, () => {
      kopf(b, weiss, { ohr: 'ohne', mund: 'keiner' });
      F.ball(0, -0.065, 0.13, 0.115, rosa, { ...stoff(lod, 14), sx: 1.1, sy: 0.72, sz: 0.85 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.045, -0.04, 0.222, 0.015, PAL.roeschen[0], { ...klein, sy: 1.3, sz: 0.5 });
        // Ohren zur Seite, Hörnchen
        F.bau.xf([s * 0.19, 0.075, 0], [0, 0, s * -0.35], 1, () => {
          F.ball(s * 0.04, 0, 0, 0.075, s > 0 ? PAL.walnut : weiss, { ...rund, ws: 10, sy: 0.55, sz: 0.5 });
          F.ball(s * 0.045, 0, 0.022, 0.05, rosa, { ...klein, sy: 0.45, sz: 0.4 });
        });
        rohr(F, [[s * 0.075, 0.155, 0], [s * 0.1, 0.21, 0.01], [s * 0.085, 0.25, 0.02]], (t) => 0.024 - 0.014 * t, PAL.wall[0], 6, 3);
        // zusammengezogene Brauen
        F.rod([s * 0.115, 0.1, 0.165], [s * 0.045, 0.074, 0.192], 0.0095, tinte, stab);
      }
      F.ball(0.09, 0.075, 0.125, 0.085, PAL.walnut, { ...rund, ws: 12, sz: 0.65 });
      rohr(F, [[-0.05, -0.115, 0.205], [-0.02, -0.1, 0.223], [0.02, -0.1, 0.223], [0.05, -0.115, 0.205]], 0.0065, tinte, 4, 2);
      for (let i = 0; i < 3; i++) F.ball((i - 1) * 0.04, 0.175, 0.03, 0.045, PAL.walnut, rund);
    });
    // verschränkte Arme
    arm(F, lod, [-0.15, 0.3, 0.05], [-0.18, 0.2, 0.17], [0.09, 0.235, 0.2], weiss);
    arm(F, lod, [0.15, 0.3, 0.05], [0.18, 0.2, 0.18], [-0.08, 0.21, 0.225], weiss);
  }), FIGUR);
  F.lathe(0.68, 0.045, 0.34, [[0.085, 0], [0.095, 0.02], [0.095, 0.17], [0.05, 0.23], [0.05, 0.27], [0.065, 0.285], [0.05, 0.285], [0.035, 0.24], [0, 0.24]], chrom, { seg: lod ? 8 : 18 });
  F.lathe(0.68, 0.262, 0.34, [[0.046, 0], [0, 0.03]], weiss, { seg: lod ? 7 : 14 });
  schlaufe(F, [[0.59, 0.21, 0.34], [0.565, 0.25, 0.34], [0.58, 0.29, 0.34], [0.632, 0.3, 0.34], [0.625, 0.265, 0.34]], 0.008, chrom, 5);
  return { w: 1.68, d: 1.04, h: 1.4, fleck: [1.55, 0.95] };
}

// Frankfurt (Oder). Der Taxifahrer konnte Adam nicht zum Flughafen bringen: Der stand am anderen Frankfurt.
function falschesfrankfurt(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.4, 0.07, 0.9, 0.04, PAL.concrete);
  if (!lod) for (const x of [-0.35, 0, 0.35]) F.box(x, 0.066, 0, 0.012, 0.007, 0.86, PAL.stone);
  // der Wegweiser: links Hochhäuser, rechts die Oder
  const [mx, mz] = [0.16, -0.24];
  F.rod([mx, 0.05, mz], [mx, 1.76, mz], 0.034, PAL.frame, { seg: lod ? 7 : 14, caps: true });
  F.ball(mx, 1.79, mz, 0.05, PAL.gold, rund);
  F.lathe(mx, 0.06, mz, [[0.1, 0], [0.08, 0.03], [0.045, 0.06]], PAL.darkMetal, { seg: lod ? 8 : 16 });
  const pfeil = (y, s, dreh, zeichen) => b.xf([mx, y, mz + 0.045], [0, dreh, 0], 1, () => {
    const p = [[-0.2, 0], [0.5, 0], [0.64, 0.13], [0.5, 0.26], [-0.2, 0.26], [-0.13, 0.13]].map(([u, v]) => [u * s, v]);
    if (s < 0) p.reverse();
    F.extrude(p, -0.018, 0.018, PAL.signYellow);
    const q = [[-0.13, 0.026], [0.485, 0.026], [0.595, 0.13], [0.485, 0.234], [-0.13, 0.234], [-0.075, 0.13]].map(([u, v]) => [u * s, v]);
    for (let i = 0; i < q.length; i++) F.rod([...q[i], 0.018], [...q[(i + 1) % q.length], 0.018], 0.006, tinte, { seg: 4, caps: true });
    zeichen(s);
  });
  pfeil(1.42, -1, 0.16, () => {
    // die Hochhäuser am Main und ein Flugzeug
    for (const [u, h, k] of [[-0.1, 0.09, 0.05], [-0.165, 0.15, 0.055], [-0.232, 0.12, 0.05], [-0.295, 0.165, 0.045]]) F.box(u, 0.045, 0.018, k, h, 0.016, tinte);
    if (!lod) for (const [u, v] of [[-0.165, 0.09], [-0.165, 0.13], [-0.165, 0.17], [-0.232, 0.1], [-0.295, 0.1], [-0.295, 0.15]]) F.box(u, v, 0.025, 0.016, 0.018, 0.012, PAL.signYellow);
    F.rod([-0.36, 0.115, 0.024], [-0.47, 0.155, 0.024], 0.014, tinte, stab);
    F.rod([-0.4, 0.07, 0.024], [-0.43, 0.2, 0.024], 0.009, tinte, stab);
    F.rod([-0.36, 0.085, 0.024], [-0.365, 0.145, 0.024], 0.007, tinte, stab);
  });
  pfeil(1.1, 1, -0.2, () => {
    // die Oder mit einer Brücke
    for (const v of [0.05, 0.085]) rohr(F, Array.from({ length: 9 }, (_, i) => [-0.03 + i * 0.058, v + (i % 2) * 0.014, 0.021]), 0.007, blau, 4, 2);
    rohr(F, [[0.02, 0.12, 0.022], [0.1, 0.18, 0.022], [0.21, 0.2, 0.022], [0.32, 0.18, 0.022], [0.4, 0.12, 0.022]], 0.009, tinte, 5, 3);
    F.rod([-0.02, 0.135, 0.022], [0.44, 0.135, 0.022], 0.009, tinte, stab);
    if (!lod) for (const u of [0.1, 0.155, 0.21, 0.265, 0.32]) F.rod([u, 0.135, 0.022], [u, 0.19 - Math.abs(u - 0.21) * 0.25, 0.022], 0.005, tinte, { seg: 3, caps: true });
  });
  // der Koffer mit Gesicht, er kratzt sich ratlos
  b.xf([-0.3, 0.07, 0.12], [0, 0.22, 0], 1, () => {
    for (const s of [-1, 1]) F.rod([s * 0.17, 0.037, -0.05], [s * 0.17, 0.037, 0.05], 0.037, tinte, { seg: lod ? 7 : 12, caps: true });
    F.rbox(0, 0.07, 0, 0.52, 0.62, 0.24, 0.06, PAL.door[0]);
    for (const x of [-0.19, 0.19]) F.rbox(x, 0.066, 0, 0.05, 0.63, 0.25, 0.012, PAL.walnut);
    for (const x of [-0.19, 0.19]) F.rbox(x, 0.42, 0.122, 0.06, 0.07, 0.02, 0.01, PAL.brass);
    for (const s of [-1, 1]) F.rod([s * 0.09, 0.68, -0.05], [s * 0.09, 0.9, -0.05], 0.011, chrom, stab);
    F.rbox(0, 0.89, -0.05, 0.24, 0.045, 0.05, 0.02, tinte);
    b.xf([0, 0.4, 0.125], [0, 0, 0], 1.35, () => {
      augen(b, 0.055, 0.03, 0.002, 0.021);
      rohr(F, [[-0.04, -0.045, 0], [-0.015, -0.032, 0.003], [0.015, -0.032, 0.003], [0.04, -0.045, 0]], 0.0065, tinte, 4, 2);
      for (const s of [-1, 1]) {
        F.rod([s * 0.075, 0.075, 0.003], [s * 0.035, 0.088, 0.003], 0.006, tinte, stab);
        F.ball(s * 0.085, -0.02, -0.004, 0.02, rosa, { ...klein, sz: 0.4 });
      }
    });
    // Anhänger mit Flugzeug, daneben der Aufkleber mit Fragezeichen
    F.ball(-0.02, 0.17, 0.118, 0.075, weiss, { ...rund, ws: 14, sz: 0.12 });
    F.rod([-0.065, 0.15, 0.128], [0.025, 0.19, 0.128], 0.009, blau, stab);
    F.rod([-0.03, 0.12, 0.128], [-0.012, 0.222, 0.128], 0.007, blau, stab);
    // Arme: einer am Kopf, einer in der Hüfte
    rohr(F, [[0.26, 0.42, 0.03], [0.38, 0.5, 0.05], [0.3, 0.7, 0.06]], 0.022, PAL.door[0], 7, 4);
    F.ball(0.27, 0.72, 0.06, 0.042, weiss, rund);
    rohr(F, [[-0.26, 0.4, 0.03], [-0.38, 0.33, 0.06], [-0.28, 0.24, 0.1]], 0.022, PAL.door[0], 7, 4);
    F.ball(-0.265, 0.235, 0.105, 0.042, weiss, rund);
  });
  // das Dachschild vom Taxi, es ist noch an
  b.xf([0.4, 0.07, 0.24], [0, -0.3, 0], 1, () => {
    F.rbox(0, 0, 0, 0.42, 0.05, 0.2, 0.02, tinte);
    L.rbox(0, 0.045, 0, 0.36, 0.17, 0.14, 0.05, PAL.signYellow, schein);
    for (let i = 0; i < 8; i++) F.box(-0.143 + i * 0.041, 0.079 + (i % 2) * 0.04, 0.072, 0.04, 0.039, 0.008, tinte);
    for (let i = 0; i < 8; i++) if (!lod) F.box(-0.143 + i * 0.041, 0.079 + (i % 2) * 0.04, -0.072, 0.04, 0.039, 0.008, tinte);
  });
  return { w: 1.6, d: 0.92, h: 1.86, fleck: [1.35, 0.9] };
}

// Freising. Die Sprachbox blieb im Hotel. An der Rezeption wartet sie, dass sie jemand abholt.
function boxrezeption(b) {
  const { F, L, lod } = b;
  F.rbox(0, 0, 0, 1.56, 0.03, 1.0, 0.02, PAL.roeschen[0]);
  if (!lod) for (const s of [-1, 1]) F.box(0, 0.026, s * 0.44, 1.46, 0.007, 0.03, PAL.gold);
  // Rückwand mit Schlüsselbrett
  F.rbox(0, 0, -0.38, 1.36, 1.62, 0.07, 0.03, PAL.walnut);
  F.rbox(0, 1.6, -0.36, 1.46, 0.07, 0.14, 0.03, hellholz);
  F.rbox(0, 0.92, -0.35, 1.18, 0.58, 0.03, 0.02, PAL.wall[0]);
  for (let i = 0; i < 10; i++) {
    const [x, y] = [-0.46 + (i % 5) * 0.23, 1.38 - Math.floor(i / 5) * 0.27];
    F.rod([x, y, -0.34], [x, y + 0.012, -0.29], 0.01, PAL.brass, stab);
    if (i === 7 || (lod && i % 2)) continue;
    // Schlüssel mit Anhänger, einer fehlt
    if (!lod) F.bau.xf([x, y - 0.035, -0.3], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.026, 0.006, PAL.brass, { seg: 10, tube: 4 }));
    F.rod([x, y - 0.06, -0.3], [x, y - 0.14, -0.3], 0.007, PAL.brass, stab);
    F.box(x + 0.015, y - 0.14, -0.3, 0.028, 0.012, 0.008, PAL.brass);
    if (!lod) F.ball(x - 0.035, y - 0.1, -0.298, 0.026, [rot, blau, gruen, senf][i % 4], { ws: 8, hs: 3, fest: true, sz: 0.3 });
  }
  // der Tresen
  F.rbox(0, 0.02, 0.12, 1.3, 0.62, 0.36, 0.03, hellholz);
  for (const x of [-0.42, 0, 0.42]) {
    F.rbox(x, 0.1, 0.295, 0.36, 0.44, 0.022, 0.02, PAL.wood);
    F.rbox(x, 0.14, 0.302, 0.28, 0.36, 0.02, 0.02, PAL.walnut);
  }
  F.rbox(0, 0.635, 0.13, 1.42, 0.055, 0.46, 0.022, PAL.walnut);
  const t = 0.688;
  // Klingel
  F.lathe(0.52, t, 0.2, [[0.085, 0], [0.085, 0.015], [0.03, 0.02]], tinte, { seg: lod ? 8 : 18 });
  F.lathe(0.52, t + 0.016, 0.2, [[0.075, 0], [0.066, 0.04], [0.03, 0.066], [0, 0.07]], PAL.brass, { seg: lod ? 8 : 18 });
  F.rod([0.52, t + 0.08, 0.2], [0.52, t + 0.1, 0.2], 0.014, PAL.brass, { seg: 6, caps: true });
  // Gästebuch mit Stift und eine kleine Lampe
  b.xf([-0.5, t, 0.2], [0, 0.25, 0], 1, () => {
    F.rbox(0, 0, 0, 0.26, 0.016, 0.19, 0.008, rot);
    for (const s of [-1, 1]) F.rbox(s * 0.061, 0.012, 0, 0.118, 0.018, 0.172, 0.006, weiss);
    if (!lod) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.box(s * 0.061, 0.0285, -0.05 + i * 0.03, 0.085, 0.004, 0.005, PAL.granite);
    F.rod([0.03, 0.036, 0.05], [0.12, 0.04, -0.02], 0.007, blau, stab);
  });
  F.lathe(-0.55, t, -0.02, [[0.06, 0], [0.05, 0.02], [0.014, 0.03], [0.014, 0.2]], PAL.brass, { seg: lod ? 7 : 12 });
  L.lathe(-0.55, t + 0.18, -0.02, [[0.11, 0], [0.06, 0.12], [0, 0.125]], PAL.haze, { seg: lod ? 8 : 16, bottom: true, ...schein });
  // die Sprachbox: ein runder Lautsprecher mit Riemen, ganz traurig
  const farbe = PAL.door[2];
  b.xf([0.02, t, 0.14], [0, 0.06, 0], 1, () => {
    F.rbox(0, 0.018, 0, 0.5, 0.42, 0.26, 0.09, farbe);
    for (const s of [-1, 1]) F.rbox(s * 0.16, 0, 0, 0.08, 0.03, 0.2, 0.012, tinte);
    F.rbox(0, 0.05, 0.118, 0.43, 0.35, 0.03, 0.07, PAL.darkMetal);
    // Gitter aus Punkten, darauf das Gesicht
    if (!lod) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) F.ball(-0.18 + i * 0.045, 0.085 + j * 0.04 , 0.134, 0.0095, PAL.granite, { ws: 5, hs: 2, fest: true, sz: 0.5 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.09, 0.29, 0.13, 0.066, weiss, { ...stoff(lod, 16), sz: 0.35 });
      F.ball(s * 0.082, 0.272, 0.152, 0.036, tinte, { ...rund, ws: 12, sz: 0.35 });
      if (!lod) F.ball(s * 0.082 - 0.012, 0.288, 0.164, 0.011, weiss, klein);
      F.rod([s * 0.15, 0.345, 0.14], [s * 0.05, 0.375, 0.14], 0.012, tinte, stab);
    }
    rohr(F, [[-0.055, 0.175, 0.139], [-0.025, 0.205, 0.142], [0, 0.212, 0.143], [0.025, 0.205, 0.142], [0.055, 0.175, 0.139]], 0.0095, weiss, 5, 3);
    F.lathe(0.115, 0.2, 0.158, [[0, -0.026], [0.02, -0.014], [0.022, 0], [0.01, 0.028], [0, 0.04]], PAL.skyTop, { seg: 8 });
    // Knöpfe obenauf und der Tragriemen
    for (let i = 0; i < 3; i++) F.rod([-0.08 + i * 0.08, 0.43, 0], [-0.08 + i * 0.08, 0.452, 0], 0.024, [rot, senf, gruen][i], { seg: 9, caps: true });
    rohr(F, [[-0.25, 0.3, 0], [-0.33, 0.44, -0.01], [-0.2, 0.6, -0.02], [0.02, 0.645, -0.02], [0.22, 0.6, -0.02], [0.34, 0.44, -0.01], [0.25, 0.3, 0]], 0.016, senf, 6, 4);
  });
  return { w: 1.58, d: 1.02, h: 1.7, fleck: [1.5, 0.95] };
}

// Arona. Auf dem Boot wurde Adam seekrank und klammerte sich an den Mast. Die Robbe kann das auch.
function mastrobbe(b) {
  const { F, lod } = b;
  // das Meer
  F.lathe(0, 0, 0, [[0.86, 0], [0.84, 0.04], [0.7, 0.06], [0, 0.07]], PAL.water, { seg: lod ? 12 : 30, sz: 0.66 });
  for (const [r, w0, n] of [[0.74, 0.3, 5], [0.7, 2.2, 5], [0.76, 4.4, 5]]) {
    const pts = Array.from({ length: n }, (_, i) => [Math.sin(w0 + i * 0.2) * r, 0.066 + Math.sin((i / (n - 1)) * Math.PI) * 0.02, Math.cos(w0 + i * 0.2) * r * 0.66]);
    rohr(F, pts, (t) => 0.006 + 0.02 * Math.sin(t * Math.PI), weiss, 5, 3);
  }
  // das Boot liegt schräg in der Welle
  b.xf([0, 0.048, 0], [0, 0.12, 0.13], 1, () => {
    b.organisch(() => {
      F.lathe(0, 0, 0, [[0.36, 0], [0.5, 0.1], [0.6, 0.24], [0.64, 0.36], [0.6, 0.365], [0.56, 0.29], [0, 0.29]], weiss, { seg: lod ? 12 : 32, sz: 0.52 });
      F.lathe(0, 0.2, 0, [[0.578, 0], [0.612, 0.07]], blau, { seg: lod ? 12 : 32, sz: 0.53, top: false });
    }, true);
    schlaufe(F, Array.from({ length: lod ? 10 : 24 }, (_, i) => [Math.sin((i / (lod ? 10 : 24)) * TAU) * 0.625, 0.368, Math.cos((i / (lod ? 10 : 24)) * TAU) * 0.325]), 0.022, hellholz, 6);
    if (!lod) for (const x of [-0.24, -0.08, 0.08, 0.24]) F.box(x, 0.287, 0, 0.012, 0.008, 0.46, hellholz);
    // Mast mit gerefftem Segel und Wimpel
    F.rod([0, 0.28, 0.06], [0, 1.72, 0.06], 0.034, hellholz, { seg: lod ? 7 : 14, caps: true });
    F.ball(0, 1.735, 0.06, 0.045, PAL.gold, rund);
    F.rod([-0.05, 1.3, 0.06], [0.5, 1.26, 0.02], 0.02, hellholz, { seg: 6, caps: true });
    rohr(F, [[0.02, 1.35, 0.06], [0.16, 1.37, 0.05], [0.32, 1.34, 0.035], [0.47, 1.31, 0.025]], (t) => 0.055 - 0.02 * Math.abs(t - 0.4), PAL.wall[0], lod ? 6 : 9, 4);
    if (!lod) for (const x of [0.1, 0.22, 0.34]) F.bau.xf([x, 1.345, 0.045], [0, 0, 1.5], 1, () => F.torus(0, 0, 0, 0.058, 0.007, rot, { seg: 12, tube: 4 }));
    vier(F, [0.01, 1.7, 0.06], [-0.26, 1.66, 0.09], [-0.18, 1.61, 0.08], [0.01, 1.57, 0.06], rot);
    for (const [x, z] of [[-0.58, -0.02], [0.58, -0.02]]) F.rod([0, 1.6, 0.06], [x, 0.38, z], 0.006, PAL.stone, { seg: 3, caps: true });
    // die Robbe umarmt den Mast, ihr ist flau
    const grau = PAL.steel;
    b.organisch(() => b.xf([-0.07, 0.29, -0.14], [0, -0.05, -0.06], 1.12, () => {
      F.ball(0, 0.26, 0.045, 0.165, grau, { ...stoff(lod, 18), sy: 1.45, sz: 0.88 });
      F.ball(0, 0.24, 0.092, 0.12, weiss, { ...stoff(lod, 14), sy: 1.45, sz: 0.8 });
      // Schwanzflosse
      for (const s of [-1, 1]) F.bau.xf([s * 0.09, 0.04, 0.12], [0, s * 0.5, 0], 1, () => F.ball(0, 0, 0.05, 0.085, grau, { ...rund, sx: 0.6, sy: 0.3, sz: 1.2 }));
      b.xf([-0.1, 0.62, 0.07], [0.02, -0.1, -0.3], 1.02, () => {
        F.ball(0, 0, 0, 0.2, grau, { ...stoff(lod, 20), sy: 0.92 });
        for (const s of [-1, 1]) {
          F.ball(s * 0.05, -0.055, 0.165, 0.058, weiss, { ...rund, ws: 10, sy: 0.8 });
          // grüne Backen, Augen als Kringel
          F.ball(s * 0.13, -0.02, 0.135, 0.05, PAL.kaktus[1], { ...rund, sz: 0.5 });
          F.ball(s * 0.082, 0.05, 0.158, 0.05, weiss, { ...rund, ws: 12, sz: 0.5 });
          if (!lod) rohr(F, Array.from({ length: 10 }, (_, i) => [s * 0.082 + Math.cos(i * 0.95) * (0.006 + i * 0.0032), 0.05 + Math.sin(i * 0.95) * (0.006 + i * 0.0032), 0.184 - i * 0.0008]), 0.0048, tinte, 4, 2);
          else F.ball(s * 0.082, 0.05, 0.178, 0.022, tinte, klein);
          if (!lod) for (const k of [-1, 0, 1]) F.rod([s * 0.08, -0.055 + k * 0.014, 0.2], [s * 0.19, -0.05 + k * 0.034, 0.19], 0.0035, tinte, { seg: 3, caps: true });
        }
        F.ball(0, -0.02, 0.215, 0.027, tinte, { ...rund, sx: 1.3 });
        rohr(F, [[-0.045, -0.115, 0.175], [-0.02, -0.1, 0.192], [0, -0.112, 0.196], [0.02, -0.1, 0.192], [0.045, -0.115, 0.175]], 0.0075, tinte, 4, 2);
        F.lathe(-0.16, 0.11, 0.1, [[0, -0.022], [0.018, -0.012], [0.02, 0], [0.008, 0.026], [0, 0.036]], PAL.skyTop, { seg: 7 });
      });
      // beide Flossen um den Mast
      for (const s of [-1, 1]) rohr(F, [[s * 0.12, 0.36, 0.05], [0.05 + s * 0.17, 0.36 + s * 0.02, 0.16], [0.06 + s * 0.06, 0.38 + s * 0.045, 0.245], [0.06 - s * 0.07, 0.39 + s * 0.05, 0.235]], (t) => 0.05 - 0.01 * t, grau, lod ? 5 : 9, 5);
    }), FIGUR);
    // der Eimer steht bereit
    F.lathe(0.33, 0.288, 0.04, [[0.065, 0], [0.085, 0.13], [0.092, 0.135], [0.092, 0.145], [0.078, 0.145], [0.07, 0.05], [0, 0.05]], gruen, { seg: lod ? 8 : 16 });
    // Rettungsring an der Seite
    b.xf([-0.28, 0.22, 0.315], [Math.PI / 2 + 0.3, 0, 0.16], 1, () => {
      F.torus(0, 0, 0, 0.095, 0.032, weiss, { seg: lod ? 9 : 20, tube: 7 });
      if (!lod) for (let i = 0; i < 4; i++) F.bau.xf([Math.sin(i * TAU / 4) * 0.095, 0, Math.cos(i * TAU / 4) * 0.095], [0, i * TAU / 4, Math.PI / 2], 1, () => F.torus(0, 0, 0, 0.033, 0.009, rot, { seg: 9, tube: 4 }));
    });
  });
  return { w: 1.74, d: 1.16, h: 1.84, fleck: [1.55, 1.0] };
}

// Adeje. Der Sonnenuntergang war traumhaft, aber der Chat sah nur nach, wie übel Adam war. Die Sonne ist beleidigt.
function schmollsonne(b) {
  const { F, L, lod } = b;
  // das Meer aus drei Wellenbrettern hintereinander
  F.rbox(0, 0, 0, 1.64, 0.06, 0.9, 0.03, PAL.wall[0]);
  const welle = (z, y, farbe, ver) => {
    const n = lod ? 8 : 20;
    const oben = Array.from({ length: n + 1 }, (_, i) => [0.78 - (i / n) * 1.56, y + 0.035 * Math.sin((i / n) * TAU * 2.5 + ver)]);
    F.extrude([[-0.78, 0.05], [0.78, 0.05], ...oben], z - 0.03, z + 0.03, farbe);
    rohr(F, oben.map(([x, h]) => [x, h, z]), 0.012, weiss, 4, 1);
    return oben;
  };
  // die Schaumkante läuft auf dem Brett mit
  const brett = (z, y, farbe, ver) => b.xf([0, 0, z], [0, 0, 0], 1, () => welle(0, y, farbe, ver));
  brett(-0.24, 0.4, PAL.marine, 0.4);
  brett(0.04, 0.29, blau, 2.2);
  brett(0.3, 0.19, PAL.water, 4.1);
  // die Sonne steckt halb im Wasser, mit Strahlen
  const [sy, r] = [0.72, 0.42];
  b.xf([0.02, sy, -0.09], [0, 0, 0], 1, () => {
    L.ball(0, 0, 0, r, PAL.orange, { ...stoff(lod, 26), sz: 0.3, ...schein });
    const n = lod ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const w = -1.75 + (i / (n - 1)) * 3.5;
      const l = i % 2 ? 0.13 : 0.2;
      L.rod([Math.sin(w) * (r + 0.05), Math.cos(w) * (r + 0.05), -0.02], [Math.sin(w) * (r + 0.05 + l), Math.cos(w) * (r + 0.05 + l), -0.02], 0.032, i % 2 ? PAL.gold : PAL.signYellow, { r1: 0.014, seg: 6, caps: true, ...schein });
    }
    // sie schmollt: halbe Lider, Mund nach unten, Backen
    for (const s of [-1, 1]) {
      F.ball(s * 0.14, 0.08, 0.108, 0.068, weiss, { ...stoff(lod, 16), sz: 0.4 });
      F.ball(s * 0.14 + 0.03, 0.07, 0.132, 0.034, tinte, { ...rund, ws: 12, sz: 0.4 });
      F.bau.xf([s * 0.14, 0.105, 0.112], [0, 0, -s * 0.2], 1, () => F.ball(0, 0.012, 0.002, 0.075, PAL.kuerbis[0], { ...rund, ws: 14, sy: 0.55, sz: 0.46 }));
      F.ball(s * 0.25, -0.05, 0.085, 0.05, PAL.wall[2], { ...rund, sz: 0.4 });
    }
    rohr(F, [[-0.09, -0.13, 0.112], [-0.045, -0.095, 0.118], [0, -0.085, 0.12], [0.045, -0.095, 0.118], [0.09, -0.13, 0.112]], 0.014, tinte, 6, 3);
    F.ball(0, -0.145, 0.112, 0.04, PAL.kuerbis[1], { ...rund, sx: 1.5, sy: 0.5, sz: 0.5 });
  });
  // Sonnenliege-Tuch und Fernglas liegen unbeachtet im Sand davor, das Handy zeigt ein grünes Gesicht
  b.xf([-0.56, 0.055, 0.32], [0, 0.35, 0], 1, () => {
    b.xf([0, 0.0, 0.03], [-0.3, 0, 0], 1, () => {
      F.rbox(0, 0.012, 0, 0.2, 0.37, 0.026, 0.02, tinte);
      L.box(0, 0.035, 0.0135, 0.172, 0.325, 0.004, PAL.skyHorizon, { flat: true, k: 0.9 });
      L.ball(0, 0.2, 0.016, 0.066, PAL.kaktus[1], { ...rund, ws: 14, sz: 0.2, flat: true });
      for (const s of [-1, 1]) F.ball(s * 0.024, 0.213, 0.03, 0.009, tinte, klein);
      F.rod([-0.024, 0.17, 0.029], [0.024, 0.176, 0.029], 0.004, tinte, { seg: 3, caps: true });
      for (let i = 0; i < 3; i++) L.box(-0.02 + (i % 2) * 0.02, 0.06 + i * 0.022, 0.0165, 0.11, 0.013, 0.003, weiss, { flat: true });
    });
    F.rod([0, 0.004, -0.12], [0, 0.2, -0.045], 0.01, hellholz, stab);
  });
  // eine Möwe schaut ebenfalls aufs Handy
  b.organisch(() => b.xf([-0.2, 0.055, 0.37], [0, -1.15, 0], 0.62, () => {
    F.ball(0, 0.17, 0, 0.14, weiss, { ...stoff(lod, 14), sz: 1.25, sy: 0.95 });
    F.ball(0, 0.19, -0.05, 0.13, PAL.concrete, { ...stoff(lod, 12), sx: 1.12, sz: 1.15, sy: 0.85 });
    b.xf([0, 0.36, 0.09], [0.35, 0, 0], 0.62, () => kopf(b, weiss, { ohr: 'ohne', mund: 'schnabel' }));
    for (const s of [-1, 1]) {
      F.rod([s * 0.05, 0.0, 0.01], [s * 0.05, 0.08, 0], 0.014, PAL.orange, stab);
      F.ball(s * 0.05, 0.012, 0.045, 0.04, PAL.orange, { ...klein, sy: 0.3, sz: 1.3 });
    }
  }), FIGUR);
  return { w: 1.66, d: 0.96, h: 1.42, fleck: [1.55, 0.85] };
}

// Hammersbach. Vor der Ronneburg hing ein Schild, das keiner gesehen hat: „das steht doch geschlossen“.
function burgtor(b) {
  const { F, lod } = b;
  const stein = PAL.stone;
  F.rbox(0, 0, 0.02, 1.62, 0.05, 1.0, 0.03, PAL.cobble);
  // zwei Türme und dazwischen das Tor
  for (const s of [-1, 1]) {
    F.lathe(s * 0.52, 0.04, -0.12, [[0.25, 0], [0.23, 0.05], [0.22, 1.12], [0.26, 1.18], [0.26, 1.28], [0.2, 1.28], [0.2, 1.22], [0, 1.22]], stein, { seg: lod ? 9 : 20 });
    const n = lod ? 5 : 8;
    for (let i = 0; i < n; i++) F.bau.xf([s * 0.52, 1.315, -0.12], [0, (i / n) * TAU + 0.2, 0], 1, () => F.box(0, 0, 0.228, 0.1, 0.1, 0.066, stein));
    if (!lod) for (let i = 0; i < 12; i++) {
      const w = -1.2 + ((i * 0.77) % 2.4);
      F.bau.xf([s * 0.52, 0.12 + i * 0.085, -0.12], [0, w, 0], 1, () => F.box(0, 0, 0.221, 0.1, 0.05, 0.022, i % 2 ? PAL.concrete : PAL.granite));
    }
    // Schießscharte
    F.rbox(s * 0.52, 0.72, 0.09, 0.05, 0.2, 0.02, 0.01, tinte);
  }
  F.rbox(0, 0.04, -0.16, 0.7, 1.12, 0.2, 0.02, PAL.concrete);
  for (let i = 0; i < 3; i++) F.rbox(-0.2 + i * 0.2, 1.15, -0.16, 0.12, 0.1, 0.2, 0.015, PAL.concrete);
  // der Torbogen mit zwei schweren Flügeln
  const bogen = (r, h) => [[r, 0], ...Array.from({ length: lod ? 7 : 15 }, (_, i) => [Math.cos((i / (lod ? 6 : 14)) * Math.PI) * r, h + Math.sin((i / (lod ? 6 : 14)) * Math.PI) * r]), [-r, 0]];
  b.xf([0, 0.048, -0.075], [0, 0, 0], 1, () => {
    F.extrude(bogen(0.29, 0.58), 0, 0.045, PAL.granite);
    F.extrude(bogen(0.24, 0.57), 0.02, 0.065, PAL.trunk);
    if (!lod) for (const x of [-0.16, -0.08, 0.08, 0.16]) F.box(x, 0.01, 0.0655, 0.009, 0.55 + Math.sqrt(0.0576 - x * x), 0.004, PAL.walnut);
    F.box(0, 0.006, 0.066, 0.016, 0.8, 0.006, tinte);
    for (const s of [-1, 1]) {
      for (const y of [0.14, 0.5]) {
        F.rbox(s * 0.12, y, 0.066, 0.2, 0.035, 0.014, 0.006, PAL.darkMetal);
        if (!lod) for (const k of [0.05, 0.12, 0.19]) F.ball(s * k, y + 0.0175, 0.075, 0.011, PAL.darkMetal, { ws: 6, hs: 2, fest: true });
      }
      ring(F, s * 0.07, 0.35, 0.085, 0.04, 0.009, PAL.brass, 6);
    }
    // eine Kette mit Schloss hängt durch beide Ringe
    const kette = weicheBahn([[-0.07, 0.31, 0.092], [-0.035, 0.255, 0.1], [0, 0.24, 0.102], [0.035, 0.255, 0.1], [0.07, 0.31, 0.092]], lod ? 1 : 2);
    kette.forEach((p, i) => F.ball(...p, 0.014, chrom, { ws: 6, hs: 3, fest: true, sx: i % 2 ? 1.4 : 0.9 }));
    F.rbox(0, 0.15, 0.085, 0.09, 0.075, 0.034, 0.014, PAL.gold);
    ring(F, 0, 0.225, 0.102, 0.026, 0.008, chrom, 6);
    F.ball(0, 0.188, 0.104, 0.01, tinte, klein);
  });
  // das Schild rechts unten: rund, rot, mit weißem Balken. Gut versteckt hinter Efeu
  b.xf([0.47, 0.048, 0.3], [-0.06, -0.12, 0.05], 1, () => {
    F.rod([0, 0, 0], [0, 0.42, 0], 0.014, holz, stab);
    F.rod([0, 0.42, -0.006], [0, 0.42, 0.014], 0.125, weiss, { seg: lod ? 10 : 24, caps: true });
    F.rod([0, 0.42, 0.01], [0, 0.42, 0.022], 0.11, rot, { seg: lod ? 10 : 24, caps: true });
    F.rbox(0, 0.4, 0.02, 0.15, 0.04, 0.01, 0.006, weiss);
  });
  b.organisch(() => {
    for (let i = 0; i < (lod ? 5 : 12); i++) F.ball(0.62 + Math.sin(i * 2.4) * 0.09, 0.11 + (i % 5) * 0.045, 0.32 + Math.cos(i * 2.1) * 0.08, 0.065, i % 3 ? PAL.fir : gruen, { ws: 8, hs: 4, fest: true, laub: false });
  }, true);
  // auf dem Tor schläft der Wächter
  const fell = PAL.rindeKiefer[1];
  b.organisch(() => b.xf([-0.02, 1.4, -0.1], [0.12, -0.12, 0.2], 0.92, () => {
    kopf(b, fell, { hell: PAL.wall[0], zu: true });
    // Eisenhut, tief in die Stirn gerutscht
    F.lathe(0, 0.085, -0.01, [[0.27, 0], [0.275, 0.014], [0.19, 0.045], [0.18, 0.1], [0.12, 0.16], [0, 0.185]], chrom, { seg: lod ? 9 : 22, bottom: true });
    F.torus(0, 0.135, -0.01, 0.188, 0.011, PAL.brass, { seg: lod ? 9 : 22, tube: 4 });
    F.ball(0, 0.275, -0.01, 0.026, PAL.brass, klein);
  }), FIGUR);
  b.organisch(() => {
    F.ball(0, 1.17, -0.17, 0.2, PAL.marine, { ...stoff(lod, 16), sx: 1.1, sy: 0.75, sz: 0.5 });
    for (const s of [-1, 1]) F.ball(s * 0.22, 1.265, -0.04, 0.05, fell, { ...rund, sy: 0.75, sz: 1.2 });
  }, FIGUR);
  return { w: 1.64, d: 1.06, h: 1.7, fleck: [1.5, 0.95] };
}

// Friedrichsdorf. Lob aus dem Chat: „Dieser Mann trägt den Rollkragen mit Stil“. Niemand trägt ihn so wie die Schildkröte.
function rollkragen(b) {
  const { F, lod } = b;
  // kleines Podest wie auf dem Laufsteg
  F.lathe(-0.2, 0, 0, [[0.52, 0], [0.52, 0.1], [0.49, 0.13], [0, 0.132]], PAL.walnut, { seg: lod ? 12 : 30, sz: 0.86 });
  F.lathe(-0.2, 0.09, 0, [[0.51, 0], [0.528, 0.002], [0.528, 0.024], [0.49, 0.026]], PAL.gold, { seg: lod ? 12 : 30, sz: 0.86, top: false });
  const haut = PAL.kaktus[1];
  const strick = PAL.door[1];
  const masche = PAL.roof[2];
  b.organisch(() => b.xf([-0.2, 0.13, 0], [0, 0.18, 0], 1, () => {
    // Panzer hinten, Bauch vorn
    F.ball(0, 0.42, -0.07, 0.3, PAL.fir, { ...stoff(lod, 22), sy: 1.12, sz: 0.72, laub: false });
    if (!lod) for (const [x, y] of [[0, 0.5], [-0.14, 0.38], [0.14, 0.38], [0, 0.26], [-0.14, 0.6], [0.14, 0.6]]) F.ball(x, y, -0.07 - Math.sqrt(Math.max(0.01, 0.09 - x * x - (y - 0.42) ** 2 / 1.25)) * 0.68, 0.075, PAL.kohl[0], { ws: 6, hs: 3, fest: true, sz: 0.35, laub: false });
    // der Pullover: Bauch und Ärmel, gestrickt
    F.ball(0, 0.38, 0.05, 0.245, strick, { ...stoff(lod, 20), sy: 1.15, sz: 0.78 });
    // zwei Zackenbänder über die Brust, eins in Weiß
    if (!lod) for (const [y0, f] of [[0.47, weiss], [0.41, senf]]) rohr(F, Array.from({ length: 13 }, (_, i) => {
      const y = y0 + (i % 2 ? 0.03 : 0);
      const q = Math.sqrt(1 - ((y - 0.38) / 0.282) ** 2);
      const w = (i / 12 - 0.5) * 2.5;
      return [Math.sin(w) * 0.246 * q, y, 0.05 + Math.cos(w) * 0.192 * q];
    }), 0.009, f, 5, 1);
    F.lathe(0, 0.1, 0.03, [[0.17, 0], [0.185, 0.03], [0.18, 0.06]], masche, { seg: lod ? 9 : 20, sz: 0.85, bottom: true });
    // Beine und Füße
    for (const s of [-1, 1]) {
      F.rod([s * 0.1, 0.04, 0.02], [s * 0.1, 0.14, 0.02], 0.07, haut, { seg: 9, caps: true });
      F.ball(s * 0.11, 0.045, 0.07, 0.08, haut, { ...rund, ws: 10, sy: 0.6, sz: 1.35 });
      if (!lod) for (const k of [-1, 0, 1]) F.ball(s * 0.11 + k * 0.035, 0.03, 0.165, 0.014, PAL.wall[0], klein);
    }
    // der lange Hals steckt im Rollkragen
    rohr(F, [[0, 0.6, 0.02], [0, 0.78, 0.04], [0, 0.95, 0.05]], 0.095, haut, lod ? 6 : 12, 3);
    F.lathe(0, 0.6, 0.02, [[0.15, 0], [0.155, 0.05], [0.13, 0.08]], strick, { seg: lod ? 9 : 20, top: false });
    for (let i = 0; i < 4; i++) F.torus(0, 0.665 + i * 0.052, 0.025 + i * 0.006, 0.108 + (i === 3 ? 0.012 : 0), 0.034, i % 2 ? masche : strick, { seg: lod ? 9 : 18, tube: lod ? 4 : 6 });
    // der Kopf, ganz Kenner: ein Auge halb zu, Monokel, Bärtchen
    b.xf([0, 1.08, 0.08], [-0.08, 0.1, 0.05], 1.02, () => {
      F.ball(0, 0, 0, 0.19, haut, { ...stoff(lod, 20), sy: 0.88, sz: 1.08 });
      augen(b, 0.082, 0.045, 0.186, 0.027);
      F.bau.xf([-0.082, 0.062, 0.182], [0.2, 0, 0.12], 1, () => F.ball(0, 0, 0, 0.038, PAL.kaktus[0], { ...rund, sy: 0.55, sz: 0.62 }));
      ring(F, 0.084, 0.042, 0.203, 0.052, 0.008, PAL.gold, 8);
      rohr(F, [[0.13, 0.02, 0.2], [0.17, -0.06, 0.16], [0.14, -0.15, 0.12]], 0.004, PAL.gold, 4, 3);
      F.rod([0.05, 0.12, 0.17], [0.125, 0.135, 0.145], 0.01, PAL.fir, stab);
      rohr(F, [[-0.055, -0.05, 0.19], [-0.02, -0.07, 0.203], [0.03, -0.068, 0.203], [0.075, -0.035, 0.186]], 0.008, tinte, 5, 3);
      for (const s of [-1, 1]) {
        F.ball(s * 0.024, -0.005, 0.207, 0.007, tinte, klein);
        F.ball(s * 0.135, -0.03, 0.135, 0.032, rosa, { ...rund, sz: 0.4 });
      }
    });
    // ein Arm in der Hüfte, der andere richtet den Kragen
    rohr(F, [[-0.2, 0.52, 0.06], [-0.35, 0.42, 0.08], [-0.24, 0.28, 0.15]], 0.06, strick, lod ? 6 : 9, 3);
    F.ball(-0.225, 0.265, 0.165, 0.055, haut, rund);
    rohr(F, [[0.2, 0.52, 0.06], [0.32, 0.5, 0.14], [0.2, 0.64, 0.2]], 0.06, strick, lod ? 6 : 9, 3);
    F.ball(0.17, 0.68, 0.2, 0.052, haut, rund);
  }), FIGUR);
  // der Kleiderständer mit den übrigen Rollkragen, sie hängen hintereinander
  const kx = 0.56;
  for (const z of [-0.36, 0.2]) {
    F.rod([kx, 0.02, z], [kx, 1.12, z], 0.018, PAL.brass, { seg: 7, caps: true });
    F.rbox(kx, 0, z, 0.36, 0.03, 0.06, 0.012, PAL.brass);
  }
  F.rod([kx, 1.12, -0.38], [kx, 1.12, 0.22], 0.02, PAL.brass, { seg: 7, caps: true });
  [PAL.patina, senf, blau].forEach((f, i) => b.xf([kx, 1.02, -0.24 + i * 0.16], [0, -0.12 + i * 0.05, 0], 1, () => {
    F.rod([0, -0.02, 0], [0, 0.1, 0], 0.006, chrom, stab);
    F.rbox(0, -0.5, 0, 0.3, 0.46, 0.05, 0.022, f);
    for (const s of [-1, 1]) F.bau.xf([s * 0.14, -0.05, 0], [0, 0, s * 0.2], 1, () => F.rbox(0, -0.4, 0, 0.09, 0.4, 0.046, 0.02, f));
    F.lathe(0, -0.055, 0, [[0.07, 0], [0.066, 0.05], [0.072, 0.06], [0.05, 0.06], [0.05, 0.02], [0, 0.015]], f, { seg: lod ? 7 : 14, sz: 0.6 });
    if (!lod) F.box(0, -0.27, 0.0255, 0.26, 0.03, 0.005, weiss);
  }));
  return { w: 1.68, d: 0.92, h: 1.4, fleck: [1.5, 0.9] };
}

// Wuppertal. Adam stieg kurz aus dem ICE, um seiner eigenen Kamera zuzuwinken. Die winkt aus dem Fenster zurück.
function zugkamera(b) {
  const { F, L, lod } = b;
  // Bahnsteigkante mit weißem Streifen
  F.rbox(0, 0, 0.18, 1.62, 0.12, 0.72, 0.02, PAL.asphaltNeben);
  F.box(0, 0.114, 0.06, 1.6, 0.012, 0.09, weiss);
  if (!lod) for (let i = 0; i < 11; i++) F.rod([-0.75 + i * 0.15, 0.118, 0.17], [-0.75 + i * 0.15, 0.127, 0.17], 0.02, PAL.signYellow, { seg: 6, caps: true });
  // die Wagenwand: unten der rote Streifen, oben rund
  const z = -0.26;
  const wand = (x, w, y, h, farbe, t = 0.12) => F.rbox(x, y, z, w, h, t, 0.02, farbe);
  wand(0, 1.6, 0.06, 0.56, PAL.frame);
  F.box(0, 0.42, z, 1.604, 0.07, 0.128, rot);
  wand(0, 1.6, 1.22, 0.2, PAL.frame);
  for (const x of [-0.678, 0.678]) wand(x, 0.236, 0.6, 0.64, PAL.frame, 0.116);
  F.bau.xf([0, 1.41, z], [0, 0, 0], 1, () => F.rod([-0.81, 0, -0.03], [0.81, 0, -0.03], 0.09, PAL.concrete, { seg: lod ? 8 : 16, caps: true }));
  // der Rahmen des Fensters und das Abteil dahinter
  F.rbox(0, 0.6, z - 0.055, 1.14, 0.64, 0.012, 0.006, PAL.walnut);
  for (const [x, y, w, h] of [[0, 0.6, 1.16, 0.045], [0, 1.195, 1.16, 0.045], [-0.56, 0.6, 0.045, 0.64], [0.56, 0.6, 0.045, 0.64]]) F.rbox(x, y, z + 0.055, w, h, 0.03, 0.012, tinte);
  // Vorhang links, Kopfstütze rechts
  for (let i = 0; i < (lod ? 2 : 4); i++) F.rbox(-0.5 + i * 0.045, 0.64, z + 0.005, 0.05, 0.56, 0.05, 0.02, i % 2 ? PAL.roof[3] : PAL.steel);
  F.rbox(0.38, 0.62, z - 0.005, 0.24, 0.44, 0.06, 0.05, blau);
  F.rbox(0.38, 0.96, z + 0.022, 0.2, 0.1, 0.03, 0.02, weiss);
  // die Kamera lehnt am Fenster, mit Handschuh
  b.xf([-0.06, 0.65, z + 0.09], [0, 0.12, 0.05], 1.12, () => {
    F.rbox(0, 0, 0, 0.36, 0.25, 0.16, 0.035, PAL.darkMetal);
    F.rbox(0.02, 0.24, 0, 0.16, 0.06, 0.1, 0.02, PAL.darkMetal);
    F.rod([0, 0.115, 0.06], [0, 0.115, 0.13], 0.105, tinte, { seg: lod ? 9 : 22, caps: true });
    F.rod([0, 0.115, 0.12], [0, 0.115, 0.145], 0.088, PAL.glassDark, { seg: lod ? 9 : 22, caps: true });
    F.ball(-0.028, 0.15, 0.142, 0.026, weiss, { ...rund, sz: 0.35 });
    F.ball(0.034, 0.085, 0.143, 0.012, PAL.skyHorizon, { ...klein, sz: 0.35 });
    L.ball(-0.135, 0.2, 0.082, 0.02, rot, { ...klein, ...schein });
    rohr(F, [[-0.05, 0.02, 0.083], [0, 0.0, 0.09], [0.05, 0.02, 0.083]], 0.007, weiss, 4, 3);
    // Arm heraus aus dem Fenster
    rohr(F, [[0.17, 0.12, 0.02], [0.3, 0.15, 0.12], [0.33, 0.34, 0.17]], 0.024, tinte, 7, 4);
    b.xf([0.335, 0.39, 0.175], [0, 0, -0.28], 1, () => {
      F.ball(0, 0, 0, 0.055, weiss, { ...rund, ws: 10, sz: 0.6 });
      for (let i = 0; i < 4; i++) rohr(F, [[-0.04 + i * 0.026, 0.03, 0], [-0.052 + i * 0.035, 0.1 - Math.abs(i - 1.5) * 0.01, 0]], 0.0155, weiss, 6, 1);
      rohr(F, [[0.045, -0.01, 0], [0.09, 0.03, 0.005]], 0.017, weiss, 6, 1);
    });
  });
  // draußen winkt ein kleiner Igel mit Kappe zurück, das Gepäck daneben
  const braun = PAL.rindeOlive[0];
  b.organisch(() => b.xf([0.42, 0.118, 0.27], [0, 2.75, 0], 0.92, () => {
    rumpf(b, PAL.wall[0], { hell: PAL.wall[0] });
    F.ball(0, 0.24, -0.07, 0.2, braun, { ...stoff(lod, 16), sy: 1.15, sz: 0.85 });
    const n = lod ? 7 : 20;
    for (let i = 0; i < n; i++) {
      const [w, h] = [Math.sin(i * 2.4) * 1.15, -0.75 + 1.6 * ((i + 0.5) / n)];
      const q = Math.sqrt(1 - h * h * 0.8);
      const [x, y, c] = [Math.sin(w) * q * 0.19, 0.24 + h * 0.22, -0.07 - Math.cos(w) * q * 0.165];
      F.rod([x, y, c], [x * 1.28, y + 0.03 + h * 0.03, c - Math.cos(w) * 0.06], 0.028, i % 3 ? braun : PAL.walnut, { r1: 0.004, seg: 5, caps: true });
    }
    b.xf([0, 0.5, 0.03], [-0.16, 0, 0.06], 0.95, () => {
      kopf(b, PAL.wall[0], { innen: rosa, ohr: 'rund' });
      F.ball(0, 0.03, -0.06, 0.2, braun, { ...stoff(lod, 14), sx: 1.05 });
      F.lathe(0, 0.1, -0.005, [[0.178, 0], [0.165, 0.06], [0.09, 0.12], [0, 0.13]], rot, { seg: lod ? 8 : 18 });
      F.ball(0, 0.105, 0.17, 0.11, rot, { ...rund, sy: 0.14, sz: 0.85 });
    });
    arm(F, lod, [-0.15, 0.3, 0.04], [-0.28, 0.36, 0.08], [-0.31, 0.56, 0.1], PAL.wall[0]);
    arm(F, lod, [0.15, 0.3, 0.05], [0.2, 0.2, 0.12], [0.1, 0.17, 0.18], PAL.wall[0]);
  }), FIGUR);
  b.xf([-0.52, 0.12, 0.3], [0, 0.3, 0], 1, () => {
    F.rbox(0, 0.03, 0, 0.36, 0.3, 0.17, 0.04, senf);
    for (const s of [-1, 1]) {
      F.rbox(s * 0.11, 0.027, 0, 0.035, 0.307, 0.177, 0.008, PAL.trunk);
      F.ball(s * 0.12, 0.018, 0, 0.018, tinte, klein);
    }
    rohr(F, [[-0.07, 0.32, 0], [-0.06, 0.39, 0], [0.06, 0.39, 0], [0.07, 0.32, 0]], 0.013, PAL.trunk, 6, 3);
  });
  return { w: 1.64, d: 1.1, h: 1.52, fleck: [1.5, 0.95] };
}

// Offenburg. Der Hamburger Fischmarkt war auf Reisen, ganz im Süden. Der Kapitän hat schon ausgepackt.
function fischkapitaen(b) {
  const { F, lod } = b;
  // ein Steg
  for (let i = 0; i < 7; i++) F.rbox(-0.69 + i * 0.23, 0.05, 0, 0.215, 0.05, 0.92, 0.014, i % 2 ? hellholz : PAL.wood);
  for (const z of [-0.32, 0.32]) F.rbox(0, 0, z, 1.58, 0.056, 0.1, 0.012, holz);
  const y = 0.098;
  // der Poller mit Tau
  F.lathe(-0.62, y, -0.26, [[0.1, 0], [0.085, 0.03], [0.075, 0.26], [0.11, 0.3], [0.11, 0.34], [0, 0.37]], PAL.darkMetal, { seg: lod ? 8 : 18 });
  for (let i = 0; i < 3; i++) if (!lod || !i) F.torus(-0.62, y + 0.1 + i * 0.045, -0.26, 0.095, 0.022, PAL.wall[0], { seg: lod ? 7 : 16, tube: 4 });
  rohr(F, [[-0.54, y + 0.12, -0.21], [-0.45, y + 0.04, -0.1], [-0.52, y + 0.02, 0.06], [-0.66, y + 0.02, 0.05], [-0.63, y + 0.02, -0.08]], 0.02, PAL.wall[0], 6, 3);
  // der Fisch steht auf der Schwanzflosse
  const schuppe = blau;
  b.organisch(() => b.xf([-0.06, y, -0.02], [0, 0.12, 0], 1, () => {
    F.lathe(0, 0, 0, [[0.06, 0.06], [0.1, 0.16], [0.21, 0.34], [0.265, 0.55], [0.26, 0.76], [0.2, 0.94], [0.1, 1.04], [0, 1.07]], schuppe, { seg: lod ? 10 : 26, sz: 0.8, bottom: true });
    F.ball(0, 0.56, 0.07, 0.21, PAL.wall[3], { ...stoff(lod, 18), sy: 1.62, sz: 0.76 });
    for (const s of [-1, 1]) {
      F.bau.xf([s * 0.1, 0.05, 0.02], [0, 0, s * 1.1], 1, () => F.ball(0, 0, 0, 0.1, PAL.marine, { ...rund, ws: 12, sx: 0.62, sy: 1.5, sz: 0.42 }));
      // Seitenflossen: eine winkt, eine in der Hüfte
      const hoch = s > 0;
      F.bau.xf([s * 0.27, hoch ? 0.66 : 0.46, 0.05], [0, 0, hoch ? -0.75 : 0.5 + Math.PI], 1, () => F.ball(0, hoch ? 0.12 : -0.0, 0, 0.13, PAL.marine, { ...rund, ws: 12, sx: 0.5, sy: 1.15, sz: 0.3 }));
      // große runde Augen
      F.ball(s * 0.105, 0.84, 0.135, 0.075, weiss, { ...rund, ws: 14, sz: 0.62 });
      F.ball(s * 0.095, 0.838, 0.176, 0.037, tinte, { ...rund, ws: 10, sz: 0.4 });
      if (!lod) F.ball(s * 0.095 - 0.012, 0.854, 0.19, 0.012, weiss, klein);
      F.ball(s * 0.17, 0.74, 0.135, 0.036, rosa, { ...rund, sz: 0.4 });
    }
    // Lippen
    F.bau.xf([0, 0.72, 0.21], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.04, 0.02, PAL.wall[2], { seg: lod ? 7 : 14, tube: 6, sz: 0.8 }));
    F.ball(0, 0.72, 0.2, 0.034, PAL.roeschen[0], { ...rund, sz: 0.5 });
    // die Kapitänsmütze sitzt schief
    b.xf([0.015, 0.97, 0.01], [0.05, 0, -0.14], 1, () => {
      F.lathe(0, 0, 0, [[0.185, 0], [0.19, 0.07], [0.25, 0.14], [0.235, 0.175], [0, 0.19]], weiss, { seg: lod ? 10 : 24 });
      F.lathe(0, 0.004, 0, [[0.19, 0], [0.196, 0.055]], PAL.marine, { seg: lod ? 10 : 24, top: false });
      F.ball(0, 0.012, 0.17, 0.12, tinte, { ...rund, sy: 0.14, sz: 0.75 });
      F.torus(0, 0.058, 0, 0.196, 0.008, PAL.gold, { seg: lod ? 10 : 24, tube: 4 });
      F.rod([0, 0.05, 0.205], [0, 0.125, 0.225], 0.008, PAL.gold, stab);
      rohr(F, [[-0.032, 0.08, 0.21], [-0.02, 0.055, 0.212], [0, 0.048, 0.212], [0.02, 0.055, 0.212], [0.032, 0.08, 0.21]], 0.0065, PAL.gold, 4, 2);
    });
    // Halstuch
    F.torus(0, 0.6, 0.012, 0.252, 0.022, rot, { seg: lod ? 10 : 24, tube: 5, sz: 0.86 });
    for (const s of [-1, 1]) F.bau.xf([0.02, 0.585, 0.24], [0.1, 0, s * 0.5], 1, () => F.ball(0, -0.06, 0, 0.06, rot, { ...rund, sx: 0.5, sz: 0.3 }));
  }), FIGUR);
  // der offene Koffer mit Eis und kleinen Fischen
  b.xf([0.38, y, 0.24], [0, -0.32, 0], 1, () => {
    F.rbox(0, 0, 0, 0.5, 0.15, 0.32, 0.03, PAL.door[3]);
    for (const x of [-0.16, 0.16]) F.rbox(x, -0.0005, 0, 0.04, 0.155, 0.328, 0.008, PAL.walnut);
    b.xf([0, 0.145, -0.16], [-0.3, 0, 0], 1, () => {
      F.rbox(0, 0, -0.02, 0.5, 0.32, 0.05, 0.03, PAL.door[3]);
      F.rbox(0, 0.025, 0.004, 0.44, 0.27, 0.014, 0.02, PAL.wall[3]);
      // Aufkleber: ein Anker und ein Leuchtturm
      F.rod([-0.12, 0.09, 0.016], [-0.12, 0.2, 0.016], 0.009, PAL.marine, stab);
      rohr(F, [[-0.17, 0.13, 0.016], [-0.15, 0.09, 0.016], [-0.12, 0.08, 0.016], [-0.09, 0.09, 0.016], [-0.07, 0.13, 0.016]], 0.009, PAL.marine, 4, 2);
      if (!lod) ring(F, -0.12, 0.215, 0.016, 0.016, 0.006, PAL.marine, 5);
      F.rod([0.12, 0.07, 0.014], [0.12, 0.2, 0.014], 0.032, weiss, { r1: 0.022, seg: 8, caps: true });
      for (const h of [0.1, 0.15]) F.rod([0.12, h, 0.0145], [0.12, h + 0.022, 0.0145], 0.032, rot, { seg: 8, caps: true });
      F.ball(0.12, 0.215, 0.014, 0.024, rot, klein);
    });
    F.rbox(0, 0.135, 0.0, 0.44, 0.03, 0.27, 0.012, PAL.skyHorizon);
    for (let i = 0; i < (lod ? 4 : 16); i++) F.bau.xf([-0.19 + ((i * 0.137) % 0.38), 0.17, -0.1 + ((i * 0.083) % 0.21)], [i, i * 2, 0.4], 1, () => F.box(0, -0.02, 0, 0.045, 0.045, 0.045, i % 2 ? weiss : PAL.wall[3]));
    for (const [x, c, f] of [[-0.13, 0.3, PAL.orange], [0.02, -0.15, chrom], [0.15, 0.2, rosa]]) b.xf([x, 0.2, 0.02], [0.5, 0, c], 1, () => {
      F.ball(0, 0.03, 0, 0.055, f, { ...klein, ws: 8, sy: 1.7, sz: 0.6 });
      F.ball(0, -0.07, 0, 0.035, f, { ...klein, sx: 1.4, sz: 0.4 });
      if (!lod) for (const s of [-1, 1]) F.ball(s * 0.026, 0.085, 0.026, 0.011, tinte, { ws: 5, hs: 2, fest: true });
    });
  });
  // Möwe auf dem Poller hat etwas gerochen
  b.organisch(() => b.xf([-0.62, y + 0.35, -0.26], [0, 0.45, 0], 0.74, () => {
    F.ball(0, 0.15, -0.01, 0.13, weiss, { ...stoff(lod, 14), sz: 1.3, sy: 0.95 });
    for (const s of [-1, 1]) {
      F.ball(s * 0.1, 0.17, -0.05, 0.1, PAL.concrete, { ...klein, ws: 9, sx: 0.45, sz: 1.6, sy: 0.8 });
      F.rod([s * 0.045, 0.0, 0.01], [s * 0.045, 0.06, 0], 0.013, PAL.orange, stab);
    }
    b.xf([0, 0.35, 0.08], [0.12, 0, 0], 0.66, () => kopf(b, weiss, { ohr: 'ohne', mund: 'schnabel' }));
  }), FIGUR);
  return { w: 1.62, d: 0.96, h: 1.3, fleck: [1.5, 0.9] };
}

const stuecke = { schrankenmann, draisine, schweinepaar, saftmuesli, falschesfrankfurt, boxrezeption, mastrobbe, schmollsonne, burgtor, rollkragen, zugkamera, fischkapitaen };
export const ortsstueckeKleinorte4 = Object.fromEntries(Object.entries(stuecke).map(([name, bau]) => [name, leicht(schlank(bau))]));
