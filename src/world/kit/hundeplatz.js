// Beim Wiedersehen in Gifhorn entdeckt Adam einen Parkplatz für Hunde (10.05.2018, hwIbo9D8WAI?t=1555).
// Die kleine Parkbucht, die Pfote und der Wassernapf sind unsere Darstellung davon.
import { PAL } from './citycore.js';

function pfote(b, farbe) {
  // Der Ballen besteht aus zwei Hälften mit einer kleinen Kerbe unten. Vier leicht gespreizte Zehen.
  const rand = [[0, -0.162], [0.105, -0.185], [0.15, -0.164], [0.164, -0.112], [0.148, -0.066], [0.06, 0.02], [0, 0.038]];
  const links = rand.map(([x, y]) => [-x, y, 0]);
  b.G.poly(links.reverse(), farbe);
  b.G.poly(rand.map(([x, y]) => [x, y, 0]), farbe);
  for (const s of [-1, 1]) {
    const zehe = () => b.G.disc(0, 0, 0, 0.052, farbe, { seg: 10 });
    b.xf([0.07 * s, 0.13, 0], [0, 0, -0.16 * s], [1, 1.5, 1], zehe);
    b.xf([0.175 * s, 0.038, 0], [0, 0, -0.52 * s], [1, 1.3, 1], zehe);
  }
}

// Im Rahmen des Markts, zwischen Kohlkiste und gestreifter Säule. Der Parkplatz beginnt am Platzrand bei z = 0.
export function hundeplatz(b) {
  const { F, G } = b;
  b.at(-9.85, 0, -1.65, 0, () => {
    F.cyl(0, 0, -0.09, 0.05, 0.05, 1.78, PAL.steel, { seg: 7 });
    F.rbox(0, 1.22, 0, 1.34, 0.71, 0.08, 0.04, PAL.marking, { seg: 2, bottom: true });
    G.sign(-0.31, 1.27, 0.047, 0.61, 'y:park');
    b.xf([0.31, 1.56, 0.047], [0, 0, 0], 1.23, () => pfote(b, PAL.ink));

    // Weiße Linien auf dem Asphalt. Die Pfote ist vom Brunnenplatz aus lesbar.
    for (const s of [-1, 1]) F.box(0.84 * s, 0, 0.68, 0.08, 0.012, 1.56, PAL.marking, { skip: 'b' });
    F.box(0, 0, -0.14, 1.76, 0.012, 0.08, PAL.marking, { skip: 'b' });
    b.xf([0, 0.014, 0.85], [-Math.PI / 2, 0, 0], 1.95, () => pfote(b, PAL.marking));

    F.lathe(-0.5, 0, 0.26, [[0.238, 0], [0.238, 0.03], [0.2, 0.16], [0.168, 0.16], [0.16, 0.118]],
      [PAL.ink, PAL.red, PAL.steel, PAL.steel], { seg: 14, top: false });
    G.disc(-0.5, 0.118, 0.26, 0.16, 0x6bbbe0, { up: true, seg: 14 });
  });
}
