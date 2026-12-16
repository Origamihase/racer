// Lange Fahrt (Code-Audit 8, Befund TW1, 16.12.2026): Was mit der Fahrt mitläuft – die Spur der Szenerie und die Rahmen
// der XXL-Welt stehen bei z = +s, s wächst in einem Stream ohne Ende –, legt seine Inhalte relativ zu einem Bezugspunkt
// ab. Vorher lagen Bäume, Büsche, Häuser, Dächer und Äcker der Autobahn (scenery.js) bei z = −s, das hob sich erst im
// Shader in float32 auf: Ab 262 km sprangen sie in Stufen von 3 cm (524 km: 6 cm, 1049 km: 12 cm) statt gleichmäßig.
// Geprüft ohne Grafik (tools/lib/fakedom.mjs) mit der ganzen Welt (XxlWorld, Straße, Szenerie, Verkehr, Gegenverkehr,
// Aufbau wie die Proben von Audit 8 „tief-welt“), nach 1000 km auf der Autobahn und von ihr herunter:
// - Klasse „absolute Lage in float32“: Jedes sichtbare Netz der Szene liegt in der Welt (matrixWorld) und mit jeder
//   gezeichneten Instanz und Ecke seiner Geometrie bei |z| < 5 km (der Wagen steht bei z = 0).
// - So rechnet die Grafikkarte (float32): Ein Baum am Rand läuft im Schritttempo (6 km/h, 60 Bilder/s) gleichmäßig auf
//   den Wagen zu, jedes Bild höchstens 1 mm neben dem wahren Schritt, auch über ein Nachrücken des Bezugspunkts.
// - Beim Nachrücken bewegt sich keine Instanz um mehr als 0,25 mm, und keine Pflanze schwingt im Wind anders: Der Takt
//   hängt an der Lage im Netz (wind.js), der Bezugspunkt rückt auf einem Raster nach, auf dem er gleich bleibt.
// - Auf den ersten 2 km bleibt der Bezugspunkt 0 (alles liegt wie vor der Änderung).
// - Äcker an einer Autobahn, die unterwegs beginnt, liegen sichtbar. Vorher stand ihr Netz am Ursprung, buildSlot
//   prüfte keepOut(0, 0) – „vor dem Anfang der Autobahn“ – und versteckte alle.
//   node tools/fernfahrt-test.mjs
import { installDom } from './lib/fakedom.mjs';

