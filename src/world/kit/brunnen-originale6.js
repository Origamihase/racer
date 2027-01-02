// Brunnen nach Fotos der Originale, Teil 6 (Issue 538). Quellen in plan/BRUNNEN.md.
import { CITY, PAL, mix } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, JET, statueRecol, figureAt } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { placeFigure } from './brunnenfiguren.js';
import { plushFigure } from './plueschfigur.js';
import { grau, roh, erz, stufen, wanne, seiten, ecken, pfeiler, relief, passbecken, teller, dachhaut } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold, wood, woodDark, ink } = CITY;
const paar = [-1, 1];
const vieleck = (n) => ({ seg: n, facet: true, a0: PI / n, a1: PI / n + TAU });

/** fn ganz in einer Farbe bauen, etwa in schwarzem Gusseisen. Hell und dunkel bringt grau() wie bei erz(). */
function guss(b, farbe, fn) {
  const rc = b.recol;
  b.recol = statueRecol('stein', farbe);
  fn();
  b.recol = rc;
}
/** Figur in eigener Haltung, h Meter hoch (o wie bei plushFigure). Ihre Farbe bringt erz() oder guss(). */
function mensch(b, x, y, z, a, h, o, mehr) {
  b.xf([x, y, z], [0, a, 0], h / 1.62, () => plushFigure(b, { skin: CITY.skin[0], hair: { style: 'short', col: CITY.hair[0] }, lean: true, ...o, extra: mehr }));
}
/** Dünner Wasserfaden ohne eigenen Spritzer, wo sehr viele nebeneinander fallen. */
const faden = (b, p, v, wy, r) => b.W.jet(p, v, wy, r, JET, { n: b.lod ? 4 : 7, seg: b.lod ? 3 : 4, ph: p[0] * 2 + p[2] });
/** Kleine Maske im Ortsstein an einer Wand (Blick +z). */
function maske(b, y, z, s) {
  const { F } = b;
  F.ball(0, y, z, 0.2 * s, STONE, { ws: 9, hs: 5, sz: 0.4, k: 0.88 });
  F.ball(0, y - 0.01 * s, z + 0.05 * s, 0.13 * s, STONE, { ws: 8, hs: 5, sy: 1.15, sz: 0.7, k: 1.08 });
  if (b.lod) return;
  for (const k of paar) F.ball(k * 0.05 * s, y + 0.04 * s, z + 0.14 * s, 0.02 * s, ink, { ws: 5, hs: 3 });
  F.ball(0, y - 0.07 * s, z + 0.13 * s, 0.03 * s, ink, { ws: 6, hs: 3 });
}
/** Kantiger Felsbrocken. */
const brocken = (b, x, y, z, r, col, o = {}) => b.F.ball(x, y, z, r, col, { ws: 7, hs: 4, facet: true, sy: 0.72, laub: false, ...o });
/** Stäbe Ende an Ende durch die Punkte pts. */
const zug = (b, pts, r, col, o = {}) => pts.slice(1).forEach((p, i) => b.F.rod(pts[i], p, r, col, { seg: b.lod ? 4 : 6, ...o }));

/** Pferd, etwa 1,3 m hoch bei s = 1, Kopf nach +x. steigt: auf den Hinterbeinen, sonst mit tief gestrecktem Hals. */
function ross(b, x, y, z, a, s, steigt, reiter) {
  b.xf([x, y, z], [0, a, 0], s, () => {
    b.organisch(() => {
      const { F } = b;
      const C = grau(178);
      const seg = b.lod ? 5 : 8;
      const o = { ws: b.lod ? 6 : 10, hs: b.lod ? 4 : 6 };
      const glied = (p, w) => p.forEach((q, i) => {
        F.ball(...q, w[i], C, { ws: seg, hs: 4 });
        if (i) F.rod(p[i - 1], q, w[i - 1], C, { r1: w[i], seg });
      });
      if (steigt) {
        glied([[-0.2, 0.62, 0], [0.12, 1.06, 0]], [0.21, 0.22]);
        glied([[0.14, 1.12, 0], [0.24, 1.52, 0], [0.5, 1.4, 0]], [0.17, 0.095, 0.06]);
        for (const k of paar) {
          glied([[-0.22, 0.56, k * 0.1], [-0.36, 0.3, k * 0.11], [-0.2, 0.05, k * 0.11]], [0.13, 0.065, 0.05]);
          glied([[0.18, 0.98, k * 0.1], [0.5, 1.02 + k * 0.06, k * 0.11], [0.46, 0.78 + k * 0.06, k * 0.11]], [0.09, 0.055, 0.042]);
          F.cyl(0.21, 1.58, k * 0.05, 0.03, 0.006, 0.12, C, { seg: 5 });
        }
        glied([[-0.34, 0.6, 0], [-0.56, 0.42, 0], [-0.56, 0.02, 0]], [0.06, 0.075, 0.03]);
        for (let i = 0; i < 4; i++) F.ball(0.03 + i * 0.045, 1.2 + i * 0.12, 0, 0.075, grau(130), { ws: 6, hs: 4, sz: 0.5 });
      } else {
        glied([[-0.32, 0.78, 0], [0, 0.75, 0], [0.32, 0.8, 0]], [0.2, 0.19, 0.2]);
        glied([[0.42, 0.86, 0], [0.86, 0.84, 0], [1.16, 0.66, 0]], [0.15, 0.09, 0.055]);
        for (const k of paar) {
          for (const [h, v] of [[-0.36, k * 0.05], [0.32, k * -0.06]]) glied([[h, 0.68, k * 0.1], [h + v, 0.36, k * 0.1], [h + v * 1.6, 0.05, k * 0.1]], [0.1, 0.055, 0.045]);
          F.cyl(0.84, 0.9, k * 0.05, 0.03, 0.006, 0.12, C, { seg: 5 });
        }
        glied([[-0.5, 0.82, 0], [-0.6, 0.56, 0], [-0.58, 0.26, 0]], [0.05, 0.065, 0.025]);
        for (let i = 0; i < 4; i++) F.ball(0.42 + i * 0.12, 0.99 - i * 0.02, 0, 0.07, grau(130), { ws: 6, hs: 4, sz: 0.5 });
      }
      F.ball(...(steigt ? [0.27, 1.5, 0] : [0.92, 0.81, 0]), 0.09, C, o);
    });
    reiter();
  });
}

// Neustädter Brunnen: Brunnenkasten von 1599 auf zwei Stufen, darüber Hermen, Rundbögen, Fries und eine offene Krone.
function herford(b) {
  const { F } = b;
  const e = vieleck(6);
  stufen(b, 0, [2.34, 1.96], 0.14);
  const wy = 1.08;
  F.lathe(0, 0.37, 0, [[1.6, 0], [1.6, 0.12], [1.5, 0.18], [1.5, 0.72], [1.62, 0.8], [1.64, 0.94], [1.28, 0.94], [1.28, 0.5], [0.02, 0.5]], STONE, { ...e, top: false, ks: [0.76, 0.84, 0.9, 0.96, 1, 1.06, 1, 0.8, 0.7] });
  b.W.pool(0, wy, 0, 1.27, SURF, { seg: 6, a0: PI / 6 });
  if (!b.lod) seiten(b, 6, 1.5, (i, w) => F.box(0, 0.62, 0.01, w * 0.72, 0.4, 0.05, STONE, { k: 1.06, bottom: true }));
  ecken(b, 6, 1.43, () => {
    F.box(0, 1.31, 0, 0.27, 0.17, 0.27, STONE, { k: 0.94 });
    F.frust(0, 1.48, 0, 0.15, 0.15, 0.23, 0.21, 0.84, STONE);
    F.ball(0, 2.38, 0, 0.17, STONE, { ws: 8, hs: 5, sy: 0.7 });
    F.ball(0, 2.58, 0.03, 0.12, STONE, { ws: 8, hs: 5, k: 1.06 });
    if (!b.lod) F.ball(0, 2.49, 0.1, 0.075, STONE, { ws: 6, hs: 4, sy: 1.5, k: 0.86 });
    F.box(0, 2.7, 0, 0.31, 0.1, 0.31, STONE, { bottom: true });
  });
  seiten(b, 6, 1.45, (i, w) => {
    const p = [[-w / 2, 2.2], [-0.55, 2.2]];
    for (let j = 1; j < 9; j++) p.push([-0.55 * cos(j * PI / 9), 2.2 + 0.45 * sin(j * PI / 9)]);
    F.extrude([...p, [0.55, 2.2], [w / 2, 2.2], [w / 2, 2.8], [-w / 2, 2.8]], -0.07, 0.07, STONE);
  });
  F.lathe(0, 2.8, 0, [[1.22, 0], [1.58, 0], [1.58, 0.09], [1.48, 0.14], [1.48, 0.46], [1.6, 0.52], [1.72, 0.62], [1.72, 0.7], [1.2, 0.7], [1.22, 0]], STONE, { ...e, top: false, ks: [0.7, 0.78, 0.9, 0.96, 1, 0.95, 1, 1.06, 1, 0.7] });
  seiten(b, 6, 1.48, (i, w) => relief(b, 2.96, w * 0.78, 0.28, STONE, i));
  // Rippen der Krone mit Steinkugeln
  kreis(6, 1, (x, z, a) => b.at(0, 0, 0, a, () => {
    const p = [];
    for (let i = 0; i <= 6; i++) p.push([0, 3.46 + 1.08 * sin(i * 0.25), 0.1 + 1.38 * cos(i * 0.25)]);
    zug(b, p, 0.09, STONE);
    for (const i of b.lod ? [2] : [0, 1, 2, 3, 4]) F.ball(0, p[i][1] + 0.13, p[i][2] + 0.04, 0.095, STONE, { ws: 7, hs: 4 });
  }), PI / 6);
  F.lathe(0, 4.36, 0, [[0.03, -0.12], [0.2, 0], [0.24, 0.16], [0.14, 0.26], [0.2, 0.4], [0.1, 0.5], [0.17, 0.56]], STONE, { seg: 10, bottom: true, ks: [0.7, 0.8, 1, 0.9, 1, 0.9, 1.04] });
  figureAt(b, 0, 4.92, 0, 0, 0.72);
  return [wy, 5.75];
}

