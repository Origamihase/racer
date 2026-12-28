// Kleine Brunnen, historische Wasserstellen und Trinkhallen. Belege in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, bogen, figur, sockel } from './brunnen-bauteile.js';

// Der Rand ist auch innen geschlossen. Wasser und Boden enden vor den Wänden.
export function trog(b, x, z, w, d, y, farbe = STONE) {
  const F = b.F;
  // (genau bis unter die Wände: Überlappten sie sich, flimmerte außen rundum ein Streifen, Audit 11 R58-B5)
  F.rbox(x, 0.09, z, w, y - 0.3, d, 0.043, farbe);
  for (const k of [-1, 1]) {
    F.rbox(x, y - 0.21, z + k * (d - 0.17) / 2, w, 0.32, 0.17, 0.046, farbe);
    F.rbox(x + k * (w - 0.17) / 2, y - 0.21, z, 0.17, 0.32, d - 0.28, 0.044, farbe);
  }
  b.W.poolRect(x, y, z, w - 0.26, d - 0.26, SURF);
}

function lauf(b, pass) {
  const typ = pass.extra;
  const F = b.F;
  const wy = typ === 'bruecke' ? 0.69 : typ === 'pilgrim' ? 0.52 : 0.59;
  if (typ === 'feldstein') {
    // Die Seiten des Granittrogs laufen an beiden Enden in Halbkreisen aus.
    const r = 0.71;
    F.box(0, 0.09, 0, 2.64, 0.33, r * 2, STONE);
    b.W.poolRect(0, wy, 0, 2.64, 1.08, SURF, { offen: true });
    for (const k of [-1, 1]) {
      F.box(0, 0.42, k * 0.62, 2.64, 0.3, 0.18, STONE);
      const opts = { seg: 12, a0: k < 0 ? Math.PI : 0, a1: k < 0 ? 2 * Math.PI : Math.PI };
      F.lathe(k * 1.32, 0, 0, [[r, 0.09], [r, 0.72], [0.53, 0.72], [0.53, 0.41]], STONE, opts);
      b.W.pool(k * 1.32, wy, 0, 0.54, SURF, { ...opts, c: [-k * 1.32, 0] });
    }
    figureAt(b, -1.32, 0.33, 0, 0, 1.24);
    bogen(b, [-0.71, 1.01, 0], [1.73, 0.25, 0], wy);
    return [wy, 1.64];
  }
  if (typ === 'pyramidenkopf') {
    trog(b, 0, 0.21, 3.97, 1.42, wy);
    F.box(0, 0.1, -0.75, 0.72, 2.19, 0.72, IRON);
    for (const y of [0.28, 1.96, 2.23]) F.box(0, y, -0.75, 0.88, 0.11, 0.87, IRON);
    F.frust(0, 2.34, -0.75, 0.84, 0.84, 0.03, 0.03, 0.59, IRON);
    for (const k of [-1, 1]) for (let i = 0; i < 5; i++) F.ball(k * 0.31, 0.82 + i * 0.24, -0.37, 0.05, CITY.gold);
    figureAt(b, 0, 1, -0.29, 0, 0.78);
    bogen(b, [0, 1.18, 0.27], [0, 0.08, 0.86], wy);
    return [wy, 2.96];
  }
  if (typ === 'taufe') {
    for (let i = 0; i < 3; i++) F.box(0, 0.09 + i * 0.18, -0.04 - 0.23 * i, 3.41 - i * 0.21, 0.18, 3.29 - 0.46 * i, STONE);
    figureAt(b, 0, 0.63, -0.18, 0, 0.95);
    b.W.pool(0, 1.49, -0.18, 0.72, SURF, { seg: 8 });
    F.cyl(0, 0.63, -1.16, 0.092, 0.072, 1.31, IRON);
    b.at(0, 0, -1.16, 0, () => spout(b, 0, 0.06, 1.93, 1.49, { len: 0.51, v: 0.92 }));
    return [1.49, 2.01];
  }
  if (typ === 'esche') {
    figureAt(b, 0, 0.08, 0, 0, 2.89);
    for (const k of [-1, 1]) {
      trog(b, k * 1.28, 0, 1.64, 0.96, wy);
      spout(b, k * Math.PI / 2, 0.17, 1.17, wy, { len: 0.61, v: 1.21 });
    }
    return [wy, 3.19];
  }
  const holz = typ === 'pilgrim';
  trog(b, 0, 0, holz ? 3.36 : 4.12, holz ? 0.86 : 1.41, wy, holz ? CITY.wood : STONE);
  if (typ === 'bruecke' || typ === 'jurakalk') {
    const h = typ === 'bruecke' ? 1.88 : 0.53;
    if (h > wy) sockel(b, 0, 0, h, 0.46, 8);
    figureAt(b, 0, h, 0, 0, h > wy ? 1.43 : 1.57);
    for (const k of [-1, 1]) spout(b, k * Math.PI / 2, h > wy ? 0.32 : 0.16, 1.28, wy, { len: 0.38, v: 1.41 });
    return [wy, h + 1.82];
  }
  if (holz) {
    for (const k of [-1, 1]) for (const x of [0.83, 1.33]) F.box(x * k, 0.14, 0, 0.057, 0.59, 0.91, IRON);
    figureAt(b, -1.16, wy, 0, 0.21, 1.94);
    b.at(-1.16, 0, 0, Math.PI / 2, () => spout(b, 0, 0.06, 1.31, wy, { len: 0.37, v: 1.36 }));
    return [wy, 2.56];
  }
  // Trinkquelle mit Henkel und Kette.
  sockel(b, 0, -0.74, 1.76, 0.44, 8);
  b.at(0, 0, -0.74, 0, () => spout(b, 0, 0.24, 1.39, wy, { len: 0.36, v: 1.18 }));
  F.rod([0.17, 1.49, -0.74], [0.89, 1.49, -0.74], 0.042, IRON);
  for (let i = 0; i < 7; i++) F.ball(0.89, 1.49 - i * 0.064, -0.74, 0.038, IRON);
  figureAt(b, 0.74, 0.86, -0.74, 0, 0.34);
  return [wy, 1.82];
}

