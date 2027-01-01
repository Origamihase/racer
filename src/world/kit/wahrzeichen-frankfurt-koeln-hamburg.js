// Stadt-Baukasten, Teil Wahrzeichen: Frankfurt am Main (Skyline, Römer, Eiserner Steg), Köln (Dom, Hohenzollernbrücke) und Hamburg (Michel,
// Elbphilharmonie, Containerbrücken und Hafen).
// Aus landmarks.js gelöst; dieselben Regeln wie dort (Kopf von landmarks.js), angemeldet mit landmark()
// (wahrzeichen-liste.js) in der Reihenfolge, in der landmarks.js die Teile lädt.
import { PAL, CITY, GLAS_FERN, mix } from './citycore.js';
import { arch, archWin, clock } from './town.js';
import { TAU, chamfer, rrect, ngon, circle, halfDisc, grow, move, loft, prism, spire, bands, fensterband, slots, mast, GLASS, WATER, QUAY } from './wahrzeichen-formen.js';
import { koelnerDom, domstein } from './wahrzeichen-koeln.js';
import { landmark } from './wahrzeichen-liste.js';

// =============================================================================================================
// Frankfurt am Main: Skyline („Mainhattan“), Römer, Eiserner Steg
// =============================================================================================================
// Die Skyline nach research/landmarks/frankfurt: Reihenfolge von Süden (vom Main aus) gesehen, Höhen × 0,85, Breiten
// wie echt, die Abstände zusammengeschoben (sonst wäre das Stück 1,6 km breit). Jeder Turm trägt seine Krone in
// voller Größe, damit man ihn auf 1–2 km an Umriss und Farbe erkennt.

/** Messeturm („Bleistift“): rotbrauner Granit, Ecken treppenartig eingezogen, oben Zylinder und spitze Pyramide. */
function messeturm(b) {
  const { F, G } = b;
  const near = !b.lod;
  const red = 0xa9503f;
  F.box(0, 0, 0, 54, 20, 54, 0x9c4a3c);
  prism(F, rrect(40, 40, 1.5, 2), 20, 62, red, { smooth: 0.8, g: [0.86, 0.95] });
  // Mittelteil: Ecken in zwei Stufen eingezogen (Zikkurat)
  const mid = stepCorners(20, 3);
  prism(F, mid, 62, 150, red, { g: [0.95, 1.02] });
  const cyl = circle(18, near ? 28 : 16);
  prism(F, cyl, 150, 184, mix(red, 0xffffff, 0.06), { smooth: 0.8 });
  // Pyramide: hellgraues Blech, etwas steiler als 45°
  spire(F, chamfer(34, 34), 184, 214, 0xe2ddd8, { g: [0.9, 1.08], bottom: true });
  F.cyl(0, 214, 0, 0.35, 0.1, 5, 0xd8d2cc, { seg: 4 });
  // Fensterschlitze als senkrechte Streifen
  const slot = 0x5b6880;
  slots(b, rrect(54, 54, 0.1, 1), 8, 16, near ? 4 : 8, near ? 1.4 : 2.6, slot, { margin: 4 });
  slots(b, rrect(40, 40, 1.5, 2), 22, 61, near ? 4 : 8, near ? 1.4 : 2.6, slot, { margin: 4 });
  slots(b, mid, 64, 148, near ? 4 : 8, near ? 1.4 : 2.6, slot, { margin: 2.5, min: 9 });
  bands(b, cyl, 152, 182, near ? 4 : 8, near ? 1.6 : 3, slot, { smooth: 0.8 });
  if (near) {
    // Stufen des Mittelteils bekommen dunkle Fugen, damit man sie aus der Ferne liest
    bands(b, rrect(54, 54, 0.1, 1), 17.5, 18.5, 4, 1, 0x8f4538, { e: 0.06, licht: false });
    G.box(0, 0.2, 27.1, 12, 6, 0.3, GLASS);
  }
  return { w: 54, d: 54, h: 219 };
}

/** Grundriss mit treppenartig eingezogenen Ecken: Quadrat 2a, je Ecke zwei Stufen der Tiefe s. */
function stepCorners(a, s) {
  const q = [[a - 2 * s, -a], [a - 2 * s, -a + s], [a - s, -a + s], [a - s, -a + 2 * s], [a, -a + 2 * s]];
  const out = [];
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2;
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    // Viertel drehen: (x, z) → (x c − z s, x s + z c), der Reihe nach ergibt das einen geschlossenen Umriss
    for (const [x, z] of q) out.push([x * c - z * sn, x * sn + z * c]);
  }
  return out;
}

/** Tower 185: hohe helle Scheibe, durch ein rundes Glasrückgrat geteilt, auf einem Hufeisen-Sockel. */
function tower185(b) {
  const { F } = b;
  const near = !b.lod;
  const alu = 0xaebfd2;
  const H = 170;
  // Hufeisen-Sockel, offen nach vorn
  const u = [[-30, 6], [-30, -38], [30, -38], [30, 6], [20, 6], [20, -26], [-20, -26], [-20, 6]];
  prism(F, u, 0, 18, 0xcfc3b0, { g: [0.88, 1] });
  for (const sx of [-1, 1]) {
    const half = rrect(20, 30, 2.5, 2, sx * 13, -16);
    prism(F, half, 0, H, alu, { smooth: 0.8, g: [0.86, 1.04] });
    bands(b, half, 20, H - 2, near ? 4.6 : 9.2, near ? 1.6 : 3, 0x7f93a8);
  }
  // Rückgrat vorn und hinten: halbe Glaszylinder in der Fuge, wölben sich vor die Fronten
  for (const [z, dir] of [[-1, 1], [-31, -1]]) prism(F, halfDisc(6.5, near ? 8 : 4, 0, z, dir), 0, H + 3, 0x7fa4c4, { smooth: 0.6 });
  F.box(0, H, -16, 38, 0.8, 26, 0xc9ced4);
  return { w: 60, d: 44, h: H + 3 };
}

/** Westendstraße 1 („Kronenhochhaus“): heller Granit, Fächer aus elf Strahlen als Krone. */
function kronenhochhaus(b) {
  const { F } = b;
  const near = !b.lod;
  const cream = 0xe9dcc4;
  F.box(0, 0, -16, 40, 18, 40, 0xd9c7ac);
  const shaft = rrect(30, 30, 2.5, 2, 0, -16);
  prism(F, shaft, 18, 150, cream, { smooth: 0.8, g: [0.9, 1.04] });
  prism(F, rrect(27, 27, 2, 2, 0, -16), 150, 156, cream);
  prism(F, rrect(24, 24, 2, 2, 0, -16), 156, 161, cream);
  bands(b, shaft, 21, 148, near ? 4 : 8, near ? 1.8 : 3.4, 0x6d7e93);
  // Krone: elf spitze Strahlen fächern sich über dem Dach in einem Halbkreis (zur Schauseite hin)
  const n = near ? 11 : 6;
  const cx = 0;
  const cy = 159;
  const cz = -16;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (0.06 + (0.88 * i) / (n - 1));
    const dx = -Math.cos(a);
    const dy = Math.sin(a);
    const r0 = 6;
    const len = 17;
    const t = near ? 1.5 : 2.2;
    const A = [cx + dx * r0, cy + dy * r0, cz];
    const tip = [cx + dx * (r0 + len), cy + dy * (r0 + len) * 0.85, cz + 1.5];
    // Strahl als flacher Keil: zwei Dreiecke vorn, zwei hinten
    const px = -dy * t;
    const py = dx * t;
    const L = [A[0] + px, A[1] + py, cz + 1.2];
    const Rr = [A[0] - px, A[1] - py, cz + 1.2];
    const Lb = [A[0] + px, A[1] + py, cz - 1.2];
    const Rb = [A[0] - px, A[1] - py, cz - 1.2];
    F.tri(L, Rr, tip, 0xf2f2f4);
    F.tri(Rb, Lb, tip, 0xe2e2e6);
    F.tri(Lb, L, tip, 0xe8e8ec, { k: 0.95 });
    F.tri(Rr, Rb, tip, 0xe8e8ec, { k: 0.95 });
  }
  return { w: 40, d: 40, h: 176 };
}

/** Trianon: schlankes Dreiecksprisma mit feinen senkrechten Streifen, oben ein umgedrehter Pyramidenstumpf. */
function trianon(b) {
  const { F } = b;
  const near = !b.lod;
  const H = 150;
  const R = 28;
  const tri = ngon(3, R, Math.PI / 2, 3, near ? 2 : 1, 0, -14);
  F.box(0, 0, -14, 46, 12, 40, 0xbfb5a5);
  prism(F, tri, 12, H, 0xcdbfa9, { smooth: 0.8, g: [0.9, 1.05] });
  slots(b, ngon(3, R, Math.PI / 2, 0, 0, 0, -14), 14, H - 2, near ? 2.6 : 5.2, near ? 1 : 2, 0x6f8296, { margin: 5 });
  // Eckprismen, ein Stück höher
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * TAU) / 3;
    prism(F, ngon(3, 6, a, 0, 0, Math.cos(a) * (R - 5.5), -14 + Math.sin(a) * (R - 5.5)), H, H + 6, 0xcdbfa9);
  }
  // Krone: Trichter nach außen, flacher Deckel
  loft(F, [[ngon(3, R - 6, Math.PI / 2, 0, 0, 0, -14), H], [ngon(3, R * 1.22, Math.PI / 2, 0, 0, 0, -14), H + 13]], 0x4c566a, { capCol: 0x5c6678 });
  return { w: 46, d: 44, h: H + 13 };
}

/** Zwillingstürme (Deutsche Bank): zwei Spiegelglas-Scheiben mit abgeschrägten Ecken, gegeneinander versetzt. */
function zwillinge(b) {
  const { F } = b;
  const near = !b.lod;
  const H = 132;
  prism(F, chamfer(66, 40, 6, 0, -22), 0, 14, 0xc9c6be, { g: [0.9, 1] });
  for (const [x, z] of [[-15, -14], [15, -26]]) {
    const pts = chamfer(26, 24, 6.5, x, z);
    prism(F, pts, 14, H, 0x6f9bb0, { g: [0.8, 1.08] });
    bands(b, pts, 16, H - 1, near ? 5.25 : 10.5, near ? 0.8 : 1.4, 0xdfe8ec, { e: 0.06 });
    F.box(x, H, z, 18, 1.4, 16, 0xb8bec4);
  }
  return { w: 66, d: 42, h: H + 1.4 };
}

