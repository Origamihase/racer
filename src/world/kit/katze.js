// Eine Stoffkatze aus der Nähe: Sie sitzt, liegt, läuft, springt und streckt sich. Gebraucht wird sie im Katzencafé an der Parklücke von
// München (world/xxl/katzencafe.js). Die Katzen der Dörfer und Plätze (nature.js, platzkatze.js) stehen still und haben weniger Formen.
//
// 28.12.2026, der Eigentümer: „Sie sollten wirklich süße Stoffkatzen werden.“ Sie sind genäht wie ein Kuscheltier, aus dem Stoff der
// Menschen (pluesch.js, Flor und Nähte MASS mal feiner, weil sie kleiner sind): ein großer runder Kopf auf einem kleinen prallen Körper,
// kurze dicke Beine mit Ballen aus Filz, runde Ohren, Knopfaugen, Nase und Mund gestickt. Schnauze, Bauch, Streifen und Flecken sind
// aufgenähte Stücke (flicken), jedes mit seiner Naht.
//
// Maße in Metern, sie schaut nach +z, ihr Ursprung liegt am Boden unter der Mitte. Jede Haltung ist ein eigener Rumpf, Kopf und Schwanz
// setzen sich dazu um. Farben: { fell, streif – Streifen und Ringe am Schwanz (fehlt: einfarbig), hell – Schnauze, Bauch und Pfoten,
// spitze – Ohren, Pfoten und Schwanz, wenn sie anders sind, ohren – [links, rechts], auge, faden – Mund und Schnurrhaare, backen – so
// rosig (0 … 1), flecken – auf dem Rumpf: [längs (−1 hinten … 1 vorn), Winkel um den Rücken, halbe Länge, halber Winkel, Farbe],
// kopfflecken – [quer, hoch, halb quer, halb hoch, Farbe] }.
import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../../util.js';
import { PAL, lin, mix } from './citycore.js';
import { NAHT, WEITE } from './pluesch.js';
import { stil } from './stil.js';

const TAU = Math.PI * 2;
/** So viel feiner als an einem Menschen liegen Flor, Nähte und Stiche. */
const MASS = 2.2;
/** Abstand (m) zu einer Naht, wo keine ist (pluesch.js NAHT.keine). */
const OHNE = 1.5;
const ROSA = mix(PAL.wall[2], PAL.wall[5], 0.45);

