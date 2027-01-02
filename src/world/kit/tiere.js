// Stadt-Baukasten, Teil Tiere: Taube, Ente, Schwan, Koi und Frosch an den Brunnen, das Reh am Waldrand, Rentier, Giraffe und
// Elefant an ihren Wahrzeichen und das Eichhörnchen der Server-Farm, alle als Plüschtiere (23.12.2026, Michael: „Menschliche
// und tierische NPCs sollen mehr nach Plüsch aussehen“). Die Hunde gehören zu ihren Menschen und stehen in figur.js.
//
// Jedes Tier ist ein Schnitt aus wenigen prall gestopften Teilen (wulst), aufgenähtem Filz (filz) und Knopfaugen (auge), in
// echten Metern, Blick nach +z. Die Kleinen kommen in die Eimer ihres Ortsstücks (tierStueck): Aus ihrer Entfernung zählt die
// Form, und sie kosten keinen Aufruf mehr. Die Großen sind eigene Netze aus demselben Stoff wie die Menschen (tierNetz,
// pluesch.js). Flor und Stiche sind dort so viel gröber, wie das Tier größer ist als ein Stofftier zum Mitnehmen (mass).
//
// Die Tiere der Weiden (weidetiere.js) näht ein eigenes Modul aus denselben Teilen.
import * as THREE from 'three';
import { FIGUR } from '../../curve.js';
import { amStueck, ohneWurf } from '../../util.js';
import { FAR_LAYER } from '../farshadow.js';
import { CITY, PAL, lin, mix, rng } from './citycore.js';
import { FACH, Netz } from './figur.js';
import { NAHT } from './pluesch.js';
import { stil } from './stil.js';

const TAU = Math.PI * 2;
const D = Math.PI / 180;
const F = FACH;

export const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((q) => q / l);
};
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const plus = (a, b, t = 1) => a.map((v, i) => v + b[i] * t);
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Winkel rundum (0 = Rücken) aus denen der rechten Hälfte, gespiegelt; 0 und 180 stehen einmal da. */
export const rundum = (...halb) => [...halb, ...halb.filter((a) => a > 0 && a < 180).reverse().map((a) => 360 - a)].map((a) => a * D);

/**
 * Prall gestopfte Wurst längs der Reihen [x, y, z, breit, hoch, k = 1]: halbe Breite quer nach x, halbe Höhe quer zur Bahn, k
 * Helligkeit. Rumpf, Hals, Kopf, Bein, Rüssel und Flügel sind solche Würste. winkel: Richtungen der Ecken, 0 ist der Rücken (bei
 * einer Bahn nach vorn oben, nach oben hinten, nach unten vorn). fach(i, w, j): Farbe zwischen Reihe i und i + 1 beim Winkel w
 * (rad, 0 … π, Mitte des Felds; j seine Nummer, wo links anders aussehen soll als rechts), oder [f, g, e]: f nur das Dreieck an der
 * Ecke e des Felds (0 … 3 reihum), g der Rest; so laufen Flecken schräg statt in Treppen. o.anfang, o.ende: so weit wölbt sich die
 * Kuppe über die erste und die letzte Reihe hinaus (fehlt: offen). o.offen: der Ring schließt sich nicht (Flügel). o.laengs: Winkel
 * einer Ecke (0 … π), an der zu beiden Seiten eine Naht entlangläuft, von der Reihe o.ab bis zur Reihe o.bis; o.ring: Nummern der
 * Reihen mit einer Naht rundum. o.wackel(i, j): so weit [rundum (rad), längs (m), hinaus (m)] liegt eine Ecke neben ihrem Platz
 * (Locken eines Schafs). o.fleck: { wert(i, j), farben: [im Fleck, daneben] }: Der Fleck reicht so weit, wie wert größer als null
 * ist, und sein Rand läuft quer durch die Felder, wo er wirklich liegt, statt an ihren Kanten entlang. Die Normalen kommen aus dem Netz selbst, so stimmt das Licht auch auf dicken Enden.
 * Ergebnis: das Netz (für aufgenähte Flecken, siehe giraffe).
 */
export function wulst(N, reihen, winkel, fach, o = {}) {
  const n = reihen.length;
  const m = winkel.length;
  const mitte = reihen.map((r) => r.slice(0, 3));
  const bahn = mitte.map((_, i) => norm(plus(mitte[Math.min(n - 1, i + 1)], mitte[Math.max(0, i - 1)], -1)));
  const ort = reihen.map(([, , , breit, hoch], i) => {
    const t = bahn[i];
    const u = norm(plus([1, 0, 0], t, -t[0]));
    const s = kreuz(t, u);
    return winkel.map((a, j) => {
      const [da, l, r = 0] = o.wackel ? o.wackel(i, j) : [0, 0];
      return plus(plus(plus(mitte[i], u, Math.sin(a + da) * (breit + r)), s, Math.cos(a + da) * (hoch + r)), t, l);
    });
  });
  const spitze = [o.anfang === undefined ? null : plus(mitte[0], bahn[0], -o.anfang), o.ende === undefined ? null : plus(mitte[n - 1], bahn[n - 1], o.ende)];
  const nachbar = (i, j) => (i < 0 ? spitze[0] ?? ort[0][j] : i >= n ? spitze[1] ?? ort[n - 1][j] : ort[i][j]);
  const seite = (j) => (o.offen ? Math.min(m - 1, Math.max(0, j)) : (j + m) % m);
  const normal = (i, j) => {
    const quer = plus(ort[i][seite(j + 1)], ort[i][seite(j - 1)], -1);
    const v = norm(kreuz(quer, plus(nachbar(i + 1, j), nachbar(i - 1, j), -1)));
    return mal(v, plus(ort[i][j], mitte[i], -1)) < 0 ? v.map((q) => -q) : v;
  };
  // Nähte: Weg längs der Mitte und längs der Naht selbst bis zu jeder Reihe
  const laenge = (punkte) => punkte.reduce((a, q, i) => [...a, i ? a[i - 1] + Math.hypot(...plus(q, punkte[i - 1], -1)) : 0], []);
  const lang = laenge(mitte);
  const saum = o.laengs === undefined ? null : laenge(ort.map((r) => r[winkel.findIndex((a) => Math.abs(a - o.laengs) < 1e-6)]));
  const dick = (i) => (reihen[i][3] + reihen[i][4]) / 2;
  const halb = (a) => Math.abs(a - TAU * Math.round(a / TAU));
  const merk = new Map();
  const ecke = (i, jj, f, ring) => {
    const j = jj % m;
    const key = `${i}|${ring >= 0 ? jj : j}|${f}|${ring}`;
    let e = merk.get(key);
    if (e === undefined) {
      e = N.ecke(0, ...ort[i][j], ...normal(i, j), f, reihen[i][5] ?? 1);
      if (ring >= 0) N.naehe(e, (winkel[j] + (jj >= m ? TAU : 0)) * dick(ring), Math.abs(lang[i] - lang[ring]), OHNE);
      else if (ring === LAENGS) N.naehe(e, saum[i], Math.abs(halb(winkel[j]) - o.laengs) * dick(i), OHNE);
      merk.set(key, e);
    }
    return e;
  };
  // Eine Ecke auf der Kante zwischen zwei anderen, t von a nach b
  const dazwischen = (a, b, t) => {
    if (a > b) return dazwischen(b, a, 1 - t);
    const key = `${a}/${b}`;
    let e = merk.get(key);
    if (e === undefined) {
      const zwischen = (L, k) => L[a * 3 + k] + (L[b * 3 + k] - L[a * 3 + k]) * t;
      e = N.ecke(0, zwischen(N.p, 0), zwischen(N.p, 1), zwischen(N.p, 2), zwischen(N.n, 0), zwischen(N.n, 1), zwischen(N.n, 2), N.f[a], N.k[a]);
      N.naehe(e, zwischen(N.naht, 0), zwischen(N.naht, 1), zwischen(N.naht, 2));
      merk.set(key, e);
    }
    return e;
  };
  /** Ein Dreieck des Felds (seine Ecken [i, j]), am Rand des Flecks in zwei Farben geteilt. */
  const geteilt = (E, ring) => {
    const v = E.map(([i, j]) => o.fleck.wert(i, j % m));
    const im = v.map((q) => q > 0);
    const an = (k, f) => ecke(...E[k], o.fleck.farben[f ? 0 : 1], ring);
    const einer = [0, 1, 2].find((k) => im[k] !== im[(k + 1) % 3] && im[k] !== im[(k + 2) % 3]);
    if (einer === undefined) return N.drei(an(0, im[0]), an(1, im[0]), an(2, im[0]));
    const [a, b, c] = [einer, (einer + 1) % 3, (einer + 2) % 3];
    const schnitt = (k, l, f) => dazwischen(an(k, f), an(l, f), Math.min(0.96, Math.max(0.04, v[k] / (v[k] - v[l]))));
    N.drei(an(a, im[a]), schnitt(a, b, im[a]), schnitt(a, c, im[a]));
    N.vier(schnitt(a, b, im[b]), an(b, im[b]), an(c, im[b]), schnitt(a, c, im[b]));
  };
  const felder = o.offen ? m - 1 : m;
  const mitten = Array.from({ length: felder }, (_, j) => halb((winkel[j] + (j + 1 < m ? winkel[j + 1] : winkel[0] + TAU)) / 2));
  for (let i = 0; i < n - 1; i++) {
    const ring = o.ring?.includes(i) ? i : o.ring?.includes(i + 1) ? i + 1 : saum && i >= (o.ab ?? 0) && i < (o.bis ?? n) ? LAENGS : KEINE;
    for (let j = 0; j < felder; j++) {
      if (o.fleck) {
        // (die Teilung wechselt von Feld zu Feld, so bekommt kein Rand eine Schlagseite)
        const [a, b, c, d] = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]];
        for (const E of (i + j) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) geteilt(E, ring);
        continue;
      }
      const f = fach(i, mitten[j], j);
      const [eins, rest, e] = Array.isArray(f) ? f : [f, f, 1];
      const an = (q, farbe) => ecke(i + ((q & 3) >> 1), j + (((q + 1) & 3) >> 1), farbe, ring);
      N.drei(an(e + 3, eins), an(e, eins), an(e + 1, eins));
      N.drei(an(e + 3, rest), an(e + 1, rest), an(e + 2, rest));
    }
  }
  spitze.forEach((p, ende) => {
    if (!p) return;
    const i = ende ? n - 1 : 0;
    const merkt = new Map();
    for (let j = 0; j < felder; j++) {
      const feld = o.fleck ? o.fleck.farben[o.fleck.wert(i, j) + o.fleck.wert(i, (j + 1) % m) > 0 ? 0 : 1] : fach(ende ? n - 2 : 0, mitten[j], j);
      const f = Array.isArray(feld) ? feld[1] : feld;
      if (!merkt.has(f)) merkt.set(f, N.ecke(0, ...p, ...bahn[i].map((q) => (ende ? q : -q)), f, reihen[i][5] ?? 1));
      N.drei(ecke(i, j, f, KEINE), ecke(i, j + 1, f, KEINE), merkt.get(f));
    }
  });
  return { ort, mitten, felder };
}
const OHNE = NAHT.keine * 1.5;
const KEINE = -1;
const LAENGS = -2;

