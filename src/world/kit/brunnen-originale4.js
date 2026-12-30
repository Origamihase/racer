// Brunnen nach Fotos der Originale, Teil 4 (Issue 538): bekannte Orte, deren Modell bis zum 29.12.2026 einem gewöhnlichen
// Brunnen mit der richtigen Figur glich, während der echte ganz anders aufgebaut ist. Quellen in plan/BRUNNEN.md.
import { CITY, PAL } from './citycore.js';
import { DECKE } from './palette.js';
import { TAU, STONE, IRON, SURF, JET, FLOOR, figureAt, spout, fountainJet } from './brunnen-formen.js';
import { kreis, bogen, figur } from './brunnen-bauteile.js';
import { plushFigure } from './plueschfigur.js';
import { grau, roh, erz, stufen, wanne, seiten, ecken, delfin, passbecken, relief, rosette, teller, wappen } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const HAAR = grau(140); // Haar und Bart: Den Farbton bringt erz()
const ANKLE = 0.064; // so hoch liegt der Knöchel über der Sohle (plueschfigur.js)
const eckig = (n) => ({ seg: n, facet: true, a0: PI / n, a1: PI / n + TAU });

/** Standbild in eigener Haltung: opt wie bei plushFigure, mehr(b, P) baut, was die Figur trägt. h: Höhe im Stehen. */
function mensch(b, [x, y, z], ry, h, mat, opt = {}, mehr = undefined) {
  if (typeof opt.pose === 'object') opt = { ...opt, pose: { fr: [0.1, ANKLE, 0.01], fl: [-0.1, ANKLE, 0.01], ...opt.pose } };
  erz(b, mat, () => b.xf([x, y, z], typeof ry === 'number' ? [0, ry, 0] : ry, h / 1.65, () => plushFigure(b, { skin: CITY.skin[0], hair: { style: 'short', col: HAAR }, lean: true, ...opt, extra: mehr })));
}
/** Vollbart, wie ihn die Figuren in brunnenfiguren.js tragen. */
const bart = (b, P) => b.F.ball(P.head[0], P.head[1] - P.hr * 0.55, P.head[2] + P.hr * 0.5, P.hr * 0.62, HAAR, { ws: b.lod ? 6 : 10, hs: 5, sy: 1.15, sz: 0.75, lat: [-PI / 2, 0.35] });
/** Löwenmaske an einer Wand (Blick +z), wie mask() in brunnen-formen.js, aber mit einem Drittel der Dreiecke. */
function maske(b, x, y, z, s, col, dunkel = col) {
  const { F } = b;
  F.ball(x, y, z, 0.17 * s, col, { ws: 9, hs: 5, sz: 0.5 });
  if (b.lod) return;
  for (let i = 0; i < 8; i++) F.ball(x + sin((i / 8) * TAU) * 0.16 * s, y + cos((i / 8) * TAU) * 0.16 * s, z + 0.01, 0.065 * s, dunkel, { ws: 5, hs: 3, sz: 0.6, k: i % 2 ? 0.92 : 1.04 });
  F.ball(x, y - 0.03 * s, z + 0.08 * s, 0.085 * s, col, { ws: 7, hs: 4, sz: 0.9, k: 1.06 });
  for (const k of [-1, 1]) F.ball(x + k * 0.055 * s, y + 0.05 * s, z + 0.085 * s, 0.018 * s, CITY.ink, { ws: 5, hs: 3 });
}
/** fn im Rahmen einer Speiche: x zeigt von der Mitte in Richtung a nach außen, y nach oben. */
const speiche = (b, a, fn) => b.at(0, 0, 0, a - PI / 2, fn);
/** Dünner Wasserfaden ohne eigenen Ring auf dem Wasser, für Vorhänge aus vielen Fäden. */
const faden = (b, p, v, wy, r = 0.03) => b.W.jet(p, v, wy, r, JET, { n: b.lod ? 3 : 6, seg: b.lod ? 3 : 4, ph: p[0] * 2 + p[2] });
/** Schäumender Quell ohne sichtbare Düse. */
const quell = (b, x, z, y, h, rnd, r = 0.05) => fountainJet(b, x, y, z, h, y, rnd, { r, drops: b.lod ? 2 : 8, spread: 0.2 });
/** Wand aus Mosaiksteinen um (x, z): reihen Reihen zu je n Steinen von y0 bis y1, farbe(i, j) wählt die Farbe. */
function mosaik(b, x, z, r, y0, y1, reihen, n, farbe, sz = 1) {
  const p = (i, j) => [x + sin((i * TAU) / n) * r, y0 + ((y1 - y0) * j) / reihen, z + cos((i * TAU) / n) * r * sz];
  for (let j = 0; j < reihen; j++) for (let i = 0; i < n; i++) b.F.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), farbe(i, j));
}

/** Flatternde Gans, Blick nach +z, 0,55 m hoch. */
function gans(b) {
  const { F } = b;
  b.organisch(() => {
    F.ball(0, 0.2, 0, 0.13, grau(205), { ws: 8, hs: 4, sz: 1.5 });
    F.rod([0, 0.24, -0.14], [0, 0.3, -0.32], 0.09, grau(205), { r1: 0.02, seg: 5 });
    F.rod([0, 0.24, 0.13], [0, 0.46, 0.2], 0.055, grau(205), { r1: 0.04, seg: 5 });
    F.ball(0, 0.48, 0.21, 0.06, grau(210), { ws: 6, hs: 4 });
    F.rod([0, 0.48, 0.25], [0, 0.46, 0.36], 0.032, grau(150), { r1: 0.01, seg: 4 });
    for (const k of [-1, 1]) F.rod([k * 0.05, 0.1, 0.02], [k * 0.06, 0, 0.04], 0.02, grau(150), { seg: 4 });
  });
  for (const k of [-1, 1]) F.extrude([[k * 0.09, 0.2], [k * 0.34, 0.3], [k * 0.46, 0.46], [k * 0.24, 0.42], [k * 0.08, 0.31]], -0.06, -0.01, grau(200));
}

// Martinsbrunnen: runde Wanne, breite Schale auf kurzem Fuß, darin vier Kinder mit Gänsen um die Säule. Obenauf der Laternenmann.
function bonn(b) {
  const { F } = b;
  const wy = 0.5;
  wanne(b, 2.6, 0.09, wy, { t: 0.36 });
  F.cyl(0, 0.12, 0, 0.5, 0.46, 0.86, STONE, { seg: 16 });
  const oben = teller(b, 0.92, 1.66, 0.34);
  F.lathe(0, 0, 0, [[0.5, 1.1], [0.45, 1.26], [0.42, 2.12], [0.48, 2.17], [0.48, 2.26], [0.4, 2.31], [0.38, 2.78], [0.45, 2.83], [0.45, 2.92]], STONE, { seg: b.lod ? 10 : 22, ks: [0.8, 0.95, 1, 0.92, 1, 0.95, 1, 1, 1.06] });
  for (let i = 0; i < 4; i++) spout(b, PI / 4 + i * PI / 2, 0.44, 2.21, oben, { len: 0.1, v: 0.28, pipe: 0.03 });
  // Kinder und Gänse stehen auf kleinen Felsen in der Schale
  kreis(4, 0.92, (x, z, a, i) => {
    erz(b, 'dunkel', () => F.ball(x, oben - 0.04, z, 0.34, grau(120), { ws: 7, hs: 4, sy: 0.45, sx: 1.2 }));
    mensch(b, [x * 0.92, oben + 0.06, z * 0.92], a + 0.5, 1.02, 'dunkel', {
      dress: i % 2 === 0, hair: { style: i % 2 ? 'short' : 'bob', col: HAAR },
      pose: { ar: [0.62, -0.35, 0.7], al: [-0.55, 0.05, 0.83], fr: [0.12, ANKLE, 0.12], fl: [-0.1, ANKLE, -0.08] },
    });
    const g = a + 0.42;
    erz(b, 'dunkel', () => b.at(sin(g) * 1.24, oben - 0.02, cos(g) * 1.24, g + 1.25, () => gans(b)));
  }, PI / 4);
  const n = b.lod ? 6 : 14;
  kreis(n, 1.65, (x, z, a) => faden(b, [x, oben + 0.03, z], [sin(a) * 0.3, 0.06, cos(a) * 0.3], wy), PI / n);
  // der Mann mit der Mütze hebt die Stablaterne
  mensch(b, [0, 2.92, 0], 0.15, 1.62, 'dunkel', {
    hat: (bb, c, r) => bb.F.ball(c[0], c[1] + r * 0.45, c[2], r * 1.12, grau(110), { ws: 10, hs: 4, sy: 0.7, lat: [0, PI / 2], bottom: true }), hatH: 0.1,
    pose: { ar: [0.6, 0.45, 0.4], al: [-0.55, -0.4, 0.5], fr: [0.16, ANKLE, 0.05], fl: [-0.14, ANKLE, -0.03] },
  }, (bb, P) => {
    const [hx, hy, hz] = P.hands[0];
    bb.F.rod([hx, hy - 0.62, hz], [hx, hy + 0.72, hz], 0.026, grau(140), { seg: 5 });
    bb.F.frust(hx, hy + 0.7, hz, 0.12, 0.12, 0.22, 0.22, 0.26, grau(230), { bottom: true });
    bb.F.frust(hx, hy + 0.96, hz, 0.28, 0.28, 0.05, 0.05, 0.12, grau(120));
  });
  return [wy, 5.1];
}

/** Hase im Sprung (Blick nach +x), Mitte des Rumpfs im Ursprung, 1,3 m lang. */
function springhase(b) {
  const { F } = b;
  const c = grau(178);
  b.organisch(() => {
    F.ball(0, 0, 0, 0.19, c, { ws: 10, hs: 6, sx: 1.85 });
    F.ball(0.27, 0.05, 0, 0.17, c, { ws: 9, hs: 5 });
    F.ball(0.5, 0.17, 0, 0.12, c, { ws: 9, hs: 5, sx: 1.4 });
    F.ball(-0.4, 0.13, 0, 0.07, grau(225), { ws: 7, hs: 4 });
    for (const k of [-1, 1]) {
      F.rod([0.44, 0.24, k * 0.05], [0.1, 0.4, k * 0.11], 0.055, c, { r1: 0.02, seg: 6 });
      F.rod([0.3, -0.04, k * 0.1], [0.76, -0.08, k * 0.07], 0.06, c, { r1: 0.036, seg: 6, caps: true });
      F.ball(-0.26, 0, k * 0.11, 0.16, c, { ws: 8, hs: 5 });
      F.rod([-0.28, -0.04, k * 0.13], [-0.82, -0.12, k * 0.1], 0.085, c, { r1: 0.04, seg: 6, caps: true });
      F.ball(0.55, 0.21, k * 0.105, 0.022, CITY.ink, { ws: 5, hs: 3 });
    }
  });
}
/** Aufrechter Igel (Blick nach +z), etwa 0,62 m hoch, der Rücken voller Stacheln. */
function igel(b) {
  const { F } = b;
  b.organisch(() => {
    F.ball(0, 0.27, 0, 0.21, grau(170), { ws: 9, hs: 6, sy: 1.25 });
    F.ball(0, 0.5, 0.08, 0.13, grau(200), { ws: 8, hs: 5 });
    F.rod([0, 0.49, 0.14], [0, 0.46, 0.3], 0.075, grau(200), { r1: 0.02, seg: 6 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.09, 0.03, 0.1, 0.075, grau(180), { ws: 6, hs: 3, sy: 0.6, sz: 1.4 });
      F.rod([k * 0.15, 0.36, 0.1], [k * 0.08, 0.3, 0.25], 0.045, grau(190), { seg: 5, caps: true });
      F.ball(k * 0.065, 0.54, 0.185, 0.02, CITY.ink, { ws: 5, hs: 3 });
    }
    const n = b.lod ? 12 : 44;
    for (let i = 0; i < n; i++) {
      const h = (i + 0.5) / n;
      const a = PI + ((i * 0.618) % 1 - 0.5) * 3.5;
      const r = 0.2 * Math.sqrt(Math.max(0.12, 1 - (2 * h - 1) ** 2 * 0.8));
      F.rod([sin(a) * r * 0.9, 0.06 + h * 0.56, cos(a) * r * 0.9], [sin(a) * (r + 0.13), 0.12 + h * 0.62, cos(a) * (r + 0.13)], 0.035, grau(130), { r1: 0.004, seg: 4 });
    }
  });
}

// Has’-und-Igel-Brunnen: Block aus rotem Granit, darauf der Acker aus Bronze. Der Hase springt, an beiden Enden wartet ein Igel.
function buxtehude(b, pass, rnd) {
  const { F } = b;
  const wy = 0.17;
  // Das Wasser läuft in einer flachen Mulde im dunklen Pflaster
  F.lathe(0, 0, 0.62, [[2.05, 0.09], [2.0, 0.2], [1.82, 0.23], [1.7, 0.13], [0.02, 0.12]], STONE, { seg: b.lod ? 20 : 44, sz: 0.88, k: 0.8 });
  b.W.pool(0, wy, 0.62, 1.74, SURF, { sz: 0.88, hit: 1, seg: b.lod ? 20 : 44 });
  const z0 = -0.95;
  roh(b, () => {
    F.frust(0, 0.09, z0, 2.5, 0.88, 2.66, 0.98, 1.12, DECKE.tuffplatte, { k: 0.86 });
    if (!b.lod) for (let i = 0; i < 40; i++) F.ball(-1.2 + ((i * 0.7549) % 1) * 2.4, 0.25 + ((i * 0.5698) % 1) * 0.85, z0 + 0.462, 0.028, i % 3 ? PAL.walnut : PAL.wall[2], { ws: 4, hs: 2, sz: 0.5 });
  });
  erz(b, 'dunkel', () => {
    // Ackerfurchen: oben Wellen, vorn und hinten Falten
    const m = b.lod ? 12 : 36;
    const linie = [];
    for (let i = 0; i <= m; i++) linie.push([1.36 - (2.72 * i) / m, 1.52 + 0.045 * cos((i / m) * TAU * 9)]);
    F.extrude([[-1.36, 1.21], [1.36, 1.21], ...linie], z0 - 0.5, z0 + 0.5, grau(165), { bottom: true });
    if (!b.lod) for (let i = 0; i < 18; i++) for (const k of [-1, 1]) F.rod([-1.28 + i * 0.15, 1.23, z0 + k * 0.5], [-1.24 + i * 0.15, 1.5, z0 + k * 0.5], 0.045, grau(150 + 25 * (i % 2)), { seg: 5 });
    // Grasbüschel, das den Hasen trägt
    for (let i = 0; i < (b.lod ? 5 : 11); i++) F.rod([-0.42 + i * (b.lod ? 0.2 : 0.08), 1.5, z0 + 0.1 * sin(i * 2)], [-0.24 + i * (b.lod ? 0.12 : 0.048), 1.98, z0], 0.05, grau(150), { r1: 0.02, seg: 4 });
  });
  // Hase und Igel sind blank, der Acker und das Gras unter ihnen dunkel: In einem Ton war es ein Kübel mit einem Busch
  erz(b, 'bronze', () => {
    b.xf([0, 2.04, z0], [0, PI, 0.12], 1.12, () => springhase(b));
    b.xf([-1.12, 1.54, z0], [0, PI / 2 - 0.2, 0], 0.98, () => igel(b));
    b.xf([1.4, 0.88, z0], [0, -PI / 2, 0], 1.45, () => igel(b));
  });
  for (const [x, z, h] of [[-0.95, 0.5, 0.42], [-0.3, 0.95, 0.5], [0.4, 0.55, 0.62], [1.05, 0.95, 0.45]]) quell(b, x, z, wy, h, rnd, 0.05);
  return [wy, 2.6, true];
}

