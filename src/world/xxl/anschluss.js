// Die Anlagen der Anschlussstellen (Plan: anschlussplan.js) in der Welt: Querstraße bzw. kreuzende Autobahn auf
// Dämmen, die Brücke über die gezeichnete Autobahn, Rampen und Schleifen der Gegenrichtung, Schutzplanken auf den
// Dämmen, Markierungen, Lichtmasten. Alles hängt im Rahmen der gezeichneten Autobahn (wie junction.js) und kommt und
// geht mit ihr; der Bezugspunkt einer Anlage ist die Mitte der Brücke (z = −(s − sc)).
import * as THREE from 'three';
import { W, LICHTKARTE } from '../../curve.js';
import { GeoBuf, ASPHALT_TILE } from './roadkit.js';
import { sweep, box, rod, bar, move, fuseRaten, tone, blend } from '../kit/shapes.js';
import { makeKit } from '../kit/citycore.js';
import { frei } from '../kit/stil.js';
import { LICHT } from './lichtkarte.js';
import { anschluesseOf, alongOf, DECK_Y, DAM, OPP_EDGE, CROSS_AB_GAP, WIDTH } from './anschlussplan.js';
import { NAH } from './raten.js';
import { UNTER_Y } from './ground.js';
import { nurImBlick } from '../blickfeld.js';

/** So weit vor bzw. hinter dem Spieler wird eine Anlage gebaut bzw. behalten (Meter längs). */
const BUILD_AHEAD = 2100;
const KEEP_BEHIND = 500;
const UNDER = 0xaea2de; // Unterseiten: dorthin kommt nur Licht vom Boden (wie die Brücken der Szenerie)
const POST = 0x8e9398;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Linienzug der Markierung ([x, y, s], …) mit halber Breite hw, Strich/Periode, ab along0 Metern. */
function markLine3(marks, pts, hw, dash, period, sRef, along0 = 0) {
  const pad = 0.06;
  let along = along0;
  let prev = null;
  for (let i = 0; i < pts.length; i++) {
    const [x, y, s] = pts[i];
    if (i > 0) along += Math.hypot(x - pts[i - 1][0], s - pts[i - 1][2]);
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const ds = b[2] - a[2];
    const L = Math.hypot(dx, ds) || 1;
    const nx = -ds / L;
    const ns = dx / L;
    const w = hw + pad;
    const l = marks.vert(x + nx * w, y + 0.012, -(s + ns * w - sRef), 0, 1, 0);
    marks.markAttr(along, w, hw, 0, dash, period);
    const r = marks.vert(x - nx * w, y + 0.012, -(s - ns * w - sRef), 0, 1, 0);
    marks.markAttr(along, -w, hw, 0, dash, period);
    if (prev) {
      // Vorderseite nach oben
      marks.quad(prev[0], prev[1], r, l);
    }
    prev = [l, r];
  }
}

/** Viereck mit Vorderseite nach oben (für Flächen, die steigen: Normalen aus den Ecken). */
function quadUp(buf, a, b, c, d) {
  const P = buf.pos;
  const ax = P[a * 3];
  const az = P[a * 3 + 2];
  const cr = (P[b * 3] - ax) * (P[c * 3 + 2] - az) - (P[b * 3 + 2] - az) * (P[c * 3] - ax);
  if (cr < 0) buf.quad(a, b, c, d);
  else buf.quad(a, d, c, b);
}

/**
 * Ein Strang des Plans: Asphalt, Bankett und Damm (Gras), Randlinien, Mittellinie, Schutzplanken auf dem Damm.
 * B: Puffer {asph, under, grass, marks, yellow, rails, posts}; sRef: Bezug längs; ctx: {sc, x0, x1 (Brücke), kreuz, yellow}.
 */
