// Brunnen, deren Vorbild bis zum 29.12.2026 nur zum Teil belegt war (das † in plan/BRUNNEN.md): Zu diesen Orten gibt es
// Fotos bei Wikimedia Commons, und dort sieht der Brunnen anders aus, als er bis dahin erdacht war (Issue 538).
import { CITY, PAL } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, FLOOR, figureAt, spout } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { trog } from './brunnen-quellen.js';
import { grau, roh, erz, stufen, wanne, seiten, ecken, zaun, pfeiler, speier, teller, blumenkranz, wasserRing, dachhaut } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold, wood, woodDark } = CITY;

/** Kräftiger, kurzer Sprudel: ein Ring aus Fäden um eine Düse. */
function sprudel(b, x, z, wy, h, rnd) {
  duese(b, x, z, wy, h, rnd, 0.09);
}

// Wallensteinbrunnen: flaches Sechseck aus hellem Granit, darin die Bronzegruppe auf einem Kegel aus Stoff und Gestein.
function altdorf(b) {
  const wy = 0.68;
  wanne(b, 3.7, 0.09, wy, { n: 6, t: 0.32, sz: 0.86 });
  erz(b, 'dunkel', () => {
    const { F } = b;
    F.lathe(0, 0, 0, [[0.92, 0.3], [0.86, 0.75], [0.62, 1.15], [0.5, 1.5], [0.36, 1.62]], grau(176), { seg: b.lod ? 8 : 14, facet: true, ks: [0.75, 0.85, 1, 1.05, 1] });
    b.organisch(() => kreis(7, 0.72, (x, z, a, i) => F.rod([x, 0.5, z], [x * 0.42 + sin(a + 1) * 0.12, 1.45 + 0.08 * (i % 3), z * 0.42 + cos(a + 1) * 0.12], 0.15, grau(190), { r1: 0.07, seg: 6 })));
  });
  figureAt(b, 0, 1.58, 0, 0.2, 1.75);
  for (const [k, id] of [[-1, 'gelehrter'], [1, 'moench']]) figur(b, id, k * 0.86, 0.92, 0.22, k * 0.55, 1.05);
  erz(b, 'dunkel', () => kreis(2, 0.86, (x, z) => b.F.cyl(x, 0.3, z + 0.22, 0.32, 0.27, 0.63, grau(170), { seg: 9 }), PI / 2));
  for (const a of [-0.5, 0.1, 0.6, 2.4, 3.9]) bogen(b, [sin(a) * 0.86, 0.98, cos(a) * 0.86], [sin(a) * 1.15, 0.25, cos(a) * 1.15], wy, 0.04);
  return [wy, 3.5];
}

// AKU-fontein: großes flaches Viereck mit blauem Grund, darin der hohe schmale Betonpfeiler mit der Libelle.
function arnhem(b, pass, rnd) {
  const { F } = b;
  const wy = 0.4;
  const w = 5.5;
  for (const k of [-1, 1]) {
    F.box(k * (w / 2 - 0.16), 0.09, 0, 0.32, 0.41, w, STONE);
    F.box(0, 0.09, k * (w / 2 - 0.16), w - 0.64, 0.41, 0.32, STONE);
  }
  roh(b, () => F.box(0, 0.09, 0, w - 0.64, 0.05, w - 0.64, PAL.glass));
  b.W.poolRect(0, wy, 0, w - 0.64, w - 0.64, SURF, { hit: 1.5 });
  const z0 = -0.95;
  F.frust(0, 0.12, z0, 0.42, 0.42, 0.3, 0.3, 6.6, STONE);
  figur(b, 'libelle', 0, 0.75, z0 + 0.5, 0, 1.85, 'dunkel');
  sprudel(b, 0, 1.25, wy, 1.15, rnd);
  kreis(10, 1, (x, z) => duese(b, x * 2.05, z * 2.05, wy, 0.32, rnd, 0.03), 0.31);
  return [wy, 6.72];
}

// Kreuslerbrunnen: Denkmalbank aus dunklem Stein, in der Mitte die Stele mit dem Bildnis. Das Becken davor ist ergänzt.
function arolsen(b) {
  const { F } = b;
  F.box(0, 0.09, -0.5, 7.0, 0.16, 2.5, STONE, { k: 0.86 });
  for (const k of [-1, 1]) {
    F.box(k * 2.05, 0.25, -1.45, 2.5, 1.5, 0.42, STONE);
    F.box(k * 2.05, 1.75, -1.45, 2.6, 0.12, 0.52, STONE, { k: 1.06, bottom: true });
    F.box(k * 3.12, 0.25, -0.62, 0.5, 1.42, 1.66, STONE, { k: 0.96 });
    F.box(k * 2.0, 0.25, -0.92, 1.74, 0.44, 0.62, STONE, { k: 0.92 });
    F.box(k * 2.0, 0.69, -0.9, 1.74, 0.1, 0.72, STONE, { k: 1.05, bottom: true });
    F.box(k * 1.02, 1.75, -1.42, 0.6, 0.62, 0.5, STONE, { k: 0.98 });
  }
  F.box(0, 0.25, -1.2, 1.5, 1.62, 0.95, STONE);
  F.box(0, 1.87, -1.2, 1.6, 0.13, 1.05, STONE, { k: 1.06, bottom: true });
  const kopf = [[-0.62, 1.95], [0.62, 1.95], [0.62, 3.0], [0.4, 3.24], [-0.4, 3.24], [-0.62, 3.0]];
  F.extrude(kopf, -1.62, -1.1, STONE);
  erz(b, 'dunkel', () => {
    // Bildnis in der gerundeten Nische, darunter die Schrifttafel
    b.xf([0, 2.6, -1.09], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.36, 0.05, grau(150), { seg: 20 }));
    F.ball(0, 2.68, -1.08, 0.17, grau(215), { ws: 10, hs: 6, sy: 1.2, sz: 0.5 });
    F.ball(0, 2.38, -1.08, 0.24, grau(200), { ws: 10, hs: 5, sy: 0.55, sz: 0.4 });
    F.box(0, 1.02, -0.715, 1.02, 0.66, 0.04, grau(170), { bottom: true });
    if (!b.lod) for (let i = 0; i < 4; i++) F.box(0, 1.14 + i * 0.13, -0.69, 0.8 - 0.14 * (i % 2), 0.035, 0.02, grau(235), { bottom: true });
  });
  const wy = 0.62;
  trog(b, 0, 0.28, 1.9, 0.98, wy);
  b.at(0, 0, -0.75, 0, () => spout(b, 0, 0.05, 0.92, wy, { len: 0.72, v: 0.75 }));
  return [wy, 3.25, true];
}

