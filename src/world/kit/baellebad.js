// Das Bällebad an der Parklücke von Leuna (#576). Vom 30.03. bis zum 04.04.2023 hatte Adam dort in einem Einkaufszentrum sein
// eigenes: ein großes Becken, ein kleines für Nichtschwimmer und eine Kasse, der Rand aus riesigen Bausteinen, an denen er sich
// ständig stieß, und dahinter ein Dschungel (youtu.be/0V_p1Y-0-hQ, 0:00, 1:02, 2:32, 14:53 und 20:52). Was hier passiert, spielt
// game/erlebnis.js (data-erlebnis-baellebad.js).
//
// Den Stand haben wir uns ausgedacht, auch das Schild. Zum Platz und zur Straße ist er offen, damit man die Bälle schon vom Wagen
// aus sieht: links vorn das kleine Becken, hinten das große mit zwei Stufen davor, rechts vorn die Kasse.
//
// Die Bälle, der Bällemeister und der Gast kommen aus world/xxl/baellebad.js: Sie bewegen sich. Aus der Ferne zeigt dieser Baustein
// ein paar bunte Flecken.
import { PAL, mix } from './citycore.js';
import { leuchtschrift } from './leuchtschrift.js';
import { frei } from './stil.js';

/**
 * Maße (m): Ursprung in der Mitte der Grundfläche auf dem Platz, die Front schaut nach +z, zum heranfahrenden Wagen, die linke Seite
 * zur Straße. gross und klein: die Becken innen, x0 … x1, z0 … z1, rand: Oberkante ihres Rands, y: so hoch liegt die oberste Lage
 * Bälle (ihre Mitte). stein: so dick ist der Rand, r: Halbmesser eines Balls.
 */
export const BAD = {
  w: 5.6, d: 3.9, boden: 0.1, h: 2.74, stein: 0.2, r: 0.055,
  gross: { x0: -0.72, x1: 2.5, z0: -1.62, z1: 0.26, rand: 0.56, y: 0.535 },
  klein: { x0: -2.46, x1: -1.18, z0: -0.16, z1: 1.06, rand: 0.33, y: 0.31 },
};
const B = BAD;
/** Die Farben der Bälle: eine mehr, als das Becken Ecken hat (0V_p1Y-0-hQ 14:50). Die letzte bleibt beim Sortieren in der Mitte. */
export const BALLFARBEN = [PAL.red, PAL.signYellow, PAL.signBlue, PAL.signGreen, PAL.orange];
export const BAD_FARBEN = frei({
  wand: PAL.skyHorizon, himmel: PAL.marine, hell: PAL.frame, boden: PAL.concrete, tief: PAL.asphalt, metall: PAL.steel, dunkel: PAL.darkMetal,
  rot: PAL.red, gelb: PAL.signYellow, blau: PAL.signBlue, gruen: PAL.signGreen, orange: PAL.orange, holz: PAL.birch,
});
const C = BAD_FARBEN;
const BUNT = [C.rot, C.gelb, C.blau, C.gruen, C.orange];
/** Die Stufen vor dem großen Becken: Mitte x, Vorderkante, [Oberkante, Tiefe] von vorn. Hier nimmt Mini Adam Anlauf. */
export const STUFEN = { x: 0.32, b: 0.84, vorn: 1.06, stufen: [[0.25, 0.3], [0.41, 0.3]] };
/** Die Kasse: Mitte, Breite, Tiefe, Oberkante. Mini Adam steht dahinter, der Gast davor. */
export const THEKE = { x: 1.86, z: 1.42, b: 1.0, t: 0.34, oben: 0.62 };

