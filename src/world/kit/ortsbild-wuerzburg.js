// Würzburg, Blick vom Residenzplatz in den Ehrenhof. Der Frankoniabrunnen steht schon auf dem Platz.
// Zum Vorbild und zur verkürzten Fensterfolge siehe plan/ORTE.md. +z zeigt zum Platz, die Hofwand liegt bei z = -10.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { beidseits, flach, leiste, oval } from './ortsbild-landsberg.js';
import { bruestung } from './ortsbild-graz.js';

const wand = mix(STEIN.gelbsand, STEIN.hellsand, 0.35);
const hell = mix(STEIN.hellsand, FASSADE.creme, 0.4);
const stein = mix(STEIN.gelbsand, STEIN.bruch, 0.44);
const falz = mix(STEIN.sandstein, HOLZ.dunkel, 0.55);
const scheibe = mix(P.glassDark, FASSADE.stahl, 0.36);
const schiefer = mix(DECKE.schiefer, P.ink, 0.34);
const gruen = mix(DECKE.kupfer, P.patina, 0.5);
const tor = mix(P.ink, HOLZ.schwarz, 0.25);
const FLACH = { caps: 'f', sides: false };
const GURT = 3.8, TRAUFE = 8.9, HOF = 9.8, AUSSEN = 22.4;
const MITTE = (HOF + AUSSEN) / 2, BREITE = AUSSEN - HOF;

// Fenster und Pilaster. Die schmalen Zwischengeschosse laufen auch um die Ecken.
function fenster(b, x, y, w, h, rund = false) {
  const { F, G, lod } = b;
  const licht = b.brennt(x, y);
  if (rund) flach(b, oval(w / 2 + 0.1, h / 2 + 0.1, lod ? 6 : 12), x, y + h / 2, 0.022, falz);
  else if (!lod || h > 1) F.rect(x, y - 0.09, 0.022, w + 0.18, h + 0.18, falz);
  if (rund) {
    const punkte = oval(w / 2, h / 2, lod ? 6 : 12).map(([p, q]) => [x + p, y + h / 2 + q]);
    G.extrude(punkte, 0.03, 0.045, scheibe, { ...FLACH, licht });
  } else G.rect(x, y, 0.045, w, h, scheibe, { licht });
  if (!lod && !rund) {
    if (h > 1) leiste(b, x, y - 0.13, w + 0.26, 0.1, 0.15, hell);
    F.rect(x, y, 0.061, 0.045, h, stein, { schein: licht });
    if (h > 1) F.rect(x, y + h * 0.64, 0.062, w, 0.054, stein, { schein: licht });
  }
}

/** Fronten mit zwei Hauptgeschossen und den kleinen Fenstern darüber. Im Hof oben ovale Fenster. */
function achse(b, x, schritt, hof, durchfahrt = false) {
  const { F, lod } = b;
  const w = schritt * 0.48;
  if (durchfahrt) {
    F.extrude(arch(x, w + 0.64, 0, 3.25), 0, 0.09, stein, FLACH);
    F.extrude(arch(x, w + 0.41, 0, 3.12), 0, 0.12, tor, FLACH);
    leiste(b, x, 3.48, schritt * 1.57, 0.29, 0.49, hell);
    bruestung(b, x - schritt * 0.74, x + schritt * 0.74, 3.77, 0.34, 0.58, P.darkMetal);
  } else {
    fenster(b, x, 0.7, w, hof ? 1.85 : 1.5);
    if (!hof) fenster(b, x, 2.82, w, 0.5);
    if (!lod) F.rect(x, hof ? 2.74 : 2.37, 0.06, w + 0.31, 0.1, stein);
  }
  fenster(b, x, 4.35, w, 1.94);
  fenster(b, x, 7.61, w, 0.59, hof);
  // Verdachung mit dem Schlussstein unter dem Bogen.
  flach(b, beidseits([[0.7 * w, 0], [0.52 * w, 0.24], [0.21 * w, 0.37], [0.025, 0.4]]), x, 6.53, 0.03, falz);
  if (!lod) {
    flach(b, [[-0.64 * w, 0], [0, 0.32], [0.64 * w, 0]], x, 6.51, 0.05, hell);
    flach(b, oval(0.13, 0.18, 8), x, 6.67, 0.07, stein);
  }
}

function pilaster(b, x) {
  const { F, lod } = b;
  if (lod) { F.rect(x, 3.93, 0.074, 0.22, 4.63, hell); return; }
  leiste(b, x, 0.34, 0.28, 3.29, 0.104, stein);
  leiste(b, x, 3.94, 0.22, 4.48, 0.18, hell);
  for (const y of [4, 8.22]) leiste(b, x, y, 0.35, 0.18, 0.23, wand);
}

