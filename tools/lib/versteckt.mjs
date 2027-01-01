// Versteckt: Welche Zeilen des Bauplans zeichnen etwas, das man von nirgends sieht?
//
// Ein Kreuz in der eigenen Turmspitze, Zeiger hinter dem Zifferblatt, ein Pfeil, der in seinen Kasten schaut: Gebaut ist es, zu sehen ist nichts.
// Auf keinem Bild fällt das auf, denn es sieht nichts kaputt aus, es fehlt nur etwas.
// Jedes Dreieck merkt sich, welcher Zeichenaufruf (box, rod, extrude …) es gezeichnet hat und aus welcher Zeile er kam. Von einigen Stellen jedes
// Dreiecks gehen Strahlen in alle Richtungen: Kommt keiner nach draußen, sieht man es von nirgends.

const FORMEN = ['tri', 'mesh', 'quad', 'poly', 'rect', 'disc', 'frust', 'box', 'lathe', 'kuppel', 'cyl', 'ball', 'rod', 'rbox', 'extrude', 'torus', 'sign', 'tafel'];
const WERKZEUG = new Set(['citycore', 'wahrzeichen-formen', 'versteckt']); // (ihre Zeilen sagen nicht, welches Teil es ist)
const FAECHER = ['T', 'F', 'G', 'W', 'L', 'R'];
const NAMEN = { T: 'tint', F: 'fixed', G: 'gloss', W: 'water', L: 'light', R: 'roof' };

/** Die Zeile, aus der gezeichnet wird, und die zwei, die sie aufrufen. */
function woher() {
  const [alt, grenze] = [Error.prepareStackTrace, Error.stackTraceLimit];
  Error.stackTraceLimit = 30;
  Error.prepareStackTrace = (_, rahmen) => rahmen.map((r) => [String(r.getFileName() ?? '').split('/').pop().replace(/\.m?js$/, ''), r.getLineNumber()]);
  const rahmen = new Error().stack;
  [Error.prepareStackTrace, Error.stackTraceLimit] = [alt, grenze];
  return rahmen.filter(([datei]) => datei && !WERKZEUG.has(datei)).slice(0, 3).map((r) => r.join(':')).join(' < ');
}

/** Von jetzt an merkt sich jeder Baustein, wer seine Dreiecke gezeichnet hat: geo.userData.aufrufe (je Dreieck die Zeile) und geo.userData.rufe (je Aufruf eine Nummer). */
export function merken(Bau) {
  const teil = Object.getPrototypeOf(new Bau({ lod: 0 }).F);
  let tiefe = 0;
  let nr = 0;
  for (const form of FORMEN) {
    const zeichne = teil[form];
    teil[form] = function (...o) {
      const von = this.ecken;
      tiefe++;
      try {
        return zeichne.apply(this, o);
      } finally {
        if (!--tiefe && this.ecken > von) (this.aufrufe ??= []).push({ von: von / 3, bis: this.ecken / 3, wer: woher(), nr: ++nr });
      }
    };
  }
  const { done } = Bau.prototype;
  Bau.prototype.done = function (...o) {
    const geos = done.apply(this, o);
    for (const f of FAECHER) if (geos[NAMEN[f]]?.attributes) Object.assign(geos[NAMEN[f]].userData, { aufrufe: reihenfolge(this[f], 'wer', ''), rufe: reihenfolge(this[f], 'nr', 0) });
    return geos;
  };
}

/** Je Dreieck die Zeile oder die Nummer seines Aufrufs (was), sonst leer. Kleinteile ohne Schatten stehen am Ende des Netzes (kleinZuletzt in citycore.js). */
function reihenfolge({ ecken, klein = [], aufrufe = [] }, was, leer) {
  const wer = new Array(ecken / 3).fill(leer);
  for (const a of aufrufe) wer.fill(a[was], a.von, a.bis);
  const stuecke = klein.map(([a, b]) => wer.slice(a / 3, b / 3));
  const rest = wer.filter((_, i) => !klein.some(([a, b]) => i >= a / 3 && i < b / 3));
  return [rest, ...stuecke].flat();
}

