// Stadt-Baukasten, Teil Gehende: Menschen, die im Ort wirklich den Gehweg entlanggehen. Früher standen sie in der
// Haltung 'walk' still – mitten im Schritt eingefroren. Jetzt geht jeder auf seiner Spur des Gehwegs zwischen zwei
// Hindernissen hin und her (layout.js planWalkers): ein Stück gehen, kurz stehen bleiben, umdrehen, zurückgehen.
// Die Schritte kommen aus people.js walkFrames (zehn Bilder eines Doppelschritts und eins im Stehen, Ecke für Ecke
// gleich gebaut); hier werden je Bild zwei benachbarte überblendet, gedreht und an ihren Platz gesetzt. Alle Gehenden
// eines Orts liegen in einer Geometrie je Material (zwei Draw Calls), nur ihre Lage und Normalen ändern sich.
// Alles hängt allein von der Zeit ab (kein Zustand): wer zur selben Zeit hinsieht, sieht dasselbe.
import * as THREE from 'three';
import { geoRaten, FLECK, fleckNormalen } from './citycore.js';
import { amStueck, ohneWurf } from '../../util.js';
import { FAR_LAYER } from '../farshadow.js';
import { schrittRaten, WALK_FRAMES } from './people.js';

export const WALKERS = {
  pause: [1.2, 3.2], // so lange bleibt einer am Ende seines Wegs stehen (s)
  turn: 0.7, // so lange dreht er sich um (s)
  blend: 0.35, // so lange geht der Schritt in den Stand über und zurück (s)
  near: 260, // nur wer so nah am Wagen ist (m längs der Straße), bewegt sich jedes Bild
};

const frameCache = new Map();
/** Bilder einer Art (und eines Hundefells), vorbereitet zum Überblenden: matte (tint, dann fixed) und gloss je Bild; in Teilen. */
function* framesOf(kind, dogCol) {
  const key = kind + '|' + dogCol;
  let f = frameCache.get(key);
  if (f) return f;
  const src = yield* schrittRaten(kind, dogCol);
  const cat = (a, b) => {
    const out = new Float32Array((a ? a.length : 0) + (b ? b.length : 0));
    if (a) out.set(a);
    if (b) out.set(b, a ? a.length : 0);
    return out;
  };
  const arr = (g, n) => (g ? g.attributes[n].array : null);
  const prep = (g) => ({
    mp: cat(arr(g.tint, 'position'), arr(g.fixed, 'position')),
    mn: cat(arr(g.tint, 'normal'), arr(g.fixed, 'normal')),
    gp: arr(g.gloss, 'position') ?? new Float32Array(0),
    gn: arr(g.gloss, 'normal') ?? new Float32Array(0),
  });
  f = { walk: src.walk.map(prep), stand: prep(src.stand), geo: src.stand, s: src.s, stride: src.stride, dog: src.dog };
  frameCache.set(key, f);
  return f;
}

/**
 * Zeitplan eines Gehenden: von a nach b (u längs der Straße), stehen, umdrehen, zurück, stehen, umdrehen.
 * Liefert für die Zeit t { u, ry (Blick), g (Doppelschritt 0 … 1), st (0 gehend … 1 stehend) }.
 */
function stateAt(w, t, out) {
  const L = w.b - w.a;
  const T = w.T;
  let k = (((t + w.off) % T) + T) % T;
  const half = T / 2;
  const back = k >= half;
  if (back) k -= half;
  // Blick: vorwärts (u wächst) heißt −z, also ry = π; rückwärts ry = 0
  const fwdRy = back ? 0 : Math.PI;
  const walkT = L / w.v;
  if (k < walkT) {
    const d = k * w.v;
    out.u = back ? w.b - d : w.a + d;
    out.ry = fwdRy;
    out.g = (d / w.stride) % 1;
    // aus dem Stand in den Schritt
    out.st = Math.max(0, 1 - k / WALKERS.blend);
    return out;
  }
  k -= walkT;
  out.u = back ? w.a : w.b;
  out.g = (walkT * w.v / w.stride) % 1;
  out.st = Math.min(1, k / WALKERS.blend);
  if (k < w.pause) {
    out.ry = fwdRy;
    return out;
  }
  // umdrehen: die kürzere Richtung, je Gehendem fest
  const q = Math.min(1, (k - w.pause) / WALKERS.turn);
  const e = q * q * (3 - 2 * q);
  out.ry = fwdRy + w.spin * Math.PI * e;
  return out;
}

/**
 * Gruppe aller Gehenden eines Orts. list: plan.walkers (layout.js: { kind, tint, dogCol, x, y, a, b, u0, off, speed,
 * pause, spin }). core: Materialien des Baukastens. update(t, carU): carU = Ort des Wagens längs der Straße (m ab
 * Ortsbeginn) – nur wer in WALKERS.near davon geht, bewegt sich in diesem Bild.
 */
