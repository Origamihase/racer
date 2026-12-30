// Erfurt. Der Blick vom Minervabrunnen auf St. Severi mit dem weißen Haus vor
// der Turmfront. Den Domchor sieht man schon auf dem Domberg links der Straße.
// Maßstab und Fotobelege siehe plan/ORTE.md.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { arch } from './haus-bau.js';
import { bauwerk, platzpflaster, quader } from './ortsbild-bau.js';
import { chamfer, loft, ngon, spire } from './wahrzeichen-formen.js';
import { rundum } from './ortsbild-kirchen.js';

const stein = mix(STEIN.sandstein, STEIN.granit, 0.39);
const sand = mix(STEIN.kalk, STEIN.feldstein, 0.41);
const sims = mix(STEIN.hellsand, FASSADE.creme, 0.4);
const grau = mix(STEIN.grauwacke, STEIN.hellsand, 0.47);
const glas = mix(P.glassDark, FASSADE.stahl, 0.32);
const kupfer = mix(DECKE.kupfer, FASSADE.stahl, 0.46);
const schiefer = mix(DECKE.schiefer, FASSADE.stahl, 0.63);
const rot = mix(DECKE.dunkelrot, DECKE.braun, 0.4);
const flach = { caps: 'f', sides: false };

// Ein Fenster mit Spitzbogen und steinernem Maßwerk. Aus der Ferne bleibt die dunkle Öffnung.
function fenster(b, x, y, w, h) {
  const { F, lod } = b;
  F.extrude(arch(x, w, y, h, lod ? 5 : 10, true), 0, 0.03, glas, flach);
  if (!lod) {
    const innen = arch(x, w, y, h, 10, true);
    F.extrude(arch(x, w + 0.31, y - 0.16, h + 0.31, 10, true), 0, 0.11, sims, { caps: 'f', holes: [innen] });
    F.rect(x, y, 0.07, 0.085, h - 0.46, sand);
  }
}

function severi(b) {
  const { F, lod } = b;
  // Rotes Langhaus links hinter der Turmfront.
  F.box(3.6, 5, -13.49, 8.6, 9.3, 5.94, stein);
  b.gable(3.6, 14.3, -13.49, 8.6, 5.94, 4.82, rot, { axis: 'x', oe: 0.17, giebel: stein });
  for (const s of [-1, 0, 1]) {
    const x = 12.63 + 5.24 * s;
    const h = s ? 19.8 : 22.56;
    const spitze = s ? 30.4 : 33.2;
    b.at(x, 0, -13.32, 0, () => {
      const w = s ? 4.9 : 5.58;
      F.box(0, 5.2, 0, w, h - 5.2, w, stein);
      F.box(0, h - 0.22, 0, w + 0.29, 0.22, w + 0.29, grau);
      F.box(0, 16.02, 0, w + 0.22, 0.15, w + 0.22, sand);
      rundum(b, 4, w / 2, i => {
        if (i !== 0 && (!s || i !== (s < 0 ? 3 : 1))) return;
        fenster(b, 0, 16.35, s ? 1.28 : 1.54, s ? 2.45 : 3.02);
        if (!s) {
          F.ball(0, 20.86, 0.03, 0.49, schiefer, { ws: lod ? 8 : 16, hs: 4, sz: 0.19 });
          if (!lod) for (let k = 0; k < 8; k++) {
            const a = k * Math.PI / 4;
            F.ball(0.35 * Math.sin(a), 20.86 + 0.35 * Math.cos(a), 0.14, 0.055, sand, { ws: 5, hs: 3 });
          }
        }
        if (!lod) for (const u of [-0.87, 0.87]) F.rect(u, 14.46, 0.04, 0.21, 0.74, glas);
      });
      // Ein kurzer grüner Walm, dann der sehr schlanke dunkle Helm mit Kugel.
      b.dach(() => loft(F, [[chamfer(w + 0.39, w + 0.39), h], [chamfer(w * 0.61, w * 0.61), h + 1.21]], kupfer, { bottom: true }));
      const ring = ngon(8, w * 0.327, Math.PI / 8);
      b.dach(() => spire(F, ring, h + 1.19, spitze, schiefer));
      if (!lod) for (const [u, v] of ring) F.rod([u, h + 1.22, v], [0, spitze, 0], 0.039, kupfer, { seg: 4 });
      F.ball(0, spitze, 0, 0.2, DECKE.kupfer, { ws: 8, hs: 4 });
    });
  }
}