function reihe(b, breite, n, hof = false, torweg = false) {
  const schritt = breite / n;
  for (let i = 0; i < n; i++) {
    achse(b, (i - (n - 1) / 2) * schritt, schritt, hof, torweg && i === (n - 1) / 2);
    if (i) pilaster(b, (i - n / 2) * schritt);
  }
}

// Die großen Körper tragen Sockel und Gesimse auf allen drei sichtbaren Seiten.
function block(b, x, z, w, d) {
  const { F } = b;
  // In der Hofwand reichen die Bänder genau bis an die der Flügel. Dort liegen sonst zwei Flächen übereinander.
  const band = zugabe => x ? w + zugabe : w - zugabe;
  F.box(x, 0, z, w, TRAUFE, d, wand, { skip: x ? 'bt' : 'btlr' });
  F.box(x, 0, z, band(0.15), 0.43, d + 0.15, stein, { skip: 'b' });
  F.box(x, GURT - 0.16, z, band(0.35), 0.3, d + 0.35, hell, { bottom: true });
  F.box(x, TRAUFE - 0.48, z, band(0.26), 0.24, d + 0.26, stein, { bottom: true });
  F.box(x, TRAUFE - 0.24, z, band(0.44), 0.24, d + 0.44, hell, { bottom: true });
}

// Die beiden Dachschrägen treffen sich an einer schmalen Blechkante.
function mansarde(b, x, z, w, d, knick, first) {
  const { F } = b;
  b.dach(() => {
    F.frust(x, TRAUFE, z, w, d, w - 1.18, d - 1.18, knick - TRAUFE, schiefer, { skip: 'bt' });
    F.box(x, knick - 0.08, z, w - 1.08, 0.14, d - 1.08, DECKE.zinn, { bottom: true });
    F.frust(x, knick, z, w - 1.18, d - 1.18, Math.max(0.22, w - d), Math.max(0.22, d - w), first - knick, schiefer);
  });
}

function spitze(b, x, y, z) {
  const { F, lod } = b;
  F.lathe(x, y - 0.04, z, lod ? [[0.08, 0], [0.15, 0.47], [0.025, 0.96]]
    : [[0.15, 0], [0.06, 0.29], [0.15, 0.43], [0.17, 0.54], [0.07, 0.62], [0.025, 0.96]], gruen, { seg: lod ? 5 : 8 });
}

function gaube(b, x, z) {
  if (b.lod) return;
  const { F } = b;
  F.extrude(arch(x, 0.61, 9.56, 0.75, 6), z - 0.58, z, DECKE.zinn, { caps: 'f' });
  F.extrude(arch(x, 0.36, 9.64, 0.53, 6), z, z + 0.013, tor, FLACH);
  F.rect(x, 9.53, z + 0.02, 0.74, 0.095, hell);
}

// Gerundeter Vorsprung der äußeren Flanken. Fünf Facetten, damit jedes Fenster in seiner eigenen Wandebene sitzt.
function rundbau(b, s) {
  const { F, lod } = b;
  const r = 2.9, winkel = Math.PI / 8;
  b.at(s * 20.7, 0, -8.7, s * Math.PI / 2, () => {
    const halb = { seg: 5, a0: -2.5 * winkel, a1: 2.5 * winkel, top: false, facet: true };
    F.cyl(0, 0, 0, r, r, TRAUFE, wand, halb);
    for (const [y, h, vor, farbe] of [[0, 0.41, 0.08, stein], [3.65, 0.28, 0.16, hell], [8.44, 0.42, 0.19, hell], [8.86, 0.52, 0.11, stein]]) {
      F.lathe(0, y, 0, [[2.74, 0], [r + vor, 0], [r + vor, h], [2.74, h]], farbe, halb);
    }
    const a = r * Math.cos(winkel / 2);
    for (let i = -2; i <= 2; i++) {
      const t = i * winkel;
      b.at(Math.sin(t) * a, 0, Math.cos(t) * a, t, () => {
        achse(b, 0, 1.15, false);
        if (!lod) for (const j of [-1, 1]) leiste(b, j * 0.47, 3.95, 0.11, 4.45, 0.12, hell);
      });
    }
    const seg = lod ? 16 : 32;
    b.dach(() => F.lathe(0, 8.82, 0, [[2.95, 0], [2.82, 1], [2.53, 1.64], [2.1, 2.18], [0.09, 3.48]], schiefer, { seg }));
    F.cyl(0, 10.96, 0, 2.19, 2.15, 0.12, DECKE.zinn, { seg, bottom: true });
    spitze(b, 0, 12.3, 0);
    gaube(b, 0, 2.97);
  });
}

