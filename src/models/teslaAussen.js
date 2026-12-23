// Außenhaut des Tesla: die Kanten, an denen sich alle Teile treffen (raender), Bleche und Scheiben. Was daran sitzt, steht in
// teslaTeile.js. Jeder Punkt liegt auf der Form aus teslaForm.js, hier steht nur, wo ein Teil anfängt und aufhört.
// Gebaut wird die rechte Hälfte, die linke ist ihr Spiegelbild (Netz.spiegeln). Maße in Metern.
import * as THREE from 'three';
import { L, ACHSE, ACHSE_Y, LAUF_R, uToZ, spline, kamm, form, karosserie, haus, treffer, normale, dach, seitenscheibe } from './teslaForm.js';

const { abs, min, max, sin, cos, sqrt, floor, PI, atan2, hypot } = Math;
export const lerp = (a, b, t) => a + (b - a) * t;
export const stufe = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Punkt der Form: u längs, x quer, y Höhe. */
export const P = (u, x, y) => ({ u, x, y });
export const misch = (a, b, t) => P(lerp(a.u, b.u, t), lerp(a.x, b.x, t), lerp(a.y, b.y, t));
const N = new THREE.Vector3();
const VA = new THREE.Vector3();
const VB = new THREE.Vector3();

/**
 * Sammelt Dreiecke mit gemeinsamen Ecken: Lage, Normale und je Ecke eine Reihe von Werten c, die geometrie() auf
 * Attribute verteilt (felder: Name → Anzahl, etwa { color: 3, stoff: 2 }).
 */
export class Netz {
  constructor(felder = {}) {
    this.felder = felder;
    this.breit = Object.values(felder).reduce((a, b) => a + b, 0);
    this.pos = [];
    this.nor = [];
    this.werte = [];
    this.idx = [];
  }

  get n() {
    return this.pos.length / 3;
  }

  ecke(p, n, c = null) {
    this.pos.push(p.x, p.y, uToZ(p.u));
    this.nor.push(n.x, n.y, n.z);
    for (let i = 0; i < this.breit; i++) this.werte.push(c[i]);
    return this.n - 1;
  }

