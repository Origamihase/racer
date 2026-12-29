// Brunnen nach Fotos der Originale, Teil 5 (Issue 538). Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { TAU, STONE, IRON, SURF, FLOOR, figureAt, spout } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { plushFigure } from './plueschfigur.js';
import { grau, roh, erz, stufen, wanne, zaun, speier, teller } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { ink } = CITY;
const HAAR = CITY.hair[0];
const paar = [-1, 1];

/** Eine Figur in eigener Haltung (plueschfigur.js), s = 1: 1,65 m hoch. */
const mensch = (b, x, y, z, ry, s, opt, mat = 'dunkel') => erz(b, mat, () => b.xf([x, y, z], [0, ry, 0], s, () => plushFigure(b, { lean: true, hair: { style: 'curly', col: HAAR }, ...opt })));

/** Schlichtes Steinfigürchen für Gruppen und Nischen, h Meter hoch, Blick nach +z. i wechselt die Haltung der Arme. */
function steinfigur(b, x, y, z, ry, h, i = 0, col = STONE) {
  const { F } = b;
  b.xf([x, y, z], [0, ry, 0], h, () => b.organisch(() => {
    F.lathe(0, 0, 0, [[0.2, 0], [0.15, 0.3], [0.13, 0.5], [0.17, 0.68], [0.07, 0.78]], col, { seg: b.lod ? 5 : 8, sz: 0.8, ks: [0.8, 0.92, 0.98, 1.05, 1] });
    F.ball(0, 0.87, 0.01, 0.12, col, { ws: b.lod ? 5 : 8, hs: b.lod ? 3 : 5, k: 1.05 });
    if (b.lod) return;
    F.ball(0, 0.92, -0.04, 0.125, col, { ws: 7, hs: 3, k: 0.84 });
    for (const k of paar) {
      const hoch = (i + (k > 0 ? 1 : 0)) % 3 === 0;
      F.rod([k * 0.15, 0.68, 0], hoch ? [k * 0.3, 0.92, 0.1] : [k * 0.13, 0.42, 0.18], 0.048, col, { seg: 5, caps: true });
    }
  }));
}

/** Liegender Löwe, Blick nach +z, s = Länge in Metern. */
function liegeloewe(b, x, y, z, ry, s, mat = 'dunkel') {
  erz(b, mat, () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const g = grau(180);
    F.ball(0, 0.2, -0.16, 0.2, g, { ws: 9, hs: 6, sz: 1.9 });
    F.ball(0, 0.42, 0.18, 0.25, grau(150), { ws: 9, hs: 6, sy: 1.1, sz: 0.85 });
    F.ball(0, 0.47, 0.33, 0.15, g, { ws: 9, hs: 6 });
    F.ball(0, 0.42, 0.46, 0.08, grau(205), { ws: 7, hs: 4 });
    for (const k of paar) {
      F.rod([k * 0.13, 0.1, 0.12], [k * 0.13, 0.06, 0.56], 0.065, g, { seg: 7, caps: true });
      F.ball(k * 0.17, 0.15, -0.38, 0.16, g, { ws: 7, hs: 5 });
      if (!b.lod) F.ball(k * 0.06, 0.51, 0.45, 0.022, ink, { ws: 5, hs: 3 });
      if (!b.lod) F.ball(k * 0.14, 0.62, 0.24, 0.05, g, { ws: 6, hs: 3 });
    }
  })));
}

/** Pferdekopf mit Hals, Blick nach +z, s = Höhe in Metern. */
function pferdekopf(b, x, y, z, ry, s, mat = 'dunkel', v = 190) {
  erz(b, mat, () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const g = grau(v);
    F.rod([0, 0, -0.12], [0, 0.74, 0.02], 0.27, g, { r1: 0.17, seg: b.lod ? 6 : 10 });
    F.ball(0, 0.74, 0.04, 0.18, g, { ws: 9, hs: 6 });
    F.rod([0, 0.75, 0.05], [0, 0.45, 0.5], 0.165, g, { r1: 0.1, seg: b.lod ? 6 : 10 });
    F.ball(0, 0.44, 0.51, 0.11, grau(v + 25), { ws: 8, hs: 5 });
    if (b.lod) return;
    for (const k of paar) {
      F.cyl(k * 0.09, 0.87, 0, 0.055, 0.008, 0.2, g, { seg: 5 });
      F.ball(k * 0.13, 0.72, 0.18, 0.032, ink, { ws: 5, hs: 3 });
    }
    for (let i = 0; i < 5; i++) F.ball(0, 0.84 - i * 0.16, -0.15 - i * 0.035, 0.09, grau(v - 50), { ws: 6, hs: 4, sx: 0.6, sy: 1.3 });
  })));
}

/**
 * Umriss aus Bögen, von der Mitte aus gesehen: loben = [[Winkel, Abstand, Radius], …]. Gibt eine Funktion zurück, die für die
 * Richtung a den Abstand des Rands nennt. f streckt die Bögen, die Mitten bleiben.
 */
const umriss = (loben) => (a, f = 1) => Math.max(...loben.map(([w, d, r]) => {
  const q = r * f;
  const s = d * sin(a - w);
  return q > Math.abs(s) ? d * cos(a - w) + Math.sqrt(q * q - s * s) : 0;
}));
/** Wand mit diesem Umriss, prof = [[f, y, Helligkeit], …] von unten nach oben. */
function wulst(b, um, prof, col = STONE, seg = 72) {
  const ws = b.lod ? 28 : seg;
  b.F.netz(ws, prof.length - 1, (i, j) => {
    const a = (i * TAU) / ws;
    const r = um(a, prof[j][0]);
    return [sin(a) * r, prof[j][1], cos(a) * r, prof[j][2] ?? 1];
  }, col, { mitte: [0, prof[0][1], 0], kugel: 0 });
}
/** Ebene Fläche mit diesem Umriss auf Höhe y, als Wasser oder als Stein. */
function flaeche(b, um, f, y, col, wasser = null, seg = 72) {
  const n = b.lod ? 28 : seg;
  const ecke = [[0, 0, 1]];
  const idx = [];
  let weit = 0;
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n;
    const r = um(a, f);
    weit = Math.max(weit, r);
    ecke.push([sin(a) * r, cos(a) * r, 0]);
    idx.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  ecke[0][2] = weit;
  if (wasser) b.W.poolNetz(0, y, 0, ecke, idx, weit, SURF, { hit: wasser, rings: 0.8 });
  else b.F.mesh(ecke.flatMap(([x, z]) => [x, y, z]), null, idx, col, {});
}
/** Stufe mit diesem Umriss von y0 bis y1. */
function stufe(b, um, f, y0, y1, col = STONE, seg = 72) {
  wulst(b, um, [[f, y0, 0.78], [f, y1 - 0.025, 0.95]], col, seg);
  wulst(b, um, [[f, y1 - 0.025, 0.98], [f - 0.02, y1, 1.02]], col, seg);
  flaeche(b, um, f - 0.02, y1, col, null, seg);
}

// Fontaine de l’Obélisque: achteckiges Becken, hoher Sockel mit Herkulesmasken, vier liegende Löwen, darüber der Obelisk.
function arles(b) {
  const { F } = b;
  stufen(b, 8, [3.95], 0.12);
  const wy = 0.72;
  wanne(b, 3.5, 0.19, wy, { n: 8, t: 0.34 });
  F.frust(0, 0.3, 0, 2.5, 2.5, 1.95, 1.95, 0.66, STONE, { k: 0.9 });
  F.box(0, 0.96, 0, 1.72, 1.6, 1.72, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    F.box(0, 1.12, 0.87, 1.24, 1.28, 0.05, STONE, { k: 0.86, bottom: true });
    F.box(0, 1.19, 0.9, 1.08, 1.14, 0.05, STONE, { k: 1.05, bottom: true });
    // der bärtige Herkules unter dem Löwenfell
    erz(b, 'dunkel', () => {
      speier(b, 0, 0.93, 1.78, 2.1, wy, 0.95, grau(190));
      F.ball(0, 1.52, 1.0, 0.17, grau(150), { ws: 8, hs: 5, sy: 1.2, sz: 0.6 });
      for (const k of paar) F.rod([k * 0.33, 1.92, 0.97], [k * 0.3, 1.36, 0.98], 0.07, grau(170), { seg: 6, r1: 0.05, caps: true });
    });
  });
  F.box(0, 2.56, 0, 1.98, 0.13, 1.98, STONE, { k: 0.88, bottom: true });
  F.box(0, 2.69, 0, 2.36, 0.17, 2.36, STONE, { k: 1.04, bottom: true });
  F.frust(0, 2.86, 0, 2.28, 2.28, 1.3, 1.3, 0.26, STONE, { k: 0.98 });
  F.box(0, 3.12, 0, 1.16, 0.26, 1.16, STONE, { k: 1.03 });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    liegeloewe(b, sin(a) * 1.12, 2.92, cos(a) * 1.12, a, 0.86);
  }
  roh(b, () => {
    F.frust(0, 3.38, 0, 1.0, 1.0, 0.46, 0.46, 5.3, PAL.granite);
    F.frust(0, 8.68, 0, 0.46, 0.46, 0.03, 0.03, 0.36, PAL.granite, { k: 1.06 });
  });
  return [wy, 9.0];
}

