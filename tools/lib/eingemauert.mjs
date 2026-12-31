// Scheiben, die in der eigenen Wand stecken: Fenster, Türen und Zifferblätter liegen ein paar Zentimeter vor der Mauer. Rechnet ein Bauwerk seine
// Wand anders aus als seine Fenster (Bauch einer Mühle, geneigte Bordwand, Achteck um eine halbe Seite verdreht), liegen sie dahinter, und im Spiel
// fehlen sie. Flimmern kann da nichts, und im Bild fällt eine kahle Wand nicht auf. Hier wird ohne Bild gerechnet.
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const Z = 2; // Rasterweite in Metern
const schluessel = (i, j, k) => (i + 4096) * 67108864 + (j + 4096) * 8192 + (k + 4096);
// Stellen je Dreieck. Sind die ersten vier frei, steckt das Dreieck in keiner Wand, und der Rest kann entfallen
const STELLEN = [[1 / 3, 1 / 3], [0.08, 0.08], [0.84, 0.08], [0.08, 0.84], [0.3, 0.1], [0.55, 0.1], [0.1, 0.3], [0.1, 0.55], [0.55, 0.3], [0.3, 0.55], [0.45, 0.45], [0.2, 0.2]];

function dreiecke(geos) {
  const out = [];
  for (const [art, geo] of Object.entries(geos)) {
    const P = geo?.attributes?.position?.array;
    if (!P) continue;
    const I = geo.index?.array;
    const zahl = I ? I.length : P.length / 3;
    for (let t = 0; t + 2 < zahl; t += 3) {
      const p = [0, 1, 2].map((j) => { const v = 3 * (I ? I[t + j] : t + j); return [P[v], P[v + 1], P[v + 2]]; });
      const u = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
      const w = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n);
      if (l > 1e-7) out.push({ p, u, w, n: n.map((q) => q / l), a: l / 2, glanz: art === 'gloss' || art === 'light', art });
    }
  }
  return out;
}

/**
 * Alle Scheiben (zusammenhängende Flächen aus G oder L) ab `ab` m² und `schmal` m Breite und Höhe, vor denen höchstens `tiefe` Meter weiter eine Wand steht, die in dieselbe Richtung
 * schaut: { a (m²), m (Mitte), breite, hoehe, tief (m), zu (Anteil, den Wände verdecken), schief (Anteil, den Wände in einem anderen Winkel verdecken
 * und hinter dem keine Mauer liegt: So sieht ein Fenster aus, das an der Ecke eines Achtecks oder in einem Rundturm steckt. Eine Säule vor einem
 * Fenster verdeckt es auch, aber dahinter ist die Wand, auf der es sitzt) }.
 */