// Je zwei Dreiecksgiebel fassen die Durchfahrt eines Flügels ein.
function pavillon(b, x) {
  const { F, lod } = b;
  b.at(x, 0, -0.5, 0, () => {
    F.box(0, 0, -0.33, 3.66, TRAUFE, 0.66, wand, { skip: 'bkt' });
    for (const [y, h, vor, farbe] of [[0, 0.45, 0.12, stein], [3.61, 0.34, 0.2, hell], [8.41, 0.25, 0.17, stein], [8.66, 0.25, 0.28, hell]]) {
      leiste(b, 0, y, 3.89, h, vor, farbe);
    }
    reihe(b, 3.39, 3);
    for (const s of [-1, 1]) pilaster(b, s * 1.68);
    F.extrude([[-2, 8.91], [2, 8.91], [0, 10.1]], -1, 0.19, hell);
    flach(b, [[-1.6, 9.02], [1.6, 9.02], [0, 9.93]], 0, 0, 0.21, falz);
    flach(b, oval(0.31, 0.35, lod ? 6 : 12), 0, 9.36, 0.23, wand);
    if (!lod) for (const s of [-1, 1]) {
      flach(b, [[0.21, 0], [1.38, 0], [0.62, 0.34], [0.38, 0.28], [0.44, 0.48]].map(([p, q]) => [s * p, q]), 0, 9.08, 0.24, stein);
    }
  });
  // (zum Hof hin steht die Balustrade auf der Traufe: Dort beginnt das Dach erst hinter ihr)
  const innen = Math.abs(x) < MITTE;
  const xd = innen ? x + Math.sign(x) * 0.19 : x;
  mansarde(b, xd, -2.84, innen ? 3.8 : 4.17, 4.94, 10.8, 12.14);
  spitze(b, xd, 12.14, -2.84);
  for (const s of [-1, 1]) gaube(b, x + s * 1.15, -0.49);
}

// Die hohen Steinfiguren auf der Balustrade als kleine Silhouetten.
function figur(b, x, z) {
  const { F, lod } = b;
  F.box(x, 8.86, z, 0.37, 0.76, 0.39, wand);
  F.lathe(x, 9.62, z, lod ? [[0.15, 0], [0.07, 0.64]] : [[0.17, 0], [0.11, 0.3], [0.16, 0.43], [0.07, 0.47], [0.09, 0.6], [0.05, 0.66]], hell, { seg: 5 });
}

function fluegel(b, s) {
  const x = s * MITTE;
  block(b, x, -8.77, BREITE, 15.52);
  // Außen zu beiden Seiten des runden Vorbaus, innen bis in die Ecken des Hofes.
  for (const z of [-3.45, -13.91]) b.at(s * AUSSEN, 0, z, s * Math.PI / 2, () => reihe(b, 4.81, 4));
  rundbau(b, s);
  b.at(s * HOF, 0, -5.49, -s * Math.PI / 2, () => {
    reihe(b, 8.65, 6);
    leiste(b, 0, 3.44, 7.8, 0.35, 0.83, stein);
    for (const p of [-3.59, -2.88, 2.88, 3.59]) saeule(b, p, 0, 0.59, 3.44);
    bruestung(b, -3.84, 3.84, 3.8, 0.67, 0.51, P.darkMetal);
    bruestung(b, -4.3, 4.27, TRAUFE, 0.03, 0.67, wand);
  });
  b.at(x, 0, -1.01, 0, () => {
    reihe(b, 5.27, 5, false, true);
    bruestung(b, -2.77, 2.77, TRAUFE, 0, 0.65, wand);
    for (const p of [-2.27, -0.75, 0.75, 2.27]) figur(b, p, 0.09);
  });
  mansarde(b, x, -8.78, BREITE - 0.28, 15.2, 10.01, 11.14); // (beginnt hinter den Balustraden)
  for (const j of [-1, 1]) pavillon(b, x + j * 4.42);
}

function saeule(b, x, y, z, h) {
  const { F, lod } = b;
  F.cyl(x, y, z, 0.18, 0.145, h, hell, { seg: lod ? 5 : 8, top: false });
  if (!lod) {
    F.box(x, y, z, 0.45, 0.35, 0.45, stein);
    F.box(x, y + h - 0.31, z, 0.44, 0.31, 0.44, wand, { bottom: true, skip: 't' });
    F.cyl(x, y + h - 0.39, z, 0.18, 0.24, 0.14, hell, { seg: 8 });
  }
}

