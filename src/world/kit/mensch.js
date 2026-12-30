// Stadt-Baukasten, Teil Menschen: die Maße eines Körpers (masse) und die Röhre (tube) mit geteilten Ecken und ovalem
// Querschnitt. Proportion Kopf zu Körpergröße 1 : 3,5 (29.12.2026, Michael: „Bei den Figuren soll der knuffige Plüschstil optimiert
// werden.“, „Eher Passanten und andere Tiere“; seit dem 23.12. 1 : 4, davor 1 : 4,5). So groß wie bisher sind sie geblieben, damit
// sie zu Wagen und Türen passen: Nur der Kopf ist größer, die Beine sind kürzer und dicker. Die Statur macht schmal oder kräftig, Kinder sind kleiner und haben einen verhältnismäßig größeren Kopf. Den Körper dazu baut figur.js,
// seine Haltungen stehen in haltung.js.
const TAU = Math.PI * 2;

/** Kopf zu Körpergröße und Größe eines Erwachsenen (m). */
export const FORM = { kopf: 3.5, H: 1.68 };

// --- kleine Vektorhelfer ---------------------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * Röhre entlang der Punkte pts mit elliptischem Querschnitt rad[i] = [quer, tief] (oder eine Zahl). Benachbarte Ringe
 * teilen ihre Ecken (keine Naht je Abschnitt), die Normalen sind rund (Ellipse, mit Neigung bei sich ändernder Dicke).
 * o.seg Ecken je Ring, o.side Querrichtung am Anfang (sonst eine beliebige), o.rot[i] Drehung des Rings um die Achse,
 * o.capA / o.capB: Ende mit Kuppe schließen ('flach': flacher Fächer, Zahl: Fächer mit so weit vorstehender Spitze), o.ks[i] Helligkeit je Ring, o.phase Winkel der ersten Ecke.
 */
