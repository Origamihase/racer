// Bauteile ohne Grafikkarte aus der Sicht der Straße prüfen (Code-Audit 11, Runde 59): Flächen, die flimmern, Flächen,
// deren Rückseite man sieht, und Teile, die in der Luft hängen. Gebraucht in ortsbau-, modellstadt- und modellbahn-test.
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Dreiecke eines Bauteils { fixed, gloss, … } (Geometrien ohne Index): p Ecken, c Farben (sRGB), n Normale, g glänzend. */
export function flaechen(teile) {
  const out = [];
  for (const [name, geo] of Object.entries(teile)) {
    if (!geo?.attributes) continue;
    const P = geo.attributes.position.array;
    const C = geo.attributes.color.array;
    for (let i = 0; i < P.length; i += 9) {
      const p = [0, 3, 6].map((k) => [P[i + k], P[i + k + 1], P[i + k + 2]]);
      const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      const l = Math.hypot(...n);
      if (l > 1e-9) out.push({ p, n: n.map((v) => v / l), c: C.subarray(i, i + 9), g: name === 'gloss' || name === 'light' ? 1 : name === 'water' ? 2 : 0 });
    }
  }
  return out;
}

/** Flächen eines gesetzten Stücks { x, y, z, ry } in den Koordinaten des Orts (gedreht wie im Ortsplan). */
export function gesetzt(tris, { x = 0, y = 0, z = 0, ry = 0 }) {
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  const dreh = ([a, b, e]) => [a * c + e * s, b, -a * s + e * c];
  return tris.map((t) => ({ ...t, p: t.p.map((q) => dreh(q).map((v, k) => v + [x, y, z][k])), n: dreh(t.n) }));
}

/** Farbe des Dreiecks t im Punkt q (zwischen den drei Ecken gemittelt, in sRGB). */
function farbe(t, q) {
  const [u, v, w] = [sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]), sub(q, t.p[0])];
  const [a, b, c, d, e] = [dot(u, u), dot(u, v), dot(v, v), dot(w, u), dot(w, v)];
  const n = a * c - b * b || 1;
  const s = Math.min(1, Math.max(0, (c * d - b * e) / n));
  const r = Math.min(1, Math.max(0, (a * e - b * d) / n));
  return [0, 1, 2].map((k) => Math.max(0, t.c[k] * (1 - s - r) + t.c[3 + k] * s + t.c[6 + k] * r) ** 0.4545);
}

/**
 * Ein Blick vom Auge o auf das Ziel, w × w Bildpunkte: { flaeche, flimmert, liegend, hohl, wo } in Bildpunkten eines Bildschirms mit
 * 1080 Zeilen und 60 Grad. flimmert: Die beiden vordersten Flächen liegen in derselben Ebene (bis 0,3 mm) und haben
 * verschiedene Farben; liegend: davon auf waagerechten Flächen (Sockel, Stufen, Schwellen). hohl: Vorn liegt eine
 * Rückseite (die das Spiel nicht zeichnet) und die nächste gezeichnete Fläche mehr als 5 cm dahinter.
 */
export function blick(tris, o, ziel, fov, w) {
  const f = sub(ziel, o);
  const fl = Math.hypot(...f);
  const fw = f.map((v) => v / fl);
  const rl = Math.hypot(fw[0], fw[2]);
  const r = [-fw[2] / rl, 0, fw[0] / rl];
  const up = cross(r, fw);
  const S = w / 2 / Math.tan((fov * Math.PI) / 360);
  const [vorn, zweit, rueck] = [0, 1, 2].map(() => new Float64Array(w * w));
  const [wer, wer2] = [0, 1].map(() => new Int32Array(w * w).fill(-1));
  const NAH = 0.1;
  for (const [nr, t] of tris.entries()) {
    let poly = t.p.map((q) => {
      const d = sub(q, o);
      return [dot(d, r), dot(d, up), dot(d, fw)];
    });
    if (poly.some((q) => q[2] < NAH)) {
      poly = poly.flatMap((a, i) => {
        const b = poly[(i + 1) % 3];
        const k = (NAH - a[2]) / (b[2] - a[2]);
        const s = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NAH];
        return [...(a[2] >= NAH ? [a] : []), ...(a[2] >= NAH !== b[2] >= NAH ? [s] : [])];
      });
    }
    const V = poly.map((q) => [w / 2 + (S * q[0]) / q[2], w / 2 - (S * q[1]) / q[2], 1 / q[2]]);
    for (let i = 1; i + 1 < V.length; i++) {
      const [a, b, c] = [V[0], V[i], V[i + 1]];
      const A = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(A) < 1e-9) continue;
      const x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const y1 = Math.min(w - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= y1; y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= x1; x++) {
        const g = ((b[0] - x - 0.5) * (c[1] - y - 0.5) - (c[0] - x - 0.5) * (b[1] - y - 0.5)) / A;
        const h = ((c[0] - x - 0.5) * (a[1] - y - 0.5) - (a[0] - x - 0.5) * (c[1] - y - 0.5)) / A;
        if (g < 0 || h < 0 || g + h > 1) continue;
        const z = g * a[2] + h * b[2] + (1 - g - h) * c[2];
        const k = y * w + x;
        if (A > 0) rueck[k] = Math.max(rueck[k], z);
        else if (z > vorn[k]) {
          zweit[k] = vorn[k];
          wer2[k] = wer[k];
          vorn[k] = z;
          wer[k] = nr;
        } else if (z > zweit[k]) {
          zweit[k] = z;
          wer2[k] = nr;
        }
      }
    }
  }
  const out = { flimmert: 0, liegend: 0, hohl: 0, flaeche: 0, wo: '' };
  const gross = (540 / Math.tan(Math.PI / 6) / S) ** 2;
  for (let k = 0; k < w * w; k++) {
    const dx = ((k % w) + 0.5 - w / 2) / S;
    const dy = (w / 2 - Math.floor(k / w) - 0.5) / S;
    const d = [0, 1, 2].map((j) => fw[j] + dx * r[j] + dy * up[j]);
    const boden = d[1] < 0 ? -d[1] / o[1] : 0;
    if (Math.max(vorn[k], rueck[k]) > boden) out.flaeche += gross;
    if (rueck[k] > boden && 1 / Math.max(vorn[k], boden, 1e-9) - 1 / rueck[k] > 0.05) out.hohl += gross;
    if (wer2[k] < 0 || vorn[k] <= boden || rueck[k] > vorn[k]) continue;
    const [a, b] = [tris[wer[k]], tris[wer2[k]]];
    if (a.g !== b.g || dot(a.n, b.n) < 0.9995) continue;
    const q = o.map((v, j) => v + d[j] / vorn[k]);
    if (Math.abs(dot(b.n, sub(q, b.p[0]))) > 0.0003) continue;
    const [fa, fb] = [farbe(a, q), farbe(b, q)];
    if (Math.max(...fa.map((v, j) => Math.abs(v - fb[j]))) < 0.06) continue;
    out.flimmert += gross;
    if (a.n[1] > 0.9) out.liegend += gross;
    out.wo = q.map((v) => v.toFixed(1)).join(' / ');
  }
  return out;
}

