// Kleiner Zeichner für die Prüfstände der Formen (tools/formen-test.mjs): zeichnet einen Bereich des Index einer
// Geometrie aus einer Richtung, ohne Grafikkarte, und beleuchtet ihn wie die Welt bei schönem Wetter (src/world/
// light.js: Sonne und Himmelslicht auf einer matten Fläche). Daraus lassen sich Umriss und mittlere Farbe zweier Formen
// desselben Dings vergleichen (nah gegen mittel gegen fern, src/world/kit/nature.js): Was sich beim Wechsel der Form
// im Bild ändern würde, steht dann als Zahl da.
// Gezeichnet wird parallel (ab 100 m Entfernung macht die Perspektive an einem Baum nichts mehr aus), Rückseiten
// fallen weg wie im Spiel. Trägt die Geometrie cwForm (Paket B3, src/curve.js WEICH), schattiert der Zeichner wie die
// weichen Materialien des Spiels: weicher Übergang und Kantenlicht, wo eine Ecke organisch ist, Kontakt-AO am Fuß.
import { LIGHT } from '../../src/world/light.js';
import { WEICH, weichheit } from '../../src/curve.js';

const SUN = [0.52, 0.6, 0.6]; // Richtung zur Sonne im Kartenrahmen (src/world/sky.js sunDirMap): 37° über dem Horizont
const SUN_UP = SUN[1] / Math.hypot(...SUN);

/**
 * geo: BufferGeometry mit position, normal, color und Index; span: { start, count } im Index. Trägt sie dazu das
 * Attribut leuchten (was eine Ecke von selbst leuchtet, linear; Rücklichter), kommt es zum beleuchteten Wert dazu.
 * blick: Richtung, aus der die Kamera schaut (Grad um die Hochachse), hoch: so viele Grad schaut sie von oben herab;
 * sonne: Winkel der Sonne zur Blickrichtung (Grad um die Hochachse; 180: im Rücken der Kamera, 0: Gegenlicht).
 * box: [x0, y0, x1, y1] in Metern quer und hoch, ppm: Bildpunkte je Meter.
 * stufe (m, sonst 0): die Tiefe so grob, wie das Bild des Spiels sie in der Ferne hält. Dort misst die Grafikkarte sie
 * in Schritten (24 Bit, nahe Ebene 0,25 m: im Abstand z rund z² / (0,25 · 2²⁴), auf 600 m knapp 9 cm) und rechnet sie
 * auch nur auf etwa einen Schritt genau. Liegen zwei Flächen weniger als einen Schritt hintereinander, ist offen,
 * welche stehen bleibt. Hier die beiden ungünstigsten Fälle: Die Fläche, die später im Index steht, überschreibt jede,
 * die weniger als einen Schritt vor ihr liegt (im Spiel, wenn beide in denselben Schritt fallen) – oder, mit frueh,
 * sie verliert gegen jede, vor der sie weniger als einen Schritt liegt (im Spiel durch das Rauschen der Rechnung).
 * lagen: Trägt die Geometrie das Attribut lage (src/models/fernform.js: 1 aufgesetzt, 0 Grund, −1 zurückgesetzt),
 * rückt jede Fläche bei grober Tiefe um lage mal so viele Schritte zum Auge, wie es das Material der Fernform tut
 * (LAGE_STUFEN).
 * Trägt sie ein zweites Farbattribut color2, entsteht in einem Durchgang ein zweites Bild derselben Form in diesen
 * Grundfarben (rgb2: gleiche Flächen, gleiches Licht – für dasselbe Fahrzeug in einer anderen Wagenfarbe).
 * versatz: [quer, hoch] in Rasterpunkten (−0,5 … 0,5): Jeder Punkt wird um so viel neben seiner Mitte abgetastet.
 * Mehrere Bilder mit verschiedenem Versatz ergeben zusammen ein feineres Raster (schmale Bänder zählen dann nach
 * ihrer Fläche, nicht danach, ob eine Rasterzeile sie gerade trifft).
 * Ergebnis: { w, h, tief (Float32, Infinity = leer), rgb (Float32, linear), rgb2 (oder null), n (belegte Punkte) }.
 */