// Brunnenhäuschen von 1879: blau-weißes Holz, vier spitze Giebel mit Spruchtafeln, darin die schwarze Pumpe.
function friedrichstadt(b) {
  const { F } = b;
  const blau = PAL.signBlue;
  const hell = mix(blau, CITY.ivory, 0.58);
  F.box(0, 0.09, 0, 3.1, 0.13, 3.1, STONE, { k: 0.9 });
  F.box(0, 0.22, 0, 2.76, 0.1, 2.76, STONE);
  const y = 0.32;
  const w = 1.14;
  roh(b, () => {
    for (const x of paar) for (const z of paar) {
      F.box(x * w, y, z * w, 0.3, 0.52, 0.3, blau);
      F.cyl(x * w, y + 0.52, z * w, 0.1, 0.1, 1.3, hell, { seg: 10 });
      if (!b.lod) {
        const p = [];
        for (let i = 0; i <= 12; i++) p.push([x * w + sin(i * 0.8) * 0.1, y + 0.54 + i * 0.105, z * w + cos(i * 0.8) * 0.1]);
        zug(b, p, 0.028, CITY.ivory, { seg: 4 });
      }
      F.frust(x * w, y + 1.82, z * w, 0.2, 0.2, 0.32, 0.32, 0.22, blau, { bottom: true });
    }
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      const o = 0.56;
      const h = w - 0.13;
      const wand = [[-h, y], [-o, y], [-o, 1.42], [-0.44, 1.75], [-0.24, 2.02], [0, 2.18], [0.24, 2.02], [0.44, 1.75], [o, 1.42], [o, y], [h, y], [h, 2.36], [-h, 2.36]];
      F.extrude(wand, w - 0.06, w + 0.02, hell);
      zug(b, wand.slice(1, 10).map(([px, py]) => [px, py, w + 0.03]), 0.034, CITY.ivory);
      for (const k of paar) for (const py of [y + 0.06, 1.2, 2.1]) F.box(k * 0.79, py, w + 0.03, 0.36, 0.05, 0.03, CITY.ivory, { bottom: true });
      // Giebel mit Tafel und Ortgang
      F.extrude([[-1.16, 2.34], [1.16, 2.34], [0, 3.52]], w - 0.02, w + 0.06, hell);
      F.box(0, 2.48, w + 0.08, 1.12, 0.32, 0.05, ink, { bottom: true });
      if (!b.lod) for (const j of [0, 1]) F.box(0, 2.56 + j * 0.11, w + 0.11, 0.9 - j * 0.12, 0.035, 0.02, gold, { bottom: true });
      zug(b, [[-1.3, 2.26, w + 0.15], [0, 3.6, w + 0.15], [1.3, 2.26, w + 0.15]], 0.05, CITY.ivory);
      F.rod([0, 3.56, w + 0.12], [0, 4.0, w + 0.12], 0.035, blau, { r1: 0.012 });
      F.ball(0, 3.74, w + 0.12, 0.065, blau, { ws: 7, hs: 4 });
      for (const k of paar) {
        const p = [[0, 3.6, w + 0.18], [k * 1.32, 2.24, w + 0.18], [k * 1.32, 2.24, 1.32], [0, 3.6, 0]];
        dachhaut(b, PAL.marine, () => F.poly(k > 0 ? p : p.reverse(), PAL.marine, { beide: true }));
      }
    });
    dachhaut(b, PAL.marine, () => F.frust(0, 3.25, 0, 0.98, 0.98, 0.07, 0.07, 1.95, PAL.marine));
    F.cyl(0, 5.1, 0, 0.03, 0.012, 0.5, blau, { seg: 6 });
    F.ball(0, 5.24, 0, 0.09, gold, { ws: 8, hs: 5 });
    // Pumpe
    F.cyl(0, y, 0, 0.2, 0.17, 0.16, ink, { seg: 10 });
    F.cyl(0, y + 0.16, 0, 0.115, 0.1, 1.05, ink, { seg: 10 });
    F.ball(0, y + 1.24, 0, 0.14, ink, { ws: 9, hs: 5 });
    F.rod([0, y + 0.82, 0.05], [0, y + 0.76, 0.42], 0.048, ink);
    F.rod([0, y + 0.76, 0.42], [0, y + 0.62, 0.44], 0.048, ink);
  });
  roh(b, () => placeFigure(b, 'schwengel', 0, 0.62, 0, 0, 0.98));
  return [0.33, 5.5];
}

// Ziehbrunnen von 1754: Gehäuse aus Bruchstein, vorn ein Rundbogen mit Gitter, dahinter die hölzerne Haspel.
function traben(b) {
  const { F } = b;
  const y0 = 0.95;
  const r = 0.82;
  const ys = 1.52;
  const loch = [[-r, y0], [r, y0]];
  for (let i = 0; i <= 10; i++) loch.push([r * cos(i * PI / 10), ys + r * sin(i * PI / 10)]);
  F.extrude([[-1.62, 0.09], [1.62, 0.09], [1.62, 2.72], [-1.62, 2.72]], 0.28, 0.68, STONE, { holes: [loch] });
  for (const k of paar) F.box(k * 1.42, 0.09, -0.4, 0.4, 2.63, 1.36, STONE, { k: 0.94 });
  F.box(0, 0.09, -0.98, 2.44, 2.63, 0.24, STONE, { k: 0.72 });
  F.box(0, 0.09, -0.3, 2.44, 0.5, 1.1, STONE, { k: 0.6 });
  // Bruchsteine, dazu die Keilsteine des Bogens
  const ton = [mix(STONE, woodDark, 0.4), mix(STONE, woodDark, 0.14), mix(STONE, CITY.ivory, 0.25), mix(STONE, ink, 0.22)];
  if (!b.lod) for (let j = 0; j < 10; j++) {
    const y = 0.12 + j * 0.258;
    for (let i = 0; i < 8; i++) {
      const x = -1.46 + i * 0.42 + (j % 2) * 0.17 - 0.05 * ((i * 3 + j) % 3);
      const bw = 0.3 + 0.05 * ((i + j) % 3);
      if (Math.abs(x) + bw / 2 > 1.6 || Math.hypot(x, Math.max(0, y + 0.12 - ys)) < r + 0.42 && y > y0 - 0.3) continue;
      F.box(x, y, 0.68, bw, 0.21, 0.05 + 0.02 * ((i + 2 * j) % 3), ton[(i * 5 + j * 3) % 4], { bottom: true });
    }
  }
  const n = b.lod ? 7 : 13;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * PI / n - PI / 2;
    b.xf([sin(a) * (r + 0.17), ys + cos(a) * (r + 0.17), 0.69], [0, 0, -a], 1, () => F.box(0, -0.18, 0, (PI * r) / n - 0.015, 0.36, 0.12, ton[i % 4], { bottom: true }));
  }
  for (const k of paar) for (const y of [0.98, 1.25]) F.box(k * (r + 0.19), y, 0.69, 0.35, 0.24, 0.12, ton[y > 1 ? 0 : 2], { bottom: true });
  F.box(0, 0.81, 0.74, 2.34, 0.17, 0.5, STONE, { k: 1.08, bottom: true });
  // Haspel mit Speichenkreuz
  roh(b, () => {
    F.rod([-1.2, 1.78, -0.25], [1.2, 1.78, -0.25], 0.1, wood, { seg: 9 });
    for (let i = 0; i < 4; i++) F.rod([0.42, 1.78, -0.25], [0.42, 1.78 + 0.5 * sin(i * PI / 2 + 0.5), -0.25 + 0.5 * cos(i * PI / 2 + 0.5)], 0.035, woodDark);
    F.rod([-0.28, 1.72, -0.16], [-0.28, 1.5, -0.16], 0.02, CITY.sandDark);
    // hinter den Stäben der Eimer am Seil, hell genug für den Schatten des Gehäuses
    F.lathe(-0.28, 1.04, -0.16, [[0.17, 0], [0.22, 0.32], [0.18, 0.32], [0.16, 0.06]], wood, { seg: 12, bottom: true, ks: [0.9, 1.1, 1, 0.7] });
    for (const y of [1.1, 1.3]) F.torus(-0.28, y, -0.16, 0.17 + (y - 1.04) * 0.16, 0.016, IRON);
    b.xf([-0.28, 1.36, -0.16], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.2, 0.014, IRON, { a0: PI / 2, a1: 1.5 * PI }));
    for (let i = -2; i <= 2; i++) F.rod([i * 0.27, y0, 0.44], [i * 0.27, ys + Math.sqrt(r * r - (i * 0.27) ** 2), 0.44], 0.022, IRON);
    for (const y of [1.2, 1.62, 2.0]) {
      const x = y < ys ? r : Math.sqrt(r * r - (y - ys) ** 2);
      F.rod([-x, y, 0.47], [x, y, 0.47], 0.02, IRON);
    }
    // Schieferdach und das helle Lamm darüber
    F.box(0, 2.72, -0.2, 3.5, 0.08, 1.98, DECKE.schiefer, { bottom: true });
    dachhaut(b, DECKE.schiefer, () => F.frust(0, 2.8, -0.2, 3.36, 1.86, 3.1, 0.7, 0.2, DECKE.schiefer));
    b.at(0, 2.96, 0.32, 0, () => {
      F.box(0, 0, 0, 0.52, 0.44, 0.12, PAL.chalk);
      F.ball(-0.03, 0.2, 0.08, 0.12, PAL.chalk, { ws: 8, hs: 5, sx: 1.25, k: 1.05 });
      F.ball(0.13, 0.29, 0.09, 0.062, PAL.chalk, { ws: 7, hs: 4 });
      if (!b.lod) for (const x of [-0.12, 0.05]) F.box(x, 0.05, 0.09, 0.03, 0.1, 0.05, PAL.chalk);
    });
  });
  return [0.6, 3.4, true];
}

// Heinzelmännchenbrunnen: Freitreppe von zwei Seiten, oben die Schneidersfrau mit Laterne, vorn Hähne über zwei Becken.
function koeln(b) {
  const { F } = b;
  const oben = 2.12;
  // Treppe und Podest
  F.box(0, 0.09, -0.62, 1.36, oben - 0.09, 1.1, STONE);
  F.box(0, oben, -0.62, 1.46, 0.1, 1.2, STONE, { k: 1.06, bottom: true });
  for (const k of paar) {
    for (let i = 0; i < 7; i++) {
      const h = oben - 0.2 - i * 0.27;
      F.box(k * (0.83 + i * 0.3), 0.09, -0.62, 0.3, h, 1.0, STONE, { k: 0.95 + 0.05 * (i % 2) });
    }
    roh(b, () => {
      const p = (i, y) => [k * (0.72 + i * 0.3), oben + 0.02 - i * 0.27 + y, -0.13];
      F.rod(p(0, 0.72), p(6.6, 0.72), 0.032, IRON);
      if (!b.lod) for (let i = 0; i <= 6; i++) F.rod(p(i, -0.1), p(i, 0.72), 0.018, IRON);
    });
    // Mauer mit Reliefs, am Ende ein Pfeiler mit Figur
    b.at(k * 2.66, 0, 0.62, k * 0.34, () => {
      F.box(0, 0.09, 0, 1.9, 0.2, 0.44, STONE, { k: 0.86 });
      F.box(0, 0.29, 0, 1.84, 0.62, 0.32, STONE);
      F.box(0, 0.91, 0, 1.94, 0.1, 0.44, STONE, { k: 1.06, bottom: true });
      for (const j of paar) b.at(j * 0.45, 0, 0.16, 0, () => relief(b, 0.34, 0.8, 0.5, STONE, j + k + 2));
      F.box(k * 0.98, 0.09, 0, 0.46, 1.08, 0.5, STONE);
      F.box(k * 0.98, 1.17, 0, 0.56, 0.1, 0.6, STONE, { k: 1.05, bottom: true });
      figureAt(b, k * 0.98, 1.27, 0, -k * 0.2, 0.78);
    });
  }
  // Pfeiler mit den Hähnen, davor die hohe und die tiefe Schale
  const wy = 0.52;
  wanne(b, 2.05, 0.09, wy, { n: 8, z: 1.75, t: 0.26 });
  F.box(0, 0.09, 0.32, 1.62, 1.9, 0.8, STONE, { k: 0.97 });
  F.box(0, 1.99, 0.32, 1.76, 0.12, 0.92, STONE, { k: 1.06, bottom: true });
  F.extrude([[-0.62, 1.32], [0.62, 1.32], [0.62, 1.52], [0.36, 1.82], [0, 1.96], [-0.36, 1.82], [-0.62, 1.52]], 0.7, 0.77, STONE, { k: 0.8 });
  const w2 = 1.16;
  F.lathe(0, 0, 1.02, [[0.42, 0.3], [0.42, 0.66], [0.86, 0.92], [0.94, 1.02], [0.94, 1.24], [0.74, 1.24], [0.7, 1.0], [0.05, 0.98]], STONE, { ...vieleck(8), top: false, ks: [0.7, 0.8, 0.92, 1, 1.05, 1, 0.8, 0.7] });
  b.W.pool(0, w2, 1.02, 0.73, SURF, { seg: 8, a0: PI / 8 });
  erz(b, 'dunkel', () => {
    for (const x of [-0.36, 0, 0.36]) {
      F.ball(x, 1.62, 0.8, 0.09, grau(150), { ws: 8, hs: 5 });
      F.rod([x, 1.6, 0.84], [x, 1.54, 1.04], 0.03, grau(120));
    }
  });
  for (const x of [-0.36, 0, 0.36]) bogen(b, [x, 1.52, 1.06], [x * 0.2, 0, 0.35], w2, 0.022);
  for (const a of [-0.79, 0, 0.79]) bogen(b, [sin(a) * 0.97, 1.23, 1.02 + cos(a) * 0.97], [sin(a) * 0.34, 0.03, cos(a) * 0.34], wy, 0.026);
  F.box(0, oben + 0.1, -0.5, 0.66, 0.42, 0.62, STONE, { k: 0.96 });
  F.box(0, oben + 0.52, -0.5, 0.78, 0.1, 0.74, STONE, { k: 1.06, bottom: true });
  // Schneidersfrau mit Laterne, Baldachin aus Eisen, purzelnde Heinzelmännchen
  erz(b, 'stein', () => mensch(b, 0, oben + 0.62, -0.5, 0, 1.36, { dress: true, hair: { style: 'bun', col: CITY.hair[0] }, pose: { ar: [0.7, 0.18, 0.68], al: [-0.5, -0.7, 0.3], fr: [0.1, 0.064, 0.01], fl: [-0.1, 0.064, 0.01] } }, (bb, P) => {
    const [x, y, z] = P.hands[0];
    bb.F.lathe(0, 0.02, 0, [[0.3, 0], [0.22, 0.5]], grau(255), { seg: 12, top: false, bottom: true });
    bb.F.box(x, y - 0.34, z, 0.15, 0.24, 0.15, grau(110), { bottom: true });
    bb.F.frust(x, y - 0.1, z, 0.2, 0.2, 0.04, 0.04, 0.12, grau(110), { bottom: true });
  }));
  roh(b, () => {
    for (const k of paar) {
      F.rod([k * 0.62, oben + 0.1, -1.08], [k * 0.62, 4.35, -1.08], 0.04, IRON);
      zug(b, [[k * 0.62, 4.35, -1.08], [k * 0.5, 4.72, -1.02], [k * 0.22, 4.96, -0.96], [0, 5.28, -0.92]], 0.035, IRON);
      if (!b.lod) for (const y of [3.05, 3.55, 4.05]) b.xf([k * 0.45, y, -1.08], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.13, 0.017, IRON, { seg: 12, tube: 4 }));
    }
    F.rod([-0.62, 4.3, -1.08], [0.62, 4.3, -1.08], 0.03, IRON);
    F.rod([0, 5.24, -0.92], [0, 5.65, -0.92], 0.03, IRON, { r1: 0.01 });
  });
  for (const [x, y, z, ry, rz] of [[-1.55, 1.36, -0.3, 0.3, 0.95], [1.3, 1.6, -0.3, -0.4, -0.8], [1.98, 1.0, -0.28, 0.2, 1.3], [-2.28, 0.74, -0.25, 0.5, -0.5]]) {
    b.xf([x, y, z], [0, ry, rz], 1, () => figureAt(b, 0, -0.12, 0, 0, 0.86));
  }
  return [wy, 5.65, true];
}

