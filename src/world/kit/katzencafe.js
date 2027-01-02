// Das Katzencafé an der Parklücke von München (#576). Adam war dort in einem Café, in dem sechs Katzen wohnen (Video vom 28.03.2019,
// youtu.be/QNVpx1TMaTo). Was hier passiert, spielt game/erlebnis.js (data-erlebnis-katzencafe.js).
//
// Das Café haben wir uns ausgedacht, auch Farben und Schild: Es heißt nur KATZENCAFÉ, und auf dem Dach hat es zwei Ohren. Aus dem Video
// sind der dunkle Boden (3:45), die Regale für die Katzen (6:20) und der grüne Kokoskuchen (5:40). Zum Platz und zur Straße ist es
// offen, damit man die Katzen schon vom Wagen aus sieht.
//
// Die Katzen, der Inhaber und alles, was sich bewegt, kommen aus world/xxl/katzencafe.js.
import { PAL, mix } from './citycore.js';
import { leuchtschrift } from './leuchtschrift.js';
import { frei } from './stil.js';

/** Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, links ist die Straße. */
export const CAFE = { w: 5.4, d: 3.6, boden: 0.12, h: 2.74 };
const K = CAFE;
/** Der Tisch (Mitte, Oberkante, Halbmesser) und die beiden Stühle: Mitte, Sitzfläche, Blick. Mini Adam sitzt auf dem ersten. */
export const TISCH = { x: -0.25, y: 0.64, z: 0.1, r: 0.37 };
export const STUEHLE = [{ x: -0.25, y: 0.5, z: -0.44, ry: 0 }, { x: -1.02, y: 0.5, z: 0.22, ry: 1.25 }];
/** Regale an der Rückwand (Mitte, Oberkante, Breite) und der Kratzbaum (oberste Platte). */
export const REGALE = [{ x: -1.3, y: 1.02, b: 0.72 }, { x: -0.42, y: 1.52, b: 0.7 }, { x: 0.5, y: 1.86, b: 0.78 }, { x: 1.32, y: 1.36, b: 0.6 }];
export const REGAL_Z = -1.5;
export const BAUM = { x: -2.12, y: 1.2, z: -1.1, r: 0.27 };
/** Die Theke rechts, von z0 bis z1, zu den Gästen hin offen. */
export const THEKE = { x: 2.1, y: 1.02, z0: -1.35, z1: 0.15, t: 0.6 };
/** Das Kissen vorn links. */
export const KISSEN = { x: -1.95, y: 0.24, z: 1.15, r: 0.36 };

export const CAFE_FARBEN = frei({
  wand: PAL.wall[0], petrol: PAL.petrol, hell: PAL.frame, boden: mix(PAL.darkMetal, PAL.timber, 0.25), holz: PAL.wood, dunkel: PAL.walnut, licht: PAL.brass, rosa: PAL.wall[2], sisal: PAL.hay, gruen: PAL.crown[3], rot: PAL.brick, metall: PAL.steel,
});
const C = CAFE_FARBEN;

function stuhl(b, { x, y, z, ry }) {
  const { F } = b;
  b.at(x, 0, z, ry, () => {
    F.cyl(0, y - 0.035, 0, 0.17, 0.17, 0.035, C.holz, { seg: 18 });
    for (const [s, v] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) F.rod([s * 0.11, y - 0.03, v * 0.11], [s * 0.15, K.boden, v * 0.15], 0.014, C.dunkel, { seg: 7 });
    // die Lehne: ein Bogen aus gebogenem Holz, darin ein kleinerer
    for (const [r, h] of [[0.15, 0.36], [0.085, 0.25]]) {
      const p = Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI;
        return [-Math.cos(a) * r, y + h * Math.sin(a) ** 0.7, -0.125 - 0.05 * Math.sin(a)];
      });
      for (let i = 0; i < 10; i++) F.rod(p[i], p[i + 1], 0.012, C.dunkel, { seg: 6, caps: i === 9 });
    }
  });
}

