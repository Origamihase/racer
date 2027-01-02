// Stadt-Baukasten, Teil Wahrzeichen: die Werkzeuge, mit denen alle Wahrzeichen gebaut sind – Grundrisse als
// Punktlisten, Körper aus Grundrissen (loft, prism, spire, Bänder, Schlitze), Gelände über einem Gitter (terrain, mit
// terrainEdges für den Node-Test) und die gemeinsamen Farben. Aus landmarks.js gelöst; dort steht, was ein Wahrzeichen
// ist und wie es angemeldet wird (wahrzeichen-liste.js).
import * as THREE from 'three';
import { PAL, mix } from './citycore.js';
import { landmarkBuilding } from './wahrzeichen-liste.js';

export const TAU = Math.PI * 2;

// --- Grundrisse: Punktlisten [[x, z], …] ----------------------------------------------------------------------

/** Doppelte Fläche mit Vorzeichen; positiv heißt: die Seitennormalen (dz, −dx) zeigen nach außen. */
export function area2(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const q = pts[(i + 1) % pts.length];
    a += pts[i][0] * q[1] - q[0] * pts[i][1];
  }
  return a;
}
export const outward = (pts) => (area2(pts) < 0 ? [...pts].reverse() : pts);

/** Rechteck w × d um (cx, cz), Ecken um c abgeschrägt (c = 0: scharf). */
export function chamfer(w, d, c = 0, cx = 0, cz = 0) {
  const a = w / 2;
  const e = d / 2;
  if (c <= 0) return [[cx - a, cz - e], [cx + a, cz - e], [cx + a, cz + e], [cx - a, cz + e]];
  return [
    [cx - a + c, cz - e], [cx + a - c, cz - e], [cx + a, cz - e + c], [cx + a, cz + e - c],
    [cx + a - c, cz + e], [cx - a + c, cz + e], [cx - a, cz + e - c], [cx - a, cz - e + c],
  ];
}

/** Rechteck w × d um (cx, cz) mit runden Ecken (Radius r, k Teilungen je Ecke). */
export function rrect(w, d, r, k = 3, cx = 0, cz = 0) {
  const rr = Math.min(r, w / 2 - 1e-3, d / 2 - 1e-3);
  if (rr <= 1e-3 || k < 1) return chamfer(w, d, 0, cx, cz);
  const a = w / 2 - rr;
  const e = d / 2 - rr;
  const out = [];
  for (const [x, z, t0] of [[a, -e, -Math.PI / 2], [a, e, 0], [-a, e, Math.PI / 2], [-a, -e, Math.PI]]) {
    for (let i = 0; i <= k; i++) {
      const t = t0 + (i / k) * (Math.PI / 2);
      out.push([cx + x + Math.cos(t) * rr, cz + z + Math.sin(t) * rr]);
    }
  }
  return out;
}

/** Regelmäßiges n-Eck mit Umkreisradius R, um a0 gedreht (a0 = 0: eine Ecke bei +x); rc > 0 rundet die Ecken. */
export function ngon(n, R, a0 = 0, rc = 0, k = 2, cx = 0, cz = 0) {
  const out = [];
  const half = Math.PI / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU;
    if (rc <= 0 || k < 1) {
      out.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]);
      continue;
    }
    // Mitte des Eckbogens liegt auf der Ecklinie, rc / cos(π/n) vor der Ecke
    const m = R - rc / Math.cos(half);
    for (let j = 0; j <= k; j++) {
      const t = a - half + (j / k) * 2 * half;
      out.push([cx + Math.cos(a) * m + Math.cos(t) * rc, cz + Math.sin(a) * m + Math.sin(t) * rc]);
    }
  }
  return out;
}
/** Achteck um (x, z) mit einer Seite nach vorn, r von der Mitte bis zur Seite. */
export const acht = (r, x, z) => ngon(8, r / Math.cos(Math.PI / 8), Math.PI / 8, 0, 0, x, z);
/**
 * Quadrat mit halber Seite r, dessen acht Punkte zu denen von acht passen: So geht ein quadratischer Turm in einen achteckigen Helm über.
 * Je zwei Punkte liegen an einer Ecke, 2 % auseinander, damit keine Fläche entartet.
 */
