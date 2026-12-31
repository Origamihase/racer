// Herrn Schönnbruns Suche (game/zustand.js): Der Hauptbrunnen eines Orts in seinem Zustand. „Viele waren aus, viele
// waren an. Ein paar waren kaputt, andere hatten einen Zaun.“ (BrunnenTV, Nürnberg 2018), dazu leer (Solingen, Genf)
// und zugefroren (Uelzen). Der Brunnen selbst bleibt aus dem Baukasten (geteilte Geometrie); hier bekommt das eine
// Exemplar am Platz sein eigenes Wasser (eine gefilterte Kopie) und was dazukommt (Eis, Schuh, Bauzaun) als eigene
// Meshes. Alles Eigene ist als verschmolzen markiert: release() (citycore.js) gibt es mit dem Brunnen frei.
//   aus       Strahlen, Tropfen und Ringe weg, das Wasser im Becken steht still
//   leer      kein Wasser, unten ein feuchter, dunkler Beckenboden mit ein paar Blättern
//   gefroren  eine Eisfläche statt Wasser, an jeder Düse ein Eisklumpen mit Zapfen
//   kaputt    das Becken steht still, aus einer Düse kommt nur ein Rinnsal, obendrauf oder vorn auf dem Rand trocknet
//             ein Schuh (Tidenbrunnen)
//   zaun      das Wasser läuft, rundherum ein Bauzaun aus Gitterfeldern auf Betonfüßen
import * as THREE from 'three';
import { Bau, compose, mix, rng } from './citycore.js';

// Wasserarten im Shader (citycore.js Part.pool/jet/drops/splash: aKind)
const POOL = 0;
const JET = 1;

// Das warme Sonnenlicht des Dioramas lässt weißes Eis wie Stein aussehen. Ein kühler Grundton
// hält den gefrorenen Brunnen auch neben hellem Sandstein erkennbar.
const ICE = 0xafe4ff;
const ICE_DEEP = 0x98c9ef;
const DAMP = 0x6c6a64;
const LEAF = [0x9a6b2f, 0xb88a3a, 0x7d5a2a];
const ZINC = 0xb9bec4;
const FOOT = 0x8e8a84;

/**
 * Diese Leser nehmen je drei Ecken als ein Dreieck: Das gilt nur ohne Index. Seit composeGeo das Wasser mit Index
 * ablegt (B9, PR 205), lasen sie geteilte Ecken als Dreiecke und bauten Keile statt Eis (PR 210). Wer eine Geometrie
 * mit Index hereinreicht, bekommt jetzt einen Fehler statt stillen Unsinns (Code-Audit 6, Befund 2).
 */
function ohneIndex(geo, wer) {
  if (geo.index) throw new Error(`brunnen-zustand ${wer}: Geometrie mit Index – erst toNonIndexed()`);
  if (geo.attributes.position.count % 3) throw new Error(`brunnen-zustand ${wer}: ${geo.attributes.position.count} Ecken sind keine Dreiecke`);
}

/** Kopie der Wasser-Geometrie mit nur den Dreiecken, für die keep(kind) stimmt (still: Wellenringe aus). */
/** Steht das Dreieck ab Ecke v steil? Dann ist es Wasser, das über eine Stufe oder an einer Wand hinabläuft, kein Becken. */
function steil(P, v) {
  const [a, b, c] = [v * 3, v * 3 + 3, v * 3 + 6];
  const [ux, uy, uz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
  const [wx, wy, wz] = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
  const [nx, ny, nz] = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
  return Math.abs(ny) < 0.95 * Math.hypot(nx, ny, nz);
}
function filterWater(geo, keep, still = false) {
  ohneIndex(geo, 'filterWater');
  const kd = geo.attributes.aKind.array;
  const n = geo.attributes.position.count;
  const take = [];
  const P = geo.attributes.position.array;
  for (let v = 0; v < n; v += 3) if (keep(kd[v]) && !(still && steil(P, v))) take.push(v);
  if (!take.length) return null;
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const s = attr.itemSize;
    const arr = new attr.array.constructor(take.length * 3 * s);
    let o = 0;
    for (const v of take) {
      arr.set(attr.array.subarray(v * s, (v + 3) * s), o);
      o += 3 * s;
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, s));
  }
  if (still) {
    // (pool: flow = [Auftreffpunkt, Wellenringe, …]; ohne beides liegt das Wasser glatt)
    const fl = out.attributes.aFlow.array;
    const k = out.attributes.aKind.array;
    for (let i = 0; i < k.length; i++) if (k[i] === POOL) fl[i * 4] = fl[i * 4 + 1] = 0;
  }
  out.computeBoundingBox();
  out.computeBoundingSphere();
  out.userData.merged = true;
  return out;
}

/** Die Dreiecke einer Wasserart als Liste von Eckpunkten [x, y, z] (je drei ein Dreieck). Geprüft im durchsicht-test. */
export function trisOf(geo, kind, lage = null) {
  ohneIndex(geo, 'trisOf');
  const kd = geo.attributes.aKind.array;
  const P = geo.attributes.position.array;
  const out = [];
  for (let v = 0; v < kd.length; v += 3) {
    if (kd[v] !== kind || (lage && (lage === 'steil') !== steil(P, v))) continue;
    for (let j = 0; j < 3; j++) out.push([P[(v + j) * 3], P[(v + j) * 3 + 1], P[(v + j) * 3 + 2]]);
  }
  return out;
}

