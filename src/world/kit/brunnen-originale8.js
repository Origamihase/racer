// Brunnen nach Fotos der Originale, Teil 8 (Issue 538): Orte, deren Vorbild bis zum 29.12.2026 nur zum Teil belegt war (das †
// in plan/BRUNNEN.md). Zu ihnen gibt es Fotos bei den Gemeinden, Künstlern und Reiseseiten, die Links stehen im Plan.
import { REETDACH } from '../../curve.js';
import { CITY, PAL, mix } from './citycore.js';
import { DECKE, FASSADE, HOLZ } from './palette.js';
import { TAU, STONE, IRON, SURF, JET, FLOOR, figureAt, spout } from './brunnen-formen.js';
import { krone } from './blumen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { trog, VOLL } from './brunnen-quellen.js';
import { GRUEN, grau, roh, erz, stufen, wanne, seiten, ecken, passbecken, pfeiler, teller, blumenkranz, wappen, wasserRing, wasserUmriss, dachhaut } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold, wood, woodDark } = CITY;

/** Rumpf entlang der x-Achse aus Schnitten [x, unten, oben, halbe Breite unten, halbe Breite oben], von links nach rechts. */
function rumpf(b, schnitte, col) {
  const P = schnitte.flatMap(([x, y0, y1, wu, wo]) => [x, y0, -wu, x, y1, -wo, x, y1, wo, x, y0, wu]);
  const n = (schnitte.length - 1) * 4;
  const idx = [0, 2, 1, 0, 3, 2, n, n + 1, n + 2, n, n + 2, n + 3];
  for (let i = 0; i < n; i += 4) for (let j = 0; j < 4; j++) {
    const [p, q] = [i + j, i + ((j + 1) % 4)];
    idx.push(p, q, q + 4, p, q + 4, p + 4);
  }
  b.F.mesh(P, null, idx, col, {});
}
/** Runde Scheibe an einer Wand (Blick +z), t dick. */
const scheibe = (b, x, y, z, r, t, col, o = {}) => b.xf([x, y, z], [PI / 2, 0, 0], 1, () => b.F.cyl(0, 0, 0, r, r, t, col, { seg: 18, ...o }));
/** Ein paar Findlinge [x, z, Radius] auf der Höhe y. */
const findlinge = (b, liste, y = 0.09, col = STONE) => liste.forEach(([x, z, r], i) => b.xf([x, y + r * 0.42, z], [0.2 * (i % 3), i * 1.7, 0.15 * (i % 2)], [1.15, 0.85, 1], () => b.F.ball(0, 0, 0, r, col, { ws: b.lod ? 5 : 8, hs: b.lod ? 3 : 5, k: 0.9 + 0.06 * (i % 3) })));

// Karnevalsbrunnen von Bonifatius Stirnberg: ein Narrenschiff aus Bronze, der Bug rollt sich hoch ein, an Deck steht das Gefolge.
function alsdorf(b) {
  const { F } = b;
  const wy = 0.36;
  wanne(b, 3.85, 0.09, wy, { sz: 0.7, t: 0.34 });
  const deck = 0.98;
  erz(b, 'bronze', () => {
    rumpf(b, [[-2.75, 0.62, 1.42, 0.2, 0.42], [-2.3, 0.3, 1.24, 0.42, 0.7], [-1.0, 0.15, 1.02, 0.6, 0.92], [0.6, 0.15, 0.98, 0.6, 0.92], [1.8, 0.2, 1.1, 0.4, 0.68], [2.65, 0.4, 1.42, 0.12, 0.24]], grau(168));
    // Planken als schmale Leisten, darüber die Reling
    for (const k of [-1, 1]) for (const [y, w0, w1] of b.lod ? [[1.02, 0.94, 0.94]] : [[1.02, 0.94, 0.94], [0.72, 0.83, 0.83]]) F.rod([-1.0, y, k * w0], [0.6, y - 0.03, k * w1], 0.035, grau(205), { seg: 5, caps: true });
    // der Bug: eine Schnecke aus Bronze
    let p = [2.5, 0.95, 0];
    const n = b.lod ? 9 : 20;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const a = -0.25 + t * 7.4;
      const r = 0.74 * (1 - t) + 0.12;
      const q = [2.55 + r * cos(a), 2.12 + r * sin(a), 0];
      F.rod(p, q, 0.17 - 0.1 * Math.max(0, t - 0.02), grau(186), { seg: b.lod ? 5 : 8, r1: 0.17 - 0.1 * t, caps: i === n });
      p = q;
    }
    // der Mast mit der Kanzel des Narren
    F.cyl(-0.25, deck - 0.05, 0, 0.1, 0.08, 1.3, grau(160), { seg: 9 });
    F.cyl(-0.25, deck + 1.2, 0, 0.12, 0.34, 0.16, grau(190), { seg: 14, bottom: true });
  });
  figureAt(b, -0.25, deck + 1.36, 0, 0.25, 1.05);
  const volk = [['akkordeon', -1.35, 0.42, 0.35], ['soldat', 0.72, 0.42, 0.1], ['pfeifer', 1.38, 0.1, 0.5], ['taenzer', -0.72, 0.5, 0.5], ['marktfrau', 0.12, 0.52, -0.3], ['soldat', -2.0, 0.05, 0.1]];
  for (const [id, x, z, a] of b.lod ? volk.slice(0, 3) : volk) figur(b, id, x, deck + (x < -1.8 || x > 1.2 ? 0.1 : -0.01), z, a, 1.0, 'bronze');
  erz(b, 'bronze', () => { for (const [x, z, y] of [[0.72, 0.42, deck], [-2.0, 0.05, deck + 0.11]]) F.lathe(x, y + 0.86, z, [[0.1, 0], [0.13, 0.28], [0.02, 0.32]], grau(150), { seg: 9 }); });
  for (const x of [-1.4, -0.2, 1.0]) for (const k of b.lod ? [1] : [-1, 1]) {
    F.rod([x, 0.66, k * 0.7], [x, 0.7, k * 1.0], 0.04, IRON, { seg: 6, caps: true });
    bogen(b, [x, 0.7, k * 1.02], [0, 0.5, k * 1.1], wy, 0.028);
  }
  return [wy, 3.4];
}

// Brunnen an der Normaluhr: ein flacher Ring aus dunklem Granit, von einem Gang geteilt. Darin steht die Uhr auf hellem Pfeiler.
function binz(b, pass, rnd) {
  const { F } = b;
  const [R, p, h, wy] = [3.95, 0.72, 0.52, 0.42];
  const t = 0.34;
  for (const k of [-1, 1]) {
    const auf = Math.asin(p / R);
    const [a0, a1] = k > 0 ? [auf, PI - auf] : [PI + auf, TAU - auf];
    F.lathe(0, 0, 0, [[R, 0.09], [R, h - 0.04], [R - 0.04, h], [R - t, h], [R - t, 0.2]], STONE, { seg: b.lod ? 10 : 26, a0, a1, top: false, ks: [0.75, 0.95, 1.05, 1, 0.75] });
    const lang = 2 * Math.sqrt(R * R - p * p);
    F.box(k * (p + t / 2), 0.09, 0, t, h - 0.12, lang - 0.12, STONE, { k: 0.95 });
    // kurze Pfosten schließen die Enden des Rings am Gang
    for (const q of [-1, 1]) F.box(k * (p + 0.16), 0.09, q * 3.7, 0.48, h - 0.06, 0.5, STONE, { k: 1.02 });
    // das halbe Rund aus Wasser und sein Boden
    const rw = R - t - 0.01;
    const x0 = p + t;
    const w = Math.acos(x0 / rw);
    const n = b.lod ? 8 : 16;
    const e = Array.from({ length: n + 1 }, (_, i) => [k * rw * cos(w - (2 * w * i) / n), k * rw * sin(w - (2 * w * i) / n)]);
    wasserUmriss(b, wy, e, [k * (x0 + (rw - x0) * 0.5), 0], { hit: 1 });
    F.poly(e.map(([x, z]) => [x, 0.2, z]), FLOOR, {});
    for (const [x, z] of b.lod ? [[2.2, 0]] : [[2.25, 0], [1.75, 1.5], [1.75, -1.5], [2.9, 1.1], [2.9, -1.1]]) duese(b, k * x, z, wy, 0.42, rnd, 0.075);
  }
  roh(b, () => {
    F.box(0, 0.09, 0, 0.92, 0.2, 0.92, PAL.concrete, { k: 0.9 });
    F.frust(0, 0.29, 0, 0.74, 0.74, 0.5, 0.5, 2.55, PAL.chalk);
    F.box(0, 2.84, 0, 0.62, 0.08, 0.62, PAL.concrete, { bottom: true });
    F.box(0, 2.92, 0, 0.84, 0.84, 0.84, PAL.chalk, { bottom: true });
    F.frust(0, 3.76, 0, 1.0, 1.0, 0.04, 0.04, 0.42, PAL.concrete, { bottom: true });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      scheibe(b, 0, 3.34, 0.42, 0.36, 0.03, CITY.ink);
      scheibe(b, 0, 3.34, 0.45, 0.32, 0.02, PAL.frame);
      if (!b.lod) for (let j = 0; j < 12; j++) b.xf([0, 3.34, 0.475], [0, 0, j * PI / 6], 1, () => F.box(0, 0.24, 0, 0.022, 0.05, 0.02, CITY.ink, { bottom: true }));
      b.xf([0, 3.34, 0.48], [0, 0, 1.0], 1, () => F.box(0, -0.03, 0, 0.034, 0.2, 0.02, CITY.ink, { bottom: true }));
      b.xf([0, 3.34, 0.5], [0, 0, -1.05], 1, () => F.box(0, -0.03, 0, 0.026, 0.29, 0.016, CITY.ink, { bottom: true }));
    });
  });
  return [wy, 4.2];
}

// Gefion-Brunnen: hohe Wand aus Klinker, davor auf einer Konsole die Galionsfigur mit ihren Söhnen. Zwei Fischmäuler speien.
function eckernfoerde(b) {
  const { F } = b;
  const z0 = -1.55;
  F.lathe(0, 0, 0.35, [[3.35, 0.09], [3.35, 0.16], [0.02, 0.17]], STONE, { seg: b.lod ? 18 : 40, sz: 0.82, k: 0.72 });
  const wy = 0.42;
  wanne(b, 2.45, 0.14, wy, { sz: 0.66, z: 0.75, t: 0.3 });
  F.box(0, 0.09, z0, 3.3, 0.36, 0.95, STONE, { k: 0.84 });
  F.box(0, 0.45, z0, 3.0, 3.65, 0.72, STONE);
  F.box(0, 4.1, z0, 3.14, 0.12, 0.86, STONE, { k: 0.88, bottom: true });
  const v = z0 + 0.36;
  // die Konsole wächst wie ein Schiffsbug aus der Wand
  erz(b, 'rotstein', () => {
    const o = { bottom: true };
    F.frust(0, 1.42, v + 0.1, 0.34, 0.2, 1.0, 0.62, 0.62, grau(168), o);
    F.box(0, 2.04, v + 0.32, 1.72, 0.14, 0.72, grau(190), o);
    if (!b.lod) for (const k of [-1, 1]) F.rod([k * 0.12, 1.5, v + 0.2], [k * 0.46, 2.02, v + 0.6], 0.045, grau(200), { seg: 6, caps: true });
  });
  figureAt(b, 0, 2.18, v + 0.34, 0, 1.78);
  for (const k of [-1, 1]) figur(b, 'kind', k * 0.62, 2.18, v + 0.3, k * 0.35, 0.86, 'rotstein');
  for (const k of [-1, 1]) {
    // Fischkopf mit offenem Maul
    erz(b, 'dunkel', () => b.organisch(() => b.xf([k * 1.05, 1.32, v], [0.25, 0, 0], 1, () => {
      F.ball(0, 0, 0.1, 0.2, grau(176), { ws: 9, hs: 6, sy: 0.9, sz: 1.35 });
      F.torus(0, -0.02, 0, 0.001, 0.001, grau(176), { seg: 3, tube: 3 });
      for (const s of [-1, 1]) {
        F.ball(s * 0.12, 0.1, 0.2, 0.05, grau(230), { ws: 6, hs: 4 });
        F.ball(s * 0.2, -0.02, 0.02, 0.13, grau(200), { ws: 6, hs: 4, sz: 0.4 });
      }
      F.rod([0, -0.04, 0.3], [0, -0.05, 0.42], 0.1, grau(200), { seg: 9, r1: 0.12, caps: true });
    })));
    bogen(b, [k * 1.05, 1.19, v + 0.42], [0, 0.1, 1.15], wy, 0.045);
  }
  return [wy, 4.2, true];
}

// Johannisbrunnen: langer, schlichter Trog, an seinem Ende der hohe Pfeiler aus gelbem Sandstein, obenauf Nepomuk von 1753.
function geiselwind(b) {
  const { F } = b;
  const wy = 0.86;
  F.box(0.45, 0.09, 0, 3.9, 0.08, 1.7, STONE, { k: 0.72 });
  trog(b, 0.62, 0, 3.4, 1.22, wy, STONE, VOLL);
  const x = -1.55;
  pfeiler(b, 0.09, 0.78, 0.7, 2.75, STONE, { x, aus: 1.36 });
  F.box(x, 2.84, 0, 0.62, 0.22, 0.62, STONE, { k: 0.95 });
  for (let i = 0; i < 4; i++) b.at(x, 0, 0, i * PI / 2, () => {
    F.box(0, 1.55, 0.36, 0.5, 0.85, 0.05, STONE, { k: 1.06, bottom: true });
    wappen(b, 0, 2.0, 0.4, 0.5, STONE);
  });
  roh(b, () => {
    for (const z of [-0.2, 0.2]) {
      F.rod([x + 0.3, 1.32, z], [x + 0.86, 1.27, z], 0.04, IRON, { seg: 8, caps: true });
      bogen(b, [x + 0.88, 1.26, z], [0.7, 0.05, 0], wy, 0.032);
    }
  });
  figureAt(b, x, 3.06, 0, 0.3, 1.5);
  return [wy, 4.6];
}

// Marktbrunnen: gelapptes Becken aus hellem Jurakalk, runde Säule mit eisernem Band, drei lange Röhren, oben die Vase.
function loerrach(b) {
  const { F } = b;
  const wy = 0.94;
  F.lathe(0, 0, 0, [[2.62, 0.09], [2.62, 0.18], [0.02, 0.19]], STONE, { seg: b.lod ? 12 : 32, k: 0.8 });
  passbecken(b, 4, 0.92, 1.36, 0.16, wy, { t: 0.26 });
  F.lathe(0, 0, 0, [[0.62, 0.3], [0.62, 0.95], [0.5, 1.06], [0.4, 1.16], [0.36, 2.5], [0.42, 2.56], [0.56, 2.72], [0.56, 2.82], [0.2, 2.9]], STONE, { seg: b.lod ? 12 : 24, ks: [0.75, 0.95, 1, 0.92, 1, 1.02, 0.9, 1.05, 1] });
  erz(b, 'dunkel', () => {
    F.lathe(0, 1.52, 0, [[0.4, 0], [0.43, 0.03], [0.43, 0.4], [0.4, 0.43]], grau(140), { seg: b.lod ? 12 : 24, bottom: true });
    if (!b.lod) kreis(12, 0.44, (x, z, a) => b.at(x, 1.735, z, a, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.085, 0.018, grau(215), { seg: 10, tube: 4 }))));
  });
  for (const a of [0, TAU / 3, -TAU / 3]) {
    spout(b, a, 0.42, 1.74, wy, { len: 0.86, v: 0.2, pipe: 0.036 });
    F.rod([sin(a) * 0.4, 1.46, cos(a) * 0.4], [sin(a) * 0.98, 1.7, cos(a) * 0.98], 0.018, IRON, { seg: 5 });
  }
  // die Vase
  F.lathe(0, 2.88, 0, [[0.24, 0], [0.12, 0.1], [0.12, 0.18], [0.3, 0.42], [0.34, 0.62], [0.24, 0.72], [0.3, 0.78], [0.12, 0.9], [0.02, 1.05]], STONE, { seg: b.lod ? 10 : 20, ks: [0.8, 0.85, 0.95, 0.95, 1.05, 0.9, 1.05, 1, 1.05] });
  return [wy, 3.95];
}