function kratzbaum(b) {
  const { F } = b;
  const { x, y, z, r } = BAUM;
  F.rbox(x, K.boden, z, 0.66, 0.05, 0.6, 0.06, C.rosa, { seg: 3 });
  // unten eine Höhle, daneben der Stamm mit Sisal, oben zwei Platten
  F.rbox(x - 0.1, K.boden + 0.05, z - 0.04, 0.4, 0.36, 0.4, 0.05, C.rosa, { seg: 3 });
  b.xf([x - 0.1, K.boden + 0.23, z + 0.1615], [Math.PI / 2, 0, 0], 1, () => F.cyl(0, 0, 0, 0.125, 0.125, 0.003, C.dunkel, { seg: 22 }));
  F.cyl(x + 0.2, K.boden + 0.05, z, 0.055, 0.055, y - K.boden - 0.09, C.sisal, { seg: 12 });
  for (let i = 0; i < 16; i++) F.torus(x + 0.2, K.boden + 0.12 + i * ((y - K.boden - 0.2) / 15), z, 0.054, 0.008, mix(C.sisal, C.holz, 0.5), { seg: 12, tube: 4 });
  F.cyl(x - 0.02, 0.72, z + 0.02, 0.24, 0.24, 0.04, C.rosa, { seg: 20 });
  F.cyl(x + 0.02, y - 0.04, z, r, r, 0.04, C.rosa, { seg: 22 });
  F.torus(x + 0.02, y, z, r - 0.02, 0.028, mix(C.rosa, C.hell, 0.4), { seg: 22, tube: 6 });
  // ein Ball an der Schnur
  F.rod([x + 0.2, y - 0.04, z + 0.2], [x + 0.2, y - 0.3, z + 0.21], 0.004, C.dunkel, { seg: 4 });
  F.ball(x + 0.2, y - 0.34, z + 0.21, 0.045, C.rot, { ws: 12, hs: 9 });
}

function theke(b) {
  const { F, L } = b;
  const { x, y, z0, z1, t } = THEKE;
  const [zm, l] = [(z0 + z1) / 2, z1 - z0];
  F.box(x, K.boden, zm, t - 0.08, 0.09, l - 0.08, C.dunkel, { skip: 'b' });
  F.box(x, K.boden + 0.09, zm, t - 0.04, y - K.boden - 0.13, l - 0.04, C.petrol, { skip: 'b' });
  if (b.lod) {
    F.box(x, y - 0.04, zm, t, 0.04, l, C.holz);
    return;
  }
  // Leisten zu den Gästen hin, eine Pfote darauf
  const vorn = x - (t - 0.04) / 2;
  for (let i = 0; i < 9; i++) F.box(vorn - 0.008, K.boden + 0.12, z0 + 0.1 + (i * (l - 0.2)) / 8, 0.016, y - K.boden - 0.22, 0.05, mix(C.petrol, C.hell, 0.12), { skip: 'r' });
  b.at(vorn - 0.017, 0.6, zm - 0.1, -Math.PI / 2, () => pfote(b, 0, 0, 0, 0.13, C.licht));
  F.rbox(x, y - 0.04, zm, t + 0.05, 0.04, l + 0.05, 0.015, C.holz, { seg: 2, bottom: true });
  // die Kaffeemaschine, Tassen darauf
  b.at(x + 0.04, y, z0 + 0.34, -Math.PI / 2, () => {
    F.rbox(0, 0, 0, 0.46, 0.05, 0.34, 0.03, C.dunkel, { seg: 2 });
    F.rbox(0, 0.05, -0.09, 0.44, 0.3, 0.15, 0.03, C.metall, { seg: 2 });
    F.rbox(0, 0.25, 0.02, 0.46, 0.14, 0.34, 0.03, C.metall, { seg: 2, bottom: true });
    for (const s of [-1, 1]) {
      F.cyl(s * 0.11, 0.21, 0.08, 0.034, 0.034, 0.045, C.dunkel, { seg: 12 });
      F.rod([s * 0.11, 0.225, 0.1], [s * 0.11, 0.215, 0.2], 0.012, C.dunkel, { seg: 6, caps: true });
      for (let i = 0; i < 2; i++) F.cyl(s * (0.07 + 0.09 * i), 0.39, -0.02, 0.026, 0.036, 0.055, C.hell, { seg: 12 });
    }
    L.box(0, 0.315, 0.192, 0.1, 0.02, 0.002, C.licht, { flat: true });
  });
  kuchen(b, x - 0.05, y, z0 + 0.92);
}

