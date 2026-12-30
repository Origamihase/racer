// Gemeinsame Bauteile der Miniaturen. Alle Höhen sind Meter über dem Platz, +z weist zum Wagen.
import { PAL } from './citycore.js';
import { placeFigure } from './brunnenfiguren.js';
import { TAU, STONE, JET, SURF, basin, bowl, fountainJet, statueRecol } from './brunnen-formen.js';

export function kreis(n, r, fn, phase = 0) {
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n + phase;
    fn(Math.sin(a) * r, Math.cos(a) * r, a, i);
  }
}

// Wasserfläche und Rand teilen sich die Kontur. Nach vorn zeigt bei Vielecken eine Seite.
export function becken(b, r, wy, n = 0, sz = 1, z = 0) {
  const seg = n || (b.lod ? 20 : 48);
  const a0 = n ? Math.PI / n : 0;
  const rw = basin(b, 0, 0.09, z, r, wy + 0.02, { n, sz, t: 0.21, depth: Math.min(wy - 0.04, 0.39), seg });
  b.W.pool(0, wy, z, rw, SURF, { sz, seg, a0, hit: r * 0.61, rings: 0.85 });
}

// (b.strahl: kräftigerer Auslauf an diesem Ort, brunnen-anfahrt.js)
export function bogen(b, p, v, wy, dicke = 0.035) {
  const r = dicke * (b.strahl ?? 1);
  const hit = b.W.jet(p, v, wy, r, JET, { n: b.lod ? 5 : 12, seg: b.lod ? 3 : 6, ph: p[0] * 2 + p[2] });
  if (!b.lod) b.W.splash(hit[0], wy + 0.012, hit[2], 0.03, 0.24, SURF, { T: 1.1, ph: p[0] });
}

// Kleine aufgesetzte Düse für schräge Bögen. Bei geringem Druck tropft das Wasser noch über den Rand.
export function bogenduese(b, x, z, wy, v) {
  b.F.cyl(x, wy - 0.04, z, 0.068, 0.047, 0.23, PAL.steel, { seg: 8 });
  bogen(b, [x, wy + 0.2, z], v, wy);
}

export function duese(b, x, z, wy, h, rnd, dicke = 0.05) {
  b.F.cyl(x, wy - 0.07, z, dicke * 1.6, dicke, 0.27, PAL.steel, { seg: 10 });
  fountainJet(b, x, wy + 0.2, z, h, wy, rnd, { r: dicke, drops: b.lod ? 4 : Math.min(42, Math.round(7 + h * 2)), spread: Math.min(0.82, h * 0.09) });
}

export function figur(b, id, x, y, z, a, h, mat = 'dunkel') {
  const recol = b.recol;
  b.recol = statueRecol(mat, STONE, PAL.red);
  placeFigure(b, id, x, y, z, a, h);
  b.recol = recol;
}

export function sockel(b, x, z, h, r, seg = 16) {
  b.F.lathe(x, 0, z, [[r, 0.1], [r, h * 0.38], [r * 0.82, h * 0.46], [r * 0.66, h - 0.17], [r, h - 0.09], [r, h]], STONE, { seg, facet: seg <= 8, ks: [0.72, 0.83, 0.95, 1, 0.9, 1.05] });
}

/** Schale mit n Überläufen; frei(i) false: hier fällt keiner (Treppe oder Figur darunter). */
export function schale(b, y, r, unten, n, col = STONE, frei = () => true) {
  const [wy, rw] = bowl(b, 0, y, 0, r, { col });
  b.W.pool(0, wy, 0, rw, SURF, { hit: r * 0.65, seg: 32 });
  kreis(n, r * 0.99, (x, z, a, i) => {
    if (frei(i)) bogen(b, [x, y + r * 0.36, z], [0.41 * Math.sin(a), 0.11, 0.41 * Math.cos(a)], unten, 0.027);
  });
  return wy;
}