// Merkurbrunnen: flache Steinschale wie ein Boot. Aus ihr steigt ein Bronzering, auf dem der Götterbote waagerecht fliegt.
function bielefeld(b, pass, rnd) {
  const { F } = b;
  const o = { seg: b.lod ? 20 : 48, sz: 0.5 };
  const wy = 0.98;
  F.lathe(0, 0, 0, [[1.95, 0.09], [1.95, 0.24], [1.72, 0.28], [2.5, 0.5], [3.3, 0.76], [3.75, 1.04], [3.78, 1.12], [3.5, 1.12], [3.3, 0.9], [0.02, 0.8]], STONE, { ...o, top: false, ks: [0.72, 0.8, 0.7, 0.76, 0.86, 0.97, 1.03, 1.05, 0.85, 0.75] });
  b.W.pool(0, wy, 0, 3.4, SURF, { ...o, hit: 1.6 });
  erz(b, 'dunkel', () => {
    // Ring: oben geschlossen, unten offen, als flaches Band
    b.xf([0, 1.72, 0], [-PI / 2, 0, 0], [1, 1.5, 1], () => F.torus(0, 0, 0, 0.72, 0.062, grau(170), { seg: 26, tube: 6, a0: -2.55, a1: 2.55 }));
    for (const k of [-1, 1]) F.rod([k * 0.4, 1.12, 0], [k * 0.4, 0.78, 0], 0.07, grau(165), { seg: 6 });
    F.cyl(0, 2.42, 0, 0.11, 0.09, 0.14, grau(165), { seg: 8 });
  });
  // Die Figur liegt in der Luft: Kopf rechts, die Beine gestreckt nach links
  mensch(b, [-0.86, 2.56, 0.02], [0, 0, -1.36], 2.05, 'dunkel', {
    pose: { ar: [0.78, 0.45, 0.42], al: [-0.35, 0.8, 0.45], fr: [0.07, ANKLE, 0.02], fl: [-0.09, ANKLE, -0.1] },
  }, (bb, P) => {
    // ein schmales Tuch weht über die Hüfte
    bb.F.rod([-0.2, 0.62, -0.08], [-0.36, 0.3, -0.22], 0.05, grau(200), { r1: 0.09, seg: 6 });
    bb.F.rod([-0.36, 0.3, -0.22], [-0.3, -0.02, -0.3], 0.09, grau(200), { r1: 0.02, seg: 6 });
    if (P.s) bb.F.rod([0.2, 0.62, -0.08], [-0.2, 0.62, -0.08], 0.06, grau(200), { seg: 6 });
  });
  for (let i = 0; i < 12; i++) quell(b, -1.55 + i * 0.28, (i % 2 ? 0.42 : -0.38) + (i % 3) * 0.05, wy, 0.3 + 0.07 * (i % 3), rnd, 0.055);
  return [wy, 3.3];
}

// Schneckenbrunnen in Buchschlag: blaues und grünes Mosaik, drei Becken in Stufen, auf dem Pfeiler die Schnecke aus Edelstahl.
function dreieich(b) {
  const { F } = b;
  const [flieder, blau, hell, gruen] = [CITY.cloth[8], CITY.cloth[1], PAL.wall[3], CITY.cloth[6]];
  const sz = 0.86;
  const wy = 0.46;
  const n = b.lod ? 24 : 84;
  const welle = (i, j, p = 0) => j + 0.8 * sin((i / n) * TAU * 1.5 + p);
  roh(b, () => {
    mosaik(b, 0, 0, 3.8, 0.09, 0.62, b.lod ? 2 : 6, n, (i, j) => {
      const w = welle(i, b.lod ? j * 3 : j);
      return (i * 7 + j * 3) % 11 === 0 ? hell : w > 3.2 ? (i < n * 0.55 ? gruen : flieder) : w > 1.4 ? (i % 5 ? flieder : hell) : blau;
    }, sz);
    F.lathe(0, 0, 0, [[3.8, 0.62], [3.46, 0.62], [3.44, 0.2], [0.02, 0.19]], [flieder, blau, PAL.petrol], { seg: n, facet: true, sz, top: false, ks: [1.05, 1.1, 0.9, 1.3] });
    b.W.pool(0, wy, 0, 3.45, SURF, { sz, seg: n, hit: 2.6 });
    const stufe = (x, z, r, y, col, m) => {
      const s2 = b.lod ? 16 : 40;
      mosaik(b, x, z, r, 0.2, y, b.lod ? 1 : m, s2, (i, j) => ((i * 5 + j) % 7 === 0 ? hell : (i + j) % 5 ? col : flieder), 0.9);
      F.lathe(x, 0, z, [[r, y], [r - 0.2, y], [r - 0.22, y - 0.28], [0.02, y - 0.29]], [col, blau, PAL.petrol], { seg: s2, facet: true, sz: 0.9, top: false, ks: [1.08, 1.1, 0.9, 1.35] });
      b.W.pool(x, y - 0.09, z, r - 0.21, SURF, { sz: 0.9, seg: s2, hit: r * 0.6, c: [x, z] });
    };
    stufe(1.05, -0.6, 2.0, 0.84, blau, 5);
    stufe(1.85, -1.2, 0.9, 1.14, hell, 6);
    // der Pfeiler mit seinen Wellenlinien
    const [px, pz, m] = [-0.45, -0.55, b.lod ? 14 : 40];
    mosaik(b, px, pz, 0.92, 0.2, 1.72, b.lod ? 4 : 12, m, (i, j) => {
      const w = (b.lod ? j * 3 : j) + 1.1 * sin((i / m) * TAU * 2);
      return (i * 3 + j * 5) % 13 === 0 ? hell : w > 9 ? gruen : w > 6.6 ? hell : w > 4 ? flieder : w > 2 ? blau : gruen;
    });
    F.lathe(px, 0, pz, [[0.92, 1.72], [0.4, 1.74]], gruen, { seg: m, facet: true, top: false, k: 1.1 });
    mosaik(b, px, pz, 0.4, 1.73, 2.08, b.lod ? 1 : 3, 16, (i, j) => ((i + j) % 2 ? hell : flieder));
    F.disc(px, 2.08, pz, 0.4, PAL.steel, { up: true, seg: 16 });
    // Schnecke: ein langes, schräg stehendes Blatt, in der Mitte rollt sich das Gehäuse ein
    b.xf([px, 2.5, pz], [0, 0.2, 0.27], 1, () => {
      F.extrude([[-2.75, -0.02], [-1.6, -0.17], [-0.3, -0.24], [0.5, -0.16], [1.6, -0.09], [2.65, 0.1], [1.6, 0.14], [0.6, 0.2], [-0.3, 0.16], [-1.6, 0.03]], -0.11, 0.11, PAL.steel);
      for (const [r, x, y, d] of [[0.56, 0, 0.06, 0.15], [0.38, 0.12, 0.1, 0.12], [0.2, 0.2, 0.12, 0.09]]) b.xf([x, y, 0], [-PI / 2, 0, 0], [1, 1.7, 1], () => F.torus(0, 0, 0, r, d, PAL.steel, { seg: b.lod ? 10 : 20, tube: 6, a0: 0.3, a1: 5.1, k: 1.02 + d }));
      F.cyl(0, -0.5, 0, 0.13, 0.13, 0.32, PAL.steel, { seg: 10 });
    });
  });
  // Das Wasser läuft von Becken zu Becken
  for (let i = 0; i < (b.lod ? 4 : 9); i++) {
    const a = 0.05 + i * (b.lod ? 0.2 : 0.09);
    faden(b, [1.05 + sin(a) * 1.97, 0.86, -0.6 + cos(a) * 1.77], [sin(a) * 0.35, 0.04, cos(a) * 0.35], wy, 0.06);
  }
  for (let i = 0; i < (b.lod ? 3 : 6); i++) {
    const a = -0.85 + i * (b.lod ? 0.3 : 0.14);
    faden(b, [1.85 + sin(a) * 0.88, 1.16, -1.2 + cos(a) * 0.79], [sin(a) * 0.3, 0.04, cos(a) * 0.3], 0.75, 0.05);
  }
  return [wy, 3.5];
}

// Siegfriedbrunnen: sieben Bögen tragen ein ausladendes Becken, sieben Rippen steigen zum Türmchen mit Siegfried auf.
function worms(b) {
  const { F } = b;
  const N = 7;
  const wy = 0.36;
  wanne(b, 3.28, 0.09, wy, { n: N, t: 0.34 });
  F.lathe(0, 0, 0, [[0.95, 0.15], [0.95, 0.3], [0.7, 0.36], [0.7, 1.5]], STONE, { ...eckig(N), k: 0.8 });
  const R = 2.2;
  seiten(b, N, R, (i, w) => {
    const m = w / 2;
    const r = 0.66;
    const p = [[m, 1.5], [-m, 1.5], [-m, 0.12], [-r, 0.12], [-r, 0.62]];
    for (let j = 1; j < 8; j++) p.push([-r * cos(j * PI / 8), 0.62 + r * 1.02 * sin(j * PI / 8)]);
    p.push([r, 0.62], [r, 0.12], [m, 0.12]);
    F.extrude(p, -0.34, 0, STONE);
  });
  ecken(b, N, R, () => F.box(0, 0.12, -0.08, 0.34, 0.24, 0.3, STONE, { k: 0.92 }));
  // das obere Becken kragt weit aus
  const oben = 1.78;
  F.lathe(0, 0, 0, [[2.1, 1.42], [2.38, 1.54], [2.55, 1.64], [2.62, 1.76], [2.6, 1.9], [2.34, 1.92], [2.26, 1.62], [0.02, 1.6]], STONE, { ...eckig(N), bottom: true, top: false, ks: [0.72, 0.8, 0.92, 1, 1.05, 1.02, 0.8, 0.75] });
  b.W.pool(0, oben, 0, 2.3, SURF, { seg: N, a0: PI / N, hit: 1.5 });
  seiten(b, N, 2.6, (i, w) => {
    for (const k of [-1, 1]) {
      F.rod([k * w * 0.22, 1.71, -0.08], [k * w * 0.22, 1.69, 0.16], 0.028, IRON, { seg: 6, caps: true });
      faden(b, [k * w * 0.22, 1.69, 0.18], [0, -0.05, 0.12], wy, 0.026);
    }
  });
  // sieben Rippen, abwechselnd glatt und mit Treppenstufen
  for (let i = 0; i < N; i++) speiche(b, PI / N + (i * TAU) / N, () => {
    const p = [];
    const m = b.lod ? 4 : 9;
    for (let j = 0; j <= m; j++) p.push([0.55 + 1.86 * sin((j / m) * PI / 2), 1.88 + 0.98 * cos((j / m) * PI / 2)]);
    const q = p.map(([x, y]) => [0.48 + (x - 0.55) * 0.84, y - 0.2 - 0.02 * x]).reverse();
    F.extrude([...q, ...p].reverse(), -0.17, 0.17, STONE);
    if (i % 2 === 0 && !b.lod) for (let j = 1; j < m; j++) F.box((p[j][0] + p[j + 1 > m ? m : j + 1][0]) / 2 - 0.06, p[j + 1 > m ? m : j + 1][1] - 0.02, 0, 0.2, 0.15, 0.24, STONE, { k: 1.06 });
  });
  // Türmchen: Trommel, offene Laterne, steiler Helm
  F.lathe(0, 0, 0, [[0.62, 1.62], [0.66, 2.5], [0.84, 2.62], [0.84, 2.78], [0.7, 2.84]], STONE, { ...eckig(N), ks: [0.7, 0.85, 1, 1, 1.05] });
  F.cyl(0, 2.8, 0, 0.3, 0.3, 0.62, STONE, { seg: 7, k: 0.6 });
  ecken(b, N, 0.6, () => F.lathe(0, 0, 0, [[0.11, 2.83], [0.08, 2.9], [0.08, 3.22], [0.12, 3.32]], STONE, { seg: 8 }));
  F.lathe(0, 0, 0, [[0.6, 3.3], [0.74, 3.38], [0.74, 3.52], [0.6, 3.58], [0.3, 4.55], [0.36, 4.6], [0.36, 4.68]], STONE, { ...eckig(N), bottom: true, ks: [0.7, 0.95, 1, 0.94, 1.04, 1, 1.06] });
  roh(b, () => F.ball(0.08, 4.74, 0.12, 0.26, PAL.concrete, { ws: 8, hs: 4, sy: 0.6, sx: 1.2 }));
  figureAt(b, 0, 4.7, 0, 0, 1.45);
  return [wy, 6.2];
}