/** Die Stelle, an der ein Strahl von p in Richtung r das bisher Gebaute zuerst trifft: { p, w } mit der Normalen w. */
function treffer(N, p, r) {
  // (ausgeschrieben, ohne Listen dazwischen: Für ein Gesicht laufen Dutzende Strahlen über alle Dreiecke des Kopfs)
  const P = N.p, I = N.i;
  const [px, py, pz] = p;
  const [rx, ry, rz] = r;
  let wo = -1, weit = Infinity, bx = 0, by = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ax = P[a], ay = P[a + 1], az = P[a + 2];
    const ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az;
    const vx = P[c] - ax, vy = P[c + 1] - ay, vz = P[c + 2] - az;
    const hx = ry * vz - rz * vy, hy = rz * vx - rx * vz, hz = rx * vy - ry * vx;
    const det = ux * hx + uy * hy + uz * hz;
    if (Math.abs(det) < 1e-12) continue;
    const sx = px - ax, sy = py - ay, sz = pz - az;
    const x = (sx * hx + sy * hy + sz * hz) / det;
    if (x < -1e-6 || x > 1 + 1e-6) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux;
    const y = (rx * qx + ry * qy + rz * qz) / det;
    const d = (vx * qx + vy * qy + vz * qz) / det;
    if (y < -1e-6 || x + y > 1 + 1e-6 || d < 0 || weit <= d) continue;
    wo = t;
    weit = d;
    bx = x;
    by = y;
  }
  if (wo < 0) throw new Error('tiere.js: der Strahl trifft das Tier nicht');
  const [a, b, c] = [I[wo], I[wo + 1], I[wo + 2]];
  return { d: weit, p: plus(p, r, weit), w: norm([0, 1, 2].map((k) => N.n[a * 3 + k] * (1 - bx - by) + N.n[b * 3 + k] * bx + N.n[c * 3 + k] * by)) };
}
/** Von außen auf das Tier: vom Punkt innen aus in Richtung nach, von weit draußen (oder aus dem Abstand ab) gesehen. */
export const auf = (N, innen, nach, ab = 6) => treffer(N, plus(innen, norm(nach), ab), norm(nach).map((q) => -q));

/** Rechtwinklig zu w: v zeigt möglichst nach oben, u nach der Seite. */
function achsen(w, oben) {
  const v = norm(plus(oben, w, -mal(oben, w)));
  return [kreuz(v, w), v];
}
/**
 * Filz: ein Stück mit dem Umriss [[x, y], …] (x zur Seite, y nach oben) um p, es schaut nach w und ist in der Mitte um hoch
 * gepolstert. o.hinten: Farbe der Rückseite (Ohren), o.liegt: Jede Ecke des Rands liegt auf dem Tier (Flicken, Punkte),
 * o.saum: Am Rand entlang läuft eine Reihe Stiche.
 */
export function filz(N, p, w, oben, umriss, hoch, f, o = {}) {
  const [u, v] = achsen(w, oben);
  const rand = umriss.map(([x, y]) => {
    const q = plus(plus(p, u, x), v, y);
    return o.liegt ? plus(treffer(N, plus(q, w, o.liegt), w.map((k) => -k)).p, w, hoch * 0.2) : q;
  });
  const m = [0, 1, 2].map((k) => rand.reduce((a, q) => a + q[k], 0) / rand.length);
  const n = rand.length;
  const lauf = rand.reduce((a, q, i) => [...a, a[i] + Math.hypot(...plus(rand[(i + 1) % n], q, -1))], [0]);
  const tief = rand.reduce((a, q) => a + Math.hypot(...plus(q, m, -1)), 0) / n;
  const grund = o.liegt ? treffer(N, plus(m, w, o.liegt), w.map((k) => -k)).p : m;
  for (const [s, farbe] of o.hinten === undefined ? [[1, f]] : [[1, f], [-1, o.hinten]]) {
    // (mit Saum hat jede Ecke ihren Lauf: Die erste steht am Ende noch einmal da, die Mitte in jedem Dreieck)
    const naht = (e, weg, ab) => (o.saum ? N.naehe(e, weg, ab, OHNE) : e);
    const ecke = (i) => naht(N.ecke(0, ...rand[i % n], ...plus(w.map((k) => k * s), norm(plus(rand[i % n], m, -1)), 0.8), farbe, o.k ?? 1), lauf[i], 0);
    const spitz = (i) => naht(N.ecke(0, ...plus(grund, w, hoch * s), ...w.map((k) => k * s), farbe, o.k ?? 1), (lauf[i] + lauf[i + 1]) / 2, tief);
    const r = Array.from({ length: o.saum ? n + 1 : n }, (_, i) => ecke(i));
    const eine = o.saum ? null : spitz(0);
    for (let i = 0; i < n; i++) N.drei(r[i], r[(i + 1) % r.length], eine ?? spitz(i));
  }
}
/** Zwischen die Reihen je n − 1 weitere, auf einer runden Kurve durch alle (Catmull-Rom). */
export const weich = (reihen, n) => reihen.slice(1).flatMap((c, i) => {
  const [a, b, d] = [reihen[Math.max(0, i - 1)], reihen[i], reihen[Math.min(reihen.length - 1, i + 2)]];
  return Array.from({ length: n }, (_, k) => {
    const t = (k + 1) / n;
    return b.map((v, j) => v + (t / 2) * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j]))));
  });
}).toSpliced(0, 0, reihen[0]);
/** Teilung eines Flügels (rad): außen gewölbt, innen ein flaches Feld. */
const FLUEGEL = [0, 52, 104, 160, 260].map((a) => a * D);
const oval = (rx, ry, n, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.sin(a0 + (i / n) * TAU) * rx, Math.cos(a0 + (i / n) * TAU) * ry]);
/** Ohr oder Blatt: unten schmal, in der Mitte breit, oben spitz (Länge l, Breite b, Fuß im Ursprung). */
export const blatt = (b, l) => [[0, 0], [0.4 * b, 0.22 * l], [0.5 * b, 0.52 * l], [0.27 * b, 0.86 * l], [0, l], [-0.27 * b, 0.86 * l], [-0.5 * b, 0.52 * l], [-0.4 * b, 0.22 * l]];

/** Ein Ohr mit runder Spitze (Länge l, Breite b, Fuß im Ursprung). */
export const rundblatt = (b, l) => [[0, 0], [0.34, 0.12], [0.48, 0.34], [0.5, 0.56], [0.4, 0.78], [0.22, 0.94], [0, 1], [-0.22, 0.94], [-0.4, 0.78], [-0.5, 0.56], [-0.48, 0.34], [-0.34, 0.12]].map(([x, y]) => [x * b, y * l]);

/**
 * Knopfauge am Tier, vom Punkt innen aus in Richtung nach: ein großer runder Knopf, oben das Licht und unten gegenüber sein kleiner
 * Widerschein (punkt: false – ohne). Bei wenigen Ecken (n) ist er flacher und hat nur das eine Licht.
 */
