// Terrassen, vor denen in echt der Brunnen steht, den das Spiel schon hat: die Bethesda Terrace im Central Park.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { outward } from './wahrzeichen-formen.js';
import { bogenrand } from './ortsbild-plaetze.js';
import { loch } from './ortsbild-grossstadt.js';

const viertel = Math.PI / 2;
const stein = mix(mix(STEIN.sandstein, STEIN.bruch, 0.72), STEIN.kalk, 0.12);
const BETHESDA = {
  stein, hell: mix(stein, STEIN.kalk, 0.35), dunkel: mix(stein, P.ink, 0.35), stufe: mix(STEIN.feldstein, STEIN.kalk, 0.35), tief: mix(stein, P.ink, 0.75),
  ziegel: mix(FASSADE.dunkelrot, STEIN.feldstein, 0.42), streifen: STEIN.grauwacke, weg: mix(FASSADE.beton, STEIN.kalk, 0.3), fliese: mix(mix(STEIN.gelbsand, P.brick, 0.25), P.ink, 0.42),
};

/** Durchbrochene Brüstung zwischen zwei Pfosten: Sockel, Handlauf und dazwischen Rauten mit einem Knopf in der Mitte. */
function bruestung(b, x0, x1, y, z, h, { hell, stein: s, dunkel }) {
  const { F, lod } = b;
  const [m, w] = [(x0 + x1) / 2, x1 - x0];
  F.box(m, y, z, w, 0.18, 0.4, s, { skip: 'b' });
  F.box(m, y + h - 0.16, z, w, 0.16, 0.44, hell, { bottom: true });
  const n = Math.max(1, Math.round(w / 0.78));
  const [feld, hoch] = [w / n, h - 0.34];
  if (lod) return void F.box(m, y + 0.18, z, w, hoch, 0.16, mix(s, dunkel, 0.5), { skip: 'tb' });
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * feld;
    for (const k of [-1, 1]) b.xf([x, y + 0.18 + hoch / 2, z], [0, 0, k * Math.atan2(hoch, feld)], 1, () => F.box(0, -0.05, 0, Math.hypot(hoch, feld) - 0.08, 0.1, 0.16 + k * 0.02, s, { bottom: true }));
    F.box(x, y + 0.18 + hoch / 2 - 0.12, z, 0.24, 0.24, 0.24, hell, { bottom: true });
  }
  for (let i = 1; i < n; i++) F.box(x0 + i * feld, y + 0.18, z, 0.1, hoch, 0.22, s, { skip: 'tb' });
}

/** Pfosten mit Schild auf der Vorderseite und einer Haube, w breit und h hoch. */
function pfosten(b, x, y, z, w, h, { hell, stein: s, dunkel }, schild = true) {
  const { F, lod } = b;
  F.box(x, y, z, w, h, w, s, { skip: 'b' });
  F.box(x, y, z, w + 0.16, h * 0.14, w + 0.16, s, { skip: 'b' });
  F.box(x, y + h, z, w + 0.22, 0.16, w + 0.22, hell, { bottom: true });
  F.frust(x, y + h + 0.16, z, w + 0.06, w + 0.06, w * 0.4, w * 0.4, w * 0.34, s, { skip: 'b' });
  F.box(x, y + h + 0.16 + w * 0.34, z, w * 0.3, w * 0.22, w * 0.3, hell, { skip: 'b' });
  if (!schild || lod) return;
  F.box(x, y + h * 0.24, z + w / 2 + 0.03, w * 0.66, h * 0.62, 0.06, hell, { skip: 'kb' });
  F.extrude(outward([[x - w * 0.22, y + h * 0.76], [x - w * 0.2, y + h * 0.5], [x, y + h * 0.32], [x + w * 0.2, y + h * 0.5], [x + w * 0.22, y + h * 0.76]]), z + w / 2 + 0.06, z + w / 2 + 0.12, dunkel);
}

