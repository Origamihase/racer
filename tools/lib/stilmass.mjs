// Stil-Kennzahlen eines Bilds, Paket P0 des Umbaus zu „Stylized 3D“ (Phase 1 vom 09.12.2026: Ist-Diagnose, Styleguide
// und Phasenplan). Gemessen wird im Farbraum OKLab: Helligkeit L von 0 bis 1, Buntheit C (Abstand vom Grau). Es sind
// dieselben Formeln wie in der Analyse der Phase 1, damit die Zahlen jedes Pakets mit ihr vergleichbar bleiben:
//
//   L50, L95   Median und 95. Perzentil der Helligkeit: wie hell das Bild im Ganzen ist, wie hell seine hellsten Teile
//   schwarz    Anteil fast schwarzer Pixel (L unter 0,25): zugelaufene Schatten, vor allem im Cockpit
//   satt       Anteil sehr satter Pixel (C über 0,15)
//   C          mittlere Buntheit aller Pixel
//   wiese      Anteil Wiesengrün (Farbton 110 bis 160° bei C über 0,06), dazu seine mittlere Buntheit, sein mittlerer
//              Farbton und seine mittlere Helligkeit (wieseC, wieseH, wieseL)
//   rauschen   mittlerer Betrag des Laplace der Helligkeit (vier Nachbarn) × 100: Körnung und unruhige Flächen
//
// Hier wird nur gemessen. Was Ziel ist, steht in ZIEL (Styleguide der Phase 1); der Bilderbogen
// (tools/bilderbogen.mjs) stellt die Zahlen von main und Pull Request nebeneinander.

/** Ziele nach Phase 2 laut Styleguide: L50 der Außenansichten bei Sonne, höchstens L95, fast schwarz im Cockpit … */
export const ZIEL = {
  L50aussen: [0.64, 0.72],
  L95: 0.88,
  schwarzCockpit: 0.03,
  schwarzRegen: 0.06,
  satt: 0.04,
  wieseC: [0.09, 0.11],
  wieseH: [122, 128],
};

// Grenzen der Zählungen (wie in der Phase 1)
const SCHWARZ = 0.25;
const SATT = 0.15;
const WIESE = { h0: 110, h1: 160, c: 0.06 };
// Helligkeit in Stufen von 0,001 für Median und Perzentil
const STUFEN = 1000;

// sRGB-Wert (0…255) → linear
const LIN = new Float64Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LIN[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/**
 * Ein sRGB-Farbwert (Bytes 0…255) in OKLab: schreibt [L, a, b] nach aus und gibt aus zurück. (Ohne neues Objekt je
 * Pixel: messe ruft das für jedes Pixel eines Bilds.)
 */
export function oklab(r8, g8, b8, aus = new Float64Array(3)) {
  const r = LIN[r8];
  const g = LIN[g8];
  const b = LIN[b8];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  aus[0] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  aus[1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  aus[2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return aus;
}

/** Farbton in Grad (0 bis 360) aus a und b von OKLab. */
export const farbton = (a, b) => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;

/** Leere Summen: Messungen mehrerer Bilder oder Ausschnitte lassen sich addieren (summe). */
function leer() {
  return { n: 0, stufen: new Float64Array(STUFEN + 1), schwarz: 0, satt: 0, C: 0, wiese: 0, wieseC: 0, wieseH: 0, wieseL: 0, lap: 0, lapN: 0 };
}

/**
 * Misst einen Ausschnitt eines Bilds { w, h, data (RGBA, Zeilen von oben) }: die Spalten x0 bis x1 (ohne x1) über die
 * ganze Höhe. Gibt Summen zurück, die kennzahlen() in Kennzahlen umrechnet und summe() über viele Bilder addiert.
 */
export function messe(b, x0 = 0, x1 = b.w) {
  const m = leer();
  const w = x1 - x0;
  const L = new Float64Array(w * b.h);
  const lab = new Float64Array(3);
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < w; x++) {
      const k = (y * b.w + x0 + x) * 4;
      oklab(b.data[k], b.data[k + 1], b.data[k + 2], lab);
      const ll = lab[0];
      const a = lab[1];
      const bb = lab[2];
      const c = Math.sqrt(a * a + bb * bb);
      L[y * w + x] = ll;
      m.stufen[Math.min(STUFEN, Math.max(0, Math.floor(ll * STUFEN)))]++;
      if (ll < SCHWARZ) m.schwarz++;
      if (c > SATT) m.satt++;
      m.C += c;
      if (c > WIESE.c) {
        const h = farbton(a, bb);
        if (h > WIESE.h0 && h < WIESE.h1) {
          m.wiese++;
          m.wieseC += c;
          m.wieseH += h;
          m.wieseL += ll;
        }
      }
    }
  }
  m.n = w * b.h;
  for (let y = 1; y < b.h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      m.lap += Math.abs(4 * L[i] - L[i - w] - L[i + w] - L[i - 1] - L[i + 1]);
    }
  }
  m.lapN = Math.max(0, (w - 2) * (b.h - 2));
  return m;
}

/** Summe mehrerer Messungen (jedes Pixel zählt gleich). */
export function summe(liste) {
  const m = leer();
  for (const x of liste) {
    for (const k of Object.keys(m)) {
      if (k === 'stufen') for (let i = 0; i <= STUFEN; i++) m.stufen[i] += x.stufen[i];
      else m[k] += x[k];
    }
  }
  return m;
}

/** Helligkeit, unter der der Anteil q der Pixel liegt (Mitte der Stufe). */
function perzentil(m, q) {
  const ziel = q * m.n;
  let sum = 0;
  for (let i = 0; i <= STUFEN; i++) {
    sum += m.stufen[i];
    if (sum >= ziel) return Math.min(1, (i + 0.5) / STUFEN);
  }
  return 1;
}

/** Kennzahlen aus Summen (siehe oben). Ohne Wiesengrün im Bild sind wieseC, wieseH und wieseL null. */
export function kennzahlen(m) {
  if (!m.n) return null;
  const g = m.wiese;
  return {
    L50: perzentil(m, 0.5),
    L95: perzentil(m, 0.95),
    schwarz: m.schwarz / m.n,
    satt: m.satt / m.n,
    C: m.C / m.n,
    wiese: g / m.n,
    wieseC: g ? m.wieseC / g : null,
    wieseH: g ? m.wieseH / g : null,
    wieseL: g ? m.wieseL / g : null,
    rauschen: m.lapN ? (m.lap / m.lapN) * 100 : 0,
  };
}

/** Kennzahlen eines Bilds oder seiner Spalten x0 bis x1. */
export const stilmass = (b, x0, x1) => kennzahlen(messe(b, x0, x1));
