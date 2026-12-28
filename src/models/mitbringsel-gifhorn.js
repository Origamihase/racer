// Der Einkauf im Markt am Gifhorner Brunnenplatz. Maße und Handhaltung wie in mitbringsel-laden.js.
import { PAL } from '../world/kit/palette.js';
import { FARBEN } from './lafamila.js';
import { Bau, F, karte } from './mitbringsel-bau.js';

const BLECH = 0xcfd3d6;

export const GIFHORN = {
  // Die Großfamilie in Gifhorn. Der kleine Wagen liegt quer in beiden Händen.
  einkaufswagen: (b) => {
    const g = new Bau();
    const stange = (a, z) => g.schnur([a, z], 0.003, BLECH, { stuecke: 1 });
    g.kasten(0.16, 0.007, 0.094, PAL.steel, { at: [0, 0, 0], rund: 0 });
    for (const s of [-1, 1]) {
      const z = 0.047 * s;
      stange([-0.08, 0, z], [-0.111, 0.106, z]);
      stange([-0.105, 0.085, z], [0.094, 0.07, z]);
      stange([0.08, 0, z], [0.094, 0.07, z]);
      stange([-0.093, 0.044, z], [0.087, 0.036, z]);
      for (let i = 1; i < 7; i++) {
        const f = i / 7;
        stange([-0.08 + 0.16 * f, 0, z], [-0.105 + 0.199 * f, 0.085 - 0.015 * f, z]);
      }
      for (const x of [-0.065, 0.065]) {
        stange([x, 0, z], [x, -0.035, z]);
        g.rolle(0.018, 0.018, 0.012, PAL.ink, { at: [x, -0.035, z - 0.006], rot: [Math.PI / 2, 0, 0], fein: 14 });
        g.rolle(0.008, 0.008, 0.014, PAL.steel, { at: [x, -0.035, z - 0.007], rot: [Math.PI / 2, 0, 0], fein: 10 });
      }
    }
    for (const [x, y] of [[-0.105, 0.085], [0.094, 0.07], [0.087, 0.036], [-0.093, 0.044]]) stange([x, y, -0.047], [x, y, 0.047]);
    g.kapsel(0.009, 0.105, FARBEN.gruen, { at: [-0.111, 0.106, 0], rot: [Math.PI / 2, 0, 0], fein: 10 });
    return b.dazu(g, { rot: [0.16, -0.18, 0] });
  },
  guthabenkarte: (b) => {
    const g = new Bau();
    g.kasten(0.174, 0.109, 0.006, FARBEN.creme, { rund: 0.002 });
    karte(g, 0.171, 0.026, 0.003, FARBEN.gruen, 0, 0.034);
    karte(g, 0.171, 0.007, 0.003, FARBEN.ton, 0, 0.013);
    karte(g, 0.029, 0.022, 0.003, F.gold, -0.05, -0.012);
    for (const x of [-0.055, -0.02, 0.015, 0.05]) karte(g, 0.025, 0.004, 0.003, FARBEN.gruen, x, -0.034);
    karte(g, 0.171, 0.024, -0.003, PAL.ink, 0, 0.023);
    return b.dazu(g, { at: [0, 0.026, 0] });
  },
};