/** Anfänge der Strahlen (Düsen): Eckpunkte der Strahlen mit Länge 0 (uv.y), zusammengefasst je Düse, höchstens max. */
function nozzles(geo, max = 24, mitRichtung = false) {
  ohneIndex(geo, 'nozzles');
  const kd = geo.attributes.aKind.array;
  const P = geo.attributes.position.array;
  const UV = geo.attributes.uv.array;
  const pts = [];
  for (let v = 0; v < kd.length; v++) if (kd[v] === JET && UV[v * 2 + 1] === 0) pts.push([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  const out = [];
  for (const p of pts) {
    const c = out.find((q) => Math.hypot(q.s[0] / q.n - p[0], q.s[1] / q.n - p[1], q.s[2] / q.n - p[2]) < 0.18);
    if (c) {
      c.s[0] += p[0];
      c.s[1] += p[1];
      c.s[2] += p[2];
      c.n++;
    } else out.push({ s: [...p], n: 1, d: [0, 0, 0] });
  }
  if (mitRichtung) {
    // Richtung des Strahls an der Düse: aus den Dreiecken zwischen erstem und zweitem Ring (uv.y = 0 und > 0)
    for (let v = 0; v + 2 < kd.length; v += 3) {
      if (kd[v] !== JET) continue;
      const tri = [v, v + 1, v + 2];
      const a = tri.filter((w) => UV[w * 2 + 1] === 0);
      const b = tri.filter((w) => UV[w * 2 + 1] > 0);
      if (!a.length || !b.length) continue;
      const c = out.find((q) => Math.hypot(q.s[0] / q.n - P[a[0] * 3], q.s[1] / q.n - P[a[0] * 3 + 1], q.s[2] / q.n - P[a[0] * 3 + 2]) < 0.18);
      if (!c) continue;
      for (const w of b) for (let k = 0; k < 3; k++) c.d[k] += P[w * 3 + k] / b.length;
      for (const w of a) for (let k = 0; k < 3; k++) c.d[k] -= P[w * 3 + k] / a.length;
    }
  }
  const list = out.map((q) => {
    const p = q.s.map((x) => x / q.n);
    if (mitRichtung) {
      const L = Math.hypot(...q.d) || 1;
      p.dir = [q.d[0] / L, q.d[2] / L, q.d[1] / L];
    }
    return p;
  });
  if (list.length <= max) return list;
  // gleichmäßig ausdünnen
  return Array.from({ length: max }, (_, i) => list[Math.floor((i * list.length) / max)]);
}

/** Höchster Punkt des Steins nahe der Mitte (Säule, Figur) – oder null, wenn dort nichts über das Wasser ragt. */
function topNearAxis(group, wy) {
  let best = null;
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.material === group.userData.waterMat) return;
    if (o.userData.zustand) return;
    const P = o.geometry.attributes.position.array;
    for (let i = 0; i < P.length; i += 3) {
      const r = Math.hypot(P[i], P[i + 2]);
      if (r < 0.7 && P[i + 1] > wy + 0.3 && (!best || P[i + 1] > best[1])) best = [P[i], P[i + 1], P[i + 2]];
    }
  });
  return best;
}

/** Höchster Stein (Dreiecke T, je neun Zahlen) senkrecht über oder unter (x, z) zwischen den Höhen lo und hi, oder null. */
function steinBei(T, x, z, lo, hi) {
  let best = null;
  for (let i = 0; i + 8 < T.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = [T[i], T[i + 1], T[i + 2], T[i + 3], T[i + 4], T[i + 5], T[i + 6], T[i + 7], T[i + 8]];
    if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx) || z < Math.min(az, bz, cz) || z > Math.max(az, bz, cz)) continue;
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / det;
    const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const y = ay + u * (by - ay) + v * (cy - ay);
    if (y >= lo && y <= hi && (best === null || y > best)) best = y;
  }
  return best;
}

/**
 * Der Platz für den Schuh bei p (topNearAxis). Ist p nur der Rand von etwas, das weiter hinten oder daneben steht (die
 * Säule in Sankt Tönis, eine Wand), dann die Mitte davon: Sonst hinge er halb in der Luft.
 */
function mittenDrauf(T, p) {
  if (!p || Math.hypot(p[0], p[2]) < 0.5) return p;
  const m = [0, 0];
  let n = 0;
  for (let i = 0; i < T.length; i += 3) {
    if (T[i + 1] < p[1] - 0.25 || Math.hypot(T[i] - p[0], T[i + 2] - p[2]) > 0.6) continue;
    m[0] += T[i];
    m[1] += T[i + 2];
    n++;
  }
  // (eine Spur daneben: Genau in der Mitte stoßen die Dreiecke eines Deckels aneinander, dort trifft steinBei keins)
  const [x, z] = m.map((v) => v / n + 0.003);
  const y = steinBei(T, x, z, p[1] - 0.25, p[1] + 0.8);
  return y === null ? p : [x, y, z];
}