// Draitschbrunnen: achteckiger Pavillon aus dunklem Holz und Glas, vorn offen für den Ausschank mit zwei Hähnen.
function godesberg(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[3.1, 0.09], [3.1, 0.2], [0.02, 0.21]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU });
  const R = 2.35;
  roh(b, () => {
    ecken(b, 8, R, () => F.box(0, 0.2, 0, 0.2, 2.3, 0.2, woodDark));
    seiten(b, 8, R, (i, w) => {
      F.box(0, 2.24, 0, w, 0.26, 0.16, woodDark, { bottom: true });
      if (i === 0) return; // die Theke
      F.box(0, 0.2, 0, w - 0.16, 0.82, 0.1, wood);
      F.box(0, 1.02, 0, w - 0.14, 0.07, 0.15, woodDark, { bottom: true });
      for (const y of [1.09, 2.19]) F.box(0, y, 0, w - 0.18, 0.05, 0.06, woodDark, { bottom: true });
      if (!b.lod) F.box(0, 1.14, 0, 0.05, 1.05, 0.05, woodDark);
      F.box(0, 1.14, -0.035, w - 0.2, 1.05, 0.02, PAL.glassDark);
    });
    // Dach mit dem gläsernen Aufsatz
    const e = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, bottom: true };
    dachhaut(b, DECKE.braun, () => F.lathe(0, 2.5, 0, [[2.95, 0], [2.95, 0.14], [0.82, 0.82]], DECKE.braun, { ...e, ks: [0.6, 0.72, 0.9] }));
    F.lathe(0, 3.28, 0, [[0.72, 0], [0.72, 0.42]], PAL.glassDark, e);
    dachhaut(b, DECKE.braun, () => F.lathe(0, 3.7, 0, [[0.98, 0], [0.98, 0.08], [0.05, 0.42]], DECKE.braun, { ...e, ks: [0.6, 0.75, 0.95] }));
  });
  const wy = 0.98;
  trog(b, 0, 1.95, 1.42, 0.62, wy);
  erz(b, 'bunt', () => {
    for (const k of [-1, 1]) {
      F.cyl(k * 0.34, 0.95, 1.75, 0.045, 0.045, 0.62, PAL.steel, { seg: 8 });
      F.rod([k * 0.34, 1.56, 1.75], [k * 0.34, 1.52, 1.96], 0.035, PAL.steel, { seg: 7, caps: true });
      F.box(k * 0.34, 1.6, 1.75, 0.2, 0.05, 0.05, k < 0 ? PAL.signBlue : PAL.red, { bottom: true });
      bogen(b, [k * 0.34, 1.48, 1.97], [0, -0.05, 0.05], wy, 0.03);
    }
  });
  return [wy, 4.15, true];
}

// Marktbrunnen in Bad Orb: ausladendes Achteck aus rotem Sandstein, Vierkantpfeiler mit goldenen Masken, oben das Rad.
function orb(b) {
  const { F } = b;
  stufen(b, 8, [3.3, 2.8], 0.13);
  const wy = 1.12;
  const e = { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU };
  F.lathe(0, 0, 0, [[1.75, 0.3], [1.7, 0.42], [2.0, 0.82], [2.38, 1.02], [2.38, 1.2], [2.08, 1.2], [1.9, 0.86], [0.3, 0.8]], STONE, { ...e, top: false, ks: [0.74, 0.84, 0.9, 1, 1.06, 1, 0.8, 0.7] });
  b.W.pool(0, wy, 0, 2.03, SURF, { seg: 8, a0: PI / 8, hit: 1.2 });
  pfeiler(b, 0.75, 0.82, 0.74, 2.6, STONE, { aus: 1.5 });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => F.box(0, 1.25, 0.39, 0.46, 1.6, 0.08, STONE, { k: 1.07, bottom: true }));
  roh(b, () => { for (let i = 0; i < 4; i++) speier(b, i * PI / 2, 0.43, 2.3, 0.85, wy, 0.92, gold); });
  F.lathe(0, 3.35, 0, [[0.42, 0], [0.34, 0.12], [0.2, 0.2], [0.27, 0.34], [0.12, 0.44]], STONE, { seg: 12, ks: [0.9, 1, 0.9, 1.04, 1] });
  figureAt(b, 0, 3.78, 0, 0, 0.82);
  return [wy, 4.62];
}

// Nepomukbrunnen: graues Achteck mit roten Marmorfeldern, vier lange Röhren, Blumen unter dem hellen Heiligen.
function bludenz(b) {
  const { F } = b;
  const wy = 1.02;
  F.lathe(0, 0, 0, [[2.62, 0.09], [2.62, 0.22]], STONE, { seg: 8, facet: true, a0: PI / 8, a1: PI / 8 + TAU, k: 0.85 });
  wanne(b, 2.42, 0.2, wy, { n: 8, t: 0.24 });
  roh(b, () => seiten(b, 8, 2.42, (i, w) => {
    F.box(0, 0.36, 0.005, w * 0.74, 0.5, 0.035, PAL.brick, { bottom: true });
    F.box(0, 0.44, 0.03, w * 0.52, 0.34, 0.03, PAL.brick, { k: 1.12, bottom: true });
  }));
  pfeiler(b, 0.7, 0.6, 0.52, 1.65, STONE, { aus: 1.7 });
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + i * PI / 2;
    spout(b, a, 0.3, 1.62, wy, { len: 0.98, v: 0.25, pipe: 0.038 });
    F.rod([sin(a) * 0.36, 1.3, cos(a) * 0.36], [sin(a) * 0.95, 1.58, cos(a) * 0.95], 0.02, IRON, { seg: 5 });
  }
  blumenkranz(b, 9, 0.5, 2.36, { g: 0.19 });
  F.box(0, 2.35, 0, 0.62, 0.26, 0.62, STONE);
  figureAt(b, 0, 2.61, 0, 0, 1.62);
  return [wy, 4.25];
}

// Stadtgarten: Terrasse aus Granit mit Treppen, Balustrade und Pfeiler, davor die Büste. Das Wasser fällt in zwei Becken.
function buehl(b) {
  const { F } = b;
  F.box(0, 0.09, -2.0, 5.9, 1.12, 2.0, STONE, { k: 0.94 });
  F.box(0, 1.21, -2.0, 6.0, 0.08, 2.1, STONE, { k: 1.04, bottom: true });
  // Balustrade hinten
  F.box(0, 1.29, -2.86, 5.8, 0.1, 0.3, STONE, { k: 0.9 });
  for (let i = -8; i <= 8; i++) if (Math.abs(i) > 1) F.box(i * 0.34, 1.39, -2.86, 0.14, 0.44, 0.2, STONE);
  F.box(0, 1.83, -2.86, 5.8, 0.13, 0.36, STONE, { k: 1.05, bottom: true });
  for (const k of [-1, 1]) F.box(k * 2.78, 1.29, -2.2, 0.34, 0.75, 1.55, STONE, { k: 0.97 });
  // der hohe Pfeiler, oben gerundet
  F.box(0, 1.29, -2.68, 1.15, 2.1, 0.62, STONE);
  F.cyl(0, 3.39, -2.68, 0.5, 0.46, 0.5, STONE, { seg: 14 });
  kreis(8, 0.5, (x, z) => F.box(x, 3.39, z - 2.68, 0.12, 0.42, 0.12, STONE, { k: 0.86 }));
  F.box(0, 1.29, -2.05, 0.46, 1.35, 0.42, STONE, { k: 1.08 });
  figureAt(b, 0, 2.62, -2.02, 0, 0.92);
  // Treppen links und rechts
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) F.box(k * 2.05, 0.09, -0.86 + i * 0.27, 1.0, 1.0 - i * 0.2, 0.28, STONE, { k: 0.93 + 0.03 * (i % 2) });
    F.box(k * 2.66, 0.09, -0.42, 0.24, 1.3, 1.2, STONE);
    F.box(k * 1.43, 0.09, -0.42, 0.24, 1.42, 1.2, STONE);
  }
  // oberes Becken mit breitem Überlauf
  const oben = 1.32;
  F.box(0, 0.09, 0.12, 2.62, 1.05, 0.2, STONE);
  F.box(0, 1.14, 0.12, 2.62, 0.13, 0.26, STONE, { k: 1.05, bottom: true });
  F.box(0, 0.09, -0.48, 2.62, 1.0, 1.02, STONE);
  b.W.poolRect(0, oben, -0.4, 2.6, 1.18, SURF);
  const wy = 0.52;
  F.lathe(0, 0, 1.35, [[2.95, 0.09], [2.95, 0.6], [2.62, 0.6], [2.62, 0.2], [0.02, 0.19]], STONE, { seg: 6, facet: true, sz: 0.72, a0: PI / 6, a1: PI / 6 + TAU, top: false, ks: [0.8, 1, 1.04, 0.8, 0.8] });
  b.W.pool(0, wy, 1.35, 2.64, SURF, { seg: 6, sz: 0.72, a0: PI / 6, hit: 1.2 });
  const n = b.lod ? 7 : 15;
  for (let i = 0; i < n; i++) bogen(b, [-1.15 + (2.3 * i) / (n - 1), oben - 0.01, 0.27], [0, 0.04, 0.42], wy, 0.075);
  return [wy, 3.9, true];
}

