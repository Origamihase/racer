// Karosserie der Pkw des Verkehrs (23.12.2026, der Eigentümer: „Werte bitte auch die Fahrzeuge der NPCs optisch auf“).
//
// Ein Pkw besteht aus drei Flächen, die alle Formen (nah, mittel, fern) nur verschieden dicht abtasten – so passt die
// Silhouette beim Wechsel, und auch das grobe Netz spiegelt rund:
// - die Haut: ein Band um den ganzen Wagen, entlang des Grundrisses (Mitte vorn, runde Ecke, Flanke, Ecke, Mitte
//   hinten) und vom Schweller bis zur Gürtellinie. Neun Zeilen geben ihr Profil: vorn Stoßfänger und Haubenkante, an der
//   Seite Schweller, Knick und Schulter, hinten Stoßfänger und Heckklappe; an den Ecken gehen sie ineinander über.
//   Über den Rädern ist der Radlauf rund ausgeschnitten und das Blech leicht ausgestellt.
// - die Deckel: Haube vorn, Kofferraum oder Kante der Heckklappe hinten,
// - die Kabine: Front-, Seiten- und Heckscheibe zwischen Gürtellinie und Dachkante, darauf das gewölbte Dach.
// Alles Übrige liegt als Flicken wenige Millimeter davor (models/blech.js): Scheiben, Leuchten, Grill, Fugen, Griffe.
import { lerp } from '../util.js';
import { Netz, Flaeche, Grund, kurve, linie, norm, kreuz, minus, rundeck, band } from './blech.js';
import { rad } from './raeder.js';
import { blinker, einzelheiten, tafeln, tafelOrt } from './gesicht.js';
import { aufbau } from './kastenwagen.js';
import { balkenSockel } from './dachbalken.js';

const { cos, hypot, max, min, PI, pow, sin } = Math;

/**
 * Wie dicht die drei Formen ihre Flächen abtasten: Winkel und Weg je Spalte der Haut, Felder je Radlauf (fern keiner: Ein
 * Wagen ist dort rund 20 Pixel lang, die Räder sitzen als Scheiben vor dem Blech), Zeilen.
 */
const STUFEN = [
  { name: 'nah', winkel: 14, weit: 0.8, bogen: 11, zeilen: [0, 2, 3, 4, 5, 6, 7, 8] },
  { name: 'mitte', winkel: 27, weit: 1.0, bogen: 6, zeilen: [0, 2, 3, 5, 8] },
  { name: 'fern', winkel: 42, weit: 2.2, bogen: 0, zeilen: [0, 2, 5, 8] },
];
/**
 * Geparkt aus der Nähe (K.leer): die mittlere Form, aber mit runden Radläufen, denn man fährt dicht daran vorbei. halb:
 * Die Kante des Radlaufs knickt in jedem Feld noch einmal, rund wie aus doppelt so vielen Feldern, ohne dass die Zeilen
 * darüber mehr Spalten brauchen.
 */
const GEPARKT = { ...STUFEN[1], name: 'geparkt', halb: true };
/** Zeilen der Haut mit harter Kante: Unterkante der Türen, Knick an der Schulter. */
const KNICKE = new Set([2, 5]);

/**
 * Grundriss von oben, rechte Hälfte, als Weg t (m) von der Mitte vorn zur Mitte hinten: vorn und hinten je ein Viertel
 * einer Superellipse, dazwischen die gerade Flanke. bei(t) → { x, u, nx, nu } (Punkt und Richtung nach außen);
 * vorn(x), seite(u), hinten(x) → t.
 */
export function grundriss(L, half, bug, ende) {
  const n = 40;
  const viertel = ({ tief, a, b }) => Array.from({ length: n + 1 }, (_, i) => {
    const w = ((i / n) * PI) / 2;
    const s = pow(sin(w), 2 / a);
    const k = i === n ? 0 : pow(cos(w), 2 / b);
    const [gx, gu] = [(a * pow(s, a - 1)) / half, (b * pow(k, b - 1)) / tief];
    const l = hypot(gx, gu);
    return { x: s * half, u: tief * (1 - k), nx: gx / l, nu: -gu / l };
  });
  const P = [...viertel(bug), ...viertel(ende).reverse().map((q) => ({ x: q.x, u: L - q.u, nx: q.nx, nu: -q.nu }))];
  const T = [0];
  for (let i = 1; i < P.length; i++) T.push(T[i - 1] + hypot(P[i].x - P[i - 1].x, P[i].u - P[i - 1].u));
  const lang = T[T.length - 1];
  const bei = (t) => {
    if (t < 0 || t > lang) {
      const q = bei(t < 0 ? -t : 2 * lang - t);
      return { x: -q.x, u: q.u, nx: -q.nx, nu: q.nu };
    }
    let [i, j] = [0, T.length - 1];
    while (j - i > 1) {
      const m = (i + j) >> 1;
      if (T[m] <= t) i = m;
      else j = m;
    }
    const f = (t - T[i]) / (T[j] - T[i]);
    const [q, r] = [P[i], P[j]];
    return { x: lerp(q.x, r.x, f), u: lerp(q.u, r.u, f), nx: lerp(q.nx, r.nx, f), nu: lerp(q.nu, r.nu, f) };
  };
  // Umkehrung: der Weg, an dem x (vorn aufsteigend, hinten absteigend) oder u (überall aufsteigend) erreicht ist,
  // zwischen den Punkten i und j
  const suche = (i, j, was, steigt, ziel) => {
    while (j - i > 1) {
      const m = (i + j) >> 1;
      if (P[m][was] < ziel === steigt) i = m;
      else j = m;
    }
    const [a, b] = [P[i][was], P[j][was]];
    return lerp(T[i], T[j], a === b ? 0 : min(1, max(0, (ziel - a) / (b - a))));
  };
  const letzter = P.length - 1;
  return {
    lang, bei,
    vorn: (x) => suche(0, n, 'x', true, x),
    seite: (u) => suche(0, letzter, 'u', true, u),
    hinten: (x) => suche(n + 1, letzter, 'x', false, x),
  };
}

