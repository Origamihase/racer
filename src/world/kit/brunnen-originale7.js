// Brunnen nach Fotos der Originale, Teil 7 (Issue 538). Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, currentDeco, statueRecol } from './brunnen-formen.js';
import { kreis, bogen, duese } from './brunnen-bauteile.js';
import { plushFigure, helmet } from './plueschfigur.js';
import { grau, roh, erz, wanne, seiten, ecken, passbecken, speier, teller, rosette, relief } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold, ink } = CITY;
const HAAR = { style: 'short', col: CITY.hair[0] };
const LOCKEN = { style: 'curly', col: CITY.hair[0] };

/** Mensch in eigener Haltung (plueschfigur.js) auf (x, y, z), Blick ry, Höhe h im Stehen; mat wie bei den Figuren, 'weiss': bemalt mit weißem Gewand, null: im Ortsstein. */
function mensch(b, mat, x, y, z, ry, h, opt, extra) {
  const rc = b.recol;
  b.recol = !mat ? currentDeco().statue : mat === 'weiss' ? (hex) => (hex === 0xffffff ? PAL.chalk : hex) : statueRecol(mat, STONE, PAL.red);
  b.xf([x, y, z], [0, ry, 0], h / 1.65, () => plushFigure(b, { skin: CITY.skin[0], hair: HAAR, lean: true, ...opt, extra }));
  b.recol = rc;
}
/** Eine Kette von Kugeln und Stäben: Glieder [x, y, z, r]. Körper von Tieren, Tüchern und Wellen. */
function glieder(b, P, col, o = {}) {
  const ws = b.lod ? 6 : o.ws ?? 10;
  P.forEach(([x, y, z, r], i) => {
    b.F.ball(x, y, z, r, col, { ws, hs: b.lod ? 4 : 6 });
    if (i) b.F.rod(P[i - 1].slice(0, 3), [x, y, z], P[i - 1][3] * 0.97, col, { r1: r * 0.97, seg: ws });
  });
}
/** Wasser, das als Film an einer senkrechten Fläche herabläuft: Mitte (x, y, z), Blick a, Breite w, Höhe h. */
function film(b, x, y, z, a, w, h) {
  b.at(x, y, z, a, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, w, h, SURF, { c: [0, -h], rings: 0.9 })));
}

// Lokomobile in Dahlhausen: Räder, Bullaugen und Rohre aus Bronze auf fünf hohen Stangen. Das Wasser rinnt aus dem Pilz ganz oben.
function bochum(b) {
  const { F } = b;
  const wy = 0.17;
  // flache Mulde aus Kopfstein mit eckigem Rand
  F.lathe(0, 0, 0, [[2.7, 0.09], [2.7, 0.22], [2.66, 0.25], [2.34, 0.25], [2.3, 0.2]], STONE, { seg: 6, facet: true, a0: PI / 6, a1: PI / 6 + TAU, top: false, ks: [0.7, 0.9, 1, 1, 0.72] });
  F.lathe(0, 0, 0, [[2.31, 0.2], [1.7, 0.15], [0.02, 0.11]], STONE, { seg: 6, facet: true, a0: PI / 6, a1: PI / 6 + TAU, top: false, ks: [0.72, 0.66, 0.6] });
  // die Pflasterreihen der Mulde liegen im Kreis, in der Mitte steht das Wasser
  if (!b.lod) for (const r of [1.62, 1.8, 1.98]) kreis(Math.round(r * 15), r, (x, z, a, i) => b.at(x, 0, z, a, () => F.box(0, 0.11, 0, 0.35, 0.095 + (r - 1.6) * 0.06, 0.15, STONE, { k: 0.78 + 0.1 * ((i * 3 + Math.round(r * 5)) % 3) })), r);
  b.W.pool(0, wy, 0, 1.56, SURF, { hit: 0.7, seg: b.lod ? 14 : 30 });
  erz(b, 'bronze', () => {
    for (const [x, z] of [[-0.62, 0.34], [-0.36, 0.5], [-0.08, 0.42], [0.5, -0.1], [0.62, -0.36]]) F.rod([x, 0.1, z], [x, x < 0.2 ? 2.35 : 2.5, z], 0.062, grau(150), { seg: 8 });
    F.rod([0.5, 0.2, -0.1], [-0.08, 0.2, 0.42], 0.05, grau(120), { seg: 7 });
    // ein Rad mit Speichenkranz und Bullauge, die Achse steht nach vorn
    const rad = (x, y, z, ry, r, tief) => b.at(x, 0, z, ry, () => b.xf([0, y, 0], [PI / 2, 0, 0], 1, () => {
      F.torus(0, 0, 0, r, r * 0.17, grau(150), { seg: b.lod ? 14 : 28, tube: 7 });
      F.cyl(0, -tief, 0, r * 0.62, r * 0.62, tief + 0.05, grau(110), { seg: 6, bottom: true });
      F.cyl(0, 0.05, 0, r * 0.52, r * 0.52, 0.05, grau(185), { seg: 6 });
      F.torus(0, 0.1, 0, r * 0.33, r * 0.075, grau(225), { seg: 18, tube: 5 });
      F.cyl(0, 0.08, 0, r * 0.13, r * 0.11, 0.09, grau(60), { seg: 10 });
      kreis(6, r * 0.78, (px, pz) => F.box(px, -0.05, pz, r * 0.3, 0.1, r * 0.3, grau(130), { bottom: true }));
    }));
    rad(-0.3, 2.62, 0.42, -0.35, 0.6, 0.5);
    rad(-0.42, 2.66, -0.3, PI - 0.35, 0.52, 0.3);
    rad(0.6, 2.95, -0.12, 0.75, 0.34, 0.46);
    rad(0.62, 2.28, -0.08, 0.75, 0.34, 0.46);
    F.box(0.05, 2.5, -0.12, 1.15, 0.24, 0.34, grau(125), { bottom: true });
    // quer liegende Rohre und das Kolbengestänge
    F.rod([-1.02, 2.5, 0.28], [1.12, 2.62, 0.06], 0.055, grau(200), { seg: 8, caps: true });
    F.rod([-0.86, 2.86, 0.06], [-0.1, 2.9, 0.06], 0.075, grau(170), { seg: 8, caps: true });
    F.rod([-0.62, 3.05, 0.42], [-0.62, 3.62, 0.3], 0.03, grau(200), { seg: 6 });
    F.cyl(-0.62, 3.6, 0.3, 0.09, 0.12, 0.09, grau(170), { seg: 9, bottom: true });
    // der Kamin mit dem Pilz
    F.lathe(-0.36, 0, 0.06, [[0.26, 2.95], [0.26, 3.14], [0.15, 3.2], [0.13, 3.66], [0.18, 3.7]], grau(160), { seg: 12, bottom: true });
    F.lathe(-0.36, 0, 0.06, [[0.2, 3.7], [0.36, 3.8], [0.37, 3.86], [0.26, 3.97], [0.04, 4.02]], grau(175), { seg: b.lod ? 10 : 20, bottom: true });
    // Ketten an den hinteren Stangen
    if (!b.lod) for (let i = 0; i < 9; i++) F.ball(0.78, 0.5 + i * 0.2, -0.2, 0.05, grau(150 + (i % 2) * 40), { ws: 6, hs: 4, sy: 1.5 });
    if (!b.lod) F.rod([0.78, 0.12, -0.2], [0.78, 2.3, -0.2], 0.018, grau(120), { seg: 5 });
  });
  kreis(9, 0.37, (x, z, a) => bogen(b, [x - 0.36, 3.84, z + 0.06], [sin(a) * 0.55, 0.1, cos(a) * 0.55], wy, 0.026));
  return [wy, 4.02];
}

// Fischerbrunnen: runder Teich in einem Kranz aus Findlingen. Am Rand hockt der Fischer, aus dem Wasser schaut der Butt.
function stade(b) {
  const { F } = b;
  const wy = 0.3;
  F.lathe(0, 0, 0, [[2.72, 0.09], [2.7, 0.15], [2.3, 0.17], [2.06, 0.12], [0.02, 0.1]], STONE, { seg: b.lod ? 20 : 44, top: false, ks: [0.8, 1, 0.95, 0.7, 0.62] });
  b.W.pool(0, wy, 0, 2.12, SURF, { hit: 0.7, seg: b.lod ? 20 : 44 });
  const n = 19;
  kreis(n, 2.26, (x, z, a, i) => {
    if (i === 12) return; // hier sitzt der Fischer
    const r = 0.33 + 0.07 * ((i * 7) % 3);
    b.at(x, 0, z, a, () => F.ball(0, 0.28, 0, r, STONE, { ws: b.lod ? 6 : 9, hs: b.lod ? 4 : 6, sx: 1.12, sy: 0.72 + 0.1 * (i % 2), sz: 0.82, k: 0.86 + 0.09 * ((i * 5) % 4) }));
  }, 0.1);
  // der Fischer auf seinem Stein, die Füße im Wasser
  const a = 0.1 + 12 * TAU / n;
  b.at(sin(a) * 2.24, 0, cos(a) * 2.24, a + PI, () => {
    F.ball(0, 0.2, -0.02, 0.5, STONE, { ws: 10, hs: 6, sy: 0.7, sz: 0.85, k: 0.9 });
    erz(b, 'dunkel', () => b.organisch(() => {
      F.ball(0, 0.82, 0.02, 0.44, grau(170), { ws: 14, hs: 8, sy: 1.02, sz: 0.88 });
      F.ball(0, 1.05, 0.12, 0.36, grau(170), { ws: 14, hs: 8, sx: 1.25, sy: 0.8 });
      for (const k of [-1, 1]) {
        F.rod([k * 0.17, 0.62, 0.2], [k * 0.19, 0.72, 0.6], 0.15, grau(150), { seg: 9, r1: 0.13 });
        F.ball(k * 0.19, 0.72, 0.6, 0.135, grau(150), { ws: 9, hs: 6 });
        F.rod([k * 0.19, 0.72, 0.6], [k * 0.17, 0.2, 0.66], 0.13, grau(150), { seg: 9, r1: 0.1 });
        // die Arme liegen auf den Knien
        F.rod([k * 0.4, 1.06, 0.12], [k * 0.4, 0.82, 0.42], 0.125, grau(180), { seg: 8, r1: 0.1 });
        F.ball(k * 0.4, 0.82, 0.42, 0.1, grau(180), { ws: 8, hs: 5 });
        F.rod([k * 0.4, 0.82, 0.42], [k * 0.21, 0.88, 0.64], 0.1, grau(180), { seg: 8, r1: 0.075 });
        F.ball(k * 0.2, 0.89, 0.66, 0.085, grau(205), { ws: 8, hs: 5 });
      }
      F.ball(0, 1.28, 0.36, 0.2, grau(205), { ws: 12, hs: 8, sy: 1.15 });
      F.ball(0, 1.25, 0.56, 0.045, grau(215), { ws: 7, hs: 4, sy: 1.3 });
      F.ball(0, 1.17, 0.53, 0.06, grau(110), { ws: 7, hs: 3, sy: 0.35 });
      for (const k of [-1, 1]) F.ball(k * 0.08, 1.31, 0.53, 0.025, ink, { ws: 6, hs: 4 });
    }));
    // breiter Hut, vorn herabgebogen
    erz(b, 'dunkel', () => b.xf([0, 1.42, 0.32], [0.24, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.43, -0.05], [0.41, 0.0], [0.24, 0.05], [0.2, 0.17], [0.03, 0.22]], grau(165), { seg: b.lod ? 10 : 20, bottom: true, sx: 0.92, ks: [0.8, 0.95, 1, 1, 1.05] })));
  });
  // der Butt steht auf dem Schwanz und reißt das Maul auf
  b.xf([0.1, 0, -0.1], [0, a + 0.25, 0], 1, () => erz(b, 'dunkel', () => b.organisch(() => {
    F.cyl(0, 0.1, 0, 0.22, 0.13, 0.12, grau(150), { seg: 10 });
    glieder(b, [[0, 0.2, 0, 0.12], [0, 0.42, -0.05, 0.19], [0, 0.62, 0.0, 0.22], [0, 0.78, 0.09, 0.19]], grau(185), { ws: 10 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.02, 0.86 + k * 0.05, 0.22 - k * 0.05, 0.13, grau(195), { ws: 9, hs: 5, sy: 0.5, sz: 1.2 });
      F.ball(k * 0.16, 0.84, 0.1, 0.05, grau(230), { ws: 7, hs: 5 });
      F.ball(k * 0.2, 0.86, 0.13, 0.022, ink, { ws: 5, hs: 4 });
      F.ball(k * 0.24, 0.56, -0.02, 0.15, grau(165), { ws: 8, hs: 4, sx: 0.4, sy: 1.5 });
    }
  })));
  bogen(b, [0.1 + sin(a + 0.25) * 0.3, 0.92, -0.1 + cos(a + 0.25) * 0.3], [sin(a + 0.25) * 0.55, 1.5, cos(a + 0.25) * 0.55], wy, 0.032);
  return [wy, 1.75];
}

