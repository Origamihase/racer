// Brunnen nach Fotos der Originale, Teil 5 (Issue 538). Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { TAU, STONE, IRON, SURF, FLOOR, figureAt, spout } from './brunnen-formen.js';
import { kreis, bogen, bogenduese, duese, figur } from './brunnen-bauteile.js';
import { plushFigure } from './plueschfigur.js';
import { grau, roh, erz, stufen, wanne, passbecken, seiten, schaft, delfin, zaun, speier, teller, wasserUmriss } from './brunnen-original-teile.js';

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
    F.frust(0, 3.38, 0, 0.94, 0.94, 0.46, 0.46, 3.0, PAL.granite);
    F.frust(0, 6.38, 0, 0.46, 0.46, 0.03, 0.03, 0.36, PAL.granite, { k: 1.06 });
  });
  return [wy, 6.74];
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
  const y1 = 1.26;
  F.lathe(0, 0, 0, [[4.72, 0.27], [4.72, 0.45], [4.6, 0.5], [4.6, y1 - 0.16], [4.76, y1 - 0.1], [4.76, y1], [0.02, y1 + 0.01]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, top: false, ks: [0.82, 0.92, 0.96, 1, 1.03, 1.06, 0.98] });
  const wy = 0.72;
  const schwarz = PAL.darkMetal;
  const vorn = 4.6 * cos(PI / 8);
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      // halbrundes Becken vor der Wand
      const o = { seg: b.lod ? 10 : 24, a0: -PI / 2, a1: PI / 2, sz: 0.86 };
      F.lathe(0, 0, vorn, [[1.72, 0.27], [1.72, 0.36], [1.6, 0.46], [1.7, 0.66], [1.78, 0.8], [1.54, 0.8], [1.5, 0.46], [0.02, 0.44]], [STONE, STONE, STONE, STONE, STONE, STONE, FLOOR, FLOOR], { ...o, top: false, ks: [0.78, 0.88, 0.92, 1, 1.06, 0.95, 0.85, 0.85] });
      b.W.pool(0, wy, vorn + 0.03, 1.49, SURF, { ...o, hit: 0.6 });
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
      for (let j = 0; j < 6; j++) F.box(0, 0.27, 4.4 + (5 - j) * 0.24, 2.5, 0.165 * (j + 1), 0.25, STONE, { k: 0.94 + 0.05 * (j % 2) });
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
      F.cyl(sin(a) * 1.1, y1 + 0.8, cos(a) * 1.1, 0.34, 0.34, 0.08, grau(120), { seg: 10, bottom: true });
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
  const rund = Array.from({ length: 13 }, (_, i) => [1.04 * sin(-PI / 2 + i * PI / 12), zf + 1.04 * cos(-PI / 2 + i * PI / 12)]);
  wasserUmriss(b, wy, [...rund, [1.04, -0.05], [-1.04, -0.05]], [0, 0.72], { hit: 0.5 });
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
  // Ein Paar Stiefel steht neben der Mauer
  erz(b, 'dunkel', () => { for (const k of paar) { F.cyl(1.56 + k * 0.09, 0.1, 0.05 + k * 0.05, 0.075, 0.085, 0.3, grau(110), { seg: 8 }); F.ball(1.62 + k * 0.09, 0.14, 0.12 + k * 0.05, 0.085, grau(110), { ws: 7, hs: 4, sz: 1.4, sy: 0.7 }); } });
  return [wy, 2.1, true];
}

// Fontaine Pradier: in der Mitte ein hoher Block mit vier vorspringenden Pfeilern, dazwischen auf kannelierten Füßen vier runde
// Schalen mit Löwenköpfen. Darüber sitzen vier Flüsse mit ihren Krügen, ganz oben steht die Stadt mit der Mauerkrone.
function nimes(b) {
  const { F } = b;
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[4.18, 0.09], [4.18, 0.15], [4.15, 0.17]], STONE, { ...acht, ks: [0.72, 0.84, 0.9] });
  const wy = 0.52;
  wanne(b, 3.98, 0.12, wy, { n: 8, t: 0.4 });
  // der mittlere Block mit den vier Pfeilern
  F.frust(0, 0.3, 0, 2.05, 2.05, 1.84, 1.84, 1.75, STONE, { k: 0.9 });
  F.box(0, 2.05, 0, 2.02, 0.12, 2.02, STONE, { k: 0.86, bottom: true });
  F.box(0, 2.17, 0, 2.2, 0.16, 2.2, STONE, { k: 1.03, bottom: true });
  F.frust(0, 2.33, 0, 1.3, 1.3, 1.12, 1.12, 1.42, STONE);
  F.box(0, 3.75, 0, 1.24, 0.1, 1.24, STONE, { k: 0.88, bottom: true });
  F.box(0, 3.85, 0, 1.42, 0.11, 1.42, STONE, { k: 1.05, bottom: true });
  F.lathe(0, 0, 0, [[0.56, 3.96], [0.56, 4.02], [0.5, 4.08], [0.46, 4.24]], STONE, { seg: b.lod ? 8 : 16, ks: [0.9, 1, 1, 1.03] });
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      F.box(0, 0.3, 1.1, 0.78, 0.5, 0.66, STONE, { k: 0.84 });
      F.box(0, 0.8, 1.08, 0.62, 1.36, 0.52, STONE, { k: 0.98 });
      F.box(0, 2.16, 1.16, 0.76, 0.19, 0.88, STONE, { k: 1.06, bottom: true });
      F.box(0, 2.34, 0.86, 0.62, 0.54, 0.5, STONE, { k: 0.94 });
      const kopf = [{ style: 'bob' }, { style: 'curly' }, { style: 'bun' }, { style: 'short' }][i];
      const arm = [{ ar: [-0.2, 0.35, 0.75], al: [-0.3, -0.72, 0.62] }, { ar: [0.42, -0.75, 0.4], al: [0.1, -0.35, 0.92] }, { ar: [0.3, -0.7, 0.62], al: [0.25, 0.3, 0.85] }, { ar: [0.15, -0.5, 0.85], al: [-0.5, -0.7, 0.35] }][i];
      mensch(b, 0, 2.35, 0.94, 0, 1.12, { dress: true, hair: { ...kopf, col: HAAR }, pose: { ...arm, sit: true } }, 'stein');
      // der liegende Krug unter den Knien, aus ihm läuft das Wasser weit nach vorn
      erz(b, 'stein', () => F.rod([0, 2.52, 1.16], [0, 2.47, 1.68], 0.15, grau(190), { r1: 0.09, seg: 9, caps: true }));
      bogen(b, [0, 2.45, 1.69], [0, 0.1, 1.45], wy, 0.045);
    });
    b.at(0, 0, 0, i * PI / 2 + PI / 4, () => {
      // Schale auf kanneliertem Fuß
      const z = 1.92;
      F.box(0, 0.3, z, 0.86, 0.36, 0.86, STONE, { k: 0.82 });
      F.lathe(0, 0, z, [[0.4, 0.66], [0.38, 0.76], [0.28, 0.88], [0.25, 1.22], [0.32, 1.34], [0.3, 1.4]], STONE, { seg: b.lod ? 8 : 16, facet: true, ks: [0.8, 0.95, 0.9, 1, 1.04, 0.9] });
      F.lathe(0, 0, z, [[0.3, 1.38], [0.7, 1.48], [0.9, 1.62], [0.94, 1.7], [1.0, 1.72], [1.02, 1.82], [0.86, 1.83], [0.82, 1.68], [0.02, 1.66]], [STONE, STONE, STONE, STONE, STONE, STONE, FLOOR, FLOOR], { seg: b.lod ? 14 : 32, top: false, bottom: true, ks: [0.72, 0.84, 0.92, 0.88, 1, 1.05, 1.02, 0.85, 0.85] });
      b.W.pool(0, 1.78, z, 0.84, SURF, { hit: 0.4, seg: b.lod ? 14 : 32 });
      kreis(4, 0.99, (x, zz, a) => {
        const w = a;
        if (cos(w) < -0.4) return;
        b.at(x, 1.67, z + zz, w, () => {
          F.ball(0, 0, 0, 0.13, STONE, { ws: 8, hs: 5, sz: 0.7, k: 0.92 });
          F.ball(0, -0.03, 0.07, 0.065, STONE, { ws: 7, hs: 4, k: 1.05 });
        });
        bogen(b, [x + sin(w) * 0.13, 1.63, z + zz + cos(w) * 0.13], [sin(w) * 0.36, 0.05, cos(w) * 0.36], wy, 0.024);
      });
      // bärtige Maske zwischen den Sitzenden
      F.ball(0, 2.58, 0.98, 0.26, STONE, { ws: 10, hs: 6, sz: 0.8 });
      F.ball(0, 2.66, 0.94, 0.3, STONE, { ws: 9, hs: 5, sy: 0.75, sz: 0.8, k: 0.82 });
      F.ball(0, 2.42, 1.08, 0.19, STONE, { ws: 8, hs: 5, sy: 1.0, k: 0.85 });
      if (!b.lod) for (const k of paar) F.ball(k * 0.09, 2.6, 1.17, 0.028, STONE, { ws: 5, hs: 3, k: 0.5 });
    });
  }
  // die Stadt Nîmes: langes Kleid, ein Tempelchen als Krone, der Schild an ihrer Seite
  mensch(b, 0, 4.23, 0, 0, 1.34, {
    dress: true, hair: { style: 'bob', col: HAAR }, pose: { ar: [0.3, -0.92, 0.16], al: [-0.28, -0.85, 0.4], fr: [0.09, 0.064, 0.02], fl: [-0.09, 0.064, 0.02] },
    hat: (bb, c, r) => {
      const y = c[1] + r * 0.86;
      bb.F.box(c[0], y, c[2], 0.3, 0.05, 0.24, grau(190), { bottom: true });
      for (const k of paar) for (const m of paar) bb.F.box(c[0] + k * 0.11, y + 0.05, c[2] + m * 0.08, 0.05, 0.1, 0.05, grau(200));
      bb.F.box(c[0], y + 0.15, c[2], 0.3, 0.04, 0.24, grau(190), { bottom: true });
      bb.F.extrude([[c[0] - 0.15, y + 0.19], [c[0] + 0.15, y + 0.19], [c[0], y + 0.28]], c[2] - 0.12, c[2] + 0.12, grau(200));
    },
    extra: (bb) => {
      // das Kleid reicht bis zum Boden, links lehnt der Schild
      bb.T.lathe(0, 0, 0, [[0.3, 0], [0.25, 0.3], [0.24, 0.42]], 0xffffff, { seg: 12, top: false, ks: [0.8, 0.95, 1] });
      bb.xf([-0.34, 0.0, 0.2], [-0.12, -0.35, 0], 1, () => bb.F.extrude([[-0.19, 0.62], [0.19, 0.62], [0.19, 0.2], [0, 0], [-0.19, 0.2]], -0.03, 0.04, grau(175)));
    },
  }, 'stein');
  return [wy, 6.6];
}

