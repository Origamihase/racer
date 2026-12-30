// Barcelona. Von der Font Màgica aus sieht man hinter den vier Säulen die Kaskaden
// und oben den Palau Nacional. Für die verkürzte Treppe und die Ansichten siehe plan/ORTE.md.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { flach, leiste } from './ortsbild-landsberg.js';
import { rundum } from './ortsbild-kirchen.js';

const stein = mix(STEIN.gelbsand, FASSADE.creme, 0.2);
const licht = mix(STEIN.hellsand, FASSADE.weiss, 0.3);
const zier = mix(stein, licht, 0.25); // dünne runde Teile ohne Quader: sie wären dort viel zu breit
const relief = mix(STEIN.gelbsand, STEIN.bruch, 0.41);
const sockel = mix(STEIN.sandstein, STEIN.bruch, 0.5);
const schatten = mix(HOLZ.dunkel, STEIN.bruch, 0.21);
const glas = mix(P.glassDark, FASSADE.stahl, 0.21);
const dach = mix(DECKE.zinn, STEIN.gelbsand, 0.51);
const wasser = mix(P.water, FASSADE.weiss, 0.38);
const FLACH = { caps: 'f', sides: false };
const HOEHE = 5.2, TRAUFE = 11.6;

// Die vier freistehenden Säulen stehen eine Terrasse unterhalb der Kaskaden.
function saeulen(b) {
  const { F, lod } = b;
  F.box(0, 0, -0.75, 11.4, 0.43, 1.48, sockel);
  F.box(0, 0.43, -0.8, 11, 0.19, 1.31, licht);
  for (const x of [-4.08, -1.36, 1.36, 4.08]) {
    const z = -0.78;
    F.box(x, 0.62, z, 1.2, 0.24, 1.2, stein);
    F.lathe(x, 0.86, z, [[0.56, 0], [0.54, 0.21], [0.41, 0.28], [0.36, 5.65], [0.5, 5.86]], licht, { seg: lod ? 6 : 12 });
    F.box(x, 6.72, z, 1.12, 0.22, 0.92, licht);
    if (!lod) for (const s of [-1, 1]) {
      F.rod([x + s * 0.47, 6.68, z - 0.48], [x + s * 0.47, 6.68, z + 0.48], 0.17, zier, { caps: true, seg: 10 });
      F.rod([x + s * 0.47, 6.68, z + 0.45], [x + s * 0.47, 6.68, z + 0.49], 0.09, relief, { caps: true });
    }
  }
}

function terrasse(b) {
  const { F, G, lod } = b;
  platzpflaster(F, -24, 24, 0, -6.6);
  F.box(0, 0, -11.65, 47.4, HOEHE, 10.1, sockel);
  for (const s of [-1, 1]) {
    // Seitliche Stützmauern aus großen Quadern, ein vorspringendes Band und Pfeiler.
    F.box(s * 16.4, 0, -5.35, 14.6, 4.87, 2.64, relief);
    F.box(s * 16.4, 4.87, -5.37, 14.92, 0.35, 2.94, stein);
    for (let i = 0; i < 5; i++) {
      const x = s * (9.74 + 3.32 * i);
      F.box(x, 0, -3.93, 0.75, 5.39, 0.85, sockel);
      F.box(x, 5.39, -3.93, 0.92, 0.22, 1, licht);
      if (i < 4) F.rect(x + s * 1.66, 0.92, -4.01, 2, 3.18, sockel);
    }
    const n = lod ? 8 : 24;
    for (let i = 0; i < n; i++) {
      const h = HOEHE * (i + 1) / n;
      F.box(s * 7.23, 0, -(i + 0.5) * 6.6 / n, 3.94, h, 6.6 / n, i % 2 ? stein : licht, { skip: 'bk' });
    }
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.13 + i * 1.25, z = -2.04 - i * 1.23;
    F.box(0, 0, z - 0.61, 10.5, y + 1.18, 1.25, relief);
    G.box(0, y, z - 0.5, 9.66, 1.23, 1.17, wasser);
    if (!lod) for (let j = -16; j <= 16; j++) G.rect(j * 0.28, y, z + 0.1, 0.07, 1.22, licht);
    for (const s of [-1, 1]) F.box(s * 5.05, 0, z - 0.63, 0.48, y + 1.44, 1.23, stein);
  }
  saeulen(b);
}

