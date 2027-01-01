// Die Nahansicht des Navis legt kaum Speicher neu an, ohne Grafik: node tools/navispeicher-test.mjs
// Messung auf dem Laptop, 01.01.2027 (#549): Die einzelnen Hänger beim Fahren kamen fast alle daher, dass Chrome den
// Speicher aufräumte, und ein Drittel des Abfalls stammte vom Boden der Navi-Karte: neue Listen je Band, je Strich der
// Leitlinien, je gebogenem Punkt. Seitdem benutzt sie ihre Listen wieder.
// 1. Was ein Bild der Nahansicht neu anlegt (Erlensee → Petersberg: Ort, Autobahn, Flüsse mit Namen), höchstens 1 MB.
//    Vorher waren es gut 2,6 MB, jetzt rund 0,6 MB. Gemessen ohne Browser, dort fällt je Bild weniger an.
// 2. Wiederbenutzte Listen verraten nichts vom Band davor: Ein kurzes Band nach einem langen sieht aus wie allein
//    gezeichnet, ebenso eines mit Lücken, und mehr Punkte als je zuvor passen hinein.
// 3. Ob zwei Strecken näher als r beieinanderliegen (Flussnamen halten so Abstand zu den Fahrbahnen), stimmt mit dem
//    Abstand überein, den man Punkt für Punkt abmisst.
const G = await import('../src/map/graph.js');
const { places, findPlace } = G;
const { Trip, J } = await import('../src/game/trip.js');
const { NavModel } = await import('../src/map/navroute.js');
const { NaviScreen, segNah } = await import('../src/map/navview.js');
const { Persp, ribbon } = await import('../src/map/persp.js');
const { Warp } = await import('../src/map/warp.js');
const { Course, MapPlanner } = await import('../src/game/course.js');
const shapes = await import('../src/map/shapes.js');
const { sectionWater } = await import('../src/map/crossings.js');
const { setRoadAhead } = await import('../src/map/roadahead.js');

let fails = 0;
let checks = 0;
const ok = (cond, msg) => {
  checks++;
  if (!cond) {
    fails++;
    if (fails <= 20) console.log('FEHLER:', msg);
  }
};
let saat = 7;
const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;