/**
 * Platz auf dem Beckenrand in Richtung a (0 = vorn): gleich außerhalb der Wasserfläche der höchste Stein, oder null.
 * Gemessen an der Kante des Wassers in dieser Richtung, nicht am Umkreis: Der ließ den Schuh an langen Trögen in der
 * Luft hängen (Audit 11 R58-B1).
 */
function rimAt(stein, pool, wy, a) {
  const dx = Math.sin(a);
  const dz = Math.cos(a);
  let R = 0;
  for (let i = 0; i + 2 < pool.length; i += 3) {
    if (Math.abs(pool[i][1] - wy) > 0.1) continue;
    for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) {
      const [x0, , z0] = pool[i + p];
      const [x1, , z1] = pool[i + q];
      // Schnitt der Kante mit dem Strahl aus der Mitte
      const s0 = x0 * dz - z0 * dx;
      const s1 = x1 * dz - z1 * dx;
      if (s0 * s1 > 0 || s0 === s1) continue;
      const t = s0 / (s0 - s1);
      R = Math.max(R, (x0 + (x1 - x0) * t) * dx + (z0 + (z1 - z0) * t) * dz);
    }
  }
  if (!R) return null;
  for (const r of [R + 0.08, R + 0.14, R + 0.22, R + 0.04]) {
    const y = steinBei(stein, dx * r, dz * r, wy - 0.02, wy + 0.8);
    if (y !== null) return [dx * r, y, dz * r];
  }
  return null;
}

/** Sieht man von vorn aus Augenhöhe (R Meter vor der Mitte, von drei Stellen) auf den Punkt p? */
function vonVorn(stein, p, R) {
  let n = 0;
  for (const a of [-0.6, 0, 0.6]) {
    const o = [Math.sin(a) * R, 1.6, Math.cos(a) * R];
    const d = [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
    let sicht = true;
    for (let i = 0; i + 8 < stein.length && sicht; i += 9) if (schneidet(o, d, stein, i)) sicht = false;
    if (sicht) n++;
  }
  return n >= 2;
}

/**
 * Dreiecke (je drei Ecken [x, y, z]) einer waagrechten Fläche, jedes einmal und nach oben gewickelt: Das Wasser zeigt
 * beide Seiten, Eis und Beckenboden nur die Vorderseite – nach unten gewickelt lägen sie im Dunkeln.
 */
function obenAuf(tris) {
  const out = [];
  const seen = new Set();
  const kv = (p) => p.map((v) => Math.round(v * 1000)).join(',');
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i];
    let c = tris[i + 1];
    let d = tris[i + 2];
    const id = [kv(a), kv(c), kv(d)].sort().join('|');
    if (seen.has(id)) continue;
    seen.add(id);
    if ((c[2] - a[2]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[2] - a[2]) < 0) [c, d] = [d, c];
    out.push(a, c, d);
  }
  return out;
}

/** Jede Wasserfläche für sich (Schalen übereinander, Wasserspiele in Stufen): Dreiecke nach ihrer Höhe. */
function wasserEbenen(pool) {
  const out = new Map();
  for (let i = 0; i < pool.length; i += 3) {
    const h = Math.round(((pool[i][1] + pool[i + 1][1] + pool[i + 2][1]) / 3) * 20);
    if (!out.has(h)) out.set(h, []);
    out.get(h).push(pool[i], pool[i + 1], pool[i + 2]);
  }
  return [...out.values()];
}

/**
 * Wie tief unter der Wasserfläche pool (eine der wasserEbenen) der Boden liegt, wenn das Wasser fehlt: 16 cm, in einer
 * flacheren Schale knapp über ihrem eigenen Boden. Sonst kommt er unten wieder aus ihr heraus und das Laub steckt in
 * ihrer Unterseite (Audit 11 R59-B7: Monaco, Bad Arolsen, Valletta).
 */
function bodenTiefe(stein, pool) {
  const tief = [];
  for (let i = 0; i < pool.length; i += 3) {
    const [x, y, z] = [0, 1, 2].map((k) => (pool[i][k] + pool[i + 1][k] + pool[i + 2][k]) / 3);
    tief.push(y - (steinBei(stein, x, z, y - 0.16, y - 0.01) ?? y - 0.17) - 0.01);
  }
  // (die Mitte: Einzelne Sockel und Stufen im Becken zählen nicht)
  return tief.sort((p, q) => p - q)[tief.length >> 1];
}

/**
 * Grundriss der tatsächlichen Wasserflächen. Der Umkreis schließt bei einem Trog viel Luft ein,
 * bei zwei Trögen sogar den Weg dazwischen. Die Randkanten tragen die Seitenwand des Eises und
 * begrenzen auch den Platz für Risse, Buckel und Laub.
 */
