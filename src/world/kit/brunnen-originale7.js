// Brunnen nach Fotos der Originale, Teil 7 (Issue 538). Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, currentDeco, statueRecol } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { plushFigure, helmet } from './plueschfigur.js';
import { grau, roh, erz, stufen, wanne, seiten, ecken, passbecken, speier, teller, rosette, relief, dachhaut } from './brunnen-original-teile.js';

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

/** Dünner Faden eines Wasserschleiers: wie bogen(), aber ohne Spritzer am Fuß. */
const faden = (b, p, v, wy, r) => b.W.jet(p, v, wy, r, SURF, { n: b.lod ? 3 : 6, seg: b.lod ? 3 : 5, ph: p[0] * 2 + p[2] });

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
  for (let i = 0; i < 5; i++) F.box(-0.3, 0.1, 3.78 - i * 0.22, 0.72, 0.12 + i * 0.115, 0.22, STONE, { k: 0.86 + 0.05 * (i % 2) });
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
      for (let j = 0; j < 3; j++) F.ball(x, 2.95 - j * 0.13, z, 0.1 - j * 0.015, [PAL.gold, PAL.red, PAL.gold][j], { ws: 7, hs: 5, laub: false });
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
  kreis(b.lod ? 6 : 12, 0.2, (x, z, a, i) => bogen(b, [s + x, 0.92, z + 0.1], [sin(a) * 0.36, [5.1, 4.8, 4.3][i % 3], cos(a) * 0.36], wy, 0.075));
  kreis(8, 0.4, (x, z, a) => bogen(b, [s + x, 0.86, z + 0.1], [sin(a) * 0.62, 2.1, cos(a) * 0.62], wy, 0.04), PI / 8);
  return [wy, 3.15];
}

/** Kräftiger Zugochse, Blick +z, Schulterhöhe etwa s. */
function stier(b, x, y, z, ry, s) {
  erz(b, 'dunkel', () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    glieder(b, [[0, 0.62, -0.62, 0.27], [0, 0.66, -0.2, 0.29], [0, 0.72, 0.26, 0.33], [0, 0.72, 0.56, 0.22]], grau(165), { ws: 9 });
    F.ball(0, 0.98, 0.2, 0.2, grau(165), { ws: 9, hs: 5, sz: 1.3 });
    glieder(b, [[0, 0.7, 0.62, 0.2], [0, 0.56, 0.86, 0.16], [0, 0.42, 1.0, 0.11]], grau(180), { ws: 8 });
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
    F.box(0, 0.12, z - 1.0, w * 2, y - 0.17, 2.0, STONE, { k: 0.86 });
    F.box(0, y - 0.09, z - 0.99, w * 2 + 0.06, 0.07, 2.06, STONE, { k: 1.04, bottom: true });
    b.W.poolRect(0, y + 0.02, z - 0.27, w * 2 - 0.04, 0.56, SURF, { hit: 0.2, rings: 0.4 });
    film(b, 0, y - 0.16, z + 0.055, 0, w * 2 - 0.1, 0.29);
    const m = b.lod ? 7 : 12;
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
function* berlin(b) {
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
    if (i % 2 === 0) yield;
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
  yield;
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
  kreis(8, 1.66, (x, z, a) => bogen(b, [x, y + 0.72, z], [sin(a) * 1.55, 3.35, cos(a) * 1.55], wy, 0.055), PI / 8);
  yield;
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
    if (i % 2 === 0) yield;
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

/** Waagrechte Platte mit dem Umriss pts = [[x, z], …] von y0 bis y1. */
const platte = (b, pts, y0, y1, col, o = {}) => b.xf([0, 0, 0], [-PI / 2, 0, 0], 1, () => b.F.extrude(pts.map(([x, z]) => [x, -z]), y0, y1, col, { ...o, holes: o.holes?.map((h) => h.map(([x, z]) => [x, -z])) }));

// Marktbrunnen: rundes Becken aus rotem Sandstein, drei Pfeiler, darüber das dreieckige Gebälk mit Schrifttafel, Ranken und Wappen, ganz oben Maria.
function mainz(b, pass, rnd) {
  const { F } = b;
  const yb = stufen(b, 0, [3.35, 3.0, 2.65], 0.13);
  const wy = yb + 0.92;
  wanne(b, 2.12, yb, wy, { t: 0.3 });
  const [grauer, laub] = [PAL.stone, PAL.patina];
  // Felder mit Ranken zwischen den drei Pfeilern
  for (let i = 0; i < 3; i++) for (const da of [-0.55, 0, 0.55]) {
    const a = i * TAU / 3 + da;
    b.at(sin(a) * 2.13, 0, cos(a) * 2.13, a, () => {
      F.box(0, yb + 0.3, -0.03, 0.84, 0.42, 0.08, STONE, { k: 1.06, bottom: true });
      if (!b.lod) for (const k of [-1, 1]) rosette(b, k * 0.2, yb + 0.51, 0.055, 0.11);
    });
  }
  const yp = wy + 2.2;
  kreis(3, 1, (x, z, a) => b.at(x * 1.86, 0, z * 1.86, a, () => {
    F.box(0, yb, 0.02, 0.74, wy - yb + 0.1, 0.7, STONE);
    F.box(0, wy + 0.1, 0, 0.6, 0.14, 0.6, STONE, { k: 1.06 });
    F.box(0, wy + 0.24, 0, 0.44, yp - wy - 0.42, 0.44, STONE);
    F.box(0, yp - 0.18, 0, 0.56, 0.1, 0.56, STONE, { k: 0.92, bottom: true });
    F.box(0, yp - 0.08, 0, 0.66, 0.09, 0.66, STONE, { k: 1.05, bottom: true });
    // helle Reliefstreifen auf allen vier Seiten
    roh(b, () => {
      for (let j = 0; j < 4; j++) b.at(0, 0, 0, j * PI / 2, () => {
        F.box(0, wy + 0.42, 0.215, 0.26, 1.36, 0.03, grauer, { bottom: true });
        if (!b.lod) for (const [y, c] of [[0.62, gold], [0.98, laub], [1.34, laub], [1.62, gold]]) F.ball(0, wy + y, 0.235, 0.075, c, { ws: 7, hs: 4, sz: 0.4, sy: 1.3, laub: false });
      });
      F.box(0, yb + 0.22, 0.37, 0.42, 0.56, 0.03, grauer, { bottom: true });
    });
  }), PI / 3);
  // das dreieckige Gebälk mit gekappten Ecken
  const drei = (r, c) => {
    const P = [];
    kreis(3, r, (x, z, a) => { for (const s of [-1, 1]) P.push([x + s * cos(a) * c, z - s * sin(a) * c]); }, PI / 3);
    return P;
  };
  const innen = [drei(1.1, 0.12)];
  platte(b, drei(2.1, 0.38), yp, yp + 0.14, STONE, { holes: innen, k: 1.02 });
  platte(b, drei(2.02, 0.34), yp + 0.13, yp + 0.56, STONE, { holes: innen, k: 0.94 });
  platte(b, drei(2.26, 0.42), yp + 0.56, yp + 0.7, STONE, { k: 1.06 });
  const ap = 0.5 * 2.02 + 0.866 * 0.34;
  const y = yp + 0.7;
  roh(b, () => {
    kreis(3, ap, (x, z, a) => b.at(x, 0, z, a, () => {
      // Schrifttafel, daneben zwei helle Felder mit goldenen Löwen
      F.box(0, yp + 0.18, 0.0, 1.1, 0.33, 0.05, DECKE.anthrazit, { bottom: true });
      if (!b.lod) for (let j = 0; j < 4; j++) F.box(0, yp + 0.225 + j * 0.068, 0.028, 0.98 - 0.06 * (j % 2), 0.026, 0.012, gold);
      for (const k of [-1, 1]) {
        F.box(k * 0.9, yp + 0.18, 0.0, 0.56, 0.33, 0.045, grauer, { bottom: true });
        F.ball(k * 0.98, yp + 0.34, 0.035, 0.1, gold, { ws: 8, hs: 5, sz: 0.4, sx: 1.2 });
        F.ball(k * 1.08, yp + 0.42, 0.045, 0.06, gold, { ws: 7, hs: 4, sz: 0.5 });
      }
      // der große Wappenschild mit goldenem Rahmen
      const schild = (w, h, y0) => [[-w, y0 + h], [-w, y0 + h * 0.4], [-w * 0.62, y0 + h * 0.12], [0, y0], [w * 0.62, y0 + h * 0.12], [w, y0 + h * 0.4], [w, y0 + h]];
      F.extrude(schild(0.42, 0.86, y + 0.02), 0.02, 0.14, gold);
      F.extrude(schild(0.33, 0.7, y + 0.1), 0.13, 0.175, grauer);
      F.extrude([[0, y + 0.42], [0.31, y + 0.42], [0.31, y + 0.76], [0, y + 0.76]], 0.17, 0.195, DECKE.anthrazit);
      F.extrude([[-0.31, y + 0.4], [-0.02, y + 0.4], [-0.02, y + 0.22], [-0.2, y + 0.24]], 0.17, 0.195, DECKE.anthrazit);
      for (const k of [-1, 0, 1]) F.ball(k * 0.26, y + 1.0 - 0.06 * k * k, 0.08, 0.11, gold, { ws: 8, hs: 5 });
      // grüne Ranken wie Fischschwänze
      for (const k of [-1, 1]) {
        glieder(b, [[k * 0.52, y + 0.62, 0.02, 0.1], [k * 0.62, y + 0.3, 0.04, 0.15], [k * 0.9, y + 0.16, 0.04, 0.14], [k * 1.16, y + 0.24, 0.02, 0.1], [k * 1.24, y + 0.44, 0, 0.07], [k * 1.1, y + 0.52, 0, 0.045]], laub, { ws: 8 });
        for (const [u, v, r] of [[0.8, 0.44, 0.1], [0.98, 0.36, 0.09], [0.7, 0.72, 0.08]]) F.ball(k * u, y + v, 0.05, r, laub, { ws: 7, hs: 4, sz: 0.6, laub: false });
        F.ball(k * 0.94, y + 0.5, 0.07, 0.07, gold, { ws: 7, hs: 4 });
        F.ball(k * 0.56, y + 0.78, 0.02, 0.13, grauer, { ws: 9, hs: 6 });
      }
    }));
    // rote Schnecken mit goldenen Blüten hinter den Ecken
    kreis(3, 0.98, (x, z, a) => b.at(x, 0, z, a, () => {
      F.box(0, y - 0.02, -0.1, 0.2, 0.95, 0.5, DECKE.dunkelrot, { k: 1.1 });
      b.xf([0, y + 1.02, 0.02], [PI / 2, 0, 0], 1, () => F.cyl(0, -0.13, 0, 0.32, 0.32, 0.26, DECKE.dunkelrot, { seg: b.lod ? 9 : 20, bottom: true, k: 1.15 }));
      for (const k of [0, 1]) b.at(0, 0, 0.02 + (k ? -0.15 : 0.15), k * PI, () => rosette(b, 0, y + 1.02, 0, 0.17, gold));
    }), PI / 3);
  });
  // Kinder mit Schilden auf den Ecken
  kreis(3, 1.86, (x, z, a) => mensch(b, 'stein', x, y, z, a, 0.8, { hair: LOCKEN, pose: { ar: [0.3, -0.7, 0.6], al: [-0.3, -0.7, 0.6], fr: [0.12, 0.064, 0], fl: [-0.12, 0.064, 0] } }, (bb) => {
    bb.F.ball(0, 0.5, 0.34, 0.27, grau(170), { ws: 9, hs: 6, sy: 1.3, sz: 0.4 });
  }), PI / 3);
  // der hohe Mittelpfeiler mit Nischen
  F.box(0, y - 0.02, 0, 0.78, 0.5, 0.78, STONE, { k: 0.95 });
  F.frust(0, y + 0.48, 0, 0.58, 0.58, 0.5, 0.5, 1.12, STONE);
  F.box(0, y + 1.6, 0, 0.68, 0.1, 0.68, STONE, { k: 1.05, bottom: true });
  F.frust(0, y + 1.7, 0, 0.44, 0.44, 0.34, 0.34, 0.62, STONE);
  F.box(0, y + 2.32, 0, 0.48, 0.09, 0.48, STONE, { k: 1.06, bottom: true });
  roh(b, () => {
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      F.box(0, y + 1.78, 0.19, 0.2, 0.42, 0.03, grauer, { bottom: true });
      F.ball(0, y + 2.0, 0.215, 0.07, gold, { ws: 7, hs: 4, sz: 0.5, sy: 1.6 });
    });
  });
  // Figuren stehen vor dem Pfeiler
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3;
    mensch(b, 'stein', sin(a) * 0.38, y + 0.86, cos(a) * 0.38, a, 0.78, { dress: true, hair: { style: 'bob', col: gold }, pose: { ar: [0.3, -0.5, 0.6], al: [-0.3, -0.9, 0.2], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] } });
    F.box(sin(a) * 0.36, y + 0.72, cos(a) * 0.36, 0.3, 0.14, 0.3, STONE, { bottom: true });
  }
  const ym = y + 2.41;
  mensch(b, 'stein', 0, ym, 0, 0, 1.12, { dress: true, hair: { style: 'bob', col: CITY.hair[0] }, pose: { ar: [0.2, -0.5, 0.75], al: [-0.3, -0.86, 0.3], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] } }, (bb, P) => {
    bb.F.lathe(0, 0.02, 0, [[0.28, 0], [0.26, 0.34]], grau(225), { seg: 12, top: false });
    kreis(6, P.hr * 0.72, (x, z) => bb.F.cyl(P.head[0] + x, P.head[1] + P.hr * 0.72, P.head[2] + z, 0.04, 0.014, 0.17, grau(240), { seg: 5 }));
    // das Kind auf dem Arm
    const h = P.hands[0];
    bb.F.ball(h[0] - 0.02, h[1] + 0.13, h[2], 0.12, grau(240), { ws: 8, hs: 5, sy: 1.2 });
    bb.F.ball(h[0] - 0.02, h[1] + 0.33, h[2] + 0.02, 0.1, grau(215), { ws: 8, hs: 5 });
  });
  duese(b, 0, 0, wy, 0.75, rnd, 0.06);
  return [wy, ym + 1.2];
}