// Lullusbrunnen: Achteck aus Sandstein mit breitem Fuß, achteckiger Pfeiler mit dunklen Löwenköpfen, ein Kranz roter
// Geranien und auf dem Sockel der Bischof.
function hersfeld(b) {
  const { F } = b;
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[2.7, 0.09], [2.7, 0.17], [2.68, 0.19]], STONE, { ...acht, ks: [0.7, 0.82, 0.86] });
  const wy = 1.14;
  F.lathe(0, 0, 0, [[2.2, 0.19], [2.2, 0.34], [2.06, 0.46]], STONE, { ...acht, top: false, ks: [0.8, 0.9, 0.96] });
  wanne(b, 1.98, 0.3, wy, { n: 8, t: 0.27 });
  F.lathe(0, 0, 0, [[0.5, 0.7], [0.5, 1.3], [0.43, 1.36], [0.4, 2.5], [0.62, 2.72]], STONE, { ...acht, ks: [0.8, 0.92, 0.95, 1, 0.95] });
  erz(b, 'dunkel', () => { for (let i = 0; i < 4; i++) speier(b, i * PI / 2, 0.41, 2.02, 0.85, wy, 0.62, grau(120)); });
  // Der Blumenkasten rundum: vom Frühjahr bis in den Herbst hängen die Geranien darüber
  roh(b, () => {
    F.lathe(0, 2.66, 0, [[0.5, 0], [0.7, 0.02], [0.86, 0.2], [0.8, 0.2]], PAL.darkMetal, { ...acht, bottom: true });
    b.organisch(() => kreis(b.lod ? 9 : 15, 0.78, (x, z, a, i) => {
      F.ball(x, 2.86 + 0.03 * (i % 2), z, 0.2, CITY.leafDark, { ws: 7, hs: 4, sy: 0.75 });
      if (!b.lod) for (const [d, e, y] of [[0.12, 0.07, 2.98], [0.15, -0.09, 2.92], [0.17, 0.02, 2.79], [-0.06, 0.05, 3.0]]) F.ball(x + sin(a) * d + cos(a) * e, y, z + cos(a) * d - sin(a) * e, 0.085, PAL.red, { ws: 6, hs: 4, k: 0.9 + 0.12 * (i % 3) });
    }));
  });
  F.lathe(0, 0, 0, [[0.46, 2.84], [0.4, 3.12], [0.36, 3.2]], STONE, { ...acht, k: 0.88 });
  F.box(0, 3.18, 0, 0.56, 0.34, 0.56, STONE, { k: 0.82 });
  F.box(0, 3.52, 0, 0.7, 0.1, 0.7, STONE, { k: 0.9, bottom: true });
  figureAt(b, 0, 3.62, 0, 0, 1.55);
  return [wy, 5.3];
}

// Marktbrunnen: runde Mauer aus rotem Sandstein, darin der zweistöckige Pfeiler mit Eckfiguren, Löwenköpfen und Nischen.
// An schmiedeeisernen Armen läuft das Wasser, oben steht Georg mit der Lanze.
function bensheim(b) {
  const { F } = b;
  stufen(b, 0, [2.66], 0.1);
  const wy = 0.86;
  wanne(b, 2.44, 0.18, wy, { t: 0.2 });
  F.box(0, 0.5, 0, 1.44, 0.7, 1.44, STONE, { k: 0.92 });
  F.frust(0, 1.2, 0, 1.44, 1.44, 1.06, 1.06, 0.14, STONE, { k: 1.02 });
  F.box(0, 1.34, 0, 0.98, 1.06, 0.98, STONE);
  F.box(0, 2.4, 0, 1.2, 0.09, 1.2, STONE, { k: 0.88, bottom: true });
  F.box(0, 2.49, 0, 1.42, 0.1, 1.42, STONE, { k: 1.06, bottom: true });
  F.frust(0, 2.59, 0, 1.3, 1.3, 0.92, 0.92, 0.14, STONE);
  F.box(0, 2.73, 0, 0.84, 1.12, 0.84, STONE);
  F.box(0, 3.85, 0, 1.0, 0.09, 1.0, STONE, { k: 0.9, bottom: true });
  F.box(0, 3.94, 0, 1.14, 0.08, 1.14, STONE, { k: 1.06, bottom: true });
  F.frust(0, 4.02, 0, 0.94, 0.94, 0.66, 0.66, 0.34, STONE, { k: 0.97 });
  const hell = CITY.sand;
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      b.at(0, 1.98, 0.5, 0, () => {
        F.ball(0, 0, 0, 0.2, STONE, { ws: 10, hs: 6, sz: 0.55, k: 0.9 });
        F.ball(0, -0.05, 0.09, 0.1, STONE, { ws: 8, hs: 5 });
        if (!b.lod) kreis(9, 0.19, (x, y) => F.ball(x, y, 0.02, 0.06, STONE, { ws: 6, hs: 4, k: 0.82 }));
        if (!b.lod) for (const k of paar) F.ball(k * 0.07, 0.06, 0.1, 0.022, ink, { ws: 5, hs: 3 });
      });
      // Nische mit Figur
      const p = [[-0.21, 2.86], [0.21, 2.86], [0.21, 3.44]];
      for (let j = 1; j < 6; j++) p.push([0.21 * cos(j * PI / 6), 3.44 + 0.21 * sin(j * PI / 6)]);
      p.push([-0.21, 3.44]);
      F.extrude(p, 0.4, 0.445, STONE, { k: 0.58 });
      for (const k of paar) F.box(k * 0.3, 2.82, 0.42, 0.1, 0.94, 0.08, STONE, { k: 1.06, bottom: true });
      roh(b, () => steinfigur(b, 0, 2.84, 0.46, 0, 0.74, i, hell));
      // der Arm aus Schmiedeeisen, vorn fällt das Wasser herab
      roh(b, () => {
        F.rod([0, 1.62, 0.48], [0, 1.72, 1.3], 0.03, IRON, { seg: 6 });
        F.rod([0, 1.72, 1.3], [0, 1.66, 1.5], 0.03, IRON, { seg: 6, caps: true });
        F.rod([0, 1.42, 0.48], [0, 1.68, 1.02], 0.02, IRON, { seg: 5 });
        if (!b.lod) for (const [y, z, r] of [[1.46, 0.86, 0.12], [1.9, 0.94, 0.15], [1.86, 1.24, 0.1], [2.08, 0.72, 0.1]]) b.xf([0, y, z], [0, 0, PI / 2], 1, () => F.torus(0, 0, 0, r, 0.018, IRON, { seg: 12, tube: 4 }));
      });
      bogen(b, [0, 1.62, 1.51], [0, -0.05, 0.12], wy, 0.032);
    });
    const a = PI / 4 + i * PI / 2;
    F.cyl(sin(a) * 0.78, 1.2, cos(a) * 0.78, 0.19, 0.17, 0.24, STONE, { seg: 8, k: 0.95 });
    roh(b, () => steinfigur(b, sin(a) * 0.78, 1.44, cos(a) * 0.78, a, 0.92, i + 1, hell));
  }
  figureAt(b, 0, 4.36, 0, 0, 1.6);
  return [wy, 6.0];
}