export const buildWalkers = (core, list) => (list && list.length ? amStueck(gehendeRaten(core, list)) : null);
/** buildWalkers in Teilen (xxl/raten.js), für mindestens einen Gehenden. */
export function* gehendeRaten(core, list) {
  const bilder = [];
  for (const p of list) bilder.push(yield* framesOf(p.kind, p.dogCol));
  const ws = list.map((p, i) => {
    const F = bilder[i];
    // Schrittlänge des Körpers (mensch.js masse().schritt: längere Beine, längere Schritte)
    const stride = F.stride;
    // ein Doppelschritt je Takt: der Fuß am Boden gleitet so schnell zurück, wie die Figur vorangeht
    const v = stride * p.cadence;
    const L = p.b - p.a;
    const T = 2 * (L / v + p.pause + WALKERS.turn);
    return { ...p, F, stride, v, T, mo: 0, go: 0, u: p.u0 };
  }).sort((a, b) => a.a - b.a);
  // erste Lage: stehend am Startpunkt; composeGeo bringt Farben (Instanzfarbe der Kleidung) und Reihenfolge
  const items = ws.map((w) => ({ g: w.F.geo, x: w.x, y: w.y, z: -w.u0, ry: 0, tint: w.tint }));
  // ohne Index: jede Figur verschiebt ihre Ecken Bild für Bild einzeln (Lagen mp/gp in Reihenfolge der Quelle)
  const geo = yield* geoRaten(items, { teilen: false });
  yield;
  let mo = 0;
  let go = 0;
  for (const w of ws) {
    w.mo = mo;
    w.go = go;
    mo += w.F.stand.mp.length;
    go += w.F.stand.gp.length;
  }
  const group = new THREE.Group();
  group.name = 'Gehende';
  const meshes = [];
  const add = (g, mat, cast) => {
    if (!g) return null;
    g.attributes.position.setUsage(THREE.DynamicDrawUsage);
    g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    // Hülle: alle Wege samt Kopfhöhe (die Figuren laufen darin hin und her)
    let x0 = Infinity;
    let x1 = -Infinity;
    let z0 = Infinity;
    let z1 = -Infinity;
    for (const w of ws) {
      x0 = Math.min(x0, w.x - 1.2);
      x1 = Math.max(x1, w.x + 1.2);
      z0 = Math.min(z0, -w.b - 1.2);
      z1 = Math.max(z1, -w.a + 1.2);
    }
    g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, ws[0].y + 2.5, z1));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    if (cast) m.layers.enable(FAR_LAYER);
    m.receiveShadow = true;
    group.add(m);
    meshes.push(m);
    return m;
  };
  const matte = add(geo.matte, core.matte, true);
  const gloss = add(geo.gloss, core.glossy, false);
  // weiche Bodenflecken (citycore.js FLECK, Paket B3): einer unter jedem Gehenden, einer unter seinem Hund; sie gehen
  // mit (ein Netz, ein Zeichenaufruf; ohneWurf wie in compose). Je Fleck [Gehender, Platz x, z in Figur-Koordinaten,
  // Breite, Tiefe]
  const spots = [];
  ws.forEach((w, k) => {
    w.fo = spots.length;
    spots.push([k, 0, 0, 0.8 * w.F.s, 0.7 * w.F.s]);
    if (w.F.dog) spots.push([k, w.F.dog[0], w.F.dog[2], 0.6, 0.85]);
    w.fn = spots.length - w.fo;
  });
  const fg = ohneWurf(() => new THREE.BufferGeometry());
  const fp = new Float32Array(spots.length * 12);
  const fuv = new Float32Array(spots.length * 8);
  const fi = [];
  spots.forEach((_, j) => {
    fuv.set([0, 0, 1, 0, 1, 1, 0, 1], j * 8);
    fi.push(j * 4, j * 4 + 2, j * 4 + 1, j * 4, j * 4 + 3, j * 4 + 2);
  });
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3).setUsage(THREE.DynamicDrawUsage));
  // (Normalen: sonst ein eigenes Programm, siehe citycore.js fleckGeo)
  fg.setAttribute('normal', new THREE.BufferAttribute(fleckNormalen(spots.length * 4), 3));
  fg.setAttribute('uv', new THREE.BufferAttribute(fuv, 2));
  fg.setIndex(fi);
  // gehört diesem Ort allein: release() (citycore.js) gibt es mit ihm frei (Audit 8, Befund BK-3, 16.12.2026: ohne das
  // Kennzeichen blieb das Netz jedes Orts mit Gehenden bis zum Ende der Fahrt im Speicher und auf der Grafikkarte)
  fg.userData.merged = true;
  fg.boundingBox = matte.geometry.boundingBox.clone();
  fg.boundingSphere = matte.geometry.boundingSphere.clone();
  const flecken = ohneWurf(() => new THREE.Mesh(fg, core.fleck));
  flecken.name = 'Bodenflecken';
  flecken.renderOrder = -1;
  group.add(flecken);
  // Flecken eines Gehenden an seinen Platz (gedreht wie die Figur: c, s aus ry)
  const fleckAn = (w, c, s, x, y, z) => {
    for (let j = w.fo; j < w.fo + w.fn; j++) {
      const [, ox, oz, fw, fd] = spots[j];
      const cx = x + ox * c + oz * s;
      const cz = z - ox * s + oz * c;
      let o = j * 12;
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const lx = (u - 0.5) * fw;
        const lz = (v - 0.5) * fd;
        fp[o] = cx + lx * c + lz * s;
        fp[o + 1] = y + FLECK.y;
        fp[o + 2] = cz - lx * s + lz * c;
        o += 3;
      }
    }
  };
  const st = { u: 0, ry: 0, g: 0, st: 0 };
  const write = (dstP, dstN, off, A, B, S, wa, wb, ws_, c, s, x, y, z) => {
    for (let i = 0; i < A.p.length; i += 3) {
      const px = A.p[i] * wa + B.p[i] * wb + S.p[i] * ws_;
      const py = A.p[i + 1] * wa + B.p[i + 1] * wb + S.p[i + 1] * ws_;
      const pz = A.p[i + 2] * wa + B.p[i + 2] * wb + S.p[i + 2] * ws_;
      const nx = A.n[i] * wa + B.n[i] * wb + S.n[i] * ws_;
      const ny = A.n[i + 1] * wa + B.n[i + 1] * wb + S.n[i + 1] * ws_;
      const nz = A.n[i + 2] * wa + B.n[i + 2] * wb + S.n[i + 2] * ws_;
      const o = off + i;
      dstP[o] = x + px * c + pz * s;
      dstP[o + 1] = y + py;
      dstP[o + 2] = z - px * s + pz * c;
      dstN[o] = nx * c + nz * s;
      dstN[o + 1] = ny;
      dstN[o + 2] = -nx * s + nz * c;
    }
  };
  const view = (f, which) => (which ? { p: f.gp, n: f.gn } : { p: f.mp, n: f.mn });
  let lastT = NaN;
  const update = (t, carU = null) => {
    if (t === lastT) return;
    lastT = t;
    let lo = Infinity;
    let hi = -1;
    for (let k = 0; k < ws.length; k++) {
      const w = ws[k];
      if (carU !== null && (w.b < carU - WALKERS.near || w.a > carU + WALKERS.near)) continue;
      lo = Math.min(lo, k);
      hi = k;
      stateAt(w, t, st);
      w.u = st.u;
      const f = st.g * WALK_FRAMES;
      const i0 = Math.floor(f) % WALK_FRAMES;
      const i1 = (i0 + 1) % WALK_FRAMES;
      const fr = f - Math.floor(f);
      const wa = (1 - fr) * (1 - st.st);
      const wb = fr * (1 - st.st);
      const c = Math.cos(st.ry);
      const s = Math.sin(st.ry);
      const z = -st.u;
      for (const [mesh, which, off] of [[matte, 0, w.mo], [gloss, 1, w.go]]) {
        if (!mesh) continue;
        const A = view(w.F.walk[i0], which);
        if (!A.p.length) continue;
        write(mesh.geometry.attributes.position.array, mesh.geometry.attributes.normal.array, off, A, view(w.F.walk[i1], which), view(w.F.stand, which), wa, wb, st.st, c, s, w.x, w.y, z);
      }
      fleckAn(w, c, s, w.x, w.y, z);
    }
    if (hi < 0) return;
    const fa = fg.attributes.position;
    fa.clearUpdateRanges();
    fa.addUpdateRange(ws[lo].fo * 12, (ws[hi].fo + ws[hi].fn - ws[lo].fo) * 12);
    fa.needsUpdate = true;
    // nur das Stück der Puffer neu hochladen, in dem sich etwas bewegt hat (die Gehenden liegen nach u sortiert)
    for (const [mesh, key, size] of [[matte, 'mo', 'mp'], [gloss, 'go', 'gp']]) {
      if (!mesh) continue;
      const start = ws[lo][key];
      const end = ws[hi][key] + ws[hi].F.stand[size].length;
      for (const n of ['position', 'normal']) {
        const at = mesh.geometry.attributes[n];
        at.clearUpdateRanges();
        at.addUpdateRange(start, end - start);
        at.needsUpdate = true;
      }
    }
  };
  update(0);
  group.userData.update = update;
  group.userData.walkers = ws;
  group.userData.stateAt = (k, t) => stateAt(ws[k], t, { u: 0, ry: 0, g: 0, st: 0 });
  group.userData.info = { n: ws.length, animated: true };
  return group;
}
