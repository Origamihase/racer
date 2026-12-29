// Schrift aus Leuchtröhren: Buchstaben als Striche auf einem Raster. Kein Bild und kein Platz im Schilder-Atlas (der ist
// voll), nur ein paar Dreiecke. Für die Schilder des Weihnachtsmarkts (weihnachtsmarkt.js) und der Läden an der Parklücke
// (platzladen.js).
import { frei } from './stil.js';

/** Lichter behalten ihre Farbe (Stilfilter, stil.js). */
export const LICHT = frei({ warm: 0xffe7a0, rot: 0xff5a46, stern: 0xffd257 });

// 6 Einheiten hoch: [Breite, Linienzüge]
const GLYPHEN = {
  A: [4, [[0, 0], [2, 6], [4, 0]], [[0.75, 2.1], [3.25, 2.1]]],
  'Ä': [4, [[0, 0], [2, 5.6], [4, 0]], [[0.7, 1.9], [3.3, 1.9]], [[0.55, 6.6], [0.65, 6.6]], [[3.35, 6.6], [3.45, 6.6]]],
  B: [4, [[0, 0], [0, 6], [2.7, 6], [3.6, 5.2], [3.6, 3.9], [2.7, 3.1], [0, 3.1]], [[2.7, 3.1], [4, 2.2], [4, 0.9], [3, 0], [0, 0]]],
  C: [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]],
  D: [4, [[0, 0], [0, 6], [2.6, 6], [4, 4.6], [4, 1.4], [2.6, 0], [0, 0]]],
  E: [3.6, [[3.6, 6], [0, 6], [0, 0], [3.6, 0]], [[0, 3], [3, 3]]],
  'É': [3.6, [[3.6, 6], [0, 6], [0, 0], [3.6, 0]], [[0, 3], [3, 3]], [[1.4, 7], [2.5, 8]]],
  F: [3.4, [[3.4, 6], [0, 6], [0, 0]], [[0, 3], [2.9, 3]]],
  G: [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1], [4, 2.8], [2.4, 2.8]]],
  H: [4, [[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [0, [[0, 0], [0, 6]]],
  J: [3.2, [[3.2, 6], [3.2, 1], [2.2, 0], [1, 0], [0, 1]]],
  K: [3.8, [[0, 0], [0, 6]], [[3.7, 6], [0, 2.5]], [[1.3, 3.7], [3.8, 0]]],
  L: [3.4, [[0, 6], [0, 0], [3.4, 0]]],
  M: [4.6, [[0, 0], [0, 6], [2.3, 2.2], [4.6, 6], [4.6, 0]]],
  N: [4, [[0, 0], [0, 6], [4, 0], [4, 6]]],
  O: [4, [[1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6]]],
  P: [3.9, [[0, 0], [0, 6], [2.9, 6], [3.9, 5.1], [3.9, 3.7], [2.9, 2.8], [0, 2.8]]],
  Q: [4, [[1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6]], [[2.5, 1.5], [4.2, -0.4]]],
  R: [3.9, [[0, 0], [0, 6], [2.9, 6], [3.9, 5.1], [3.9, 3.9], [2.9, 3], [0, 3]], [[1.9, 3], [3.9, 0]]],
  S: [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.2], [3, 2.8], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  T: [4, [[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  U: [4, [[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]]],
  // (die Punkte ragen über die Zeile)
  'Ü': [4, [[0, 6], [0, 1], [1, 0], [3, 0], [4, 1], [4, 6]], [[1, 7.3], [1.1, 7.3]], [[2.9, 7.3], [3, 7.3]]],
  V: [4, [[0, 6], [2, 0], [4, 6]]],
  W: [5.4, [[0, 6], [1.35, 0], [2.7, 4.6], [4.05, 0], [5.4, 6]]],
  Y: [4, [[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
  Z: [3.8, [[0, 6], [3.8, 6], [0, 0], [3.8, 0]]],
  'Ą': [4, [[0, 0], [2, 6], [4, 0]], [[0.75, 2.1], [3.25, 2.1]], [[4, 0], [3.5, -0.8], [4.1, -1.2]]],
  'Ś': [4, [[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.2], [3, 2.8], [4, 2], [4, 1], [3, 0], [1, 0], [0, 1]], [[1.8, 6.9], [2.6, 7.9]]],
  ' ': [1.6],
  0: [3.8, [[1, 6], [2.8, 6], [3.8, 5], [3.8, 1], [2.8, 0], [1, 0], [0, 1], [0, 5], [1, 6]]],
  2: [3.8, [[0, 5], [1, 6], [2.8, 6], [3.8, 5], [3.8, 3.9], [0, 0], [3.8, 0]]],
  '.': [0.3, [[0.15, 0], [0.15, 0.35]]],
  ',': [0.5, [[0.4, 0.4], [0.1, -0.9]]],
  '-': [2.4, [[0, 3], [2.4, 3]]],
  '’': [0.6, [[0.5, 6.2], [0.1, 4.7]]],
  '?': [3.6, [[0, 4.8], [0.9, 6], [2.7, 6], [3.6, 5.1], [3.6, 4.1], [1.8, 2.9], [1.8, 1.8]], [[1.8, 0.2], [1.8, 0.4]]],
};
const LUECKE = 1.7; // zwischen zwei Buchstaben

/** Breite einer Zeile in Metern bei der Schrifthöhe h. */
export const zeilenbreite = (text, h) => ([...text].reduce((a, c) => a + GLYPHEN[c][0] + LUECKE, 0) - LUECKE) * (h / 6);

/**
 * Zeile text aus Leuchtröhren, mittig um x, Unterkante y, vor der Ebene z, h hoch; fern nur ein Balken je Buchstabe.
 * teil: ein anderer Eimer, dann ist sie gemalt und leuchtet nicht (b.F); dick: halbe Strichbreite, im Verhältnis zu h.
 */
export function leuchtschrift(b, text, x, y, z, h, col = LICHT.warm, { teil = b.L, dick = 0.075 } = {}) {
  const k = h / 6;
  const d = h * dick;
  let x0 = x - zeilenbreite(text, h) / 2;
  for (const c of text) {
    const [w, ...zuege] = GLYPHEN[c];
    if (b.lod > 0 && zuege.length) teil.rect(x0 + (w * k) / 2, y + h * 0.2, z, Math.max(w * k * 0.7, d * 2), h * 0.6, col, { flat: true, k: 0.75 });
    else {
      for (const zug of zuege) {
        for (let i = 0; i + 1 < zug.length; i++) {
          const [ax, ay, bx, by] = [...zug[i], ...zug[i + 1]].map((v) => v * k);
          const l = Math.hypot(bx - ax, by - ay);
          // ein Stück über die Ecke hinaus, damit am Knick keine Lücke bleibt
          const [ux, uy] = [((bx - ax) / l) * d, ((by - ay) / l) * d];
          const P = [[ax - ux * 0.7, ay - uy * 0.7], [bx + ux * 0.7, by + uy * 0.7]];
          teil.quad([x0 + P[0][0] + uy, y + P[0][1] - ux, z], [x0 + P[1][0] + uy, y + P[1][1] - ux, z], [x0 + P[1][0] - uy, y + P[1][1] + ux, z], [x0 + P[0][0] - uy, y + P[0][1] + ux, z], col, { flat: true });
        }
      }
    }
    x0 += (w + LUECKE) * k;
  }
}