// Rossbändiger: in einem flachen Viereck bäumt sich das Ross auf, daneben stemmt sich der Mann dagegen. Drei niedrige Sprudel.
function schweinfurt(b, pass, rnd) {
  const { F } = b;
  const wy = 0.27;
  const [w, d] = [6.5, 4.5];
  for (const k of [-1, 1]) {
    F.box(k * (w / 2 - 0.16), 0.09, 0, 0.32, 0.29, d, STONE);
    F.box(0, 0.09, k * (d / 2 - 0.16), w - 0.64, 0.29, 0.32, STONE);
  }
  F.box(0, 0.09, 0, w - 0.64, 0.04, d - 0.64, STONE, { k: 0.62 });
  b.W.poolRect(0, wy, 0, w - 0.64, d - 0.64, SURF, { hit: 1.4 });
  F.box(0.1, 0.1, -0.25, 2.7, 0.4, 1.6, STONE, { k: 0.84 });
  F.box(0.1, 0.5, -0.25, 2.5, 0.1, 1.4, STONE, { k: 0.95 });
  const stein = (fn) => {
    const rc = b.recol;
    b.recol = currentDeco().statue;
    b.organisch(fn);
    b.recol = rc;
  };
  // das Ross: ein mächtiger, fast senkrechter Leib, der Kopf mit offenem Maul nach hinten geworfen
  stein(() => {
    const c = PAL.stone;
    glieder(b, [[-0.5, 0.7, -0.3, 0.62], [-0.62, 1.2, -0.3, 0.62], [-0.6, 1.75, -0.26, 0.55], [-0.46, 2.2, -0.2, 0.44], [-0.36, 2.6, -0.16, 0.33], [-0.3, 2.86, -0.13, 0.27]], c, { ws: 12 });
    glieder(b, [[-0.26, 3.0, -0.12, 0.29], [0.08, 2.98, -0.06, 0.23], [0.42, 2.92, 0.0, 0.18], [0.54, 2.9, 0.02, 0.17]], c, { ws: 10 });
    glieder(b, [[-0.1, 2.8, -0.08, 0.17], [0.36, 2.7, 0.0, 0.085]], c, { ws: 8 });
    // Mähne, Ohren, Augen
    for (let i = 0; i < 6; i++) F.ball(-0.5 - 0.07 * i, 3.02 - 0.25 * i, -0.22, 0.24, c, { ws: 8, hs: 5, sy: 0.8, k: 0.86 + 0.08 * (i % 2) });
    for (const k of [-1, 1]) {
      F.cyl(-0.32, 3.2, -0.12 + k * 0.13, 0.07, 0.015, 0.15, c, { seg: 6 });
      F.ball(0.02, 3.08, -0.07 + k * 0.17, 0.036, ink, { ws: 6, hs: 4 });
      // angezogene Vorderbeine
      F.rod([-0.3, 1.95, -0.2 + k * 0.3], [0.2, 2.1, -0.16 + k * 0.3], 0.18, c, { seg: 8, r1: 0.12 });
      F.ball(0.2, 2.1, -0.16 + k * 0.3, 0.125, c, { ws: 8, hs: 5 });
      F.rod([0.2, 2.1, -0.16 + k * 0.3], [0.12, 1.68, -0.14 + k * 0.3], 0.115, c, { seg: 8, r1: 0.08, caps: true });
      // Hinterbeine
      F.ball(-0.42, 0.82, -0.3 + k * 0.42, 0.33, c, { ws: 9, hs: 6, sy: 1.2 });
    }
    // Wellen und kleiner Delfin am Fuß
    for (const [x, z, r] of [[-1.02, 0.2, 0.26], [0.1, 0.3, 0.24], [1.05, 0.22, 0.3], [0.85, -0.55, 0.34]]) F.ball(x, 0.6, z, r, c, { ws: 8, hs: 5, sy: 0.6, k: 0.92 });
    glieder(b, [[-1.02, 0.66, 0.24, 0.16], [-1.06, 0.92, 0.18, 0.12], [-1.0, 1.14, 0.1, 0.07]], c, { ws: 8 });
    for (const k of [-1, 1]) F.ball(-1.0 + k * 0.08, 1.24, 0.08, 0.09, c, { ws: 6, hs: 4, sy: 1.1, sz: 0.5 });
  });
  // der Bändiger: breitbeinig, eine Hand am Hals des Rosses
  mensch(b, null, 0.72, 0.6, 0.02, -0.5, 1.95, { hair: LOCKEN, pose: { ar: [0.45, -0.62, 0.62], al: [-0.86, 0.3, 0.4], fr: [0.26, 0.064, 0.1], fl: [-0.2, 0.064, -0.05] } });
  for (const [x, z] of [[-2.25, 0.45], [0.35, 1.45], [2.3, 0.35]]) {
    b.F.cyl(x, 0.12, z, 0.16, 0.12, 0.34, PAL.steel, { seg: 10 });
    duese(b, x, z, wy, 0.42, rnd, 0.1);
  }
  return [wy, 3.4];
}

// Bläserbrunnen: vier dunkle Steintische voller Wasser, dazwischen der hohe Vierkantpfeiler. Oben trägt der Bläser sein gewundenes Horn.
function dortmund(b, pass, rnd) {
  const { F } = b;
  const wy = 0.2;
  const R = 5.7;
  for (const k of [-1, 1]) {
    F.box(k * (R / 2 - 0.14), 0.09, 0, 0.28, 0.2, R, STONE, { k: 0.8 });
    F.box(0, 0.09, k * (R / 2 - 0.14), R - 0.56, 0.2, 0.28, STONE, { k: 0.8 });
  }
  roh(b, () => F.box(0, 0.09, 0, R - 0.56, 0.04, R - 0.56, DECKE.anthrazit));
  b.W.poolRect(0, wy, 0, R - 0.56, R - 0.56, SURF, { hit: 2 });
  const T = 1.86;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [px, pz] = [x * 1.45, z * 1.45];
    roh(b, () => {
      F.box(px, 0.12, pz, T - 0.5, 0.4, T - 0.5, DECKE.anthrazit, { k: 0.8 });
      F.box(px, 0.5, pz, T, 0.26, T, DECKE.anthrazit, { bottom: true });
      F.box(px, 0.76, pz, T - 0.12, 0.012, T - 0.12, DECKE.anthrazit, { k: 1.15 });
      F.cyl(px, 0.77, pz, 0.1, 0.08, 0.05, PAL.steel, { seg: 10 });
    });
    for (const k of [-1, 1]) roh(b, () => {
      F.box(px + k * (T / 2 - 0.035), 0.755, pz, 0.07, 0.055, T, DECKE.anthrazit, { k: 1.12 });
      F.box(px, 0.755, pz + k * (T / 2 - 0.035), T - 0.14, 0.055, 0.07, DECKE.anthrazit, { k: 1.12 });
    });
    b.W.poolRect(px, 0.795, pz, T - 0.14, T - 0.14, SURF, { hit: 0.3 });
    duese(b, px, pz, 0.795, 0.42, rnd, 0.075);
    kreis(4, 0.09, (jx, jz, a) => bogen(b, [px + jx, 0.98, pz + jz], [sin(a) * 0.32, 1.5, cos(a) * 0.32], 0.795, 0.035), 0.3);
    // über die Kanten rinnt es ins Becken
    kreis(4, T / 2, (jx, jz, a) => { for (const s of [-0.5, 0.3]) bogen(b, [px + jx + cos(a) * s, 0.8, pz + jz - sin(a) * s], [sin(a) * 0.12, 0, cos(a) * 0.12], wy, 0.022); });
  }
  F.box(0, 0.09, 0, 0.66, 2.35, 0.66, STONE);
  F.box(0, 2.44, 0, 0.72, 0.09, 0.72, STONE, { k: 1.06, bottom: true });
  erz(b, 'dunkel', () => F.cyl(0, 2.53, 0, 0.32, 0.27, 0.12, grau(150), { seg: 12 }));
  // Der Bläser hält das große Horn vor dem Bauch und schaut zur Seite hinab
  mensch(b, 'dunkel', 0, 2.64, 0, 0.12, 2.0, { hair: { style: 'curly', col: CITY.hair[2] }, pose: { ar: [0.16, -0.9, 0.4], al: [-0.5, -0.62, 0.3], fr: [0.15, 0.064, 0.02], fl: [-0.12, 0.064, 0.1] } }, (bb, P) => {
    bb.F.ball(P.head[0], P.head[1] - P.hr * 0.55, P.head[2] + P.hr * 0.5, P.hr * 0.6, grau(150), { ws: 9, hs: 5, sy: 1.1, sz: 0.75 });
    bb.F.lathe(0, 0.42, 0, [[0.29, 0], [0.24, 0.24]], grau(150), { seg: 10, top: false, bottom: true });
    bb.xf([0.0, 0.76, 0.3], [PI / 2 - 0.22, 0, 0.1], 1, () => {
      bb.F.torus(0, 0, 0, 0.3, 0.05, grau(205), { seg: 22, tube: 6 });
      bb.F.torus(0, 0.075, 0, 0.26, 0.045, grau(185), { seg: 22, tube: 6 });
    });
    bb.F.rod([-0.26, 0.86, 0.33], [-0.55, 0.98, 0.3], 0.05, grau(205), { seg: 8, r1: 0.15, caps: true });
  });
  return [wy, 4.75];
}

