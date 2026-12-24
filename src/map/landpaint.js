// Landschaft auf der 2D-Karte (große Karte und Navi): Relief als Schummerung, Wald, Siedlungsflächen sowie Fels und Eis
// im Hochgebirge, gemalt aus landscape.js (ESA WorldCover und Terrain Tiles) in jedes Rechteck, das mapview.js
// renderStatic zeichnet. Dieselben Daten stellen in der Welt den Wald und die Dörfer neben die Straße
// (world/xxl/landcover.js): COMMON.md §9.
//
// Gerechnet wird auf einem gröberen Gitter (STEP Bildpunkte der Leinwand je Probe, mit RAND Proben rundherum) und weich
// hochgezogen: so bleibt ein Rechteck von 512 × 512 Bildpunkten bei wenigen Millisekunden, und benachbarte Kacheln
// stoßen ohne Naht aneinander (alles hängt nur an Kartenkoordinaten).
import { coverAt, coverGrid, heightCell, heightGrid, landscapeReady } from './landscape.js';

const RAD = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Probenabstand (Bildpunkte der Leinwand) siehe paintLandscape. Farben je Thema: Wald, Siedlung, Fels und Eis (RGB 0..255) und Stärke der Schummerung. */
export const LAND_COLORS = {
  light: { forest: [189, 218, 183], forestDeep: [161, 199, 161], urban: [235, 216, 195], rock: [222, 220, 214], snow: [248, 249, 251], relief: 0.68, high: [244, 240, 232] },
  dark: { forest: [23, 55, 64], forestDeep: [17, 44, 55], urban: [48, 65, 84], rock: [64, 66, 70], snow: [92, 96, 104], relief: 0.45, high: [52, 52, 54] },
};

// Wertrauschen auf Kartenkoordinaten: Waldränder franzen aus, statt als weiche Kleckse der Rasterzellen zu enden
const HX = 374761393;
const HY = 668265263;
function mix32(h) {
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const hash2 = (ix, iy) => mix32((ix * HX + iy * HY) | 0);
function vnoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  const su = u * u * (3 - 2 * u);
  const sv = v * v * (3 - 2 * v);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return (a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv;
}
/** Drei Oktaven (−0,5 … 0,5), Wellenlängen um 1,2 km, 0,4 km und 0,13 km: je Oktave Dichte, Versatz in x und y, Gewicht. */
const OKTAVEN = [
  [95, 0, 0, 0.5],
  [290, 17.3, 9.1, 0.32],
  [900, 3.7, 1.3, 0.18],
];
export function edgeNoise(x, y) {
  let n = 0;
  for (const [f, ox, oy, w] of OKTAVEN) n += vnoise(x * f + ox, y * f + oy) * w;
  return n - 0.5;
}
/** edgeNoise an den Stellen (X[i], Y[j]) in out[j * X.length + i]: was nur an der Spalte hängt, einmal je Spalte. */
export function noiseGrid(X, Y, out) {
  const nx = X.length;
  const hx = new Int32Array(nx); // Anteil der Spalte an hash2
  const sx = new Float64Array(nx);
  out.fill(0);
  for (const [f, ox, oy, w] of OKTAVEN) {
    for (let i = 0; i < nx; i++) {
      const v = X[i] * f + ox;
      const ix = Math.floor(v);
      const u = v - ix;
      hx[i] = Math.imul(ix, HX);
      sx[i] = u * u * (3 - 2 * u);
    }
    for (let j = 0; j < Y.length; j++) {
      const v = Y[j] * f + oy;
      const iy = Math.floor(v);
      const q = v - iy;
      const sv = q * q * (3 - 2 * q);
      const h0 = Math.imul(iy, HY);
      const h1 = (h0 + HY) | 0;
      for (let i = 0, o = j * nx; i < nx; i++, o++) {
        const su = sx[i];
        const a = mix32((hx[i] + h0) | 0);
        const b = mix32((hx[i] + HX + h0) | 0);
        const c = mix32((hx[i] + h1) | 0);
        const d = mix32((hx[i] + HX + h1) | 0);
        out[o] += ((a * (1 - su) + b * su) * (1 - sv) + (c * (1 - su) + d * su) * sv) * w;
      }
    }
  }
  for (let o = 0; o < nx * Y.length; o++) out[o] -= 0.5;
}

const COV0 = { forest: 0, urban: 0, crop: 0, rock: 0 };
// Schwellen für Wald und Siedlung (Anteil samt Fransen): so gewählt, dass die gemalte Waldfläche über Deutschland dem
// Waldanteil von WorldCover entspricht (rund ein Drittel; tools/landschaft-test.mjs prüft das)
export const FOREST_T = 0.5;
export const URBAN_T = 0.41;
/**
 * Was die Karte in voller Nähe an (x, y) zeigt (dieselben Schwellen und Fransen wie paintLandscape ganz nah): out.forest,
 * out.urban (je 0..1, praktisch 0 oder 1), out.crop (0..1: Acker statt Wiese), out.data (false ohne Daten). Die Welt
 * stellt danach Wald, Dörfer und Felder neben die Straße (world/xxl/landcover.js).
 */
export function coverMask(x, y, out = { forest: 0, urban: 0, crop: 0, data: false }) {
  out.data = landscapeReady() && heightCell(x, y) > 0;
  if (!out.data) {
    out.forest = out.urban = out.crop = 0;
    return out;
  }
  coverAt(x, y, COV0);
  const n = edgeNoise(x, y);
  out.forest = smooth(FOREST_T - 0.01, FOREST_T + 0.01, COV0.forest + n * 0.42);
  out.urban = smooth(URBAN_T - 0.01, URBAN_T + 0.01, COV0.urban + n * 0.35);
  out.crop = COV0.crop;
  return out;
}

let work = null;
function canvasOf(w, h) {
  if (!work) {
    const mk = (W, H) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H }));
    work = { cover: mk(w, h), relief: mk(w, h) };
  }
  for (const c of [work.cover, work.relief]) {
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
  }
  return work;
}