  /** Dreieck; vorn ist die Seite, zu der die Normalen seiner Ecken zeigen, mit dreh = ±1 die der Reihenfolge a, b, c. */
  dreieck(a, b, c, dreh = 0) {
    const { pos, nor } = this;
    const [ax, ay, az, bx, by, bz] = [b, c].flatMap((q) => [0, 1, 2].map((k) => pos[3 * q + k] - pos[3 * a + k]));
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    if (nx * nx + ny * ny + nz * nz < 1e-16) return;
    const s = (k) => nor[3 * a + k] + nor[3 * b + k] + nor[3 * c + k];
    if ((dreh || nx * s(0) + ny * s(1) + nz * s(2)) >= 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  /**
   * Gitter aus Reihen von Eck-Nummern; loch(i, j) lässt Felder weg. Geteilt wird jedes Feld auf der kürzeren Diagonale, wo es sich
   * wölbt eher längs der Kante: Quer dazu zählt der Unterschied der Normalen (0,05), sonst bekommt das Spiegelbild Zacken.
   */
  gitter(R, loch = null, dreh = 0) {
    const { pos, nor } = this;
    const weit = (l, a, b) => (l[3 * a] - l[3 * b]) ** 2 + (l[3 * a + 1] - l[3 * b + 1]) ** 2 + (l[3 * a + 2] - l[3 * b + 2]) ** 2;
    const d2 = (a, b) => weit(pos, a, b) + 0.05 * weit(nor, a, b);
    for (let j = 0; j < R.length - 1; j++) {
      for (let i = 0; i < R[j].length - 1; i++) {
        if (loch && loch(i, j)) continue;
        const [a, b, c, d] = [R[j][i], R[j][i + 1], R[j + 1][i + 1], R[j + 1][i]];
        if (d2(a, c) <= d2(b, d)) {
          this.dreieck(a, b, c, dreh);
          this.dreieck(a, c, d, dreh);
        } else {
          this.dreieck(a, b, d, dreh);
          this.dreieck(b, c, d, dreh);
        }
      }
    }
  }

  /**
   * Gitter aus Punkten (Reihen G) mit Normalen aus den Nachbarn: Richtung der Reihe × Richtung zur nächsten Reihe, mit
   * aussen = −1 umgekehrt. c: Werte oder Funktion (a längs, b quer). kante(i, j): Diese Ecke teilt sich die Fläche mit dem
   * Blech, sie bekommt auch dessen Normale. An ihr entlang schiebt eine Delle (damage-fx.js) beide gleich weit.
   */
  flaeche(G, c, aussen = 1, kante = null) {
    const m = G.length - 1;
    this.gitter(G.map((z, j) => {
      const n = z.length - 1;
      return z.map((p, i) => {
        const [a0, a1, b0, b1] = [z[max(0, i - 1)], z[min(n, i + 1)], G[max(0, j - 1)][i], G[min(m, j + 1)][i]];
        if (kante && kante(i, j)) normale(form, p.u, p.x, p.y, N);
        else N.crossVectors(VA.set(a1.x - a0.x, a1.y - a0.y, a1.u - a0.u), VB.set(b1.x - b0.x, b1.y - b0.y, b1.u - b0.u)).multiplyScalar(aussen).normalize();
        return this.ecke(p, N, typeof c === 'function' ? c(i / n, j / m) : c);
      });
    }), null, aussen);
  }

  /** Fleck: pkt(a, b) → Punkt auf f (a, b in 0 … 1), um lift über der Fläche; farb: Farbe oder Funktion (a, b). */
  fleck(f, pkt, na, nb, lift, farb = null) {
    const R = [];
    for (let j = 0; j <= nb; j++) {
      const z = [];
      for (let i = 0; i <= na; i++) {
        const p = pkt(i / na, j / nb);
        normale(f, p.u, p.x, p.y, N);
        const h = typeof lift === 'function' ? lift(i / na, j / nb) : lift;
        z.push(this.ecke(P(p.u + N.z * h, p.x + N.x * h, p.y + N.y * h), N, typeof farb === 'function' ? farb(i / na, j / nb) : farb));
      }
      R.push(z);
    }
    this.gitter(R);
    return R;
  }

  /** Streifen gleicher Breite entlang der Punkte w auf der Fläche f, um lift darüber (Zahl oder Liste je Punkt). */
  streifen(f, w, breite, lift, farb = null) {
    const T = new THREE.Vector3();
    const Q = new THREE.Vector3();
    const R = [[], []];
    w.forEach((p, i) => {
      const a = w[max(0, i - 1)];
      const b = w[min(w.length - 1, i + 1)];
      T.set(b.x - a.x, b.y - a.y, b.u - a.u);
      // In der Mitte des Wagens geht er drüben gespiegelt weiter: Nur gerade abgeschnitten klafft dort nichts
      if (abs(p.x) < 1e-6) T.set(Math.sign(T.x), 0, 0);
      normale(f, p.u, p.x, p.y, N);
      Q.crossVectors(N, T).normalize().multiplyScalar(breite / 2);
      const h = lift[i] ?? lift;
      [-1, 1].forEach((s, k) => R[k].push(this.ecke(P(p.u + N.z * h + s * Q.z, p.x + N.x * h + s * Q.x, p.y + N.y * h + s * Q.y), N, farb)));
    });
    this.gitter(R);
  }

  /** Drehkörper um die Achse d durch o: Profil [[Radius, Weg entlang d], …]; Normalen aus dem Profil. */
  dreh(o, d, profil, seg, farb = null) {
    const A = new THREE.Vector3(d.x, d.y, d.u).normalize();
    const X = new THREE.Vector3(0, 1, 0).cross(A).normalize();
    const Y = new THREE.Vector3().crossVectors(A, X);
    const m = profil.length;
    const nrm = profil.map((_, i) => {
      const a = profil[max(0, i - 1)];
      const b = profil[min(m - 1, i + 1)];
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    });
    const R = profil.map(([r, h], j) => {
      const z = [];
      for (let i = 0; i <= seg; i++) {
        const w = (i / seg) * PI * 2;
        const q = X.clone().multiplyScalar(cos(w)).addScaledVector(Y, sin(w));
        N.copy(q).multiplyScalar(nrm[j][0]).addScaledVector(A, nrm[j][1]);
        q.multiplyScalar(r).addScaledVector(A, h);
        z.push(this.ecke(P(o.u + q.z, o.x + q.x, o.y + q.y), N, typeof farb === 'function' ? farb(j) : farb));
      }
      return z;
    });
    this.gitter(R);
  }

  /** Ebenes Vieleck (konvex) mit fester Normale. */
  platte(punkte, n, farb = null) {
    const k = punkte.map((p) => this.ecke(p, n, farb));
    for (let i = 1; i < k.length - 1; i++) this.dreieck(k[0], k[i], k[i + 1]);
  }

  /** Alles auf die andere Seite des Wagens. */
  kehren() {
    for (let i = 0; i < this.pos.length; i += 3) {
      this.pos[i] *= -1;
      this.nor[i] *= -1;
    }
    for (let i = 0; i < this.idx.length; i += 3) [this.idx[i + 1], this.idx[i + 2]] = [this.idx[i + 2], this.idx[i + 1]];
    return this;
  }

  /** Ein anderes Netz mit denselben Feldern anhängen. */
  dazu(b) {
    const n = this.n;
    this.pos = this.pos.concat(b.pos);
    this.nor = this.nor.concat(b.nor);
    this.werte = this.werte.concat(b.werte);
    this.idx = this.idx.concat(b.idx.map((i) => i + n));
    return this;
  }

  /** Die andere Hälfte dazu. */
  spiegeln() {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      this.pos.push(-this.pos[3 * i], this.pos[3 * i + 1], this.pos[3 * i + 2]);
      this.nor.push(-this.nor[3 * i], this.nor[3 * i + 1], this.nor[3 * i + 2]);
    }
    this.werte = this.werte.concat(this.werte);
    const m = this.idx.length;
    for (let i = 0; i < m; i += 3) this.idx.push(this.idx[i] + n, this.idx[i + 2] + n, this.idx[i + 1] + n);
    return this;
  }

  geometrie() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    let ab = 0;
    for (const [name, k] of Object.entries(this.felder)) {
      const w = new Float32Array(this.n * k);
      for (let i = 0; i < this.n; i++) for (let j = 0; j < k; j++) w[i * k + j] = this.werte[i * this.breit + ab + j];
      g.setAttribute(name, new THREE.BufferAttribute(w, k));
      ab += k;
    }
    g.setIndex(this.idx);
    return g;
  }
}

