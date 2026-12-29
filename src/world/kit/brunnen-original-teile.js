// Bauteile der Originale (brunnen-originale.js, brunnen-originale2.js): Stufen, vieleckige und gelappte Becken, Gitter,
// Säulen, Delfine, Reliefs. Alle Höhen in Metern über dem Platz, +z weist zum Wagen, das Pflaster liegt bei 0,1.
import { KUPPEL } from '../../curve.js';
import { CITY, PAL, dachbelag } from './citycore.js';
import { TAU, STONE, IRON, SURF, FLOOR, basin, bowl, mask, statueRecol } from './brunnen-formen.js';
import { kreis, bogen } from './brunnen-bauteile.js';
import { blossom } from './parts.js';

const { PI, sin, cos } = Math;
export const GRUEN = 0x4d7a5e; // grün gestrichenes Gusseisen
export const BRONZE = 0x8a6038;

/** fn ohne das Umfärben des Ortssteins bauen (bemalte und farbige Teile). */
export function roh(b, fn) {
  const rc = b.recol;
  b.recol = null;
  fn();
  b.recol = rc;
}
/** fn baut ein Dach in dieser Farbe: Schiefer und Ziegel bekommen ihre Platten, Blech bleibt glatt, und im Winter liegt Schnee darauf. */
export const dachhaut = (b, farbe, fn) => b.dach(fn, farbe === 'kuppel' ? KUPPEL : dachbelag(farbe));
/** fn ganz in Bronze, Patina oder hellem Stein bauen (Fassungen wie bei den Figuren). */
export function erz(b, mat, fn) {
  const rc = b.recol;
  b.recol = statueRecol(mat, STONE, PAL.red);
  fn();
  b.recol = rc;
}

// Vielecke zeigen nach vorn eine Seite, n = 0 ist rund
const eck = (n, b) => (n ? { seg: n, facet: true, a0: PI / n, a1: PI / n + TAU } : { seg: b.lod ? 20 : 44 });

/** Stufen von außen nach innen (Radien), jede h hoch, ab dem Pflaster. Gibt die Höhe der obersten zurück. */
export function stufen(b, n, radien, h = 0.15, o = {}) {
  let y = 0.09;
  for (const r of radien) {
    b.F.lathe(0, y, 0, [[r, 0], [r, h - 0.03], [r - 0.03, h]], o.col ?? STONE, { ...eck(n, b), sz: o.sz, ks: [0.76, 0.92, 1] });
    y += h;
  }
  return y;
}

/** Becken mit Außenradius r auf Höhe y0, Wasser bei wy. o: n Ecken, sz, z, col, t (Randbreite). Gibt den Wasserradius zurück. */
export function wanne(b, r, y0, wy, o = {}) {
  const { n = 0, sz = 1, z = 0, col = STONE, t = 0.21 } = o;
  const h = wy + 0.03 - y0;
  const seg = n || (b.lod ? 20 : 48);
  const rw = basin(b, 0, y0, z, r, h, { n, sz, t, col, seg, depth: Math.min(h - 0.06, 0.4) });
  b.W.pool(0, wy, z, rw, SURF, { sz, seg, a0: n ? PI / n : 0, hit: r * 0.6, rings: 0.8 });
  return rw;
}

/** An jeder der n Seiten eines Vielecks (Umkreis r) steht fn(i, Breite der Seite) mit dem Blick nach außen. */
export function seiten(b, n, r, fn, phase = 0) {
  kreis(n, r * cos(PI / n), (x, z, a, i) => b.at(x, 0, z, a, () => fn(i, 2 * r * sin(PI / n))), phase);
}
/** An jeder der n Ecken (sie liegen neben der vorderen Seite). */
export const ecken = (b, n, r, fn) => kreis(n, r, (x, z, a, i) => b.at(x, 0, z, a, () => fn(i)), PI / n);

/**
 * Gelapptes Becken: k Bögen vom Radius rl um Punkte im Abstand d. Mauer, Rand, Boden und Wasser folgen derselben Linie.
 * phase dreht die Bögen (0: ein Bogen zeigt nach vorn). Gibt die Mittellinie des Rands zurück, fünf Punkte je Bogen.
 */