/** Skyper: Viertelkreis-Turm, die runde Seite schaut nach Südosten; daneben die alte Villa mit Schieferdach. */
function skyper(b) {
  const { F, G } = b;
  const near = !b.lod;
  const R = 34;
  const H = 128;
  const ring = [[-R / 2, -R / 2 - 4]];
  const n = near ? 14 : 7;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (Math.PI / 2);
    ring.push([-R / 2 + Math.cos(t) * R, -R / 2 - 4 + Math.sin(t) * R]);
  }
  // Dach schräg angeschnitten: zur runden Seite hin 7 m niedriger
  const top = (x, z) => H - 7 * Math.min(1, Math.hypot(x + R / 2, z + R / 2 + 4) / R);
  loft(F, [[ring, 0], [ring, top]], 0x8fb0cc, { smooth: 0.8, g: [0.84, 1.06] });
  for (let y = 6; y < H - 10; y += near ? 5.4 : 10.8) fensterband(b, grow(ring, 0.08), y, y + (near ? 0.7 : 1.3), Math.floor((y - 6) / 10.8), 0xe3e8ea, { smooth: 0.8 });
  // Villa mit Walmdach links neben dem Turm. (Sie stand zur Hälfte im Turm: Hausecke und Dach ragten aus dem Glas – Code-Audit 11)
  b.at(-R / 2 - 10, 0, 6, 0, () => {
    F.box(0, 0, 0, 18, 11, 12, 0xeadfc8);
    b.hip(0, 11, 0, 18, 12, 4.5, 0x7c8696, { oe: 0.6 });
    if (near) for (let i = 0; i < 4; i++) for (const y of [2, 6.5]) G.rect((i - 1.5) * 4.3, y, 6.02, 1.4, 2.2, GLASS);
  });
  return { w: 54, d: 42, h: H };
}

/** Silberturm: breiter, ruhiger Körper mit silbernen Bändern und dunklen Fensterbändern. */
function silberturm(b) {
  const { F } = b;
  const near = !b.lod;
  const H = 141;
  const pts = chamfer(46, 30, 4, 0, -15);
  prism(F, pts, 0, H, 0xc4c9cf, { g: [0.86, 1.06] });
  bands(b, pts, 3, H - 2, near ? 4.4 : 8.8, near ? 2 : 4, 0x4a5664);
  F.box(30, 0, -12, 18, 22, 22, 0xbdb8b0, { g: [0.9, 1] });
  return { w: 66, d: 30, h: H };
}

/** Opernturm: sandfarbener Stein, senkrechte Fensterschlitze, kleine zurückgesetzte Krone. */
function opernturm(b) {
  const { F, G } = b;
  const near = !b.lod;
  const H = 145;
  F.box(0, 0, -18, 40, 22, 36, 0xe0cc9e, { g: [0.9, 1] });
  const pts = rrect(34, 30, 1.5, 1, 0, -18);
  prism(F, pts, 22, H, 0xe2c98f, { g: [0.9, 1.04] });
  slots(b, chamfer(34, 30, 0, 0, -18), 24, H - 3, near ? 4 : 8, near ? 2 : 3.6, 0x6f8199, { margin: 3 });
  prism(F, rrect(28, 24, 1, 1, 0, -18), H, H + 8, 0xd9c79b);
  if (near) for (const x of [-9, 0, 9]) G.extrude(arch(x, 5, 0, 9, 6), 0, 0.12, 0x6f8199, { caps: 'f', sides: false });
  return { w: 40, d: 36, h: H + 8 };
}

/** Main Tower: runder blauer Glasturm mit Plattform und Mast, daneben ein flacherer Glasquader, Steinsockel. */
function mainTower(b) {
  const { F } = b;
  const near = !b.lod;
  const H = 168;
  F.box(0, 0, -20, 50, 22, 40, 0xd8be95, { g: [0.88, 1] });
  const cyl = circle(19, near ? 28 : 16, -4, -24);
  prism(F, cyl, 22, H, 0x3a69a8, { smooth: 0.8, g: [0.85, 1.08] });
  bands(b, cyl, 26, H - 6, near ? 7.5 : 15, near ? 1.5 : 2.6, 0x7da3d6, { smooth: 0.8 });
  // Plattformring kurz unter dem Dach
  prism(F, circle(20.3, near ? 28 : 16, -4, -24), H - 4.5, H - 2.2, 0xe3e6ea, { smooth: 0.8 });
  mast(b, -4, H, -24, 36, 1.4, 0.4);
  const box = rrect(30, 22, 2, 2, 12, -10);
  prism(F, box, 22, 112, 0x7fa6cf, { smooth: 0.8, g: [0.86, 1.04] });
  bands(b, box, 24, 110, near ? 6 : 12, near ? 1.6 : 3, 0x557eae);
  return { w: 50, d: 44, h: H + 36 };
}

/** Commerzbank Tower („Dreiecksturm“): hellblaues Dreieck mit runden Eckpfeilern, grüne Gärten, Mast. */
function dreiecksturm(b) {
  const { F, G } = b;
  const near = !b.lod;
  const H = 220;
  const R = 32;
  const cz = -30;
  F.box(0, 0, cz + 4, 66, 26, 56, 0xcdbda8, { g: [0.88, 1] });
  const body = ngon(3, R - 3, Math.PI / 2, 0, 0, 0, cz);
  prism(F, body, 26, H, 0x96b9d4, { g: [0.84, 1.06] });
  bands(b, body, 28, H - 2, near ? 6.3 : 12.6, near ? 1.6 : 3, 0x6489a8);
  // Gärten: grüne Fenster über 4 Geschosse, wandern alle 25 m eine Seite weiter. Dahinter laufen die Fensterbänder durch (8 cm vor
  // der Wand): Aus 1.100 m sprangen sie mit 17 cm dazwischen vor das Grün (am Gerät gemessen, #680, 01.01.2027)
  for (let k = 0; 30 + k * 24 + 12 < H; k++) {
    const y = 30 + k * 24;
    const f = k % 3;
    const a0 = Math.PI / 2 + (f * TAU) / 3;
    const a1 = a0 + TAU / 3;
    const p0 = [Math.cos(a0) * (R - 3), cz + Math.sin(a0) * (R - 3)];
    const p1 = [Math.cos(a1) * (R - 3), cz + Math.sin(a1) * (R - 3)];
    const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    // Außennormale der Seite (dz, −dx); b.at dreht +z auf (sin ry, cos ry)
    const nx = (p1[1] - p0[1]) / len;
    const nz = -(p1[0] - p0[0]) / len;
    b.at((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2, Math.atan2(nx, nz), () => G.rect(0, y, near ? 0.25 : 0.08 + GLAS_FERN, len * 0.72, 14, 0x5f9e55, { g: [0.9, 1.1] }));
  }
  // Eckpfeiler: hell, rund, stehen etwas vor; einer läuft höher und trägt den Mast
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * TAU) / 3;
    const x = Math.cos(a) * (R - 4);
    const z = cz + Math.sin(a) * (R - 4);
    const top = k === 2 ? H + 14 : H + (k === 1 ? 6 : 0.6);
    prism(F, circle(5.2, near ? 12 : 8, x, z), 26, top, 0xe4e8ec, { smooth: 0.8, g: [0.9, 1.04] });
    if (k === 2) mast(b, x, top, z, 36, 1.6, 0.5, 0xc8ccd2);
  }
  return { w: 66, d: 60, h: H + 50 };
}

/** Eurotower: schlichter Betonriegel mit Fensterbändern (älter, niedriger, am Ostrand der Gruppe). */
function eurotower(b) {
  const near = !b.lod;
  const pts = chamfer(30, 20, 1.5, 0, -10);
  prism(b.F, pts, 0, 126, 0xb5aea2, { g: [0.86, 1.04] });
  bands(b, pts, 4, 124, near ? 3.6 : 7.2, near ? 1.6 : 3, 0x4a5664);
  return { w: 30, d: 20, h: 126 };
}

/** FOUR T1: gedrehter Glasturm mit runden Ecken (jeder Ring ein wenig weiter gedreht). */
function fourT1(b) {
  const near = !b.lod;
  const n = near ? 9 : 5;
  const umriss = (y) => move(rrect(28, 26, 8, near ? 3 : 2), 0, -14, (y / 196) * 0.42);
  loft(b.F, Array.from({ length: n + 1 }, (_, i) => [umriss((i / n) * 196), (i / n) * 196]), 0x7fae9f, { smooth: 0.8, g: [0.84, 1.06] });
  // (fern sind die Wände zwischen den fünf Ringen gröber gedreht als die Bänder, sie ragten bis zu einem halben Meter durch das Glas)
  bands(b, umriss, 4, 194, near ? 4 : 8, near ? 1.6 : 2.8, 0x4f7a70, { e: near ? 0.12 : 0.7, smooth: 0.8 });
  return { w: 32, d: 30, h: 196 };
}

/** Omniturm: schlanker Glasquader, dessen Mitte wie ein Hüftschwung zur Seite rückt. */
function omniturm(b) {
  const near = !b.lod;
  const col = 0xb8c6d4;
  const rings = [[0, 0], [0, 62], [4, 68], [4, 92], [0, 98], [0, 161]];
  const pts = (dx) => rrect(28, 26, 1.5, 1, dx, -13);
  loft(b.F, rings.map(([dx, y]) => [pts(dx), y]), col, { g: [0.86, 1.05] });
  for (let y = 4; y < 158; y += near ? 4 : 8) {
    const dx = y > 64 && y < 96 ? 4 : 0;
    if ((y > 58 && y < 70) || (y > 88 && y < 100)) continue;
    fensterband(b, grow(pts(dx), 0.08), y, y + (near ? 1.5 : 2.8), (y - 4) >> 3, 0x6f8296, { smooth: 2 });
  }
  return { w: 32, d: 26, h: 161 };
}