const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const laenge = (a) => Math.hypot(...a);
const eins = (a) => {
  const l = laenge(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const glocke = (x) => Math.exp(-x * x);

// --- Nähstube ---------------------------------------------------------------------------------------------------------------
/** Die Richtung aus der Fläche S(u, v) heraus oder hinein (S: 0 … 1 von Pol zu Pol, 0 … 1 rundherum). */
function senkrecht(S, u, v) {
  const e = 0.004;
  const q = clamp(u, e, 1 - e);
  return eins(kreuz(minus(S(q + e, v), S(q - e, v)), minus(S(q, v + e), S(q, v - e))));
}
/** Zeigt senkrecht bei dieser geschlossenen Fläche nach außen (1) oder innen (−1)? */
function aussen(S) {
  let summe = 0;
  const m = [0, 0, 0];
  const P = [0.2, 0.5, 0.8].flatMap((u) => [0, 0.25, 0.5, 0.75].map((v) => [u, v, S(u, v)]));
  for (const [, , p] of P) for (let i = 0; i < 3; i++) m[i] += p[i] / P.length;
  for (const [u, v, p] of P) summe += punkt(senkrecht(S, u, v), minus(p, m));
  return Math.sign(summe) || 1;
}

/** Sammelt Stoffstücke zu einem Netz für das Material Plüsch. fuss: Höhe des Bodens (darüber liegt der Stoff ein wenig dunkler). */
class Naehzeug {
  constructor(fuss = -0.5) {
    Object.assign(this, { p: [], n: [], c: [], stoff: [], naht: [], idx: [], fuss });
  }

  ecke(p, n, farbe, flor = 1, naht = null, k = 1, toenung = null) {
    this.p.push(...p);
    this.n.push(...n);
    const c = lin(stil(farbe)).map((q) => q * k);
    if (toenung) lin(stil(toenung[0])).forEach((q, i) => (c[i] = lerp(c[i], q * k, toenung[1])));
    this.c.push(...c);
    const m = MASS / WEITE;
    this.stoff.push(p[0] * m, Math.max(0, p[1] - this.fuss) * m, p[2] * m, flor);
    this.naht.push(((naht?.[0] ?? 0) * MASS) / NAHT.weite, Math.min(OHNE, (naht?.[1] ?? OHNE) * MASS) / NAHT.weite, OHNE / NAHT.weite, 0);
    return this.p.length / 3 - 1;
  }

  /**
   * Eine geschlossene Fläche S: rund herum nv Felder, us – die Stützstellen von Pol zu Pol. farbe(u, v) je Feld (an der Grenze zweier
   * Farben stoßen zwei Stoffe aneinander), naht(u, v, p) → [Lauf, Abstand] zur nächsten Naht, dunkel(p) und toenung(p) → [Farbe, Anteil].
   */
  flaeche(S, { us, nu = 14, nv = 18, vs = (k) => k / nv, farbe, flor = 1, naht = null, dunkel = null, toenung = null }) {
    const U = us ?? Array.from({ length: nu + 1 }, (_, i) => i / nu);
    const sinn = aussen(S);
    const merk = new Map();
    const ecke = (i, k, col) => {
      const key = `${i},${k},${col}`;
      if (!merk.has(key)) {
        const [u, v] = [U[i], vs(k)];
        const p = S(u, v);
        merk.set(key, this.ecke(p, senkrecht(S, u, v).map((q) => q * sinn), col, typeof flor === 'function' ? flor(col) : flor, naht?.(u, v, p), dunkel?.(p) ?? 1, toenung?.(p)));
      }
      return merk.get(key);
    };
    for (let i = 0; i + 1 < U.length; i++) {
      for (let k = 0; k < nv; k++) {
        const col = typeof farbe === 'function' ? farbe((U[i] + U[i + 1]) / 2, (vs(k) + vs(k + 1)) / 2) : farbe;
        const [a, b, c, d] = [ecke(i, k, col), ecke(i + 1, k, col), ecke(i + 1, k + 1, col), ecke(i, k + 1, col)];
        if (i + 2 < U.length) this.dreieck(a, b, c, sinn);
        if (i > 0) this.dreieck(a, c, d, sinn);
      }
    }
    return sinn;
  }
  dreieck(a, b, c, sinn = 1) {
    if (sinn > 0) this.idx.push(a, b, c);
    else this.idx.push(a, c, b);
  }

  /**
   * Ein aufgenähtes Stück auf der Fläche S: form(a, b) → [u, v] für a, b von −1 bis 1. Es liegt am Rand auf und ist in der Mitte hoch
   * (m) dick; feiner: so viel dichter am Rand als sonst läuft seine Naht (0: keine).
   */
  flicken(S, form, farbe, { hoch = 0.0022, flor = 1, feiner = 1.6, na = 12, nb = 6, dunkel = null } = {}) {
    const sinn = aussen(S);
    const wo = (a, b) => S(...form(a, b));
    const reihen = [];
    let lauf = 0;
    for (let i = 0; i <= na; i++) {
      const a = -Math.cos((i / na) * Math.PI);
      if (i) lauf += laenge(minus(wo(a, 0), wo(-Math.cos(((i - 1) / na) * Math.PI), 0)));
      const reihe = [];
      for (let k = 0; k <= nb; k++) {
        const b = (k / nb) * 2 - 1;
        const [u, v] = form(a, b);
        const p = S(u, v);
        const n = senkrecht(S, u, v).map((q) => q * sinn);
        const rand = Math.min(laenge(minus(p, wo(a, Math.sign(b) || 1))), laenge(minus(p, wo(a, -1))), laenge(minus(p, wo(Math.sign(a) || 1, 0))));
        const dick = 0.0006 + hoch * (1 - glocke(rand / 0.006));
        reihe.push(this.ecke(plus(p, n, dick), n, farbe, flor, feiner ? [lauf * feiner, rand * feiner] : null, dunkel?.(p) ?? 1));
      }
      reihen.push(reihe);
    }
    // (die Drehrichtung aus dem ersten Feld in der Mitte)
    const [mi, mk] = [na >> 1, nb >> 1];
    const eckP = (e) => this.p.slice(e * 3, e * 3 + 3);
    const [A, B, C] = [reihen[mi][mk], reihen[mi + 1][mk], reihen[mi + 1][mk + 1]];
    const r = punkt(kreuz(minus(eckP(B), eckP(A)), minus(eckP(C), eckP(A))), this.n.slice(A * 3, A * 3 + 3)) > 0 ? 1 : -1;
    for (let i = 0; i < na; i++) {
      for (let k = 0; k < nb; k++) {
        const [a, b, c, d] = [reihen[i][k], reihen[i + 1][k], reihen[i + 1][k + 1], reihen[i][k + 1]];
        this.dreieck(a, b, c, r);
        this.dreieck(a, c, d, r);
      }
    }
  }

  /** Ein gestickter Faden durch die Stellen [{ p, n }], r dick. */
  faden(stellen, r, farbe) {
    const ringe = stellen.map(({ p, n }, i) => {
      const t = eins(minus(stellen[Math.min(i + 1, stellen.length - 1)].p, stellen[Math.max(i - 1, 0)].p));
      const q = eins(kreuz(t, n));
      const dick = r * (i === 0 || i === stellen.length - 1 ? 0.55 : 1);
      return Array.from({ length: 6 }, (_, k) => {
        const a = (k / 5) * TAU;
        const d = plus(q.map((w) => w * Math.cos(a)), n, Math.sin(a));
        return this.ecke(plus(p, d, dick), d, farbe, 0.25);
      });
    });
    for (let i = 0; i + 1 < ringe.length; i++) {
      for (let k = 0; k < 5; k++) {
        const [a, b, c, d] = [ringe[i][k], ringe[i + 1][k], ringe[i + 1][k + 1], ringe[i][k + 1]];
        this.dreieck(a, c, b);
        this.dreieck(a, d, c);
      }
    }
  }

  /** Eine Kuppe auf der Stelle { p, n }: Knopfauge, Nase, Ballen. ringe: [[bis zum Anteil des Halbmessers, Farbe], …], form(w): Umriss, fein: Ringe bis zur ersten Farbe. */
  kuppe({ p, n }, rx, ry, h, ringe, { seg = 22, fein = 3, flor = 0, form = () => 1, oben = [0, 1, 0], tief = 0.006 } = {}) {
    const q = eins(kreuz(oben, n));
    const o = kreuz(n, q);
    const wo = (r, a, z) => plus(plus(plus(p, q, Math.cos(a) * r * rx * form(a)), o, Math.sin(a) * r * ry * form(a)), n, z);
    let von = 0;
    for (const [bis, farbe] of ringe) {
      const teile = von ? 1 : fein;
      const radien = Array.from({ length: teile + 1 }, (_, i) => lerp(von, bis, (i / teile) ** 0.8));
      if (bis === 1) radien.push(-1);
      const reihen = radien.map((r) => Array.from({ length: seg + 1 }, (_, k) => {
        const a = (k / seg) * TAU;
        const R = r < 0 ? 1 : r;
        const w = Math.sqrt(1 - R * R);
        const nn = eins(plus(plus(n.map((x) => (x * (w + 0.02)) / h), q, (Math.cos(a) * R) / rx), o, (Math.sin(a) * R) / ry));
        return this.ecke(wo(R, a, r < 0 ? -tief : w * h), nn, farbe, flor);
      }));
      for (let i = 0; i + 1 < reihen.length; i++) {
        for (let k = 0; k < seg; k++) {
          const [a, b, c, d] = [reihen[i][k], reihen[i + 1][k], reihen[i + 1][k + 1], reihen[i][k + 1]];
          this.dreieck(a, b, c);
          if (radien[i] > 0) this.dreieck(a, c, d);
        }
      }
      von = bis;
    }
  }

  fertig(core) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.c), 3));
    const kurz = (liste) => new THREE.BufferAttribute(Int16Array.from(liste, (q) => Math.round(clamp(q, -1, 1) * 32767)), 4, true);
    g.setAttribute('cwStoff', kurz(this.stoff));
    g.setAttribute('cwNaht', kurz(this.naht));
    g.setIndex(this.idx);
    g.userData.merged = true;
    const m = new THREE.Mesh(g, core.pluesch);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** Ein ovales Stück: Mitte und halbe Maße in u und v; laengsV: die lange Seite läuft rundherum. spitz: 0,5 oval, mehr: spitzer. */