/** Ruhender Löwe, Kopf nach +z, s: Maßstab (etwa 1,3 m lang). */
function ruheloewe(b, x, y, z, a, s) {
  b.xf([x, y, z], [0, a, 0], s, () => b.organisch(() => {
    const { F } = b;
    const o = { ws: b.lod ? 6 : 9, hs: b.lod ? 4 : 5 };
    F.ball(0, 0.22, -0.22, 0.21, grau(205), { ...o, sz: 2 });
    F.ball(0, 0.2, -0.58, 0.21, grau(205), { ...o, sx: 1.15 });
    F.ball(0, 0.44, 0.17, 0.25, grau(165), o);
    F.ball(0, 0.44, 0.31, 0.165, grau(215), o);
    F.ball(0, 0.38, 0.44, 0.085, grau(225), o);
    for (const k of paar) {
      F.rod([k * 0.14, 0.08, 0], [k * 0.14, 0.07, 0.54], 0.07, grau(205), { seg: 7, caps: true });
      F.ball(k * 0.22, 0.12, -0.55, 0.13, grau(195), { ...o, sz: 1.5 });
      if (!b.lod) F.ball(k * 0.16, 0.65, 0.2, 0.055, grau(195), { ws: 6, hs: 4 });
      if (!b.lod) F.ball(k * 0.065, 0.49, 0.455, 0.02, ink, { ws: 5, hs: 3 });
    }
  }));
}

// James Scott Memorial Fountain: weißer Marmor, Löwen auf Terrassen, die breite Trommel mit Fries und oben eine kleine Schale.
function detroit(b, pass, rnd) {
  const { F } = b;
  const wy = 0.56;
  wanne(b, 4.12, 0.09, wy, { t: 0.34 });
  const rund = { seg: b.lod ? 18 : 44 };
  F.lathe(0, 0.12, 0, [[2.72, 0], [2.72, 0.76], [2.8, 0.8], [2.8, 0.9], [2.3, 0.9], [2.3, 1.06], [2.14, 1.06], [2.14, 1.22], [1.98, 1.22]], STONE, { ...rund, ks: [0.75, 0.94, 1, 1.05, 1.02, 0.96, 1.03, 0.97, 1.03] });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, PI / 4 + i * PI / 2, () => {
    F.box(0, 0.12, 2.85, 0.96, 0.98, 1.2, STONE);
    F.box(0, 1.1, 2.85, 1.06, 0.1, 1.3, STONE, { k: 1.05, bottom: true });
    erz(b, 'stein', () => ruheloewe(b, 0, 1.2, 2.86, 0, 0.98));
  });
  F.lathe(0, 1.34, 0, [[1.9, 0], [1.9, 0.12], [1.76, 0.2], [1.76, 0.84], [1.9, 0.92], [1.94, 1.04], [0.8, 1.1]], STONE, { ...rund, ks: [0.85, 0.92, 0.98, 1, 1.03, 1.06, 1] });
  if (!b.lod) kreis(12, 1.76, (x, z, a, i) => b.at(x, 0, z, a, () => relief(b, 1.58, 0.66, 0.5, STONE, i)));
  // Block mit Masken und kleinen Figuren trägt die Schale
  F.box(0, 2.4, 0, 1.2, 0.14, 1.2, STONE, { k: 0.95 });
  F.box(0, 2.54, 0, 0.78, 0.6, 0.78, STONE);
  F.lathe(0, 3.14, 0, [[0.5, 0], [0.42, 0.08], [0.46, 0.16]], STONE, { seg: 16, k: 0.95, bottom: true });
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => maske(b, 2.86, 0.41, 1.1));
    const a = PI / 4 + i * PI / 2;
    // kniende Kinder an den vier Ecken
    erz(b, 'stein', () => b.at(sin(a) * 0.68, 2.54, cos(a) * 0.68, a, () => b.organisch(() => {
      F.ball(0, 0.27, 0, 0.16, grau(215), { ws: 9, hs: 5, sy: 1.35 });
      F.ball(0, 0.57, 0.05, 0.125, grau(230), { ws: 9, hs: 5 });
      F.ball(0, 0.6, 0.02, 0.13, grau(165), { ws: 9, hs: 3, lat: [0.15, PI / 2] });
      for (const k of paar) {
        zug(b, [[k * 0.1, 0.12, 0.02], [k * 0.13, 0.13, 0.24], [k * 0.12, 0.05, 0.02]], 0.07, grau(215));
        zug(b, [[k * 0.14, 0.38, 0.03], [k * 0.24, 0.24, 0.12], [k * 0.1, 0.2, 0.22]], 0.045, grau(222));
      }
    })));
  }
  const ws = teller(b, 3.26, 1.08, 0.4, STONE);
  kreis(b.lod ? 12 : 24, 1.1, (x, z, a) => {
    if (Math.abs(sin(2 * a)) < 0.86) bogen(b, [x, 3.64, z], [sin(a) * 2.35, 0.3, cos(a) * 2.35], wy, 0.032); // sonst träfe er einen Löwen
  });
  duese(b, 0, 0, ws, 2.6, rnd, 0.1);
  // Hörner an der Terrasse und am Rand
  kreis(8, 2.74, (x, z, a) => {
    erz(b, 'stein', () => F.rod([x, 0.62, z], [x * 1.05, 0.98, z * 1.05], 0.075, grau(215), { r1: 0.045, seg: 7 }));
    bogen(b, [x * 1.055, 1.0, z * 1.055], [sin(a) * 0.5, 0.9, cos(a) * 0.5], wy, 0.026);
  }, PI / 8);
  return [wy, 6.5];
}

// Drei Grazien: weißer Marmor Rücken an Rücken auf einem bemoosten Felshügel mit Putten, darum das helle Achteck.
function montpellier(b, pass, rnd) {
  const { F } = b;
  stufen(b, 8, [4.12, 3.7], 0.11);
  const wy = 0.68;
  wanne(b, 3.2, 0.3, wy, { n: 8, t: 0.3 });
  const fels = mix(DECKE.schindel, DECKE.kalkplatte, 0.35);
  roh(b, () => {
    F.lathe(0, 0.2, 0, [[1.75, 0], [1.6, 0.8], [1.2, 1.55], [0.74, 2.05], [0.5, 2.2]], fels, { seg: b.lod ? 9 : 13, facet: true, ks: [0.66, 0.8, 0.92, 1, 1.05] });
    kreis(b.lod ? 6 : 12, 1.6, (x, z, a, i) => brocken(b, x, 0.55 + 0.12 * (i % 3), z, 0.36 + 0.07 * (i % 3), i % 4 ? fels : CITY.ivory, { k: 0.86 + 0.06 * (i % 4), sx: 1.2 }));
    kreis(b.lod ? 5 : 11, 1.4, (x, z, a, i) => brocken(b, x, 1.05 + 0.09 * (i % 3), z, 0.34 + 0.05 * (i % 2), i % 4 === 1 ? CITY.ivory : fels, { k: 0.92 + 0.05 * (i % 3), sy: 0.95 }), 0.3);
    if (!b.lod) kreis(9, 1.0, (x, z, a, i) => brocken(b, x, 1.62 + 0.08 * (i % 2), z, 0.3, i % 4 === 2 ? CITY.ivory : fels, { k: 0.95 + 0.05 * (i % 3), sy: 0.95 }), 0.5);
    // dazwischen wächst es grün
    const moos = mix(CITY.leafDark, DECKE.pech, 0.45);
    kreis(b.lod ? 5 : 10, 1.45, (x, z, a, i) => brocken(b, x * (1 - 0.13 * (i % 3)), 1.02 + 0.36 * (i % 3), z * (1 - 0.13 * (i % 3)), 0.33 + 0.05 * (i % 2), moos, { k: 0.92 + 0.08 * (i % 3), sy: 0.8 }), 0.5);
  });
  F.lathe(0, 2.26, 0, [[0.66, 0], [0.66, 0.1], [0.54, 0.16], [0.54, 0.42], [0.63, 0.48], [0.63, 0.56]], PAL.chalk, { seg: 18, ks: [0.86, 0.95, 0.95, 1, 1.02, 1.05] });
  // (eine vorn, zwei dahinter: So sieht man von der Straße alle drei)
  kreis(3, 0.3, (x, z, a) => figureAt(b, x, 2.82, z, a, 1.72), PI / 5);
  kreis(3, 1.12, (x, z, a) => figur(b, 'kind', x, 1.86, z, a, 0.62, 'stein'), PI / 3);
  kreis(3, 1.12, (x, z, a) => bogen(b, [sin(a) * 1.7, 1.45, cos(a) * 1.7], [sin(a) * 1.0, 0.5, cos(a) * 1.0], wy, 0.036), 0);
  kreis(8, 2.62, (x, z, a) => duese(b, x, z, wy, 0.42, rnd, 0.032), PI / 8);
  return [wy, 4.6];
}

/** Liegende Meerjungfrau: Der Oberkörper ruht rechts (k = 1) oder links im Wasser, der lange Fischleib trägt oben die Platte. */
function meerfrau(b, k) {
  const { F } = b;
  const o = { ws: b.lod ? 6 : 10, hs: b.lod ? 4 : 6 };
  b.organisch(() => {
    const p = [[k * 1.0, 0.92, 1.3], [k * 1.3, 0.62, 1.02], [k * 1.62, 0.5, 0.62], [k * 1.74, 0.72, 0.2], [k * 1.62, 1.3, 0.02], [k * 1.36, 1.95, 0], [k * 1.14, 2.55, 0], [k * 1.1, 2.96, 0]];
    const r = [0.16, 0.19, 0.26, 0.28, 0.25, 0.2, 0.15, 0.11];
    p.forEach((q, i) => {
      const c = grau(i < 2 ? 228 : 188);
      F.ball(...q, r[i], c, o);
      if (i) F.rod(p[i - 1], q, r[i - 1], c, { r1: r[i], seg: b.lod ? 6 : 10 });
      if (!b.lod && i > 2 && i < 7) b.xf(q, [0, 0, k * 0.4], 1, () => F.torus(0, 0, 0, r[i] * 0.98, 0.022, grau(160), { seg: 12, tube: 4 }));
    });
    // Kopf mit langem Haar, Arme auf dem Wasser, Flosse
    F.ball(k * 0.88, 1.2, 1.4, 0.18, grau(238), o);
    b.xf([k * 0.88, 1.2, 1.4], [-0.5, 0, 0], 1, () => F.ball(0, 0, 0, 0.2, grau(150), { ...o, lat: [-0.1, PI / 2] }));
    zug(b, [[k * 0.92, 1.22, 1.24], [k * 1.06, 0.98, 1.1], [k * 1.24, 0.76, 0.86]], 0.11, grau(150));
    for (const j of paar) zug(b, [[k * 1.0 + j * 0.13, 0.95, 1.32], [k * 0.86 + j * 0.24, 0.66, 1.5], [k * 0.72 + j * 0.16, 0.48, 1.7]], 0.055, grau(232));
    for (const j of paar) F.rod([k * 1.12, 2.86, 0], [k * 1.24 + j * 0.24, 3.42, 0.02], 0.1, grau(180), { r1: 0.02, seg: 6 });
  });
}