/** Der grüne Kokoskuchen auf seinem Teller, ein Stück fehlt. */
function kuchen(b, x, y, z) {
  const { F } = b;
  F.cyl(x, y, z, 0.05, 0.03, 0.06, C.hell, { seg: 14 });
  F.cyl(x, y + 0.06, z, 0.17, 0.17, 0.012, C.hell, { seg: 24 });
  const bogen = { seg: 22, a0: 0.5, a1: Math.PI * 2 - 0.35 };
  for (const [von, h, r, col] of [[0, 0.04, 0.135, C.gruen], [0.04, 0.012, 0.137, C.hell], [0.052, 0.04, 0.135, C.gruen], [0.092, 0.012, 0.139, C.hell]]) F.cyl(x, y + 0.072 + von, z, r, r, h, col, bogen);
  // die beiden Schnittflächen
  for (const a of [bogen.a0, bogen.a1]) {
    const [sx, sz] = [Math.sin(a) * 0.135, Math.cos(a) * 0.135];
    for (const [von, h, col] of [[0, 0.04, C.gruen], [0.04, 0.012, C.hell], [0.052, 0.04, C.gruen], [0.092, 0.012, C.hell]]) {
      const [u, o] = [y + 0.072 + von, y + 0.072 + von + h];
      F.quad([x, u, z], [x + sx, u, z + sz], [x + sx, o, z + sz], [x, o, z], mix(col, C.hell, 0.25), { beide: true });
    }
  }
  for (let i = 0; i < 7; i++) F.ball(x + Math.sin(0.75 + i * 0.75) * 0.1, y + 0.186, z + Math.cos(0.75 + i * 0.75) * 0.1, 0.016, C.rot, { ws: 8, hs: 6 });
}

/** Ein Pfotenabdruck, flach nach +z: Ballen und vier Zehen. */
function pfote(b, x, y, z, r, col) {
  const kreis = (cx, cy, rx, ry) => b.F.extrude(Array.from({ length: 14 }, (_, i) => [x + cx + Math.cos((i / 14) * Math.PI * 2) * rx, y + cy + Math.sin((i / 14) * Math.PI * 2) * ry]), z, z + 0.015, col, { caps: 'f' });
  kreis(0, -0.2 * r, 0.52 * r, 0.42 * r);
  for (const [cx, cy] of [[-0.68, 0.28], [-0.25, 0.66], [0.25, 0.66], [0.68, 0.28]]) kreis(cx * r, cy * r, 0.19 * r, 0.25 * r);
}