/**
 * Größtes Teil, das weder den Boden (bis 30 cm) noch über Nachbarn ein Teil am Boden berührt: { gross (m), wo }.
 * Jede Fläche füllt Zellen der Kante z; Lücken unter etwa anderthalb Zellen findet das nicht.
 */
export function schwebt(tris, z) {
  const lo = [0, 1, 2].map((k) => tris.reduce((m, t) => Math.min(m, t.p[0][k], t.p[1][k], t.p[2][k]), 1e9));
  const hi = [0, 1, 2].map((k) => tris.reduce((m, t) => Math.max(m, t.p[0][k], t.p[1][k], t.p[2][k]), -1e9));
  const [nx, ny, nz] = lo.map((v, k) => Math.ceil((hi[k] - v) / z) + 5);
  const feld = new Uint8Array(nx * ny * nz);
  const voll = [];
  for (const { p: [a, b, c] } of tris) {
    // Raster über der kürzesten Kante (u) und einer langen (v): schmale Streifen brauchen so nur wenige Punkte
    const [d, u, v] = [[a, b, c], [b, c, a], [c, a, b]].map(([e, f, g]) => [e, sub(f, e), sub(g, e)]).sort((e, f) => dot(e[1], e[1]) - dot(f[1], f[1]))[0];
    const n = Math.max(1, Math.ceil(Math.hypot(...u) / (z * 0.8)));
    for (let i = 0; i <= n; i++) {
      const m = Math.max(1, Math.ceil((Math.hypot(...v) * (n - i)) / n / (z * 0.8)));
      for (let j = 0; j <= m; j++) {
        const [s, t] = [i / n, ((n - i) / n) * (j / m)];
        const x = Math.floor((d[0] + u[0] * s + v[0] * t - lo[0]) / z) + 2;
        const y = Math.floor((d[1] + u[1] * s + v[1] * t - lo[1]) / z) + 2;
        const w = Math.floor((d[2] + u[2] * s + v[2] * t - lo[2]) / z) + 2;
        const id = (y * nz + w) * nx + x;
        if (!feld[id]) voll.push(id);
        feld[id] = 1;
      }
    }
  }
  const nachbarn = [];
  for (let y = -1; y <= 1; y++) for (let w = -1; w <= 1; w++) for (let x = -1; x <= 1; x++) if (x || y || w) nachbarn.push((y * nz + w) * nx + x);
  const flut = (stapel) => {
    const teil = [];
    for (const id of stapel) feld[id] = 2;
    while (stapel.length) {
      const id = stapel.pop();
      teil.push(id);
      for (const d of nachbarn) if (feld[id + d] === 1) {
        feld[id + d] = 2;
        stapel.push(id + d);
      }
    }
    return teil;
  };
  const ort = (id) => [id % nx, Math.floor(id / nx / nz), Math.floor(id / nx) % nz];
  flut(voll.filter((id) => (ort(id)[1] - 1) * z + lo[1] < 0.3));
  const out = { gross: 0, wo: '' };
  for (const id of voll) {
    if (feld[id] !== 1) continue;
    const teil = flut([id]).map(ort);
    const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => teil.reduce((m, q) => f(m, q[k]), teil[0][k])));
    const g = Math.max(...sub(max, min)) * z;
    if (g > out.gross) Object.assign(out, { gross: g, wo: min.map((v, k) => (((v + max[k]) / 2 - 2) * z + lo[k]).toFixed(1)).join(' / ') });
  }
  return out;
}