// Bodenseereiter: Zwei Meerjungfrauen tragen auf ihren Flossen eine schmale Platte, darauf das müde Pferd mit dem Reiter.
function ueberlingen(b, pass, rnd) {
  const { F } = b;
  const wy = 0.44;
  roh(b, () => wanne(b, 3.62, 0.09, wy, { t: 0.36, col: DECKE.schiefer }));
  erz(b, 'stein', () => {
    for (const k of paar) meerfrau(b, k);
    const platte = [[-1.3, 0.3], [-0.7, 0.46], [0, 0.38], [0.6, 0.5], [1.3, 0.36], [1.42, -0.1], [0.9, -0.42], [0.1, -0.36], [-0.8, -0.46], [-1.36, -0.26]];
    b.xf([0, 3.0, 0], [-PI / 2, 0, 0], 1, () => F.extrude(platte, 0, 0.15, grau(235)));
    ross(b, -0.12, 3.15, 0, 0, 1.3, false, () => mensch(b, 0, 0.56, 0, PI / 2, 0.98, { pose: { ar: [0.05, -0.3, 0.95], al: [-0.05, -0.3, 0.95], sit: true } }, (bb, P) => {
      bb.F.ball(P.head[0], P.head[1] + 0.1, P.head[2] - 0.03, 0.28, grau(150), { ws: 9, hs: 4, sy: 0.75, lat: [0, PI / 2] });
      bb.F.box(P.head[0], P.head[1] + 0.1, P.head[2] + 0.24, 0.3, 0.05, 0.18, grau(150), { bottom: true });
      for (const k of paar) bb.F.box(k * 0.105, -0.06, 0.5, 0.03, 0.06, 0.36, grau(120), { bottom: true });
    }));
    // Dame hinter dem Sprudel, vorn zwei speiende Fischmänner
    F.lathe(0, 0.15, -0.62, [[0.5, 0], [0.4, 0.42], [0.44, 0.54]], grau(205), { seg: 9, facet: true });
    mensch(b, 0, 0.69, -0.62, 0, 1.62, { dress: true, hair: { style: 'bob', col: CITY.hair[0] } }, (bb) => bb.F.lathe(0, 0.04, 0, [[0.25, 0], [0.21, 0.34], [0.22, 0.6]], grau(255), { seg: 12, top: false }));
    for (const k of paar) b.at(k * 2.62, 0, 0.35, -k * 0.6, () => {
      F.lathe(0, 0.12, 0, [[0.44, 0], [0.34, 0.42], [0.36, 0.5]], grau(200), { seg: 8, facet: true });
      b.organisch(() => {
        F.lathe(0, 0.6, 0, [[0.24, 0], [0.27, 0.16], [0.21, 0.42], [0.08, 0.56]], grau(215), { seg: 10 });
        F.ball(0, 1.27, 0.02, 0.17, grau(235), { ws: 10, hs: 6 });
        F.ball(0, 1.31, -0.02, 0.175, grau(170), { ws: 10, hs: 4, lat: [0.25, PI / 2] });
        for (const j of paar) zug(b, [[j * 0.2, 1.02, 0], [j * 0.33, 0.84, 0.08], [j * 0.2, 0.68, 0.24]], 0.055, grau(225));
        zug(b, [[0, 0.72, 0.1], [0.06, 0.7, 0.4], [0.22, 0.76, 0.62]], 0.12, grau(185));
        for (const j of paar) F.ball(0.27 + j * 0.09, 0.8, 0.68, 0.12, grau(185), { ws: 7, hs: 4, sy: 0.35 });
      });
    });
  });
  for (const k of paar) bogen(b, [k * 2.5, 1.26, 0.52], [-k * 0.3, 0.9, 1.15], wy, 0.026);
  duese(b, 0, 0.6, wy, 1.2, rnd, 0.09);
  return [wy, 5.2];
}

// Leopoldsbrunnen: heller Marmor mit vier Ecken im Becken, Bronzefiguren, Muschelschalen, oben das steigende Pferd.
function innsbruck(b) {
  const { F } = b;
  stufen(b, 0, [4.02], 0.13);
  const wy = 0.98;
  wanne(b, 3.02, 0.21, wy, { n: 8, t: 0.27 });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    b.at(0, 0, 0, a, () => {
      F.box(0, 0.21, 2.98, 1.12, 0.18, 1.02, STONE, { k: 0.86 });
      F.box(0, 0.39, 2.96, 0.96, 0.62, 0.86, STONE);
      F.box(0, 1.01, 2.96, 1.1, 0.12, 1.0, STONE, { k: 1.05, bottom: true });
      erz(b, 'dunkel', () => {
        F.box(0, 1.13, 2.78, 0.5, 0.24, 0.42, grau(150));
        const frau = i % 2 === 0;
        mensch(b, 0, 0.94, 2.86, 0, 1.24, { dress: frau, hair: { style: frau ? 'bun' : 'curly', col: CITY.hair[0] }, pose: { sit: true, ar: i % 3 ? [0.6, -0.4, 0.5] : [0.5, 0.8, 0.2], al: [-0.5, -0.6, 0.4] } });
      });
    });
  }
  // Sockel mit Masken, darüber Träger mit Muschelschalen
  F.lathe(0, 0.6, 0, [[0.92, 0], [0.86, 0.5], [0.62, 0.72], [0.62, 1.12], [0.84, 1.26], [0.84, 1.38]], STONE, { ...vieleck(8), ks: [0.74, 0.86, 0.92, 1, 1, 1.05] });
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => maske(b, 1.52, 0.6, 1.1));
    bogen(b, [sin(i * PI / 2) * 0.78, 1.45, cos(i * PI / 2) * 0.78], [sin(i * PI / 2) * 1.25, 0.12, cos(i * PI / 2) * 1.25], wy, 0.03);
    const a = PI / 4 + i * PI / 2;
    const [x, z] = [sin(a), cos(a)];
    figur(b, 'traeger', x * 0.62, 1.96, z * 0.62, a, 0.66, 'dunkel');
    teller(b, 2.7, 0.52, 0.17, STONE, { x: x * 0.78, z: z * 0.78 });
    for (const d of [-0.5, 0.5]) bogen(b, [x * 0.78 + sin(a + d) * 0.52, 2.86, z * 0.78 + cos(a + d) * 0.52], [sin(a + d) * 0.62, 0.05, cos(a + d) * 0.62], wy, 0.026);
  }
  pfeiler(b, 1.96, 0.66, 0.5, 1.62, STONE, { aus: 1.55 });
  // Pferd auf den Hinterbeinen mit Reiter
  erz(b, 'dunkel', () => ross(b, 0.1, 3.58, 0, 0, 1.28, true, () => mensch(b, -0.2, 0.62, 0, PI / 2, 0.88, { pose: { ar: [0.4, 0.1, 0.9], al: [-0.4, 0, 0.9], sit: true } }, (bb, P) => {
    bb.F.ball(P.head[0], P.head[1] + 0.12, P.head[2] - 0.02, 0.3, grau(150), { ws: 10, hs: 4, sy: 0.55, lat: [0, PI / 2] });
  })));
  return [wy, 5.6];
}

// Saxoniabrunnen: geschliffener roter Granit, vorn und hinten ein geschwungenes Becken, seitlich Schmied und Spinnerin.
function chemnitz(b) {
  const { F } = b;
  const bronze = (fn) => guss(b, mix(woodDark, ink, 0.55), fn);
  stufen(b, 0, [4.05], 0.14);
  const wy = 0.78;
  passbecken(b, 2, 1.32, 2.28, 0.23, wy, { t: 0.3 });
  F.box(0, 0.23, 0, 2.7, 0.92, 1.9, STONE, { k: 0.9 });
  for (const k of paar) {
    F.box(k * 2.12, 0.23, 0, 1.72, 0.2, 1.62, STONE, { k: 0.86 });
    F.box(k * 2.1, 0.43, 0, 1.56, 0.86, 1.42, STONE);
    F.box(k * 2.1, 1.29, 0, 1.68, 0.12, 1.54, STONE, { k: 1.06, bottom: true });
    F.box(k * 1.86, 1.41, -0.1, 0.62, 0.5, 0.7, STONE, { k: 0.95 });
    bronze(() => mensch(b, k * 1.9, 1.38, 0.02, k * 0.62, 1.5, { dress: k > 0, hair: { style: k > 0 ? 'bun' : 'short', col: CITY.hair[0] }, pose: { sit: true, ar: k > 0 ? [0.5, 0.1, 0.8] : [0.25, -0.45, 0.8], al: [-0.3, -0.5, 0.75] } }, (bb, P) => {
      const [x, y, z] = P.hands[0];
      if (k > 0) {
        bb.F.rod([x, y - 0.5, z], [x, y + 0.42, z], 0.022, grau(150));
        bb.F.ball(x, y + 0.36, z, 0.095, grau(225), { ws: 8, hs: 5, sy: 2 });
        return;
      }
      bb.F.rod([x, y - 0.42, z], [x, y + 0.1, z], 0.03, grau(150));
      bb.F.box(x, y - 0.56, z, 0.3, 0.16, 0.15, grau(110), { bottom: true });
      bb.F.ball(...P.head, P.hr * 1.09, grau(120), { ws: 10, hs: 3, lat: [0.5, PI / 2] });
      bb.F.box(0, 0.46, 0.27, 0.34, 0.1, 0.34, grau(140), { bottom: true });
    }));
  }
  // hoher Sockel mit Nischen, darin speien Delfine
  F.box(0, 1.15, 0, 1.62, 0.22, 1.62, STONE, { k: 0.95 });
  F.frust(0, 1.37, 0, 1.42, 1.42, 1.02, 1.02, 2.3, STONE);
  F.box(0, 3.67, 0, 1.2, 0.12, 1.2, STONE, { bottom: true, k: 0.95 });
  F.box(0, 3.79, 0, 1.4, 0.14, 1.4, STONE, { bottom: true, k: 1.05 });
  F.frust(0, 3.93, 0, 1.0, 1.0, 0.74, 0.74, 0.2, STONE);
  for (const a of [0, PI]) b.at(0, 0, 0, a, () => {
    F.extrude([[-0.4, 1.45], [0.4, 1.45], [0.4, 2.4], [0.28, 2.66], [0, 2.78], [-0.28, 2.66], [-0.4, 2.4]], 0.66, 0.73, STONE, { k: 0.78 });
    bronze(() => b.xf([0, 1.42, 0.92], [0, 0, 0], 0.88, () => b.organisch(() => {
      const p = [[0, 0.24, 0.24, 0.16], [0, 0.22, 0, 0.17], [0, 0.46, -0.12, 0.13], [0, 0.76, -0.06, 0.09], [0, 0.98, 0.04, 0.05]];
      p.forEach(([x, y, z, r], i) => {
        F.ball(x, y, z, r, grau(170), { ws: 8, hs: 5 });
        if (i) F.rod(p[i - 1].slice(0, 3), [x, y, z], p[i - 1][3], grau(170), { r1: r, seg: 8 });
      });
      F.rod([0, 0.24, 0.3], [0, 0.22, 0.52], 0.09, grau(185), { r1: 0.06, seg: 8, caps: true });
      for (const k of paar) {
        F.ball(k * 0.15, 1.04, 0.04, 0.15, grau(210), { ws: 7, hs: 4, sy: 0.35, sz: 0.55 });
        F.ball(k * 0.19, 0.2, 0.06, 0.11, grau(205), { ws: 7, hs: 4, sy: 0.3, sz: 0.7 });
        F.ball(k * 0.11, 0.32, 0.33, 0.03, grau(40), { ws: 6, hs: 3 });
      }
    })));
  });
  for (const k of paar) bogen(b, [0, 1.6, k * 1.4], [0, 0.1, k * 0.95], wy, 0.045);
  bronze(() => {
    placeFigure(b, 'saxonia', 0, 4.13, 0, 0, 1.75);
    F.rod([0.36, 4.13, 0.09], [0.36, 6.0, 0.09], 0.03, grau(160), { r1: 0.014 });
  });
  return [wy, 6.05];
}