// Haarmannsbrunnen: eine Felswand aus geschichtetem Kalkstein, in der Grotte schreitet der Bergmann mit Hammer und Meißel.
// Davor Stufen, das blaue Becken mit grob behauenem Rand, an beiden Seiten Pfosten und Geländer aus Stein.
function osnabrueck(b) {
  const { F } = b;
  const wy = 0.44;
  const zw = -1.55; // Vorderkante der Felswand
  // blauer Grund und Wasser im Bogen vor der Wand
  const bg = { seg: b.lod ? 12 : 28, a0: -PI / 2, a1: PI / 2 };
  const zm = -1.75;
  roh(b, () => F.lathe(0, 0, zm, [[3.3, 0.09], [3.3, 0.17], [0.02, 0.18]], PAL.signBlue, { ...bg, top: false }));
  b.W.pool(0, wy, zm, 3.29, SURF, { ...bg, hit: 1.6 });
  F.lathe(0, 0, zm, [[3.7, 0.09], [3.72, 0.4], [3.64, 0.56], [3.36, 0.58], [3.28, 0.5], [3.28, 0.12]], STONE, { ...bg, facet: true, seg: b.lod ? 8 : 14, top: false, ks: [0.72, 0.92, 1.03, 1.05, 0.9, 0.8] });
  // Die Wand: Lagen von Platten, jede etwas anders lang und tief. oben(x) = Höhe der Wand
  const oben = (x) => 4.25 - 0.95 * Math.pow(Math.abs(x) / 1.5, 1.25);
  const lagen = b.lod ? 9 : 19;
  const h = 4.05 / lagen;
  const wurf = (i, j) => ((i * 7 + j * 13 + i * j * 3) % 10) / 10;
  for (let j = 0; j < lagen; j++) {
    const y = 0.12 + j * h;
    let halb = 0;
    while (halb < 3.2 && oben(halb + 0.1) > y + h) halb += 0.1;
    if (halb < 0.25) continue;
    // In der Höhe der Grotte bleibt die Mitte frei, oben wird sie enger
    const frei = y > 1.16 && y < 3.2 ? 0.84 - 0.09 * Math.max(0, y - 2.2) - 0.07 * wurf(j, 5) : 0;
    const reihe = (von, bis, m) => {
      for (let i = 0; i < m; i++) {
        const w = (bis - von) / m;
        const v = wurf(i + (von > 0 ? 3 : 0), j);
        const tief = 0.9 + 0.05 * v;
        F.box(von + w * (i + 0.5), y, zw + 0.02 + 0.2 * v - 0.16 * y - tief / 2, w, h - 0.012, tief, STONE, { k: 0.84 + 0.2 * v, bottom: true });
      }
    };
    if (frei) for (const k of paar) reihe(Math.min(k * frei, k * halb), Math.max(k * frei, k * halb), b.lod ? 1 : Math.max(1, Math.round(halb - frei)));
    else reihe(-halb, halb, b.lod ? 2 : Math.max(2, Math.round(halb * 2)));
  }
  // die Rückwand der Grotte im Schatten
  F.box(0, 1.1, zw - 0.98, 1.9, 2.2, 0.2, STONE, { k: 0.42 });
  F.box(0.05, 3.2, zw - 0.6, 1.9, 0.15, 0.84, STONE, { k: 0.95, bottom: true });
  // Felsstufe, auf der er steht, und die Stufen davor
  F.box(0, 0.12, zw - 0.05, 1.86, 0.72, 0.9, STONE, { k: 0.84 });
  F.box(-0.06, 0.84, zw - 0.12, 1.62, 0.4, 0.86, STONE, { k: 0.94 });
  F.box(0, 0.12, zw + 0.68, 2.0, 0.5, 0.6, STONE, { k: 0.9 });
  F.box(0, 0.12, zw + 1.0, 2.12, 0.24, 0.66, STONE, { k: 0.97 });
  // die Enden des Beckenrands an der Wand
  for (const k of paar) F.box(k * 3.49, 0.09, zm - 0.01, 0.46, 0.48, 0.1, STONE, { k: 0.86 });
  // runde Pfosten am Beckenrand
  const pfosten = (x, z, hh, r) => {
    F.cyl(x, 0.12, z, r * 1.04, r, hh, STONE, { seg: b.lod ? 8 : 14, k: 0.98 });
    F.ball(x, 0.12 + hh, z, r, STONE, { ws: b.lod ? 8 : 14, hs: 4, sy: 0.75, lat: [0, PI / 2], k: 1.05 });
  };
  for (const k of paar) pfosten(k * 1.18, zw + 1.0, 0.6, 0.17);
  // Geländer an beiden Seiten: vorn und hinten ein dicker Pfosten, dazwischen kurze Säulen
  for (const k of paar) {
    const [x0, z0, x1, z1] = [k * 2.98, 0.08, k * 3.5, -1.46];
    const dreh = Math.atan2(x1 - x0, z1 - z0);
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const [x, z] of [[x0, z0], [x1, z1]]) pfosten(x, z, 1.24, 0.24);
    b.at(mx, 0, mz, dreh, () => {
      F.box(0, 0.09, 0, 0.44, 0.5, 1.4, STONE, { k: 0.88 });
      F.box(0, 1.1, 0, 0.36, 0.2, 1.5, STONE, { k: 1.04, bottom: true });
    });
    const m = b.lod ? 2 : 4;
    for (let i = 0; i < m; i++) F.cyl(x0 + (x1 - x0) * (i + 1) / (m + 1), 0.52, z0 + (z1 - z0) * (i + 1) / (m + 1), 0.09, 0.075, 0.6, STONE, { seg: 8, k: 0.96 });
  }
  // der Bergmann: weit ausholender Schritt, die Rechte mit dem Hammer hängt, die Linke hält den Meißel an den Fels
  mensch(b, 0.0, 1.24, zw - 0.02, -0.5, 1.1, {
    hair: { style: 'short', col: HAAR }, pose: { ar: [0.36, -0.88, -0.1], al: [-0.42, 0.3, 0.72], fr: [0.14, 0.064, -0.22], fl: [-0.12, 0.064, 0.26] },
    extra: (bb, P) => {
      const [x, y, z] = P.hands[0];
      bb.F.rod([x, y + 0.08, z], [x, y - 0.2, z + 0.12], 0.024, grau(120), { seg: 6, caps: true });
      bb.F.box(x, y - 0.27, z + 0.14, 0.12, 0.1, 0.22, grau(110), { bottom: true });
      const [u, v, w] = P.hands[1];
      bb.F.rod([u, v, w - 0.05], [u - 0.05, v + 0.05, w + 0.24], 0.024, grau(110), { seg: 6, r1: 0.014, caps: true });
    },
  });
  // Oben aus dem Felsen strömt das Wasser auf ihn herab, dann über die Stufen ins Becken
  for (const x of b.lod ? [-0.3, 0.4] : [-0.56, -0.2, 0.16, 0.52]) {
    bogen(b, [x, 3.22, zw - 0.14], [0, 0.03, 0.12], 1.26, 0.034);
    bogen(b, [x, 1.26, zw + 0.33], [0, 0.03, 0.85], 0.63, 0.04);
    bogen(b, [x * 1.3, 0.64, zw + 1.0], [0, 0.03, 0.9], wy, 0.045);
  }
  return [wy, 4.3, true];
}

// Bernhardusbrunnen: rote Stufen in drei Bögen, ein kräftiger Block und der taillierte Pfeiler mit dem runden Relief. An beiden
// Seiten speien Delfine in kleine Muscheln, oben sitzt Bernhard mit der Fahne auf dem Felsen.
function rastatt(b) {
  const { F } = b;
  // Umriss: vorn und hinten ein flacher Bogen, an den Seiten je einer
  const um = umriss([[0, 0.5, 1.72], [PI, 0.5, 1.72], [PI / 2, 1.75, 1.0], [-PI / 2, 1.75, 1.0], [0, 0, 1.95]]);
  const wy = 0.3;
  // flacher Wassergraben rund um die Stufen
  wulst(b, um, [[1.62, 0.09, 0.75], [1.62, 0.34, 0.95]]);
  wulst(b, um, [[1.62, 0.34, 1.03], [1.5, 0.35, 1.05]]);
  wulst(b, um, [[1.5, 0.35, 0.9], [1.5, 0.12, 0.7]]);
  flaeche(b, um, 1.5, 0.13, FLOOR);
  flaeche(b, um, 1.49, wy, null, 1.2);
  roh(b, () => wulst(b, um, [[1.26, 0.12, 0.7], [1.26, 0.4, 0.95]], PAL.granite));
  stufe(b, um, 1.3, 0.4, 0.52);
  stufe(b, um, 1.14, 0.52, 0.66);
  stufe(b, um, 0.98, 0.66, 0.8);
  // der Sockelblock mit abgeschrägten Ecken
  F.box(0, 0.8, 0, 2.3, 1.02, 1.3, STONE, { k: 0.9 });
  F.box(0, 0.8, 0, 0.94, 1.02, 1.66, STONE, { k: 0.97 });
  for (const k of paar) for (const m of paar) b.at(k * 0.78, 0, m * 0.56, k * m * PI / 5, () => F.box(0, 0.8, 0, 0.66, 1.02, 0.5, STONE, { k: 0.86 }));
  F.box(0, 1.82, 0, 2.06, 0.1, 1.5, STONE, { k: 1.06, bottom: true });
  // der taillierte Pfeiler: unten breit, in der Mitte schmal
  const kontur = [[0.92, 1.92], [0.9, 2.02], [0.76, 2.2], [0.68, 2.6], [0.66, 3.2], [0.68, 3.66]];
  for (let i = 1; i < kontur.length; i++) {
    const [w0, y0] = kontur[i - 1];
    const [w1, y1] = kontur[i];
    F.frust(0, y0, 0, w0 * 2, w0 * 1.5, w1 * 2, w1 * 1.5, y1 - y0, STONE, { k: 0.92 + 0.02 * i });
  }
  // Relief auf beiden Seiten: das runde Bild, darüber ein Engel
  for (const ry of [0, PI]) b.at(0, 0, 0, ry, () => {
    b.xf([0, 2.62, 0.5], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.31, 0.035, STONE, { seg: b.lod ? 10 : 20, tube: 5 }));
    F.ball(0, 2.62, 0.49, 0.29, STONE, { ws: 12, hs: 5, sz: 0.12, k: 0.86 });
    F.ball(0.04, 2.56, 0.52, 0.12, STONE, { ws: 7, hs: 4, sy: 1.4, sz: 0.4 });
    F.ball(0.03, 2.78, 0.53, 0.06, STONE, { ws: 6, hs: 4, sz: 0.6 });
    F.ball(-0.02, 3.14, 0.5, 0.09, STONE, { ws: 7, hs: 4, sz: 0.7, k: 1.05 });
    for (const k of paar) F.ball(k * 0.2 - 0.02, 3.08, 0.49, 0.18, STONE, { ws: 7, hs: 4, sy: 0.5, sz: 0.3, k: 0.95 });
  });
  // geschwungenes Gesims mit Engelsköpfen an den Ecken
  const g = (y, w, d, hh, k) => {
    const p = [[-w, y], [w, y], [w, y + hh]];
    for (let i = 1; i < 8; i++) { const t = 1 - (2 * i) / 8; p.push([w * t, y + hh + 0.24 * (1 - Math.pow(Math.abs(t), 2.4))]); }
    p.push([-w, y + hh]);
    F.extrude(p, -d, d, STONE, { k });
  };
  g(3.66, 0.82, 0.62, 0.1, 0.86);
  g(3.78, 0.98, 0.74, 0.12, 1.05);
  for (const k of paar) for (const m of paar) {
    F.ball(k * 0.88, 4.02, m * 0.6, 0.13, STONE, { ws: 8, hs: 6 });
    F.ball(k * 0.88, 4.07, m * 0.6 - m * 0.03, 0.135, STONE, { ws: 8, hs: 4, sy: 0.8, k: 0.8 });
    F.ball(k * 0.9, 3.92, m * 0.64, 0.14, STONE, { ws: 7, hs: 4, sy: 0.5, k: 0.95 });
  }
  for (const k of paar) b.at(0, 0, 0, k * PI / 2, () => {
    // Volute an der Seite: oben eine kleine, unten eine große Schnecke
    const p = [[0.72, 3.02, 0.13], [0.86, 2.86, 0.12], [0.88, 2.62, 0.12], [0.84, 2.38, 0.14], [0.98, 2.16, 0.17]];
    p.forEach(([z, y, r], i) => { if (i) F.rod([0, p[i - 1][1], p[i - 1][0]], [0, y, z], p[i - 1][2], STONE, { r1: r, seg: 8, caps: true }); });
    for (const [z, y, r] of [[0.78, 3.06, 0.15], [1.04, 2.06, 0.22]]) F.rod([-0.2, y, z], [0.2, y, z], r, STONE, { seg: 12, caps: true, k: 1.03 });
    delfin(b, 0, 2.02, 1.12, 0, 0.62, 'rotstein');
    // die Muschel, in die er speit
    F.lathe(0, 0, 1.72, [[0.14, 0.8], [0.18, 0.96], [0.46, 1.16], [0.5, 1.26], [0.43, 1.27], [0.38, 1.14], [0.02, 1.12]], [STONE, STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 10 : 20, top: false, ks: [0.78, 0.85, 0.95, 1.05, 1, 0.85, 0.85] });
    b.W.pool(0, 1.22, 1.72, 0.41, SURF, { hit: 0.25, seg: b.lod ? 10 : 20 });
    bogen(b, [0, 2.1, 1.46], [0, 0.05, 0.42], 1.22, 0.03);
  });
  // der Felsen, darauf Bernhard in Rüstung, rechts von ihm die Fahne
  b.organisch(() => {
    for (const [x, y, z, r] of [[0, 4.12, 0, 0.5], [-0.3, 4.22, 0.1, 0.32], [0.28, 4.24, -0.05, 0.34], [0.02, 4.4, -0.08, 0.36]]) F.ball(x, y, z, r, STONE, { ws: 8, hs: 5, sy: 0.7, k: 0.9 });
  });
  mensch(b, 0.04, 4.1, -0.02, 0.12, 1.2, {
    hair: { style: 'curly', col: HAAR }, pose: { ar: [-0.35, -0.12, 0.85], al: [-0.62, -0.3, 0.45], sit: true },
    extra: (bb, P) => {
      const [x, y, z] = P.hands[1];
      bb.F.rod([x, y - 0.6, z], [x - 0.06, y + 1.0, z - 0.02], 0.026, grau(150), { seg: 6 });
      bb.F.cyl(x - 0.06, y + 1.0, z - 0.02, 0.05, 0.005, 0.16, grau(180), { seg: 6 });
      // das eingerollte Tuch hängt an der Stange herab
      bb.F.extrude([[x - 0.04, y + 0.92], [x - 0.1, y + 0.6], [x - 0.3, y + 0.16], [x - 0.26, y - 0.22], [x - 0.08, y - 0.16], [x + 0.02, y + 0.2]].reverse(), z - 0.05, z + 0.04, grau(165));
    },
  }, 'rotstein');
  return [wy, 6.2];
}