export function passbecken(b, k, d, rl, y0, wy, o = {}) {
  const { col = STONE, t = 0.24, phase = 0 } = o;
  const { F } = b;
  const h = wy + 0.03 - y0;
  const s = sin(PI / k);
  const c = cos(PI / k);
  const linie = (r) => {
    const T = d * c + Math.sqrt(Math.max(0, r * r - d * d * s * s));
    return [T, Math.atan2(T * s, T * c - d)];
  };
  const seg = b.lod ? 6 : 14;
  const [tk, am] = linie(rl);
  const prof = [[rl + 0.06, 0], [rl + 0.06, h * 0.16], [rl, h * 0.24], [rl, h - 0.14], [rl + 0.06, h - 0.09], [rl + 0.06, h], [rl - t, h], [rl - t, Math.max(0.05, h - 0.4)]];
  const ri = rl - t - 0.01;
  if (ri <= d * s) throw new Error(`passbecken: Bögen mit ${rl} m Radius treffen sich innen nicht`);
  const [ti, ai] = linie(ri);
  // Eckpunkte: Mitte, die k Bogenmitten, dann der Rand. Jeder kennt seinen Abstand zur Mauer (Schaum am Rand)
  const ecke = [[0, 0, ti]];
  kreis(k, d, (x, z) => ecke.push([x, z, ri]), phase);
  kreis(k, d, (x, z, a) => {
    F.lathe(x, y0, z, prof, col, { seg, a0: a - am, a1: a + am, top: false, ks: [0.78, 0.88, 0.94, 1, 1, 1.05, 0.9, 0.82] });
    for (let i = 0; i < seg; i++) {
      const w = a - ai + (2 * ai * i) / seg;
      ecke.push([x + sin(w) * ri, z + cos(w) * ri, 0]);
    }
  }, phase);
  // Pfeiler in den Winkeln zwischen den Bögen
  kreis(k, tk - t * 0.35, (x, z) => F.cyl(x, y0, z, t * 0.95, t * 0.85, h + 0.05, col, { seg: 10 }), phase + PI / k);
  const n = k * seg;
  const am1 = (j) => 1 + k + (j % n);
  const idx = [];
  for (let i = 0; i < k; i++) {
    for (let j = 0; j < seg; j++) idx.push(1 + i, am1(i * seg + j), am1(i * seg + j + 1));
    idx.push(0, 1 + i, am1((i + 1) * seg), 0, am1((i + 1) * seg), 1 + ((i + 1) % k));
  }
  const yb = y0 + Math.max(0.05, h - 0.4);
  F.mesh(ecke.flatMap(([x, z]) => [x, yb, z]), null, idx, FLOOR, {});
  b.W.poolNetz(0, wy, 0, ecke, idx, Math.max(ri, ti), SURF, { hit: o.hit ?? d, rings: 0.8 });
  // Mitte des Rands als Linie, m Punkte je Bogen: darauf steht das Gitter in Bamberg
  const rm = rl - t / 2 + 0.03;
  const [, al] = linie(rm);
  const m = 5;
  const mitte = [];
  kreis(k, d, (x, z, a) => {
    for (let i = 0; i < m; i++) mitte.push([x + sin(a - al + (2 * al * i) / m) * rm, z + cos(a - al + (2 * al * i) / m) * rm]);
  }, phase);
  return mitte;
}

/**
 * Gitter aus Schmiedeeisen entlang der geschlossenen Linie pts = [[x, z], …], Fuß y, Höhe h. o.gold: goldene Spitzen,
 * o.dicht: Meter je Stab, o.ranken: Ringe in jedem Feld, o.jeder: nur jede so vielte Ecke trägt einen Pfosten.
 */
export function zaunLinie(b, pts, y, h, o = {}) {
  const { F, G } = b;
  const dicht = o.dicht ?? 0.24;
  const spitze = o.gold ? CITY.gold : IRON;
  roh(b, () => pts.forEach(([x0, z0], i) => {
    const [x1, z1] = pts[(i + 1) % pts.length];
    const w = Math.hypot(x1 - x0, z1 - z0);
    b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0), () => {
      for (const yy of [y + 0.1, y + h - 0.13]) F.box(0, yy, 0, w, 0.035, 0.035, IRON, { bottom: true });
      const m = b.lod ? 2 : Math.max(2, Math.round(w / dicht));
      for (let j = 1; j < m; j++) {
        const x = (j / m - 0.5) * w;
        F.box(x, y, 0, 0.022, h, 0.022, IRON);
        if (!b.lod && (o.gold || j % 2)) G.ball(x, y + h, 0, 0.034, spitze, { ws: 5, hs: 3, sy: 1.7 });
      }
      if (o.ranken && !b.lod) for (const k of w > 0.9 ? [-1, 1] : [0]) b.xf([k * w * 0.22, y + h * 0.52, 0], [PI / 2, 0, 0], 1, () => F.torus(0, 0, 0, h * 0.17, 0.018, spitze, { seg: 14, tube: 4 }));
    });
    if (i % (o.jeder ?? 1)) return;
    F.box(x0, y, z0, 0.06, h + 0.06, 0.06, IRON);
    G.ball(x0, y + h + 0.1, z0, 0.058, spitze, { ws: 8, hs: 5 });
  }));
}
/** Dasselbe Gitter um ein Vieleck mit n Ecken (Umkreis r). */
export function zaun(b, n, r, y, h, o = {}) {
  const pts = [];
  kreis(n, r, (x, z) => pts.push([x, z]), -PI / n);
  zaunLinie(b, pts, y, h, o);
}

