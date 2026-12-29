// Terrassen, vor denen in echt der Brunnen steht, den das Spiel schon hat: die Bethesda Terrace im Central Park und der Hügel mit
// dem Monolithen im Vigelandpark in Oslo.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Bezugspunkt wie in ortsbild-bau.js: Jedes Teil steht um x = 0, die Vorderkante liegt bei z = 0, +z zeigt zur Straße.
import { FASSADE, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk, quader } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { loft, outward } from './wahrzeichen-formen.js';
import { bogenrand } from './ortsbild-plaetze.js';
import { loch } from './ortsbild-grossstadt.js';

const viertel = Math.PI / 2;
const TAU = Math.PI * 2;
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

const korn = mix(STEIN.granit, FASSADE.kiesel, 0.55);
const OSLO = { granit: korn, hell: mix(korn, FASSADE.weiss, 0.35), stufe: mix(STEIN.granit, FASSADE.kiesel, 0.25), schatten: mix(korn, P.ink, 0.26), platte: mix(STEIN.granit, FASSADE.kiesel, 0.45), eisen: mix(FASSADE.stahl, P.ink, 0.55), lampe: P.ink };

/** Länglicher runder Körper von p nach q, in der Mitte r dick. fein: mit mehr Ecken. */
function rundung(b, p, q, r, farbe, fein) {
  const [dx, dy, dz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const l = Math.hypot(dx, dy, dz);
  // erst um die Hochachse in die Richtung drehen, dann kippen
  b.xf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [0, Math.atan2(dx, dz), 0], 1, () => b.xf([0, 0, 0], [Math.acos(Math.max(-1, Math.min(1, dy / l))), 0, 0], 1, () => b.F.ball(0, 0, 0, r, farbe, { ws: fein && !b.lod ? 6 : 5, hs: fein && !b.lod ? 4 : 3, sy: (l / 2 + r * 0.6) / r })));
}

/** Sitzende Figur aus Granit: Rumpf, Kopf und angezogene Beine. vor: wie weit sie sich nach vorn beugt. */
function sitzender(b, x, y, z, h, vor, farbe, beine = true) {
  const { F, lod } = b;
  rundung(b, [x, y + h * 0.16, z - h * 0.12], [x, y + h * 0.62, z + h * vor * 0.5], h * 0.23, farbe, true);
  F.ball(x, y + h * 0.86, z + h * vor, h * 0.15, farbe, { ws: 5, hs: 3 });
  if (lod || !beine) return;
  for (const k of [-1, 1]) {
    const knie = [x + k * h * 0.13, y + h * 0.46, z + h * 0.34];
    rundung(b, [x + k * h * 0.1, y + h * 0.14, z], knie, h * 0.11, farbe);
    F.rod(knie, [x + k * h * 0.12, y, z + h * 0.42], h * 0.08, farbe, { seg: 4 });
  }
}

