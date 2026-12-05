// Herrn Schönnbruns Suche (game/zustand.js): Der Hauptbrunnen eines Orts in seinem Zustand. „Viele waren aus, viele
// waren an. Ein paar waren kaputt, andere hatten einen Zaun.“ (BrunnenTV, Nürnberg 2018), dazu leer (Solingen, Genf)
// und zugefroren (Uelzen). Der Brunnen selbst bleibt aus dem Baukasten (geteilte Geometrie); hier bekommt das eine
// Exemplar am Platz sein eigenes Wasser (eine gefilterte Kopie) und was dazukommt (Eis, Schuh, Bauzaun) als eigene
// Meshes. Alles Eigene ist als verschmolzen markiert: release() (citycore.js) gibt es mit dem Brunnen frei.
//   aus       Strahlen, Tropfen und Ringe weg, das Wasser im Becken steht still
//   leer      kein Wasser, unten ein feuchter, dunkler Beckenboden mit ein paar Blättern
//   gefroren  eine Eisfläche statt Wasser, an jeder Düse ein Eisklumpen mit Zapfen
//   kaputt    das Becken steht still, aus einer Düse kommt nur ein Rinnsal, oben trocknet ein Schuh (Tidenbrunnen)
//   zaun      das Wasser läuft, rundherum ein Bauzaun aus Gitterfeldern auf Betonfüßen
import * as THREE from 'three';
import { Bau, compose, mix, rng } from './citycore.js';

// Wasserarten im Shader (citycore.js Part.pool/jet/drops/splash: aKind)
const POOL = 0;
const JET = 1;

const ICE = 0xdcecf4;
const ICE_DEEP = 0xa9cbe0;
const DAMP = 0x6c6a64;
const LEAF = [0x9a6b2f, 0xb88a3a, 0x7d5a2a];
const ZINC = 0xb9bec4;
const FOOT = 0x8e8a84;

/** Kopie der Wasser-Geometrie mit nur den Dreiecken, für die keep(kind) stimmt (still: Wellenringe aus). */
function filterWater(geo, keep, still = false) {
  const kd = geo.attributes.aKind.array;
  const n = geo.attributes.position.count;
  const take = [];
  for (let v = 0; v < n; v += 3) if (keep(kd[v])) take.push(v);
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

/** Die Dreiecke einer Wasserart als Liste von Eckpunkten [x, y, z] (je drei ein Dreieck). */
function trisOf(geo, kind) {
  const kd = geo.attributes.aKind.array;
  const P = geo.attributes.position.array;
  const out = [];
  for (let v = 0; v < kd.length; v += 3) {
    if (kd[v] !== kind) continue;
    for (let j = 0; j < 3; j++) out.push([P[(v + j) * 3], P[(v + j) * 3 + 1], P[(v + j) * 3 + 2]]);
  }
  return out;
}

/** Anfänge der Strahlen (Düsen): Eckpunkte der Strahlen mit Länge 0 (uv.y), zusammengefasst je Düse, höchstens max. */
function nozzles(geo, max = 24) {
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
    } else out.push({ s: [...p], n: 1 });
  }
  const list = out.map((q) => q.s.map((x) => x / q.n));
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

/**
 * Oberkante des Beckenrands in Richtung a (0 = vorn): gleich außerhalb der Wasserfläche der höchste Stein (aus den
 * Meshes des Brunnens), oder null.
 */
function rimAt(group, geo, wy, a) {
  const pool = geo ? trisOf(geo, POOL) : [];
  if (!pool.length) return null;
  const R = Math.max(...pool.map(([x, , z]) => Math.hypot(x, z)));
  const dx = Math.sin(a);
  const dz = Math.cos(a);
  let best = null;
  group.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.material === group.userData.waterMat || o.userData.zustand) return;
    const P = o.geometry.attributes.position.array;
    for (let i = 0; i < P.length; i += 3) {
      const along = P[i] * dx + P[i + 2] * dz;
      const across = Math.abs(P[i] * dz - P[i + 2] * dx);
      if (across < 0.5 && along > R - 0.05 && along < R + 0.6 && P[i + 1] < wy + 0.8 && (!best || P[i + 1] > best[1])) best = [P[i], P[i + 1], P[i + 2], along];
    }
  });
  if (!best) return null;
  // (mitten auf dem Rand: etwas weiter außen als die Wasserkante)
  const r = R + 0.16;
  return [dx * r, best[1], dz * r];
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