const oval = (u0, v0, hu, hv, { laengsV = false, spitz = 0.5, schraeg = 0 } = {}) => (a, b) => {
  const w = b * Math.max(0, 1 - a * a) ** spitz;
  return laengsV ? [u0 + w * hu + schraeg * a, v0 + a * hv] : [u0 + a * hu, v0 + w * hv + schraeg * a];
};

// --- Kopf ---------------------------------------------------------------------------------------------------------------------
/** Mitte des Kopfs über seinem Gelenk und seine halben Maße: breiter als hoch, unten Pausbacken. */
const KOPF = { y: 0.062, z: 0.018, rx: 0.138, oben: 0.108, unten: 0.1, rz: 0.114 };
/** Der Schädel: u vom Kinn (0) zum Scheitel (1), v rundherum (0 vorn, 0,25 rechts von ihr aus gesehen +x). */
function schaedel(u, v) {
  const [l, q] = [(u - 0.5) * Math.PI, v * TAU];
  const [c, s] = [Math.cos(l), Math.sin(l)];
  const x = c * Math.sin(q) * KOPF.rx * (1 + 0.075 * glocke((s + 0.38) / 0.45) - 0.05 * Math.max(0, s));
  const y = s * (s > 0 ? KOPF.oben : KOPF.unten);
  let z = c * Math.cos(q) * KOPF.rz;
  if (z > 0) {
    // vorn etwas flacher, darauf das Schnäuzchen: zwei Polster und das Kinn
    z -= 0.01 * smoothstep(0.5, 1, z / KOPF.rz);
    z += 0.017 * (glocke(Math.hypot((x - 0.021) / 0.022, (y + 0.038) / 0.019)) + glocke(Math.hypot((x + 0.021) / 0.022, (y + 0.038) / 0.019))) + 0.007 * glocke(Math.hypot(x / 0.02, (y + 0.062) / 0.016));
  }
  return [x, y + KOPF.y, z + KOPF.z];
}
/** Die Stelle am Kopf in dieser Richtung (rad quer und hoch), ab: so weit über dem Stoff. */
const uv = (quer, hoch) => [hoch / Math.PI + 0.5, quer / TAU];
function amKopf(quer, hoch, ab = 0) {
  const [u, v] = uv(quer, hoch);
  const n = senkrecht(schaedel, u, v).map((q) => q * SCHAEDEL_AUSSEN);
  return { p: plus(schaedel(u, v), n, ab), n };
}
const SCHAEDEL_AUSSEN = aussen(schaedel);
/** Ein Faden auf dem Kopf durch diese Richtungen, weich dazwischen. */
function strich(N, bahn, r, farbe, { zwischen = 4, ab = 0 } = {}) {
  const stellen = [];
  for (let i = 0; i + 1 < bahn.length; i++) {
    const [a, b, c, d] = [bahn[Math.max(0, i - 1)], bahn[i], bahn[i + 1], bahn[Math.min(bahn.length - 1, i + 2)]];
    for (let k = i ? 1 : 0; k <= zwischen; k++) {
      const t = k / zwischen;
      const [q, h] = [0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3));
      stellen.push(amKopf(q, h, r * 0.6 + ab));
    }
  }
  N.faden(stellen, r, farbe);
}

/** Wo die Augen sitzen: tief und weit auseinander. */
const AUGE = { quer: 0.5, hoch: -0.03, r: 0.027 };
const fadenFarbe = (X) => X.faden ?? PAL.ink;
/** Vorn am Kopf liegen die Punkte dichter: Dort sind Schnauze und Augen. */
const vornDichter = (nv) => (k) => k / nv - 0.095 * Math.sin((k / nv) * TAU);