function beckenPlan(tris, rnd) {
  const key = (p) => p.map((v) => Math.round(v * 1000)).join(',');
  const edges = new Map();
  const dreiecke = [];
  let summe = 0;
  for (let i = 0; i < tris.length; i += 3) {
    const a = tris[i];
    const b = tris[i + 1];
    const c = tris[i + 2];
    const gewicht = Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]));
    if (!gewicht) continue;
    summe += gewicht;
    dreiecke.push({ a, b, c, bis: summe });
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const kp = key(p);
      const kq = key(q);
      const e = kp < kq ? kp + '|' + kq : kq + '|' + kp;
      edges.set(e, edges.has(e) ? null : [p, q]);
    }
  }
  const randkanten = [...edges.values()].filter(Boolean);
  // Dreieck nach Fläche wählen, dann einen gleichverteilten Punkt darin. Der ganze Umkreis
  // des Gegenstands muss darauf passen. Bei sehr kleinen Schalen entfällt die Verzierung.
  function platz(r) {
    for (let i = 0; i < 12 && summe > 0; i++) {
      const w = rnd() * summe;
      const { a, b, c } = dreiecke.find((t) => w < t.bis);
      const u = Math.sqrt(rnd());
      const v = rnd();
      const x = (1 - u) * a[0] + u * ((1 - v) * b[0] + v * c[0]);
      const z = (1 - u) * a[2] + u * ((1 - v) * b[2] + v * c[2]);
      const nah = randkanten.some(([p, q]) => {
        if (Math.abs(p[1] - a[1]) > 0.001) return false;
        const dx = q[0] - p[0];
        const dz = q[2] - p[2];
        const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)));
        return (x - p[0] - t * dx) ** 2 + (z - p[2] - t * dz) ** 2 < r * r;
      });
      if (!nah) return { x, y: a[1], z };
    }
    return null;
  }
  return { randkanten, platz };
}

/**
 * Eis statt Wasser (Uelzen 2019: „Der heutige Brunnen ist aus Eis. Eis ist herum.“). Wer vom Eis spricht, muss es auch
 * zeigen (Michael, 13.12.2026): Das Wasser steht bei den meisten Arten unter dem Beckenrand, aus Augenhöhe sah man die
 * Eisfläche kaum, und in Wasserfarbe las sie sich wie Wasser. Darum wächst das Eis bis knapp über den Rand und etwas
 * über ihn hinaus (eine weiße, dicke Platte mit Kante, Rissen und Buckeln), und an jeder Düse hängt ein großer
 * Eisklumpen mit Zapfen.
 */
function eis(b, obj, geo, pool0, rnd) {
  const { F } = b;
  for (const pool of wasserEbenen(pool0)) {
    const wy = Math.min(...pool.map((p) => p[1]));
    // Mitte und Größe der Wasserfläche, Höhe des Rands (gleich außerhalb, in acht Richtungen)
    let cx = 0;
    let cz = 0;
    for (const [x, , zz] of pool) {
      cx += x / pool.length;
      cz += zz / pool.length;
    }
    const R = Math.max(...pool.map(([x, , zz]) => Math.hypot(x - cx, zz - cz))) || 1;
    // Rand: in acht Richtungen ab der Mitte der höchste Stein gleich außerhalb der Wasserkante (über dem Wasser)
    const stein = [];
    obj.traverse((o) => {
      if (o.isMesh && o.geometry && o.material !== obj.userData.waterMat && !o.userData.zustand) stein.push(o.geometry.attributes.position.array);
    });
    const rims = [];
    // (so weit hinaus sucht der Rand: bei kleinen Schalen nur wenig, sonst zählten Figuren und Säulen daneben)
    const weit = Math.min(0.5, Math.max(0.15, R * 0.5));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.sin(a);
      const dz = Math.cos(a);
      const Rd = Math.max(...pool.map(([x, , zz]) => (x - cx) * dx + (zz - cz) * dz));
      let best = -Infinity;
      for (const S of stein) {
        for (let j = 0; j < S.length; j += 3) {
          const along = (S[j] - cx) * dx + (S[j + 2] - cz) * dz;
          const across = Math.abs((S[j] - cx) * dz - (S[j + 2] - cz) * dx);
          if (across < 0.4 && along > Rd - 0.05 && along < Rd + weit && S[j + 1] > wy && S[j + 1] < wy + 0.6) best = Math.max(best, S[j + 1]);
        }
      }
      if (best > -Infinity) rims.push(best);
    }
    rims.sort((p, q) => p - q);
    // (das untere Viertel: Pfosten und Säulen am Rand zählen nicht). Nur ein Becken mit Rand ringsum (mindestens fünf
    // der acht Richtungen) wächst zu, höchstens 30 cm: Stufen eines Wasserspiels und Schalen zwischen Figuren hätten
    // sonst eine schwebende Platte
    const rand = rims.length >= 5 ? rims[Math.floor(rims.length / 4)] : wy;
    const y = Math.max(wy + 0.015, Math.min(rand + 0.03, wy + 0.3));
    const k = (R + Math.min(0.07, R * 0.15)) / R;
    const at = ([x, , zz]) => [cx + (x - cx) * k, y, cz + (zz - cz) * k];
    const top = obenAuf(pool.map(at));
    F.mesh(top.flat(), null, top.map((_, i) => i), ICE, { k: 1.2 });
    // ihre Unterseite: Sie steht über den Rand hinaus, und zu einer Schale schaut man hinauf
    F.mesh(top.flatMap(([x, , zz]) => [x, y - 0.07, zz]), null, top.map((_, i) => i - (i % 3) + [0, 2, 1][i % 3]), ICE_DEEP, { k: 0.8 });
    // die Kante der Platte: Ränder der Fläche (Kanten nur eines Dreiecks) 7 cm hinab, beidseitig
    const { randkanten, platz } = beckenPlan(top, rnd);
    const P = [];
    for (const [a, c] of randkanten) {
      const a2 = [a[0], y - 0.07, a[2]];
      const c2 = [c[0], y - 0.07, c[2]];
      P.push(...a, ...a2, ...c2, ...a, ...c2, ...c, ...a, ...c2, ...a2, ...a, ...c, ...c2);
    }
    if (P.length) F.mesh(P, null, P.map((_, i) => i).filter((i) => i < P.length / 3), ICE_DEEP, { k: 0.95 });
    // Risse und ein paar Buckel aus Eis auf der Platte
    for (let i = 0; i < 9; i++) {
      const laenge = 0.3 + rnd() * 0.6;
      const p = platz(Math.hypot(laenge, 0.014) / 2);
      if (p) b.at(p.x, y + 0.004, p.z, rnd() * 6.3, () => F.box(0, 0, 0, 0.014, 0.003, laenge, ICE_DEEP));
    }
    for (let i = 0, n = Math.min(10, 3 + Math.round(R * 2)); i < n; i++) {
      const r = Math.min(0.1 + rnd() * 0.14, R * 0.3);
      const p = platz(r);
      if (p) F.ball(p.x, y, p.z, r, mix(ICE, 0xffffff, 0.4), { ws: 7, hs: 4, sy: 0.35, lat: [0, Math.PI / 2] });
    }
  }
  for (const [x, y, zz] of nozzles(geo)) {
    F.ball(x, y, zz, 0.11, ICE, { ws: 8, hs: 5 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rnd();
      // (von der Spitze hinauf: Ein Profil von oben nach unten dreht den Zapfen auf links)
      const l = 0.28 + rnd() * 0.2;
      F.lathe(x + Math.sin(a) * 0.05, y - 0.04 - l, zz + Math.cos(a) * 0.05, [[0.004, 0], [0.04, l]], mix(ICE, 0xffffff, 0.3), { seg: 6, top: false });
    }
  }
}

