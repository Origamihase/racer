// Fontänen und Marktbrunnen kleinerer Orte, jeder nach den Fotos seines Originals (Issue 538, 29.12.2026; Fundstellen in
// plan/BRUNNEN.md). Die großen Stadtbrunnen stehen in brunnen-originale.js.
import { CITY, PAL } from './citycore.js';
import { STONE, IRON, SURF, figureAt, spout } from './brunnen-formen.js';
import { kreis, bogen, duese, figur } from './brunnen-bauteile.js';
import { trog, VOLL } from './brunnen-quellen.js';
import { BRONZE, grau, roh, erz, stufen, wanne, seiten, ecken, passbecken, schaft, pfeiler, speier, blumenkranz, rosette, relief, wappen } from './brunnen-original-teile.js';

const { PI, sin, cos } = Math;
const { gold, leaf, wood, woodDark } = CITY;
const SCHIEFER = 0x5a6470;

// Jet d’eau: der Steinsteg mit dem kleinen Leuchtturm, der Strahl weht nach einer Seite aus.
function genf(b, pass, rnd) {
  const { F } = b;
  const wy = 0.27;
  wanne(b, 3.98, 0.09, wy, { t: 0.14 });
  F.box(-2.1, 0.12, 0, 3.4, 0.36, 0.62, STONE);
  for (let i = 0; i < 6; i++) F.box(-3.5 + i * 0.56, 0.48, 0, 0.52, 0.05, 0.7, STONE, { k: 0.92 + (i % 2) * 0.1, bottom: true });
  F.cyl(0, 0.12, 0, 0.3, 0.27, 0.36, STONE, { seg: 12 });
  F.cyl(0, 0.48, 0, 0.16, 0.13, 0.34, PAL.steel, { seg: 12 });
  // Leuchtturm am Steg
  roh(b, () => {
    F.cyl(-2.95, 0.53, 0, 0.26, 0.19, 1.28, PAL.chalk, { seg: 12 });
    F.cyl(-2.95, 1.81, 0, 0.27, 0.27, 0.06, IRON, { seg: 12, bottom: true });
    F.cyl(-2.95, 1.87, 0, 0.15, 0.15, 0.22, 0xfbe9a8, { seg: 10 });
    F.cyl(-2.95, 2.09, 0, 0.2, 0.02, 0.18, IRON, { seg: 10, bottom: true });
  });
  duese(b, 0, 0, 0.68, 24, rnd, 0.12);
  // der Schleier: das Wasser fällt auf der windabgewandten Seite herunter
  const n = b.lod ? 6 : 16;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    bogen(b, [0.02, 0.9, 0], [0.12 + 0.66 * u, 21.6 - 3.4 * u, 0.1 * sin(i * 2.4)], wy, 0.05 + 0.04 * (i % 3));
  }
  return [wy, 24.6];
}

// Alsterfontäne: das Wasser der Binnenalster in seiner Kaimauer, mittendrin der blaue Ponton mit Winden und Strahlern.
function hamburg(b, pass, rnd) {
  const { F } = b;
  const wy = 0.3;
  trog(b, 0, 0, 5.72, 5.72, wy);
  F.box(0, 0.1, 0, 5.4, 0.05, 5.4, 0x5f8296);
  roh(b, () => {
    const BLAU = PAL.door[2];
    F.frust(0, 0.2, 0, 2.3, 2.3, 2.7, 2.7, 0.22, BLAU);
    F.box(0, 0.42, 0, 2.7, 0.07, 2.7, 0x6b8fae);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      // Winde an jeder Ecke
      F.box(x * 1.05, 0.49, z * 1.05, 0.36, 0.1, 0.3, 0x8a4b32);
      F.rod([x * 1.05 - 0.2, 0.68, z * 1.05], [x * 1.05 + 0.2, 0.68, z * 1.05], 0.12, 0x8a4b32, { seg: 9, caps: true });
      F.rod([x * 1.25, 0.6, z * 1.25], [x * 1.72, 0.26, z * 1.72], 0.022, IRON, { seg: 5 });
    }
    kreis(4, 1.0, (x, z, a) => b.at(x, 0, z, a + PI, () => {
      F.box(0, 0.49, 0, 0.06, 0.16, 0.06, IRON);
      b.xf([0, 0.68, 0], [-0.7, 0, 0], 1, () => {
        F.box(0, 0, 0, 0.34, 0.2, 0.13, IRON, { bottom: true });
        F.box(0, 0.03, 0.066, 0.28, 0.14, 0.012, PAL.chalk, { bottom: true });
      });
    }));
    F.cyl(0, 0.49, 0, 0.34, 0.22, 0.24, IRON, { seg: 12 });
  });
  duese(b, 0, 0, 0.72, 11, rnd, 0.15);
  // ein Mantel aus Tropfwasser steht um den Strahl
  kreis(b.lod ? 5 : 10, 0.16, (x, z, a, i) => bogen(b, [x, 0.8, z], [sin(a) * (0.3 + 0.07 * (i % 3)), 13.2 - (i % 3) * 1.6, cos(a) * (0.3 + 0.07 * (i % 3))], wy, 0.06));
  return [wy, 12];
}

// Große Fontäne: das weite runde Sandsteinbecken, in der Mitte der Tuffhügel mit dem goldenen Ring, aus dessen Schlitz das Wasser schießt.
function hannover(b, pass, rnd) {
  const { F } = b;
  const wy = 0.44;
  wanne(b, 3.98, 0.09, wy, { t: 0.34 });
  kreis(9, 0.72, (x, z, a, i) => F.ball(x, 0.42, z, 0.36 + 0.05 * (i % 3), 0x9a8f7c, { ws: 7, hs: 5, sy: 0.72, k: 0.85 + (i % 3) * 0.08 }));
  kreis(6, 0.4, (x, z, a, i) => F.ball(x, 0.66, z, 0.32, 0x9a8f7c, { ws: 7, hs: 5, sy: 0.7, k: 0.92 + (i % 2) * 0.08 }), 0.4);
  F.cyl(0, 0.4, 0, 0.42, 0.34, 0.5, 0x9a8f7c, { seg: 10 });
  F.torus(0, 0.93, 0, 0.26, 0.07, gold, { seg: 24, tube: 7 });
  F.cyl(0, 0.88, 0, 0.17, 0.15, 0.1, gold, { seg: 14 });
  const n = b.lod ? 5 : 10;
  kreis(n, 0.21, (x, z, a, i) => b.W.jet([x, 0.96, z], [sin(a) * 0.13, 15.6 - (i % 2) * 1.2, cos(a) * 0.13], wy, 0.085, 0xe2f3ff, { apex: true, n: b.lod ? 3 : 8, seg: b.lod ? 3 : 6, r1: 0.16, ph: i, pulse: 0.35 }));
  kreis(n, 0.24, (x, z, a, i) => bogen(b, [x, 0.98, z], [sin(a) * 0.42, 14.2 - (i % 4) * 1.3, cos(a) * 0.42], wy, 0.075), 0.3);
  duese(b, 0, 0, 0.9, 12.3, rnd, 0.07);
  return [wy, 13.6];
}