function kopf(N, X) {
  const nv = 40;
  N.flaeche(schaedel, {
    nu: 26, nv, vs: vornDichter(nv), farbe: X.fell,
    // eine Naht von der Stirn über den Scheitel in den Nacken
    naht: (u, v, p) => [u * 0.36, Math.hypot(p[0], p[2] > 0 ? Math.max(0, KOPF.y + 0.06 - p[1]) : 0)],
    dunkel: (p) => lerp(0.8, 1, smoothstep(-0.05, 0.05, p[1])),
    // rosige Backen
    toenung: (p) => [ROSA, p[2] < 0.03 ? 0 : (X.backen ?? 0.6) * glocke(Math.hypot((Math.abs(p[0]) - 0.092) / 0.02, (p[1] - KOPF.y + 0.036) / 0.016))],
  });
  const maske = X.hell;
  if (maske !== undefined) {
    // die Schnauze, als Blesse bis auf die Stirn
    const breit = (a) => (a < 0 ? Math.sqrt(1 - a * a) : 0.2 + 0.8 * glocke(a / 0.3)) * Math.min(1, Math.sqrt(1 - a * a) * 3);
    N.flicken(schaedel, (a, b) => uv(b * breit(a) * 0.46, -0.34 + a * (a < 0 ? 0.62 : 0.95)), maske, { na: 20, nb: 12, hoch: 0.0016, feiner: 2 });
  }
  for (const [q, h, hq, hh, col] of X.kopfflecken ?? []) N.flicken(schaedel, oval(h / Math.PI + 0.5, q / TAU, hh / Math.PI, hq / TAU), col, { na: 14, nb: 8, hoch: 0.0016 });
  if (X.streif !== undefined) {
    for (const [q, von, bis, w] of [[0, 0.62, 1.22, 0.075], [0.34, 0.66, 1.12, 0.07], [-0.34, 0.66, 1.12, 0.07]]) {
      N.flicken(schaedel, oval((von + bis) / TAU + 0.5, q / TAU, (bis - von) / TAU, w / TAU / Math.cos((von + bis) / 2), { spitz: 0.6 }), X.streif, { na: 10, nb: 4, feiner: 3 });
    }
    for (const s of [-1, 1]) for (const [h, von, bis] of [[-0.06, 1.12, 1.66], [-0.36, 1.2, 1.7]]) N.flicken(schaedel, oval(h / Math.PI + 0.5, (s * (von + bis)) / 2 / TAU, 0.055 / Math.PI, (bis - von) / 2 / TAU, { laengsV: true, spitz: 0.6 }), X.streif, { na: 10, nb: 4, feiner: 3 });
  }
  for (const s of [-1, 1]) ohr(N, X, s);
  // Nase und Mund
  N.kuppe(amKopf(0, -0.17, maske === undefined ? -0.001 : 0.0012), 0.0125, 0.009, 0.0055, [[1, ROSA_NASE]], { seg: 18, fein: 3, flor: 0.2, form: (w) => 1 - 0.16 * Math.sin(3 * w) });
  const F = fadenFarbe(X);
  const mund = { ab: maske === undefined ? 0 : 0.0022 };
  strich(N, [[0, -0.25], [0, -0.33]], 0.0021, F, mund);
  for (const s of [-1, 1]) {
    strich(N, [[0, -0.33], [s * 0.05, -0.43], [s * 0.13, -0.47], [s * 0.21, -0.42]], 0.0021, F, mund);
    // Schnurrhaare: drei lange Stiche
    for (const [h, e] of [[-0.23, -0.1], [-0.33, -0.3], [-0.43, -0.5]]) strich(N, [[s * 0.72, h], [s * 0.95, lerp(h, e, 0.6)], [s * 1.16, e]], 0.0013, F, { zwischen: 3 });
  }
}
const ROSA_NASE = mix(ROSA, PAL.brick, 0.35);

/** Ein Ohr: ein dickes Dreieck mit runder Spitze, innen Filz. */
function ohr(N, X, s) {
  const { p, n } = amKopf(s * 0.98, 0.78);
  const auf = eins([s * 0.5, 1, -0.06]);
  const vor = eins([s * 0.3, 0.1, 1]);
  const quer = eins(kreuz(auf, vor));
  const [W, H, D] = [0.052, 0.06, 0.017];
  const fuss = plus(p, n, -0.012);
  const S = (u, v) => {
    const [a, w] = [u * Math.PI, v * TAU];
    const r = Math.sin(a) ** 0.8;
    const h = Math.cos(w);
    const q = plus(plus(fuss, quer, r * W * Math.sin(w) * (1 - 0.46 * ((h + 1) / 2) ** 1.4)), auf, 0.012 + r * H * h);
    // vorn eine Mulde
    return plus(q, vor, D * Math.cos(a) * (u < 0.5 ? 0.35 : 1) + (u < 0.5 ? 0.005 * r * r : 0.005));
  };
  const grenze = 0.27;
  const farbe = X.ohren?.[s > 0 ? 0 : 1] ?? X.spitze ?? X.fell;
  N.flaeche(S, {
    us: [0, 0.14, grenze, 0.34, 0.41, 0.47, 0.53, 0.62, 0.78, 1], nv: 22, farbe: (u) => (u < grenze ? ROSA : farbe), flor: (col) => (col === ROSA ? 0.4 : 1),
    naht: (u, v) => [v * 0.2, Math.abs(u - grenze) * 0.11],
    dunkel: (q) => lerp(0.82, 1, smoothstep(0.1, 0.17, q[1])),
  });
}