/** Schaf aus Bronze, Blick nach +z, 0,7 m hoch. */
function schaf(b) {
  const { F } = b;
  b.organisch(() => {
    F.ball(0, 0.43, -0.03, 0.22, grau(190), { ws: 8, hs: 5, sz: 1.5 });
    if (!b.lod) for (let i = 0; i < 6; i++) F.ball(0.15 * sin(i * 2.4), 0.5 + 0.09 * cos(i * 1.7), -0.32 + i * 0.1, 0.13, grau(180 + 30 * (i % 2)), { ws: 6, hs: 3 });
    F.rod([0, 0.5, 0.22], [0, 0.66, 0.36], 0.12, grau(185), { r1: 0.09, seg: 7 });
    F.ball(0, 0.67, 0.43, 0.095, grau(150), { ws: 7, hs: 4, sz: 1.5 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.12, 0.71, 0.35, 0.05, grau(150), { ws: 6, hs: 3, sx: 1.6, sy: 0.6 });
      for (const j of [-1, 1]) F.rod([k * 0.11, 0.34, j * 0.2], [k * 0.11, 0, j * 0.2], 0.05, grau(150), { r1: 0.04, seg: 5 });
    }
  });
}

// Hämmelsmarsch: im flachen Sechseck aus rotem Granit drängt sich die ganze Kapelle auf einem Sockel, unten laufen die Schafe.
function luxemburg(b) {
  const { F } = b;
  const wy = 0.5;
  wanne(b, 3.7, 0.09, wy, { n: 6, t: 0.42 });
  F.lathe(0, 0, 0, [[1.62, 0.2], [1.62, 0.52], [1.8, 0.6], [1.8, 0.76]], STONE, { ...eckig(6), ks: [0.7, 0.85, 1, 1.06] });
  const y0 = 0.76;
  erz(b, 'dunkel', () => {
    // die Mäntel der Musikanten fließen bis zum Boden ineinander
    for (const [x, z, h] of [[0.02, 0.36, 1.32], [-0.42, 0.02, 1.34], [0.44, 0, 1.4], [0, -0.4, 1.5]]) F.lathe(x * 1.05, y0, z * 1.05, [[0.56, 0], [0.5, 0.35], [0.4, 0.8], [0.27, h]], grau(165), { seg: b.lod ? 6 : 9, facet: true, a0: x * 4 + z, a1: x * 4 + z + TAU, ks: [0.72, 0.9, 1, 1.05] });
    kreis(5, 1.3, (x, z, a, i) => b.at(x, y0, z, a + (i % 2 ? 1.75 : -1.35), () => schaf(b)), 0.5);
  });
  const y1 = y0 + 0.6;
  // vorn der Mann mit dem Akkordeon: Wil Lofy selbst
  figur(b, 'akkordeon', 0.02, y1, 0.36, 0, 1.6, 'dunkel');
  figureAt(b, -0.42, y1 + 0.02, 0.02, -1.45, 1.52);
  const huts = (bb, c, r) => bb.F.lathe(c[0], c[1] + r * 0.35, c[2], [[r * 1.45, 0], [r * 1.05, r * 0.12], [r * 0.95, r * 0.75], [r * 0.3, r * 0.95]], grau(130), { seg: 10, bottom: true });
  // die große Trommel
  mensch(b, [0.44, y1, 0], 1.35, 1.55, 'dunkel', { hat: huts, pose: { ar: [0.7, -0.25, 0.65], al: [-0.7, -0.25, 0.65] } }, (bb) => {
    bb.F.rod([0, 0.98, 0.3], [0, 0.98, 0.62], 0.46, grau(200), { seg: b.lod ? 10 : 22, caps: true });
    for (const z of [0.31, 0.61]) bb.xf([0, 0.98, z], [PI / 2, 0, 0], 1, () => bb.F.torus(0, 0, 0, 0.46, 0.03, grau(130), { seg: b.lod ? 10 : 22, tube: 4 }));
  });
  // hinten die Tuba, ihr Trichter ragt über alle hinaus
  mensch(b, [0, y1 + 0.12, -0.38], PI, 1.6, 'dunkel', { hat: huts, pose: { ar: [-0.3, -0.1, 0.9], al: [0.2, 0.2, 0.95] } }, (bb) => {
    bb.F.rod([0, 1.02, 0.3], [0.42, 1.28, 0.1], 0.07, grau(180), { r1: 0.11, seg: 8, caps: true });
    bb.F.rod([0.42, 1.28, 0.1], [0.3, 1.86, -0.22], 0.11, grau(180), { r1: 0.17, seg: 8 });
    bb.F.rod([0.3, 1.86, -0.22], [0.24, 2.12, -0.34], 0.17, grau(185), { r1: 0.46, seg: b.lod ? 9 : 18, caps: 'end' });
    bb.F.rod([0.238, 2.128, -0.344], [0.236, 2.136, -0.348], 0.38, grau(60), { seg: b.lod ? 9 : 18, caps: 'end' });
  });
  // unter dem Regenschirm kichern zwei Kinder
  b.at(sin(0.95) * 1.12, 0, cos(0.95) * 1.12, 0.95, () => {
    for (const k of [-1, 1]) mensch(b, [k * 0.17, y0 + 0.5, 0], -k * 0.25, 0.82, 'dunkel', { pose: 'sit', dress: k > 0, hair: { style: k > 0 ? 'bob' : 'short', col: HAAR } });
    erz(b, 'dunkel', () => {
      F.cyl(0, y0, -0.02, 0.32, 0.3, 0.72, grau(120), { seg: 8 });
      F.rod([0, y0 + 0.6, 0.02], [0, y0 + 1.72, -0.08], 0.024, grau(150), { seg: 5 });
      F.lathe(0, y0 + 1.36, -0.05, [[0.66, 0], [0.56, 0.14], [0.32, 0.27], [0.02, 0.34]], grau(195), { seg: 8, facet: true, bottom: true, ks: [0.8, 0.9, 1, 1.05] });
    });
  });
  // Wasser aus dem Trichter des Bläsers, dazu zwei Strahlen am Sockel
  const p = [-0.42 + sin(-1.45) * 1.0 + cos(-1.45) * 0.2, y1 + 1.31, 0.02 + cos(-1.45) * 1.0 - sin(-1.45) * 0.2];
  bogen(b, [p[0] - 0.03, p[1], p[2]], [-0.75, 0.1, 0.1], wy, 0.04);
  for (const a of [0.52, 4.71]) spout(b, a, 1.5, 0.66, wy, { len: 0.2, v: 0.95, vy: 0.9, pipe: 0.03 });
  return [wy, 4.2];
}

// Studzienka Żaka: niedriges Vieleck, auf schlankem Schaft eine flache Schale. Darüber hockt der Bursche auf Kugel und Schlingen.
function krakau(b) {
  const { F } = b;
  F.lathe(0, 0, 0, [[2.75, 0.09], [2.72, 0.2], [0.02, 0.21]], STONE, { seg: b.lod ? 20 : 44, k: 0.82 });
  const wy = 0.72;
  const N = 12;
  wanne(b, 2.05, 0.18, wy, { n: N, t: 0.26 });
  if (!b.lod) seiten(b, N, 2.05, (i, w) => { for (const k of [-1.5, -0.5, 0.5, 1.5]) F.box(k * w * 0.21, 0.32, 0.005, w * 0.12, 0.28, 0.035, STONE, { k: 0.93, bottom: true }); });
  F.lathe(0, 0, 0, [[0.38, 0.3], [0.32, 0.6], [0.22, 1.9], [0.3, 2.04]], STONE, { seg: 12, ks: [0.8, 0.9, 1, 1] });
  const oben = teller(b, 1.98, 0.78, 0.2);
  erz(b, 'dunkel', () => {
    F.cyl(0, oben - 0.1, 0, 0.13, 0.1, 0.16, grau(150), { seg: 9 });
    F.ball(0, oben + 0.2, 0, 0.2, grau(170), { ws: 12, hs: 8 });
    // zwei verschlungene Bänder
    for (const k of [-1, 1]) {
      const pt = [];
      const n = b.lod ? 6 : 14;
      for (let i = 0; i <= n; i++) pt.push([k * 0.15 * sin((i / n) * TAU), oben + 0.36 + (i / n) * 0.7, k * 0.07 * cos((i / n) * TAU)]);
      for (let i = 0; i < n; i++) F.rod(pt[i], pt[i + 1], 0.045, grau(165), { seg: 6 });
    }
    F.lathe(0, oben + 1.02, 0, [[0.08, 0], [0.2, 0.08], [0.2, 0.15]], grau(160), { seg: 10, bottom: true });
  });
  // Der Bursche kauert mit verschränkten Armen, um den Kopf ein gewickeltes Tuch
  mensch(b, [0, oben + 1.1, -0.06], 0.25, 1.5, 'dunkel', {
    hair: { style: 'bob', col: HAAR },
    pose: { ar: [-0.72, -0.12, 0.66], al: [0.72, -0.3, 0.62], fr: [0.1, 0.32, 0.26], fl: [-0.07, ANKLE, 0.06], dip: 0.06 },
    hat: (bb, c, r) => {
      bb.xf([c[0], c[1] + r * 0.5, c[2]], [-0.25, 0, 0], 1, () => bb.F.torus(0, 0, 0, r * 0.88, r * 0.27, grau(210), { seg: 14, tube: 6 }));
      bb.F.ball(c[0], c[1] + r * 0.55, c[2] - r * 0.1, r * 0.86, grau(190), { ws: 10, hs: 4, lat: [0, PI / 2] });
    },
  }, (bb) => {
    // das angezogene Bein ruht auf einem Block
    bb.F.frust(0.1, 0, 0.24, 0.24, 0.2, 0.2, 0.26, 0.26, grau(140), { bottom: true });
  });
  kreis(4, 0.76, (x, z, a) => bogen(b, [x, oben + 0.02, z], [sin(a) * 0.34, 0.08, cos(a) * 0.34], wy, 0.028), PI / 4);
  return [wy, 5.0];
}

/** Becken mit eigener Außenlinie prof = [[r, y], …] bis zum Rand, Randbreite t. o: n Ecken (0: rund), sz, z, ks. Gibt den Wasserradius zurück. */
function kessel(b, prof, t, wy, o = {}) {
  const { n = 0, sz = 1, z = 0, ks } = o;
  const [r, y] = prof[prof.length - 1];
  const ri = r - t / (n ? cos(PI / n) : 1);
  const form = n ? eckig(n) : { seg: b.lod ? 20 : 48 };
  const licht = ks ?? prof.map((_, i) => 0.78 + (0.24 * i) / (prof.length - 1));
  b.F.lathe(0, 0, z, [...prof, [ri, y], [ri - 0.02, Math.max(0.13, wy - 0.34)], [0.02, Math.max(0.12, wy - 0.35)]], STONE, { ...form, sz, top: false, ks: [...licht, 1.05, 0.84, 0.72] });
  b.W.pool(0, wy, z, ri - 0.01, SURF, { sz, seg: form.seg, a0: n ? PI / n : 0, hit: r * 0.6, rings: 0.8 });
  return ri;
}
/** Rohr oder Maske mit Rohr an einer Wand im Abstand r: runde Scheibe, Löwengesicht, kurzes Rohr, dünner Strahl. */
function medaillon(b, a, r, y, s, wy, v, mat = 'dunkel') {
  erz(b, mat, () => b.at(sin(a) * r, 0, cos(a) * r, a, () => {
    b.F.rod([0, y, -0.03], [0, y, 0.04], 0.26 * s, grau(150), { seg: b.lod ? 8 : 16, caps: 'end' });
    maske(b, 0, y, 0.06, s, grau(200), grau(165));
  }));
  spout(b, a, r + 0.14 * s, y - 0.05 * s, wy, { len: 0.16, v, pipe: 0.028, vy: 0.05 });
}
/** Pferd, Kopf nach +x, die Hinterhufe im Ursprung, im Stehen 1,25 m hoch. steig: so weit bäumt es sich auf (rad). auf(b): Reiter im Rahmen des Rückens. */
function ross(b, steig = 0, auf = undefined, c = grau(175)) {
  const { F } = b;
  const h = 0.66;
  const seg = b.lod ? 5 : 8;
  const o = { ws: b.lod ? 6 : 9, hs: b.lod ? 3 : 5 };
  const glied = (p, q, w, r0, r1, r2) => {
    F.rod(p, q, r0, c, { r1, seg: 6 });
    F.rod(q, w, r1, c, { r1: r2, seg: 6, caps: true });
  };
  const w = [cos(steig), sin(steig)];
  b.organisch(() => {
    for (const k of [-1, 1]) glied([0.02, h - 0.06, k * 0.1], [-0.1 - 0.06 * steig, h * 0.46, k * 0.12], [-0.02 + (k > 0 ? 0.05 : 0), 0.02, k * 0.12], 0.1, 0.055, 0.045);
    b.xf([0, h, 0], [0, 0, steig], 1, () => {
      F.ball(0, 0, 0, 0.2, c, o);
      F.rod([0, 0, 0], [0.56, 0.02, 0], 0.18, c, { r1: 0.185, seg });
      F.ball(0.56, 0.02, 0, 0.195, c, o);
      F.rod([0.58, 0.06, 0], [0.8, 0.44, 0], 0.15, c, { r1: 0.095, seg });
      F.ball(0.81, 0.47, 0, 0.105, c, o);
      F.rod([0.82, 0.47, 0], [1.05, 0.33, 0], 0.095, c, { r1: 0.06, seg, caps: true });
      F.rod([0.53, 0.2, 0], [0.76, 0.58, 0], 0.075, grau(140), { r1: 0.05, seg: 5, caps: true });
      F.rod([-0.17, 0.08, 0], [-0.34, -0.02, 0], 0.05, grau(140), { r1: 0.075, seg: 5 });
      F.rod([-0.34, -0.02, 0], [-0.4, -0.44, 0], 0.075, grau(140), { r1: 0.02, seg: 5 });
      for (const k of [-1, 1]) {
        F.rod([0.8, 0.54, k * 0.05], [0.8, 0.67, k * 0.06], 0.03, c, { r1: 0.006, seg: 4 });
        if (steig < 0.2) glied([0.56, -0.08, k * 0.1], [0.58, -0.34, k * 0.11], [0.56, -h + 0.02, k * 0.11], 0.085, 0.05, 0.042);
        else glied([0.6, -0.04, k * 0.1], [0.86, 0.02 + 0.08 * k, k * 0.12], [0.9, -0.27 + 0.08 * k, k * 0.12], 0.085, 0.05, 0.04);
        if (!b.lod) F.ball(0.86, 0.5, k * 0.088, 0.02, CITY.ink, { ws: 5, hs: 3 });
      }
    });
  });
  if (auf) b.xf([w[0] * 0.26 - w[1] * 0.12, h + w[1] * 0.26 + w[0] * 0.12, 0], [0, 0, steig * 0.45], 1, () => auf(b));
}
/** Stehender Löwe, Kopf nach +x, 0,95 m hoch. */
function stehloewe(b, c = grau(180)) {
  const { F } = b;
  const o = { ws: b.lod ? 6 : 10, hs: b.lod ? 3 : 5 };
  b.organisch(() => {
    F.rod([-0.36, 0.5, 0], [0.24, 0.54, 0], 0.16, c, { r1: 0.19, seg: 8 });
    F.ball(-0.36, 0.5, 0, 0.18, c, o);
    F.ball(0.3, 0.68, 0, 0.26, grau(140), o);
    F.ball(0.44, 0.7, 0, 0.17, c, o);
    F.ball(0.59, 0.65, 0, 0.085, c, { ws: 7, hs: 4, sz: 1.2 });
    for (const k of [-1, 1]) {
      F.rod([0.24, 0.5, k * 0.12], [0.3, 0.05, k * 0.13], 0.085, c, { r1: 0.06, seg: 6 });
      F.ball(0.34, 0.05, k * 0.13, 0.08, c, { ws: 6, hs: 3, sx: 1.4, sy: 0.7 });
      F.rod([-0.38, 0.46, k * 0.12], [-0.48, 0.05, k * 0.13], 0.1, c, { r1: 0.055, seg: 6 });
      F.ball(-0.43, 0.05, k * 0.13, 0.08, c, { ws: 6, hs: 3, sx: 1.4, sy: 0.7 });
      F.ball(0.33, 0.9, k * 0.13, 0.06, c, { ws: 6, hs: 3 });
      F.ball(0.57, 0.76, k * 0.08, 0.022, CITY.ink, { ws: 5, hs: 3 });
    }
    F.rod([-0.52, 0.54, 0], [-0.78, 0.4, 0], 0.035, c, { seg: 5 });
    F.rod([-0.78, 0.4, 0], [-0.9, 0.62, 0], 0.035, c, { seg: 5 });
    F.ball(-0.91, 0.68, 0, 0.07, grau(140), { ws: 6, hs: 4 });
  });
}

