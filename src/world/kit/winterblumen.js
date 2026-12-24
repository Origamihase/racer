// Pflanzungen am Straßenrand und an den Häusern. Für den kalten Ort entsteht ein eigener Baustein.
// Blattform, Lage und Größe stammen aus der Sommerfassung, ohne zusätzliche Würfe.

const CHRISTROSE = 0xfffcf1;
const BEERE = 0xc32232;

/** Im Winter sitzen zwischen den weißen Christrosen kleinere rote Beeren. Aus der Ferne nur die hellen Blüten. */
export function pflanze(teil, p, n, r, col, dreh, i, stufe) {
  const b = teil.bau;
  b.bepflanzt = true;
  if (!b.winter) return teil.bluete(p, n, r, col, dreh, stufe);
  if (i === 0 || i % 2 === 1) return teil.bluete(p, n, r * 0.88, CHRISTROSE, dreh, stufe);
  if (b.lod) return;
  const [x, y, z] = p;
  teil.ball(x, stufe === 1 ? y - 0.06 : y, z, r * 0.43, BEERE, stufe === 1 ? { ws: 4, hs: 2 } : { ws: 5, hs: 3 });
}
