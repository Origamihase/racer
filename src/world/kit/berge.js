// Berge und Hügel hinter den Orten (Wahrzeichen mit Gelände, wahrzeichen-*.js). Bis zum 23.12.2026 waren sie glatte
// Kegel: Die Farbe wechselte Zelle für Zelle, an jeder Grenze stand eine Reihe grober Zacken, und der Wald war grün
// gestrichen („Grafik weiter verbessern“, Teil 13). Jetzt laufen Grate vom Gipfel herab (grate), Wiese, Wald, Fels und
// Schnee trennt eine saubere Linie (gelaende), Fels hat Kanten, und auf den Hängen stehen einzelne Bäume (fichten,
// laubwald).
//
// Ein Berg entsteht, während man auf den Ort zufährt, und er kostet beim ersten Mal 40 ms, ein Bild hat 16. Deshalb baut er
// sich in Teilen (Generatoren, citycore.js vorbauen): Nach jedem yield darf das Bild weiterlaufen. Die Höhen werden einmal
// am Gitter gerechnet, Bäume und Wege lesen sie aus dem fertigen Netz ab. Streuung kommt aus dem Ort (wurfAn), nie aus der
// Zufallsfolge des Spiels.
import { HANG, RINDE } from '../../curve.js';
import { inHuelle } from '../../util.js';
import { PAL, wurfAn } from './citycore.js';
import { KAHLHOLZ } from './parts.js';
import { frei } from './stil.js';
import { landmarkBuilding } from './wahrzeichen-liste.js';
import { terrainEdges } from './wahrzeichen-formen.js';

const TAU = Math.PI * 2;
const FICHTEN = [0x3f7f5a, 0x37734f, 0x4a8a60];
/** Weicher Übergang 0 … 1. */
const weich = (v) => {
  const t = v < 0 ? 0 : v > 1 ? 1 : v;
  return t * t * (3 - 2 * t);
};

/** Sanftes Auf und Ab (0 … 1) mit Zellen der Größe 1. */
export function rausch(x, z) {
  const i = Math.floor(x);
  const j = Math.floor(z);
  const a = weich(x - i);
  const c = weich(z - j);
  const v = wurfAn(i, j, 3) * (1 - a) + wurfAn(i + 1, j, 3) * a;
  return v + (wurfAn(i, j + 1, 3) * (1 - a) + wurfAn(i + 1, j + 1, 3) * a - v) * c;
}

/**
 * Höhe eines Bergs aus seinen Graten: Jeder Grat ist ein Linienzug [[x, z, Höhe], …] vom Gipfel hinab. Von ihm fällt
 * der Hang nach beiden Seiten, oben steil, unten flacher; wo sich zwei Hänge treffen, liegt eine Rinne. breit = wie weit
 * ein Hang reicht (Vielfaches der Grathöhe).
 */
export function grate(liste, breit) {
  // je Stück: Anfang x, z, Höhe, dann Richtung x, z, Höhenunterschied und 1 / Länge²
  const S = [];
  for (const g of liste) {
    for (let i = 0; i + 1 < g.length; i++) {
      const [[ax, az, ah], [cx, cz, ch]] = [g[i], g[i + 1]];
      S.push(ax, az, ah, cx - ax, cz - az, ch - ah, 1 / ((cx - ax) ** 2 + (cz - az) ** 2));
    }
  }
  const T = Float64Array.from(S);
  return (x, z) => {
    let h = 0;
    for (let i = 0; i < T.length; i += 7) {
      const px = x - T[i];
      const pz = z - T[i + 1];
      let t = (px * T[i + 3] + pz * T[i + 4]) * T[i + 6];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const hoch = T[i + 2] + T[i + 5] * t;
      if (hoch <= h) continue;
      const dx = px - T[i + 3] * t;
      const dz = pz - T[i + 4] * t;
      const d = 1 - Math.sqrt(dx * dx + dz * dz) / (hoch * breit);
      if (d <= 0) continue;
      const v = hoch * d * Math.sqrt(d);
      if (v > h) h = v;
    }
    return h;
  };
}

/** Gitterlinien aus Stücken [von, bis, Weite], …, das nächste beginnt, wo das letzte aufhört. */
export function linien(...stuecke) {
  const L = [stuecke[0][0]];
  for (const [von, bis, w] of stuecke) {
    const n = Math.max(1, Math.round(Math.abs(bis - von) / w));
    for (let i = 1; i <= n; i++) L.push(von + ((bis - von) * i) / n);
  }
  return L;
}

/**
 * Gelände über einem Gitter (xs von links nach rechts, zs von vorn nach hinten) wie terrain (wahrzeichen-formen.js), aber
 * die Farben trennt eine glatte Linie: Wo cf(x, z, y, steil) zwischen zwei Ecken wechselt, wird das Dreieck dort geteilt.
 * steil = Meter Höhe je Meter. kantig: die Farben, deren Dreiecke jede für sich eine Fläche zeigen (Fels), alle anderen
 * sind weich. kf(x, z, y) = Helligkeit je Ecke. Ergebnis: { hoehe(x, z), steil(x, z), farbe(x, z) } des fertigen Netzes.
 */