// Großherzog-Ludwig-Brunnen: achteckiges Becken mit hellen Feldern, ein mächtiger Sockel mit Löwenmasken, darauf der Großherzog.
function karlsruhe(b) {
  const { F } = b;
  const y = stufen(b, 8, [4.05, 3.8], 0.12);
  const wy = 0.98;
  wanne(b, 3.4, y, wy, { n: 8, t: 0.32 });
  seiten(b, 8, 3.42, (i, w) => F.box(0, y + 0.17, -0.01, w * 0.74, 0.36, 0.06, STONE, { k: 1.14, bottom: true }));
  // unterer Sockel, nach oben schmaler, an jeder Seite ein Medaillon mit Rohr
  F.box(0, 0.4, 0, 2.1, 0.75, 2.1, STONE, { k: 0.84 });
  F.frust(0, 1.15, 0, 1.92, 1.92, 1.5, 1.5, 1.45, STONE);
  F.box(0, 2.6, 0, 1.72, 0.12, 1.72, STONE, { k: 0.95, bottom: true });
  F.box(0, 2.72, 0, 1.86, 0.12, 1.86, STONE, { bottom: true });
  kreis(4, 1, (x, z, a) => medaillon(b, a, 0.86, 1.98, 1.15, wy, 0.85));
  // oberer Sockel mit der Tafel
  F.frust(0, 2.84, 0, 1.3, 1.3, 1.16, 1.16, 0.22, STONE, { k: 0.9 });
  F.frust(0, 3.06, 0, 1.08, 1.08, 0.98, 0.98, 1.0, STONE);
  F.box(0, 4.06, 0, 1.14, 0.09, 1.14, STONE, { k: 0.94, bottom: true });
  F.box(0, 4.15, 0, 1.26, 0.1, 1.26, STONE, { bottom: true });
  F.box(0, 3.3, 0.51, 0.62, 0.52, 0.06, STONE, { k: 1.16, bottom: true });
  figureAt(b, 0, 4.25, 0, 0, 1.95);
  return [wy, 6.2];
}

// Martinsbrunnen am Markt: achteckiges Becken, ein hoher runder Schaft, aus den Masken am Knauf fallen dünne Bögen. Oben bäumt sich das Pferd.
function cochem(b) {
  const { F } = b;
  const wy = 0.8;
  kessel(b, [[2.95, 0.09], [2.95, 0.2], [2.72, 0.27], [2.86, 0.44], [2.94, 0.6], [2.86, 0.74], [3.02, 0.8], [3.02, 0.9]], 0.3, wy, { n: 8, ks: [0.72, 0.86, 0.72, 0.84, 0.95, 0.88, 1, 1.06] });
  F.lathe(0, 0, 0, [[0.72, 0.4], [0.72, 0.98], [0.56, 1.08], [0.5, 1.2], [0.42, 2.7], [0.5, 2.76], [0.5, 2.84], [0.44, 2.9], [0.62, 3.2], [0.78, 3.34], [0.78, 3.46]], STONE, { seg: b.lod ? 12 : 24, bottom: true, ks: [0.74, 0.9, 1, 0.9, 1, 0.92, 1, 0.86, 0.96, 1, 1.06] });
  kreis(4, 0.5, (x, z, a) => {
    b.at(x, 0, z, a, () => maske(b, 0, 3.06, 0.06, 0.9, STONE));
    bogen(b, [sin(a) * 0.72, 3.03, cos(a) * 0.72], [sin(a) * 2.05, 0.35, cos(a) * 2.05], wy, 0.022);
  }, PI / 4);
  // Martin teilt den Mantel, der Bettler hockt unter den Vorderhufen
  erz(b, 'dunkel', () => {
    F.cyl(0, 3.46, 0, 0.7, 0.66, 0.09, grau(130), { seg: b.lod ? 10 : 20 });
    b.xf([-0.52, 3.54, 0], [0, 0, 0], 1.3, () => ross(b, 0.52, () => {
      mensch(b, [0, -0.52, 0], PI / 2, 1.42, 'dunkel', { pose: { sit: true, ar: [0.85, -0.3, -0.35], al: [-0.35, -0.35, 0.7] } }, (bb, P) => {
        // der weite Mantel fällt über den Rücken des Pferdes
        bb.F.lathe(0, P.neckY - 0.72, -0.02, [[0.44, 0], [0.33, 0.36], [0.16, 0.7]], grau(140), { seg: 10, a0: PI / 2 + 0.2, a1: PI * 1.5 - 0.2, top: false });
        bb.F.lathe(0, P.neckY - 0.72, -0.02, [[0.44, 0], [0.33, 0.36], [0.16, 0.7]], grau(120), { seg: 10, facet: true, a0: PI * 1.5 - 0.2, a1: PI / 2 + 0.2, top: false });
        const [x, y, z] = P.hands[0];
        bb.F.rod([x, y, z], [x + 0.34, y - 0.22, z - 0.14], 0.03, grau(210), { r1: 0.012, seg: 4 });
      });
    }));
  });
  mensch(b, [0.4, 3.55, 0.3], -0.9, 1.15, 'dunkel', { pose: { ar: [-0.2, 0.75, 0.6], al: [-0.4, 0.55, 0.7], fr: [0.12, ANKLE, 0.16], fl: [-0.12, ANKLE, -0.14], dip: 0.2 } });
  return [wy, 5.9];
}

// Simsonbrunnen: rundes, gerieftes Becken auf achteckiger Stufe. Auf dem Pfeiler bändigt Simson den Löwen, aus dessen Maul Wasser schießt.
function gera(b) {
  const { F } = b;
  const y = stufen(b, 8, [3.95], 0.14);
  const wy = 0.98;
  kessel(b, [[3.22, y], [3.22, y + 0.14], [3.06, y + 0.2], [3.06, y + 0.66], [3.26, y + 0.74], [3.26, y + 0.86]], 0.42, wy);
  if (!b.lod) kreis(56, 3.05, (x, z) => F.rod([x, y + 0.2, z], [x, y + 0.67, z], 0.075, STONE, { seg: 5 }));
  F.box(0, 0.6, 0, 1.5, 0.62, 1.5, STONE, { k: 0.86 });
  F.frust(0, 1.22, 0, 1.24, 1.24, 1.12, 1.12, 1.34, STONE);
  seiten(b, 4, 0.84, (i, w) => F.box(0, 1.42, 0, w * 0.7, 0.84, 0.05, STONE, { k: 1.08, bottom: true }));
  F.box(0, 2.56, 0, 1.3, 0.1, 1.3, STONE, { k: 0.94, bottom: true });
  F.box(0, 2.66, 0, 1.46, 0.12, 1.46, STONE, { bottom: true });
  erz(b, 'stein', () => F.ball(0, 2.78, 0, 0.62, grau(150), { ws: 9, hs: 4, sy: 0.42, lat: [0, PI / 2] }));
  // Simson steht hinter dem Löwen und greift ihm in die Mähne
  mensch(b, [-0.1, 2.96, -0.2], 0.25, 2.0, 'stein', {
    hair: { style: 'curly', col: HAAR }, pose: { ar: [0.5, -0.55, 0.65], al: [-0.2, -0.75, 0.6], fr: [0.2, ANKLE, 0.12], fl: [-0.15, ANKLE, -0.05] },
  }, (bb, P) => {
    bart(bb, P);
    bb.F.lathe(0, 0.3, 0, [[0.27, 0], [0.235, 0.26]], grau(140), { seg: 10, bottom: true });
    bb.F.rod([0.18, P.neckY - 0.02, 0.1], [-0.2, 0.56, 0.18], 0.06, grau(150), { seg: 5, caps: true });
  });
  erz(b, 'stein', () => b.at(0.1, 2.93, 0.27, -0.5, () => b.xf([0, 0, 0], [0, 0, 0.12], 1.05, () => stehloewe(b))));
  const a = -0.5;
  bogen(b, [0.1 + cos(a) * 0.68, 3.68, 0.27 - sin(a) * 0.68], [cos(a) * 1.7, 0.3, -sin(a) * 1.7], wy, 0.038);
  return [wy, 5.1];
}

// Vierröhrenbrunnen: schlichtes Achteck aus rotem Sandstein, ein hoher Pfeiler mit vier langen Röhren, obenauf sitzt der Löwe.
function langen(b) {
  const { F } = b;
  const wy = 0.86;
  kessel(b, [[3.12, 0.09], [3.12, 0.24], [3.0, 0.3], [3.0, 0.78], [3.12, 0.84], [3.12, 0.96]], 0.26, wy, { n: 8 });
  F.box(0, 0.45, 0, 1.24, 0.72, 1.24, STONE, { k: 0.86 });
  F.frust(0, 1.17, 0, 1.0, 1.0, 0.94, 0.94, 1.5, STONE);
  F.box(0, 2.67, 0, 1.1, 0.09, 1.1, STONE, { k: 0.93, bottom: true });
  F.box(0, 2.76, 0, 0.94, 0.62, 0.94, STONE);
  F.box(0, 3.38, 0, 1.08, 0.08, 1.08, STONE, { k: 0.94, bottom: true });
  F.box(0, 3.46, 0, 1.26, 0.12, 1.26, STONE, { bottom: true });
  // das Eisenband hält die Röhren
  roh(b, () => F.box(0, 1.62, 0, 1.04, 0.09, 1.04, IRON, { bottom: true }));
  kreis(4, 0.48, (x, z, a, i) => {
    spout(b, a, 0.52, 1.66, wy, { len: 1.2, v: 0.5, vy: 0, pipe: 0.036 });
    b.at(x, 0, z, a, () => {
      wappen(b, 0, 2.16, 0.0, 0.56, STONE);
      if (!b.lod) F.box(0, 2.94, -0.01, 0.6, 0.26, 0.04, STONE, { k: i % 2 ? 1.1 : 0.88, bottom: true });
    });
  });
  figureAt(b, 0, 3.58, 0, 0, 1.35);
  return [wy, 5.0];
}