/** Wasser, das über eine Stufe fällt, erstarrt zu einem Vorhang aus Eis: die Fläche etwas weiter vorn, davor Zapfen. */
function eisfall(b, tris, rnd) {
  const { F } = b;
  const P = [];
  for (let i = 0; i < tris.length; i += 3) {
    const [p, q, r] = tris.slice(i, i + 3);
    const [u, w] = [q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k])];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const A = Math.hypot(...n);
    if (A < 1e-7) continue;
    // (nach vorn weist die Seite, die das Wasser zeigt; eine schräge Bahn schaut nach oben)
    n = n.map((v) => (v / A) * 0.02);
    P.push(...[p, q, r].flatMap((e) => e.map((v, k) => v + n[k])));
    const oben = Math.max(p[1], q[1], r[1]);
    const hoch = oben - Math.min(p[1], q[1], r[1]);
    if (Math.abs(n[1]) > 0.004) continue; // (auf einer schrägen Bahn hängen keine Zapfen)
    for (let j = 0, m = Math.min(4, Math.round(A * 5 + rnd())); j < m; j++) {
      const l = Math.min(0.5, hoch * (0.5 + rnd() * 0.45));
      let [s, t] = [rnd(), rnd()];
      if (s + t > 1) [s, t] = [1 - s, 1 - t];
      const e = [0, 1, 2].map((k) => p[k] + u[k] * s + w[k] * t + n[k] * 1.5);
      // (von der Spitze hinauf, er hängt an der Kante, über die das Wasser fiel)
      if (l > 0.05) F.lathe(e[0], oben - l, e[2], [[0.004, 0], [0.035, l]], mix(ICE, 0xffffff, 0.3), { seg: 6, top: false });
    }
  }
  if (P.length) F.mesh(P, null, Array.from({ length: P.length / 3 }, (_, i) => i), ICE, { k: 1.05 });
}

/** Ein Turnschuh, der zum Trocknen oben liegt (Tidenbrunnen Wilhelmshaven): Sohle, Schaft, Schnürung. */
function shoe(b, x, y, z, ry) {
  const { F } = b;
  // (etwas größer als echt, damit man ihn aus dem Auto erkennt)
  b.xf([x, y, z], [0, ry, 0], 1.5, () => {
    F.rbox(0, 0, 0.02, 0.11, 0.035, 0.29, 0.045, 0xf2efe8, { seg: 3 });
    F.rbox(0, 0.035, 0.0, 0.1, 0.07, 0.24, 0.045, 0xc23b3b, { seg: 3 });
    F.rbox(0, 0.035, -0.08, 0.1, 0.12, 0.1, 0.04, 0xc23b3b, { seg: 3 });
    F.box(0, 0.105, 0.04, 0.05, 0.006, 0.12, 0xf7f7f7);
    F.box(0, 0.16, -0.08, 0.075, 0.004, 0.07, 0x2a2a2a);
  });
}

/** Bauzaun: Gitterfelder (w × h) auf Betonfüßen im Ring vom Radius R um die Mitte, mit Lücke vorn für keine Kamera. H: um einen
 * niedrigen Brunnen steht ein hüfthohes Absperrgitter, hinter zwei Metern Draht erkannte ihn aus dem Wagen niemand. */
