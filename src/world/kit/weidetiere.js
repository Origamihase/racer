// Tiere auf den Weiden der Gegenden (24.12.2026, der Besitzer: „Bring bitte wirklich viel Abwechslung in das Spiel, damit es
// nicht langweilig wird.“, zu den Tieren der Orte: „Der Plüsch gefällt mir richtig gut!“): Kühe, Schafe, Pferde, Ziegen und
// Gänse, genäht wie das Reh am Waldrand (tiere.js), in echten Metern, Blick nach +z. Bis dahin waren die Wiesen leer. Welche
// Tiere wo weiden, sagt xxl/weide.js.
//
// Eine Herde (HERDEN) ist eine kleine Gruppe, etwa drei Kühe: Eine steht, eine frisst, eine liegt, jede mit eigenen Flecken.
// Sie steht als eine Instanz da, so kosten zwölf Kühe vier Instanzen eines Netzes. Dieselbe Tiere gibt es in drei Formen wie die
// Bäume (shapes.js formen): ganz genäht, ab 120 m aus wenigen Flächen, ab 300 m nur noch der Umriss.
//
// Seit dem 29.12.2026 sind sie knuffiger (der Besitzer: „Bei den Figuren soll der knuffige Plüschstil optimiert werden.“, gemeint
// waren „Eher Passanten und andere Tiere“), nach dem Muster der Katzen im Katzencafé: großer runder Kopf, große tief sitzende
// Knopfaugen mit zwei Lichtern, rosige Backen, ein gesticktes Lächeln, runde Ohren, kurze dicke Beine. Damit das nicht mehr
// kostet, gibt es dafür eine vierte Form ganz nah (bis 40 m, wie bei den Laubbäumen: shapes.js formen, userData.fein; im Code
// N.fein): Nur sie hat die runden Flächen und das Gesicht, die Form danach ist so sparsam wie vorher.
import { amStueck, inHuelle, mulberry32, ohneWurf } from '../../util.js';
import { FACH } from './figur.js';
import { PAL } from './palette.js';
import { formen } from './shapes.js';
import { auf, auge, backe, blatt, filz, laecheln, naeheRaten, norm, plus, rundblatt, rundum, tierGeometrie, weich, wulst } from './tiere.js';

const F = FACH;
const TAU = Math.PI * 2;
const D = Math.PI / 180;

/** Ecken rundum je Form; mit weniger Ecken wird ein Leib schmaler, deshalb ist er dann um so viel dicker (DICK). */
const FEIN = rundum(0, 20, 40, 60, 80, 100, 120, 140, 160, 180);
const FEIN_KLEIN = rundum(0, 24, 48, 72, 96, 120, 150, 180); // Schafe und Ziegen, im Bild halb so groß wie eine Kuh
const RUND = [rundum(0, 30, 60, 90, 120, 150, 180), rundum(0, 60, 120, 180), rundum(45, 135)];
const RUND_KLEIN = rundum(0, 40, 80, 120, 150, 180);
const KOPF = [rundum(0, 32, 76, 124, 180), rundum(0, 72, 144), rundum(45, 135)];
const BEIN = [rundum(0, 72, 144), rundum(45, 135), rundum(0, 120)];
const BEIN_FEIN = rundum(0, 45, 90, 135, 180);
const DICK = [1, 1.07, 1.18];
const BAUCH = 120 * D;
/** Aus n Reihen je Form: alle (ganz nah dazwischen je eine, siehe leib), jede zweite, drei. */
const REIHEN = [(n) => Array.from({ length: n }, (_, i) => i), (n) => [0.6, ...Array.from({ length: Math.ceil(n / 2) - 1 }, (_, i) => 2 * i + 2), n - 1], (n) => [0.8, (n - 1) * 0.55, n - 1]];
/** Zwischenwert der Reihen R an der Stelle o (auch zwischen zwei Reihen). */
const an = (R, o) => {
  const i = Math.min(R.length - 2, Math.floor(o));
  return R[i].map((v, k) => v + (R[i + 1][k] - v) * (o - i));
};
/** … rund zwischen den Reihen, für die Form ganz nah: Ein Stofftier hat keine Knicke. */
const rundAn = (R, o) => {
  const i = Math.min(R.length - 2, Math.floor(o));
  const t = o - i;
  if (!t) return R[i];
  const [a, b, c, d] = [R[Math.max(0, i - 1)], R[i], R[i + 1], R[Math.min(R.length - 1, i + 2)]];
  return b.map((v, k) => v + (t / 2) * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k]))));
};
/** Winkel der Feldmitte j, links negativ, 0 ist der Rücken (rad). */
const seite = (winkel, j) => {
  const a = (winkel[j] + (j + 1 < winkel.length ? winkel[j + 1] : winkel[0] + TAU)) / 2;
  return a - TAU * Math.round(a / TAU);
};

/** Dreht und verschiebt alles ab der Ecke von (den Kopf): nick nach unten, dann dreh zur Seite, dann nach ort. */
function setze(N, von, ort, nick, dreh, s = 1) {
  const [cn, sn, cd, sd] = [Math.cos(nick), Math.sin(nick), Math.cos(dreh), Math.sin(dreh)];
  for (const [A, m, o] of [[N.p, s, ort], [N.n, 1, [0, 0, 0]]]) {
    for (let e = von * 3; e < A.length; e += 3) {
      const [x, y, z] = [A[e], A[e + 1], A[e + 2]];
      const v = y * sn + z * cn;
      A[e] = o[0] + m * (x * cd + v * sd);
      A[e + 1] = o[1] + m * (y * cn - z * sn);
      A[e + 2] = o[2] + m * (v * cd - x * sd);
    }
  }
}

/**
 * Ein Leib längs der Reihen R = [[x, y, z, breit, hoch], …] in der Form stufe. fach(o, a, ecken): Farbe bei Reihe o und Winkel a,
 * ecken() dieselben zwei Zahlen für die vier Ecken des Felds reihum (für Flecken, siehe gescheckt).
 */
function leib(N, stufe, R, winkel, fach, o = {}) {
  const teile = N.fein ? 2 : 1;
  const fleck = N.fein && o.fleck;
  const W = N.fein ? Array.from({ length: (R.length - 1) * teile + 1 }, (_, i) => i / teile) : REIHEN[stufe](R.length);
  const k = DICK[stufe];
  const reihen = W.map((w) => (N.fein ? rundAn : an)(R, w)).map(([x, y, z, b, h]) => [x, y, z, b * k, h * k]);
  const naht = stufe === 0 && o.naht;
  const m = winkel.length;
  const merk = new Map(); // (jede Ecke wird vielfach gefragt, vom Netz und von der Farbe jedes Felds)
  const wackel = stufe || fleck || !o.wackel ? undefined : (i, j) => {
    const nr = i * m + j;
    if (!merk.has(nr)) merk.set(nr, o.wackel(W[i], j, teile));
    return merk.get(nr);
  };
  const ecke = (i, j) => {
    const [da, l] = wackel ? wackel(i, j % m) : [0, 0];
    return [W[i] + l / JE_REIHE, winkel[j % m] + (j >= m ? TAU : 0) + da];
  };
  return wulst(N, reihen, winkel, (i, w, j) => fach((W[i] + W[i + 1]) / 2, seite(winkel, j), () => [ecke(i, j), ecke(i, j + 1), ecke(i + 1, j + 1), ecke(i + 1, j)]), {
    anfang: o.anfang, ende: o.ende, wackel, ...(naht ? { laengs: BAUCH, ab: teile } : {}),
    ...(fleck ? { fleck: { wert: (i, j) => fleck.wert(W[i], winkel[j]), farben: fleck.farben } } : {}),
  });
}