export function* gelaende(b, xs, zs, hf, cf, kf, { closed = [], kantig = new Set() } = {}) {
  const nx = xs.length;
  const nz = zs.length;
  const n0 = nx * nz;
  // Ecken, dahinter ist Platz für die Punkte auf den Grenzen: Ort, Normale, Helligkeit, Steile, Farbe
  let platz = n0 * 2;
  let P = new Float64Array(platz * 3);
  let N = new Float64Array(platz * 3);
  let K = new Float64Array(platz);
  let S = new Float64Array(platz);
  const L = [];
  let n = 0;
  const mehr = () => {
    platz *= 2;
    [P, N, K, S] = [P, N, K, S].map((A) => {
      const B = new Float64Array(A.length * 2);
      B.set(A);
      return B;
    });
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, n++) {
      P[n * 3] = xs[i];
      P[n * 3 + 1] = hf(xs[i], zs[j]);
      P[n * 3 + 2] = zs[j];
    }
  }
  const H = (i, j) => P[(j * nx + i) * 3 + 1];
  const groesste = (von, schritt, m) => {
    let h = -Infinity;
    for (let k = 0; k < m; k++) h = Math.max(h, P[(von + k * schritt) * 3 + 1]);
    return h;
  };
  terrainEdges.push({
    name: landmarkBuilding(), lod: b.lod, closed,
    front: groesste(0, 1, nx), back: groesste(n0 - nx, 1, nx), left: groesste(0, nx, nz), right: groesste(nx - 1, nx, nz),
  });
  for (let j = 0, k = 0; j < nz; j++) {
    const [v, h] = [Math.max(0, j - 1), Math.min(nz - 1, j + 1)];
    for (let i = 0; i < nx; i++, k++) {
      const [l, r] = [i ? i - 1 : 0, i + 1 < nx ? i + 1 : i];
      const gx = (H(r, j) - H(l, j)) / (xs[r] - xs[l]);
      const gz = (H(i, h) - H(i, v)) / (zs[h] - zs[v]);
      const s = gx * gx + gz * gz;
      const w = Math.sqrt(s + 1);
      N[k * 3] = -gx / w;
      N[k * 3 + 1] = 1 / w;
      N[k * 3 + 2] = -gz / w;
      S[k] = Math.sqrt(s);
      K[k] = kf(xs[i], zs[j], P[k * 3 + 1]);
      L.push(cf(xs[i], zs[j], P[k * 3 + 1], S[k]));
    }
  }
  yield;
  // Punkt auf der Kante a–c, an dem die Farbe wechselt; die Nachbarn der Kante finden denselben
  const kanten = new Map();
  const teile = (a, c) => {
    const [u, v] = a < c ? [a, c] : [c, a];
    const key = u * n0 + v;
    let p = kanten.get(key);
    if (p !== undefined) return p;
    if (n >= platz) mehr();
    const [x, y, z] = [P[u * 3], P[u * 3 + 1], P[u * 3 + 2]];
    const [dx, dy, dz] = [P[v * 3] - x, P[v * 3 + 1] - y, P[v * 3 + 2] - z];
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 5; k++) {
      const t = (lo + hi) / 2;
      if (cf(x + dx * t, z + dz * t, y + dy * t, S[u] + (S[v] - S[u]) * t) === L[u]) lo = t;
      else hi = t;
    }
    const t = Math.min(0.94, Math.max(0.06, (lo + hi) / 2));
    p = n++;
    P[p * 3] = x + dx * t;
    P[p * 3 + 1] = y + dy * t;
    P[p * 3 + 2] = z + dz * t;
    for (let k = 0; k < 3; k++) N[p * 3 + k] = N[u * 3 + k] + (N[v * 3 + k] - N[u * 3 + k]) * t;
    K[p] = K[u] + (K[v] - K[u]) * t;
    S[p] = S[u] + (S[v] - S[u]) * t;
    kanten.set(key, p);
    return p;
  };
  const farben = new Map();
  const lege = (c, e, f, g, h) => {
    let I = farben.get(c);
    if (!I) farben.set(c, (I = []));
    I.push(e, f, g);
    if (h !== undefined) I.push(e, g, h);
  };
  const dreieck = (a, c, d) => {
    const la = L[a];
    const lc = L[c];
    const ld = L[d];
    if (la === lc && lc === ld) lege(la, a, c, d);
    else if (la !== lc && lc !== ld && ld !== la) {
      // drei Farben: Sie treffen sich in der Mitte
      const [p, q, r] = [teile(a, c), teile(c, d), teile(d, a)];
      if (n >= platz) mehr();
      const m = n++;
      for (let k = 0; k < 3; k++) {
        P[m * 3 + k] = (P[p * 3 + k] + P[q * 3 + k] + P[r * 3 + k]) / 3;
        N[m * 3 + k] = (N[p * 3 + k] + N[q * 3 + k] + N[r * 3 + k]) / 3;
      }
      K[m] = (K[p] + K[q] + K[r]) / 3;
      lege(la, a, p, m, r);
      lege(lc, c, q, m, p);
      lege(ld, d, r, m, q);
    } else {
      // eine Ecke hat eine andere Farbe: nach vorn drehen
      const [e, f, g] = lc === ld ? [a, c, d] : la === ld ? [c, d, a] : [d, a, c];
      const [p, q] = [teile(e, f), teile(g, e)];
      lege(L[e], e, p, q);
      lege(L[f], f, g, q, p);
    }
  };
  // je Feld zwei Dreiecke, geteilt, wo die Kante dem Gelände folgt: So bleiben Grate und Rinnen ganz
  const quer = new Uint8Array(n0);
  for (let j = 0; j + 1 < nz; j++) {
    for (let i = 0; i + 1 < nx; i++) {
      const a = j * nx + i;
      const [c, d, e] = [a + 1, a + nx, a + nx + 1];
      const y = 2 * hf((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
      quer[a] = Math.abs(H(i, j) + H(i + 1, j + 1) - y) <= Math.abs(H(i + 1, j) + H(i, j + 1) - y) ? 1 : 0;
      if (quer[a]) {
        dreieck(a, c, e);
        dreieck(a, e, d);
      } else {
        dreieck(a, c, d);
        dreieck(c, e, d);
      }
    }
  }
  yield;
  for (const [c, I] of farben) {
    if (!kantig.has(c)) {
      // Nur der weiche Boden. Das Schneefeld am Gipfel behält auch im Winter
      // seine eigene Zeichnung, die Felswände darunter bleiben frei.
      const boden = () => b.F._tris(P, N, I, c, { umlauf: true }, K);
      if (c === ALP.schnee) boden();
      else b.organisch(boden, HANG);
      continue;
    }
    // Fels: jede Fläche für sich, ein wenig heller oder dunkler als die nächste
    const Q = new Float64Array(I.length * 3);
    const M = new Float64Array(I.length);
    for (let t = 0; t < I.length; t++) {
      const o = I[t] * 3;
      for (let k = 0; k < 3; k++) Q[t * 3 + k] = P[o + k];
      M[t] = K[I[t]] * (0.93 + 0.14 * wurfAn(I[t - (t % 3)], I[t - (t % 3) + 1], 5));
    }
    b.F._tris(Q, null, M.map((_, k) => k), c, { umlauf: true }, M);
  }
  // Wert A des Netzes an der Stelle (x, z), auf dem Dreieck, das dort liegt
  const lies = (A, schritt, um, x, z) => {
    let i = 0;
    while (i + 2 < nx && xs[i + 1] < x) i++;
    let j = 0;
    while (j + 2 < nz && zs[j + 1] > z) j++;
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]);
    const v = (z - zs[j]) / (zs[j + 1] - zs[j]);
    const a = j * nx + i;
    const w = (k) => A[k * schritt + um];
    const [wa, wc, wd, we] = [w(a), w(a + 1), w(a + nx), w(a + nx + 1)];
    if (quer[a]) return u > v ? wa + (wc - wa) * u + (we - wc) * v : wa + (wd - wa) * v + (we - wd) * u;
    return u + v < 1 ? wa + (wc - wa) * u + (wd - wa) * v : we + (wd - we) * (1 - u) + (wc - we) * (1 - v);
  };
  const hoehe = (x, z) => lies(P, 3, 1, x, z);
  const steil = (x, z) => lies(S, 1, 0, x, z);
  return { hoehe, steil, farbe: (x, z) => cf(x, z, hoehe(x, z), steil(x, z)) };
}