/** Normalen eines Gitters P[i][j] aus den Nachbarn (Spalte 0 liegt in der Wagenmitte: dort zählt ihr Spiegelbild). */
function mitNormalen(P, aussen) {
  const m = P[0].length - 1;
  return P.map((reihe, i) => reihe.map((q, j) => {
    const a = minus(P[min(P.length - 1, i + 1)][j], P[max(0, i - 1)][j]);
    const links = j > 0 ? reihe[j - 1] : [-reihe[1][0], reihe[1][1], reihe[1][2]];
    const b = minus(reihe[min(m, j + 1)], links);
    // (fallen dort alle Reihen in einen Punkt zusammen, gilt die Richtung der Spalte daneben)
    let n = norm(kreuz(hypot(...a) > 1e-6 ? a : minus(P[min(P.length - 1, i + 1)][j - 1], P[max(0, i - 1)][j - 1]), b));
    if (n[0] * aussen[0] + n[1] * aussen[1] + n[2] * aussen[2] < 0) n = n.map((v) => -v);
    if (j === 0) n = norm([0, n[1], n[2]]);
    return [q[0], q[1], q[2], ...n];
  }));
}

/** Die drei Flächen eines Pkw aus seinen Maßen (models/autotypen.js). */
export function karosse(p) {
  const { L, half, H, axles, wr, cl, nose, belt, steig, hood, ws, re, ce } = p;
  const sedan = p.rear === 'sedan';
  const coupe = p.rear === 'coupe';
  const rA = wr + (p.luft ?? 0.055);
  // (gesamt: Länge des ganzen Fahrzeugs, wo die Karosserie nur ein Teil davon ist, etwa das Fahrerhaus des Wohnmobils)
  const mitte = (p.gesamt ?? L) / 2;
  const z = (u) => u - mitte;
  const G = grundriss(L, half, p.bug, p.ende);
  const hinten = belt + steig;
  const buckel = (u) => (p.buckel ?? 0) * axles.reduce((s, a) => s + max(0, 1 - ((u - a) / 0.62) ** 2) ** 2, 0);
  const linieOben = kurve([[0, nose], [0.14, nose + 0.025], [hood * 0.55, lerp(nose, belt, 0.68)], [hood + 0.12, belt], [L, hinten]]);
  // Oberkante der Flanke (Kotflügel, Gürtellinie), der Knick darunter
  const rand = (u) => linieOben(u) + buckel(u);
  const knick = (u) => rand(u) - lerp(p.knick?.[0] ?? 0.15, p.knick?.[1] ?? 0.135, u / L);

  // Profil: Höhe und Einzug (so weit liegt die Haut innerhalb des Grundrisses) je Zeile, vorn, hinten und an der Seite
  const yv = max(cl + 0.19, 0.36);
  const yh = max(cl + 0.22, 0.4);
  const VY = [cl + 0.03, cl + 0.06, cl + 0.15, yv, ...[0.4, 0.62, 0.8].map((f) => lerp(yv, nose, f)), nose - 0.012, nose];
  const VD = p.profil?.vorn ?? [0.17, 0.08, 0.016, 0, 0.004, 0.022, 0.05, 0.1, 0.135];
  const HY = [cl + 0.07, cl + 0.095, cl + 0.18, yh, yh + 0.15, ...[0.33, 0.66].map((f) => lerp(yh + 0.15, hinten, f)), hinten - 0.014, hinten];
  const HD = p.profil?.hinten ?? [0.15, 0.065, 0.014, 0, 0.006, 0.034, 0.046, 0.062, 0.09];
  // einzug: so weit liegt die Oberkante der Flanke innen (Schulter unter den Fenstern; bei Kastenwagen fast nichts)
  const einzug = p.einzug ?? 0.078;
  const SD = [0.11, 0.05, 0.012, 0.002, 0.012, -0.004, einzug * 0.18, einzug * 0.59, einzug];
  const zeilen = (t) => {
    const c = G.bei(t);
    const v = c.nu < 0 ? c.nu * c.nu : 0;
    const h = c.nu > 0 ? c.nu * c.nu : 0;
    const s = 1 - v - h;
    const [r, k] = [rand(c.u), knick(c.u)];
    const SY = [cl, cl + 0.025, cl + 0.12, wr, lerp(wr, k, 0.52), k, lerp(k, r, 0.45), r - 0.014, r];
    c.y = SY.map((y, i) => s * y + v * VY[i] + h * HY[i]);
    c.d = SD.map((d, i) => s * d + v * VD[i] + h * HD[i]);
    return c;
  };
  // Kotflügel: um den Radlauf ausgestellt, nach oben und zur Seite auslaufend
  const backe = (u, y) => {
    let k = 0;
    for (const a of axles) k = max(k, (1 - min(1, max(0, (hypot(u - a, max(0, y - wr)) - rA) / 0.24))) ** 2);
    return (p.backe ?? 0.024) * k;
  };
  const haut = new Flaeche((t, y) => {
    const c = zeilen(t);
    let k = 0;
    while (k < 7 && y > c.y[k + 1]) k++;
    const d = lerp(c.d[k], c.d[k + 1], (y - c.y[k]) / (c.y[k + 1] - c.y[k])) - backe(c.u, y) * c.nx * c.nx;
    return [c.x - d * c.nx, y, z(c.u - d * c.nu)];
  }, (t) => {
    const c = G.bei(t);
    return [c.nx, 0, c.nu];
  }, 0.02, 0.022);

  // (für die Gläser der Leuchten: dieselbe Fläche, deren Normalen über den Knick hinweg gemittelt sind)
  const glasig = new Flaeche(haut.f, haut.aussen, 0.05, 0.09);

  // Haube und Heckdeckel: von der Oberkante der Flanke zur Mitte leicht gewölbt
  const breit = (u) => G.bei(G.seite(min(L, max(0, u)))).x - einzug;
  const wolbV = kurve([[0.1, 0.004], [0.35, 0.03], [hood, 0.042], [hood + 0.3, 0.042]]);
  const haube = new Flaeche((x, u) => [x, rand(u) + wolbV(u) * (1 - min(1, (x / breit(u)) ** 2)), z(u)], [0, 1, 0], 0.03, 0.03);
  const wolbH = sedan ? 0.03 : coupe ? 0.035 : 0.012;
  const deckel = new Flaeche((x, u) => [x, rand(u) + wolbH * (1 - min(1, (x / breit(u)) ** 2)), z(u)], [0, 1, 0], 0.03, 0.03);

  // Kabine: Dachkante (Oberkante der Scheiben), Säulen als Linien u(v) auf der Seitenfläche, v von 0 (Gürtellinie) bis 1
  const dachMitte = lerp(ws, re, coupe ? 0.45 : 0.36);
  const wolbD = p.wolb ?? 0.03; // Dachmitte über der Dachkante
  const kant = p.kant ?? 0.032; // Rundung der Dachkante
  const eckH = p.eckH ?? 0.13; // Rundung der hinteren Ecke (längs)
  const fall = p.fall ?? [0.022, 0.04];
  const kante = (u) => H - kant - wolbD - (u < dachMitte ? fall[0] * ((dachMitte - u) / (dachMitte - ws)) ** 2 : fall[1] * min(1.6, (u - dachMitte) / (re - dachMitte)) ** 2);
  const saeule = { a: (v) => lerp(hood + 0.17, ws + 0.07, v), c: (v) => lerp(ce - eckH, re - eckH * 0.4, v) };
  const dachB = linie([[ws, p.dachB - 0.012], [lerp(ws, re, 0.3), p.dachB], [lerp(ws, re, 0.7), p.dachB], [re, p.dachB - (p.dachEnde ?? 0.03)]]);
  const seite = new Flaeche((u, y) => {
    const [y0, y1] = [rand(u), kante(u)];
    const v = (y - y0) / (y1 - y0);
    return [lerp(breit(u) + 0.012, dachB(u), v) + (p.bauch ?? 0.05) * v * (1 - v), y, z(u)];
  }, [1, 0.3, 0], 0.03, 0.03);
  const xVorn = (v) => lerp(breit(hood + 0.17) - 0.035, dachB(ws) - 0.045, v);
  const front = new Flaeche((x, v) => {
    const g = min(1.2, (x / xVorn(v)) ** 2);
    const uF = hood + 0.16 * g;
    const y0 = haube.f(x * 0.98, uF)[1] - 0.004;
    const y1 = kante(ws + 0.07 * g) + 0.02 * (1 - g);
    const b = 0.06 * v * (1 - v);
    return [x, lerp(y0, y1, v) + b * 0.8, z(lerp(uF, ws + 0.075 * g, v) - b * 0.6)];
  }, [0, 0.6, -1], 0.03, 0.05);
  const xHeck = (v) => lerp(breit(ce - 0.13) - (p.eckQ ?? 0.03), dachB(re) - (p.eckQ ?? 0.045), v);
  const heck = new Flaeche((x, v) => {
    const g = min(1.2, (x / xHeck(v)) ** 2);
    const uF = ce - eckH * 0.85 * g;
    const y0 = deckel.f(x * 0.98, uF)[1] - 0.004;
    const y1 = kante(re - eckH * 0.4 * g) + 0.02 * (1 - g);
    const b = (p.rear === 'box' ? 0.02 : 0.05) * v * (1 - v);
    return [x, lerp(y0, y1, v) + b * 0.8, z(lerp(uF, re - eckH * 0.4 * g, v) + b * 0.6)];
  }, [0, 0.6, 1], 0.03, 0.05);
  // das Dach selbst, innerhalb der gerundeten Dachkante
  const dach = new Flaeche((x, u) => [x, kante(u) + kant + wolbD * (1 - min(1, (x / (dachB(u) - 0.05)) ** 2)), z(u)], [0, 1, 0], 0.03, 0.03);
  return { auf: {}, p, L, half, H, z, mitte, G, rA, wr, axles, cl, rand, knick, zeilen, haut, glasig, haube, deckel, seite, front, heck, dach, saeule, xVorn, xHeck, kante, dachB, kant, breit, sedan, coupe, hinten, VY, HY };
}