// Wasserspiele am Friedrichsplatz: ovales Becken im Rasen, in der Mitte ein Büschel Strahlen, vom Rand hohe Bögen zur Mitte.
function mannheim(b, pass, rnd) {
  const { F } = b;
  const wy = 0.42;
  const sz = 0.72;
  roh(b, () => F.lathe(0, 0.09, 0, [[4.03, 0], [4.03, 0.09], [3.5, 0.11]], PAL.grass[0], { seg: b.lod ? 20 : 48, sz: 0.86, ks: [0.8, 0.95, 1] }));
  wanne(b, 3.6, 0.09, wy, { t: 0.2, sz });
  duese(b, 0, 0, wy, 5.4, rnd, 0.12);
  kreis(8, 0.34, (x, z) => duese(b, x, z, wy, 3.7, rnd, 0.06), 0.2);
  kreis(b.lod ? 8 : 12, 0.7, (x, z, a) => bogen(b, [x, wy + 0.18, z * 0.85], [sin(a) * 0.36, 6.4, cos(a) * 0.3], wy, 0.045));
  kreis(b.lod ? 10 : 20, 3.12, (x, z, a) => {
    const p = [x, wy + 0.18, z * sz];
    F.cyl(p[0], wy - 0.05, p[2], 0.07, 0.05, 0.24, PAL.steel, { seg: 7 });
    bogen(b, p, [-p[0] * 0.88, 4.0, -p[2] * 0.88], wy, 0.04);
  }, 0.1);
  // niedriges Gitter um den Rasen
  roh(b, () => {
    const m = b.lod ? 12 : 28;
    kreis(m, 4.0, (x, z, a) => {
      const w = 2 * PI / m;
      F.box(x, 0.12, z * 0.86, 0.03, 0.42, 0.03, IRON);
      F.rod([x, 0.5, z * 0.86], [4.0 * sin(a + w), 0.5, 4.0 * 0.86 * cos(a + w)], 0.018, IRON, { seg: 4 });
    });
  });
  return [wy, 6.1];
}

// Höchster Frosch: die rote Giebelwand mit Bogennische, davor der niedrige Trog; die Seitenmauern fallen nach vorn ab.
function gelnhausen(b) {
  const { F } = b;
  const z0 = -1.72;
  const wy = 0.5;
  F.extrude([[-1.12, 0.09], [1.12, 0.09], [1.12, 1.86], [0, 2.72], [-1.12, 1.86]], z0 - 0.24, z0 + 0.24, STONE);
  for (const k of [-1, 1]) F.rod([k * 1.24, 1.85, z0], [0, 2.8, z0], 0.12, STONE, { seg: 6, caps: true });
  F.ball(0, 2.86, z0, 0.15, STONE, { ws: 9, hs: 6 });
  // die Nische: vertiefter Bogen mit Sims
  const bo = [];
  for (let i = 0; i <= 12; i++) bo.push([0.52 * cos(PI * i / 12), 1.38 + 0.52 * sin(PI * i / 12)]);
  F.extrude([[-0.52, 0.72], [0.52, 0.72], ...bo], z0 + 0.22, z0 + 0.26, 0x6e4a40);
  b.xf([0, 1.38, z0 + 0.26], [-PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.58, 0.075, STONE, { a0: -PI / 2, a1: PI / 2, seg: 14 }));
  for (const k of [-1, 1]) F.box(k * 0.58, 0.66, z0 + 0.24, 0.15, 0.72, 0.13, STONE);
  F.box(0, 0.86, z0 + 0.42, 1.0, 0.16, 0.46, STONE, { bottom: true });
  figureAt(b, 0, 1.02, z0 + 0.44, 0, 0.56);
  bogen(b, [0, 1.2, z0 + 0.98], [0, 0.2, 0.42], wy, 0.05);
  trog(b, 0, z0 + 1.03, 1.72, 1.02, wy, STONE, VOLL);
  for (const k of [-1, 1]) b.at(k * 1.08, 0, z0 + 0.12, 0, () => b.xf([0, 0, 0], [0, k * 0.24 - PI / 2, 0], 1, () => {
    F.extrude([[-0.05, 0.09], [3.35, 0.09], [3.35, 0.5], [2.95, 0.52], [0, 1.52], [-0.05, 1.52]], -0.15, 0.15, STONE);
  }));
  // Kopfsteine im Hof zwischen den Mauern
  if (!b.lod) roh(b, () => {
    for (let i = 0; i < 7; i++) for (let j = -4; j <= 4; j++) F.ball(j * 0.3 + (i % 2) * 0.14 - 0.07, 0.085, 0.2 + i * 0.29, 0.155, PAL.granite, { ws: 9, hs: 3, sy: 0.3, sz: 0.88, k: 0.88 + ((i + j + 8) % 3) * 0.08 });
  });
  return [wy, 3, true];
}

// De Perdsbor: Pferdetränke. Vorn der Trog aus Bruchsteinen, dahinter eine niedrige halbrunde Mauer und der Holzstock mit dem Rohr.
function hermeskeil(b) {
  const { F } = b;
  const wy = 0.72;
  const bruch = (x, y, z, r, i) => F.ball(x, y, z, r, STONE, { ws: 7, hs: 5, sy: 0.68, k: 0.82 + (i % 4) * 0.07 });
  trog(b, 0, 0.78, 3.3, 1.35, wy, STONE, VOLL);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) bruch(-1.5 + i * 0.375 + (j % 2) * 0.1, 0.24 + j * 0.24, 1.42, 0.23, i + j);
  for (const k of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) bruch(k * 1.62, 0.24 + j * 0.24, 0.3 + i * 0.34, 0.23, i + j);
  // die Mauer im Halbrund
  const n = b.lod ? 11 : 15;
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const a = PI / 2 + PI * (i + 0.5 * (j % 2)) / (n - 0.5);
    bruch(sin(a) * 2.3, 0.26 + j * 0.27, cos(a) * 2.15 + 0.12, 0.31, i + j * 2);
  }
  F.lathe(0, 0, 0.12, [[2.42, 0.09], [2.42, 0.8], [2.1, 0.8], [2.1, 0.09]], STONE, { a0: PI / 2, a1: 1.5 * PI, seg: 20, sz: 0.93, ks: [0.7, 0.9, 0.95, 0.75], top: false });
  F.box(0, 0.09, -0.22, 0.42, 1.72, 0.4, woodDark);
  F.frust(0, 1.81, -0.22, 0.5, 0.48, 0.12, 0.12, 0.24, wood);
  F.rod([0, 1.5, -0.05], [0, 1.44, 0.52], 0.09, wood, { seg: 8, caps: true });
  bogen(b, [0, 1.41, 0.55], [0, 0.02, 0.62], wy, 0.082);
  figureAt(b, 1.32, 0.09, -1.02, 0.4, 0.86);
  return [wy, 2.1, true];
}