// Fem fontäner och ett klot: fünf Türme aus gestapelten Bronzekelchen, jeder im eigenen Granitbecken, dazu die geteilte Kugel.
function malmoe(b, pass, rnd) {
  const { F } = b;
  const wy = 0.4;
  for (let i = -2; i <= 2; i++) {
    const [x, z] = [i * 1.58, -1.15 + 0.2 * i * i];
    b.at(x, 0, z, 0, () => {
      F.lathe(0, 0, 0, [[0.74, 0.09], [0.74, 0.42], [0.7, 0.46], [0.58, 0.46], [0.58, 0.2]], STONE, { seg: b.lod ? 12 : 26, top: false, ks: [0.75, 0.95, 1.05, 1, 0.8] });
      b.F.lathe(0, 0.2, 0, [[0.6, 0.004], [0.02, 0.01]], FLOOR, { seg: b.lod ? 12 : 26 });
    });
    b.W.pool(x, wy, z, 0.575, SURF, { seg: b.lod ? 12 : 24, hit: 0.35, c: [x, z] });
    erz(b, 'bronze', () => {
      const kelch = [[0.075, 0], [0.09, 0.05], [0.12, 0.16], [0.19, 0.27], [0.19, 0.3]];
      const teile = b.lod ? [0, 0.9] : [0, 0.3, 0.6, 1.02, 1.32, 1.62];
      for (const y of teile) F.lathe(x, 0.2 + y, z, b.lod ? [[0.13, 0], [0.13, 0.85]] : kelch, grau(178), { seg: b.lod ? 7 : 14, ks: b.lod ? undefined : [0.7, 0.85, 0.95, 1.05, 1.1], bottom: true });
      F.lathe(x, 1.1, z, [[0.1, 0], [0.34, 0.06], [0.4, 0.13], [0.36, 0.13], [0.1, 0.08]], grau(196), { seg: b.lod ? 10 : 22, bottom: true });
      F.lathe(x, 2.1, z, [[0.09, 0], [0.05, 0.1], [0.11, 0.2], [0.02, 0.34]], grau(205), { seg: 10 });
    });
    kreis(b.lod ? 3 : 7, 0.39, (dx, dz, a) => bogen(b, [x + dx, 1.2, z + dz], [sin(a) * 0.12, 0.04, cos(a) * 0.12], wy, 0.02), 0.4 * i);
  }
  // die Kugel: unten Granit, oben Bronze
  const [kx, kz, r] = [0, 1.85, 0.74];
  F.lathe(kx, 0, kz, [[0.5, 0.09], [0.5, 0.16]], STONE, { seg: 18, k: 0.8 });
  const halb = (von, bis) => Array.from({ length: b.lod ? 5 : 9 }, (_, i, n = b.lod ? 4 : 8) => von + ((bis - von) * i) / n).map((w) => [Math.max(0.01, r * cos(w)), r * sin(w)]);
  F.lathe(kx, 0.14 + r, kz, halb(-PI / 2, -0.02), STONE, { seg: b.lod ? 12 : 28 });
  erz(b, 'bronze', () => {
    F.lathe(kx, 0.14 + r, kz, halb(0.0, PI / 2), grau(188), { seg: b.lod ? 12 : 28 });
    F.lathe(kx, 0.12 + r, kz, [[r + 0.005, 0], [r + 0.03, 0.02], [r + 0.03, 0.05], [r + 0.005, 0.07]], grau(140), { seg: b.lod ? 12 : 28, bottom: true });
  });
  if (!b.lod) for (const [x, z, id, a] of [[-0.16, 0.05, 'taenzer', 0.6], [0.18, -0.02, 'pfeifer', -0.5]]) figur(b, id, kx + x, 0.1 + 2 * r, kz + z, a, 0.34, 'bronze');
  return [wy, 2.45];
}

// Gerhard-Brunnen: grün gestrichenes Gusseisen auf achteckigen Stufen, aus dem Becken wächst eine schlanke gotische Spitze.
function rendsburg(b) {
  const { F } = b;
  const y0 = stufen(b, 8, [3.95, 3.5, 3.05], 0.15);
  const wy = 1.4;
  roh(b, () => {
    wanne(b, 2.45, y0, wy, { n: 8, t: 0.2, col: GRUEN });
    seiten(b, 8, 2.45, (i, w) => {
      F.box(0, y0 + 0.24, 0.01, w * 0.78, 0.46, 0.04, GRUEN, { k: 0.86, bottom: true });
      if (!b.lod) for (const k of [-1, 0, 1]) b.xf([k * w * 0.25, y0 + 0.47, 0.03], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.13, 0.026, GRUEN, { seg: 12, tube: 4, k: 1.25 }));
    });
    ecken(b, 8, 2.47, () => F.box(0, y0, 0, 0.16, wy + 0.08 - y0, 0.16, GRUEN, { k: 1.1 }));
    // Sockel mit Tafel und Wappen
    F.lathe(0, 0, 0, [[0.95, 0.95], [0.95, 1.5], [0.8, 1.62]], GRUEN, { seg: 8, facet: true, a0: PI / 8, k: 0.9 });
    F.box(0, 1.6, 0, 1.02, 1.05, 1.02, GRUEN);
    F.box(0, 2.65, 0, 1.2, 0.12, 1.2, GRUEN, { k: 1.12, bottom: true });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
      if (i % 2) F.box(0, 1.78, 0.52, 0.66, 0.66, 0.04, CITY.ink, { bottom: true });
      else wappen(b, 0, 2.1, 0.54, 0.62, gold);
      spout(b, 0, 0.8, 1.68, wy, { len: 0.42, v: 0.85, col: GRUEN, pipe: 0.04 });
      // Maßwerk: Spitzbogen mit Giebel
      const o = [[-0.4, 2.77], [0.4, 2.77], [0.4, 3.75], [0, 4.45], [-0.4, 3.75]];
      const loch = [[-0.26, 2.95], [0.26, 2.95], [0.26, 3.55], [0.15, 3.78], [0, 3.95], [-0.15, 3.78], [-0.26, 3.55]];
      F.extrude(o, 0.34, 0.44, GRUEN, { holes: [loch] });
      F.box(0, 2.95, 0.36, 0.045, 0.98, 0.05, GRUEN, { k: 1.15 });
    });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      F.box(x * 0.46, 2.77, z * 0.46, 0.15, 1.1, 0.15, GRUEN, { k: 1.08 });
      F.frust(x * 0.46, 3.87, z * 0.46, 0.2, 0.2, 0.02, 0.02, 0.62, GRUEN, { k: 1.12, bottom: true });
    }
    F.box(0, 2.77, 0, 0.52, 1.15, 0.52, GRUEN, { k: 0.6 });
    F.lathe(0, 3.7, 0, [[0.4, 0], [0.38, 0.5], [0.05, 2.35]], GRUEN, { seg: 8, facet: true, a0: PI / 8, ks: [0.9, 1, 1.15] });
    if (!b.lod) for (let j = 0; j < 4; j++) kreis(4, 0.37 - j * 0.075, (x, z) => F.ball(x, 4.4 + j * 0.4, z, 0.06, GRUEN, { ws: 5, hs: 4, k: 1.2 }), PI / 4);
    F.ball(0, 6.08, 0, 0.1, gold, { ws: 9, hs: 6 });
    F.lathe(0, 6.14, 0, [[0.04, 0], [0.13, 0.14], [0.015, 0.42]], gold, { seg: 8, facet: true });
  });
  return [wy, 6.6];
}

// Stadtbrunnen von Frijo Müller-Belecke: ein gepflasterter Hügel mit Findlingen, in der Mitte sprudelt ein Baumstumpf aus Bronze.
function schneverdingen(b, pass, rnd) {
  const { F } = b;
  const wy = 0.5;
  F.lathe(0, 0, 0, [[4.1, 0.09], [4.05, 0.14], [2.9, 0.42], [2.05, 0.56], [1.95, 0.56], [1.9, 0.26], [0.02, 0.24]], [STONE, STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 18 : 40, ks: [0.7, 0.82, 0.92, 1, 1, 0.8, 0.8], top: false });
  if (!b.lod) for (const [r, y] of [[2.35, 0.51], [2.9, 0.42], [3.5, 0.274]]) F.lathe(0, y, 0, [[r + 0.03, -0.05], [r + 0.025, 0.012], [r - 0.025, 0.025], [r - 0.03, -0.04]], PAL.cobble, { seg: 40, k: 0.72, top: false });
  b.W.pool(0, wy, 0, 1.9, SURF, { seg: b.lod ? 18 : 40, hit: 1.1 });
  erz(b, 'bronze', () => b.organisch(() => {
    F.lathe(0, 0, 0, [[0.86, 0.22], [0.62, 0.62], [0.46, 1.1], [0.5, 1.55], [0.66, 1.9], [0.5, 1.96], [0.3, 1.8]], grau(150), { seg: b.lod ? 7 : 11, facet: true, ks: [0.7, 0.85, 0.95, 0.9, 1.1, 1, 0.6] });
    kreis(b.lod ? 4 : 8, 0.74, (x, z, a, i) => F.rod([x * 1.35, 0.3, z * 1.35], [x * 0.7, 0.95 + 0.12 * (i % 3), z * 0.7], 0.17, grau(165), { seg: 6, r1: 0.1 }));
    kreis(b.lod ? 3 : 7, 0.48, (x, z, a, i) => F.rod([x, 1.7, z], [x * 1.25, 2.05 + 0.13 * (i % 3), z * 1.25], 0.13, grau(172), { seg: 6, r1: 0.05, caps: true }), 0.3);
  }));
  for (const [x, z, h] of [[0, 0, 0.75], [0.22, 0.12, 0.5], [-0.2, 0.1, 0.55]].slice(0, b.lod ? 1 : 3)) {
    F.cyl(x, 1.75, z, 0.05, 0.04, 0.2, PAL.steel, { seg: 7 });
    bogen(b, [x, 1.96, z], [x * 2.6 + 0.1, h * 4.2, 0.55 + z * 2], wy, 0.04);
  }
  kreis(b.lod ? 3 : 6, 0.62, (x, z, a) => bogen(b, [x, 1.98, z], [sin(a) * 0.75, 1.1, cos(a) * 0.75], wy, 0.032), 0.5);
  // Sagenfiguren: der Riese stemmt einen Findling, die anderen schleppen und schauen
  const [gx, gz] = [2.35, 1.15];
  figureAt(b, gx, 0.44, gz, 0.5, 1.45);
  roh(b, () => findlinge(b, [[gx + 0.02, gz + 0.02, 0.36]], 1.88, PAL.stone));
  const s = b.lod ? 'slice' : null;
  for (const [id, x, z, a, h] of [['bauer', -2.4, 1.05, -0.5, 1.25], ['schmied', -1.35, 2.25, 0.2, 1.2], ['traegerin', 1.1, -2.6, 0.4, 1.2]].slice(0, s ? 1 : 3)) figur(b, id, x, 0.42, z, a, h, 'bronze');
  findlinge(b, [[2.0, -1.7, 0.5], [-2.7, -0.7, 0.42], [0.55, 2.75, 0.4], [-2.0, -2.0, 0.36], [3.05, -0.35, 0.36]], 0.3);
  return [wy, 2.75];
}

// Freiligrath-Brunnen: vier Pfeiler tragen eine viereckige Platte, darunter steht die gemusterte Säule mit der Schale.
function soest(b) {
  const { F } = b;
  const wy = 0.62;
  F.lathe(0, 0, 0, [[2.68, 0.09], [2.68, 0.2], [0.02, 0.21]], STONE, { seg: b.lod ? 16 : 36, k: 0.78 });
  wanne(b, 2.35, 0.18, wy, { t: 0.3 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b.at(x * 1.55, 0, z * 1.55, Math.atan2(x, z), () => F.box(0, 0.18, 0, 0.72, 0.72, 0.5, STONE, { k: 0.95 }));
    // Pfeiler
    F.box(x * 0.86, 0.22, z * 0.86, 0.42, 0.72, 0.42, STONE, { k: 0.88 });
    F.frust(x * 0.86, 0.94, z * 0.86, 0.32, 0.32, 0.27, 0.27, 1.75, STONE);
    F.box(x * 0.86, 2.69, z * 0.86, 0.4, 0.14, 0.4, STONE, { k: 1.05, bottom: true });
  }
  F.box(0, 2.83, 0, 2.36, 0.2, 2.36, STONE, { bottom: true });
  F.box(0, 3.03, 0, 2.14, 0.12, 2.14, STONE, { k: 0.93 });
  // die gedrehte Säule mit der Schale
  F.lathe(0, 0, 0, [[0.36, 0.2], [0.36, 0.78], [0.2, 0.86], [0.2, 1.5], [0.24, 1.56]], STONE, { seg: 14, ks: [0.7, 0.9, 1, 1, 1.05] });
  if (!b.lod) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const [a, c] = [i * PI / 2 + j * 0.7, i * PI / 2 + (j + 1) * 0.7];
    F.rod([sin(a) * 0.2, 0.86 + j * 0.16, cos(a) * 0.2], [sin(c) * 0.2, 0.86 + (j + 1) * 0.16, cos(c) * 0.2], 0.036, STONE, { seg: 5 });
  }
  const oben = teller(b, 1.54, 0.56, 0.24);
  F.cyl(0, oben - 0.06, 0, 0.06, 0.045, 0.24, IRON, { seg: 8 });
  kreis(b.lod ? 4 : 8, 0.55, (x, z, a) => bogen(b, [x, 1.79, z], [sin(a) * 0.32, 0.05, cos(a) * 0.32], wy, 0.026), PI / 8);
  bogen(b, [0.05, oben + 0.18, 0], [0.12, 1.4, 0.12], oben, 0.03);
  // der Aufsatz mit Giebel und Bildnis
  F.box(0, 3.15, 0, 1.24, 0.94, 0.9, STONE);
  F.box(0, 4.09, 0, 1.38, 0.1, 1.04, STONE, { k: 1.05, bottom: true });
  F.extrude([[-0.69, 4.19], [0.69, 4.19], [0, 4.66]], -0.48, 0.48, STONE);
  scheibe(b, 0, 3.62, 0.44, 0.38, 0.05, STONE, { k: 0.78 });
  b.xf([0, 3.62, 0.49], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.38, 0.045, STONE, { seg: b.lod ? 10 : 20 }));
  b.organisch(() => {
    F.ball(0, 3.7, 0.5, 0.17, STONE, { ws: 10, hs: 6, sy: 1.25, sz: 0.55 });
    F.ball(0, 3.42, 0.49, 0.26, STONE, { ws: 10, hs: 5, sy: 0.5, sz: 0.4 });
    F.ball(0, 3.8, 0.47, 0.19, STONE, { ws: 9, hs: 5, sy: 0.75, sz: 0.55, k: 0.72 });
    F.ball(0, 3.56, 0.53, 0.12, STONE, { ws: 8, hs: 5, sy: 0.9, sz: 0.5, k: 0.72 });
  });
  return [wy, 4.7];
}

// Seehund-Brunnen: ein flacher gepflasterter Hügel, darum die Wasserrinne. Oben sonnt sich die Familie aus Bronze.
function wyk(b, pass, rnd) {
  const { F } = b;
  const wy = 0.3;
  F.lathe(0, 0, 0, [[4.0, 0.09], [4.0, 0.34], [3.96, 0.38], [3.66, 0.38], [3.62, 0.16], [2.95, 0.15], [2.92, 0.36], [2.2, 0.62], [1.2, 0.8], [0.02, 0.86]], [STONE, STONE, STONE, STONE, FLOOR, STONE, STONE, STONE, STONE], { seg: b.lod ? 20 : 44, ks: [0.75, 0.95, 1.05, 1, 0.8, 0.8, 0.9, 0.96, 1, 1.02] });
  b.W.pool(0, wy, 0, 3.62, SURF, { r0: 2.955, seg: b.lod ? 20 : 44, hit: 3.3, rings: 0.4 });
  if (!b.lod) for (const [r, y] of [[2.55, 0.505], [1.9, 0.68], [1.25, 0.8]]) F.lathe(0, y, 0, [[r + 0.03, -0.04], [r + 0.025, 0.02], [r - 0.025, 0.035], [r - 0.03, -0.03]], PAL.cobble, { seg: 44, k: 0.75, top: false });
  figureAt(b, -0.35, 0.76, 0.1, 0.35, 1.25);
  figur(b, 'robbe', 1.15, 0.72, 0.35, -0.5, 0.92);
  figur(b, 'robbe', 0.35, 0.7, 1.35, 0.15, 0.56);
  kreis(b.lod ? 4 : 8, 3.28, (x, z) => duese(b, x, z, wy, 0.3, rnd, 0.035), PI / 8);
  return [wy, 2.0];
}