/** Schlanker Meeresgott, h Meter hoch: rechts der aufrechte Fisch, links hoch erhoben die Muschel. */
function schlankerPoseidon(b, y0, h) {
  const { F } = b;
  const o = { ws: b.lod ? 6 : 12, hs: b.lod ? 4 : 7 };
  const C = grau(165);
  const s = h / 5.6;
  const glied = (p, r) => p.forEach((q, i) => {
    F.ball(...q, r[i], C, { ws: 9, hs: 5 });
    if (i) F.rod(p[i - 1], q, r[i - 1], C, { r1: r[i], seg: b.lod ? 6 : 10 });
  });
  b.xf([0, y0, 0], [0, 0, 0], s, () => b.organisch(() => {
    glied([[-0.24, 0.12, 0.06], [-0.27, 1.38, 0.1], [-0.2, 2.62, 0]], [0.12, 0.19, 0.29]);
    glied([[0.36, 0.12, 0.22], [0.36, 1.36, 0.22], [0.2, 2.62, 0]], [0.12, 0.18, 0.28]);
    for (const [x, z] of [[-0.24, 0.16], [0.36, 0.34]]) F.ball(x, 0.08, z, 0.14, C, { ws: 8, hs: 4, sy: 0.55, sz: 1.7 });
    F.lathe(0, 2.45, 0, [[0.36, 0], [0.45, 0.22], [0.35, 0.6], [0.44, 1.1], [0.53, 1.45], [0.44, 1.66], [0.15, 1.78], [0.14, 1.98]], C, { seg: b.lod ? 8 : 14, sz: 0.72 });
    F.ball(0, 4.68, 0.03, 0.27, grau(180), { ...o, sy: 1.25 });
    F.ball(0, 4.48, 0.18, 0.18, grau(130), { ...o, sy: 1.35 });
    F.ball(0, 4.78, 0.3, 0.05, C, { ws: 6, hs: 4 });
    for (const k of paar) F.ball(k * 0.1, 4.76, 0.27, 0.035, grau(60), { ws: 6, hs: 3 });
    F.lathe(0, 4.82, 0, [[0.34, 0], [0.33, 0.08], [0.24, 0.2], [0.06, 0.28]], grau(140), { seg: 10, facet: true, bottom: true });
    glied([[-0.5, 3.98, 0], [-0.98, 3.42, 0.06], [-0.86, 3.72, 0.4]], [0.18, 0.13, 0.1]);
    glied([[0.5, 4.0, 0], [1.06, 4.28, 0.08], [1.54, 4.66, 0.2]], [0.18, 0.13, 0.1]);
    // Fisch und Muschel
    F.ball(-0.94, 3.96, 0.6, 0.27, grau(190), { ...o, sy: 3.1, laub: false });
    for (const k of paar) F.ball(-0.94 + k * 0.17, 3.1, 0.6, 0.17, grau(190), { ws: 8, hs: 4, sy: 1.2, sz: 0.35 });
    F.ball(-0.94, 3.94, 0.9, 0.13, grau(200), { ws: 8, hs: 4, sy: 1.6, sx: 0.35 });
    F.lathe(1.6, 4.74, 0.22, [[0.06, 0], [0.26, 0.1], [0.36, 0.26]], grau(195), { seg: 11, facet: true, top: true, bottom: true });
  }));
  bogen(b, [-0.94 * s, y0 + 4.78 * s, 0.6 * s], [-0.72, 1.7, 0.5], 1.18, 0.045);
  for (const d of [-0.5, 0.3, 1.1]) bogen(b, [(1.6 + 0.35 * sin(d)) * s, y0 + 4.98 * s, (0.22 + 0.35 * cos(d)) * s], [sin(d) * 0.3, 0.05, cos(d) * 0.3], 1.18, 0.022);
}

// Poseidon am Götaplatsen: sehr schlanke dunkle Bronze, das runde Becken außen ganz mit gefaltetem Bronzerelief.
function goeteborg(b) {
  const { F } = b;
  stufen(b, 0, [6.9, 6.25], 0.07);
  const wy = 0.83;
  const r = 5.35;
  F.lathe(0, 0.23, 0, [[r, 0], [r, 0.72], [r - 0.36, 0.72], [r - 0.36, 0.35]], STONE, { seg: b.lod ? 24 : 60, top: false, ks: [0.8, 1, 1.04, 0.8] });
  F.cyl(0, 0.23, 0, r - 0.3, r - 0.3, 0.4, STONE, { seg: b.lod ? 24 : 60, k: 0.7 });
  b.W.pool(0, wy, 0, r - 0.37, SURF, { seg: b.lod ? 24 : 60, hit: 3.4 });
  erz(b, 'dunkel', () => {
    F.lathe(0, 0.27, 0, [[r + 0.02, 0], [r + 0.05, 0.64]], grau(140), { seg: b.lod ? 24 : 60, top: false });
    F.lathe(0, 0.91, 0, [[r + 0.02, 0], [r + 0.12, 0.03], [r + 0.12, 0.1], [r - 0.1, 0.12], [r - 0.1, 0.02]], grau(185), { seg: b.lod ? 24 : 60, top: false });
    kreis(b.lod ? 30 : 66, r + 0.05, (x, z, a, i) => F.rod([x, 0.27, z], [x * 1.004, 0.92, z * 1.004], 0.105, grau(150 + 25 * (i % 3)), { r1: 0.075 + 0.02 * (i % 2), seg: 5, caps: true }));
    if (!b.lod) kreis(11, r + 0.14, (x, z, a, i) => b.at(x, 0, z, a, () => relief(b, 0.38, 1.15, 0.42, grau(205), i)), 0.1);
    F.lathe(0, 0.45, 0, [[0.95, 0], [0.88, 0.5], [0.72, 0.68], [0.72, 0.78]], grau(150), { seg: 16 });
    kreis(6, 4.55, (x, z, a, i) => {
      F.lathe(x, 0.55, z, [[0.42, 0], [0.34, 0.36], [0.28, 0.42]], grau(150), { seg: 9 });
      placeFigure(b, i % 2 ? 'delphin' : 'meerfrau', x, 0.96, z, a + PI, i % 2 ? 0.75 : 1.05);
      bogen(b, [x * 0.94, 1.6, z * 0.94], [-sin(a) * 1.75, 1.6, -cos(a) * 1.75], wy, 0.036);
    }, PI / 6);
    schlankerPoseidon(b, 1.21, 5.7);
  });
  return [wy, 6.75];
}

// Elisabethenbrunnen: roter Rundtempel mit grauem Dach und heller Hygieia, davor im Halbrund der Hof mit der Quelle.
function homburg(b) {
  const { F } = b;
  const z0 = -1.28;
  const h0 = 1.36;
  F.lathe(0, 0, z0, [[1.98, 0.09], [1.98, h0 - 0.12], [2.06, h0 - 0.1], [2.06, h0]], STONE, { seg: b.lod ? 16 : 36, ks: [0.72, 0.92, 1, 1.05] });
  kreis(8, 1.55, (x, z) => {
    F.box(x, h0, z + z0, 0.34, 0.09, 0.34, STONE, { k: 0.92 });
    F.lathe(x, h0 + 0.09, z + z0, [[0.17, 0], [0.13, 0.08], [0.112, 1.72], [0.15, 1.8], [0.19, 1.92]], STONE, { seg: b.lod ? 6 : 10, facet: true });
  }, PI / 8);
  F.lathe(0, h0 + 2.0, z0, [[1.36, 0], [1.76, 0], [1.76, 0.14], [1.7, 0.18], [1.7, 0.42], [1.86, 0.5], [1.96, 0.58], [1.96, 0.66], [1.3, 0.66], [1.36, 0]], STONE, { seg: b.lod ? 16 : 36, top: false, ks: [0.7, 0.8, 0.95, 0.95, 1, 0.94, 1, 1.06, 1, 0.7] });
  if (!b.lod) kreis(16, 1.71, (x, z, a) => b.at(x, 0, z + z0, a, () => F.ball(0, h0 + 2.3, 0, 0.17, STONE, { ws: 8, hs: 4, sy: 0.42, sz: 0.3, lat: [-PI / 2, 0.2] })));
  roh(b, () => {
    dachhaut(b, 'kuppel', () => F.lathe(0, h0 + 2.66, z0, [[1.92, 0], [1.88, 0.07], [0.16, 0.62], [0.1, 0.74]], DECKE.blech, { seg: b.lod ? 12 : 24, bottom: true, ks: [0.8, 0.9, 1, 1] }));
    F.ball(0, h0 + 3.46, z0, 0.11, DECKE.blech, { ws: 8, hs: 5 });
    F.lathe(0, h0, z0, [[0.42, 0], [0.42, 0.1], [0.32, 0.14], [0.32, 0.36], [0.4, 0.42]], PAL.chalk, { seg: 14 });
  });
  guss(b, PAL.chalk, () => placeFigure(b, 'grazie', 0, h0 + 0.42, z0, 0, 1.38));
  // Hof mit Brüstung im Halbrund
  const zh = 0.36;
  const n = b.lod ? 12 : 22;
  F.lathe(0, 0, zh, [[2.72, 0.09], [2.72, 0.24], [2.46, 0.24], [2.46, 0.09]], STONE, { seg: n, a0: -PI / 2 + 0.36, a1: PI / 2 - 0.36, top: false, k: 0.9 });
  F.lathe(0, 0, zh, [[2.7, 0.66], [2.74, 0.68], [2.74, 0.78], [2.44, 0.78], [2.44, 0.66], [2.7, 0.66]], STONE, { seg: n, a0: -PI / 2 + 0.36, a1: PI / 2 - 0.36, top: false, k: 1.05 });
  for (let i = 0; i <= 16; i++) {
    const a = -PI / 2 + 0.38 + i * (PI - 0.76) / 16;
    const dick = i % 4 === 0;
    F.box(sin(a) * 2.59, 0.24, zh + cos(a) * 2.59, dick ? 0.26 : 0.1, 0.43, dick ? 0.26 : 0.1, STONE);
  }
  for (const k of paar) b.at(k * sin(PI / 2 - 0.36) * 2.59, 0, zh + sin(0.36) * 2.59, k * (PI / 2 - 0.36), () => F.box(0, 0.09, 0, 0.3, 0.76, 0.36, STONE));
  // dunkle Bruchsteinwand mit Treppen, davor die kleine Fassung mit zwei Karyatiden
  roh(b, () => {
    for (const k of paar) F.box(k * 1.18, 0.09, zh + 0.12, 1.1, 1.16, 0.4, DECKE.schindel, { k: 0.9 });
    if (!b.lod) for (const k of paar) for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) F.box(k * (0.82 + i * 0.35), 0.12 + j * 0.28, zh + 0.33, 0.31, 0.24, 0.05 + 0.02 * ((i + j) % 2), DECKE.schindel, { bottom: true, k: 0.84 + 0.09 * ((i + 2 * j) % 3) });
  });
  for (const k of paar) {
    F.box(k * 1.18, 1.25, zh + 0.12, 1.16, 0.12, 0.52, STONE, { k: 1.05, bottom: true });
    for (let i = 0; i < 5; i++) F.box(k * 2.06, 0.09, -0.32 + i * 0.27, 0.6, 1.14 - i * 0.24, 0.28, STONE, { k: 0.94 + 0.05 * (i % 2) });
  }
  F.box(0, 0.09, zh + 0.15, 1.24, 1.5, 0.5, STONE, { k: 0.9 });
  F.box(0, 0.5, zh + 0.4, 0.62, 0.95, 0.06, STONE, { k: 0.68, bottom: true });
  for (const k of paar) {
    F.box(k * 0.46, 0.09, zh + 0.54, 0.26, 0.36, 0.26, STONE);
    placeFigure2(b, k * 0.46, 0.45, zh + 0.55);
  }
  F.box(0, 1.5, zh + 0.44, 1.36, 0.16, 0.72, STONE, { bottom: true });
  roh(b, () => dachhaut(b, DECKE.kupfer, () => F.frust(0, 1.66, zh + 0.44, 1.46, 0.82, 1.0, 0.4, 0.16, DECKE.kupfer, { bottom: true })));
  const wy = 0.5;
  F.lathe(0, 0, zh + 1.06, [[0.3, 0.09], [0.3, 0.2], [0.5, 0.42], [0.54, 0.56], [0.42, 0.56], [0.36, 0.36], [0.05, 0.34]], STONE, { seg: 16, top: false, ks: [0.7, 0.8, 0.95, 1.05, 1, 0.8, 0.7] });
  b.W.pool(0, wy, zh + 1.06, 0.4, SURF, { seg: 16 });
  F.rod([0, 0.98, zh + 0.42], [0, 0.95, zh + 0.72], 0.035, IRON);
  bogen(b, [0, 0.94, zh + 0.75], [0, 0.05, 0.75], wy, 0.03);
  return [wy, 4.85, true];
}
/** Karyatide im Ortsstein. */
function placeFigure2(b, x, y, z) {
  erz(b, 'rotstein', () => placeFigure(b, 'nymphe', x, y, z, 0, 1.05));
}