// Neptunbrunnen: flache Stufen im Oval, darin ein runder Block aus grünem Stein, über den das Wasser fällt. Auf den beiden
// Quadern zwei Pferdeköpfe und Neptun mit dem Dreizack, am Rand Meereswesen aus Bronze.
function bremen(b, pass, rnd) {
  const { F } = b;
  const R = [4.05, 3.78, 3.52];
  R.forEach((r, i) => F.lathe(0, 0, 0, [[r, 0.09 + i * 0.1], [r, 0.17 + i * 0.1], [r - 0.03, 0.19 + i * 0.1], [r - 0.42, 0.19 + i * 0.1]], STONE, { seg: b.lod ? 20 : 52, sz: 0.86, top: false, ks: [0.74, 0.9, 1, 1] }));
  const wy = 0.32;
  F.lathe(0, 0, 0, [[3.12, 0.39], [3.12, 0.14], [0.02, 0.13]], STONE, { seg: b.lod ? 20 : 52, sz: 0.86, top: false, ks: [0.85, 0.7, 0.7] });
  b.W.pool(0, wy, 0, 3.11, SURF, { sz: 0.86, seg: b.lod ? 20 : 52, hit: 2.3 });
  // die beiden langen Bänke am Rand
  for (const [x, z, ry] of [[-2.6, -1.55, 0.72], [2.75, 1.2, 0.95]]) b.at(x, 0, z, ry, () => F.box(0, 0.36, 0, 1.75, 0.42, 0.42, STONE));
  const y1 = 1.12;
  roh(b, () => {
    const G = PAL.granite;
    F.lathe(0, 0, 0, [[1.5, 0.13], [1.5, 0.52], [1.98, 0.6], [2.02, y1 - 0.03], [1.98, y1]], G, { seg: b.lod ? 18 : 44, sz: 0.84, ks: [0.55, 0.6, 0.75, 0.95, 1.05] });
    F.box(-0.42, y1 - 0.02, 0.18, 1.35, 0.92, 0.98, G, { k: 1.02 });
    F.box(0.72, y1 - 0.02, -0.12, 0.86, 0.76, 0.86, G, { k: 0.9 });
  });
  b.W.pool(0, y1 + 0.035, 0, 1.96, SURF, { sz: 0.84, seg: b.lod ? 18 : 44, hit: 1.4 });
  // Vorhang rundum
  kreis(b.lod ? 14 : 34, 1, (x, z, a, i) => bogen(b, [x * 2.0, y1 + 0.02, z * 1.69], [sin(a) * (0.3 + 0.06 * (i % 3)), 0.04, cos(a) * (0.3 + 0.06 * (i % 3))], wy, 0.06));
  for (const [x, z, h] of [[-0.95, 0.98, 0.5], [-0.35, 1.12, 0.62], [0.3, 1.02, 0.5], [1.05, 0.78, 0.75], [1.5, 0.25, 0.62], [-1.42, 0.2, 0.55], [0.9, -0.98, 0.6]]) duese(b, x, z, y1 + 0.035, h, rnd, 0.085);
  pferdekopf(b, -0.78, y1 + 0.89, 0.24, 0.05, 1.0, 'dunkel', 235);
  pferdekopf(b, -0.1, y1 + 0.89, 0.12, 0.42, 0.96, 'dunkel', 235);
  // Neptun wächst wie eine Säule aus dem Stein, die Hand hält den Dreizack wie einen Zweig
  erz(b, 'dunkel', () => b.organisch(() => F.lathe(0.72, y1 + 0.73, -0.12, [[0.34, 0], [0.37, 0.35], [0.33, 0.8], [0.3, 0.98]], grau(120), { seg: b.lod ? 8 : 14, sz: 0.8, ks: [0.85, 1, 1.05, 1] })));
  mensch(b, 0.72, y1 + 1.02, -0.12, 0.1, 1.02, {
    dress: true, pose: { ar: [0.3, 0.92, 0.22], al: [-0.3, -0.9, 0.3], fr: [0.1, 0.064, 0.01], fl: [-0.1, 0.064, 0.01] },
    extra: (bb, P) => {
      const [x, y, z] = P.hands[0];
      bb.F.rod([x - 0.05, y - 0.22, z], [x + 0.06, y + 0.4, z], 0.028, IRON, { seg: 6 });
      for (const d of [-0.24, 0.02, 0.28]) bb.F.rod([x + 0.06, y + 0.4, z], [x + 0.06 + d, y + 0.78 - 0.06 * Math.abs(d), z], 0.024, IRON, { seg: 5, r1: 0.012, caps: true });
      bb.F.ball(P.head[0], P.head[1] - 0.15, P.head[2] + 0.13, 0.16, HAAR, { ws: 9, hs: 5, sy: 1.1, sz: 0.75 });
    },
  });
  // Eine Flosse hängt über den Rand, zwei Wesen sitzen im Wasser
  erz(b, 'dunkel', () => b.organisch(() => {
    const zug = [[1.05, 1.22, 1.28, 0.17], [1.35, 1.2, 1.42, 0.19], [1.68, 0.92, 1.5, 0.15], [1.95, 0.55, 1.56, 0.08], [2.12, 0.42, 1.62, 0.05]];
    for (let i = 1; i < zug.length; i++) F.rod(zug[i - 1].slice(0, 3), zug[i].slice(0, 3), zug[i - 1][3], grau(150), { r1: zug[i][3], seg: 8, caps: true });
    for (const k of paar) F.rod([2.1, 0.43, 1.61], [2.36, 0.36, 1.62 + k * 0.2], 0.06, grau(150), { r1: 0.03, seg: 6, caps: true });
    for (const [x, z, ry, h] of [[2.55, 0.35, 0.9, 0.8], [-2.45, 0.55, -1.0, 0.72]]) b.xf([x, wy - 0.12, z], [0, ry, 0], h, () => {
      F.lathe(0, 0, 0, [[0.36, 0], [0.34, 0.3], [0.24, 0.7], [0.12, 0.9]], grau(130), { seg: 9, ks: [0.85, 0.95, 1, 1] });
      F.ball(0, 1.0, 0.05, 0.19, grau(150), { ws: 9, hs: 6 });
      F.rod([0, 0.18, 0.2], [0.1, 0.12, 0.75], 0.13, grau(130), { r1: 0.05, seg: 7, caps: true });
    });
  }));
  return [wy, 4.1];
}