/** Rohr mit quadratischem Querschnitt entlang [[x, y], …] in einer senkrechten Ebene (z läuft quer), an den Knicken auf Gehrung. */
function kantrohr(b, pts, s, col) {
  const { F } = b;
  const r = s / 2;
  const n = pts.length;
  const richt = (i) => {
    const [a, c] = [pts[i], pts[i + 1]];
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
    return [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
  };
  const quer = pts.map((p, i) => {
    const u = i ? richt(i - 1) : richt(0);
    const v = i < n - 1 ? richt(i) : u;
    const [mx, my] = [-(u[1] + v[1]), u[0] + v[0]];
    const l = Math.hypot(mx, my);
    const f = 1 / Math.max(0.4, (mx * -u[1] + my * u[0]) / l); // Gehrung: außen länger, innen kürzer
    return [(mx / l) * f, (my / l) * f];
  });
  const ring = (i, w) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([m, k]) => [pts[i][0] + quer[i][0] * m * w, pts[i][1] + quer[i][1] * m * w, k * w]);
  for (let i = 1; i < n; i++) {
    const [A, B] = [ring(i - 1, r), ring(i, r)];
    // jedes gerade Stück ist aus Teilen gegossen, man sieht die Fugen
    const m = b.lod ? 1 : Math.max(1, Math.round(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 0.75));
    const mitte = (P, Q, t) => P.map((v, e) => v + (Q[e] - v) * t);
    for (let e = 0; e < m; e++) for (let j = 0; j < 4; j++) {
      const q = (j + 1) % 4;
      const [t0, t1] = [e / m, (e + 1) / m];
      F.quad(mitte(A[j], B[j], t1), mitte(A[q], B[q], t1), mitte(A[q], B[q], t0), mitte(A[j], B[j], t0), col, { k: [1.08, 0.94, 0.72, 0.94][j] * (0.92 + 0.08 * ((i + e) % 3)) });
    }
  }
  // offene Enden: Rand und dunkles Inneres
  for (const [i, m] of [[0, 1], [n - 1, -1]]) {
    const [A, I] = [ring(i, r), ring(i, r * 0.66)];
    const d = richt(m > 0 ? 0 : n - 2);
    const T = I.map(([x, y, z]) => [x + d[0] * m * s * 0.5, y + d[1] * m * s * 0.5, z]);
    for (let j = 0; j < 4; j++) {
      const q = (j + 1) % 4;
      const [e, f] = m > 0 ? [q, j] : [j, q];
      F.quad(A[f], A[e], I[e], I[f], col, { k: 1 });
      F.quad(I[f], I[e], T[e], T[f], col, { k: 0.5 });
    }
    const o = m > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
    F.quad(T[o[0]], T[o[1]], T[o[2]], T[o[3]], PAL.walnut, { k: 0.7 });
  }
}

// Vaillancourt Fountain: eckige Betonröhren, geknickt und schräg aneinandergelehnt, aus den offenen Enden stürzt das Wasser in
// ein Becken mit schiefen Ecken. Dahinter steht eine braune Wand.
function sanfrancisco(b) {
  // in eigenen Maßen gebaut und dann verkleinert, damit der ganze Platz auf den Kreis passt
  const mass = 0.79;
  b.xf([0, 0.02, 0], [0, 0, 0], mass, () => roehren(b));
  return [0.02 + 0.42 * mass, 3.75, true];
}
function roehren(b) {
  const { F } = b;
  const wy = 0.42;
  const beton = PAL.concrete;
  // Becken: ein unregelmäßiges Vieleck
  const eck = [[-4.6, -2.2], [-4.9, 0.6], [-2.6, 2.7], [1.2, 3.2], [3.0, 2.6], [4.95, 0.7], [4.7, -2.2]];
  const n = eck.length;
  const innen = (f) => eck.map(([x, z]) => [x * f, z * f + (1 - f) * 0.2]);
  const [A, I] = [eck, innen(0.88)];
  roh(b, () => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      F.quad([A[i][0], 0.09, A[i][1]], [A[j][0], 0.09, A[j][1]], [A[j][0], 0.54, A[j][1]], [A[i][0], 0.54, A[i][1]], PAL.stone, { k: 0.86 });
      F.quad([A[i][0], 0.54, A[i][1]], [A[j][0], 0.54, A[j][1]], [I[j][0], 0.54, I[j][1]], [I[i][0], 0.54, I[i][1]], PAL.stone, { k: 1.05 });
      F.quad([I[j][0], 0.12, I[j][1]], [I[i][0], 0.12, I[i][1]], [I[i][0], 0.54, I[i][1]], [I[j][0], 0.54, I[j][1]], PAL.stone, { k: 0.7 });
    }
    F.poly(I.map(([x, z]) => [x, 0.13, z]), PAL.stone, { k: 0.6 });
  });
  wasserUmriss(b, wy, I, [0, 0], { hit: 1.4, rings: 0.6 });
  // die braune Wand aus stehenden Tafeln
  roh(b, () => {
    const m = b.lod ? 4 : 11;
    for (let i = 0; i < m; i++) F.box(-3.7 + (7.4 * (i + 0.5)) / m, 0.12, -1.98 - 0.03 * (i % 2), 7.4 / m - 0.02, 1.5 + (i > m * 0.6 ? 0.12 : 0), 0.24, CITY.woodDark, { k: 0.66 + 0.1 * ((i * 3) % 4) });
  });
  const rohr = (x, z, ry, pts, s, col = beton) => roh(b, () => b.at(x, 0, z, ry, () => kantrohr(b, pts, s, col)));
  const hell = PAL.wall[6];
  // die große Schräge vorn und das geknickte Tor rechts daneben
  rohr(0.15, 0.55, 0.32, [[-1.75, 0.2], [1.15, 4.35]], 0.78);
  rohr(0.95, 0.0, -0.1, [[0.18, 3.2], [0.42, 4.1], [1.75, 3.95], [2.75, 2.95], [3.0, 0.2]], 0.74, hell);
  // hinten: ein Bogen, eine Stütze mit Querarm
  rohr(-0.35, -1.0, 0.12, [[0.15, 2.7], [0.75, 3.6], [1.6, 3.3], [2.4, 2.1], [2.5, 0.2]], 0.62);
  rohr(-1.35, -0.75, 0.0, [[0, 0.2], [0, 3.1]], 0.56, hell);
  rohr(-1.0, -0.72, 0.0, [[-0.2, 1.95], [1.3, 1.95]], 0.5);
  // links: die lange liegende Röhre und der geknickte Turm
  rohr(-2.2, 0.35, 0.18, [[-1.35, 0.2], [-0.1, 1.15], [1.0, 1.45]], 0.68, hell);
  rohr(-2.85, -0.55, -0.25, [[-0.3, 0.2], [0.02, 1.7], [-0.1, 2.35], [0.95, 3.15]], 0.66);
  rohr(-3.6, -1.0, 0.1, [[-0.55, 1.1], [0.6, 1.1]], 0.5, hell);
  // vorn die offene Röhre, aus der es am kräftigsten sprudelt, rechts die Kiste auf der Kante
  rohr(1.35, 1.15, -0.62, [[-0.75, 0.42], [0.62, 1.3]].reverse(), 0.72, hell);
  rohr(2.45, 0.35, 0.15, [[0, 0.95], [0, 2.35], [0.9, 2.35]], 0.66);
  // das Wasser aus den Öffnungen
  const wa = (x, y, z, vx, vz, r) => { for (const d of b.lod ? [0] : [-0.1, 0, 0.1]) bogen(b, [x + d, y, z + d * 0.4], [vx, 0.02, vz], wy, r); };
  wa(1.12, 3.1, 0.02, 0.02, 0.03, 0.05);
  wa(-1.95, 2.95, -0.35, 0.25, 0.1, 0.05);
  wa(2.45, 0.9, 0.35, 0.02, 0.04, 0.09);
  wa(-0.2, 2.62, -1.0, 0.03, 0.08, 0.045);
  wa(1.98, 1.02, 1.6, 0.3, 0.22, 0.08);
  wa(-4.12, 1.0, -0.98, -0.1, 0.2, 0.06);
}

// Fontaine de Janus: langes Becken aus rotem Stein, darin ein Stück Aquädukt aus Backstein mit zwei ganzen und zwei halben
// Bögen. Vor dem mittleren Pfeiler taucht der große Kopf aus Bronze aus dem Wasser, er hat vorn und hinten ein Gesicht.
function strassburg(b, pass, rnd) {
  const { F } = b;
  const wy = 0.44;
  const [w, d] = [7.4, 2.9];
  F.box(0, 0.09, 0, w - 0.5, 0.05, d - 0.5, FLOOR);
  for (const k of paar) {
    F.box(k * (w / 2 - 0.17), 0.09, 0, 0.34, 0.36, d, STONE, { k: 0.9 });
    F.box(0, 0.09, k * (d / 2 - 0.17), w - 0.68, 0.36, 0.34, STONE, { k: 0.9 });
    F.box(k * (w / 2 - 0.18), 0.45, 0, 0.42, 0.1, d + 0.08, STONE, { k: 1.06, bottom: true });
    F.box(0, 0.45, k * (d / 2 - 0.18), w - 0.78, 0.1, 0.42, STONE, { k: 1.06, bottom: true });
  }
  b.W.poolRect(0, wy, 0, w - 0.68, d - 0.68, SURF, { hit: 0.8 });
  const rot = CITY.brickDark;
  const zi = -0.62;
  roh(b, () => {
    // Aquädukt: zwei Bögen, links und rechts der Ansatz des nächsten
    const y0 = 0.12;
    const yb = 2.2;
    const r = 0.5;
    const mitten = [-0.78, 0.78];
    const p = [[-2.18, yb + 0.62], [-2.18, yb + 0.46]];
    // linker halber Bogen
    for (let i = 1; i <= 4; i++) { const a = PI / 2 - (i * PI) / 8; p.push([-2.22 + 0.42 * cos(a), yb + 0.46 * sin(a)]); }
    p.push([-1.8, y0], [-1.28, y0]);
    mitten.forEach((m, j) => {
      for (let i = 0; i <= 8; i++) { const a = PI - (i * PI) / 8; p.push([m + r * cos(a), yb + r * sin(a)]); }
      p.push(j ? [1.28, y0] : [-0.28, y0], j ? [1.8, y0] : [0.28, y0]);
    });
    for (let i = 4; i >= 1; i--) { const a = PI / 2 - (i * PI) / 8; p.push([2.22 - 0.42 * cos(a), yb + 0.46 * sin(a)]); }
    p.push([2.18, yb + 0.46], [2.18, yb + 0.62]);
    F.extrude(p, zi - 0.34, zi + 0.34, rot);
    // hellere Bogensteine
    for (const m of mitten) {
      const q = [];
      for (let i = 0; i <= 8; i++) { const a = PI - (i * PI) / 8; q.push([m + (r + 0.18) * cos(a), yb + (r + 0.18) * sin(a)]); }
      for (let i = 8; i >= 0; i--) { const a = PI - (i * PI) / 8; q.push([m + r * cos(a), yb + r * sin(a)]); }
      for (const [a, c] of [[zi + 0.34, zi + 0.375], [zi - 0.375, zi - 0.34]]) F.extrude(q, a, c, PAL.brick, { k: 1.08 });
    }
    // Kämpfer an den Pfeilern
    for (const [x, ww] of [[-1.54, 0.6], [0, 0.64], [1.54, 0.6]]) F.box(x, yb - 0.12, zi, ww, 0.1, 0.8, PAL.brick, { k: 0.92, bottom: true });
    // das Gesims und die Attika darüber
    F.box(0, yb + 0.62, zi, 4.5, 0.12, 0.86, PAL.brick, { k: 0.9, bottom: true });
    F.box(0, yb + 0.74, zi, 4.3, 0.42, 0.7, rot, { k: 1.03 });
    F.box(0, yb + 1.16, zi, 4.56, 0.16, 0.88, PAL.brick, { k: 0.98, bottom: true });
    // Ziegelfugen als feine Schichten an den Pfeilern
    if (!b.lod) for (const x of [-1.54, 0, 1.54]) for (let j = 0; j < 7; j++) F.box(x, 0.5 + j * 0.23, zi, 0.53 + (x ? 0 : 0.04), 0.012, 0.692, PAL.chalk, { k: 0.72, bottom: true });
    b.organisch(() => kreis(b.lod ? 7 : 15, 1, (x, z, a, i) => F.ball(-1.95 + (3.9 * i) / (b.lod ? 6 : 14), yb + 1.44 + 0.07 * (i % 3), zi + 0.14 * ((i % 3) - 1), 0.25 + 0.06 * (i % 2), i % 3 ? CITY.leaf : CITY.leafDark, { ws: 7, hs: 4, sy: 0.85 })));
  });
  // Januskopf: bis unter die Nase im Wasser, Locken rundum
  erz(b, 'dunkel', () => b.xf([0, wy, zi + 1.02], [0, 0, 0], 1.16, () => b.organisch(() => {
    F.ball(0, 0.28, 0, 0.56, grau(170), { ws: b.lod ? 10 : 18, hs: b.lod ? 6 : 10, sy: 1.12, sz: 0.94 });
    for (const m of [1, -1]) {
      F.rod([0, 0.44, m * 0.5], [0, 0.1, m * 0.63], 0.06, grau(190), { r1: 0.1, seg: 8, caps: true });
      for (const k of paar) {
        F.ball(k * 0.1, 0.1, m * 0.57, 0.06, grau(180), { ws: 7, hs: 4 });
        F.rod([k * 0.06, 0.46, m * 0.52], [k * 0.36, 0.47, m * 0.42], 0.045, grau(190), { seg: 6, caps: true });
        F.ball(k * 0.21, 0.35, m * 0.47, 0.085, grau(110), { ws: 8, hs: 5, sy: 0.6, sz: 0.5 });
        F.ball(k * 0.34, 0.12, m * 0.36, 0.14, grau(180), { ws: 7, hs: 4, sz: 0.8 });
      }
    }
    // Locken: drei Kränze und der Scheitel
    for (const [y, r, nn, g] of [[0.66, 0.5, b.lod ? 8 : 15, 0.13], [0.8, 0.38, b.lod ? 6 : 12, 0.13], [0.9, 0.2, b.lod ? 3 : 7, 0.13]]) kreis(nn, r, (x, z, a, i) => F.ball(x, y + 0.03 * (i % 2), z * 0.94, g, grau(130 + 25 * (i % 2)), { ws: 7, hs: 5 }), y * 3);
    for (const k of paar) for (let j = 0; j < 4; j++) F.ball(k * (0.55 - 0.01 * j), 0.1 + j * 0.15, (j % 2) * 0.05, 0.12, grau(140 + 15 * (j % 2)), { ws: 7, hs: 4 });
  })));
  // an beiden Enden ein hoher Strahl
  for (const k of paar) {
    duese(b, k * 2.85, 0.1, wy, 2.4, rnd, 0.07);
  }
  return [wy, 3.9];
}