/** Spalten der Haut: Weg t, dazu im Radlauf die Höhe seiner Kante (bogen). */
function spalten(K, S) {
  const { G, axles, rA, wr } = K;
  const liste = [{ t: 0 }];
  // von t0 (steht schon da) bis t1: so viele Spalten, dass keine um mehr als S.winkel dreht oder weiter als S.weit ist
  const fuelle = (t0, t1, schluss) => {
    const n = Math.max(2, Math.ceil((t1 - t0) / 0.012));
    const kosten = [0];
    let alt = G.bei(t0);
    for (let i = 1; i <= n; i++) {
      const c = G.bei(lerp(t0, t1, i / n));
      const w = (Math.acos(min(1, (c.nx * alt.nx + c.nu * alt.nu) / (hypot(c.nx, c.nu) * hypot(alt.nx, alt.nu)))) * 180) / PI;
      kosten.push(kosten[i - 1] + max(w / S.winkel, (t1 - t0) / n / S.weit));
      alt = c;
    }
    const zahl = max(1, Math.ceil(kosten[n] - 0.15));
    let i = 1;
    for (let k = 1; k < zahl; k++) {
      while (kosten[i] < (kosten[n] * k) / zahl) i++;
      liste.push({ t: lerp(t0, t1, i / n) });
    }
    liste.push({ t: t1, ...schluss });
  };
  let t = 0;
  // (K.schnitte: Wo längs eine Farbe aufhört, steht nah wie mittel eine Spalte, sonst verschöbe sich ihr Rand)
  const mitSchnitt = (t0, t1, schluss) => {
    let a = t0;
    for (const s of (K.schnitte ?? []).map((u) => G.seite(u))) {
      if (s <= a + 0.01 || s >= t1 - 0.01) continue;
      fuelle(a, s, {});
      a = s;
    }
    fuelle(a, t1, schluss);
  };
  // (ohne Radläufe: je eine Spalte dort, wo unten die Scheiben beginnen, baueDeckel)
  if (!S.bogen) {
    for (const u of K.stellen) {
      const t1 = G.seite(u);
      fuelle(t, t1, {});
      t = t1;
    }
  } else for (const a of axles) {
    const [t0, t1] = [G.seite(a - rA), G.seite(a + rA)];
    mitSchnitt(t, t0, { amBogen: true });
    for (let i = 0; i <= S.bogen; i++) {
      const w = (i / S.bogen) * PI;
      liste.push({ t: i === 0 ? t0 : i === S.bogen ? t1 : G.seite(a - rA * cos(w)), bogen: wr + rA * sin(w), a, w, amBogen: i === 0 || i === S.bogen });
    }
    liste.push({ t: t1, amBogen: true });
    t = t1;
  }
  if (S.bogen) mitSchnitt(t, G.lang, {});
  else fuelle(t, G.lang, {});
  for (const c of liste) {
    const r = K.zeilen(c.t);
    c.u = r.u;
    c.nx = r.nx;
    c.y = [...r.y];
    // (dort, wo der Radlauf anfängt und aufhört, stehen zwei Spalten: über ihm mit denselben Zeilen, sonst klafft eine
    // Fuge; nie eine unter der davor, sonst faltet sich das Blech)
    if (c.amBogen) c.y[3] = max(wr, c.y[2] + 0.02);
    if (c.bogen === undefined) continue;
    for (let k = 0; k <= (c.amBogen ? 2 : 3); k++) c.y[k] = c.bogen;
    if (!c.amBogen) {
      c.y[5] = max(c.y[5], c.bogen + 0.024);
      c.y[4] = min(max(c.y[4], lerp(c.bogen, c.y[5], 0.5)), lerp(c.bogen, c.y[5], 0.7));
      c.y[6] = max(c.y[6], lerp(c.y[5], c.y[8], 0.4));
      c.y[7] = max(c.y[7], lerp(c.y[5], c.y[8], 0.8));
    }
  }
  return liste;
}