/** Europaturm („Ginnheimer Spargel“): dünner Schaft, linsenförmiger Korb mit Fensterband, Gittermast. */
function europaturm(b) {
  const { F, G } = b;
  const near = !b.lod;
  const seg = near ? 16 : 10;
  F.lathe(0, 0, 0, [[13, 0], [11, 40], [8, 150], [7.6, 186]], 0xd6cfc2, { seg, top: false });
  F.lathe(0, 186, 0, [[7.6, 0], [22, 7], [23, 10], [22, 13], [16, 18], [7, 20]], 0xb9b4ac, { seg: near ? 24 : 12 });
  G.lathe(0, 194.5, 0, [[23.15, 0], [23.15, 2.6]], 0x6f7d8b, { seg: near ? 24 : 12, top: false, licht: true });
  F.lathe(0, 206, 0, [[6.5, 0], [5.5, 14]], 0xcfc8bc, { seg });
  mast(b, 0, 220, 0, 67, 2.6, 0.7, 0xd3d5d8);
  return { w: 46, d: 46, h: 287 };
}

/** Füllturm: schlichte Scheibe mit Bändern. */
function filler(b, w, d, h, col, band) {
  const pts = rrect(w, d, 1.5, 1, 0, -d / 2);
  prism(b.F, pts, 0, h, col, { g: [0.86, 1.05] });
  bands(b, pts, 4, h - 2, b.lod ? 12 : 6, b.lod ? 3.4 : 2, band);
}

// Lage der Türme im Stück (x nach Osten, z nach Süden = zur Schauseite), aus den echten Ost-/Nord-Abständen
// zusammengeschoben; die Reihenfolge von Süden gesehen bleibt.
const FFM = [
  ['europaturm', -232, -330, europaturm],
  ['messeturm', -190, -78, messeturm],
  ['tower185', -128, -42, tower185],
  ['westend1', -72, -30, kronenhochhaus],
  ['trianon', -24, -118, trianon],
  ['zwillinge', 32, -150, zwillinge],
  ['skyper', -8, -6, skyper],
  ['silberturm', 44, 0, silberturm],
  ['opernturm', 84, -232, opernturm],
  ['four', 120, -168, fourT1],
  ['mainTower', 116, -84, mainTower],
  ['omniturm', 172, -128, omniturm],
  ['dreiecksturm', 170, -44, dreiecksturm],
  ['eurotower', 222, -6, eurotower],
  ['taunusturm', 76, -60, (b) => filler(b, 26, 22, 144, 0x7c9cb0, 0x52687c)],
  ['gallileo', 206, -86, (b) => filler(b, 24, 22, 116, 0xbcc6cf, 0x66788c)],
];

/**
 * Innenstadt zwischen den Türmen: heller Boden und niedrige Blöcke mit Dachgärten, damit die Gruppe nicht auf der Wiese
 * steht. Fenster (fern ein Band, wo nah zwei Geschosse sind) haben die Blöcke vorn und links, wo man auf sie zufährt:
 * Sie verdecken die übrigen.
 */
function downtown(b, x0, x1, z0, z1, avoid, seed) {
  const { F } = b;
  // (beide Flächen schauen nach oben; vorher lagen sie mit der Rückseite nach oben und waren von oben unsichtbar)
  F.poly([[x0, 0.06, z0], [x1, 0.06, z0], [x1, 0.06, z1], [x0, 0.06, z1]], 0xcfc8ba, { flat: true });
  let k = seed;
  const cols = [0xe8dcc6, 0xd9cdb8, 0xf0e4d0, 0xc9cfd4, 0xe2d2bf];
  for (let x = x0 + 14; x < x1 - 14; x += 30) {
    for (let z = z0 - 14; z > z1 + 14; z -= 30) {
      k = (k * 1103515245 + 12345) & 0x7fffffff;
      const w = 18 + (k % 9);
      const d = 16 + ((k >> 4) % 8);
      if (avoid.some(([ax, az, r]) => Math.abs(x - ax) < r + w / 2 && Math.abs(z - az) < r + d / 2)) continue;
      const h = 14 + ((k >> 8) % 4) * 6;
      F.box(x, 0, z, w, h, d, cols[k % cols.length], { g: [0.82, 1.02] });
      const [stock, hoch] = b.lod ? [7.2, 3.2] : [3.6, 1.8];
      if (z > -110 || x < 0) for (const [dx, dz, a, lang] of [[0, d / 2, 0, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]]) b.at(x + dx, 0, z + dz, a, () => {
        for (let y = 2.6, n = 0; y + hoch < h - 0.6; y += stock, n++) b.glasband(0, y, 0.06, lang - 2.4, hoch, 0x6f8296, 5, { zeile: b.lod ? n : n >> 1 });
      });
      // Dachgarten oder Kies: eine flache Fläche knapp über dem Dach
      const rw = w / 2 - 1.5;
      const rd = d / 2 - 1.5;
      if (!b.lod) F.poly([[x - rw, h + 0.08, z + rd], [x + rw, h + 0.08, z + rd], [x + rw, h + 0.08, z - rd], [x - rw, h + 0.08, z - rd]], (k >> 3) % 3 ? 0x9fb08a : 0xb9b2a6, { flat: true });
    }
  }
}

landmark('ffmSkyline', { places: ['Frankfurt am Main'], slot: 'skyline', far: true, title: 'Mainhattan' }, (b) => {
  // alles 7,1 m zurück: der vorderste Innenstadtblock ragte sonst über die Vorderkante (z = 0)
  b.at(0, 0, -7.1, 0, () => {
    for (const [, x, z, fn] of FFM) b.at(x, 0, z, 0, () => fn(b));
    // Türme halten Abstand zu den Blöcken (Mittelpunkt des Turmfußes und Radius)
    const avoid = FFM.map(([, x, z]) => [x, z - 22, 38]);
    downtown(b, -250, 250, 0, -260, avoid, 7);
  });
  return { w: 520, d: 361, h: 288 };
});

// --- Römer: drei Treppengiebel am Römerberg (Alt-Limpurg, Zum Römer, Löwenstein) und das Haus mit dem Türmchen ---
const ROEMER = { plaster: 0xebd3c4, sand: 0xcf9680, coping: 0xe8dccb, slate: 0x6a7187, pane: 0x5e6c86, door: 0x5b4036, copper: 0x7fa89a, gold: 0xd8b25a };

/**
 * Ein Giebelhaus des Römers: Breite w, Traufe 11 m, Treppengiebel mit steps Stufen bis top; Sandstein-Erdgeschoss
 * mit Bogenportalen (portals), Fensterreihen, Satteldach aus Schiefer quer zur Front. Ursprung Mitte der Vorderkante.
 */
function roemerHouse(b, w, top, o = {}) {
  const { F } = b;
  const near = !b.lod;
  const d = o.d ?? 15;
  const eave = 11;
  const steps = o.steps ?? 5;
  const R = ROEMER;
  // Treppengiebel als Umriss der Frontwand: rechts Stufe um Stufe hinauf, oben ein schmaler Kopf (halbe Breite c)
  const c = 0.65;
  const dx = (w / 2 - c) / steps;
  const dy = (top - eave) / steps;
  const right = [[w / 2, eave]];
  for (let i = 1; i <= steps; i++) right.push([w / 2 - (i - 1) * dx, eave + i * dy], [w / 2 - i * dx, eave + i * dy]);
  const left = right.map(([x, y]) => [-x, y]).reverse();
  const plaster = o.plaster ?? R.plaster;
  F.extrude([[-w / 2, 0], [w / 2, 0], ...right, ...left], -0.7, 0, plaster, { g: [0.92, 1.03] });
  // Sandstein-Erdgeschoss und Gesims
  F.box(0, 0, 0.02, w + 0.06, 4.2, 0.36, R.sand, { skip: 'b', g: [0.9, 1] });
  F.box(0, 4.2, 0.05, w + 0.2, 0.35, 0.5, R.coping);
  // Abdeckplatten auf den Stufen und auf dem Kopf
  for (let i = 1; i <= steps; i++) {
    for (const s of [-1, 1]) F.box(s * (w / 2 - (i - 0.5) * dx), eave + i * dy - 0.04, -0.35, dx + 0.25, 0.28, 0.95, R.coping);
  }
  F.box(0, top - 0.04, -0.35, 2 * c + 0.3, 0.28, 0.95, R.coping);
  // Hausleib und Dach (Schiefer, First quer zur Front)
  F.box(0, 0, -0.7 - (d - 0.7) / 2, w - 0.2, eave, d - 0.7, plaster, { skip: 'f' });
  // (so breit wie der Leib: Auf einem schmaleren Dach stand die Seitenwand als heller Streifen über dem Schiefer)
  b.gable(0, eave, -d / 2 - 0.35, w - 0.2, d - 0.6, top - eave - 1.2, R.slate, { axis: 'z', oe: 0.1, og: 0.1, ridge: near, rueckgiebel: plaster });
  // Portale und Fenster
  const portals = o.portals ?? 2;
  const pw = Math.min(2.6, (w - 2) / portals - 0.8);
  for (let i = 0; i < portals; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / portals;
    b.at(0, 0, 0.2, 0, () => archWin(b, x, 0.02, pw, 3.4, { frame: R.coping, pane: R.door, cross: 0, fw: 0.2 }));
  }
  const cols = o.cols ?? Math.max(3, Math.round(w / 2.3));
  for (let f = 0; f < 2; f++) {
    for (let i = 0; i < cols; i++) {
      const x = -w / 2 + ((i + 0.5) * w) / cols;
      if (o.clockAt && f === 1 && Math.abs(x) < 1.6) continue;
      b.win(x, 5.2 + f * 2.9, 0.95, 1.9, { frame: R.coping, pane: R.pane, cross: near ? 2 : 0, sill: near });
    }
  }
  // Fenster im Giebel: je Stufe weniger
  for (let r = 0; r < 3; r++) {
    const y = eave + 0.8 + r * 2.6;
    const half = w / 2 - c - (r + 1) * dx * 1.55;
    const m = Math.max(1, Math.round((2 * half) / 2.2));
    if (half < 0.8 || y + 1.4 > top - dy) break;
    for (let i = 0; i < m; i++) b.win(-half + ((i + 0.5) * 2 * half) / m, y, 0.8, 1.4, { frame: R.coping, pane: R.pane, cross: near ? 1 : 0, sill: false });
  }
  if (o.clockAt) clock(b, 0, o.clockAt, 1.05);
  return { w, d, h: top };
}

