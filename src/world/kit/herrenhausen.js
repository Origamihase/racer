// Blick über das Parterre des Großen Gartens. Die Mittelachse läuft auf den hellen Schlossflügel zu.
import { HECKE } from '../../curve.js';
import { uferbaum } from './uferrand.js';

const STEIN = 0xfff3d9;

// Gespiegelte Buchsbaumranken mit einem hellen Kiesband dazwischen, wie im Broderieparterre.
// Senkrecht von oben gesehen werden die Windungen nach innen enger.
function ranke(b, x, z, s, laub) {
  const { F } = b;
  const punkt = (i, versatz, y) => {
    const t = i / 24;
    const winkel = t * Math.PI * 2.64;
    const r = 4.65 - 3.65 * t + versatz;
    return [x + 1.24 * Math.cos(winkel) * r, y, z + s * Math.sin(winkel) * r];
  };
  for (let i = 0; i < 24; i++) {
    const j = s < 0 ? i + 1 : i;
    const k = s < 0 ? i : i + 1;
    b.organisch(() => F.quad(punkt(j, 0.41, 0.42), punkt(j, -0.41, 0.42), punkt(k, -0.41, 0.42), punkt(k, 0.41, 0.42), laub), HECKE);
    F.quad(punkt(j, -0.41, 0.42), punkt(j, -0.41, 0.21), punkt(k, -0.41, 0.21), punkt(k, -0.41, 0.42), 0x30542b);
    F.quad(punkt(k, 0.41, 0.42), punkt(k, 0.41, 0.21), punkt(j, 0.41, 0.21), punkt(j, 0.41, 0.42), 0x345931);
    F.quad(punkt(j, -0.41, 0.245), punkt(j, -0.89, 0.245), punkt(k, -0.89, 0.245), punkt(k, -0.41, 0.245), STEIN);
  }
  for (const i of [0, 24]) {
    const a = i ? s : -s;
    F.quad(punkt(i, a * 0.41, 0.21), punkt(i, a * 0.41, 0.42), punkt(i, -a * 0.41, 0.42), punkt(i, -a * 0.41, 0.21), 0x30542b);
  }
  F.ball(x, 0.93, z, 0.9, laub, { laub: true, ws: 7, hs: 4 });
}

export function* herrenhausen(b, halb, winter) {
  const { F, G } = b;
  const laub = winter ? 0x365132 : 0x36662c;
  F.box(0, -0.02, -38, 2 * halb, 0.14, 76, 0xe7d4ae);
  F.box(0, 0.12, -68, 51, 9.3, 10, 0xf3d99e);
  b.hip(0, 9.42, -68, 51.4, 10.4, 4.7, 0x625751);
  F.box(0, 4.48, -63, 51, 0.26, 0.38, STEIN);
  F.box(0, 9.26, -63, 51.2, 0.22, 0.4, STEIN);
  for (let x = -24; x <= 24; x += 3) {
    for (const y of [0.66, 5.3]) {
      const tuer = y < 1 && Math.abs(x) < 4;
      G.rect(x, y - (tuer ? 0.54 : 0.15), -62.96, 1.89, tuer ? 3.64 : 3.26, STEIN);
      G.rect(x, tuer ? 0.12 : y, -62.88, 1.47, tuer ? 3.49 : 2.95, 0x475161, { licht: b.brennt(x, y) });
    }
  }
  F.box(0, 9, -61.7, 12, 0.75, 4, STEIN);
  F.tri([-6, 9.75, -59.7], [6, 9.75, -59.7], [0, 12.92, -59.7], 0xf9ebb7);
  for (let x = -5; x <= 5; x += 2) F.cyl(x, 0.12, -60.7, 0.43, 0.38, 8.88, STEIN, { seg: 8 });
  for (const s of [-1, 1]) {
    yield;
    b.organisch(() => {
      for (const x of [22.8, 29]) F.box(s * x, 0.12, -29, 2.15, 4.8, 54, laub, { g: [0.6, 1.15] });
    }, HECKE);
    for (let i = 0; i < 9; i++) {
      F.ball(s * 22.8, 4.64, -4 - 6 * i, 1.31, laub, { sz: 2.27, sy: 0.6, laub: true, ws: 6, hs: 3 });
      const [x, z, sy] = [s * (28 + 5.5 * i), -78 - i % 3, 1.32 + 0.26 * Math.sin(i)];
      uferbaum(b, x, 0, z, 5, 4.4 + 5.8 * sy, ({ ton = i % 2 ? 0x385b31 : 0x527639, form }) => F.ball(x, 4.4, z, 5.8, ton, { sy, laub: true, ws: 6, hs: 3, form }));
    }
    for (const z of [-14.6, -41.7]) {
      yield;
      const x = s * 12.3;
      F.box(x, 0.12, z, 15.6, 0.09, 22, 0x80a347);
      for (const d of [-1, 1]) {
        b.organisch(() => {
          F.box(x + d * 7.45, 0.21, z, 0.7, 0.35, 22, laub);
          F.box(x, 0.21, z + d * 10.65, 14.2, 0.35, 0.7, laub);
          F.cyl(s * 5.2, 0.56, z + d * 10.45, 0.51, 0.1, 1.92, laub, { seg: 8 });
        }, HECKE);
        ranke(b, x, z + d * 4.86, d, laub);
        for (let i = -4; i <= 4; i++) {
          const kugel = farbe => F.ball(x + i * 1.46, 0.64, z + d * 10.6, 0.51, farbe, { sx: 1.55, sy: 0.62, ws: 5, hs: 2 });
          if (winter) b.organisch(() => kugel(0x527945), HECKE);
          else kugel(i % 2 ? 0xcd4755 : 0xffe6c1);
        }
      }
    }
    for (const z of [-2, -28, -55]) {
      const stein = 0xe7d7bb;
      F.box(s * 4.2, 0.12, z, 1.13, 1.24, 1.13, stein);
      F.lathe(s * 4.2, 1.36, z, [[0.68, 0], [0.68, 0.18], [0.22, 0.19], [0.18, 0.37], [0.54, 0.62], [0.68, 1.1], [0.52, 1.15], [0.63, 1.28]], stein, { seg: 8 });
    }
  }
}
