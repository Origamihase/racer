// Was man über einen Brunnen hört, sieht man auch (Testfahrt in Wüstenrot, 13.12.2026: Der Ziehbrunnen war „aus Eis“,
// zu sehen war keins, und von unten sah man durch sein Dach; Michael: „Wichtig wäre noch, dass man Eis sieht, wenn von
// Eis gesprochen wird“ und „dass alle Beschreibungen der Brunnen auch zum zu sehenden Brunnen passen“). Ohne Grafik,
// an der Geometrie des Spiels, für jede Brunnenart:
//   1. Dächer und Kuppeln: Keine nach oben schauende Fläche über Kopfhöhe ist von einer Kamera unter ihr (Zielkamera,
//      BrunnenTV, rundum auf 0,4 bis 1,2 m) durch ihre Rückseite zu sehen – Rückseiten zeichnet das Spiel nicht.
//   2. Zustände (game/zustand.js): Gewürfelt wird nur, was man sieht. Eis und leerer Boden liegen aus Augenhöhe
//      (1,6 m, rundum) wirklich im Bild, das Rinnsal (kaputt) hat seine Düse, und was eine Art nicht zeigen kann, steht
//      in UNSICHTBAR. Das Eis liegt nach oben gewickelt (sonst im Dunkeln) und nicht doppelt.
//   3. Texte (game/brunnentexte.js): Kein Becken am Ziehbrunnen, kein Strahl an einem Brunnen ohne Strahl, und an einem
//      Brunnen, der nicht an ist, sagt Mini Adam nichts über laufendes Wasser (ziel.js: auch der eigene Gruß trocken).
//   4. Der Trinkbrunnen in Seesen sieht aus wie auf den Fotos der Stadt (der Besitzer, 28.12.2026: „Wie das Original wäre
//      immer besser“): eine schlanke Säule, oben schräg abgeschnitten, kein Becken.
//   5. Der Fußball daneben sieht nach Fußball aus (der Besitzer am selben Tag: „Eher nach Eiscreme mit Schokosplittern
//      drauf.“): zwölf schwarze Fünfecke und zwanzig weiße Sechsecke, rundum geschlossen, und nichts steht heraus.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const ctx = new Proxy({}, {
  get(t, k) {
    if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k in t) return t[k];
    return () => {};
  },
  set(t, k, v) {
    t[k] = v;
    return true;
  },
});
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }) };

const { W } = await import('../src/curve.js');
const { createCityKit } = await import('../src/world/kit/city.js');
const { Bau } = await import('../src/world/kit/citycore.js');
const { ORTSBRUNNEN } = await import('../src/world/kit/brunnen-katalog.js');
const { SKULPTUREN } = await import('../src/world/kit/brunnen-skulpturen.js');
const { TRINKSTELLEN } = await import('../src/world/kit/brunnen-trinkstellen.js');
const { applyZustand, zustandSicht, rinnsalBahn, trisOf } = await import('../src/world/kit/brunnen-zustand.js');
const { allPasses, kleidKey } = await import('../src/world/kit/brunnenpass.js');
const { places, townLen } = await import('../src/map/graph.js');
const { jedesKleid } = await import('./lib/festkleider.mjs');
const { goalKind } = await import('../src/world/kit/layout.js');
const { zierPlan } = await import('../src/world/kit/brunnen-zier.js');
const { squareOf } = await import('../src/world/xxl/plan.js');
const { CLASSIC, ONE_SIDED, brunnenSpitzen, shotPose, tvShots } = await import('../src/world/xxl/brunnentv.js');
const { J } = await import('../src/game/trip.js');
const { zustandFor, UNSICHTBAR, UNSICHTBAR_ORT, unsichtbar, ZUSTAND_TEXTE } = await import('../src/game/zustand.js');
const { folgeTexte, OHNE_BECKEN, BECKEN_WORT } = await import('../src/game/brunnentexte.js');
const { MASSE } = await import('../src/game/brunnenmasse.js');
const { ZUSTAND } = await import('../src/game/wertung.js');
const { VOR, bogenMass, makeRegenbogen } = await import('../src/world/xxl/regenbogen.js');
const { rechner } = await import('./lib/glsl.mjs');
const { ZielPart } = await import('../src/game/parts/ziel.js');
const { CHAT, SCHOENER_BRUNNEN } = await import('../src/data.js');
const { mulberry32 } = await import('../src/util.js');

let fails = 0;
let checks = 0;
const ok = (c, msg) => {
  checks++;
  if (!c) {
    fails++;
    if (fails <= (process.env.LOCH ? 999 : 30)) console.error('FEHLER: ' + msg);
  }
};

const kit = createCityKit(W).fountains;
const KINDS = [...new Set([...allPasses().values()].map((p) => p.kind))].sort();

/**
 * Alle Dreiecke (je drei Ecken) der Meshes von obj, ohne das Wasser (es ist durchsichtig und zeichnet beide Seiten).
 * mitZustand, mitStein: was der Zustand dazustellt (Eis, Schuh, Bauzaun) und der Brunnen selbst.
 */
function dreiecke(obj, mitZustand = true, mitStein = true) {
  const out = [];
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.material === kit.core.water) return;
    if (!(o.userData.zustand ? mitZustand : mitStein)) return;
    const g = o.geometry;
    const P = g.attributes.position.array;
    const I = g.index ? g.index.array : null;
    const n = I ? I.length : P.length / 3;
    const e = o.matrixWorld.elements;
    const at = (i) => [e[0] * P[i * 3] + e[4] * P[i * 3 + 1] + e[8] * P[i * 3 + 2] + e[12], e[1] * P[i * 3] + e[5] * P[i * 3 + 1] + e[9] * P[i * 3 + 2] + e[13], e[2] * P[i * 3] + e[6] * P[i * 3 + 1] + e[10] * P[i * 3 + 2] + e[14]];
    for (let t = 0; t < n; t += 3) out.push([at(I ? I[t] : t), at(I ? I[t + 1] : t + 1), at(I ? I[t + 2] : t + 2), o.userData.zustand === true, istRot(g, I ? I[t] : t), farbe(g, I ? I[t] : t)]);
  });
  return out;
}

const farbe = (g, i) => [0, 1, 2].map((k) => g.attributes.color?.array[i * 3 + k] ?? 1);
/** Das Rot des Turnschuhs (brunnen-zustand.js shoe). */
function istRot(g, i) {
  const c = g.attributes.color?.array;
  return !!c && c[i * 3] > 2 * c[i * 3 + 1];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Trifft der Strahl o → o + d (ohne Anfang und Ende) das Dreieck? (Möller–Trumbore) */
function trifft(o, d, [a, b, c]) {
  const ax = a[0];
  const ay = a[1];
  const az = a[2];
  const dx = d[0];
  const dy = d[1];
  const dz = d[2];
  const ux = b[0] - ax;
  const uy = b[1] - ay;
  const uz = b[2] - az;
  const vx = c[0] - ax;
  const vy = c[1] - ay;
  const vz = c[2] - az;
  const px = dy * vz - dz * vy;
  const py = dz * vx - dx * vz;
  const pz = dx * vy - dy * vx;
  const det = ux * px + uy * py + uz * pz;
  if (Math.abs(det) < 1e-12) return false;
  const sx = o[0] - ax;
  const sy = o[1] - ay;
  const sz = o[2] - az;
  const u = (sx * px + sy * py + sz * pz) / det;
  if (u < 0 || u > 1) return false;
  const qx = sy * uz - sz * uy;
  const qy = sz * ux - sx * uz;
  const qz = sx * uy - sy * ux;
  const v = (dx * qx + dy * qy + dz * qz) / det;
  if (v < 0 || u + v > 1) return false;
  const t = (vx * qx + vy * qy + vz * qz) / det;
  return t > 1e-4 && t < 0.995;
}
/** Sieht eine der Kameras (Liste von Punkten) den Punkt Q, ohne dass ein Dreieck dazwischen liegt? */
function sieht(kameras, Q, tris) {
  for (const o of kameras) {
    const d = sub(Q, o);
    let frei = true;
    for (let i = 0; i < tris.length && frei; i++) if (trifft(o, d, tris[i])) frei = false;
    if (frei) return true;
  }
  return false;
}
const rundum = (r, h, n = 12) => Array.from({ length: n }, (_, k) => [Math.sin((k / n) * Math.PI * 2) * r, h, Math.cos((k / n) * Math.PI * 2) * r]);

// --- 1. Dächer von unten ----------------------------------------------------------------------------------------
// Je Art: Zellen (10 cm) einer nach oben schauenden Fläche über 1,7 m, unter der keine nach unten schauende liegt und
// deren Unterseite eine Kamera unter ihr sieht. Was bleibt, sind Kanten (Zierleisten, Ränder von Schalen); die Grenze
// liegt knapp über dem gemessenen Stand (13.12.2026). Vorher: Ziehbrunnen 353 Zellen, Holzbrunnen 16.
const DACH_GRENZE = { fountainWell: 6, fountainWood: 6, fountainGothic: 48, fountainCascade: 55, fountainGrand: 30, fountainSphere: 20, fountainBoss: 16, fountainPilz: 12, fountainTempel: 10, fountainStar: 14, fountainObelisk: 6 };
const C = 0.1;
for (const k of KINDS) {
  const obj = kit.build(k);
  const tris = dreiecke(obj);
  const up = new Map();
  const down = new Map();
  for (const [a, b, c] of tris) {
    const n = cross(sub(b, a), sub(c, a));
    const L = Math.hypot(...n);
    if (L < 1e-9 || Math.abs(n[1] / L) < 0.25) continue;
    const m = n[1] > 0 ? up : down;
    const u = sub(b, a);
    const v = sub(c, a);
    const S = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...v)) / (C / 2)));
    for (let i = 0; i <= S; i++) {
      for (let j = 0; j <= S - i; j++) {
        const p = [a[0] + (u[0] * i + v[0] * j) / S, a[1] + (u[1] * i + v[1] * j) / S, a[2] + (u[2] * i + v[2] * j) / S];
        if (n[1] > 0 && p[1] < 1.7) continue;
        const key = Math.round(p[0] / C) + ',' + Math.round(p[2] / C);
        if (!m.has(key)) m.set(key, []);
        m.get(key).push(p[1]);
      }
    }
  }
  const kameras = [...rundum(4, 1.2), ...rundum(6, 0.6), ...rundum(3, 0.4)];
  let offen = 0;
  const flach = tris.map(([a, b, c]) => [a, b, c]);
  for (const [key, ys] of up) {
    const top = Math.min(...ys);
    const d = down.get(key);
    if (d && d.some((y) => y <= top + 0.02 && y > 1.2)) continue;
    const [ix, iz] = key.split(',').map(Number);
    const Q = [ix * C, top - 0.03, iz * C];
    if (sieht(kameras.filter((o) => o[1] < Q[1]), Q, flach)) offen++;
  }
  ok(offen <= (DACH_GRENZE[k] ?? 4), `${k}: ${offen} Stellen eines Dachs oder einer Kuppel sind von unten durchsichtig (Grenze ${DACH_GRENZE[k] ?? 4})`);
}

