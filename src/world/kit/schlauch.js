// Weiche Körper aus einem Stück: ein Netz aus Ringen (haut) und ein Schlauch entlang einer Bahn (schlauch). Damit sind die Katzen in
// München (katze.js) und der Bulle mit den Cowboyhüten in Fort Worth (bulle.js) gebaut.
import * as THREE from 'three';

const TAU = Math.PI * 2;

/** Zwischenpunkt t (0 … 1) auf der Bahn aus gleich weit entfernten Stützpunkten, weich durch alle (Catmull-Rom). */
function auf(bahn, t) {
  const n = bahn.length - 1;
  const i = Math.min(n - 1, Math.floor(t * n));
  const u = t * n - i;
  const [a, b, c, d] = [bahn[Math.max(0, i - 1)], bahn[i], bahn[i + 1], bahn[Math.min(n, i + 2)]];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
}

/**
 * Eine Haut über Ringe aus Punkten, jeder Ring rundherum geschlossen und gleich geteilt. Läuft die Reihe der Ringe nach oben und jeder Ring
 * von hinten (−z) über rechts (+x) nach vorn, schaut sie nach außen. farbe(i, k): Farbe zwischen Ring i und i + 1, Feld k. mitte(i): ein Punkt
 * im Ring i, falls er zu einem Punkt zusammenfällt.
 */
export function haut(F, ringe, farbe, mitte = null) {
  const seg = ringe[0].length;
  const P = ringe.flat();
  const N = P.map(() => new THREE.Vector3());
  const flaechen = [];
  const [e1, e2] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i + 1 < ringe.length; i++) {
    for (let k = 0; k < seg; k++) {
      const [a, b] = [i * seg + k, i * seg + ((k + 1) % seg)];
      const [c, d] = [b + seg, a + seg];
      const col = farbe(i, k);
      for (const [x, y, z] of [[a, c, b], [a, d, c]]) {
        const n = e1.subVectors(P[y], P[x]).cross(e2.subVectors(P[z], P[x])).clone();
        for (const e of [x, y, z]) N[e].add(n);
        flaechen.push([x, y, z, col]);
      }
    }
  }
  const nach = new Map();
  for (const [x, y, z, col] of flaechen) {
    if (!nach.has(col)) nach.set(col, { P: [], N: [], idx: [], neu: new Map() });
    const B = nach.get(col);
    for (const e of [x, y, z]) {
      if (!B.neu.has(e)) {
        B.neu.set(e, B.P.length / 3);
        B.P.push(...P[e].toArray());
        const n = N[e].lengthSq() > 1e-16 || !mitte ? N[e].clone().normalize() : P[e].clone().sub(mitte(Math.floor(e / seg))).normalize();
        B.N.push(...n.toArray());
      }
      B.idx.push(B.neu.get(e));
    }
  }
  for (const [col, B] of nach) F.mesh(B.P, B.N, B.idx, col);
}

/**
 * Ein runder Schlauch entlang der Bahn: je Stützpunkt [x, y, z, halbe Breite, halbe Höhe]. farbe(t, a): seine Farbe bei t (0 … 1), a –
 * der Winkel um ihn herum (0 oben, ± zur Seite, π unten). Beide Enden laufen spitz zu, wenn die Radien dort klein sind.
 */
export function schlauch(F, bahn, farbe, { ringe = 14, seg = 12 } = {}) {
  const netz = [];
  const mitte = [];
  const S = new THREE.Vector3();
  for (let i = 0; i <= ringe; i++) {
    const t = i / ringe;
    const [p, v, w] = [auf(bahn, t), auf(bahn, Math.max(0, t - 0.01)), auf(bahn, Math.min(1, t + 0.01))];
    const T = new THREE.Vector3(w[0] - v[0], w[1] - v[1], w[2] - v[2]).normalize();
    // (die Seite dreht sich mit der Bahn mit und springt nicht, wo sie senkrecht steht)
    if (i === 0) {
      S.set(0, 1, 0).cross(T);
      if (S.length() < 0.5) S.set(1, 0, 0);
    }
    S.addScaledVector(T, -T.dot(S)).normalize();
    const U = new THREE.Vector3().crossVectors(T, S);
    mitte.push(new THREE.Vector3(p[0], p[1], p[2]));
    netz.push(Array.from({ length: seg }, (_, k) => {
      const a = (k / seg) * TAU;
      const [s, u] = [Math.sin(a) * Math.max(0.0005, p[3]), Math.cos(a) * Math.max(0.0005, p[4])];
      return new THREE.Vector3(p[0], p[1], p[2]).addScaledVector(S, s).addScaledVector(U, u);
    }));
  }
  haut(F, netz, (i, k) => {
    const w = ((k + 0.5) / seg) * TAU;
    return farbe((i + 0.5) / ringe, w > Math.PI ? w - TAU : w);
  }, (i) => mitte[i]);
}