/** Säule mit Fuß und Kapitell von y bis y + h. o.kap: Farbe des Kapitells, o.n: vieleckig, o.aus: Ausladung oben. */
export function schaft(b, y, r0, r1, h, col = STONE, o = {}) {
  const aus = o.aus ?? 1.6;
  const kap = o.kap ?? col;
  const kh = o.kh ?? 0.34;
  b.F.lathe(o.x ?? 0, y, o.z ?? 0, [[r0 * 1.5, 0], [r0 * 1.5, 0.11], [r0 * 1.14, 0.2], [r0, 0.29], [r1, h - kh], [r1 * 1.16, h - kh + 0.05], [r1 * aus, h - 0.09], [r1 * aus, h]], [o.fuss ?? col, o.fuss ?? col, o.fuss ?? col, col, kap, kap, kap], { ...(o.n ? { seg: o.n, facet: true, a0: PI / o.n, a1: PI / o.n + TAU } : { seg: b.lod ? 10 : 20 }), ks: [0.8, 0.9, 1, 1, 1, 0.92, 1, 1.05] });
}

/** Vierkantiger Pfeiler (Seitenlänge w unten, w1 oben) mit Fuß- und Deckplatte. */
export function pfeiler(b, y, w, w1, h, col = STONE, o = {}) {
  const { F } = b;
  const x = o.x ?? 0;
  const z = o.z ?? 0;
  F.box(x, y, z, w * 1.22, 0.16, w * 1.22, col, { k: 0.86 });
  F.frust(x, y + 0.16, z, w, w, w1, w1, h - 0.34, col);
  F.box(x, y + h - 0.18, z, w1 * 1.18, 0.08, w1 * 1.18, col, { k: 0.93, bottom: true });
  F.box(x, y + h - 0.1, z, w1 * (o.aus ?? 1.32), 0.1, w1 * (o.aus ?? 1.32), col, { bottom: true });
}

/** Maske im Abstand r auf der Höhe y, die in Richtung a speit und auf wy trifft. */
export function speier(b, a, r, y, s, wy, v, col = STONE) {
  b.at(sin(a) * r, 0, cos(a) * r, a, () => mask(b, 0, y, 0, s, col));
  bogen(b, [sin(a) * (r + 0.16 * s), y - 0.03 * s, cos(a) * (r + 0.16 * s)], [sin(a) * v, 0.12, cos(a) * v], wy, 0.03);
}

/** Delfin, Kopf vorn (+z) unten, der Schwanz steigt hinten auf; etwa s Meter hoch. */
export function delfin(b, x, y, z, ry, s, mat = 'dunkel') {
  erz(b, mat, () => b.xf([x, y, z], [0, ry, 0], s, () => b.organisch(() => {
    const { F } = b;
    const P = [[0.17, 0.4, 0.13], [0.2, 0.17, 0.19], [0.3, -0.08, 0.17], [0.5, -0.2, 0.12], [0.72, -0.17, 0.075], [0.88, -0.05, 0.045]];
    P.forEach(([py, pz, r], i) => {
      F.ball(0, py, pz, r, grau(176), { ws: b.lod ? 5 : 9, hs: b.lod ? 3 : 5 });
      if (i) F.rod([0, P[i - 1][0], P[i - 1][1]], [0, py, pz], P[i - 1][2] * 0.98, grau(176), { r1: r * 0.98, seg: b.lod ? 5 : 9 });
    });
    F.ball(0, 0.14, 0.53, 0.075, grau(176), { ws: 7, hs: 4, sy: 0.6, sz: 1.5 });
    for (const k of [-1, 1]) {
      F.ball(k * 0.13, 0.95, 0.01, 0.13, grau(200), { ws: 7, hs: 4, sy: 0.35, sz: 0.6 });
      F.ball(k * 0.2, 0.15, 0.12, 0.11, grau(200), { ws: 7, hs: 4, sy: 0.3, sz: 0.7 });
      F.ball(k * 0.085, 0.24, 0.44, 0.026, CITY.ink, { ws: 5, hs: 3 });
    }
  })));
}