// Fahnenträger: Achteck mit Blumen, eine sehr schlanke Säule, lange Eisenrohre auf geschwungenen Stützen.
function staufen(b) {
  const { F } = b;
  const wy = 0.98;
  stufen(b, 8, [2.62], 0.12);
  wanne(b, 2.12, 0.2, wy, { n: 8, t: 0.2 });
  F.cyl(0, 0.35, 0, 0.42, 0.38, 0.85, STONE, { seg: 8, facet: true });
  schaft(b, 1.18, 0.19, 0.15, 2.2, STONE, { aus: 2, kh: 0.3 });
  for (const a of [0, 2 * PI / 3, -2 * PI / 3]) {
    spout(b, a, 0.2, 1.72, wy, { len: 0.98, v: 0.3, pipe: 0.038 });
    b.at(0, 0, 0, a, () => {
      F.rod([0, 1.3, 0.2], [0, 1.44, 0.62], 0.02, IRON, { seg: 5 });
      F.rod([0, 1.44, 0.62], [0, 1.68, 0.86], 0.02, IRON, { seg: 5 });
      b.xf([0, 1.53, 0.42], [0, 0, PI / 2], 1, () => F.torus(0, 0, 0, 0.1, 0.018, IRON, { seg: 12, tube: 4 }));
    });
  }
  blumenkranz(b, 10, 0.62, 1.06, { g: 0.2 });
  figureAt(b, 0, 3.38, 0, 0, 1.24);
  return [wy, 4.75];
}

// Milchlingsbrunnen: graues Achteck mit Volutenpfeilern und Schrifttafel, kurzer Pfeiler, darauf groß der rote Wolfgang Schutzbar.
function mergentheim(b) {
  const { F } = b;
  const wy = 1.08;
  wanne(b, 2.38, 0.09, wy, { n: 8, t: 0.24 });
  ecken(b, 8, 2.4, () => {
    F.box(0, 0.09, 0, 0.3, 0.72, 0.22, STONE, { k: 0.94 });
    b.xf([0, 0.92, 0.04], [0, 0, PI / 2], 1, () => F.cyl(0, -0.17, 0, 0.15, 0.15, 0.34, STONE, { seg: 12, bottom: true }));
  });
  F.ball(0, 0.62, 2.21, 0.42, STONE, { ws: 14, hs: 7, sz: 0.14, sy: 0.72 });
  if (!b.lod) for (let i = -1; i <= 1; i++) F.box(0, 0.6 + i * 0.12, 2.26, 0.46 - Math.abs(i) * 0.12, 0.03, 0.02, SCHIEFER, { bottom: true });
  pfeiler(b, 0.35, 0.86, 0.78, 1.55, STONE);
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.42, 1.42, wy, { len: 0.42, v: 0.95 });
  blumenkranz(b, 12, 0.62, 1.86, { g: 0.17 });
  figureAt(b, 0, 1.9, 0, 0, 2.25);
  return [wy, 4.35];
}

// Piazza Quadrivio: die tiefe runde Wanne aus einem Stück wird nach unten schmaler, in ihr die glatte Granitsäule mit kleinen Hähnen.
function sondrio(b) {
  const { F } = b;
  stufen(b, 0, [2.55], 0.14);
  const wy = 1.24;
  F.lathe(0, 0, 0, [[1.5, 0.22], [1.72, 0.42], [2.2, 0.98], [2.36, 1.2], [2.36, 1.36], [2.1, 1.36], [2.02, 0.95], [0.3, 0.9]], STONE, { seg: b.lod ? 20 : 44, ks: [0.7, 0.82, 0.95, 1, 1.05, 0.95, 0.7, 0.7], top: false });
  b.W.pool(0, wy, 0, 2.06, SURF, { hit: 0.95, seg: b.lod ? 20 : 44 });
  F.lathe(0, 0, 0, [[0.42, 0.9], [0.4, 2.3], [0.46, 2.36], [0.46, 2.46], [0.36, 2.56], [0.05, 2.62]], STONE, { seg: 24, ks: [0.85, 1, 0.95, 1.02, 1.05, 1.05] });
  for (let i = 0; i < 4; i++) spout(b, PI / 4 + i * PI / 2, 0.38, 1.88, wy, { len: 0.2, v: 0.75, pipe: 0.028 });
  return [wy, 2.62];
}

// Fontaine des Neuf Jets: weißer Marmor. Eine Säulengruppe trägt die breite Schale, neun Strahlen fallen ins Achteck, oben der Löwe.
function ceret(b) {
  const { F } = b;
  const wy = 0.82;
  stufen(b, 8, [3.72], 0.13);
  wanne(b, 3.1, 0.2, wy, { n: 8, t: 0.24 });
  F.cyl(0, 0.35, 0, 0.98, 0.94, 0.72, STONE, { seg: 24 });
  schaft(b, 1.07, 0.2, 0.19, 1.02, STONE, { aus: 1.4, kh: 0.2 });
  kreis(6, 0.66, (x, z) => schaft(b, 1.07, 0.12, 0.11, 1.02, STONE, { x, z, aus: 1.5, kh: 0.18 }));
  F.lathe(0, 2.05, 0, [[0.9, 0], [1.52, 0.2], [1.72, 0.42], [1.74, 0.56], [1.55, 0.56], [0.5, 0.52]], STONE, { seg: b.lod ? 18 : 40, bottom: true, ks: [0.74, 0.88, 1, 1.05, 1, 0.98] });
  kreis(9, 1.72, (x, z, a) => {
    F.ball(x, 2.4, z, 0.1, STONE, { ws: 7, hs: 5 });
    bogen(b, [x + sin(a) * 0.09, 2.39, z + cos(a) * 0.09], [sin(a) * 0.72, 0.1, cos(a) * 0.72], wy, 0.036);
  });
  F.box(0, 2.56, 0, 0.66, 0.44, 0.66, STONE);
  F.box(0, 3.0, 0, 0.8, 0.08, 0.8, STONE, { bottom: true });
  figureAt(b, 0, 3.08, 0, 0, 1.05);
  return [wy, 4.05];
}

