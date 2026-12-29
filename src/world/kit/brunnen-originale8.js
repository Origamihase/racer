// Brunnen nach Fotos der Originale, Teil 8 (Issue 538): Orte, deren Vorbild bis zum 29.12.2026 nur zum Teil belegt war (das †
// in plan/BRUNNEN.md). Zu ihnen gibt es Fotos bei den Gemeinden, Künstlern und Reiseseiten, die Links stehen im Plan.
import { CITY, PAL } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, FLOOR, figureAt, spout } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';
import { GRUEN, grau, roh, erz, stufen, wanne, seiten, ecken, passbecken, zaun, pfeiler, speier, teller, blumenkranz, wappen } from './brunnen-original-teile.js';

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
    // das halbe Rund aus Wasser und sein Boden
    const rw = R - t - 0.01;
    const x0 = p + t;
    const w = Math.acos(x0 / rw);
    const n = b.lod ? 8 : 16;
    const e = [[k * (x0 + (rw - x0) * 0.5), 0, (rw - x0) * 0.5]];
    for (let i = 0; i <= n; i++) {
      const a = w - (2 * w * i) / n;
      e.push([k * rw * cos(a), k * rw * sin(a), 0]);
    }
    const idx = [];
    for (let i = 1; i <= n + 1; i++) idx.push(0, i, i === n + 1 ? 1 : i + 1);
    b.W.poolNetz(0, wy, 0, e, idx, (rw - x0) / 2, SURF, { hit: 1 });
    F.mesh(e.flatMap(([x, z]) => [x, 0.2, z]), null, idx, FLOOR, {});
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
  trog(b, 0.62, 0, 3.4, 1.22, wy);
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
      b.F.lathe(0, 0.19, 0, [[0.58, 0], [0.02, 0.01]], FLOOR, { seg: 12 });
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
  if (!b.lod) for (const r of [2.35, 2.9, 3.5]) F.lathe(0, 0, 0, [[r + 0.03, r > 3 ? 0.245 : r > 2.5 ? 0.41 : 0.5], [r, r > 3 ? 0.3 : r > 2.5 ? 0.445 : 0.535], [r - 0.03, r > 3 ? 0.3 : r > 2.5 ? 0.455 : 0.55]], PAL.cobble, { seg: 36, k: 0.72, top: false });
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
  F.lathe(0, 0, 0, [[4.0, 0.09], [4.0, 0.34], [3.96, 0.38], [3.66, 0.38], [3.62, 0.16], [3.0, 0.15], [2.92, 0.36], [2.2, 0.62], [1.2, 0.8], [0.02, 0.86]], [STONE, STONE, STONE, STONE, FLOOR, STONE, STONE, STONE, STONE], { seg: b.lod ? 20 : 44, ks: [0.75, 0.95, 1.05, 1, 0.8, 0.8, 0.9, 0.96, 1, 1.02] });
  b.W.pool(0, wy, 0, 3.62, SURF, { r0: 2.93, seg: b.lod ? 20 : 48, hit: 3.3, rings: 0.4 });
  if (!b.lod) for (const [r, y] of [[2.55, 0.505], [1.9, 0.68], [1.25, 0.8]]) F.lathe(0, y, 0, [[r + 0.03, 0], [r, 0.03], [r - 0.03, 0.035]], PAL.cobble, { seg: 36, k: 0.75, top: false });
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
    F.lathe(0, 0.19, 0, [[r + 0.02, 0], [0.02, 0.005]], PAL.petrol, { seg: 24, k: 1.5 });
    const n = 12;
    const farben = [PAL.wall[4], PAL.wall[0]];
    for (let i = 0; i < n; i++) b.at(0, 0, 0, i * TAU / n, () => {
      const blatt = (l0, l1, w, y, col) => F.poly([[0, y, l0], [w * 0.75, y, l0 + (l1 - l0) * 0.4], [w, y, l0 + (l1 - l0) * 0.7], [w * 0.55, y, l1 - 0.1], [0, y, l1], [-w * 0.55, y, l1 - 0.1], [-w, y, l0 + (l1 - l0) * 0.7], [-w * 0.75, y, l0 + (l1 - l0) * 0.4]].reverse(), col, {});
      blatt(0.45, 2.95, 0.56, 0.23, farben[i % 2]);
      if (!b.lod) blatt(0.75, 2.3, 0.26, 0.26, i % 2 ? PAL.wall[4] : PAL.chalk);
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

export const ORIGINALE8 = {
  Alsdorf: alsdorf, Binz: binz, 'Eckernförde': eckernfoerde, Geiselwind: geiselwind, 'Lörrach': loerrach, 'Malmö': malmoe,
  Rendsburg: rendsburg, Schneverdingen: schneverdingen, Soest: soest, 'Wyk auf Föhr': wyk, 'Newport Beach': newport, 'Bad Salzschlirf': salzschlirf,
};