/** Knopfaugen: ein farbiger Ring, darin die große dunkle Pupille mit zwei Lichtern. */
function augen(N, X) {
  for (const s of [-1, 1]) {
    const { p, n } = amKopf(s * AUGE.quer, AUGE.hoch);
    const m = { p: plus(p, n, 0.0012), n: eins(plus(n, [0, 0.05, 0.35])) };
    const r = AUGE.r;
    N.kuppe(m, r, r * 1.06, 0.0125, [[0.8, PAL.ink], [0.95, X.auge], [1, PAL.ink]], { seg: 26, fein: 4 });
    const q = eins(kreuz([0, 1, 0], m.n));
    const o = kreuz(m.n, q);
    const licht = (x, y, w) => {
      const z = 0.0125 * Math.sqrt(1 - x * x - y * y);
      const nn = eins(plus(plus(m.n.map((k) => (k * Math.sqrt(1 - x * x - y * y)) / 0.0125), q, x / r), o, y / r));
      N.kuppe({ p: plus(plus(plus(m.p, q, x * r), o, y * r), m.n, z + 0.0002), n: nn }, w, w, 0.0008, [[1, PAL.frame]], { seg: 12, fein: 1, tief: 0.0004 });
    };
    licht(0.26, 0.32, 0.0082);
    licht(-0.3, -0.3, 0.0038);
  }
}
/** Zu: zwei gestickte Bögen mit Wimpern. */
function lider(N, X) {
  const F = fadenFarbe(X);
  for (const s of [-1, 1]) {
    const bei = (x) => [s * AUGE.quer + s * x * 0.24, AUGE.hoch - 0.12 + 0.13 * x * x];
    strich(N, [-1, -0.5, 0, 0.5, 1].map(bei), 0.0031, F, { ab: 0.0015 });
    for (const x of [0.5, 1]) {
      const [q, h] = bei(x);
      strich(N, [[q, h], [q + s * 0.075, h - 0.075 + 0.05 * x]], 0.0021, F, { zwischen: 3, ab: 0.0015 });
    }
  }
}

// --- Rumpf, Beine, Schwanz ------------------------------------------------------------------------------------------------------
/** Die Rümpfe als Flächen; ruecken(l, w) – l von hinten (−1) nach vorn (1), w der Winkel um sie herum (0 auf dem Rücken) – gibt u und v. */
const RUMPF = {
  // ein praller Tropfen, unten breit
  sitzt: {
    S(u, v) {
      const [l, q] = [(u - 0.5) * Math.PI, v * TAU];
      const [c, s] = [Math.cos(l) ** 0.86, Math.sin(l)];
      const eng = 1 - 0.24 * s;
      return [0.109 * c * eng * Math.sin(q), 0.113 + s * (s > 0 ? 0.125 : 0.109), c * eng * Math.cos(q) * 0.098 - 0.006 + 0.012 * s];
    },
    ruecken: (l, w) => [0.52 + l * 0.34, 0.5 + w / TAU],
    bauch: oval(0.47, 0, 0.27, 0.145),
  },
  // eine kurze dicke Wurst
  steht: {
    S(u, v) {
      const [l, q] = [(u - 0.5) * Math.PI, v * TAU];
      const [c, s] = [Math.cos(l) ** 0.72, Math.sin(l)];
      return [0.09 * c * Math.sin(q), 0.158 + 0.012 * s + 0.083 * c * Math.cos(q), 0.158 * s - 0.004];
    },
    ruecken: (l, w) => [0.5 + l * 0.36, w / TAU],
    bauch: oval(0.55, 0.5, 0.36, 0.15),
  },
  // ein Laib Brot, unten flach
  liegt: {
    S(u, v) {
      const [l, q] = [(u - 0.5) * Math.PI, v * TAU];
      const [c, s] = [Math.cos(l) ** 0.72, Math.sin(l)];
      const h = Math.cos(q);
      return [0.115 * c * Math.sin(q), 0.075 + 0.004 * s + (h > 0 ? 0.092 : 0.07) * c * h, 0.158 * s - 0.015];
    },
    ruecken: (l, w) => [0.5 + l * 0.36, w / TAU],
    bauch: null,
  },
};

/**
 * Ein kurzes dickes Bein von a nach b, r0 und r1 dick, vor: die Richtung der Zehen. Am Ende die Pfote: andere Farbe, zwei gestickte Zehen
 * und unten Ballen aus Filz.
 */