export const vier = (r, x, z) => acht(1, 0, 0).map(([u, v]) => [x + r * Math.sign(u) * (Math.abs(u) > Math.abs(v) ? 1 : 0.98), z + r * Math.sign(v) * (Math.abs(v) > Math.abs(u) ? 1 : 0.98)]);
export const circle = (r, n, cx = 0, cz = 0) => ngon(n, r, 0, 0, 0, cx, cz);
/** Halbkreisscheibe um (cx, cz): die gerade Seite liegt bei z = cz, der Bogen wölbt sich nach dir·z (±1). */
export const halfDisc = (r, n, cx, cz, dir) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos((i / n) * Math.PI) * r, cz + dir * Math.sin((i / n) * Math.PI) * r]);

/** Grundriss um e nach außen versetzt (Gehrung an den Ecken). */
export function grow(pts, e) {
  const p = outward(pts);
  const n = p.length;
  const nrm = p.map((a, i) => {
    const q = p[(i + 1) % n];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1;
    return [(q[1] - a[1]) / l, -(q[0] - a[0]) / l];
  });
  return p.map(([x, z], i) => {
    const a = nrm[(i + n - 1) % n];
    const b = nrm[i];
    const s = e / Math.max(0.25, 1 + a[0] * b[0] + a[1] * b[1]);
    return [x + (a[0] + b[0]) * s, z + (a[1] + b[1]) * s];
  });
}

/** Grundriss um die Senkrechte drehen (a, wie ry: von +z nach +x) und verschieben. */
export function move(pts, dx, dz, a = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([x, z]) => [dx + x * c + z * s, dz - x * s + z * c]);
}
export const scaleP = (pts, sx, sz = sx) => pts.map(([x, z]) => [x * sx, z * sz]);

// --- Körper aus Grundrissen ------------------------------------------------------------------------------------

/**
 * Körper aus waagrechten Ringen gleicher Punktzahl, von unten nach oben: rings = [[pts, y], …]; y darf auch eine
 * Funktion (x, z) → y sein (schräge Dächer). Ein Ring darf zu einem Punkt schrumpfen (Spitzen). Seiten knicken
 * scharf, außer zwischen Nachbarseiten, deren Normalen weniger abweichen als o.smooth (cos des Winkels, 0,7 ≈ 45°).
 * o.top / o.bottom: Deckel (oben standardmäßig zu, aus der Nähe unten auch an Dächern und hoch oben: Bau.dach, hochOben),
 * o.capCol: seine Farbe. o.g: Verlauf [unten, oben] über alle Ringe. col: eine Farbe oder eine je Band. o.hell: je Seite,
 * ob dort nachts Licht brennt (nur G, siehe fensterband; der Grundriss muss dafür schon nach außen zeigen: outward).
 * (Die Formen hier rechnen viel, ehe sie etwas ablegen: Beim Bauen in Teilen kommen sie erst beim Zeichnen dran, Bau.danach.)
 */