// Skistürze-Brunnen: rötliches Sechseck mit Zeltdach aus Schiefer. In jeder Wabe stürzt eine Figur samt Ski.
function davos(b, pass, rnd) {
  const { F } = b;
  const e = { seg: 6, facet: true, a0: PI / 6, a1: PI / 6 + TAU };
  F.lathe(0, 0, 0, [[2.1, 0.09], [2.1, 0.2], [1.7, 0.21]], STONE, { ...e, k: 0.88 });
  const wy = 0.98;
  wanne(b, 1.62, 0.18, wy, { n: 6, t: 0.22 });
  const R = 1.5;
  ecken(b, 6, R, () => F.box(0, 1.0, -0.06, 0.2, 0.75, 0.2, STONE));
  seiten(b, 6, R, (i, w) => {
    // Wabe: unten offen wie ein umgedrehtes V, darüber das Sechseck mit dem Skifahrer
    const y = 2.42;
    const m = w * 0.5;
    const wabe = [[-m, y - 0.62], [0, y - 0.86], [m, y - 0.62], [m, y + 0.5], [-m, y + 0.5]];
    const loch = [[-m + 0.12, y - 0.42], [0, y - 0.66], [m - 0.12, y - 0.42], [m - 0.12, y + 0.26], [0, y + 0.42], [-m + 0.12, y + 0.26]];
    F.extrude(wabe, -0.16, 0.04, STONE, { holes: [loch] });
    b.xf([0, y - 0.1, -0.06], [0, 0, i * 1.35 + 0.4], 1.18, () => b.organisch(() => {
      F.ball(0, 0.32, 0.02, 0.11, STONE, { ws: 8, hs: 5 });
      F.rod([0, 0.22, 0], [0.05, -0.08, 0], 0.095, STONE, { seg: 7, caps: true });
      F.rod([0.05, -0.08, 0], [0.26, -0.2, 0], 0.065, STONE, { seg: 6, caps: true });
      F.rod([0.05, -0.08, 0], [-0.17, -0.27, 0], 0.065, STONE, { seg: 6, caps: true });
      F.rod([0, 0.18, 0], [-0.3, 0.12, 0], 0.05, STONE, { seg: 6, caps: true });
      F.rod([0, 0.18, 0], [0.29, 0.26, 0], 0.05, STONE, { seg: 6, caps: true });
      F.rod([0.12, -0.36, 0.05], [0.4, -0.04, 0.05], 0.028, STONE, { seg: 4, caps: true });
      F.rod([-0.36, -0.26, 0.05], [0.04, -0.33, 0.05], 0.028, STONE, { seg: 4, caps: true });
    }));
  });
  roh(b, () => dachhaut(b, CITY.slate, () => F.lathe(0, 2.9, 0, [[1.72, 0], [1.72, 0.07], [0.04, 1.28]], CITY.slate, { ...e, bottom: true, ks: [0.6, 0.75, 1] })));
  duese(b, 0, 0, wy, 0.62, rnd, 0.06);
  kreis(6, 0.62, (x, z) => duese(b, x, z, wy, 0.3, rnd, 0.03));
  return [wy, 4.2];
}

// Dorfbrunnen Eschborn: ein Bogen aus Beton mit Ziegelkante schwingt sich über das türkise Becken, obenauf das Wappen.
function eschborn(b) {
  const { F } = b;
  const wy = 0.5;
  const [x0, z0, w, d] = [-0.72, 0.5, 3.3, 1.8];
  roh(b, () => {
    for (const k of [-1, 1]) {
      F.box(x0, 0.09, z0 + k * (d / 2 - 0.12), w, 0.5, 0.24, PAL.brick);
      F.box(x0 + k * (w / 2 - 0.12), 0.09, z0, 0.24, 0.5, d - 0.48, PAL.brick);
    }
    F.box(x0, 0.09, z0, w - 0.48, 0.06, d - 0.48, PAL.petrol, { k: 2.2 });
  });
  b.W.poolRect(x0, wy, z0, w - 0.48, d - 0.48, SURF);
  // außen Kreis um (−1,0 | −0,6) mit 3,1 m, innen flacher: nach unten wird der Bogen breiter
  const n = b.lod ? 8 : 18;
  const aussen = [];
  const innen = [];
  for (let i = 0; i <= n; i++) {
    const a = PI / 2 + 0.06 - (i / n) * (PI / 2 - 0.16);
    aussen.push([-0.95 + 3.2 * cos(a), -0.22 + 3.2 * sin(a)]);
    const c = PI / 2 + 0.06 - (i / n) * (PI / 2 + 0.05);
    innen.push([-1.0 + 2.42 * cos(c), 0.09 + 2.3 * sin(c)]);
  }
  aussen[n][1] = 0.09; // der Fuß steht auf dem Pflaster
  const profil = [...innen.map(([x, y]) => [x, Math.max(0.09, y)]), ...aussen.reverse()];
  roh(b, () => F.extrude(profil, -0.98, -0.5, PAL.concrete));
  aussen.reverse();
  roh(b, () => {
    for (let i = 0; i < n; i++) {
      const [p, q] = [aussen[i], aussen[i + 1]];
      b.xf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.74], [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])], 1, () => F.box(0, -0.03, 0, Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.02, 0.11, 0.54, PAL.brick, { bottom: true }));
    }
    F.extrude([[-0.62, 3.0], [-0.38, 2.94], [-0.14, 3.0], [-0.06, 3.46], [-0.7, 3.46]], -0.95, -0.53, PAL.rust);
  });
  const m = b.lod ? 4 : 8;
  for (let i = 0; i < m; i++) for (const k of [-1, 1]) {
    const x = x0 - 1.25 + (2.5 * i) / (m - 1);
    bogen(b, [x, wy + 0.05, z0 + k * 0.6], [0.05, 1.75, -k * 1.35], wy, 0.024);
  }
  return [wy, 3.5, true];
}