function huelle(b) {
  const { F, G, L } = b;
  const near = !b.lod;
  const { w, d, h, boden } = K;
  const [X, Z] = [w / 2, d / 2];
  F.box(0, 0, 0, w, boden, d, C.boden, { skip: 'b' });
  if (near) for (let i = 1; i < 16; i++) F.box(-X + (i * w) / 16, boden, 0, 0.012, 0.003, d - 0.02, mix(C.boden, PAL.ink, 0.5), { skip: 'b' });
  // hinten und rechts eine Wand (alles ein Stück versetzt: Zwei Flächen in derselben Ebene flimmern)
  F.box(0, boden, -Z + 0.06, w - 0.06, h - boden, 0.08, C.wand, { skip: 'b' });
  F.box(X - 0.06, boden, 0.05, 0.08, h - boden, d - 0.16, C.wand, { skip: 'b' });
  // (die helle Wand beginnt erst über der Verkleidung: Dahinter läge sie 6 mm davon entfernt und schimmerte aus der Ferne durch)
  const ab = boden + 0.77;
  G.rect(-0.05, ab, -Z + 0.106, w - 0.24, h - ab - 0.05, C.wand, { licht: true });
  b.at(X - 0.106, 0, 0.05, -Math.PI / 2, () => G.rect(0, ab, 0, d - 0.24, h - ab - 0.05, C.wand, { licht: true, k: 0.95 }));
  // unten herum eine Holzverkleidung
  const sockel = mix(C.petrol, C.hell, 0.42);
  G.rect(-0.05, boden, -Z + 0.112, w - 0.24, 0.78, sockel, { licht: true });
  b.at(X - 0.112, 0, 0.05, -Math.PI / 2, () => G.rect(0, boden, 0, d - 0.24, 0.78, sockel, { licht: true, k: 0.95 }));
  if (near) {
    F.box(-0.05, boden + 0.78, -Z + 0.118, w - 0.24, 0.04, 0.03, C.holz, { skip: 'k' });
    b.at(X - 0.118, 0, 0.05, -Math.PI / 2, () => F.box(0, boden + 0.78, 0, d - 0.24, 0.04, 0.03, C.holz, { skip: 'k' }));
    for (let i = 1; i < 14; i++) F.box(-X + 0.07 + (i * (w - 0.24)) / 14, boden, -Z + 0.114, 0.014, 0.78, 0.008, mix(C.petrol, C.hell, 0.3), { skip: 'kb' });
  }
  for (const [x, z] of [[-X + 0.065, Z - 0.065], [X - 0.065, Z - 0.065], [-X + 0.065, -Z + 0.065]]) F.box(x, 0, z, 0.16, h, 0.16, C.petrol, { skip: 'tb' });
  // Blende mit der Schrift, vorn und zur Straße, darüber ein flaches Dach mit zwei Ohren
  const blende = 0.66;
  F.box(0, h - 0.02, Z - 0.03, w + 0.08, blende, 0.13, C.petrol, { skip: 't' });
  F.box(-X + 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.petrol, { skip: 't' });
  F.box(X - 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.petrol, { skip: 't' });
  F.box(0, h - 0.02, -Z + 0.055, w - 0.1, blende, 0.1, C.petrol, { skip: 't' });
  const dach = h + blende - 0.02;
  F.box(0, dach, 0.02, w + 0.16, 0.07, d + 0.04, C.holz);
  leuchtschrift(b, 'KATZENCAFÉ', 0, h + 0.13, Z + 0.047, 0.37, C.licht, { dick: 0.1 });
  b.at(-X - 0.047, 0, 0, -Math.PI / 2, () => leuchtschrift(b, 'KATZENCAFÉ', 0, h + 0.17, 0, 0.28, C.licht, { dick: 0.1 }));
  for (const s of [-1, 1]) {
    const ohr = (k, z0, z1, col) => F.extrude([[s * 2.02 - 0.44 * k, dach + 0.06], [s * 2.02 + 0.44 * k, dach + 0.06], [s * 2.02 + s * 0.16 * k, dach + 0.06 + 0.74 * k]], z0, z1, col);
    ohr(1, Z - 0.16, Z - 0.02, C.petrol);
    if (near) ohr(0.62, Z - 0.02, Z - 0.008, C.rosa);
  }
  F.box(0, h - 0.05, 0, w - 0.1, 0.05, d - 0.1, C.hell, { skip: 'tfkrl' });
  const mass = {
    w, d, h: dach + 0.84, steht: { breit: w, tief: d, rand: 0.6 },
    regendach: { halb: X + 0.06, hinten: -Z, vorn: Z + 0.04, h }, fleck: [w + 0.4, d + 0.4],
  };
  theke(b);
  for (const r of REGALE) F.rbox(r.x, r.y - 0.045, REGAL_Z - 0.02, r.b, 0.045, 0.36, 0.02, C.holz, { seg: near ? 2 : 1, bottom: true });
  F.cyl(TISCH.x, TISCH.y - 0.035, TISCH.z, TISCH.r, TISCH.r, 0.035, C.holz, { seg: near ? 28 : 10, bottom: true });
  if (!near) {
    F.box(BAUM.x, boden, BAUM.z, 0.3, BAUM.y - boden, 0.3, C.rosa, { skip: 'b' });
    return mass;
  }
  F.cyl(TISCH.x, boden + 0.02, TISCH.z, 0.028, 0.028, TISCH.y - boden - 0.05, C.dunkel, { seg: 10 });
  F.cyl(TISCH.x, boden, TISCH.z, 0.2, 0.05, 0.03, C.dunkel, { seg: 20 });
  for (const s of STUEHLE) stuhl(b, s);
  kratzbaum(b);
  // Winkel unter den Regalen
  for (const r of REGALE) {
    for (const s of [-1, 1]) b.at(r.x + s * r.b * 0.32, r.y - 0.045, -Z + 0.105, -Math.PI / 2, () => F.extrude([[0, 0], [0, -0.14], [0.02, -0.14], [0.26, -0.02], [0.26, 0]], -0.01, 0.01, C.dunkel));
  }
  b.at(KISSEN.x, 0, KISSEN.z, 0, () => {
    F.lathe(0, boden, 0, [[0.28, 0], [0.36, 0.05], [0.35, 0.1], [0.27, 0.125], [0, 0.118]], C.rot, { seg: 24 });
  });
  // Napf und Wasser
  for (const [x, z] of [[1.42, 1.38], [1.68, 1.42]]) {
    F.cyl(x, boden, z, 0.11, 0.09, 0.055, C.hell, { seg: 18 });
    F.cyl(x, boden + 0.047, z, 0.075, 0.075, 0.012, x < 1.5 ? C.dunkel : PAL.skyHorizon, { seg: 16 });
  }
  // an der Wand, was der Inhaber jedem sagt (1:12), und zwei Bilder
  F.rbox(-1.32, 1.62, -Z + 0.12, 1.2, 0.5, 0.025, 0.012, C.petrol, { seg: 1, bottom: true });
  leuchtschrift(b, 'ZU GAST BEI', -1.32, 1.905, -Z + 0.134, 0.105, C.licht, { teil: F, dick: 0.1 });
  leuchtschrift(b, 'DEN KATZEN', -1.32, 1.71, -Z + 0.134, 0.105, C.licht, { teil: F, dick: 0.1 });
  b.at(X - 0.12, 0, 0, -Math.PI / 2, () => {
    for (const [i, u] of [-0.55, 0.2].entries()) {
      F.rbox(u, 1.55, 0, 0.5, 0.56, 0.024, 0.012, C.dunkel, { seg: 1, bottom: true });
      F.rect(u, 1.59, 0.022, 0.42, 0.48, i ? C.rosa : PAL.skyHorizon);
      pfote(b, u, 1.8, 0.022, 0.13, C.dunkel);
    }
  });
  // Lampen über Tisch und Theke
  for (const [x, z] of [[TISCH.x, TISCH.z - 0.1], [1.55, -0.6], [-1.7, 0.4]]) {
    F.rod([x, h - 0.05, z], [x, 2.36, z], 0.007, C.dunkel, { seg: 5 });
    F.lathe(x, 2.18, z, [[0.17, 0], [0.13, 0.09], [0.045, 0.16], [0.02, 0.19]], C.petrol, { seg: 20 });
    F.cyl(x, 2.24, z, 0.02, 0.02, 0.13, C.dunkel, { seg: 6, top: false });
    L.ball(x, 2.19, z, 0.062, C.licht, { ws: 12, hs: 8, flat: true });
  }
  return mass;
}