// Fischbrunnen: im weiten Becken steht ein Quader mit runder Säule, oben der dicke Fisch. Drei Metzgerburschen sitzen daran und leeren ihre Eimer.
function muenchen(b, pass, rnd) {
  const { F } = b;
  const wy = 0.66;
  F.lathe(0, 0, 0, [[4.05, 0.09], [4.05, 0.17]], STONE, { seg: b.lod ? 20 : 48, k: 0.8 });
  wanne(b, 3.85, 0.16, wy, { t: 0.4 });
  const B = 1.0;
  F.box(0, 0.2, 0, B * 2, 1.36, B * 2, STONE, { k: 0.95 });
  F.lathe(0, 0, 0, [[0.86, 1.55], [0.84, 3.1], [0.98, 3.2], [1.02, 3.28], [0.94, 3.3], [0.9, 3.24], [0.02, 3.22]], STONE, { seg: b.lod ? 14 : 36, top: false, ks: [0.9, 1, 0.94, 1.05, 1.06, 0.9, 0.85] });
  b.W.pool(0, 3.27, 0, 0.92, SURF, { hit: 0.6, seg: b.lod ? 14 : 36 });
  // der Fisch: kugelrund, Maul und Augen vorn, kleine Flossen
  const fr = 0.5;
  b.at(0, 0, 0, 0.62, () => erz(b, 'dunkel', () => b.organisch(() => {
    const y = 3.72;
    F.ball(0, y, 0, fr, grau(90), { ws: b.lod ? 10 : 20, hs: b.lod ? 6 : 12, sx: 0.94, sy: 1.0, sz: 1.14 });
    b.xf([0, y - 0.03, 0.55], [PI / 2, 0, 0], 1, () => {
      F.torus(0, 0, 0, 0.13, 0.05, grau(130), { seg: 14, tube: 5 });
      F.cyl(0, -0.03, 0, 0.11, 0.11, 0.03, grau(20), { seg: 12 });
    });
    for (const k of [-1, 1]) {
      F.ball(k * 0.27, y + 0.18, 0.41, 0.085, grau(215), { ws: 9, hs: 6 });
      F.ball(k * 0.295, y + 0.19, 0.475, 0.042, ink, { ws: 7, hs: 5 });
      b.xf([k * 0.46, y - 0.1, -0.02], [0, k * -0.5, k * 0.3], 1, () => F.ball(0, 0, 0, 0.2, grau(120), { ws: 8, hs: 5, sx: 0.25, sy: 0.7 }));
      b.xf([0, y + k * 0.17, -0.72], [k * -0.5, 0, 0], 1, () => F.ball(0, 0, 0, 0.21, grau(120), { ws: 8, hs: 5, sx: 0.26, sy: 1.2, sz: 0.62 }));
    }
    F.ball(0, y + 0.5, -0.05, 0.2, grau(120), { ws: 8, hs: 5, sx: 0.22, sy: 0.6, sz: 1.5 });
    F.cyl(0, 3.23, 0, 0.26, 0.3, 0.12, grau(80), { seg: 12 });
  })));
  // vom Rand der Säule rinnt es herunter
  for (const a of [-0.35, -0.95, 1.35, 2.4, 3.4, 4.3]) bogen(b, [sin(a) * 0.99, 3.3, cos(a) * 0.99], [sin(a) * 0.72, 0.6, cos(a) * 0.72], wy, 0.04);
  // die drei Burschen: eine Hand hält sich oben an der Säule, die andere kippt den Eimer
  for (const [x, z, a, k] of [[0.42, B, 0.3, 1], [-B, 0.32, -PI / 2 + 0.25, -1], [0.3, -B, PI - 0.35, 1]]) {
    const [s, c] = [sin(a), cos(a)];
    const h = 1.72;
    mensch(b, 'dunkel', x - s * 0.1, 1.05, z - c * 0.1, a, h, { hair: LOCKEN, shirt: grau(185), pose: { ar: k > 0 ? [0.62, -0.42, 0.5] : [0.3, 0.88, -0.22], al: k > 0 ? [-0.3, 0.88, -0.22] : [-0.62, -0.42, 0.5], sit: true } }, (bb, P) => {
      const q = P.hands[k > 0 ? 0 : 1];
      // Schürze und gekippter Eimer
      bb.F.box(0, 0.5, 0.2, 0.34, 0.13, 0.42, grau(215), { bottom: true });
      bb.xf([q[0], q[1] - 0.02, q[2] + 0.06], [1.75, 0, 0], 1, () => {
        bb.F.lathe(0, -0.2, 0, [[0.13, 0], [0.17, 0.32], [0.15, 0.3]], [grau(150), grau(150), grau(60)], { seg: 12, bottom: true });
        bb.F.torus(0, 0.12, 0, 0.17, 0.02, grau(200), { seg: 12, tube: 4 });
      });
      bb.F.torus(P.head[0], P.head[1] + P.hr * 0.5, P.head[2], P.hr * 0.94, 0.035, grau(215), { seg: 14, tube: 4 });
    });
    const t = h / 1.65;
    const [u, v, w] = [k * 0.62 * t, 1.05 + 0.72 * t, 0.62 * t]; // Mündung des Eimers
    bogen(b, [x - s * 0.1 + c * u + s * w, v, z - c * 0.1 - s * u + c * w], [s * 0.95, 0.25, c * 0.95], wy, 0.075);
  }
  // kleine Sprudel im Becken
  for (const [x, z] of [[-1.5, 2.3], [1.9, 1.9], [-2.4, -1.4], [2.3, -1.4]]) duese(b, x, z, wy, 0.3, rnd, 0.07);
  return [wy, 4.3];
}

