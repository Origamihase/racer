// Steinbrunnen mit Stock, Einfassungen und historischen Figuren. Geometrie in Metern.
// Beim Umschalten des Betriebszustands bleiben die Einfassung und alle Rohre stehen.
import { CITY, PAL } from './citycore.js';
import { ORTSBRUNNEN } from './brunnen-katalog.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { becken, kreis, figur, bogen, sockel, schale } from './brunnen-bauteile.js';
import { blossom } from './parts.js';
import { trog, auslauf } from './brunnen-quellen.js';
import { FONTÄNEN } from './brunnen-fontaenen.js';
import { WÄNDE } from './brunnen-waende.js';
import { TRINKSTELLEN } from './brunnen-trinkstellen.js';
import { DORFPLÄTZE } from './brunnen-dorfplaetze.js';
import { ZAPFSTELLEN } from './brunnen-zapfstellen.js';
import { TECHNIK } from './brunnen-technik.js';
import { WASSERSTELLEN } from './brunnen-wasserstellen.js';
import { DORFBRUNNEN } from './brunnen-dorf.js';
import { BAUWERKE } from './brunnen-bauwerke.js';
import { KUNST } from './brunnen-kunst.js';
import { GRUPPEN } from './brunnen-gruppen.js';
import { ORIGINALE } from './brunnen-originale.js';

const { gold, leaf, wood } = CITY;
const { PI } = Math;

function blüten(b, r, y, n) {
  kreis(n, r, (x, z, a, i) => {
    b.F.ball(x, y, z, 0.175, leaf, { sy: 0.63, ws: 7, hs: 4 });
    blossom(b, x, y + 0.087, z, 0.107, [PAL.red, PAL.chalk, 0xce3881, PAL.gold][i % 4]);
  });
}

function stock(b, o) {
  const { F } = b;
  const { r, h, n, f, e, rund, spitz } = o;
  const y = o.wy ?? (o.koepfe ? 0.87 : 0.66);
  becken(b, r, y, e, o.sz ?? 1);
  const a = rund ? 0.33 : 0.48;
  const option = { seg: rund ? 24 : 4, facet: !rund, a0: rund ? 0 : PI / 4 };
  const top = spitz ? 0.26 : a;
  F.lathe(0, 0, 0, [[a * 1.32, 0.14], [a * 1.32, y + 0.09], [a, y + 0.18], [top, h - 0.2], [top * 1.27, h - 0.1], [top * 1.27, h]], STONE, { ...option, ks: [0.79, 0.95, 1, 1, 0.81, 1.06] });
  if (o.band) kreis(e, r * Math.cos(PI / e), (x, z, t) => b.at(x, 0, z, t, () => F.box(0, 0.47, 0, 2 * r * Math.sin(PI / e), 0.071, 0.042, IRON)));
  if (o.tafeln) kreis(6, 0.67, (x, z, winkel) => figur(b, "relief", x, 1.61, z, winkel, 1.03));
  if (o.blumen) blüten(b, 0.52, h - 0.12, 14);
  kreis(n, a, (x, z, winkel) => {
    if (o.koepfe) figureAt(b, x, 1.31, z, winkel, 0.56);
    spout(b, winkel, a * 0.7, o.koepfe ? 1.38 : Math.min(y + 0.73, h - 0.19), y, { len: 0.46, v: r * 0.6 });
  }, n === 2 && !o.koepfe ? PI / 2 : 0);
  if (o.koepfe) F.cyl(0, h, 0, 0.71, 0.02, f, IRON, { seg: 4, a0: PI / 4, bottom: true });
  else figureAt(b, 0, h, 0, 0, f);
  return [y, h + f];
}

function grab(b) {
  const { F } = b;
  becken(b, 1.83, 0.97);
  kreis(6, 1.86, (x, z, a) => b.at(x, 0, z, a, () => F.extrude([[-0.14, 0.1], [0.14, 0.1], [0.08, 0.96], [-0.08, 0.96]], -0.07, 0.32, STONE)), PI / 6);
  F.rbox(0, 0.11, 0, 0.63, 2.71, 0.64, 0.028, CITY.woodDark);
  F.box(0, 2.77, 0, 0.86, 0.17, 0.86, PAL.timber);
  figureAt(b, 0, 2.94, 0, 0, 0.37);
  for (const k of [-1, 1]) {
    F.rod([k * 0.27, 1.94, 0], [k * 0.98, 1.82, 0], 0.072, IRON);
    F.rod([k * 0.98, 1.82, 0], [k * 1.02, 1.61, 0], 0.072, IRON);
    bogen(b, [k * 1.02, 1.61, 0], [k * 0.36, -0.25, 0], 0.97);
  }
  return [0.97, 3.32];
}