/**
 * Die Haut mit Radhäusern und Unterboden. Liefert ihre Spalten samt der Oberkante (oben: Punkte der letzten Zeile).
 * farbe(k, u, nx): Spalte der Palette ab Zeile k. K.zeilenListe, K.knicke, K.innen: Zeilen, harte Kanten und Innenwand
 * der Radhäuser, wo sie anders sind als beim Pkw (models/sattelzug.js).
 */
export function baueHaut(n, K, stufe, farbe) {
  const S = K.leer && stufe === 1 ? GEPARKT : STUFEN[stufe];
  const { haut, half, wr, axles, cl, z } = K;
  K.bogen = S.bogen * (S.halb ? 2 : 1);
  K.auf.haut = new Grund();
  const Z = K.zeilenListe ?? S.zeilen;
  const knicke = K.knicke ?? KNICKE;
  const C = spalten(K, S);
  const ecke = (c, k, dir) => {
    const q = haut.f(c.t, c.y[k]);
    const m = haut.normale(c.t, c.y[k] + dir * 0.024);
    if (c.t === 0 || c.t === K.G.lang) m[0] = 0;
    return [...q, ...m];
  };
  // (S.halb) die Ecke auf der Kante des Radlaufs mitten in seinem Feld zwischen den Spalten A und B
  const bogenecke = (A, B) => {
    const w = (A.w + B.w) / 2;
    const [a, y] = [K.G.seite(A.a - K.rA * cos(w)), wr + K.rA * sin(w)];
    return { a, b: y, e: [...haut.f(a, y), ...haut.normale(a, y + 0.024)] };
  };
  const imBogen = (A, B) => S.halb && A.a !== undefined && A.a === B.a;
  for (let b = 0; b < Z.length - 1; b++) {
    const [k0, k1] = [Z[b], Z[b + 1]];
    const d0 = knicke.has(k0) || b === 0 ? 1 : 0;
    const d1 = knicke.has(k1) || b === Z.length - 2 ? -1 : 0;
    for (const c of C) c.e = [ecke(c, k0, c.bogen !== undefined && k0 <= 3 ? 1 : d0), ecke(c, k1, d1)];
    for (let i = 0; i < C.length - 1; i++) {
      const [A, B] = [C[i], C[i + 1]];
      if (B.t - A.t < 1e-6) continue;
      const teil = (k) => farbe(k, (A.u + B.u) / 2, (A.nx + B.nx) / 2);
      const [p, q, r, s] = [[A, 0, k0], [B, 0, k0], [B, 1, k1], [A, 1, k1]].map(([c, e, k]) => ({ a: c.t, b: c.y[k], e: c.e[e] }));
      if (imBogen(A, B) && k0 <= 3) {
        // das Feld über dem Bogen als Fächer um seine Ecke, an den Enden des Radlaufs von dessen Anfang an
        if (k0 < 3) continue;
        const m = bogenecke(A, B);
        const fuss = (c) => ({ a: c.t, b: c.y[2], e: ecke(c, 2, 1) });
        const rand = [fuss(A), p, s, r, q, fuss(B)];
        for (let j = 0; j < rand.length - 1; j++) {
          const [v, w] = [rand[j], rand[j + 1]];
          n.tri(m.e, v.e, w.e, teil(j === 0 || j === rand.length - 2 ? 2 : 3));
          K.auf.haut.stueck([m, v, w]);
        }
        continue;
      }
      n.quad(A.e[0], B.e[0], B.e[1], A.e[1], teil(k0));
      K.auf.haut.quad(p, q, r, s);
    }
  }
  // Unterboden: von der Unterkante der Haut zur Mitte, an den Radhäusern nur zwischen ihnen
  const xi = K.innen ?? half - 0.31;
  const unten = [0, -1, 0];
  const punkt = (c, k) => haut.f(c.t, c.y[k]);
  let vor = null;
  // (mittel und fern eine Platte: Dort reicht kein Radhaus bis unter den Wagen. Eben ist sie nur so weit, wie die
  // Unterkante waagerecht läuft; davor und dahinter steigt eine Lippe zu ihr auf, sonst sähe man von hinten darüber hinweg)
  if (stufe > 0) {
    const R = C.filter((c) => c.bogen === undefined).map((c) => punkt(c, 0));
    const tief = min(...R.map((q) => q[1]));
    const eben = R.map((q) => q[1] < tief + 0.006);
    const [i0, i1] = [eben.indexOf(true), eben.lastIndexOf(true)];
    const [vorn, hinten] = [i0, i1].map((i) => [0, tief, R[i][2]]);
    n.faecher(vorn, R.slice(0, i0 + 1), 'rad', 0, unten, false);
    n.faecher(vorn, [...R.slice(i0, i1 + 1), hinten], 'rad', 0, unten, false);
    n.faecher(hinten, R.slice(i1), 'rad', 0, unten, false);
  }
  for (const c of stufe > 0 ? [] : C) {
    if (c.bogen !== undefined) continue;
    const q = punkt(c, 0);
    if (vor) {
      const arch = axles.some((a) => vor.u < a && c.u > a);
      const [xa, xb] = arch ? [xi, xi] : [vor.q[0], q[0]];
      n.quad([xa, vor.q[1], vor.q[2]], [xb, q[1], q[2]], [0, q[1], q[2]], [0, vor.q[1], vor.q[2]], 'rad', unten);
    }
    vor = { u: c.u, q };
  }
  // Radhäuser: vom Rand des Radlaufs nach innen, innen eine Wand (mittel nur ein flacher Trichter hinter dem Rad)
  for (const a of S.bogen ? axles : []) {
    const B = C.filter((c) => c.a === a);
    const [w0, w1] = [C[C.indexOf(B[0]) - 1], C[C.indexOf(B[B.length - 1]) + 1]];
    // der Rand einmal herum: Wand hinunter bis zum Schweller, Bogen, Wand
    const rund = B.flatMap((c, i) => (i && S.halb ? [bogenecke(B[i - 1], c).e.slice(0, 3), punkt(c, 2)] : [punkt(c, 2)]));
    const R = [...[0, 2].map((k) => punkt(w0, k)), ...rund, ...[2, 0].map((k) => punkt(w1, k))];
    if (stufe > 0) {
      n.schatten(0.55, () => n.faecher([xi, wr, z(a)], R, 'rad', 0, [1, 0, 0]));
      continue;
    }
    const zur = (q, r) => [0, max(-1, wr - (q[1] + r[1]) / 2), z(a) - (q[2] + r[2]) / 2];
    n.schatten(0.55, () => {
      for (let i = 0; i < R.length - 1; i++) {
        const [q, r] = [R[i], R[i + 1]];
        // die umgelegte Kante des Blechs, zwei Zentimeter tief (unten in der Farbe des Schwellers, neben dem sie steht)
        const [q2, r2] = [q, r].map((v) => [v[0] - 0.014, v[1], v[2]]);
        const kante = K.p.verkleidung ? 'lippe' : 'lackTief';
        n.quad(q, r, r2, q2, i === 0 || i === R.length - 2 ? farbe(0, a, 1) : kante, zur(q, r));
        n.quad(q2, r2, [xi, r[1], r[2]], [xi, q[1], q[2]], 'rad', zur(q, r));
      }
      const I = R.map((q) => [xi, q[1], q[2]]);
      n.faecher([xi, wr, z(a)], [...I, [xi, cl, I[0][2]]], 'rad', 0, [1, 0, 0]);
    });
  }
  for (const c of C) c.oben = punkt(c, 8);
  return C;
}