export function auge(N, innen, nach, r, { n = 8, punkt = true } = {}) {
  const { p, w } = auf(N, innen, nach);
  const [u, v] = achsen(w, [0, 1, 0]);
  const q = plus(p, w, r * 0.14);
  const an = (x, y, z) => plus(plus(plus(q, u, x * r), v, y * r), w, z * r);
  if (n < 8) N.kuppe(0, { p: q, w, u, v }, [r, r], r * 0.4, F.auge, { n, tief: 0.2 / r });
  else {
    const ring = (rr, z, k) => Array.from({ length: n }, (_, i) => {
      const [x, y] = [Math.cos((i / n) * TAU), Math.sin((i / n) * TAU)];
      return N.ecke(0, ...an(x * rr, y * rr, z), ...plus(plus(w.map((q_) => q_ * (1.05 - k)), u, x * k), v, y * k), F.auge);
    });
    const [R, I] = [ring(1, -0.2, 0.9), ring(0.68, 0.32, 0.5)];
    const m = N.ecke(0, ...an(0, 0, 0.46), ...w, F.auge);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      N.vier(R[i], R[j], I[j], I[i]);
      N.drei(I[i], I[j], m);
    }
  }
  if (!punkt) return;
  const s = Math.sign(-w[0] || 1);
  const licht = (x, y, g, ecken) => N.scheibe(0, an(x * s, y, n < 8 ? 0.3 : 0.41), plus(plus(w, v, y * 0.55), u, x * s * 0.55), r * g, F.glanz, { n: ecken });
  licht(0.26, 0.36, 0.3, n < 8 ? 5 : 8);
  if (n >= 8) licht(-0.3, -0.34, 0.15, 5);
}
/** Rosige Backe: ein flacher runder Flicken, der auf dem Tier liegt. */
export function backe(N, innen, nach, [rx, ry], n = 9) {
  const { p, w } = auf(N, innen, nach);
  filz(N, p, w, [0, 1, 0], oval(rx, ry, n), rx * 0.2, F.haut, { liegt: rx * 2 });
}
/** Gestickter Faden auf dem Tier: von innen aus in die Richtungen bahn gesehen, r dick (Mund, Lider). */
export function faden(N, innen, bahn, r, f = F.auge) {
  N.schlauch(0, bahn.map((nach) => {
    const { p, w } = auf(N, innen, nach);
    return plus(p, w, r * 0.5);
  }), bahn.map((_, i) => (i % (bahn.length - 1) ? r : r * 0.75)), f, { n: 5, spitze: r * 0.6, anfang: r * 0.6 });
}
/** Ein Lächeln vor innen: so breit (rad nach jeder Seite), die Mitte so tief und die Winkel um hoch darüber (rad). */
export const laecheln = (N, innen, breit, tief, hoch, r, n = 6) => faden(N, innen, Array.from({ length: n + 1 }, (_, i) => {
  const t = (i / n) * 2 - 1;
  const h = tief + hoch * t * t;
  return [Math.sin(t * breit) * Math.cos(h), Math.sin(h), Math.cos(t * breit) * Math.cos(h)];
}), r);

// --- Die Schnitte -----------------------------------------------------------------------------------------------------
// (y ist die Höhe über dem Boden, bei Schwimmenden über dem Wasser)

const RUND12 = rundum(0, 30, 60, 90, 120, 150, 180);

/** Stadttaube, 25 cm hoch: ein pralles Ei mit großem Kopf, zwei dunkle Binden auf den Flügeln. pickt: der Schnabel am Boden. */
function taube(N, pickt) {
  const rumpf = [[0.127, -0.17, 0.034, 0.008], [0.119, -0.132, 0.042, 0.016], [0.108, -0.094, 0.056, 0.042], [0.102, -0.048, 0.078, 0.064], [0.104, 0.002, 0.089, 0.077], [0.113, 0.046, 0.081, 0.074], [0.124, 0.082, 0.056, 0.056]];
  // zum Picken kippt der ganze Vogel über den Beinen nach vorn
  const kipp = pickt ? 0.42 : 0;
  const dreht = ([x, y, z]) => [x, 0.07 + (y - 0.07) * Math.cos(kipp) - z * Math.sin(kipp), (y - 0.07) * Math.sin(kipp) + z * Math.cos(kipp)];
  const reihe = ([x, y, z, ...r]) => [...dreht([x, y, z]), ...r];
  wulst(N, rumpf.map(([y, z, ...r]) => reihe([0, y, z, ...r])), RUND12, (i) => (i === 0 ? F.fell2 : i > 4 ? F.schal : F.fell), { anfang: 0.004, ende: 0.024 });
  for (const sx of [-1, 1]) {
    // Flügel: gepolsterter Filz, die Innenseite steckt zum größten Teil im Rumpf
    const fluegel = [[0.036, 0.121, -0.128, 0.02, 0.012], [0.041, 0.117, -0.098, 0.035, 0.027], [0.044, 0.115, -0.082, 0.041, 0.034], [0.048, 0.114, -0.06, 0.047, 0.041], [0.05, 0.113, -0.044, 0.05, 0.044], [0.053, 0.114, -0.012, 0.05, 0.046], [0.052, 0.116, 0.022, 0.042, 0.039]];
    wulst(N, fluegel.map(([x, y, z, b, h]) => reihe([sx * x, y, z, b, h])), FLUEGEL.map((a) => sx * a), (i) => (i === 1 || i === 3 ? F.fell2 : F.hut), { anfang: 0.03, ende: 0.018 });
  }
  // Hals und Kopf sind ein Stück; beim Picken führt es nach vorn unten
  const nick = pickt ? 1.2 : 0.04;
  const kopf = pickt ? [0, 0.088, 0.128] : [0, 0.193, 0.066];
  const vorn = (x, y) => [x, y * Math.cos(nick) - Math.sin(nick), y * Math.sin(nick) + Math.cos(nick)];
  const hals = pickt ? [[0.106, 0.046, 0.058], [0.104, 0.082, 0.052], [0.096, 0.112, 0.058], [0.084, 0.139, 0.056], [0.074, 0.162, 0.04]]
    : [[0.116, 0.046, 0.06], [0.15, 0.056, 0.053], [0.178, 0.064, 0.058], [0.207, 0.067, 0.057], [0.232, 0.066, 0.041]];
  wulst(N, hals.map(([y, z, r]) => [0, y, z, r * 1.04, r]), RUND12, (i) => (i ? F.haar : F.schal), { ende: 0.016 });
  N.kuppe(0, { p: plus(kopf, vorn(0, -0.14), 0.055), w: vorn(0, -0.02) }, [0.015, 0.011], 0.028, F.nase, { n: 7 });
  for (const sx of [-1, 1]) {
    auge(N, kopf, vorn(sx * 0.82, 0.08), 0.0155, { n: 8 });
    backe(N, kopf, vorn(sx * 0.86, -0.42), [0.011, 0.008], 7);
  }
  for (const sx of [-1, 1]) {
    N.stab(0, [sx * 0.03, 0.05, 0.0], [sx * 0.032, 0.006, 0.008], 0.009, F.band, { n: 5 });
    N.kuppe(0, { p: [sx * 0.033, 0.001, 0.018], w: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0.018, 0.024], 0.013, F.band, { n: 8 });
  }
}

/** Ente, schwimmt oder sitzt, 41 cm hoch: großer runder Kopf, das Schwänzchen steht hoch, der Schnabel ist breit und aus Filz. */
function ente(N) {
  const rumpf = [[0.187, -0.25, 0.034, 0.02], [0.152, -0.208, 0.086, 0.056], [0.115, -0.132, 0.148, 0.106], [0.102, -0.03, 0.178, 0.132], [0.105, 0.072, 0.168, 0.13], [0.118, 0.15, 0.12, 0.106]];
  wulst(N, weich(rumpf.map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 26, 52, 78, 104, 130, 156, 180), () => F.fell, { anfang: 0.022, ende: 0.045 });
  for (const sx of [-1, 1]) {
    const fluegel = [[0.05, 0.176, -0.205, 0.05, 0.028], [0.069, 0.156, -0.135, 0.085, 0.062], [0.077, 0.152, -0.105, 0.094, 0.071], [0.086, 0.147, -0.065, 0.104, 0.08], [0.087, 0.145, -0.02, 0.106, 0.083], [0.076, 0.145, 0.045, 0.086, 0.069], [0.056, 0.145, 0.085, 0.056, 0.042]];
    wulst(N, fluegel.map(([x, ...r]) => [sx * x, ...r]), [0, 35, 70, 105, 160, 260].map((a) => sx * a * D), (i) => (i === 1 ? F.hut2 : F.hut), { anfang: 0.03, ende: 0.016 });
  }
  // Hals mit hellem Filzring, daran der Kopf
  wulst(N, [[0, 0.14, 0.112, 0.106, 0.106], [0, 0.2, 0.13, 0.085, 0.086], [0, 0.222, 0.134, 0.085, 0.086], [0, 0.25, 0.14, 0.098, 0.1], [0, 0.285, 0.146, 0.111, 0.112], [0, 0.322, 0.149, 0.112, 0.112], [0, 0.358, 0.148, 0.096, 0.096], [0, 0.386, 0.145, 0.062, 0.064]],
    RUND12, (i) => (i === 0 ? F.fell : i === 1 ? F.schal : F.haar), { ende: 0.02 });
  const kopf = [0, 0.303, 0.148];
  wulst(N, [[0, 0.288, 0.236, 0.05, 0.03], [0, 0.276, 0.274, 0.052, 0.018], [0, 0.273, 0.302, 0.049, 0.013], [0, 0.272, 0.322, 0.038, 0.01]], RUND12, () => F.nase, { ende: 0.012 });
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.7, 0.16, 0.76], 0.026, { n: 9 });
    backe(N, kopf, [sx * 0.9, -0.2, 0.66], [0.02, 0.014]);
  }
}