// Fontaine du Titan: eine Grotte aus Tuff mit Pan und zwei Trägerinnen, darüber weiße Pferde und der Bronzeriese mit der Kugel.
function beziers(b) {
  const { F } = b;
  const wy = 0.42;
  wanne(b, 3.98, 0.09, wy, { sz: 0.94, t: 0.24 });
  const z0 = -1.25;
  const tuff = PAL.rindePalme[1];
  roh(b, () => {
    b.organisch(() => {
      // Felsbrocken am Fuß und an beiden Seiten
      const n = b.lod ? 7 : 15;
      for (let i = 0; i < n; i++) {
        const a = -1.35 + (2.7 * i) / (n - 1);
        F.ball(sin(a) * 2.12, 0.42 + 0.05 * (i % 3), z0 + cos(a) * 2.12, 0.36 + 0.06 * (i % 3), PAL.rindePalme[0], { ws: 7, hs: 5, sy: 0.7, k: 0.86 + 0.08 * (i % 3) });
      }
      for (const k of paar) for (let j = 0; j < (b.lod ? 4 : 7); j++) F.ball(k * (2.05 + 0.12 * (j % 2)), 0.5 + j * 0.42, z0 - 0.15 - 0.12 * (j % 3), 0.52 - 0.03 * j, tuff, { ws: 7, hs: 5, k: 0.8 + 0.07 * (j % 3) });
    });
    F.lathe(0, 0, z0, [[1.98, 0.12], [1.9, 2.72]], tuff, { seg: 12, facet: true, a0: PI / 12, a1: PI / 12 + TAU, top: false, ks: [0.78, 0.95] });
    // Kranz unter dem Becken, von ihm tropft es herab
    F.lathe(0, 0, z0, [[1.92, 2.66], [2.14, 2.8], [2.18, 3.06], [2.06, 3.12]], tuff, { seg: b.lod ? 16 : 36, bottom: true, ks: [0.72, 0.9, 1.06, 1.05] });
    if (!b.lod) kreis(26, 2.16, (x, z, a, i) => F.ball(x, 2.92 + 0.05 * (i % 2), z + z0, 0.11, i % 4 ? tuff : PAL.crown[2], { ws: 6, hs: 4, sy: 1.4, k: 0.95, laub: false }));
  });
  const vorn = z0 + 1.9 * cos(PI / 12);
  // die Nische mit dem Mund des Pan
  roh(b, () => {
    const q = [[-0.44, 0.6], [0.44, 0.6], [0.44, 1.72]];
    for (let j = 1; j < 8; j++) q.push([0.44 * cos(j * PI / 8), 1.72 + 0.44 * sin(j * PI / 8)]);
    q.push([-0.44, 1.72]);
    F.extrude(q, vorn + 0.0, vorn + 0.08, PAL.walnut, { k: 0.8 });
    for (let j = 0; j < 7; j++) b.xf([0, 1.72, vorn + 0.1], [0, 0, (j - 3) * PI / 7.4], 1, () => F.box(0, 0.44, 0, 0.21, 0.32 + 0.06 * (j % 2), 0.16, j % 2 ? PAL.granite : tuff, { k: 1.08, bottom: true }));
    for (const k of paar) for (let j = 0; j < 4; j++) F.box(k * 0.54, 0.55 + j * 0.3, vorn + 0.08, 0.24, 0.28, 0.16, j % 2 ? PAL.granite : tuff, { k: 1.05, bottom: true });
  });
  erz(b, 'stein', () => {
    F.lathe(0, 0, vorn + 0.18, [[0.2, 0.55], [0.13, 0.7], [0.12, 1.02], [0.26, 1.16]], grau(190), { seg: 9 });
    F.ball(0, 1.42, vorn + 0.2, 0.25, grau(200), { ws: 10, hs: 6, sz: 0.7 });
    F.ball(0, 1.25, vorn + 0.28, 0.2, grau(165), { ws: 9, hs: 5, sy: 1.2, sz: 0.7 });
    for (const k of paar) {
      F.rod([k * 0.13, 1.6, vorn + 0.2], [k * 0.27, 1.78, vorn + 0.2], 0.06, grau(180), { r1: 0.02, seg: 6, caps: true });
      F.ball(k * 0.09, 1.46, vorn + 0.37, 0.03, ink, { ws: 5, hs: 3 });
    }
    F.ball(0, 1.3, vorn + 0.42, 0.05, ink, { ws: 6, hs: 4 });
  });
  bogen(b, [0, 1.29, vorn + 0.46], [0, 0.1, 0.62], wy, 0.06);
  for (const k of paar) b.at(0, 0, z0, k * PI / 6 * 1.12, () => {
    roh(b, () => F.box(0, 0.45, 1.98, 0.42, 0.42, 0.42, PAL.granite, { k: 1.1 }));
    erz(b, 'stein', () => {
      steinfigur(b, 0, 0.86, 2.02, 0, 1.52, k > 0 ? 1 : 3, grau(200));
      F.box(0, 2.36, 2.0, 0.44, 0.34, 0.36, grau(180), { bottom: true });
    });
  });
  // tropfender Vorhang
  const m = b.lod ? 7 : 17;
  for (let i = 0; i < m; i++) {
    const a = -1.2 + (2.4 * i) / (m - 1);
    if (Math.abs(a) < 0.16) continue;
    bogen(b, [sin(a) * 2.2, 2.98, z0 + cos(a) * 2.2], [sin(a) * 0.42, 0.05, cos(a) * 0.42], wy, 0.018);
  }
  // oben: weißes Becken, Muschelsockel, Pferde und Atlas
  erz(b, 'stein', () => {
    F.lathe(0, 0, z0, [[1.72, 3.08], [1.78, 3.3], [1.62, 3.3], [1.56, 3.14]], grau(210), { seg: b.lod ? 16 : 36, top: false, ks: [0.85, 1.05, 1, 0.8] });
    b.organisch(() => {
      F.lathe(0, 0, z0, [[0.82, 3.1], [0.6, 3.5], [0.5, 4.1], [0.62, 4.6], [0.5, 4.86]], grau(200), { seg: b.lod ? 8 : 14, ks: [0.8, 0.92, 0.95, 1.05, 1] });
      for (const [y, r, n, g] of [[3.42, 0.74, 7, 0.26], [4.0, 0.56, 6, 0.22], [4.62, 0.62, 8, 0.2]]) if (!b.lod || y > 4.5) kreis(n, r, (x, z, a, i) => F.ball(x, y + 0.07 * (i % 2), z + z0, g, grau(215), { ws: 7, hs: 5, sy: 1.25 }), y);
    });
  });
  b.W.pool(0, 3.24, z0, 1.6, SURF, { hit: 1, r0: 0.7 });
  for (const [x, z, ry, neig] of [[-1.12, 0.62, PI - 0.35, 0.42], [1.12, 0.62, 0.35, 0.42], [-1.2, -0.45, PI + 0.4, 0.3], [1.2, -0.45, -0.4, 0.3]]) erz(b, 'stein', () => b.xf([x, 3.26, z0 + z], [0, ry, neig], 0.86, () => {
    // Pferde, die sich aus dem Wasser aufbäumen
    b.organisch(() => {
      const g = grau(220);
      F.ball(0, 0.46, 0, 0.24, g, { ws: 9, hs: 6, sx: 1.75 });
      F.rod([0.28, 0.52, 0], [0.5, 0.95, 0], 0.17, g, { r1: 0.11, seg: 8 });
      F.ball(0.5, 0.97, 0, 0.13, g, { ws: 8, hs: 5 });
      F.rod([0.5, 0.97, 0], [0.76, 0.84, 0], 0.12, g, { r1: 0.075, seg: 8, caps: true });
      for (const k of paar) {
        F.rod([0.3, 0.4, k * 0.12], [0.64, 0.42, k * 0.14], 0.075, g, { r1: 0.06, seg: 6 });
        F.rod([0.64, 0.42, k * 0.14], [0.68, 0.18, k * 0.14], 0.06, g, { r1: 0.05, seg: 6, caps: true });
        F.cyl(0.46, 1.06, k * 0.07, 0.035, 0.006, 0.13, g, { seg: 4 });
        if (!b.lod) F.ball(0.58, 0.97, k * 0.115, 0.022, ink, { ws: 5, hs: 3 });
      }
      F.rod([-0.36, 0.44, 0], [-0.42, 0.0, 0], 0.17, g, { r1: 0.2, seg: 8 });
    });
  }));
  figureAt(b, 0, 4.84, z0, 0, 2.5);
  return [wy, 7.4, true];
}

// Hugenottenbrunnen: weites Oval, darin die Pyramide aus Felsen, an der sich Dutzende Figuren drängen. Links und rechts
// steigt je eine hohe Fontäne.
function erlangen(b, pass, rnd) {
  const { F } = b;
  const wy = 0.44;
  wanne(b, 4.15, 0.09, wy, { sz: 0.8, t: 0.34 });
  const lagen = [[0.3, 1.34, 9, 0.46], [0.86, 1.06, 8, 0.46], [1.5, 0.86, 7, 0.42], [2.1, 0.66, 6, 0.36], [2.66, 0.46, 5, 0.3], [3.14, 0.28, 4, 0.24]];
  b.organisch(() => {
    F.lathe(0, 0, 0, [[1.2, 0.2], [0.95, 1.3], [0.55, 2.5], [0.24, 3.5], [0.26, 3.9]], STONE, { seg: b.lod ? 8 : 12, facet: true, ks: [0.6, 0.7, 0.8, 0.95, 1] });
    lagen.forEach(([y, r, n, g], j) => kreis(n, r, (x, z, a, i) => F.ball(x, y + 0.08 * (i % 3), z, g, STONE, { ws: 6, hs: 4, sy: 0.85 + 0.2 * (i % 2), k: 0.76 + 0.1 * ((i + j) % 3) }), j * 0.7));
  });
  // Unten stehen Hugenotten im Kreis, darüber die Götter
  kreis(8, 1.52, (x, z, a, i) => steinfigur(b, x, 0.5, z, a, 1.02 + 0.08 * (i % 3), i), PI / 8);
  kreis(8, 1.52, (x, z, a, i) => { if (i % 2) F.ball(x * 0.95, 1.68, z * 0.95, 0.32, STONE, { ws: 7, hs: 4, sy: 0.4, k: 1.05 }); }, PI / 8);
  kreis(6, 1.02, (x, z, a, i) => steinfigur(b, x, 1.62, z, a, 0.86, i + 1), 0.2);
  kreis(5, 0.66, (x, z, a, i) => steinfigur(b, x, 2.5, z, a, 0.7, i), 0.5);
  // dunkle Spalten, durch die man in den Felsen sieht
  roh(b, () => kreis(5, 1.12, (x, z, a) => b.at(x, 0, z, a, () => F.ball(0, 1.28, 0.2, 0.17, PAL.walnut, { ws: 7, hs: 5, sy: 1.5 })), 0.62));
  F.ball(0, 3.92, 0, 0.3, STONE, { ws: 8, hs: 4, sy: 0.4, k: 1.04 });
  figur(b, 'herzog', 0, 3.98, 0, 0, 1.12, 'stein'); // im selben Stein wie der Fels
  for (const k of paar) duese(b, k * 2.95, 0, wy, 2.7, rnd, 0.08);
  kreis(6, 1.62, (x, z, a) => bogen(b, [x * 0.93, 1.08, z * 0.93], [sin(a) * 0.5, 0.15, cos(a) * 0.5], wy, 0.024), PI / 8 + 0.38);
  return [wy, 5.1];
}