/** Band zwischen zwei Linien A und B mit verschieden vielen Ecken: Dreiecke über die kürzere Diagonale, keine Ecke bleibt übrig. */
function naht(A, B) {
  const weit = (p, q) => hypot(...minus(p, q));
  const out = [];
  let [i, j] = [0, 0];
  while (i < A.length - 1 || j < B.length - 1) {
    const vor = j === B.length - 1 || (i < A.length - 1 && weit(A[i + 1], B[j]) <= weit(A[i], B[j + 1]));
    out.push([A[i], B[j], vor ? A[i + 1] : B[j + 1]]);
    if (vor) i++;
    else j++;
  }
  return out;
}

/**
 * Deckel (Haube, Kofferraum): kante sind die Punkte der Haut von der Mitte nach außen, seite die von dort an der Flanke
 * entlang bis unter die Scheibe; fl die gewölbte Fläche dazwischen. fuss (mittel und fern): die Unterkante der Scheibe
 * von der Mitte zur Ecke – dort hört der Deckel auf, Ecke an Ecke mit ihr. Liefe er darunter weiter, schiene auf 300 m
 * einmal der helle Lack, einmal der dunkle Rand der Scheibe durch (die Tiefe des Bilds trennt sie dort nicht mehr); läge
 * eine seiner Ecken zwischen zweien der Scheibe, blitzte dort hin und wieder ein Bildpunkt vom Himmel durch.
 * hin: wohin es von der Kante zur Scheibe geht, 1 nach hinten (Haube), -1 nach vorn (Kofferraum).
 */
function baueDeckel(n, hin, kante, seite, fl, mitte, grund, fuss = null) {
  const J = kante.length - 1;
  const eck = kante[J];
  const ecke = fuss?.[fuss.length - 1];
  // Reihen gibt es bis zur Ecke der Scheibe. Was an der Flanke neben ihr liegt, gehört zum Rand, an den der Deckel stößt:
  // Eine Reihe von dort zur Mitte liefe um die Ecke herum zurück, das Blech läge doppelt und klaffte vier Millimeter.
  // (Fern liegt hinten oft schon der erste Punkt der Flanke dort: Dann reicht der Deckel von der Kante bis an den Fuß)
  const neben = fuss ? seite.findIndex((s, i) => i > 0 && hin * (s[2] - ecke[2]) > -0.005) : -1;
  const reihen = neben < 0 ? seite : seite.slice(0, neben);
  const daneben = neben < 0 ? [] : seite.slice(neben);
  const I = fuss ? reihen.length : reihen.length - 1;
  const amFuss = (x) => {
    const k = min(fuss.length - 2, max(0, fuss.findIndex((q) => q[0] > x) - 1));
    const [a, b] = [fuss[k], fuss[k + 1]];
    return a.map((q, i) => lerp(q, b[i], (x - a[0]) / (b[0] - a[0])));
  };
  // Mit Fuß teilt jede Reihe den Weg von der Kante bis zu ihm im selben Verhältnis wie an der Flanke, keine reicht über
  // ihn hinaus
  const weg = fuss ? hin * (ecke[2] - eck[2]) : 0;
  const anteil = (s, i) => (weg > 0.05 ? min(0.96, (hin * (s[2] - eck[2])) / weg) : i / I);
  const P = (fuss ? [...reihen, daneben[0] ?? ecke] : reihen).map((s, i) => kante.map((k, j) => {
    if (i === 0) return k;
    if (j === J) return s;
    const x = (k[0] / eck[0]) * s[0];
    if (!fuss) return fl.f(x, s[2] + (k[2] - eck[2]) * (1 - i / I) + mitte);
    const f = amFuss(x);
    return i === I ? f : fl.f(x, lerp(k[2], f[2], anteil(s, i)) + mitte);
  }));
  const N = mitNormalen(P, [0, 1, 0]);
  // (mit Fuß liegen die Reihen zu verschieden dicht, um die Normalen aus den Nachbarn zu rechnen: Sie kommen aus der Fläche)
  const mitFl = (q) => [...q.slice(0, 3), ...fl.normale(q[0], q[2] + mitte)];
  if (fuss) for (let i = 1; i < I; i++) for (let j = 0; j < J; j++) N[i][j] = mitFl(N[i][j]);
  const ort = (e) => ({ a: e[0], b: e[2] + mitte, e });
  const G = fuss ? N.slice(0, I) : N;
  n.gitter(G, 'lack');
  grund.gitter(G.map((r) => r.map(ort)));
  if (!fuss) return;
  for (const D of naht(N[I - 1], [...fuss, ...daneben].map(mitFl))) {
    n.tri(...D, 'lack');
    grund.stueck(D.map(ort));
  }
}