// Waterwall: eine hohe halbrunde Wand zwischen zwei hellen Türmen, über die innen das Wasser stürzt. Davor steht die Ziegelwand mit Giebel und drei Bögen.
function houston(b) {
  const { F } = b;
  const [R, H, z0] = [3.0, 5.2, -0.5];
  const yf = 0.09 + 4 * 0.115; // oberste Stufe
  const wy = yf + 0.06;
  // Stufen vor der Ziegelwand
  for (let i = 0; i < 4; i++) F.box(0, 0.09, z0 + 1.6 - i * 0.15, 5.3 - 0.08 * i, 0.115 * (i + 1) - (i > 2 ? 0.02 : 0), 1.2, STONE, { k: 0.86 + 0.05 * i });
  F.box(0, 0.09, z0 + 0.35, 6.2, yf - 0.09, 0.9, STONE, { k: 1.02 });
  const o = { a0: PI / 2, a1: 1.5 * PI, seg: b.lod ? 14 : 40, top: false };
  F.lathe(0, 0, z0, [[R + 0.32, 0.09], [R + 0.32, H - 0.12], [R + 0.36, H - 0.1], [R + 0.36, H], [R - 0.04, H], [R - 0.04, 0.2]], STONE, { ...o, ks: [0.8, 0.95, 1, 1.05, 1.05, 0.7] });
  // die nasse Innenseite: dunkles Blau unter hellen Wasserfäden
  roh(b, () => F.lathe(0, 0, z0, [[R - 0.06, H - 0.02], [R - 0.06, 0.2]], PAL.petrol, { ...o, k: 1.1 }));
  F.lathe(0, 0, z0, [[R, 0.2], [0.02, 0.19]], STONE, { ...o, k: 0.6 });
  b.W.pool(0, wy, z0, R - 0.07, SURF, { a0: o.a0, a1: o.a1, seg: o.seg, hit: 2.4 });
  const n = b.lod ? 14 : 46;
  for (let i = 0; i < n; i++) {
    const a = PI * (0.53 + (0.94 * (i + 0.5)) / n);
    const r = R - 0.16;
    bogen(b, [r * sin(a), H - 0.03, z0 + r * cos(a)], [-0.05 * sin(a), -0.3, -0.05 * cos(a)], wy, 0.075);
  }
  for (const k of [-1, 1]) {
    F.box(k * 3.12, 0.09, z0 - 0.02, 0.72, H + 0.12, 0.72, STONE, { k: 1.03 });
    F.box(k * 3.12, H + 0.21, z0 - 0.02, 0.78, 0.09, 0.78, STONE, { k: 1.08, bottom: true });
  }
  // die Ziegelwand: Giebel, drei Bögen auf Doppelsäulen, helle Bänder
  const zf = z0 + 0.62;
  const [ya, yt, bw] = [yf + 1.32, 3.3, 3.42]; // Kämpfer, First, halbe Breite
  const loch = (x) => {
    const r = 0.48;
    const P = [[x - r, yf]];
    const m = b.lod ? 6 : 14;
    for (let i = 0; i <= m; i++) P.push([x - r * cos(PI * i / m), ya + r * sin(PI * i / m)]);
    P.push([x + r, yf]);
    return P;
  };
  roh(b, () => {
    F.extrude([[-bw, yf], [bw, yf], [bw, 2.05], [0, yt], [-bw, 2.05]], zf - 0.16, zf + 0.16, PAL.brick, { holes: [-1.32, 0, 1.32].map(loch) });
    // Ziegelbögen
    if (!b.lod) for (const x of [-1.32, 0, 1.32]) for (let i = 0; i < 13; i++) {
      const a = PI * (i + 0.5) / 13;
      b.xf([x - 0.58 * cos(a), ya + 0.58 * sin(a), zf + 0.165], [0, 0, PI / 2 - a], 1, () => F.box(0, -0.09, 0, 0.115, 0.19, 0.03, CITY.brickDark, { bottom: true, k: 0.9 + 0.12 * (i % 2) }));
    }
  });
  // Giebelgesims und das Band auf Kämpferhöhe
  for (const k of [-1, 1]) F.extrude([[0, yt - 0.02], [0, yt + 0.12], [k * (bw + 0.08), 2.14], [k * (bw + 0.08), 2.0]], zf - 0.24, zf + 0.24, STONE, { k: 1.06 });
  for (const x of [-1.98, -0.66, 0.66, 1.98]) {
    F.box(x, ya - 0.1, zf, 0.4, 0.12, 0.44, STONE, { k: 1.08, bottom: true });
    if (Math.abs(x) < 1) roh(b, () => F.box(x, yf, zf + 0.17, 0.1, ya - yf - 0.1, 0.05, CITY.brickDark));
    for (const k of [-1, 1]) {
      F.cyl(x + k * 0.12, yf, zf + 0.24, 0.085, 0.075, ya - yf - 0.1, STONE, { seg: 10, k: 1.1 });
      roh(b, () => F.cyl(x + k * 0.12, yf, zf + 0.24, 0.1, 0.1, 0.12, DECKE.anthrazit, { seg: 10 }));
    }
  }
  for (const k of [-1, 1]) F.box(k * (bw + 2.18) / 2, ya - 0.1, zf + 0.165, bw - 2.18, 0.1, 0.05, STONE, { k: 1.08, bottom: true });
  return [wy, H + 0.3, true];
}

// Kochbrunnenspringer: eine flache Pilzschale aus Granit, ganz überzogen von rostrotem Sinter. In der Mitte sprudelt es, rundum tropft es ins flache Becken.
function wiesbaden(b, pass, rnd) {
  const { F } = b;
  const o = { seg: b.lod ? 22 : 56 };
  const wy = 0.17;
  // Ring aus Granitplatten, innen Pflaster und ockerfarbener Boden
  roh(b, () => {
    F.lathe(0, 0, 0, [[4.0, 0.09], [4.0, 0.2], [3.96, 0.23], [3.46, 0.23], [3.44, 0.17]], PAL.granite, { ...o, top: false, ks: [0.8, 0.95, 1.05, 1.02, 0.8] });
    F.lathe(0, 0, 0, [[3.45, 0.2], [2.7, 0.19]], PAL.concrete, { ...o, top: false, ks: [0.95, 0.85] });
    F.lathe(0, 0, 0, [[2.71, 0.192], [2.62, 0.185], [2.6, 0.11], [0.02, 0.105]], DECKE.moench, { ...o, top: false, ks: [0.95, 0.9, 0.8, 0.7] });
    if (!b.lod) kreis(26, 3.71, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 0.226, 0, 0.018, 0.01, 0.5, PAL.asphalt)));
  });
  b.W.pool(0, wy, 0, 2.61, SURF, { hit: 1.8, seg: o.seg });
  // Fuß und vier kurze Stützen
  roh(b, () => {
    F.cyl(0, 0.1, 0, 0.55, 0.62, 0.62, DECKE.braun, { seg: 14, k: 0.7 });
    kreis(5, 1.2, (x, z) => F.cyl(x, 0.1, z, 0.07, 0.07, 0.6, DECKE.braun, { seg: 7, k: 0.8 }), 0.3);
  });
  // die Schale: vom Krater läuft der Sinter in Streifen zum Rand und hängt dort wie ein gerippter Vorhang
  const farben = [DECKE.terra, DECKE.moench, DECKE.terra, DECKE.terra, DECKE.moench, DECKE.terra, DECKE.terra];
  const prof = [[0.55, 0.68], [1.78, 0.72], [1.98, 0.8], [2.02, 0.98], [1.9, 1.12], [1.45, 1.27], [0.95, 1.45], [0.62, 1.56], [0.52, 1.58], [0.46, 1.52], [0.0, 1.5]];
  const m = b.lod ? 26 : 78;
  const pt = (j, i) => {
    const [r, y] = prof[j];
    const a = (i % m) * TAU / m;
    const rippe = (i % 2 ? 1 : -1) * (j > 0 && j < 7 ? [0, 0.035, 0.045, 0.045, 0.035, 0.016, 0.01][j] : 0);
    const u = 1 + 0.02 * sin(3 * a + 1) + 0.012 * sin(7 * a);
    return [sin(a) * (r + rippe) * u, y + (j > 3 && j < 7 ? rippe * 0.7 : 0), cos(a) * (r + rippe) * u];
  };
  roh(b, () => {
    for (let j = 1; j < prof.length; j++) for (let i = 0; i < m; i++) {
      const g = Math.floor(i / 2);
      const c = j > 7 || (j > 4 && (g * 7) % 5 === 0) ? DECKE.braun : farben[(g * 5 + ((g * g) % 3) + (j > 4 && g % 3 === 0 ? 1 : 0)) % 7];
      F.quad(pt(j - 1, i), pt(j - 1, i + 1), pt(j, i + 1), pt(j, i), c, { k: [0.5, 0.72, 0.9, 1, 1.05, 1, 0.92, 0.8, 0.7, 0.62][j - 1] * (0.95 + 0.05 * ((g * 3 + j) % 3)) });
    }
  });
  b.W.pool(0, 1.555, 0, 0.48, SURF, { hit: 0.3, seg: 18 });
  duese(b, 0, 0, 1.55, 0.5, rnd, 0.1);
  // rundum tropft es über den Rand
  kreis(b.lod ? 10 : 26, 2.03, (x, z, a, i) => bogen(b, [x, 0.94 - 0.03 * (i % 3), z], [sin(a) * 0.12, 0.05, cos(a) * 0.12], wy, 0.024 + 0.008 * (i % 2)));
  return [wy, 2.3];
}

// Manneken Pis: eine graue Nische mit Muschel und Rundgiebel. Der winzige Bronzejunge steht auf dem geschwungenen Sockel und trifft in hohem Bogen das Becken.
function bruessel(b) {
  const { F } = b;
  const wy = 0.6;
  const z0 = -0.75; // Vorderseite der Rückwand
  // eckiges Becken vor der Wand
  F.box(0, 0.09, 0.35, 3.9, 0.12, 3.1, STONE, { k: 0.82 });
  const [w, d, zb] = [3.3, 2.05, z0 + 1.15];
  for (const k of [-1, 1]) F.box(k * (w / 2 - 0.14), 0.2, zb, 0.28, 0.5, d, STONE);
  F.box(0, 0.2, zb + d / 2 - 0.14, w - 0.56, 0.5, 0.28, STONE);
  F.box(0, 0.7, zb + d / 2 - 0.14, w + 0.08, 0.07, 0.36, STONE, { k: 1.06, bottom: true });
  for (const k of [-1, 1]) F.box(k * (w / 2 - 0.14), 0.7, zb - 0.18, 0.36, 0.07, d - 0.36, STONE, { k: 1.06, bottom: true });
  F.box(0, 0.19, zb, w - 0.5, 0.05, d - 0.2, STONE, { k: 0.6 });
  b.W.poolRect(0, wy, zb - 0.13, w - 0.56, d - 0.26, SURF, { hit: 0.8, c: [0, zb + 0.3] });
  // Rückwand mit runder Nische
  const [bw, yk, ri] = [1.72, 3.72, 1.12]; // halbe Breite, Kämpferhöhe, Radius der Muschel
  const m = b.lod ? 8 : 24;
  const rund = (r, yy, s = 1) => Array.from({ length: m + 1 }, (_, i) => [-r * cos(PI * i / m), yy + s * r * sin(PI * i / m)]);
  F.box(0, 0.09, z0 - 0.75, bw * 2, yk + 0.32, 0.66, STONE, { k: 0.86 });
  F.box(0, yk + 0.41, z0 - 0.75, 2.6, 0.7, 0.62, STONE, { k: 0.86 });
  F.extrude([[-ri, 0.2], ...rund(ri, yk), [ri, 0.2]], z0 - 0.42, z0 - 0.38, STONE, { k: 0.9 });
  F.extrude([[-bw, 0.2], [bw, 0.2], [bw, yk + 0.5], ...rund(1.7, yk + 0.5, 0.53).reverse(), [-bw, yk + 0.5]], z0 - 0.42, z0, STONE, { holes: [[[-ri, 0.2], ...rund(ri, yk), [ri, 0.2]]] });
  // Pfeiler, Kämpfer und der runde Giebel
  for (const k of [-1, 1]) {
    F.box(k * 1.42, 0.2, z0 + 0.06, 0.44, yk - 0.3, 0.16, STONE, { k: 1.03 });
    F.box(k * 1.42, yk - 0.12, z0 + 0.08, 0.56, 0.1, 0.26, STONE, { k: 1.05, bottom: true });
    F.box(k * 1.42, yk - 0.02, z0 + 0.06, 0.44, 0.34, 0.18, STONE, { k: 0.98 });
    F.box(k * 1.56, yk + 0.32, z0 + 0.1, 0.74, 0.12, 0.4, STONE, { k: 1.06, bottom: true });
    F.box(k * 1.58, yk + 0.44, z0 + 0.12, 0.84, 0.13, 0.5, STONE, { k: 1.1, bottom: true });
    // seitliche Schnörkel
    b.xf([k * 1.8, 2.9, z0 - 0.2], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.16, 0.06, STONE, { seg: 14, tube: 5 }));
    F.rod([k * 1.8, 2.72, z0 - 0.2], [k * 1.84, 1.5, z0 - 0.2], 0.07, STONE, { seg: 6, r1: 0.12, caps: true });
  }
  for (const [r0, r1, t, k] of [[1.62, 1.76, 0.34, 1.05], [1.75, 1.92, 0.46, 1.1]]) F.extrude([...rund(r1, yk + 0.5, 0.56), ...rund(r0, yk + 0.5, 0.52).reverse()], z0 - 0.3, z0 + t - 0.1, STONE, { k });
  // Gesims unter der Muschel und ihre Rippen
  F.lathe(0, yk - 0.1, z0 - 0.38, [[ri - 0.05, 0], [ri + 0.02, 0.05], [ri + 0.02, 0.12]], STONE, { seg: b.lod ? 8 : 20, a0: -PI / 2, a1: PI / 2, sz: 0.34, bottom: true, k: 1.06 });
  b.organisch(() => {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = PI * (i + 0.5) / n;
      const [u, v] = [-cos(a), sin(a)];
      F.rod([u * 0.14, yk + 0.1 + v * 0.1, z0 - 0.34], [u * 0.88, yk + 0.06 + v * 0.88, z0 - 0.22], 0.05, STONE, { seg: 7, r1: 0.17, k: 1.02 + 0.05 * (i % 2) });
      F.ball(u * 0.88, yk + 0.06 + v * 0.88, z0 - 0.22, 0.17, STONE, { ws: 8, hs: 5, k: 1.02 + 0.05 * (i % 2) });
    }
    F.ball(0, yk + 0.08, z0 - 0.28, 0.16, STONE, { ws: 9, hs: 5, k: 1.05 });
  });
  // der Sockel: unten breit geschwungen, oben eingerollt um eine runde Scheibe
  const seite = [[0.78, 0.2], [0.72, 0.7], [0.5, 1.15], [0.42, 1.5], [0.46, 1.85], [0.52, 2.1], [0.44, 2.34], [0.22, 2.5]];
  F.extrude([...seite, ...[...seite].reverse().map(([x, y]) => [-x, y])], z0 - 0.4, z0 - 0.1, STONE, { k: 0.98 });
  for (const k of [-1, 1]) {
    for (let i = 1; i < seite.length; i++) F.rod([k * seite[i - 1][0], seite[i - 1][1], z0 - 0.09], [k * seite[i][0], seite[i][1], z0 - 0.09], 0.055, STONE, { seg: 6, k: 1.08 });
    b.xf([k * 0.42, 2.28, z0 - 0.06], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.09, 0.05, STONE, { seg: 12, tube: 5, k: 1.08 }));
  }
  b.xf([0, 1.98, z0 - 0.1], [PI / 2, 0, 0], 1, () => {
    F.torus(0, 0, 0, 0.24, 0.045, STONE, { seg: 20, tube: 5, k: 1.08 });
    F.cyl(0, 0, 0, 0.2, 0.2, 0.03, STONE, { seg: 16, k: 0.88 });
  });
  const y = 2.6;
  F.box(0, 2.48, z0 - 0.12, 0.46, 0.12, 0.42, STONE, { k: 1.06, bottom: true });
  const h = 0.94;
  mensch(b, 'bronze', 0, y, z0 - 0.06, 0, h, { hair: LOCKEN, shirt: grau(190), pants: grau(190), shoe: grau(170), pose: { ar: [0.42, -0.62, -0.3], al: [-0.1, -0.8, 0.6], fr: [0.14, 0.064, 0.06], fl: [-0.1, 0.064, -0.02], tilt: 0.08 } }, (bb) => bb.F.ball(0, 0.62, 0.17, 0.16, grau(195), { ws: 9, hs: 6, sy: 0.95, sz: 0.62 }));
  bogen(b, [0, y + 0.29, z0 + 0.1], [0, 1.0, 1.15], wy, 0.026);
  return [wy, 5.35, true];
}