// Mittweida: weites niedriges Becken mit Reliefs, eine hohe Rundsäule, goldene Kugel und der goldene Friedensengel.
function mittweida(b) {
  const { F } = b;
  const wy = 0.68;
  wanne(b, 3.72, 0.09, wy, { n: 10, t: 0.34 });
  seiten(b, 10, 3.72, (i, w) => relief(b, 0.24, w * 0.7, 0.34, STONE, i));
  F.lathe(0, 0, 0, [[0.92, 0.15], [0.92, 0.95], [0.72, 1.05], [0.6, 1.3]], STONE, { seg: 10, facet: true, ks: [0.75, 1, 0.95, 1] });
  schaft(b, 1.3, 0.3, 0.25, 2.55, STONE, { aus: 1.8, kh: 0.4 });
  for (let i = 0; i < 4; i++) speier(b, PI / 4 + i * PI / 2, 0.8, 0.98, 0.9, wy, 0.85);
  F.ball(0, 4.07, 0, 0.27, gold, { ws: 16, hs: 10 });
  figureAt(b, 0, 4.3, 0, 0, 1.35);
  return [wy, 5.8];
}

// Marktbrunnen Nossen: rotes Achteck auf einer Stufe, der vierkantige Pfeiler wird nach oben schmal und endet stumpf.
function nossen(b) {
  const { F } = b;
  stufen(b, 8, [3.4], 0.16);
  const wy = 1.02;
  wanne(b, 2.75, 0.25, wy, { n: 8, t: 0.3 });
  F.box(0, 0.4, 0, 1.12, 1.05, 1.12, STONE, { k: 0.92 });
  F.box(0, 1.45, 0, 1.24, 0.12, 1.24, STONE, { bottom: true });
  F.frust(0, 1.57, 0, 0.98, 0.98, 0.52, 0.52, 2.5, STONE);
  for (let i = 0; i < 4; i++) b.at(0, 0, 0, i * PI / 2, () => spout(b, 0, 0.44, 1.86, wy, { len: 0.36, v: 1.0 }));
  figureAt(b, 0, 4.07, 0, 0, 0.36);
  return [wy, 4.45];
}

// Marienbrunnen Landsberg: helles gelapptes Marmorbecken auf breiten Stufen, rötlicher Pfeiler mit Muschelnischen und Köpfen.
function landsberg(b) {
  const { F } = b;
  stufen(b, 0, [4.2, 3.75], 0.12);
  const wy = 0.92;
  roh(b, () => passbecken(b, 8, 2.2, 1.24, 0.33, wy, { col: PAL.chalk, t: 0.24 }));
  F.lathe(0, 0, 0, [[0.85, 0.45], [0.85, 1.05], [0.7, 1.15], [0.6, 1.3]], STONE, { seg: 8, facet: true, ks: [0.75, 1, 0.95, 1] });
  pfeiler(b, 1.25, 0.78, 0.68, 1.9, STONE, { aus: 1.6 });
  for (let i = 0; i < 4; i++) {
    b.at(0, 0, 0, i * PI / 2, () => {
      b.xf([0, 2.35, 0.36], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.2, 0.05, STONE, { seg: 14, tube: 5 }));
      F.box(0, 1.98, 0.36, 0.38, 0.38, 0.04, 0x8a5a50, { bottom: true });
      figur(b, 'bueste', 0, 2.0, 0.4, 0, 0.5, 'stein');
    });
    speier(b, i * PI / 2, 0.42, 1.62, 1.1, wy, 0.95);
  }
  F.ball(0, 3.36, 0, 0.27, gold, { ws: 14, hs: 9 });
  figureAt(b, 0, 3.58, 0, 0, 1.7);
  return [wy, 5.45];
}

// Martinsbrunnen Illertissen: eine große runde Steinschale auf kurzem Fuß, quadratische Stufen, der Stock mit Absätzen und Kugel.
function illertissen(b) {
  const { F } = b;
  F.box(0, 0.09, 0, 5.6, 0.16, 5.6, STONE, { k: 0.88 });
  F.box(0, 0.25, 0, 4.5, 0.16, 4.5, STONE, { k: 0.96 });
  const wy = 1.12;
  F.lathe(0, 0, 0, [[1.25, 0.41], [1.2, 0.58], [1.75, 0.78], [2.42, 1.02], [2.5, 1.2], [2.26, 1.24], [2.15, 0.98], [0.4, 0.88]], STONE, { seg: b.lod ? 20 : 48, ks: [0.72, 0.8, 0.86, 0.96, 1.03, 1.03, 0.8, 0.8], top: false });
  b.W.pool(0, wy, 0, 2.2, SURF, { hit: 1.25, seg: b.lod ? 20 : 48 });
  F.box(0, 0.86, 0, 0.98, 0.84, 0.98, STONE);
  F.box(0, 1.7, 0, 0.74, 0.62, 0.74, STONE);
  F.box(0, 2.32, 0, 0.52, 0.6, 0.52, STONE);
  F.box(0, 2.92, 0, 0.66, 0.09, 0.66, STONE, { bottom: true });
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.37, 1.98, wy, { len: 0.42, v: 1.0 });
  figureAt(b, 0, 3.01, 0, 0, 0.72);
  return [wy, 3.75];
}

// Marktbrunnen Berchtesgaden: fünf hohe Stufen hinauf zum Marmorachteck, runde Säule mit gezacktem Kapitell, der Löwe.
function berchtesgaden(b) {
  const { F } = b;
  const y0 = stufen(b, 8, [4.08, 3.68, 3.28, 2.88, 2.48], 0.17);
  const wy = y0 + 0.86;
  wanne(b, 2.02, y0 - 0.02, wy, { n: 8, t: 0.2 });
  seiten(b, 8, 2.02, (i, w) => F.box(0, y0 + 0.28, 0.01, w * 0.7, 0.36, 0.04, STONE, { k: 1.06, bottom: true }));
  F.cyl(0, y0 + 0.3, 0, 0.46, 0.44, 0.75, STONE, { seg: 8, facet: true });
  schaft(b, y0 + 1.05, 0.27, 0.23, 1.5, STONE, { aus: 1.5, kh: 0.26 });
  const yk = y0 + 2.55;
  F.cyl(0, yk, 0, 0.42, 0.46, 0.16, STONE, { seg: 16, bottom: true });
  kreis(8, 0.4, (x, z, a) => b.at(x, 0, z, a, () => F.box(0, yk + 0.16, 0, 0.17, 0.17, 0.11, STONE)));
  for (let i = 0; i < 4; i++) spout(b, i * PI / 2, 0.27, y0 + 1.6, wy, { len: 0.42, v: 0.72 });
  figureAt(b, 0, yk + 0.16, 0, 0, 1.24);
  return [wy, yk + 1.5];
}

