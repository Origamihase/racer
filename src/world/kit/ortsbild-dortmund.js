// Dortmund, Alter Markt. Blick am Bläser vorbei auf den Turm von St. Reinoldi
// und die Giebel bis zur Adler-Apotheke. Fotovergleich in plan/ORTE.md.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch, archWin, clock } from './haus-bau.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { achteck, FLACH, rundum } from './ortsbild-kirchen.js';
import { prism } from './wahrzeichen-formen.js';

const stein = mix(STEIN.gelbsand, STEIN.grauwacke, 0.39);
const dunkel = mix(STEIN.bruch, FASSADE.stahl, 0.32);
const wand = mix(STEIN.sandstein, STEIN.grauwacke, 0.54);
const hell = mix(STEIN.hellsand, STEIN.granit, 0.37);
const kupfer = mix(DECKE.kupfer, FASSADE.frost, 0.17);
const patina = mix(DECKE.blechgruen, P.glassDark, 0.37);
const scheibe = mix(P.glassDark, FASSADE.stahl, 0.22);
const schiefer = mix(DECKE.schiefer, FASSADE.stahl, 0.37);
const flach = { caps: 'f', sides: false };

// Unter der unteren Haube ist das Uhrgeschoss achteckig. Die Laterne darüber
// hat zwei offene Stockwerke, erst über der kleineren Haube kommt die Nadel.
function reinoldi(b) {
  const { F, lod } = b;
  const n = lod ? 8 : 20;
  F.box(0, 0, 0, 7.18, 16, 7.18, stein);
  F.box(0, 15.92, 0, 7.86, 0.3, 7.86, hell);
  rundum(b, 4, 3.59, () => {
    for (const s of [1, -1]) {
      F.box(3 * s, 0, 0.12, 1.18, 15.92, 0.41, wand);
      F.extrude(arch(0.58 * s, 0.92, 11.33, 3.77, lod ? 4 : 9), 0, 0.038, HOLZ.schwarz, flach);
      if (!lod) for (let j = 0; j < 8; j++) F.rect(0.58 * s, 11.61 + j * 0.41, 0.064, 0.88, 0.064, schiefer);
    }
    F.extrude(arch(0, 1.89, 6.96, 3.28, 6), 0, 0.036, wand, flach);
    archWin(b, 0, 1.67, 2.03, 4.12, { frame: hell, pane: scheibe });
    if (!lod) {
      F.box(0, 10.77, 0.07, 4.86, 0.15, 0.23, hell);
      F.box(0, 16.75, 0.14, 7.66, 0.06, 0.07, P.darkMetal);
      for (let k = -6; k <= 6; k++) F.box(k * 0.62, 16.22, 0.14, 0.052, 0.55, 0.052, P.darkMetal);
    }
  });
  const r = 3.26;
  prism(F, achteck(r), 16.22, 21.82, stein);
  rundum(b, 8, r * FLACH, i => {
    F.extrude(arch(0, 1.19, 17.06, 2.32, 6), 0, 0.08, dunkel, flach);
    F.extrude(arch(0, 0.96, 17.23, 2.02, 6), 0, 0.11, wand, flach);
    if (!(i % 2)) clock(b, 0, 20.6, 0.92);
    else F.rect(0, 20.16, 0.04, 0.96, 0.91, wand);
  });
  prism(F, achteck(3.43), 21.66, 21.91, hell, { bottom: true });
  b.dach(() => F.lathe(0, 21.91, 0, [[3.31, 0], [2.83, 0.45], [3.15, 1.54], [3.03, 2.63], [2.49, 3.58], [1.71, 4.13], [1.37, 4.21]], kupfer, { seg: n, facet: true }));
  F.cyl(0, 26.1, 0, 0.76, 0.76, 3.6, schiefer, { seg: 8 });
  for (const y of [26.13, 27.81, 29.49]) prism(F, achteck(1.51), y, y + 0.18, patina, { bottom: true });
  for (const [x, z] of achteck(1.31)) F.cyl(x, 26.3, z, 0.12, 0.12, 3.2, kupfer, { seg: 5 });
  b.dach(() => F.lathe(0, 29.67, 0, [[1.52, 0], [1.25, 0.32], [1.5, 0.88], [1.4, 1.48], [0.98, 1.93], [0.65, 2.04], [0.44, 3.41], [0.075, 8.19]], kupfer, { seg: n, facet: true }));
  F.ball(0, 37.86, 0, 0.24, patina, { ws: 8, hs: 4 });
  F.cyl(0, 37.98, 0, 0.055, 0.045, 1.62, patina, { seg: 5, top: true });
  F.box(-0.16, 38.89, 0, 1.62, 0.079, 0.07, patina);
  F.box(-0.55, 38.61, 0, 0.8, 0.51, 0.055, kupfer);
}