landmark('roemer', { places: ['Frankfurt am Main'], slot: 'square', title: 'Römer', strahler: 0 }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const R = ROEMER;
  // von links: Alt-Limpurg, Zum Römer (Mitte, höchster Giebel, Uhr, Balkon, Türmchen), Löwenstein, Frauenstein
  b.at(-15.6, 0, 0, 0, () => roemerHouse(b, 9.6, 18.4, { portals: 2, cols: 4, plaster: 0xf0d2c2 }));
  b.at(-4.5, 0, 0, 0, () => {
    roemerHouse(b, 11.8, 20.2, { portals: 2, cols: 5, clockAt: 9.3, plaster: 0xeccabb });
    // Balkon über den Portalen: Platte auf Konsolen, steinerne Brüstung
    F.box(0, 4.55, 0.7, 9.6, 0.24, 1.0, R.coping);
    F.box(0, 4.79, 1.14, 9.6, 0.95, 0.14, R.coping, { g: [0.92, 1.02] });
    for (const sx of [-1, 1]) F.box(sx * 4.73, 4.79, 0.7, 0.14, 0.95, 0.9, R.coping);
    if (near) for (let i = 0; i < 6; i++) F.box(-4 + i * 1.6, 3.95, 0.45, 0.3, 0.6, 0.5, R.coping, { skip: 't' });
    // Dachreiter mit Laterne hinter dem Giebel
    F.box(0, 17.5, -4.5, 1.6, 4.2, 1.6, R.slate);
    F.kuppel(0, 21.7, -4.5, [[1.15, 0], [0.9, 0.7], [0.55, 1.6], [0.12, 2.6], [0, 3.1]], R.slate, { seg: near ? 8 : 6, bottom: true });
    F.ball(0, 24.9, -4.5, 0.18, R.gold, { ws: 6, hs: 4 });
  });
  b.at(7.8, 0, 0, 0, () => roemerHouse(b, 12.2, 19.0, { portals: 3, cols: 5, plaster: 0xf3dccf }));
  // Frauenstein: Schieferdach zur Traufe, Eck-Erker mit Kupferhaube
  b.at(18.6, 0, 0, 0, () => {
    const w = 9.2;
    const d = 14;
    const wand = 0xe9c7b6;
    F.box(0, 0, -d / 2, w, 12, d, wand, { g: [0.9, 1.02] });
    F.box(0, 0, 0.02, w + 0.06, 4.2, 0.3, R.sand, { skip: 'b' });
    b.gable(0, 12, -d / 2, w, d, 6.5, R.slate, { axis: 'x', oe: 0.5, og: 0.3, giebel: wand });
    // (der Erker steht frei zwischen den Fenstern der beiden Häuser)
    const ex = -w / 2 + 0.75;
    for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) b.win(-1.9 + i * 2.65, 5.2 + f * 3.1, 1, 1.9, { frame: R.coping, pane: R.pane, cross: near ? 2 : 0 });
    b.at(0, 0, 0.17, 0, () => archWin(b, -2.4, 0.02, 2.2, 3.2, { frame: R.coping, pane: R.door, cross: 0, fw: 0.18 })); // (vor dem Sandstein, nicht dahinter)
    F.lathe(ex, 6, -0.2, [[0.2, 0], [1.2, 1.4], [1.2, 6]], wand, { seg: near ? 10 : 6, top: false });
    F.kuppel(ex, 12, -0.2, [[1.35, 0], [1.5, 0.6], [1.0, 1.6], [0.45, 2.4], [0.7, 2.9], [0.3, 3.6], [0, 4.3]], R.copper, { seg: near ? 10 : 6, bottom: true });
    F.ball(ex, 16.4, -0.2, 0.16, R.gold, { ws: 6, hs: 4 });
  });
  if (near) {
    // Fahnenstangen am Mittelhaus, schlicht
    for (const x of [-9.8, 0.8]) {
      F.cyl(x, 4.6, 0.6, 0.05, 0.04, 4.2, PAL.darkMetal, { seg: 5 });
      for (const y of [4.8, 5.7]) F.box(x, y, 0.35, 0.06, 0.06, 0.5, PAL.darkMetal, { skip: 'k' });
    }
    G.rect(-4.5, 0.02, 0.4, 0.1, 0.1, R.door);
  }
  return { w: 43.6, d: 15, h: 25 };
});

// --- Eiserner Steg: grüne Fachwerkbrücke für Fußgänger mit drei Bögen über den Main -------------------------------
/**
 * Fluss für die Brücken: Wasser zwischen zwei Kaimauern bei x = ±half, von z = 0 bis z = −len (der Fluss läuft von
 * vorn nach hinten, die Brücke quert ihn entlang x, man sieht sie von vorn in ganzer Länge). Hinter den Mauern je ein
 * Uferstreifen von bank Metern auf Höhe y.
 */
export function river(b, half, len, y, bank = 12, quay = QUAY) {
  const { F, W } = b;
  W.poolRect(0, 0.05, -len / 2, 2 * half, len, WATER, { rings: 0.12 });
  for (const s of [-1, 1]) {
    F.box(s * (half + bank / 2), 0, -len / 2, bank, y, len, quay, { g: [0.78, 1] });
    F.box(s * (half + 0.25), y, -len / 2, 0.5, 0.45, len, mix(quay, 0xffffff, 0.15));
  }
}

/**
 * Fachwerkträger in der Ebene z: Untergurt auf Höhe y0 von x0 bis x1, Obergurt als Bogen mit Stich rise darüber
 * (Ansatz bei y0 + base), senkrechte und schräge Streben. r: Stabdicke.
 */
export function truss(b, x0, x1, y0, base, rise, z, col, r = 0.26) {
  const { F } = b;
  const n = b.lod ? 6 : 12;
  let prev = null;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t;
    const p = [x, y0 + base + Math.sin(t * Math.PI) * rise, z];
    if (prev) F.rod(prev, p, r, col, { seg: 4 });
    if (i > 0 && i < n) F.rod([x, y0, z], p, r * 0.55, col, { seg: 4 });
    if (!b.lod && i > 0) F.rod([x - (x1 - x0) / n, y0, z], p, r * 0.4, col, { seg: 3 });
    prev = p;
  }
  F.rod([x0, y0, z], [x1, y0, z], r, col, { seg: 4 });
}

landmark('eisernerSteg', { places: ['Frankfurt am Main'], slot: 'river', title: 'Eiserner Steg' }, (b) => {
  const { F } = b;
  const green = 0x6a9a7c;
  const half = 75; // Fluss zwischen den Kaimauern
  const len = 70;
  const zc = -len / 2;
  const y = 3.2; // Uferweg
  river(b, half, len, y);
  const deckY = y + 1.6;
  const piers = [-32, 32];
  for (const x of piers) prism(F, rrect(4, 7.5, 2, 2, x, zc), 0, deckY - 0.5, 0xc2ae9e, { smooth: 0.7, g: [0.75, 1] });
  F.box(0, deckY - 0.5, zc, 2 * half + 6, 0.5, 5, 0xb9b2a8, { g: [0.85, 1] });
  const fields = [[-half - 3, piers[0], 6], [piers[0], piers[1], 9.5], [piers[1], half + 3, 6]];
  for (const sz of [-1, 1]) for (const [x0, x1, rise] of fields) truss(b, x0, x1, deckY, 1.2, rise, zc + sz * 2.6, green);
  // Portale über den Pfeilern: zwei Pfosten, zwei Riegel
  for (const x of piers) for (const s of [-1, 1]) F.rod([x, deckY, zc + s * 2.6], [x, deckY + 4.7, zc + s * 2.6], 0.26, green, { seg: 4, caps: true });
  for (const x of piers) for (const yy of [deckY + 1.2, deckY + 4.6]) F.rod([x, yy, zc - 2.6], [x, yy, zc + 2.6], 0.2, green, { seg: 4 });
  // Treppen hinauf zum Steg auf beiden Ufern
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) F.box(s * (half + 3 + (i + 0.5) * 0.6), y, zc, 0.6, deckY - y - (i + 1) * ((deckY - y) / 6), 4.6, 0xb9b2a8, { skip: 'b' });
  }
  return { w: 2 * half + 24, d: len, h: deckY + 11, river: { half, len, y: 0.05 } };
});

// =============================================================================================================
// Köln: Dom und Hohenzollernbrücke
// =============================================================================================================
/** Spitzbogenfenster als dunkle Fläche in der Wandebene (x Mitte, y Fuß), schaut nach +z. */
export function lancet(b, x, y, w, h, col = 0x463d3a) {
  b.G.extrude(arch(x, w, y, h, b.lod ? 4 : 6, true), 0, 0.03, col, { caps: 'f', sides: false });
}

/** Fialtürmchen: schlanker Schaft (Quadrat s) bis y1, darauf eine spitze Pyramide der Höhe ph. */
export function pinnacle(b, x, z, y0, y1, s, ph, col) {
  prism(b.F, chamfer(s, s, 0, x, z), y0, y1, col, { top: false });
  spire(b.F, chamfer(s * 1.15, s * 1.15, 0, x, z), y1, y1 + ph, col, { ax: x, az: z, bottom: true });
}

landmark('koelnerDom', {
  places: ['Köln'], slot: 'skyline', title: 'Kölner Dom', strahler: 0, quader: domstein,
}, koelnerDom);