/**
 * Ein Weidetier in der Form stufe (0 ganz nah). A beschreibt die Art: rumpf und hals (Reihen je Haltung), schaedel (Reihen des
 * Kopfs, sein Ansatz im Ursprung), kopf (wo er je Haltung sitzt), bein (Reihen von oben nach unten), beine (wo sie ansetzen),
 * mund (Mitte, um die er läuft, und wie tief), klein: im Bild so klein, dass weniger Ecken genügen, kurz: so viel kürzer sind die Beine als in echt (29.12.2026, „knuffiger Plüschstil“).
 * dazu(N, stufe, haltung, f) näht an, was nur diese Art hat, amKopf dasselbe am Kopf, bevor er seinen Platz bekommt. f sagt je
 * Körperteil die Farbe: f.rumpf(o, a), f.kopf(o, a), f.bein(o, vorn, sx). Ein Generator: Nach dem Kopf und nach dem Rumpf darf das Bild weiterlaufen.
 */
function* vierbeiner(N, stufe, A, haltung, f, { dreh = 0, schritt = 0 } = {}) {
  const fein = N.fein && (A.klein ? FEIN_KLEIN : FEIN);
  // Kopf
  leib(N, stufe, A.schaedel.map((r) => [0, ...r]), fein || KOPF[stufe], f.kopf, { anfang: 0.03, ende: A.schnauze });
  const mitte = [0, A.auge[1], A.auge[2]];
  for (const sx of [-1, 1]) {
    const { ort, steht, schaut, breit, lang } = A.ohr;
    const o = [sx * ort[0], ort[1], ort[2]];
    const s = norm([sx * steht[0], steht[1], steht[2]]);
    const v = norm([sx * schaut[0], schaut[1], schaut[2]]);
    if (stufe === 0 && !N.fein) {
      auge(N, mitte, [sx, 0.06, A.auge[3]], A.auge[0], { n: 6 });
      filz(N, o, v, s, [[0, 0], [0.48 * breit, 0.36 * lang], [0.3 * breit, 0.84 * lang], [-0.3 * breit, 0.84 * lang], [-0.48 * breit, 0.36 * lang]], 0.024, f.ohr, { hinten: f.ohr });
      if (!A.klein) filz(N, plus(plus(o, s, 0.13 * lang), v, 0.016), v, s, [[0, 0], [0.3 * breit, 0.3 * lang], [0, 0.72 * lang], [-0.3 * breit, 0.3 * lang]], 0.012, F.haut);
    } else if (stufe === 0) {
      auge(N, mitte, [sx, 0.06, A.auge[3]], A.auge[0], { n: 12 });
      backe(N, mitte, [sx * 1.15, -0.5, A.auge[3] * 0.92], [A.auge[0] * 0.72, A.auge[0] * 0.54], 8);
      filz(N, o, v, s, rundblatt(breit, lang), 0.024, f.ohr, { hinten: f.ohr });
      filz(N, plus(plus(o, s, 0.13 * lang), v, 0.016), v, s, blatt(0.62 * breit, 0.72 * lang), 0.012, F.haut);
    } else if (stufe === 1) filz(N, o, v, s, [[-0.4 * breit, 0.3 * lang], [0, lang], [0.4 * breit, 0.3 * lang], [0, -0.1 * lang]], 0, f.ohr, { hinten: f.ohr });
  }
  if (N.fein) laecheln(N, A.mund.slice(0, 3), 0.62, A.mund[3], 0.26, A.auge[0] * 0.12, 4);
  A.amKopf?.(N, stufe, haltung, f);
  setze(N, 0, [0, ...A.kopf[haltung].slice(0, 2)], A.kopf[haltung][2], dreh);
  yield;
  // Rumpf und Hals sind ein Stück, der Bauch ist angenäht
  leib(N, stufe, [...A.rumpf[haltung], ...A.hals[haltung]].map((r) => [0, ...r]), fein || (A.klein && !stufe ? RUND_KLEIN : RUND[stufe]), f.rumpf, { anfang: 0.05, ende: 0.02, naht: true, wackel: f.wackel, fleck: f.fleck });
  yield;
  if (haltung !== 'liegt') {
    const reihen = N.fein ? weich(A.bein, 2) : stufe === 0 ? A.bein : stufe === 1 ? [A.bein[0], A.bein[Math.ceil(A.bein.length / 2)], A.bein.at(-1)] : [A.bein[0], A.bein.at(-1)];
    const o = N.fein ? (i) => i / 2 : stufe === 0 ? (i) => i : (i) => (i * (A.bein.length - 1)) / (reihen.length - 1);
    for (const sx of [-1, 1]) {
      for (const vorn of [1, 0]) {
        const [x, z] = A.beine[vorn];
        // (einen Schritt vor dem anderen, sonst steht es da wie ein Tisch)
        const oben = reihen[0][0];
        const t = schritt * oben * (vorn ? sx : -sx * 0.7);
        const k = DICK[stufe] * (vorn ? 1 : 1.08);
        const R = reihen.map(([y, dz, b, h]) => [sx * x * (0.9 + 0.1 * Math.min(1, (oben - y) / 0.3)), y, z + (vorn ? dz : -dz * 1.6) + t * (1 - y / oben), b * k, h * k * (vorn ? 1 : 1 + 0.25 * (y / oben))]);
        wulst(N, R, N.fein ? BEIN_FEIN : BEIN[A.klein || f.jung ? Math.max(1, stufe) : stufe], (i) => f.bein(o(i + 0.5), vorn, sx), stufe === 0 ? { ring: [reihen.length - (N.fein ? 3 : 2)] } : {});
      }
    }
  }
  A.dazu(N, stufe, haltung, f);
  if (haltung === 'liegt') return;
  // Kurze, dicke Beine: Alles rückt um A.kurz (m) nach unten, die Beine werden um so viel kürzer
  const [hoch, tiefer] = [A.bein[0][0], A.kurz];
  for (let e = 1; e < N.p.length; e += 3) N.p[e] -= tiefer * Math.min(1, Math.max(0, N.p[e] / hoch));
}