// Oslo, der Hügel mit dem Monolithen über dem großen Brunnen im Vigelandpark: runde Stufen, darauf in Strahlen die Gruppen aus
// Granit, oben die Säule aus vielen Menschen. Davor die Brüstung und das Tor aus Eisen. Die Säule ist so hoch wie in echt, der Hügel schmaler und hinten abgeschnitten.
export const monolithOslo = bauwerk(46, 17, 20.1, b => {
  const { F, G, lod } = b;
  const { granit, hell, stufe, schatten, platte, eisen, lampe } = OSLO;
  const [zm, hinten] = [-10.5, -16.7];
  const [r0, tritt, steigung, zahl] = [8.7, lod ? 1.2 : 0.4, lod ? 0.66 : 0.22, lod ? 4 : 12];

  // Platten rundum, vorn dunkle Felder
  F.box(0, 0, hinten / 2, 45.8, 0.1, -hinten, platte, { skip: 'b' });
  if (!lod) for (const x of [15.2, 20.1]) for (const k of [-1, 1]) for (const z of [-3, -14.2]) {
    F.box(k * x, 0.1, z, 3, 0.012, 1.5, schatten, { skip: 'b' });
    F.box(k * x, 0.112, z, 2.6, 0.012, 1.1, stufe, { skip: 'b' });
  }

  // Runde Stufen, hinten an der Grenze des Platzes gerade abgeschnitten
  const n = lod ? 20 : 40;
  const quer = 1.55; // der Hügel ist breiter als tief
  for (let i = 0; i < zahl; i++) {
    const r = r0 - i * tritt;
    const kreis = Array.from({ length: n }, (_, j) => [Math.sin((j / n) * TAU) * r * quer, Math.max(hinten - zm, Math.cos((j / n) * TAU) * r)]);
    b.at(0, 0, zm, 0, () => b.xf([0, 0, 0], [-viertel, 0, 0], 1, () => F.extrude(outward(kreis.map(([x, z]) => [x, -z])), 0.1 + i * steigung, 0.1 + (i + 1) * steigung, stufe, { caps: 'f' })));
  }
  const oben = 0.1 + zahl * steigung;
  const hoehe = r => 0.1 + steigung * Math.max(0, Math.min(zahl, Math.floor((r0 - r) / tritt) + 1));

  // In zwölf Strahlen je drei Gruppen auf Sockeln, hinten bleiben die weg, die außerhalb lägen
  let nr = 0;
  for (let k = 0; k < 12; k++) {
    const a = ((k + 0.5) / 12) * TAU;
    for (const [ring, r] of [8.3, 6.5, 4.7].entries()) {
      const z = zm + Math.cos(a) * r;
      nr++;
      if (z - 1 < hinten) continue;
      b.at(Math.sin(a) * r * quer, 0, z, Math.atan2(Math.sin(a), Math.cos(a) * quer), () => {
        const [y0, y1] = [hoehe(r + 0.8) - 0.05, 1.05 + ring * 0.84];
        F.box(0, y0, 0, 1.24, y1 - y0, 1.24, hell, { skip: 'b' });
        const art = (nr * 7) % 4;
        const h = 1.5;
        const beine = Math.cos(a) > -0.3; // (hinter dem Hügel sieht man nur Köpfe und Rücken)
        if (art === 0) sitzender(b, 0, y1, -0.08, h * 1.05, 0.22, granit, beine);
        else if (art === 1) for (const s of [-1, 1]) b.at(s * 0.3, y1, 0, -s * 0.5, () => sitzender(b, 0, 0, -0.1, h, 0.12, granit, beine));
        else if (art === 2) {
          sitzender(b, -0.24, y1, 0, h, 0.3, granit, beine);
          if (!lod) b.at(0.36, y1, -0.1, 2.4, () => sitzender(b, 0, 0, 0, h * 0.86, 0.1, granit, beine));
        } else for (const s of lod ? [0] : [-1, 1]) b.at(s * 0.36, y1, s ? 0.12 : -0.16, s * 0.9, () => sitzender(b, 0, 0, 0, h * (s < 0 ? 0.76 : 1.08), 0.16, granit, beine));
      });
    }
  }

  // Der Monolith: Sockel, Kern und rundherum ineinander verschlungene Körper, unten liegend, oben aufsteigend
  F.box(0, oben, zm, 3, 0.22, 3, hell, { skip: 'b' });
  F.box(0, oben + 0.22, zm, 2.5, 3, 2.5, hell, { skip: 'b' });
  const fuss = oben + 3.22;
  const hoch = 14.1;
  const radius = v => 1.06 - 0.2 * v;
  // der Kern ist selbst schon gewellt, damit zwischen den Körpern keine glatte Säule hervorschaut
  const [eck, ringe] = lod ? [7, 5] : [12, 32];
  const welle = (a, y) => 0.8 + 0.2 * Math.abs(Math.sin(a * 2.5 + y * 1.9 + 1.5 * Math.sin(y * 1.3 + a)));
  loft(F, Array.from({ length: ringe + 1 }, (_, j) => {
    const y = ((hoch - 0.3) * j) / ringe;
    return [Array.from({ length: eck }, (__, i) => { const a = ((i + (j % 2) * 0.5) / eck) * TAU; const r = radius(j / ringe) * (lod ? 0.92 : welle(a, y)); return [Math.sin(a) * r, zm + Math.cos(a) * r]; }), fuss + y];
  }), schatten, { top: true });
  const leiber = lod ? 34 : 102;
  for (let i = 0; i < leiber; i++) {
    const v = (i + 0.5) / leiber;
    const a = i * 2.39996;
    if (Math.cos(a) < -0.45) continue; // (die Rückseite sieht niemand)
    const r = radius(v) * 0.94;
    // wie steil der Körper liegt: unten fast waagrecht, oben fast senkrecht, dazwischen wechselnd
    const steil = 0.25 + 0.85 * v + 0.35 * Math.sin(i * 1.7);
    const l = lod ? 1.5 : 1.15;
    const s = i % 2 ? 1 : -1;
    const punkt = (t, tiefe) => { const w = a + (s * t * Math.cos(steil) * l) / r; return [Math.sin(w) * (r + tiefe), fuss + Math.min(hoch - 0.3, Math.max(0.22, v * (hoch - 0.7) + 0.2 + t * Math.sin(steil) * l)), zm + Math.cos(w) * (r + tiefe)]; };
    rundung(b, punkt(-0.32, 0), punkt(0.3, 0.02), lod ? 0.36 : 0.3, granit, true);
    if (lod) continue;
    F.ball(...punkt(0.62, 0.08), 0.16, granit, { ws: 5, hs: 3 });
    const knie = punkt(-0.72, 0.12);
    rundung(b, punkt(-0.34, 0), knie, 0.17, granit);
    if (i % 2) rundung(b, punkt(0.3, 0.12), punkt(0.86, 0.02), 0.11, granit);
    else rundung(b, knie, punkt(-0.98, -0.02), 0.12, granit);
  }
  // ganz oben recken sich Köpfe in den Himmel
  for (let i = 0; i < (lod ? 4 : 7); i++) {
    const a = (i / (lod ? 4 : 7)) * TAU;
    const p = [Math.sin(a) * 0.5, fuss + hoch - 0.75, zm + Math.cos(a) * 0.5];
    rundung(b, p, [p[0] * 1.05, fuss + hoch - 0.25 + 0.16 * (i % 2), zm + (p[2] - zm) * 1.05], 0.2, granit);
    if (!lod) F.ball(p[0], fuss + hoch - 0.06 + 0.16 * (i % 2), p[2], 0.15, granit, { ws: 5, hs: 3 });
  }

  // Brüstung an der Straße mit Pfosten und Laternen, in der Mitte das Tor
  const stab = (x0, x1, z, glatt = lod) => {
    const [m, w] = [(x0 + x1) / 2, x1 - x0];
    F.box(m, 0.1, z, w, 0.3, 0.46, hell, { skip: 'b' });
    F.box(m, 0.98, z, w, 0.16, 0.42, hell, { bottom: true });
    if (glatt) return void F.box(m, 0.4, z, w, 0.58, 0.14, mix(granit, schatten, 0.5), { skip: 'tb' });
    const k = Math.round(w / 0.42);
    for (let i = 0; i < k; i++) F.box(x0 + ((i + 0.5) * w) / k, 0.4, z, 0.19, 0.58, 0.24, granit, { skip: 'tb' });
  };
  const pfeiler = (x, z, h, licht) => {
    F.box(x, 0.1, z, 0.6, h, 0.6, hell, { skip: 'b' });
    F.box(x, 0.1 + h, z, 0.7, 0.12, 0.7, hell, { bottom: true });
    if (!licht) return;
    G.box(x, 0.22 + h, z, 0.42, 0.34, 0.42, FASSADE.licht, { skip: 'b', licht: true });
    F.box(x, 0.56 + h, z, 0.52, 0.1, 0.52, lampe, { bottom: true });
  };
  const vorn = -0.75;
  for (const k of [-1, 1]) {
    const feld = [2.6, 7.6, 12.6, 17.6, 22.5];
    for (let i = 0; i < 4; i++) stab(Math.min(k * (feld[i] + 0.3), k * (feld[i + 1] - 0.3)), Math.max(k * (feld[i] + 0.3), k * (feld[i + 1] - 0.3)), vorn);
    for (const [i, x] of feld.entries()) pfeiler(k * x, vorn, i ? 1.15 : 2.1, i !== 1 && i !== 3);
    // Seiten und Rückseite des Hügels
    b.at(k * 22.5, 0, 0, viertel, () => { for (const [p, q] of [[1.05, 6.1], [6.7, 11.3], [11.9, 16]]) stab(p, q, 0); });
    for (const z of [-6.4, -11.6, -16.3]) pfeiler(k * 22.5, z, 1.15, z < -16);
    stab(Math.min(k * 9.6, k * 22.2), Math.max(k * 9.6, k * 22.2), -16.3, true);

    // Torflügel aus Schmiedeeisen mit verschlungenen Gestalten
    const [x0, x1] = k < 0 ? [-2.3, -0.03] : [0.03, 2.3];
    b.at(0, 0, vorn, 0, () => {
      for (const y of [0.24, 2.05]) F.box((x0 + x1) / 2, y, 0, x1 - x0, 0.08, 0.08, eisen, { bottom: true });
      for (const x of [x0 + 0.05, x1 - 0.05]) F.box(x, 0.12, 0, 0.09, 2.1, 0.09, eisen, { skip: 'b' });
      if (lod) return void F.rect((x0 + x1) / 2, 0.32, 0, x1 - x0 - 0.18, 1.73, mix(eisen, granit, 0.45));
      for (let i = 1; i < 9; i++) F.box(x0 + 0.05 + (i * (x1 - x0 - 0.1)) / 9, 0.32, -0.03, 0.03, 1.73, 0.03, eisen, { skip: 'tb' });
      for (let i = 0; i < 3; i++) {
        const x = x0 + 0.42 + i * 0.71;
        b.xf([x, 1.62, 0.02], [viertel, 0, 0], 1, () => F.torus(0, 0, 0, 0.12, 0.035, eisen, { seg: 7, tube: 3 }));
        F.rod([x, 1.49, 0.02], [x + 0.14, 0.98, 0.02], 0.045, eisen, { seg: 4 });
        F.rod([x + 0.14, 0.98, 0.02], [x - 0.12, 0.62, 0.02], 0.04, eisen, { seg: 4 });
        F.rod([x - 0.12, 0.62, 0.02], [x + 0.06, 0.32, 0.02], 0.035, eisen, { seg: 4 });
        F.rod([x + 0.02, 1.38, 0.02], [x - 0.24, 1.02, 0.02], 0.03, eisen, { seg: 4 });
        F.rod([x + 0.02, 1.38, 0.02], [x + 0.32, 1.52, 0.02], 0.03, eisen, { seg: 4 });
      }
    });
  }
});