/** Schwan, 69 cm hoch: der Hals ein dickes S, darauf ein runder Kopf, die Flügel halb gelüftet. */
function schwan(N) {
  const rumpf = [[0.282, -0.43, 0.034, 0.024], [0.228, -0.365, 0.1, 0.064], [0.158, -0.24, 0.194, 0.132], [0.128, -0.08, 0.244, 0.16], [0.128, 0.1, 0.234, 0.157], [0.15, 0.24, 0.16, 0.122]];
  wulst(N, weich(rumpf.map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 26, 52, 78, 104, 130, 156, 180), () => F.fell, { anfang: 0.03, ende: 0.058 });
  for (const sx of [-1, 1]) {
    const fluegel = [[0.07, 0.276, -0.39, 0.04, 0.026], [0.09, 0.248, -0.32, 0.08, 0.06], [0.112, 0.226, -0.2, 0.116, 0.096], [0.124, 0.212, -0.12, 0.13, 0.11], [0.126, 0.206, -0.04, 0.132, 0.111], [0.108, 0.194, 0.08, 0.108, 0.084], [0.08, 0.187, 0.14, 0.066, 0.046]];
    wulst(N, fluegel.map(([x, ...r]) => [sx * x, ...r]), [0, 35, 70, 105, 160, 260].map((a) => sx * a * D), () => F.hut, { anfang: 0.022, ende: 0.014 });
  }
  wulst(N, weich([[0, 0.14, 0.19, 0.106, 0.106], [0, 0.24, 0.262, 0.082, 0.086], [0, 0.35, 0.276, 0.069, 0.071], [0, 0.46, 0.256, 0.063, 0.065], [0, 0.545, 0.262, 0.061, 0.063], [0, 0.595, 0.29, 0.058, 0.06]], 2), RUND12, () => F.fell);
  const kopf = [0, 0.612, 0.316];
  N.kugel(0, kopf, [0.081, 0.077, 0.086], F.fell, { ws: 14, hs: 8 });
  // Schnabel mit dem schwarzen Höcker
  wulst(N, [[0, 0.606, 0.385, 0.042, 0.036], [0, 0.594, 0.408, 0.037, 0.028], [0, 0.584, 0.44, 0.034, 0.018], [0, 0.58, 0.466, 0.026, 0.013]], RUND12, (i) => (i ? F.nase : F.dunkel), { ende: 0.012 });
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.74, 0.14, 0.74], 0.0195, { n: 9 });
    backe(N, kopf, [sx * 0.92, -0.26, 0.6], [0.016, 0.011], 8);
  }
}

/** Koi, 75 cm lang, schwimmt an der Oberfläche: Vom Rücken schaut ein pralles Polster heraus, die Flossen sind aus Filz. */
function koi(N) {
  wulst(N, weich([[-0.27, 0.03, 0.03], [-0.17, 0.07, 0.05], [-0.04, 0.12, 0.064], [0.1, 0.14, 0.071], [0.22, 0.124, 0.067], [0.31, 0.078, 0.05]].map(([z, ...r]) => [0, 0, z, ...r]), 2),
    rundum(0, 32, 62, 92, 180), (i, w) => (i === 2 || i === 3 || (i > 5 && i < 8 && w < 62 * D) ? F.fell2 : F.fell), { anfang: 0.01, ende: 0.032 });
  filz(N, [0, 0.022, -0.25], [0, 1, 0], [0, 0, -1], [[-0.028, -0.02], [0.028, -0.02], [0.085, 0.07], [0.112, 0.145], [0.075, 0.152], [0.022, 0.11], [-0.022, 0.11], [-0.075, 0.152], [-0.112, 0.145], [-0.085, 0.07]], 0.014, F.fell2);
  // Rückenflosse
  filz(N, [0, 0.058, 0.03], [0, 1, 0], [0, 0, -1], blatt(0.05, 0.16), 0.014, F.fell2);
  for (const sx of [-1, 1]) {
    filz(N, [sx * 0.11, 0.012, 0.13], [0, 1, 0], [sx * 1, 0, -0.75], blatt(0.095, 0.14), 0.01, F.fell2);
    auge(N, [0, 0, 0.23], [sx * 0.82, 0.62, 0.36], 0.026, { n: 8 });
  }
}

/** Frosch, sitzt auf dem Seerosenblatt, 20 cm hoch: ein Kissen mit hellem Bauch, zwei große Knopfaugen obenauf und ein breites Lächeln. */
function frosch(N) {
  wulst(N, weich([[0.034, -0.105, 0.055, 0.03], [0.056, -0.065, 0.094, 0.054], [0.08, 0.005, 0.11, 0.077], [0.092, 0.07, 0.106, 0.075], [0.09, 0.118, 0.074, 0.054]].map(([y, z, ...r]) => [0, y, z, ...r]), 2),
    rundum(0, 26, 52, 80, 115, 148, 180), (i, w) => (w > 115 * D ? F.fell2 : F.fell), { anfang: 0.012, ende: 0.024 });
  for (const sx of [-1, 1]) {
    const lid = [sx * 0.055, 0.148, 0.066];
    N.kugel(0, lid, [0.042, 0.041, 0.041], F.fell, { ws: 12, hs: 7 });
    auge(N, lid, [sx * 0.34, 0.12, 1], 0.0285, { n: 10 });
    backe(N, [0, 0.09, 0.07], [sx * 1, 0.02, 0.86], [0.015, 0.011], 8);
    // angezogene Hinterbeine, davor die Zehen, vorn zwei kurze Pfoten
    N.kugel(0, [sx * 0.105, 0.047, -0.035], [0.041, 0.047, 0.072], F.fell, { ws: 10, hs: 6 });
    N.kuppe(0, { p: [sx * 0.115, 0.002, 0.028], w: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0.037, 0.05], 0.026, F.fell, { n: 10 });
    N.stab(0, [sx * 0.07, 0.07, 0.09], [sx * 0.08, 0.008, 0.122], 0.021, F.fell, { n: 8 });
    N.kuppe(0, { p: [sx * 0.083, 0.002, 0.13], w: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0.029, 0.031], 0.02, F.fell, { n: 10 });
  }
  laecheln(N, [0, 0.09, 0.05], 0.62, -0.05, 0.14, 0.0034, 8);
}

/** Ein dickes, kurzes Bein auf der Bahn oben → unten; der Huf ist aus dunklem Filz, darüber eine Naht. */
function bein(N, reihen, winkel, huf) {
  wulst(N, reihen, winkel, (i) => (i >= huf ? F.hut2 : F.fell), { ring: [huf], anfang: 0.04, ende: 0 });
}

/** Reh, 1,95 m bis zu den Ohrspitzen: großer runder Kopf mit dicken Backen, Filzohren, heller Bauch und Spiegel, helle Punkte auf dem Rücken. */
function reh(N) {
  const BAUCH = 120 * D;
  // Rumpf und Hals sind ein Stück, der helle Bauch ist angenäht
  wulst(N, weich([
    [0.97, -0.6, 0.12, 0.14], [0.96, -0.52, 0.225, 0.245], [0.94, -0.33, 0.315, 0.335], [0.93, -0.08, 0.345, 0.36], [0.94, 0.17, 0.335, 0.355], [0.985, 0.38, 0.285, 0.315], [1.09, 0.52, 0.22, 0.25], [1.25, 0.585, 0.178, 0.19], [1.41, 0.6, 0.165, 0.17], [1.58, 0.6, 0.15, 0.15],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 24, 48, 72, 96, 120, 150, 180), (i, w) => (i < 2 || w > BAUCH ? F.fell2 : F.fell), { anfang: 0.045, laengs: BAUCH, ab: 2 });
  // Kopf: hinten rund, vorn die kurze helle Schnauze
  wulst(N, weich([
    [1.665, 0.4, 0.11, 0.11], [1.675, 0.48, 0.2, 0.195], [1.67, 0.61, 0.256, 0.246], [1.645, 0.74, 0.244, 0.226], [1.608, 0.845, 0.176, 0.162], [1.582, 0.93, 0.136, 0.122], [1.568, 0.99, 0.1, 0.09],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 26, 52, 78, 104, 130, 156, 180), (i) => (i > 7 ? F.fell2 : F.fell), { anfang: 0.05, ende: 0.034 });
  const kopf = [0, 1.655, 0.62];
  const nase = auf(N, [0, 1.578, 0.9], [0, 0.26, 1]);
  N.kuppe(0, { p: plus(nase.p, nase.w, 0.014), w: nase.w }, [0.062, 0.046], 0.036, F.auge, { n: 14, tief: 9 });
  laecheln(N, [0, 1.575, 0.86], 0.62, -0.42, 0.2, 0.0075);
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.94, 0.04, 0.92], 0.066, { n: 14 });
    backe(N, kopf, [sx * 1.2, -0.42, 0.8], [0.046, 0.034], 11);
    const ohr = [sx * 0.15, 1.83, 0.52];
    const steht = norm([sx * 1, 0.5, -0.12]);
    const schaut = norm([sx * 0.28, 0.1, 1]);
    filz(N, ohr, schaut, steht, rundblatt(0.22, 0.34), 0.034, F.fell, { hinten: F.fell });
    filz(N, plus(plus(ohr, steht, 0.045), schaut, 0.024), schaut, steht, rundblatt(0.14, 0.235), 0.019, F.haut);
    for (const [z, vorn] of [[0.36, 1], [-0.38, 0]]) {
      const x = sx * 0.17;
      const h = vorn ? 0 : 1;
      // (oben ein rundes Polster, das im Rumpf verschwindet)
      bein(N, [
        [x * 0.86, 0.98, z, 0.08, 0.09], [x * 0.96, 0.88, z, 0.132, 0.15 + h * 0.03], [x, 0.7, z - h * 0.005, 0.125, 0.142 + h * 0.015], [x, 0.46, z + 0.005 - h * 0.04, 0.101, 0.108], [x, 0.17, z - h * 0.01, 0.094, 0.1], [x, 0.125, z, 0.1, 0.108], [x, 0.03, z + 0.012, 0.11, 0.124], [x, 0, z + 0.012, 0.098, 0.112],
      ], rundum(0, 36, 72, 108, 144, 180), 5);
    }
    // weiße Punkte wie beim Kitz
    for (const [z, y, r] of [[-0.34, 0.75, 0.9], [-0.22, 1.35, 1], [-0.17, 0.42, 1.05], [-0.05, 0.9, 1.1], [0.07, 0.4, 0.95], [0.12, 1.3, 1], [0.24, 0.72, 1]]) {
      const { p, w } = auf(N, [0, 0.94, z], [sx, y, 0]);
      filz(N, p, w, [0, 0, 1], oval(0.037 * r, 0.043 * r, 10), 0.009, F.fell2, { liegt: 0.3 });
    }
  }
  N.kugel(0, [0, 1.09, -0.645], [0.085, 0.105, 0.075], F.fell2, { ws: 12, hs: 7 });
}