// Erzherzog-Johann-Brunnen: Terrasse aus hellem Stein mit vier Treppen, dazwischen vier halbrunde Becken. Darüber sitzen auf
// schwarzen Sockeln die vier Flüsse, hinter dem Gitter steht der Erzherzog.
function graz(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[7.2, 0.09], [7.2, 0.24], [7.15, 0.27], [0.02, 0.28]], STONE, { seg: 16, facet: true, a0: PI / 16, a1: PI / 16 + TAU, top: false, ks: [0.62, 0.74, 0.86, 0.84] });
  const y1 = 1.5;
  F.lathe(0, 0, 0, [[4.72, 0.27], [4.72, 0.45], [4.6, 0.5], [4.6, y1 - 0.16], [4.76, y1 - 0.1], [4.76, y1], [0.02, y1 + 0.01]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, top: false, ks: [0.82, 0.92, 0.96, 1, 1.03, 1.06, 0.98] });
  const wy = 0.72;
  const schwarz = PAL.darkMetal;
  const vorn = 4.6 * cos(PI / 8);
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      // halbrundes Becken vor der Wand
      const o = { seg: b.lod ? 10 : 24, a0: -PI / 2, a1: PI / 2, sz: 0.86 };
      F.lathe(0, 0, vorn, [[1.72, 0.27], [1.72, 0.36], [1.6, 0.46], [1.7, 0.66], [1.78, 0.8], [1.54, 0.8], [1.5, 0.46], [0.02, 0.44]], [STONE, STONE, STONE, STONE, STONE, STONE, FLOOR, FLOOR], { ...o, top: false, ks: [0.78, 0.88, 0.92, 1, 1.06, 0.95, 0.85, 0.85] });
      b.W.pool(0, wy, vorn, 1.51, SURF, { ...o, hit: 0.6 });
      for (const k of paar) {
        // Voluten neben dem Becken
        F.box(k * 1.86, 0.27, vorn + 0.24, 0.34, 1.04, 0.52, STONE, { k: 0.97 });
        F.rod([k * 1.86 - 0.19, 1.2, vorn + 0.36], [k * 1.86 + 0.19, 1.2, vorn + 0.36], 0.17, STONE, { seg: 10, caps: true });
      }
      for (const x of [-0.5, 0, 0.5]) {
        F.box(x, 1.12, vorn + 0.03, 0.2, 0.12, 0.12, STONE, { k: 0.8, bottom: true });
        bogen(b, [x, 1.17, vorn + 0.1], [x * 0.3, 0.05, 0.85], wy, 0.045);
      }
      // schwarzer Sockel mit der sitzenden Flussfigur
      roh(b, () => {
        F.box(0, y1, 3.62, 1.12, 0.2, 1.0, schwarz, { k: 0.8 });
        F.box(0, y1 + 0.2, 3.6, 0.92, 0.78, 0.84, schwarz, { k: 1.1 });
        F.box(0, y1 + 0.98, 3.6, 1.1, 0.1, 1.0, schwarz, { k: 0.95, bottom: true });
      });
      erz(b, 'dunkel', () => F.ball(0, y1 + 1.16, 3.5, 0.46, grau(130), { ws: 9, hs: 5, sy: 0.62, sz: 0.9 }));
      const h = [[-0.5, 0.3, 0.81], [0.1, 0.62, 0.77], [-0.3, -0.5, 0.8], [0.35, 0.2, 0.9]][i];
      mensch(b, 0, y1 + 0.86, 3.46, 0, 1.12, {
        dress: true, hair: { style: i % 2 ? 'bob' : 'bun', col: HAAR }, pose: { ar: [0.2, -0.5, 0.8], al: h, sit: true },
        extra: (bb, P) => { if (i === 0) bb.F.lathe(P.hands[0][0], P.hands[0][1] - 0.1, P.hands[0][2], [[0.05, 0], [0.12, 0.14], [0.06, 0.28], [0.1, 0.34]], grau(150), { seg: 8, bottom: true }); },
      });
    });
    // Treppe über die Ecke der Terrasse
    b.at(0, 0, 0, i * PI / 2 + PI / 4, () => {
      for (let j = 0; j < 6; j++) F.box(0, 0.27, 4.4 + (5 - j) * 0.24, 2.5, 0.205 * (j + 1), 0.25, STONE, { k: 0.94 + 0.05 * (j % 2) });
      for (const k of paar) {
        F.box(k * 1.42, 0.27, 4.85, 0.34, 1.02, 1.5, STONE, { k: 1.02 });
        F.box(k * 1.42, 0.27, 5.72, 0.44, 0.78, 0.36, STONE, { k: 0.95 });
      }
    });
  }
  // das Gitter, davor geht man die Treppen hinauf
  zaun(b, 8, 2.85, y1, 0.74, { ranken: true, dicht: 0.3 });
  roh(b, () => {
    F.box(0, y1, 0, 2.5, 0.26, 2.5, schwarz, { k: 0.75 });
    F.box(0, y1 + 0.26, 0, 2.2, 0.3, 2.2, schwarz, { k: 0.9 });
    F.frust(0, y1 + 0.56, 0, 1.95, 1.95, 1.6, 1.6, 0.26, schwarz);
    F.box(0, y1 + 0.82, 0, 1.46, 1.52, 1.46, schwarz, { k: 1.08 });
    F.box(0, y1 + 2.34, 0, 1.72, 0.14, 1.72, schwarz, { k: 0.85, bottom: true });
    F.box(0, y1 + 2.48, 0, 1.96, 0.13, 1.96, schwarz, { k: 1.15, bottom: true });
    F.box(0, y1 + 2.61, 0, 1.2, 0.24, 1.2, schwarz, { k: 0.95 });
  });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    erz(b, 'dunkel', () => {
      steinfigur(b, sin(a) * 1.1, y1 + 0.86, cos(a) * 1.1, a, 1.32, i, grau(190));
      b.at(0, 0, 0, i * PI / 2, () => F.box(0, y1 + 1.06, 0.745, 0.8, 1.0, 0.05, grau(110), { bottom: true }));
    });
  }
  mensch(b, 0, y1 + 2.85, 0, 0, 1.3, {
    pose: { ar: [-0.35, -0.25, 0.9], al: [-0.5, -0.8, 0.3], fr: [0.12, 0.064, 0.12], fl: [-0.1, 0.064, -0.04] }, hair: { style: 'bald', col: HAAR },
    // der lange Mantel hängt über die Schultern
    extra: (bb) => { for (const [a0, a1, k] of [[1.35, TAU - 1.35, 0.85], [TAU - 1.35, 1.35, 0.6]]) bb.F.lathe(0, 0.12, -0.02, [[0.38, 0], [0.33, 0.5], [0.24, 0.88]], HAAR, { seg: 12, a0, a1, top: false, k: k + 0.6, facet: k < 0.7 }); },
  });
  return [wy, 6.4];
}