// Brunnentempel im Kurpark: runder Umgang mit Säulen, flaches Kupferdach, Laterne und Kuppel. In der Mitte das Quellglas.
function meinberg(b) {
  const { F } = b;
  const y0 = stufen(b, 0, [3.3, 3.05], 0.1);
  const h = 2.35;
  kreis(12, 2.75, (x, z) => F.lathe(x, y0, z, [[0.17, 0], [0.17, 0.1], [0.12, 0.16], [0.105, h - 0.16], [0.18, h - 0.08], [0.18, h]], STONE, { seg: 10 }), PI / 12);
  F.lathe(0, y0 + h, 0, [[2.5, 0], [3.0, 0], [3.0, 0.26], [3.12, 0.32]], STONE, { seg: b.lod ? 20 : 48, bottom: true });
  roh(b, () => {
    const o = { seg: b.lod ? 20 : 48 };
    dachhaut(b, DECKE.kupfer, () => F.lathe(0, y0 + h + 0.3, 0, [[3.2, 0], [3.2, 0.06], [1.5, 0.5]], DECKE.kupfer, { ...o, bottom: true, ks: [0.7, 0.9, 1] }));
    F.lathe(0, y0 + h + 0.78, 0, [[1.42, 0], [1.42, 0.46]], PAL.chalk, o);
    kreis(12, 1.43, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, y0 + h + 0.9, 0, 0.42, 0.26, 0.03, PAL.glassDark, { bottom: true })));
    dachhaut(b, 'kuppel', () => F.lathe(0, y0 + h + 1.24, 0, [[1.56, 0], [1.56, 0.07], [1.3, 0.36], [0.8, 0.62], [0.06, 0.76]], DECKE.kupfer, { ...o, bottom: true, ks: [0.7, 0.85, 0.95, 1, 1.05] }));
  });
  const wy = y0 + 0.5;
  wanne(b, 1.15, y0 - 0.02, wy, { t: 0.16 });
  F.box(0, y0 + 0.1, 0, 0.62, 1.02, 0.62, STONE, { k: 1.05 });
  roh(b, () => {
    F.box(0, y0 + 0.72, 0.32, 0.42, 0.2, 0.03, IRON, { bottom: true });
    F.cyl(0, y0 + 1.12, 0, 0.29, 0.29, 0.06, IRON, { seg: 16 });
    F.cyl(0, y0 + 1.18, 0, 0.23, 0.23, 0.5, PAL.glass, { seg: 16, k: 1.15 });
    F.cyl(0, y0 + 1.68, 0, 0.29, 0.29, 0.07, IRON, { seg: 16, bottom: true });
    for (let i = 0; i < 4; i++) spout(b, i * PI / 2 + PI / 4, 0.36, y0 + 0.98, wy, { len: 0.2, v: 0.55, pipe: 0.03 });
  });
  return [wy, y0 + h + 2.0];
}

// Schwanenbrunnen: zwei dunkle Schalen übereinander, darauf der Schwan mit hoch gerecktem Hals.
function kleve(b) {
  const { F } = b;
  let wy = 0;
  erz(b, 'dunkel', () => {
    F.box(0, 0.09, 0, 1.7, 0.2, 1.7, grau(120));
    F.frust(0, 0.29, 0, 0.9, 0.9, 0.55, 0.55, 0.75, grau(130));
    wy = teller(b, 0.98, 2.25, 0.62, grau(135));
    F.frust(0, 1.4, 0, 0.5, 0.5, 0.72, 0.72, 1.0, grau(130));
  });
  let oben = 0;
  erz(b, 'dunkel', () => { oben = teller(b, 2.36, 1.12, 0.36, grau(140)); });
  F.cyl(0, oben - 0.12, 0, 0.3, 0.26, 0.24, grau(130), { seg: 10 });
  figureAt(b, 0, oben + 0.1, 0, 0.35, 1.75);
  kreis(8, 1.1, (x, z, a) => bogen(b, [x, oben + 0.03, z], [sin(a) * 0.36, 0.08, cos(a) * 0.36], wy, 0.034), PI / 8);
  return [wy, 4.6];
}

// Narrenbrunnen: niedrige dunkle Trommel, darin ein runder Sockel mit dem Narren aus Bronze.
function landshut(b) {
  const { F } = b;
  const wy = 0.82;
  roh(b, () => {
    F.lathe(0, 0, 0, [[2.15, 0.09], [2.15, 0.2], [2.62, 0.3], [2.75, 0.9], [2.42, 0.9], [2.36, 0.42], [0.3, 0.4]], PAL.darkMetal, { seg: b.lod ? 18 : 40, top: false, ks: [0.6, 0.7, 0.85, 1.15, 1.2, 0.8, 0.7] });
    F.lathe(0, 0, 0, [[0.62, 0.4], [0.5, 0.72], [0.44, 1.7], [0.6, 1.84], [0.6, 1.95]], PAL.darkMetal, { seg: 16, ks: [0.8, 0.9, 1.05, 1, 1.15] });
  });
  b.W.pool(0, wy, 0, 2.39, SURF, { hit: 1.1, seg: b.lod ? 18 : 40 });
  for (let i = 0; i < 5; i++) spout(b, i * TAU / 5 + 0.3, 0.46, 1.42, wy, { len: 0.36, v: 0.85 });
  figureAt(b, 0, 1.94, 0, 0, 2.25);
  return [wy, 4.5];
}

// Neptunbrunnen: rundes Granitbecken, darin wirbeln Wellen und Muscheln aus Bronze. Kräftige Sprudel ringsum.
function paderborn(b, pass, rnd) {
  const { F } = b;
  const wy = 0.55;
  wanne(b, 3.7, 0.09, wy, { t: 0.36 });
  erz(b, 'dunkel', () => b.organisch(() => {
    F.lathe(0, 0, 0, [[1.25, 0.2], [1.1, 0.7], [0.62, 1.1], [0.42, 1.65]], grau(150), { seg: 12, ks: [0.7, 0.85, 1, 1] });
    // die Wellen: flache Bänder, die sich nach oben drehen
    const n = b.lod ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4;
      const y = 0.62 + (i / n) * 1.15;
      const r = 1.3 - (i / n) * 0.62;
      const P = [0, 0.5, 1].map((t) => [sin(a + t) * (r + 0.32 * t), y + 0.34 * t * t, cos(a + t) * (r + 0.32 * t)]);
      F.rod([P[0][0] * 0.45, y - 0.12, P[0][2] * 0.45], P[0], 0.17, grau(170 + (i % 3) * 20), { seg: 7, caps: true });
      F.rod(P[0], P[1], 0.17, grau(170 + (i % 3) * 20), { seg: 7, r1: 0.13, caps: true });
      F.rod(P[1], P[2], 0.13, grau(170 + (i % 3) * 20), { seg: 7, r1: 0.035, caps: true });
    }
    kreis(5, 1.35, (x, z, a) => F.ball(x, 0.72, z, 0.34, grau(160), { ws: 9, hs: 5, sy: 0.5, sz: 0.9 }), 0.4);
  }));
  figureAt(b, 0, 1.6, 0, 0, 2.15);
  kreis(7, 2.3, (x, z) => sprudel(b, x, z, wy, 0.95, rnd), 0.24);
  kreis(5, 1.5, (x, z, a) => bogen(b, [x, 0.98, z], [sin(a) * 0.95, 0.9, cos(a) * 0.95], wy, 0.06), 0.4);
  return [wy, 4.0];
}