/** Strahl von innen (p) nach außen (Richtung d): wo er die Fläche f verlässt. */
export function hinaus(f, p, d, weit = 0.9) {
  const l = hypot(d.u, d.x, d.y);
  const [du, dx, dy] = [d.u / l, d.x / l, d.y / l];
  const r = weit - treffer(f, p.u + du * weit, p.x + dx * weit, p.y + dy * weit, -du, -dx, -dy, weit + 0.2);
  return P(p.u + du * r, p.x + dx * r, p.y + dy * r);
}
/** Punkt an der Flanke (u, Höhe y), auf der Oberseite (u, quer x), an Bug (d = −1) und Heck (d = 1) (quer x, Höhe y). */
export const seite = (f, u, y) => hinaus(f, P(u, 0.1, y), P(0, 1, 0), 1.1);
export const senkrecht = (f, u, x) => hinaus(f, P(u, x, 0.45), P(0, 0, 1), 1.2);
export const laengs = (f, x, y, d) => hinaus(f, P(d < 0 ? 1 : L - 0.7, x, y), P(d, 0, 0), 1.2);

/** Punkt p längs der Normalen von f um h versetzt; N ist danach die Normale. */
export function versetzt(f, p, h) {
  normale(f, p.u, p.x, p.y, N);
  return P(p.u + N.z * h, p.x + N.x * h, p.y + N.y * h);
}

// --- Der Gürtel ----------------------------------------------------------------------------------------------------
// Ein Gitter rund um den halben Wagen: Spalten von der Mitte des Bugs um die Ecke, die Seite entlang und ums Heck bis zu
// dessen Mitte; Reihen von der Oberkante (Kamm der Kotflügel, Brüstung, Kante des Deckels) bis zur Unterkante. Einzelne
// Reihen laufen genau an den Kanten der Leuchten, der Kennzeichenmulde und des Diffusors, dort fehlen dann Felder.
const N_BUG = 18;
const N_LAUF = 18;
const N_TUER = 26;
const N_HECK = 24;
const K_BUG = N_BUG;
const K_TUER = K_BUG + N_LAUF;
const K_HINTEN = K_TUER + N_TUER;
const K_HECK = K_HINTEN + N_LAUF;
const K_ENDE = K_HECK + N_HECK;
const R_OBEN = 3; // Reihe an der Oberkante der Rückleuchten
const R_LAMPE = 6; // Reihe an der Unterkante der Leuchten
const R_ACHSE = 15; // Reihe in Höhe der Achsen bzw. an der Kante der Radläufe
const R_LIPPE = 18; // darunter schwarzer Kunststoff
const R_UNTEN = 19;
const LAMPE_V = [7, 23]; // Spalten: inneres Ende, Spitze am Kotflügel
const LAMPE_H = [K_ENDE - 23, K_ENDE - 7]; // Spitze an der Flanke, inneres Ende am Deckel
const MULDE = K_ENDE - 4; // ab dieser Spalte (bis zur Mitte) liegt die Kennzeichenmulde
const DIFFUSOR = K_ENDE - 15;
const EINLASS = 8; // bis zu dieser Spalte reicht der Lufteinlass

/** Tasche der Nebelscheinwerfer: Spalten, Ober- und Unterkante über dem Weg s (innen spitz, außen hoch). */
const NEBEL = [11, 16];
const NEBEL_R = [R_LAMPE + 5, R_LAMPE + 8];
const nebelOben = spline([[0.5, 0.45], [0.69, 0.445], [0.8, 0.457], [0.9, 0.474], [0.95, 0.47], [1.05, 0.46]]);
const nebelUnten = spline([[0.5, 0.428], [0.69, 0.431], [0.8, 0.41], [0.9, 0.396], [0.95, 0.408], [1.05, 0.42]]);
const lampeUnten = spline([[0.4, 0.662], [0.47, 0.648], [0.55, 0.632], [0.66, 0.625], [0.78, 0.636], [0.9, 0.664], [1.02, 0.705], [1.12, 0.7505], [1.18, 0.777], [1.24, 0.7965]]);
// Rückleuchte (Weg von der Mitte des Hecks): Ober- und Unterkante
const heckOben = spline([[0.4, 0.955], [0.47, 0.966], [0.6, 0.985], [0.8, 1.002], [0.97, 1.006], [1.1, 1.001], [1.186, 0.993], [1.3, 0.985]]);
const heckUnten = spline([[0.3, 0.9], [0.47, 0.927], [0.54, 0.912], [0.62, 0.887], [0.72, 0.868], [0.84, 0.864], [0.95, 0.881], [1.05, 0.922], [1.13, 0.964], [1.186, 0.986], [1.3, 0.98]]);