// Der spitze rote Giebel zwischen Turm und Apotheke mit hellen Fensterreihen.
function nachbar(b) {
  const { F, G, lod } = b;
  F.box(0, 0, -5.7, 9.16, 12.62, 11.4, FASSADE.sandstein);
  b.gable(0, 12.62, -5.7, 9.16, 11.4, 5.2, DECKE.rot, { axis: 'z', oe: 0.19, og: 0.12, giebel: HOLZ.teer });
  for (const y of [0.26, 3.65, 6.54, 9.43, 12.32]) F.box(0, y, 0.1, 9.28, 0.26, 0.29, HOLZ.teer);
  for (let j = -3; j <= 3; j++) {
    const x = j * 1.21;
    for (const y of [4.25, 7.12, 10.01, 13.02]) {
      if (y > 13 && Math.abs(j) > 1) continue;
      G.rect(x, y, 0.04, 0.86, 1.82, scheibe);
      if (!lod) {
        F.rect(x, y, 0.061, 0.069, 1.82, FASSADE.creme);
        F.rect(x, y + 1.31, 0.075, 0.86, 0.07, FASSADE.creme);
        F.box(x + 0.53, y - 0.19, 0.04, 0.085, 2.19, 0.17, HOLZ.teer);
      }
    }
  }
  for (const x of [-2.9, 0, 2.9]) {
    G.rect(x, 0.41, 0.05, 2.31, 2.84, scheibe);
    F.box(x, 3.22, 0.41, 2.57, 0.19, 1.09, DECKE.dunkelrot);
  }
  for (const s of [-1, 1]) b.at(s * 4.58, 0, -5.7, s * Math.PI / 2, () => {
    for (const x of [-4, -2, 0, 2, 4]) for (const y of [1.32, 4.25, 7.12, 10.01]) G.rect(x, y, 0.025, 1.05, 1.85, scheibe);
  });
}

// Drei Achsen an der Giebelseite. Die hohen Fenster teilen sich je eine
// Einfassung mit einem runden Schmuckfeld und den kleinen Balkonen.
function achse(b, x) {
  const { F, G, lod } = b;
  archWin(b, x, 0.33, 3.57, 3.94, { frame: hell, pane: scheibe, fw: 0.18 });
  G.rect(x, 5.57, 0.03, 1.88, 1.4, scheibe);
  G.rect(x, 7.88, 0.04, 1.99, 2.54, scheibe);
  archWin(b, x, 11.98, 1.94, 2.93, { frame: FASSADE.creme, pane: scheibe });
  F.disc(x, 11.22, 0.07, 0.52, dunkel, { seg: lod ? 8 : 16 });
  F.disc(x, 11.22, 0.09, 0.39, stein, { seg: lod ? 8 : 16 });
  for (const s of [-1, 1]) {
    F.box(x + s * 1.38, 7.33, 0.09, 0.38, 7.92, 0.38, dunkel);
    F.box(x + s * 1.38, 15.11, 0.15, 0.57, 0.32, 0.59, hell);
  }
  F.box(x, 15.33, 0.27, 3.67, 0.21, 0.63, stein);
  F.box(x, 4.52, 0.38, 3.61, 0.12, 0.9, schiefer);
  if (lod) return;
  F.box(x, 7.73, 0.29, 2.44, 0.16, 0.66, dunkel);
  F.rect(x, 7.93, 0.08, 0.093, 2.48, FASSADE.creme);
  F.rect(x, 9.75, 0.09, 1.99, 0.091, FASSADE.creme);
  F.box(x, 8.53, 0.56, 2.26, 0.054, 0.07, P.darkMetal);
  for (let i = -5; i <= 5; i++) F.box(x + i * 0.22, 7.85, 0.56, 0.051, 0.7, 0.051, P.darkMetal);
  for (let i = -4; i <= 4; i++) F.box(x + i * 0.38, 15.55, 0.18, 0.15, 0.21, 0.36, hell);
}

function apotheke(b) {
  const { F, G, lod } = b;
  F.box(0, 0, -6.5, 16.56, 17.76, 13, wand);
  b.gable(0, 17.76, -6.5, 16.56, 13, 3.86, schiefer, { axis: 'z', oe: 0.26, og: 0.18, giebel: wand });
  for (const [y, h, v] of [[4.92, 0.24, 0.14], [7.28, 0.22, 0.36], [15.76, 0.36, 0.54], [17.62, 0.25, 0.4]]) {
    F.box(0, y, -6.5, 16.56 + v * 2, h, 13 + v * 2, hell);
    if (!lod) F.box(0, y - 0.13, -6.5, 16.56 + v * 1.7, 0.13, 13 + v * 1.7, dunkel);
  }
  for (const x of [-5, 0, 5]) {
    achse(b, x);
    G.rect(x, 16.64, 0.04, 2.26, 0.7, scheibe);
  }
  // Im Giebel drei kleine Fenster unter dem schrägen Gesims.
  for (const x of [-2.13, 0, 2.13]) {
    G.rect(x, 18.18, 0.045, 0.97, 1.73, scheibe);
    if (!lod) for (const s of [-1, 1]) F.box(x + s * 0.61, 18.13, 0.063, 0.18, 1.91, 0.2, dunkel);
  }
  for (const s of [1, -1]) {
    F.rod([0, 21.62, 0.26], [s * 8.53, 17.82, 0.26], 0.18, hell, { seg: 6, caps: true });
    b.at(s * 8.28, 0, -6.5, s * Math.PI / 2, () => {
      for (const x of [-4.16, 0, 4.16]) {
        achse(b, x);
        G.rect(x, 16.57, 0.045, 1.81, 0.83, scheibe);
        F.box(x, 17.87, -1.74, 2.29, 1.49, 2.83, schiefer);
        G.rect(x, 18.01, -0.29, 1.8, 1.16, scheibe);
        F.box(x, 19.36, -1.74, 2.41, 0.13, 3.05, dunkel);
      }
    });
  }
}

export const alterMarkt = quader(bauwerk(36, 17, 39.6, b => {
  platzpflaster(b.F, -18, 18, 0, -10.02);
  b.at(-13.83, 0, -12.75, 0, () => reinoldi(b));
  b.at(-4.84, 0, -3.91, 0, () => nachbar(b));
  b.at(8.81, 0, -1.28, 0, () => apotheke(b));
}), stein, wand);