function bauzaun(b, R, H = 2) {
  const { F } = b;
  const W = H < 1.5 ? 2.4 : 3.4;
  const reihen = Math.round(H * 3.5);
  const n = Math.max(6, Math.ceil((2 * Math.PI * R) / W));
  const chord = 2 * R * Math.sin(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 2 * Math.PI;
    const a1 = ((i + 1) / n) * 2 * Math.PI;
    const am = (a0 + a1) / 2;
    const cx = Math.sin(am) * R * Math.cos(Math.PI / n);
    const cz = Math.cos(am) * R * Math.cos(Math.PI / n);
    b.at(cx, 0, cz, am, () => {
      const w = chord - 0.06;
      // Rahmen aus Rohr
      F.rod([-w / 2, 0.14, 0], [-w / 2, H, 0], 0.022, ZINC, { seg: 5 });
      F.rod([w / 2, 0.14, 0], [w / 2, H, 0], 0.022, ZINC, { seg: 5 });
      F.rod([-w / 2, H, 0], [w / 2, H, 0], 0.02, ZINC, { seg: 5 });
      F.rod([-w / 2, 0.2, 0], [w / 2, 0.2, 0], 0.02, ZINC, { seg: 5 });
      // Gitter: senkrechte und waagrechte Drähte
      const nv = Math.max(6, Math.round(w / 0.28));
      for (let k = 1; k < nv; k++) {
        const x = -w / 2 + (k * w) / nv;
        F.box(x, 0.2, 0, 0.008, H - 0.2, 0.008, ZINC);
      }
      for (let k = 1; k < reihen; k++) F.box(0, 0.2 + (k * (H - 0.2)) / reihen, 0, w, 0.008, 0.008, ZINC);
      // Betonfüße an beiden Enden (mit dem Nachbarfeld geteilt, darum etwas breiter)
      for (const s of [-1, 1]) F.rbox(s * (w / 2 + 0.03), 0, 0, 0.62, 0.14, 0.2, 0.04, FOOT, { seg: 2 });
      // Schelle oben zum Nachbarfeld
      F.cyl(w / 2 + 0.03, H - 0.25, 0, 0.035, 0.035, 0.09, 0x3d3d3d, { seg: 6 });
    });
  }
}

/**
 * Das Rinnsal eines kaputten Brunnens: aus einer Düse, die hoch genug sitzt, langsam in die Richtung ihres Strahls,
 * bis es auf die erste Wasserfläche fällt, die unter ihm liegt. Genommen wird die erste Düse, deren Rinnsal dabei
 * durch keinen Stein fällt (stone: Dreiecke des Brunnens, ohne Wasser). Vorher fiel es immer bis zum großen Becken
 * und an Brunnen mit mehreren Schalen mitten durch die untere hindurch (Testfahrt 17.12.2026, Schalenbrunnen: „Hier
 * clippt sich das Wasser durch“); Düsen auf der Achse ließen es in ihre Säule rinnen. Gibt { p, v, yEnd } für
 * Part.jet zurück oder null. Geprüft in tools/brunnensicht-test.mjs.
 */
export function rinnsal(geo0, wy, stone = null) {
  if (!geo0) return null;
  const geo = geo0.index ? geo0.toNonIndexed() : geo0;
  const pool = trisOf(geo, POOL);
  const wahl = [];
  for (const q of nozzles(geo, 24, true)) {
    if (q[1] <= wy + 0.15) continue;
    // Richtung: die des Strahls, waagrecht; steigt er senkrecht, nach außen
    let [dx, dz, dy] = q.dir;
    let d = Math.hypot(dx, dz);
    if (d < 0.25) {
      dx = q[0];
      dz = q[2];
      d = Math.hypot(dx, dz);
    }
    // Auch eine senkrechte Mitteldüse kann über die vordere Lippe tröpfeln.
    if (d < 1e-3 && dy > 0.5) {
      dz = 1;
      d = 1;
    }
    // Ein Strahl, der nach unten fällt (auf der Achse der Wallace-Brunnen, unter dem Rohr in Gersfeld), tropft gerade hinunter
    if (dy < (d < 1e-3 ? -0.5 : -0.9)) {
      const r = { p: [q[0], q[1], q[2]], v: [0, 0, 0], yEnd: landung(pool, q, [0, 0, 0], wy) };
      if (!stone || frei(stone, r)) return r;
    }
    if (d < 1e-3) continue;
    dx /= d;
    dz /= d;
    // (2 cm vor der Mündung: aus dem Rohr heraus, nicht durch seine Lippe; wo der Rand im Weg ist, etwas kräftiger)
    const p = [q[0] + dx * 0.02, q[1], q[2] + dz * 0.02];
    for (const sp of TEMPO) {
      // Bei einem Steigrohr noch wenige Zentimeter aufwärts, damit der Bogen über den Rand kommt.
      const v = [dx * sp, dy > 0.9 ? 0.85 : 0.08, dz * sp];
      const r = { p, v, yEnd: landung(pool, p, v, wy) };
      if (!stone) return r;
      if (frei(stone, r)) return r;
      wahl.push(r);
    }
  }
  // (fällt jedes durch Stein, lieber keines als eines, das durchclippt)
  return stone ? null : wahl[0] ?? null;
}
const TEMPO = [0.45, 0.75, 1.1];