function stummel(N, X, a, b, r0, r1, vor, { ballen = true } = {}) {
  const achse = minus(b, a);
  const L = laenge(achse);
  const d = eins(achse);
  const e = eins(minus(vor, d.map((q) => q * punkt(vor, d))));
  const f = kreuz(d, e);
  const flach = 0.62;
  const S = (u, v) => {
    const w = v * TAU;
    let r, z;
    if (u < 0.2) {
      const k = (u / 0.2) * (Math.PI / 2);
      [r, z] = [r0 * Math.sin(k), -r0 * 0.6 * Math.cos(k)];
    } else if (u < 0.6) {
      const k = (u - 0.2) / 0.4;
      [r, z] = [lerp(r0, r1, k * k * (3 - 2 * k)) - 0.0035 * Math.sin(k * Math.PI), k * (L - r1 * flach)];
    } else {
      const k = ((u - 0.6) / 0.4) * (Math.PI / 2);
      [r, z] = [r1 * Math.cos(k) ** 0.8, L - r1 * flach + r1 * flach * Math.sin(k)];
    }
    // (die Pfote ragt vorn etwas vor)
    const zeh = u > 0.4 ? 0.12 * r1 * smoothstep(0.4, 0.62, u) : 0;
    return plus(plus(plus(a, d, z), e, r * Math.cos(w) * (1 + 0.1 * smoothstep(0.3, 0.6, u)) + zeh), f, r * Math.sin(w));
  };
  const pfote = X.hell ?? X.spitze;
  const grenze = 0.44;
  N.flaeche(S, {
    us: [0, 0.1, 0.2, 0.32, grenze, 0.52, 0.6, 0.68, 0.76, 0.85, 0.93, 1], nv: 16, farbe: (u) => (u > grenze && pfote !== undefined ? pfote : X.fell),
    naht: pfote === undefined ? null : (u, v) => [v * TAU * r1 * 1.5, Math.abs(u - grenze) * L * 1.5],
    dunkel: (p) => lerp(0.84, 1, smoothstep(0, 0.6, laenge(minus(p, a)) / L)),
  });
  const sinn = aussen(S);
  const stelle = (u, v, ab) => {
    const n = senkrecht(S, u, v).map((q) => q * sinn);
    return { p: plus(S(u, v), n, ab), n };
  };
  for (const s of [-1, 1]) N.faden([0.64, 0.7, 0.76, 0.82].map((u) => stelle(u, s * 0.055, 0.0008)), 0.0016, fadenFarbe(X));
  if (!ballen) return;
  // auf der Sohle: ein großer Ballen, davor drei Zehen
  const sohle = (x, y) => {
    const r = Math.min(0.96, Math.hypot(x, y));
    const k = Math.acos(r ** 1.25);
    return { p: plus(plus(plus(a, d, L - r1 * flach + r1 * flach * Math.sin(k) - 0.0006), e, y * r1 * 1.1 + 0.12 * r1), f, x * r1), n: eins(plus(plus(d, e, y * 0.45), f, x * 0.45)) };
  };
  N.kuppe(sohle(0, -0.22), r1 * 0.44, r1 * 0.36, 0.003, [[1, ROSA_NASE]], { seg: 14, fein: 2, flor: 0.35, oben: e, tief: 0.003 });
  for (const [x, y] of [[-0.5, 0.36], [0, 0.55], [0.5, 0.36]]) N.kuppe(sohle(x, y), r1 * 0.19, r1 * 0.21, 0.003, [[1, ROSA_NASE]], { seg: 9, fein: 2, flor: 0.35, oben: e, tief: 0.003 });
}

function rumpf(N, X, wie) {
  const { S, ruecken, bauch } = RUMPF[wie];
  const hinten = wie === 'sitzt';
  const dunkel = (p) => lerp(0.8, 1, smoothstep(0.0, 0.09, p[1])) * (hinten ? 1 - 0.2 * smoothstep(0.17, 0.23, p[1]) : 1);
  N.flaeche(S, {
    nu: 18, nv: 26, farbe: X.fell, dunkel,
    // eine Naht den Rücken entlang und am Bauch zurück
    naht: (u, v, p) => [u * 0.42, Math.abs(p[0])],
  });
  if (bauch && X.hell !== undefined) N.flicken(S, bauch, X.hell, { na: 16, nb: 10, dunkel, feiner: 1.4 });
  const aufRuecken = (l, w, hl, hw, o = {}) => (a, b) => {
    const q = b * Math.max(0, 1 - a * a) ** (o.spitz ?? 0.5);
    return o.quer ? ruecken(l + q * hl, w + a * hw) : ruecken(l + a * hl, w + q * hw);
  };
  if (X.streif !== undefined) for (const [i, l] of [-0.62, -0.2, 0.22, 0.62].entries()) N.flicken(S, aufRuecken(l, 0, 0.1, [1.15, 1.35, 1.35, 1.1][i], { quer: true, spitz: 0.6 }), X.streif, { na: 16, nb: 4, dunkel, feiner: 2 });
  for (const [l, w, hl, hw, col] of X.flecken ?? []) N.flicken(S, aufRuecken(l, w, hl, hw), col, { na: 14, nb: 8, dunkel });
  const v = [0, 0, 1];
  if (wie === 'sitzt') {
    // die Hinterbeine nach vorn gestreckt, man sieht ihre Ballen; die linke Vorderpfote (die rechte: arm)
    for (const s of [-1, 1]) stummel(N, X, [s * 0.068, 0.043, 0.01], [s * 0.098, 0.043, 0.128], 0.041, 0.04, [0, 1, 0]);
    stummel(N, X, ARM.von, ARM.bis, 0.03, 0.03, v, { ballen: false });
  } else if (wie === 'liegt') {
    for (const s of [-1, 1]) {
      stummel(N, X, [s * 0.066, 0.04, 0.07], [s * 0.074, 0.032, 0.212], 0.034, 0.032, [0, 1, 0]);
      stummel(N, X, [s * 0.088, 0.045, -0.085], [s * 0.122, 0.034, 0.012], 0.044, 0.034, [0, 1, 0]);
    }
  }
  // das Schildchen in der Naht
  schildchen(N, S, ruecken(-0.55, wie === 'sitzt' ? 1.5 : 1.35));
}
function schildchen(N, S, [u, v]) {
  const n = senkrecht(S, u, v).map((q) => q * aussen(S));
  const p = S(u, v);
  const hoch = eins(minus([0, 1, 0], n.map((q) => q * n[1])));
  const quer = kreuz(hoch, n);
  const T = (a, b, dz) => plus(plus(plus(p, n, -0.004 + 0.024 * a), quer, 0.009 * b), hoch, -0.006 * a * a + dz);
  for (const [dz, r, farbe] of [[0.0008, 1, PAL.frame], [-0.0008, -1, PAL.frame]]) {
    const E = [[0, -1], [0, 1], [1, 1], [1, -1]].map(([a, b]) => N.ecke(T(a, b, dz), hoch.map((q) => q * r), farbe, 0.1));
    N.dreieck(E[0], E[1], E[2], r);
    N.dreieck(E[0], E[2], E[3], r);
  }
  N.kuppe({ p: T(0.55, 0, 0.0009), n: hoch }, 0.0042, 0.0042, 0.0006, [[1, PAL.brick]], { seg: 9, fein: 1, oben: n, tief: 0.0004 });
}