// Eisenmarktbrunnen: ein achteckiger Kübel aus grauem Granit auf seiner Platte, dahinter die eiserne Säule mit den kurzen Rohren.
// Darauf steht Barbara aus Bronze im langen Umhang und breitet die Hände aus.
function wetzlar(b) {
  const { F } = b;
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[2.35, 0.09], [2.35, 0.24], [2.3, 0.28]], STONE, { ...acht, ks: [0.75, 0.94, 1.02] });
  const wy = 1.22;
  F.lathe(0, 0, 0, [[0.98, 0.28], [0.94, 0.38], [0.88, 0.44], [0.98, 0.56], [1.34, 1.16], [1.36, 1.32], [1.18, 1.33], [1.12, 0.95], [0.02, 0.94]], [STONE, STONE, STONE, STONE, STONE, STONE, FLOOR, FLOOR], { ...acht, top: false, ks: [0.78, 0.84, 0.8, 0.88, 0.98, 1.05, 1.05, 0.85, 0.85] });
  b.W.pool(0, wy, 0, 1.155, SURF, { seg: 8, a0: PI / 8, hit: 0.7 });
  roh(b, () => {
    const e = PAL.darkMetal;
    F.lathe(0, 0, 0, [[0.25, 0.95], [0.25, 1.36], [0.2, 1.42], [0.19, 2.5], [0.26, 2.56], [0.27, 2.68], [0.2, 2.74], [0.16, 2.86]], e, { seg: b.lod ? 8 : 16, ks: [0.7, 0.85, 0.95, 1.1, 1.2, 1.15, 1, 0.95] });
    if (!b.lod) for (const y of [1.98, 2.38]) F.torus(0, y, 0, 0.195, 0.022, e, { seg: 16, tube: 5 });
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      F.rod([sin(a) * 0.16, 2.2, cos(a) * 0.16], [sin(a) * 0.44, 2.2, cos(a) * 0.44], 0.035, e, { seg: 7, caps: true, k: 1.15 });
      F.cyl(sin(a) * 0.3, 2.2, cos(a) * 0.3, 0.03, 0.045, 0.12, e, { seg: 7, k: 1.2 });
    }
  });
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    bogen(b, [sin(a) * 0.45, 2.17, cos(a) * 0.45], [sin(a) * 0.5, 0.03, cos(a) * 0.5], wy, 0.032);
  }
  // Barbara: schmaler Umhang bis zu den Füßen, Locken mit Reif, die Arme tief zur Seite
  erz(b, 'bronze', () => b.at(0, 2.84, 0, 0, () => {
    F.lathe(0, 0, 0, [[0.17, 0], [0.24, 0.05], [0.31, 0.5], [0.33, 0.9], [0.31, 1.18], [0.2, 1.52], [0.09, 1.6]], grau(125), { seg: b.lod ? 8 : 18, facet: true, sz: 0.94, bottom: true, ks: [0.7, 0.82, 0.92, 1, 1.05, 1.1, 1] });
    // Falten
    if (!b.lod) kreis(11, 1, (x, z, a, i) => F.rod([x * 0.24, 0.05, z * 0.225], [x * 0.31, 1.12, z * 0.29], 0.04, grau(i % 2 ? 150 : 100), { r1: 0.018, seg: 5, caps: true }), 0.15);
  }));
  mensch(b, 0, 3.32, 0, 0, 1.12, {
    dress: true, hair: { style: 'curly', col: HAAR }, pose: { ar: [0.72, -0.42, 0.42], al: [-0.72, -0.42, 0.42], fr: [0.06, 0.2, 0], fl: [-0.06, 0.2, 0] },
    extra: (bb, P) => bb.F.torus(P.head[0], P.head[1] + 0.13, P.head[2], P.hr * 0.98, 0.022, grau(210), { seg: 16, tube: 5 }),
  }, 'bronze');
  return [wy, 5.1];
}

// Fuente de Doña Casilda: flaches Becken mit vier Rundungen und dunklem Rand, in der Mitte ein Bündel hoher Strahlen. Dahinter
// steht im Halbrund die Säulenhalle mit drei Bogentoren und lachsroten Feldern.
function bilbao(b, pass, rnd) {
  const { F } = b;
  const wy = 0.38;
  const z0 = 1.12;
  b.at(0, 0, z0, 0, () => roh(b, () => passbecken(b, 4, 1.35, 1.35, 0.09, wy, { col: PAL.granite, t: 0.3 })));
  // Strahlen: einer ganz hoch, darum ein Kranz, von außen Bögen zur Mitte
  duese(b, 0, z0, wy, 2.7, rnd, 0.075);
  kreis(b.lod ? 4 : 8, 0.62, (x, z, a, i) => duese(b, x, z0 + z, wy, i % 2 ? 1.25 : 1.75, rnd, 0.055), 0.2);
  kreis(b.lod ? 5 : 10, 1.5, (x, z, a) => bogenduese(b, x, z0 + z, wy, [-sin(a) * 0.85, 4.1, -cos(a) * 0.85]), 0.3);
  for (const k of paar) duese(b, k * 1.95, z0, wy, 0.55, rnd, 0.05);
  // die Halle
  const [r0, r1] = [3.42, 3.86];
  const rm = 3.62;
  const bg = { seg: b.lod ? 14 : 40, a0: 1.78, a1: TAU - 1.78, top: false };
  F.lathe(0, 0, 0, [[4.06, 0.09], [4.06, 0.24], [3.14, 0.24], [3.14, 0.09]], STONE, { ...bg, ks: [0.76, 0.92, 1, 0.8] });
  for (const a of [1.78, TAU - 1.78]) b.at(sin(a) * 3.6, 0, cos(a) * 3.6, a, () => F.box(0, 0.09, 0, 0.02, 0.15, 0.92, STONE, { k: 0.85 }));
  const y1 = 2.08;
  const oben = { ...bg, a0: 1.93, a1: TAU - 1.93 }; // endet in den beiden Toren
  F.lathe(0, 0, 0, [[r0, y1], [r1, y1], [r1, y1 + 0.24], [r1 + 0.07, y1 + 0.3], [r1 + 0.07, y1 + 0.36], [r0 - 0.07, y1 + 0.36], [r0 - 0.07, y1 + 0.3], [r0, y1 + 0.24], [r0, y1]], STONE, { ...oben, ks: [0.74, 0.85, 0.95, 1, 1.04, 1.06, 1, 0.94, 0.86] });
  F.lathe(0, 0, 0, [[r1 - 0.06, y1 + 0.36], [r1 - 0.06, y1 + 0.52], [r0 + 0.06, y1 + 0.52], [r0 + 0.06, y1 + 0.36]], STONE, { ...oben, ks: [0.9, 1, 1.04, 0.92] });
  // Säulenpaare auf kleinen Sockeln
  for (const k of paar) for (const m of b.lod ? [0.5, 0.82] : [0.4, 0.6, 0.8, 1.0]) for (const q of b.lod ? [0] : [-0.032, 0.032]) {
    const a = PI + k * (m * 0.92 + q - 0.06);
    const [x, z] = [sin(a) * rm, cos(a) * rm];
    F.box(x, 0.24, z, 0.2, 0.12, 0.2, STONE, { k: 0.86 });
    F.lathe(x, 0, z, [[0.085, 0.36], [0.07, 0.42], [0.06, 1.92], [0.095, 2.0], [0.095, y1]], STONE, { seg: b.lod ? 6 : 10, ks: [0.85, 0.95, 1, 0.94, 1] });
  }
  // die Tore: Bogen, lachsrote Felder, Pilaster, geschwungener Giebel mit Wappenstein
  const tor = (a, w, h, gross) => b.at(sin(a) * rm, 0, cos(a) * rm, a + PI, () => {
    const s = gross ? 0.24 : 0.17; // halbe Breite der Öffnung
    const yb = gross ? 1.36 : 1.3;
    const loch = [[-s, 0.24], [s, 0.24], [s, yb]];
    for (let i = 1; i < 8; i++) loch.push([s * cos(i * PI / 8), yb + s * sin(i * PI / 8)]);
    loch.push([-s, yb]);
    F.extrude([[-w / 2, 0.24], [w / 2, 0.24], [w / 2, h], [-w / 2, h]], -0.24, 0.24, STONE, { holes: [loch] });
    for (const k of paar) {
      roh(b, () => F.box(k * (w / 2 - 0.1), 0.52, 0.245, 0.13, 1.42, 0.03, PAL.wall[2], { bottom: true }));
      F.box(k * (s + 0.09), 0.3, 0.27, 0.1, 1.72, 0.07, STONE, { k: 1.05, bottom: true });
      F.box(k * (s + 0.09), 1.98, 0.28, 0.14, 0.1, 0.1, STONE, { k: 0.94, bottom: true });
    }
    F.box(0, h, 0, w + 0.1, 0.08, 0.6, STONE, { k: 0.92, bottom: true });
    F.box(0, h + 0.08, 0, w + 0.2, 0.09, 0.7, STONE, { k: 1.05, bottom: true });
    const g = [[-w / 2, h + 0.17], [w / 2, h + 0.17], [w / 2, h + 0.27]];
    const hoch = gross ? 0.26 : 0.1;
    for (let i = 1; i < 8; i++) { const t = 1 - i / 4; g.push([(w / 2) * t, h + 0.27 + hoch * (0.5 + 0.5 * cos(PI * t))]); }
    g.push([-w / 2, h + 0.27]);
    F.extrude(g, -0.22, 0.24, STONE, { k: 0.98 });
    if (gross) {
      F.ball(0, h + 0.4, 0.25, 0.15, STONE, { ws: 9, hs: 5, sy: 1.15, sz: 0.5, k: 0.92 });
      F.ball(0, h + 0.62, 0.06, 0.12, STONE, { ws: 8, hs: 5, sx: 1.4, k: 0.95 });
    }
  });
  for (const k of paar) tor(k * 1.98, 1.06, 2.26, true);
  tor(PI, 0.82, 2.16, false);
  return [wy, 3.0, true];
}