/** Füllt die Heckscheibe die ganze Schräge zwischen Dach und Kofferraum aus? (Beim Sportwagen liegt sie nur oben darin.) */
const randImBlech = (p) => p.rear !== 'box' && !p.heckscheibe;

/** Spalten der Front- und Heckscheibe je Form: Anteile der halben Breite. */
const QUER = [[0, 0.36, 0.7, 1], [0, 0.6, 1], [0, 1]];

/** Unterkante dieser Scheiben je Form (Anteil ihrer Länge; mittel dort, wo nah ihr schwarzer Rand anfängt). */
const FUSS = [-1, 0.02, 0];

/** Kabine (ohne die Scheiben) und Dach. farbe: Spalte der Säulen und des Dachs. */
function baueKabine(n, K, stufe, farbe = 'lack', dachFarbe = farbe) {
  const { p, seite, front, heck, saeule, xVorn, xHeck, kante, dach, dachB, rand, kant, mitte } = K;
  const V = [[-0.07, 0, 0.34, 0.68, 1], [-0.02, 0.5, 1], [-0.07, 1]][stufe];
  const X = QUER[stufe];
  const Q = [[0, 0.22, 0.48, 0.75, 1], [0, 0.3, 0.7, 1], [0, 0.4, 1]][stufe];
  const yBei = (u, v) => lerp(rand(u), kante(u), v);
  const saeuleMitte = stufe === 0;
  // Beginnt die Rundung des Hecks schon unter dem Seitenfenster, steht am Fuß der Kabine die vorletzte Spalte darin (oben
  // bleibt sie, wo sie ist): Mit einer geraden Unterkante von der Tür bis zur hinteren Säule klaffte dort ein Schlitz, am
  // Stadtwagen zwei Zentimeter breit, und schräg von oben sah man hindurch. (Beim Sportwagen sind es nur die letzten zehn
  // Zentimeter, dafür hebt sich davor der Kotflügel)
  const [a0, c0] = [saeule.a(0), saeule.c(0)];
  const rundung = p.L - p.ende.tief;
  const vorletzte = Q.length - 2;
  const amFuss = stufe < 2 && c0 - rundung > 0.12 ? max(Q[vorletzte], (lerp(rundung, c0, 0.3) - a0) / (c0 - a0)) : Q[vorletzte];
  const spalte = (v) => {
    const S = Q.map((q, i) => {
      const u = lerp(saeule.a(v), saeule.c(v), i === vorletzte ? lerp(amFuss, q, max(0, v)) : q);
      return seite.ecke(u, yBei(u, v));
    });
    // (die Scheiben reichen ein Stück unter Haube und Kofferraum; mittel und fern stoßen beide aneinander, baueDeckel,
    // nur die Rückwand eines Kastenwagens steht auch dort ein wenig vor der Kante: ihr Blech hat dieselbe Farbe)
    const g = max(FUSS[stufe], v);
    const h = stufe > 0 && p.rear === 'box' ? max(-0.02, v) : g;
    const F = X.map((x) => front.ecke(x * xVorn(g), g));
    const R = [...X].reverse().map((x) => heck.ecke(x * xHeck(h), h));
    for (const e of [F[0], R[R.length - 1]]) e[3] = 0;
    // Säulen: ein Streifen (nah zwei) von der Scheibe zur Seite, dessen Normalen von der einen zur anderen drehen
    const zwischen = (a, b) => {
      const m = norm([a[3] + b[3], a[4] + b[4], a[5] + b[5]]);
      const w = 0.16 * hypot(...minus(b, a));
      return [0, 1, 2].map((i) => (a[i] + b[i]) / 2 + m[i] * w).concat(m);
    };
    // (Koordinaten für die Auflagen: vorn und hinten quer und die Scheibe hinauf, an der Seite längs und in der Höhe)
    reihen.push({
      front: F.map((e) => ({ a: e[0], b: g * langV, e })), heck: R.map((e) => ({ a: e[0], b: h * langH, e })), seite: S.map((e) => ({ a: e[2] + mitte, b: e[1], e })),
    });
    return [...F, ...(saeuleMitte ? [zwischen(F[F.length - 1], S[0])] : []), ...S, ...(saeuleMitte ? [zwischen(S[S.length - 1], R[0])] : []), ...R];
  };
  const reihen = [];
  const langV = (K.langV = hypot(p.ws - p.hood, kante(p.ws) - rand(p.hood)));
  const langH = (K.langH = hypot(p.ce - p.re, kante(p.re) - rand(p.ce)));
  const P = V.map(spalte);
  for (const k of ['front', 'heck', 'seite']) (K.auf[k] = new Grund()).gitter(reihen.map((r) => r[k]));
  // (mittel und fern ist der schwarze Rand der Front- und Heckscheibe das Blech darunter, baueScheiben)
  const ende = randImBlech(p) ? P[0].length - X.length : Infinity;
  n.gitter(P, (i, j) => (stufe > 0 && (j < X.length - 1 || j >= ende) ? 'rahmen' : farbe));
  // Dach: Gitter innerhalb der Kante, ringsum die gerundete Kante
  const m = P[P.length - 1];
  const I = Q.length - 1;
  const J = X.length - 1;
  const [uV, uH] = [(x) => front.f(x * xVorn(1), 1)[2] + mitte, (x) => heck.f(x * xHeck(1), 1)[2] + mitte];
  const D = Q.map((q, i) => X.map((x) => {
    const u0 = uV(x) + kant * 1.1;
    const u1 = uH(x) - kant * 1.1;
    const u = lerp(lerp(u0, u1, q), lerp(saeule.a(1), saeule.c(1), q), i > 0 && i < I ? x * x : 0);
    return dach.f(x * (dachB(u) - 0.05), u);
  }));
  const DN = mitNormalen(D, [0, 1, 0]);
  n.gitter(DN, dachFarbe);
  (K.auf.dach = new Grund()).gitter(DN.map((r) => r.map((e) => ({ a: e[0], b: e[2] + mitte, e }))));
  // die Kante: außen die Ecken der Scheiben (Normale halb nach oben), innen der Rand des Gitters
  const innen = [...DN[0], ...(saeuleMitte ? [DN[0][J]] : []), ...DN.map((r) => r[J]), ...(saeuleMitte ? [DN[I][J]] : []), ...[...DN[I]].reverse()];
  const aussen = m.map((q, i) => {
    const g = innen[i];
    return [q[0], q[1], q[2], ...norm([q[3] + g[3] * 1.2, q[4] + g[4] * 1.2, q[5] + g[5] * 1.2])];
  });
  for (let i = 0; i < aussen.length - 1; i++) n.quad(aussen[i], aussen[i + 1], innen[i + 1], innen[i], dachFarbe);
}