function strandInto(B, c, sRef, ctx) {
  const P = c.pts;
  const n = P.length;
  const d = alongOf(P);
  const L = d[n - 1];
  const asph = c.kind === 'rampe' ? B.under : B.asph;
  const tile = ASPHALT_TILE;
  const z = (s) => -(s - sRef);
  // Seite, die an einer verjüngten Stelle fest bleibt: an der Autobahn die zur Fahrbahn, an der Querstraße die zu ihr
  const keepAt = (i) => {
    const p = P[i];
    const j = Math.min(Math.max(i, 1), n - 1);
    const ts = P[j][0] - P[j - 1][0];
    const tx = P[j][1] - P[j - 1][1];
    // linke Normale (ls, lx) = (tx, −ts)
    const ls = tx;
    const lx = -ts;
    if (p[2] < 1 && p[1] > OPP_EDGE - 15) return Math.sign(lx) || 1;
    const target = ctx.kreuz ? ctx.sc + Math.sign(p[0] - ctx.sc) * (CROSS_AB_GAP / 2) : ctx.sc;
    return Math.sign((target - p[0]) * ls) || 1;
  };
  const k0 = keepAt(0);
  const k1 = keepAt(n - 1);
  const [t0, t1] = c.taper || [0, 0];
  // je Punkt: Mitte (verschoben an Verjüngungen), linke Normale, Breite
  const rows = [];
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)];
    const b = P[Math.min(n - 1, i + 1)];
    let ts = b[0] - a[0];
    let tx = b[1] - a[1];
    const l = Math.hypot(ts, tx) || 1;
    ts /= l;
    tx /= l;
    const ls = tx;
    const lx = -ts;
    let f = 1;
    let keep = 0;
    if (t0 > 0 && d[i] < t0) {
      f = d[i] / t0;
      keep = k0;
    }
    if (t1 > 0 && L - d[i] < t1) {
      f = Math.min(f, (L - d[i]) / t1);
      keep = k1;
    }
    f = clamp(f, 0, 1);
    const w = Math.max(c.w * f, 0.02);
    const sh = keep * (c.w - w) / 2;
    const p = P[i];
    const onBridge = c.kind !== 'rampe' && Math.abs(p[0] - ctx.sc) < 20 && p[1] > ctx.x0 && p[1] < ctx.x1;
    const row = { s: p[0] + ls * sh, x: p[1] + lx * sh, y: p[2], ls, lx, w, f, keep, onBridge, along: d[i] };
    // Damm und Planke beginnen genau am Ende der Brücke, nicht erst am nächsten Punkt der Linie (bis 2,3 m weiter: durch
    // den Spalt neben den Böschungskegeln sah man den Himmel)
    const vor = rows[rows.length - 1];
    if (vor && vor.onBridge !== onBridge) {
      const xe = Math.max(vor.x, row.x) > ctx.x1 ? ctx.x1 : ctx.x0;
      const t = (xe - vor.x) / (row.x - vor.x);
      const zw = (k) => vor[k] + (row[k] - vor[k]) * t;
      rows.push({ ...row, s: zw('s'), x: xe, y: zw('y'), w: zw('w'), f: zw('f'), along: zw('along'), onBridge: false });
    }
    rows.push(row);
  }
  // Asphalt. Oben am Damm mündet die Rampe unter dem Asphalt der Querstraße und liegt dort tiefer (UNTER_Y), unten an der
  // Autobahn nicht: Dort läuft deren Bankett unter ihr durch
  let prev = null;
  for (const r of rows) {
    const hw = r.w / 2;
    const y = c.kind === 'rampe' ? r.y + UNTER_Y * clamp(r.y, 0, 1) : r.y;
    const ax = r.x + r.lx * hw;
    const as = r.s + r.ls * hw;
    const bx = r.x - r.lx * hw;
    const bs = r.s - r.ls * hw;
    const A = asph.vert(ax, y, z(as), 0, 1, 0, ax / tile, (as - sRef) / tile);
    const Bv = asph.vert(bx, y, z(bs), 0, 1, 0, bx / tile, (bs - sRef) / tile);
    if (prev) quadUp(asph, prev[0], prev[1], Bv, A);
    prev = [A, Bv];
  }
  // Bankett und Damm je Seite (σ = +1 links, −1 rechts); nicht auf der Brücke, an der Autobahn nicht über ihren Rand
  for (const sg of [1, -1]) {
    let pr = null;
    for (const r of rows) {
      if (r.onBridge) {
        pr = null;
        continue;
      }
      const hw = r.w / 2;
      const yb = r.y - 0.05;
      const run = Math.max(r.y, 0) * DAM.slope + 0.7;
      const off = [hw - 0.02, hw + DAM.berm, hw + DAM.berm, hw + DAM.berm + run];
      const ys = [yb, yb, yb, -0.1];
      // Böschung: Normale aus Neigung (nach außen geneigt), Bankett oben waagrecht
      const rise = yb + 0.1;
      const laenge = Math.hypot(rise, run) || 1;
      const nX = (sg * r.lx * rise) / laenge;
      const nZ = (-sg * r.ls * rise) / laenge;
      const nY = run / laenge;
      const ids = off.map((o, k) => {
        let x = r.x + sg * r.lx * o;
        const s = r.s + sg * r.ls * o;
        if (r.x < OPP_EDGE && x > OPP_EDGE - 0.15 && Math.abs(s - ctx.sc) > 30) x = OPP_EDGE - 0.15;
        return k < 2 ? B.grass.vert(x, ys[k], z(s), 0, 1, 0, x / 7, (s - sRef) / 7) : B.grass.vert(x, ys[k], z(s), nX, nY, nZ, x / 7, (s - sRef) / 7);
      });
      if (pr) {
        quadUp(B.grass, pr[0], pr[1], ids[1], ids[0]);
        quadUp(B.grass, pr[2], pr[3], ids[3], ids[2]);
      }
      pr = ids;
    }
  }
  // Markierungen: Randlinien (nicht in Lücken, nicht an verjüngten Enden auf der festen Seite), Mittellinie
  const inGap = (along, side) => (c.gaps || []).some(([a, b, sd]) => along > a && along < b && (sd === undefined || sd === side));
  const line = (offOf, hw, dash, period, side, buf = B.marks, cond = () => true) => {
    let run = [];
    let a0 = 0;
    const flush = () => {
      if (run.length >= 2) markLine3(buf, run, hw, dash, period, sRef, a0);
      run = [];
    };
    for (const r of rows) {
      const ok = cond(r) && !(side && inGap(r.along, side)) && !(side && r.keep === side && r.f < 0.999) && r.f > 0.05;
      if (!ok) {
        flush();
        continue;
      }
      if (!run.length) a0 = r.along;
      const o = offOf(r);
      run.push([r.x + r.lx * o, r.y, r.s + r.ls * o]);
    }
    flush();
  };
  if (c.kind === 'ab') {
    // Fahrbahn der kreuzenden Autobahn: Mittelstreifen auf der Seite median (+1 links, −1 rechts)
    const m = c.q < 0 ? 1 : -1; // die Fahrbahn bei s < sc hat den Mittelstreifen bei größerem s (links)
    const at = (u) => (r) => m * (r.w / 2 - u);
    line(at(0.45), 0.15, 1, 1, m);
    line(at(0.45 + 3.75), 0.075, 6, 18, 0);
    line(at(0.45 + 7.5), 0.15, 1, 1, 0);
    line(at(c.w - 0.3), 0.1, 1, 1, -m);
  } else {
    line((r) => r.w / 2 - 0.3, 0.07, 1, 1, 1);
    line((r) => -(r.w / 2 - 0.3), 0.07, 1, 1, -1);
    if (c.centre === 'dash') {
      if (ctx.yellow === 'double') {
        line(() => 0.12, 0.05, 1, 1, 0, B.yellow, (r) => r.f > 0.999);
        line(() => -0.12, 0.05, 1, 1, 0, B.yellow, (r) => r.f > 0.999);
      } else line(() => 0, 0.06, 4, 12, 0, ctx.yellow ? B.yellow : B.marks, (r) => r.f > 0.999);
    }
  }
  // Schutzplanken auf dem Damm (ab 1,6 m Höhe), Pfosten alle 4 m
  for (const sg of [1, -1]) {
    let run = [];
    const flush = () => {
      if (run.length >= 3) railInto(B, run, sRef);
      run = [];
    };
    for (const r of rows) {
      const ok = !r.onBridge && r.y > 1.6 && r.f > 0.999 && !inGap(r.along, sg) && !inGap(r.along - 6, sg) && !inGap(r.along + 6, sg);
      if (!ok) {
        flush();
        continue;
      }
      const o = sg * (r.w / 2 + 0.75);
      run.push({ x: r.x + r.lx * o, s: r.s + r.ls * o, y: r.y, nx: sg * r.lx, ns: sg * r.ls, along: r.along });
    }
    flush();
  }
}