/** Rentier, 1,6 m am Widerrist, mit dem Geweih 3 m: dicker Hals mit heller Mähne, das Geweih aus gestopftem Filz. */
function rentier(N) {
  const BAUCH = 120 * D;
  wulst(N, weich([
    [1.2, -0.9, 0.16, 0.19], [1.18, -0.78, 0.31, 0.34], [1.15, -0.5, 0.42, 0.455], [1.13, -0.1, 0.455, 0.48], [1.15, 0.27, 0.445, 0.48], [1.22, 0.55, 0.38, 0.435], [1.4, 0.76, 0.3, 0.35], [1.64, 0.88, 0.25, 0.28], [1.84, 0.95, 0.225, 0.24], [2.0, 0.98, 0.18, 0.2],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 24, 48, 72, 96, 120, 150, 180), (i, w) => (i < 2 || w > BAUCH ? F.fell2 : F.fell), { anfang: 0.06, laengs: BAUCH, ab: 2 });
  // Mähne vor dem Hals
  wulst(N, weich([[0, 1.86, 1.06, 0.13, 0.1], [0, 1.68, 1.1, 0.205, 0.17], [0, 1.46, 1.06, 0.225, 0.21], [0, 1.27, 0.95, 0.16, 0.16]], 2), RUND12, () => F.fell2, { anfang: 0.05, ende: 0.06 });
  // Kopf
  wulst(N, weich([
    [2.06, 0.78, 0.14, 0.15], [2.075, 0.89, 0.26, 0.255], [2.06, 1.06, 0.325, 0.31], [2.01, 1.23, 0.3, 0.28], [1.955, 1.375, 0.225, 0.21], [1.92, 1.49, 0.186, 0.17], [1.9, 1.59, 0.14, 0.125],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 26, 52, 78, 104, 130, 156, 180), (i) => (i > 7 ? F.fell2 : F.fell), { anfang: 0.05, ende: 0.045 });
  const kopf = [0, 2.03, 1.08];
  const nase = auf(N, [0, 1.92, 1.45], [0, 0.3, 1]);
  N.kuppe(0, { p: plus(nase.p, nase.w, 0.022), w: nase.w }, [0.092, 0.074], 0.06, F.nase, { n: 14, tief: 6 });
  laecheln(N, [0, 1.91, 1.4], 0.6, -0.42, 0.2, 0.0095);
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.94, 0.05, 0.92], 0.083, { n: 14 });
    backe(N, kopf, [sx * 1.2, -0.4, 0.8], [0.058, 0.043], 11);
    const ohr = [sx * 0.19, 2.17, 0.93];
    const steht = norm([sx, 0.18, -0.2]);
    const schaut = norm([sx * 0.2, 0.05, 1]);
    filz(N, ohr, schaut, steht, rundblatt(0.23, 0.38), 0.038, F.fell, { hinten: F.fell });
    filz(N, plus(plus(ohr, steht, 0.06), schaut, 0.028), schaut, steht, rundblatt(0.14, 0.25), 0.02, F.haut);
    // Geweih: eine Stange mit drei Enden
    const g = ([x, y, z]) => [sx * x, y, z];
    N.schlauch(0, [[0.1, 2.24, 1.0], [0.24, 2.46, 0.9], [0.4, 2.7, 0.88], [0.45, 2.92, 0.98]].map(g), [0.07, 0.066, 0.06, 0.05], F.hut, { n: 9, spitze: 0.045 });
    N.schlauch(0, [[0.17, 2.36, 0.94], [0.18, 2.47, 1.12], [0.17, 2.6, 1.22]].map(g), [0.055, 0.051, 0.044], F.hut, { n: 8, spitze: 0.04 });
    N.schlauch(0, [[0.36, 2.64, 0.88], [0.34, 2.8, 0.76], [0.3, 2.95, 0.72]].map(g), [0.053, 0.049, 0.042], F.hut, { n: 8, spitze: 0.038 });
    for (const [z, h] of [[0.5, 0], [-0.54, 1]]) {
      const x = sx * 0.235;
      bein(N, [
        [x * 0.86, 1.22, z, 0.1, 0.11], [x * 0.96, 1.1, z, 0.168, 0.19 + h * 0.03], [x, 0.86, z - h * 0.01, 0.158, 0.175 + h * 0.02], [x, 0.55, z + 0.005 - h * 0.05, 0.128, 0.136], [x, 0.22, z - h * 0.01, 0.119, 0.127], [x, 0.165, z, 0.13, 0.14], [x, 0.04, z + 0.015, 0.146, 0.164], [x, 0, z + 0.015, 0.13, 0.148],
      ], rundum(0, 36, 72, 108, 144, 180), 5);
    }
  }
  N.kugel(0, [0, 1.36, -0.93], [0.11, 0.15, 0.1], F.fell2, { ws: 12, hs: 7 });
}

/**
 * Flecken einer Giraffe: auf jedem Feld der Wurst g, das wahl(i, w) nennt, ein vieleckiges Stück Filz, das genau auf seinen beiden
 * Dreiecken liegt (hoch darüber). So liegt nichts im Fell und nichts steht ab, und dazwischen bleiben die hellen Linien.
 */
function flecken(N, { ort, mitten, felder }, wahl, hoch, f) {
  const wuerfel = rng(23);
  const zu = (a, b) => a + (b - a) * wuerfel();
  for (let i = 0; i + 1 < ort.length; i++) {
    for (let j = 0; j < felder; j++) {
      const sitz = wahl(i, mitten[j]);
      const rand = [0, 1, 2, 3, 4, 5].map(() => zu(0.05, 0.17));
      if (!sitz) continue;
      const [a, b, c, d] = [ort[i][j], ort[i][(j + 1) % felder], ort[i + 1][(j + 1) % felder], ort[i + 1][j]];
      for (const [q, r, [x, y], [x2, y2]] of [[b, c, [0.62 + rand[0], rand[1] * 0.6], [1 - rand[2] * 0.6, 0.4 - rand[0]]], [d, c, [rand[3] * 0.6, 0.62 + rand[4]], [0.4 - rand[4], 1 - rand[5] * 0.6]]]) {
        // (beide Dreiecke teilen die Diagonale a → c; x zählt nach der Seite, y längs)
        const n = norm(kreuz(plus(q, a, -1), plus(r, a, -1)));
        const m = plus(plus(plus(a, b, 1), c, 1), d, 1).map((v) => v / 4);
        const w = mal(n, plus(m, plus(plus(ort[i][0], ort[i][felder >> 1], 1), plus(ort[i + 1][0], ort[i + 1][felder >> 1], 1), 1).map((v) => v / 4), -1)) < 0 ? n.map((v) => -v) : n;
        const seite = q === b;
        const punkt = (s, t) => plus(seite ? plus(plus(a, plus(b, a, -1), s), plus(c, b, -1), t) : plus(plus(a, plus(d, a, -1), t), plus(c, d, -1), s), w, hoch);
        const ecken = [[0.12 + rand[0] * 0.4, 0.12 + rand[0] * 0.4], [x, y], [x2, y2], [0.9 - rand[3] * 0.4, 0.9 - rand[3] * 0.4]].map(([s, t]) => N.ecke(0, ...punkt(s, t), ...w, f));
        N.vier(...ecken);
      }
    }
  }
}