// Iris Fountain: flaches Rund mit breitem hellem Rand. Am Grund liegt eine Blüte aus Mosaik, aus ihrer Mitte steigt ein Strahl.
function newport(b, pass, rnd) {
  const { F } = b;
  const wy = 0.4;
  const R = 3.95;
  F.lathe(0, 0, 0, [[R, 0.09], [R, 0.42], [R - 0.05, 0.47], [R - 0.75, 0.47], [R - 0.78, 0.44], [R - 0.78, 0.2]], STONE, { seg: b.lod ? 22 : 48, top: false, ks: [0.75, 0.95, 1.05, 1, 0.95, 0.8] });
  const r = R - 0.79;
  roh(b, () => {
    F.lathe(0, 0.2, 0, [[r + 0.03, 0.003], [0.02, 0.005]], PAL.petrol, { seg: b.lod ? 22 : 48, k: 1.5 });
    const n = 12;
    const farben = [PAL.wall[4], PAL.wall[0]];
    for (let i = 0; i < n; i++) b.at(0, 0, 0, i * TAU / n, () => {
      const blatt = (l0, l1, w, y, col) => F.poly([[0, y, l0], [w * 0.75, y, l0 + (l1 - l0) * 0.4], [w, y, l0 + (l1 - l0) * 0.7], [w * 0.55, y, l1 - 0.1], [0, y, l1], [-w * 0.55, y, l1 - 0.1], [-w, y, l0 + (l1 - l0) * 0.7], [-w * 0.75, y, l0 + (l1 - l0) * 0.4]].reverse(), col, {});
      blatt(0.45, 2.95, 0.56, i % 2 ? 0.225 : 0.245, farben[i % 2]);
      if (!b.lod) blatt(0.75, 2.3, 0.26, i % 2 ? 0.265 : 0.285, i % 2 ? PAL.wall[4] : PAL.chalk);
    });
    F.lathe(0, 0.2, 0, [[0.62, 0], [0.62, 0.08], [0.02, 0.085]], PAL.gold, { seg: 18 });
  });
  b.W.pool(0, wy, 0, r, SURF, { seg: b.lod ? 22 : 48, hit: 0.8 });
  duese(b, 0, 0, wy, 2.1, rnd, 0.12);
  return [wy, 2.7];
}

// Bonifaziusbrunnen: Trinknische mit Fliesenwand, großes weißes Relief im Lorbeerkranz, darunter der Hahn über dem Metallbecken.
function salzschlirf(b) {
  const { F } = b;
  const z0 = -0.75;
  roh(b, () => {
    F.box(0, 0.09, z0, 3.7, 3.35, 0.3, DECKE.rot);
    F.box(0, 3.44, z0, 3.86, 0.14, 0.44, CITY.slateDark, { bottom: true });
    for (const k of [-1, 1]) F.box(k * 1.92, 0.09, z0 + 0.06, 0.24, 3.35, 0.5, CITY.slateDark);
    // Fugen der Fliesen
    if (!b.lod) {
      for (let i = 0; i < 8; i++) F.box(0, 1.2 + i * 0.28, z0 + 0.152, 3.6, 0.018, 0.012, DECKE.dunkelrot, { bottom: true });
      for (let i = -6; i <= 6; i++) F.box(i * 0.28, 1.1, z0 + 0.152, 0.018, 2.3, 0.018, DECKE.dunkelrot);
    }
    // Relief: ovale Platte, Kopf mit Bart, Mantel, Kranz und Girlande
    const zr = z0 + 0.17;
    b.organisch(() => {
      F.ball(0, 2.32, zr - 0.02, 0.62, PAL.chalk, { ws: 18, hs: 9, sy: 1.22, sz: 0.1, k: 0.9 });
      F.ball(0, 2.56, zr + 0.06, 0.17, PAL.chalk, { ws: 10, hs: 6, sy: 1.2, sz: 0.6 });
      F.ball(0, 2.43, zr + 0.09, 0.13, PAL.chalk, { ws: 8, hs: 5, sy: 1.1, sz: 0.6, k: 0.9 });
      F.ball(0, 2.0, zr + 0.03, 0.4, PAL.chalk, { ws: 10, hs: 6, sy: 0.85, sz: 0.3 });
      kreis(b.lod ? 12 : 28, 0.68, (x, y) => F.ball(x, 2.32 + y * 1.18, zr + 0.02, 0.085, PAL.chalk, { ws: 6, hs: 4, sz: 0.7 }));
      if (!b.lod) for (const k of [-1, 1]) for (let i = 0; i < 10; i++) F.ball(k * (0.72 + i * 0.09), 2.9 - 0.38 * sin((i / 9) * PI), zr, 0.075, PAL.chalk, { ws: 6, hs: 4, sz: 0.6 });
    });
    // Theke aus dunklem Stein mit eingelassenem Becken
    const [w, d, zt] = [0.78, 0.6, 0.02];
    F.box(0, 0.09, zt - 0.07, 3.3, 0.72, 1.06, CITY.slateDark);
    for (const k of [-1, 1]) F.box(k * (w / 2 + 0.68), 0.81, zt - 0.05, 1.36, 0.2, 1.14, CITY.slateDark, { k: 1.12 });
    for (const [z, t] of [[zt - 0.05 - (d / 2 + 0.135), 0.27], [zt - 0.05 + d / 2 + 0.135, 0.27]]) F.box(0, 0.81, z, w, 0.2, t, CITY.slateDark, { k: 1.12 });
    F.box(0, 0.815, zt - 0.05, w, 0.02, d, PAL.steel);
  });
  const wy = 0.92;
  b.W.poolRect(0, wy, -0.03, 0.78, 0.6, SURF);
  erz(b, 'gold', () => {
    F.rod([0, 1.5, z0 + 0.14], [0, 1.5, 0.0], 0.04, grau(200), { seg: 8, caps: true });
    F.cyl(0, 1.34, 0.0, 0.032, 0.045, 0.2, grau(200), { seg: 8, bottom: true });
    F.box(0, 1.55, -0.16, 0.24, 0.045, 0.05, grau(225), { bottom: true });
    F.cyl(0, 1.5, -0.16, 0.03, 0.03, 0.07, grau(200), { seg: 7 });
  });
  bogen(b, [0, 1.33, 0], [0, -0.05, 0.02], wy, 0.032);
  return [wy, 3.6, true];
}

/** Jahreszahl aus erhabenen Ziffern (nur 0, 1, 8 und 9) auf einer Wand mit Blick +z. */
function jahr(b, zahl, x, y, z, h, col) {
  const { F } = b;
  const ring = (px, py, r) => b.xf([px, py, z], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, r, h * 0.075, col, { seg: 12, tube: 4 }));
  [...zahl].forEach((c, i) => {
    const px = x + (i - (zahl.length - 1) / 2) * h * 0.66;
    if (c === '1') F.box(px, y - h / 2, z, h * 0.14, h, 0.03, col, { bottom: true });
    else if (c === '0') b.xf([px, y, z], [PI / 2, 0, 0], [0.72, 1, 1.5], () => F.torus(0, 0, 0, h * 0.3, h * 0.075, col, { seg: 14, tube: 4 }));
    else {
      ring(px, y + (c === '9' ? h * 0.2 : h * 0.22), h * 0.2);
      if (c === '8') ring(px, y - h * 0.22, h * 0.21);
      else F.rod([px + h * 0.2, y + h * 0.18, z], [px + h * 0.02, y - h * 0.48, z], h * 0.07, col, { seg: 5, caps: true });
    }
  });
}

// Historischer Königsbrunnen: runder Schacht aus Ziegeln mit eiserner Zier, darüber ein offener Pavillon mit dunkelrotem Dach.
function koenigsbrunn(b) {
  const { F } = b;
  const wy = 0.98; // (bis unter den Rand)
  roh(b, () => F.lathe(0, 0, 0, [[3.15, 0.09], [3.15, 0.17], [0.02, 0.18]], PAL.cobble, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU }));
  F.lathe(0, 0, 0, [[0.98, 0.17], [0.98, 0.94]], STONE, { seg: b.lod ? 12 : 24, top: false });
  roh(b, () => F.lathe(0, 0, 0, [[0.97, 0.94], [1.06, 0.94], [1.06, 1.06], [0.74, 1.06], [0.74, 0.3], [0.02, 0.3]], [PAL.concrete, PAL.concrete, PAL.concrete, PAL.brick, PAL.brick], { seg: b.lod ? 12 : 24, top: false, ks: [0.7, 0.95, 1.05, 0.85, 0.6, 0.6] }));
  b.W.pool(0, wy, 0, 0.735, SURF, { seg: b.lod ? 12 : 24, hit: 0 });
  // Bügel aus Schmiedeeisen
  kreis(4, 0.9, (x, z, a) => {
    F.rod([x, 1.04, z], [x * 0.92, 1.62, z * 0.92], 0.024, IRON, { seg: 6 });
    F.rod([x * 0.92, 1.62, z * 0.92], [x * 0.5, 2.02, z * 0.5], 0.024, IRON, { seg: 6 });
    F.rod([x * 0.5, 2.02, z * 0.5], [0, 2.16, 0], 0.024, IRON, { seg: 6 });
    if (!b.lod) b.at(x * 0.78, 1.4, z * 0.78, a + PI / 2, () => b.xf([0, 0, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.13, 0.016, IRON, { seg: 14, tube: 4 })));
  }, PI / 4);
  F.lathe(0, 2.1, 0, [[0.05, 0], [0.12, 0.1], [0.04, 0.2], [0.015, 0.42]], IRON, { seg: 8, bottom: true });
  const R = 2.75;
  roh(b, () => {
    ecken(b, 8, R, () => {
      F.box(0, 0.17, 0, 0.16, 2.42, 0.16, woodDark);
      F.rod([0, 2.0, 0.02], [0, 2.5, -0.5], 0.045, woodDark, { seg: 5 });
    });
    seiten(b, 8, R, (i, w) => {
      F.box(0, 2.44, 0, w, 0.18, 0.14, woodDark, { bottom: true });
      if (i === 0 || (b.lod && i % 2)) return;
      for (const y of [0.5, 0.98]) F.box(0, y, 0, w - 0.16, 0.07, 0.06, woodDark, { bottom: true });
      if (!b.lod) for (const k of [-1.5, -0.5, 0.5, 1.5]) F.box(k * w * 0.2, 0.3, 0, 0.05, 0.7, 0.04, woodDark, { bottom: true });
      if (i > 2 && i < 6) {
        F.box(0, 0.56, -0.36, w - 0.5, 0.06, 0.36, wood, { bottom: true });
        for (const k of [-1, 1]) F.box(k * (w / 2 - 0.45), 0.17, -0.36, 0.08, 0.39, 0.3, woodDark);
      }
    });
    dachhaut(b, DECKE.dunkelrot, () => F.lathe(0, 2.6, 0, [[3.3, 0], [3.3, 0.09], [1.7, 0.86], [0.12, 1.5]], DECKE.dunkelrot, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, bottom: true, ks: [0.7, 0.8, 0.95, 1.05] }));
    F.lathe(0, 4.08, 0, [[0.14, 0], [0.1, 0.12], [0.02, 0.46]], DECKE.zinn, { seg: 8 });
  });
  return [wy, 4.5];
}

// Fuente de los Tres Chorros: Mauer aus grauen Quadern mit zwei Gesimsen, darin drei spitze bemooste Schlitze, darüber 1890.
function adeje(b) {
  const { F } = b;
  const zf = -0.6;
  const w = 4.5;
  const wy = 0.66;
  F.box(0, 0.09, zf - 0.62, w - 0.05, 3.0, 0.6, STONE, { k: 0.92 });
  const spitz = (x) => [[x - 0.3, 0.64], [x + 0.3, 0.64], [x + 0.17, 1.12], [x, 1.42], [x - 0.17, 1.12]];
  F.extrude([[-w / 2, 0.09], [w / 2, 0.09], [w / 2, 1.62], [-w / 2, 1.62]], zf - 0.34, zf, STONE, { holes: [-1.2, 0, 1.2].map(spitz) });
  roh(b, () => {
    F.box(0, 0.5, zf - 0.33, w - 0.4, 1.02, 0.12, CITY.leafDark, { k: 0.75 });
    if (!b.lod) for (const x of [-1.2, 0, 1.2]) for (let i = 0; i < 6; i++) F.ball(x + 0.12 * ((i % 3) - 1) * (1 - i / 9), 0.68 + i * 0.1, zf - 0.2, 0.1, i % 2 ? CITY.leafDark : CITY.leaf, { ws: 6, hs: 4, sz: 0.6, k: 0.8 });
  });
  F.box(0, 1.62, zf - 0.16, w + 0.1, 0.3, 0.42, STONE, { k: 1.03, bottom: true });
  F.box(0, 1.92, zf - 0.24, w - 0.06, 0.62, 0.3, STONE, { k: 0.96 });
  F.box(0, 2.54, zf - 0.2, w + 0.14, 0.36, 0.5, STONE, { k: 1.05, bottom: true });
  F.box(0, 2.9, zf - 0.32, w - 0.1, 0.22, 0.56, STONE, { k: 0.82 });
  roh(b, () => {
    F.box(0, 2.02, zf - 0.075, 0.96, 0.44, 0.035, PAL.chalk, { bottom: true, k: 0.92 });
    jahr(b, '1890', 0, 2.24, zf - 0.045, 0.3, DECKE.dunkelrot);
  });
  // die Fugen der Quader
  if (!b.lod) for (const [x, y, h] of [[-1.7, 1.93, 0.6], [1.15, 1.93, 0.6], [-0.75, 2.56, 0.32], [1.5, 2.56, 0.32], [-1.75, 0.75, 0.84], [1.78, 0.75, 0.84]]) F.box(x, y, y > 2.5 ? zf + 0.045 : y > 1.9 ? zf - 0.095 : zf - 0.005, 0.022, h, 0.03, STONE, { k: 0.6, bottom: true });
  // Trog am Fuß der Mauer und die Seitenmauer aus Bruchstein
  const [d, zt] = [1.25, zf + 0.62];
  F.box(0, 0.09, zt + d / 2 - 0.12, w, 0.62, 0.3, STONE);
  for (const k of [-1, 1]) F.box(k * (w / 2 - 0.13), 0.09, zt - 0.06, 0.26, 0.6, d - 0.36, STONE, { k: 0.95 });
  F.box(0, 0.09, zt - 0.08, w - 0.52, 0.12, d - 0.32, STONE, { k: 0.75 });
  b.W.poolRect(0, wy, zt - 0.08, w - 0.52, d - 0.34, SURF);
  // (vorn niedriger als an der Wand, sonst steht sie zwischen dem Wagen und dem Wasser)
  F.box(-w / 2 - 0.4, 0.09, -0.72, 0.7, 1.55, 0.86, STONE, { k: 0.8 });
  F.box(-w / 2 - 0.4, 0.09, 0.43, 0.7, 0.56, 1.44, STONE, { k: 0.8 });
  findlinge(b, [[-2.65, 0.75, 0.32], [-2.6, 0.1, 0.34]], 0.56);
  findlinge(b, [[-2.68, -0.6, 0.33]], 1.5);
  for (const x of [-1.2, 0, 1.2]) bogen(b, [x, 1.34, zf - 0.06], [0, 0, 0.95], wy, 0.042);
  return [wy, 3.2, true];
}