function spalten() {
  const S = [];
  // Umriss in der Draufsicht (Überellipse): Er bestimmt nur, von wo und wohin die Strahlen laufen
  const bogen = (anzahl, a, p, w, tief, heck) => {
    const ecke = (th) => {
      const e = cos(th) ** (2 / p);
      const x = sin(th) ** (2 / p);
      return { e, x: w * x, r: atan2(x ** (p - 1) / w, e ** (p - 1) / a) };
    };
    const thE = Math.acos((1 - tief / a) ** (p / 2));
    const rE = ecke(thE).r;
    const out = [];
    for (let i = 0; i <= anzahl; i++) {
      const E = ecke((thE * i) / anzahl);
      const r = (E.r / rE) * (PI / 2);
      const d = P(heck ? cos(r) : -cos(r), i === 0 ? 0 : sin(r), 0);
      const u = heck ? L - a * (1 - E.e) : a * (1 - E.e);
      out.push({ o: P(u - d.u * 0.3, max(0, E.x - d.x * 0.3), 0), d, u, x: E.x });
    }
    return out;
  };
  const vorn = bogen(N_BUG, 0.74, 2.3, 0.905, ACHSE[0] - LAUF_R, false);
  const hinten = bogen(N_HECK, 0.62, 2.5, 0.915, L - ACHSE[1] - LAUF_R, true).reverse();
  const weite = spline([[ACHSE[0] - LAUF_R, vorn[N_BUG].x], [1, 0.915], [3.6, 0.92], [ACHSE[1] + LAUF_R, hinten[0].x]]);
  const gerade = (u, lauf) => S.push({ o: P(u, 0.4, 0), d: P(0, 1, 0), u, x: weite(u), lauf });
  S.push(...vorn);
  for (let i = 1; i < N_LAUF; i++) gerade(ACHSE[0] - LAUF_R * cos((PI * i) / N_LAUF), 0);
  for (let i = 0; i <= N_TUER; i++) gerade(lerp(ACHSE[0] + LAUF_R, ACHSE[1] - LAUF_R, i / N_TUER));
  for (let i = 1; i < N_LAUF; i++) gerade(ACHSE[1] - LAUF_R * cos((PI * i) / N_LAUF), 1);
  S.push(...hinten);
  let s = 0;
  S.forEach((c, i) => {
    if (i) s += hypot(c.u - S[i - 1].u, c.x - S[i - 1].x);
    c.s = s;
  });
  for (const c of S) c.sh = s - c.s;
  return S;
}

// Höhen der Reihen am Heck, jeweils an der Ecke und in der Mitte. Das Blech ist dort erst hohl, dann gewölbt: Die Reihen
// liegen so, dass die Normalen dazwischen möglichst wenig von der Form abweichen (gerechnet), sonst wellt sich das Spiegelbild
const HECK_REIHEN = [[0.9, 0.838], [0.8575, 0.8], [0.808, 0.768], [0.7425, 0.755], [0.73, 0.74], [0.6725, 0.62], [0.565, 0.56]];
/** Neigung (Grad), bei der die obersten Reihen an der Abrisskante liegen: über dem Ende der Rückleuchte (drei Spalten), dazwischen. */
const KANTE = [[50, 26, 16], [32, 16, 9], [32, 14, 6], [43, 26, 15, 5, 0]];
/** Höhen der Reihen in einer Spalte. */
function hoehen(c) {
  const vorn = 1 - stufe(1.3, 2.6, c.u);
  const heck = stufe(4.09, 4.25, c.u);
  const k = kamm(c.u);
  const o = lerp(k - lerp(0.024, 0.006, stufe(1.2, 1.7, c.u)), 1.072, stufe(4.1, 4.6, c.u));
  const kante = c.lauf === undefined ? ACHSE_Y : ACHSE_Y + sqrt(max(0, LAUF_R ** 2 - (c.u - ACHSE[c.lauf]) ** 2));
  // zwischen den Leuchten führt eine Linie quer über die Türen von der einen zur anderen
  const lv = lerp(lampeUnten(min(1.24, max(0.4, c.s))), o - 0.2, stufe(1.24, 1.8, c.s));
  const lh = lerp(heckUnten(min(1.24, max(0.3, c.sh))), o - 0.2, stufe(1.2, 1.9, c.sh));
  const l = max(lerp(lh, lv, vorn), kante + 0.03);
  const e = lerp(lerp(heckOben(min(1.24, max(0.4, c.sh))), o - 0.045, stufe(1.2, 1.7, c.sh)), lerp(o, l, 0.5), vorn);
  const y = [o, lerp(o, e, 0.3), lerp(o, e, 0.65), e, lerp(e, l, 1 / 3), lerp(e, l, 2 / 3), l];
  // Die breiteste Stelle der Flanke trennt im Lack den Himmel vom Boden: Dicht darüber läuft immer eine Reihe, auch wo die
  // Unterkante der Rückleuchte sie verlässt
  const mitte = max(k - 0.205, kante + 0.06);
  const ab = c.u > 2.6 ? stufe(0, 0.09, l - mitte) : 0;
  const unten = c.u > 4 ? lerp(ACHSE_Y, 0.452 - 0.03 * (min(0.8, c.x) / 0.8) ** 3, heck) : 0;
  for (let j = 1; j <= R_ACHSE - R_LAMPE; j++) {
    const gleich = lerp(lerp(l, kante, j / (R_ACHSE - R_LAMPE)), j < 3 ? lerp(l, mitte, j / 3) : lerp(mitte, kante, (j - 3) / (R_ACHSE - R_LAMPE - 3)), ab);
    const fest = j <= HECK_REIHEN.length ? lerp(...HECK_REIHEN[j - 1], stufe(4.2, 4.5, c.u)) : j === 8 ? unten : ACHSE_Y;
    y.push(heck > 0 ? lerp(gleich, fest, heck) : gleich);
  }
  const tasche = c.u < 0.47 ? stufe(0.3, 0.6, c.s) * (1 - stufe(1.0, 1.06, c.s)) : 0;
  if (tasche) {
    const [a, b] = [nebelOben(c.s), nebelUnten(c.s)];
    for (let j = 1; j < 9; j++) y[R_LAMPE + j] = lerp(y[R_LAMPE + j], j < 5 ? lerp(l, a, j / 5) : lerp(a, b, (j - 5) / 3), tasche);
  }
  // unter der Achse; am Bug liegt der Lufteinlass zwischen den ersten beiden Reihen
  if (c.u < 0.5 && c.lauf === undefined) y[R_ACHSE] = lerp(0.322, ACHSE_Y, stufe(0.1, 0.6, c.x));
  for (const v of [0.285, 0.232, 0.188, 0.155]) y.push(v);
  return y;
}

