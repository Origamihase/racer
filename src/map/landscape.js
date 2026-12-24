// Die Landschaft der Karte (Daten: landscape-data.js, gebaut von tools/map/landschaft.mjs): Landbedeckung aus ESA
// WorldCover (Wald, Siedlung, Acker, Fels und Eis) und Höhen aus den Terrain Tiles, je auf einem feinen Raster über
// Mitteleuropa und einem groben über ganz Europa, in Kartenkoordinaten (project() aus graph.js).
//
// Eine Wahrheit für alles, was Landschaft zeigt: die große Karte und das Navi (Relief, Wald, Siedlungsflächen in
// mapview.js), die Welt (Wald, Felder und Dörfer neben der Straße, landcover.js; der Horizont mit den Bergen der
// Gegend, sky.js) – COMMON.md §9: das Navi zeigt nur, was die Welt hat, und umgekehrt.
//
// Die Daten sind gepackt (deflate) und werden einmal beim Start ausgepackt: loadLandscape() (asynchron, Browser und
// Node haben DecompressionStream). Bis dahin liefern die Abfragen „nichts“ (kein Wald, Höhe 0), nie einen Fehler.
import { GRIDS, PACKED, RAW_BYTES, HMAX } from './landscape-data.js';
import { rufe } from '../ui/errorbox.js';

let ready = false;
let loading = null;
const G = {}; // Name → {x0, y0, cell, w, h, a (Uint8Array)}
let version = 0;