// --- Hohenzollernbrücke: drei Stahlbögen über den Rhein, mit Liebesschlössern am Geländer und einer kleinen Bahn ----
landmark('hohenzollernbruecke', { places: ['Köln'], slot: 'river', title: 'Hohenzollernbrücke' }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const s = 0.6; // die echte Brücke ist 409 m lang
  const steel = 0x8a9190;
  const half = 112;
  const len = 70;
  const zc = -len / 2;
  const y = 3.6;
  const xs = [-204.6, -85.7, 82.0, 204.6].map((x) => x * s);
  // Länge der Rampen hinter den Brückenköpfen; das Ufer reicht bis an ihr Ende
  const ramp = 24;
  river(b, half, len, y, xs[3] + 4 + ramp - half, 0xa39686);
  const deckY = y + 1.4;
  b.licht = deckY; // die Bögen sind nachts angestrahlt, der Fluss und seine Ufer nicht
  const D = 29.5 * s; // Breite der drei Brückenzüge
  // Pfeiler und Fahrbahn
  for (const x of xs.slice(1, 3)) prism(F, rrect(9, D + 4, 4, 2, x, zc), 0, deckY, 0x756a62, { smooth: 0.7, g: [0.7, 1] });
  F.box(0, deckY - 1.6, zc, xs[3] - xs[0] + 8, 1.6, D, 0x5f666b, { g: [0.85, 1] });
  F.box(0, deckY, zc, xs[3] - xs[0] + 8, 0.12, D - 1, 0x9a948a, { skip: 'b' });
  // Rampen an beiden Brückenköpfen: das Gleisbett läuft zwischen Stützmauern sacht auf das Ufer hinab, statt über ihm
  // abzubrechen (am Fluss eines Orts liegt das Ufer knapp unter dem Boden: die Rampe taucht in den Uferweg ein)
  for (const sx of [-1, 1]) {
    const xa = sx * (xs[3] + 4);
    const xb = xa + sx * ramp;
    const ya = deckY + 0.12;
    const za = zc + D / 2;
    const zb = zc - D / 2;
    const top = [[xa, ya, za], [xb, y, za], [xb, y, zb], [xa, ya, zb]];
    F.quad(...(sx > 0 ? top : top.reverse()), 0x9a948a);
    for (const [z, front] of [[za, true], [zb, false]]) {
      const wall = [[Math.min(xa, xb), y, z], [Math.max(xa, xb), y, z], [xa, ya, z]];
      F.tri(...(front ? wall : wall.reverse()), 0x756a62, { g: [0.8, 1] });
    }
  }
  // Bögen: je Feld drei Bogenebenen (außen und Mitte), Kreisbögen mit Stich f, Hänger alle 8,4 m (× s)
  const spans = [[xs[0], xs[1], 17], [xs[1], xs[2], 25], [xs[2], xs[3], 17.5]];
  const planes = [zc + D / 2 - 0.5, zc, zc - D / 2 + 0.5];
  for (const [x0, x1, f0] of spans) {
    const f = f0 * s;
    const S = x1 - x0;
    const n = near ? 14 : 7;
    for (const z of planes) {
      let pTop = null;
      let pLow = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x0 + S * t;
        const h = 4 * f * t * (1 - t);
        const top = [x, deckY + h + 1.2, z];
        const low = [x, deckY + Math.max(0, h - 2.2) + 0.2, z];
        if (pTop) {
          F.rod(pTop, top, 0.42, steel, { seg: 4 });
          F.rod(pLow, low, 0.32, steel, { seg: 4 });
          if (near) F.rod(i % 2 ? pTop : pLow, i % 2 ? low : top, 0.16, steel, { seg: 3 });
        }
        if (i > 0 && i < n && h > 2.6) F.rod([x, deckY, z], low, 0.14, steel, { seg: 3 });
        pTop = top;
        pLow = low;
      }
    }
    // Querriegel über der Fahrbahn nahe dem Scheitel
    for (const t of [0.35, 0.5, 0.65]) {
      const h = 4 * f * t * (1 - t) + 1.2;
      F.rod([x0 + S * t, deckY + h, planes[0]], [x0 + S * t, deckY + h, planes[2]], 0.22, steel, { seg: 4 });
    }
  }
  if (near) {
    // Liebesschlösser: bunte Tupfen am vorderen Geländer
    const cols = [0xd9a43f, 0xd4584a, 0x4f87c7, 0xc8ccd1, 0x6fb352, 0xf4a6c0];
    const z = zc + D / 2 + 0.06;
    F.box(0, deckY, zc + D / 2 - 0.05, xs[3] - xs[0], 1.1, 0.08, 0x5f666b);
    for (let i = 0, x = xs[0] + 1; x < xs[3] - 1; i++, x += 0.9) {
      G.rect(x, deckY + 0.25 + ((i * 7) % 5) * 0.14, z, 0.28, 0.22, cols[(i * 5) % cols.length]);
    }
    // eine kleine rote Bahn auf dem mittleren Gleis
    for (let k = 0; k < 3; k++) {
      const x = -30 + k * 12.6;
      F.rbox(x, deckY + 0.6, zc, 12, 3, 2.8, 0.6, 0xd4584a, { seg: 2, g: [0.85, 1.05] });
      for (let w = 0; w < 4; w++) G.rect(x - 4.4 + w * 2.9, deckY + 2.1, zc + 1.42, 1.8, 0.9, GLASS);
    }
  }
  return { w: 2 * (xs[3] + 4 + ramp), d: len, h: deckY + 25 * s + 1.5, river: { half, len, y: 0.05 } };
});

// =============================================================================================================
// Hamburg: Michel, Elbphilharmonie, Containerbrücken
// =============================================================================================================
const MICHEL = { cream: 0xf2e7d5, brick: 0xddaf98, pil: 0xd09882, roof: 0x94706b, shaft: 0x8a7d78, green: 0x88a596, col: 0x8e9c93, slate: 0x5b5759 };