/** Fensterband an der Seite: schwarzer Rahmen, darin die Scheiben zwischen den Stegen. */
function baueSeitenscheiben(n, K, stufe) {
  const { saeule, rand, kante, p, auf } = K;
  const F = p.fenster;
  const rund = stufe === 0 ? 3 : 0;
  // Linie des vorderen und des hinteren Endes: u je Höhe (t von 0 unten bis 1 oben)
  const vorn = (t) => saeule.a(lerp(0.03, 0.97, t)) + 0.035;
  const ende = (t) => lerp(F.ende[0], F.ende[1], t);
  // Feld zwischen den Linien uA und uB, um e eingezogen, oben und unten in m Stücken der Gürtellinie und dem Dach nach
  const feld = (uA, uB, e, r, m) => {
    const unten = [uA(0) + e * 1.7, uB(0) - e];
    const oben = [uA(1) + e, uB(1) - e];
    const reihe = ([a, b], y, s) => Array.from({ length: m + 1 }, (_, i) => {
      const u = lerp(a, b, i / m);
      return [u, y(u) + s * e];
    });
    const U = reihe(unten, (u) => rand(u) + 0.022, 1);
    const O = reihe(oben, (u) => kante(u) - 0.01, -1).reverse();
    const ecken = [U[0], U[m], O[0], O[m]];
    const R = rundeck(ecken, r, rund);
    if (!rund) return [...U, ...O];
    // (die Punkte der Bögen, dazwischen die der geraden Stücke)
    const k = rund + 1;
    return [...R.slice(0, k), ...U.slice(1, m), ...R.slice(k, 2 * k), ...R.slice(2 * k, 3 * k), ...O.slice(1, m), ...R.slice(3 * k)];
  };
  const m = stufe === 0 ? 4 : stufe === 1 ? 2 : 1;
  if (stufe < 2) auf.seite.auflegen(n, feld(vorn, ende, 0, 0.06, m), 'rahmen', { ueber: 0.003, lage: 1 });
  if (F.zier && stufe === 0) {
    const us = Array.from({ length: 5 }, (_, i) => lerp(vorn(0) + 0.02, ende(0) - 0.02, i / 4));
    auf.seite.alle(n, band(us.map((u) => [u, rand(u) + 0.021]), 0.013), F.zier, { ueber: 0.006, lage: 3 });
  }
  const stege = stufe === 2 ? [] : [...(F.b ? [[F.b, 0.045]] : []), ...(F.teilung ? [[F.teilung, 0.022]] : [])];
  let von = vorn;
  for (const [u, halb] of [...stege, [null, 0]]) {
    const bis = u === null ? ende : () => u - halb;
    // (fern fehlt der Rahmen darunter: eine Lage weniger, dann scheint die Scheibe nicht durch Spiegel oder Aufbau)
    auf.seite.auflegen(n, feld(von, bis, 0.015, 0.045, max(1, m - 1)), 'glas', { ueber: 0.005, lage: stufe === 2 ? 1 : 2 });
    if (u !== null) von = () => u + halb;
  }
}

/** Front- und Heckscheibe: schwarzer Rand, darin das Glas. */
function baueScheiben(n, K, stufe) {
  const { xVorn, xHeck, p, auf, langV, langH } = K;
  const rund = stufe === 0 ? 3 : 0;
  // (die rechte Hälfte; spiegeln baut die linke dazu)
  const scheibe = (grund, xB, [v0, v1], lang, mitRand = stufe === 0) => {
    const teil = (e, r, spalte, ueber, lage) => {
      const [a, b] = [v0 * lang + e, v1 * lang - e];
      const w = (y) => xB(y / lang) - 0.012 - e;
      const R = rundeck([[-w(a), a], [w(a), a], [w(b), b], [-w(b), b]], r, rund);
      grund.auflegen(n, R, spalte, { ueber, lage });
    };
    if (mitRand) teil(0, 0.06, 'rahmen', 0.003, 1);
    teil(0.022, 0.055, 'glas', 0.005, 2);
  };
  scheibe(auf.front, xVorn, [0.02, 0.985], langV);
  if (p.rear !== 'box') scheibe(auf.heck, xHeck, p.heckscheibe ?? [0.03, 0.97], langH, stufe === 0 || (stufe === 1 && !randImBlech(p)));
}

