// Bündige Flächen: zwei Dreiecke in derselben Ebene, die sich überdecken und verschiedene Farben haben. Welches vorn liegt, entscheidet dort die
// Rundung, und die ändert sich mit jedem Meter der Fahrt: Es flimmert. Anders als blick() aus ebenen.mjs rechnet das hier ohne Bildpunkte, also
// auch für schmale Streifen und kleine Ecken.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Farbe des Dreiecks t am Punkt q, in sRGB. */
function farbe(t, q) {
  const [u, v, w] = [sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]), sub(q, t.p[0])];
  const [a, b, c, d, e] = [dot(u, u), dot(u, v), dot(v, v), dot(w, u), dot(w, v)];
  const n = a * c - b * b || 1;
  const s = (c * d - b * e) / n;
  const r = (a * e - b * d) / n;
  return [0, 1, 2].map((k) => Math.max(0, t.c[k] * (1 - s - r) + t.c[3 + k] * s + t.c[6 + k] * r) ** 0.4545);
}
/** Gemeinsame Fläche zweier Dreiecke in der Ebene (x, y): { a (Fläche), m (Schwerpunkt) } oder null. */
export function schnitt(A, B) {
  let poly = A;
  const o = (B[1][0] - B[0][0]) * (B[2][1] - B[0][1]) - (B[2][0] - B[0][0]) * (B[1][1] - B[0][1]) > 0 ? 1 : -1;
  for (let i = 0; i < 3 && poly.length; i++) {
    const [p, q] = [B[i], B[(i + 1) % 3]];
    const seite = (e) => o * ((q[0] - p[0]) * (e[1] - p[1]) - (q[1] - p[1]) * (e[0] - p[0]));
    const neu = [];
    for (let k = 0; k < poly.length; k++) {
      const [e, f] = [poly[k], poly[(k + 1) % poly.length]];
      const [se, sf] = [seite(e), seite(f)];
      if (se >= 0) neu.push(e);
      if (se > 0 !== sf > 0 && se !== sf) { const t = se / (se - sf); neu.push([e[0] + (f[0] - e[0]) * t, e[1] + (f[1] - e[1]) * t]); }
    }
    poly = neu;
  }
  let [a, x, y] = [0, 0, 0];
  for (let i = 1; i + 1 < poly.length; i++) {
    const [p, q, r] = [poly[0], poly[i], poly[i + 1]];
    const d = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2;
    a += d; x += (d * (p[0] + q[0] + r[0])) / 3; y += (d * (p[1] + q[1] + r[1])) / 3;
  }
  return a > 1e-9 ? { a, m: [x / a, y / a] } : null;
}
/** Liegt am Punkt q in Blickrichtung r (zum Auge hin) etwas davor? Nur Vorderseiten zählen, wie im Spiel. */
function verdeckt(tris, q, r) {
  for (const t of tris) {
    const nr = dot(t.n, r);
    if (nr <= 1e-6) continue;
    const s = dot(sub(t.p[0], q), t.n) / nr;
    if (s < 0.002) continue;
    const h = [q[0] + r[0] * s, q[1] + r[1] * s, q[2] + r[2] * s];
    if ([0, 1, 2].every((i) => dot(cross(sub(t.p[(i + 1) % 3], t.p[i]), sub(h, t.p[i])), t.n) >= -1e-9)) return true;
  }
  return false;
}
/**
 * Alle Stellen, an denen es flimmern kann: { a (Fläche in m²), m (Punkt), farben, unterschied }. tol: so nah beieinander gelten zwei Ebenen als
 * dieselbe. von: Was näher liegt, zählt nicht (tiefe-test sucht Flächen dicht voreinander, buendig-test die in derselben Ebene). blicke: Richtungen zum Auge; eine Stelle zählt, wenn man sie aus einer davon sieht. ab: kleinster Farbunterschied (sRGB,
 * größter Kanal). stoff: Auch gleich helle Flächen zählen, wenn eine glänzt oder Wasser ist und die andere nicht (g aus flaechen): Im Licht sehen
 * sie verschieden aus.
 */