// New York, die Bethesda Terrace hinter dem Engelsbrunnen: sieben Bogen unter einer Brüstung aus durchbrochenem Sandstein, dahinter
// die Halle mit den Fliesen, links und rechts je eine breite Freitreppe mit Wangen und Pfosten. Fast so groß wie in echt.
export const bethesdaTerrace = quader(bauwerk(46, 17, 9.4, b => {
  const { F, G, lod } = b;
  const { stein: s, hell, dunkel, stufe, tief, ziegel, streifen, weg, fliese } = BETHESDA;
  const [z, hinten] = [-7.6, -16.7];
  const [oben, halb] = [5.3, 10.6];
  const boegen = [-8.55, -6.05, -2.75, 0, 2.75, 6.05, 8.55];

  // Platz davor: rote Ziegel mit hellen Bändern
  F.box(0, 0, -4.05, 45.6, 0.07, 7.7, ziegel, { skip: 'b' });
  for (const x of [-10.6, -5.3, 0, 5.3, 10.6]) F.box(x, 0.07, -4.1, 0.34, 0.015, 7.4, streifen, { skip: 'b' });
  F.box(0, 0.07, -1.2, 45.4, 0.025, 0.5, streifen, { skip: 'b' });

  // Bogenwand mit sieben offenen Bogen, darüber Gesims und Fries
  const [w, r, kaempfer] = [2.16, 1.08, 2.75];
  const n = lod ? 6 : 12;
  const umriss = [[-halb, 0]];
  for (const x of boegen) umriss.push([x - r, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [x + r * Math.cos(a), kaempfer + r * Math.sin(a)]; }), [x + r, 0]);
  umriss.push([halb, 0], [halb, oben], [-halb, oben]);
  F.extrude(outward(umriss), z - 0.7, z, s);
  for (const x of boegen) {
    F.extrude(bogenrand(w + 0.02, 0, 0.2, n).map(([px, py]) => [x + px, kaempfer + py]), z, z + 0.12, hell);
    if (lod) continue;
    for (const k of [-1, 1]) F.box(x + k * (r + 0.1), kaempfer - 0.2, z + 0.06, 0.26, 0.2, 0.18, hell, { skip: 'k', bottom: true });
  }
  // Säulen vor den schmalen Pfeilern, runde Scheiben in den Zwickeln
  for (const x of [-7.3, -1.375, 1.375, 7.3]) {
    F.cyl(x, 0, z + 0.1, 0.17, 0.16, kaempfer - 0.2, hell, { seg: lod ? 5 : 8 });
    if (!lod) F.box(x, 0, z + 0.12, 0.46, 0.4, 0.4, s, { skip: 'kb' });
    if (!lod) F.disc(x, 4.28, z + 0.02, 0.2, dunkel, { seg: 8 });
  }
  F.box(0, 4.62, z + 0.06, 2 * halb, 0.14, 0.12, hell, { skip: 'k', bottom: true });
  F.box(0, oben - 0.26, z + 0.14, 2 * halb, 0.26, 0.28, hell, { skip: 'k', bottom: true });

  // Halle: Decke mit farbigen Fliesen, hinten sieben flache Nischen
  F.box(0, 4.35, (z - 0.7 + hinten) / 2, 2 * halb, oben - 4.35, z - 0.7 - hinten, weg, { skip: 'f' });
  b.xf([0, 4.34, (z - 0.7 - 13) / 2], [viertel, 0, 0], 1, () => {
    F.rect(0, -2.35, 0, 2 * halb, 4.7, fliese);
    if (!lod) for (let i = -7; i <= 7; i++) F.rect(i * 1.4, -2.35, 0.02, 0.16, 4.7, dunkel);
  });
  F.box(0, 0, (hinten - 13) / 2, 2 * halb, 4.35, -13 - hinten, dunkel, { skip: 'tb' });
  for (const k of [-1, 1]) F.box(k * (halb - 0.35), 0, (z - 0.7 - 13) / 2, 0.7, 4.35, z - 0.7 + 13, s, { skip: 'tb' });
  F.box(0, 0, (z - 13) / 2 - 0.1, 2 * halb - 1.4, 0.05, z + 13 - 0.2, ziegel, { skip: 'b' });
  b.at(0, 0, -13, 0, () => {
    for (const x of boegen) {
      loch(b, x, 0.5, 1.7, 3.2, false, lod ? fliese : tief);
      if (!lod) F.extrude(arch(x, 1.3, 0.7, 2.8, 6), 0.03, 0.05, fliese, { caps: 'f', sides: false });
    }
    for (const x of [-4.4, 4.4]) G.box(x, 3.5, 0.16, 0.3, 0.5, 0.3, FASSADE.licht, { bottom: true, licht: true });
  });

  // Vorlagen zwischen den Bogen mit Spitze über der Brüstung
  for (const x of [-4.4, 4.4]) {
    F.box(x, 0, z + 0.16, 0.86, oben, 0.32, s, { skip: 'kb' });
    F.box(x, 0, z + 0.22, 1.02, 0.7, 0.44, s, { skip: 'kb' });
    if (!lod) for (const k of [-1, 1]) F.cyl(x + k * 0.3, 0.7, z + 0.34, 0.09, 0.09, 2.2, hell, { seg: 6 });
    F.box(x, oben, z - 0.1, 0.9, 1.35, 0.9, s, { skip: 'b' });
    F.box(x, oben + 1.35, z - 0.1, 1.1, 0.16, 1.1, hell, { bottom: true });
    F.frust(x, oben + 1.51, z - 0.1, 0.74, 0.74, 0.1, 0.1, 1, s, { skip: 'b' });
    if (!lod) F.ball(x, oben + 2.6, z - 0.1, 0.13, hell, { ws: 6, hs: 4 });
  }
  // Brüstung in sechs Stücken, dazwischen kleine Pfosten mit Knauf
  const posten = [-halb, -7.3, -4.4, -1.375, 1.375, 4.4, 7.3, halb];
  for (let i = 0; i < 7; i++) {
    const [a, c] = [posten[i], posten[i + 1]];
    const rand = x => (Math.abs(x) === halb ? 0.6 : Math.abs(x) === 4.4 ? 0.45 : 0.17);
    bruestung(b, a + rand(a), c - rand(c), oben, z - 0.1, 1.05, BETHESDA);
  }
  for (const x of [-7.3, -1.375, 1.375, 7.3]) {
    F.box(x, oben, z - 0.1, 0.36, 1.12, 0.5, s, { skip: 'b' });
    F.frust(x, oben + 1.12, z - 0.1, 0.42, 0.5, 0.1, 0.1, 0.36, hell, { skip: '' });
  }

  for (const k of [-1, 1]) {
    // Eckpfeiler mit Schale, davor die schräge Wange der Treppe
    const x = k * (halb + 0.25);
    F.box(x, 0, z - 0.1, 1.5, oben + 1.2, 1.7, s, { skip: 'b' });
    F.box(x, 0, z - 0.1, 1.72, 0.7, 1.92, s, { skip: 'b' });
    F.box(x, oben - 0.26, z - 0.1, 1.74, 0.3, 1.94, hell, { bottom: true });
    F.box(x, oben + 1.2, z - 0.1, 1.74, 0.2, 1.94, hell, { bottom: true });
    F.frust(x, oben + 1.4, z - 0.1, 1.3, 1.4, 0.62, 0.62, 0.9, s, { skip: 'b' });
    F.lathe(x, oben + 2.3, z - 0.1, [[0.3, 0], [0.26, 0.2], [0.42, 0.4], [0.72, 0.62], [0.76, 0.8], [0.5, 0.84], [0, 0.96]], hell, { seg: lod ? 6 : 12 });
    if (!lod) {
      b.at(x, 0, z + 0.77, 0, () => {
        F.box(0, 1.1, 0, 0.86, 3.5, 0.06, hell, { skip: 'kb' });
        F.extrude(bogenrand(0.3, 0, 0.12, 6).map(([px, py]) => [px, 5.75 + py]), -0.02, 0.08, dunkel);
        F.disc(0, 5.75, 0.02, 0.13, dunkel, { seg: 8 });
      });
    }
    b.at(x, 0, 0, -viertel, () => F.extrude(outward([[z + 0.75, 0], [-3.1, 0], [-3.1, 1.7], [z + 0.75, 4.5]]), -0.28, 0.28, s));
    b.at(x, 0, 0, -viertel, () => F.extrude(outward([[z + 0.75, 4.5], [-3.1, 1.7], [-3.1, 1.92], [z + 0.75, 4.72]]), -0.4, 0.4, hell));
    pfosten(b, x, 0, -2.6, 1.15, 2, BETHESDA);

    // Freitreppe in zwei Läufen mit Absatz, oben eben bis nach hinten
    const [x0, x1] = [halb + 0.5, 22.2];
    const stufen = lod ? 5 : 13;
    const lauf = [[-2.7, 0]];
    let [tz, ty] = [-2.7, 0];
    for (let g = 0; g < 2; g++) {
      for (let i = 0; i < stufen; i++) {
        ty += oben / 2 / stufen;
        lauf.push([tz, ty]);
        tz -= 3.9 / stufen;
        lauf.push([tz, ty]);
      }
      if (!g) { tz -= 1; lauf[lauf.length - 1][0] = tz; }
    }
    lauf[lauf.length - 1][0] = hinten;
    lauf.push([hinten, 0]);
    b.at((k * (x0 + x1)) / 2, 0, 0, -viertel, () => F.extrude(outward(lauf), -(x1 - x0) / 2, (x1 - x0) / 2, stufe));
    // Rand der Terrasse über der Treppe
    b.at(k * (halb + 0.1), 0, 0, viertel, () => bruestung(b, 8.5, 12.6, oben, 0, 1.05, BETHESDA));
    pfosten(b, k * (halb + 0.1), oben, -13, 0.8, 1.2, BETHESDA, false);

    // Äußere Wange mit Pfosten unten, in der Mitte und oben
    b.at(k * 22.45, 0, 0, -viertel, () => {
      F.extrude(outward([[hinten, 0], [-3.1, 0], [-3.1, 1.5], [-6.6, 3.6], [-7.6, 3.6], [-11.5, 6.2], [hinten, 6.2]]), -0.3, 0.3, s);
      F.extrude(outward([[-3.1, 1.5], [-3.1, 1.72], [-6.6, 3.82], [-7.6, 3.82], [-11.5, 6.42], [hinten, 6.42], [hinten, 6.2], [-11.5, 6.2], [-7.6, 3.6], [-6.6, 3.6]]), -0.4, 0.4, hell);
    });
    pfosten(b, k * 22.4, 0, -2.6, 1.15, 2, BETHESDA);
    pfosten(b, k * 22.4, 0, -7.1, 1, 4.3, BETHESDA, false);
    pfosten(b, k * 22.4, 0, -11.8, 1, 6.9, BETHESDA, false);
  }
}), BETHESDA.hell, BETHESDA.stufe);
