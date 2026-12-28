// Die gleichen Wagen und Kohlköpfe am großen Markt und am Stand der Großfamilie.
import { FARBEN } from '../../models/lafamila.js';
import { PAL, CITY, mix } from './citycore.js';

/** Ein Einkaufswagen, Griff hinten (−z), 1 m lang; enden: nur die sichtbaren Teile eines eingeschobenen. */
export function einkaufswagen(b, eingeschoben = false) {
  const { F } = b;
  const draht = PAL.steel;
  const [hl, hr, vl, vr] = [[-0.29, -0.42], [0.29, -0.42], [-0.22, 0.48], [0.22, 0.48]];
  const oben = 1.0;
  const vorn = 0.84;
  if (b.lod > 0) {
    F.box(0, 0.42, 0.02, 0.52, 0.5, 0.86, draht);
    return;
  }
  // Griff in der Farbe des Marktes, dahinter der Rahmen
  F.rod([-0.3, oben + 0.04, -0.52], [0.3, oben + 0.04, -0.52], 0.024, PAL.fir, { caps: true });
  for (const [x, z] of [hl, hr]) F.rod([x, 0.16, z + 0.1], [x, oben + 0.04, z - 0.1], 0.016, draht, { seg: 4 });
  // Korb: oberer und unterer Rand, dazwischen Drähte
  const rand = (y, k) => {
    const P = [[hl[0] * k, y, hl[1] + 0.05], [vl[0] * k, y - (oben - vorn) * (y / oben), vl[1]], [vr[0] * k, y - (oben - vorn) * (y / oben), vr[1]], [hr[0] * k, y, hr[1] + 0.05]];
    for (let i = 0; i < 4; i++) F.rod(P[i], P[(i + 1) % 4], 0.012, draht, { seg: 4 });
    return P;
  };
  const o = rand(oben, 1);
  const u = rand(0.5, 0.8);
  const n = eingeschoben ? 2 : 5;
  for (let s = 0; s < 4; s++) {
    if (eingeschoben && s !== 1) continue;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      const p = (Q) => Q[s].map((v, a) => v + (Q[(s + 1) % 4][a] - v) * k);
      F.rod(p(u), p(o), 0.008, draht, { seg: 3 });
    }
  }
  if (!eingeschoben) F.box(0, 0.485, 0.02, 0.44, 0.015, 0.8, mix(draht, PAL.darkMetal, 0.35), {});
  for (const [x, z] of [[-0.24, -0.34], [0.24, -0.34], [-0.19, 0.42], [0.19, 0.42]]) {
    F.rod([x, 0.12, z], [x * 0.95, 0.46, z * 0.95], 0.013, draht, { seg: 4 });
    b.at(x, 0.065, z, Math.PI / 2, () => F.extrude(rund(0.065, 8), -0.018, 0.018, PAL.ink));
  }
}

export const rund = (r, n, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);

/** Eine Kiste mit Kohlköpfen: die letzten. */
export function kohlkiste(b, mitTafel = true) {
  const { F } = b;
  const near = b.lod === 0;
  for (const y of near ? [0.14, 0.4, 0.66] : [0.3]) F.box(0, y, 0, 1.8, near ? 0.2 : 0.6, 1.0, CITY.wood, { skip: near ? '' : 'b' });
  if (near) for (const x of [-0.82, 0.82]) for (const z of [-0.46, 0.46]) F.box(x, 0, z, 0.1, 0.9, 0.1, CITY.woodDark);
  const kohl = [0xcfdfa6, 0xbfd694, 0xd9e5b6];
  // Latten halten die Tafel darüber (Schrift: extras)
  if (near && mitTafel) for (const x of [-0.7, 0.7]) F.box(x, 0, -0.55, 0.09, 1.95, 0.07, CITY.woodDark);
  const lage = [[-0.6, 0.2], [-0.2, 0.26], [0.22, 0.18], [0.6, 0.24], [-0.42, -0.2], [0.02, -0.24], [0.44, -0.18]];
  if (near) lage.forEach(([x, z], i) => F.ball(x, 0.92 + (i % 2) * 0.03, z, 0.21, kohl[i % 3], { ws: 8, hs: 5, sy: 0.88 }));
  else F.box(0, 0.86, 0, 1.5, 0.2, 0.7, kohl[0]);
}

/** Der Stand an der Parklücke mit Waren auf den beiden Regalen und dem Tresen. */
export function verkaufsstand(tresen, regal, z, reihe) {
  return {
    farben: [FARBEN.gruen, FARBEN.creme], innen: FARBEN.creme, schild: ['s:laFamila', 2.1],
    waren(b) {
      const { F } = b;
      b.xf([-0.98, tresen, 0.1], [0, -0.07, 0], 0.41, () => kohlkiste(b, false));
      // Zwei Miniaturwagen ineinander, wie vor dem Eingang nebenan.
      for (const x of [0.98, 0.78]) b.xf([x, tresen, 0.1], [0, 1.3, 0], 0.44, () => einkaufswagen(b, x < 0.9));
      for (const [j, y] of regal.entries()) reihe(8, 2.5, (x, i) => {
        const farbe = (i + j) % 2 ? FARBEN.ton : FARBEN.gruen;
        F.rbox(x, y, z, 0.27, 0.18, 0.052, 0.016, farbe, { seg: 1 });
        F.rect(x, y + 0.1, z + 0.029, 0.27, 0.032, FARBEN.creme);
        F.rect(x - 0.075, y + 0.04, z + 0.029, 0.046, 0.037, CITY.gold);
      });
    },
    zeichen(b) {
      // In der Ferne bleibt die Silhouette aus Korb, Griff und Rädern.
      if (!b.lod) b.xf([0, 0, 0], [0, Math.PI / 2, 0], 1.22, () => einkaufswagen(b));
      else {
        const { F } = b;
        F.extrude([[-0.5, 0.49], [0.47, 0.49], [0.6, 1.02], [-0.56, 1.16]], -0.22, 0.22, PAL.steel);
        F.box(-0.61, 1.14, 0, 0.29, 0.1, 0.67, FARBEN.gruen);
        for (const x of [-0.39, 0.41]) {
          F.box(x, 0.12, 0, 0.09, 0.4, 0.2, PAL.steel);
          F.ball(x, 0.12, 0, 0.12, PAL.ink, { ws: 6, hs: 4 });
        }
      }
    },
  };
}