export function loft(part, rings, col, o = {}) {
  part.bau.danach(() => mantel(part, rings, col, o));
  return part;
}
function mantel(part, rings, col, o) {
  const n = rings[0][0].length;
  const solid = rings.find(([p]) => Math.abs(area2(p)) > 1e-9);
  const rev = solid ? area2(solid[0]) < 0 : false;
  const R = rings.map(([pts, y]) => (rev ? [...pts].reverse() : pts).map(([x, z]) => [x, typeof y === 'function' ? y(x, z) : y, z]));
  let lo = Infinity;
  let hi = -Infinity;
  for (const r of R) {
    for (const p of r) {
      lo = Math.min(lo, p[1]);
      hi = Math.max(hi, p[1]);
    }
  }
  const oo = { ...o, gy: [lo, hi] };
  const crease = o.smooth ?? 2;
  for (let r = 0; r + 1 < R.length; r++) {
    const A = R[r];
    const B = R[r + 1];
    const fn = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      let ex = A[j][0] - A[i][0];
      let ez = A[j][2] - A[i][2];
      if (ex * ex + ez * ez < 1e-12) {
        ex = B[j][0] - B[i][0];
        ez = B[j][2] - B[i][2];
      }
      const ux = (B[i][0] + B[j][0] - A[i][0] - A[j][0]) / 2;
      const uy = (B[i][1] + B[j][1] - A[i][1] - A[j][1]) / 2;
      const uz = (B[i][2] + B[j][2] - A[i][2] - A[j][2]) / 2;
      // u × e zeigt bei positiver Fläche nach außen
      const nx = uy * ez;
      const ny = uz * ex - ux * ez;
      const nz = -uy * ex;
      const l = Math.hypot(nx, ny, nz) || 1;
      fn.push([nx / l, ny / l, nz / l]);
    }
    const soft = (f, g) => {
      if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] <= crease) return f;
      const x = f[0] + g[0];
      const y = f[1] + g[1];
      const z = f[2] + g[2];
      const l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    };
    const P = [];
    const N = [];
    const idx = [];
    const hell = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = soft(fn[i], fn[(i + n - 1) % n]);
      const c = soft(fn[i], fn[j]);
      const q = P.length / 3;
      P.push(...A[i], ...A[j], ...B[j], ...B[i]);
      N.push(...a, ...c, ...c, ...a);
      (o.hell?.[i] ? hell : idx).push(q, q + 1, q + 2, q, q + 2, q + 3);
    }
    part.mesh(P, N, idx, Array.isArray(col) ? col[r] : col, oo);
    if (hell.length) part.mesh(P, N, hell, Array.isArray(col) ? col[r] : col, { ...oo, licht: true });
  }
  const cap = (ring, up, c) => {
    const flat = ring.map(([x, , z]) => [x, z]);
    if (Math.abs(area2(flat)) < 1e-6) return;
    const tris = THREE.ShapeUtils.triangulateShape(flat.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const idx = [];
    for (const [a, b, d] of tris) {
      const p = ring[a];
      const q = ring[b];
      const s = ring[d];
      const ny = (q[2] - p[2]) * (s[0] - p[0]) - (q[0] - p[0]) * (s[2] - p[2]);
      if (ny > 0 === up) idx.push(a, b, d);
      else idx.push(a, d, b);
    }
    part.mesh(ring.flat(), null, idx, c, oo);
  };
  const last = Array.isArray(col) ? col[col.length - 1] : col;
  if (o.top !== false) cap(R[R.length - 1], true, o.capCol ?? last);
  const auf = R.at(-1)[0][1] > R[0][0][1]; // (von oben nach unten laufen nur Innenwände: Ihr Deckel verschlösse den Hof)
  if (o.bottom ?? (auf && (part.bau.haut || part.hochOben(...R[0][0])))) cap(R[0], false, Array.isArray(col) ? col[0] : col);
}

/** Senkrechtes Prisma über dem Grundriss pts von y0 bis y1 (Optionen wie loft). */
export const prism = (part, pts, y0, y1, col, o) => loft(part, [[pts, y0], [pts, y1]], col, o);

/** Spitze: Grundriss pts bei y0, läuft bis zur Höhe y1 in den Punkt (ax, az) zusammen (Pyramiden, Helme). */
export const spire = (part, pts, y0, y1, col, o = {}) => loft(part, [[pts, y0], [pts.map(() => [o.ax ?? 0, o.az ?? 0]), y1]], col, { ...o, top: false });

// Türme bei Nacht: Breite und Höhe eines Felds, in dem Licht brennt oder nicht (m)
const FELD = 8;

/**
 * Umriss eines Körpers aus loft-Ringen auf der Höhe y (zwischen zwei Ringen), nach außen gerichtet. Er liegt genau auf den
 * Dreiecken, in die loft die Seiten teilt: Zwischen zwei gegeneinander verdrehten Ringen sind es doppelt so viele Ecken.
 */