// Spenglersbrunnen: weites graues Achteck mit Reliefs, sehr schlanke Rundsäule in Absätzen, ein langes Rohr auf seiner Stütze.
function coburg(b) {
  const { F } = b;
  const wy = 0.94;
  wanne(b, 3.62, 0.09, wy, { n: 8, t: 0.26 });
  seiten(b, 8, 3.62, (i, w) => {
    F.box(0, 0.3, 0.005, w * 0.82, 0.46, 0.03, STONE, { k: 0.9, bottom: true });
    for (const k of [-1, 1]) wappen(b, k * w * 0.2, 0.54, 0.03, 0.34);
    rosette(b, 0, 0.54, 0.05, 0.12);
  });
  F.cyl(0, 0.3, 0, 0.52, 0.46, 0.95, STONE, { seg: 16 });
  F.lathe(0, 0, 0, [[0.38, 1.25], [0.3, 1.38], [0.27, 2.2], [0.36, 2.26], [0.36, 2.36], [0.2, 2.44], [0.17, 3.16], [0.26, 3.22], [0.26, 3.32], [0.13, 3.4], [0.12, 3.92], [0.24, 4.04], [0.24, 4.12]], STONE, { seg: 14, ks: [0.9, 1, 1, 0.95, 1.03, 1, 1, 0.95, 1.03, 1, 1, 0.95, 1.05] });
  for (const k of [-1, 1]) {
    const a = k * 1.15;
    spout(b, a, 0.27, 1.86, wy, { len: 1.62, v: 0.35, pipe: 0.042 });
    // die Stütze steht im Becken
    F.rod([sin(a) * 1.35, 0.55, cos(a) * 1.35], [sin(a) * 1.35, 1.8, cos(a) * 1.35], 0.032, IRON, { seg: 6 });
    F.rod([sin(a) * 1.35, 1.35, cos(a) * 1.35], [sin(a) * 1.72, 1.8, cos(a) * 1.72], 0.022, IRON, { seg: 5 });
  }
  figureAt(b, 0, 4.12, 0, 0, 0.88);
  return [wy, 5.05];
}

// Brezelbrunnen: Achteck mit den Zeichen der Zünfte auf drei runden Stufen, hohe Rundsäule, obenauf der Bub.
function speyer(b) {
  const { F } = b;
  stufen(b, 0, [3.85, 3.35, 2.85], 0.15);
  const wy = 1.36;
  wanne(b, 2.2, 0.54, wy, { n: 8, t: 0.22 });
  seiten(b, 8, 2.2, (i, w) => {
    F.box(0, 0.76, 0.005, w * 0.72, 0.48, 0.03, STONE, { k: 0.88, bottom: true });
    // vorn die Brezel, daneben abwechselnd Rad, Schere, Hammer
    b.at(0, 1.0, 0.05, 0, () => {
      if (i % 4 === 0) {
        for (const k of [-1, 1]) b.xf([k * 0.1, 0.03, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.1, 0.028, STONE, { seg: 12, tube: 4 }));
        F.rod([-0.12, -0.1, 0], [0.12, -0.1, 0], 0.028, STONE, { seg: 5, caps: true });
      } else if (i % 4 === 1) rosette(b, 0, 0, 0, 0.16);
      else if (i % 4 === 2) for (const k of [-1, 1]) F.rod([k * 0.13, -0.17, 0], [-k * 0.13, 0.17, 0], 0.026, STONE, { seg: 5, caps: true });
      else {
        F.rod([0, -0.18, 0], [0, 0.12, 0], 0.024, STONE, { seg: 5, caps: true });
        F.box(0, 0.07, 0, 0.26, 0.11, 0.05, STONE, { bottom: true });
      }
    });
  });
  F.cyl(0, 0.75, 0, 0.52, 0.46, 0.92, STONE, { seg: 16 });
  schaft(b, 1.67, 0.3, 0.27, 2.2, STONE, { aus: 1.7, kh: 0.36 });
  for (let i = 0; i < 4; i++) spout(b, PI / 4 + i * PI / 2, 0.3, 2.3, wy, { len: 0.44, v: 0.78 });
  figureAt(b, 0, 3.87, 0, 0, 1.32);
  return [wy, 5.3];
}

// Ringelnatzbrunnen: rötlicher Granit, Achteck auf Stufen, dicker runder Pfeiler mit einem Band aus Würfeln: Bronzetafeln
// wechseln mit Gesichtern unter Matrosenmützen, die Wasser speien.
function wurzen(b) {
  const { F } = b;
  stufen(b, 8, [2.68, 2.42, 2.16], 0.13);
  const wy = 0.98;
  wanne(b, 1.86, 0.48, wy, { n: 8, t: 0.2 });
  F.cyl(0, 0.62, 0, 0.62, 0.6, 1.02, STONE, { seg: 24 });
  kreis(8, 0.62, (x, z, a, i) => b.at(x, 0, z, a, () => {
    F.box(0, 1.64, -0.12, 0.47, 0.56, 0.36, i % 2 ? STONE : BRONZE, { k: 0.95, bottom: true });
    if (i % 2) erz(b, 'bronze', () => {
      F.ball(0, 1.88, 0.07, 0.17, grau(192), { ws: 9, hs: 6, sz: 0.7 });
      F.cyl(0, 1.98, 0.05, 0.15, 0.21, 0.1, grau(144), { seg: 10, bottom: true });
      F.ball(0, 1.87, 0.2, 0.035, grau(216), { ws: 6, hs: 4 });
      for (const k of [-1, 1]) F.ball(k * 0.06, 1.92, 0.18, 0.02, CITY.ink, { ws: 5, hs: 3 });
    });
    else erz(b, 'bronze', () => relief(b, 1.69, 0.38, 0.46, grau(208), i));
  }));
  kreis(4, 0.84, (x, z, a) => bogen(b, [x, 1.8, z], [sin(a) * 0.62, 0.15, cos(a) * 0.62], wy, 0.028), PI / 4);
  F.cyl(0, 2.2, 0, 0.72, 0.66, 0.16, STONE, { seg: 24, bottom: true });
  figureAt(b, 0, 2.36, 0, 0, 1.6);
  return [wy, 4.15];
}