export function formbild(geo, span, { stufe = 0, frueh = false, lagen = 0, ...sicht }) {
  return formbilder(geo, span, sicht, [{ stufe, frueh, lagen }])[0];
}

/**
 * Wie formbild, aber mehrere Bilder derselben Ansicht in einem Durchgang: faelle [{ stufe, frueh, lagen }, …], je Fall
 * ein Bild (dieselben Flächen, dasselbe Licht, nur die Tiefe anders gerechnet).
 */
export function formbilder(geo, span, { blick = 0, hoch = 0, sonne = 135, box, ppm = 16, versatz = null }, faelle) {
  const P = geo.attributes.position;
  const N = geo.attributes.normal;
  const C = geo.attributes.color;
  const C2 = geo.attributes.color2 || null;
  const E = geo.attributes.leuchten || null;
  const CF = geo.attributes.cwForm || null;
  const I = geo.index.array;
  const [x0, y0, x1, y1] = box;
  const vx = 0.5 + (versatz ? versatz[0] : 0);
  const vy = 0.5 + (versatz ? versatz[1] : 0);
  const w = Math.max(1, Math.ceil((x1 - x0) * ppm));
  const h = Math.max(1, Math.ceil((y1 - y0) * ppm));
  // je Fall: Schritt der Tiefe, welcher ungünstige Fall, Vorrücken je Lage; sein Bild; die Tiefe der drei Ecken
  const nB = faelle.length;
  const stufeB = faelle.map((f) => f.stufe || 0);
  const fruehB = faelle.map((f) => !!f.frueh);
  const lageB = faelle.map((f) => ((f.stufe || 0) > 0 && (f.lagen || 0) > 0 && geo.attributes.lage) || null);
  const lagenB = faelle.map((f) => f.lagen || 0);
  const tiefB = faelle.map(() => new Float32Array(w * h).fill(Infinity));
  const rgbB = faelle.map(() => new Float32Array(w * h * 3));
  const rgb2B = faelle.map(() => (C2 ? new Float32Array(w * h * 3) : null));
  const nPunkte = new Int32Array(nB);
  const azB = new Float64Array(nB);
  const bzB = new Float64Array(nB);
  const czB = new Float64Array(nB);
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
  const farbe = [0, 0, 0];
  const farbe2 = [0, 0, 0];
  // Werte der drei Ecken des Dreiecks, das gerade gezeichnet wird (erst geholt, wenn ein Punkt von ihm stehen bleibt):
  // Normale, Grundfarbe, zweite Grundfarbe, Leuchten – je Ecke drei
  const eN = new Float64Array(9);
  const eC = new Float64Array(9);
  const eC2 = new Float64Array(9);
  const eE = new Float64Array(9);
  // je Ecke: Weichheit (0 … 1), Höhe über dem Fuß in Bandbreiten, wie senkrecht die Fläche steht (wie im Shader: je
  // Ecke gerechnet, über das Dreieck gemittelt)
  const eF = new Float64Array(9);
  const klemm = (v) => Math.min(1, Math.max(0, v));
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
    for (let q = 0; q < nB; q++) {
      // (aufgesetzt ist eine Fläche als Ganzes: Die Lage der ersten Ecke gilt)
      const vor = lageB[q] ? lageB[q].getX(ia) * lagenB[q] * stufeB[q] : 0;
      azB[q] = az - vor;
      bzB[q] = bz - vor;
      czB[q] = cz - vor;
    }
    const px0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
    const px1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
    const py0 = Math.max(0, Math.floor(Math.min(ay, by, cy)));
    const py1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
    let geholt = false;
    for (let py = py0; py <= py1; py++) {
      for (let px = px0; px <= px1; px++) {
        const x = px + vx;
        const y = py + vy;
        const wa = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area;
        const wb = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
        const wc = 1 - wa - wb;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const o = py * w + px;
        let gefaerbt = false;
        for (let q = 0; q < nB; q++) {
          const z = wa * azB[q] + wb * bzB[q] + wc * czB[q];
          const tief = tiefB[q];
          const stufe = stufeB[q];
          if (stufe > 0 ? (fruehB[q] ? z >= tief[o] - stufe : z > tief[o] + stufe) : z >= tief[o]) continue;
          if (tief[o] === Infinity) nPunkte[q]++;
          // (bei grober Tiefe bleibt die vorderste stehen: Wer mehr als einen Schritt hinter ihr liegt, verliert)
          tief[o] = Math.min(z, tief[o]);
          if (!gefaerbt) {
            gefaerbt = true;
            if (!geholt) {
              geholt = true;
              [ia, ib, ic].forEach((i, ecke) => {
                for (let k = 0; k < 3; k++) {
                  eN[ecke * 3 + k] = N.getComponent(i, k);
                  eC[ecke * 3 + k] = C.getComponent(i, k);
                  if (C2) eC2[ecke * 3 + k] = C2.getComponent(i, k);
                  if (E) eE[ecke * 3 + k] = E.getComponent(i, k);
                }
                if (CF) {
                  const org = weichheit(CF.getX(i));
                  eF[ecke * 3] = org;
                  eF[ecke * 3 + 1] = CF.getX(i) - 100000 * org;
                  eF[ecke * 3 + 2] = 1 - Math.max(N.getY(i), 0);
                }
              });
            }
            let nx = wa * eN[0] + wb * eN[3] + wc * eN[6];
            let ny = wa * eN[1] + wb * eN[4] + wc * eN[7];
            let nz = wa * eN[2] + wb * eN[5] + wc * eN[8];
            const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            nx /= len;
            ny /= len;
            nz /= len;
            const cos = nx * L[0] + ny * L[1] + nz * L[2];
            let lit = Math.max(0, cos) * F.sun;
            let rand = 0;
            let fuss = 1;
            if (CF) {
              // wie RE_Direct_Weich und WEICH_FUSS in src/curve.js (der Blick kommt von −V)
              const org = wa * eF[0] + wb * eF[3] + wc * eF[6];
              const cw = WEICH.wrap * org;
              lit = klemm((cos + cw) / (1 + cw)) * F.sun;
              const cv = (1 - klemm(-(nx * V[0] + ny * V[1] + nz * V[2]))) ** 2;
              rand = WEICH.rim * org * cv * cv * klemm(cos * 2 + 0.3) * F.sun;
              const hf = klemm(wa * eF[1] + wb * eF[4] + wc * eF[7]);
              const cf = 1 - hf * hf * (3 - 2 * hf);
              fuss = 1 - WEICH.fuss * cf * cf * (wa * eF[2] + wb * eF[5] + wc * eF[8]);
            }
            const up = 0.5 * ny + 0.5;
            for (let k = 0; k < 3; k++) {
              const col = (wa * eC[k] + wb * eC[3 + k] + wc * eC[6 + k]) * fuss;
              const selbst = E ? wa * eE[k] + wb * eE[3 + k] + wc * eE[6 + k] : 0;
              const licht = (lit + rand * WEICH.farbe[k]) * F.sunColor[k] + F.hemi * (F.ground[k] + (F.sky[k] - F.ground[k]) * up);
              farbe[k] = (col * licht) / Math.PI + selbst;
              if (C2) farbe2[k] = ((wa * eC2[k] + wb * eC2[3 + k] + wc * eC2[6 + k]) * fuss * licht) / Math.PI + selbst;
            }
          }
          const rgb = rgbB[q];
          rgb[o * 3] = farbe[0];
          rgb[o * 3 + 1] = farbe[1];
          rgb[o * 3 + 2] = farbe[2];
          if (C2) {
            const rgb2 = rgb2B[q];
            rgb2[o * 3] = farbe2[0];
            rgb2[o * 3 + 1] = farbe2[1];
            rgb2[o * 3 + 2] = farbe2[2];
          }
        }
      }
    }
  }
  return faelle.map((_, q) => ({ w, h, tief: tiefB[q], rgb: rgbB[q], rgb2: rgb2B[q], n: nPunkte[q] }));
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