/** Der linke Arm, wenn sie sitzt: Schulter und Pfote. Den rechten kann sie heben. */
const ARM = { von: [0.056, 0.158, 0.036], bis: [0.037, 0.002, 0.108] };
/** Wo die Beine sitzen, wenn sie steht: rechts und links, vorn und hinten; so lang sind sie. */
const BEIN = { lang: 0.12, r0: 0.036, r1: 0.035 };
const BEINE = [[-1, 0.12, 0.098], [1, 0.12, 0.098], [-1, 0.12, -0.1], [1, 0.12, -0.1]];
const bein = (N, X) => stummel(N, X, [0, 0.012, 0], [0, -BEIN.lang, 0], BEIN.r0, BEIN.r1, [0, 0, 1]);

function schwanzStueck(N, X, bahn) {
  const n = bahn.length - 1;
  const auf = (t) => {
    const i = Math.min(n - 1, Math.floor(t * n));
    const q = t * n - i;
    const [a, b, c, d] = [bahn[Math.max(0, i - 1)], bahn[i], bahn[i + 1], bahn[Math.min(n, i + 2)]];
    return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q ** 3));
  };
  const S = (u, v) => {
    // an beiden Enden rund
    const t = clamp((u - 0.06) / 0.86, 0, 1);
    const p = auf(t);
    const d = eins(minus(auf(Math.min(1, t + 0.02)), auf(Math.max(0, t - 0.02))));
    const q = eins(kreuz(d, Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
    const o = kreuz(q, d);
    const ende = u < 0.06 ? 1 - u / 0.06 : u > 0.92 ? (u - 0.92) / 0.08 : 0;
    const r = p[3] * Math.sqrt(Math.max(0, 1 - ende * ende));
    const w = v * TAU;
    return plus(plus(plus(p, d, (u < 0.5 ? -1 : 1) * ende * p[3]), q, r * Math.cos(w)), o, r * Math.sin(w));
  };
  const felder = 28;
  const us = [0, 0.02, ...Array.from({ length: felder - 3 }, (_, i) => (i + 1) / felder), 0.92, 0.94, 0.957, 0.972, 0.985, 1];
  const spitze = X.spitze ?? X.hell;
  const ende = 21;
  const ringe = X.streif !== undefined ? [6, 7, 11, 12, 16, 17] : [];
  N.flaeche(S, {
    us, nv: 14,
    farbe: (u) => {
      const i = Math.floor(u * felder);
      return i >= ende && spitze !== undefined ? spitze : ringe.includes(i) ? X.streif : X.fell;
    },
    naht: (u, v) => [v * TAU * 0.025, spitze === undefined ? OHNE : Math.abs(u - ende / felder) * 0.33],
    dunkel: (p) => lerp(0.8, 1, smoothstep(0, 0.06, laenge(p))),
  });
}
const SCHWANZ = {
  // aufgestellt, oben ein Haken; und um sie herumgelegt
  hoch: (N, X) => schwanzStueck(N, X, [[0, -0.01, 0.03, 0.025], [0, 0.025, -0.035, 0.026], [0, 0.09, -0.062, 0.026], [0, 0.155, -0.05, 0.026], [0, 0.19, -0.012, 0.026]]),
  rund: (N, X) => schwanzStueck(N, X, [[0, 0.014, 0.03, 0.026], [0.05, 0.008, -0.022, 0.027], [0.12, 0.006, -0.012, 0.027], [0.16, 0.006, 0.05, 0.027], [0.16, 0.006, 0.12, 0.027]]),
};

/** Wohin Kopf und Schwanz bei jeder Haltung kommen (y, z; y, z des Schwanzes). */
const SITZ = {
  steht: { kopf: [0.232, 0.128], schwanz: ['hoch', 0.19, -0.14] },
  sitzt: { kopf: [0.232, 0.012], schwanz: ['rund', 0.022, -0.09] },
  liegt: { kopf: [0.078, 0.128], schwanz: ['rund', 0.022, -0.15] },
};
/** So hoch sind ihre Augen in jeder Haltung. */
export const KATZENAUGEN = Object.fromEntries(Object.entries(SITZ).map(([n, S]) => [n, S.kopf[0] + KOPF.y]));

/**
 * Baut eine Katze in diesen Farben, nach jedem Stück ein yield (xxl/raten.js): { root, haltung(name) – 'steht', 'sitzt' oder 'liegt', stelle({ schau: [quer, hoch] (rad), zu – schließt
 * die Augen (0 … 1), gang – Winkel der Beine, wenn sie läuft, streckt (0 … 1): vorn tief, hinten hoch, fliegt (−1 … 1): sie springt hinauf
 * oder hinunter, pfote (0 … 1): sie sitzt und hebt die rechte, schwanz (rad) }), kopf – der Ort für alles, was sie im Blick hat }.
 */
export function* katzeRaten(core, X, name = 'Katze') {
  const teil = function* (fn, fuss) {
    const N = new Naehzeug(fuss);
    fn(N, X);
    yield;
    return N.fertig(core);
  };
  const root = new THREE.Group();
  root.name = name;
  const leib = new THREE.Group();
  const k = new THREE.Group();
  k.rotation.order = 'YXZ';
  const auf_ = yield* teil(augen);
  const zu_ = yield* teil(lider);
  auf_.castShadow = zu_.castShadow = false;
  k.add(yield* teil(kopf), auf_, zu_);
  const rumpfe = {};
  for (const n of Object.keys(RUMPF)) leib.add((rumpfe[n] = yield* teil((N, F) => rumpf(N, F, n), 0)));
  const schwanz = {};
  for (const [n, fn] of Object.entries(SCHWANZ)) leib.add((schwanz[n] = yield* teil(fn, n === 'rund' ? -0.022 : undefined)));
  const vorlage = yield* teil(bein, -BEIN.lang);
  const beine = BEINE.map(([s, y, z]) => {
    const g = vorlage.clone();
    g.position.set(s * 0.05, y, z);
    leib.add(g);
    return g;
  });
  // der rechte Arm im Sitzen, an seiner Schulter
  const { von, bis } = ARM;
  const arm = yield* teil((N, F) => stummel(N, F, [0, 0, 0], minus(bis, von).map((q, i) => (i ? q : -q)), 0.03, 0.03, [0, 0, 1]), -von[1]);
  arm.position.set(-von[0], von[1], von[2]);
  leib.add(arm);
  leib.add(k);
  root.add(leib);
  let wie = '';
  const katze = {
    root, kopf: k, farben: X,
    get wie() {
      return wie;
    },
    haltung(n) {
      if (wie === n) return;
      wie = n;
      const S = SITZ[n];
      for (const [m, g] of Object.entries(rumpfe)) g.visible = m === n;
      for (const [m, g] of Object.entries(schwanz)) g.visible = m === S.schwanz[0];
      for (const g of beine) g.visible = n === 'steht';
      arm.visible = n === 'sitzt';
      schwanz[S.schwanz[0]].position.set(0, S.schwanz[1], S.schwanz[2]);
    },
    stelle({ schau = [0, 0], schief = 0, zu = 0, gang = null, streckt = 0, fliegt = null, pfote: hebt = 0, schwanz: wedelt = 0, atmet = 0 } = {}) {
      const S = SITZ[wie];
      auf_.visible = zu < 0.6;
      auf_.scale.y = 1 - 0.75 * smoothstep(0, 0.6, zu);
      auf_.position.y = AUGE_Y * (1 - auf_.scale.y);
      zu_.visible = !auf_.visible;
      leib.rotation.x = 0;
      leib.position.set(0, 0, 0);
      leib.scale.y = 1 + 0.012 * atmet;
      let nick = 0;
      if (wie === 'steht') {
        const [vl, vr, hl, hr] = beine;
        for (const g of beine) g.rotation.x = 0;
        if (gang !== null) {
          // über Kreuz, wie Katzen gehen
          vl.rotation.x = hr.rotation.x = 0.6 * Math.sin(gang);
          vr.rotation.x = hl.rotation.x = -0.6 * Math.sin(gang);
          leib.position.y = 0.008 * Math.abs(Math.cos(gang));
        }
        if (fliegt !== null) {
          leib.rotation.x = -0.75 * fliegt;
          vl.rotation.x = vr.rotation.x = -0.95;
          hl.rotation.x = hr.rotation.x = 0.95;
          nick = 0.5 * fliegt;
        }
        if (streckt) {
          // sie schiebt die Vorderbeine weit vor und streckt den Po hoch; die Hinterpfoten bleiben am Boden
          const a = 0.44 * streckt;
          leib.rotation.x = a;
          const [, y, z] = BEINE[2];
          leib.position.set(0, y - (y * Math.cos(a) - z * Math.sin(a)), -0.03 * streckt);
          hl.rotation.x = hr.rotation.x = -a;
          vl.rotation.x = vr.rotation.x = -a - 1.32 * streckt;
          nick = -0.62 * streckt;
        }
      }
      arm.rotation.set(-2.0 * hebt, 0, -0.85 * hebt);
      k.position.set(0, S.kopf[0], S.kopf[1]);
      k.rotation.set(clamp(-schau[1], -0.7, wie === 'liegt' ? 0.12 : 0.5) + nick, clamp(schau[0], -1.25, 1.25), schief);
      const g = schwanz[S.schwanz[0]];
      if (S.schwanz[0] === 'hoch') g.rotation.set(fliegt === null ? 0 : -0.9, 0, 0.5 * wedelt);
      else g.rotation.set(0, 0.16 * wedelt, 0);
    },
  };
  katze.haltung('sitzt');
  katze.stelle();
  return katze;
}
const AUGE_Y = amKopf(AUGE.quer, AUGE.hoch).p[1];
