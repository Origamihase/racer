// Form des Tesla von außen (Model 3, Baujahr 2021, ohne Markenlogo). Eine einzige Fläche für den ganzen Wagen: die
// Nullstelle von form(u, x, y). Bleche, Glas, Leuchten, Fugen und Leisten sind Ausschnitte dieser Fläche, deshalb passt
// überall Kante auf Kante, und die Normalen (Ableitung der Form) sind auch dort glatt, wo das Netz grob ist.
//
// u läuft vom Bug (0) zum Heck (L), z = u − L / 2; x quer (die Form ist links und rechts gleich, |x|), y Höhe über der
// Straße. Maße des echten Wagens: 4694 × 1849 × 1443 mm, Radstand 2875, Überhang vorn 841 mm.

export const L = 4.69;
/** Radmitten (u), Höhe der Achsen, Radius der Radläufe. */
export const ACHSE = [0.84, 3.715];
export const ACHSE_Y = 0.335;
export const LAUF_R = 0.372;
export const uToZ = (u) => u - L / 2;

const { abs, min, max, sqrt, pow } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const stufe = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

/** Kubischer Spline durch [[u, v], …], zweimal stetig ableitbar (keine Knicke im Spiegelbild); außerhalb geradlinig. */
export function spline(p) {
  const n = p.length;
  const m = new Array(n).fill(0);
  const c = new Array(n).fill(0);
  const d = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const h0 = p[i][0] - p[i - 1][0];
    const h1 = p[i + 1][0] - p[i][0];
    const b = 2 * (h0 + h1) - h0 * c[i - 1];
    c[i] = h1 / b;
    d[i] = (6 * ((p[i + 1][1] - p[i][1]) / h1 - (p[i][1] - p[i - 1][1]) / h0) - h0 * d[i - 1]) / b;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  // je Abschnitt ein Polynom in t = u − Anfang: a + t · (b + t · (c + t · d)); davor und dahinter eine Gerade
  const X = new Float64Array(n);
  const K = new Float64Array(4 * (n + 1));
  for (let i = 0; i < n; i++) {
    X[i] = p[i][0];
    if (i === n - 1) continue;
    const h = p[i + 1][0] - p[i][0];
    K.set([p[i][1], (p[i + 1][1] - p[i][1]) / h - (h * (2 * m[i] + m[i + 1])) / 6, m[i] / 2, (m[i + 1] - m[i]) / (6 * h)], 4 * i + 4);
  }
  K.set([p[0][1], K[5]], 0);
  {
    const h = p[n - 1][0] - p[n - 2][0];
    const [, sb, sc, sd] = K.slice(4 * n - 4, 4 * n);
    K.set([p[n - 1][1], sb + h * (2 * sc + 3 * h * sd)], 4 * n);
  }
  let j = 0; // Abschnitt des letzten Aufrufs: der nächste liegt meist gleich daneben
  return (u) => {
    while (j < n && u >= X[j]) j++;
    while (j > 0 && u < X[j - 1]) j--;
    const t = u - X[j ? j - 1 : 0];
    const k = 4 * j;
    return K[k] + t * (K[k + 1] + t * (K[k + 2] + t * K[k + 3]));
  };
}

/** Weiches Maximum und Minimum: runden die Kante zwischen zwei Flächen auf der Breite k (zweimal stetig). */
const rundMax = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return max(a, b) + (h * h * h * k) / 6;
};
const rundMin = (a, b, k) => -rundMax(-a, -b, k);

