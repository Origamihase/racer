// Kleiner Zeichner für die Prüfstände der Formen (tools/formen-test.mjs): zeichnet einen Bereich des Index einer
// Geometrie aus einer Richtung, ohne Grafikkarte, und beleuchtet ihn wie die Welt bei schönem Wetter (src/world/
// light.js: Sonne und Himmelslicht auf einer matten Fläche). Daraus lassen sich Umriss und mittlere Farbe zweier Formen
// desselben Dings vergleichen (nah gegen mittel gegen fern, src/world/kit/nature.js): Was sich beim Wechsel der Form
// im Bild ändern würde, steht dann als Zahl da.
// Gezeichnet wird parallel (ab 100 m Entfernung macht die Perspektive an einem Baum nichts mehr aus), Rückseiten
// fallen weg wie im Spiel.
import { LIGHT } from '../../src/world/light.js';

const SUN = [0.52, 0.6, 0.6]; // Richtung zur Sonne im Kartenrahmen (src/world/sky.js sunDirMap): 37° über dem Horizont
const SUN_UP = SUN[1] / Math.hypot(...SUN);

/**
 * geo: BufferGeometry mit position, normal, color und Index; span: { start, count } im Index.
 * blick: Richtung, aus der die Kamera schaut (Grad um die Hochachse), hoch: so viele Grad schaut sie von oben herab;
 * sonne: Winkel der Sonne zur Blickrichtung (Grad um die Hochachse; 180: im Rücken der Kamera, 0: Gegenlicht).
 * box: [x0, y0, x1, y1] in Metern quer und hoch, ppm: Bildpunkte je Meter.
 * Ergebnis: { w, h, tief (Float32, Infinity = leer), rgb (Float32, linear), n (belegte Punkte) }.
 */
export function formbild(geo, span, { blick = 0, hoch = 0, sonne = 135, box, ppm = 16 }) {
  const P = geo.attributes.position;
  const N = geo.attributes.normal;
  const C = geo.attributes.color;
  const I = geo.index.array;
  const [x0, y0, x1, y1] = box;
  const w = Math.max(1, Math.ceil((x1 - x0) * ppm));
  const h = Math.max(1, Math.ceil((y1 - y0) * ppm));
  const tief = new Float32Array(w * h).fill(Infinity);
  const rgb = new Float32Array(w * h * 3);
  const a = (blick * Math.PI) / 180;
  const e = (hoch * Math.PI) / 180;
  // Kamera: rechts R, oben U, in die Tiefe V (von der Kamera weg)
  const R = [Math.cos(a), 0, -Math.sin(a)];
  const V = [-Math.sin(a) * Math.cos(e), -Math.sin(e), -Math.cos(a) * Math.cos(e)];
  const U = [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)];
  // Sonne: um die Hochachse zur Blickrichtung gedreht (die Kamera steht bei −V)
  const s = a + ((sonne - 180) * Math.PI) / 180;
  const cu = Math.sqrt(1 - SUN_UP * SUN_UP);
  const L = [Math.sin(s) * cu, SUN_UP, Math.cos(s) * cu];
  const F = LIGHT.fair;
  const dot = (p, q, i) => p.getX(i) * q[0] + p.getY(i) * q[1] + p.getZ(i) * q[2];
  let n = 0;
  for (let t = span.start; t < span.start + span.count; t += 3) {
    const ia = I[t];
    const ib = I[t + 1];
    const ic = I[t + 2];
    const ax = (dot(P, R, ia) - x0) * ppm;
    const ay = (dot(P, U, ia) - y0) * ppm;
    const bx = (dot(P, R, ib) - x0) * ppm;
    const by = (dot(P, U, ib) - y0) * ppm;
    const cx = (dot(P, R, ic) - x0) * ppm;
    const cy = (dot(P, U, ic) - y0) * ppm;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (area <= 0) continue; // Rückseite
    const az = dot(P, V, ia);
    const bz = dot(P, V, ib);
    const cz = dot(P, V, ic);
    const px0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const px1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const py0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const py1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let py = py0; py <= py1; py++) {
      for (let px = px0; px <= px1; px++) {
        const x = px + 0.5;
        const y = py + 0.5;
        const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        const wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * az + wb * bz + wc * cz;
        const o = py * w + px;
        if (z >= tief[o]) continue;
        if (tief[o] === Infinity) n++;
        tief[o] = z;
        let nx = wa * N.getX(ia) + wb * N.getX(ib) + wc * N.getX(ic);
        let ny = wa * N.getY(ia) + wb * N.getY(ib) + wc * N.getY(ic);
        let nz = wa * N.getZ(ia) + wb * N.getZ(ib) + wc * N.getZ(ic);
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * F.sun;
        const up = 0.5 * ny + 0.5;
        for (let k = 0; k < 3; k++) {
          const col = wa * C.getComponent(ia, k) + wb * C.getComponent(ib, k) + wc * C.getComponent(ic, k);
          rgb[o * 3 + k] = (col * (lit * F.sunColor[k] + F.hemi * (F.ground[k] + (F.sky[k] - F.ground[k]) * up))) / Math.PI;
        }
      }
    }
  }
  return { w, h, tief, rgb, n };
}

/** Helligkeit (Y, linear) eines Farbwerts. */
export const hell = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * Zwei Bilder desselben Ausschnitts vergleichen: Fläche von b im Verhältnis zu a, Anteil der Punkte, die nur eins von
 * beiden belegt (an der Fläche von a), mittlere Farbe (linear) und Helligkeit beider, höchster belegter Punkt.
 */
export function vergleich(a, b) {
  let nur = 0;
  const sa = [0, 0, 0];
  const sb = [0, 0, 0];
  for (let o = 0; o < a.w * a.h; o++) {
    const ia = a.tief[o] !== Infinity;
    const ib = b.tief[o] !== Infinity;
    if (ia !== ib) nur++;
    for (let k = 0; k < 3; k++) {
      if (ia) sa[k] += a.rgb[o * 3 + k];
      if (ib) sb[k] += b.rgb[o * 3 + k];
    }
  }
  const ma = sa.map((v) => v / Math.max(1, a.n));
  const mb = sb.map((v) => v / Math.max(1, b.n));
  return { flaeche: b.n / Math.max(1, a.n), nur: nur / Math.max(1, a.n), farbeA: ma, farbeB: mb, hell: hell(...mb) / Math.max(1e-9, hell(...ma)) };
}