// die Werte je Probe, für alle Aufrufe dieselben Felder (sie wachsen nur)
let puffer = null;
function felder(n) {
  if (!puffer || puffer.hoehe.length < n) {
    puffer = {};
    for (const f of ['hoehe', 'zelle', 'west', 'ost', 'nord', 'sued', 'licht', 'wald', 'ort', 'fels', 'rauh']) puffer[f] = new Float64Array(n);
  }
  return puffer;
}

/**
 * Schummerung einer Fläche mit der Steigung gx, gy (überhöht): Licht aus Nordwesten unter 40°. Liefert die Aufhellung
 * (−1 … 1, 0 = eben).
 */
function shade(gx, gy) {
  // Normale (−gx, −gy, 1), Licht zum Nordwesten hin: (−1, −1) in Karten-x/y, Höhe 40°
  const lx = -0.5417;
  const ly = -0.5417;
  const lz = 0.6428;
  const n = Math.sqrt(gx * gx + gy * gy + 1);
  return ((-gx * lx - gy * ly + lz) / n - lz) / (1 - lz);
}

// Proben rund um das Rechteck: So viele Nachbarn brauchen die Browser beim Hochziehen am Rand (Chromium rechnet mit vier
// Proben je Richtung, die anderen mit zwei)
const RAND = 2;

/**
 * Landschaft in ein Rechteck malen: Leinwand-Bildpunkt (dx, dy) liegt bei Kartenpunkt (wx, wy), s = Leinwand-
 * Bildpunkte je Einheit, cw × ch Bildpunkte, k = CSS-Bildpunkte je km (für die Detailstufe). Der Aufrufer hat schon
 * auf das Land zugeschnitten. Liefert false, wenn nichts zu malen war (keine Daten, zu weit weg).
 */