/** Alle Randkurven, an denen sich die Teile treffen. */
export function raender() {
  const S = spalten();
  const Y = S.map(hoehen);
  /** Punkt des Gürtels in der (auch gebrochenen) Spalte k in der Höhe y. */
  const bei = (k, y, f = form) => {
    const i = min(S.length - 2, floor(k));
    const t = k - i;
    const [a, b] = [S[i], S[i + 1]];
    if (t < 1e-6) return hinaus(f, P(a.o.u, a.o.x, y), a.d, 0.75);
    return hinaus(f, P(lerp(a.o.u, b.o.u, t), lerp(a.o.x, b.o.x, t), y), P(lerp(a.d.u, b.d.u, t), lerp(a.d.x, b.d.x, t), 0), 0.75);
  };
  // An der Abrisskante zwischen den Rückleuchten folgen die Reihen der Kante: Jede liegt, wo das Blech eine feste Neigung hat (Grad,
  // gerechnet). Quer dazu wellte sich der Horizont im Lack von einer Reihe zur nächsten
  const hang = (k, grad) => {
    let [a, b] = [0.94, 1.1];
    for (let i = 0; i < 14; i++) {
      const p = bei(k, (a + b) / 2);
      if (normale(form, p.u, p.x, p.y, N).y < sin((grad * PI) / 180)) a = p.y;
      else b = p.y;
    }
    return a;
  };
  for (let k = LAMPE_H[1] - 2; k <= K_ENDE; k++) {
    const y = Y[k];
    (KANTE[k - LAMPE_H[1] + 2] ?? KANTE[3]).forEach((grad, j) => { y[j] = hang(k, grad); });
    if (k > LAMPE_H[1]) y[5] = lerp(y[6], y[4], 0.75);
  }
  /** Höhe der Reihe j in der (auch gebrochenen) Spalte k. */
  const reihe = (k, j) => {
    const i = min(S.length - 2, floor(k));
    return lerp(Y[i][j], Y[i + 1][j], k - i);
  };
  /** Punkt der Spalte k beim Anteil v zwischen den Reihen a und b. */
  const auf = (k, a, b, v) => bei(k, lerp(reihe(k, a), reihe(k, b), v));
  const pkt = Y.map((ys, k) => ys.map((y) => bei(k, y)));
  // Der Lufteinlass läuft an den Enden schräg zu: Unten ist er schmaler als oben
  for (const [k, w] of [[EINLASS - 2, 0.2], [EINLASS - 1, 0.55], [EINLASS, 1]]) {
    for (const [j, v] of [[R_ACHSE + 1, 0.4], [R_ACHSE + 2, 0.95]]) pkt[k][j] = bei(k - w * v, Y[k][j]);
  }
  const ober = pkt.map((sp) => sp[0]);

  // Brüstung: So weit reicht das Blech unter den Seitenfenstern nach innen, bis in die Falte, in der das Fensterhaus auf der
  // Schulter steht. Hinten wird das Fensterhaus schmaler als der Wagen, dort liegt sie einige Zentimeter neben dem Gürtel
  const kC = K_TUER + 5; // Ende der Haube
  const kF = K_HINTEN + 9; // hintere Spitze der Seitenfenster
  const falte = (u) => {
    let [a, b] = [seitenscheibe(u, kamm(u)) - 0.08, 0.9];
    for (let i = 0; i < 20; i++) {
      const x = (a + b) / 2;
      const { y } = senkrecht(form, u, x);
      if (karosserie(u, x, y) > haus(u, x, y)) a = x;
      else b = x;
    }
    return senkrecht(form, u, b);
  };
  const brust = ober.slice(kC, kF + 1).map((p) => falte(p.u));
  const spitze = brust[kF - kC];
  /** Falte an der Stelle u. */
  const sims = (u) => {
    const i = min(brust.length - 2, max(0, brust.findIndex((p) => p.u >= u) - 1));
    return misch(brust[i], brust[i + 1], (u - brust[i].u) / (brust[i + 1].u - brust[i].u));
  };
  // Die Seitenscheiben stecken unten in dieser Falte. An der hinteren Spitze liegt das Blech in der Rundung zur Schulter ein
  // wenig weiter außen als die Scheibe, dort kommt sie bis an seine Ecke heraus (0 bis 1)
  const heraus = (u) => stufe(spitze.u - 0.24, spitze.u, u);
  /** Punkt der Seitenscheibe an der Stelle u, um tief unter der Falte. */
  const scheibe = (u, tief) => {
    const p = sims(u);
    return misch(seite(haus, u, p.y - tief), p, heraus(u));
  };

  // Dachrahmen: Stationen entlang der Dachkante (dort treffen sich Seitenscheibe und Dach); unten außen die Oberkante der
  // Fenster, oben innen der Rand des Glasdachs, das zur C-Säule hin schmaler wird
  const grat = (u) => {
    let x = 0.6;
    for (let i = 0; i < 12; i++) x = seitenscheibe(u, dach(u, x));
    return P(u, x, dach(u, x));
  };
  const NR = 38;
  const fenster = [];
  const dachRand = [];
  const breite = spline([[1.4, 0.05], [2.1, 0.05], [2.6, 0.052], [3.1, 0.066], [3.5, 0.1], [3.9, 0.15]]);
  for (let i = 0; i <= NR; i++) {
    const u = lerp(1.4, spitze.u, i / NR);
    const g = grat(u);
    const h = grat(u + 0.01);
    const [ls, ld] = [hypot(0.01, h.y - g.y), hypot(0.01, h.x - g.x)];
    let a = seite(haus, u + (0.032 * (h.y - g.y)) / ls, g.y - (0.032 * 0.01) / ls);
    if (i === NR) a = spitze;
    else if (i > NR - 5) a = seite(form, a.u, lerp(a.y, spitze.y, stufe(NR - 5, NR + 1, i) * 0.6));
    fenster.push(a);
    dachRand.push(senkrecht(haus, u + (breite(u) * (h.x - g.x)) / ld, g.x - (breite(u) * 0.01) / ld));
  }
  // vordere Spitze der Seitenfenster
  let vorn = 0;
  while (fenster[vorn].y < kamm(fenster[vorn].u) + 0.012) vorn++;
  // Heckscheibe: ihre untere Ecke; von dort läuft die Seite des Kofferraumdeckels bis zur Abrisskante
  const kE = K_HINTEN + 11;
  let kD = K_ENDE;
  while (ober[kD].x < 0.56) kD--;
  // Fuß der Frontscheibe und der Heckscheibe: wo das Fensterhaus aus der Karosserie kommt
  const fuss = (u0, u1, weiten) => spline(weiten.map((x) => {
    let [a, b] = [u0, u1];
    for (let i = 0; i < 16; i++) {
      const m = (a + b) / 2;
      if (senkrecht(haus, m, x).y > senkrecht(karosserie, m, x).y) b = m;
      else a = m;
    }
    return [x, (a + b) / 2];
  }));
  const fussV = fuss(1.05, 1.75, [0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.68, 0.735]);
  const fussH = fuss(4.3, 3.8, [0, 0.12, 0.24, 0.36, 0.45, 0.53]);
  const ecke = P(fussH(0.53), 0.53, 0);
  const glasRand = [];
  for (let k = kF; k <= kE; k++) {
    const t = (k - kF) / (kE - kF);
    glasRand.push(k === kF ? dachRand[NR] : senkrecht(form, lerp(dachRand[NR].u, ecke.u, t), lerp(dachRand[NR].x, ecke.x, t)));
  }
  const deckelRand = [];
  for (let k = kE; k <= kD; k++) {
    const t = (k - kE) / (kD - kE);
    const e = ober[kD];
    if (k === kE) deckelRand.push(glasRand[glasRand.length - 1]);
    else if (k === kD) deckelRand.push(e);
    else deckelRand.push(senkrecht(form, lerp(ecke.u, e.u, 1 - (1 - t) ** 1.5), lerp(ecke.x, e.x, t * t)));
  }
  // Station, an der die A-Säule aus der Haube kommt: Dort beginnt die Frontscheibe
  let saeule = 0;
  while (dachRand[saeule + 1].u < fussV(0.735)) saeule++;
  return { S, Y, bei, reihe, auf, pkt, ober, NR, kF, kE, kD, kC, brust, spitze, sims, heraus, scheibe, saeule, fenster, vorn, fensterVorn: fenster[vorn].u - 0.02, dachRand, glasRand, deckelRand, fussV, fussH };
}

