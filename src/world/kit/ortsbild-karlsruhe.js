// Karlsruhe, die Evangelische Stadtkirche, wie man sie hinter dem Ludwigsbrunnen sieht: sechs hohe Säulen unter dem breiten
// Giebel, hinten der Turm mit grüner Spitze und goldenem Engel, zu beiden Seiten die niedrige Wand mit zwei Bögen.
// Quellen, Fotos und was vereinfacht ist, stehen Teil für Teil in plan/ORTE.md.
// Gerechnet wird in echten Metern, am Schluss kommt alles auf den Maßstab S. +z zeigt zum Platz, die Säulen stehen bei z = 0.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bauwerk } from './ortsbild-bau.js';
import { arch } from './haus-bau.js';
import { circle, loft, outward } from './wahrzeichen-formen.js';
import { DUNKEL } from './ortsbild-grossstadt.js';
import { figur } from './ortsbild-muenster.js';
import { flachbogen } from './ortsbild-lueneburg.js';

const S = 0.8;
const FARBE = {
  weiss: FASSADE.weiss, wand: mix(FASSADE.licht, STEIN.kalk, 0.5), nische: mix(FASSADE.licht, STEIN.gelbsand, 0.6), schatten: mix(STEIN.gelbsand, STEIN.bruch, 0.3), relief: mix(FASSADE.sand, STEIN.kalk, 0.4),
  stufe: mix(STEIN.rotsand, STEIN.bruch, 0.45), schiefer: mix(DECKE.schiefer, P.ink, 0.3), kupfer: mix(DECKE.kupfer, P.patina, 0.08), laden: mix(P.patina, DECKE.kupfer, 0.25), blatt: mix(P.patina, P.ink, 0.55),
  glas: mix(P.glassDark, FASSADE.zink, 0.35), tief: mix(DUNKEL, STEIN.bruch, 0.1), tuer: mix(HOLZ.dunkel, P.ink, 0.5), eisen: mix(P.darkMetal, P.ink, 0.45), gold: P.gold,
};
const FLACH = { caps: 'f', sides: false };

// ---- Der Grundriss und die Höhen -----------------------------------------------------------------------------------------------
const [WAND, HINTEN] = [-5, -15.4]; // Rückwand der Vorhalle und Ende des Kirchenschiffs, dahinter der Turm
const HALB = 10.1; // halbe Breite von Gebälk und Schiff
const [BODEN, GEBAELK, FRIES, SIMS, FIRST] = [1, 14.85, 15.9, 18.3, 23.2]; // Vorhalle, Unterkante, Fries, Dachkante, First
const VOR = 1.65; // so weit steht das Dach über
const SAEULEN = [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5];