/** Ein riesiger Baustein mit Noppen, u – v lang, z quer: Mitte (x, z), Unterkante y. */
function baustein(b, x, y, z, w, h, d, col, noppen = true) {
  const { F } = b;
  F.rbox(x, y, z, w - 0.006, h - 0.004, d - 0.006, 0.014, col, { seg: 1 });
  if (!noppen) return;
  const [nx, nz] = [Math.max(1, Math.round(w / 0.2)), Math.max(1, Math.round(d / 0.2))];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) F.cyl(x - w / 2 + ((i + 0.5) * w) / nx, y + h - 0.006, z - d / 2 + ((k + 0.5) * d) / nz, 0.058, 0.056, 0.036, mix(col, C.hell, 0.08), { seg: 12 });
}

/** Der Rand eines Beckens: Bausteine im Verband, je Lage h hoch. Nebeneinander und übereinander liegt nie zweimal dieselbe Farbe. */
function rand(b, { x0, x1, z0, z1, rand: oben }, lagen, farbe0) {
  const t = B.stein;
  const h = (oben - B.boden) / lagen;
  const seiten = [
    // vorn und hinten bis über die Ecken, links und rechts dazwischen
    [x0 - t, x1 + t, z1 + t / 2, 0], [x0 - t, x1 + t, z0 - t / 2, 0], [z0, z1, x0 - t / 2, 1], [z0, z1, x1 + t / 2, 1],
  ];
  for (let l = 0; l < lagen; l++) {
    let f = farbe0 + l * 2;
    for (const [von, bis, quer, dreht] of seiten) {
      const n = Math.round((bis - von) / 0.42);
      const w = (bis - von) / n;
      // die zweite Lage ist um einen halben Stein versetzt
      const kanten = l % 2 ? [von, ...Array.from({ length: n }, (_, i) => von + (i + 0.5) * w), bis] : Array.from({ length: n + 1 }, (_, i) => von + i * w);
      for (let i = 0; i + 1 < kanten.length; i++) {
        const [a, e] = [kanten[i], kanten[i + 1]];
        const [m, g] = [(a + e) / 2, e - a];
        const col = BUNT[f++ % BUNT.length];
        if (dreht) baustein(b, quer, B.boden + l * h, m, t, h, g, col, l === lagen - 1);
        else baustein(b, m, B.boden + l * h, quer, g, h, t, col, l === lagen - 1);
      }
    }
  }
}