// Brunnen am Eichenzeller Schlösschen: Bronzeschale auf dicker Säule, Köpfe schauen rundum über den Rand, weitere sitzen obenauf.
function eichenzell(b) {
  const { F } = b;
  roh(b, () => {
    F.box(0, 0.09, 0, 3.8, 0.06, 3.8, PAL.concrete, { k: 0.9 });
    if (!b.lod) for (let i = -1; i <= 1; i++) {
      F.box(i * 0.95, 0.14, 0, 0.025, 0.018, 3.78, PAL.asphalt);
      F.box(0, 0.143, i * 0.95 + 0.2, 3.78, 0.02, 0.025, PAL.asphalt);
    }
  });
  const kopf = (x, y, z, a, s) => b.xf([x, y, z], [0, a, 0], s, () => b.organisch(() => {
    F.cyl(0, -0.16, 0, 0.09, 0.075, 0.16, grau(215), { seg: 8, bottom: true });
    F.ball(0, 0.1, 0, 0.16, grau(250), { ws: b.lod ? 6 : 10, hs: b.lod ? 4 : 7, sy: 1.2 });
    F.ball(0, 0.17, -0.03, 0.17, grau(170), { ws: b.lod ? 6 : 9, hs: b.lod ? 4 : 5, sy: 0.95 });
    if (b.lod) return;
    F.ball(0, 0.08, 0.17, 0.035, grau(215), { ws: 6, hs: 4, sy: 1.4 });
    for (const k of [-1, 1]) F.ball(k * 0.06, 0.13, 0.145, 0.022, grau(60), { ws: 5, hs: 3 });
    F.ball(0, -0.0, 0.14, 0.035, grau(170), { ws: 6, hs: 3, sy: 0.6 });
  }));
  const wy = 1.285; // knapp unter dem Rand der Schale
  const r = 1.12;
  // (helle Patina: Fast schwarz sah man vom Wagen nur eine Vase)
  erz(b, 'dunkel', () => {
    F.lathe(0, 0, 0, [[0.5, 0.15], [0.5, 0.22], [0.42, 0.27], [0.42, 0.78], [0.5, 0.84], [0.86, 0.92], [1.08, 1.1], [r, 1.32], [r - 0.08, 1.32], [r - 0.14, 1.12], [0.04, 1.0]], grau(215), { seg: b.lod ? 14 : 32, ks: [0.7, 0.8, 0.9, 0.95, 1, 0.9, 0.98, 1.08, 1, 0.8, 0.8], top: false });
    F.lathe(0, 0, 0, [[0.17, 1.0], [0.1, 1.22], [0.09, 1.72], [0.17, 1.86], [0.05, 1.98]], grau(220), { seg: 10 });
    kreis(7, r - 0.03, (x, z, a) => kopf(x, 1.42, z, a, 0.92), PI / 7);
    kreis(3, 0.2, (x, z, a) => kopf(x, 1.98, z, a, 0.86));
    kopf(0, 2.32, 0, 0.3, 0.92);
  });
  b.W.pool(0, wy, 0, r - 0.11, SURF, { seg: b.lod ? 14 : 30, hit: 0.6 });
  kreis(3, 0.34, (x, z, a) => bogen(b, [x, 1.97, z], [sin(a) * 0.72, 0.12, cos(a) * 0.72], wy, 0.02));
  return [wy, 2.65];
}

// Lagune von Tropical Islands: drei Hütten mit steilem Reetdach stehen auf dem Felsband, dazwischen fallen zwei Wasserfälle.
function krausnick(b) {
  const { F } = b;
  const wy = 0.42;
  const zb = 0.62;
  F.lathe(0, 0, zb, [[2.12, 0.09], [2.12, 0.4], [2.04, 0.5], [1.86, 0.5], [1.8, 0.185]], STONE, { seg: b.lod ? 16 : 32, sx: 1.18, sz: 0.94, top: false, ks: [0.8, 0.95, 1.05, 1, 0.85] });
  roh(b, () => F.lathe(0, 0.19, zb, [[1.84, 0], [0.02, 0.006]], PAL.petrol, { seg: 20, sx: 1.18, sz: 0.94, k: 2.4 }));
  b.W.pool(0, wy, zb, 1.83, SURF, { seg: b.lod ? 16 : 32, sx: 1.18, sz: 0.94, hit: 1.2, c: [0, zb] });
  // das Felsband
  const fels = [[-2.0, -0.62, 0.92, 1.0, 1.5], [-1.02, -0.98, 1.1, 0.72, 1.3], [0, -0.82, 1.24, 1.02, 1.5], [1.02, -0.98, 1.1, 0.72, 1.3], [2.0, -0.62, 0.92, 1.0, 1.5]];
  fels.forEach(([x, z, w, h, d], i) => {
    F.rbox(x, 0.09, z, w * 1.06, h, d, 0.12, STONE, { k: 0.9 + 0.05 * (i % 2) });
    if (!b.lod) F.rbox(x + 0.1 * (i - 2), 0.09, z + d / 2 - 0.05, w * 0.7, h * 0.55, 0.34, 0.1, STONE, { k: 0.84 });
  });
  for (const x of [-1.0, 1.0]) {
    const n = b.lod ? 3 : 6;
    for (let i = 0; i < n; i++) bogen(b, [x - 0.3 + (0.6 * i) / (n - 1), 0.86, -0.36], [0, 0.05, 0.75], wy, 0.06);
    b.W.poolRect(x, 0.835, -0.9, 0.7, 1.1, SURF);
  }
  roh(b, () => [[-2.0, -0.7, 1.08, 0.9], [0, -0.85, 1.1, 1.05], [2.0, -0.7, 1.08, 0.9]].forEach(([x, z, y, s]) => b.xf([x, y, z], [0, 0, 0], s, () => {
    F.lathe(0, 0, 0, [[0.44, -0.02], [0.44, 0.62]], CITY.brickDark, { seg: 8, facet: true, a0: PI / 8 });
    F.box(0, 0, 0.4, 0.26, 0.5, 0.05, CITY.ink, { k: 0.9 });
    kreis(b.lod ? 4 : 8, 0.56, (px, pz) => F.cyl(px, -0.02, pz, 0.035, 0.03, 0.62, woodDark, { seg: 5 }), PI / 8);
    b.dach(() => F.lathe(0, 0.52, 0, [[0.76, 0], [0.74, 0.1], [0.46, 0.55], [0.2, 1.02], [0.03, 1.3]], PAL.hay, { seg: b.lod ? 8 : 14, bottom: true, ks: [0.45, 0.58, 0.68, 0.76, 0.85] }), REETDACH);
  })));
  figureAt(b, 2.3, 0.3, 0.62, 0, 1.75);
  return [wy, 3.1, true];
}

// Grandscape-Brunnen: großes, dunkles Becken, randvoll bis zur Kante. Viele Bögen springen vom Rand zur Mitte.
function colony(b, pass, rnd) {
  const { F } = b;
  const wy = 0.86;
  const R = 3.98;
  roh(b, () => {
    F.lathe(0, 0, 0, [[R - 0.18, 0.09], [R - 0.18, 0.2], [R - 0.06, 0.24], [R - 0.06, 0.74], [R, 0.78], [R, 0.89], [R - 0.42, 0.89], [R - 0.46, 0.8], [R - 0.46, 0.5]], PAL.darkMetal, { seg: b.lod ? 22 : 52, top: false, ks: [0.7, 0.75, 0.9, 0.95, 1.1, 1.25, 1.2, 0.9, 0.8] });
    F.lathe(0, 0.495, 0, [[R - 0.44, 0.006], [0.02, 0.008]], PAL.darkMetal, { seg: b.lod ? 22 : 52, k: 0.9 });
  });
  b.W.pool(0, wy, 0, R - 0.45, SURF, { seg: b.lod ? 22 : 52, hit: 1.5 });
  kreis(b.lod ? 8 : 18, R - 0.72, (x, z, a) => bogenstrahl(b, x, z, wy, a, 2.15, 4.3));
  // die Lichter liegen als Spirale im Wasser
  roh(b, () => {
    const n = b.lod ? 8 : 22;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = t * 9.4;
      const r = 0.5 + 1.9 * t;
      F.cyl(sin(a) * r, wy - 0.02, cos(a) * r, 0.075, 0.075, 0.045, i % 2 ? PAL.awning[0] : PAL.orange, { seg: 8 });
    }
  });
  duese(b, 0, 0, wy, 1.9, rnd, 0.1);
  return [wy, 2.9];
}
/** Kleine Düse am Beckenrand, die im hohen Bogen zur Mitte springt. */
function bogenstrahl(b, x, z, wy, a, v, h) {
  b.F.cyl(x, wy - 0.05, z, 0.055, 0.045, 0.23, PAL.steel, { seg: 7 });
  bogen(b, [x, wy + 0.18, z], [-sin(a) * v, h, -cos(a) * v], wy, 0.032);
}

// Sauerbrunnen Volkmarsen: runder Pavillon aus Holz und Glas, das graue Dach schwingt sich wie ein Zelt zur Spitze.
function volkmarsen(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[3.2, 0.09], [3.2, 0.2], [0.02, 0.21]], STONE, { seg: b.lod ? 14 : 36, k: 0.85 });
  const n = 12;
  const R = 2.5;
  roh(b, () => {
    ecken(b, n, R, () => {
      F.box(0, 0.2, 0, 0.15, 2.36, 0.15, CITY.brickDark);
      if (!b.lod) F.rod([0, 2.12, 0.05], [0, 2.52, 0.42], 0.045, CITY.brickDark, { seg: 5 });
    });
    seiten(b, n, R, (i, w) => {
      F.box(0, 2.38, 0, w, 0.18, 0.12, CITY.brickDark, { bottom: true });
      // (zwei Seiten sind offen: durch die eine sieht der ankommende Wagen die Hähne, durch die andere BrunnenTV)
      if (i <= 1) return;
      F.box(0, 0.2, 0, w - 0.14, 0.36, 0.08, CITY.brickDark, { k: 0.85 });
      F.box(0, 0.56, 0, w - 0.15, 1.8, 0.03, PAL.glassDark);
      if (!b.lod) F.box(0, 1.42, 0, w - 0.14, 0.05, 0.06, CITY.brickDark, { bottom: true });
    });
    dachhaut(b, DECKE.schiefer, () => F.lathe(0, 2.5, 0, [[3.2, 0], [3.2, 0.09], [2.35, 0.42], [1.5, 0.86], [0.8, 1.42], [0.34, 1.98]], DECKE.schiefer, { seg: b.lod ? 12 : 24, facet: true, bottom: true, ks: [0.6, 0.78, 0.88, 0.96, 1.04, 1.1] }));
    F.lathe(0, 4.46, 0, [[0.27, 0], [0.27, 0.24]], PAL.glassDark, { seg: 8, facet: true });
    dachhaut(b, DECKE.schiefer, () => F.lathe(0, 4.7, 0, [[0.42, 0], [0.42, 0.05], [0.03, 0.36]], DECKE.schiefer, { seg: 8, facet: true, bottom: true }));
  });
  // die Zapfstelle in der offenen Seite
  const wy = 0.94;
  trog(b, 0, 2.0, 1.1, 0.56, wy);
  roh(b, () => {
    F.box(0, 0.2, 1.62, 1.1, 1.62, 0.16, PAL.steel, { k: 0.9 });
    for (const k of [-1, 1]) {
      F.rod([k * 0.27, 1.62, 1.7], [k * 0.27, 1.6, 1.98], 0.036, PAL.steel, { seg: 7, caps: true });
      F.cyl(k * 0.27, 1.48, 1.97, 0.036, 0.04, 0.14, PAL.steel, { seg: 7, bottom: true });
      F.box(k * 0.27, 1.65, 1.84, 0.17, 0.05, 0.05, PAL.signBlue, { bottom: true });
      bogen(b, [k * 0.27, 1.48, 1.97], [0, -0.05, 0.02], wy, 0.036);
    }
  });
  return [wy, 5.1, true];
}

// Dorfbrunnen Rust: schweres rundes Becken aus rotem Sandstein, auf dem Pfeiler liegt eine Platte, darauf die Figurengruppe.
function rust(b) {
  const { F } = b;
  const wy = 0.88;
  F.lathe(0, 0, 0, [[2.3, 0.09], [2.42, 0.2], [2.48, 0.62], [2.44, 0.88], [2.3, 1.02], [2.08, 1.04], [1.89, 0.94], [1.87, 0.5], [0.02, 0.48]], STONE, { seg: b.lod ? 16 : 40, top: false, ks: [0.7, 0.82, 0.94, 1, 1.05, 1.02, 0.9, 0.75, 0.75] });
  b.W.pool(0, wy, 0, 1.86, SURF, { seg: b.lod ? 16 : 40, hit: 0.95 });
  F.lathe(0, 0, 0, [[0.52, 0.5], [0.5, 1.7], [0.58, 1.8]], STONE, { seg: 12, facet: true, ks: [0.8, 1, 0.9] });
  F.lathe(0, 0, 0, [[0.6, 1.78], [0.98, 1.88], [1.02, 1.98], [0.98, 2.04], [0.02, 2.06]], STONE, { seg: b.lod ? 14 : 28, bottom: true, ks: [0.75, 0.9, 1.05, 1.05, 1] });
  // Stamm, an dem die Figuren lehnen
  b.organisch(() => F.lathe(0, 2.04, 0, [[0.5, 0], [0.4, 0.5], [0.3, 1.2], [0.22, 1.7], [0.06, 1.86]], STONE, { seg: 7, facet: true, ks: [0.8, 0.9, 0.95, 1, 1] }));
  figureAt(b, 0, 2.05, 0.4, 0, 1.55);
  for (const [id, a, h] of b.lod ? [['bauer', 2.1, 1.7]] : [['bauer', 2.1, 1.7], ['traegerin', -2.1, 1.6]]) figur(b, id, sin(a) * 0.4, 2.05, cos(a) * 0.4, a, h, 'rotstein');
  kreis(b.lod ? 4 : 8, 1.0, (x, z, a) => bogen(b, [x, 1.95, z], [sin(a) * 0.3, 0.02, cos(a) * 0.3], wy, 0.022), PI / 8);
  return [wy, 3.95];
}

// Brunnen in Pfronten: runder Trog aus rauem Stein. Ein Bub mit Mütze streckt den Arm aus, das Mädchen hält die Hände ans Wasser.
function pfronten(b) {
  const { F } = b;
  const wy = 0.86;
  F.lathe(0, 0, 0, [[1.74, 0.09], [1.78, 0.5], [1.8, 0.88], [1.84, 0.92], [1.84, 1.06], [1.56, 1.06], [1.54, 0.5], [0.02, 0.48]], STONE, { seg: b.lod ? 16 : 36, top: false, ks: [0.72, 0.85, 0.94, 1, 1.06, 1.02, 0.78, 0.75] });
  b.W.pool(0, wy, 0, 1.55, SURF, { seg: b.lod ? 16 : 36, hit: 0.7 });
  F.lathe(0, 0, 0, [[0.36, 0.48], [0.33, 1.13], [0.27, 1.2]], STONE, { seg: b.lod ? 10 : 20, ks: [0.75, 0.96, 1.06] });
  erz(b, 'dunkel', () => {
    F.lathe(0, 1.19, 0, [[0.2, 0], [0.13, 0.07], [0.09, 0.2], [0.03, 0.26]], grau(120), { seg: 9 });
  });
  erz(b, 'dunkel', () => kreis(b.lod ? 4 : 8, 0.29, (x, z) => F.rod([x * 0.25, 1.29, z * 0.25], [x, 1.35, z], 0.024, grau(140), { seg: 6, caps: true }), PI / 8));
  kreis(b.lod ? 4 : 8, 0.3, (x, z, a) => bogen(b, [x, 1.355, z], [sin(a) * 1.05, 0.45, cos(a) * 1.05], wy, 0.018), PI / 8);
  // das Mädchen sitzt auf dem Rand, die Füße im Wasser
  figureAt(b, 1.6, 0.68, 0.22, -PI / 2 - 0.14, 1.32);
  const [x, z] = [-2.1, 0.5];
  const a = PI / 2 + 0.2;
  figur(b, 'kind', x, 0.09, z, a, 1.72, 'dunkel');
  // Schirmmütze
  erz(b, 'dunkel', () => b.at(x, 0, z, a, () => {
    F.ball(0, 1.62, -0.01, 0.29, grau(110), { ws: 10, hs: 6, sy: 0.62 });
    b.xf([0, 1.6, 0.27], [0.25, 0, 0], 1, () => F.cyl(0, -0.015, 0, 0.17, 0.17, 0.035, grau(95), { seg: 10, bottom: true }));
  }));
  return [wy, 1.95];
}