/** Kapitell mit zwei Reihen Blättern und Schnecken an den Ecken, unten bei y, oben bei y + h. */
function kapitell(b, x, y, z, r, h) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  F.cyl(x, y, z, r * 0.98, r * 1.24, h * 0.86, weiss, { seg: lod ? 6 : 10 });
  F.box(x, y + h * 0.86, z, r * 2.75, h * 0.14, r * 2.75, weiss, { bottom: true });
  if (lod) return;
  for (let i = 0; i < 8; i++) b.at(x, 0, z, (i * Math.PI) / 4, () => {
    // unten ein Blatt, das sich nach außen neigt, darüber versetzt das nächste, an den Ecken die Schnecke
    F.quad([-r * 0.36, y, r * 1.02], [r * 0.36, y, r * 1.02], [r * 0.3, y + h * 0.42, r * 1.36], [-r * 0.3, y + h * 0.42, r * 1.36], weiss);
    if (i % 2) F.box(0, y + h * 0.56, r * 1.42, r * 0.34, h * 0.3, r * 0.5, weiss, { bottom: true });
    else F.quad([-r * 0.3, y + h * 0.4, r * 1.14], [r * 0.3, y + h * 0.4, r * 1.14], [r * 0.22, y + h * 0.78, r * 1.42], [-r * 0.22, y + h * 0.78, r * 1.42], weiss);
  });
}
/** Säule vor der Kirche: Sockel, runder Fuß, Schaft, Kapitell. */
function saeule(b, x) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  const seg = lod ? 7 : 14;
  F.box(x, 0, 0, 2.3, BODEN + 0.02, 2.3, weiss, { skip: 'b' });
  F.cyl(x, BODEN, 0, 0.98, 0.94, 0.26, weiss, { seg });
  F.cyl(x, BODEN + 0.26, 0, 0.84, 0.74, 0.36, weiss, { seg });
  F.cyl(x, BODEN + 0.62, 0, 0.7, 0.58, 11.3, weiss, { seg });
  if (!lod) F.cyl(x, BODEN + 11.92, 0, 0.67, 0.67, 0.12, weiss, { seg, bottom: true });
  kapitell(b, x, BODEN + 12, 0, 0.6, GEBAELK - BODEN - 12);
}
/** Flacher Pfeiler vor der Wand (b.at stellt ihn dorthin): breit um x = 0, oben mit Leisten. */
function pfeiler(b, breit, vor, y0) {
  const { F, lod } = b;
  const { weiss } = FARBE;
  F.box(0, y0, vor / 2, breit, GEBAELK - y0 - 1, vor, weiss, { skip: 'kb' });
  F.box(0, GEBAELK - 1, (vor + 0.24) / 2, breit + 0.4, 1, vor + 0.24, weiss, { skip: 'k', bottom: true });
  if (!lod) F.box(0, GEBAELK - 1.34, (vor + 0.1) / 2, breit + 0.18, 0.16, vor + 0.1, weiss, { skip: 'k', bottom: true });
}
/** Fries mit Girlanden zwischen Pfosten und die Konsolen unter dem Gesims, breit um x = 0. */
function fries(b, breit, girlanden) {
  const { F, lod } = b;
  const { weiss, relief } = FARBE;
  F.rect(0, FRIES + 0.18, 0.02, breit - 0.3, 1, relief);
  F.box(0, FRIES, 0.05, breit + 0.1, 0.16, 0.12, weiss, { skip: 'k', bottom: true });
  F.box(0, FRIES + 1.2, 0.09, breit + 0.18, 0.3, 0.2, weiss, { skip: 'k', bottom: true });
  if (lod) return;
  const w = breit / girlanden;
  for (let i = 0; i < girlanden; i++) {
    const x = (i + 0.5) * w - breit / 2;
    const bogen = (r, q) => Array.from({ length: 7 }, (_, k) => [x + Math.cos(Math.PI + (k * Math.PI) / 6) * w * r, FRIES + 0.98 + Math.sin(Math.PI + (k * Math.PI) / 6) * q]);
    F.extrude(outward([...bogen(0.4, 0.68), ...bogen(0.27, 0.36).reverse()]), 0.02, 0.1, weiss, { caps: 'f' });
    if (i) F.box(x - w / 2, FRIES + 0.16, 0.05, 0.22, 1.02, 0.08, weiss, { skip: 'kb' });
    if (i % 2) F.box(x, FRIES + 0.72, 0.05, 0.3, 0.4, 0.08, weiss, { skip: 'k', bottom: true }); // die Vase
    else F.extrude(circle(0.22, 7).map(([px, py]) => [x + px, FRIES + 0.9 + py]), 0.02, 0.08, weiss, { caps: 'f' }); // der Kranz
  }
}
function konsolen(b, breit, n) {
  if (!b.lod) for (let i = 0; i < n; i++) b.F.box(((i + 0.5) / n - 0.5) * breit, SIMS - 0.78, 0.7, 0.32, 0.34, 1.25, FARBE.weiss, { skip: 'kt', bottom: true });
}