// Den geschwungenen Giebel bekrönen das Wappen und die Krone. Die Figurengruppen sind nur als Relief angedeutet.
function giebel(b) {
  const { F, lod } = b;
  const rand = [[3.97, 8.92], [3.15, 9.04], [2.67, 9.21], [2.31, 9.57], [1.95, 10.2], [1.56, 10.53], [1, 10.7], [0.36, 10.78]];
  const form = beidseits(rand);
  F.extrude(form, -0.57, 0.48, wand);
  flach(b, form.map(([x, y]) => [x * 0.79, 9.04 + (y - 8.92) * 0.8]), 0, 0, 0.51, falz);
  for (const s of [-1, 1]) {
    const schild = beidseits([[0.08, -0.61], [0.42, -0.29], [0.45, 0.27], [0.29, 0.48], [0.08, 0.42]]);
    flach(b, schild, s * 0.47, 9.83, 0.56, hell);
    flach(b, schild.map(([x, y]) => [x * 0.7, y * 0.72]), s * 0.47, 9.83, 0.58, stein);
    if (!lod) {
      for (let i = 1; i < rand.length; i++) {
        const [p, q] = rand[i - 1], [x, y] = rand[i];
        F.rod([s * p, q, 0.48], [s * x, y, 0.48], 0.13, hell);
      }
      for (const [x, y, r] of [[1.27, 9.85, 0.3], [1.62, 9.49, 0.2], [1.97, 9.35, 0.14]]) {
        flach(b, oval(r, r, 12), s * x, y, 0.55, wand);
        flach(b, oval(r * 0.51, r * 0.51, 8), s * x, y, 0.57, falz);
      }
    }
  }
  F.extrude(beidseits([[0.44, 10.48], [0.6, 11.08], [0.28, 10.91], [0.08, 11.3]]), 0.11, 0.63, hell);
  F.box(0, 10.49, 0.37, 1.07, 0.14, 0.61, stein, { bottom: true });
}

function mittelbau(b) {
  const { F, G, lod } = b;
  F.box(0, 0, -0.38, 7.72, TRAUFE, 0.76, wand, { skip: 'bkt' });
  for (const x of [-2.26, 0, 2.26]) {
    F.extrude(arch(x, 1.96, 0, 3.27), 0, 0.046, falz, FLACH);
    F.extrude(arch(x, 1.65, 0, 3.12), 0, 0.066, tor, FLACH);
    F.extrude(arch(x, 1.66, 4.12, 3.9), 0, 0.08, stein, FLACH);
    const licht = b.brennt(x, 4);
    G.extrude(arch(x, 1.34, 4.23, 3.57), 0, 0.101, scheibe, { ...FLACH, licht });
    if (!lod) {
      F.rect(x, 4.23, 0.12, 0.085, 3.58, stein, { schein: licht });
      for (const y of [5.51, 7]) F.rect(x, y, 0.126, 1.35, 0.08, stein, { schein: licht });
      flach(b, [[-0.1, 0], [0.1, 0], [0.21, 0.39], [-0.21, 0.39]], x, 7.85, 0.137, hell);
    }
  }
  for (const s of [-1, 1]) for (const x of [1.13, 3.23, 3.72]) {
    saeule(b, x * s, 0, 0.91, 3.38);
    saeule(b, x * s, 3.88, 0.29, 4.5);
  }
  leiste(b, 0, 3.38, 8.1, 0.5, 1.29, hell);
  bruestung(b, -4, 4, 3.88, 1.09, 0.57, P.darkMetal);
  leiste(b, 0, 8.38, 8.06, 0.29, 0.58, stein);
  leiste(b, 0, 8.67, 8.28, 0.26, 0.69, hell);
  giebel(b);
}

export const residenzWuerzburg = quader(bauwerk(48, 17, 14.08, b => {
  const { F } = b;
  // Das Würzburger Platzpflaster reicht bis zu den drei Toren. Ohne die Fortsetzung läge Rasen im Ehrenhof.
  platzpflaster(F, -24, 24, 0, -2);
  platzpflaster(F, -10, 10, -2, -10);
  block(b, 0, -13.18, HOF * 2, 6.36);
  for (const s of [-1, 1]) {
    fluegel(b, s);
    b.at(s * 6.82, 0, -10, 0, () => {
      reihe(b, 5.86, 3, true);
      bruestung(b, -2.95, 2.95, TRAUFE, 0, 0.73, wand);
      for (const x of [-2, 0, 2]) gaube(b, x, -0.3);
      for (const x of [-2.7, -0.94, 0.94, 2.7]) figur(b, x, 0.09);
    });
  }
  b.at(0, 0, -9.34, 0, () => mittelbau(b));
  mansarde(b, 0, -13.23, 20.25, 6.12, 10.34, 11.45);
  mansarde(b, 0, -12.98, 9.96, 7.49, 11.34, 12.49);
  for (const x of [-1.17, 0, 1.17]) spitze(b, x, 12.49, -12.98);
  // Die kleine Figur auf der mittleren Spitze.
  F.extrude(beidseits([[0.045, 13.34], [0.19, 13.65], [0.34, 14.08], [0.09, 13.83]]), -13.05, -12.91, gruen);
}), wand);