/** Punkte der Wurfbahn eines Rinnsals bis knapp über seine Landung (n Stücke). */
export function rinnsalBahn({ p, v, yEnd }, n = 24) {
  const g = 9.81;
  const y1 = yEnd + 0.02;
  const T = (v[1] + Math.sqrt(Math.max(0, v[1] * v[1] + 2 * g * (p[1] - y1)))) / g;
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = (T * i) / n;
    return [p[0] + v[0] * t, p[1] + v[1] * t - 0.5 * g * t * t, p[2] + v[2] * t];
  });
}

/** Fällt das Rinnsal durch keines der Dreiecke (ab dem dritten Stück: am Anfang sitzt die Düse im Stein)? */
function frei(tris, r) {
  const bahn = rinnsalBahn(r);
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const q of bahn.slice(2)) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], q[k] - 0.01);
    hi[k] = Math.max(hi[k], q[k] + 0.01);
  }
  const nah = [];
  for (let i = 0; i + 8 < tris.length; i += 9) {
    let raus = false;
    for (let k = 0; k < 3 && !raus; k++) {
      const a = tris[i + k];
      const b = tris[i + 3 + k];
      const c = tris[i + 6 + k];
      if (Math.max(a, b, c) < lo[k] || Math.min(a, b, c) > hi[k]) raus = true;
    }
    if (!raus) nah.push(i);
  }
  for (let j = 2; j < bahn.length - 1; j++) {
    const o = bahn[j];
    const d = [bahn[j + 1][0] - o[0], bahn[j + 1][1] - o[1], bahn[j + 1][2] - o[2]];
    for (const i of nah) if (schneidet(o, d, tris, i)) return false;
  }
  return true;
}

/** Trifft das Stück o → o + d das Dreieck ab tris[i] (neun Zahlen)? (Möller–Trumbore) */
function schneidet(o, d, T, i) {
  const e1 = [T[i + 3] - T[i], T[i + 4] - T[i + 1], T[i + 5] - T[i + 2]];
  const e2 = [T[i + 6] - T[i], T[i + 7] - T[i + 1], T[i + 8] - T[i + 2]];
  const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
  if (Math.abs(det) < 1e-12) return false;
  const s = [o[0] - T[i], o[1] - T[i + 1], o[2] - T[i + 2]];
  const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det;
  if (u < 0 || u > 1) return false;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
  if (v < 0 || u + v > 1) return false;
  const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
  return t > 1e-4 && t < 1;
}

/** Dreiecke (je neun Zahlen) aller Meshes des Brunnens außer dem Wasser und dem Zustand, im Raum des Brunnens. */
function steinDreiecke(group) {
  const out = [];
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const v = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.material === group.userData.waterMat || o.userData.zustand) return;
    const m = inv.clone().multiply(o.matrixWorld);
    const P = o.geometry.attributes.position;
    const I = o.geometry.index;
    const n = I ? I.count : P.count;
    for (let t = 0; t < n; t++) {
      v.fromBufferAttribute(P, I ? I.getX(t) : t).applyMatrix4(m);
      out.push(v.x, v.y, v.z);
    }
  });
  return out;
}

/** Höhe der ersten Wasserfläche (Dreiecke der Becken, waagrecht), auf die ein Strahl ab p mit v fällt; sonst wy. */
function landung(pool, p, v, wy) {
  const g = 9.81;
  const ebenen = [...new Set(pool.map((q) => Math.round(q[1] * 1000) / 1000))].filter((y) => y < p[1] - 0.02 && y > wy - 0.05).sort((a, b) => b - a);
  for (const y of ebenen) {
    const T = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * (p[1] - y))) / g;
    const x = p[0] + v[0] * T;
    const z = p[2] + v[2] * T;
    for (let i = 0; i + 2 < pool.length; i += 3) {
      const [a, b, c] = [pool[i], pool[i + 1], pool[i + 2]];
      if (Math.abs(a[1] - y) > 0.002 || Math.abs(b[1] - y) > 0.002 || Math.abs(c[1] - y) > 0.002) continue;
      if (imDreieck(x, z, a, b, c)) return y;
    }
  }
  return wy;
}