// ---- Die Vorhalle --------------------------------------------------------------------------------------------------------------
/** Die Wand hinter den Säulen: in der Mitte die offene Halle mit vier kleineren Säulen, darüber das große Bogenfenster. */
function rueckwand(b) {
  const { F, G, lod } = b;
  const { weiss, wand, nische, schatten, glas, tief, tuer } = FARBE;
  const [w, hoch, tiefe] = [4.35, 8.6, 3.2]; // halbe Breite, Oberkante und Tiefe der offenen Halle
  b.at(0, 0, WAND, 0, () => {
    // links und rechts die Wand mit der Nische, oben das Feld mit dem Fenster
    for (const s of [-1, 1]) {
      F.box(s * (HALB + w) / 2, 0, -0.5, HALB - w, GEBAELK, 1, wand, { skip: 'tbk' });
      F.extrude(arch(s * 7.45, 1.9, BODEN + 1.3, 5.1, lod ? 4 : 10), 0, 0.02, schatten, FLACH);
      F.rect(s * 7.45, BODEN + 0.02, 0.03, 2.5, 0.9, weiss);
      if (!lod) F.box(s * 7.45, BODEN + 1.18, 0.04, 2.2, 0.14, 0.16, weiss, { skip: 'k', bottom: true });
    }
    F.box(0, hoch, -0.5, 2 * w, GEBAELK - hoch, 1, wand, { skip: 'tk', bottom: true });
    // die offene Halle: Boden, Seiten, Rückwand mit drei Türen
    F.box(0, hoch, -1 - tiefe / 2, 2 * w, 0.2, tiefe, nische, { bottom: true });
    for (const s of [-1, 1]) F.box(s * (w + 0.1), 0, -1 - tiefe / 2, 0.2, hoch, tiefe, nische, { skip: 'tb' });
    F.box(0, 0, -1.1 - tiefe, 2 * w, hoch, 0.2, nische, { skip: 'tbk' });
    for (const x of [-2.75, 0, 2.75]) {
      F.box(x, 0, -0.98 - tiefe, 1.9, 4.2, 0.12, weiss, { skip: 'kb' });
      F.rect(x, BODEN, -0.9 - tiefe, 1.36, 2.9, tief);
      if (!lod) for (const q of [-0.34, 0.34]) for (const y of [0.25, 1.6]) F.rect(x + q, BODEN + y, -0.88 - tiefe, 0.48, 1.1, tuer);
    }
    // vier Säulen mit Schnecken tragen den weißen Balken
    for (const x of [-4.05, -1.35, 1.35, 4.05]) {
      F.cyl(x, BODEN, -0.45, 0.42, 0.35, hoch - BODEN - 0.5, weiss, { seg: lod ? 6 : 10 });
      F.box(x, hoch - 0.5, -0.45, 0.78, 0.5, 0.8, weiss, { skip: 't', bottom: true });
      if (!lod) for (const s of [-1, 1]) F.extrude(circle(0.27, 8).map(([px, py]) => [x + s * 0.44 + px, hoch - 0.36 + py]), -0.86, -0.02, weiss, { caps: 'f' });
    }
    F.box(0, hoch - 0.01, 0.03, 2 * w + 0.5, 1.37, 0.14, weiss, { skip: 'k', bottom: true });
    F.box(0, hoch + 1.36, 0.1, 2 * w + 0.7, 0.24, 0.32, weiss, { skip: 'k', bottom: true });
    // das Bogenfenster
    const y = 11.3;
    const bogen = (breit, h, stich) => flachbogen(0, breit, y, h, stich, lod ? 6 : 14);
    F.extrude(bogen(8.7, 3.32, 3.2), 0, 0.12, weiss, { caps: 'f' });
    F.extrude(bogen(7.8, 2.94, 2.84), 0.12, 0.13, glas, { ...FLACH, licht: b.brennt(3, 12) });
    G.extrude(bogen(7.8, 2.94, 2.84), 0.13, 0.135, glas, { ...FLACH, licht: b.brennt(3, 12) });
    F.box(0, y - 0.2, 0.12, 9.1, 0.2, 0.3, weiss, { skip: 'k', bottom: true });
    const hoehe = x => { const r = (7.8 * 7.8) / 4 / (2 * 2.84) + 2.84 / 2; return 2.94 - r + Math.sqrt(r * r - x * x); };
    for (const x of lod ? [-1.3, 1.3] : [-2.6, -1.3, 0, 1.3, 2.6]) F.rect(x, y, 0.15, x % 2.6 ? 0.16 : 0.1, hoehe(x) - 0.04, weiss);
    if (!lod) for (const h of [0.75, 1.5, 2.2]) {
      let x = 3.8;
      while (hoehe(x) < h + 0.05) x -= 0.1;
      F.rect(0, y + h, 0.152, 2 * x, h === 1.5 ? 0.12 : 0.06, weiss);
    }
    // Pfeiler neben der Halle
    for (const s of [-1, 1]) b.at(s * 5.55, 0, 0, 0, () => pfeiler(b, 1.15, 0.3, BODEN));
  });
}
/** Stufen, Säulen, Gebälk und Giebel. */
function vorhalle(b) {
  const { F, lod } = b;
  const { weiss, wand, stufe, schatten } = FARBE;
  // Boden der Vorhalle, davor die Stufen zwischen den Sockeln
  F.box(0, 0, (WAND - 4 - 0.7) / 2, 2 * HALB, BODEN, -WAND + 4 - 0.7, stufe, { skip: 'b' });
  const n = lod ? 2 : 5;
  for (let i = 0; i < n; i++) F.box(0, 0, -0.7 + (0.36 * 5 * (i + 0.5)) / n, 2 * HALB - 0.6, BODEN * (1 - (i + 1) / (n + 1)), (0.36 * 5) / n, stufe, { skip: 'bk' });
  for (const x of SAEULEN) saeule(b, x);
  // Gebälk: vorn und an den Seiten je ein Balken, darüber die Decke
  F.box(0, GEBAELK, 0, 2 * HALB, FRIES - GEBAELK, 1.2, weiss, { skip: 't', bottom: true });
  for (const s of [-1, 1]) F.box(s * (HALB - 0.6), GEBAELK + 0.002, (WAND - 0.6) / 2, 1.2, FRIES - GEBAELK - 0.002, -WAND - 0.6, weiss, { skip: 'tfk', bottom: true });
  F.box(0, FRIES - 0.12, (WAND - 0.6) / 2, 2 * HALB - 2.4, 0.12, -WAND - 0.6, schatten, { skip: 't', bottom: true });
  F.box(0, FRIES, (HINTEN + 0.6) / 2, 2 * HALB, SIMS - FRIES, 0.6 - HINTEN, weiss, { skip: 'tb' });
  b.at(0, 0, 0.6, 0, () => { fries(b, 2 * HALB, 10); konsolen(b, 2 * HALB + 1.9, 19); });
  F.box(0, SIMS - 0.42, (HINTEN + 0.6 + VOR) / 2, 2 * (HALB + VOR), 0.42, 0.6 + VOR - HINTEN, weiss, { bottom: true });
  // der Giebel: gelbes Feld, davor die schrägen Gesimse
  const [r, h] = [HALB + VOR, FIRST - SIMS];
  F.extrude([[-r + 0.6, SIMS], [r - 0.6, SIMS], [0, FIRST - 0.3]], 0.3, 0.6, wand, { caps: 'f' });
  const band = (a, e, z0, z1, farbe) => { for (const s of [-1, 1]) F.extrude(outward([[r - (a * r) / h, SIMS], [0, FIRST - a], [0, FIRST - e], [r - (e * r) / h, SIMS]].map(([px, py]) => [s * px, py])), z0, z1, farbe, { caps: 'f', bottom: true }); };
  band(-0.05, 0.52, 0.6, 0.6 + VOR + 0.03, weiss);
  band(0.52, 0.98, 0.6, 0.98, weiss);
  if (lod) return;
  // die kleinen Zähne am inneren Rand
  for (const s of [-1, 1]) for (let i = 1; i < 9; i++) {
    const t = (i + 0.35) / 9.4;
    b.xf([s * r * (1 - t), SIMS + h * t - 0.76, 1.25], [0, 0, -s * Math.atan(h / r)], 1, () => F.box(0, 0, 0, 0.42, 0.24, 0.6, weiss, { skip: 'kt', bottom: true }));
  }
}