/** Helligkeit eines Metallteils von 0 bis 255: Den Farbton bringt erst erz() dazu. */
export const grau = (v) => v * 0x10101;

/** Blumenkranz: n Büsche mit Blüten auf Höhe y im Kreis r. */
export function blumenkranz(b, n, r, y, o = {}) {
  roh(b, () => kreis(n, r, (x, z, a, i) => {
    const zz = z * (o.sz ?? 1);
    b.F.ball(x, y + 0.05, zz, o.g ?? 0.17, CITY.leaf, { sy: 0.66, ws: 7, hs: 4 });
    if (!b.lod) blossom(b, x, y + 0.13, zz, 0.1, [PAL.red, PAL.chalk, PAL.roeschen[1], PAL.gold][i % 4]);
  }, o.phase ?? 0));
}

/** Flache Schale mit eigenem Profil: Radius r, Höhe h. Gibt die Wasserhöhe zurück. */
export function teller(b, y, r, h, col = STONE, o = {}) {
  const x = o.x ?? 0;
  const z = o.z ?? 0;
  b.F.lathe(x, y, z, [[r * 0.24, 0], [r * 0.7, h * 0.3], [r * 0.96, h * 0.72], [r, h], [r * 0.93, h], [r * 0.88, h * 0.72], [0.05, h * 0.66]], [col, col, col, col, col, FLOOR], { seg: b.lod ? 16 : 40, bottom: true, ks: [0.74, 0.84, 0.95, 1.04, 1, 0.9, 0.9] });
  const wy = y + h * 0.88;
  b.W.pool(x, wy, z, r * 0.9, SURF, { hit: r * 0.5, seg: b.lod ? 16 : 36, c: [x, z] });
  return wy;
}
export { bowl };

/** Rosette oder Schildchen als flaches Relief an einer Wand (Blick +z). */
export function rosette(b, x, y, z, r, col = STONE) {
  b.xf([x, y, z], [PI / 2, 0, 0], 1, () => b.F.torus(0, 0, 0, r, r * 0.22, col, { seg: 12, tube: 4 }));
  b.F.ball(x, y, z, r * 0.42, col, { ws: 7, hs: 4, sz: 0.6 });
}
/** Zwei Figürchen in flachem Relief auf einer Tafel w × h, Unterkante y. */
export function relief(b, y, w, h, col = STONE, i = 0) {
  const { F } = b;
  F.box(0, y, 0.012, w, h, 0.045, col, { k: 0.88, bottom: true });
  for (const k of [-1, 1]) {
    const x = k * w * (0.21 + 0.03 * ((i + (k > 0 ? 1 : 0)) % 3));
    F.ball(x, y + h * 0.33, 0.045, h * 0.24, col, { ws: 7, hs: 4, sy: 1.25, sz: 0.32 });
    F.ball(x + k * h * 0.05 * (i % 2 ? 1 : -1), y + h * 0.75, 0.05, h * 0.14, col, { ws: 7, hs: 4, sz: 0.5 });
    F.rod([x, y + h * 0.5, 0.05], [x + (i % 2 ? 1 : -1) * h * 0.33, y + h * (0.42 + 0.1 * (i % 3)), 0.055], h * 0.05, col, { seg: 5, caps: true });
  }
}
/** Wappenschild auf einer Wand (Blick +z), Mitte (x, y), Höhe h. */
export function wappen(b, x, y, z, h, col = STONE) {
  const w = h * 0.4;
  b.F.extrude([[x - w, y + h / 2], [x - w, y - h * 0.05], [x - w * 0.6, y - h * 0.36], [x, y - h / 2], [x + w * 0.6, y - h * 0.36], [x + w, y - h * 0.05], [x + w, y + h / 2]].reverse(), z - 0.02, z + 0.05, col);
}

/**
 * Wasser in beliebiger Form auf Höhe y: Punkte [x, z] und Dreiecke (von oben gegen den Uhrzeigersinn). Den Abstand jedes Punkts
 * zum Beckenrand (Kanten, die nur zu einem Dreieck gehören) misst sie selbst, danach färbt der Shader. Dafür wird das Netz
 * einmal feiner: Der Grat zwischen zwei Ufern liegt sonst zu tief.
 */