/** Planke entlang run [{x, s, y, nx, ns (nach außen)}], Pfosten alle 4 m (ihre Lagen in B.posts). */
function railInto(B, run, sRef) {
  const R = B.rails;
  const z = (s) => -(s - sRef);
  let prev = null;
  let nextPost = Math.ceil(run[0].along / 4) * 4;
  for (const p of run) {
    const u = p.along / 4;
    // Vorderseite zur Fahrbahn (−n)
    const a = R.vert(p.x, p.y + 0.5, z(p.s), -p.nx, 0, p.ns, u, 0);
    const b = R.vert(p.x, p.y + 0.82, z(p.s), -p.nx, 0, p.ns, u, 1);
    if (prev) R.quad(prev[0], prev[1], b, a);
    prev = [a, b];
    while (nextPost <= p.along + 1e-6) {
      B.posts.push([p.x + p.nx * 0.14, p.y, p.s + p.ns * 0.14]);
      nextPost += 4;
    }
  }
}

// --- Brücke ------------------------------------------------------------------------------------------------------
/**
 * Überbau, Pfeiler, Böschungen und Geländer der Brücke des Plans a (Bezug z = −(s − sc)), als Teile für fuse(); die
 * Böschungskegel aus Gras kommen in B.grass. Ein Generator: Zwischen den Teilen darf das Bild weiterlaufen (raten.js).
 */