// ---- Schiff und Seitenwände ----------------------------------------------------------------------------------------------------
/** Kirchenschiff: an jeder Seite ein breiter Eckpfeiler, dahinter kleine Fenster und zwei hohe Bogenfenster. */
function schiff(b) {
  const { F, G, lod } = b;
  const { weiss, wand, nische, glas, schiefer, relief } = FARBE;
  F.box(0, 0, (WAND - 4.4 + HINTEN) / 2, 2 * HALB, GEBAELK, WAND - 4.4 - HINTEN, wand, { skip: 'tbf' });
  F.box(0, GEBAELK, (WAND + HINTEN) / 2, 2 * HALB, FRIES - GEBAELK, WAND - HINTEN, weiss, { skip: lod ? 'tbf' : 'tb' });
  for (const s of [-1, 1]) {
    // das Stück Außenwand neben der offenen Halle und der Eckpfeiler
    F.box(s * (HALB - 0.5), 0, WAND - 2.7, 1, GEBAELK, 3.4, wand, { skip: 'tbfk' });
    F.box(s * 9.2, 0, WAND + 0.1, 2.1, GEBAELK - 1, 2.1, weiss, { skip: 'tb' });
    F.box(s * 9.2, GEBAELK - 1, WAND + 0.1, 2.5, 0.998, 2.5, weiss, { bottom: true });
    b.at(s * HALB, 0, 0, (s * Math.PI) / 2, () => {
      const zu = z => -s * z; // Stelle entlang der Wand
      for (const z of [-9.1, -12.3, -15]) b.at(zu(z), 0, 0, 0, () => pfeiler(b, 0.8, 0.26, 0));
      for (const [i, z] of [-10.7, -13.65].entries()) {
        // hohes Fenster in einer gelben Nische, darunter ein Relief
        const x = zu(z);
        F.extrude(arch(x, 1.7, 0, 13.2, lod ? 4 : 10), 0, 0.02, nische, FLACH);
        F.extrude(arch(x, 1.22, 8.5, 4.4, lod ? 4 : 10), 0.02, 0.06, weiss, { caps: 'f' });
        G.extrude(arch(x, 0.98, 8.62, 4.16, lod ? 4 : 10), 0.06, 0.07, glas, { ...FLACH, licht: b.brennt(10 + i + s, 9) });
        if (lod) continue;
        F.rect(x, 8.6, 0.08, 0.07, 4.1, weiss);
        for (let k = 0; k < 4; k++) F.rect(x, 9.4 + k * 0.8, 0.082, 1, 0.06, weiss);
        F.box(x, 7.1, 0.05, 1.22, 1.2, 0.08, relief, { skip: 'k', bottom: true });
      }
      for (const y of [6.9, 10.8]) {
        F.box(zu(-7.6), y, 0.03, 0.86, 0.96, 0.08, weiss, { skip: 'k', bottom: true });
        G.rect(zu(-7.6), y + 0.14, 0.08, 0.56, 0.68, glas, { licht: b.brennt(14 + s, y) });
      }
      b.at(zu((HINTEN + 0.6) / 2), 0, 0, 0, () => { fries(b, 0.6 - HINTEN, 8); konsolen(b, 0.6 + VOR - HINTEN - 0.6, 15); });
    });
  }
  // das Dach aus Schiefer
  const r = HALB + VOR;
  b.dach(() => F.extrude([[-r - 0.1, SIMS], [r + 0.1, SIMS], [0, FIRST]], HINTEN - 0.2, 0.6 + VOR - 0.04, schiefer, { caps: 'b' }));
}
/** Niedrige Wand neben der Kirche mit Durchgang und Bogenfenster, s: Seite. */
function bogenwand(b, s) {
  const { F, G, lod } = b;
  const { weiss, wand, glas, tief, eisen } = FARBE;
  const [breit, h, d] = [7.5, 5.7, 3.4];
  const z = WAND - 0.6;
  b.at(s * (HALB + breit / 2), 0, z, 0, () => {
    F.box(0, 0, -d / 2, breit, h, d, wand, { skip: 'tb' });
    F.box(0, h, -d / 2 + 0.1, breit + (0.2), 0.24, d + 0.4, weiss, { bottom: true });
    F.box(0, h + 0.24, -0.1, breit, 0.96, 0.3, wand, { skip: 'b' });
    F.box(0, h + 1.2, -0.1, breit + 0.12, 0.14, 0.44, weiss, { bottom: true });
    F.box(s * (breit / 2 - 0.15), h + 0.24, -d / 2 - 0.1, 0.3, 0.96, d - 0.4, wand, { skip: 'b' });
    F.box(0, h + 0.05, -d / 2, breit - 0.2, 0.2, d - 0.1, weiss, { skip: 'b' });
    // innen der dunkle Durchgang, außen drei Fensterbahnen im Bogen
    const [xt, xf] = [-s * 1.75, s * 1.75];
    for (const x of [xt, xf]) {
      F.extrude(arch(x, 3.1, 0, 4.85, lod ? 5 : 12), 0, 0.1, weiss, { caps: 'f' });
      F.box(x, 2.9, 0.08, 3.34, 0.18, 0.2, weiss, { skip: 'k', bottom: true });
    }
    F.extrude(arch(xt, 2.4, 0, 4.5, lod ? 5 : 12), 0.1, 0.19, tief, FLACH);
    if (!lod && s > 0) for (let i = 0; i < 7; i++) F.box(xt - 0.96 + i * 0.32, 0, 0.21, 0.05, i % 6 ? (i % 5 === 1 ? 3.9 : 4.2) : 3.5, 0.04, eisen, { skip: 'kb' }); // rechts mit Gitter
    G.extrude(arch(xf, 2.6, 3.12, 1.52, lod ? 5 : 12), 0.1, 0.13, glas, { ...FLACH, licht: b.brennt(20 + s, 3) });
    for (const q of [-0.8, 0, 0.8]) {
      G.rect(xf + q, 0.95, 0.12, 0.56, 1.7, glas, { licht: b.brennt(22 + q + s, 1) });
      if (!lod) { F.rect(xf + q, 0.95, 0.13, 0.06, 1.7, weiss); F.rect(xf + q, 1.8, 0.135, 0.56, 0.06, weiss); }
    }
    for (const q of [-0.42, 0.42]) F.box(xf + q, 3.08, 0.12, 0.2, 1.28, 0.1, weiss, { skip: 'k' });
    // Pfeiler an den Enden
    F.box(s * (breit / 2 - 0.2), 0, 0.03, 0.5, h, 0.16, weiss, { skip: 'k' });
  });
}