/** Echse aus Bronze, die mit dem Kopf nach unten an einer runden Säule klebt; speit auf wy. */
function echse(b, a, r, y, wy) {
  erz(b, 'dunkel', () => b.at(sin(a) * r, 0, cos(a) * r, a, () => b.organisch(() => {
    const { F } = b;
    glieder(b, [[0, y, 0.2, 0.085], [0, y + 0.17, 0.09, 0.1], [0, y + 0.42, 0.075, 0.115], [0, y + 0.64, 0.07, 0.085], [0, y + 0.82, 0.13, 0.05], [0, y + 0.92, 0.24, 0.035], [0, y + 0.84, 0.32, 0.028]], grau(150), { ws: 8 });
    F.ball(0, y - 0.03, 0.29, 0.07, grau(150), { ws: 8, hs: 4, sy: 0.6, sz: 1.3 });
    if (b.lod) return;
    for (const k of [-1, 1]) for (const [h, s] of [[0.22, -1], [0.58, 1]]) {
      F.rod([k * 0.06, y + h, 0.06], [k * 0.21, y + h + s * 0.05, 0.03], 0.038, grau(150), { seg: 6 });
      F.ball(k * 0.22, y + h + s * 0.06, 0.02, 0.05, grau(170), { ws: 6, hs: 4, sz: 0.6 });
    }
    for (let i = 0; i < 6; i++) F.ball(0, y + 0.16 + i * 0.09, 0.185, 0.03, grau(185), { ws: 5, hs: 3 });
  })));
  bogen(b, [sin(a) * (r + 0.36), y - 0.05, cos(a) * (r + 0.36)], [sin(a) * 1.0, 0.1, cos(a) * 1.0], wy, 0.028);
}

// Georgsbrunnen: weites Achteck mit Reliefplatten, runde Säule mit vier speienden Echsen, oben Georg ganz in Gold auf dem Drachen.
function eisenach(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[2.64, 0.09], [2.64, 0.19]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, k: 0.85 });
  const wy = 1.0;
  const R = 2.46;
  wanne(b, R, 0.17, wy, { n: 8, t: 0.24 });
  ecken(b, 8, R - 0.03, () => F.box(0, 0.36, 0, 0.36, 0.5, 0.08, STONE, { k: 1.05, bottom: true }));
  seiten(b, 8, R, (i, w) => {
    F.box(0, 0.38, 0.0, w * 0.74, 0.46, 0.04, STONE, { k: 0.86, bottom: true });
    if (b.lod) return;
    if (i % 2) for (let j = -2; j <= 2; j++) for (const k of [-1, 1]) {
      // Rautengitter
      F.rod([j * 0.27 - k * 0.16, 0.41, 0.03], [j * 0.27 + k * 0.16, 0.81, 0.03], 0.018, STONE, { seg: 5, k: 1.04 });
    } else for (let j = -1; j <= 1; j++) for (const y of [0.5, 0.73]) rosette(b, j * 0.4, y, 0.03, 0.1);
  });
  F.lathe(0, 0, 0, [[0.62, 0.5], [0.62, 1.0], [0.52, 1.08], [0.42, 1.18], [0.38, 1.3], [0.34, 2.36], [0.4, 2.42], [0.36, 2.48]], STONE, { seg: b.lod ? 10 : 22, ks: [0.8, 0.9, 1, 0.95, 1, 1.02, 1.05, 0.95] });
  F.box(0, 2.48, 0, 0.7, 0.12, 0.7, STONE, { bottom: true });
  F.box(0, 2.6, 0, 0.9, 0.14, 0.9, STONE, { k: 1.06, bottom: true });
  for (let i = 0; i < 4; i++) echse(b, i * PI / 2, 0.36, 1.42, wy);
  const y = 2.74;
  erz(b, 'gold', () => {
    F.lathe(0, y, 0, [[0.42, 0], [0.4, 0.1], [0.28, 0.16]], grau(150), { seg: 12 });
    b.organisch(() => {
      // der Drache windet sich um die Füße und reckt sich hoch
      glieder(b, [[-0.4, y + 0.16, 0.16, 0.05], [-0.36, y + 0.2, -0.16, 0.09], [0, y + 0.24, -0.28, 0.12], [0.3, y + 0.28, -0.05, 0.13], [0.34, y + 0.42, 0.2, 0.12], [0.42, y + 0.68, 0.26, 0.1], [0.34, y + 0.9, 0.34, 0.1]], grau(165), { ws: 8 });
      F.ball(0.24, y + 0.95, 0.4, 0.085, grau(175), { ws: 8, hs: 5, sx: 1.6, sy: 0.7 });
      F.ball(0.23, y + 0.83, 0.4, 0.05, grau(150), { ws: 7, hs: 4, sx: 1.6, sy: 0.6 });
      for (const k of [-1, 1]) F.rod([0.36, y + 0.96, 0.33 + k * 0.06], [0.44, y + 1.1, 0.3 + k * 0.1], 0.03, grau(170), { seg: 5, r1: 0.008 });
    });
  });
  // Georg hebt die Lanze hoch über den Kopf, ihre Spitze sitzt im Maul des Drachen
  mensch(b, 'gold', -0.06, y + 0.14, 0, 0.1, 1.72, { hat: (bb, c, r, s) => {
    helmet(IRON)(bb, c, r, s);
    bb.F.ball(c[0], c[1] + r * 1.2, c[2] - r * 0.5, r * 0.4, grau(200), { ws: 8, hs: 5, sz: 1.7 });
  }, pose: { ar: [0.8, -0.35, 0.45], al: [-0.55, 0.82, 0.16], fr: [0.15, 0.064, 0.05], fl: [-0.13, 0.064, 0] } }, (bb, P) => {
    bb.F.lathe(0, 0.4, 0, [[0.29, 0], [0.23, 0.26]], grau(150), { seg: 10, top: false, bottom: true });
    const h = P.hands[1];
    const t = [0.26, 0.74, 0.4];
    const v = t.map((q, i) => q - h[i]);
    bb.F.rod(h.map((q, i) => q - v[i] * 0.55), t, 0.026, grau(220), { seg: 6, caps: true });
    bb.F.rod([0.12, 1.02, -0.2], [0.02, 0.22, -0.26], 0.16, grau(140), { seg: 7, r1: 0.22 });
  });
  return [wy, y + 2.35];
}

// Rolandsbrunnen: großes rundes Becken mit Feldern, davon steigt der Pfeiler auf: Schale mit Speiern, Masken, Relief und oben Roland mit der Wetterfahne.
function fritzlar(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[3.5, 0.09], [3.5, 0.2]], STONE, { seg: b.lod ? 20 : 48, k: 0.8 });
  const wy = 1.05;
  wanne(b, 3.28, 0.18, wy, { t: 0.32 });
  kreis(b.lod ? 6 : 14, 3.27, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 0.46, 0.0, 0.1, 0.4, 0.09, STONE, { k: 0.9, bottom: true })));
  // Fuß und Schale
  F.lathe(0, 0, 0, [[0.62, 0.5], [0.62, 1.12], [0.46, 1.2], [0.34, 1.32], [0.3, 1.5]], STONE, { seg: 8, facet: true, ks: [0.8, 0.95, 1, 0.95, 1] });
  const oben = teller(b, 1.42, 1.08, 0.36, STONE);
  for (let i = 0; i < 4; i++) speier(b, i * PI / 2 + PI / 4, 1.0, 1.66, 0.85, wy, 0.7, STONE);
  kreis(8, 1.05, (x, z, a) => bogen(b, [x, oben + 0.02, z], [sin(a) * 0.36, 0.05, cos(a) * 0.36], wy, 0.024));
  // der Pfeiler in drei Stufen
  F.box(0, oben - 0.12, 0, 0.72, 0.42, 0.72, STONE, { k: 0.94 });
  F.box(0, oben + 0.3, 0, 0.6, 1.15, 0.6, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    speier(b, 0, 0.31, oben + 1.08, 0.85, oben, 0.36);
    if (!b.lod) for (const k of [-1, 1]) F.box(k * 0.24, oben + 0.34, 0.31, 0.09, 1.05, 0.05, STONE, { k: 1.05, bottom: true });
    F.box(0, oben + 0.42, 0.305, 0.26, 0.36, 0.04, STONE, { k: 0.86, bottom: true });
  });
  F.box(0, oben + 1.45, 0, 0.76, 0.12, 0.76, STONE, { k: 1.05, bottom: true });
  F.box(0, oben + 1.57, 0, 0.62, 0.34, 0.62, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => rosette(b, 0, oben + 1.74, 0.31, 0.12));
  F.box(0, oben + 1.91, 0, 0.82, 0.13, 0.82, STONE, { k: 1.06, bottom: true });
  F.box(0, oben + 2.04, 0, 0.54, 0.72, 0.54, STONE);
  for (let i = 0; i < 4; i++) b.at(sin(i * PI / 2) * 0.27, 0, cos(i * PI / 2) * 0.27, i * PI / 2, () => relief(b, oben + 2.12, 0.4, 0.54, STONE, i));
  F.box(0, oben + 2.76, 0, 0.7, 0.12, 0.7, STONE, { k: 1.06, bottom: true });
  const y = oben + 2.88;
  mensch(b, null, 0, y, 0, 0.1, 1.55, { hat: (bb, c, r, s) => {
    helmet(PAL.stone)(bb, c, r, s);
    bb.F.ball(c[0], c[1] + r * 1.15, c[2] - r * 0.45, r * 0.5, PAL.stone, { ws: 8, hs: 5, sy: 1.1, sz: 1.3 });
  }, pose: { ar: [0.62, -0.62, 0.12], al: [-0.7, 0.12, 0.5], fr: [0.16, 0.064, 0.02], fl: [-0.12, 0.064, 0.02] } }, (bb, P) => {
    bb.F.lathe(0, 0.42, 0, [[0.3, 0], [0.23, 0.26]], PAL.stone, { seg: 10, top: false, bottom: true });
    for (const k of [-1, 1]) bb.F.ball(k * 0.23, P.neckY - 0.1, 0, 0.11, PAL.stone, { ws: 8, hs: 5 });
  });
  roh(b, () => {
    const x = -0.52;
    F.rod([x, y, 0.2], [x, y + 2.35, 0.2], 0.024, IRON, { seg: 6 });
    F.ball(x, y + 2.38, 0.2, 0.05, IRON, { ws: 7, hs: 5 });
    F.extrude([[x, y + 1.62], [x - 0.24, y + 1.56], [x - 0.42, y + 1.68], [x - 0.5, y + 1.9], [x - 0.34, y + 1.84], [x - 0.2, y + 1.98], [x, y + 1.98]], 0.185, 0.215, IRON);
  });
  F.ball(-0.5, y + 0.03, 0.2, 0.07, STONE, { ws: 7, hs: 4 });
  return [wy, y + 2.4];
}