/** Stellen [x, z, Wurf] im Rechteck, eine je Feld der Weite w, jede unregelmäßig verschoben. */
export function streu(x0, x1, z0, z1, w) {
  const L = [];
  for (let i = Math.floor(x0 / w); i * w < x1; i++) {
    for (let j = Math.floor(z0 / w); j * w < z1; j++) {
      L.push([(i + 0.1 + 0.8 * wurfAn(i, j, 11)) * w, (j + 0.1 + 0.8 * wurfAn(i, j, 12)) * w, wurfAn(i, j, 13)]);
    }
  }
  return L;
}

/**
 * Fichten in einem Netz: liste = [[x, z, Höhe], …], netz = das Gelände darunter (gelaende). Jede besteht aus drei gezackten
 * Kegeln, aus der Ferne aus zweien; am Rand jedes Kegels hell, unter dem nächsten dunkel. Am Hang steckt sie tiefer im Boden,
 * sonst schwebte ihr Kranz talwärts über ihm.
 */
export function fichten(b, netz, liste) {
  const eck = b.lod > 0 ? 5 : 6;
  const stufen = b.lod > 0 ? [[0, 0.62, 0.27], [0.36, 1, 0.2]] : [[0, 0.5, 0.27], [0.25, 0.76, 0.215], [0.52, 1, 0.15]];
  FICHTEN.forEach((farbe, f) => {
    const P = [];
    const N = [];
    const K = [];
    const I = [];
    for (const [x, z, h] of liste) {
      const w = wurfAn(x, z, 21);
      if (Math.floor(w * FICHTEN.length) !== f) continue;
      const y = netz.hoehe(x, z) - 0.5 - 0.17 * h * Math.min(1.5, netz.steil(x, z));
      const hell = 0.9 + 0.2 * wurfAn(x, z, 22);
      stufen.forEach(([von, bis, r], n) => {
        const s = K.length;
        const dreh = w * TAU * 3 + n * 0.6;
        P.push(x, y + bis * h, z);
        N.push(0, 1, 0);
        K.push(hell * (0.8 + 0.12 * n));
        for (let k = 0; k < eck; k++) {
          const a = dreh + (k / eck) * TAU;
          const rr = r * h * (0.9 + 0.2 * wurfAn(k + n * 7, x + z, 23));
          P.push(x + Math.cos(a) * rr, y + (von + (k % 2 ? 0 : 0.03)) * h, z + Math.sin(a) * rr);
          N.push(0.876 * Math.cos(a), 0.482, 0.876 * Math.sin(a));
          K.push(hell * (0.96 + 0.1 * n));
          I.push(s, s + 1 + ((k + 1) % eck), s + 1 + k);
        }
        // unten geschlossen: Am Hang schaut man von der Straße hinein, vor dem Himmel stünde dort ein Loch
        const u = K.length;
        for (let k = 0; k < eck; k++) {
          P.push(...P.slice((s + 1 + k) * 3, (s + 1 + k) * 3 + 3));
          N.push(0, -1, 0);
          K.push(hell * 0.55);
          if (k > 1) I.push(u, u + k - 1, u + k);
        }
      });
    }
    if (I.length) b.organisch(() => b.F._tris(P, N, I, farbe, { umlauf: true, laub: true }, K), true);
  });
}