/** Ein Blatt aus dem Dschungel: am Stiel (x, y, z), nach ry gedreht, um neigt nach außen gekippt, l lang, breit: halbe Breite. */
function blatt(b, x, y, z, ry, neigt, l, breit, col) {
  const n = 7;
  b.at(x, y, z, ry, () => b.xf([0, 0, 0], [neigt, 0, 0], 1, () => {
    // (in der Mitte geknickt, sonst sähe es aus wie Pappe)
    for (const s of [-1, 1]) {
      const pts = Array.from({ length: n + 1 }, (_, i) => {
        const w = breit * Math.sin((i / n) * Math.PI) ** 0.7 * (1.15 - 0.5 * (i / n));
        return [[0, (i / n) * l, -0.05 * l * (i / n) ** 2], [s * w, (i / n) * l + 0.3 * w, -0.05 * l * (i / n) ** 2 + 0.35 * w]];
      });
      for (let i = 0; i < n; i++) {
        const [[a, c], [d, e]] = [pts[i], pts[i + 1]];
        const farbe = s > 0 ? col : mix(col, C.hell, 0.1);
        // von beiden Seiten
        if (s > 0) {
          b.F.quad(a, c, e, d, farbe);
          b.F.quad(d, e, c, a, farbe);
        } else {
          b.F.quad(c, a, d, e, farbe);
          b.F.quad(e, d, a, c, farbe);
        }
      }
    }
  }));
}
function dschungel(b) {
  const { F } = b;
  const gruen = [PAL.crown[0], PAL.crown[1], PAL.crown[2], PAL.palme[0]];
  for (const [i, [x, z, s]] of [[-2.3, -1.5, 1.2], [-1.42, -1.62, 0.9], [2.6, 0.7, 0.8]].entries()) {
    F.lathe(x, B.boden, z, [[0, 0], [0.13 * s, 0], [0.17 * s, 0.26 * s], [0.15 * s, 0.26 * s], [0.14 * s, 0.22 * s], [0, 0.22 * s]], [C.orange, C.rot, C.blau][i], { seg: 14 });
    // (vorn rechts ist neben der Wand nur wenig Platz)
    const n = i === 2 ? 5 : 11;
    for (let k = 0; k < n; k++) blatt(b, x, B.boden + 0.2 * s, z, i === 2 ? -Math.PI / 2 + (k - 2) * 0.55 : k * 2.4 + i, 0.12 + 0.62 * (((k * 7) % 5) / 5), (0.62 + 0.55 * (((k * 3) % 4) / 4)) * s, 0.13 * s, gruen[(k + i) % 4]);
  }
  // Ranken hinten an der Wand, dazwischen Rosen (20:27)
  const wand = -B.d / 2 + 0.115;
  for (let i = 0; i < 12; i++) {
    const x = -2.4 + i * 0.44 + 0.08 * Math.sin(i * 2.7);
    const l = 0.4 + 0.42 * Math.abs(Math.sin(i * 1.9 + 0.6));
    F.rod([x, B.h - 0.06, wand], [x + 0.05 * Math.sin(i), B.h - l - 0.05, wand + 0.02], 0.008, gruen[2], { seg: 5 });
    for (let k = 0; k * 0.105 < l; k++) blatt(b, x + 0.05 * Math.sin(i) * (k / 6), B.h - 0.08 - k * 0.105, wand + 0.012, (k % 2 ? 0.55 : -0.55) + 0.25 * Math.sin(i + k), Math.PI * 0.8, 0.2, 0.065, gruen[(k + i) % 4]);
    if (i % 2) for (let k = 0; k < 2; k++) F.ball(x + (k ? 0.12 : -0.07), B.h - 0.22 - k * 0.21, wand + 0.07, 0.048, C.rot, { ws: 9, hs: 7 });
  }
}

function theke(b) {
  const { F, L } = b;
  const { x, z, b: w, t, oben } = THEKE;
  const h = (oben - B.boden - 0.03) / 2;
  for (let l = 0; l < 2; l++) {
    const n = l ? 3 : 2;
    for (let i = 0; i < n; i++) baustein(b, x - w / 2 + ((i + 0.5) * w) / n, B.boden + l * h, z, w / n, h, t, BUNT[(i * 2 + l * 3 + 2) % 5], false);
  }
  F.rbox(x, oben - 0.03, z, w + 0.06, 0.03, t + 0.06, 0.012, C.hell, { seg: 1, bottom: true });
  // das „Kassensystem“: ein Bildschirm auf einem Kasten, zu Mini Adam gedreht, zur Kundschaft eine kleine Anzeige
  b.at(x + 0.24, oben, z, -0.2, () => {
    F.rbox(0, 0, 0, 0.32, 0.09, 0.26, 0.015, C.dunkel, { seg: 2 });
    F.box(0, 0.02, -0.132, 0.28, 0.05, 0.006, C.metall, { skip: 'f' });
    F.box(0, 0.09, 0.02, 0.05, 0.07, 0.03, C.dunkel, { skip: 'b' });
    b.xf([0, 0.15, 0.02], [0.2, 0, 0], 1, () => {
      F.rbox(0, 0, 0, 0.3, 0.19, 0.03, 0.012, C.dunkel, { seg: 2, bottom: true });
      L.box(0, 0.018, -0.0155, 0.26, 0.155, 0.002, PAL.skyHorizon, { flat: true });
      L.box(0, 0.05, 0.0155, 0.17, 0.07, 0.002, C.gruen, { flat: true });
    });
  });
  leuchtschrift(b, 'KASSE', x - 0.18, B.boden + h + 0.035, z + t / 2 + 0.004, h * 0.6, C.hell, { teil: F, dick: 0.11 });
}