// Syrenka: auf einer flachen Scheibe aus Sandstein steht der helle Quader. Die Meerjungfrau schwingt den Säbel über dem Kopf und hält den runden Schild.
function warschau(b, pass, rnd) {
  const { F } = b;
  const wy = 0.2;
  const o = { seg: b.lod ? 22 : 56, top: false };
  F.lathe(0, 0, 0, [[3.95, 0.09], [3.95, 0.24], [3.91, 0.27], [3.2, 0.28], [2.68, 0.25], [2.63, 0.12], [0.02, 0.11]], STONE, { ...o, ks: [0.8, 0.96, 1.05, 1.04, 1, 0.8, 0.76] });
  if (!b.lod) roh(b, () => kreis(16, 3.55, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 0.268, 0, 0.016, 0.018, 0.68, CITY.sandDark, { k: 0.8 }))));
  b.W.pool(0, wy, 0, 2.62, SURF, { hit: 1.4, seg: o.seg });
  roh(b, () => {
    F.box(0, 0.12, 0, 1.12, 0.14, 1.12, PAL.stone, { k: 0.8 });
    F.box(0, 0.26, 0, 1.42, 1.5, 1.42, PAL.chalk, { k: 0.97, bottom: true });
  });
  const y = 1.76;
  erz(b, 'dunkel', () => b.organisch(() => {
    // Wellen und der eingerollte Schuppenschwanz
    F.lathe(0, y, 0, [[0.6, 0], [0.6, 0.1], [0.45, 0.2]], grau(110), { seg: 12 });
    for (const [x, z, r] of [[-0.42, 0.2, 0.2], [0.4, -0.24, 0.22], [0.05, -0.42, 0.22], [0.3, 0.34, 0.16]]) F.ball(x, y + 0.14, z, r, grau(120), { ws: 9, hs: 5, sy: 0.7 });
    const S = [[0.02, y + 0.72, -0.04, 0.24], [0.14, y + 0.52, 0.12, 0.27], [0.28, y + 0.36, 0.32, 0.25], [0.02, y + 0.26, 0.48, 0.2], [-0.34, y + 0.24, 0.38, 0.17], [-0.55, y + 0.34, 0.1, 0.13], [-0.6, y + 0.58, -0.14, 0.09]];
    glieder(b, S, grau(150), { ws: 12 });
    // Schuppenringe
    if (!b.lod) for (let i = 1; i < 5; i++) for (const t of [0.15, 0.5, 0.85]) {
      const [p, q] = [S[i], S[i + 1]];
      F.ball(...[0, 1, 2].map((j) => p[j] + (q[j] - p[j]) * t), p[3] + (q[3] - p[3]) * t + 0.022, grau(185), { ws: 10, hs: 5, sy: 0.5 });
    }
    for (const k of [-1, 1]) F.rod([-0.6, y + 0.58, -0.14], [-0.64 + k * 0.2, y + 0.88, -0.2 + k * 0.05], 0.1, grau(190), { seg: 7, r1: 0.03 });
  }));
  // der Oberkörper: rechte Hand mit dem Säbel über dem Kopf, links der Schild
  mensch(b, 'dunkel', 0.02, y + 0.12, -0.04, 0.12, 1.85, { pants: grau(150),  hair: { style: 'bun', col: CITY.hair[0] }, pose: { ar: [0.42, 0.86, 0.26], al: [-0.72, -0.1, 0.5], fr: [0.08, 0.36, 0.1], fl: [-0.04, 0.36, 0.1] } }, (bb, P) => {
    const h = P.hands[0];
    const g = P.hands[1];
    // der krumme Säbel liegt quer über dem Kopf
    const Q = [[h[0] + 0.1, h[1] + 0.03, h[2]], [h[0] - 0.14, h[1] + 0.1, h[2] + 0.02], [h[0] - 0.5, h[1] + 0.2, h[2] + 0.02], [h[0] - 0.86, h[1] + 0.19, h[2]], [h[0] - 1.14, h[1] + 0.06, h[2] - 0.03]];
    for (let i = 1; i < Q.length; i++) bb.F.rod(Q[i - 1], Q[i], [0.03, 0.045, 0.045, 0.036][i - 1], grau(225), { seg: 5, r1: [0.045, 0.045, 0.036, 0.008][i - 1] });
    bb.F.ball(h[0] - 0.06, h[1] + 0.07, h[2], 0.085, grau(190), { ws: 8, hs: 5, sx: 0.4 });
    bb.xf([g[0] - 0.04, g[1] + 0.02, g[2] + 0.1], [PI / 2, 0, 0.35], 1, () => {
      bb.F.lathe(0, 0, 0, [[0.4, -0.03], [0.42, 0.0], [0.38, 0.04], [0.14, 0.11], [0.1, 0.17], [0.02, 0.2]], grau(165), { seg: b.lod ? 10 : 24, bottom: true, ks: [0.8, 1, 1.05, 1, 1.1, 1.1] });
      kreis(8, 0.27, (x, z) => bb.F.ball(x, 0.08, z, 0.035, grau(220), { ws: 6, hs: 4 }));
    });
  });
  kreis(8, 1.75, (x, z) => duese(b, x, z, wy, 0.38, rnd, 0.05), PI / 8);
  return [wy, 3.95];
}