/** Giraffe, 8,2 m: der Hals eine dicke Wurst, die Flecken aufgenähter Filz, eine Mähne und zwei Hörnchen. */
function giraffe(N) {
  const BAUCH = 120 * D;
  const reihen = [
    [3.0, -1.28, 0.3, 0.34], [2.97, -1.1, 0.54, 0.6], [2.92, -0.7, 0.76, 0.84], [2.94, -0.1, 0.8, 0.9], [3.08, 0.44, 0.74, 0.88], [3.42, 0.86, 0.6, 0.72], [4.05, 1.12, 0.48, 0.54], [4.9, 1.3, 0.42, 0.45], [5.8, 1.48, 0.38, 0.4], [6.7, 1.64, 0.35, 0.37], [7.35, 1.74, 0.31, 0.33],
  ].map(([y, z, ...r]) => [0, y, z, ...r]);
  const g = wulst(N, reihen, rundum(0, 32, 62, 92, 120, 150, 180), (i, w) => (w > BAUCH ? F.fell2 : F.fell), { anfang: 0.12, laengs: BAUCH, ab: 1 });
  flecken(N, g, (i, w) => i > 0 && w < 92 * D, 0.03, F.hut);
  wulst(N, weich([
    [7.46, 1.36, 0.22, 0.24], [7.5, 1.54, 0.42, 0.41], [7.475, 1.84, 0.53, 0.485], [7.4, 2.15, 0.48, 0.43], [7.285, 2.44, 0.38, 0.33], [7.21, 2.68, 0.345, 0.285], [7.18, 2.86, 0.25, 0.205],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), 2), rundum(0, 26, 52, 78, 104, 130, 156, 180), (i) => (i > 7 ? F.fell2 : F.fell), { anfang: 0.08, ende: 0.07 });
  // Mähne: ein Filzband den Hals hinauf
  wulst(N, [[0, 3.95, 0.5, 0.09, 0.12], [0, 4.9, 0.86, 0.11, 0.16], [0, 5.85, 1.07, 0.11, 0.16], [0, 6.8, 1.25, 0.11, 0.16], [0, 7.55, 1.42, 0.1, 0.13]], rundum(0, 60, 120, 180), () => F.hut, { anfang: 0.12, ende: 0.1 });
  const kopf = [0, 7.42, 1.9];
  laecheln(N, [0, 7.2, 2.5], 0.72, -0.3, 0.22, 0.019, 8);
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.94, 0.08, 0.86], 0.15, { n: 14 });
    backe(N, kopf, [sx * 1.2, -0.42, 0.8], [0.1, 0.074], 11);
    auge(N, [0, 7.2, 2.6], [sx * 0.42, 0.5, 1], 0.036, { n: 7, punkt: false });
    N.schlauch(0, [[sx * 0.15, 7.76, 1.72], [sx * 0.18, 8.0, 1.69], [sx * 0.19, 8.1, 1.68]], [0.075, 0.069, 0.063], F.fell, { n: 8 });
    N.kugel(0, [sx * 0.193, 8.13, 1.68], [0.12, 0.108, 0.12], F.hut, { ws: 12, hs: 7 });
    const ohr = [sx * 0.37, 7.68, 1.6];
    const steht = norm([sx, 0.3, -0.25]);
    const schaut = norm([sx * 0.22, 0.05, 1]);
    filz(N, ohr, schaut, steht, rundblatt(0.34, 0.6), 0.055, F.fell, { hinten: F.fell });
    filz(N, plus(plus(ohr, steht, 0.1), schaut, 0.04), schaut, steht, rundblatt(0.2, 0.4), 0.03, F.haut);
    for (const [z, h] of [[0.6, 0], [-0.78, 1]]) {
      const x = sx * 0.42;
      bein(N, [
        [x * 0.86, 3.1, z, 0.21, 0.23], [x * 0.96, 2.86, z, 0.335, 0.38 + h * 0.05], [x, 2.3, z - h * 0.02, 0.3, 0.33], [x, 1.4, z + 0.01 - h * 0.08, 0.255, 0.27], [x, 0.42, z - h * 0.02, 0.235, 0.245], [x, 0.32, z, 0.262, 0.28], [x, 0.08, z + 0.03, 0.292, 0.32], [x, 0, z + 0.03, 0.262, 0.29],
      ], rundum(0, 36, 72, 108, 144, 180), 5);
    }
  }
  N.schlauch(0, [[0, 3.05, -1.36], [0, 2.7, -1.52], [0, 2.2, -1.56]], [0.07, 0.055, 0.05], F.fell, { n: 5 });
  N.kugel(0, [0, 2.05, -1.56], [0.13, 0.22, 0.13], F.hut, { ws: 10, hs: 6 });
}

/** Elefant, 3,8 m: rund wie ein Ball, große Filzohren, der Rüssel vorn aufgerollt, helle Zehen. */
function elefant(N) {
  const BAUCH = 120 * D;
  const rund = rundum(0, 24, 48, 72, 96, 120, 150, 180);
  wulst(N, weich([
    [2.1, -1.95, 0.4, 0.46], [2.06, -1.72, 0.88, 0.94], [1.98, -1.1, 1.26, 1.3], [1.97, -0.25, 1.4, 1.42], [2.05, 0.6, 1.3, 1.36], [2.18, 1.15, 1.0, 1.1],
  ], 2).map(([y, z, ...r]) => [0, y, z, ...r]), rund, () => F.fell, { anfang: 0.16, ende: 0.5, laengs: BAUCH, ab: 4, bis: 8 }); // (die Naht endet in den Beinen)
  wulst(N, weich([
    [2.72, 0.86, 0.5, 0.52], [2.76, 1.1, 0.86, 0.88], [2.74, 1.56, 1.04, 1.04], [2.66, 2.04, 0.96, 0.96], [2.52, 2.46, 0.68, 0.7], [2.42, 2.68, 0.42, 0.44],
  ], 2).map(([y, z, ...r]) => [0, y, z, ...r]), rund, () => F.fell, { anfang: 0.12, ende: 0.08 });
  // Rüssel: hängt herunter und rollt sich nach vorn auf, zwei Nähte wie Falten
  wulst(N, weich([
    [2.4, 2.4, 0.46, 0.46], [2.12, 2.68, 0.4, 0.4], [1.72, 2.84, 0.33, 0.33], [1.3, 2.9, 0.285, 0.285], [0.94, 2.98, 0.255, 0.255], [0.72, 3.2, 0.24, 0.24], [0.76, 3.48, 0.23, 0.23], [0.92, 3.64, 0.225, 0.225],
  ], 2).map(([y, z, ...r]) => [0, y, z, ...r]), rundum(0, 36, 72, 108, 144, 180), () => F.fell, { ende: 0.03, ring: [4, 8] });
  const kopf = [0, 2.76, 1.6];
  const umriss = [[0, 0.62], [0.42, 0.8], [0.92, 0.72], [1.22, 0.3], [1.16, -0.26], [0.84, -0.74], [0.42, -0.86], [0.08, -0.5]];
  const OHR = weich([...umriss, umriss[0]], 2).slice(1);
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.74, 0.12, 1], 0.185, { n: 14 });
    backe(N, kopf, [sx * 0.78, -0.2, 1], [0.14, 0.1], 11);
    // Ohr: dicker Filz, innen heller
    const p = [sx * 0.84, 2.86, 1.3];
    const w = norm([sx * 0.5, 0.05, 1]);
    const o = (k, dx) => OHR.map(([x, y]) => [sx * (x * k + dx), y * k]);
    filz(N, p, w, [0, 1, 0], o(1, 0), 0.1, F.fell, { hinten: F.fell, saum: true });
    filz(N, plus(p, w, 0.075), w, [0, 1, 0], o(0.7, 0.16), 0.05, F.haut);
    // Stoßzahn aus hellem Filz
    N.schlauch(0, [[sx * 0.42, 2.2, 2.42], [sx * 0.5, 1.96, 2.72], [sx * 0.52, 1.9, 2.98]], [0.12, 0.1, 0.07], F.fell2, { n: 10, spitze: 0.07 });
    for (const z of [0.72, -1.05]) {
      const x = sx * 0.72;
      bein(N, [
        [x * 0.86, 2.0, z, 0.32, 0.34], [x * 0.96, 1.7, z, 0.5, 0.54], [x, 1.1, z, 0.47, 0.5], [x, 0.55, z, 0.45, 0.47], [x, 0.12, z + 0.01, 0.48, 0.51], [x, 0.05, z + 0.02, 0.49, 0.53], [x, 0, z + 0.02, 0.46, 0.5],
      ], rundum(0, 36, 72, 108, 144, 180), 4);
      for (const a of [-42, 0, 42]) {
        const q = auf(N, [x, 0.26, z], [Math.sin(a * D), 0.02, Math.cos(a * D)], 0.8);
        filz(N, q.p, q.w, [0, 1, 0], oval(0.125, 0.105, 10), 0.05, F.fell2, { liegt: 0.2 });
      }
    }
  }
  N.schlauch(0, [[0, 2.35, -2.0], [0, 1.9, -2.2], [0, 1.5, -2.22]], [0.08, 0.06, 0.055], F.fell, { n: 5 });
  N.kugel(0, [0, 1.4, -2.22], [0.12, 0.18, 0.12], F.hut2, { ws: 10, hs: 6 });
}