/**
 * Laubwald in einem Netz: liste = [[x, z, Radius, Höhe], …], netz = das Gelände darunter (gelaende). Jede Krone ist eine
 * unregelmäßige Kuppel, oben hell, unten dunkel; ihr Rand steckt rundum im Boden, auch am Hang.
 */
export function laubwald(b, netz, liste) {
  const eck = 6;
  // Ringe [Radius, Höhe, Helligkeit]; der letzte liegt im Boden
  const ringe = [[0.58, 0.85, 1.06], [0.98, 0.48, 0.92], [0.92, 0, 0.58]];
  PAL.crown.forEach((farbe, f) => {
    const P = [];
    const N = [];
    const K = [];
    const I = [];
    for (const [x, z, r, h] of liste) {
      const w = wurfAn(x, z, 31);
      if (Math.floor(w * PAL.crown.length) !== f) continue;
      const hell = 0.92 + 0.16 * wurfAn(x, z, 32);
      const y = netz.hoehe(x, z);
      // am steilen Hang unten schmaler: Dort reicht der Rand talwärts tief hinab, und die Krone würde zur Säule
      const fuss = 1 - 0.35 * weich((netz.steil(x, z) - 0.8) / 1.2);
      const s = K.length;
      P.push(x + (wurfAn(x, z, 33) - 0.5) * r * 0.4, y + h, z + (wurfAn(x, z, 34) - 0.5) * r * 0.4);
      N.push(0, 1, 0);
      K.push(hell * 1.12);
      ringe.forEach(([rr, hh, k], n) => {
        const o = s + 1 + n * eck;
        for (let e = 0; e < eck; e++) {
          const a = w * TAU * 5 + ((e + 0.5 * (n % 2)) / eck) * TAU;
          const d = rr * r * (hh ? 1 : fuss) * (0.88 + 0.24 * wurfAn(e + n * 7, x + z, 35));
          const px = x + Math.cos(a) * d;
          const pz = z + Math.sin(a) * d;
          P.push(px, hh ? y + hh * h : Math.min(y, netz.hoehe(px, pz)) - 0.5, pz);
          const ny = hh ? hh * 0.9 : -0.1;
          const nr = Math.sqrt(1 - ny * ny);
          N.push(Math.cos(a) * nr, ny, Math.sin(a) * nr);
          K.push(hell * k);
          const e1 = (e + 1) % eck;
          if (n === 0) I.push(s, o + e1, o + e);
          else {
            // (die Ringe sind um einen halben Schritt versetzt)
            const v = o - eck;
            if (n % 2) I.push(v + e, v + e1, o + e, v + e1, o + e1, o + e);
            else I.push(v + e, o + e1, o + e, v + e, v + e1, o + e1);
          }
        }
      });
    }
    if (I.length) b.organisch(() => b.F._tris(P, N, I, farbe, { umlauf: true, laub: true }, K), true);
  });
}