// Brunnen am Kennedyplatz: breiter Ring aus rötlichem Granit. Vier bronzene Rohre auf dem Rand zielen auf die Halbkugel in der Mitte.
function essen(b) {
  const { F } = b;
  const wy = 0.34;
  F.lathe(0, 0, 0, [[2.54, 0.09], [2.52, 0.22], [2.42, 0.32], [1.74, 0.46], [1.68, 0.44], [1.66, 0.16], [0.02, 0.15]], STONE, { seg: b.lod ? 20 : 52, top: false, ks: [0.8, 0.95, 1, 1.05, 1, 0.8, 0.7] });
  b.W.pool(0, wy, 0, 1.67, SURF, { hit: 0.8, seg: b.lod ? 20 : 52 });
  const [r, y0] = [0.78, 0.2];
  F.ball(0, y0, 0, r, STONE, { ws: b.lod ? 14 : 30, hs: b.lod ? 5 : 9, lat: [0, PI / 2], k: 0.9 });
  kreis(4, 2.02, (x, z, a) => b.at(x, 0, z, a + PI, () => {
    // keilförmiger Block, darin liegt das Rohr
    b.xf([0, 0, 0], [0, PI / 2, 0], 1, () => F.extrude([[0.44, 0.24], [-0.4, 0.4], [-0.5, 0.5], [0.36, 0.86], [0.48, 0.8]], -0.17, 0.17, STONE, { k: 0.86 }));
    erz(b, 'dunkel', () => {
      b.xf([0, 0, 0], [0, PI, 0], 1, () => F.rod([0, 0.91, 0.42], [0, 0.61, -0.52], 0.115, grau(110), { seg: 12, caps: true }));
      b.xf([0, 0, 0], [0, PI, 0], 1, () => F.rod([0, 0.62, -0.49], [0, 0.6, -0.55], 0.135, grau(170), { seg: 12, caps: true }));
    });
  }), PI / 4);
  // die Strahlen landen oben auf der Kuppel
  const ziel = y0 + r - 0.05;
  kreis(4, 1, (x, z) => {
    const s = 1.44;
    const vy = 2.6;
    const T = (vy + Math.sqrt(vy * vy + 2 * 9.81 * (0.62 - ziel))) / 9.81 || 0.4;
    bogen(b, [x * s, 0.64, z * s], [-x * (s - 0.16) / T, vy, -z * (s - 0.16) / T], ziel, 0.05);
  }, PI / 4);
  // von der Kuppel läuft es rundum herab
  kreis(8, 0.8, (x, z, a) => bogen(b, [x * 0.92, y0 + r * 0.6, z * 0.92], [sin(a) * 0.75, 0.1, cos(a) * 0.75], wy, 0.03));
  return [wy, 1.05];
}

// Bronzebüste aus Umhang und Kopf, Höhe etwa 1 m bei s = 1; kopf(F, y, r) setzt Hut und Haar auf
function halbfigur(b, x, y, z, ry, s, kopf) {
  erz(b, 'dunkel', () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    F.lathe(0, 0, 0, [[0.52, 0], [0.55, 0.1], [0.42, 0.36], [0.2, 0.54], [0.12, 0.58]], grau(165), { seg: b.lod ? 8 : 16, sz: 0.76, bottom: true, ks: [0.8, 0.95, 1, 1.05, 1] });
    F.extrude([[-0.13, 0.12], [0.13, 0.12], [0.07, 0.5], [-0.07, 0.5]], 0.28, 0.36, grau(215));
    for (const k of [-1, 1]) F.ball(k * 0.15, 0.2, 0.4, 0.085, grau(215), { ws: 8, hs: 5 });
    F.ball(0, 0.78, 0.03, 0.23, grau(210), { ws: b.lod ? 7 : 14, hs: b.lod ? 4 : 8, sy: 1.1 });
    F.ball(0, 0.76, 0.26, 0.04, grau(220), { ws: 7, hs: 4 });
    for (const k of [-1, 1]) F.ball(k * 0.085, 0.82, 0.235, 0.026, ink, { ws: 6, hs: 4 });
    kopf(F);
  })));
}

// Lutherbrunnen: runde Terrasse aus rotem Sandstein mit Treppe zwischen zwei Felsen. Zwei hohe Steinschalen, Bronzewellen, Martin und Käthe.
function ludwigshafen(b) {
  const { F } = b;
  const o = { seg: b.lod ? 20 : 44 };
  const T = 0.72; // Höhe der Terrasse
  const wy = 0.6;
  F.lathe(0, 0, 0, [[3.95, 0.09], [3.93, 0.14], [3.1, 0.15]], STONE, { ...o, top: false, k: 0.82 });
  F.lathe(0, 0, 0, [[3.16, 0.12], [3.08, 0.62], [3.12, 0.66], [3.1, T], [2.62, T], [2.6, 0.3], [0.02, 0.29]], STONE, { ...o, top: false, ks: [0.8, 0.94, 1.02, 1.05, 1, 0.75, 0.62] });
  b.W.pool(0, wy, 0, 2.61, SURF, { ...o, hit: 1.3 });
  // die gepflasterte Hälfte der Terrasse links und hinten
  F.lathe(0, 0, 0, [[2.64, T - 0.015], [0.5, T - 0.01]], STONE, { ...o, a0: PI * 0.96, a1: PI * 1.98, top: false, k: 0.95 });
  for (const a of [PI * 0.96, PI * 1.98]) b.at(sin(a) * 1.57, 0, cos(a) * 1.57, a + (a > 4 ? PI / 2 : -PI / 2), () => F.box(0, 0.29, -0.04, 2.14, T - 0.31, 0.1, STONE, { k: 0.86 }));
  F.cyl(0, 0.29, 0, 0.56, 0.52, T - 0.27, STONE, { seg: 18 });
  // Treppe mit Bronzestufen zwischen zwei rauen Felsen
  for (let i = 0; i < 5; i++) F.box(-0.3, 0.1, 3.78 - i * 0.22, 0.72, 0.12 + i * 0.125, 0.24, STONE, { k: 0.86 + 0.05 * (i % 2) });
  for (const k of [-1, 1]) b.at(-0.3 + k * 0.66, 0, 3.22, k * 0.1, () => {
    b.xf([0, 0, 0], [0, -PI / 2, 0], 1, () => F.extrude([[-0.7, 0.09], [0.66, 0.09], [0.5, 0.92], [0.24, 1.02], [-0.1, 0.72], [-0.6, 0.34]].map(([u, v]) => [-u, v]), -0.26, 0.26, STONE, { k: 0.9 }));
  });
  // zwei hohe Hälften wie eine gespaltene Frucht: innen glatt, außen rau und rund
  const haelfte = (x, z, ry, neigung, h, w, k) => b.xf([x, 0.28, z], [0, ry, neigung], 1, () => {
    const P = [[0.2, 0], [0.7, 0.25], [0.95, 0.5], [0.9, 0.7], [0.62, 0.87], [0.03, 1]].map(([u, v]) => [u * w, v * h]);
    F.lathe(0, 0, 0, P, STONE, { seg: b.lod ? 5 : 12, a0: 0, a1: PI, sz: 0.62, top: false, ks: [0.8, 0.9, 1, 1, 1.02, 1.05].map((v) => v * k) });
    const Q = P.map(([u, v]) => [0, v, u * 0.62]);
    F.poly([...Q, ...[...Q].reverse().map(([, v, u]) => [0, v, -u])], STONE, { beide: true, k: 1.12 });
  });
  haelfte(0.5, -0.75, PI - 0.45, 0, 2.75, 0.95, 0.98);
  haelfte(0.72, -0.62, -0.35, -0.2, 2.35, 1.1, 0.92);
  // Bronzewellen springen vom Becken über den Rand
  erz(b, 'dunkel', () => {
    for (const [x, z, R, ry] of [[0.62, 1.2, 0.42, 0.3], [1.3, 1.62, 0.5, 0.55], [1.95, 2.05, 0.46, 0.8]]) b.at(x, 0.52, z, ry, () => {
      const m = b.lod ? 5 : 12;
      for (let i = 0; i < m; i++) {
        const [u, v] = [PI * i / m, PI * (i + 1) / m];
        const [p, q] = [[-R * cos(u), R * sin(u)], [-R * cos(v), R * sin(v)]];
        F.poly([[p[0], p[1], 0.22], [q[0], q[1], 0.22], [q[0], q[1], -0.22], [p[0], p[1], -0.22]], grau(195), { beide: true });
        F.poly([[p[0] * 0.86, p[1] * 0.86, 0.22], [q[0] * 0.86, q[1] * 0.86, 0.22], [q[0], q[1], 0.22], [p[0], p[1], 0.22]], grau(150), { beide: true });
        F.poly([[p[0] * 0.86, p[1] * 0.86, -0.22], [q[0] * 0.86, q[1] * 0.86, -0.22], [q[0], q[1], -0.22], [p[0], p[1], -0.22]], grau(150), { beide: true });
      }
    });
    // kleiner Seehund am Ufer
    b.at(1.9, 0.6, 0.35, 0.5, () => glieder(b, [[0, 0.1, -0.36, 0.06], [0, 0.14, -0.14, 0.15], [0, 0.24, 0.06, 0.16], [0, 0.42, 0.14, 0.11]], grau(180), { ws: 8 }));
    F.cyl(1.9, 0.29, 0.35, 0.3, 0.26, 0.36, grau(120), { seg: 9 });
  });
  for (const [x, z, vx, vz] of [[0.25, 1.25, -0.2, 0.75], [0.95, 1.05, 0.35, 0.55], [1.55, 0.95, 0.5, 0.4]]) bogen(b, [x, 0.92, z], [vx, 0.9, vz], wy, 0.05);
  // die Mauer mit den beiden Büsten
  b.at(-1.62, 0, -0.62, 0.42, () => {
    F.box(-0.02, T - 0.03, 0, 2.3, 0.55, 0.42, STONE);
    F.box(0.1, T - 0.03, 0.42, 1.5, 0.3, 0.46, STONE, { k: 0.94 });
    for (const [k, h] of [[-1, 1.0], [1, 1.12]]) F.extrude([[k * 0.95 - 0.36, T - 0.02], [k * 0.95 + 0.36, T - 0.02], [k * 0.95 + 0.28, T + h], [k * 0.95 - 0.28, T + h]], -0.32, 0.36, STONE, { k: 1.03 });
    halbfigur(b, -0.95, T + 0.98, 0, 0.1, 0.98, (G) => {
      // Luthers flache Mütze
      G.ball(0, 0.98, 0, 0.29, grau(140), { ws: 14, hs: 5, sy: 0.4 });
      G.cyl(0, 0.9, 0.0, 0.25, 0.26, 0.09, grau(130), { seg: 14, bottom: true });
    });
    halbfigur(b, 0.95, T + 1.1, 0, -0.15, 0.92, (G) => {
      // Käthes Haar, dahinter Kochlöffel und Kräuter
      G.ball(0, 0.84, -0.04, 0.25, grau(140), { ws: 14, hs: 7, lat: [-0.2, PI / 2] });
      for (const [i, x] of [0.16, 0.26, 0.36].entries()) {
        G.rod([x * 0.7, 0.3, -0.16], [x, 1.02 + 0.06 * (i % 2), -0.2], 0.02, grau(190), { seg: 5 });
        G.ball(x, 1.08 + 0.06 * (i % 2), -0.2, 0.065, grau(205), { ws: 7, hs: 5, sy: 1.4, sz: 0.6 });
      }
    });
  });
  return [wy, 3.05, true];
}