function kelch(b, o) {
  const { F } = b;
  const r = o.mantel ? 1.34 : o.hut ? 1.65 : 2.09;
  const c = o.mantel ? STONE : IRON;
  const h = o.mantel ? 1.11 : 1.43;
  F.cyl(0, 0.1, 0, r * 1.23, r * 1.23, 0.15, STONE);
  F.cyl(0, 0.25, 0, r, r, 0.17, STONE);
  F.lathe(0, 0, 0, [[0.69, 0.42], [0.63, 0.55], [0.36, 0.67], [0.33, h], [0.79, h + 0.17]], c);
  const y = schale(b, h, r, 0.42, 0, c);
  kreis(24, r * 0.96, (x, z) => F.rod([x * 0.34, h + 0.063, z * 0.34], [x, h + r * 0.29, z], 0.042, c, { r1: o.hut ? 0.22 : 0.064, seg: 7, caps: b.zu || 'end' }));
  F.cyl(0, y - 0.26, 0, 0.41, 0.31, 0.81, c);
  for (const k of [-1, 1]) spout(b, k * PI / 2, 0.29, y + 0.36, y, { v: 0.89, len: 0.33 });
  figureAt(b, 0, y + 0.55, 0, 0, o.mantel || o.hut ? 1.51 : 0.93);
  if (!o.mantel && !o.hut) blüten(b, 0.36, y + 1.48, 12);
  return [y, y + (o.mantel || o.hut ? 2.08 : 1.69)];
}