export function querschnitt(rings, y) {
  const k = Math.max(1, rings.findIndex(([, h]) => h > y));
  const [[A, ya], [B, yb]] = [rings[k - 1], rings[k]];
  const [P, Q] = area2(A) < 0 ? [[...A].reverse(), [...B].reverse()] : [A, B];
  const t = (y - ya) / (yb - ya);
  const auf = (p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  return P.flatMap((p, i) => [auf(p, Q[i]), auf(p, Q[(i + 1) % Q.length])]);
}

/**
 * Ein Fensterband (G) um den Körper mit Grundriss ring (nach außen gerichtet: grow), von y0 bis y1. Nachts brennt in drei
 * von sieben Feldern Licht (Bau.brennt), zeile zählt die Bänder von unten. Eine Seite wird nur geteilt, wo Hell an Dunkel
 * grenzt. Wird der Körper nach oben schmaler oder dreht er sich, ist ring eine Funktion der Höhe (y) => Grundriss.
 * o.licht: false bleibt dunkel (Fugen, Zierstreifen), true ist überall hell, o.smooth und o.g wie bei loft.
 */
export function fensterband(b, ring, y0, y1, zeile, col, o = {}) {
  b.danach(() => felder(b, ring, y0, y1, zeile, col, o));
}
function felder(b, ring, y0, y1, zeile, col, o) {
  const [unten, oben] = typeof ring === 'function' ? [ring(y0), ring(y1)] : [ring, ring];
  const n = unten.length;
  const lang = unten.map((p, i) => Math.hypot(unten[(i + 1) % n][0] - p[0], unten[(i + 1) % n][1] - p[1]));
  const umfang = lang.reduce((a, l) => a + l, 0);
  const spalten = Math.round(umfang / FELD);
  const [pts, auch] = [[], []];
  const hell = [];
  let s = 0;
  unten.forEach((p, i) => {
    const q = unten[(i + 1) % n];
    const [u, v] = [oben[i], oben[(i + 1) % n]];
    const k = Math.max(1, Math.round(lang[i] / FELD));
    for (let j = 0; j < k; j++) {
      // (nach dem Anteil am Umfang: ein runder Turm hat fern weniger Seiten als nah)
      const an = o.licht ?? b.brennt(Math.floor(((s + (lang[i] * (j + 0.5)) / k) / umfang) * spalten), zeile);
      if (j && an === hell[hell.length - 1]) continue;
      pts.push([p[0] + ((q[0] - p[0]) * j) / k, p[1] + ((q[1] - p[1]) * j) / k]);
      auch.push([u[0] + ((v[0] - u[0]) * j) / k, u[1] + ((v[1] - u[1]) * j) / k]);
      hell.push(an);
    }
    s += lang[i];
  });
  loft(b.G, [[pts, y0], [auch, y1]], col, { smooth: o.smooth ?? 0.7, top: false, bottom: false, g: o.g, hell });
}

/**
 * Fensterbänder rund um einen Körper mit Grundriss pts (G, glänzend; auch (y) => Grundriss, siehe fensterband): ab y0 alle
 * step Meter ein Band der Höhe h, solange es unter y1 endet; o.e Meter vor der Wand, o.smooth und o.licht wie bei fensterband.
 */
export function bands(b, pts, y0, y1, step, h, col, o = {}) {
  const e = o.e ?? 0.08;
  const ring = typeof pts === 'function' ? (y) => grow(pts(y), e) : grow(pts, e);
  // (nah stehen zwei Bänder, wo fern eines steht: Sie gehören zu derselben Zeile)
  for (let y = y0, k = 0; y + h <= y1 + 1e-6; y += step, k++) fensterband(b, ring, y, y + h, b.lod ? k : k >> 1, col, o);
}

/**
 * Senkrechte Fensterschlitze (G) auf jeder Seite von pts, die länger als o.min (4 m) ist: Breite sw, Abstand step,
 * von y0 bis y1, o.e Meter vor der Wand, mindestens o.margin vom Seitenende. Nachts brennt in drei von sieben Feldern
 * Licht, ein Schlitz geht über viele Geschosse (nah stehen zwei, wo fern einer steht: dieselbe Spalte).
 */
export function slots(b, pts, y0, y1, step, sw, col, o = {}) {
  b.danach(() => schlitze(b, pts, y0, y1, step, sw, col, o));
}
function schlitze(b, pts, y0, y1, step, sw, col, o) {
  const p = outward(pts);
  const e = o.e ?? 0.08;
  const margin = o.margin ?? step / 2;
  for (let i = 0; i < p.length; i++) {
    const a = p[i];
    const q = p[(i + 1) % p.length];
    const L = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (L < (o.min ?? 4)) continue;
    const dx = (q[0] - a[0]) / L;
    const dz = (q[1] - a[1]) / L;
    const nx = dz;
    const nz = -dx;
    const m = Math.floor((L - 2 * margin) / step) + 1;
    if (m < 1) continue;
    const t0 = (L - (m - 1) * step) / 2;
    for (let k = 0; k < m; k++) {
      const t = t0 + k * step;
      const cx = a[0] + dx * t + nx * e;
      const cz = a[1] + dz * t + nz * e;
      const hx = (dx * sw) / 2;
      const hz = (dz * sw) / 2;
      const zeilen = Math.max(1, Math.round((y1 - y0) / FELD));
      const an = (r) => b.brennt(i * 50 + (b.lod ? k : k >> 1), r);
      let r = 0;
      while (r < zeilen) {
        const u = r;
        do r++;
        while (r < zeilen && an(r) === an(u));
        const [ya, yb] = [u, r].map((v) => y0 + ((y1 - y0) * v) / zeilen);
        b.G.mesh([cx - hx, ya, cz - hz, cx + hx, ya, cz + hz, cx + hx, yb, cz + hz, cx - hx, yb, cz - hz], [nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz], [0, 1, 2, 0, 2, 3], col, { ...o, gy: [y0, y1], licht: an(u) });
      }
    }
  }
}

/** Schlanker Mast (Dreikant, verjüngt) von (x, y, z) aus h Meter hoch, mit roter Spitze. */
export function mast(b, x, y, z, h, r0, r1, col = 0xd6d8dc) {
  loft(b.F, [[ngon(3, r0, Math.PI / 2, 0, 0, x, z), y], [ngon(3, r1, Math.PI / 2, 0, 0, x, z), y + h]], col, { smooth: 0.4 });
  if (!b.lod) b.F.ball(x, y + h, z, Math.max(0.35, r1 * 1.2), PAL.red, { ws: 6, hs: 3 });
}

// --- Farben ----------------------------------------------------------------------------------------------------
export const GLASS = mix(PAL.glass, PAL.glassDark, 0.35);
export const WATER = 0x7cc8ec;
export const QUAY = 0xc7b9a6;

/**
 * Höhe der vier Ränder jedes gebauten Geländes (lokal, vor b.xf): { name, lod, closed, front, back, left, right }. Vorn und
 * an den Seiten muss das Gelände auf Bodenhöhe auslaufen, sonst sieht man von der Straße eine offene Schnittkante
 * (Node-Test); closed nennt Ränder, die ein anderes Teil schließt (z. B. eine Kaimauer bis zur Randhöhe).
 */
export const terrainEdges = [];

/**
 * Gelände über einem Gitter (xs quer, zs von vorn nach hinten): Höhe hf(x, z), Farbe je Zelle cf(x, z, y) aus der
 * Zellmitte (gerade Grenzen auf den Gitterlinien), Helligkeit je Eckpunkt kf(x, z, y) für weiche Flecken; closed wie
 * bei terrainEdges.
 */
export function terrain(b, xs, zs, hf, cf, kf = null, { closed = [] } = {}) {
  const top = (list) => Math.max(...list.map(([x, z]) => hf(x, z)));
  terrainEdges.push({
    name: landmarkBuilding(), lod: b.lod, closed,
    front: top(xs.map((x) => [x, zs[0]])), back: top(xs.map((x) => [x, zs[zs.length - 1]])),
    left: top(zs.map((z) => [xs[0], z])), right: top(zs.map((z) => [xs[xs.length - 1], z])),
  });
  b.danach(() => gitter(b, xs, zs, hf, cf, kf));
}
function gitter(b, xs, zs, hf, cf, kf) {
  const nx = xs.length - 1;
  const P = [];
  const N = [];
  const K = [];
  const e = 0.5;
  for (const z of zs) {
    for (const x of xs) {
      const y = hf(x, z);
      P.push(x, y, z);
      const dx = (hf(x + e, z) - hf(x - e, z)) / (2 * e);
      const dz = (hf(x, z + e) - hf(x, z - e)) / (2 * e);
      const l = Math.hypot(dx, 1, dz);
      N.push(-dx / l, 1 / l, -dz / l);
      K.push(kf ? kf(x, z, y) : 1);
    }
  }
  // (Der Umlaufsinn folgt aus der Richtung der Gitterlinien, sonst nähme _tris dafür die Normale einer Ecke. An einer
  // Steilwand zeigt sie vom Dreieck weg: Durch die Flanke des Tafelbergs sah man den Himmel, Code-Audit 11, R62-L5)
  const nachHinten = (xs[nx] - xs[0]) * (zs[zs.length - 1] - zs[0]) < 0;
  const byCol = new Map();
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cz = (zs[j] + zs[j + 1]) / 2;
      const c = cf(cx, cz, hf(cx, cz));
      if (!byCol.has(c)) byCol.set(c, []);
      const [r, h] = nachHinten ? [a + 1, a + nx + 1] : [a + nx + 1, a + 1];
      byCol.get(c).push(a, r, a + nx + 2, a, a + nx + 2, h);
    }
  }
  for (const [c, list] of byCol) b.F._tris(P, N, list, c, { g: [0.88, 1.04], umlauf: true }, K);
}

/** Weicher Übergang 0 … 1 zwischen a und c. */
export const ss = (a, c, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (c - a)));
  return t * t * (3 - 2 * t);
};

/** fn(Breite, Seite) auf den vier Seiten eines Körpers w × d um die Mitte (cx, cz); Wandebene z = 0 schaut nach außen. */
export function around(b, cx, cz, w, d, fn, which = 'frkl') {
  b.at(cx, 0, cz + d / 2, 0, () => b.sides(w, d, fn, which));
}