// Petrusbrunnen: weißes Sechseck mit roten Rauten, darin die bunte Säule mit den vier Tugenden, der Schale mit Putten und Petrus in Weiß und Gold.
function trier(b) {
  const { F } = b;
  const e = { seg: 6, facet: true, a0: PI / 6, a1: PI / 6 + TAU };
  const [weiss, rot] = [PAL.chalk, DECKE.rot];
  F.lathe(0, 0, 0, [[3.95, 0.09], [3.95, 0.2]], PAL.granite, e);
  const wy = 1.2;
  const R = 3.45;
  roh(b, () => {
    F.lathe(0, 0, 0, [[R + 0.12, 0.19], [R + 0.1, 0.38], [R, 0.44], [R, 1.04], [R + 0.14, 1.12], [R + 0.14, 1.24], [R - 0.26, 1.24], [R - 0.26, 0.6], [0.02, 0.58]], [rot, weiss, weiss, rot, rot, rot, rot, PAL.stone], { ...e, top: false, ks: [0.9, 1, 0.95, 1, 0.95, 1.05, 1, 0.8, 0.7] });
    seiten(b, 6, R, (i, w) => {
      for (const x of w > 2 ? [-w * 0.36, 0, w * 0.36] : [0]) {
        const g = x ? 0.42 : 0.72;
        F.extrude([[x - g * 0.72, 0.74], [x, 0.74 - g * 0.27], [x + g * 0.72, 0.74], [x, 0.74 + g * 0.27]], -0.01, 0.035, rot);
        if (!x && !b.lod) F.extrude([[-0.28, 0.74], [0, 0.64], [0.28, 0.74], [0, 0.84]], 0.03, 0.055, rot, { k: 1.15 });
      }
    });
  });
  b.W.pool(0, wy, 0, R - 0.27, SURF, { seg: 6, a0: PI / 6, hit: 1.7 });
  zaunring(b, 1.35, wy - 0.05, 0.85);
  // der Sockel mit vier vorspringenden Ecken, Kassetten und goldenen Rosetten
  roh(b, () => {
    F.box(0, 0.6, 0, 1.36, 0.86, 1.36, weiss);
    F.box(0, 1.46, 0, 1.52, 0.09, 1.52, rot, { bottom: true });
    F.box(0, 1.55, 0, 1.22, 0.42, 1.22, weiss);
    F.box(0, 1.97, 0, 1.4, 0.09, 1.4, rot, { bottom: true });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      F.box(0, 1.62, 0.61, 0.62, 0.28, 0.03, DECKE.schiefer, { bottom: true });
      for (const k of [-1, 1]) rosette(b, k * 0.18, 1.76, 0.635, 0.075, gold);
    });
    F.lathe(0, 2.06, 0, [[0.42, 0], [0.36, 0.1], [0.34, 1.15], [0.44, 1.25]], weiss, { seg: b.lod ? 10 : 20, ks: [0.9, 1, 1, 1.05] });
    kreis(4, 0.4, (x, z, a) => {
      // Fruchtgehänge zwischen den Tugenden
      for (let j = 0; j < 3; j++) F.ball(x, 2.95 - j * 0.13, z, 0.1 - j * 0.015, [PAL.red, PAL.gold, CITY.leaf][j], { ws: 7, hs: 5, laub: false });
      F.ball(x, 3.1, z, 0.09, PAL.steel, { ws: 8, hs: 5 });
    }, PI / 4);
  });
  // die vier Tugenden
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    mensch(b, 'weiss', sin(a) * 0.5, 2.06, cos(a) * 0.5, a, 1.26, { dress: true, hair: { style: 'bun', col: gold }, pose: [
      { ar: [0.62, -0.5, 0.5], al: [-0.3, -0.9, 0.2], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] },
      { ar: [0.3, -0.9, 0.2], al: [-0.55, 0.2, 0.7], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] },
    ][i % 2] }, (bb, P) => {
      bb.F.lathe(0, 0.42, 0, [[0.29, 0], [0.285, 0.06]], gold, { seg: 10, top: false });
      bb.F.lathe(0, 0.86, 0, [[0.232, 0], [0.228, 0.07]], gold, { seg: 10, top: false });
      if (i === 0) for (const k of [-1, 1]) { // die Waage der Justitia
        bb.F.rod([P.hands[0][0] + k * 0.13, P.hands[0][1] + 0.02, P.hands[0][2]], [P.hands[0][0] + k * 0.13, P.hands[0][1] - 0.2, P.hands[0][2]], 0.012, gold, { seg: 4 });
        bb.F.cyl(P.hands[0][0] + k * 0.13, P.hands[0][1] - 0.23, P.hands[0][2], 0.05, 0.075, 0.03, gold, { seg: 8, bottom: true });
        bb.F.rod([P.hands[0][0], P.hands[0][1] + 0.02, P.hands[0][2]], [P.hands[0][0] + k * 0.14, P.hands[0][1] + 0.02, P.hands[0][2]], 0.014, gold, { seg: 4 });
      }
    });
  }
  // die Schale mit Masken und Putten
  let oben = 0;
  roh(b, () => {
    F.lathe(0, 3.3, 0, [[0.46, 0], [0.62, 0.05], [0.96, 0.3], [1.0, 0.42], [1.04, 0.5], [0.94, 0.5], [0.88, 0.4], [0.05, 0.36]], [rot, weiss, gold, rot, rot, rot, PAL.stone], { seg: b.lod ? 14 : 32, bottom: true, ks: [0.85, 0.95, 1, 1, 1.05, 1, 0.9, 0.9] });
  });
  oben = 3.75;
  b.W.pool(0, oben, 0, 0.93, SURF, { hit: 0.5, seg: b.lod ? 14 : 32 });
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4;
    roh(b, () => speier(b, a, 0.95, 3.58, 0.8, wy, 1.45, gold));
    mensch(b, 'weiss', sin(a) * 0.5, 3.52, cos(a) * 0.5, a, 0.8, { pose: 'sit', pants: PAL.chalk, hair: { style: 'curly', col: gold } });
  }
  // bunter Schaft in drei Stufen
  roh(b, () => {
    F.lathe(0, oben - 0.12, 0, [[0.34, 0], [0.34, 0.42], [0.42, 0.5], [0.42, 0.58], [0.28, 0.64], [0.26, 1.0], [0.44, 1.14], [0.44, 1.24], [0.25, 1.3], [0.22, 1.86], [0.34, 1.98], [0.34, 2.08]], [weiss, rot, rot, gold, weiss, rot, rot, gold, weiss, rot, rot], { seg: b.lod ? 10 : 20, ks: [0.9, 1, 1, 1.05, 0.95, 1, 1, 1.05, 0.95, 1, 1, 1.05] });
    kreis(4, 0.32, (x, z, a) => F.ball(x, oben + 0.78, z, 0.13, PAL.steel, { ws: 8, hs: 5, sy: 0.9 }));
    kreis(4, 0.25, (x, z) => F.ball(x, oben + 1.42, z, 0.085, gold, { ws: 8, hs: 5, sy: 1.4 }), PI / 4);
  });
  // Petrus im weißen Gewand mit goldenem Mantel, Schlüssel und Buch
  const y = oben + 1.96;
  mensch(b, 'weiss', 0, y, 0, 0.1, 1.5, { dress: true, hair: { style: 'curly', col: gold }, pose: { ar: [0.42, -0.35, 0.8], al: [-0.42, -0.4, 0.75], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] } }, (bb, P) => {
    bb.F.lathe(0, 0.02, 0, [[0.27, 0], [0.26, 0.34]], PAL.chalk, { seg: 12, top: false });
    bb.F.ball(P.head[0], P.head[1] - P.hr * 0.55, P.head[2] + P.hr * 0.5, P.hr * 0.62, gold, { ws: 9, hs: 5, sy: 1.2, sz: 0.75 });
    bb.F.lathe(0, 0.24, -0.02, [[0.34, 0], [0.3, 0.4], [0.24, 0.78]], gold, { seg: 10, a0: PI / 2 - 0.5, a1: PI * 1.5 + 0.1, top: false });
    bb.F.lathe(0, 0.24, -0.02, [[0.34, 0], [0.3, 0.4], [0.24, 0.78]], gold, { seg: 10, a1: PI / 2 - 0.5, a0: PI * 1.5 + 0.1, facet: true, k: 0.8, top: false });
    const h = P.hands[1];
    bb.F.rod([h[0], h[1] - 0.3, h[2] + 0.04], [h[0], h[1] + 0.12, h[2] + 0.04], 0.024, gold, { seg: 6, caps: true });
    bb.F.box(h[0] - 0.05, h[1] - 0.3, h[2] + 0.04, 0.12, 0.1, 0.03, gold, { bottom: true });
    bb.F.box(P.hands[0][0], P.hands[0][1] - 0.1, P.hands[0][2] + 0.03, 0.2, 0.26, 0.07, rot, { bottom: true });
  });
  return [wy, y + 1.6];
}
/** Schwarzes Gitter im Kreis r mit gebogenen Stäben. */
function zaunring(b, r, y, h) {
  roh(b, () => {
    const n = b.lod ? 12 : 28;
    for (const yy of [y + 0.12, y + h * 0.72]) b.F.torus(0, yy, 0, r, 0.018, IRON, { seg: b.lod ? 12 : 32, tube: 4 });
    kreis(n, r, (x, z) => {
      b.F.rod([x, y - 0.5, z], [x, y + h * 0.8, z], 0.016, IRON, { seg: 4 });
      if (!b.lod) b.F.rod([x, y + h * 0.8, z], [x * 1.06, y + h, z * 1.06], 0.014, IRON, { seg: 4 });
    });
  });
}