function pumpe(b, pass) {
  const F = b.F;
  const linden = pass.extra === 'linden';
  const rhein = pass.extra === 'rhein';
  const wy = rhein ? 0.68 : 0.52;
  if (linden) for (const k of [-1, 1]) figur(b, 'esche', k * 2.41, 0.09, -0.56, 1.1 * k, 2.7, 'bunt');
  if (rhein) b.at(0, 0, 0.37, 0, () => becken(b, 1.15, wy, 10, 0.81));
  else trog(b, 0, 0.32, linden ? 1.99 : 1.35, 1.59, wy, IRON);
  const h = rhein ? 2.48 : linden ? 1.89 : 2.21;
  F.lathe(0, 0, -0.67, [[0.38, 0.09], [0.38, 0.32], [0.21, 0.43], [0.183, h - 0.22], [0.27, h - 0.18], [0.26, h], [0.11, h + 0.12]], IRON, { seg: rhein ? 8 : 16 });
  F.ball(0, h + 0.16, -0.67, 0.12, rhein ? CITY.gold : PAL.steel);
  figureAt(b, 0.12, h - 1.41, -0.67, 0, 1.28);
  b.at(0, 0, -0.67, 0, () => spout(b, 0, 0.17, h - 0.77, wy, { len: 0.53, v: 1.11, pipe: 0.072, tip: false }));
  return [wy, h + 0.33];
}