function b64bytes(s) {
  if (typeof atob === 'function') {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(globalThis.Buffer.from(s, 'base64'));
}

/** Packt die Daten aus (einmal; weitere Aufrufe liefern dasselbe Versprechen). */
export function loadLandscape() {
  if (loading) return loading;
  loading = (async () => {
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([b64bytes(PACKED)]).stream().pipeThrough(ds);
    const all = new Uint8Array(await new Response(stream).arrayBuffer());
    if (all.length !== RAW_BYTES) throw new Error('Landschaft: falsche Länge ' + all.length);
    for (const m of GRIDS) {
      const a = all.slice(m.off, m.off + m.w * m.h);
      if (m.delta) {
        for (let y = 0; y < m.h; y++) {
          let prev = 0;
          for (let x = 0; x < m.w; x++) {
            const i = y * m.w + x;
            prev = (prev + a[i]) & 255;
            a[i] = prev;
          }
        }
      }
      G[m.name] = { x0: m.x0, y0: m.y0, cell: m.cell, w: m.w, h: m.h, a };
    }
    ready = true;
    version++;
    // (jeder erfährt es, auch wenn einer davor wirft, und die Landschaft gilt als geladen – Audit 9, Befund LF1)
    for (const f of listeners) rufe(f, 'Landschaft');
  })();
  return loading;
}
const listeners = [];
/** f() wird gerufen, sobald die Daten da sind (sofort, wenn sie es schon sind). */
export function onLandscape(f) {
  if (ready) f();
  else listeners.push(f);
}
export const landscapeReady = () => ready;
export const landscapeVersion = () => version;
export { HMAX };

/** Raster für (x, y): das feine, wo es reicht (mit einer Zelle Rand für die Interpolation), sonst das grobe. */
function gridAt(kind, x, y) {
  const A = G[kind + 'A'];
  if (A) {
    const fx = (x - A.x0) / A.cell;
    const fy = (y - A.y0) / A.cell;
    if (fx >= 1 && fy >= 1 && fx < A.w - 1 && fy < A.h - 1) return A;
  }
  const B = G[kind + 'B'];
  if (B) {
    const fx = (x - B.x0) / B.cell;
    const fy = (y - B.y0) / B.cell;
    if (fx >= 0 && fy >= 0 && fx < B.w && fy < B.h) return B;
  }
  return null;
}

/** Rohbyte einer Zelle (am Rand festgehalten). */
function cellByte(g, ix, iy) {
  ix = ix < 0 ? 0 : ix >= g.w ? g.w - 1 : ix;
  iy = iy < 0 ? 0 : iy >= g.h ? g.h - 1 : iy;
  return g.a[iy * g.w + ix];
}

const hOf = (v) => (v / 255) * (v / 255) * HMAX;

/** Geländehöhe in Metern (bilinear; Meer und außerhalb der Raster 0). */
export function heightAt(x, y) {
  const g = ready ? gridAt('dem', x, y) : null;
  if (!g) return 0;
  const fx = (x - g.x0) / g.cell - 0.5;
  const fy = (y - g.y0) / g.cell - 0.5;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const u = fx - ix;
  const v = fy - iy;
  const a = hOf(cellByte(g, ix, iy));
  const b = hOf(cellByte(g, ix + 1, iy));
  const c = hOf(cellByte(g, ix, iy + 1));
  const d = hOf(cellByte(g, ix + 1, iy + 1));
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/** Zellgröße des Höhenrasters bei (x, y) in Karteneinheiten (0 ohne Daten). */
export function heightCell(x, y) {
  const g = ready ? gridAt('dem', x, y) : null;
  return g ? g.cell : 0;
}

// ein Byte je Zelle (tools/map/landschaft.mjs): Bits 0–1 Wald 0..3, 2–3 Siedlung 0..3, 4 überwiegend Acker, 5 Fels/Eis
const F = (b) => (b & 3) / 3;
const U = (b) => ((b >> 2) & 3) / 3;
const C = (b) => (b >> 4) & 1;
const R = (b) => (b >> 5) & 1;

/**
 * Landbedeckung bei (x, y), bilinear zwischen den Zellmitten: out.forest, out.urban, out.crop, out.rock (je 0..1,
 * Anteil der Fläche). Ohne Daten alles 0.
 */
export function coverAt(x, y, out = { forest: 0, urban: 0, crop: 0, rock: 0 }) {
  const g = ready ? gridAt('cover', x, y) : null;
  if (!g) {
    out.forest = out.urban = out.crop = out.rock = 0;
    return out;
  }
  const fx = (x - g.x0) / g.cell - 0.5;
  const fy = (y - g.y0) / g.cell - 0.5;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const u = fx - ix;
  const v = fy - iy;
  const a = cellByte(g, ix, iy);
  const b = cellByte(g, ix + 1, iy);
  const c = cellByte(g, ix, iy + 1);
  const d = cellByte(g, ix + 1, iy + 1);
  const mix = (f) => (f(a) * (1 - u) + f(b) * u) * (1 - v) + (f(c) * (1 - u) + f(d) * u) * v;
  out.forest = mix(F);
  out.urban = mix(U);
  out.crop = mix(C);
  out.rock = mix(R);
  return out;
}

/** Zellgröße des Bedeckungsrasters bei (x, y) in Karteneinheiten (0 ohne Daten). */
export function coverCell(x, y) {
  const g = ready ? gridAt('cover', x, y) : null;
  return g ? g.cell : 0;
}

// --- ein ganzes Gitter von Stellen auf einmal (landpaint.js) ------------------------------------------------------
// Welche Zellen eine Stelle braucht und wie weit sie zwischen ihnen liegt, hängt in jeder Richtung nur an einer der
// beiden Koordinaten, und mehrere Zeilen nebeneinander liegen meist zwischen denselben beiden Zeilen des Rasters. Beides
// nur einmal gerechnet statt für jede der gut 17.000 Stellen eines Stücks der Navi-Karte, liefern heightGrid und
// coverGrid dieselben Zahlen wie heightAt und coverAt (landschaft-test) in einem Bruchteil der Zeit.

/** Die Stellen V einer Richtung auf einem Raster mit n Zellen ab v0: drin (mit rand Zellen Rand), Zelle davor und dahinter, Anteil der hinteren. */
function achse(V, v0, cell, n, rand) {
  const m = V.length;
  const A = { drin: new Uint8Array(m), i0: new Int32Array(m), i1: new Int32Array(m), t: new Float64Array(m) };
  const fest = (k) => (k < 0 ? 0 : k >= n ? n - 1 : k);
  for (let i = 0; i < m; i++) {
    const f = (V[i] - v0) / cell;
    const k = Math.floor(f - 0.5);
    A.drin[i] = f >= rand && f < n - rand ? 1 : 0;
    A.i0[i] = fest(k);
    A.i1[i] = fest(k + 1);
    A.t[i] = f - 0.5 - k;
  }
  return A;
}

/**
 * Die Raster einer Art an den Stellen (X[i], Y[j]), bilinear zwischen den Zellmitten: outs[k][j * X.length + i] aus den
 * Werten der Tafel tafeln[k] (Byte der Zelle → Zahl), 0 ohne Daten. Das feine Raster, wo es reicht, sonst das grobe
 * (wie gridAt). zelle (wenn gegeben): die Zellgröße dort. Liefert die Zellgrößen, die vorkommen (leer: nirgends Daten).
 */
function gitter(kind, X, Y, tafeln, outs, zelle = null) {
  const nx = X.length;
  const da = [];
  for (const o of outs) o.fill(0);
  if (zelle) zelle.fill(0);
  let vorX = null; // hier gilt schon das feine Raster (Spalten, Zeilen)
  let vorY = null;
  for (const [q, rand] of [
    ['A', 1],
    ['B', 0],
  ]) {
    const g = ready ? G[kind + q] : null;
    if (!g) continue;
    const x = achse(X, g.x0, g.cell, g.w, rand);
    const y = achse(Y, g.y0, g.cell, g.h, rand);
    const rest = vorX && x.drin.map((d, i) => (d && !vorX[i] ? 1 : 0));
    // je Tafel die beiden Zeilen des Rasters um die Stelle, waagerecht gemischt
    const Z = tafeln.map(() => [new Float64Array(nx), new Float64Array(nx)]);
    const zeile = (T, r, out) => {
      const { i0, i1, t } = x;
      const a = g.a;
      for (let i = 0, r0 = r * g.w; i < nx; i++) out[i] = T[a[r0 + i0[i]]] * (1 - t[i]) + T[a[r0 + i1[i]]] * t[i];
    };
    let y0 = -1;
    let y1 = -1;
    let n = 0;
    for (let j = 0; j < Y.length; j++) {
      if (!y.drin[j]) continue;
      const frei = vorY && vorY[j] ? rest : x.drin;
      if (!frei.includes(1)) continue;
      n++;
      if (y.i0[j] !== y0 || y.i1[j] !== y1) {
        const weiter = y.i0[j] === y1;
        y0 = y.i0[j];
        y1 = y.i1[j];
        tafeln.forEach((T, k) => {
          if (weiter) Z[k].reverse();
          else zeile(T, y0, Z[k][0]);
          zeile(T, y1, Z[k][1]);
        });
      }
      const v = y.t[j];
      for (let k = 0; k < outs.length; k++) {
        const out = outs[k];
        const [oben, unten] = Z[k];
        for (let i = 0, o = j * nx; i < nx; i++, o++) if (frei[i]) out[o] = oben[i] * (1 - v) + unten[i] * v;
      }
      if (zelle) for (let i = 0, o = j * nx; i < nx; i++, o++) if (frei[i]) zelle[o] = g.cell;
    }
    if (n) da.push(g.cell);
    vorX = x.drin;
    vorY = y.drin;
  }
  return da;
}

const tafel = (f) => Float64Array.from({ length: 256 }, (_, b) => f(b));
const HOEHE = [tafel(hOf)];
const DECKE = [tafel(F), tafel(U), tafel(R)];
/** Geländehöhen (heightAt) und Zellgrößen (heightCell) an den Stellen (X[i], Y[j]); liefert die Zellgrößen, die vorkommen. */
export const heightGrid = (X, Y, out, zelle = null) => gitter('dem', X, Y, HOEHE, [out], zelle);
/** Landbedeckung (coverAt) an den Stellen (X[i], Y[j]): Wald, Siedlung, Fels und Eis. */
export const coverGrid = (X, Y, forest, urban, rock) => gitter('cover', X, Y, DECKE, [forest, urban, rock]);