// Fuente del Turia: gelapptes Becken, rechts die runde Insel mit dem Wasserschleier und acht Mädchen, oben ruht der Turia. Links sprudelt es kräftig.
function valencia(b, pass, rnd) {
  const { F } = b;
  const wy = 0.72;
  const L = [];
  // zwei runde Buchten, vorn und hinten verbunden
  const [d, rl, t] = [1.42, 2.55, 0.3];
  const seg = b.lod ? 10 : 24;
  const kontur = (r) => {
    const w = Math.acos(d / r); // halber Winkel, der im anderen Kreis liegt
    const P = [];
    for (const k of [1, -1]) for (let i = 0; i < seg; i++) {
      const a = k * PI / 2 - (PI - w) + (2 * (PI - w) * i) / seg;
      P.push([k * d + sin(a) * r, cos(a) * r]);
    }
    return P;
  };
  for (const [r, y] of [[rl + 0.1, 0.09], [rl + 0.1, 0.2], [rl, 0.3], [rl - 0.02, 0.58], [rl + 0.1, 0.66], [rl + 0.1, 0.76], [rl - t, 0.76], [rl - t, 0.3]]) L.push(kontur(r).map(([x, z]) => [x, y, z]));
  const n = L[0].length;
  for (let j = 1; j < L.length; j++) {
    const P = [];
    const N = [];
    const idx = [];
    const steil = Math.abs(L[j][0][1] - L[j - 1][0][1]) > 0.05 ? (j === L.length - 1 ? -1 : 1) : 0;
    for (let i = 0; i < n; i++) {
      const m = P.length / 3;
      const [q, k] = [(i + 1) % n, i < seg ? 1 : -1];
      for (const [e, u] of [[j - 1, i], [j - 1, q], [j, q], [j, i]]) {
        const [x, y, z] = L[e][u];
        const l = Math.hypot(x - k * d, z);
        P.push(x, y, z);
        N.push(...(steil ? [steil * (x - k * d) / l, 0, steil * z / l] : [0, 1, 0]));
      }
      idx.push(m, m + 1, m + 2, m, m + 2, m + 3);
    }
    F.mesh(P, N, idx, STONE, { k: [0.8, 0.85, 0.95, 1, 1.02, 1.06, 0.8][j - 1] });
  }
  const innen = kontur(rl - t - 0.005);
  const ecke = [[0, 0, 1.6], [d, 0, rl - t], [-d, 0, rl - t], ...innen.map(([x, z]) => [x, z, 0])];
  const idx = [];
  for (let i = 0; i < n; i++) {
    const [p, q] = [3 + i, 3 + (i + 1) % n];
    const mi = i < seg ? 1 : 2;
    if (i % seg === seg - 1) idx.push(mi, p, q, mi, q, i < seg ? 2 : 1);
    else idx.push(mi, p, q);
  }
  F.mesh(ecke.flatMap(([x, z]) => [x, 0.3, z]), null, idx, STONE, { k: 0.62 });
  b.W.poolNetz(0, wy, 0, ecke, idx, rl - t, SURF, { hit: 1.4, rings: 0.8, c: [-d, 0] });
  // die Insel
  const x0 = 1.18;
  const o = { seg: b.lod ? 16 : 40 };
  roh(b, () => F.lathe(x0, 0, 0, [[1.62, 0.31], [1.62, 0.76], [1.68, 0.82], [1.68, 0.92], [1.5, 0.95], [1.0, 0.95]], DECKE.terra, { ...o, ks: [0.7, 0.9, 1, 1.08, 1.05, 1] }));
  F.lathe(x0, 0, 0, [[1.0, 0.93], [0.98, 1.36], [1.12, 1.5], [1.2, 1.62], [1.12, 1.66], [1.05, 1.58], [0.05, 1.56]], STONE, { ...o, ks: [0.75, 0.85, 0.95, 1.05, 1.08, 0.95, 0.9] });
  b.W.pool(x0, 1.63, 0, 1.06, SURF, { hit: 0.7, c: [x0, 0], seg: b.lod ? 16 : 36 });
  const m = b.lod ? 10 : 26;
  kreis(m, 1.17, (x, z, a) => bogen(b, [x0 + x, 1.66, z], [sin(a) * 0.3, 0.05, cos(a) * 0.3], 0.96, 0.065));
  b.W.pool(x0, 0.965, 0, 1.6, SURF, { r0: 1.0, hit: 1.3, c: [x0, 0], seg: b.lod ? 16 : 36 });
  // die acht Mädchen mit ihren Krügen
  kreis(8, 1.42, (x, z, a, i) => {
    mensch(b, 'dunkel', x0 + x, 0.93, z, a, 1.12, { hair: { style: 'bun', col: CITY.hair[0] }, pants: grau(190), pose: i % 2 ? { ar: [0.25, -0.35, 0.9], al: [-0.25, -0.35, 0.9], fr: [0.09, 0.064, 0], fl: [-0.09, 0.064, 0.05] } : { ar: [0.3, -0.7, 0.6], al: [-0.42, 0.75, 0.3], fr: [0.09, 0.064, 0.04], fl: [-0.09, 0.064, 0] } }, (bb, P) => {
      const h = P.hands[0];
      bb.F.lathe(h[0] - (i % 2 ? 0.1 : 0), h[1] - 0.08, h[2] + 0.06, [[0.06, 0], [0.11, 0.08], [0.06, 0.18], [0.09, 0.22]], grau(210), { seg: 8, bottom: true });
    });
    bogen(b, [x0 + x + sin(a) * 0.32, 1.46, z + cos(a) * 0.32], [sin(a) * 0.75, 0.75, cos(a) * 0.75], wy, 0.032);
  }, PI / 8);
  // der Turia liegt auf den Ellbogen gestützt, neben sich das Füllhorn
  F.ball(x0, 1.6, 0, 0.85, STONE, { ws: 12, hs: 6, sy: 0.32, sz: 0.55 });
  erz(b, 'dunkel', () => b.organisch(() => {
    const y = 1.86;
    glieder(b, [[x0 - 0.86, y + 0.02, 0.16, 0.09], [x0 - 0.48, y + 0.14, 0.18, 0.13], [x0 - 0.06, y + 0.1, 0.1, 0.19]], grau(190));
    glieder(b, [[x0 - 0.62, y, 0.3, 0.09], [x0 - 0.42, y + 0.42, 0.24, 0.12], [x0 - 0.06, y + 0.12, 0.14, 0.18]], grau(190));
    glieder(b, [[x0 - 0.02, y + 0.12, 0.08, 0.22], [x0 + 0.2, y + 0.4, 0.04, 0.25], [x0 + 0.3, y + 0.64, 0.02, 0.21]], grau(190), { ws: 12 });
    F.ball(x0 + 0.34, y + 1.0, 0.04, 0.2, grau(205), { ws: 12, hs: 8, sy: 1.1 });
    F.ball(x0 + 0.33, y + 0.88, 0.17, 0.14, grau(150), { ws: 9, hs: 6, sy: 1.2 });
    F.ball(x0 + 0.35, y + 1.08, -0.03, 0.2, grau(150), { ws: 10, hs: 6, lat: [-0.1, PI / 2] });
    for (const k of [-1, 1]) F.ball(x0 + 0.34 + k * 0.075, y + 1.04, 0.22, 0.024, ink, { ws: 6, hs: 4 });
    glieder(b, [[x0 + 0.5, y + 0.66, 0.02, 0.1], [x0 + 0.66, y + 0.36, 0.06, 0.08], [x0 + 0.62, y + 0.06, 0.2, 0.075]], grau(190));
    glieder(b, [[x0 + 0.12, y + 0.68, 0.12, 0.1], [x0 - 0.14, y + 0.52, 0.28, 0.08], [x0 - 0.36, y + 0.56, 0.3, 0.07]], grau(190));
    // Füllhorn
    glieder(b, [[x0 - 0.5, y + 0.62, 0.34, 0.05], [x0 - 0.62, y + 0.76, 0.32, 0.09], [x0 - 0.6, y + 0.94, 0.28, 0.14]], grau(215), { ws: 9 });
    kreis(5, 0.09, (x, z) => F.ball(x0 - 0.6 + x, y + 1.08, 0.28 + z, 0.07, grau(170), { ws: 7, hs: 5 }));
  }));
  // der große Sprudel links
  const s = -1.75;
  roh(b, () => kreis(8, 0.4, (x, z) => F.cyl(s + x, 0.31, z + 0.1, 0.05, 0.04, 0.55, IRON, { seg: 6 })));
  duese(b, s, 0.1, wy, 1.45, rnd, 0.13);
  kreis(b.lod ? 6 : 12, 0.2, (x, z, a, i) => bogen(b, [s + x, 0.92, z + 0.1], [sin(a) * 0.36, 4.3 - (i % 3) * 0.55, cos(a) * 0.36], wy, 0.075));
  kreis(8, 0.4, (x, z, a) => bogen(b, [s + x, 0.86, z + 0.1], [sin(a) * 0.62, 2.1, cos(a) * 0.62], wy, 0.04), PI / 8);
  return [wy, 3.15];
}