export function wasserNetz(b, y, punkte, dreiecke, o = {}) {
  const pts = [...punkte];
  const wie = new Map();
  const kante = (p, q) => (p < q ? `${p},${q}` : `${q},${p}`);
  for (let i = 0; i < dreiecke.length; i += 3) {
    const [p, q, r] = dreiecke.slice(i, i + 3);
    for (const k of [kante(p, q), kante(q, r), kante(r, p)]) wie.set(k, (wie.get(k) ?? 0) + 1);
  }
  const rand = [...wie].filter(([, n]) => n === 1).map(([k]) => k.split(',').flatMap((i) => punkte[i]));
  const weit = ([x, z]) => Math.min(...rand.map(([ax, az, bx, bz]) => {
    const [dx, dz] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - t * dx, z - az - t * dz);
  }));
  const mitten = new Map();
  const mitte = (p, q) => {
    const k = kante(p, q);
    if (!mitten.has(k)) mitten.set(k, pts.push([(pts[p][0] + pts[q][0]) / 2, (pts[p][1] + pts[q][1]) / 2]) - 1);
    return mitten.get(k);
  };
  const idx = [];
  const fein = (p, q, r) => {
    const [a, c, d] = [mitte(p, q), mitte(q, r), mitte(r, p)];
    idx.push(p, a, d, a, q, c, d, c, r, a, c, d);
  };
  for (let i = 0; i < dreiecke.length; i += 3) {
    const [p, q, r] = dreiecke.slice(i, i + 3);
    if ([p, q, r].some((k) => weit(pts[k]) > 0.001)) { fein(p, q, r); continue; }
    // (in einer Ecke liegen alle drei Punkte am Rand)
    const m = pts.push([(pts[p][0] + pts[q][0] + pts[r][0]) / 3, (pts[p][1] + pts[q][1] + pts[r][1]) / 3]) - 1;
    fein(p, q, m); fein(q, r, m); fein(r, p, m);
  }
  const ecken3 = pts.map((e) => [...e, weit(e)]);
  b.W.poolNetz(0, y, 0, ecken3, idx, Math.max(...ecken3.map((e) => e[2])), SURF, o);
}

/** Wasser in einem Umriss (gegen den Uhrzeigersinn), den man von mitte aus ganz sieht. */
export function wasserUmriss(b, y, eckig, mitte, o = {}) {
  // (lange Seiten in Stücke, damit der Abstand auch vor ihrer Mitte stimmt)
  const umriss = eckig.flatMap(([x, z], i) => {
    const [qx, qz] = eckig[(i + 1) % eckig.length];
    const m = Math.ceil(Math.hypot(qx - x, qz - z) / 1);
    return Array.from({ length: m }, (_, k) => [x + ((qx - x) * k) / m, z + ((qz - z) * k) / m]);
  });
  const n = umriss.length;
  const ringe = b.lod ? [1, 0.6] : [1, 0.84, 0.55, 0.3];
  const punkte = [mitte, ...ringe.flatMap((f) => umriss.map(([x, z]) => [mitte[0] + (x - mitte[0]) * f, mitte[1] + (z - mitte[1]) * f]))];
  const idx = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    ringe.forEach((_, r) => {
      const [p, q] = [1 + r * n + i, 1 + r * n + j];
      if (r === ringe.length - 1) idx.push(0, p, q);
      else idx.push(p, q, q + n, p, q + n, p + n);
    });
  }
  wasserNetz(b, y, punkte, idx, o);
}

/** Wasser in einem Stück eines Rings von r0 bis r1, von a0 bis a1 (0 = vorn, wächst nach rechts). */
export function wasserRing(b, y, r0, r1, a0, a1, o = {}) {
  const rand = (r1 - r0) / 2 / r1; // (an den Enden so weit vom Ufer wie die Mitte)
  const m = Math.max(1, Math.round((a1 - a0) * (b.lod ? 2.5 : 7)));
  const winkel = [a0, ...Array.from({ length: m + 1 }, (_, i) => a0 + rand + ((a1 - a0 - 2 * rand) * i) / m), a1];
  const idx = [];
  winkel.forEach((_, i) => { if (i) for (const r of [0, 1]) idx.push(i * 3 - 3 + r, i * 3 - 2 + r, i * 3 + 1 + r, i * 3 - 3 + r, i * 3 + 1 + r, i * 3 + r); });
  wasserNetz(b, y, winkel.flatMap((a) => [r0, (r0 + r1) / 2, r1].map((r) => [r * sin(a), r * cos(a)])), idx, o);
}
