// Stadt-Baukasten, Teil Menschen: der Grundkörper der Figuren (Ausbaustufe „Stylized 3D“, Prototyp Paket B10,
// ausgerollt in B11). Ein modularer Körper statt Röhre und Stäben: Rumpf mit ovalem Querschnitt und echter
// Schulterbreite, Becken, getrennte Beine mit Knie, Ober- und Unterarm mit Ellbogen, Fäustlinge, Keilschuhe, Hals.
// Alles aus durchgehenden Röhren (tube): benachbarte Ringe teilen ihre Ecken, so bleiben die Figuren nach dem
// Verschmelzen (citycore.js teilung) mit wenigen Ecken (Michaels Regel vom 12.12.: der Adreno rechnet jede Ecke).
// Proportion Kopf zu Körpergröße 1 : 4,5 (Gate 4, E7: natürlicher als die Plüschfigur mit 1 : 3,2); zwei Staturen
// (schmal, kräftig), Kinder skaliert und mit verhältnismäßig größerem Kopf. Die Haltungen (people.js NEU_POSES,
// walkPose) geben nur Richtungen und Fußpunkte vor; Knie und Ellbogen setzt eine Zwei-Gelenk-Lösung (ik). Gesicht,
// Frisuren, Hüte und Zubehör bleiben die der Plüschfiguren.
const TAU = Math.PI * 2;

/** Kopf zu Körpergröße und Größe eines Erwachsenen (m). */
export const FORM = { kopf: 4.5, H: 1.68 };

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
const rotY = (p, a) => {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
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
 * Dieselbe Röhre (Punkte pts, Radien rad wie bei tube) ohne Knicke: zwischen je zwei Punkten teile Stücke auf einer Kurve
 * durch alle Punkte (Catmull–Rom). Für Ellbogen und Zipfelmütze, wo die Kamera nah herangeht. Ergebnis: [pts, rad].
 */
export function glatt(pts, rad, teile = 3) {
  const P = [];
  const R = [];
  const kurve = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    for (let k = 0; k < teile; k++) {
      const t = k / teile;
      P.push(b.map((_, j) => kurve(a[j], b[j], c[j], d[j], t)));
      R.push(rad[i] + (rad[i + 1] - rad[i]) * t);
    }
  }
  P.push(pts.at(-1));
  R.push(rad.at(-1));
  return [P, R];
}

/**
 * Zwei Gelenke (Hüfte–Knie–Knöchel, Schulter–Ellbogen–Hand): Mittelgelenk zwischen a und Ziel t bei Längen l1, l2,
 * zur Seite pref hin gebeugt. Ist das Ziel zu weit weg, wird es auf die gestreckte Länge herangeholt.
 */
export function ik(a, t, l1, l2, pref) {
  let d = sub(t, a);
  let dist = len(d);
  const max = (l1 + l2) * 0.999;
  if (dist > max) {
    d = d.map((v) => (v / dist) * max);
    dist = max;
  }
  dist = Math.max(dist, Math.abs(l1 - l2) + 1e-3);
  const u = norm(d);
  const x = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let p = sub(pref, u.map((v) => v * dot(pref, u)));
  if (len(p) < 1e-4) p = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
  p = norm(p);
  return { mid: add(add(a, u, x), p, h), end: add(a, u, dist) };
}

/**
 * Maße eines Körpers: Größe s (1 = Erwachsener), Statur st (1 schmal … 1,12 kräftig), Kind (etwas größerer Kopf).
 * Alle Höhen ab Sohle, Breiten von der Mitte. Die Zahlenpaare (a, b) gelten für Kopf 1 : 3,2 und 1 : 4,5; ein Kind
 * (Kopf 1 : 3,9) liegt dazwischen.
 */
export function masse(s = 1, st = 1) {
  const F = FORM;
  const kind = s < 0.9;
  // Kinder: Kopf verhältnismäßig größer (eine halbe Stufe näher am Kindchenschema)
  const k = kind ? F.kopf - 0.6 : F.kopf;
  const H = F.H * s;
  const t = (k - 3.2) / 1.3; // 0 = Plüsch 1 : 3,2, 1 = natürlich 1 : 4,5
  const lerp = (a, b) => a + (b - a) * t;
  const Dh = H / k;
  const hr = Dh / 2 / 0.98;
  const hals = H * lerp(0.008, 0.02);
  const yN = H - Dh - hals; // Halsansatz (oberer Rand des Rumpfs)
  const hipY = H * lerp(0.354, 0.445);
  const yS = yN - H * lerp(0.03, 0.045); // Schultergelenk
  const w = st * (H / 1.6); // Breiten wachsen mit der Größe, die Statur macht schmal oder kräftig
  const ws = (a, b) => lerp(a, b) * w;
  const ANK = 0.064 * s;
  const bein = hipY - ANK;
  return {
    s, st, H, k, t, Dh, hr, hals, yN, hipY, yS, ANK,
    hipX: ws(0.1, 0.088),
    schulter: ws(0.19, 0.172), // halbe Schulterbreite (Gelenk)
    arm: (yS - hipY) * lerp(0.95, 1.22), // Schulter bis Mitte der Hand
    bein, // Hüfte bis Knöchel, gestreckt
    // Rumpf je Höhe [quer, tief]: Becken unten, Hüfte, Taille, Brust, Schulter, Kragen
    rumpf: {
      becken: [ws(0.17, 0.158), ws(0.13, 0.108)],
      // Hüfte so breit wie Hüftgelenk und Oberschenkel zusammen (B11: keine Stufe außen zwischen Becken und Bein)
      huefte: [ws(0.198, 0.18), ws(0.155, 0.124)],
      taille: [ws(0.196, 0.158), ws(0.152, 0.11)],
      brust: [ws(0.2, 0.178), ws(0.15, 0.12)],
      // Schulterring breiter als das Gelenk und runder: er reicht über den Armansatz (B11: keine Ecke an der Schulter)
      schulter: [ws(0.21, 0.196), ws(0.13, 0.118)],
      kragen: [ws(0.11, 0.1), ws(0.09, 0.082)],
    },
    oberschenkel: ws(0.085, 0.092),
    knie: ws(0.08, 0.068),
    knoechel: ws(0.072, 0.052),
    oberarm: ws(0.066, 0.06),
    ellbogen: ws(0.062, 0.05),
    handgelenk: ws(0.06, 0.043),
    hand: ws(0.078, 0.062),
    schuh: ws(0.09, 0.075),
    schritt: bein / 0.496, // Schrittlänge im Verhältnis zur heutigen Figur (Bein 0,496 m)
  };
}

/** Drehung um die Senkrechte (Gegendrehung des Oberkörpers beim Gehen). */
export const dreh = rotY;
export { sub, add, norm, dot, len };