installDom();
// Zeichenflächen mit Bilddaten (die Straße baut ihre Texturen daraus)
const createElement = globalThis.document.createElement;
globalThis.document.createElement = (tag) => {
  const n = createElement(tag);
  if (tag !== 'canvas') return n;
  n.width = n.width || 300;
  n.height = n.height || 150;
  const c = n.getContext('2d');
  const img = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) });
  const ctx = new Proxy(c, {
    get: (t, k) => {
      if (k === 'getImageData') return (x, y, w, h) => img(w, h);
      if (k === 'createImageData') return (w, h) => (typeof w === 'object' ? img(w.width, w.height) : img(w, h));
      if (k === 'putImageData') return () => {};
      if (k === 'canvas') return n;
      return t[k];
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
  n.getContext = () => ctx;
  return n;
};
globalThis.window = globalThis.window || globalThis;

const THREE = await import('three');
const { loadLandscape } = await import('../src/map/landscape.js');
const { Road } = await import('../src/world/road.js');
const { Scenery } = await import('../src/world/scenery.js');
const { XxlWorld, ROAD_OPTS, autoTarget } = await import('../src/world/xxl/world.js');
const { Traffic } = await import('../src/world/traffic.js');
const { Gegenverkehr } = await import('../src/world/xxl/gegenverkehr.js');
const G = await import('../src/map/graph.js');
const { windSway, setWind, WIND_TAKT_Z, WIND_GLSL } = await import('../src/world/wind.js');

let fails = 0;
let checks = 0;
function ok(cond, msg) {
  checks++;
  if (!cond) {
    fails++;
    console.error('FEHLER: ' + msg);
  } else console.log('ok: ' + msg);
}
const f = Math.fround;
const mm = (v) => (v * 1000).toFixed(2) + ' mm';
// Bezugspunkt der Instanzen der Szenerie (scenery.js REANCHOR; ohne ihn, wie vor Audit 8 TW1: 0)
const refOf = (sc) => sc.ref ?? 0;

// Landschaft der Karte (Wald, Dorf, Acker neben der Autobahn): ohne sie keine Äcker
await loadLandscape();

/** Die ganze Welt in Node, ein Schritt wie main.js xxlStep (ohne Kurs und Spiegel). */
function makeWorld() {
  const scene = new THREE.Scene();
  const road = new Road(scene, ROAD_OPTS);
  const scenery = new Scenery(scene);
  scenery.warmDone(scenery.warmSamples());
  const xxl = new XxlWorld({ scene, road, scenery });
  const traffic = new Traffic(scene, null);
  const gegen = new Gegenverkehr(scene, {});
  const W = { scene, road, scenery, xxl, traffic, gegen, p: null, t: 0, frame: null };
  W.start = () => {
    xxl.reset();
    W.p = { s: xxl.trip.s, x: xxl.trip.x, speed: 30, v: 30, len: 4.8, w: 1.9, kmh: 108 };
    traffic.reset();
    gegen.reset();
    W.frame = null;
    xxl.update(W.p.s, W.p.x, 0, 30, W.t);
    scenery.reset();
  };
  /** m Meter mit Tempo v (m/s) */
  W.step = (m, v) => {
    const p = W.p;
    const dt = m / v;
    W.t += dt;
    p.s += m;
    p.speed = p.v = v;
    p.x = autoTarget(xxl.trip, null);
    xxl.update(p.s, p.x, 0, v, W.t);
    const view = xxl.view;
    const frame = view ? view.frame : null;
    traffic.end = xxl.abEnd;
    traffic.begin = xxl.abBegin;
    if (frame !== W.frame) {
      W.frame = frame;
      traffic.reset();
      scenery.reset();
      if (view && view.role === 'ahead') traffic.populate(p.s, v);
    } else if (xxl.zonesChanged) scenery.invalidate(p.s + 1300);
    xxl.zonesChanged = false;
    const sh = view ? xxl.shear.get(view.frame) : null;
    traffic.shear = sh || null;
    traffic.passive = !view || view.role !== 'cur';
    traffic.update(dt, W.t, p, { difficulty: 0.2, leftOpen: false, rain: 0 });
    traffic.placeAll(p.s);
    gegen.update(dt, xxl.trip, p, xxl.shear, W.t);
    road.update(p.s, dt, W.t, 0, 0);
    scenery.update(p.s, dt);
    W.scene.updateMatrixWorld(true);
  };
  return W;
}

const DE = G.places.filter((p) => p.cc === 'DE').map((p) => p.i);
/** Ziele wie in den Proben: fester Zufall je Keim. */
const ziele = (seed) => {
  let a = seed * 9973;
  return () => DE[Math.floor(((a = (a * 16807) % 2147483647) / 2147483647) * DE.length)];
};

const pfad = (o) => {
  const n = [];
  for (let q = o; q; q = q.parent) n.unshift(q.name || q.type);
  return n.join('/');
};
const sichtbar = (o) => {
  for (let q = o; q; q = q.parent) if (!q.visible) return false;
  return true;
};
/**
 * Klasse „absolute Lage in float32“: größtes |z| je sichtbarem Netz – Lage in der Welt (matrixWorld, der Wagen bei 0),
 * gezeichnete Instanzen, gezeichnete Ecken (Index im drawRange). Gibt [[Beschreibung, |z|], …] über grenze zurück.
 */
function weitWeg(scene, grenze) {
  const worst = new Map();
  const note = (k, z) => {
    if (z > (worst.get(k) || 0)) worst.set(k, z);
  };
  let netze = 0;
  scene.traverse((o) => {
    if (!o.geometry || !sichtbar(o)) return;
    const g = o.geometry;
    const P = g.attributes.position;
    // (was nichts zeichnet, zählt nicht: ein leeres InstancedMesh, eine Geometrie ohne Ecken im drawRange; die Netze
    // mit Reihen zeichnen rowTotal Instanzen, rowcull.js)
    const inst = o.isInstancedMesh ? Math.max(o.count, o.userData.rowTotal || 0) : 1;
    const n0 = g.drawRange.start;
    const n1 = P ? Math.min(g.index ? g.index.count : P.count, n0 + g.drawRange.count) : 0;
    if (!inst || n1 <= n0) return;
    netze++;
    const name = pfad(o);
    note('Lage ' + name, Math.abs(o.matrixWorld.elements[14]));
    if (o.isInstancedMesh) for (let i = 0; i < inst; i++) note('Instanz ' + name, Math.abs(o.instanceMatrix.array[i * 16 + 14]));
    if (!P.array) return;
    const A = P.array;
    const st = P.itemSize;
    let m = 0;
    if (g.index) for (let i = n0, I = g.index.array; i < n1; i++) m = Math.max(m, Math.abs(A[I[i] * st + 2]));
    else for (let i = n0; i < n1; i++) m = Math.max(m, Math.abs(A[i * st + 2]));
    note('Ecke ' + name, m);
  });
  const big = [...worst].filter(([, z]) => z >= grenze).sort((a, b) => b[1] - a[1]);
  return { netze, big, max: Math.max(0, ...worst.values()) };
}
const zeigeWeit = (r) => r.big.slice(0, 4).map(([k, z]) => `${k} bei ${Math.round(z)} m`).join('; ');

// --- 1. Nach 1000 km: nichts in der Szene liegt weit weg ------------------------------------------------------------
const W = makeWorld();
W.start();
W.xxl.advance(W.p, 1000e3, 20);
for (let i = 0; i < 4; i++) W.step(10, 30);
{
  const r = weitWeg(W.scene, 5000);
  const v = W.xxl.view;
  ok(W.xxl.trip.section.kind === 'ab' && v && v.role === 'cur' && W.scenery.inst.decid.mesh.count > 0 && (W.scenery.pools.get('fields') || []).some((m) => m.userData.active),
    `nach ${Math.round(W.p.s / 1000)} km auf der Autobahn, mit Bäumen und Äckern am Rand`);
  ok(r.big.length === 0, `nach 1000 km auf der Autobahn: ${r.netze} sichtbare Netze, alles bei |z| < 5 km (größtes ${Math.round(r.max)} m)${r.big.length ? ': ' + zeigeWeit(r) : ''}`);
}

// --- 2. Schritttempo bei 1000 km, über ein Nachrücken des Bezugspunkts ------------------------------------------------
{
  const sc = W.scenery;
  // kurz vor dem Nachrücken (REANCHOR = 2048 m vom Bezugspunkt); bis dorthin ohne Bild
  const start = refOf(sc) + 2048 - 1.2;
  W.xxl.advance(W.p, start - W.p.s, 20);
  W.step(0.001, 6 / 3.6);
  const mesh = sc.inst.decid.mesh;
  // ein Laubbaum 15–40 m vor dem Wagen: seine Lage (x, s) ist sein Name, sein Platz im Netz wechselt beim Legen
  const A = mesh.instanceMatrix.array;
  let pick = -1;
  for (let i = 0; i < mesh.count && pick < 0; i++) {
    const ahead = A[i * 16 + 14] - refOf(sc) + W.p.s;
    if (-ahead > 15 && -ahead < 40) pick = i;
  }
  const x0 = A[pick * 16 + 12];
  const s0 = refOf(sc) - A[pick * 16 + 14];
  const find = () => {
    const B = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count; i++) if (B[i * 16 + 12] === x0 && Math.abs(refOf(sc) - B[i * 16 + 14] - s0) < 0.01) return i;
    return -1;
  };
  const v = 6 / 3.6;
  const dt = 1 / 60;
  let prev = null;
  let worstStep = 0;
  let worstPos = 0;
  let lost = 0;
  const refs = new Set();
  const steps = [];
  for (let n = 0; n < 120; n++) {
    W.step(v * dt, v);
    refs.add(refOf(sc));
    const i = find();
    if (i < 0) {
      lost++;
      continue;
    }
    const M = mesh.matrixWorld.elements;
    const B = mesh.instanceMatrix.array;
    // curve.js PROJECT: cwPos = modelMatrix * (instanceMatrix * Fuß) in float32; der Rahmen schert nur x, z bleibt
    // z der Instanz plus z der Lage des Netzes. Wahr ist s − s0 (der Wagen bei z = 0, voraus ist −z).
    if (M[2] !== 0 || M[6] !== 0 || M[10] !== 1) lost++;
    const gpu = f(f(B[i * 16 + 14]) + f(M[14]));
    worstPos = Math.max(worstPos, Math.abs(gpu - (W.p.s - s0)));
    if (prev !== null) {
      const d = gpu - prev;
      worstStep = Math.max(worstStep, Math.abs(d - v * dt));
      if (steps.length < 8) steps.push((d * 100).toFixed(2));
    }
    prev = gpu;
  }
  ok(pick >= 0 && lost === 0 && refs.size === 2, `Laubbaum ${Math.round(s0 - W.p.s)} m vor dem Wagen bei ${Math.round(s0 / 1000)} km, 120 Bilder lang gefunden, dabei rückt der Bezugspunkt nach (${refs.size - 1}-mal)`);
  ok(worstStep <= 0.001, `6 km/h, 60 Bilder/s: Schritt je Bild in float32 (wie im Shader) höchstens ${mm(worstStep)} neben dem wahren (${(v * dt * 100).toFixed(2)} cm; ${steps.join('/')} cm)`);
  ok(worstPos <= 0.001, `… und die Lage höchstens ${mm(worstPos)} neben der wahren`);
}

// --- 3. Nachrücken: Lage und Takt im Wind jeder Instanz bleiben ------------------------------------------------------
/** Kurz vor das Nachrücken fahren, dann über es hinweg: Was bleibt stehen, wie weit bewegt es sich, schwingt es anders? */
function nachruecken(wo, mindest) {
  const sc = W.scenery;
  if (W.p.s < refOf(sc) + 2048 - 20) W.xxl.advance(W.p, refOf(sc) + 2048 - 20 - W.p.s, 20);
  while (W.p.s < refOf(sc) + 2048 - 0.5) W.step(Math.min(10, refOf(sc) + 2048 - 0.5 - W.p.s), 30);
  const ref0 = refOf(sc);
  const ks = sc.slots.map((sl) => sl.k);
  // je Art und Platz: x, Lage z = −s, Ausschlag im Wind zu ein paar Zeiten (bei Regen: am kräftigsten)
  setWind(0, 1);
  const T = [0, 0.7, 3.1, 11.9];
  const vorher = {};
  for (const [name, def] of Object.entries(sc.inst)) {
    vorher[name] = new Map();
    for (let i = 0; i < def.mat.length / 16; i++) {
      const o = i * 16;
      if (def.mat[o] === 0 && def.mat[o + 1] === 0 && def.mat[o + 2] === 0) continue;
      vorher[name].set(i, [def.mat[o + 12], def.mat[o + 14] - refOf(sc), T.map((t) => windSway(def.mat[o + 12], def.mat[o + 14], t))]);
    }
  }
  W.step(1, 30);
  let n = 0;
  let lage = 0;
  let takt = 0;
  for (const [name, def] of Object.entries(sc.inst)) {
    for (const [i, [x, z, w]] of vorher[name]) {
      const o = i * 16;
      // nur Plätze, deren Abschnitt stehen blieb und die nicht inzwischen geräumt wurden
      if (sc.slots[Math.floor(i / def.cap)].k !== ks[Math.floor(i / def.cap)]) continue;
      if (def.mat[o] === 0 && def.mat[o + 1] === 0 && def.mat[o + 2] === 0) continue;
      n++;
      lage = Math.max(lage, Math.abs(def.mat[o + 12] - x), Math.abs(def.mat[o + 14] - refOf(sc) - z));
      T.forEach((t, j) => (takt = Math.max(takt, Math.abs(windSway(def.mat[o + 12], def.mat[o + 14], t) - w[j]))));
    }
  }
  setWind(0, 0);
  ok(refOf(sc) !== ref0 && n >= mindest, `${wo}: Bezugspunkt rückt von ${(ref0 / 1000).toFixed(3)} auf ${(refOf(sc) / 1000).toFixed(3)} km nach, ${n} Instanzen bleiben stehen`);
  ok(lage <= 0.00025, `… keine bewegt sich dabei mehr als ${mm(lage)} (erlaubt 0,25 mm)`);
  ok(takt <= 0.0005, `… und keine Pflanze schwingt im Wind anders (Unterschied im Ausschlag höchstens ${mm(takt)}, bei Regen)`);
}
nachruecken('bei 1000 km', 100);
{
  // das Raster selbst: um WIND_TAKT_Z verschoben schwingt jede Pflanze gleich (windSway rechnet wie der Shader)
  setWind(0, 1);
  let d = 0;
  for (let x = -200; x <= 200; x += 23) for (let z = -3000; z <= 3000; z += 377) for (let t = 0; t < 30; t += 1.3) for (const k of [1, -2, 7]) d = Math.max(d, Math.abs(windSway(x, z + k * WIND_TAKT_Z, t) - windSway(x, z, t)));
  setWind(0, 0);
  const gleich = WIND_GLSL.includes('* 0.08 + cwB.x * 0.031 - cwB.y * 0.047') && WIND_GLSL.includes('cwPh * 1.7');
  ok(d < 0.0001 && gleich, `Raster des Bezugspunkts ${WIND_TAKT_Z.toFixed(1)} m: um Vielfache verschoben, Ausschlag gleich (${mm(d)}); Takt im Shader wie in windSway`);
}

// --- 4. Von der Autobahn herunter (Landstraße, Zubringer, Ort): auch dort liegt nichts weit weg -----------------------
{
  const T = W.xxl.trip;
  const next = ziele(7);
  const NAH = new Set(['ab', 'ramp', 'conn', 'auf']);
  let n = 0;
  // ohne Bild bis auf eine Straße abseits der Autobahn (ein Ziel in einer Stadt führt dorthin)
  while (NAH.has(T.section.kind) && W.p.s < 1400e3) {
    if (T.target < 0 || n++ % 100 === 0) T.setTarget(next(), true);
    W.xxl.advance(W.p, 200, 20);
  }
  // je Art von Abschnitt beim ersten Mal und dann alle 500 m die ganze Szene
  const seen = new Map();
  const big = [];
  let max = 0;
  const end = W.p.s + 6000;
  for (let i = 0; W.p.s < end; i++) {
    W.step(10, 25);
    const kind = T.section.kind;
    if (seen.has(kind) && i % 50) continue;
    const r = weitWeg(W.scene, 5000);
    seen.set(kind, Math.max(seen.get(kind) || 0, r.netze));
    max = Math.max(max, r.max);
    if (r.big.length && big.length < 3) big.push(`${kind}: ${zeigeWeit(r)}`);
  }
  const abseits = [...seen.keys()].filter((k) => !NAH.has(k));
  ok(abseits.length > 0 && big.length === 0, `bei ${Math.round(W.p.s / 1000)} km abseits der Autobahn (${[...seen].map(([k, nn]) => `${k}: bis ${nn} Netze`).join(', ')}): alles bei |z| < 5 km (größtes ${Math.round(max)} m)${big.length ? ' – ' + big.join(' · ') : ''}`);
}

// --- 5. Neue Fahrt: auf den ersten 2 km bleibt der Bezugspunkt 0 -----------------------------------------------------
{
  const sc = W.scenery;
  W.start();
  let anders = 0;
  while (W.p.s < 2040) {
    W.step(10, 30);
    if (refOf(sc) !== 0 || Object.values(sc.inst).some((d) => d.mesh.position.z !== 0)) anders++;
  }
  ok(anders === 0, `neue Fahrt nach 1000 km: auf den ersten ${Math.round(W.p.s)} m Bezugspunkt 0, Netze am Ursprung der Spur (wie vor der Änderung)`);
  nachruecken('nach 2 km', 1000);
}

// --- 6. Äcker an einer Autobahn, die unterwegs beginnt ---------------------------------------------------------------
{
  // (Keim 24 der Proben: ab 35,6 km beginnt die Autobahn, auf die die Fahrt auffährt)
  W.start();
  W.xxl.trip.setTarget(ziele(24)(), true);
  W.xxl.advance(W.p, 35000 - W.p.s, 20);
  let proben = 0;
  let aktiv = 0;
  let versteckt = 0;
  let s0 = NaN;
  while (W.p.s < 39000) {
    W.step(10, 30);
    const v = W.xxl.view;
    if (!v || !isFinite(v.s0)) continue;
    proben++;
    s0 = v.s0;
    for (const m of W.scenery.pools.get('fields') || []) {
      if (!m.userData.active) continue;
      aktiv++;
      if (!m.visible) versteckt++;
    }
  }
  ok(proben > 100 && aktiv > 50, `Autobahn mit Anfang (gezeichnet ab s0 = ${Math.round(s0)}): ${proben} Stellen, ${aktiv}-mal ein Acker gebaut`);
  ok(versteckt === 0, `… keiner davon versteckt (${versteckt})`);
}

console.log(fails ? `${checks} Prüfungen, ${fails} FEHLER` : `${checks} Prüfungen, alles in Ordnung`);
process.exit(fails ? 1 : 0);