function imDreieck(x, z, a, b, c) {
  const s = (p, q) => (x - q[0]) * (p[2] - q[2]) - (p[0] - q[0]) * (z - q[2]);
  const d1 = s(a, b);
  const d2 = s(b, c);
  const d3 = s(c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

/**
 * Was man an einem Brunnen dieser Wasser-Geometrie (Part.pool/jet/drops, aKind) von einem Zustand sähe: becken = es
 * gibt eine Wasserfläche (still, leer, Eis), rinnsal = eine Düse sitzt hoch genug für das Rinnsal (kaputt). wy: Höhe
 * des Wassers. Für Prüfstände (tools/brunnensicht-test.mjs): Ein Zustand, den man nicht sähe, darf nicht gewürfelt
 * werden (game/zustand.js zustandFor).
 */
export function zustandSicht(geo0, wy) {
  if (!geo0) return { becken: false, rinnsal: false };
  const geo = geo0.index ? geo0.toNonIndexed() : geo0;
  return { becken: trisOf(geo, POOL).length > 0, rinnsal: nozzles(geo).some((p) => p[1] > wy + 0.15) };
}

/**
 * Bringt den Brunnen obj (Group aus kit.forPlace/onIsland, Mitte am Boden) in den Zustand z. core: Materialien des
 * Baukastens, isl: Radius seiner Insel. Gibt z zurück (auch in obj.userData.zustand).
 */
export function applyZustand(obj, z, core, isl) {
  obj.userData.zustand = z;
  if (!z || z === 'an') return z;
  const info = obj.userData.info || {};
  const wy = info.water ?? 0.5;
  const water = obj.children.find((m) => m.isMesh && m.material === core.water);
  obj.userData.waterMat = core.water;
  const geo0 = water ? water.geometry : null;
  // (seit B9 legt composeGeo gleiche Ecken zusammen, auch beim Wasser: Gelesen wird es hier Dreieck für Dreieck, als
  // Folge von je drei Ecken – sonst wären es Ecken aus verschiedenen Flächen, und Eis, leerer Boden und stilles
  // Wasser lagen als Zacken und Keile im Becken)
  const geo = geo0 && geo0.index ? geo0.toNonIndexed() : geo0;
  const b = new Bau({ lod: 0, zu: true });
  const rnd = rng(17 + Math.round(wy * 100));
  let stein = null;
  if (geo && water) {
    let next;
    if (z === 'aus' || z === 'kaputt') next = filterWater(geo, (k) => k === POOL, true);
    else if (z === 'leer' || z === 'gefroren') next = null;
    else next = geo; // zaun: das Wasser läuft
    if (next !== geo) {
      if (geo0.userData.merged) geo0.dispose();
      if (next) water.geometry = next;
      else obj.remove(water);
    }
    const pool = trisOf(geo, POOL, 'flach');
    if (z === 'leer' && pool.length) {
      // der Boden des Beckens, etwas tiefer als das Wasser stand: feucht und dunkel, ein paar Blätter
      stein = steinDreiecke(obj);
      const boden = wasserEbenen(pool).flatMap((e) => {
        const t = bodenTiefe(stein, e);
        return e.map(([x, y, zz]) => [x, y - t, zz]);
      });
      const top = obenAuf(boden);
      b.F.mesh(top.flat(), null, top.map((_, i) => i), DAMP, { k: 0.95 });
      const { platz } = beckenPlan(boden, rnd);
      for (let i = 0; i < 9; i++) {
        const p = platz(Math.hypot(0.09, 0.14) / 2);
        if (p) b.at(p.x, p.y + 0.005, p.z, rnd() * 6.3, () => b.F.box(0, 0, 0, 0.09, 0.004, 0.14, LEAF[i % 3]));
      }
    }
    if (z === 'gefroren') {
      eis(b, obj, geo, pool, rnd);
      eisfall(b, trisOf(geo, POOL, 'steil'), rnd);
    }
    if (z === 'kaputt') {
      // ein Rinnsal aus der ersten Düse, die hoch genug sitzt
      stein = steinDreiecke(obj);
      const r = rinnsal(geo, wy, stein);
      // (dünn und matt aus dem Rohr nach außen, wie es heraustropft)
      obj.userData.rinnsal = r;
      if (r) b.W.jet(r.p, r.v, r.yEnd, 0.02, 0x9fc6d8, { n: 8, seg: 5, r1: 0.012, speed: 0.35 });
    }
  }
  if (z === 'kaputt') {
    // oben auf Säule oder Figur; auf hohen Säulen und in hohen Schalen sähe man ihn nicht: dann liegt er auf dem
    // Beckenrand, möglichst vorn
    stein ??= steinDreiecke(obj);
    const top = mittenDrauf(stein, topNearAxis(obj, wy));
    const pool = geo ? trisOf(geo, POOL) : [];
    const oben = top && top[1] < wy + 3.4 ? [top[0], top[1] - 0.01, top[2], 0.7] : null;
    let platz = null;
    for (const a of ['oben', 0.5, 0, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const rand = a === 'oben' ? null : rimAt(stein, pool, wy, a);
      const q = a === 'oben' ? oben : rand && [...rand, a];
      platz ??= q;
      if (!q || !vonVorn(stein, [q[0], q[1] + 0.12, q[2]], (info.r ?? 2) + 1.8)) continue;
      platz = q;
      break;
    }
    if (platz) shoe(b, ...platz);
  }
  if (geo && geo !== geo0) geo.dispose();
  if (z === 'zaun') {
    const fr = info.r ?? 2;
    const R = Math.min(isl - 0.25, fr + 0.45);
    stein = steinDreiecke(obj);
    let hoch = 0;
    for (let i = 1; i < stein.length; i += 3) hoch = Math.max(hoch, stein[i]);
    bauzaun(b, Math.max(fr + 0.2, R), hoch < 2.6 ? 1.1 : 2);
  }
  const g = b.done({ name: 'zustand', kind: 'fountain', tints: [0xffffff] });
  const extra = compose(core, [{ g }], { shadows: true });
  extra.traverse((o) => {
    if (o.isMesh) o.userData.zustand = true;
  });
  obj.add(extra);
  return z;
}