// Keller Fountain: rostbraune Blöcke mit Rillen stehen wie Felsen in einer Reihe, oben läuft das Wasser über und stürzt dazwischen
// herab. Vorn liegen große helle Platten im Becken, auf denen man stehen kann.
function portland(b) {
  const { F } = b;
  const wy = 0.36;
  const braun = CITY.woodDark;
  const grauer = PAL.concrete;
  const wand = (x, y, z, w, h, t = 0) => b.xf([x, y + h / 2, z], [PI / 2 - t, 0, 0], 1, () => b.W.poolRect(0, 0, 0, w, h, SURF, { c: [0, -h], rings: 0.9, offen: true }));
  roh(b, () => {
    F.box(0, 0.09, 0.78, 6.5, 0.05, 3.36, PAL.stone, { k: 0.6 });
    for (const k of paar) F.box(k * 3.27, 0.09, 0.9, 0.3, 0.38, 3.2, grauer, { k: 0.92 });
    F.box(0, 0.09, 2.36, 6.24, 0.38, 0.3, grauer, { k: 0.92 });
    // die Platten auf ihren Stützen, abwechselnd höher und tiefer
    for (const [x, z, w, d, y] of [[-0.35, 0.72, 1.6, 0.96, 0.46], [-1.75, 1.42, 1.55, 0.98, 0.38], [0.25, 1.62, 1.9, 1.0, 0.38], [1.55, 0.92, 1.5, 0.92, 0.44], [2.6, 0.5, 0.92, 0.72, 0.38], [-2.75, 0.55, 0.66, 0.8, 0.44], [2.55, 1.78, 1.0, 0.72, 0.46]]) {
      F.box(x, 0.12, z, w * 0.5, y - 0.1, d * 0.5, grauer, { k: 0.6 });
      F.box(x, y, z, w, 0.09, d, grauer, { k: y > 0.4 ? 1.06 : 0.99, bottom: true });
    }
  });
  b.W.poolRect(0, wy, 0.73, 6.24, 2.96, SURF, { hit: 0.9 });
  // die Rückwand in den Lücken und die Terrassen dahinter
  roh(b, () => {
    F.box(0, 0.1, -1.55, 6.16, 1.82, 0.9, braun, { k: 0.66 });
    F.box(0, 0.1, -2.35, 5.9, 2.3, 0.8, braun, { k: 0.86 });
    F.box(-1.55, 0.1, -2.72, 2.5, 2.56, 0.62, braun, { k: 0.95 });
    F.box(-1.35, 0.1, -3.05, 2.5, 2.82, 0.5, braun, { k: 1.04 });
    F.box(1.9, 0.1, -2.75, 2.0, 2.72, 0.6, braun, { k: 0.9 });
    F.box(0.25, 0.1, -2.5, 0.8, 2.66, 0.7, grauer, { k: 0.9 });
  });
  b.W.poolRect(0, 1.94, -1.5, 6.1, 0.78, SURF, { offen: true });
  // die Blöcke: Mitte, Breite, Höhe, Anteil der Front mit Wasser
  const bloecke = [[-2.6, 1.3, 2.12, 0.96], [-1.2, 1.12, 1.98, 0.5], [0.2, 1.22, 2.42, 0.16], [1.42, 0.78, 2.06, 0.62], [2.56, 1.2, 2.5, 0.4]];
  const vorn = [-0.46, -0.77]; // unten steht die Front weiter vor als oben
  bloecke.forEach(([x, w, h, nass], i) => {
    const [zu, zo] = vorn.map((z) => z - 0.1 * (i % 2));
    const hoch = h - 0.1;
    const t = Math.atan2(zu - zo, hoch);
    const lang = hoch / cos(t);
    roh(b, () => {
      // Pyramidenstumpf mit schräger Front, die Rückseite steckt in der Wand
      const [a, c] = [w / 2, w / 2 - 0.1];
      const [zi, y0, y1] = [-1.7, 0.1, h];
      const [A, B, C, D] = [[x - a, y0, zu], [x + a, y0, zu], [x + c, y1, zo], [x - c, y1, zo]];
      const [G, H, I, J] = [[x - a, y0, zi], [x + a, y0, zi], [x + c, y1, zi], [x - c, y1, zi]];
      F.quad(A, B, C, D, braun, { k: 1.08 });
      F.quad(B, H, I, C, braun, { k: 0.86 });
      F.quad(G, A, D, J, braun, { k: 0.8 });
      F.quad(D, C, I, J, braun, { k: 0.95 });
      F.quad(H, G, J, I, braun, { k: 0.7 });
      // senkrechte Rillen vom Schalbrett
      const m = b.lod ? 0 : Math.round(w / 0.2);
      for (let j = 0; j < m; j++) {
        const s = (j + 0.5) / m * 2 - 1;
        F.rod([x + s * (a - 0.03), y0, zu + 0.004], [x + s * (c - 0.03), y1, zo + 0.004], 0.026 + 0.012 * (j % 3), braun, { seg: 4, k: 0.86 + 0.14 * (j % 3) });
      }
    });
    b.W.poolRect(x, h + 0.02, (zo - 1.7) / 2, w - 0.24, -1.72 - zo + 0.06 < 0 ? zo + 1.66 : 0.9, SURF, { offen: true });
    // Wasser an der Front: ein Tuch oder ein paar Bahnen
    const bahnen = nass > 0.9 ? [[0, w * 0.82]] : i === 1 ? [[-0.3, 0.26], [0.12, 0.2], [0.36, 0.12]] : i === 2 ? [[0.32, 0.2]] : i === 3 ? [[0.02, 0.4]] : [[-0.32, 0.22], [0.08, 0.26]];
    for (const [d, bb] of bahnen) wand(x + d, h - lang * 0.5 - hoch * 0.5 + (lang - hoch) * 0.5 + 0.03, (zu + zo) / 2 + 0.05, bb, lang - 0.02, t);
  });
  // in den Lücken stürzt es am kräftigsten
  for (const [x, w] of [[-1.86, 0.12], [-0.52, 0.2], [0.94, 0.16], [1.89, 0.16]]) {
    wand(x, wy, -0.98, w + 0.12, 1.94 - wy);
    for (const d of b.lod ? [0] : [-0.06, 0.06]) bogen(b, [x + d, 1.93, -0.98], [0, 0.03, 0.82 + d], wy, 0.075);
  }
  // die kleinen Stufen links oben
  for (const [x, y, z, w, h] of [[-1.55, 2.4, -2.4, 2.4, 0.24], [-1.35, 2.66, -2.79, 2.3, 0.24]]) wand(x, y, z, w, h);
  b.W.poolRect(-1.35, 2.94, -3.05, 2.3, 0.4, SURF, { offen: true });
  return [wy, 2.95, true];
}

// Anna Livia: großes, flaches Rund mit hellem Rand. Die schlanke Flussfrau aus Bronze liegt halb aufgerichtet über dem Wasser, das
// lange Haar fließt über Schultern und Arme.
function dublin(b, pass, rnd) {
  const { F } = b;
  const wy = 0.27;
  const rund = { seg: b.lod ? 20 : 52, sz: 0.86, top: false };
  F.lathe(0, 0, 0, [[3.98, 0.09], [3.98, 0.36], [3.94, 0.42], [3.6, 0.43]], STONE, { ...rund, ks: [0.78, 0.95, 1.05, 1.06] });
  roh(b, () => F.lathe(0, 0, 0, [[3.6, 0.43], [3.58, 0.12]], PAL.darkMetal, { ...rund, ks: [1, 0.8] }));
  F.lathe(0, 0, 0, [[3.59, 0.13], [0.02, 0.13]], FLOOR, rund);
  b.W.pool(0, wy, 0, 3.585, SURF, { seg: rund.seg, sz: 0.86, hit: 1.6 });
  // (helle Patina: Fast schwarz war sie vom Wagen nur ein Zapfen vor der Wand)
  const g = grau(205);
  const hell = grau(245);
  const dunkel = grau(150);
  erz(b, 'dunkel', () => b.xf([-0.55, 0.1, 0.15], [0, 0.16, 0], 1.32, () => b.organisch(() => {
    const zug = (p, col, seg = b.lod ? 6 : 10) => p.forEach((q, i) => { if (i) F.rod(p[i - 1].slice(0, 3), q.slice(0, 3), p[i - 1][3], col, { r1: q[3], seg, caps: true }); });
    // der Sockel unter der Hüfte und die kleine Stütze an den Füßen
    zug([[0, 0.02, 0, 0.3], [0, 0.3, 0, 0.26]], dunkel);
    F.rod([1.86, 0.02, 0], [1.86, 0.42, 0], 0.05, dunkel, { seg: 7 });
    // Rumpf: von der Hüfte schräg nach hinten oben
    zug([[0.12, 0.42, 0, 0.27], [-0.18, 0.66, 0, 0.24], [-0.42, 1.0, 0, 0.19], [-0.6, 1.34, 0, 0.23], [-0.72, 1.56, 0, 0.13], [-0.77, 1.7, 0, 0.07]], g, b.lod ? 7 : 12);
    for (const k of paar) {
      // lange Beine, die Füße übereinander
      zug([[0.05, 0.46, k * 0.12, 0.2], [0.55, 0.66, k * 0.12, 0.17], [0.98, 0.7, k * 0.1, 0.14], [1.5, 0.54, k * 0.07, 0.1], [1.86, 0.44 + k * 0.03, k * 0.05, 0.065]], hell);
      zug([[1.86, 0.44 + k * 0.03, k * 0.05, 0.075], [2.12, 0.56 + k * 0.03, k * 0.07, 0.045]], hell);
      // Arme: die Hände liegen im Schoß
      zug([[-0.66, 1.46, k * 0.24, 0.085], [-0.68, 1.02, k * 0.36, 0.075], [-0.22, 0.78, k * 0.28, 0.055], [0.02, 0.76, k * 0.16, 0.06]], hell);
      // Haar in langen Wellen, es liegt auf Schultern und Brust und reicht bis zur Hüfte
      if (!b.lod) for (const [j, w] of [0.62, 1.05, 1.5, 2.05, 2.6].entries()) {
        const mitte = [[-0.78, 1.96, 0.2], [-0.76, 1.74, 0.17], [-0.71, 1.54, 0.2], [-0.6, 1.33, 0.25], [-0.5, 1.15, 0.23], [-0.4, 0.98, 0.22], [-0.28, 0.8, 0.24], [-0.16, 0.65, 0.26]];
        const p = mitte.map(([x, y, r], e) => {
          const a = w + 0.13 * sin(e * 1.9 + j * 1.3);
          return [x + 0.82 * cos(a) * (r + 0.02), y + 0.57 * cos(a) * (r + 0.02), k * sin(a) * (r + 0.02), 0.07 - 0.005 * e];
        });
        // Zum Wagen schaut das Gesicht: Hier teilt sich das Haar und fällt links und rechts davon herab
        if (k > 0) p.splice(0, 2, ...(j === 0 ? [[-0.72, 2.12, 0.08, 0.07], [-0.59, 1.98, 0.02, 0.07], [-0.57, 1.76, 0.06, 0.07]] : j === 4 ? [[-0.86, 2.12, 0.08, 0.07], [-0.99, 1.96, 0.08, 0.07], [-0.96, 1.72, 0.1, 0.07]] : []));
        zug(p, j % 2 ? dunkel : grau(125), 6);
      }
    }
    // das Tuch um die Hüfte
    F.ball(0.42, 0.52, 0, 0.3, grau(130), { ws: 12, hs: 6, sx: 1.9, sy: 0.72, sz: 1.08 });
    // Kopf: schmal, Augen geschlossen, Mittelscheitel
    const [hx, hy] = [-0.79, 1.93];
    b.xf([hx, hy, 0], [0, 0.42, 0], 1, () => {
      F.ball(0, 0, 0, 0.21, hell, { ws: 12, hs: 8, sy: 1.2, sz: 0.95 });
      F.ball(0, 0.03, -0.06, 0.225, dunkel, { ws: 12, hs: 8, sy: 1.14 });
      F.rod([0, 0.04, 0.19], [0, -0.05, 0.225], 0.02, hell, { r1: 0.032, seg: 6, caps: true });
      for (const k of paar) F.ball(k * 0.08, 0.015, 0.185, 0.03, ink, { ws: 6, hs: 3, sy: 0.35, sz: 0.5 });
      F.ball(0, -0.115, 0.185, 0.035, grau(140), { ws: 6, hs: 3, sy: 0.4, sz: 0.5 });
    });
  })));
  // niedrige Sprudel neben ihr
  for (const [x, z, h] of [[-2.1, 0.6, 0.42], [-2.35, -0.35, 0.34], [-1.5, 1.35, 0.3], [-1.35, -1.2, 0.34]]) duese(b, x, z, wy, h, rnd, 0.06);
  return [wy, 2.95];
}