/**
 * Weg über das Gelände: pts = [[x, z], …], w = Breite. Er liegt quer eben, talseits auf einer Mauer der Farbe mauer.
 * Ergebnis: Abstand einer Stelle vom Weg (für alles, was ihm Platz lässt).
 */
export function weg(b, netz, pts, w, farbe, mauer) {
  const L = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[ax, az], [cx, cz]] = [pts[i], pts[i + 1]];
    const n = Math.max(1, Math.round(Math.hypot(cx - ax, cz - az) / (b.lod > 0 ? 8 : 4)));
    for (let k = i ? 1 : 0; k <= n; k++) L.push([ax + ((cx - ax) * k) / n, az + ((cz - az) * k) / n]);
  }
  // je Stelle: Mitte in der Höhe des Bodens, Ränder gleich hoch; darunter die Mauer bis in den Boden
  const S = L.map(([x, z], i) => {
    const [px, pz] = L[Math.max(0, i - 1)];
    const [qx, qz] = L[Math.min(L.length - 1, i + 1)];
    const l = Math.hypot(qx - px, qz - pz);
    const y = netz.hoehe(x, z) + 0.3;
    return [-1, 1].map((s) => {
      const [ex, ez] = [x + (s * w * (qz - pz)) / l / 2, z - (s * w * (qx - px)) / l / 2];
      return [ex, y, ez, Math.min(y, netz.hoehe(ex, ez)) - 0.6];
    });
  });
  for (let i = 0; i + 1 < S.length; i++) {
    const [[a, c], [d, e]] = [S[i], S[i + 1]];
    const oben = ([x, y, z]) => [x, y, z];
    const unten = ([x, , z, u]) => [x, u, z];
    b.F.quad(oben(a), oben(d), oben(e), oben(c), farbe);
    if (a[1] - a[3] > 0.7 || d[1] - d[3] > 0.7) b.F.quad(unten(a), unten(d), oben(d), oben(a), mauer);
    if (c[1] - c[3] > 0.7 || e[1] - e[3] > 0.7) b.F.quad(unten(e), unten(c), oben(c), oben(e), mauer);
  }
  return (x, z) => {
    let d = Infinity;
    for (const [px, pz] of L) d = Math.min(d, (x - px) ** 2 + (z - pz) ** 2);
    return Math.sqrt(d);
  };
}

// Kleine, kahle Bäume auf dem Hang. Je Stamm und vier Astgabeln in einem Netz,
// 27 Dreiecke pro Baum (die Sommerkrone hat 30). Nah und fern dieselben Zweige.
function winterholz(b, netz, liste) {
  const P = [], I = [];
  // Dreieckiger Querschnitt am Ansatz, oben läuft der Ast spitz aus.
  const ast = (x, y, z, r, dx, dy, dz) => {
    const s = P.length / 3;
    P.push(x + r, y, z, x - r * 0.5, y, z + r * 0.866, x - r * 0.5, y, z - r * 0.866, x + dx, y + dy, z + dz);
    I.push(s, s + 3, s + 1, s + 1, s + 3, s + 2, s + 2, s + 3, s);
  };
  for (const [x, z, r, h] of liste) {
    const y = netz.hoehe(x, z);
    const dreh = TAU * wurfAn(x, z, 31);
    ast(x, y - 0.45, z, r * 0.13, 0, h + 0.45, 0);
    for (let k = 0; k < 4; k++) {
      const a = dreh + k * 2.4;
      const fuss = y + h * (0.18 + 0.1 * k);
      const weite = r * (0.62 + 0.22 * wurfAn(x, z, 38 + k));
      const dx = Math.cos(a) * weite, dz = Math.sin(a) * weite;
      const dy = h * (0.54 - 0.04 * k);
      ast(x, fuss, z, r * 0.09, dx, dy, dz);
      ast(x + dx * 0.54, fuss + dy * 0.54, z + dz * 0.54, r * 0.05, dz * 0.28, h * 0.36, -dx * 0.28);
    }
  }
  b.organisch(() => b.F._tris(P, null, I, KAHLHOLZ), RINDE);
}

/**
 * Geschlossener Mischwald auf allen Stellen, an denen das Gelände die Farbe wald hat. feld = [x0, x1, z0, z1]: Keine
 * Krone ragt darüber hinaus; weite = Abstand der Bäume (nach ihm richtet sich ihre Größe: die Kronen berühren sich),
 * nadel = Anteil der Fichten, platz(x, z): Dort steht keiner.
 */
