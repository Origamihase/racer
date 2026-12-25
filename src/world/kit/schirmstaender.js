// Zwei kaputte Schirme nach dem Grazer Regenabend (14.09.2017, 0HELCCdt_1w?t=1000).
// Im Modell ist ein Dach umgestülpt und beim zweiten eine Strebe geknickt.
import { PAL } from './citycore.js';

export function schirmstaender(b) {
  // Am gleichen Ort und mit derselben Grundfläche wie der Kübel, die beiden Schirme nebeneinander zur Straße.
  b.at(0, 0, 0, Math.PI / 2, () => schirme(b));
  return { w: 1.1, d: 1.1, h: 1, fleck: [0.78, 0.78] };
}

function schirme(b) {
  const { F } = b;
  const nah = b.lod === 0;
  const seg = nah ? 8 : 6;
  const profil = nah ? [[0.21, 0], [0.21, 0.045], [0.16, 0.07], [0.2, 0.4], [0.17, 0.4], [0.16, 0.32]] : [[0.16, 0], [0.2, 0.4]];
  F.lathe(0, 0, 0, profil, PAL.petrol, { seg });
  if (nah) F.lathe(0, 0.365, 0, [[0.201, 0], [0.202, 0.035]], PAL.brass, { seg, top: false });

  for (const s of [-1, 1]) {
    const rot = s < 0;
    const kopf = [0.23 * s, rot ? 0.665 : 0.91, rot ? -0.06 : 0.085];
    const knick = [0.135 * s, 0.57, kopf[2]];
    const stiel = [0.075 * s, 0.29, kopf[2]];
    if (nah) F.rod(stiel, knick, 0.015, PAL.steel, { seg: 4, caps: false });
    F.rod(nah ? knick : stiel, kopf, 0.015, PAL.steel, { seg: 4, caps: false });
    if (nah) F.rod(kopf, [kopf[0] + 0.018 * s, kopf[1] + 0.05, kopf[2]], 0.017, PAL.walnut, { seg: 4 });
    // Durch den Wind stehen einige Speichen hoch. Zwischen ihren Spitzen hängt der Stoff in Bögen.
    function rand(i) {
      const a = (i % 8) * Math.PI / 4;
      const r = rot ? 0.287 : (i % 8 === 0 ? 0.29 : 0.185);
      const h = rot ? 0.835 - 0.095 * Math.cos(a) + 0.025 * Math.sin(2 * a) : (i % 8 === 0 ? 0.81 : 0.62 - 0.076 * Math.cos(a));
      return [s * 0.23 + Math.cos(a) * r, h, kopf[2] + Math.sin(a) * r];
    }
    const strebe = (p) => [kopf[0] + (p[0] - kopf[0]) * 0.72, kopf[1] + (p[1] - kopf[1]) * 0.54, kopf[2] + (p[2] - kopf[2]) * 0.72];
    for (let i = 0; i < 8; i++) {
      const a = rand(i);
      const c = rand(i + 1);
      const farbe = rot ? (i % 2 ? PAL.red : PAL.orange) : (i % 2 ? PAL.signBlue : PAL.chalk);
      if (!nah) {
        F.tri(kopf, a, c, farbe, { beide: true });
        continue;
      }
      const l = strebe(a);
      const r = strebe(c);
      const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + (rot ? -0.046 : 0.043), (a[2] + c[2]) / 2];
      F.tri(kopf, l, r, farbe, { beide: true });
      F.tri(l, m, r, farbe, { beide: true });
      F.tri(l, a, m, farbe, { beide: true });
      F.tri(r, m, c, farbe, { beide: true });
      F.rod(kopf, l, 0.005, PAL.darkMetal, { seg: 3, caps: false });
      F.rod(l, a, 0.005, PAL.darkMetal, { seg: 3, caps: false });
    }
  }
}
