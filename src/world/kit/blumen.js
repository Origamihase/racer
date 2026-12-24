// Blumen, Buchs und Rasen der Orte (23.12.2026): Kübel, Beete und Blumenreihen an den Brunnen, der Garten um einen Brunnen.
//
// Vorher war jede Blüte eine glatte Kugel von bis zu 38 cm. In 147 Orten liegen die Beete des Gartens in den Folgen von
// BrunnenTV zwei, drei Meter vor der Kamera: Dort lagen bunte Steine auf dem Rasen. Jetzt sitzen auf einem Kissen aus Laub
// Blüten aus fünf runden Blättern um eine Mitte, wie die Wiesenblumen am Straßenrand (gras.js), nur größer.
//
// Alles steckt in den Eimern des Bausteins, ohne eigenes Material und ohne eigenen Zeichenaufruf; ein Kübel hat danach
// nicht mehr Dreiecke als mit seinen Kugeln. Laub ist organisch (curve.js WEICH: weiches Licht und die Blattstruktur der
// Baumkronen). Streuung kommt aus dem Ort (wurfAn), nie aus der Zufallsfolge des Spiels.
import { PAL, CITY, mix, wurfAn, einheit } from './citycore.js';
import { pflanze } from './winterblumen.js';
import { RINDE, WIESE } from '../../curve.js';

const TAU = Math.PI * 2;
const GOLD = 2.39996; // goldener Winkel: verteilt Blüten ohne Reihen und Speichen

// Kuppe eines Kissens: [Anteil des Radius, Anteil der Höhe, Helligkeit] von außen nach innen
const KUPPE = [[1, 0, 0.5], [0.84, 0.56, 0.86], [0.46, 0.92, 1.06], [0, 1, 1.12]];
const KLEIN = [[1, 0, 0.55], [0.7, 0.72, 0.98], [0, 1, 1.12]];
/** Höhe der Kuppe (Anteil) beim Anteil t des Radius. */
function kuppe(t) {
  for (let i = 1; i < KUPPE.length; i++) {
    const [t1, h1] = KUPPE[i - 1];
    const [t0, h0] = KUPPE[i];
    if (t >= t0) return h0 + ((h1 - h0) * (t - t0)) / (t1 - t0);
  }
  return 1;
}

/**
 * Kissen aus Laub: flache Kuppe mit gelapptem Rand, Fuß bei y, Radius r, Höhe h. klein: für eine einzelne Blume. eckig: r
 * ist die halbe Seite eines Quadrats (für einen eckigen Kübel).
 * Gibt (a, t) → Abstand von der Mitte (Anteil von r) zurück, bei dem das Laub in der Richtung a so hoch ist wie die Kuppe
 * bei t: Zwischen zwei Lappen liegt es weiter innen, sonst schwebten dort die Blüten.
 */
export function kissen(b, x, y, z, r, h, col = CITY.leaf, { klein = false, eckig = false } = {}) {
  const ws = eckig ? (b.lod > 0 ? 8 : 12) : klein ? 6 : b.lod > 0 ? 6 : 10;
  const profil = klein ? KLEIN : KUPPE;
  const dreh = eckig ? (b.lod > 0 ? 0 : TAU / 24) : wurfAn(x, z, 1) * TAU; // (eckig: eine Ecke des Netzes in jede des Kübels)
  // Ecke k im Ring j: ihr Winkel und ihr Lappen (Anteil des Radius)
  const winkel = (k, j) => dreh + ((k + (eckig ? 0 : j * 0.5)) / ws) * TAU;
  const lappen = (k, j) => (profil[j][0] > 0 ? 1 + (k & 1 ? 0.07 : -0.06) : 1);
  const weit = (k, j) => profil[j][0] * lappen(k, j) * (eckig ? Math.min(1.32, 1 / Math.max(Math.abs(Math.sin(winkel(k, j))), Math.abs(Math.cos(winkel(k, j))))) : 1);
  b.F.netz(ws, profil.length - 1, (k, j) => {
    const [, hh, hell] = profil[j];
    const [a, l, d] = [winkel(k, j), lappen(k, j), r * weit(k, j)];
    return [x + Math.sin(a) * d, y + h * hh * (1 + (l - 1) * 0.8), z + Math.cos(a) * d, hell * (1 + (l - 1) * 2.2)];
  }, col, { mitte: [x, y - r * 0.4, z], kugel: 0.4 });
  // (eine einzelne Blume kann an einer Säule hoch über dem Auge hängen)
  if (klein && b.zu) b.organisch(() => b.F.cyl(x, y, z, r * 0.94, r * 0.94, 0, col, { seg: ws, k: 0.5, top: false, bottom: true }), true);
  // Ring j in der Richtung a: Schnitt mit der geraden Kante zwischen seinen Ecken k und k + 1
  const ring = (j, a) => {
    const w = ((a - winkel(0, j)) / TAU) * ws;
    const k = Math.floor(w);
    const [w0, w1] = [weit(k, j), weit(k + 1, j)];
    if (!w0) return 0;
    const eck = TAU / ws;
    return (w0 * w1 * Math.sin(eck)) / (w0 * Math.sin((w - k) * eck) + w1 * Math.sin((1 - w + k) * eck));
  };
  return (a, t) => {
    const j = Math.max(1, profil.findIndex((p) => p[0] <= t));
    const [aussen, innen] = [profil[j - 1][0], profil[j][0]];
    return ring(j, a) + ((ring(j - 1, a) - ring(j, a)) * (t - innen)) / (aussen - innen);
  };
}