// Gedrungene Fenster im Sockel, darüber die hohen leeren Felder der Seitenflügel.
function fluegel(b, breite, n) {
  const { F, G, lod } = b;
  const dx = breite / n;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * dx;
    F.rect(x, HOEHE + 2.67, 0.021, dx - 0.24, 2.95, relief);
    F.rect(x, HOEHE + 2.73, 0.038, dx - 0.39, 2.32, stein);
    if (!lod) leiste(b, x, HOEHE + 5.19, 0.52, 0.3, 0.11, licht);
    if (i) leiste(b, x - dx / 2, HOEHE + 2.51, 0.21, 3.35, 0.13, licht);
    for (const s of [-1, 1]) G.rect(x + s * dx * 0.19, HOEHE + 1.21, 0.036, dx * 0.27, 0.9, glas, { licht: b.brennt(x, i) });
  }
  leiste(b, 0, 7.49, breite, 0.18, 0.21, licht);
  leiste(b, 0, 10.96, breite, 0.22, 0.23, licht);
}

function bogen(b, x, y, w, h) {
  const { F, G, lod } = b;
  const n = lod ? 4 : 10;
  F.extrude(arch(x, w + 0.28, y - 0.08, h + 0.23, n), 0, 0.03, schatten, FLACH);
  G.extrude(arch(x, w, y, h, n), 0.03, 0.057, glas, { ...FLACH, licht: b.brennt(x, y) });
  if (!lod) {
    F.rect(x, y, 0.074, 0.045, h, relief);
    F.rect(x, y + h - w / 2, 0.076, w, 0.054, relief);
  }
}

// Die drei großen Bögen der Loggia und die Giebel über den seitlichen Eingängen.
function portal(b, breit) {
  const { F, lod } = b;
  const w = breit ? 7.2 : 4.65;
  const n = breit ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w / n;
    bogen(b, x, 7.86, 1.61, 2.85);
    F.rect(x, HOEHE, 0.025, 1.76, 1.98, relief);
    F.rect(x, HOEHE, 0.055, 1.41, 1.86, schatten);
    if (!lod) for (let j = -4; j <= 4; j++) F.rect(x + 0.18 * j, 7.82, 0.09, 0.06, 0.41, licht);
    for (const s of [-1, 1]) {
      const px = x + s * (breit ? 1.04 : 1.4);
      if (lod) leiste(b, px, 7.61, 0.24, 3.37, 0.21, licht);
      else {
        F.cyl(px, 7.56, 0.15, 0.145, 0.127, 3.32, licht, { seg: 8 });
        leiste(b, px, 10.82, 0.36, 0.25, 0.34, licht);
      }
    }
  }
  leiste(b, 0, 7.26, w, 0.34, 0.36, licht);
  leiste(b, 0, 11.07, w, 0.26, 0.48, licht);
  const h = breit ? 2.77 : 0.98;
  F.extrude([[-w / 2, 11.32], [w / 2, 11.32], [0, 11.32 + h]], -1.02, 0.21, licht);
  flach(b, [[-w * 0.38, 0], [w * 0.38, 0], [0, h * 0.73]], 0, 11.41, 0.23, relief);
  if (breit) {
    // Halbrundes Oberlicht mit einem Fächer aus hellen Sprossen.
    F.box(0, 11.35, 0.2, 4.46, 0.48, 0.36, licht);
    const bogenfeld = arch(0, 3.51, 11.41, 1.87, lod ? 6 : 16);
    b.G.extrude(bogenfeld, 0.37, 0.41, glas, { ...FLACH, licht: true });
    if (!lod) for (let i = 1; i < 10; i++) {
      const a = i * Math.PI / 10;
      F.rod([0, 11.51, 0.44], [1.73 * Math.cos(a), 11.51 + 1.73 * Math.sin(a), 0.44], 0.035, licht, { seg: 4 });
    }
  }
}

function fassade(b) {
  const { F } = b;
  F.box(0, HOEHE, -13.1, 46, TRAUFE - HOEHE, 6.8, stein);
  F.box(0, TRAUFE - 0.18, -13.1, 46.5, 0.25, 7.26, licht);
  for (const s of [-1, 1]) {
    b.at(s * 12.26, 0, -9.7, 0, () => fluegel(b, 12.1, 8));
    b.at(s * 23, 0, -13.1, s * Math.PI / 2, () => fluegel(b, 6.78, 4));
    for (const x of [4.96, 20.74]) {
      F.box(s * x, HOEHE, -9.1, 4.7, 6.13, 1.88, stein);
      b.at(s * x, 0, -8.16, 0, () => portal(b, false));
    }
  }
  F.box(0, HOEHE, -8.88, 7.29, 6.18, 2.92, stein);
  b.at(0, 0, -7.42, 0, () => portal(b, true));
}

