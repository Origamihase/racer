// Rasmus kvarn in Röttle, die alte Mühle am Bach: unten Bruchstein, der Giebel aus verwittertem Holz, rote Pfannen. Vorbild: plan/ORTE.md.
// Maße und Bezugspunkt wie in ortsbild-bau.js: Das Teil steht um x = 0, vorn ist +z.
import { DECKE, FASSADE, HOLZ, PAL as P, STEIN } from './palette.js';
import { mix } from './citycore.js';
import { bruchstein, teil } from './ortsbild-bau.js';

const stein = mix(STEIN.granit, STEIN.tufflicht, 0.45);
const grau = mix(HOLZ.grau, P.walnut, 0.45);
const dunkel = mix(P.walnut, FASSADE.anthrazit, 0.5);

export const rasmusKvarn = bruchstein(teil(17, 12, 8.4, b => {
  const { F, lod } = b;
  // Der Giebel zeigt schräg zur Straße, wie auf dem Foto vom Weg aus
  const [w, d, h] = [6.6, 9.6, 3.7];
  b.at(3.2, 0, -6, -0.42, () => {
    F.box(0, 0, 0, w, h, d, stein, { skip: 'tb' });
    F.extrude([[-w / 2, h], [w / 2, h], [0, h + 4]], -d / 2, d / 2, grau);
    b.gable(0, h, 0, w, d, 4, DECKE.terra, { axis: 'z', oe: 0.5, og: 0.35, soffit: grau });
    b.at(0, 0, d / 2, 0, () => {
      if (!lod) for (let i = -8; i <= 8; i++) { const x = i * 0.36; F.rect(x, h + 0.04, 0.02, 0.05, 4 * (1 - Math.abs(x) / (w / 2)) - 0.1, dunkel); }
      F.box(0.1, h + 1.1, 0.05, 0.85, 1.15, 0.08, dunkel, { skip: 'k', bottom: true });
      F.box(-0.6, 1.3, 0.05, 0.95, 1.95, 0.1, dunkel, { skip: 'k', bottom: true });
      // Treppe aus Holz zur Tür im Giebel
      for (let i = 0; i < 5; i++) F.box(0.35 + i * 0.36, 1.12 - i * 0.24, 0.6, 0.4, 0.08, 1, grau, { bottom: true });
      F.box(-0.6, 1.2, 0.6, 1.5, 0.1, 1.1, grau, { bottom: true });
      for (const x of [-1.25, 0.05]) F.box(x, 0, 1.05, 0.12, 2.2, 0.12, grau, { skip: 'b' });
    });
    // Zum Weg hin die Tür unter dem kleinen Schleppdach, davor Stufen aus Stein, daneben zwei Fenster
    b.at(w / 2, 0, 0, Math.PI / 2, () => {
      F.box(0.4, 1, 0.04, 1.2, 2.5, 0.08, dunkel, { skip: 'k', bottom: true });
      for (let i = 0; i < 4; i++) F.box(0.4, 0, 0.3 + (3 - i) * 0.3, 1.9, 0.25 * (i + 1), 0.3, STEIN.granit, { skip: 'bk' });
      for (const x of [-2.6, 3.2]) F.box(x, 2.1, 0.04, 0.6, 0.8, 0.06, dunkel, { skip: 'k', bottom: true });
    });
  });
  // Auf Pfosten führt die hölzerne Rinne das Wasser vom Stauteich zur Mühle
  for (const [dz, y, hoch] of [[-0.55, 2.2, 0.7], [0.55, 2.2, 0.7]]) F.box(-4.6, y, -5 + dz, 7.6, hoch, 0.1, grau, { bottom: true });
  F.box(-4.6, 2.2, -5, 7.6, 0.1, 1.1, grau, { bottom: true });
  for (const x of [-8, -5.6, -3.2]) for (const z of [-5.55, -4.45]) F.box(x, 0, z, 0.16, 2.2, 0.16, grau, { skip: 'tb' });
  // Zwei alte Mühlsteine im Gras
  for (const [x, z, r] of [[-3.6, -1.7, 1], [-1.2, -1.2, 1.05]]) { F.cyl(x, 0, z, 0.35, 0.35, 0.35, dunkel, { seg: 6 }); F.cyl(x, 0.35, z, r, r, 0.3, STEIN.granit, { seg: lod ? 8 : 14, bottom: true }); }
}), stein);