// Brunnen an der Alten Liebe: achteckiges Becken aus dunkelroten Ziegeln, in jeder Seite strahlt ein heller Stein. Innen ein
// kleiner Ziegelpfeiler mit spitzem Hut aus Sandstein und einem dunklen Speier.
function cuxhaven(b) {
  const { F } = b;
  const acht = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  const [r, h] = [1.62, 1.12];
  const wy = 0.9;
  const fuge = PAL.stone;
  const rote = [CITY.brickDark, PAL.roof[1], PAL.timber, CITY.brickDark, PAL.rust];
  // Ziegel als flache Reliefs vor der Mörtelwand, versetzte Reihen. loch: [halbe Breite, von, bis] bleibt in der Mitte frei
  const ziegel = (w, y0, y1, bb, hh, z, loch = null) => {
    const n = Math.round((y1 - y0) / hh);
    const m = Math.max(1, Math.round(w / bb));
    const d = (y1 - y0) / n;
    for (let j = 0; j < n; j++) {
      const y = y0 + j * d;
      const offen = loch && y + d > loch[1] && y < loch[2];
      for (let i = 0; i <= m; i++) {
        const v = j % 2 ? 0.5 : 0;
        const a = Math.max(-w / 2, -w / 2 + ((i - v) * w) / m);
        const e = Math.min(w / 2, -w / 2 + ((i + 1 - v) * w) / m);
        for (const [p, q] of offen ? [[a, Math.min(e, -loch[0])], [Math.max(a, loch[0]), e]] : [[a, e]]) {
          if (q - p < 0.03) continue;
          const col = rote[(i * 3 + j * 2) % 5];
          const o = { k: 0.66 + 0.09 * ((i + j * 2) % 4) };
          // an den Kanten ganze Steine, dazwischen genügt die Vorderseite
          if (p < 0.01 - w / 2 || q > w / 2 - 0.01) F.box((p + q) / 2, y + 0.006, z - 0.02, q - p - 0.008, d - 0.012, 0.04, col, o);
          else F.rect((p + q) / 2, y + 0.006, z, q - p - 0.014, d - 0.012, col, o);
        }
      }
    }
  };
  roh(b, () => {
    F.lathe(0, 0, 0, [[2.3, 0.09], [2.3, 0.13], [0.02, 0.14]], PAL.cobble, { ...acht, seg: 24, facet: false, top: false, ks: [0.7, 0.82, 0.82] });
    F.lathe(0, 0, 0, [[r, 0.13], [r, h - 0.14]], b.lod ? CITY.brickDark : fuge, { ...acht, top: false, k: 0.9 });
    F.lathe(0, 0, 0, [[r - 0.02, h - 0.15], [r + 0.07, h - 0.14], [r + 0.07, h - 0.02], [r + 0.05, h], [r - 0.27, h], [r - 0.28, 0.52], [0.02, 0.5]], [PAL.stone, PAL.stone, PAL.stone, PAL.stone, CITY.brickDark, FLOOR], { ...acht, top: false, ks: [0.7, 0.85, 0.96, 1.02, 1.02, 0.75, 0.8] });
    if (!b.lod) seiten(b, 8, r, (i, w) => {
      const my = 0.55;
      ziegel(w - 0.02, 0.14, h - 0.15, 0.24, 0.092, 0.022, [0.285, my - 0.27, my + 0.27]);
      // der helle Stein und seine Strahlen
      F.box(0, my - 0.085, 0.02, 0.17, 0.17, 0.05, PAL.stone, { k: 1.08, bottom: true });
      for (let j = 0; j < 8; j++) b.xf([0, my, 0.022], [0, 0, (j * PI) / 4], 1, () => {
        // zwei keilförmige Ziegel je Strahl
        const [r0, r1, w0, w1] = [0.105, j % 2 ? 0.345 : 0.265, 0.037, j % 2 ? 0.062 : 0.1];
        for (const k of paar) {
          const q = [[k * 0.006, r0], [k * w0, r0], [k * w1, r1], [k * 0.006, r1]].map(([x, y]) => [x, y, 0]);
          F.quad(...(k > 0 ? q : q.reverse()), rote[(j + (k > 0 ? 2 : 0)) % 5], { k: 0.76 });
        }
      });
    });
  });
  b.W.pool(0, wy, 0, r - 0.285, SURF, { seg: 8, a0: PI / 8, hit: 0.7 });
  roh(b, () => {
    const w = 0.54;
    F.box(0, 0.5, 0, w, 1.25, w, b.lod ? CITY.brickDark : fuge, { k: 0.9 });
    if (!b.lod) for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => ziegel(w, 0.88, 1.75, 0.27, 0.087, w / 2 + 0.02));
    // spitzer Hut mit Knauf
    F.lathe(0, 0, 0, [[0.3, 1.74], [0.42, 1.77], [0.42, 1.86], [0.27, 1.99], [0.15, 2.13], [0.09, 2.2], [0.1, 2.26], [0.02, 2.31]], PAL.stone, { ...acht, bottom: true, ks: [0.7, 0.85, 0.96, 1, 1.02, 1, 1.04, 1.05] });
  });
  // der Speier: ein dunkler Kopf mit kurzer Schnauze, einer vorn, einer hinten
  for (const a of [0, PI]) b.at(0, 0, 0, a, () => {
    erz(b, 'dunkel', () => {
      F.ball(0, 1.52, 0.33, 0.12, grau(80), { ws: 9, hs: 6, sy: 1.1 });
      F.rod([0, 1.5, 0.36], [0, 1.45, 0.52], 0.07, grau(80), { r1: 0.05, seg: 8, caps: true });
      for (const k of paar) F.ball(k * 0.08, 1.63, 0.33, 0.04, grau(70), { ws: 6, hs: 4 });
    });
    bogen(b, [0, 1.44, 0.53], [0, 0.05, 1.0], wy, 0.032);
  });
  return [wy, 2.4];
}

// Wasserkunstanlage Paradies: oben die Wand mit den drei Bögen, davor die runde Schale, aus der das Wasser eine schmale Rinne
// zwischen runden Steinen hinunterläuft. Unten sammelt es sich im runden Becken mit dem Sprudel.
function badenbaden(b, pass, rnd) {
  const { F } = b;
  const wy = 0.36;
  const zb = 2.42;
  const dunkel = PAL.rindeTot[0];
  // das runde Becken vorn
  const rund = { seg: b.lod ? 16 : 40 };
  F.lathe(0, 0, zb, [[1.42, 0.09], [1.42, 0.38], [1.46, 0.41], [1.46, 0.5], [1.2, 0.51], [1.18, 0.14], [0.02, 0.13]], [STONE, STONE, STONE, STONE, STONE, FLOOR, FLOOR], { ...rund, top: false, ks: [0.72, 0.9, 0.94, 1, 1.04, 0.85, 0.85] });
  b.W.pool(0, wy, zb, 1.185, SURF, { ...rund, hit: 0.5 });
  duese(b, 0, zb + 0.1, wy, 0.4, rnd, 0.08);
  // der Hang: in der Mitte die Rinne, daneben Efeu und ein Weg
  const hang = (x, w, y0, y1, col, o) => b.at(x, 0, 0, PI / 2, () => F.extrude([[-1.3, 0.09], [-1.3, y0], [2.35, y1], [2.35, 0.09]].reverse(), -w / 2, w / 2, col, o));
  const [y0, y1] = [0.46, 1.86];
  for (const k of paar) {
    hang(k * 1.42, 0.74, y0 - 0.1, y1 - 0.1, STONE, { k: 0.9 }); // der Weg
    roh(b, () => hang(k * 0.82, 0.46, y0 - 0.02, y1 - 0.02, CITY.leafDark, { k: 0.72 }));
    hang(k * 1.86, 0.14, y0 + 0.12, y1 + 0.12, STONE, { k: 1.02 }); // Randstein
    // Pfosten am Ende der Rinne
    F.box(k * 1.5, 0.09, 1.42, 0.5, 0.66, 0.5, STONE, { k: 0.94 });
    F.box(k * 1.5, 0.75, 1.42, 0.6, 0.1, 0.6, STONE, { k: 1.04, bottom: true });
    if (!b.lod) roh(b, () => b.organisch(() => {
      for (let j = 0; j < 9; j++) F.ball(k * (0.76 + 0.12 * (j % 2)), y0 + 0.05 + ((y1 - y0) * (j + 0.6)) / 9.6, 1.12 - j * 0.38, 0.2, CITY.leafDark, { ws: 7, hs: 4, sy: 0.55, k: 0.9 + 0.08 * (j % 3) });
    }));
    // schlanke Hecke am Rand
    roh(b, () => b.organisch(() => {
      const m = b.lod ? 3 : 6;
      for (let j = 0; j < m; j++) {
        const t = (j + 0.5) / m;
        F.ball(k * 2.16, 0.62 + t * 1.45, 1.0 - t * 3.1, 0.24, CITY.leaf, { ws: 7, hs: 6, sy: 2.5, k: 0.92 + 0.08 * (j % 2) });
        F.cyl(k * 2.16, 0.09, 1.0 - t * 3.1, 0.05, 0.05, 0.3 + t * 1.45, PAL.trunk, { seg: 5 });
      }
    }));
  }
  // Rinne in Stufen: Wasserfläche, Fall, Wasserfläche
  const n = b.lod ? 5 : 11;
  const laenge = 3.55;
  for (let i = 0; i < n; i++) {
    const z = 1.25 - (laenge * (i + 0.5)) / n;
    const y = y0 - 0.06 + ((y1 - y0) * (i + 0.5)) / n;
    const d = laenge / n;
    F.box(0, 0.12, z, 1.18, y - 0.12, d + 0.001, STONE, { k: 0.8 });
    if (z < -2) continue; // (unter der Schale)
    b.W.poolRect(0, y + 0.025, z, 0.62, d, SURF, { offen: true });
    const fall = (y1 - y0) / n;
    b.xf([0, y + 0.03 - fall / 2, z + d / 2 + 0.03], [PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, 0.62, fall, SURF, { c: [0, -fall], rings: 0.9 }));
    // die runden Steine an beiden Seiten
    roh(b, () => b.organisch(() => { for (const k of paar) F.ball(k * (0.43 + 0.03 * (i % 2)), y + 0.05, z + 0.06 * (i % 2), 0.2, dunkel, { ws: b.lod ? 6 : 10, hs: b.lod ? 4 : 6, sx: 1.05, sy: 0.6, sz: 0.95, k: 0.8 + 0.1 * ((i + (k > 0 ? 1 : 0)) % 3) }); }));
  }
  // vom letzten Stein ins Becken
  for (const x of b.lod ? [0] : [-0.2, 0, 0.2]) bogen(b, [x, y0 + 0.03, 1.3], [0, 0.04, 0.5], wy, 0.06);
  // die Terrasse oben mit der runden Schale
  const yt = 1.86;
  F.box(0, 0.09, -2.85, 4.36, yt - 0.09, 1.0, STONE, { k: 0.88 });
  F.lathe(0, 0, -2.42, [[0.5, yt - 0.02], [0.56, yt + 0.12], [0.68, yt + 0.2], [0.68, yt + 0.27], [0.54, yt + 0.27], [0.5, yt + 0.12], [0.02, yt + 0.11]], [STONE, STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 12 : 28, top: false, ks: [0.75, 0.86, 0.95, 1.04, 1.04, 0.85, 0.85] });
  b.W.pool(0, yt + 0.225, -2.42, 0.53, SURF, { hit: 0.3, seg: b.lod ? 12 : 28 });
  for (const x of b.lod ? [0] : [-0.2, 0, 0.2]) bogen(b, [x, yt + 0.28, -1.76], [0, 0.03, 0.35], y1 - 0.09, 0.05);
  // Wand mit drei Bögen, in den Nischen hängt grauer Tropfstein
  const zw = -3.06;
  const hw = 1.62;
  const loecher = [-1.28, 0, 1.28].map((m) => {
    const p = [[m - 0.46, yt], [m + 0.46, yt], [m + 0.46, yt + 0.74]];
    for (let i = 1; i < 10; i++) p.push([m + 0.46 * cos(i * PI / 10), yt + 0.74 + 0.46 * sin(i * PI / 10)]);
    p.push([m - 0.46, yt + 0.74]);
    return p;
  });
  F.extrude([[-2.18, yt], [2.18, yt], [2.18, yt + hw], [-2.18, yt + hw]], zw - 0.12, zw + 0.12, STONE, { holes: loecher });
  F.box(0, yt + hw, zw, 4.5, 0.1, 0.4, STONE, { k: 0.9, bottom: true });
  F.box(0, yt + hw + 0.1, zw - 0.02, 4.36, 0.14, 0.3, STONE, { k: 1.03 });
  roh(b, () => {
    F.box(0, yt - 0.02, zw - 0.2, 4.2, 1.5, 0.1, PAL.granite, { k: 0.62 });
    if (!b.lod) for (const m of [-1.28, 0, 1.28]) for (let i = 0; i < 7; i++) F.rod([m - 0.39 + i * 0.13, yt + 0.12 + 0.05 * (i % 3), zw - 0.15], [m - 0.39 + i * 0.13, yt + 1.18, zw - 0.15], 0.045, PAL.granite, { seg: 5, k: 0.8 + 0.12 * (i % 3) });
  });
  for (const x of [-0.64, 0.64]) for (const d of [-0.09, 0.09]) schaft(b, yt, 0.06, 0.055, 0.8, STONE, { x: x + d, z: zw + 0.18, kh: 0.14 });
  return [wy, 3.75, true];
}