/** Gusseiserne Platte w × h mit Rundbogen, Bildnis und zwei Figuren (Blick +z), Unterkante y. */
function eisenplatte(b, y, w, h, i) {
  const { F } = b;
  const C = grau(150);
  F.box(0, y, 0, w, h, 0.07, C);
  F.box(0, y + h - 0.02, 0.01, w + 0.04, 0.07, 0.14, grau(190), { bottom: true });
  F.box(0, y, 0.02, w, 0.07, 0.1, grau(180));
  if (b.lod) return;
  if (i % 2) {
    for (const k of paar) {
      const m = k * w * 0.23;
      const p = [[m - w * 0.17, y + 0.12, 0.05]];
      for (let j = 0; j <= 6; j++) p.push([m - w * 0.17 * cos(j * PI / 6), y + h * 0.58 + w * 0.17 * sin(j * PI / 6), 0.05]);
      p.push([m + w * 0.17, y + 0.12, 0.05]);
      zug(b, p, 0.022, grau(205), { seg: 5 });
      F.ball(m, y + h * 0.34, 0.045, h * 0.19, grau(200), { ws: 7, hs: 4, sy: 1.25, sz: 0.3 });
      F.ball(m, y + h * 0.66, 0.05, h * 0.09, grau(215), { ws: 7, hs: 4, sz: 0.5 });
    }
  } else {
    b.xf([0, y + h * 0.52, 0.045], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, h * 0.27, 0.026, grau(205), { seg: 16, tube: 4 }));
    F.ball(0, y + h * 0.52, 0.045, h * 0.15, grau(215), { ws: 8, hs: 5, sy: 1.2, sz: 0.35 });
    for (const k of paar) F.extrude([[k * w * 0.38 - 0.07, y + h * 0.7], [k * w * 0.38 - 0.07, y + h * 0.42], [k * w * 0.38, y + h * 0.3], [k * w * 0.38 + 0.07, y + h * 0.42], [k * w * 0.38 + 0.07, y + h * 0.7]], 0.03, 0.06, grau(200));
  }
}

// Zwei Brunnen am Markt: ein Achteck und ein langer Kasten aus blaugrauen Eisenplatten mit Reliefs, darin Stöcke aus Sandstein.
function bischofsheim(b) {
  const { F } = b;
  const eisen = (fn) => guss(b, CITY.slateDark, fn);
  const sand = mix(DECKE.kalkplatte, DECKE.schindel, 0.3);
  const wy = 1.02; // knapp unter dem Rand der Platten
  b.at(-2.05, 0, 1.0, 0, () => {
    const r = 1.55;
    F.lathe(0, 0, 0, [[r + 0.36, 0.09], [r + 0.36, 0.25], [0.1, 0.26]], STONE, vieleck(8));
    F.lathe(0, 0.25, 0, [[r - 0.1, 0], [r - 0.1, 0.4], [0.05, 0.4]], STONE, { ...vieleck(8), k: 0.6 });
    eisen(() => {
      seiten(b, 8, r, (i, w) => eisenplatte(b, 0.26, w - 0.04, 0.8, i));
      ecken(b, 8, r, () => F.box(0, 0.26, 0.01, 0.1, 0.9, 0.1, grau(175)));
    });
    b.W.pool(0, wy, 0, r - 0.05, SURF, { seg: 8, a0: PI / 8, hit: 0.7 });
    roh(b, () => {
      F.box(0, 0.6, 0, 0.4, 1.2, 0.4, sand);
      F.lathe(0, 1.8, 0, [[0.27, 0], [0.27, 0.08], [0.16, 0.16], [0.22, 0.36], [0.13, 0.56], [0.2, 0.64], [0.2, 0.72]], sand, { seg: 12, bottom: true, ks: [0.8, 0.95, 0.9, 1, 0.94, 1, 1.05] });
      F.ball(0, 2.62, 0, 0.13, sand, { ws: 10, hs: 6 });
      F.box(0, 1.44, 0.22, 0.09, 0.26, 0.06, IRON, { bottom: true });
      F.rod([0, 1.5, 0.24], [0, 1.44, 0.5], 0.036, IRON);
    });
    bogen(b, [0, 1.41, 0.52], [0, 0.05, 0.5], wy, 0.03);
  });
  b.at(1.32, 0, -1.35, 0, () => {
    const [w, d] = [3.7, 1.3];
    F.box(0, 0.09, 0, w + 0.5, 0.16, d + 0.5, STONE);
    F.box(0, 0.25, 0, w - 0.1, 0.4, d - 0.1, STONE, { k: 0.6 });
    eisen(() => {
      for (const k of paar) {
        for (let i = 0; i < 4; i++) b.at((i - 1.5) * w / 4, 0, k * d / 2, k > 0 ? 0 : PI, () => eisenplatte(b, 0.26, w / 4 - 0.05, 0.8, i + (k > 0 ? 1 : 0)));
        for (let i = 0; i <= 4; i++) F.box((i / 4 - 0.5) * w, 0.26, k * d / 2, 0.1, 0.88, 0.1, grau(175));
        b.at(k * w / 2, 0, 0, k * PI / 2, () => eisenplatte(b, 0.26, d - 0.1, 0.8, 1));
      }
    });
    b.W.poolRect(0, wy, 0, w - 0.08, d - 0.08, SURF);
    roh(b, () => {
      F.box(0, 0.6, 0, 0.36, 0.82, 0.36, sand);
      F.lathe(0, 1.42, 0, [[0.2, 0], [0.13, 0.12], [0.17, 0.5], [0.12, 0.72], [0.22, 0.84], [0.22, 0.92]], sand, { seg: 12, ks: [0.9, 0.95, 1, 0.92, 1, 1.05] });
      F.ball(0, 2.46, 0, 0.17, sand, { ws: 10, hs: 6 });
      for (const k of paar) {
        F.rod([k * 0.14, 1.34, 0], [k * 1.15, 1.3, 0], 0.034, IRON);
        F.rod([k * 0.12, 1.72, 0], [k * 1.0, 1.32, 0], 0.018, IRON);
        F.rod([k * 1.12, 1.3, 0], [k * 1.12, 1.2, 0], 0.034, IRON);
        bogen(b, [k * 1.12, 1.19, 0], [k * 0.12, 0, 0], wy, 0.028);
      }
      // Blume aus Schmiedeeisen
      F.rod([0, 2.6, 0], [0, 2.98, 0], 0.022, IRON);
      for (let i = 0; i < 8; i++) F.rod([0, 2.94, 0], [0.24 * sin(i * PI / 4), 2.98 + 0.12 * cos(i * PI / 2), 0.24 * cos(i * PI / 4)], 0.03, IRON, { r1: 0.012 });
      F.ball(0, 2.99, 0, 0.06, IRON, { ws: 7, hs: 4 });
    });
  });
  return [wy, 3.1];
}

// Großer Wagen: sieben Stelen aus hellem Granit ohne Becken. Wasser läuft von den schwarzen Halbkugeln in den Bodenrost.
function bremerhaven(b) {
  const { F } = b;
  for (const [x, z, h] of [[-3.3, 0.75, 1.15], [-2.35, -0.35, 1.7], [-1.35, -0.75, 2.35], [-0.2, -0.75, 2.0], [0.5, 1.05, 1.35], [2.35, 1.25, 0.95], [2.75, -0.55, 1.6]]) {
    roh(b, () => {
      F.box(x, 0.075, z, 1.06, 0.05, 1.06, IRON);
      if (!b.lod) for (let i = -3; i <= 3; i++) F.box(x + i * 0.145, 0.12, z, 0.05, 0.025, 1.0, PAL.steel);
      F.box(x, 0.1, z, 0.5, h - 0.12, 0.5, ink);
    });
    for (const u of paar) for (const v of paar) F.box(x + u * 0.19, 0.1, z + v * 0.19, 0.22, h - 0.1, 0.22, STONE);
    figureAt(b, x, h, z, 0, 0.3);
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      bogen(b, [x + sin(a) * 0.3, h + 0.02, z + cos(a) * 0.3], [sin(a) * 0.12, 0.02, cos(a) * 0.12], 0.15, 0.05);
    }
  }
  return [0.15, 2.7];
}

/** Rabe, etwa s Meter lang, Blick nach +z. o.weit: mit ausgebreiteten Flügeln. */
function rabe(b, x, y, z, a, s, weit = false) {
  b.xf([x, y, z], [0, a, 0], s, () => b.organisch(() => {
    const { F } = b;
    const o = { ws: b.lod ? 5 : 9, hs: b.lod ? 3 : 5 };
    F.ball(0, 0.3, 0, 0.19, grau(120), { ...o, sz: 1.6, sy: 1.05 });
    F.ball(0, 0.5, 0.26, 0.14, grau(125), o);
    F.rod([0, 0.49, 0.36], [0, 0.45, 0.6], 0.06, grau(160), { r1: 0.012, seg: 6 });
    F.rod([0, 0.28, -0.24], [0, 0.2, -0.58], 0.11, grau(105), { r1: 0.05, seg: 5 });
    for (const k of paar) {
      if (weit) {
        F.rod([k * 0.12, 0.38, 0.02], [k * 0.62, 0.62, -0.05], 0.09, grau(110), { r1: 0.07, seg: 5 });
        for (let i = 0; i < 5; i++) F.rod([k * (0.2 + i * 0.11), 0.42 + i * 0.05, -0.02], [k * (0.3 + i * 0.17), 0.16 + i * 0.09, -0.14], 0.07, grau(100 + 12 * (i % 2)), { r1: 0.03, seg: 5 });
      } else F.ball(k * 0.16, 0.31, -0.06, 0.13, grau(100), { ...o, sx: 0.45, sz: 1.9 });
      if (!b.lod) roh(b, () => F.ball(k * 0.075, 0.54, 0.36, 0.026, gold, { ws: 5, hs: 3 }));
      F.rod([k * 0.06, 0.16, 0], [k * 0.06, 0, 0.02], 0.022, grau(150), { seg: 4 });
    }
  }));
}