/** Eichhörnchen, sitzt auf den Hinterbeinen, 1,1 m hoch: heller Latz, Pinselohren, der Schweif ein dickes S, vorn die Eichel. */
function eichhorn(N) {
  const LATZ = 128 * D;
  wulst(N, [
    [0.06, -0.01, 0.17, 0.17], [0.14, 0, 0.25, 0.245], [0.28, 0.01, 0.28, 0.265], [0.42, 0.025, 0.245, 0.23], [0.55, 0.045, 0.19, 0.185], [0.68, 0.05, 0.15, 0.15],
  ].map(([y, z, ...r]) => [0, y, z, ...r]), rundum(0, 32, 64, 96, LATZ / D, 154, 180), (i, w) => (w > LATZ ? F.fell2 : F.fell), { anfang: 0.045, laengs: LATZ });
  // Kopf: dicke Backen, das Kinn hell, davor das Schnäuzchen, ein eigenes helles Polster
  wulst(N, weich([
    [0.85, -0.14, 0.09, 0.09], [0.86, -0.08, 0.18, 0.18], [0.86, 0.05, 0.245, 0.235], [0.842, 0.17, 0.232, 0.21], [0.816, 0.26, 0.17, 0.152], [0.8, 0.31, 0.11, 0.096],
  ], 2).map(([y, z, ...r]) => [0, y, z, ...r]), rundum(0, 32, 64, 96, 128, 154, 180), (i, w) => (i > 4 && w > LATZ ? F.fell2 : F.fell), { anfang: 0.04, ende: 0.02 });
  N.kugel(0, [0, 0.778, 0.3], [0.1, 0.076, 0.088], F.fell2, { ws: 12, hs: 8 });
  const kopf = [0, 0.85, 0.08];
  const nase = auf(N, [0, 0.785, 0.3], [0, 0.42, 1]);
  N.kuppe(0, { p: plus(nase.p, nase.w, 0.008), w: nase.w }, [0.036, 0.027], 0.022, F.auge, { n: 12, tief: 5 });
  laecheln(N, [0, 0.778, 0.3], 0.62, -0.32, 0.22, 0.0045);
  // Schweif, oben nach hinten gerollt, die Spitze hell
  wulst(N, weich([
    [0.12, -0.17, 0.08, 0.08], [0.14, -0.32, 0.125, 0.12], [0.27, -0.46, 0.165, 0.155], [0.47, -0.5, 0.19, 0.18], [0.7, -0.455, 0.205, 0.19], [0.92, -0.43, 0.205, 0.19], [1.09, -0.5, 0.18, 0.165], [1.13, -0.63, 0.135, 0.125], [1.08, -0.72, 0.075, 0.07],
  ], 2).map(([y, z, ...r]) => [0, y, z, ...r]), rundum(0, 36, 72, 108, 144, 180), (i) => (i > 11 ? F.fell2 : F.fell), { ende: 0.045, ring: [12] });
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * 0.76, 0.06, 1], 0.056, { n: 14 });
    backe(N, kopf, [sx * 1.12, -0.42, 0.9], [0.038, 0.028], 11);
    const ohr = [sx * 0.115, 1.035, 0.03];
    const steht = norm([sx * 0.34, 1, -0.12]);
    const schaut = norm([sx * 0.3, 0.05, 1]);
    // das Pinselchen steckt hinter der Ohrspitze
    for (const a of [-0.35, 0, 0.35]) filz(N, plus(plus(ohr, steht, 0.155), schaut, -0.004), schaut, norm(plus(steht, kreuz(schaut, steht), a)), blatt(0.034, 0.135), 0.012, F.hut2, { hinten: F.hut2 });
    filz(N, ohr, schaut, steht, blatt(0.155, 0.215), 0.022, F.fell, { hinten: F.fell });
    filz(N, plus(plus(ohr, steht, 0.03), schaut, 0.016), schaut, steht, blatt(0.095, 0.145), 0.012, F.haut);
    // Hinterbein: ein rundes Polster, davor der lange Fuß
    N.kugel(0, [sx * 0.19, 0.19, 0.07], [0.115, 0.165, 0.185], F.fell, { ws: 10, hs: 6 });
    wulst(N, [[0.05, 0.03, 0.055, 0.045], [0.056, 0.1, 0.072, 0.055], [0.055, 0.24, 0.074, 0.054], [0.052, 0.33, 0.07, 0.05]].map(([y, z, ...r]) => [sx * 0.18, y, z, ...r]), rundum(0, 60, 120, 180), () => F.fell, { anfang: 0.02, ende: 0.045 });
    // Vorderbein: von der Schulter an die Eichel
    N.schlauch(0, [[sx * 0.165, 0.565, 0.1], [sx * 0.2, 0.47, 0.2], [sx * 0.135, 0.425, 0.29], [sx * 0.075, 0.43, 0.325]], [0.066, 0.062, 0.054, 0.05], F.fell, { n: 8, spitze: 0.036 });
  }
  // Eichel aus Filz mit ihrem Hütchen
  wulst(N, [[0, 0.355, 0.345, 0.03, 0.03], [0, 0.385, 0.345, 0.068, 0.068], [0, 0.44, 0.345, 0.082, 0.082], [0, 0.48, 0.345, 0.078, 0.078]], rundum(0, 60, 120, 180), () => F.hut, { anfang: 0.016 });
  wulst(N, [[0, 0.468, 0.345, 0.088, 0.088], [0, 0.492, 0.345, 0.092, 0.092], [0, 0.524, 0.345, 0.062, 0.062]], rundum(0, 60, 120, 180), () => F.hut2, { anfang: 0.004, ende: 0.02 });
}

/**
 * Stoffkatze, sitzt bis zum Bauch in einem Kübel (Erde auf 0, sein Rand 0,4 m weit): das Gesicht wie bei den Katzen im Katzencafé
 * (katze.js), helle Schnauze mit Blesse, Latz, Streifen, die Vorderpfoten auf dem Rand. Farben: fell, fell2 hell, hut Streifen,
 * hut2 Faden, haut, nase.
 */
function topfkatze(N) {
  const LATZ = 132 * D;
  wulst(N, weich([[0, -0.07, 0.2, 0.2], [0.07, -0.06, 0.215, 0.205], [0.15, -0.035, 0.195, 0.182], [0.24, 0, 0.14, 0.13]], 2).map((q) => [0, ...q]), rundum(0, 28, 56, 84, 108, LATZ / D, 156, 180), (i, w) => (w > LATZ ? F.fell2 : F.fell), { laengs: LATZ });
  // Kopf: breiter als hoch, die Schnauze und die Blesse hell
  const K = weich([[0.335, -0.14, 0.09, 0.08], [0.34, -0.085, 0.18, 0.152], [0.335, 0.02, 0.24, 0.19], [0.325, 0.12, 0.232, 0.178], [0.312, 0.2, 0.175, 0.135], [0.3, 0.245, 0.1, 0.078]], 2);
  const W = rundum(0, 15, 30, 48, 68, 90, 112, 132, 150, 165, 180);
  wulst(N, K.map((q) => [0, ...q]), W, () => F.fell, {
    anfang: 0.03, ende: 0.016,
    fleck: {
      wert: (i, j) => {
        const [y, z, b, h] = K[i];
        const [x, v] = [Math.sin(W[j]) * b, y + Math.cos(W[j]) * h];
        const g = (dx, dy) => Math.exp(-((x / dx) ** 2) - dy * dy);
        return z < 0.05 ? -1 : g(0.125, (v - 0.235) / 0.085) + g(0.04, (v - 0.375) / 0.115) - 0.42;
      },
      farben: [F.fell2, F.fell],
    },
  });
  const kopf = [0, 0.325, 0.06];
  const an = (q, h) => [Math.tan(q), Math.tan(h) / Math.cos(q), 1]; // so viel zur Seite und nach oben (rad)
  const nase = auf(N, kopf, an(0, -0.17));
  N.kuppe(0, { p: plus(nase.p, nase.w, 0.002), w: nase.w, u: [1, 0, 0], v: norm(plus([0, 1, 0], nase.w, -nase.w[1])) }, [0.026, 0.018], 0.013, F.nase, { n: 12, tief: 4 });
  const naht = (bahn, r, f = F.hut2) => faden(N, kopf, bahn.map((q) => an(...q)), r, f);
  naht([[0, -0.25], [0, -0.34]], 0.0042);
  for (const s of [-1, 0, 1]) {
    // Streifen auf der Stirn, der mittlere länger
    const q = auf(N, kopf, [s * 0.42, s ? 1.12 : 1.3, 0.62]);
    filz(N, q.p, q.w, [s * -0.15, 0.2, -1], oval(0.017, s ? 0.045 : 0.06, 9), 0.006, F.hut, { liegt: 0.05 });
  }
  for (const sx of [-1, 1]) {
    auge(N, kopf, an(sx * 0.58, -0.02), 0.05, { n: 16 });
    backe(N, kopf, an(sx * 0.86, -0.34), [0.032, 0.022], 11);
    naht([[0, -0.34], [sx * 0.05, -0.43], [sx * 0.13, -0.465], [sx * 0.2, -0.41]], 0.0042);
    for (const [h, e] of [[-0.2, -0.1], [-0.31, -0.29]]) naht([[sx * 1.0, h], [sx * 1.14, (h + e) / 2], [sx * 1.27, e]], 0.0026);
    // Streifen an den Backen
    for (const y of [0.02, -0.2]) {
      const q = auf(N, kopf, [sx, y, -0.12]);
      filz(N, q.p, q.w, [0, 1, 0], oval(0.05, 0.014, 10), 0.012, F.hut, { liegt: 0.05 });
    }
    // Ohr: dicker Filz mit runder Spitze, innen rosa
    const [o, v, s] = [[sx * 0.145, 0.465, 0.025], norm([sx * 0.3, 0.05, 1]), norm([sx * 0.4, 1, -0.06])];
    filz(N, o, v, s, OHR.map(([x, y]) => [x * 0.165, y * 0.155]), 0.03, F.fell, { hinten: F.fell });
    filz(N, plus(plus(o, s, 0.024), v, 0.02), v, s, OHR.map(([x, y]) => [x * 0.105, y * 0.105]), 0.012, F.haut);
    // Vorderbein und Pfote mit den Strichen für die Zehen
    N.schlauch(0, [[sx * 0.12, 0.2, 0.06], [sx * 0.15, 0.13, 0.17], [sx * 0.155, 0.08, 0.27], [sx * 0.152, 0.058, 0.335]], [0.06, 0.064, 0.063, 0.06], F.fell, { n: 12 });
    const pfote = [sx * 0.152, 0.044, 0.352];
    N.kugel(0, pfote, [0.078, 0.063, 0.084], F.fell2, { ws: 16, hs: 10 });
    for (const x of [-0.3, 0.3]) faden(N, pfote, [[x, 0.62, 0.8], [x, 0.2, 1], [x, -0.25, 1]], 0.0042, F.hut2);
  }
  // Schwanz: hinter dem Kopf nach oben, mit Streifen, die Spitze hell
  const S = weich([[-0.15, 0.03, -0.2, 0.05], [-0.255, 0.075, -0.235, 0.055], [-0.33, 0.18, -0.235, 0.057], [-0.355, 0.31, -0.215, 0.057], [-0.325, 0.43, -0.19, 0.056], [-0.265, 0.51, -0.175, 0.046], [-0.24, 0.53, -0.17, 0.028]], 4);
  wulst(N, S.map(([x, y, z, d]) => [x, y, z, d, d]), rundum(0, 36, 72, 108, 144, 180), (i) => (i > 16 ? F.fell2 : i > 5 && (i - 6) % 4 < 2 ? F.hut : F.fell), { ende: 0.012 });
}
/** Umriss eines Katzenohrs: breit am Kopf, die Spitze rund. */
const OHR = [[-0.5, 0], [0.5, 0], [0.47, 0.3], [0.34, 0.62], [0.18, 0.87], [0.06, 0.985], [-0.06, 0.985], [-0.18, 0.87], [-0.34, 0.62], [-0.47, 0.3]];