export function* bewalde(b, netz, [x0, x1, z0, z1], weite, wald, { nadel = 0.12, platz = () => false } = {}) {
  const laub = [];
  const kahl = [];
  const spitz = [];
  const r = 0.86 * weite;
  for (const [x, z, w] of streu(x0, x1, z0, z1, weite)) {
    if (x < x0 + r || x > x1 - r || z < z0 + r || z > z1 - r) continue;
    if (netz.farbe(x, z) !== wald || platz(x, z)) continue;
    const y = netz.hoehe(x, z);
    // Man fährt von links (−x) auf das Wahrzeichen zu und sieht es von dort und von vorn: Was hinter der Kuppe steht, sieht
    // nie jemand
    if (netz.hoehe(Math.max(x - 1.8 * weite, x0), Math.min(z + 1.2 * weite, z1)) > y + 1.2 * weite) continue;
    if (w < nadel) spitz.push([x, z, weite * (1.4 + 0.7 * wurfAn(x, z, 15))]);
    else {
      const baeume = b.berglaub === undefined || wurfAn(x, z, 37) < b.berglaub ? laub : kahl;
      baeume.push([x, z, weite * (0.58 + 0.2 * w), weite * (0.72 + 0.36 * w)]);
    }
  }
  yield;
  if (laub.length) laubwald(b, netz, laub);
  if (kahl.length) winterholz(b, netz, kahl);
  yield;
  fichten(b, netz, spitz);
}

/** Einen Generator, der baut, in der Verkleinerung m weiterlaufen lassen. */
export const verkleinert = (b, m, gen) => inHuelle((fn) => {
  let r;
  b.xf([0, 0, 0], [0, 0, 0], m, () => {
    r = fn();
  });
  return r;
}, gen);

// --- Der Alpenberg ------------------------------------------------------------------------------------------------
/** Farben der Berge: Fels in zwei Bändern (bläulich, sonst macht stil.js ihn beige), Schnee, Almwiese, Bergwald. */
export const ALP = { fels: 0x9ea6b4, fels2: 0x858d9d, schnee: frei(0xeef4ff), wiese: 0x93bb62, wald: 0x42704a, holz: 0x7a5a3e };
// Grate vom Gipfel (12, −172) hinab, jeder ein Linienzug [x, z, Höhe]; links trägt einer den Nebengipfel
const GIPFEL = [12, -172, 240];
const NEBEN = [-112, -162, 158];
const GRATE = [
  [GIPFEL, [-14, -140, 206], [-44, -118, 150], [-62, -84, 96], [-84, -54, 40]],
  [GIPFEL, [40, -132, 184], [58, -96, 120], [70, -62, 62], [74, -40, 26]],
  [GIPFEL, [54, -186, 196], [98, -178, 138], [138, -190, 84], [176, -196, 30]],
  [GIPFEL, [-30, -186, 176], [-74, -176, 132], NEBEN, [-142, -178, 104], [-186, -186, 34]],
  [NEBEN, [-122, -128, 104], [-140, -92, 56], [-150, -62, 24]],
  [GIPFEL, [22, -214, 176], [8, -260, 98], [14, -306, 24]],
  [[98, -178, 138], [116, -138, 82], [132, -104, 40]],
];

/** Berg der Alpenorte: Grate, Felswände mit Bändern, Schnee, Bergwald mit einzelnen Fichten, Almen, oben das Gipfelkreuz. */
export function* alpenberg(b) {
  const kern = grate(GRATE, 0.86);
  const hf = (x, z) => {
    const h = kern(x, z);
    if (h === 0) return 0.05;
    const rau = (rausch(x / 26 + 5, z / 26) - 0.5) * 0.16 + (rausch(x / 11, z / 11 + 9) - 0.5) * 0.07;
    // (an den Rändern läuft alles auf Bodenhöhe aus, der Gipfel selbst bleibt, wie er ist)
    return 0.05 + h * (1 + rau * weich((240 - h) / 40)) * weich((220 - Math.abs(x)) / 40) * weich(-z / 50) * weich((340 + z) / 50);
  };
  const cf = (x, z, y, s) => {
    const n = rausch(x / 40, z / 40) * 0.65 + rausch(x / 15 + 3, z / 15) * 0.35 - 0.5;
    if (y > 164 + 60 * n + 14 * (s - 1.4)) return ALP.schnee;
    if (y > 112 + 70 * n - 26 * (s - 1.3) || (y > 40 && s > 2 + n)) return Math.sin((y + 0.35 * x + 10 * n) / 6.5) > 0.25 ? ALP.fels2 : ALP.fels;
    return y > 16 + 30 * n && n < 0.17 ? ALP.wald : ALP.wiese;
  };
  const kf = (x, z, y) => (0.95 + 0.14 * rausch(x / 30, z / 30 + 4)) * (1 + 0.16 * weich((y - 150) / 40));
  const netz = yield* gelaende(b, linien([-220, 220, 10]), linien([0, -200, 10], [-200, -340, 28]), hf, cf, kf, { kantig: new Set([ALP.fels, ALP.fels2]) });
  yield;
  const baeume = [];
  for (const [x, z, w] of streu(-205, 205, -240, -6, 10)) {
    const y = netz.hoehe(x, z);
    // dichter und lichter Wald im Wechsel, nach oben kleinere Bäume
    if (y < 4 || w < 0.55 - rausch(x / 34, z / 34 + 8) || netz.farbe(x, z) !== ALP.wald) continue;
    baeume.push([x, z, (9 + 9 * wurfAn(x, z, 14)) * (1.08 - 0.3 * (y / 120))]);
  }
  yield;
  fichten(b, netz, baeume);
  // Gipfelkreuz: schlichtes Holzkreuz auf dem Hauptgipfel
  const gy = netz.hoehe(GIPFEL[0], GIPFEL[1]);
  b.F.box(GIPFEL[0], gy - 1.5, GIPFEL[1], 0.7, 10, 0.7, ALP.holz);
  b.F.box(GIPFEL[0], gy + 5.6, GIPFEL[1], 4.6, 0.6, 0.6, ALP.holz);
  return { w: 440, d: 340, h: 250 };
}