/** Bauzaun: Gitterfelder (w × h) auf Betonfüßen im Ring vom Radius R um die Mitte, mit Lücke vorn für keine Kamera. */
function bauzaun(b, R) {
  const { F } = b;
  const W = 3.4;
  const H = 2.0;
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
      for (let k = 1; k < 7; k++) F.box(0, 0.2 + (k * (H - 0.2)) / 7, 0, w, 0.008, 0.008, ZINC);
      // Betonfüße an beiden Enden (mit dem Nachbarfeld geteilt, darum etwas breiter)
      for (const s of [-1, 1]) F.rbox(s * (w / 2 + 0.03), 0, 0, 0.62, 0.14, 0.2, 0.04, FOOT, { seg: 2 });
      // Schelle oben zum Nachbarfeld
      F.cyl(w / 2 + 0.03, H - 0.25, 0, 0.035, 0.035, 0.09, 0x3d3d3d, { seg: 6 });
    });
  }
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
  const geo = water ? water.geometry : null;
  const b = new Bau({ lod: 0 });
  const rnd = rng(17 + Math.round(wy * 100));
  if (geo && water) {
    let next = null;
    if (z === 'aus' || z === 'kaputt') next = filterWater(geo, (k) => k === POOL, true);
    else if (z === 'leer' || z === 'gefroren') next = null;
    else next = geo; // zaun: das Wasser läuft
    if (next !== geo) {
      if (geo.userData.merged) geo.dispose();
      if (next) water.geometry = next;
      else obj.remove(water);
    }
    const pool = trisOf(geo, POOL);
    if (z === 'leer' && pool.length) {
      // der Boden des Beckens, etwas tiefer als das Wasser stand: feucht und dunkel, ein paar Blätter
      const idx = pool.map((_, i) => i);
      b.F.mesh(pool.map(([x, y, zz]) => [x, y - 0.16, zz]).flat(), null, idx, DAMP, { k: 0.95 });
      const R = Math.max(...pool.map(([x, , zz]) => Math.hypot(x, zz)));
      for (let i = 0; i < 9; i++) {
        const a = rnd() * Math.PI * 2;
        const r = (0.25 + rnd() * 0.65) * R;
        const p = pool.find(() => true);
        b.at(Math.sin(a) * r, p[1] - 0.155, Math.cos(a) * r, rnd() * 6.3, () => b.F.box(0, 0, 0, 0.09, 0.004, 0.14, LEAF[i % 3]));
      }
    }
    if (z === 'gefroren') {
      // Eis an Stelle des Wassers (matt weiß-blau, zur Mitte tiefer), an jeder Düse ein Eisklumpen mit Zapfen
      if (pool.length) {
        const idx = pool.map((_, i) => i);
        b.F.mesh(pool.map(([x, y, zz]) => [x, y + 0.012, zz]).flat(), null, idx, ICE, { k: 1.05 });
        // ein paar Risse und dunklere Flecken auf dem Eis
        const R = Math.max(...pool.map(([x, , zz]) => Math.hypot(x, zz)));
        const y0 = pool[0][1] + 0.016;
        for (let i = 0; i < 7; i++) {
          const a = rnd() * Math.PI * 2;
          const r = (0.2 + rnd() * 0.7) * R;
          b.at(Math.sin(a) * r, y0, Math.cos(a) * r, rnd() * 6.3, () => b.F.box(0, 0, 0, 0.012, 0.002, 0.3 + rnd() * 0.5, ICE_DEEP));
        }
      }
      for (const [x, y, zz] of nozzles(geo)) {
        b.F.ball(x, y, zz, 0.07, ICE, { ws: 7, hs: 5 });
        b.F.lathe(x, y - 0.03, zz, [[0.035, 0], [0.004, -0.22 - rnd() * 0.12]], mix(ICE, 0xffffff, 0.3), { seg: 6 });
      }
    }
    if (z === 'kaputt') {
      // ein Rinnsal aus der ersten Düse, die hoch genug sitzt
      const nz = nozzles(geo).filter((p) => p[1] > wy + 0.15);
      const p = nz[0];
      if (p) {
        // (dünn und matt aus dem Rohr nach außen, wie es heraustropft)
        const d = Math.hypot(p[0], p[2]) || 1;
        b.W.jet([p[0], p[1], p[2]], [(p[0] / d) * 0.45, 0.08, (p[2] / d) * 0.45], wy, 0.02, 0x9fc6d8, { n: 8, seg: 5, r1: 0.012, speed: 0.35 });
      }
    }
  }
  if (z === 'kaputt') {
    const top = topNearAxis(obj, wy);
    // (auf hohen Säulen sähe man ihn nicht: dann liegt er vorn auf dem Beckenrand)
    if (top && top[1] < wy + 3.4) shoe(b, top[0], top[1] - 0.01, top[2], 0.7);
    else {
      const rim = rimAt(obj, geo, wy, 0.5);
      if (rim) shoe(b, rim[0], rim[1], rim[2], 0.5 + Math.PI / 2);
    }
  }
  if (z === 'zaun') {
    const fr = info.r ?? 2;
    const R = Math.min(isl - 0.25, fr + 0.45);
    bauzaun(b, Math.max(fr + 0.2, R));
  }
  const g = b.done({ name: 'zustand', kind: 'fountain', tints: [0xffffff] });
  const extra = compose(core, [{ g }], { shadows: true });
  extra.traverse((o) => {
    if (o.isMesh) o.userData.zustand = true;
  });
  obj.add(extra);
  return z;
}