// Florian am Kög: der bemalte Holzheilige mit Helm, Fahne und goldenem Umhang gießt Wasser auf das Häuschen. Über ihm wölbt sich ein gewelltes Blechdach.
function reutte(b) {
  const { F } = b;
  const wy = 0.72;
  F.lathe(0, 0, 0, [[2.45, 0.09], [2.45, 0.17]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, k: 0.82 });
  wanne(b, 2.25, 0.16, wy, { n: 8, t: 0.24 });
  // Brunnenstock mit Deckplatte
  F.frust(0, 0.3, -0.3, 0.78, 0.78, 0.66, 0.66, 1.0, STONE);
  F.box(0, 1.3, -0.3, 1.36, 0.12, 1.06, STONE, { k: 1.05, bottom: true });
  erz(b, 'dunkel', () => {
    F.rod([0, 1.02, 0.0], [0, 1.0, 0.44], 0.05, grau(110), { seg: 9, caps: true });
    F.cyl(0, 0.94, 0.1, 0.1, 0.1, 0.14, grau(140), { seg: 10, bottom: true });
  });
  bogen(b, [0, 0.98, 0.46], [0, 0.1, 0.75], wy, 0.05);
  const y = 1.42;
  roh(b, () => {
    F.box(0, y - 0.005, -0.3, 1.1, 0.1, 0.84, CITY.wood, { k: 0.9 });
    // Pfosten hinter der Figur
    F.box(0, y, -0.68, 0.13, 2.5, 0.12, CITY.woodDark);
    // geschwungenes Dach: gewellte Vorderkante, außen rostig, innen dunkel
    const m = b.lod ? 10 : 36;
    const dach = (dy, w) => Array.from({ length: m + 1 }, (_, i) => {
      const u = -1 + (2 * i) / m;
      return [u * 1.12, y + 2.62 + dy - 0.5 * u * u + (w ? 0.035 * cos(u * PI * 7) : 0)];
    });
    b.dach(() => F.extrude([...dach(0.05, 0), ...dach(0, 0).reverse()], -0.98, 0.42, DECKE.braun, { k: 0.95 })); // rostiges Blech, glatt
    F.extrude([...dach(0.075, 1), ...dach(-0.09, 1).reverse()], 0.415, 0.45, PAL.steel, { k: 0.9 });
    F.extrude([...dach(0.075, 1), ...dach(-0.09, 1).reverse()], -1.01, -0.975, PAL.steel, { k: 0.8 });
    for (const k of [-1, 1]) F.rod([0, y + 1.9, -0.66], [k * 0.72, y + 2.36, -0.66], 0.04, CITY.woodDark, { seg: 6 });
    // das kleine Haus unter dem Eimer
    const [hx, hz] = [-0.27, 0.02];
    F.extrude([[hx - 0.23, y + 0.09], [hx + 0.23, y + 0.09], [hx + 0.23, y + 0.4], [hx, y + 0.6], [hx - 0.23, y + 0.4]], hz - 0.17, hz + 0.17, PAL.chalk, { k: 0.96 });
    for (const k of [-1, 1]) F.extrude([[hx, y + 0.59], [hx, y + 0.645], [hx + k * 0.28, y + 0.4], [hx + k * 0.28, y + 0.345]], hz - 0.2, hz + 0.2, PAL.steel, { k: 1.1 });
    for (const [u, v] of [[-0.1, 0.24], [0.1, 0.24]]) F.box(hx + u, y + v, hz + 0.17, 0.09, 0.1, 0.02, DECKE.terra, { bottom: true });
  });
  mensch(b, 'weiss', 0.14, y + 0.09, -0.32, 0, 2.0, { hair: { style: 'bob', col: CITY.hair[0] }, pants: PAL.chalk, shoe: CITY.woodDark, hat: (bb, c, r, s) => {
    helmet(PAL.steel)(bb, c, r, s);
    bb.F.ball(c[0], c[1] + r * 1.32, c[2] - r * 0.1, r * 0.34, PAL.steel, { ws: 8, hs: 5, sy: 1.4 });
    bb.F.ball(c[0], c[1] + r * 1.55, c[2] - r * 0.35, r * 0.3, PAL.red, { ws: 8, hs: 5, sz: 1.4 });
  }, pose: { ar: [0.5, 0.1, 0.6], al: [-0.45, -0.55, 0.62], fr: [0.12, 0.064, 0.02], fl: [-0.1, 0.064, 0] } }, (bb, P) => {
    // weißer Waffenrock mit roten Streifen und goldenem Saum
    bb.F.lathe(0, 0.36, 0, [[0.31, 0], [0.24, 0.32]], PAL.chalk, { seg: 12, top: false, bottom: true });
    bb.F.lathe(0, 0.34, 0, [[0.316, 0], [0.306, 0.055]], gold, { seg: 12, bottom: true });
    bb.F.lathe(0, 0.63, 0, [[0.262, 0], [0.252, 0.06]], DECKE.terra, { seg: 12, bottom: true });
    for (const u of [-0.12, 0, 0.12]) bb.F.rod([u * 1.1, 0.42, 0.302 - Math.abs(u) * 0.35], [u, 0.62, 0.262 - Math.abs(u) * 0.3], 0.018, DECKE.terra, { seg: 5 });
    bb.F.ball(P.head[0], P.head[1] - P.hr * 0.62, P.head[2] + P.hr * 0.52, P.hr * 0.5, CITY.hair[0], { ws: 8, hs: 5, sy: 1.1, sz: 0.7 });
    // goldgelber Umhang über Schultern und Rücken
    bb.F.lathe(0, 0.2, -0.03, [[0.38, 0], [0.33, 0.4], [0.27, 0.7], [0.14, 0.86]], gold, { seg: 12, a0: PI / 2 - 0.1, a1: PI * 1.5 + 0.1, top: false, k: 0.9 });
    bb.F.lathe(0, 0.2, -0.03, [[0.38, 0], [0.33, 0.4], [0.27, 0.7], [0.14, 0.86]], gold, { seg: 12, a1: PI / 2 - 0.1, a0: PI * 1.5 + 0.1, facet: true, top: false, k: 0.7 });
    bb.F.lathe(0, 0.82, 0, [[0.27, 0], [0.24, 0.14], [0.13, 0.24]], gold, { seg: 12, bottom: true });
    // die Fahne an der langen Stange
    const h = P.hands[0];
    const [fx, fz] = [h[0] + 0.02, h[2] + 0.02];
    bb.F.rod([fx, 0.0, fz], [fx, 1.78, fz], 0.022, CITY.wood, { seg: 6 });
    bb.F.ball(fx, 1.8, fz, 0.045, gold, { ws: 7, hs: 5 });
    bb.F.extrude([[fx + 0.01, 1.74], [fx + 0.2, 1.6], [fx + 0.3, 1.3], [fx + 0.16, 1.24], [fx + 0.01, 1.3]], fz - 0.012, fz + 0.012, PAL.chalk);
    bb.F.extrude([[fx + 0.01, 1.3], [fx + 0.16, 1.24], [fx + 0.3, 1.3], [fx + 0.27, 0.98], [fx + 0.1, 0.92], [fx + 0.01, 1.0]], fz - 0.012, fz + 0.012, DECKE.terra);
    // der gekippte Eimer
    const g = P.hands[1];
    bb.xf([g[0], g[1] - 0.02, g[2] + 0.03], [1.9, 0, 0.2], 1, () => {
      bb.F.lathe(0, -0.12, 0, [[0.09, 0], [0.12, 0.22], [0.105, 0.205]], [PAL.chalk, PAL.chalk, PAL.petrol], { seg: 10, bottom: true });
      bb.F.torus(0, 0.1, 0, 0.12, 0.014, PAL.steel, { seg: 12, tube: 4 });
    });
  });
  // aus dem Eimer über das Dach des Häuschens
  bogen(b, [-0.34, y + 0.92, 0.3], [-0.12, 0.1, 0.9], wy, 0.05);
  return [wy, y + 2.75];
}

// Eiserner Pumpbrunnen: vier geschwungene Eisenbeine tragen oben eine Platte mit Ranken. In der Mitte steht das Pumpenrohr, davor der rostige Trog voller Blumen.
function lahnstein(b) {
  const { F } = b;
  const wy = 0.56;
  const zp = -0.55;
  F.box(0, 0.09, -0.05, 2.5, 0.06, 2.35, STONE, { k: 0.86 });
  roh(b, () => {
    const eisen = PAL.darkMetal;
    const hell = PAL.steel;
    // die vier Beine: unten ausgestellt, dann fast senkrecht
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const L = [[0.5, 0.15], [0.44, 0.42], [0.3, 0.8], [0.29, 1.3], [0.22, 3.25]];
      F.cyl(x * 0.52, 0.12, zp + z * 0.52, 0.085, 0.07, 0.08, eisen, { seg: 9 });
      for (let i = 1; i < L.length; i++) F.rod([x * L[i - 1][0], L[i - 1][1], zp + z * L[i - 1][0]], [x * L[i][0], L[i][1], zp + z * L[i][0]], 0.042, eisen, { seg: 8 });
      F.ball(x * 0.29, 1.3, zp + z * 0.29, 0.075, eisen, { ws: 8, hs: 5 });
    }
    // der Ring auf halber Höhe und die Deckplatte
    for (const k of [-1, 1]) {
      F.box(k * 0.29, 1.27, zp, 0.05, 0.07, 0.5, eisen, { bottom: true });
      F.box(0, 1.27, zp + k * 0.29, 0.5, 0.07, 0.05, eisen, { bottom: true });
      F.rod([k * 0.27, 1.305, zp], [k * 0.09, 1.305, zp], 0.03, eisen, { seg: 6 });
    }
    F.box(0, 3.22, zp, 0.62, 0.05, 0.62, hell, { bottom: true });
    F.box(0, 3.27, zp, 0.7, 0.06, 0.7, eisen, { bottom: true });
    // Ranken unter der Platte, auf allen vier Seiten
    for (let i = 0; i < 4; i++) b.at(0, 0, zp, i * PI / 2, () => b.at(0, 0, 0.235, 0, () => {
      for (const [x, y, r] of [[-0.09, 3.06, 0.075], [0.09, 3.06, 0.075], [-0.09, 2.87, 0.085], [0.09, 2.87, 0.085], [-0.1, 2.64, 0.09], [0.1, 2.64, 0.09]]) b.xf([x, y, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, r, 0.013, hell, { seg: b.lod ? 8 : 16, tube: 4 }));
      F.rod([0, 3.2, 0], [0, 2.5, 0], 0.014, hell, { seg: 5, caps: true });
    }));
    // das Pumpenrohr mit Auslauf
    F.lathe(0, 0, zp, [[0.15, 0.13], [0.15, 0.2], [0.1, 0.24], [0.1, 1.95], [0.12, 1.97], [0.12, 2.05], [0.05, 2.08], [0.035, 3.22]], eisen, { seg: 14, top: false, ks: [0.8, 1, 1, 1, 1.15, 1.1, 1, 1] });
    F.cyl(0, 0.86, zp, 0.14, 0.14, 0.16, hell, { seg: 12, bottom: true });
    F.rod([0, 0.94, zp + 0.08], [0, 0.95, zp + 0.3], 0.055, hell, { seg: 9 });
    F.ball(0, 0.95, zp + 0.32, 0.085, hell, { ws: 9, hs: 6 });
    F.rod([0, 0.95, zp + 0.32], [0, 0.93, zp + 0.56], 0.05, hell, { seg: 9 });
    F.rod([0, 0.93, zp + 0.56], [0, 0.84, zp + 0.64], 0.05, hell, { seg: 9, caps: true });
    // Lager und kurzer Hebel oben auf der Platte
    for (const k of [-1, 1]) F.box(k * 0.14, 3.33, zp, 0.05, 0.16, 0.14, eisen);
    F.rod([-0.2, 3.44, zp], [0.2, 3.44, zp], 0.035, hell, { seg: 7, caps: true });
    F.rod([0, 3.4, zp + 0.1], [0.02, 3.62, zp - 0.34], 0.04, eisen, { seg: 7, caps: true });
    F.box(-0.24, 3.33, zp + 0.1, 0.13, 0.2, 0.16, hell);
    // der rostige Trog auf zwei Steinen
    for (const k of [-1, 1]) F.box(k * 0.62, 0.14, 0.42, 0.26, 0.08, 0.5, PAL.stone, { k: 0.85 });
    const q = [[-0.3, 0.62], [-0.27, 0.36], [-0.17, 0.24], [0.17, 0.24], [0.27, 0.36], [0.3, 0.62], [0.265, 0.62], [0.235, 0.4], [-0.235, 0.4], [-0.265, 0.62]];
    b.xf([0, 0, 0.42], [0, PI / 2, 0], 1, () => {
      F.extrude(q, -0.92, 0.92, DECKE.braun, { k: 0.9, crease: 1.2 });
      for (const k of [-1, 1]) F.extrude([[-0.3, 0.62], [-0.27, 0.36], [-0.17, 0.24], [0.17, 0.24], [0.27, 0.36], [0.3, 0.62]], k * 0.94 - 0.03, k * 0.94 + 0.03, DECKE.braun, { k: 0.95 });
    });
  });
  b.W.poolRect(0, wy, 0.42, 1.82, 0.52, SURF, { hit: 0.2, c: [0, 0.42] });
  bogen(b, [0, 0.83, zp + 0.66], [0, 0, 1.0], wy, 0.04);
  // Stiefmütterchen und Tulpen an beiden Enden
  roh(b, () => {
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
      const [x, z] = [k * (0.4 + 0.1 * i), 0.42 + (i % 2 ? 0.13 : -0.13)];
      F.ball(x, 0.6, z, 0.14, CITY.leaf, { ws: 7, hs: 4, sy: 0.85, k: 0.9 + 0.1 * (i % 2) });
      if (b.lod) continue;
      const c = [PAL.roeschen[1], gold, PAL.chalk][i % 3];
      F.rod([x, 0.66, z], [x + 0.03 * k, 0.88 + 0.05 * (i % 3), z], 0.012, CITY.leaf, { seg: 4 });
      F.ball(x + 0.03 * k, 0.91 + 0.05 * (i % 3), z, 0.048, c, { ws: 7, hs: 4, sy: 1.4, laub: false });
      for (const s of [-1, 1]) F.ball(x + s * 0.06, 0.72, z + 0.09, 0.045, [gold, PAL.roeschen[1]][(i + (s > 0 ? 1 : 0)) % 2], { ws: 7, hs: 4, sy: 0.6, laub: false });
    }
  });
  return [wy, 3.65];
}