// --- Rinder -----------------------------------------------------------------------------------------------------------------
const RUMPF_RIND = [[1.28, -1.17, 0.19, 0.2], [1.22, -1.05, 0.41, 0.39], [1.14, -0.72, 0.56, 0.52], [1.09, -0.3, 0.63, 0.58], [1.09, 0.1, 0.615, 0.57], [1.15, 0.45, 0.52, 0.52]];
const LIEGT_RIND = [[0.66, -1.12, 0.17, 0.19], [0.6, -1.02, 0.4, 0.36], [0.53, -0.7, 0.56, 0.48], [0.49, -0.28, 0.63, 0.485], [0.49, 0.12, 0.61, 0.485], [0.55, 0.46, 0.5, 0.47]];
const RIND = {
  rumpf: { steht: RUMPF_RIND, frisst: RUMPF_RIND, liegt: LIEGT_RIND },
  hals: {
    steht: [[1.26, 0.74, 0.37, 0.44], [1.41, 0.98, 0.29, 0.34], [1.56, 1.14, 0.24, 0.27]],
    frisst: [[1.02, 0.78, 0.37, 0.43], [0.84, 1.03, 0.29, 0.33], [0.68, 1.18, 0.24, 0.27]],
    liegt: [[0.7, 0.74, 0.38, 0.43], [0.88, 0.97, 0.29, 0.34], [1.04, 1.11, 0.24, 0.27]],
  },
  kopf: { steht: [1.62, 1.2, 0.22], frisst: [0.62, 1.29, 0.98], liegt: [1.1, 1.17, 0.16] },
  schaedel: [[0.04, -0.14, 0.17, 0.17], [0.055, -0.03, 0.29, 0.265], [0.04, 0.12, 0.325, 0.29], [-0.01, 0.28, 0.28, 0.245], [-0.06, 0.41, 0.24, 0.2], [-0.085, 0.52, 0.255, 0.195], [-0.095, 0.61, 0.2, 0.15]],
  schnauze: 0.05,
  mund: [0, -0.1, 0.5, -0.5],
  kurz: 0.15,
  auge: [0.082, 0.04, 0.12, 1.1], // Radius, Mitte dahinter (y, z), so weit schaut es nach vorn
  ohr: { ort: [0.25, 0.14, -0.01], steht: [1, -0.12, -0.12], schaut: [0.12, 0.35, 1], breit: 0.21, lang: 0.31 },
  bein: [[0.98, 0, 0.17, 0.19], [0.72, 0, 0.165, 0.18], [0.42, 0.02, 0.135, 0.145], [0.15, 0, 0.13, 0.14], [0, 0.015, 0.145, 0.16]],
  beine: { 1: [0.29, 0.42], 0: [0.31, -0.8] },
};

/**
 * Flecken: ein Feld über dem Rumpf (Reihe o, Winkel a), größer als null im Fleck. n rundliche Stellen mit dem Radius r (m), die
 * ineinanderlaufen, wo sie sich nahe kommen; der Bauch bleibt hell.
 */
const [JE_REIHE, JE_RAD] = [0.34, 0.52]; // Meter
function flecken(seed, n, r) {
  const rnd = mulberry32(seed);
  const P = Array.from({ length: n }, (_, i) => [(8.4 * (i + 0.15 + 0.7 * rnd())) / n - 0.2, (i % 2 ? 1 : -1) * (0.4 + 1.55 * rnd()), r * (0.7 + 0.6 * rnd())]);
  return (o, a) => {
    const w = a - TAU * Math.round(a / TAU);
    let v = -0.5;
    for (const [po, pa, pr] of P) v += Math.exp((-Math.LN2 * (((o - po) * JE_REIHE) ** 2 + ((w - pa) * JE_RAD) ** 2)) / (pr * pr));
    return Math.min(v, (122 * D - Math.abs(w)) * 0.6);
  };
}
/** Rückt die Ecken am Rand eines Flecks auf diesen Rand [rundum (rad), längs (m)]: So ist er rund, ohne mehr Ecken (ganz nah läuft er genau, siehe wulst fleck). */
const anDenRand = (feld, winkel) => (i, j) => {
  if (i < 1 || i > 7) return [0, 0];
  const [o, a] = [i, winkel[j]];
  const v = feld(o, a);
  const g = [(feld(o + 0.05, a) - feld(o - 0.05, a)) / (0.1 * JE_REIHE), (feld(o, a + 0.03) - feld(o, a - 0.03)) / (0.06 * JE_RAD)];
  const s = Math.hypot(...g) || 1;
  if (Math.abs(v) > 0.15 * s) return [0, 0];
  return [(-v * g[1]) / (s * s * JE_RAD), i > 1 && i < 7 ? (-v * g[0]) / (s * s) : 0];
};

/** Zwei Hörner aus gestopftem Filz entlang der Punkte (rechts, links gespiegelt), die Spitze dunkel. */
function hoerner(N, stufe, punkte, radien) {
  if (stufe === 2) return;
  const n = punkte.length;
  for (const sx of [-1, 1]) {
    const P = punkte.map(([x, y, z]) => [sx * x, y, z]);
    if (stufe) N.schlauch(0, [P[0], P[n >> 1], P[n - 1]], [radien[0], radien[n >> 1], radien[n - 1]], F.hut, { n: 3 });
    else {
      // (ganz nah läuft die Bahn rund durch die Punkte)
      const Q = P.map((p, i) => [...p, radien[i] * 1.2]);
      const [B, t] = N.fein ? [weich(Q, 3), 3] : [Q, 1];
      const teil = (L, f, o) => N.schlauch(0, L.map((q) => q.slice(0, 3)), L.map((q) => q[3]), f, { n: N.fein ? 8 : 4, ...o });
      teil(B.slice(0, B.length - t), F.hut);
      teil(B.slice(-t - 1), F.hut2, { spitze: 0.04 });
    }
  }
}

/** Was Rinder haben: Euter, Schwanz mit Quaste, liegend die eingeschlagenen Beine. o.euter, o.glocke, o.horn, o.zottel. */
const rind = (o) => ({
  ...RIND,
  amKopf(N, stufe, haltung, f) {
    if (o.horn && !f.jung) hoerner(N, stufe, ...o.horn);
    if (stufe) return;
    if (N.fein) for (const sx of [-1, 1]) {
      const q = auf(N, [0, -0.08, 0.5], [sx * 0.55, 0.4, 1]);
      N.kuppe(0, { p: q.p, w: q.w }, [0.036, 0.026], 0.01, F.dunkel, { n: 7, tief: 3 });
    }
    // Zotteln hängen über die Stirn
    if (o.zottel) for (const a of [-1, -0.35, 0.35, 1]) filz(N, [a * 0.15, 0.32, -0.02], norm([a * 0.7, 1, 0.45]), norm([a * 0.34, -0.3, 1]), N.fein ? rundblatt(0.19, 0.36) : blatt(0.19, 0.36), 0.055, F.fell2, { hinten: F.fell2 });
  },
  dazu(N, stufe, haltung, f) {
    const tief = haltung === 'liegt' ? 0.62 : 0;
    if (stufe < 2) {
      const W = N.fein ? 6 : 3;
      const oben = [0, 1.4 - tief, -1.17];
      N.schlauch(0, stufe ? [oben, [0, 0.72 - tief * 0.55, -1.3]] : [oben, plus(oben, [0, -0.14, -0.09]), [0, 0.98 - tief * 0.8, -1.29], [0, 0.72 - tief * 0.55, -1.27]], stufe ? [0.045, 0.045] : [0.05, 0.042, 0.034, 0.03], F.fell, { n: W });
      if (!stufe) N.kugel(0, [0, 0.64 - tief * 0.55, -1.27], [0.08, 0.13, 0.08], f.quaste ?? F.fell2, N.fein ? { ws: 9, hs: 6 } : { ws: 5, hs: 3 });
    }
    if (haltung === 'liegt') {
      if (stufe === 2) return;
      const o1 = N.fein ? { ws: 12, hs: 7 } : stufe ? { ws: 5, hs: 2 } : { ws: 6, hs: 3 };
      for (const sx of [-1, 1]) {
        N.kugel(0, [sx * 0.46, 0.24, -0.62], [0.2, 0.24, 0.42], f.bein(0, 0, sx), o1);
        N.kugel(0, [sx * 0.5, 0.075, -0.16], [0.095, 0.08, 0.26], f.bein(2, 0, sx), o1);
        N.kugel(0, [sx * 0.24, 0.15, 0.66], [0.14, 0.15, 0.3], f.bein(1, 1, sx), o1);
      }
    } else if (o.euter && stufe < 2) {
      N.kugel(0, [0, 0.62, -0.62], [0.21, 0.17, 0.25], F.haut, N.fein ? { ws: 12, hs: 6 } : stufe ? { ws: 5, hs: 2 } : { ws: 6, hs: 3 });
      if (N.fein) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) N.kugel(0, [x * 0.09, 0.45, -0.62 + z * 0.1], [0.036, 0.055, 0.036], F.haut, { ws: 5, hs: 3 });
    }
    if (o.glocke && stufe === 0) { // (auch auf 100 m an ihrem Glanz zu erkennen)
      const H = RIND.hals[haltung];
      const [a, b] = [an(H, 0.75), an(H, 1.05)];
      wulst(N, [a, b].map(([y, z, br, h]) => [0, y, z, br + 0.022, h + 0.022]), N.fein ? FEIN : RUND[0], () => F.band);
      const [, y, z, , h] = [0, ...an(H, 0.9)];
      const nach = norm(plus([0, b[0], b[1]], [0, a[0], a[1]], -1)); // unter dem Hals, quer zu seiner Bahn
      const p = [0, y - nach[2] * (h + 0.03), z + nach[1] * (h + 0.03)];
      N.schlauch(0, [plus(p, [0, 0.03, 0]), plus(p, [0, -0.07, 0]), plus(p, [0, -0.17, 0])], [0.04, 0.075, 0.09], F.gold, { n: 7, spitze: -0.02, anfang: 0.01 });
    }
  },
});