// Havis Amanda: rundes Becken aus rotem Granit mit vier Seelöwen auf dem Rand. In der Mitte trägt ein Felsen aus Bronze die
// flache Schale, darauf vier Fische und die Meerjungfrau, die sich noch einmal umdreht.
function helsinki(b) {
  const { F } = b;
  const wy = 0.82;
  wanne(b, 3.55, 0.09, wy, { t: 0.36 });
  // die vier Seelöwen, jeder auf seinem Vorsprung, speien zur Mitte
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    b.at(0, 0, 0, a, () => {
      F.box(0, 0.09, 3.6, 1.12, 0.77, 0.92, STONE, { k: 0.96 });
      F.box(0, 0.86, 3.58, 1.2, 0.07, 0.98, STONE, { k: 1.05, bottom: true });
      erz(b, 'bronze', () => b.xf([0, 0.93, 3.55], [0, PI + 0.25, 0], 0.92, () => b.organisch(() => {
        const g = grau(95);
        const rumpf = [[0.12, -0.38, 0.13], [0.2, -0.12, 0.2], [0.33, 0.12, 0.22], [0.62, 0.22, 0.17], [0.86, 0.24, 0.13], [0.97, 0.31, 0.12]];
        rumpf.forEach(([y, z, r], j) => { if (j) F.rod([0, rumpf[j - 1][0], rumpf[j - 1][1]], [0, y, z], rumpf[j - 1][2], g, { r1: r, seg: b.lod ? 6 : 10 }); });
        F.ball(0, 0.98, 0.32, 0.13, g, { ws: 9, hs: 6 });
        F.rod([0, 0.99, 0.36], [0, 1.03, 0.52], 0.09, g, { r1: 0.055, seg: 8, caps: true });
        F.ball(0, 0.13, -0.36, 0.14, g, { ws: 8, hs: 5 });
        for (const k of paar) {
          F.rod([k * 0.15, 0.32, 0.18], [k * 0.36, 0.05, 0.34], 0.085, g, { r1: 0.05, seg: 6, caps: true });
          F.rod([k * 0.05, 0.1, -0.42], [k * 0.24, 0.05, -0.68], 0.075, g, { r1: 0.03, seg: 6, caps: true });
          if (!b.lod) F.ball(k * 0.1, 1.03, 0.4, 0.024, ink, { ws: 5, hs: 3 });
        }
      })));
      bogen(b, [-0.13, 1.9, 3.02], [0.15, 0.9, -1.9], wy, 0.028);
    });
  }
  // Betonhügel, Felsen mit Tang, Schaft
  roh(b, () => F.lathe(0, 0, 0, [[1.75, 0.3], [1.15, 0.72], [0.88, 1.12]], PAL.granite, { seg: b.lod ? 12 : 28, ks: [0.8, 0.92, 1] }));
  erz(b, 'bronze', () => {
    const g = grau(70);
    b.organisch(() => {
      F.lathe(0, 0, 0, [[0.78, 1.06], [0.74, 1.6], [0.52, 1.72], [0.46, 2.1], [0.62, 2.3]], g, { seg: b.lod ? 9 : 18, ks: [0.8, 1.05, 0.9, 1, 0.9] });
      for (const [y, r, n, h] of [[1.24, 0.74, 10, 0.26], [1.54, 0.7, 11, 0.2]]) if (!b.lod) kreis(n, r, (x, z, a, i) => F.ball(x, y + 0.05 * (i % 3), z, h, grau(80 + 25 * (i % 2)), { ws: 6, hs: 4, sx: 0.75, sy: 1.25, sz: 0.75 }), y);
    });
    F.lathe(0, 2.26, 0, [[0.5, 0], [1.1, 0.07], [1.36, 0.14], [1.4, 0.24], [1.3, 0.25], [1.22, 0.17], [0.05, 0.14]], [g, g, g, g, g, FLOOR, FLOOR], { seg: b.lod ? 16 : 44, bottom: true, top: false, ks: [0.8, 0.9, 1.1, 1.3, 1.2, 0.9, 0.9] });
    b.organisch(() => {
      F.lathe(0, 2.36, 0, [[0.5, 0], [0.3, 0.3], [0.24, 0.72]], g, { seg: 10, ks: [0.85, 1, 1.1] });
      for (let i = 0; i < 4; i++) b.at(0, 2.4, 0, i * PI / 2, () => {
        // die Fische: Schwanz oben am Tang, Maul nach außen
        const p = [[0.72, 0.2, 0.05], [0.62, 0.36, 0.11], [0.5, 0.48, 0.15], [0.44, 0.62, 0.13]];
        p.forEach(([y, z, r], j) => { if (j) F.rod([0, p[j - 1][0], p[j - 1][1]], [0, y, z], p[j - 1][2], grau(110), { r1: r, seg: 8 }); });
        F.ball(0, 0.44, 0.62, 0.135, grau(120), { ws: 8, hs: 5 });
        F.rod([0, 0.05, 0.62], [0, 0.4, 0.6], 0.1, g, { r1: 0.06, seg: 6 });
      });
    });
  });
  const oben = 2.45;
  b.W.pool(0, oben, 0, 1.24, SURF, { hit: 0.9, r0: 0.4 });
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    bogen(b, [sin(a) * 0.75, 2.86, cos(a) * 0.75], [sin(a) * 2.3, 0.6, cos(a) * 2.3], wy, 0.026);
  }
  kreis(8, 1.4, (x, z, a) => bogen(b, [x, 2.5, z], [sin(a) * 0.3, 0.05, cos(a) * 0.3], wy, 0.02), PI / 8);
  figureAt(b, 0, 3.06, 0, 0.55, 1.75);
  return [wy, 4.9];
}

// Ludwigsbrunnen: vier große und vier kleine bauchige Schalen aus hellem Kalkstein laufen zu einer Blüte zusammen. Auf dem
// Pfeiler mit den Wappen steht Kaiser Ludwig in Kettenhaube, den Schild erhoben.
function ingolstadt(b) {
  const { F } = b;
  const loben = [];
  for (let i = 0; i < 4; i++) loben.push([i * PI / 2, 1.42, 1.0], [i * PI / 2 + PI / 4, 1.62, 0.52]);
  const um = umriss([...loben, [0, 0, 1.5]]);
  const weit = umriss([...loben.map(([a, d, r]) => [a, d, r + (r > 0.8 ? 0.5 : 0.35)]), [0, 0, 1.6]]);
  stufe(b, weit, 1.24, 0.09, 0.25);
  stufe(b, weit, 1.02, 0.25, 0.41);
  const wy = 1.3;
  wulst(b, um, [[0.86, 0.4, 0.72], [0.88, 0.52, 0.85], [0.78, 0.6, 0.8], [0.8, 0.7, 0.84], [0.98, 0.9, 0.95], [1.06, 1.08, 1.02], [1.0, 1.26, 0.98]]);
  wulst(b, um, [[1.0, 1.26, 0.92], [1.1, 1.3, 1], [1.1, 1.38, 1.06]]);
  wulst(b, um, [[1.1, 1.38, 1.05], [0.9, 1.39, 1.04]]);
  wulst(b, um, [[0.9, 1.39, 0.95], [0.86, 1.0, 0.8]]);
  flaeche(b, um, 0.86, 1.0, FLOOR);
  flaeche(b, um, 0.89, wy, null, 1.6);
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[0.86, 0.95], [0.86, 1.62], [0.72, 1.76], [0.62, 1.86], [0.6, 3.36], [0.7, 3.46], [0.86, 3.56], [0.86, 3.68]], STONE, { ...acht, ks: [0.78, 0.86, 0.9, 0.95, 1, 0.94, 1.02, 1.06] });
  for (let i = 0; i < 4; i++) {
    erz(b, 'dunkel', () => b.at(0, 0, 0, i * PI / 2, () => {
      const z = 0.6 * cos(PI / 8);
      b.F.ball(0, 2.78, z, 0.25, grau(90), { ws: 12, hs: 6, sy: 1.45, sz: 0.28 });
      b.F.extrude([[-0.14, 2.96], [-0.14, 2.7], [0, 2.52], [0.14, 2.7], [0.14, 2.96]].reverse(), z + 0.05, z + 0.1, grau(190));
      b.F.ball(0, 3.14, z + 0.02, 0.1, grau(170), { ws: 8, hs: 5, sz: 0.6 });
      b.F.ball(0, 2.3, z + 0.02, 0.08, grau(150), { ws: 7, hs: 5 });
    }));
    spout(b, i * PI / 2 + PI / 4, 0.56, 2.2, wy, { len: 0.12, v: 0.75, pipe: 0.03 });
  }
  erz(b, 'dunkel', () => F.lathe(0, 3.66, 0, [[0.66, 0], [0.62, 0.1], [0.5, 0.16], [0.5, 0.3], [0.44, 0.34]], grau(200), { ...acht, bottom: true, ks: [0.85, 1, 0.95, 1, 1.05] }));
  mensch(b, 0, 4.0, 0, 0.1, 1.2, {
    dress: true, hair: null, pose: { ar: [0.42, -0.9, 0.12], al: [-0.55, 0.05, 0.83], fr: [0.14, 0.064, 0.1], fl: [-0.1, 0.064, -0.04] },
    hat: (bb, c, r) => {
      // Kettenhaube: nur das Gesicht bleibt frei
      bb.F.ball(c[0], c[1] + 0.01, c[2] - 0.03, r * 1.12, grau(150), { ws: 11, hs: 6 });
      bb.F.ball(c[0], c[1] - 0.02, c[2] + 0.09, r * 0.88, CITY.skin[0], { ws: 10, hs: 6 });
      for (const k of paar) bb.F.ball(c[0] + k * 0.09, c[1] + 0.02, c[2] + 0.3, 0.032, ink, { ws: 6, hs: 4 });
    },
    extra: (bb, P) => {
      const [x, y, z] = P.hands[1];
      bb.xf([x - 0.04, y + 0.06, z + 0.06], [0, -0.5, -0.12], 1, () => bb.F.extrude([[-0.27, 0.34], [0.27, 0.34], [0.24, -0.05], [0, -0.44], [-0.24, -0.05]], -0.02, 0.05, grau(105)));
      const [u, v, w] = P.hands[0];
      bb.F.rod([u, v + 0.1, w], [u + 0.1, 0.02, w - 0.12], 0.028, IRON, { seg: 6, r1: 0.014 });
      bb.F.rod([u - 0.11, v + 0.03, w], [u + 0.13, v + 0.05, w], 0.022, IRON, { seg: 5, caps: true });
    },
  });
  return [wy, 6.0];
}

