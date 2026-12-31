// Halt: Welche Teile eines Bausteins berühren nichts, das am Ende auf dem Boden steht?
//
// Dasselbe suchen schwebend (durchsicht.mjs) mit achsparallelen Hüllen und schwebt (ebenen.mjs) in einem Raster. Beide melden nur,
// was ringsum weit weg ist: Ein Ring um einen Mast, ein Zifferblatt vor der Wand oder eine Drehtür vor der Fassade liegen in der
// Hülle ihres Nachbarn und fallen dort nicht auf. Hier zählt der wirkliche Abstand von Dreieck zu Dreieck.

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const zwischen = (v) => Math.min(1, Math.max(0, v));

/** Abstand² vom Punkt p zum Punkt a + ab · v + ac · w. */
const bis = (p, a, ab, v, ac, w) => (p[0] - a[0] - ab[0] * v - ac[0] * w) ** 2 + (p[1] - a[1] - ab[1] * v - ac[1] * w) ** 2 + (p[2] - a[2] - ab[2] * v - ac[2] * w) ** 2;

/** Abstand² vom Punkt p zum Dreieck D, nach den Bereichen von Ecken, Kanten und Fläche. */
function zumDreieck(p, [a, b, c]) {
  const [ab, ac] = [minus(b, a), minus(c, a)];
  const [ap, bp, cp] = [minus(p, a), minus(p, b), minus(p, c)];
  const [d1, d2, d3, d4, d5, d6] = [mal(ab, ap), mal(ac, ap), mal(ab, bp), mal(ac, bp), mal(ab, cp), mal(ac, cp)];
  if (d1 <= 0 && d2 <= 0) return bis(p, a, ab, 0, ac, 0);
  if (d3 >= 0 && d4 <= d3) return bis(p, a, ab, 1, ac, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return bis(p, a, ab, d1 / (d1 - d3 || 1), ac, 0);
  if (d6 >= 0 && d5 <= d6) return bis(p, a, ab, 0, ac, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return bis(p, a, ab, 0, ac, d2 / (d2 - d6 || 1));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1);
    return bis(p, a, ab, 1 - w, ac, w);
  }
  const n = va + vb + vc || 1;
  return bis(p, a, ab, vb / n, ac, vc / n);
}

/** Abstand² der Strecken p1–q1 und p2–q2. */
function zurStrecke(p1, q1, p2, q2) {
  const [d1, d2, r] = [minus(q1, p1), minus(q2, p2), minus(p1, p2)];
  const [a, e, f, c] = [mal(d1, d1), mal(d2, d2), mal(d2, r), mal(d1, r)];
  let [s, t] = [0, 0];
  if (a < 1e-12) t = e < 1e-12 ? 0 : zwischen(f / e);
  else if (e < 1e-12) s = zwischen(-c / a);
  else {
    const b = mal(d1, d2);
    const n = a * e - b * b;
    s = n > 1e-12 ? zwischen((b * f - c * e) / n) : 0;
    t = (b * s + f) / e;
    if (t < 0 || t > 1) {
      t = zwischen(t);
      s = zwischen((b * t - c) / a);
    }
  }
  return (r[0] + d1[0] * s - d2[0] * t) ** 2 + (r[1] + d1[1] * s - d2[1] * t) ** 2 + (r[2] + d1[2] * s - d2[2] * t) ** 2;
}

/** Geht die Strecke p–q durch das Dreieck? */
function durchstoesst(p, q, [a, b, c]) {
  const [d, e1, e2] = [minus(q, p), minus(b, a), minus(c, a)];
  const h = kreuz(d, e2);
  const det = mal(e1, h);
  if (Math.abs(det) < 1e-14) return false;
  const s = minus(p, a);
  const u = mal(s, h) / det;
  if (u < 0 || u > 1) return false;
  const k = kreuz(s, e1);
  const v = mal(d, k) / det;
  const t = mal(e2, k) / det;
  return v >= 0 && u + v <= 1 && t >= 0 && t <= 1;
}

/** Liegen zwei Dreiecke höchstens √g2 Meter auseinander? */
export function nahe(A, B, g2) {
  for (let i = 0; i < 3; i++) if (zumDreieck(A[i], B) <= g2 || zumDreieck(B[i], A) <= g2) return true;
  for (let i = 0; i < 3; i++) {
    const [p, q] = [A[i], A[(i + 1) % 3]];
    if (durchstoesst(p, q, B) || durchstoesst(B[i], B[(i + 1) % 3], A)) return true;
    for (let j = 0; j < 3; j++) if (zurStrecke(p, q, B[j], B[(j + 1) % 3]) <= g2) return true;
  }
  return false;
}