function etagen(b, { e, r, f }) {
  becken(b, r, 0.55, e);
  sockel(b, 0, 0, 1.21, 0.62);
  const y = schale(b, 1.16, r * 0.61, 0.55, 12);
  b.F.cyl(0, y - 0.23, 0, 0.41, 0.24, 0.92, STONE);
  const top = schale(b, y + 0.58, r * 0.38, y, 6);
  b.F.cyl(0, top - 0.14, 0, 0.36, 0.42, 0.27, STONE);
  figureAt(b, 0, top + 0.13, 0, 0, f);
  return [0.55, top + f + 0.13];
}
function bundschuh(b) {
  becken(b, 2.79, 0.46, 8);
  kreis(4, 1.31, (x, z, a) => {
    b.F.rod([x, 0.18, z], [x * 0.76, 1.46, z * 0.76], 0.141, IRON, { r1: 0.093 });
    b.F.rod([x * 0.76, 1.46, z * 0.76], [x * 0.24, 1.86, z * 0.24], 0.098, IRON);
    spout(b, a, 0.91, 1.48, 0.46, { v: 1.14, len: 0.22 });
  }, PI / 4);
  b.F.cyl(0, 1.79, 0, 0.76, 0.69, 0.2, IRON, { bottom: true });
  figureAt(b, 0, 1.99, 0, 0, 1.84);
  return [0.46, 4.65];
}
function traegerin(b) {
  becken(b, 2.78, 0.87, 8, 0.51, -0.34);
  trog(b, -0.98, 1.39, 1.63, 0.94, 0.49);
  sockel(b, 0.49, -0.41, 3.12, 0.53, 6);
  figureAt(b, 0.49, 3.12, -0.41, -0.29, 1.54);
  b.at(0.49, 0, -0.41, 0, () => {
    for (const k of [-1, 1]) spout(b, k * PI / 2, 0.31, 1.66, 0.87);
  });
  b.at(-0.96, 0, 0.85, 0, () => spout(b, 0, 0, 0.9, 0.49, { len: 0.24, v: 0.75 }));
  return [0.87, 4.66, true];
}
function pipen(b) {
  const { F } = b;
  trog(b, 0, 0, 3.45, 3.45, 0.79);
  sockel(b, 0, 0, 2.97, 0.63, 4);
  figureAt(b, 0, 2.97, 0, 0, 1.34);
  // Das weiße Pferd im roten Schild vor dem Löwen bleibt farbig.
  F.extrude([[-0.34, 3.78], [0.34, 3.78], [0.34, 3.35], [0, 3.14], [-0.34, 3.35]], 0.55, 0.6, PAL.red);
  figur(b, 'pferd', 0, 3.31, 0.65, 0, 0.37, 'stein');
  blüten(b, 0.59, 2.89, 15);
  kreis(4, 0, (x, z, a) => spout(b, a, 0.4, 1.65, 0.79, { v: 0.94 }));
  return [0.79, 4.33, true];
}
// Der Marktbrunnen vor dem Rathaus: Obenauf steht das bronzene Brunnenmännlein. krone: Zu Ostern verschwindet die Säule
// unter der Osterkrone, am Beckenrand liegen Blüten
function hilpoltstein(b, { krone }) {
  becken(b, 2.37, 0.67, 8);
  if (krone) blüten(b, 2.09, 0.77, 44);
  if (krone) figureAt(b, 0, 0.74, 0, 0, 2.34);
  sockel(b, 0, 0, 1.88, 0.43);
  if (!krone) figureAt(b, 0, 1.88, 0, 0, 1.12);
  kreis(3, 0, (x, z, a) => spout(b, a, 0.24, 1.42, 0.67), PI / 6);
  return [0.67, krone ? 3.32 : 3];
}
function lese(b) {
  const info = stock(b, { r: 2.95, e: 8, h: 2.91, f: 1.49, n: 4, wy: 1.11 });
  kreis(8, 2.73, (x, z, a, i) => b.at(x, 0, z, a, () => {
    b.F.rbox(0, 0.29, 0, 1.94, 0.72, 0.068, 0.024, STONE);
    b.xf([0, 0.31, 0.05], [0, 0, 0], 1, () => {
      for (const s of [-1, 1]) figur(b, i % 2 ? 'winzer' : 'bauer', s * 0.39, 0, 0, s * -0.61, 0.64, 'stein');
    });
  }));
  return info;
}
function schacht(b, { r, e, deckel, ruine, band, dach, glas, zaun, rad, burg }) {
  const { F } = b;
  F.lathe(0, 0, 0, [[r, 0.11], [r, 0.96], [r + 0.06, 1], [r + 0.06, 1.15], [r - 0.19, 1.15], [r - 0.19, 0.15]], STONE, { seg: e, facet: true, a0: PI / e, ks: [0.81, 1, 0.92, 1, 0.94, 0.29] });
  // (unter einem halb offenen Deckel steht das Wasser bis unter den Rand)
  const wy = deckel ? 1.08 : 0.29;
  const vorn = r * Math.cos(PI / e);
  b.W.pool(0, wy, 0, r - 0.19, SURF, { seg: e, a0: PI / e });
  if (ruine) {
    for (let i = 0; i < 3; i++) kreis(e, r, (x, z, a, j) => {
      F.ball(x, 0.21 + i * 0.35, z, 0.29, STONE, { ws: 7, hs: 4, sy: 0.86 + Math.cos(j) * 0.1, k: 0.9 + (j % 3) * 0.06 });
      if ((j + i) % 4 === 1) F.ball(x, 1.14, z, 0.139, leaf, { sy: 0.54 });
    }, i * PI / e);
    if (band) F.torus(0, 0.66, 0, r + 0.26, 0.044, IRON);
    return [0.29, 1.22];
  }
  if (burg) {
    kreis(8, r - 0.09, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, 1.14, 0, 0.42, 0.32, 0.31, STONE)));
    for (const k of [-1, 1]) F.box(k * 1.28, 0.11, 0, 0.24, 2.67, 0.31, wood);
    F.rod([-1.61, 2.54, 0], [1.61, 2.54, 0], 0.143, wood, { caps: true });
    F.rod([1.51, 2.54, 0], [1.51, 2.17, 0.26], 0.053, IRON);
    F.rod([1.51, 2.17, 0.26], [1.81, 2.17, 0.26], 0.07, IRON, { caps: true });
    figureAt(b, 0, 0.71, 0, 0, 1.83);
    // der Eimer hängt an der Kette knapp über den Zinnen
    F.lathe(0, 1.47, 0, [[0.17, 0], [0.22, 0.32], [0.18, 0.32], [0.16, 0.06]], wood, { seg: 12, bottom: true, ks: [0.8, 1, 0.9, 0.6] });
    for (const y of [1.53, 1.72]) F.torus(0, y, 0, 0.17 + (y - 1.47) * 0.16, 0.016, IRON);
    b.xf([0, 1.79, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.2, 0.016, IRON, { a0: PI / 2, a1: 1.5 * PI }));
    return [0.29, 2.81];
  }
  if (glas) {
    F.cyl(0, 1.14, 0, r, 0.16, 0.82, 0x8bc4ce, { seg: 8, facet: true });
    kreis(8, r, (x, z) => F.rod([x, 1.14, z], [0, 2.03, 0], 0.035, IRON));
    // Die Zisternen hielten Löschwasser vor: vorn der Auslauf für die Eimer
    auslauf(b, 0, 0.84, vorn, { w: 1.5, d: 0.7 });
    return [0.29, 2.04];
  }
  if (dach) {
    for (const k of [-1, 1]) {
      F.box(k * 0.87, 1.13, 0, 0.19, 1.39, 0.21, wood);
      b.xf([k * 0.65, 2.68, 0], [0, 0, -0.53 * k], 1, () => F.box(0, 0, 0, 1.58, 0.14, 2.39, PAL.rust));
    }
    F.rod([-0.91, 2.16, 0], [0.91, 2.16, 0], 0.08, wood);
    F.cyl(0, 1.66, 0, 0.019, 0.019, 0.51, IRON);
    figureAt(b, 0, 1.06, 0, 0, 0.61);
    auslauf(b, 0, 0.84, vorn, { w: 1.62, d: 0.86 });
    return [0.29, 3.17];
  }
  // (zum Wagen hin ist der Zaun offen)
  if (zaun) kreis(12, 1.93, (x, z, a) => Math.cos(a + 0.15) < 0.8 && b.at(x, 0, z, a, () => {
    F.box(0, 0.08, 0, 0.071, 0.68, 0.071, IRON);
    F.box(0, 0.61, 0, 1.13, 0.079, 0.08, IRON);
  }));
  if (deckel) {
    for (const k of [-1, 1]) {
      F.box(k * 1.48, 0.12, 0, 0.11, 1.22, 0.14, wood);
      F.torus(0, 0.6 + k * 0.24, 0, r, 0.033, IRON, { seg: e, a0: PI / e, a1: PI / e + PI * 2 });
    }
    if (zaun) {
      for (let j = -2; j <= 0; j++) F.box(0, 1.15, 0.31 * j, 1.6, 0.11, 0.3, wood);
      auslauf(b, 0, 0.88, vorn + 0.02, { w: 1.38, d: 0.84 });
    } else {
      // Der Deckel ist halb zurückgeschoben, auf dem Rand steht der Eimer
      for (let j = 0; j < 4; j++) F.box(0, 1.15, -0.95 + 0.28 * j, 2 * Math.sqrt(r * r - (0.95 - 0.28 * j) ** 2) + 0.1, 0.09, 0.27, wood);
      figur(b, 'eimer', 0.52, 1.13, 0.86, 0.4, 0.62, 'bunt');
    }
    return [wy, zaun ? 1.34 : 1.75];
  }
  for (const k of [-1, 1]) {
    F.cyl(k * 1.09, 1.1, 0, 0.064, 0.042, 1.32, IRON);
    F.ball(k * 1.09, 2.43, 0, 0.108, gold);
    b.xf([k * 0.86, 2.37, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.219, 0.026, IRON));
  }
  if (rad) {
    F.rod([-1.14, 2.41, 0], [1.14, 2.41, 0], 0.103, wood);
    b.xf([0, 2.41, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.47, 0.083, IRON));
    for (let i = 0; i < 6; i++) F.rod([0, 2.41, 0], [0.46 * Math.cos(i * PI / 3), 2.41 + 0.46 * Math.sin(i * PI / 3), 0], 0.037, IRON);
    figureAt(b, 0, 0.67, 0, 0, 1.69);
    return [0.29, 2.98];
  }
  b.xf([0, 2.41, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 1.09, 0.051, IRON, { a0: PI / 2, a1: 1.5 * PI }));
  F.ball(0, 3.58, 0, 0.118, gold, { sy: 1.48 });
  figureAt(b, 0, 1.42, 0, 0, 2.11);
  return [0.29, 3.76];
}

const MODELLE = {
  original: (b, plan, rnd, pass) => ORIGINALE[pass.ort](b, pass, rnd),
  ...DORFPLÄTZE, ...ZAPFSTELLEN, ...TECHNIK,
  ...WASSERSTELLEN, ...DORFBRUNNEN, ...TRINKSTELLEN, ...BAUWERKE, ...KUNST, ...FONTÄNEN, ...WÄNDE, ...GRUPPEN,
  stock, grab, kelch, etagen, bundschuh, traegerin, pipen, hilpoltstein, lese, schacht,
};
export function ortsmodell(b, pass, rnd) {
  const ort = ORTSBRUNNEN[pass.ort];
  const plan = pass.fest ? ort.fest.bau : ort.bau;
  return MODELLE[plan.typ](b, plan, rnd, pass);
}