// Brunnen am Marktplatz in Rüdersdorf: Achteck aus Kalkstein mit gerahmten Feldern, darin der hohe Pfeiler mit runder Kappe.
function ruedersdorf(b) {
  const { F } = b;
  const wy = 0.86;
  F.lathe(0, 0, 0, [[2.72, 0.09], [2.72, 0.2], [0.02, 0.21]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, k: 0.8 });
  wanne(b, 2.5, 0.19, wy, { n: 8, t: 0.26 });
  seiten(b, 8, 2.5, (i, w) => {
    for (const [px, py, pw, ph] of [[0, 0.36, w * 0.76, 0.06], [0, 0.66, w * 0.76, 0.06], [-w * 0.35, 0.42, 0.06, 0.24], [w * 0.35, 0.42, 0.06, 0.24]]) F.box(px, py, 0.01, pw, ph, 0.045, STONE, { k: 1.08, bottom: true });
  });
  const e = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[0.95, 0.3], [0.95, 0.72], [0.9, 0.78], [0.68, 0.78], [0.68, 1.1], [0.62, 1.16], [0.44, 1.16]], STONE, { ...e, ks: [0.7, 0.9, 1, 0.95, 0.95, 1.04, 1] });
  F.lathe(0, 0, 0, [[0.42, 1.12], [0.4, 2.62], [0.48, 2.7], [0.48, 2.86], [0.4, 2.92]], STONE, { ...e, ks: [0.9, 1, 0.9, 1.05, 1] });
  F.lathe(0, 2.9, 0, [[0.38, 0], [0.36, 0.16], [0.25, 0.32], [0.03, 0.4]], STONE, { seg: b.lod ? 8 : 16, ks: [0.95, 1, 1.05, 1.08] });
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.38, 1.72, wy, { len: 0.5, v: 0.55, pipe: 0.04 });
  return [wy, 3.35];
}

// Brunnen der Praça Nova: großes Rund aus beigem Stein, in der Mitte ein blauer Zylinder mit weißem Kelch. Bogengitter davor.
function mindelo(b, pass, rnd) {
  const { F } = b;
  const wy = 0.9;
  const R = 3.3;
  F.lathe(0, 0, 0, [[R + 0.12, 0.09], [R + 0.12, 0.26], [R, 0.34], [R, 0.78], [R + 0.05, 0.84], [R + 0.14, 0.9], [R + 0.14, 1.06], [R + 0.06, 1.12], [R - 0.28, 1.12], [R - 0.3, 0.5], [0.02, 0.48]], [STONE, STONE, STONE, STONE, STONE, STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 20 : 48, top: false, ks: [0.75, 0.85, 0.92, 0.98, 0.9, 1, 1.06, 1.08, 0.9, 0.8, 0.8] });
  b.W.pool(0, wy, 0, R - 0.305, SURF, { seg: b.lod ? 20 : 48, hit: 1.1 });
  roh(b, () => {
    F.cyl(0, 0.48, 0, 0.52, 0.52, 1.1, PAL.awning[1], { seg: b.lod ? 12 : 24 });
    F.lathe(0, 1.56, 0, [[0.6, 0], [0.6, 0.09], [0.3, 0.2], [0.16, 0.48], [0.16, 0.58], [0.42, 0.72], [0.66, 0.89], [0.66, 1.03], [0.6, 1.03], [0.585, 0.89], [0.04, 0.88]], PAL.frame, { seg: b.lod ? 12 : 26, bottom: true, ks: [0.85, 1, 0.95, 0.95, 0.9, 0.9, 1, 1.05, 1, 0.85, 0.85] });
  });
  b.W.pool(0, 2.54, 0, 0.58, SURF, { seg: b.lod ? 12 : 26, hit: 0.3 });
  duese(b, 0, 0, 2.54, 0.42, rnd, 0.045);
  kreis(b.lod ? 5 : 10, 0.66, (x, z, a) => bogen(b, [x, 2.6, z], [sin(a) * 0.5, 0.1, cos(a) * 0.5], wy, 0.024));
  // niedriges Gitter aus Bögen, vorn herum
  const RG = 3.95;
  const n = b.lod ? 12 : 30;
  roh(b, () => {
    for (let i = 0; i <= n; i++) {
      const a = -1.75 + (3.5 * i) / n;
      if (i < n) {
        const w = (2 * RG * sin(3.5 / n / 2)) + 0.02;
        b.at(sin(a + 1.75 / n) * RG, 0, cos(a + 1.75 / n) * RG, a + 1.75 / n, () => {
          F.box(0, 0.16, 0, w, 0.03, 0.03, DECKE.dunkelrot, { bottom: true });
          F.box(0, 0.52, 0, w, 0.03, 0.03, DECKE.dunkelrot, { bottom: true });
          if (b.lod) return;
          const m = 6;
          for (let j = 0; j < m; j++) {
            const [p, q] = [PI * (j / m), PI * ((j + 1) / m)];
            F.rod([-cos(p) * w * 0.5, 0.18 + sin(p) * 0.33, 0], [-cos(q) * w * 0.5, 0.18 + sin(q) * 0.33, 0], 0.013, DECKE.dunkelrot, { seg: 4 });
          }
        });
      }
      if (i % (b.lod ? 4 : 5) === 0) F.box(sin(a) * RG, 0.09, cos(a) * RG, 0.06, 0.56, 0.06, DECKE.dunkelrot);
    }
  });
  return [wy, 3.1];
}

// Fränkisch-Crumbach: Steintrommeln wie dicke Mühlsteine, drei unten, eine obenauf. Oben sprudelt es, dann läuft das Wasser weiter.
function crumbach(b, pass, rnd) {
  const { F } = b;
  const wy = 0.2;
  F.lathe(0, 0, 0, [[3.5, 0.09], [3.5, 0.24], [3.46, 0.27], [3.2, 0.27], [3.18, 0.13], [0.02, 0.12]], [STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 18 : 40, top: false, ks: [0.75, 0.9, 1, 0.98, 0.8, 0.8], k: 0.9 });
  b.W.pool(0, wy, 0, 3.18, SURF, { seg: b.lod ? 18 : 40, hit: 2.4 });
  const trommel = (x, y, z, r, h, k) => {
    F.lathe(x, y, z, [[r - 0.04, 0], [r, 0.05], [r + 0.02, h * 0.5], [r, h - 0.05], [r - 0.05, h], [r - 0.2, h], [r - 0.26, h - 0.08], [0.02, h - 0.1]], STONE, { seg: b.lod ? 12 : 26, bottom: true, k, ks: [0.72, 0.82, 0.95, 1, 1.08, 1.06, 0.85, 0.8] });
    b.W.pool(x, y + h - 0.035, z, r - 0.22, SURF, { seg: b.lod ? 12 : 24, hit: r * 0.6, c: [x, z] });
  };
  const unten = [[0.95, 0.12, 1.02, 1.18, 0.88, 0.9], [-1.32, 0.12, 0.25, 1.02, 0.8, 0.82], [0.62, 0.12, -1.2, 1.05, 0.84, 0.86]];
  for (const t of unten) trommel(...t);
  trommel(0.12, 0.92, 0.02, 1.02, 0.42, 1);
  duese(b, 0.12, 0.02, 1.31, 0.62, rnd, 0.075);
  const n = b.lod ? 5 : 11;
  for (let i = 0; i < n; i++) {
    const a = 0.3 + (i * TAU) / n;
    // Wo unter der oberen Trommel eine andere liegt, landet das Wasser darauf, sonst im flachen Becken
    const [x, z] = [0.12 + sin(a) * 1.03, 0.02 + cos(a) * 1.03];
    const auf = unten.find(([ux, , uz, r]) => Math.hypot(x + sin(a) * 0.16 - ux, z + cos(a) * 0.16 - uz) < r - 0.24);
    bogen(b, [x, 1.33, z], [sin(a) * 0.45, 0.02, cos(a) * 0.45], auf ? auf[1] + auf[4] - 0.035 : wy, 0.03);
  }
  unten.forEach(([x, , z, r, h]) => {
    const w = Math.atan2(x, z);
    for (const d of b.lod ? [0] : [-0.5, 0, 0.5]) bogen(b, [x + sin(w + d) * (r + 0.02), 0.12 + h - 0.01, z + cos(w + d) * (r + 0.02)], [sin(w + d) * 0.4, 0.02, cos(w + d) * 0.4], wy, 0.035);
  });
  return [wy, 2.1];
}

// Dorfbrunnen Lauterbrunnen: langer Steintrog mit Zwischenwand, daneben ein Granitpfeiler mit Rohr und Geranien obenauf.
function lauterbrunnen(b) {
  const { F } = b;
  const wy = 0.86;
  const alt = DECKE.kalkplatte; // verwitterter Stein
  F.box(-0.1, 0.09, 0, 4.7, 0.06, 1.9, STONE, { k: 0.8 });
  roh(b, () => {
    trog(b, -0.4, 0, 3.5, 1.2, wy, alt);
    F.box(-1.15, 0.4, 0, 0.17, 0.52, 0.92, alt, { k: 0.95 });
    F.frust(1.72, 0.12, 0, 0.6, 0.62, 0.5, 0.52, 1.98, alt, { k: 1.06 });
    F.rod([1.46, 1.55, 0], [0.98, 1.52, 0], 0.035, IRON, { seg: 8, caps: true });
    F.rod([0.98, 1.52, 0], [0.95, 1.42, 0], 0.035, IRON, { seg: 8, caps: true });
    F.lathe(1.72, 2.08, 0, [[0.2, 0], [0.34, 0.2], [0.36, 0.24], [0.3, 0.24]], DECKE.terra, { seg: b.lod ? 8 : 16, bottom: true });
  });
  bogen(b, [0.94, 1.41, 0], [-0.25, -0.05, 0], wy, 0.046);
  b.at(1.72, 0, 0, 0, () => {
    blumenkranz(b, b.lod ? 4 : 8, 0.26, 2.3, { g: 0.17 });
    blumenkranz(b, b.lod ? 1 : 4, 0.1, 2.44, { g: 0.17, phase: 0.5 });
  });
  return [wy, 2.75];
}

/**
 * Unregelmäßiger Felsblock um (x, z) ab der Höhe y: w breit, h hoch, d tief. Jede andere Zahl samen ergibt einen anderen Block,
 * zu: wie stark er sich nach oben verjüngt.
 */
function felsblock(b, x, y, z, w, h, d, col, samen = 1, zu = 0.3) {
  const n = b.lod ? 7 : 13;
  const m = b.lod ? 2 : 5;
  const streu = (i, j) => { const s = sin((i % n) * 12.99 + j * 78.23 + samen * 37.7) * 43758.5; return s - Math.floor(s); };
  const P = [];
  const K = [];
  const idx = [];
  for (let j = 0; j <= m; j++) {
    const t = j / m;
    const s = 1 - zu * t * t;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n;
      const r = s * (0.82 + 0.2 * streu(i, j)) / Math.max(Math.abs(sin(a)), Math.abs(cos(a))) ** 0.6;
      P.push(x + sin(a) * r * w / 2, y + h * t * (j === m ? 0.84 + 0.16 * streu(i, 9) : 1), z + cos(a) * r * d / 2);
      K.push(0.68 + 0.26 * t + 0.16 * streu(i + 3, j));
      if (j < m) idx.push(j * n + i, j * n + ((i + 1) % n), (j + 1) * n + ((i + 1) % n), j * n + i, (j + 1) * n + ((i + 1) % n), (j + 1) * n + i);
    }
  }
  P.push(x, y + h, z);
  K.push(1.05);
  for (let i = 0; i < n; i++) idx.push((m + 1) * n, m * n + i, m * n + ((i + 1) % n));
  b.F.mesh(P, null, idx, col, {}, null, K);
}
/** Rechteckiges Becken mit dicken Wänden (t) und glattem Rand. Er liegt acht Zentimeter über dem Wasser. */
function kasten(b, x, z, w, d, wy, t = 0.22, col = STONE) {
  const { F } = b;
  const h = wy - 0.01;
  for (const k of [-1, 1]) {
    F.box(x, 0.09, z + k * (d - t) / 2, w, h, t, col);
    F.box(x + k * (w - t) / 2, 0.09, z, t, h, d - 2 * t, col, { k: 0.96 });
  }
  F.box(x, 0.09, z, w - 2 * t, Math.min(0.2, h - 0.2), d - 2 * t, FLOOR);
  b.W.poolRect(x, wy, z, w - 2 * t, d - 2 * t, SURF);
}
/** Teich mit flachem Ufer aus Gras und ein paar Steinen am Rand. Gibt den Radius der Wasserfläche zurück. */
function teich(b, r, sz, wy) {
  const seg = b.lod ? 20 : 44;
  roh(b, () => b.F.lathe(0, 0, 0, [[r, 0.09], [r - 0.08, wy + 0.02], [r - 0.3, wy + 0.1], [r - 0.55, wy + 0.06], [r - 0.75, wy - 0.12], [0.02, wy - 0.13]], [DECKE.gras, DECKE.gras, DECKE.gras, PAL.earth, FLOOR], { seg, sz, top: false, ks: [0.7, 0.86, 1, 0.92, 0.8, 0.8] }));
  b.W.pool(0, wy, 0, r - 0.6, SURF, { seg, sz, hit: r * 0.3, rings: 0.9 });
  findlinge(b, (b.lod ? [0.5, 3.4] : [0.42, 0.62, 2.1, 3.3, 4.5, 5.5]).map((a, i) => [sin(a) * (r - 0.42), cos(a) * (r - 0.42) * sz, 0.17 + 0.05 * (i % 3)]), wy - 0.02);
  return r - 0.6;
}
/** Büschel aus Schilf: Halme mit braunen Kolben. */
function schilf(b, x, z, y, n, h) {
  roh(b, () => kreis(b.lod ? 3 : n, 0.16, (sx, sz, a, i) => {
    const hh = h * (0.72 + 0.28 * ((i * 7) % 5) / 4);
    const k = 0.4 + 0.6 * ((i * 3) % 4) / 3;
    const spitze = [x + sx * (1 + 1.5 * k), y + hh, z + sz * (1 + 1.5 * k)];
    b.F.rod([x + sx * k, y, z + sz * k], spitze, 0.02, i % 3 ? CITY.leaf : PAL.hay, { seg: 4, r1: 0.01 });
    if (i % 2 && !b.lod) b.F.rod([spitze[0], y + hh - 0.02, spitze[2]], [spitze[0], y + hh + 0.17, spitze[2]], 0.032, PAL.kolben, { seg: 6, caps: true });
  }));
}