// --- 1b. Löcher an den Brunnen der Orte -------------------------------------------------------------------------
// Audit 11 R58-B2: Seit jeder Ort seinen eigenen Brunnen hat, prüft Teil 1 nur noch die Vorlagen. An 55 Orten sah man
// durch Dächer, Decken, Hörner und Ziegelwände. Hier rundum aus Augenhöhe und aus der Zielkamera gerendert (je Ort neun
// Blicke, 160 × 120): Liegt vorn eine Rückseite und die nächste gezeichnete Fläche mehr als 4 cm dahinter, ist dort im
// Spiel ein Loch. R59-B6: Mit der ersten Grenze (40) blieben an 230 Brunnen kleinere stehen, Mäntel, Hüte, Haare,
// Schuhsohlen, Rohrenden und Kübel ohne Unterseite. Jetzt schließt der Baukasten sie an jedem Brunnen selbst (Bau.zu).
const LOCH_GRENZE = 8; // Bildpunkte; was bleibt, sind Augen und Wangen, flach auf dem Kopf, von hinten
const [BB, BH] = [160, 120];
// Der letzte Blick (tiefen), je Bildpunkt: Kehrwert der Tiefe der vordersten gezeichneten Fläche, der zweiten dahinter und
// der vordersten überhaupt (rueck: sie zeigt ihre Rückseite), dazu die Nummern der ersten beiden Dreiecke
const vorn = new Float32Array(BB * BH);
const zweit = new Float32Array(BB * BH);
const alles = new Float32Array(BB * BH);
const rueck = new Uint8Array(BB * BH);
const wer = new Int32Array(BB * BH);
const wer2 = new Int32Array(BB * BH);
/** Dreiecke (dreiecke) als ein Zahlenfeld für tiefen, je neun Zahlen. */
function flach(tris) {
  const T = new Float64Array(tris.length * 9);
  let i = 0;
  for (const t of tris) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) T[i++] = t[k][j];
  return T;
}
/** Rendert die Dreiecke T (flach) aus dem Punkt auge zum Punkt ziel. Danach zählen loecher, flimmern und zeigt. */
function tiefen(T, auge, ziel) {
  const f = sub(ziel, auge);
  const L = Math.hypot(...f);
  for (let i = 0; i < 3; i++) f[i] /= L;
  const q = Math.hypot(f[0], f[2]);
  const r = [-f[2] / q, 0, f[0] / q];
  const u = cross(r, f);
  const S = BH / 2 / Math.tan((55 * Math.PI) / 360);
  const [ox, oy, oz] = auge;
  const [fx, fy, fz] = f;
  const [rx, ry, rz] = r;
  const [ux, uy, uz] = u;
  vorn.fill(0);
  zweit.fill(0);
  alles.fill(0);
  rueck.fill(0);
  wer.fill(-1);
  wer2.fill(-1);
  // der Boden schließt das Bild nach unten ab
  for (let y = BH / 2; y < BH; y++) {
    const d = f[1] + ((BH / 2 - y - 0.5) / S) * u[1];
    if (d < 0) for (let x = 0; x < BB; x++) vorn[y * BB + x] = alles[y * BB + x] = -d / auge[1];
  }
  for (let i = 0, nr = 0; i < T.length; i += 9, nr++) {
    const x0 = T[i] - ox;
    const y0 = T[i + 1] - oy;
    const z0 = T[i + 2] - oz;
    const ta = x0 * fx + y0 * fy + z0 * fz;
    if (ta < 0.05) continue;
    const x1 = T[i + 3] - ox;
    const y1 = T[i + 4] - oy;
    const z1 = T[i + 5] - oz;
    const tb = x1 * fx + y1 * fy + z1 * fz;
    if (tb < 0.05) continue;
    const x2 = T[i + 6] - ox;
    const y2 = T[i + 7] - oy;
    const z2 = T[i + 8] - oz;
    const tc = x2 * fx + y2 * fy + z2 * fz;
    if (tc < 0.05) continue;
    const ax = BB / 2 + (S * (x0 * rx + y0 * ry + z0 * rz)) / ta;
    const ay = BH / 2 - (S * (x0 * ux + y0 * uy + z0 * uz)) / ta;
    const az = 1 / ta;
    const bx = BB / 2 + (S * (x1 * rx + y1 * ry + z1 * rz)) / tb;
    const by = BH / 2 - (S * (x1 * ux + y1 * uy + z1 * uz)) / tb;
    const bz = 1 / tb;
    const cx = BB / 2 + (S * (x2 * rx + y2 * ry + z2 * rz)) / tc;
    const cy = BH / 2 - (S * (x2 * ux + y2 * uy + z2 * uz)) / tc;
    const cz = 1 / tc;
    const A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(A) < 1e-9) continue;
    // die Bildpunkte, deren Mitte im Kasten um das Dreieck liegt
    const xa = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5));
    const xe = Math.min(BB - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
    if (xa > xe) continue;
    const ye = Math.min(BH - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); y <= ye; y++) {
      const Y = y + 0.5;
      for (let x = xa; x <= xe; x++) {
        const X = x + 0.5;
        const g = ((bx - X) * (cy - Y) - (cx - X) * (by - Y)) / A;
        if (g < 0) continue;
        const h = ((cx - X) * (ay - Y) - (ax - X) * (cy - Y)) / A;
        if (h < 0 || g + h > 1) continue;
        const z = g * az + h * bz + (1 - g - h) * cz;
        const k = y * BB + x;
        if (A < 0 && z > vorn[k]) {
          zweit[k] = vorn[k];
          wer2[k] = wer[k];
          vorn[k] = z;
          wer[k] = nr;
        } else if (A < 0 && z > zweit[k]) {
          zweit[k] = z;
          wer2[k] = nr;
        }
        if (z > alles[k]) {
          alles[k] = z;
          rueck[k] = A < 0 ? 0 : 1;
        }
      }
    }
  }
}
/** Bildpunkte des letzten Blicks, an denen vorn eine Rückseite liegt und die nächste gezeichnete Fläche dahinter fehlt. */
function loecher() {
  let n = 0;
  for (let k = 0; k < vorn.length; k++) if (rueck[k] && 1 / vorn[k] - 1 / alles[k] > 0.04) n++;
  return n;
}
/** Bildpunkte des letzten Blicks (auf tris), an denen zwei verschieden helle Flächen in derselben Ebene liegen. */
function flimmern(tris) {
  let n = 0;
  for (let k = 0; k < vorn.length; k++) {
    if (wer[k] < 0 || wer2[k] < 0 || Math.abs(1 / zweit[k] - 1 / vorn[k]) > 0.0015) continue;
    const [a, b] = [tris[wer[k]], tris[wer2[k]]];
    const [na, nb] = [a, b].map((t) => cross(sub(t[1], t[0]), sub(t[2], t[0])));
    if (dot(na, nb) > 0.999 * Math.hypot(...na) * Math.hypot(...nb) && a[5].reduce((m, v, i) => m + Math.abs(v - b[5][i]), 0) > 0.06) n++;
  }
  return n;
}
/** Bildpunkte des letzten Blicks (auf tris) mit einem Dreieck vorn, für das sicht stimmt. */
const zeigt = (tris, sicht) => wer.reduce((m, nr) => m + (nr >= 0 && sicht(tris[nr]) ? 1 : 0), 0);

/**
 * Wie der Schuh (seine Dreiecke) auf dem Stein (tris) steht, alle 5 cm unter der Sohle abgetastet: der Anteil der Sohle mit
 * Stein gleich darunter (auf), der Anteil, der im Stein steckt oder unter ihm klemmt (drin), und ob die Mitte aufliegt.
 */
function schuhLage(schuh, tris) {
  const y = Math.min(...schuh.flatMap((t) => [t[0][1], t[1][1], t[2][1]]));
  const sohle = schuh.filter((t) => Math.max(t[0][1], t[1][1], t[2][1]) < y + 1e-3);
  const [x0, x1, z0, z1] = [0, 2].flatMap((k) => [Math.min, Math.max].map((f) => f(...sohle.flatMap((t) => [t[0][k], t[1][k], t[2][k]]))));
  const nah = tris.filter((t) => [[0, x0, x1], [2, z0, z1]].every(([k, lo, hi]) => Math.max(t[0][k], t[1][k], t[2][k]) > lo && Math.min(t[0][k], t[1][k], t[2][k]) < hi));
  const mittig = (x, z) => Math.hypot(x - (x0 + x1) / 2, z - (z0 + z1) / 2) < 0.1;
  let [n, auf, drin] = [0, 0, 0];
  // (eine Lanzenspitze liegt zwischen den Punkten des Rasters, ihre Ecke zählt mit)
  let mitte = nah.some((t) => t.slice(0, 3).some((q) => mittig(q[0], q[2]) && Math.abs(q[1] - y + 0.02) < 0.08));
  for (let x = x0 + 0.012; x < x1; x += 0.05) for (let z = z0 + 0.012; z < z1; z += 0.05) {
    if (!sohle.some((t) => trifft([x, y - 0.01, z], [0, 0.02, 0], t))) continue;
    n++;
    const darunter = nah.some((t) => trifft([x, y + 0.06, z], [0, -0.16, 0], t));
    if (darunter) auf++;
    if (darunter && mittig(x, z)) mitte = true;
    if (nah.some((t) => trifft([x, y + 0.06, z], [0, 0.29, 0], t))) drin++;
  }
  return { n, auf: auf / n, drin: drin / n, mitte };
}