function* bridgeParts(a, B) {
  const br = a.bridge;
  const parts = [];
  const Y = DECK_Y;
  const half = br.width / 2;
  const roadHalf = br.kreuz ? CROSS_AB_GAP / 2 + WIDTH.ab / 2 : WIDTH.land / 2;
  const conc = br.concrete;
  const cap = tone(conc, 1.1);
  const under = blend(UNDER, conc, 0.35);
  const steel = br.steel;
  const x0 = br.x0;
  const x1 = br.x1;
  const nx = Math.ceil((x1 - x0) / 6);
  // Dicke des Überbaus je Bauart (Unterkante = Y − Dicke); die Voute wird zu den Pfeilern hin dicker
  const thick = (x) => {
    if (br.type === 'voute') {
      let k = 0;
      for (const px of br.piers) k = Math.max(k, 1 - Math.min(Math.abs(x - px) / 16, 1));
      return 0.85 + 1.25 * k * k * (3 - 2 * k);
    }
    if (br.type === 'balken') return 0.45;
    if (br.type === 'stabbogen') return 0.75;
    return 1.05;
  };
  // Überbau als Streifen entlang x mit wechselnder Unterkante: Seitenflächen, Unterseite, Kappen mit Bordstein
  const deck = new GeoBuf({ color: true, uv: false });
  const col = (buf, hex) => {
    const c = new THREE.Color(hex);
    buf.color(c.r, c.g, c.b);
  };
  const V = (x, y, zz, nxx, ny, nz, hex) => {
    const i = deck.vert(x, y, zz, nxx, ny, nz);
    col(deck, hex);
    return i;
  };
  const xsN = Math.max(nx * 2, 8);
  let pr = null;
  for (let i = 0; i <= xsN; i++) {
    const x = x0 + ((x1 - x0) * i) / xsN;
    const yb = Y - thick(x);
    const row = [];
    for (const sg of [1, -1]) {
      const zo = sg * half;
      const zi = sg * (half - 0.12);
      const zr = sg * (roadHalf + 0.05);
      const side = tone(conc, 0.86);
      // außen: Stegfläche, darüber die vorstehende Kappe (Gesims), oben Kappe und Bordstein, dann die Fahrbahn
      row.push(
        V(x, yb, zi, 0, 0, sg, tone(side, 0.9)),
        V(x, Y - 0.38, zi, 0, 0, sg, side),
        V(x, Y - 0.38, zi, 0, -1, 0, under),
        V(x, Y - 0.38, zo, 0, -1, 0, under),
        V(x, Y - 0.38, zo, 0, 0, sg, tone(cap, 0.97)),
        V(x, Y + 0.2, zo, 0, 0, sg, cap),
        V(x, Y + 0.2, zo, 0, 1, 0, cap),
        V(x, Y + 0.2, zr, 0, 1, 0, cap),
        V(x, Y + 0.2, zr, 0, 0, -sg, tone(cap, 0.9)),
        V(x, Y - 0.03, zr, 0, 0, -sg, tone(cap, 0.9)),
        V(x, Y - 0.03, zr, 0, 1, 0, tone(conc, 0.8)),
        V(x, Y - 0.03, 0, 0, 1, 0, tone(conc, 0.8)),
        V(x, yb, zi, 0, -1, 0, under),
        V(x, yb, 0, 0, -1, 0, under),
      );
    }
    if (pr) {
      const NR = 14;
      for (let k = 0; k < 2; k++) {
        const o = k * NR;
        const sg = k === 0 ? 1 : -1;
        const q = (a1, b1, rev) => {
          if ((sg > 0) !== rev) deck.quad(pr[o + a1], row[o + a1], row[o + b1], pr[o + b1]);
          else deck.quad(pr[o + a1], pr[o + b1], row[o + b1], row[o + a1]);
        };
        for (const [a1, b1] of [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [10, 11]]) q(a1, b1, false);
        // Unterseite: von außen zur Mitte (andersherum als der Umlauf)
        q(12, 13, true);
      }
    }
    pr = row;
  }
  B.deck = deck;
  yield;
  // Stahlbalken unter der dünnen Platte
  if (br.type === 'balken') {
    const nG = br.kreuz ? 6 : 3;
    for (let g = 0; g < nG; g++) {
      const zg = -half + 1.4 + ((2 * half - 2.8) * g) / (nG - 1);
      const prof = [
        [Y - 0.45, zg - 0.4, 0, -1, tone(steel, 0.8)], [Y - 0.45, zg + 0.4, 0, -1, tone(steel, 0.8)],
        [Y - 0.45, zg + 0.4, 0, 1, steel], [Y - 2.05, zg + 0.4, 0, 1, tone(steel, 0.85)],
        [Y - 2.05, zg + 0.4, 0, -1, tone(steel, 0.7)], [Y - 2.05, zg - 0.4, 0, -1, tone(steel, 0.7)],
        [Y - 2.05, zg - 0.4, 0, 1, tone(steel, 0.85)], [Y - 0.45, zg - 0.4, 0, 1, steel],
      ].map(([y, zz, ny, nz, c]) => [y, zz, ny, nz, c]);
      // Seitenflächen nach außen: Normale z
      const side = (zz, sg) => [[Y - 0.45, zz, 0, sg, steel], [Y - 2.05, zz, 0, sg, tone(steel, 0.8)]];
      parts.push(sweep(side(zg + 0.4, 1), x0, x1, nx), sweep(side(zg - 0.4, -1), x0, x1, nx));
      parts.push(sweep([[Y - 2.05, zg - 0.4, -1, 0, tone(steel, 0.7)], [Y - 2.05, zg + 0.4, -1, 0, tone(steel, 0.7)]], x0, x1, nx));
      void prof;
    }
    // Querträger an den Pfeilern
    for (const px of br.piers) parts.push(box(1.0, 1.5, 2 * half - 2, { at: [px, Y - 2.0, 0], col: tone(steel, 0.9), ao: 0 }));
  }
  // Stabbogen: zwei Bögen über den Kappen, Hänger, Querriegel
  if (br.type === 'stabbogen') {
    const span = x1 - x0;
    const xm = (x0 + x1) / 2;
    const rise = br.kreuz ? 14 : 11;
    const yA = (x) => Y + 0.2 + rise * (1 - ((x - xm) / (span / 2)) ** 2);
    for (const sg of [1, -1]) {
      const zz = sg * (half - 0.55);
      const N = 24;
      for (let i = 0; i < N; i++) {
        const xa = x0 + (span * i) / N;
        const xb = x0 + (span * (i + 1)) / N;
        parts.push(bar([xa, yA(xa), zz], [xb, yA(xb), zz], 0.42, { seg: 6, col: steel, ao: 0 }));
      }
      for (let x = x0 + 4; x < x1 - 3; x += 4) parts.push(bar([x, Y + 0.2, zz], [x, yA(x), zz], 0.05, { seg: 4, col: tone(steel, 0.8), ao: 0 }));
    }
    for (let x = xm - span * 0.3; x <= xm + span * 0.3 + 1e-6; x += span * 0.15) {
      if (yA(x) < Y + 6) continue;
      parts.push(bar([x, yA(x), -(half - 0.55)], [x, yA(x), half - 0.55], 0.22, { seg: 6, col: tone(steel, 0.95), ao: 0 }));
    }
  }
  yield;
  // Pfeiler neben den Fahrbahnen (nicht beim Stabbogen): runde Stützen mit Kopf, beim Kreuz mehr
  if (br.type !== 'stabbogen') {
    const nC = br.kreuz ? 4 : 2;
    for (const px of br.piers) {
      const yb = Y - thick(px) - (br.type === 'balken' ? 1.6 : 0);
      for (let k = 0; k < nC; k++) {
        const zc = -half + 2 + ((2 * half - 4) * k) / (nC - 1);
        parts.push(rod(0.62, 0.55, yb - 0.5, { seg: 14, col: [tone(conc, 0.88), conc], ao: 0.15, at: [px, 0, zc] }));
        parts.push(box(1.6, 0.55, 1.6, { round: 0.12, at: [px, yb - 0.55, zc], col: tone(conc, 1.04), ao: 0 }));
      }
      // (ohne Sockel: Die Pfeiler stehen in der Böschung unter dem Widerlager. Ein halbmeterhoher Sockel lag dort 2 bis 5 cm
      // unter dem Gras, und weil die Böschung mit Tiefenversatz gezeichnet ist (LAYER.verge), schien er aus der Ferne als
      // grauer Splitter durch – Code-Audit 11, R62-L13, 22.12.2026)
    }
  }
  // Geländer auf beiden Kappen über die ganze Brücke: Pfosten alle 2,5 m, Handlauf, Knieholm
  const rc = br.rail;
  for (const sg of [1, -1]) {
    yield;
    const zz = sg * (half - 0.25);
    const hs = Math.ceil((x1 - x0) / 5);
    parts.push(bar([x0, Y + 1.25, zz], [x1, Y + 1.25, zz], 0.05, { seg: 6, hs, col: tone(rc, 1.08), ao: 0 }));
    parts.push(bar([x0, Y + 0.75, zz], [x1, Y + 0.75, zz], 0.03, { seg: 5, hs, col: rc, ao: 0 }));
    for (let x = x0; x <= x1 + 1e-6; x += 2.5) parts.push(box(0.07, 1.06, 0.07, { at: [x, Y + 0.2, zz], col: rc, ao: 0 }));
  }
  yield;
  // Mittelstreifen der kreuzenden Autobahn auf der Brücke: Betonschutzwand
  if (br.kreuz) parts.push(sweep([[Y - 0.03, -0.35, 0, -1, cap], [Y + 0.85, -0.12, 0, -1, cap], [Y + 0.85, 0.12, 1, 0, cap], [Y + 0.85, 0.12, 0, 1, cap], [Y - 0.03, 0.35, 0, 1, cap]], x0, x1, nx));
  // Widerlager: Auflagerbank unter dem Ende des Überbaus, davor die gepflasterte Böschung hinunter zum Pfeiler,
  // an den Ecken Böschungskegel aus Gras, die in die Dämme übergehen
  for (const [xe, dir] of [[x1, -1], [x0, 1]]) {
    // Böschung unter dem Ende des Überbaus (wie die Dämme geneigt, aus Gras) zwischen den beiden Kegeln
    const zc0 = roadHalf + DAM.berm;
    const R0 = DECK_Y * DAM.slope + 0.7;
    const cl0 = Math.hypot(DECK_Y, R0);
    const gn = [(dir * DECK_Y) / cl0, R0 / cl0];
    const G0 = (x, y, zz) => B.grass.vert(x, y, zz, gn[0], gn[1], 0, x / 7, -zz / 7);
    const a1 = G0(xe, Y - 0.05, -zc0);
    const b1 = G0(xe, Y - 0.05, zc0);
    const c1 = G0(xe + dir * R0, -0.1, zc0);
    const d1 = G0(xe + dir * R0, -0.1, -zc0);
    if (dir < 0) B.grass.quad(a1, d1, c1, b1);
    else B.grass.quad(a1, b1, c1, d1);
    // Böschungskegel: Viertelkegel um die Ecke (xe, ±(roadHalf + berm)) vom Damm herum zur Autobahn
    for (const sg of [1, -1]) {
      const zc = sg * (roadHalf + DAM.berm);
      const R = DECK_Y * DAM.slope + 0.7;
      const N = 10;
      const top = B.grass.vert(xe, Y - 0.05, zc, 0, 1, 0, xe / 7, -zc / 7);
      let pv = null;
      for (let k = 0; k <= N; k++) {
        const ph = (Math.PI / 2) * (k / N);
        // von +sg·z (außen, wie der Damm) nach dir·x (zur Autobahn)
        const ex = xe + dir * R * Math.sin(ph);
        const ez = zc + sg * R * Math.cos(ph);
        const cl = Math.hypot(DECK_Y, R);
        const v = B.grass.vert(ex, -0.1, ez, (dir * Math.sin(ph) * DECK_Y) / cl, R / cl, (sg * Math.cos(ph) * DECK_Y) / cl, ex / 7, -ez / 7);
        if (pv !== null) {
          const P = B.grass.pos;
          const cr = (P[pv * 3] - xe) * (P[v * 3 + 2] - zc) - (P[pv * 3 + 2] - zc) * (P[v * 3] - xe);
          if (cr < 0) B.grass.tri(top, pv, v);
          else B.grass.tri(top, v, pv);
        }
        pv = v;
      }
    }
  }
  return parts;
}