// --- Karosserie ----------------------------------------------------------------------------------------------------
// Bug und Heck in der Mitte (Seitenansicht): u der Fläche in der Höhe y
const bug = spline([[0.12, 0.12], [0.17, 0.05], [0.22, 0.022], [0.3, 0.007], [0.4, 0.001], [0.5, 0.0], [0.58, 0.004], [0.66, 0.016], [0.74, 0.036], [0.85, 0.07]]);
const heck = spline([[0.12, 4.4], [0.2, 4.51], [0.3, 4.6], [0.4, 4.658], [0.5, 4.684], [0.58, 4.69], [0.66, 4.685], [0.715, 4.664], [0.76, 4.636], [0.82, 4.622], [0.92, 4.62], [1.02, 4.628], [1.1, 4.643], [1.2, 4.66]]);
// Länge der Rundung an den vorderen und hinteren Ecken (Draufsicht) und ihre Fülle
const eckeV = spline([[0.15, 0.6], [0.35, 0.69], [0.55, 0.75], [0.75, 0.86]]);
const eckeH = spline([[0.15, 0.5], [0.45, 0.55], [0.75, 0.6], [1.05, 0.58]]);
const FUELLE_V = 2.3;
const FUELLE_H = 2.5;
// halbe Breite an der breitesten Stelle
const breite = spline([[0, 0.9], [0.5, 0.908], [0.84, 0.914], [1.4, 0.912], [2.3, 0.915], [3.1, 0.92], [3.7, 0.9245], [4.2, 0.915], [4.69, 0.89]]);
// Kamm: Kotflügel vorn, Gürtellinie unter den Fenstern, Schulter hinten
export const kamm = spline([[0, 0.678], [0.1, 0.704], [0.22, 0.737], [0.36, 0.773], [0.55, 0.813], [0.84, 0.858], [1.15, 0.905], [1.45, 0.944], [1.8, 0.965], [2.4, 0.984], [3.0, 1.006], [3.5, 1.034], [3.9, 1.058], [4.3, 1.064], [4.69, 1.05]]);
// Einzug der Flanke gegen die breiteste Stelle: oben ab der Schulter (Höhe unter dem Kamm), unten bis zum Schweller. Beide
// beginnen ohne Knick, sonst springt dort das Spiegelbild
const einzugOben = spline([[-0.27, 0], [-0.235, 0.0001], [-0.2, 0.0009], [-0.16, 0.0046], [-0.115, 0.017], [-0.07, 0.043], [-0.03, 0.08], [0, 0.116], [0.05, 0.185]]);
const einzugUnten = spline([[0.11, 0.16], [0.14, 0.105], [0.17, 0.066], [0.21, 0.034], [0.26, 0.015], [0.32, 0.008], [0.38, 0.013], [0.46, 0.0205], [0.56, 0.018], [0.66, 0.008], [0.73, 0.0009], [0.78, 0]]);
// Die Türen sind unten hohl und fangen dort das Licht. Die Stoßfänger vor und hinter den Rädern sind es nicht: Dort stünden sonst
// noch einmal Bäume im Lack, als dunkler Fleck knapp über der Straße
const einzugEcke = spline([[0.11, 0.16], [0.14, 0.105], [0.17, 0.068], [0.21, 0.04], [0.26, 0.024], [0.32, 0.0155], [0.38, 0.0112], [0.46, 0.0072], [0.56, 0.0036], [0.66, 0.0012], [0.73, 0.0002], [0.78, 0]]);
// Haube in der Mitte, Kofferraumdeckel in der Mitte (mit Abrisskante)
const haube = spline([[0, 0.678], [0.06, 0.693], [0.14, 0.712], [0.28, 0.741], [0.5, 0.783], [0.75, 0.826], [1.0, 0.873], [1.2, 0.914], [1.4, 0.962]]);
const deckel = spline([[3.7, 1.052], [3.95, 1.075], [4.15, 1.086], [4.35, 1.089], [4.5, 1.091], [4.58, 1.099], [4.64, 1.111], [4.72, 1.13]]);

function halbeBreite(u, y, k) {
  const t = y - k;
  let w = breite(u) - (t > -0.27 ? einzugOben(min(t, 0.1)) : 0);
  // hinten steigt die breiteste Stelle mit der Schulter an: Stünde dort ein Stück Blech genau senkrecht, zerfiele der Horizont
  // im Lack in Flecken
  const h = y - rundMax(0, k - 0.985, 0.03) * stufe(0.5, 0.78, y);
  if (h < 0.78) {
    const ecke = u < 2 ? 1 - stufe(0.65, 1.1, u) : stufe(3.5, 3.95, u);
    w -= lerp(einzugUnten(max(0.11, h)), einzugEcke(max(0.11, h)), ecke);
  }
  // Radläufe: Das Blech wölbt sich zur Kante hin nach außen, weich auslaufend. Ein kurzer Wulst spiegelt wie eine Beule
  for (const a of ACHSE) {
    const r = sqrt((u - a) * (u - a) + (y - ACHSE_Y) * (y - ACHSE_Y)) - LAUF_R;
    if (r < 0.3) w += 0.013 * (1 - max(-0.03, r) / 0.3) ** 3;
  }
  return w;
}

/** Oberseite: Haube zwischen den Kotflügeln, Brüstung unter den Fenstern, Kofferraumdeckel. */
function oben(u, x, k) {
  if (u < 1.6) {
    const zu = stufe(1.3, 1.55, u);
    return lerp(lerp(min(haube(u), k + 0.05), k, zu), k, stufe(0.3, 0.74, x)) - 0.12 * max(0, x - 0.74) ** 2 * (1 - zu);
  }
  if (u < 3.55) return k;
  const d = deckel(max(3.7, u));
  const seit = lerp(d, k - 0.01, stufe(0.34, 0.86, x));
  return lerp(k, seit, stufe(3.55, 3.95, u));
}
const kanteOben = spline([[0, 0.07], [0.2, 0.09], [0.6, 0.13], [1.2, 0.1], [1.6, 0.03], [3.3, 0.03], [3.7, 0.1], [4.0, 0.2], [4.4, 0.2], [4.69, 0.12]]);