// Veljmies: langes Becken mit hellem Granitrand und blauem Grund. Hinten steht der junge Fischer auf seinem runden Stein, um
// ihn plätschern kleine Strahlen.
function kuopio(b) {
  const { F } = b;
  const wy = 0.5;
  const [w, d] = [4.5, 6.3];
  roh(b, () => {
    F.box(0, 0.09, 0, w - 0.7, 0.26, d - 0.7, PAL.darkMetal); // schmaler dunkler Fuß, der Rand kragt aus
    F.box(0, 0.36, 0, w - 0.7, 0.03, d - 0.7, PAL.signBlue);
  });
  for (const k of paar) {
    F.box(k * (w / 2 - 0.24), 0.33, 0, 0.48, 0.24, d, STONE, { bottom: true });
    F.box(0, 0.33, k * (d / 2 - 0.24), w - 0.96, 0.24, 0.48, STONE, { bottom: true });
    if (!b.lod) roh(b, () => { for (const [z, l] of [[-1.6, 0], [0, 0], [1.6, 0]]) F.box(k * (w / 2 - 0.24), 0.571, z + l, 0.48, 0.006, 0.03, PAL.granite); });
  }
  b.W.poolRect(0, wy, 0, w - 0.96, d - 0.96, SURF, { hit: 1.2 });
  const z = -1.55;
  F.lathe(0, 0, z, [[0.5, 0.36], [0.46, 0.7], [0.5, 1.2], [0.54, 1.26]], STONE, { seg: b.lod ? 10 : 20, ks: [0.6, 0.66, 0.74, 0.8] });
  mensch(b, 0, 1.25, z, 0.1, 1.24, {
    hair: { style: 'short', col: HAAR }, pose: { ar: [0.82, -0.42, 0.35], al: [-0.42, 0.42, 0.6], fr: [0.2, 0.064, 0.16], fl: [-0.18, 0.064, -0.1] },
    extra: (bb, P) => {
      // der Fisch an der Schulter
      const [x, y, zz] = P.hands[1];
      bb.F.ball(x, y + 0.08, zz, 0.1, grau(150), { ws: 8, hs: 5, sy: 2.6, sx: 0.8, laub: false });
      for (const k of paar) bb.F.rod([x, y - 0.12, zz], [x + k * 0.1, y - 0.3, zz], 0.045, grau(150), { r1: 0.02, seg: 5, caps: true });
    },
  });
  kreis(8, 0.5, (x, zz, a) => {
    F.cyl(x, 0.42, z + zz, 0.03, 0.03, 0.3, IRON, { seg: 6 });
    bogen(b, [x, 0.72, z + zz], [sin(a) * 0.85, 1.9, cos(a) * 0.85], wy, 0.022);
  }, PI / 8);
  for (const k of paar) {
    F.cyl(k * 0.9, 0.42, 1.05, 0.04, 0.03, 0.28, IRON, { seg: 7 });
    bogen(b, [k * 0.9, 0.7, 1.05], [-k * 0.2, 2.5, 0.35], wy, 0.026);
  }
  return [wy, 3.3, true];
}

// Fonte do Rossio: rundes Becken, darin zwei Schalen aus grüner Bronze übereinander. Unten sitzen vier Gestalten, aus dem Wasser
// ragen vier Meerfrauen und schicken ihre Strahlen im hohen Bogen zur Schale.
function lissabon(b) {
  const { F } = b;
  const wy = 0.82;
  wanne(b, 4.12, 0.09, wy, { t: 0.34 });
  F.lathe(0, 0, 0, [[1.3, 0.4], [1.3, 1.12], [1.22, 1.16]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, ks: [0.8, 0.95, 1.03] });
  let y1 = 0;
  let y2 = 0;
  erz(b, 'dunkel', () => {
    const g = grau(110);
    F.lathe(0, 0, 0, [[1.12, 1.14], [1.08, 1.32], [0.5, 1.42], [0.34, 1.7], [0.3, 2.1], [0.44, 2.34], [0.7, 2.52]], g, { seg: b.lod ? 10 : 20, ks: [0.8, 0.95, 0.9, 0.95, 1, 0.95, 1.05] });
    y1 = teller(b, 2.46, 1.62, 0.44, g);
    if (!b.lod) kreis(16, 1.56, (x, z) => F.ball(x, 2.74, z, 0.07, grau(150), { ws: 6, hs: 4, sy: 1.6 }));
    F.lathe(0, 0, 0, [[0.4, y1 - 0.16], [0.36, 3.0], [0.22, 3.1], [0.17, 3.9], [0.26, 4.02]], g, { seg: 14, ks: [0.85, 1, 0.95, 1, 1.05] });
    y2 = teller(b, 3.98, 0.8, 0.26, g);
    F.lathe(0, 0, 0, [[0.2, y2 - 0.1], [0.12, 4.38], [0.22, 4.5], [0.24, 4.64], [0.1, 4.74], [0.13, 4.84], [0.02, 5.12]], grau(150), { seg: 12, bottom: true });
    kreis(4, 0.3, (x, z, a, i) => steinfigur(b, x, 3.04, z, a, 0.94, i + 1, grau(170)), PI / 4);
  });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    // die Sitzenden unter der großen Schale
    mensch(b, sin(a) * 0.62, 0.94, cos(a) * 0.62, a, 0.92, { dress: true, hair: { style: 'bob', col: HAAR }, pose: { ar: [0.3, i % 2 ? 0.3 : -0.6, 0.75], al: [-0.3, -0.62, 0.72], sit: true } });
    // die Meerfrauen im Becken: Fischleib unten, der Fisch in den Händen spritzt
    const c = i * PI / 2;
    b.at(0, 0, 0, c, () => {
      F.box(0, 0.4, 2.82, 0.8, 0.62, 0.72, STONE, { k: 0.95 });
      F.box(0, 1.02, 2.82, 0.88, 0.07, 0.8, STONE, { k: 1.05, bottom: true });
      erz(b, 'dunkel', () => b.organisch(() => {
        const s = [[0, 1.24, 2.78, 0.26], [0.34, 1.2, 2.94, 0.2], [0.42, 1.3, 2.68, 0.14], [0.34, 1.56, 2.52, 0.09], [0.3, 1.72, 2.5, 0.05]];
        s.forEach((q, j) => { if (j) F.rod(s[j - 1].slice(0, 3), q.slice(0, 3), s[j - 1][3], grau(130), { r1: q[3], seg: 8, caps: true }); });
        for (const k of paar) F.rod([0.3, 1.7, 2.5], [0.3 + k * 0.16, 1.9, 2.46], 0.05, grau(140), { r1: 0.02, seg: 5, caps: true });
      }));
      mensch(b, 0, 0.88, 2.82, PI, 0.92, {
        dress: true, hair: { style: 'bob', col: HAAR }, pose: { ar: [-0.3, 0.5, 0.75], al: [0.3, 0.5, 0.75], fr: [0.06, 0.2, 0.05], fl: [-0.06, 0.2, 0.05] },
        extra: (bb, P) => {
          const [x, y, z] = [(P.hands[0][0] + P.hands[1][0]) / 2, P.hands[0][1], P.hands[0][2]];
          bb.F.rod([x, y - 0.16, z - 0.05], [x, y + 0.26, z + 0.02], 0.1, grau(160), { r1: 0.065, seg: 8, caps: true });
        },
      });
      bogen(b, [0, 2.32, 2.34], [0, 5.4, -1.15], y1, 0.04);
    });
  }
  // Tropfen von beiden Schalen
  kreis(b.lod ? 8 : 16, 1.62, (x, z, a) => bogen(b, [x, y1 + 0.05, z], [sin(a) * 0.22, 0.04, cos(a) * 0.22], wy, 0.022), 0.1);
  kreis(8, 0.8, (x, z, a) => bogen(b, [x, y2 + 0.03, z], [sin(a) * 0.2, 0.04, cos(a) * 0.2], y1, 0.018), 0.2);
  return [wy, 5.1];
}