export function tube(part, pts, rad, col, o = {}) {
  const n = pts.length;
  const seg = o.seg ?? 6;
  const R = rad.map((r) => (typeof r === 'number' ? [r, r] : r));
  const T = pts.map((_, i) => norm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
  // Rahmen mitführen (parallel transport): die Querrichtung bleibt senkrecht zur Achse und dreht sich nicht unnötig
  let side = o.side ?? (Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
  const P = [];
  const N = [];
  const K = o.ks ? [] : null;
  const ph = o.phase ?? 0;
  const ring = (p, t, s, f, r, slope, k) => {
    for (let j = 0; j < seg; j++) {
      const a = ph + (j / seg) * TAU;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      P.push(p[0] + s[0] * c * r[0] + f[0] * sn * r[1], p[1] + s[1] * c * r[0] + f[1] * sn * r[1], p[2] + s[2] * c * r[0] + f[2] * sn * r[1]);
      const nn = norm(add(add([s[0] * c / r[0], s[1] * c / r[0], s[2] * c / r[0]], f, sn / r[1]), t, slope / Math.max(r[0], r[1])));
      N.push(nn[0], nn[1], nn[2]);
      if (K) K.push(k);
    }
  };
  const frames = [];
  for (let i = 0; i < n; i++) {
    side = norm(sub(side, T[i].map((v) => v * dot(side, T[i]))));
    let s = side;
    let f = cross(s, T[i]);
    const rr = o.rot ? o.rot[i] ?? 0 : 0;
    if (rr) {
      const c = Math.cos(rr);
      const sn = Math.sin(rr);
      const s2 = add(s.map((v) => v * c), f, sn);
      f = add(f.map((v) => v * c), s, -sn);
      s = s2;
    }
    frames.push([s, f]);
    // Neigung: wie stark sich die Dicke längs der Achse ändert (für die Normale)
    const i0 = Math.max(0, i - 1);
    const i1 = Math.min(n - 1, i + 1);
    const dl = len(sub(pts[i1], pts[i0])) || 1;
    const slope = -((R[i1][0] + R[i1][1]) - (R[i0][0] + R[i0][1])) / 2 / dl * Math.max(R[i][0], R[i][1]);
    ring(pts[i], T[i], s, f, R[i], slope, o.ks ? o.ks[i] : 1);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b = i * seg + ((j + 1) % seg);
      idx.push(a, b, b + seg, a, b + seg, a + seg);
    }
  }
  // Kuppen: ein Zwischenring und eine Spitze, beide mit Normalen zur Kugel hin; 'flach': nur ein flacher Fächer zur
  // Spitze (wo man kaum hinsieht, z. B. zwischen den Beinen)
  const cap = (end, art) => {
    const flach = art === 'flach' || typeof art === 'number';
    const i = end ? n - 1 : 0;
    const t = end ? T[i] : T[i].map((v) => -v);
    const [s, f] = frames[i];
    const r = R[i];
    const base = P.length / 3;
    const k = o.ks ? o.ks[i] : 1;
    if (flach) {
      const tip = add(pts[i], t, Math.max(r[0], r[1]) * (typeof art === 'number' ? art : 0.15));
      P.push(tip[0], tip[1], tip[2]);
      N.push(t[0], t[1], t[2]);
      if (K) K.push(k);
      for (let j = 0; j < seg; j++) idx.push(i * seg + j, i * seg + ((j + 1) % seg), base);
      return;
    }
    const m = add(pts[i], t, Math.max(r[0], r[1]) * 0.5);
    for (let j = 0; j < seg; j++) {
      const a = ph + (j / seg) * TAU;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      P.push(m[0] + s[0] * c * r[0] * 0.78 + f[0] * sn * r[1] * 0.78, m[1] + s[1] * c * r[0] * 0.78 + f[1] * sn * r[1] * 0.78, m[2] + s[2] * c * r[0] * 0.78 + f[2] * sn * r[1] * 0.78);
      const nn = norm(add(add(s.map((v) => v * c * 0.7), f, sn * 0.7), t, 0.7));
      N.push(nn[0], nn[1], nn[2]);
      if (K) K.push(k);
    }
    const tip = add(pts[i], t, Math.max(r[0], r[1]) * 0.82);
    P.push(tip[0], tip[1], tip[2]);
    N.push(t[0], t[1], t[2]);
    if (K) K.push(k);
    const ring0 = i * seg;
    for (let j = 0; j < seg; j++) {
      const j1 = (j + 1) % seg;
      idx.push(ring0 + j, ring0 + j1, base + j1, ring0 + j, base + j1, base + j);
      idx.push(base + j, base + j1, base + seg);
    }
  };
  if (o.capA) cap(false, o.capA);
  if (o.capB) cap(true, o.capB);
  part.mesh(P, N, idx, col, o, null, K);
  return frames;
}

/**
 * Maße eines Körpers: Größe s (1 = Erwachsener), Statur st (1 schmal … 1,12 kräftig), Kind (etwas größerer Kopf).
 * Alle Höhen ab Sohle, Breiten von der Mitte. Die Zahlenpaare (a, b) gelten für Kopf 1 : 3,2 und 1 : 4,5; ein Kind
 * (Kopf 1 : 3,4) liegt dazwischen wie die Erwachsenen.
 */
export function masse(s = 1, st = 1) {
  const F = FORM;
  const kind = s < 0.9;
  // Kinder: Kopf verhältnismäßig größer (eine halbe Stufe näher am Kindchenschema)
  const k = kind ? F.kopf - 0.5 : F.kopf;
  const H = F.H * s;
  const t = (k - 3.2) / 1.3; // 0 = Plüsch 1 : 3,2, 1 = natürlich 1 : 4,5
  const lerp = (a, b) => a + (b - a) * t;
  const Dh = H / k;
  const hr = Dh / 2 / 0.98;
  const hals = H * -0.012; // der Kopf sitzt auf dem Kragen, ohne Hals (Plüsch)
  const yN = H - Dh - hals; // Halsansatz (oberer Rand des Rumpfs)
  const hipY = H * lerp(0.332, 0.44);
  const yS = yN - H * lerp(0.044, 0.05); // Schultergelenk
  const w = st * (H / 1.6); // Breiten wachsen mit der Größe, die Statur macht schmal oder kräftig
  const ws = (a, b) => lerp(a, b) * w;
  const ANK = 0.064 * s;
  const bein = hipY - ANK;
  return {
    s, st, H, k, t, Dh, hr, hals, yN, hipY, yS, ANK,
    hipX: ws(0.1, 0.088),
    schulter: ws(0.19, 0.172), // halbe Schulterbreite (Gelenk)
    arm: (yS - hipY) * lerp(1.04, 1.22), // Schulter bis Mitte der Hand
    bein, // Hüfte bis Knöchel, gestreckt
    oberschenkel: ws(0.096, 0.098),
    knie: ws(0.09, 0.074),
    knoechel: ws(0.08, 0.058),
    oberarm: ws(0.074, 0.066),
    ellbogen: ws(0.07, 0.056),
    handgelenk: ws(0.066, 0.048),
    hand: ws(0.084, 0.068),
    schuh: ws(0.104, 0.082),
    schritt: bein / 0.496, // Schrittlänge im Verhältnis zur heutigen Figur (Bein 0,496 m)
  };
}