// Fasnachtsbrunnen: ein weites, flaches Becken mit dunklem Boden. Darin stehen Tinguelys schwarze Maschinen aus Rädern, Stangen, Sieben und Schläuchen und spritzen durcheinander.
function basel(b) {
  const { F } = b;
  const wy = 0.24;
  const [w, d] = [6.6, 4.7];
  for (const k of [-1, 1]) {
    F.box(k * (w / 2 - 0.17), 0.09, 0, 0.34, 0.24, d, STONE);
    F.box(0, 0.09, k * (d / 2 - 0.17), w - 0.68, 0.24, 0.34, STONE);
  }
  roh(b, () => F.box(0, 0.09, 0, w - 0.68, 0.03, d - 0.68, PAL.asphalt));
  b.W.poolRect(0, wy, 0, w - 0.68, d - 0.68, SURF, { hit: 1.5 });
  roh(b, () => {
    const [c, h] = [DECKE.anthrazit, PAL.darkMetal];
    const rad = (x, y, z, r, n, quer = 0, dick = 0.035) => b.xf([x, y, z], [PI / 2, 0, quer], 1, () => {
      F.torus(0, 0, 0, r, dick, c, { seg: b.lod ? 12 : 26, tube: 5 });
      if (r > 0.2) F.torus(0, 0, 0, r * 0.84, dick * 0.5, h, { seg: b.lod ? 10 : 22, tube: 4 });
      F.cyl(0, -0.06, 0, r * 0.16, r * 0.16, 0.12, h, { seg: 9, bottom: true });
      kreis(n, r, (u, v) => F.rod([0, 0, 0], [u, 0, v], 0.016, c, { seg: 4 }));
    });
    const kette = (P, r, col = c) => P.forEach((p, i) => { if (i) F.rod(P[i - 1], p, r, col, { seg: 6, caps: true }); });
    // 1: das hohe Rad mit dem schrägen Spritzrohr auf gebogenen Beinen
    b.at(-0.35, 0, 0.75, 0.35, () => {
      rad(0, 0.95, 0, 0.6, 8);
      kette([[-0.6, 0.12, 0.2], [-0.5, 0.75, 0.12], [-0.3, 0.98, 0.1], [0, 0.95, 0.1]], 0.035);
      kette([[0.62, 0.12, 0.2], [0.5, 0.4, 0.12], [0.36, 0.95, 0.1], [0.44, 1.55, 0.1]], 0.035);
      kette([[-0.1, 0.12, -0.2], [0, 0.95, -0.1], [0.62, 2.3, 0]], 0.045);
      F.box(0.4, 1.8, 0, 0.3, 0.05, 0.12, h, { bottom: true });
      F.cyl(0.62, 2.26, 0, 0.06, 0.03, 0.22, h, { seg: 8, bottom: true });
    });
    // 2: zwei dicke Trommeln an einer Achse
    b.at(2.35, 0, 1.15, -0.5, () => {
      for (const k of [-1, 1]) b.xf([k * 0.24, 0.5, 0], [0, 0, PI / 2], 1, () => {
        F.cyl(0, -0.1, 0, 0.34, 0.34, 0.2, c, { seg: b.lod ? 10 : 20, bottom: true });
        F.cyl(0, 0.1, 0, 0.2, 0.2, 0.03, h, { seg: 14 });
        F.cyl(0, -0.13, 0, 0.2, 0.2, 0.03, h, { seg: 14, bottom: true });
      });
      F.rod([-0.45, 0.5, 0], [0.75, 0.5, 0], 0.05, h, { seg: 8, caps: true });
      kette([[0.7, 0.5, 0], [0.95, 0.72, 0.1], [1.0, 0.5, 0.2]], 0.045);
      F.box(0, 0.1, 0, 0.5, 0.12, 0.3, h);
    });
    // 3: der Kopf aus Schaufeln und Haken
    b.at(2.1, 0, -0.85, -0.3, () => {
      F.box(0, 0.1, 0, 0.6, 0.5, 0.5, c);
      kette([[-0.22, 0.6, 0], [-0.3, 1.3, 0], [0.32, 1.42, 0], [0.24, 0.6, 0]], 0.05);
      b.xf([0, 1.0, 0.1], [0.3, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.12, -0.16], [0.36, 0.12], [0.37, 0.18], [0.3, 0.16]], [h, h, h, c], { seg: 14, bottom: true }));
      rad(0.42, 0.95, 0.05, 0.28, 6, PI / 2);
    });
    // 4: der Rechen
    b.at(-2.35, 0, 0.7, 0.6, () => {
      F.cyl(0, 0.1, 0, 0.18, 0.12, 0.26, h, { seg: 10 });
      kette([[0, 0.3, 0], [0.05, 1.05, 0], [-0.35, 1.3, 0]], 0.05);
      F.rod([-0.35, 1.3, -0.42], [-0.35, 1.3, 0.42], 0.035, c, { seg: 6, caps: true });
      for (let i = -3; i <= 3; i++) F.rod([-0.35, 1.3, i * 0.13], [-0.56, 0.98, i * 0.13], 0.018, c, { seg: 4, caps: true });
      rad(0.12, 0.72, 0.12, 0.26, 6);
    });
    // 5: das Schöpfrad mit Bechern
    b.at(-1.7, 0, -1.15, 0.2, () => {
      for (const k of [-1, 1]) kette([[-0.4, 0.12, k * 0.2], [0, 1.1, k * 0.16], [0.4, 0.12, k * 0.2]], 0.04);
      rad(0, 1.1, 0, 0.62, 8);
      kreis(8, 0.7, (u, v) => F.cyl(u, 1.1 + v - 0.07, 0, 0.055, 0.09, 0.14, h, { seg: 8, bottom: true }));
    });
    // 6: das Sieb an der Wippe
    b.at(0.7, 0, -1.2, -0.15, () => {
      kette([[0, 0.12, 0], [0, 1.5, 0]], 0.055);
      kette([[-0.72, 1.28, 0], [0, 1.5, 0], [0.62, 1.72, 0]], 0.04);
      F.lathe(-0.72, 0, 0, [[0.1, 1.0], [0.24, 1.12], [0.26, 1.24]], h, { seg: 12, bottom: true });
      F.ball(0.62, 1.72, 0, 0.12, c, { ws: 9, hs: 6 });
      rad(0, 0.72, 0.1, 0.24, 6);
    });
    // 7: der niedrige Schlauch, 8: die Spinne, 9: die Schwimmer
    b.at(1.05, 0, 0.55, 0.8, () => {
      kette([[-0.34, 0.12, 0], [-0.24, 0.62, 0], [0.05, 0.86, 0], [0.3, 0.7, 0], [0.42, 0.42, 0]], 0.06);
      rad(-0.02, 0.4, 0.1, 0.25, 6);
    });
    b.at(-1.35, 0, 1.45, 0, () => {
      kreis(5, 0.34, (u, v) => kette([[0, 0.5, 0], [u * 0.7, 0.62, v * 0.7], [u, 0.14, v]], 0.03));
      F.ball(0, 0.52, 0, 0.13, h, { ws: 10, hs: 6 });
      F.cyl(0, 0.6, 0, 0.05, 0.03, 0.18, h, { seg: 8 });
    });
    for (const [x, z] of [[0.95, 1.5], [1.35, 1.35], [1.2, 1.7]]) F.ball(x, 0.25, z, 0.12, c, { ws: 10, hs: 6, sy: 0.85 });
  });
  // jede Maschine spritzt anders
  for (const [p, v, r] of [
    [[0.24, 2.48, 0.54], [0.75, 1.5, -0.25], 0.04], [[3.05, 0.5, 1.75], [-0.5, 1.7, 0.02], 0.045], [[2.0, 1.05, -0.6], [-0.35, 2.3, 0.5], 0.045],
    [[-2.75, 0.98, 1.0], [0.45, 0.3, 0.75], 0.04], [[-1.7, 1.86, -1.15], [0.85, 1.2, 0.4], 0.04], [[-0.02, 1.0, -1.3], [-0.12, 0.1, 0.3], 0.05],
    [[1.33, 0.4, 0.25], [0.35, 0.9, 0.2], 0.05], [[-1.35, 0.78, 1.45], [0.35, 3.0, -0.15], 0.035],
  ]) bogen(b, p, v, wy, r);
  return [wy, 2.75];
}