// ---- Der Turm ------------------------------------------------------------------------------------------------------------------
/** Zifferblatt aus grünem Blech mit goldenen Strichen und Zeigern. */
function blatt(b, y, r) {
  const { F, lod } = b;
  const { blatt: gruen, gold } = FARBE;
  F.extrude(circle(r, lod ? 10 : 18).map(([px, py]) => [px, y + py]), 0, 0.06, gruen, { caps: 'f' });
  if (!lod) for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; b.xf([r * 0.8 * Math.sin(a), y + r * 0.8 * Math.cos(a), 0.07], [0, 0, -a], 1, () => F.rect(0, -0.13, 0, 0.09, 0.26, gold)); }
  F.extrude(outward([[-0.05, y - 0.1], [0.05, y - 0.1], [0.4, y + 0.74], [0.3, y + 0.78]]), 0.06, 0.08, gold, FLACH);
  F.extrude(outward([[-0.08, y + 0.06], [-0.02, y - 0.08], [0.5, y - 0.44], [0.55, y - 0.34]]), 0.06, 0.09, gold, FLACH);
}
function turm(b) {
  const { F, lod } = b;
  const { weiss, wand, kupfer, laden, eisen, gold } = FARBE;
  const [z, r] = [-18.9, 3.75]; // Mitte und halbe Breite
  const [GALERIE, BAND, KRANZ, HELM, SPITZE] = [28.6, 36.6, 38, 39.7, 47.4];
  b.at(0, 0, z, 0, () => {
    F.box(0, 0, 0, 2 * r, GALERIE, 2 * r, wand, { skip: 'tb' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(sx * (r - 0.55), 14, sz * (r - 0.55), 1.3, GALERIE - 14, 1.3, weiss, { skip: 'tb' });
    // der Umgang mit eisernem Geländer
    F.box(0, GALERIE - 0.3, 0, 2 * r + 0.5, 0.3, 2 * r + 0.5, weiss, { bottom: true });
    F.box(0, GALERIE, 0, 2 * r + 1.5, 0.3, 2 * r + 1.5, weiss, { bottom: true });
    const [g, y0] = [r + 0.62, GALERIE + 0.3];
    for (const s of [-1, 1]) for (const y of [0.55, 1.05]) {
      F.box(0, y0 + y, s * g, 2 * g, 0.07, 0.07, eisen, { bottom: true });
      F.box(s * g, y0 + y + 0.002, 0, 0.07, 0.07, 2 * g, eisen, { bottom: true });
    }
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => {
      const n = lod ? 2 : 5;
      for (let k = 0; k < n; k++) F.box(((k + 0.5) / n - 0.5) * 2 * g, y0, g, 0.07, 1.06, 0.07, eisen, { skip: 'b' });
      if (!lod) for (let k = -4; k < 5; k++) F.box(k * 0.92, GALERIE - 0.2, r + 0.46, 0.24, 0.2, 0.5, weiss, { skip: 'kt', bottom: true });
    });
    // die Glockenstube: Ecksäulen, grüne Läden, darüber die Uhr
    const w = r - 0.45;
    F.box(0, y0, 0, 2 * w, HELM - y0, 2 * w, wand, { skip: 'tb' });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      F.cyl(sx * (w - 0.02), y0, sz * (w - 0.02), 0.5, 0.42, BAND - y0 - 0.95, weiss, { seg: lod ? 6 : 10 });
      kapitell(b, sx * (w - 0.02), BAND - 0.95, sz * (w - 0.02), 0.42, 0.95);
      F.box(sx * (w - 0.2), BAND + 0.46, sz * (w - 0.2), 0.96, KRANZ - BAND - 0.46, 0.96, weiss, { skip: 'tb' });
    }
    F.box(0, BAND, 0, 2 * w + 0.5, 0.46, 2 * w + 0.5, weiss, { bottom: true });
    F.box(0, KRANZ, 0, 2 * w + 0.6, 0.5, 2 * w + 0.6, weiss, { bottom: true });
    F.box(0, KRANZ + 0.5, 0, 2 * w + 1.5, 0.46, 2 * w + 1.5, weiss, { bottom: true });
    F.box(0, KRANZ + 0.96, 0, 2 * w + 1.1, HELM - KRANZ - 0.96, 2 * w + 1.1, weiss, { skip: 'b' });
    for (let i = 0; i < 4; i++) b.at(0, 0, 0, (i * Math.PI) / 2, () => b.at(0, 0, w, 0, () => {
      const n = lod ? 4 : 10;
      F.box(0, y0 + 3, 0.04, 2 * w - 0.8, 0.26, 0.1, weiss, { skip: 'k', bottom: true });
      F.extrude(arch(0, 2.8, y0, 4.9, n), 0, 0.12, weiss, { caps: 'f' });
      F.extrude(arch(0, 2.2, y0, 4.6, n), 0.12, 0.13, laden, FLACH);
      if (!lod) for (let k = 0; k < 6; k++) F.box(0, y0 + 0.35 + k * 0.62, 0.2, 2.1, 0.12, 0.26, laden, { skip: 'k', bottom: true });
      blatt(b, y0 + 6.2, 1.12);
      // die Köpfe an den Ecken des Kranzes
      for (const s of [-1, 1]) F.extrude(circle(0.62, lod ? 5 : 9).map(([px, py]) => [s * (w + 0.1) + px, HELM + 0.08 + py]), 0.42, 0.78, weiss);
    }));
    const quadrat = q => [[-q, -q], [q, -q], [q, q], [-q, q]];
    b.dach(() => loft(F, [[quadrat(w + 0.3), HELM], [quadrat(w - 0.05), HELM + 0.5], [quadrat(0.4), SPITZE]], kupfer));
    F.ball(0, SPITZE + 0.55, 0, 0.68, gold, { ws: lod ? 6 : 10, hs: lod ? 4 : 7 });
    // der goldene Engel, ein Arm zeigt nach vorn
    figur(b, 0, SPITZE + 1.1, 0, 2.2, gold, true);
    if (!lod) F.rod([0.2, SPITZE + 2.75, 0.1], [-0.95, SPITZE + 3.05, 0.35], 0.09, gold, { seg: 5, caps: true });
  });
}

export const stadtkircheKarlsruhe = bauwerk(29.2, 18.4, 41, b => b.xf([0, 0, -0.96], [0, 0, 0], S, () => {
  vorhalle(b);
  rueckwand(b);
  schiff(b);
  for (const s of [-1, 1]) bogenwand(b, s);
  turm(b);
}));