/** Kästchenbaum über die Hüllen der Dreiecke. such(i, luft, fn) ruft fn(j) für alle, deren Hülle näher als luft an der von i liegt, bis fn wahr ist. */
function kaestchen(tris) {
  const n = tris.length;
  const [L, H] = [new Float64Array(n * 3), new Float64Array(n * 3)];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const [a, b, c] = tris[i].p;
    L[i * 3 + k] = Math.min(a[k], b[k], c[k]);
    H[i * 3 + k] = Math.max(a[k], b[k], c[k]);
  }
  const reihe = Int32Array.from({ length: n }, (_, i) => i);
  const knoten = [];
  const baue = (von, ende) => {
    const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
    for (let q = von; q < ende; q++) for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], L[reihe[q] * 3 + k]);
      hi[k] = Math.max(hi[k], H[reihe[q] * 3 + k]);
    }
    const nr = knoten.length;
    const kasten = { lo, hi, von, ende, links: -1, rechts: -1 };
    knoten.push(kasten);
    if (ende - von > 6) {
      const s = [0, 1, 2].reduce((a, k) => (hi[k] - lo[k] > hi[a] - lo[a] ? k : a), 0);
      reihe.set(reihe.slice(von, ende).sort((a, b) => L[a * 3 + s] + H[a * 3 + s] - L[b * 3 + s] - H[b * 3 + s]), von);
      const mitte = (von + ende) >> 1;
      kasten.links = baue(von, mitte);
      kasten.rechts = baue(mitte, ende);
    }
    return nr;
  };
  if (n) baue(0, n);
  const such = (i, luft, fn) => {
    const [a, b, c] = [L[i * 3] - luft, L[i * 3 + 1] - luft, L[i * 3 + 2] - luft];
    const [d, e, f] = [H[i * 3] + luft, H[i * 3 + 1] + luft, H[i * 3 + 2] + luft];
    const offen = [0];
    while (offen.length) {
      const { lo, hi, von, ende, links, rechts } = knoten[offen.pop()];
      if (lo[0] > d || hi[0] < a || lo[1] > e || hi[1] < b || lo[2] > f || hi[2] < c) continue;
      if (links >= 0) offen.push(links, rechts);
      else for (let q = von; q < ende; q++) {
        const j = reihe[q];
        if (L[j * 3] <= d && H[j * 3] >= a && L[j * 3 + 1] <= e && H[j * 3 + 1] >= b && L[j * 3 + 2] <= f && H[j * 3 + 2] >= c && fn(j)) return true;
      }
    }
    return false;
  };
  return { L, H, such };
}

/**
 * Teile ohne Halt: Was über gemeinsame Ecken zusammenhängt, ist ein Körper. Liegt ein anderer höchstens luft Meter daneben, hält er sich
 * daran fest. Gemeldet wird jede Gruppe, die so nirgends auf den Boden (tiefster Punkt unter boden) kommt und größer als klein ist.
 * Ein Stück, das ganz über dem Boden liegt, hängt an einem anderen (ein Schild an seinen Masten): Dort hält die größte Gruppe.
 * tris: flaechen (ebenen.mjs). Ergebnis: [{ gross, lo, hi, n }], das größte zuerst.
 */
export function haltlos(tris, { luft = 0.11, boden = 0.15, klein = 0.12 } = {}) {
  const n = tris.length;
  // zu[n] steht für den Boden
  const zu = Int32Array.from({ length: n + 1 }, (_, i) => i);
  const wurzel = (i) => {
    while (zu[i] !== i) i = zu[i] = zu[zu[i]];
    return i;
  };
  const ecken = new Map();
  for (let i = 0; i < n; i++) for (const p of tris[i].p) {
    const k = `${Math.round(p[0] * 1000)},${Math.round(p[1] * 1000)},${Math.round(p[2] * 1000)}`;
    const j = ecken.get(k);
    if (j === undefined) ecken.set(k, i);
    else zu[wurzel(i)] = wurzel(j);
  }
  const { L, H, such } = kaestchen(tris);
  let steht = false;
  for (let i = 0; i < n; i++) if (L[i * 3 + 1] < boden) {
    zu[wurzel(i)] = wurzel(n);
    steht = true;
  }
  // Jede Gruppe sucht sich einen Nachbarn, bis keine mehr einen findet
  const gruppen = () => {
    const m = new Map();
    for (let i = 0; i < n; i++) {
      const w = wurzel(i);
      if (w === wurzel(n)) continue;
      if (!m.has(w)) m.set(w, []);
      m.get(w).push(i);
    }
    return m;
  };
  const g2 = luft * luft;
  let offen = gruppen();
  for (let neu = true; neu && offen.size;) {
    neu = false;
    for (const teile of offen.values()) for (const i of teile) {
      const ich = wurzel(i);
      let anderer = -1;
      if (such(i, luft, (j) => wurzel(j) !== ich && nahe(tris[i].p, tris[j].p, g2) && (anderer = j) >= 0)) {
        zu[ich] = wurzel(anderer);
        neu = true;
        break;
      }
    }
    if (neu) offen = gruppen();
  }
  return [...offen.values()].map((teile) => {
    const [lo, hi] = [[0, 1, 2].map((k) => Math.min(...teile.map((i) => L[i * 3 + k]))), [0, 1, 2].map((k) => Math.max(...teile.map((i) => H[i * 3 + k])))];
    return { gross: Math.hypot(...minus(hi, lo)), lo, hi, n: teile.length };
  }).sort((a, b) => b.gross - a.gross).slice(steht ? 0 : 1).filter((g) => g.gross > klein);
}