/** Zifferblatt in der Wandebene (Mitte x, y), Radius r: dunkle Scheibe, goldener Ring, goldene Zeiger. */
export function dial(b, x, y, r, base = MICHEL.slate) {
  const { G } = b;
  G.disc(x, y, 0.3, r, base, { seg: b.lod ? 12 : 20 });
  if (b.lod) {
    G.rect(x, y - 0.15, 0.32, r * 0.9, 0.3, CITY.gold);
    return;
  }
  b.xf([x, y, 0.3], [Math.PI / 2, 0, 0], 1, () => {
    G.torus(0, 0, 0, r * 0.95, r * 0.06, CITY.gold, { seg: 20, tube: 4 });
    G.cyl(0, -0.35, 0, r * 0.98, r * 0.98, 0.35, base, { seg: 20, top: false }); // Gehäuse bis an die Wand
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    G.disc(x + Math.sin(a) * r * 0.8, y + Math.cos(a) * r * 0.8, 0.34, r * 0.06, CITY.gold, { seg: 6 });
  }
  const hand = (a, len, t, z) => G.quad([x - Math.cos(a) * t, y + Math.sin(a) * t, z], [x + Math.cos(a) * t, y - Math.sin(a) * t, z], [x + Math.sin(a) * len, y + Math.cos(a) * len, z], [x + Math.sin(a) * len, y + Math.cos(a) * len, z], CITY.gold);
  hand(-Math.PI / 3, r * 0.62, r * 0.09, 0.36);
  hand(Math.PI / 3, r * 0.85, r * 0.07, 0.37);
}

/** Der Erzengel über dem Westportal. Die Flügel und der Kreuzstab zeichnen
 * sich vor der hellen Rahmung des Turmfensters ab (Foto in plan/ORTE.md). */
function michelPortal(b) {
  const { F } = b;
  const M = MICHEL;
  for (const s of [-1, 1]) {
    const x = s * 3.84;
    F.cyl(x, 0, 0.62, 0.55, 0.47, 8.82, M.cream, { seg: 8, top: false });
    F.box(x, 8.82, 0.69, 1.48, 0.6, 1.38, M.cream);
  }
  F.box(0, 9.42, 0.92, 9.36, 0.72, 1.84, M.cream, { skip: 'k' });
  // Die Vorderkante endet hinter Kopf und Armen der liegenden Figur.
  F.frust(0, 10.14, 0.94, 3.4, 1.78, 2.86, 1.6, 0.31, M.col, { skip: 'b' });
  b.organisch(() => {
    const bronze = M.green;
    for (const s of [-1, 1]) {
      const fluegel = [[0.24, 13.12], [1.32, 13.31], [2.83, 14.11], [2.43, 14.14],
        [3.42, 14.95], [3.12, 14.96], [3.82, 15.88], [1.33, 15.09], [0.34, 14.15]];
      F.extrude(fluegel.map(([x, y]) => [s * x, y]), 1.14, 1.42, bronze, { crease: 2 });
      F.rod([s * 0.32, 12.57, 1.54], [s * 0.53, 10.8, 1.38], 0.29, bronze, { r1: 0.21, seg: 5 });
    }
    // Die zweite Bronzefigur liegt quer über dem Sockel. Kopf unter Michaels
    // Fuß, rechts der gezackte Flügel und der angewinkelte Arm über dem Rand.
    F.ball(-0.57, 10.72, 1.98, 0.45, bronze, { ws: 7, hs: 4 });
    F.rod([-0.32, 10.66, 1.74], [1.32, 10.72, 1.53], 0.38, bronze, { r1: 0.46, seg: 7, caps: true });
    F.extrude([[0.55, 10.82], [0.83, 11.84], [1.9, 12.63], [1.56, 11.89], [2.08, 11.82],
      [1.5, 11.48], [2.04, 11.08], [1.18, 11.19], [1.47, 10.83]], 1.24, 1.49, bronze, { crease: 2 });
    for (const s of [-1, 1]) {
      F.rod([s * 0.52, 10.72, 1.74], [s * 1.56, 10.94, 1.98], 0.23, bronze, { seg: 5 });
      F.rod([s * 1.56, 10.94, 1.98], [s * 1.07, 10.23, 2.24], 0.22, bronze, { r1: 0.15, seg: 5, caps: true });
      F.ball(s * 1.56, 10.94, 1.98, 0.24, bronze, { ws: 5, hs: 3 });
      F.ball(s * 1.07, 10.23, 2.24, 0.19, bronze, { ws: 5, hs: 3 });
    }
    F.lathe(0, 12, 1.57, [[0.92, 0], [0.54, 1.04], [0.78, 1.93], [0.24, 2.17]], bronze, { seg: 7, bottom: true });
    F.ball(0, 14.53, 1.61, 0.5, bronze, { ws: 7, hs: 5 });
    F.torus(0, 14.89, 1.63, 0.76, 0.06, CITY.gold, { seg: 10, tube: 4 });
    F.rod([0.6, 13.9, 1.79], [1.26, 12.28, 1.94], 0.19, bronze, { seg: 5, caps: true });
    F.rod([-0.56, 13.77, 1.76], [-1.34, 14.87, 2.05], 0.21, bronze, { seg: 5, caps: true });
    F.cyl(-1.34, 11.46, 2.05, 0.09, 0.09, 5.26, bronze, { seg: 5 });
    F.rod([-2.03, 16, 2.05], [-0.65, 16, 2.05], 0.085, bronze, { seg: 5, caps: true });
  });
}

/** Michel, vom Turm zum Chor. Nord- und Südportal zwischen den hohen Fenstern,
 * paarweise Bögen am Chor. Fotos vom Boden und aus dem Ballon in plan/ORTE.md. */
function michelSeiten(b) {
  const { F, G } = b;
  const M = MICHEL;
  const band = (x, y, w, h, tiefe, farbe) => {
    if (b.lod) G.rect(x, y, 0.11, w, h, farbe);
    else F.box(x, y, tiefe / 2, w, h, tiefe, farbe, { skip: y ? 'k' : 'kb' });
  };
  const bogen = (x, y, w, h) => {
    archWin(b, x, y, w, h, { frame: M.cream, pane: GLASS, fw: 0.22, cross: 0 });
    if (!b.lod) {
      for (const s of [-1, 0, 1]) G.rect(x + s * w / 4, y, 0.03, 0.1, h - (s ? w * 0.08 : 0.1), M.shaft);
      for (let i = 1; i < 6; i++) G.rect(x, y + (h - w / 2) * i / 5, 0.046, w, 0.12, M.shaft);
      band(x, y - 0.58, w + 0.5, 0.35, 0.42, M.cream);
    }
  };
  const feld = (x, w) => {
    band(x, 0, w, 0.65, 0.31, M.pil);
    band(x, 5.86, w, 0.46, 0.4, M.cream);
    for (const s of [-1, 1]) {
      const px = x + s * (w / 2 - 0.86);
      band(px, 6.32, 1.24, 16.4, 0.27, M.pil);
      band(px, 22.72, 1.62, 0.6, 0.39, M.cream);
    }
  };
  const paar = (x, w) => {
    feld(x, w);
    const breite = (w - 4.1) / 2;
    for (const s of [-1, 1]) {
      const px = x + s * (breite / 2 + 0.28);
      bogen(px, 7.3, breite, 14.2);
      G.rect(px, 1.86, 0.03, breite * 0.73, 2.8, M.shaft);
      if (!b.lod) {
        G.rect(px, 1.86, 0.06, 0.14, 2.8, M.cream);
        G.rect(px, 3.64, 0.08, breite * 0.73, 0.15, M.cream);
        band(px, 1.56, breite * 0.73 + 0.46, 0.3, 0.33, M.cream);
      }
    }
  };
  // Beide Giebel prägen den Umriss, die Fenster der Rückwand sieht man vom Weg aus nie.
  for (const seite of [-1, 1]) b.at(10, 0, -25 + seite * 25, seite > 0 ? 0 : Math.PI, () => {
    F.extrude([[-11, 25], [11, 25], [0, 31]], -0.6, 0.5, M.cream, { crease: 2 });
    if (seite < 0) return;
    G.extrude(halfDisc(2.4, b.lod ? 6 : 12, 0, 26.1, 1), 0.51, 0.54, GLASS, { caps: 'f', sides: false });
    for (const x of [-8, 8]) {
      feld(x, 8);
      bogen(x, 7.3, 3.32, 14.2);
      G.rect(x, 1.86, 0.03, 2.1, 2.8, M.shaft);
    }
    archWin(b, 0, 0.6, 4.32, 7.23, { frame: M.cream, fw: 0.58, pane: 0x5b4036, cross: 0 });
    bogen(0, 10.1, 3.2, 9.16);
    for (const x of [-3.1, 3.1]) band(x, 0, 0.72, 9.1, 0.44, M.cream);
    band(0, 9.1, 7.32, 0.62, 0.46, M.cream);
    if (!b.lod) {
      // Zweiflügelige Tür unter dem verglasten Rundbogen.
      G.extrude(halfDisc(2.15, 10, 0, 5.67, 1), 0.023, 0.04, GLASS, { caps: 'f', sides: false });
      for (const i of [-1, 0, 1]) G.rect(i, 5.67, 0.06, 0.11, i ? 1.85 : 2.13, M.cream);
      G.rect(0, 5.52, 0.08, 4.32, 0.21, M.cream);
      G.rect(0, 0.6, 0.05, 0.085, 4.92, M.pil);
      for (const s of [-1, 1]) {
        band(s * 3.1, 8.52, 1.08, 0.58, 0.63, M.cream);
        for (const y of [1.12, 3.42]) G.rect(s * 1.08, y, 0.04, 1.48, 1.66, M.shaft);
        for (const i of [-1, 1]) G.rect(s * 8 + i * 0.36, 1.86, 0.06, 0.12, 2.8, M.cream);
      }
    }
  });
  b.at(0, 0, -3, 0, () => {
    paar(-6.25, 8.5);
    paar(29, 14);
  });
  b.at(36, 0, -25, Math.PI / 2, () => {
    for (const x of [-14.6, 0, 14.6]) paar(x, 14.6);
  });
}

landmark('michel', { places: ['Hamburg'], slot: 'skyline', title: 'Michel', strahler: 0, backstein: [MICHEL.brick] }, (b) => {
  const { F, G } = b;
  const near = !b.lod;
  const M = MICHEL;
  b.xf([0, 0, 0], [0, 0, 0], 0.85, () => {
    // Kirche: Langhaus entlang x, Querhaus nach vorn und hinten, Walmdächer, Bogenfenster
    F.box(12.75, 0, -25, 46.5, 25, 44, M.brick, { g: [0.86, 1.02] });
    F.box(10, 0, -25, 24, 25, 50, M.brick, { g: [0.86, 1.02] });
    for (const [w, d] of [[46.5, 44], [24, 50]]) F.box(w === 24 ? 10 : 12.75, 24, -25, w + 0.8, 1, d + 0.8, M.cream);
    b.hip(12.75, 25, -25, 46.5, 44, 12, M.roof, { oe: 0.6 });
    b.hip(10, 25, -25, 24, 50, 12, M.roof, { oe: 0.6, ridge: 1 });
    michelSeiten(b);
    // Turm: Sockel (unten Backstein, oben hell), dunkler Schaft, Uhrgeschoss, Säulenkranz, Kuppel, Nadel
    const tx = -23.25;
    const tz = -25;
    F.box(tx, 0, tz, 25.5, 25, 25.5, M.brick, { g: [0.86, 1] });
    F.box(tx, 25, tz, 25.5, 13.4, 25.5, M.cream);
    F.box(tx, 38.4, tz, 27.5, 1.6, 27.5, M.cream);
    // Die großen Felder am Turmfuß sind durch Lisenen und helle Bänder geteilt.
    // Der Haupteingang zeigt nach Westen, vom Chor weg.
    for (const winkel of [0, Math.PI, -Math.PI / 2]) {
      const westen = winkel < 0, hinten = winkel === Math.PI;
      b.at(tx + Math.sin(winkel) * 12.75, 0, tz + Math.cos(winkel) * 12.75, winkel, () => {
        // Vom Turm sieht man auch die Enden und die Unterseiten der umlaufenden Bänder.
        if (hinten && !near) return;
        if (!hinten) for (const x of [-10.8, -5.7, 5.7, 10.8]) {
          if (near) F.box(x, 0, 0.195, 1.3, 25, 0.39, M.pil, { skip: 'kb' });
          else G.rect(x, 0, 0.086, 1.3, 25, M.pil);
        }
        for (const y of [5.86, 24.36, 34.8]) {
          const geteilt = westen && y < 6;
          for (const x of geteilt ? [-8.125, 8.125] : [0]) {
            const w = geteilt ? 9.25 : 25.5;
            if (near) F.box(x, y, 0.22, w, 0.6, 0.44, M.cream, { skip: 'k' });
            else G.rect(x, y, 0.12, w, 0.6, M.cream);
          }
        }
        if (westen) {
          archWin(b, 0, 0.6, 5.6, 8.5, { frame: M.cream, pane: 0x5b4036, fw: 0.4, cross: 0 });
          archWin(b, 0, 11.6, 4.12, 5.8, { frame: M.cream, fw: 0.36 });
          // Das Relief ragt höchstens 1,92 m aus der Turmwand. Die Teile bleiben auf ihrem Sockel.
          if (near) b.xf([0, 0, 0], [0, 0, 0], [1, 1, 0.9], () => michelPortal(b));
        }
        if (!hinten) b.win(0, 28, 2.4, 4.5, { frame: M.cream, flat: true });
      });
    }
    prism(F, chamfer(18.6, 18.6, 2.5, tx, tz), 40, 70, M.shaft, { g: [0.88, 1.05] });
    for (const winkel of [0, Math.PI / 2, -Math.PI / 2]) {
      b.at(tx + Math.sin(winkel) * 9.3, 0, tz + Math.cos(winkel) * 9.3, winkel, () => {
        archWin(b, 0, 46, 3, 6.5, { frame: M.col, cross: 0 });
        b.win(0, 56, 2.4, 3.8, { frame: M.col, flat: true });
        b.win(0, 63, 2.4, 3.6, { frame: M.col, flat: true });
        for (const x of [-5.24, 5.24]) {
          if (near) F.box(x, 40, 0.16, 0.94, 29.7, 0.32, M.col, { skip: 'k' });
          else G.rect(x, 40, 0.1, 0.94, 29.7, M.col);
        }
      });
    }
    F.box(tx, 69.7, tz, 21, 2.5, 21, M.cream);
    F.box(tx, 72.2, tz, 15, 13, 15, M.cream, { g: [0.94, 1.02] });
    b.at(tx, 0, tz + 7.5, 0, () => b.sides(15, 15, (w, side) => {
      if (side !== 'k') dial(b, 0, 79, 4.0);
    }));
    F.box(tx, 85.2, tz, 15.6, 1.5, 15.6, M.cream);
    const n = near ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU;
      F.cyl(tx + Math.cos(a) * 5.4, 86.7, tz + Math.sin(a) * 5.4, 0.65, 0.6, 11.1, M.col, { seg: 6, top: false });
    }
    F.kuppel(tx, 0, tz, [[6.3, 97.8], [7.45, 98.6], [7.45, 99.4], [6.4, 101.1], [6.3, 101.1], [6.1, 102.2], [5.5, 104.3], [4.6, 106.4], [3.4, 108.3], [2.4, 109.9], [2.3, 109.9], [2.3, 112.4], [1.3, 112.7], [0.9, 116.7], [0.6, 121], [0.15, 127]], M.green, { seg: near ? 12 : 8, bottom: true, g: [0.9, 1.08] });
    F.ball(tx, 127.5, tz, 0.8, CITY.gold, { ws: 8, hs: 4 });
    if (near) {
      // Wetterfahne mit eingeschnittenem Ende, darüber das kleine Kreuz.
      F.box(tx, 128, tz, 0.16, 4.2, 0.16, CITY.gold, { skip: 'b' });
      F.box(tx, 131.58, tz, 0.96, 0.14, 0.14, CITY.gold);
      F.poly([[tx + 1.5, 129.76, tz], [tx + 1.85, 129.1, tz], [tx, 129.1, tz],
        [tx, 130.42, tz], [tx + 1.85, 130.42, tz]], CITY.gold, { beide: true });
    }
  });
  return { w: 61.2, d: 44, h: 112.5 };
});