// Die Scheibe unter der Leuchte: nachts an wie die der Laternen im Ort (licht, citycore.js), im selben Material
const LEUCHTE = { leuchte: { kind: 'lamp', make: ({ G }) => void G.box(0, -0.02, 0, 0.62, 0.02, 0.24, frei(0xffe7a0), { licht: true, skip: 't' }) } };

/** Wo der Lichtmast l steht (x quer, s längs), wie hoch er ist und wohin links der Fahrtrichtung zeigt (lx, ls). */
const AUSLEGER = 2.0; // so weit ragt die Leuchte zur Fahrbahn
function mastOf(l) {
  const len = Math.hypot(l.ds, l.dx) || 1;
  // links der Fahrtrichtung: linke Normale (ls, lx) = (dx, −ds)
  const ls = l.dx / len;
  const lx = -l.ds / len;
  return { x: l.x + lx * l.hw, s: l.s + ls * l.hw, h: 11, lx, ls };
}
/** Lichtmast (Belgien, Niederlande, manches Kreuz): Mast mit Ausleger zur Fahrbahn und Leuchte; scheibe: ihr Licht. */
function lampParts(l, scheibe) {
  const parts = [];
  const { x, s, h, lx, ls } = mastOf(l);
  const at = [x, l.y, s];
  const kopf = { at: [-lx * AUSLEGER, h + 0.12, ls * AUSLEGER], rot: [0, Math.atan2(lx, -ls), 0] };
  parts.push({ at, licht: move(scheibe, kopf), geo: [rod(0.11, 0.07, h, { seg: 8, col: [0x8d949a, 0xa7adb2], ao: 0.1 }), bar([0, h - 0.1, 0], [-lx * 1.8, h + 0.25, -(-ls) * 1.8], 0.05, { seg: 5, col: 0xa7adb2, ao: 0 }), move(box(0.7, 0.16, 0.32, { col: 0x5b6066, ao: 0 }), kopf)] });
  return parts;
}