/** Seerose auf ihrem Blatt bei y: zwei Kränze, der innere steht höher. */
export function seerose(b, x, y, z, r, col) {
  const dreh = wurfAn(x, z, 4) * TAU;
  b.F.bluete([x, y + r * 0.1, z], [0, 1, 0], r, col, dreh);
  if (b.lod === 0) b.F.bluete([x, y + r * 0.32, z], [0, 1, 0], r * 0.68, col, dreh + TAU / 10);
}

/**
 * Kissen aus Laub mit n Blüten vom Radius rb: von der Mitte aus im goldenen Winkel, die Farben cols in Ringen (innen die
 * letzte), jede ein wenig anders geneigt und groß. Fuß bei y, Radius r, Höhe h, o: siehe kissen.
 */
export function strauss(b, x, y, z, r, h, cols, n, rb, o) {
  const wo = kissen(b, x, y, z, r, h, b.winter ? PAL.fir : CITY.leaf, o);
  const dreh = wurfAn(x, z, 2) * TAU;
  for (let i = 0; i < n; i++) {
    const t = Math.min(0.94, Math.sqrt((i + 0.4) / n));
    const a = dreh + i * GOLD;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const steil = ((kuppe(Math.max(0, t - 0.08)) - kuppe(Math.min(1, t + 0.08))) / 0.16) * (h / r);
    const kipp = Math.min(0.6, steil) + 0.12;
    const quer = (wurfAn(x, z, 10 + i) - 0.5) * 0.5;
    const achse = einheit(s * kipp + c * quer, 1, c * kipp - s * quer);
    const rr = rb * (0.86 + 0.28 * wurfAn(x, z, 40 + i));
    const y0 = y + h * kuppe(t) + rr * 0.12;
    const farbe = cols[Math.min(cols.length - 1, Math.floor(((n - 1 - i) / n) * cols.length))];
    const d = r * wo(a, t);
    pflanze(b.F, [x + s * d, y0, z + c * d], achse, rr, farbe, wurfAn(x, z, 70 + i) * TAU, i);
  }
}

/**
 * Laub aus Ballen liste [[x, y, z, r, sy], …], eine Baumkrone oder ein hoher Busch: Auf jedem Ballen sitzen außen kleinere
 * Büschel, die ein Stück herausragen, sonst liest man aus der Nähe nur Bälle. Ihr Licht folgt dem Ballen (mitte).
 */