/** Putto auf einem Schwan oder Fisch, der einen dünnen Strahl senkrecht nach oben schickt. Blick nach +z. */
function putto(b, i) {
  const { F } = b;
  erz(b, 'dunkel', () => {
    F.ball(0, -0.06, 0, 0.52, grau(105), { ws: 8, hs: 4, sy: 0.36, lat: [0, PI / 2] });
    b.organisch(() => {
      F.ball(0, 0.26, 0.05, 0.24, grau(180), { ws: 9, hs: 5, sz: 1.5 });
      if (i % 2) {
        F.rod([0, 0.3, 0.34], [0, 0.62, 0.46], 0.075, grau(185), { r1: 0.05, seg: 6 });
        F.rod([0, 0.62, 0.46], [0, 0.84, 0.36], 0.05, grau(185), { seg: 6 });
        F.ball(0, 0.88, 0.38, 0.075, grau(190), { ws: 7, hs: 4 });
        F.rod([0, 0.88, 0.42], [0, 0.96, 0.54], 0.035, grau(130), { r1: 0.02, seg: 5 });
      } else {
        F.ball(0, 0.36, 0.42, 0.18, grau(185), { ws: 8, hs: 5 });
        F.rod([0, 0.4, 0.5], [0, 0.6, 0.62], 0.1, grau(175), { r1: 0.06, seg: 7 });
        F.rod([0, 0.28, -0.3], [0, 0.62, -0.52], 0.12, grau(175), { r1: 0.04, seg: 6 });
        for (const k of [-1, 1]) F.rod([0, 0.6, -0.5], [k * 0.2, 0.78, -0.56], 0.06, grau(165), { r1: 0.015, seg: 5 });
      }
    });
  });
  mensch(b, [0, 0.12, -0.18], 0, 1.05, 'dunkel', { pose: { sit: true, ar: [0.5, 0.1, 0.86], al: [-0.6, 0.55, 0.58] }, hair: { style: 'curly', col: HAAR } });
}
// Arionbrunnen im Schlossgarten: weites rundes Becken mit niedrigem Rand, in der Mitte Arion auf dem Delfin, um ihn vier Putten mit eigenen Strahlen.
function schwetzingen(b, pass, rnd) {
  const { F } = b;
  const wy = 0.34;
  kessel(b, [[3.92, 0.09], [3.92, 0.3], [3.98, 0.34], [3.98, 0.44]], 0.42, wy);
  erz(b, 'dunkel', () => {
    for (const [x, z, r, h] of [[0, 0, 0.95, 0.9], [-0.5, 0.35, 0.6, 0.6], [0.55, 0.3, 0.55, 0.7], [0.1, -0.5, 0.7, 0.7]]) F.ball(x, 0.2, z, r, grau(105), { ws: 8, hs: 4, sy: h / r, lat: [0, PI / 2] });
  });
  delfin(b, 0.1, 0.92, 0.3, 0.9, 1.25);
  mensch(b, [-0.06, 1.02, 0.14], 0.45, 1.75, 'dunkel', { hair: { style: 'curly', col: HAAR }, pose: { sit: true, ar: [0.55, 0.1, 0.83], al: [-0.35, 0.3, 0.88] } }, (bb, P) => {
    // die Leier
    const [x, y, z] = P.hands[1];
    for (const k of [-1, 1]) {
      bb.F.rod([x + 0.02, y - 0.12, z + 0.04], [x + 0.02 + k * 0.15, y + 0.12, z + 0.04], 0.035, grau(215), { r1: 0.03, seg: 5, caps: true });
      bb.F.rod([x + 0.02 + k * 0.15, y + 0.12, z + 0.04], [x + 0.02 + k * 0.11, y + 0.42, z + 0.04], 0.03, grau(215), { r1: 0.02, seg: 5, caps: true });
    }
    bb.F.rod([x - 0.13, y + 0.36, z + 0.04], [x + 0.17, y + 0.36, z + 0.04], 0.022, grau(215), { seg: 5, caps: true });
    if (!b.lod) for (const k of [-1, 0, 1]) bb.F.rod([x + 0.02 + k * 0.05, y - 0.08, z + 0.04], [x + 0.02 + k * 0.05, y + 0.36, z + 0.04], 0.008, grau(230), { seg: 3 });
  });
  // der hohe Strahl steigt gleich hinter Arion auf
  F.cyl(0, 0.9, -0.42, 0.09, 0.06, 0.4, PAL.steel, { seg: 8 });
  fountainJet(b, 0, 1.3, -0.42, 4.6, wy, rnd, { r: 0.075, drops: b.lod ? 5 : 40, spread: 0.42 });
  kreis(4, 2.45, (x, z, a, i) => {
    b.at(x, wy, z, a, () => putto(b, i));
    const [y, d] = i % 2 ? [1.32, 0.56] : [0.98, 0.64];
    fountainJet(b, x + sin(a) * d, y, z + cos(a) * d, 1.5, wy, rnd, { r: 0.03, drops: b.lod ? 2 : 10, spread: 0.16 });
  }, PI / 4);
  return [wy, 5.9];
}

// Große Fontäne am Belvedere: ein ovaler Teich im Rasen mit Taglilien am Ufer. Aus einem kleinen Felsen steigt ein einziger hoher Strahl.
function weimar(b, pass, rnd) {
  const { F } = b;
  const o = { sz: 0.78, seg: b.lod ? 22 : 56 };
  const wy = 0.17;
  roh(b, () => {
    F.lathe(0, 0, 0, [[4.24, 0.09], [4.16, 0.2], [3.9, 0.27], [3.55, 0.27]], PAL.grass[0], { ...o, top: false, ks: [0.8, 0.95, 1, 1] });
    F.lathe(0, 0, 0, [[3.55, 0.27], [3.46, 0.29], [3.4, 0.27], [3.36, 0.12], [0.02, 0.11]], PAL.concrete, { ...o, top: false, ks: [0.9, 1, 0.95, 0.75, 0.7] });
    // Taglilien: Büschel aus langen Blättern am Ufer
    const n = b.lod ? 6 : 12;
    kreis(n, 3.78, (x, z, a, i) => {
      if (i % 4 === 3) return;
      const m = b.lod ? 4 : 11;
      for (let j = 0; j < m; j++) {
        const w = j * 2.4 + i;
        const q = 0.1 + 0.16 * ((j * 0.618) % 1);
        F.rod([x + sin(w) * 0.06, 0.24, z * 0.78 + cos(w) * 0.06], [x + sin(w) * (q + 0.06), 0.52 + 0.12 * (j % 3), z * 0.78 + cos(w) * (q + 0.06)], 0.035, j % 3 ? CITY.leaf : PAL.grass[1], { r1: 0.006, seg: 4 });
      }
    }, 0.4);
    // der kleine Felsen mit der Düse
    F.ball(0, 0.02, 0, 0.42, PAL.concrete, { ws: 9, hs: 4, sy: 0.95, lat: [0, PI / 2], k: 0.8 });
    F.ball(0.32, 0.02, -0.2, 0.36, PAL.concrete, { ws: 7, hs: 3, sy: 0.7, lat: [0, PI / 2], k: 0.72 });
    F.ball(-0.36, 0.02, -0.1, 0.28, PAL.concrete, { ws: 7, hs: 3, sy: 0.7, lat: [0, PI / 2], k: 0.76 });
    F.cyl(0, 0.36, 0, 0.09, 0.06, 0.28, IRON, { seg: 8 });
  });
  b.W.pool(0, wy, 0, 3.38, SURF, { ...o, hit: 1.2, rings: 0.8 });
  fountainJet(b, 0, 0.64, 0, 5.6, wy, rnd, { r: 0.1, drops: b.lod ? 8 : 70, spread: 0.75 });
  return [wy, 6.2];
}

/** Stehender Stier, Kopf nach +x, 1 m hoch. */
function stier(b, c = grau(180)) {
  const { F } = b;
  const o = { ws: b.lod ? 6 : 9, hs: b.lod ? 3 : 5 };
  b.organisch(() => {
    F.rod([-0.4, 0.6, 0], [0.3, 0.64, 0], 0.21, c, { r1: 0.25, seg: 8 });
    F.ball(-0.4, 0.6, 0, 0.22, c, o);
    F.ball(0.32, 0.68, 0, 0.27, c, o);
    F.rod([0.42, 0.74, 0], [0.68, 0.8, 0], 0.19, c, { r1: 0.14, seg: 7 });
    F.ball(0.7, 0.8, 0, 0.15, c, o);
    F.rod([0.72, 0.79, 0], [0.92, 0.66, 0], 0.13, c, { r1: 0.085, seg: 7, caps: true });
    for (const k of [-1, 1]) {
      F.rod([0.3, 0.5, k * 0.14], [0.32, 0.02, k * 0.14], 0.09, c, { r1: 0.055, seg: 6 });
      F.rod([-0.42, 0.5, k * 0.13], [-0.44, 0.02, k * 0.14], 0.1, c, { r1: 0.055, seg: 6 });
      F.rod([0.68, 0.9, k * 0.1], [0.72, 0.96, k * 0.27], 0.04, grau(225), { r1: 0.032, seg: 5 });
      F.rod([0.72, 0.96, k * 0.27], [0.78, 1.14, k * 0.29], 0.032, grau(225), { r1: 0.006, seg: 5 });
      F.ball(0.8, 0.84, k * 0.12, 0.022, CITY.ink, { ws: 5, hs: 3 });
    }
    F.rod([-0.6, 0.68, 0], [-0.68, 0.24, 0], 0.03, c, { seg: 4 });
  });
}
/** Felsen aus einigen Brocken um (x, z), r breit und h hoch. */
function fels(b, x, y, z, r, h, c = grau(150)) {
  for (const [dx, dz, s, t] of [[0, 0, 1, 1], [0.45, 0.3, 0.66, 0.72], [-0.5, 0.25, 0.62, 0.62], [0.1, -0.5, 0.66, 0.7]]) b.F.ball(x + dx * r, y, z + dz * r, r * s * 0.8, c, { ws: 7, hs: 4, sy: (h * t) / (r * s * 0.8), lat: [0, PI / 2] });
}
/** Wasser aus dem Maul: Punkt p, Richtung a (wie bei kreis), Weite v. */
const maul = (b, p, a, v, wy, r = 0.03) => bogen(b, p, [sin(a) * v, 0.15, cos(a) * v], wy, r);

// Fontaine du Soleil: im weiten Becken fünf Bronzegruppen, in der Mitte steigt Apollo aus einer hellen Trommel, um ihn ein Fächer aus Strahlen.
function nizza(b) {
  const { F } = b;
  const wy = 0.4;
  kessel(b, [[4.0, 0.09], [4.0, 0.42], [4.06, 0.46], [4.06, 0.54]], 0.34, wy);
  roh(b, () => F.lathe(0, 0, 0, [[1.4, 0.12], [1.4, 0.92], [1.5, 0.98], [1.5, 1.1], [1.24, 1.12], [1.22, 0.9], [0.02, 0.89]], CITY.sand, { seg: b.lod ? 16 : 40, bottom: true, ks: [0.76, 0.92, 0.95, 1.02, 1.05, 0.85, 0.8] }));
  b.W.pool(0, 1.02, 0, 1.23, SURF, { hit: 0.9, seg: b.lod ? 16 : 32 });
  F.lathe(0, 0, 0, [[0.7, 0.9], [0.7, 1.22], [0.5, 1.34], [0.46, 1.62], [0.58, 1.72], [0.58, 1.82]], STONE, { seg: 8, facet: true, ks: [0.8, 0.95, 1, 1, 1, 1.05] });
  figureAt(b, 0, 1.82, 0, 0, 2.9);
  // die Wasserstrahlen gehen als Fächer nach außen
  kreis(b.lod ? 8 : 20, 1.51, (x, z, a) => faden(b, [x, 1.13, z], [sin(a) * 0.9, 2.3, cos(a) * 0.9], wy, 0.026));
  const paar = (i) => {
    if (i === 0) {
      ross(b, 0.5);
      b.at(-0.1, 0, 0.34, 0, () => ross(b, 0.3));
    } else if (i === 1 || i === 4) b.at(-0.3, 0, 0, 0, () => stier(b));
    else if (i === 2) b.at(-0.3, 0, 0, 0, () => ross(b, 0.42));
  };
  const haltung = [
    { ar: [0.5, 0.5, 0.7], al: [-0.6, 0.1, 0.75], fr: [0.2, ANKLE, 0.12], fl: [-0.14, ANKLE, -0.08] },
    { ar: [0.75, 0.2, 0.6], al: [-0.5, 0.75, 0.3], fr: [0.18, ANKLE, 0.1], fl: [-0.14, ANKLE, -0.06] },
  ];
  kreis(5, 2.62, (x, z, a, i) => {
    erz(b, 'dunkel', () => {
      fels(b, x, 0.16, z, 0.62, 0.62, grau(110));
      b.at(x, 0.7, z, a - PI / 2 + 0.75, () => paar(i));
    });
    const w = a + 0.75;
    if (i !== 0) mensch(b, i === 3 ? [x, 0.72, z] : [x + sin(w + 1.4) * 0.42, 0.62, z + cos(w + 1.4) * 0.42], i === 3 ? a : a + 0.3, i === 3 ? 1.5 : 1.35, 'dunkel', i === 3 ? { dress: true, hair: { style: 'bun', col: HAAR }, pose: { ar: [0.6, 0.7, 0.3], al: [-0.6, 0.75, 0.2] } } : { hair: { style: 'curly', col: HAAR }, pose: haltung[i % 2] });
  }, 0.63);
  return [wy, 4.9];
}