// Büsingen: langer, schmaler Trog aus hellem Stein, an seinem Ende ein hoher Pfeiler, daneben Würfel in versetzter Reihe.
function buesingen(b) {
  const { F } = b;
  const wy = 0.52;
  const hell = PAL.concrete;
  F.lathe(0, 0, 0, [[2.72, 0.09], [2.72, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 16 : 36, k: 0.72 });
  b.at(0, 0, 0, -0.3, () => {
    roh(b, () => {
      kasten(b, 0.38, 0.05, 1.12, 3.9, wy, 0.15, hell);
      F.box(0.38, 0.09, -2.16, 0.52, 2.0, 0.5, hell, { k: 1.03 });
      F.rod([0.38, 1.16, -1.93], [0.38, 1.13, -1.62], 0.04, IRON, { seg: 8, caps: true });
      for (let i = 0; i < 6; i++) F.box(i % 2 ? -0.7 : -0.54, 0.1, 1.55 - i * 0.56, 0.5, 0.42 + 0.07 * i, 0.5, hell, { k: 0.94 + 0.02 * (i % 3) });
    });
    bogen(b, [0.38, 1.12, -1.6], [0, 0.05, 0.75], wy, 0.036);
    findlinge(b, [[-0.42, 2.12, 0.27], [0.24, 2.32, 0.2], [0.72, 2.24, 0.15]], 0.1);
  });
  return [wy, 2.1];
}

// Märchenbrunnen Baunatal: eine gepflasterte Schräge mit Rand aus Ziegeln, oben auf der Mauer sitzen Figuren aus Bronze.
function baunatal(b) {
  const { F } = b;
  const wy = 0.36;
  const halb = { a0: -PI / 2, a1: PI / 2, top: false };
  const seg = b.lod ? 12 : 26;
  b.at(0, 0, -1.3, 0, () => {
    F.lathe(0, 0, 0, [[3.96, 0.09], [3.96, 0.46], [3.92, 0.5], [3.72, 0.5], [3.7, 0.12], [2.7, 0.11]], [STONE, STONE, STONE, STONE, FLOOR], { seg, ...halb, ks: [0.76, 0.96, 1.05, 1, 0.8, 0.8] });
    wasserRing(b, wy, 2.8, 3.71, -PI / 2, PI / 2, { hit: 2.8, rings: 0.9 });
    // die Schräge: Reihen aus grauem Pflaster
    const reihen = b.lod ? 4 : 12;
    const prof = [[2.8, 0.11]];
    const ks = [0.8];
    for (let i = 0; i <= reihen; i++) {
      const t = i / reihen;
      prof.push([2.78 - 1.23 * t, 0.38 + 1.12 * t]);
      ks.push(i % 2 ? 0.98 : 0.84);
    }
    roh(b, () => F.lathe(0, 0, 0, prof, PAL.asphaltTown, { seg, ...halb, ks }));
    F.lathe(0, 0, 0, [[1.62, 1.46], [1.62, 1.76], [1.58, 1.8], [0.02, 1.81]], STONE, { seg, ...halb, ks: [0.85, 1, 1.05, 1] });
    F.extrude([[-3.96, 0.09], [3.96, 0.09], [3.96, 0.54], [3.14, 0.54], [1.62, 1.84], [-1.62, 1.84], [-3.14, 0.54], [-3.96, 0.54]], -0.42, 0.02, STONE);
    // das Wasser läuft in breiten Bahnen über das Pflaster
    const neigung = Math.atan2(1.12, 1.23);
    kreis(b.lod ? 5 : 9, 0, (x, z, a, i) => {
      const w = (i - (b.lod ? 2 : 4)) * (b.lod ? 0.6 : 0.33);
      b.at(0, 0, 0, w, () => {
        b.xf([0, 0.955, 2.2], [neigung, 0, 0], 1, () => b.W.poolRect(0, 0, 0, 0.42, 1.66, SURF, { rings: 0.9, c: [0, -0.9] }));
        F.rod([0, 1.63, 1.56], [0, 1.62, 1.7], 0.034, IRON, { seg: 6, caps: true });
        bogen(b, [0, 1.61, 1.72], [0, 0, 0.42], 1.36, 0.028);
      });
    });
    // eine große und drei kleinere Figuren im Kreis
    for (const [x, z, a, h, id] of [[0.86, 0.42, -1.0, 1.55, 'sitzend'], [-0.92, 0.3, 1.0, 1.15, 'sitzend'], [-0.42, 0.86, 1.9, 1.0, 'sitzend'], [-0.1, 0.05, 0.5, 1.1, 'kind']]) {
      if (id === 'sitzend') F.box(x - sin(a) * 0.08 * h, 1.8, z - cos(a) * 0.08 * h, 0.36 * h, 0.36 * h, 0.36 * h, STONE, { k: 0.9 });
      figur(b, id, x, 1.81, z, a, h, 'dunkel');
    }
  });
  return [wy, 3.4];
}

// Jakobsbrunnen am Kronberg: Felswand mit hängendem Gras. In einer Rinne läuft Wasser herab, daneben speist ein Rohr den Trog.
function jakobsbad(b) {
  const { F } = b;
  const wy = 0.62;
  roh(b, () => {
    F.lathe(0, 0, 0, [[2.52, 0.09], [2.5, 0.13], [0.02, 0.14]], PAL.earth, { seg: b.lod ? 12 : 26, k: 0.9 });
    felsblock(b, 0, 0.09, -1.02, 3.9, 3.35, 1.75, DECKE.kalkplatte, 3, 0.34);
    felsblock(b, -1.55, 0.09, -0.05, 1.3, 1.25, 1.1, DECKE.kalkplatte, 7, 0.4);
    felsblock(b, 1.6, 0.09, -0.12, 1.2, 0.95, 0.9, DECKE.kalkplatte, 5, 0.4);
    trog(b, 0.18, 0.92, 2.5, 1.05, wy, DECKE.kalkplatte);
    // Rinne, dunkel und nass
    felsblock(b, -0.22, 0.5, -0.42, 0.78, 1.95, 0.78, DECKE.pech, 2, 0.2);
    // das Rohr: oben offen, seitlich der gebogene Auslauf
    F.cyl(0.62, 0.09, 0.22, 0.095, 0.095, 1.86, PAL.steel, { seg: 12 });
    F.cyl(0.62, 1.95, 0.22, 0.07, 0.07, 0.012, CITY.ink, { seg: 10 });
    const q = [[0.62, 1.42, 0.24], [0.66, 1.4, 0.44], [0.68, 1.3, 0.55], [0.69, 1.17, 0.6]];
    for (let i = 1; i < q.length; i++) F.rod(q[i - 1], q[i], 0.062, PAL.steel, { seg: 9, caps: true });
    F.rod([0.7, 1.18, 0.6], [0.7, 1.15, 0.61], 0.075, IRON, { seg: 9, caps: true });
    // Gras vom letzten Jahr hängt in Büscheln über den Stein
    const bueschel = [[-1.35, 2.45, -0.42, 1.0], [-0.92, 2.95, -0.46, 1.25], [-0.62, 2.05, -0.16, 0.85], [-1.3, 1.65, 0.12, 0.6], [0.3, 3.02, -0.44, 1.2], [0.85, 2.75, -0.42, 1.05], [1.32, 2.2, -0.36, 0.95], [0.98, 1.75, -0.12, 0.7], [-0.85, 1.5, 0.05, 0.7]];
    for (const [x, y, z, l] of b.lod ? bueschel.slice(0, 5) : bueschel) for (let i = 0; i < (b.lod ? 4 : 11); i++) {
      const k = i / (b.lod ? 3 : 10) - 0.5;
      const ll = l * (0.72 + 0.28 * ((i * 5) % 4) / 3);
      F.rod([x + k * 0.5, y - 0.12 * Math.abs(k), z], [x + k * 0.72 + 0.04 * ((i % 3) - 1), y - ll, z + 0.2 + 0.05 * (i % 3)], 0.05, [CITY.sandDark, PAL.cobble, CITY.sandDark, PAL.hay][i % 4], { seg: 4, r1: 0.01 });
    }
  });
  bogen(b, [-0.24, 2.36, -0.12], [0, 0, 1.38], wy, 0.06);
  bogen(b, [-0.14, 2.3, -0.12], [0.1, 0, 1.26], wy, 0.035);
  bogen(b, [0.7, 1.15, 0.62], [0.02, -0.2, 0.5], wy, 0.062);
  return [wy, 3.4];
}

// Granitbrunnen am Marktplatz: niedriger Trog, dahinter ein höherer Block, ringsum wachen runde Poller aus demselben Stein.
function vohenstrauss(b, pass, rnd) {
  const { F } = b;
  const wy = 0.62;
  const oben = 1.18;
  F.lathe(0, 0, 0, [[4.1, 0.09], [4.1, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 18 : 40, k: 0.74 });
  kasten(b, 0, 0.6, 3.7, 1.9, wy, 0.26);
  kasten(b, 0, -1.02, 2.6, 1.34, oben, 0.24);
  duese(b, 0, -1.02, oben, 0.5, rnd, 0.06);
  for (const k of [-1, 0, 1]) {
    F.rod([k * 0.72, 1.0, -0.4], [k * 0.72, 0.98, -0.12], 0.045, IRON, { seg: 8, caps: true });
    bogen(b, [k * 0.72, 0.97, -0.1], [0, 0.05, 1.25], wy, 0.036);
  }
  kreis(b.lod ? 7 : 9, 2.95, (x, z) => F.lathe(x, 0.12, z * 0.92, [[0.33, 0], [0.32, 0.66], [0.28, 0.8], [0.18, 0.9], [0.02, 0.94]], STONE, { seg: b.lod ? 8 : 16, ks: [0.76, 0.96, 1, 1.05, 1.06] }), PI / 9);
  for (const k of [-1, 1]) b.at(k * 3.5, 0, 0.1, 0, () => {
    roh(b, () => F.box(0, 0.12, 0, 0.62, 0.42, 1.1, woodDark));
    for (const z of b.lod ? [0] : [-0.32, 0, 0.32]) b.at(0, 0, z, 0, () => blumenkranz(b, 2, 0.14, 0.58, { g: 0.2, phase: z }));
  });
  return [wy, 2.2];
}

// Dorfplatz Lieblos: glatter, roter Sockel, rau gemauerter Rand, dahinter ein hoher Pfeiler aus Naturstein.
function gruendau(b) {
  const { F } = b;
  const wy = 0.98;
  F.lathe(0, 0, 0, [[2.52, 0.09], [2.52, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 14 : 34, k: 0.66 });
  b.at(0, 0, 0.42, 0, () => {
    roh(b, () => F.lathe(0, 0, 0, [[1.5, 0.12], [1.5, 0.8], [1.3, 0.81]], CITY.redStone, { seg: b.lod ? 16 : 40, ks: [0.72, 1, 0.9], top: false }));
    F.lathe(0, 0, 0, [[1.46, 0.79], [1.46, 1.0], [1.26, 1.0], [1.25, 0.72], [0.02, 0.7]], [STONE, STONE, STONE, FLOOR], { seg: b.lod ? 16 : 40, top: false, ks: [0.7, 0.75, 0.7, 0.7, 0.8] });
    const n = b.lod ? 10 : 21;
    kreis(n, 1.4, (x, z, a, i) => b.at(x, 0, z, a, () => F.box(0, 0.83 + 0.01 * (i % 3), 0, (TAU * 1.4 / n) * (0.88 + 0.07 * (i % 2)), 0.19 + 0.035 * ((i * 3) % 4), 0.36 + 0.02 * (i % 3), STONE, { k: 0.86 + 0.07 * ((i * 5) % 4) })));
    b.W.pool(0, wy - 0.06, 0, 1.23, SURF, { seg: b.lod ? 16 : 36, hit: 0.6 });
  });
  // der Pfeiler: Lagen aus Bruchsteinen, oben eine Platte
  let y = 0.11;
  for (let i = 0; i < 9; i++) {
    const h = 0.23 + 0.045 * ((i * 5) % 3);
    const v = 0.05 * ((i * 7) % 3 - 1);
    for (const k of [-1, 1]) b.at(-0.35 + k * (0.2 + 0.03 * (i % 2)) + v * 0.5, 0, -1.5, 0.05 * (i % 3 - 1), () => F.box(0, y, 0, 0.4 - k * v + 0.04, h - 0.012, 0.62 + 0.03 * (i % 3) + (k > 0 ? 0.025 : 0), STONE, { k: 0.84 + 0.06 * ((i * 3 + (k > 0 ? 2 : 0)) % 4), bottom: true }));
    y += h;
  }
  F.box(-0.35, y, -1.5, 1.05, 0.12, 0.8, STONE, { k: 1.04, bottom: true });
  F.rod([-0.3, 1.66, -1.2], [-0.27, 1.62, -0.86], 0.045, IRON, { seg: 8, caps: true });
  bogen(b, [-0.27, 1.6, -0.84], [0.1, 0.05, 1.7], wy - 0.06, 0.04);
  return [wy - 0.06, 2.6];
}

// Steinbett am Rathausplatz Hemmoor: dunkle Felsen auf flachem, rundem Podest, zwei Bögen aus Granitstelen fassen sie ein.
function hemmoor(b) {
  const { F } = b;
  const wy = 0.24;
  const dunkel = PAL.asphalt;
  F.lathe(0, 0, 0, [[4.05, 0.09], [4.05, 0.12], [0.02, 0.13]], STONE, { seg: b.lod ? 18 : 40, k: 0.92 });
  roh(b, () => {
    F.lathe(0, 0, 0, [[2.2, 0.12], [2.2, 0.28], [2.16, 0.3], [2.02, 0.3], [2.0, 0.17], [0.02, 0.16]], [dunkel, dunkel, dunkel, dunkel, FLOOR], { seg: b.lod ? 16 : 40, top: false, ks: [0.7, 0.85, 1, 0.95, 0.8, 0.8] });
    felsblock(b, 0.62, 0.16, -0.35, 0.95, 1.95, 0.85, dunkel, 4, 0.26);
    felsblock(b, -0.52, 0.16, -0.1, 1.75, 1.1, 1.2, dunkel, 11, 0.42);
    felsblock(b, 0.95, 0.16, 0.62, 0.95, 0.5, 0.7, dunkel, 6, 0.4);
    felsblock(b, -0.28, 0.16, 0.92, 0.9, 0.42, 0.6, dunkel, 8, 0.4);
    if (!b.lod) felsblock(b, -1.35, 0.16, 0.6, 0.55, 0.36, 0.5, dunkel, 9, 0.4);
  });
  b.W.pool(0, wy, 0, 2.01, SURF, { seg: b.lod ? 16 : 36, hit: 1.2, rings: 0.9 });
  // zwischen den Felsen sprudelt es
  for (const [x, y, z, vx, vz] of [[0.4, 1.35, 0.12, -0.35, 0.95], [-0.5, 1.06, 0.5, 0.1, 0.8], [-1.2, 0.72, 0.3, -0.5, 0.3], [1.0, 1.1, -0.1, 0.65, 0.2]]) bogen(b, [x, y, z], [vx, 0.35, vz], wy, 0.038);
  const n = b.lod ? 9 : 16;
  for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = k * (0.62 + (2.05 * i) / (n - 1));
    const h = 1.02 - 0.28 * (i / (n - 1)) + (i % 2 ? 0.07 : 0);
    b.at(sin(a) * 3.55, 0, cos(a) * 3.55, a, () => {
      const w = (2.05 * 3.55) / (n - 1) - 0.03;
      F.box(0, 0.11, 0, w, h - 0.06, 0.34, STONE, { k: i % 2 ? 1 : 0.92 });
      F.frust(0, 0.05 + h, 0, w, 0.34, w * 0.6, 0.2, 0.08, STONE, { k: 1.04 });
    });
  }
  return [wy, 2.1];
}

// Fontäne im Breiavatnet: ein hohes Bündel aus Strahlen mitten im See, außen herum niedrige Bögen. Kein Becken, nur Ufer.
function stavanger(b, pass, rnd) {
  const wy = 0.26;
  teich(b, 4.15, 0.94, wy);
  b.F.lathe(0, 0, 0, [[0.62, wy - 0.12], [0.62, wy + 0.05], [0.5, wy + 0.09], [0.02, wy + 0.09]], IRON, { seg: b.lod ? 10 : 20 });
  duese(b, 0, 0, wy, 5.6, rnd, 0.13);
  kreis(b.lod ? 5 : 8, 0.33, (x, z) => duese(b, x, z, wy, 4.3, rnd, 0.075));
  kreis(b.lod ? 6 : 12, 0.46, (x, z, a) => bogen(b, [x, wy + 0.18, z], [sin(a) * 0.62, 7.4, cos(a) * 0.62], wy, 0.045), 0.2);
  kreis(b.lod ? 8 : 18, 0.56, (x, z, a) => bogen(b, [x, wy + 0.16, z], [sin(a) * 2.5, 3.6, cos(a) * 2.3], wy, 0.034));
  return [wy, 6.2];
}

// Springbrunnen im agra-Park: aus einem Punkt im Teich steigen ein paar gerade Strahlen wie ein schmaler Fächer, am Ufer Schilf.
function markkleeberg(b) {
  const wy = 0.26;
  teich(b, 4.15, 0.86, wy);
  b.F.cyl(0, wy - 0.12, 0, 0.42, 0.34, 0.2, IRON, { seg: b.lod ? 8 : 16 });
  for (const [k, v] of [[-2, 8.9], [-1, 9.7], [0, 9.9], [1, 9.6], [2, 8.7]]) {
    b.F.cyl(k * 0.13, wy + 0.06, 0, 0.06, 0.05, 0.16, PAL.steel, { seg: 8 });
    bogen(b, [k * 0.13, wy + 0.2, 0], [k * 0.17, v, (k % 2) * 0.05], wy, 0.075);
  }
  schilf(b, -2.55, 2.0, wy - 0.03, 11, 1.5);
  schilf(b, -3.05, 1.35, wy - 0.03, 9, 1.25);
  schilf(b, 2.9, 1.6, wy - 0.03, 9, 1.35);
  schilf(b, 1.7, -2.75, wy - 0.03, 9, 1.4);
  roh(b, () => {
    krone(b, [[-2.0, wy + 0.33, -2.75, 0.55, 0.85]], CITY.leaf);
    krone(b, [[-1.2, wy + 0.27, -3.1, 0.42, 0.85]], CITY.leafDark);
    for (const [x, y, z, r] of [[2.75, 0.24, -2.05, 0.34], [2.52, 0.16, -2.3, 0.24], [3.0, 0.15, -1.85, 0.23], [2.66, 0.44, -2.02, 0.2]]) b.F.ball(x, wy + y, z, r, DECKE.dunkelrot, { ws: b.lod ? 6 : 9, hs: b.lod ? 4 : 6, sy: 0.9 });
  });
  return [wy, 5.2];
}

// Parkfontäne in Zgorzelec: großes, flaches Rund aus Beton, in der Mitte ein hoher Strahl, nach einer Seite geneigte Strahlen.
function zgorzelec(b, pass, rnd) {
  const { F } = b;
  const wy = 0.5;
  F.lathe(0, 0, 0, [[2.76, 0.09], [2.76, 0.16], [2.6, 0.17]], STONE, { seg: b.lod ? 18 : 44, k: 0.7, top: false });
  wanne(b, 2.66, 0.12, wy, { t: 0.24 });
  duese(b, 0, 0, wy, 3.5, rnd, 0.1);
  for (const [vx, vy, vz] of [[-0.55, 6.6, 0.1], [-0.95, 5.9, 0.35], [-1.3, 5.2, -0.15], [-1.62, 4.5, 0.3], [-0.75, 6.2, -0.4]]) {
    b.F.cyl(vx * 0.16, wy - 0.04, vz * 0.16, 0.05, 0.04, 0.2, PAL.steel, { seg: 7 });
    bogen(b, [vx * 0.17, wy + 0.17, vz * 0.17], [vx, vy, vz], wy, 0.05);
  }
  return [wy, 4.0];
}

// Raatihuoneentori in Kajaani: eine dunkle, rechteckige Wasserplatte auf dem Markt, aus der viele Strahlen steigen.
function kajaani(b, pass, rnd) {
  const { F } = b;
  const wy = 0.3;
  const dunkel = DECKE.anthrazit;
  F.lathe(0, 0, 0, [[2.76, 0.09], [2.76, 0.12], [0.02, 0.13]], STONE, { seg: b.lod ? 16 : 36, k: 0.92 });
  roh(b, () => {
    kasten(b, 0, 0, 4.3, 2.5, wy, 0.14, dunkel);
    // Boden und Rand sind aus demselben dunklen Stein
    F.box(0, 0.1, 0, 4.02, 0.12, 2.22, dunkel, { k: 0.8 });
    for (const [x, z] of [[-2.0, 1.52], [0, 1.52], [2.0, 1.52], [-2.0, -1.52], [0, -1.52], [2.0, -1.52]]) {
      F.cyl(x, 0.12, z, 0.07, 0.06, 0.74, CITY.ink, { seg: 10 });
      F.ball(x, 0.88, z, 0.075, CITY.ink, { ws: 8, hs: 5 });
    }
    for (const x of [-1.0, 1.0]) F.lathe(x, 0.12, -1.86, [[0.26, 0], [0.36, 0.3], [0.33, 0.33], [0.05, 0.31]], PAL.concrete, { seg: b.lod ? 8 : 16 });
  });
  for (const x of [-1.0, 1.0]) b.at(x, 0, -1.86, 0, () => blumenkranz(b, b.lod ? 3 : 5, 0.17, 0.47, { g: 0.15 }));
  const [nx, nz] = b.lod ? [4, 2] : [7, 3];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = (i / (nx - 1) - 0.5) * 2.9;
    const z = (j / (nz - 1) - 0.5) * 1.35;
    duese(b, x, z, wy, 1.8 - 0.36 * Math.abs(x) - 0.2 * ((i + j) % 2), rnd, 0.05); // (über die Poller)
  }
  return [wy, 2.35];
}

// Kinderbrunnen in Wüstenrot: flaches, vieleckiges Becken aus Granit, auf dem Rand und auf einem Block sind Kinder aus Bronze.
function wuestenrot(b) {
  const { F } = b;
  const wy = 0.42;
  const rand = 0.5;
  F.lathe(0, 0, 0, [[4.1, 0.09], [4.1, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 18 : 40, k: 0.7 });
  const p = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, sz: 0.86 };
  F.lathe(0, 0, 0, [[3.4, 0.13], [3.4, rand - 0.05], [3.36, rand], [2.86, rand], [2.84, 0.22], [0.02, 0.2]], [STONE, STONE, STONE, STONE, FLOOR], { ...p, top: false, ks: [0.76, 0.96, 1.05, 1.02, 0.8, 0.8] });
  b.W.pool(0, wy, 0, 2.86, SURF, { seg: 8, a0: PI / 8, sz: 0.86, hit: 1.6 });
  // sitzendes Kind am Rand: Die Füße hängen ins Wasser
  const kind = (a, r, blick, h) => figur(b, 'sitzend', sin(a) * r, rand - 0.31 * h, cos(a) * r * 0.86, blick, h, 'dunkel');
  kind(-1.0, 3.02, 1.35, 1.5);
  kind(-0.76, 2.98, 1.95, 1.5);
  kind(-2.62, 2.98, 0.45, 1.42);
  // der Block mit dem Auslauf, darauf steht das vierte Kind
  const [bx, bz] = [1.78, -1.12];
  F.frust(bx, 0.2, bz, 0.92, 0.86, 0.78, 0.72, 1.06, STONE, { k: 0.98 });
  figur(b, 'kind', bx, 1.25, bz, -0.35, 1.4, 'dunkel');
  b.at(bx, 0, bz, -0.55, () => {
    for (const k of [-0.17, 0.17]) {
      F.rod([k, 0.96, 0.3], [k, 0.94, 0.62], 0.036, IRON, { seg: 8, caps: true });
      bogen(b, [k, 0.93, 0.64], [0, 0.05, 1.0], wy, 0.032);
    }
  });
  return [wy, 2.6];
}

/** Blasinstrument von p nach q: dünnes Rohr, das am Ende zum Schalltrichter mit dem Radius r wird. */
function horn(b, p, q, r, col) {
  const m = p.map((v, i) => v + (q[i] - v) * 0.58);
  const e = p.map((v, i) => v + (q[i] - v) * 1.015);
  b.F.rod(p, m, 0.028, col, { seg: 7, caps: true });
  b.F.rod(m, q, 0.028, col, { seg: b.lod ? 7 : 12, r1: r });
  b.F.rod(q, e, r * 0.98, grau(70), { seg: b.lod ? 7 : 12, r1: r * 0.94, caps: true });
}

// Musikantenbrunnen von Hermann Bigelmayr in Scheppach: runder Trog aus Granit, darüber ein Gestell aus Bronze voller Hörner.
function jettingen(b) {
  const { F } = b;
  const wy = 0.94;
  F.lathe(0, 0, 0, [[2.5, 0.09], [2.5, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 14 : 34, k: 0.72 });
  F.lathe(0, 0, 0, [[1.46, 0.12], [1.5, 0.5], [1.5, 0.98], [1.46, 1.02], [1.26, 1.02], [1.24, 0.5], [0.02, 0.48]], [STONE, STONE, STONE, STONE, STONE, FLOOR], { seg: b.lod ? 18 : 44, top: false, ks: [0.74, 0.9, 0.98, 1.06, 1.02, 0.8, 0.8] });
  b.W.pool(0, wy, 0, 1.25, SURF, { seg: b.lod ? 18 : 40, hit: 0.4 });
  erz(b, 'bronze', () => {
    const g = grau(205);
    const o = { seg: 8, caps: true };
    for (const [x, y] of [[-0.62, 3.42], [0.62, 3.42], [-0.12, 2.5]]) {
      F.rod([x, 0.48, 0], [x, y, 0], 0.052, g, o);
      F.ball(x, y + 0.03, 0, 0.066, g, { ws: 8, hs: 5 });
    }
    for (const [x0, x1, y] of [[-0.8, 0.8, 3.26], [-0.8, 0.8, 2.3], [-0.8, 0.06, 1.66], [-0.3, 0.8, 1.2]]) F.rod([x0, y, 0.08], [x1, y, 0.08], 0.036, g, o);
    const h = grau(228);
    horn(b, [0.0, 3.3, 0.14], [0.04, 2.76, 0.2], 0.15, h);
    horn(b, [0.13, 3.2, 0.14], [0.17, 2.92, 0.18], 0.09, h);
    horn(b, [0.02, 2.24, 0.15], [-0.6, 2.62, 0.22], 0.15, h);
    // das Posthorn: ein Ring, aus dem Trichter fällt das Wasser
    b.xf([0.26, 2.36, 0.15], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.2, 0.034, h, { seg: b.lod ? 10 : 20, tube: b.lod ? 4 : 7 }));
    horn(b, [0.46, 2.4, 0.15], [0.74, 2.66, 0.18], 0.05, h);
    horn(b, [0.08, 2.44, 0.16], [0.1, 2.02, 0.22], 0.13, h);
    horn(b, [-0.46, 1.74, 0.14], [-0.4, 1.4, 0.2], 0.11, h);
    horn(b, [-0.28, 1.74, 0.14], [-0.24, 1.5, 0.18], 0.08, h);
    horn(b, [-0.12, 1.27, 0.14], [0.52, 1.25, 0.2], 0.11, h);
  });
  bogen(b, [0.1, 2.0, 0.22], [0, 0, 0.12], wy, 0.06);
  bogen(b, [0.05, 2.0, 0.22], [-0.12, 0, 0.18], wy, 0.028);
  bogen(b, [0.15, 2.0, 0.22], [0.12, 0, 0.16], wy, 0.028);
  return [wy, 3.6];
}

// Alte-Schmiede-Brunnen in Kreuzfeld: ein Rund aus behauenen Steinen im Grünen, dahinter eine Handpumpe aus Gusseisen.
function malente(b) {
  const { F } = b;
  const wy = 0.72;
  roh(b, () => F.lathe(0, 0, 0, [[2.36, 0.09], [2.3, 0.14], [0.02, 0.15]], DECKE.gras, { seg: b.lod ? 12 : 28, k: 0.9 }));
  b.at(0, 0, 0.35, 0, () => {
    F.lathe(0, 0, 0, [[1.4, 0.12], [1.4, 0.86], [1.155, 0.87], [1.15, 0.4], [0.02, 0.38]], [STONE, STONE, STONE, FLOOR], { seg: b.lod ? 14 : 30, top: false, ks: [0.55, 0.6, 0.6, 0.62, 0.8] });
    const n = b.lod ? 11 : 19;
    for (let j = 0; j < 3; j++) kreis(n, 1.3, (x, z, a, i) => {
      const oben = j === 2;
      b.at(x, 0, z, a, () => F.box(0, 0.13 + j * 0.265, 0, (TAU * 1.33) / n - 0.035, 0.25 + (oben ? 0.02 * ((i * 3) % 3) : 0), 0.36 + 0.025 * ((i * 5 + j) % 3), STONE, { k: 0.84 + 0.06 * ((i * 7 + j * 3) % 4) }));
    }, j % 2 ? PI / n : 0);
    b.W.pool(0, wy, 0, 1.145, SURF, { seg: b.lod ? 14 : 30, hit: 0.4 });
  });
  const z0 = -1.32;
  F.box(0, 0.12, z0, 0.62, 0.62, 0.56, STONE, { k: 0.9 });
  roh(b, () => {
    const e = IRON;
    const o = { seg: b.lod ? 7 : 12 };
    F.lathe(0, 0.74, z0, [[0.21, 0], [0.21, 0.05], [0.13, 0.11], [0.115, 0.52], [0.14, 0.56], [0.14, 0.62], [0.12, 0.66], [0.125, 0.98], [0.16, 1.02], [0.16, 1.08], [0.05, 1.16]], e, { ...o, ks: [0.8, 1, 1, 1, 1.15, 1.15, 1, 1, 1.15, 1.15, 1.2] });
    F.rod([0, 1.52, z0 + 0.06], [0, 1.54, z0 + 0.5], 0.052, e, { ...o, caps: true });
    F.rod([0, 1.54, z0 + 0.5], [0, 1.49, z0 + 0.6], 0.052, e, { ...o, caps: true });
    F.rod([0, 1.49, z0 + 0.6], [0, 1.36, z0 + 0.63], 0.052, e, { ...o, r1: 0.06, caps: true });
    // der geschwungene Schwengel
    F.rod([0, 1.86, z0], [0, 2.06, z0 - 0.02], 0.026, e, { seg: 6, caps: true });
    const q = [[0, 2.04, z0 + 0.02], [0.14, 2.1, z0 - 0.12], [0.26, 1.98, z0 - 0.24], [0.33, 1.72, z0 - 0.31], [0.36, 1.42, z0 - 0.34], [0.42, 1.24, z0 - 0.4]];
    for (let i = 1; i < q.length; i++) F.rod(q[i - 1], q[i], 0.034, e, { seg: 7, caps: true });
    for (const [x, z, r, c] of [[-1.5, -1.05, 0.52, CITY.leaf], [-0.85, -1.72, 0.55, CITY.leafDark], [0.95, -1.68, 0.5, CITY.leaf], [1.62, -0.95, 0.46, CITY.leafDark], [1.78, 0.55, 0.34, CITY.leaf]]) krone(b, [[x, 0.1 + r * 0.7, z, r, 1.1]], c);
  });
  bogen(b, [0, 1.35, z0 + 0.64], [0, -0.1, 0.55], wy, 0.045);
  return [wy, 2.2];
}

/** Krokodil als Wasserspielzeug, Kopf nach +z, etwa zwei Meter lang. */
function krokodil(b, x, y, z, ry) {
  roh(b, () => b.xf([x, y, z], [0, ry, 0], 1, () => b.organisch(() => {
    const { F } = b;
    const g = PAL.signGreen;
    const o = { ws: b.lod ? 6 : 10, hs: b.lod ? 4 : 6 };
    F.ball(0, 0.16, 0, 0.27, g, { ...o, sy: 0.72, sz: 1.9 });
    F.ball(0, 0.2, 0.56, 0.22, g, { ...o, sy: 0.8 });
    // Maul: oben und unten, dazwischen rot
    b.xf([0, 0.25, 0.66], [-0.36, 0, 0], 1, () => F.ball(0, 0, 0.3, 0.17, g, { ...o, sy: 0.42, sz: 2 }));
    b.xf([0, 0.14, 0.66], [0.1, 0, 0], 1, () => {
      F.ball(0, 0, 0.27, 0.16, g, { ...o, sy: 0.36, sz: 1.9 });
      F.ball(0, 0.035, 0.25, 0.13, PAL.red, { ...o, sy: 0.3, sz: 1.75 });
      if (!b.lod) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) F.cyl(k * 0.115, 0.03, 0.12 + i * 0.11, 0.022, 0.004, 0.07, PAL.chalk, { seg: 5 });
    });
    for (const k of [-1, 1]) {
      F.ball(k * 0.12, 0.38, 0.62, 0.075, g, { ws: 7, hs: 5 });
      F.ball(k * 0.13, 0.4, 0.675, 0.04, PAL.chalk, { ws: 6, hs: 4 });
      F.ball(k * 0.135, 0.405, 0.705, 0.02, CITY.ink, { ws: 5, hs: 3 });
      F.rod([k * 0.2, 0.14, 0.3], [k * 0.48, 0.03, 0.42], 0.075, g, { seg: 7, caps: true });
      F.rod([k * 0.18, 0.14, -0.3], [k * 0.46, 0.03, -0.4], 0.075, g, { seg: 7, caps: true });
    }
    F.rod([0, 0.16, -0.38], [0.1, 0.14, -0.8], 0.17, g, { seg: 8, r1: 0.1 });
    F.rod([0.1, 0.14, -0.8], [0.32, 0.12, -1.15], 0.1, g, { seg: 8, r1: 0.03, caps: true });
    if (!b.lod) for (let i = 0; i < 6; i++) F.cyl(i > 4 ? 0.03 : 0, 0.32 - 0.02 * Math.abs(i - 2), 0.32 - i * 0.16, 0.05, 0.006, 0.09, PAL.fir, { seg: 5 });
  })));
}