// Was an jedem Ort geprüft wird: f(p, pass, obj, tris) mit seinem Brunnen (kit.forPlace) und dessen Dreiecken. Alle
// laufen unten in einem Durchgang („Jeder Ort“), solange der Brunnen im Cache des Baukastens liegt.
const JE_ORT = [];
let schuhOben = 0; // wo der Schuh am kaputten Brunnen liegt: auf Säule oder Figur …
let schuhRand = 0; // … oder vorn auf dem Beckenrand
let orte = 0;
JE_ORT.push((p, pass, obj, tris) => {
  const hoch = tris.reduce((m, t) => Math.max(m, t[0][1], t[1][1], t[2][1]), 0);
  const ziel = [0, Math.min(hoch / 2, 2.4), 0];
  const T = flach(tris);
  let n = 0;
  let fl = 0;
  const { cam } = obj.userData.info;
  for (const auge of [...rundum((obj.userData.info.r ?? 2) * 1.2 + 1, 1.3, 8), ...(cam ? [cam.pos] : [])]) {
    tiefen(T, auge, auge === cam?.pos ? cam.look : ziel);
    n = Math.max(n, loecher());
    // Flimmern (Audit 11 R58-B5): zwei verschieden helle Flächen in derselben Ebene, vorn im Bild
    fl = Math.max(fl, flimmern(tris));
  }
  if (process.env.LOCH && fl > 12) console.log('flimmert', p.key, fl);
  ok(fl <= 25, `${p.name}: ${fl} Bildpunkte flimmern (zwei Flächen in derselben Ebene, Grenze 25)`);
  ok(n <= LOCH_GRENZE, `${p.name}: Durch ${n} Bildpunkte des Brunnens sieht man hindurch (Grenze ${LOCH_GRENZE})`);
  if (process.env.LOCH && n > 2) console.log('Loch', p.key, n);
  orte++;
});

// --- 1c. Schwebende Teile an den Brunnen der Orte ---------------------------------------------------------------
// Audit 11 R58-B3: Ankerspitzen in Laboe, Schwengel in Dithmarschen, Rohre in Petra und Montpellier hingen in der Luft.
// Jede Fläche füllt Zellen von 4 cm; was vom Boden oder vom Wasser aus nicht über Nachbarzellen erreichbar ist,
// schwebt. Kleines bis 14 cm darf das (die Sterne um Nepomuks Kopf).
{
  const Z = 0.04;
  let feld = new Uint8Array(0);
  JE_ORT.push((p, pass, obj, tris) => {
    const lo = [1e9, 0, 1e9];
    const hi = [-1e9, 0, -1e9];
    for (const t of tris) for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], t[i][k]);
      hi[k] = Math.max(hi[k], t[i][k]);
    }
    const water = obj.children.find((m) => m.isMesh && m.material === kit.core.water)?.geometry;
    const pool = water ? trisOf(water.index ? water.toNonIndexed() : water, 0) : [];
    const nass = [];
    for (let i = 0; i + 2 < pool.length; i += 3) nass.push([pool[i], pool[i + 1], pool[i + 2]]);
    const nx = Math.ceil((hi[0] - lo[0]) / Z) + 5;
    const ny = Math.ceil((hi[1] - lo[1]) / Z) + 5;
    const nz = Math.ceil((hi[2] - lo[2]) / Z) + 5;
    if (feld.length < nx * ny * nz) feld = new Uint8Array(nx * ny * nz);
    else feld.fill(0, 0, nx * ny * nz);
    const voll = [];
    const start = [];
    const [lx, ly, lz] = lo;
    const fuelle = (list, wasser) => {
      const stelle = (px, py, pz) => {
        const x = Math.floor((px - lx) / Z) + 2;
        const y = Math.floor((py - ly) / Z) + 2;
        const z = Math.floor((pz - lz) / Z) + 2;
        if (x < 1 || z < 1 || x > nx - 2 || z > nz - 2 || y < 1 || y > ny - 2) return;
        const id = (y * nz + z) * nx + x;
        if (feld[id]) return;
        feld[id] = 1;
        voll.push(id);
        if (wasser || (y - 2) * Z + ly < 0.11) start.push(id);
      };
      const weit = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      for (const t of list) {
        // Stellen im Raster der beiden kürzeren Kanten, je höchstens 0,7 Zellen auseinander, dazu die längste Kante: An
        // langen, schmalen Dreiecken (Säulen, Rohre) sind das wenige
        const K = [weit(t[1], t[2]), weit(t[2], t[0]), weit(t[0], t[1])];
        const e = K.indexOf(Math.max(...K));
        const [a, b, c] = [t[e], t[(e + 1) % 3], t[(e + 2) % 3]];
        const [ax, ay, az] = a;
        const [ux, uy, uz] = sub(b, a);
        const [vx, vy, vz] = sub(c, a);
        const n = Math.max(1, Math.ceil(weit(a, b) / (Z * 0.7)));
        const m = Math.max(1, Math.ceil(weit(a, c) / (Z * 0.7)));
        for (let i = 0; i <= n; i++) {
          const g = i / n;
          for (let j = 0; j <= m * (1 - g) + 1e-9; j++) {
            const h = j / m;
            stelle(ax + ux * g + vx * h, ay + uy * g + vy * h, az + uz * g + vz * h);
          }
        }
        const l = Math.max(1, Math.ceil(K[e] / (Z * 0.7)));
        for (let i = 0; i <= l; i++) {
          const h = i / l;
          stelle(ax + ux * (1 - h) + vx * h, ay + uy * (1 - h) + vy * h, az + uz * (1 - h) + vz * h);
        }
      }
    };
    fuelle(nass, true);
    fuelle(tris, false);
    const nachbarn = new Int32Array(26);
    let nr = 0;
    for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) if (x || y || z) nachbarn[nr++] = (y * nz + z) * nx + x;
    const flut = (anfang) => {
      const stapel = [...anfang];
      const teil = [];
      for (const id of stapel) feld[id] = 2;
      while (stapel.length) {
        const id = stapel.pop();
        teil.push(id);
        for (let i = 0; i < 26; i++) {
          const q = id + nachbarn[i];
          if (feld[q] !== 1) continue;
          feld[q] = 2;
          stapel.push(q);
        }
      }
      return teil;
    };
    flut(start);
    let gross = 0;
    let wo = '';
    for (const id of voll) {
      if (feld[id] !== 1) continue;
      const teil = flut([id]).map((i) => [i % nx, Math.floor(i / nx / nz), Math.floor(i / nx) % nz]);
      const [min, max] = [Math.min, Math.max].map((f) => [0, 1, 2].map((k) => teil.reduce((m, q) => f(m, q[k]), teil[0][k])));
      const g = Math.max(...sub(max, min)) * Z;
      if (g > gross) {
        gross = g;
        wo = min.map((v, k) => (((v + max[k]) / 2 - 2) * Z + lo[k]).toFixed(2)).join(' / ');
      }
    }
    if (process.env.LOCH && gross) console.log('schwebt', p.key, gross.toFixed(2), wo);
    ok(gross <= 0.14, `${p.name}: ein Teil von ${gross.toFixed(2)} m schwebt bei ${wo}`);
  });
}

// --- 2. Zustände ------------------------------------------------------------------------------------------------
for (const k of KINDS) {
  const probe = kit.build(k);
  const info = probe.userData.info || {};
  const water = probe.children.find((m) => m.isMesh && m.material === kit.core.water);
  const s = zustandSicht(water?.geometry, info.water ?? 0.5);
  const weg = UNSICHTBAR[k] ?? [];
  if (!s.rinnsal) ok(weg.includes('kaputt'), `${k}: keine Düse für das Rinnsal, aber kaputt wird gewürfelt`);
  if (!s.becken) for (const z of ['aus', 'leer', 'gefroren']) ok(weg.includes(z), `${k}: keine Wasserfläche, aber ${z} wird gewürfelt`);
  for (const z of weg) for (let i = 0; i < 200; i++) ok(zustandFor({ key: 'Kassel', seed: i, salt: 3, winter: true, kind: k }) !== z, `${k}: ${z} gewürfelt, steht aber in UNSICHTBAR`);
  // Eis und leerer Boden aus Augenhöhe (1,6 m, rundum, gut 2 m vor dem Brunnen): ein Teil davon liegt im Bild
  for (const z of ['gefroren', 'leer']) {
    if (weg.includes(z)) continue;
    const obj = kit.build(k);
    applyZustand(obj, z, kit.core, (info.r ?? 2) + 3);
    const alle = dreiecke(obj);
    const steine = alle.filter((t) => !t[3]).map(([a, b, c]) => [a, b, c]);
    // die Fläche des Zustands: nach oben schauende Dreiecke des Zustands-Meshes (Eis, Beckenboden)
    const flaeche = alle.filter((t) => t[3]).map(([a, b, c]) => [a, b, c]).filter(([a, b, c]) => {
      const n = cross(sub(b, a), sub(c, a));
      return n[1] / (Math.hypot(...n) || 1) > 0.9;
    });
    ok(flaeche.length > 0, `${k} ${z}: keine Fläche nach oben (Eis oder Beckenboden fehlen oder liegen im Dunkeln)`);
    if (z === 'gefroren') {
      const keys = new Set();
      let doppelt = 0;
      for (const [a, b, c] of flaeche) {
        const id = [a, b, c].map((p) => p.map((v) => Math.round(v * 1000)).join(',')).sort().join('|');
        if (keys.has(id)) doppelt++;
        keys.add(id);
      }
      ok(doppelt === 0, `${k}: ${doppelt} Eisflächen liegen doppelt (flimmern)`);
    }
    const kameras = rundum((info.r ?? 2) + 1.8, 1.6, 8);
    const proben = flaeche.filter((_, i) => i % Math.max(1, Math.floor(flaeche.length / 40)) === 0).map(([a, b, c]) => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3 + 0.005, (a[2] + b[2] + c[2]) / 3]);
    const sichtbar = proben.filter((Q) => sieht(kameras, Q, steine)).length;
    ok(sichtbar >= Math.max(1, proben.length * 0.2), `${k} ${z}: aus Augenhöhe sieht man nur ${sichtbar} von ${proben.length} Stellen`);
  }
}