/**
 * Der ganze Pkw in einer Form (stufe 0 nah, 1 mittel, 2 fern): Netz, Mitte im Ursprung, Bug bei −z. polizei: blaues Band
 * über die Flanken, darüber der Neonstreifen. geparkt: ohne Leute, die mittlere Form mit mehr Einzelheiten (die Wagen am
 * Straßenrand sieht man aus der Nähe, und es sind viele). Liefert { K (die Flächen, für alles, was noch darauf sitzt), geo,
 * tafel (Ort der Kennzeichen), blinker [links, rechts] }.
 */
export function pkwBau(typ, stufe, { polizei = false, geparkt = false } = {}) {
  // (Wohnmobil: Die Karosserie ist nur Fahrerhaus und Fahrgestell, der Aufbau kommt aus kastenwagen.js)
  const p = typ.kabine ? { ...typ, ...typ.kabine, gesamt: typ.L } : typ;
  const K = karosse(p);
  const n = new Netz();
  // (Feinheiten des Gesichts und wie rund ihre Ecken sind: models/gesicht.js)
  const feiner = geparkt && stufe === 1;
  K.stufe = stufe;
  K.fein = stufe === 0 || feiner;
  K.rund = stufe === 0 ? 3 : feiner ? 1 : 0;
  K.leer = geparkt;
  if (polizei) K.fuge = 'rahmen'; // (auf Blau wäre der dunkle Lack der Fugen heller als das Band)
  // (unten: dunkler Kunststoff bis an die Türen, sonst nur die Kante des Schwellers)
  const dunkelBis = p.unten ? 3 : 2;
  const { hood, ce } = p;
  K.stellen = [hood + 0.2, ce - 0.16];
  // (eine Zeile liegt immer dort, wo der dunkle Kunststoff aufhört: am Unterteil des SUV, am Stoßfänger der Kastenwagen)
  if (p.stoss && stufe > 0) K.zeilenListe = stufe === 1 ? [0, 2, 3, p.stoss, 5, 8] : [0, 2, p.stoss, 8];
  else if (p.unten && stufe === 2) K.zeilenListe = [0, 3, 5, 8];
  else if (polizei && stufe === 1) K.zeilenListe = [0, 2, 3, 5, 6, 8];
  // (längs von u0 bis u1: die Bänder der Polizei; außerhalb davon, um die Ecken, der Stoßfänger der Kastenwagen)
  const [u0, u1] = polizei ? [0.35, p.L - 0.26] : [0.21, p.L - 0.09];
  if (polizei || p.stoss) K.schnitte = [u0, u1];
  const C = baueHaut(n, K, stufe, (k, u, nx) => {
    const seitlich = stufe === 2 ? nx > 0.8 : u > u0 && u < u1;
    if (k < dunkelBis || (p.stoss && !seitlich && k < p.stoss)) return 'lippe';
    if (polizei && seitlich) return k === 3 || k === 4 ? 'polizeiBlau' : k === 5 ? 'polizeiGelb' : 'lack';
    return 'lack';
  });
  // Deckel: die Haut vorn bis zur Ecke, dann die Flanke bis unter die Frontscheibe; hinten ebenso
  const eckV = C.findIndex((c) => c.nx > 0.74);
  const eckH = C.length - 1 - [...C].reverse().findIndex((c) => c.nx > 0.74);
  const bisV = C.findIndex((c) => c.u >= hood + 0.19);
  const abH = C.length - 1 - [...C].reverse().findIndex((c) => c.u <= ce - 0.15);
  const ohneDoppel = (liste) => liste.filter((c, i) => !i || c.t - liste[i - 1].t > 1e-6).map((c) => c.oben);
  const fuss = (fl, x, v = FUSS[stufe]) => (stufe > 0 ? QUER[stufe].map((k) => fl.f(k * x(v), v)) : null);
  baueDeckel(n, 1, ohneDoppel(C.slice(0, eckV + 1)), ohneDoppel(C.slice(eckV, bisV + 1)), K.haube, K.mitte, (K.auf.haube = new Grund()), fuss(K.front, K.xVorn));
  baueDeckel(n, -1, ohneDoppel(C.slice(eckH)).reverse(), ohneDoppel(C.slice(abH, eckH + 1)).reverse(), K.deckel, K.mitte, (K.auf.deckel = new Grund()), fuss(K.heck, K.xHeck, p.rear === 'box' ? 0 : FUSS[stufe]));
  baueKabine(n, K, stufe, 'lack', p.dachFarbe ?? 'lack');
  n.klein(() => {
    baueSeitenscheiben(n, K, stufe);
    baueScheiben(n, K, stufe);
  });
  if (p.rear === 'box') aufbau(n, K, stufe);
  einzelheiten(n, K, stufe);
  if (polizei) balkenSockel(n, K, stufe);
  for (const a of p.axles) rad(n, { x: p.half + (stufe === 2 ? 0.026 : -0.02), r: p.wr, z: K.z(a), stufe, felge: p.felge, geparkt, bogen: K.rA + (p.verkleidung ?? 0) * 0.6 });
  const tafel = tafelOrt(K, p.gesicht ?? {});
  if (stufe === 2 || geparkt) tafeln(n, tafel, feiner);
  n.spiegeln();
  const geo = n.fertig(bodenSchatten(K));
  return { K, geo, tafel, blinker: geparkt ? null : [blinker(K, -1, stufe), blinker(K, 1, stufe)] };
}

/** Nähe zum Boden: Unter dem Knick wird es zum Schweller hin dunkler, in den Radläufen verschwindet der Reifen im Schatten. */
const bodenSchatten = (K) => (x, y, z, nx, ny, nz, teil) => {
  if (teil === 'licht' || teil === 'linse' || teil === 'tagfahr') return 0;
  const { cl, wr } = K;
  if (teil === 'reifen' || teil === 'felge' || teil === 'felgeTief') return 0.35 * max(0, min(1, (y - wr) / (wr * 0.9)));
  const t = max(0, min(1, (0.46 - y) / (0.46 - cl)));
  return min(0.55, 0.42 * t * t + (ny < -0.3 ? 0.25 : 0));
};
