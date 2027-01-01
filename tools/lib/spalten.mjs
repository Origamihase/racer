// Spalten: Wo sieht man vom Fahrersitz aus durch ein Haus oder ein Wahrzeichen hindurch in den Himmel?
//
// Das Spiel zeichnet nur Vorderseiten. Steht eine Dachkante, ein Gesims oder ein Türmchen über seine Mauer hinaus und hat keine
// Unterseite, bleibt von der Straße aus zwischen Mauer und Kante ein heller Streifen, und die Kante schwebt. durchsicht.mjs
// sucht große Löcher rundum (ab 0,4 % der Fläche). Ein Spalt von 20 cm über die ganze Länge eines Hauses fällt dort nicht auf,
// im Bild aber schon: So schwebte bis zum 31.12.2026 die Dachkante aller Stadthäuser mit Flachdach (Code-Audit 11, Runde 84).
//
// Gemessen wird ohne Grafikkarte: Je Bildpunkt liegen die vorderste Vorderseite und die vorderste Rückseite fest. Liegt die
// Rückseite davor und kommt dahinter mehr als sechs Meter lang nichts, schaut man hindurch. Zusammenhängende Bildpunkte sind ein
// Fleck. Grenzt er zum größeren Teil an den Himmel, ist er nur der Rand des Umrisses und zählt nicht.

const PIX = ((75 / 1920) * Math.PI) / 180; // ein Bildpunkt in der Mitte eines Full-HD-Bilds (rad)
const WEIT = 6; // m: So viel Luft hinter der Rückseite gilt als Himmel
const RAND = 0.3; // so viel vom Rand eines Flecks darf Himmel sein
const RAD = Math.PI / 180;

/** Ecken aller Flächen t.p (ebenen.mjs flaechen) hintereinander. */
export const flach = (tris) => {
  const E = new Float64Array(tris.length * 9);
  for (let i = 0; i < tris.length; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) E[i * 9 + k * 3 + j] = tris[i].p[k][j];
  return E;
};