export function buendig(tris, { von = -1, tol = 0.0004, ab = 0.06, stoff = false, blicke = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0.6, 0.25, 0.76], [-0.6, 0.25, 0.76]] } = {}) {
  const gruppen = new Map();
  for (const t of tris) {
    if (!blicke.some((r) => dot(t.n, r) > 0.1)) continue;
    t.d = dot(t.n, t.p[0]);
    const k = t.n.map((v) => Math.round(v * 200)).join();
    if (!gruppen.has(k)) gruppen.set(k, []);
    gruppen.get(k).push(t);
  }
  const out = [];
  for (const g of gruppen.values()) {
    if (g.length < 2) continue;
    g.sort((a, b) => a.d - b.d);
    const n = g[0].n;
    const u = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [n[1], -n[0], 0]; // senkrecht auf n, sonst schrumpft ein schräges Dach
    const v = cross(n, u);
    for (const t of g) {
      t.q = t.p.map((e) => [dot(e, u), dot(e, v)]);
      t.lo = [0, 1].map((k) => Math.min(t.q[0][k], t.q[1][k], t.q[2][k]));
      t.hi = [0, 1].map((k) => Math.max(t.q[0][k], t.q[1][k], t.q[2][k]));
    }
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length && g[j].d - g[i].d < tol; j++) {
      const [s, t] = [g[i], g[j]];
      if (t.d - s.d < von) continue;
      if (s.lo[0] >= t.hi[0] || t.lo[0] >= s.hi[0] || s.lo[1] >= t.hi[1] || t.lo[1] >= s.hi[1]) continue;
      const x = schnitt(s.q, t.q);
      if (!x || x.a < 1e-4) continue;
      const l = dot(u, u);
      const m = [0, 1, 2].map((k) => (u[k] * x.m[0] + v[k] * x.m[1]) / l + n[k] * t.d); // (auf der vorderen, sonst verdeckte sie die hintere)
      const [f, h] = [farbe(s, m), farbe(t, m)];
      const unterschied = Math.max(...f.map((e, k) => Math.abs(e - h[k])));
      if (unterschied < ab && !(stoff && s.g !== t.g)) continue;
      if (!blicke.some((r) => dot(n, r) > 0.1 && !verdeckt(tris, m, r))) continue;
      out.push({ a: x.a / l, m, n, p: [s.p, t.p], farben: [f, h], unterschied });
    }
  }
  return out.sort((p, q) => q.a - p.a);
}

/** Kante eines Bildpunkts je Meter Entfernung (58° auf 1080 Zeilen, wie im Spiel). */
export const BILDPUNKT = (2 * Math.tan((29 * Math.PI) / 180)) / 1080;
/**
 * Flächen dicht voreinander, die auf ihrer Entfernung (ab … bis Meter) die Plätze tauschen können, weil die Tiefe der Grafikkarte sie dort nicht mehr
 * trennt: { px (Bildpunkte zusammen), groesste, wo }. beginn: Dort fängt das Bild an (camera/bildbeginn.js), blicke: Richtungen zum Auge.
 */
export function tauscht(tris, { ab, bis, beginn, blicke }) {
  let [px, wo, groesste] = [0, '', 0];
  for (const e of buendig(tris, { von: 0.0004, tol: (bis * bis) / (beginn * 2 ** 24), blicke })) {
    const d = Math.abs([0, 1, 2].reduce((s, k) => s + (e.p[1][0][k] - e.p[0][0][k]) * e.n[k], 0));
    let [n, weit] = [0, 0];
    for (const r of blicke) {
      const c = r.reduce((s, v, k) => s + v * e.n[k], 0); // schräg gesehen ist die Fläche schmaler und der Abstand in der Tiefe größer
      if (c < 0.1) continue;
      const w = Math.max(ab, Math.sqrt((d / c) * beginn * 2 ** 24)); // ab hier können sie die Plätze tauschen
      const m = (e.a * c) / (w * BILDPUNKT) ** 2;
      if (w < bis && m > n) [n, weit] = [m, w];
    }
    if (n < 1.5) continue; // (kleiner als zwei Bildpunkte sieht es niemand)
    px += n;
    if (n > groesste) [groesste, wo] = [n, `${e.m.map((v) => v.toFixed(2)).join('/')}, ${(d * 1000).toFixed(0)} mm voreinander, ab ${weit.toFixed(0)} m`];
  }
  return { px, wo, groesste };
}