export function paintLandscape(ctx, wx, wy, s, cw, ch, dx, dy, k, theme = 'light', kpu = 70, coarse = false) {
  if (!landscapeReady() || k < 0.05) return false;
  // Probenabstand in Bildpunkten der Leinwand: nah feiner (scharfe Waldränder), im Navi immer grob (jedes Bild zählt)
  const STEP = !coarse && k > 16 ? 2 : 4;
  const P = LAND_COLORS[theme] || LAND_COLORS.light;
  const nx = Math.ceil(cw / STEP) + 2 * RAND;
  const ny = Math.ceil(ch / STEP) + 2 * RAND;
  const W = canvasOf(nx, ny);
  const cctx = W.cover.getContext('2d');
  const rctx = W.relief.getContext('2d');
  const cimg = cctx.createImageData(nx, ny);
  const rimg = rctx.createImageData(nx, ny);
  const C = cimg.data;
  const R = rimg.data;
  const u = STEP / s; // Karteneinheiten je Probe
  // Überhöhung: in der Übersicht kräftig (sonst verschwinden die Mittelgebirge), nah natürlicher
  const ex = clamp(14 - 3 * Math.log2(Math.max(k, 0.05) * 4), 3.5, 16);
  // Detailstufe: Waldränder franzen erst aus, wenn eine Rasterzelle groß genug am Bild ist
  const fray = smooth(1.5, 12, k);
  // in der Übersicht weiche Übergänge (ein lichter Wald ist ein Hauch Grün), nah scharfe Waldränder
  const soft = 1 - smooth(1, 10, k);
  const sharp = smooth(12, 40, k);
  const fw = 0.01 + 0.08 * (1 - sharp) + 0.16 * soft;
  const f0 = FOREST_T - 0.03 * soft - fw;
  const f1 = FOREST_T - 0.03 * soft + fw;
  const uw = 0.01 + 0.04 * (1 - sharp);
  const u0 = URBAN_T - uw;
  const u1 = URBAN_T + uw;
  // in der Weltansicht blendet die Landschaft weich aus
  const fade = smooth(0.05, 0.2, k);
  // Alles für das ganze Gitter auf einmal (heightGrid, coverGrid, noiseGrid): Ein Stück des Navis braucht so rund ein
  // Drittel der Zeit wie mit einer Abfrage je Probe
  const X = Float64Array.from({ length: nx }, (_, i) => wx + (i - RAND + 0.5) * u);
  const Y = Float64Array.from({ length: ny }, (_, j) => wy + (j - RAND + 0.5) * u);
  const n = nx * ny;
  const { hoehe, zelle, west, ost, nord, sued, licht, wald, ort, fels, rauh } = felder(n);
  const zellen = heightGrid(X, Y, hoehe, zelle);
  if (!zellen.length) return false;
  // Relief: Abstand der Nachbarn = halbe Rasterzelle oder eine Probe, was größer ist (je Raster ein Durchgang: an der
  // Grenze des feinen liegen beide im Rechteck)
  for (const c of zellen) {
    const e = Math.max(c * 0.5, u);
    heightGrid(X.map((x) => x + e), Y, ost);
    heightGrid(X.map((x) => x - e), Y, west);
    heightGrid(X, Y.map((y) => y + e), sued);
    heightGrid(X, Y.map((y) => y - e), nord);
    const d = 2 * e * kpu * 1000;
    for (let o = 0; o < n; o++) if (zelle[o] === c) licht[o] = shade(((ost[o] - west[o]) / d) * ex, ((sued[o] - nord[o]) / d) * ex);
  }
  coverGrid(X, Y, wald, ort, fels);
  if (fray > 0) noiseGrid(X, Y, rauh);
  // Farbschicht je Probe, von unten nach oben: Höhenstufen (ab 900 m heller), Fels und Eis im Hochgebirge, Wald, Siedlung
  const lagen = [P.high, P.rock, P.snow, P.forest, P.forestDeep, P.urban];
  const al = new Float64Array(lagen.length);
  for (let q = 0; q < n; q++) {
    if (!zelle[q]) continue;
    const o = q * 4;
    const h = hoehe[q];
    const z = fray > 0 ? rauh[q] * fray : 0;
    const f = wald[q] + z * 0.42;
    R[o] = R[o + 1] = R[o + 2] = 128 + clamp(licht[q] * 100 * P.relief, -72, 60);
    R[o + 3] = 255 * fade;
    al[0] = h > 700 ? smooth(700, 1900, h) * 0.55 : 0;
    al[1] = h > 1200 ? smooth(0.25, 0.6, fels[q] + z * 0.4) * smooth(1200, 1800, h) * 0.9 : 0;
    al[2] = h > 2300 ? smooth(2500, 3100, h + z * 300) * 0.9 : 0;
    al[3] = smooth(f0, f1, f) * 0.88;
    al[4] = smooth(0.78, 0.86, f) * 0.55;
    al[5] = smooth(u0, u1, ort[q] + z * 0.35) * 0.9;
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    for (let i = 0; i < 6; i++) {
      const v = al[i];
      if (v <= 0) continue;
      const col = lagen[i];
      const t = v + a * (1 - v);
      r = (col[0] * v + r * a * (1 - v)) / t;
      g = (col[1] * v + g * a * (1 - v)) / t;
      b = (col[2] * v + b * a * (1 - v)) / t;
      a = t;
    }
    C[o] = r;
    C[o + 1] = g;
    C[o + 2] = b;
    C[o + 3] = a * 255 * fade;
  }
  cctx.putImageData(cimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.rect(dx, dy, cw, ch);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // Probe i liegt bei Bildpunkt (i − RAND + 0,5) · STEP. Das ganze Gitter samt Rand wird gezeichnet, der Rand fällt
  // außerhalb des Rechtecks weg. (Audit 11, Runde 64, Befund A2, 22.12.2026: Vorher begann die Quelle erst nach der
  // Randprobe. Chromium holt sich die Nachbarn beim Weichzeichnen trotzdem von dort, Firefox nicht – dort zog sich an
  // jeder Kachelgrenze eine gerade Kante durch Wald und Relief.)
  const x0 = dx - RAND * STEP;
  const y0 = dy - RAND * STEP;
  ctx.drawImage(W.cover, 0, 0, nx, ny, x0, y0, nx * STEP, ny * STEP);
  ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(W.relief, 0, 0, nx, ny, x0, y0, nx * STEP, ny * STEP);
  ctx.restore();
  return true;
}

/** Für Prüfstände: km je Karteneinheit bei der Breite des Punkts y (wie mapview.kmPerUnit). */
export const kmPerUnitAt = (y) => 111.32 * Math.cos((2 * Math.atan(Math.exp(-y * RAD)) - Math.PI / 2));