/** Parkschild vor der Lücke, unter dem P: ein Katzenkopf (platzladen.js parkschild). */
export function katzenZeichen(b, y) {
  const { F } = b;
  const n = b.lod ? 8 : 20;
  const blau = PAL.signBlue;
  F.extrude(Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * 0.155, y + 0.17 + Math.sin((i / n) * Math.PI * 2) * 0.13]), 0.045, 0.062, blau, { caps: 'f' });
  for (const s of [-1, 1]) {
    F.extrude([[s * 0.15, y + 0.19], [s * 0.145, y + 0.375], [s * 0.03, y + 0.29]], 0.045, 0.0625, blau, { caps: 'f' });
  }
  if (b.lod) return;
  for (const s of [-1, 1]) {
    F.extrude(Array.from({ length: 10 }, (_, i) => [s * 0.06 + Math.cos((i / 10) * Math.PI * 2) * 0.022, y + 0.195 + Math.sin((i / 10) * Math.PI * 2) * 0.03]), 0.062, 0.066, PAL.frame, { caps: 'f' });
    for (let i = 0; i < 2; i++) F.extrude([[s * 0.05, y + 0.135 - i * 0.02], [s * 0.2, y + 0.155 - i * 0.045], [s * 0.2, y + 0.147 - i * 0.045], [s * 0.05, y + 0.127 - i * 0.02]], 0.062, 0.066, PAL.frame, { caps: 'f' });
  }
  F.extrude([[-0.022, y + 0.155], [0, y + 0.13], [0.022, y + 0.155]], 0.062, 0.066, PAL.frame, { caps: 'f' });
}

/** Meldet das Café mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const katzencafe = (prop) => prop('platzKatzencafe', 'market', huelle, { tints: [0xffffff] });