// Notburgabrunnen: Achteck aus rotem Marmor, grauer Pfeiler, obenauf die Heilige aus Bronze.
function rattenberg(b) {
  const { F } = b;
  stufen(b, 8, [2.95], 0.1);
  const wy = 1.08;
  wanne(b, 2.55, 0.18, wy, { n: 8, t: 0.27 });
  seiten(b, 8, 2.55, (i, w) => F.box(0, 0.36, 0.005, w * 0.8, 0.5, 0.03, STONE, { k: 1.1, bottom: true }));
  roh(b, () => {
    F.box(0, 0.75, 0, 0.7, 0.5, 0.7, PAL.granite);
    F.frust(0, 1.25, 0, 0.5, 0.5, 0.42, 0.42, 1.25, PAL.granite);
    F.box(0, 2.5, 0, 0.62, 0.14, 0.62, PAL.granite, { k: 1.06, bottom: true });
  });
  for (const k of [-1, 1]) spout(b, k * PI / 2, 0.24, 1.86, wy, { len: 0.62, v: 0.62 });
  spout(b, 0, 0.24, 1.86, wy, { len: 0.62, v: 0.62 });
  figureAt(b, 0, 2.64, 0, 0, 1.75);
  return [wy, 4.4];
}

// Heiratsbrunnen: runde Mauer aus rotem Backstein. Auf dem Sockel im Wasser steht das Paar Hand in Hand.
function soltau(b, pass, rnd) {
  const { F } = b;
  const wy = 0.6;
  wanne(b, 2.6, 0.09, wy, { t: 0.42 });
  roh(b, () => kreis(b.lod ? 20 : 44, 2.4, (x, z, a, i) => b.at(x, 0, z, a, () => F.box(0, 0.63, 0, b.lod ? 0.7 : 0.31, 0.06, 0.44, PAL.brick, { k: 0.9 + 0.16 * (i % 2) }))));
  erz(b, 'dunkel', () => F.lathe(0, 0, 0, [[0.72, 0.25], [0.72, 0.62], [0.62, 0.74], [0.02, 0.76]], grau(140), { seg: 9, facet: true }));
  figureAt(b, 0.36, 0.75, 0, -0.75, 1.85);
  figur(b, 'taenzer', -0.36, 0.75, 0, 0.75, 1.9, 'dunkel');
  kreis(8, 1.35, (x, z) => duese(b, x, z, wy, 0.26, rnd, 0.03), 0.2);
  return [wy, 2.75];
}

// Seepferdchenbrunnen: drei bronzene Seepferdchen in einem flachen Teich, um sie herum niedrige weiße Sprudel.
function timmendorf(b, pass, rnd) {
  const { F } = b;
  const wy = 0.3;
  wanne(b, 3.98, 0.09, wy, { t: 0.2 });
  kreis(3, 0.86, (x, z, a, i) => {
    erz(b, 'dunkel', () => F.cyl(x, 0.12, z, 0.1, 0.07, 0.62, grau(150), { seg: 8 }));
    if (i === 0) figureAt(b, x, 0.6, z, 0.5, 2.05);
    else figur(b, 'seepferd', x, 0.6, z, i === 1 ? -0.9 : 0.8, 2.05, 'dunkel');
  }, PI + 0.12);
  kreis(9, 1.55, (x, z, a, i) => sprudel(b, x, z, wy, i % 2 ? 0.62 : 0.8, rnd));
  return [wy, 2.7];
}

// Marktbrunnen von 1760: weißes Achteck auf Stufen, vier ovale Schalen davor, Schmiedegitter und in der Mitte der Obelisk.
function saarbruecken(b) {
  const { F } = b;
  const y0 = stufen(b, 8, [4.1, 3.72, 3.34], 0.14);
  const wy = y0 + 0.98;
  wanne(b, 2.3, y0 - 0.02, wy, { n: 8, t: 0.26 });
  zaun(b, 8, 2.18, wy + 0.03, 0.62, { ranken: true });
  const schal = y0 + 0.62;
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    const z = 2.55;
    F.lathe(0, 0, z, [[0.24, y0], [0.3, y0 + 0.12], [0.62, y0 + 0.34], [0.86, y0 + 0.6], [0.9, y0 + 0.72], [0.78, y0 + 0.72], [0.66, y0 + 0.46], [0.02, y0 + 0.4]], STONE, { seg: b.lod ? 12 : 24, sz: 0.62, top: false, ks: [0.7, 0.8, 0.9, 1, 1.05, 1.02, 0.85, 0.8] });
    b.W.pool(0, schal, z, 0.74, SURF, { sz: 0.62, seg: 24, hit: 0.3 });
    F.rod([0, wy + 0.42, 1.95], [0, wy + 0.36, 2.52], 0.045, IRON, { seg: 7, caps: true });
    F.rod([0, wy + 0.02, 1.98], [0, wy + 0.42, 1.95], 0.04, IRON, { seg: 6 });
    bogen(b, [0, wy + 0.32, 2.54], [0, -0.05, 0.08], schal, 0.032);
  });
  // der Obelisk mit Sockel, Zierrat und Vase
  F.box(0, y0 + 0.4, 0, 0.92, 1.3, 0.92, STONE);
  F.box(0, y0 + 1.7, 0, 1.1, 0.14, 1.1, STONE, { k: 1.05, bottom: true });
  F.frust(0, y0 + 1.84, 0, 0.62, 0.62, 0.26, 0.26, 3.1, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    for (const [y, r, zz] of [[2.35, 0.17, 0.3], [2.95, 0.13, 0.26], [3.5, 0.1, 0.23]]) F.ball(0, y0 + y, zz, r, STONE, { ws: 8, hs: 5, sy: 1.35, sz: 0.4, k: 1.05 });
    speier(b, 0, 0.47, y0 + 1.36, 0.85, wy, 0.75);
  });
  F.lathe(0, y0 + 4.94, 0, [[0.17, 0], [0.1, 0.08], [0.2, 0.24], [0.1, 0.36], [0.02, 0.52]], STONE, { seg: 12, bottom: true });
  return [wy, y0 + 5.46];
}

// Brunnen am Ostseeplatz: drei schmale, geschwungene Klingen aus Stein in einer Welle aus Pflaster.
function scharbeutz(b) {
  const { F } = b;
  const wy = 0.2;
  // Wellen im Boden: helles und dunkles Pflaster
  F.lathe(0, 0, 0, [[3.7, 0.09], [3.66, 0.13], [0.02, 0.14]], STONE, { seg: b.lod ? 20 : 44, sz: 0.86, k: 1.18 });
  F.lathe(0.15, 0, 0.1, [[2.75, 0.13], [2.7, 0.2], [2.42, 0.24], [2.3, 0.16], [0.02, 0.15]], STONE, { seg: b.lod ? 20 : 44, sz: 0.74, ks: [0.8, 0.9, 1, 0.7, 0.7] });
  b.W.pool(0.15, wy, 0.1, 2.34, SURF, { sz: 0.74, hit: 1.1, seg: b.lod ? 20 : 44 });
  const klinge = (x, z, ry, h, w, biegung) => b.at(x, 0, z, ry, () => {
    const n = b.lod ? 6 : 18;
    const links = [];
    const rechts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const mx = biegung * sin(t * PI) - 0.1 * t;
      const m = w * (1 - 0.3 * t - 0.35 * t ** 6);
      rechts.push([mx + m / 2, 0.12 + h * t]);
      links.push([mx - m / 2, 0.12 + h * t * (1 - 0.03 * t ** 6)]);
    }
    F.extrude([...rechts, ...links.reverse()], -0.15, 0.15, STONE);
  });
  klinge(0, -0.1, 0.35, 4.3, 0.72, 0.26);
  klinge(-0.62, -0.35, 0.25, 2.9, 0.36, 0.05);
  klinge(0.86, 0.05, -0.1, 3.3, 0.36, 0.08);
  // Das Wasser quillt am Fuß der Klingen
  for (const [x, z] of [[-0.95, 0.5], [-0.25, 0.75], [0.5, 0.85], [1.15, 0.45], [-0.3, -0.85], [0.8, -0.6]]) bogen(b, [x, wy + 0.03, z], [x * 0.35, 1.7, z * 0.4], wy, 0.032);
  return [wy, 4.45];
}