// Fontana Angelica: zwei Riesen auf hohen Sockeln gießen ihr Wasser zur Mitte. Dort fällt es über zwei halbrunde Schalen in das weite Becken.
function turin(b) {
  const { F } = b;
  const wy = 0.52;
  kessel(b, [[3.95, 0.09], [3.95, 0.22], [3.84, 0.28], [3.84, 0.56], [3.96, 0.62], [3.96, 0.7]], 0.34, wy, { sz: 0.66, z: 0.75 });
  b.at(0, 0, -0.45, 0, () => {
    // Rückwand mit den beiden halbrunden Schalen und ihren Masken
    F.box(0, 0.12, -1.3, 3.2, 1.72, 0.5, STONE, { k: 0.9 });
    F.box(0, 1.84, -1.3, 3.36, 0.12, 0.62, STONE, { bottom: true });
    const halb = (r, y, k) => {
      F.lathe(0, 0, -1.06, [[r * 0.5, 0.2], [r * 0.6, y - 0.42], [r * 0.96, y - 0.14], [r, y], [r - 0.14, y], [r - 0.2, y - 0.2], [0.02, y - 0.21]], STONE, { seg: b.lod ? 10 : 24, a0: -PI / 2, a1: PI / 2, bottom: true, top: false, ks: [0.7 * k, 0.8 * k, 0.94 * k, 1, 1.05, 0.85, 0.8] });
      const n = 12;
      const e = [[0, -1.06, r]];
      for (let i = 0; i <= n; i++) e.push([sin(-PI / 2 + (i * PI) / n) * (r - 0.15), -1.06 + cos(-PI / 2 + (i * PI) / n) * (r - 0.15), 0]);
      b.W.poolNetz(0, y - 0.06, 0, e, Array.from({ length: n }, (_, i) => [0, i + 1, i + 2]).flat(), r, SURF, { hit: r * 0.6, rings: 0.6 });
    };
    halb(1.5, 1.02, 1);
    halb(0.82, 1.56, 1);
    for (const a of b.lod ? [0] : [-0.95, 0, 0.95]) {
      b.at(sin(a) * 1.4, 0, -1.06 + cos(a) * 1.4, a, () => maske(b, 0, 0.84, 0, 0.8, STONE));
      maul(b, [sin(a) * 1.55, 0.82, -1.06 + cos(a) * 1.55], a, 0.55, wy, 0.028);
    }
    for (let i = 0; i < (b.lod ? 3 : 7); i++) {
      const a = -1.2 + i * (b.lod ? 1.2 : 0.4);
      faden(b, [sin(a) * 0.8, 1.57, -1.06 + cos(a) * 0.8], [sin(a) * 0.3, 0.05, cos(a) * 0.3], 0.96, 0.032);
    }
    for (const k of [-1, 1]) {
      // hoher Granitsockel mit dem Riesen, der auf einem Felsen lagert
      F.box(k * 2.05, 0.12, -1.05, 1.36, 0.62, 1.4, STONE, { k: 0.84 });
      F.frust(k * 2.05, 0.74, -1.05, 1.16, 1.2, 1.06, 1.1, 1.3, STONE);
      F.box(k * 2.05, 2.04, -1.05, 1.34, 0.16, 1.36, STONE, { bottom: true });
      if (!b.lod) F.box(k * 2.05, 0.98, -0.47, 0.72, 0.78, 0.06, STONE, { k: 1.08, bottom: true });
      erz(b, 'dunkel', () => fels(b, k * 2.12, 2.18, -1.1, 0.62, 0.72, grau(115)));
      mensch(b, [k * 2.0, 2.3, -1.04], -k * 0.95, 1.95, 'dunkel', {
        hair: { style: 'short', col: HAAR }, pose: k < 0 ? { sit: true, ar: [0.45, -0.5, 0.74], al: [-0.35, -0.4, 0.84] } : { sit: true, ar: [0.35, -0.4, 0.84], al: [-0.45, -0.5, 0.74] },
      }, (bb, P) => {
        bart(bb, P);
        // der große Krug auf dem Knie
        bb.xf([0, 0.76, 0.42], [1.75, 0, 0], 1, () => bb.F.lathe(0, 0, 0, [[0.1, -0.24], [0.19, -0.1], [0.17, 0.08], [0.09, 0.2], [0.14, 0.3], [0.1, 0.3], [0.02, 0.26]], grau(205), { seg: 9, bottom: true }));
      });
      const a = -k * 0.95;
      bogen(b, [k * 2.0 + sin(a) * 0.88, 3.08, -1.04 + cos(a) * 0.88], [sin(a) * 0.95, 0.05, cos(a) * 0.95], 0.96, 0.06);
    }
  });
  // vorn an den Seiten sitzen die Frauengruppen auf niedrigen Sockeln
  for (const k of [-1, 1]) {
    F.box(k * 3.3, 0.12, 0.42, 0.98, 0.98, 1.02, STONE, { k: 0.92 });
    F.box(k * 3.3, 1.1, 0.42, 1.1, 0.12, 1.14, STONE, { bottom: true });
    mensch(b, [k * 3.3, 1.22, 0.38], -k * 0.35, 1.5, 'dunkel', { dress: true, hair: { style: 'bun', col: HAAR }, pose: { ar: [0.55, 0.2, 0.75], al: [-0.6, -0.2, 0.7] } });
    mensch(b, [k * 3.1, 1.22, 0.78], -k * 0.2, 0.86, 'dunkel', { hair: { style: 'curly', col: HAAR }, pose: { ar: [0.6, 0.6, 0.4], al: [-0.5, -0.5, 0.6] } });
  }
  return [wy, 4.6, true];
}

/** Delfin wie delfin(), aber sparsam: Kopf vorn unten, der Schwanz ragt steil nach oben. 1 m hoch. */
function tuemmler(b, c = grau(195)) {
  const { F } = b;
  b.organisch(() => {
    F.ball(0, 0.2, 0.36, 0.17, c, { ws: 7, hs: 4 });
    F.rod([0, 0.19, 0.44], [0, 0.13, 0.64], 0.085, c, { r1: 0.03, seg: 6, caps: true });
    F.rod([0, 0.2, 0.36], [0, 0.28, 0.02], 0.165, c, { r1: 0.15, seg: 7 });
    F.rod([0, 0.28, 0.02], [0, 0.6, -0.1], 0.15, c, { r1: 0.1, seg: 7 });
    F.rod([0, 0.6, -0.1], [0, 0.94, 0.0], 0.1, c, { r1: 0.045, seg: 7 });
    for (const k of [-1, 1]) {
      F.rod([0, 0.9, 0], [k * 0.2, 1.02, 0.04], 0.06, c, { r1: 0.015, seg: 5 });
      F.ball(k * 0.13, 0.26, 0.4, 0.024, CITY.ink, { ws: 5, hs: 3 });
    }
  });
}

// Residenzbrunnen: aus dem Felsen im geschweiften Becken stürmen vier Rosse. Giganten tragen die Schale, Delfine die Muschel, obenauf bläst Triton.
function salzburg(b, pass, rnd) {
  const { F } = b;
  const y = stufen(b, 8, [3.96], 0.14);
  const wy = 0.94;
  passbecken(b, 4, 1.42, 2.2, y, wy, { t: 0.3 });
  const mat = 'stein';
  erz(b, mat, () => {
    fels(b, 0, 0.55, 0, 1.25, 1.25, grau(135));
    F.lathe(0, 0, 0, [[0.9, 0.7], [0.72, 1.5], [0.5, 2.0]], grau(145), { seg: 9, facet: true });
    // vier Rosse, nur der Vorderleib schaut aus dem Stein
    kreis(4, 0.42, (x, z, a) => b.xf([x, 0.72, z], [0, a - PI / 2, 0], 1.22, () => ross(b, 0.3, undefined, grau(200))), PI / 4);
  });
  // Wasser schnauben die Rosse in das Becken
  kreis(4, 1.86, (x, z, a) => maul(b, [x, 2.22, z], a, 0.95, wy, 0.034), PI / 4);
  // vier Giganten unter der großen Schale
  kreis(4, 0.44, (x, z, a) => mensch(b, [x, 1.86, z], a, 1.36, mat, { hair: { style: 'curly', col: HAAR }, pose: { ar: [0.42, 0.9, 0.1], al: [-0.42, 0.9, 0.1], fr: [0.14, ANKLE, 0.1], fl: [-0.14, ANKLE, 0] } }));
  F.cyl(0, 1.9, 0, 0.26, 0.24, 1.2, STONE, { seg: 8, k: 0.85 });
  const o1 = teller(b, 3.02, 1.42, 0.46);
  kreis(b.lod ? 6 : 16, 1.42, (x, z, a) => faden(b, [x, 3.48, z], [sin(a) * 0.32, 0.05, cos(a) * 0.32], wy, 0.026), PI / 8);
  // Delfine stützen mit den Schwänzen die Muschelschale
  kreis(3, 0.26, (x, z, a) => erz(b, mat, () => b.xf([x, o1 - 0.1, z], [0, a, 0], 0.88, () => tuemmler(b))), 0.4);
  F.cyl(0, o1 - 0.12, 0, 0.14, 0.12, 0.92, STONE, { seg: 8 });
  const o2 = teller(b, 4.16, 0.66, 0.26);
  if (!b.lod) kreis(10, 0.62, (x, z) => F.ball(x, 4.36, z, 0.13, STONE, { ws: 6, hs: 4, sy: 0.75 }));
  kreis(b.lod ? 4 : 8, 0.7, (x, z, a) => faden(b, [x, 4.42, z], [sin(a) * 0.28, 0.05, cos(a) * 0.28], o1, 0.02));
  mensch(b, [0, o2 - 0.12, -0.05], 0, 1.15, mat, { hair: { style: 'curly', col: HAAR }, pose: { sit: true, ar: [-0.2, 0.86, 0.46], al: [-0.7, -0.2, 0.5] } });
  // Triton hebt das Schneckenhorn, daraus steigt der oberste Strahl
  erz(b, mat, () => F.rod([0.09, o2 + 0.98, 0.09], [0.1, o2 + 1.36, 0.12], 0.03, grau(215), { r1: 0.1, seg: 8, caps: true }));
  fountainJet(b, 0.1, o2 + 1.35, 0.12, 0.8, o2, rnd, { r: 0.03, drops: b.lod ? 3 : 12, spread: 0.12 });
  return [wy, 6.6];
}

// Wittelsbacherbrunnen am Residenzplatz: geschweiftes Becken auf breiter Stufe, eine große Muschelschale mit drei Putten, darüber die Himmelskönigin.
function passau(b) {
  const { F } = b;
  const y = stufen(b, 0, [3.94, 3.72], 0.13);
  const wy = 1.0;
  passbecken(b, 4, 1.3, 2.05, y, wy, { t: 0.28, phase: PI / 4 });
  F.lathe(0, 0, 0, [[0.95, 0.6], [0.95, 1.1], [0.66, 1.24], [0.52, 1.5], [0.46, 1.9], [0.6, 2.14]], STONE, { seg: b.lod ? 10 : 22, ks: [0.76, 0.92, 1, 0.94, 1, 1] });
  const o1 = teller(b, 2.06, 1.62, 0.44);
  if (!b.lod) kreis(16, 1.46, (x, z, a) => F.rod([x * 0.6, 2.13, z * 0.6], [x * 1.05, 2.31, z * 1.05], 0.05, STONE, { r1: 0.1, seg: 5, caps: true, k: 0.94 }), PI / 16);
  kreis(b.lod ? 6 : 8, 1.62, (x, z, a) => bogen(b, [x, 2.52, z], [sin(a) * 0.4, 0.08, cos(a) * 0.4], wy, 0.034), PI / 8);
  // die drei Flüsse als Putten
  kreis(3, 0.95, (x, z, a, i) => {
    erz(b, 'stein', () => F.ball(x * 0.9, o1 - 0.1, z * 0.9, 0.36, grau(150), { ws: 7, hs: 4, sy: 0.8, lat: [0, PI / 2] }));
    mensch(b, [x * 0.86, o1 - 0.14, z * 0.86], a, 1.02, 'stein', { hair: { style: 'curly', col: HAAR }, pose: { sit: true, ar: [0.6, i ? 0.5 : -0.2, 0.6], al: [-0.6, i === 1 ? 0.6 : -0.3, 0.6] } }, (bb) => {
      if (!b.lod) bb.xf([0.24, 0.5, 0.36], [1.3, 0, 0.3], 1, () => bb.F.lathe(0, 0, 0, [[0.06, -0.16], [0.13, -0.04], [0.11, 0.1], [0.07, 0.17], [0.1, 0.22]], grau(210), { seg: 8, bottom: true }));
    });
  }, 0);
  // die glockenförmige Säule und die Wolken
  F.lathe(0, 0, 0, [[0.62, 2.2], [0.6, 2.7], [0.46, 3.1], [0.34, 3.6], [0.32, 4.1], [0.46, 4.2], [0.46, 4.32]], STONE, { seg: b.lod ? 10 : 20, ks: [0.85, 0.96, 1, 1, 1, 1, 1.05] });
  erz(b, 'stein', () => { for (const [x, z, r] of [[0, 0, 0.42], [0.3, 0.16, 0.26], [-0.32, 0.12, 0.28], [0.06, 0.32, 0.24], [0, -0.3, 0.28]]) F.ball(x, 4.42, z, r, grau(230), { ws: 8, hs: 5, sy: 0.72 }); });
  figureAt(b, 0, 4.62, 0, 0, 1.75);
  erz(b, 'stein', () => {
    // das Kind auf ihrem Arm
    F.ball(0.17, 5.62, 0.3, 0.12, grau(230), { ws: 7, hs: 5, sy: 1.3 });
    F.ball(0.19, 5.83, 0.31, 0.105, grau(235), { ws: 8, hs: 5 });
  });
  return [wy, 6.4];
}

// Markgrafenbrunnen am Neuen Schloss: über vier Tiergruppen, die in alle Richtungen speien, reitet der Markgraf auf hohem Sockel.
function bayreuth(b) {
  const { F } = b;
  const y = stufen(b, 8, [4.1, 3.86, 3.62], 0.13);
  const wy = 0.98;
  roh(b, () => kessel(b, [[3.3, y], [3.3, y + 0.12], [3.16, y + 0.18], [3.16, y + 0.42], [3.3, y + 0.5], [3.3, y + 0.6]], 0.3, wy, { n: 8 }));
  F.box(0, 0.6, 0, 2.1, 0.7, 1.7, STONE, { k: 0.84 });
  F.box(0, 1.3, 0, 1.66, 1.42, 1.22, STONE);
  for (const k of [0, PI]) b.at(0, 0, 0, k, () => b.at(0, 0, 0.62, 0, () => relief(b, 1.62, 1.1, 0.72, STONE, k ? 1 : 0)));
  F.box(0, 2.72, 0, 1.86, 0.1, 1.42, STONE, { k: 0.94, bottom: true });
  F.box(0, 2.82, 0, 2.06, 0.14, 1.6, STONE, { bottom: true });
  // der Markgraf auf dem steigenden Pferd
  erz(b, 'stein', () => {
    b.xf([-0.42, 2.94, 0], [0, -0.12, 0], 1.3, () => {
      ross(b, 0.24, () => mensch(b, [0, -0.52, 0], PI / 2, 1.42, 'stein', { hair: { style: 'curly', col: HAAR }, pose: { sit: true, ar: [0.45, 0.2, 0.85], al: [-0.3, -0.2, 0.9] } }));
      F.rod([0.5, 0, 0], [0.56, 0.76, 0], 0.15, grau(150), { r1: 0.1, seg: 6 }); // Stütze unter dem Bauch
    });
  });
  const mann = { hair: { style: 'curly', col: HAAR }, pose: { ar: [0.6, 0.3, 0.7], al: [-0.6, 0.6, 0.45], fr: [0.18, ANKLE, 0.1], fl: [-0.14, ANKLE, -0.06] } };
  kreis(4, 1.58, (x, z, a, i) => {
    erz(b, 'stein', () => {
      fels(b, x, 0.7, z, 0.62, 0.7, grau(150));
      b.at(x - sin(a) * [0, 0.24, 0.3, 0][i], 1.36, z - cos(a) * [0, 0.24, 0.3, 0][i], a - PI / 2, () => {
        if (i === 0) stehloewe(b);
        else if (i === 1) stier(b);
        else if (i === 2) ross(b, 0.32);
        else greif(b);
      });
    });
    const [h, d] = [[2.0, 0.66], [2.02, 0.7], [2.42, 0.78], [2.17, 0.52]][i];
    maul(b, [x + sin(a) * d, h, z + cos(a) * d], a, i === 2 ? 0.3 : 0.55, wy, 0.034);
    // der Begleiter steht auf seinem eigenen Stein zwischen zwei Tieren
    if (i === 2) return;
    const w = a - 0.75;
    erz(b, 'stein', () => fels(b, sin(w) * 1.5, 0.7, cos(w) * 1.5, 0.44, 0.54, grau(145)));
    mensch(b, [sin(w) * 1.5, 1.2, cos(w) * 1.5], a, 1.35, 'stein', i === 1 ? { ...mann, dress: true, hair: { style: 'bun', col: HAAR } } : mann);
  }, PI / 4);
  return [wy, 5.7];
}
/** Sitzender Greif, Blick nach +x, 1 m hoch: Löwenleib, Adlerkopf, Flügel. */
function greif(b, c = grau(185)) {
  const { F } = b;
  b.organisch(() => {
    F.rod([-0.3, 0.28, 0], [0.16, 0.62, 0], 0.25, c, { r1: 0.19, seg: 8, caps: true });
    F.ball(0.2, 0.86, 0, 0.17, c, { ws: 9, hs: 5 });
    F.rod([0.16, 0.6, 0], [0.2, 0.84, 0], 0.18, c, { r1: 0.15, seg: 8 });
    F.rod([0.33, 0.87, 0], [0.5, 0.8, 0], 0.075, grau(140), { r1: 0.012, seg: 6 });
    for (const k of [-1, 1]) {
      F.rod([0.18, 0.5, k * 0.12], [0.28, 0.02, k * 0.13], 0.075, c, { r1: 0.05, seg: 6 });
      F.ball(-0.2, 0.14, k * 0.2, 0.17, c, { ws: 7, hs: 4, sx: 1.3 });
      F.ball(0.32, 0.91, k * 0.1, 0.024, CITY.ink, { ws: 5, hs: 3 });
    }
  });
  for (const k of [-1, 1]) F.extrude([[0.1, 0.5], [0.06, 0.78], [-0.24, 1.18], [-0.5, 1.24], [-0.62, 0.96], [-0.46, 0.62], [-0.2, 0.44]], k * 0.2 - 0.03, k * 0.2 + 0.03, grau(205));
}