const ELPHI_ZIEGEL = 0x94503f;
/** Vorderseite, Ostseite, schräge Rückwand und schmale Westspitze.
 * Die Krone springt gegenüber dem Speicher zurück. Beide Grundrisse liefern
 * ihre eigenen vier Wandlängen und die Richtung nach außen. */
function elbSeiten(b, vorn, hinten, bauen) {
  const seite = ([x0, z0], [x1, z1], name) => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const w = Math.hypot(x1 - x0, z1 - z0);
    b.at(x, 0, z, Math.atan2(z0 - z1, x1 - x0), () => bauen(name, w, x, (x1 - x0) / w));
  };
  seite(vorn[0], vorn.at(-1), 'vorn');
  seite(vorn.at(-1), hinten[0], 'ost');
  seite(hinten[0], hinten.at(-1), 'hinten');
  seite(hinten.at(-1), vorn[0], 'west');
}

function speicherLuken(b, vorn, hinten) {
  const { G } = b;
  elbSeiten(b, vorn, hinten, (name, w) => {
    if (name === 'hinten') return;
    const west = name === 'west';
    const spalten = Math.max(3, Math.round(w / (b.lod ? 11 : 4.5)));
    const loch = b.lod ? 2.2 : 1.35;
    for (const y of b.lod ? [12, 27] : [8, 14, 20, 26, 33]) {
      // Unmittelbar unter der Plaza stehen die kleinen Luken dichter.
      const n = y === 33 ? 2 * spalten : spalten;
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w;
        if (west && y > 22 && y < 32 && Math.abs(x) < 5) continue;
        G.rect(x, y, 0.07, loch, loch, 0x423738, { licht: b.brennt(i, y) });
      }
    }
    if (west) G.rect(0, 23, 0.09, 8, 6, 0x372f33);
  });
}

function glaskrone(b, vorn, hinten, roof, ost) {
  const { G } = b;
  elbSeiten(b, vorn, hinten, (name, w, mitte, richtung) => {
    const breite = w - 2;
    // Ganz außen sieht man die schräge Rückseite über den Häusern.
    // Dort reicht auch in der Nähe die große Teilung.
    const grob = b.lod || name === 'hinten';
    const n = Math.max(3, Math.round(breite / (grob ? 8.6 : 3.25)));
    const schritt = breite / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * schritt - breite / 2;
      // Am gewellten Dach zählt die niedrigere der beiden Feldkanten.
      const links = mitte + richtung * (x - schritt / 2);
      const rechts = mitte + richtung * (x + schritt / 2);
      const oben = (name === 'ost'
        ? Math.min(ost((x - schritt / 2) / w + 0.5), ost((x + schritt / 2) / w + 0.5))
        : Math.min(roof(links), roof(rechts))) - 1.5;
      const zeile = grob ? 9.6 : 3.2;
      for (let y = 40, r = 0; y + 0.5 < oben; y += zeile, r++) {
        const h = Math.min(zeile - 0.24, oben - y);
        const ton = (i * 7 + r * 3) % 5 < 2 ? 0xdce6ee : 0xb7cbdb;
        G.rect(x, y, 0.1, schritt - 0.25, h, ton, { g: [0.95, 1.08], licht: b.brennt(i, r) });
      }
    }
    if (name === 'vorn') {
      // Die große gewölbte Öffnung über der Plaza.
      G.extrude(halfDisc(8.6, b.lod ? 6 : 12, 0, 38.6, 1), 0.13, 0.2, 0x8faabc, { caps: 'f', sides: false, licht: true });
    }
    if (!b.lod && name === 'vorn') {
      for (const [x, y] of [[-40, 66], [-26, 58], [-8, 50], [6, 62], [20, 54], [34, 47], [48, 58]]) G.disc(x, y, 0.16, 1.9, 0x8ea7ba, { seg: 12 });
    }
  });
}

landmark('elbphilharmonie', { places: ['Hamburg'], slot: 'skyline', title: 'Elbphilharmonie', backstein: [ELPHI_ZIEGEL] }, (b) => {
  const { F } = b;
  const near = !b.lod;
  b.xf([0, 0, 0], [0, 0, 0], 0.85, () => {
    // Keil aus Backstein (Westspitze schmal, Ostende tief) mit kleinen dunklen Fenstern
    const n = near ? 24 : 12;
    const edge = (inset) => {
      const front = [];
      const back = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = -62 + inset + (124 - 2 * inset) * t;
        front.push([x, -inset]);
        back.push([x, -(22 + 63 * ((x + 62) / 124)) + inset]);
      }
      return [front, back.reverse()];
    };
    const [f0, b0] = edge(0);
    prism(F, [...f0, ...b0], 0, 37, ELPHI_ZIEGEL, { g: [0.8, 1.02] });
    speicherLuken(b, f0, b0);
    // Plaza: helle Fuge
    const [f1, b1] = edge(1.5);
    prism(F, [...f1, ...b1], 37, 38.5, 0xe8dccb);
    // Glaskrone mit Wellendach: niedrig im Osten, Kamm an der Westspitze
    const [f2, b2] = edge(4);
    const roof = (x) => {
      const t = (x + 58) / 116;
      const s = 1 - t;
      return Math.max(72, 80 + 30 * s * s * (3 - 2 * s) + 4 * Math.sin(TAU * 1.5 * t));
    };
    // Die Ostseite hat zwei Senken. In der Ferne genügen vier Abschnitte,
    // aus der Nähe folgen acht der Rundung. Das Glas endet an derselben Kante.
    const teile = near ? 8 : 4;
    const punkt = (i) => 80 - 5 * Math.abs(Math.sin(i * TAU / teile));
    const ost = (t) => {
      const k = Math.floor(t * teile);
      return punkt(k) + (punkt(k + 1) - punkt(k)) * (t * teile - k);
    };
    const [ex, vorn] = f2[n];
    const tief = b2[0][1] - vorn;
    const kante = Array.from({ length: teile - 1 }, (_, i) => [ex, vorn + tief * (i + 1) / teile]);
    const ring = [...f2, ...kante, ...b2];
    loft(F, [[ring, 38.5], [ring, (x, z) => x === ex ? ost((z - vorn) / tief) : roof(x)]], 0xcbd8e0, { top: false, g: [0.92, 1.12] });
    const P = [];
    const idx = [];
    for (let i = 0; i <= n; i++) {
      const [x, z0] = f2[i];
      const z1 = b2[n - i][1];
      P.push(x, roof(x), z0, x, roof(x), z1);
      if (i < n - 1) idx.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    }
    // Das letzte Feld schließt an alle Punkte der östlichen Dachkante an.
    const rechts = 2 * n;
    idx.push(rechts - 2, rechts - 1, rechts + 1);
    let von = rechts;
    for (const [x, z] of kante) {
      const bis = P.length / 3;
      P.push(x, ost((z - vorn) / tief), z);
      idx.push(rechts - 2, bis, von);
      von = bis;
    }
    idx.push(rechts - 2, rechts + 1, von);
    b.dach(() => F.mesh(P, P.map((_, k) => (k % 3 === 1 ? 1 : 0)), idx, 0xe2e9ea));
    glaskrone(b, f2, b2, roof, ost);
  });
  return { w: 105.4, d: 72.3, h: 95.6 };
});

// --- Containerbrücke und Hafen ----------------------------------------------------------------------------------
const CONTAINER = [0xc4553f, 0x4b7ba6, 0x5f9a6e, 0xe09a55, 0xe8c95a, 0x9a8fb8];