export function krone(b, liste, col = CITY.leaf) {
  const nah = b.lod === 0;
  const m = [0, 1, 2].map((i) => liste.reduce((s, e) => s + e[i], 0) / liste.length);
  for (const [x, y, z, r, sy = 1] of liste) {
    const k = 0.93 + 0.14 * wurfAn(x, z, 21);
    b.F.ball(x, y, z, nah ? r * 0.92 : r, col, { laub: true, sy, k: nah ? k * 0.8 : k, ws: nah ? 10 : 8, hs: nah ? 6 : 5 });
    if (!nah) continue;
    const [ax, ay, az] = einheit(x - m[0], y - m[1] + r * 0.35, z - m[2]); // vom Inneren der Krone weg
    const dreh = wurfAn(x + y, z, 22) * TAU;
    for (let j = 0; j < 12; j++) {
      const h = 1 - (2 * j + 1) / 12;
      const q = Math.sqrt(1 - h * h);
      const [dx, dz] = [q * Math.sin(dreh + j * GOLD), q * Math.cos(dreh + j * GOLD)];
      if (h < -0.72 || dx * ax + h * ay + dz * az < -0.15) continue;
      const rr = r * (0.38 + 0.16 * wurfAn(x + j, z, 23));
      const w = r * 1.09 - rr;
      b.F.ball(x + dx * w, y + h * w * sy, z + dz * w, rr, col, { laub: true, k: k * (0.98 + 0.12 * h + 0.1 * wurfAn(x, z + j, 24)), ws: 7, hs: 5, mitte: [x, y - r * 0.15, z] });
    }
  }
}

/** Buchskugel: rund geschnitten, Mitte bei y, Radius r. */
export function buchs(b, x, y, z, r, col = mix(CITY.leafDark, CITY.leaf, 0.3)) {
  b.F.ball(x, y, z, r, col, { laub: true, sy: 0.94, ...(b.lod > 0 ? { ws: 8, hs: 5 } : { ws: 14, hs: 8 }) });
}

/**
 * Leben auf dem Rasen im Ring von a bis c (Höhe y, Farbe col): Grasbüschel, dichter an den Steinkanten, dazwischen ein paar
 * Gänseblümchen. frei(x, z, r): Ist dort Platz? Die Halme sind beleuchtet wie der Boden (Normale nach oben) und an ihrem
 * Fuß so hell wie er.
 */
export function wiese(b, a, c, y, col, frei, seed) {
  if (b.lod > 0) return;
  const P = [];
  const N = [];
  const K = [];
  const idx = [];
  const halm = (x, z, ri, h, br, neig) => {
    const [s, k] = [Math.sin(ri), Math.cos(ri)];
    const i = K.length;
    P.push(x + k * br, y, z - s * br, x - k * br, y, z + s * br, x + s * neig * h, y + h, z + k * neig * h);
    N.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    K.push(0.92, 0.92, 1.42);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 1); // von beiden Seiten zu sehen
  };
  const n = Math.round(Math.PI * (c * c - a * a) * 3.2);
  for (let i = 0; i < n; i++) {
    const w = (j) => wurfAn(seed + i, 0.37 * i, j);
    const t = w(1) * TAU;
    // die Hälfte an einer der beiden Kanten, der Rest irgendwo
    const kante = i % 2 === 0;
    const r = kante ? (w(2) < 0.5 ? a + 0.05 + w(3) * 0.1 : c - 0.05 - w(3) * 0.1) : a + 0.12 + (c - a - 0.24) * w(3);
    const [x, z] = [Math.sin(t) * r, Math.cos(t) * r];
    if (!frei(x, z, 0.12)) continue;
    if (!kante && i % 6 === 1) {
      halm(x, z, t, 0.05, 0.006, 0); // der Stiel
      b.F.bluete([x, y + 0.045, z], [Math.sin(t * 7) * 0.2, 0.98, Math.cos(t * 7) * 0.2], 0.032, 0xffffff, t);
      continue;
    }
    const h = 0.07 + 0.06 * w(4);
    for (let k = 0; k < 5; k++) {
      const ri = t + (k / 5) * TAU + w(5 + k);
      halm(x + Math.sin(ri) * 0.025, z + Math.cos(ri) * 0.025, ri, h * (0.75 + 0.4 * w(10 + k)), 0.012, 0.5);
    }
  }
  if (K.length) b.F.mesh(P, N, idx, col, { flat: true, umlauf: true }, null, K);
}

// Rasenstück der Orte: halbe Kantenlänge, Breite eines Mähstreifens, sein weicher Rand (nach beiden Seiten) und wie viel heller
// oder dunkler er ist als der Rasen im Mittel
export const RASEN = { halb: 4, streifen: 2, rand: 0.35, hell: 0.1 };
const BLUEMCHEN = [[0xfdfbf2, 0xf6c033], [0xfdfbf2, 0xf6c033], [0xf6cf45, 0xd99a2a]]; // Gänseblümchen, Löwenzahn: Blätter, Mitte