function schacht(b, pass) {
  const F = b.F;
  const typ = pass.extra;
  const buegel = typ === 'kirchgasse';
  const haus = typ === 'sprueche';
  const burg = typ === 'burgmauer';
  const r = haus ? 0.84 : burg ? 0.98 : buegel ? 1.23 : 1.04;
  const h = buegel ? 0.72 : haus ? 0.82 : 1.01;
  F.lathe(0, 0, 0, [[r, 0.09], [r, h], [r + 0.055, h], [r + 0.055, h + 0.14], [r - 0.27, h + 0.14], [r - 0.27, 0.14]], STONE, { seg: 32 });
  b.W.pool(0, 0.19, 0, r - 0.26, SURF, { seg: 32 });
  if (burg || typ === 'bruchstein') {
    for (let j = 0; j < 5; j++) kreis(14, r - 0.029, (x, z, a, i) => b.at(x, 0.1 + j * 0.18, z, a, () => {
      F.rbox(0, 0, 0, r * 0.44, 0.177, 0.14, 0.013, i % 3 ? STONE : CITY.slate);
    }), j * Math.PI / 14);
    if (burg) for (const k of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2 + i; j++) {
      F.rbox(k * (0.54 + 0.44 * i), 0.09 + j * 0.34, -1.09, 0.44, 0.331, 0.39, 0.043, STONE);
    }
  }
  if (typ === 'siedler') {
    F.box(0, 0.1, 1.51, 2.92, 0.035, 0.42, CITY.woodDark);
    for (const k of [-1, 1]) hausAmBrunnen(b, k * 1.37, -1.19, -k * 0.35, 1.02);
  }
  if (buegel) {
    for (let i = 0; i < 20; i++) {
      const punkt = (a) => [1.11 * Math.cos(a), h + 0.11 + 1.81 * Math.sin(a), 0];
      F.rod(punkt(i * Math.PI / 20), punkt((i + 1) * Math.PI / 20), 0.048, IRON);
    }
  } else if (haus) {
    kreis(4, 1.18, (x, z, a) => b.at(x, 0.09, z, a, () => {
      F.box(0, 1.58, 0, 2.39, 0.31, 0.088, CITY.woodDark);
      for (let i = 0; i < 3; i++) F.box(0, 1.64 + 0.084 * i, 0.047, 1.39 - i * 0.16, 0.024, 0.014, PAL.steel);
    }));
    kreis(4, 1.77, (x, z) => F.cyl(x, 0.09, z, 0.092, 0.092, 2.04, CITY.wood), Math.PI / 4);
    F.frust(0, 2.04, 0, 2.89, 2.89, 0.21, 0.21, 0.98, PAL.darkMetal, { bottom: true });
    F.ball(0, 3.09, 0, 0.113, CITY.gold);
  } else {
    for (const k of [-1, 1]) F.box(k * (r - 0.09), 0.81, 0, 0.14, 1.46, 0.17, CITY.wood);
    F.rod([-r, 2.03, 0], [r + 0.14, 2.03, 0], 0.093, CITY.woodDark, { caps: true });
    F.rod([r + 0.11, 2.03, 0], [r + 0.11, 1.69, 0], 0.049, IRON);
    F.rod([r + 0.11, 1.69, 0], [r + 0.33, 1.69, 0], 0.053, CITY.wood);
    if (typ === 'bruchstein') F.frust(0, 2.19, 0, 2.86, 1.7, 2.86, 0.11, 0.54, CITY.slate, { bottom: true });
  }
  if (haus) F.rod([-1.22, 1.98, 0], [1.22, 1.98, 0], 0.074, CITY.woodDark);
  F.cyl(0, h + 0.33, 0, 0.02, 0.02, (buegel ? 2.61 : 2.04) - h - 0.33, CITY.wood);
  figureAt(b, 0, h - 0.23, 0, 0.19, 0.59);
  return [0.19, haus ? 3.22 : 2.81];
}

export function hausAmBrunnen(b, x, z, a, s) {
  b.xf([x, 0.09, z], [0, a, 0], s, () => {
    b.F.box(0, 0, 0, 0.91, 1.14, 0.66, PAL.birch);
    b.F.frust(0, 1.11, 0, 1.04, 0.84, 0.033, 0.81, 0.42, PAL.red, { bottom: true });
    b.F.box(0, 0, 0.34, 0.19, 0.48, 0.02, CITY.woodDark);
    for (const k of [-1, 1]) for (const y of [0.26, 0.72]) b.F.box(k * 0.26, y, 0.34, 0.164, 0.23, 0.03, CITY.slate);
  });
}