// St.-Michaels-Brunnen: vorn die dicke runde Steinschale, dahinter auf kurzer Säule der bronzene Michael mit spitzen, steilen Flügeln.
function muenster(b) {
  const { F } = b;
  const wy = 0.86;
  F.lathe(0, 0, 0.72, [[1.75, 0.09], [1.82, 0.3], [2.3, 0.62], [2.42, 0.82], [2.34, 0.98], [1.92, 0.98], [1.82, 0.62], [0.05, 0.56]], STONE, { seg: b.lod ? 20 : 48, ks: [0.7, 0.8, 0.94, 1.02, 1.05, 1, 0.82, 0.8], top: false });
  b.W.pool(0, wy, 0.72, 1.88, SURF, { hit: 0.8, seg: b.lod ? 20 : 48, c: [0, 0.72] });
  F.cyl(0, 0.09, -2.38, 0.78, 0.74, 0.34, STONE, { seg: 24 });
  F.cyl(0, 0.43, -2.38, 0.56, 0.5, 1.02, STONE, { seg: 24 });
  F.cyl(0, 1.45, -2.38, 0.66, 0.66, 0.12, STONE, { seg: 24, bottom: true });
  // das Wasser quillt in der Mitte der Schale auf
  F.cyl(0, 0.56, 0.72, 0.17, 0.12, 0.52, STONE, { seg: 12 });
  kreis(7, 0.07, (x, z, a) => bogen(b, [x, 1.08, 0.72 + z], [sin(a) * 0.72, 1.75, cos(a) * 0.72], wy, 0.034));
  figureAt(b, 0, 1.57, -2.38, 0, 2.35);
  return [wy, 4.5];
}

// Bornschorsch: hoher runder Trog aus Bruchstein mit Eisenklammern, kurzer Sockel mit Grün und Eisenring, der rote Georg mit dem Drachen.
function schlitz(b) {
  const { F } = b;
  const wy = 1.22;
  wanne(b, 2.55, 0.09, wy, { n: 12, t: 0.32 });
  for (let j = 0; j < 3; j++) seiten(b, 12, 2.56, (i, w) => {
    const u = (j % 2 ? 0.16 : -0.12) * w;
    F.rbox(u - w * 0.24, 0.22 + j * 0.31, 0.03, w * 0.46, 0.28, 0.09, 0.04, STONE, { k: 0.84 + ((i + j) % 4) * 0.06, bottom: true });
    F.rbox(u + w * 0.25, 0.22 + j * 0.31, 0.03, w * 0.44, 0.28, 0.09, 0.04, STONE, { k: 0.86 + ((i * 3 + j) % 4) * 0.06, bottom: true });
  });
  for (const y of [0.52, 1.02]) F.torus(0, y, 0, 2.62, 0.034, IRON, { seg: 36, tube: 5 });
  ecken(b, 12, 2.4, () => F.box(0, wy + 0.03, 0, 0.32, 0.035, 0.07, IRON));
  F.box(0, 0.4, 0, 0.94, 1.22, 0.94, STONE);
  F.box(0, 1.62, 0, 1.12, 0.12, 1.12, STONE, { bottom: true });
  roh(b, () => {
    kreis(12, 0.68, (x, z, a, i) => F.ball(x, 1.42, z, 0.2, leaf, { ws: 7, hs: 4, sy: 0.7, k: 0.9 + (i % 3) * 0.07 }));
    F.torus(0, 1.6, 0, 0.88, 0.028, IRON, { seg: 24, tube: 5 });
    for (let i = 0; i < 4; i++) F.rod([sin(PI / 4 + i * PI / 2) * 0.6, 1.66, cos(PI / 4 + i * PI / 2) * 0.6], [sin(PI / 4 + i * PI / 2) * 0.88, 1.6, cos(PI / 4 + i * PI / 2) * 0.88], 0.022, IRON, { seg: 5 });
  });
  for (const k of [-1, 1]) spout(b, k * PI / 2, 0.47, 1.52 - 0.02, wy, { len: 0.6, v: 0.72 });
  figureAt(b, 0, 1.74, -0.08, 0, 2.3);
  roh(b, () => {
    // der Drache windet sich vor seinen Füßen
    const R = 0xa8604e;
    F.rod([-0.5, 1.86, 0.1], [-0.1, 1.88, 0.42], 0.1, R, { seg: 7, r1: 0.14 });
    F.rod([-0.1, 1.88, 0.42], [0.42, 1.92, 0.34], 0.14, R, { seg: 7, r1: 0.1 });
    F.ball(-0.1, 1.88, 0.42, 0.14, R, { ws: 8, hs: 5 });
    F.rod([0.42, 1.92, 0.34], [0.56, 2.2, 0.36], 0.1, R, { seg: 7, r1: 0.08 });
    F.ball(0.42, 1.92, 0.34, 0.1, R, { ws: 8, hs: 5 });
    F.ball(0.57, 2.26, 0.42, 0.12, R, { ws: 8, hs: 5, sz: 1.5 });
    for (const k of [-1, 1]) F.ball(0.57 + k * 0.06, 2.34, 0.44, 0.028, CITY.ink, { ws: 5, hs: 3 });
    F.rod([-0.5, 1.86, 0.1], [-0.6, 2.12, -0.02], 0.1, R, { seg: 6, r1: 0.02 });
  });
  return [wy, 4.35];
}

// Uhrmacherbrunnen: der ausgehöhlte Baumstamm als langer Trog, dahinter der hohe Holzstock, obenauf der geschnitzte Uhrenträger.
function titisee(b) {
  const { F } = b;
  const wy = 0.86;
  const H = 0x9a6b42;
  const L = 5.2;
  // der Stamm liegt quer auf zwei Böcken; seine Oberseite ist ausgehöhlt
  const prof = [];
  for (let i = 0; i <= 10; i++) prof.push([cos(PI + PI * i / 10) * 0.56, 0.9 + sin(PI + PI * i / 10) * 0.58]);
  b.at(0, 0, 0.72, PI / 2, () => {
    F.extrude([...prof, [0.44, 0.94], [0.4, 0.62], [-0.4, 0.62], [-0.44, 0.94]], -L / 2 + 0.2, L / 2 - 0.2, H);
    for (const k of [-1, 1]) F.extrude([...prof, [0.5, 0.96], [-0.5, 0.96]], k * (L / 2 - 0.1) - 0.1, k * (L / 2 - 0.1) + 0.1, PAL.wood);
  });
  b.W.poolRect(0, wy, 0.72, L - 0.42, 0.84, SURF);
  for (const x of [-1.7, 1.7]) F.box(x, 0.09, 0.72, 0.36, 0.34, 1.16, woodDark);
  F.box(0, 0.09, -0.42, 0.52, 2.35, 0.5, H);
  F.box(0, 2.44, -0.42, 0.74, 0.12, 0.72, woodDark, { bottom: true });
  for (const y of [0.62, 1.96]) F.box(0, y, -0.42, 0.58, 0.07, 0.56, IRON, { bottom: true });
  F.rod([0, 1.52, -0.2], [0, 1.44, 0.36], 0.05, IRON, { seg: 8, caps: true });
  bogen(b, [0, 1.41, 0.38], [0, 0.03, 0.72], wy, 0.042);
  figureAt(b, 0, 2.56, -0.42, 0, 1.72);
  return [wy, 4.4, true];
}

