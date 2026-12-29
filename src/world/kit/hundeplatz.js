// Beim Wiedersehen in Gifhorn entdeckt Adam einen Parkplatz für Hunde (10.05.2018, hwIbo9D8WAI?t=1555).
// Die kleine Parkbucht, die Pfote und der Wassernapf sind unsere Darstellung davon.
import { PAL } from './citycore.js';
import { weicheBahn } from './feinbau.js';

function pfote(b, farbe) {
  // Der Ballen besteht aus zwei Hälften mit einer kleinen Kerbe unten. Vier leicht gespreizte Zehen.
  const rand = [[0, -0.162], [0.105, -0.185], [0.15, -0.164], [0.164, -0.112], [0.148, -0.066], [0.06, 0.02], [0, 0.038]];
  const weich = b.lod ? rand : weicheBahn(rand, 4);
  const links = weich.map(([x, y]) => [-x, y, 0]);
  // Fächer um einen Punkt in der Mitte: Die Kerbe unten bleibt, auch wenn der Rand rund ist
  const faecher = (p) => p.slice(1).forEach((q, i) => b.G.tri([0, -0.07, 0], p[i], q, farbe));
  faecher(links.reverse());
  faecher(weich.map(([x, y]) => [x, y, 0]));
  for (const s of [-1, 1]) {
    const zehe = () => b.G.disc(0, 0, 0, 0.052, farbe, { seg: b.lod ? 10 : 18 });
    b.xf([0.07 * s, 0.13, 0], [0, 0, -0.16 * s], [1, 1.5, 1], zehe);
    b.xf([0.175 * s, 0.038, 0], [0, 0, -0.52 * s], [1, 1.3, 1], zehe);
  }
}

// Der Mittelpunkt der kleinen Bucht ist der Ursprung, das Schild steht an ihrem hinteren Rand.
export function hundeplatz(b) {
  const { F, G } = b;
  b.at(0, 0, -0.64, 0, () => {
    F.cyl(0, 0, -0.09, 0.05, 0.05, 1.78, PAL.steel, { seg: 7 });
    F.rbox(0, 1.22, 0, 1.34, 0.71, 0.08, 0.04, PAL.marking, { seg: 2, bottom: true });
    G.sign(-0.31, 1.27, 0.047, 0.61, 'y:park');
    b.xf([0.31, 1.56, 0.047], [0, 0, 0], 1.23, () => pfote(b, PAL.ink));

    // Wie die Markierungen am Rastplatz mit Tiefenversatz auf G, auch aus flachem Blickwinkel frei vom Pflaster.
    const y = 0.032;
    const linie = (x0, z0, x1, z1) => G.poly([[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], PAL.marking, { flat: true });
    for (const x of [-0.84, 0.84]) linie(x - 0.04, -0.1, x + 0.04, 1.46);
    linie(-0.88, -0.18, 0.88, -0.1);
    b.xf([0, y, 0.85], [-Math.PI / 2, 0, 0], 1.95, () => pfote(b, PAL.marking));

    F.lathe(-0.5, 0, 0.26, [[0.238, 0], [0.238, 0.03], [0.2, 0.16], [0.168, 0.16], [0.16, 0.118]],
      [PAL.ink, PAL.red, PAL.steel, PAL.steel], { seg: 14, top: false });
    G.disc(-0.5, 0.118, 0.26, 0.16, 0x6bbbe0, { up: true, seg: 14 });
  });
  return { w: 1.76, d: 1.64, h: 1.94 };
}