// Schöner Brunnen am Weinmarkt: achteckiges Becken hinter einem Rautengitter, eine glatte schlanke Säule mit reichem Kapitell trägt den Kaiser.
function windsheim(b) {
  const { F } = b;
  const wy = 0.72;
  kessel(b, [[2.2, 0.09], [2.2, 0.24], [2.08, 0.3], [2.08, 0.66], [2.2, 0.72], [2.2, 0.82]], 0.24, wy, { n: 8 });
  // Gitter aus gekreuzten Stäben
  const R = 2.68;
  roh(b, () => {
    seiten(b, 8, R, (i, w) => {
      for (const y of [0.16, 0.98]) F.box(0, y, 0, w, 0.045, 0.045, IRON, { bottom: true });
      const m = b.lod ? 2 : 4;
      const d = w / m;
      // Flacheisen, von beiden Seiten zu sehen
      for (let j = 0; j < m; j++) for (const k of [-1, 1]) {
        const [u, o] = [(j - m / 2 + (k > 0 ? 0 : 1)) * d, (j - m / 2 + (k > 0 ? 1 : 0)) * d];
        F.quad([u - 0.017, 0.19, k * 0.012], [u + 0.017, 0.19, k * 0.012], [o + 0.017, 0.99, k * 0.012], [o - 0.017, 0.99, k * 0.012], IRON, { beide: true });
      }
    });
    ecken(b, 8, R, () => {
      F.box(0, 0.09, 0, 0.06, 1.0, 0.06, IRON);
      F.ball(0, 1.12, 0, 0.05, IRON, { ws: 7, hs: 4 });
    });
  });
  F.lathe(0, 0, 0, [[0.5, 0.35], [0.5, 1.02], [0.4, 1.12]], STONE, { ...eckig(8), ks: [0.76, 0.96, 1.04] });
  F.lathe(0, 0, 0, [[0.36, 1.1], [0.36, 1.18], [0.27, 1.26], [0.25, 1.4], [0.22, 2.66], [0.27, 2.72], [0.27, 2.78], [0.24, 2.84], [0.42, 3.12], [0.42, 3.22]], STONE, { seg: b.lod ? 10 : 20, bottom: true, ks: [0.86, 1, 0.92, 1, 1, 0.94, 1, 0.86, 1, 1.05] });
  if (!b.lod) for (const [n, r, y, g] of [[8, 0.27, 2.94, 0.075], [8, 0.35, 3.06, 0.07]]) kreis(n, r, (x, z) => F.ball(x, y, z, g, STONE, { ws: 6, hs: 4, sy: 1.3 }), y * 9);
  kreis(4, 0.42, (x, z, a) => {
    b.at(x, 0, z, a, () => maske(b, 0, 0.98, 0.02, 0.5, STONE));
    spout(b, a, 0.5, 0.98, wy, { len: 0.28, v: 0.7, vy: 0.5, pipe: 0.026 });
  });
  figureAt(b, 0, 3.22, 0, 0, 1.45);
  return [wy, 4.9];
}

// Marktbrunnen in Prien: das Becken schwingt in weichen Bögen aus und ein, dahinter der Pfeiler mit barockem Bauch und der Heiligen.
function prien(b) {
  const { F } = b;
  const wy = 0.8;
  b.at(0, 0, 0.32, 0, () => passbecken(b, 4, 0.86, 1.38, 0.09, wy, { t: 0.22 }));
  b.at(0, 0, -0.42, 0, () => {
    F.box(0, 0.3, 0, 1.06, 0.72, 0.9, STONE, { k: 0.86 });
    // der Bauch: von der Seite gesehen eine Welle
    F.lathe(0, 0, 0, [[0.62, 1.0], [0.7, 1.16], [0.72, 1.34], [0.62, 1.6], [0.48, 1.86], [0.44, 2.08]], STONE, { seg: 4, facet: true, a0: PI / 4, a1: PI / 4 + TAU, ks: [0.86, 0.96, 1, 1, 0.98, 0.94] });
    F.box(0, 2.06, 0, 0.8, 0.09, 0.8, STONE, { k: 0.94, bottom: true });
    F.box(0, 2.15, 0, 0.94, 0.1, 0.94, STONE, { bottom: true });
    F.lathe(0, 0, 0, [[0.42, 2.24], [0.36, 2.36], [0.42, 2.46]], STONE, { seg: 12, ks: [0.9, 1, 1.05] });
    for (const x of [-0.27, 0.27]) {
      b.at(0, 0, 0, 0, () => b.F.rod([x, 1.22, 0.4], [x, 1.2, 0.66], 0.034, IRON, { seg: 7, caps: true }));
      bogen(b, [x, 1.19, 0.68], [0, 0.1, 0.6], wy, 0.03);
    }
    rosette(b, 0, 1.68, 0.42, 0.15, STONE);
  });
  figureAt(b, 0, 2.46, -0.42, 0, 1.62);
  return [wy, 4.2];
}

// Château d’eau am Palais Longchamp: das Wasser fällt in Vorhängen über halbrunde Felsstufen, an der Kante stehen vier Stiere, darüber drei Frauen.
function marseille(b) {
  const { F } = b;
  const wy = 0.6;
  kessel(b, [[3.94, 0.09], [3.94, 0.24], [3.83, 0.3], [3.83, 0.62], [3.95, 0.68], [3.95, 0.78]], 0.34, wy, { sz: 0.72, z: 0.95 });
  const zc = -1.0;
  const halb = (r, y0, y1, w) => {
    const n = b.lod ? 9 : 18;
    roh(b, () => F.lathe(0, 0, zc, [[r + 0.12, y0], [r + 0.04, (y0 + y1) / 2], [r + 0.06, y1 - 0.12]], CITY.sand, { seg: n, facet: true, a0: -PI / 2 - w, a1: PI / 2 + w, top: false, ks: [0.66, 0.8, 0.88] }));
    F.lathe(0, 0, zc, [[r + 0.02, y1 - 0.14], [r + 0.16, y1 - 0.06], [r + 0.16, y1 + 0.04], [r - 0.02, y1 + 0.04], [r - 0.04, y1 - 0.12], [0.02, y1 - 0.13]], STONE, { seg: n * 2, a0: -PI / 2 - w, a1: PI / 2 + w, top: false, bottom: true, ks: [0.8, 0.95, 1, 1.05, 0.85, 0.8] });
    const e = [[0, zc, r]];
    const m = 14;
    for (let i = 0; i <= m; i++) {
      const a = -PI / 2 - w + (i * (PI + 2 * w)) / m;
      e.push([sin(a) * (r - 0.03), zc + cos(a) * (r - 0.03), 0]);
    }
    b.W.poolNetz(0, y1 - 0.02, 0, e, Array.from({ length: m }, (_, i) => [0, i + 1, i + 2]).flat(), r, SURF, { hit: r * 0.7, rings: 0.8 });
  };
  // Rückwand
  F.box(0, 0.12, zc - 0.97, 4.94, 1.5, 0.54, STONE, { k: 0.86 });
  F.box(0, 1.62, zc - 0.97, 3.0, 0.94, 0.54, STONE, { k: 0.92 });
  halb(2.35, 0.2, 1.34, 0.35);
  halb(1.3, 1.2, 2.24, 0.62);
  const vorhang = (r, y, unten, n) => {
    for (let i = 0; i < n; i++) {
      const a = -1.35 + (2.7 * i) / (n - 1);
      faden(b, [sin(a) * (r + 0.17), y + 0.03, zc + cos(a) * (r + 0.17)], [sin(a) * 0.3, 0.05, cos(a) * 0.3], unten, 0.055);
    }
  };
  vorhang(2.35, 1.36, wy, b.lod ? 6 : 19);
  vorhang(1.3, 2.26, 1.32, b.lod ? 4 : 12);
  // die vier Stiere der Camargue
  erz(b, 'stein', () => {
    for (const a of [-1.12, -0.4, 0.4, 1.12]) b.xf([sin(a) * 1.72, 1.24, zc + cos(a) * 1.72], [0, a - PI / 2, 0], 1.02, () => stier(b, grau(215)));
  });
  // Podest mit der Durance zwischen Rebe und Weizen
  F.lathe(0, 0, zc - 0.1, [[0.92, 2.1], [0.92, 2.5], [0.78, 2.6], [0.78, 2.94], [0.9, 3.02], [0.9, 3.12]], STONE, { ...eckig(8), bottom: true, ks: [0.8, 0.92, 1, 0.95, 1, 1.05] });
  const frau = { dress: true, hair: { style: 'bun', col: HAAR } };
  mensch(b, [0, 3.12, zc - 0.05], 0, 2.05, 'stein', { ...frau, pose: { ar: [0.7, 0.45, 0.4], al: [-0.6, -0.4, 0.5] } });
  mensch(b, [-0.56, 3.12, zc + 0.12], -0.4, 1.7, 'stein', { ...frau, pose: { ar: [0.2, -0.2, 0.9], al: [-0.75, 0.3, 0.45] } }, (bb, P) => {
    const [x, y, z] = P.hands[1];
    for (let i = 0; i < (b.lod ? 2 : 5); i++) bb.F.ball(x + 0.05 * sin(i * 2), y - 0.04 - i * 0.05, z + 0.05 * cos(i * 2), 0.06, grau(200), { ws: 6, hs: 3 });
  });
  mensch(b, [0.56, 3.12, zc + 0.12], 0.4, 1.7, 'stein', { ...frau, pose: { ar: [0.75, 0.3, 0.45], al: [-0.2, -0.2, 0.9] } }, (bb, P) => {
    const [x, y, z] = P.hands[0];
    for (let i = -1; i <= 1; i++) bb.F.rod([x, y - 0.1, z], [x + i * 0.12, y + 0.4, z + 0.03], 0.018, grau(210), { r1: 0.035, seg: 5, caps: true });
  });
  return [wy, 5.4, true];
}

// Laufbrunnen in Heftrich: ein vierkantiger Pfosten aus grauem Gusseisen mit Spitzdach, davor der lange Trog mit drei verzierten Feldern.
function idstein(b) {
  const { F } = b;
  const wy = 0.72;
  // Trog
  const zt = 0.42;
  F.box(0, 0.09, zt, 4.3, 0.14, 1.36, STONE, { k: 0.8 });
  F.box(0, 0.23, zt, 4.1, 0.2, 1.16, STONE, { k: 0.86 });
  for (const k of [-1, 1]) {
    F.box(0, 0.43, zt + k * 0.51, 4.1, 0.4, 0.14, STONE);
    F.box(k * 1.98, 0.43, zt, 0.14, 0.4, 0.88, STONE);
    F.box(0, 0.83, zt + k * 0.51, 4.22, 0.07, 0.24, STONE, { k: 1.05, bottom: true });
    F.box(k * 1.99, 0.83, zt, 0.24, 0.07, 0.78, STONE, { k: 1.05, bottom: true });
  }
  b.W.poolRect(0, wy, zt, 3.82, 0.88, SURF, { hit: 0.4 });
  for (const x of [-1.32, 0, 1.32]) {
    F.box(x, 0.34, zt + 0.57, 1.12, 0.42, 0.05, STONE, { k: 1.1, bottom: true });
    if (b.lod) continue;
    F.box(x, 0.4, zt + 0.585, 0.96, 0.3, 0.05, STONE, { k: 0.88, bottom: true });
    rosette(b, x, 0.55, zt + 0.62, 0.095, STONE);
    for (const k of [-1, 1]) for (const j of [-1, 1]) F.rod([x + k * 0.14, 0.55 + j * 0.02, zt + 0.61], [x + k * 0.4, 0.55 + j * 0.1, zt + 0.61], 0.026, STONE, { r1: 0.014, seg: 5, caps: true });
  }
  // Pfosten
  const zp = -0.72;
  roh(b, () => {
    const e = PAL.steel;
    F.box(0, 0.09, zp, 1.0, 0.22, 1.0, PAL.concrete, { k: 0.85 });
    F.box(0, 0.31, zp, 0.84, 0.3, 0.84, e, { k: 0.8 });
    F.box(0, 0.61, zp, 0.68, 1.44, 0.68, e, { k: 0.9 });
    F.box(0, 2.05, zp, 0.8, 0.08, 0.8, e, { bottom: true });
    F.box(0, 2.13, zp, 0.7, 0.2, 0.7, e, { k: 0.88 });
    F.box(0, 2.33, zp, 0.86, 0.08, 0.86, e, { bottom: true });
    b.dach(() => F.frust(0, 2.41, zp, 0.78, 0.78, 0.09, 0.09, 0.58, e, { k: 0.95 })); // Gusseisen, glatt
    F.ball(0, 3.04, zp, 0.085, e, { ws: 8, hs: 5 });
    // Zierfelder rundum, vorn die runde Rosette mit dem Rohr
    b.at(0, 0, zp, 0, () => seiten(b, 4, 0.34 * Math.SQRT2, (i) => {
      for (const [y, h] of [[0.7, 0.42], [1.5, 0.46]]) F.box(0, y, 0.01, 0.5, h, 0.04, e, { k: 1.1, bottom: true });
      if (!b.lod) for (const y of [0.91, 1.73]) rosette(b, 0, y, 0.035, 0.1, e);
      if (i === 0) F.rod([0, 1.3, -0.01], [0, 1.3, 0.06], 0.15, e, { seg: 14, caps: 'end', k: 1.12 });
    }));
  });
  F.rod([0, 1.3, zp + 0.36], [0, 1.27, zp + 0.8], 0.062, IRON, { seg: 8, caps: true });
  bogen(b, [0, 1.25, zp + 0.83], [0, 0.05, 0.75], wy, 0.05);
  return [wy, 3.1, true];
}