// Marktbrunnen Darmstadt: weites rundes Becken mit Girlanden und Blumen, der schlanke Obelisk steht auf Kugeln.
function darmstadt(b) {
  const { F } = b;
  stufen(b, 0, [4.08], 0.13);
  const wy = 0.98;
  wanne(b, 3.45, 0.2, wy, { t: 0.32 });
  kreis(12, 3.47, (x, z, a) => b.at(x, 0, z, a, () => {
    rosette(b, 0, 0.8, 0, 0.09);
    for (const k of [-1, 1]) {
      F.rod([k * 0.86, 0.74, -0.09], [k * 0.45, 0.56, 0.0], 0.05, STONE, { seg: 5 });
      F.rod([k * 0.45, 0.56, 0.0], [k * 0.06, 0.74, 0.02], 0.05, STONE, { seg: 5 });
    }
  }));
  blumenkranz(b, 20, 3.0, wy + 0.0, { g: 0.2 });
  F.box(0, 0.3, 0, 1.55, 0.95, 1.55, STONE, { k: 0.92 });
  F.box(0, 1.25, 0, 1.72, 0.1, 1.72, STONE, { bottom: true });
  F.box(0, 1.35, 0, 1.05, 0.95, 1.05, STONE);
  F.box(0, 2.3, 0, 1.24, 0.12, 1.24, STONE, { bottom: true });
  for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) F.ball(x, 2.55, z, 0.15, STONE, { ws: 10, hs: 7 });
  F.box(0, 2.68, 0, 0.82, 0.12, 0.82, STONE, { bottom: true });
  F.frust(0, 2.8, 0, 0.64, 0.64, 0.3, 0.3, 3.35, STONE);
  F.frust(0, 6.15, 0, 0.3, 0.3, 0.02, 0.02, 0.3, STONE);
  for (let i = 0; i < 4; i++) speier(b, i * PI / 2, 0.54, 1.86, 1.4, wy, 1.05);
  return [wy, 6.45];
}

// Seepferd mit Fischschwanz: Brust, Hals, Kopf und erhobene Vorderhufe, hinten rollt sich der Schwanz.
function seeross(b, x, y, z, ry, s) {
  erz(b, 'dunkel', () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const C = grau(176);
    const seg = b.lod ? 5 : 8;
    const stab = (p, q, r, r1) => {
      F.rod(p, q, r, C, { r1, seg });
      F.ball(...q, r1, C, { ws: seg, hs: 4 });
    };
    F.ball(0, 0.5, 0.1, 0.3, C, { ws: 10, hs: 6, sy: 1.15 });
    stab([0, 0.62, 0.2], [0, 1.12, 0.42], 0.23, 0.14);
    stab([0, 1.12, 0.42], [0, 1.0, 0.76], 0.15, 0.09);
    for (const k of [-1, 1]) {
      F.cyl(k * 0.07, 1.2, 0.36, 0.045, 0.006, 0.15, C, { seg: 5 });
      stab([k * 0.17, 0.5, 0.3], [k * 0.21, 0.66, 0.7], 0.095, 0.07);
      stab([k * 0.21, 0.66, 0.7], [k * 0.21, 0.4, 0.84], 0.07, 0.055);
    }
    for (let i = 0; i < 4; i++) F.ball(0, 0.78 + i * 0.14, 0.1 + i * 0.07, 0.1, grau(138), { ws: 6, hs: 4, sx: 0.5 });
    stab([0, 0.42, -0.05], [0, 0.26, -0.5], 0.28, 0.2);
    stab([0, 0.26, -0.5], [0, 0.5, -0.86], 0.2, 0.12);
    stab([0, 0.5, -0.86], [0, 0.88, -0.78], 0.12, 0.06);
    for (const k of [-1, 1]) F.ball(k * 0.15, 0.98, -0.76, 0.15, grau(200), { ws: 7, hs: 4, sy: 0.4, sz: 0.6 });
  })));
}
// Mendebrunnen: großes gelapptes Granitbecken, hoher gestufter Sockel mit Tritonen, vier Seerosse mit Reitern, Obelisk mit goldenem Stern.
function leipzig(b) {
  const { F } = b;
  const wy = 0.72;
  passbecken(b, 8, 2.62, 1.42, 0.09, wy, { t: 0.28 });
  F.box(0, 0.25, 0, 2.5, 0.75, 2.5, STONE, { k: 0.86 });
  F.box(0, 1.0, 0, 2.0, 0.62, 2.0, STONE, { k: 0.94 });
  F.box(0, 1.62, 0, 1.3, 0.72, 1.3, STONE);
  F.box(0, 2.34, 0, 1.5, 0.12, 1.5, STONE, { bottom: true });
  F.frust(0, 2.46, 0, 0.78, 0.78, 0.4, 0.4, 3.0, STONE);
  F.frust(0, 5.46, 0, 0.4, 0.4, 0.05, 0.05, 0.32, STONE);
  roh(b, () => {
    F.cyl(0, 5.74, 0, 0.03, 0.03, 0.2, gold, { seg: 6 });
    F.ball(0, 6.04, 0, 0.1, gold, { ws: 8, hs: 5 });
    for (let i = 0; i < 6; i++) F.rod([0, 6.04, 0], [0.24 * sin(i * PI / 3), 6.04 + 0.24 * cos(i * PI / 3), 0], 0.055, gold, { r1: 0.008, seg: 5 });
  });
  kreis(4, 2.02, (x, z, a) => {
    seeross(b, x, 0.72, z, a, 1.12);
    figur(b, 'kind', x * 0.9, 1.42, z * 0.9, a, 0.95);
    bogen(b, [sin(a) * 2.96, 1.8, cos(a) * 2.96], [sin(a) * 0.35, 0.25, cos(a) * 0.35], wy, 0.032);
    F.cyl(x, 0.3, z, 0.6, 0.5, 0.52, STONE, { seg: 10, k: 0.9 });
  }, PI / 4);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2;
    figur(b, 'oceanus', sin(a) * 0.82, 1.62, cos(a) * 0.82, a, 1.2);
    speier(b, a, 1.27, 0.86, 1.3, wy, 0.75);
  }
  return [wy, 6.3];
}