function huelle(b) {
  const { F, G, L } = b;
  const near = !b.lod;
  const { w, d, h, boden } = B;
  const [X, Z] = [w / 2, d / 2];
  F.box(0, 0, 0, w, boden, d, C.boden, { skip: 'b' });
  // bunte Matten wie Puzzleteile
  if (near) for (let i = 0; i < 7; i++) for (let k = 0; k < 5; k++) if ((i + k) % 2) F.box(-X + ((i + 0.5) * w) / 7, boden, -Z + ((k + 0.5) * d) / 5, w / 7 - 0.02, 0.004, d / 5 - 0.02, mix(BUNT[(i * 2 + k) % 5], C.hell, 0.5), { skip: 'b' });
  // hinten und rechts eine Wand (alles ein Stück versetzt: Zwei Flächen in derselben Ebene flimmern)
  F.box(0, boden, -Z + 0.06, w - 0.06, h - boden, 0.08, C.wand, { skip: 'b' });
  F.box(X - 0.06, boden, 0.05, 0.08, h - boden, d - 0.16, C.wand, { skip: 'b' });
  G.rect(-0.05, boden, -Z + 0.106, w - 0.24, h - boden - 0.05, C.wand, { licht: true });
  b.at(X - 0.106, 0, 0.05, -Math.PI / 2, () => G.rect(0, boden, 0, d - 0.24, h - boden - 0.05, C.wand, { licht: true, k: 0.95 }));
  for (const [x, z] of [[-X + 0.065, Z - 0.065], [X - 0.065, Z - 0.065], [-X + 0.065, -Z + 0.065]]) F.box(x, 0, z, 0.16, h, 0.16, C.hell, { skip: 'tb' });
  // Blende mit der Schrift, jeder Buchstabe in der Farbe eines Balls
  const blende = 0.68;
  F.box(0, h - 0.02, Z - 0.03, w + 0.08, blende, 0.13, C.himmel, { skip: 't' });
  F.box(-X + 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.himmel, { skip: 't' });
  F.box(X - 0.03, h - 0.02, -0.06, 0.13, blende, d - 0.12, C.himmel, { skip: 't' });
  F.box(0, h - 0.02, -Z + 0.055, w - 0.1, blende, 0.1, C.himmel, { skip: 't' });
  F.box(0, h + blende - 0.02, 0.02, w + 0.16, 0.07, d + 0.04, C.hell);
  const schrift = (hoch, y, z, weit) => [...'BÄLLEBAD'].forEach((c, i) => leuchtschrift(b, c, (i - 3.5) * weit, y, z, hoch, mix(BUNT[(i * 2) % 5], C.hell, 0.22), { dick: 0.115 }));
  schrift(0.4, h + 0.12, Z + 0.047, 0.53);
  b.at(-X - 0.047, 0, 0, -Math.PI / 2, () => schrift(0.32, h + 0.16, 0, 0.42));
  F.box(0, h - 0.05, 0, w - 0.1, 0.05, d - 0.1, C.hell, { skip: 'tfkrl' });
  // auf dem Dach ein paar riesige Bälle
  const dach = h + blende + 0.05;
  for (const [i, [x, z, r]] of [[-2.2, 1.45, 0.36], [-1.52, 1.5, 0.3], [-1.84, 0.95, 0.33], [2.3, 1.5, 0.32], [1.74, 1.46, 0.26]].entries()) F.ball(x, dach + r - 0.02, z, r, BUNT[i], { ws: near ? 18 : 8, hs: near ? 12 : 6 });
  const mass = {
    w, d, h: dach + 0.72, steht: { breit: w, tief: d, rand: 0.6 },
    regendach: { halb: X + 0.06, hinten: -Z, vorn: Z + 0.04, h }, fleck: [w + 0.4, d + 0.4],
  };
  const { gross, klein, stein } = B;
  for (const k of [gross, klein]) {
    const [bx, bz, mx, mz] = [k.x1 - k.x0, k.z1 - k.z0, (k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2];
    if (near) {
      // unter den Bällen ist es dunkel
      F.box(mx, boden, mz, bx, k.y - boden - 0.2, bz, C.tief, { skip: 'bfkrl' });
      continue;
    }
    F.box(mx, boden, mz, bx + stein * 2, k.rand - boden, bz + stein * 2, C.blau, { skip: 'b' });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) F.box(k.x0 + ((i + 0.5) * bx) / 4, k.rand, k.z0 + ((j + 0.5) * bz) / 3, bx / 4, 0.03, bz / 3, BUNT[(i * 2 + j * 3) % 5], { skip: 'b' });
  }
  if (!near) {
    F.box(THEKE.x, boden, THEKE.z, THEKE.b, THEKE.oben - boden, THEKE.t, C.gelb, { skip: 'b' });
    return mass;
  }
  rand(b, gross, 2, 0);
  rand(b, klein, 1, 3);
  let z = STUFEN.vorn;
  for (const [i, [oben, tief]] of STUFEN.stufen.entries()) {
    const n = 2;
    for (let k = 0; k < n; k++) baustein(b, STUFEN.x + (k - 0.5) * (STUFEN.b / n), boden, z - tief / 2, STUFEN.b / n, oben - boden, tief, BUNT[(i * 2 + k * 3 + 1) % 5], false);
    z -= tief;
  }
  // an jedem Becken steht, für wen es ist
  const tafel = (x, y, zz, br, hoch, text) => {
    F.rbox(x, y, zz, br, hoch * 1.9, 0.024, 0.01, C.hell, { seg: 1, bottom: true });
    leuchtschrift(b, text, x, y + hoch * 0.45, zz + 0.0135, hoch, C.blau, { teil: F, dick: 0.11 });
  };
  tafel((klein.x0 + klein.x1) / 2, 0.14, klein.z1 + stein + 0.012, 1.2, 0.08, 'NICHTSCHWIMMER');
  tafel(1.05, 1.02, -Z + 0.115, 1.56, 0.13, 'SCHWIMMER');
  for (const x of [-1.7, 0.1, 1.9]) L.box(x, h - 0.1, 0, 1.1, 0.045, 0.1, PAL.haze, { flat: true });
  dschungel(b);
  theke(b);
  // ein Rettungsring an der Wand
  b.at(-0.22, 1.42, -Z + 0.17, 0, () => {
    for (let i = 0; i < 8; i++) b.xf([0, 0, 0], [Math.PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, 0.24, 0.062, i % 2 ? C.hell : C.rot, { seg: 4, tube: 9, a0: (i * Math.PI) / 4, a1: ((i + 1) * Math.PI) / 4 }));
  });
  return mass;
}

/** Parkschild vor der Lücke, unter dem P: drei Bälle (platzladen.js parkschild). */
export function badZeichen(b, y) {
  const kreis = (x, yy, r, col) => b.F.extrude(Array.from({ length: b.lod ? 7 : 16 }, (_, i) => [x + Math.cos((i / (b.lod ? 7 : 16)) * Math.PI * 2) * r, yy + Math.sin((i / (b.lod ? 7 : 16)) * Math.PI * 2) * r]), 0.045, 0.062, col, { caps: 'f' });
  kreis(-0.13, y + 0.13, 0.095, C.rot);
  kreis(0.09, y + 0.12, 0.085, C.blau);
  kreis(-0.01, y + 0.295, 0.09, C.orange);
}

/** Meldet das Bällebad mit prop(name, kind, make, o) im Baukasten der Straße an (platzladen.js). */
export const baellebad = (prop) => prop('platzBaellebad', 'market', huelle, { tints: [0xffffff] });