// Andreasbrunnen: achteckiges Becken mit gerahmten Feldern, aus einem Fuß wie eine Vase wächst die schlanke rote Säule mit Andreas.
function freising(b) {
  const { F } = b;
  const wy = 0.86;
  kessel(b, [[2.66, 0.09], [2.66, 0.24], [2.5, 0.3], [2.5, 0.78], [2.64, 0.86], [2.64, 0.96]], 0.26, wy, { n: 8 });
  seiten(b, 8, 2.51, (i, w) => {
    for (const y of [0.36, 0.7]) F.box(0, y, 0, w * 0.8, 0.05, 0.05, STONE, { k: 1.1, bottom: true });
    for (const k of [-1, 1]) F.box(k * w * 0.385, 0.41, 0, 0.05, 0.29, 0.05, STONE, { k: 1.1 });
  });
  F.box(0, 0.45, 0, 0.98, 0.56, 0.98, STONE, { k: 0.86 });
  F.lathe(0, 0, 0, [[0.34, 1.0], [0.3, 1.1], [0.52, 1.34], [0.56, 1.52], [0.46, 1.72], [0.26, 1.86], [0.3, 1.94]], STONE, { seg: b.lod ? 10 : 22, ks: [0.86, 0.8, 0.94, 1, 1.02, 0.9, 1] });
  kreis(4, 0.5, (x, z, a) => {
    b.at(x, 0, z, a, () => maske(b, 0, 1.44, 0.03, 0.85, STONE));
    spout(b, a, 0.6, 1.4, wy, { len: 0.18, v: 0.95, pipe: 0.026 });
  });
  roh(b, () => F.lathe(0, 0, 0, [[0.25, 1.93], [0.25, 2.0], [0.19, 2.06], [0.165, 3.3]], DECKE.tuffplatte, { seg: b.lod ? 9 : 18, ks: [0.85, 1, 0.95, 1.02] }));
  F.lathe(0, 0, 0, [[0.2, 3.28], [0.2, 3.34], [0.18, 3.38], [0.34, 3.6], [0.36, 3.68]], STONE, { seg: b.lod ? 9 : 18, bottom: true, ks: [0.86, 1, 0.88, 1, 1.05] });
  if (!b.lod) kreis(8, 0.25, (x, z) => F.ball(x, 3.5, z, 0.07, STONE, { ws: 6, hs: 4, sy: 1.4 }));
  figureAt(b, 0, 3.68, 0, 0, 1.4);
  return [wy, 5.2];
}

/** Baum aus Bronze, 1,05 m hoch: krummer Stamm, Äste, dichte Krone. */
function bronzebaum(b, i) {
  const { F } = b;
  const o = { ws: b.lod ? 5 : 6, hs: 3 };
  const k = i % 2 ? 1 : -1;
  F.rod([0, 0, 0], [0.05 * k, 0.4, 0], 0.075, grau(130), { r1: 0.05, seg: 5 });
  F.rod([0.05 * k, 0.4, 0], [-0.03 * k, 0.72, 0], 0.05, grau(130), { r1: 0.035, seg: 5 });
  if (!b.lod) for (const [x, z] of [[0.2, 0.08], [-0.2, 0.06], [0.02, -0.2]]) F.rod([0.05 * k, 0.4, 0], [x, 0.68, z], 0.035, grau(130), { r1: 0.02, seg: 4 });
  F.ball(0.17, 0.74, 0.05, 0.19, grau(185), { ...o, sy: 0.72 });
  F.ball(-0.17, 0.76, 0.03, 0.18, grau(170), { ...o, sy: 0.75 });
  F.ball(0, 0.88, -0.04, 0.2, grau(200), { ...o, sy: 0.8 });
}
// Vigelands Fontene: sechs Männer tragen die Schale, das Wasser fällt in zwei Vorhängen. Auf den Ecken des dunklen Beckens stehen die Baumgruppen.
function oslo(b, pass, rnd) {
  const { F } = b;
  const wy = 0.62;
  const [w, t] = [2.86, 0.5];
  // quadratisches Becken mit den Relieftafeln
  F.box(0, 0.09, 0, 2 * w + 0.16, 0.14, 2 * w + 0.16, STONE, { k: 0.52 });
  F.box(0, 0.22, 0, 2 * (w - t), 0.03, 2 * (w - t), STONE, { k: 0.6 });
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => {
    F.box(0, 0.23, w - t / 2, i % 2 ? 2 * (w - t) : 2 * w, 0.48, t, STONE, { k: 0.62 });
    F.box(0, 0.71, w - t / 2 + 0.03, i % 2 ? 2 * (w - t) - 0.06 : 2 * w + 0.12, 0.06, t + 0.06, STONE, { k: 0.74, bottom: true });
    const n = b.lod ? 0 : 5;
    for (let j = 0; j < n; j++) b.at((j - (n - 1) / 2) * 1.08, 0, w, 0, () => {
      F.box(0, 0.28, 0, 0.9, 0.37, 0.03, STONE, { k: 0.74, bottom: true });
      for (const k of [-1, 1]) {
        F.ball(k * 0.2, 0.42, 0.02, 0.085, STONE, { ws: 6, hs: 2, sz: 0.35, sy: 1.2, k: 0.84 });
        F.ball(k * (0.2 - 0.05 * (j % 2)), 0.57, 0.02, 0.05, STONE, { ws: 5, hs: 2, sz: 0.5, k: 0.84 });
      }
    });
  });
  b.W.poolRect(0, wy, 0, 2 * (w - t), 2 * (w - t), SURF, { hit: 1.6 });
  // runde Trommel, über deren Rand der zweite Vorhang fällt
  F.lathe(0, 0, 0, [[1.44, 0.24], [1.44, 0.96], [1.56, 1.02], [1.56, 1.12], [1.38, 1.13], [1.36, 1.02], [0.02, 1.01]], STONE, { seg: b.lod ? 16 : 40, top: false, bottom: true, ks: [0.5, 0.66, 0.72, 0.8, 0.8, 0.6, 0.6] });
  b.W.pool(0, 1.08, 0, 1.37, SURF, { hit: 1.2, seg: b.lod ? 16 : 32 });
  kreis(b.lod ? 10 : 26, 1.56, (x, z, a) => faden(b, [x, 1.13, z], [sin(a) * 0.32, 0.05, cos(a) * 0.32], wy, 0.05), 0.12);
  // sechs Riesen und die Schale
  erz(b, 'dunkel', () => F.lathe(0, 0, 0, [[0.95, 1.02], [0.9, 1.2], [0.72, 1.26]], grau(110), { seg: b.lod ? 10 : 20 }));
  kreis(6, 0.62, (x, z, a) => figureAt(b, x, 1.24, z, a, 1.24));
  const schale = { seg: b.lod ? 16 : 40 };
  erz(b, 'dunkel', () => F.lathe(0, 0, 0, [[0.3, 2.3], [0.95, 2.36], [1.42, 2.52], [1.66, 2.74], [1.7, 2.84], [1.58, 2.85], [1.5, 2.7], [0.02, 2.66]], grau(165), { ...schale, bottom: true, top: false, ks: [0.7, 0.74, 0.84, 0.96, 1.05, 1.08, 0.85, 0.8] }));
  b.W.pool(0, 2.79, 0, 1.55, SURF, { hit: 0.8, ...schale });
  kreis(b.lod ? 12 : 30, 1.7, (x, z, a) => faden(b, [x, 2.86, z], [sin(a) * 0.2, 0.05, cos(a) * 0.2], wy, 0.045));
  quell(b, 0, 0, 2.79, 0.42, rnd, 0.09);
  // zwanzig Bäume, fünf auf jeder Ecke
  erz(b, 'dunkel', () => {
    const e = w - t / 2;
    for (const kx of [-1, 1]) for (const kz of [-1, 1]) for (const [i, [dx, dz]] of [[0, 0], [0.52, 0], [1.02, 0], [0, 0.52], [0, 1.02]].entries()) b.at(kx * (e - dx), 0.76, kz * (e - dz), i * 1.3 + kx, () => bronzebaum(b, i));
  });
  return [wy, 3.5];
}

// Sergelfontänen: ein Becken in Form einer Superellipse, im Boden runde Oberlichter. In der Mitte steht der dunkle Pfeiler aus gestapeltem Glas.
function stockholm(b, pass, rnd) {
  const { F, G } = b;
  const wy = 0.36;
  const n = b.lod ? 24 : 60;
  const linie = (a, c) => Array.from({ length: n }, (_, i) => {
    const w = (i / n) * TAU;
    const q = (v) => Math.sign(v) * Math.abs(v) ** 0.8;
    return [a * q(cos(w)), c * q(sin(w))];
  });
  const [aussen, innen] = [linie(3.95, 3.1), linie(3.62, 2.77)];
  b.xf([0, 0, 0], [-PI / 2, 0, 0], 1, () => {
    F.extrude(aussen, 0.09, 0.5, STONE, { holes: [innen] });
    F.extrude(innen, 0.09, 0.15, FLOOR);
  });
  const e = [[0, 0, 2.8], ...innen.map(([x, y]) => [x, -y, 0])];
  b.W.poolNetz(0, wy, 0, e, Array.from({ length: n }, (_, i) => [0, i + 1, ((i + 1) % n) + 1]).flat(), 2.8, SURF, { hit: 1.6, rings: 0.8 });
  const duesen = [];
  kreis(b.lod ? 8 : 14, 1, (x, z) => duesen.push([x * 2.55, z * 1.9]), 0.22);
  // Oberlichter: runde Glaslinsen, die knapp aus dem Wasser schauen
  if (!b.lod) roh(b, () => {
    for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
      const [x, z] = [i * 0.74 + (j % 2 ? 0.37 : 0), j * 0.72];
      if (Math.abs(x / 3.25) ** 2.5 + Math.abs(z / 2.4) ** 2.5 > 1 || Math.hypot(x, z) < 0.95 || duesen.some(([u, v]) => Math.hypot(x - u, z - v) < 0.27)) continue;
      F.cyl(x, 0.14, z, 0.17, 0.17, 0.24, PAL.steel, { seg: 12, k: 0.9 });
      G.ball(x, 0.375, z, 0.13, PAL.glass, { ws: 10, hs: 2, sy: 0.35, lat: [0, PI / 2] });
    }
  });
  // Pfeiler: Lage um Lage aus Glas, dazwischen schmale Fugen aus Stahl
  roh(b, () => {
    F.box(0, 0.14, 0, 1.3, 0.34, 1.3, PAL.darkMetal);
    const m = b.lod ? 6 : 17;
    const h = 5.4 / m;
    for (let i = 0; i < m; i++) {
      const y = 0.48 + i * h;
      G.box(0, y, 0, 0.98, h * 0.84, 0.98, i % 3 === 1 ? PAL.petrol : PAL.glassDark, { k: 0.9 + 0.1 * (i % 2), bottom: true });
      F.box(0, y + h * 0.84, 0, 0.86, h * 0.16, 0.86, PAL.steel, { k: 0.8 });
      if (!b.lod) for (const k of [-1, 1]) for (const q of [-0.25, 0, 0.25]) {
        G.box(q, y + 0.02, k * 0.495, 0.03, h * 0.8, 0.04, PAL.glass, { bottom: true });
        G.box(k * 0.495, y + 0.02, q, 0.04, h * 0.8, 0.03, PAL.glass, { bottom: true });
      }
    }
  });
  // Fontänen rundum
  for (const [x, z] of duesen) {
    F.cyl(x, 0.15, z, 0.07, 0.05, 0.42, PAL.steel, { seg: 7 });
    fountainJet(b, x, 0.57, z, 1.25, wy, rnd, { r: 0.045, drops: b.lod ? 2 : 9, spread: 0.2 });
  }
  return [wy, 5.9];
}

export const ORIGINALE4 = {
  Bonn: bonn, Buxtehude: buxtehude, Bielefeld: bielefeld, Dreieich: dreieich, Worms: worms, Luxemburg: luxemburg, Krakau: krakau,
  Karlsruhe: karlsruhe, Cochem: cochem, Gera: gera, Langen: langen, Schwetzingen: schwetzingen, Weimar: weimar,
  Nizza: nizza, Turin: turin, Salzburg: salzburg, Passau: passau, Bayreuth: bayreuth, 'Bad Windsheim': windsheim, 'Prien am Chiemsee': prien,
  Marseille: marseille, Idstein: idstein, Freising: freising, Oslo: oslo, Stockholm: stockholm,
};