// Harmonia: aus einem dunklen Sockel wie aus zwei Schiffshälften steigt die schlanke Schwanzflosse aus schimmernden Stahlplatten.
// Aus der Mitte sprüht das Wasser herab.
function turku(b) {
  const { F } = b;
  const wy = 0.44;
  wanne(b, 3.86, 0.09, wy, { sz: 0.82, t: 0.2 });
  roh(b, () => {
    // der Sockel: außen hoch, zur Mitte hin ein tiefer Sattel
    const p = [[-1.95, 0.12], [-1.88, 0.62], [-1.5, 1.18], [-1.42, 2.02], [-0.84, 2.08], [-0.5, 1.3], [-0.3, 1.06], [0.3, 1.06], [0.52, 1.36], [0.78, 1.98], [1.4, 1.9], [1.5, 1.1], [1.86, 0.6], [1.94, 0.12]];
    F.extrude(p, -0.52, 0.52, PAL.walnut, { k: 1.12 });
    for (const m of paar) F.extrude(p.map(([x, y]) => [x * 0.93, 0.12 + (y - 0.12) * 0.9]), m > 0 ? 0.52 : -0.68, m > 0 ? 0.68 : -0.52, PAL.walnut, { k: 0.95 });
  });
  // Die Flosse: linke und rechte Hälfte, jede ein Schlauch aus Ringen, der oben breit und flach wird
  const hoehen = [[0.95, 0.3, 0, 0.27], [1.6, 0.25, 0, 0.24], [2.2, 0.27, 0, 0.21], [2.75, 0.42, 0, 0.18], [3.2, 0.68, 0, 0.15], [3.55, 0.95, 0.02, 0.12], [3.85, 1.14, 0.24, 0.1], [4.1, 1.24, 0.6, 0.075], [4.32, 1.22, 0.98, 0.045], [4.42, 1.16, 1.12, 0.02]];
  const ws = b.lod ? 8 : 18;
  roh(b, () => {
    for (const k of paar) {
      const gross = k > 0 ? 1.08 : 0.98;
      F.netz(ws, hoehen.length - 1, (i, j) => {
        const [y, aussen, innen, d] = hoehen[j];
        const a = (i / ws) * TAU;
        const hoch = y > 2 ? 2 + (y - 2) * gross : y;
        const [m, w] = [(aussen + innen) / 2, (aussen - innen) / 2];
        const x = k * m + sin(a) * w;
        const zz = cos(a) * d - 0.16 * Math.pow(Math.max(0, y - 2.2), 1.6) * (Math.abs(x) * 0.5);
        return [x, hoch, zz, (i % 2 ? 1.12 : 0.74) + 0.08 * ((j + i) % 2)];
      }, PAL.steel, { mitte: [k * 0.3, 2.6, 0], kugel: 0 });
    }
    // Rippen aus Kupfer und Stahl
    if (!b.lod) for (const k of paar) for (let i = 0; i < 5; i++) for (const v of paar) {
      const t = -0.72 + i * 0.36;
      for (let j = 1; j < hoehen.length - 2; j++) {
        const pkt = (e) => {
          const [y, aussen, innen, d] = hoehen[e];
          const hoch = y > 2 ? 2 + (y - 2) * (k > 0 ? 1.08 : 0.98) : y;
          const x = k * ((aussen + innen) / 2) + t * ((aussen - innen) / 2);
          return [x, hoch, v * Math.sqrt(1 - t * t) * d * 1.05 - 0.16 * Math.pow(Math.max(0, y - 2.2), 1.6) * (Math.abs(x) * 0.5)];
        };
        F.rod(pkt(j), pkt(j + 1), 0.017, [PAL.marine, PAL.rindeKiefer[1], PAL.steel, PAL.patina, PAL.chalk][i], { seg: 4, k: 1.05 });
      }
    }
  });
  // Das Wasser sprüht aus der Mitte vorn und hinten herab
  for (const m of paar) for (const x of b.lod ? [0] : [-0.24, -0.08, 0.08, 0.24]) bogen(b, [x, 2.12 - Math.abs(x), m * 0.24], [x * 1.1, 0.25, m * 1.9], wy, 0.034);
  for (const k of paar) bogen(b, [k * 0.3, 1.7, 0.2], [k * 0.7, 0.5, 1.75], wy, 0.028);
  return [wy, 4.7];
}

/** Kleiner Vogel auf einem Ast, Blick nach +z. */
function vogel(b, x, y, z, ry, s) {
  b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    F.ball(0, 0.11, 0, 0.11, grau(150), { ws: 8, hs: 5, sz: 1.5 });
    F.ball(0, 0.24, 0.12, 0.07, grau(160), { ws: 7, hs: 5 });
    F.rod([0, 0.24, 0.16], [0, 0.22, 0.29], 0.025, grau(110), { r1: 0.008, seg: 5, caps: true });
    F.rod([0, 0.12, -0.12], [0, 0.1, -0.32], 0.05, grau(120), { r1: 0.03, seg: 5, caps: true });
  }));
}

// Brunnen der Lebensfreude: eine flache Mulde aus Kopfsteinen ohne Rand zum Festhalten. In der Mitte eine Mutter mit drei Kindern,
// vorn liegen zwei in der Sonne, daneben sitzen Vögel auf einem Pfahl. Aus drei Schlitzen schießt das Wasser in Bögen zur Mitte.
function rostock(b, pass, rnd) {
  const { F } = b;
  const wy = 0.155;
  const seg = b.lod ? 20 : 52;
  F.lathe(0, 0, 0, [[3.98, 0.09], [3.98, 0.27], [3.95, 0.3], [3.6, 0.31], [3.58, 0.25]], STONE, { seg, top: false, ks: [0.8, 0.96, 1.05, 1.06, 0.9] });
  roh(b, () => {
    // Kopfsteine: schmale Ringe in wechselnder Helligkeit, zur Mitte tiefer
    const m = b.lod ? 3 : 13;
    for (let i = 0; i < m; i++) {
      const [ra, ri] = [3.58 - (i * 3.56) / m, 3.58 - ((i + 1) * 3.56) / m];
      const y = (r) => 0.13 + 0.12 * Math.max(0, (r - 2.1) / 1.48);
      F.lathe(0, 0, 0, [[ra, y(ra)], [Math.max(0.02, ri), y(ri)]], PAL.cobble, { seg, top: false, k: 0.74 + 0.1 * (i % 2) + 0.03 * (i % 3) });
    }
  });
  b.W.pool(0, wy, 0, 2.19, SURF, { seg, hit: 0.9 });
  // drei Schlitze, aus jedem ein Fächer zur Mitte
  for (const a of [PI / 2 + 0.25, -PI / 2 - 0.25, PI]) {
    roh(b, () => F.lathe(0, 0, 0, [[2.52, 0.17], [2.52, 0.225], [2.22, 0.225], [2.22, 0.17]], PAL.darkMetal, { seg: 10, a0: a - 0.42, a1: a + 0.42, top: false, ks: [0.7, 0.8, 0.8, 0.7] }));
    for (const k of paar) {
      const w = a + k * 0.42;
      b.at(sin(w) * 2.37, 0, cos(w) * 2.37, w - PI / 2, () => roh(b, () => F.box(0, 0.165, 0, 0.32, 0.055, 0.03, PAL.darkMetal, { k: 0.76 })));
    }
    const n = b.lod ? 3 : 7;
    for (let i = 0; i < n; i++) {
      const w = a + 0.36 * ((2 * i) / (n - 1) - 1);
      const [x, z] = [sin(w) * 2.36, cos(w) * 2.36];
      bogen(b, [x, 0.36, z], [-x * 0.62, 4.6, -z * 0.62], wy, 0.026);
      F.cyl(x, 0.2, z, 0.035, 0.03, 0.17, IRON, { seg: 6 });
    }
  }
  // Sprudel zwischen den Steinen
  for (const [x, z, h] of [[3.0, 0.75, 0.36], [2.3, 2.1, 0.3], [0.9, 2.95, 0.34], [-2.95, 0.9, 0.3], [-3.0, -0.6, 0.36], [1.5, 1.1, 0.55]]) duese(b, x, z, 0.21, h, rnd, 0.07);
  // Die Mutter mit den drei Kindern auf ihrem Stiel
  erz(b, 'dunkel', () => b.organisch(() => F.lathe(0, 0, -0.1, [[0.34, 0.12], [0.22, 0.3], [0.17, 0.75], [0.3, 1.02], [0.36, 1.12]], grau(110), { seg: b.lod ? 7 : 12, ks: [0.8, 0.9, 1, 1.05, 1.05] })));
  const kurz = { style: 'short', col: HAAR };
  mensch(b, 0.05, 1.04, -0.1, 0.1, 1.12, { hair: { style: 'bun', col: HAAR }, pose: { ar: [0.7, -0.42, 0.4], al: [-0.72, -0.2, 0.42], fr: [0.12, 0.064, 0.06], fl: [-0.12, 0.064, 0] } });
  mensch(b, -0.62, 1.12, 0.12, 0.75, 0.78, { hair: kurz, pose: { ar: [0.4, 0.42, 0.7], al: [-0.55, -0.7, 0.3], fr: [0.3, 0.08, 0.1], fl: [0.08, 0.02, 0.05] } });
  mensch(b, 0.72, 1.12, 0.08, -0.7, 0.8, { hair: { style: 'bob', col: HAAR }, pose: { ar: [0.5, -0.72, 0.35], al: [-0.45, 0.4, 0.7], fr: [-0.06, 0.02, 0.05], fl: [-0.3, 0.08, 0.1] } });
  erz(b, 'dunkel', () => b.organisch(() => { for (const k of paar) F.rod([k * 0.08, 1.02, -0.02], [k * 0.72, 1.16, 0.14], 0.15, grau(120), { r1: 0.1, seg: 7, caps: true }); }));
  // Das kleinste Kind steht auf ihrer Schulter und hält den Ball hoch
  mensch(b, -0.27, 2.06, -0.16, 0.15, 0.66, {
    hair: kurz, pose: { ar: [0.85, -0.05, 0.2], al: [-0.88, 0.25, 0.15], fr: [0.2, 0.064, 0], fl: [0.04, 0.064, 0] },
    extra: (bb, P) => bb.F.ball(P.hands[1][0] - 0.06, P.hands[1][1] + 0.17, P.hands[1][2], 0.17, grau(255), { ws: 10, hs: 7 }),
  });
  // Die beiden Sonnenanbeter liegen nebeneinander auf zwei kurzen Stützen
  b.at(-0.5, 0, 2.35, -0.12, () => {
    erz(b, 'dunkel', () => {
      for (const x of [-0.5, 0.62]) F.box(x, 0.12, 0, 0.13, 0.4, 0.46, grau(90));
      F.box(0.05, 0.47, 0, 1.3, 0.06, 0.5, grau(100), { bottom: true });
    });
    for (const [z, y, ar, al] of [[0.24, 0.72, [0.3, 0.9, 0.15], [-0.35, 0.9, 0.15]], [-0.26, 0.76, [0.75, 0.3, 0.3], [-0.3, 0.9, 0.2]]]) {
      erz(b, 'dunkel', () => b.xf([0.72, y, z], [0, PI / 2, 0], 1.06, () => b.xf([0, 0, 0], [-PI / 2, 0, 0], 1, () => plushFigure(b, { lean: true, hair: { style: z > 0 ? 'short' : 'bob', col: HAAR }, pose: { ar, al, fr: [0.11, 0.064, 0], fl: [-0.09, 0.064, 0.03] } }))));
    }
  });
  // Der Pfahl mit den Vögeln
  erz(b, 'dunkel', () => {
    const [x, z] = [1.75, 2.05];
    F.rod([x, 0.12, z], [x, 1.42, z], 0.075, grau(100), { seg: 8, r1: 0.06, caps: true });
    for (const [y, ry] of [[0.6, 1.2], [0.88, -1.4], [1.12, 1.9]]) {
      F.rod([x, y, z], [x + sin(ry) * 0.28, y + 0.02, z + cos(ry) * 0.28], 0.035, grau(100), { seg: 6, caps: true });
      vogel(b, x + sin(ry) * 0.2, y + 0.03, z + cos(ry) * 0.2, ry, 0.82);
    }
    vogel(b, x, 1.41, z, -0.9, 1.0);
  });
  return [wy, 3.5];
}