// Timmermann-Brunnen: gemauerter Trog, vorn rund, nach hinten in Stufen schmaler und höher. Aus dem Findling quillt das Wasser.
// Otto Timmermann steht daneben und erzählt, zwei Kinder sitzen auf dem Rand und hören zu.
function luebeck(b) {
  const { F } = b;
  const rot = PAL.brick;
  const innen = CITY.falu;
  // drei Abschnitte von vorn nach hinten: Mitte z, Länge, halbe Breite, Höhe des Rands
  const teile = [[0.35, 1.0, 1.24, 0.62], [-0.6, 0.9, 1.02, 0.86], [-1.65, 1.2, 0.8, 1.1]];
  const wy = 0.52;
  const zf = 0.85;
  // Ziegelreihen: abwechselnd helle und dunkle Steine
  const mauer = (x, z, l, h, ry) => b.at(x, 0, z, ry, () => {
    roh(b, () => {
      const reihen = Math.max(2, Math.round((h - 0.13) / 0.15));
      const rh = (h - 0.17) / reihen;
      for (let j = 0; j < reihen; j++) {
        const n = b.lod ? 1 : Math.max(1, Math.round(l / 0.3));
        for (let i = 0; i < n; i++) F.box(-l / 2 + (l / n) * (i + 0.5), 0.09 + j * rh, 0, l / n, rh, 0.2, rot, { k: 0.86 + 0.13 * ((i * 2 + j * 3) % 4) / 2 });
      }
    });
    F.box(0, h - 0.08, 0, l + 0.02, 0.09, 0.28, STONE, { k: 1.04, bottom: true });
  });
  teile.forEach(([z, l, x, h], i) => {
    for (const k of paar) mauer(k * (x - 0.1), z, l, h, k * PI / 2);
    // Querstück, wo es schmaler wird
    if (i) for (const k of paar) b.at(k * (teile[i - 1][2] + x) / 2, 0, z + l / 2 - 0.02, 0, () => {
      roh(b, () => F.box(-k * 0.1, 0.09, 0, teile[i - 1][2] - x + 0.18, h - 0.17, 0.18, rot, { k: 0.95 }));
      F.box(-k * 0.1, h - 0.075, 0, teile[i - 1][2] - x + 0.24, 0.085, 0.26, STONE, { bottom: true });
    });
  });
  mauer(0, -2.2, 1.38, 1.1, 0);
  // das vordere Rund
  const m = b.lod ? 6 : 12;
  for (let i = 0; i < m; i++) {
    const a = -PI / 2 + (PI * (i + 0.5)) / m;
    mauer(sin(a) * 1.14, zf + cos(a) * 1.14, 2 * 1.24 * Math.tan(PI / 2 / m), 0.62, a);
  }
  // rote Sohle in drei Stufen, darüber läuft das Wasser nach vorn
  roh(b, () => {
    F.lathe(0, 0, zf, [[1.05, 0.1], [1.05, 0.3]], innen, { seg: b.lod ? 10 : 20, a0: -PI / 2, a1: PI / 2 });
    F.box(0, 0.1, 0.42, 2.08, 0.2, 0.9, innen);
    F.box(0, 0.1, -0.56, 1.66, 0.58, 0.98, innen, { k: 1.05 });
    F.box(0, 0.1, -1.62, 1.22, 0.86, 1.12, innen, { k: 1.1 });
  });
  b.W.pool(0, wy, zf, 1.04, SURF, { seg: 24, a0: -PI / 2, a1: PI / 2, hit: 0.5 });
  b.W.poolRect(0, wy, 0.4, 2.06, 0.9, SURF, { offen: true });
  b.W.poolRect(0, 0.72, -0.56, 1.64, 0.96, SURF, { hit: 0.3 });
  b.W.poolRect(0, 1.0, -1.62, 1.2, 1.1, SURF, { hit: 0.4 });
  for (const x of b.lod ? [-0.4, 0.4] : [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) {
    bogen(b, [x, 0.73, -0.07], [0, 0.04, 0.4], wy, 0.055);
    bogen(b, [x * 0.8, 1.01, -1.05], [0, 0.04, 0.35], 0.72, 0.05);
  }
  roh(b, () => b.organisch(() => {
    F.ball(0, 1.32, -1.5, 0.42, PAL.rindePalme[0], { ws: b.lod ? 7 : 11, hs: b.lod ? 5 : 8, sy: 1.35, sz: 0.85, k: 0.85 });
  }));
  kreis(5, 0.08, (x, z, a) => bogen(b, [x, 1.86, z - 1.5], [sin(a) * 0.55, 0.75, cos(a) * 0.5], 1.0, 0.026), 0.3);
  // Otto Timmermann, eine Hand auf der Mauer
  mensch(b, 1.45, 0.09, -1.3, -0.75, 1.16, {
    hair: { style: 'short', col: PAL.frame }, pose: { ar: [-0.15, -0.35, 0.92], al: [-0.55, -0.42, 0.72], fr: [0.11, 0.064, 0.02], fl: [-0.11, 0.064, 0] },
    // die lange Jacke
    extra: (bb) => bb.T.lathe(0, 0.42, 0, [[0.25, 0], [0.235, 0.3]], 0xffffff, { seg: 12, top: false, bottom: true }),
  });
  // Das Mädchen auf der linken, der Junge auf der rechten Mauer
  mensch(b, -0.92, 0.42, -0.5, PI / 2 + 0.25, 0.9, { hair: { style: 'pony', col: HAAR }, pose: { ar: [0.5, -0.75, 0.2], al: [-0.2, -0.6, 0.78], sit: true } });
  mensch(b, 1.12, 0.19, 0.62, -PI / 2 - 0.5, 0.92, { hair: { style: 'short', col: HAAR }, pose: { ar: [0.05, -0.5, 0.86], al: [-0.05, -0.5, 0.86], sit: true } });
  // Seine Stiefel stehen neben der Mauer
  erz(b, 'dunkel', () => { for (const k of paar) { F.cyl(1.56 + k * 0.09, 0.1, 0.05 + k * 0.05, 0.075, 0.085, 0.3, grau(110), { seg: 8 }); F.ball(1.62 + k * 0.09, 0.14, 0.12 + k * 0.05, 0.085, grau(110), { ws: 7, hs: 4, sz: 1.4, sy: 0.7 }); } });
  return [wy, 2.1, true];
}

export const ORIGINALE5 = {
  Arles: arles, 'Bad Hersfeld': hersfeld, Bensheim: bensheim, Bremen: bremen, 'Béziers': beziers, Erlangen: erlangen,
  Graz: graz, Helsinki: helsinki, Ingolstadt: ingolstadt, Kuopio: kuopio, Lissabon: lissabon, 'Lübeck': luebeck,
};