/** Kräftiger Zugochse, Blick +z, Schulterhöhe etwa s. */
function stier(b, x, y, z, ry, s) {
  erz(b, 'dunkel', () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    glieder(b, [[0, 0.62, -0.62, 0.27], [0, 0.66, -0.2, 0.29], [0, 0.72, 0.26, 0.33], [0, 0.72, 0.56, 0.22]], grau(165), { ws: 12 });
    F.ball(0, 0.98, 0.2, 0.2, grau(165), { ws: 9, hs: 5, sz: 1.3 });
    glieder(b, [[0, 0.7, 0.62, 0.2], [0, 0.56, 0.86, 0.16], [0, 0.42, 1.0, 0.11]], grau(180), { ws: 10 });
    for (const k of [-1, 1]) {
      F.rod([k * 0.13, 0.74, 0.76], [k * 0.36, 0.8, 0.84], 0.05, grau(230), { seg: 6 });
      F.rod([k * 0.36, 0.8, 0.84], [k * 0.4, 1.0, 0.92], 0.05, grau(230), { seg: 6, r1: 0.012 });
      F.ball(k * 0.13, 0.62, 0.9, 0.03, ink, { ws: 5, hs: 4 });
      // vorn stemmt er sich ein, hinten schiebt er
      F.rod([k * 0.17, 0.6, 0.3], [k * 0.2, 0.32, 0.46 + k * 0.08], 0.12, grau(155), { seg: 7, r1: 0.085 });
      F.rod([k * 0.2, 0.32, 0.46 + k * 0.08], [k * 0.2, 0, 0.36 + k * 0.1], 0.085, grau(155), { seg: 7, r1: 0.07 });
      F.rod([k * 0.16, 0.6, -0.62], [k * 0.19, 0.3, -0.82 + k * 0.08], 0.14, grau(155), { seg: 7, r1: 0.08 });
      F.rod([k * 0.19, 0.3, -0.82 + k * 0.08], [k * 0.19, 0, -0.76 + k * 0.08], 0.08, grau(155), { seg: 7, r1: 0.07 });
    }
    F.rod([0, 0.72, -0.86], [0.05, 0.3, -1.02], 0.035, grau(140), { seg: 5 });
  })));
}

// Gefionbrunnen: oben auf der runden Granitwanne treibt Gefion ihre vier Ochsen an. Darunter Findlinge und drei Stufen, über die das Wasser ins weite Becken fällt.
function kopenhagen(b, pass, rnd) {
  const { F } = b;
  const o = { seg: b.lod ? 18 : 40 };
  const wy = 0.5;
  // das untere Becken: vorn rund, hinten gerade an den Stufen
  const [bw, bz] = [3.7, 0.55];
  F.lathe(0, 0, bz, [[bw, 0.09], [bw, 0.24], [bw - 0.1, 0.3], [bw - 0.1, 0.5], [bw, 0.56], [bw, 0.64], [bw - 0.34, 0.64], [bw - 0.34, 0.2]], STONE, { ...o, a0: -PI / 2, a1: PI / 2, sz: 0.9, top: false, ks: [0.78, 0.9, 0.95, 1, 1, 1.05, 0.98, 0.75] });
  F.lathe(0, 0, bz, [[bw - 0.3, 0.2], [0.02, 0.19]], STONE, { ...o, a0: -PI / 2, a1: PI / 2, sz: 0.9, top: false, k: 0.62 });
  b.W.pool(0, wy, bz, bw - 0.35, SURF, { ...o, a0: -PI / 2, a1: PI / 2, sz: 0.9, hit: 0.6 });
  // drei Stufen, nach hinten schmaler
  const stufe = [[2.75, 0.55, 0.86], [2.45, 0.0, 1.16], [2.15, -0.55, 1.46]];
  for (const [w, z, y] of stufe) {
    F.box(0, 0.12, z - 1.0, w * 2, y - 0.14, 2.0, STONE, { k: 0.86 });
    F.box(0, y - 0.09, z - 0.99, w * 2 + 0.06, 0.07, 2.06, STONE, { k: 1.04, bottom: true });
    b.W.poolRect(0, y + 0.02, z - 0.27, w * 2 - 0.04, 0.56, SURF, { hit: 0.2, rings: 0.4 });
    film(b, 0, y - 0.16, z + 0.055, 0, w * 2 - 0.1, 0.29);
    const m = b.lod ? 7 : 15;
    for (let i = 0; i < m; i++) bogen(b, [-w + 0.16 + (2 * w - 0.32) * i / (m - 1), y + 0.03, z + 0.06], [0, 0.02, 0.32], z > 0.3 ? wy : y - 0.28, 0.055);
  }
  // Seitenmauern aus groben Findlingen
  for (const k of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      F.ball(k * (3.05 - 0.45 * t), 0.36 + 0.86 * t, 0.86 - 2.5 * t, 0.4 + 0.07 * (i % 3), STONE, { ws: b.lod ? 6 : 8, hs: 5, sy: 0.84, k: 0.72 + 0.12 * ((i * 5) % 3) });
      if (i > 1) F.ball(k * (3.1 - 0.45 * t), 0.3 + 0.36 * t, 0.86 - 2.5 * t, 0.42, STONE, { ws: 7, hs: 4, k: 0.68 });
    }
    F.ball(k * 2.62, 0.4, -2.0, 0.8, STONE, { ws: 8, hs: 5, k: 0.7 });
  }
  // die obere Wanne auf ihrem Kranz aus Steinen
  const z0 = -1.75;
  kreis(b.lod ? 9 : 17, 1.86, (x, z, a, i) => F.ball(x, 1.52, z + z0, 0.25 + 0.04 * (i % 3), STONE, { ws: 8, hs: 5, sy: 0.8, k: 0.66 + 0.12 * (i % 3) }));
  const oben = 2.32;
  F.lathe(0, 0, z0, [[1.72, 0.1], [1.72, 2.02], [1.8, 2.1], [1.86, 2.26], [1.8, 2.36], [1.62, 2.36], [1.6, 2.24], [0.05, 2.22]], STONE, { ...o, ks: [0.7, 0.94, 1, 1.06, 1.05, 1, 0.8, 0.75] });
  if (!b.lod) for (let i = 0; i < 12; i++) b.at(sin(i * TAU / 12) * 1.715, 0, z0 + cos(i * TAU / 12) * 1.715, i * TAU / 12, () => F.box(0, 1.7, 0, 0.03, 0.34, 0.03, STONE, { k: 0.72 }));
  b.W.pool(0, oben, z0, 1.61, SURF, { ...o, hit: 1, c: [0, z0] });
  const n = b.lod ? 7 : 17;
  for (let i = 0; i < n; i++) {
    const a = -1.25 + 2.5 * i / (n - 1);
    bogen(b, [sin(a) * 1.8, oben + 0.03, z0 + cos(a) * 1.8], [sin(a) * 0.42, 0.05, cos(a) * 0.42], 1.48, 0.05);
  }
  // Gefion, Pflug und das Gespann
  F.ball(0, 2.3, z0 - 0.1, 1.2, STONE, { ws: 14, hs: 6, sy: 0.24, k: 0.78 });
  const s = 1.02;
  for (const [x, y, z, ry] of [[-0.92, 2.36, 0.28, -0.3], [-0.32, 2.5, 0.5, -0.08], [0.32, 2.5, 0.46, 0.1], [0.92, 2.36, 0.22, 0.32]]) stier(b, x, y, z0 + z, ry, s);
  erz(b, 'dunkel', () => {
    F.rod([-1.05, 3.3, z0 + 0.58], [1.05, 3.3, z0 + 0.54], 0.05, grau(200), { seg: 7, caps: true });
    F.rod([0, 3.28, z0 + 0.5], [0, 2.72, z0 - 0.62], 0.055, grau(160), { seg: 6 });
    F.extrude([[-0.3, 2.42], [0.3, 2.42], [0.12, 2.84], [-0.12, 2.84]], z0 - 0.74, z0 - 0.6, grau(150));
  });
  mensch(b, 'dunkel', 0.06, 2.52, z0 - 0.92, 0.08, 1.95, { dress: true, hair: { style: 'bun', col: CITY.hair[0] }, pose: { ar: [0.5, 0.75, -0.2], al: [-0.3, -0.45, 0.84], fr: [0.18, 0.064, 0.14], fl: [-0.14, 0.064, -0.1] } }, (bb, P) => {
    const h = P.hands[0];
    const Q = [h, [h[0] + 0.12, h[1] + 0.42, h[2] - 0.12], [h[0] - 0.16, h[1] + 0.66, h[2] + 0.06], [h[0] - 0.42, h[1] + 0.5, h[2] + 0.36]];
    for (let i = 1; i < Q.length; i++) bb.F.rod(Q[i - 1], Q[i], 0.026, grau(200), { seg: 6, r1: 0.02, caps: true });
    // das wehende Gewand
    for (let i = 0; i < 5; i++) bb.F.rod([-0.05 + 0.03 * i, 0.72, -0.1], [-0.35 + 0.18 * i, 0.12 + 0.05 * (i % 2), -0.42], 0.1, grau(175 + 12 * (i % 2)), { seg: 6, r1: 0.05 });
  });
  F.box(0.06, 2.3, z0 - 0.92, 0.8, 0.24, 0.5, STONE, { k: 0.8 });
  for (const k of [-1, 1]) duese(b, k * 2.2, 1.9, wy, 1.5, rnd, 0.06);
  return [wy, 4.95, true];
}