// --- Der Burgberg --------------------------------------------------------------------------------------------------
const BURG = { wiese: 0x93bb62, wald: 0x47763f, fels: 0xaaa292, fels2: 0x968e7f, weg: 0xd9ccb0 };

/**
 * Bewaldeter Burgberg: Kuppe der Höhe top um (0, cz), oben eben für die Burg (halbe Breite und Tiefe wx, wz), darunter
 * Felsen, dann Wald aus einzelnen Kronen und ein Weg in Kehren.
 */
export function* burghuegel(b, { top = 46, cz = -80, breit = 0, wx = 24 + breit, wz = 18 } = {}) {
  const hf = (x0, z) => {
    const u = z - cz;
    const x = Math.sign(x0) * Math.max(0, Math.abs(x0) - breit);
    const r = Math.hypot(x, u * 1.1);
    // die Kuppe ist nicht rund: Rücken und Mulden, nach außen immer mehr
    const a = Math.atan2(u, x);
    const lappen = 1 + 0.1 * Math.sin(3 * a + 0.8) + 0.06 * Math.sin(5 * a + 2.1);
    const t = 1 - weich((r * lappen - 26) / 62);
    // Burgfelsen: gleich unter der Mauer fällt der Hang steil, hier mehr, dort weniger
    const kante = Math.max(Math.abs(x0) - wx, Math.abs(u) - wz);
    const fels = 9 * weich(0.5 + 1.6 * (rausch(a * 1.4 + 7, 2.5) - 0.42)) * weich(kante / 9);
    const rau = (rausch(x0 / 14, z / 14 + 3) - 0.5) * 3 * weich(kante / 10);
    return 0.05 + Math.max(0, top * t - fels * weich(t * 2.2) + rau * weich(t * 3)) * weich((100 - Math.abs(x0)) / 14) * weich(-z / 12) * weich((170 + z) / 14);
  };
  const cf = (x, z, y, s) => {
    const kante = Math.max(Math.abs(x) - wx, Math.abs(z - cz) - wz);
    if (kante < 1) return BURG.wiese;
    if (y > 9 && s > 1.02 + 0.5 * (rausch(x / 9, z / 9) - 0.5)) return Math.sin(y / 1.7 + x * 0.12) > 0.2 ? BURG.fels2 : BURG.fels;
    return y > 4 + 9 * rausch(x / 22 + 9, z / 22) ? BURG.wald : BURG.wiese;
  };
  const kf = (x, z) => 0.95 + 0.14 * rausch(x / 18, z / 18 + 4);
  const netz = yield* gelaende(b, linien([-100, -45, 9], [-45, 45, 5], [45, 100, 9]), linien([0, -35, 7], [-35, -125, 5], [-125, -170, 11]), hf, cf, kf, { kantig: new Set([BURG.fels, BURG.fels2]) });
  yield;
  const abstand = weg(b, netz, [[-46, -4], [-10, -13], [20, -22], [6, -34], [-18, -41], [-4, -52], [0, cz + wz - 2]], 3.4, BURG.weg, BURG.fels);
  // (gleich vor der Mauer steht kein Baum, sonst sähe man vom Ort aus nur ihre Zinnen)
  const davor = (x, z) => z > cz && Math.max(Math.abs(x) - wx, z - cz - wz) < 11 - 0.12 * Math.max(0, Math.abs(x) - wx);
  // (und keiner so weit oben, dass er neben ihr über die Kuppe ragt)
  yield* bewalde(b, netz, [-99, 99, -160, -0.5], 7.4, BURG.wald, { platz: (x, z) => abstand(x, z) < 5 || davor(x, z) || netz.hoehe(x, z) > top - 5 });
  return netz;
}