/** Karosserie ohne Fensterhaus: < 0 innen. */
export function karosserie(u, x, y) {
  x = abs(x);
  const k = kamm(u);
  const w = halbeBreite(u, y, k);
  let q = pow(x / w, u < 2.3 ? FUELLE_V : FUELLE_H);
  let seite;
  // (die Ecken setzen weich an, sonst knickt dort das Spiegelbild)
  if (u < 1.25) {
    q += pow(rundMax(0, 1 - (u - bug(y)) / eckeV(y), 0.2), FUELLE_V);
    seite = w * (pow(q, 1 / FUELLE_V) - 1);
  } else if (u > 3.75) {
    q += pow(rundMax(0, 1 - (heck(y) - u) / eckeH(y), 0.2), FUELLE_H);
    seite = w * (pow(q, 1 / FUELLE_H) - 1);
  } else seite = x - w;
  return rundMax(seite, y - oben(u, x, k), rundMax(0.02, kanteOben(u), 0.02));
}

// --- Fensterhaus ---------------------------------------------------------------------------------------------------
// Frontscheibe, Glasdach und Heckscheibe in der Mitte (Seitenansicht)
export const dachlinie = spline([[1.0, 0.826], [1.2, 0.933], [1.4, 1.038], [1.6, 1.138], [1.8, 1.232], [2.0, 1.315], [2.15, 1.37], [2.3, 1.406], [2.5, 1.434], [2.7, 1.443], [2.9, 1.438], [3.1, 1.42], [3.3, 1.388], [3.55, 1.328], [3.8, 1.246], [4.0, 1.162], [4.14, 1.09], [4.3, 0.96], [4.5, 0.7]]);
// halbe Breite am Fuß der Seitenscheiben
const fuss = spline([[1.2, 0.735], [1.5, 0.768], [1.9, 0.792], [2.4, 0.803], [2.9, 0.797], [3.3, 0.772], [3.7, 0.728], [4.1, 0.67], [4.4, 0.62]]);
export const seitenscheibe = (u, y) => {
  const h = max(-0.03, y - kamm(u));
  return fuss(u) - 0.4 * h - (h > 0 ? 0.4 * h * h : 0);
};
export function dach(u, x) {
  const q = (x / 0.7) ** 2;
  const us = u - q * lerp(0.13, -0.17, stufe(1.9, 3.3, u));
  return dachlinie(us) - 0.075 * q - 0.02 * q * q;
}
/** Fensterhaus ohne Karosserie: < 0 innen. */
export const haus = (u, x, y) => rundMax((x - seitenscheibe(u, y)) * 0.92, (y - dach(u, x)) * 0.93, 0.075);

/** Die Form: < 0 innen, 0 auf der Fläche, > 0 draußen (in der Nähe der Fläche ungefähr der Abstand in m). */
export function form(u, x, y) {
  x = abs(x);
  const k = karosserie(u, x, y);
  if (u < 1.0 || u > 4.45 || y < 0.8) return k;
  // hinten geht die C-Säule in einem weichen Bogen in die Schulter über, unter der Heckscheibe bleibt die Kante scharf
  return rundMin(k, haus(u, x, y), lerp(0.012, 0.16, stufe(3.45, 4.0, u) * stufe(0.3, 0.62, x)));
}

// --- Punkte auf der Fläche -----------------------------------------------------------------------------------------
/** Nullstelle von f auf dem Strahl von außen (o) nach innen (Richtung d, höchstens lang): der Weg t. */
export function treffer(f, ou, ox, oy, du, dx, dy, lang) {
  let a = 0;
  let fa = f(ou, ox, oy);
  if (fa <= 0) return 0;
  let b = 0;
  let fb = fa;
  // in Schritten hinein (der Wert sagt, wie weit es ungefähr noch ist), bis das Vorzeichen wechselt
  for (let i = 0; i < 80 && fb > 0; i++) {
    a = b;
    fa = fb;
    b += max(0.01, fb * 0.8);
    if (b > lang) return lang;
    fb = f(ou + du * b, ox + dx * b, oy + dy * b);
  }
  for (let i = 0; i < 30 && b - a > 1e-6; i++) {
    let t = a + ((b - a) * fa) / (fa - fb);
    t = min(b - 0.02 * (b - a), max(a + 0.02 * (b - a), t));
    const v = f(ou + du * t, ox + dx * t, oy + dy * t);
    if (abs(v) < 2e-7) return t;
    if (v > 0) {
      a = t;
      fa = v;
    } else {
      b = t;
      fb = v;
    }
  }
  return (a + b) / 2;
}

/** Normale von f nach außen an (u, x, y), x ≥ 0, in Wagenkoordinaten (x, y, z). */
export function normale(f, u, x, y, out) {
  const h = 0.0015;
  const nu = f(u + h, x, y) - f(u - h, x, y);
  const nx = x < 1e-6 ? 0 : f(u, x + h, y) - f(u, x - h, y);
  const ny = f(u, x, y + h) - f(u, x, y - h);
  return out.set(nx, ny, nu).normalize();
}