// Dasselbe am Bau jedes Orts (Audit 11 R58-B1: In Büsum, Osijek oder Rust „hing ein Schuh oben“, den es nicht gab, und
// „ausgelaufen“ war ein Brunnen ohne Becken). Gerendert aus acht Richtungen auf Augenhöhe: Wer leer sein kann, zeigt an
// seinem Wasser, dass es fehlt; Eis und Schuh liegen im Bild. R59-B7: Die Eiszapfen waren auf links gedreht (man sah in
// sie hinein), Zaunrohre und Schuhsohle offen, und der feuchte Boden kam unter flachen Schalen wieder heraus.
{
  /**
   * Der größte Anteil am Rand eines feuchten Bodens (waagrechte graue Dreiecke des Zustands, je Höhe einer; das Laub ist
   * braun), neben dem auf 60 cm kein Stein steht und unter dem gleich keiner liegt: Dort liegt er nicht im Becken und
   * nicht auf einer Stufe, sondern unter seiner Schale im Freien.
   */
  const imFreien = (stein, boden) => {
    const kanten = new Map();
    const key = (p) => p.map((v) => Math.round(v * 1000)).join(',');
    for (const [a, b, c, , , [rot, , blau]] of boden) {
      if (rot > 1.3 * blau || Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]) > 1e-4) continue;
      for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
        const id = [key(p), key(q)].sort().join('|');
        kanten.set(id, kanten.has(id) ? null : [p, q, r]);
      }
    }
    const je = new Map();
    for (const k of kanten.values()) {
      if (!k) continue;
      const [p, q, r] = k;
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      const m = [(p[0] + q[0]) / 2, p[1] + 0.001, (p[2] + q[2]) / 2];
      let d = [(q[2] - p[2]) / l, 0, -(q[0] - p[0]) / l];
      if (dot(d, sub(r, m)) > 0) d = d.map((v) => -v);
      const h = Math.round(p[1] * 1000);
      if (!je.has(h)) je.set(h, [0, 0]);
      const e = je.get(h);
      e[1] += l;
      const innen = [m[0] - d[0] * 0.02, m[1], m[2] - d[2] * 0.02];
      const aussen = [m[0] + d[0] * 0.02, m[1] + 0.01, m[2] + d[2] * 0.02];
      if (!stein.some((t) => trifft(m, [d[0] * 0.6, 0, d[2] * 0.6], t) || trifft(innen, [0, -0.03, 0], t)) && !boden.some((t) => trifft(aussen, [0, -0.02, 0], t))) e[0] += l;
    }
    return Math.max(0, ...[...je.values()].filter(([, l]) => l > 0.8).map(([n, l]) => n / l));
  };
  const rot = (t) => t[3] && t[4];
  JE_ORT.push((p, pass, vorbild, tris) => {
    for (const z of ['leer', 'gefroren', 'kaputt']) {
      if (unsichtbar(pass.kind, z, p.key)) {
        for (let i = 0; i < 60; i++) ok(zustandFor({ key: p.key, seed: i, salt: 3, winter: true, kind: pass.kind }) !== z, `${p.name}: ${z} gewürfelt, obwohl man es dort nicht sieht`);
        continue;
      }
      const r = (vorbild.userData.info.r ?? 2) + 1.8;
      let alle = [];
      const obj = kit.forPlace(pass, p.key, 0);
      applyZustand(obj, z, kit.core, r);
      if (z === 'leer') {
        const g = vorbild.children.find((m) => m.isMesh && m.material === kit.core.water)?.geometry;
        const pool = g ? trisOf(g.index ? g.toNonIndexed() : g, 0) : [];
        for (let i = 0; i + 2 < pool.length; i += 3) for (const t of [[pool[i], pool[i + 1], pool[i + 2]], [pool[i], pool[i + 2], pool[i + 1]]]) alle.push([...t, true]);
        alle = alle.concat(tris);
        const u = imFreien(tris, dreiecke(obj, true, false));
        if (process.env.LOCH && u > 0) console.log('Boden', p.key, u.toFixed(2));
        ok(u <= 0.3, `${p.name} leer: Der feuchte Boden kommt unter der Schale heraus (${Math.round(u * 100)} % seines Rands)`);
      } else {
        alle = tris.concat(dreiecke(obj, true, false));
      }
      const T = flach(alle);
      const min = z === 'kaputt' ? 3 : 20;
      let da = 0;
      let loch = 0;
      for (const auge of rundum(r, 1.6, 8)) {
        tiefen(T, auge, [0, z === 'kaputt' ? 2.4 : 0.8, 0]);
        if (z !== 'leer') loch = Math.max(loch, loecher());
        da = Math.max(da, zeigt(alle, z === 'kaputt' ? rot : (t) => t[3]));
        if (da >= 3 * min) break; // aus einer Richtung deutlich zu sehen: Das genügt
      }
      if (process.env.LOCH && da < 3 * min) console.log('Zustand', p.key, z, da);
      ok(da >= min, `${p.name} ${z}: aus Augenhöhe nur ${da} Bildpunkte davon zu sehen (mindestens ${min}), gewürfelt wird es trotzdem`);
      ok(loch <= LOCH_GRENZE, `${p.name} ${z}: Durch ${loch} Bildpunkte sieht man hindurch (Grenze ${LOCH_GRENZE})`);
      if (process.env.LOCH && loch > 2) console.log('Loch', z, p.key, loch);
      if (z === 'kaputt') {
        rinnsalFrei(obj, tris, `${pass.kind} (${p.key})`);
        const schuh = Math.min(...alle.filter(rot).flatMap((t) => [t[0][1], t[1][1], t[2][1]]));
        if (schuh > (vorbild.userData.info.water ?? 0.5) + 0.6) schuhOben++;
        else schuhRand++;
        // Er steht auf dem Stein und steckt nicht darin (24.12.2026: auf Helgoland und in Dautphetal steckte er zur Hälfte
        // drin, in Gersfeld hing er halb neben der alten Säule). Zwischen Palmblättern darf ein Teil von ihm verschwinden.
        const lage = schuhLage(dreiecke(obj, true, false), tris);
        if (process.env.LOCH) console.log('Schuh', p.key, lage.n, lage.auf.toFixed(2), lage.drin.toFixed(2), lage.mitte);
        ok(lage.n > 15 && lage.mitte, `${p.name} kaputt: Der Schuh hängt neben dem Stein in der Luft`);
        ok(lage.drin <= 0.45, `${p.name} kaputt: Der Schuh steckt zu ${Math.round(100 * lage.drin)} % im Stein`);
        // (die Säule dieses Trinkbrunnens ist oben breit genug für ihn)
        if (p.key === 'Sankt Tönis') ok(lage.auf > 0.9, `${p.name} kaputt: Nur ${Math.round(100 * lage.auf)} % der Schuhsohle liegen auf der Säule`);
      }
      obj.userData.unref?.();
    }
  });
  ok(Object.keys(UNSICHTBAR_ORT).every((key) => allPasses().has(key)), 'UNSICHTBAR_ORT nennt einen Ort, den es nicht gibt');
}

// Winteraufnahme Idstein: Buckel und Risse schwebten vor dem schmalen Trog. Auch Blätter im leeren
// Becken gehören auf den Boden, auch im seitlich versetzten Becken von Eschborn.
for (const key of ['Idstein', 'Eschborn']) {
  for (const z of ['gefroren', 'leer']) {
    const obj = kit.forPlace(allPasses().get(key), key, 30);
    const water = obj.children.find((m) => m.material === kit.core.water).geometry;
    const pool = trisOf(water.index ? water.toNonIndexed() : water, 0);
    const y = pool[0][1];
    const becken = new THREE.Box3().setFromPoints(pool.map((p) => new THREE.Vector3(...p))).expandByScalar(z === 'gefroren' ? 0.071 : 0.001);
    applyZustand(obj, z, kit.core, 6);
    // Nur die Platte und ihre Verzierung, nicht die Zapfen oben an der Düse.
    const punkte = dreiecke(obj).filter((t) => t[3]).flatMap((t) => t.slice(0, 3)).filter((p) => p[1] < y + 0.2);
    const daneben = punkte.filter(([x, , zz]) => !becken.containsPoint(new THREE.Vector3(x, y, zz)));
    ok(punkte.length > 12 && !daneben.length, `${key} ${z}: ${daneben.length} von ${punkte.length} Ecken außerhalb der Becken`);
  }
}