/** Kopf eines Rinds: Maul (ab Reihe 4), Blesse und Fell. */
const kopfRind = ({ fell = F.fell, maul = F.haut, rand = null, blesse = null }) => (o, a) => {
  if (o > 5) return maul;
  if (o > 4) return rand ?? maul;
  return blesse !== null && Math.abs(a) < 30 * D && o > 0.6 ? blesse : fell;
};

/** Farben der Rinder; quaste: Farbe des Schwanzendes. */
const gescheckt = (seed, n, r) => {
  const feld = flecken(seed, n, r);
  return {
    // Ein Feld am Rand eines Flecks ist halb gefärbt: geteilt über die Ecken, zwischen denen der Rand läuft
    rumpf: (o, a, ecken) => {
      const E = ecken();
      const V = E.map((q) => feld(...q));
      const in3 = (...k) => k.reduce((s, q) => s + V[q], 0) / 3 + feld(k.reduce((s, q) => s + E[q][0], 0) / 3, k.reduce((s, q) => s + E[q][1], 0) / 3);
      const [p, q, s, t] = [in3(0, 1, 2), in3(0, 2, 3), in3(3, 0, 1), in3(3, 1, 2)];
      const f = (v) => (v > 0 ? F.fell : F.fell2);
      return Math.abs(p) + Math.abs(q) >= Math.abs(s) + Math.abs(t) ? [f(p), f(q), 1] : [f(s), f(t), 0];
    },
    kopf: kopfRind({ blesse: F.fell2 }),
    ohr: F.fell,
    bein: (o) => (o > 3 ? F.hut2 : F.fell2),
    quaste: F.fell2,
    wackel: anDenRand(feld, RUND[0]),
    fleck: { wert: feld, farben: [F.fell, F.fell2] },
  };
};
const einfarbig = (o = {}) => ({
  rumpf: () => F.fell,
  kopf: kopfRind({ maul: F.nase, ...o }),
  ohr: F.fell,
  bein: (i) => (i > 3 ? F.hut2 : F.fell),
  quaste: F.fell2,
});