// Die große Kuppel bekommt einen hohen, von Fenstern umgebenen Unterbau.
// Am Rand der Front stehen zwei kleinere Kuppeln mit derselben Laterne.
function kuppel(b, gross) {
  const { F, lod } = b;
  const r = gross ? 2.74 : 1.49;
  const y = gross ? 17.42 : 13.55;
  const seg = gross ? (lod ? 12 : 24) : (lod ? 8 : 16);
  F.cyl(0, 11.55, 0, r, r, y - 11.55, stein, { seg });
  const n = gross ? 16 : 10;
  rundum(b, n, r + 0.02, (i) => {
    const w = gross ? 0.53 : 0.4;
    const h = gross ? 1.87 : 1.18;
    b.G.rect(0, y - h - 0.33, 0, w, h, glas, { licht: i % 3 !== 2 });
    if (!lod) leiste(b, w * 0.78, y - h - 0.42, 0.12, h + 0.53, 0.14, licht);
  });
  const h = gross ? 3.86 : 1.92;
  const profil = [[1.07, 0], [1.01, 0.11], [0.94, 0.44], [0.72, 0.75], [0.46, 0.92], [0.18, 1]];
  F.cyl(0, y - 0.24, 0, r + 0.07, r + 0.22, 0.24, licht, { seg });
  F.kuppel(0, y, 0, profil.map(([x, v]) => [x * r, v * h]), dach, { seg });
  if (!lod) rundum(b, gross ? 12 : 8, 0, () => {
    for (let i = 1; i < profil.length; i++) {
      const punkt = ([x, v]) => [0, y + v * h, x * r];
      F.rod(punkt(profil[i - 1]), punkt(profil[i]), gross ? 0.075 : 0.043, licht, { seg: 4 });
    }
  });
  const k = gross ? 1 : 0.59;
  F.lathe(0, y + h, 0, [[0.59, 0], [0.45, 0.28], [0.45, 1.22], [0.61, 1.27], [0.37, 1.8], [0.07, 2.06], [0.04, 2.62]].map(([x, v]) => [x * k, v * k]), [licht, schatten, licht, zier, dach, P.gold], { seg: lod ? 6 : 12 });
  if (!lod) rundum(b, 8, 0.46 * k, () => F.cyl(0, y + h + 0.12 * k, 0, 0.072 * k, 0.063 * k, 1.15 * k, licht, { seg: 6 }));
}

// Zwischen den Kuppeln die beiden gestuften Türme mit je vier Eckspitzen.
function turm(b) {
  const { F, lod } = b;
  F.box(0, 11.54, 0, 3.15, 2.64, 3.15, stein);
  F.box(0, 14.18, 0, 3.56, 0.29, 3.56, licht);
  F.box(0, 14.47, 0, 2.48, 1.89, 2.48, relief);
  rundum(b, 4, 1.24, () => {
    bogen(b, 0, 14.61, 0.71, 1.29);
    for (const s of [-1, 1]) {
      leiste(b, s * 0.84, 14.48, 0.22, 1.83, 0.19, licht);
      if (!lod) F.rect(s * 0.61, 12.62, 0.35, 0.24, 0.47, schatten);
    }
    F.lathe(1.38, 14.47, 0.14, [[0.28, 0], [0.26, 0.77], [0.13, 1.08], [0.02, 1.9]], zier, { seg: lod ? 4 : 8 });
  });
  F.box(0, 16.36, 0, 2.81, 0.24, 2.81, licht);
  F.lathe(0, 16.6, 0, [[1.24, 0], [0.97, 0.5], [0.77, 1.3], [0.64, 1.42], [0.56, 2.36], [0.7, 2.52], [0.33, 2.86], [0.05, 3.66]], [dach, zier, licht, schatten, zier, licht, dach], { seg: lod ? 6 : 12, facet: true });
}

export const palauNacional = quader(bauwerk(48, 17, 23.9, b => {
  terrasse(b);
  fassade(b);
  b.at(0, 0, -12.63, 0, () => kuppel(b, true));
  for (const s of [-1, 1]) {
    b.at(s * 11.41, 0, -13.76, 0, () => turm(b));
    b.at(s * 19.73, 0, -12.22, 0, () => kuppel(b, false));
  }
}), stein, sockel);