/** Fläche zwischen vier Rändern (Coons) in der Draufsicht: vorn A, hinten B (Mitte → Seite), Mitte C, Seite D. */
function coons(A, B, C, D, i, j) {
  const n = A.length - 1;
  const m = C.length - 1;
  const s = i / n;
  const t = j / m;
  const f = (k) => lerp(A[i][k], B[i][k], t) + lerp(C[j][k], D[j][k], s) - lerp(lerp(A[0][k], A[n][k], s), lerp(B[0][k], B[n][k], s), t);
  return P(f('u'), f('x'), 0);
}
/** Mittellinie von A[0] nach B[0], so geteilt wie die Seite D. */
const mitte = (A, B, D, hoch = 1) => D.map((d) => P(lerp(A[0].u, B[0].u, ((d.u - D[0].u) / (D[D.length - 1].u - D[0].u)) ** hoch), 0, 0));

/** n Streifen zwischen den Rändern A und B quer über eine Rundung, jeder Punkt auf der Fläche feld(p). */
function quer(feld, A, B, n) {
  const nb = new THREE.Vector3();
  const dirs = A.map((a, i) => {
    normale(feld(a), a.u, a.x, a.y, N);
    normale(feld(B[i]), B[i].u, B[i].x, B[i].y, nb);
    N.add(nb).normalize();
    return P(N.z, N.x, N.y);
  });
  const R = [A];
  for (let r = 1; r < n; r++) {
    R.push(A.map((a, i) => {
      const m = misch(a, B[i], r / n);
      const d = dirs[i];
      return hinaus(feld(m), P(m.u - d.u * 0.1, m.x - d.x * 0.1, m.y - d.y * 0.1), d, 0.4);
    }));
  }
  R.push(B);
  return R;
}