// --- Schafe und Ziegen ------------------------------------------------------------------------------------------------------
const RUMPF_SCHAF = [[0.74, -0.62, 0.16, 0.16], [0.73, -0.51, 0.32, 0.29], [0.7, -0.24, 0.41, 0.37], [0.7, 0.08, 0.415, 0.375], [0.74, 0.34, 0.355, 0.34]];
const SCHAF = {
  rumpf: { steht: RUMPF_SCHAF, frisst: RUMPF_SCHAF, liegt: RUMPF_SCHAF.map(([y, z, b, h]) => [y - 0.37, z, b * 1.06, h * 0.97]) },
  hals: {
    steht: [[0.87, 0.5, 0.22, 0.24], [1.0, 0.59, 0.15, 0.17]],
    frisst: [[0.67, 0.56, 0.22, 0.24], [0.5, 0.72, 0.15, 0.17]],
    liegt: [[0.5, 0.5, 0.22, 0.24], [0.63, 0.59, 0.15, 0.17]],
  },
  kopf: { steht: [1.04, 0.63, 0.2], frisst: [0.45, 0.79, 0.92], liegt: [0.68, 0.63, 0.1] },
  schaedel: [[0.01, -0.09, 0.1, 0.1], [0.025, -0.01, 0.18, 0.17], [0.005, 0.1, 0.192, 0.178], [-0.03, 0.21, 0.155, 0.142], [-0.05, 0.295, 0.115, 0.1]],
  schnauze: 0.03,
  klein: true,
  mund: [0, -0.055, 0.23, -0.34],
  kurz: 0.1,
  auge: [0.05, 0.015, 0.06, 1.05],
  ohr: { ort: [0.15, 0.07, 0.0], steht: [1, -0.2, -0.1], schaut: [0.1, 0.35, 1], breit: 0.115, lang: 0.19 },
  bein: [[0.52, 0, 0.09, 0.1], [0.36, 0, 0.08, 0.085], [0.16, 0, 0.069, 0.073], [0.075, 0, 0.073, 0.077], [0, 0.01, 0.079, 0.088]],
  beine: { 1: [0.17, 0.28], 0: [0.18, -0.38] },
};
/** Locken: jede zweite Ecke der Wolle steht ein wenig vor. */
const LOCKEN = (() => {
  const rnd = mulberry32(3);
  const W = Array.from({ length: 128 }, (_, i) => [(rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.04, (i % 2 ? 0.032 : -0.014) + (rnd() - 0.5) * 0.02]);
  return (o, j, teile) => W[(o * teile * 13 + j) % 128];
})();
/** Ein Schaf: Wolle in fell, Kopf und Beine in fell2. o.horn: Hörner, o.schopf: Wolle auf der Stirn. */
const schaf = (o = {}) => ({
  ...SCHAF,
  amKopf(N, stufe, haltung, f) {
    if (o.horn && !f.jung) hoerner(N, stufe, ...o.horn);
    if (stufe === 0) {
      const q = auf(N, [0, -0.045, 0.25], [0, 0.35, 1]);
      N.kuppe(0, { p: q.p, w: q.w }, [0.042, 0.029], 0.018, F.nase, N.fein ? { n: 10, tief: 6 } : { n: 5 });
      if (o.schopf !== false && !N.fein) N.kugel(0, [0, 0.15, -0.03], [0.15, 0.08, 0.1], F.fell, { ws: 6, hs: 3 });
      else if (o.schopf !== false) for (const [x, y, z, g] of [[0, 0.165, 0, 1], [-0.1, 0.13, -0.03, 0.85], [0.1, 0.13, -0.03, 0.85], [0, 0.14, -0.1, 0.9]]) N.kugel(0, [x, y, z], [0.095 * g, 0.075 * g, 0.095 * g], F.fell, { ws: 8, hs: 4 });
    }
  },
  dazu(N, stufe, haltung) {
    const y = haltung === 'liegt' ? 0.45 : 0.8;
    if (stufe === 0) N.kugel(0, [0, y - 0.1, -0.68], [0.075, 0.12, 0.07], F.fell, N.fein ? { ws: 9, hs: 6 } : { ws: 5, hs: 3 });
    if (haltung === 'liegt' && stufe < 2) for (const sx of [-1, 1]) for (const z of [0.3, -0.28]) N.kugel(0, [sx * 0.22, 0.06, z], [0.075, 0.06, 0.16], F.fell2, N.fein ? { ws: 10, hs: 6 } : stufe ? { ws: 4, hs: 2 } : { ws: 5, hs: 3 });
  },
});
const schafFarben = { rumpf: () => F.fell, kopf: () => F.fell2, ohr: F.fell2, bein: (o) => (o > 2 ? F.hut2 : F.fell2), wackel: LOCKEN };

const RUMPF_ZIEGE = [[0.86, -0.56, 0.11, 0.12], [0.83, -0.46, 0.23, 0.25], [0.77, -0.18, 0.305, 0.32], [0.76, 0.1, 0.295, 0.32], [0.82, 0.32, 0.24, 0.28]];
const ZIEGE = {
  rumpf: { steht: RUMPF_ZIEGE, frisst: RUMPF_ZIEGE, liegt: RUMPF_ZIEGE.map(([y, z, b, h]) => [y - 0.5, z, b * 1.08, h * 0.98]) },
  hals: {
    steht: [[0.98, 0.47, 0.17, 0.2], [1.13, 0.56, 0.135, 0.15]],
    frisst: [[0.72, 0.52, 0.17, 0.2], [0.52, 0.67, 0.135, 0.15]],
    liegt: [[0.48, 0.47, 0.17, 0.2], [0.63, 0.56, 0.135, 0.15]],
  },
  kopf: { steht: [1.19, 0.61, 0.28], frisst: [0.45, 0.75, 0.98], liegt: [0.69, 0.61, 0.2] },
  schaedel: [[0.01, -0.09, 0.095, 0.095], [0.025, -0.01, 0.165, 0.155], [0.005, 0.1, 0.17, 0.16], [-0.03, 0.22, 0.128, 0.122], [-0.045, 0.31, 0.095, 0.088]],
  schnauze: 0.026,
  klein: true,
  mund: [0, -0.05, 0.25, -0.34],
  kurz: 0.13,
  auge: [0.046, 0.015, 0.06, 0.95],
  ohr: { ort: [0.13, 0.07, -0.01], steht: [1, -0.3, -0.05], schaut: [0.15, 0.35, 1], breit: 0.105, lang: 0.22 },
  bein: [[0.66, 0, 0.085, 0.1], [0.45, 0, 0.074, 0.08], [0.2, 0, 0.063, 0.067], [0.08, 0, 0.066, 0.07], [0, 0.01, 0.072, 0.081]],
  beine: { 1: [0.13, 0.28], 0: [0.14, -0.38] },
};
const ziege = {
  ...ZIEGE,
  amKopf(N, stufe, haltung, f) {
    if (!f.jung) hoerner(N, stufe, [[0.06, 0.13, 0], [0.09, 0.28, -0.06], [0.14, 0.36, -0.18]], [0.034, 0.03, 0.02]);
    if (stufe) return;
    const q = auf(N, [0, -0.04, 0.26], [0, 0.35, 1]);
    N.kuppe(0, { p: q.p, w: q.w }, [0.036, 0.026], 0.016, F.nase, N.fein ? { n: 10, tief: 6 } : { n: 5 });
    if (!f.jung) filz(N, [0, -0.12, 0.25], [0, 0.35, 1], [0, -1, 0.25], N.fein ? blatt(0.07, 0.17) : [[0, 0], [0.035, 0.08], [0, 0.17], [-0.035, 0.08]], 0.02, F.fell2, { hinten: F.fell2 });
  },
  dazu(N, stufe, haltung) {
    const y = haltung === 'liegt' ? 0.42 : 0.92;
    if (stufe === 0) {
      N.schlauch(0, [[0, y, -0.58], [0, y + 0.07, -0.64], [0, y + 0.14, -0.67]], [0.045, 0.042, 0.032], F.fell, { n: N.fein ? 8 : 4, spitze: 0.03 });
      if (haltung !== 'liegt') N.kugel(0, [0, 0.49, -0.3], [0.1, 0.09, 0.11], F.haut, N.fein ? { ws: 10, hs: 6 } : { ws: 5, hs: 3 });
    }
    if (haltung === 'liegt' && stufe < 2) for (const sx of [-1, 1]) for (const z of [0.3, -0.28]) N.kugel(0, [sx * 0.17, 0.06, z], [0.075, 0.06, 0.16], F.fell2, N.fein ? { ws: 10, hs: 6 } : stufe ? { ws: 4, hs: 2 } : { ws: 5, hs: 3 });
  },
};
const ziegenFarben = { rumpf: () => F.fell, kopf: () => F.fell, ohr: F.fell, bein: (o) => (o > 2 ? F.hut2 : o > 1 ? F.fell2 : F.fell) };

// --- Pferde -----------------------------------------------------------------------------------------------------------------
const RUMPF_PFERD = [[1.47, -0.99, 0.18, 0.2], [1.43, -0.89, 0.38, 0.38], [1.36, -0.55, 0.48, 0.46], [1.32, -0.12, 0.485, 0.465], [1.35, 0.3, 0.45, 0.465], [1.44, 0.58, 0.37, 0.44]];
const PFERD = {
  rumpf: { steht: RUMPF_PFERD, frisst: RUMPF_PFERD },
  hals: {
    steht: [[1.66, 0.8, 0.28, 0.36], [1.9, 0.96, 0.23, 0.29], [2.1, 1.05, 0.2, 0.23]],
    frisst: [[1.28, 0.86, 0.28, 0.36], [1.0, 1.12, 0.23, 0.29], [0.76, 1.31, 0.2, 0.23]],
  },
  kopf: { steht: [2.2, 1.1, 0.44], frisst: [0.68, 1.4, 1.02] },
  schaedel: [[0.0, -0.13, 0.13, 0.15], [0.015, -0.02, 0.225, 0.24], [0.0, 0.14, 0.245, 0.25], [-0.03, 0.31, 0.2, 0.205], [-0.055, 0.46, 0.168, 0.16], [-0.065, 0.58, 0.178, 0.158], [-0.07, 0.66, 0.138, 0.118]],
  schnauze: 0.035,
  mund: [0, -0.075, 0.56, -0.44],
  kurz: 0.24,
  auge: [0.076, 0.05, 0.12, 1.35],
  ohr: { ort: [0.12, 0.23, -0.03], steht: [0.28, 1, 0.1], schaut: [0.25, -0.1, 1], breit: 0.13, lang: 0.23 },
  bein: [[1.15, 0, 0.16, 0.19], [0.86, 0, 0.15, 0.17], [0.54, 0.01, 0.12, 0.13], [0.17, 0, 0.115, 0.125], [0, 0.02, 0.135, 0.152]],
  beine: { 1: [0.22, 0.44], 0: [0.23, -0.68] },
};
/** Oberkante eines Leibs R an der Stelle o, h weiter draußen: [y, z]. */
function kamm(R, o, h) {
  const [y, z, , hoch] = an(R, o);
  const [a, b] = [an(R, Math.max(0, o - 0.4)), an(R, Math.min(R.length - 1, o + 0.4))];
  const [dy, dz] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dy, dz);
  return [y + (dz / l) * (hoch + h), z - (dy / l) * (hoch + h)];
}
const pferd = {
  ...PFERD,
  amKopf(N, stufe) {
    if (stufe) return;
    if (N.fein) for (const sx of [-1, 1]) {
      const q = auf(N, [0, -0.06, 0.58], [sx * 0.7, 0.3, 1]);
      N.kuppe(0, { p: q.p, w: q.w }, [0.026, 0.02], 0.008, F.dunkel, { n: 7, tief: 3 });
    }
    // Schopf
    for (const a of [-1, 1]) filz(N, [a * 0.045, 0.27, -0.05], norm([a * 0.6, 1, 0.3]), norm([a * 0.2, -0.2, 1]), N.fein ? rundblatt(0.16, 0.34) : blatt(0.16, 0.34), 0.05, F.haar, { hinten: F.haar });
  },
  dazu(N, stufe, haltung) {
    if (stufe === 2) return;
    // Mähne auf dem Kamm des Halses und ein langer Schweif
    const R = [...PFERD.rumpf[haltung], ...PFERD.hals[haltung]];
    const M = (stufe ? [5.3, 8] : [5, 5.8, 6.6, 7.4, 8]).map((o, i) => [0, ...kamm(R, o, 0.02), 0.085, i === 0 ? 0.06 : 0.13]);
    const rund = N.fein ? rundum(0, 36, 72, 108, 144, 180) : stufe ? rundum(0, 120) : rundum(0, 72, 144);
    wulst(N, N.fein ? weich(M, 3).map((r, i) => (i % 2 ? r.with(3, 0.1).with(4, r[4] + 0.022) : r)) : M, rund, () => F.haar, { anfang: 0.04, ende: 0.05 });
    const T = [[1.55, -1.03, 0.06, 0.06], [1.42, -1.17, 0.11, 0.1], [1.05, -1.22, 0.145, 0.13], [0.66, -1.18, 0.11, 0.1]];
    wulst(N, (N.fein ? weich(T, 3) : stufe ? [T[0], T[2], T[3]] : T).map((r) => [0, ...r]), rund, () => F.haar, { ende: 0.12 });
  },
};
const pferdeFarben = {
  rumpf: () => F.fell,
  kopf: (o, a) => (o > 4 ? F.nase : Math.abs(a) < 30 * D && o > 0.6 && o < 4 ? F.fell2 : F.fell),
  ohr: F.fell,
  bein: (o) => (o > 3 ? F.hut2 : F.fell),
};