/** Ein Blick vom Auge o auf das Ziel, w × w Bildpunkte: die Flecken [{ px, wo }]. puffer: { vorn, rueck, loch } je w · w, rand: so viel vom Rand darf Himmel sein. */
function schau(E, o, ziel, fov, w, { vorn, rueck, loch }, rand = RAND) {
  const f = [0, 1, 2].map((k) => ziel[k] - o[k]);
  const fl = Math.hypot(...f);
  const fw = f.map((v) => v / fl);
  const rl = Math.hypot(fw[0], fw[2]) || 1;
  const [rx, rz] = [-fw[2] / rl, fw[0] / rl];
  const up = [-rz * fw[1], rz * fw[0] - rx * fw[2], rx * fw[1]];
  const S = w / 2 / Math.tan((fov * RAD) / 2);
  vorn.fill(0);
  rueck.fill(0);
  loch.fill(0);
  const X = [0, 0, 0];
  const Y = [0, 0, 0];
  const Z = [0, 0, 0];
  for (let t = 0; t < E.length; t += 9) {
    let gut = true;
    for (let k = 0; k < 3 && gut; k++) {
      const [x, y, z] = [E[t + 3 * k] - o[0], E[t + 3 * k + 1] - o[1], E[t + 3 * k + 2] - o[2]];
      const tief = x * fw[0] + y * fw[1] + z * fw[2];
      gut = tief >= 0.1;
      X[k] = w / 2 + (S * (x * rx + z * rz)) / tief;
      Y[k] = w / 2 - (S * (x * up[0] + y * up[1] + z * up[2])) / tief;
      Z[k] = 1 / tief;
    }
    if (!gut) continue;
    const A = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
    if (Math.abs(A) < 1e-9) continue;
    // Bildpunkte zählen mit ihrer Mitte
    const x0 = Math.max(0, Math.ceil(Math.min(X[0], X[1], X[2]) - 0.5));
    const x1 = Math.min(w - 1, Math.floor(Math.max(X[0], X[1], X[2]) - 0.5));
    const y0 = Math.max(0, Math.ceil(Math.min(Y[0], Y[1], Y[2]) - 0.5));
    const y1 = Math.min(w - 1, Math.floor(Math.max(Y[0], Y[1], Y[2]) - 0.5));
    if (x0 > x1 || y0 > y1) continue;
    const bild = A > 0 ? rueck : vorn;
    // Anteile g und h der ersten beiden Ecken wachsen je Bildpunkt gleichmäßig
    const [gx, gy] = [(Y[1] - Y[2]) / A, (X[2] - X[1]) / A];
    const [hx, hy] = [(Y[2] - Y[0]) / A, (X[0] - X[2]) / A];
    for (let y = y0; y <= y1; y++) {
      let g = (x0 + 0.5 - X[2]) * gx + (y + 0.5 - Y[2]) * gy;
      let h = (x0 + 0.5 - X[2]) * hx + (y + 0.5 - Y[2]) * hy;
      for (let x = x0, k = y * w + x0; x <= x1; x++, k++, g += gx, h += hx) {
        if (g < 0 || h < 0 || g + h > 1) continue;
        const z = g * Z[0] + h * Z[1] + (1 - g - h) * Z[2];
        if (z > bild[k]) bild[k] = z;
      }
    }
  }
  const strahl = (k) => {
    const [dx, dy] = [((k % w) + 0.5 - w / 2) / S, (w / 2 - Math.floor(k / w) - 0.5) / S];
    return [fw[0] + dx * rx + dy * up[0], fw[1] + dy * up[1], fw[2] + dx * rz + dy * up[2]];
  };
  /** Kehrwert der Tiefe, in der der Boden liegt, 0: keiner. */
  const boden = (k) => Math.max(0, -strahl(k)[1] / o[1]);
  for (let k = 0; k < w * w; k++) {
    if (!rueck[k]) continue;
    const hinten = Math.max(vorn[k], boden(k));
    if (rueck[k] > hinten && (hinten > 0 ? 1 / hinten : 1e6) - 1 / rueck[k] > WEIT) loch[k] = 1;
  }
  const flecken = [];
  for (let k = 0; k < w * w; k++) {
    if (loch[k] !== 1) continue;
    const teil = [k];
    loch[k] = 2;
    let [fest, frei, flaeche, sx, sy] = [0, 0, 0, 0, 0];
    for (let i = 0; i < teil.length; i++) {
      const q = teil[i];
      const [x, y] = [q % w, Math.floor(q / w)];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= w) continue;
        const m = q + dy * w + dx;
        if (loch[m] === 1) {
          loch[m] = 2;
          teil.push(m);
        } else if (!loch[m] && (!dx || !dy)) {
          if (vorn[m] || rueck[m] || boden(m)) fest++;
          else frei++;
        }
      }
      flaeche += 1 / (rueck[q] * S) ** 2;
      sx += x;
      sy += y;
    }
    if (frei > rand * (fest + frei)) continue;
    sx /= teil.length;
    sy /= teil.length;
    const weit = (q) => ((q % w) - sx) ** 2 + (Math.floor(q / w) - sy) ** 2;
    const m = teil.reduce((a, q) => (weit(q) < weit(a) ? q : a));
    const d = strahl(m).map((v) => v / rueck[m]);
    flecken.push({ px: flaeche / (Math.hypot(...d) * PIX) ** 2, wo: d.map((v, j) => +(v + o[j]).toFixed(2)) });
  }
  return flecken;
}

/**
 * Die Spalten in tris (ebenen.mjs flaechen), der größte zuerst: [{ px, wo, grad, auge }]. px: Bildpunkte eines Full-HD-Bilds,
 * wo: Mitte (m), auge: von dort gesehen. Das Auge steht auf hoch Metern so weit vor dem Stück wie auf der Straße davor, in den Richtungen winkel (Grad,
 * 0: genau davor, positiv: von rechts). w: Bildpunkte je Seite. Mit 500 zählt ein Spalt ab etwa 10 cm.
 */