// Nymphäum: die geschwungene Prachtwand nach dem Modell vor Ort, drei große Nischen, dazwischen zwei Reihen kleiner.
function amman(b) {
  const { F } = b;
  const M = 3.35; // Mitte des Bogens vor der Wand
  const R = 5.2;
  const H = 3.9;
  const dunkel = PAL.granite;
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.142;
    b.at(sin(a) * R * -1, 0, M - cos(a) * R, a, () => {
      const w = 0.78;
      const gross = i === 1 || i === 4 || i === 7;
      F.box(0, 0.09, -0.3, w, H, 0.5, STONE);
      F.box(0, H + 0.09, -0.24, w + 0.02, 0.2, 0.72, STONE, { k: 1.05, bottom: true });
      F.box(0, 1.98, -0.02, w, 0.1, 0.16, STONE, { k: 1.04, bottom: true });
      const nische = (y, nw, nh) => {
        const p = [[-nw / 2, y], [nw / 2, y], [nw / 2, y + nh - nw / 2]];
        for (let j = 1; j < 7; j++) p.push([nw / 2 * cos(j * PI / 7), y + nh - nw / 2 + nw / 2 * sin(j * PI / 7)]);
        p.push([-nw / 2, y + nh - nw / 2]);
        F.extrude(p, -0.06, -0.02, dunkel, { k: 0.72 });
      };
      if (gross) {
        nische(0.75, 0.66, 1.2);
        nische(2.12, 0.66, 1.62);
      } else for (const y of [0.85, 2.25]) nische(y, 0.36, 0.95);
      if (gross) for (const k of [-1, 1]) F.lathe(k * 0.42, 0, 0.2, [[0.15, 0.6], [0.15, 0.7], [0.1, 0.78], [0.09, H - 0.35], [0.16, H - 0.2], [0.16, H]], STONE, { seg: 10 });
    });
  }
  const wy = 0.7;
  F.box(0, 0.09, -1.05, 5.2, 0.52, 0.5, STONE, { k: 0.94 });
  wanne(b, 3.5, 0.09, wy, { sz: 0.5, z: 0.75, t: 0.24 });
  for (const [x, z] of [[-1.75, -0.95], [0, -1.32], [1.75, -0.95]]) b.at(x, 0, z + 0.2, 0, () => {
    F.box(0, 0.6, -0.2, 0.52, 1.06, 0.42, STONE, { k: 1.03 });
    speier(b, 0, 0.03, 1.32, 0.9, wy, 1.25);
  });
  return [wy, 4.2, true];
}

/** Zahnrad in der Ebene quer zu z: Radius r mit den Zähnen, t dick, n Zähne, in der Mitte offen. */
function zahnrad(b, [x, y, z], rot, r, t, n, col) {
  const p = [];
  for (let i = 0; i < n; i++) for (const [f, q] of [[0.8, 0], [0.8, 0.45], [1, 0.55], [1, 0.9]]) p.push([r * f * sin((TAU * (i + q)) / n), r * f * cos((TAU * (i + q)) / n)]);
  const m = b.lod ? 6 : 12;
  const loch = Array.from({ length: m }, (_, i) => [0.45 * r * sin((TAU * i) / m), 0.45 * r * cos((TAU * i) / m)]);
  b.xf([x, y, z], rot, 1, () => b.F.extrude(p, -t / 2, t / 2, col, { holes: [loch] }));
}