/** Stapel aus nx × nz × ny Containern (12,2 × 2,6 × 2,4 m) um (x, z), längs x; seed wählt die Farben. */
export function containers(b, x, z, nx, nz, ny, seed = 1) {
  const { F } = b;
  let k = seed * 7;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const h = Math.max(1, ny - ((i * 3 + j * 5 + seed) % 3 === 0 ? 1 : 0));
      for (let l = 0; l < h; l++) {
        k = (k * 31 + 17) % 101;
        const cx = x + (i - (nx - 1) / 2) * 12.6;
        const cz = z + (j - (nz - 1) / 2) * 2.7;
        F.box(cx, l * 2.6, cz, 12.2, 2.5, 2.45, CONTAINER[k % CONTAINER.length], { g: [0.86, 1.04] });
        if (!b.lod) for (const s of [-1, 1]) F.box(cx, l * 2.6 + 0.3, cz + s * 1.24, 11.6, 1.9, 0.05, mix(CONTAINER[k % CONTAINER.length], 0x000000, 0.12), { skip: 'tb' });
      }
    }
  }
}

/**
 * Containerbrücke (Ursprung landseitig am Ende des Hecks, Ausleger nach −z übers Wasser), Schienen bei z = −22 und
 * −52. raised = Ausleger hochgeklappt.
 */
export function crane(b, raised = false) {
  const { F, L } = b;
  const near = !b.lod;
  const steel = 0xa9bfd0;
  const legs = 0x8aa2b6;
  for (const z of [-22, -52]) {
    F.box(0, 0, z, 36, 0.8, 0.8, PAL.darkMetal);
    for (const sx of [-1, 1]) {
      F.rod([sx * 11, 0, z], [sx * 9, 48, z], 1.3, legs, { seg: 4, caps: true });
      F.box(sx * 11, 0, z, 4, 1.6, 3, 0xd9534a, { g: [0.8, 1] });
    }
    F.box(0, 40, z, 20, 2.4, 2.4, legs);
    F.box(0, 46.6, z, 19, 1.6, 2.4, legs); // trägt das Heck (sonst hingen Heck, Maschinenhaus und Ausleger in der Luft)
  }
  for (const sx of [-1, 1]) F.box(sx * 9.5, 46.6, -37, 2.6, 2.4, 33, legs);
  // Heck mit Maschinenhaus, Ausleger am Gelenk z = −48
  F.box(0, 48, -24, 3.6, 3.5, 48, steel);
  F.box(0, 51.5, -12, 10, 6, 6, 0xf0e9da, { g: [0.9, 1.02] });
  F.box(0, 51.5, -44, 2.4, 14, 2.4, legs);
  F.rod([0, 65, -44], [0, 51.5, -2], 0.3, legs, { seg: 4 });
  const boom = () => {
    F.box(0, 0, -37, 3.2, 4.2, 74, steel, { g: [0.88, 1.04] });
    // Scheinwerfer unter dem Ausleger: Am Kai wird auch nachts geladen
    for (let z = -6; z > -74; z -= 11) for (const s of [-1, 1]) L.ball(s * 1.3, -0.3, z, 0.42, 0xfff1d0, { ws: 4, hs: 2, flat: true });
    if (near) for (let i = 0; i < 6; i++) F.rod([1.65, 0.3, -6 - i * 12], [1.65, 3.9, -12 - i * 12], 0.18, 0xe6eef4, { seg: 3 });
    // Katze mit Führerhaus, Spreader an Seilen
    if (!raised) {
      F.box(0, -3, -37, 5, 3, 6, steel);
      F.box(1.5, -6, -36, 3, 3, 3, 0xf0e9da);
      F.box(0, -25, -37, 2.5, 0.8, 12, 0xe8c95a);
      for (const dz of [-4, 4]) F.rod([0, -3, -37 + dz * 0.7], [0, -24.2, -37 + dz], 0.1, PAL.darkMetal, { seg: 3 });
    }
  };
  const th = raised ? 1.3 : 0.07;
  b.xf([0, 49.5, -48], [th, 0, 0], 1, boom);
  // Abspannung vom Portalkopf zur Auslegermitte (in Weltlage gerechnet, damit sie beim Hochklappen mitgeht)
  F.rod([0, 65, -44], [0, 49.5 + 4.2 * Math.cos(th) + 40 * Math.sin(th), -48 + 4.2 * Math.sin(th) - 40 * Math.cos(th)], 0.3, legs, { seg: 4 });
  // Warnlichter
  L.ball(0, 65.4, -44, 0.5, 0xff5a4a, { ws: 6, hs: 3 });
  L.ball(0, 57.6, -12, 0.4, 0xff5a4a, { ws: 6, hs: 3 });
  return { w: 36, d: 122, h: raised ? 110 : 66, rail: 22 };
}

landmark('containerCrane', { places: ['Hamburg', 'Bremen', 'Kiel'], slot: 'open', title: 'Containerbrücke' }, (b) => {
  // Kaiplatte unter beiden Schienen: wo sie ohne Hafen steht (am Rand eines Orts), steht sie nicht auf der Wiese.
  // overhang: bis zur Platte hängt das Heck nur in der Luft – dort beginnt ihr Grundriss (kit/layout.js footprint)
  const slab = { z: -37, d: 40 };
  const { F, W } = b;
  F.box(0, 0, slab.z, 36, 0.06, slab.d, 0xa8a49c, { skip: 'b' });
  // Dahinter das Hafenbecken, so weit der Ausleger reicht: ringsum die Kaimauer, vorn mit Fendern
  const [z0, z1] = [slab.z - slab.d / 2, -121.4];
  const mitte = (z0 + z1) / 2;
  F.box(0, 0, mitte, 35, 0.12, z0 - z1 - 1, 0x4f7f8d, { skip: 'bfklr' });
  W.poolRect(0, 0.32, mitte, 34.6, z0 - z1 - 1.6, WATER, { rings: 0.05 });
  for (const z of [z0 - 0.5, z1 + 0.5]) F.box(0, 0, z, 36, 0.66, 1, QUAY, { skip: 'b' });
  for (const s of [-1, 1]) F.box(s * 17.6, 0, mitte, 0.8, 0.66, z0 - z1 - 2, QUAY, { skip: 'bfk' });
  if (!b.lod) for (let i = 0; i < 6; i++) F.cyl((i - 2.5) * 6, 0.66, z0 - 0.5, 0.22, 0.3, 0.5, PAL.darkMetal, { seg: 7 });
  // Am Kai liegt ein Leichter mit Ladung
  const kahn = [[-14.6, -3.6], [13.2, -3.6], [15.4, 0], [13.2, 3.6], [-14.6, 3.6]].map(([x, z]) => [x, z + z0 - 6.4]);
  loft(F, [[kahn, 0.14], [kahn, 1.9]], [0x3f4a5c], { smooth: 0.5, capCol: 0x8d5b4a });
  b.at(0, 1.92, 0, 0, () => containers(b, -1.6, z0 - 6.4, 2, 2, 2, 6));
  // Zwischen den Schienen warten Container
  b.at(0, 0.06, 0, 0, () => { containers(b, 0, -33, 1, 3, 3, 4); containers(b, 0, -44, 1, 2, 2, 9); });
  return { ...crane(b), overhang: -slab.z - slab.d / 2 };
});
landmark('containerStack', { places: [], slot: 'open', title: 'Containerstapel' }, (b) => {
  containers(b, 0, -3, 3, 2, 4, 3);
  return { w: 38, d: 6, h: 10.4 };
});

landmark('hamburgHafen', { places: ['Hamburg'], slot: 'river', far: true, title: 'Containerhafen' }, (b) => {
  const { F, W } = b;
  // Kai mit Kante, dahinter Wasser bis zum Ende der Ausleger und ein Schiff am Kai. Der Kai liegt q Meter über dem
  // Wasser und ist kd Meter tief: so hoch wie das Ufer der Elbe im Ort (map/rivers.js), an dem er steht
  const q = 3.2;
  const kd = 58;
  F.box(0, 0, -kd / 2, 200, q, kd, 0xa8a49c, { g: [0.85, 1] });
  F.box(0, q, -kd + 0.4, 200, 0.4, 0.8, 0xd8d3c8);
  W.poolRect(0, 0.05, -100, 200, 84, WATER, { rings: 0.1 });
  b.at(-60, q, 0, 0, () => crane(b));
  b.at(-8, q, 0, 0, () => crane(b, true));
  b.at(44, q, 0, 0, () => crane(b));
  b.at(0, q, 0, 0, () => {
    containers(b, -30, -8, 3, 3, 3, 2);
    containers(b, 30, -10, 3, 4, 4, 5);
    containers(b, 82, -6, 2, 2, 2, 9);
  });
  // Containerschiff: dunkler Rumpf, weißes Deckshaus hinten, bunte Ladung. Es liegt beladen im Wasser: Vom roten
  // Unterwasserschiff schaut nur ein Streifen von red Metern über die Wasserlinie, das Deck liegt deck Meter hoch
  const len = 150;
  const hull = [[-len / 2, -6], [len / 2 - 14, -6], [len / 2, 0], [len / 2 - 14, 6], [-len / 2, 6]];
  const shipZ = -76;
  const red = 0.6;
  const deck = 10.6;
  b.at(0, 0, shipZ, 0, () => {
    prism(F, hull, 0, red, 0xb5443a);
    prism(F, hull, red, deck, 0x3f4a5c, { g: [0.9, 1.05] });
    F.box(-len / 2 + 10, deck, 0, 12, 14, 11, 0xf4f1ea, { g: [0.9, 1.02] });
    F.box(-len / 2 + 10, deck + 14, 0, 14, 1, 12, 0xf4f1ea);
    F.box(-len / 2 + 4, deck, 0, 3, 22, 3, 0x3f4a5c);
    for (let i = 0; i < 6; i++) b.G.rect(-len / 2 + 5 + i * 2, deck + 11.5, 5.52, 1.4, 1.2, GLASS, { licht: true });
    b.at(10, deck, 0, 0, () => containers(b, 0, 0, 8, 4, 3, 4));
  });
  return { w: 200, d: 142, h: q + 122.5, quay: { d: kd, y: q } };
});