const SCHNITTE = {
  taube: { bau: (N) => taube(N, false) },
  taubePickt: { bau: (N) => taube(N, true) },
  ente: { bau: ente },
  schwan: { bau: schwan },
  koi: { bau: koi },
  frosch: { bau: frosch },
  reh: { bau: reh, mass: 2.4 },
  rentier: { bau: rentier, mass: 3 },
  giraffe: { bau: giraffe, mass: 5.5 },
  elefant: { bau: elefant, mass: 5.5 },
  eichhorn: { bau: eichhorn, mass: 1.8 },
  topfkatze: { bau: topfkatze },
};
export const TIERE = Object.keys(SCHNITTE);

/** Das fertige Netz (figur.js Netz.fertig) eines Schnitts bau(N); mass: so viel gröber sind Flor und Stiche. */
export const naehe = (schnitt) => amStueck(naeheRaten(schnitt));
/** naehe in Teilen (xxl/raten.js), wo bau ein Generator ist (weidetiere.js vierbeiner). */
export function* naeheRaten({ bau, mass = 1 }) {
  const N = new Netz([[0, 0, 0]]);
  const teile = bau(N);
  if (teile?.next) {
    yield* teile;
    yield;
  }
  // Der Stoff liegt im Maß eines Stofftiers zum Mitnehmen, das Tier steht in seiner eigenen Größe da
  N.p = N.p.map((v) => v / mass);
  N.naht = N.naht.map((v, i) => (i % 3 && v >= NAHT.keine ? v : v / mass));
  const t = N.fertig();
  for (let i = 0; i < t.p.length; i++) t.p[i] *= mass;
  return t;
}
const FERTIG = new Map();
/** Das fertige Netz des Tiers name. */
export function stofftier(name) {
  let t = FERTIG.get(name);
  if (!t) FERTIG.set(name, (t = naehe(SCHNITTE[name])));
  return t;
}

/** Farben eines Tiers: Farbfach → sRGB. */
export const TOPFKATZE = { fell: 0xe88e39, fell2: 0xfff0d7, hut: 0x97421d, hut2: 0x6b3a26, haut: 0xeb9a8e, nase: 0xd8706a };
const FEST = { auge: PAL.ink, glanz: 0xffffff, dunkel: PAL.ink, haut: 0xe8b0a0 };
const farbe = (farben, f) => farben[f] ?? FEST[f] ?? PAL.stone;
const NAME = Object.fromEntries(Object.entries(FACH).map(([k, i]) => [i, k]));

/** Stellt das Tier name an seinen Platz im Baustein b (Eimer F, weich wie die Figuren): Ort, Drehung ry, Farben, Größe s. */
export function tierStueck(b, name, x, y, z, ry, farben, s = 1) {
  const t = stofftier(name);
  const listen = new Map();
  for (let i = 0; i < t.i.length; i += 3) {
    const e = t.i[i];
    const key = t.f[e] * 2 + t.flach[e];
    if (!listen.has(key)) listen.set(key, []);
    listen.get(key).push(e, t.i[i + 1], t.i[i + 2]);
  }
  b.organisch(() => b.xf([x, y, z], [0, ry, 0], s, () => {
    for (const [key, idx] of listen) b.F.mesh(t.p, t.nn, idx, farbe(farben, NAME[key >> 1]), key & 1 ? { flat: true } : undefined, null, t.k);
  }), FIGUR);
}

/**
 * Tiere als eine Geometrie für das Material Plüsch (pluesch.js): stuecke = [{ name, x, y, z, ry, s, farben }, …], statt name auch netz,
 * ein Netz aus naehe. Unten sind sie ein wenig dunkler, wie alles im Baukasten.
 */
export function tierGeometrie(stuecke) {
  const teile = stuecke.map((q) => [q, q.netz ?? stofftier(q.name)]);
  const n = teile.reduce((a, [, t]) => a + t.n, 0);
  const P = new Float32Array(n * 3);
  const Q = new Float32Array(n * 3);
  const C = new Float32Array(n * 3);
  const S = new Int16Array(n * 4);
  const Z = new Int16Array(n * 4);
  const I = new Uint16Array(teile.reduce((a, [, t]) => a + t.i.length, 0));
  let v = 0;
  let w = 0;
  for (const [{ x = 0, y = 0, z = 0, ry = 0, s = 1, farben }, t] of teile) {
    const [c, d] = [Math.cos(ry), Math.sin(ry)];
    let hoch = 0;
    for (let e = 0; e < t.n; e++) hoch = Math.max(hoch, t.p[e * 3 + 1]);
    for (let e = 0; e < t.n; e++) {
      const [a, b, g] = [t.p[e * 3], t.p[e * 3 + 1], t.p[e * 3 + 2]];
      P.set([x + (a * c + g * d) * s, y + b * s, z + (g * c - a * d) * s], (v + e) * 3);
      Q.set([t.nn[e * 3] * c + t.nn[e * 3 + 2] * d, t.nn[e * 3 + 1], t.nn[e * 3 + 2] * c - t.nn[e * 3] * d], (v + e) * 3);
      const h = Math.min(1, Math.max(0, b / (hoch * 0.5)));
      const k = (t.flach[e] ? 1 : 0.84 + 0.16 * h * (2 - h)) * t.k[e];
      C.set(lin(stil(farbe(farben, NAME[t.f[e]]))).map((q) => q * k), (v + e) * 3);
    }
    S.set(t.stoff, v * 4);
    Z.set(t.naht, v * 4);
    for (let i = 0; i < t.i.length; i++) I[w + i] = t.i[i] + v;
    v += t.n;
    w += t.i.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Q, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('cwStoff', new THREE.BufferAttribute(S, 4, true));
  g.setAttribute('cwNaht', new THREE.BufferAttribute(Z, 4, true));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}
/** Tiere eines Wahrzeichens als ein Netz (ein Aufruf), aus demselben Stoff wie die Menschen; release() (citycore.js) gibt es frei. */
export const tierNetz = (core, stuecke) => ohneWurf(() => {
  const g = tierGeometrie(stuecke);
  g.userData.merged = true;
  const m = new THREE.Mesh(g, core.pluesch);
  m.name = 'Tiere aus Plüsch';
  m.castShadow = true;
  m.layers.enable(FAR_LAYER);
  m.receiveShadow = true;
  return m;
});

/** Farben der Stadttauben: Kopf und Hals schillern, Flügelbinden und Schwanzspitze sind dunkel. */
export const taubenFarben = (col) => ({
  fell: col, hut: mix(col, 0xffffff, 0.16), fell2: mix(col, 0x33363c, 0.62), schal: mix(col, 0x4f8a8b, 0.5), haar: mix(col, 0x5a6f8a, 0.42), nase: 0xe0a46a, band: 0xe08a7a,
});
export const entenFarben = (col, kopf) => ({ fell: col, hut: mix(col, 0x8a7a66, 0.26), hut2: 0x4f6fb8, schal: col === kopf ? col : PAL.frame, haar: kopf, nase: PAL.orange });
export const SCHWAN = { fell: 0xf6f4ee, hut: 0xe9e8e4, nase: PAL.orange, dunkel: CITY.ink };
/** Koi: Grundfarbe und Flecken. */
export const koiFarben = (nr) => [{ fell: 0xf08a3c, fell2: PAL.frame }, { fell: PAL.frame, fell2: 0xf08a3c }, { fell: 0xe8553a, fell2: PAL.frame }, { fell: 0xf6b04a, fell2: PAL.frame }][nr % 4];
export const FROSCH = { fell: 0x6fbf5a, fell2: 0xe3eec0 };
export const REH = { fell: 0xa86a3c, fell2: 0xefdcbc, hut2: 0x4a372a, haut: 0xe6bfa0 };
export const RENTIER = { fell: 0x8a6448, fell2: 0xe4d3b8, hut: 0xcfbd9c, hut2: 0x43342b, nase: PAL.ink };
export const GIRAFFE = { fell: 0xf2c25a, fell2: 0xf7e6bd, hut: 0xb8763a, hut2: 0x7a5236 };
export const ELEFANT = { fell: 0xa9b1bb, fell2: 0xf6f2e8, hut2: 0x8e97a2, haut: 0xd9b7b6 };
export const EICHHORN = { fell: 0xb5613a, fell2: 0xf1e2c6, hut: 0xb98242, hut2: 0x6a4327, haut: 0xe3b49a };