// Buchhornbrunnen von Barbara und Gernot Rumpf: rundes Becken aus Granit, vorn läuft das Wasser über zwei Stufen. In der Mitte
// steht die Buche als Krone aus zwei Bögen mit gewellten Blechen, darum das Horn, aus dem Zahnräder fallen, ein Motor, ein
// Fabelpferd und auf dem Block links der Zeppelin mit Gesicht und Hörnern.
function* friedrichshafen(b) {
  const { F } = b;
  const wy = 0.64;
  const [auf, zu] = [-0.6, 0.42]; // hier läuft das Becken über
  F.lathe(0, 0, 0, [[3.5, 0.09], [3.5, 0.58], [3.56, 0.61], [3.56, 0.72], [3.2, 0.72], [3.19, 0.14]], STONE, { seg: b.lod ? 16 : 42, a0: zu, a1: auf + TAU, top: false, ks: [0.72, 0.88, 0.94, 1.02, 1.05, 0.8] });
  F.lathe(0, 0, 0, [[3.36, 0.09], [3.36, 0.625], [3.18, 0.625], [3.17, 0.14]], STONE, { seg: b.lod ? 5 : 12, a0: auf, a1: zu, top: false, ks: [0.7, 0.9, 1, 0.8] });
  F.lathe(0, 0.14, 0, [[3.2, 0], [0.02, 0.005]], FLOOR, { seg: b.lod ? 14 : 36 });
  b.W.pool(0, wy, 0, 3.2, SURF, { seg: b.lod ? 20 : 48, hit: 1.5, rings: 0.9 });
  // die untere Stufe und die beiden Wasserfälle
  F.lathe(0, 0, 0, [[3.98, 0.09], [3.98, 0.31], [3.84, 0.31], [3.83, 0.13], [3.34, 0.13]], [STONE, STONE, STONE, FLOOR], { seg: b.lod ? 5 : 12, a0: auf, a1: zu, top: false, ks: [0.72, 0.94, 1.03, 0.8, 0.8] });
  wasserRing(b, 0.27, 3.36, 3.845, auf, zu, { hit: 3.5, rings: 1 });
  const bahnen = b.lod ? 3 : 7;
  for (const [r, y0, y1] of [[3.375, 0.637, 0.27], [3.995, 0.32, 0.1]]) for (let i = 0; i < bahnen; i++) {
    const w = (zu - auf) / bahnen;
    b.at(0, 0, 0, auf + w * (i + 0.5), () => b.xf([0, (y0 + y1) / 2, r], [PI / 2, 0, 0], 1, () => b.W.poolRect(0, 0, 0, 2 * r * Math.tan(w / 2), y0 - y1, SURF, { c: [0, y1 - y0], rings: 0.9 })));
  }
  yield;
  // die Buche
  F.lathe(0, 0, 0, [[1.02, 0.14], [1.02, 0.7], [0.98, 0.74], [0.72, 0.75], [0.72, 0.88], [0.02, 0.9]], STONE, { seg: b.lod ? 12 : 28, ks: [0.75, 0.9, 1, 1.02, 0.95, 1.04] });
  kreis(b.lod ? 6 : 12, 0.9, (x, z, a) => bogen(b, [x, 0.8, z], [sin(a) * 1.15, 1.5, cos(a) * 1.15], wy, 0.026), 0.2);
  const [k0, kh] = [2.32, 3.0];
  erz(b, 'bronze', () => {
    const c = grau(62);
    F.lathe(0, 0, 0, [[0.46, 0.88], [0.27, 1.08], [0.21, 1.5], [0.22, 2.0], [0.34, 2.32], [0.42, 2.5]], c, { seg: b.lod ? 8 : 16, ks: [0.8, 0.95, 1, 1, 1.05, 1.1] });
    const m = b.lod ? 7 : 16;
    const innen = (t) => [0.8 * sin(PI * t ** 0.78), k0 + 0.34 + (kh - 0.5) * t];
    const rand = [];
    for (let i = 0; i <= m; i++) { const t = i / m; rand.push([1.08 * sin(PI * t ** 0.72) + 0.03, k0 + 0.02 + kh * t]); }
    for (let i = m; i >= 0; i--) { const [x, y] = innen(i / m); rand.push([Math.max(0.012, x), y]); }
    for (const k of [-1, 1]) F.extrude(rand.map(([x, y]) => [k * x, y]), -0.17, 0.17, c, { k: 1.05 });
    F.rod([0, k0 + 0.25, 0], [0, k0 + kh + 0.32, 0], 0.035, c, { seg: 7, r1: 0.02, caps: true });
    // gewellte Bleche zwischen den Bögen, eins über dem anderen
    for (const [i, t] of (b.lod ? [0.35, 0.65] : [0.2, 0.37, 0.54, 0.71, 0.86]).entries()) {
      const [w, y] = innen(t);
      const n = b.lod ? 5 : 12;
      const welle = (q) => y + 0.13 * sin(q * 4.2 + i * 2.1) * (0.4 + w * 0.6);
      const oben = Array.from({ length: n + 1 }, (_, j) => -1 + (2 * j) / n);
      F.extrude([...oben.map((q) => [q * (w - 0.03), welle(q)]), ...oben.reverse().map((q) => [q * (w - 0.03), welle(q) - 0.035])], -0.42 * w - 0.1, 0.42 * w + 0.1, grau(150 - 12 * (i % 2)));
    }
  });
  yield;
  // vorn ein Keimling mit zwei Blättern auf einem Stein
  F.frust(0.02, 0.14, 1.78, 0.46, 0.46, 0.36, 0.36, 0.72, STONE, { k: 0.96 });
  erz(b, 'dunkel', () => {
    for (const [x, z, r] of [[-0.12, 0.03, 0.19], [0.14, 0.04, 0.18], [0.01, -0.08, 0.2]]) F.ball(0.02 + x, 0.99, 1.78 + z, r, grau(165), { ws: 10, hs: 7 });
    F.rod([0.02, 1.05, 1.76], [0.02, 1.85, 1.76], 0.05, grau(150), { seg: 7, r1: 0.028 });
    for (const k of [-1, 1]) b.xf([0.02 + k * 0.25, 1.95, 1.76], [0, 0, k * 0.5], 1, () => F.ball(0, 0, 0, 0.29, grau(185), { ws: 10, hs: 6, sy: 0.2, sz: 0.55 }));
  });
  // der Block mit dem Zeppelin: Gesicht und Hörner nach vorn, hinten Leitwerk und Schraube
  b.at(-2.14, 0, 1.84, -0.83, () => {
    F.box(0, 0.09, 0, 0.84, 0.82, 1.92, STONE, { k: 0.93 });
    erz(b, 'bronze', () => {
      const c = grau(150);
      const y = 1.36;
      b.xf([0, y, -0.86], [PI / 2, 0, 0], 1, () => F.lathe(0, 0, 0, [[0.1, 0], [0.24, 0.2], [0.35, 0.62], [0.36, 1.05], [0.28, 1.42], [0.2, 1.6]], c, { seg: b.lod ? 8 : 16, bottom: true, ks: [0.9, 0.95, 1, 1.05, 1.05, 1] }));
      F.ball(0, y + 0.02, 0.78, 0.29, grau(175), { ws: 14, hs: 10, sy: 1.18 });
      F.lathe(0, 0.91, 0.62, [[0.3, 0], [0.24, 0.12], [0.17, 0.3]], c, { seg: 12 });
      F.ball(0, y - 0.02, 1.06, 0.05, grau(190), { ws: 7, hs: 5, sy: 1.4 }); // Nase
      F.ball(0, y - 0.17, 1.02, 0.06, grau(80), { ws: 8, hs: 5, sy: 0.7 }); // Mund
      for (const k of [-1, 1]) {
        F.ball(k * 0.11, y + 0.1, 1.02, 0.052, grau(45), { ws: 8, hs: 6 });
        F.ball(k * 0.1, y + 0.17, 1.02, 0.06, grau(180), { ws: 7, hs: 4, sy: 0.4 });
        const h = [[k * 0.17, y + 0.22, 0.74], [k * 0.42, y + 0.4, 0.78], [k * 0.56, y + 0.72, 0.84], [k * 0.52, y + 1.1, 0.92]];
        for (let i = 0; i < 3; i++) F.rod(h[i], h[i + 1], 0.095 - 0.03 * i, grau(130), { seg: 8, r1: i === 2 ? 0.012 : 0.065 - 0.03 * i, caps: i === 2 });
        F.rod([k * 0.2, 0.9, -0.1], [k * 0.14, y - 0.24, -0.1], 0.07, c, { seg: 7 });
        F.extrude([[k * 0.12, -0.52], [k * 0.62, -0.78], [k * 0.62, -1.02], [k * 0.05, -0.92]], 0, 0.05, grau(165), {});
        if (!b.lod) for (const z of [-0.3, 0, 0.3]) F.ball(k * 0.34, y - 0.02, z, 0.05, grau(185), { ws: 7, hs: 5 });
      }
      b.xf([0, 0, 0], [0, -PI / 2, 0], 1, () => F.extrude([[-0.5, y + 0.2], [-0.78, y + 0.56], [-1.04, y + 0.56], [-0.92, y], [-1.04, 0.92], [-0.78, 0.92], [-0.5, y - 0.2]], -0.03, 0.03, grau(165)));
      for (let i = 0; i < 3; i++) b.xf([0, y, -1.0], [0, 0, (i * TAU) / 3 + 0.3], 1, () => F.box(0, 0.02, -0.02, 0.09, 0.26, 0.03, grau(190), { bottom: true }));
      F.ball(0, y, -0.98, 0.07, grau(150), { ws: 8, hs: 5 });
    });
  });
  // rechts neben den Stufen ein hoher Stein, daneben auf dem Rand die beiden Mäuse der Künstler
  b.at(sin(0.5) * 3.52, 0, cos(0.5) * 3.52, 0.5, () => F.box(0, 0.09, 0, 0.66, 0.88, 0.94, STONE, { k: 0.98 }));
  erz(b, 'bronze', () => {
    for (const [a, ry] of b.lod ? [] : [[0.76, 1.9], [0.84, -1.0]]) b.at(sin(a) * 3.38, 0.72, cos(a) * 3.38, a + ry, () => {
      F.ball(0, 0.06, 0, 0.075, grau(185), { ws: 8, hs: 5, sz: 1.4 });
      F.ball(0, 0.09, 0.12, 0.05, grau(195), { ws: 7, hs: 5, sz: 1.3 });
      for (const k of [-1, 1]) F.ball(k * 0.035, 0.14, 0.09, 0.03, grau(170), { ws: 6, hs: 4, sz: 0.5 });
      F.rod([0, 0.04, -0.09], [0.05, 0.015, -0.3], 0.014, grau(180), { seg: 5, r1: 0.006 });
    });
  });
  // links der Seehase, er spuckt in die untere Stufe
  b.at(sin(-0.66) * 3.42, 0, cos(-0.66) * 3.42, -0.66, () => F.box(0, 0.09, 0, 0.44, 0.71, 0.62, STONE, { k: 1.02 }));
  b.at(sin(-0.66) * 3.91, 0, cos(-0.66) * 3.91, -0.66, () => {
    F.box(0, 0.09, 0, 0.46, 0.3, 0.38, STONE, { k: 1.04 });
    figur(b, 'hase', 0, 0.39, 0, PI / 2, 0.58, 'bronze');
    bogen(b, [0.2, 0.68, -0.02], [1.05, 0.15, -0.28], 0.27, 0.026);
  });
  // das Horn: Aus der Öffnung quellen Zahnräder und Wasser
  F.box(2.5, 0.09, -1.92, 0.9, 0.78, 0.8, STONE, { k: 0.95 });
  erz(b, 'bronze', () => {
    const n = b.lod ? 5 : 11;
    const punkt = (t) => { const w = 1.55 * t; return [1.62 + 1.42 * sin(w) * 0.98, 0.98 + 1.6 * (1 - cos(w)), -1.28 - 0.82 * sin(w)]; };
    const dick = (t) => 0.41 * (1 - t) ** 0.8 + 0.02;
    for (let i = 0; i < n; i++) F.rod(punkt(i / n), punkt((i + 1) / n), dick(i / n), grau(165 - 4 * i), { seg: b.lod ? 8 : 16, r1: dick((i + 1) / n), caps: i === n - 1 });
    const [p, q] = [punkt(0), punkt(0.02)];
    const d = p.map((v, i) => v - q[i]);
    const l = Math.hypot(...d);
    F.rod(p.map((v, i) => v + (d[i] / l) * 0.03), p.map((v, i) => v - (d[i] / l) * 0.06), 0.45, grau(185), { seg: b.lod ? 8 : 16, caps: true });
    F.rod(p, p.map((v, i) => v + (d[i] / l) * 0.05), 0.37, grau(35), { seg: b.lod ? 8 : 16, caps: true });
    for (const [x, y, z, r, rx, ry] of [[1.42, 1.02, -1.12, 0.24, 0.3, -0.9], [1.3, 0.72, -1.2, 0.2, 1.2, 0.3], [1.2, 0.66, -0.86, 0.27, 0.9, -0.5], [1.5, 0.7, -0.78, 0.2, 0.4, 0.6], [0.98, 0.56, -1.12, 0.22, 1.35, 0.2]].slice(0, b.lod ? 2 : 5)) zahnrad(b, [x, y, z], [rx, ry, 0], r, 0.09, b.lod ? 7 : 11, grau(140 + 300 * (r - 0.2)));
  });
  for (const dz of b.lod ? [0] : [-0.16, 0, 0.16]) bogen(b, [1.4 + dz * 0.3, 1.16, -1.16 + dz], [-0.75, 0.25, 0.42 + dz], wy, 0.06);
  // ein Zahnrad steht aufrecht im Wasser
  erz(b, 'dunkel', () => zahnrad(b, [1.42, 0.72, 0.72], [0, 0.35, 0], 0.44, 0.24, b.lod ? 9 : 15, grau(165)));
  for (const k of b.lod ? [0] : [-0.09, 0, 0.09]) bogen(b, [1.48 + k, 0.78, 0.86], [0.18, 0.2, 0.62], wy, 0.045);
  // der Motor
  b.at(-1.75, 0, -1.3, 0.7, () => {
    F.box(0, 0.14, 0, 0.8, 0.44, 0.5, STONE, { k: 0.85 });
    erz(b, 'dunkel', () => {
      F.box(0, 0.58, 0, 1.0, 0.46, 0.62, grau(125));
      for (const k of [-1, 1]) for (const x of b.lod ? [0] : [-0.33, 0, 0.33]) F.rod([x, 0.98, k * 0.12], [x, 1.26, k * 0.32], 0.13, grau(165), { seg: 9, caps: true });
      for (const [y, r] of [[0.72, 0.17], [0.98, 0.12]]) F.rod([0.5, y, 0.05], [0.6, y, 0.05], r, grau(195), { seg: 12, caps: true });
      F.rod([-0.5, 0.8, 0], [-0.66, 0.8, 0], 0.2, grau(180), { seg: 12, caps: true });
      if (!b.lod) for (const x of [-0.17, 0.17]) F.rod([x, 1.02, 0], [x, 1.36, 0], 0.045, grau(185), { seg: 7, caps: true });
    });
    for (const [x, z, v] of b.lod ? [[0, 0.42, 1]] : [[-0.33, 0.42, 1], [0, 0.42, 1], [0.33, 0.42, 1], [-0.2, -0.42, -1], [0.2, -0.42, -1]]) bogen(b, [x, 1.28, z], [x * 0.6, 1.3, v * 0.85], wy, 0.026);
  });
  // das gehörnte Fabelpferd mit dem Fischschwanz
  b.at(2.28, 0, 1.22, -0.55, () => {
    F.cyl(0, 0.14, 0, 0.3, 0.24, 0.5, STONE, { seg: 12, k: 0.92 });
    erz(b, 'bronze', () => {
      const c = grau(170);
      F.lathe(0, 0.64, 0, [[0.1, 0], [0.09, 0.14], [0.3, 0.26]], grau(130), { seg: 12 });
      const s = [[-0.62, 1.72, 0.12], [-0.42, 1.66, 0.13], [-0.36, 1.4, 0.15], [-0.22, 1.14, 0.22], [0.08, 1.04, 0.26], [0.4, 1.1, 0.19], [0.66, 1.22, 0.11], [0.84, 1.42, 0.07]];
      s.forEach(([x, y, r], i) => {
        F.ball(x, y, 0, r, c, { ws: b.lod ? 7 : 11, hs: b.lod ? 5 : 8 });
        if (i) F.rod([s[i - 1][0], s[i - 1][1], 0], [x, y, 0], s[i - 1][2], c, { seg: b.lod ? 7 : 11, r1: r });
      });
      F.rod([-0.42, 1.74, 0], [-0.52, 2.16, 0], 0.05, grau(195), { seg: 7, r1: 0.01, caps: true });
      for (const k of [-1, 1]) {
        F.ball(-0.5, 1.72, k * 0.11, 0.025, grau(60), { ws: 6, hs: 4 });
        b.xf([0.92, 1.5, k * 0.14], [k * 0.7, 0, 0.5], 1, () => F.ball(0, 0, 0, 0.2, grau(190), { ws: 9, hs: 5, sy: 0.25, sz: 1.1 }));
        b.xf([-0.14, 1.1, k * 0.26], [k * 0.5, 0, 0.3], 1, () => F.ball(0, 0, 0, 0.18, grau(190), { ws: 8, hs: 5, sy: 0.3, sz: 1 }));
      }
    });
    bogen(b, [-0.75, 1.7, 0], [-0.75, 0.35, 0], wy, 0.026);
  });
  return [wy, 5.65, true];
}

export const ORIGINALE3 = {
  'Altdorf bei Nürnberg': altdorf, Arnhem: arnhem, 'Bad Arolsen': arolsen, 'Bad Godesberg': godesberg, 'Bad Orb': orb, Bludenz: bludenz,
  'Bühl': buehl, Davos: davos, Eschborn: eschborn, Friedrichshafen: friedrichshafen, 'Horn-Bad Meinberg': meinberg, Kleve: kleve, Landshut: landshut, Paderborn: paderborn,
  Rattenberg: rattenberg, Soltau: soltau, 'Timmendorfer Strand': timmendorf, 'Saarbrücken': saarbruecken, Scharbeutz: scharbeutz, Amman: amman,
};