export function spalten(tris, { winkel = [-30, 10, 45], hoch = 1.4, w = 500, puffer = { vorn: new Float32Array(w * w), rueck: new Float32Array(w * w), loch: new Uint8Array(w * w) } } = {}) {
  if (!tris.length) return [];
  const E = flach(tris);
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < E.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], E[i]);
    hi[i % 3] = Math.max(hi[i % 3], E[i]);
  }
  const [mx, my, mz] = lo.map((v, k) => (v + hi[k]) / 2);
  const weit = Math.max(20, (hi[0] - lo[0]) * 0.7, (hi[1] - lo[1]) * 0.85);
  const out = [];
  for (const grad of winkel) {
    // (von hinten zählt die Rückseite: Sonst stünde das Auge bei einem tiefen Hof mitten im Haus)
    const seite = Math.cos(grad * RAD) < 0 ? Math.min(mz, lo[2] + 6) : Math.max(mz, hi[2] - 6);
    const o = [mx + Math.sin(grad * RAD) * weit, hoch, seite + Math.cos(grad * RAD) * weit];
    const ziel = [mx, Math.max(2, my * 0.9), mz];
    // so weit auf, dass das ganze Stück ins Bild passt
    const f = [0, 1, 2].map((k) => ziel[k] - o[k]);
    let eng = 1;
    for (const x of [lo[0], hi[0]]) for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) {
      const q = [x - o[0], y - o[1], z - o[2]];
      eng = Math.min(eng, (q[0] * f[0] + q[1] * f[1] + q[2] * f[2]) / Math.hypot(...f) / Math.hypot(...q));
    }
    const fov = Math.min(105, (2.04 * Math.acos(Math.max(0.3, eng))) / RAD);
    for (const s of schau(E, o, ziel, fov, w, puffer)) out.push({ ...s, grad, auge: o.map((v) => +v.toFixed(2)) });
  }
  return out.sort((a, b) => b.px - a.px);
}

/**
 * Spalten, die man nur im Vorbeifahren sieht, dicht an der Wand entlang: Dort liegt die Traufe über einem, und zwischen ihr und der Mauer bleibt der
 * Himmel. breit, tief: das Grundstück (m). Das Auge steht an jeder der vier Wände vorn und hinten, je [Meter vor der Ecke, Meter neben der Wand].
 * So schwebte das Mansarddach der roten Scheune 36 cm über ihrer Wand (1.1.2027, Code-Audit 11, R84-A164). Ausgabe wie spalten.
 */
export function streifspalten(tris, [breit, tief], { stellen = [[1, 1.5], [3, 3]], hoch = 1.4, w = 360, puffer = { vorn: new Float32Array(w * w), rueck: new Float32Array(w * w), loch: new Uint8Array(w * w) } } = {}) {
  if (!tris.length) return [];
  const E = flach(tris);
  let oben = 0;
  for (let i = 1; i < E.length; i += 3) oben = Math.max(oben, E[i]);
  const out = [];
  for (const [nx, nz, lang, aus] of [[0, 1, breit, tief / 2], [1, 0, tief, breit / 2], [0, -1, breit, tief / 2], [-1, 0, tief, breit / 2]]) {
    for (const s of [-1, 1]) for (const [vor, neben] of stellen) {
      const punkt = (weg, laengs, y) => [nx * weg - nz * s * laengs, y, nz * weg + nx * s * laengs];
      const o = punkt(aus + neben, lang / 2 + vor, hoch);
      const ziel = punkt(aus * 0.9, lang * 0.05, Math.min(4, oben * 0.5));
      for (const f of schau(E, o, ziel, 75, w, puffer)) out.push({ ...f, auge: o.map((v) => +v.toFixed(2)) });
    }
  }
  return out.sort((a, b) => b.px - a.px);
}

/**
 * Wie spalten, aber von einer bestimmten Stelle aus: E Ecken aus flach, auge und ziel im Maß des Bauwerks. Ein Blick über 70 Grad sucht, ein zweiter durch ein
 * Fernglas misst jeden Fleck genau nach. ab: so viele Bildpunkte zählen, zaehlt(wo): zählt ein Fleck an dieser Stelle (Standard: überall)?
 */
export function fahrspalten(E, auge, ziel, { ab, zaehlt = () => true, w, puffer }) {
  const out = [];
  for (const grob of schau(E, auge, ziel, 70, w, puffer)) {
    if (grob.px < 0.6 * ab || !zaehlt(grob.wo)) continue;
    const genau = schau(E, auge, grob.wo, 4, w, puffer, RAND + 0.1).reduce((a, b) => (b.px > (a?.px ?? 0) ? b : a), null);
    if (genau?.px >= ab) out.push(genau);
  }
  return out;
}