// Neptunbrunnen: großes Vierpassbecken aus rotem Granit auf Stufen, vier Frauen am Rand. In der Mitte tragen Tritonen die Muschel mit Neptun, darunter Wassertiere.
function berlin(b) {
  const { F } = b;
  roh(b, () => F.lathe(0, 0, 0, [[7.15, 0.09], [7.15, 0.21], [7.1, 0.25], [6.65, 0.25], [6.65, 0.37], [6.6, 0.41], [2, 0.41]], PAL.concrete, { seg: b.lod ? 24 : 64, top: false, ks: [0.75, 0.92, 1, 1, 0.92, 1, 1] }));
  const wy = 1.02;
  passbecken(b, 4, 2.75, 3.15, 0.4, wy, { t: 0.42, hit: 3.6 });
  // der Felsen aus Bronze
  erz(b, 'dunkel', () => b.organisch(() => {
    F.lathe(0, 0, 0, [[1.72, 0.5], [1.6, 1.2], [1.2, 1.75], [0.95, 2.5], [0.8, 3.1]], grau(120), { seg: b.lod ? 9 : 15, facet: true, ks: [0.75, 0.9, 1, 1.05, 1] });
    kreis(b.lod ? 7 : 13, 1.45, (x, z, a, i) => F.ball(x, 0.95 + 0.16 * (i % 3), z, 0.42, grau(130 + 14 * (i % 3)), { ws: 8, hs: 5, sy: 0.6 + 0.2 * (i % 2) }));
    // Netze und Tang hängen vom Rand
    if (!b.lod) kreis(9, 1.0, (x, z, a, i) => F.rod([x * 0.9, 2.95, z * 0.9], [x * 1.25, 1.5 + 0.2 * (i % 3), z * 1.25], 0.12, grau(150 + 12 * (i % 3)), { seg: 6, r1: 0.05 }), 0.2);
  }));
  // vier Tritonen stemmen die Muschel, dazwischen Rosshufe wie Flossen
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4;
    mensch(b, 'dunkel', sin(a) * 1.12, 1.55, cos(a) * 1.12, a, 1.55, { hair: LOCKEN, shirt: grau(190), pose: { ar: [0.42, 0.88, -0.1], al: [-0.42, 0.88, -0.1], fr: [0.18, 0.064, 0.1], fl: [-0.18, 0.064, 0.1] } }, (bb, P) => {
      bb.F.ball(P.head[0], P.head[1] - P.hr * 0.5, P.head[2] + P.hr * 0.5, P.hr * 0.6, grau(120), { ws: 8, hs: 5, sy: 1.2, sz: 0.75 });
      for (const k of [-1, 1]) {
        bb.F.rod([k * 0.12, 0.5, 0.08], [k * 0.5, 0.2, 0.42], 0.17, grau(150), { seg: 8, r1: 0.11 });
        bb.F.rod([k * 0.5, 0.2, 0.42], [k * 0.86, 0.5, 0.42], 0.11, grau(150), { seg: 8, r1: 0.05 });
        for (const q of [-1, 1]) bb.F.rod([k * 0.86, 0.5, 0.42], [k * 0.98 + q * 0.1, 0.72, 0.42 + q * 0.1], 0.07, grau(185), { seg: 5, r1: 0.015 });
      }
    });
  }
  // die Muschel: gewellter Rand
  const y = 3.02;
  erz(b, 'dunkel', () => {
    const m = b.lod ? 12 : 48;
    const ring = [[0.5, 0], [1.0, 0.16], [1.42, 0.42], [1.68, 0.72]];
    const pt = ([r, h], i) => {
      const welle = 1 + 0.07 * Math.cos(12 * i * TAU / m) * (r / 1.68);
      return [sin(i * TAU / m) * r * welle, y + h + 0.05 * Math.cos(12 * i * TAU / m) * (r / 1.68), cos(i * TAU / m) * r * welle];
    };
    for (let j = 1; j < ring.length; j++) for (let i = 0; i < m; i++) F.quad(pt(ring[j - 1], i), pt(ring[j - 1], i + 1), pt(ring[j], i + 1), pt(ring[j], i), grau(150 + j * 14), { beide: true });
    F.cyl(0, y - 0.04, 0, 0.62, 0.55, 0.12, grau(130), { seg: 14, bottom: true });
    F.lathe(0, y, 0, [[1.55, 0.6], [0.02, 0.58]], grau(120), { seg: b.lod ? 12 : 36, top: false });
    F.ball(0, y + 0.62, -0.1, 0.62, grau(135), { ws: 10, hs: 6, sy: 0.95 });
    // drei kleine Kinder klettern zu Neptun hinauf
    for (const [x, z] of [[-0.78, 0.4], [0.82, 0.3], [0.05, -0.9]]) F.ball(x, y + 0.72, z, 0.26, grau(170), { ws: 8, hs: 5, sy: 1.1 });
  });
  b.W.pool(0, y + 0.64, 0, 1.52, SURF, { hit: 1, seg: b.lod ? 12 : 36 });
  for (const [x, z, a] of [[-0.8, 0.42, 0.3], [0.84, 0.32, -0.5]]) mensch(b, 'dunkel', x, y + 0.9, z, a, 0.72, { pose: 'wave', hair: LOCKEN });
  // Neptun sitzt breit auf dem Felsen, den Dreizack im Arm
  const yn = y + 0.72;
  mensch(b, 'dunkel', 0, yn, -0.08, 0.05, 2.5, { hair: LOCKEN, shirt: grau(200), pose: { ar: [0.55, -0.78, 0.25], al: [-0.52, 0.15, 0.6], sit: true } }, (bb, P) => {
    bb.F.ball(P.head[0], P.head[1] - P.hr * 0.6, P.head[2] + P.hr * 0.45, P.hr * 0.72, grau(120), { ws: 10, hs: 6, sy: 1.35, sz: 0.75 });
    kreis(5, P.hr * 0.8, (x, z) => bb.F.cyl(P.head[0] + x, P.head[1] + P.hr * 0.55, P.head[2] + z, 0.045, 0.012, 0.16, grau(220), { seg: 5 }));
    const h = P.hands[1];
    bb.F.rod([h[0] + 0.02, h[1] - 0.72, h[2] + 0.16], [h[0] - 0.12, h[1] + 1.05, h[2] - 0.1], 0.03, grau(210), { seg: 6 });
    const q = [h[0] - 0.12, h[1] + 1.05, h[2] - 0.1];
    bb.F.rod([q[0] - 0.17, q[1], q[2]], [q[0] + 0.17, q[1], q[2]], 0.028, grau(210), { seg: 5, caps: true });
    for (const k of [-1, 0, 1]) bb.F.rod([q[0] + k * 0.16, q[1], q[2]], [q[0] + k * 0.16, q[1] + 0.32, q[2]], 0.028, grau(210), { seg: 5, r1: 0.008 });
    bb.F.rod([0.24, 0.62, 0.1], [0.3, 0.5, 0.5], 0.17, grau(160), { seg: 8, r1: 0.12 });
  });
  // hohe Bögen aus der Muschel
  kreis(8, 1.66, (x, z, a) => bogen(b, [x, y + 0.72, z], [sin(a) * 1.55, 3.1, cos(a) * 1.55], wy, 0.055), PI / 8);
  // vier Wassertiere: Schlange, Robbe, Schildkröte und Krokodil
  const tier = [
    () => {
      const P = [];
      const m = b.lod ? 8 : 20;
      for (let i = 0; i <= m; i++) {
        const t = i / m;
        P.push([0.42 * sin(t * 11), 0.12 + t * 0.35, 0.42 * cos(t * 11), 0.12]);
      }
      glieder(b, [...P, [0.1, 0.8, 0.1, 0.1], [0, 1.15, 0.24, 0.1], [0, 1.24, 0.45, 0.11]], grau(200), { ws: 7 });
    },
    () => glieder(b, [[0.1, 0.12, -0.6, 0.08], [0.05, 0.2, -0.25, 0.22], [0, 0.34, 0.12, 0.26], [0, 0.72, 0.28, 0.18], [0, 0.95, 0.42, 0.15]], grau(190), { ws: 9 }),
    () => {
      F.ball(0, 0.26, -0.08, 0.48, grau(170), { ws: 12, hs: 6, sy: 0.55, sz: 1.2 });
      glieder(b, [[0, 0.28, 0.42, 0.12], [0, 0.46, 0.66, 0.12]], grau(200), { ws: 8 });
      for (const k of [-1, 1]) for (const z of [-0.4, 0.28]) F.ball(k * 0.46, 0.12, z, 0.15, grau(190), { ws: 7, hs: 4, sy: 0.5, sx: 1.5 });
    },
    () => {
      glieder(b, [[0.3, 0.14, -0.95, 0.05], [0.12, 0.16, -0.6, 0.12], [0, 0.2, -0.2, 0.19], [0, 0.24, 0.2, 0.18], [0, 0.34, 0.5, 0.13], [0, 0.42, 0.85, 0.08]], grau(175), { ws: 8 });
      F.rod([0, 0.28, 0.5], [0, 0.26, 0.86], 0.08, grau(175), { seg: 7, r1: 0.05, caps: true });
      if (!b.lod) for (let i = 0; i < 6; i++) F.ball(0.02, 0.38, -0.5 + i * 0.16, 0.05, grau(210), { ws: 5, hs: 3 });
    },
  ];
  const maul = [[1.24, 0.56], [0.97, 0.56], [0.48, 0.78], [0.4, 0.94]];
  tier.forEach((fn, i) => {
    const a = i * PI / 2;
    b.at(sin(a) * 2.35, 0.72, cos(a) * 2.35, a, () => {
      erz(b, 'dunkel', () => {
        F.cyl(0, -0.26, 0, 0.62, 0.5, 0.34, grau(110), { seg: 9 });
        b.organisch(fn);
      });
    });
    const [h, w] = maul[i];
    bogen(b, [sin(a) * (2.35 + w), 0.72 + h, cos(a) * (2.35 + w)], [sin(a) * 1.3, 1.6, cos(a) * 1.3], wy, 0.045);
  });
  // vier Frauen sitzen auf dem Rand zwischen den Bögen: Rhein, Elbe, Oder und Weichsel
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + PI / 4;
    const r = 4.62;
    F.lathe(sin(a) * r, 0.4, cos(a) * r, [[0.52, 0], [0.5, 0.5], [0.58, 0.62], [0.58, 0.7]], STONE, { seg: 12, ks: [0.85, 1, 1.05, 1.05] });
    const po = [0.7, 0.55, 0.8, 0.6][i];
    mensch(b, 'dunkel', sin(a) * r, 0.66, cos(a) * r, a + (i % 2 ? 0.35 : -0.35), 2.05, { dress: true, hair: { style: 'bun', col: CITY.hair[0] }, pose: { ar: [0.5, -po, 0.5], al: [-0.45, -0.5, 0.65], sit: true } }, (bb, P) => {
      const h = P.hands[i % 2];
      if (i === 0) kreis(5, 0.07, (x, z) => bb.F.ball(h[0] + x, h[1] + 0.12, h[2] + z, 0.07, grau(150), { ws: 6, hs: 4 }));
      if (i === 1) bb.F.lathe(h[0], h[1] - 0.12, h[2] + 0.05, [[0.08, 0], [0.16, 0.12], [0.08, 0.28], [0.12, 0.34]], grau(210), { seg: 9, bottom: true });
      if (i === 2) bb.F.ball(h[0], h[1] + 0.05, h[2] + 0.1, 0.17, grau(210), { ws: 8, hs: 5, sy: 0.8 });
      if (i === 3) bb.F.rod([h[0], h[1] - 0.6, h[2]], [h[0], h[1] + 0.62, h[2]], 0.05, grau(160), { seg: 6, caps: true });
    });
  }
  return [wy, yn + 2.5];
}

export const ORIGINALE7 = {
  Bochum: bochum, Stade: stade, Schweinfurt: schweinfurt, Dortmund: dortmund, Eisenach: eisenach, Fritzlar: fritzlar, Essen: essen,
  Ludwigshafen: ludwigshafen, Trier: trier, Valencia: valencia, Kopenhagen: kopenhagen, Berlin: berlin,
};
