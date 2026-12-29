// Die ganze XXL-Welt ohne Grafik (Code-Audit 8, 16.12.2026; Aufbau wie die Proben von Audit 8 „tief-welt“): XxlWorld
// mit Straße, Szenerie der Autobahn, auf Wunsch Verkehr und Gegenverkehr, ein Schritt wie main.js xxlStep (ohne Kurs
// und Spiegel). Für Prüfstände, die die echte Welt brauchen: tools/fernfahrt-test.mjs, tools/baustellenschilder-test.mjs.
//
//   import { makeWorld, ziele } from './lib/xxlwelt.mjs';
//   const W = makeWorld();        // W.scene, W.road, W.scenery, W.xxl, W.traffic, W.gegen
//   W.start();                    // neue Fahrt am Start (oder in einem Ort: W.start(ort))
//   W.xxl.advance(W.p, 50e3, 20); // ohne Bild weiter (die Welt baut am Ende einmal neu)
//   W.step(10, 30);               // 10 m mit 30 m/s, die Szenerie baut mit
import { installDom } from './fakedom.mjs';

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

export const THREE = await import('three');
const { loadLandscape } = await import('../../src/map/landscape.js');
const { Road } = await import('../../src/world/road.js');
const { Scenery } = await import('../../src/world/scenery.js');
const { XxlWorld, ROAD_OPTS, autoTarget } = await import('../../src/world/xxl/world.js');
const { Traffic } = await import('../../src/world/traffic.js');
const { Gegenverkehr } = await import('../../src/world/xxl/gegenverkehr.js');
const { UnsereStrasse } = await import('../../src/world/xxl/mitverkehr.js');
export const G = await import('../../src/map/graph.js');

// Landschaft der Karte (Wald, Dorf, Acker neben der Autobahn): ohne sie keine Äcker
await loadLandscape();

/** Die ganze Welt in Node. traffic, gegen: mit Verkehr und Gegenverkehr (langsamer). */
export function makeWorld({ traffic: mitVerkehr = true, gegen: mitGegen = true } = {}) {
  const scene = new THREE.Scene();
  const road = new Road(scene, ROAD_OPTS);
  const scenery = new Scenery(scene);
  scenery.warmDone(scenery.warmSamples());
  const xxl = new XxlWorld({ scene, road, scenery });
  // was in der Ferne in Raten entsteht (raten.js), steht hier im selben Bild: Sonst hinge vom Rechner ab, was schon da ist
  xxl.raten.ms = Infinity;
  const traffic = mitVerkehr ? new Traffic(scene, null) : null;
  if (traffic) traffic.strasse = new UnsereStrasse(xxl);
  const gegen = mitGegen ? new Gegenverkehr(scene, {}) : null;
  const W = { scene, road, scenery, xxl, traffic, gegen, p: null, t: 0, frame: null };
  /** Neue Fahrt; ort: Start in diesem Ort (aus G.places), sonst am ersten Startpunkt des Spiels. */
  W.start = (ort) => {
    xxl.reset(ort?.node, ort?.i);
    W.p = { s: xxl.trip.s, x: xxl.trip.x, speed: 30, v: 30, len: 4.8, w: 1.9, kmh: 108 };
    if (traffic) traffic.reset();
    if (gegen) gegen.reset();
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
    if (traffic) {
      traffic.end = xxl.abEnd;
      traffic.begin = xxl.abBegin;
    }
    if (frame !== W.frame) {
      W.frame = frame;
      if (traffic) traffic.wechsel();
      scenery.wechsel(view, p.s);
      if (traffic && view && view.role === 'ahead') traffic.populate(p.s, v);
    } else if (xxl.zonesChanged) scenery.invalidate(p.s + 1300);
    xxl.zonesChanged = false;
    if (traffic) {
      const sh = view ? xxl.shear.get(view.frame) : null;
      traffic.shear = sh || null;
      traffic.verdeckt = !sh;
      traffic.passive = !view || view.role !== 'cur';
      traffic.rampe = xxl.trip.onEndRamp(view);
      traffic.update(dt, W.t, p, { difficulty: 0.2, leftOpen: false, rain: 0 });
      traffic.placeAll(p.s);
    }
    if (gegen) gegen.update(dt, xxl.trip, p, xxl.shear, W.t);
    road.update(p.s, dt, W.t, 0, 0);
    scenery.update(p.s, dt);
    W.scene.updateMatrixWorld(true);
  };
  return W;
}

const DE = G.places.filter((p) => p.cc === 'DE').map((p) => p.i);
/** Ziele wie in den Proben: Orte in Deutschland, fester Zufall je Keim. */
export const ziele = (seed) => {
  let a = seed * 9973;
  return () => DE[Math.floor(((a = (a * 16807) % 2147483647) / 2147483647) * DE.length)];
};
