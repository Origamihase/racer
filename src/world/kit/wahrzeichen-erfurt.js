// Vom Domplatz aus steht links der hohe Chor auf den Kavaten, rechts
// die geschlossene Turmfront von St. Severi. Ansichten in plan/ORTE.md.
import { HANG } from '../../curve.js';
import { arch } from './town.js';
import { around, chamfer, loft, prism, spire } from './wahrzeichen-formen.js';

const stein = 0xc3b29a, sand = 0xae9579, sims = 0xe0d2b7;
const schiefer = 0x464e60, kupfer = 0x699791, glas = 0x364359;
export const domstein = [stein, sand];
const flach = { caps: 'f', sides: false };
const wand = { g: [0.76, 1.03] };

function fenster(b, x, y, w, h) {
  const { F, G } = b;
  const n = b.lod ? 4 : 8;
  G.extrude(arch(x, w, y, h, n, true), 0, 0.1, glas, flach);
  if (b.lod) return;
  const innen = arch(x, w - 0.43, y + 0.3, h - 0.8, n, true);
  F.extrude(arch(x, w + 0.55, y - 0.3, h + 0.98, n, true), 0, 0.24, sims, { ...flach, holes: [innen] });
  F.rect(x, y, 0.18, 0.23, h - 1.4, sims);
  if (h > 10) {
    F.rect(x, y + h * 0.42, 0.2, w - 0.5, 0.25, sims);
    for (const s of [-1, 1]) F.rect(x + s * w * 0.22, y, 0.18, 0.15, h - 3.2, sims);
  }
}

function berg(b) {
  const { F } = b;
  b.organisch(() => loft(F, [[chamfer(132, 96, 10, 0, -50), 0], [chamfer(116, 78, 8, 0, -54), 16]], [0x82985a],
    { g: [0.82, 1.02], capCol: 0xcfc1a6 }), HANG);
  // Die Bogenöffnungen haben eine echte Laibung. Der Hang läuft dahinter weiter.
  const loecher = [-43, -33, -23, -13].map((x) => arch(x, 7.8, 0.2, 13.4, b.lod ? 6 : 12));
  F.extrude([[-49, 0], [-7, 0], [-7, 16], [-49, 16]], -15.3, -2.3, stein, { holes: loecher, ...wand });
  F.rect(-28, 0, -5.8, 41, 15, 0x413839);
  F.box(-28, 15.1, -8.7, 43, 1.1, 14, sims);
  const n = b.lod ? 8 : 24;
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n;
    F.box(3, 0, -1.7 - (i + 0.5) * 14 / n, 18 - 6 * t, 16.3 * t, 14 / n, 0xd5c8b3, { skip: 'bk', ...wand });
  }
}

function hochchor(b) {
  const { F } = b;
  // Drei Seiten des Chorschlusses zum Platz, vier Joche auf jeder Längsseite.
  const grund = [[-36, -47], [-16, -47], [-16, -14], [-22, -8], [-30, -8], [-36, -14]];
  prism(F, grund, 16, 45.9, stein, { ...wand, top: false });
  prism(F, grund, 45.9, 47, sims, { top: false });
  loft(F, [[grund, 47], [grund.map(([x, z]) => [-26 + (x + 26) * 0.04, Math.min(-18, z)]), 56]], [schiefer]);
  for (let i = 1; i < grund.length; i++) {
    const [x, z] = grund[i];
    const [u, v] = grund[(i + 1) % grund.length];
    const n = x === u ? 4 : 1;
    // Vom Ende jeder Kante zurücklaufen, damit +z nach außen zeigt.
    const joch = Math.hypot(u - x, v - z) / n;
    b.at(u, 0, v, Math.atan2(v - z, x - u), () => {
      for (let j = 0; j < n; j++) {
        const a = j * joch;
        fenster(b, a + joch / 2, 20.5, 4.9, 23.6);
        if (v === -47 && !j) continue; // (hier beginnt der Turm: Ein Pfeiler steckte in ihm und verstellte sein Schallfenster)
        F.box(a, 16.3, 0.61, 1.42, 30.9, 2.4, stein, wand);
        if (!b.lod) {
          F.box(a, 16.3, 1.1, 1.85, 7.2, 2.25, sand, wand);
          F.box(a, 38, 0.85, 1.75, 0.62, 2.45, sims);
          spire(F, chamfer(1.46, 1.46, 0, a, 0.61), 47.2, 51.4, sims, { ax: a, az: 0.61 });
        }
      }
    });
  }
}

function tuerme(b, helm, mitte, z, severi) {
  const { F } = b;
  for (const s of [-1, 0, 1]) {
    const x = mitte + 10 * s;
    const w = s ? 8.6 : 10.1;
    const h = (severi ? 47 : 54) + (s ? 0 : 6);
    const spitze = severi ? (s ? 72 : 78) : (s ? 69 : 82);
    F.box(x, 16, z, w, h - 16, w, severi ? sand : stein, wand);
    F.box(x, h - 0.9, z, w + 0.75, 0.94, w + 0.75, sims);
    F.box(x, h - 10.2, z, w + 0.64, 0.75, w + 0.64, sims);
    around(b, x, z, w, w, (_, seite) => {
      if (b.lod) fenster(b, 0, h - 8.6, 3.2, 6.4);
      else {
        for (const a of [-1.6, 1.6]) fenster(b, a, h - 8.6, 2, 6.4);
        // (vorn am Dom steht der Chor davor und ließ von diesen Fenstern nur einen Streifen übrig, hinten steckten sie im Kirchendach)
        if (severi ? seite !== 'k' : seite !== 'f' && (seite !== 'k' || !s)) fenster(b, 0, h - 18.8, 2.4, 6.6);
      }
    });
    helm(b, x, z, w, h, spitze - h, severi || !s ? kupfer : schiefer, { pinnacles: !severi });
  }
}

export function domberg(b, helm) {
  const { F } = b;
  b.xf([0, 0, 0], [0, 0, 0], 0.8, () => {
    berg(b);
    hochchor(b);
    for (const [x, z, w, d, h, dach] of [[-26, -69, 34, 30, 39, kupfer], [30, -56, 32, 45, 35, 0xab5640]]) {
      F.box(x, 16, z, w, h - 16, d, stein, wand);
      b.hip(x, h, z, w, d, 14, dach, { oe: 0.45 });
      around(b, x, z, w, d, (l) => {
        for (let i = 0; i < 4; i++) {
          const a = l * (i / 4 - 0.5);
          fenster(b, a + l / 8, 19.5, 4, h - 21);
          if (!b.lod && i) F.box(a, 16, 0.3, 1.35, h - 16.3, 1.6, sand, wand);
        }
      }, 'rkl');
    }
    tuerme(b, helm, -26, -50.7, false);
    tuerme(b, helm, 30, -29.8, true);
    // Niedriger Vorbau vor der gestaffelten Ostfront.
    F.box(30, 16, -21.4, 13, 11, 9.2, sand, wand);
    b.gable(30, 27, -21.4, 13, 9.2, 8, 0x914835, { axis: 'z', oe: 0.4, og: 0.3, giebel: sand });
    b.at(30, 0, -16.8, 0, () => fenster(b, 0, 17.8, 3.7, 8.3));
  });
  return { w: 105.6, d: 80, h: 65.6 };
}