// --- Gänse ------------------------------------------------------------------------------------------------------------------
/** Reihen eines Vogels je Form: ganz nah rund, dann alle, drei, zwei. */
const vogelReihen = (N, stufe, R) => (N.fein ? weich(R, 2) : stufe === 2 && R.length > 3 ? [R[1], R.at(-2)] : stufe && R.length > 3 ? [R[0], R[2], R.at(-1)] : R);
const VOGEL = [rundum(0, 45, 90, 135, 180), rundum(0, 72, 144), rundum(0, 120)];
/** Kopf eines Vogels: rund wie ein Ball, große Knopfaugen, Backen; r Halbmesser, blick: wohin die Augen schauen (rechts). */
function vogelKopf(N, stufe, kopf, r, blick, knopf) {
  N.kugel(0, kopf, [r, r * 0.98, r * 1.1], F.fell, N.fein ? { ws: 16, hs: 11 } : stufe ? { ws: 4, hs: 2 } : { ws: 8, hs: 5 });
  if (stufe) return;
  for (const sx of [-1, 1]) {
    auge(N, kopf, [sx * blick[0], blick[1], blick[2]], knopf, { n: N.fein ? 12 : 6 });
    if (N.fein) backe(N, kopf, [sx * blick[0], blick[1] - 0.62, blick[2] + 0.12], [knopf * 0.85, knopf * 0.62], 8);
  }
}
/** Hausgans, 0,95 m hoch, weiß mit orangem Schnabel; frisst: der Hals nach unten. */
function gans(N, stufe, haltung) {
  const frisst = haltung === 'frisst';
  const k = [1, 1.08, 1.3][stufe];
  const teil = (R, f, o = {}, w = N.fein ? FEIN : VOGEL[stufe]) => wulst(N, vogelReihen(N, stufe, R).map(([y, z, b, h]) => [0, y, z, b * k, h * k]), w, typeof f === 'function' ? f : () => f, o);
  teil([[0.43, -0.42, 0.055, 0.045], [0.375, -0.32, 0.155, 0.125], [0.32, -0.12, 0.235, 0.2], [0.32, 0.08, 0.24, 0.215], [0.39, 0.24, 0.17, 0.175]], F.fell, { anfang: 0.05, ende: 0.05 });
  const hals = frisst ? [[0.4, 0.25, 0.13, 0.13], [0.32, 0.43, 0.09, 0.094], [0.2, 0.53, 0.078, 0.08]] : [[0.45, 0.21, 0.13, 0.13], [0.61, 0.27, 0.09, 0.094], [0.77, 0.275, 0.078, 0.08]];
  if (stufe < 2) teil(hals, F.fell, {}, N.fein ? BEIN_FEIN : stufe ? rundum(0, 120) : rundum(0, 72, 144));
  else teil([hals[0], hals[2]], F.fell, {}, rundum(0, 120));
  const kopf = frisst ? [0, 0.15, 0.57] : [0, 0.84, 0.3];
  vogelKopf(N, stufe, kopf, 0.105, frisst ? [1, -0.3, 0.75] : [1, 0.2, 0.8], 0.028);
  const nach = frisst ? norm([0, -0.75, 0.65]) : norm([0, -0.16, 1]);
  const s = (weit) => plus(kopf, nach, weit);
  if (N.fein) N.schlauch(0, [s(0.08), s(0.115), s(0.15), s(0.175)], [0.052, 0.05, 0.043, 0.032], F.nase, { n: 10, spitze: 0.02 });
  else N.schlauch(0, [s(0.08), s(0.165)], [0.052, 0.038], F.nase, { n: stufe ? 3 : 6, spitze: 0.03 });
  if (stufe === 2) return;
  for (const sx of [-1, 1]) {
    // Flügel liegen an, die Spitzen über dem Bürzel
    if (stufe === 0) {
      const R = [[0.19, 0.41, 0.13, 0.055, 0.11], [0.225, 0.39, -0.05, 0.055, 0.155], [0.185, 0.41, -0.28, 0.045, 0.105], [0.08, 0.45, -0.48, 0.025, 0.04]].map(([x, ...r]) => [sx * x, ...r]);
      wulst(N, N.fein ? weich(R, 2) : R, N.fein ? BEIN_FEIN : rundum(0, 60, 120, 180), () => F.hut, { anfang: 0.05, ende: 0.04 });
      N.kuppe(0, { p: [sx * 0.095, 0.002, 0.055], w: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [0.065, 0.085], 0.03, F.nase, { n: N.fein ? 9 : 5 });
    }
    N.stab(0, [sx * 0.09, 0.2, -0.01], [sx * 0.095, 0, 0.01], 0.03, F.nase, { n: N.fein ? 7 : 3 });
  }
}

/**
 * Weißstorch, 1,1 m hoch, die Enden der Flügel schwarz, Schnabel und Beine rot; sitzt: im Nest, man sieht ihn vom Rücken an.
 * horst: ein Mast mit dem Nest aus Zweigen, 8 m hoch, wie sie in Brandenburg und in Masowien am Dorfrand stehen.
 */
function storch(N, stufe, haltung) {
  if (haltung === 'horst') return horst(N, stufe);
  const y = haltung === 'sitzt' ? -0.42 : 0;
  const k = [1, 1.06, 1.25][stufe];
  const teil = (R, f, o = {}, w = N.fein ? FEIN : VOGEL[stufe]) => wulst(N, vogelReihen(N, stufe, R).map(([h, z, b, d]) => [0, h + y, z, b * k, d * k]), w, () => f, o);
  teil([[0.62, -0.34, 0.055, 0.055], [0.63, -0.24, 0.155, 0.14], [0.665, -0.04, 0.215, 0.2], [0.72, 0.13, 0.205, 0.2], [0.83, 0.24, 0.145, 0.15]], F.fell, { anfang: 0.05, ende: 0.05 });
  teil([[0.84, 0.22, 0.12, 0.13], [0.99, 0.28, 0.088, 0.092], [1.13, 0.28, 0.078, 0.082]], F.fell, {}, N.fein ? BEIN_FEIN : stufe ? rundum(0, 120) : rundum(0, 72, 144));
  const kopf = [0, 1.2 + y, 0.31];
  vogelKopf(N, stufe, kopf, 0.112, [1, 0.2, 0.8], 0.03);
  const nach = norm([0, -0.3, 1]);
  N.schlauch(0, N.fein ? [plus(kopf, nach, 0.085), plus(kopf, nach, 0.2), plus(kopf, nach, 0.33)] : [plus(kopf, nach, 0.085), plus(kopf, nach, 0.33)], N.fein ? [0.05, 0.039, 0.022] : [0.05 * k, 0.022 * k], F.nase, { n: N.fein ? 9 : stufe ? 3 : 6, spitze: 0.02 });
  for (const sx of [-1, 1]) {
    // die Schwungfedern: schwarz, sie decken das Hinterteil
    const fluegel = [[0.175, 0.76, 0.1, 0.05, 0.1], [0.205, 0.72, -0.1, 0.055, 0.155], [0.155, 0.68, -0.32, 0.05, 0.11], [0.06, 0.63, -0.52, 0.025, 0.035]].map(([x, h, ...r]) => [sx * x, h + y, ...r]);
    if (stufe === 0) wulst(N, N.fein ? weich(fluegel, 2) : fluegel, N.fein ? BEIN_FEIN : rundum(0, 60, 120, 180), (i) => (i > (N.fein ? 1 : 0) ? F.fell2 : F.fell), { anfang: 0.04, ende: 0.03 });
    else if (stufe === 1) wulst(N, [fluegel[1], fluegel[3]], rundum(0, 90, 180), () => F.fell2, { anfang: 0.04 });
    if (y === 0 && stufe < 2) N.stab(0, [sx * 0.07, 0.6, 0.0], [sx * 0.075, 0, 0.02], stufe ? 0.03 : 0.026, F.band, { n: N.fein ? 7 : 3 });
  }
  if (stufe === 2) wulst(N, [[0, 0.69 + y, -0.08, 0.23, 0.19], [0, 0.62 + y, -0.5, 0.06, 0.05]], rundum(0, 120), () => F.fell2, {});
}
function horst(N, stufe) {
  const H = 7.4;
  N.stab(0, [0, -0.2, 0], [0, H, 0], [0.12, 0.13, 0.16][stufe], F.holz, { n: [7, 4, 3][stufe], r1: [0.095, 0.11, 0.14][stufe] });
  const n = [10, 6, 4][stufe];
  const rnd = mulberry32(61);
  const W = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
  const w = Array.from({ length: 5 }, () => W.map(() => [(rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.14]));
  const ringe = stufe === 2 ? [[H - 0.1, 0.5], [H + 0.5, 0.86]] : stufe ? [[H - 0.05, 0.42], [H + 0.16, 0.8], [H + 0.52, 0.84]] : [[H - 0.05, 0.36], [H + 0.08, 0.72], [H + 0.3, 0.84], [H + 0.52, 0.8]];
  wulst(N, ringe.map(([y, r], i) => [0, y, 0, r, r, 0.8 + 0.07 * i]), W, () => F.hut, { ende: -0.1, anfang: 0, wackel: (i, j) => w[i][j % n] });
  if (stufe) return;
  // einzelne Zweige stehen heraus
  for (let i = 0; i < 11; i++) {
    const a = rnd() * Math.PI * 2;
    const y = H + 0.1 + rnd() * 0.42;
    const c = a + 0.5 + rnd() * 0.5;
    N.stab(0, [Math.sin(a) * 0.66, y, Math.cos(a) * 0.66], [Math.sin(c) * 1.05, y - 0.05 + rnd() * 0.22, Math.cos(c) * 1.05], 0.018, F.hut, { n: 3 });
  }
}

// --- Herden -----------------------------------------------------------------------------------------------------------------
// Hörner: Punkte und Radien. Kurz (Braunvieh), weit und hochgebogen (Hochlandrind), wie eine Leier (Graurinder der Steppe), sehr weit
// zur Seite (Longhorn), Schnecke (Heidschnucke)
const HORN = [[[0.13, 0.25, 0], [0.31, 0.32, 0.03], [0.38, 0.48, 0.08]], [0.045, 0.04, 0.026]];
const WEIT = [[[0.13, 0.25, 0], [0.46, 0.26, 0.06], [0.64, 0.38, 0.13], [0.66, 0.58, 0.15]], [0.055, 0.05, 0.042, 0.026]];
const LEIER = [[[0.13, 0.25, 0], [0.36, 0.36, 0], [0.5, 0.62, 0.02], [0.46, 0.86, 0]], [0.055, 0.05, 0.042, 0.026]];
const LONGHORN = [[[0.13, 0.25, 0], [0.52, 0.3, 0.04], [0.88, 0.32, 0.1], [1.02, 0.5, 0.12]], [0.06, 0.055, 0.045, 0.028]];
const SCHNECKE = [[[0.08, 0.16, 0.02], [0.21, 0.19, -0.06], [0.28, 0.07, -0.13], [0.27, -0.06, -0.06], [0.3, -0.08, 0.06]], [0.042, 0.04, 0.034, 0.026, 0.016]];

/**
 * Herden: art (Schnitt), farben, tiere je [Haltung, x, z, Drehung (Grad), Kopf zur Seite (Grad), Größe, Nummer, y = 0] und f(nr),
 * die Zeichnung des Tiers nr. Die Größen sind echte Meter: eine Kuh 1,7 m hoch bis zum Rücken, ein Schaf 1 m.
 */
const KUEHE = [['steht', -2.6, 0.6, 12, 38, 1, 0], ['frisst', 1.9, -1.9, 158, 0, 1, 1], ['liegt', 1.5, 3.0, -64, -30, 1, 2]];
const HERDE = [...KUEHE, ['steht', -0.2, -3.0, 95, 20, 0.6, 3]]; // mit Kalb
const SCHAFE = [['frisst', -1.9, 0.2, 30, 0, 1, 0], ['steht', 0.2, 1.5, -20, 40, 1, 1], ['frisst', 1.8, -0.4, 140, 0, 0.96, 2], ['liegt', -0.4, -1.5, 75, -25, 1, 3], ['steht', 1.1, 1.3, -48, 0, 0.55, 4]];
const PFERDE = [['steht', -1.9, 0.5, -15, 30, 1, 0], ['frisst', 1.9, -0.6, 150, 0, 0.97, 1]];
const GAENSE = [['steht', -1.4, 0.2, 20, 0, 1, 0], ['frisst', -0.6, 1.2, 60, 0, 1, 1], ['steht', 0.4, -0.2, 35, 0, 1.04, 2], ['steht', 1.3, 0.9, 10, 0, 0.96, 3], ['frisst', 1.5, -0.9, -40, 0, 1, 4], ['steht', -0.4, -1.2, 25, 0, 1, 5]];
const NEST = 7.86; // so hoch liegt die Mulde des Nests
const STOERCHE = [['horst', 0, 0, 0, 0, 1, 0], ['steht', 0.24, 0.16, 35, 0, 1, 1, NEST], ['sitzt', -0.32, -0.2, -120, 0, 1, 2, NEST]];
const HAUT = 0xe9aaa0;
export const HERDEN = {
  schwarzbunt: { art: rind({ euter: true }), farben: { fell: PAL.ink, fell2: 0xf7f4ec, haut: HAUT, hut2: 0x5b4c42 }, tiere: KUEHE, f: (nr) => gescheckt([6, 10, 16][nr], 7, 0.36) },
  rotbunt: { art: rind({ euter: true }), farben: { fell: 0x9a4a2c, fell2: 0xf7f0e4, haut: HAUT, hut2: 0x5b4c42 }, tiere: KUEHE, f: (nr) => gescheckt([4, 13, 8][nr], 7, 0.36) },
  fleckvieh: {
    art: rind({ euter: true }), farben: { fell: 0xc98644, fell2: 0xf9f2e2, haut: 0xeeb4a2, hut2: 0x8a6a4c }, tiere: KUEHE,
    f: (nr) => ({ ...gescheckt([16, 13, 3][nr], 8, 0.44), kopf: kopfRind({ fell: F.fell2 }) }),
  },
  braunvieh: {
    art: rind({ euter: true, glocke: true, horn: HORN }), farben: { fell: 0xa48a70, fell2: 0xf0e6d4, haut: 0xd9b0a0, nase: PAL.ink, hut: 0xf0e4c8, hut2: 0x3f342c, band: 0x7a4a30, gold: 0xd9b25a },
    tiere: KUEHE, f: () => einfarbig({ rand: F.fell2 }),
  },
  // (hell genäht: Die Farbe der Instanz macht daraus Angus, Limousin, Charolais, Gelbvieh, siehe xxl/weide.js)
  rind: { art: rind({}), farben: { fell: 0xf2ece2, fell2: 0xcfc6ba, haut: 0x9a8078, nase: 0x4a4240, hut2: 0x4a4240 }, tiere: HERDE, f: () => einfarbig() },
  hochland: {
    art: rind({ zottel: true, horn: WEIT }), farben: { fell: 0xa65a2e, fell2: 0xb8713c, haut: 0xc98f7c, nase: 0xd9a48e, hut: 0xe9dcbc, hut2: 0x6a5a4a }, tiere: HERDE,
    f: () => ({ ...einfarbig(), wackel: LOCKEN }),
  },
  steppenrind: { art: rind({ horn: LEIER }), farben: { fell: 0xd6d3cc, fell2: 0x8f8a84, haut: 0xa9948c, nase: PAL.ink, hut: 0xe4dcc8, hut2: 0x4a443e }, tiere: KUEHE, f: () => einfarbig({ rand: F.fell2 }) },
  longhorn: { art: rind({ horn: LONGHORN }), farben: { fell: 0xb0602f, fell2: 0xf3e8d4, haut: 0xd9a48e, hut: 0xe9dfc8, hut2: 0x6a5a4a }, tiere: KUEHE, f: (nr) => gescheckt([9, 6, 12][nr], 8, 0.4) },
  schaf: { art: schaf(), farben: { fell: 0xf4efe2, fell2: 0xefe2cf, haut: 0xe8bcae, nase: 0x9a7468, hut2: 0x6a5a4e }, tiere: SCHAFE, f: () => schafFarben, mass: 1.7 },
  schwarzkopf: { art: schaf(), farben: { fell: 0xf1ebdd, fell2: 0x3a3634, haut: 0x6a5852, nase: PAL.ink, hut2: PAL.ink }, tiere: SCHAFE, f: () => schafFarben, mass: 1.7 },
  schnucke: { art: schaf({ horn: SCHNECKE, schopf: false }), farben: { fell: 0xa9a59e, fell2: 0x353233, haut: 0x5a4c48, nase: PAL.ink, hut: 0x8a7a66, hut2: 0x4a4038 }, tiere: SCHAFE, f: () => schafFarben, mass: 1.7 },
  ziege: { art: ziege, farben: { fell: 0xf3ede0, fell2: 0xe6dccb, haut: 0xe8bcae, nase: 0x8a6a60, hut: 0xb7a78e, hut2: 0x6a5a4e }, tiere: SCHAFE, f: () => ziegenFarben, mass: 1.7 },
  pferd: { art: pferd, farben: { fell: 0xf2ece4, fell2: 0xf2ece4, haut: 0xb09a92, nase: 0xa09690, haar: 0x5e5852, hut2: 0x5a5049 }, tiere: PFERDE, f: () => pferdeFarben },
  haflinger: { art: pferd, farben: { fell: 0xb8713c, fell2: 0xf6ead2, haut: 0xd9a48e, nase: 0xc9a08a, haar: 0xf3e3bd, hut2: 0x6a5140 }, tiere: PFERDE, f: () => pferdeFarben },
  storch: { art: { bau: storch }, farben: { fell: 0xf6f3ea, fell2: PAL.ink, nase: 0xd8492e, band: 0xd8492e, holz: 0x9a8468, hut: 0x8d785c }, tiere: STOERCHE, f: () => null, mass: 1 },
  gans: { art: { bau: gans }, farben: { fell: 0xf6f3ea, hut: 0xebe7dc, nase: 0xe8964a }, tiere: GAENSE, f: () => null, mass: 1 },
};

const fertig = new Map();
/**
 * Eine Herde in Teilen nähen, in jedem Tier und danach darf das Bild weiterlaufen (xxl/raten.js): Am Stück dauert eine bis zu
 * 40 ms, so lange stockte es an der ersten Weide einer Gegend. Ist sie inzwischen fertig, bleibt es bei der.
 */
export function* herdeRaten(name) {
  const { art, farben, tiere, f, mass = 2.6 } = HERDEN[name];
  const bau = (stufe, haltung, dreh, jung, nr, fein) => (N) => {
    N.fein = fein;
    if (art.bau) return art.bau(N, stufe, haltung);
    return vierbeiner(N, stufe, art, haltung, { ...f(nr), jung }, { dreh: dreh * D, schritt: haltung === 'frisst' ? 0.16 : 0.07 });
  };
  const stuecke = [];
  for (const [stufe, fein] of [[0], [1], [2], [0, true]]) {
    stuecke.push([]);
    for (const [haltung, x, z, ry, dreh, s, nr, y = 0] of tiere) {
      if (fertig.has(name)) return;
      const netz = yield* inHuelle(ohneWurf, naeheRaten({ mass, bau: bau(stufe, haltung, dreh, s < 0.7, nr, fein) }));
      stuecke.at(-1).push({ netz, x, y, z, ry: ry * D, s, farben });
      yield;
    }
  }
  const formenDerHerde = [];
  for (const q of stuecke) {
    formenDerHerde.push(ohneWurf(() => tierGeometrie(q)));
    yield;
  }
  if (!fertig.has(name)) fertig.set(name, ohneWurf(() => formen(...formenDerHerde)));
}
/** Geometrie einer Herde für das Material Plüsch mit ihren drei Formen und der vierten ganz nah (shapes.js formen); immer dieselbe, nie freigeben. */
export function herde(name) {
  if (!fertig.has(name)) amStueck(herdeRaten(name));
  return fertig.get(name);
}