/**
 * Rasenstück 8 × 8 m (Mitte im Ursprung, Höhe y, Farbe col), gemäht in Streifen längs z. Bei x = ±4 ist es genau zwischen
 * hell und dunkel: Zwei Stücke nebeneinander gehen ineinander über. bluete: 0 oder die Nummer eines Musters aus Flecken von
 * Gänseblümchen und Löwenzahn. kante: Bei x = −4 liegt der Gehweg, dort steht das Gras länger; auf dieser Hälfte liegen
 * die Beete, dort blüht nichts. Halme und Blümchen gibt es nur nah, und sie werfen keinen Schatten.
 */
export function rasen(b, y, col, { bluete = 0, kante = false } = {}) {
  const { halb, streifen, rand, hell } = RASEN;
  const nah = b.lod === 0;
  const xs = [[-halb, 0]];
  if (nah) for (let x = -halb, s = 1; x < halb; x += streifen, s = -s) xs.push([x + rand, s], [x + streifen - rand, s]);
  xs.push([halb, 0]);
  const P = [];
  const K = [];
  const idx = [];
  xs.forEach(([x, s], i) => {
    P.push(x, y, -halb, x, y, halb);
    K.push(1 + hell * s, 1 + hell * s);
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i);
  });
  b.organisch(() => b.F.mesh(P, null, idx, col, { flat: true }, null, K), RINDE);
  if (!nah) return;
  b.F.ohneSchatten(() => {
    const TUPFEN = 1.3; // Radius eines Flecks
    const x0 = (kante ? 0 : -halb) + TUPFEN;
    const z0 = halb - TUPFEN;
    for (let f = 0; f < (bluete && 2 + (bluete % 2)); f++) {
      const w = (j) => wurfAn(3.1 * bluete, 1.7 * f, j);
      const [mx, mz] = [x0 + (halb - TUPFEN - x0) * w(1), z0 * (2 * w(2) - 1)];
      const [blatt, mitte] = BLUEMCHEN[(f + bluete) % 3];
      const n = 9 + Math.floor(6 * w(3));
      for (let i = 0; i < n; i++) {
        const v = (j) => wurfAn(5.3 * bluete + f, 0.83 * i, j);
        const [a, r] = [v(4) * TAU, Math.sqrt(v(5)) * TUPFEN];
        const [x, z] = [mx + Math.sin(a) * r, mz + Math.cos(a) * r];
        const achse = einheit(0.7 * (v(6) - 0.5), 1, 0.7 * (v(7) - 0.5));
        const rb = 0.07 + 0.025 * v(8);
        b.F.bluete([x, y + 0.05, z], achse, rb, blatt, a, 0, WIESE);
        b.F.bluete([x + 0.012 * achse[0], y + 0.05 + 0.012 * achse[1], z + 0.012 * achse[2]], achse, 0.42 * rb, mitte, a, 0, WIESE);
      }
    }
    if (kante) grasrand(b, y, col);
  });
}

/** Längeres Gras am Rand eines Rasenstücks, bei x = −4: Büschel aus drei Halmen, beleuchtet wie der Boden, zur Spitze heller. */
function grasrand(b, y, col) {
  const P = [];
  const N = [];
  const K = [];
  const idx = [];
  const n = 32;
  for (let i = 0; i < n; i++) {
    const w = (j) => wurfAn(0.77 * i, 3.3, j);
    const z = RASEN.halb * ((2 * (i + 0.15 + 0.7 * w(1))) / n - 1);
    const x = -RASEN.halb + 0.05 + 0.1 * w(2);
    for (let k = 0; k < 3; k++) {
      const ri = (w(3) + k / 3) * TAU + w(4 + k);
      const [s, c] = [Math.sin(ri), Math.cos(ri)];
      const h = (0.13 + 0.12 * w(7)) * (0.75 + 0.45 * w(8 + k));
      const [fx, fz] = [x + 0.03 * s, z + 0.03 * c];
      const j = K.length;
      P.push(fx + 0.022 * c, y, fz - 0.022 * s, fx - 0.022 * c, y, fz + 0.022 * s, fx + 0.4 * h * s, y + h, fz + 0.4 * h * c);
      N.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      K.push(0.82, 0.82, 1.3);
      idx.push(j, j + 1, j + 2, j, j + 2, j + 1); // von beiden Seiten zu sehen
    }
  }
  b.organisch(() => b.F.mesh(P, N, idx, col, { flat: true, umlauf: true }, null, K), WIESE);
}