// Wasserpilz in Volente: ein blauer Pilz aus Stahl regnet in ein flaches, türkises Becken, davor liegt ein Krokodil.
function volente(b) {
  const { F } = b;
  const wy = 0.32;
  const seg = b.lod ? 18 : 40;
  const sz = 0.94;
  roh(b, () => {
    F.lathe(0, 0, 0, [[2.74, 0.09], [2.74, 0.37], [2.7, 0.4], [2.44, 0.4], [2.4, 0.15], [0.02, 0.14]], [PAL.concrete, PAL.concrete, PAL.concrete, PAL.concrete, PAL.water], { seg, sz, top: false, ks: [0.75, 0.95, 1.04, 1, 0.95, 1] });
    F.cyl(0.42, 0.14, -0.5, 0.24, 0.2, 0.2, PAL.signBlue, { seg: 14 });
    F.cyl(0.42, 0.3, -0.5, 0.15, 0.15, 2.6, PAL.signBlue, { seg: b.lod ? 8 : 16 });
    F.lathe(0.42, 2.72, -0.5, [[0.14, 0.06], [1.1, 0.0], [1.24, 0.08], [1.24, 0.2], [1.12, 0.42], [0.8, 0.62], [0.4, 0.73], [0.02, 0.76]], PAL.signBlue, { seg: b.lod ? 14 : 32, bottom: true, ks: [0.62, 0.7, 0.85, 1, 1.12, 1.25, 1.3, 1.3] });
  });
  b.W.pool(0, wy, 0, 2.42, SURF, { seg, sz, hit: 1.4, rings: 0.9 });
  // Regen vom Rand des Huts
  kreis(b.lod ? 12 : 30, 1.24, (x, z, a, i) => b.W.jet([0.42 + x, 2.78, -0.5 + z], [sin(a) * 0.22, -0.1, cos(a) * 0.22], wy, 0.018, JET, { n: 5, seg: 3, ph: i * 1.7 }));
  kreis(b.lod ? 3 : 7, 1.38, (x, z) => b.W.splash(0.42 + x, wy + 0.012, -0.5 + z, 0.04, 0.3, SURF, { T: 1.1, ph: x }));
  krokodil(b, -0.72, wy - 0.06, 0.78, 0.75);
  return [wy, 3.5];
}