// Das Rinnsal (kaputt) fällt frei: durch keinen Stein und durch keine Wasserfläche, bevor es landet (Testfahrt
// 17.12.2026: am Schalenbrunnen mit Figur fiel es von der oberen Schale mitten durch die untere ins große Becken).
// Je Art der schlichte Brunnen und der Brunnen jedes Orts (oben, Zustand kaputt).
let rinnsale = 0;
/** obj: ein Brunnen im Zustand kaputt, tris: seine Dreiecke ohne den Zustand. */
function rinnsalFrei(obj, tris, wo) {
  const r = obj.userData.rinnsal;
  ok(!!r, `${wo}: kaputt ohne Rinnsal`);
  if (!r) return;
  rinnsale++;
  const bahn = rinnsalBahn(r);
  // (nur Dreiecke, die in den Kasten um die Bahn reichen, kann sie treffen)
  const lo = [0, 1, 2].map((k) => Math.min(...bahn.map((q) => q[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...bahn.map((q) => q[k])));
  const nah = (t) => [0, 1, 2].every((k) => Math.max(t[0][k], t[1][k], t[2][k]) >= lo[k] && Math.min(t[0][k], t[1][k], t[2][k]) <= hi[k]);
  const steine = tris.filter(nah);
  // die Wasserflächen: stehendes Wasser bleibt beim kaputten Brunnen als eigene Kopie
  const wasser = [];
  obj.traverse((o) => {
    if (!o.isMesh || o.material !== kit.core.water || o.userData.zustand) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const pool = trisOf(g, 0);
    for (let i = 0; i + 2 < pool.length; i += 3) wasser.push([pool[i], pool[i + 1], pool[i + 2]]);
  });
  let stein = 0;
  let durch = 0;
  // (die ersten beiden Stücke nicht: dort sitzt die Düse im Stein)
  for (let i = 2; i < bahn.length - 1; i++) {
    const d = sub(bahn[i + 1], bahn[i]);
    if (steine.some((tr) => trifft(bahn[i], d, tr))) stein++;
    if (wasser.some((tr) => trifft(bahn[i], d, tr))) durch++;
  }
  ok(stein === 0, `${wo}: das Rinnsal fällt durch Stein (${stein} Stücke)`);
  ok(durch === 0, `${wo}: das Rinnsal fällt durch eine Wasserfläche (${durch} Stücke)`);
}
for (const k of KINDS) {
  if (unsichtbar(k, 'kaputt')) continue;
  const obj = kit.build(k);
  applyZustand(obj, 'kaputt', kit.core, (obj.userData.info?.r ?? 2) + 3);
  rinnsalFrei(obj, dreiecke(obj, false), k);
}

// Jeder Strahl eines Orts landet im Wasser (Audit 11 R58-B4: Die Kronen von Hirtshals und Rüdersdorf gingen auf den
// Beckenrand nieder, in Weeze lief der Speier daneben). Gemessen am Ende jedes Strahls, das tiefer liegt als sein Bogen.
// Auf Stein gewollt: Detroit (Sockelplatte), Essen (Kugel als Ziel), Fort Worth (Stufen), Monaco (Kante der Schale).
// In Tokio enden drei Steigstrahlen zufällig auf der Höhe der Schalen.
let strahlen = 0;
{
  const AUF_STEIN = new Set(['Detroit', 'Essen', 'Fort Worth', 'Monaco', 'Tokio']);
  JE_ORT.push((p, pass, obj) => {
    const water = obj.children.find((m) => m.isMesh && m.material === kit.core.water)?.geometry;
    if (!water || AUF_STEIN.has(p.key)) return;
    const g = water.index ? water.toNonIndexed() : water;
    const pool = trisOf(g, 0);
    const flaeche = [];
    for (let i = 0; i + 2 < pool.length; i += 3) flaeche.push([pool[i], pool[i + 1], pool[i + 2]]);
    // die Enden: Ecken mit uv.y = 1, je Strahl zusammengefasst
    const P = g.attributes.position.array;
    const K = g.attributes.aKind.array;
    const U = g.attributes.uv.array;
    const enden = [];
    for (let v = 0; v < K.length; v++) {
      if (K[v] !== 1 || U[v * 2 + 1] < 0.999) continue;
      const q = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
      const c = enden.find((e) => Math.hypot(e.s[0] / e.n - q[0], e.s[1] / e.n - q[1], e.s[2] / e.n - q[2]) < 0.12);
      if (c) {
        for (let k = 0; k < 3; k++) c.s[k] += q[k];
        c.n++;
      } else enden.push({ s: q, n: 1 });
    }
    const mitten = enden.map((e) => e.s.map((x) => x / e.n));
    // (Steigstrahlen enden oben in der Luft und fallen als Tropfen: nur Enden knapp über einer Wasserhöhe)
    const hoehen = [...new Set(pool.map((q) => Math.round(q[1] * 100) / 100))];
    const unten = mitten.filter((q) => hoehen.some((y) => Math.abs(q[1] - y) < 0.06));
    strahlen += unten.length;
    const daneben = unten.filter((q) => !flaeche.some((t) => trifft([q[0], q[1] + 0.12, q[2]], [0, -0.27, 0], t)));
    ok(!daneben.length, `${p.name}: ${daneben.length} von ${unten.length} Strahlen landen neben dem Wasser, etwa bei ${daneben[0]?.map((x) => x.toFixed(2)).join(' / ')}`);
  });
}

// --- 2d. Die Spitze im Bild von BrunnenTV -------------------------------------------------------------------------
// Audit 11 R59-D4: brunnen-test kennt nur die Maße der Art. Die Fahrten, die den ganzen Brunnen zeigen (Schwenk,
// Gegenschwenk und Heran am Anfang, der Aufblick am Ende), schnitten den gebauten an 46 Orten oben ab. Gemessen am
// Bildwinkel der Einstellung (so flach ist das Bild auf dem Handy quer); über 16 m darf ein Brunnen hinausragen (Genf).
const amEnde = { schwenk: 0, gegenschwenk: 0, heran: 0, aufblick: 1 };
let fahrten = 0;
JE_ORT.push((p, pass, obj) => {
  const { r, h, oneSided } = obj.userData.info;
  const len = townLen(p.pop);
  const sq = squareOf({ kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
  const f = { x: sq.x - J.L0, z: -(sq.s - sq.stop) };
  const d = Math.hypot(f.x, f.z);
  const oben = [];
  const v = new THREE.Vector3();
  for (const m of obj.children) {
    const P = m.geometry?.attributes.position.array ?? [];
    for (let i = 0; i < P.length; i += 3) {
      v.fromArray(P, i).applyMatrix4(m.matrix);
      const [x, y, z] = [v.x, Math.min(16, v.y), v.z];
      if (y > 1.8 && Math.hypot(x, z) <= r) oben.push(new THREE.Vector3(f.x - (x * f.z + z * f.x) / d, y + 0.12, f.z + (x * f.x - z * f.z) / d));
    }
  }
  const shots = tvShots(f, sq.r, { r, h, oneSided: !!oneSided || ONE_SIDED.has(goalKind(p)), posts: zierPlan(pass), spitzen: brunnenSpitzen(obj, r) }, CLASSIC, Object.keys(amEnde));
  for (const [name, u] of Object.entries(amEnde)) {
    const s = shots[name];
    const { pos, look } = shotPose({ ...s, t: [0, 1] }, u);
    const cam = new THREE.PerspectiveCamera(s.fov, 19.5 / 9, 0.1, 200);
    cam.position.set(...pos);
    cam.lookAt(...look);
    cam.updateMatrixWorld();
    const vor = cam.getWorldDirection(new THREE.Vector3());
    let y = -1;
    for (const q of oben) if (q.clone().sub(cam.position).dot(vor) > 0.2) y = Math.max(y, q.clone().project(cam).y);
    fahrten++;
    ok(y <= 1, `${p.name}, „${name}“: Die Spitze des Brunnens ist oben abgeschnitten, um ${((y - 1) * 50).toFixed(0)} % der Bildhöhe`);
  }
});

// --- 2e. Der Regenbogen endet nicht an einer Mauer ----------------------------------------------------------------
// Er steht in einer Ebene durch die Mitte des Beckens, zur Kamera gedreht. An einem Brunnen mit Rückwand steckte er, schräg
// gesehen, seitlich in der Wand und hörte dort an einer senkrechten Kante auf (Gelnhausen, auf dem Laptop gesehen,
// 2.1.2027). Zu den Seiten hin gilt er deshalb als VOR Meter näher je Meter neben der Mitte (regenbogen.js).
const wandbrunnen = { orte: 0, flach: 0, jetzt: 0 };
JE_ORT.push((p, pass, obj, tris) => {
  const { r, h, water, oneSided } = obj.userData.info;
  const top = (MASSE[kleidKey(p.key, pass)] ?? [0])[0];
  if (!oneSided || !(top > 0)) return;
  wandbrunnen.orte++;
  const len = townLen(p.pop);
  const sq = squareOf({ kind: 'stadt', place: p.i, s0: 1000, s1: 1000 + len, spotS: 1000 + Math.round(len * 0.6) });
  const f = { x: sq.x - J.L0, z: -(sq.s - sq.stop) };
  const d = Math.hypot(f.x, f.z);
  const shots = tvShots(f, sq.r, { r, h, water, oneSided: true, posts: zierPlan(pass), spitzen: brunnenSpitzen(obj, r) }, CLASSIC, ['brunnen', 'schwenk', 'gegenschwenk', 'heran']);
  const { r: R } = bogenMass(top);
  const fuss = water > 0 ? water : 0.5;
  /** So viele Stellen des Bands (ohne seine weichen Enden) verdeckt der Brunnen, wenn es seitlich vor-mal näher zählt. */
  const verdeckt = (k, vor) => {
    const s = Math.hypot(k[0], k[2]);
    const quer = [k[2] / s, -k[0] / s];
    let n = 0;
    for (const v of [0.16, 0.2, 0.24, 0.28, 0.32, 0.68, 0.72, 0.76, 0.8, 0.84]) {
      const x = R * Math.cos(v * Math.PI);
      const q = [quer[0] * x, fuss + R * Math.sin(v * Math.PI), quer[1] * x];
      const o = [q[0] - k[0], q[1] - k[1], q[2] - k[2]];
      const bis = 1 - Math.min(0.5, (vor * Math.abs(x)) / Math.hypot(...o));
      const strahl = o.map((c) => c * bis);
      if (tris.some((t) => trifft(k, strahl, t))) n++;
    }
    return n;
  };
  for (const name of ['brunnen', 'schwenk', 'gegenschwenk', 'heran']) for (const u of [0, 0.5, 1]) {
    if (!shots[name]) continue;
    const { pos } = shotPose({ ...shots[name], t: [0, 1] }, u);
    const [X, Z] = [pos[0] - f.x, pos[2] - f.z];
    const k = [(f.x * Z - f.z * X) / d, pos[1] - 0.12, -(f.x * X + f.z * Z) / d];
    wandbrunnen.flach += verdeckt(k, 0);
    const jetzt = verdeckt(k, VOR);
    wandbrunnen.jetzt += jetzt;
    if (p.key === 'Gelnhausen') ok(!jetzt, `Gelnhausen, „${name}“ bei ${u}: Der Regenbogen steckt an ${jetzt} Stellen in der Mauer`);
  }
});
{
  // Der Shader rückt ihn nur in der Tiefe vor, im Bild bleibt jede Stelle, wo sie ist
  const bogen = makeRegenbogen(2);
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.25, 3000);
  cam.updateProjectionMatrix();
  const spalten = (m) => [0, 4, 8, 12].map((i) => m.elements.slice(i, i + 4));
  const V = new THREE.Matrix4().makeTranslation(0.4, -0.3, -6);
  const punkt = (x, y) => {
    const U = { projectionMatrix: spalten(cam.projectionMatrix), modelViewMatrix: spalten(V), position: [x, y, 0], uv: [0.5, 0.5], ort: [0, 0, 0, 0] };
    rechner('varying vec4 ort;\n' + bogen.material.vertexShader.replaceAll('gl_Position', 'ort'), 'main')(U);
    return new THREE.Vector4(...U.ort);
  };
  for (const [x, y] of [[0, 1.8], [1.2, 1.3], [-1.7, 0.6]]) {
    const ist = punkt(x, y);
    const p = new THREE.Vector3(x, y, 0).applyMatrix4(V);
    const nah = p.clone().multiplyScalar(1 - (VOR * Math.abs(x)) / p.length()).project(cam);
    p.project(cam);
    ok(Math.hypot(ist.x / ist.w - p.x, ist.y / ist.w - p.y) < 1e-6, `Regenbogen bei ${x}: Im Bild verschoben`);
    ok(Math.abs(ist.z / ist.w - nah.z) < 1e-6, `Regenbogen bei ${x}: Tiefe ${ist.z / ist.w} statt ${nah.z}`);
  }
  bogen.userData.dispose();
}

// --- Jeder Ort ----------------------------------------------------------------------------------------------------
// Ein Durchgang für alle Prüfungen: obj hält den Brunnen im Cache des Baukastens (kit.hold), die Zustände oben bekommen
// ihn von dort. (Audit 11 R59-D2, 22.12.2026: Jede Prüfung hatte ihren eigenen Durchgang und baute alle Brunnen neu,
// sieben Mal; dazu Listen je Bildpunkt und Zelle – der Prüfstand rechnete 143 s, jetzt 34. Alle rund 3 000 Messwerte
// blieben gleich, und an den Brunnen vor R58 findet er dieselben Fehler und vier schwebende Teile mehr.)
for (const p of jedesKleid(places)) {
  const pass = allPasses().get(p.key);
  const obj = kit.forPlace(pass, p.key, 0);
  const tris = dreiecke(obj);
  for (const f of JE_ORT) f(p, pass, obj, tris);
  obj.userData.unref?.();
}
ok(orte > 400, `Löcher: nur ${orte} Orte geprüft`);
// Kein Satz zum kaputten Brunnen sagt, wo der Schuh liegt: Mal ist es oben, mal der Beckenrand. (Code-Audit 11 R78-A30,
// 24.12.2026: „Da hängt ein Schuh obendrauf“ und „der Schuh da oben“ hieß es auch, wo er in Kniehöhe auf dem Rand lag)
ok(schuhOben > 50 && schuhRand > 50, `Der Schuh liegt an ${schuhOben} Brunnen oben und an ${schuhRand} auf dem Rand: Die Prüfung der Texte sieht nichts`);
for (const l of ['mega', 'chat', 'omi'].flatMap((k) => ZUSTAND_TEXTE.kaputt[k])) ok(!/\b(oben|obendrauf|droben|hoch|hängt|Rand|unten)\b/i.test(l), `Kaputter Brunnen: „${l}“ – der Schuh liegt nicht überall dort`);
ok(rinnsale > 350, `Rinnsal nur an ${rinnsale} Brunnen geprüft`);
ok(strahlen > 1500, `nur ${strahlen} Strahlen geprüft`);
ok(wandbrunnen.orte >= 20 && wandbrunnen.flach > 4 * wandbrunnen.jetzt, `Regenbogen an ${wandbrunnen.orte} Brunnen mit Rückwand: an ${wandbrunnen.jetzt} Stellen verdeckt, ohne den Vorsprung an ${wandbrunnen.flach}`);
console.log(`Regenbogen an ${wandbrunnen.orte} Brunnen mit Rückwand: an ${wandbrunnen.jetzt} Stellen verdeckt, ohne den Vorsprung an ${wandbrunnen.flach}`);
ok(fahrten >= 4 * places.length, `Spitze im Bild: nur ${fahrten} Fahrten geprüft`);
ok(/spitzen: brunnenSpitzen\(/.test(readFileSync(new URL('../src/scenes/tv.js', import.meta.url), 'utf8')), 'scenes/tv.js gibt den Kamerafahrten die Spitzen des gebauten Brunnens nicht mit');
console.log(`Rinnsal: ${rinnsale} Brunnen, Strahlen: ${strahlen} landen im Wasser`);

// Früher stand in Wüstenrot ein Ziehbrunnen. Seit dem Taufstein in Maienfels prüfen wir die
// ursprüngliche Beobachtung an jedem Schacht auf der Karte. Das Wasser liegt zu tief für sichtbares Eis.
{
  const schaechte = places.filter((p) => allPasses().get(p.key).kind === 'fountainWell');
  ok(schaechte.length > 0, 'kein Ziehbrunnen für die Zustandsprobe');
  for (const w of schaechte) for (let i = 0; i < 500; i++) {
    ok(['an', 'zaun'].includes(zustandFor({ key: w.key, seed: i * 31, salt: i, winter: true, kind: 'fountainWell' })), `${w.name}: Zustand, den man im Schacht nicht sieht`);
  }
}

// --- 3. Texte ---------------------------------------------------------------------------------------------------
// Auch wenn der Zufall einen allgemeinen Satz wählen würde, spricht OMI in der
// normalen Rex-Folge die Pointe. Eigene Ansagen zum Zustand gehen weiterhin vor.
{
  const texte = folgeTexte(places.find((p) => p.key === 'Rex'));
  const spiel = { spezialOmi: () => null, tvFresh: ZielPart.prototype.tvFresh };
  const sage = (zustand, zufall) => ZielPart.prototype.brunnenOmi.call(spiel, { texte, zustand, n: 7, rng: () => zufall });
  const witz = 'Was macht denn dieser Brunnen in Rex? Der steht doch sonst in Petersberg!';
  ok(texte.omi.includes(witz) && sage('an', 0) === witz && sage('an', 0.99) === witz, 'Rex: OMI verpasst ihre Pointe');
  ok(sage('gefroren', 0) !== witz, 'Rex: OMI übersieht das Eis');
  // Genauso in Seesen: Ohne die Geschichte zur EM 2024 fragt man sich, was der Ball an der Säule soll. („Zusammen mit der
  // Geschichte zur EM passt der Fußball und der Brunnen :)“, der Besitzer, 28.12.2026)
  const seesen = folgeTexte(places.find((p) => p.key === 'Seesen'));
  for (const zufall of [0, 0.5, 0.99]) {
    const satz = ZielPart.prototype.brunnenOmi.call(spiel, { texte: seesen, zustand: 'an', n: 7, rng: () => zufall });
    ok(/Fußball/.test(satz) && /EM 2024/.test(satz) && /Trinkbrunnen/.test(satz), `Seesen: OMI erklärt den Fußball nicht („${satz}“)`);
  }
}
// Von Sonne und Schatten sprechen OMI und das Megafon nur, wenn die Sonne scheint. (30.12.2026: „Vier in der Mitte, zwei liegen in
// der Sonne“ kam in Rostock auch um 23 Uhr im Regen, „Ein Schattenplatz!“ rief Mini Adam in Ulrichstein ebenso, Code-Audit 11 R80-A3)
// Und im Regen bleibt nur trocken, wer unter einem Dach steht, dazu der Geldbeutel in München. („Der Löwe darüber bleibt trocken“ in
// Céret, „Das Mikrofon in der Mitte bleibt trocken“ in der SkylineTV-LIVE-Stadt, beides mitten im Schauer, R80-A9)
{
  let mit = 0;
  const { tvFresh, tvWetter } = ZielPart.prototype;
  const GESCHUETZT = ['Haunetal', 'Königsbrunn', 'Marburg', 'München', 'Volkmarsen'];
  const trocken = { sonne: new Set(), regen: new Set() };
  const rufe = { sonne: new Set(), sonst: new Set() };
  for (const p of places) {
    const texte = folgeTexte(p);
    if (texte.omiPointe) continue;
    for (const [clock, level, sonnig] of [[12 * 60, 0, true], [23 * 60, 0, false], [12 * 60, 0.8, false]]) {
      const spiel = { spezialOmi: () => null, tvFresh, tvWetter, clock, weather: { level, sky: level }, tvSeen: [] };
      const saetze = new Set();
      for (let i = 0; i < texte.omi.length + 1; i++) saetze.add(ZielPart.prototype.brunnenOmi.call(spiel, { texte, zustand: 'an', n: 7, rng: () => 0 }));
      const satz = [...saetze].find((l) => /in der Sonne|Schatten/.test(l));
      if ([...saetze].some((l) => /trocken/i.test(l))) (level ? trocken.regen : trocken.sonne).add(p.name);
      // (der Gruß durchs Megafon, wie brunnenMegafon ihn in vielen Folgen dort zieht)
      if (texte.mega.some((l) => /in der Sonne|Schatten/.test(l))) {
        for (let n = 2; n < 120; n++) {
          const g = Object.create(ZielPart.prototype);
          const say = (l) => (/in der Sonne|Schatten/.test(l) && rufe[sonnig ? 'sonne' : 'sonst'].add(`${p.name}: ${l}`), 2);
          Object.assign(g, { t: 0, streamT: 0, voiceUntil: 0, clock, weather: { level, sky: level }, tvSeen: [], ui: { megafon() {} }, audio: { megafon() {} }, onMood() {}, later() {}, spezialGruss: () => null, speech: { say } });
          g.tv = { n, place: places.indexOf(p), name: p.name, texte, zustand: 'an', rng: mulberry32(n * 7919) };
          g.brunnenMegafon(g.tv);
        }
      }
      if (sonnig) mit += !!satz;
      else ok(!satz, `${p.name} um ${clock / 60} Uhr${level ? ' im Regen' : ''}: „${satz}“`);
    }
  }
  ok(mit >= 4, `Sonne und Schatten: nur ${mit} Brunnen mit so einem Satz am sonnigen Mittag`);
  ok(rufe.sonne.has('Ulrichstein: Ein Schattenplatz!'), 'Ulrichstein: Bei Sonne ruft Mini Adam nie „Ein Schattenplatz!“');
  ok(!rufe.sonst.size, `Megafon ohne Sonne: ${[...rufe.sonst].join(' · ')}`);
  ok(trocken.sonne.size >= 12, `„bleibt trocken“: nur ${trocken.sonne.size} Brunnen mit so einem Satz bei Sonne`);
  ok([...trocken.regen].sort().join() === GESCHUETZT.join(), `Trocken im Regen: ${[...trocken.regen].join(', ')}`);
}
const STRAHL = /strahl|fontäne|spritz|sprudel|sprüh|düse|speit|spuckt/i;
for (const p of jedesKleid(places)) {
  const pass = allPasses().get(p.key);
  const T = folgeTexte(p);
  const m = MASSE[kleidKey(p.key, pass)];
  for (const k of ['mega', 'chat', 'omi']) {
    for (const l of T[k]) {
      if (OHNE_BECKEN.has(pass.kind) && pass.extra !== 'kuppel') ok(!BECKEN_WORT.test(l), `${p.name} (${pass.kind}): „${l}“ – der Brunnen hat kein Becken`);
      if (m && m[1] === 0) ok(!STRAHL.test(l), `${p.name} (${pass.kind}): „${l}“ – der Brunnen hat keinen Strahl`);
    }
  }
}
// In einem Zustand ohne Strahl (aus, leer, gefroren, kaputt: wertung.js ZUSTAND strahlen) rühmt keiner, was dann nicht
// spritzt: weder Mini Adams eigener Gruß noch der Jubel im Chat, wie ziel.js sie filtert (tvTrocken) – sein Name darf
// bleiben („Hochstrahlbrunnen, servus!“). (Audit 11, Befund R7-N2, 19.12.2026: „Bonjour Genf! Was für ein Strahl!“
// am Jet d’eau, der aus war; „Fontänen aus dem Boden!“ an Bodendüsen ohne Wasser.) Auch trinken oder sich abkühlen will
// dort niemand. (R78-A18, 24.12.2026: „Nur gucken, nicht wieder draus trinken 😅“ am leeren Brunnen)
const TRINKT = /\btrinken\b|\babkühlen\b/i;
{
  const trocken = (z, list) => ZielPart.prototype.tvTrocken.call({ tv: { zustand: z } }, list);
  const jubel = [...CHAT.brunnenTV, ...SCHOENER_BRUNNEN.chat.slice(1), ...CHAT.brunnenJubel];
  let lagen = 0;
  for (const p of jedesKleid(places)) {
    const pass = allPasses().get(p.key);
    const T = folgeTexte(p);
    for (const [z, Z] of Object.entries(ZUSTAND)) {
      if (Z.strahlen || unsichtbar(pass.kind, z, p.key)) continue;
      lagen++;
      for (const l of [...trocken(z, T.mega), ...trocken(z, jubel)]) ok(!STRAHL.test(T.brunnen ? l.replaceAll(T.brunnen, '') : l), `${p.name} (${pass.kind}, ${z}): „${l}“ – der Brunnen zeigt dann keinen Strahl`);
      for (const l of trocken(z, T.mega)) ok(!TRINKT.test(l), `${p.name} (${pass.kind}, ${z}): „${l}“ – aus dem trinkt gerade keiner`);
    }
  }
  ok(lagen > places.length * 2, `Zustände ohne Strahl: nur ${lagen} Lagen geprüft`);
  ok(jubel.filter((l) => TRINKT.test(l)).length > 1 && trocken('an', jubel).some((l) => TRINKT.test(l)), 'Der Jubel am Brunnen kennt weder Trinken noch Abkühlen: Die Prüfung am trockenen sieht nichts');
  for (const z of ['aus', 'leer', 'gefroren', 'kaputt']) for (const l of trocken(z, jubel)) ok(!TRINKT.test(l), `Brunnen ${z}: „${l}“ – da ist nichts zu trinken und nichts zum Abkühlen`);
}
{
  const ziel = readFileSync(new URL('../src/game/parts/ziel.js', import.meta.url), 'utf8');
  ok(/const own = T && !abroad \? fit\(ohneTV\(this\.tvWetter\(this\.tvTrocken\(T\.mega\)\)/.test(ziel), 'ziel.js: Mini Adams eigener Gruß spricht an einem Brunnen, der aus ist, von laufendem Wasser');
}

// --- 4. Die Säule in Seesen ------------------------------------------------------------------------------------------
{
  const min = (punkte, k) => punkte.reduce((m, e) => Math.min(m, e[k]), Infinity);
  const max = (punkte, k) => punkte.reduce((m, e) => Math.max(m, e[k]), -Infinity);
  /** Was an einem Brunnen (bauen(b), nah oder fern) nicht zu den Fotos aus Seesen passt. */
  const maengel = (bauen, lod) => {
    const b = new Bau({ lod });
    bauen(b);
    const ecken = (p) => Array.from({ length: p.length / 3 }, (_, i) => p.slice(3 * i, 3 * i + 3));
    const [stein, wasser] = [[...ecken(b.F.p), ...ecken(b.G.p)], ecken(b.W.p)];
    // Das Stück in Bauchhöhe sagt, wo die Säule steht und wie dick sie ist.
    const bauch = stein.filter((_, i) => {
      const t = stein.slice(i - (i % 3), i - (i % 3) + 3);
      return min(t, 1) < 0.9 && max(t, 1) > 0.7;
    });
    const [x0, x1, z0, z1] = [0, 2].flatMap((k) => [min(bauch, k), max(bauch, k)]);
    const [mx, mz, dick] = [(x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0)];
    const weit = (e) => Math.hypot(e[0] - mx, e[2] - mz);
    const fehlt = [];
    if (!(dick < 0.4)) fehlt.push(`${dick.toFixed(2)} m dick`);
    // Neben der Säule liegt alles flach im Pflaster: kein Becken, kein Rand, nichts daneben
    const hoch = max(stein.filter((e) => weit(e) > 0.2), 1);
    if (hoch > 0.15) fehlt.push(`neben der Säule ${hoch.toFixed(2)} m hoch`);
    // Schräge: Der höchste Punkt liegt am Rand, der Rand gegenüber deutlich tiefer
    const rand = stein.filter((e) => e[1] > 1 && weit(e) > 0.15);
    const spitze = rand.reduce((a, e) => (e[1] > a[1] ? e : a), [mx, 0, mz]);
    const gegenueber = rand.filter((e) => (e[0] - mx) * (spitze[0] - mx) + (e[2] - mz) * (spitze[2] - mz) < -0.8 * weit(e) * weit(spitze));
    const gefaelle = spitze[1] - max(gegenueber, 1);
    if (!(gefaelle > 0.3 && gefaelle < 0.6)) fehlt.push(`oben ${gefaelle.toFixed(2)} m Gefälle`);
    // Der Strahl kommt aus der Schräge: höher als ihr unterer Rand, tiefer als die Spitze, auf der tiefen Seite hinunter
    const strahl = max(wasser, 1);
    const fern = wasser.reduce((a, e) => (weit(e) > weit(a) ? e : a), [mx, 0, mz]);
    if (!(strahl > spitze[1] - gefaelle && strahl < spitze[1] + 0.05)) fehlt.push(`Strahl bis ${strahl.toFixed(2)} m bei ${spitze[1].toFixed(2)} m Säule`);
    if (!((fern[0] - mx) * (spitze[0] - mx) + (fern[2] - mz) * (spitze[2] - mz) < 0)) fehlt.push('das Wasser läuft über die hohe Kante');
    // Die Schrift liegt ganz außen auf dem Blech, sonst fehlen von unten Striche (aus der Ferne ist sie nicht gebaut)
    const schrift = ecken(b.F.p).filter((e, i) => e[1] > 0.15 && e[1] < 1.2 && weit(e) < 0.2 && b.F.c[3 * i] < 0.05);
    const mitten = Array.from({ length: schrift.length / 3 }, (_, i) => [0, 1, 2].map((k) => (schrift[3 * i][k] + schrift[3 * i + 1][k] + schrift[3 * i + 2][k]) / 3));
    if (lod === 0 && mitten.length < 60) fehlt.push(`nur ${mitten.length} Dreiecke Schrift`);
    if (mitten.some((e) => weit(e) < dick / 2)) fehlt.push('die Schrift steckt im Blech');
    return fehlt;
  };
  ok(ORTSBRUNNEN.Seesen.bau.typ === 'edelstahl', 'Seesen: Der Euro-Trinkbrunnen ist nicht mehr die Säule von den Fotos');
  for (const lod of [0, 1]) {
    const fehlt = maengel((b) => TRINKSTELLEN.edelstahl(b, {}), lod);
    ok(!fehlt.length, `Seesen (${lod ? 'fern' : 'nah'}): ${fehlt.join('; ')}`);
  }
  // Gegenprobe: die gerade Säule mit Becken, die früher auch in Seesen stand
  const gerade = maengel((b) => TRINKSTELLEN.trink(b, {}), 0);
  ok(gerade.some((m) => m.startsWith('neben der Säule')) && gerade.some((m) => m.includes('Gefälle')), `Seesen: Die Prüfung erkennt Becken und gerade Säule nicht (${gerade.join('; ')})`);
}

// --- 5. Der Fußball ------------------------------------------------------------------------------------------------
{
  /** Was am Ball nicht stimmt: zeichne(b) baut ihn um (0, r, 0). */
  const maengel = (zeichne, r, lod) => {
    const b = new Bau({ lod });
    zeichne(b);
    const { p, c } = b.F;
    const felder = { schwarz: [], weiss: [] };
    // jede Kante je Richtung: Der Ball ist dicht, wenn jede einmal hin und einmal zurück läuft, auch an den Nähten
    const wege = new Map();
    let [raum, innen, aussen] = [0, Infinity, 0];
    const [u, v, w] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < p.length; i += 9) {
      [u, v, w].forEach((e, k) => e.set(p[i + 3 * k], p[i + 3 * k + 1] - r, p[i + 3 * k + 2]));
      for (const e of [u, v, w]) [innen, aussen] = [Math.min(innen, e.length()), Math.max(aussen, e.length())];
      // Raumwinkel des Dreiecks von der Mitte aus (van Oosterom und Strackee), nach außen gewickelt zählt er positiv
      const [a, d, e] = [u.length(), v.length(), w.length()];
      raum += 2 * Math.atan2(u.dot(v.clone().cross(w)), a * d * e + u.dot(v) * e + u.dot(w) * d + v.dot(w) * a);
      const ecken = [u, v, w].map((q) => q.toArray().map((x) => Math.round(x * 1e6)).join());
      ecken.forEach((e, k) => {
        const weg = `${e}|${ecken[(k + 1) % 3]}`;
        wege.set(weg, (wege.get(weg) ?? 0) + 1);
      });
      const hell = c[i];
      const liste = hell < 0.05 ? felder.schwarz : hell > 0.5 ? felder.weiss : null;
      liste?.push(ecken);
    }
    // zusammenhängende Stücke einer Farbe, je Stück die Zahl seiner Randkanten: Fünf- und Sechseck
    const stuecke = (dreiecke) => {
      const chef = new Map();
      const oben = (k) => {
        while (chef.get(k) !== k) k = chef.get(k);
        return k;
      };
      for (const t of dreiecke) {
        for (const k of t) if (!chef.has(k)) chef.set(k, k);
        for (const k of t) chef.set(oben(k), oben(t[0]));
      }
      const kanten = new Map();
      for (const t of dreiecke) for (let k = 0; k < 3; k++) {
        const name = [t[k], t[(k + 1) % 3]].sort().join('|');
        kanten.set(name, [(kanten.get(name)?.[0] ?? 0) + 1, oben(t[0])]);
      }
      const rand = new Map([...chef.keys()].map((k) => [oben(k), 0]));
      for (const [n, k] of kanten.values()) if (n === 1) rand.set(k, rand.get(k) + 1);
      return [...rand.values()];
    };
    const fehlt = [];
    const offen = [...wege].filter(([weg, n]) => n !== 1 || !wege.has(weg.split('|').reverse().join('|'))).length;
    if (offen) fehlt.push(`${offen} offene Kanten`);
    if (aussen > r * 1.001 || innen < r * 0.96) fehlt.push(`Punkte von ${(innen / r).toFixed(2)} bis ${(aussen / r).toFixed(2)} Halbmessern um die Mitte`);
    if (Math.abs(raum - 4 * Math.PI) > 0.01) fehlt.push(`deckt ${(raum / 4 / Math.PI).toFixed(2)} der Kugel`);
    if (lod === 0) {
      for (const [farbe, zahl, ecken] of [['schwarz', 12, 5], ['weiss', 20, 6]]) {
        const st = stuecke(felder[farbe]);
        if (st.length !== zahl || st.some((n) => n !== 2 * ecken)) fehlt.push(`${farbe}: ${st.length} Felder mit ${[...new Set(st)].join(', ')} Randkanten statt ${zahl} mit ${2 * ecken}`);
      }
    } else if (felder.schwarz.length !== 60 || felder.weiss.length !== 120) fehlt.push(`${felder.schwarz.length} schwarze und ${felder.weiss.length} weiße Dreiecke statt 60 und 120`);
    return fehlt;
  };
  for (const lod of [0, 1]) {
    const fehlt = maengel(SKULPTUREN.fussball.draw, SKULPTUREN.fussball.h / 2, lod);
    ok(!fehlt.length, `Fußball (${lod ? 'fern' : 'nah'}): ${fehlt.join('; ')}`);
  }
  // Gegenprobe: der alte Ball, eine weiße Kugel mit elf schwarzen Noppen
  const alt = maengel(({ F }) => {
    F.ball(0, 0.25, 0, 0.25, 0xf4f1ea, { ws: 14, hs: 8 });
    for (let i = 0; i < 10; i++) F.ball(0.218 * Math.sin(i * 0.628), 0.25 + 0.093 * (-1) ** i, 0.218 * Math.cos(i * 0.628), 0.072, 0x23262b, { ws: 5, hs: 4 });
    F.ball(0, 0.47, 0, 0.081, 0x23262b);
  }, 0.25, 0);
  ok(alt.length === 3, `Fußball: Die Prüfung erkennt die Kugel mit Noppen nicht (${alt.join('; ')})`);
  const halb = maengel(({ F }) => F.ball(0, 0.25, 0, 0.25, 0xf4f1ea, { ws: 14, hs: 8, lat: [0, Math.PI / 2] }), 0.25, 1);
  ok(halb.some((m) => m.startsWith('deckt 0.5')), `Fußball: Die Prüfung merkt nicht, dass eine Hälfte fehlt (${halb.join('; ')})`);
  // und der neue Ball, dem ein einziges Dreieck einer Naht fehlt (Gegenprobe von Codex, 28.12.2026)
  let naht = 0;
  const loch = maengel(({ F, lod }) => {
    const mesh = (P, N, idx, farbe) => F.mesh(P, N, farbe === 0x8d9096 && !naht++ ? idx.slice(3) : idx, farbe);
    SKULPTUREN.fussball.draw({ F: { mesh }, lod });
  }, 0.25, 0);
  ok(naht === 32 && loch.join() === '3 offene Kanten', `Fußball: Die Prüfung merkt nicht, dass ein Stück Naht fehlt (${naht} Nähte, ${loch.join('; ')})`);
  ok(ORTSBRUNNEN.Seesen.fig === 'fussball' && ORTSBRUNNEN.Seesen.bau.ball, 'Seesen: Neben dem Euro-Trinkbrunnen liegt kein Fußball mehr');
  // „Mach den Fußball aber kleiner“ (der Besitzer, 28.12.2026): so groß wie ein echter, auf dem Pflaster, frei neben Säule und Wasser
  {
    const ort = places.find((p) => p.name === 'Seesen').key;
    const obj = kit.forPlace(allPasses().get(ort), ort, 0);
    const stein = dreiecke(obj).flatMap((t) => t.slice(0, 3).map((e) => new THREE.Vector3(...e)));
    const wasser = obj.children.find((m) => m.material === kit.core.water).geometry;
    const pool = new THREE.Box3().setFromPoints(trisOf(wasser.index ? wasser.toNonIndexed() : wasser, 0).map((e) => new THREE.Vector3(...e)));
    obj.userData.unref?.();
    // Um die Säule herum ragt nur der Ball aus dem Pflaster.
    const kasten = (punkte) => new THREE.Box3().setFromPoints(punkte);
    const saeule = kasten(stein.filter((e) => e.y > 0.6));
    const mitte = kasten(stein.filter((e) => e.y > 0.13 && !saeule.containsPoint(new THREE.Vector3(e.x, 1, e.z)))).getCenter(new THREE.Vector3());
    const ball = kasten(stein.filter((e) => e.y > 0.0885 && Math.hypot(e.x - mitte.x, e.z - mitte.z) < 0.25));
    const mass = ball.getSize(new THREE.Vector3()).toArray();
    ok(mass.every((d) => d > 0.2 && d < 0.27), `Fußball in Seesen: ${mass.map((d) => d.toFixed(2)).join(' × ')} m groß`);
    ok(ball.min.y < 0.1, `Fußball in Seesen: Er schwebt auf ${ball.min.y.toFixed(3)} m, das Pflaster liegt auf 0,088 m`);
    for (const [was, teil] of [['der Säule', saeule], ['dem Wasser', pool]]) ok(!teil.clone().expandByScalar(0.03).intersectsBox(new THREE.Box3(ball.min.clone().setY(0), ball.max.clone().setY(2))), `Fußball in Seesen: Er steckt in ${was}`);
  }
}

console.log(`Brunnensicht: ${KINDS.length} Arten (Dächer von unten, Zustände aus Augenhöhe), Texte an ${places.length} Orten, die Säule und der Fußball in Seesen`);
console.log(fails ? `${fails} Fehler (${checks} Prüfungen)` : `✓ ${checks} Prüfungen`);
process.exit(fails ? 1 : 0);