// Kohlbrunnen: ein geschwungenes Vieleck auf drei Stufen, darin zwei Schalen übereinander. Unten stehen vier Männer, oben halten Löwen die Kugel mit dem Adler.
function* prag(b) {
  const { F } = b;
  // Umriss aus vier Bögen, davor vier gerade Ecken
  const umriss = (r) => {
    const P = [];
    const m = b.lod ? 5 : 12;
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      const d = r * 0.42;
      const rl = r * 0.58;
      for (let j = 0; j <= m; j++) {
        const w = a - 0.92 + 1.84 * j / m;
        P.push([sin(a) * d + sin(w) * rl, cos(a) * d + cos(w) * rl]);
      }
      const e = a + PI / 4;
      P.push([sin(e - 0.16) * r * 0.83, cos(e - 0.16) * r * 0.83], [sin(e + 0.16) * r * 0.83, cos(e + 0.16) * r * 0.83]);
    }
    return P;
  };
  let y = 0.09;
  for (const [r, k] of [[4.2, 0.84], [3.85, 0.92], [3.5, 1]]) {
    platte(b, umriss(r), y, y + 0.13, STONE, { k });
    y += 0.13;
  }
  const wy = y + 0.72;
  const R = 3.05;
  const innen = umriss(R - 0.36);
  platte(b, umriss(R + 0.07), y, y + 0.14, STONE, { holes: [innen], k: 0.9 });
  platte(b, umriss(R - 0.02), y + 0.14, y + 0.64, STONE, { holes: [innen], k: 0.97 });
  platte(b, umriss(R + 0.1), y + 0.64, y + 0.78, STONE, { holes: [innen], k: 1.05 });
  const n = innen.length;
  const ecke = [[0, 0, 1.6], ...umriss(R - 0.355).map(([x, z]) => [x, z, 0])];
  const idx = [];
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
  F.mesh(ecke.flatMap(([x, z]) => [x, y + 0.2, z]), null, idx, STONE, { k: 0.62 });
  b.W.poolNetz(0, wy, 0, ecke, idx, 1.6, SURF, { hit: 1.4, rings: 0.8 });
  yield;
  // Kugeln auf Pfeilern an den Ecken, Fruchtgehänge an den Bögen
  for (let i = 0; i < 4; i++) {
    const e = i * PI / 2 + PI / 4;
    const r = R * 0.81 + 0.02;
    b.at(sin(e) * r, 0, cos(e) * r, e, () => {
      F.box(0, y + 0.02, -0.03, 0.62, 0.78, 0.46, STONE, { k: 1.02 });
      F.box(0, y + 0.78, -0.03, 0.46, 0.13, 0.42, STONE, { k: 1.05 });
      F.cyl(0, y + 0.9, -0.03, 0.12, 0.09, 0.09, STONE, { seg: 10 });
      F.ball(0, y + 1.15, -0.03, 0.2, STONE, { ws: 12, hs: 8 });
      rosette(b, 0, y + 0.4, 0.205, 0.14);
    });
    const a = i * PI / 2;
    const rl = R * 0.58 - 0.02;
    if (!b.lod) for (const da of [-0.5, 0, 0.5]) b.at(sin(a) * R * 0.42 + sin(a + da) * rl, 0, cos(a) * R * 0.42 + cos(a + da) * rl, a + da, () => {
      for (let j = -3; j <= 3; j++) F.ball(j * 0.1, y + 0.42 + 0.014 * j * j, 0.01, 0.055, STONE, { ws: 6, hs: 4, k: 0.95 });
    });
  }
  // Fuß mit den vier Männern
  F.lathe(0, 0, 0, [[0.98, y + 0.2], [0.98, wy + 0.14], [0.84, wy + 0.22], [0.8, wy + 0.32]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, ks: [0.7, 0.95, 1.04, 1] });
  const y1 = wy + 0.32;
  F.lathe(0, 0, 0, [[0.34, y1], [0.3, y1 + 1.2], [0.46, y1 + 1.36]], STONE, { seg: 12, top: false, ks: [0.8, 0.9, 1] });
  for (let i = 0; i < 4; i++) {
    if (i % 2 === 0) yield;
    const a = i * PI / 2 + PI / 4;
    mensch(b, 'stein', sin(a) * 0.52, y1, cos(a) * 0.52, a, 1.4, { hair: LOCKEN, shirt: grau(200), pose: { ar: [0.45, 0.8, -0.2], al: [-0.42, -0.4 - 0.3 * (i % 2), 0.4], fr: [0.12, 0.064, 0.05], fl: [-0.12, 0.064, 0] } }, (bb) => bb.F.lathe(0, 0.42, 0, [[0.26, 0], [0.225, 0.2]], grau(170), { seg: 10, top: false, bottom: true }));
  }
  const y2 = y1 + 1.3;
  const w2 = teller(b, y2, 1.38, 0.44);
  kreis(b.lod ? 8 : 16, 1.35, (x, z, a) => F.ball(x, y2 + 0.33, z, 0.09, STONE, { ws: 7, hs: 4, sy: 1.2, k: 1.03 }));
  yield;
  // zwei Tritonen tragen die obere Schale
  F.lathe(0, 0, 0, [[0.42, y2 + 0.3], [0.4, w2 + 0.1], [0.26, w2 + 0.2], [0.2, w2 + 1.0]], STONE, { seg: 12, ks: [0.8, 1, 1, 0.95] });
  for (const k of [-1, 1]) {
    mensch(b, 'stein', k * 0.3, w2 - 0.12, 0, k * PI / 2, 1.0, { hair: LOCKEN, shirt: grau(200), pose: { ar: [0.35, 0.86, -0.1], al: [-0.35, 0.86, -0.1], fr: [0.14, 0.064, 0.05], fl: [-0.14, 0.064, 0.05] } });
    erz(b, 'stein', () => b.organisch(() => glieder(b, [[k * 0.36, w2 + 0.2, 0.12, 0.13], [k * 0.3, w2 + 0.12, 0.34, 0.11], [k * 0.06, w2 + 0.16, 0.42, 0.08], [k * 0.02, w2 + 0.34, 0.42, 0.05]], grau(190), { ws: 8 })));
  }
  const y3 = w2 + 0.92;
  const w3 = teller(b, y3, 0.78, 0.28);
  yield;
  // die Löwen mit der Kugel
  F.cyl(0, y3 + 0.18, 0, 0.3, 0.26, 0.2, STONE, { seg: 12 });
  erz(b, 'stein', () => b.organisch(() => {
    kreis(4, 0.26, (x, z, a) => b.at(x, w3, z, a, () => {
      F.ball(0, 0.2, -0.02, 0.15, grau(185), { ws: 8, hs: 5, sy: 1.3 });
      F.ball(0, 0.44, 0.06, 0.16, grau(165), { ws: 9, hs: 6 });
      F.ball(0, 0.45, 0.14, 0.11, grau(210), { ws: 8, hs: 5 });
      F.ball(0, 0.41, 0.24, 0.05, grau(215), { ws: 7, hs: 4 });
      for (const k of [-1, 1]) F.ball(k * 0.05, 0.49, 0.235, 0.018, ink, { ws: 5, hs: 3 });
      for (const k of [-1, 1]) F.rod([k * 0.09, 0.3, 0.06], [k * 0.1, 0.04, 0.12], 0.05, grau(190), { seg: 6, caps: true });
    }), PI / 4);
    F.ball(0, w3 + 0.76, 0, 0.27, grau(200), { ws: 14, hs: 9 });
  }));
  figur(b, 'adler', 0, w3 + 0.98, 0, 0, 0.62, 'stein');
  kreis(10, 1.38, (x, z, a) => bogen(b, [x, w2 + 0.05, z], [sin(a) * 0.4, 0.1, cos(a) * 0.4], wy, 0.032), PI / 10);
  kreis(8, 0.78, (x, z, a) => bogen(b, [x, w3 + 0.03, z], [sin(a) * 0.3, 0.1, cos(a) * 0.3], w2, 0.022));
  return [wy, w3 + 1.6];
}

// Friedrich-Karl-Sprudel: acht helle Säulen auf einem hohen runden Mauerring tragen das Kupferdach mit der Inschrift. In der Mitte schaut die steinerne Frau in die Ferne.
function badvilbel(b) {
  const { F } = b;
  const o = { seg: b.lod ? 20 : 48 };
  const wy = 1.0;
  roh(b, () => F.lathe(0, 0, 0, [[3.2, 0.09], [3.2, 0.15], [2.3, 0.16]], PAL.stone, { ...o, top: false, ks: [0.8, 0.95, 0.95] }));
  roh(b, () => F.lathe(0, 0, 0, [[2.4, 0.12], [2.36, 1.02], [2.42, 1.06], [2.42, 1.14], [1.84, 1.14], [1.84, 0.7], [0.02, 0.68]], PAL.concrete, { ...o, top: false, ks: [0.76, 0.95, 1, 1.05, 1, 0.8, 0.7] }));
  b.W.pool(0, wy, 0, 1.85, SURF, { ...o, hit: 0.9 });
  const [y0, y1, r] = [1.14, 3.72, 2.12];
  kreis(8, r, (x, z, a) => {
    F.cyl(x, y0, z, 0.24, 0.24, 0.09, STONE, { seg: 12 });
    F.lathe(x, y0 + 0.09, z, [[0.185, 0], [0.15, y1 - y0 - 0.28], [0.16, y1 - y0 - 0.25], [0.24, y1 - y0 - 0.16]], STONE, { seg: b.lod ? 8 : 14, facet: true, top: false, ks: [0.92, 1, 0.95, 1.05] });
    b.at(x, 0, z, a, () => F.box(0, y1 - 0.08, 0, 0.5, 0.1, 0.5, STONE, { k: 1.05, bottom: true }));
  }, PI / 8);
  // Gebälk mit Inschrift, darüber die flache Kuppel aus Kupfer
  F.lathe(0, 0, 0, [[1.9, y1 + 0.59], [1.9, y1], [2.38, y1], [2.38, y1 + 0.44], [2.52, y1 + 0.5], [2.62, y1 + 0.6]], STONE, { ...o, top: false, ks: [0.72, 0.78, 0.9, 1, 1, 1.05] });
  roh(b, () => {
    dachhaut(b, 'kuppel', () => F.lathe(0, 0, 0, [[2.72, y1 + 0.58], [2.72, y1 + 0.66], [2.0, y1 + 0.92], [1.94, y1 + 0.98], [1.2, y1 + 1.24], [0.03, y1 + 1.38]], DECKE.kupfer, { ...o, bottom: true, ks: [0.8, 0.95, 1, 1.05, 1, 1.05] }));
    if (!b.lod) {
      // Buchstaben der Inschrift als dunkle Striche
      for (let i = 0; i < 58; i++) {
        const a = -1.9 + i * 0.066;
        if (i % 8 === 6) continue;
        b.at(sin(a) * 2.375, 0, cos(a) * 2.375, a, () => F.box(0, y1 + 0.15, 0, 0.035 + 0.02 * (i % 3), 0.14, 0.02, DECKE.anthrazit, { bottom: true }));
      }
    }
  });
  // Geranien zwischen den Säulen auf dem Mauerring
  roh(b, () => kreis(8, 2.14, (x, z, a, i) => {
    b.at(x, 0, z, a, () => {
      for (const k of [-1, 0, 1]) F.ball(k * 0.3, 1.22, 0.02, 0.2, CITY.leaf, { ws: 7, hs: 4, sy: 0.7, k: 0.9 + 0.1 * (k & 1) });
      if (!b.lod) for (let j = 0; j < 6; j++) F.ball(-0.42 + j * 0.17, 1.31 + 0.05 * ((j + i) % 2), 0.1 - 0.12 * (j % 2), 0.075, PAL.red, { ws: 7, hs: 4, laub: false });
    });
  }));
  // die Frau auf ihrem runden Sockel, eine Hand über den Augen
  F.lathe(0, 0, 0, [[0.4, 0.68], [0.4, 1.2], [0.3, 1.28], [0.28, 1.6], [0.36, 1.68]], STONE, { seg: 16, ks: [0.8, 0.95, 1, 1, 1.05] });
  mensch(b, 'stein', 0, 1.68, 0, 0.15, 1.68, { dress: true, hair: { style: 'bun', col: CITY.hair[0] }, pose: { ar: [0.5, 0.45, 0.2], al: [-0.3, -0.93, 0.15], fr: [0.1, 0.064, 0], fl: [-0.1, 0.064, 0] } }, (bb, P) => {
    bb.F.lathe(0, 0.02, 0, [[0.25, 0], [0.24, 0.36]], grau(225), { seg: 12, top: false, bottom: true });
    const h = P.hands[0];
    bb.F.rod(h, [P.head[0] + 0.12, P.head[1] + 0.12, P.head[2] + 0.24], 0.06, grau(210), { seg: 7, caps: true });
  });
  kreis(4, 0.42, (x, z, a) => {
    erz(b, 'dunkel', () => F.rod([x * 0.9, 1.12, z * 0.9], [x * 1.35, 1.16, z * 1.35], 0.035, grau(120), { seg: 7, caps: true }));
    bogen(b, [x * 1.38, 1.16, z * 1.38], [sin(a) * 1.3, 1.1, cos(a) * 1.3], wy, 0.035);
  }, PI / 4);
  return [wy, y1 + 1.4];
}