// Marktplatz Warstein: zwei quadratische Ebenen aus bronzefarbenem Edelstahl. Das Wasser steht flach auf der oberen und fällt
// in die untere; 15 Düsen spielen darauf.
function warstein(b, pass, rnd) {
  const { F } = b;
  roh(b, () => {
    const [E, D] = [0xa57a45, 0x7c5a34];
    F.box(0, 0.09, 0.28, 5.2, 0.42, 5.2, D);
    for (const k of [-1, 1]) {
      F.box(k * 2.55, 0.51, 0.28, 0.1, 0.1, 5.2, E);
      F.box(0, 0.51, 0.28 + k * 2.55, 5.0, 0.1, 0.1, E);
    }
    F.box(0, 0.51, -0.92, 3.1, 0.52, 2.5, E);
    for (const k of [-1, 1]) F.box(k * 1.5, 1.03, -0.92, 0.1, 0.1, 2.5, E);
    F.box(0, 1.03, -2.12, 2.9, 0.1, 0.1, E);
    F.box(0, 1.0, 0.36, 3.1, 0.05, 0.12, D, { bottom: true });
  });
  const unten = 0.57;
  const oben = 1.09;
  // (die untere Fläche liegt wie ein U um den Block der oberen: ein Netz, damit nirgends eine Naht übers Wasser läuft)
  const U = [[-2.5, -2.22, 0], [-2.5, 2.78, 0], [2.5, 2.78, 0], [2.5, -2.22, 0], [1.55, -2.22, 0], [1.55, 0.33, 0], [-1.55, 0.33, 0], [-1.55, -2.22, 0],
    [-2.025, -1.74, 0.475], [-2.025, 0.33, 0.475], [-1.28, 1.55, 1.22], [1.28, 1.55, 1.22], [2.025, 0.33, 0.475], [2.025, -1.74, 0.475], [-2.5, 0.8, 0], [2.5, 0.8, 0]];
  b.W.poolNetz(0, unten, 0, U, [7, 0, 8, 0, 14, 9, 0, 9, 8, 14, 1, 10, 14, 10, 9, 6, 7, 8, 6, 8, 9, 6, 9, 10, 1, 2, 11, 1, 11, 10, 5, 6, 10, 5, 10, 11,
    3, 4, 13, 2, 15, 11, 15, 12, 11, 15, 3, 12, 3, 13, 12, 4, 5, 13, 5, 12, 13, 5, 11, 12], 1.22, SURF, { hit: 1.4, rings: 0.6, c: [0, 0.4] });
  b.W.poolRect(0, oben, -0.84, 2.9, 2.44, SURF);
  const n = b.lod ? 9 : 19;
  for (let i = 0; i < n; i++) bogen(b, [-1.38 + (2.76 * i) / (n - 1), oben + 0.0, 0.42], [0, 0.02, 0.34], unten, 0.07);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) duese(b, -1.1 + i * 0.55, -1.75 + j * 0.62, oben, 0.62 + 0.3 * (2 - Math.abs(i - 2)) * 0.6, rnd, 0.026);
  return [unten, 2.2];
}

// Leonorenquelle: Wand aus Naturschiefer, davor der Brunnen aus einem Basaltblock mit Zapfhahn, darüber das schräge, schwebende
// Dach auf schlanken dunklen Stützen, seitlich eine Holzbank (Entwurf der Architekten, siehe plan/BRUNNEN.md).
function badsalzig(b) {
  const { F } = b;
  const wy = 0.62;
  // Schieferwand in Lagen
  for (let j = 0; j < 9; j++) {
    const n = 4 + (j % 2);
    for (let i = 0; i < n; i++) {
      const w = 2.5 / n;
      F.box(-1.25 + w * (i + 0.5), 0.09 + j * 0.245, -1.15, w - 0.012, 0.235, 0.3 + 0.03 * ((i + j) % 2), SCHIEFER, { k: 0.86 + ((i * 2 + j) % 5) * 0.07, bottom: true });
    }
  }
  // Basaltblock mit Wandplatte und Hahn
  F.box(0.28, 0.09, -0.92, 0.82, 1.62, 0.18, PAL.darkMetal);
  trog(b, 0.28, -0.42, 0.94, 0.82, wy, PAL.darkMetal);
  figureAt(b, 0.28, 1.16, -0.82, 0, 0.17);
  bogen(b, [0.28, 1.15, -0.33], [0, 0.05, 0.12], wy, 0.026);
  // das Dach steigt nach vorn an
  for (const k of [-1, 1]) {
    F.box(k * 1.3, 0.09, 0.85, 0.075, 2.62, 0.075, IRON);
    F.box(k * 1.3, 2.28, -1.15, 0.075, 0.16, 0.075, IRON);
  }
  b.xf([0, 2.58, -0.12], [-0.135, 0, 0], 1, () => {
    b.dach(() => F.box(0, 0, 0, 2.95, 0.11, 2.55, PAL.steel, { bottom: true }));
    F.box(0, -0.035, 0, 2.8, 0.035, 2.42, wood, { bottom: true, top: false });
  });
  // Bank an der Seite
  for (const z of [-0.5, 0.3]) F.box(-0.92, 0.09, z, 0.34, 0.36, 0.08, IRON);
  for (let i = 0; i < 3; i++) F.box(-1.05 + i * 0.13, 0.45, -0.1, 0.11, 0.05, 1.15, wood, { bottom: true });
  return [wy, 2.95, true];
}

export const ORIGINALE2 = {
  Genf: genf, Hamburg: hamburg, Hannover: hannover, Mannheim: mannheim, Gelnhausen: gelnhausen, Hermeskeil: hermeskeil,
  'Staufen im Breisgau': staufen, 'Verwaltungsgemeinschaft Bad Mergentheim': mergentheim,
  'Comunità montana della Valtellina di Sondrio': sondrio, Céret: ceret, Mittweida: mittweida, Nossen: nossen,
  'Landsberg am Lech': landsberg, Illertissen: illertissen, Berchtesgaden: berchtesgaden, Coburg: coburg, Speyer: speyer,
  Wurzen: wurzen, Münster: muenster, Schlitz: schlitz, 'Titisee-Neustadt': titisee, Darmstadt: darmstadt, Leipzig: leipzig,
  Warstein: warstein, 'Bad Salzig': badsalzig,
};