/**
 * Felsen unter einem Schloss: oben die Fläche von x0 bis x1 und z0 (vorn) bis z1 eben in der Höhe top, an ihrem Rand fällt eine
 * Felswand ab, darunter steht Wald bis hinunter in die Wiese. Das Ganze ist 2 · halb breit und tief tief. wand = so hoch ist die
 * Felswand (kleinster und größter Anteil von top), fels = ihre beiden Farben, weite und nadel wie bei bewalde, grob = so viel weiter liegen die
 * Linien des Netzes auseinander (die an der Wand vorn und an den Seiten nicht).
 */
export function* schlossfelsen(b, { top, x0, x1, z0, z1, halb, tief, wand: [klein, gross] = [0.38, 0.74], fels = [ALP.fels, ALP.fels2], weite = 5.2, nadel = 0.3, grob = 1 }) {
  const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const daneben = (x, z) => Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z - z0, z1 - z, 0));
  // die Wand: hier höher, dort niedriger
  const wand = (x, z) => top * (klein + (gross - klein) * rausch(Math.atan2(z - mz, x - mx) * 2.6 + 5, 1.5));
  const hf = (x, z) => {
    const d = daneben(x, z);
    if (d <= 0) return 0.05 + top;
    // Vorsprünge und Rinnen
    const vor = d + 3.6 * (rausch(x / 6.5, z / 6.5 + 3) - 0.5) * weich(d / 3);
    // Der Hang darunter läuft bis an den Rand des Geländes auf null
    const rest = Math.min((halb - Math.abs(x)) / (halb - Math.max(-x0, x1) - 3), -z / (-z0 - 5), (tief + z) / 5, 1);
    return 0.05 + Math.max(0, top - wand(x, z) * weich(vor / 6.2)) * weich(rest * 1.04);
  };
  const cf = (x, z, y) => {
    if (daneben(x, z) < 0.4) return ALP.wiese;
    if (y > top - wand(x, z) + 1.5 + 4 * (rausch(x / 7, z / 7 + 9) - 0.5)) return Math.sin(y / 1.6 + x * 0.14) > 0.1 ? fels[1] : fels[0];
    return y > 1.5 + 5 * rausch(x / 16 + 9, z / 16) ? ALP.wald : ALP.wiese;
  };
  const kf = (x, z) => 0.95 + 0.14 * rausch(x / 14, z / 14 + 4);
  // (am Rand der Fläche liegen die Linien dicht, dort stehen die Wände)
  const xs = linien([-halb, x0 - 7, 5 * grob], [x0 - 7, x0, 1.75], [x0, x1, 4 * grob], [x1, x1 + 7, 1.75], [x1 + 7, halb, 5 * grob]);
  const zs = linien([0, z0 + 7, 5 * grob], [z0 + 7, z0, 1.75], [z0, z1, 5 * grob], [z1, z1 - 7, 1.75 * grob], [z1 - 7, -tief, 4 * grob]);
  const netz = yield* gelaende(b, xs, zs, hf, cf, kf, { kantig: new Set(fels) });
  yield;
  yield* bewalde(b, netz, [-halb + 0.5, halb - 0.5, -tief + 0.5, -0.5], weite, ALP.wald, { nadel });
  return netz;
}

/**
 * Weinberg auf dem Hang: Zeilen quer zum Gefälle von x0 bis x1, die erste bei z0, dann alle weite Meter bis z1; jede eine
 * grüne Hecke, die dem Boden folgt. Wenn der Mischwald daneben kahl ist (berglaub), sind es nur noch Stöcke und Drähte:
 * schmal, niedriger und braun.
 */
export function reben(b, netz, x0, x1, z0, z1, weite, farbe) {
  const fern = b.lod > 0;
  const n = Math.round((x1 - x0) / (fern ? 22 : 11));
  const P = [];
  const N = [];
  const K = [];
  const I = [];
  const kahl = b.berglaub < 0.5;
  const d = weite * (kahl ? 0.045 : 0.3);
  for (let z = z0; z > z1; z -= weite) {
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const hoch = weite * (0.42 + 0.12 * wurfAn(i, z, 41)) * (kahl ? 0.6 : 1);
      const s = K.length;
      P.push(x, netz.hoehe(x, z + d) - 0.3, z + d, x, netz.hoehe(x, z) + hoch, z, x, netz.hoehe(x, z - d) - 0.3, z - d);
      N.push(0, 0.35, 0.94, 0, 1, 0, 0, 0.35, -0.94);
      K.push(0.72, 1.06 + 0.1 * wurfAn(i, z, 42), 0.72);
      if (i) I.push(s - 3, s, s + 1, s - 3, s + 1, s - 2, s - 2, s + 1, s + 2, s - 2, s + 2, s - 1);
      if (!i || i === n) I.push(s, s + (i ? 2 : 1), s + (i ? 1 : 2)); // die Enden der Zeile
    }
  }
  b.organisch(() => b.F._tris(P, N, I, kahl ? KAHLHOLZ : farbe, { umlauf: true, laub: !kahl }, K), kahl ? RINDE : true);
}