/** Strahlen durch Dreiecke (P: neun Zahlen je Dreieck, N: ihre Normalen). frei(p, d, weit): nichts im Weg, von dem man die Vorder- oder Rückseite sähe. */
function strahlen(P, N) {
  const n = N.length / 3;
  const [lo, hi] = [new Float64Array(n * 3), new Float64Array(n * 3)];
  for (let i = 0; i < n * 3; i++) {
    const [d, k] = [Math.floor(i / 3) * 9, i % 3];
    lo[i] = Math.min(P[d + k], P[d + 3 + k], P[d + 6 + k]);
    hi[i] = Math.max(P[d + k], P[d + 3 + k], P[d + 6 + k]);
  }
  const reihe = Int32Array.from({ length: n }, (_, i) => i);
  const knoten = [];
  const kasten = [];
  const baue = (von, bis) => {
    const nr = knoten.length;
    const k = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let q = von; q < bis; q++) for (let j = 0; j < 3; j++) {
      k[j] = Math.min(k[j], lo[reihe[q] * 3 + j]);
      k[j + 3] = Math.max(k[j + 3], hi[reihe[q] * 3 + j]);
    }
    kasten.push(...k);
    const ich = { von, bis, links: -1, rechts: -1 };
    knoten.push(ich);
    if (bis - von > 5) {
      const s = [0, 1, 2].reduce((a, j) => (k[j + 3] - k[j] > k[a + 3] - k[a] ? j : a), 0);
      reihe.set(reihe.slice(von, bis).sort((a, b) => lo[a * 3 + s] + hi[a * 3 + s] - lo[b * 3 + s] - hi[b * 3 + s]), von);
      const mitte = (von + bis) >> 1;
      ich.links = baue(von, mitte);
      ich.rechts = baue(mitte, bis);
    }
    return nr;
  };
  if (n) baue(0, n);
  const K = Float64Array.from(kasten);
  const offen = new Int32Array(256);
  return (ox, oy, oz, dx, dy, dz, weit) => {
    const [ix, iy, iz] = [1 / (dx || 1e-12), 1 / (dy || 1e-12), 1 / (dz || 1e-12)];
    let s = n ? 1 : 0;
    offen[0] = 0;
    while (s) {
      const nr = offen[--s];
      const b = nr * 6;
      const [x0, x1] = [(K[b] - ox) * ix, (K[b + 3] - ox) * ix];
      const [y0, y1] = [(K[b + 1] - oy) * iy, (K[b + 4] - oy) * iy];
      const [z0, z1] = [(K[b + 2] - oz) * iz, (K[b + 5] - oz) * iz];
      const rein = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0);
      if (Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)) < rein || rein > weit) continue;
      const { von, bis, links, rechts } = knoten[nr];
      if (links >= 0) {
        offen[s++] = links;
        offen[s++] = rechts;
        continue;
      }
      for (let q = von; q < bis; q++) {
        const i = reihe[q];
        // (nur von hinten: Wer von außen hierher schaut, sieht die Vorderseite dieser Fläche)
        if (N[i * 3] * dx + N[i * 3 + 1] * dy + N[i * 3 + 2] * dz <= 1e-9) continue;
        const j = i * 9;
        const [ax, ay, az] = [P[j], P[j + 1], P[j + 2]];
        const [ux, uy, uz] = [P[j + 3] - ax, P[j + 4] - ay, P[j + 5] - az];
        const [vx, vy, vz] = [P[j + 6] - ax, P[j + 7] - ay, P[j + 8] - az];
        const [hx, hy, hz] = [dy * vz - dz * vy, dz * vx - dx * vz, dx * vy - dy * vx];
        const a = ux * hx + uy * hy + uz * hz;
        if (Math.abs(a) < 1e-14) continue;
        const [sx, sy, sz] = [ox - ax, oy - ay, oz - az];
        const f = (sx * hx + sy * hy + sz * hz) / a;
        if (f < 0 || f > 1) continue;
        const [qx, qy, qz] = [sy * uz - sz * uy, sz * ux - sx * uz, sx * uy - sy * ux];
        const g = (dx * qx + dy * qy + dz * qz) / a;
        if (g < 0 || f + g > 1) continue;
        const t = (vx * qx + vy * qy + vz * qz) / a;
        if (t > 1e-4 && t < weit) return false;
      }
    }
    return true;
  };
}

/** n Richtungen, gleichmäßig um die Kugel verteilt. So steil von unten (über 60 Grad) schaut im Spiel niemand. */
const richtungen = (n) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / n;
  return [Math.cos(i * 2.399963) * Math.sqrt(1 - y * y), y, Math.sin(i * 2.399963) * Math.sqrt(1 - y * y)];
}).filter(([, y]) => y > -0.87);
const [WENIGE, VIELE] = [richtungen(46), richtungen(330)];
const AUGE = 0.5; // m: So tief unten steht keine Kamera
const UMHER = [[0, 1, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * 0.98, 0.2, Math.sin((i * Math.PI) / 4) * 0.98])];
const STELLEN = [[1 / 3, 1 / 3], [0.06, 0.06], [0.88, 0.06], [0.06, 0.88], [0.47, 0.06], [0.06, 0.47], [0.47, 0.47]];
const [RASTER, FEIN] = [0.12, 0.05]; // m, auf großen und auf kleinen Flächen