// Haus mit Mansarddach am rechten Rand der Domstufen.
function treppenhaus(b) {
  const { F, G, lod } = b;
  F.box(0, 0, 0, 11.6, 4.44, 6, grau);
  F.box(0, 4.44, 0, 11.6, 7.82, 6, FASSADE.weiss);
  F.box(0, 12.26, 0, 11.93, 0.21, 6.32, HOLZ.dunkel);
  b.dach(() => loft(F, [
    [chamfer(12.04, 6.45), 12.47], [chamfer(10.44, 4.85), 14.37],
    [chamfer(7.21, 0.12), 15.62],
  ], rot));
  const fach = (x, y, w, h) => {
    G.rect(x, y, 0.03, w, h, glas);
    if (lod) return;
    F.rect(x, y, 0.095, 0.052, h, FASSADE.weiss);
    F.rect(x, y + h * 0.6, 0.08, w, 0.062, FASSADE.weiss);
    F.box(x, y - 0.085, 0.04, w + 0.21, 0.11, 0.19, FASSADE.kiesel);
  };
  for (const s of [0, 1, -1, 2]) b.at(0, 0, 0, s * Math.PI / 2, () => {
    const breit = s === 0 || s === 2;
    b.at(0, 0, breit ? 3 : 5.8, 0, () => {
      for (const x of breit ? [-4.6, -2.76, -0.92, 0.92, 2.76, 4.6] : [-1.56, 1.56]) {
        for (const y of [5.07, 7.58, 10.1]) fach(x, y, 0.75, 1.32);
        if (!lod && s === 0 && x > 0) fach(x, 2.22, 0.69, 1.1);
      }
    });
  });
  F.rect(-4.38, 0.11, 3.04, 1.24, 3.26, HOLZ.dunkel);
  F.rect(-4.38, 2.87, 3.08, 0.99, 0.37, glas);
  F.box(-4.38, 3.39, 3.12, 1.57, 0.17, 0.32, sims);
  if (!lod) for (const x of [-5.07, -3.69]) F.box(x, 0.11, 3.05, 0.14, 3.28, 0.24, sand);
  for (const x of [-3.35, 0, 3.35]) {
    F.box(x, 12.56, 2.76, 1.18, 1.17, 0.75, FASSADE.weiss);
    b.at(x, 0, 3.135, 0, () => fach(0, 12.71, 0.68, 0.84));
    b.gable(x, 13.73, 2.76, 1.2, 0.8, 0.49, rot, { axis: 'z', oe: 0.08, giebel: FASSADE.creme });
  }
}

function stufen(b) {
  const { F, lod } = b;
  platzpflaster(F, -12, 21, 0, -10.6);
  F.box(4.5, 0, -13.49, 32.6, 5.24, 6.34, grau);
  const n = lod ? 10 : 30;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n;
    F.box(0.55, 0, -(i + 0.5) * 10.38 / n, 15.1 - 4.95 * t, 5.23 * t, 10.38 / n, sand, { skip: 'bk' });
  }
  for (const s of [-1, 1]) {
    const x = t => 0.55 + s * (7.66 - t * 2.47);
    F.rod([x(0), 0.91, -0.12], [x(1), 6.08, -10.37], 0.059, P.darkMetal, { seg: 5, caps: true });
    for (let i = 0; i <= 5; i++) F.cyl(x(i / 5), 0.07, -0.12 - 2.05 * i, 0.055, 0.055, 0.84 + 1.034 * i, P.darkMetal, { seg: 5 });
  }
  // Das Portal über der Treppe, dahinter ein schmaler grüner Dachreiter.
  F.box(-0.88, 5.24, -12.56, 10.54, 7.42, 4.78, sand);
  b.dach(() => b.hip(-0.88, 12.66, -12.56, 10.54, 4.78, 3.3, kupfer, { oe: 0.13 }));
  b.at(-0.88, 0, -10.17, 0, () => {
    for (const [w, h, z, col] of [[4.13, 5.94, 0.05, grau], [3.53, 5.4, 0.09, sims], [3, 4.93, 0.13, HOLZ.schwarz]]) {
      F.extrude(arch(0, w, 5.26, h, lod ? 5 : 10, true), 0, z, col, flach);
    }
    for (const s of [-1, 1]) fenster(b, s * 3.27, 8.33, 1.22, 3.38);
  });
  F.box(-2, 10, -11.78, 2.57, 4.16, 2.73, stein);
  b.dach(() => spire(F, ngon(8, 1.52, Math.PI / 8, 0, 2, -2, -11.78), 14.16, 20.14, kupfer, { ax: -2, az: -11.78 }));
  F.ball(-2, 20.14, -11.78, 0.14, DECKE.kupfer, { ws: 7, hs: 4 });
}

// Von den Bögen unter dem Dom ist neben der breiten Treppe noch einer zu sehen.
function kavate(b) {
  const { F, lod } = b;
  const links = -11.77, rechts = -7.08;
  const x = (links + rechts) / 2;
  const w = rechts - links;
  const bogen = arch(x, 3.48, 0.18, 5.19, lod ? 6 : 12);
  F.extrude([[links, 0], [rechts, 0], [rechts, 6], [links, 6]], -11.15, -1.32, sand, { holes: [bogen] });
  F.rect(x, 0.13, -4.01, w - 0.11, 5.52, HOLZ.schwarz);
  F.box(x, 5.87, -7.46, w + 0.21, 0.43, 12.64, sims);
  for (let i = 0; i <= 8; i++) F.box(x + (i - 4) * 0.53, 6.3, -1.41, 0.19, 0.58, 0.32, sand);
  F.box(x, 6.86, -1.41, w + 0.16, 0.17, 0.42, sand);
  F.box(x + 0.7, 5.25, -13.21, 5.75, 4.12, 6.01, sand);
  F.box(x + 0.7, 9.37, -13.21, 6.07, 0.23, 6.32, sims);
  for (const u of [-11.31, -6.81]) {
    F.box(u, 9.6, -10.47, 0.6, 1.74, 0.6, stein);
    spire(F, chamfer(0.69, 0.69, 0, u, -10.47), 11.34, 13.41, grau, { ax: u, az: -10.47 });
  }
}

export const domstufen = quader(bauwerk(33, 17, 33.4, b => b.at(-4.5, 0, 0, 0, () => {
  stufen(b);
  kavate(b);
  severi(b);
  b.at(13.71, 0, -6.54, 0, () => treppenhaus(b));
})), stein, sand, grau);