export class Anschluesse {
  constructor(world) {
    this.world = world;
    this.items = new Map();
    this.mat = W.std({ vertexColors: true, roughness: 0.82, metalness: 0.05 });
    this.list = []; // Anlagen der gezeichneten Autobahn (für Szenerie, Lücken der Planke)
  }

  reset() {
    for (const it of this.items.values()) this.drop(it);
    this.items.clear();
    this.list = [];
  }

  drop(it) {
    this.world.raten.lass(it.bau);
    if (it.group.parent) it.group.parent.remove(it.group);
    it.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
    });
  }

  frames() {
    const out = [];
    for (const it of this.items.values()) out.push(it.frame);
    return out;
  }

  /** Anlagen der gezeichneten Autobahn bauen bzw. verwerfen. */
  sync(view, trip) {
    const s = trip.s;
    this.list = view ? anschluesseOf(view.secs, view.s0, view.s1).filter((a) => a.sc > view.s0 && a.sc < view.s1) : [];
    const want = new Set();
    for (const a of this.list) {
      if (a.s0 > s + BUILD_AHEAD || a.s1 < s - KEEP_BEHIND) continue;
      const key = a.key + '@' + Math.round(a.sc);
      want.add(key);
      const nah = a.s0 < s + NAH;
      const it = this.items.get(key);
      if (!it) this.items.set(key, this.build(a, view.frame, nah));
      else {
        it.frame = view.frame;
        if (nah && it.bau.offen) this.world.raten.fertig(it.bau);
      }
    }
    for (const [key, it] of this.items) {
      if (want.has(key)) continue;
      this.drop(it);
      this.items.delete(key);
    }
  }

  attach() {
    for (const it of this.items.values()) {
      const fv = this.world.frames.get(it.frame);
      if (fv && it.group.parent !== fv.track) fv.track.add(it.group);
    }
  }

  /** Die Lichtmasten im Bereich der Lichtkarte (lichtkarte.js), dazu, was in out schon leuchtet. */
  lichter(s, shear, out = []) {
    for (const it of this.items.values()) {
      const a = it.plan;
      const sh = shear.get(it.frame);
      if (!a.lamps.length || !sh || a.s0 - s > LICHTKARTE.lang || a.s1 - s < -LICHTKARTE.hinten) continue;
      it.quellen ??= a.lamps.map((l) => {
        const { x, s: bei, h, lx, ls } = mastOf(l);
        return { x: x - lx * AUSLEGER, u: bei - ls * AUSLEGER - a.sc, h, boden: l.y, farbe: LICHT.laterne.farbe, art: 'laterne' };
      }).sort((p, q) => p.u - q.u);
      out.push({ s0: a.sc, quellen: it.quellen, a: sh.a, b: sh.b });
    }
    return out;
  }

  /** Lücken in der Planke der Gegenfahrbahn (Meter der Fahrt) und Blockmarkierung dort. */
  gaps() {
    const out = [];
    for (const a of this.list) for (const g of a.gaps) out.push(g);
    return out;
  }

  addMesh(g, geo, mat, cast) {
    if (!geo) return;
    const m = new THREE.Mesh(geo, mat);
    nurImBlick(m);
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
  }

  /** Die Anlage a anlegen: nah gleich ganz, sonst in Raten (raten.js). Zu sehen ist sie, wenn alles steht. */
  build(a, frame, nah = true) {
    const group = new THREE.Group();
    group.name = 'XXL-Anschluss-' + a.form;
    group.position.z = -a.sc;
    group.userData.plan = a;
    group.visible = false;
    return { frame, group, plan: a, bau: this.world.raten.neu(this.bauen(a, group), nah) };
  }

  *bauen(a, g) {
    const mats = this.world.mats;
    const sRef = a.sc;
    const B = {
      asph: new GeoBuf(),
      under: new GeoBuf(),
      grass: new GeoBuf(),
      marks: new GeoBuf({ mark: true, uv: false }),
      yellow: new GeoBuf({ mark: true, uv: false }),
      rails: new GeoBuf(),
      posts: [],
    };
    const ctx = { sc: a.sc, x0: a.bridge.x0, x1: a.bridge.x1, kreuz: a.bridge.kreuz, yellow: a.yellow ? (a.cc === 'US' || a.cc === 'CA' || a.cc === 'MX' ? 'double' : 'dash') : null };
    for (const c of a.strands) {
      strandInto(B, c, sRef, ctx);
      yield;
    }
    // das Feste in Stücken, die für sich verschmelzen: die Brücke, Lichtmasten; die Pfosten der Planken eigens, sie
    // werfen keinen Schatten (warum: road.js)
    const fest = [yield* bridgeParts(a, B)];
    yield;
    const post = box(0.1, 0.82, 0.08, { col: POST, ao: 0 });
    const pfosten = [];
    for (let i = 0; i < B.posts.length; i += 64) {
      pfosten.push(B.posts.slice(i, i + 64).map(([x, y, s]) => move(post, { at: [x, y, -(s - sRef)] })));
      yield;
    }
    const licht = [];
    if (a.lamps.length && !this.kit) {
      this.kit = makeKit(W, LEUCHTE);
      yield;
    }
    for (let i = 0; i < a.lamps.length; i += 8) {
      const maste = [];
      const scheiben = [];
      for (const l of a.lamps.slice(i, i + 8)) {
        for (const p of lampParts(l, this.kit.geo('leuchte').gloss)) {
          const da = { at: [p.at[0], p.at[1], -(p.at[2] - sRef)] };
          maste.push(move(p.geo, da));
          scheiben.push(move(p.licht, da));
        }
      }
      fest.push(maste);
      licht.push(scheiben);
      yield;
    }
    for (const [buf, mat, cast] of [
      [B.asph, mats.asphalt, false], [B.under, mats.asphaltUnder, false], [B.grass, mats.grass, false], [B.marks, mats.mark, false],
      [B.yellow, mats.yellow, false], [B.rails, mats.rail, false], [B.deck, this.mat, true],
    ]) {
      this.addMesh(g, buf.build(), mat, cast);
      yield;
    }
    this.addMesh(g, yield* fuseRaten(fest), this.mat, true);
    if (pfosten.length) this.addMesh(g, yield* fuseRaten(pfosten), this.mat, false);
    if (licht.length) this.addMesh(g, yield* fuseRaten(licht), this.kit.glossy, false);
    g.visible = true;
  }
}