// --- Bleche --------------------------------------------------------------------------------------------------------
const HAUBE_ECKE = 12;

function bleche(R, net) {
  const { pkt, ober, kC, kD, kE, kF, NR } = R;
  const setze = (p, f = form) => net.ecke(p, normale(f, p.u, p.x, p.y, N));
  const reihen = [];
  for (let j = 0; j <= R_LIPPE; j++) reihen.push(pkt.map((sp, k) => (j > R_ACHSE && S_LAUF(k) ? -1 : setze(sp[j]))));
  net.gitter(reihen.slice(0, R_ACHSE + 1), (i, j) => (i >= LAMPE_V[0] && i < LAMPE_V[1] && j < R_LAMPE)
    || (i >= LAMPE_H[0] && i < LAMPE_H[1] && j >= R_OBEN && j < R_LAMPE)
    || (i >= NEBEL[0] && i < NEBEL[1] && j >= NEBEL_R[0] && j < NEBEL_R[1])
    || (i >= MULDE && j >= R_LAMPE && j < R_LAMPE + 3)
    || (i >= DIFFUSOR && j >= R_ACHSE - 1));
  for (const [von, bis] of BLECH_UNTEN) {
    net.gitter(reihen.slice(R_ACHSE, R_LIPPE + 1).map((z) => z.slice(von, bis + 1)), (i, j) => (von === 0 && i < EINLASS && j < 2) || (von === K_HECK && i + von >= DIFFUSOR));
  }
  const gewoelbt = (A, B, C, D, rand, ende) => {
    const n = A.length - 1;
    const T = [];
    for (let j = 0; j < C.length; j++) {
      if (j === 0 && ende.vorn) T.push(ende.vorn);
      else if (j === C.length - 1 && ende.hinten) T.push(ende.hinten);
      else {
        const z = [];
        for (let i = 0; i < n; i++) {
          const q = coons(A, B, C, D, i, j);
          z.push(setze(senkrecht(karosserie, q.u, q.x), karosserie));
        }
        z.push(rand[j]);
        T.push(z);
      }
    }
    net.gitter(T);
  };
  // Haube: vorn und an den Seiten bis an die oberste Reihe des Gürtels, hinten bis ein Stück unter die Frontscheibe
  {
    const A = ober.slice(0, HAUBE_ECKE + 1);
    const D = ober.slice(HAUBE_ECKE, kC + 1);
    const e = ober[kC];
    const B = A.map((_, i) => (i === HAUBE_ECKE ? e : P(R.fussV((e.x * i) / HAUBE_ECKE) + 0.012, (e.x * i) / HAUBE_ECKE, 0)));
    gewoelbt(A, B, mitte(A, B, D, 1.15), D, reihen[0].slice(HAUBE_ECKE), { vorn: reihen[0].slice(0, HAUBE_ECKE + 1) });
  }
  // Dachrahmen mit A- und C-Säule
  const feld = (p) => (p.u < 2.6 ? haus : form);
  const holm = quer(feld, R.fenster, R.dachRand, 5);
  const rahmen = holm.map((z) => z.map((p) => setze(p, feld(p))));
  net.gitter(rahmen);
  // Brüstung unter den Fenstern, hinten endet sie an der Spitze des Dachrahmens
  const sims = quer(() => form, ober.slice(kC, kF + 1), R.brust, 2).map((z) => z.map((p) => setze(p)));
  sims[0] = reihen[0].slice(kC, kF + 1);
  sims[2][kF - kC] = rahmen[0][NR];
  net.gitter(sims);
  // Schulter hinter den Fenstern bis zur Heckscheibe und zum Deckel (an der Abrisskante treffen sich beide Ränder)
  const oben = [...R.glasRand, ...R.deckelRand.slice(1, -1)];
  const flanke = quer(() => form, ober.slice(kF, kD), oben, 7);
  R.holme = [holm, flanke]; // für die Verkleidung innen (teslaCabin.js)
  const anfang = [...sims.slice(0, 2), ...rahmen].map((z) => z[z.length - 1]);
  const schulter = flanke.map((z, j) => [...z.map((p, i) => (i === 0 ? anfang[j] : setze(p))), reihen[0][kD]]);
  schulter[0] = reihen[0].slice(kF, kD + 1);
  net.gitter(schulter);
  // Kofferraumdeckel
  {
    const D = R.deckelRand;
    const n = K_ENDE - kD;
    const A = Array.from({ length: n + 1 }, (_, i) => (i === n ? D[0] : P(R.fussH((D[0].x * i) / n) - 0.012, (D[0].x * i) / n, 0)));
    const B = A.map((_, i) => ober[K_ENDE - i]);
    gewoelbt(A, B, mitte(A, B, D), D, schulter[7].slice(kE - kF), { hinten: B.map((_, i) => reihen[0][K_ENDE - i]) });
  }
}
/** Unter der Achse steht Blech nur vor, zwischen und hinter den Rädern. */
const BLECH_UNTEN = [[0, K_BUG], [K_TUER, K_HINTEN], [K_HECK, K_ENDE]];
/** Spalte über einem Radlauf (ohne die Ränder)? */
const S_LAUF = (k) => (k > K_BUG && k < K_TUER) || (k > K_HINTEN && k < K_HECK);