// Sieben-Raben-Brunnen: dicker Baum aus dunkler Bronze auf Wurzeln, oben der große Rabe, links ein Ast mit goldenem Mond.
function oder(b, pass, rnd) {
  const { F } = b;
  stufen(b, 8, [3.62], 0.16);
  const wy = 0.72;
  wanne(b, 3.0, 0.25, wy, { n: 8, t: 0.3 });
  guss(b, mix(ink, DECKE.blechgruen, 0.3), () => {
    b.organisch(() => {
      F.lathe(0, 0.4, 0, [[1.35, 0], [1.1, 0.4], [0.66, 0.82], [0.42, 1.2], [0.36, 2.1], [0.44, 2.6], [0.42, 2.8]], grau(150), { seg: b.lod ? 8 : 12, facet: true, ks: [0.7, 0.8, 0.95, 1, 1, 1.05, 1] });
      kreis(b.lod ? 5 : 9, 1.28, (x, z, a, i) => F.rod([x * 0.32, 1.28 + 0.1 * (i % 2), z * 0.32], [x, 0.5, z], 0.17, grau(135 + 20 * (i % 3)), { r1: 0.1, seg: 6 }));
      zug(b, [[-0.3, 2.2, 0.1], [-0.95, 2.42, 0.18], [-1.5, 2.85, 0.2], [-1.86, 3.36, 0.2]], 0.09, grau(150));
      zug(b, [[0.3, 2.0, 0.1], [0.9, 2.26, 0.14], [1.3, 2.68, 0.1]], 0.09, grau(150));
    });
    if (!b.lod) kreis(5, 0.38, (x, z, a, i) => b.at(x, 0, z, a, () => relief(b, 1.5 + 0.22 * (i % 3), 0.36, 0.5, grau(190), i)), 0.4);
    // Nest wie ein Dach
    F.lathe(0, 3.1, 0, [[0.3, 0], [0.84, 0.05], [0.88, 0.15], [0.4, 0.52]], grau(140), { seg: 9, facet: true, bottom: true });
    kreis(b.lod ? 6 : 14, 0.8, (x, z, a, i) => F.rod([x * 0.5, 3.5, z * 0.5], [x * 1.16, 3.16 + 0.08 * (i % 2), z * 1.16], 0.05, grau(170), { seg: 4 }));
    rabe(b, 0, 3.6, 0, 0, 1.5, true);
    rabe(b, -0.98, 2.52, 0.18, 0.3, 0.62);
    rabe(b, 1.3, 2.74, 0.1, -0.4, 0.68);
    rabe(b, 0.62, 1.06, 0.52, 0.7, 0.62);
    rabe(b, -0.6, 1.08, 0.54, -0.6, 0.62);
    rabe(b, 0.1, 1.06, -0.78, PI, 0.66);
    rabe(b, 0.95, 0.25, 3.12, PI / 2 - 0.15, 0.68);
    // Fischköpfe am Rand
    kreis(4, 2.72, (x, z, a) => F.rod([x, 0.62, z], [x * 0.95, 0.98, z * 0.95], 0.09, grau(170), { r1: 0.05, seg: 7 }), PI / 4);
  });
  const mond = [];
  for (let i = 0; i <= 12; i++) mond.push([-1.84 - 0.27 * sin(i * PI / 12), 3.62 + 0.27 * cos(i * PI / 12)]);
  for (let i = 11; i > 0; i--) mond.push([-1.84 - 0.12 * sin(i * PI / 12), 3.62 + 0.27 * cos(i * PI / 12)]);
  roh(b, () => F.extrude(mond, 0.15, 0.25, gold));
  kreis(4, 2.58, (x, z, a) => bogen(b, [x, 1.0, z], [-sin(a) * 1.05, 1.7, -cos(a) * 1.05], wy, 0.03), PI / 4);
  kreis(5, 1.52, (x, z) => duese(b, x, z, wy, 0.45, rnd, 0.04), 0.5);
  return [wy, 4.7];
}

// Steble Fountain: ganz aus schwarzem Gusseisen, vier sitzende Meergötter am Fuß, zwei Schalen und oben eine Gruppe.
function liverpool(b, pass, rnd) {
  const { F } = b;
  const wy = 0.52;
  guss(b, ink, () => {
    const C = grau(95);
    stufen(b, 0, [4.05], 0.1, { col: C });
    wanne(b, 3.75, 0.19, wy, { col: C, t: 0.24 });
    F.lathe(0, 0.3, 0, [[1.62, 0], [1.62, 0.34], [1.45, 0.42], [1.3, 0.5]], C, { ...vieleck(8), ks: [0.7, 0.9, 1, 1.05] });
    for (let i = 0; i < 4; i++) {
      const a = PI / 4 + i * PI / 2;
      b.at(0, 0, 0, a, () => {
        F.box(0, 0.3, 1.5, 0.86, 0.72, 0.9, C);
        F.box(0, 1.02, 1.5, 0.98, 0.09, 1.0, grau(120), { bottom: true });
        placeFigure(b, i % 2 ? 'sitzend' : 'reiter', 0, 0.74, 1.44, 0, 1.3);
        F.box(0, 1.1, 1.3, 0.5, 0.2, 0.42, C);
      });
    }
    F.lathe(0, 0.8, 0, [[0.78, 0], [0.7, 0.2], [0.46, 0.36], [0.42, 1.2], [0.6, 1.42], [0.86, 1.6]], C, { ...vieleck(8), ks: [0.8, 0.95, 0.9, 1, 1.05, 0.9] });
    const w1 = teller(b, 2.34, 2.02, 0.44, C);
    kreis(8, 1.98, (x, z, a) => b.at(x, 0, z, a, () => {
      F.ball(0, 2.66, 0.02, 0.12, grau(130), { ws: 8, hs: 5, sz: 0.7 });
      F.box(0, 2.76, -0.02, 0.26, 0.05, 0.14, grau(130), { bottom: true });
    }), PI / 8);
    F.lathe(0, 2.62, 0, [[0.36, 0], [0.4, 0.12], [0.2, 0.3], [0.28, 0.56], [0.16, 0.86], [0.34, 1.06]], C, { seg: 14, ks: [0.8, 1, 0.9, 1.05, 0.95, 0.9] });
    const w2 = teller(b, 3.62, 1.06, 0.26, C);
    kreis(3, 0.24, (x, z, a) => placeFigure(b, 'kind', x, w2 - 0.1, z, a, 0.86));
    F.lathe(0, w2 + 0.72, 0, [[0.08, 0], [0.3, 0.12], [0.34, 0.2]], grau(120), { seg: 12, bottom: true });
    kreis(8, 2.03, (x, z, a) => bogen(b, [x * 1.05, 2.66, z * 1.05], [sin(a) * 0.5, 0.05, cos(a) * 0.5], wy, 0.034), PI / 8);
    kreis(b.lod ? 6 : 12, 1.07, (x, z, a) => bogen(b, [x, 3.86, z], [sin(a) * 0.3, 0.04, cos(a) * 0.3], w1, 0.022));
    duese(b, 0, 0, w2 + 0.86, 0.55, rnd, 0.04);
  });
  return [wy, 5.6];
}

// Hochstrahlbrunnen: flaches rundes Becken, am Rand viele kleine Bögen, in der Mitte die Felseninsel mit dem hohen Strahl.
function wien(b, pass, rnd) {
  const { F } = b;
  const wy = 0.5;
  F.lathe(0, 0, 0, [[7.2, 0.09], [7.24, 0.42], [7.1, 0.56], [6.86, 0.56], [6.8, 0.46], [6.8, 0.14]], STONE, { seg: b.lod ? 28 : 72, top: false, ks: [0.78, 0.96, 1.05, 1.05, 0.9, 0.7] });
  b.W.pool(0, wy, 0, 6.81, SURF, { seg: b.lod ? 28 : 72, hit: 4.6, rings: 0.8 });
  const fels = mix(DECKE.pech, woodDark, 0.32);
  roh(b, () => {
    F.cyl(0, 0.12, 0, 1.75, 1.2, 0.66, fels, { seg: 11, k: 0.8 });
    kreis(b.lod ? 6 : 10, 1.62, (x, z, a, i) => brocken(b, x * (1 + 0.09 * (i % 3)), 0.6, z, 0.42 + 0.07 * (i % 3), fels, { k: 0.8 + 0.08 * (i % 4), sy: 0.9 }));
    kreis(b.lod ? 4 : 8, 0.95, (x, z, a, i) => brocken(b, x, 0.98 + 0.12 * (i % 2), z, 0.46 + 0.05 * (i % 3), fels, { k: 0.9 + 0.08 * (i % 3), sy: 0.95 }), 0.4);
    kreis(3, 0.42, (x, z, a, i) => brocken(b, x, 1.4, z, 0.4, fels, { k: 1 + 0.06 * i }), 0.9);
    kreis(6, 3.05, (x, z, a, i) => {
      brocken(b, x, 0.52, z, 0.36, fels, { k: 0.86 });
      if (!b.lod) brocken(b, x * 1.09, 0.5, z * 1.09 + 0.2 - 0.4 * (i % 2), 0.25, fels);
    }, PI / 6);
  });
  F.cyl(0, 1.55, 0, 0.14, 0.1, 0.35, PAL.steel, { seg: 10 });
  duese(b, 0, 0, 1.68, 6.2, rnd, 0.17);
  kreis(b.lod ? 5 : 10, 1.08, (x, z, a, i) => duese(b, x, z, 1.32, 2.0 + 0.5 * (i % 2), rnd, 0.055), 0.2);
  kreis(6, 3.05, (x, z) => duese(b, x, z, 0.72, 1.5, rnd, 0.05), PI / 6);
  kreis(12, 4.25, (x, z) => duese(b, x, z, wy, 2.3, rnd, 0.05));
  kreis(24, 5.35, (x, z) => duese(b, x, z, wy, 0.95, rnd, 0.034), PI / 24);
  kreis(b.lod ? 24 : 60, 6.76, (x, z, a) => faden(b, [x, 0.6, z], [-sin(a) * 0.75, 1.55, -cos(a) * 0.75], wy, 0.02));
  return [wy, 8];
}

// Fontana di Piazza Castello: weites flaches Becken, darin der runde Bau mit Muschelnischen. Das Wasser fällt ringsum herab.
function mailand(b, pass, rnd) {
  const { F } = b;
  const wy = 0.42;
  wanne(b, 4.1, 0.09, wy, { t: 0.36 });
  const r = 2.15;
  const n = 14;
  F.cyl(0, 0.12, 0, r - 0.16, r - 0.16, 1.36, STONE, { seg: b.lod ? 18 : 40, k: 0.8 });
  // Zwischen den Rippen liegen hohle Nischen.
  kreis(n, r - 0.06, (x, z, a) => b.at(x, 0, z, a, () => {
    F.box(0, 0.12, 0, 0.2, 1.36, 0.26, STONE);
  }));
  if (!b.lod) kreis(n, r - 0.1, (x, z, a) => b.at(x, 0, z, a, () => {
    for (const k of [-1, 0, 1]) F.rod([k * 0.1, 0.5, 0], [k * 0.26, 1.32, 0], 0.045, STONE, { seg: 5, r1: 0.075 });
  }), PI / n);
  F.lathe(0, 1.4, 0, [[r - 0.1, 0], [r + 0.08, 0.06], [r + 0.1, 0.2], [r - 0.18, 0.2], [r - 0.18, 0.02]], STONE, { seg: b.lod ? 24 : 56, top: false, ks: [0.8, 0.95, 1.06, 1, 0.8] });
  const w2 = 1.58;
  b.W.pool(0, w2, 0, r - 0.17, SURF, { seg: b.lod ? 24 : 56, hit: 1.2 });
  kreis(b.lod ? 24 : 56, r + 0.1, (x, z, a) => faden(b, [x, 1.6, z], [sin(a) * 0.34, 0.02, cos(a) * 0.34], wy, 0.055));
  kreis(b.lod ? 8 : 18, 1.62, (x, z) => duese(b, x, z, w2, 1.2, rnd, 0.045));
  kreis(b.lod ? 5 : 11, 1.0, (x, z) => duese(b, x, z, w2, 2.0, rnd, 0.055), 0.2);
  duese(b, 0, 0, w2, 3.0, rnd, 0.11);
  kreis(12, 3.3, (x, z) => duese(b, x, z, wy, 0.75, rnd, 0.036), PI / 12);
  return [wy, 5.1];
}

