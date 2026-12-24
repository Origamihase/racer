// Scheint die Sonne durch ein Haus? In der Schattenkarte zeichnen die Häuser des Stadtbaukastens nur ihre Vorderseiten. Wo
// eine Wand, ein Dach oder eine Laibung fehlt, fällt das Licht hindurch, und im Schatten auf der Straße liegen helle Streifen.
// Für tools/grossstadt-test.mjs und tools/vorstadt-test.mjs.

/** Teile einer Geometrie des Stadtbaukastens, aus denen ein Haus besteht. */
export const TEILE = ['tint', 'fixed', 'gloss', 'water', 'light', 'roof'];
/** So viele Dreiecke hat sie. */
export const tris = (g) => TEILE.reduce((n, k) => n + (g?.[k] ? g[k].attributes.position.count / 3 : 0), 0);

/**
 * Wie viele Quadratmeter Licht durch ein Haus fallen, wenn die Sonne in Richtung [x, y, z] scheint, in Feldern von su × sv Metern
 * gezählt: { licht, innen }. licht: Strahlen, die auf keine Fläche von vorn treffen, aber innen auf eine Wand (ein dichtes Haus
 * hat nur die dünnen Kanten von Balkonen und Schildern); innen: die davon, die durch den Körper gehen, info: seine Maße, rand:
 * so weit liegt er hinter ihnen (0,16 m: die gerundeten Hausecken; mehr, wo ringsum Balkone vorstehen).
 */
export function durchschein(g, [x, y, z], [su, sv], { w, d, eaves }, rand = 0.16) {
  const l = Math.hypot(x, z);
  const lang = Math.hypot(x, y, z);
  const [u, v] = [[z / l, 0, -x / l], [(-y * x) / l, l, (-y * z) / l].map((q) => q / lang)];
  const ecken = []; // je Dreieck sechs Zahlen, in Feldern
  for (const k of ['tint', 'fixed', 'roof']) {
    const p = g[k]?.attributes.position.array ?? [];
    for (let i = 0; i < p.length; i += 3) ecken.push((u[0] * p[i] + u[2] * p[i + 2]) / su, (v[0] * p[i] + v[1] * p[i + 1] + v[2] * p[i + 2]) / sv);
  }
  const grenzen = [[Infinity, -Infinity], [Infinity, -Infinity]];
  ecken.forEach((e, i) => {
    const r = grenzen[i % 2];
    if (e < r[0]) r[0] = e;
    if (e > r[1]) r[1] = e;
  });
  const [s0, t0] = grenzen.map(([a]) => Math.floor(a));
  const breit = Math.ceil(grenzen[0][1]) - s0 + 1;
  const raster = new Uint8Array(breit * (Math.ceil(grenzen[1][1]) - t0 + 1)); // 1 von vorn getroffen, 2 von hinten, 3 beides
  for (let i = 0; i < ecken.length; i += 6) {
    const [ax, ay, bx, by, cx, cy] = [ecken[i] - s0, ecken[i + 1] - t0, ecken[i + 2] - s0, ecken[i + 3] - t0, ecken[i + 4] - s0, ecken[i + 5] - t0];
    const f = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(f) < 1e-6) continue;
    const seite = f > 0 ? 2 : 1;
    const [sBis, tBis] = [Math.floor(Math.max(ax, bx, cx)), Math.floor(Math.max(ay, by, cy))];
    for (let t = Math.ceil(Math.min(ay, by, cy)); t <= tBis; t++) for (let s = Math.ceil(Math.min(ax, bx, cx)); s <= sBis; s++) {
      if (((bx - ax) * (t - ay) - (by - ay) * (s - ax)) * f < -1e-9 || ((cx - bx) * (t - by) - (cy - by) * (s - bx)) * f < -1e-9 || ((ax - cx) * (t - cy) - (ay - cy) * (s - cx)) * f < -1e-9) continue;
      raster[t * breit + s] |= seite;
    }
  }
  const koerper = [[-w / 2 + rand, w / 2 - rand, x], [0.2, eaves - 0.03, y], [-d + rand, -rand, z]];
  let licht = 0;
  let innen = 0;
  for (let i = 0; i < raster.length; i++) {
    if (raster[i] !== 2) continue;
    licht++;
    const [p, q] = [((i % breit) + s0) * su, (Math.floor(i / breit) + t0) * sv]; // ein Punkt des Strahls: p · u + q · v
    let [von, bis] = [-Infinity, Infinity];
    koerper.forEach(([lo, hi, r], a) => {
      const o = p * u[a] + q * v[a];
      von = Math.max(von, Math.min((lo - o) / r, (hi - o) / r));
      bis = Math.min(bis, Math.max((lo - o) / r, (hi - o) / r));
    });
    if (bis > von) innen++;
  }
  return { licht: licht * su * sv, innen: innen * su * sv };
}