export function verdeckteScheiben(geos, { tiefe = 0.4, ab = 0.15, schmal = 0.3 } = {}) {
  const tris = dreiecke(geos);
  const raster = new Map();
  const gross = [];
  for (const t of tris) {
    // (Wasser ist durchsichtig, und waagerechte Böden verdecken keine Scheibe)
    if (t.glanz || t.art === 'water' || Math.abs(t.n[1]) > 0.95) continue;
    const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => Math.floor(f(t.p[0][k], t.p[1][k], t.p[2][k]) / Z)));
    if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 5000) { gross.push(t); continue; }
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
      const s = schluessel(i, j, k);
      const e = raster.get(s);
      if (e) e.push(t); else raster.set(s, [t]);
    }
  }
  /**
   * Die nächste Wand am Punkt o, die nach n schaut (mindestens Kosinus ab): davor (r = 1) oder dahinter (r = −1).
   * { s (Abstand), d (Kosinus zwischen beiden Richtungen) } oder null.
   */
  const wand = (o, n, r, ab) => {
    let [best, d] = [tiefe, 0];
    const pruefe = (t) => {
      const c = dot(t.n, n);
      if (c < ab) return;
      const q = [t.p[0][0] - o[0], t.p[0][1] - o[1], t.p[0][2] - o[2]];
      const s = (r * dot(q, t.n)) / c;
      if (s < 0.004 || s >= best) return;
      const h = [r * n[0] * s - q[0], r * n[1] * s - q[1], r * n[2] * s - q[2]];
      const [uu, uw, ww, hu, hw] = [dot(t.u, t.u), dot(t.u, t.w), dot(t.w, t.w), dot(h, t.u), dot(h, t.w)];
      const D = uu * ww - uw * uw;
      const [x, y] = [(ww * hu - uw * hw) / D, (uu * hw - uw * hu) / D];
      if (x < 0 || y < 0 || x + y > 1) return;
      [best, d] = [s, c];
    };
    for (const t of gross) pruefe(t);
    const [lo, hi] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => Math.floor(f(o[k], o[k] + r * n[k] * tiefe) / Z)));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) for (const t of raster.get(schluessel(i, j, k)) ?? []) pruefe(t);
    return d ? { s: best, d } : null;
  };
  // Dreiecke mit gemeinsamen Ecken bilden eine Scheibe, auch über Eck: Von einem Glaskasten in der Wand sieht man vorn genug
  const glas = tris.filter((t) => t.glanz && Math.abs(t.n[1]) < 0.75);
  const wurzel = glas.map((_, i) => i);
  const finde = (i) => { while (wurzel[i] !== i) i = wurzel[i] = wurzel[wurzel[i]]; return i; };
  const ecken = new Map();
  glas.forEach((t, i) => {
    for (const p of t.p) {
      const k = p.map((v) => Math.round(v * 200)).join();
      if (ecken.has(k)) wurzel[finde(i)] = finde(ecken.get(k)); else ecken.set(k, i);
    }
  });
  const scheiben = new Map();
  glas.forEach((t, i) => { const r = finde(i); if (scheiben.has(r)) scheiben.get(r).push(t); else scheiben.set(r, [t]); });
  const out = [];
  for (const g of scheiben.values()) {
    const a = g.reduce((s, t) => s + t.a, 0);
    if (a < ab) continue;
    const [lo, hi] = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    for (const t of g) for (const p of t.p) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
    const [breite, hoehe] = [Math.hypot(hi[0] - lo[0], hi[2] - lo[2]), hi[1] - lo[1]];
    if (breite < schmal || hoehe < schmal) continue; // Balken und Leisten in den Farben des Glases
    let [zu, schief, tief] = [0, 0, 0];
    for (const t of g) {
      const treffer = [];
      for (const [i, [x, y]] of STELLEN.entries()) {
        if (i === 4 && !treffer.length) break;
        const o = [0, 1, 2].map((k) => t.p[0][k] + t.u[k] * x + t.w[k] * y);
        const h = wand(o, t.n, 1, 0.6);
        // mehr als 4° gegen die Scheibe gedreht: keine Sprosse und kein Rahmen
        if (h) treffer.push([h.s, h.d < 0.997 && !wand(o, t.n, -1, 0.98)]);
      }
      const teil = t.a / a / STELLEN.length;
      for (const [s, quer] of treffer) { zu += teil; tief += teil * s; if (quer) schief += teil; }
    }
    if (zu) out.push({ a, m: lo.map((v, k) => (v + hi[k]) / 2), breite, hoehe, tief: tief / zu, zu, schief, n: g[0].n });
  }
  return out.sort((p, q) => q.a - p.a);
}

/**
 * Was man vom Punkt o aus in Richtung d zuerst sieht: { art (Netz: fixed, gloss …), s (Entfernung in m) }, oder null, wenn der Blick bis zum
 * Himmel durchgeht. Rückseiten zeigt das Spiel nicht, sie halten den Blick also nicht auf.
 */
export function blick(geos, o, d) {
  const l = Math.hypot(...d);
  const r = d.map((v) => v / l);
  let naechste = null;
  for (const t of dreiecke(geos)) {
    const c = -dot(t.n, r);
    if (c < 1e-6) continue;
    const q = [0, 1, 2].map((k) => o[k] - t.p[0][k]);
    const s = dot(q, t.n) / c;
    if (s < 0 || s >= (naechste?.s ?? Infinity)) continue;
    const h = [0, 1, 2].map((k) => q[k] + r[k] * s);
    const [uu, uw, ww, hu, hw] = [dot(t.u, t.u), dot(t.u, t.w), dot(t.w, t.w), dot(h, t.u), dot(h, t.w)];
    const D = uu * ww - uw * uw;
    const [x, y] = [(ww * hu - uw * hw) / D, (uu * hw - uw * hu) / D];
    if (x >= -1e-6 && y >= -1e-6 && x + y <= 1 + 1e-6) naechste = { art: t.art, s };
  }
  return naechste;
}

/** Höhen, in denen ein Bauwerk gar nichts hat: { von (m), hoehe (m) } ab `ab` Metern. Was darüber kommt, schwebt. */
export function hoehenluecken(geos, ab = 0.05) {
  const stufen = dreiecke(geos).map((t) => [Math.min(t.p[0][1], t.p[1][1], t.p[2][1]), Math.max(t.p[0][1], t.p[1][1], t.p[2][1])]).sort((p, q) => p[0] - q[0]);
  const out = [];
  let oben = stufen[0]?.[1];
  for (const [von, bis] of stufen) {
    if (von - oben > ab) out.push({ von: oben, hoehe: von - oben });
    oben = Math.max(oben, bis);
  }
  return out;
}