// --- Scheiben ------------------------------------------------------------------------------------------------------
// Die vierte Farbe ist die Deckung: Frontscheibe und vordere Seitenfenster so klar, dass man Mini Adam gut sieht, hinten
// dunkler, Glasdach und Heckscheibe fast schwarz wie beim echten Wagen; am Rand läuft überall ein schwarzer Druck ums Glas
const KLAR = 0.66;
const HINTEN = 0.9;
const DACH = 0.98;
/** Kopf der Frontscheibe und Steg über den B-Säulen (u in der Mitte des Wagens). */
export const SCHEIBE_OBEN = 2.12;
export const STEG = 2.74;

function scheiben(R, net) {
  // Das Glas liegt 4 mm tiefer als das Blech, nur am Rand reicht es genau bis an dessen Kante: Zwischen beiden sah man sonst
  // unter den Leisten hindurch, als helle Striche neben den A-Säulen, am Dach und an den Fenstern.
  // tuer: gehört die Ecke zur Scheibe der Vordertür? (tesla.js setWindow)
  const setze = (p, a, rand, tuer = 0) => {
    const q = versetzt(haus, p, rand ? 0 : -0.004);
    return net.ecke(q, N, [1, 1, 1, a, tuer]);
  };
  // Frontscheibe, Dach und Heckscheibe sind ein Stück
  const D = [...R.dachRand.slice(R.saeule), ...R.glasRand.slice(1)];
  const m = D.length - 1;
  const n = 10;
  const ab = Array.from({ length: n + 1 }, (_, i) => (i < n ? (i / (n - 1)) * 0.955 : 1));
  const C = mitte([P(R.fussV(0) - 0.015, 0, 0)], [P(R.fussH(0) + 0.015, 0, 0)], D);
  const T = [];
  for (let j = 0; j <= m; j++) {
    T.push(ab.map((s, i) => {
      const q = i === n ? D[j] : P(lerp(C[j].u, D[j].u, s * s), D[j].x * s, 0);
      const p = i === n ? D[j] : senkrecht(haus, q.u, q.x);
      const t = stufe(SCHEIBE_OBEN - 0.03, SCHEIBE_OBEN + 0.04, C[j].u);
      return setze(p, i === n || j === m ? 1 : lerp(KLAR, DACH, t), i === n);
    }));
  }
  net.gitter(T);
  // Seitenscheiben: unten stecken sie in der Falte der Brüstung, oben enden sie am Dachrahmen
  const O = R.fenster.slice(R.vorn);
  const nO = O.length - 1;
  const fuss = O.map((_, i) => R.scheibe(lerp(R.fensterVorn, R.spitze.u, i / nO), 0.012));
  net.gitter([0, 1, 2, 3].map((j) => O.map((o, i) => {
    const p = misch(fuss[i], o, j / 3);
    return setze(j === 3 ? o : misch(seite(haus, p.u, p.y), p, R.heraus(fuss[i].u)), lerp(KLAR, HINTEN, stufe(2.58, 2.66, p.u)), j % 3 === 0 || i % nO === 0, p.u < 2.64 ? 1 : 0);
  })));
}
export { bleche, scheiben, LAMPE_V, LAMPE_H, NEBEL, NEBEL_R, MULDE, DIFFUSOR, EINLASS, BLECH_UNTEN, R_OBEN, R_LAMPE, R_ACHSE, R_LIPPE, R_UNTEN, K_BUG, K_TUER, K_HINTEN, K_HECK, K_ENDE };