// Radschlägerbrunnen: helles rundes Becken mit dickem Rand, darin ein Steinwürfel mit vier Speiern und zwei Jungen.
function duesseldorf(b) {
  const { F } = b;
  const wy = 0.72;
  stufen(b, 0, [3.3], 0.09);
  F.lathe(0, 0.18, 0, [[2.72, 0], [2.72, 0.48], [2.92, 0.54], [2.96, 0.62], [2.96, 0.74], [2.42, 0.76], [2.4, 0.2]], STONE, { seg: b.lod ? 24 : 56, top: false, ks: [0.76, 0.9, 0.95, 1, 1.05, 1.05, 0.7] });
  F.cyl(0, 0.15, 0, 2.46, 2.46, 0.28, STONE, { seg: b.lod ? 24 : 56, k: 0.65 });
  b.W.pool(0, wy, 0, 2.41, SURF, { seg: b.lod ? 24 : 56, hit: 1.3 });
  if (!b.lod) roh(b, () => kreis(90, 2.725, (x, z, a, i) => i % 8 && b.at(x, 0, z, a, () => F.box(0, 0.42, 0, 0.04 + 0.028 * (i % 3), 0.09, 0.02, DECKE.kalkplatte, { bottom: true, k: 0.8 }))));
  roh(b, () => F.box(0, 0.25, 0, 1.02, 0.66, 1.02, DECKE.pech));
  F.box(0, 0.91, 0, 1.5, 0.76, 1.3, STONE);
  F.box(0, 1.67, 0, 1.4, 0.06, 1.2, STONE, { k: 1.05 });
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    const d = i % 2 ? 0.76 : 0.66;
    b.at(sin(a) * d, 0, cos(a) * d, a, () => {
      F.ball(0, 1.28, 0, 0.19, STONE, { ws: 10, hs: 6, sz: 0.6, k: 0.94 });
      F.ball(0, 1.24, 0.09, 0.11, STONE, { ws: 8, hs: 5, k: 1.05 });
      roh(b, () => F.rod([0, 1.22, 0.16], [0, 1.19, 0.32], 0.034, IRON));
    });
    bogen(b, [sin(a) * (d + 0.34), 1.18, cos(a) * (d + 0.34)], [sin(a) * 0.85, 0.05, cos(a) * 0.85], wy, 0.034);
  }
  erz(b, 'dunkel', () => mensch(b, 0.36, 1.73, -0.16, -0.3, 1.95, { pose: { ar: [0.5, 0.84, 0.1], al: [-0.42, 0.9, 0.1], fr: [0.2, 0.064, 0.14], fl: [-0.12, 0.064, -0.08] } }));
  b.xf([-0.36, 1.73, 0.14], [0, -0.1, 0.4], 1, () => figureAt(b, -0.02, 0.11, 0, 0, 1.85));
  return [wy, 3.9];
}

// Font Màgica: unten das weite Becken mit kleinen runden Schalen, darüber der hohe helle Rundbau mit Fenstern und Strahlen.
function barcelona(b, pass, rnd) {
  const { F } = b;
  const wy = 0.4;
  wanne(b, 3.98, 0.09, wy, { t: 0.3 });
  const r = 2.0;
  F.lathe(0, 0.12, 0, [[r, 0], [r, 0.2], [r - 0.12, 0.26], [r - 0.12, 1.1], [r + 0.02, 1.2], [r + 0.2, 1.28], [r + 0.2, 1.44], [r - 0.12, 1.44], [r - 0.14, 1.16], [0.05, 1.14]], STONE, { seg: b.lod ? 24 : 56, top: false, ks: [0.75, 0.86, 0.9, 1, 0.94, 1, 1.06, 1.04, 0.8, 0.7] });
  roh(b, () => kreis(b.lod ? 8 : 18, r - 0.115, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 0.66, 0, 0.26, 0.28, 0.03, ink, { bottom: true }))));
  const w2 = 1.48;
  b.W.pool(0, w2, 0, r - 0.13, SURF, { seg: b.lod ? 24 : 56, hit: 1 });
  duese(b, 0, 0, w2, 3.5, rnd, 0.12);
  kreis(b.lod ? 5 : 9, 0.62, (x, z) => duese(b, x, z, w2, 2.6, rnd, 0.06));
  kreis(b.lod ? 8 : 16, 1.3, (x, z) => duese(b, x, z, w2, 1.5, rnd, 0.045), 0.2);
  kreis(8, 3.0, (x, z, a, i) => {
    F.lathe(x, 0.12, z, [[0.4, 0], [0.4, 0.34], [0.46, 0.42], [0.46, 0.52], [0.36, 0.52], [0.34, 0.42], [0.03, 0.4]], STONE, { seg: b.lod ? 10 : 18, top: false, ks: [0.8, 0.94, 1, 1.06, 1, 0.8, 0.7] });
    b.W.pool(x, 0.6, z, 0.35, SURF, { seg: b.lod ? 10 : 18, c: [x, z] });
    for (const d of [-0.5, 0, 0.5]) faden(b, [x, 0.66, z], [sin(a + d * 2.2) * 0.42, 2.1, cos(a + d * 2.2) * 0.42], wy, 0.032);
    if (i % 2) duese(b, x, z, 0.6, 0.85, rnd, 0.034);
  }, PI / 8);
  return [wy, 5.2];
}

// Dorfbrunnen: grauer achteckiger Kelch, darin ein rötlicher Pfeiler mit doppelten Messinghähnen und der schlanken Maria.
function seefeld(b) {
  const { F } = b;
  const e = vieleck(8);
  const wy = 1.06;
  const rosa = mix(CITY.redStone, CITY.ivory, 0.52);
  F.lathe(0, 0, 0, [[1.55, 0.09], [1.55, 0.24], [1.3, 0.3], [2.1, 1.04], [2.1, 1.16], [1.84, 1.16], [1.34, 0.6], [0.1, 0.56]], STONE, { ...e, top: false, ks: [0.72, 0.84, 0.78, 1, 1.06, 1.02, 0.8, 0.7] });
  b.W.pool(0, wy, 0, 1.74, SURF, { seg: 8, a0: PI / 8, hit: 0.95 });
  roh(b, () => {
    F.box(0, 0.6, 0, 0.62, 1.5, 0.62, rosa);
    F.lathe(0, 2.1, 0, [[0.44, 0], [0.44, 0.08], [0.24, 0.5], [0.3, 0.58], [0.3, 0.68]], rosa, { ...vieleck(4), ks: [0.95, 1.04, 0.98, 0.95, 1.05] });
    F.box(0, 1.56, 0, 0.66, 0.12, 0.66, ink, { bottom: true });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      for (const k of paar) {
        F.rod([k * 0.13, 1.62, 0.3], [k * 0.16, 1.6, 0.7], 0.036, DECKE.pech);
        F.ball(k * 0.16, 1.6, 0.7, 0.036, gold, { ws: 7, hs: 4 });
      }
    });
  });
  for (let i = 0; i < 4; i++) for (const k of paar) {
    const a = i * PI / 2;
    bogen(b, [sin(a) * 0.71 + cos(a) * k * 0.16, 1.56, cos(a) * 0.71 - sin(a) * k * 0.16], [sin(a) * 0.75, 0, cos(a) * 0.75], wy, 0.022);
  }
  // schmale Figur im langen Mantel, die Hände gefaltet
  guss(b, mix(rosa, CITY.ivory, 0.3), () => b.at(0, 2.78, 0, 0, () => b.organisch(() => {
    const o = { ws: b.lod ? 6 : 12, hs: b.lod ? 4 : 7 };
    F.lathe(0, 0, 0, [[0.27, 0], [0.22, 0.12], [0.19, 0.7], [0.23, 1.12], [0.2, 1.3], [0.07, 1.4], [0.065, 1.48]], grau(225), { seg: b.lod ? 8 : 14, sz: 0.8, bottom: true });
    if (!b.lod) for (const x of [-0.12, -0.04, 0.05, 0.13]) F.rod([x, 0.03, 0.2 - Math.abs(x) * 0.3], [x * 0.7, 0.95, 0.165 - Math.abs(x) * 0.2], 0.026, grau(240), { r1: 0.012, seg: 5 });
    F.ball(0, 1.58, 0.02, 0.125, grau(245), { ...o, sy: 1.25 });
    b.xf([0, 1.58, -0.015], [-0.5, 0, 0], 1, () => F.ball(0, 0, 0, 0.152, grau(205), { ...o, sy: 1.2, lat: [-0.35, PI / 2] }));
    for (const k of paar) {
      zug(b, [[k * 0.2, 1.22, 0.02], [k * 0.23, 0.98, 0.1], [k * 0.02, 1.12, 0.24]], 0.055, grau(235));
      F.ball(k * 0.045, 1.6, 0.135, 0.014, grau(60), { ws: 5, hs: 3 });
    }
    F.ball(0, 1.15, 0.25, 0.05, grau(245), { ws: 7, hs: 4, sy: 1.6 });
  })));
  return [wy, 4.5];
}

// Dorfbrunnen von 1699: runder Kasten, zwei kantige Pfeiler, auf dem Sturz ein Rundgiebel mit Kranz und drei Kugeln.
function erlensee(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[1.3, 0.09], [1.3, 0.22], [1.16, 0.28], [1.16, 0.86], [1.28, 0.92], [1.28, 1.08], [0.92, 1.08], [0.92, 0.2]], STONE, { seg: b.lod ? 16 : 32, top: false, ks: [0.75, 0.86, 0.92, 1, 1, 1.06, 1.02, 0.6] });
  b.W.pool(0, 0.24, 0, 0.93, SURF, { seg: 24 });
  for (const k of paar) {
    F.box(k * 1.06, 1.08, 0, 0.38, 0.14, 0.42, STONE, { k: 0.92 });
    F.box(k * 1.06, 1.22, 0, 0.3, 1.5, 0.34, STONE);
    F.box(k * 1.06, 2.72, 0, 0.4, 0.12, 0.44, STONE, { bottom: true, k: 0.95 });
    F.lathe(k * 1.06, 3.18, 0, [[0.13, 0], [0.08, 0.07], [0.09, 0.1]], STONE, { seg: 10 });
    F.ball(k * 1.06, 3.4, 0, 0.16, STONE, { ws: 10, hs: 6 });
  }
  F.box(0, 2.84, 0, 2.5, 0.24, 0.38, STONE, { bottom: true });
  F.box(0, 3.08, 0, 2.66, 0.1, 0.48, STONE, { bottom: true, k: 1.05 });
  const giebel = (r, h) => {
    const p = [];
    for (let i = 0; i <= 12; i++) p.push([r * cos(i * PI / 12), 3.18 + h * sin(i * PI / 12)]);
    return p;
  };
  F.extrude(giebel(0.78, 0.72), -0.14, 0.14, STONE);
  for (const k of paar) {
    zug(b, giebel(0.75, 0.69).map(([x, y]) => [x, y, k * 0.15]), 0.05, STONE);
    b.xf([0, 3.5, k * 0.16], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.21, 0.035, STONE, { seg: 16, tube: 5 }));
    for (const j of paar) F.rod([j * 0.13, 3.38, k * 0.16], [-j * 0.13, 3.63, k * 0.16], 0.024, STONE, { seg: 5 });
  }
  F.lathe(0, 3.88, 0, [[0.16, 0], [0.09, 0.08], [0.17, 0.2], [0.18, 0.3], [0.1, 0.46], [0.02, 0.54]], STONE, { seg: 12, ks: [0.85, 0.95, 1, 1.04, 1.04, 1.06] });
  return [0.24, 4.42];
}

export const ORIGINALE6 = {
  Herford: herford,
  Friedrichstadt: friedrichstadt,
  'Traben-Trarbach': traben,
  'Köln': koeln,
  Detroit: detroit,
  Montpellier: montpellier,
  'Überlingen': ueberlingen,
  Innsbruck: innsbruck,
  Chemnitz: chemnitz,
  'Göteborg': goeteborg,
  'Bad Homburg vor der Höhe': homburg,
  'Bischofsheim in der Rhön': bischofsheim,
  Bremerhaven: bremerhaven,
  'Frankfurt (Oder)': oder,
  Liverpool: liverpool,
  Wien: wien,
  Mailand: mailand,
  'Düsseldorf': duesseldorf,
  Barcelona: barcelona,
  'Seefeld in Tirol': seefeld,
  Erlensee: erlensee,
};