/** Meerpferd, das sich aufbäumt: vorn Pferd, hinten eingerollter Fischschwanz. Blick nach +z, s = Größe. */
function meerpferd(b, x, y, z, ry, s, mat = 'bronze') {
  erz(b, mat, () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const g = grau(170);
    const zug = (p, seg = b.lod ? 6 : 10) => p.forEach((q, i) => { if (i) F.rod(p[i - 1].slice(0, 3), q.slice(0, 3), p[i - 1][3], g, { r1: q[3], seg, caps: true }); });
    zug([[0, 0.12, -1.25, 0.07], [0, 0.1, -0.95, 0.14], [0, 0.22, -0.55, 0.22], [0, 0.52, -0.12, 0.27], [0, 0.92, 0.2, 0.27], [0, 1.3, 0.34, 0.19], [0, 1.62, 0.36, 0.14]]);
    for (const k of paar) F.rod([k * 0.04, 0.12, -1.2], [k * 0.3, 0.36, -1.42], 0.07, g, { r1: 0.02, seg: 6, caps: true });
    zug([[0, 1.62, 0.34, 0.15], [0, 1.5, 0.62, 0.12], [0, 1.4, 0.8, 0.08]]);
    for (const k of paar) {
      zug([[k * 0.16, 0.86, 0.36, 0.11], [k * 0.2, 0.98, 0.78, 0.075], [k * 0.2, 0.68, 0.94, 0.055]], 7);
      F.ball(k * 0.2, 0.63, 0.97, 0.07, grau(110), { ws: 7, hs: 4 });
      F.cyl(k * 0.07, 1.7, 0.3, 0.045, 0.008, 0.18, g, { seg: 5 });
      if (!b.lod) F.ball(k * 0.115, 1.6, 0.46, 0.028, ink, { ws: 5, hs: 3 });
    }
    if (!b.lod) for (let i = 0; i < 7; i++) F.ball(0, 1.76 - i * 0.14, 0.22 - 0.04 * i + 0.02 * (i % 2), 0.09, grau(120), { ws: 6, hs: 4, sx: 0.6, sy: 1.2, sz: 1.2 });
  })));
}

// Fuente de Neptuno: aus dem oberen Becken läuft das Wasser rundum über den Rand. Darin fährt Neptun auf dem Muschelwagen, zwei
// Meerpferde bäumen sich auf, vor ihm steht eine Frau mit ihrem Löwen, hinter ihm tanzen die Nymphen.
function monterrey(b, pass, rnd) {
  const { F } = b;
  const wu = 0.34;
  wanne(b, 3.92, 0.09, wu, { t: 0.2 });
  const seg = b.lod ? 20 : 52;
  const rund = { seg, top: false };
  F.lathe(0, 0, 0, [[2.98, 0.12], [2.98, 0.62], [3.06, 0.72], [3.16, 0.78], [3.2, 0.94], [3.14, 0.99], [2.9, 1.0], [2.86, 0.7], [0.02, 0.68]], [STONE, STONE, STONE, STONE, STONE, STONE, STONE, FLOOR], { ...rund, ks: [0.66, 0.8, 0.9, 0.96, 1.05, 1.06, 1.04, 0.85, 0.85] });
  const wy = 0.94;
  b.W.pool(0, wy, 0, 2.89, SURF, { seg, hit: 1.4 });
  kreis(b.lod ? 12 : 40, 3.19, (x, z, a) => bogen(b, [x, 0.97, z], [sin(a) * 0.16, 0.02, cos(a) * 0.16], wu, 0.024));
  // der Wagen: eine große Muschel auf zwei Rädern
  const ry = -0.42;
  b.at(0.35, 0, -0.55, ry, () => {
    erz(b, 'bronze', () => {
      F.box(0, 0.7, 0, 0.8, 0.42, 1.0, grau(110));
      const muschel = [[0.3, 0], [0.6, 0.12], [0.72, 0.34], [0.78, 0.62], [0.74, 0.62], [0.68, 0.34], [0.56, 0.13], [0.02, 0.1]];
      F.lathe(0, 1.02, -0.1, muschel, grau(140), { seg: 12, a0: PI * 0.42, a1: PI * 1.58, facet: true, top: false, ks: [0.7, 0.9, 1, 1.15, 1.15, 0.95, 0.8, 0.8] });
      // die beiden vorderen Kanten
      for (const a of [PI * 0.42, PI * 1.58]) for (let i = 1; i < 4; i++) F.rod([sin(a) * (muschel[i - 1][0] - 0.02), 1.02 + muschel[i - 1][1], cos(a) * (muschel[i - 1][0] - 0.02) - 0.1], [sin(a) * (muschel[i][0] - 0.02), 1.02 + muschel[i][1], cos(a) * (muschel[i][0] - 0.02) - 0.1], 0.04, grau(170), { seg: 6, caps: true });
      F.cyl(0, 1.02, -0.05, 0.56, 0.6, 0.13, grau(130), { seg: 12 });
      for (const k of paar) b.xf([k * 0.56, 1.14, 0.1], [0, 0, PI / 2], 1, () => {
        F.torus(0, 0, 0, 0.36, 0.05, grau(170), { seg: b.lod ? 10 : 20, tube: 5 });
        for (let i = 0; i < 3; i++) F.rod([sin(i * PI / 3) * -0.34, 0, cos(i * PI / 3) * -0.34], [sin(i * PI / 3) * 0.34, 0, cos(i * PI / 3) * 0.34], 0.028, grau(170), { seg: 5 });
      });
    });
    mensch(b, 0, 1.14, 0, 0, 1.42, {
      pose: { ar: [0.42, 0.42, 0.55], al: [-0.5, -0.05, 0.86], fr: [0.13, 0.064, -0.06], fl: [-0.12, 0.064, 0.1] },
      hat: (bb, c, r) => { for (let i = 0; i < 9; i++) { const a = (i * TAU) / 9; bb.F.cyl(c[0] + sin(a) * r * 0.78, c[1] + r * 0.62, c[2] + cos(a) * r * 0.78, 0.035, 0.006, 0.17, grau(200), { seg: 4 }); } bb.F.torus(c[0], c[1] + r * 0.62, c[2], r * 0.8, 0.03, grau(200), { seg: 14, tube: 5 }); },
      extra: (bb, P) => {
        const [x, y, z] = P.hands[0];
        bb.F.rod([x + 0.02, y - 1.0, z], [x - 0.02, y + 0.62, z], 0.026, grau(130), { seg: 6 });
        for (const d of [-0.13, 0, 0.13]) bb.F.rod([x - 0.02, y + 0.62, z], [x - 0.02 + d, y + 0.94 - Math.abs(d) * 0.3, z], 0.022, grau(150), { seg: 5, r1: 0.01, caps: true });
        bb.F.ball(P.head[0], P.head[1] - 0.16, P.head[2] + 0.13, 0.17, HAAR, { ws: 9, hs: 5, sy: 1.2, sz: 0.75 });
      },
    }, 'bronze');
    // die Meerpferde vor dem Wagen
    meerpferd(b, -0.52, 0.84, 1.62, -0.16, 0.9);
    meerpferd(b, 0.52, 0.8, 1.5, 0.2, 0.94);
  });
  // die Frau mit dem Löwen
  b.at(-1.95, 0, 0.75, -0.3, () => {
    erz(b, 'bronze', () => {
      F.lathe(0, 0, 0, [[0.52, 0.68], [0.5, 1.02]], grau(100), { seg: 10, sz: 1.25 });
      b.organisch(() => {
        const g = grau(165);
        const y = 1.02;
        F.rod([0.1, y + 0.5, -0.42], [0.1, y + 0.56, 0.2], 0.17, g, { r1: 0.2, seg: 9, caps: true });
        F.ball(0.1, y + 0.66, 0.3, 0.27, grau(120), { ws: 10, hs: 7 });
        F.ball(0.1, y + 0.7, 0.45, 0.16, g, { ws: 9, hs: 6 });
        F.ball(0.1, y + 0.64, 0.58, 0.09, grau(190), { ws: 7, hs: 4 });
        for (const k of paar) {
          for (const z of [-0.42, 0.22]) F.rod([0.1 + k * 0.12, y + 0.45, z], [0.1 + k * 0.13, y + 0.04, z + 0.05], 0.075, g, { r1: 0.06, seg: 7, caps: true });
          if (!b.lod) F.ball(0.1 + k * 0.065, y + 0.75, 0.59, 0.024, ink, { ws: 5, hs: 3 });
        }
        F.rod([0.1, y + 0.55, -0.4], [0.1, y + 0.3, -0.7], 0.035, g, { seg: 5, caps: true });
      });
    });
    mensch(b, -0.3, 1.02, -0.05, 0.2, 1.1, { dress: true, hair: { style: 'curly', col: HAAR }, pose: { ar: [0.5, -0.5, 0.5], al: [-0.3, 0.92, 0.2], fr: [0.09, 0.064, 0.02], fl: [-0.09, 0.064, 0.02] } }, 'bronze');
  });
  // die tanzenden Nymphen hinten rechts und das Kind mit der Muschel
  for (const [x, z, a, s, ar, al] of [[1.85, -0.55, 0.5, 1.0, [0.5, 0.85, 0.1], [-0.5, 0.82, 0.1]], [2.3, 0.35, 0.8, 0.92, [0.75, 0.4, 0.3], [-0.6, -0.3, 0.6]], [1.25, -1.75, 0.1, 0.95, [0.3, 0.92, 0.2], [-0.7, 0.2, 0.4]]]) {
    erz(b, 'bronze', () => F.lathe(x, 0, z, [[0.34, 0.68], [0.3, 1.02]], grau(100), { seg: 9 }));
    mensch(b, x, 1.02, z, a, s, { dress: true, hair: { style: 'bun', col: HAAR }, pose: { ar, al, fr: [0.12, 0.064, 0.06], fl: [-0.08, 0.064, -0.05] } }, 'bronze');
  }
  erz(b, 'bronze', () => {
    F.lathe(1.55, 0, 1.7, [[0.36, 0.68], [0.32, 0.98]], grau(100), { seg: 9 });
  });
  mensch(b, 1.55, 0.72, 1.62, 0.3, 0.72, { hair: { style: 'curly', col: HAAR }, pose: { ar: [0.05, 0.1, 0.9], al: [-0.4, 0.8, 0.3], sit: true }, extra: (bb, P) => { const [x, y, z] = P.hands[0]; bb.F.rod([x, y, z - 0.1], [x + 0.06, y - 0.06, z + 0.36], 0.06, grau(170), { r1: 0.2, seg: 9, caps: true }); } }, 'bronze');
  // hohe Strahlen hinter den Figuren, niedrige dazwischen
  for (const [x, z, h] of [[-1.15, -1.75, 2.5], [2.2, -1.35, 1.5], [-2.3, -0.75, 1.3], [-0.55, 2.35, 0.55], [0.55, 2.4, 0.45]]) duese(b, x, z, wy, h, rnd, 0.06);
  return [wy, 4.6];
}

export const ORIGINALE5 = {
  Arles: arles, 'Bad Hersfeld': hersfeld, Bensheim: bensheim, Bremen: bremen, 'Béziers': beziers, Erlangen: erlangen,
  Graz: graz, Helsinki: helsinki, Ingolstadt: ingolstadt, Kuopio: kuopio, Lissabon: lissabon, 'Lübeck': luebeck,
  'Nîmes': nimes, 'Osnabrück': osnabrueck, Rastatt: rastatt, 'San Francisco': sanfrancisco, 'Straßburg': strassburg, Wetzlar: wetzlar,
  Bilbao: bilbao, Portland: portland, Dublin: dublin, Cuxhaven: cuxhaven, 'Baden-Baden': badenbaden, Turku: turku, Rostock: rostock, Monterrey: monterrey,
};