// Fontäne im Lake Eola: eine grüne Glaskuppel wie eine Untertasse steht auf kurzen Stützen im See. Rundherum steigen hohe Strahlen auf.
function orlando(b, pass, rnd) {
  const { F } = b;
  const o = { seg: b.lod ? 22 : 56 };
  const wy = 0.28;
  F.lathe(0, 0, 0, [[4.0, 0.09], [4.0, 0.3], [3.94, 0.34], [3.76, 0.34], [3.74, 0.14], [0.02, 0.12]], STONE, { ...o, top: false, ks: [0.8, 0.95, 1.05, 1, 0.8, 0.6] });
  b.W.pool(0, wy, 0, 3.75, SURF, { ...o, hit: 3.1 });
  roh(b, () => {
    // helle Stützen unter der Kuppel, dahinter dunkel
    F.cyl(0, 0.12, 0, 2.2, 2.2, 0.66, DECKE.anthrazit, { seg: b.lod ? 14 : 32 });
    kreis(b.lod ? 12 : 30, 2.44, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 0.12, 0, 0.17, 0.66, 0.22, CITY.sand)));
    F.lathe(0, 0, 0, [[2.0, 0.76], [2.68, 0.76], [2.72, 0.86], [2.64, 0.92]], PAL.patina, { ...o, top: false, ks: [0.6, 0.75, 1, 1.05] });
    // die Kuppel aus grünen Feldern
    const prof = [[2.64, 0.91], [2.5, 1.17], [2.18, 1.42], [1.7, 1.63], [1.16, 1.75]];
    const m = b.lod ? 16 : 32;
    for (let j = 1; j < prof.length; j++) for (let i = 0; i < m; i++) {
      const p = ([r, y], q) => [sin(q * TAU / m) * r, y, cos(q * TAU / m) * r];
      F.quad(p(prof[j - 1], i), p(prof[j - 1], i + 1), p(prof[j], i + 1), p(prof[j], i), PAL.patina, { k: 0.88 + 0.08 * ((i * 3 + j * 2) % 4) });
    }
    if (!b.lod) kreis(16, 1, (x, z) => { for (let j = 1; j < prof.length; j++) F.rod([x * prof[j - 1][0], prof[j - 1][1] + 0.01, z * prof[j - 1][0]], [x * prof[j][0], prof[j][1] + 0.01, z * prof[j][0]], 0.022, PAL.frame, { seg: 4 }); });
    // die obere Trommel mit überstehendem Rand
    F.lathe(0, 0, 0, [[1.18, 1.72], [1.08, 1.8], [1.08, 2.2], [1.24, 2.26], [1.24, 2.34], [1.1, 2.34], [1.08, 2.26], [0.02, 2.24]], PAL.patina, { ...o, top: false, ks: [0.8, 0.85, 0.95, 1.05, 1.1, 1.05, 0.8, 0.75] });
  });
  b.W.pool(0, 2.3, 0, 1.09, SURF, { ...o, hit: 0.5 });
  // Wasser rinnt von der Trommel auf die Kuppel und von dort in den See
  kreis(b.lod ? 10 : 24, 1.24, (x, z, a) => faden(b, [x, 2.34, z], [sin(a) * 0.5, 0.05, cos(a) * 0.5], 1.66, 0.045));
  kreis(b.lod ? 12 : 30, 2.7, (x, z, a) => faden(b, [x, 0.9, z], [sin(a) * 0.3, 0.05, cos(a) * 0.3], wy, 0.035), 0.05);
  // oben ein Bündel, rundum hohe Strahlen
  duese(b, 0, 0, 2.3, 1.7, rnd, 0.1);
  kreis(8, 0.55, (x, z, a) => bogen(b, [x, 2.34, z], [sin(a) * 0.25, 4.0, cos(a) * 0.25], 2.3, 0.05));
  kreis(b.lod ? 6 : 12, 3.3, (x, z) => duese(b, x, z, wy, 2.3, rnd, 0.06), PI / 12);
  return [wy, 4.2];
}

// Seepferd aus grüner Bronze: aufgerichtete Brust, Pferdekopf, hinten der Fischschwanz. Speit in Blickrichtung +z.
function seepferd(b, x, y, z, ry, s) {
  roh(b, () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const c = PAL.patina;
    glieder(b, [[0, 0.1, 0.1, 0.24], [0, 0.42, 0.2, 0.27], [0, 0.78, 0.16, 0.2], [0, 1.08, 0.24, 0.15]], c, { ws: 8 });
    glieder(b, [[0, 1.12, 0.28, 0.15], [0, 1.18, 0.5, 0.1], [0, 1.22, 0.64, 0.085]], c, { ws: 7 });
    glieder(b, [[0, 0.12, 0.0, 0.25], [0, 0.18, -0.4, 0.2], [0, 0.1, -0.76, 0.15], [0, 0.26, -1.04, 0.1], [0, 0.52, -1.14, 0.06]], c, { ws: 7 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.13, 0.6, -1.18, 0.15, c, { ws: 7, hs: 4, sy: 0.5, sz: 0.4, k: 1.1 });
      F.rod([k * 0.07, 1.22, 0.2], [k * 0.09, 1.38, 0.16], 0.045, c, { seg: 5, r1: 0.01 });
      F.ball(k * 0.105, 1.2, 0.36, 0.03, ink, { ws: 6, hs: 4 });
      F.rod([k * 0.18, 0.5, 0.3], [k * 0.26, 0.6, 0.66], 0.09, c, { seg: 7, r1: 0.06, caps: true });
      F.rod([k * 0.26, 0.6, 0.66], [k * 0.26, 0.32, 0.8], 0.06, c, { seg: 7, r1: 0.05, caps: true });
      F.ball(k * 0.3, 0.3, -0.05, 0.22, c, { ws: 8, hs: 4, sx: 0.3, sz: 1.2, k: 1.12 });
    }
    // gezackte Mähne
    for (let i = 0; i < 7; i++) F.ball(0, 1.3 - 0.17 * i, 0.1 - 0.05 * i, 0.12, c, { ws: 6, hs: 4, sx: 0.35, k: 0.82 + 0.14 * (i % 2) });
  })));
}

// Buckingham-Brunnen: weites Becken mit runden Buchten, darin drei Marmorbecken übereinander wie eine Torte. Pfeiler mit kleinen Strahlen stehen am Rand, vier grüne Seepferde speien.
function chicago(b, pass, rnd) {
  const { F } = b;
  const o = { seg: b.lod ? 20 : 52 };
  const wy = 0.42;
  passbecken(b, 4, 1.75, 2.4, 0.09, wy, { t: 0.24, hit: 2.6 });
  const stufe = [[2.1, 0.12, 1.12, 12], [1.42, 1.0, 1.86, 8], [0.84, 1.75, 2.62, 0]];
  stufe.forEach(([r, y0, y1, n], j) => {
    F.lathe(0, 0, 0, [[r - 0.04, y0], [r - 0.04, y0 + 0.16], [r - 0.12, y0 + 0.2], [r - 0.12, y1 - 0.2], [r + 0.02, y1 - 0.12], [r + 0.04, y1], [r - 0.14, y1], [r - 0.16, y1 - 0.1], [0.02, y1 - 0.12]], STONE, { ...o, top: false, ks: [0.75, 0.88, 0.9, 0.96, 1, 1.06, 1, 0.8, 0.7] });
    const w = y1 - 0.04;
    b.W.pool(0, w, 0, r - 0.145, SURF, { ...o, hit: j < 2 ? stufe[j + 1][0] + 0.2 : 0.3 });
    // Reliefs an der Wand, Wasserschleier vom Rand
    if (!b.lod && n) kreis(n, r - 0.12, (x, z, a) => b.at(x, 0, z, a, () => rosette(b, 0, y0 + 0.4, 0.01, 0.13)));
    const unten = j ? stufe[j - 1][2] - 0.04 : wy;
    const m = b.lod ? [12, 9, 7][j] : [32, 22, 15][j];
    kreis(m, r + 0.04, (x, z, a) => faden(b, [x, y1 + 0.02, z], [sin(a) * 0.34, 0.05, cos(a) * 0.34], unten, 0.05), 0.04);
    if (n) kreis(n, r - 0.03, (x, z, a) => b.at(x, 0, z, a, () => {
      // Pfeiler mit Urne, daraus ein kleiner Strahl
      F.frust(0, y0, 0.05, 0.36, 0.3, 0.3, 0.26, y1 - y0 + 0.1, STONE, { k: 1.03 });
      F.box(0, y1 + 0.1, 0.05, 0.4, 0.08, 0.34, STONE, { k: 1.08, bottom: true });
      F.cyl(0, y1 + 0.18, 0.05, 0.1, 0.14, 0.12, STONE, { seg: 9 });
      b.W.jet([0, y1 + 0.28, 0.05], [0, 2.4, 0.1], y1 + 0.2, 0.035, SURF, { n: b.lod ? 4 : 8, seg: b.lod ? 3 : 5 });
    }), PI / n);
  });
  // die hohe Fontäne und ihr Kranz
  duese(b, 0, 0, 2.58, 5.2, rnd, 0.13);
  kreis(8, 0.4, (x, z, a) => bogen(b, [x, 2.62, z], [sin(a) * 0.18, 4.6, cos(a) * 0.18], 2.58, 0.05));
  // vier Seepferde in den Buchten schauen zur Mitte
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.3;
    const r = 3.15;
    seepferd(b, sin(a) * r, 0.24, cos(a) * r, a + PI - 0.75, 0.92);
    const h = a + PI - 0.75;
    const [px, pz] = [sin(a) * r + sin(h) * 0.68, cos(a) * r + cos(h) * 0.68];
    // der Bogen landet im untersten Marmorbecken
    const [zx, zz] = [sin(a - 0.28) * 1.7, cos(a - 0.28) * 1.7];
    const T = 0.92;
    bogen(b, [px, 1.38, pz], [(zx - px) / T, 4.2, (zz - pz) / T], 1.08, 0.045);
  }
  return [wy, 7.8];
}

export const ORIGINALE7 = {
  Bochum: bochum, Stade: stade, Schweinfurt: schweinfurt, Dortmund: dortmund, Eisenach: eisenach, Fritzlar: fritzlar, Essen: essen,
  Ludwigshafen: ludwigshafen, Trier: trier, Valencia: valencia, Kopenhagen: kopenhagen, Berlin: berlin,
  Mainz: mainz, 'München': muenchen, Houston: houston, Wiesbaden: wiesbaden,
  'Brüssel': bruessel, Warschau: warschau, 'Reutte (Österreich)': reutte, Lahnstein: lahnstein, Basel: basel, Prag: prag,
  'Bad Vilbel': badvilbel, Orlando: orlando, Chicago: chicago,
};