// Kump in Witzenhausen: Becken aus Stein, in der Mitte ein runder Schaft aus rotem Sandstein mit Zierwerk aus Gusseisen.
function witzenhausen(b) {
  const { F } = b;
  const wy = 0.84;
  const e8 = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[2.76, 0.09], [2.76, 0.2], [0.02, 0.21]], STONE, { ...e8, k: 0.74 });
  wanne(b, 2.5, 0.19, wy, { n: 8, t: 0.27 });
  const seg = b.lod ? 10 : 22;
  F.lathe(0, 0, 0, [[0.62, 0.4], [0.62, 1.0], [0.56, 1.06], [0.5, 1.12], [0.4, 2.4], [0.44, 2.46], [0.5, 2.52], [0.5, 2.62], [0.02, 2.63]], STONE, { seg, ks: [0.74, 0.9, 0.98, 0.94, 1, 0.92, 1, 1.05, 1.05] });
  roh(b, () => {
    F.lathe(0, 0, 0, [[0.525, 1.1], [0.535, 1.12], [0.53, 1.2], [0.51, 1.21]], IRON, { seg, top: false });
    // das kleine Schild
    b.at(0, 0, 0, 0, () => b.xf([0, 1.62, 0.468], [-0.075, 0, 0], 1, () => F.box(0, 0, 0, 0.3, 0.17, 0.03, gold, { bottom: true })));
    // vier geschwungene Träger halten die Blumenschale
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, PI / 4 + i * PI / 2, () => {
      const q = [[0, 1.72, 0.44], [0, 1.95, 0.56], [0, 2.22, 0.78], [0, 2.58, 0.98]];
      for (let j = 1; j < q.length; j++) F.rod(q[j - 1], q[j], 0.034, IRON, { seg: 6, caps: true });
      F.rod([0, 2.55, 0.46], [0, 2.58, 0.98], 0.03, IRON, { seg: 6, caps: true });
      if (!b.lod) for (const [y, z, r] of [[2.38, 0.63, 0.13], [2.12, 0.55, 0.08]]) b.xf([0, y, z], [0, 0, PI / 2], 1, () => F.torus(0, 0, 0, r, 0.022, IRON, { seg: 12, tube: 4 }));
    });
    F.lathe(0, 2.62, 0, [[0.5, 0], [1.02, 0.08], [1.1, 0.24], [1.02, 0.25], [0.95, 0.16], [0.02, 0.15]], [IRON, IRON, IRON, IRON, PAL.earth], { seg: b.lod ? 12 : 26, bottom: true, ks: [0.7, 0.85, 1, 1.05, 0.8, 0.8] });
  });
  blumenkranz(b, b.lod ? 6 : 12, 0.84, 2.82, { g: 0.2 });
  blumenkranz(b, b.lod ? 3 : 6, 0.42, 2.95, { g: 0.24, phase: 0.4 });
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.47, 1.42, wy, { len: 0.34, v: 0.75, tip: false });
  return [wy, 3.3];
}

// World of Color: am Abend spannen sich bunte Bögen über die Lagune, davor tanzen kleine Strahlen in warmen Farben.
function anaheim(b, pass, rnd) {
  const { F } = b;
  const wy = 0.35;
  wanne(b, 7.1, 0.09, wy, { sz: 0.6, t: 0.3 });
  const reihe = [PAL.signBlue, PAL.glass, CITY.copper, PAL.signGreen, PAL.trauben, PAL.trauben, PAL.red];
  const n = b.lod ? 9 : 19;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = -5.9 + 7.6 * t;
    const z = -1.75 + 0.5 * sin(t * PI);
    const col = reihe[Math.floor(t * 6.99)];
    F.cyl(x, wy - 0.1, z, 0.2, 0.12, 0.3, col, { seg: 8 });
    b.L.torus(x, wy + 0.09, z, 0.18, 0.045, col, { seg: 10, tube: 4 });
    b.W.jet([x, wy + 0.2, z], [2.35 + 0.15 * t, 7.6 + 1.5 * t, 0.25], wy, 0.06, col, { n: b.lod ? 7 : 16, seg: b.lod ? 3 : 6, ph: i * 0.4 });
  }
  const warm = [PAL.gold, PAL.orange, PAL.red, PAL.orange, PAL.trauben];
  for (const [j, z] of [[0, 0.1], [1, 1.25], [2, 2.35]]) for (let i = 0; i < (b.lod ? 5 : 11 - j * 2); i++) {
    const m = (b.lod ? 5 : 11 - j * 2) - 1;
    const x = (i / m - 0.5) * (10.4 - 2.2 * j);
    const col = warm[(i * 2 + j) % 5];
    F.cyl(x, wy - 0.1, z, 0.22, 0.12, 0.28, col, { seg: 8 });
    b.L.torus(x, wy + 0.07, z, 0.2, 0.045, col, { seg: 10, tube: 4 });
    duese(b, x, z, wy, 0.75 + 0.55 * Math.abs(sin(i * 1.3 + j * 2)), rnd, 0.06);
  }
  return [wy, 4.7];
}

// Laufbrunnen in Bacharach-Neurath: links der Pfeiler aus grauem Stein mit seiner breiten Deckplatte, daneben der gusseiserne Trog aus der
// Rheinböllerhütte, oben breiter als unten: ein Rand aus Holz, darunter die Blätter, am Fuß neun Öffnungen wie Kleeblätter. Auf dem Foto
// liegen Bretter über dem Trog, hier ist er offen, damit man das Wasser sieht.
function neurath(b) {
  const { F } = b;
  const wy = 0.86;
  const eisen = mix(DECKE.pech, FASSADE.beton, 0.74);
  const licht = mix(eisen, FASSADE.kiesel, 0.4);
  // der Pfeiler
  b.at(-1.3, 0, 0, 0, () => {
    F.box(0, 0.09, 0, 0.74, 0.85, 0.7, STONE, { k: 0.66 });
    F.box(0, 0.94, 0, 0.67, 1.42, 0.63, STONE, { k: 0.7 });
    F.box(0, 2.36, 0, 0.71, 0.17, 0.67, STONE, { k: 0.76, bottom: true });
    F.frust(0, 2.53, 0, 0.56, 0.53, 0.98, 0.92, 0.13, STONE, { k: 0.5, bottom: true, skip: 't' });
    F.box(0, 2.66, 0, 1.15, 0.12, 1.08, STONE, { k: 0.72, bottom: true });
    F.frust(0, 2.78, 0, 1.15, 1.08, 0.98, 0.92, 0.06, STONE, { k: 0.74 });
    F.frust(0, 2.84, 0, 0.66, 0.62, 0.54, 0.5, 0.13, STONE, { k: 0.68, skip: 'b' });
    // unten rechts die schmale Rille
    if (!b.lod) roh(b, () => F.rect(0.23, 0.12, 0.353, 0.05, 0.52, PAL.ink));
  });
  roh(b, () => {
    // das Rohr mit seinem Bund, vorn nach unten gebogen
    F.box(-0.945, 1.38, 0, 0.05, 0.24, 0.2, IRON, { bottom: true });
    F.rod([-0.95, 1.5, 0], [-0.58, 1.5, 0], 0.052, IRON, { seg: 8, caps: true });
    F.rod([-0.56, 1.53, 0], [-0.56, 1.28, 0], 0.045, IRON, { seg: 8, caps: true });
    F.ball(-0.57, 1.5, 0, 0.075, IRON, { ws: 8, hs: 5 });
    if (!b.lod) for (const x of [-0.86, -0.68]) F.rod([x, 1.5, 0], [x + 0.035, 1.5, 0], 0.075, IRON, { seg: 8, caps: true });
    b.at(0.6, 0, 0, 0, () => {
      // der Trog: Fuß, schräge Wände, Rand
      const [y0, y1, d] = [0.28, 0.94, 0.98];
      F.box(0, 0.09, 0, 2.42, 0.19, d - 0.1, eisen);
      const k = (0.62 - y0) / (y1 - y0);
      const breit = 2.36 + 0.24 * k;
      const tief = d - 0.16 + 0.16 * k;
      F.frust(0, y0, 0, 2.36, d - 0.16, breit, tief, 0.62 - y0, eisen, { skip: 'b' });
      F.frust(0, 0.62, 0, breit, tief, 2.6, d, y1 - 0.62, eisen, { skip: 'tb' });
      const holz = mix(HOLZ.hell, HOLZ.grau, 0.65);
      for (const s of [-1, 1]) {
        F.box(0, 0.62, s * (d / 2 - 0.13), 2.3, 0.34, 0.08, eisen, { skip: 'tb' });
        F.box(s * 1.17, 0.62, 0, 0.08, 0.34, d - 0.3, eisen, { skip: 'tb' });
        F.box(0, y1, s * (d / 2 - 0.05), 2.7, 0.11, 0.2, holz, { bottom: true });
        F.box(s * 1.25, y1, 0, 0.2, 0.11, d - 0.3, holz, { bottom: true });
      }
      b.W.poolRect(0, wy, 0, 2.26, d - 0.34, SURF);
      for (const s of [-1, 1]) b.at(0, 0, 0, s > 0 ? 0 : PI, () => {
        // auf der schrägen Wand: v Höhe, z so weit davor
        const vorn = (y, z) => (d - 0.16 + (0.16 * (y - y0)) / (y1 - y0)) / 2 + z;
        for (let i = 0; i < 9; i++) {
          // die Öffnungen am Fuß: ein Kreis über zwei weiten Bögen
          const x = (i - 4) * 0.25;
          const p = [[-0.08, 0.1], [0.08, 0.1], [0.055, 0.145], [0.03, 0.155], [0.045, 0.19], [0.022, 0.222], [-0.022, 0.222], [-0.045, 0.19], [-0.03, 0.155], [-0.055, 0.145]];
          F.extrude((b.lod ? p.filter((_, j) => ![2, 3, 8, 9].includes(j)) : p).map(([u, v]) => [x + u, v]), (d - 0.1) / 2, (d - 0.1) / 2 + 0.008, PAL.ink, { caps: 'f', sides: false });
        }
        F.box(0, 0.27, (d - 0.12) / 2, 2.44, 0.035, 0.06, licht, { bottom: true });
        if (b.lod) return void F.quad([-1.2, 0.84, vorn(0.84, 0.012)], [1.2, 0.84, vorn(0.84, 0.012)], [1.22, 0.92, vorn(0.92, 0.012)], [-1.22, 0.92, vorn(0.92, 0.012)], licht);
        // die Reihe der Blätter: Stiel, zwei Seitenblätter, dazwischen kleine Bögen
        const blatt = (pts, x, col) => F.poly(pts.map(([u, v]) => [x + u, v, vorn(v, 0.014)]), col);
        for (let i = 0; i < 19; i++) {
          const x = (i - 9) * 0.132;
          blatt([[-0.012, 0.815], [0.012, 0.815], [0.022, 0.932], [-0.022, 0.932]], x, licht);
          for (const q of [-1, 1]) {
            const p = [[q * 0.012, 0.85], [q * 0.058, 0.895], [q * 0.062, 0.932], [q * 0.024, 0.932]];
            blatt(q > 0 ? p : p.reverse(), x, licht);
          }
        }
        // in der Mitte das Schild der Hütte mit seinen Zacken
        blatt([[-0.13, 0.545], [0.13, 0.545], [0.13, 0.61], [-0.13, 0.61]], 0, licht);
        for (const q of [-1, 1]) for (const p of [[[0.13, 0.55], [0.19, 0.565], [0.19, 0.59], [0.13, 0.605]], [[0.19, 0.57], [0.25, 0.5775], [0.19, 0.585]]]) blatt(q > 0 ? p : p.map(([u, v]) => [-u, v]).reverse(), 0, licht);
      });
    });
  });
  bogen(b, [-0.56, 1.25, 0], [0.05, 0, 0], wy, 0.032);
  return [wy, 3.0];
}

export const ORIGINALE8 = {
  Alsdorf: alsdorf, Binz: binz, 'Eckernförde': eckernfoerde, Geiselwind: geiselwind, 'Lörrach': loerrach, 'Malmö': malmoe,
  Rendsburg: rendsburg, Schneverdingen: schneverdingen, Soest: soest, 'Wyk auf Föhr': wyk, 'Newport Beach': newport, 'Bad Salzschlirf': salzschlirf,
  'Königsbrunn': koenigsbrunn, Adeje: adeje, Eichenzell: eichenzell, Krausnick: krausnick, 'The Colony': colony, Volkmarsen: volkmarsen,
  Rust: rust, Pfronten: pfronten, 'Rüdersdorf bei Berlin': ruedersdorf, 'São Vicente': mindelo, 'Fränkisch-Crumbach': crumbach,
  Lauterbrunnen: lauterbrunnen,
  'Büsingen am Hochrhein': buesingen, Baunatal: baunatal, Jakobsbad: jakobsbad, 'Vohenstrauß': vohenstrauss, 'Gründau': gruendau,
  Hemmoor: hemmoor, Stavanger: stavanger, Markkleeberg: markkleeberg,
  Zgorzelec: zgorzelec, 'Kajaanin seutukunta': kajaani, 'Wüstenrot': wuestenrot, Jettingen: jettingen, Malente: malente, 'Volente (Texas)': volente,
  Witzenhausen: witzenhausen, Anaheim: anaheim, Bacharach: neurath,
};