// --- 1. Speicher je Bild ---------------------------------------------------------------------------------------------
{
  const nop = () => {};
  const ctxOf = (canvas) =>
    new Proxy({ canvas }, {
      get: (t, k) => (k in t ? t[k] : k === 'measureText' ? (s) => ({ width: String(s).length * 9 }) : k === 'createLinearGradient' ? () => ({ addColorStop: nop }) : nop),
      set: (t, k, v) => ((t[k] = v), true),
    });
  globalThis.OffscreenCanvas = class {
    constructor(w, h) {
      this.width = w;
      this.height = h;
    }
    getContext() {
      return ctxOf(this);
    }
  };
  globalThis.Path2D = class {};
  for (const k of ['moveTo', 'lineTo', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arc', 'ellipse', 'rect']) globalThis.Path2D.prototype[k] = nop;
  Warp.create = () => ({ ready: true, resize: nop, stueck: nop, fertig: nop, draw: () => ({ width: 1, height: 1 }) });
  const course = new Course({ planner: new MapPlanner({ graph: G, shapes, water: sectionWater }) });
  setRoadAhead((trip, s, dMax) => course.preview(trip, s, dMax));
  const sp = findPlace('Erlensee');
  const trip = new Trip({ start: places[sp].node, place: sp, rng: zufall });
  const nav = new NavModel(trip);
  trip.setTarget(findPlace('Petersberg'));
  const navi = new NaviScreen();
  navi.budget = 0;
  const ctx = ctxOf({ width: 1024, height: 640 });
  const st = { dark: false, nav: { model: nav, bidder: '', bid: '', clockMin: 600, visible: true, visited: {} } };
  const belegt = () => {
    const m = process.memoryUsage();
    return m.heapUsed + m.external;
  };
  const KB = [];
  let namen = 0;
  for (let i = 0; i < 20000 && trip.s < 2200; i++) {
    const sec = trip.section;
    const s = trip.s + (sec.kind === 'stadt' ? 13 : sec.kind === 'ab' ? 36 : 24) / 15;
    const p = trip.profile(s);
    trip.update(s, Math.min(Math.max(J.L0, p.xmin), p.xmax));
    nav.update(1 / 15);
    course.fill(trip, trip.s, null, 1 / 15);
    const vorher = belegt();
    navi.draw(ctx, 0, 0, 652, 576, st, 1 / 15);
    // (räumt Node gerade auf, ist es danach weniger: Das Bild zählt nicht)
    const neu = belegt() - vorher;
    if (trip.s < 600 || navi.closeW < 1 || !(neu > 0)) continue; // (die ersten Bilder laufen noch unübersetzt)
    KB.push(neu / 1024);
    if (navi.riverLabels?.length) namen++;
  }
  KB.sort((a, b) => a - b);
  const mitte = KB[KB.length >> 1];
  ok(KB.length > 400 && namen > 50, `nur ${KB.length} Bilder der Nahansicht gemessen, ${namen} mit Flussnamen`);
  ok(mitte < 1024, `ein Bild der Nahansicht legt ${Math.round(mitte)} KB neu an (höchstens 1024)`);
  console.log(`  ${KB.length} Bilder, ${namen} mit Flussnamen: je Bild ${Math.round(mitte)} KB neu`);
}

// --- 2. Bänder nacheinander ------------------------------------------------------------------------------------------
{
  const cam = new Persp().set(326, 400, 0.9, 520);
  class Stift {
    constructor() {
      this.zug = [];
    }
    moveTo(x, y) {
      this.zug.push('M', x, y);
    }
    lineTo(x, y) {
      this.zug.push('L', x, y);
    }
    closePath() {
      this.zug.push('Z');
    }
  }
  const linie = (n, luecke) => {
    const g = [];
    let x = (zufall() - 0.5) * 200;
    let z = -60;
    for (let i = 0; i < n; i++) {
      if (luecke && i % luecke === luecke - 1) g.push(NaN, NaN);
      else g.push((x += (zufall() - 0.5) * 12), (z += zufall() * 9));
    }
    return g;
  };
  const male = (g, caps) => ribbon(cam, g, 5, -50, 900, new Stift(), caps).zug;
  // jede Linie zuerst für sich, dann noch einmal nach allen anderen in anderer Reihenfolge
  const L = [];
  for (let i = 0; i < 60; i++) L.push(linie(2 + Math.floor(zufall() * 90), i % 3 === 0 ? 7 : 0));
  L.push(linie(1500, 0));
  const erst = L.map((g) => male(g, true));
  let anders = 0;
  for (let i = L.length - 1; i >= 0; i--) if (male(L[i], true).join() !== erst[i].join()) anders++;
  ok(!anders, `${anders} von ${L.length} Bändern sehen nach anderen Bändern anders aus als zuerst`);
  // von Hand nachgerechnet: gerade voraus, 10 breit, ohne Kappen (links hin, rechts zurück)
  const flach = new Persp().set(0, 0, 0, 500);
  const z = ribbon(flach, [0, 0, 0, 10, 0, 20], 5, -50, 900, new Stift(), false).zug;
  ok(z.map((v) => (typeof v === 'number' ? Math.round(v) + 0 : v)).join(' ') === 'M -5 0 L -5 -10 L -5 -20 L 5 -20 L 5 -10 L 5 0 Z', `gerades Band: ${z.join(' ')}`);
  ok(erst[L.length - 1].length > 1000 && erst.every((e) => e.every((v) => typeof v === 'string' || Number.isFinite(v))), 'ein Band hat Punkte ohne Lage');
}

// --- 3. Abstand zweier Strecken --------------------------------------------------------------------------------------
{
  const punkt = (ax, ay, bx, by, t) => [ax + (bx - ax) * t, ay + (by - ay) * t];
  let falsch = 0;
  let nah = 0;
  for (let i = 0; i < 1500; i++) {
    const S = Array.from({ length: 8 }, () => zufall() * 100);
    let d = Infinity;
    for (let u = 0; u <= 40; u++) for (let v = 0; v <= 40; v++) {
      const [x0, y0] = punkt(S[0], S[1], S[2], S[3], u / 40);
      const [x1, y1] = punkt(S[4], S[5], S[6], S[7], v / 40);
      d = Math.min(d, Math.hypot(x1 - x0, y1 - y0));
    }
    const r = zufall() * 60;
    // (das Raster misst höchstens gut 3 zu viel)
    if (Math.abs(d - r) < 3.6) continue;
    if (d < r) nah++;
    if (segNah(...S, r) !== d < r) falsch++;
  }
  ok(!falsch && nah > 200, `Abstand zweier Strecken: ${falsch} falsch (${nah} nahe)`);
}

console.log(`${checks} Prüfungen, ${fails} Fehler`);
process.exit(fails ? 1 : 0);