function ecken(b, pass) {
  const doppel = pass.extra === 'eisenplatten';
  const wy = doppel ? 0.6 : 0.76;
  for (const x of doppel ? [-1.59, 1.59] : [0]) b.at(x, 0, 0, 0, () => {
    const n = doppel ? 6 : 8;
    const r = doppel ? 1.26 : 2.67;
    const aussen = r * Math.cos(Math.PI / n);
    const w = 2 * r * Math.sin(Math.PI / n);
    becken(b, r, wy, n);
    kreis(n, aussen + 0.055, (u, v, a) => b.at(u, 0, v, a, () => {
      if (doppel) {
        b.F.box(0, 0.14, 0, w + 0.065, 0.53, 0.11, IRON);
        for (const k of [-1, 0, 1]) b.xf([0.34 * k, 0.41, 0.068], [0, 0, Math.PI / 4], 1, () => b.F.box(0, -0.104, 0, 0.21, 0.21, 0.047, PAL.steel));
      } else if (!b.lod) {
        for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) {
          const s = j % 2 ? 0.47 : 0;
          b.F.box(((i + 0.5 + s) / 6 - 0.5) * w, 0.14 + 0.14 * j, 0, w / 6 - 0.016, 0.131, 0.088, (i + j) % 4 ? CITY.brickDark : 0x7d3524);
        }
      }
    }));
    figureAt(b, 0, 0.31, 0, 0, doppel ? 1.54 : 2.13);
    kreis(doppel ? 2 : 4, 0, (u, v, a) => spout(b, a, 0.18, wy + 0.47, wy, { len: 0.21, v: doppel ? 0.76 : 2.09 }));
  });
  return [wy, doppel ? 1.97 : 2.54];
}

function pavillon(b, pass) {
  const F = b.F;
  const alt = pass.extra === 'kurpark';
  const n = alt ? 8 : 6;
  const r = alt ? 2.38 : 2.07;
  const a0 = Math.PI / n + (alt ? 0 : 0.23);
  const wy = 0.73;
  kreis(n, r, (x, z) => {
    F.lathe(x, 0.09, z, [[0.21, 0], [0.21, 0.22], [0.14, 0.31], [0.14, 2.46], [0.22, 2.52], [0.22, 2.64]], alt ? STONE : PAL.steel, { seg: 10 });
  }, a0);
  b.dach(() => F.lathe(0, 2.68, 0, [[r + 0.4, 0], [r + 0.39, 0.18], [r + 0.17, 0.21], [0.23, alt ? 1.34 : 0.39]], alt ? CITY.slate : PAL.conifer[0], { seg: n, a0, bottom: true, facet: true }));
  if (alt) F.ball(0, 4.1, 0, 0.21, CITY.gold);
  if (alt) {
    becken(b, 1.45, wy, n);
    sockel(b, 0, 0, 1.07, 0.24);
    figureAt(b, 0, 1.07, 0, 0, 0.46);
    kreis(4, 0, (x, z, a) => spout(b, a, 0.18, 1.02, wy, { len: 0.21, v: 1.35 }));
  } else {
    trog(b, 0, 0, 2.8, 1.09, wy);
    for (const x of [-0.67, 0.67]) {
      F.cyl(x, wy, -0.39, 0.049, 0.042, 0.79, IRON);
      b.at(x, 0, -0.39, 0, () => spout(b, 0, 0.07, 1.51, wy, { len: 0.24, v: 0.36 }));
      F.cyl(x, wy - 0.16, 0.08, 0.18, 0.18, 0.18, STONE);
      figureAt(b, x, wy + 0.02, 0.08, 0, 0.31);
    }
  }
  return [wy, alt ? 4.37 : 3.19];
}

function trinken(b) {
  const F = b.F;
  F.lathe(0, 0, 0, [[0.43, 0.09], [0.43, 0.24], [0.22, 0.32], [0.21, 0.78], [0.68, 0.93], [0.68, 1.09], [0.51, 1.09], [0.41, 0.97]], STONE, { seg: 24 });
  b.W.pool(0, 1.03, 0, 0.47, SURF);
  F.cyl(0, 1.03, -0.44, 0.051, 0.04, 0.28, IRON);
  bogen(b, [0, 1.31, -0.44], [0, 1.48, 1.19], 1.03, 0.023);
  figureAt(b, 0.58, 1.09, 0, 0, 0.25);
  return [1.03, 1.51];
}

export const QUELLEN = {
  taufe: lauf, feldstein: lauf, pyramidenkopf: lauf, pilgrim: lauf, esche: lauf, bruecke: lauf, jurakalk: lauf, heilquelle: lauf,
  eisen: pumpe, rhein: pumpe, linden: pumpe,
  bruchstein: schacht, sprueche: schacht, burgmauer: schacht, siedler: schacht, kirchgasse: schacht,
  alteLiebe: ecken, eisenplatten: ecken, kurpark: pavillon, ausschank: pavillon, trinken,
};