/**
 * Zeilen, von denen in diesem Baustein nichts zu sehen ist: [{ wer, gross (m²), lo, hi }]. Untersichten und waagerechte Deckel zählen nicht (auf einem
 * Haus liegt das Dach, unter einem Kasten der Boden). Ebenso wenig, was kleiner ist als eine Handfläche (ab, zum Beispiel das Ende eines Rohrs, das im
 * nächsten steckt), und was größer ist als bis Quadratmeter: Das sind Wände, kein Zierrat.
 */
export function versteckt(geos, { ab = 0.012, bis = 8 } = {}) {
  const [P, N, sicht] = [[], [], []];
  const zeilen = new Map();
  for (const [name, geo] of Object.entries(geos)) {
    const A = geo?.attributes?.position?.array;
    if (!A) continue;
    for (let i = 0; i < A.length; i += 9) {
      const [ux, uy, uz] = [A[i + 3] - A[i], A[i + 4] - A[i + 1], A[i + 5] - A[i + 2]];
      const [vx, vy, vz] = [A[i + 6] - A[i], A[i + 7] - A[i + 1], A[i + 8] - A[i + 2]];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(...n);
      if (l < 1e-9) continue;
      const nr = sicht.length;
      const wer = geo.userData?.aufrufe?.[i / 9];
      sicht.push(l / 2);
      for (let k = 0; k < 9; k++) P.push(A[i + k]);
      N.push(n[0] / l, n[1] / l, n[2] / l);
      if (name === 'water') continue;
      if (wer) (zeilen.get(wer) ?? zeilen.set(wer, []).get(wer)).push(nr);
    }
  }
  const frei = strahlen(Float64Array.from(P), Float64Array.from(N));
  const hinaus = (i, u, v, richt) => {
    const [nx, ny, nz] = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
    const [x, y, z] = [0, 1, 2].map((k) => P[i * 9 + k] * (1 - u - v) + P[i * 9 + 3 + k] * u + P[i * 9 + 6 + k] * v);
    return richt.some(([dx, dy, dz]) => {
      if (dx * nx + dy * ny + dz * nz < 0.05) return false;
      // schräg von unten nur aus Augenhöhe, und dort muss jemand stehen können: Im Inneren eines Turms steht niemand
      const weit = dy < 0 ? (y - AUGE) / -dy : 1e6;
      if (weit < 1.2 || !frei(x + nx * 0.002, y + ny * 0.002, z + nz * 0.002, dx, dy, dz, weit)) return false;
      const t = weit - 0.01;
      return dy >= 0 || UMHER.some((d) => frei(x + dx * t, y + dy * t, z + dz * t, ...d, 1e6));
    });
  };
  const raster = (i) => {
    const kante = Math.max(...[[0, 3], [3, 6], [6, 0]].map(([a, b]) => Math.hypot(...[0, 1, 2].map((k) => P[i * 9 + a + k] - P[i * 9 + b + k]))));
    const k = Math.max(2, Math.min(42, Math.ceil(kante / (kante > 2 ? RASTER : FEIN))));
    for (let a = 0; a < k; a++) for (let b = 0; a + b < k; b++) if (hinaus(i, (a + 0.33) / k, (b + 0.33) / k, WENIGE)) return true;
    return false;
  };
  const aus = [];
  for (const [wer, alle] of zeilen) {
    const gross = alle.reduce((s, i) => s + sicht[i], 0);
    if (gross < ab || gross > bis || alle.every((i) => N[i * 3 + 1] < -0.2 || N[i * 3 + 1] > 0.98)) continue;
    if (STELLEN.some((s) => alle.some((i) => hinaus(i, ...s, WENIGE)))) continue;
    if (STELLEN.some((s) => alle.some((i) => hinaus(i, ...s, VIELE))) || alle.some(raster)) continue;
    const ecken = alle.flatMap((i) => [0, 3, 6].map((e) => [0, 1, 2].map((k) => P[i * 9 + e + k])));
    aus.push({ wer, gross, lo: [0, 1, 2].map((k) => Math.min(...ecken.map((e) => e[k]))), hi: [0, 1, 2].map((k) => Math.max(...ecken.map((e) => e[k]))) });
  }
  return aus.sort((a, b) => b.gross - a.gross);
}
